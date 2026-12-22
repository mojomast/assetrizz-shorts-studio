#!/usr/bin/env node
// Moose Crossing production pack CLI.
//   --check                         validate inputs, compile in memory, dry-run library/forge validation and rig catalogue
//   --compile --out <dir>           compile declarative recipes to JSON artifacts (data/moose-crossing, gitignored)
//   --install <baseUrl>             install through real APIs on a disposable local server (library, forge, network, universe, audience)
//   --verify [--out <dir>] [--base <url>] [--receipt <file>]   verify compiled artifacts and/or a live installation
//   --render <dir> [--ids a,b]      render episodes with the real rig renderer + FFmpeg (parallel worker processes)
//   --verify-media <dir>            ffprobe / decode / caption verification of rendered MP4s
// No paid provider calls. Voice stays disabled; renders are silent captioned video.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {spawn, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {
  loadPack, compilePack, validateRigs, episodeStats, round3
} from '../content/moose-crossing/tools/compiler.mjs';
import {normalizeSpec} from '../lib/asset-forge.mjs';
import {normalizeCues} from '../lib/graphics.mjs';
import {schedule as compileSchedule, xmltv} from '../lib/schedule.mjs';
import {decisionOffsetMs} from '../lib/branching.mjs';
import {episode as normalizeEpisode} from '../lib/network.mjs';

const SCRIPT = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SCRIPT), '..');
const PACK_DIR = path.join(ROOT, 'content/moose-crossing');
const DAY = 86400000, MINUTE = 60000;
const TZ = 'America/Toronto';
const FLAGSHIP_IDS = [
  'mc-a-hard-water', 'mc-b-under-the-headframe', 'mc-c-news-at-six', 'mc-d-crossing-line',
  'mc-e-ad-prospectors-rest', 'mc-e-ad-quills-hardware', 'mc-e-ad-northern-pines',
  'mc-f-midnight-signal', 'mc-g-casino-night'
];
const RENDER_DEFAULT_IDS = [
  ...FLAGSHIP_IDS,
  'mc-g-casino-branch-cash', 'mc-g-casino-branch-ride', 'mc-g-casino-branch-fold',
  'mc-g-morning-cash', 'mc-g-morning-ride', 'mc-g-morning-fold'
];

const {values} = parseArgs({options: {
  check: {type: 'boolean'}, compile: {type: 'boolean'}, install: {type: 'string'}, verify: {type: 'boolean'},
  render: {type: 'string'}, 'verify-media': {type: 'string'},
  out: {type: 'string', default: 'data/moose-crossing'},
  base: {type: 'string'}, 'viewer-url': {type: 'string'},
  receipt: {type: 'string', default: 'cache/moose-crossing/install-receipt.json'},
  ids: {type: 'string'}, jobs: {type: 'string', default: '6'}, fps: {type: 'string', default: '24'},
  preset: {type: 'string', default: '720p'}, worker: {type: 'boolean'}, report: {type: 'string'},
  help: {type: 'boolean', short: 'h'}
}});

const sleep = ms => delay(ms);
const sha256 = async file => {
  const hash = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
};
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(path.resolve(file)), {recursive: true});
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
};

// ---------------------------------------------------------------------------
// America/Toronto local-time helpers (DST-safe; used by the 7-day audit)
// ---------------------------------------------------------------------------
const offsetFormat = new Intl.DateTimeFormat('en-GB', {timeZone: TZ, timeZoneName: 'longOffset'});
const partsFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  second: '2-digit', weekday: 'short', hourCycle: 'h23'
});
function tzOffsetMs(ms) {
  const zone = offsetFormat.formatToParts(ms).find(part => part.type === 'timeZoneName').value;
  if (zone === 'GMT') return 0;
  const [h, m, s = 0] = zone.slice(4).split(':').map(Number);
  return (zone[3] === '-' ? -1 : 1) * ((h * 60 + m) * MINUTE + s * 1000);
}
function tzParts(ms) {
  const out = {};
  for (const part of partsFormat.formatToParts(ms)) out[part.type] = part.value;
  return {year: Number(out.year), month: Number(out.month), day: Number(out.day),
    hour: Number(out.hour), minute: Number(out.minute), weekday: out.weekday};
}
function localToEpoch(y, m, d, hh, mm) {
  const guess = Date.UTC(y, m - 1, d, hh, mm, 0, 0);
  let epoch = guess - tzOffsetMs(guess);
  epoch = guess - tzOffsetMs(epoch);
  return epoch;
}
function localTimeEpoch(now, dayIndex, hhmm) {
  const [hh, mm] = hhmm.split(':').map(Number);
  const local = tzParts(now);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const current = days.indexOf(local.weekday);
  let ahead = (dayIndex - current + 7) % 7;
  let epoch = localToEpoch(local.year, local.month, local.day + ahead, hh, mm);
  if (epoch <= now) { ahead += 7; epoch = localToEpoch(local.year, local.month, local.day + ahead, hh, mm); }
  return epoch;
}
const localStamp = ms => {
  const p = tzParts(ms);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')} ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')} ${p.weekday} (${TZ})`;
};

// ---------------------------------------------------------------------------
// Shared validation (used by --check/--compile and tests)
// ---------------------------------------------------------------------------
export function checkCompiled(pack, compiled, {rigs = true} = {}) {
  const problems = [];
  const check = (ok, message) => { if (!ok) problems.push(message); };
  const ids = new Set(compiled.episodes.map(ep => ep.id));
  const manifest = pack.manifest;
  for (const program of manifest.flagshipPrograms) {
    const list = program.episodeId ? [program.episodeId] : [...program.episodeIds, ...(program.branchEpisodeIds ?? []), ...(program.followUpEpisodeIds ?? [])];
    for (const id of list) check(ids.has(id), `manifest program ${program.id}: missing episode ${id}`);
  }
  // Interactive decision structure.
  const interactive = pack.interactive;
  const main = compiled.byId.get(interactive.entryEpisodeId);
  check(Boolean(main), 'interactive entry episode missing');
  if (main) {
    check(main.decisions?.length === 1, 'interactive entry must carry exactly one decision');
    const decision = main.decisions?.[0];
    if (decision) {
      check(decision.id === interactive.decision.id, 'decision id mismatch with interactive.json');
      check(decision.openSeconds === interactive.decision.openSeconds, 'decision openSeconds mismatch');
      check(decision.default === interactive.decision.defaultOptionId, 'decision default mismatch');
      const offset = decisionOffsetMs(main, decision);
      check(offset === interactive.decision.opensAtSeconds * 1000, `decision offset ${offset}ms != ${interactive.decision.opensAtSeconds}s`);
      check(offset + decision.openSeconds * 1000 === interactive.decision.closesAtSeconds * 1000, 'decision close time mismatch');
      check(JSON.stringify(decision.options.map(o => o.id)) === JSON.stringify(interactive.decision.ballotOrder), 'decision option order mismatch');
      for (const option of interactive.decision.options) {
        const compiledOption = decision.options.find(o => o.id === option.id);
        check(Boolean(compiledOption), `decision option ${option.id} missing from compiled episode`);
        if (!compiledOption) continue;
        check(compiledOption.episodeId === option.episodeId, `decision option ${option.id} episode mismatch`);
        check(compiledOption.offset === option.sharedPrefixSeconds, `decision option ${option.id} offset ${compiledOption.offset} != ${option.sharedPrefixSeconds}`);
        const branch = compiled.byId.get(option.episodeId);
        check(Boolean(branch), `branch episode ${option.episodeId} missing`);
        if (branch) {
          check(branch.lines.length > main.lines.length - 1, 'branch shorter than prefix');
          const prefixLines = main.lines.slice(0, decision.at.line);
          check(JSON.stringify(branch.lines.slice(0, decision.at.line)) === JSON.stringify(prefixLines), `branch ${option.episodeId} shared prefix lines differ from entry`);
          check(Math.round(branch.lines.reduce((s, l) => s + l.duration, 0) * 1000) === option.branchDurationSeconds * 1000, `branch ${option.episodeId} duration mismatch`);
        }
        const follow = compiled.byId.get(option.followUpEpisodeId);
        check(Boolean(follow), `follow-up ${option.followUpEpisodeId} missing`);
        check(interactive.followUp.variants[option.id] === option.followUpEpisodeId, `followUp variants mismatch for ${option.id}`);
        if (follow) check(round3(follow.lines.reduce((s, l) => s + l.duration, 0)) === interactive.followUp.slot.minutes * 60, `follow-up ${option.followUpEpisodeId} duration != slot minutes`);
        const keys = option.canonKeys ?? [];
        for (const key of keys) check(pack.universeSeed.events.some(e => e.key === key), `canon key ${key} missing from universe seed`);
      }
    }
  }
  // Evaluation ballot majority.
  const tally = {};
  for (const vote of interactive.evaluation.ballot) tally[vote] = (tally[vote] ?? 0) + 1;
  const top = Math.max(0, ...Object.values(tally));
  const winner = interactive.decision.ballotOrder.find(id => (tally[id] ?? 0) === top);
  check(winner === interactive.evaluation.expectedWinner, `evaluation ballot winner ${winner} != expected ${interactive.evaluation.expectedWinner}`);
  check(interactive.followUp.variants[winner] === interactive.evaluation.expectedFollowUpEpisodeId, 'expected follow-up mismatch');
  check(interactive.followUp.slot.timeZone === TZ && interactive.followUp.slot.day === 5 && interactive.followUp.slot.localTime === '21:05', 'follow-up slot must be Friday (engine day 5) 21:05 America/Toronto');
  for (const [key, status] of Object.entries(interactive.evaluation.expectedCanonStatus)) {
    check(pack.universeSeed.events.some(e => e.key === key), `expectedCanonStatus key ${key} missing`);
    check(status === 'proposed' || key === `canon-casino-${winner}`, 'only the winning branch event may publish');
  }
  // Station identity.
  const identity = pack.identity;
  check(identity.callLetters === 'CKMC-TV' && identity.channel === '9' && identity.number === '9', 'station identity channel/call letters');
  check(compiled.station.id === identity.id && compiled.station.number === '9', 'compiled station id/number');
  check(compiled.station.name === identity.name && compiled.station.logo === identity.logo && compiled.station.accent === identity.accent, 'compiled station branding');
  check(compiled.station.programming.timeZone === TZ, 'programming time zone must be America/Toronto');
  check(identity.timeZone === TZ, 'identity timeZone must be America/Toronto');
  // Schedule.
  const slots = compiled.slots;
  check(slots.length > 0 && slots.length <= 200, `slot count ${slots.length} outside 1..200`);
  const meta = compiled.scheduleMeta;
  for (const kind of ['fallback', 'ident', 'encore', 'promo', 'premiere', 'ad']) check((meta.byKind[kind] ?? 0) > 0, `schedule is missing kind ${kind}`);
  // Engine convention: day 0 = Sunday through day 6 = Saturday (docs/programming.md).
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  for (let day = 0; day < 7; day++) {
    const rows = meta.rows.filter(r => r.day === day);
    check(rows.some(r => r.episodeId === 'mc-ident-signon' && r.start === '06:00'), `day ${dayNames[day]} missing 06:00 sign-on`);
    check(rows.some(r => r.episodeId === 'mc-signoff-ckmc9' && r.start === '00:05'), `day ${dayNames[day]} missing 00:05 sign-off`);
    check(rows.some(r => r.episodeId === 'mc-standby-technical' && r.start === '00:06'), `day ${dayNames[day]} missing 00:06 standby`);
    check(rows.filter(r => r.episodeId === 'mc-g-casino-night' && r.start === '20:00').length <= 1, 'duplicate casino slot');
    // No scheduled items on Friday 21:00-21:10 (reserved for the follow-up override).
    if (day === 5) for (const r of rows) {
      const start = Number(r.start.slice(0, 2)) * 60 + Number(r.start.slice(3));
      check(start + r.minutes <= 21 * 60 || start >= 21 * 60 + 10, `Friday slot ${r.start} ${r.episodeId} collides with the reserved 21:05 follow-up window`);
    }
  }
  check(meta.rows.some(r => r.day === 5 && r.start === '20:00' && r.episodeId === 'mc-g-casino-night'), 'Friday (day 5) 20:00 must schedule the interactive Casino Night premiere');
  check(meta.rows.some(r => r.day === 1 && r.episodeId === 'mc-a-hard-water' && r.kind === 'premiere'), 'Monday (day 1) must premiere Hard Water');
  check(meta.rows.some(r => r.day === 3 && r.episodeId === 'mc-d-crossing-line' && r.kind === 'premiere'), 'Wednesday (day 3) must premiere The Crossing Line');
  check(meta.rows.some(r => r.day === 2 && r.episodeId === 'mc-b-under-the-headframe' && r.kind === 'premiere'), 'Tuesday (day 2) must premiere Under the Headframe');
  check(meta.rows.some(r => r.day === 5 && r.episodeId === 'mc-f-midnight-signal' && r.kind === 'premiere'), 'Friday (day 5) must premiere The Midnight Signal');
  for (const id of pack.schedule.playlist) check(ids.has(id), `playlist episode ${id} missing`);
  for (const id of compiled.slots.map(s => s.episodeId).filter(id => id.startsWith('mc-g-'))) {
    check(Boolean(compiled.byId.get(id)), `scheduled interactive episode ${id} missing`);
  }
  // Fallback.
  check(JSON.stringify(pack.fallback.defaultLoop.episodeIds) === JSON.stringify(pack.schedule.playlist), 'fallback defaultLoop differs from schedule playlist');
  for (const id of pack.fallback.defaultLoop.excludes) check(!pack.schedule.playlist.includes(id), `fallback default loop must exclude ${id}`);
  for (const id of [pack.fallback.signOn.episodeId, pack.fallback.signOff.episodeId, pack.fallback.overnightStandby.episodeId, pack.fallback.technicalDifficulties.episodeId, pack.fallback.stormCard.episodeId]) {
    check(ids.has(id), `fallback episode ${id} missing`);
  }
  // Universe.
  check(compiled.universe.profiles.length === 20, `universe profiles ${compiled.universe.profiles.length} != 20`);
  check(compiled.universe.relationships.length >= 50, 'universe relationships unexpectedly small');
  check(compiled.universe.events.length === pack.universeSeed.events.length, 'universe event count mismatch');
  check(pack.universeSeed.events.every(e => e.status !== 'published'), 'universe seed events must all be proposed drafts');
  for (const event of pack.universeSeed.events) check(ids.has(event.episodeId), `universe event ${event.key} references missing episode ${event.episodeId}`);
  // Library items (pure checks; full SQLite validation lives in --check).
  check(compiled.library.items.length >= 30, `library items ${compiled.library.items.length} unexpectedly small`);
  for (const pkg of pack.graphics.packages) {
    try { normalizeCues(structuredClone(pkg.cues)); } catch (error) { problems.push(`graphics package ${pkg.id}: ${error.message}`); }
  }
  // Forge requests.
  const forgeIds = new Set();
  for (const request of pack.forge.requests ?? []) {
    check(typeof request.id === 'string' && !forgeIds.has(request.id), `bad or duplicate forge id ${request.id}`);
    forgeIds.add(request.id);
    check(request.reviewPolicy === 'review', `forge request ${request.id} must use explicit review policy`);
    try { normalizeSpec(request.spec, {type: request.type, brief: request.description}); }
    catch (error) { problems.push(`forge request ${request.id}: ${error.message}`); }
  }
  if (rigs) {
    const rigReport = validateRigs(pack);
    if (rigReport.checked) for (const issue of rigReport.issues) problems.push(`rig: ${issue}`);
    if (rigReport.issues.length === 0) pack.__rigReport = rigReport;
  }
  return problems;
}

function validateLibraryWithSqlite(compiled) {
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'mc-library-check-'));
  try {
    return import('../server/library.mjs').then(({createLibrary}) => {
      const lib = createLibrary(tmp);
      try {
        lib(new URLSearchParams(), {revision: 0, action: 'import', preview: true,
          items: compiled.library.items.map(item => ({...item, status: 'published'}))}, ['edit']);
      } finally { lib.close(); fs.rmSync(tmp, {recursive: true, force: true}); }
      return compiled.library.items.length;
    });
  } catch (error) {
    fs.rmSync(tmp, {recursive: true, force: true});
    throw error;
  }
}

async function compileChecked({rigs = true} = {}) {
  const pack = loadPack();
  const compiled = compilePack(pack);
  const problems = checkCompiled(pack, compiled, {rigs});
  if (problems.length) throw new Error('Moose Crossing pack validation failed:\n - ' + problems.join('\n - '));
  return {pack, compiled, rigs: pack.__rigReport ?? null};
}

// ---------------------------------------------------------------------------
// --check
// ---------------------------------------------------------------------------
async function runCheck() {
  const {pack, compiled, rigs} = await compileChecked({rigs: true});
  const libraryItems = await validateLibraryWithSqlite(compiled);
  const stats = compiled.episodes.map(episodeStats);
  const interactive = pack.interactive;
  const summary = {
    ok: true,
    pack: pack.manifest.id, version: pack.manifest.version,
    counts: {
      compiledEpisodes: compiled.compiled.length, encoreReruns: compiled.reruns.length, totalEpisodes: compiled.episodes.length,
      scheduleSlots: compiled.slots.length, slotMinutes: compiled.scheduleMeta.minutes, byKind: compiled.scheduleMeta.byKind,
      libraryItems, forgeRequests: pack.forge.requests.length,
      universeProfiles: compiled.universe.profiles.length, universeRelationships: compiled.universe.relationships.length,
      proposedUniverseEvents: compiled.universe.events.length
    },
    flagshipDurations: Object.fromEntries(stats.filter(s => FLAGSHIP_IDS.includes(s.id) || s.id.startsWith('mc-g-')).map(s => [s.id, s.duration])),
    interactive: {decisionId: interactive.decision.id, openSeconds: interactive.decision.openSeconds, options: interactive.decision.options.map(o => `${o.id}:${o.episodeId}`), expectedWinner: interactive.evaluation.expectedWinner, followUp: interactive.evaluation.expectedFollowUpEpisodeId},
    station: {id: compiled.station.id, number: compiled.station.number, name: compiled.station.name, logo: compiled.station.logo, accent: compiled.station.accent, timeZone: compiled.station.programming.timeZone},
    rigs: rigs ? {checked: rigs.checked, characters: rigs.characters, issues: rigs.issues.length, catalog: rigs.catalog} : {checked: false}
  };
  console.log(JSON.stringify(summary, null, 2));
  return summary;
}

// ---------------------------------------------------------------------------
// --compile --out <dir>
// ---------------------------------------------------------------------------
async function writeCompiled(pack, compiled, outDir) {
  const {subtitles} = await import('../server/render.mjs');
  const dir = path.resolve(outDir);
  fs.rmSync(path.join(dir, 'episodes'), {recursive: true, force: true});
  fs.rmSync(path.join(dir, 'captions'), {recursive: true, force: true});
  fs.mkdirSync(path.join(dir, 'episodes'), {recursive: true});
  fs.mkdirSync(path.join(dir, 'captions'), {recursive: true});
  const station = {...compiled.station, start: Date.now()};
  const operations = [...compiled.episodes.map(ep => ({type: 'episode.save', episode: ep})), {type: 'station.save', station}];
  for (const ep of compiled.episodes) {
    writeJson(path.join(dir, 'episodes', `${ep.id}.json`), ep);
    fs.writeFileSync(path.join(dir, 'captions', `${ep.id}.srt`), subtitles(ep));
  }
  writeJson(path.join(dir, 'operations.json'), operations);
  writeJson(path.join(dir, 'station.json'), station);
  writeJson(path.join(dir, 'schedule.json'), {
    timeZone: pack.schedule.timeZone, weekOf: pack.schedule.weekOf, weekLabel: pack.schedule.weekLabel,
    playlist: pack.schedule.playlist, slots: compiled.slots, meta: compiled.scheduleMeta, programming: compiled.station.programming
  });
  writeJson(path.join(dir, 'universe.json'), compiled.universe);
  writeJson(path.join(dir, 'library.json'), {items: compiled.library.items});
  writeJson(path.join(dir, 'forge.json'), compiled.forge);
  writeJson(path.join(dir, 'interactive.json'), pack.interactive);
  writeJson(path.join(dir, 'fallback.json'), pack.fallback);
  const stats = compiled.episodes.map(episodeStats);
  const summary = {
    generatedAt: new Date().toISOString(),
    pack: {id: pack.manifest.id, version: pack.manifest.version, title: pack.manifest.title},
    counts: {
      compiledEpisodes: compiled.compiled.length, encoreReruns: compiled.reruns.length, totalEpisodes: compiled.episodes.length,
      scheduleSlots: compiled.slots.length, scheduleMinutes: compiled.scheduleMeta.minutes, byKind: compiled.scheduleMeta.byKind,
      libraryItems: compiled.library.items.length, forgeRequests: pack.forge.requests.length,
      profiles: compiled.universe.profiles.length, relationships: compiled.universe.relationships.length, proposedEvents: compiled.universe.events.length
    },
    flagships: pack.manifest.flagshipPrograms.map(program => ({
      id: program.id, title: program.title, format: program.format,
      episodes: (program.episodeId ? [program.episodeId] : [...(program.episodeIds ?? []), ...(program.branchEpisodeIds ?? []), ...(program.followUpEpisodeIds ?? [])])
        .map(id => stats.find(stat => stat.id === id)).filter(Boolean)
    })),
    station: {id: station.id, number: station.number, name: station.name, logo: station.logo, accent: station.accent, playlist: station.playlist,
      timeZone: station.programming.timeZone, slots: station.programming.slots.length, overrides: station.programming.overrides.length},
    episodes: stats,
    schedule: {byKind: compiled.scheduleMeta.byKind, days: compiled.scheduleMeta.days, uniqueEpisodes: compiled.scheduleMeta.uniqueEpisodes, rows: compiled.scheduleMeta.rows},
    universe: {profiles: compiled.universe.profiles.map(p => p.name), relationships: compiled.universe.relationships.length, events: compiled.universe.events.map(e => ({key: e.key, episodeId: e.episodeId, witnesses: e.witnesses}))},
    reruns: compiled.reruns,
    files: ['operations.json', 'station.json', 'schedule.json', 'universe.json', 'library.json', 'forge.json', 'interactive.json', 'fallback.json', 'episodes/*.json', 'captions/*.srt']
  };
  writeJson(path.join(dir, 'summary.json'), summary);
  return summary;
}

async function runCompile() {
  const {pack, compiled} = await compileChecked({rigs: true});
  const summary = await writeCompiled(pack, compiled, values.out);
  console.log(JSON.stringify({out: path.resolve(values.out), counts: summary.counts, station: summary.station}, null, 2));
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------
function makeClient(base, {auth = true} = {}) {
  const root = base.replace(/\/+$/, '');
  return async function request(method, urlPath, body, extraHeaders = {}) {
    const headers = {...extraHeaders};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && process.env.TV_AGENT_TOKEN) headers.authorization = `Bearer ${process.env.TV_AGENT_TOKEN}`;
    const res = await fetch(root + urlPath, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* XML or plain text */ }
    return {status: res.status, ok: res.ok, data, text, headers: res.headers};
  };
}
const expectOk = async (promise, what) => {
  const res = await promise;
  if (!res.ok) throw new Error(`${what}: HTTP ${res.status} ${res.text.slice(0, 400)}`);
  return res;
};
const localOnly = url => {
  const u = new URL(url);
  assert(['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname), 'Only disposable local servers (127.0.0.1/localhost) are supported');
  return u;
};

// ---------------------------------------------------------------------------
// --install <baseUrl>
// ---------------------------------------------------------------------------
async function runInstall(baseUrl) {
  localOnly(baseUrl);
  const viewerBase = values['viewer-url'] ?? process.env.MC_VIEWER_URL ?? baseUrl;
  if (values['viewer-url'] || process.env.MC_VIEWER_URL) localOnly(viewerBase);
  const {pack, compiled} = await compileChecked({rigs: true});
  const api = makeClient(baseUrl);
  const viewer = makeClient(viewerBase, {auth: false});
  const log = [];
  const receipt = {tool: 'scripts/moose-crossing.mjs', mode: 'install', generatedAt: new Date().toISOString(), baseUrl, viewerUrl: viewerBase,
    compile: {totalEpisodes: compiled.episodes.length, compiledEpisodes: compiled.compiled.length, reruns: compiled.reruns.length, slots: compiled.slots.length}};
  const note = (step, res, extra = {}) => { log.push({step, method: res.method ?? '', path: res.path ?? '', status: res.status, ...extra}); };
  log.push({step: 'library.import', method: 'POST', path: '/api/tv/library', status: 'pending'});

  // 1. Network preflight (refuse to overwrite an existing Moose Crossing install).
  const current = await expectOk(api('GET', '/api/tv'), 'GET /api/tv');
  assert(!current.data.stations.some(s => s.id === pack.identity.id), 'Station ckmc-9 already exists on this server; use a fresh data directory');
  assert(!current.data.stations.some(s => s.number === pack.identity.number), 'Channel number 9 is already in use');
  const flagshipSet = new Set(compiled.episodes.map(ep => ep.id));
  assert(!current.data.episodes.some(ep => flagshipSet.has(ep.id)), 'Moose Crossing episode IDs already exist on this server');
  receipt.networkBefore = {revision: current.data.revision, stations: current.data.stations.length, episodes: current.data.episodes.length};

  // 2. Library import: every pack resource is published through the real library API (preview then commit).
  const libBefore = await expectOk(api('GET', '/api/tv/library?status=all&limit=1'), 'GET /api/tv/library');
  const libraryItems = compiled.library.items.map(item => ({...item, status: 'published'}));
  const preview = await expectOk(api('POST', '/api/tv/library', {revision: libBefore.data.revision, action: 'import', preview: true, items: libraryItems}), 'library import preview');
  assert(preview.data.preview === true && preview.data.revision === libBefore.data.revision, 'library preview must roll back');
  const imported = await expectOk(api('POST', '/api/tv/library', {revision: libBefore.data.revision, action: 'import', items: libraryItems}), 'library import commit');
  assert(imported.data.revision === libBefore.data.revision + 1, 'library revision should advance once');
  const libPublished = await expectOk(api('GET', '/api/tv/library?status=published&limit=500'), 'GET published library');
  const publishedKeys = new Set(libPublished.data.items.map(item => `${item.id}@${item.version}`));
  for (const item of libraryItems) assert(publishedKeys.has(`${item.id}@${item.version}`), `library item ${item.id}@${item.version} not published`);
  receipt.library = {revisionBefore: libBefore.data.revision, revisionAfter: imported.data.revision, imported: libraryItems.length,
    publishedTotal: libPublished.data.total, ids: libraryItems.map(item => `${item.id}@${item.version}`)};
  note('library.import', {method: 'POST', path: '/api/tv/library'}, {status: 200, count: libraryItems.length, revision: imported.data.revision});

  // 3. Forge requests: submit -> run (review draft) -> approve (publish).
  receipt.forge = [];
  for (const request of pack.forge.requests) {
    const existing = await api('GET', `/api/tv/forge?id=${encodeURIComponent(request.id)}`);
    if (existing.ok && existing.data?.request?.status === 'fulfilled') {
      receipt.forge.push({id: request.id, type: request.type, skipped: true, status: 'fulfilled', resource: existing.data.request.resource});
      continue;
    }
    const submitBody = {id: request.id, type: request.type, description: request.description, spec: request.spec, priority: request.priority, reviewPolicy: request.reviewPolicy, autoRun: false};
    const submitted = await expectOk(api('POST', '/api/tv/forge', submitBody), `forge submit ${request.id}`);
    const submitReq = submitted.data.request ?? submitted.data;
    assert(submitReq.status === 'open', `forge ${request.id} should be open after submit (got ${submitReq.status})`);
    const ran = await expectOk(api('POST', '/api/tv/forge/run', {id: request.id}), `forge run ${request.id}`);
    const runReq = ran.data.request ?? ran.data;
    assert(['review', 'fulfilled'].includes(runReq.status), `forge ${request.id} unexpected run status ${runReq.status}: ${runReq.lastError ?? ''}`);
    let approved = null, resource = runReq.resource ?? null, candidate = runReq.candidate ?? null;
    if (runReq.status === 'review') {
      const app = await expectOk(api('POST', '/api/tv/forge/approve', {id: request.id}), `forge approve ${request.id}`);
      const appReq = app.data.request ?? app.data;
      assert(appReq.status === 'fulfilled' && app.data.approved === true, `forge ${request.id} approval failed`);
      approved = true; resource = appReq.resource ?? app.data.resource; candidate = appReq.candidate ?? candidate;
    }
    receipt.forge.push({id: request.id, type: request.type, submitted: submitReq.status, ran: runReq.status, approved,
      candidate: candidate ? `${candidate.id}@${candidate.version}` : null, resource: resource ? `${resource.id}@${resource.version}` : null,
      reused: Boolean(ran.data.reused ?? runReq.reused), reviewPolicy: request.reviewPolicy});
    note('forge.request', {method: 'POST', path: '/api/tv/forge'}, {status: 200, id: request.id, resource: receipt.forge.at(-1).resource});
  }
  const forgeList = await expectOk(api('GET', '/api/tv/forge'), 'GET /api/tv/forge');
  for (const request of pack.forge.requests) {
    const row = forgeList.data.requests.find(r => r.id === request.id);
    assert(row?.status === 'fulfilled', `forge request ${request.id} not fulfilled`);
  }
  // Published forge candidates must be visible in the published library.
  const libAfterForge = await expectOk(api('GET', '/api/tv/library?status=all&limit=500'), 'GET library (after forge)');
  const allKeys = new Map(libAfterForge.data.items.map(item => [`${item.id}@${item.version}`, item.status]));
  for (const row of receipt.forge) if (row.resource) assert(allKeys.get(row.resource) === 'published', `forge resource ${row.resource} not found as published library item`);
  receipt.library.publishedAfterForge = libAfterForge.data.items.filter(i => i.status === 'published').length;
  receipt.library.forgePublished = receipt.forge.filter(f => f.resource).map(f => f.resource);
  receipt.forgeSummary = {total: forgeList.data.total, counts: forgeList.data.counts, approvalPath: 'submit(autoRun:false) -> run -> approve'};

  // 4. Network: save 31 episodes and station ckmc-9 in one transaction (preview then commit).
  const stationStart = Date.now();
  const station = {...compiled.station, start: stationStart};
  const operations = [...compiled.episodes.map(ep => ({type: 'episode.save', episode: ep})), {type: 'station.save', station}];
  const netPreview = await expectOk(api('POST', '/api/tv', {revision: current.data.revision, preview: true, operations}), 'network preview');
  assert(netPreview.data.revision === current.data.revision + 1, 'network preview should describe the next revision without persisting');
  const afterPreview = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv (after preview)')).data;
  assert.equal(afterPreview.revision, current.data.revision, 'network preview must not persist');
  const saved = await expectOk(api('POST', '/api/tv', {revision: current.data.revision, operations}), 'network commit');
  assert(saved.data.revision === current.data.revision + 1, 'network revision should advance once');
  receipt.network = {revisionBefore: current.data.revision, revisionAfter: saved.data.revision, episodesAdded: compiled.episodes.length, stationId: station.id, stationStart};
  note('network.commit', {method: 'POST', path: '/api/tv'}, {status: 200, revision: saved.data.revision, operations: operations.length});

  // 5. Universe: profiles, baseline relationships, proposed-only events.
  const uniBefore = await expectOk(api('GET', '/api/universe/state'), 'GET /api/universe/state');
  receipt.universe = {before: {revision: uniBefore.data.revision, events: uniBefore.data.events.length, relationships: uniBefore.data.relationships.length}, eventIds: {}};
  for (const profile of compiled.universe.profiles) {
    const res = await expectOk(api('POST', '/api/universe/characters', profile), `universe character ${profile.name}`);
    assert(res.data.name === profile.name, `character save ${profile.name}`);
  }
  for (const rel of compiled.universe.relationships) {
    const res = await expectOk(api('POST', '/api/universe/relationships', {from: rel.from, to: rel.to, label: rel.label}), `universe relationship ${rel.id}`);
    assert(res.data.from === rel.from && res.data.to === rel.to, `relationship save ${rel.id}`);
  }
  for (const event of compiled.universe.events) {
    const body = {episodeId: event.episodeId, summary: event.summary, witnesses: event.witnesses};
    if (event.relationship) body.relationship = event.relationship;
    if (event.reaction) body.reaction = event.reaction;
    if (event.tags) body.tags = event.tags;
    const res = await expectOk(api('POST', '/api/universe/events', body), `universe event ${event.key}`);
    assert(res.data.status === 'proposed' && res.data.id, `event ${event.key} must be created as proposed`);
    receipt.universe.eventIds[event.key] = res.data.id;
  }
  const uniAfter = await expectOk(api('GET', '/api/universe/state'), 'GET /api/universe/state (after)');
  const uniEvents = uniAfter.data.events;
  const keyOfId = new Map(Object.entries(receipt.universe.eventIds).map(([key, id]) => [id, key]));
  const byKey = new Map(uniEvents.map(e => [keyOfId.get(e.id), e]));
  assert(uniEvents.length === compiled.universe.events.length, `universe events count ${uniEvents.length}`);
  assert(uniEvents.every(e => e.status === 'proposed'), 'all baseline universe events must be proposed');
  assert(uniAfter.data.relationships.filter(r => !r.eventId).length >= compiled.universe.relationships.length, 'baseline relationships missing');
  receipt.universe.after = {revision: uniAfter.data.revision, profilesSaved: compiled.universe.profiles.length,
    rosterCharacters: uniAfter.data.characters.length, relationships: uniAfter.data.relationships.length,
    events: uniEvents.length, proposed: uniEvents.filter(e => e.status === 'proposed').length, published: uniEvents.filter(e => e.status === 'published').length};
  receipt.universe.events = Object.fromEntries([...byKey].map(([key, event]) => [key, {id: event.id, episodeId: event.episodeId, status: event.status, witnesses: event.witnesses}]));
  note('universe.install', {method: 'POST', path: '/api/universe/*'}, {status: 200, profiles: compiled.universe.profiles.length, relationships: compiled.universe.relationships.length, events: uniEvents.length});

  // 6. Verify station identity, weekly schedule, guide/XMLTV before the interactive decision.
  const live = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv (installed)')).data;
  const liveStation = live.stations.find(s => s.id === pack.identity.id);
  assert(liveStation, 'installed station ckmc-9 missing');
  const identity = pack.identity;
  assert.equal(liveStation.number, '9'); assert.equal(liveStation.name, identity.name); assert.equal(liveStation.logo, identity.logo);
  assert.equal(liveStation.accent, identity.accent); assert.equal(liveStation.enabled, true);
  assert.deepEqual(liveStation.playlist, pack.schedule.playlist);
  assert.equal(liveStation.programming.timeZone, TZ);
  assert.deepEqual(liveStation.programming.slots, compiled.station.programming.slots);
  assert.equal(liveStation.programming.slots.length, compiled.slots.length);
  assert.equal(liveStation.programming.overrides.length, 0);
  for (const ep of compiled.episodes) {
    const savedEp = live.episodes.find(e => e.id === ep.id);
    assert(savedEp, `episode ${ep.id} missing after install`);
    assert.equal(JSON.stringify(savedEp), JSON.stringify(ep), `episode ${ep.id} changed through save`);
  }
  receipt.station = {id: liveStation.id, number: liveStation.number, name: liveStation.name, logo: liveStation.logo, accent: liveStation.accent,
    enabled: liveStation.enabled, start: liveStation.start, playlist: liveStation.playlist, slots: liveStation.programming.slots.length,
    overrides: liveStation.programming.overrides.length, timeZone: liveStation.programming.timeZone};
  note('station.verify', {method: 'GET', path: '/api/tv'}, {status: 200, station: liveStation.id, slots: liveStation.programming.slots.length});

  const weekStart = localTimeEpoch(Date.now(), 0, '00:00');
  const weekLocal = tzParts(weekStart);
  const audit = {weekStart, weekStartLabel: localStamp(weekStart), timeZone: TZ, slotsChecked: 0, matched: 0, mismatches: [],
    sampleStepMinutes: 5, samples: 0, nullSamples: 0, fallbackOnlySamples: 0, observedEpisodes: []};
  const at = compileSchedule(live, liveStation);
  const observed = new Set();
  const mondayOffset = day => (day + 6) % 7; // engine day 0 = Sunday .. 6 = Saturday; weekStart is Monday 00:00 local
  for (const slot of compiled.slots) {
    const [hh, mm] = slot.start.split(':').map(Number);
    const t = localToEpoch(weekLocal.year, weekLocal.month, weekLocal.day + mondayOffset(slot.day), hh, mm);
    const hit = at(t + 1000);
    audit.slotsChecked++;
    if (hit && hit.episode.id === slot.episodeId && hit.start === t && hit.end === t + slot.minutes * MINUTE) audit.matched++;
    else audit.mismatches.push({day: slot.day, start: slot.start, expected: slot.episodeId, got: hit ? {episodeId: hit.episode.id, start: hit.start, end: hit.end} : null});
  }
  for (let t = weekStart; t < weekStart + 7 * DAY; t += audit.sampleStepMinutes * MINUTE) {
    const hit = at(t);
    audit.samples++;
    if (!hit) { audit.nullSamples++; continue; }
    observed.add(hit.episode.id);
    const parent = at.parent(t);
    if (parent && pack.schedule.playlist.includes(parent.episode.id) && !hit.branch) audit.fallbackOnlySamples++;
  }
  audit.observedEpisodes = [...observed].sort();
  assert.equal(audit.mismatches.length, 0, `schedule audit mismatches: ${JSON.stringify(audit.mismatches.slice(0, 3))}`);
  assert.equal(audit.nullSamples, 0, 'schedule returned null during the broadcast week');
  assert.equal(audit.matched, compiled.slots.length);
  const ckmc = {...live, stations: live.stations.filter(s => s.id === pack.identity.id)};
  const weekXml = xmltv(ckmc, weekStart, weekStart + 7 * DAY);
  const programmeCount = (weekXml.match(/<programme /g) ?? []).length;
  audit.xmltv = {programmes: programmeCount, scheduledSlots: compiled.slots.length, fallbackLoopProgrammes: programmeCount - compiled.slots.length,
    bytes: Buffer.byteLength(weekXml), channelPresent: weekXml.includes('<channel id="ckmc-9">'),
    displayNamePresent: weekXml.includes('<display-name>CKMC 9 Moose Crossing</display-name>')};
  const expectedTitles = ['Hard Water', 'Under the Headframe', 'CKMC News at Six', 'The Crossing Line', 'The Midnight Signal',
    'Casino Night at the Legion: The Odds Have It', "Prospector's Rest Diner: The Accord Booth", "Quill's Hardware & Feed: If It's Not on the Shelf",
    'Northern Pines Credit Union: Let\'s Look at the Numbers', 'CKMC 9 Sign-On', 'CKMC 9 Sign-Off'];
  for (const title of expectedTitles) assert(weekXml.includes(title.replaceAll('&', '&amp;').replaceAll("'", '&apos;')) || weekXml.includes(title), `7-day XMLTV missing title ${title}`);
  audit.xmltv.titlesVerified = expectedTitles.length;
  assert.ok(programmeCount >= compiled.slots.length, `7-day XMLTV programmes ${programmeCount} fewer than scheduled slots ${compiled.slots.length}`);
  assert.ok(audit.xmltv.fallbackLoopProgrammes > 0, 'gaps should be filled by the station playlist default loop');
  receipt.scheduleAudit = audit;
  const guide = await expectOk(api('GET', '/api/tv/guide.xml'), 'GET /api/tv/guide.xml');
  assert(guide.text.includes('<tv') && guide.text.includes('<channel id="ckmc-9">') && guide.text.includes('CKMC 9 Moose Crossing'), 'guide.xml endpoint missing CKMC 9 channel');
  receipt.guide = {endpoint: '/api/tv/guide.xml', status: guide.status, bytes: Buffer.byteLength(guide.text), channel: 'ckmc-9',
    programmesInNextHour: (guide.text.match(/<programme /g) ?? []).length, weekXmlProgrammes: programmeCount};
  note('guide.verify', {method: 'GET', path: '/api/tv/guide.xml'}, {status: guide.status, bytes: receipt.guide.bytes});

  if (values['viewer-url'] || process.env.MC_VIEWER_URL) {
    const v = await expectOk(viewer('GET', '/api/tv'), 'viewer GET /api/tv');
    const vs = v.data.stations.find(s => s.id === 'ckmc-9');
    assert(vs && vs.number === '9', 'viewer surface does not expose CKMC 9');
    assert(v.data.episodes.filter(e => flagshipSet.has(e.id)).every(e => e.editorial?.mode === 'fiction'), 'viewer episodes must all be fiction and broadcastable');
    receipt.viewer = {url: viewerBase, stationVisible: true, episodesVisible: v.data.episodes.filter(e => flagshipSet.has(e.id)).length, stationsVisible: v.data.stations.length};
  }

  // 7. Interactive Casino Night decision through the real audience API (operator arm, viewer cookies, 3 options, 4 voters).
  const ev = pack.interactive.evaluation;
  const cookies = [];
  for (let i = 0; i < ev.viewers; i++) {
    const res = await viewer('GET', '/api/audience/state?stationId=ckmc-9');
    assert(res.ok, `audience state cookie ${i + 1}: ${res.text}`);
    const setCookie = res.headers.get('set-cookie');
    assert(setCookie, 'audience state must issue a viewer cookie');
    cookies.push(setCookie.split(';')[0]);
  }
  const armed = await expectOk(api('POST', '/api/audience/arm', {stationId: 'ckmc-9', episodeId: 'mc-g-casino-night', decisionId: 'house-edge', seconds: ev.armSeconds}), 'audience arm');
  const openPoll = armed.data.poll;
  assert(openPoll?.status === 'open' && openPoll.kind === 'decision', 'decision poll should be open after arm');
  assert.equal(openPoll.options.length, 3);
  assert.deepEqual(openPoll.options.map(o => o.id), ['cash', 'ride', 'fold']);
  assert.deepEqual(openPoll.options.map(o => o.episodeId), [pack.interactive.decision.options[0].episodeId, pack.interactive.decision.options[1].episodeId, pack.interactive.decision.options[2].episodeId]);
  assert(openPoll.options.every(o => o.offset === 62), 'option offsets should equal the 62s divergence point');
  const votes = [];
  for (let i = 0; i < cookies.length; i++) {
    const optionId = ev.ballot[i];
    const res = await expectOk(viewer('POST', '/api/audience/vote', {stationId: 'ckmc-9', pollId: openPoll.id, optionId}, {cookie: cookies[i]}), `audience vote ${i + 1}`);
    assert(res.data.ok === true, `vote ${i + 1} not acknowledged`);
    votes.push({viewer: i + 1, optionId, ok: true});
  }
  // Duplicate vote from viewer 1 must be rejected.
  const dup = await viewer('POST', '/api/audience/vote', {stationId: 'ckmc-9', pollId: openPoll.id, optionId: 'cash'}, {cookie: cookies[0]});
  assert.equal(dup.status, 409, 'duplicate vote must be rejected');
  let closed = null;
  const deadline = Date.now() + (ev.armSeconds + 12) * 1000;
  while (Date.now() < deadline && !closed) {
    const res = await viewer('GET', '/api/audience/state?stationId=ckmc-9');
    assert(res.ok, 'audience state polling failed');
    if (res.data.poll?.status === 'closed' && res.data.poll.committed && res.data.branch) closed = res.data;
    else await sleep(150);
  }
  assert(closed, 'decision poll did not auto-close and commit a branch window');
  const finalPoll = closed.poll, branch = closed.branch;
  const counts = Object.fromEntries(finalPoll.options.map(o => [o.id, o.count]));
  assert.equal(finalPoll.winner, ev.expectedWinner); assert.equal(finalPoll.effective, ev.expectedEffective); assert.equal(finalPoll.basis, 'votes');
  assert.deepEqual(counts, {cash: 1, ride: 2, fold: 1});
  assert.equal('votes' in finalPoll, false, 'ballot must not leak individual votes');
  assert.equal(branch.episodeId, ev.expectedBranchEpisodeId); assert.equal(branch.offsetMs, 62000);
  assert.equal(branch.end - branch.start, 238000, 'winning branch overlay should run 238s from the close time');
  const afterDecision = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv (after decision)')).data;
  const netBranch = (afterDecision.branches ?? []).find(b => b.pollId === finalPoll.id);
  assert(netBranch && netBranch.episodeId === ev.expectedBranchEpisodeId && netBranch.stationId === 'ckmc-9', 'branch window not persisted on network');
  const liveStation2 = afterDecision.stations.find(s => s.id === 'ckmc-9');
  const atLive = compileSchedule(afterDecision, liveStation2);
  const during = atLive(branch.start + 1000);
  assert(during && during.episode.id === ev.expectedBranchEpisodeId, 'winning branch episode is not airing during the overlay window');
  assert.equal(during.start, branch.start - 62000, 'viewer local branch time should begin at the 62s divergence point');
  assert.equal(during.branch.optionId, ev.expectedWinner);
  const duringEnd = atLive(branch.end - 1000);
  assert(duringEnd && duringEnd.episode.id === ev.expectedBranchEpisodeId, 'winning branch should still be airing at the end of its window');
  const parentOnly = compileSchedule(afterDecision, liveStation2, {overlay: false});
  const parentBefore = parentOnly(branch.start + 1000);
  const after = atLive(branch.end + 1000);
  const parentAfter = parentOnly(branch.end + 1000);
  assert(after && parentAfter && after.episode.id === parentAfter.episode.id, 'parent schedule should resume after the branch window');
  // Winning branch never airs in the parent schedule without the overlay.
  assert(parentBefore.episode.id !== ev.expectedBranchEpisodeId, 'branch episode must not be part of the parent schedule');
  const branchFrameRes = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/tv/frame.png?episodeId=${ev.expectedBranchEpisodeId}&stationId=ckmc-9&t=100`, {headers: process.env.TV_AGENT_TOKEN ? {authorization: `Bearer ${process.env.TV_AGENT_TOKEN}`} : {}});
  let branchFrame = null;
  if (branchFrameRes.ok) {
    const buf = Buffer.from(await branchFrameRes.arrayBuffer());
    assert(buf.length > 10000 && buf.subarray(1, 4).toString() === 'PNG', 'branch frame PNG invalid');
    const cacheDir = path.join(ROOT, 'cache/moose-crossing');
    fs.mkdirSync(cacheDir, {recursive: true});
    const framePath = path.join(cacheDir, 'branch-ride-frame.png');
    fs.writeFileSync(framePath, buf);
    branchFrame = {path: path.relative(ROOT, framePath).replaceAll('\\', '/'), bytes: buf.length};
  }
  receipt.interactive = {
    decisionId: 'house-edge', entryEpisodeId: 'mc-g-casino-night', pollId: finalPoll.id,
    openedAt: openPoll.openedAt, expiresAt: openPoll.expiresAt, closedAt: finalPoll.closedAt, armSeconds: ev.armSeconds,
    options: finalPoll.options.map(o => ({id: o.id, label: o.label, episodeId: o.episodeId, offset: o.offset, count: o.count})),
    votes, duplicateVoteRejected: dup.status === 409,
    result: {status: finalPoll.status, committed: finalPoll.committed, winner: finalPoll.winner, effective: finalPoll.effective, basis: finalPoll.basis, counts,
      branch: {episodeId: branch.episodeId, offsetMs: branch.offsetMs, start: branch.start, end: branch.end, durationMs: branch.end - branch.start}},
    schedule: {
      during: {episodeId: during.episode.id, start: during.start, end: during?.end ?? null, branch: during.branch, localSecondsAtPlus1s: Math.round((branch.start + 1000 - during.start) / 1000)},
      duringEnd: {episodeId: duringEnd.episode.id},
      parentWithoutOverlay: {episodeId: parentBefore.episode.id},
      after: {episodeId: after.episode.id, start: after.start, parentEpisodeId: parentAfter.episode.id, resumedAt: branch.end + 1000},
      persistedBranch: {stationId: netBranch.stationId, pollId: netBranch.pollId, episodeId: netBranch.episodeId, offsetMs: netBranch.offsetMs, start: netBranch.start, end: netBranch.end}
    },
    frame: branchFrame
  };
  note('interactive.arm', {method: 'POST', path: '/api/audience/arm'}, {status: 201, pollId: openPoll.id});
  note('interactive.vote', {method: 'POST', path: '/api/audience/vote'}, {status: 200, votes: votes.length});
  note('interactive.close', {method: 'GET', path: '/api/audience/state'}, {status: 200, winner: finalPoll.winner, branch: branch.episodeId});

  // 8. Canon: only the winning branch's proposal publishes; losing proposals stay proposed.
  const uniDecision = await expectOk(api('GET', '/api/universe/state'), 'GET /api/universe/state (canon)');
  const canonByKey = {};
  for (const [key, id] of Object.entries(receipt.universe.eventIds)) {
    const event = uniDecision.data.events.find(e => e.id === id);
    canonByKey[key] = {id, status: event?.status ?? 'missing', pollId: event?.pollId ?? null, episodeId: event?.episodeId ?? null};
  }
  for (const [key, expected] of Object.entries(ev.expectedCanonStatus)) {
    if (key === 'canon-casino-ride') {
      assert.equal(canonByKey[key].status, 'published'); assert.equal(canonByKey[key].pollId, finalPoll.id);
    } else assert.equal(canonByKey[key].status, 'proposed', `${key} must remain proposed (got ${canonByKey[key].status})`);
  }
  assert.equal(uniDecision.data.events.filter(e => e.status === 'published').length, 1, 'exactly one canon event may publish from the decision');
  const odetteKnowledge = await expectOk(api('GET', '/api/universe/knowledge?name=' + encodeURIComponent('Odette Brennan-Larocque')), 'universe knowledge Odette');
  const knownIds = new Set(odetteKnowledge.data.events.map(e => e.id));
  assert(knownIds.has(receipt.universe.eventIds['canon-casino-ride']), 'winning canon missing from Odette knowledge');
  for (const key of ['canon-casino-cash', 'canon-casino-fold', 'canon-morning-cash', 'canon-morning-ride', 'canon-morning-fold']) assert(!knownIds.has(receipt.universe.eventIds[key]), `losing/unpublished ${key} leaked into knowledge`);
  const odetteToChandler = uniDecision.data.relationships.find(r => r.from === 'Odette Brennan-Larocque' && r.to === 'Chandler Voss');
  assert.match(odetteToChandler?.label ?? '', /signed North Star's letter of intent on a diner napkin/, 'winning relationship canon not applied');
  receipt.canon = {events: canonByKey, publishedCount: uniDecision.data.events.filter(e => e.status === 'published').length,
    proposedCount: uniDecision.data.events.filter(e => e.status === 'proposed').length,
    involvedCharactersRequirement: 'no profile/relationship edits were sent; all canon came from universe.publish via the decision poll',
    knowledge: {name: 'Odette Brennan-Larocque', knownIds: odetteKnowledge.data.events.map(e => e.id), loserIdsLeaked: 0},
    relationship: {from: 'Odette Brennan-Larocque', to: 'Chandler Voss', label: odetteToChandler?.label}};
  note('canon.verify', {method: 'GET', path: '/api/universe/state'}, {status: 200, published: 1, proposed: uniDecision.data.events.length - 1});

  // 9. Follow-up selection: place the winner-matching Morning After in the next Friday 21:05 America/Toronto slot via a one-off override.
  const followUpId = pack.interactive.followUp.variants[finalPoll.effective];
  assert.equal(followUpId, ev.expectedFollowUpEpisodeId);
  const followUpEp = compiled.byId.get(followUpId);
  const followUpStart = (() => {
    const local = tzParts(Date.now());
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const current = days.indexOf(local.weekday);
    let ahead = (4 - current + 7) % 7;
    let epoch = localToEpoch(local.year, local.month, local.day + ahead, 21, 5);
    if (epoch <= Date.now()) { ahead += 7; epoch = localToEpoch(local.year, local.month, local.day + ahead, 21, 5); }
    return epoch;
  })();
  const freshNet = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv (before override)')).data;
  const freshStation = freshNet.stations.find(s => s.id === 'ckmc-9');
  const override = {start: followUpStart, minutes: pack.interactive.followUp.slot.minutes, episodeId: followUpId};
  const overridden = await expectOk(api('POST', '/api/tv', {revision: freshNet.revision,
    operations: [{type: 'station.save', station: {...freshStation, programming: {...freshStation.programming, overrides: [...freshStation.programming.overrides, override]}}}]}), 'station follow-up override');
  const finalNet = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv (final)')).data;
  const finalStation = finalNet.stations.find(s => s.id === 'ckmc-9');
  assert.equal(finalStation.programming.overrides.length, 1);
  assert.deepEqual(finalStation.programming.overrides[0], override);
  const atFinal = compileSchedule(finalNet, finalStation);
  const followHit = atFinal(followUpStart + 60000);
  assert(followHit && followHit.episode.id === followUpId && followHit.start === followUpStart, 'follow-up override does not air at Friday 21:05');
  assert.equal(Math.round((followHit.end - followHit.start) / MINUTE), 3);
  const followXml = xmltv({...finalNet, stations: [finalStation]}, followUpStart, followUpStart + 3 * MINUTE);
  const followTitle = followUpEp.title;
  assert(followXml.includes(followTitle.replaceAll('&', '&amp;').replaceAll("'", '&apos;')) || followXml.includes(followTitle), 'follow-up missing from XMLTV');
  const losingFollowUps = pack.interactive.decision.options.filter(o => o.id !== finalPoll.effective).map(o => o.followUpEpisodeId);
  assert(losingFollowUps.every(id => id !== followUpId), 'losing follow-up selected');
  const finalSlots = finalStation.programming.slots.map(s => s.episodeId);
  assert(losingFollowUps.every(id => !finalSlots.includes(id)), 'losing follow-up must never be in the weekly schedule');
  assert(losingFollowUps.every(id => !followXml.includes(compiled.byId.get(id).title)), 'losing follow-up aired in the follow-up window');
  for (const id of losingFollowUps) assert.equal(canonByKey[pack.interactive.decision.options.find(o => o.followUpEpisodeId === id).canonKeys[1]].status, 'proposed');
  receipt.followUp = {
    winnerOption: finalPoll.effective, episodeId: followUpId, title: followTitle, durationSeconds: round3(followUpEp.lines.reduce((s, l) => s + l.duration, 0)),
    localSlot: localStamp(followUpStart), weekday: tzParts(followUpStart).weekday, localClock: `${String(tzParts(followUpStart).hour).padStart(2, '0')}:${String(tzParts(followUpStart).minute).padStart(2, '0')}`,
    timeZone: TZ, override, networkRevisionBefore: freshNet.revision, networkRevisionAfter: overridden.data.revision,
    scheduled: {episodeId: followHit.episode.id, start: followHit.start, end: followHit.end, localSecondsAtPlus1s: Math.round((followUpStart + 1000 - followHit.start) / 1000)},
    xmltvContainsFollowUp: true, losingFollowUpIds: losingFollowUps.map(id => ({episodeId: id, scheduled: false, canonStatus: 'proposed'}))
  };
  note('followup.schedule', {method: 'POST', path: '/api/tv'}, {status: 200, episodeId: followUpId, revision: overridden.data.revision});

  receipt.apiLog = log;
  const receiptPath = path.resolve(values.receipt);
  writeJson(receiptPath, receipt);
  console.log(JSON.stringify({receipt: receiptPath, library: {imported: receipt.library.imported, revision: receipt.library.revisionAfter},
    forge: receipt.forge.map(f => `${f.id}:${f.resource}`), station: receipt.station.id, schedule: {slots: receipt.station.slots, matched: audit.matched, xmltvProgrammes: programmeCount},
    universe: receipt.universe.after, interactive: {pollId: finalPoll.id, winner: finalPoll.winner, effective: finalPoll.effective, branch: branch.episodeId, branchWindow: [branch.start, branch.end]},
    canon: {published: Object.entries(canonByKey).filter(([, v]) => v.status === 'published').map(([k]) => k), proposed: Object.entries(canonByKey).filter(([, v]) => v.status === 'proposed').map(([k]) => k)},
    followUp: {episodeId: followUpId, slot: receipt.followUp.localSlot, override}, frame: branchFrame}, null, 2));
  return receipt;
}

// ---------------------------------------------------------------------------
// --verify (compiled artifacts and/or live install)
// ---------------------------------------------------------------------------
async function runVerify() {
  const {pack, compiled} = await compileChecked({rigs: true});
  const report = {verifiedAt: new Date().toISOString(), compiled: null, live: null};
  const outDir = path.resolve(values.out);
  const summaryFile = path.join(outDir, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = readJson(summaryFile);
    assert.equal(summary.counts.totalEpisodes, compiled.episodes.length);
    assert.equal(summary.counts.compiledEpisodes, compiled.compiled.length);
    assert.equal(summary.counts.encoreReruns, compiled.reruns.length);
    assert.equal(summary.counts.scheduleSlots, compiled.slots.length);
    assert.equal(summary.counts.libraryItems, compiled.library.items.length);
    assert.equal(summary.counts.forgeRequests, pack.forge.requests.length);
    assert.equal(summary.station.id, 'ckmc-9'); assert.equal(summary.station.number, '9'); assert.equal(summary.station.timeZone, TZ);
    for (const ep of compiled.episodes) {
      const file = path.join(outDir, 'episodes', `${ep.id}.json`);
      assert.ok(fs.existsSync(file), `compiled episode missing: ${ep.id}`);
      assert.equal(JSON.stringify(readJson(file)), JSON.stringify(ep), `compiled episode drifted: ${ep.id}`);
      const srt = path.join(outDir, 'captions', `${ep.id}.srt`);
      assert.ok(fs.existsSync(srt), `caption file missing: ${ep.id}`);
      const spoken = ep.lines.filter(l => !l.silent).length;
      const text = fs.readFileSync(srt, 'utf8');
      assert.equal((text.match(/-->/g) ?? []).length, spoken, `caption cue count mismatch for ${ep.id}`);
      const seconds = round3(ep.lines.reduce((s, l) => s + l.duration, 0));
      assert.equal(Number.isInteger(Math.round(seconds / 60)), true);
      assert.ok(Math.abs(seconds / 60 - Math.round(seconds / 60)) < 1e-6, `episode ${ep.id} is not whole-minute`);
    }
    const ops = readJson(path.join(outDir, 'operations.json'));
    assert.equal(ops.filter(op => op.type === 'episode.save').length, compiled.episodes.length);
    assert.equal(ops.filter(op => op.type === 'station.save').length, 1);
    const scheduleFile = readJson(path.join(outDir, 'schedule.json'));
    assert.equal(scheduleFile.slots.length, compiled.slots.length);
    assert.equal(scheduleFile.meta.slotCount, compiled.slots.length);
    report.compiled = {out: outDir, summaryCounts: summary.counts, episodesVerified: compiled.episodes.length, captionsVerified: compiled.episodes.length,
      operations: ops.length, slots: compiled.slots.length, station: summary.station};
  } else report.compiled = {out: outDir, skipped: 'summary.json not found (run --compile first)'};

  if (values.base) {
    localOnly(values.base);
    const api = makeClient(values.base);
    const live = (await expectOk(api('GET', '/api/tv'), 'GET /api/tv')).data;
    const station = live.stations.find(s => s.id === 'ckmc-9');
    assert(station, 'live station ckmc-9 missing');
    assert.equal(station.number, '9'); assert.equal(station.name, pack.identity.name); assert.equal(station.logo, pack.identity.logo);
    assert.equal(station.accent, pack.identity.accent); assert.equal(station.enabled, true);
    assert.deepEqual(station.playlist, pack.schedule.playlist);
    assert.equal(station.programming.timeZone, TZ);
    assert.deepEqual(station.programming.slots, compiled.station.programming.slots);
    for (const ep of compiled.episodes) {
      const saved = live.episodes.find(e => e.id === ep.id);
      assert(saved, `live episode missing ${ep.id}`);
      assert.equal(JSON.stringify(saved), JSON.stringify(ep), `live episode drifted ${ep.id}`);
    }
    const lib = (await expectOk(api('GET', '/api/tv/library?status=published&limit=500'), 'GET library')).data;
    const keys = new Set(lib.items.map(i => `${i.id}@${i.version}`));
    for (const item of compiled.library.items) assert(keys.has(`${item.id}@${item.version}`), `live library item missing ${item.id}@${item.version}`);
    const forge = (await expectOk(api('GET', '/api/tv/forge'), 'GET forge')).data;
    for (const req of pack.forge.requests) {
      const row = forge.requests.find(r => r.id === req.id);
      assert(row?.status === 'fulfilled', `live forge request ${req.id} is not fulfilled`);
    }
    const uni = (await expectOk(api('GET', '/api/universe/state'), 'GET universe')).data;
    assert(uni.characters.length >= 20, 'live universe profiles missing');
    assert(uni.relationships.length >= compiled.universe.relationships.length, 'live universe relationships missing');
    assert(uni.relationships.filter(r => !r.eventId).length >= compiled.universe.relationships.length - 1, 'live baseline relationships missing');
    assert(uni.events.length === compiled.universe.events.length, `live universe events ${uni.events.length} != ${compiled.universe.events.length}`);
    const guide = await expectOk(api('GET', '/api/tv/guide.xml'), 'GET guide.xml');
    assert(guide.text.includes('<channel id="ckmc-9">') && guide.text.includes('CKMC 9 Moose Crossing'), 'live guide.xml missing CKMC 9');
    const weekStart = localTimeEpoch(Date.now(), 0, '00:00');
    const at = compileSchedule(live, station);
    let slotMismatch = 0;
    const local = tzParts(weekStart);
    for (const slot of compiled.slots) {
      const [hh, mm] = slot.start.split(':').map(Number);
      const t = localToEpoch(local.year, local.month, local.day + (slot.day + 6) % 7, hh, mm);
      const hit = at(t + 1000);
      if (!hit || hit.episode.id !== slot.episodeId || hit.start !== t) slotMismatch++;
    }
    report.live = {base: values.base, networkRevision: live.revision, station: {id: station.id, number: station.number, name: station.name, logo: station.logo, accent: station.accent, enabled: station.enabled, playlist: station.playlist.length,
      slots: station.programming.slots.length, overrides: station.programming.overrides.length, timeZone: station.programming.timeZone},
      episodes: compiled.episodes.length, libraryPublished: lib.total, forgeFulfilled: forge.requests.filter(r => r.status === 'fulfilled').length,
      universe: {profilesSaved: compiled.universe.profiles.length, rosterCharacters: uni.characters.length, relationships: uni.relationships.length,
        baselineRelationships: uni.relationships.filter(r => !r.eventId).length, proposed: uni.events.filter(e => e.status === 'proposed').length, published: uni.events.filter(e => e.status === 'published').length},
      scheduleSlotsVerified: compiled.slots.length - slotMismatch, slotMismatches: slotMismatch, branches: (live.branches ?? []).length};

    const receiptPath = path.resolve(values.receipt);
    if (fs.existsSync(receiptPath)) {
      const receipt = readJson(receiptPath);
      // Canon state must match the recorded decision outcome.
      const publishedKeys = new Set(Object.entries(receipt.canon.events).filter(([, v]) => v.status === 'published').map(([k]) => k));
      const livePublished = uni.events.filter(e => e.status === 'published');
      assert.equal(livePublished.length, publishedKeys.size, 'live published events differ from receipt');
      assert.deepEqual(livePublished.map(e => e.episodeId).sort(), receipt.canon.events['canon-casino-ride'] ? [receipt.canon.events['canon-casino-ride'].episodeId] : []);
      for (const key of ['canon-casino-cash', 'canon-casino-fold', 'canon-morning-cash', 'canon-morning-ride', 'canon-morning-fold']) {
        const event = uni.events.find(e => e.id === receipt.canon.events[key].id);
        assert.equal(event?.status, 'proposed', `live ${key} should stay proposed`);
      }
      const liveBranch = (live.branches ?? []).find(b => b.pollId === receipt.interactive.pollId);
      assert(liveBranch && liveBranch.episodeId === receipt.interactive.result.branch.episodeId, 'live branch record missing');
      const ov = station.programming.overrides.find(o => o.episodeId === receipt.followUp.episodeId);
      assert(ov && ov.start === receipt.followUp.override.start && ov.minutes === 3, 'live follow-up override missing');
      const atLive = compileSchedule(live, station);
      const ovHit = atLive(ov.start + 1000);
      assert(ovHit && ovHit.episode.id === receipt.followUp.episodeId && ovHit.start === ov.start, 'live follow-up override not playable');
      const audit = (await expectOk(api('GET', '/api/audience/status?stationId=ckmc-9'), 'GET audience status')).data;
      let liveOverlay = null;
      const now = Date.now();
      if (now >= receipt.interactive.result.branch.start && now < receipt.interactive.result.branch.end) {
        const hit = atLive(now);
        liveOverlay = hit?.branch ? {episodeId: hit.episode.id, optionId: hit.branch.optionId, startedAt: hit.branch} : null;
        assert(liveOverlay && liveOverlay.episodeId === receipt.interactive.result.branch.episodeId, 'branch overlay should be active during its window');
      }
      report.live.receipt = {pollId: receipt.interactive.pollId, winner: receipt.interactive.result.winner, effective: receipt.interactive.result.effective,
        branchEpisodeId: receipt.interactive.result.branch.episodeId, branchPersisted: true, liveOverlay,
        canonPublished: livePublished.map(e => ({id: e.id, episodeId: e.episodeId, pollId: e.pollId})), canonProposedCount: uni.events.filter(e => e.status === 'proposed').length,
        followUpEpisodeId: receipt.followUp.episodeId, followUpOverride: ov, followUpPlayable: true, followUpSlot: receipt.followUp.localSlot,
        libraryItems: receipt.library.imported, forgeRequests: receipt.forge.length};
      assert.equal(audit.stationId, 'ckmc-9');
    }
    note: {
      console.log(JSON.stringify({compiled: report.compiled, live: report.live}, null, 2));
    }
  } else {
    console.log(JSON.stringify(report, null, 2));
  }
  if (values.report) writeJson(path.resolve(values.report), report);
  return report;
}

// ---------------------------------------------------------------------------
// --render <dir> and --verify-media <dir>
// ---------------------------------------------------------------------------
async function renderWorker(ids, dir, {fps, preset}) {
  const {renderMp4, subtitles, frame} = await import('../server/render.mjs');
  const {prepareRenderCast} = await import('../server/rig-assets.mjs');
  const {compiled} = await compileChecked({rigs: true});
  const station = {...compiled.station, start: Date.now()};
  fs.mkdirSync(dir, {recursive: true});
  for (const id of ids) {
    const ep = compiled.byId.get(id);
    assert(ep, `Unknown episode ${id}`);
    let ready = false, lastError = null;
    for (let attempt = 1; attempt <= 5 && !ready; attempt++) {
      try { await prepareRenderCast(ep); ready = true; }
      catch (error) { lastError = error; await sleep(1000 * attempt); }
    }
    assert(ready, `Render preflight failed for ${id}: ${lastError?.message}`);
    const base = path.join(dir, id);
    const duration = round3(ep.lines.reduce((sum, line) => sum + line.duration, 0));
    fs.writeFileSync(base + '.srt', subtitles(ep));
    let manifest = null, renderError = null;
    for (let attempt = 1; attempt <= 3 && !manifest; attempt++) {
      try {
        await renderMp4(ep, station, base + '.mp4', undefined, {preset, fps}, undefined, m => {
          manifest = {...m, episodeId: ep.id, title: ep.title, durationSeconds: duration,
            lines: ep.lines.length, spokenLines: ep.lines.filter(l => !l.silent).length, silent: true};
          writeJson(base + '.manifest.json', manifest);
        });
      } catch (error) {
        renderError = error;
        console.error(`render attempt ${attempt} failed for ${id}: ${error.message}`);
        await sleep(1500 * attempt);
      }
    }
    assert(manifest, `Render failed for ${id}: ${renderError?.message}`);
    let frameFile = null;
    try {
      const png = await frame(ep, station, Math.min(duration - 0.1, duration * 0.42), {preset: '720p', fps});
      fs.writeFileSync(base + '-frame.png', png);
      frameFile = path.basename(base + '-frame.png');
    } catch (error) { console.error(`frame failed for ${id}: ${error.message}`); }
    console.log(JSON.stringify({id, frames: manifest.frames, durationSeconds: duration, size: manifest.size, frame: frameFile}));
  }
}

async function runRender(dirArg, {worker}) {
  const dir = path.resolve(dirArg);
  const fps = Number(values.fps), preset = values.preset;
  const ids = values.ids ? values.ids.split(',').map(s => s.trim()).filter(Boolean) : RENDER_DEFAULT_IDS;
  if (worker) return renderWorker(ids, dir, {fps, preset});
  fs.mkdirSync(dir, {recursive: true});
  const concurrency = Math.max(1, Math.min(Number(values.jobs) || 6, ids.length));
  const queue = [...ids], active = new Map(), done = [], failed = [];
  const env = {...process.env};
  const launch = id => new Promise(resolve => {
    const child = spawn(process.execPath, [SCRIPT, '--render', dir, '--ids', id, '--worker', '--fps', String(fps), '--preset', preset], {env, stdio: ['ignore', 'pipe', 'pipe']});
    let out = '', err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err += chunk; });
    child.on('close', code => {
      if (code === 0) { console.log(`rendered ${id}: ${out.trim().split('\n').at(-1)}`); resolve({id, ok: true}); }
      else { console.error(`render failed ${id} (exit ${code}): ${err.trim().split('\n').slice(-4).join(' | ')}`); resolve({id, ok: false, error: err.trim().slice(-500)}); }
    });
  });
  await new Promise(resolveAll => {
    const pump = () => {
      if (!queue.length && !active.size) return resolveAll();
      while (queue.length && active.size < concurrency) {
        const id = queue.shift();
        const p = launch(id).then(result => { active.delete(id); (result.ok ? done : failed).push(result); pump(); });
        active.set(id, p);
      }
    };
    pump();
  });
  // Aggregate every rendered manifest in the directory so incremental retries keep one complete summary.
  const episodes = fs.readdirSync(dir).filter(name => name.endsWith('.manifest.json')).sort()
    .map(name => readJson(path.join(dir, name))).sort((a, b) => a.episodeId.localeCompare(b.episodeId));
  const summary = {generatedAt: new Date().toISOString(), dir, fps, preset, requested: ids, renderedThisRun: done.map(d => d.id), failed,
    rendered: episodes.map(e => e.episodeId), episodes};
  writeJson(path.join(dir, 'render-summary.json'), summary);
  if (failed.length) throw new Error(`Render failures: ${failed.map(f => f.id).join(', ')}`);
  console.log(JSON.stringify({dir, renderedThisRun: done.length, renderedTotal: episodes.length, totalFrames: episodes.reduce((s, e) => s + e.frames, 0), fps, preset}, null, 2));
}

async function runVerifyMedia(dirArg) {
  const dir = path.resolve(dirArg);
  const manifests = fs.readdirSync(dir).filter(name => name.endsWith('.manifest.json')).sort();
  assert(manifests.length, `no .manifest.json files in ${dir}`);
  const report = {verifiedAt: new Date().toISOString(), dir, files: [], totals: {}};
  for (const name of manifests) {
    const manifest = readJson(path.join(dir, name));
    const id = manifest.episodeId;
    const mp4 = path.join(dir, `${id}.mp4`), srt = path.join(dir, `${id}.srt`);
    assert.ok(fs.existsSync(mp4), `missing ${mp4}`);
    assert.ok(fs.existsSync(srt), `missing ${srt}`);
    assert.equal(fs.statSync(mp4).size, manifest.size, `${id} size`);
    assert.equal(await sha256(mp4), manifest.sha256, `${id} sha256`);
    assert.equal(manifest.width, 1280); assert.equal(manifest.height, 720);
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,nb_frames,avg_frame_rate:format=duration,size', '-of', 'json', mp4], {encoding: 'utf8', maxBuffer: 8 * 1024 * 1024});
    assert.equal(probe.status, 0, probe.stderr);
    const info = JSON.parse(probe.stdout);
    const video = info.streams.find(s => s.codec_type === 'video');
    const audio = info.streams.find(s => s.codec_type === 'audio');
    assert.ok(video && video.codec_name === 'h264', `${id} h264`);
    assert.equal(video.width, 1280); assert.equal(video.height, 720);
    assert.equal(Number(video.nb_frames), manifest.frames, `${id} frame count`);
    assert.equal(video.avg_frame_rate, `${manifest.fps}/1`, `${id} fps`);
    assert.equal(audio, undefined, `${id} must be silent (voice disabled)`);
    const plannedFrames = Math.ceil(manifest.durationSeconds * manifest.fps - 1e-9);
    assert.equal(manifest.frames, plannedFrames, `${id} planned frames`);
    const probeDuration = Number(info.format.duration);
    assert.ok(Math.abs(probeDuration - manifest.frames / manifest.fps) < 0.15, `${id} duration ${probeDuration} vs ${manifest.frames / manifest.fps}`);
    assert.ok(Math.abs(manifest.durationSeconds / 60 - Math.round(manifest.durationSeconds / 60)) < 1e-6, `${id} duration not whole minutes`);
    // Decode three frames (15%, 50%, 85%) and confirm non-blank luma variance.
    const frames = [];
    for (const fraction of [0.15, 0.5, 0.85]) {
      const at = Math.max(0, Math.min(manifest.durationSeconds - 0.1, manifest.durationSeconds * fraction));
      const frame = spawnSync('ffmpeg', ['-v', 'error', '-ss', String(at), '-i', mp4, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], {encoding: 'buffer', maxBuffer: 32 * 1024 * 1024});
      assert.equal(frame.status, 0, String(frame.stderr));
      assert.equal(frame.stdout.length, 1280 * 720 * 3, `${id} decoded frame bytes at ${at}`);
      let sum = 0, sum2 = 0, n = 0;
      for (let i = 0; i < frame.stdout.length; i += 97 * 3) { const v = 0.299 * frame.stdout[i] + 0.587 * frame.stdout[i + 1] + 0.114 * frame.stdout[i + 2]; sum += v; sum2 += v * v; n++; }
      const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
      assert.ok(std > 8, `${id} frame at ${at}s looks blank (luma std ${std.toFixed(2)})`);
      frames.push({fraction, atSeconds: Number(at.toFixed(2)), lumaMean: Number(mean.toFixed(1)), lumaStd: Number(std.toFixed(1))});
    }
    const srtText = fs.readFileSync(srt, 'utf8');
    const spoken = manifest.spokenLines;
    const cues = (srtText.match(/-->/g) ?? []).length;
    if (spoken > 0) { assert.ok(srtText.trim().length > 0, `${id} empty SRT`); assert.equal(cues, spoken, `${id} SRT cue count ${cues} != spoken lines ${spoken}`); }
    const stamps = [...srtText.matchAll(/(\d\d):(\d\d):(\d\d),(\d\d\d) --> (\d\d):(\d\d):(\d\d),(\d\d\d)/g)];
    const lastEnd = stamps.length ? Number(stamps.at(-1)[5]) * 3600 + Number(stamps.at(-1)[6]) * 60 + Number(stamps.at(-1)[7]) + Number(stamps.at(-1)[8]) / 1000 : 0;
    assert.ok(lastEnd <= manifest.durationSeconds + 0.05, `${id} caption ends after episode (${lastEnd} > ${manifest.durationSeconds})`);
    const entry = {episodeId: id, title: manifest.title, durationSeconds: manifest.durationSeconds, frames: manifest.frames, fps: manifest.fps,
      width: manifest.width, height: manifest.height, sizeBytes: manifest.size, sha256: manifest.sha256, probeDurationSeconds: Number(probeDuration.toFixed(3)),
      videoCodec: video.codec_name, audioStreams: 0, decodedFrames: frames, minLumaStd: Math.min(...frames.map(f => f.lumaStd)),
      captionBytes: Buffer.byteLength(srtText), captionCues: cues, spokenLines: spoken, totalLines: manifest.lines, srtLastEndSeconds: Number(lastEnd.toFixed(2))};
    report.files.push(entry);
    console.log(`verified ${id}: ${manifest.frames} frames ${manifest.width}x${manifest.height}@${manifest.fps} ${(manifest.size / 1048576).toFixed(1)}MB dur=${manifest.durationSeconds}s minLumaStd=${entry.minLumaStd} cues=${cues}`);
  }
  report.totals = {files: report.files.length, totalFrames: report.files.reduce((s, f) => s + f.frames, 0),
    totalDurationSeconds: report.files.reduce((s, f) => s + f.durationSeconds, 0),
    totalBytes: report.files.reduce((s, f) => s + f.sizeBytes, 0), minLumaStd: Math.min(...report.files.map(f => f.minLumaStd)),
    captionCues: report.files.reduce((s, f) => s + f.captionCues, 0)};
  writeJson(path.join(dir, 'media-verify.json'), report);
  console.log(JSON.stringify({dir, totals: report.totals}, null, 2));
  return report;
}

// ---------------------------------------------------------------------------
async function main() {
  if (values.help) {
    console.log('Usage: node scripts/moose-crossing.mjs --check | --compile --out <dir> | --install <baseUrl> [--viewer-url <url>] [--receipt <file>] | --verify [--base <url>] [--out <dir>] [--receipt <file>] | --render <dir> [--ids a,b] [--jobs 6] | --verify-media <dir>');
    return;
  }
  if (values.check) { await runCheck(); return; }
  if (values.compile) { await runCompile(); return; }
  if (values.install) { await runInstall(values.install); return; }
  if (values.verify) { await runVerify(); return; }
  if (values.render) { await runRender(values.render, {worker: Boolean(values.worker)}); return; }
  if (values['verify-media']) { await runVerifyMedia(values['verify-media']); return; }
  console.error('Nothing to do. Use --help.');
  process.exitCode = 2;
}
if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT) {
  main().catch(error => { console.error(error.stack || error.message); process.exitCode = 1; });
}
