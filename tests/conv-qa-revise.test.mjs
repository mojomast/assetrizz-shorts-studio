import test from 'node:test';
import assert from 'node:assert/strict';
import { episode as validateEpisode } from '../lib/network.mjs';
import { runQA, repairCreative, linesHash, actorBox, boxIntersectionRatio, episodeDuration } from '../lib/conv-qa.mjs';
import {
  detectRevisionIntent, normalizeRevisionPlan, planRevisionDeterministic, applyRevisionPlan, applyToEpisode,
  mapLocation, normalizeSelection, REVISION_LIMITS,
} from '../lib/conv-revise.mjs';

// ---------------------------------------------------------------------------
// Fixtures: tiny 3-scene / 3-character sitcom, 24 seconds total.
// ---------------------------------------------------------------------------

function makeCreative() {
  return {
    brief: { raw: 'A captain and her crew meet a scheming villain on the moon.', structured: { genre: 'comedy', tone: 'light', audience: 'general', durationSeconds: 24, artDirection: 'illustrated-sitcom', constraints: [] } },
    concept: { title: 'The Moon Meeting', tone: 'light', genre: 'comedy' },
    outline: { scenes: [] },
    characters: [
      { id: 'char-hero', name: 'Captain Vega', role: 'protagonist', rig: 'rig-a', description: 'brave mission captain' },
      { id: 'char-vex', name: 'Dr. Vex', role: 'villain', rig: 'rig-b', description: 'scheming antagonist' },
      { id: 'char-milo', name: 'Milo', role: 'sidekick', rig: 'rig-c', description: 'nervous engineer' },
    ],
    visual: { artDirection: 'illustrated-sitcom', lighting: 'day', background: 'moon base' },
    screenplay: {
      scenes: [
        {
          id: 'scene-1', title: 'Launch Deck', location: 'studio', lighting: 'day', cast: ['Captain Vega', 'Milo'],
          lines: [
            { speaker: 'Captain Vega', characterId: 'char-hero', text: 'Systems are green. Ready to go.', duration: 3 },
            { speaker: 'Milo', characterId: 'char-milo', text: 'Engines are humming nicely.', duration: 2 },
            { speaker: 'Captain Vega', characterId: 'char-hero', text: 'Then we launch at dawn.', duration: 3 },
          ],
        },
        {
          id: 'scene-2', title: 'Vex Arrives', location: 'studio', lighting: 'day', cast: ['Dr. Vex', 'Captain Vega'],
          lines: [
            { speaker: 'Dr. Vex', characterId: 'char-vex', text: 'Greetings, Captain. I run this base now.', duration: 3 },
            { speaker: 'Captain Vega', characterId: 'char-hero', text: 'Not while I am standing here.', duration: 2.5 },
            { speaker: 'Dr. Vex', characterId: 'char-vex', text: 'Your little crew cannot stop me.', duration: 2.5 },
          ],
        },
        {
          id: 'scene-3', title: 'Moon Victory', location: 'park', lighting: 'dusk', cast: ['Captain Vega', 'Dr. Vex', 'Milo'],
          lines: [
            { speaker: 'Captain Vega', characterId: 'char-hero', text: 'The base is safe again.', duration: 3 },
            { speaker: 'Dr. Vex', characterId: 'char-vex', text: 'I would have gotten away with it.', duration: 2 },
            { speaker: 'Milo', characterId: 'char-milo', text: 'Let us go home and rest.', duration: 3 },
          ],
        },
      ],
    },
    sceneDirections: {
      'scene-1': { placements: [{ actorId: 'char-hero', x: 360, y: 560, scale: 1 }, { actorId: 'char-milo', x: 920, y: 560, scale: 1 }], props: [] },
      'scene-2': { placements: [{ actorId: 'char-vex', x: 400, y: 560, scale: 1 }, { actorId: 'char-hero', x: 880, y: 560, scale: 1 }], props: [{ id: 'mic-1', kind: 'mic', x: 500, y: 560, ownerId: 'char-vex' }] },
      'scene-3': { placements: [{ actorId: 'char-hero', x: 300, y: 560, scale: 1 }, { actorId: 'char-vex', x: 640, y: 560, scale: 1 }, { actorId: 'char-milo', x: 980, y: 560, scale: 1 }], props: [] },
    },
    resources: {},
    graphics: { cues: [] },
    sound: {
      cues: [
        { recipe: 'music_warm_pad', at: 0, duration: 24, loop: true, label: 'Warm pad', bus: 'music', gain: -8 },
        { recipe: 'amb_studio_room', at: 0, duration: 24, loop: true, label: 'Room tone', bus: 'ambience', gain: -6 },
        { recipe: 'impact_thud', at: 8, label: 'Vex entrance', bus: 'sfx', gain: -2 },
      ],
    },
    qa: {},
    revisionPlan: null,
  };
}

function makeProject(overrides = {}) {
  return { version: 1, id: 'cp-test', title: 'The Moon Meeting', mode: 'collaborative', creative: makeCreative(), protected: { characters: [], scenes: [], episodeTracks: [] }, ...overrides };
}

function makeEpisode(overrides = {}) {
  return validateEpisode({
    id: 'ep-moon-meeting',
    title: 'The Moon Meeting',
    kind: 'talk',
    artDirection: 'illustrated-sitcom',
    stage: {
      version: 1,
      actors: [
        { id: 'char-hero', name: 'Captain Vega', characterId: 'char-hero', role: 'protagonist' },
        { id: 'char-vex', name: 'Dr. Vex', characterId: 'char-vex', role: 'villain' },
        { id: 'char-milo', name: 'Milo', characterId: 'char-milo', role: 'sidekick' },
      ],
      scenes: [
        { id: 'scene-1', name: 'Launch Deck', location: 'studio', lighting: 'day', placements: [{ actorId: 'char-hero', x: 360, y: 560, scale: 1 }, { actorId: 'char-milo', x: 920, y: 560, scale: 1 }], props: [] },
        { id: 'scene-2', name: 'Vex Arrives', location: 'studio', lighting: 'day', placements: [{ actorId: 'char-vex', x: 400, y: 560, scale: 1 }, { actorId: 'char-hero', x: 880, y: 560, scale: 1 }], props: [{ id: 'mic-1', kind: 'mic', x: 500, y: 560, ownerId: 'char-vex' }] },
        { id: 'scene-3', name: 'Moon Victory', location: 'park', lighting: 'dusk', placements: [{ actorId: 'char-hero', x: 300, y: 560, scale: 1 }, { actorId: 'char-vex', x: 640, y: 560, scale: 1 }, { actorId: 'char-milo', x: 980, y: 560, scale: 1 }], props: [] },
      ],
    },
    lines: [
      { actorId: 'char-hero', sceneId: 'scene-1', text: 'Systems are green. Ready to go.', duration: 3, shot: 'auto' },
      { actorId: 'char-milo', sceneId: 'scene-1', text: 'Engines are humming nicely.', duration: 2, shot: 'auto' },
      { actorId: 'char-hero', sceneId: 'scene-1', text: 'Then we launch at dawn.', duration: 3, shot: 'auto' },
      { actorId: 'char-vex', sceneId: 'scene-2', text: 'Greetings, Captain. I run this base now.', duration: 3, shot: 'auto' },
      { actorId: 'char-hero', sceneId: 'scene-2', text: 'Not while I am standing here.', duration: 2.5, shot: 'auto' },
      { actorId: 'char-vex', sceneId: 'scene-2', text: 'Your little crew cannot stop me.', duration: 2.5, shot: 'auto' },
      { actorId: 'char-hero', sceneId: 'scene-3', text: 'The base is safe again.', duration: 3, shot: 'auto' },
      { actorId: 'char-vex', sceneId: 'scene-3', text: 'I would have gotten away with it.', duration: 2, shot: 'auto' },
      { actorId: 'char-milo', sceneId: 'scene-3', text: 'Let us go home and rest.', duration: 3, shot: 'auto' },
    ],
    cues: [
      { type: 'bumper', start: 0, duration: 2, title: 'The Moon Meeting', detail: 'Original local programming' },
      { type: 'credits', start: 21, duration: 3, title: 'The Moon Meeting', detail: 'Captain Vega • Dr. Vex' },
    ],
    soundCues: [
      { id: 'm1', kind: 'music', label: 'Warm pad', start: 0, duration: 24, gain: 0.5, recipe: 'music_warm_pad', bus: 'music' },
      { id: 'a1', kind: 'ambience', label: 'Room tone', start: 0, duration: 24, gain: 1, recipe: 'amb_studio_room', bus: 'ambience' },
      { id: 's1', kind: 'sfx', label: 'Vex entrance', start: 8, duration: 1, gain: 0.8, recipe: 'impact_thud', bus: 'sfx' },
    ],
    ...overrides,
  });
}

const clone = v => structuredClone(v);
const idsOf = qa => qa.issues.map(i => i.id);

// ===========================================================================
// QA
// ===========================================================================

test('QA: clean fixture passes, is deterministic, and reports stats', () => {
  const project = makeProject();
  const ep = makeEpisode();
  const a = runQA(ep, project);
  const b = runQA(ep, project);
  assert.deepEqual(a, b, 'runQA must be deterministic');
  assert.equal(a.ok, true, `expected clean QA, got ${JSON.stringify(a.issues)}`);
  assert.equal(a.issues.length, 0);
  assert.equal(a.stats.duration, 24);
  assert.equal(a.stats.lineCount, 9);
  assert.equal(a.stats.sceneCount, 3);
  assert.equal(a.stats.errors, 0);
  for (const id of ['episode.schema', 'duration.target', 'lines', 'scenes.cast', 'overlap.actors', 'camera', 'graphics', 'sound', 'artDirection', 'backdrop', 'props.floating']) {
    assert.ok(a.checks.some(c => c.id === id && c.ok === true), `missing ok check ${id}`);
  }
});

test('QA: detects overlap geometry thresholds and passing layout', () => {
  const project = makeProject();
  // 180px wide actor boxes at x=400 and x=470 overlap heavily.
  const a = actorBox({ x: 400, y: 560, scale: 1 });
  const b = actorBox({ x: 470, y: 560, scale: 1 });
  assert.ok(boxIntersectionRatio(a, b) > 0.5);
  assert.ok(boxIntersectionRatio(actorBox({ x: 400, y: 560 }), actorBox({ x: 880, y: 560 })) === 0);

  const ep = makeEpisode();
  ep.stage.scenes[1].placements.find(p => p.actorId === 'char-hero').x = 470;
  const qa = runQA(ep, project);
  const overlap = qa.issues.find(i => i.id.startsWith('overlap.actors.scene-2.'));
  assert.ok(overlap, `expected overlap issue, got ${idsOf(qa)}`);
  assert.equal(overlap.severity, 'error');
  assert.equal(qa.ok, false);

  // Mild overlap (warning): hero box 210-390, vex box 350-530 => ~22% intersection.
  const ep2 = makeEpisode();
  ep2.stage.scenes[2].placements.find(p => p.actorId === 'char-vex').x = 440;
  const qa2 = runQA(ep2, project);
  const mild = qa2.issues.find(i => i.id === 'overlap.actors.scene-3.start.char-hero|char-vex');
  assert.ok(mild, `expected mild overlap, got ${idsOf(qa2)}`);
  assert.equal(mild.severity, 'warning');
  assert.equal(qa2.ok, true, 'warnings alone must not fail QA');
});

test('QA: duration tolerance, pacing, duplicates, empty lines', () => {
  const project = makeProject();
  const ep = makeEpisode();
  // duration: 12s instead of 24 => error
  ep.lines.forEach(l => { l.duration = 12 / ep.lines.length; });
  let qa = runQA(ep, project);
  assert.ok(qa.issues.some(i => i.id === 'duration.target' && i.severity === 'error'));
  assert.equal(qa.stats.duration, 12);

  // pacing + duplicate + empty (raw clone to bypass schema so QA reports line checks too)
  const bad = clone(makeEpisode());
  bad.lines[1].text = 'word '.repeat(30).trim(); // 149 chars in 2s
  bad.lines[2].text = bad.lines[0].text; // duplicate
  const mid = runQA(bad, project);
  assert.ok(mid.issues.some(i => i.id === 'lines.pacing.1'));
  assert.ok(mid.issues.some(i => i.id === 'lines.duplicate.2' && i.severity === 'warning'));
  const empty = clone(makeEpisode());
  empty.lines[0].text = '';
  const emptyQa = runQA(empty, project);
  assert.ok(emptyQa.issues.some(i => i.id === 'lines.empty.0'));
  assert.ok(emptyQa.issues.some(i => i.id === 'episode.schema'));
});

test('QA: scene/cast, bounds, floating props, camera, graphics, sound, art direction, backdrops, frames', () => {
  const project = makeProject();

  // scene/cast + camera speaker not placed
  const cast = clone(makeEpisode());
  cast.stage.scenes[2].placements = cast.stage.scenes[2].placements.filter(p => p.actorId !== 'char-vex');
  let qa = runQA(cast, project);
  assert.ok(qa.issues.some(i => i.id === 'scenes.cast.scene-3.char-vex'));
  assert.ok(qa.issues.some(i => i.id === 'camera.speaker.7'));

  // bounds
  const bounds = clone(makeEpisode());
  bounds.stage.scenes[2].placements.find(p => p.actorId === 'char-hero').x = 1300;
  bounds.stage.scenes[2].placements.find(p => p.actorId === 'char-milo').y = 820;
  bounds.stage.scenes[1].props[0].x = 1600;
  qa = runQA(bounds, project);
  assert.ok(qa.issues.some(i => i.id === 'bounds.actors.scene-3.char-hero'));
  assert.ok(qa.issues.some(i => i.id === 'bounds.actors.scene-3.char-milo'));
  assert.ok(qa.issues.some(i => i.id === 'bounds.props.scene-2.mic-1'));

  // floating props / owner mismatch
  const props = clone(makeEpisode());
  props.stage.scenes[1].props[0].x = 1100; // far from Vex at 400
  props.stage.scenes[1].props.push({ id: 'clip-1', kind: 'clipboard', x: 900, y: 560, ownerId: 'char-milo' });
  qa = runQA(props, project);
  assert.ok(qa.issues.some(i => i.id === 'props.floating.scene-2.mic-1' && i.severity === 'warning'));
  assert.ok(qa.issues.some(i => i.id === 'props.floating.scene-2.clip-1' && i.severity === 'error'));
  assert.equal(qa.stats.propCount, 2);

  // camera framing: zoom 3 on Vex, hero speaker at 880 is out of frame
  const cam = clone(makeEpisode());
  cam.lines[4] = { ...cam.lines[4], zoom: 3, focus: ['char-vex'], shot: 'auto' };
  qa = runQA(cam, project);
  assert.ok(qa.issues.some(i => i.id === 'camera.framing.4' && i.severity === 'warning'));

  // graphics: invalid cue, missing credits, overlap, past-end cue
  const gfx = clone(makeEpisode());
  gfx.cues = [
    { type: 'bumper', start: 0, duration: 4, title: 'The Moon Meeting', detail: 'Original local programming' },
    { type: 'lower-third', start: 2, duration: 4, title: 'CAPTAIN VEGA', detail: 'Mission captain' },
    { type: 'scoreboard', start: 0, duration: 5, title: 'HOME', detail: 'AWAY', scoreA: 0, scoreB: 0 },
    { type: 'location', start: 25, duration: 3, title: 'THE MOON', detail: 'Mare Tranquillitatis' },
    { type: 'nonsense', start: 1, duration: 2, title: 'BAD', detail: 'BAD' },
  ];
  qa = runQA(gfx, project);
  assert.ok(qa.issues.some(i => i.id === 'graphics.invalid'));
  assert.ok(qa.issues.some(i => i.id === 'graphics.missingCredits'));
  assert.ok(qa.issues.some(i => i.id === 'graphics.overlap.0.1'));
  assert.ok(qa.issues.some(i => i.id === 'graphics.timing.3'));

  // sound: recipe, voice, timing, settings
  const snd = clone(makeEpisode());
  snd.soundCues.push({ id: 'v1', kind: 'voice', label: 'Speech', start: 1, duration: 2, gain: 1 });
  snd.soundCues.push({ id: 'bad1', kind: 'sfx', label: 'Bad', start: 2, duration: 1, gain: 1, recipe: 'definitely_not_a_recipe' });
  snd.soundCues.push({ id: 'late1', kind: 'sfx', label: 'Late', start: 40, duration: 1, gain: 1, recipe: 'impact_thud' });
  snd.sound = { recipe: 'nope_missing' };
  qa = runQA(snd, project);
  assert.ok(qa.issues.some(i => i.id === 'sound.voice.3' && i.severity === 'error'));
  assert.ok(qa.issues.some(i => i.id === 'sound.recipe.4' && i.severity === 'error'));
  assert.ok(qa.issues.some(i => i.id === 'sound.timing.5' && i.severity === 'warning'));
  assert.ok(qa.issues.some(i => i.id === 'sound.settings'));

  // art direction + backdrop
  const art = clone(makeEpisode());
  art.artDirection = 'neon-dreams';
  art.stage.scenes[0].backdrop = { version: 1, width: 100, height: 100, layers: [{ type: 'bogus' }] };
  qa = runQA(art, project);
  assert.ok(qa.issues.some(i => i.id === 'artDirection.invalid'));
  assert.ok(qa.issues.some(i => i.id === 'backdrop.invalid.scene-1'));
  const badProject = makeProject();
  badProject.creative.visual.artDirection = 'not-a-look';
  qa = runQA(makeEpisode(), badProject);
  assert.ok(qa.issues.some(i => i.id === 'artDirection.creative'));

  // frames: blank + frozen are optional and never throw without them
  const framesBlank = [{ lumaVariance: 0.0001, hash: 'aaaa' }, { lumaVariance: 0.0002, hash: 'aaaa' }, { lumaVariance: 0.0001, hash: 'aaaa' }];
  qa = runQA(makeEpisode(), project, { frames: framesBlank });
  assert.ok(qa.issues.some(i => i.id === 'frames.blank' && i.severity === 'error'));
  assert.ok(qa.issues.some(i => i.id === 'frames.frozen' && i.severity === 'warning'));
  const framesFrozen = [{ lumaVariance: 0.2, hash: 'aaaa' }, { lumaVariance: 0.25, hash: 'aaaa' }, { lumaVariance: 0.21, hash: 'aaaa' }];
  qa = runQA(makeEpisode(), project, { rendererFrames: framesFrozen });
  assert.ok(qa.issues.some(i => i.id === 'frames.frozen'));
  assert.ok(!qa.issues.some(i => i.id === 'frames.blank'));
  assert.equal(qa.ok, true);
});

test('QA + repair: injected bundle is repaired, bounded, and honest about what remains', () => {
  const project = makeProject();
  const ep = makeEpisode();
  // Inject: overlapping actors, out-of-bounds actor, far prop + unplaced owner, camera zoom, long line, duplicate line.
  ep.stage.scenes[1].placements.find(p => p.actorId === 'char-hero').x = 470; // overlaps Vex at 400
  ep.stage.scenes[2].placements.find(p => p.actorId === 'char-milo').x = 1360; // out of bounds
  ep.stage.scenes[1].props[0].x = 1150; // floating
  ep.stage.scenes[1].props.push({ id: 'clip-1', kind: 'clipboard', x: 900, y: 560, ownerId: 'char-milo' });
  ep.lines[0] = { ...ep.lines[0], zoom: 4, focus: ['char-milo'], shot: 'auto' }; // Miles away from the zoomed frame
  ep.lines[2].text = 'word '.repeat(28).trim() + ' now'; // ~143 chars in 3s => error pacing
  ep.lines.push({ ...ep.lines[1], actorId: 'char-milo', text: 'Engines are humming nicely.', duration: 2 }); // duplicate of line 2
  // Invalid + missing graphics
  ep.cues = [
    { type: 'bumper', start: 0, duration: 2, title: 'The Moon Meeting', detail: 'Original local programming' },
    { type: 'bogus', start: 1, duration: 2, title: 'X', detail: 'Y' },
    { type: 'scoreboard', start: 30, duration: 3, title: 'HOME', detail: 'AWAY', scoreA: 0, scoreB: 0 },
  ];
  // Invalid sound cues
  ep.soundCues.push({ id: 'v1', kind: 'voice', label: 'Speech', start: 1, duration: 2, gain: 1 });
  ep.soundCues.push({ id: 'bad1', kind: 'sfx', label: 'Bad', start: 2, duration: 1, gain: 1, recipe: 'definitely_not_a_recipe' });
  ep.sound = { recipe: 'nope_missing', enabled: true };
  ep.artDirection = 'neon-dreams';

  const qa = runQA(ep, project);
  assert.equal(qa.ok, false);
  const before = idsOf(qa);
  for (const id of ['overlap.actors.scene-2.mid.char-hero|char-vex', 'bounds.actors.scene-3.char-milo', 'props.floating.scene-2.mic-1', 'props.floating.scene-2.clip-1',
    'camera.framing.0', 'lines.pacing.2', 'lines.duplicate.9', 'graphics.missingCredits', 'graphics.invalid', 'graphics.timing.2', 'sound.voice.3', 'sound.recipe.4', 'sound.settings', 'artDirection.invalid']) {
    assert.ok(before.includes(id), `expected QA issue ${id}; got ${before.join(', ')}`);
  }

  const result = repairCreative(project, ep, qa);
  assert.ok(result.repairs.length > 0);
  assert.equal(result.schemaOk, true);
  assert.equal(result.exhausted, false);
  assert.equal(result.qa.ok, true, `expected repaired QA ok; remaining: ${JSON.stringify(result.remaining)}`);
  assert.equal(result.remaining.length, 0);
  // Returned episode is valid according to the network schema.
  const valid = validateEpisode(clone(result.episode));
  assert.equal(valid.lines.length, 9, 'duplicate line should be removed');
  assert.ok(valid.cues.some(c => c.type === 'credits'), 'credits cue should be added');
  assert.ok(valid.cues.some(c => c.type === 'bumper'));
  assert.ok(!valid.soundCues.some(c => c.kind === 'voice'));
  assert.ok(!valid.soundCues.some(c => c.recipe === 'definitely_not_a_recipe'));
  assert.equal(valid.artDirection, undefined);
  assert.ok(!Array.isArray(valid.sound?.recipe) && valid.sound?.recipe !== 'nope_missing');
  // Overlap resolved: actors no longer intersect.
  const vex = valid.stage.scenes[1].placements.find(p => p.actorId === 'char-vex');
  const hero = valid.stage.scenes[1].placements.find(p => p.actorId === 'char-hero');
  assert.ok(boxIntersectionRatio(actorBox(vex), actorBox(hero)) < 0.18);
  // Creative placements mirrored.
  const cHero = result.creative.sceneDirections['scene-2'].placements.find(p => p.actorId === 'char-hero');
  assert.equal(cHero.x, hero.x);
  // Camera line reframed around the active speaker with head-clearance zoom.
  assert.equal(valid.lines[0].shot, 'auto');
  assert.deepEqual(valid.lines[0].focus, [valid.lines[0].actorId]);
  assert.ok(valid.lines[0].zoom <= 2.2);
  // Input objects were not mutated.
  assert.equal(ep.stage.scenes[1].placements.find(p => p.actorId === 'char-hero').x, 470);
  assert.equal(project.creative.screenplay.scenes[0].lines[2].text, 'Then we launch at dawn.');
  // Repair list references the injected issue ids.
  assert.ok(result.repairs.every(r => typeof r.issueId === 'string' && typeof r.action === 'string'));
  assert.ok(result.repairs.some(r => r.issueId.startsWith('overlap.actors.scene-2.')));
});

test('repair: empty line removal, creative line sync, budget exhaustion, and unresolved frame issues', () => {
  const project = makeProject();
  const ep = makeEpisode();
  ep.lines[0].text = ''; // empty non-silent line (also breaks schema)
  ep.lines[2].text = 'This line is far too long to read in three seconds flat, really it is, believe me please.'; // pacing
  // Mirror the manual edits into the creative screenplay so repair can sync line patches.
  project.creative.screenplay.scenes[0].lines[0].text = '';
  project.creative.screenplay.scenes[0].lines[2].text = 'This line is far too long to read in three seconds flat, really it is, believe me please.';
  const qa = runQA(ep, project);
  assert.ok(idsOf(qa).includes('episode.schema'));
  assert.ok(idsOf(qa).includes('lines.empty.0'));
  const fixed = repairCreative(project, ep, qa);
  assert.equal(fixed.qa.ok, true, JSON.stringify(fixed.remaining));
  assert.equal(fixed.episode.lines.length, 8);
  assert.equal(fixed.episode.lines[1].text, 'This line is far too long to read in three seconds flat, really it is, believe me please.');
  assert.ok(fixed.episode.lines[1].duration >= 4.2, 'pacing repair should extend duration');
  // Creative screenplay line (now at index 1 after the empty line was removed) got the same duration.
  const synced = fixed.creative.screenplay.scenes[0].lines.find(l => l.text.startsWith('This line is far too long'));
  assert.ok(synced);
  assert.equal(synced.duration, fixed.episode.lines[1].duration);
  // Empty line removed from creative too.
  assert.equal(fixed.creative.screenplay.scenes[0].lines.length, 2);

  // Bounded repair budget.
  const ep2 = makeEpisode();
  ep2.stage.scenes[1].placements.find(p => p.actorId === 'char-hero').x = 470;
  ep2.stage.scenes[2].placements.find(p => p.actorId === 'char-milo').x = 1360;
  ep2.stage.scenes[1].props[0].x = 1150;
  ep2.cues = [{ type: 'bumper', start: 0, duration: 2, title: 'The Moon Meeting', detail: 'x' }];
  const qa2 = runQA(ep2, project);
  const tiny = repairCreative(project, ep2, qa2, { maxRepairs: 2 });
  assert.equal(tiny.exhausted, true);
  assert.equal(tiny.repairs.length, 2);
  assert.ok(tiny.remaining.some(i => i.id === 'repair.budget'));
  assert.ok(tiny.remaining.some(i => i.severity === 'error'), 'honest unresolved errors remain after budget exhaustion');

  // Frame issues cannot be repaired deterministically; they are reported as remaining.
  const frames = [{ lumaVariance: 0.0001, hash: 'x' }, { lumaVariance: 0.0001, hash: 'x' }, { lumaVariance: 0.0001, hash: 'x' }];
  const qa3 = runQA(makeEpisode(), project, { frames });
  const r3 = repairCreative(project, makeEpisode(), qa3, { frames });
  assert.ok(r3.remaining.some(i => i.id === 'frames.blank'));
  assert.equal(r3.repairs.length, 0);
});

// ===========================================================================
// Revision intent classification
// ===========================================================================

test('detectRevisionIntent: covers the required generic intents and chat', () => {
  const cases = [
    ['make it funnier', 'funnier'],
    ['rewrite the ending', 'rewrite_ending'],
    ['make the ending happier', 'rewrite_ending'],
    ['shorten the second scene', 'shorten_scene'],
    ['remove the character Milo', 'remove_character'],
    ['add a new character named Zara', 'add_character'],
    ['rename Dr. Vex to Dr. Malice', 'rename_character'],
    ['replace the second scene with a press conference', 'replace_scene'],
    ['make the villain more intimidating', 'character_trait'],
    ['make him look more confused', 'character_trait'],
    ['remove the background music', 'sound'],
    ['add background music', 'sound'],
    ['add some ambience', 'sound'],
    ['add a jingle', 'sound'],
    ['add an alarm', 'sound'],
    ['turn down the sfx', 'sound'],
    ['change the background to a moon base', 'visual'],
    ['move the location to a restaurant', 'visual'],
    ['make the lighting night', 'visual'],
    ['add a commercial', 'add_commercial'],
    ['add a P.S.A. about recycling', 'add_commercial'],
    ['make it for kids', 'audience'],
    ['change the genre to horror', 'genre'],
    ['redo the animation, keep the dialogue', 'animation_only'],
    ['make this section twice as fast', 'timing'],
    ['make it slower', 'timing'],
    ['preserve the original ending', 'preserve_ending'],
    ['undo the last change', 'undo'],
    ['roll back to the previous version', 'undo'],
    ['make it better', 'improve'],
    ['add a running joke about the coffee machine', 'running_joke'],
    ['preserve the second scene', 'preserve_scene'],
    ['remove the second scene', 'remove_scene'],
  ];
  for (const [text, expected] of cases) {
    const r = detectRevisionIntent(text);
    assert.equal(r.revision, true, `expected revision intent for "${text}"`);
    assert.equal(r.primary, expected, `"${text}" => ${JSON.stringify(r.intents)}`);
    assert.ok(r.intents.some(i => i.type === expected));
  }
  for (const chat of ['why did you do that?', 'what do you think of the title?', 'hello there', 'thanks, looks great']) {
    const r = detectRevisionIntent(chat);
    assert.equal(r.revision, false, `"${chat}" should not be a revision`);
    assert.equal(r.primary, null);
  }
  // Constraints combine.
  const both = detectRevisionIntent('make it funnier and preserve the original ending');
  assert.equal(both.constraints.preserveEnding, true);
  assert.ok(both.intents.some(i => i.type === 'funnier'));
  const ren = detectRevisionIntent('rename Dr. Vex to Dr. Malice');
  assert.deepEqual(ren.intents.find(i => i.type === 'rename_character'), { type: 'rename_character', from: 'Dr. Vex', to: 'Dr. Malice' });
});

// ===========================================================================
// Plan normalization
// ===========================================================================

test('normalizeRevisionPlan clamps intents longer than 40 characters', () => {
  const project = makeProject();
  const intent = 'replace the second character with a dramatic wizard barista';
  assert.ok(intent.length > 40);
  const plan = normalizeRevisionPlan({
    intent,
    summary: 'Swap the second character',
    operations: [{ op: 'character.replace', characterId: 'char-vex', character: { name: 'Dr. Vex', role: 'wizard', description: 'a dramatic wizard barista' } }],
  }, project);
  assert.equal(plan.intent, intent);
  const tooLong = `${intent} ${'and keep the cafe ending intact '.repeat(6)}`.trim();
  assert.ok(tooLong.length > REVISION_LIMITS.intent);
  const clamped = normalizeRevisionPlan({
    intent: tooLong,
    summary: 'Swap the second character',
    operations: [{ op: 'undo' }],
  }, project);
  assert.equal(clamped.intent.length <= REVISION_LIMITS.intent, true);
  assert.ok(clamped.intent.startsWith('replace the second character'));
});

test('normalizeRevisionPlan: normalizes selectors, speakers and trims text', () => {
  const project = makeProject();
  const plan = normalizeRevisionPlan({
    summary: '  Test plan  ',
    operations: [
      { op: 'scene.replace', sceneIndex: 1, description: '  press conference ', lines: [{ speaker: 'Dr. Vex', text: '  Good evening.  ', duration: 50 }] },
      { op: 'character.update', characterId: 'Dr. Vex', appearance: ' taller ', acting: 'deadpan' },
      { op: 'timing', sceneIndex: 0, factor: 0.5 },
      { op: 'sound', target: 'music', action: 'remove' },
      { op: 'sound', target: 'jingle', action: 'add' },
      { op: 'preserve', ending: true },
    ],
  }, project);
  assert.equal(plan.version, 1);
  assert.equal(plan.summary, 'Test plan');
  assert.equal(plan.operations[0].sceneId, 'scene-2');
  assert.equal(plan.operations[0].lines[0].characterId, 'char-vex');
  assert.equal(plan.operations[0].lines[0].speaker, 'Dr. Vex');
  assert.equal(plan.operations[0].lines[0].text, 'Good evening.');
  assert.equal(plan.operations[0].lines[0].duration, 30);
  assert.equal(plan.operations[1].characterId, 'char-vex');
  assert.equal(plan.operations[1].appearance, 'taller');
  assert.equal(plan.operations[2].sceneId, 'scene-1');
  assert.equal(plan.operations[4].recipe, 'commercial_jingle_sting');
  assert.deepEqual(plan.preserve, { ending: true });
});

test('normalizeRevisionPlan: rejects malformed, unbounded or unknown plans', () => {
  const project = makeProject();
  const bad = [
    null, 'plan', [], {},
    { operations: [] },
    { operations: Array.from({ length: REVISION_LIMITS.operations + 1 }, () => ({ op: 'undo' })) },
    { operations: [{ op: 'hack' }] },
    { operations: [{ op: 'scene.remove' }] },
    { operations: [{ op: 'scene.remove', sceneId: 'scene-99' }] },
    { operations: [{ op: 'scene.replace', sceneIndex: 9, description: 'x' }] },
    { operations: [{ op: 'character.update', characterId: 'char-nobody', role: 'hero' }] },
    { operations: [{ op: 'character.update', characterId: 'char-vex' }] },
    { operations: [{ op: 'character.rename', characterId: 'char-vex', name: '' }] },
    { operations: [{ op: 'character.add', character: { role: 'x' } }] },
    { operations: [{ op: 'timing', factor: 10 }] },
    { operations: [{ op: 'timing', factor: 'fast' }] },
    { operations: [{ op: 'sound', target: 'voice', action: 'add' }] },
    { operations: [{ op: 'sound', target: 'music', action: 'remove', gain: 2 }] },
    { operations: [{ op: 'sound', target: 'music', action: 'add', recipe: 'nope' }] },
    { operations: [{ op: 'scene.replace', sceneId: 'scene-1', description: 'x', lines: [{ speaker: 'Nobody', text: 'hi' }] }] },
    { operations: [{ op: 'scene.replace', sceneId: 'scene-1', description: 'x', lines: Array.from({ length: REVISION_LIMITS.lines + 1 }, () => ({ speaker: 'Captain Vega', text: 'hi' })) }] },
    { operations: [{ op: 'scene.replace', sceneId: 'scene-1', description: 'x', lines: [{ speaker: 5, text: 'hi' }] }] },
    { operations: [{ op: 'visual', lighting: 'midnight' }] },
    { operations: [{ op: 'visual' }] },
    { operations: [{ op: 'genre', genre: 'interpretive-dance' }] },
    { operations: [{ op: 'animation', mode: 'fly' }] },
    { operations: [{ op: 'preserve' }] },
    { operations: [{ op: 'scene.add', title: 'x', afterSceneId: 'scene-99' }] },
    { operations: [{ op: 'undo' }], action: 'redo' },
    { operations: [{ op: 'scene.rewrite', sceneId: 'scene-1' }] },
    { operations: [{ op: 'ending.rewrite' }] },
    { operations: [{ op: 'scene.replace', sceneId: 'scene-1', description: 'x' }], preserve: 'ending' },
    { operations: [{ op: 'sound', target: 'bass', action: 'remove' }] },
    { operations: [{ op: 'scene.move', sceneId: 'scene-1', toIndex: 9 }] },
  ];
  for (const raw of bad) {
    assert.throws(() => normalizeRevisionPlan(raw, project), /Revision plan/, `expected rejection for ${JSON.stringify(raw)?.slice(0, 120)}`);
  }
  // Sanity: an empty-but-valid plan works.
  assert.equal(normalizeRevisionPlan({ operations: [{ op: 'undo' }] }, project).operations[0].op, 'undo');
  const clampedLine = normalizeRevisionPlan({
    operations: [{ op: 'scene.replace', sceneId: 'scene-1', description: 'x', lines: [{ speaker: 'Captain Vega', text: 'a'.repeat(241) }] }],
  }, project);
  assert.equal(clampedLine.operations[0].lines[0].text.length <= REVISION_LIMITS.lineText, true);
  const clampedName = normalizeRevisionPlan({
    operations: [{ op: 'character.rename', characterId: 'char-vex', name: 'x'.repeat(60) }],
  }, project);
  assert.equal(clampedName.operations[0].name.length <= 48, true);
});

test('normalizeSelection validates ids and ranges', () => {
  const project = makeProject();
  assert.deepEqual(normalizeSelection({ kind: 'character', id: 'char-vex' }, project), { kind: 'character', characterId: 'char-vex' });
  assert.deepEqual(normalizeSelection({ sceneIndex: 2, lineRange: { start: 1, end: 2 } }, project), { sceneId: 'scene-3', lineRange: { start: 1, end: 2 } });
  assert.throws(() => normalizeSelection({ characterId: 'nobody' }, project), /does not match/);
  assert.throws(() => normalizeSelection({ lineRange: { start: 3, end: 1 } }, project), />= start/);
  assert.throws(() => normalizeSelection({ kind: 'banana' }, project), /selection.kind/);
});

// ===========================================================================
// Test D-like plan: replace scene 2 with press conference, intimidating villain, no music, keep ending
// ===========================================================================

test('Test D-like plan: deterministic plan + creative apply (needsWriting) preserves the ending', () => {
  const project = makeProject();
  const original = clone(project.creative);
  const text = 'Replace the second scene with a press conference, make the villain more intimidating, remove the background music, and preserve the original ending.';
  const planned = planRevisionDeterministic(text, project);
  assert.equal(planned.revision, true, JSON.stringify(planned));
  const plan = planned.plan;
  normalizeRevisionPlan(plan, project); // valid
  const types = plan.operations.map(o => o.op);
  assert.ok(types.includes('scene.replace'));
  assert.ok(types.includes('character.update'));
  assert.ok(types.includes('sound'));
  assert.ok(types.includes('preserve'));
  const replace = plan.operations.find(o => o.op === 'scene.replace');
  assert.equal(replace.sceneId, 'scene-2');
  assert.equal(replace.description, 'press conference');
  assert.equal(replace.location, 'studio');
  const vexOp = plan.operations.find(o => o.op === 'character.update');
  assert.equal(vexOp.characterId, 'char-vex');
  assert.match(vexOp.appearance, /intimidating/i);
  const soundOp = plan.operations.find(o => o.op === 'sound');
  assert.deepEqual({ target: soundOp.target, action: soundOp.action }, { target: 'music', action: 'remove' });
  assert.deepEqual(plan.preserve, { ending: true });
  const endingBefore = linesHash(original.screenplay.scenes[2].lines);
  const epEndingBefore = linesHash(makeEpisode().lines.filter(l => l.sceneId === 'scene-3'));

  const result = applyRevisionPlan(project, plan);
  // Project creative untouched.
  assert.deepEqual(project.creative, original);
  // Scene 2 placeholder is flagged for writing.
  assert.deepEqual(result.needsWriting, ['scene-2']);
  assert.equal(result.requiresRebuild, true);
  assert.ok(result.affectedScenes.includes('scene-2'));
  const s2 = result.creative.screenplay.scenes[1];
  assert.equal(s2.id, 'scene-2');
  assert.equal(s2.needsWriting, true);
  assert.equal(s2.description, 'press conference');
  assert.deepEqual(s2.lines, []);
  assert.equal(s2.location, 'studio');
  // Villain updated, identity preserved.
  const vex = result.creative.characters.find(c => c.id === 'char-vex');
  assert.equal(vex.name, 'Dr. Vex');
  assert.match(vex.appearance, /intimidating/i);
  assert.equal(vex.acting, 'deadpan');
  // Music gone from creative.sound, ambience/sfx intact.
  assert.ok(Array.isArray(result.creative.sound.cues));
  assert.ok(!result.creative.sound.cues.some(c => c.recipe.startsWith('music_')));
  assert.ok(result.creative.sound.cues.some(c => c.recipe === 'amb_studio_room'));
  assert.equal(result.creative.sound.music.enabled, false);
  // Ending untouched and proven by hash.
  assert.deepEqual(linesHash(result.creative.screenplay.scenes[2].lines), endingBefore);
  const endingProof = result.preserved.find(p => p.what === 'ending');
  assert.ok(endingProof && endingProof.hash === endingBefore.hash && endingProof.lines === 3);
  assert.ok(result.preserved.some(p => p.what === 'scene:scene-1'));
  assert.equal(result.creative.revisionPlan.version, 1);
});

test('Test D-like plan with supplied replacement lines applies fully and preserves ending at episode level', () => {
  const project = makeProject();
  const ep = makeEpisode();
  const endingBefore = linesHash(ep.lines.filter(l => l.sceneId === 'scene-3'));
  const planned = planRevisionDeterministic('Replace the second scene with a press conference, make the villain more intimidating, remove the background music, and preserve the original ending.', project);
  const plan = {
    ...planned.plan,
    operations: planned.plan.operations.map(op => op.op === 'scene.replace'
      ? { ...op, title: 'Press Conference', lines: [{ speaker: 'Dr. Vex', text: 'Good evening, members of the press.', duration: 3 }, { speaker: 'Captain Vega', text: 'No comment, Doctor.', duration: 2 }] }
      : op),
  };
  const creativeResult = applyRevisionPlan(project, plan);
  assert.deepEqual(creativeResult.needsWriting, []);
  const s2 = creativeResult.creative.screenplay.scenes[1];
  assert.equal(s2.title, 'Press Conference');
  assert.equal(s2.lines.length, 2);
  assert.equal(s2.lines[0].characterId, 'char-vex');
  assert.equal(s2.cast.join('|'), 'Dr. Vex|Captain Vega');
  assert.ok(!s2.needsWriting);
  assert.deepEqual(linesHash(creativeResult.creative.screenplay.scenes[2].lines), linesHash(makeCreative().screenplay.scenes[2].lines));

  const epResult = applyToEpisode(ep, plan, project);
  const ep2 = epResult.episode;
  assert.equal(epResult.requiresRebuild, false);
  assert.deepEqual(epResult.needsWriting, []);
  validateEpisode(clone(ep2));
  const scene2Lines = ep2.lines.filter(l => l.sceneId === 'scene-2');
  assert.equal(scene2Lines.length, 2);
  assert.deepEqual(scene2Lines.map(l => l.text), ['Good evening, members of the press.', 'No comment, Doctor.']);
  assert.equal(scene2Lines[0].actorId, 'char-vex');
  assert.equal(ep2.stage.scenes[1].name, 'Press Conference');
  // Music cues removed, non-music intact.
  assert.ok(!ep2.soundCues.some(c => c.kind === 'music' || c.recipe.startsWith('music_')));
  assert.ok(ep2.soundCues.some(c => c.recipe === 'amb_studio_room'));
  assert.ok(ep2.soundCues.some(c => c.recipe === 'impact_thud'));
  // Villain actor updated with performance cues; other actors untouched.
  const vexActor = ep2.stage.actors.find(a => a.id === 'char-vex');
  assert.equal(vexActor.emotion, 'deadpan');
  assert.equal(vexActor.name, 'Dr. Vex');
  assert.ok(scene2Lines[0].acting?.action === 'deadpan');
  assert.equal(ep2.stage.actors.find(a => a.id === 'char-hero').emotion, undefined);
  // Ending identical, proven by hash.
  assert.deepEqual(linesHash(ep2.lines.filter(l => l.sceneId === 'scene-3')), endingBefore);
  const endingProof = epResult.preserved.find(p => p.what === 'ending');
  assert.ok(endingProof && endingProof.hash === endingBefore.hash);
  // Inputs untouched.
  assert.equal(ep.lines.filter(l => l.sceneId === 'scene-2').length, 3);
  // Without supplied lines, the direct episode path asks for a rebuild/scene write.
  const needs = applyToEpisode(ep, planned.plan, project);
  assert.equal(needs.requiresRebuild, true);
  assert.deepEqual(needs.needsWriting, ['scene-2']);
  assert.equal(needs.episode.lines.filter(l => l.sceneId === 'scene-2').length, 3, 'old scene lines stay until rewritten');
});

// ===========================================================================
// Selection scoping
// ===========================================================================

test('selection scope: pronoun character trait targets the selected character', () => {
  const project = makeProject();
  const selection = { kind: 'character', characterId: 'char-milo' };
  const planned = planRevisionDeterministic('make him look more confused', project, { selection });
  assert.equal(planned.revision, true, JSON.stringify(planned));
  const op = planned.plan.operations[0];
  assert.equal(op.op, 'character.update');
  assert.equal(op.characterId, 'char-milo');
  assert.match(op.appearance, /confus/i);
  assert.equal(op.acting, 'think');
  assert.equal(op.emotion, 'suspicious');

  const ep = makeEpisode();
  const res = applyToEpisode(ep, planned.plan, project);
  const milo = res.episode.stage.actors.find(a => a.id === 'char-milo');
  assert.equal(milo.emotion, 'suspicious');
  const miloLines = res.episode.lines.filter(l => l.actorId === 'char-milo');
  assert.ok(miloLines.length > 0 && miloLines.every(l => l.acting?.action === 'think'));
  assert.ok(res.episode.lines.filter(l => l.actorId === 'char-hero').every(l => l.acting === undefined), 'other actors must not change');
  const cr = applyRevisionPlan(project, planned.plan);
  assert.match(cr.creative.characters.find(c => c.id === 'char-milo').appearance, /confus/i);
  assert.equal(cr.creative.characters.find(c => c.id === 'char-vex').appearance, undefined);
});

test('selection scope: "replace this with a courtroom scene" targets the selected scene', () => {
  const project = makeProject();
  const selection = { kind: 'scene', sceneId: 'scene-2' };
  const planned = planRevisionDeterministic('replace this with a courtroom scene', project, { selection });
  assert.equal(planned.revision, true, JSON.stringify(planned));
  const op = planned.plan.operations[0];
  assert.equal(op.op, 'scene.replace');
  assert.equal(op.sceneId, 'scene-2');
  assert.equal(op.description, 'courtroom');
  assert.equal(op.location, 'studio', 'courtroom maps onto the closed location vocabulary');
  assert.equal(mapLocation('courtroom'), 'studio');
  const res = applyRevisionPlan(project, planned.plan);
  assert.deepEqual(res.needsWriting, ['scene-2']);
  assert.equal(res.creative.screenplay.scenes[1].description, 'courtroom');
  assert.equal(res.creative.screenplay.scenes[1].needsWriting, true);
  // preserved ending + first scene
  assert.ok(res.preserved.some(p => p.what === 'ending'));
  assert.ok(res.preserved.some(p => p.what === 'scene:scene-1'));
});

test('selection scope: "make this section twice as fast" scales only the selected line range', () => {
  const project = makeProject();
  const selection = { kind: 'range', sceneId: 'scene-1', lineRange: { start: 0, end: 1 } };
  const planned = planRevisionDeterministic('make this section twice as fast', project, { selection });
  assert.equal(planned.revision, true, JSON.stringify(planned));
  const op = planned.plan.operations[0];
  assert.equal(op.op, 'timing');
  assert.equal(op.factor, 0.5);
  assert.equal(op.sceneId, 'scene-1');
  assert.deepEqual(op.lineRange, { start: 0, end: 1 });

  const ep = makeEpisode();
  const res = applyToEpisode(ep, planned.plan, project);
  const s1 = res.episode.lines.filter(l => l.sceneId === 'scene-1');
  assert.deepEqual(s1.map(l => l.duration), [1.5, 1, 3]);
  assert.deepEqual(res.episode.lines.filter(l => l.sceneId !== 'scene-1').map(l => l.duration), ep.lines.filter(l => l.sceneId !== 'scene-1').map(l => l.duration));
  assert.deepEqual(res.affectedScenes, ['scene-1']);
  const cr = applyRevisionPlan(project, planned.plan);
  const cs1 = cr.creative.screenplay.scenes[0].lines;
  assert.deepEqual(cs1.map(l => l.duration), [1.5, 1, 3]);
  assert.deepEqual(cr.creative.screenplay.scenes[1].lines.map(l => l.duration), [3, 2.5, 2.5]);
  assert.ok(cr.preserved.some(p => p.what === 'scene:scene-2'));
  assert.ok(cr.preserved.some(p => p.what === 'ending'));
  // Selection without sceneId is global across flattened lines.
  const global = planRevisionDeterministic('make this section twice as fast', project, { selection: { kind: 'range', lineRange: { start: 0, end: 2 } } });
  const crGlobal = applyRevisionPlan(project, global.plan);
  assert.deepEqual(crGlobal.creative.screenplay.scenes[0].lines.map(l => l.duration), [1.5, 1, 1.5]);
  assert.deepEqual(crGlobal.creative.screenplay.scenes[1].lines.map(l => l.duration), [3, 2.5, 2.5]);
});

// ===========================================================================
// Protection, animation-only, genre, timing, undo, commercial, misc
// ===========================================================================

test('protected characters and scenes are never mutated', () => {
  const project = makeProject({ protected: { characters: ['char-vex'], scenes: ['scene-2'], episodeTracks: [] } });
  const original = clone(project.creative);
  const plan = normalizeRevisionPlan({
    operations: [
      { op: 'character.update', characterId: 'char-vex', role: 'janitor', appearance: 'tiny' },
      { op: 'character.remove', characterId: 'char-vex' },
      { op: 'scene.replace', sceneId: 'scene-2', description: 'a beach', lines: [{ speaker: 'Captain Vega', text: 'Sunny day.', duration: 2 }] },
      { op: 'ending.rewrite', lines: [{ speaker: 'Milo', text: 'A new ending line.', duration: 2 }] },
    ],
  }, project);
  const res = applyRevisionPlan(project, plan);
  assert.deepEqual(res.creative.characters, original.characters, 'protected character unchanged');
  assert.deepEqual(res.creative.screenplay.scenes[1], original.screenplay.scenes[1], 'protected scene unchanged');
  assert.ok(res.warnings.some(w => /char-vex.*protected/.test(w)));
  assert.ok(res.warnings.some(w => /scene-2.*protected/.test(w)));
  assert.equal(res.needsWriting.length, 0);
  // Ending rewrite was allowed and applied.
  assert.equal(res.creative.screenplay.scenes[2].lines.at(-1).text, 'A new ending line.');
  assert.equal(res.creative.screenplay.scenes[2].lines.length, 3);
  assert.ok(!res.preserved.some(p => p.what === 'ending'), 'rewritten ending is not reported as preserved');
  // Protected spec via locks argument also works.
  const res2 = applyRevisionPlan(makeProject(), plan, { locks: { characters: ['char-vex'], scenes: ['scene-2'] } });
  assert.ok(res2.warnings.some(w => /char-vex.*protected/.test(w)));
  // Episode-level path respects protection too.
  const epRes = applyToEpisode(makeEpisode(), plan, project);
  assert.equal(epRes.episode.stage.actors.find(a => a.id === 'char-vex').role, 'villain');
  assert.equal(epRes.episode.stage.scenes[1].name, 'Vex Arrives');
});

test('ending.rewrite + preserve ending: preserve wins, no changes to the ending', () => {
  const project = makeProject();
  const ep = makeEpisode();
  const endingBefore = linesHash(ep.lines.filter(l => l.sceneId === 'scene-3'));
  const creativeEndingBefore = linesHash(project.creative.screenplay.scenes[2].lines);
  const plan = { operations: [{ op: 'ending.rewrite', instruction: 'Make the ending sad' }, { op: 'preserve', ending: true }] };
  const cr = applyRevisionPlan(project, plan);
  assert.deepEqual(cr.needsWriting, []);
  assert.equal(cr.requiresRebuild, false);
  assert.deepEqual(linesHash(cr.creative.screenplay.scenes[2].lines), creativeEndingBefore);
  assert.ok(cr.warnings.some(w => /preserves the ending/.test(w)));
  assert.ok(cr.preserved.some(p => p.what === 'ending' && p.reason === 'preserved by plan'));
  const er = applyToEpisode(ep, plan, project);
  assert.deepEqual(linesHash(er.episode.lines.filter(l => l.sceneId === 'scene-3')), endingBefore);
  assert.equal(er.requiresRebuild, false);
  // Ending rewrite without lines asks the model to write the final scene.
  const needs = applyRevisionPlan(project, { operations: [{ op: 'ending.rewrite', instruction: 'Make the ending sad' }] });
  assert.deepEqual(needs.needsWriting, ['scene-3']);
  assert.equal(needs.creative.screenplay.scenes[2].needsWriting, true);
  // "rewrite the ending and preserve the original ending" keeps the ending safe even they conflict.
  const conflict = planRevisionDeterministic('rewrite the ending but preserve the original ending', project);
  const conflictRes = applyRevisionPlan(project, conflict.plan);
  assert.deepEqual(conflictRes.needsWriting, []);
  assert.deepEqual(linesHash(conflictRes.creative.screenplay.scenes[2].lines), creativeEndingBefore);
});

test('animation-only: dialogue untouched, re-performance flagged, evidence hashed', () => {
  const project = makeProject();
  const ep = makeEpisode();
  const dialogueBefore = linesHash(ep.lines);
  const planned = planRevisionDeterministic('Just redo the animation and keep the dialogue exactly the same.', project);
  assert.equal(planned.revision, true, JSON.stringify(planned));
  assert.deepEqual(planned.plan.operations.map(o => o.op), ['animation']);
  assert.equal(planned.plan.operations[0].mode, 'redo');

  const cr = applyRevisionPlan(project, planned.plan);
  assert.equal(cr.animationOnly, true);
  assert.equal(cr.requiresRebuild, true);
  assert.deepEqual(cr.needsWriting, []);
  assert.ok(cr.affectedScenes.length === 3);
  assert.deepEqual(cr.changed.map(c => c.op), ['animation']);
  assert.deepEqual(cr.creative.screenplay, project.creative.screenplay, 'screenplay untouched');
  const dialogueBeforeCreative = linesHash(project.creative.screenplay.scenes.flatMap(s => s.lines));
  const proof = cr.preserved.find(p => p.what === 'dialogue');
  assert.ok(proof && proof.hash === dialogueBeforeCreative.hash && proof.lines === 9);
  assert.equal(cr.creative.animation.mode, 'redo');

  const er = applyToEpisode(ep, planned.plan, project);
  assert.equal(er.animationOnly, true);
  assert.equal(er.requiresRebuild, true);
  assert.deepEqual(linesHash(er.episode.lines), dialogueBefore);
  assert.ok(er.preserved.some(p => p.what === 'dialogue' && p.hash === dialogueBefore.hash));
  assert.ok(er.preserved.some(p => p.what === 'ending'));
});

test('genre change and kids audience update creative metadata only', () => {
  const project = makeProject();
  const genre = planRevisionDeterministic('change the genre to horror', project);
  assert.equal(genre.plan.operations[0].op, 'genre');
  const gr = applyRevisionPlan(project, genre.plan);
  assert.equal(gr.requiresRebuild, false);
  assert.equal(gr.creative.genre, 'horror');
  assert.equal(gr.creative.brief.structured.genre, 'horror');
  assert.ok(gr.preserved.some(p => p.what === 'ending'));

  const kids = planRevisionDeterministic('make it for kids', project);
  const kr = applyRevisionPlan(project, kids.plan);
  assert.equal(kr.creative.audience, 'kids');
  assert.equal(kr.creative.brief.structured.audience, 'kids');
  assert.ok(kr.creative.brief.structured.constraints.includes('family-friendly'));
  assert.equal(kr.requiresRebuild, false);
});

test('timing: global faster/slower scales all lines within bounds, preserves text and characters', () => {
  const project = makeProject();
  const planned = planRevisionDeterministic('make it 20% faster', project);
  const op = planned.plan.operations[0];
  assert.equal(op.op, 'timing');
  assert.ok(Math.abs(op.factor - 0.8) < 1e-9);
  const cr = applyRevisionPlan(project, planned.plan);
  assert.equal(cr.requiresRebuild, true);
  assert.equal(cr.affectedScenes.length, 3);
  const lines = cr.creative.screenplay.scenes.flatMap(s => s.lines);
  assert.deepEqual(lines.map(l => l.duration), [2.4, 1.6, 2.4, 2.4, 2, 2, 2.4, 1.6, 2.4]);
  assert.deepEqual(lines.map(l => l.text), project.creative.screenplay.scenes.flatMap(s => s.lines).map(l => l.text));
  assert.ok(cr.preserved.some(p => p.what === 'character:char-vex'));
  // Episode-level scaling matches.
  const er = applyToEpisode(makeEpisode(), planned.plan, project);
  assert.deepEqual(er.episode.lines.map(l => l.duration), [2.4, 1.6, 2.4, 2.4, 2, 2, 2.4, 1.6, 2.4]);
  assert.equal(episodeDuration(er.episode), 19.2);
  // Very fast requests clamp at 1s per line instead of going invalid.
  const fast = applyToEpisode(makeEpisode(), { operations: [{ op: 'timing', factor: 0.25 }] }, project);
  assert.ok(fast.episode.lines.every(l => l.duration === 1));
});

test('undo/rollback planning is a no-op on creative with undo flag', () => {
  const project = makeProject();
  const planned = planRevisionDeterministic('actually, undo that last change', project);
  assert.equal(planned.revision, true);
  assert.deepEqual(planned.plan.operations, [{ op: 'undo' }]);
  assert.equal(planned.plan.action, 'undo');
  const res = applyRevisionPlan(project, planned.plan);
  assert.equal(res.undo, true);
  assert.equal(res.requiresRebuild, false);
  assert.deepEqual(res.creative.screenplay, project.creative.screenplay);
  assert.deepEqual(res.creative.characters, project.creative.characters);
  assert.match(res.summary, /restore the previous version/i);
  const er = applyToEpisode(makeEpisode(), planned.plan, project);
  assert.equal(er.requiresRebuild, false);
  assert.equal(er.changed[0].op, 'undo');
});

test('commercial / P.S.A. scaffold scenes are added deterministically from the cast', () => {
  const project = makeProject();
  const planned = planRevisionDeterministic('add a P.S.A. about recycling', project);
  assert.equal(planned.revision, true, JSON.stringify(planned));
  const op = planned.plan.operations[0];
  assert.equal(op.op, 'scene.add');
  assert.equal(op.kind, 'psa');
  const res = applyRevisionPlan(project, planned.plan);
  assert.equal(res.requiresRebuild, true);
  assert.deepEqual(res.needsWriting, []);
  assert.equal(res.affectedScenes.length, 1);
  const scene = res.creative.screenplay.scenes.at(-1);
  assert.equal(scene.kind, 'psa');
  assert.match(scene.id, /^scene-\d+$/);
  assert.ok(scene.lines.length >= 2 && scene.lines.length <= 4);
  assert.ok(scene.lines.every(l => l.speaker && l.text && l.duration >= 1 && l.duration <= 30));
  assert.ok(scene.cast.length >= 1);
  assert.ok(project.creative.screenplay.scenes.every(s => !s.lines.some(l => l.scaffold)), 'input creative untouched');
  // preserved evidence still covers the original ending & scenes.
  assert.ok(res.preserved.some(p => p.what === 'ending'));
  assert.equal(res.creative.screenplay.scenes.length, 4);
  // Episode-level: structural, defers to rebuild.
  const er = applyToEpisode(makeEpisode(), planned.plan, project);
  assert.equal(er.requiresRebuild, true);
  assert.ok(er.episode.lines.length >= 9);

  // Standard scene.add without lines => needsWriting.
  const plain = applyRevisionPlan(project, { operations: [{ op: 'scene.add', title: 'Epilogue', location: 'park' }] });
  assert.deepEqual(plain.needsWriting, [plain.creative.screenplay.scenes.at(-1).id]);
});

test('running joke, funnier tone, sound add/adjust and visual updates', () => {
  const project = makeProject();

  const joke = planRevisionDeterministic('add a running joke about the coffee machine', project);
  assert.equal(joke.revision, true, JSON.stringify(joke));
  const jr = applyRevisionPlan(project, joke.plan);
  assert.equal(jr.requiresRebuild, false);
  assert.ok(jr.creative.runningJokes.some(j => /coffee machine/.test(j.text)));

  const funny = planRevisionDeterministic('make it funnier', project);
  assert.deepEqual(funny.plan.operations[0], { op: 'tone', tone: 'funnier', instruction: 'make it funnier' });
  const fr = applyRevisionPlan(project, funny.plan);
  assert.equal(fr.requiresRebuild, true);
  assert.deepEqual(fr.needsWriting, []);
  assert.equal(fr.creative.tone, 'funnier');
  assert.equal(fr.creative.screenplay.scenes.length, 3);
  assert.ok(fr.creative.screenplay.scenes.every(s => s.tone === 'funnier'));
  assert.deepEqual(fr.affectedScenes, ['scene-1', 'scene-2', 'scene-3']);
  assert.ok(fr.preserved.some(p => p.what === 'ending'), 'tone changes do not touch dialogue lines');
  const fe = applyToEpisode(makeEpisode(), funny.plan, project);
  assert.equal(fe.requiresRebuild, true);
  assert.equal(fe.episode.lines.length, 9, 'episode lines untouched pending rewrite');

  // Jingle + alarm additions.
  const jingle = planRevisionDeterministic('add a jingle and an alarm', project);
  assert.equal(jingle.revision, true, JSON.stringify(jingle));
  const jr2 = applyRevisionPlan(project, jingle.plan);
  const recipes = jr2.creative.sound.cues.map(c => c.recipe);
  assert.ok(recipes.includes('commercial_jingle_sting'));
  assert.ok(recipes.includes('oven_timer_beep'));
  const je = applyToEpisode(makeEpisode(), jingle.plan, project);
  const epRecipes = je.episode.soundCues.map(c => c.recipe);
  assert.ok(epRecipes.includes('commercial_jingle_sting'));
  assert.ok(epRecipes.includes('oven_timer_beep'));
  assert.equal(je.requiresRebuild, false);

  // Louder sfx adjustment clamps timeline gain and adjusts dB on library cues.
  const loud = planRevisionDeterministic('make the sfx louder', project);
  assert.equal(loud.plan.operations[0].action, 'adjust');
  assert.equal(loud.plan.operations[0].gain, 1.4);
  const lr = applyRevisionPlan(project, loud.plan);
  const thud = lr.creative.sound.cues.find(c => c.recipe === 'impact_thud');
  assert.ok(thud.gain > -2, 'sfx library gain increased');
  assert.equal(lr.creative.sound.cues.find(c => c.recipe === 'music_warm_pad').gain, -8, 'music untouched');
  const le = applyToEpisode(makeEpisode(), loud.plan, project);
  const s1 = le.episode.soundCues.find(c => c.id === 's1');
  assert.ok(Math.abs(s1.gain - 0.8 * 1.4) < 1e-6);
  assert.equal(le.requiresRebuild, false);

  // Remove ambience and add ambience use known recipes.
  const noAmb = applyRevisionPlan(project, planRevisionDeterministic('remove the ambience', project).plan);
  assert.ok(!noAmb.creative.sound.cues.some(c => c.recipe.startsWith('amb_')));
  assert.ok(noAmb.creative.sound.cues.some(c => c.recipe === 'music_warm_pad'));
  const noAmbEp = applyToEpisode(makeEpisode(), planRevisionDeterministic('remove the ambience', project).plan, project);
  assert.ok(!noAmbEp.episode.soundCues.some(c => c.recipe.startsWith('amb_')));
  const addAmb = applyToEpisode(makeEpisode(), planRevisionDeterministic('add some ambience', project).plan, project);
  assert.ok(addAmb.episode.soundCues.some(c => c.recipe === 'amb_studio_room'));

  // Visual lighting + location + background.
  const night = planRevisionDeterministic('make the lighting night', project);
  assert.equal(night.plan.operations[0].op, 'visual');
  assert.equal(night.plan.operations[0].lighting, 'night');
  const nr = applyRevisionPlan(project, night.plan);
  assert.equal(nr.requiresRebuild, true);
  assert.ok(nr.creative.screenplay.scenes.every(s => s.lighting === 'night'));
  assert.equal(nr.creative.visual.lighting, 'night');
  const ne = applyToEpisode(makeEpisode(), night.plan, project);
  assert.ok(ne.episode.stage.scenes.every(s => s.lighting === 'night'));
  assert.equal(ne.requiresRebuild, false);
  assert.ok(ne.preserved.some(p => p.what === 'ending'), 'lighting change keeps dialogue');

  const loc = planRevisionDeterministic('move the location to a restaurant', project);
  assert.equal(loc.plan.operations[0].location, 'restaurant');
  const lep = applyToEpisode(makeEpisode(), loc.plan, project);
  assert.ok(lep.episode.stage.scenes.every(s => s.location === 'restaurant'));

  const bg = planRevisionDeterministic('change the background to a moon base', project);
  assert.equal(bg.plan.operations[0].background, 'moon base');
  const bgr = applyRevisionPlan(project, bg.plan);
  assert.match(bgr.creative.sceneDirections['scene-1'].backdropPrompt, /moon base/);
  assert.equal(bg.plan.operations[0].op, 'visual');
  const bge = applyToEpisode(makeEpisode(), bg.plan, project);
  assert.equal(bge.requiresRebuild, true, 'background art must be regenerated');
});

test('applyToEpisode: rename, remove, add character, and rebuild-only operations', () => {
  const project = makeProject();
  const ep = makeEpisode();

  // Rename directly updates actor, cast and keeps actorId/ending.
  const endingBefore = linesHash(ep.lines.filter(l => l.sceneId === 'scene-3'));
  const ren = planRevisionDeterministic('rename Dr. Vex to Dr. Malice', project);
  assert.equal(ren.plan.operations[0].op, 'character.rename');
  const rr = applyToEpisode(ep, ren.plan, project);
  assert.equal(rr.requiresRebuild, false);
  assert.equal(rr.episode.stage.actors.find(a => a.id === 'char-vex').name, 'Dr. Malice');
  assert.ok(rr.episode.cast.includes('Dr. Malice'));
  assert.ok(!rr.episode.cast.includes('Dr. Vex'));
  assert.ok(rr.episode.lines.filter(l => l.actorId === 'char-vex').every(l => l.speaker === rr.episode.cast.indexOf('Dr. Malice')));
  assert.deepEqual(linesHash(rr.episode.lines.filter(l => l.sceneId === 'scene-3')), endingBefore);
  validateEpisode(clone(rr.episode));
  const rc = applyRevisionPlan(project, ren.plan);
  assert.equal(rc.creative.characters.find(c => c.id === 'char-vex').name, 'Dr. Malice');
  assert.deepEqual(rc.creative.screenplay.scenes[1].cast, ['Dr. Malice', 'Captain Vega']);
  assert.equal(rc.creative.screenplay.scenes[1].lines[0].speaker, 'Dr. Malice');
  assert.equal(rc.creative.characters.find(c => c.id === 'char-vex').rig, 'rig-b');

  // Remove character in episode: actor, placements, owned props, spoken lines.
  const rm = planRevisionDeterministic('remove the character Milo', project);
  assert.equal(rm.plan.operations[0].op, 'character.remove');
  assert.equal(rm.plan.operations[0].characterId, 'char-milo');
  const rem = applyToEpisode(ep, rm.plan, project);
  validateEpisode(clone(rem.episode));
  assert.ok(!rem.episode.stage.actors.some(a => a.id === 'char-milo'));
  assert.ok(!rem.episode.stage.scenes.some(s => s.placements.some(p => p.actorId === 'char-milo')));
  assert.ok(!rem.episode.lines.some(l => l.actorId === 'char-milo'));
  assert.equal(rem.episode.lines.length, 7);
  assert.equal(rem.requiresRebuild, false);
  const rmc = applyRevisionPlan(project, rm.plan);
  assert.ok(!rmc.creative.characters.some(c => c.id === 'char-milo'));
  assert.ok(rmc.creative.screenplay.scenes.every(s => !s.lines.some(l => l.speaker === 'Milo')));
  assert.ok(!rmc.creative.sceneDirections['scene-1'].placements.some(p => p.actorId === 'char-milo'));
  assert.equal(rmc.requiresRebuild, true);
  // Reassign option.
  const rmc2 = applyRevisionPlan(project, { operations: [{ op: 'character.remove', characterId: 'char-milo', reassignTo: 'char-hero' }] });
  assert.ok(!rmc2.creative.characters.some(c => c.id === 'char-milo'));
  assert.ok(rmc2.creative.screenplay.scenes.every(s => !s.lines.some(l => l.speaker === 'Milo')));
  assert.ok(rmc2.creative.screenplay.scenes[0].lines.some(l => l.characterId === 'char-hero' && l.text === 'Engines are humming nicely.'));

  // Add character: creative gets a new identity; heuristics cannot invent a name.
  const add = applyRevisionPlan(project, { operations: [{ op: 'character.add', character: { name: 'Zara', role: 'reporter', description: 'sharp reporter' } }] });
  const zara = add.creative.characters.at(-1);
  assert.equal(zara.name, 'Zara');
  assert.match(zara.id, /^char-zara/);
  assert.equal(add.requiresRebuild, true);
  const addPlanned = planRevisionDeterministic('add a new character named Zara', project);
  assert.equal(addPlanned.plan.operations[0].op, 'character.add');
  assert.equal(addPlanned.plan.operations[0].character.name, 'Zara');
  // Episode-level add is deferred to the builder.
  const addEp = applyToEpisode(ep, addPlanned.plan, project);
  assert.equal(addEp.requiresRebuild, true);
  // cast in creative scenes unchanged until written.
  assert.ok(!add.creative.screenplay.scenes.some(s => s.lines.some(l => l.speaker === 'Zara')));
  // Replace keeps id and updates fields.
  const rep = applyRevisionPlan(project, { operations: [{ op: 'character.replace', characterId: 'char-vex', character: { name: 'Dr. Vex', role: 'antihero', personality: 'reluctantly kind' } }] });
  const vex = rep.creative.characters.find(c => c.id === 'char-vex');
  assert.equal(vex.role, 'antihero');
  assert.equal(vex.personality, 'reluctantly kind');
  assert.equal(vex.rig, undefined);
});

test('planRevisionDeterministic returns non-revision handling for chat and unresolvable targets', () => {
  const project = makeProject();
  const chat = planRevisionDeterministic('Why is the moon made of cheese in this story?', project);
  assert.equal(chat.revision, false);
  assert.equal(chat.plan, null);
  assert.match(chat.reply, /nothing was changed/i);
  const orphan = planRevisionDeterministic('make the villain more intimidating', makeProject({ creative: { ...makeCreative(), characters: [{ id: 'char-a', name: 'Alice', role: 'host' }] } }));
  assert.equal(orphan.revision, false);
  assert.equal(orphan.plan, null);
});

test('planRevisionDeterministic picks scenes by ordinal, last, title mention and scene id', () => {
  const project = makeProject();
  const second = planRevisionDeterministic('shorten the second scene', project);
  assert.equal(second.plan.operations[0].sceneId, 'scene-2');
  assert.equal(second.plan.operations[0].op, 'timing');
  const last = planRevisionDeterministic('shorten the last scene', project);
  assert.equal(last.plan.operations[0].sceneId, 'scene-3');
  const opening = planRevisionDeterministic('make the first scene funnier', project);
  assert.ok(firstOp(opening).sceneId === undefined || firstOp(opening).sceneId === 'scene-1');
  const byTitle = planRevisionDeterministic('make the Launch Deck scene slower', project);
  assert.equal(byTitle.plan.operations[0].sceneId, 'scene-1');
  assert.equal(byTitle.plan.operations[0].factor, 1.25);
  const byId = planRevisionDeterministic('rewrite scene-2', project);
  assert.equal(byId.plan.operations[0].op, 'scene.rewrite');
  assert.equal(byId.plan.operations[0].sceneId, 'scene-2');
});
function firstOp(planned) { return planned.plan.operations[0]; }

test('repair: resolves three actors stacked on the same spot and restores a missing speaker placement', () => {
  const project = makeProject();
  const ep = makeEpisode();
  // Three actors at exactly the same spot in scene 3.
  for (const p of ep.stage.scenes[2].placements) p.x = 640;
  const qa = runQA(ep, project);
  assert.ok(qa.issues.filter(i => i.id.startsWith('overlap.actors.scene-3.mid.')).length === 3, idsOf(qa).join(','));
  const fixed = repairCreative(project, ep, qa);
  assert.equal(fixed.qa.ok, true, JSON.stringify(fixed.remaining));
  const xs = fixed.episode.stage.scenes[2].placements.map(p => p.x);
  assert.equal(new Set(xs).size, 3);
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
    assert.ok(Math.abs(xs[i] - xs[j]) >= 160, `actors ${i} and ${j} too close: ${xs}`);
  }

  // Missing placement for a speaker: repair places them and switches to wide.
  const ep2 = makeEpisode();
  ep2.stage.scenes[2].placements = ep2.stage.scenes[2].placements.filter(p => p.actorId !== 'char-vex');
  const qa2 = runQA(ep2, project);
  assert.ok(idsOf(qa2).includes('scenes.cast.scene-3.char-vex'));
  assert.ok(idsOf(qa2).includes('camera.speaker.7'));
  const fixed2 = repairCreative(project, ep2, qa2);
  assert.equal(fixed2.schemaOk, true);
  assert.ok(fixed2.episode.stage.scenes[2].placements.some(p => p.actorId === 'char-vex'));
  assert.equal(fixed2.episode.lines[7].shot, 'wide');
  assert.equal(fixed2.qa.issues.filter(i => i.severity === 'error').length, 0, JSON.stringify(fixed2.remaining));
  assert.ok(fixed2.creative.sceneDirections['scene-3'].placements.some(p => p.actorId === 'char-vex'));
});

test('repair: scales line durations toward the target duration without breaking pacing', () => {
  const project = makeProject();
  const ep = makeEpisode();
  for (const line of ep.lines) line.duration = 1; // 9s vs 24s target
  const pacing = runQA(ep, project);
  assert.ok(pacing.issues.some(i => i.id === 'duration.target'));
  const fixed = repairCreative(project, ep, pacing);
  assert.equal(fixed.qa.ok, true, JSON.stringify(fixed.remaining));
  assert.ok(Math.abs(episodeDuration(fixed.episode) - 24) <= 2.4, `duration ${episodeDuration(fixed.episode)}`);
  assert.ok(fixed.repairs.some(r => r.issueId === 'duration.target'));
  assert.ok(fixed.episode.lines.every(l => l.duration >= 1 && l.duration <= 30));
});

test('planner details: look changes are visual, outfit mentions strip the subject, front-loaded commercial, preserved scene', () => {
  const project = makeProject();

  const noir = planRevisionDeterministic('make it look noir', project);
  assert.equal(noir.revision, true, JSON.stringify(noir));
  assert.deepEqual(noir.plan.operations.map(o => o.op), ['visual']);
  assert.equal(noir.plan.operations[0].artDirection, 'noir');

  const outfit = planRevisionDeterministic('make Milo wear a red coat', project);
  assert.equal(outfit.revision, true, JSON.stringify(outfit));
  assert.equal(outfit.plan.operations[0].op, 'character.update');
  assert.equal(outfit.plan.operations[0].characterId, 'char-milo');
  assert.equal(outfit.plan.operations[0].appearance, 'wear a red coat');

  const open = planRevisionDeterministic('open with a commercial', project);
  assert.equal(open.plan.operations[0].op, 'scene.add');
  assert.equal(open.plan.operations[0].position, 'start');
  const opened = applyRevisionPlan(project, open.plan);
  assert.equal(opened.creative.screenplay.scenes[0].kind, 'commercial');
  assert.equal(opened.creative.screenplay.scenes[1].id, 'scene-1');
  assert.ok(opened.preserved.some(p => p.what === 'ending'), 'ending still refers to the original final scene');

  const keep = planRevisionDeterministic('preserve the second scene and make the second scene a beach', project);
  assert.equal(keep.revision, true, JSON.stringify(keep));
  assert.ok(keep.plan.preserve.scenes.includes('scene-2'));
  const kept = applyRevisionPlan(project, keep.plan);
  assert.ok(kept.warnings.some(w => /scene-2.*preserved|protected/.test(w)));
  assert.deepEqual(kept.creative.screenplay.scenes[1].lines.map(l => l.text), makeCreative().screenplay.scenes[1].lines.map(l => l.text));
  assert.ok(kept.preserved.some(p => p.what === 'scene:scene-2' && p.reason === 'preserved by plan'));

  const gone = planRevisionDeterministic('remove the second scene', project);
  assert.equal(gone.plan.operations[0].op, 'scene.remove');
  assert.equal(gone.plan.operations[0].sceneId, 'scene-2');
  const removed = applyRevisionPlan(project, gone.plan);
  assert.deepEqual(removed.creative.screenplay.scenes.map(s => s.id), ['scene-1', 'scene-3']);
  assert.equal(removed.requiresRebuild, true);
});

test('music removal keeps jingles; locked tracks are skipped with a warning', () => {
  const project = makeProject();
  const addJingle = planRevisionDeterministic('add a jingle', project).plan;
  const removeMusic = planRevisionDeterministic('remove the background music', project).plan;
  const withJingle = applyToEpisode(makeEpisode(), addJingle, project).episode;
  assert.ok(withJingle.soundCues.some(c => c.recipe === 'commercial_jingle_sting'));
  const both = applyToEpisode(withJingle, removeMusic, project);
  const recipes = both.episode.soundCues.map(c => c.recipe);
  assert.ok(!recipes.some(r => String(r).startsWith('music_')));
  assert.ok(recipes.includes('commercial_jingle_sting'), 'jingle must survive background-music removal');
  assert.ok(recipes.includes('amb_studio_room'));
  validateEpisode(clone(both.episode));
  // Creative path: add jingle then remove music.
  const c1 = applyRevisionPlan(project, addJingle).creative;
  const c2 = applyRevisionPlan({ ...project, creative: c1 }, removeMusic);
  const cRecipes = c2.creative.sound.cues.map(c => c.recipe);
  assert.ok(cRecipes.includes('commercial_jingle_sting'));
  assert.ok(!cRecipes.some(r => r.startsWith('music_')));

  // Locked music track: skipped honestly.
  const locked = applyRevisionPlan(project, removeMusic, { locks: { tracks: ['music'] } });
  assert.ok(locked.warnings.some(w => /locked/.test(w)));
  assert.equal(locked.requiresRebuild, false);
  assert.ok(locked.creative.sound.cues.some(c => c.recipe === 'music_warm_pad'));
  const lockedEp = applyToEpisode(makeEpisode(), removeMusic, project, { locks: { tracks: ['music'] } });
  assert.ok(lockedEp.episode.soundCues.some(c => c.recipe === 'music_warm_pad'));
  assert.ok(lockedEp.warnings.some(w => /locked/.test(w)));
});
