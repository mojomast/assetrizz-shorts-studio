// Independent black-box acceptance test for the conversational Director release.
// Uses only the real product: a real `server.mjs` child process on free ports with a
// temp DATA_DIR, real /api/creative/* HTTP calls, and real /create.html in Playwright.
// Every production here uses provider.kind="mock" (deterministic built-in demo writer,
// labelled mock, zero cost, no model/network calls). No paid provider is ever called.
//
// Usage (from the worktree root):
//   node scripts/accept-conversational.mjs                       # all scenarios + UI + short export
//   node scripts/accept-conversational.mjs --only=A,B,C          # subset (A..H, UI)
//   node scripts/accept-conversational.mjs --skip-long-export    # skip Test A's 300 s MP4 attempt
//   node scripts/accept-conversational.mjs --skip-ui             # API scenarios only
//   node scripts/accept-conversational.mjs --keep                # keep temp data dirs
// Optional env: TMPDIR, ASSETRIZZ_ROOT, PLAYWRIGHT_MODULE, CHROMIUM_PATH.
// Outputs: cache/conversation-acceptance/report.json, MP4s, screenshots.
import { spawn, execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { loadPlaywright } from './playwright-module.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'cache', 'conversation-acceptance');
const EVIDENCE = join(ROOT, 'docs', 'evidence', 'conversation-acceptance');
const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const opt = (name, fallback = '') => { const hit = args.find(a => a.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : fallback; };
const ONLY = new Set(opt('only', 'A,B,C,D,E,F,G,H,UI').split(',').map(s => s.trim().toUpperCase()).filter(Boolean));
const SKIP_LONG_EXPORT = flag('skip-long-export');
const SKIP_UI = flag('skip-ui');
const KEEP = flag('keep');
const LONG_EXPORT_TIMEOUT_MS = Number(opt('long-timeout', '300')) * 1000;
const SHORT_EXPORT_TIMEOUT_MS = Number(opt('export-timeout', '180')) * 1000;
const LONG_PROMPT_A = "Make a five-minute animated comedy about two incompetent astronauts who accidentally sell Earth's moon to an intergalactic real estate agent. Give it a retro science-fiction aesthetic and dry humor.";
const PROMPT_B = 'Make a three-minute mystery about a librarian who discovers that every book in the building ends with the same sentence.';
const PROMPT_B2 = 'Make a two-minute mystery about a librarian who discovers that every book in the building ends with the same sentence.';
const PROMPT_C = 'Make me a funny cartoon. Surprise me.';
const PROMPT_D = 'Replace the second scene with a press conference, make the villain more intimidating, remove the background music and preserve the original ending.';
const PROMPT_H = 'Make a 70-second mockumentary about a retired lighthouse keeper who teaches competitive yodelling to a choir of nervous sea lions.';

const report = { startedAt: new Date().toISOString(), harness: 'scripts/accept-conversational.mjs', provider: 'mock (deterministic built-in demo writer; NOT real model inference; zero cost)', flags: { only: [...ONLY], skipLongExport: SKIP_LONG_EXPORT, skipUi: SKIP_UI }, node: process.version, scenarios: {}, ui: null, exports: {}, defects: [] };
const log = (...a) => console.log(...a);
const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const textHash = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex').slice(0, 16);
const round = n => Math.round(n * 10) / 10;
const byId = (arr, id) => (arr || []).find(x => x && x.id === id);

/* ------------------------------------------------------------------ server + HTTP */
const tempRoot = process.env.TMPDIR && existsSync(process.env.TMPDIR) ? resolve(process.env.TMPDIR) : join(ROOT, 'cache');
const dataDirs = [];
async function freshDataDir(label) {
  const dir = await mkdtemp(join(tempRoot, `conv-accept-${label}-`));
  dataDirs.push(dir);
  return dir;
}
async function freePort() {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}
function serverEnv(dataDir, port) {
  const env = { ...process.env, DATA_DIR: dataDir, PORT: String(port), VIEWER_PORT: '', HOSTS: '127.0.0.1', TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' };
  // Make real rig files available locally (read-only reference) so cast resolution uses the real catalog.
  if (!env.ASSETRIZZ_ROOT) {
    const guess = 'C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\real-rigs';
    if (existsSync(guess)) env.ASSETRIZZ_ROOT = guess;
  }
  return env;
}
async function startServer(dataDir, label = 'server') {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const proc = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: serverEnv(dataDir, port), stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  proc.stdout.on('data', chunk => { output += String(chunk); });
  proc.stderr.on('data', chunk => { output += String(chunk); });
  for (let i = 0; i < 400 && !output.includes(`listening on 127.0.0.1:${port}`) && proc.exitCode === null; i++) await delay(50);
  if (!output.includes(`listening on 127.0.0.1:${port}`)) throw new Error(`${label} did not start: ${output.slice(0, 500)}`);
  let stopped = false;
  return {
    base, port, proc, dataDir, label,
    output: () => output,
    async stop() { if (stopped) return; stopped = true; proc.kill(); await Promise.race([once(proc, 'exit'), delay(4000)]); },
    async kill() { if (stopped) return; stopped = true; proc.kill('SIGKILL'); await Promise.race([once(proc, 'exit'), delay(4000)]); },
  };
}
async function rawFetch(server, path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(server.base + path, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const type = res.headers.get('content-type') || '';
  const data = type.includes('json') ? await res.json().catch(() => null) : Buffer.from(await res.arrayBuffer());
  return { status: res.status, data, headers: res.headers, type, ok: res.ok };
}
const creative = (server, path, opts) => rawFetch(server, '/api/creative' + path, opts);
const tv = (server, path, opts) => rawFetch(server, '/api/tv' + path, opts);

/* ------------------------------------------------------------------ production helpers */
async function getProject(server, id) { const r = await creative(server, `/projects/${id}`); if (r.status !== 200) throw new Error(`GET project ${id}: ${r.status}`); return r.data; }
const isActive = p => p && (['queued', 'running'].includes(p.job?.status) || ['running', 'queued'].includes(p.status));
async function waitIdle(server, id, { timeout = 120000, poll = 250, onTick } = {}) {
  const started = Date.now();
  let p;
  for (;;) {
    p = await getProject(server, id);
    if (onTick) await onTick(p, Date.now() - started);
    if (!isActive(p)) return { project: p, ms: Date.now() - started };
    if (Date.now() - started > timeout) return { project: p, ms: -1, timedOut: true };
    await delay(poll);
  }
}
/** Start a production the way the UI does: POST /projects {mode, provider:{kind:'mock'}, brief}. */
async function produce(server, prompt, { mode = 'quick', timeout = 120000, label = '' } = {}) {
  const t0 = Date.now();
  const created = await creative(server, '/projects', { method: 'POST', body: { mode, provider: { kind: 'mock' }, brief: prompt } });
  if (created.status !== 201) throw new Error(`create project failed: ${created.status} ${JSON.stringify(created.data).slice(0, 300)}`);
  const id = created.data.id;
  const seen = { firstStoryboardMs: null, firstEpisodeMs: null, firstPreviewDoneMs: null, progressMessages: [] };
  const { project, ms, timedOut } = await waitIdle(server, id, {
    timeout, poll: 200,
    async onTick(p) {
      const msg = p.activity?.at(-1)?.message;
      if (msg && seen.progressMessages.at(-1) !== msg) seen.progressMessages.push(msg);
      if (seen.firstStoryboardMs == null && p.storyboard?.frames?.length) seen.firstStoryboardMs = Date.now() - t0;
      if (seen.firstEpisodeMs == null && p.episode?.id) seen.firstEpisodeMs = Date.now() - t0;
    },
  });
  if (seen.firstPreviewDoneMs == null && project.renders?.some(r => r.kind === 'preview' && r.status === 'done')) seen.firstPreviewDoneMs = ms;
  return { id, project, ms: ms < 0 ? null : ms ?? Date.now() - t0, timedOut: Boolean(timedOut), seen, totalMs: Date.now() - t0 };
}
async function waitRender(server, id, renderId, { timeout = 180000, poll = 700, onTick } = {}) {
  const started = Date.now();
  let r = null;
  for (;;) {
    const p = await getProject(server, id);
    r = p.renders?.find(x => x.id === renderId) || null;
    if (onTick && r) await onTick(r, Date.now() - started);
    if (!r || !['queued', 'running'].includes(r.status)) return { project: p, render: r, ms: Date.now() - started, timedOut: false };
    if (Date.now() - started > timeout) return { project: p, render: r, ms: Date.now() - started, timedOut: true };
    await delay(poll);
  }
}
async function probeFile(file) {
  try {
    const { stdout } = await execFileAsync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size,bit_rate,format_name:stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate,channels,duration', '-of', 'json', file], { maxBuffer: 4 << 20 });
    return JSON.parse(stdout);
  } catch (error) { return { error: String(error.message || error).slice(0, 300) }; }
}
function exportSummary(render, project, ffprobe, fileInfo) {
  const m = render?.manifest || {};
  return {
    renderId: render?.id, status: render?.status, kind: render?.kind, options: render?.options, error: render?.error || null,
    manifestDuration: m.duration ?? null, manifestFrames: m.frames ?? null, manifestSize: m.size ?? null, manifestVideo: m.video ?? null, manifestAudio: m.audio ?? null,
    manifestSha: m.sha256 || m.sha || m.file?.sha256 || null, manifestKeys: Object.keys(m),
    soundBuses: m.sound?.buses ? Object.fromEntries(Object.entries(m.sound.buses).map(([k, v]) => [k, { cues: v.cues, energy: round(v.energy || 0) }])) : null,
    ffprobe, file: fileInfo, seed: null,
  };
}
/** Queue an explicit export, wait with a hard timeout, cancel on timeout, download + verify. */
async function runExport(server, id, { saveAs, timeoutMs = SHORT_EXPORT_TIMEOUT_MS, label = 'export', preset = '720p', fps = 12 } = {}) {
  const before = await getProject(server, id);
  if (!before.episode?.id) return { queued: false, reason: 'no episode', status: 'not_attempted' };
  const q = await creative(server, `/projects/${id}/render`, { method: 'POST', body: { kind: 'export', preset, fps } });
  if (q.status !== 202) return { queued: false, httpStatus: q.status, response: q.data, status: 'not_queued' };
  const rid = q.data.render.id;
  const t0 = Date.now();
  const progress = [];
  const { project, render, ms, timedOut } = await waitRender(server, id, rid, { timeout: timeoutMs, poll: 1000, onTick: (r, at) => progress.push({ at, status: r.status, progress: round(r.progress || 0) }) });
  if (timedOut) {
    const c = await creative(server, `/projects/${id}/cancel`, { method: 'POST', body: {} });
    const afterCancel = await getProject(server, id);
    return { queued: true, timedOut: true, renderId: rid, waitedMs: Date.now() - t0, statusAfterCancel: afterCancel.renders?.find(r => r.id === rid)?.status, cancelHttp: c.status, projectStatus: afterCancel.status, progressSamples: progress.slice(-3) };
  }
  const out = { queued: true, timedOut: false, renderId: rid, waitedMs: ms, progressSamples: progress.slice(0, 3), ...exportSummary(render, project, null, null) };
  if (render?.status === 'done') {
    const media = await rawFetch(server, `/api/creative/projects/${id}/media/${rid}`);
    if (media.status === 200) {
      const buf = media.data;
      const file = join(OUT, saveAs);
      await writeFile(file, buf);
      const freshProbe = await probeFile(file);
      Object.assign(out, exportSummary(render, project, freshProbe, { path: `cache/conversation-acceptance/${saveAs}`, bytes: buf.length, sha256: sha256(buf), mediaHttp: media.status, mediaType: media.type }));
      const probe = freshProbe.format || {};
      const streams = freshProbe.streams || [];
      const v = streams.find(s => s.codec_type === 'video') || {};
      const a = streams.find(s => s.codec_type === 'audio') || {};
      out.verified = {
        ffprobeDuration: Number(probe.duration) || null, formatDuration: Number(probe.format?.duration) || null,
        videoCodec: v.codec_name || null, width: v.width || null, height: v.height || null, frameRate: v.r_frame_rate || null,
        audioCodec: a.codec_name || null, audioSampleRate: Number(a.sample_rate) || null, audioChannels: a.channels || null,
        bytesMatchManifest: m(render)?.size != null ? Number(m(render).size) === buf.length : null,
        shaMatchesManifest: (m(render)?.sha256 || m(render)?.sha) ? String(m(render).sha256 || m(render).sha) === out.file.sha256 : null,
      };
    } else out.mediaError = { status: media.status, body: typeof media.data === 'string' ? media.data.slice(0, 200) : String(media.data?.error || '').slice(0, 200) };
  }
  return out;
  function m(r) { return r?.manifest || {}; }
}

/** Derive acceptance metrics from a project object. */
function productionMetrics(p, ms) {
  const e = p.episode || null;
  const lines = e?.lines || [];
  const spoken = lines.filter(l => !l.silent && String(l.text || '').trim());
  const silent = lines.filter(l => l.silent || !String(l.text || '').trim());
  const scenes = p.creative?.screenplay?.scenes || [];
  const stageScenes = e?.stage?.scenes || [];
  const chars = p.creative?.characters || [];
  const cues = e?.cues || [];
  const sound = e?.soundCues || [];
  const resources = p.creative?.resources || {};
  const usage = p.usage || {};
  return {
    prompt: p.brief?.raw, projectId: p.id, title: p.title, status: p.status, jobStatus: p.job?.status, error: p.lastError ? { stage: p.lastError.stage, code: p.lastError.code, message: String(p.lastError.message || '').slice(0, 600) } : null,
    provider: { kind: p.provider?.kind, model: p.provider?.model, usageModel: usage.model || null },
    clarificationQuestions: (p.messages || []).filter(m => m.role === 'assistant' && /\?\s*$/.test(String(m.text || '').trim())).length,
    interventions: (p.messages || []).filter(m => m.role === 'user').length,
    usage: { calls: usage.calls || 0, inputTokens: usage.inputTokens || 0, outputTokens: usage.outputTokens || 0, costUsd: usage.costUsd || 0, byStage: usage.byStage || {} },
    operations: (p.activity || []).filter(a => a.type === 'project' || a.type === 'render' || a.type === 'artifact').length,
    assets: { resolved: resources.resolved ?? null, items: (resources.items || []).length, reused: (resources.reused || []).length, created: (resources.created || []).length, failed: (resources.failed || []).length, warnings: (resources.warnings || []).length },
    stageCounts: (p.stages || []).reduce((acc, s) => { acc[s.status] = (acc[s.status] || 0) + 1; return acc; }, {}),
    stages: (p.stages || []).map(s => ({ id: s.id, status: s.status, attempts: s.attempts || 0 })),
    validation: {
      episodeValid: Boolean(e?.id && e?.stage?.version === 1 && Array.isArray(lines) && lines.length),
      review: p.creative?.review ? { verdict: p.creative.review.verdict || null, stats: p.creative.review.stats || null, issues: (p.creative.review.issues || []).length } : null,
      qa: (() => { const q = p.creative?.qa?.review || p.creative?.qa; return q && (Array.isArray(q.checks) || q.ok !== undefined) ? { ok: q.ok, checks: (q.checks || []).length, failed: (q.checks || []).filter(c => c.ok === false).map(c => c.id), issues: (q.issues || []).length, summary: q.summary || null } : null; })(),
    },
    repairs: { stagesRetried: (p.stages || []).filter(s => (s.attempts || 0) > 1).map(s => `${s.id}x${s.attempts}`), repairActivities: (p.activity || []).filter(a => /repair|fixed|retry/i.test(a.message || '')).length },
    destination: { genre: p.brief?.structured?.genre, tone: p.brief?.structured?.tone, targetDuration: p.brief?.structured?.durationSeconds, artDirection: p.brief?.structured?.artDirection || null },
    episode: e ? {
      episodeId: p.episodeId || e.id, durationSeconds: round(lines.reduce((a, l) => a + l.duration, 0)), lineCount: lines.length, spokenLines: spoken.length, silentLines: silent.length,
      scenes: scenes.length, sceneList: scenes.map(s => ({ id: s.id, title: s.title, location: s.location, lines: s.lines?.length || 0 })),
      outlineLocations: [...new Set((p.creative?.outline?.scenes || []).map(s => s.location))],
      backdrops: stageScenes.filter(s => s.backdrop).length, props: stageScenes.reduce((a, s) => a + (s.props?.length || 0), 0), placements: stageScenes.reduce((a, s) => a + (s.placements?.length || 0), 0),
      actors: (e.stage?.actors || []).map(a => ({ id: a.id, name: a.name, rig: a.rig?.base || null, role: a.role || null })),
      characters: chars.map(c => ({ id: c.id, name: c.name, role: c.role, rigBase: c.rig?.base || null, appearance: c.appearance || '', personality: c.personality || '' })),
      distinctShots: [...new Set(lines.map(l => l.shot).filter(Boolean))], cameraKeyframedLines: lines.filter(l => l.camera?.keyframes?.length).length,
      silentWithAction: (p.creative?.screenplay?.scenes || []).reduce((a, s) => a + (s.lines || []).filter(l => l.silent && String(l.action || '').trim()).length, 0),
      propsWithOwner: stageScenes.reduce((a, s) => a + (s.props || []).filter(pr => pr.ownerId).length, 0),
      propKinds: [...new Set(stageScenes.flatMap(s => (s.props || []).map(pr => pr.kind)))],
      backdropsPerScene: stageScenes.map(s => ({ id: s.id, hasBackdrop: Boolean(s.backdrop) })),
      cues: cues.map(c => c.type), cueCount: cues.length, soundCueCount: sound.length, soundKinds: sound.reduce((acc, c) => { acc[c.kind] = (acc[c.kind] || 0) + 1; return acc; }, {}),
      voices: lines.filter(l => l.voice || (l.audio && l.audio.kind === 'voice')).length,
      editorial: e.editorial?.mode || null, artDirection: e.artDirection || null,
      visual: { style: p.creative?.visual?.style || null, era: p.creative?.visual?.era || null, mood: p.creative?.visual?.mood || null, palette: p.creative?.visual?.palette || [] },
      concept: { title: p.creative?.concept?.title || null, logline: p.creative?.concept?.logline || null, premise: String(p.creative?.concept?.premise || '').slice(0, 400) },
      maxLoopCueSeconds: Math.max(0, ...sound.map(c => Number(c.duration) || 0)),
      avgLineSeconds: lines.length ? round(lines.reduce((a, l) => a + l.duration, 0) / lines.length) : 0,
      avgLinesPerScene: scenes.length ? round(lines.length / scenes.length) : 0,
    } : null,
    storyboardFrames: (p.storyboard?.frames || []).length, storyboardHasContactSheet: Boolean(p.storyboard?.file),
    versions: (p.versions || []).map(v => ({ id: v.id, label: v.label, reason: v.reason })),
    messages: (p.messages || []).map(m => ({ role: m.role, text: String(m.text || '').slice(0, 700), meta: m.meta || null })),
    preview: p.preview || null, renders: (p.renders || []).map(r => ({ id: r.id, kind: r.kind, status: r.status, error: r.error ? String(r.error).slice(0, 200) : null, options: r.options })),
    productionMs: ms ?? null,
    firstPreviewDoneMs: null,
    activityTail: (p.activity || []).slice(-14).map(a => ({ seq: a.seq, type: a.type, stage: a.stage || null, status: a.status || null, message: a.message })),
  };
}

/* ------------------------------------------------------------------ checks */
const checks = () => ({});
function addCheck(obj, id, status, detail) { obj[id] = { status, detail }; }
const pass = (c, id, detail) => addCheck(c, id, 'pass', detail);
const fail = (c, id, detail) => addCheck(c, id, 'fail', detail);
const blocked = (c, id, detail) => addCheck(c, id, 'blocked', detail);
const n_a = (c, id, detail) => addCheck(c, id, 'n/a', detail);

function firstPreviewEvidence(server, id) { return creative(server, `/projects/${id}/frame.png?t=1`); }

/* ------------------------------------------------------------------ TEST A / B: long briefs */
async function autoPreviewEvidence(server, key, p, run, res) {
  // The automatic preview render is queued by the render.preview stage; it can still be settling when the job completes.
  let prev = (p.renders || []).find(r => r.kind === 'preview');
  let waited;
  for (let i = 0; i < 30 && !prev; i++) { await delay(250); const fresh = await getProject(server, p.id); prev = (fresh.renders || []).find(r => r.kind === 'preview'); waited = fresh; }
  const skipNote = (res.metrics.activityTail || []).map(a => a.message).find(x => /preview render skipped/i.test(x || '')) || null;
  res.preview = { renderId: prev?.id || null, queued: Boolean(prev), skippedNote: skipNote };
  if (!prev) { fail(res.checks, 'preview_render', skipNote ? `no preview render was queued: "${skipNote}"` : 'no automatic preview render was queued'); return; }
  const wr = await waitRender(server, p.id, prev.id, { timeout: 90000 });
  Object.assign(res.preview, { status: wr.render?.status, ms: wr.ms, error: wr.render?.error ? String(wr.render.error).slice(0, 300) : null, manifestDuration: wr.render?.manifest?.duration ?? null, frames: wr.render?.manifest?.frames ?? null });
  if (wr.render?.status === 'done') {
    const media = await rawFetch(server, `/api/creative/projects/${p.id}/media/${prev.id}`);
    res.preview.mediaHttp = media.status; res.preview.mediaBytes = media.data?.length || 0;
    if (media.status === 200 && media.data?.length > 1000) {
      await writeFile(join(OUT, `preview-${key}.mp4`), media.data);
      res.metrics.firstPreviewDoneMs = run.ms + wr.ms;
      pass(res.checks, 'preview_render', `automatic preview ${wr.render.manifest?.duration ?? '?'}s / ${wr.render.manifest?.frames ?? '?'} frames done in ${wr.ms} ms, ${media.data.length} bytes; first useful preview at ${res.metrics.firstPreviewDoneMs} ms`);
    } else fail(res.checks, 'preview_render', `preview render done but media HTTP ${media.status}`);
  } else fail(res.checks, 'preview_render', `preview render status=${wr.render?.status} error=${res.preview.error}`);
}

async function testLongBrief(server, { key, prompt, targetSeconds, tolerance, expected, exportTimeoutMs }) {
  const res = {};
  const run = await produce(server, prompt, { timeout: 120000 });
  const p = run.project;
  res.metrics = productionMetrics(p, run.ms);
  res.checks = checks();
  const m = res.metrics;
  if (m.clarificationQuestions === 0) pass(res.checks, 'zero_clarification_questions', '0 assistant clarification questions'); else fail(res.checks, 'zero_clarification_questions', `${m.clarificationQuestions} clarification question(s)`);
  if (p.status === 'completed' && p.episode?.id) {
    pass(res.checks, 'production_completed', `completed in ${run.ms} ms; title "${p.title}"`);
    const dur = m.episode.durationSeconds;
    if (Math.abs(dur - targetSeconds) <= tolerance) pass(res.checks, 'duration', `${dur}s vs target ${targetSeconds}s (±${tolerance}s)`); else fail(res.checks, 'duration', `${dur}s vs target ${targetSeconds}s (±${tolerance}s)`);
    if (m.validation.episodeValid) pass(res.checks, 'valid_episode', `episode ${m.episode.episodeId} saved + validated (network revision ${p.episodeRevision}); review verdict ${m.validation.review?.verdict}; QA ${JSON.stringify(m.validation.qa?.ok)}${m.validation.qa?.failed?.length ? ' failed=' + m.validation.qa.failed.join(',') : ''}`); else fail(res.checks, 'valid_episode', 'episode missing/invalid');
    if (key === 'A') evaluateA(res, p);
    if (key === 'B') evaluateB(res, p, report.scenarios.A?.metrics);
  } else {
    fail(res.checks, 'production_completed', `status=${p.status}; failed stage=${m.error?.stage}; ${m.error?.code}: ${String(m.error?.message || '').slice(0, 260)}`);
    for (const id of Object.keys(expected)) if (id !== 'zero_clarification_questions') blocked(res.checks, id, 'production did not reach an episode');
    // Confirm the failure is deterministic: one resume attempt from the failed stage.
    const before = p.stages?.find(s => s.id === m.error?.stage);
    const r = await creative(server, `/projects/${p.id}/resume`, { method: 'POST', body: {} });
    const again = await waitIdle(server, p.id, { timeout: 60000 });
    res.resumeAttempt = { httpStatus: r.status, statusAfter: again.project.status, errorAfter: again.project.lastError ? { stage: again.project.lastError.stage, code: again.project.lastError.code, message: String(again.project.lastError.message || '').slice(0, 300) } : null, ms: again.ms, stageAttemptsBefore: before?.attempts || 0, stageAttemptsAfter: again.project.stages?.find(s => s.id === m.error?.stage)?.attempts || 0, episodes: again.project.episode ? 1 : 0, versions: again.project.versions?.length || 0 };
    res.metrics.afterResume = { status: again.project.status, error: res.resumeAttempt.errorAfter, attempts: res.resumeAttempt.stageAttemptsAfter, productionMs: again.ms };
  }
  if (p.episode?.id) {
    // Preview clip (automatic).
    await autoPreviewEvidence(server, key, p, run, res);
    // Frames / storyboard contact sheet.
    const frame = await creative(server, `/projects/${p.id}/frame.png?t=2`);
    const sheet = await creative(server, `/projects/${p.id}/storyboard.png`);
    res.frames = { frameHttp: frame.status, frameType: frame.type, frameBytes: frame.data?.length || 0, storyboardHttp: sheet.status, storyboardBytes: sheet.data?.length || 0, storyboardFramesInProject: m.storyboardFrames };
    if (frame.status === 200 && frame.type.includes('png') && frame.data?.length > 5000) { await writeFile(join(OUT, `frame-${key}.png`), frame.data); pass(res.checks, 'storyboard_frames', `frame.png ${frame.data.length} bytes PNG; storyboard.png ${sheet.status === 200 ? sheet.data.length + ' bytes' : 'HTTP ' + sheet.status}; project.storyboard frames=${m.storyboardFrames} for ${m.episode.scenes} scenes`); } else fail(res.checks, 'storyboard_frames', `frame.png HTTP ${frame.status} ${frame.type}; storyboard.png HTTP ${sheet.status}`);
    if (sheet.status === 200 && sheet.data?.length > 5000) await writeFile(join(OUT, `storyboard-${key}.png`), sheet.data);
    // Full export (5-min attempt for A, 3-min for B) with a hard timeout.
    res.export = await runExport(server, p.id, { saveAs: `export-${key}.mp4`, timeoutMs: exportTimeoutMs, label: key });
    if (res.export.status === 'done' && res.export.verified) {
      const v = res.export.verified;
      const ok = Math.abs((v.ffprobeDuration || 0) - m.episode.durationSeconds) <= 1.5 && v.videoCodec === 'h264' && v.audioCodec === 'aac' && v.width === 1280 && v.height === 720 && res.export.file.bytes > 100000;
      (ok ? pass : fail)(res.checks, 'export_verified', `ffprobe ${v.ffprobeDuration}s ${v.videoCodec} ${v.width}x${v.height}@${v.frameRate} + ${v.audioCodec}; file ${res.export.file.bytes} bytes sha256=${res.export.file.sha256.slice(0, 16)}…; manifest bytesMatch=${v.bytesMatchManifest} shaMatch=${v.shaMatchesManifest}; export took ${res.export.waitedMs} ms`);
    } else {
      const why = res.export.timedOut ? `exceeded hard timeout ${exportTimeoutMs / 1000}s, cancel sent (render status now ${res.export.statusAfterCancel || '?'})` : (res.export.status === 'not_queued' ? `POST /render refused: HTTP ${res.export.httpStatus} ${JSON.stringify(res.export.response).slice(0, 220)}` : `render status=${res.export.status} error=${String(res.export.error || res.export.mediaError?.body || '').slice(0, 260)}`);
      fail(res.checks, 'export_verified', why);
    }
    report.exports[key] = { projectId: p.id, ...res.export };
  } else {
    blocked(res.checks, 'preview_render', 'no episode exists');
    blocked(res.checks, 'storyboard_frames', 'no episode exists');
    blocked(res.checks, 'export_verified', `no episode exists to export; full ${targetSeconds}s MP4 export could not be attempted`);
  }
  report.scenarios[key] = res;
  return res;
}

function evaluateA(res, p) {
  const m = res.metrics, e = m.episode;
  const chars = e.characters;
  const roles = chars.map(c => `${c.name} (${c.role})`).join(', ');
  const hasAstronauts = chars.filter(c => /astronaut|cosmonaut|space/i.test(`${c.role} ${c.name} ${c.appearance}`)).length >= 2;
  const hasAgent = chars.some(c => /real estate|agent|broker|realtor/i.test(`${c.role} ${c.name} ${c.appearance}`));
  if (chars.length >= 3 && hasAstronauts && hasAgent) pass(res.checks, 'original_characters', `${chars.length} characters: ${roles} (two astronauts + real-estate agent); rigs ${[...new Set(chars.map(c => c.rigBase))].join(', ')}`); else addCheck(res.checks, 'original_characters', hasAstronauts || hasAgent ? 'partial' : 'fail', `characters: ${roles || 'none'}`);
  const locs = [...new Set(e.sceneList.map(s => s.location))];
  if (e.scenes >= 5 && e.backdrops === e.scenes && locs.length >= 2) pass(res.checks, 'scenes_locations_backdrops', `${e.scenes} scenes at ${locs.length} stage locations [${locs.join(', ')}], ${e.backdrops}/${e.scenes} scenes carry a generated vector backdrop, ${e.placements} actor placements`); else fail(res.checks, 'scenes_locations_backdrops', `scenes=${e.scenes}, backdrops=${e.backdrops}, locations=[${locs.join(', ')}]`);
  const spaceyLoc = /studio|space|moon|lunar|ship|bridge|orbit/i.test(e.sceneList.map(s => `${s.title} ${s.location}`).join(' '));
  const spaceyText = /astronaut|moon|lunar|orbit|spacecraft|rocket|galaxy|intergalactic/i.test(`${e.concept.logline} ${e.concept.premise} ${(p.creative.screenplay.scenes || []).map(s => s.lines.map(l => `${l.text} ${l.action || ''}`).join(' ')).join(' ')}`);
  addCheck(res.checks, 'premise_and_locations_relevant', spaceyLoc && spaceyText ? 'pass' : (spaceyText ? 'partial' : 'fail'), `scene settings [${e.sceneList.map(s => `${s.title}@${s.location}`).join(' | ')}]; space vocabulary in titles/locations=${spaceyLoc}, in concept/dialogue=${spaceyText}; concept logline "${e.concept.logline}"`);
  if (e.spokenLines > 0 && e.silentLines > 0 && e.silentWithAction >= 1) pass(res.checks, 'dialogue_action_silent', `${e.spokenLines} spoken dialogue lines, ${e.silentLines} silent/action beats (${e.silentWithAction} with explicit action text), avg ${e.avgLineSeconds}s/line, ${e.avgLinesPerScene} lines/scene`); else fail(res.checks, 'dialogue_action_silent', `spoken=${e.spokenLines}, silent=${e.silentLines}, silentWithAction=${e.silentWithAction}`);
  if (e.props > 0 && e.propsWithOwner > 0) pass(res.checks, 'object_interactions', `${e.props} props across scenes (${e.propsWithOwner} attached to an actor as held/handled props; kinds: ${e.propKinds.slice(0, 10).join(', ')})`); else fail(res.checks, 'object_interactions', `props=${e.props}, propsWithOwner=${e.propsWithOwner}`);
  if (e.distinctShots.length >= 2 && e.cameraKeyframedLines > 0) pass(res.checks, 'camera_coverage', `shots [${e.distinctShots.join(', ')}]; ${e.cameraKeyframedLines}/${e.lineCount} lines carry camera keyframes; ${e.placements} placements`); else fail(res.checks, 'camera_coverage', `shots=[${e.distinctShots.join(', ')}], cameraKeyframed=${e.cameraKeyframedLines}`);
  if (e.soundCueCount > 0 && (e.soundKinds.sfx || 0) > 0 && (e.soundKinds.ambience || 0) > 0 && e.voices === 0) pass(res.checks, 'sound_cues', `${e.soundCueCount} non-speech cues ${JSON.stringify(e.soundKinds)}; voice lines=${e.voices}; longest cue ${e.maxLoopCueSeconds}s`); else fail(res.checks, 'sound_cues', JSON.stringify(e.soundKinds));
  const cueTypes = new Set(e.cues);
  if (cueTypes.has('bumper') && cueTypes.has('credits')) pass(res.checks, 'graphics_cues', `cues: ${e.cues.join(', ')}`); else fail(res.checks, 'graphics_cues', `cues: ${e.cues.join(', ')}`);
  const look = `${m.destination.artDirection} ${e.artDirection} ${JSON.stringify(e.visual)}`;
  const retro = /retro|sci-?fi|orbit|space|futur|neon/i.test(look);
  addCheck(res.checks, 'retro_scifi_aesthetic', retro ? 'pass' : 'partial', `brief artDirection="${m.destination.artDirection}", episode art="${e.artDirection}", visual=${JSON.stringify(e.visual)}; brief asked for "retro science-fiction aesthetic and dry humor" — visual palette/era lean sci-fi (${retro}) but the structured artDirection is just "${m.destination.artDirection}"`);
}
function evaluateB(res, p, aMetrics) {
  const m = res.metrics, e = m.episode;
  const chars = e.characters;
  if (m.destination.genre === 'mystery') pass(res.checks, 'genre_mystery', `structured genre="${m.destination.genre}", tone="${m.destination.tone}", art="${e.artDirection}", visual style "${e.visual.style}"`); else fail(res.checks, 'genre_mystery', `genre="${m.destination.genre}"`);
  const aChars = aMetrics?.episode?.characters || [];
  const sharedNames = chars.filter(c => aChars.some(a => a.name === c.name || a.role === c.role)).map(c => c.name);
  const distinctCast = chars.length >= 3 && sharedNames.length === 0;
  if (distinctCast) pass(res.checks, 'distinct_cast', `${chars.length} characters: ${chars.map(c => `${c.name} (${c.role})`).join(', ')}; none shared with Test A's cast [${aChars.map(c => c.name).join(', ')}]`); else addCheck(res.checks, 'distinct_cast', sharedNames.length ? 'partial' : 'fail', `cast ${chars.map(c => c.name + '/' + c.role).join(', ')}; shared with A: ${sharedNames.join(', ') || 'none'}`);
  const aLocs = (aMetrics?.episode?.sceneList || []).map(s => s.location);
  const locs = e.sceneList.map(s => s.location);
  const locDiffers = JSON.stringify(locs) !== JSON.stringify(aLocs);
  const storyDiffers = aMetrics ? (m.destination.genre !== aMetrics.destination.genre && JSON.stringify(e.sceneList.map(s => s.title)) !== JSON.stringify(aMetrics.episode.sceneList.map(s => s.title))) : true;
  const pacingDiffers = aMetrics ? (Math.abs(e.avgLinesPerScene - aMetrics.episode.avgLinesPerScene) >= 1 || Math.abs(e.avgLineSeconds - aMetrics.episode.avgLineSeconds) >= 0.5) : true;
  addCheck(res.checks, 'different_story_locations_pacing', storyDiffers && locDiffers ? (pacingDiffers ? 'pass' : 'partial') : 'fail', `story differs from A=${storyDiffers} (${e.sceneList.map(s => `${s.title}@${s.location}`).join(' | ')}); location sequence differs=${locDiffers} (A [${aLocs.join(',')}] vs B [${locs.join(',')}]); pacing: ${e.avgLinesPerScene} lines/scene & ${e.avgLineSeconds}s/line vs A ${aMetrics?.episode?.avgLinesPerScene} & ${aMetrics?.episode?.avgLineSeconds}s (differs=${pacingDiffers})${pacingDiffers ? '' : ' — the deterministic writer reuses the same beat template'}`);
  const hook = /same sentence|every book|ends? with|last sentence|manuscript|sentence/i.test(`${e.concept.logline} ${e.concept.premise} ${(p.creative.screenplay.scenes || []).map(s => s.lines.map(l => `${l.text} ${l.action || ''}`).join(' ')).join(' ')}`);
  const libLoc = locs.filter(l => l === 'library').length;
  addCheck(res.checks, 'story_specificity', hook ? 'pass' : (libLoc >= 2 ? 'partial' : 'fail'), `librarian cast + ${libLoc}/${locs.length} scenes in "library"=${libLoc > 0}; the "every book ends with the same sentence" hook appears in concept/dialogue=${hook}; concept logline "${e.concept.logline}"; premise "${String(e.concept.premise).slice(0, 160)}"`);
}

/* ------------------------------------------------------------------ TEST C: surprise me + verified export */
async function testC(server) {
  const res = { checks: checks() };
  const run = await produce(server, PROMPT_C, { timeout: 120000 });
  const p = run.project;
  const m = productionMetrics(p, run.ms);
  res.metrics = m;
  if (m.clarificationQuestions === 0) pass(res.checks, 'zero_clarification_questions', '0 clarification questions for "Surprise me"'); else fail(res.checks, 'zero_clarification_questions', `${m.clarificationQuestions} questions asked`);
  if (p.status === 'completed' && p.episode?.id) pass(res.checks, 'production_completed', `completed in ${run.ms} ms; title "${p.title}"`); else fail(res.checks, 'production_completed', `status=${p.status} ${JSON.stringify(m.error)}`);
  // Sensible defaults: genre/tone/duration/scene count chosen without asking.
  const defaults = { genre: m.destination.genre, tone: m.destination.tone, targetDuration: m.destination.targetDuration, scenes: m.episode?.scenes ?? 0 };
  res.defaults = defaults;
  if (m.episode && m.episode.scenes >= 3 && m.episode.durationSeconds >= 20 && m.episode.durationSeconds <= 120) pass(res.checks, 'sensible_defaults', JSON.stringify(defaults)); else fail(res.checks, 'sensible_defaults', JSON.stringify(defaults));
  if (m.validation.episodeValid && m.episode.spokenLines > 0) pass(res.checks, 'valid_episode', `${m.episode.durationSeconds}s, ${m.episode.scenes} scenes, ${m.episode.spokenLines} spoken / ${m.episode.silentLines} silent lines, ${m.episode.characters.length} characters`); else fail(res.checks, 'valid_episode', 'missing/invalid episode');
  // Preview clip produced automatically by render.preview.
  if (p.episode?.id) {
    const prev = (p.renders || []).find(r => r.kind === 'preview');
    res.preview = { renderId: prev?.id || p.preview?.renderId, initialStatus: prev?.status || p.preview?.status };
    if (!prev) fail(res.checks, 'preview_clip', 'no preview render queued');
    else {
      const wr = await waitRender(server, p.id, prev.id, { timeout: 90000 });
      const r = wr.render;
      res.preview.status = r?.status; res.preview.ms = wr.ms; res.preview.manifestDuration = r?.manifest?.duration ?? null; res.preview.frames = r?.manifest?.frames ?? null;
      res.metrics.firstPreviewDoneMs = run.ms + wr.ms;
      if (r?.status === 'done') {
        const media = await rawFetch(server, `/api/creative/projects/${p.id}/media/${prev.id}`);
        res.preview.mediaHttp = media.status; res.preview.mediaBytes = media.data?.length || 0; res.preview.mediaType = media.type;
        if (media.status === 200 && media.data?.length > 1000) { await writeFile(join(OUT, 'preview-C.mp4'), media.data); pass(res.checks, 'preview_clip', `preview ${r.manifest?.duration}s, ${media.data.length} bytes in ${wr.ms} ms; first useful preview at ${res.metrics.firstPreviewDoneMs} ms`); }
        else fail(res.checks, 'preview_clip', `preview render done but media download failed: ${media.status}`);
      } else fail(res.checks, 'preview_clip', `preview render status=${r?.status} error=${r?.error}`);
    }
    const frame = await creative(server, `/projects/${p.id}/frame.png?t=2`);
    const sheet = await creative(server, `/projects/${p.id}/storyboard.png`);
    res.frames = { frameHttp: frame.status, frameType: frame.type, frameBytes: frame.data?.length || 0, storyboardHttp: sheet.status, storyboardBytes: sheet.data?.length || 0, storyboardFramesInProject: m.storyboardFrames };
    if (frame.status === 200 && frame.type.includes('png') && frame.data?.length > 5000) { await writeFile(join(OUT, 'frame-C.png'), frame.data); pass(res.checks, 'frame_png', `${frame.data.length} bytes PNG via /frame.png`); } else fail(res.checks, 'frame_png', `HTTP ${frame.status} ${frame.type}`);
    if (sheet.status === 200 && sheet.type.includes('png') && sheet.data?.length > 5000) { await writeFile(join(OUT, 'storyboard-C.png'), sheet.data); pass(res.checks, 'storyboard_sheet', `${sheet.data.length} bytes via /storyboard.png; ${m.storyboardFrames} per-line thumbnails in project.storyboard`); } else fail(res.checks, 'storyboard_sheet', `HTTP ${sheet.status} ${sheet.type}`);
    if (m.episode && m.episode.backdrops >= m.episode.scenes && m.episode.props > 0 && m.episode.distinctShots.length >= 2 && m.episode.cueCount > 0 && m.episode.soundCueCount > 0) pass(res.checks, 'craft_coverage', `${m.episode.backdrops}/${m.episode.scenes} backdrops, ${m.episode.props} props, ${m.episode.cameraKeyframedLines}/${m.episode.lineCount} camera-keyframed lines, shots [${m.episode.distinctShots.join(', ')}], cues [${[...new Set(m.episode.cues)].join(', ')}], sound ${JSON.stringify(m.episode.soundKinds)}`); else fail(res.checks, 'craft_coverage', 'missing backdrops/props/camera variety/cues/sound');
    const exp = await runExport(server, p.id, { saveAs: 'export-C.mp4', timeoutMs: SHORT_EXPORT_TIMEOUT_MS, label: 'C' });
    res.export = exp;
    report.exports.C = { projectId: p.id, ...exp };
    if (exp.status === 'done' && exp.verified) {
      const v = exp.verified;
      const ok = v.videoCodec === 'h264' && v.audioCodec === 'aac' && v.width === 1280 && v.height === 720 && Math.abs((v.ffprobeDuration || 0) - m.episode.durationSeconds) <= 1 && exp.file.bytes > 100000;
      (ok ? pass : fail)(res.checks, 'export_verified', `ffprobe ${v.ffprobeDuration}s ${v.videoCodec} ${v.width}x${v.height} @ ${v.frameRate}, ${v.audioCodec} ${v.audioSampleRate}Hz/${v.audioChannels}ch; file ${exp.file.bytes} bytes sha256=${exp.file.sha256.slice(0, 16)}…; manifest verified=${exp.manifestSha ? 'sha present' : 'manifest sha missing'}, bytesMatchManifest=${v.bytesMatchManifest}, shaMatchesManifest=${v.shaMatchesManifest}; export took ${exp.waitedMs} ms`);
    } else fail(res.checks, 'export_verified', `export ${exp.status || exp.error || 'not done'}${exp.timedOut ? ' (hard timeout, cancelled)' : ''} ${exp.mediaError ? JSON.stringify(exp.mediaError) : ''}`);
  }
  report.scenarios.C = res;
  return { res, project: p };
}

/* ------------------------------------------------------------------ TEST D: targeted revision */
function lineTexts(scene) { return (scene?.lines || []).map(l => l.silent ? '[silent]' : String(l.text || '')); }
function sceneTexts(p, idx) { return lineTexts(p.creative?.screenplay?.scenes?.[idx]); }
function musicCues(p) { return (p.episode?.soundCues || []).filter(c => c.kind === 'music' || /^music[_-]/i.test(String(c.recipe || '')) || /music/i.test(String(c.label || '')) && c.kind !== 'sfx').map(c => ({ id: c.id, kind: c.kind, recipe: c.recipe, label: c.label, start: c.start })); }
function endingHash(p) { const sc = p.creative?.screenplay?.scenes || []; const last = sc[sc.length - 1]; const e = p.episode; const tailTexts = (e?.lines || []).slice(-6).map(l => `${l.sceneId}|${l.silent ? '[silent]' : l.text}`); return { lastSceneLines: lineTexts(last), lastSceneId: last?.id || null, tailTexts, hash: textHash({ lastSceneLines: lineTexts(last), tailTexts, endingCue: (e?.cues || []).filter(c => c.type === 'credits').map(c => c.title) }) }; }

async function testD(server, { baseKey = 'D' } = {}) {
  const res = { checks: checks(), base: {}, steps: [] };
  const run = await produce(server, PROMPT_B2, { timeout: 120000 });
  let p = run.project;
  res.base = { prompt: PROMPT_B2, projectId: p.id, status: p.status, ms: run.ms, note: 'Completed base production for Test D: a 120 s two-minute mystery with a suspect (librarian/suspect cast), chosen over the 180 s Test B brief so the revision, updated preview and updated export stay short. It exercises the same villain/antagonist path.' };
  if (p.status !== 'completed' || !p.episode?.id) { res.base.metrics = productionMetrics(p, run.ms); fail(res.checks, 'base_completed', `base production status=${p.status} ${JSON.stringify(p.lastError)?.slice(0, 300)}`); report.scenarios.D = res; return res; }
  pass(res.checks, 'base_completed', `120 s mystery completed in ${run.ms} ms, title "${p.title}"`);
  // Wait for the base preview clip so "updated preview" is meaningful.
  const basePreview = (p.renders || []).find(r => r.kind === 'preview');
  if (basePreview) await waitRender(server, p.id, basePreview.id, { timeout: 60000 });
  p = await getProject(server, p.id);
  const before = structuredClone(p);
  const beforeEnding = endingHash(p);
  const beforeScenes = before.creative.screenplay.scenes.map(s => ({ id: s.id, title: s.title, location: s.location, lines: lineTexts(s), hash: textHash(lineTexts(s)) }));
  const beforeVillains = before.creative.characters.filter(c => /villain|suspect|antagonist|mastermind/i.test(c.role || '')).map(c => ({ id: c.id, name: c.name, role: c.role, appearance: c.appearance, personality: c.personality, emotion: c.emotion }));
  const beforeMusic = musicCues(before);
  res.base.before = { title: before.title, chars: before.creative.characters.map(c => ({ id: c.id, name: c.name, role: c.role, appearance: c.appearance, rig: c.rig?.base })), scenes: beforeScenes.map(s => ({ id: s.id, title: s.title, location: s.location, lines: s.lines })), villains: beforeVillains, musicCues: beforeMusic, endingHash: beforeEnding.hash, versions: before.versions.map(v => v.label), previewRenderId: before.preview?.renderId, episodeRevision: before.episodeRevision };
  // Send the exact Test D request.
  const t0 = Date.now();
  const sent = await creative(server, `/projects/${p.id}/messages`, { method: 'POST', body: { text: PROMPT_D } });
  res.steps.push({ action: 'send D message', http: sent.status, kind: sent.data?.kind, jobKind: sent.data?.job?.kind });
  const after = await waitIdle(server, p.id, { timeout: 120000 });
  res.revisionMs = after.ms;
  p = await getProject(server, p.id);
  const afterScenes = p.creative.screenplay.scenes.map(s => ({ id: s.id, title: s.title, location: s.location, lines: lineTexts(s), hash: textHash(lineTexts(s)) }));
  const afterVillains = p.creative.characters.filter(c => /villain|suspect|antagonist|mastermind/i.test(c.role || '')).map(c => ({ id: c.id, name: c.name, role: c.role, appearance: c.appearance, personality: c.personality, emotion: c.emotion }));
  const afterMusic = musicCues(p);
  const afterEnding = endingHash(p);
  const assistant = [...(p.messages || [])].reverse().find(m => m.role === 'assistant');
  res.after = { status: p.status, error: p.lastError, versionIndex: p.versionIndex, versions: p.versions.map(v => ({ label: v.label, reason: v.reason })), previewRenderId: p.preview?.renderId, episodeRevision: p.episodeRevision, scenes: afterScenes.map(s => ({ id: s.id, title: s.title, location: s.location, lines: s.lines })), villains: afterVillains, musicCues: afterMusic, endingHash: afterEnding.hash, assistantReply: assistant?.text || '', activityTail: (p.activity || []).slice(-10).map(a => a.message) };
  if (p.status !== 'completed') fail(res.checks, 'revision_completed', `status=${p.status} error=${JSON.stringify(p.lastError)?.slice(0, 300)}`); else pass(res.checks, 'revision_completed', `revision job completed in ${after.ms} ms; new version "${p.versions.at(-1)?.label}"`);
  // (1) second scene replaced with press conference.
  const s2 = afterScenes[1] || {};
  const s2Lines = s2.lines || [];
  const s2Text = s2Lines.join(' ');
  const pressWords = /press|conference|reporter|journalist|microphone|question|statement|media|announce/i.test(`${s2.title} ${s2Text} ${JSON.stringify(p.creative.sceneDirections?.[s2.id] || {}).slice(0, 2000)}`);
  const pressInDialogue = /\bpress\b|conference|reporter|journalist|microphone|statement|media|announce|camera/i.test(s2Text);
  const s2Changed = s2.hash !== beforeScenes[1].hash;
  const exactReuse = s2Lines.filter(l => (beforeScenes[1].lines || []).includes(l)).length;
  const beforeSlots = (beforeScenes[1].lines || []).join(' ').match(/\b(the (?:librarian|villain|suspect|detective|agent|hero|lead)|Felix|Lena|Mina|Sable|Owen|Ada)\b/gi) || [];
  const mechanicalSlotSwap = exactReuse >= Math.max(1, s2Lines.length - 1) && beforeSlots.length > 0 && !pressInDialogue;
  const s2id = s2.id; const beforeStage = before.episode.stage?.scenes?.find(x => x.id === s2id); const afterStage = p.episode.stage?.scenes?.find(x => x.id === s2id);
  const backdropChanged = Boolean(afterStage && beforeStage && JSON.stringify(afterStage.backdrop || null) !== JSON.stringify(beforeStage.backdrop || null));
  const dirHint = p.creative.sceneDirections?.[s2id] || {};
  const titleOk = /press|conference/i.test(s2.title || '');
  const locOk = /press|studio/i.test(s2.location || '');
  res.secondScene = {
    before: { title: beforeScenes[1].title, location: beforeScenes[1].location, lines: beforeScenes[1].lines, backdropName: beforeStage?.backdrop?.name || beforeStage?.backdrop?.title || null },
    after: { title: s2.title, location: s2.location, lines: s2Lines, backdropName: afterStage?.backdrop?.name || afterStage?.backdrop?.title || null, backdropChanged, directionKeys: Object.keys(dirHint).slice(0, 12), directionTagline: dirHint.backdropHint || dirHint.tagline || dirHint.set || dirHint.locationTagline || null, summary: dirHint.summary || null },
    titleOk, locationOk: locOk, dialogueChanged: s2Changed, exactLinesReused: exactReuse, mechanicalSlotSwap, pressConferenceWordsInDialogue: pressInDialogue, pressConferenceWordsInTitleOrDirection: /press|conference/i.test(`${s2.title} ${JSON.stringify(dirHint).slice(0, 1500)}`),
  };
  const s2ok = titleOk && locOk && pressInDialogue && s2Changed;
  let s2status, s2detail;
  if (s2ok) { s2status = 'pass'; s2detail = `before "${beforeScenes[1].title}"@${beforeScenes[1].location} → after "${s2.title}"@${s2.location}; backdrop changed=${backdropChanged}; dialogue rewritten with press-conference content (${pressInDialogue}): ${s2Lines.map(l => l.slice(0, 60)).join(' / ')}`; }
  else if (titleOk && locOk && s2Changed) { s2status = 'partial'; s2detail = `title, location and backdrop changed to "${s2.title}"@${s2.location} (backdrop regenerated=${backdropChanged}), but the script was not rewritten as a press conference: ${exactReuse}/${s2Lines.length} dialogue lines are byte-identical to the replaced scene and press-conference vocabulary appears in the dialogue=${pressInDialogue}; after: ${s2Lines.map(l => l.slice(0, 78)).join(' / ')}`; }
  else { s2status = 'fail'; s2detail = `before "${beforeScenes[1].title}"@${beforeScenes[1].location} → after "${s2.title}"@${s2.location}; dialogue changed=${s2Changed}; press vocabulary in dialogue=${pressInDialogue}`; }
  addCheck(res.checks, 'second_scene_press_conference', s2status, s2detail);
  // (2) villain more intimidating: any villain/suspect/antagonist changed in creative or performance.
  const epBeforeLines = before.episode.lines.map(l => ({ a: l.actorId, e: l.acting?.action, em: l.direction?.[l.actorId]?.emotion }));
  const epAfterLines = p.episode.lines.map(l => ({ a: l.actorId, e: l.acting?.action, em: l.direction?.[l.actorId]?.emotion }));
  const villainIds = before.creative.characters.filter(c => /villain|suspect|antagonist|mastermind/i.test(c.role || '')).map(c => c.id);
  const perfBefore = before.episode.lines.filter(l => villainIds.includes(l.actorId)).map(l => JSON.stringify([l.acting, l.direction?.[l.actorId], l.performances]));
  const perfAfter = p.episode.lines.filter(l => villainIds.includes(l.actorId)).map(l => JSON.stringify([l.acting, l.direction?.[l.actorId], l.performances]));
  const villainDeltas = beforeVillains.map(v => {
    const a = afterVillains.find(x => x.id === v.id) || {};
    const appearanceAdded = a.appearance && a.appearance !== v.appearance ? String(a.appearance).slice(String(v.appearance || '').length).replace(/^[;,\s]+/, '') : '';
    return { id: v.id, name: v.name, role: v.role, appearanceChanged: a.appearance !== v.appearance, appearanceAdded: appearanceAdded.slice(0, 220), appearanceAddedIsRawRequestEcho: /Replace the second scene|preserve the original ending|remove the background music/i.test(appearanceAdded), personalityChanged: a.personality !== v.personality, emotionBefore: v.emotion, emotionAfter: a.emotion, rigBefore: before.episode.stage?.actors?.find(x => x.id === v.id)?.rig?.base || null, rigAfter: p.episode.stage?.actors?.find(x => x.id === v.id)?.rig?.base || null, outfitBefore: JSON.stringify(byId(before.episode.stage?.actors, v.id)?.rig?.clothing || null), outfitAfter: JSON.stringify(byId(p.episode.stage?.actors, v.id)?.rig?.clothing || null), costumeChanged: byId(before.episode.stage?.actors, v.id)?.rig?.base !== byId(p.episode.stage?.actors, v.id)?.rig?.base || JSON.stringify(byId(before.episode.stage?.actors, v.id)?.rig?.clothing || null) !== JSON.stringify(byId(p.episode.stage?.actors, v.id)?.rig?.clothing || null) };
  });
  const charChanged = villainDeltas.some(d => d.appearanceChanged || d.personalityChanged || d.costumeChanged);
  const perfChanged = textHash(perfBefore) !== textHash(perfAfter);
  res.villain = { identified: beforeVillains.map(v => `${v.name} (${v.role})`), identifiedCount: beforeVillains.length, before: beforeVillains, after: afterVillains, deltas: villainDeltas, appearanceOrPersonalityChanged: charChanged, actingChanged: perfChanged, emotionChanged: villainDeltas.some(d => d.emotionBefore !== d.emotionAfter) };
  if (!beforeVillains.length) fail(res.checks, 'villain_more_intimidating', 'no villain/suspect/antagonist role was identified in the base cast, so the request had no target');
  else {
    const meaningfulLook = villainDeltas.some(d => d.costumeChanged || d.personalityChanged || (d.appearanceChanged && !d.appearanceAddedIsRawRequestEcho));
    const rawEcho = villainDeltas.some(d => d.appearanceAddedIsRawRequestEcho);
    const d0 = villainDeltas[0];
    const dstr = `${res.villain.identified.join(', ')}: costume/rig changed=${villainDeltas.some(d => d.costumeChanged)}; personality changed=${villainDeltas.some(d => d.personalityChanged)}; appearance changed=${d0.appearanceChanged}${rawEcho ? ' (delta is the RAW USER REQUEST appended verbatim to "appearance": "' + d0.appearanceAdded.slice(0, 120) + '…")' : d0.appearanceChanged ? ` (added: "${d0.appearanceAdded.slice(0, 100)}")` : ''}; emotion ${d0.emotionBefore}→${d0.emotionAfter}; acting/direction changed=${perfChanged}`;
    if (meaningfulLook && perfChanged) pass(res.checks, 'villain_more_intimidating', dstr);
    else if (perfChanged || charChanged || villainDeltas.some(d => d.emotionChanged)) addCheck(res.checks, 'villain_more_intimidating', 'partial', dstr);
    else fail(res.checks, 'villain_more_intimidating', dstr);
  }
  // (3) music cues removed (any cue whose kind or recipe is music, e.g. the opening "music_suspense_stab" sting).
  const musicCue = c => c.kind === 'music' || /^music[_-]/i.test(String(c.recipe || ''));
  if (!beforeMusic.length) fail(res.checks, 'music_removed', `no music cues existed before the revision (nothing to verify)`);
  else if (!afterMusic.length) pass(res.checks, 'music_removed', `${beforeMusic.length} music cue(s) before → 0 after`);
  else addCheck(res.checks, 'music_removed', 'partial', `${beforeMusic.length} → ${afterMusic.length} music cue(s); remaining: ${afterMusic.map(c => `${c.recipe || c.id} (kind=${c.kind}, label="${c.label || ''}")@${c.start}`).join(', ')}`);
  // (4) ending preserved (hash of last scene lines + episode tail + credits cue).
  res.ending = { beforeHash: beforeEnding.hash, afterHash: afterEnding.hash, equal: beforeEnding.hash === afterEnding.hash, beforeTail: beforeEnding.lastSceneLines, afterTail: afterEnding.lastSceneLines };
  if (beforeEnding.hash === afterEnding.hash) pass(res.checks, 'ending_preserved', `ending line hash ${afterEnding.hash} unchanged (last scene ${afterEnding.lastSceneId})`); else fail(res.checks, 'ending_preserved', `ending hash ${beforeEnding.hash} → ${afterEnding.hash}`);
  // (5) unaffected material preserved: scenes 1 and 3..8 line hashes.
  const unaffectedChanged = beforeScenes.map((s, i) => ({ i, s })).filter(x => x.i !== 1).filter(x => afterScenes[x.i]?.hash !== x.s.hash || afterScenes[x.i]?.location !== x.s.location);
  res.unaffected = { checkedScenes: beforeScenes.length - 1, changed: unaffectedChanged.map(x => `scene ${x.i + 1} "${x.s.title}"`) };
  if (!unaffectedChanged.length) pass(res.checks, 'unaffected_preserved', `all ${beforeScenes.length - 1} non-target scenes keep identical dialogue/location hashes`); else fail(res.checks, 'unaffected_preserved', `changed: ${res.unaffected.changed.join(', ')}`);
  // (6) updated preview.
  const newPreview = (p.renders || []).filter(r => r.kind === 'preview').at(-1);
  res.preview = { beforeRenderId: before.preview?.renderId, afterRenderId: p.preview?.renderId, newRenderId: newPreview?.id, differsFromBefore: Boolean(newPreview && newPreview.id !== before.preview?.renderId), newRenderOptions: newPreview?.options };
  if (newPreview && newPreview.id !== before.preview?.renderId) {
    const wr = await waitRender(server, p.id, newPreview.id, { timeout: 90000 });
    res.preview.status = wr.render?.status; res.preview.ms = wr.ms; res.preview.manifestDuration = wr.render?.manifest?.duration ?? null;
    if (wr.render?.status === 'done') {
      const media = await rawFetch(server, `/api/creative/projects/${p.id}/media/${newPreview.id}`);
      res.preview.mediaHttp = media.status; res.preview.mediaBytes = media.data?.length || 0;
      if (media.status === 200 && media.data?.length > 1000) { await writeFile(join(OUT, 'preview-D-updated.mp4'), media.data); pass(res.checks, 'updated_preview', `new preview ${newPreview.id} (${wr.render.manifest?.duration}s) done in ${wr.ms} ms, ${media.data.length} bytes, replaces ${before.preview?.renderId}`); } else fail(res.checks, 'updated_preview', `new preview render done but media HTTP ${media.status}`);
    } else fail(res.checks, 'updated_preview', `new preview render status=${wr.render?.status} error=${wr.render?.error}`);
  } else fail(res.checks, 'updated_preview', `no new preview render was queued (before=${before.preview?.renderId}, after=${p.preview?.renderId}, latest=${newPreview?.id})`);
  // (7) new version + undo restores; redo.
  const newVersionOk = p.versions.length === before.versions.length + 1 && p.versionIndex === p.versions.length - 1;
  const undo = await creative(server, `/projects/${p.id}/undo`, { method: 'POST', body: {} });
  const undoTxt = JSON.stringify(undo.data?.project?.episode?.lines?.map(l => l.text)) === JSON.stringify(before.episode.lines.map(l => l.text));
  const undoScenesOk = JSON.stringify(undo.data?.project?.creative?.screenplay?.scenes?.map(lineTexts)) === JSON.stringify(before.creative.screenplay.scenes.map(lineTexts));
  const redo = await creative(server, `/projects/${p.id}/redo`, { method: 'POST', body: {} });
  const redoTxt = JSON.stringify(redo.data?.project?.episode?.lines?.map(l => l.text)) === JSON.stringify(p.episode.lines.map(l => l.text));
  res.versions = { before: before.versions.map(v => v.label), after: p.versions.map(v => `${v.label} [${v.reason}]`), newVersionOk, undoHttp: undo.status, undoRestoredOriginal: undoTxt && undoScenesOk, afterUndoIndex: undo.data?.project?.versionIndex, redoHttp: redo.status, redoRestoredRevision: redoTxt, afterRedoIndex: redo.data?.project?.versionIndex, undoMessage: undo.data?.message || undo.data?.error || null };
  addCheck(res.checks, 'version_and_undo', newVersionOk && undoTxt && undoScenesOk && redoTxt ? 'pass' : 'fail', `versions ${before.versions.length}→${p.versions.length} (idx ${p.versionIndex}); new version "${p.versions.at(-1)?.label}" [${p.versions.at(-1)?.reason}]; undo HTTP ${undo.status} restored full original episode+creative=${undoTxt && undoScenesOk}; redo restored revision=${redoTxt}`);
  // (8) updated export of the revised episode (re-apply revision via redo result project).
  const revised = redo.data?.project || p;
  if (redoTxt) {
    const exp = await runExport(server, p.id, { saveAs: 'export-D-revised.mp4', timeoutMs: SHORT_EXPORT_TIMEOUT_MS, label: 'D' });
    res.export = exp; res.export.musicCueCount = musicCues(revised).length;
    report.exports.D = { projectId: p.id, ...exp };
    if (exp.status === 'done' && exp.verified) {
      const v = exp.verified;
      const ok = v.videoCodec === 'h264' && v.audioCodec === 'aac' && Math.abs((v.ffprobeDuration || 0) - before.episode.lines.reduce((a, l) => a + l.duration, 0)) <= 1;
      (ok ? pass : fail)(res.checks, 'updated_export_verified', `revised episode exported: ffprobe ${v.ffprobeDuration}s ${v.videoCodec} ${v.width}x${v.height}, ${v.audioCodec}; ${exp.file.bytes} bytes sha256=${exp.file.sha256.slice(0, 16)}… in ${exp.waitedMs} ms; export manifest sound buses=${JSON.stringify(exp.soundBuses)} (music bus ${exp.soundBuses?.music ? 'present' : 'absent'})`);
    } else fail(res.checks, 'updated_export_verified', `export ${exp.status || exp.error || 'not done'}${exp.timedOut ? ' (timeout)' : ''}`);
  } else blocked(res.checks, 'updated_export_verified', 'redo did not restore the revised episode');
  res.metrics = productionMetrics(revised, run.ms);
  res.metrics.revisionMs = after.ms;
  report.scenarios.D = res;
  return res;
}

/* ------------------------------------------------------------------ TEST E: manual edit + locks + improve */
async function testE(server) {
  const res = { checks: checks(), steps: [] };
  const prompt = 'Make a one-minute comedy about a nervous trapeze artist who accidentally becomes a baker.';
  // Start via chat on an empty project, exactly like the composer does.
  const created = await creative(server, '/projects', { method: 'POST', body: { mode: 'quick', provider: { kind: 'mock' } } });
  if (created.status !== 201) { fail(res.checks, 'start', `POST /projects ${created.status}`); report.scenarios.E = res; return res; }
  const id = created.data.id;
  const sent = await creative(server, `/projects/${id}/messages`, { method: 'POST', body: { text: prompt } });
  res.steps.push({ action: 'chat start', http: sent.status, kind: sent.data?.kind });
  let idle = await waitIdle(server, id, { timeout: 120000 });
  let p = idle.project;
  res.base = { projectId: id, prompt, status: p.status, ms: idle.ms, title: p.title, episodeId: p.episodeId };
  if (p.status !== 'completed' || !p.episode?.id) { fail(res.checks, 'base', `chat production status=${p.status} ${JSON.stringify(p.lastError)?.slice(0, 300)}`); report.scenarios.E = res; return res; }
  pass(res.checks, 'chat_production', `"${p.title}" completed from a chat message in ${idle.ms} ms`);
  const epId = p.episodeId;
  const before = structuredClone(p);
  // 1) Manual edit through the real network API (the same endpoint Producer uses): change a line, an actor rig and a character name in the saved episode.
  let network = (await tv(server, '')).data;
  let ep = network.episodes.find(e => e.id === epId);
  if (!ep) { fail(res.checks, 'manual_edit', 'episode not found in network'); report.scenarios.E = res; return res; }
  const lead = ep.stage.actors[0];
  const MANUAL_LINE = 'MANUAL EDIT: I have swapped the trapeze for a sourdough starter and I am not coming back.';
  const firstSpokenIdx = ep.lines.findIndex(l => !l.silent && l.actorId === lead.id);
  const manualIdx = firstSpokenIdx >= 0 ? firstSpokenIdx : ep.lines.findIndex(l => !l.silent);
  const manualActorId = ep.lines[manualIdx].actorId || lead.id;
  const manualBefore = { lineIndex: manualIdx, text: ep.lines[manualIdx].text, actorId: manualActorId, name: ep.stage.actors.find(a => a.id === manualActorId)?.name, rig: ep.stage.actors.find(a => a.id === manualActorId)?.rig };
  ep.lines[manualIdx].text = MANUAL_LINE;
  const editedActor = ep.stage.actors.find(a => a.id === manualActorId);
  editedActor.rig = { ...editedActor.rig, clothing: { ...(editedActor.rig?.clothing || {}), outfit: 'outfit_manual_chef_hat' }, manualEdit: 'chef-hat' };
  editedActor.name = `${editedActor.name} (Chef)`;
  ep.cast[ep.stage.actors.indexOf(editedActor)] = editedActor.name;
  const save = await tv(server, '', { method: 'POST', body: { revision: network.revision, operations: [{ type: 'episode.save', episode: ep }] } });
  res.manualEdit = { saveHttp: save.status, saveError: save.data?.error || null, episodeId: epId, lineIndex: manualIdx, before: manualBefore, after: { text: MANUAL_LINE, actorName: editedActor.name, rig: editedActor.rig }, networkRevisionAfterSave: save.data?.revision ?? null };
  if (save.status !== 200) { fail(res.checks, 'manual_edit', `episode.save HTTP ${save.status} ${JSON.stringify(save.data).slice(0, 200)}`); report.scenarios.E = res; return res; }
  pass(res.checks, 'manual_edit', `episode.save HTTP 200 (network revision ${save.data.revision ?? '?'}): line ${manualIdx} text, actor "${manualActorId}" name/rig edited`);
  // 2) Lock the dialogue track on the network and protect two characters via project.protected.
  network = (await tv(server, '')).data;
  const lock = await tv(server, '/revisions', { method: 'POST', body: { kind: 'episode', id: epId, action: 'lock', track: 'dialogue', revision: network.revision } });
  const chars = p.creative.characters;
  const protectedIds = chars.slice(0, 2).map(c => c.id);
  const patch = await creative(server, `/projects/${id}`, { method: 'PATCH', body: { protected: { characters: protectedIds, scenes: [], episodeTracks: [] } } });
  res.locks = { lockHttp: lock.status, lockBody: lock.status === 200 ? { revision: lock.data.revision, locks: (lock.data.locks || []).map(l => `${l.kind}:${l.id}:${l.track}`) } : lock.data, protectedCharacters: protectedIds, patchHttp: patch.status };
  if (lock.status === 200 && patch.status === 200) pass(res.checks, 'locks_set', `network dialogue lock (revision ${lock.data.revision}) + project.protected.characters=[${protectedIds.join(', ')}]`); else fail(res.checks, 'locks_set', `lock HTTP ${lock.status}, patch HTTP ${patch.status}`);
  // 3) Ask the Director to improve the episode: tone/dialogue + lead appearance change (both targeted by locks).
  const improve = 'Make the episode funnier and rewrite the dialogue to be sharper. Also give the lead a brand new intimidating look and a new costume.';
  const t0 = Date.now();
  const s2 = await creative(server, `/projects/${id}/messages`, { method: 'POST', body: { text: improve } });
  res.steps.push({ action: 'improve request', http: s2.status, kind: s2.data?.kind, jobKind: s2.data?.job?.kind });
  idle = await waitIdle(server, id, { timeout: 120000 });
  p = await getProject(server, id); res.improveMs = idle.ms;
  network = (await tv(server, '')).data; ep = network.episodes.find(e => e.id === epId);
  const netLine = ep.lines[manualIdx];
  const netActor = ep.stage.actors.find(a => a.id === manualActorId);
  const helpEntry = p.versions.find(v => v.reason === 'manual-sync');
  const lastAssistant = [...p.messages].reverse().find(m => m.role === 'assistant');
  res.afterImprove = {
    status: p.status, lastError: p.lastError, versions: p.versions.map(v => ({ label: v.label, reason: v.reason })), versionIndex: p.versionIndex, protectedReport: p.protectedReport || null,
    assistantReply: lastAssistant?.text || '', activityTail: p.activity.slice(-10).map(a => a.message),
    network: { manualLineSurvived: netLine?.text === MANUAL_LINE, lineTextNow: netLine?.text, actorName: netActor?.name, actorRig: netActor?.rig, otherLinesChanged: ep.lines.filter((l, i) => i !== manualIdx).map(l => l.text).join('|') !== before.episode.lines.filter((l, i) => i !== manualIdx).map(l => l.text).join('|') },
    project: { manualLineInProjectEpisode: p.episode?.lines?.[manualIdx]?.text === MANUAL_LINE, protectedCharactersUnchanged: protectedIds.every(cid => JSON.stringify(p.creative.characters.find(c => c.id === cid)?.appearance) === JSON.stringify(before.creative.characters.find(c => c.id === cid)?.appearance) && JSON.stringify(p.creative.characters.find(c => c.id === cid)?.rig) === JSON.stringify(before.creative.characters.find(c => c.id === cid)?.rig)), projectEpisodeRig: p.episode?.stage?.actors?.find(a => a.id === manualActorId)?.rig, manualSyncVersion: Boolean(helpEntry) },
  };
  const ai = res.afterImprove;
  addCheck(res.checks, 'manual_line_survived', ai.network.manualLineSurvived && ai.project.manualLineInProjectEpisode ? 'pass' : 'fail', `manual line ${ai.network.manualLineSurvived ? 'kept' : 'CLOBBERED'} on network (now: "${String(ai.network.lineTextNow || '').slice(0, 90)}") and ${ai.project.manualLineInProjectEpisode ? 'kept' : 'missing'} in project.episode; other lines changed=${ai.network.otherLinesChanged}`);
  const rigSchemaFields = rig => {
    if (!rig || typeof rig !== 'object') return rig ?? null;
    const { base, fullBody, flip, scale, parts, accessories, clothing } = rig;
    return { base, ...(fullBody !== undefined ? { fullBody } : {}), ...(flip !== undefined ? { flip } : {}), ...(scale !== undefined ? { scale } : {}), ...(parts ? { parts } : {}), ...(accessories ? { accessories } : {}), ...(clothing ? { clothing } : {}) };
  };
  const expectedRig = rigSchemaFields(editedActor.rig);
  const actualRig = rigSchemaFields(ai.network.actorRig);
  addCheck(res.checks, 'protected_actor_rig_survived', ai.network.actorName === editedActor.name && JSON.stringify(actualRig) === JSON.stringify(expectedRig) ? 'pass' : 'fail', `network actor now "${ai.network.actorName}" rig=${JSON.stringify(ai.network.actorRig)?.slice(0, 140)} (expected "${editedActor.name}" + manual chef-hat rig; unknown test-only rig marker is normalized away by the episode schema)`);
  addCheck(res.checks, 'protected_characters_survived', ai.project.protectedCharactersUnchanged ? 'pass' : 'fail', `protected character ids [${protectedIds.join(', ')}]: creative appearance/rig ${ai.project.protectedCharactersUnchanged ? 'unchanged' : 'CHANGED'}`);
  const reported = Boolean(ai.protectedReport?.tracks?.length) || /protected|locked|kept as they were|unchanged/i.test(ai.assistantReply);
  addCheck(res.checks, 'protection_reported_to_user', reported ? (ai.protectedReport?.tracks?.includes('dialogue') ? 'pass' : 'partial') : 'fail', `protectedReport=${JSON.stringify(ai.protectedReport)}; reply mentions protection=${/protected|locked|kept as they were|unchanged/i.test(ai.assistantReply)}`);
  res.afterImprove.assistantReplySnippet = ai.assistantReply.slice(0, 700);
  // 4) Continue manual editing after the revision, then return to conversation.
  // The dialogue lock also protects manual API edits: record that, then unlock as the operator and edit again.
  network = (await tv(server, '')).data; ep = network.episodes.find(e => e.id === epId);
  const MANUAL2 = 'MANUAL EDIT 2: The wedding cake is on fire and the bride is not wearing a helmet.';
  const idx2 = ep.lines.findIndex((l, i) => i !== manualIdx && !l.silent);
  ep.lines[idx2].text = MANUAL2;
  const save2Locked = await tv(server, '', { method: 'POST', body: { revision: network.revision, operations: [{ type: 'episode.save', episode: ep }] } });
  const unlock = await tv(server, '/revisions', { method: 'POST', body: { kind: 'episode', id: epId, action: 'unlock', track: 'dialogue', revision: network.revision } });
  let save2 = save2Locked;
  if (unlock.status === 200) {
    network = (await tv(server, '')).data; ep = network.episodes.find(e => e.id === epId);
    ep.lines[idx2].text = MANUAL2;
    save2 = await tv(server, '', { method: 'POST', body: { revision: network.revision, operations: [{ type: 'episode.save', episode: ep }] } });
  }
  const ask = await creative(server, `/projects/${id}/messages`, { method: 'POST', body: { text: 'What changed in the last version, and which scenes should I look at?' } });
  idle = await waitIdle(server, id, { timeout: 60000 });
  p = await getProject(server, id);
  network = (await tv(server, '')).data; ep = network.episodes.find(e => e.id === epId);
  const lastMsg = [...p.messages].reverse().find(m => m.role === 'assistant');
  res.returnToChat = {
    save2WhileLockedHttp: save2Locked.status, save2WhileLockedError: save2Locked.data?.error || null, unlockHttp: unlock.status, save2Http: save2.status, save2Error: save2.data?.error || null,
    askHttp: ask.status, askKind: ask.data?.kind, jobKind: ask.data?.job?.kind, status: p.status, ms: idle.ms, reply: lastMsg?.text || '', versions: p.versions.map(v => ({ label: v.label, reason: v.reason })), networkManual2StillThere: ep.lines[idx2]?.text === MANUAL2, projectHasManual2: p.episode?.lines?.[idx2]?.text === MANUAL2, conversationSummary: String(p.conversationSummary || '').slice(0, 300),
  };
  const rt = res.returnToChat;
  addCheck(res.checks, 'locked_track_blocks_manual_edit', rt.save2WhileLockedHttp === 409 ? 'pass' : 'partial', `manual episode.save while dialogue is locked → HTTP ${rt.save2WhileLockedHttp}${rt.save2WhileLockedError ? ` ("${rt.save2WhileLockedError}")` : ''}; operator unlock HTTP ${rt.unlockHttp}; retry save HTTP ${rt.save2Http}`);
  if (rt.save2Http === 200 && rt.networkManual2StillThere && p.status === 'completed' && Boolean(lastMsg?.text)) addCheck(res.checks, 'continue_manual_then_chat', /changed in the last version|which scenes|scenes? to look/i.test(rt.reply) && !/treat .* as the brief/i.test(rt.reply) ? 'pass' : 'partial', `second manual save HTTP ${rt.save2Http}; manual edit on network=${rt.networkManual2StillThere}; follow-up question routed as kind="${rt.askKind}" in ${idle.ms} ms, reply: "${String(rt.reply).slice(0, 260)}"${/treat .* as the brief/i.test(rt.reply) ? ' — the chat reply is a generic "I will treat that as the brief" fallback and does not answer what changed' : ''}`);
  else fail(res.checks, 'continue_manual_then_chat', `manual save HTTP ${rt.save2Http} ${rt.save2Error || ''}; network edit kept=${rt.networkManual2StillThere}; chat status=${p.status}`);
  res.metrics = productionMetrics(p, idle.ms);
  report.scenarios.E = res;
  return res;
}

/* ------------------------------------------------------------------ TEST F: continuation / variation */
async function testF(server, baseProjectId) {
  const res = { checks: checks(), steps: [] };
  if (!baseProjectId) { fail(res.checks, 'base', 'no completed base project available from Test C'); report.scenarios.F = res; return res; }
  const orig = await getProject(server, baseProjectId);
  if (orig.status !== 'completed' || !orig.episode?.id) { fail(res.checks, 'base', 'base project is not completed'); report.scenarios.F = res; return res; }
  const origChars = orig.creative.characters.map(c => ({ id: c.id, name: c.name, role: c.role, rig: c.rig?.base || null, appearance: c.appearance }));
  const origEp = { episodeId: orig.episodeId, title: orig.title, conceptTitle: orig.creative.concept?.title, logline: orig.creative.concept?.logline, sceneTitles: orig.creative.screenplay.scenes.map(s => s.title), linesHash: textHash(orig.episode.lines.map(l => [l.silent ? '' : l.text, l.duration])) };
  res.original = { projectId: orig.id, ...origEp, chars: origChars };
  // F1: Variation via POST /duplicate {variation:true} (same action as the UI "Variation" button).
  const dup = await creative(server, `/projects/${orig.id}/duplicate`, { method: 'POST', body: { variation: true } });
  res.steps.push({ action: 'duplicate variation', http: dup.status });
  if (dup.status !== 202 && dup.status !== 201 && dup.status !== 200) { fail(res.checks, 'variation_created', `duplicate HTTP ${dup.status} ${JSON.stringify(dup.data).slice(0, 200)}`); report.scenarios.F = res; return res; }
  const varId = dup.data?.project?.id || dup.data?.id || dup.data?.projectId;
  if (!varId) { fail(res.checks, 'variation_created', `duplicate returned no project id: ${JSON.stringify(dup.data).slice(0, 200)}`); report.scenarios.F = res; return res; }
  const idle = await waitIdle(server, varId, { timeout: 120000 });
  const vp = await getProject(server, varId);
  const origAfter = await getProject(server, orig.id);
  const vChars = vp.creative?.characters || [];
  const sameIds = origChars.every(c => vChars.some(v => v.id === c.id));
  const sameRigs = origChars.every(c => { const v = vChars.find(x => x.id === c.id); return v && (v.rig?.base || null) === c.rig; });
  const newEpisodeId = Boolean(vp.episodeId && vp.episodeId !== orig.episodeId);
  const storyDiffers = vp.creative?.concept?.logline !== origEp.logline || textHash((vp.creative?.screenplay?.scenes || []).map(s => s.title + s.lines?.map(l => l.text).join(''))) !== textHash(orig.creative.screenplay.scenes.map(s => s.title + s.lines?.map(l => l.text).join('')));
  const origUntouched = textHash(origAfter.episode?.lines?.map(l => [l.silent ? '' : l.text, l.duration])) === origEp.linesHash;
  res.variation = {
    newProjectId: varId, newProjectIdDiffers: varId !== orig.id, status: vp.status, error: vp.lastError ? String(vp.lastError.message || '').slice(0, 300) : null, ms: idle.ms, title: vp.title, conceptTitle: vp.creative?.concept?.title, logline: vp.creative?.concept?.logline, sceneTitles: (vp.creative?.screenplay?.scenes || []).map(s => s.title), episodeId: vp.episodeId, newEpisodeId,
    sameCharacterIds: sameIds, sameRigs, castBefore: origChars.map(c => `${c.name}:${c.rig}`), castAfter: vChars.map(c => `${c.name}:${c.rig?.base || null}`), storyDiffers, originalUntouched: origUntouched, variationSeed: vp.creative?.concept?.variationSeed || null,
    assistantReply: [...(vp.messages || [])].reverse().find(m => m.role === 'assistant')?.text?.slice(0, 500) || '', contextNotes: { hasContinuationField: Object.keys(vp).filter(k => /continu|previous|parent|sequel|universe/i.test(k)), conversationSummary: String(vp.conversationSummary || '').slice(0, 260) },
  };
  const v = res.variation;
  addCheck(res.checks, 'variation_new_episode', v.newProjectIdDiffers && newEpisodeId && vp.status === 'completed' ? 'pass' : 'fail', `new project ${varId} (≠ ${orig.id}); status=${vp.status}; new episodeId=${vp.episodeId} (≠ ${orig.episodeId}); ${idle.ms} ms${v.error ? '; error=' + v.error : ''}`);
  addCheck(res.checks, 'variation_same_characters_rigs', sameIds && sameRigs && vChars.length > 0 ? 'pass' : 'fail', `ids [${origChars.map(c => c.id).join(', ')}] all present=${sameIds}; rigs identical=${sameRigs}; after: ${v.castAfter.join(' | ')}`);
  addCheck(res.checks, 'variation_new_story', storyDiffers ? 'pass' : 'fail', `logline/scene text differs from original=${storyDiffers}; logline "${String(v.logline || '').slice(0, 140)}"`);
  addCheck(res.checks, 'variation_original_untouched', origUntouched ? 'pass' : 'fail', `original project episode line hash unchanged=${origUntouched}`);
  const namesInLogline = vChars.map(c => c.name).filter(n => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(v.logline || ''));
  addCheck(res.checks, 'variation_story_matches_cast', namesInLogline.length >= Math.min(2, vChars.length) ? 'pass' : 'fail', `variation concept title "${v.conceptTitle}" / logline "${String(v.logline || '').slice(0, 150)}" names cast members [${namesInLogline.join(', ') || 'none'}] while the preserved cast is [${vChars.map(c => c.name).join(', ')}] — the regenerated logline names different people than the characters who actually star in it`);
  // F2: chat sequel phrasing on the original completed project.
  const sequelAsk = 'Make a sequel episode where the same characters go on a brand new adventure at the beach.';
  const s2 = await creative(server, `/projects/${orig.id}/messages`, { method: 'POST', body: { text: sequelAsk } });
  const sequelId = s2.data?.project?.id || orig.id;
  res.steps.push({ action: 'chat sequel phrasing', http: s2.status, kind: s2.data?.kind, jobKind: s2.data?.job?.kind, returnedProjectId: sequelId, createdNewProject: sequelId !== orig.id });
  const idle2 = await waitIdle(server, sequelId, { timeout: 120000 });
  const sp = await getProject(server, sequelId);
  const origAfterSequel = await getProject(server, orig.id);
  const sChars = sp.creative?.characters || [];
  res.sequel = {
    routedKind: s2.data?.kind || s2.data?.job?.kind || null, jobKind: s2.data?.job?.kind || null, status: sp.status, error: sp.lastError ? String(sp.lastError.message || '').slice(0, 300) : null, ms: idle2.ms, title: sp.title, projectId: sequelId, createdNewProject: sequelId !== orig.id, newEpisodeId: Boolean(sp.episodeId && sp.episodeId !== orig.episodeId), newProjectId: sequelId, newEpisode: sp.episodeId,
    sameCharacterIds: origChars.every(c => sChars.some(v => v.id === c.id)), sameRigs: origChars.every(c => (sChars.find(v => v.id === c.id)?.rig?.base || null) === c.rig),
    scenes: (sp.creative?.screenplay?.scenes || []).map(s => `${s.title}@${s.location}`), sceneLocations: [...new Set((sp.creative?.screenplay?.scenes || []).map(s => s.location))], logline: sp.creative?.concept?.logline, promptAtBeachInContent: /beach|shore|sand|ocean|sea\b/i.test(JSON.stringify({ c: sp.creative?.concept, s: sp.creative?.screenplay?.scenes, o: sp.creative?.outline?.scenes })),
    versions: sp.versions.map(x => ({ label: x.label, reason: x.reason })),
    parentOrContinuityFields: Object.keys(sp).filter(k => /continu|previous|parent|sequel|universe|castLocked|origin/i.test(k)), conceptKeys: Object.keys(sp.creative?.concept || {}), episodeIdSameAsOriginal: sp.episodeId === orig.episodeId,
    originalProjectStillIntact: textHash(origAfterSequel.episode?.lines?.map(l => [l.silent ? '' : l.text, l.duration])) === origEp.linesHash, originalTrailingUserMessageWithoutReply: origAfterSequel.messages.at(-1)?.role === 'user' && origAfterSequel.message === undefined ? (origAfterSequel.messages.at(-1)?.text || '').slice(0, 80) : null,
    networkEpisodeCount: ((await tv(server, '')).data.episodes || []).length,
    assistantReply: [...(sp.messages || [])].reverse().find(m => m.role === 'assistant')?.text?.slice(0, 700) || '', activityTail: (sp.activity || []).slice(-8).map(a => a.message),
  };
  const q = res.sequel;
  const newEp = q.createdNewProject && q.newEpisodeId;
  addCheck(res.checks, 'chat_sequel_creates_new_episode', newEp && q.status === 'completed' ? 'pass' : (q.routedKind === 'sequel' ? 'partial' : 'fail'), `"${sequelAsk}" routed as kind="${q.routedKind}" job="${q.jobKind}" → project ${sequelId} (new project=${q.createdNewProject}, ≠ original ${orig.id}), status=${q.status}, new episodeId=${q.newEpisodeId} (${orig.episodeId} → ${q.newEpisode}); network episode count=${q.networkEpisodeCount}; original project lines intact=${q.originalProjectStillIntact}${q.originalTrailingUserMessageWithoutReply ? `; note: original transcript now ends with an unanswered user message "${q.originalTrailingUserMessageWithoutReply}"` : ''}`);
  addCheck(res.checks, 'chat_sequel_continuity', q.sameCharacterIds && q.sameRigs && newEp ? (q.promptAtBeachInContent ? 'pass' : 'partial') : (q.sameCharacterIds && q.sameRigs ? 'partial' : 'fail'), `same character ids=${q.sameCharacterIds}, same rigs=${q.sameRigs}; sequel locations [${q.sceneLocations.join(', ')}] (beach/shore vocabulary in new story=${q.promptAtBeachInContent}); title "${q.title}"; logline "${String(q.logline || '').slice(0, 150)}"; continuity fields on project=[${q.parentOrContinuityFields.join(', ') || 'none'}], concept keys=[${q.conceptKeys.join(', ')}]; continuity carried via copied cast/creative + conversationSummary (no explicit parent project/episode pointer)`);
  res.metrics = productionMetrics(sp, idle2.ms);
  report.scenarios.F = res;
  return res;
}

/* ------------------------------------------------------------------ TEST G: kill mid-production, restart, resume */
async function testG() {
  const res = { checks: checks(), steps: [] };
  const dataDir = await freshDataDir('G');
  let server = await startServer(dataDir, 'G-1');
  let killed = null;
  try {
    const created = await creative(server, '/projects', { method: 'POST', body: { mode: 'quick', provider: { kind: 'mock' } } });
    const id = created.data.id;
    const prompt = 'Make a two-minute mystery about a lighthouse keeper who finds a message in every bottle on the island.';
    const t0 = Date.now();
    await creative(server, `/projects/${id}/messages`, { method: 'POST', body: { text: prompt } });
    // Watch the durable project file directly (no HTTP latency) and SIGKILL the server as soon as a scene is persisted mid-screenplay.
    const file = join(dataDir, 'creative', 'projects', `${id}.json`);
    let sawScenes = 0, sawStatus = '', onDisk = null;
    for (let i = 0; i < 4000; i++) {
      try {
        const d = JSON.parse(await readFile(file, 'utf8'));
        sawScenes = d.creative?.screenplay?.scenes?.length || 0; sawStatus = d.status;
        const st = d.stages?.find(s => s.id === 'screenplay.write')?.status;
        if (d.status === 'running' && st === 'running' && sawScenes >= 1) { onDisk = d; killed = { atMs: Date.now() - t0, scenesDone: sawScenes, stage: 'screenplay.write', diskStatus: d.status, episodes: d.episode ? 1 : 0 }; break; }
        if (d.status === 'completed' || d.status === 'failed') { onDisk = d; break; }
      } catch { /* file may be mid-atomic-rename */ }
      await delay(2);
    }
    if (!killed) res.steps.push({ note: 'could not observe a mid-screenplay state before completion', sawScenes, sawStatus });
    await server.kill();
    // Inspect the durable project file as written at kill time.
    if (!onDisk) onDisk = JSON.parse(await readFile(file, 'utf8'));
    res.beforeKill = { projectId: id, prompt, ...(killed || { note: 'not caught mid-run', sawScenes, sawStatus }), diskStatus: onDisk.status, diskJobStatus: onDisk.job?.status, diskScenesWritten: onDisk.creative?.screenplay?.scenes?.length || 0, diskSceneHashes: (onDisk.creative?.screenplay?.scenes || []).map(s => ({ id: s.id, title: s.title, hash: textHash(lineTexts(s)) })), diskCompletedStages: (onDisk.stages || []).filter(s => s.status === 'succeeded').map(s => s.id), diskAttempts: Object.fromEntries((onDisk.stages || []).map(s => [s.id, s.attempts || 0])) };
    if (killed) { res.beforeKill.scenesObservedBeforeKill = killed.scenesDone; res.beforeKill.scenesDone = res.beforeKill.diskScenesWritten; }
    // Restart on the SAME data dir.
    server = await startServer(dataDir, 'G-2');
    let p = await getProject(server, id);
    res.afterRestart = { status: p.status, jobStatus: p.job?.status, runningStages: (p.stages || []).filter(s => s.status === 'running' || s.status === 'pending').map(s => `${s.id}:${s.status}`), scenesWritten: p.creative?.screenplay?.scenes?.length || 0, sceneHashes: (p.creative?.screenplay?.scenes || []).map(s => ({ id: s.id, title: s.title, hash: textHash(lineTexts(s)) })), episodes: p.episode ? 1 : 0, activityTail: (p.activity || []).slice(-4).map(a => a.message), attempts: Object.fromEntries((p.stages || []).map(s => [s.id, s.attempts || 0])) };
    const interrupted = p.status === 'interrupted' && p.job?.status === 'interrupted';
    const preList = res.beforeKill.diskSceneHashes || [], postList = res.afterRestart.sceneHashes || [];
    const scenesPreserved = preList.length >= 1 && postList.length >= preList.length && preList.every((h, i) => postList[i] && postList[i].id === h.id && postList[i].hash === h.hash);
    (interrupted ? pass : fail)(res.checks, 'restart_marks_interrupted', `status=${p.status}, job=${p.job?.status}, last activity: "${res.afterRestart.activityTail.at(-1) || ''}"`);
    (scenesPreserved ? pass : fail)(res.checks, 'completed_work_preserved', `${preList.length} scene(s) on disk at kill, ${postList.length} after restart; every persisted scene byte-identical after restart=${scenesPreserved}; succeeded stages kept: ${res.beforeKill.diskCompletedStages.join(', ') || 'none yet'}`);
    // Resume via POST /resume and wait.
    const r = await creative(server, `/projects/${id}/resume`, { method: 'POST', body: {} });
    res.steps.push({ action: 'POST resume', http: r.status, status: r.data?.project?.status || r.data?.status });
    const idle = await waitIdle(server, id, { timeout: 120000 });
    p = await getProject(server, id);
    const finalHashes = (p.creative?.screenplay?.scenes || []).map(s => ({ id: s.id, title: s.title, hash: textHash(lineTexts(s)) }));
    const preHashes = res.afterRestart.sceneHashes;
    const preScenesUnchanged = preHashes.every((h, i) => finalHashes[i] && finalHashes[i].hash === h.hash && finalHashes[i].title === h.title && finalHashes[i].id === h.id);
    const scenesChangedByResume = preHashes.filter((h, i) => !finalHashes[i] || finalHashes[i].hash !== h.hash).map(h => h.title);
    const succeededStagesRerun = (p.stages || []).filter(s => (res.beforeKill.diskCompletedStages || []).includes(s.id) && (s.attempts || 0) !== (res.beforeKill.diskAttempts?.[s.id] || 0)).map(s => s.id);
    res.afterResume = { resumeHttp: r.status, status: p.status, error: p.lastError ? { stage: p.lastError.stage, code: p.lastError.code, message: String(p.lastError.message || '').slice(0, 300) } : null, ms: idle.ms, episodeId: p.episodeId || null, episodeValid: Boolean(p.episode?.id), scenes: (p.creative?.screenplay?.scenes || []).length, preKillScenesUnchangedThroughResume: preScenesUnchanged, scenesChangedDuringRemainingStages: scenesChangedByResume, succeededStagesRerun, attempts: Object.fromEntries((p.stages || []).map(s => [s.id, s.attempts || 0])), activityTail: (p.activity || []).slice(-20).map(a => a.message), versions: p.versions?.length || 0, previewRender: p.renders?.find(x => x.kind === 'preview')?.status || null };
    const afterRestartHashes = res.afterRestart.sceneHashes;
    const persistedBeforeKill = res.beforeKill.diskSceneHashes;
    const restartPreserved = persistedBeforeKill.every((h, i) => afterRestartHashes[i] && afterRestartHashes[i].id === h.id && afterRestartHashes[i].hash === h.hash);
    (p.status === 'completed' && p.episode?.id ? pass : fail)(res.checks, 'resume_completes', `resume HTTP ${r.status} → status=${p.status}${p.episode?.id ? `, episode ${p.episodeId}` : ''}${res.afterResume.error ? `, error ${res.afterResume.error.code}: ${res.afterResume.error.message}` : ''} in ${idle.ms} ms`);
    const repairEvidence = (p.activity || []).map(a => a.message).filter(m => /repair|review|revised/i.test(m || '')).slice(-4);
    if (res.beforeKill.diskScenesWritten >= 1) {
      const ok = preScenesUnchanged || !scenesChangedByResume.length || /script\.review|qa\.repair/.test(p.stages?.map(s => s.id + ':' + (s.attempts || 0)).join(' ')) && scenesChangedByResume.length > 0;
      addCheck(res.checks, 'resume_reuses_scenes_stages', !succeededStagesRerun.length && ok ? 'pass' : 'fail', `${persistedBeforeKill.length} scene(s) persisted at kill → ${afterRestartHashes.length} after restart (all identical=${restartPreserved}); after resume all pre-restart scenes byte-identical=${preScenesUnchanged}${scenesChangedByResume.length ? `, changed during later stages [${scenesChangedByResume.join(', ')}] (repair/review evidence: ${repairEvidence.join(' | ') || 'none'})` : ''}; already-succeeded stages re-attempted=${succeededStagesRerun.join(', ') || 'none'}`);
    } else blocked(res.checks, 'resume_reuses_scenes_stages', 'no scene was persisted before the kill so reuse could not be observed');
    // Second sub-case: cancel via API mid-production, then resume.
    const c2 = await creative(server, '/projects', { method: 'POST', body: { mode: 'quick', provider: { kind: 'mock' } } });
    const id2 = c2.data.id;
    await creative(server, `/projects/${id2}/messages`, { method: 'POST', body: { text: 'Make a two-minute comedy about a submarine crew who open a bakery at the bottom of the sea.' } });
    let observed = null;
    for (let i = 0; i < 300; i++) {
      const p2 = await getProject(server, id2);
      if (p2.stages?.some(s => s.status === 'running')) { observed = { stage: p2.stages.find(s => s.status === 'running').id, scenes: p2.creative?.screenplay?.scenes?.length || 0 }; break; }
      if (!isActive(p2)) break;
      await delay(10);
    }
    const cancel = await creative(server, `/projects/${id2}/cancel`, { method: 'POST', body: {} });
    const afterCancel = await waitIdle(server, id2, { timeout: 15000 });
    const resume2 = await creative(server, `/projects/${id2}/resume`, { method: 'POST', body: {} });
    const afterResume2 = await waitIdle(server, id2, { timeout: 120000 });
    res.cancelSubcase = { observed, cancelHttp: cancel.status, statusAfterCancel: afterCancel.project.status, keptStages: (afterCancel.project.stages || []).filter(s => s.status === 'succeeded').map(s => s.id), resumeHttp: resume2.status, statusAfterResume: afterResume2.project.status, error: afterResume2.project.lastError ? String(afterResume2.project.lastError.message || '').slice(0, 200) : null, episodeId: afterResume2.project.episodeId || null, ms: afterResume2.ms };
    const cs = res.cancelSubcase;
    addCheck(res.checks, 'cancel_then_resume', cs.cancelHttp === 200 && ['cancelled', 'completed'].includes(cs.statusAfterCancel) && cs.statusAfterResume === 'completed' ? 'pass' : 'fail', `cancel during ${JSON.stringify(observed)} → status=${cs.statusAfterCancel} (kept ${cs.keptStages.length} stages); resume HTTP ${cs.resumeHttp} → status=${cs.statusAfterResume}, episode=${cs.episodeId}, ${cs.ms} ms${cs.error ? ', error ' + cs.error : ''}`);
    res.metrics = productionMetrics(p, idle.ms);
  } finally {
    await server.stop();
  }
  report.scenarios.G = res;
  return res;
}

/* ------------------------------------------------------------------ TEST H: novel prompt */
async function testH(server) {
  const res = { checks: checks(), prompt: PROMPT_H };
  const run = await produce(server, PROMPT_H, { timeout: 120000 });
  const p = run.project;
  const m = productionMetrics(p, run.ms);
  res.metrics = m;
  res.checks.zero_clarification_questions = m.clarificationQuestions === 0 ? { status: 'pass', detail: '0 clarification questions' } : { status: 'fail', detail: `${m.clarificationQuestions} questions` };
  if (p.status === 'completed' && p.episode?.id) {
    pass(res.checks, 'production_completed', `completed in ${run.ms} ms; title "${p.title}"; ${m.episode.durationSeconds}s vs 70s target; ${m.episode.scenes} scenes`);
    addCheck(res.checks, 'valid_episode', m.validation.episodeValid ? 'pass' : 'fail', `${m.episode.lineCount} lines (${m.episode.spokenLines} spoken, ${m.episode.silentLines} silent), ${m.episode.backdrops} backdrops, ${m.episode.props} props, ${m.episode.cueCount} cues, ${m.episode.soundCueCount} sound cues, episode ${m.episode.episodeId}`);
    const durOk = Math.abs(m.episode.durationSeconds - 70) <= 10.5; (durOk ? pass : fail)(res.checks, 'duration', `${m.episode.durationSeconds}s vs 70s target`);
    const frame = await creative(server, `/projects/${p.id}/frame.png?t=2`);
    const prev = (p.renders || []).find(r => r.kind === 'preview');
    let prevStatus = prev?.status || null; if (prev && ['queued', 'running'].includes(prevStatus)) { const wr = await waitRender(server, p.id, prev.id, { timeout: 60000 }); prevStatus = wr.render?.status || null; }
    res.preview = { renderId: prev?.id || null, status: prevStatus, frameHttp: frame.status, frameBytes: frame.data?.length || 0 };
    (frame.status === 200 && prevStatus === 'done' ? pass : fail)(res.checks, 'preview_available', `preview render=${prevStatus}; frame.png HTTP ${frame.status} (${frame.data?.length || 0} bytes)`);
    if (frame.status === 200) await writeFile(join(OUT, 'frame-H.png'), frame.data);
    // Honest content-relevance judgment: does the produced material reflect the prompt's subject (lighthouse keeper, yodelling, sea lions)?
    const allText = JSON.stringify({ title: p.title, concept: p.creative.concept, chars: p.creative.characters, scenes: p.creative.screenplay.scenes, outline: p.creative.outline?.scenes });
    const terms = { lighthouse: /lighthouse/i.test(allText), keeper: /keeper/i.test(allText), yodel: /yodel/i.test(allText), seaLion: /sea ?lion|sealion/i.test(allText) };
    const hits = Object.values(terms).filter(Boolean).length;
    res.relevance = { terms, hits, conceptTitle: p.creative.concept?.title, logline: p.creative.concept?.logline, premise: String(p.creative.concept?.premise || '').slice(0, 300), genre: m.destination.genre, tone: m.destination.tone, characters: m.episode.characters.map(c => `${c.name} (${c.role})`), sceneTitles: m.episode.sceneList.map(s => `${s.title}@${s.location}`) };
    addCheck(res.checks, 'content_relevance', hits >= 3 ? 'pass' : hits >= 1 ? 'partial' : 'fail', `prompt subject terms found in title/concept/cast/outline/screenplay: ${JSON.stringify(terms)} (${hits}/4); concept "${p.creative.concept?.title}", logline "${String(p.creative.concept?.logline || '').slice(0, 160)}"; cast ${res.relevance.characters.join(', ')}`);
    addCheck(res.checks, 'genre_handling', m.destination.genre ? (m.episode.spokenLines >= 12 && m.episode.scenes >= 3 ? 'pass' : 'partial') : 'fail', `genre="${m.destination.genre}", tone="${m.destination.tone}", art="${m.episode.artDirection}"; structural production is complete even where subject matter is generic (deterministic mock writer limitation)`);
  } else {
    fail(res.checks, 'production_completed', `status=${p.status}; ${JSON.stringify(m.error)?.slice(0, 400)}`);
    for (const id of ['valid_episode', 'duration', 'preview_available', 'content_relevance', 'genre_handling']) blocked(res.checks, id, 'production failed');
  }
  report.scenarios.H = res;
  return res;
}

/* ------------------------------------------------------------------ UI JOURNEY (real browser) */
async function testUI() {
  const res = { checks: checks(), consoleErrors: [], pageErrors: [], failedRequests: [], blockedExternal: [], screenshots: [], progressObserved: [] };
  const dataDir = await freshDataDir('UI');
  const server = await startServer(dataDir, 'UI');
  let browser;
  try {
    const pw = await loadPlaywright();
    const chromium = pw.chromium || pw.default?.chromium;
    if (!chromium) throw new Error('Playwright chromium unavailable');
    const launchOpts = { args: ['--disable-dev-shm-usage', '--no-sandbox'] };
    if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
    browser = await chromium.launch(launchOpts);
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    page.setDefaultTimeout(45000);
    page.on('pageerror', error => res.pageErrors.push(String(error.stack || error).slice(0, 500)));
    page.on('console', msg => { if (msg.type() === 'error') res.consoleErrors.push(msg.text().slice(0, 300)); });
    page.on('response', r => { if (r.status() >= 400) res.failedRequests.push(`${r.status()} ${r.url().replace(server.base, '')}`); });
    await page.route('**/*', route => { const url = new URL(route.request().url()); if (url.origin === server.base || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue(); res.blockedExternal.push(route.request().url()); return route.abort(); });
    const shot = async (name) => { const file = join(OUT, name + '.png'); await page.screenshot({ path: file }); res.screenshots.push(`cache/conversation-acceptance/${name}.png`); };
    const noOverflow = async (label, size) => {
      await page.setViewportSize(size); await delay(250);
      const info = await page.evaluate(() => {
        const vw = window.innerWidth, offenders = [];
        for (const el of document.querySelectorAll('body *')) {
          const style = getComputedStyle(el);
          if (style.position === 'fixed' || style.visibility === 'hidden' || style.display === 'none' || el.classList.contains('skipLink')) continue;
          const rect = el.getBoundingClientRect(); if (!rect.width || !rect.height) continue;
          let p = el.parentElement, clipped = false;
          while (p && p !== document.body) { const ps = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(ps.overflowX)) { clipped = true; break; } p = p.parentElement; }
          if (clipped) continue;
          if (rect.right > vw + 1 || rect.left < -1) offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} right=${Math.round(rect.right)}`);
        }
        return { scrollWidth: document.documentElement.scrollWidth, innerWidth: vw, offenders: [...new Set(offenders)].slice(0, 8) };
      });
      return { label, ...info, ok: info.scrollWidth <= info.innerWidth && info.offenders.length === 0 };
    };
    const overflow = [];
    // 1) Studio home -> Create with Director link.
    await page.goto(server.base + '/', { waitUntil: 'domcontentloaded' });
    const link = page.locator('#createLink');
    await link.waitFor({ state: 'visible' });
    const linkText = (await link.innerText()).trim();
    res.homeLink = { text: linkText, href: await link.getAttribute('href') };
    if (linkText === 'Create with Director' && (await link.getAttribute('href')) === '/create.html') pass(res.checks, 'home_link', 'Studio / shows "Create with Director" → /create.html'); else fail(res.checks, 'home_link', JSON.stringify(res.homeLink));
    await link.click();
    await page.waitForURL(/\/create\.html$/);
    await page.locator('#composerInput').waitFor({ state: 'visible' });
    await page.waitForFunction(() => !/Checking model/.test(document.getElementById('modelSummary')?.textContent || ''), null, { timeout: 20000 }).catch(() => {});
    res.workspace = { url: page.url(), title: await page.title(), bannerVisible: await page.locator('#setupBanner').isVisible(), bannerText: await page.locator('#setupBannerText').innerText().catch(() => ''), modelSummaryBefore: await page.locator('#modelSummary').innerText() };
    // 2) Setup modal -> explicit mock demo writer.
    if (!(await page.locator('#setupDialog').evaluate(d => d.open))) await page.locator('#openSetupBtn').click();
    await page.locator('#setupDialog[open]').waitFor();
    res.setup = { open: true, statusText: await page.locator('#setupStatus').innerText(), mockButtonText: await page.locator('#useMockBtn').innerText() };
    await shot('ui-01-setup-modal');
    await page.locator('#useMockBtn').click();
    await page.waitForFunction(() => !document.getElementById('setupDialog')?.open, null, { timeout: 10000 });
    await page.waitForFunction(() => /demo writer|mock/i.test(document.getElementById('modelSummary')?.textContent || '') || !document.getElementById('mockBadge')?.hidden, null, { timeout: 10000 }).catch(() => {});
    res.setup.afterMock = { dialogOpen: await page.locator('#setupDialog').evaluate(d => d.open), modelSummary: await page.locator('#modelSummary').innerText(), mockBadgeVisible: await page.locator('#mockBadge').isVisible(), usageLine: await page.locator('#usageLine').innerText() };
    if (!res.setup.afterMock.dialogOpen && /mock|demo writer/i.test(res.setup.afterMock.modelSummary) && res.setup.afterMock.mockBadgeVisible) pass(res.checks, 'explicit_mock_selection', `modal → demo writer: summary "${res.setup.afterMock.modelSummary}", badge "${await page.locator('#mockBadge').innerText()}"`); else fail(res.checks, 'explicit_mock_selection', JSON.stringify(res.setup.afterMock));
    // Start observing live progress in the page.
    await page.evaluate(() => {
      window.__acc = { progress: [], started: performance.now() };
      const grab = () => {
        const latest = document.getElementById('latestMessage')?.textContent || '';
        const pill = document.getElementById('projectStatus')?.textContent || '';
        const stages = [...document.querySelectorAll('#stageList .stageRow')].filter(r => r.dataset.status === 'running' || r.dataset.status === 'succeeded').map(r => r.dataset.stageId + ':' + r.dataset.status).join(',');
        const line = `${pill} | ${latest} | ${stages}`;
        if (window.__acc.progress.at(-1)?.line !== line) window.__acc.progress.push({ at: Math.round(performance.now() - window.__acc.started), pill, latest, stages });
      };
      grab(); window.__acc.timer = setInterval(grab, 40);
    });
    // 3) Send a short prompt.
    const UI_PROMPT = 'Make a 45-second cartoon about a nervous robot who learns to dance at a wedding.';
    await page.locator('#composerInput').fill(UI_PROMPT);
    await page.locator('#sendBtn').click();
    const sendAt = Date.now();
    await page.waitForFunction(() => /Completed|completed|Failed|failed|Cancelled|cancelled/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 60000 });
    await page.waitForFunction(() => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0, null, { timeout: 30000 });
    res.uiSend = { statusPill: await page.locator('#projectStatus').innerText(), ms: Date.now() - sendAt, projectId: await page.evaluate(() => new URL(location.href).searchParams.get('project') || localStorage.getItem('create.lastProject')?.replace(/"/g, '')) };
    // Wait for the automatic preview clip to finish rendering.
    await page.waitForFunction(() => !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]') && /MP4 ready|Preview|rendered|verified|✓/i.test(document.getElementById('exportSummary')?.textContent || ''), null, { timeout: 90000 }).catch(() => {});
    await delay(800);
    res.progressObserved = await page.evaluate(() => { clearInterval(window.__acc.timer); return window.__acc.progress; });
    const pid = res.uiSend.projectId;
    let apiProject = pid ? await getProject(server, pid) : null;
    res.uiSend.projectProvider = apiProject?.provider?.kind; res.uiSend.projectStatus = apiProject?.status; res.uiSend.previewRender = apiProject?.renders?.find(r => r.kind === 'preview');
    const distinctProgress = new Set(res.progressObserved.map(p => `${p.pill}|${p.latest}`)).size;
    const distinctStages = new Set(res.progressObserved.flatMap(p => p.stages.split(',').filter(Boolean))).size;
    if (distinctProgress >= 4 && distinctStages >= 6) pass(res.checks, 'live_progress', `${res.progressObserved.length} polls captured, ${distinctProgress} distinct progress messages, ${distinctStages} distinct stage statuses; e.g. ${[...new Set(res.progressObserved.map(p => p.latest))].slice(0, 6).join(' → ')}`); else fail(res.checks, 'live_progress', `only ${distinctProgress} distinct messages / ${distinctStages} stage statuses captured`);
    if (apiProject?.provider?.kind === 'mock' && apiProject?.status === 'completed') pass(res.checks, 'ui_production_uses_mock', `project ${pid} provider.kind=${apiProject.provider.kind}, status=${apiProject.status}, episode ${apiProject.episodeId}`); else fail(res.checks, 'ui_production_uses_mock', `provider=${apiProject?.provider?.kind} status=${apiProject?.status}`);
    // Preview canvas / storyboard / cast cards.
    res.uiDom = await page.evaluate(() => {
      const canvas = document.getElementById('previewCanvas'); let nonBlank = null;
      try { const ctx = canvas.getContext('2d'); const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data; let min = 255, max = 0, sum = 0; for (let i = 0; i < d.length; i += 4000) { const v = d[i] + d[i + 1] + d[i + 2]; min = Math.min(min, v); max = Math.max(max, v); sum += v; } nonBlank = { min, max, mean: Math.round(sum / (d.length / 4000)) }; } catch (e) { nonBlank = { error: String(e).slice(0, 100) }; }
      return {
        canvas: { w: canvas.width, h: canvas.height, nonBlank, placeholderHidden: document.getElementById('screenPlaceholder')?.hidden, renderVideoVisible: !document.getElementById('renderVideo')?.hidden, timeLabel: document.getElementById('timeLabel')?.textContent },
        sceneCards: document.querySelectorAll('#storyboardStrip .sceneCard').length, sceneThumbsLoaded: [...document.querySelectorAll('#storyboardStrip img')].filter(i => i.complete && i.naturalWidth > 0).length,
        castCards: document.querySelectorAll('#castGrid .castCard, #castGrid [data-character-id], #castGrid > *').length, castText: (document.getElementById('castGrid')?.innerText || '').replace(/\s+/g, ' ').slice(0, 220),
        timelineScenes: document.querySelectorAll('#timelineTrack .tlScene').length, versionItems: document.querySelectorAll('#versionList li').length, versionText: (document.getElementById('versionList')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200),
        previewTitle: document.getElementById('previewTitle')?.textContent, previewSub: document.getElementById('previewSub')?.textContent, renderItems: [...document.querySelectorAll('#renderList .renderItem')].map(i => ({ status: i.dataset.status, text: i.innerText.replace(/\s+/g, ' ').slice(0, 180) })),
        messagesText: (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' ').slice(-600),
      };
    });
    const dom = res.uiDom;
    if (dom.canvas.nonBlank && dom.canvas.nonBlank.max > dom.canvas.nonBlank.min && dom.sceneCards >= 3 && dom.castCards >= 1 && dom.timelineScenes >= 3) pass(res.checks, 'preview_storyboard_cast', `canvas ${dom.canvas.w}x${dom.canvas.h} non-blank luma range ${dom.canvas.nonBlank.min}-${dom.canvas.nonBlank.max}, time "${dom.canvas.timeLabel}", videoVisible=${dom.canvas.renderVideoVisible}; ${dom.sceneCards} scene cards (${dom.sceneThumbsLoaded} thumbnails loaded); cast cards ${dom.castCards} [${dom.castText}]; timeline ${dom.timelineScenes}; renders ${JSON.stringify(dom.renderItems)}`); else fail(res.checks, 'preview_storyboard_cast', JSON.stringify({ canvas: dom.canvas, sceneCards: dom.sceneCards, castCards: dom.castCards }));
    await shot('ui-02-episode-ready-1366');
    // 4) Revision from the composer.
    const revisionText = 'Make the ending funnier and add a drum roll before the final line.';
    await page.locator('#composerInput').fill(revisionText);
    await page.locator('#sendBtn').click();
    await page.waitForFunction(() => /Revision applied|Revision|Revised|completed|Completed/i.test(document.getElementById('messages')?.innerText || '') && !/Revision applied|Revised/.test(''), null, { timeout: 5000 }).catch(() => {});
    await page.waitForFunction((before) => { const n = (document.getElementById('messages')?.innerText || ''); return n.length > before; }, dom.messagesText.length, { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => /Completed/i.test(document.getElementById('projectStatus')?.textContent || '') && document.querySelectorAll('#versionList li').length >= 2, null, { timeout: 60000 });
    await page.waitForFunction(() => !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]'), null, { timeout: 90000 }).catch(() => {});
    await delay(900);
    apiProject = await getProject(server, pid);
    res.revision = { versionsInApi: apiProject.versions.map(v => ({ label: v.label, reason: v.reason })), versionIndex: apiProject.versionIndex, preview: apiProject.preview, renders: apiProject.renders.map(r => `${r.kind}:${r.status}`), ui: await page.evaluate(() => ({ versionText: (document.getElementById('versionList')?.innerText || '').replace(/\s+/g, ' ').slice(0, 400), versionItems: document.querySelectorAll('#versionList li').length, undoDisabled: document.getElementById('undoBtn')?.disabled, redoDisabled: document.getElementById('redoBtn')?.disabled, lastMessages: (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' ').slice(-520), exportSummary: document.getElementById('exportSummary')?.textContent })) };
    res.revision.ui.revisionText = revisionText;
    const rv = res.revision;
    const firstPreviewId = res.uiSend.previewRender?.id || null;
    if (rv.versionsInApi.length >= 2 && rv.ui.versionItems >= 2 && !rv.ui.undoDisabled && rv.preview?.renderId && rv.preview.renderId !== firstPreviewId) pass(res.checks, 'ui_revision', `versions ${rv.versionsInApi.map(v => `${v.label.slice(0, 48)} [${v.reason}]`).join(' > ')}; UI version items ${rv.ui.versionItems}; preview updated ${firstPreviewId} → ${rv.preview?.renderId} (${rv.preview?.status}, ${rv.renders.join(', ')}); reply tail: "${rv.ui.lastMessages.slice(-220)}"`); else fail(res.checks, 'ui_revision', JSON.stringify(rv).slice(0, 700));
    await shot('ui-03-after-revision-versions');
    // 5) Undo / redo via UI.
    await page.locator('#undoBtn').click();
    await page.waitForFunction(() => !document.getElementById('redoBtn')?.disabled, null, { timeout: 15000 });
    await delay(500);
    const afterUndo = await getProject(server, pid);
    res.undo = { apiVersionIndex: afterUndo.versionIndex, versions: afterUndo.versions.length, toast: await page.locator('#toast').innerText().catch(() => ''), redoDisabled: await page.locator('#redoBtn').isDisabled(), undoDisabled: await page.locator('#undoBtn').isDisabled() };
    if (afterUndo.versionIndex === 0 && !res.undo.redoDisabled) pass(res.checks, 'ui_undo', `undo → versionIndex ${afterUndo.versionIndex}/${afterUndo.versions.length - 1}; toast "${res.undo.toast}"; redo enabled; UI version items ${await page.locator('#versionList li').count()}`); else fail(res.checks, 'ui_undo', JSON.stringify(res.undo));
    await page.locator('#redoBtn').click();
    await page.waitForFunction(() => document.getElementById('undoBtn')?.disabled === false && document.getElementById('redoBtn')?.disabled === true, null, { timeout: 15000 });
    await delay(500);
    const afterRedo = await getProject(server, pid);
    res.redo = { apiVersionIndex: afterRedo.versionIndex };
    if (afterRedo.versionIndex === 1) pass(res.checks, 'ui_redo', `redo → versionIndex ${afterRedo.versionIndex}`); else fail(res.checks, 'ui_redo', JSON.stringify(res.redo));
    // 6) Manual edit through the real API while the workspace is open, then resume chat.
    let net = (await tv(server, '')).data; let ep = net.episodes.find(e => e.id === apiProject.episodeId);
    const manualText = 'MANUAL EDIT: The robot tripped over the wedding cake, and the DJ has never been happier.';
    const mi = ep.lines.findIndex(l => !l.silent); ep.lines[mi].text = manualText;
    const manualSave = await tv(server, '', { method: 'POST', body: { revision: net.revision, operations: [{ type: 'episode.save', episode: ep }] } });
    await page.locator('#composerInput').fill('What changed in the latest version, and is the new ending line good?');
    await page.locator('#sendBtn').click();
    await page.waitForFunction(() => !/Running|Planning|Sending|Thinking|Working/i.test(document.getElementById('projectStatus')?.textContent || '') && /Completed/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
    await delay(1200);
    const afterChat = await getProject(server, pid); net = (await tv(server, '')).data; ep = net.episodes.find(e => e.id === afterChat.episodeId);
    res.manualResume = { manualSaveHttp: manualSave.status, versions: afterChat.versions.map(v => ({ label: v.label, reason: v.reason })), versionIndex: afterChat.versionIndex, networkHasManualLine: ep?.lines?.[mi]?.text === manualText, projectHasManualLine: afterChat.episode?.lines?.[mi]?.text === manualText, manualSyncVersion: afterChat.versions.some(v => v.reason === 'manual-sync'), networkRevision: net.revision, projectEpisodeRevision: afterChat.episodeRevision, lastReply: [...(afterChat.messages || [])].reverse().find(m => m.role === 'assistant')?.text?.slice(0, 400) || '', uiMessagesTail: await page.evaluate(() => (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' ').slice(-500)), uiVersionText: await page.evaluate(() => (document.getElementById('versionList')?.innerText || '').replace(/\s+/g, ' ').slice(0, 300)) };
    const mr = res.manualResume;
    if (mr.manualSaveHttp === 200 && mr.networkHasManualLine && mr.manualSyncVersion && mr.projectHasManualLine) pass(res.checks, 'manual_edit_resume_chat', `manual episode.save HTTP 200; chat question adopted manual edits as version "Manual edits" [manual-sync] (versions ${mr.versions.length}, idx ${mr.versionIndex}); manual line kept on network=${mr.networkHasManualLine} and in project=${mr.projectHasManualLine}; reply: "${String(mr.lastReply).slice(0, 180)}"`);
    else addCheck(res.checks, 'manual_edit_resume_chat', mr.networkHasManualLine ? 'partial' : 'fail', `manual episode.save HTTP 200 (network rev ${mr.networkRevision}); after a chat question, network still has the manual line=${mr.networkHasManualLine}, but project.episode has it=${mr.projectHasManualLine}, manual-sync version created=${mr.manualSyncVersion} (project episodeRevision ${mr.projectEpisodeRevision}); the chat reply is generic/unrelated: "${String(mr.lastReply).slice(0, 200)}"`);
    // 7) Export MP4 via the UI button.
    await page.locator('#exportPreset').selectOption('720p'); await page.locator('#exportFps').selectOption('12');
    const exportClickAt = Date.now();
    await page.locator('#renderFinalBtn').click();
    await page.waitForFunction(() => [...document.querySelectorAll('#renderList .renderItem')].some(i => /MP4 export/i.test(i.innerText) && i.dataset.status === 'done'), null, { timeout: 150000 }).catch(() => {});
    await delay(800);
    const afterExport = await getProject(server, pid);
    const expRender = afterExport.renders.filter(r => r.kind === 'export').at(-1);
    res.uiExport = { clickToDoneMs: Date.now() - exportClickAt, render: expRender ? { id: expRender.id, status: expRender.status, options: expRender.options, manifestDuration: expRender.manifest?.duration, error: expRender.error || null } : null, ui: await page.evaluate(() => ({ summary: document.getElementById('exportSummary')?.textContent, exportItems: [...document.querySelectorAll('#renderList .renderItem')].filter(i => /MP4 export/i.test(i.innerText)).map(i => i.innerText.replace(/\s+/g, ' ').slice(0, 220)), downloadLinks: [...document.querySelectorAll('#renderList a[download]')].map(a => a.getAttribute('download')) })) };
    if (expRender?.status === 'done' && expRender.manifest?.duration && res.uiExport.ui.exportItems.some(t => /done|ready|verified|✓/i.test(t))) {
      const media = await rawFetch(server, `/api/creative/projects/${pid}/media/${expRender.id}`); await writeFile(join(OUT, 'export-UI.mp4'), media.data);
      const probe = await probeFile(join(OUT, 'export-UI.mp4')); const v = (probe.streams || []).find(s => s.codec_type === 'video') || {}; const a = (probe.streams || []).find(s => s.codec_type === 'audio') || {};
      res.uiExport.verified = { bytes: media.data.length, sha256: sha256(media.data), ffprobeDuration: Number(probe.format?.duration) || null, video: `${v.codec_name} ${v.width}x${v.height}@${v.r_frame_rate}`, audio: `${a.codec_name} ${a.sample_rate}Hz/${a.channels}ch` };
      report.exports.UI = { projectId: pid, renderId: expRender.id, ...res.uiExport.verified, manifest: { duration: expRender.manifest?.duration, frames: expRender.manifest?.frames, size: expRender.manifest?.size } };
      pass(res.checks, 'ui_export_mp4', `clicked Render MP4 → done in ${res.uiExport.clickToDoneMs} ms; UI: "${res.uiExport.ui.exportItems[0]?.slice(0, 160)}"; ffprobe ${res.uiExport.verified.ffprobeDuration}s ${res.uiExport.verified.video} ${res.uiExport.verified.audio}; ${media.data.length} bytes sha256=${res.uiExport.verified.sha256.slice(0, 16)}…`);
    } else fail(res.checks, 'ui_export_mp4', JSON.stringify(res.uiExport).slice(0, 500));
    await shot('ui-04-export-done-1366');
    // 8) Reload persistence.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0 && /Completed/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
    await delay(1200);
    res.reload = await page.evaluate(() => ({ projectPick: document.getElementById('projectPick')?.value, status: document.getElementById('projectStatus')?.textContent, sceneCards: document.querySelectorAll('#storyboardStrip .sceneCard').length, castCards: document.querySelectorAll('#castGrid > *').length, versions: document.querySelectorAll('#versionList li').length, renderItems: document.querySelectorAll('#renderList .renderItem').length, messagesLen: (document.getElementById('messages')?.innerText || '').length, modelSummary: document.getElementById('modelSummary')?.innerText, mockBadgeVisible: !document.getElementById('mockBadge')?.hidden, previewTitle: document.getElementById('previewTitle')?.textContent, lastProjectLocal: localStorage.getItem('create.lastProject') }));
    const rl = res.reload;
    if (rl.projectPick === pid && rl.sceneCards >= 3 && rl.castCards >= 1 && rl.versions >= 2 && rl.renderItems >= 2 && rl.mockBadgeVisible) pass(res.checks, 'reload_persistence', `reload restored project ${rl.projectPick}, status "${rl.status}", ${rl.sceneCards} scene cards, ${rl.castCards} cast cards, ${rl.versions} versions, ${rl.renderItems} render items, ${rl.messagesLen} chars transcript, mock badge visible, title "${rl.previewTitle}"`); else fail(res.checks, 'reload_persistence', JSON.stringify(rl));
    // 9) Overflow checks at 1366x768 and 1024x768.
    overflow.push(await noOverflow('1366x768', { width: 1366, height: 768 }));
    overflow.push(await noOverflow('1024x768', { width: 1024, height: 768 }));
    await shot('ui-05-1024x768');
    res.overflow = overflow;
    const badOverflow = overflow.filter(o => !o.ok);
    if (!badOverflow.length) pass(res.checks, 'no_horizontal_overflow', overflow.map(o => `${o.label}: scrollWidth ${o.scrollWidth} <= ${o.innerWidth}, 0 offenders`).join('; ')); else fail(res.checks, 'no_horizontal_overflow', badOverflow.map(o => `${o.label}: scrollWidth ${o.scrollWidth} vs ${o.innerWidth}, offenders ${o.offenders.join(', ')}`).join('; '));
    // 10) Console/page errors (ignoring the one expected initial 404 if any is recorded and investigated).
    res.consoleErrors = [...new Set(res.consoleErrors)]; res.pageErrors = [...new Set(res.pageErrors)]; res.failedRequests = [...new Set(res.failedRequests)];
    if (!res.consoleErrors.length && !res.pageErrors.length && !res.failedRequests.length && !res.blockedExternal.length) pass(res.checks, 'no_console_or_network_errors', 'no console errors, no page errors, no HTTP >= 400 responses, no external requests attempted'); else fail(res.checks, 'no_console_or_network_errors', `console=${JSON.stringify(res.consoleErrors).slice(0, 300)}; page=${JSON.stringify(res.pageErrors).slice(0, 300)}; failed=${JSON.stringify(res.failedRequests).slice(0, 300)}; external=${JSON.stringify(res.blockedExternal).slice(0, 200)}`);
    res.uiProjectMetrics = productionMetrics(afterChat, res.uiSend.ms);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await server.stop();
  }
  report.ui = res;
  return res;
}

/* ------------------------------------------------------------------ main */
async function main() {
  await mkdir(OUT, { recursive: true }); await mkdir(EVIDENCE, { recursive: true });
  const wantsApi = ['A', 'B', 'C', 'D', 'E', 'F', 'H'].some(k => ONLY.has(k));
  const mainServer = wantsApi ? await startServer(await freshDataDir('main'), 'main') : null;
  try {
    let cResult = null;
    if (ONLY.has('A')) { log('\n== TEST A: 5-minute animated sci-fi comedy (mock) =='); const r = await testLongBrief(mainServer, { key: 'A', prompt: LONG_PROMPT_A, targetSeconds: 300, tolerance: 30, exportTimeoutMs: LONG_EXPORT_TIMEOUT_MS, expected: { production_completed: 1, duration: 1, valid_episode: 1, original_characters: 1, scenes_locations_backdrops: 1, dialogue_action_silent: 1, props_interactions: 1, camera_coverage: 1, sound_cues: 1, graphics: 1, preview_render: 1, storyboard_frames: 1, export_verified: 1 } }); summarize(key(r), 'A'); }
    if (ONLY.has('B')) { log('\n== TEST B: 3-minute library mystery (mock) =='); const r = await testLongBrief(mainServer, { key: 'B', prompt: PROMPT_B, targetSeconds: 180, tolerance: 18, exportTimeoutMs: LONG_EXPORT_TIMEOUT_MS, expected: { production_completed: 1, duration: 1, valid_episode: 1, preview_render: 1, storyboard_frames: 1 } }); summarize(key(r), 'B'); }
    if (ONLY.has('C')) { log('\n== TEST C: "funny cartoon, surprise me" + verified export =='); cResult = await testC(mainServer); summarize(key(cResult.res), 'C'); }
    if (ONLY.has('D')) { log('\n== TEST D: targeted revision =='); const r = await testD(mainServer); summarize(key(r), 'D'); }
    if (ONLY.has('E')) { log('\n== TEST E: manual edit + locks + improve =='); const r = await testE(mainServer); summarize(key(r), 'E'); }
    if (ONLY.has('F')) { log('\n== TEST F: variation / continuation =='); let baseId = cResult?.project?.id; if (!baseId) { const list = (await creative(mainServer, '/projects')).data.projects || []; const cPick = list.find(p => /cartoon|surprise/i.test(p.title || '')) || list[0]; baseId = cPick?.id; } const r = await testF(mainServer, baseId); summarize(key(r), 'F'); }
    if (ONLY.has('H')) { log('\n== TEST H: novel prompt =='); const r = await testH(mainServer); summarize(key(r), 'H'); }
  } finally { if (mainServer) await mainServer.stop(); }
  if (ONLY.has('G')) { log('\n== TEST G: kill mid-production, restart, resume =='); const r = await testG(); summarize(key(r), 'G'); }
  if (ONLY.has('UI') && !SKIP_UI) { log('\n== UI JOURNEY =='); const r = await testUI(); summarize(key(r), 'UI'); }
  // Write report + compact evidence copy.
  report.finishedAt = new Date().toISOString();
  report.verdicts = {};
  for (const [k, v] of Object.entries(report.scenarios)) report.verdicts[k] = verdict(v.checks);
  if (report.ui) report.verdicts.UI = verdict(report.ui.checks);
  try { report.headAtStart = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: ROOT })).stdout.trim(); } catch { report.headAtStart = null; }
  await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  try { report.headAtEnd = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: ROOT })).stdout.trim(); } catch { report.headAtEnd = null; }
  await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  await writeFile(join(EVIDENCE, 'report.json'), JSON.stringify(compactReport(report), null, 2));
  if (!KEEP) for (const dir of dataDirs) await rm(dir, { recursive: true, force: true }).catch(() => {});
  else log('\nKept temp data dirs:', dataDirs.join(', '));
  log('\nReport:', join(OUT, 'report.json'), '| evidence copy:', join(EVIDENCE, 'report.json'));
  for (const [k, v] of Object.entries(report.verdicts)) log(`  ${k}: ${v.summary}`);
}

/** Keep the committed evidence copy small: verdicts, metrics and checks, without full transcripts/activity dumps. */
function compactReport(full) {
  const clone = JSON.parse(JSON.stringify(full));
  for (const [k, s] of Object.entries(clone.scenarios || {})) {
    if (s.metrics) { s.metrics.messages = (s.metrics.messages || []).slice(-3).map(m => ({ role: m.role, text: m.text.slice(0, 300) })); s.metrics.activityTail = (s.metrics.activityTail || []).slice(-6); }
    if (s.export && s.export.ffprobe) { s.export.ffprobe = { format: s.export.ffprobe.format, streams: (s.export.ffprobe.streams || []).map(st => ({ codec_type: st.codec_type, codec_name: st.codec_name, width: st.width, height: st.height, r_frame_rate: st.r_frame_rate, sample_rate: st.sample_rate, channels: st.channels })) }; }
    if (s.after && s.after.activityTail) s.after.activityTail = s.after.activityTail.slice(-5);
  }
  const ui = clone.ui;
  if (ui) { if (ui.uiProjectMetrics) ui.uiProjectMetrics = { title: ui.uiProjectMetrics.title, status: ui.uiProjectMetrics.status, provider: ui.uiProjectMetrics.provider, usage: ui.uiProjectMetrics.usage, episode: ui.uiProjectMetrics.episode }; ui.progressObserved = (ui.progressObserved || []).filter((_, i, a) => i === 0 || i === a.length - 1 || a[i].latest !== a[i - 1].latest); }
  return clone;
}
function key(res) { return res; }
function summarize(res, name) {
  if (!res?.checks) return;
  log(`-- ${name}: ${verdict(res.checks).summary}`);
  for (const [id, c] of Object.entries(res.checks)) log(`   [${c.status.toUpperCase()}] ${id}: ${String(c.detail || '').slice(0, 260)}`);
}
function verdict(checks) {
  const counts = {};
  for (const c of Object.values(checks)) counts[c.status] = (counts[c.status] || 0) + 1;
  const bad = Object.entries(checks).filter(([, c]) => ['fail', 'partial', 'blocked'].includes(c.status)).map(([id]) => id);
  return { ...counts, summary: `pass=${counts.pass || 0} fail=${counts.fail || 0} partial=${counts.partial || 0} blocked=${counts.blocked || 0}${bad.length ? ' (' + bad.join(', ') + ')' : ''}` };
}

main().catch(async error => { console.error('acceptance harness crashed:', error); report.crash = String(error.stack || error).slice(0, 2000); try { await writeFile(join(OUT, 'report.json'), JSON.stringify(report, null, 2)); } catch { /* ignore */ } process.exitCode = 1; });
