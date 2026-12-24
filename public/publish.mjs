// Publish to RizzTV — completed creative production -> station inventory / schedule workflow.
// Real APIs only: GET /api/creative/projects/:id, GET /api/tv, POST /api/tv
// (episode.save / station.save / station.take, plus preview:true validation) and readback.
// Shared server logic is imported from /lib/editorial.mjs and /lib/schedule.mjs.

import { broadcastable, disclosure, editorial as normalizeEditorial } from '/lib/editorial.mjs';
import { normalizeProgramming, schedule } from '/lib/schedule.mjs';

const enc = encodeURIComponent;
const $ = id => document.getElementById(id);
const clone = value => (typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value)));
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const pad2 = n => String(n).padStart(2, '0');
const MIN_MS = 60000;
const DAY_MS = 86400000;
const WEEK_MIN = 10080;
const KINDS = ['news', 'talk', 'comedy', 'game', 'documentary'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ACTION_LABELS = {
  playlist: 'Add to rotation (playlist member)',
  take: 'Play next (take over now)',
  override: 'Schedule a one-time override',
  recurring: 'Schedule a recurring weekly slot',
};
const STEPS = [
  ['source', 'Source & version'],
  ['station', 'Station & series'],
  ['metadata', 'Metadata & branding'],
  ['readiness', 'Readiness'],
  ['schedule', 'Scheduling action'],
  ['confirm', 'Confirm & publish'],
];
const browserZone = (() => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch { return 'UTC'; }
})();

// ---------------------------------------------------------------------------
// Small utilities: time zones, formatting, comparisons
// ---------------------------------------------------------------------------
function safeZone(tz) {
  if (typeof tz !== 'string' || !tz) return 'UTC';
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(0); return tz; } catch { return 'UTC'; }
}
const partsFmtCache = new Map();
function partsFormatter(tz) {
  let f = partsFmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    partsFmtCache.set(tz, f);
  }
  return f;
}
function localParts(ms, tz) {
  const out = {};
  for (const part of partsFormatter(safeZone(tz)).formatToParts(new Date(ms))) if (part.type !== 'literal') out[part.type] = Number(part.value);
  return { year: out.year, month: out.month, day: out.day, hour: out.hour === 24 ? 0 : out.hour, minute: out.minute, second: out.second };
}
function zoneOffsetMs(tz, ms) {
  const p = localParts(ms, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0) - Math.floor(ms / 1000) * 1000;
}
// Interpret a wall-clock date + HH:MM in an IANA zone as an epoch-ms instant.
// Rejects nonexistent local times (DST spring-forward gap) and flags ambiguous ones.
function zonedWallToEpoch(tz, dateStr, timeStr) {
  const zone = safeZone(tz);
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
  const tm = /^(\d{2}):(\d{2})/.exec(String(timeStr || '').trim());
  if (!dm || !tm) return { ok: false, error: 'Enter both a date and a time.' };
  const y = Number(dm[1]), mo = Number(dm[2]), d = Number(dm[3]), hh = Number(tm[1]), mi = Number(tm[2]);
  const wall = Date.UTC(y, mo - 1, d, hh, mi, 0, 0);
  const check = new Date(wall);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d || hh > 23 || mi > 59) return { ok: false, error: 'Enter a valid calendar date and time.' };
  let ts = wall - zoneOffsetMs(zone, wall);
  ts = wall - zoneOffsetMs(zone, ts);
  const p = localParts(ts, zone);
  if (p.year !== y || p.month !== mo || p.day !== d || p.hour !== hh || p.minute !== mi) {
    return { ok: false, error: `Local time ${dateStr} ${timeStr} does not exist in ${zone} (daylight-saving gap). Choose another time.` };
  }
  let ambiguous = false;
  const earlier = wall - zoneOffsetMs(zone, ts - 3 * 3600000);
  if (earlier !== ts) {
    const q = localParts(earlier, zone);
    if (q.year === y && q.month === mo && q.day === d && q.hour === hh && q.minute === mi) ambiguous = true;
  }
  return { ok: true, epoch: ts, ambiguous, zone };
}
function inputsFromEpoch(ms, tz) {
  const p = localParts(ms, tz);
  return { date: `${p.year}-${pad2(p.month)}-${pad2(p.day)}`, time: `${pad2(p.hour)}:${pad2(p.minute)}` };
}
function nextBoundaryInZone(nowMs, tz, stepMin = 5) {
  const p = localParts(nowMs, tz);
  const totalMin = p.hour * 60 + p.minute;
  let add = (stepMin - (totalMin % stepMin)) % stepMin;
  if (add === 0) add = stepMin;
  const guess = nowMs - p.second * 1000 + add * MIN_MS;
  const q = localParts(guess, tz);
  return { date: `${q.year}-${pad2(q.month)}-${pad2(q.day)}`, time: `${pad2(q.hour)}:${pad2(q.minute)}`, epoch: guess };
}
function weekdayOfDate(y, m, d) { return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }
function weekdayInZone(ms, tz) { const p = localParts(ms, tz); return weekdayOfDate(p.year, p.month, p.day); }
function fmtAir(ms, tz) {
  const p = localParts(ms, tz);
  return `${WEEKDAYS_SHORT[weekdayOfDate(p.year, p.month, p.day)]} ${p.day} ${MONTHS_SHORT[p.month - 1]} ${p.year}, ${pad2(p.hour)}:${pad2(p.minute)}`;
}
function fmtAirZ(ms, tz) { return `${fmtAir(ms, tz)} ${safeZone(tz)}`; }
function fmtClock(ms, tz) { const p = localParts(ms, tz); return `${pad2(p.hour)}:${pad2(p.minute)}`; }
function fmtUtc(ms) { return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; }
function fmtRange(start, end, tz) {
  const s = localParts(start, tz), e = localParts(end, tz);
  const sameDay = s.year === e.year && s.month === e.month && s.day === e.day;
  const head = `${WEEKDAYS_SHORT[weekdayOfDate(s.year, s.month, s.day)]} ${s.day} ${MONTHS_SHORT[s.month - 1]}`;
  if (sameDay) {
    // Short (sub-minute) airings would otherwise read "12:48–12:48"; show seconds when the minute is shared.
    const showSeconds = s.hour === e.hour && s.minute === e.minute;
    const a = showSeconds ? `${pad2(s.hour)}:${pad2(s.minute)}:${pad2(s.second)}` : `${pad2(s.hour)}:${pad2(s.minute)}`;
    const b = showSeconds ? `${pad2(e.hour)}:${pad2(e.minute)}:${pad2(e.second)}` : `${pad2(e.hour)}:${pad2(e.minute)}`;
    return `${head}, ${a}–${b}`;
  }
  return `${head} ${pad2(s.hour)}:${pad2(s.minute)} – ${WEEKDAYS_SHORT[weekdayOfDate(e.year, e.month, e.day)]} ${e.day} ${MONTHS_SHORT[e.month - 1]}, ${pad2(e.hour)}:${pad2(e.minute)}`;
}
function fmtBrowser(ms) {
  try {
    return `${new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms))} (${browserZone})`;
  } catch { return fmtUtc(ms); }
}
function fmtSeconds(sec) {
  const s = Math.max(0, Number(sec) || 0);
  const r = Math.round(s * 10) / 10;
  if (r < 60) return `${r}s`;
  const m = Math.floor(r / 60), rest = Math.round(r - m * 60);
  return rest ? `${m}m ${rest}s` : `${m}m`;
}
function hmsToMin(value) { return Number(String(value).slice(0, 2)) * 60 + Number(String(value).slice(3, 5)); }
function minToHms(min) { const m = ((min % 1440) + 1440) % 1440; return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`; }
function toInt(value) {
  const s = String(value ?? '').trim();
  if (!/^\d+$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isSafeInteger(n) ? n : NaN;
}
function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}
function contrastInk(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '#111418';
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? '#111418' : '#ffffff';
}
function episodeDurationSeconds(ep) {
  return Array.isArray(ep?.lines) ? ep.lines.reduce((sum, line) => sum + (Number(line?.duration) || 0), 0) : 0;
}
function durationMsOf(ep) { return Math.round(episodeDurationSeconds(ep) * 1000); }
function defaultMinutes(ep) { return Math.min(1440, Math.max(1, Math.ceil(episodeDurationSeconds(ep) / 60))); }
function sanitizeReturn(value) {
  try {
    if (!value || !String(value).startsWith('/') || String(value).startsWith('//') || String(value).startsWith('/\\')) return '';
    const url = new URL(value, location.origin);
    if (url.origin !== location.origin) return '';
    if (url.pathname === '/publish.html') return '';
    return (url.pathname + url.search + url.hash).slice(0, 512);
  } catch { return ''; }
}
function cleanParam(value) {
  const v = String(value ?? '').trim();
  return v === 'null' || v === 'undefined' ? '' : v.slice(0, 128);
}
function prefersReducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return true; }
}

// ---------------------------------------------------------------------------
// Domain helpers (mirroring server validation where the UI must preflight)
// ---------------------------------------------------------------------------
function clientEpisodeShapeError(ep) {
  if (!ep || typeof ep !== 'object' || Array.isArray(ep)) return 'the episode object is missing';
  if (typeof ep.id !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(ep.id)) return 'invalid episode id';
  if (typeof ep.title !== 'string' || !ep.title.trim() || ep.title.length > 120) return 'title must be 1–120 characters';
  if (!KINDS.includes(ep.kind)) return `kind must be one of ${KINDS.join(', ')}`;
  if (!Array.isArray(ep.cast)) return 'cast must be an array';
  if (!Array.isArray(ep.lines) || !ep.lines.length || ep.lines.length > 500) return 'expected 1–500 lines';
  for (let i = 0; i < ep.lines.length; i++) {
    const line = ep.lines[i];
    if (!line || typeof line !== 'object') return `line ${i + 1} is invalid`;
    if (!Number.isInteger(line.speaker) || line.speaker < -1 || line.speaker >= ep.cast.length) return `line ${i + 1} has an invalid speaker`;
    if (!Number.isFinite(line.duration) || line.duration < 1 || line.duration > 30) return `line ${i + 1} has an invalid duration`;
    if (line.shot !== undefined && !['auto', 'wide', 'left', 'right'].includes(line.shot)) return `line ${i + 1} has an invalid shot`;
    if (typeof line.text !== 'string' || (!line.text.trim() && !line.silent)) return `line ${i + 1} has no text`;
    if (line.text.length > 240) return `line ${i + 1} text is over 240 characters`;
  }
  try { normalizeEditorial(ep.editorial); } catch (error) { return `editorial record: ${error.message}`; }
  return '';
}

// Same rules as lib/editorial.mjs broadcastable(), with explainable reasons.
function broadcastStatus(ep) {
  if (!ep) return { ok: false, mode: 'none', label: 'No episode', reasons: ['There is no episode to broadcast.'] };
  let record;
  try { record = normalizeEditorial(ep.editorial); } catch (error) { return { ok: false, mode: 'invalid', label: 'Editorial record invalid', reasons: [`Editorial record invalid: ${error.message}`] }; }
  const mode = record?.mode || 'fiction';
  if (mode !== 'factual') {
    return { ok: broadcastable(ep), mode, label: mode === 'satire' ? 'Satire — auto-publish allowed' : 'Fiction — auto-publish allowed', reasons: [] };
  }
  const reasons = [];
  if (!['news', 'documentary'].includes(ep.kind)) reasons.push(`Factual mode requires kind “news” or “documentary” (this episode is “${ep.kind}”)`);
  if (!ep.title) reasons.push('Episode title is missing');
  else if (ep.title !== record.title) reasons.push('Episode title no longer matches the reviewed editorial title');
  if (!Array.isArray(ep.lines) || !ep.lines.length) reasons.push('Episode has no lines');
  if (!Array.isArray(ep.cast)) reasons.push('Episode has no cast array');
  if (Array.isArray(ep.lines) && Array.isArray(record.claims) && ep.lines.length !== record.claims.length) reasons.push(`Editorial review covers ${record.claims.length} claim(s) but the episode has ${ep.lines.length} line(s)`);
  if (Array.isArray(record.claims)) {
    record.claims.forEach((claim, i) => {
      const line = Array.isArray(ep.lines) ? ep.lines[i] : null;
      if (!claim.reviewed) reasons.push(`Claim ${i + 1} is not marked reviewed`);
      if (!claim.source) reasons.push(`Claim ${i + 1} has no source citation`);
      if (line && claim.text !== line.text) reasons.push(`Claim ${i + 1} text no longer matches line ${i + 1}`);
      if (line && Array.isArray(ep.cast) && claim.speaker !== ep.cast[line.speaker]) reasons.push(`Claim ${i + 1} speaker no longer matches the line speaker`);
    });
  }
  const ok = broadcastable(ep);
  if (!ok && !reasons.length) reasons.push('Episode does not satisfy the editorial broadcast gate');
  return { ok, mode, label: ok ? 'Factual — reviewed and cited' : 'Factual — editorial review required', reasons: ok ? [] : reasons };
}

function rowOverlapsOverride(a, b) { return a.start < b.start + b.minutes * MIN_MS && b.start < a.start + a.minutes * MIN_MS; }
function rowStartMin(row) { return Number(row.day) * 1440 + hmsToMin(row.start); }
function weeklyOverlap(aStart, aLen, bStart, bLen) {
  if (aLen >= WEEK_MIN || bLen >= WEEK_MIN) return true;
  for (const k of [-WEEK_MIN, 0, WEEK_MIN]) {
    const b = bStart + k;
    if (aStart < b + bLen && b < aStart + aLen) return true;
  }
  return false;
}
function overrideWeekWindow(start, minutes, tz) {
  if (minutes >= WEEK_MIN) return { startMin: 0, len: WEEK_MIN };
  const p = localParts(start, tz);
  const day = weekdayOfDate(p.year, p.month, p.day);
  return { startMin: day * 1440 + p.hour * 60 + p.minute, len: minutes };
}
function canonicalRows(rows) { return (rows || []).map(r => stableStringify(r)).sort(); }
function rowsEqual(a, b) {
  const x = canonicalRows(a), y = canonicalRows(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

function networkTitle(net, id, extraEpisode) {
  if (extraEpisode && extraEpisode.id === id) return extraEpisode.title || id;
  return net?.episodes?.find(e => e.id === id)?.title || id;
}
function describeOverride(row, zone, net, extraEpisode) {
  return `override ${fmtAir(row.start, zone)}–${fmtClock(row.start + row.minutes * MIN_MS, zone)} ${safeZone(zone)} (${row.minutes} min, “${networkTitle(net, row.episodeId, extraEpisode)}”)`;
}
function describeSlot(row, zone, net, extraEpisode) {
  return `${WEEKDAYS[row.day] || 'Day'} ${row.start}–${minToHms(hmsToMin(row.start) + row.minutes)} ${safeZone(zone)} (${row.minutes} min, “${networkTitle(net, row.episodeId, extraEpisode)}”${row.locked ? ', locked' : ''})`;
}

// Walk the shared scheduler (lib/schedule.mjs) from `from` and report the next
// airings of one episode plus what is generally up next on the station.
function nextAiringList(net, station, episodeId, from, limit = 5, horizonDays = 30) {
  if (!station) return { offAir: 'No station selected.', airings: [], upNext: [] };
  if (!station.enabled) return { offAir: 'Station is disabled (off air).', airings: [], upNext: [] };
  let at;
  try { at = schedule(net, station); } catch (error) { return { offAir: `Schedule preview failed: ${error.message}`, airings: [], upNext: [] }; }
  const horizon = from + horizonDays * DAY_MS;
  const airings = [], upNext = [];
  let cursor = from, guard = 0;
  while (cursor <= horizon && guard++ < 900) {
    const hit = at(cursor);
    if (!hit) {
      if (typeof at.nextBoundary === 'function') {
        const next = at.nextBoundary(cursor);
        cursor = Number.isFinite(next) && next > cursor ? next : cursor + MIN_MS;
        continue;
      }
      break;
    }
    const item = { start: hit.start, end: hit.end, episodeId: hit.episode.id, title: hit.episode.title };
    if (upNext.length < limit) upNext.push(item);
    if (hit.episode.id === episodeId && airings.length < limit) airings.push(item);
    if (airings.length >= limit && upNext.length >= limit) break;
    cursor = Number.isFinite(hit.end) && hit.end > cursor ? hit.end : cursor + MIN_MS;
  }
  return { offAir: '', airings, upNext };
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const urlParams = new URLSearchParams(location.search);
const state = {
  mode: 'booting',
  loadError: '',
  bootstrap: {
    projectId: cleanParam(urlParams.get('project')),
    episodeId: cleanParam(urlParams.get('episodeId')),
    stationId: cleanParam(urlParams.get('stationId')),
    returnTo: sanitizeReturn(urlParams.get('return')),
  },
  returnTo: sanitizeReturn(urlParams.get('return')),
  network: null,
  project: null,
  projectError: '',
  projectMatchNote: '',
  allProjects: [],
  episodeId: '',
  stationId: '',
  prevStationId: '',
  action: 'playlist',
  replaceRef: null,
  zone: '',
  titleDraft: '',
  titleBaseline: '',
  seriesLabel: '',
  pinCut: true,
  cuts: null,
  cutError: '',
  cutNotice: '',
  duplicateId: '',
  playout: null,
  override: { date: '', time: '', minutes: '', replaceAck: false },
  recurring: { day: 1, start: '18:00', minutes: '', locked: false, replaceAck: false, lockedAck: false },
  takeAck: false,
  newStation: {
    id: '', name: '', number: '', logo: '', accent: '#f5b942', enabled: true, startLocal: '', includeEpisode: false,
    errors: {}, error: '', notice: '', showErrors: false, inFlight: false,
  },
  inFlight: false,
  busyLabel: '',
  error: '',
  conflict: null,
  result: null,
  banner: null,
  notice: '',
  plan: null,
  frameSig: '',
};
let lastShellSync = '';
let mounted = false;

let context;
export function onPublishContext(listener) {
  const receive = event => listener(event.detail);
  window.addEventListener('publish:context', receive);
  if (context) listener(context);
  return () => window.removeEventListener('publish:context', receive);
}
window.addEventListener('publish:refresh', () => {
  if (state.mode === 'workflow') reloadAll();
});

function syncContext(d) {
  const { episodeId, network, project, liveEpisode: episode } = d;
  const { stationId } = state;
  if (context?.network !== network || context.stationId !== stationId || context.episodeId !== episodeId) {
    context = { episodeId, stationId, network, project, episode, revision: network.revision };
    window.dispatchEvent(new CustomEvent('publish:context', { detail: context }));
  }
  if (cutNetwork !== network) {
    cutNetwork = network;
    state.cuts = state.playout = null;
    state.cutError = '';
    if (episode) loadCuts(network, episodeId);
  }
}

let cutNetwork;
const cutsUrl = episodeId => `/api/tv/cuts?episodeId=${enc(episodeId)}`;
const postCut = (episodeId, revision, action, cutId) => fetchJson('/api/tv/cuts', {
  method: 'POST', body: JSON.stringify({ episodeId, revision, action, cutId }),
});

async function loadCuts(network, episodeId) {
  try {
    const [index, playout] = await Promise.all([fetchJson(cutsUrl(episodeId)), fetchJson('/api/tv?playout=1')]);
    if (state.network !== network) return;
    if (index.revision !== network.revision || playout.revision !== network.revision) throw new Error('Network changed. Reload before publishing.');
    state.cuts = index;
    state.playout = playout;
  } catch (error) {
    if (state.network !== network) return;
    state.cutError = error.message;
  }
  refresh();
}

async function duplicateCut({ episodeId, revision }, cut) {
  const source = await fetchJson(`${cutsUrl(episodeId)}&cutId=${enc(cut.id)}`);
  if (source?.revision !== revision || source.episodeId !== episodeId || source.episode?.id !== episodeId ||
      !source.cuts?.some(c => c.id === cut.id && c.hash === cut.hash)) {
    throw new Error('Could not verify the selected cut. Reload before duplicating.');
  }
  // Keep the reviewed title and all production data intact. episode.save is an upsert.
  const id = `draft-${crypto.getRandomValues(new Uint32Array(4)).join('-')}`;
  if (state.network.episodes.some(e => e.id === id)) throw new Error('Draft ID already exists. Try again.');
  const episode = { ...source.episode, id };
  const saved = await fetchJson('/api/tv', {
    method: 'POST', body: JSON.stringify({ revision, operations: [{ type: 'episode.save', episode }] }),
  });
  if (saved?.revision !== revision + 1 || !Array.isArray(saved.episodes) ||
      stableStringify(saved.episodes.find(e => e.id === id)) !== stableStringify(episode)) {
    throw new Error(`Could not verify draft ${id}. Check the network before retrying.`);
  }
  return { revision: saved.revision, id };
}

async function manageCut(action, cutId) {
  const index = state.cuts;
  if (!index || state.inFlight || state.newStation.inFlight) return;
  const { episodeId, revision } = index;
  const cut = index.cuts.find(c => c.id === cutId);
  const messages = {
    duplicate: cut && `Duplicate “${cut.title}” (revision ${cut.revision}) as a new, unscheduled draft? The original working copy and broadcasts will stay unchanged.`,
    publish: 'Publish the saved draft to rotation and unpinned schedules? Pinned broadcasts keep their version.',
    rollback: `Roll back rotation and unpinned schedules to “${cut?.title}” (revision ${cut?.revision})? The draft and pinned broadcasts will be kept.`,
    restore: `Replace the saved working copy with “${cut?.title}” (revision ${cut?.revision})? Unpublished changes will be lost. The pinned cut stays on air.`,
  };
  if (!messages[action] || !window.confirm(messages[action])) return;
  state.inFlight = true;
  state.duplicateId = '';
  state.cutNotice = state.busyLabel = 'Updating episode versions…';
  state.result = state.conflict = null;
  state.error = '';
  refresh();
  let saved;
  try {
    saved = action === 'duplicate' ? await duplicateCut(index, cut) : await postCut(episodeId, revision, action, cutId);
    const fresh = await fetchJson('/api/tv');
    applyNetworkRefresh(fresh, { adoptLiveTitle: action === 'restore' });
    if (fresh.revision !== saved.revision) throw new Error('Network changed again. Review the current versions.');
    if (action === 'duplicate') {
      if (!fresh.episodes.some(e => e.id === saved.id)) throw new Error('New draft missing from network.');
      state.duplicateId = saved.id;
      state.cutNotice = `Created unscheduled draft ${saved.id} from revision ${cut.revision}.`;
    } else {
      state.cutNotice = action === 'restore' ? `Restored working copy from ${cutId}.` : `Published cut ${saved.publishedCutId} for rotation and unpinned schedules.`;
    }
    shellSaveState('saved', `Revision ${fresh.revision}`);
  } catch (error) {
    state.cutNotice = `${saved ? 'Saved, but readback needs review. ' : ''}${error.message}`;
    if (error.status === 409) {
      try { await reloadNetworkAndProject(); } catch (e) { state.cutNotice += ` ${e.message}`; }
    }
    shellSaveState('error', 'Check episode versions');
  } finally {
    state.inFlight = false;
    state.busyLabel = '';
    refresh();
  }
}

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------
async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { error: text || `HTTP ${res.status}` }; }
  if (!res.ok) {
    const error = new Error(data?.error || `Request failed (HTTP ${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}
function shellSaveState(kind, label) {
  const shell = window.RizzShell;
  if (shell && typeof shell.setSaveState === 'function') { try { shell.setSaveState(kind, label); } catch { /* optional */ } }
}
function syncShellContext() {
  const shell = window.RizzShell;
  if (!shell || typeof shell.setContext !== 'function') return;
  const sig = [state.project?.id || '', state.episodeId || '', state.stationId || ''].join('|');
  if (sig === lastShellSync) return;
  lastShellSync = sig;
  try {
    shell.setContext({
      creativeProjectId: state.project?.id || '',
      episodeId: state.episodeId || '',
      stationId: state.stationId || '',
      conversationId: state.project?.id || '',
      workspace: 'publish',
    });
    // The shell URL sync drops `return`; keep it so reloads preserve the way back.
    if (state.returnTo) {
      const url = new URL(location.href);
      if (!url.searchParams.has('return')) {
        url.searchParams.set('return', state.returnTo);
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
      }
    }
  } catch { /* shell context is best-effort */ }
}
function ctxLink(path, { extra = {}, hash = '' } = {}) {
  const shell = window.RizzShell;
  if (shell && typeof shell.link === 'function') {
    try {
      syncShellContext();
      const href = shell.link(path, { extra, hash });
      if (href) return href;
    } catch { /* manual fallback */ }
  }
  const url = new URL(path, location.origin);
  if (state.project?.id) url.searchParams.set('project', state.project.id);
  if (state.episodeId) url.searchParams.set('episodeId', state.episodeId);
  if (state.stationId) url.searchParams.set('stationId', state.stationId);
  for (const [k, v] of Object.entries(extra)) {
    if (v === undefined || v === null || v === '') url.searchParams.delete(k);
    else url.searchParams.set(k, String(v));
  }
  if (hash) url.hash = hash;
  return url.pathname + url.search + url.hash;
}
function returnHref() {
  const projectId = state.project?.id || state.bootstrap.projectId;
  const episodeId = state.episodeId;
  if (state.returnTo) {
    try {
      const ret = new URL(state.returnTo, location.origin);
      if (ret.origin === location.origin && ret.pathname !== '/publish.html') {
        if (projectId && !ret.searchParams.has('project')) ret.searchParams.set('project', projectId);
        if (episodeId && !ret.searchParams.has('episodeId')) ret.searchParams.set('episodeId', episodeId);
        return ret.pathname + ret.search + ret.hash;
      }
    } catch { /* fall through */ }
  }
  const u = new URL('/create.html', location.origin);
  if (projectId) u.searchParams.set('project', projectId);
  if (episodeId) u.searchParams.set('episodeId', episodeId);
  return u.pathname + u.search;
}
function returnLabel() {
  if (state.returnTo) {
    try {
      const p = new URL(state.returnTo, location.origin).pathname;
      if (p === '/create.html') return 'Back to Create';
      if (p === '/network.html') return 'Back to Network';
      if (p === '/produce.html') return 'Back to Producer';
      return 'Back to previous workspace';
    } catch { /* ignore */ }
  }
  return state.project ? 'Back to Create' : 'Open Create with Director';
}

// ---------------------------------------------------------------------------
// Derived facts
// ---------------------------------------------------------------------------
function effectiveZone(station) {
  return station?.programming?.timeZone || state.zone || browserZone;
}
function pickDefaultStation(network, episodeId, stationParam) {
  const stations = network?.stations || [];
  if (stationParam && stations.some(s => s.id === stationParam)) return stationParam;
  const has = s => (episodeId && s.playlist.includes(episodeId)) || (s.programming?.slots ?? []).some(r => r.episodeId === episodeId) || (s.programming?.overrides ?? []).some(r => r.episodeId === episodeId);
  const pick = stations.find(s => s.enabled && has(s)) || stations.find(s => has(s)) || stations.find(s => s.enabled) || stations[0];
  return pick?.id || '';
}
function derive() {
  const network = state.network;
  const project = state.project;
  const episodeId = state.episodeId;
  const liveEpisode = episodeId ? network?.episodes?.find(e => e.id === episodeId) || null : null;
  const projectEpisode = project?.episode && episodeId && project.episode.id === episodeId ? project.episode : null;
  const projectEpisodeOther = project?.episode && project.episode.id && episodeId && project.episode.id !== episodeId ? project.episode : null;
  const savedAt = Number.isFinite(project?.episodeRevision) ? project.episodeRevision : null;
  const revisionFresh = savedAt !== null && network ? savedAt === network.revision : null;
  const inSync = projectEpisode && liveEpisode ? stableStringify(projectEpisode) === stableStringify(liveEpisode) : null;
  const baseEpisode = liveEpisode || projectEpisode || null;
  const station = network?.stations?.find(s => s.id === state.stationId) || null;
  const renders = Array.isArray(project?.renders) ? project.renders : [];
  const exportsDone = renders.filter(r => ['export', 'final'].includes(r.kind) && r.status === 'done');
  const previewsDone = renders.filter(r => r.kind === 'preview' && r.status === 'done');
  const activeRenders = renders.filter(r => ['queued', 'running'].includes(r.status));
  const byNewest = (a, b) => (b.finishedAt || b.createdAt || 0) - (a.finishedAt || a.createdAt || 0);
  const latestExport = exportsDone.slice().sort(byNewest)[0] || null;
  const latestPreview = previewsDone.slice().sort(byNewest)[0] || null;
  const versions = Array.isArray(project?.versions) ? project.versions : [];
  const currentVersion = versions[project?.versionIndex] || null;
  const zone = effectiveZone(station);
  const totalSec = episodeDurationSeconds(baseEpisode);
  const frameT = totalSec > 0 ? Math.min(1.5, totalSec / 2) : 0;
  const running = !!project && (project.status === 'running' || ['queued', 'running'].includes(project.job?.status));
  return {
    network, project, episodeId, liveEpisode, projectEpisode, projectEpisodeOther,
    savedAt, revisionFresh, inSync, baseEpisode, station, zone, frameT, running,
    renders, latestExport, latestPreview, activeRenders, exportsDone, previewsDone,
    versions, currentVersion,
    episodeReady: !!(liveEpisode || (projectEpisode && !clientEpisodeShapeError({ ...projectEpisode, id: episodeId }))),
  };
}

// ---------------------------------------------------------------------------
// Plan (pure computation of what Publish would submit)
// ---------------------------------------------------------------------------
function computePlan(d) {
  const now = Date.now();
  const plan = {
    ok: false, blockers: [], warnings: [], operations: [], opLines: [], action: state.action,
    actionLabel: ACTION_LABELS[state.action] || 'Publish', title: { dirty: false, value: state.titleDraft, live: '' },
    schedule: null, stationCopy: null, take: false, removed: [], gate: null, previewNetwork: null, previewStation: null, previewAirings: null, previewAt: now,
    station: null, stationId: '', episodeId: '', episodeOp: null, addedRow: null, removedCount: 0, episodeText: '', stationSaveText: '', takeText: '',
  };
  const { network, project, station, episodeId, liveEpisode, projectEpisode, baseEpisode } = d;
  plan.station = station || null;
  plan.stationId = station?.id || '';
  plan.episodeId = episodeId || '';
  plan.pinCut = state.pinCut;
  plan.previousCutId = state.cuts?.publishedCutId || null;
  plan.zone = d.zone;
  const block = (code, text, section = 'confirm') => plan.blockers.push({ code, text, section });
  const warn = (text, code = 'warning') => plan.warnings.push({ code, text });
  if (!network) { block('no-network', 'The RizzTV network is not loaded.', 'source'); return plan; }
  if (!station) block('no-station', network.stations?.length ? 'Choose a destination station in Step 2.' : 'No stations exist yet. Create one inline in Step 2.', 'station');
  if (!episodeId) block('no-episode', project ? 'This creative production has no produced episode yet. Finish production in Create with Director, then return to Publish.' : 'No episode is selected. Open Publish from Create or Network for a specific production.', 'source');

  // ---- episode.save (create from the creative project, or rename in place)
  let episodeOp = null;
  let effectiveEpisode = liveEpisode || null;
  if (liveEpisode) {
    const value = state.titleDraft.trim();
    plan.title = { dirty: value !== liveEpisode.title, value, live: liveEpisode.title, error: '' };
    if (!value) { plan.title.error = 'Enter a title (1–120 characters).'; block('title-empty', plan.title.error, 'metadata'); }
    else if (value.length > 120) { plan.title.error = 'Title must be 120 characters or fewer.'; block('title-long', plan.title.error, 'metadata'); }
    else if (value !== liveEpisode.title) {
      episodeOp = { type: 'episode.save', episode: { ...clone(liveEpisode), title: value }, mode: 'rename' };
      plan.episodeOp = episodeOp;
      effectiveEpisode = episodeOp.episode;
      plan.episodeText = `Rename network episode “${liveEpisode.title}” → “${value}”. All other episode fields are submitted unchanged.`;
    }
  } else if (projectEpisode) {
    const payload = { ...clone(projectEpisode), id: episodeId };
    const shapeError = clientEpisodeShapeError(payload);
    if (shapeError) {
      plan.title = { dirty: false, value: state.titleDraft, live: projectEpisode.title || '' };
      block('episode-shape', `The creative project's episode cannot be saved to the network as-is (${shapeError}). Save or fix it in Create/Producer first.`, 'readiness');
    } else {
      const value = (state.titleDraft.trim() || projectEpisode.title || '').trim();
      plan.title = { dirty: value !== projectEpisode.title, value, live: projectEpisode.title || '', error: '', create: true };
      if (!value) { plan.title.error = 'Enter a title (1–120 characters).'; block('title-empty', plan.title.error, 'metadata'); }
      else if (value.length > 120) { plan.title.error = 'Title must be 120 characters or fewer.'; block('title-long', plan.title.error, 'metadata'); }
      else {
        effectiveEpisode = { ...payload, title: value };
        episodeOp = { type: 'episode.save', episode: effectiveEpisode, mode: 'create' };
        plan.episodeOp = episodeOp;
        plan.episodeText = `Save the project's produced episode to RizzTV as “${episodeId}” with title “${value}” (episode.save), then publish it in the same batch.`;
      }
    }
  } else if (episodeId) {
    plan.title = { dirty: false, value: state.titleDraft, live: '' };
    const other = d.projectEpisodeOther ? ` The creative project's produced episode is “${d.projectEpisodeOther.id}”, which differs from the requested episode id “${episodeId}”.` : '';
    block('episode-missing', `Episode “${episodeId}” is not on the RizzTV network and there is no matching creative-project episode copy to save.${other} Save it from Create or Producer first.`, 'readiness');
  }

  if (liveEpisode && !state.cuts) block('cuts', state.cutError || 'Loading published cut information…', 'source');
  if (!plan.pinCut && plan.previousCutId) {
    effectiveEpisode = state.playout?.episodes.find(e => e.id === episodeId);
    warn('Scheduling preserves the published cut. Any title changes here affect only the working copy.');
  } else if (!plan.pinCut) warn('Legacy scheduling: later edits will change what airs until a cut is published.');
  // ---- broadcastability gate (never allow scheduling non-broadcastable episodes)
  const gate = broadcastStatus(effectiveEpisode);
  plan.gate = gate;
  if (effectiveEpisode && !gate.ok) {
    block('not-broadcastable', `Not broadcastable: ${gate.label}. ${gate.reasons[0] || 'Editorial review is incomplete.'} RizzTV rejects an unreviewed factual episode in an enabled station; resolve editorial review before publishing.`, 'readiness');
  } else if (!effectiveEpisode && episodeId) {
    block('no-effective-episode', 'There is no episode available to schedule.', 'readiness');
  }

  const action = state.action;
  if (!ACTION_LABELS[action]) block('action', 'Choose a scheduling action in Step 5.', 'schedule');
  if (!station) { plan.gate = gate; return plan; }

  if (episodeId && station && !station.enabled) {
    warn(`Station ${station.number} ${station.name} is disabled and off air. The episode can be saved to its playlist or schedule, but nothing airs until the station is enabled.`, 'station-disabled');
  }

  const epTitle = effectiveEpisode?.title || plan.title.value || episodeId || 'episode';
  plan.episodeTitle = epTitle;

  // ---- actions -------------------------------------------------------------
  if (action === 'playlist') {
    const inList = station.playlist.includes(episodeId);
    const pos = station.playlist.indexOf(episodeId);
    if (inList) {
      plan.playlistInfo = { inList: true, position: pos + 1, before: station.playlist.length, after: station.playlist.length };
    } else if (station.playlist.length >= 500) {
      block('playlist-full', 'This station playlist is full (500 entries max). Remove another episode in Producer or Network before adding this one.', 'schedule');
    } else if (episodeId) {
      plan.stationCopy = { ...clone(station), playlist: [...station.playlist, episodeId] };
      plan.playlistInfo = { inList: false, position: station.playlist.length + 1, before: station.playlist.length, after: station.playlist.length + 1 };
      plan.stationSaveText = `Append “${epTitle}” to the playlist of ${station.number} ${station.name} (position ${station.playlist.length + 1} of ${station.playlist.length + 1}). Playlist member — loops on air when no timed slot wins; not a timed reservation.`;
    }
  }

  if (action === 'take') {
    if (!station.enabled) {
      block('take-disabled', 'Play next needs an enabled station: RizzTV rejects station.take on a disabled station. Enable the station in Producer or Network first.', 'readiness');
    } else if (episodeId) {
      plan.take = true;
      plan.takeText = `Play “${epTitle}” next on ${station.number} ${station.name}: move it to playlist position 1 and restart the station clock at publish time${station.programming ? '; take priority lasts until the episode ends (takeUntil)' : ''}. This interrupts whatever is airing now.`;
      if (!state.takeAck) block('take-unconfirmed', 'Tick the confirmation in Step 5 to interrupt the current broadcast and play this episode next.', 'schedule');
    }
  }

  if (action === 'override') {
    const zone = effectiveZone(station);
    const ov = state.override;
    const minutes = toInt(ov.minutes);
    const minutesOk = Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440;
    const parsed = zonedWallToEpoch(zone, ov.date, ov.time);
    const details = { zone, minutesOk, parsed, overlaps: [], target: null, targetMissing: false, removed: [], needsAck: false, slotWarnings: [], startMs: parsed.ok ? parsed.epoch : null, newRow: null };
    plan.schedule = details;
    if (!minutesOk) block('ov-minutes', 'Override duration must be a whole number of minutes from 1 to 1440.', 'schedule');
    if (!parsed.ok) block('ov-time', parsed.error, 'schedule');
    if (minutesOk && parsed.ok && episodeId) {
      const newRow = { start: parsed.epoch, minutes, episodeId };
      details.newRow = newRow;
      const overrides = station.programming?.overrides ?? [];
      const slots = station.programming?.slots ?? [];
      let exclude = -1;
      if (state.replaceRef?.kind === 'override') {
        const ref = state.replaceRef;
        const current = overrides[ref.index];
        if (!current || stableStringify(current) !== stableStringify(ref.row)) details.targetMissing = true;
        else exclude = ref.index;
      }
      if (details.targetMissing) block('replace-missing', 'The existing override chosen for replacement is no longer on this station. Cancel the replacement selection and try again.', 'schedule');
      const overlaps = overrides.map((row, i) => ({ row, i })).filter(x => x.i !== exclude && rowOverlapsOverride(x.row, newRow));
      const target = exclude >= 0 ? { row: overrides[exclude], i: exclude } : null;
      details.overlaps = overlaps;
      details.target = target;
      const removed = [...(target ? [target] : []), ...overlaps];
      details.removed = removed;
      details.needsAck = removed.length > 0;
      // Weekly slot advisories (overrides are allowed to overlap slots; priority decides).
      const week = overrideWeekWindow(newRow.start, newRow.minutes, zone);
      for (const slot of slots) {
        if (weeklyOverlap(week.startMin, week.len, rowStartMin(slot), slot.minutes)) details.slotWarnings.push(slot);
      }
      for (const slot of details.slotWarnings) {
        const label = `${WEEKDAYS[slot.day] || 'Day'} ${slot.start} (${slot.minutes} min, “${networkTitle(network, slot.episodeId, effectiveEpisode)}”)`;
        if (slot.locked) warn(`Locked weekly slot ${label} overlaps this time. Locked weekly slots outrank one-time overrides, so “${epTitle}” will not air while that locked slot runs.`, 'ov-locked-slot');
        else warn(`Weekly slot ${label} overlaps this time. One-time overrides outrank ordinary weekly slots, so the override wins during its window.`, 'ov-slot');
      }
      if (details.needsAck && !ov.replaceAck) {
        const what = removed.map(x => describeOverride(x.row, zone, network, effectiveEpisode)).join('; ');
        block('ov-ack', `${target && overlaps.length ? 'Confirm replacing the selected existing scheduled item and the overlapping override(s)' : target ? 'Confirm replacing the existing scheduled item' : `Confirm replacing ${overlaps.length} overlapping override(s)`}: ${what}. Tick the confirmation in Step 5.`, 'schedule');
      }
      if (!details.targetMissing) {
        const remaining = overrides.filter((_, i) => !removed.some(r => r.i === i));
        const nextOverrides = [...remaining, newRow].sort((a, b) => a.start - b.start);
        const programming = { ...(station.programming ? clone(station.programming) : { timeZone: zone }), timeZone: station.programming?.timeZone ?? zone, slots: clone(slots), overrides: nextOverrides };
        if (nextOverrides.length > 200) block('ov-cap', 'This station already has 200 one-time overrides (the maximum). Remove one in Programming before adding another.', 'schedule');
        try { normalizeProgramming(programming); } catch (error) { block('ov-invalid', `Programming check failed: ${error.message}`, 'schedule'); }
        details.programming = programming;
        plan.stationCopy = { ...clone(station), programming };
        const localText = `${fmtAirZ(newRow.start, zone)} (epoch ${newRow.start} ms, ${fmtUtc(newRow.start)}) for ${minutes} min`;
        plan.stationSaveText = removed.length
          ? `Schedule “${epTitle}” as a one-time override on ${fmtAirZ(newRow.start, zone)} for ${minutes} min; replaces ${removed.length} existing override(s): ${removed.map(x => describeOverride(x.row, zone, network, effectiveEpisode)).join('; ')}.`
          : `Schedule “${epTitle}” as a one-time override at ${localText}. Preserves ${slots.length} weekly slot(s) and ${overrides.length} other override(s).`;
        plan.removed = removed.map(x => clone(x.row));
        plan.addedRow = newRow;
      }
    }
  }

  if (action === 'recurring') {
    const zone = effectiveZone(station);
    const rc = state.recurring;
    const day = Number(rc.day);
    const start = String(rc.start || '').slice(0, 5);
    const minutes = toInt(rc.minutes);
    const locked = !!rc.locked;
    const dayOk = Number.isInteger(day) && day >= 0 && day <= 6;
    const startOk = /^([01]\d|2[0-3]):[0-5]\d$/.test(start);
    const minOk = Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440;
    const details = { zone, day, start, minutes, locked, conflicts: [], lockedConflicts: [], removable: [], removed: [], target: null, targetMissing: false, needsAck: false, needsLockedAck: false, newRow: null };
    plan.schedule = details;
    if (!dayOk) block('rc-day', 'Choose a day of the week (Sunday–Saturday).', 'schedule');
    if (!startOk) block('rc-start', 'Enter a start time as HH:MM (24-hour, station time zone).', 'schedule');
    if (!minOk) block('rc-minutes', 'Weekly slot duration must be a whole number of minutes from 1 to 1440.', 'schedule');
    if (dayOk && startOk && minOk && episodeId) {
      const newRow = { day, start, minutes, episodeId, locked };
      details.newRow = newRow;
      const slots = station.programming?.slots ?? [];
      let exclude = -1;
      if (state.replaceRef?.kind === 'slot') {
        const ref = state.replaceRef;
        const current = slots[ref.index];
        if (!current || stableStringify(current) !== stableStringify(ref.row)) details.targetMissing = true;
        else exclude = ref.index;
      }
      if (details.targetMissing) block('replace-missing', 'The existing weekly slot chosen for replacement is no longer on this station. Cancel the replacement selection and try again.', 'schedule');
      const conflicts = slots.map((row, i) => ({ row, i })).filter(x => x.i !== exclude && weeklyOverlap(day * 1440 + hmsToMin(start), minutes, rowStartMin(x.row), x.row.minutes));
      const lockedConflicts = conflicts.filter(x => x.row.locked);
      const removable = conflicts.filter(x => !x.row.locked);
      const target = exclude >= 0 ? { row: slots[exclude], i: exclude } : null;
      details.conflicts = conflicts;
      details.lockedConflicts = lockedConflicts;
      details.removable = removable;
      details.target = target;
      const removed = [...(target ? [target] : []), ...removable];
      details.removed = removed;
      details.needsAck = removed.length > 0;
      details.needsLockedAck = removed.some(x => !!x.row.locked);
      for (const x of lockedConflicts) {
        block('rc-locked-conflict', `Locked weekly slot ${describeSlot(x.row, zone, network, effectiveEpisode)} overlaps this time. Locked slots are never overwritten automatically: choose another time, or press Replace… on that exact slot under “Existing schedule” and confirm the replacement.`, 'schedule');
      }
      if (details.needsAck && !rc.replaceAck) {
        block('rc-ack', `Confirm replacing ${removed.length === 1 ? 'the existing weekly slot' : `${removed.length} existing weekly slots`}: ${removed.map(x => describeSlot(x.row, zone, network, effectiveEpisode)).join('; ')}. Tick the replacement confirmation in Step 5.`, 'schedule');
      }
      if (details.needsLockedAck && !rc.lockedAck) {
        block('rc-locked-ack', 'A locked weekly slot would be replaced. Tick the locked-slot confirmation in Step 5 to proceed.', 'schedule');
      }
      if (!details.targetMissing && !lockedConflicts.length) {
        const remaining = slots.filter((_, i) => !removed.some(r => r.i === i));
        const nextSlots = [...remaining, newRow];
        const programming = { ...(station.programming ? clone(station.programming) : { timeZone: zone }), timeZone: station.programming?.timeZone ?? zone, slots: nextSlots, overrides: clone(station.programming?.overrides ?? []) };
        if (nextSlots.length > 200) block('rc-cap', 'This station already has 200 weekly slots (the maximum). Remove one in Programming before adding another.', 'schedule');
        try { normalizeProgramming(programming); } catch (error) { block('rc-invalid', `Programming check failed: ${error.message}`, 'schedule'); }
        details.programming = programming;
        plan.stationCopy = { ...clone(station), programming };
        plan.stationSaveText = removed.length
          ? `Schedule “${epTitle}” every ${WEEKDAYS[day]} at ${start} ${safeZone(zone)} for ${minutes} min; replaces ${removed.length} existing weekly slot(s): ${removed.map(x => describeSlot(x.row, zone, network, effectiveEpisode)).join('; ')}.`
          : `Schedule “${epTitle}” every ${WEEKDAYS[day]} at ${start} ${safeZone(zone)} for ${minutes} min${locked ? ' (locked: protected from one-time overrides)' : ''}. Preserves ${remaining.length} other weekly slot(s) and ${(programming.overrides || []).length} override(s).`;
        plan.removed = removed.map(x => clone(x.row));
        plan.addedRow = newRow;
      }
    }
  }

  // ---- assemble atomic batch: episode.save first, then station.save / station.take
  if (episodeOp) {
    plan.operations.push(episodeOp);
    plan.opLines.push({ kind: 'episode.save', text: plan.episodeText });
  }
  if (plan.stationCopy) {
    plan.operations.push({ type: 'station.save', station: plan.stationCopy });
    plan.opLines.push({ kind: 'station.save', text: plan.stationSaveText || `Save station ${station.number} ${station.name}.` });
  }
  if (plan.take) {
    plan.operations.push({ type: 'station.take', stationId: station.id, episodeId });
    plan.opLines.push({ kind: 'station.take', text: plan.takeText });
  }
  if (plan.pinCut) plan.opLines.push({ kind: 'cut.publish', text: 'Publish this draft to rotation and unpinned broadcasts. Existing pinned broadcasts keep their own version.' });
  if (!plan.blockers.length && !plan.operations.length) {
    block('nothing', state.result?.ok ? 'Done. This episode is already on the station, so there is nothing left to publish.' : station.playlist.includes(episodeId) && action === 'playlist'
      ? 'Nothing to save: the episode is already a playlist member of this station and no title change or new episode save is pending. Choose another action, or edit the title in Step 3.'
      : 'Nothing to save yet: complete Steps 1–5.', 'confirm');
  }

  // ---- preview network + next airings from the shared scheduler
  if (episodeId && station) {
    let previewStation = plan.stationCopy || station;
    if (plan.take && effectiveEpisode) {
      const takeAt = now;
      previewStation = {
        ...previewStation,
        playlist: [episodeId, ...previewStation.playlist.filter(id => id !== episodeId)],
        start: takeAt,
        ...(previewStation.programming ? { takeUntil: takeAt + durationMsOf(effectiveEpisode) } : {}),
      };
    }
    const episodes = (state.playout || network).episodes.map(e => (e.id === episodeId && effectiveEpisode ? effectiveEpisode : e));
    if (effectiveEpisode && !episodes.some(e => e.id === episodeId)) episodes.push(effectiveEpisode);
    plan.previewNetwork = { ...network, episodes, stations: (network.stations || []).map(s => (s.id === station.id ? previewStation : s)) };
    plan.previewStation = previewStation;
    plan.previewAirings = effectiveEpisode ? nextAiringList(plan.previewNetwork, previewStation, episodeId, now, 5) : { offAir: 'No episode available.', airings: [], upNext: [] };
  }

  plan.ok = plan.blockers.length === 0 && plan.operations.length > 0 && !!effectiveEpisode;
  return plan;
}

// ---------------------------------------------------------------------------
// Readback verification after POST /api/tv
// ---------------------------------------------------------------------------
function verifyReadback(before, submitted, fresh, plan, posted) {
  const checks = [], failures = [], warnings = [];
  const pass = text => checks.push({ ok: true, text });
  const fail = text => { failures.push(text); checks.push({ ok: false, text }); };
  const warn = text => warnings.push(text);
  const stationBefore = before.stations.find(s => s.id === plan.station.id);
  const stationAfter = fresh.stations.find(s => s.id === plan.station.id);
  const episodeId = plan.episodeId;
  const liveBefore = before.episodes.find(e => e.id === episodeId) || null;
  const liveAfter = fresh.episodes.find(e => e.id === episodeId) || null;
  const effective = plan.previewNetwork?.episodes?.find(e => e.id === episodeId) || liveAfter;
  const zone = stationAfter?.programming?.timeZone || plan.schedule?.zone || state.zone;

  if (!stationAfter) { fail(`Station “${plan.station.id}” is missing from the network after saving.`); return { checks, failures, warnings }; }
  if (fresh.revision === submitted.revision + 1) pass(`Network revision advanced from ${submitted.revision} to ${fresh.revision} (one atomic transaction).`);
  else if (fresh.revision > submitted.revision) warn(`Network revision is ${fresh.revision} (submitted against ${submitted.revision}); other changes landed around yours. Checks below use the current head.`);
  else fail(`Network revision is ${fresh.revision}; expected ${submitted.revision + 1}.`);
  if (posted && Number.isFinite(posted.revision) && posted.revision !== fresh.revision) warn(`Another change was saved after yours (your save returned revision ${posted.revision}, current head ${fresh.revision}).`);

  // episode existence + rename preservation
  if (!liveAfter) {
    if (episodeId) fail(`Episode “${episodeId}” is not on the network after saving.`);
  } else if (plan.episodeOp?.mode === 'create') {
    if (liveAfter.title === plan.title.value) pass(`Episode “${episodeId}” is now on RizzTV with title “${liveAfter.title}”.`);
    else fail(`Episode “${episodeId}” was saved but its title is “${liveAfter.title}” instead of “${plan.title.value}”.`);
  } else if (plan.episodeOp?.mode === 'rename') {
    if (liveAfter.title === plan.title.value) pass(`Episode title is now “${liveAfter.title}”.`);
    else fail(`Episode title is “${liveAfter.title}” instead of “${plan.title.value}”.`);
    const a = { ...liveBefore }, b = { ...liveAfter };
    delete a.title; delete b.title;
    if (liveBefore && stableStringify(a) === stableStringify(b)) pass('All other episode fields were preserved by episode.save.');
    else {
      const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => stableStringify(a[k]) !== stableStringify(b[k]));
      fail(`Readback shows other episode fields changed on save (${keys.join(', ') || 'unknown'}). Review the episode in Producer.`);
    }
  }

  const action = plan.action;
  const baseFields = ['name', 'number', 'logo', 'accent', 'enabled', 'start'];
  const preserved = (fields, label) => {
    const changed = fields.filter(k => stableStringify(stationBefore?.[k]) !== stableStringify(stationAfter?.[k]));
    if (changed.length) fail(`${label} changed unexpectedly (${changed.join(', ')}).`);
    else pass(label + ' preserved.');
  };

  if (action === 'playlist') {
    const inList = stationAfter.playlist.includes(episodeId);
    const pos = stationAfter.playlist.indexOf(episodeId);
    const count = stationAfter.playlist.filter(id => id === episodeId).length;
    if (inList) pass(`“${effective?.title || episodeId}” is a playlist member of ${stationAfter.number} ${stationAfter.name} at position ${pos + 1} of ${stationAfter.playlist.length}.`);
    else fail(`“${episodeId}” is not in the playlist of ${stationAfter.number} ${stationAfter.name}.`);
    if (count === 1) pass('Playlist contains exactly one entry for this episode (no duplicate).');
    else fail(`Playlist contains ${count} entries for this episode.`);
    const wasIn = stationBefore.playlist.includes(episodeId);
    if (!wasIn) {
      if (stationBefore && stationAfter.playlist.length === stationBefore.playlist.length + 1 && stableStringify(stationAfter.playlist.slice(0, stationBefore.playlist.length)) === stableStringify(stationBefore.playlist) && stationAfter.playlist[stationAfter.playlist.length - 1] === episodeId) {
        pass('Existing playlist entries were preserved in order and the episode was appended at the end.');
      } else fail('Playlist readback does not match “existing entries preserved + episode appended”.');
    } else pass('Episode was already a playlist member; existing playlist order was preserved.');
    preserved(baseFields, 'Station identity, enabled flag and clock');
  } else if (action === 'override') {
    const expected = plan.schedule?.programming;
    if (!expected) { fail('No override plan was available to verify.'); }
    else {
      const beforeOv = stationBefore?.programming?.overrides ?? [];
      const afterOv = stationAfter.programming?.overrides ?? [];
      if (rowsEqual(expected.overrides, afterOv)) pass(`One-time overrides match the plan (${beforeOv.length} → ${afterOv.length}): the new override is present and replaced entries are gone.`);
      else fail('Saved overrides do not match the planned programming.');
      const added = afterOv.find(r => r.episodeId === episodeId && r.start === plan.addedRow?.start && r.minutes === plan.addedRow?.minutes);
      if (added) pass(`Override verified: starts ${fmtAirZ(added.start, zone)} (epoch ${added.start} ms) for ${added.minutes} min.`);
      else fail('The new one-time override was not found with the planned start and duration.');
      if (rowsEqual(expected.slots, stationAfter.programming?.slots ?? []) && expected.timeZone === stationAfter.programming?.timeZone) pass('Existing weekly slots and the station time zone were preserved.');
      else fail('Weekly slots or the time zone changed unexpectedly.');
      if (plan.removed.length) pass(`Replaced ${plan.removed.length} existing scheduled override(s); all other entries preserved.`);
      preserved(baseFields, 'Station identity, enabled flag, clock and playlist');
    }
  } else if (action === 'recurring') {
    const expected = plan.schedule?.programming;
    if (!expected) { fail('No weekly slot plan was available to verify.'); }
    else {
      const beforeSlots = stationBefore?.programming?.slots ?? [];
      const afterSlots = stationAfter.programming?.slots ?? [];
      if (rowsEqual(expected.slots, afterSlots)) pass(`Weekly slots match the plan (${beforeSlots.length} → ${afterSlots.length}): the new slot is present and replaced entries are gone.`);
      else fail('Saved weekly slots do not match the planned programming.');
      const added = afterSlots.find(r => r.episodeId === episodeId && r.day === plan.addedRow?.day && r.start === plan.addedRow?.start && r.minutes === plan.addedRow?.minutes && r.locked === plan.addedRow?.locked);
      if (added) pass(`Weekly slot verified: every ${WEEKDAYS[added.day]} at ${added.start} ${zone} for ${added.minutes} min${added.locked ? ' (locked)' : ''}.`);
      else fail('The new weekly slot was not found with the planned day, start, duration and lock state.');
      if (rowsEqual(expected.overrides, stationAfter.programming?.overrides ?? []) && expected.timeZone === stationAfter.programming?.timeZone) pass('Existing one-time overrides and the station time zone were preserved.');
      else fail('One-time overrides or the time zone changed unexpectedly.');
      if (plan.removed.length) pass(`Replaced ${plan.removed.length} existing weekly slot(s); all other entries preserved.`);
      preserved(baseFields, 'Station identity, enabled flag, clock and playlist');
    }
  } else if (action === 'take') {
    if (stationAfter.playlist[0] === episodeId) pass(`“${effective?.title || episodeId}” is now first in the playlist of ${stationAfter.number} ${stationAfter.name} (next to play).`);
    else fail(`“${episodeId}” is not first in the playlist after station.take.`);
    if (stationAfter.start !== stationBefore?.start || stationAfter.playlist[0] === episodeId) pass(`Station clock restarted: start is now ${fmtAirZ(stationAfter.start, zone)} (epoch ${stationAfter.start} ms).`);
    else fail('Station clock start did not change after station.take.');
    if (stationAfter.programming) {
      const expectedUntil = stationAfter.start + durationMsOf(effective);
      if (stationAfter.takeUntil === expectedUntil) pass(`Take priority lasts until the episode ends: takeUntil is ${fmtAirZ(stationAfter.takeUntil, zone)}.`);
      else fail(`takeUntil is ${stationAfter.takeUntil ?? 'unset'}; expected ${expectedUntil} (episode end).`);
    } else pass('Station has no programming, so the playlist loop restarts with this episode first.');
    const others = stationBefore?.playlist?.filter(id => id !== episodeId) || [];
    const afterOthers = stationAfter.playlist.filter(id => id !== episodeId);
    if (rowsEqual(others, afterOthers)) pass('Other playlist entries were preserved in order.');
    else fail('Other playlist entries changed unexpectedly.');
    preserved(['name', 'number', 'logo', 'accent', 'enabled'], 'Station identity, enabled flag and programming');
  }

  if (!stationAfter.enabled) pass('Station is disabled: nothing airs until it is enabled.');
  return { checks, failures, warnings };
}

// ---------------------------------------------------------------------------
// Network refresh helpers (409 conflicts, manual reload, station creation, success)
// ---------------------------------------------------------------------------
function clearAcks() {
  state.override.replaceAck = false;
  state.recurring.replaceAck = false;
  state.recurring.lockedAck = false;
}
function applyNetworkRefresh(fresh, { adoptLiveTitle = false, project = undefined } = {}) {
  if (project !== undefined) state.project = project;
  const oldBaseline = (state.titleBaseline || '').trim();
  const oldDraft = (state.titleDraft || '').trim();
  const draftClean = adoptLiveTitle || oldDraft === oldBaseline;
  state.network = fresh;
  if (state.stationId && !fresh.stations.some(s => s.id === state.stationId)) {
    state.prevStationId = state.stationId;
    state.stationId = pickDefaultStation(fresh, state.episodeId, '');
    state.replaceRef = null;
    const st = fresh.stations.find(s => s.id === state.stationId);
    if (!st?.programming?.timeZone) state.zone = browserZone;
  }
  if (state.replaceRef) {
    const st = fresh.stations.find(s => s.id === state.stationId);
    const list = state.replaceRef.kind === 'override' ? st?.programming?.overrides : st?.programming?.slots;
    const cur = Array.isArray(list) ? list[state.replaceRef.index] : null;
    if (!cur || stableStringify(cur) !== stableStringify(state.replaceRef.row)) {
      state.replaceRef = null;
      state.notice = 'The scheduled item chosen for replacement changed on the network; the replacement selection was cleared.';
    }
  }
  const newLive = state.episodeId ? (fresh.episodes || []).find(e => e.id === state.episodeId) || null : null;
  const projectEpisode = state.project?.episode && state.project.episode.id === state.episodeId ? state.project.episode : null;
  const newTitle = newLive ? newLive.title : (projectEpisode?.title || '');
  state.titleBaseline = newTitle;
  if (draftClean) {
    state.titleDraft = newTitle;
    const input = $('metaTitle');
    if (input) input.value = newTitle;
  }
  clearAcks();
  state.takeAck = false;
}

async function reloadNetworkAndProject() {
  const fresh = await fetchJson('/api/tv');
  let freshProject;
  if (state.project?.id) {
    try { freshProject = await fetchJson(`/api/creative/projects/${enc(state.project.id)}`); } catch { freshProject = undefined; }
  }
  applyNetworkRefresh(fresh, { project: freshProject });
  return fresh;
}

async function handleConflict(error, submittedRevision) {
  let fresh = null, reloadError = '';
  try { fresh = await reloadNetworkAndProject(); } catch (e) { reloadError = e.message; }
  state.conflict = {
    message: error?.data?.error || error?.message || 'Network changed.',
    submittedRevision,
    headRevision: fresh?.revision ?? null,
    reloadError,
  };
  state.inFlight = false;
  state.busyLabel = '';
  state.error = '';
  shellSaveState('error', 'Conflict — review and retry');
  refresh();
  focusEl('conflictBox');
}

async function reloadAll() {
  if (state.inFlight || state.newStation.inFlight) return;
  state.inFlight = true; state.busyLabel = 'Reloading authoritative network…'; state.error = '';
  refresh();
  try {
    const fresh = await reloadNetworkAndProject();
    state.result = null;
    state.conflict = null;
    state.notice = '';
    state.banner = { text: `Reloaded authoritative network state at revision ${fresh.revision}.`, tone: 'info' };
    shellSaveState('saved', `Reloaded · revision ${fresh.revision}`);
  } catch (error) {
    state.error = `Reload failed: ${error.message}`;
    state.banner = { text: state.error, tone: 'danger' };
  } finally {
    state.inFlight = false; state.busyLabel = '';
    refresh();
  }
}

// ---------------------------------------------------------------------------
// Actions: station change, replace selection, series prefix, station creation, publish
// ---------------------------------------------------------------------------
function currentStation() {
  return state.network?.stations?.find(s => s.id === state.stationId) || null;
}
function onStationChange(id) {
  if (state.inFlight) return;
  const net = state.network;
  if (!net?.stations?.some(s => s.id === id)) return;
  const prev = net.stations.find(s => s.id === state.prevStationId);
  const next = net.stations.find(s => s.id === id);
  state.stationId = id;
  if (prev?.programming?.timeZone && !next?.programming?.timeZone) state.zone = browserZone;
  state.prevStationId = id;
  state.replaceRef = null;
  clearAcks();
  state.takeAck = false;
  state.notice = '';
  state.banner = null;
  syncShellContext();
  refresh();
}
function syncOverrideInputs() {
  const date = $('ovDate'), time = $('ovTime'), minutes = $('ovMinutes');
  if (!date) return;
  date.value = state.override.date;
  time.value = state.override.time;
  minutes.value = state.override.minutes;
}
function syncRecurringInputs() {
  const day = $('rcDay'), start = $('rcStart'), minutes = $('rcMinutes'), locked = $('rcLocked');
  if (!day) return;
  day.value = String(state.recurring.day);
  start.value = state.recurring.start;
  minutes.value = state.recurring.minutes;
  locked.checked = !!state.recurring.locked;
}
function startReplace(kind, index) {
  if (state.inFlight) return;
  const station = currentStation();
  if (!station?.programming) return;
  const zone = effectiveZone(station);
  const list = kind === 'override' ? station.programming.overrides : station.programming.slots;
  const row = list?.[index];
  if (!row) return;
  state.replaceRef = { kind, index, row: clone(row), stationId: station.id };
  clearAcks();
  if (kind === 'override') {
    const inputs = inputsFromEpoch(row.start, zone);
    state.action = 'override';
    state.override.date = inputs.date;
    state.override.time = inputs.time;
    state.override.minutes = String(row.minutes);
    syncOverrideInputs();
  } else {
    state.action = 'recurring';
    state.recurring.day = row.day;
    state.recurring.start = row.start;
    state.recurring.minutes = String(row.minutes);
    state.recurring.locked = !!row.locked;
    syncRecurringInputs();
  }
  state.result = null;
  state.conflict = null;
  state.error = '';
  refresh();
  const notice = $('replaceNotice');
  if (notice) {
    try { notice.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); } catch { /* ignore */ }
    focusEl('replaceNotice');
  }
}
function clearReplace() {
  state.replaceRef = null;
  clearAcks();
  refresh();
  focusEl('step-schedule');
}
function applySeriesPrefix() {
  const label = state.seriesLabel.trim().replace(/[\s:—–-]+$/u, '');
  if (!label) return;
  const d = derive();
  const draft = state.titleDraft.trim() || d.baseEpisode?.title || '';
  if (!draft) return;
  let next = draft;
  if (!draft.toLowerCase().startsWith(label.toLowerCase())) next = `${label} — ${draft}`;
  next = next.slice(0, 120);
  state.titleDraft = next;
  const input = $('metaTitle');
  if (input) input.value = next;
  refresh();
  focusEl('metaTitle');
}

// ---- inline station creation
function slugify(name) {
  const base = String(name || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return base || 'station';
}
function uniqueStationId(base, stations) {
  let id = base, i = 2;
  while ((stations || []).some(s => s.id === id) || id.length > 96) {
    const suffix = `-${i++}`;
    id = `${base.slice(0, 96 - suffix.length)}${suffix}`;
  }
  return id;
}
function toLocalInput(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}
function newStationEffectiveId() {
  const ns = state.newStation, stations = state.network?.stations || [];
  const typed = ns.id.trim();
  if (typed) return typed;
  if (!ns.name.trim()) return '';
  return uniqueStationId(slugify(ns.name), stations);
}
function validateNewStation() {
  const ns = state.newStation;
  const stations = state.network?.stations || [];
  const errors = {};
  const name = ns.name.trim(), number = ns.number.trim(), logo = ns.logo.trim();
  const accent = ns.accent.trim().toLowerCase();
  const typedId = ns.id.trim();
  const id = newStationEffectiveId();
  if (!name) errors.name = 'Station name is required.';
  else if (name.length > 64) errors.name = 'Station name must be 64 characters or fewer.';
  if (!number) errors.number = 'Channel number is required.';
  else if (number.length > 12) errors.number = 'Channel number must be 12 characters or fewer.';
  else if (stations.some(s => s.number === number)) errors.number = `Channel number “${number}” is already used by ${stations.find(s => s.number === number).name}.`;
  if (!logo) errors.logo = 'Logo bug is required (for example initials).';
  else if (logo.length > 16) errors.logo = 'Logo bug must be 16 characters or fewer.';
  if (!/^#[0-9a-f]{6}$/i.test(accent)) errors.accent = 'Accent must be a six-digit hex color such as #f5b942.';
  if (typedId) {
    if (!/^[a-zA-Z0-9_-]{1,96}$/.test(typedId)) errors.id = 'Station ID may use letters, digits, “_” and “-” (up to 96 characters).';
    else if (stations.some(s => s.id === typedId)) errors.id = `Station ID “${typedId}” already exists. Leave blank to auto-generate one.`;
  } else if (!id) errors.id = 'Enter a station name or a station ID.';
  let start = NaN;
  if (!ns.startLocal) errors.start = 'Station clock anchor (start) is required.';
  else { start = new Date(ns.startLocal).getTime(); if (!Number.isSafeInteger(start) || start < 0) errors.start = 'Enter a valid clock anchor date and time.'; }
  const includeEpisode = !!ns.includeEpisode && !!state.network?.episodes?.some(e => e.id === state.episodeId);
  const playlist = includeEpisode && state.episodeId ? [state.episodeId] : [];
  const station = Object.keys(errors).length ? null : { id, name, number, logo, accent, enabled: !!ns.enabled, start, playlist };
  return { ok: !Object.keys(errors).length, errors, station };
}
function showNewStationErrors(errors) {
  const map = { name: 'nsNameErr', number: 'nsNumberErr', logo: 'nsLogoErr', accent: 'nsAccentErr', start: 'nsStartErr', id: 'nsIdErr' };
  const fields = { name: 'nsName', number: 'nsNumber', logo: 'nsLogo', accent: 'nsAccentText', start: 'nsStart', id: 'nsId' };
  for (const [key, errId] of Object.entries(map)) {
    const errEl = $(errId), field = $(fields[key]);
    if (errEl) errEl.textContent = errors[key] || '';
    if (field) field.setAttribute('aria-invalid', errors[key] ? 'true' : 'false');
  }
  const invalid = Object.keys(errors).map(k => fields[k]).map(id => $(id)).find(Boolean);
  if (invalid) { try { invalid.focus(); } catch { /* ignore */ } }
}
async function createStation(event) {
  if (event) event.preventDefault();
  if (state.newStation.inFlight || state.inFlight) return;
  const check = validateNewStation();
  state.newStation.showErrors = true;
  state.newStation.errors = check.errors;
  showNewStationErrors(check.errors);
  if (!check.ok) {
    state.newStation.error = `Fix ${Object.keys(check.errors).length} field(s) before creating the station.`;
    state.newStation.notice = '';
    refresh();
    return;
  }
  state.newStation.inFlight = true;
  state.newStation.error = '';
  state.newStation.notice = '';
  state.banner = null;
  refresh();
  const station = check.station;
  const submittedRevision = state.network.revision;
  try {
    await fetchJson('/api/tv', { method: 'POST', body: JSON.stringify({ revision: submittedRevision, operations: [{ type: 'station.save', station }] }) });
    const fresh = await fetchJson('/api/tv');
    const saved = fresh.stations.find(s => s.id === station.id);
    const keys = ['id', 'name', 'number', 'logo', 'accent', 'enabled', 'start', 'playlist'];
    const mismatched = saved ? keys.filter(k => stableStringify(saved[k]) !== stableStringify(station[k])) : ['missing'];
    applyNetworkRefresh(fresh, { project: state.project });
    if (!saved || mismatched.length) {
      state.newStation.error = `The network accepted the save, but readback does not match the submitted station (${mismatched.join(', ')}). Reload and check Network → Stations before publishing.`;
      state.newStation.inFlight = false;
      refresh();
      return;
    }
    state.stationId = saved.id;
    state.prevStationId = saved.id;
    state.replaceRef = null;
    state.zone = browserZone;
    state.result = null;
    state.conflict = null;
    state.banner = {
      text: `Station “${saved.name}” (#${saved.number}, id ${saved.id}) created via station.save and verified by readback at network revision ${fresh.revision}. Selected as destination.`,
      tone: 'success',
    };
    state.newStation = { id: '', name: '', number: '', logo: '', accent: '#f5b942', enabled: true, startLocal: toLocalInput(Date.now()), includeEpisode: false, errors: {}, error: '', notice: '', showErrors: false, inFlight: false };
    resetNewStationInputs();
    const details = $('createStationDetails');
    if (details) details.open = false;
    showNewStationErrors({});
    syncShellContext();
    refresh();
    focusEl('banner');
  } catch (error) {
    state.newStation.inFlight = false;
    if (error.status === 409) {
      try {
        const fresh = await reloadNetworkAndProject();
        state.newStation.error = `The network changed while creating the station (409). The network was reloaded to revision ${fresh.revision}; your station entries are kept — review and press Create station again.`;
      } catch (reloadError) {
        state.newStation.error = `Conflict (409) and the reload failed: ${reloadError.message}. Your station entries are kept.`;
      }
    } else {
      state.newStation.error = `Create station failed: ${error.message}`;
    }
    state.newStation.showErrors = true;
    refresh();
  }
}
function resetNewStationInputs() {
  const map = { nsName: 'name', nsNumber: 'number', nsLogo: 'logo', nsAccent: 'accent', nsAccentText: 'accent', nsStart: 'startLocal', nsId: 'id' };
  for (const [elId, key] of Object.entries(map)) { const el = $(elId); if (el) el.value = state.newStation[key]; }
  if ($('nsEnabled')) $('nsEnabled').checked = state.newStation.enabled;
  if ($('nsInclude')) $('nsInclude').checked = state.newStation.includeEpisode;
}

// ---- validate + publish
function publishRequest(plan) {
  return { revision: state.network.revision, operations: plan.operations,
    ...(plan.pinCut && plan.addedRow ? { pinSlot: { stationId:plan.station.id, day:plan.addedRow.day, start:plan.addedRow.start } } : {}),
    ...(plan.pinCut ? { publishEpisodeId: plan.episodeId } : {}) };
}

async function validateOnly() {
  if (state.inFlight || state.newStation.inFlight) return;
  const plan = computePlan(derive());
  if (!plan.ok) { refresh(); return; }
  const submitted = { ...publishRequest(plan), preview: true };
  state.inFlight = true; state.busyLabel = 'Validating plan with the server (nothing is saved)…'; state.error = ''; state.conflict = null;
  refresh();
  try {
    const result = await fetchJson('/api/tv', { method: 'POST', body: JSON.stringify(submitted) });
    state.banner = { text: `Server validated the plan without saving anything (preview: true): ${plan.operations.length} operation(s) would commit network revision ${submitted.revision} → ${result?.revision ?? submitted.revision + 1}.`, tone: 'success' };
    shellSaveState('saved', `Plan validated · revision ${submitted.revision}`);
  } catch (error) {
    state.inFlight = false; state.busyLabel = '';
    if (error.status === 409) { await handleConflict(error, submitted.revision); return; }
    state.error = `Server rejected the plan (nothing was saved): ${error.message}`;
    shellSaveState('error', 'Validation failed');
    refresh();
    focusEl('confirmStatus');
    return;
  }
  state.inFlight = false; state.busyLabel = '';
  refresh();
}

async function publish() {
  if (state.inFlight || state.newStation.inFlight) return;
  const d = derive();
  const plan = computePlan(d);
  if (!plan.ok) { refresh(); return; }
  const submitted = publishRequest(plan);
  const before = clone(state.network);
  const submittedRevision = state.network.revision;
  state.inFlight = true; state.busyLabel = 'Publishing to RizzTV…'; state.error = ''; state.result = null; state.conflict = null; state.banner = null; state.notice = '';
  shellSaveState('saving', 'Publishing to RizzTV…');
  refresh();
  let posted = null;
  try {
    posted = await fetchJson('/api/tv', { method: 'POST', body: JSON.stringify(submitted) });
  } catch (error) {
    state.inFlight = false; state.busyLabel = '';
    if (error.status === 409) { await handleConflict(error, submittedRevision); return; }
    state.error = `Publish failed (nothing was intentionally saved; the batch is atomic): ${error.message}`;
    shellSaveState('error', 'Publish failed');
    refresh();
    focusEl('confirmStatus');
    return;
  }
  // Re-read the authoritative network before reporting anything.
  let fresh = null, index, playout, readError = '';
  try {
    [fresh, index, playout] = await Promise.all([fetchJson('/api/tv'), fetchJson(cutsUrl(plan.episodeId)), fetchJson('/api/tv?playout=1')]);
  } catch (error) { readError = error.message; }
  if (!fresh) {
    state.inFlight = false; state.busyLabel = '';
    state.error = `The save was accepted by the server, but re-reading /api/tv failed (${readError}). Use “Reload network” to verify what is live before assuming it succeeded.`;
    shellSaveState('error', 'Readback failed');
    refresh();
    focusEl('confirmStatus');
    return;
  }
  let freshProject = state.project;
  if (state.project?.id) {
    try { freshProject = await fetchJson(`/api/creative/projects/${enc(state.project.id)}`); } catch { freshProject = state.project; }
  }
  try {
    // The transaction mints its cut id on the server. Include that exact id in
    // the expected schedule, without changing other rows or the submitted plan.
    let expected = plan;
    if (plan.pinCut && plan.addedRow && index.publishedCutId) {
      const programming = clone(plan.schedule.programming);
      const list = plan.addedRow.day === undefined ? 'overrides' : 'slots';
      const target = programming[list].find(row => row.day === plan.addedRow.day && row.start === plan.addedRow.start && row.episodeId === plan.episodeId);
      if (target) target.cutId = index.publishedCutId;
      expected = { ...plan, schedule: { ...plan.schedule, programming } };
    }
    const verified = verifyReadback(before, submitted, fresh, expected, posted);
    const schedule = playout.stations.find(s => s.id === plan.station?.id)?.programming;
    const slotVerified = !plan.pinCut || !plan.addedRow || (schedule?.[plan.addedRow.day === undefined ? 'overrides' : 'slots']?.some(row =>
      row.day === plan.addedRow.day && row.start === plan.addedRow.start && row.episodeId === plan.episodeId && row.cutId === index.publishedCutId) &&
      playout.scheduledCuts?.[index.publishedCutId]?.id === plan.episodeId);
    const pinVerified = slotVerified && index.revision === fresh.revision && playout.revision === fresh.revision &&
      (plan.pinCut ? !!index.publishedCutId && !index.dirty && fresh.revision === posted.revision : index.publishedCutId === plan.previousCutId);
    const pinText = pinVerified ? (index.publishedCutId ? `Published cut verified: ${index.publishedCutId}` : 'Legacy schedule verified: no pinned cut.') : 'Could not verify the requested publication against the current network. Review episode versions.';
    verified.checks.push({ ok: pinVerified, text: pinText });
    if (!pinVerified) verified.failures.push(pinText);
    const stationAfter = fresh.stations.find(s => s.id === plan.station?.id) || null;
    const epAfter = playout.episodes.find(e => e.id === plan.episodeId) || null;
    const airings = stationAfter && epAfter
      ? nextAiringList(playout, stationAfter, plan.episodeId, Date.now(), 5)
      : { offAir: 'Episode or station is missing after saving.', airings: [], upNext: [] };
    const zone = stationAfter?.programming?.timeZone || plan.schedule?.zone || state.zone;
    const playlistPos = stationAfter ? stationAfter.playlist.indexOf(plan.episodeId) : -1;
    state.result = {
      ok: verified.failures.length === 0,
      cutId: index.publishedCutId,
      checks: verified.checks, failures: verified.failures, warnings: verified.warnings,
      action: plan.action, actionLabel: plan.actionLabel,
      stationId: plan.station?.id || '', stationName: stationAfter?.name || plan.station?.name || '', stationNumber: stationAfter?.number || plan.station?.number || '',
      stationEnabled: !!stationAfter?.enabled,
      episodeId: plan.episodeId, episodeTitle: epAfter?.title || plan.episodeTitle || plan.episodeId,
      revisionBefore: submittedRevision, revisionAfter: fresh.revision, postedRevision: posted?.revision ?? null,
      at: Date.now(), zone,
      airings: airings.airings, offAir: airings.offAir, upNext: airings.upNext, previewAt: Date.now(),
      playlistPosition: playlistPos, playlistLength: stationAfter?.playlist?.length ?? 0,
      takeStart: stationAfter?.start ?? null, takeUntil: stationAfter?.takeUntil ?? null,
      hadProgramming: !!stationAfter?.programming,
      addedRow: plan.addedRow ? clone(plan.addedRow) : null,
      removedCount: plan.removed?.length || 0,
      titleChanged: plan.episodeOp?.mode || null,
    };
    // Adopt authoritative state; keep the form entries (minus confirmations) for a follow-up action.
    state.replaceRef = null;
    applyNetworkRefresh(fresh, { adoptLiveTitle: true, project: freshProject });
    cutNetwork = fresh;
    state.cuts = index;
    state.playout = playout;
    state.cutNotice = '';
    state.duplicateId = '';
    state.inFlight = false; state.busyLabel = '';
    shellSaveState(verified.failures.length ? 'error' : 'saved', verified.failures.length ? 'Saved — readback needs review' : `Published · revision ${fresh.revision}`);
    refresh();
    focusEl('resultHeading');
  } catch (error) {
    // The server accepted the write; never claim success, and never leave the UI stuck in flight.
    state.network = fresh;
    state.inFlight = false; state.busyLabel = '';
    state.error = `The save was accepted (network revision ${fresh.revision}), but post-save readback verification hit an error: ${error.message}. Press “Reload network” and check Network → Programming before assuming what is live.`;
    shellSaveState('error', 'Readback needs review');
    refresh();
    focusEl('confirmStatus');
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
// Shared .rz-status-pill tones: neutral | accent | success | warning | error | info.
const pillTone = tone => (tone === 'danger' ? 'error' : tone === 'ok' ? 'success' : tone || 'neutral');
function pillHtml(text, tone) { return `<span class="rz-status-pill" data-tone="${esc(pillTone(tone))}">${esc(text)}</span>`; }
function setPill(id, text, tone) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.dataset.tone = pillTone(tone);
  const step = id.replace(/^pill-/, '');
  const link = document.querySelector(`.pub-step-link[data-step="${step}"]`);
  if (link) link.dataset.state = tone === 'danger' ? 'blocked' : tone === 'success' ? 'ok' : tone === 'warning' ? 'warn' : tone === 'info' ? 'info' : '';
}
function focusEl(id) {
  const el = $(id);
  if (!el) return;
  try { el.focus({ preventScroll: false }); } catch { try { el.focus(); } catch { /* ignore */ } }
}
function renderBanner() {
  const el = $('banner');
  if (!el) return;
  const msg = state.banner;
  if (!msg || !msg.text) { el.hidden = true; el.textContent = ''; el.removeAttribute('data-tone'); return; }
  el.hidden = false;
  el.dataset.tone = msg.tone || 'info';
  el.textContent = msg.text;
}
function airingsListHtml(air, zone, episodeId, from, emptyText, max = 5) {
  if (!air) return '';
  if (air.offAir) return `<p class="pub-hint">${esc(air.offAir)}</p>`;
  const list = (air.airings && air.airings.length ? air.airings : air.upNext || []).slice(0, max);
  if (!list.length) return `<p class="pub-hint">${esc(emptyText || 'Off air: nothing is scheduled on this station right now.')}</p>`;
  return `<ul class="pub-airings">${list.map(item => {
    const mine = item.episodeId === episodeId;
    const live = from >= item.start && from < item.end;
    const range = `${fmtRange(item.start, item.end, zone)}${live ? ' · on air now' : ''}`;
    return `<li data-mine="${mine ? 'true' : 'false'}"><span class="pub-airing-time">${esc(range)}</span><span class="pub-airing-title">${esc(item.title)}${mine ? ' ★' : ''}</span></li>`;
  }).join('')}</ul>`;
}

function renderHeader() {
  const ret = $('returnLink');
  if (ret) { ret.href = returnHref(); ret.textContent = `← ${returnLabel()}`; }
  const net = $('networkLink');
  if (net) net.href = ctxLink('/network.html', { hash: 'programming' });
  const uni = $('universeLink');
  if (uni) uni.href = ctxLink('/universe.html');
}

// ---- Step 1
function renderVersions(d) {
  const { cuts: index, cutError, cutNotice } = state;
  const busy = state.inFlight || state.newStation.inFlight;
  $('cutNotice').textContent = cutNotice;
  if (state.duplicateId) {
    const link = document.createElement('a');
    link.href = `/produce.html?episodeId=${enc(state.duplicateId)}`;
    link.textContent = 'Open draft in Producer';
    $('cutNotice').append(' ', link);
  }
  $('cutMode').disabled = busy;
  const host = $('cutStatus');
  const history = $('cutHistory');
  history.hidden = !index?.cuts.length;
  if (!index) {
    host.textContent = cutError || (d.liveEpisode ? 'Loading episode versions…' : 'Save an episode to start its publication history.');
    return;
  }
  const active = index.cuts.find(c => c.id === index.publishedCutId);
  const hash = value => `<code title="${esc(value)}">${esc(value.slice(0, 12))}</code>`;
  const draft = state.titleDraft.trim() !== d.liveEpisode.title;
  const action = (type, label, cut, disabled) => `<button type="button" class="rz-btn rz-btn-secondary rz-btn-sm" data-cut-action="${type}" data-cut-id="${esc(cut?.id)}" ${busy || disabled ? 'disabled' : ''}>${label}</button>`;
  host.innerHTML = `<h3>Episode versions</h3>
    <dl class="pub-kv">
      <dt>Saved working copy</dt><dd>${esc(d.liveEpisode.title)} · ${hash(index.workingHash)} ${pillHtml(!active ? 'Unpublished' : index.dirty ? 'Unpublished changes' : 'Matches published cut', index.dirty ? 'warning' : 'success')}</dd>
      <dt>What airs now</dt><dd>${active ? `Published cut · ${esc(active.title)} · revision ${esc(active.revision)} · ${hash(active.hash)}<br><code>${esc(active.id)}</code>` : 'Legacy · schedules follow the working copy until the first publication.'}</dd>
    </dl>
    <p>Publishing updates rotation and unpinned schedules. Pinned broadcasts keep their version until you replace the slot in Step 5. Restore changes only the draft.</p>
    ${action('publish', 'Publish working copy only', null, draft || !index.dirty || !broadcastable(d.liveEpisode))}
    <span class="pub-hint">${draft ? 'Use Step 6 to include the title draft, or undo that edit first.' : 'Does not add a schedule.'}</span>`;
  $('cutCount').textContent = `Published cut history (${index.cuts.length})`;
  $('cutList').innerHTML = index.cuts.map(c => {
    const current = c.id === active?.id;
    const pinned = state.network.stations.filter(s=>[...(s.programming?.slots || []), ...(s.programming?.overrides || [])].some(row=>row.cutId === c.id));
    const params = new URLSearchParams({ episodeId: index.episodeId, cutId: c.id, stationId: d.station?.id || '' });
    return `<li><strong>${esc(c.title)}</strong> ${current ? pillHtml('Published', 'success') : ''}
      <div>Revision ${esc(c.revision)} · ${esc(fmtBrowser(c.createdAt))} · ${esc(c.actor)}</div>
      ${pinned.length ? `<div>Pinned on ${esc(pinned.map(s=>s.name).join(', '))}</div>` : ''}
      <div><code>${esc(c.id)}</code> · ${hash(c.hash)}</div>
      <div class="rz-toolbar">
        ${d.station ? `<a class="rz-btn rz-btn-ghost rz-btn-sm" target="_blank" rel="noopener" href="/api/tv/storyboard.png?${esc(params)}">Preview storyboard</a>` : ''}
        ${action('rollback', 'Roll back publication', c, current)}
        ${action('restore', 'Restore working copy', c, draft || c.hash === index.workingHash)}
        ${action('duplicate', 'Duplicate as draft', c)}
      </div></li>`;
  }).join('');
}

function renderSource(d, plan) {
  renderVersions(d);
  const host = $('sourceBody');
  if (!host) return;
  const { network, project, episodeId, liveEpisode, projectEpisode, baseEpisode } = d;
  const blocks = [];
  let tone = 'success', pill = 'Source ready';

  if (!project && state.projectError) {
    blocks.push(`<div class="pub-note" data-tone="danger"><strong>Creative project could not be loaded</strong><span>${esc(state.projectError)}</span><span>You can keep publishing the network episode below, or <button type="button" class="rz-btn rz-btn-ghost rz-btn-sm" data-choose-production>choose another production</button>.</span></div>`);
    tone = 'warning'; pill = 'Project missing';
  }
  if (!project && !state.projectError && episodeId) {
    blocks.push(`<div class="pub-note" data-tone="info"><strong>No creative project linked</strong><span>Episode “${esc(episodeId)}” was opened from the network. Source facts below come from the live network episode; render and export status is only available with a linked creative project.</span><span><button type="button" class="rz-btn rz-btn-ghost rz-btn-sm" data-choose-production>Choose another production</button></span></div>`);
  }

  if (project) {
    if (project.provider?.kind === 'mock') blocks.push('<div class="pub-note" data-tone="info"><strong>Demo writer output</strong><span>This production was written by the built-in demo writer, not an AI model. Read it through before putting it on air.</span></div>');
    const concept = project.creative?.concept || {};
    const prodTitle = concept.title || project.title || 'Untitled production';
    const logline = concept.logline || concept.premise || project.brief?.structured?.logline || '';
    const genre = [concept.genre, concept.tone].filter(Boolean).join(' · ');
    const cast = baseEpisode?.cast?.length ? baseEpisode.cast : (project.creative?.characters || []).map(c => c.name).filter(Boolean);
    const runtimeSec = episodeDurationSeconds(baseEpisode);
    const statusTone = project.status === 'completed' ? 'success' : d.running ? 'warning' : project.status === 'failed' ? 'danger' : 'neutral';
    const versionText = d.currentVersion ? `${d.currentVersion.label} · v${(project.versionIndex ?? 0) + 1} of ${d.versions.length} · ${esc(fmtBrowser(d.currentVersion.at))}` : 'No creative version snapshots yet';
    blocks.push(`
      <div class="pub-facts">
        <div class="pub-fact pub-fact-wide"><span class="pub-fact-label">Production</span><span class="pub-fact-value"><strong>${esc(prodTitle)}</strong>${project.title && project.title !== prodTitle ? ` <span class="pub-hint">· project “${esc(project.title)}”</span>` : ''}</span></div>
        <div class="pub-fact pub-fact-wide"><span class="pub-fact-label">Logline</span><span class="pub-fact-value">${logline ? esc(logline) : '<span class="pub-hint">No logline stored in the creative project.</span>'}</span></div>
        <div class="pub-fact"><span class="pub-fact-label">Genre / tone</span><span class="pub-fact-value">${genre ? esc(genre) : '—'}</span></div>
        <div class="pub-fact"><span class="pub-fact-label">Runtime</span><span class="pub-fact-value">${baseEpisode ? `${esc(fmtSeconds(runtimeSec))} · schedules as ${defaultMinutes(baseEpisode)} min` : '—'}</span></div>
        <div class="pub-fact"><span class="pub-fact-label">Cast</span><span class="pub-fact-value">${cast.length ? esc(cast.join(', ')) : '—'}</span></div>
        <div class="pub-fact"><span class="pub-fact-label">Production status</span><span class="pub-fact-value">${pillHtml(project.status || 'unknown', statusTone)} <span class="pub-hint">${esc(project.mode || '')}</span></span></div>
        <div class="pub-fact"><span class="pub-fact-label">Creative version</span><span class="pub-fact-value">${versionText}</span></div>
        <div class="pub-fact"><span class="pub-fact-label">Project ID</span><span class="pub-fact-value"><code>${esc(project.id)}</code></span></div>
      </div>`);
    if (d.running) {
      blocks.push(`<div class="pub-note" data-tone="warning"><strong>Production is still running</strong><span>Wait for the current Create job to finish before publishing: the episode and its revision may still change.</span><a href="${esc(ctxLink('/create.html', { extra: { project: project.id } }))}">Open Create with Director</a></div>`);
      if (tone === 'success') { tone = 'warning'; pill = 'Production running'; }
    }
    if (!project.episode) {
      blocks.push(`<div class="pub-note" data-tone="danger"><strong>No produced episode yet</strong><span>This creative project has no episode to publish. Finish production in Create with Director, then come back to Publish.</span><div class="rz-toolbar"><a class="rz-btn rz-btn-primary rz-btn-sm" href="${esc(ctxLink('/create.html', { extra: { project: project.id } }))}">Open Create with Director</a><a class="rz-btn rz-btn-secondary rz-btn-sm" href="/produce.html">Open TV Producer</a></div></div>`);
      tone = 'danger'; pill = 'No episode';
    }
  }

  // Selected episode + live state
  if (episodeId) {
    const livePill = liveEpisode ? pillHtml('On RizzTV', 'success') : (projectEpisode ? pillHtml('Not on RizzTV yet', 'warning') : pillHtml('Missing from network', 'danger'));
    const epTitle = liveEpisode?.title || projectEpisode?.title || '';
    const parts = [
      `<div class="pub-fact"><span class="pub-fact-label">Episode ID</span><span class="pub-fact-value"><code>${esc(episodeId)}</code></span></div>`,
      `<div class="pub-fact"><span class="pub-fact-label">Network working copy</span><span class="pub-fact-value">${livePill}${epTitle ? ` “${esc(epTitle)}”` : ''}</span></div>`,
      `<div class="pub-fact"><span class="pub-fact-label">Network head</span><span class="pub-fact-value">revision ${esc(network.revision)} · ${esc(network.stations?.length || 0)} stations · ${esc(network.episodes?.length || 0)} episodes</span></div>`,
    ];
    if (d.projectEpisodeOther) parts.push(`<div class="pub-fact pub-fact-wide"><span class="pub-fact-label">Identity mismatch</span><span class="pub-fact-value">The URL asks for episode “${esc(episodeId)}” but the creative project's produced episode is “${esc(d.projectEpisodeOther.id)}”. The network episode id you opened is used; the project copy is not applied to it.</span></div>`);
    if (!liveEpisode && projectEpisode) parts.push(`<div class="pub-fact pub-fact-wide"><span class="pub-fact-label">Not on RizzTV yet</span><span class="pub-fact-value">The creative project has this episode, but it is not saved to the network. Publishing will first save it with <code>episode.save</code> (validated shape) in the same atomic batch, then apply the station action.</span></div>`);
    blocks.push(`<div class="pub-facts">${parts.join('')}</div>`);
    if (!liveEpisode && !projectEpisode) {
      const other = d.projectEpisodeOther ? ` The project's produced episode is “${d.projectEpisodeOther.id}”.` : '';
      blocks.push(`<div class="pub-note" data-tone="danger"><strong>Episode not found on RizzTV</strong><span>“${esc(episodeId)}” is neither on the network nor available as a matching creative-project episode copy.${esc(other)} Save it from Create or Producer, then reload.</span><div class="rz-toolbar"><a class="rz-btn rz-btn-primary rz-btn-sm" href="${esc(ctxLink('/create.html', { extra: state.project ? { project: state.project.id } : {} }))}">Create with Director</a><a class="rz-btn rz-btn-secondary rz-btn-sm" href="${esc(ctxLink('/produce.html', { extra: { episodeId } }))}">Open TV Producer</a><button type="button" class="rz-btn rz-btn-ghost rz-btn-sm" data-choose-production>Choose another production</button></div></div>`);
      tone = 'danger'; pill = 'Episode missing';
    }
  } else if (project) {
    blocks.push(`<div class="pub-empty"><strong>Nothing produced yet</strong><p>Once Create finishes an episode for “${esc(project.creative?.concept?.title || project.title || 'this project')}”, Publish will show its source, network status and scheduling options here.</p><div class="rz-toolbar"><a class="rz-btn rz-btn-primary" href="${esc(ctxLink('/create.html', { extra: { project: project.id } }))}">Open Create with Director</a><a class="rz-btn rz-btn-secondary" href="/produce.html">Open TV Producer</a></div></div>`);
  }

  // Integrity + version clarity
  if (project && episodeId) {
    const integrity = [];
    if (liveEpisode) {
      if (d.savedAt === null) integrity.push({ tone: 'warning', html: 'The creative project has no recorded network save revision for this episode. The live network copy is the source of truth.' });
      else if (d.revisionFresh) integrity.push({ tone: 'success', html: `Project copy last saved at network revision <strong>${esc(d.savedAt)}</strong>, which is still the network head.` });
      else integrity.push({ tone: 'warning', html: `Project copy last saved at network revision <strong>${esc(d.savedAt)}</strong>; the network head is now <strong>${esc(network.revision)}</strong>. Other changes landed after the project's last save.` });
      if (d.inSync === true) integrity.push({ tone: 'success', html: 'Project copy matches the saved working copy.' });
      else if (d.inSync === false) integrity.push({ tone: 'warning', html: 'Project copy <strong>differs</strong> from the saved working copy. To publish the project draft, save or sync it from Create or Producer first.' });
    } else if (projectEpisode) {
      integrity.push({ tone: 'info', html: 'This episode is not on RizzTV yet. The project’s produced episode will be saved first via <code>episode.save</code> in the publish batch.' });
    }
    if (d.currentVersion) {
      integrity.push({ tone: 'info', html: `Creative version snapshot: “${esc(d.currentVersion.label)}” (v${(project.versionIndex ?? 0) + 1} of ${d.versions.length}). Creative versions are local project snapshots, not network pins.` });
    }
    if (d.latestExport) {
      const r = d.latestExport;
      const sha = r.manifest?.sha256 ? ` · sha256 ${String(r.manifest.sha256).slice(0, 12)}…` : '';
      integrity.push({ tone: 'success', html: `Export/render ready: <strong>${esc(r.kind)}</strong> · ${esc(r.options?.preset || '720p')} · ${esc(String(r.options?.fps ?? 12))} fps · ${esc(fmtSeconds((r.options?.end ?? 0) - (r.options?.start ?? 0)))} · finished ${esc(fmtBrowser(r.finishedAt || r.createdAt))}${esc(sha)}. ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Open exported file</a>` : ''}` });
    } else if (d.latestPreview) {
      integrity.push({ tone: 'info', html: `Only a preview render is done (${esc(d.latestPreview.options?.preset || '720p')}, ${esc(fmtSeconds((d.latestPreview.options?.end ?? 0) - (d.latestPreview.options?.start ?? 0)))}). No full export/final render exists in the project yet — exports are optional for browser playout.` });
    } else {
      integrity.push({ tone: 'info', html: 'No completed render or export in this project yet. Browser playout does not require one.' });
    }
    for (const r of d.activeRenders) integrity.push({ tone: 'info', html: `Render in progress: ${esc(r.kind)} · ${esc(r.status)}${Number.isFinite(r.progress) ? ` · ${Math.round(r.progress * 100)}%` : ''}.` });
    blocks.push(`<ul class="pub-list">${integrity.map(x => `<li data-tone="${x.tone}">${x.html}</li>`).join('')}</ul>`);
    if (d.inSync === false && tone === 'success') { tone = 'warning'; pill = 'Project copy differs'; }
    if (!liveEpisode && projectEpisode && tone === 'success') { tone = 'warning'; pill = 'Not on RizzTV yet'; }
  }

  if (state.projectMatchNote) blocks.unshift(`<div class="pub-note" data-tone="info">${esc(state.projectMatchNote)}</div>`);
  host.innerHTML = blocks.join('');
  if (tone === 'success' && d.inSync === null && project && !liveEpisode) { tone = 'warning'; pill = 'Not on RizzTV yet'; }
  if (!episodeId) { tone = project ? 'danger' : 'warning'; pill = project ? 'No episode' : 'Choose a production'; }
  setPill('pill-source', pill, tone);
}

// ---- Step 2
function renderStation(d, plan) {
  const { network, station, episodeId, baseEpisode } = d;
  const facts = $('stationFacts');
  if (facts) {
    if (!station) {
      facts.innerHTML = `<p class="pub-hint">${network?.stations?.length ? 'No station selected.' : 'No stations exist on this network yet. Create the first station below.'}</p>`;
    } else {
      const accent = /^#[0-9a-f]{6}$/i.test(station.accent || '') ? station.accent : '#f5b942';
      const ink = contrastInk(accent);
      const inList = episodeId ? station.playlist.includes(episodeId) : false;
      const pos = episodeId ? station.playlist.indexOf(episodeId) : -1;
      const prog = station.programming;
      const slots = prog?.slots?.length || 0, overrides = prog?.overrides?.length || 0;
      facts.innerHTML = `
        <div class="pub-brand-chip"><span class="pub-brand-logo" style="--pub-chip-accent:${esc(accent)};--pub-chip-ink:${esc(ink)}" aria-hidden="true">${esc(station.logo)}</span><span class="pub-brand-name"><strong>${esc(station.number)} · ${esc(station.name)}</strong><span>Station id <code>${esc(station.id)}</code></span></span></div>
        <div class="pub-facts">
          <div class="pub-fact"><span class="pub-fact-label">Status</span><span class="pub-fact-value">${station.enabled ? pillHtml('Enabled · on air', 'success') : pillHtml('Disabled · off air', 'warning')}</span></div>
          <div class="pub-fact"><span class="pub-fact-label">Accent / logo</span><span class="pub-fact-value"><code>${esc(accent)}</code> · ${esc(station.logo)}</span></div>
          <div class="pub-fact"><span class="pub-fact-label">Clock anchor</span><span class="pub-fact-value">${esc(fmtAirZ(station.start, effectiveZone(station)))}</span></div>
          <div class="pub-fact"><span class="pub-fact-label">Playlist</span><span class="pub-fact-value">${station.playlist.length} item(s) · ${episodeId ? (inList ? `episode at position ${pos + 1}` : 'episode not in playlist') : '—'}</span></div>
          <div class="pub-fact"><span class="pub-fact-label">Programming</span><span class="pub-fact-value">${prog ? `${slots} weekly slot(s), ${overrides} override(s) · ${esc(prog.timeZone)}` : 'None (playlist loop only)'}</span></div>
          ${station.takeUntil ? `<div class="pub-fact"><span class="pub-fact-label">Take priority until</span><span class="pub-fact-value">${esc(fmtAirZ(station.takeUntil, effectiveZone(station)))}</span></div>` : ''}
        </div>`;
    }
  }
  const warnHost = $('stationWarn');
  if (warnHost) {
    if (station && !station.enabled) warnHost.innerHTML = `<div class="pub-note" data-tone="warning"><strong>Destination station is disabled</strong><span>${esc(station.number)} ${esc(station.name)} is off air. You can still save the episode into its playlist or schedule, but nothing airs until the station is enabled. Play next is unavailable on a disabled station. Enable it in <a href="${esc(ctxLink('/network.html'))}">Network</a> or <a href="/produce.html">Producer</a>.</span></div>`;
    else warnHost.innerHTML = '';
  }
  // Create-station form bits that depend on state
  const include = $('nsInclude');
  if (include) {
    const live = !!d.liveEpisode;
    include.disabled = !live || state.newStation.inFlight || state.inFlight;
    if (!live && state.newStation.includeEpisode) state.newStation.includeEpisode = false;
    include.checked = !!state.newStation.includeEpisode && live;
  }
  const incTitle = $('nsIncludeTitle');
  if (incTitle) incTitle.textContent = `“${plan.episodeTitle || (d.baseEpisode?.title || 'this episode')}”`;
  const nsWarn = $('nsWarn');
  if (nsWarn) {
    if (!d.liveEpisode && episodeId) { nsWarn.hidden = false; nsWarn.textContent = 'The episode is not on the network yet, so it cannot seed a new station playlist. After it is saved, Step 5 can add it as a playlist member or schedule it.'; }
    else { nsWarn.hidden = true; nsWarn.textContent = ''; }
  }
  const idHint = $('nsIdHint');
  if (idHint) {
    const typed = state.newStation.id.trim();
    const eff = newStationEffectiveId();
    if (typed) idHint.textContent = /^[a-zA-Z0-9_-]{1,96}$/.test(typed) ? `Station will be saved with id “${typed}”.` : 'Station ID may use letters, digits, “_” and “-” (up to 96 characters).';
    else if (eff) idHint.textContent = `Station id will be generated from the name: “${eff}”.`;
    else idHint.textContent = 'Leave blank to generate a unique slug from the name.';
  }
  // Inline creation status + errors
  const nsStatus = $('nsStatus');
  if (nsStatus) {
    const ns = state.newStation;
    if (ns.inFlight) { nsStatus.dataset.tone = ''; nsStatus.textContent = 'Creating station via station.save and reading it back…'; }
    else if (ns.error) { nsStatus.dataset.tone = 'danger'; nsStatus.textContent = ns.error; }
    else if (ns.notice) { nsStatus.dataset.tone = 'success'; nsStatus.textContent = ns.notice; }
    else { nsStatus.dataset.tone = ''; nsStatus.textContent = ''; }
  }
  const nsSubmit = $('nsSubmit');
  if (nsSubmit) { nsSubmit.disabled = !!state.newStation.inFlight || state.inFlight; nsSubmit.textContent = state.newStation.inFlight ? 'Creating station…' : 'Create station'; }
  const nsCancel = $('nsCancel');
  if (nsCancel) nsCancel.disabled = !!state.newStation.inFlight;
  const summary = $('createStationSummary');
  if (summary) summary.textContent = $('createStationDetails')?.open ? '− Close new station form' : '+ Create a new station…';
  // Series block
  const apply = $('seriesApply');
  const label = state.seriesLabel.trim().replace(/[\s:—–-]+$/u, '');
  const baseDraft = state.titleDraft.trim() || baseEpisode?.title || '';
  if (apply) apply.disabled = !label || !baseDraft || state.inFlight;
  const seriesStatus = $('seriesStatus');
  if (seriesStatus) {
    if (!label) seriesStatus.textContent = '';
    else if (!baseDraft) seriesStatus.textContent = 'An episode title is needed before a series prefix can be applied.';
    else {
      const already = baseDraft.toLowerCase().startsWith(label.toLowerCase());
      seriesStatus.textContent = already
        ? `The title draft already starts with “${label}”. Nothing further to apply.`
        : `Click “Use as episode title prefix” to set the title draft to “${`${label} — ${baseDraft}`.slice(0, 120)}”. It is saved only as the episode title when you publish in Step 6; the series label itself is not stored.`;
    }
  }
  let tone = 'success', pill = 'Station selected';
  if (!station) { tone = 'danger'; pill = network?.stations?.length ? 'No station selected' : 'No stations yet'; }
  else if (!station.enabled) { tone = 'warning'; pill = 'Station disabled'; }
  setPill('pill-station', pill, tone);
}

// ---- Step 3
function setFrame(urls, alt) {
  const img = $('frameImg'), fallback = $('frameFallback'), caption = $('frameCaption');
  if (!img || !fallback) return;
  const sig = urls.map(u => u.url + '|' + u.caption).join('||') + '|' + alt;
  if (state.frameSig === sig) return;
  state.frameSig = sig;
  img.hidden = true;
  fallback.hidden = false;
  if (!urls.length) { img.removeAttribute('src'); fallback.textContent = 'No broadcast frame is available yet: an episode and a station are required.'; if (caption) caption.textContent = ''; return; }
  fallback.textContent = 'Rendering frame preview…';
  if (caption) caption.textContent = urls[0].caption;
  let i = 0;
  const next = () => {
    if (i >= urls.length) {
      img.hidden = true; img.removeAttribute('src'); fallback.hidden = false;
      fallback.textContent = 'Frame preview is unavailable right now.';
      if (caption) caption.textContent = '';
      return;
    }
    const item = urls[i++];
    img.onload = () => { img.hidden = false; fallback.hidden = true; if (caption) caption.textContent = item.caption; };
    img.onerror = () => { img.hidden = true; next(); };
    img.src = item.url;
  };
  next();
}
function frameCandidates(d) {
  const list = [];
  const cutId = !state.pinCut && state.cuts?.publishedCutId;
  const preview = cutId ? state.playout.episodes.find(e => e.id === d.episodeId) : d.baseEpisode;
  const title = preview?.title || 'episode';
  if (!(d.frameT > 0) || !d.episodeId) return list;
  const stationAlt = d.station ? ` on ${d.station.number} ${d.station.name}` : '';
  if (d.liveEpisode && d.station) {
    list.push({
      url: `/api/tv/frame.png?episodeId=${enc(d.episodeId)}&stationId=${enc(d.station.id)}&t=${d.frameT}&revision=${d.network.revision}${cutId ? `&cutId=${enc(cutId)}` : ''}`,
      caption: `${cutId ? 'Published cut' : 'Saved working copy'} at t=${d.frameT}s for “${title}”${stationAlt}.`,
      alt: `Broadcast frame preview of ${title}${stationAlt}`,
    });
  }
  if (!cutId && d.project && d.projectEpisode) {
    list.push({
      url: `/api/creative/projects/${enc(d.project.id)}/frame.png?t=${d.frameT}`,
      caption: `Creative-project frame preview at t=${d.frameT}s for “${title}”${d.liveEpisode && d.station ? ' (RizzTV broadcast frame unavailable).' : '.'}`,
      alt: `Frame preview of ${title}`,
    });
  }
  return list;
}
function renderMetadata(d, plan) {
  const { project, station, episodeId, liveEpisode, projectEpisode, baseEpisode } = d;
  const zone = d.zone;
  // Frame
  const img = $('frameImg');
  const cands = frameCandidates(d);
  if (img) img.alt = cands[0]?.alt || 'Broadcast frame preview';
  setFrame(cands, cands[0]?.alt || 'Broadcast frame preview');
  // Branding preview
  const brand = $('brandCard'), brandCaption = $('brandCaption');
  if (brand) {
    if (station) {
      const accent = /^#[0-9a-f]{6}$/i.test(station.accent || '') ? station.accent : '#f5b942';
      brand.style.setProperty('--pub-chip-accent', accent);
      brand.style.setProperty('--pub-chip-ink', contrastInk(accent));
      brand.dataset.offair = station.enabled ? 'false' : 'true';
      brand.innerHTML = `
        <div class="pub-brand-card-top">
          <div class="pub-brand-card-id"><span class="pub-brand-logo" style="--pub-chip-accent:${esc(accent)};--pub-chip-ink:${esc(contrastInk(accent))}" aria-hidden="true">${esc(station.logo)}</span><span><span class="pub-brand-card-name">${esc(station.number)} · ${esc(station.name)}</span><span class="pub-brand-card-sub">Channel ${esc(station.number)} · id ${esc(station.id)}</span></span></div>
          <span class="pub-brand-card-live">${station.enabled ? 'On air' : 'Off air'}</span>
        </div>
        <div class="pub-brand-card-foot"><span>Logo bug “${esc(station.logo)}”</span><span>Accent ${esc(accent)}</span><span>${station.enabled ? 'Enabled' : 'Disabled'}</span></div>`;
      if (brandCaption) brandCaption.textContent = "Preview of the selected station's real logo bug, number and accent from /api/tv. It is not a rendered broadcast frame.";
    } else {
      brand.dataset.offair = 'true';
      brand.innerHTML = '<p class="pub-hint">Select or create a station in Step 2 to preview its branding.</p>';
      if (brandCaption) brandCaption.textContent = '';
    }
  }
  // Title editing
  const titleInput = $('metaTitle');
  if (titleInput) {
    titleInput.disabled = !baseEpisode || state.inFlight;
    titleInput.setAttribute('aria-invalid', plan.title.error ? 'true' : 'false');
  }
  const titleErr = $('metaTitleErr');
  if (titleErr) titleErr.textContent = baseEpisode ? (plan.title.error || '') : '';
  const hint = $('metaTitleHint');
  if (hint) {
    let text;
    if (!baseEpisode) text = 'An episode is required before a title can be edited.';
    else if (liveEpisode && plan.title.dirty) {
      text = `Pending rename: “${liveEpisode.title}” → “${plan.title.value}”. Saved only when you press Publish in Step 6. The creative project keeps its own title; later saves from Create or Producer may overwrite this rename.`;
      if (projectEpisode && projectEpisode.title !== liveEpisode.title) text += ` Project draft title: “${projectEpisode.title}”.`;
    } else if (!liveEpisode && projectEpisode) {
      text = plan.title.dirty
        ? `Title for the new network episode: “${plan.title.value}” (project draft title: “${projectEpisode.title}”). Saved with episode.save when you publish.`
        : `The episode is not on RizzTV yet. Publishing saves it as “${projectEpisode.title}” with episode.save.`;
    } else if (liveEpisode) {
      text = 'Matches the live network episode title. A rename is saved via episode.save when you publish and changes the network episode only.';
      if (projectEpisode && projectEpisode.title !== liveEpisode.title) text += ` Creative-project draft title: “${projectEpisode.title}” (differs from live).`;
    } else text = 'No live episode yet.';
    hint.textContent = text;
  }
  // Synopsis (read-only)
  const syn = $('metaSynopsis');
  if (syn) {
    const concept = project?.creative?.concept || {};
    const paragraphs = [];
    if (concept.logline) paragraphs.push(esc(concept.logline));
    else if (concept.premise) paragraphs.push(esc(concept.premise));
    if (concept.premise && concept.logline && concept.premise !== concept.logline) paragraphs.push(esc(concept.premise));
    if (Array.isArray(concept.themes) && concept.themes.length) paragraphs.push(`<span class="pub-hint">Themes: ${esc(concept.themes.join(', '))}</span>`);
    if (!paragraphs.length) {
      syn.innerHTML = `<span class="pub-hint">${project ? 'No synopsis or logline is stored in the creative project.' : 'No creative project is linked, so there is no synopsis to show. Network episodes do not store a description field.'}</span>`;
    } else syn.innerHTML = paragraphs.join('<br>');
  }
  // Facts
  const factsHost = $('metaFacts');
  if (factsHost) {
    const facts = [];
    const ep = baseEpisode;
    if (ep) {
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Kind</span><span class="pub-fact-value">${esc(ep.kind || '—')}</span></div>`);
      let disc = '';
      try { disc = disclosure(ep); } catch { disc = ''; }
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Editorial mode</span><span class="pub-fact-value">${esc(ep.editorial?.mode || 'fiction (default)')}${disc ? ` · <span class="pub-hint">${esc(disc)}</span>` : ''}</span></div>`);
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Runtime</span><span class="pub-fact-value">${esc(fmtSeconds(episodeDurationSeconds(ep)))} · ${ep.lines?.length || 0} line(s)</span></div>`);
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Cast</span><span class="pub-fact-value">${esc((ep.cast || []).join(', ') || '—')}</span></div>`);
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Network id</span><span class="pub-fact-value"><code>${esc(episodeId || '—')}</code></span></div>`);
      if (projectEpisode && liveEpisode && projectEpisode.title !== liveEpisode.title) facts.push(`<div class="pub-fact"><span class="pub-fact-label">Project draft title</span><span class="pub-fact-value">${esc(projectEpisode.title)}</span></div>`);
      facts.push(`<div class="pub-fact"><span class="pub-fact-label">Station zone</span><span class="pub-fact-value">${esc(zone)}</span></div>`);
    } else facts.push('<div class="pub-fact pub-fact-wide"><span class="pub-hint">Episode metadata appears here once an episode exists.</span></div>');
    factsHost.innerHTML = facts.join('');
  }
  const producer = $('producerLink');
  if (producer) { producer.hidden = !episodeId; producer.href = ctxLink('/produce.html', { extra: episodeId ? { episodeId } : {} }); }
  const create = $('createLink');
  if (create) {
    if (project?.id) { create.hidden = false; create.href = ctxLink('/create.html', { extra: { project: project.id } }); create.setAttribute('aria-disabled', 'false'); }
    else { create.hidden = true; }
  }
  let tone = 'success', pill = 'Title current';
  if (!baseEpisode) { tone = 'warning'; pill = 'No episode metadata'; }
  else if (plan.title.error) { tone = 'danger'; pill = 'Title needs fixing'; }
  else if (plan.title.dirty) { tone = 'warning'; pill = 'Title rename pending'; }
  setPill('pill-metadata', pill, tone);
}

// ---- Step 4
function readinessData(d, plan) {
  const items = [];
  const { project, episodeId, liveEpisode, projectEpisode, station, network } = d;
  const add = (tone, title, detail, extra = '') => items.push({ tone, title, detail, extra });
  // 1 production
  if (project) {
    if (!project.episode) add('block', 'Creative production', 'No produced episode yet. Finish production in Create with Director.');
    else if (d.running) add('warn', 'Creative production', `“${project.creative?.concept?.title || project.title}” is still producing (status ${project.status}). Wait for the job to finish so the episode does not change mid-publish.`);
    else add('ok', 'Creative production', `“${project.creative?.concept?.title || project.title}” has a produced episode${projectEpisode ? ` (${fmtSeconds(episodeDurationSeconds(projectEpisode))}, ${projectEpisode.lines?.length || 0} lines, cast ${projectEpisode.cast?.join(', ') || '—'})` : ''}.`);
    if (d.projectEpisodeOther) add('warn', 'Project / episode identity', `The project's produced episode is “${d.projectEpisodeOther.id}”, not the requested network episode “${episodeId}”. Only the network episode is published.`);
  } else if (state.projectError) add('warn', 'Creative production', state.projectError);
  else add('info', 'Creative production', 'No creative project is linked to this network episode. Source facts come from the live network episode only.');
  // 2 episode on network
  if (!episodeId) add('block', 'Episode on RizzTV', 'No episode is selected.');
  else if (liveEpisode) add('ok', 'Episode on RizzTV', `“${liveEpisode.title}” is the saved working copy of ${episodeId}.`);
  else if (projectEpisode) {
    const shapeError = clientEpisodeShapeError({ ...projectEpisode, id: episodeId });
    if (shapeError) add('block', 'Episode on RizzTV', `Not on the network, and the project copy fails the network shape check: ${shapeError}. Save it from Create or Producer first.`);
    else add('warn', 'Episode on RizzTV', `Not on the network yet. Publishing will first save the project's episode via episode.save as ${episodeId}, then apply the station action in the same atomic batch. The creative project's saved revision is not updated by this page.`);
  } else add('block', 'Episode on RizzTV', `Episode “${episodeId}” is not on the network and there is no matching project episode copy to save.`);
  // 3 editorial / broadcastability
  const gate = plan.gate || broadcastStatus(liveEpisode || projectEpisode);
  if (!liveEpisode && !projectEpisode) add('block', 'Broadcastability', 'Add or save the episode before scheduling it.');
  else if (gate.ok) add('ok', 'Broadcastability', gate.mode === 'factual' ? 'Factual mode with reviewed, cited claims matching the episode lines and title — allowed to air.' : `${gate.label}. Only factual news/documentary episodes need editorial review and citation.`);
  else add('block', 'Broadcastability', `${gate.label}. RizzTV will reject scheduling this episode on an enabled station.`, gate.reasons.slice(0, 6).map(r => `<li>${esc(r)}</li>`).join(''));
  // 4 station
  if (!station) add('block', 'Destination station', 'No station selected or no stations exist yet (create one in Step 2).');
  else if (station.enabled) add('ok', 'Destination station', `${station.number} ${station.name} is enabled and on air.`);
  else add('warn', 'Destination station', `${station.number} ${station.name} is disabled (off air). The episode can be saved to its playlist/schedule, but nothing airs until the station is enabled; Play next is blocked.`);
  // 5 render / export advisory
  if (project) {
    if (d.latestExport) add('ok', 'Render / export status', `${d.latestExport.kind === 'final' ? 'Final render' : 'Export'} ready (${d.latestExport.options?.preset || '720p'}, ${d.latestExport.options?.fps ?? 12} fps, ${fmtSeconds((d.latestExport.options?.end ?? 0) - (d.latestExport.options?.start ?? 0))}). It is a downloadable snapshot, not pinned to the channel.`);
    else if (d.activeRenders.length) add('warn', 'Render / export status', `Render in progress (${d.activeRenders.map(r => `${r.kind} ${r.status}${Number.isFinite(r.progress) ? ` ${Math.round(r.progress * 100)}%` : ''}`).join(', ')}). No completed export yet; browser playout does not require one.`);
    else if (d.latestPreview) add('warn', 'Render / export status', 'Only a preview render is done; there is no full export or final render. Exports are optional for browser playout, but recommended as a version snapshot.');
    else add('warn', 'Render / export status', 'No completed render or export in this project. Browser playout does not require one.');
  } else add('info', 'Render / export status', 'Unavailable without a linked creative project.');
  // 6 version advisory
  if (project && liveEpisode && d.inSync === false) add('warn', 'Version in sync', 'The project draft differs from the saved working copy. Save the draft in Create first if you want to publish it.');
  else if (project && !liveEpisode && projectEpisode) add('info', 'Version in sync', 'The project copy is not on the network yet and will be saved first.');
  else if (project && liveEpisode && d.inSync === true) add('ok', 'Version in sync', `Project copy matches the live episode${d.revisionFresh ? ' and is saved at the current network head' : ` (project last saved at revision ${d.savedAt}; head is ${network.revision})`}.`);
  // 7 plan blockers summary
  if (plan.blockers.length) add('block', 'Publish plan', `${plan.blockers.length} blocker(s) prevent publishing right now. Resolve them in the steps referenced below.`);
  else if (plan.warnings.length) add('warn', 'Publish plan', `No blockers. ${plan.warnings.length} warning(s) will be shown on the confirm panel — review them before publishing.`);
  else add('ok', 'Publish plan', 'No blockers and no warnings. Ready to publish from Step 6.');
  const rank = { block: 3, warn: 2, info: 1, ok: 0 };
  const worst = items.reduce((m, it) => Math.max(m, rank[it.tone] ?? 0), 0);
  return { items, worst };
}
function renderReadiness(d, plan) {
  const host = $('readinessBody');
  if (!host) return;
  const { items, worst } = readinessData(d, plan);
  const icon = { ok: '✓', warn: '!', block: '×', info: 'i' };
  const title = { ok: 'Ready', warn: 'Warnings', block: 'Blocked', info: 'Info' };
  const itemHtml = items.map(it => `<li class="pub-check-item" data-tone="${it.tone}"><span class="pub-check-icon" aria-hidden="true">${icon[it.tone]}</span><div><strong>${esc(it.title)}</strong><p>${esc(it.detail)}</p>${it.extra ? `<ul>${it.extra}</ul>` : ''}</div></li>`).join('');
  const blockerHtml = plan.blockers.length
    ? `<div class="pub-note" data-tone="danger"><strong>Blockers right now</strong><ul class="pub-list">${plan.blockers.map(b => `<li data-tone="danger">${esc(b.text)} <a href="#step-${esc(b.section === 'schedule' ? 'schedule' : b.section === 'metadata' ? 'metadata' : b.section === 'station' ? 'station' : b.section === 'source' ? 'source' : b.section === 'readiness' ? 'readiness' : 'confirm')}">Go to step</a></li>`).join('')}</ul></div>`
    : '';
  host.innerHTML = `<ul class="pub-checks-list">${itemHtml}</ul>${blockerHtml}`;
  const tone = worst === 3 ? 'danger' : worst === 2 ? 'warning' : 'success';
  const label = worst === 3 ? `Blocked · ${plan.blockers.length}` : worst === 2 ? 'Ready with warnings' : 'Ready';
  setPill('pill-readiness', label, tone);
}

// ---- Step 5
function renderSchedule(d, plan) {
  const { network, station, episodeId, baseEpisode } = d;
  const zone = d.zone;
  const summary = $('scheduleSummary');
  if (!station) {
    if (summary) summary.innerHTML = '<p class="pub-hint">Select or create a destination station in Step 2 to see its playlist and schedule here.</p>';
    setPill('pill-schedule', 'No station', 'danger');
    return;
  }
  const inList = episodeId ? station.playlist.includes(episodeId) : false;
  const pos = episodeId ? station.playlist.indexOf(episodeId) : -1;
  const slots = station.programming?.slots ?? [];
  const overrides = station.programming?.overrides ?? [];
  if (summary) {
    summary.innerHTML = [
      station.enabled ? pillHtml('Station enabled', 'success') : pillHtml('Station disabled · off air', 'warning'),
      `<span>Playlist ${station.playlist.length} item(s)${episodeId ? (inList ? ` · this episode at position ${pos + 1}` : ' · episode not in playlist') : ''}</span>`,
      `<span>· ${slots.length} weekly slot(s) · ${overrides.length} one-time override(s)</span>`,
      `<span>· Time zone <code>${esc(zone)}</code></span>`,
    ].join(' ');
  }
  // Zone control: editable only when the station has no programming yet.
  const hasZone = !!station.programming?.timeZone;
  const zoneWrap = $('zoneSelectWrap'), zoneReadonly = $('zoneReadonly'), zoneSelect = $('zoneSelect');
  if (zoneWrap && zoneReadonly && zoneSelect) {
    zoneWrap.hidden = hasZone;
    zoneReadonly.hidden = !hasZone;
    if (hasZone) zoneReadonly.innerHTML = `Station time zone: <strong>${esc(station.programming.timeZone)}</strong>. Weekly slot times and the date/time below are interpreted in this zone. Existing programming is preserved; only your new entry changes.`;
    else {
      populateZoneSelect(state.zone || browserZone);
      zoneSelect.disabled = state.inFlight;
    }
  }
  // Action radios + panels
  document.querySelectorAll('input[name="pubAction"]').forEach(radio => { radio.checked = radio.value === state.action; radio.disabled = state.inFlight || state.newStation.inFlight; });
  document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== state.action; });
  const meta = (key, text) => { const el = $('actionMeta-' + key); if (el) el.textContent = text || ''; };
  const need = (key, text) => { const el = $(key); if (el) el.textContent = text || ''; };

  // Playlist panel
  need('playlistInfo', !episodeId ? 'Select an episode first.' : inList
    ? `“${d.baseEpisode?.title || episodeId}” is already a playlist member of ${station.number} ${station.name} at position ${pos + 1} of ${station.playlist.length}. Adding again is deduplicated and makes no change; use another action if you want a timed slot or a take. Playlist member — loops on air when no timed slot wins.`
    : `Appends “${baseEpisode?.title || episodeId}” to the playlist (${station.playlist.length} → ${station.playlist.length + 1} items). Playlist member — loops on air when no timed slot wins; this is not a timed reservation.`);
  meta('playlist', inList ? `Already in playlist at position ${pos + 1}.` : `Not in playlist yet · ${station.playlist.length}/500 items.`);

  // Take panel
  const takeAck = $('takeAck');
  const canTake = !!station.enabled && !!episodeId && d.episodeReady;
  if (takeAck) {
    takeAck.checked = !!state.takeAck && canTake;
    takeAck.disabled = !canTake || state.inFlight;
    if (!canTake) state.takeAck = false;
  }
  need('takeAckText', `Confirm: interrupt the current broadcast on ${station.number} ${station.name} and play “${plan.episodeTitle || 'this episode'}” next.`);
  need('takeInfo', !station.enabled
    ? 'Play next is unavailable because this station is disabled. RizzTV rejects station.take on a disabled station; enable the station first.'
    : `Moves “${plan.episodeTitle || episodeId || 'this episode'}” to position 1 of the playlist and restarts the station clock at publish time. ${station.programming ? 'Because this station has programming, take priority lasts until the episode ends (takeUntil), pre-empting slots and overrides meanwhile.' : 'This station has no timed programming, so the loop restarts from this episode and continues through the playlist.'} This interrupts whatever is airing now — there is no scheduled-take or undo here.`);
  meta('take', !station.enabled ? 'Unavailable: station disabled.' : 'Takes over immediately at publish time.');

  // Replace notice
  const notice = $('replaceNotice');
  if (notice) {
    const ref = state.replaceRef;
    if (ref && ref.stationId === station.id) {
      const what = ref.kind === 'override' ? describeOverride(ref.row, zone, network, baseEpisode) : describeSlot(ref.row, zone, network, baseEpisode);
      notice.hidden = false;
      notice.innerHTML = `<span><strong>Replacing existing ${ref.kind === 'override' ? 'one-time override' : 'weekly slot'}:</strong> ${esc(what)} → new episode “${esc(plan.episodeTitle || 'this episode')}”.</span><button type="button" class="rz-btn rz-btn-ghost rz-btn-sm" id="replaceCancel">Cancel replacement</button>`;
    } else { notice.hidden = true; notice.innerHTML = ''; }
  }

  // Override panel
  const sp = plan.action === 'override' ? plan.schedule : null;
  const ovAckWrap = $('ovAckWrap'), ovAck = $('ovAck'), ovAckText = $('ovAckText');
  const ovComputed = $('ovComputed'), ovConflicts = $('ovConflicts');
  if (state.action === 'override') {
    const ov = state.override;
    const minutes = toInt(ov.minutes);
    const parsed = zonedWallToEpoch(zone, ov.date, ov.time);
    let computed = '';
    if (parsed.ok && Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440) {
      const end = parsed.epoch + minutes * MIN_MS;
      computed = `<span><strong>Air time:</strong> ${esc(fmtAir(parsed.epoch, zone))}–${esc(fmtClock(end, zone))} ${esc(safeZone(zone))} · ${esc(fmtUtc(parsed.epoch))}</span>
        <span>Your browser time: ${esc(fmtBrowser(parsed.epoch))}</span>
        <span>Start epoch: <span class="pub-mono">${parsed.epoch}</span> ms · duration ${minutes} min · ends ${esc(fmtAir(end, zone))}</span>
        ${parsed.ambiguous ? '<span class="pub-err">This local time occurs twice when clocks go back (DST). The first occurrence is used.</span>' : ''}`;
    } else {
      const problems = [];
      if (!parsed.ok) problems.push(parsed.error);
      if (!(Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440)) problems.push('Duration must be a whole number of minutes from 1 to 1440.');
      computed = `<span class="pub-err">${esc(problems.join(' '))}</span>`;
    }
    if (ovComputed) ovComputed.innerHTML = computed;
    // Conflicts
    const conflictLines = [];
    if (sp) {
      if (sp.targetMissing) conflictLines.push({ tone: 'danger', text: 'The selected override to replace is no longer on this station. Cancel the replacement and choose again.' });
      if (sp.overlaps.length) {
        for (const x of sp.overlaps) conflictLines.push({ tone: 'warning', text: `Overlaps existing ${describeOverride(x.row, zone, network, baseEpisode)}. It will be replaced only if you tick the confirmation below.` });
      }
      for (const s of sp.slotWarnings) {
        conflictLines.push({ tone: s.locked ? 'danger' : 'info', text: s.locked
          ? `Locked weekly slot ${describeSlot(s, zone, network, baseEpisode)} runs at this time. It outranks one-time overrides, so this override will not air during the lock.`
          : `Weekly slot ${describeSlot(s, zone, network, baseEpisode)} coincides with this time. The override outranks an ordinary weekly slot, so the override wins during its window.` });
      }
      if (sp.newRow && !sp.overlaps.length && !sp.target) conflictLines.push({ tone: 'ok', text: 'No existing override overlaps this time. Overrides are limited to 200 per station and 1–1440 minutes each.' });
    }
    if (ovConflicts) {
      ovConflicts.innerHTML = conflictLines.length
        ? `<ul class="pub-conflict-list">${conflictLines.map(x => `<li data-tone="${x.tone}">${esc(x.text)}</li>`).join('')}</ul>`
        : '<p class="pub-hint">Enter a valid date, time and duration to check for conflicts.</p>';
    }
    const needsAck = !!sp?.needsAck;
    if (!needsAck && state.override.replaceAck) state.override.replaceAck = false;
    if (ovAckWrap && ovAck && ovAckText) {
      ovAckWrap.hidden = !needsAck;
      ovAck.checked = !!state.override.replaceAck;
      ovAck.disabled = !needsAck || state.inFlight;
      if (needsAck && sp) {
        const target = sp.target;
        const parts = [];
        if (target) parts.push(`Confirm replacing the existing ${describeOverride(target.row, zone, network, baseEpisode)}`);
        if (sp.overlaps.length) parts.push(`${target ? 'Also replace' : 'Confirm replacing'} ${sp.overlaps.length === 1 ? 'the overlapping scheduled item' : `${sp.overlaps.length} overlapping scheduled items`}: ${sp.overlaps.map(x => describeOverride(x.row, zone, network, baseEpisode)).join('; ')}`);
        ovAckText.textContent = `${parts.join('. ')}. Only the listed override(s) are replaced; all other scheduled items are preserved.`;
      }
    }
  } else if (ovAckWrap) ovAckWrap.hidden = true;

  // Recurring panel
  const rp = plan.action === 'recurring' ? plan.schedule : null;
  const rcComputed = $('rcComputed'), rcConflicts = $('rcConflicts');
  const rcAckWrap = $('rcAckWrap'), rcAck = $('rcAck'), rcAckText = $('rcAckText');
  const rcLockedAckWrap = $('rcLockedAckWrap'), rcLockedAck = $('rcLockedAck'), rcLockedAckText = $('rcLockedAckText');
  if (state.action === 'recurring') {
    const rc = state.recurring;
    const day = Number(rc.day), start = String(rc.start || '').slice(0, 5), minutes = toInt(rc.minutes);
    const valid = Number.isInteger(day) && day >= 0 && day <= 6 && /^([01]\d|2[0-3]):[0-5]\d$/.test(start) && Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440;
    if (rcComputed) {
      rcComputed.innerHTML = valid
        ? `<span><strong>Every ${esc(WEEKDAYS[day])} at ${esc(start)}–${esc(minToHms(hmsToMin(start) + minutes))} ${esc(safeZone(zone))}</strong> · ${minutes} min per airing${rc.locked ? ' · locked (protected from one-time overrides)' : ''}.</span>
           <span>Weekly slots repeat in <code>${esc(safeZone(zone))}</code>, wrap across midnight, skip nonexistent DST minutes and match both repeated fall-back minutes. Each occurrence repeats the episode to fill the slot.</span>
           ${minutes !== defaultMinutes(baseEpisode) && baseEpisode ? `<span class="pub-hint">Episode runtime is ${esc(fmtSeconds(episodeDurationSeconds(baseEpisode)))} (${defaultMinutes(baseEpisode)} min); the slot repeats the episode as needed or cuts it at the slot end.</span>` : ''}`
        : '<span class="pub-err">Choose a day, a valid HH:MM start time (24-hour) and whole minutes from 1 to 1440.</span>';
    }
    const lines = [];
    if (rp) {
      if (rp.targetMissing) lines.push({ tone: 'danger', text: 'The weekly slot selected for replacement is no longer on this station. Cancel the replacement and choose again.' });
      for (const x of rp.lockedConflicts) lines.push({ tone: 'danger', text: `Conflicts with locked weekly slot ${describeSlot(x.row, zone, network, baseEpisode)}. Locked slots cannot be overwritten here — choose another time, or press Replace… on that exact slot below and confirm the locked-slot replacement.` });
      for (const x of rp.removable) lines.push({ tone: 'warning', text: `Overlaps ${describeSlot(x.row, zone, network, baseEpisode)}. This ordinary slot is replaced only if you tick the confirmation below.` });
      if (rp.newRow && !rp.conflicts.length && !rp.targetMissing) lines.push({ tone: 'ok', text: 'No existing weekly slot overlaps this time (checked modulo a 7-day week). Weekly slots are limited to 200 per station and 1–1440 minutes each.' });
    }
    if (rcConflicts) {
      rcConflicts.innerHTML = lines.length
        ? `<ul class="pub-conflict-list">${lines.map(x => `<li data-tone="${x.tone}">${esc(x.text)}</li>`).join('')}</ul>`
        : '<p class="pub-hint">Enter a valid day, start time and duration to check weekly slot conflicts.</p>';
    }
    const needsAck = !!rp?.needsAck;
    const needsLocked = !!rp?.needsLockedAck;
    if (!needsAck && state.recurring.replaceAck) state.recurring.replaceAck = false;
    if (!needsLocked && state.recurring.lockedAck) state.recurring.lockedAck = false;
    if (rcAckWrap && rcAck && rcAckText) {
      rcAckWrap.hidden = !needsAck;
      rcAck.checked = !!state.recurring.replaceAck;
      rcAck.disabled = !needsAck || state.inFlight;
      if (needsAck && rp) {
        const target = rp.target;
        const parts = [];
        if (target) parts.push(`Confirm replacing the existing ${describeSlot(target.row, zone, network, baseEpisode)}`);
        if (rp.removable.length) parts.push(`${target ? 'Also replace' : 'Confirm replacing'} ${rp.removable.length === 1 ? 'the overlapping weekly slot' : `${rp.removable.length} overlapping weekly slots`}: ${rp.removable.map(x => describeSlot(x.row, zone, network, baseEpisode)).join('; ')}`);
        rcAckText.textContent = `${parts.join('. ')}. Only the listed slot(s) are replaced; all other scheduled items are preserved.`;
      }
    }
    if (rcLockedAckWrap && rcLockedAck && rcLockedAckText) {
      rcLockedAckWrap.hidden = !needsLocked;
      rcLockedAck.checked = !!state.recurring.lockedAck;
      rcLockedAck.disabled = !needsLocked || state.inFlight;
      if (needsLocked && rp) {
        const locked = rp.removed.filter(x => x.row.locked).map(x => describeSlot(x.row, zone, network, baseEpisode)).join('; ');
        rcLockedAckText.textContent = `I understand a locked weekly slot is being replaced (${locked}). The replacement slot's lock state follows the “Lock this weekly slot” checkbox above.`;
      }
    }
  } else {
    if (rcAckWrap) rcAckWrap.hidden = true;
    if (rcLockedAckWrap) rcLockedAckWrap.hidden = true;
  }
  meta('override', zone ? `One-time block · entered in ${zone}.` : '');
  meta('recurring', zone ? `Weekly in ${zone} · slot ${state.recurring.start || 'HH:MM'}.` : '');

  // Existing schedule
  const existing = $('existingSchedule');
  if (existing) {
    const rows = [];
    rows.push(`<h3 class="pub-subhead">Existing schedule on ${esc(station.number)} ${esc(station.name)}</h3>`);
    if (!station.programming) {
      rows.push('<p class="pub-hint">No weekly slots or one-time overrides exist yet. The playlist loop is the only programming; adding an override or weekly slot initializes programming with the time zone above.</p>');
    } else {
      rows.push(`<p class="pub-hint">Times are shown in the station time zone <code>${esc(station.programming.timeZone)}</code>. Priority: take now → locked weekly slot → override → ordinary weekly slot → playlist. Use Replace… to target one existing item with this episode.</p>`);
      const disabled = state.inFlight || state.newStation.inFlight || !episodeId || !d.episodeReady ? 'disabled' : '';
      rows.push(`<div class="pub-sched-group"><h4>One-time overrides (${overrides.length})</h4>${overrides.length ? `<ul class="pub-sched-list">${overrides.map((row, i) => {
        const mine = row.episodeId === episodeId;
        const active = state.replaceRef?.kind === 'override' && state.replaceRef.index === i && state.replaceRef.stationId === station.id;
        return `<li class="pub-sched-row" data-current="${active ? 'true' : 'false'}"><div class="pub-sched-main"><span class="pub-sched-when">${esc(fmtAir(row.start, zone))}–${esc(fmtClock(row.start + row.minutes * MIN_MS, zone))} ${esc(safeZone(zone))} · ${row.minutes} min</span><span class="pub-sched-title">“${esc(networkTitle(network, row.episodeId, baseEpisode))}”${mine ? ' <span class="rz-status-pill" data-tone="accent">This episode</span>' : ''}${active ? ' <span class="rz-status-pill" data-tone="warning">Selected replacement</span>' : ''}<span class="pub-hint">${esc(fmtUtc(row.start))}</span></span></div><div class="pub-sched-actions"><button type="button" class="rz-btn rz-btn-secondary rz-btn-sm" data-replace-kind="override" data-replace-index="${i}" ${disabled} title="Replace this override with the selected episode">Replace…</button></div></li>`;
      }).join('')}</ul>` : '<p class="pub-hint">No one-time overrides.</p>'}</div>`);
      rows.push(`<div class="pub-sched-group"><h4>Weekly slots (${slots.length})</h4>${slots.length ? `<ul class="pub-sched-list">${slots.map((row, i) => {
        const mine = row.episodeId === episodeId;
        const active = state.replaceRef?.kind === 'slot' && state.replaceRef.index === i && state.replaceRef.stationId === station.id;
        return `<li class="pub-sched-row" data-current="${active ? 'true' : 'false'}"><div class="pub-sched-main"><span class="pub-sched-when">${esc(WEEKDAYS[row.day] || 'Day')} ${esc(row.start)}–${esc(minToHms(hmsToMin(row.start) + row.minutes))} ${esc(safeZone(zone))} · ${row.minutes} min</span><span class="pub-sched-title">“${esc(networkTitle(network, row.episodeId, baseEpisode))}” ${row.locked ? pillHtml('Locked', 'accent') : pillHtml('Unlocked', 'neutral')}${mine ? ' <span class="rz-status-pill" data-tone="accent">This episode</span>' : ''}${active ? ' <span class="rz-status-pill" data-tone="warning">Selected replacement</span>' : ''}</span></div><div class="pub-sched-actions"><button type="button" class="rz-btn rz-btn-secondary rz-btn-sm" data-replace-kind="slot" data-replace-index="${i}" ${disabled} title="Replace this weekly slot with the selected episode">Replace…</button></div></li>`;
      }).join('')}</ul>` : '<p class="pub-hint">No weekly slots.</p>'}</div>`);
    }
    existing.innerHTML = rows.join('');
  }

  // Pill
  const scheduleBlockers = plan.blockers.filter(b => b.section === 'schedule');
  let tone = 'success', label = 'Action ready';
  if (scheduleBlockers.length) { tone = 'danger'; label = `Needs attention · ${scheduleBlockers.length}`; }
  else if (!plan.ok && plan.blockers.length) { tone = 'warning'; label = 'Waiting on earlier steps'; }
  else if (plan.ok) { tone = 'success'; label = 'Action ready'; }
  setPill('pill-schedule', label, tone);
}

function populateZoneSelect(selected) {
  const sel = $('zoneSelect');
  if (!sel) return;
  if (sel.dataset.populated !== '1') {
    let zones = [];
    try { zones = Intl.supportedValuesOf('timeZone') || []; } catch { zones = []; }
    const all = [...new Set(['UTC', browserZone, ...zones])].sort((a, b) => (a === 'UTC' ? -1 : b === 'UTC' ? 1 : a.localeCompare(b)));
    sel.innerHTML = all.map(z => `<option value="${esc(z)}">${esc(z)}${z === browserZone ? ' (browser)' : ''}</option>`).join('');
    sel.dataset.populated = '1';
  }
  const wanted = safeZone(selected || browserZone);
  if (![...sel.options].some(o => o.value === wanted)) sel.add(new Option(wanted, wanted));
  sel.value = wanted;
}

// ---- Step 6
function renderConfirm(d, plan) {
  const { network, station, project, episodeId } = d;
  const summary = $('confirmSummary');
  const blockersHost = $('confirmBlockers');
  const publishBtn = $('publishBtn'), validateBtn = $('validateBtn'), reloadBtn = $('reloadBtn');
  const status = $('confirmStatus');
  const busy = state.inFlight;
  const busyOther = state.newStation.inFlight;

  if (summary) {
    const rows = [];
    rows.push(`<div class="pub-summary-block"><h3>Transaction</h3><dl class="pub-kv">
      <dt>Action</dt><dd>${esc(plan.actionLabel)}</dd>
      <dt>Publication</dt><dd>${plan.pinCut ? (plan.addedRow ? 'Pin this broadcast to the new cut' : 'Publish draft to rotation') : plan.previousCutId ? `Keep cut ${esc(plan.previousCutId)}` : 'Legacy · follow working copy'}</dd>
      <dt>Station</dt><dd>${station ? `${esc(station.number)} · ${esc(station.name)} ${station.enabled ? '' : '<span class="rz-status-pill" data-tone="warning">Disabled · off air</span>'}` : '<span class="pub-err">None selected</span>'}</dd>
      <dt>Episode</dt><dd>${episodeId ? `“${esc(plan.episodeTitle || d.baseEpisode?.title || episodeId)}” <code>${esc(episodeId)}</code>` : '<span class="pub-err">None</span>'}</dd>
      <dt>Network revision</dt><dd>${network ? `${esc(network.revision)} → ${esc(network.revision + 1)}` : '—'} <span class="pub-hint">(one atomic batch; 409 if the head moved)</span></dd>
    </dl></div>`);
    rows.push(`<div class="pub-summary-block"><h3>Atomic batch — ${plan.opLines.length} operation(s)</h3>${plan.opLines.length
      ? `<ul class="pub-ops">${plan.opLines.map(line => `<li><span class="pub-op-kind">${esc(line.kind)}</span><span>${esc(line.text)}</span></li>`).join('')}</ul>`
      : '<p class="pub-hint">No network changes are planned yet.</p>'}</div>`);
    // Preview airings
    const airBlock = plan.previewAirings
      ? `<div class="pub-summary-block"><h3>If you publish now — next airings on ${esc(station ? station.name : 'station')}</h3>${airingsListHtml({ ...plan.previewAirings, airings: [], upNext: plan.previewAirings.upNext }, plan.zone, episodeId, plan.previewAt, 'Off air.', 5)}<p class="pub-hint">Computed with the shared RizzTV scheduler from a draft copy of the saved station, starting ${esc(fmtClock(plan.previewAt, plan.zone))} ${esc(safeZone(plan.zone))}. ★ marks this episode.</p></div>`
      : '';
    rows.push(airBlock);
    summary.innerHTML = rows.join('');
  }

  if (blockersHost) {
    const bits = [];
    if (plan.blockers.length) {
      bits.push(`<ul class="pub-blocker-list" aria-label="Blockers">${plan.blockers.map(b => `<li>${esc(b.text)}${b.section && b.section !== 'confirm' ? ` <a href="#step-${b.section === 'schedule' ? 'schedule' : b.section === 'metadata' ? 'metadata' : b.section === 'station' ? 'station' : b.section === 'source' ? 'source' : b.section === 'readiness' ? 'readiness' : 'confirm'}">Fix</a>` : ''}</li>`).join('')}</ul>`);
    }
    if (plan.warnings.length) {
      bits.push(`<ul class="pub-blocker-list" aria-label="Warnings">${plan.warnings.map(w => `<li data-tone="warning">${esc(w.text)}</li>`).join('')}</ul>`);
    }
    if (!plan.blockers.length && !plan.warnings.length) bits.push('<p class="pub-ok-text">✓ No blockers or warnings. Ready to publish.</p>');
    blockersHost.innerHTML = bits.join('');
  }

  if (publishBtn) {
    publishBtn.disabled = busy || busyOther || !plan.ok;
    publishBtn.textContent = busy ? (state.busyLabel || 'Working…') : plan.pinCut ? 'Publish to RizzTV' : 'Save without publishing a cut';
    publishBtn.setAttribute('aria-busy', busy ? 'true' : 'false');
  }
  if (validateBtn) validateBtn.disabled = busy || busyOther || !plan.ok;
  if (reloadBtn) reloadBtn.disabled = busy || busyOther;

  if (status) {
    if (busy) { status.dataset.tone = ''; status.textContent = state.busyLabel || 'Working…'; }
    else if (state.error) { status.dataset.tone = 'danger'; status.textContent = state.error; }
    else { status.dataset.tone = ''; status.textContent = ''; }
  }

  // Conflict box
  const conflictBox = $('conflictBox');
  if (conflictBox) {
    const c = state.conflict;
    if (!c) { conflictBox.hidden = true; conflictBox.innerHTML = ''; }
    else {
      conflictBox.hidden = false;
      const head = c.reloadError ? `Network reload failed (${c.reloadError}); press “Reload network” before retrying.` : `The network was reloaded to revision ${c.headRevision}; your form entries were kept. Review updated conflicts and press Publish to retry.`;
      conflictBox.innerHTML = `<strong>Conflict (409) — nothing from your batch was applied</strong><span>Server message: “${esc(c.message)}” (you submitted against revision ${esc(c.submittedRevision)}).</span><span>${esc(head)} Confirmation checkboxes were cleared on purpose so you re-confirm against the new state.</span>${state.notice ? `<span>${esc(state.notice)}</span>` : ''}`;
    }
  }

  // Result box
  const resultBox = $('resultBox');
  if (resultBox) {
    const r = state.result;
    if (!r) { resultBox.hidden = true; resultBox.innerHTML = ''; }
    else {
      resultBox.hidden = false;
      resultBox.dataset.ok = r.ok ? 'true' : 'false';
      const verify = r.checks.map(c => `<li data-ok="${c.ok ? 'true' : 'false'}"><span class="pub-verify-mark" aria-hidden="true">${c.ok ? '✓' : '×'}</span><span>${esc(c.text)}</span></li>`).join('');
      const warnings = r.warnings.length ? `<ul class="pub-list">${r.warnings.map(w => `<li data-tone="warning">${esc(w)}</li>`).join('')}</ul>` : '';
      const failures = r.failures.length ? `<div class="pub-note" data-tone="danger"><strong>Readback did not confirm everything</strong><ul class="pub-list">${r.failures.map(f => `<li data-tone="danger">${esc(f)}</li>`).join('')}</ul><span>The save may still have been applied. Check Network → Programming and the station before retrying; do not assume it failed.</span></div>` : '';
      const mine = r.airings?.length
        ? airingsListHtml({ airings: r.airings, upNext: [] }, r.zone, r.episodeId, r.previewAt, '', 5)
        : `<p class="pub-hint">${esc(r.offAir || `No airing of “${r.episodeTitle}” is scheduled on ${r.stationName} in the next 30 days.`)}${!r.offAir && r.playlistPosition >= 0 ? ` It is in the playlist at position ${r.playlistPosition + 1} and plays when no timed slot wins.` : ''}</p>`;
      const upNext = r.upNext?.length
        ? `<div class="pub-summary-block"><h4>Up next on ${esc(r.stationNumber)} ${esc(r.stationName)}</h4>${airingsListHtml({ airings: [], upNext: r.upNext }, r.zone, r.episodeId, r.previewAt, '', 4)}</div>`
        : '';
      const guideHref = `/watch.html?stationId=${encodeURIComponent(r.stationId)}&guide=1`;
      const controlScheduleHref = manualCtxHref('/control.html', { episodeId: r.episodeId, stationId: r.stationId }, 'programming');
      const watchHref = `/watch.html?stationId=${encodeURIComponent(r.stationId)}`;
      const networkHref = manualCtxHref('/network.html', { stationId: r.stationId, episodeId: r.episodeId }, 'programming');
      const universeHref = manualCtxHref('/universe.html', {});
      const createHref = manualCtxHref('/create.html', { project: state.project?.id || state.bootstrap.projectId || '', episodeId: r.episodeId });
      const facts = [];
      if (r.action === 'playlist') facts.push(`Playlist: ${r.playlistPosition >= 0 ? `position ${r.playlistPosition + 1} of ${r.playlistLength}` : 'not a member'} (playlist member — loops on air when no timed slot wins).`);
      if (r.action === 'override' && r.addedRow) facts.push(`One-time override: ${fmtAirZ(r.addedRow.start, r.zone)} for ${r.addedRow.minutes} min (epoch ${r.addedRow.start} ms)${r.removedCount ? `, replaced ${r.removedCount} existing item(s)` : ''}.`);
      if (r.action === 'recurring' && r.addedRow) facts.push(`Weekly slot: every ${WEEKDAYS[r.addedRow.day]} at ${r.addedRow.start} ${r.zone} for ${r.addedRow.minutes} min${r.addedRow.locked ? ' (locked)' : ''}${r.removedCount ? `, replaced ${r.removedCount} existing slot(s)` : ''}.`);
      if (r.action === 'take') facts.push(`Take now: station clock restarted at ${fmtAirZ(r.takeStart, r.zone)}${r.takeUntil ? `; take priority until ${fmtAirZ(r.takeUntil, r.zone)}` : '; playlist loop now starts with this episode'}.`);
      resultBox.innerHTML = `
        <h3 id="resultHeading" tabindex="-1">${r.ok ? '✓ Published to RizzTV' : 'Saved — readback needs attention'}</h3>
        <p><strong>${esc(r.actionLabel)}</strong> on ${esc(r.stationNumber)} ${esc(r.stationName)}${r.stationEnabled ? '' : ' (station disabled — off air)'} · network revision ${esc(r.revisionBefore)} → ${esc(r.revisionAfter)} · verified ${esc(fmtBrowser(r.at))}</p>
        ${failures}
        <div><h4>Authoritative readback checks</h4><ul class="pub-verify">${verify}</ul></div>
        ${warnings}
        ${facts.length ? `<ul class="pub-list">${facts.map(f => `<li data-tone="ok">${esc(f)}</li>`).join('')}</ul>` : ''}
        <div class="pub-summary-block"><h4>Next airings of “${esc(r.episodeTitle)}” on ${esc(r.stationNumber)} ${esc(r.stationName)}</h4>${mine}<p class="pub-hint">Times in ${esc(safeZone(r.zone))}. Read back from the live network after saving.</p></div>
        ${upNext}
        <div class="pub-callout"><strong>What airs next</strong><p>“${esc(r.episodeTitle)}” · ${r.cutId ? `Published cut <code>${esc(r.cutId)}</code>. Later edits stay in the working copy until published.` : 'Legacy schedule. Changes to the working copy affect future airings.'}</p></div>
        <div class="pub-result-actions">
          <a class="rz-btn rz-btn-primary" href="${esc(guideHref)}" title="Open Watch tuned to this station with the full program guide expanded.">Open program guide at this placement</a>
          <a class="rz-btn rz-btn-secondary" href="${esc(watchHref)}">View channel in Watch</a>
          <a class="rz-btn rz-btn-ghost" href="${esc(controlScheduleHref)}">Control room schedule editor</a>
          <a class="rz-btn rz-btn-ghost" href="${esc(networkHref)}">Network programming</a>
          <a class="rz-btn rz-btn-ghost" href="${esc(universeHref)}">Universe</a>
          <a class="rz-btn rz-btn-ghost" href="${esc(createHref)}">Open in Create with Director</a>
        </div>
        <p class="pub-hint">Guide note: the Watch link opens tuned to ${esc(r.stationNumber)} ${esc(r.stationName)} with the full schedule grid expanded. Use the Control room schedule editor for weekly/override details, or Network programming for the station-wide view.</p>
      `;
    }
  }

  // Pill
  let tone = 'neutral', label = 'Not ready';
  if (busy) { tone = 'info'; label = 'Working…'; }
  else if (plan.ok && !plan.warnings.length) { tone = 'success'; label = 'Ready to publish'; }
  else if (plan.ok) { tone = 'warning'; label = `Ready · ${plan.warnings.length} warning(s)`; }
  else if (plan.blockers.length) { tone = 'danger'; label = `Blocked · ${plan.blockers.length}`; }
  setPill('pill-confirm', label, tone);
}

// Manual URL builder used inside result links so they point at the published station/episode
// even when the shared shell is not present.
function manualCtxHref(path, params = {}, hash = '') {
  const url = new URL(path, location.origin);
  for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, String(v));
  if (!url.searchParams.has('project') && state.project?.id) url.searchParams.set('project', state.project.id);
  if (hash) url.hash = hash;
  return url.pathname + url.search + url.hash;
}

// ---------------------------------------------------------------------------
// Chooser / fatal states
// ---------------------------------------------------------------------------
function shortTime(ms) {
  try { return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms)); } catch { return ''; }
}
function renderChooser() {
  const host = $('chooser');
  if (!host) return;
  const projects = state.allProjects || [];
  const episodes = state.network?.episodes || [];
  const withEp = projects.filter(p => p.episodeId);
  const without = projects.filter(p => !p.episodeId);
  const ret = state.bootstrap.returnTo ? `&return=${enc(state.bootstrap.returnTo)}` : '';
  host.innerHTML = `
    ${state.projectError ? `<div class="pub-note" data-tone="danger"><strong>Production not found</strong><span>${esc(state.projectError)}</span></div>` : ''}
    <section class="rz-card pub-step" aria-labelledby="chooseTitle">
      <div class="pub-step-head"><div><h2 id="chooseTitle">Choose a production to publish</h2><p class="pub-step-sub">Pick a creative production with a produced episode, or open a network episode directly. You can also open Publish from Create or Network for any specific item.</p></div></div>
      <div class="pub-step-body">
        ${withEp.length
          ? `<h3 class="pub-subhead">Creative productions with a produced episode</h3><div class="pub-chooser-grid">${withEp.map(p => `<a class="pub-choice" href="/publish.html?project=${enc(p.id)}&episodeId=${enc(p.episodeId)}${ret}"><strong>${esc(p.title || 'Untitled production')}</strong><span>Episode <code>${esc(p.episodeId)}</code></span><span>Status ${esc(p.status)} · ${esc(p.mode)} · updated ${esc(shortTime(p.updatedAt))}</span><span class="rz-status-pill" data-tone="accent">Open publish workflow →</span></a>`).join('')}</div>`
          : `<div class="pub-empty"><strong>No creative production with a produced episode yet</strong><p>Finish a production in Create with Director. When it completes, use its Publish button or come back here.</p><div class="rz-toolbar"><a class="rz-btn rz-btn-primary" href="/create.html">Open Create with Director</a><a class="rz-btn rz-btn-secondary" href="/produce.html">Open TV Producer</a></div></div>`}
        ${without.length ? `<p class="pub-hint">${without.length} other project(s) have no produced episode yet: ${esc(without.slice(0, 5).map(p => p.title || p.id).join(', '))}${without.length > 5 ? ', …' : ''}.</p>` : ''}
        <h3 class="pub-subhead">Open a network episode directly</h3>
        <form id="chooserForm" class="pub-choice-pick">
          <label class="rz-field"><span class="pub-label">Network episode</span><select id="chooserEpisode" class="rz-select" required ${episodes.length ? '' : 'disabled'}>${episodes.map(e => `<option value="${esc(e.id)}">${esc(e.title)} · ${esc(e.id)}</option>`).join('')}</select></label>
          <button type="submit" class="rz-btn rz-btn-secondary" ${episodes.length ? '' : 'disabled'}>Open publish workflow</button>
        </form>
        <p class="pub-hint">An episode opened without a creative project can still be added to a station playlist, played next or scheduled. Render and export status is only shown when a creative project is linked.</p>
        <div class="rz-toolbar"><a class="rz-btn rz-btn-ghost" href="/network.html#programming">Network programming</a><a class="rz-btn rz-btn-ghost" href="/create.html">Create with Director</a></div>
      </div>
    </section>`;
  const form = $('chooserForm');
  if (form) form.addEventListener('submit', event => {
    event.preventDefault();
    const id = $('chooserEpisode')?.value;
    if (id) location.assign(`/publish.html?episodeId=${enc(id)}${ret}`);
  });
}
function renderFatal() {
  const host = $('chooser');
  if ($('loadingState')) $('loadingState').hidden = true;
  if ($('workflow')) $('workflow').hidden = true;
  if (host) {
    host.hidden = false;
    host.innerHTML = `<div class="pub-empty" role="alert"><strong>Publish is unavailable right now</strong><p>${esc(state.loadError || 'Unknown error')}</p><div class="rz-toolbar"><button type="button" class="rz-btn rz-btn-primary" id="retryLoad">Retry</button><a class="rz-btn rz-btn-secondary" href="/network.html#programming">Open Network</a><a class="rz-btn rz-btn-ghost" href="/create.html">Open Create</a></div></div>`;
    $('retryLoad')?.addEventListener('click', () => location.reload());
  }
}

// ---------------------------------------------------------------------------
// Mount + event wiring
// ---------------------------------------------------------------------------
function mountWorkflow() {
  if (mounted) return;
  mounted = true;
  const host = $('workflow');
  if (!host) return;
  host.innerHTML = `
    <nav class="pub-steps" id="stepper" aria-label="Publish workflow steps">
      ${STEPS.map(([key, label], i) => `<a class="pub-step-link" data-step="${key}" href="#step-${key}"><span class="pub-step-index" aria-hidden="true">${i + 1}</span><span class="pub-step-label">${esc(label)}</span><span class="pub-step-state" aria-hidden="true"></span></a>`).join('')}
    </nav>
    <div class="pub-layout">
      <div class="pub-main">
        <section class="rz-card pub-step" id="step-source" aria-labelledby="h-source" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">1</span>
            <div><h2 id="h-source">Source &amp; version</h2><p class="pub-step-sub">What will be published, and whether it matches the live network copy.</p></div>
            <span class="rz-status-pill" id="pill-source" data-tone="neutral">Loading</span>
          </header>
          <div id="episodeVersions" class="pub-step-body">
            <div id="cutStatus" class="pub-callout"></div>
            <div id="cutNotice" role="status"></div>
            <details id="cutHistory" hidden><summary id="cutCount"></summary><ol id="cutList"></ol></details>
            <label class="rz-field pub-field"><span class="pub-label">Version for Step 6</span>
              <select id="cutMode" class="rz-select">
                <option value="pin">Publish and pin working copy (default)</option>
                <option value="legacy">Schedule only · keep existing cut or legacy working copy</option>
              </select>
            </label>
          </div>
          <div id="sourceBody" class="pub-step-body"></div>
        </section>

        <section class="rz-card pub-step" id="step-station" aria-labelledby="h-station" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">2</span>
            <div><h2 id="h-station">Station &amp; series</h2><p class="pub-step-sub">Pick where it airs, create a station inline, and see how series grouping is handled.</p></div>
            <span class="rz-status-pill" id="pill-station" data-tone="neutral">Loading</span>
          </header>
          <div class="pub-step-body">
            <div class="rz-grid-2">
              <label class="rz-field pub-field">
                <span class="pub-label">Destination station</span>
                <select id="stationSelect" class="rz-select"></select>
                <span class="pub-hint">Stations come from the authoritative network. Enabled and disabled stations are labeled; scheduling to a disabled station is allowed into inventory/schedule but warns that it is off air.</span>
              </label>
              <div id="stationFacts" class="pub-station-facts" aria-live="polite"></div>
            </div>
            <div id="stationWarn"></div>

            <details class="pub-details" id="createStationDetails">
              <summary id="createStationSummary">+ Create a new station…</summary>
              <form id="createStationForm" class="pub-subform" novalidate>
                <p class="pub-hint">Creates a real station immediately with <code>station.save</code> and reads it back from <code>/api/tv</code>. Required by the network: unique number, name, logo, accent, enabled flag, clock anchor (start) and playlist.</p>
                <div class="rz-grid-2">
                  <label class="rz-field"><span class="pub-label">Station name</span><input id="nsName" class="rz-input" maxlength="64" required autocomplete="off" aria-describedby="nsNameErr"><span class="pub-err" id="nsNameErr" role="alert"></span></label>
                  <label class="rz-field"><span class="pub-label">Channel number (unique)</span><input id="nsNumber" class="rz-input" maxlength="12" required autocomplete="off" inputmode="numeric" placeholder="e.g. 12" aria-describedby="nsNumberErr"><span class="pub-err" id="nsNumberErr" role="alert"></span></label>
                  <label class="rz-field"><span class="pub-label">Logo bug (1–16 characters)</span><input id="nsLogo" class="rz-input" maxlength="16" required autocomplete="off" placeholder="e.g. NW" aria-describedby="nsLogoErr"><span class="pub-err" id="nsLogoErr" role="alert"></span></label>
                  <div class="rz-field"><span class="pub-label" id="nsAccentLabel">Accent color (six-digit hex)</span><span class="pub-color-row"><input id="nsAccent" class="pub-color" type="color" value="#f5b942" aria-label="Accent color picker"><input id="nsAccentText" class="rz-input pub-mono" maxlength="7" value="#f5b942" spellcheck="false" aria-labelledby="nsAccentLabel" aria-describedby="nsAccentErr"></span><span class="pub-err" id="nsAccentErr" role="alert"></span></div>
                  <label class="rz-field"><span class="pub-label">Station clock anchor (start, browser local time)</span><input id="nsStart" class="rz-input" type="datetime-local" step="1" required aria-describedby="nsStartErr"><span class="pub-hint">Anchors the playlist loop and when the station goes on air. Defaults to now.</span><span class="pub-err" id="nsStartErr" role="alert"></span></label>
                  <label class="rz-field"><span class="pub-label">Station ID (optional)</span><input id="nsId" class="rz-input pub-mono" maxlength="96" autocomplete="off" placeholder="auto from name" spellcheck="false" aria-describedby="nsIdHint nsIdErr"><span class="pub-hint" id="nsIdHint">Leave blank to generate a unique slug from the name.</span><span class="pub-err" id="nsIdErr" role="alert"></span></label>
                </div>
                <div class="pub-checks">
                  <label class="pub-check"><input id="nsEnabled" type="checkbox" checked><span>Station enabled (on air). Uncheck to create it off air; nothing airs until it is enabled.</span></label>
                  <label class="pub-check"><input id="nsInclude" type="checkbox"><span>Seed the new station's playlist with <strong id="nsIncludeTitle">this episode</strong> <em>(optional — Step 5 can add it as a playlist member instead)</em></span></label>
                </div>
                <p class="pub-hint" id="nsWarn" hidden></p>
                <div class="rz-toolbar">
                  <button type="submit" class="rz-btn rz-btn-primary" id="nsSubmit">Create station</button>
                  <button type="button" class="rz-btn rz-btn-ghost" id="nsCancel">Cancel</button>
                </div>
                <div id="nsStatus" class="pub-inline-status" role="status" aria-live="polite"></div>
              </form>
            </details>

            <div class="pub-series">
              <label class="rz-field pub-field">
                <span class="pub-label">Series / collection label <span class="pub-optional">(optional — not stored separately)</span></span>
                <span class="pub-inline-row">
                  <input id="seriesLabel" class="rz-input" maxlength="60" placeholder="e.g. Lantern Bay Stories" autocomplete="off" aria-describedby="seriesStatus">
                  <button type="button" class="rz-btn rz-btn-secondary" id="seriesApply">Use as episode title prefix</button>
                </span>
              </label>
              <div id="seriesStatus" class="pub-hint" role="status" aria-live="polite"></div>
              <p class="pub-hint">This shortcut only edits the title draft. <a href="#series-editor">Edit series metadata separately</a>.</p>
            </div>
          </div>
        </section>

        <section class="rz-card pub-step" id="step-metadata" aria-labelledby="h-metadata" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">3</span>
            <div><h2 id="h-metadata">Metadata &amp; branding</h2><p class="pub-step-sub">Check the broadcast frame, station branding and the editable episode title.</p></div>
            <span class="rz-status-pill" id="pill-metadata" data-tone="neutral">Loading</span>
          </header>
          <div class="pub-step-body">
            <div class="pub-preview-grid">
              <div class="pub-preview">
                <h3 class="pub-subhead">Broadcast frame preview</h3>
                <div class="pub-frame"><img id="frameImg" alt="" hidden><div id="frameFallback" class="pub-frame-empty">No frame preview available yet.</div></div>
                <p class="pub-hint" id="frameCaption"></p>
              </div>
              <div class="pub-brand">
                <h3 class="pub-subhead">Station branding</h3>
                <div class="pub-brand-card" id="brandCard" data-offair="false"><p class="pub-hint">Select a station in Step 2.</p></div>
                <p class="pub-hint" id="brandCaption"></p>
              </div>
            </div>
            <div class="pub-meta-form">
              <label class="rz-field pub-field">
                <span class="pub-label">Episode title <span class="pub-optional">(saved on publish via episode.save)</span></span>
                <input id="metaTitle" class="rz-input" maxlength="120" autocomplete="off" aria-describedby="metaTitleHint metaTitleErr">
                <span class="pub-hint" id="metaTitleHint"></span>
                <span class="pub-err" id="metaTitleErr" role="alert"></span>
              </label>
              <div class="rz-field pub-field">
                <span class="pub-label">Synopsis / description <span class="rz-status-pill" data-tone="neutral">Read-only</span></span>
                <div class="pub-synopsis" id="metaSynopsis" aria-readonly="true" aria-describedby="metaSynopsisHint"></div>
                <span class="pub-hint" id="metaSynopsisHint">RizzTV network episodes do not store a description or synopsis field, so it cannot be edited or saved here (unknown fields are dropped by the server). Review it read-only and edit story metadata in Create or Producer.</span>
              </div>
              <div class="pub-facts" id="metaFacts"></div>
              <div class="rz-toolbar">
                <a class="rz-btn rz-btn-ghost" id="producerLink" href="/produce.html">Open in Producer (full metadata)</a>
                <a class="rz-btn rz-btn-ghost" id="createLink" href="/create.html">Open creative project</a>
              </div>
              <p class="pub-hint">Renaming updates the working copy and preserves all other fields. Choose “Publish and pin” in Step 1 to include the new title in the cut that airs.</p>
            </div>
          </div>
        </section>

        <section class="rz-card pub-step" id="step-readiness" aria-labelledby="h-readiness" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">4</span>
            <div><h2 id="h-readiness">Readiness preflight</h2><p class="pub-step-sub">Broadcastability, station state, render/export status and blockers — checked with the same rules the server enforces.</p></div>
            <span class="rz-status-pill" id="pill-readiness" data-tone="neutral">Loading</span>
          </header>
          <div id="readinessBody" class="pub-step-body"></div>
        </section>

        <section class="rz-card pub-step" id="step-schedule" aria-labelledby="h-schedule" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">5</span>
            <div><h2 id="h-schedule">Scheduling action</h2><p class="pub-step-sub">Pick one real action: playlist membership, play next, a one-time override, a recurring weekly slot, or replace an existing scheduled item.</p></div>
            <span class="rz-status-pill" id="pill-schedule" data-tone="neutral">Loading</span>
          </header>
          <div class="pub-step-body">
            <div id="scheduleSummary" class="pub-sched-summary"></div>
            <div class="pub-zone">
              <label class="rz-field" id="zoneSelectWrap">
                <span class="pub-label">Time zone for new programming on this station</span>
                <select id="zoneSelect" class="rz-select"></select>
                <span class="pub-hint">Used as the station's programming time zone when this station has none yet. Date/time and weekly start times below are interpreted in this zone, so you can enter station-local time instead of UTC.</span>
              </label>
              <p class="pub-hint" id="zoneReadonly" hidden></p>
            </div>

            <fieldset class="pub-actions">
              <legend class="pub-legend">Choose one action</legend>
              <div class="pub-action-list">
                <label class="pub-action">
                  <input type="radio" name="pubAction" value="playlist">
                  <span class="pub-action-text"><span class="pub-action-title">Add to rotation <span class="pub-optional">(playlist member)</span></span><span class="pub-action-desc">Appends the episode to the station playlist if it isn’t already there. <strong>Playlist member — loops on air when no timed slot wins.</strong> Not a timed reservation; in RizzTV, rotation and playlist are the same list.</span><span class="pub-action-meta" id="actionMeta-playlist"></span></span>
                </label>
                <label class="pub-action">
                  <input type="radio" name="pubAction" value="take">
                  <span class="pub-action-text"><span class="pub-action-title">Play next <span class="pub-optional">(take over now)</span></span><span class="pub-action-desc">Interrupts the current broadcast: moves the episode to the front of the playlist and restarts the station clock. With programming, take priority lasts until the episode ends.</span><span class="pub-action-meta" id="actionMeta-take"></span></span>
                </label>
                <label class="pub-action">
                  <input type="radio" name="pubAction" value="override">
                  <span class="pub-action-text"><span class="pub-action-title">Schedule at a date &amp; time <span class="pub-optional">(one-time override)</span></span><span class="pub-action-desc">Airs one block at an exact moment, entered in the station's time zone and stored as epoch milliseconds. Beats ordinary weekly slots; locked weekly slots still win.</span><span class="pub-action-meta" id="actionMeta-override"></span></span>
                </label>
                <label class="pub-action">
                  <input type="radio" name="pubAction" value="recurring">
                  <span class="pub-action-text"><span class="pub-action-title">Schedule as a recurring episode <span class="pub-optional">(weekly slot)</span></span><span class="pub-action-desc">Airs every week on the chosen local day and start time in the station's time zone. Conflicts with existing slots are explained; locked slots are never overwritten silently.</span><span class="pub-action-meta" id="actionMeta-recurring"></span></span>
                </label>
              </div>
            </fieldset>

            <div id="replaceNotice" class="pub-replace-notice" tabindex="-1" hidden></div>

            <div class="pub-action-panel" data-panel="playlist" id="panel-playlist" hidden>
              <h3>Add to rotation (playlist member)</h3>
              <p id="playlistInfo"></p>
              <p class="pub-hint">Result is confirmed after saving by reading the station playlist back from /api/tv. Playlist membership never removes or reorders existing entries.</p>
            </div>

            <div class="pub-action-panel" data-panel="take" id="panel-take" hidden>
              <h3>Play next (take over now)</h3>
              <p id="takeInfo"></p>
              <label class="pub-check"><input id="takeAck" type="checkbox"><span id="takeAckText">Confirm: interrupt the current broadcast and play this episode next.</span></label>
              <p class="pub-hint">The <code>station.take</code> operation is separate from scheduling: it is a live takeover, not a reservation.</p>
            </div>

            <div class="pub-action-panel" data-panel="override" id="panel-override" hidden>
              <h3>Schedule at a specific date &amp; time (one-time override)</h3>
              <div class="rz-grid-3">
                <label class="rz-field"><span class="pub-label">Air date (station time zone)</span><input id="ovDate" class="rz-input" type="date" required></label>
                <label class="rz-field"><span class="pub-label">Air time (24h, station time zone)</span><input id="ovTime" class="rz-input" type="time" required></label>
                <label class="rz-field"><span class="pub-label">Duration (whole minutes, 1–1440)</span><input id="ovMinutes" class="rz-input" type="number" min="1" max="1440" step="1" inputmode="numeric" required></label>
              </div>
              <div id="ovComputed" class="pub-computed" aria-live="polite"></div>
              <div id="ovConflicts" class="pub-conflict" role="status" aria-live="polite"></div>
              <label class="pub-check" id="ovAckWrap" hidden><input id="ovAck" type="checkbox"><span id="ovAckText"></span></label>
              <p class="pub-hint">Stored in <code>station.programming.overrides</code> as <code>{start: epoch ms, minutes, episodeId}</code>. Existing slots, overrides and the station time zone are preserved; overlapping overrides require the confirmation above.</p>
            </div>

            <div class="pub-action-panel" data-panel="recurring" id="panel-recurring" hidden>
              <h3>Schedule as a recurring weekly episode</h3>
              <div class="rz-grid-3">
                <label class="rz-field"><span class="pub-label">Day of week (station time zone)</span><select id="rcDay" class="rz-select"><option value="0">Sunday</option><option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option><option value="6">Saturday</option></select></label>
                <label class="rz-field"><span class="pub-label">Start time (24h HH:MM, station time zone)</span><input id="rcStart" class="rz-input" type="time" required></label>
                <label class="rz-field"><span class="pub-label">Duration (whole minutes, 1–1440)</span><input id="rcMinutes" class="rz-input" type="number" min="1" max="1440" step="1" inputmode="numeric" required></label>
              </div>
              <label class="pub-check"><input id="rcLocked" type="checkbox"><span>Lock this weekly slot (protects it from one-time overrides; take now still outranks locks)</span></label>
              <div id="rcComputed" class="pub-computed" aria-live="polite"></div>
              <div id="rcConflicts" class="pub-conflict" role="status" aria-live="polite"></div>
              <label class="pub-check" id="rcAckWrap" hidden><input id="rcAck" type="checkbox"><span id="rcAckText"></span></label>
              <label class="pub-check" id="rcLockedAckWrap" hidden><input id="rcLockedAck" type="checkbox"><span id="rcLockedAckText"></span></label>
              <p class="pub-hint">Stored in <code>station.programming.slots</code> as <code>{day, start: "HH:MM", minutes, episodeId, locked}</code>. Existing slots, overrides and the time zone are preserved.</p>
            </div>

            <div class="pub-existing" id="existingSchedule"></div>
          </div>
        </section>
      </div>

      <aside class="pub-aside" aria-label="Confirm and publish">
        <section class="rz-card pub-step pub-confirm" id="step-confirm" aria-labelledby="h-confirm" tabindex="-1">
          <header class="pub-step-head">
            <span class="pub-step-num" aria-hidden="true">6</span>
            <div><h2 id="h-confirm">Confirm &amp; publish</h2><p class="pub-step-sub">One atomic network transaction. Nothing is saved until you press Publish.</p></div>
            <span class="rz-status-pill" id="pill-confirm" data-tone="neutral">Loading</span>
          </header>
          <div class="pub-step-body">
            <div id="confirmSummary" class="pub-summary"></div>
            <div id="confirmBlockers" class="pub-blockers"></div>
            <div class="pub-confirm-actions">
              <button type="button" id="publishBtn" class="rz-btn rz-btn-primary pub-publish-btn" disabled>Publish to RizzTV</button>
              <div class="pub-confirm-sub">
                <button type="button" id="validateBtn" class="rz-btn rz-btn-secondary rz-btn-sm" disabled>Validate only (no save)</button>
                <button type="button" id="reloadBtn" class="rz-btn rz-btn-ghost rz-btn-sm">Reload network</button>
              </div>
            </div>
            <div id="confirmStatus" class="pub-inline-status" role="status" aria-live="polite" tabindex="-1"></div>
            <div id="conflictBox" class="pub-conflict-box" role="alert" tabindex="-1" hidden></div>
            <div id="resultBox" class="pub-result" tabindex="-1" hidden></div>
          </div>
        </section>
      </aside>
    </div>`;
  syncInitialInputs();
  bindWorkflowEvents();
}
function syncInitialInputs() {
  const ns = state.newStation;
  if (!ns.startLocal) ns.startLocal = toLocalInput(Date.now());
  resetNewStationInputs();
  const title = $('metaTitle');
  if (title) title.value = state.titleDraft;
  syncOverrideInputs();
  syncRecurringInputs();
  const series = $('seriesLabel');
  if (series) series.value = state.seriesLabel;
}

function bindWorkflowEvents() {
  $('cutMode').addEventListener('change', event => {
    state.pinCut = event.target.value === 'pin';
    clearAcks();
    state.takeAck = false;
    refresh();
  });
  $('episodeVersions').addEventListener('click', event => {
    const button = event.target.closest('[data-cut-action]');
    if (button) manageCut(button.dataset.cutAction, button.dataset.cutId || undefined);
  });
  const stationSelect = $('stationSelect');
  stationSelect?.addEventListener('change', () => { if (stationSelect.value) onStationChange(stationSelect.value); });

  // Action radios + acks
  document.querySelectorAll('input[name="pubAction"]').forEach(radio => radio.addEventListener('change', () => {
    if (!radio.checked) return;
    state.action = radio.value;
    if (state.replaceRef && ((radio.value === 'override' && state.replaceRef.kind !== 'override') || (radio.value === 'recurring' && state.replaceRef.kind !== 'slot') || (radio.value !== 'override' && radio.value !== 'recurring'))) state.replaceRef = null;
    clearAcks();
    if (radio.value !== 'take') state.takeAck = false;
    state.error = ''; state.conflict = null; state.result = null;
    refresh();
  }));
  $('takeAck')?.addEventListener('change', event => { state.takeAck = event.target.checked; state.error = ''; refresh(); });
  $('ovAck')?.addEventListener('change', event => { state.override.replaceAck = event.target.checked; refresh(); });
  $('rcAck')?.addEventListener('change', event => { state.recurring.replaceAck = event.target.checked; refresh(); });
  $('rcLockedAck')?.addEventListener('change', event => { state.recurring.lockedAck = event.target.checked; refresh(); });

  // Override inputs
  const ovSync = () => {
    state.override.date = $('ovDate').value;
    state.override.time = $('ovTime').value;
    state.override.minutes = $('ovMinutes').value;
    state.error = ''; state.conflict = null;
    refresh();
  };
  for (const id of ['ovDate', 'ovTime', 'ovMinutes']) $(id)?.addEventListener('input', ovSync);

  // Recurring inputs
  const rcSync = () => {
    state.recurring.day = Number($('rcDay').value);
    state.recurring.start = $('rcStart').value.slice(0, 5);
    state.recurring.minutes = $('rcMinutes').value;
    state.recurring.locked = $('rcLocked').checked;
    state.error = ''; state.conflict = null;
    refresh();
  };
  for (const id of ['rcDay', 'rcStart', 'rcMinutes', 'rcLocked']) $(id)?.addEventListener(id === 'rcDay' ? 'change' : 'input', rcSync);
  $('rcLocked')?.addEventListener('change', rcSync);

  // Zone (only meaningful when the station has no programming)
  $('zoneSelect')?.addEventListener('change', event => {
    state.zone = event.target.value;
    refresh();
  });

  // Replace buttons (delegated)
  $('existingSchedule')?.addEventListener('click', event => {
    const btn = event.target.closest?.('[data-replace-kind]');
    if (!btn || btn.disabled) return;
    startReplace(btn.dataset.replaceKind, Number(btn.dataset.replaceIndex));
  });
  $('replaceNotice')?.addEventListener('click', event => {
    if (event.target.closest?.('#replaceCancel')) clearReplace();
  });

  // Title + series
  $('metaTitle')?.addEventListener('input', event => {
    state.titleDraft = event.target.value;
    state.error = ''; state.conflict = null; state.result = null;
    refresh();
  });
  $('seriesLabel')?.addEventListener('input', event => { state.seriesLabel = event.target.value; refresh(); });
  $('seriesApply')?.addEventListener('click', applySeriesPrefix);

  // Inline station creation
  $('createStationDetails')?.addEventListener('toggle', () => {
    if ($('createStationDetails').open) { if (!$('nsStart').value) { state.newStation.startLocal = toLocalInput(Date.now()); $('nsStart').value = state.newStation.startLocal; } state.newStation.showErrors = false; state.newStation.error = ''; }
    refresh();
  });
  const nsFields = [
    ['nsName', 'name', 'name'], ['nsNumber', 'number', 'number'], ['nsLogo', 'logo', 'logo'], ['nsId', 'id', 'id'], ['nsStart', 'startLocal', 'start'],
  ];
  for (const [id, key, errKey] of nsFields) {
    $(id)?.addEventListener('input', event => {
      state.newStation[key] = event.target.value;
      if (state.newStation.errors[errKey]) {
        delete state.newStation.errors[errKey];
        const errEl = $({ name: 'nsNameErr', number: 'nsNumberErr', logo: 'nsLogoErr', start: 'nsStartErr', id: 'nsIdErr' }[errKey]);
        if (errEl) errEl.textContent = '';
        event.target.setAttribute('aria-invalid', 'false');
      }
      state.newStation.error = '';
      refresh();
    });
  }
  $('nsAccent')?.addEventListener('input', event => {
    state.newStation.accent = event.target.value;
    $('nsAccentText').value = event.target.value;
    delete state.newStation.errors.accent;
    refresh();
  });
  $('nsAccentText')?.addEventListener('input', event => {
    state.newStation.accent = event.target.value;
    if (/^#[0-9a-f]{6}$/i.test(event.target.value.trim())) $('nsAccent').value = event.target.value.trim().toLowerCase();
    delete state.newStation.errors.accent;
    state.newStation.error = '';
    refresh();
  });
  $('nsEnabled')?.addEventListener('change', event => { state.newStation.enabled = event.target.checked; state.newStation.error = ''; refresh(); });
  $('nsInclude')?.addEventListener('change', event => { state.newStation.includeEpisode = event.target.checked; state.newStation.error = ''; refresh(); });
  $('createStationForm')?.addEventListener('submit', createStation);
  $('nsCancel')?.addEventListener('click', () => {
    const details = $('createStationDetails');
    if (details) details.open = false;
    state.newStation.error = '';
    showNewStationErrors({});
    refresh();
  });

  // Confirm actions
  $('publishBtn')?.addEventListener('click', publish);
  $('validateBtn')?.addEventListener('click', validateOnly);
  $('reloadBtn')?.addEventListener('click', reloadAll);

  // Choose-another-production buttons rendered inside step 1
  $('sourceBody')?.addEventListener('click', event => {
    if (event.target.closest?.('[data-choose-production]')) chooseProduction();
  });
}
async function chooseProduction() {
  if (!state.allProjects?.length) {
    try {
      const data = await fetchJson('/api/creative/projects');
      state.allProjects = Array.isArray(data?.projects) ? data.projects : [];
    } catch { /* chooser still lists network episodes */ }
  }
  state.mode = 'chooser';
  $('workflow').hidden = true;
  $('chooser').hidden = false;
  renderBanner();
  renderChooser();
  focusEl('rz-main-target');
}

// ---------------------------------------------------------------------------
// Master refresh
// ---------------------------------------------------------------------------
function refresh() {
  if (state.mode === 'booting') return;
  renderBanner();
  if (state.mode === 'fatal') { renderFatal(); return; }
  if (state.mode === 'chooser') {
    if ($('loadingState')) $('loadingState').hidden = true;
    if ($('workflow')) $('workflow').hidden = true;
    if ($('chooser')) $('chooser').hidden = false;
    renderChooser();
    return;
  }
  if (!mounted) return;
  if ($('loadingState')) $('loadingState').hidden = true;
  if ($('chooser')) $('chooser').hidden = true;
  if ($('workflow')) $('workflow').hidden = false;
  renderHeader();
  syncShellContext();
  const d = derive();
  syncContext(d);
  const plan = computePlan(d);
  state.plan = plan;
  renderStationOptions();
  renderSource(d, plan);
  renderStation(d, plan);
  renderMetadata(d, plan);
  renderReadiness(d, plan);
  renderSchedule(d, plan);
  renderConfirm(d, plan);
}
function renderStationOptions() {
  const sel = $('stationSelect');
  const net = state.network;
  if (!sel || !net) return;
  const sig = (net.stations || []).map(s => `${s.id}:${s.number}:${s.name}:${s.enabled ? 1 : 0}`).join('|');
  if (sel.dataset.sig !== sig) {
    sel.innerHTML = net.stations?.length
      ? net.stations.map(s => `<option value="${esc(s.id)}">${esc(s.number)} · ${esc(s.name)} — ${s.enabled ? 'Enabled' : 'Disabled (off air)'}</option>`).join('')
      : '<option value="">No stations yet — create one below</option>';
    sel.dataset.sig = sig;
  }
  sel.value = net.stations?.some(s => s.id === state.stationId) ? state.stationId : '';
  sel.disabled = !net.stations?.length || state.inFlight || state.newStation.inFlight;
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
function initSelections() {
  const net = state.network;
  state.stationId = pickDefaultStation(net, state.episodeId, state.bootstrap.stationId);
  state.prevStationId = state.stationId;
  state.zone = browserZone;
  const live = state.episodeId ? net.episodes?.find(e => e.id === state.episodeId) : null;
  const projEp = state.project?.episode && state.project.episode.id === state.episodeId ? state.project.episode : null;
  state.titleDraft = live?.title || projEp?.title || '';
  state.titleBaseline = state.titleDraft;
  const station = net.stations?.find(s => s.id === state.stationId) || null;
  const zone = effectiveZone(station);
  const base = live || projEp || null;
  const boundary = nextBoundaryInZone(Date.now(), zone, 5);
  const minutes = base ? defaultMinutes(base) : 30;
  const startEpoch = zonedWallToEpoch(zone, boundary.date, boundary.time);
  const day = startEpoch.ok ? weekdayInZone(startEpoch.epoch, zone) : 1;
  state.override = { date: boundary.date, time: boundary.time, minutes: String(minutes), replaceAck: false };
  state.recurring = { day, start: boundary.time, minutes: String(minutes), locked: false, replaceAck: false, lockedAck: false };
}

async function bootstrap() {
  const p = state.bootstrap;
  const tvPromise = fetchJson('/api/tv');
  let projectPromise = null, listPromise = null;
  if (p.projectId) {
    projectPromise = fetchJson(`/api/creative/projects/${enc(p.projectId)}`).then(project => ({ project })).catch(error => ({ error }));
  } else {
    listPromise = fetchJson('/api/creative/projects').then(data => (Array.isArray(data?.projects) ? data.projects : [])).catch(() => []);
  }
  const [network, projectRes, list] = await Promise.all([tvPromise, projectPromise, listPromise]);
  if (!network || !Array.isArray(network.stations) || !Array.isArray(network.episodes)) throw new Error('The network response was not in the expected shape.');
  state.network = network;

  if (p.projectId) {
    if (projectRes?.project) state.project = projectRes.project;
    else {
      const status = projectRes?.error?.status;
      state.projectError = status === 404 ? `Creative project “${p.projectId}” was not found.` : `Could not load creative project “${p.projectId}”: ${projectRes?.error?.message || 'unknown error'}`;
      try {
        const data = await fetchJson('/api/creative/projects');
        state.allProjects = Array.isArray(data?.projects) ? data.projects : [];
      } catch { state.allProjects = []; }
    }
  } else if (list) {
    state.allProjects = list;
    if (p.episodeId) {
      const matches = list.filter(item => item.episodeId === p.episodeId).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      if (matches[0]) {
        try {
          state.project = await fetchJson(`/api/creative/projects/${enc(matches[0].id)}`);
          state.projectMatchNote = `Matched creative project “${state.project.title || matches[0].title || matches[0].id}” by episode id.`;
        } catch (error) {
          state.projectMatchNote = `A creative project matched this episode id but could not be loaded (${error.message}). Using the network episode only.`;
        }
      }
    }
  }

  if (!p.projectId && !p.episodeId) { state.mode = 'chooser'; state.episodeId = ''; return; }
  if (p.projectId && !state.project && !p.episodeId) { state.mode = 'chooser'; state.episodeId = ''; return; }

  state.episodeId = p.episodeId || state.project?.episodeId || state.project?.episode?.id || '';
  state.mode = 'workflow';
  initSelections();
  if (state.projectError) state.banner = { text: state.projectError, tone: 'warning' };
  else if (state.projectMatchNote) state.banner = { text: state.projectMatchNote, tone: 'info' };
}

async function init() {
  try {
    await bootstrap();
  } catch (error) {
    state.mode = 'fatal';
    state.loadError = error?.message || String(error);
  }
  if (state.mode === 'workflow') mountWorkflow();
  refresh();
  if (state.mode === 'workflow') { syncShellContext(); refresh(); }
}

window.addEventListener('rz:shell-ready', () => {
  lastShellSync = '';
  if (state.mode === 'workflow') { syncShellContext(); refresh(); }
});

init();
