// Create with Director — conversational workspace controller.
// Talks only to the documented HTTP API (/api/creative/*, /api/settings, /api/models, /api/tv).
// Preview is drawn client-side with the shared browser renderer, with a server frame PNG fallback.

import { readLayoutPreference, writeLayoutPreference } from '/unification-context.mjs';

const $ = id => document.getElementById(id);
const enc = encodeURIComponent;
const panes = [
  { name: 'chat', size: 'chatWidth', toggle: 'toggleChatPane', direction: 1 },
  { name: 'side', size: 'sideWidth', toggle: 'toggleSidePane', direction: -1 },
  { name: 'dock', size: 'dockHeight', toggle: 'toggleDockPane', direction: -1 },
];
// Presets change only the workspace, never project, writer or playback state.
const presets = {
  director: {},
  screenwriting: { chatWidth: 456, sideCollapsed: true, dockCollapsed: true },
  animation: { chatCollapsed: true, sideWidth: 328, dockHeight: 264 },
  cinematography: { chatCollapsed: true, sideCollapsed: true, dockHeight: 136 },
  timeline: { chatCollapsed: true, sideCollapsed: true, dockHeight: 356, timelineFirst: true },
  sound: { chatWidth: 280, sideCollapsed: true, dockHeight: 244, timelineFirst: true },
  review: { chatCollapsed: true, sideCollapsed: true, dockCollapsed: true },
};
const layoutPrefs = {};
let focused = false;
function layoutStorage() {
  try { return window.localStorage; } catch { return null; }
}
function loadLayout(saved = readLayoutPreference(layoutStorage(), {})) {
  layoutPrefs.timelineFirst = saved.timelineFirst === true;
  for (const { name, size } of panes) {
    const range = $(size);
    range.value = Number.isFinite(saved[size]) ? saved[size] : range.defaultValue;
    layoutPrefs[size] = range.valueAsNumber;
    layoutPrefs[name + 'Collapsed'] = saved[name + 'Collapsed'] === true;
  }
}
function applyLayout(save = false) {
  const ws = document.querySelector('.workspace');
  const preset = Object.keys(presets).find(id => {
    const config = presets[id];
    return Boolean(config.timelineFirst) === layoutPrefs.timelineFirst && panes.every(({ name, size }) =>
      (config[size] ?? Number($(size).defaultValue)) === layoutPrefs[size] &&
      Boolean(config[name + 'Collapsed']) === layoutPrefs[name + 'Collapsed']);
  });
  $('layoutPreset').value = preset || 'custom';
  $('storyDock').classList.toggle('timeline-first', layoutPrefs.timelineFirst);
  document.querySelector('.app').classList.toggle('focus-mode', focused);
  $('focusBtn').setAttribute('aria-pressed', String(focused));
  $('focusBtn').textContent = focused ? 'Exit focus' : 'Focus';
  for (const { name, size, toggle } of panes) {
    const collapsed = focused || layoutPrefs[name + 'Collapsed'];
    ws.classList.toggle(name + '-collapsed', collapsed);
    ws.style.setProperty('--rz-' + name + '-size', layoutPrefs[size] + 'px');
    $(toggle).setAttribute('aria-expanded', String(!collapsed));
    $(name + 'Split').setAttribute('aria-valuenow', layoutPrefs[size]);
    $(name + 'Split').setAttribute('aria-valuetext', layoutPrefs[size] + ' pixels');
  }
  // Keep recovery and stop actions reachable even in a canvas-only layout.
  const inspectorHidden = ws.classList.contains('side-collapsed');
  const chatHidden = ws.classList.contains('chat-collapsed');
  if (inspectorHidden !== ($('errorBox').parentElement === $('stagePanel'))) {
    if (inspectorHidden) $('stagePanel').prepend($('errorBox'));
    else $('stageDetails').before($('errorBox'));
  }
  if (chatHidden !== ($('stopBtn').parentElement === $('previewPlayer'))) {
    if (chatHidden) $('previewPlayer').append($('stopBtn'));
    else $('sendBtn').before($('stopBtn'));
  }
  if (save) {
    const storage = layoutStorage();
    writeLayoutPreference(storage, { ...readLayoutPreference(storage, {}), ...layoutPrefs });
  }
}
function revealChat() {
  if (focused || layoutPrefs.chatCollapsed) {
    focused = false;
    layoutPrefs.chatCollapsed = false;
    applyLayout(true);
  }
}
function bindLayout() {
  const btn = $('layoutBtn'), pop = $('layoutPopover');
  function menu(open) {
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    if (open) $('layoutPreset').focus();
  }
  btn.onclick = () => menu(pop.hidden);
  function choosePreset(id) {
    focused = false;
    loadLayout(presets[id]);
    applyLayout(true);
    $('storyDock').scrollTop = 0;
  }
  $('layoutPreset').onchange = e => choosePreset(e.target.value);
  $('resetLayoutBtn').onclick = () => {
    choosePreset('director');
    menu(false); btn.focus(); toast('Director layout restored.');
  };
  $('focusBtn').onclick = () => {
    focused = !focused;
    applyLayout();
    $('focusBtn').focus();
    if (focused) window.scrollTo(0, 0);
  };
  for (const { name, size, toggle, direction } of panes) {
    const key = name + 'Collapsed', range = $(size), grip = $(name + 'Split');
    const vertical = name !== 'dock';
    $(toggle).onclick = () => {
      layoutPrefs[key] = !focused && !layoutPrefs[key];
      focused = false;
      applyLayout(true);
      if (!layoutPrefs[key] && matchMedia('(max-width: 900px)').matches) {
        $($(toggle).getAttribute('aria-controls')).scrollIntoView({ block: 'nearest' });
      }
    };
    // Range inputs supply the same clamping and step rounding for all inputs.
    function resize(value, save) {
      range.value = value;
      layoutPrefs[size] = range.valueAsNumber;
      applyLayout(save);
    }
    range.oninput = () => resize(range.value, true);
    grip.setAttribute('aria-valuemin', range.min);
    grip.setAttribute('aria-valuemax', range.max);
    grip.onkeydown = e => {
      const delta = vertical ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 };
      const absolute = { Home: range.min, End: range.max, Enter: range.defaultValue };
      if (!delta[e.key] && !absolute[e.key]) return;
      e.preventDefault();
      resize(absolute[e.key] ?? layoutPrefs[size] + direction * delta[e.key] * (e.shiftKey ? 40 : 8), true);
    };
    const coordinate = e => vertical ? e.clientX : e.clientY;
    grip.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      const start = coordinate(e), initial = layoutPrefs[size];
      grip.setPointerCapture(e.pointerId);
      grip.onpointermove = ev => resize(initial + direction * (coordinate(ev) - start), false);
      grip.onlostpointercapture = () => { grip.onpointermove = null; applyLayout(true); };
    };
    grip.ondblclick = () => resize(range.defaultValue, true);
  }
  // Reveal the composer before the unified shell attempts to focus it.
  document.addEventListener('click', e => {
    if (e.target.closest('#rz-director-btn, .skipLink, #newProjectBtn')) revealChat();
  }, true);
  window.addEventListener('rz:open-director', revealChat, true);
  document.addEventListener('pointerdown', e => {
    if (!pop.hidden && !e.target.closest('#layoutPopover, #layoutBtn')) menu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.repeat || document.querySelector('dialog[open]') || document.fullscreenElement) return;
    if (e.key === 'Escape') {
      if (!pop.hidden) { menu(false); btn.focus(); }
      else if (focused) $('focusBtn').click();
      return;
    }
    if (!pop.hidden || e.ctrlKey || e.metaKey || e.target.closest('textarea,input,select,[contenteditable],video,[role="separator"]')) return;
    const key = e.key.toLowerCase();
    if (e.altKey) { if (key === 'd') revealChat(); return; }
    const actions = e.shiftKey ? { d: 'toggleChatPane', i: 'toggleSidePane', t: 'toggleDockPane' }
      : { f: 'focusBtn', ' ': 'playBtn', arrowleft: 'prevSceneBtn', arrowright: 'nextSceneBtn' };
    if (!actions[key] || (key === ' ' && e.target.closest('button,summary,a')) ||
        (key.startsWith('arrow') && e.target.closest('[role="radiogroup"], .railLinks, #storyDock'))) return;
    e.preventDefault(); $(actions[key]).click();
  }, true);
}

const MODES = {
  quick: { label: 'Quick Create', help: 'Quick Create — zero checkpoints. The Director produces the whole episode autonomously.' },
  collaborative: { label: 'Collaborative', help: 'Collaborative — pauses at key checkpoints (concept, characters, screenplay, storyboard) for your approval.' },
  full_control: { label: 'Full Control', help: 'Full Control — every checkpoint enabled. The Director plans and explains, and only makes the edits you ask for.' },
};
const MODE_ORDER = ['quick', 'collaborative', 'full_control'];
const CHECKPOINTS = {
  concept: ['Concept', 'Approve the premise and angle, or ask for changes before the script is written.'],
  characters: ['Characters', 'Approve the cast and their looks, or request changes.'],
  visual_direction: ['Visual direction', 'Approve the visual style, palette and backdrops.'],
  screenplay: ['Screenplay', 'Approve the screenplay, or request rewrites.'],
  storyboard: ['Storyboard', 'Approve the storyboard and staging before the final cut.'],
  final: ['Final cut', 'Approve the final episode before export.'],
};
const STAGE_NAMES = {
  'brief.interpret': 'Understanding the brief', concept: 'Developing the premise', cast: 'Casting characters', visual: 'Visual direction',
  outline: 'Outlining scenes', 'screenplay.write': 'Writing the screenplay', 'script.review': 'Reviewing the script', breakdown: 'Breaking down scenes',
  'resources.resolve': 'Sourcing props & art', 'resources.create': 'Creating missing assets', 'scenes.direction': 'Directing scenes',
  'scenes.construct': 'Constructing the episode', graphics: 'Adding graphics & captions', sound: 'Planning sound cues',
  'storyboard.preview': 'Drawing storyboard', 'qa.review': 'Quality review', 'qa.repair': 'Fixing quality issues', 'save.episode': 'Saving the episode',
  'render.preview': 'Rendering preview clip', present: 'Presenting the episode',
};
const STAGE_ICON = { succeeded: '✓', running: '●', failed: '✕', skipped: '–', pending: '○', recovered: '↺', awaiting_input: '⏸', cancelled: '⊘' };
const STATUS_LABEL = {
  idle: 'Idle', running: 'Running', queued: 'Queued', awaiting_checkpoint: 'Checkpoint', awaiting_input: 'Needs input',
  interrupted: 'Interrupted', failed: 'Failed', completed: 'Completed', cancelled: 'Cancelled',
};
const ROLE_LABEL = { user: 'You', assistant: 'Director', system: 'System' };

// A safe station object for the browser renderer (same shape as watch.mjs channels).
const STATION = { id: 'create-studio', name: 'RizzTV Create', number: '01', logo: 'RZ', accent: '#f7b93e', enabled: true, start: Date.now(), playlist: [] };

const state = {
  projects: [],
  project: null,
  activity: [],
  activitySeq: 0,
  providers: null,
  settings: null,
  providerChoice: null, // {kind:'mock'} | {kind:'model', model} | null (auto)
  mode: 'quick',
  selectedSceneId: null,
  context: [],
  stations: [],
  pendingCheckpoint: null,
  optimistic: null,
  sending: false,
  preferCanvas: false,
  videoRenderId: null,
  epKey: undefined,
  ep: null,
  timeline: { scenes: [], total: 0, cues: [] },
  prevJobActive: false,
  finalizing: false,
  poll: { timer: 0, fails: 0, note: '' },
  sharedSig: '',
  keys: {},
};
const player = { t: 0, playing: false, raf: 0, last: 0, duration: 0, soundOn: false, canvasFailed: false, lastFallbackAt: 0, lastDialogue: '' };
let drawFrame = null;
let rendererStatus = 'loading'; // loading | ready | failed
let audio = null;

/* ---------------- tiny utilities ---------------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtTime = s => { s = Math.max(0, Number(s) || 0); const m = Math.floor(s / 60); const r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, '0')}`; };
const fmtRel = ts => { if (!ts) return ''; const d = Math.max(0, Date.now() - ts); if (d < 45000) return 'just now'; if (d < 3600000) return `${Math.round(d / 60000)}m ago`; if (d < 86400000) return `${Math.round(d / 3600000)}h ago`; return new Date(ts).toLocaleDateString(); };
const fmtClock = ts => { try { return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch { return ''; } };
const humanize = id => String(id || '').replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function readLocal(key, fallback) { try { const v = localStorage.getItem(`create.${key}`); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } }
function saveLocal(key, value) { try { localStorage.setItem(`create.${key}`, JSON.stringify(value)); } catch { /* private mode */ } }
function node(tag, cls, text) { const el = document.createElement(tag); if (cls) el.className = cls; if (text != null) el.textContent = text; return el; }
function button(text, cls, label) { const b = node('button', cls, text); b.type = 'button'; if (label) { b.title = label; b.setAttribute('aria-label', label); } return b; }
let toastTimer = 0;
function toast(message, error = false) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('error', !!error);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
}
async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method, cache: 'no-store',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error(data?.error || `${method} ${path} failed (${res.status})`);
    err.status = res.status; err.code = data?.code;
    throw err;
  }
  return data;
}
const projectPath = (suffix = '') => `/api/creative/projects/${enc(state.project.id)}${suffix}`;

/* ---------------- model / provider state ---------------- */
function catalogProviders() {
  const map = new Map();
  for (const p of [...(state.providers?.providers || []), ...(state.settings?.providers || [])]) {
    if (!p?.id) continue;
    const prev = map.get(p.id) || {};
    map.set(p.id, { ...prev, ...p, configured: Boolean(prev.configured || p.configured) });
  }
  return map;
}
function catalogModels() {
  const raw = Array.isArray(state.providers?.models) ? state.providers.models : [];
  const pmap = catalogProviders();
  return raw.filter(Boolean).map(m => {
    const id = String(m.id || m.modelId || '');
    const provider = m.provider || id.split(':')[0];
    const configured = m.configured !== undefined ? (m.configured !== false && m.ready !== false) : Boolean(pmap.get(provider)?.configured);
    return {
      ...m, id, name: m.name || m.modelId || id, provider,
      providerName: m.providerName || pmap.get(provider)?.name || provider,
      price: m.price || '', configured: configured !== false, features: m.features || null, recommended: Boolean(m.recommended),
    };
  }).filter(m => m.id);
}
function modelReady(m) { return Boolean(m) && m.configured !== false && m.ready !== false; }
const mockInfo = () => ({ kind: 'mock', mock: true, ready: true, modelId: 'mock', model: null, label: 'Built-in demo writer (mock)' });
function effectiveProvider() {
  const p = state.project, choice = state.providerChoice, models = catalogModels();
  const find = id => id ? (models.find(m => m.id === id) || models.find(m => m.modelId === id) || null) : null;
  const kind = p?.provider?.kind;
  if (kind === 'mock') return mockInfo();
  if (!kind && choice?.kind === 'mock') return mockInfo();
  const modelId = (kind === 'model' && p.provider.model) || (choice?.kind === 'model' && choice.model) || state.settings?.model || state.providers?.selected || state.providers?.default || null;
  const model = find(modelId);
  return { kind: 'model', mock: false, modelId, model, ready: modelReady(model), label: model ? `${model.name}` : 'No AI model selected' };
}
function mockActive() {
  const p = state.project;
  if (p?.provider?.kind === 'mock') return true;
  if (!p?.provider?.kind && state.providerChoice?.kind === 'mock') return true;
  return false;
}
function providerPayload() {
  const eff = effectiveProvider();
  if (eff.kind === 'mock') return { kind: 'mock' };
  if (eff.model) return { kind: 'model', model: eff.model.id };
  return undefined;
}

async function refreshCatalog() {
  try { const s = await api('/api/settings'); if (s && typeof s === 'object') state.settings = s; } catch { /* keep previous */ }
  let payload = null;
  try {
    const p = await api('/api/creative/providers');
    if (p && Array.isArray(p.models)) payload = p;
  } catch { payload = null; }
  if (!payload) {
    try {
      const fb = await api('/api/models');
      if (fb && Array.isArray(fb.models)) payload = { models: fb.models, providers: fb.providers || [], default: fb.default || null, selected: state.settings?.model || fb.default || null };
    } catch { payload = null; }
  }
  if (!payload) payload = { models: [], providers: [], default: null, selected: null };
  if (!Array.isArray(payload.providers) || !payload.providers.length) payload.providers = state.settings?.providers || [];
  state.providers = payload;
  renderModelSummary(); renderBanner(); renderComposerState();
}

/* ---------------- data loading / project state ---------------- */
async function refreshProjects() {
  try {
    const data = await api('/api/creative/projects');
    state.projects = Array.isArray(data?.projects) ? data.projects : [];
  } catch { /* keep previous list */ }
  renderProjectList();
}
function startBlankProject() {
  state.project = null; state.activity = []; state.activitySeq = 0; state.selectedSceneId = null; state.context = [];
  state.sharedSig = '';
  if (window.RizzShell) { try { window.RizzShell.setContext({ creativeProjectId: '', episodeId: '', conversationId: '', sceneId: '' }); } catch { /* shell may still be starting */ } }
  state.epKey = undefined; state.ep = null; state.timeline = { scenes: [], total: 0, cues: [] };
  state.prevJobActive = false; state.finalizing = false; state.videoRenderId = null; state.preferCanvas = false; state.optimistic = null;
  clearTimeout(state.poll.timer); state.poll.timer = 0; state.poll.fails = 0; state.poll.note = '';
  player.playing = false; player.t = 0; player.duration = 0; cancelAnimationFrame(player.raf); stopAudio();
  syncEpisode(); renderAll();
}
function isJobActive(p = state.project) {
  if (!p) return false;
  if (p.status === 'running' || p.status === 'queued') return true;
  return Boolean(p.job && (p.job.status === 'running' || p.job.status === 'queued'));
}
function hasActiveRender(p = state.project) {
  return Boolean(p && Array.isArray(p.renders) && p.renders.some(r => r && (r.status === 'running' || r.status === 'queued')));
}
function shouldPoll() { return Boolean(state.project && (isJobActive() || hasActiveRender())); }

function applyProject(p, { activity = null, replaceActivity = false } = {}) {
  if (!p || typeof p !== 'object') return;
  const prevId = state.project?.id;
  // Ignore snapshots older than the one already on screen (stale in-flight poll responses).
  if (prevId === p.id && Number.isFinite(p.updatedAt) && Number.isFinite(state.project.updatedAt) && p.updatedAt < state.project.updatedAt) return;
  const prevActive = isJobActive(state.project);
  if (replaceActivity) { state.activity = []; state.activitySeq = 0; if (Array.isArray(p.activity)) { state.activity = p.activity.slice(); state.activitySeq = maxSeq(state.activity); } }
  else if (Array.isArray(p.activity)) {
    for (const ev of p.activity) if (ev && Number.isFinite(ev.seq) ? ev.seq > state.activitySeq : true) { state.activity.push(ev); state.activitySeq = Math.max(state.activitySeq, Number(ev.seq) || 0); }
  }
  if (Array.isArray(activity)) {
    for (const ev of activity) if (ev && (!Number.isFinite(ev.seq) || ev.seq > state.activitySeq)) { state.activity.push(ev); state.activitySeq = Math.max(state.activitySeq, Number(ev.seq) || 0); }
  }
  state.activity.sort((a, b) => (Number(a.seq) || 0) - (Number(b.seq) || 0));
  state.optimistic = null;
  state.project = p;
  if (prevId !== p.id) { state.selectedSceneId = null; state.keys.project = {}; }
  if (p.mode && MODES[p.mode] && p.mode !== state.mode) { state.mode = p.mode; saveLocal('mode', state.mode); }
  syncEpisode();
  const nowActive = isJobActive(p);
  if (prevActive && !nowActive) finalizeJob(p.id);
  state.prevJobActive = nowActive;
  renderAll();
  syncShellProject(p);
  schedulePoll(shouldPoll() ? 450 : 0);
}
function syncShellProject(p = state.project, { force = false } = {}) {
  const shell = window.RizzShell;
  const episodeId = p?.episodeId || p?.episode?.id || '';
  if (!p?.id) { renderWorkspaceLinks(); return; }
  if (shell) {
    const sig = `${p.id}|${episodeId}`;
    if (force || state.sharedSig !== sig) {
      const prevCtx = shell.getContext ? shell.getContext() : {};
      const sameProject = prevCtx.creativeProjectId === p.id;
      state.sharedSig = sig;
      shell.registerProject?.({ id: p.id, title: p.title || 'Untitled production', status: p.status || 'draft', episodeId, episodeTitle: p.episode?.title || p.episode?.creative?.concept?.title || '', mode: p.mode });
      shell.setContext({ creativeProjectId: p.id, episodeId, conversationId: p.id, ...(sameProject ? {} : { sceneId: '' }) });
      shell.setSaveState('saved', 'Project saved');
    }
  }
  renderWorkspaceLinks();
}
function renderWorkspaceLinks() {
  const rail = $('createWorkspaceRail');
  if (!rail) return;
  const shell = window.RizzShell;
  const p = state.project;
  const ep = p?.episodeId || p?.episode?.id || '';
  const map = { stage: ['/stage.html', ''], animate: ['/motion.html', ''], camera: ['/coverage.html', ''], sound: ['/control.html', 'sound'], graphics: ['/control.html', 'cues'], timeline: ['/timeline.html', ''], publish: ['/publish.html', ''] };
  for (const a of rail.querySelectorAll('[data-workspace]')) {
    const id = a.dataset.workspace;
    if (id === 'story') { a.href = shell ? shell.link('/create.html') : '/create.html'; continue; }
    if (id === 'preview') { a.href = '#previewTitle'; continue; }
    if (shell && typeof shell.workspaceTarget === 'function') { a.href = shell.workspaceTarget(id, { from: '/create.html' }); continue; }
    const [path, hash] = map[id] || ['/create.html', ''];
    let href = path;
    if (id !== 'story' && p?.id) {
      const q = new URLSearchParams(); q.set('project', p.id); if (ep) q.set('episodeId', ep);
      href += `?${q.toString()}`;
    }
    if (hash) href += `#${hash}`;
    a.href = href;
  }
  const pub = $('publishLink');
  if (pub && pub.getAttribute('aria-disabled') === 'true') pub.href = '#';
}
function maxSeq(list) { return list.reduce((m, ev) => Math.max(m, Number(ev?.seq) || 0), 0); }
async function finalizeJob(id) {
  if (state.finalizing) return;
  state.finalizing = true;
  try {
    await new Promise(r => setTimeout(r, 140));
    if (state.project?.id === id) {
      const p = await api(`/api/creative/projects/${enc(id)}`);
      applyProject(p, { replaceActivity: true });
    }
    await refreshProjects();
  } catch { /* next poll or manual refresh will catch up */ }
  finally { state.finalizing = false; }
}
async function loadProject(id) {
  if (!id) return;
  clearTimeout(state.poll.timer); state.poll.timer = 0;
  try {
    const p = await api(`/api/creative/projects/${enc(id)}`);
    state.poll.fails = 0; state.poll.note = '';
    const requestedScene = window.RizzShell?.getContext?.().sceneId || new URLSearchParams(location.search).get('sceneId') || '';
    state.epKey = undefined; state.ep = null; state.selectedSceneId = null; state.context = []; state.optimistic = null;
    state.videoRenderId = null; state.preferCanvas = false; state.prevJobActive = false; state.finalizing = false;
    player.playing = false; player.t = 0; cancelAnimationFrame(player.raf);
    state.project = null; // force per-project key reset
    applyProject(p, { replaceActivity: true });
    saveLocal('lastProject', id);
    if (requestedScene && state.timeline.scenes.some(s => s.id === requestedScene)) selectScene(requestedScene, { jump: true });
    if (isJobActive(p)) schedulePoll(350);
  } catch (err) {
    toast(`Could not open project: ${err.message}`, true);
    await refreshProjects();
  }
}
async function createProject() {
  const body = { mode: state.mode };
  const provider = providerPayload();
  if (provider) body.provider = provider;
  const p = await api('/api/creative/projects', { method: 'POST', body });
  state.epKey = undefined; state.ep = null; state.selectedSceneId = null; state.context = [];
  state.videoRenderId = null; state.preferCanvas = false; state.prevJobActive = false;
  applyProject(p, { replaceActivity: true });
  saveLocal('lastProject', p.id);
  await refreshProjects();
  return p;
}
async function patchProject(patch) {
  const p = await api(projectPath(), { method: 'PATCH', body: patch });
  applyProject(p);
  return p;
}

/* ---------------- polling ---------------- */
function schedulePoll(delay) {
  clearTimeout(state.poll.timer);
  if (!shouldPoll()) { state.poll.timer = 0; return; }
  state.poll.timer = setTimeout(pollOnce, Math.max(120, delay || 550));
}
async function pollOnce() {
  const p = state.project;
  if (!p) return;
  const id = p.id;
  try {
    const data = await api(`/api/creative/projects/${enc(id)}?sinceActivity=${state.activitySeq}`);
    if (state.project?.id !== id) return;
    if (state.poll.fails) { state.poll.fails = 0; state.poll.note = ''; renderPollNote(); }
    if (data?.project) applyProject(data.project, { activity: Array.isArray(data.activity) ? data.activity : null });
    else if (data?.id) applyProject(data);
  } catch (err) {
    if (state.project?.id !== id) return;
    state.poll.fails++;
    state.poll.note = `Connection problem while checking progress (${err.message}). Retrying automatically…`;
    renderPollNote();
  }
  const fast = isJobActive() ? 550 : 900;
  schedulePoll(state.poll.fails ? Math.min(5000, 900 * state.poll.fails) : fast);
}
function renderPollNote() {
  const el = $('pollNote');
  const sig = state.poll.note || '';
  if (state.keys.pollNote === sig) return;
  state.keys.pollNote = sig;
  if (!sig) { el.hidden = true; el.replaceChildren(); return; }
  el.hidden = false;
  const b = button('Refresh now', '', 'Check progress now');
  b.addEventListener('click', () => { state.poll.fails = 0; state.poll.note = ''; renderPollNote(); pollOnce(); });
  el.replaceChildren(node('span', '', sig + ' '), b);
}

/* ---------------- episode timeline / preview ---------------- */
function episodeOf(p = state.project) { return p?.episode && typeof p.episode === 'object' ? p.episode : null; }
function computeTimeline(ep) {
  if (!ep || !Array.isArray(ep.lines) || !ep.lines.length) return { scenes: [], total: 0, cues: [] };
  const stageScenes = [...(ep.stage?.scenes || []), ...(Array.isArray(ep.scenes) ? ep.scenes : [])];
  const metaById = new Map();
  for (const s of stageScenes) if (s && s.id) metaById.set(s.id, s);
  const defaultSid = stageScenes[0]?.id || 'scene-1';
  let t = 0; const order = []; const byId = new Map();
  for (const line of ep.lines) {
    const dur = Math.max(0, Number(line.duration) || 0);
    const sid = line.sceneId ?? (Array.isArray(ep.scenes) ? ep.scenes[line.scene]?.id : undefined) ?? defaultSid;
    let s = byId.get(sid);
    if (!s) { s = { id: sid, start: t, end: t, lines: [] }; byId.set(sid, s); order.push(s); }
    s.lines.push({ speaker: line.speaker, actorId: line.actorId ?? null, text: line.text || '', action: line.action || '', silent: Boolean(line.silent), duration: dur, start: t, end: t + dur, shot: line.shot });
    s.end = t + dur; t += dur;
  }
  const scenes = order.map((s, i) => {
    const m = metaById.get(s.id) || {};
    const title = m.name || m.title || m.location || `Scene ${i + 1}`;
    return { id: s.id, index: i, title, location: m.location || '', lighting: m.lighting || '', start: s.start, end: s.end, duration: s.end - s.start, lines: s.lines };
  });
  const cues = [];
  const addCue = (c, kind) => { if (!c) return; const raw = c.at ?? c.start ?? c.time; const at = Number(raw); if (Number.isFinite(at)) cues.push({ at: clamp(at, 0, t), kind, label: String(c.label || c.type || c.recipe || c.kind || kind) }); };
  for (const c of Array.isArray(ep.cues) ? ep.cues : []) addCue(c, 'cue');
  for (const c of Array.isArray(ep.soundCues) ? ep.soundCues : []) addCue(c, 'sound');
  return { scenes, total: t, cues };
}
function sceneAt(t) { return state.timeline.scenes.find(s => t >= s.start && t < s.end) || state.timeline.scenes[state.timeline.scenes.length - 1] || null; }

function syncEpisode() {
  const ep = episodeOf();
  const p = state.project;
  const key = ep ? `${p.id}|${p.episodeRevision ?? ''}|${p.episodeId ?? ep.id ?? ''}|${Array.isArray(p.versions) ? p.versions.length : 0}` : '';
  if (key === state.epKey) { state.ep = ep; return; }
  state.epKey = key; state.ep = ep;
  const tl = computeTimeline(ep);
  state.timeline = tl;
  player.t = 0; player.playing = false; player.duration = tl.total; player.canvasFailed = false; player.lastFallbackAt = 0; player.lastDialogue = '';
  cancelAnimationFrame(player.raf);
  stopAudio();
  if (!tl.scenes.some(s => s.id === state.selectedSceneId)) state.selectedSceneId = tl.scenes[0]?.id || null;
  state.videoRenderId = null;
  updateTransport();
  updatePlayButton();
  drawPreview();
}
let canvasCtx = null;
function ctx2d() {
  if (canvasCtx !== null) return canvasCtx;
  try { const canvas = $('previewCanvas'); canvasCtx = canvas.getContext('2d', { alpha: false }) || false; } catch { canvasCtx = false; }
  return canvasCtx;
}
const revOf = p => enc(p?.episodeRevision ?? p?.updatedAt ?? '0');
function frameUrl(t, extra = '') {
  if (!state.project) return '';
  return `/api/creative/projects/${enc(state.project.id)}/frame.png?t=${Math.max(0, t).toFixed(2)}&rev=${revOf(state.project)}${extra}`;
}
function markCanvasFailed(reason) {
  if (player.canvasFailed) return;
  player.canvasFailed = true;
  updatePreviewVisibility();
  if (reason) console.warn('Preview canvas fallback:', reason);
}
function drawPreview() {
  const ep = state.ep;
  updatePreviewVisibility();
  if (!ep) return;
  if (state.videoRenderId && !state.preferCanvas) return;
  const t = clamp(player.t, 0, Math.max(0, player.duration - 0.001));
  const ctx = ctx2d();
  const g = typeof ctx === 'object' && ctx ? ctx : null;
  if (g && drawFrame && !player.canvasFailed) {
    try {
      g.save();
      drawFrame(g, ep, STATION, t);
      g.restore();
    } catch (err) {
      try { g.restore(); } catch { /* ignore */ }
      markCanvasFailed(err?.message || err);
    }
  } else if (!g || rendererStatus === 'failed') {
    markCanvasFailed('renderer unavailable');
  }
  // Server frame fallback: refresh at most ~2x/second.
  if (player.canvasFailed) {
    const now = performance.now();
    if (now - player.lastFallbackAt > 450) {
      player.lastFallbackAt = now;
      const img = $('frameFallback');
      const url = frameUrl(t);
      if (img.dataset.url !== url) { img.dataset.url = url; img.src = url; }
    }
  }
  // Dialogue caption for assistive tech.
  let acc = 0, cur = null;
  for (const l of ep.lines) { const d = Math.max(0, Number(l.duration) || 0); if (t < acc + d) { cur = l; break; } acc += d; }
  let text = '';
  if (cur && !cur.silent) {
    const actors = ep.stage?.actors || [];
    const actor = actors.find(a => a.id === cur.actorId);
    const name = actor?.name || ep.cast?.[cur.speaker] || '';
    text = name ? `${name}: ${cur.text || ''}` : (cur.text || '');
  }
  if (text !== player.lastDialogue) { player.lastDialogue = text; $('dialogueLive').textContent = text; }
}
function updatePreviewVisibility() {
  const hasEp = Boolean(state.ep && state.timeline.scenes.length);
  const videoOn = Boolean(state.videoRenderId && !state.preferCanvas);
  const video = $('renderVideo'), canvas = $('previewCanvas'), fb = $('frameFallback'), ph = $('screenPlaceholder');
  video.hidden = !videoOn;
  canvas.hidden = videoOn || player.canvasFailed || !hasEp;
  fb.hidden = videoOn || !player.canvasFailed || !hasEp;
  ph.hidden = hasEp || videoOn;
  $('previewBadge').textContent = videoOn ? 'MP4 EXPORT' : (hasEp ? 'LIVE PREVIEW' : 'PREVIEW');
  $('mockBadge').hidden = !mockActive();
}
function updateTransport() {
  const hasEp = Boolean(state.ep && state.timeline.scenes.length);
  const total = state.timeline.total || 0;
  const scrub = $('scrub');
  scrub.disabled = !hasEp;
  scrub.max = String(Math.max(0.1, total));
  scrub.value = String(clamp(player.t, 0, total || 1));
  scrub.setAttribute('aria-valuetext', `${fmtTime(player.t)} of ${fmtTime(total)}`);
  $('timeLabel').textContent = `${fmtTime(player.t)} / ${fmtTime(total)}`;
  for (const id of ['playBtn', 'prevSceneBtn', 'nextSceneBtn']) $(id).disabled = !hasEp || (id === 'playBtn' && Boolean(state.videoRenderId && !state.preferCanvas));
  $('playBtn').disabled = !hasEp;
  const scenes = state.timeline.scenes;
  const i = scenes.findIndex(s => player.t >= s.start && player.t < s.end);
  $('prevSceneBtn').disabled = !hasEp || i <= 0;
  $('nextSceneBtn').disabled = !hasEp || i >= scenes.length - 1;
  const ph = $('timelinePlayhead');
  if (hasEp && total > 0) { ph.hidden = false; ph.style.left = `${clamp(player.t / total * 100, 0, 100)}%`; } else ph.hidden = true;
  // Keep scene highlight in sync with the playhead.
  if (hasEp) {
    const cur = sceneAt(player.t);
    if (cur && state.selectedSceneId && cur.id !== state.selectedSceneId && player.playing) {
      // Follow the playing scene without attaching context.
      state.selectedSceneId = cur.id;
      markSelectedScene();
      renderSceneDetail();
    }
  }
}
function updatePlayButton() {
  const b = $('playBtn');
  const videoOn = Boolean(state.videoRenderId && !state.preferCanvas);
  let playing = player.playing;
  if (videoOn) { const v = $('renderVideo'); playing = !v.paused && !v.ended && v.readyState > 2; }
  b.textContent = playing ? '⏸' : '▶';
  b.setAttribute('aria-label', playing ? 'Pause preview' : 'Play preview');
  b.title = playing ? 'Pause' : 'Play';
}
function setPlaying(on) {
  const videoOn = Boolean(state.videoRenderId && !state.preferCanvas);
  if (videoOn) {
    const v = $('renderVideo');
    if (on) { v.play().then(updatePlayButton).catch(() => toast('The MP4 preview could not start playing here — use Download instead.', true)); }
    else v.pause();
    setTimeout(updatePlayButton, 60);
    return;
  }
  if (!state.ep || !state.timeline.total) return;
  if (on && player.t >= player.duration - 0.03) player.t = 0;
  player.playing = on; player.last = 0;
  cancelAnimationFrame(player.raf);
  updatePlayButton();
  if (on) { player.raf = requestAnimationFrame(playTick); }
  else { syncSound(); }
}
function playTick(now) {
  if (!player.playing) return;
  const dt = player.last ? Math.min(0.12, (now - player.last) / 1000) : 0;
  player.last = now;
  player.t = Math.min(player.duration, player.t + dt);
  if (player.t >= player.duration - 0.001) { player.t = player.duration; player.playing = false; updatePlayButton(); }
  updateTransport();
  drawPreview();
  syncSound();
  if (player.playing) player.raf = requestAnimationFrame(playTick);
}
async function enableAudio() {
  if (audio) return true;
  try { audio = await import('/core/tv-audio.mjs'); return true; } catch { audio = null; return false; }
}
function syncSound() {
  if (!audio || !state.ep) return;
  const on = player.soundOn && player.playing && !(state.videoRenderId && !state.preferCanvas);
  try {
    if (typeof audio.syncAudio === 'function') audio.syncAudio(state.ep, player.t, on);
    if (typeof audio.syncSoundCues === 'function') audio.syncSoundCues(state.ep, player.t, on, { station: STATION });
  } catch { /* sound is optional */ }
}
function stopAudio() {
  if (!audio) return;
  try { if (typeof audio.syncAudio === 'function') audio.syncAudio(state.ep, 0, false); } catch { /* ignore */ }
  try { if (typeof audio.syncSoundCues === 'function') audio.syncSoundCues(state.ep, 0, false, { station: STATION }); } catch { /* ignore */ }
}

/* ---------------- context chips ---------------- */
function addContext(item) {
  if (!item || !item.id) return;
  if (state.context.some(c => c.kind === item.kind && c.id === item.id)) return;
  state.context.push({ kind: item.kind, id: String(item.id), label: item.label || String(item.id) });
  renderContext(); renderCast(); renderAssets(); renderStoryboard();
}
function removeContext(kind, id) {
  state.context = state.context.filter(c => !(c.kind === kind && c.id === id));
  renderContext(); renderCast(); renderAssets(); renderStoryboard();
}
function contextKey() { return state.context.map(c => `${c.kind}:${c.id}`).join('|'); }
function hasContext(kind, id) { return state.context.some(c => c.kind === kind && c.id === String(id)); }
function selectionPayload() {
  const out = {};
  for (const c of state.context) { const key = ({ character: 'characters', scene: 'scenes', asset: 'assets' })[c.kind] || 'items'; (out[key] ||= []).push(c.id); }
  return out;
}

/* ---------------- rendering: header, banner, model ---------------- */
function renderMode() {
  for (const m of MODE_ORDER) {
    const b = $(`mode-${m}`);
    const on = m === state.mode;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
  $('modeHelp').textContent = MODES[state.mode].help;
  $('compactMode').value = state.mode;
  for (const mode of MODE_ORDER) $('mode-' + mode).title = MODES[mode].help;
}
function renderProjectList() { renderHeader(); }
function renderHeader() {
  const p = state.project;
  const list = state.projects.map(x => x.id === p?.id ? { ...x, title: p.title, status: p.status } : x);
  if (p && !list.some(x => x.id === p.id)) list.unshift({ id: p.id, title: p.title, status: p.status, mode: p.mode });
  const sig = JSON.stringify(list.map(x => [x.id, x.title || '', x.status || '', x.mode || ''])) + '|' + (p?.id || '');
  if (state.keys.header !== sig) {
    state.keys.header = sig;
    const sel = $('projectPick');
    sel.replaceChildren();
    // With no active project (including a missing explicit ?project= deep link),
    // show a neutral placeholder instead of letting the browser display the first
    // unrelated project in the list.
    if (!p?.id) sel.append(new Option(list.length ? 'Select a project…' : 'No projects yet — describe an episode', ''));
    for (const pr of list) sel.append(new Option(`${pr.title || 'Untitled project'} · ${STATUS_LABEL[pr.status] || pr.status || 'new'}`, pr.id));
    if (p?.id) sel.value = p.id; else sel.value = '';
  }
}
function renderBanner() {
  const banner = $('setupBanner'), text = $('setupBannerText'), mockBtn = $('bannerMockBtn'), setupBtn = $('bannerSetupBtn');
  const eff = effectiveProvider();
  const dot = $('setupDot');
  dot.classList.toggle('ready', !mockActive() && eff.ready);
  dot.classList.toggle('mock', mockActive());
  if (mockActive()) {
    banner.hidden = false; banner.classList.add('mock');
    text.textContent = 'Demo writer (mock) · Offline · No AI calls';
    mockBtn.hidden = true; setupBtn.textContent = 'Configure model';
  } else if (!eff.ready) {
    banner.hidden = false; banner.classList.remove('mock');
    text.textContent = 'No AI model is configured yet. Choose a writer to start.';
    mockBtn.hidden = false; setupBtn.textContent = 'Configure model';
  } else { banner.hidden = true; banner.classList.remove('mock'); }
}
function renderModelSummary() {
  const eff = effectiveProvider();
  const el = $('modelSummary');
  let text, sig;
  if (eff.kind === 'mock') { text = 'Writer: built-in demo writer (mock, no AI model)'; sig = 'mock'; }
  else if (eff.ready) { const m = eff.model; text = `Model: ${m.name} · ${m.providerName}${m.price ? ' · ' + m.price : ''}`; sig = 'ready:' + text; }
  else { text = 'No model configured — open Configure model'; sig = 'none'; }
  if (state.keys.modelSummary === sig) return;
  state.keys.modelSummary = sig; el.textContent = text;
}

/* ---------------- rendering: chat ---------------- */
const COMPOSER_DEFAULT_HINT = 'Enter or Ctrl+Enter sends · Shift+Enter adds a line';
function renderMessages() {
  const p = state.project;
  const msgs = Array.isArray(p?.messages) ? p.messages : [];
  const eff = effectiveProvider();
  const running = isJobActive();
  const latest = latestActivityMessage();
  const thinking = running ? (latest && !['completed'].includes(state.activity.at(-1)?.status) ? latest : 'Director is working on your episode…') : '';
  const sig = [p?.id || '', msgs.length, msgs.at(-1)?.id || msgs.at(-1)?.at || '', state.optimistic?.text || '', state.optimistic?.at || '', thinking, eff.kind === 'mock' ? 'mock' : eff.model?.name || ''].join('|');
  if (state.keys.messages === sig) return;
  state.keys.messages = sig;
  const box = $('messages');
  box.querySelectorAll('.msg').forEach(n => n.remove());
  $('welcome').hidden = msgs.length > 0 || Boolean(state.optimistic);
  const modelTag = p?.provider?.kind === 'mock' || eff.kind === 'mock' ? 'mock writer' : eff.model?.name || 'Director';
  const frag = document.createDocumentFragment();
  for (const m of msgs) {
    const role = ['user', 'assistant', 'system'].includes(m.role) ? m.role : 'assistant';
    const wrap = node('article', `msg ${role}`);
    wrap.dataset.role = role;
    const meta = node('div', 'msgMeta');
    meta.append(node('b', '', ROLE_LABEL[role]));
    if (role === 'assistant') meta.append(node('span', '', m.meta?.model || (m.meta?.kind === 'error' ? 'Director' : modelTag)));
    if (m.at) meta.append(node('span', '', fmtRel(m.at)));
    wrap.append(meta, document.createTextNode(m.text || ''));
    const sel = m.selection && typeof m.selection === 'object' ? m.selection : null;
    if (sel) {
      const parts = [];
      for (const [k, v] of Object.entries(sel)) if (Array.isArray(v) && v.length) parts.push(`${k}: ${v.join(', ')}`);
      if (parts.length) wrap.append(node('span', 'ctxNote', 'Context — ' + parts.join(' · ')));
    }
    frag.append(wrap);
  }
  if (state.optimistic) {
    const wrap = node('article', 'msg user');
    const meta = node('div', 'msgMeta'); meta.append(node('b', '', 'You'), node('span', '', 'sending…'));
    wrap.append(meta, document.createTextNode(state.optimistic.text));
    frag.append(wrap);
  }
  if (thinking) {
    const wrap = node('article', 'msg assistant thinking');
    const meta = node('div', 'msgMeta'); meta.append(node('b', '', 'Director'));
    wrap.append(meta, document.createTextNode(thinking));
    frag.append(wrap);
  }
  box.append(frag);
  box.scrollTop = box.scrollHeight;
}
function renderContext() {
  const sig = contextKey();
  if (state.keys.context === sig) return;
  state.keys.context = sig;
  $('contextBar').hidden = !state.context.length;
  const chips = $('contextChips');
  chips.replaceChildren(...state.context.map(c => {
    const chip = node('span', 'chip contextChip');
    chip.setAttribute('role', 'listitem');
    chip.append(node('span', 'kind', c.kind), node('span', '', c.label));
    const x = button('×', 'remove', `Remove ${c.kind} ${c.label} from context`);
    x.addEventListener('click', () => removeContext(c.kind, c.id));
    chip.append(x);
    return chip;
  }));
}
function pendingCheckpointInfo(p = state.project) {
  if (!p) return null;
  const jobWaiting = p.status === 'awaiting_checkpoint' || p.job?.status === 'awaiting_checkpoint';
  if (!jobWaiting) return null;
  const enabled = Array.isArray(p.checkpoints?.enabled) ? p.checkpoints.enabled : [];
  const cstate = p.checkpoints?.state || {};
  const order = [...new Set([...enabled, ...Object.keys(cstate)])];
  const pending = order.find(id => cstate[id] === 'pending' || cstate[id] === 'changes') || enabled[0] || 'concept';
  return { id: pending, ...(CHECKPOINTS[pending] || [humanize(pending), 'The Director is waiting for your decision before continuing.']) };
}
function renderCheckpoint() {
  const info = pendingCheckpointInfo();
  state.pendingCheckpoint = info?.id || null;
  $('checkpointBox').hidden = !info;
  if (!info) return;
  $('checkpointName').textContent = info[0];
  $('checkpointText').textContent = info[1];
  const busy = state.sending;
  $('checkpointApprove').disabled = busy; $('checkpointChange').disabled = busy; $('checkpointSkip').disabled = busy;
}
function renderComposerState() {
  const running = isJobActive();
  const hasProject = Boolean(state.project);
  $('sendBtn').disabled = state.sending;
  $('composerInput').disabled = state.sending;
  $('stopBtn').hidden = !running;
  $('stopBtn').disabled = state.sending;
  const busy = state.sending || running;
  const versions = state.project?.versions || [];
  const vi = versionIndex();
  $('undoBtn').disabled = busy || !hasProject || vi <= 0;
  $('redoBtn').disabled = busy || !hasProject || vi >= versions.length - 1;
  $('saveVersionBtn').disabled = busy || !state.project?.episode;
  $('duplicateBtn').disabled = busy || !hasProject;
  $('variationBtn').disabled = busy || !hasProject;
  const pill = $('chatStatusPill');
  const st = state.project?.status || 'idle';
  pill.textContent = STATUS_LABEL[st] || st || 'Idle';
  pill.dataset.status = st;
  const cp = pendingCheckpointInfo();
  $('composerHint').textContent = cp ? 'Answer the checkpoint above, or type "looks good" / "skip" in chat.' : running ? 'Production is running — send a message to steer it at the next step.' : COMPOSER_DEFAULT_HINT;
  updatePreviewVisibility();
}

/* ---------------- rendering: storyboard / timeline / details / cast ---------------- */
function creativeScene(p, tlScene) {
  const lists = [p?.creative?.screenplay?.scenes, p?.creative?.outline?.scenes, p?.creative?.scenes].filter(Array.isArray);
  for (const list of lists) { const hit = list.find(s => s && s.id === tlScene.id); if (hit) return hit; }
  for (const list of lists) { const hit = list[tlScene.index]; if (hit && (!hit.id || hit.id === tlScene.id)) return hit; }
  return {};
}
function markSelectedScene() {
  document.querySelectorAll('#storyboardStrip .sceneCard').forEach(el => { const on = el.dataset.sceneId === state.selectedSceneId; el.classList.toggle('selected', on); el.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('#timelineTrack .tlScene').forEach(el => { const on = el.dataset.sceneId === state.selectedSceneId; el.classList.toggle('selected', on); el.setAttribute('aria-pressed', String(on)); });
}
function renderStoryboard() {
  const p = state.project, scenes = state.timeline.scenes;
  const sig = `${p?.id || ''}|${p?.episodeRevision ?? ''}|${scenes.map(s => `${s.id}:${s.title}:${s.duration.toFixed(1)}`).join(',')}|${state.selectedSceneId}|${contextKey()}`;
  if (state.keys.storyboard === sig) return;
  state.keys.storyboard = sig;
  const strip = $('storyboardStrip');
  strip.replaceChildren();
  $('storyboardEmpty').hidden = scenes.length > 0;
  $('storyboardHint').hidden = scenes.length === 0;
  if (!scenes.length) return;
  const rev = revOf(p);
  scenes.forEach(s => {
    const card = button('', 'sceneCard');
    card.dataset.sceneId = s.id;
    card.setAttribute('role', 'listitem');
    card.setAttribute('aria-pressed', String(s.id === state.selectedSceneId));
    card.title = `Preview and attach "${s.title}" as context`;
    const thumb = node('span', 'sceneThumb');
    thumb.append(node('span', 'thumbFallback', '🎬'));
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.src = `/api/creative/projects/${enc(p.id)}/frame.png?t=${((s.start + s.duration / 2)).toFixed(2)}&sceneId=${enc(s.id)}&rev=${rev}`;
    img.addEventListener('error', () => img.remove());
    thumb.append(img, node('span', 'thumbIndex', String(s.index + 1)), node('span', 'thumbDur', `${Math.round(s.duration)}s`));
    const body = node('span', 'sceneBody');
    body.append(node('strong', '', s.title), node('small', '', [s.location && humanize(s.location), `${s.lines.length} line${s.lines.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')));
    card.append(thumb, body);
    card.addEventListener('click', () => selectScene(s.id, { attach: true, jump: true }));
    strip.append(card);
  });
}
function renderTimeline() {
  const p = state.project, tl = state.timeline;
  const sig = `${p?.id || ''}|${tl.total.toFixed(2)}|${tl.scenes.map(s => `${s.id}:${s.duration.toFixed(2)}`).join(',')}|${tl.cues.length}`;
  if (state.keys.timeline === sig) return;
  state.keys.timeline = sig;
  const track = $('timelineTrack');
  track.replaceChildren();
  $('timelineEmpty').hidden = tl.scenes.length > 0;
  $('timelineInfo').textContent = tl.total ? `${tl.scenes.length} scene${tl.scenes.length === 1 ? '' : 's'} · ${fmtTime(tl.total)} · ${tl.cues.length} cue${tl.cues.length === 1 ? '' : 's'}` : '';
  if (!tl.scenes.length || !tl.total) return;
  const bounds = node('div', 'tlBounds'); // cues are appended to the timeline container, not the track
  for (const s of tl.scenes) {
    const b = button('', 'tlScene');
    b.dataset.sceneId = s.id;
    b.style.width = `${s.duration / tl.total * 100}%`;
    b.title = `${s.title} · ${fmtTime(s.start)}–${fmtTime(s.end)}`;
    b.setAttribute('aria-label', `Jump to scene ${s.index + 1}: ${s.title} at ${fmtTime(s.start)}`);
    b.setAttribute('aria-pressed', String(s.id === state.selectedSceneId));
    b.append(node('span', '', s.title), node('small', '', `${fmtTime(s.start)} · ${Math.round(s.duration)}s`));
    b.addEventListener('click', () => selectScene(s.id, { attach: false, jump: true }));
    track.append(b);
  }
  const timeline = $('timeline');
  timeline.querySelectorAll('.tlCue').forEach(n => n.remove());
  for (const c of tl.cues.slice(0, 60)) {
    const cue = node('span', 'tlCue');
    cue.style.left = `${clamp(c.at / tl.total * 100, 0, 99.5)}%`;
    cue.style.width = '0.8%';
    cue.title = `${c.label} at ${fmtTime(c.at)}`;
    timeline.append(cue);
  }
  markSelectedScene();
}
function speakerName(ep, line) {
  const actor = ep.stage?.actors?.find(a => a.id === line.actorId);
  return actor?.name || ep.cast?.[line.speaker] || (line.silent ? '' : 'Narrator');
}
function renderSceneDetail() {
  const p = state.project, ep = state.ep;
  const s = state.timeline.scenes.find(x => x.id === state.selectedSceneId) || null;
  const sig = `${p?.id || ''}|${state.selectedSceneId}|${p?.episodeRevision ?? ''}|${ep ? ep.lines?.length : 0}|${state.timeline.total}`;
  if (state.keys.sceneDetail === sig) return;
  state.keys.sceneDetail = sig;
  const box = $('sceneDetail');
  const badge = $('sceneBadge');
  if (!s) { badge.hidden = true; box.replaceChildren(node('p', 'empty small muted', 'Select a storyboard card or timeline scene to see its details.')); return; }
  badge.hidden = false; badge.textContent = `Scene ${s.index + 1} of ${state.timeline.scenes.length}`;
  const cs = creativeScene(p, s);
  const desc = cs.summary || cs.description || cs.action || cs.synopsis || cs.goal || '';
  const frag = document.createDocumentFragment();
  frag.append(node('h4', '', s.title));
  frag.append(node('p', 'metaLine', [s.location && humanize(s.location), s.lighting && `${s.lighting} lighting`, `${Math.round(s.duration)}s`, `${fmtTime(s.start)}–${fmtTime(s.end)}`].filter(Boolean).join(' · ')));
  if (desc) frag.append(node('p', 'desc', desc));
  const list = node('ol', 'lineList');
  const epLines = ep ? ep.lines : [];
  const sceneLines = (ep ? s.lines : []).map(sl => ({ ...sl, text: sl.text || '', silent: sl.silent })).filter(Boolean);
  for (const sl of sceneLines) {
    if (!sl.text && !sl.silent) continue;
    const li = document.createElement('li');
    const textEl = node('span');
    if (sl.silent) textEl.append(node('em', 'muted', sl.action ? `Silent action: ${sl.action}` : '(silent beat)'));
    else { textEl.append(node('b', '', speakerName(ep, sl) + ': ')); textEl.append(document.createTextNode(sl.text)); }
    li.append(textEl, node('small', '', `${Math.round(sl.duration)}s`));
    list.append(li);
  }
  if (list.children.length) frag.append(list);
  else frag.append(node('p', 'empty small muted', ep ? 'No lines in this scene.' : 'Line-by-line details appear once the episode is built.'));
  void epLines;
  const tags = node('div', 'tagRow');
  const names = new Set();
  for (const sl of s.lines) { const n = speakerName(ep, sl); if (n) names.add(n); }
  for (const n of names) tags.append(node('span', 'tag', n));
  for (const c of (Array.isArray(cs.cast) ? cs.cast : [])) if (c && !names.has(String(c))) { const n = typeof c === 'string' ? c : c.name || c.id; if (n) tags.append(node('span', 'tag', String(n))); }
  if (tags.children.length) frag.append(tags);
  box.replaceChildren(frag);
}
function characterList(p = state.project) {
  const raw = p?.creative?.characters;
  let list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
  if (!list.length && Array.isArray(p?.creative?.cast)) list = p.creative.cast;
  list = list.filter(c => c && typeof c === 'object');
  if (!list.length && p?.episode?.stage?.actors) list = p.episode.stage.actors.map(a => ({ id: a.id, name: a.name, role: a.role || '', description: '', rig: a.rig || null }));
  return list.map((c, i) => {
    const rig = c.rig && typeof c.rig === 'object' ? (c.rig.name || c.rig.base || c.rig.id || c.rig.rig || '') : (typeof c.rig === 'string' ? c.rig : '');
    return { id: String(c.id ?? c.name ?? `character-${i}`), name: c.name || c.label || `Character ${i + 1}`, role: c.role || c.archetype || '', description: c.description || c.personality || c.bio || c.look || '', thumb: c.thumbnail || c.portrait || c.image || c.avatar || '', rig: String(rig) };
  });
}
function renderCast() {
  const p = state.project, list = characterList(p);
  const sig = `${p?.id || ''}|${JSON.stringify(list)}|${contextKey()}`;
  if (state.keys.cast === sig) return;
  state.keys.cast = sig;
  const grid = $('castGrid');
  grid.replaceChildren();
  $('castEmpty').hidden = list.length > 0;
  $('castCount').textContent = list.length ? `${list.length} cast` : '';
  list.forEach((c, i) => {
    const attached = hasContext('character', c.id);
    const card = button('', `castCard${attached ? ' attached' : ''}`);
    card.dataset.characterId = c.id;
    card.title = `Attach ${c.name} as context for your next message`;
    card.setAttribute('aria-pressed', String(attached));
    const avatar = node('span', 'castAvatar');
    const initials = c.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]?.toUpperCase()).join('') || '?';
    avatar.append(node('span', '', initials));
    if (c.thumb) { const img = document.createElement('img'); img.alt = ''; img.src = c.thumb; img.addEventListener('error', () => img.remove()); avatar.append(img); }
    const info = node('span', 'castInfo');
    info.append(node('strong', '', c.name));
    if (c.role) info.append(node('span', 'role', c.role));
    if (c.description) info.append(node('span', 'desc', c.description));
    if (c.rig) info.append(node('span', 'rigTag', `Rig: ${c.rig}${c.thumb ? '' : ` · #${i + 1}`}`));
    card.append(avatar, info);
    card.addEventListener('click', () => addContext({ kind: 'character', id: c.id, label: c.name }));
    grid.append(card);
  });
}

/* ---------------- rendering: progress / activity ---------------- */
function latestActivityMessage(p = state.project) {
  const events = state.activity.length ? state.activity : (Array.isArray(p?.activity) ? p.activity : []);
  for (let i = events.length - 1; i >= 0; i--) { const ev = events[i]; if (ev && ev.message && ['stage', 'progress', 'message', 'checkpoint', 'error', 'render', 'artifact', 'project'].includes(ev.type || 'stage')) return ev.message; }
  return '';
}
function statusFallbackText(p) {
  if (!p) return 'Nothing in production yet. Describe an episode to begin.';
  switch (p.status) {
    case 'running': case 'queued': return 'Director is working on your episode…';
    case 'awaiting_checkpoint': return 'Waiting for your checkpoint decision.';
    case 'awaiting_input': return 'The Director has a question for you — reply in chat.';
    case 'completed': return 'Episode ready. Ask for a revision, or export an MP4.';
    case 'interrupted': return 'Production was interrupted. Use Resume to continue from the last completed step.';
    case 'failed': return 'Production stopped with an error. Retry the failed stage or resume.';
    case 'cancelled': return 'Production was stopped. Completed work is kept.';
    default: return 'Send a message to start production.';
  }
}
function failedStage(p) { return (p?.stages || []).find(s => s && s.status === 'failed') || null; }
function errorText(p) {
  const le = p?.lastError;
  const raw = typeof le === 'string' ? le : le?.message || le?.error || failedStage(p)?.error || p?.job?.error || '';
  const msg = typeof raw === 'string' ? raw : raw?.message || '';
  if (!msg && p?.status === 'cancelled') return 'Production was stopped. Completed work is kept — resume to continue from the last completed step.';
  return msg || 'The Director stopped before finishing. Retry the failed stage or resume from the last completed step.';
}
import { renderDebug, bindDebug } from './model-debug.mjs';
import { productionSummary, placeholderCopy } from './production-summary.mjs';
function renderProgress() {
  const p = state.project;
  if ($('debugDialog').open) renderDebug(p);
  const stages = Array.isArray(p?.stages) ? p.stages : [];
  const st = p?.status || 'idle';
  const pill = $('projectStatus');
  // Only fold completed stage history on transition. Polls must not undo a
  // user's expansion, and the status and recovery controls stay outside.
  if (pill.dataset.status !== st || pill.dataset.project !== (p?.id || '')) {
    $('stageDetails').open = st !== 'completed';
    $('activityDetails').open = st !== 'completed';
    pill.dataset.project = p?.id || '';
  }
  pill.textContent = STATUS_LABEL[st] || st; pill.dataset.status = st;
  const latest = latestActivityMessage(p) || statusFallbackText(p);
  $('latestMessage').textContent = latest;
  renderLiveSummary(p);
  const sig = `${p?.id || ''}|${st}|${p?.lastError ? JSON.stringify(p.lastError) : ''}|${stages.map(s => `${s.id}:${s.status}:${s.attempts || 0}:${s.error || ''}`).join(',')}`;
  if (state.keys.stageList !== sig) {
    state.keys.stageList = sig;
    const list = $('stageList');
    list.replaceChildren(...stages.map(s => {
      const row = node('div', 'stageRow');
      row.setAttribute('role', 'listitem');
      row.dataset.status = s.status || 'pending';
      row.dataset.stageId = s.id || '';
      const icon = node('span', 'stIcon', STAGE_ICON[s.status] || '○');
      icon.setAttribute('aria-hidden', 'true');
      const title = node('span', 'stTitle', s.title || STAGE_NAMES[s.id] || humanize(s.id));
      const tail = node('span', 'stAttempts', s.attempts > 1 ? `attempt ${s.attempts}` : '');
      const sr = node('span', 'srOnly', ` — ${s.status || 'pending'}`);
      title.append(sr);
      row.append(icon, title, tail);
      if (s.note) row.append(node('span', 'stNote', s.note));
      if (s.status === 'failed' && s.error) row.append(node('span', 'stNote', typeof s.error === 'string' ? s.error : s.error.message || 'Failed'));
      return row;
    }));
    if (!stages.length) list.append(node('p', 'empty small muted', p ? 'Stages appear as soon as production begins.' : 'Describe an episode in the chat to start production.'));
    // Errors / recovery controls
    const failed = failedStage(p);
    const showError = Boolean(p && ['failed', 'interrupted', 'cancelled'].includes(st));
    $('errorBox').hidden = !showError;
    if (showError) {
      $('errorText').textContent = errorText(p);
      $('retryBtn').hidden = !failed;
      $('retryBtn').textContent = failed ? `Retry ${failed.title || STAGE_NAMES[failed.id] || humanize(failed.id)}` : 'Retry stage';
      $('resumeBtn').textContent = st === 'interrupted' ? 'Resume production' : 'Resume from last step';
    }
  }
}
function renderLiveSummary(p) {
  const active = isJobActive(p);
  const box = $('liveSummary');
  box.hidden = !active;
  clearInterval(state.liveClock);
  if (active) {
    const tick = () => {
      const s = productionSummary(p?.stages, p?.job, Date.now());
      $('liveStage').textContent = s.current || 'Starting…';
      $('liveCount').textContent = [s.total ? `${s.done} of ${s.total} steps` : '', s.elapsed ? `${fmtTime(s.elapsed)} elapsed` : ''].filter(Boolean).join(' · ');
      $('liveBar').hidden = !s.total;
      $('liveBar').max = s.total || 1;
      $('liveBar').value = s.done;
    };
    tick();
    state.liveClock = setInterval(tick, 1000);
  }
  const id = p?.creative?.swarmProductionId;
  const link = $('controlRoomLink');
  link.href = id ? `/observatory.html?productionId=${enc(id)}` : '/observatory.html';
  link.textContent = id ? 'Watch this production in the live control room' : 'Open the live swarm control room';
}
function renderActivity() {
  const events = state.activity;
  const sig = `${events.length}|${events.at(-1)?.seq ?? ''}|${events.at(-1)?.message || ''}`;
  if (state.keys.activity === sig) return;
  state.keys.activity = sig;
  const feed = $('activityFeed');
  $('activityCount').textContent = events.length ? `· ${events.length} event${events.length === 1 ? '' : 's'}` : '';
  if (!events.length) { feed.replaceChildren(node('li', 'empty small muted', 'No activity yet.')); return; }
  const recent = events.slice(-24).reverse();
  feed.replaceChildren(...recent.map(ev => {
    const li = document.createElement('li');
    li.dataset.type = ev.type || 'stage';
    li.append(node('time', '', fmtClock(ev.at || 0)), node('span', '', ev.message || ev.status || ev.type || 'Update'));
    return li;
  }));
}

/* ---------------- rendering: export / renders / links ---------------- */
const mediaUrl = r => r?.url || (state.project ? `/api/creative/projects/${enc(state.project.id)}/media/${enc(r.id)}` : '#');
function renderKind(kind) { return kind === 'preview' ? 'Preview clip' : kind === 'final' ? 'Final render' : kind === 'export' ? 'MP4 export' : humanize(kind || 'render'); }
function pct(v) { const n = Number(v) || 0; return clamp(n <= 1 ? n * 100 : n, 0, 100); }
function verifySummary(r) {
  const m = r?.manifest || {};
  const parts = [];
  const dur = m.duration ?? m.durationSeconds ?? m.episodeDuration ?? m.video?.duration;
  if (Number.isFinite(Number(dur)) && dur !== null && dur !== undefined && dur !== '') parts.push(`duration ${Number(dur).toFixed(1)}s`);
  const audioInfo = m.audio ?? m.hasAudio ?? m.audioCodec ?? m.audioTrack;
  if (audioInfo !== undefined && audioInfo !== null) {
    if (audioInfo === false || audioInfo === 'none') parts.push('no audio track');
    else if (audioInfo === true) parts.push('audio mixed');
    else if (typeof audioInfo === 'string') parts.push(`audio ${audioInfo}`);
    else if (typeof audioInfo === 'object') parts.push(`audio ${audioInfo.codec || audioInfo.codecName || 'mixed'}`);
  }
  const sha = m.sha256 || m.sha || m.file?.sha256 || m.video?.sha256 || m.checksum;
  if (sha) parts.push(`sha256 ${String(sha).slice(0, 12)}…`);
  const verified = m.verified ?? m.verification?.ok;
  if (verified !== undefined) parts.push(verified ? 'verified ✓' : 'not verified');
  return parts.length ? '✓ ' + parts.join(' · ') : '';
}
function doneExport(p = state.project) {
  const list = Array.isArray(p?.renders) ? p.renders.filter(r => r && r.status === 'done' && (r.kind === 'final' || r.kind === 'export')) : [];
  return list.length ? list[list.length - 1] : null;
}
function renderRenders() {
  const p = state.project;
  const renders = Array.isArray(p?.renders) ? p.renders : [];
  const ex = doneExport(p);
  const sig = `${p?.id || ''}|${JSON.stringify(renders)}|${state.videoRenderId || ''}|${state.preferCanvas}`;
  if (state.keys.renders === sig) return;
  state.keys.renders = sig;
  // Decide which video (if any) is shown in the preview screen.
  let wantId = state.videoRenderId;
  if (ex && !wantId && !state.preferCanvas) wantId = ex.id;
  if (wantId && !renders.some(r => r.id === wantId && r.status === 'done')) wantId = ex?.id || null;
  if (wantId !== state.videoRenderId) {
    state.videoRenderId = wantId || null;
    const video = $('renderVideo');
    if (wantId && ex && ex.id === wantId) {
      const url = mediaUrl(ex);
      if (video.dataset.renderId !== ex.id) { video.dataset.renderId = ex.id; video.src = url; }
    } else if (!wantId) { try { video.pause(); } catch { /* ignore */ } video.removeAttribute('src'); video.dataset.renderId = ''; if (player.playing) { /* keep canvas playing state */ } }
    updatePreviewVisibility(); updatePlayButton(); drawPreview();
  }
  const list = $('renderList');
  list.replaceChildren();
  $('renderEmpty').hidden = renders.length > 0;
  const ordered = renders.slice().reverse();
  for (const r of ordered) {
    const item = node('div', 'renderItem');
    item.dataset.renderId = r.id || ''; item.dataset.status = r.status || '';
    const head = node('div', 'rHead');
    head.append(node('strong', '', renderKind(r.kind)));
    const pill = node('span', 'statusPill', STATUS_LABEL[r.status] || r.status || 'queued');
    pill.dataset.status = r.status || 'queued'; pill.style.fontSize = '10px';
    head.append(pill);
    item.append(head);
    const opt = r.options || {};
    const metaBits = [opt.preset, opt.fps ? `${opt.fps} fps` : '', r.finishedAt ? fmtRel(r.finishedAt) : r.createdAt ? `started ${fmtRel(r.createdAt)}` : ''].filter(Boolean);
    if (metaBits.length) item.append(node('div', 'rMeta', metaBits.join(' · ')));
    if (['queued', 'running'].includes(r.status)) {
      const bar = node('div', 'progressBar'); bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100'); bar.setAttribute('aria-valuenow', String(Math.round(pct(r.progress))));
      const fill = document.createElement('span'); fill.style.width = `${pct(r.progress)}%`; bar.append(fill);
      item.append(bar, node('div', 'rMeta', r.status === 'queued' ? 'Queued for the render worker…' : `Rendering… ${Math.round(pct(r.progress))}%`));
    }
    if (r.status === 'failed') {
      const msg = typeof r.error === 'string' ? r.error : r.error?.message || 'The render failed. Try again.';
      item.append(node('div', 'rMeta', msg));
    }
    if (r.status === 'done') {
      const links = node('div', 'rLinks');
      const dl = node('a', '', r.kind === 'preview' ? 'Download preview (MP4)' : 'Download MP4');
      dl.href = mediaUrl(r); dl.setAttribute('download', `${(p?.title || 'episode').replace(/[^\w-]+/g, '-').slice(0, 40) || 'episode'}-${r.kind || 'export'}-${r.id || 'render'}.mp4`);
      links.append(dl);
      const showing = state.videoRenderId === r.id && !state.preferCanvas;
      if (r.kind === 'final' || r.kind === 'export') {
        const toggle = button(showing ? 'Show live preview' : 'Show MP4 in preview');
        toggle.addEventListener('click', () => {
          if (showing) { state.preferCanvas = true; state.videoRenderId = null; }
          else { state.preferCanvas = false; state.videoRenderId = r.id; }
          renderRenders(); renderComposerState();
        });
        links.append(toggle);
      } else {
        const open = node('a', '', 'Open preview'); open.href = mediaUrl(r); open.target = '_blank'; open.rel = 'noopener';
        links.append(open);
      }
      item.append(links);
      const v = verifySummary(r); if (v) item.append(node('div', 'verify', v));
    }
    list.append(item);
  }
  const done = renders.find(r => r.status === 'done' && (r.kind === 'final' || r.kind === 'export'));
  const busy = renders.find(r => ['queued', 'running'].includes(r.status));
  $('exportSummary').textContent = busy ? `${renderKind(busy.kind)} ${Math.round(pct(busy.progress))}%` : done ? 'MP4 ready' : renders.length ? 'No finished MP4 yet' : '';
}
function renderLinks() {
  const p = state.project;
  const hasEp = Boolean(p?.episodeId || p?.episode);
  const epub = p?.episodeId || p?.episode?.id || '';
  const setLink = (el, href, enabled) => {
    el.setAttribute('aria-disabled', String(!enabled));
    if (enabled) { el.href = href; el.removeAttribute('tabindex'); } else { el.href = '#'; el.tabIndex = -1; }
  };
  setLink($('captionsLink'), p ? `/api/creative/projects/${enc(p.id)}/captions.srt` : '#', hasEp);
  setLink($('packageLink'), p ? `/api/creative/projects/${enc(p.id)}/package` : '#', hasEp);
  setLink($('publishLink'), p ? `/publish.html?project=${enc(p.id)}&episodeId=${enc(epub || '')}&return=${encodeURIComponent('/create.html')}` : '#', Boolean(p));
  setLink($('advancedEditorLink'), `/produce.html?episodeId=${enc(epub || '')}${p?.id ? `&project=${enc(p.id)}` : ''}`, hasEp && Boolean(epub));
  const previewBusy = Boolean(p?.renders?.some(r => r?.kind === 'preview' && ['queued', 'running'].includes(r.status)));
  $('renderPreviewBtn').disabled = !hasEp || !p || isJobActive() || previewBusy;
  $('renderPreviewBtn').title = previewBusy ? 'A preview clip is already rendering' : '';
  $('renderFinalBtn').disabled = !hasEp || !p || isJobActive() || hasActiveRender();
}
function renderSchedule() {
  const p = state.project;
  const show = Boolean(p && state.stations.length);
  $('scheduleRow').hidden = !show;
  if (!show) return;
  const sel = $('scheduleStation');
  if (sel.dataset.sig !== state.stations.map(s => s.id + s.name).join('|')) {
    sel.dataset.sig = state.stations.map(s => s.id + s.name).join('|');
    sel.replaceChildren(...state.stations.map(s => new Option(`${s.number ? s.number + ' · ' : ''}${s.name}`, s.id)));
  }
  $('scheduleAddBtn').disabled = !p.episode || isJobActive();
}

/* ---------------- rendering: versions / assets / usage / advanced ---------------- */
function versionIndex(p = state.project) {
  const versions = Array.isArray(p?.versions) ? p.versions : [];
  if (!versions.length) return -1;
  const i = Number.isInteger(p.versionIndex) ? p.versionIndex : versions.length - 1;
  return clamp(i, 0, versions.length - 1);
}
function renderVersions() {
  const p = state.project;
  const versions = Array.isArray(p?.versions) ? p.versions : [];
  const vi = versionIndex(p);
  const busy = state.sending || isJobActive();
  const sig = `${p?.id || ''}|${vi}|${busy}|${versions.map(v => `${v.id}:${v.label}:${v.reason || ''}:${v.at || ''}`).join(',')}`;
  if (state.keys.versions === sig) return;
  state.keys.versions = sig;
  $('versionSummary').textContent = versions.length ? `${vi + 1} of ${versions.length}` : '';
  $('versionEmpty').hidden = versions.length > 0;
  const list = $('versionList');
  list.replaceChildren(...versions.map((v, i) => {
    const li = document.createElement('li');
    const current = i === vi;
    if (current) li.classList.add('current');
    const info = node('div', 'vInfo');
    info.append(node('strong', '', v.label || `Version ${i + 1}`));
    info.append(node('small', '', [current ? 'Current' : `#${i + 1}`, v.reason, v.at ? fmtRel(v.at) : ''].filter(Boolean).join(' · ')));
    li.append(info);
    if (current) { const b = node('span', 'badge', 'Current'); li.append(b); }
    else { const b = button('Restore', '', `Restore version "${v.label || i + 1}"`); b.disabled = busy; b.addEventListener('click', () => goToVersion(i)); li.append(b); }
    return li;
  }));
}
function assetList(p = state.project) {
  const out = []; const seen = new Set();
  const push = (raw, fallbackId) => {
    if (!raw) return;
    const a = typeof raw === 'string' ? { name: raw } : raw;
    if (typeof a !== 'object') return;
    const id = String(a.id ?? a.assetId ?? a.slug ?? fallbackId);
    if (seen.has(id)) return; seen.add(id);
    out.push({ id, name: a.name || a.label || a.title || a.description || humanize(a.kind || a.type || 'asset'), kind: String(a.kind || a.type || a.role || 'asset'), description: a.description || a.url || a.file || a.status || '', thumb: a.previewUrl || a.thumbnail || a.thumbnailUrl || a.image || a.preview || a.url || '' });
  };
  const res = p?.creative?.resources;
  if (Array.isArray(res)) res.forEach((a, i) => push(a, `asset-${i}`));
  else if (res && typeof res === 'object') Object.entries(res).forEach(([k, v]) => { if (Array.isArray(v)) v.forEach((a, i) => push(a, `${k}-${i}`)); else push(v, k); });
  if (Array.isArray(p?.creative?.assets)) p.creative.assets.forEach((a, i) => push(a, `asset-${i}`));
  if (Array.isArray(p?.creative?.props)) p.creative.props.forEach((a, i) => push({ kind: 'prop', ...a }, `prop-${i}`));
  return out.slice(0, 24);
}
function renderAssets() {
  const p = state.project, list = assetList(p);
  const sig = `${p?.id || ''}|${JSON.stringify(list)}|${contextKey()}`;
  if (state.keys.assets === sig) return;
  state.keys.assets = sig;
  $('assetEmpty').hidden = list.length > 0;
  $('assetCount').textContent = list.length ? `${list.length} item${list.length === 1 ? '' : 's'}` : '';
  const grid = $('assetGrid');
  grid.replaceChildren(...list.map(a => {
    const attached = hasContext('asset', a.id);
    const card = button('', `assetCard${attached ? ' attached' : ''}`);
    card.title = `Attach ${a.name} as context for your next message`;
    card.setAttribute('aria-pressed', String(attached));
    const thumb = node('span', 'assetThumb', a.kind.slice(0, 4));
    if (a.thumb && /^(https?:|\/|data:image)/.test(String(a.thumb))) { const img = document.createElement('img'); img.alt = ''; img.src = a.thumb; img.addEventListener('error', () => img.remove()); thumb.append(img); }
    const info = node('span', 'assetInfo');
    info.append(node('strong', '', a.name));
    if (a.kind || a.description) info.append(node('small', '', [a.kind, a.description].filter(Boolean).join(' · ').slice(0, 60)));
    card.append(thumb, info);
    card.addEventListener('click', () => addContext({ kind: 'asset', id: a.id, label: a.name }));
    return card;
  }));
}
function renderUsage() {
  const p = state.project, eff = effectiveProvider();
  const u = p?.usage || {};
  const calls = Number(u.calls) || 0;
  const cost = Number(u.costUsd) || 0;
  const modelName = p?.provider?.kind === 'mock' ? 'Built-in demo writer (mock)' : (u.model || p?.provider?.model || eff.model?.name || '—');
  const parts = [`Model: ${modelName}`, `Calls: ${calls}`];
  if (u.inputTokens || u.outputTokens) parts.push(`Tokens: ${Number(u.inputTokens) || 0} in / ${Number(u.outputTokens) || 0} out`);
  parts.push(`Est. cost: $${cost.toFixed(4)}`);
  if (p) parts.push(`Status: ${STATUS_LABEL[p.status] || p.status || '—'}`);
  $('usageLine').textContent = parts.join(' · ');
}
function renderAdvanced() {
  const p = state.project;
  const routing = p?.provider?.routing && Object.keys(p.provider.routing).length ? p.provider.routing : (p?.provider ? { mode: 'single-model', model: p.provider.kind === 'mock' ? 'built-in demo writer (mock)' : p.provider.model || 'auto' } : {});
  const budgets = p?.provider?.budgets || {};
  const sig = `${p?.id || ''}|${JSON.stringify(routing)}|${JSON.stringify(budgets)}|${(p?.stages || []).length}|${state.activity.length}|${p?.updatedAt || ''}`;
  if (state.keys.advanced === sig) return;
  state.keys.advanced = sig;
  $('advRouting').textContent = JSON.stringify(routing, null, 2);
  $('advBudgets').replaceChildren(...(Object.keys(budgets).length ? Object.entries(budgets).map(([k, v]) => node('li', '', `${humanize(k)}: ${typeof v === 'object' ? JSON.stringify(v) : v}`)) : [node('li', '', 'Budgets apply when a production starts.')]));
  $('advStages').textContent = JSON.stringify((p?.stages || []).map(s => ({ id: s.id, status: s.status, attempts: s.attempts, error: s.error || null, note: s.note || '' })), null, 1);
  $('advActivity').textContent = JSON.stringify(state.activity.slice(-20).map(e => ({ seq: e.seq, at: e.at, type: e.type, stage: e.stage, status: e.status, message: e.message })), null, 1);
}

/* ---------------- preview metadata ---------------- */
function renderPreviewMeta() {
  const p = state.project, ep = state.ep;
  $('mockBadge').hidden = !(ep ? p?.provider?.kind === 'mock' || mockActive() : mockActive());
  const ph = $('screenPlaceholder');
  const [heading, detail] = placeholderCopy(p, { error: p?.status === 'failed' ? errorText(p) : '', latest: latestActivityMessage(p) });
  ph.querySelector('strong').textContent = heading;
  ph.querySelector('span').textContent = detail;
  if (!ep || !state.timeline.scenes.length) {
    const title = p?.status && p.status !== 'idle' ? (p.title || 'Untitled project') : 'No episode yet';
    $('previewTitle').textContent = title;
    $('previewSub').textContent = p?.title ? 'The live preview appears as soon as the first cut is built.' : 'Your live preview, storyboard and timeline appear here as the Director works.';
    return;
  }
  $('previewTitle').textContent = ep.title || p.title || 'Untitled episode';
  const bits = [ep.kind && humanize(ep.kind), `${state.timeline.scenes.length} scene${state.timeline.scenes.length === 1 ? '' : 's'}`, `${fmtTime(state.timeline.total)} runtime`];
  if (p.episodeId) bits.push(`episode ${p.episodeId}`);
  if (p.episodeRevision) bits.push(`rev ${String(p.episodeRevision).slice(0, 12)}`);
  $('previewSub').textContent = bits.join(' · ');
}
function renderAll() {
  $('sceneCastBtn').hidden = !state.project?.episode?.stage?.actors?.length;
  $('sceneCastBtn').disabled = isJobActive() || state.project?.status !== 'completed';
  $('clearDirectorChat').disabled = isJobActive() || state.sending;
  renderHeader(); renderMode(); renderBanner(); renderModelSummary();
  renderMessages(); renderContext(); renderCheckpoint(); renderComposerState();
  renderPreviewMeta(); renderStoryboard(); renderTimeline(); renderSceneDetail(); renderCast();
  renderProgress(); renderActivity(); renderRenders(); renderLinks(); renderSchedule();
  renderVersions(); renderAssets(); renderUsage(); renderAdvanced(); renderPollNote();
  updateTransport(); updatePlayButton();
}

/* ---------------- actions ---------------- */
function scrollMessages() { const box = $('messages'); box.scrollTop = box.scrollHeight; }
async function sendMessage(textArg) {
  if (state.sending) return;
  const input = $('composerInput');
  const text = String(textArg ?? input.value).trim();
  if (!text) { input.focus(); return; }
  const eff = effectiveProvider();
  if (eff.kind !== 'mock' && !eff.ready) {
    toast('Choose an AI model or the demo writer first.', true);
    openSetup('No AI model is ready yet. Pick an AI model from Settings, or use the built-in demo writer (labelled mock).');
    return;
  }
  state.sending = true;
  state.optimistic = { text, at: Date.now(), selection: Object.keys(selectionPayload()).length ? selectionPayload() : undefined };
  renderMessages(); renderComposerState();
  scrollMessages();
  try {
    if (!state.project) await createProject();
    else {
      const k = state.project.provider?.kind;
      if (eff.kind === 'mock' && k !== 'mock') await patchProject({ provider: { kind: 'mock' } });
      else if (eff.kind === 'model' && eff.model && (k !== 'model' || state.project.provider?.model !== eff.model.id)) await patchProject({ provider: { kind: 'model', model: eff.model.id } });
    }
    if (!state.optimistic) state.optimistic = { text, at: Date.now() };
    const selection = selectionPayload();
    const body = { text, requestId: (crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2)}`) };
    if (Object.keys(selection).length) body.selection = selection;
    const res = await api(projectPath('/messages'), { method: 'POST', body });
    input.value = '';
    state.context = [];
    if (res?.project) applyProject(res.project);
    state.sending = false;
    if (state.project) saveLocal('lastProject', state.project.id);
    schedulePoll(250);
    refreshProjects();
  } catch (err) {
    state.sending = false; state.optimistic = null;
    toast(`Could not send: ${err.message}`, true);
  }
  renderAll();
}
async function cancelJob() {
  if (!state.project || state.sending) return;
  try {
    const p = await api(projectPath('/cancel'), { method: 'POST', body: {} });
    applyProject(p?.project || p);
    state.activity.push({ seq: state.activitySeq + 1, at: Date.now(), type: 'project', status: 'cancelled', message: 'Production stopped. Completed work is kept.' });
    renderAll();
    toast('Production stopped. Completed work is kept.');
  } catch (err) { toast(`Could not stop: ${err.message}`, true); }
}
async function resumeOrRetry(kind) {
  if (!state.project || state.sending) return;
  const failed = failedStage(state.project);
  try {
    let p;
    if (kind === 'retry' && failed) p = await api(projectPath('/retry'), { method: 'POST', body: { stage: failed.id } });
    else p = await api(projectPath('/resume'), { method: 'POST', body: failed && kind !== 'resume' ? { stage: failed.id } : {} });
    applyProject(p?.project || p);
    schedulePoll(300);
    toast(kind === 'retry' && failed ? 'Retrying the failed stage…' : 'Resuming production…');
  } catch (err) { toast(`Could not resume: ${err.message}`, true); }
}
async function checkpointAction(action) {
  const id = state.pendingCheckpoint;
  if (!id || !state.project || state.sending) return;
  const feedbackEl = $('checkpointFeedback');
  const feedback = feedbackEl.value.trim();
  if (action === 'change' && !feedback) { feedbackEl.focus(); toast('Describe what should change first.', true); return; }
  if (action === 'change' && feedback.length < 2) return;
  state.sending = true; renderCheckpoint(); renderComposerState();
  try {
    const body = { id, action };
    if (feedback) body.feedback = feedback;
    const p = await api(projectPath('/checkpoint'), { method: 'POST', body });
    feedbackEl.value = '';
    applyProject(p?.project || p);
    schedulePoll(300);
    toast(action === 'approve' ? 'Checkpoint approved — continuing.' : action === 'skip' ? 'Checkpoint skipped — continuing.' : 'Changes requested — the Director will revise.');
  } catch (err) { toast(`Checkpoint failed: ${err.message}`, true); }
  state.sending = false; renderAll();
}
async function setMode(mode) {
  if (!MODES[mode]) return;
  state.mode = mode; saveLocal('mode', mode); renderMode();
  if (!state.project) return;
  try {
    const p = await api(projectPath(), { method: 'PATCH', body: { mode } });
    applyProject(p);
    schedulePoll(isJobActive(p) ? 300 : 0);
    toast(`Mode switched to ${MODES[mode].label}.`);
  } catch (err) { toast(`Could not switch mode: ${err.message}`, true); }
}
async function newProject() {
  if (state.sending) return;
  try {
    await createProject();
    $('composerInput').focus();
    $('composerInput').value = '';
    $('composerInput').dispatchEvent(new Event('input'));
    toast('New project ready — describe your episode.');
  } catch (err) { toast(`Could not create a project: ${err.message}`, true); }
}
async function undoRedo(kind) {
  if (!state.project || state.sending || isJobActive()) return;
  try {
    const res = await api(projectPath(`/${kind}`), { method: 'POST', body: {} });
    if (res?.project) applyProject(res.project);
    toast(res?.message || (kind === 'undo' ? 'Restored the previous version.' : 'Re-applied the next version.'));
  } catch (err) { toast(err.status === 409 ? `Not changed: ${err.message}` : `Could not ${kind}: ${err.message}`, true); }
}
async function goToVersion(target) {
  if (!state.project || state.sending || isJobActive()) return;
  let guard = 0;
  try {
    while (versionIndex() !== target && guard++ < 40) {
      const kind = versionIndex() > target ? 'undo' : 'redo';
      const res = await api(projectPath(`/${kind}`), { method: 'POST', body: {} });
      const before = versionIndex();
      if (res?.project) applyProject(res.project);
      if (versionIndex() === before) break;
    }
    const v = state.project?.versions?.[versionIndex()];
    toast(`Restored “${v?.label || 'version'}”.`);
  } catch (err) { toast(`Could not restore that version: ${err.message}`, true); }
}
async function saveVersion(labelOverride) {
  if (!state.project || state.sending) return;
  if (!state.project.episode) { toast('Produce an episode before saving a version.', true); return; }
  const input = $('versionLabel');
  const label = String(labelOverride ?? input.value).trim() || `Version ${(state.project.versions?.length || 0) + 1}`;
  try {
    const res = await api(projectPath('/versions'), { method: 'POST', body: { label } });
    if (res?.project) applyProject(res.project);
    else if (res?.id === state.project?.id && Array.isArray(res?.versions)) applyProject(res);
    else if (res?.version && state.project) { state.project.versions = [...(state.project.versions || []), res.version]; state.project.versionIndex = state.project.versions.length - 1; renderAll(); }
    input.value = '';
    toast(`Saved version “${label}”.`);
  } catch (err) { toast(`Could not save version: ${err.message}`, true); }
}
async function duplicateProject(variation) {
  if (!state.project || state.sending) return;
  try {
    const res = await api(projectPath('/duplicate'), { method: 'POST', body: { variation } });
    const p = res?.project || res;
    await refreshProjects();
    if (p?.id) await loadProject(p.id);
    schedulePoll(300);
    toast(variation ? 'Variation queued with the same cast and universe.' : 'Project duplicated.');
  } catch (err) { toast(`Could not duplicate: ${err.message}`, true); }
}
async function requestRender(kind) {
  if (!state.project || state.sending) return;
  if (!state.project.episode) { toast('Produce an episode before rendering.', true); return; }
  const preset = $('exportPreset').value;
  const fps = kind === 'preview' ? 12 : Number($('exportFps').value) || 12;
  const body = kind === 'preview' ? { kind: 'preview', preset: '720p', fps: 12 } : { kind: 'export', preset, fps };
  body.sfxEnabled = $('sfxToggle') ? $('sfxToggle').checked : true;
  body.musicEnabled = $('musicToggle') ? $('musicToggle').checked : true;
  body.voiceEnabled = false;
  try {
    const res = await api(projectPath('/render'), { method: 'POST', body });
    if (res?.project) applyProject(res.project);
    schedulePoll(300);
    toast(kind === 'preview' ? 'Preview clip queued.' : 'MP4 export queued.');
  } catch (err) { toast(`Could not start render: ${err.message}`, true); }
}
async function addToSchedule() {
  if (!state.project || !state.project.episode) { toast('Produce an episode before scheduling.', true); return; }
  const stationId = $('scheduleStation').value;
  if (!stationId) return;
  try {
    const res = await api(projectPath('/schedule'), { method: 'POST', body: { stationId, action: 'add' } });
    if (res?.project) applyProject(res.project);
    const st = state.stations.find(s => s.id === stationId);
    toast(`Added to ${st?.name || 'the station'} rotation. Use Publish to schedule a specific time.`);
  } catch (err) { toast(`Could not add to rotation: ${err.message}`, true); }
}
function selectScene(id, { attach = false, jump = false } = {}) {
  state.selectedSceneId = id;
  if (window.RizzShell && state.project?.id) { try { window.RizzShell.setContext({ sceneId: id || '' }); } catch { /* non-blocking */ } }
  if (attach) {
    const s = state.timeline.scenes.find(x => x.id === id);
    addContext({ kind: 'scene', id, label: `Scene ${s ? s.index + 1 : ''}: ${s?.title || id}`.replace('  ', ' ') });
  }
  if (jump) {
    const s = state.timeline.scenes.find(x => x.id === id);
    if (s) { player.t = clamp(s.start + 0.001, 0, Math.max(0, player.duration - 0.001)); player.last = 0; if (state.videoRenderId && !state.preferCanvas) { /* keep video */ } }
    updateTransport(); drawPreview();
  }
  markSelectedScene(); renderSceneDetail(); renderStoryboard(); renderTimeline();
}
function stepScene(delta) {
  const scenes = state.timeline.scenes;
  if (!scenes.length) return;
  let i = scenes.findIndex(s => player.t >= s.start && player.t < s.end);
  if (i < 0) i = 0;
  const next = scenes[clamp(i + delta, 0, scenes.length - 1)];
  selectScene(next.id, { attach: false, jump: true });
}

/* ---------------- setup modal ---------------- */
function renderSetupStatus() {
  const el = $('setupStatus');
  const eff = effectiveProvider();
  el.classList.remove('ready', 'notready');
  if (eff.kind === 'mock') { el.textContent = 'Current writer: Built-in demo writer (mock) — no AI model calls. Choosing a model below switches to that model.'; return; }
  if (eff.ready) { el.textContent = `Current model: ${eff.model.name} · ${eff.model.providerName} · ready.`; el.classList.add('ready'); return; }
  el.textContent = 'No model ready. Configure one in Settings or use the demo writer below.'; el.classList.add('notready');
}
function fillModelOptions(providerId, selectedId) {
  const sel = $('setupModel');
  const models = catalogModels().filter(m => m.provider === providerId).sort((a, b) => Number(b.recommended) - Number(a.recommended));
  const sig = providerId + '|' + JSON.stringify(models.map(m => [m.id, m.name, m.configured, m.price, m.recommended]));
  if (sel.dataset.sig !== sig) {
    sel.dataset.sig = sig;
    sel.replaceChildren(...models.map(m => new Option(`${m.name}${m.recommended ? ' ★ recommended' : ''} — ${m.price || 'price not listed'}${m.configured ? '' : ' · needs key'}`, m.id)));
  }
  if (selectedId && models.some(m => m.id === selectedId)) sel.value = selectedId;
  else if (models.length && !models.some(m => m.id === sel.value)) sel.value = models[0].id;
  if (!models.length) sel.value = '';
  updateSetupInfo();
}
function updateSetupInfo() {
  const modelId = $('setupModel').value;
  const m = catalogModels().find(x => x.id === modelId);
  const pmap = catalogProviders();
  $('setupBaseUrl').disabled = !m || m.provider.startsWith('custom-');
  $('setupKey').disabled = $('setupBaseUrl').disabled;
  if (!m) {
    $('setupModelInfo').textContent = pmap.has($('setupProvider').value) ? `${pmap.get($('setupProvider').value).name} has no listed models here. Manage endpoints in Settings, or pick another provider.` : 'No models are listed. Refresh status or manage endpoints in Settings.';
    return;
  }
  const f = m.features || {};
  const feat = [];
  if ('structured' in f) feat.push(`structured output ${f.structured ? '✓' : '–'}`);
  if ('tools' in f) feat.push(`tool calls ${f.tools ? '✓' : '–'}`);
  if ('vision' in f) feat.push(`vision ${f.vision ? '✓' : '–'}`);
  if (f.contextTokens) feat.push(`context ${Math.round(Number(f.contextTokens) / 1000)}k tokens`);
  const parts = [m.configured ? '✓ Configured and ready' : '✗ Needs an API key', m.providerName, m.price || 'price not listed'];
  if (feat.length) parts.push(feat.join(', '));
  if (m.recommended) parts.push('Recommended');
  $('setupModelInfo').textContent = parts.join(' · ');
}
function populateSetup({ preferModel = null } = {}) {
  if (!state.providers) return;
  const models = catalogModels(), pmap = catalogProviders();
  const provSel = $('setupProvider');
  const providerIds = [...new Set([...models.map(m => m.provider), ...pmap.keys()])];
  const eff = effectiveProvider();
  let modelId = preferModel || (eff.kind === 'model' ? eff.modelId : null) || state.providers.default || state.providers.selected || models[0]?.id || '';
  let model = models.find(m => m.id === modelId) || models.find(m => m.modelId === modelId) || null;
  let providerId = model?.provider || providerIds[0] || '';
  const sig = JSON.stringify(providerIds.map(id => [id, pmap.get(id)?.name || id, Boolean(pmap.get(id)?.configured)]));
  if (provSel.dataset.sig !== sig || !provSel.options.length) {
    provSel.dataset.sig = sig;
    const prev = provSel.value;
    provSel.replaceChildren(...providerIds.map(id => new Option(`${pmap.get(id)?.name || id}${pmap.get(id)?.configured ? ' · configured' : ''}`, id)));
    if (!preferModel && prev && providerIds.includes(prev)) providerId = prev;
  } else if (provSel.value && providerIds.includes(provSel.value) && !preferModel) providerId = provSel.value;
  provSel.value = providerId;
  fillModelOptions(providerId, model?.id || null);
  renderSetupStatus();
}
function openSetup(message = '') {
  $('setupMessage').textContent = message;
  populateSetup();
  const dlg = $('setupDialog');
  if (!dlg.open) { try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); } }
  setTimeout(() => { try { $('setupProvider').focus(); } catch { /* ignore */ } }, 30);
}
function closeSetup() { const dlg = $('setupDialog'); if (dlg.open) dlg.close(); }
function clearSetupCredentials() {
  $('setupKey').value = '';
  $('setupBaseUrl').value = '';
}
async function applyMock() {
  state.providerChoice = { kind: 'mock' }; saveLocal('providerChoice', state.providerChoice);
  try {
    if (state.project && state.project.provider?.kind !== 'mock') await patchProject({ provider: { kind: 'mock' } });
    closeSetup();
    toast('Demo writer selected (mock, no AI model). Every screen labels it mock.');
  } catch (err) { toast(`Could not switch to the demo writer: ${err.message}`, true); }
  renderAll();
}
async function saveSetupModel() {
  const id = $('setupModel').value;
  let model = catalogModels().find(m => m.id === id);
  if (!model) { $('setupMessage').textContent = 'Select a model first.'; return; }
  const base = $('setupBaseUrl').value.trim(), key = $('setupKey').value.trim();
  if ((key || base) && !model.provider.startsWith('custom-')) {
    if (base && !/^https?:\/\//i.test(base)) { $('setupMessage').textContent = 'Base URL must start with http:// or https://.'; return; }
    const body = {};
    if (key) body.providerKeys = { [model.provider]: key };
    if (base) body.providerBaseUrls = { [model.provider]: base };
    try {
      await api('/api/settings', { method: 'PUT', body });
      clearSetupCredentials();
      await refreshCatalog();
      populateSetup({ preferModel: id });
      model = catalogModels().find(m => m.id === id);
    } catch (err) { $('setupMessage').textContent = `Could not save provider: ${err.message}`; return; }
  }
  if (!modelReady(model)) {
    $('setupMessage').textContent = 'Configure this model in Settings, then refresh readiness.';
    return;
  }
  const provider = { kind: 'model', model: model.id };
  try {
    if (state.project) await patchProject({ provider });
    state.providerChoice = provider;
    saveLocal('providerChoice', provider);
    closeSetup();
    renderAll();
    toast(`Using ${model.name} (${model.providerName}).`);
  } catch (err) { $('setupMessage').textContent = `Could not switch: ${err.message}`; }
}
async function testReadiness() {
  $('setupMessage').textContent = 'Checking provider readiness…';
  const preferModel = $('setupModel').value;
  await refreshCatalog();
  populateSetup({ preferModel });
  $('setupMessage').textContent = modelReady(catalogModels().find(m => m.id === preferModel))
    ? 'Model is configured and ready.' : 'Model is not configured. Enter a key or check global provider settings.';
  renderAll();
}
async function saveCustomEndpoint() {
  const name = $('customName').value.trim(), baseUrl = $('customBaseUrl').value.trim().replace(/\/+$/, '');
  const models = $('customModels').value.split(',').map(s => s.trim()).filter(Boolean);
  const message = $('setupMessage');
  if (!name) { message.textContent = 'Enter a name.'; return; }
  if (!/^https?:\/\//i.test(baseUrl)) { message.textContent = 'Base URL must start with http:// or https://.'; return; }
  if (!models.length) { message.textContent = 'Enter at least one model ID.'; return; }
  $('customSaveBtn').disabled = true;
  try {
    // The settings API replaces the entire list. Read the current entries first
    // and preserve masked keys, just as the global Settings form does.
    const settings = await api('/api/settings');
    const id = 'ep_' + Math.random().toString(36).slice(2, 10);
    const entry = { id, name, baseUrl, models, apiKey: $('customKey').value.trim() };
    await api('/api/settings', { method: 'PUT', body: { customEndpoints: [...(settings.customEndpoints || []), entry] } });
    for (const field of ['customKey', 'customName', 'customBaseUrl', 'customModels']) $(field).value = '';
    clearSetupCredentials();
    await refreshCatalog();
    populateSetup({ preferModel: `custom-${id}:${models[0]}` });
    message.textContent = 'Endpoint added to global models. Select a model to use it.';
  } catch (err) { message.textContent = `Could not add endpoint: ${err.message}`; }
  finally { $('customSaveBtn').disabled = false; }
}

/* ---------------- event wiring ---------------- */
function bindEvents() {
  bindLayout();
  // Mode selector (radio group with roving tabindex)
  const modeSwitch = $('modeSwitch');
  for (const mode of MODE_ORDER) $('compactMode').add(new Option(MODES[mode].label, mode));
  $('compactMode').addEventListener('change', e => setMode(e.target.value));
  modeSwitch.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  modeSwitch.addEventListener('keydown', e => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    let i = MODE_ORDER.indexOf(state.mode);
    if (e.key === 'Home') i = 0; else if (e.key === 'End') i = MODE_ORDER.length - 1; else i = (i + keys[e.key] + MODE_ORDER.length) % MODE_ORDER.length;
    const mode = MODE_ORDER[i];
    $(`mode-${mode}`).focus();
    setMode(mode);
  });
  // Projects
  $('projectPick').addEventListener('change', e => { if (e.target.value && e.target.value !== state.project?.id) loadProject(e.target.value); });
  $('newProjectBtn').addEventListener('click', newProject);
  $('openSetupBtn').addEventListener('click', () => openSetup());
  $('bannerSetupBtn').addEventListener('click', () => openSetup());
  $('bannerMockBtn').addEventListener('click', applyMock);
  // Chat
  $('exampleChips').addEventListener('click', e => { const b = e.target.closest('.exampleChip'); if (b) sendMessage(b.dataset.prompt || b.textContent); });
  $('sendBtn').addEventListener('click', () => sendMessage());
  $('stopBtn').addEventListener('click', cancelJob);
  $('composerInput').addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendMessage(); return; }
    if (e.key === 'Enter' && !e.shiftKey && !e.altKey) { e.preventDefault(); sendMessage(); }
  });
  $('undoBtn').addEventListener('click', () => undoRedo('undo'));
  $('redoBtn').addEventListener('click', () => undoRedo('redo'));
  $('saveVersionBtn').addEventListener('click', () => saveVersion());
  $('saveVersionBtn2').addEventListener('click', () => saveVersion());
  $('duplicateBtn').addEventListener('click', () => duplicateProject(false));
  $('variationBtn').addEventListener('click', () => duplicateProject(true));
  $('checkpointApprove').addEventListener('click', () => checkpointAction('approve'));
  $('checkpointChange').addEventListener('click', () => checkpointAction('change'));
  $('checkpointSkip').addEventListener('click', () => checkpointAction('skip'));
  // Preview transport
  $('playBtn').addEventListener('click', () => setPlaying(!player.playing));
  $('prevSceneBtn').addEventListener('click', () => stepScene(-1));
  $('nextSceneBtn').addEventListener('click', () => stepScene(1));
  $('scrub').addEventListener('input', e => {
    player.t = clamp(Number(e.target.value) || 0, 0, player.duration); player.last = 0;
    updateTransport(); drawPreview();
    const sc = sceneAt(player.t);
    if (sc && sc.id !== state.selectedSceneId) { state.selectedSceneId = sc.id; markSelectedScene(); renderSceneDetail(); renderStoryboard(); }
  });
  $('soundBtn').addEventListener('click', async () => {
    const btn = $('soundBtn');
    if (!player.soundOn) {
      const ok = await enableAudio();
      if (!ok) { toast('Sound cues are unavailable here — preview continues silently.', true); return; }
      player.soundOn = true;
    } else { player.soundOn = false; }
    btn.setAttribute('aria-pressed', String(player.soundOn));
    btn.textContent = player.soundOn ? 'Sound on' : 'Sound off';
    syncSound();
  });
  const previewPlayer = $('previewPlayer');
  document.addEventListener('fullscreenchange', () => {
    const active = document.fullscreenElement === previewPlayer;
    $('fullscreenBtn').setAttribute('aria-pressed', String(active));
    $('fullscreenBtn').title = active ? 'Exit fullscreen preview' : 'Fullscreen preview';
  });
  $('fullscreenBtn').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (previewPlayer.requestFullscreen && document.fullscreenEnabled) await previewPlayer.requestFullscreen();
      else if (!focused) $('focusBtn').click();
      else toast('Fullscreen is not supported by this browser.', true);
    } catch { toast('Fullscreen is not available here.', true); }
  });
  const video = $('renderVideo');
  video.addEventListener('play', updatePlayButton);
  video.addEventListener('pause', updatePlayButton);
  video.addEventListener('ended', updatePlayButton);
  video.addEventListener('error', () => {
    if (!video.getAttribute('src')) return;
    state.preferCanvas = true; state.videoRenderId = null;
    try { video.removeAttribute('src'); video.dataset.renderId = ''; } catch { /* ignore */ }
    toast('The MP4 preview could not load in this browser — showing the live canvas instead. Use Download for the file.', true);
    renderRenders(); renderComposerState(); drawPreview();
  });
  // Export
  $('renderPreviewBtn').addEventListener('click', () => requestRender('preview'));
  $('renderFinalBtn').addEventListener('click', () => requestRender('export'));
  bindDebug(() => state.project);
  $('scheduleAddBtn').addEventListener('click', addToSchedule);
  $('clearDirectorChat').addEventListener('click', async () => {
    const project = state.project;
    if (isJobActive() || state.sending) return;
    if (!confirm('Clear this conversation and draft message? The episode, brief and saved versions will stay.')) return;
    try {
      if (project?.messages?.length) {
        const updated = await api(projectPath('/messages/clear'), {method:'POST',body:{lastMessageId:project.messages.at(-1).id}});
        if (state.project?.id !== project.id) return;
        applyProject(updated);
      }
      state.context = []; state.optimistic = null;
      $('composerInput').value = '';
      $('composerInput').dispatchEvent(new Event('input'));
      renderAll(); $('composerInput').focus();
      toast('Chat cleared.');
    } catch (error) { toast(error.message,true); }
  });
  $('sceneCastBtn').addEventListener('click', async () => {
    setPlaying(false);
    const {openSceneCast} = await import('./scene-cast.mjs');
    openSceneCast({project:state.project,sceneId:state.selectedSceneId,api,
      onSelect(id) { selectScene(id,{jump:true}); },
      onSave(result,sceneId) {
        state.preferCanvas = true; state.videoRenderId = null;
        applyProject(result.project);
        selectScene(sceneId,{jump:true});
        window.RizzShell?.setContext({selectedActors:[result.actorId]});
        window.RizzShell?.setSaveState('saved','Cast saved');
      }
    });
  });
  for (const id of ['captionsLink', 'packageLink', 'publishLink', 'advancedEditorLink']) $(id).addEventListener('click', e => { if (e.currentTarget.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  window.addEventListener('rz:urlchange', e => {
    const ctx = e.detail?.context;
    if (!ctx) return;
    const target = ctx.creativeProjectId || '';
    if (target && target !== state.project?.id) { state.sharedSig = ''; loadProject(target); }
    else renderWorkspaceLinks();
  });
  window.addEventListener('rz:shell-ready', () => { renderWorkspaceLinks(); if (state.project) syncShellProject(state.project, { force: true }); });
  $('retryBtn').addEventListener('click', () => resumeOrRetry('retry'));
  $('errorWriterBtn').addEventListener('click', () => openSetup());
  $('resumeBtn').addEventListener('click', () => resumeOrRetry('resume'));
  // Setup dialog
  $('setupClose').addEventListener('click', closeSetup);
  $('useMockBtn').addEventListener('click', applyMock);
  $('setupSaveBtn').addEventListener('click', saveSetupModel);
  $('setupTestBtn').addEventListener('click', testReadiness);
  $('customSaveBtn').addEventListener('click', saveCustomEndpoint);
  $('setupDialog').addEventListener('close', () => { clearSetupCredentials(); $('customKey').value = ''; });
  $('setupProvider').addEventListener('change', e => { clearSetupCredentials(); fillModelOptions(e.target.value, null); $('setupMessage').textContent = ''; });
  $('setupModel').addEventListener('change', updateSetupInfo);
  $('setupDialog').addEventListener('click', e => { if (e.target === $('setupDialog')) closeSetup(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { player.last = 0; stopAudio(); } });
}

async function loadStations() {
  try {
    const tv = await api('/api/tv');
    const list = Array.isArray(tv?.stations) ? tv.stations.filter(s => s && s.id && s.enabled !== false) : [];
    state.stations = list;
  } catch { state.stations = []; }
  renderSchedule();
}

async function init() {
  loadLayout(); applyLayout();
  bindEvents();
  state.mode = MODES[readLocal('mode', 'quick')] ? readLocal('mode', 'quick') : 'quick';
  const savedChoice = readLocal('providerChoice', null);
  if (savedChoice && (savedChoice.kind === 'mock' || (savedChoice.kind === 'model' && typeof savedChoice.model === 'string'))) state.providerChoice = savedChoice;
  drawPreview();
  renderAll();
  import('/core/tv-frame.mjs').then(m => {
    drawFrame = m.drawFrame || null;
    rendererStatus = drawFrame ? 'ready' : 'failed';
    if (!drawFrame) markCanvasFailed('renderer module has no drawFrame');
    drawPreview();
  }).catch(err => { drawFrame = null; rendererStatus = 'failed'; markCanvasFailed(err?.message || 'renderer import failed'); drawPreview(); });
  await Promise.all([refreshCatalog(), refreshProjects(), loadStations()]);
  const requested = new URLSearchParams(location.search).get('project');
  if (requested) {
    // A specific project was requested (deep link / back-forward): never silently
    // substitute an unrelated last-used project when it is missing.
    await loadProject(requested);
    if (!state.project) { startBlankProject(); toast(`Project "${requested}" was not found.`, true); }
  } else {
    const last = readLocal('lastProject', null);
    const pick = state.projects.find(p => p.id === last) || state.projects[0];
    if (pick) await loadProject(pick.id); else startBlankProject();
  }
  renderAll();
  renderWorkspaceLinks();
  if (state.project && isJobActive()) schedulePoll(300);
}

init().catch(err => { console.error(err); toast(`Workspace failed to start: ${err.message}`, true); });
