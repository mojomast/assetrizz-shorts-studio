#!/usr/bin/env node
// Before/after benchmark for the Production Swarm, with SIMULATED model latency.
//
//   node scripts/swarm-benchmark.mjs [out.json] [--seeds 3] [--speed 40] [--base 63b8b03]
//   node scripts/swarm-benchmark.mjs --fixture [out.json]   the older sequential/parallel check
//
// No model is called. Each call sleeps for time-to-first-token plus input and
// output time for its role, sped up by --speed. Both versions get the same
// latency rules, the same seeds and the same concurrency. The numbers show what
// the scheduler and the plan do with that latency; they are not measurements of
// any real provider.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1]; };
const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';

// ---- the latency model ---------------------------------------------------------

const TTFT_S = 1.2;
const OUTPUT_TPS = 70;
const INPUT_TPS = 2500;
const TOKENS = {
  executive_director: 220, showrunner: 520, casting_director: 600, art_director: 380, set_designer: 450, sound_designer: 260,
  prop_artist: 260, script_editor: 520, blocking_director: 420, animator: 380, cinematographer: 380, graphics_designer: 240,
  editor: 220, continuity_supervisor: 420, visual_reviewer: 300, technical_reviewer: 180, reviewer: 450,
};
const WRITER = { scene: 700, outline: 160 };
export function outputTokens(request) {
  const mode = request.inputs?.mode;
  if (request.role === 'head_writer') {
    if (mode === 'outline') return WRITER.outline * (request.inputs.sceneCount || 5);
    if (mode === 'rewrite-line') return 60;
    if (mode === 'scene-script') return WRITER.scene;
    return WRITER.scene * (request.inputs?.sceneCount || 5); // a whole script in one reply
  }
  if (mode === 'scene-craft') return TOKENS.blocking_director + TOKENS.animator + TOKENS.cinematographer + TOKENS.sound_designer + TOKENS.graphics_designer;
  return TOKENS[request.role] || TOKENS.reviewer;
}
const hash = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h / 2 ** 32; };

function simulatedProvider({ specialists, seed, speed, kind, maxInFlight }) {
  const stats = { calls: 0, limited: 0, inputTokens: 0, outputTokens: 0, peak: 0 };
  let inFlight = 0;
  let n = 0;
  return {
    kind, live: kind === 'model', model: 'simulated', stats,
    async complete(request) {
      if (maxInFlight && inFlight >= maxInFlight) {
        stats.limited += 1;
        await new Promise(r => setTimeout(r, 300 / speed));
        throw Object.assign(new Error('Simulated HTTP 429: too many requests'), { status: 429, code: 'rate_limited', retryable: true });
      }
      inFlight += 1;
      stats.calls += 1;
      stats.peak = Math.max(stats.peak, inFlight);
      const input = Math.round((String(request.prompt || '').length + String(request.system || '').length) / 4);
      const output = outputTokens(request);
      const spread = 0.8 + 0.4 * hash(`${seed}:${request.taskId || request.role}:${n++ % 3}`);
      stats.inputTokens += input;
      stats.outputTokens += output;
      try {
        await new Promise((done, fail) => {
          const timer = setTimeout(done, (TTFT_S + input / INPUT_TPS + output / OUTPUT_TPS) * spread * 1000 / speed);
          request.signal?.addEventListener('abort', () => { clearTimeout(timer); fail(Object.assign(new Error('aborted'), { code: 'aborted' })); }, { once: true });
        });
      } finally { inFlight -= 1; }
      const payload = request.task === 'script.review' ? { reviewFindings: [] } : request.role === 'script_editor' ? { reviewFindings: [], pacingNotes: 'It holds.' } : specialists.fixturePayload(request.role, request);
      return { json: payload, text: JSON.stringify(payload), model: 'simulated', usage: { inputTokens: input, outputTokens: output } };
    },
  };
}

// ---- one version, in its own process ----------------------------------------------

function pathMs(production) {
  const byId = new Map(production.tasks.map(t => [t.taskId, t]));
  const memo = new Map();
  const walk = id => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, 0);
    const task = byId.get(id);
    if (!task) return 0;
    const own = task.startedAt && task.endedAt ? task.endedAt - task.startedAt : 0;
    memo.set(id, own + Math.max(0, ...(task.dependsOn || []).map(walk)));
    return memo.get(id);
  };
  return Math.max(...production.tasks.map(t => walk(t.taskId)));
}

async function runCase(modules, { seed, speed, concurrency, dag, maxInFlight }) {
  const { runner: { createSwarmRunner }, specialists } = modules;
  const provider = simulatedProvider({ specialists, seed, speed, maxInFlight, kind: dag === 'coalesced' ? 'model' : 'mock' });
  const runner = createSwarmRunner({ swarmEnabled: true, concurrency, adaptive: Boolean(maxInFlight), provider, delayMs: 0, retryBaseMs: 800 / speed, budgetLimits: { maxTokens: 1e9 } });
  const productionId = `bench-${dag}-${seed}`;
  const sim = ms => Math.round(ms * speed / 100) / 10;
  const started = performance.now();
  let firstCut = null;
  const watch = setInterval(() => {
    if (firstCut !== null) return;
    const ready = runner.live ? runner.live(productionId)?.episodeReady : runner.getProduction(productionId)?.episode?.playable;
    if (ready) firstCut = performance.now() - started;
  }, 5);
  await runner.startProduction(BRIEF, { productionId, profile: { name: 'balanced', dag, concurrency } });
  const wall = performance.now() - started;
  clearInterval(watch);
  const production = runner.getProduction(productionId);
  const busy = production.tasks.reduce((sum, t) => sum + (t.startedAt && t.endedAt ? t.endedAt - t.startedAt : 0), 0);
  const since = at => (at && production.metrics.startedAt ? sim(at - production.metrics.startedAt) : null);
  const result = {
    status: production.status,
    wallSeconds: sim(wall),
    criticalPathSeconds: sim(pathMs(production)),
    utilization: Math.min(1, Math.round(busy / wall / concurrency * 100) / 100),
    modelCalls: provider.stats.calls, rateLimited: provider.stats.limited,
    inputTokens: provider.stats.inputTokens, outputTokens: provider.stats.outputTokens,
    firstPlayableSeconds: firstCut === null ? (production.status === 'completed' ? sim(wall) : null) : sim(firstCut),
    firstSceneApprovedSeconds: since(production.metrics.firstSceneAt),
    craftsPerScene: ['blocking', 'motionTracks', 'cameraPlan', 'soundCues'].filter(key => production.scenes['scene-02']?.[key]).length,
    edits: {},
  };
  if (production.status !== 'completed') return result;

  const timed = async work => {
    const calls = provider.stats.calls;
    const at = performance.now();
    await work();
    return { seconds: sim(performance.now() - at), modelCalls: provider.stats.calls - calls };
  };
  result.edits.regenerateScene = await timed(async () => {
    runner.applyIntervention(productionId, { type: 'redo_scene', sceneId: 'scene-03' });
    await runner.resumeProduction(productionId);
  });
  if (runner.edit) {
    const line = () => runner.live(productionId).scenes[1].lines[0].lineId;
    const calls = provider.stats.calls;
    const at = performance.now();
    runner.edit(productionId, { action: 'edit_line', sceneId: 'scene-02', lineId: line(), text: 'Exactly these words.' });
    const visible = runner.episode(productionId).episode.lines.some(l => l.text === 'Exactly these words.');
    const realMs = performance.now() - at;
    await runner.waitForIdle(productionId);
    result.edits.exactLine = { realMs: Math.round(realMs * 10) / 10, visible, modelCalls: provider.stats.calls - calls };
    for (const [name, command] of [['rewriteLine', { action: 'rewrite_line', lineId: line(), instruction: 'shorter' }], ['redoCamera', { action: 'redo_layer', layer: 'camera' }], ['redoBlocking', { action: 'redo_layer', layer: 'blocking' }]]) {
      result.edits[name] = await timed(async () => { runner.edit(productionId, { sceneId: 'scene-02', ...command }); await runner.waitForIdle(productionId); });
    }
  }
  return result;
}

const CASES = [
  { name: 'batched plan, 4 at once', dag: 'coalesced', concurrency: 4 },
  { name: 'batched plan, 8 at once', dag: 'coalesced', concurrency: 8 },
  { name: 'batched plan, 8 at once, provider allows 4', dag: 'coalesced', concurrency: 8, maxInFlight: 4 },
  { name: 'detailed plan, 6 at once', dag: 'detailed', concurrency: 6 },
  { name: 'detailed plan, 8 at once, provider allows 4', dag: 'detailed', concurrency: 8, maxInFlight: 4 },
];

async function worker(root) {
  const load = file => import(pathToFileURL(join(root, 'lib/swarm', file)));
  const modules = { runner: await load('runner.mjs'), specialists: await load('specialists.mjs') };
  const seeds = Number(option('seeds', 3));
  const speed = Number(option('speed', 40));
  // The artwork index is real local work. Load it before the clock starts.
  await runCase(modules, { seed: 0, speed: 1000, concurrency: 8, dag: 'coalesced' });
  const out = {};
  for (const row of CASES) {
    out[row.name] = [];
    for (let seed = 1; seed <= seeds; seed++) out[row.name].push(await runCase(modules, { ...row, seed, speed }));
  }
  process.stdout.write(`\n@@${JSON.stringify(out)}\n`);
}

function measure(root) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', root, '--seeds', option('seeds', '3'), '--speed', option('speed', '40')], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err = (err + chunk).slice(-3000); });
    child.on('exit', code => {
      const line = out.split('\n').find(row => row.startsWith('@@'));
      if (code || !line) fail(new Error(`benchmark worker failed in ${root}: ${err}`));
      else done(JSON.parse(line.slice(2)));
    });
  });
}

const mean = (rows, get) => {
  const values = rows.map(get).filter(Number.isFinite);
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 100) / 100 : null;
};
function average(rows) {
  const keys = ['wallSeconds', 'criticalPathSeconds', 'utilization', 'modelCalls', 'rateLimited', 'inputTokens', 'outputTokens', 'firstPlayableSeconds', 'firstSceneApprovedSeconds', 'craftsPerScene'];
  const edits = {};
  for (const name of new Set(rows.flatMap(row => Object.keys(row.edits)))) {
    const sample = rows.map(row => row.edits[name]).filter(Boolean);
    edits[name] = Object.fromEntries(Object.keys(sample[0]).map(key => [key, typeof sample[0][key] === 'boolean' ? sample.every(item => item[key]) : mean(sample, item => item[key])]));
  }
  return { completed: `${rows.filter(row => row.status === 'completed').length}/${rows.length}`, ...Object.fromEntries(keys.map(key => [key, mean(rows, row => row[key])])), edits };
}

async function main() {
  const base = option('base', '63b8b03');
  const dir = mkdtempSync(join(tmpdir(), 'swarm-before-'));
  const before = join(dir, 'repo');
  execFileSync('git', ['worktree', 'add', '--detach', '--force', before, base], { cwd: ROOT, stdio: 'ignore' });
  try {
    // Same dependencies and same artwork for both sides.
    for (const name of ['node_modules', 'data']) if (existsSync(join(ROOT, name)) && !existsSync(join(before, name))) symlinkSync(join(ROOT, name), join(before, name));
    const old = await measure(before);
    const now = await measure(ROOT);
    const report = {
      simulated: true,
      note: 'Latency is simulated; no model was called. Seconds are simulated seconds. exactLine.realMs is real time on this machine.',
      latencyModel: { ttftSeconds: TTFT_S, outputTokensPerSecond: OUTPUT_TPS, inputTokensPerSecond: INPUT_TPS, jitter: '±20%', outputTokens: { ...TOKENS, head_writer_per_scene: WRITER.scene, outline_per_scene: WRITER.outline } },
      base, seeds: Number(option('seeds', 3)), speed: Number(option('speed', 40)),
      cases: Object.fromEntries(CASES.map(({ name }) => [name, { before: average(old[name]), after: average(now[name]) }])),
    };
    const out = args.find(arg => arg.endsWith('.json'));
    if (out) writeFileSync(out, JSON.stringify(report, null, 2));
    console.log('SIMULATED latency; no model was called.\n');
    for (const [name, { before: b, after: a }] of Object.entries(report.cases)) {
      console.log(name);
      for (const [label, key, unit] of [['finished runs', 'completed', ''], ['wall time', 'wallSeconds', ' s'], ['critical path', 'criticalPathSeconds', ' s'], ['utilization', 'utilization', ''], ['first playable scene', 'firstPlayableSeconds', ' s'], ['first approved scene', 'firstSceneApprovedSeconds', ' s'], ['model calls', 'modelCalls', ''], ['input tokens', 'inputTokens', ''], ['output tokens', 'outputTokens', ''], ['429 replies', 'rateLimited', ''], ['crafts made per scene (of 4)', 'craftsPerScene', '']]) {
        const show = value => (value === null || value === undefined ? 'none' : `${value}${unit}`);
        console.log(`  ${label.padEnd(30)}${show(b[key]).padStart(12)}  ->${show(a[key]).padStart(12)}`);
      }
      console.log(`  edits before  ${JSON.stringify(b.edits)}`);
      console.log(`  edits after   ${JSON.stringify(a.edits)}\n`);
    }
  } finally {
    execFileSync('git', ['worktree', 'remove', '--force', before], { cwd: ROOT, stdio: 'ignore' });
    rmSync(dir, { recursive: true, force: true });
  }
}

async function fixtureReport() {
  const { runSwarmBenchmark, validateBenchmarkReport } = await import('../lib/swarm/benchmark.mjs');
  const report = await runSwarmBenchmark({ modes: [1, 2, 4, 8, 'adaptive'], delayMs: 10, skipShowrunnerBaseline: false });
  const check = validateBenchmarkReport(report);
  if (!check.ok) throw new Error(check.errors.join('\n'));
  const out = args.find(arg => arg.endsWith('.json'));
  if (out) writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({
    live: report.live, disclaimer: report.disclaimer, claimRealModelSpeedup: report.claimRealModelSpeedup,
    runs: report.runs.map(run => ({ mode: run.mode, wallTimeMs: run.metrics.wallTimeMs, maxConcurrent: run.metrics.maxConcurrent, playable: run.metrics.playable })),
  }, null, 2));
}

if (args.includes('--worker')) await worker(option('worker'));
else if (args.includes('--fixture')) await fixtureReport();
else await main();
