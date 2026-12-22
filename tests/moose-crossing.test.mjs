import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPack, compilePack, buildLibraryPlan, buildUniversePayloads, episodeStats, round3 } from '../content/moose-crossing/tools/compiler.mjs';
import { checkCompiled } from '../scripts/moose-crossing.mjs';
import { decisionOffsetMs } from '../lib/branching.mjs';
import { normalizeProgramming } from '../lib/schedule.mjs';
import { normalizeCues } from '../lib/graphics.mjs';
import { normalizeSpec } from '../lib/asset-forge.mjs';

const ROOT = fileURLToPath(new URL('../content/moose-crossing/', import.meta.url));
const json = rel => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
const pack = loadPack(ROOT);
const compiled = compilePack(pack);
const byId = compiled.byId;
const durationOf = id => round3(byId.get(id).lines.reduce((sum, line) => sum + line.duration, 0));

test('Moose Crossing preproduction bible meets the universe requirements', () => {
  const manifest = json('manifest.json');
  const characters = readdirSync(join(ROOT, 'world/characters')).filter(name => name.endsWith('.json'))
    .map(name => JSON.parse(readFileSync(join(ROOT, 'world/characters', name), 'utf8')));
  const locations = json('world/locations.json').locations;
  const businesses = json('world/businesses.json').businesses;
  const storylines = json('world/storylines.json').storylines;
  const relationships = json('world/relationships.json').relationships;
  const seed = json('world/universe-seed.json');
  const identity = json('station/identity.json');
  const graphics = json('station/graphics.json');
  assert.equal(manifest.id, 'moose-crossing');
  assert.equal(manifest.fictional, true);
  assert.equal(characters.length, 20);
  assert.equal(locations.length, 8);
  assert.equal(businesses.length, 13);
  assert.equal(storylines.length, 9);
  assert.equal(manifest.flagshipPrograms.length, 7);
  assert.deepEqual(manifest.flagshipPrograms.map(program => program.id), ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  const commercialProgram = manifest.flagshipPrograms.find(program => program.id === 'E');
  assert.equal(commercialProgram.episodeIds.length, 3);
  const interactive = manifest.flagshipPrograms.find(program => program.id === 'G');
  assert.equal(interactive.branchEpisodeIds.length, 3);
  assert.equal(interactive.followUpEpisodeIds.length, 3);
  assert.equal(identity.callLetters, 'CKMC-TV');
  assert.equal(identity.channel, '9');
  assert.equal(identity.founded, '6 September 1982');
  assert.equal(identity.timeZone, 'America/Toronto');
  assert.equal(identity.accent, '#e8752a');
  assert.ok(identity.announcer.signOn.includes('1994') || identity.announcer.signOn.includes('six o'));
  assert.ok(Array.isArray(graphics.packages) && graphics.packages.length >= 1);
  for (const pkg of graphics.packages) normalizeCues(structuredClone(pkg.cues));
  const ids = new Set(characters.map(character => character.id));
  assert.equal(ids.size, characters.length);
  for (const character of characters) {
    assert.ok(character.name && character.role && character.bio && character.personality);
    assert.ok(Array.isArray(character.storylines));
  }
  for (const rel of relationships) {
    assert.ok(ids.has(rel.from) && ids.has(rel.to), `${rel.id}: unknown character`);
    assert.notEqual(rel.from, rel.to);
  }
  assert.ok(seed.events.length >= 8);
  for (const event of seed.events) {
    assert.ok(event.summary && event.episodeId);
    for (const witness of event.witnesses) assert.ok(ids.has(witness), `${event.key}: unknown witness ${witness}`);
  }
  assert.equal(seed.events.some(event => event.status === 'published'), false, 'baseline events must stay proposed');
});

test('Moose Crossing compiler exports the declarative pack pipeline and loadPack succeeds', () => {
  assert.equal(typeof loadPack, 'function');
  assert.equal(typeof compilePack, 'function');
  assert.equal(typeof buildLibraryPlan, 'function');
  assert.equal(typeof buildUniversePayloads, 'function');
  assert.equal(typeof episodeStats, 'function');
  assert.equal(round3(1.23456), 1.235);
  const loaded = loadPack(ROOT);
  assert.equal(loaded.manifest.id, 'moose-crossing');
  assert.equal(loaded.showFiles.length, 7);
  assert.equal(loaded.commercialFiles.length, 3);
  assert.equal(buildLibraryPlan(loaded).items.length, compiled.library.items.length);
  assert.deepEqual(checkCompiled(loaded, compiled, {rigs: false}), []);
});

test('Moose Crossing pack compiles with expected flagship, encore, commercial and interstitial counts', () => {
  assert.equal(compiled.compiled.length, 26);
  assert.equal(compiled.reruns.length, 5);
  assert.equal(compiled.episodes.length, 31);
  assert.equal(compiled.slots.length, 189);
  assert.ok(compiled.slots.length <= 200, 'weekly schedule must stay within the 200-slot engine limit');
  const stats = compiled.episodes.map(episodeStats);
  for (const ep of compiled.episodes) {
    const seconds = durationOf(ep.id);
    assert.equal(seconds / 60, Math.round(seconds / 60), `${ep.id} must be a whole number of minutes`);
    assert.ok(ep.lines.length > 0 && ep.lines.length <= 500);
    assert.equal(ep.editorial?.mode, 'fiction');
  }
  const flagship = (id, target, minLines = 20) => {
    assert.equal(durationOf(id), target, `${id} duration`);
    assert.ok(stats.find(s => s.id === id).lines > minLines, `${id} line count`);
  };
  flagship('mc-a-hard-water', 420);
  flagship('mc-b-under-the-headframe', 300);
  flagship('mc-c-news-at-six', 360);
  flagship('mc-d-crossing-line', 360);
  flagship('mc-f-midnight-signal', 300);
  flagship('mc-g-casino-night', 300);
  for (const [id, title] of [
    ['mc-e-ad-prospectors-rest', "Prospector's Rest Diner: The Accord Booth"],
    ['mc-e-ad-quills-hardware', "Quill's Hardware & Feed: If It's Not on the Shelf"],
    ['mc-e-ad-northern-pines', "Northern Pines Credit Union: Let's Look at the Numbers"]
  ]) {
    flagship(id, 60, 7);
    assert.equal(byId.get(id).title, title);
  }
  // Manifest IDs are reconciled with compiled episodes and the universe seed.
  const manifest = pack.manifest;
  for (const program of manifest.flagshipPrograms) {
    const ids = program.episodeId ? [program.episodeId] : [...program.episodeIds, ...(program.branchEpisodeIds ?? []), ...(program.followUpEpisodeIds ?? [])];
    for (const id of ids) assert.ok(byId.has(id), `manifest ${program.id} episode ${id} missing`);
  }
  const g = manifest.flagshipPrograms.find(program => program.id === 'G');
  assert.deepEqual(g.branchEpisodeIds, ['mc-g-casino-branch-cash', 'mc-g-casino-branch-ride', 'mc-g-casino-branch-fold']);
  assert.deepEqual(g.followUpEpisodeIds, ['mc-g-morning-cash', 'mc-g-morning-ride', 'mc-g-morning-fold']);
  // Encore copies are honest separately titled documents.
  for (const [encore, source] of [
    ['mc-a-hard-water-encore', 'mc-a-hard-water'], ['mc-b-under-the-headframe-encore', 'mc-b-under-the-headframe'],
    ['mc-c-news-at-six-encore', 'mc-c-news-at-six'], ['mc-d-crossing-line-encore', 'mc-d-crossing-line'],
    ['mc-f-midnight-signal-encore', 'mc-f-midnight-signal']
  ]) {
    assert.equal(byId.get(encore).title, `${byId.get(source).title} (Encore)`);
    assert.equal(durationOf(encore), durationOf(source));
    assert.notEqual(byId.get(encore).id, source);
  }
  // Interstitials/idents are 60s each.
  for (const id of ['mc-ident-signon', 'mc-ident-ckmc9', 'mc-promo-casino-night', 'mc-promo-news-six', 'mc-promo-debate',
    'mc-promo-hard-water', 'mc-promo-morning-after', 'mc-promo-midnight', 'mc-standby-technical', 'mc-signoff-ckmc9', 'mc-fallback-storm']) {
    assert.equal(durationOf(id), 60, id);
  }
  // Every episode pins at least one published resource (scene blueprint pins).
  for (const ep of compiled.episodes) {
    assert.ok(Array.isArray(ep.resources) && ep.resources.length >= 1, `${ep.id} resources`);
    for (const pin of ep.resources) assert.ok(compiled.library.byId.has(pin.id), `${ep.id} unknown pin ${pin.id}`);
  }
});

test('Casino Night interactive decision, three branches and three follow-ups align to the 62s divergence point', () => {
  const interactive = pack.interactive;
  const main = byId.get('mc-g-casino-night');
  assert.equal(main.decisions.length, 1);
  const decision = main.decisions[0];
  assert.equal(decision.id, 'house-edge');
  assert.equal(decision.openSeconds, 12);
  assert.equal(decision.default, 'cash');
  assert.equal(decisionOffsetMs(main, decision), 50000, 'decision opens at 0:50');
  assert.equal(decisionOffsetMs(main, decision) + decision.openSeconds * 1000, 62000, 'decision closes at 1:02');
  assert.deepEqual(decision.options.map(o => o.id), ['cash', 'ride', 'fold']);
  assert.deepEqual(decision.options.map(o => o.episodeId), ['mc-g-casino-branch-cash', 'mc-g-casino-branch-ride', 'mc-g-casino-branch-fold']);
  const prefix = main.lines.slice(0, decision.at.line);
  for (const option of decision.options) {
    const cfg = interactive.decision.options.find(entry => entry.id === option.id);
    assert.ok(cfg, `interactive.json option ${option.id}`);
    assert.equal(option.offset, 62, `${option.id} branch overlays from local 62s`);
    const branch = byId.get(option.episodeId);
    assert.equal(durationOf(option.episodeId), 300);
    assert.equal(round3(prefix.reduce((s, l) => s + l.duration, 0)), 50);
    assert.equal(JSON.stringify(branch.lines.slice(0, decision.at.line)), JSON.stringify(prefix), `${option.episodeId} shared prefix`);
    assert.equal(branch.decisions, undefined, 'branch episodes must not arm nested decisions');
    const follow = byId.get(cfg.followUpEpisodeId);
    assert.ok(follow, `follow-up ${cfg.followUpEpisodeId}`);
    assert.equal(durationOf(cfg.followUpEpisodeId), 180);
    assert.ok(follow.title.startsWith('The Morning After:'));
  }
  assert.equal(interactive.followUp.slot.timeZone, 'America/Toronto');
  assert.equal(interactive.followUp.slot.day, 5, 'engine day 5 = Friday');
  assert.equal(interactive.followUp.slot.localTime, '21:05');
  assert.equal(interactive.decision.opensAtSeconds, 50);
  assert.equal(interactive.decision.closesAtSeconds, 62);
  assert.deepEqual(interactive.followUp.variants, { cash: 'mc-g-morning-cash', ride: 'mc-g-morning-ride', fold: 'mc-g-morning-fold' });
  // Evidence ballot: 4 voters, 3 options; ride wins 2-1-1; winning follow-up is the ride variant.
  const tally = {};
  for (const vote of interactive.evaluation.ballot) tally[vote] = (tally[vote] ?? 0) + 1;
  assert.deepEqual(tally, { cash: 1, ride: 2, fold: 1 });
  assert.equal(interactive.evaluation.expectedWinner, 'ride');
  assert.equal(interactive.evaluation.expectedBranchEpisodeId, 'mc-g-casino-branch-ride');
  assert.equal(interactive.evaluation.expectedFollowUpEpisodeId, 'mc-g-morning-ride');
  for (const option of interactive.decision.options) {
    assert.equal(byId.get(option.episodeId).editorial.mode, 'fiction', 'branches must be broadcastable fiction');
    assert.equal(byId.get(option.followUpEpisodeId).editorial.mode, 'fiction');
  }
  // Branch actions actually diverge after the prefix (not clones).
  for (const id of ['mc-g-casino-branch-cash', 'mc-g-casino-branch-ride', 'mc-g-casino-branch-fold']) {
    const tail = byId.get(id).lines.slice(decision.at.line + 1).filter(l => !l.silent).map(l => l.text).join(' ');
    assert.ok(tail.length > 200, `${id} branch dialogue`);
  }
  assert.notEqual(
    byId.get('mc-g-casino-branch-cash').lines.at(-1).text,
    byId.get('mc-g-casino-branch-ride').lines.at(-1).text
  );
});

test('Universe seed references compiled episodes and stays proposed-only', () => {
  for (const event of pack.universeSeed.events) {
    assert.ok(byId.has(event.episodeId), `universe event ${event.key} references missing episode ${event.episodeId}`);
    assert.notEqual(event.status, 'published');
  }
  const payloads = buildUniversePayloads(pack, byId);
  assert.equal(payloads.profiles.length, 20);
  assert.equal(payloads.relationships.length, 56);
  assert.equal(payloads.events.length, 13);
  assert.equal(payloads.events.filter(e => e.phase === 'branch-proposal').length, 3);
  assert.equal(payloads.events.filter(e => e.phase === 'follow-up-proposal').length, 3);
  const keys = new Set(payloads.events.map(e => e.key));
  for (const key of ['canon-casino-cash', 'canon-casino-ride', 'canon-casino-fold', 'canon-morning-cash', 'canon-morning-ride', 'canon-morning-fold',
    'canon-hard-water-tab', 'canon-report-documented', 'canon-news-review', 'canon-debate-conditions', 'canon-midnight-tape', 'canon-ckmc-pledge', 'canon-baseline-diner-accord']) {
    assert.ok(keys.has(key), `missing canon key ${key}`);
  }
  for (const event of payloads.events) {
    assert.ok(event.witnesses.length > 0);
    for (const name of event.witnesses) assert.ok(payloads.profiles.some(p => p.name === name), `${event.key}: witness ${name} is not a profile`);
    if (event.relationship) assert.ok(event.relationship.label.length <= 128);
  }
});

test('7-day 1994 broadcast week schedule is valid, whole-minute, non-overlapping and DST-safe', () => {
  const schedule = pack.schedule;
  assert.equal(schedule.timeZone, 'America/Toronto');
  assert.equal(schedule.weekOf, '1994-02-28');
  const { slots, scheduleMeta, station } = compiled;
  const programming = station.programming;
  assert.equal(slots.length, scheduleMeta.slotCount);
  assert.ok(slots.length <= 200);
  assert.deepEqual(normalizeProgramming(structuredClone(programming)), programming);
  assert.equal(station.programming.timeZone, 'America/Toronto');
  // Every slot references a compiled episode with matching whole-minute length; no overlaps per day; day 0 = Sunday .. 6 = Saturday.
  const perDay = new Map();
  for (const slot of slots) {
    const ep = byId.get(slot.episodeId);
    assert.ok(ep, `slot episode ${slot.episodeId}`);
    assert.equal(slot.minutes, Math.round(durationOf(slot.episodeId) / 60));
    assert.ok(Number.isInteger(slot.minutes) && slot.minutes >= 1 && slot.minutes <= 1440);
    const minutes = Number(slot.start.slice(0, 2)) * 60 + Number(slot.start.slice(3));
    assert.ok(slot.day >= 0 && slot.day <= 6);
    if (!perDay.has(slot.day)) perDay.set(slot.day, []);
    perDay.get(slot.day).push({ start: minutes, end: minutes + slot.minutes, episodeId: slot.episodeId });
  }
  for (const [day, rows] of perDay) {
    rows.sort((a, b) => a.start - b.start);
    for (let i = 0; i < rows.length; i++) {
      assert.ok(rows[i].end <= 1440, `day ${day} ${rows[i].episodeId} runs past midnight`);
      if (i) assert.ok(rows[i - 1].end <= rows[i].start, `day ${day} overlap ${rows[i - 1].episodeId} / ${rows[i].episodeId}`);
    }
  }
  assert.equal(perDay.size, 7, 'all seven days must be scheduled');
  // Kinds and per-day anchors (engine day index: Sunday=0, Monday=1, ..., Friday=5, Saturday=6).
  assert.deepEqual(scheduleMeta.byKind, { fallback: 14, ident: 37, encore: 42, ad: 55, promo: 30, premiere: 6, program: 5 });
  for (let day = 0; day < 7; day++) {
    const rows = scheduleMeta.rows.filter(r => r.day === day);
    assert.ok(rows.some(r => r.episodeId === 'mc-ident-signon' && r.start === '06:00'), `day ${day} sign-on`);
    assert.ok(rows.some(r => r.episodeId === 'mc-signoff-ckmc9' && r.start === '00:05'), `day ${day} sign-off`);
    assert.ok(rows.some(r => r.episodeId === 'mc-standby-technical' && r.start === '00:06'), `day ${day} standby`);
  }
  const row = (day, episodeId) => scheduleMeta.rows.find(r => r.day === day && r.episodeId === episodeId);
  assert.equal(row(1, 'mc-a-hard-water').kind, 'premiere'); // Monday
  assert.equal(row(2, 'mc-b-under-the-headframe').kind, 'premiere'); // Tuesday
  assert.equal(row(3, 'mc-d-crossing-line').kind, 'premiere'); // Wednesday
  assert.equal(row(5, 'mc-g-casino-night').kind, 'premiere'); // Friday
  assert.equal(row(5, 'mc-g-casino-night').start, '20:00');
  assert.equal(slots.find(s => s.day === 5 && s.episodeId === 'mc-g-casino-night').locked, true);
  assert.equal(row(5, 'mc-f-midnight-signal').kind, 'premiere');
  // Encores only ever point at "(Encore)" copies; premieres never point at copies.
  for (const r of scheduleMeta.rows) {
    if (r.kind === 'encore') assert.match(byId.get(r.episodeId).title, /\(Encore\)$/);
    if (r.kind === 'premiere') assert.doesNotMatch(byId.get(r.episodeId).title, /\(Encore\)$/);
  }
  // Friday 21:00-21:10 is reserved for the winner-aware follow-up override; no follow-up is in the weekly template.
  for (const r of scheduleMeta.rows.filter(r => r.day === 5)) {
    const start = Number(r.start.slice(0, 2)) * 60 + Number(r.start.slice(3));
    assert.ok(start + r.minutes <= 21 * 60 || start >= 21 * 60 + 10, `Friday ${r.start} ${r.episodeId} intrudes on 21:05 follow-up window`);
  }
  for (const follow of ['mc-g-morning-cash', 'mc-g-morning-ride', 'mc-g-morning-fold', 'mc-g-casino-branch-cash', 'mc-g-casino-branch-ride', 'mc-g-casino-branch-fold']) {
    assert.equal(slots.some(s => s.episodeId === follow), false, `${follow} must not be in the weekly template`);
  }
  // Default fallback loop is the playlist and excludes interactive episodes.
  const playlist = schedule.playlist;
  assert.ok(playlist.length >= 5 && playlist.length <= 500);
  for (const id of playlist) {
    assert.ok(byId.has(id), `playlist ${id}`);
    assert.equal(id.startsWith('mc-g-'), false, `playlist must exclude interactive episode ${id}`);
  }
  assert.deepEqual(pack.fallback.defaultLoop.episodeIds, playlist);
  // Weekly airings of the interactive episode: Friday premiere (day 5) and Saturday repeat (day 6).
  const interactiveAirings = slots.filter(s => s.episodeId === 'mc-g-casino-night');
  assert.deepEqual(interactiveAirings.map(s => [s.day, s.start]), [[5, '20:00'], [6, '21:08']]);
  // DST-safe: the schedule carries an IANA zone and no offsets; programming normalizes with that zone.
  assert.equal(programming.timeZone, 'America/Toronto');
  assert.equal(slots.every(s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s.start)), true);
});

test('CKMC 9 station identity, library resources and forge requests are production-ready', () => {
  const identity = pack.identity;
  const station = compiled.station;
  assert.equal(station.id, 'ckmc-9');
  assert.equal(station.number, '9');
  assert.equal(station.name, 'CKMC 9 Moose Crossing');
  assert.equal(station.logo, 'CKMC 9');
  assert.equal(station.accent, '#e8752a');
  assert.equal(station.enabled, true);
  assert.equal(station.programming.timeZone, 'America/Toronto');
  assert.equal(station.programming.slots.length, compiled.slots.length);
  assert.deepEqual(station.playlist, pack.schedule.playlist);
  assert.equal(identity.callLetters, 'CKMC-TV');
  // Library plan: 20 scene blueprints + 9 graphics packages + 8 explicit resources = 37.
  const types = {};
  for (const item of compiled.library.items) {
    types[item.type] = (types[item.type] ?? 0) + 1;
    assert.ok(item.id && item.version === '1.0.0' && item.name && item.data);
    assert.ok(Array.isArray(item.dependencies));
    assert.equal(item.provenance?.pack, 'moose-crossing');
  }
  assert.equal(compiled.library.items.length, 37);
  assert.deepEqual(types, { scene: 20, graphics: 11, camera: 2, motion: 2, other: 2 });
  // Forge requests normalize through the real Asset Forge spec normalizer with manual review policy.
  assert.equal(pack.forge.requests.length, 6);
  const forgeIds = new Set();
  for (const request of pack.forge.requests) {
    assert.ok(!forgeIds.has(request.id));
    forgeIds.add(request.id);
    assert.equal(request.reviewPolicy, 'review');
    const spec = normalizeSpec(request.spec, { type: request.type, brief: request.description });
    assert.equal(spec.type, request.type);
  }
});
