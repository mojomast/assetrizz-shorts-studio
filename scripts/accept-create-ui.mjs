// Browser acceptance for the conversational "Create with Director" workspace.
// Serves the real static UI files (public/ + lib/) from a disposable in-process
// stub server whose /api/creative/*, /api/settings, /api/models and /api/tv routes
// are mocked. No engine files or AI providers are required and no network is used.
//
// Run: node scripts/accept-create-ui.mjs
// Optional env: PLAYWRIGHT_MODULE, CHROMIUM_PATH, TMPDIR.
// Outputs: cache/create-ui/report.json + screenshots (gitignored).
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { loadPlaywright } from './playwright-module.mjs';

const started = Date.now();
const root = process.cwd();
const outDir = resolve('cache', 'create-ui');
await mkdir(outDir, { recursive: true });

const DEFAULT_PW = 'C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\verify\\node_modules\\playwright-core\\index.mjs';
const DEFAULT_CHROMIUM = 'C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\browsers\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe';
const pwSpec = process.env.PLAYWRIGHT_MODULE || (existsSync(DEFAULT_PW) ? DEFAULT_PW : undefined);
const pw = await loadPlaywright(pwSpec);
const chromium = pw.chromium || pw.default?.chromium;
if (!chromium) throw new Error('Playwright chromium launcher unavailable; check PLAYWRIGHT_MODULE.');

/* =====================================================================
 * Mock API state (persists across page reloads for the duration of the run)
 * ===================================================================== */
const CHECK = [];
const check = (name, detail = '') => { CHECK.push({ name, detail, at: Date.now() - started }); console.log(`  ✓ ${name}${detail ? ' — ' + detail : ''}`); };

const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', keyRequired: true, local: false },
  { id: 'anthropic', name: 'Anthropic', keyRequired: true, local: false },
  { id: 'ollama', name: 'Ollama / Local', keyRequired: false, local: true },
];
const MODEL_DEFS = [
  { id: 'openai:gpt-6.3-astra', name: 'GPT-6.3 Astra', provider: 'openai', providerName: 'OpenAI', price: '$2.50 in / $10 out per 1M', recommended: true, features: { structured: true, tools: true, vision: true, contextTokens: 128000 } },
  { id: 'anthropic:claude-sonnet-5-6', name: 'Claude Sonnet 5.6', provider: 'anthropic', providerName: 'Anthropic', price: '$3 in / $15 out per 1M', features: { structured: true, tools: true, vision: true, contextTokens: 200000 } },
  { id: 'ollama:llama3.2', name: 'Llama 3.2', provider: 'ollama', providerName: 'Ollama / Local', price: 'free (local)', features: { structured: false, tools: false, vision: false, contextTokens: 32000 } },
];
const settings = { model: null, providerKeys: {}, providerBaseUrls: {}, customEndpoints: [], temperature: 0.7 };
function catalog() {
  const providers = PROVIDERS.map(p => ({
    ...p,
    configured: p.id === 'ollama' ? Boolean(settings.providerBaseUrls?.ollama) : Boolean(settings.providerKeys?.[p.id]),
    hint: settings.providerKeys?.[p.id] ? '...' + String(settings.providerKeys[p.id]).slice(-4) : '',
    keySource: settings.providerKeys?.[p.id] ? 'settings' : '',
    baseUrl: settings.providerBaseUrls?.[p.id] || (p.id === 'openai' ? 'https://api.openai.com/v1' : ''),
  }));
  const models = MODEL_DEFS.map(m => ({ ...m, configured: providers.find(p => p.id === m.provider).configured }));
  for (const ep of settings.customEndpoints) {
    const pid = 'custom-' + ep.id;
    providers.push({ id: pid, name: ep.name, configured: Boolean(ep.baseUrl), keyRequired: false, hint: ep.apiKey ? '...' + ep.apiKey.slice(-4) : '', baseUrl: ep.baseUrl, local: false, custom: true });
    for (const modelId of ep.models) models.push({ id: `${pid}:${modelId}`, name: modelId, provider: pid, providerName: ep.name, configured: true, price: '', features: { structured: true, tools: true, vision: false, contextTokens: 32000 } });
  }
  return { models, providers, default: 'openai:gpt-6.3-astra', selected: settings.model || null };
}
function publicSettings() {
  const c = catalog();
  return {
    model: settings.model || 'openai:gpt-6.3-astra', temperature: 0.7,
    providers: c.providers.map(p => ({ id: p.id, name: p.name, configured: p.configured, keyRequired: p.keyRequired, hint: p.hint, keySource: p.keySource, baseUrl: p.baseUrl, local: !!p.local, custom: !!p.custom })),
    customEndpoints: settings.customEndpoints.map(ep => ({ id: ep.id, name: ep.name, baseUrl: ep.baseUrl, models: ep.models, source: 'settings', apiKey: ep.apiKey ? '...' + ep.apiKey.slice(-4) : '' })),
  };
}

const CHARACTERS = [
  { id: 'captain-nova', name: 'Captain Nova', role: 'Pilot', description: 'Calm under pressure; narrates everything like a nature documentary.', rig: { base: 'presenter', name: 'presenter-a' } },
  { id: 'rex-rover', name: 'Rex Rover', role: 'Moon Realtor', description: 'Slick salesperson with a holographic clipboard and zero shame.', rig: { base: 'presenter', name: 'presenter-b' } },
  { id: 'marge-hoa', name: 'Marge from the HOA', role: 'Homeowners Association', description: 'Rules lawyer of the Sea of Tranquility; fines astronauts in cheese futures.', rig: null },
];
const HERO_PROMPT = 'Sci-fi comedy: two astronauts discover the Moon is for sale';
const SCENES = [
  { id: 'moon-lot', name: 'Sea of Tranquility Open House', location: 'studio', lighting: 'night', summary: 'Nova and Rex land on the Moon and find a suspiciously familiar real-estate sign.' },
  { id: 'lunar-office', name: 'Lunar HOA Office', location: 'cafe', lighting: 'day', summary: 'Marge from the HOA explains the fee schedule and the cheese-futures policy.' },
];
function titleFor(prompt) {
  const t = String(prompt || '').toLowerCase();
  if (t.includes('moon') || t.includes('astronaut')) return 'Moon for Sale';
  if (t.includes('surprise')) return 'Surprise Me';
  if (t.includes('library') || t.includes('librarian')) return 'The Book That Came Back';
  return 'A Very Original Episode';
}
function episodeFor(title, revision) {
  const funny = revision > 0;
  const sc = SCENES.map((s, i) => ({ ...s, name: i === 1 && funny ? 'Lunar HOA Office (Funnier Cut)' : s.name }));
  const actors = [
    { id: 'captain-nova', name: 'Captain Nova', role: 'Pilot' },
    { id: 'rex-rover', name: 'Rex Rover', role: 'Moon Realtor' },
    { id: 'marge-hoa', name: 'Marge from the HOA', role: 'Homeowners Association' },
  ];
  const stageScenes = sc.map((s, i) => ({
    id: s.id, name: s.name, location: s.location, lighting: s.lighting,
    placements: [{ actorId: 'captain-nova', x: 400, y: 560, scale: 1 }, { actorId: 'rex-rover', x: 880, y: 560, scale: 1 }],
    props: i === 0 ? [{ id: 'lunar-sign', kind: 'sign', x: 640, y: 610, label: 'FOR SALE' }] : [],
  }));
  const lines = [
    { actorId: 'captain-nova', speaker: 0, sceneId: sc[0].id, text: 'Mission control, we have landed. And someone has planted a “For Sale” sign in the dust.', duration: 3, shot: 'wide', focus: ['captain-nova'] },
    { actorId: 'rex-rover', speaker: 1, sceneId: sc[0].id, text: 'That is not a sign, Captain. That is a once-in-a-lifetime lunar lot with low gravity and lower fees!', duration: 3.5, shot: 'right', focus: ['rex-rover'] },
    { actorId: 'marge-hoa', speaker: 2, sceneId: sc[1].id, text: funny ? 'Welcome to the Moon. HOA dues are due Friday, and yes, we accept cheese futures.' : 'Welcome to the Moon. Homeowners association fees are due by Friday.', duration: 3.5, shot: 'wide' },
    { actorId: 'captain-nova', speaker: 0, sceneId: sc[1].id, text: funny ? 'We came to explore space, and somehow we joined a committee.' : 'We came to explore space.', duration: 2.5, shot: 'left', focus: ['captain-nova'] },
  ];
  return {
    id: 'ep-' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-r' + revision, title, kind: 'comedy',
    cast: actors.map(a => a.name), rigs: actors.map(() => null), cues: [],
    stage: { version: 1, actors, scenes: stageScenes }, lines,
    soundCues: [{ start: 0.6, label: 'Room tone', kind: 'ambience' }, { start: 6.4, label: 'Paper shuffle', kind: 'sfx' }],
    editorial: { mode: 'fiction' },
  };
}

const STAGE_PLAN = [
  ['brief.interpret', 'Understanding the brief'], ['concept', 'Developing the premise'], ['cast', 'Casting characters'],
  ['screenplay.write', 'Writing the screenplay'], ['scenes.construct', 'Constructing the episode'], ['storyboard.preview', 'Drawing storyboard'],
  ['qa.review', 'Quality review'], ['save.episode', 'Saving the episode'],
];
const mock = { projects: new Map(), counter: 0, renders: 0, runs: new Map(), versionEpisodes: new Map() };
const now = () => Date.now();
function normalizeProvider(prov, fallbackModel) {
  const budgets = { maxProviderCalls: 60, maxCostUsd: 1.0, maxRepairCycles: 2, maxStageAttempts: 2 };
  if (prov?.kind === 'mock') return { kind: 'mock', model: 'mock', routing: {}, features: {}, budgets };
  return { kind: 'model', model: prov?.model || fallbackModel || null, routing: {}, features: {}, budgets };
}
function createProjectRecord(body = {}) {
  const id = 'cp-' + String(++mock.counter).padStart(4, '0');
  const t = now();
  const project = {
    version: 1, id, title: body.title || 'Untitled project', mode: ['quick', 'collaborative', 'full_control'].includes(body.mode) ? body.mode : 'quick', status: 'idle',
    createdAt: t, updatedAt: t, brief: { raw: body.brief?.raw || body.brief || '', structured: { genre: '', tone: '', audience: 'general', durationSeconds: 45, aspectRatio: '16:9', artDirection: '', constraints: [], themes: [], autonomy: 'high', editorialMode: 'fiction' } },
    provider: normalizeProvider(body.provider, settings.model), checkpoints: { enabled: [], state: {} },
    messages: [], activity: [], conversationSummary: '', decisions: {},
    stages: [], creative: { brief: {}, concept: {}, outline: { scenes: [] }, characters: [], visual: {}, screenplay: { scenes: [] }, sceneDirections: {}, resources: {}, graphics: {}, sound: {}, qa: {}, revisionPlan: null },
    episode: null, episodeId: null, episodeRevision: null, storyboard: { file: null, frames: [], updatedAt: 0 }, preview: { renderId: null, status: null, url: null }, renders: [], versions: [], versionIndex: 0,
    undoStack: [], redoStack: [], protected: { characters: [], scenes: [], episodeTracks: [] }, job: null, lastError: null,
    usage: { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, byStage: {}, model: null }, controlSeq: 0,
  };
  mock.projects.set(id, project); mock.versionEpisodes.set(id, {});
  return project;
}
function activity(project, type, stage, status, message) {
  const seq = (project.activity.at(-1)?.seq || 0) + 1;
  const ev = { seq, at: now(), type, stage, status, message, data: {} };
  project.activity.push(ev); project.updatedAt = now();
  return ev;
}
function addMessage(project, role, text, meta = {}) {
  const m = { id: 'm-' + (project.messages.length + 1) + '-' + Math.random().toString(36).slice(2, 6), role, text, at: now(), meta };
  project.messages.push(m); project.updatedAt = now();
  return m;
}
function setStage(project, id, status, note = '', error = null) {
  let s = project.stages.find(x => x.id === id);
  if (!s) { s = { id, title: STAGE_PLAN.find(p => p[0] === id)?.[1] || id, status: 'pending', startedAt: null, finishedAt: null, attempts: 0, error: null, note: '' }; project.stages.push(s); }
  s.status = status; if (note) s.note = note; s.error = error;
  if (status === 'running') { s.startedAt = now(); s.attempts++; }
  if (['succeeded', 'failed', 'skipped', 'cancelled'].includes(status)) s.finishedAt = now();
  return s;
}
function stopRun(project) { const run = mock.runs.get(project.id); if (run?.timer) { clearInterval(run.timer); run.timer = null; } }
function startRun(project, run) {
  stopRun(project);
  run.timer = setInterval(() => {
    try { tick(project, run); } catch (err) { console.error('mock tick failed', err); }
  }, 110);
  mock.runs.set(project.id, run);
  if (typeof run.timer.unref === 'function') run.timer.unref();
}
function tick(project, run) {
  if (project.status !== 'running') return;
  // The cancellation journey holds the simulated writer mid-production until
  // Stop arrives, independent of Chromium scheduling and host load.
  if (mock.holdForStop && run.conceptResolved && run.step >= run.checkpointAt + 2) return;
  if (run.kind === 'produce' && !run.conceptResolved && run.checkpointAt != null && run.step === run.checkpointAt && project.mode !== 'quick') {
    stopRun(project);
    project.status = 'awaiting_checkpoint';
    if (project.job) { project.job.status = 'awaiting_checkpoint'; project.job.stage = 'concept'; project.job.updatedAt = now(); }
    project.checkpoints.state.concept = 'pending';
    activity(project, 'checkpoint', 'concept', 'awaiting_checkpoint', 'Checkpoint: the concept is ready for your review');
    return;
  }
  if (run.step >= run.steps.length) { stopRun(project); if (run.resolve) run.resolve(); return; }
  run.steps[run.step++]();
  project.updatedAt = now();
  if (project.job) project.job.updatedAt = project.updatedAt;
}
function finishProduction(project, prompt) {
  const run = mock.runs.get(project.id);
  const ep = episodeFor(project.title, 0);
  project.episode = ep; project.episodeId = ep.id; project.episodeRevision = 'rev-1';
  project.creative.characters = CHARACTERS.map(c => ({ ...c }));
  project.creative.screenplay.scenes = SCENES.map(s => ({ ...s }));
  project.creative.outline.scenes = SCENES.map(s => ({ ...s }));
  project.creative.resources = { props: [{ id: 'lunar-sign', name: 'For Sale sign', kind: 'prop', description: 'Hand-painted lunar real-estate sign' }, { id: 'hoa-binder', name: 'HOA binder', kind: 'asset', description: 'Rules, fees and cheese-futures tables' }] };
  project.creative.revisionPlan = null;
  project.storyboard = { file: null, frames: SCENES.map(s => ({ sceneId: s.id })), updatedAt: now() };
  mock.versionEpisodes.get(project.id)[0] = structuredClone(ep);
  project.versions = [{ id: 'v-1', label: 'Original draft', at: now(), reason: 'production' }]; project.versionIndex = 0;
  setStage(project, 'save.episode', 'running');
  setStage(project, 'save.episode', 'succeeded', `Saved ${ep.id} to the network`);
  project.status = 'completed';
  project.job = { ...(project.job || {}), status: 'completed', stage: 'present', updatedAt: now(), error: null };
  project.usage = { calls: project.provider.kind === 'mock' ? 0 : 6, inputTokens: project.provider.kind === 'mock' ? 0 : 4200, outputTokens: project.provider.kind === 'mock' ? 0 : 3100, costUsd: project.provider.kind === 'mock' ? 0 : 0.041, byStage: {}, model: project.provider.kind === 'mock' ? 'mock' : project.provider.model };
  const total = ep.lines.reduce((s, l) => s + l.duration, 0);
  addMessage(project, 'assistant', `Done! I produced “${project.title}” — ${ep.lines.length} lines, ${SCENES.length} scenes, ${total.toFixed(1)}s. Ask for a revision (for example “make the ending funnier”), or export an MP4 from the Export panel.`, { model: project.provider.kind === 'mock' ? 'mock' : project.provider.model });
  activity(project, 'render', 'present', 'completed', `Episode ready: “${project.title}” (${total.toFixed(1)}s, ${SCENES.length} scenes). Ask for changes or export an MP4.`);
  if (run) stopRun(project);
}
function startProduction(project, prompt) {
  project.title = titleFor(prompt);
  project.brief.raw = prompt;
  project.status = 'running';
  project.lastError = null;
  project.checkpoints = { enabled: project.mode === 'quick' ? [] : ['concept', 'characters', 'screenplay', 'storyboard'], state: {} };
  project.stages = STAGE_PLAN.map(([id, title]) => ({ id, title, status: 'pending', startedAt: null, finishedAt: null, attempts: 0, error: null, note: '' }));
  project.job = { id: 'job-' + Math.random().toString(36).slice(2, 8), kind: 'produce', runId: 'run-1', status: 'running', stage: 'brief.interpret', controlSeq: project.controlSeq, startedAt: now(), updatedAt: now(), error: null };
  const label = project.provider.kind === 'mock' ? 'the built-in demo writer (mock)' : (project.provider.model || 'the configured model');
  activity(project, 'project', 'brief.interpret', 'running', `Starting production with ${label}`);
  const good = titleFor(prompt);
  const steps = [
    () => { setStage(project, 'brief.interpret', 'succeeded', 'Genre, tone and runtime understood'); activity(project, 'stage', 'brief.interpret', 'succeeded', 'Understood the brief — comedy, about 45 seconds'); },
    () => { setStage(project, 'concept', 'running'); activity(project, 'stage', 'concept', 'running', 'Developing the premise'); },
    () => { setStage(project, 'concept', 'succeeded', `Premise: “${good}”`); activity(project, 'stage', 'concept', 'succeeded', `Premise ready: “${good}” — a lunar open house with an HOA problem`); },
    () => { setStage(project, 'cast', 'running'); activity(project, 'stage', 'cast', 'running', 'Casting characters'); },
    () => { project.creative.characters = CHARACTERS.map(c => ({ ...c })); setStage(project, 'cast', 'succeeded', '3 characters cast'); activity(project, 'artifact', 'cast', 'succeeded', 'Created 3 characters: Captain Nova, Rex Rover, Marge from the HOA'); },
    () => { setStage(project, 'screenplay.write', 'running'); activity(project, 'progress', 'screenplay.write', 'running', 'Writing scene 1 of 2'); },
    () => { activity(project, 'progress', 'screenplay.write', 'running', 'Writing scene 2 of 2'); },
    () => {
      project.creative.screenplay.scenes = SCENES.map(s => ({ ...s }));
      project.creative.outline.scenes = SCENES.map(s => ({ ...s }));
      setStage(project, 'screenplay.write', 'succeeded', '2 scenes, 4 lines'); activity(project, 'stage', 'screenplay.write', 'succeeded', 'Screenplay drafted: 2 scenes, 4 lines, 12.5 seconds');
    },
    () => { setStage(project, 'scenes.construct', 'running'); activity(project, 'stage', 'scenes.construct', 'running', 'Staging scenes, camera shots and props'); },
    () => { setStage(project, 'scenes.construct', 'succeeded', '2 scenes staged'); setStage(project, 'storyboard.preview', 'running'); activity(project, 'stage', 'storyboard.preview', 'running', 'Drawing storyboard frames'); },
    () => {
      project.creative.resources = { props: [{ id: 'lunar-sign', name: 'For Sale sign', kind: 'prop', description: 'Hand-painted lunar real-estate sign' }] };
      setStage(project, 'storyboard.preview', 'succeeded', '2 frames'); setStage(project, 'qa.review', 'running'); activity(project, 'stage', 'qa.review', 'running', 'Running quality review');
    },
    () => { setStage(project, 'qa.review', 'succeeded', 'Pacing, framing and captions passed'); activity(project, 'stage', 'qa.review', 'succeeded', 'Quality review passed: pacing, framing and captions look good'); },
    () => { finishProduction(project, prompt); },
  ];
  const run = { kind: 'produce', step: 0, steps, checkpointAt: 3, conceptResolved: false, text: prompt };
  startRun(project, run);
}
function startRevision(project, text) {
  project.status = 'running'; project.lastError = null;
  project.job = { id: 'job-' + Math.random().toString(36).slice(2, 8), kind: 'revise', runId: 'rev-' + Date.now(), status: 'running', stage: 'revision.plan', controlSeq: project.controlSeq, startedAt: now(), updatedAt: now(), error: null };
  activity(project, 'project', 'revision.plan', 'running', `Planning revision: “${text}”`);
  const steps = [
    () => { setStage(project, 'revision.plan', 'running'); activity(project, 'progress', 'revision.plan', 'running', 'Planning targeted changes — keeping the parts you liked'); },
    () => { setStage(project, 'revision.plan', 'succeeded', 'Affected: scene 2'); activity(project, 'progress', 'revision.plan', 'running', 'Rewriting scene 2 with a funnier ending'); },
    () => { setStage(project, 'scenes.construct', 'running'); activity(project, 'progress', 'scenes.construct', 'running', 'Rebuilding staging, graphics and sound cues'); },
    () => {
      const rev = (project.versions.length || 0);
      const ep = episodeFor(project.title, rev);
      project.episode = ep; project.episodeId = ep.id; project.episodeRevision = 'rev-' + (rev + 1);
      project.creative.screenplay.scenes = SCENES.map((s, i) => ({ ...s, name: i === 1 ? 'Lunar HOA Office (Funnier Cut)' : s.name }));
      project.storyboard.updatedAt = now();
      const idx = project.versions.length;
      mock.versionEpisodes.get(project.id)[idx] = structuredClone(ep);
      const label = 'Revision: ' + (text.length > 42 ? text.slice(0, 40) + '…' : text);
      project.versions.push({ id: 'v-' + (idx + 1), label, at: now(), reason: 'revision' });
      project.versionIndex = idx;
      setStage(project, 'scenes.construct', 'succeeded', 'Scene 2 rebuilt'); setStage(project, 'save.episode', 'succeeded', `Saved ${ep.id} to the network`);
      project.status = 'completed';
      project.job = { ...project.job, status: 'completed', stage: 'present', updatedAt: now() };
      project.usage.calls += 2;
      activity(project, 'stage', 'save.episode', 'running', 'Saving revised episode to the network');
      addMessage(project, 'assistant', `Revised the episode: “${text}”. Updated scene 2 (“${SCENES[1].name} (Funnier Cut)”) and preserved scene 1. Use Undo if you prefer the previous cut.`, { model: project.provider.kind === 'mock' ? 'mock' : project.provider.model });
      activity(project, 'project', 'present', 'completed', `Revision saved as version ${project.versions.length}: “${label}”`);
    },
  ];
  const run = { kind: 'revise', step: 0, steps, text };
  startRun(project, run);
}
function resumePending(project) {
  const run = mock.runs.get(project.id);
  if (!run) { project.status = 'failed'; project.lastError = { message: 'Nothing to resume in the stub.' }; return false; }
  if (project.status === 'awaiting_checkpoint') {
    const pending = Object.entries(project.checkpoints.state).find(([, v]) => v === 'pending' || v === 'changes');
    if (pending) project.checkpoints.state[pending[0]] = 'approved';
    run.conceptResolved = true;
    activity(project, 'checkpoint', 'concept', 'approved', 'Checkpoint concept approved — continuing production');
  }
  project.status = 'running'; project.lastError = null;
  if (project.job) { project.job.status = 'running'; project.job.updatedAt = now(); project.job.error = null; }
  activity(project, 'project', project.job?.stage || 'present', 'running', 'Resuming from the last completed step');
  if (run.step >= run.steps.length) { finishProduction(project, run.text || project.brief.raw); return true; }
  startRun(project, run);
  return true;
}
function runRender(project, render) {
  let tickN = 0;
  const timer = setInterval(() => {
    try {
      tickN++;
      if (render.status === 'queued') { render.status = 'running'; render.progress = 35; }
      else if (tickN < 4) { render.status = 'running'; render.progress = tickN === 2 ? 60 : 85; }
      else {
        render.status = 'done'; render.progress = 100; render.finishedAt = now();
        render.manifest = { duration: 12.5, audio: 'aac stereo', sha256: 'a1b2c3d4e5f60718293a4b5c6d7e8f90', verified: true, width: render.options.preset === 'vertical' ? 720 : 1280, height: render.options.preset === 'vertical' ? 1280 : 720 };
        clearInterval(timer);
      }
      project.updatedAt = now();
    } catch (err) { console.error('render tick failed', err); clearInterval(timer); }
  }, 110);
  if (typeof timer.unref === 'function') timer.unref();
}

/* =====================================================================
 * Tiny stub HTTP server: static files from the worktree + mocked API
 * ===================================================================== */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.srt': 'application/x-subrip; charset=utf-8' };
const sendJson = (res, status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); };
const readBody = req => new Promise((resolveBody, reject) => { let raw = ''; req.on('data', c => { raw += c; if (raw.length > 1e6) req.destroy(); }); req.on('end', () => { try { resolveBody(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); } }); req.on('error', reject); });

async function serveStatic(res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/') rel = '/index.html';
  let file;
  if (rel.startsWith('/core/')) file = join(root, 'public', rel);
  else if (rel.startsWith('/lib/')) file = join(root, rel);
  else file = join(root, 'public', rel);
  const normalized = normalize(file);
  if (!normalized.startsWith(normalize(root) + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  try {
    const data = await readFile(normalized);
    res.writeHead(200, { 'Content-Type': MIME[extname(normalized).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); }
}

async function handleApi(req, res, p, url) {
  const method = req.method || 'GET';
  if (p === '/api/health') return sendJson(res, 200, { ok: true, keyConfigured: catalog().models.some(m => m.configured), models: catalog().models.length });
  if (p === '/api/models' && method === 'GET') { const c = catalog(); return sendJson(res, 200, { models: c.models, providers: c.providers, default: c.default }); }
  if (p === '/api/settings') {
    if (method === 'GET') return sendJson(res, 200, publicSettings());
    if (method === 'PUT') {
      const b = await readBody(req);
      if (typeof b.model === 'string' && b.model.trim()) settings.model = b.model.trim();
      if (b.providerKeys && typeof b.providerKeys === 'object') for (const [k, v] of Object.entries(b.providerKeys)) { if (typeof v === 'string' && v.trim()) settings.providerKeys[k] = v.trim(); }
      if (b.providerBaseUrls && typeof b.providerBaseUrls === 'object') for (const [k, v] of Object.entries(b.providerBaseUrls)) { if (typeof v === 'string' && v.trim()) settings.providerBaseUrls[k] = v.trim(); }
      if (Array.isArray(b.customEndpoints)) settings.customEndpoints = b.customEndpoints.map((ep, i) => ({ id: ep.id || `ep_${i}_${Math.random().toString(36).slice(2, 8)}`, name: ep.name || 'Custom endpoint', baseUrl: String(ep.baseUrl || '').replace(/\/+$/, ''), models: Array.isArray(ep.models) ? ep.models : String(ep.models || '').split(',').map(s => s.trim()).filter(Boolean), apiKey: typeof ep.apiKey === 'string' && !ep.apiKey.startsWith('...') ? ep.apiKey : '' }));
      return sendJson(res, 200, publicSettings());
    }
  }
  if (p === '/api/tv/jobs' && method === 'GET') return sendJson(res, 200, {jobs:[]});
  if (p === '/api/tv' && method === 'GET') {
    return sendJson(res, 200, { revision: 1, episodes: [], stations: [{ id: 'ch1', name: 'Harbor One', number: '01', logo: 'H1', accent: '#36dbc4', enabled: true, start: now(), playlist: [] }, { id: 'ch2', name: 'Punchline', number: '02', logo: 'HA', accent: '#ff86b9', enabled: true, start: now(), playlist: [] }] });
  }
  if (p === '/api/creative/status') { const c = catalog(); return sendJson(res, 200, { ok: true, version: 1, voice: 'disabled', provider: { configured: c.models.some(m => m.configured), selected: c.selected, kind: 'model', model: c.selected }, projects: mock.projects.size }); }
  if (p === '/api/creative/providers' && method === 'GET') return sendJson(res, 200, catalog());
  if (p === '/api/creative/projects' && method === 'GET') {
    const projects = [...mock.projects.values()].sort((a, b) => b.updatedAt - a.updatedAt).map(x => ({ id: x.id, title: x.title, status: x.status, mode: x.mode, updatedAt: x.updatedAt, episodeId: x.episodeId, previewUrl: null }));
    return sendJson(res, 200, { projects });
  }
  if (p === '/api/creative/projects' && method === 'POST') {
    const b = await readBody(req).catch(() => ({}));
    const project = createProjectRecord(b);
    const briefText = typeof b.brief === 'string' ? b.brief : b.brief?.raw || '';
    if (briefText) { addMessage(project, 'user', briefText, {}); project.controlSeq++; startProduction(project, briefText); }
    return sendJson(res, 201, project);
  }
  let m = p.match(/^\/api\/creative\/projects\/([^/]+)(\/.*)?$/);
  if (!m) return sendJson(res, 404, { error: 'Unknown API route', code: 'not_found' });
  const project = mock.projects.get(decodeURIComponent(m[1]));
  const sub = m[2] || '';
  if (!project) return sendJson(res, 404, { error: 'Project not found', code: 'not_found' });

  if (sub === '' && method === 'GET') {
    const since = url.searchParams.get('sinceActivity');
    if (since !== null) {
      const n = Number(since) || 0;
      return sendJson(res, 200, { project, activity: project.activity.filter(e => e.seq > n) });
    }
    return sendJson(res, 200, project);
  }
  if (sub === '' && method === 'PATCH') {
    const b = await readBody(req);
    if (typeof b.mode === 'string' && ['quick', 'collaborative', 'full_control'].includes(b.mode)) {
      project.mode = b.mode;
      if (b.mode !== 'quick') project.checkpoints.enabled = ['concept', 'characters', 'screenplay', 'storyboard'];
      if (b.mode === 'quick' && project.status === 'awaiting_checkpoint') resumePending(project);
    }
    if (typeof b.title === 'string' && b.title.trim()) project.title = b.title.trim();
    if (b.provider && typeof b.provider === 'object') {
      if (b.provider.kind === 'model') {
        const c = catalog(); const model = c.models.find(x => x.id === b.provider.model);
        if (!model || !model.configured) return sendJson(res, 422, { error: 'That model is not configured. Add a key first.', code: 'provider_not_configured' });
      }
      project.provider = normalizeProvider(b.provider, project.provider.model);
    }
    if (b.checkpoints && typeof b.checkpoints === 'object') project.checkpoints = { ...project.checkpoints, ...b.checkpoints };
    project.updatedAt = now();
    return sendJson(res, 200, project);
  }
  if (sub === '' && method === 'DELETE') {
    stopRun(project); mock.projects.delete(project.id);
    res.writeHead(204); res.end(); return;
  }
  if (sub === '/messages' && method === 'POST') {
    const b = await readBody(req);
    const text = String(b.text || '').trim();
    if (!text) return sendJson(res, 400, { error: 'Message text is required' });
    const userMsg = addMessage(project, 'user', text, { selection: b.selection || {} });
    project.controlSeq++;
    if (!['running', 'queued', 'awaiting_checkpoint', 'awaiting_input'].includes(project.status)) {
      if (project.status === 'completed' && project.episode) startRevision(project, text);
      else startProduction(project, text);
    } else {
      activity(project, 'project', project.job?.stage || 'concept', 'running', `Incorporated instruction: “${text}”`);
    }
    return sendJson(res, 202, { project, job: project.job, message: userMsg, turnId: 'turn-' + project.controlSeq });
  }
  if (sub === '/cancel' && method === 'POST') {
    stopRun(project);
    const wasActive = ['running', 'queued', 'awaiting_checkpoint', 'awaiting_input'].includes(project.status);
    project.status = 'cancelled';
    if (project.job) { project.job.status = 'cancelled'; project.job.updatedAt = now(); }
    for (const s of project.stages) if (s.status === 'running') { s.status = 'cancelled'; s.finishedAt = now(); }
    if (wasActive) activity(project, 'project', project.job?.stage || 'concept', 'cancelled', 'Production stopped by you. Completed work is kept.');
    return sendJson(res, 200, project);
  }
  if ((sub === '/resume' || sub === '/retry') && method === 'POST') {
    if (!['cancelled', 'failed', 'interrupted', 'awaiting_checkpoint'].includes(project.status)) return sendJson(res, 409, { error: 'Nothing to resume' });
    if (project.status === 'interrupted') {
      project.status = 'running'; if (project.job) project.job.status = 'running';
      activity(project, 'project', project.job?.stage || 'present', 'running', 'Recovered after restart — continuing');
      return sendJson(res, 202, project);
    }
    if (!resumePending(project)) return sendJson(res, 409, { error: 'The stub has no paused job' });
    return sendJson(res, 202, project);
  }
  if (sub === '/checkpoint' && method === 'POST') {
    const b = await readBody(req);
    const id = b.id, action = b.action;
    if (project.status !== 'awaiting_checkpoint') return sendJson(res, 409, { error: 'No checkpoint is awaiting a decision' });
    if (!project.checkpoints.state[id]) return sendJson(res, 409, { error: 'Checkpoint is not pending' });
    if (!['approve', 'change', 'skip'].includes(action)) return sendJson(res, 400, { error: 'Unknown checkpoint action' });
    if (action === 'change') {
      project.checkpoints.state[id] = 'changes';
      activity(project, 'checkpoint', id, 'changes', `Changes requested for ${id}: ${b.feedback || '(no detail)'}`);
      addMessage(project, 'assistant', `Got it — I will revise the concept: ${b.feedback || 'make it sharper'}. Approve when you are ready to continue.`, { model: project.provider.kind === 'mock' ? 'mock' : project.provider.model });
      return sendJson(res, 200, project);
    }
    project.checkpoints.state[id] = action === 'skip' ? 'skipped' : 'approved';
    activity(project, 'checkpoint', id, project.checkpoints.state[id], `Checkpoint ${id} ${project.checkpoints.state[id]} — continuing`);
    resumePending(project);
    return sendJson(res, 200, project);
  }
  if (sub === '/undo' && method === 'POST') {
    if (project.versionIndex <= 0) return sendJson(res, 409, { error: 'Already at the oldest version' });
    project.versionIndex--; applyVersion(project);
    return sendJson(res, 200, { project, restored: project.versions[project.versionIndex], message: `Restored “${project.versions[project.versionIndex].label}”.` });
  }
  if (sub === '/redo' && method === 'POST') {
    if (project.versionIndex >= project.versions.length - 1) return sendJson(res, 409, { error: 'Already at the newest version' });
    project.versionIndex++; applyVersion(project);
    return sendJson(res, 200, { project, restored: project.versions[project.versionIndex], message: `Re-applied “${project.versions[project.versionIndex].label}”.` });
  }
  if (sub === '/versions' && method === 'POST') {
    const b = await readBody(req).catch(() => ({}));
    if (!project.episode) return sendJson(res, 422, { error: 'No episode to snapshot yet' });
    const label = String(b.label || '').trim() || `Version ${project.versions.length + 1}`;
    const idx = project.versions.length;
    project.versions = project.versions.slice(0, idx);
    project.versions.push({ id: 'v-' + (idx + 1), label, at: now(), reason: 'manual' });
    project.versionIndex = idx;
    const store = mock.versionEpisodes.get(project.id) || {};
    store[idx] = structuredClone(project.episode); mock.versionEpisodes.set(project.id, store);
    project.updatedAt = now();
    return sendJson(res, 200, project);
  }
  if (sub === '/duplicate' && method === 'POST') {
    const b = await readBody(req).catch(() => ({}));
    const copy = createProjectRecord({ mode: project.mode, provider: copyProvider(project.provider), title: project.title + (b.variation ? ' — Variation' : ' (copy)') });
    copy.creative = structuredClone(project.creative); copy.episode = project.episode ? structuredClone(project.episode) : null; copy.episodeId = project.episodeId; copy.storyboard = structuredClone(project.storyboard);
    copy.messages = project.messages.map(x => ({ ...x })); copy.versions = project.versions.map(v => ({ ...v })); copy.versionIndex = project.versionIndex;
    mock.versionEpisodes.set(copy.id, structuredClone(mock.versionEpisodes.get(project.id) || {}));
    if (b.variation) { addMessage(copy, 'user', `Create a new variation of “${project.title}” with the same cast.`, {}); startProduction(copy, `variation of ${project.title}`); copy.brief.raw = `Variation of ${project.title}`; }
    else copy.status = 'completed';
    return sendJson(res, 201, copy);
  }
  if (sub === '/render' && method === 'POST') {
    const b = await readBody(req).catch(() => ({}));
    if (!project.episode) return sendJson(res, 422, { error: 'Produce an episode before rendering' });
    const kind = ['preview', 'final', 'export'].includes(b.kind) ? b.kind : 'export';
    const render = { id: 'rr-' + (++mock.renders), rendererJobId: 'rj-' + mock.renders, kind, status: 'queued', progress: 0, options: { preset: b.preset || (kind === 'preview' ? '720p' : '720p'), fps: Number(b.fps) || (kind === 'preview' ? 12 : 12) }, manifest: null, url: null, createdAt: now(), finishedAt: null };
    project.renders.push(render); project.preview = { renderId: render.id, status: 'queued', url: null };
    activity(project, 'render', 'render.preview', 'running', `Queued ${kind === 'preview' ? 'preview clip' : 'MP4 export'} (${render.options.preset}, ${render.options.fps} fps)`);
    runRender(project, render);
    return sendJson(res, 202, { project, render });
  }
  m = sub.match(/^\/media\/([^/]+)$/);
  if (m && method === 'GET') {
    const render = project.renders.find(r => r.id === decodeURIComponent(m[1]));
    if (!render || render.status !== 'done') return sendJson(res, 404, { error: 'Render is not ready' });
    res.writeHead(200, { 'Content-Type': 'video/mp4', 'Content-Length': '32', 'Cache-Control': 'no-store' });
    res.end(Buffer.alloc(32, 0)); return;
  }
  m = sub.match(/^\/frame\.png$/);
  if (m && method === 'GET') { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); res.end(PNG_1x1); return; }
  if (sub === '/captions.srt' && method === 'GET') { res.writeHead(200, { 'Content-Type': 'application/x-subrip; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('1\n00:00:00,000 --> 00:00:03,000\nMission control, we have landed.\n'); return; }
  if (sub === '/storyboard.png' && method === 'GET') { res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }); res.end(PNG_1x1); return; }
  if (sub === '/package' && method === 'GET') return sendJson(res, 200, { version: 1, project: { id: project.id, title: project.title, mode: project.mode }, episode: project.episode, exportedAt: now() });
  if (sub === '/schedule' && method === 'POST') { const b = await readBody(req).catch(() => ({})); activity(project, 'project', 'schedule', 'succeeded', `Added to station ${b.stationId || 'unknown'} schedule`); return sendJson(res, 200, { project, saved: { stationId: b.stationId || null, action: b.action || 'add' } }); }
  return sendJson(res, 404, { error: 'Unknown project route', code: 'not_found' });
}
function copyProvider(p) { return p.kind === 'mock' ? { kind: 'mock' } : { kind: 'model', model: p.model }; }
function applyVersion(project) {
  const store = mock.versionEpisodes.get(project.id) || {};
  const ep = store[project.versionIndex];
  if (ep) { project.episode = structuredClone(ep); project.episodeId = ep.id; project.episodeRevision = 'rev-' + (project.versionIndex + 1); }
  project.updatedAt = now();
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url.pathname, url);
    return await serveStatic(res, url.pathname);
  } catch (err) {
    console.error('stub error', err);
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Stub server error: ' + (err?.message || err) }));
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
console.log('Stub server', base);

/* =====================================================================
 * Browser test
 * ===================================================================== */
let browser;
let exitCode = 0;
const issues = [];
const screenshots = [];
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || (existsSync(DEFAULT_CHROMIUM) ? DEFAULT_CHROMIUM : undefined), args: ['--disable-dev-shm-usage', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(15000);
  const issue = message => { issues.push(message); console.error('ISSUE:', message); };
  page.on('pageerror', err => issue('pageerror: ' + (err.stack || err.message)));
  page.on('console', msg => { if (msg.type() === 'error') issue('console: ' + msg.text()); });
  page.on('response', r => { if (r.status() >= 400) issue(`${r.status()} ${r.url()}`); });
  page.on('dialog', d => { issue('unexpected dialog: ' + d.message()); d.dismiss().catch(() => {}); });
  await page.route('**/*', route => { const req = route.request(); if (new URL(req.url()).origin === base) return route.continue(); issue(`Blocked external ${req.method()} ${req.url()}`); return route.abort(); });

  const $ = sel => page.locator(sel);
  const text = async sel => (await $(sel).innerText()).trim();
  const shot = async name => { await page.evaluate(() => { const t = document.getElementById('toast'); if (t) { t.classList.remove('show'); t.style.visibility = 'hidden'; } }).catch(() => {}); await delay(80); const file = join(outDir, name + '.png'); await page.screenshot({ path: file }); screenshots.push('cache/create-ui/' + name + '.png'); console.log('  📸 cache/create-ui/' + name + '.png'); await page.evaluate(() => { const t = document.getElementById('toast'); if (t) t.style.visibility = ''; }).catch(() => {}); };
  const waitStatus = (pattern, timeout = 15000) => { const re = pattern instanceof RegExp ? pattern : new RegExp(pattern); return page.waitForFunction(p => new RegExp(p).test(document.getElementById('projectStatus')?.textContent || ''), re.source, { timeout }); };
  const waitText = async (sel, pattern, timeout = 15000) => { await page.waitForFunction(([s, p]) => new RegExp(p).test(document.querySelector(s)?.textContent || ''), [sel, pattern.source], { timeout }).catch(async () => { throw new Error(`${sel} did not match ${pattern}; got: ${(await $(sel).innerText().catch(() => '')).slice(0, 200)}`); }); };
  const noOverflow = async (label, size) => {
    await page.setViewportSize(size);
    await delay(180);
    const info = await page.evaluate(() => {
      const vw = window.innerWidth; const offenders = [];
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.visibility === 'hidden' || style.display === 'none' || el.closest('dialog:not([open])')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        let p = el.parentElement, clipped = false;
        while (p && p !== document.body) { const ps = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(ps.overflowX)) { clipped = true; break; } p = p.parentElement; }
        if (clipped) continue;
        if (rect.right > vw + 1 || rect.left < -1) offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.split(' ')[0] : ''} right=${Math.round(rect.right)}`);
      }
      return { scrollWidth: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 8) };
    });
    assert(info.scrollWidth <= info.vw, `${label} at ${size.width}px: scrollWidth ${info.scrollWidth} > ${info.vw}; offenders: ${info.offenders.join(', ')}`);
    assert.deepEqual(info.offenders, [], `${label} at ${size.width}px overflows horizontally: ${info.offenders.join(', ')}`);
  };

  // ---------- 1. Empty state, title, setup banner, example chips ----------
  console.log('1. Empty workspace + setup banner');
  await page.goto(base + '/create.html');
  await $('#previewTitle').waitFor();
  assert.equal(await text('#stagePanel h1'), 'No episode yet');
  assert.equal(await $('.brandText strong').innerText(), 'Create with Director');
  await $('#setupBanner').waitFor({ state: 'visible' });
  assert.match(await text('#setupBannerText'), /No AI model is configured yet/i);
  assert.equal(await $('#bannerMockBtn').isVisible(), true);
  assert.equal((await $('#exampleChips .exampleChip').count()) >= 4, true);
  const chipTexts = await $('#exampleChips .exampleChip').allInnerTexts();
  assert(chipTexts.some(t => /astronauts/i.test(t)) && chipTexts.some(t => /library/i.test(t)) && chipTexts.some(t => /turtle|pizza/i.test(t)) && chipTexts.some(t => /surprise/i.test(t)), 'expected example prompts present');
  assert.equal(await $('#projectPick').inputValue(), '');
  await noOverflow('empty state', { width: 1366, height: 768 });
  check('empty state, title, setup banner, example chips');

  // ---------- 2. Setup banner -> explicit mock writer ----------
  console.log('2. Try with built-in demo writer (mock)');
  await $('#bannerMockBtn').click();
  await waitText('#modelSummary', /mock/i);
  assert.equal(await $('#setupBanner').evaluate(el => el.classList.contains('mock')), true);
  assert.equal(await $('#mockBadge').isVisible(), true);
  check('banner switches to clearly-labelled mock writer');

  // ---------- 3. Example prompt -> production progress -> episode ----------
  console.log('3. Example prompt -> progress stages -> project');
  await page.locator('#exampleChips .exampleChip', { hasText: 'astronauts' }).click();
  // Progress stages must be visible while running (not a permanent spinner).
  await page.waitForSelector('#stageList .stageRow[data-status=running]', { timeout: 8000 });
  const stageTexts = await $('#stageList .stageRow').allInnerTexts();
  assert(stageTexts.length >= 4, 'stage list populated while running');
  await waitText('#latestMessage', /premise|brief|writing|cast|character|staging|storyboard|quality|Saving|ready/i, 8000);
  assert.equal(await $('#stopBtn').isVisible(), true);
  await $('.msg.user').first().waitFor();
  assert.match(await $('.msg.user').first().innerText(), /astronauts/i);
  await shot('01-running-1366');
  await waitStatus('Completed');
  await waitText('#previewTitle', /Moon for Sale/);
  assert.equal(await $('#stopBtn').isVisible(), false);
  assert.equal(await $('#errorBox').isVisible(), false);
  assert(await $('.msg.assistant').count() >= 1, 'assistant message present');
  assert.equal(await $('#setupBanner').evaluate(el => el.classList.contains('mock')), true, 'mock banner stays labelled');
  check('first production ran with stages, progress and completion');

  // ---------- 4. Preview canvas, storyboard, cast, timeline, context chips ----------
  console.log('4. Preview canvas + storyboard + characters + timeline + context');
  const canvasInfo = await page.evaluate(() => {
    const c = document.getElementById('previewCanvas');
    const ctx = c.getContext('2d');
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 997) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
    return { hidden: c.hidden, w: c.width, h: c.height, colors: seen.size, videoHidden: document.getElementById('renderVideo').hidden };
  });
  assert.equal(canvasInfo.hidden, false, 'canvas visible');
  assert.equal(canvasInfo.videoHidden, true, 'video hidden before export');
  assert(canvasInfo.colors > 8, `canvas drawn by tv-frame (distinct sampled colors: ${canvasInfo.colors})`);
  assert.equal(await $('#frameFallback').isVisible(), false, 'canvas path did not fall back');
  assert.equal(await $('#previewTitle').innerText(), 'Moon for Sale');
  assert.match(await text('#previewSub'), /2 scenes/);
  assert.equal(await $('#playBtn').isEnabled(), true);
  assert.equal(await $('#scrub').isEnabled(), true);
  assert.equal(await $('#soundBtn').getAttribute('aria-pressed'), 'false');
  assert.equal(await $('#soundBtn').innerText(), 'Sound off');
  // Play / pause and time.
  await $('#playBtn').click();
  await delay(1350);
  const t1 = await text('#timeLabel');
  const scrubMid = Number(await $('#scrub').inputValue());
  await $('#playBtn').click();
  assert.notEqual(t1.split('/')[0].trim(), '0:00', 'preview time advanced while playing');
  assert(scrubMid > 0.5, `preview clock advanced (t=${scrubMid})`);
  await delay(200);
  const scrubPaused = Number(await $('#scrub').inputValue());
  await delay(300);
  assert.equal(Number(await $('#scrub').inputValue()), scrubPaused, 'preview stops when paused');
  assert.equal(await $('#playBtn').getAttribute('aria-label'), 'Play preview');
  // Sound is off by default; toggling it only loads the cue player after a user gesture.
  await $('#soundBtn').click();
  await page.waitForFunction(() => document.getElementById('soundBtn').getAttribute('aria-pressed') === 'true' && document.getElementById('soundBtn').textContent === 'Sound on', null, { timeout: 6000 });
  await $('#soundBtn').click();
  await page.waitForFunction(() => document.getElementById('soundBtn').getAttribute('aria-pressed') === 'false' && document.getElementById('soundBtn').textContent === 'Sound off', null, { timeout: 6000 });
  // Scrub to 4s and check the timeline playhead moved.
  await $('#scrub').evaluate(el => { el.value = '4'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.match(await text('#timeLabel'), /^0:04/);
  const playheadLeft = await $('#timelinePlayhead').evaluate(el => parseFloat(el.style.left));
  assert(playheadLeft > 5 && playheadLeft < 95, `timeline playhead moved (${playheadLeft}%)`);
  // Storyboard cards, thumbnails and scene selection + context chip.
  assert.equal(await $('#storyboardStrip .sceneCard').count(), 2);
  assert.equal(await $('#storyboardEmpty').isVisible(), false);
  await page.waitForFunction(() => [...document.querySelectorAll('#storyboardStrip .sceneThumb img')].length >= 1);
  const thumbSrc = await page.locator('#storyboardStrip .sceneThumb img').first().getAttribute('src');
  assert.match(thumbSrc, /\/api\/creative\/projects\/[^/]+\/frame\.png\?/);
  await page.locator('#storyboardStrip .sceneCard').nth(1).click();
  await waitText('#contextChips', /Scene 2/);
  assert.match(await text('#sceneDetail'), /Lunar HOA Office/);
  assert.match(await text('#sceneDetail'), /Marge from the HOA/);
  // Character cards + attach.
  assert.equal(await $('#castGrid .castCard').count(), 3);
  const castText = await $('#castGrid').innerText();
  assert.match(castText, /Captain Nova/); assert.match(castText, /Pilot/i); assert.match(castText, /Rig: presenter-a/);
  assert.match(castText, /Marge from the HOA/);
  await page.locator('#castGrid .castCard', { hasText: 'Rex Rover' }).click();
  await waitText('#contextChips', /Rex Rover/);
  assert.equal(await page.locator('#contextChips .contextChip').count(), 2);
  // Asset card attach.
  assert((await $('#assetGrid .assetCard').count()) >= 1, 'asset cards rendered');
  await page.locator('#assetGrid .assetCard').first().click();
  assert.equal(await page.locator('#contextChips .contextChip').count(), 3);
  // Remove one chip.
  await page.locator('#contextChips .contextChip', { hasText: 'Rex Rover' }).locator('.remove').click();
  assert.equal(await page.locator('#contextChips .contextChip').count(), 2);
  // Timeline navigation.
  await page.locator('#timelineTrack .tlScene').first().click();
  assert.match(await text('#sceneDetail'), /Sea of Tranquility/);
  assert(Number(await $('#scrub').inputValue()) < 0.1, 'timeline click jumped the preview to the start of scene 1');
  // Usage + advanced hidden by default.
  assert.match(await text('#usageLine'), /mock/i);
  assert.equal(await $('#advancedPanel').evaluate(el => el.open), false);
  check('client canvas preview, playback, scrub, storyboard, cast, timeline, context chips');

  // ---------- 5. Revision via chat + progress + version history ----------
  console.log('5. Revision -> updated episode -> versions/undo/redo');
  await $('#composerInput').fill('Make the ending funnier');
  await $('#composerInput').press('Enter');
  await page.waitForFunction(() => document.querySelectorAll('.msg.user').length === 2, null, { timeout: 8000 });
  await page.waitForFunction(() => document.querySelectorAll('#contextChips .contextChip').length === 0, null, { timeout: 8000 });
  await waitText('#latestMessage', /Planning revision|Rewrite|Rebuild/i, 8000).catch(() => {});
  await waitStatus('Completed');
  await page.locator('#storyboardStrip .sceneCard').nth(1).click();
  await waitText('#sceneDetail', /Funnier Cut/);
  const subAfter = await text('#previewSub');
  assert.match(subAfter, /rev/);
  assert.match(await $('#messages').innerText(), /Revised the episode/i);
  assert.equal(await $('#versionList li').count(), 2);
  assert.match(await text('#versionList'), /Revision: Make the ending funnier/);
  // Save named version.
  await $('#versionLabel').fill("Director's cut");
  await $('#saveVersionBtn2').click();
  await page.waitForFunction(() => document.querySelectorAll('#versionList li').length === 3 && /Director's cut/.test(document.getElementById('versionList')?.textContent || ''), null, { timeout: 8000 });
  assert.equal(await $('#versionLabel').inputValue(), '');
  assert.match(await text('#versionSummary'), /3 of 3/);
  // Undo -> current becomes the revision (same episode content, version 2).
  await $('#undoBtn').click();
  await page.waitForFunction(() => /Revision:/.test(document.querySelector('#versionList li.current')?.textContent || ''), null, { timeout: 8000 });
  assert.match(await text('#sceneDetail'), /Funnier Cut/);
  // Undo again -> back to the original draft.
  await $('#undoBtn').click();
  await page.waitForFunction(() => /Original draft/.test(document.querySelector('#versionList li.current')?.textContent || ''), null, { timeout: 8000 });
  assert.doesNotMatch(await text('#sceneDetail'), /Funnier Cut/);
  assert.equal(await $('#redoBtn').isEnabled(), true);
  assert.equal(await $('#undoBtn').isDisabled(), true);
  // Redo -> revision is back.
  await $('#redoBtn').click();
  await page.waitForFunction(() => /Revision:/.test(document.querySelector('#versionList li.current')?.textContent || ''), null, { timeout: 8000 });
  // Restore the newest version via the per-row Restore button.
  await page.locator('#versionList li', { hasText: "Director's cut" }).getByRole('button', { name: /Restore/i }).click();
  await page.waitForFunction(() => /Director's cut/.test(document.querySelector('#versionList li.current')?.textContent || ''), null, { timeout: 8000 });
  await waitText('#sceneDetail', /Funnier Cut/);
  check('revision, saved version, undo/redo and restore');

  // ---------- 6. Export panel: preview render + MP4 render + links + schedule ----------
  console.log('6. Export panel, renders, media links, schedule');
  assert.match(await $('#captionsLink').getAttribute('href'), /\/captions\.srt$/);
  assert.match(await $('#packageLink').getAttribute('href'), /\/package$/);
  assert.match(await $('#advancedEditorLink').getAttribute('href'), /^\/produce\.html\?episodeId=ep-/);
  await $('#exportPreset').selectOption('1080p');
  await $('#exportFps').selectOption('24');
  await $('#renderFinalBtn').click();
  await page.waitForSelector('#renderList .renderItem', { timeout: 8000 });
  await waitText('#exportSummary', /MP4 ready|Rendering|Queued|export/i, 8000);
  await page.waitForSelector('#renderList .renderItem[data-status=done]', { timeout: 10000 });
  const finalItem = page.locator('#renderList .renderItem[data-status=done]').first();
  assert.match(await finalItem.innerText(), /MP4 Export/i);
  assert.match(await finalItem.innerText(), /1080p · 24 fps/);
  const dl = finalItem.locator('a', { hasText: /Download MP4/ });
  const mediaHref = await dl.getAttribute('href');
  assert.match(mediaHref, /\/api\/creative\/projects\/[^/]+\/media\/rr-\d+$/);
  assert.match(await finalItem.innerText(), /sha256 a1b2c3d4e5f6/);
  assert.match(await finalItem.innerText(), /audio aac stereo/);
  assert.match(await finalItem.innerText(), /duration 12\.5s/);
  // The media endpoint really serves the render.
  const mediaRes = await page.request.get(base + mediaHref);
  assert.equal(mediaRes.status(), 200);
  assert.match(mediaRes.headers()['content-type'] || '', /video\/mp4/);
  // Preview clip render as well.
  await $('#renderPreviewBtn').click();
  await page.waitForFunction(() => document.querySelectorAll('#renderList .renderItem[data-status=done]').length >= 2, null, { timeout: 10000 });
  assert.match(await text('#renderList'), /Preview Clip/i);
  assert.match(await text('#renderList'), /Download preview \(MP4\)/);
  // Schedule (stations came from /api/tv).
  assert.equal(await $('#scheduleRow').isVisible(), true);
  await $('#scheduleStation').selectOption('ch1');
  await $('#scheduleAddBtn').click();
  await page.waitForFunction(() => /Added to Harbor One rotation\. Use Publish to schedule a specific time\./.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 6000 });
  check('export panel, preview + MP4 renders, verification summary, media link, downloads, schedule');

  // ---------- 7. Reload persistence ----------
  console.log('7. Reload persistence');
  await page.reload();
  await page.waitForSelector('#previewCanvas', { state: 'attached' });
  await waitStatus('Completed');
  await waitText('#previewTitle', /Moon for Sale/);
  assert.equal(await $('#projectPick').inputValue(), 'cp-0001');
  assert.equal(await $('#storyboardStrip .sceneCard').count(), 2);
  assert.equal(await $('#castGrid .castCard').count(), 3);
  assert.equal(await $('#versionList li').count(), 3);
  assert.match(await text('#renderList'), /MP4 Export/i);
  assert.match(await text('#renderList'), /Download MP4/);
  assert.equal(await $('#setupBanner').evaluate(el => el.classList.contains('mock')), true, 'mock labelling survives reload');
  assert.equal(await $('#messages').locator('.msg.user').count(), 2);
  await page.waitForFunction(() => { const c = document.getElementById('previewCanvas'); if (c.hidden) return false; const d = c.getContext('2d').getImageData(640, 360, 1, 1).data; return d[3] === 255; });
  check('project, episode, versions, renders and mock labelling persist across reload');

  // ---------- 8. Mode switch + checkpoint controls + cancel/resume ----------
  console.log('8. Mode switch, checkpoints, stop/resume');
  if (await $('#compactMode').isVisible()) await $('#compactMode').selectOption('collaborative');
  else await page.locator('#mode-collaborative').click();
  await page.waitForFunction(() => document.getElementById('mode-collaborative').getAttribute('aria-checked') === 'true');
  assert.match(await text('#modeHelp'), /checkpoint/i);
  await page.waitForFunction(() => /Mode switched to Collaborative/.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 6000 });
  // New project inherits Collaborative and pauses at the concept checkpoint.
  await $('#newProjectBtn').click();
  await page.waitForFunction(() => /cp-0002/.test(document.getElementById('projectPick')?.value || ''), null, { timeout: 8000 });
  await waitStatus('Idle');
  assert.equal(await $('#previewTitle').innerText(), 'No episode yet');
  await page.locator('#exampleChips .exampleChip', { hasText: 'Surprise me' }).click();
  await $('#checkpointBox').waitFor({ state: 'visible', timeout: 10000 });
  await waitStatus('Checkpoint');
  assert.match(await text('#checkpointBox'), /Concept/);
  assert.match(await text('#checkpointText'), /premise/i);
  // Request changes keeps the checkpoint open and records feedback.
  await $('#checkpointFeedback').fill('Give the premise a sharper twist');
  await $('#checkpointChange').click();
  await waitText('#messages', /sharper twist/);
  assert.equal(await $('#checkpointBox').isVisible(), true);
  // Cancel keeps the checkpoint pending; Resume brings it back.
  mock.holdForStop = true;
  try {
    await $('#checkpointApprove').click();
    await $('#checkpointBox').waitFor({state:'hidden',timeout:6000});
    await $('#stopBtn').waitFor({state:'visible',timeout:6000});
    await $('#stopBtn').click();
    await waitStatus('Cancelled');
  } finally { mock.holdForStop = false; }
  await $('#errorBox').waitFor({ state: 'visible', timeout: 6000 });
  assert.equal(await $('#errorBox').getByRole('button', { name: /Resume/i }).isVisible(), true);
  await $('#errorBox').getByRole('button', { name: /Resume/i }).click();
  await waitStatus('Completed');
  await waitText('#previewTitle', /Surprise Me/);
  assert.equal(await $('#checkpointBox').isVisible(), false);
  // Full Control -> new project pauses again; switching to Quick Create auto-continues.
  if (await $('#compactMode').isVisible()) await $('#compactMode').selectOption('full_control');
  else await page.locator('#mode-full_control').click();
  await page.waitForFunction(() => document.getElementById('mode-full_control').getAttribute('aria-checked') === 'true');
  await page.waitForFunction(() => /Mode switched to Full Control/.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 6000 });
  await $('#newProjectBtn').click();
  await page.waitForFunction(() => document.querySelectorAll('#projectPick option').length === 3, null, { timeout: 8000 });
  await waitStatus('Idle');
  await page.locator('#exampleChips .exampleChip', { hasText: 'fridge' }).click();
  await $('#checkpointBox').waitFor({ state: 'visible', timeout: 10000 });
  await waitStatus('Checkpoint');
  // Keyboard mode switch (roving tabindex radiogroup) to Quick Create.
  if (await $('#compactMode').isVisible()) await page.setViewportSize({width:1024,height:768});
  await $('#mode-full_control').focus();
  await page.keyboard.press('ArrowLeft'); // -> collaborative
  await page.waitForFunction(() => document.getElementById('mode-collaborative').getAttribute('aria-checked') === 'true');
  await page.keyboard.press('ArrowLeft'); // -> quick
  await page.waitForFunction(() => document.getElementById('mode-quick').getAttribute('aria-checked') === 'true');
  await waitStatus('Completed', 15000);
  assert.equal(await $('#checkpointBox').isVisible(), false, 'quick mode auto-approved the pending checkpoint');
  if (!await $('#activityFeed').isVisible()) await $('#activityDetails summary').click();
  assert.match(await text('#activityDetails'), /Checkpoint concept approved/i);
  check('mode switching (click + keyboard), checkpoint approve/change, cancel+resume, quick auto-continue');

  // ---------- 9. Setup modal: save API key/model, never echo secret ----------
  console.log('9. Setup modal -> save model configuration');
  assert.equal(await $('#mockBadge').isVisible(), true, 'completed preview identifies the mock writer');
  assert.match(await text('#mockBadge'), /mock/i);
  assert.equal(await $('#setupBanner').isVisible(), false, 'completed project does not duplicate writer configuration');
  await $('#openSetupBtn').click();
  await $('#setupDialog').waitFor({ state: 'visible' });
  assert.match(await text('#setupStatus'), /mock|no ready AI model/i);
  assert.match(await text('#useMockBtn'), /Try with built-in demo writer \(no AI model\)/);
  await $('#setupProvider').selectOption('openai');
  await $('#setupModel').selectOption('openai:gpt-6.3-astra');
  assert.match(await text('#setupModelInfo'), /Needs an API key/);
  assert.match(await text('#setupModelInfo'), /structured output/);
  await shot('03-setup-modal');
  await $('#setupTestBtn').click();
  await page.waitForFunction(() => /not configured|needs/i.test(document.getElementById('setupMessage')?.textContent || ''), null, { timeout: 6000 });
  await $('#setupKey').fill('sk-test-secret-0123456789');
  await $('#setupBaseUrl').fill('https://api.openai.com/v1');
  await $('#setupSaveBtn').click();
  await page.waitForFunction(() => !document.getElementById('setupDialog').open, null, { timeout: 8000 });
  await page.waitForFunction(() => /Using GPT-6\.3 Astra/.test(document.getElementById('toast')?.textContent || ''), null, { timeout: 6000 });
  await waitText('#modelSummary', /GPT-6\.3 Astra/);
  assert.equal(await $('#setupBanner').isVisible(), false, 'banner clears once a real model is ready');
  assert.equal(await $('#mockBadge').isVisible(), false, 'mock badge hidden for the real-model project');
  // Reopen: the key must not be echoed anywhere; status shows configured.
  await $('#openSetupBtn').click();
  await $('#setupDialog').waitFor({ state: 'visible' });
  assert.equal(await $('#setupKey').inputValue(), '');
  const dialogHtml = await $('#setupDialog').evaluate(el => el.innerHTML + '\n' + el.textContent);
  assert.doesNotMatch(dialogHtml, /sk-test-secret/, 'secret never rendered back');
  const bodyText = await page.evaluate(() => document.body.innerText);
  assert.doesNotMatch(bodyText, /sk-test-secret/, 'secret not in page text');
  await $('#setupProvider').selectOption('openai');
  await $('#setupModel').selectOption('openai:gpt-6.3-astra');
  assert.match(await text('#setupModelInfo'), /Configured and ready/);
  assert.match(await text('#setupStatus'), /ready/i);
  // Custom OpenAI-compatible endpoint fields exist and validate.
  await $('#customName').fill('Local gateway');
  await $('#customBaseUrl').fill('not-a-url');
  await $('#customModels').fill('local-model');
  await $('#customSaveBtn').click();
  await waitText('#setupMessage', /must start with http/i);
  await $('#setupClose').click();
  await page.waitForFunction(() => !document.getElementById('setupDialog').open);
  // Usage line now reflects the real model project's recorded provider.
  assert.match(await text('#usageLine'), /GPT-6\.3 Astra|model/i);
  check('setup modal saved model + key via /api/settings, never echoed secret, readiness + custom endpoint validation');

  // ---------- 10. Responsive: 1366 and 1024 no horizontal overflow, mobile stacks ----------
  console.log('10. Responsive checks');
  // Open the rich project (cp-0001) for the layout screenshots/checks.
  await $('#projectPick').selectOption('cp-0001');
  await waitText('#previewTitle', /Moon for Sale/);
  await waitStatus('Completed');
  await $('#debugBtn').click();
  await $('#debugDialog').waitFor({state:'visible'});
  assert.match(await text('#debugList'), /Demo writer: no external model calls/);
  await $('#debugClose').click();
  // Exercise the real report renderer with a synthetic malformed tool call.
  await page.evaluate(async () => {
    const {renderDebug}=await import('/model-debug.mjs');
    const trace={at:Date.now(),scene:2,task:'scene.direction',attempt:1,maxAttempts:2,model:'test',wire:'cc',mode:'tools',maxTokens:32000,status:'invalid JSON',finish:'length',parseError:'Unterminated string',position:5448};
    renderDebug({status:'failed',modelTrace:[trace]});
  });
  const debugText=await $('#debugList').textContent();
  assert.match(debugText,/Unterminated string at character 5448/);
  assert.match(debugText,/Max output 32000 tokens/);
  assert.match(debugText,/Provider reported an output limit/);
  await noOverflow('desktop workspace', { width: 1366, height: 768 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('02-workspace-1366');
  await noOverflow('compact workspace', { width: 1024, height: 768 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await delay(120);
  await shot('04-workspace-1024');
  await noOverflow('mobile workspace', { width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const stacked = await page.evaluate(() => {
    const [stage, chat, side] = ['stagePanel', 'chatPanel', 'sidePanel'].map(id => document.getElementById(id).getBoundingClientRect());
    const canvas = document.querySelector('#stagePanel canvas').getBoundingClientRect();
    return [stage, chat, side].every(rect => rect.width > 300 && rect.height > 0) &&
      stage.bottom <= chat.top + 2 && chat.bottom <= side.top + 2 &&
      canvas.top >= 0 && canvas.bottom <= innerHeight && canvas.width > 300;
  });
  assert.equal(stacked, true, 'completed mobile project shows the canvas in the first viewport, followed by chat and inspector');
  await delay(120);
  await shot('05-mobile-390');
  await noOverflow('desktop again', { width: 1366, height: 768 });
  check('no horizontal overflow at 1366x768, 1024x768 and 390x844; mobile stacks');

  assert.deepEqual(issues, [], 'console/page errors or blocked requests occurred');
  check('no console errors, page errors, failed responses or external requests');
  console.log(`\nAll checks passed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
} catch (err) {
  exitCode = 1;
  console.error('\nACCEPTANCE FAILED:', err?.stack || err);
  try { if (browser) { const pages = browser.contexts().flatMap(c => c.pages()); if (pages[0]) { await pages[0].screenshot({ path: join(outDir, 'failure.png') }).catch(() => {}); screenshots.push('cache/create-ui/failure.png'); } } } catch { /* ignore */ }
} finally {
  const report = {
    ok: exitCode === 0, startedAt: new Date(started).toISOString(), durationMs: Date.now() - started,
    checks: CHECK, issues, screenshots, url: base + '/create.html',
  };
  await writeFile(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log('Report:', 'cache/create-ui/report.json');
  try { if (browser) await browser.close(); } catch { /* ignore */ }
  server.close();
  for (const run of mock.runs.values()) if (run.timer) clearInterval(run.timer);
}
process.exit(exitCode);
