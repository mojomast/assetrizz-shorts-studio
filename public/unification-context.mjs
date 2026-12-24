// RizzTV Studio unified application context contract.
// Pure ES module: safe to import in the browser and in Node tests.
// Server data stays authoritative; this module only resolves navigation context,
// shareable URLs and recoverable convenience state.

export const CONTEXT_VERSION = 1;
export const STORAGE_KEY = 'rizztv.unification.context';
export const LAYOUT_KEY = 'rizztv.unification.layout';

export const NAV_REGISTRY = Object.freeze([
  { id: 'home', label: 'Home', path: '/home.html', icon: 'home', primary: true, description: 'Create, continue and recent activity' },
  { id: 'create', label: 'Create', path: '/create.html', icon: 'spark', primary: true, description: 'Director conversation and creative workspace' },
  { id: 'library', label: 'Library', path: '/library.html', icon: 'library', primary: true, description: 'Reusable characters, motions, props, sets and graphics' },
  { id: 'universe', label: 'Universe', path: '/universe.html', icon: 'globe', primary: true, description: 'Worlds, characters, canon and continuity' },
  { id: 'network', label: 'Network', path: '/network.html', icon: 'broadcast', primary: true, description: 'Stations, programming, live control and operations' },
  { id: 'settings', label: 'Settings', path: '/settings.html', icon: 'settings', primary: true, description: 'Models, preferences, storage and shortcuts' },
  { id: 'observatory', label: 'Live', path: '/observatory.html', icon: 'activity', primary: true, description: 'Live swarm control room' },
  { id: 'graphics', label: 'Graphics', path: '/graphics.html', icon: 'layers', primary: true, description: 'Broadcast graphics gallery' },
  { id: 'watch', label: 'Watch', path: '/watch.html', icon: 'play', primary: false, viewer: true, description: 'Audience television experience' },
  { id: 'studio', label: 'Shorts Studio', path: '/', icon: 'stage', primary: false, legacy: true, description: 'Manual stage and shorts editor' },
  { id: 'produce', label: 'TV Producer', path: '/produce.html', icon: 'edit', primary: false, legacy: true, description: 'Screenplay, acting and shot planning' },
  { id: 'stage', label: 'Stage', path: '/stage.html', icon: 'stage', primary: false, legacy: true, description: 'Blocking, props and entrances' },
  { id: 'motion', label: 'Motion', path: '/motion.html', icon: 'motion', primary: false, legacy: true, description: 'Pose and motion keyframes' },
  { id: 'choreography', label: 'Interactions', path: '/choreography.html', icon: 'people', primary: false, legacy: true, description: 'Ensemble choreography and handoffs' },
  { id: 'coverage', label: 'Coverage', path: '/coverage.html', icon: 'camera', primary: false, legacy: true, description: 'Shot planning and camera coverage' },
  { id: 'timeline', label: 'Timeline', path: '/timeline.html', icon: 'timeline', primary: false, legacy: true, description: 'Episode tracks, markers and trimming' },
  { id: 'director', label: 'Guided Director', path: '/director.html', icon: 'compass', primary: false, legacy: true, description: 'Guided human + agent direction' },
  { id: 'control', label: 'Control room', path: '/control.html', icon: 'sliders', primary: false, legacy: true, description: 'Advanced playout, schedules, graphics and audio' },
  { id: 'publish', label: 'Publish', path: '/publish.html', icon: 'upload', primary: false, description: 'Publish and schedule a completed production' },
  { id: 'ops', label: 'Operations', path: '/ops.html', icon: 'activity', primary: false, legacy: true, description: 'Inventory, schedule health and recovery' },
]);

export const WORKSPACE_RAIL = Object.freeze([
  { id: 'story', label: 'Story', icon: 'edit', tab: 'create', description: 'Conversation, screenplay and storyboard' },
  { id: 'stage', label: 'Stage', icon: 'stage', tab: 'stage', description: 'Actors, sets, props and blocking' },
  { id: 'animate', label: 'Animate', icon: 'motion', tab: 'motion', description: 'Motions, gestures and choreography' },
  { id: 'camera', label: 'Camera', icon: 'camera', tab: 'coverage', description: 'Shots, framing and coverage' },
  { id: 'sound', label: 'Sound', icon: 'volume', tab: 'sound', description: 'Music, ambience, foley and mix' },
  { id: 'graphics', label: 'Graphics', icon: 'layers', tab: 'cues', description: 'Titles, lower thirds and branding' },
  { id: 'timeline', label: 'Timeline', icon: 'timeline', tab: 'timeline', description: 'Tracks, scenes, markers and timing' },
  { id: 'preview', label: 'Preview', icon: 'play', tab: 'create', description: 'Live stage preview and export' },
  { id: 'publish', label: 'Publish', icon: 'upload', tab: 'publish', description: 'Publish and schedule on RizzTV' },
]);

export const DEFAULT_CONTEXT = Object.freeze({
  creativeProjectId: '',
  episodeId: '',
  stationId: '',
  universeWorld: '',
  sceneId: '',
  selectedActors: Object.freeze([]),
  selectedProps: Object.freeze([]),
  selectedTracks: Object.freeze([]),
  motionId: '',
  timeRange: null,
  playhead: 0,
  workspace: '',
  page: '',
  revision: null,
  unsaved: false,
  activeRenderId: '',
  conversationId: '',
  returnTo: '',
});

const QUERY_MAP = Object.freeze({
  project: 'creativeProjectId',
  episodeId: 'episodeId',
  stationId: 'stationId',
  world: 'universeWorld',
  sceneId: 'sceneId',
  workspace: 'workspace',
  rangeStart: 'rangeStart',
  rangeEnd: 'rangeEnd',
  t: 't',
  return: 'returnTo',
});

const URL_KEYS = Object.freeze({
  creativeProjectId: 'project',
  episodeId: 'episodeId',
  stationId: 'stationId',
  universeWorld: 'world',
  sceneId: 'sceneId',
  workspace: 'workspace',
  returnTo: 'return',
});

function cleanId(value, max = 128) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, max);
}

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(v => cleanId(typeof v === 'object' ? v?.id : v, 96)).filter(Boolean))].slice(0, 64);
}

function cleanNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function cleanTimeRange(value) {
  if (!value || typeof value !== 'object') return null;
  const start = Number(value.start);
  const end = Number(value.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || start < 0) return null;
  return { start, end };
}

export function normalizeContext(input = {}, base = DEFAULT_CONTEXT) {
  const src = input && typeof input === 'object' ? input : {};
  const prev = base && typeof base === 'object' ? base : DEFAULT_CONTEXT;
  const rawProject = Object.hasOwn(src, 'creativeProjectId') ? src.creativeProjectId
    : Object.hasOwn(src, 'projectId') ? src.projectId
      : Object.hasOwn(src, 'project') ? src.project : prev.creativeProjectId;
  const rawWorld = Object.hasOwn(src, 'universeWorld') ? src.universeWorld
    : Object.hasOwn(src, 'world') ? src.world : prev.universeWorld;
  let timeRange = Object.hasOwn(src, 'timeRange') ? cleanTimeRange(src.timeRange) : (prev.timeRange || null);
  if (Object.hasOwn(src, 'rangeStart') || Object.hasOwn(src, 'rangeEnd')) {
    const s = src.rangeStart ?? prev.timeRange?.start;
    const e = src.rangeEnd ?? prev.timeRange?.end;
    timeRange = cleanTimeRange({ start: s, end: e });
  }
  return {
    creativeProjectId: cleanId(rawProject),
    episodeId: cleanId(Object.hasOwn(src, 'episodeId') ? src.episodeId : src.episode ?? prev.episodeId),
    stationId: cleanId(Object.hasOwn(src, 'stationId') ? src.stationId : prev.stationId),
    universeWorld: cleanId(rawWorld, 64).toLowerCase(),
    sceneId: cleanId(Object.hasOwn(src, 'sceneId') ? src.sceneId : prev.sceneId),
    selectedActors: Object.hasOwn(src, 'selectedActors') ? cleanList(src.selectedActors) : [...(prev.selectedActors || [])],
    selectedProps: Object.hasOwn(src, 'selectedProps') ? cleanList(src.selectedProps) : [...(prev.selectedProps || [])],
    selectedTracks: Object.hasOwn(src, 'selectedTracks') ? cleanList(src.selectedTracks) : [...(prev.selectedTracks || [])],
    motionId: cleanId(src.motionId ?? prev.motionId),
    timeRange,
    playhead: Math.max(0, cleanNumber(Object.hasOwn(src, 'playhead') ? src.playhead : prev.playhead, 0)),
    workspace: cleanId(Object.hasOwn(src, 'workspace') ? src.workspace : prev.workspace, 48),
    page: cleanId(Object.hasOwn(src, 'page') ? src.page : prev.page, 48),
    revision: Object.hasOwn(src, 'revision') ? (src.revision != null && Number.isFinite(Number(src.revision)) ? Number(src.revision) : null) : prev.revision,
    unsaved: Object.hasOwn(src, 'unsaved') ? Boolean(src.unsaved) : Boolean(prev.unsaved),
    activeRenderId: cleanId(Object.hasOwn(src, 'activeRenderId') ? src.activeRenderId : prev.activeRenderId),
    conversationId: cleanId(Object.hasOwn(src, 'conversationId') ? src.conversationId : (rawProject ?? prev.conversationId)),
    returnTo: cleanId(Object.hasOwn(src, 'returnTo') ? src.returnTo : prev.returnTo, 512),
  };
}

/** Read explicit context from a URL query string. Returns only fields present. */
export function readContextFromUrl(search = '') {
  const raw = String(search || '');
  let params;
  try { params = new URLSearchParams(raw.startsWith('?') ? raw : raw.includes('=') ? `?${raw}` : raw); }
  catch { params = new URLSearchParams(); }
  const patch = {};
  const explicit = [];
  for (const [queryKey, field] of Object.entries(QUERY_MAP)) {
    if (!params.has(queryKey)) continue;
    const value = params.get(queryKey) || '';
    if (field === 'rangeStart' || field === 'rangeEnd') continue;
    if (field === 'returnTo') {
      patch.returnTo = value.slice(0, 512);
      explicit.push('returnTo');
      continue;
    }
    if (field === 'workspace') {
      patch.workspace = value.slice(0, 48);
      explicit.push('workspace');
      continue;
    }
    patch[field] = field === 'universeWorld' ? value.toLowerCase() : value;
    explicit.push(field);
  }
  if (params.has('rangeStart') || params.has('rangeEnd')) {
    const start = Number(params.get('rangeStart'));
    const end = Number(params.get('rangeEnd'));
    const range = cleanTimeRange({ start, end });
    if (range) { patch.timeRange = range; explicit.push('timeRange'); }
  }
  if (params.has('t')) {
    const t = Number(params.get('t'));
    if (Number.isFinite(t) && t >= 0) { patch.playhead = t; explicit.push('playhead'); }
  }
  if (explicit.includes('creativeProjectId')) patch.conversationId = patch.creativeProjectId;
  return { patch, explicit };
}

/** Remove empty/default values; include ids requested even when falsey only if needed. */
function contextParams(context, { include = null } = {}) {
  const ctx = normalizeContext(context);
  const includeSet = Array.isArray(include) ? new Set(include) : null;
  const params = new URLSearchParams();
  for (const [field, key] of Object.entries(URL_KEYS)) {
    if (!ctx[field]) continue;
    if (includeSet && !includeSet.has(field)) continue;
    params.set(key, String(ctx[field]));
  }
  if (ctx.timeRange && (!includeSet || includeSet.has('timeRange'))) {
    params.set('rangeStart', String(ctx.timeRange.start));
    params.set('rangeEnd', String(ctx.timeRange.end));
  }
  if (ctx.playhead > 0 && (!includeSet || includeSet.has('playhead'))) params.set('t', String(ctx.playhead));
  return params;
}

export function buildContextQuery(context, options = {}) {
  return contextParams(context, options).toString();
}

/** Build a stable same-origin URL carrying the current context. */
export function buildContextUrl(pathname, context, options = {}) {
  const rawPath = String(pathname || '/');
  const [baseAndQuery, hashPart = ''] = rawPath.split('#');
  const hash = options.hash !== undefined ? String(options.hash || '').replace(/^#/, '') : hashPart;
  const qIndex = baseAndQuery.indexOf('?');
  const basePath = qIndex >= 0 ? baseAndQuery.slice(0, qIndex) : baseAndQuery;
  const existing = new URLSearchParams(qIndex >= 0 ? baseAndQuery.slice(qIndex + 1) : '');
  const ctx = normalizeContext(context);
  const generated = contextParams(ctx, options);
  const extra = options.extra || {};
  if ((Object.hasOwn(extra, 'project') && extra.project !== ctx.creativeProjectId) ||
      (Object.hasOwn(extra, 'episodeId') && extra.episodeId !== ctx.episodeId)) {
    for (const key of ['project','episodeId','sceneId','t','rangeStart','rangeEnd','return']) generated.delete(key);
  }
  if (options.keepReturn === false) generated.delete('return');
  for (const key of Object.values(URL_KEYS)) {
    if (key === 'return' && !options.keepReturn) continue;
    if (generated.has(key)) existing.delete(key);
  }
  if (!options.keepReturn) existing.delete('return');
  for (const [key, value] of generated) existing.set(key, value);
  // Explicit per-link extras win over the ambient context (e.g. a card linking
  // to a different project/episode than the one currently open).
  for (const [key, value] of Object.entries(options.extra || {})) {
    if (value === undefined || value === null || value === '') existing.delete(key);
    else existing.set(key, String(value));
  }
  const qs = existing.toString();
  return `${basePath}${qs ? `?${qs}` : ''}${hash ? `#${hash}` : ''}`;
}

export function navItemForPath(pathname, registry = NAV_REGISTRY) {
  const clean = String(pathname || '').split(/[?#]/)[0] || '/';
  if (clean === '/') return registry.find(item => item.id === 'studio') || null;
  const file = clean.replace(/^\/+/, '');
  return registry.find(item => item.path.replace(/^\/+/, '') === file) || null;
}

/** Return the workspace-rail destination for a context and rail id. */
export function workspaceTarget(id, context, { from = '/create.html' } = {}) {
  const ctx = normalizeContext(context);
  const back = ctx.returnTo || from;
  switch (id) {
    case 'story':
    case 'preview':
      return buildContextUrl('/create.html', { ...ctx, workspace: 'story' }, { extra: { return: back } });
    case 'stage':
      return buildContextUrl('/stage.html', ctx, { extra: { return: back } });
    case 'animate':
      return ctx.episodeId ? buildContextUrl('/motion.html', ctx, { extra: { return: back } }) : buildContextUrl('/create.html', { ...ctx, workspace: 'animate' });
    case 'camera':
      return ctx.episodeId ? buildContextUrl('/coverage.html', ctx, { extra: { return: back } }) : buildContextUrl('/create.html', { ...ctx, workspace: 'camera' }, { hash: 'storyboardHeading' });
    case 'sound':
      return ctx.episodeId ? buildContextUrl('/control.html', ctx, { extra: { return: back }, hash: 'sound' }) : buildContextUrl('/create.html', { ...ctx, workspace: 'sound' }, { hash: 'exportPanel' });
    case 'graphics':
      return ctx.episodeId ? buildContextUrl('/control.html', ctx, { extra: { return: back }, hash: 'cues' }) : buildContextUrl('/create.html', { ...ctx, workspace: 'graphics' });
    case 'timeline':
      return ctx.episodeId ? buildContextUrl('/timeline.html', ctx, { extra: { return: back } }) : buildContextUrl('/create.html', { ...ctx, workspace: 'timeline' }, { hash: 'timelineHeading' });
    case 'publish':
      return buildContextUrl('/publish.html', ctx, { extra: { return: back } });
    default:
      return buildContextUrl('/create.html', ctx);
  }
}

export function resolveWorkspaceTarget(id, context, options = {}) {
  return workspaceTarget(id, context, options);
}

/** Resolve a creative project for the current episode without assuming IDs match. */
export function resolveProjectForContext(projects, context) {
  const list = Array.isArray(projects) ? projects : [];
  const ctx = normalizeContext(context);
  if (ctx.creativeProjectId) {
    const found = list.find(p => p && p.id === ctx.creativeProjectId);
    return { project: found || null, matchedBy: found ? 'project' : 'project-missing', missing: !found };
  }
  if (ctx.episodeId) {
    const matches = list.filter(p => p && (p.episodeId === ctx.episodeId || p.episode?.id === ctx.episodeId || p.episodeId === ctx.episodeId));
    matches.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    return { project: matches[0] || null, matchedBy: matches[0] ? 'episode' : 'episode-missing', missing: !matches[0] };
  }
  return { project: null, matchedBy: 'none', missing: false };
}

export function readStoredContext(storage) {
  try {
    if (!storage) return {};
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

// A bounded recent list, never draft data, locks or revision authority. A link
// specifying only an episode can recover its selection but never another project.
const RECENT_KEY = `${STORAGE_KEY}.recent`;
function recent(storage) {
  try {
    const list = JSON.parse(storage?.getItem(RECENT_KEY) || '[]');
    return Array.isArray(list) ? list.slice(0, 24).filter(v => v && typeof v === 'object') : [];
  } catch { return []; }
}
function cursor(ctx) {
  const { sceneId, playhead, timeRange, selectedActors, selectedProps, selectedTracks, motionId } = ctx;
  return { sceneId, playhead, timeRange, selectedActors, selectedProps, selectedTracks, motionId };
}
export function restoreCursor(storage, identity) {
  const { creativeProjectId: project, episodeId: episode } = normalizeContext(identity);
  if (!episode && !project) return cursor(DEFAULT_CONTEXT);
  const match = recent(storage).find(row => (!episode || row.episodeId === episode) && (!project || row.creativeProjectId === project));
  return cursor(normalizeContext(match));
}

export function writeStoredContext(storage, context) {
  try {
    if (!storage) return;
    const ctx = normalizeContext(context);
    const { creativeProjectId, episodeId } = ctx;
    if (creativeProjectId || episodeId) {
      const rows = recent(storage).filter(row => row.creativeProjectId !== creativeProjectId || row.episodeId !== episodeId);
      rows.unshift({ creativeProjectId, episodeId, ...cursor(ctx) });
      storage.setItem(RECENT_KEY, JSON.stringify(rows.slice(0, 24)));
    }
    storage.setItem(STORAGE_KEY, JSON.stringify({
      version: CONTEXT_VERSION,
      creativeProjectId: ctx.creativeProjectId,
      episodeId: ctx.episodeId,
      stationId: ctx.stationId,
      universeWorld: ctx.universeWorld,
      workspace: ctx.workspace,
    }));
  } catch { /* storage may be unavailable/private; context remains in memory */ }
}

export function readLayoutPreference(storage, fallback = {}) {
  try {
    if (!storage) return { ...fallback };
    const raw = storage.getItem(LAYOUT_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? { ...fallback, ...parsed } : { ...fallback };
  } catch { return { ...fallback }; }
}

export function writeLayoutPreference(storage, layout) {
  try { if (storage) storage.setItem(LAYOUT_KEY, JSON.stringify(layout || {})); } catch { /* ignore */ }
}

/**
 * Small reactive context store used by the shell. Explicit URL parameters are
 * locked so late page-adapter updates cannot replace a requested object with a
 * page's default/last-used selection. User actions on the page pass force=true.
 */
export function createContextStore({ initial = {}, explicit = [], storage = null, persist = true, onChange = null } = {}) {
  const locked = new Set(explicit);
  let state = normalizeContext(initial);
  const listeners = new Set();
  if (typeof onChange === 'function') listeners.add(onChange);

  function emit(source, changed) {
    const detail = { context: state, source, changed };
    for (const listener of [...listeners]) {
      try { listener(state, detail); } catch (err) { console.error('[context] listener failed', err); }
    }
    if (persist) writeStoredContext(storage, state);
  }

  function update(patch = {}, { source = 'local', force = false, silent = false } = {}) {
    const incoming = patch && typeof patch === 'object' ? patch : {};
    const filtered = {};
    for (const [key, value] of Object.entries(incoming)) {
      const field = key === 'project' || key === 'projectId' ? 'creativeProjectId' : key === 'world' ? 'universeWorld' : key;
      if (!Object.hasOwn(DEFAULT_CONTEXT, field) && !['rangeStart', 'rangeEnd'].includes(key)) continue;
      if (!force && source !== 'url' && locked.has(field)) continue;
      filtered[key] = value;
    }
    let next = normalizeContext(filtered, state);
    if (next.episodeId !== state.episodeId || next.creativeProjectId !== state.creativeProjectId) {
      if (next.episodeId !== state.episodeId && !['creativeProjectId','projectId','project'].some(k => Object.hasOwn(filtered,k))) {
        filtered.creativeProjectId = '';
        locked.delete('creativeProjectId');
      }
      if (next.creativeProjectId !== state.creativeProjectId && !Object.hasOwn(filtered,'episodeId')) filtered.episodeId = '';
      const identity = normalizeContext(filtered, state);
      for (const key of Object.keys(cursor(DEFAULT_CONTEXT))) locked.delete(key);
      next = normalizeContext({ ...restoreCursor(storage, identity), revision:null, activeRenderId:'', unsaved:false, ...filtered }, state);
    }
    const changed = Object.keys(DEFAULT_CONTEXT).filter(k => JSON.stringify(next[k]) !== JSON.stringify(state[k]));
    state = next;
    if (source === 'url') {
      for (const key of Object.keys(incoming)) locked.add(key === 'project' ? 'creativeProjectId' : key);
    } else if (force) {
      for (const key of Object.keys(incoming)) locked.delete(key === 'project' ? 'creativeProjectId' : key);
    }
    if (changed.length || force) { if (!silent) emit(source, changed); }
    return state;
  }

  function release(...fields) {
    for (const f of fields) locked.delete(f === 'project' ? 'creativeProjectId' : f);
  }

  return {
    get: () => state,
    lockedKeys: () => [...locked],
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    update,
    release,
    setPage(patch) { return update(patch, { source: 'page' }); },
    setFromPage(patch) { return update(patch, { source: 'page', force: true }); },
    setUrl(patch) { return update(patch, { source: 'url', force: true }); },
    link(path, options = {}) { return buildContextUrl(path, state, options); },
    query(options = {}) { return buildContextQuery(state, options); },
    snapshot() { return normalizeContext(state); },
  };
}

/** Safe browser storage accessor (returns null in Node or restricted browsing). */
export function browserStorage() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}
