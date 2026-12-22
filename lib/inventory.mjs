// Broadcast inventory targets, schedule health, render retention and library
// usage helpers. Pure planning functions are separated from filesystem apply
// steps so policies can be previewed (dry-run) and tested safely.
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { scheduledIds, schedule } from './schedule.mjs';
import { broadcastable } from './editorial.mjs';

const DAY_MS = 86400000;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const ID_PATTERN = /^[a-f0-9-]{36}$/;
const CATEGORY_KEYS = ['readyToAir', 'lockedUpcoming', 'inProduction', 'planned', 'evergreenFallback'];

export const DEFAULT_INVENTORY_TARGETS = Object.freeze({
  readyToAir: 3, lockedUpcoming: 1, inProduction: 1, planned: 3, evergreenFallback: 1,
});

export const INVENTORY_CATEGORY_INFO = Object.freeze({
  readyToAir: 'Distinct station-referenced episodes with a verified, broadcastable render matching the saved episode, station branding and file size/mtime.',
  lockedUpcoming: 'Distinct existing episodes pinned in locked weekly programming slots.',
  inProduction: 'Distinct episodes with an active factory or renderer job for the station.',
  planned: 'Distinct episodes referenced by the station playlist, weekly slots or overrides.',
  evergreenFallback: 'Always-available fallback sources: the station-break card when canvas/FFmpeg is available, plus verified playlist renders.',
});

function nonNegative(value, name, integer = false) {
  if (!Number.isFinite(value) || value < 0 || (integer && !Number.isInteger(value))) {
    throw Object.assign(new Error(`Invalid ${name}`), { status: 400 });
  }
  return value;
}

function targetValues(input, base = DEFAULT_INVENTORY_TARGETS) {
  const result = { ...base };
  if (input === undefined || input === null) return result;
  if (!record(input)) throw Object.assign(new Error('Expected inventory targets object'), { status: 400 });
  for (const key of Object.keys(input)) {
    if (!CATEGORY_KEYS.includes(key)) throw Object.assign(new Error(`Unknown inventory target: ${key}`), { status: 400 });
    result[key] = nonNegative(input[key], `inventory target ${key}`, true);
  }
  return result;
}

export function normalizeInventoryTargets(input) {
  if (input === undefined || input === null) return { default: { ...DEFAULT_INVENTORY_TARGETS }, stations: {} };
  if (!record(input)) throw Object.assign(new Error('Expected inventory targets object'), { status: 400 });
  if ('default' in input || 'stations' in input) {
    const def = targetValues(input.default);
    const stations = {};
    if (input.stations !== undefined) {
      if (!record(input.stations)) throw Object.assign(new Error('Invalid station target overrides'), { status: 400 });
      for (const [id, value] of Object.entries(input.stations)) {
        if (!/^[a-zA-Z0-9_-]{1,96}$/.test(id)) throw Object.assign(new Error('Invalid station id in targets'), { status: 400 });
        stations[id] = targetValues(value, def);
      }
    }
    return { default: def, stations };
  }
  return { default: targetValues(input), stations: {} };
}

export function targetsForStation(normalized, stationId) {
  return normalized.stations[stationId] ?? normalized.default;
}

// Mirrors the HLS inventory check: IDs survive script edits, but the render must
// belong to an identical saved episode snapshot and station branding.
export function renderSnapshotMatches(saved, station, episode) {
  return Boolean(saved && station && episode) &&
    isDeepStrictEqual(saved.episode, episode) &&
    ['id', 'name', 'logo', 'number', 'accent'].every(key => saved.station?.[key] === station[key]);
}

export function verifyRenders(dataDir, network, renders, fileCheck = null) {
  const dir = resolve(dataDir, 'renders');
  const stations = new Map(network.stations.map(station => [station.id, station]));
  const episodes = new Map(network.episodes.map(episode => [episode.id, episode]));
  const verified = new Set();
  for (const job of renders ?? []) {
    if (job.status !== 'done' || typeof job.id !== 'string' || !ID_PATTERN.test(job.id)) continue;
    const station = stations.get(job.stationId);
    const episode = episodes.get(job.episodeId);
    if (!station || !episode || !broadcastable(episode)) continue;
    const base = resolve(dir, job.id);
    if (fileCheck) {
      if (!fileCheck(job.id)) continue;
    } else if (!existsSync(base + '.mp4')) continue;
    try {
      const saved = JSON.parse(readFileSync(base + '.json', 'utf8'));
      if (renderSnapshotMatches(saved, station, episode)) verified.add(job.id);
    } catch { /* Missing or malformed snapshot is not verified inventory. */ }
  }
  return verified;
}

function referencedIds(station) {
  return [...new Set([...(station.playlist ?? []), ...scheduledIds(station)])];
}

export function computeInventory({
  network, renders = [], factoryJobs = [], verified, targets, now = Date.now(),
  horizonMs = 7 * DAY_MS, fallbackCard = true,
}) {
  const normalizedTargets = normalizeInventoryTargets(targets);
  const verifiedIds = verified instanceof Set ? verified : new Set(verified ?? []);
  const renderById = new Map(renders.map(render => [render.id, render]));
  const episodes = new Map(network.episodes.map(episode => [episode.id, episode]));
  const verifiedPairs = new Set();
  const verifiedByStation = new Map();
  for (const id of verifiedIds) {
    const render = renderById.get(id);
    if (!render) continue;
    verifiedPairs.add(`${render.stationId}\u0000${render.episodeId}`);
    verifiedByStation.set(render.stationId, (verifiedByStation.get(render.stationId) ?? 0) + 1);
  }
  const stations = [];
  for (const station of network.stations) {
    const target = targetsForStation(normalizedTargets, station.id);
    const referenced = referencedIds(station);
    const readyEpisodes = referenced.filter(id => verifiedPairs.has(`${station.id}\u0000${id}`));
    const missingEpisodes = referenced.filter(id => episodes.has(id) && !verifiedPairs.has(`${station.id}\u0000${id}`));
    const unknownEpisodes = referenced.filter(id => !episodes.has(id));
    const lockedIds = [...new Set((station.programming?.slots ?? []).filter(slot => slot.locked).map(slot => slot.episodeId)
      .filter(id => episodes.has(id)))];
    const active = new Set();
    for (const job of factoryJobs) {
      if (['rendering', 'publishing'].includes(job.status) && job.stationId === station.id) active.add(job.episodeId);
    }
    for (const render of renders) {
      if (['queued', 'running'].includes(render.status) && render.stationId === station.id) active.add(render.episodeId);
    }
    const fallbackSources = [];
    if (fallbackCard) fallbackSources.push('station-card');
    for (const id of new Set(station.playlist ?? [])) {
      if (verifiedPairs.has(`${station.id}\u0000${id}`)) fallbackSources.push(`render:${id}`);
    }
    const actual = {
      readyToAir: readyEpisodes.length, lockedUpcoming: lockedIds.length, inProduction: active.size,
      planned: referenced.length, evergreenFallback: fallbackSources.length,
    };
    const categories = {};
    let coverageSum = 0;
    for (const key of CATEGORY_KEYS) {
      const covered = Math.min(actual[key], target[key]);
      const gap = Math.max(0, target[key] - actual[key]);
      const ratio = target[key] ? covered / target[key] : 1;
      coverageSum += ratio;
      categories[key] = { target: target[key], actual: actual[key], covered, gap, ratio: Number(ratio.toFixed(4)), ok: gap === 0 };
    }
    const inventoryCoverage = coverageSum / CATEGORY_KEYS.length;
    const at = schedule(network, station);
    const end = now + Math.max(0, horizonMs);
    let cursor = now, airingSlots = 0, scheduledMs = 0, readyMs = 0;
    while (cursor < end && airingSlots < 5000) {
      const slot = at(cursor);
      if (!slot) {
        if (at.nextBoundary) {
          const next = at.nextBoundary(cursor);
          if (Number.isFinite(next) && next > cursor) { cursor = Math.min(next, end); continue; }
        }
        break;
      }
      const spanEnd = Math.min(slot.end, end);
      if (!(spanEnd > cursor)) break;
      const duration = spanEnd - cursor;
      scheduledMs += duration;
      if (verifiedPairs.has(`${station.id}\u0000${slot.episode.id}`)) readyMs += duration;
      cursor = slot.end;
      airingSlots++;
    }
    const totalMs = Math.max(0, horizonMs);
    const offAirMs = Math.max(0, totalMs - scheduledMs);
    const fallbackMs = Math.max(0, scheduledMs - readyMs);
    const scheduledReady = scheduledMs > 0 ? readyMs / scheduledMs : 0;
    const onAirRatio = totalMs > 0 ? scheduledMs / totalMs : 0;
    const score = Math.round(100 * (0.5 * inventoryCoverage + 0.35 * scheduledReady + 0.15 * onAirRatio));
    const grade = !station.enabled ? 'disabled' : score >= 85 ? 'healthy' : score >= 60 ? 'watch' : 'at-risk';
    const gaps = [];
    for (const key of CATEGORY_KEYS) {
      if (categories[key].gap > 0) {
        gaps.push({ category: key, target: target[key], actual: actual[key], gap: categories[key].gap,
          message: `${key} is ${actual[key]}/${target[key]} (short by ${categories[key].gap})` });
      }
    }
    if (fallbackMs > 0) gaps.push({ category: 'fallback-airtime', ms: fallbackMs, message: 'Some airtime has no verified render and relies on fallback' });
    if (offAirMs > 0) gaps.push({ category: 'off-air', ms: offAirMs, message: 'Station is off air for part of the measurement window' });
    stations.push({
      stationId: station.id, name: station.name, number: station.number, enabled: station.enabled,
      targets: target, actual, categories,
      targetCoverage: Number(inventoryCoverage.toFixed(4)),
      scheduleHealth: {
        score, grade,
        breakdown: {
          inventoryCoverage: Number(inventoryCoverage.toFixed(4)),
          scheduledReady: Number(scheduledReady.toFixed(4)),
          onAirRatio: Number(onAirRatio.toFixed(4)),
        },
        airtime: { horizonMs: totalMs, scheduledMs, readyMs, fallbackMs, offAirMs, slots: airingSlots },
      },
      readyEpisodes, missingEpisodes, unknownEpisodes,
      verifiedRenders: verifiedByStation.get(station.id) ?? 0,
      fallback: { cardAvailable: Boolean(fallbackCard), sources: fallbackSources, count: fallbackSources.length },
      references: {
        playlist: station.playlist?.length ?? 0, scheduled: scheduledIds(station).length,
        lockedSlots: (station.programming?.slots ?? []).filter(slot => slot.locked).length,
      },
      gaps,
    });
  }
  const enabled = stations.filter(station => station.enabled);
  const categories = Object.fromEntries(CATEGORY_KEYS.map(key => [key, { target: 0, actual: 0, covered: 0, gap: 0 }]));
  for (const station of enabled) {
    for (const key of CATEGORY_KEYS) {
      categories[key].target += station.categories[key].target;
      categories[key].actual += station.categories[key].actual;
      categories[key].covered += station.categories[key].covered;
      categories[key].gap += station.categories[key].gap;
    }
  }
  for (const key of CATEGORY_KEYS) {
    const row = categories[key];
    row.ratio = row.target ? Number((row.covered / row.target).toFixed(4)) : 1;
    row.ok = row.gap === 0;
  }
  const grades = { healthy: 0, watch: 0, 'at-risk': 0, disabled: 0 };
  for (const station of stations) grades[station.scheduleHealth.grade]++;
  return {
    generatedAt: now, revision: network.revision ?? null, horizonMs,
    targets: normalizedTargets, stations, totals: {
      stations: stations.length, enabledStations: enabled.length,
      averageScore: enabled.length ? Math.round(enabled.reduce((sum, s) => sum + s.scheduleHealth.score, 0) / enabled.length) : null,
      categories, verifiedRenders: verifiedIds.size, grades,
    },
  };
}

// ---- Render media retention -------------------------------------------------

export const DEFAULT_RETENTION_POLICY = Object.freeze({
  maxAgeDays: 14,
  maxRenders: 100,
  maxBytes: 2 * 1024 * 1024 * 1024,
  keepLatestPerEpisode: 1,
  keepLatestPerStation: 1,
  keepActive: true,
  keepReferenced: true,
  keepPinned: true,
  tempMaxAgeHours: 1,
  pins: Object.freeze({ renders: [], episodes: [], stations: [] }),
});

function stringList(value, name) {
  if (!Array.isArray(value) || value.length > 5000 || value.some(item => typeof item !== 'string' || !item || item.length > 128)) {
    throw Object.assign(new Error(`Invalid ${name}`), { status: 400 });
  }
  return [...new Set(value)];
}

export function normalizeRetentionPolicy(input = {}) {
  if (!record(input)) throw Object.assign(new Error('Expected retention policy object'), { status: 400 });
  const unknown = Object.keys(input).filter(key => !['maxAgeDays', 'maxRenders', 'maxBytes', 'keepLatestPerEpisode',
    'keepLatestPerStation', 'keepActive', 'keepReferenced', 'keepPinned', 'tempMaxAgeHours', 'pins'].includes(key));
  if (unknown.length) throw Object.assign(new Error(`Unknown retention policy field: ${unknown[0]}`), { status: 400 });
  const policy = { ...DEFAULT_RETENTION_POLICY, pins: { renders: [], episodes: [], stations: [] } };
  for (const key of ['maxAgeDays', 'tempMaxAgeHours']) if (input[key] !== undefined) policy[key] = nonNegative(input[key], key);
  for (const key of ['maxBytes']) if (input[key] !== undefined) policy[key] = nonNegative(input[key], key, true);
  for (const key of ['maxRenders', 'keepLatestPerEpisode', 'keepLatestPerStation']) {
    if (input[key] !== undefined) policy[key] = nonNegative(input[key], key, true);
  }
  for (const key of ['keepActive', 'keepReferenced', 'keepPinned']) {
    if (input[key] !== undefined) {
      if (typeof input[key] !== 'boolean') throw Object.assign(new Error(`Invalid ${key}`), { status: 400 });
      policy[key] = input[key];
    }
  }
  if (input.pins !== undefined) {
    if (!record(input.pins)) throw Object.assign(new Error('Invalid pins'), { status: 400 });
    for (const key of ['renders', 'episodes', 'stations']) {
      if (input.pins[key] !== undefined) policy.pins[key] = stringList(input.pins[key], `pins.${key}`);
    }
  }
  return policy;
}

export function loadRetentionPolicy(dataDir, override = null) {
  let saved = {};
  const file = join(dataDir, 'ops-retention.json');
  if (existsSync(file)) {
    try { saved = JSON.parse(readFileSync(file, 'utf8')); }
    catch { throw Object.assign(new Error('ops-retention.json is not valid JSON'), { status: 400 }); }
  }
  const merged = { ...saved, ...(override ?? {}) };
  if (saved.pins || override?.pins) {
    merged.pins = { ...(saved.pins ?? {}), ...(override?.pins ?? {}) };
  }
  return normalizeRetentionPolicy(merged);
}

export function networkReferences(network = {}) {
  const episodes = new Set();
  const stations = new Set((network.stations ?? []).map(station => station.id));
  for (const station of network.stations ?? []) {
    for (const id of station.playlist ?? []) episodes.add(id);
    for (const id of scheduledIds(station)) episodes.add(id);
  }
  for (const branch of network.branches ?? []) {
    if (branch?.episodeId) episodes.add(branch.episodeId);
    if (branch?.parentEpisodeId) episodes.add(branch.parentEpisodeId);
  }
  return { episodes, stations };
}

export function listRenderTempFiles(dataDir) {
  const dir = resolve(dataDir, 'renders');
  if (!existsSync(dir)) return [];
  const files = [];
  for (const name of readdirSync(dir)) {
    if (!(/^[a-f0-9-]{36}\.json\.tmp$/.test(name) || /^[a-f0-9-]{36}\.(mp4|json)\.[a-f0-9-]{36}\.part\.mp4$/.test(name) ||
          /^[a-f0-9-]{36}\.mp4\.part\.mp4$/.test(name))) continue;
    try {
      const stat = statSync(join(dir, name));
      if (stat.isFile()) files.push({ name, bytes: stat.size, mtimeMs: stat.mtimeMs });
    } catch { /* Concurrent cleanup. */ }
  }
  return files;
}

export function planRenderRetention({
  renders = [], network = {}, factoryJobs = [], policy, now = Date.now(), tempFiles = [],
}) {
  const normalized = normalizeRetentionPolicy(policy ?? {});
  const refs = networkReferences(network);
  const pins = normalized.pins;
  const pinRenders = new Set(pins.renders), pinEpisodes = new Set(pins.episodes), pinStations = new Set(pins.stations);
  const activeRenderIds = new Set();
  const activeEpisodeIds = new Set();
  for (const job of factoryJobs) {
    if (['rendering', 'publishing'].includes(job?.status)) {
      if (job.id) activeRenderIds.add(job.id);
      if (job.episodeId) activeEpisodeIds.add(job.episodeId);
    }
  }
  const done = [];
  const skippedMissing = [];
  for (const render of renders) {
    if (render.status !== 'done') continue;
    if (render.fileOk === false || render.missing === true) {
      skippedMissing.push({ id: render.id, episodeId: render.episodeId, stationId: render.stationId, reasons: ['missing-file'] });
      continue;
    }
    const ts = render.updatedAt ?? render.mtimeMs ?? render.createdAt ?? 0;
    done.push({
      id: render.id, episodeId: render.episodeId, stationId: render.stationId, bytes: Math.max(0, Number(render.size) || 0),
      ts, createdAt: render.createdAt ?? ts, updatedAt: render.updatedAt ?? ts,
    });
  }
  const newestFirst = [...done].sort((a, b) => b.ts - a.ts || String(b.id).localeCompare(String(a.id)));
  const ageMs = normalized.maxAgeDays * DAY_MS;
  const tempAgeMs = normalized.tempMaxAgeHours * 3600000;
  // Hard protections (active/pinned/referenced) are never evicted by caps.
  // Latest-N selections are soft protections over the remaining candidates:
  // kept unless count or byte caps need to trim them, oldest first. Every other
  // render is a superseded or age-expired copy and is eligible immediately.
  const protectedKept = [];
  const softKept = [];
  const eligible = [];
  const latestEpisode = new Map(), latestStation = new Map();
  for (const item of newestFirst) {
    const hard = [], soft = [];
    const active = activeRenderIds.has(item.id) || activeEpisodeIds.has(item.episodeId);
    const pinned = pinRenders.has(item.id) || pinEpisodes.has(item.episodeId) || pinStations.has(item.stationId);
    const referenced = refs.episodes.has(item.episodeId);
    const ageExpired = now - item.ts > ageMs;
    if (active && normalized.keepActive) hard.push('active');
    if (pinned && normalized.keepPinned) hard.push('pinned');
    if (referenced && normalized.keepReferenced) hard.push('referenced');
    if (hard.length) {
      item.reasons = hard;
      protectedKept.push(item);
      continue;
    }
    latestEpisode.set(item.episodeId, (latestEpisode.get(item.episodeId) ?? 0) + 1);
    latestStation.set(item.stationId, (latestStation.get(item.stationId) ?? 0) + 1);
    item.episodeRank = latestEpisode.get(item.episodeId);
    item.stationRank = latestStation.get(item.stationId);
    if (item.episodeRank <= normalized.keepLatestPerEpisode) soft.push('latest-episode');
    if (item.stationRank <= normalized.keepLatestPerStation) soft.push('latest-station');
    if (soft.length) {
      item.reasons = soft;
      softKept.push(item);
    } else {
      item.reasons = [ageExpired ? 'expired-age' : 'superseded'];
      eligible.push(item);
    }
  }
  const sortOldest = (a, b) => a.ts - b.ts || String(a.id).localeCompare(String(b.id));
  const actionFor = (item, reasons) => ({ kind: 'render', id: item.id, episodeId: item.episodeId,
    stationId: item.stationId, bytes: item.bytes, ageMs: now - item.ts,
    files: [`${item.id}.mp4`, `${item.id}.json`], reasons });
  const actions = [...eligible].sort(sortOldest).map(item => actionFor(item, item.reasons));
  const softQueue = [...softKept].sort(sortOldest);
  let keptCount = done.length - actions.length;
  let keptBytes = done.reduce((sum, item) => sum + item.bytes, 0) - actions.reduce((sum, a) => sum + a.bytes, 0);
  function evict(reason, predicate) {
    while (softQueue.length && predicate()) {
      const item = softQueue.shift();
      actions.push(actionFor(item, [reason]));
      keptCount--;
      keptBytes -= item.bytes;
    }
  }
  evict('over-count', () => keptCount > normalized.maxRenders);
  evict('over-bytes', () => keptBytes > normalized.maxBytes);
  const kept = [...protectedKept, ...softQueue];
  const tempActions = [];
  for (const file of tempFiles) {
    if (!file?.name || !(/^[a-f0-9-]{36}\.(json\.tmp|(mp4|json)\.[a-f0-9-]{36}\.part\.mp4|mp4\.part\.mp4)$/.test(file.name))) continue;
    if (now - (file.mtimeMs ?? 0) < tempAgeMs) continue;
    tempActions.push({ kind: 'temp', id: null, files: [file.name], bytes: Math.max(0, Number(file.bytes) || 0), reasons: ['expired-temp'] });
  }
  const allActions = [...actions, ...tempActions].sort((a, b) => (b.ageMs ?? 0) - (a.ageMs ?? 0));
  const deletedBytes = allActions.reduce((sum, action) => sum + action.bytes, 0);
  const totalBytes = done.reduce((sum, item) => sum + item.bytes, 0) + tempFiles.reduce((sum, file) => sum + (Number(file.bytes) || 0), 0);
  const keptAfter = done.length - actions.length;
  const keptBytesAfter = done.reduce((sum, item) => sum + item.bytes, 0) - actions.reduce((sum, a) => sum + a.bytes, 0);
  const warnings = [];
  if (keptAfter > normalized.maxRenders) {
    warnings.push(`Retained renders (${keptAfter}) exceed maxRenders (${normalized.maxRenders}) because protected entries are kept`);
  }
  if (keptBytesAfter > normalized.maxBytes) {
    warnings.push(`Retained bytes (${keptBytesAfter}) exceed maxBytes (${normalized.maxBytes}) because protected entries are kept`);
  }
  return {
    generatedAt: now, dryRun: true, policy: normalized, actions: allActions,
    kept: [...kept, ...skippedMissing].sort((a, b) => (b.ts ?? 0) - (a.ts ?? 0)),
    warnings,
    totals: {
      renders: done.length, keptRenders: keptAfter, deletedRenders: actions.length,
      keptBytes: keptBytesAfter, deletedBytes: deletedBytes - tempActions.reduce((sum, a) => sum + a.bytes, 0),
      tempFiles: tempActions.length, totalBytes,
    },
    projected: { renders: keptAfter, bytes: keptBytesAfter },
  };
}

export function applyRenderRetention({
  dataDir, renders = [], network = {}, factoryJobs = [], policy, now = Date.now(), fileCheck = null, tempFiles,
}) {
  const dir = resolve(dataDir, 'renders');
  const annotated = fileCheck ? renders.map(render => ({ ...render, fileOk: render.status === 'done' ? Boolean(fileCheck(render.id)) : render.fileOk })) : renders;
  const plan = planRenderRetention({
    renders: annotated, network, factoryJobs, policy, now,
    tempFiles: tempFiles ?? listRenderTempFiles(dataDir),
  });
  const deleted = [], failures = [], skipped = [];
  let freedBytes = 0;
  for (const action of plan.actions) {
    if (action.kind === 'render' && !ID_PATTERN.test(action.id ?? '')) {
      failures.push({ id: action.id, error: 'Unsafe render id' });
      continue;
    }
    if (action.kind === 'render' && fileCheck && !fileCheck(action.id)) {
      skipped.push({ id: action.id, reason: 'missing-file' });
      continue;
    }
    const removed = [];
    let actionBytes = 0;
    let failed = false;
    for (const relative of action.files ?? []) {
      const target = resolve(dir, relative);
      if (!target.startsWith(dir + sep)) {
        failures.push({ id: action.id, file: relative, error: 'Path escapes renders directory' });
        failed = true;
        continue;
      }
      try {
        if (!existsSync(target)) { removed.push(relative); continue; }
        const stat = statSync(target);
        if (!stat.isFile()) continue;
        rmSync(target, { force: true });
        actionBytes += stat.size;
        removed.push(relative);
      } catch (error) {
        failures.push({ id: action.id, file: relative, error: error.message });
        failed = true;
      }
    }
    if (!failed || removed.length) {
      freedBytes += actionBytes;
      deleted.push({ ...action, removedFiles: removed, freedBytes: actionBytes });
    }
  }
  return { ...plan, dryRun: false, applied: true, deleted, failures, skippedMissing: skipped, freedBytes };
}

// ---- Library usage and safe draft cleanup -----------------------------------

function openLibraryDb(dataDir) {
  const file = join(dataDir, 'library.sqlite');
  if (!existsSync(file)) return null;
  return new DatabaseSync(file);
}

export function libraryUsage(dataDir) {
  const file = join(dataDir, 'library.sqlite');
  if (!existsSync(file)) {
    return { exists: false, bytes: 0, revision: null, total: 0, byStatus: {}, byType: {}, drafts: 0, requests: 0, unusedPublished: 0 };
  }
  let db;
  try {
    const bytes = statSync(file).size;
    db = new DatabaseSync(file, { readOnly: true });
    const byStatus = Object.fromEntries(db.prepare('SELECT status, COUNT(*) AS count FROM resources GROUP BY status').all().map(row => [row.status, row.count]));
    const byType = Object.fromEntries(db.prepare('SELECT type, COUNT(*) AS count FROM resources GROUP BY type').all().map(row => [row.type, row.count]));
    const total = db.prepare('SELECT COUNT(*) AS count FROM resources').get().count;
    const revision = db.prepare('SELECT revision FROM library_meta').get()?.revision ?? null;
    const requests = db.prepare('SELECT COUNT(*) AS count FROM requests').get().count;
    const unusedPublished = db.prepare("SELECT COUNT(*) AS count FROM resources WHERE status='published' AND uses=0").get().count;
    return { exists: true, bytes, revision, total, byStatus, byType, drafts: byStatus.draft ?? 0, requests, unusedPublished };
  } catch (error) {
    return { exists: true, bytes: 0, revision: null, total: 0, byStatus: {}, byType: {}, drafts: 0, requests: 0, unusedPublished: 0, error: error.message };
  } finally {
    try { db?.close(); } catch { /* Already closed. */ }
  }
}

function requestedDraftKeys(body, db) {
  if (!record(body)) throw Object.assign(new Error('Expected cleanup request'), { status: 400 });
  const rows = db.prepare("SELECT id, version, status FROM resources WHERE status IN ('published','deprecated')").all();
  const immutable = new Set(rows.map(row => `${row.id}@${row.version}`));
  if (body.allDrafts === true) {
    return db.prepare("SELECT id, version FROM resources WHERE status='draft' ORDER BY id, version").all();
  }
  if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 500) {
    throw Object.assign(new Error('Provide up to 500 draft ids or allDrafts:true'), { status: 400 });
  }
  const keys = [];
  for (const raw of body.ids) {
    const key = typeof raw === 'string' ? raw : record(raw) ? `${raw.id}@${raw.version}` : null;
    if (!key || !/^[\w-][\w.-]{0,127}@(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2}$/.test(key) || key.includes('..')) {
      throw Object.assign(new Error('Invalid draft key'), { status: 400 });
    }
    if (immutable.has(key)) throw Object.assign(new Error(`Immutable publication cannot be deleted: ${key}`), { status: 409 });
    const [id, version] = key.split('@');
    const row = db.prepare('SELECT id, version, status FROM resources WHERE id=? AND version=?').get(id, version);
    if (!row) continue;
    if (row.status !== 'draft') throw Object.assign(new Error(`Only drafts can be deleted: ${key}`), { status: 409 });
    keys.push({ id: row.id, version: row.version });
  }
  return keys;
}

export function planLibraryCleanup(dataDir, body = {}) {
  const db = openLibraryDb(dataDir);
  if (!db) return { exists: false, dryRun: true, candidates: [], deleted: 0, usage: libraryUsage(dataDir) };
  let result;
  try {
    const candidates = requestedDraftKeys(body, db);
    result = { exists: true, dryRun: body.dryRun !== false, candidates, deleted: candidates.length };
  } finally {
    db.close();
  }
  return { ...result, usage: libraryUsage(dataDir) };
}

export function applyLibraryCleanup(dataDir, body = {}, { dryRun = true } = {}) {
  const db = openLibraryDb(dataDir);
  if (!db) return { exists: false, dryRun, candidates: [], deleted: [], deletedCount: 0, usage: libraryUsage(dataDir) };
  let result;
  try {
    db.exec('BEGIN IMMEDIATE');
    let candidates;
    let deleted = [];
    let revision;
    try {
      candidates = requestedDraftKeys(body, db);
      if (!dryRun) {
        const remove = db.prepare("DELETE FROM resources WHERE id=? AND version=? AND status='draft'");
        for (const row of candidates) {
          const result = remove.run(row.id, row.version);
          if (result.changes) deleted.push(row);
        }
        if (deleted.length) {
          const current = db.prepare('SELECT revision FROM library_meta').get()?.revision ?? 0;
          revision = current + 1;
          db.prepare('UPDATE library_meta SET revision=?').run(revision);
        }
      }
      db.exec(dryRun ? 'ROLLBACK' : 'COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
    result = {
      exists: true, dryRun, candidates, deleted, deletedCount: deleted.length,
      revision: revision ?? db.prepare('SELECT revision FROM library_meta').get()?.revision ?? null,
    };
  } finally {
    db.close();
  }
  return { ...result, usage: libraryUsage(dataDir) };
}
