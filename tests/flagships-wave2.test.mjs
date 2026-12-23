import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  flagships, flagshipsWave2, flagshipStation, applyFlagshipWave2, WAVE2_PROFILE, WAVE2_PROFILES,
  FLAGSHIP_ORDER, FLAGSHIP_IDS, interactive, resolveInteractive
} from '../lib/flagships.mjs';
import {WAVE2_ACTOR_EMOTIONS} from '../lib/flagships-wave2.mjs';
import {episode} from '../lib/network.mjs';
import {auditGraphics} from '../lib/art-direction.mjs';

import {ensureRealRigsRoot} from './helpers/real-rigs.mjs';
const root = await ensureRealRigsRoot({images: true});
const hasRealRigs = !!root && existsSync(join(root, 'selection.json'));
const ids = hasRealRigs ? JSON.parse(readFileSync(join(root, 'selection.json'), 'utf8')) : ['base-1', 'base-2', 'base-3', 'base-4', 'base-5', 'base-6'];
const legacy = flagships(ids);
const wave2 = flagshipsWave2(ids);
const byId = (list, id) => list.find(ep => ep.id === id);
const durationOf = ep => ep.lines.reduce((sum, line) => sum + line.duration, 0);
const timeline = ep => {
  let t = 0;
  return ep.lines.map(line => {
    const start = t;
    t += line.duration;
    return {line, start, end: t};
  });
};
const windowLines = (ep, from, to) => timeline(ep).filter(x => x.start >= from - 1e-6 && x.end <= to + 1e-6).map(x => x.line);

test('wave2 profile is opt-in: legacy defaults stay untouched and unknown profiles are rejected', () => {
  assert.deepEqual(flagships(ids), legacy);
  assert.deepEqual(flagships(ids, {profile: 'legacy'}), legacy);
  assert.ok(legacy.every(ep => ep.artDirection === undefined));
  assert.ok(legacy.every(ep => ep.stage.actors.every(actor => actor.emotion === undefined)));
  assert.deepEqual(wave2.map(ep => ep.id), [...FLAGSHIP_ORDER]);
  assert.deepEqual(flagships(ids, {profile: WAVE2_PROFILE}), wave2);
  assert.throws(() => flagships(ids, {profile: 'wave3'}), /Unknown flagship profile/);
  assert.throws(() => applyFlagshipWave2({...legacy[0], id: 'not-a-flagship'}), /No Wave 2 flagship profile/);
  // Legacy documents remain fixed points after the Wave 2 profile has been compiled.
  for (const ep of legacy) assert.deepEqual(episode(JSON.parse(JSON.stringify(ep))), ep, `${ep.id} legacy fixed point`);
});

test('wave2 keeps IDs, durations, dialogue, cast, wardrobe and pins while adding look and direction', () => {
  for (const [index, ep] of wave2.entries()) {
    const base = legacy[index];
    assert.equal(ep.id, base.id);
    assert.equal(ep.title, base.title);
    assert.equal(ep.kind, base.kind);
    assert.deepEqual(ep.cast, base.cast);
    assert.deepEqual(ep.rigs, base.rigs);
    assert.equal(durationOf(ep), durationOf(base), `${ep.id} duration`);
    assert.deepEqual(ep.lines.map(l => [l.text, l.duration, l.speaker, l.actorId, l.silent ?? false, l.sceneId, l.performances ?? null]),
      base.lines.map(l => [l.text, l.duration, l.speaker, l.actorId, l.silent ?? false, l.sceneId, l.performances ?? null]), `${ep.id} dialogue`);
    assert.deepEqual(ep.resources, base.resources, `${ep.id} pins`);
    assert.deepEqual(ep.cues, base.cues, `${ep.id} cues`);
    const profile = WAVE2_PROFILES[ep.id];
    assert.ok(profile, `${ep.id} profile`);
    assert.equal(ep.artDirection, profile.artDirection);
    assert.deepEqual(episode(JSON.parse(JSON.stringify(ep))), ep, `${ep.id} wave2 fixed point`);
    for (const actor of ep.stage.actors) assert.equal(actor.emotion, WAVE2_ACTOR_EMOTIONS[actor.id], `${ep.id}/${actor.id} emotion`);
  }
  // Legacy defaults are not mutated by compiling the Wave 2 documents.
  assert.deepEqual(flagships(ids), legacy);
});

test('wave2 direction cues add gaze, listening and emotion while preserving choreography contacts', () => {
  const a = byId(wave2, FLAGSHIP_IDS.sitcom);
  const legacyA = byId(legacy, FLAGSHIP_IDS.sitcom);
  // Wide direct-address opener: the speaker plays to the audience with the authored gesture's emotion.
  assert.deepEqual(a.lines[0].direction, {marnie: {emotion: 'triumphant', gaze: 'audience'}});
  // Listener clips map onto listening styles and emotions.
  assert.deepEqual(a.lines[14].direction.theo, {listening: 'skeptical', emotion: 'suspicious'});
  assert.deepEqual(a.lines[17].direction.priya, {listening: 'nod', emotion: 'warm'});
  // Offline choreography contact anchors (pass-cup) survive unchanged.
  const passBase = legacyA.lines.find(line => line.text.startsWith('Nana, your chowder'));
  const passWave = a.lines.find(line => line.text.startsWith('Nana, your chowder'));
  assert.ok(passBase?.direction?.milo?.handTarget && passWave?.direction?.milo?.handTarget);
  for (const actorId of Object.keys(passBase.direction)) {
    for (const [key, value] of Object.entries(passBase.direction[actorId])) {
      assert.deepEqual(passWave.direction[actorId][key], value, `pass-cup cue ${actorId}.${key}`);
    }
  }
  // Every production carries direction on a substantial share of its lines.
  for (const ep of wave2) {
    const withDirection = ep.lines.filter(line => line.direction).length;
    assert.ok(withDirection >= ep.lines.length * 0.5, `${ep.id}: only ${withDirection}/${ep.lines.length} directed lines`);
  }
});

test('wave2 interactive episodes use Forge vector cake props; other productions keep pinned legacy props', () => {
  const interactiveIds = [FLAGSHIP_IDS.interactive, FLAGSHIP_IDS.interactiveOpen, FLAGSHIP_IDS.interactiveNana,
    FLAGSHIP_IDS.interactiveEndingGideon, FLAGSHIP_IDS.interactiveStingerNana];
  for (const id of interactiveIds) {
    const ep = byId(wave2, id);
    const props = ep.stage.scenes.flatMap(scene => scene.props);
    assert.ok(!props.some(prop => prop.kind === 'cake'), `${id}: legacy cake props should be replaced`);
    const cakes = props.filter(prop => prop.kind === 'vector' && prop.art?.width === 320 && prop.art?.height === 420);
    const legacyCakeScenes = byId(legacy, id).stage.scenes.filter(scene => scene.props.some(prop => prop.kind === 'cake'));
    for (const scene of legacyCakeScenes) {
      const converted = ep.stage.scenes.find(item => item.id === scene.id).props.filter(prop => prop.kind === 'vector');
      assert.equal(converted.length, scene.props.filter(prop => prop.kind === 'cake').length, `${id}/${scene.id}: vector cake per legacy cake`);
    }
    assert.ok(cakes.length >= 1, `${id}: expected vector cakes`);
    assert.ok(cakes.every(prop => prop.label === undefined && prop.color === undefined && prop.art.items.length > 20));
    for (const pin of ep.resources ?? []) {
      const baseProp = legacy.find(item => item.id === id).stage.scenes.flatMap(scene => scene.props).find(prop => prop.id === pin.id);
      if (!baseProp) continue;
      const nextProp = props.find(prop => prop.id === pin.id);
      assert.ok(nextProp, `${id}: pinned prop ${pin.id} still staged`);
      assert.equal(nextProp.kind, baseProp.kind, `${id}: pinned prop ${pin.id} kind unchanged`);
    }
  }
  for (const ep of wave2.filter(item => !interactiveIds.includes(item.id))) {
    assert.ok(!ep.stage.scenes.some(scene => scene.props.some(prop => prop.kind === 'vector')), `${ep.id}: unexpected vector prop`);
    const base = byId(legacy, ep.id);
    assert.deepEqual(ep.stage.scenes.map(scene => scene.props.map(prop => [prop.id, prop.kind, prop.label ?? null])),
      base.stage.scenes.map(scene => scene.props.map(prop => [prop.id, prop.kind, prop.label ?? null])), `${ep.id}: legacy props unchanged`);
  }
});

test('wave2 camera director coverage, authored overrides and gentle motion', () => {
  const expected = {
    'flagships-dishwasher-incident': {format: 'sitcom', minPlanned: 25, inserts: false},
    'flagships-behind-kitchen-door': {format: 'documentary', minPlanned: 30, inserts: true},
    'flagships-after-hours': {format: 'late-night', minPlanned: 8, inserts: false},
    'flagships-signal-news': {format: 'news', minPlanned: 28, inserts: true},
    'flagships-interactive': {format: 'sitcom', minPlanned: 8, inserts: false},
    'flagships-interactive-open': {format: 'sitcom', minPlanned: 8, inserts: false},
    'flagships-interactive-nana': {format: 'sitcom', minPlanned: 8, inserts: false},
    'flagships-interactive-ending-gideon': {format: 'sitcom', minPlanned: 3, inserts: false},
    'flagships-interactive-stinger-nana': {format: 'sitcom', minPlanned: 0, inserts: false}
  };
  for (const ep of wave2) {
    const spec = expected[ep.id];
    const base = byId(legacy, ep.id);
    const result = applyFlagshipWave2(base);
    assert.deepEqual(result.episode, ep, `${ep.id}: applyFlagshipWave2 is deterministic`);
    const camera = result.camera;
    assert.equal(camera.format, spec.format);
    assert.deepEqual(camera.issues, []);
    assert.equal(camera.plannedLines + camera.overriddenLines + camera.preservedLines, ep.lines.length);
    assert.equal(camera.preservedLines, 0);
    assert.ok(camera.plannedLines >= spec.minPlanned, `${ep.id}: planned ${camera.plannedLines} < ${spec.minPlanned}`);
    assert.ok(camera.overriddenLines >= 1, `${ep.id}: expected authored overrides`);
    assert.deepEqual(camera.coverage.unsupported, ['split-screen']);
    if (spec.inserts) assert.ok(camera.coverage.inserts >= 2, `${ep.id}: expected director prop inserts`);
    if (camera.plannedLines > 0) {
      assert.ok(camera.coverage.medium + camera.coverage.closeUps + camera.coverage.twoShot + camera.coverage.overTheShoulder + camera.coverage.inserts + camera.coverage.establishing + camera.coverage.masterShots > 0);
    }
    // Every planned (director) line that is a spoken single/two/OTS keeps the speaker in frame;
    // prop-focused silent beats keep their authored framing.
    let t = 0;
    for (const [index, line] of ep.lines.entries()) {
      const shared = line.sceneId === 'act2' && t >= 108 - 1e-6 && t + line.duration <= 120 + 1e-6;
      const wide = line.shot === 'wide' || !(line.focus?.length);
      const scene = ep.stage.scenes.find(item => item.id === line.sceneId);
      if (!line.silent && !wide) {
        const showsSpeaker = line.focus.includes(line.actorId) || scene.props.some(prop => line.focus.includes(prop.id));
        assert.ok(showsSpeaker, `${ep.id} line ${index}: spoken shot hides ${line.actorId}`);
      }
      if (line.duration >= 1.5 && !shared) {
        assert.ok(line.camera?.keyframes?.length >= 2, `${ep.id} line ${index}: locked line missing gentle camera move`);
        const first = line.camera.keyframes[0], last = line.camera.keyframes.at(-1);
        assert.ok(last.zoom > first.zoom + 0.005, `${ep.id} line ${index}: expected push-in`);
        assert.ok(last.zoom <= 4 && first.zoom >= 1);
      }
      t += line.duration;
    }
    // Overrides keep the authored framing values on the episode line.
    for (const [key, override] of Object.entries(camera.overrides)) {
      const line = ep.lines[Number(key)];
      assert.deepEqual(line.focus ?? [], override.focus, `${ep.id} line ${key} focus override`);
      if (override.zoom !== undefined) assert.equal(line.zoom, override.zoom, `${ep.id} line ${key} zoom override`);
      assert.equal(line.shot, override.shot, `${ep.id} line ${key} shot override`);
    }
  }
  // Concrete director wins: the documentary uses B-roll prop inserts (speaker replaced by a prop detail).
  const b = byId(wave2, FLAGSHIP_IDS.documentary);
  const bInserts = b.lines.filter(line => !line.silent && line.focus?.length === 1 && /milk|cake|clip|marguerite/.test(line.focus[0]) && line.focus[0] !== line.actorId);
  assert.ok(bInserts.length >= 2, `documentary prop inserts: ${bInserts.length}`);
  // The news bulletin gets direct inserts on evidence props too.
  const d = byId(wave2, FLAGSHIP_IDS.news);
  const dInserts = d.lines.filter(line => !line.silent && line.focus?.length === 1 && /milk/.test(line.focus[0]));
  assert.ok(dInserts.length >= 1, 'news evidence insert');
  // The chosen art-direction / camera formats match the production.
  assert.equal(WAVE2_PROFILES[FLAGSHIP_IDS.sitcom].cameraFormat, 'sitcom');
  assert.equal(WAVE2_PROFILES[FLAGSHIP_IDS.documentary].cameraFormat, 'documentary');
  assert.equal(WAVE2_PROFILES[FLAGSHIP_IDS.talk].cameraFormat, 'late-night');
  assert.equal(WAVE2_PROFILES[FLAGSHIP_IDS.news].cameraFormat, 'news');
});

test('wave2 interactive branches keep byte-identical shared windows and the manifest is unchanged', () => {
  const entry = byId(wave2, FLAGSHIP_IDS.interactive), open = byId(wave2, FLAGSHIP_IDS.interactiveOpen), nana = byId(wave2, FLAGSHIP_IDS.interactiveNana);
  const gideon = byId(wave2, FLAGSHIP_IDS.interactiveEndingGideon), nanaSlice = byId(wave2, FLAGSHIP_IDS.interactiveStingerNana);
  for (const ep of [entry, open, nana]) assert.equal(durationOf(ep), 180);
  assert.equal(durationOf(gideon), 60);
  assert.equal(durationOf(nanaSlice), 20);
  const slice = (ep, from, to) => JSON.stringify(windowLines(ep, from, to));
  const act1 = slice(entry, 0, 60);
  assert.equal(slice(open, 0, 60), act1);
  assert.equal(slice(nana, 0, 60), act1);
  for (const [name, ep] of [['open', open], ['nana', nana]]) {
    for (const [from, to] of [[108, 120], [120, 160], [160, 180]]) {
      assert.equal(slice(ep, from, to), slice(entry, from, to), `${name} shared window ${from}-${to}`);
    }
  }
  assert.equal(slice(gideon, 22, 40), slice(entry, 142, 160), 'gideon rejoin window');
  assert.equal(slice(gideon, 40, 60), slice(entry, 160, 180), 'gideon crumb stinger');
  // Legacy and wave2 interactive manifests describe the same aligned timeline.
  assert.deepEqual(interactive.examples.map(x => x.playback), flagships(ids).length ? interactive.examples.map(x => resolveInteractive(interactive, x.winners)) : []);
  const chosen = resolveInteractive(interactive, {topper: 'open', toast: 'gideon', 'last-slice': 'nana'});
  assert.deepEqual(chosen.segments.map(s => [s.episodeId, s.from, s.to]), [
    [FLAGSHIP_IDS.interactive, 0, 60], [FLAGSHIP_IDS.interactiveOpen, 60, 120],
    [FLAGSHIP_IDS.interactiveEndingGideon, 0, 40], [FLAGSHIP_IDS.interactiveStingerNana, 0, 20]
  ]);
});

test('wave2 graphics audit: look applied, contrast pairs pass and cue lanes stay inside graphics safe areas', () => {
  const station = flagshipStation(1700000000000);
  for (const ep of wave2) {
    const audit = auditGraphics(ep, station, {artDirection: ep.artDirection});
    assert.equal(audit.look, ep.artDirection);
    assert.equal(audit.look, WAVE2_PROFILES[ep.id].artDirection);
    assert.ok(!audit.theme.legacy, `${ep.id}: styled cue theme expected`);
    const pairs = audit.checks.flatMap(check => check.pairs);
    assert.ok(pairs.length > 0, `${ep.id}: no contrast pairs audited`);
    assert.ok(pairs.every(pair => pair.pass && pair.ratio >= 4.5), `${ep.id}: contrast below 4.5`);
    assert.ok(audit.checks.every(check => check.safeArea), `${ep.id}: cue lane outside graphics safe area`);
    // Legacy documents (no station look) still resolve to the legacy cue path.
    assert.equal(auditGraphics(byId(legacy, ep.id), station).look, 'default');
  }
});

test('wave2 real-rig render: styled frames for all nine episodes are non-blank and visibly change the picture', {skip: !hasRealRigs}, async t => {
  let canvas;
  try { canvas = await import('@napi-rs/canvas'); } catch { return t.skip('optional canvas unavailable'); }
  const {frame} = await import('../server/render.mjs');
  const station = flagshipStation(1700000000000);
  const decode = async png => {
    const image = await canvas.loadImage(png);
    assert.equal(image.width, 1280);
    assert.equal(image.height, 720);
    const ctx = canvas.createCanvas(320, 180).getContext('2d');
    ctx.drawImage(image, 0, 0, 320, 180);
    return ctx.getImageData(0, 0, 320, 180).data;
  };
  const cases = [
    [FLAGSHIP_IDS.sitcom, 60.5], [FLAGSHIP_IDS.documentary, 40], [FLAGSHIP_IDS.talk, 145], [FLAGSHIP_IDS.news, 47.5],
    [FLAGSHIP_IDS.interactive, 16], [FLAGSHIP_IDS.interactiveOpen, 70], [FLAGSHIP_IDS.interactiveNana, 70],
    [FLAGSHIP_IDS.interactiveEndingGideon, 10], [FLAGSHIP_IDS.interactiveStingerNana, 8]
  ];
  for (const [id, at] of cases) {
    const png = await frame(byId(wave2, id), station, at);
    assert.ok(png.length > 20000, `${id} wave2 frame PNG too small`);
    const data = await decode(png);
    let sum = 0, sum2 = 0, n = 0;
    for (let i = 0; i < data.length; i += 4 * 7) {
      const v = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      sum += v; sum2 += v * v; n++;
    }
    const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    assert.ok(std > 12, `${id} styled frame is blank (std ${std.toFixed(1)})`);
  }
  // Same moment legacy vs wave2 differs materially (look + camera + staged vector cake).
  for (const [id, at] of [[FLAGSHIP_IDS.sitcom, 60.5], [FLAGSHIP_IDS.interactive, 16]]) {
    const before = await decode(await frame(byId(legacy, id), station, at));
    const after = await decode(await frame(byId(wave2, id), station, at));
    let diff = 0, count = 0;
    for (let i = 0; i < after.length; i += 4 * 5) {
      diff += Math.abs(after[i] - before[i]) + Math.abs(after[i + 1] - before[i + 1]) + Math.abs(after[i + 2] - before[i + 2]);
      count += 3;
    }
    assert.ok(diff / count > 5, `${id} wave2 frame does not differ from legacy (mean abs diff ${(diff / count).toFixed(1)})`);
  }
});
