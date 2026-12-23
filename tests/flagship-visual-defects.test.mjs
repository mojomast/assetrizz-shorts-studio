import test from 'node:test';
import assert from 'node:assert/strict';
import { propKindFor, resolvePropKind, resolveLocation, buildEpisode } from '../lib/conv-scene.mjs';
import { resolveHeroProp } from '../lib/hero-props.mjs';
import { createPropArt } from '../lib/conv-art.mjs';
import { inspectVectorArt, normalizeVectorArt } from '../lib/vector-art.mjs';
import { clampAutomatedZoom, SAFE_AUTO_ZOOM } from '../lib/camera-safety.mjs';
import { applyCinematography } from '../lib/camera-director.mjs';
import { runQA, repairCreative } from '../lib/conv-qa.mjs';
import { analyzeBrief } from '../lib/showrunner.mjs';
import { parseBriefHints, mapLocation } from '../lib/conversation-contract.mjs';
import { resolveSetId, setDesignFor } from '../lib/sets.mjs';
import { detectBackdropSet } from '../lib/conv-art.mjs';
import { applyPerformance } from '../lib/conv-performance.mjs';
import { sanitizeSpeakerChyron, sanitizeRoleLabel } from '../lib/speaker-chyron.mjs';
import { assembleEpisode } from '../server/showrunner.mjs';
import { assignDistinctLooks, spreadCastPlacements } from '../lib/cast-looks.mjs';

const HERO_PROPS = [
  'GREAT BRASS CLOCK PEDESTAL',
  'BRASS WINDING KEY',
  'POCKET WATCH',
  'LEATHER CASEBOOK',
  'FOUNDATION STONE',
  'WORN SHOEBOX',
  'BRASS SHIFT WHISTLE',
  'COPPER TOAST SPOON',
  'FLOUR-DUSTED DISH TOWEL',
  'historical map',
  'commercial dishwasher',
];

test('hero props resolve to catalog kinds or procedural SVG, never a shipping crate', () => {
  for (const name of HERO_PROPS) {
    const kind = propKindFor(name);
    assert.notEqual(kind, 'box', `${name} collapsed to box`);
    const resolved = resolvePropKind({ kind: 'box', label: name, name });
    assert.notEqual(resolved, 'box', `${name} stayed a box after resolvePropKind`);
    const hero = resolveHeroProp(name);
    assert.notEqual(hero.kind, 'box', `${name} hero resolver returned box`);
    if (kind === 'vector' || hero.kind === 'vector') {
      const art = normalizeVectorArt(createPropArt(hero.art || 'generic-hero', { label: name.slice(0, 12) }));
      assert.equal(inspectVectorArt(art).ok, true, `${name} procedural art failed inspection`);
    }
  }
  assert.equal(propKindFor('delivery box'), 'box');
});

test('automated camera zoom stays inside head-clearance bounds and framing warnings are repaired', () => {
  assert.equal(clampAutomatedZoom(3.5), SAFE_AUTO_ZOOM);
  const episode = {
    id: 'flagship-camera',
    title: 'Headroom',
    kind: 'comedy',
    cast: ['Mara', 'Jo'],
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
      scenes: [{
        id: 's1', name: 'Platform', location: 'railway', lighting: 'night',
        placements: [{ actorId: 'mara', x: 420, y: 580, scale: 0.94 }, { actorId: 'jo', x: 860, y: 580, scale: 0.94 }],
        props: [{ id: 'watch-1', kind: 'vector', art: createPropArt('pocket-watch'), x: 1040, y: 320, scale: 0.7 }],
      }],
    },
    lines: [
      { speaker: 0, actorId: 'mara', sceneId: 's1', text: 'The last train is late.', duration: 3, shot: 'auto', focus: ['mara'], zoom: 3.5 },
      { speaker: 1, actorId: 'jo', sceneId: 's1', text: 'Then we wait on the platform.', duration: 3, shot: 'auto', focus: ['jo'], zoom: 3.2 },
    ],
  };
  const directed = applyCinematography(structuredClone(episode), { format: 'mystery' }).episode;
  for (const line of directed.lines) {
    if (Number.isFinite(line.zoom)) assert.ok(line.zoom <= SAFE_AUTO_ZOOM, `zoom ${line.zoom} exceeds head-clearance`);
  }
  const qa = runQA(episode, {}, {});
  assert.ok(qa.issues.some(issue => String(issue.id).startsWith('camera.framing.')), 'expected a framing warning for 3.5x zoom');
  assert.ok(qa.issues.some(issue => String(issue.id).startsWith('props.floating.')), 'expected a floating-prop warning');
  const repaired = repairCreative({ creative: {} }, episode, qa, {});
  assert.ok(repaired.repairs.some(item => String(item.issueId).startsWith('camera.framing.')), 'framing warning was not repaired');
  assert.ok(repaired.repairs.some(item => String(item.issueId).startsWith('props.floating.')), 'floating prop was not repaired');
  const watch = repaired.episode.stage.scenes[0].props.find(prop => prop.id === 'watch-1');
  assert.ok(watch.y >= 560, `floating prop y=${watch.y} was not snapped to the floor`);
  for (const line of repaired.episode.lines) {
    if (Number.isFinite(line.zoom)) assert.ok(line.zoom <= SAFE_AUTO_ZOOM);
  }
});

test('casting accepts 3-6 distinct residents and stages them without a two-rig cap', () => {
  const brief = analyzeBrief('A town-hall debate with six distinct residents: Mara, Theo, Juno, Inez, Owen and Priya.');
  assert.ok(brief.names.length >= 6, `analyzeBrief cast ${brief.names.length}`);
  const hints = parseBriefHints('Flagship D needs 6 distinct residents at the town hall debate.');
  assert.equal(hints.castCount, 6);
  const looks = assignDistinctLooks(brief.names.map((name, i) => ({ id: `r${i + 1}`, name, role: 'resident' })));
  assert.equal(looks.length, 6);
  assert.equal(new Set(looks.map(character => `${character.rig.base}:${character.rig.scale}:${character.rig.flip}`)).size >= 3, true);
  const placements = spreadCastPlacements(looks.map(character => character.id));
  const xs = placements.map(p => p.x);
  assert.equal(new Set(xs).size, 6);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 80, 'residents overlap');
});

test('domain sets and documentary overlays resolve for railway, mining town, town hall and observatory', () => {
  assert.equal(resolveLocation({ location: '1940s railway station' }), 'railway');
  assert.equal(resolveLocation({ location: 'abandoned mining town' }), 'mining-town');
  assert.equal(resolveLocation({ setting: 'town hall debate stage' }), 'town-hall');
  assert.equal(resolveLocation({ location: 'retro sci-fi lab observatory' }), 'spacecraft');
  assert.equal(mapLocation('railway', '1940s railway station'), 'railway');
  assert.equal(mapLocation('', 'Canadian mining town documentary'), 'mining-town');
  assert.equal(resolveSetId('train_station'), 'railway');
  assert.equal(resolveSetId('railway_platform'), 'railway');
  assert.equal(resolveSetId('mining_town'), 'mining-town');
  assert.equal(resolveSetId('abandoned_town'), 'mining-town');
  assert.equal(resolveSetId('town_hall'), 'town-hall');
  assert.equal(resolveSetId('debate_stage'), 'town-hall');
  assert.equal(resolveSetId('retro_scifi_lab'), 'spacecraft');
  assert.equal(resolveSetId('observatory'), 'spacecraft');
  assert.equal(setDesignFor('train_station').id, 'railway');
  assert.equal(detectBackdropSet({ location: 'train_station' }).set, 'railway');
  assert.equal(detectBackdropSet({ location: 'observatory' }).set, 'spacecraft');
  assert.equal(analyzeBrief('A 1940s railway station mystery at 11:47.').location, 'railway');
  assert.equal(analyzeBrief('A documentary about a Canadian mining town that disappeared.').location, 'mining-town');

  const built = buildEpisode({
    id: 'cp-doc-map',
    title: 'The Town That Disappeared',
    brief: { raw: 'A documentary about a Canadian mining town.', structured: { genre: 'documentary' } },
    creative: {
      concept: { title: 'The Town That Disappeared', kind: 'documentary', genre: 'documentary' },
      characters: [{ id: 'narr', name: 'Narrator', role: 'host' }],
      screenplay: { scenes: [{ id: 's1', title: 'The empty street', location: 'mining-town', cast: ['narr'], lines: [
        { speaker: 'narr', text: 'The mine closed, and the town followed.', duration: 4 },
        { speaker: 'narr', text: 'Only the foundation stone remains.', duration: 4 },
      ] }] },
    },
  });
  const episode = built.episode ?? built;
  assert.equal(episode.stage.scenes[0].location, 'mining-town');
  assert.ok((episode.cues || []).some(cue => /ARCHIVAL MAP|FROM THE ARCHIVE/i.test(`${cue.title} ${cue.detail}`)), 'documentary map/archival overlay missing');
});

test('showrunner assembly assigns distinct rigs and relaxed listener gaze', () => {
  const assembled = assembleEpisode({
    productionId: 'sr-flagship-cast',
    policy: { episodeId: 'sr-flagship-cast' },
    briefArtifact: { title: 'Debate', format: { kind: 'talk', editorialMode: 'fiction' } },
    premise: { title: 'The Great Pothole Debate' },
    screenplay: { lines: [
      { sceneId: 'scene-1', speaker: 'Mara', text: 'The pothole is a landmark.', duration: 3 },
      { sceneId: 'scene-1', speaker: 'Theo', text: 'The pothole is a hazard.', duration: 3 },
      { sceneId: 'scene-1', speaker: 'Juno', text: 'The pothole is a metaphor.', duration: 3 },
    ] },
    breakdown: {
      cast: [
        { id: 'mara', name: 'Mara', role: 'resident' },
        { id: 'theo', name: 'Theo', role: 'resident' },
        { id: 'juno', name: 'Juno', role: 'resident' },
      ],
      scenes: [{ id: 'scene-1', title: 'Town hall', location: 'town-hall', lighting: 'day', cast: ['mara', 'theo', 'juno'] }],
    },
    assets: { needs: [] },
    staging: {
      actors: [
        { id: 'mara', name: 'Mara', role: 'Principal 1 — speaking lead; overconfident' },
        { id: 'theo', name: 'Theo', role: 'resident' },
        { id: 'juno', name: 'Juno', role: 'resident' },
      ],
      scenes: [{ id: 'scene-1', placements: [
        { actorId: 'mara', x: 280, y: 560 },
        { actorId: 'theo', x: 640, y: 548 },
        { actorId: 'juno', x: 1000, y: 560 },
      ] }],
      lines: [
        { index: 0, sceneId: 'scene-1', actorId: 'mara', shot: 'auto', performances: { theo: 'idle', juno: 'idle' } },
        { index: 1, sceneId: 'scene-1', actorId: 'theo', shot: 'auto', performances: { mara: 'idle', juno: 'idle' } },
        { index: 2, sceneId: 'scene-1', actorId: 'juno', shot: 'auto', performances: { mara: 'idle', theo: 'idle' } },
      ],
    },
    cinematography: { cues: [], coverage: [
      { line: 0, shot: 'auto', focus: ['mara'], zoom: 3.5 },
    ] },
  });
  assert.equal(assembled.episode.stage.actors.length, 3);
  assert.ok(assembled.episode.stage.actors.every(actor => actor.rig?.base), 'showrunner left rigs unassigned');
  assert.equal(assembled.episode.stage.scenes[0].location, 'town-hall');
  const first = assembled.episode.lines[0];
  assert.ok(first.direction?.theo?.gaze === 'speaker' || first.performances?.theo === 'idle');
  if (Number.isFinite(first.zoom)) assert.ok(first.zoom <= SAFE_AUTO_ZOOM);

  const performed = applyPerformance({
    id: 'perf-1', title: 'Interview', kind: 'talk', cast: ['Mara', 'Jo'],
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara', emotion: 'warm' }, { id: 'jo', name: 'Jo', emotion: 'neutral' }],
      scenes: [{ id: 's1', name: 'Interview', location: 'studio', lighting: 'day',
        placements: [{ actorId: 'mara', x: 420, y: 580 }, { actorId: 'jo', x: 860, y: 580 }], props: [] }],
    },
    lines: [{ speaker: 0, actorId: 'mara', sceneId: 's1', text: 'Tell me about the watch.', duration: 3, shot: 'auto' }],
  }, { creative: { characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }] } }, {});
  assert.equal(performed.lines[0].direction.jo.gaze, 'speaker');
  assert.notEqual(performed.lines[0].performances.mara, 'apose');
  assert.notEqual(performed.lines[0].performances.jo, 'apose');
});

test('speaker chyrons keep the character name and drop internal casting notes', () => {
  assert.equal(sanitizeRoleLabel('Principal 1 — speaking lead; overconfide'), '');
  assert.equal(sanitizeSpeakerChyron('Mara', 'Principal 1 — speaking lead; overconfide'), 'Mara');
  assert.equal(sanitizeSpeakerChyron('Ivo', 'Lead — detective of small lost things; t'), 'Ivo  /  detective of small lost');
  assert.doesNotMatch(sanitizeSpeakerChyron('Ivo', 'Lead — detective of small lost things; t'), /Principal|speaking lead|;/);
});
