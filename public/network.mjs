// Unified RizzTV Network workspace.
// Real APIs only: /api/tv, /api/tv/jobs, /api/tv/history, /api/tv/media/:id,
// /api/factory/*, /api/autopilot/status, /api/creative/projects,
// /api/audience/*, /api/hls/status and /api/ops/inventory.
// Mutations use the shared network revision CAS; every one reads back
// authoritative state before reporting success.
import { schedule } from '/lib/schedule.mjs';
import { broadcastable } from '/lib/editorial.mjs';

const AREAS = ['overview', 'stations', 'programming', 'production', 'live', 'audience', 'operations'];
const AREA_LABELS = { overview: 'Overview', stations: 'Stations', programming: 'Programming', production: 'Production', live: 'Live Control', audience: 'Audience', operations: 'Operations' };
const ACTIVE_JOB = new Set(['queued', 'running']);
const ACTIVE_FACTORY = new Set(['rendering', 'publishing']);
const INACTIVE_PROJECT = new Set(['completed', 'cancelled', 'failed', 'archived', 'deleted']);
const JOB_TONES = { queued: 'info', running: 'info', done: 'ok', failed: 'err', cancelled: 'muted', rendering: 'info', publishing: 'warn' };
const PROJECT_TONES = { running: 'info', awaiting_checkpoint: 'warn', interrupted: 'warn', completed: 'ok', failed: 'err', cancelled: 'muted', idle: 'muted', draft: 'muted' };
const KIND_LABELS = { news: 'News', talk: 'Talk', comedy: 'Comedy', game: 'Game', documentary: 'Documentary' };
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EXPORT_PRESETS = ['720p', '1080p', 'vertical', 'square'];
const EXPORT_FPS = ['24', '25', '30', '12'];
const ERROR_LABELS = {
  tv: '/api/tv', jobs: '/api/tv/jobs', factory: '/api/factory/status', autopilot: '/api/autopilot/status',
  projects: '/api/creative/projects', hls: '/api/hls/status', ops: '/api/ops/inventory',
  history: '/api/tv/history', audience: '/api/audience/*', series: '/api/series', playout: '/api/tv?playout=1',
};
const NOTICE_ELS = {
  station: 'nw-station-status', playlist: 'nw-playlist-status', prog: 'nw-prog-status',
  production: 'nw-production-status', live: 'nw-live-status', audience: 'nw-aud-status',
  ops: 'nw-ops-status', global: 'nw-global-status',
};

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const pad2 = n => String(n).padStart(2, '0');
const shortId = id => String(id ?? '').slice(0, 8);
const kindLabel = kind => KIND_LABELS[kind] || (kind ? String(kind) : 'Episode');
const listOf = value => (Array.isArray(value) ? value : []);

const state = {
  area: 'overview',
  network: null,
  playout: null,
  metadata: new Map(),
  jobs: [], factory: [], autopilot: null, projects: [],
  hls: null,
  ops: null,
  history: [],
  audience: { stationId: '', loading: false, loaded: false, data: null, status: null, via: '', statusError: '', error: '' },
  errors: {},
  loaded: false, loading: true, refreshing: false,
  lastSyncedAt: 0, lastAttemptAt: 0,
  initialised: false,
  inflight: new Set(),
  notices: {},
  jobTimer: null,
  ui: {
    stationNew: false, stationSelectedId: '', stationDirty: false,
    progStationId: '', progEpisodeQuery: '', progUsedOnly: false, progHighlightEpisode: '',
    liveStationId: '', liveEpisodeId: '',
    audStationId: '',
    playlistAdd: '',
    exportEpisodeId: '', exportStationId: '', exportPreset: '720p', exportFps: '24',
    requestedStation: '', requestedEpisode: '',
  },
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
function offlineMarkup() {
  return state.loading
    ? '<p class="nw-loading">Loading network…</p>'
    : '<p class="nw-empty">Network state is unavailable. Use Refresh network to retry.</p>';
}

function errorMessage(error) {
  return error?.message || String(error || 'Unknown error');
}

function safeAccent(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value).toLowerCase() : '#f5b942';
}

function inkFor(hex) {
  const color = safeAccent(hex);
  const [r, g, b] = color.slice(1).match(/../g).map(n => parseInt(n, 16) / 255)
    .map(n => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? '#101318' : '#ffffff';
}

const PILL_TONES = { ok: 'success', warn: 'warning', err: 'error', info: 'info', muted: 'neutral' };
function pill(text, tone = 'muted') {
  return `<span class="rz-status-pill nw-pill nw-pill--${tone}" data-tone="${PILL_TONES[tone] || 'neutral'}">${esc(text)}</span>`;
}

function fmtDuration(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`;
}

function durMs(episode) {
  if (!episode || !Array.isArray(episode.lines)) return 0;
  return episode.lines.reduce((sum, line) => sum + (Number.isFinite(Number(line?.duration)) ? Number(line.duration) : 0), 0) * 1000;
}

function fmtBytes(bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

function fmtClock(ms, { seconds = false } = {}) {
  if (!Number.isFinite(Number(ms))) return '—';
  try { return new Date(Number(ms)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}) }); }
  catch { return '—'; }
}

function fmtDateTime(ms) {
  if (!Number.isFinite(Number(ms))) return '—';
  try { return new Date(Number(ms)).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return '—'; }
}

function browserZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'; }
  catch { return 'local time'; }
}

function stationZone(station) {
  return station?.programming?.timeZone || browserZone();
}

function fmtZone(ms, timeZone, { weekday = false, date = false, seconds = false } = {}) {
  if (!Number.isFinite(Number(ms))) return '—';
  const opts = { hour: '2-digit', minute: '2-digit', ...(seconds ? { second: '2-digit' } : {}), hourCycle: 'h23' };
  if (weekday) opts.weekday = 'short';
  if (date) { opts.month = 'short'; opts.day = 'numeric'; }
  try { return new Intl.DateTimeFormat('en-GB', { ...opts, ...(timeZone ? { timeZone } : {}) }).format(Number(ms)); }
  catch { try { return new Intl.DateTimeFormat('en-GB', opts).format(Number(ms)); } catch { return '—'; } }
}

function relativeTime(ms) {
  const value = Number(ms);
  if (!Number.isFinite(value)) return 'time unknown';
  const diff = Date.now() - value;
  if (diff < 0) return `in ${formatLeft(-diff)}`;
  if (diff < 10000) return 'just now';
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return fmtDateTime(value);
}

function formatLeft(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  if (total >= 3600) return `${Math.floor(total / 3600)}h ${Math.floor((total % 3600) / 60)}m`;
  if (total >= 60) return `${Math.floor(total / 60)}m ${pad2(total % 60)}s`;
  return `${total}s`;
}

function untilSpan(until, mode = 'left') {
  const value = Number(until);
  if (!Number.isFinite(value)) return '—';
  const diff = value - Date.now();
  const initial = mode === 'in' ? (diff > 0 ? `in ${formatLeft(diff)}` : 'now') : formatLeft(diff);
  return `<span class="nw-until" data-nw-until="${value}" data-nw-mode="${esc(mode)}">${esc(initial)}</span>`;
}

function tickClocks() {
  const now = Date.now();
  const panel = $(`nw-panel-${state.area}`);
  if (!panel) return;
  if (state.area === 'overview' && now >= nextBoundary && !state.refreshing) {
    renderOverviewStations();
    renderOverviewStats();
  }
  if (state.area === 'live' && now >= liveBoundary && !state.refreshing) renderLiveOutput();
  for (const bar of panel.querySelectorAll('[data-slot-start] .nw-progress')) {
    const {slotStart, slotEnd} = bar.closest('[data-slot-start]').dataset;
    const pct = Math.round(slotPct({start:+slotStart, end:+slotEnd}, now));
    if (bar.getAttribute('aria-valuenow') === String(pct)) continue;
    bar.setAttribute('aria-valuenow', String(pct));
    bar.firstElementChild.style.width = `${pct}%`;
  }
  for (const el of panel.querySelectorAll('[data-nw-until]')) {
    const until = Number(el.dataset.nwUntil);
    if (!Number.isFinite(until)) continue;
    const diff = until - now, mode = el.dataset.nwMode || 'left';
    el.textContent = mode === 'in' ? (diff > 0 ? `in ${formatLeft(diff)}` : 'now') : formatLeft(diff);
  }
}

function progressBar(pct, label) {
  const value = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  return `<div class="nw-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}" aria-label="${esc(label)}"><span style="width:${value}%"></span></div>`;
}

function setOptions(select, items, value) {
  if (!select) return;
  const sig = JSON.stringify(items.map(item => [item.value, item.label, item.disabled ? 1 : 0]));
  if (select.dataset.sig !== sig) {
    select.innerHTML = items.map(item => `<option value="${esc(item.value)}"${item.disabled ? ' disabled' : ''}>${esc(item.label)}</option>`).join('');
    select.dataset.sig = sig;
  }
  const wanted = value === undefined || value === null ? '' : String(value);
  if (wanted && select.value !== wanted && Array.from(select.options).some(opt => opt.value === wanted)) select.value = wanted;
  if (wanted && !Array.from(select.options).some(opt => opt.value === wanted)) select.selectedIndex = items.length ? 0 : -1;
}

// ---------------------------------------------------------------------------
// API + shell + notices + confirm dialog
// ---------------------------------------------------------------------------
async function api(path, { body, method } = {}) {
  const init = { cache: 'no-store' };
  if (body !== undefined) { init.method = method || 'POST'; init.headers = { 'Content-Type': 'application/json' }; init.body = JSON.stringify(body); }
  else if (method) init.method = method;
  const res = await fetch(path, init);
  let data = null;
  const text = await res.text();
  let parsed = false;
  try { if (text) { data = JSON.parse(text); parsed = true; } } catch { data = null; }
  if (!res.ok) {
    const error = new Error(data?.error || `Request failed (${res.status} ${res.statusText})`);
    error.status = res.status; error.data = data;
    throw error;
  }
  // Preserve JSON null (for example /api/autopilot/status with no run yet);
  // only fall back to {} for an empty or unparsable success body.
  return parsed ? data : {};
}

function readJobs() {
  return api('/api/tv/jobs').then(data => (Array.isArray(data) ? data : Array.isArray(data?.jobs) ? data.jobs : []));
}

function normaliseFactory(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.jobs) ? data.jobs : [];
}

function normaliseProjects(data) {
  return Array.isArray(data) ? data : Array.isArray(data?.projects) ? data.projects : [];
}

function normaliseHistory(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const key of ['history', 'changes', 'items', 'records']) if (Array.isArray(data[key])) return data[key];
  if (Number.isInteger(data.revision) && Array.isArray(data.operations)) return [data];
  return [];
}

function shellSave(name, label) {
  try { window.dispatchEvent(new CustomEvent('rz:save-state', { detail: { state: name, label } })); } catch { /* non-blocking */ }
  try { window.RizzShell?.setSaveState?.(name, label); } catch { /* shell optional */ }
}

function shellRefresh() {
  try { window.dispatchEvent(new CustomEvent('rz:refresh-shell')); } catch { /* optional */ }
}

function syncShellContext(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch { /* optional */ }
}

function setNotice(key, text, tone = 'info') {
  state.notices[key] = { text: String(text || ''), tone };
  const el = $(NOTICE_ELS[key]);
  if (!el) return;
  el.textContent = text || '';
  el.dataset.tone = tone;
  el.hidden = !text;
  if (key === 'global') el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
}

const busy = key => state.inflight.has(key);
function setBusy(key, on) { if (on) state.inflight.add(key); else state.inflight.delete(key); }

// Accessible confirmation dialog (used for every destructive / on-air action).
let confirmResolver = null;
function confirmAction({ title, message, details = [], confirmLabel = 'Confirm', cancelLabel = 'Cancel', tone = 'primary' }) {
  const dialog = $('nw-confirm');
  if (!dialog || typeof dialog.showModal !== 'function' || dialog.open) return Promise.resolve(false);
  $('nw-confirm-title').textContent = title;
  $('nw-confirm-message').textContent = message;
  const list = $('nw-confirm-details');
  list.replaceChildren(...details.map(detail => { const li = document.createElement('li'); li.textContent = detail; return li; }));
  list.hidden = !details.length;
  $('nw-confirm-cancel').textContent = cancelLabel;
  const accept = $('nw-confirm-accept');
  accept.textContent = confirmLabel;
  accept.className = 'rz-btn nw-btn ' + (tone === 'danger' ? 'rz-btn-danger nw-btn-danger' : 'rz-btn-primary nw-btn-primary');
  return new Promise(resolve => {
    confirmResolver = resolve;
    dialog.returnValue = '';
    dialog.showModal();
    try { $('nw-confirm-cancel').focus(); } catch { /* focus optional */ }
  });
}

// ---------------------------------------------------------------------------
// State lookups + schedule helpers (mirrors watch.mjs nextAfter)
// ---------------------------------------------------------------------------
function stationById(id) { return (state.network?.stations ?? []).find(station => station.id === id) || null; }
function episodeById(id) { return (state.network?.episodes ?? []).find(episode => episode.id === id) || null; }
function liveEpisodeById(id) { return state.playout?.episodes.find(episode => episode.id === id); }

function indexMetadata(catalog) {
  const titles = new Map(listOf(catalog?.series).map(s => [s.id, s.title]));
  return new Map(listOf(catalog?.episodes).map(row => {
    const series = titles.get(row.seriesId);
    const label = series ? `${series} · S${row.seasonNumber} E${row.episodeNumber}` : '';
    return [row.episodeId, { label, description: row.description, tags: listOf(row.tags) }];
  }));
}

function episodeLabel(episode) {
  const label = state.metadata.get(episode?.id)?.label;
  return label ? `${label} · ${episode.title}` : episode?.title;
}

// Keep published cuts out of station edits and working-copy inventory.
async function readNetwork() {
  const [working, live] = await Promise.allSettled([api('/api/tv'), api('/api/tv?playout=1')]);
  if (working.status === 'rejected') throw working.reason;
  return { network: working.value, live };
}

function applyNetwork({ network, live }) {
  state.network = network;
  state.errors.tv = '';
  state.lastSyncedAt = Date.now();
  state.playout = live.value?.revision === network.revision ? live.value : null;
  state.errors.playout = live.status === 'rejected' ? errorMessage(live.reason)
    : state.playout ? '' : 'Playout revision changed. Refresh to verify live output.';
  return network;
}

function scheduleAt(station) {
  if (!station || !state.playout) return () => null;
  try { return schedule(state.playout, station); } catch { return () => null; }
}

function nextAfter(at, station, from, now = Date.now()) {
  let probe = from;
  for (let i = 0; i < 64; i++) {
    const slot = at(probe);
    if (slot && slot.end > probe && slot.end > now) return slot;
    const boundary = at.nextBoundary?.(probe);
    if (!Number.isFinite(boundary) || boundary <= probe) break;
    probe = boundary;
  }
  const fallback = at(station.start);
  return fallback && fallback.end > now && fallback.start > now ? fallback : null;
}

function nextProgram(station, at, current, now = Date.now()) {
  if (!station?.enabled) return null;
  return nextAfter(at, station, current?.end ?? station.start, now);
}

function airingsFrom(station, at, now = Date.now(), limit = 8) {
  const out = [];
  let cursor = now;
  for (let guard = 0; guard < limit + 8 && out.length < limit; guard++) {
    let slot = at(cursor);
    if (!slot) {
      const boundary = at.nextBoundary?.(cursor);
      if (!Number.isFinite(boundary) || boundary <= cursor) break;
      cursor = boundary;
      slot = at(cursor);
    }
    if (!slot || !Number.isFinite(slot.end) || slot.end <= cursor) break;
    out.push(slot);
    cursor = slot.end;
  }
  return out;
}

function slotPct(slot, now = Date.now()) {
  if (!slot) return 0;
  const total = slot.end - slot.start;
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.max(0, Math.min(100, ((now - slot.start) / total) * 100));
}

function collectInventory() {
  const episodes = state.network?.episodes ?? [];
  const stations = state.network?.stations ?? [];
  const episodeIds = new Set(episodes.map(episode => episode.id));
  const playlistIds = new Set(), scheduledIds = new Set();
  let playlistRefs = 0, playlistMissing = 0, weeklySlots = 0, overrides = 0;
  for (const station of stations) {
    for (const id of station.playlist ?? []) { playlistRefs++; if (episodeIds.has(id)) playlistIds.add(id); else playlistMissing++; }
    for (const row of station.programming?.slots ?? []) { weeklySlots++; if (row?.episodeId && episodeIds.has(row.episodeId)) scheduledIds.add(row.episodeId); }
    for (const row of station.programming?.overrides ?? []) { overrides++; if (row?.episodeId && episodeIds.has(row.episodeId)) scheduledIds.add(row.episodeId); }
  }
  let unreferenced = 0;
  for (const episode of episodes) if (!playlistIds.has(episode.id) && !scheduledIds.has(episode.id)) unreferenced++;
  const editorialCount = episodes.filter(episode => episode.editorial !== undefined).length;
  const broadcastableCount = episodes.filter(episode => broadcastable(episode)).length;
  return {
    episodes, stations, playlistIds, scheduledIds, playlistRefs, playlistMissing, weeklySlots, overrides,
    inPlaylist: playlistIds.size, inSchedule: scheduledIds.size, unreferenced, editorialCount,
    hasEditorial: editorialCount > 0, broadcastableCount,
  };
}

function usageMap() {
  const map = new Map();
  const add = (episodeId, station, kind) => {
    if (!episodeId) return;
    if (!map.has(episodeId)) map.set(episodeId, new Map());
    const stations = map.get(episodeId);
    if (!stations.has(station.id)) stations.set(station.id, { station, kinds: new Set() });
    stations.get(station.id).kinds.add(kind);
  };
  for (const station of state.network?.stations ?? []) {
    for (const id of station.playlist ?? []) add(id, station, 'loop');
    for (const row of station.programming?.slots ?? []) add(row?.episodeId, station, 'weekly');
    for (const row of station.programming?.overrides ?? []) add(row?.episodeId, station, 'override');
  }
  return map;
}

function activeCreativeProjects() {
  return (state.projects || []).filter(project => project && !INACTIVE_PROJECT.has(String(project.status || '').toLowerCase()))
    .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
}

function statCard(label, value, sub = '') {
  return `<div class="rz-card nw-card nw-stat"><span class="nw-stat-label">${esc(label)}</span><strong class="nw-stat-value">${esc(String(value))}</strong>${sub ? `<span class="nw-stat-sub">${sub}</span>` : ''}</div>`;
}

// ---------------------------------------------------------------------------
// URL + area routing
// ---------------------------------------------------------------------------
function initFromUrl() {
  let params;
  try { params = new URLSearchParams(location.search); } catch { params = new URLSearchParams(); }
  const stationId = params.get('stationId') || '', episodeId = params.get('episodeId') || '';
  state.ui.stationSelectedId = stationId;
  state.ui.progStationId = stationId;
  state.ui.liveStationId = stationId;
  state.ui.audStationId = stationId;
  state.ui.liveEpisodeId = episodeId;
  state.ui.exportEpisodeId = episodeId;
  state.ui.exportStationId = stationId;
  state.ui.progHighlightEpisode = episodeId;
  state.ui.requestedStation = stationId;
  state.ui.requestedEpisode = episodeId;
}

function ensureSelections() {
  const stations = state.network?.stations ?? [];
  const episodes = state.network?.episodes ?? [];
  const hasStation = id => stations.some(station => station.id === id);
  const hasEpisode = id => episodes.some(episode => episode.id === id);
  if (state.ui.stationNew) {
    if (!stations.length) state.ui.stationSelectedId = '';
  } else if (!hasStation(state.ui.stationSelectedId)) {
    state.ui.stationSelectedId = stations[0]?.id ?? '';
    if (!state.ui.stationSelectedId) state.ui.stationNew = true;
  }
  const preferred = stations.find(station => station.enabled)?.id || stations[0]?.id || '';
  if (!hasStation(state.ui.progStationId)) state.ui.progStationId = preferred;
  if (!hasStation(state.ui.liveStationId)) state.ui.liveStationId = preferred;
  if (!hasStation(state.ui.audStationId)) state.ui.audStationId = preferred;
  if (!hasStation(state.ui.exportStationId)) state.ui.exportStationId = stations.find(station => station.enabled)?.id || stations[0]?.id || '';
  if (!hasEpisode(state.ui.liveEpisodeId)) {
    const station = stationById(state.ui.liveStationId);
    state.ui.liveEpisodeId = (station?.playlist ?? []).find(hasEpisode) || episodes[0]?.id || '';
  }
  if (!hasEpisode(state.ui.exportEpisodeId)) state.ui.exportEpisodeId = episodes.find(episode => broadcastable(episode))?.id || episodes[0]?.id || '';
  if (!EXPORT_PRESETS.includes(state.ui.exportPreset)) state.ui.exportPreset = '720p';
  if (!EXPORT_FPS.includes(String(state.ui.exportFps))) state.ui.exportFps = '24';
  if (state.ui.progHighlightEpisode && !hasEpisode(state.ui.progHighlightEpisode)) state.ui.progHighlightEpisode = '';
}

function applyRequestedChecks() {
  const { requestedStation, requestedEpisode } = state.ui;
  if (requestedStation && !stationById(requestedStation)) {
    setNotice('prog', `Requested station “${requestedStation}” was not found in this network; showing ${stationById(state.ui.progStationId)?.name ?? 'the first available station'}.`, 'warn');
  }
  if (requestedEpisode && !episodeById(requestedEpisode)) {
    setNotice('live', `Requested episode “${requestedEpisode}” was not found in this network.`, 'warn');
  }
}

function areaFromHash() {
  const raw = String(location.hash || '').replace(/^#/, '').split(/[?&]/)[0];
  return AREAS.includes(raw) ? raw : null;
}

function showArea(area, { updateTitle = true } = {}) {
  if (!AREAS.includes(area)) area = 'overview';
  const previous = state.area;
  state.area = area;
  for (const tab of document.querySelectorAll('#nw-tabs [role="tab"]')) {
    const selected = tab.dataset.area === area;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    tab.classList.toggle('is-active', selected);
  }
  for (const panel of document.querySelectorAll('.nw-panel')) panel.hidden = panel.dataset.panel !== area;
  if (updateTitle) document.title = `${AREA_LABELS[area]} · RizzTV Network`;
  if (previous !== area) onAreaEntered(area);
}

function onAreaEntered(area) {
  if (area === 'production') scheduleJobPoll(); else stopJobPoll();
  if (!state.loaded) return;
  if (area === 'live') { refreshHls(); }
  if (area === 'audience') { refreshAudience(state.ui.audStationId, { silent: true }); }
  if (area === 'operations') { if (Date.now() - state.lastSyncedAt > 10000) refreshAll({ auto: true }); }
  else if (Date.now() - state.lastSyncedAt > 20000 && !state.refreshing && area !== 'production' && area !== 'live' && area !== 'audience') refreshAll({ auto: true });
}

// ---------------------------------------------------------------------------
// Refresh orchestration
// ---------------------------------------------------------------------------
async function refreshAll({ initial = false, auto = false } = {}) {
  if (state.refreshing) return;
  state.refreshing = true;
  state.lastAttemptAt = Date.now();
  if (!initial && !auto) setNotice('global', 'Refreshing from authoritative endpoints…', 'info');
  renderHeader();
  try {
    const results = await Promise.allSettled([
      readNetwork(), readJobs(), api('/api/factory/status'), api('/api/autopilot/status'),
      api('/api/creative/projects'), api('/api/hls/status'), api('/api/ops/inventory'), api('/api/tv/history'),
      api('/api/series'),
    ]);
    const [tvR, jobsR, factoryR, autopilotR, projectsR, hlsR, opsR, historyR, seriesR] = results;
    state.metadata = indexMetadata(seriesR.value);
    state.errors.series = seriesR.status === 'rejected' ? errorMessage(seriesR.reason) : '';
    if (tvR.status === 'fulfilled') {
      applyNetwork(tvR.value);
      ensureSelections();
    } else state.errors.tv = errorMessage(tvR.reason);

    if (jobsR.status === 'fulfilled') { state.jobs = jobsR.value; state.errors.jobs = ''; }
    else state.errors.jobs = errorMessage(jobsR.reason);

    if (factoryR.status === 'fulfilled') { state.factory = normaliseFactory(factoryR.value); state.errors.factory = ''; }
    else state.errors.factory = errorMessage(factoryR.reason);

    if (autopilotR.status === 'fulfilled') { state.autopilot = autopilotR.value ?? null; state.errors.autopilot = ''; }
    else state.errors.autopilot = errorMessage(autopilotR.reason);

    if (projectsR.status === 'fulfilled') { state.projects = normaliseProjects(projectsR.value); state.errors.projects = ''; }
    else state.errors.projects = errorMessage(projectsR.reason);

    if (hlsR.status === 'fulfilled') { state.hls = hlsR.value; state.errors.hls = ''; }
    else state.errors.hls = errorMessage(hlsR.reason);

    if (opsR.status === 'fulfilled') { state.ops = opsR.value; state.errors.ops = ''; }
    else state.errors.ops = errorMessage(opsR.reason);

    if (historyR.status === 'fulfilled') { state.history = normaliseHistory(historyR.value); state.errors.history = ''; }
    else state.errors.history = errorMessage(historyR.reason);

    if (state.network) await refreshAudience(state.ui.audStationId, { silent: true });
    else { state.audience = { stationId: '', loading: false, loaded: true, data: null, status: null, via: '', statusError: '', error: 'Waiting for network state.' }; state.errors.audience = ''; }

    state.loaded = true; state.loading = false; state.refreshing = false;
    if (!state.initialised && state.network) { state.initialised = true; applyRequestedChecks(); }
    renderAll();

    const failures = Object.entries(state.errors).filter(([, message]) => message);
    if (state.errors.tv) {
      setNotice('global', `Refresh failed for /api/tv: ${state.errors.tv}${state.network ? ` — showing the last loaded revision ${state.network.revision}, which may be stale.` : '.'}`, 'error');
    } else if (state.network) {
      if (failures.length) setNotice('global', `Synced revision ${state.network.revision} with ${failures.length} source issue(s): ${failures.map(([key]) => ERROR_LABELS[key] || key).join(', ')}. See Attention needed in Overview.`, 'warn');
      else if (!auto || !state.notices.global?.text) setNotice('global', `Synced from authoritative endpoints · revision ${state.network.revision} · ${fmtClock(state.lastSyncedAt, { seconds: true })}`, 'ok');
    }
    shellRefresh();
  } catch (error) {
    state.refreshing = false; state.loading = false; state.loaded = true;
    state.errors.tv = errorMessage(error);
    renderAll();
    setNotice('global', `Refresh failed: ${errorMessage(error)}`, 'error');
  }
}

async function refreshHls() {
  try { const data = await api('/api/hls/status'); state.hls = data; state.hlsError = ''; state.errors.hls = ''; }
  catch (error) { state.hlsError = error.message; state.errors.hls = error.message; }
  renderLiveHls();
  renderOperations();
  if (state.network) { renderOverviewStats(); renderOverviewErrors(); }
}

// ---------------------------------------------------------------------------
// Header + overview
// ---------------------------------------------------------------------------
function renderHeader() {
  const revPill = $('nw-rev-pill'), revText = $('nw-rev-text'), syncText = $('nw-sync-text'), refreshBtn = $('nw-refresh');
  if (!revPill) return;
  const net = state.network;
  let tone = 'info', text = 'Loading network…';
  if (net) { text = `Revision ${net.revision}`; tone = state.errors.tv ? 'warn' : 'ok'; }
  else if (state.loaded) { text = 'Network unavailable'; tone = 'err'; }
  revText.textContent = text;
  revPill.className = `rz-status-pill nw-pill nw-pill--${tone}` + (state.refreshing ? ' is-busy' : '');
  revPill.setAttribute('data-tone', PILL_TONES[tone] || 'info');
  let sync = 'Connecting…';
  if (state.refreshing) sync = 'Refreshing…';
  else if (state.lastAttemptAt) sync = state.errors.tv ? `Last attempt ${fmtClock(state.lastAttemptAt, { seconds: true })} failed` : `Synced ${fmtClock(state.lastAttemptAt, { seconds: true })}`;
  syncText.textContent = sync;
  syncText.title = state.lastAttemptAt ? new Date(state.lastAttemptAt).toLocaleString() : '';
  refreshBtn.disabled = state.refreshing;
  refreshBtn.textContent = state.refreshing ? 'Refreshing…' : 'Refresh network';
  refreshBtn.setAttribute('aria-busy', String(state.refreshing));

  const stations = net?.stations ?? [];
  const badgeStations = $('nw-badge-stations');
  if (badgeStations) { badgeStations.hidden = !stations.length; badgeStations.textContent = String(stations.length); }
  const activeJobs = (state.jobs || []).filter(job => job && ACTIVE_JOB.has(job.status)).length + (state.factory || []).filter(job => job && ACTIVE_FACTORY.has(job.status)).length;
  const badgeProduction = $('nw-badge-production');
  if (badgeProduction) { badgeProduction.hidden = !activeJobs; badgeProduction.textContent = String(activeJobs); }
}

function renderOverviewErrors() {
  const box = $('nw-overview-error');
  if (!box) return;
  if (state.errors.tv) {
    box.hidden = false;
    box.innerHTML = `<strong>Network state could not be refreshed</strong><p>${esc(state.errors.tv)}</p><p class="nw-hint">${state.network ? `Showing the last loaded snapshot at revision ${state.network.revision}; treat it as potentially stale.` : 'No network snapshot is loaded yet.'}</p><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry refresh</button>`;
  } else { box.hidden = true; box.innerHTML = ''; }
  const attention = $('nw-overview-attention'), list = $('nw-overview-errors');
  if (!attention || !list) return;
  const failures = Object.entries(state.errors).filter(([, message]) => message);
  if (!failures.length) { attention.hidden = true; list.innerHTML = ''; return; }
  attention.hidden = false;
  list.innerHTML = `<ul class="nw-failure-list">${failures.map(([key, message]) => `<li><span class="nw-failure-source">${esc(ERROR_LABELS[key] || key)}</span><span class="nw-failure-msg">${esc(message)}</span></li>`).join('')}</ul><div class="nw-form-actions"><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry all sources</button><a class="nw-text-link" href="#operations">Open operations</a></div>`;
}

function renderOverviewStats() {
  const wrap = $('nw-overview-stats');
  if (!wrap) return;
  if (!state.network) {
    if (!state.loading) wrap.innerHTML = '<p class="nw-empty">Network state is unavailable. Use Refresh network to retry.</p>';
    wrap.setAttribute('aria-busy', String(state.loading));
    return;
  }
  const inv = collectInventory(), now = Date.now();
  let airing = 0;
  for (const station of inv.stations) {
    if (!station.enabled) continue;
    const slot = scheduleAt(station)(now);
    if (slot) airing++;
  }
  const enabled = inv.stations.filter(station => station.enabled).length;
  const activeRender = (state.jobs || []).filter(job => job && ACTIVE_JOB.has(job.status)).length;
  const activeFactory = (state.factory || []).filter(job => job && ACTIVE_FACTORY.has(job.status)).length;
  const activeCreative = activeCreativeProjects().length;
  wrap.innerHTML = [
    statCard('Enabled stations', `${enabled} / ${inv.stations.length}`, state.playout ? `${airing} airing a program now` : 'Playout unavailable'),
    statCard('Episodes', inv.episodes.length, `${inv.broadcastableCount} broadcastable · ${inv.hasEditorial ? `${inv.editorialCount} with editorial policy` : 'no editorial policies set'}`),
    statCard('In playlists', inv.inPlaylist, inv.playlistMissing ? `${inv.playlistMissing} missing references` : `${inv.playlistRefs} playlist entr${inv.playlistRefs === 1 ? 'y' : 'ies'} · all resolve`),
    statCard('Scheduled', inv.inSchedule, `Weekly slots: ${inv.weeklySlots} · Overrides: ${inv.overrides}`),
    statCard('Unused', inv.unreferenced, inv.unreferenced ? 'Not in any playlist or schedule' : 'Every episode is referenced'),
    statCard('Active jobs', activeRender + activeFactory, `${activeRender} render · ${activeFactory} factory · ${activeCreative} creative active`),
  ].join('');
  wrap.setAttribute('aria-busy', 'false');
}

let nextBoundary = Infinity;
function filterStations() {
  const query = $('nw-find').value.trim().toLowerCase(), status = $('nw-air-filter').value;
  const cards = $('nw-overview-stations').querySelectorAll('[data-air]');
  let matches = 0;
  for (const card of cards) {
    card.hidden = Boolean((status && status !== card.dataset.air) || !card.dataset.search.includes(query));
    if (!card.hidden) matches++;
  }
  $('nw-match-count').textContent = cards.length ? `${matches} / ${cards.length}` : '';
  $('nw-no-match').hidden = !cards.length || matches > 0;
}
$('nw-find').addEventListener('input', filterStations);
$('nw-air-filter').addEventListener('change', filterStations);
$('nw-clear').onclick = () => {
  $('nw-find').value = $('nw-air-filter').value = '';
  filterStations();
  $('nw-find').focus();
};

function renderOverviewStations() {
  nextBoundary = Infinity;
  $('nw-no-match').hidden = true;
  $('nw-match-count').textContent = '';
  const wrap = $('nw-overview-stations');
  if (!wrap) return;
  if (!state.network) { wrap.innerHTML = offlineMarkup(); return; }
  const stations = state.network.stations ?? [];
  if (!stations.length) { wrap.innerHTML = '<div class="rz-empty-state nw-empty-card"><strong>No stations yet</strong><p>Create a station to start broadcasting.</p><a class="rz-btn rz-btn-primary nw-btn nw-btn-primary" href="#stations">Go to Stations</a></div>'; return; }
  const now = Date.now();
  wrap.innerHTML = stations.map(station => {
    const accent = safeAccent(station.accent), ink = inkFor(station.accent);
    const at = station.enabled ? scheduleAt(station) : () => null;
    let slot = null, next = null;
    try { slot = at(now); next = nextProgram(station, at, slot, now); } catch { slot = null; next = null; }
    const playlist = station.playlist ?? [];
    const firstEp = slot?.episode.id || playlist.find(id => episodeById(id));
    const search = [station.name, station.number, station.id, episodeLabel(slot?.episode), episodeLabel(next?.episode)].join(' ').toLowerCase();
    const boundary = slot?.end ?? next?.start;
    if (station.enabled && Number.isFinite(boundary) && boundary > now) nextBoundary = Math.min(nextBoundary, boundary);
    const nowHtml = !station.enabled
      ? '<p class="nw-empty-inline">Station disabled — off air.</p>'
      : !state.playout ? '<p class="nw-empty-inline">Playout unavailable. Refresh to retry.</p>'
      : slot
        ? `<p class="nw-now-label">Now playing</p><p class="nw-now-title">${esc(episodeLabel(slot.episode))}</p><p class="nw-hint">${esc(kindLabel(slot.episode.kind))} · ${Number.isFinite(slot.end) ? `ends ${esc(fmtClock(slot.end))} (${untilSpan(slot.end, 'left')} left)` : 'open-ended block'}${slot.branch ? ` · branch: ${esc(slot.branch.label || slot.branch.optionId || 'winner')}` : ''}</p>${progressBar(slotPct(slot, now), 'Current program progress')}`
        : `<p class="nw-empty-inline">Off air — ${playlist.length ? 'nothing playable is scheduled right now' : 'playlist is empty'}.</p>`;
    const progBits = station.programming
      ? `${station.programming.slots?.length ?? 0} slot(s) · ${station.programming.overrides?.length ?? 0} override(s) · ${station.programming.timeZone}`
      : 'Playlist loop';
    const publishHref = `/publish.html?stationId=${encodeURIComponent(station.id)}${firstEp ? `&episodeId=${encodeURIComponent(firstEp)}` : ''}`;
    const produceHref = firstEp ? `/produce.html?episodeId=${encodeURIComponent(firstEp)}` : '/produce.html';
    return `<article class="rz-card nw-card nw-station-card ${station.enabled ? '' : 'is-disabled'}" data-air="${!station.enabled ? 'disabled' : slot ? 'air' : 'idle'}" data-search="${esc(search)}" style="--nw-accent:${accent};--nw-ink:${ink}">
      <div class="nw-station-card-head">
        <span class="nw-logo nw-logo-lg">${esc(station.logo || station.number)}</span>
        <div class="nw-station-card-title">
          <p class="nw-eyebrow">Channel ${esc(station.number)}</p>
          <h3>${esc(station.name)}</h3>
        </div>
        ${pill(!station.enabled ? 'Disabled' : slot ? 'On air' : 'Off air', !station.enabled ? 'muted' : slot ? 'ok' : 'warn')}
      </div>
      <div class="nw-station-now" ${slot ? `data-slot-start="${Number(slot.start)}" data-slot-end="${Number(slot.end)}"` : ''}>${nowHtml}</div>
      <div class="nw-station-next">
        <span class="nw-now-label">Up next</span>
        ${station.enabled && next ? `<p>${esc(episodeLabel(next.episode))} <span class="nw-muted">· ${esc(fmtClock(next.start))}</span></p>` : `<p class="nw-muted">${station.enabled ? 'No upcoming program.' : 'Station disabled.'}</p>`}
      </div>
      <div class="nw-station-meta">${pill(progBits, station.programming ? 'info' : 'muted')} ${Number.isFinite(station.takeUntil) && station.takeUntil > now ? pill('Take override active', 'warn') : ''}</div>
      <div class="nw-card-actions">
        <a class="nw-text-link" href="/watch.html?stationId=${encodeURIComponent(station.id)}" title="Open Watch tuned to this station">Watch</a>
        <a class="nw-text-link" href="${produceHref}">Producer</a>
        <a class="nw-text-link" href="${publishHref}">Publish</a>
        <a class="nw-text-link" href="${publishHref.replace('/publish.html', '/control.html')}#output">Control</a>
        <a class="nw-text-link" href="#stations" data-nw-open-station="${esc(station.id)}">Manage</a>
      </div>
    </article>`;
  }).join('');
  filterStations();
}

function renderOverviewReadiness() {
  const wrap = $('nw-overview-readiness');
  if (!wrap) return;
  if (!state.network) { wrap.innerHTML = offlineMarkup(); return; }
  const inv = collectInventory();
  const rows = [
    ['Episodes in network', inv.episodes.length, inv.hasEditorial ? `${inv.editorialCount} episode(s) carry an editorial policy.` : 'No editorial policies are set on any episode.'],
    ['Broadcastable', inv.broadcastableCount, inv.broadcastableCount === inv.episodes.length ? 'All episodes pass the broadcastable check.' : `${inv.episodes.length - inv.broadcastableCount} episode(s) blocked from enabled stations and exports until editorial review.`],
    ['In a station playlist', inv.inPlaylist, inv.playlistMissing ? `${inv.playlistMissing} playlist reference(s) do not match an episode.` : `${inv.playlistRefs} playlist entr${inv.playlistRefs === 1 ? 'y' : 'ies'} · all resolve.`],
    ['In weekly slots or overrides', inv.inSchedule, `${inv.weeklySlots} weekly slot(s) and ${inv.overrides} one-time override(s) across all stations.`],
    ['Not referenced anywhere', inv.unreferenced, inv.unreferenced ? 'Not in any playlist or schedule yet.' : 'Every episode is referenced.'],
  ];
  wrap.innerHTML = `<ul class="nw-readiness-list">${rows.map(([label, value, sub]) => `<li><div><span class="nw-readiness-label">${esc(label)}</span><small>${esc(sub)}</small></div><strong>${esc(String(value))}</strong></li>`).join('')}</ul>`;
}

function renderOverviewProduction() {
  const wrap = $('nw-overview-production');
  if (!wrap) return;
  if (!state.network) { wrap.innerHTML = offlineMarkup(); return; }
  const activeRender = (state.jobs || []).filter(job => job && ACTIVE_JOB.has(job.status));
  const activeFactory = (state.factory || []).filter(job => job && ACTIVE_FACTORY.has(job.status));
  const activeProjects = activeCreativeProjects();
  const group = (title, total, error, items, emptyText) => {
    const body = error && !items.length
      ? `<p class="nw-inline-error">Unavailable: ${esc(error)}</p>`
      : items.length ? `<ul class="nw-mini-list">${items.join('')}</ul>` : `<p class="nw-muted">${esc(emptyText)}</p>`;
    return `<div class="nw-prod-group"><h4>${esc(title)} <span class="nw-muted">· ${items.length} active / ${total} total</span></h4>${body}${error && items.length ? `<p class="nw-inline-error">Latest refresh failed: ${esc(error)}</p>` : ''}</div>`;
  };
  const renderItems = activeRender.slice(0, 4).map(job => {
    const pct = Math.round(Math.max(0, Math.min(1, Number(job.progress) || 0)) * 100);
    return `<li><span class="nw-mini-title">${esc(job.title || episodeById(job.episodeId)?.title || job.episodeId || 'Export')}</span>${pill(job.status === 'running' ? `Running ${pct}%` : 'Queued', JOB_TONES[job.status] || 'info')}</li>`;
  });
  const factoryItems = activeFactory.slice(0, 3).map(job => `<li><span class="nw-mini-title">${esc(job.title || episodeById(job.episodeId)?.title || job.episodeId || job.id)}</span>${pill(job.status, JOB_TONES[job.status] || 'info')}</li>`);
  const projectItems = activeProjects.slice(0, 3).map(project => `<li><span class="nw-mini-title"><a href="/create.html?project=${encodeURIComponent(project.id)}">${esc(project.title || 'Untitled episode')}</a></span>${pill(String(project.status || 'draft').replaceAll('_', ' '), PROJECT_TONES[project.status] || 'muted')}</li>`);
  wrap.innerHTML = `<div class="nw-prod-groups">
    ${group('Export jobs', (state.jobs || []).length, state.errors.jobs, renderItems, 'No render jobs running.')}
    ${group('Factory queue', (state.factory || []).length, state.errors.factory, factoryItems, 'No factory jobs running.')}
    ${group('Creative projects', (state.projects || []).length, state.errors.projects, projectItems, 'No active creative projects.')}
  </div>
  <p class="nw-hint"><a class="nw-text-link" href="#production">Open Production</a> · <a class="nw-text-link" href="/control.html#factory">Automation</a> · <a class="nw-text-link" href="/control.html#autopilot">Autopilot</a> · <a class="nw-text-link" href="/create.html">Create</a></p>`;
}

function renderOverview() {
  renderOverviewErrors();
  if (!state.network) {
    if (!state.loading) {
      $('nw-overview-stats').innerHTML = '<p class="nw-empty">Network state is unavailable. Use Refresh network to retry.</p>';
      $('nw-overview-stations').innerHTML = '<p class="nw-empty">Waiting for /api/tv.</p>';
      $('nw-overview-readiness').innerHTML = '<p class="nw-empty">Waiting for /api/tv.</p>';
      $('nw-overview-production').innerHTML = '<p class="nw-empty">Waiting for /api/tv.</p>';
    }
    return;
  }
  renderOverviewStats();
  renderOverviewStations();
  renderOverviewReadiness();
  renderOverviewProduction();
}

// ---------------------------------------------------------------------------
// Stations
// ---------------------------------------------------------------------------
const F = {
  id: $('nw-station-id'), number: $('nw-station-number'), name: $('nw-station-name'), logo: $('nw-station-logo'),
  accent: $('nw-station-accent'), accentPicker: $('nw-station-accent-picker'), enabled: $('nw-station-enabled'),
};
const stationForm = $('nw-station-form');

function nextStationId() {
  const ids = new Set((state.network?.stations ?? []).map(station => station.id));
  let id;
  do { id = 'st-' + Math.random().toString(36).slice(2, 8); } while (ids.has(id));
  return id;
}

function nextChannelNumber() {
  const stations = state.network?.stations ?? [];
  const used = new Set(stations.map(station => String(station.number)));
  const numbers = stations.map(station => Number(station.number)).filter(Number.isFinite);
  let n = (numbers.length ? Math.max(...numbers) : 0) + 1;
  let candidate = String(n).padStart(2, '0');
  while (used.has(candidate)) { n++; candidate = String(n).padStart(2, '0'); }
  return candidate;
}

function preservedSummary(station) {
  const parts = [];
  parts.push(station.programming ? `programming (${station.programming.timeZone}, ${station.programming.slots?.length ?? 0} weekly slot(s), ${station.programming.overrides?.length ?? 0} override(s))` : 'no weekly programming');
  parts.push(Number.isFinite(station.takeUntil) ? `take override until ${new Date(station.takeUntil).toLocaleString()}` : 'no take override');
  parts.push(station.sound ? 'station sound' : 'no station sound');
  parts.push(station.artDirection ? 'art direction' : 'no art direction');
  parts.push(`start clock (${new Date(station.start).toLocaleString()})`);
  parts.push(`current playlist (${station.playlist?.length ?? 0} item(s))`);
  return 'Preserved on save: ' + parts.join(' · ') + '.';
}

function updateStationModePill() {
  const el = $('nw-station-mode');
  if (!el) return;
  el.textContent = state.ui.stationDirty ? 'Unsaved changes' : state.ui.stationNew ? 'New station' : 'Editing';
  el.className = 'rz-status-pill nw-pill ' + (state.ui.stationDirty ? 'nw-pill--warn' : state.ui.stationNew ? 'nw-pill--info' : 'nw-pill--muted');
  el.setAttribute('data-tone', state.ui.stationDirty ? 'warning' : state.ui.stationNew ? 'info' : 'neutral');
}

function syncStationFormBusy() {
  const isBusy = busy('station-save');
  const saveBtn = $('nw-station-save');
  if (saveBtn) { saveBtn.disabled = isBusy || !state.network; saveBtn.textContent = isBusy ? 'Saving…' : state.ui.stationNew ? 'Create station' : 'Save station'; }
  if (stationForm) stationForm.setAttribute('aria-busy', String(isBusy));
  for (const btn of document.querySelectorAll('[data-action="station-reset"]')) btn.disabled = isBusy || !state.network;
}

function populateStationForm({ force = false } = {}) {
  if (!stationForm || !state.network) return;
  if (!state.ui.stationNew && !stationById(state.ui.stationSelectedId)) {
    const first = state.network.stations?.[0];
    if (first) state.ui.stationSelectedId = first.id; else state.ui.stationNew = true;
  }
  const isNew = state.ui.stationNew;
  const station = isNew ? null : stationById(state.ui.stationSelectedId);
  const key = isNew ? '__new__' : station?.id || '';
  // Keep whatever is already in the form for this target (including in-progress
  // edits and freshly suggested new-station IDs) until a forced repopulation.
  if (!force && stationForm.dataset.formFor === key) { updateStationModePill(); syncStationFormBusy(); return; }
  const data = station || { id: nextStationId(), name: '', number: nextChannelNumber(), logo: 'TV', accent: '#f5b942', enabled: true, start: Date.now(), playlist: [] };
  const accent = safeAccent(data.accent);
  F.id.value = data.id; F.id.readOnly = !isNew;
  F.number.value = data.number ?? ''; F.name.value = data.name ?? ''; F.logo.value = data.logo ?? '';
  F.accent.value = accent; F.accentPicker.value = accent; F.enabled.checked = Boolean(data.enabled);
  stationForm.dataset.formFor = key;
  state.ui.stationDirty = false;
  $('nw-station-form-title').textContent = isNew ? 'New station' : `Edit station · ${data.name}`;
  $('nw-station-form-sub').textContent = isNew
    ? 'A new station starts with an empty playlist and a clock set to now. Save it before adding episodes.'
    : `ID ${station.id} · clock anchor ${new Date(station.start).toLocaleString()}`;
  $('nw-station-preserved').textContent = isNew
    ? 'New stations have no weekly programming, take override, sound, art direction or playlist until you add them.'
    : preservedSummary(station);
  updateStationModePill();
  syncStationFormBusy();
}

function onStationFormEdit(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.id === 'nw-station-accent' && /^#[0-9a-fA-F]{6}$/.test(target.value)) F.accentPicker.value = target.value.toLowerCase();
  if (target.id === 'nw-station-accent-picker') F.accent.value = target.value;
  if (state.ui.stationDirty) return;
  state.ui.stationDirty = true;
  updateStationModePill();
}

function readStationForm() {
  return {
    id: F.id.value.trim(), name: F.name.value.trim(), number: F.number.value.trim(), logo: F.logo.value.trim(),
    accent: F.accent.value.trim().toLowerCase(), enabled: F.enabled.checked,
  };
}

function renderStationList() {
  const wrap = $('nw-station-list');
  if (!wrap) return;
  const newBtn = document.querySelector('.nw-station-list-card [data-action="station-new"]');
  if (newBtn) {
    newBtn.setAttribute('aria-pressed', String(state.ui.stationNew));
    newBtn.classList.toggle('is-active', state.ui.stationNew);
    newBtn.disabled = busy('station-save') || busy('playlist') || !state.network;
  }
  if (!state.network) { wrap.innerHTML = offlineMarkup(); return; }
  const stations = state.network.stations ?? [];
  if (!stations.length) { wrap.innerHTML = '<p class="nw-empty">No stations exist yet. Use New station to create the first one.</p>'; return; }
  wrap.innerHTML = stations.map(station => {
    const selected = !state.ui.stationNew && station.id === state.ui.stationSelectedId;
    const accent = safeAccent(station.accent), ink = inkFor(station.accent);
    return `<button type="button" class="nw-station-item ${selected ? 'is-active' : ''}" data-action="station-select" data-station-id="${esc(station.id)}" aria-pressed="${selected}" ${busy('station-save') || busy('playlist') ? 'disabled' : ''}>
      <span class="nw-logo" style="--nw-accent:${accent};--nw-ink:${ink}">${esc(station.logo || station.number)}</span>
      <span class="nw-station-item-main"><strong>${esc(station.number)} · ${esc(station.name)}</strong><small>${esc(station.id)} · ${station.playlist?.length ?? 0} in playlist${station.programming ? ' · scheduled' : ''}</small></span>
      ${pill(station.enabled ? 'Enabled' : 'Disabled', station.enabled ? 'ok' : 'muted')}
    </button>`;
  }).join('');
}

function playlistAddable(station) {
  const inList = new Set(station.playlist ?? []);
  return (state.network?.episodes ?? []).filter(episode => !inList.has(episode.id) && (!station.enabled || broadcastable(episode)));
}

function syncPlaylistButtons() {
  const addBtn = $('nw-playlist-add-btn');
  if (addBtn) addBtn.disabled = busy('playlist') || busy('station-save') || state.ui.stationNew || !stationById(state.ui.stationSelectedId) || !state.ui.playlistAdd;
}

function renderPlaylist() {
  const wrap = $('nw-playlist'), sub = $('nw-playlist-sub'), addSel = $('nw-playlist-add'), publishLink = $('nw-station-publish-link');
  if (!wrap) return;
  const newBtn = document.querySelector('.nw-station-list-card [data-action="station-new"]');
  if (newBtn) newBtn.disabled = busy('station-save') || busy('playlist') || !state.network;
  if (!state.network) { wrap.innerHTML = offlineMarkup(); if (sub) sub.textContent = 'Waiting for network state.'; setOptions(addSel, [], ''); syncPlaylistButtons(); return; }
  const isNew = state.ui.stationNew;
  const station = isNew ? null : stationById(state.ui.stationSelectedId);
  if (!station) {
    wrap.innerHTML = `<p class="nw-empty">${isNew ? 'Save the new station first, then add episodes to its playlist.' : 'No station selected.'}</p>`;
    if (sub) sub.textContent = isNew ? 'New station — playlist is empty until saved.' : 'Select a station.';
    setOptions(addSel, [], '');
    if (publishLink) publishLink.href = '/publish.html';
    syncPlaylistButtons();
    return;
  }
  const playlist = Array.isArray(station.playlist) ? station.playlist : [];
  const at = station.enabled ? scheduleAt(station) : () => null;
  let current = null; try { current = at(Date.now()); } catch { current = null; }
  const addable = playlistAddable(station);
  const availableIds = addable.map(episode => episode.id);
  if (!availableIds.includes(state.ui.playlistAdd)) state.ui.playlistAdd = availableIds[0] || '';
  setOptions(addSel, addable.length
    ? addable.map(episode => ({ value: episode.id, label: `${episodeLabel(episode)} (${kindLabel(episode.kind)}, ${fmtDuration(durMs(episode) / 1000)})` }))
    : [{ value: '', label: 'No addable episodes', disabled: true }], state.ui.playlistAdd);
  if (sub) sub.textContent = `${station.number} · ${station.name} · ${playlist.length} of 500 item(s)${station.enabled ? ' · station live' : ' · station disabled'}. Playback starts with the first item when the station clock restarts.`;
  const firstExisting = playlist.find(id => episodeById(id));
  if (publishLink) publishLink.href = `/publish.html?stationId=${encodeURIComponent(station.id)}${firstExisting ? `&episodeId=${encodeURIComponent(firstExisting)}` : ''}`;
  syncPlaylistButtons();
  if (!playlist.length) {
    wrap.innerHTML = `<p class="nw-empty">${station.enabled && station.programming ? 'Playlist is empty. Weekly programming still airs; add episodes for gaps and loop playout.' : 'Playlist is empty — the station is off air until an episode is added or a weekly slot/override airs.'}</p>`;
    return;
  }
  const isBusy = busy('playlist');
  wrap.innerHTML = `<ol class="nw-playlist-list">${playlist.map((id, index) => {
    const episode = episodeById(id);
    const isCurrent = Boolean(episode && current && current.episode?.id === id && index === playlist.indexOf(id));
    const title = episode ? episodeLabel(episode) : id;
    const meta = episode ? `${esc(kindLabel(episode.kind))} · ${fmtDuration(durMs(episode) / 1000)} · ` : '';
    return `<li class="nw-playlist-item ${episode ? '' : 'is-missing'} ${isCurrent ? 'is-current' : ''}" data-episode-id="${esc(id)}">
      <span class="nw-playlist-index" aria-hidden="true">${index + 1}</span>
      <div class="nw-playlist-main">
        <div class="nw-playlist-title">${episode ? `<a href="/produce.html?episodeId=${encodeURIComponent(id)}">${esc(title)}</a>` : `<span>${esc(title)}</span>`} ${isCurrent ? pill('Airing now', 'ok') : ''} ${index === 0 ? pill('First in loop', 'info') : ''} ${episode ? '' : pill('Missing episode', 'err')}</div>
        <div class="nw-job-meta">${meta}<span class="nw-mono">${esc(id)}</span></div>
      </div>
      <div class="nw-playlist-actions">
        <button type="button" class="rz-btn rz-btn-secondary nw-btn nw-btn-sm" data-action="playlist-up" data-index="${index}" aria-label="Move ${esc(title)} earlier" ${index === 0 || isBusy ? 'disabled' : ''}>↑ Up</button>
        <button type="button" class="rz-btn rz-btn-secondary nw-btn nw-btn-sm" data-action="playlist-down" data-index="${index}" aria-label="Move ${esc(title)} later" ${index === playlist.length - 1 || isBusy ? 'disabled' : ''}>↓ Down</button>
        <button type="button" class="rz-btn rz-btn-secondary nw-btn nw-btn-sm nw-btn-danger-ghost" data-action="playlist-remove" data-index="${index}" aria-label="Remove ${esc(title)} from playlist" ${isBusy ? 'disabled' : ''}>Remove</button>
      </div>
    </li>`;
  }).join('')}</ol>`;
}

function renderStations() {
  if (state.network) populateStationForm();
  renderStationList();
  renderPlaylist();
  syncStationFormBusy();
}

async function selectStation(id, makeNew = false) {
  if (busy('station-save') || busy('playlist')) return;
  if (!state.network) return;
  if (state.ui.stationDirty) {
    const ok = await confirmAction({
      title: 'Discard unsaved station changes?',
      message: 'The station form has unsaved edits. Switch station and discard them?',
      details: ['Playlist changes already saved are not affected.'], confirmLabel: 'Discard changes', tone: 'danger',
    });
    if (!ok) return;
  }
  state.ui.stationNew = makeNew;
  if (!makeNew) { state.ui.stationSelectedId = id; state.ui.playlistAdd = ''; }
  state.ui.stationDirty = false;
  setNotice('station', ''); setNotice('playlist', '');
  populateStationForm({ force: true });
  renderStations();
  if (!makeNew) syncShellContext({ stationId: id });
}

async function saveStation() {
  if (busy('station-save') || !state.network) return;
  const values = readStationForm();
  const isNew = state.ui.stationNew;
  const existing = isNew ? null : stationById(state.ui.stationSelectedId);
  const clean = /^[A-Za-z0-9_-]{1,96}$/.test(values.id), accent = /^#[0-9a-f]{6}$/.test(values.accent);
  const fail = (message, focus) => { setNotice('station', message, 'error'); try { focus?.focus(); } catch { /* optional */ } };
  if (!clean) return fail('Station ID must be 1–96 letters, digits, underscores or hyphens.', F.id);
  if (!values.name) return fail('Enter a station name.', F.name);
  if (!values.number) return fail('Enter a channel number.', F.number);
  if (!values.logo) return fail('Enter logo text for the station badge.', F.logo);
  if (!accent) return fail('Use a six-digit hex accent such as #f5b942.', F.accent);
  if (isNew && stationById(values.id)) return fail(`Station ID “${values.id}” already exists. Choose another ID.`, F.id);
  if (!isNew && !existing) return fail('That station is no longer in the loaded network. Reset the form or refresh.', F.id);
  const clash = (state.network.stations ?? []).find(station => station.id !== (existing?.id ?? values.id) && String(station.number) === values.number);
  if (clash) return fail(`Channel number ${values.number} is already used by ${clash.number} ${clash.name}. Choose a unique number.`, F.number);
  const station = isNew
    ? { id: values.id, name: values.name, number: values.number, logo: values.logo, accent: values.accent, enabled: values.enabled, start: Date.now(), playlist: [] }
    : { ...existing, name: values.name, number: values.number, logo: values.logo, accent: values.accent, enabled: values.enabled };
  if (existing && existing.enabled && !values.enabled) {
    const ok = await confirmAction({
      title: 'Disable station and take it off air?',
      message: `Save “${existing.name}” (channel ${existing.number}) as disabled? It stops airing immediately and cannot take programs.`,
      details: ['Playlist, weekly programming, take override, sound and art direction are kept.', 'There is no station delete; re-enable it here at any time.'],
      confirmLabel: 'Disable station', tone: 'danger',
    });
    if (!ok) return;
  }
  setBusy('station-save', true); syncStationFormBusy(); renderStationList(); syncPlaylistButtons(); updateStationModePill();
  shellSave('saving', isNew ? 'Creating station…' : 'Saving station…');
  setNotice('station', isNew ? 'Creating station…' : 'Saving station…', 'info');
  try {
    await api('/api/tv', { body: { revision: state.network.revision, operations: [{ type: 'station.save', station }] } });
    const fresh = applyNetwork(await readNetwork());
    state.ui.stationSelectedId = station.id; state.ui.stationNew = false; state.ui.stationDirty = false;
    state.ui.playlistAdd = '';
    ensureSelections();
    populateStationForm({ force: true });
    setBusy('station-save', false);
    renderAll();
    const saved = stationById(station.id);
    setNotice('station', `Saved “${saved?.name ?? station.name}” (channel ${saved?.number ?? station.number}) at revision ${fresh.revision} · ${saved?.enabled ? 'enabled' : 'disabled'} · ${saved?.playlist?.length ?? 0} playlist item(s). Read back from /api/tv.`, 'ok');
    shellSave('saved', `Station saved · revision ${fresh.revision}`);
    shellRefresh();
    if (!isNew) syncShellContext({ stationId: station.id });
  } catch (error) {
    setBusy('station-save', false);
    if (error.status === 409) {
      const recovered = await recoverConflict();
      if (recovered) setNotice('station', `Conflict: the network changed before this save (${esc(error.message)}). Reloaded authoritative revision ${state.network?.revision ?? '?'} and reset the form to the latest values. Review the latest state and apply your edits again.`, 'warn');
    } else {
      syncStationFormBusy(); renderStationList(); syncPlaylistButtons(); updateStationModePill();
      setNotice('station', `Could not save station: ${error.message}`, 'error');
      shellSave('error', 'Station save failed');
    }
  }
}

async function recoverConflict() {
  try {
    const fresh = applyNetwork(await readNetwork());
    state.ui.stationDirty = false;
    ensureSelections();
    populateStationForm({ force: true });
    renderAll();
    shellSave('error', 'Conflict — latest network reloaded');
    shellRefresh();
    return true;
  } catch (error) {
    state.errors.tv = error.message;
    renderAll();
    return false;
  }
}

async function mutatePlaylist(stationId, nextPlaylist, successBase) {
  if (busy('playlist') || busy('station-save')) return;
  const base = stationById(stationId);
  if (!base) { setNotice('playlist', 'That station is no longer in the loaded network. Refresh and try again.', 'error'); return; }
  setBusy('playlist', true); syncPlaylistButtons(); renderPlaylist(); renderStationList();
  shellSave('saving', 'Saving playlist…');
  try {
    // Spread the latest authoritative station so programming, takeUntil, sound,
    // artDirection and the start clock are all preserved.
    const station = { ...base, playlist: nextPlaylist };
    await api('/api/tv', { body: { revision: state.network.revision, operations: [{ type: 'station.save', station }] } });
    const fresh = applyNetwork(await readNetwork());
    ensureSelections();
    setBusy('playlist', false);
    renderAll();
    const saved = stationById(stationId);
    const firstId = saved?.playlist?.[0];
    setNotice('playlist', `${successBase} at revision ${fresh.revision}. Read back from /api/tv: ${saved?.playlist?.length ?? 0} item(s); first in loop “${episodeById(firstId)?.title ?? firstId ?? '—'}”.`, 'ok');
    shellSave('saved', `Playlist saved · revision ${fresh.revision}`);
    shellRefresh();
  } catch (error) {
    setBusy('playlist', false);
    if (error.status === 409) {
      const recovered = await recoverConflict();
      if (recovered) setNotice('playlist', `Conflict: the network changed before this playlist update (${error.message}). Reloaded authoritative revision ${state.network?.revision ?? '?'}; review the playlist and try again.`, 'warn');
    } else {
      renderStations();
      setNotice('playlist', `Could not update playlist: ${error.message}`, 'error');
      shellSave('error', 'Playlist save failed');
    }
  }
}

async function addPlaylist() {
  if (busy('playlist') || state.ui.stationNew) return;
  const station = stationById(state.ui.stationSelectedId), episode = episodeById(state.ui.playlistAdd);
  if (!station) { setNotice('playlist', 'Select an existing station first.', 'warn'); return; }
  if (!episode) { setNotice('playlist', 'Choose an episode to add.', 'warn'); return; }
  if (!broadcastable(episode) && station.enabled) { setNotice('playlist', `“${episode.title}” needs editorial review before it can join an enabled station. Review it in Control → Editorial.`, 'error'); return; }
  if (station.playlist.includes(episode.id)) { setNotice('playlist', `“${episode.title}” is already in this playlist.`, 'info'); return; }
  const ok = await confirmAction({
    title: 'Add episode to playlist?',
    message: `Add “${episode.title}” to the end of ${station.number} ${station.name}’s playlist?`,
    details: [
      station.enabled ? 'The station is enabled, so the episode joins the on-air loop immediately.' : 'The station is disabled; the change applies when it is enabled.',
      `Playlist length: ${station.playlist.length} → ${Math.min(500, station.playlist.length + 1)} of 500.`,
      `Program duration: ${fmtDuration(durMs(episode) / 1000)}.`,
    ], confirmLabel: 'Add to playlist',
  });
  if (!ok) return;
  await mutatePlaylist(station.id, [...station.playlist, episode.id], `Added “${episode.title}” to ${station.number} ${station.name}’s playlist`);
}

async function removePlaylist(index) {
  if (busy('playlist') || state.ui.stationNew) return;
  const station = stationById(state.ui.stationSelectedId);
  if (!station) return;
  const id = station.playlist[index];
  if (id === undefined) return;
  const episode = episodeById(id), title = episode?.title || id;
  const now = Date.now();
  const slot = station.enabled ? scheduleAt(station)(now) : null;
  const airing = Boolean(slot && slot.episode?.id === id);
  const ok = await confirmAction({
    title: 'Remove episode from playlist?',
    message: `Remove “${title}” from ${station.number} ${station.name}’s playlist?`,
    details: [
      airing ? 'This episode is airing now — playout moves to the next playlist item immediately.' : 'If the station is enabled, the loop changes immediately.',
      `Playlist length: ${station.playlist.length} → ${station.playlist.length - 1}.`,
      'The episode itself is not deleted; it stays in the network inventory.',
    ], confirmLabel: 'Remove from playlist', tone: 'danger',
  });
  if (!ok) return;
  await mutatePlaylist(station.id, station.playlist.filter((_, i) => i !== index), `Removed “${title}” from ${station.number} ${station.name}’s playlist`);
}

async function movePlaylist(index, delta) {
  if (busy('playlist') || state.ui.stationNew) return;
  const station = stationById(state.ui.stationSelectedId);
  if (!station) return;
  const target = index + delta;
  if (target < 0 || target >= station.playlist.length) return;
  const id = station.playlist[index], other = station.playlist[target];
  const episode = episodeById(id), title = episode?.title || id;
  const ok = await confirmAction({
    title: delta < 0 ? 'Move episode earlier?' : 'Move episode later?',
    message: `Move “${title}” ${delta < 0 ? 'up one place' : 'down one place'} in ${station.number} ${station.name}’s playlist?`,
    details: [
      delta < 0 ? `It will sit before “${episodeById(other)?.title || other}”.` : `It will sit after “${episodeById(other)?.title || other}”.`,
      station.enabled ? 'Playlist order changes immediately for the enabled station.' : 'The station is disabled; the new order applies when it is enabled.',
      'Weekly slots and overrides are not changed.',
    ], confirmLabel: delta < 0 ? 'Move earlier' : 'Move later',
  });
  if (!ok) return;
  const next = [...station.playlist];
  [next[index], next[target]] = [next[target], next[index]];
  await mutatePlaylist(station.id, next, `Moved “${title}” ${delta < 0 ? 'earlier' : 'later'} in ${station.number} ${station.name}’s playlist`);
}

// ---------------------------------------------------------------------------
// Programming
// ---------------------------------------------------------------------------
function episodeLink(id) {
  const episode = episodeById(id);
  return episode
    ? `<a href="/produce.html?episodeId=${encodeURIComponent(id)}">${esc(episodeLabel(episode))}</a>`
    : `<span class="nw-warn-text">${esc(id)} (missing episode)</span>`;
}

function renderProgrammingSummary(station) {
  const wrap = $('nw-prog-summary');
  if (!wrap) return;
  const now = Date.now();
  const playlist = Array.isArray(station.playlist) ? station.playlist : [];
  const at = station.enabled ? scheduleAt(station) : () => null;
  let current = null; try { current = at(now); } catch { current = null; }
  const zone = stationZone(station), prog = station.programming;
  const overridden = Number.isFinite(station.takeUntil) && station.takeUntil > now;
  const parts = [];
  parts.push(`<div class="nw-entity-head">
    <span class="nw-logo" style="--nw-accent:${safeAccent(station.accent)};--nw-ink:${inkFor(station.accent)}">${esc(station.logo || station.number)}</span>
    <div class="nw-entity-title"><strong>${esc(station.number)} · ${esc(station.name)}</strong><small>${esc(station.id)} · loop anchor ${esc(new Date(station.start).toLocaleString())}</small></div>
    <div class="nw-entity-pills">${pill(station.enabled ? 'Enabled' : 'Disabled', station.enabled ? 'ok' : 'muted')} ${pill(`Zone: ${zone}`, 'info')}</div>
  </div>`);
  parts.push(`<dl class="nw-dl">
    <div><dt>Playlist loop</dt><dd>${playlist.length} item(s)${playlist.length ? ` · first “${esc(episodeById(playlist[0])?.title ?? playlist[0])}”` : ' · empty'}${station.enabled ? '' : ' · station disabled'}</dd></div>
    <div><dt>Take override</dt><dd>${overridden ? `Active until ${esc(fmtDateTime(station.takeUntil))} (${untilSpan(station.takeUntil, 'left')} left) — weekly slots and overrides resume afterwards` : Number.isFinite(station.takeUntil) ? `Expired ${esc(fmtDateTime(station.takeUntil))}` : 'None'}</dd></div>
    <div><dt>Weekly programming</dt><dd>${prog ? `${prog.slots?.length ?? 0} weekly slot(s) · ${prog.overrides?.length ?? 0} one-time override(s) · ${esc(prog.timeZone)}` : 'None — the playlist loops from the station start clock'}</dd></div>
  </dl>`);
  if (prog) {
    const slots = prog.slots ?? [], overrides = prog.overrides ?? [];
    parts.push(`<div class="nw-program-block"><h4>Weekly slots <span class="nw-muted">· station local time (${esc(prog.timeZone)})</span></h4>${slots.length
      ? `<ul class="nw-program-list">${slots.map(row => `<li><span class="nw-program-when">${esc(DAY_NAMES[row.day] ?? row.day)} ${esc(row.start)}</span><span class="nw-program-main">${episodeLink(row.episodeId)} <span class="nw-muted">· ${esc(String(row.minutes))} min${row.locked ? ' · locked' : ''}</span></span></li>`).join('')}</ul>`
      : '<p class="nw-empty-inline">No weekly slots.</p>'}</div>`);
    parts.push(`<div class="nw-program-block"><h4>One-time overrides <span class="nw-muted">· stored as UTC epoch milliseconds</span></h4>${overrides.length
      ? `<ul class="nw-program-list">${overrides.map(row => `<li><span class="nw-program-when">${esc(fmtZone(row.start, prog.timeZone, { weekday: true, date: true }))}</span><span class="nw-program-main">${episodeLink(row.episodeId)} <span class="nw-muted">· ${esc(String(row.minutes))} min · ${esc(new Date(row.start).toISOString().slice(0, 16).replace('T', ' '))} UTC</span></span></li>`).join('')}</ul>`
      : '<p class="nw-empty-inline">No one-time overrides.</p>'}</div>`);
  } else {
    parts.push('<p class="nw-hint">No weekly slots or overrides exist for this station. Add them in the Control room schedule editor (opened above).</p>');
  }
  parts.push(`<div class="nw-program-block"><h4>Station queue <span class="nw-muted">· ${playlist.length} in playlist</span></h4>${playlist.length
    ? `<ol class="nw-queue-list">${playlist.map(id => { const episode = episodeById(id); const isNow = Boolean(episode && current && current.episode?.id === id); return `<li class="${episode ? '' : 'is-missing'}"><span class="nw-queue-main">${episode ? `<a href="/produce.html?episodeId=${encodeURIComponent(id)}">${esc(episodeLabel(episode))}</a>` : esc(id)} ${isNow ? pill('On air now', 'ok') : ''} ${episode ? `<span class="nw-muted">· ${esc(kindLabel(episode.kind))} · ${esc(fmtDuration(durMs(episode) / 1000))}</span>` : pill('Missing episode', 'err')}</span></li>`; }).join('')}</ol>`
    : '<p class="nw-empty-inline">The queue is empty. Add episodes in Stations or Publish.</p>'}</div>`);
  const outside = [];
  for (const key of ['slots', 'overrides']) for (const row of prog?.[key] ?? []) if (row?.episodeId && !playlist.includes(row.episodeId) && !outside.includes(row.episodeId)) outside.push(row.episodeId);
  if (outside.length) parts.push(`<div class="nw-program-block"><h4>Scheduled outside the queue</h4><ul class="nw-queue-list">${outside.map(id => `<li>${episodeLink(id)}</li>`).join('')}</ul></div>`);
  wrap.innerHTML = parts.join('');
}

function renderProgrammingAirings(station) {
  const wrap = $('nw-prog-airings'), zoneEl = $('nw-prog-zone');
  if (!wrap) return;
  const now = Date.now(), zone = stationZone(station);
  zoneEl.textContent = station.programming?.timeZone ? `Zone: ${zone}` : `Zone: ${zone} (browser local)`;
  if (!station.enabled) { wrap.innerHTML = '<p class="nw-empty">Station is disabled — off air. Enable it in Stations to resume playout.</p>'; return; }
  if (!state.playout) { wrap.innerHTML = '<p class="nw-empty">Playout unavailable. Refresh to retry.</p>'; return; }
  let at, slots;
  try { at = scheduleAt(station); slots = airingsFrom(station, at, now, 8); }
  catch (error) { wrap.innerHTML = `<p class="nw-empty">Could not compile the schedule: ${esc(error.message)}</p>`; return; }
  if (!slots.length) { wrap.innerHTML = `<p class="nw-empty">No airings are scheduled.${(station.playlist ?? []).length ? ' Check that playlist episodes have playable lines.' : ' Add episodes to the playlist or a weekly slot.'}</p>`; return; }
  wrap.innerHTML = `<ol class="nw-airings">${slots.map(slot => {
    const isNow = slot.start <= now && slot.end > now;
    const sameDay = fmtZone(slot.start, zone, { date: true }) === fmtZone(slot.end, zone, { date: true });
    const startLabel = fmtZone(slot.start, zone, { weekday: true, date: !isNow });
    const endLabel = sameDay ? fmtZone(slot.end, zone) : fmtZone(slot.end, zone, { weekday: true, date: true });
    return `<li class="nw-airing ${isNow ? 'is-now' : ''}">
      <div class="nw-airing-time"><strong>${esc(isNow ? 'Now' : startLabel)}</strong><span>${esc(isNow ? `until ${fmtZone(slot.end, zone, { date: !sameDay })}` : `→ ${endLabel}`)}</span></div>
      <div class="nw-airing-main"><span class="nw-airing-title">${esc(episodeLabel(slot.episode))}</span><span class="nw-airing-meta">${esc(kindLabel(slot.episode.kind))} · ${esc(fmtDuration(durMs(slot.episode) / 1000))}${slot.branch ? ` · audience branch: ${esc(slot.branch.label || slot.branch.optionId || 'winner')}` : ''}${!isNow && slot.start > now ? ` · ${untilSpan(slot.start, 'in')}` : ''}</span></div>
    </li>`;
  }).join('')}</ol>
  <p class="nw-hint">Compiled with the shared scheduler from the current network snapshot; times are in ${esc(zone)}${station.programming?.timeZone ? '' : ' (browser local zone — the station has no time zone set)'}. Airings repeat inside longer slots; off-air gaps are skipped.</p>`;
}

function renderEpisodeTable() {
  const tbody = $('nw-prog-episodes'), countEl = $('nw-prog-count');
  if (!tbody) return;
  if (!state.network) { tbody.innerHTML = `<tr><td colspan="6">${offlineMarkup()}</td></tr>`; if (countEl) countEl.textContent = 'Waiting for network state.'; return; }
  const episodes = state.network.episodes ?? [];
  const usage = usageMap();
  const query = state.ui.progEpisodeQuery.trim().toLowerCase();
  const usedOnly = Boolean(state.ui.progUsedOnly);
  let shown = 0, usedCount = 0;
  const rows = [];
  for (const episode of episodes) {
    const used = usage.has(episode.id);
    if (used) usedCount++;
    if (usedOnly && !used) continue;
    const { label, description, tags = [] } = state.metadata.get(episode.id) ?? {};
    if (query) {
      const hay = [episode.title, episode.id, episode.kind, ...(episode.cast ?? []), label, description, ...tags].filter(Boolean).join(' ').toLowerCase();
      if (!hay.includes(query)) continue;
    }
    shown++;
    const refs = used ? Array.from(usage.get(episode.id).values()) : [];
    const usageHtml = refs.length
      ? `<div class="nw-chip-row">${refs.map(ref => `<a class="nw-chip ${ref.station.enabled ? '' : 'is-disabled'}" href="#programming" data-nw-jump-station="${esc(ref.station.id)}" data-nw-jump-episode="${esc(episode.id)}" title="Show channel ${esc(ref.station.number)} ${esc(ref.station.name)} in Programming">${esc(ref.station.number)} ${esc(ref.station.name)} · ${esc(Array.from(ref.kinds).join(' + '))}</a>`).join('')}</div>`
      : '<span class="nw-muted">Unreferenced</span>';
    rows.push(`<tr class="${state.ui.progHighlightEpisode === episode.id ? 'is-highlight' : ''}" data-episode-id="${esc(episode.id)}">
      <td><div class="nw-ep-details">
        ${label ? `<strong>${esc(label)}</strong>` : ''}
        <div class="nw-ep-title"><strong>${esc(episode.title)}</strong>${broadcastable(episode) ? '' : pill('Needs editorial review', 'warn')}</div>
        <small class="nw-mono">${esc(episode.id)}</small>
        ${description ? `<p>${esc(description)}</p>` : ''}
        ${tags.length ? `<div class="nw-chip-row">${tags.map(tag => pill(tag)).join('')}</div>` : ''}
      </div></td>
      <td>${pill(kindLabel(episode.kind), 'info')}</td>
      <td>${esc((episode.cast ?? []).filter(Boolean).join(', ') || '—')}</td>
      <td class="nw-nowrap">${esc(fmtDuration(durMs(episode) / 1000))}</td>
      <td>${usageHtml}</td>
      <td><div class="nw-row-links">
        <a href="/produce.html?episodeId=${encodeURIComponent(episode.id)}">Open in Producer</a>
        <a href="/publish.html?episodeId=${encodeURIComponent(episode.id)}#series-editor">Edit series &amp; metadata</a>
        <a href="/publish.html?episodeId=${encodeURIComponent(episode.id)}&stationId=${encodeURIComponent(state.ui.progStationId)}">Publish</a>
        <a href="/control.html?episodeId=${encodeURIComponent(episode.id)}#programming">Schedule</a>
      </div></td>
    </tr>`);
  }
  if (!episodes.length) {
    tbody.innerHTML = '<tr><td colspan="6"><p class="nw-empty">No episodes exist in the network yet. Create one in Producer or with the Director in Create.</p></td></tr>';
    countEl.textContent = '0 episodes';
    return;
  }
  tbody.innerHTML = rows.length ? rows.join('') : '<tr><td colspan="6"><p class="nw-empty">No episodes match this filter.</p></td></tr>';
  countEl.textContent = `Showing ${shown} of ${episodes.length} episode(s) · ${usedCount} referenced by a station${usedOnly || query ? ' · filter active' : ''}`;
}

function renderProgramming() {
  const stationSel = $('nw-prog-station');
  if (!stationSel) return;
  if (!state.network) {
    setOptions(stationSel, [], '');
    $('nw-prog-summary').innerHTML = offlineMarkup();
    $('nw-prog-airings').innerHTML = offlineMarkup();
    $('nw-prog-episodes').innerHTML = `<tr><td colspan="6">${offlineMarkup()}</td></tr>`;
    $('nw-prog-count').textContent = 'Waiting for network state.';
    $('nw-prog-zone').textContent = 'Zone —';
    $('nw-prog-open').href = '/control.html#programming';
    $('nw-prog-publish').href = '/publish.html';
    return;
  }
  const stations = state.network.stations ?? [], episodes = state.network.episodes ?? [];
  setOptions(stationSel, stations.map(station => ({ value: station.id, label: `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}` })), state.ui.progStationId);
  const station = stationById(state.ui.progStationId);
  if (!station) {
    $('nw-prog-summary').innerHTML = '<p class="nw-empty">No stations exist yet. Create one in the Stations area first.</p>';
    $('nw-prog-airings').innerHTML = '<p class="nw-empty">No station selected.</p>';
    $('nw-prog-zone').textContent = 'Zone —';
    $('nw-prog-open').href = '/control.html#programming';
    $('nw-prog-publish').href = '/publish.html';
    $('nw-prog-open-hint').textContent = 'Create a station in Stations to schedule programming.';
    renderEpisodeTable();
    return;
  }
  const playlistExisting = (station.playlist ?? []).filter(id => episodeById(id));
  const scheduledFirst = [...(station.programming?.slots ?? []), ...(station.programming?.overrides ?? [])].map(row => row?.episodeId).find(id => episodeById(id));
  const primaryEpisode = playlistExisting[0] || scheduledFirst || episodes.find(episode => broadcastable(episode))?.id || episodes[0]?.id || '';
  $('nw-prog-open').href = primaryEpisode ? `/control.html?episodeId=${encodeURIComponent(primaryEpisode)}#programming` : '/control.html#programming';
  $('nw-prog-publish').href = `/publish.html?stationId=${encodeURIComponent(station.id)}${primaryEpisode ? `&episodeId=${encodeURIComponent(primaryEpisode)}` : ''}`;
  $('nw-prog-open-hint').textContent = `Advanced schedule editing lives in Control room → Schedules (weekly slots, overrides, UTC preview and save). ${primaryEpisode ? `The link carries episodeId “${primaryEpisode}”, which the Schedules tab uses to link that program.` : ''} Control picks its station locally, so choose channel ${station.number} ${station.name} there. Open Publish carries stationId and episodeId for timed, recurring or replacement scheduling.`;
  renderProgrammingSummary(station);
  renderProgrammingAirings(station);
  renderEpisodeTable();
}

// ---------------------------------------------------------------------------
// Production
// ---------------------------------------------------------------------------
function jobMatches(job, id) { return job && job.id === id; }

function renderJobs() {
  const list = $('nw-jobs-list'), summary = $('nw-jobs-summary');
  if (!list) return;
  if (state.errors.jobs && !(state.jobs || []).length) {
    summary.textContent = 'Export jobs unavailable.';
    list.innerHTML = `<div class="rz-error-state nw-error-state"><p>${esc(state.errors.jobs)}</p><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry</button></div>`;
    return;
  }
  const jobs = state.jobs || [];
  const counts = { active: 0, done: 0, failed: 0, cancelled: 0 };
  for (const job of jobs) { if (!job) continue; if (ACTIVE_JOB.has(job.status)) counts.active++; else if (job.status === 'done') counts.done++; else if (job.status === 'failed') counts.failed++; else if (job.status === 'cancelled') counts.cancelled++; }
  summary.textContent = `${jobs.length} total · ${counts.active} active · ${counts.done} done${counts.failed ? ` · ${counts.failed} failed` : ''}${counts.cancelled ? ` · ${counts.cancelled} cancelled` : ''}${state.errors.jobs ? ' · latest refresh failed: ' + state.errors.jobs : ''}`;
  if (!jobs.length) {
    list.innerHTML = '<p class="nw-empty">No export jobs yet. Queue one in “Queue station export”, or use <a href="/control.html#output">Control → Output</a> for render presets, frame checks and captions.</p>';
    return;
  }
  const shown = jobs.slice(0, 12);
  list.innerHTML = `<ul class="nw-job-list">${shown.map(job => {
    const status = String(job.status || 'queued');
    const isActive = ACTIVE_JOB.has(status), isDone = status === 'done';
    const episode = episodeById(job.episodeId), station = stationById(job.stationId);
    const pct = Math.round(Math.max(0, Math.min(1, Number(job.progress) || 0)) * 100);
    const busyKey = 'job-cancel:' + job.id, cancelling = busy(busyKey);
    const title = job.title || episode?.title || job.episodeId || 'Export';
    const meta = [station ? `${station.number} ${station.name}` : job.stationId, episode?.id || job.episodeId, job.preset || job.options?.preset, job.fps ? `${job.fps} fps` : (job.options?.fps ? `${job.options.fps} fps` : ''), Number.isFinite(job.frames) ? `${job.frames} frames` : '', relativeTime(job.createdAt)].filter(Boolean).map(esc).join(' · ');
    return `<li class="nw-job" data-job-id="${esc(job.id)}">
      <div class="nw-job-main">
        <div class="nw-job-head"><strong>${esc(title)}</strong> ${pill(status === 'running' ? `Running ${pct}%` : status, JOB_TONES[status] || (isDone ? 'ok' : 'muted'))}</div>
        <div class="nw-job-meta">${meta}</div>
        ${status === 'running' ? progressBar(pct, `Export progress for ${title}`) : ''}
        ${job.error ? `<p class="nw-job-error">${esc(job.error)}</p>` : ''}
        ${job.manifest ? `<details class="nw-details"><summary>Manifest</summary><pre>${esc(JSON.stringify(job.manifest, null, 2))}</pre></details>` : ''}
      </div>
      <div class="nw-job-actions">
        ${isDone ? `<a class="rz-btn rz-btn-secondary nw-btn nw-btn-sm" href="/api/tv/media/${encodeURIComponent(job.id)}" target="_blank" rel="noopener" download>Download MP4</a>` : ''}
        ${isActive ? `<button type="button" class="rz-btn rz-btn-secondary nw-btn nw-btn-sm nw-btn-danger-ghost" data-action="job-cancel" data-job-id="${esc(job.id)}" ${cancelling ? 'disabled' : ''}>${cancelling ? 'Cancelling…' : 'Cancel job'}</button>` : ''}
      </div>
    </li>`;
  }).join('')}</ul>${jobs.length > shown.length ? `<p class="nw-hint">Showing the latest ${shown.length} of ${jobs.length} jobs (newest first).</p>` : ''}${state.errors.jobs ? `<p class="nw-inline-error">Latest jobs refresh failed: ${esc(state.errors.jobs)}</p>` : ''}`;
}

function renderProductionForm() {
  const epSel = $('nw-export-episode'), stSel = $('nw-export-station'), presetSel = $('nw-export-preset'), fpsSel = $('nw-export-fps'), hint = $('nw-export-hint'), btn = $('nw-export-submit'), form = $('nw-export-form');
  if (!epSel) return;
  const episodes = state.network?.episodes ?? [], stations = state.network?.stations ?? [];
  if (!episodes.some(episode => episode.id === state.ui.exportEpisodeId)) state.ui.exportEpisodeId = episodes.find(episode => broadcastable(episode))?.id || episodes[0]?.id || '';
  if (!stations.some(station => station.id === state.ui.exportStationId)) state.ui.exportStationId = stations.find(station => station.enabled)?.id || stations[0]?.id || '';
  setOptions(epSel, episodes.map(episode => ({ value: episode.id, label: `${episodeLabel(episode)}${episode.kind ? ` (${kindLabel(episode.kind)})` : ''}${broadcastable(episode) ? '' : ' — needs editorial review'}` })), state.ui.exportEpisodeId);
  setOptions(stSel, stations.map(station => ({ value: station.id, label: `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}` })), state.ui.exportStationId);
  presetSel.value = state.ui.exportPreset; fpsSel.value = state.ui.exportFps;
  const isBusy = busy('export-queue');
  btn.disabled = isBusy || !episodes.length || !stations.length || !state.network;
  btn.textContent = isBusy ? 'Queueing…' : 'Queue export';
  form.setAttribute('aria-busy', String(isBusy));
  const episode = episodeById(state.ui.exportEpisodeId);
  if (!episode) { hint.textContent = episodes.length ? 'Choose an episode to export.' : 'No episodes exist yet. Create one in Producer or with the Director.'; return; }
  if (!stations.length) { hint.textContent = 'Create a station first; exports render against a station card.'; return; }
  const seconds = durMs(episode) / 1000;
  hint.textContent = `Estimated program length ${fmtDuration(seconds)} (${Math.round(seconds)} s) · ${state.ui.exportPreset} preset at ${state.ui.exportFps} fps.${broadcastable(episode) ? '' : ' This episode needs editorial review before export.'}`;
}

function renderProjects() {
  const wrap = $('nw-projects-list'), meta = $('nw-projects-meta');
  if (!wrap) return;
  if (state.errors.projects && !(state.projects || []).length) {
    if (meta) meta.textContent = 'Creative projects unavailable.';
    wrap.innerHTML = `<div class="rz-error-state nw-error-state"><p>${esc(state.errors.projects)}</p><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry</button></div>`;
    return;
  }
  const projects = state.projects || [], active = activeCreativeProjects();
  if (meta) meta.textContent = `${projects.length} project(s) · ${active.length} active${state.errors.projects ? ' · latest refresh failed' : ''}`;
  if (!active.length) {
    wrap.innerHTML = `<p class="nw-empty">${projects.length ? `No active creative projects. ${projects.length} project(s) are completed, cancelled or failed.` : 'No creative projects yet.'} <a href="/create.html">Start one in Create</a>.</p>`;
    return;
  }
  wrap.innerHTML = `<ul class="nw-project-list">${active.slice(0, 6).map(project => {
    const status = String(project.status || 'draft');
    return `<li class="nw-project">
      <div class="nw-project-main"><strong>${esc(project.title || 'Untitled episode')}</strong><div class="nw-job-meta">${pill(status.replaceAll('_', ' '), PROJECT_TONES[status] || 'muted')} ${esc(project.mode || '—')} · updated ${esc(relativeTime(project.updatedAt))}${project.episodeId ? ` · episode ${esc(project.episodeId)}` : ''}</div></div>
      <a class="rz-btn rz-btn-secondary nw-btn nw-btn-sm" href="/create.html?project=${encodeURIComponent(project.id)}">Open in Create</a>
    </li>`;
  }).join('')}</ul>${active.length > 6 ? `<p class="nw-hint">Showing the 6 most recently updated of ${active.length} active projects.</p>` : ''}${state.errors.projects ? `<p class="nw-inline-error">Latest projects refresh failed: ${esc(state.errors.projects)}</p>` : ''}`;
}

function renderAutomation() {
  const wrap = $('nw-automation-list');
  if (!wrap) return;
  const factory = state.factory || [], autopilot = state.autopilot;
  const factoryActive = factory.filter(job => job && ACTIVE_FACTORY.has(job.status));
  const factoryBlock = state.errors.factory && !factory.length
    ? `<p class="nw-inline-error">Factory queue unavailable: ${esc(state.errors.factory)}</p>`
    : `<div class="nw-subblock">
        <div class="nw-card-head"><h4>Factory queue <span class="nw-muted">· ${factoryActive.length} active / ${factory.length} recent</span></h4><a class="nw-text-link" href="/control.html#factory">Open Automation</a></div>
        ${factory.length ? `<ul class="nw-job-list">${factory.slice(0, 5).map(job => {
          const status = String(job.status || '');
          const isActive = ACTIVE_FACTORY.has(status), cancelling = busy('factory-cancel:' + job.id);
          const station = stationById(job.stationId), episode = episodeById(job.episodeId);
          return `<li class="nw-job" data-job-id="${esc(job.id)}">
            <div class="nw-job-main">
              <div class="nw-job-head"><strong>${esc(job.title || episode?.title || job.episodeId || 'Factory job')}</strong> ${pill(status, JOB_TONES[status] || (status === 'done' ? 'ok' : 'muted'))}</div>
              <div class="nw-job-meta">${esc([station ? `${station.number} ${station.name}` : job.stationId, `attempts ${job.attempts ?? 0}`, relativeTime(job.updatedAt || job.createdAt)].filter(Boolean).join(' · '))}</div>
              ${job.error ? `<p class="nw-job-error">${esc(job.error)}</p>` : ''}
            </div>
            ${isActive ? `<div class="nw-job-actions"><button type="button" class="rz-btn rz-btn-secondary nw-btn nw-btn-sm nw-btn-danger-ghost" data-action="factory-cancel" data-job-id="${esc(job.id)}" ${cancelling ? 'disabled' : ''}>${cancelling ? 'Cancelling…' : 'Cancel'}</button></div>` : ''}
          </li>`;
        }).join('')}</ul>` : '<p class="nw-empty">No factory jobs are recorded. Queue one in <a href="/control.html#factory">Control → Automation</a>.</p>'}
        ${state.errors.factory ? `<p class="nw-inline-error">Latest factory refresh failed: ${esc(state.errors.factory)}</p>` : ''}
      </div>`;
  let autopilotBlock;
  if (state.errors.autopilot && !autopilot) autopilotBlock = `<p class="nw-inline-error">Autopilot status unavailable: ${esc(state.errors.autopilot)}</p>`;
  else if (!autopilot) autopilotBlock = '<p class="nw-empty">No season autopilot run is recorded. Start one in <a href="/control.html#autopilot">Control → Autopilot</a>.</p>';
  else {
    const items = Array.isArray(autopilot.items) ? autopilot.items : [];
    const saved = Number.isFinite(autopilot.saved) ? autopilot.saved : items.filter(item => item?.saved).length;
    const scheduled = Number.isFinite(autopilot.scheduled) ? autopilot.scheduled : items.filter(item => item?.scheduled).length;
    const status = String(autopilot.status || 'unknown');
    autopilotBlock = `<div class="nw-subblock"><div class="nw-card-head"><h4>Season autopilot</h4><a class="nw-text-link" href="/control.html#autopilot">Open Autopilot</a></div>
      <div class="nw-row-inline">${pill(status, PROJECT_TONES[status] || (status === 'done' ? 'ok' : status === 'failed' ? 'err' : 'info'))}<span>${esc(`${saved} saved · ${scheduled} scheduled · ${items.length} planned item(s)`)}</span></div>
      <div class="nw-job-meta">${esc(autopilot.stationId ? `Station ${stationById(autopilot.stationId)?.name || autopilot.stationId}` : 'No station recorded')} · updated ${esc(relativeTime(autopilot.updatedAt))}${autopilot.error ? ` · ${esc(autopilot.error)}` : ''}</div>
      ${state.errors.autopilot ? `<p class="nw-inline-error">Latest autopilot refresh failed: ${esc(state.errors.autopilot)}</p>` : ''}
    </div>`;
  }
  wrap.innerHTML = `${factoryBlock}${autopilotBlock}`;
}

function renderProduction() {
  renderJobs();
  renderProductionForm();
  renderProjects();
  renderAutomation();
}

async function cancelJob(id) {
  const job = (state.jobs || []).find(item => jobMatches(item, id));
  if (!job || !ACTIVE_JOB.has(job.status)) return;
  const busyKey = 'job-cancel:' + id;
  if (busy(busyKey)) return;
  const title = job.title || episodeById(job.episodeId)?.title || job.episodeId || id;
  const ok = await confirmAction({
    title: 'Cancel export job?',
    message: `Cancel the ${job.status} export for “${title}”?`,
    details: ['The partial MP4 is discarded and the encode stops.', 'Other jobs and the network revision are not affected.'],
    confirmLabel: 'Cancel job', tone: 'danger',
  });
  if (!ok) return;
  setBusy(busyKey, true); renderJobs();
  try {
    await api('/api/tv/jobs', { body: { cancel: id } });
    const jobs = await readJobs(); // authoritative readback
    state.jobs = jobs; state.errors.jobs = ''; state.lastAttemptAt = Date.now();
    setNotice('production', `Cancelled export job ${shortId(id)} for “${title}”. Read back ${jobs.length} job(s) from /api/tv/jobs.`, 'ok');
    shellRefresh();
  } catch (error) {
    setNotice('production', `Could not cancel export job ${shortId(id)}: ${error.message}`, 'error');
  } finally {
    setBusy(busyKey, false);
    renderJobs(); renderOverviewProduction(); renderHeader();
    scheduleJobPoll();
    shellRefresh();
  }
}

async function cancelFactoryJob(id) {
  const job = (state.factory || []).find(item => jobMatches(item, id));
  if (!job || !ACTIVE_FACTORY.has(job.status)) return;
  const busyKey = 'factory-cancel:' + id;
  if (busy(busyKey)) return;
  const title = job.title || episodeById(job.episodeId)?.title || job.episodeId || id;
  const ok = await confirmAction({
    title: 'Cancel factory job?',
    message: `Cancel the automation job for “${title}” (${job.status})?`,
    details: ['Rendering or publishing stops for this job.', 'An episode already added to the station playlist stays in the loop; saved episodes are not removed.', 'Manage the full queue in Control → Automation.'],
    confirmLabel: 'Cancel factory job', tone: 'danger',
  });
  if (!ok) return;
  setBusy(busyKey, true); renderAutomation();
  try {
    await api('/api/factory/cancel', { body: { id } });
    const fresh = normaliseFactory(await api('/api/factory/status')); // authoritative readback
    state.factory = fresh; state.errors.factory = '';
    setNotice('production', `Cancelled factory job ${shortId(id)} for “${title}”. Read back ${fresh.length} factory job(s) from /api/factory/status.`, 'ok');
  } catch (error) {
    setNotice('production', `Could not cancel factory job ${shortId(id)}: ${error.message}`, 'error');
  } finally {
    setBusy(busyKey, false);
    renderAutomation(); renderOverviewProduction(); renderHeader();
    shellRefresh();
  }
}

async function queueExport() {
  if (busy('export-queue')) return;
  // Sync selections from the controls so a raced change event cannot stale them.
  state.ui.exportEpisodeId = $('nw-export-episode').value || state.ui.exportEpisodeId;
  state.ui.exportStationId = $('nw-export-station').value || state.ui.exportStationId;
  state.ui.exportPreset = $('nw-export-preset').value || state.ui.exportPreset;
  state.ui.exportFps = $('nw-export-fps').value || state.ui.exportFps;
  const episode = episodeById(state.ui.exportEpisodeId), station = stationById(state.ui.exportStationId);
  if (!episode) { setNotice('production', 'Choose an episode to export.', 'warn'); return; }
  if (!station) { setNotice('production', 'Choose a station for the export.', 'warn'); return; }
  if (!broadcastable(episode)) { setNotice('production', `“${episode.title}” needs editorial review before export. Review claims in Control → Editorial.`, 'error'); return; }
  const fps = Number(state.ui.exportFps), preset = state.ui.exportPreset;
  const seconds = durMs(episode) / 1000;
  const ok = await confirmAction({
    title: 'Queue station export?',
    message: `Render “${episode.title}” for ${station.number} ${station.name} as ${preset} at ${fps} fps?`,
    details: [
      `Program duration: ${fmtDuration(seconds)} (${Math.round(seconds)} s).`,
      'This starts a real server-side FFmpeg encode and can take a while.',
      'Exports are independent of the on-air clock; editing the episode later requires a new export.',
    ], confirmLabel: 'Queue export',
  });
  if (!ok) return;
  setBusy('export-queue', true); renderProductionForm();
  try {
    const job = await api('/api/tv/jobs', { body: { episodeId: episode.id, stationId: station.id, options: { preset, fps } } });
    const jobs = await readJobs(); // authoritative readback
    state.jobs = jobs; state.errors.jobs = '';
    setNotice('production', `Queued export for “${episode.title}” (job ${shortId(job?.id || '')}). Read back ${jobs.length} job(s) from /api/tv/jobs; progress polls every 3 s while this area is visible.`, 'ok');
  } catch (error) {
    setNotice('production', `Could not queue export: ${error.message}`, 'error');
  } finally {
    setBusy('export-queue', false);
    renderJobs(); renderProductionForm(); renderOverviewProduction(); renderHeader();
    scheduleJobPoll();
    shellRefresh();
  }
}

function stopJobPoll() {
  if (state.jobTimer) { clearTimeout(state.jobTimer); state.jobTimer = null; }
}

function scheduleJobPoll() {
  stopJobPoll();
  const active = (state.jobs || []).some(job => job && ACTIVE_JOB.has(job.status));
  if (!active || state.area !== 'production' || document.hidden) return;
  state.jobTimer = setTimeout(async () => {
    state.jobTimer = null;
    if (state.area !== 'production' || document.hidden) return;
    if (busy('job-cancel')) { scheduleJobPoll(); return; }
    try {
      const jobs = await readJobs();
      state.jobs = jobs; state.errors.jobs = '';
      renderJobs(); renderOverviewProduction(); renderOverviewErrors(); renderHeader();
      shellRefresh();
    } catch (error) {
      state.errors.jobs = error.message;
      renderJobs(); renderOverviewErrors();
    }
    scheduleJobPoll();
  }, 3000);
}

// ---------------------------------------------------------------------------
// Live Control
// ---------------------------------------------------------------------------
function currentOutput(station) {
  if (!station || !station.enabled) return null;
  try { return scheduleAt(station)(Date.now()); } catch { return null; }
}

let liveBoundary = Infinity;
function renderLiveOutput() {
  liveBoundary = Infinity;
  const wrap = $('nw-live-output');
  if (!wrap) return;
  if (!state.network) { wrap.innerHTML = offlineMarkup(); return; }
  const station = stationById(state.ui.liveStationId);
  if (!state.playout) { wrap.innerHTML = '<p class="nw-empty">Playout unavailable. Refresh to retry.</p>'; return; }
  if (!station) { wrap.innerHTML = '<p class="nw-empty">No stations exist yet. Create one in the Stations area first.</p>'; return; }
  const now = Date.now(), at = station.enabled ? scheduleAt(station) : () => null;
  let slot = null, next = null;
  try { slot = at(now); next = nextProgram(station, at, slot, now); } catch { slot = null; next = null; }
  const accent = safeAccent(station.accent), ink = inkFor(station.accent);
  const playlist = station.playlist ?? [];
  const firstId = playlist.find(id => episodeById(id));
  const zone = stationZone(station);
  const overridden = Number.isFinite(station.takeUntil) && station.takeUntil > now;
  const boundary = slot?.end ?? next?.start;
  if (Number.isFinite(boundary) && boundary > now) liveBoundary = boundary;
  if (overridden) liveBoundary = Math.min(liveBoundary, station.takeUntil);
  const parts = [];
  parts.push(`<div class="nw-entity-head">
    <span class="nw-logo" style="--nw-accent:${accent};--nw-ink:${ink}">${esc(station.logo || station.number)}</span>
    <div class="nw-entity-title"><strong>${esc(station.number)} · ${esc(station.name)}</strong><small>${esc(station.id)} · ${station.programming ? `weekly schedule (${esc(zone)}) + playlist loop` : 'playlist loop'}</small></div>
    <div class="nw-entity-pills">${pill(!station.enabled ? 'Off air · disabled' : slot ? 'On air' : 'Off air', !station.enabled ? 'muted' : slot ? 'ok' : 'warn')}</div>
  </div>`);
  if (!station.enabled) {
    parts.push('<div class="nw-now-card nw-now-card--off"><p class="nw-now-title">Off air</p><p class="nw-hint">This station is disabled. Enable it in Stations before taking a program to air.</p></div>');
  } else if (slot) {
    parts.push(`<div class="nw-now-card" data-slot-start="${Number(slot.start)}" data-slot-end="${Number(slot.end)}">
      <div class="nw-now-top"><span class="nw-eyebrow">Currently playing</span>${pill('Live', 'ok')}</div>
      <h4 class="nw-now-title">${esc(episodeLabel(slot.episode))}</h4>
      <p class="nw-now-meta">${esc(kindLabel(slot.episode.kind))}${slot.episode.cast?.length ? ` · ${esc(slot.episode.cast.slice(0, 3).join(', '))}` : ''} · ${esc(fmtDuration(durMs(slot.episode) / 1000))}</p>
      ${slot.branch ? `<p class="nw-hint">Audience branch: <strong>${esc(slot.branch.label || slot.branch.optionId || 'winner')}</strong>${slot.branch.parentEpisodeId ? ` · parent ${esc(episodeById(slot.branch.parentEpisodeId)?.title || slot.branch.parentEpisodeId)}` : ''}</p>` : ''}
      ${progressBar(slotPct(slot, now), 'Current program progress')}
      <p class="nw-now-times"><span>Started ${esc(fmtClock(slot.start))}</span><span>${Number.isFinite(slot.end) ? `Ends ${esc(fmtClock(slot.end))} (${untilSpan(slot.end, 'left')} left)` : 'Open-ended'}</span></p>
    </div>`);
  } else {
    parts.push('<div class="nw-now-card nw-now-card--off"><p class="nw-now-title">Off air</p><p class="nw-hint">No program is airing right now. Check the playlist and weekly schedule below.</p></div>');
  }
  parts.push(`<dl class="nw-dl">
    <div><dt>Up next</dt><dd>${station.enabled && next ? `${esc(episodeLabel(next.episode))} <span class="nw-muted">· starts ${esc(fmtClock(next.start))} (${untilSpan(next.start, 'in')})</span>` : '<span class="nw-muted">No upcoming program is scheduled.</span>'}</dd></div>
    <div><dt>Take override</dt><dd>${overridden ? `Active until ${esc(fmtDateTime(station.takeUntil))} (${untilSpan(station.takeUntil, 'left')} left) — weekly slots and overrides resume then` : Number.isFinite(station.takeUntil) ? `Expired ${esc(fmtDateTime(station.takeUntil))}` : 'None'}</dd></div>
    <div><dt>Playlist</dt><dd>${playlist.length} item(s)${playlist.length ? ` · first “${esc(episodeLabel(liveEpisodeById(playlist[0])) ?? playlist[0])}”` : ' · empty'}</dd></div>
    <div><dt>Clock anchor</dt><dd>${esc(new Date(station.start).toLocaleString())}</dd></div>
  </dl>
  <p class="nw-hint">Output is computed with the shared scheduler at ${esc(fmtClock(now, { seconds: true }))}. <a class="nw-text-link" href="/produce.html${firstId ? `?episodeId=${encodeURIComponent(firstId)}` : ''}">Open Producer</a> · <a class="nw-text-link" href="/publish.html?stationId=${encodeURIComponent(station.id)}${firstId ? `&episodeId=${encodeURIComponent(firstId)}` : ''}">Publish to this station</a></p>`);
  wrap.innerHTML = parts.join('');
}

function syncTakeForm() {
  const form = $('nw-take-form'), submit = $('nw-take-submit'), hint = $('nw-take-hint');
  if (!form || !submit) return;
  const isBusy = busy('take');
  const station = stationById(state.ui.liveStationId), episode = episodeById(state.ui.liveEpisodeId);
  let reason = '';
  if (!state.network) reason = 'Waiting for network state.';
  else if (!state.playout) reason = 'Playout unavailable. Refresh before taking a program live.';
  else if (!station) reason = 'Create a station in the Stations area first.';
  else if (!episode) reason = 'No episodes exist yet. Create one in Producer or with the Director.';
  else if (!station.enabled) reason = `${station.number} ${station.name} is disabled. Enable it in Stations before taking a program to air.`;
  else if (!broadcastable(episode)) reason = `“${episode.title}” needs editorial review before it can air on an enabled station.`;
  const disabled = Boolean(reason) || isBusy;
  submit.disabled = disabled;
  submit.textContent = isBusy ? 'Taking…' : 'Take now';
  form.setAttribute('aria-busy', String(isBusy));
  if (!hint) return;
  if (isBusy) { hint.textContent = `Taking “${episode?.title ?? 'episode'}” live…`; return; }
  if (reason) { hint.textContent = reason; return; }
  const now = Date.now(), at = scheduleAt(station);
  let current = null, following = null;
  try { current = at(now); following = nextAfter(at, station, current?.end ?? station.start, now); } catch { /* hint only */ }
  hint.textContent = `Put “${episode.title}” (${fmtDuration(durMs(episode) / 1000)}) on air now, interrupting ${current ? `“${episodeLabel(current.episode)}”` : 'off-air time'} on ${station.number} ${station.name}.${station.programming ? ' A take override keeps it on air until it ends, then weekly programming resumes.' : ' The playlist loop restarts from this episode.'}${following && current ? ` Scheduled next afterwards: “${episodeLabel(following.episode)}”.` : ''}`;
}

function renderLive() {
  const stationSel = $('nw-live-station'), epSel = $('nw-take-episode');
  if (!stationSel) return;
  if (!state.network) {
    setOptions(stationSel, [], ''); setOptions(epSel, [], '');
    $('nw-live-output').innerHTML = offlineMarkup();
    $('nw-live-hls').innerHTML = state.loading ? '<p class="nw-loading">Loading HLS status…</p>' : '<p class="nw-empty">Waiting for network state.</p>';
    syncTakeForm();
    return;
  }
  const stations = state.network.stations ?? [], episodes = state.network.episodes ?? [];
  setOptions(stationSel, stations.map(station => ({ value: station.id, label: `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}` })), state.ui.liveStationId);
  setOptions(epSel, episodes.map(episode => ({ value: episode.id, label: `${episodeLabel(episode)}${episode.kind ? ` (${kindLabel(episode.kind)})` : ''}${broadcastable(episode) ? '' : ' — needs editorial review'}` })), state.ui.liveEpisodeId);
  const selected = stationById(state.ui.liveStationId);
  const preview = $('nw-live-preview');
  if (preview) preview.title = selected ? `Opens Watch; choose channel ${selected.number} ${selected.name} in the channel list (Watch has no station URL parameter)` : 'Open Watch';
  renderLiveOutput();
  syncTakeForm();
  renderLiveHls();
}

function renderLiveHls() {
  const wrap = $('nw-live-hls');
  if (!wrap) return;
  if (state.hlsError && !state.hls) {
    wrap.innerHTML = `<p class="nw-empty">HLS status unavailable: ${esc(state.hlsError)}</p><p class="nw-hint">HLS status and start/stop controls are loopback-operator only. Use <a href="/control.html#hls">Control → Local HLS</a> on the operator host.</p>`;
    return;
  }
  if (!state.hls) { wrap.innerHTML = state.loading ? '<p class="nw-loading">Loading HLS status…</p>' : '<p class="nw-empty">HLS status has not been loaded. Use Refresh network.</p>'; return; }
  const hls = state.hls, summary = hls.summary || {}, rows = Array.isArray(hls.stations) ? hls.stations : [];
  const maxEnc = summary.maxEncoders ?? hls.limits?.maxEncoders ?? 2;
  const hasProblems = Boolean(summary.staleStations || summary.stalledStations || summary.continuityErrors);
  const summaryHtml = `<div class="nw-chip-row">
    ${pill(`${summary.activeEncoders ?? 0} / ${maxEnc} encoders active`, hasProblems ? 'warn' : 'ok')}
    <span class="nw-meta-chip">Running stations ${esc(String(summary.runningStations ?? 0))}</span>
    <span class="nw-meta-chip">Stale ${esc(String(summary.staleStations ?? 0))}</span>
    <span class="nw-meta-chip">Stalled ${esc(String(summary.stalledStations ?? 0))}</span>
    <span class="nw-meta-chip">Continuity errors ${esc(String(summary.continuityErrors ?? 0))}</span>
    <span class="nw-meta-chip">Retained ${esc(String(summary.retainedSegments ?? 0))} segments · ${esc(fmtBytes(summary.retainedBytes ?? 0))}</span>
  </div>`;
  const runningRows = rows.filter(row => row.running);
  const selectedRow = rows.find(row => row.stationId === state.ui.liveStationId);
  const displayRows = runningRows.length ? rows.filter(row => row.running || row.stationId === state.ui.liveStationId) : (selectedRow ? [selectedRow] : []);
  const stoppedCount = Math.max(0, rows.length - runningRows.length);
  const items = displayRows.map(row => {
    const station = stationById(row.stationId), episode = liveEpisodeById(row.episodeId);
    const status = row.running ? (row.stale ? ['Stale', 'warn'] : row.error ? ['Error', 'err'] : ['Running', 'ok']) : ['Stopped', 'muted'];
    const source = row.source === 'render' ? 'Encoded render' : row.source === 'fallback' ? 'Station-break card' : row.source ? String(row.source) : '';
    const detail = row.running
      ? `${source}${episode ? ` · “${episodeLabel(episode)}”` : row.episodeId ? ` · ${row.episodeId}` : ''} · restarts ${row.restarts ?? 0}${row.error ? ` · ${row.error}` : ''}`
      : 'Not encoding';
    return `<li class="nw-hls-row ${row.stationId === state.ui.liveStationId ? 'is-selected' : ''}">
      <span class="nw-logo" style="--nw-accent:${safeAccent(station?.accent)};--nw-ink:${inkFor(station?.accent)}">${esc(station?.logo || station?.number || '')}</span>
      <div class="nw-hls-main"><strong>${esc(row.name || station?.name || row.stationId)}</strong><small>${esc(detail)}</small></div>
      ${pill(status[0], status[1])}
      ${row.playlist ? `<a class="nw-text-link" href="${esc(row.playlist)}" target="_blank" rel="noopener">Playlist</a>` : ''}
    </li>`;
  }).join('');
  wrap.innerHTML = `${summaryHtml}
    ${items ? `<ul class="nw-hls-list">${items}</ul>` : rows.length ? '' : '<p class="nw-empty">No enabled stations are available to HLS.</p>'}
    ${!rows.length ? '' : runningRows.length
      ? (stoppedCount ? `<p class="nw-hint">Showing running encoders and the selected station; ${stoppedCount} other enabled station(s) are stopped.</p>` : '')
      : `<p class="nw-hint">No HLS encoder is running; ${stoppedCount} enabled station(s) are stopped. Start one in <a href="/control.html#hls">Control → Local HLS</a> (maximum ${esc(String(maxEnc))} at once).</p>`}
    ${state.hlsError ? `<p class="nw-inline-error">Latest HLS status refresh failed: ${esc(state.hlsError)}</p>` : ''}`;
}

async function takeNow() {
  if (busy('take') || !state.network) return;
  state.ui.liveEpisodeId = $('nw-take-episode')?.value || state.ui.liveEpisodeId;
  const station = stationById(state.ui.liveStationId), episode = episodeById(state.ui.liveEpisodeId);
  if (!station) { setNotice('live', 'Select a station first.', 'warn'); return; }
  if (!episode) { setNotice('live', 'Select an episode to take.', 'warn'); return; }
  if (!station.enabled) { setNotice('live', `${station.number} ${station.name} is disabled. Enable it in Stations before taking a program.`, 'warn'); return; }
  if (!broadcastable(episode)) { setNotice('live', `“${episode.title}” needs editorial review before it can air on an enabled station.`, 'error'); return; }
  const now = Date.now(), at = scheduleAt(station);
  let current = null, next = null;
  try { current = at(now); next = nextAfter(at, station, current?.end ?? station.start, now); } catch { /* context only */ }
  const ok = await confirmAction({
    title: 'Take now — interrupt live output?',
    message: `Put “${episode.title}” on air on ${station.number} ${station.name} immediately?`,
    details: [
      `Current output: ${current ? `“${episodeLabel(current.episode)}” (ends ${fmtClock(current.end)})` : 'off air'}.`,
      'Take moves the episode to the front of the playlist and resets the station clock.',
      station.programming ? `Take override: “${episode.title}” plays until it ends (${fmtDuration(durMs(episode) / 1000)}), then weekly programming resumes.` : 'No weekly programming: the playlist loop restarts from this episode.',
      next ? `The next scheduled program afterwards is “${episodeLabel(next.episode)}”.` : 'No following program is scheduled.',
      `Playlist length stays ${station.playlist.length} (no duplicates; limit 500).`,
    ],
    confirmLabel: 'Take now', tone: 'danger',
  });
  if (!ok) return;
  setBusy('take', true); syncTakeForm();
  shellSave('saving', 'Taking program live…');
  try {
    await api('/api/tv', { body: { revision: state.network.revision, operations: [{ type: 'station.take', stationId: station.id, episodeId: episode.id }] } });
    const fresh = applyNetwork(await readNetwork());
    ensureSelections();
    setBusy('take', false);
    renderAll();
    const freshStation = stationById(station.id), freshAt = scheduleAt(freshStation);
    let result = null; try { result = freshAt(Date.now()); } catch { result = null; }
    const effective = Boolean(result && result.episode?.id === episode.id);
    const firstId = freshStation?.playlist?.[0];
    const firstTitle = episodeLabel(liveEpisodeById(firstId)) ?? firstId ?? '—';
    if (!state.playout) {
      setNotice('live', `Saved at revision ${fresh.revision}, but playout could not be verified. Refresh to retry.`, 'warn');
    } else if (effective) {
      setNotice('live', `Authoritative readback (revision ${fresh.revision}): on air now “${episodeLabel(result.episode)}” on ${freshStation.number} ${freshStation.name} until ${fmtClock(result.end)}. Playlist first item: “${firstTitle}”.`, 'ok');
    } else {
      setNotice('live', `Saved at revision ${fresh.revision} and read back, but the resulting current output is “${result?.episode?.title ?? 'off air'}” while the playlist starts with “${firstTitle}”. Check the station clock or schedule in Control.`, 'warn');
    }
    shellSave('saved', `Taken live · revision ${fresh.revision}`);
    shellRefresh();
  } catch (error) {
    setBusy('take', false);
    if (error.status === 409) {
      const recovered = await recoverConflict();
      if (recovered) {
        const titleNow = currentOutputTitle();
        setNotice('live', `Conflict: the network changed before take (${error.message}). Reloaded authoritative revision ${state.network?.revision ?? '?'} — current output is now “${titleNow}”. Review the latest state and take again if still intended.`, 'warn');
      }
    } else {
      syncTakeForm();
      setNotice('live', `Take now failed: ${error.message}`, 'error');
      shellSave('error', 'Take failed');
    }
  }
}

function currentOutputTitle() {
  const station = stationById(state.ui.liveStationId);
  const slot = currentOutput(station);
  return episodeLabel(slot?.episode) || 'off air';
}

// ---------------------------------------------------------------------------
// Audience (read-only summary)
// ---------------------------------------------------------------------------
function pollOptionLabel(option) {
  if (!option) return 'Unknown option';
  return `${option.label ? option.label + ' — ' : ''}${option.title ?? option.episodeId ?? option.id ?? 'Option'}`;
}

function pollOutcomeText(poll) {
  const options = Array.isArray(poll?.options) ? poll.options : [];
  const find = id => options.find(option => option.id === id);
  const winner = find(poll?.winner), effective = find(poll?.effective);
  if (poll?.basis === 'fallback') return `Winner ${winner ? pollOptionLabel(winner) : '—'} was unavailable · fallback/default ${effective ? pollOptionLabel(effective) : '—'}`;
  if (effective) return `${poll?.basis === 'default' ? 'No votes · default' : poll?.basis === 'tie' ? 'Tie · ballot order' : 'Winner'}: ${pollOptionLabel(effective)}`;
  if (winner) return `Winner: ${pollOptionLabel(winner)} · winning branch unavailable, station continues`;
  return 'Closed without votes — station continues';
}

function renderAudience() {
  const stationSel = $('nw-aud-station'), pollBox = $('nw-aud-poll'), chatBox = $('nw-aud-chat'), branchBox = $('nw-aud-branch');
  if (!stationSel) return;
  const stations = state.network?.stations ?? [];
  setOptions(stationSel, stations.map(station => ({ value: station.id, label: `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}` })), state.ui.audStationId);
  if (!state.network) { pollBox.innerHTML = offlineMarkup(); chatBox.innerHTML = offlineMarkup(); branchBox.innerHTML = offlineMarkup(); return; }
  const room = state.audience || {};
  if (room.loading || (!room.loaded && !room.error && !room.data)) {
    setOptions(stationSel, stations.map(station => ({ value: station.id, label: `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}` })), state.ui.audStationId);
    pollBox.innerHTML = '<p class="nw-loading">Loading audience room…</p>';
    chatBox.innerHTML = '<p class="nw-loading">Loading chat…</p>';
    branchBox.innerHTML = '<p class="nw-loading">Loading decision status…</p>';
    return;
  }
  if (room.stationId !== state.ui.audStationId && room.data) {
    // Selection changed and a new fetch is starting; avoid showing the previous station's room.
    pollBox.innerHTML = '<p class="nw-loading">Loading audience room…</p>';
    chatBox.innerHTML = '<p class="nw-loading">Loading chat…</p>';
    branchBox.innerHTML = '<p class="nw-loading">Loading decision status…</p>';
    return;
  }
  if (room.error && !room.data) {
    const errorBox = `<div class="rz-error-state nw-error-state"><p>Audience state unavailable: ${esc(room.error)}</p><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="audience-retry">Retry</button></div>`;
    pollBox.innerHTML = errorBox; chatBox.innerHTML = errorBox; branchBox.innerHTML = errorBox;
    return;
  }
  const data = room.data || {}, status = room.status || null;
  const staleNote = room.error ? `<p class="nw-inline-error">Latest audience refresh failed: ${esc(room.error)}</p>` : '';
  const viaNote = room.via === 'state' ? '<p class="nw-hint">Showing the public <code>/api/audience/state</code> endpoint; pending moderation messages are hidden on this connection.</p>' : '';

  // Poll
  const poll = data.poll;
  if (!poll) {
    pollBox.innerHTML = `${staleNote}<p class="nw-empty">No audience poll has been opened for this station yet.</p><p class="nw-hint">Open a next-episode poll or arm a decision in <a href="/control.html#moderator">Control → Audience</a>.</p>${viaNote}`;
  } else {
    const options = Array.isArray(poll.options) ? poll.options : [];
    const pollStatus = String(poll.status || 'closed');
    const tone = pollStatus === 'open' ? 'info' : pollStatus === 'closed' ? 'ok' : pollStatus === 'failed' ? 'err' : 'muted';
    const isDecision = poll.kind === 'decision';
    const totalVotes = options.reduce((sum, option) => sum + (Number(option.count) || 0), 0);
    const maxVotes = Math.max(1, ...options.map(option => Number(option.count) || 0));
    let stateLine = '';
    if (pollStatus === 'open') {
      stateLine = `Voting open${Number.isFinite(poll.expiresAt) ? ` · ends ${esc(fmtClock(poll.expiresAt))} (${untilSpan(poll.expiresAt, 'left')} left)` : ''}`;
    } else if (pollStatus === 'failed') {
      stateLine = 'Voting closed but scheduling failed — retry or cancel in Control → Audience.';
    } else if (pollStatus === 'cancelled') {
      stateLine = `Cancelled${poll.closedAt ? ` ${esc(fmtDateTime(poll.closedAt))}` : ''}.`;
    } else {
      stateLine = `Closed${poll.closedAt ? ` ${esc(fmtClock(poll.closedAt))}` : ''} · ${pollOutcomeText(poll)}`;
    }
    const optionRows = options.map(option => {
      const count = Number(option.count) || 0, pct = Math.round((count / maxVotes) * 100);
      const marks = [];
      if (poll.winner && poll.winner === option.id) marks.push(pill('Winner', 'ok'));
      if (poll.effective && poll.effective === option.id) marks.push(pill('Effective', 'ok'));
      if (poll.default && poll.default === option.id) marks.push(pill('Default', 'muted'));
      return `<li class="nw-poll-option">
        <div class="nw-poll-option-head"><span>${esc(pollOptionLabel(option))}</span><strong>${count} vote(s)</strong></div>
        <div class="nw-poll-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        ${marks.length ? `<div class="nw-chip-row">${marks.join('')}</div>` : ''}
      </li>`;
    }).join('');
    pollBox.innerHTML = `${staleNote}
      <div class="nw-poll-head">
        <div><p class="nw-eyebrow">${isDecision ? 'Decision poll' : 'Next-episode poll'}${poll.armedBy ? ` · armed by ${esc(poll.armedBy)}` : ''}</p><h4>${esc(isDecision ? (poll.title || 'Audience decision') : 'Vote for the next episode')}</h4></div>
        ${pill(pollStatus, tone)}
      </div>
      <p class="nw-poll-state">${stateLine}</p>
      ${isDecision && poll.parentTitle ? `<p class="nw-hint">Parent program: “${esc(poll.parentTitle)}”${poll.detail ? ` · ${esc(poll.detail)}` : ''}</p>` : ''}
      ${options.length ? `<ul class="nw-poll-options">${optionRows}</ul>` : '<p class="nw-empty-inline">No options are recorded for this poll.</p>'}
      <p class="nw-hint">${totalVotes} vote(s) recorded · poll ${esc(String(poll.id || '').slice(0, 8))}${poll.expiresAt ? ` · opened ${esc(fmtDateTime(poll.openedAt))}` : ''}. Close, retry or cancel polls in <a href="/control.html#moderator">Control → Audience</a>.</p>
      ${viaNote}`;
  }

  // Chat
  const messages = Array.isArray(data.messages) ? data.messages : [];
  const approved = messages.filter(message => message.approved).length, pending = messages.length - approved;
  const recent = [...messages].sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).slice(0, 5);
  chatBox.innerHTML = `${staleNote}
    <div class="nw-chip-row">${pill(`${approved} approved`, 'ok')} ${pill(`${pending} pending moderation`, pending ? 'warn' : 'muted')} ${pill(`${messages.length} total`, 'muted')}</div>
    ${recent.length ? `<ul class="nw-chat-list">${recent.map(message => `<li class="nw-chat-item ${message.approved ? '' : 'is-pending'}">
      <div class="nw-chat-head"><strong>${esc(message.name || 'Guest')}</strong> ${pill(message.approved ? 'Approved' : 'Pending', message.approved ? 'ok' : 'warn')}${message.createdAt ? ` <span class="nw-muted">· ${esc(relativeTime(message.createdAt))}</span>` : ''}</div>
      <p class="nw-chat-text">${esc(message.text || '')}</p>
    </li>`).join('')}</ul>` : '<p class="nw-empty">No chat messages yet. Messages sent from Watch appear here for moderation.</p>'}
    ${messages.length > recent.length ? `<p class="nw-hint">Showing the latest ${recent.length} of ${messages.length} messages. Approve or reject pending messages in <a href="/control.html#moderator">Control → Audience</a>.</p>` : '<p class="nw-hint">Read-only summary. Approve or reject messages in <a href="/control.html#moderator">Control → Audience</a>.</p>'}
    ${viaNote}`;

  // Decisions / branching
  const branch = data.branch;
  const statusBits = [];
  if (room.statusError) statusBits.push(`<p class="nw-inline-error">Audience status extras unavailable: ${esc(room.statusError)}</p>`);
  else if (status) {
    const nextActivation = status.nextActivation;
    const armed = Array.isArray(status.armed) ? status.armed : [];
    const occurrences = Array.isArray(status.occurrences) ? status.occurrences : [];
    const decisions = Array.isArray(data.decisions) ? data.decisions : [];
    statusBits.push(`<div class="nw-chip-row">
      <span class="nw-meta-chip">Decision definitions ${esc(String(decisions.length))}</span>
      <span class="nw-meta-chip">Armed ${esc(String(armed.length))}</span>
      <span class="nw-meta-chip">Recorded occurrences ${esc(String(occurrences.length))}</span>
    </div>`);
    if (nextActivation && Number.isFinite(nextActivation.activateAt)) {
      const title = episodeById(nextActivation.episodeId)?.title || nextActivation.episodeId || 'Unknown program';
      statusBits.push(`<dl class="nw-dl"><div><dt>Next scheduled decision</dt><dd>“${esc(title)}” · decision ${esc(nextActivation.decisionId || '—')} · opens ${esc(fmtDateTime(nextActivation.activateAt))} (${untilSpan(nextActivation.activateAt, 'in')})</dd></div></dl>`);
    } else {
      statusBits.push('<p class="nw-hint">No scheduled decision activation is expected in the next 24 hours.</p>');
    }
    if (armed.length) {
      const armedText = armed.slice(0, 4).map(entry => {
        const episode = episodeById(entry.episodeId);
        return `“${esc(episode?.title || entry.episodeId || 'Unknown')}” · ${esc(entry.decisionId || '')}${entry.pollActive ? ' · poll active' : ''}${entry.outcome?.status ? ` · ${esc(entry.outcome.status)}` : ''}`;
      }).join('; ');
      statusBits.push(`<p class="nw-hint">Armed decisions: ${armedText}${armed.length > 4 ? ` … +${armed.length - 4} more` : ''}</p>`);
    }
  }
  branchBox.innerHTML = `${staleNote}
    ${branch ? `<div class="nw-now-card nw-now-card--branch">
      <div class="nw-now-top"><span class="nw-eyebrow">Audience branch airing</span>${pill('Branch live', 'warn')}</div>
      <h4 class="nw-now-title">${esc(branch.episodeTitle || episodeById(branch.episodeId)?.title || branch.episodeId || 'Branch episode')}</h4>
      <p class="nw-now-meta">${branch.label ? `${esc(branch.label)} · ` : ''}${branch.parentEpisodeId ? `parent “${esc(episodeById(branch.parentEpisodeId)?.title || branch.parentEpisodeId)}” · ` : ''}${Number.isFinite(branch.end) ? `ends ${esc(fmtClock(branch.end))} (${untilSpan(branch.end, 'left')} left)` : branch.remainingMs != null ? `${esc(formatLeft(Number(branch.remainingMs)))} remaining` : ''}</p>
    </div>` : '<p class="nw-empty">No audience branch is airing on this station right now.</p>'}
    ${statusBits.join('')}
    <p class="nw-hint">Branches overlay the parent schedule after a decision poll closes with a winner. Arm, close or cancel decisions in <a href="/control.html#moderator">Control → Audience</a>; world canon lives in the <a href="/universe.html">Universe workspace</a> and <a href="/control.html#universe">Continuity tools</a>.</p>`;
}

let audienceSeq = 0;
async function refreshAudience(stationId = state.ui.audStationId, { silent = false } = {}) {
  const seq = ++audienceSeq;
  stationId = String(stationId || '');
  const previous = state.audience || {};
  const keep = silent && previous.stationId === stationId && previous.data;
  if (!keep) {
    state.audience = { stationId, loading: true, loaded: false, data: null, status: null, via: '', statusError: '', error: '' };
    renderAudience();
  }
  if (!stationId) {
    if (seq === audienceSeq) {
      state.audience = { stationId: '', loading: false, loaded: true, data: null, status: null, via: '', statusError: '', error: 'No station is available for audience state.' };
      state.errors.audience = 'No station selected'; renderAudience(); if (state.loaded) renderOverviewErrors();
    }
    return;
  }
  let next;
  try {
    let data, via = 'control';
    try { data = await api(`/api/audience/control?stationId=${encodeURIComponent(stationId)}`); }
    catch (error) {
      if (error.status === 403 || error.status === 404) { data = await api(`/api/audience/state?stationId=${encodeURIComponent(stationId)}`); via = 'state'; }
      else throw error;
    }
    let status = null, statusError = '';
    try { status = await api(`/api/audience/status?stationId=${encodeURIComponent(stationId)}`); }
    catch (error) { statusError = error.message; }
    next = { stationId, loading: false, loaded: true, data, status, via, statusError, error: '' };
    state.errors.audience = '';
  } catch (error) {
    if (keep) next = { ...previous, loading: false, loaded: true, error: error.message };
    else next = { stationId, loading: false, loaded: true, data: null, status: null, via: '', statusError: '', error: error.message };
    state.errors.audience = error.message;
  }
  if (seq !== audienceSeq) return;
  state.audience = next;
  renderAudience();
  if (state.loaded) renderOverviewErrors();
}

// ---------------------------------------------------------------------------
// Operations
// ---------------------------------------------------------------------------
function renderOperationsStats() {
  const wrap = $('nw-ops-stats');
  if (!wrap) return;
  const net = state.network;
  const ops = state.ops;
  const inv = ops?.inventory && typeof ops.inventory === 'object' ? ops.inventory : null;
  const totals = inv?.totals || null;
  const retention = ops?.retention || null;
  const library = ops?.library || null;
  const hls = state.hls, hlsSummary = hls?.summary || null;
  const jobs = state.jobs || [];
  const done = jobs.filter(job => job?.status === 'done').length, active = jobs.filter(job => job && ACTIVE_JOB.has(job.status)).length;
  const failed = jobs.filter(job => job?.status === 'failed').length;
  const enabledStations = (net?.stations ?? []).filter(station => station.enabled).length;
  const history = Array.isArray(state.history) ? state.history : [];
  const grades = totals?.grades || {};
  const stats = [];
  stats.push(statCard('Stations', `${enabledStations} / ${(net?.stations ?? []).length}`, totals ? `${totals.enabledStations ?? 0} enabled in inventory` : 'network snapshot'));
  stats.push(statCard('Avg schedule health', totals ? (totals.averageScore ?? '—') : '—', totals ? `healthy ${grades.healthy ?? 0} · watch ${grades.watch ?? 0} · at-risk ${grades['at-risk'] ?? 0}` : 'requires /api/ops/inventory'));
  stats.push(statCard('Verified renders', totals ? (totals.verifiedRenders ?? 0) : '—', totals ? 'matching saved episode + station card' : 'requires /api/ops/inventory'));
  stats.push(statCard('Render jobs', `${done} done`, `${active} active · ${failed} failed · ${jobs.length} total`));
  if (retention?.totals) {
    stats.push(statCard('Retention eligible', `${(retention.actions || []).length} action(s)`, `${fmtBytes(retention.totals.deletedBytes ?? 0)} eligible · ${fmtBytes(retention.totals.keptBytes ?? 0)} kept · ${retention.totals.keptRenders ?? 0} kept render(s)`));
  } else stats.push(statCard('Retention eligible', '—', 'requires /api/ops/inventory'));
  if (library) stats.push(statCard('Library rows', library.total ?? 0, `${library.drafts ?? 0} draft(s) · ${library.exists ? fmtBytes(library.bytes ?? 0) : 'no database yet'}${library.exists ? ` · ${library.unusedPublished ?? 0} unused published` : ''}`));
  else stats.push(statCard('Library rows', '—', 'requires /api/ops/inventory'));
  if (hlsSummary) stats.push(statCard('HLS encoders', `${hlsSummary.activeEncoders ?? 0} / ${hlsSummary.maxEncoders ?? 2}`, `${hlsSummary.retainedSegments ?? 0} segments · ${fmtBytes(hlsSummary.retainedBytes ?? 0)} retained · ${hlsSummary.staleStations ?? 0} stale`));
  else stats.push(statCard('HLS encoders', '—', state.hlsError ? 'HLS status unavailable' : 'not loaded'));
  stats.push(statCard('Network revision', net ? `#${net.revision}` : '—', `${history.length} history entr${history.length === 1 ? 'y' : 'ies'} retained · latest 200`));
  wrap.innerHTML = stats.join('');
  wrap.setAttribute('aria-busy', 'false');
}

function renderOperations() {
  renderOperationsStats();
  const errEl = $('nw-ops-error');
  if (errEl) {
    if (state.opsError) {
      errEl.hidden = false;
      errEl.innerHTML = `<div class="rz-error-state nw-error-state"><strong>Operations inventory unavailable</strong><p>${esc(state.opsError)}</p><p class="nw-hint">/api/ops/* is loopback-operator only. Open the Ops console on the operator host, or retry. History and renderer job data still come from the operator APIs.</p><div class="nw-form-actions"><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry all data</button><a class="nw-text-link" href="/ops.html">Open Ops console</a></div></div>`;
    } else { errEl.hidden = true; errEl.innerHTML = ''; }
  }
  const coverage = $('nw-ops-coverage'), storage = $('nw-ops-storage'), history = $('nw-ops-history');
  if (!state.network) {
    if (coverage) coverage.innerHTML = offlineMarkup();
    if (storage) storage.innerHTML = offlineMarkup();
  } else {
    const ops = state.ops, inv = ops?.inventory && typeof ops.inventory === 'object' ? ops.inventory : null;
    // Coverage
    if (coverage) {
      if (!inv?.stations?.length) coverage.innerHTML = `<p class="nw-empty">${state.opsError ? 'Station coverage requires /api/ops/inventory.' : 'No stations are present in the inventory.'}</p>`;
      else {
        const rows = inv.stations.map(station => {
          const grade = station.scheduleHealth?.grade || 'unknown';
          const tone = grade === 'healthy' ? 'ok' : grade === 'watch' ? 'warn' : grade === 'at-risk' ? 'err' : 'muted';
          const categories = station.categories || {};
          const cell = key => { const value = categories[key] || {}; return `${esc(String(value.actual ?? 0))}/${esc(String(value.target ?? 0))}`; };
          const gapCount = station.gaps?.length ?? 0;
          const gapTitle = (station.gaps || []).map(gap => gap.message || gap.category).filter(Boolean).join('; ');
          return `<tr>
            <td><strong>${esc(station.number)} · ${esc(station.name)}</strong>${station.enabled ? '' : ' ' + pill('Disabled', 'muted')}</td>
            <td>${esc(String(station.scheduleHealth?.score ?? '—'))} ${pill(grade, tone)}</td>
            <td>${cell('readyToAir')}</td>
            <td>${cell('planned')}</td>
            <td>${cell('inProduction')}</td>
            <td>${esc(String(station.verifiedRenders ?? 0))}</td>
            <td>${gapCount ? `<span title="${esc(gapTitle)}">${pill(`${gapCount} gap(s)`, 'warn')}</span>` : pill('None', 'ok')}</td>
          </tr>`;
        }).join('');
        coverage.innerHTML = `<p class="nw-hint">Inventory horizon ${esc(fmtDuration((inv.horizonMs ?? 0) / 1000))} · generated ${esc(relativeTime(inv.generatedAt))} at revision ${esc(String(inv.revision ?? '—'))}.</p>
          <div class="nw-table-wrap"><table class="rz-table nw-table nw-table-compact">
            <thead><tr><th scope="col">Station</th><th scope="col">Health</th><th scope="col">Ready</th><th scope="col">Planned</th><th scope="col">In production</th><th scope="col">Verified renders</th><th scope="col">Gaps</th></tr></thead>
            <tbody>${rows}</tbody>
          </table></div>
          <p class="nw-hint">Ready / planned / in production show actual vs target from the inventory policy. Prune plans and cleanup run from the <a href="/ops.html">Ops console</a>.</p>`;
      }
    }
    // Storage, renders & retention
    if (storage) {
      const retention = ops?.retention || null, rt = retention?.totals || null, policy = retention?.policy || null, library = ops?.library || null;
      const hls = state.hls, hlsSummary = hls?.summary || null;
      const counts = {};
      for (const job of state.jobs || []) { const status = job?.status || 'unknown'; counts[status] = (counts[status] || 0) + 1; }
      const rows = [];
      if (rt) {
        rows.push(['Render files (dry-run plan)', `${rt.renders ?? 0} render file(s) · ${rt.keptRenders ?? 0} kept · ${rt.deletedRenders ?? 0} eligible for prune · ${rt.tempFiles ?? 0} temp file(s)`]);
        rows.push(['Render storage', `${fmtBytes(rt.keptBytes ?? 0)} kept · ${fmtBytes(rt.deletedBytes ?? 0)} eligible · ${fmtBytes(rt.totalBytes ?? 0)} total`]);
      } else rows.push(['Render files', 'Unavailable until /api/ops/inventory responds.']);
      if (policy) {
        rows.push(['Retention policy', `max age ${policy.maxAgeDays ?? '—'} d · max renders ${policy.maxRenders ?? '—'} · max bytes ${fmtBytes(policy.maxBytes ?? 0)} · keep latest per episode ${policy.keepLatestPerEpisode ?? '—'} / station ${policy.keepLatestPerStation ?? '—'} · keep active ${policy.keepActive ? 'yes' : 'no'} · referenced ${policy.keepReferenced ? 'yes' : 'no'} · pinned ${policy.keepPinned ? 'yes' : 'no'}`]);
        if (retention.warnings?.length) rows.push(['Retention warnings', retention.warnings.map(warning => esc(warning)).join(' · ')]);
      }
      if (library) {
        rows.push(['Library storage', `${library.total ?? 0} row(s) · ${library.drafts ?? 0} draft(s) · ${library.unusedPublished ?? 0} unused published · ${library.exists ? fmtBytes(library.bytes ?? 0) : 'no database yet'}${library.error ? ` · ${esc(library.error)}` : ''}`]);
      } else rows.push(['Library storage', 'Unavailable until /api/ops/inventory responds.']);
      rows.push(['Renderer jobs by status', Object.keys(counts).length ? Object.entries(counts).map(([status, count]) => `${esc(status)} ${count}`).join(' · ') : 'No renderer jobs recorded.']);
      if (hlsSummary) rows.push(['HLS local playout', `${hlsSummary.activeEncoders ?? 0}/${hlsSummary.maxEncoders ?? 2} encoders · ${hlsSummary.runningStations ?? 0} running station(s) · ${hlsSummary.retainedSegments ?? 0} segments (${fmtBytes(hlsSummary.retainedBytes ?? 0)}) · ${hlsSummary.totalRestarts ?? 0} restart(s) · ${hlsSummary.staleStations ?? 0} stale · ${hlsSummary.stalledStations ?? 0} stalled · ${hlsSummary.continuityErrors ?? 0} continuity error(s)`]);
      else rows.push(['HLS local playout', state.hlsError ? `Unavailable: ${esc(state.hlsError)}` : 'Not loaded.']);
      storage.innerHTML = `<dl class="nw-dl">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="nw-hint">Read-only. Apply prune or library cleanup with confirmation in <a href="/ops.html">Ops console</a>; HLS start/stop is in <a href="/control.html#hls">Control → Local HLS</a>.</p>`;
    }
  }
  // History
  if (history) {
    const list = Array.isArray(state.history) ? state.history : [];
    if (state.historyError) history.innerHTML = `<div class="rz-error-state nw-error-state"><p>Network history unavailable: ${esc(state.historyError)}</p><button type="button" class="rz-btn rz-btn-secondary nw-btn" data-action="retry">Retry</button></div>`;
    else if (!list.length) history.innerHTML = '<p class="nw-empty">No network changes have been recorded yet.</p>';
    else {
      const items = list.slice(0, 8).map(change => {
        const operations = Array.isArray(change?.operations) ? change.operations.map(op => `${op?.type ?? 'operation'}${op?.id ? ` ${op.id}` : ''}`).join(', ') : '';
        const at = Number(change?.at);
        return `<li class="nw-history-item"><span class="nw-history-rev">#${esc(String(change?.revision ?? '—'))}</span><div class="nw-history-main"><div><strong>${esc(String(change?.actor ?? 'unknown'))}</strong> <span class="nw-muted">· ${esc(Number.isFinite(at) ? fmtDateTime(at) : 'time unknown')}</span></div><div class="nw-hint">${esc(operations || 'No operation details recorded')}</div></div></li>`;
      }).join('');
      history.innerHTML = `<p class="nw-hint">${list.length} recorded change(s) retained by the server (latest 200) · current revision ${esc(String(state.network?.revision ?? '—'))} · newest first${state.errors.tv ? ' · network snapshot refresh failed' : ''}.</p><ol class="nw-history-list">${items}</ol>${list.length > 8 ? `<p class="nw-hint">Showing the latest 8 of ${list.length}.</p>` : ''}`;
    }
  }
}

// ---------------------------------------------------------------------------
// Master render
// ---------------------------------------------------------------------------
function renderAll() {
  renderHeader();
  renderOverview();
  renderStations();
  renderProgramming();
  renderProduction();
  renderLive();
  renderAudience();
  renderOperations();
  tickClocks();
  scheduleJobPoll();
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
function bindEvents() {
  // Tabs: real anchors plus roving tabindex and arrow keys.
  const tabs = Array.from(document.querySelectorAll('#nw-tabs [role="tab"]'));
  const nav = $('nw-tabs');
  nav.addEventListener('keydown', event => {
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = tabs[(current + 1) % tabs.length];
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = tabs[(current - 1 + tabs.length) % tabs.length];
    else if (event.key === 'Home') next = tabs[0];
    else if (event.key === 'End') next = tabs[tabs.length - 1];
    else if (event.key === ' ') { event.preventDefault(); tabs[current].click(); return; }
    else return;
    event.preventDefault();
    next.focus();
    if (location.hash !== next.hash) history.pushState(null, '', next.hash);
    showArea(next.dataset.area);
  });

  window.addEventListener('hashchange', () => {
    const area = areaFromHash();
    if (!area) {
      history.replaceState(history.state, '', `${location.pathname}${location.search}#overview`);
      showArea('overview');
    } else showArea(area);
  });

  $('nw-refresh').addEventListener('click', () => { refreshAll(); });

  // Confirm dialog.
  const dialog = $('nw-confirm');
  if (dialog) {
    $('nw-confirm-accept').addEventListener('click', () => dialog.close('confirm'));
    $('nw-confirm-cancel').addEventListener('click', () => dialog.close('cancel'));
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close('cancel'); });
    dialog.addEventListener('close', () => {
      const resolve = confirmResolver; confirmResolver = null;
      if (resolve) resolve(dialog.returnValue === 'confirm');
    });
  }

  // Station form.
  stationForm.addEventListener('submit', event => { event.preventDefault(); saveStation(); });
  stationForm.addEventListener('input', onStationFormEdit);
  stationForm.addEventListener('change', onStationFormEdit);
  $('nw-take-form').addEventListener('submit', event => { event.preventDefault(); takeNow(); });
  $('nw-export-form').addEventListener('submit', event => { event.preventDefault(); queueExport(); });

  const onSearch = event => { if (event.target.id === 'nw-prog-search') { state.ui.progEpisodeQuery = event.target.value; renderEpisodeTable(); } };
  document.addEventListener('input', onSearch);
  document.addEventListener('search', onSearch);

  document.addEventListener('change', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    switch (target.id) {
      case 'nw-prog-station':
        if (stationById(target.value)) { state.ui.progStationId = target.value; state.ui.progHighlightEpisode = ''; setNotice('prog', ''); renderProgramming(); syncShellContext({ stationId: target.value }); }
        break;
      case 'nw-prog-used-only': state.ui.progUsedOnly = target.checked; renderEpisodeTable(); break;
      case 'nw-live-station':
        if (stationById(target.value)) { state.ui.liveStationId = target.value; setNotice('live', ''); renderLive(); syncShellContext({ stationId: target.value }); }
        break;
      case 'nw-take-episode': state.ui.liveEpisodeId = target.value; syncTakeForm(); break;
      case 'nw-aud-station':
        if (stationById(target.value)) { state.ui.audStationId = target.value; setNotice('audience', ''); syncShellContext({ stationId: target.value }); refreshAudience(target.value); }
        break;
      case 'nw-playlist-add': state.ui.playlistAdd = target.value; syncPlaylistButtons(); break;
      case 'nw-export-episode': state.ui.exportEpisodeId = target.value; renderProductionForm(); break;
      case 'nw-export-station': state.ui.exportStationId = target.value; renderProductionForm(); break;
      case 'nw-export-preset': state.ui.exportPreset = target.value; renderProductionForm(); break;
      case 'nw-export-fps': state.ui.exportFps = target.value; renderProductionForm(); break;
      default: break;
    }
  });

  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('#nw-confirm')) return;
    const plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

    const jump = target.closest('[data-nw-jump-station]');
    if (jump && plainClick) {
      const stationId = jump.dataset.nwJumpStation || '', episodeId = jump.dataset.nwJumpEpisode || '';
      if (stationById(stationId)) {
        state.ui.progStationId = stationId; state.ui.progHighlightEpisode = episodeId; setNotice('prog', '');
        renderProgramming(); syncShellContext({ stationId });
        if (location.hash === '#programming') { event.preventDefault(); showArea('programming'); }
        return;
      }
    }
    const openStation = target.closest('[data-nw-open-station]');
    if (openStation && plainClick) {
      const id = openStation.dataset.nwOpenStation || '';
      if (stationById(id) && !state.ui.stationDirty) {
        state.ui.stationNew = false; state.ui.stationSelectedId = id; state.ui.playlistAdd = '';
        populateStationForm({ force: true }); renderStations();
      }
      if (location.hash === '#stations') { event.preventDefault(); showArea('stations'); }
      return;
    }
    const actionEl = target.closest('[data-action]');
    if (!actionEl || actionEl.disabled) return;
    const action = actionEl.dataset.action;
    if (action === 'retry') { refreshAll(); return; }
    if (action === 'audience-retry') { refreshAudience(state.ui.audStationId); return; }
    if (action === 'station-new') { selectStation('', true); return; }
    if (action === 'station-select') { selectStation(actionEl.dataset.stationId || '', false); return; }
    if (action === 'station-reset') {
      if (busy('station-save')) return;
      populateStationForm({ force: true });
      setNotice('station', 'Form reset to the latest authoritative station values.', 'info');
      renderStationList(); renderPlaylist();
      return;
    }
    if (action === 'playlist-add') { addPlaylist(); return; }
    if (action === 'playlist-up') { movePlaylist(Number(actionEl.dataset.index), -1); return; }
    if (action === 'playlist-down') { movePlaylist(Number(actionEl.dataset.index), 1); return; }
    if (action === 'playlist-remove') { removePlaylist(Number(actionEl.dataset.index)); return; }
    if (action === 'job-cancel') { cancelJob(actionEl.dataset.jobId || ''); return; }
    if (action === 'factory-cancel') { cancelFactoryJob(actionEl.dataset.jobId || ''); return; }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopJobPoll();
    else { tickClocks(); scheduleJobPoll(); }
  });
}

function detectDesignSystem() {
  let present = false;
  try { present = Boolean(getComputedStyle(document.documentElement).getPropertyValue('--rz-bg').trim()); } catch { present = false; }
  document.body.classList.toggle('nw-no-ds', !present);
}

function init() {
  initFromUrl();
  const initialArea = areaFromHash();
  if (!initialArea) history.replaceState(history.state, '', `${location.pathname}${location.search}#overview`);
  showArea(initialArea || 'overview');
  for (const key of Object.keys(NOTICE_ELS)) setNotice(key, '', 'info');
  bindEvents();
  detectDesignSystem();
  window.addEventListener('load', detectDesignSystem);
  renderHeader();
  tickClocks();
  setInterval(() => { if (!document.hidden) tickClocks(); }, 1000);
  refreshAll({ initial: true });
}

init();
