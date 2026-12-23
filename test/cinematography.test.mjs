import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planSceneCinematography, shotIntentions, cinematicShotTypes, cinematicMovements,
} from '../lib/camera-director.mjs';
import {
  validateShotContinuity, buildAdjacentShotContactSheetSpec,
} from '../lib/coverage.mjs';

function conversationScene() {
  return {
    id: 'kitchen',
    placements: [
      { actorId: 'ari', x: 360, y: 590 },
      { actorId: 'bea', x: 920, y: 590 },
    ],
    props: [{ id: 'cake', kind: 'cake', x: 640, y: 500, label: 'CAKE' }],
    lines: [
      { actorId: 'ari', text: 'Welcome to the kitchen.', duration: 2.5 },
      { actorId: 'ari', text: 'Did you bring the dessert?', duration: 2.2 },
      { actorId: 'bea', text: 'I brought it from home.', duration: 2.0 },
      { actorId: 'ari', text: 'Then why is the cake on fire!', duration: 2.4, punchline: true },
      { actorId: 'bea', silent: true, action: 'Bea gasps and stares.', duration: 2.0, performances: { bea: 'gasp' } },
      { actorId: 'bea', text: 'Look at the cake.', duration: 2.1, propInteraction: true },
    ],
  };
}

function conversationBlocking() {
  return {
    actors: [
      { id: 'ari', x: 360, y: 590 },
      { id: 'bea', x: 920, y: 590 },
    ],
  };
}

test('shot intention and coverage vocabularies are explicit and configurable', () => {
  assert.deepEqual([...shotIntentions], [
    'establish_geography', 'reveal_information', 'emphasize_reaction', 'conceal_information',
    'establish_relationship', 'show_prop_interaction', 'isolate_character', 'deliver_visual_joke',
    'increase_tension', 'provide_breathing_room',
  ]);
  for (const shot of ['wide', 'medium', 'close_up', 'two_shot', 'group_shot', 'over_the_shoulder', 'insert', 'reaction_shot']) {
    assert.equal(cinematicShotTypes.includes(shot), true);
  }
  for (const move of ['static_hold', 'slow_push', 'tracking', 'reveal_pan']) {
    assert.equal(cinematicMovements.includes(move), true);
  }
});

test('planSceneCinematography chooses varied story-motivated shots rather than mechanical cycling', () => {
  const scene = conversationScene();
  const plan = planSceneCinematography(scene, conversationBlocking(), null, { format: 'sitcom' });
  assert.equal(plan.kind, 'cameraPlan');
  assert.equal(plan.pacing.cutOnSpeakerChange, false);
  assert.equal(plan.pacing.defaultMovement, 'static_hold');
  assert.ok(plan.shots.length >= 4);
  assert.equal(plan.shots[0].shotType === 'wide' || plan.shots[0].shotType === 'group_shot', true);
  assert.equal(plan.shots[0].intention, 'establish_geography');

  const twoShot = plan.shots.find(shot => shot.shotType === 'two_shot');
  assert.ok(twoShot, 'conversation should hold a two-shot');
  assert.ok(twoShot.lineIndices.length >= 2, 'two-shot conversation must cover more than one line');
  const speakers = new Set(twoShot.speakers);
  assert.ok(speakers.size >= 2, 'two-shot must survive a speaker turn without cutting every line');

  const reaction = plan.shots.find(shot => shot.intention === 'emphasize_reaction' || shot.shotType === 'reaction_shot');
  assert.ok(reaction, 'reaction close-up should land on the turn');
  assert.equal(reaction.movement, 'static_hold');

  const insert = plan.shots.find(shot => shot.shotType === 'insert' || shot.intention === 'show_prop_interaction');
  assert.ok(insert, 'prop interaction should cut to an insert');
  assert.ok(insert.focus.includes('cake'));

  const joke = plan.shots.find(shot => shot.intention === 'deliver_visual_joke');
  assert.ok(joke, 'visual joke should be planned');
  assert.equal(joke.movement, 'static_hold');

  const types = new Set(plan.shots.map(shot => shot.shotType));
  assert.ok(types.size >= 3, 'coverage should vary by story beat, not cycle mechanically');
  const cycle = plan.shots.map(shot => shot.shotType).join(',');
  assert.equal(/^(auto|wide|left|right)(,(auto|wide|left|right))+$/.test(cycle), false);
  assert.equal(plan.shots.every(shot => shot.zoom !== 1.6), true);
  assert.equal(plan.shots.filter(shot => shot.movement === 'static_hold').length >= plan.shots.length - 1, true);

  const cutsOnEveryTurn = plan.shots.length >= scene.lines.length;
  assert.equal(cutsOnEveryTurn, false);

  const roundTrip = JSON.parse(JSON.stringify(plan));
  assert.deepEqual(roundTrip, plan);
});

test('validateShotContinuity catches axis, eyeline, clipping and zoom faults and passes valid coverage', () => {
  const blocking = conversationBlocking();
  const valid = planSceneCinematography(conversationScene(), blocking, null, { format: 'comedy' });
  const passed = validateShotContinuity(valid, blocking);
  assert.equal(passed.ok, true, passed.issues.map(issue => issue.message).join('; '));

  const axisBreak = {
    sceneId: 'kitchen',
    shots: [
      {
        shotIndex: 0, shotType: 'close_up', intention: 'isolate_character', movement: 'static_hold',
        startSec: 0, endSec: 2, focus: ['ari'], screenLeft: 'ari', screenRight: 'bea',
        screenDirection: 'left-to-right', eyeline: { ari: 'right' },
        subjects: [{ id: 'ari', kind: 'actor', look: 'right', headTop: 150, headroom: 0.12, lookRoom: 0.28, inFrame: true, screenX: 520 }],
        zoom: 2.0, camera: { keyframes: [{ at: 0, zoom: 2 }, { at: 1, zoom: 2 }] },
      },
      {
        shotIndex: 1, shotType: 'close_up', intention: 'isolate_character', movement: 'static_hold',
        startSec: 2, endSec: 4, focus: ['bea'], screenLeft: 'bea', screenRight: 'ari',
        screenDirection: 'right-to-left', eyeline: { bea: 'left' },
        subjects: [{ id: 'bea', kind: 'actor', look: 'left', headTop: 150, headroom: 0.12, lookRoom: 0.28, inFrame: true, screenX: 760 }],
        zoom: 2.0, camera: { keyframes: [{ at: 0, zoom: 2 }, { at: 1, zoom: 2 }] },
      },
    ],
  };
  const axis = validateShotContinuity(axisBreak, blocking);
  assert.equal(axis.ok, false);
  assert.equal(axis.issues.some(issue => issue.code === 'axis-180'), true);

  const reversedEyeline = {
    shots: [
      {
        shotIndex: 0, shotType: 'close_up', intention: 'establish_relationship', movement: 'static_hold',
        startSec: 0, endSec: 2, focus: ['ari'], screenLeft: 'ari', screenRight: 'bea',
        screenDirection: 'left-to-right', eyeline: { ari: 'right' },
        subjects: [{ id: 'ari', kind: 'actor', look: 'right', headTop: 150, headroom: 0.12, lookRoom: 0.28, inFrame: true, screenX: 520 }],
        zoom: 2.0,
      },
      {
        shotIndex: 1, shotType: 'reaction_shot', intention: 'emphasize_reaction', movement: 'static_hold',
        startSec: 2, endSec: 4, focus: ['bea'], screenLeft: 'ari', screenRight: 'bea',
        screenDirection: 'left-to-right', eyeline: { bea: 'right' },
        subjects: [{ id: 'bea', kind: 'actor', look: 'right', headTop: 150, headroom: 0.12, lookRoom: 0.28, inFrame: true, screenX: 760 }],
        zoom: 2.0,
      },
    ],
  };
  const eyeline = validateShotContinuity(reversedEyeline, blocking);
  assert.equal(eyeline.ok, false);
  assert.equal(eyeline.issues.some(issue => issue.code === 'eyeline-mismatch'), true);

  const clipped = {
    shots: [{
      shotIndex: 0, shotType: 'close_up', intention: 'isolate_character', movement: 'static_hold',
      startSec: 0, endSec: 2, focus: ['ari'], zoom: 2.1,
      subjects: [{ id: 'ari', kind: 'actor', look: 'right', headTop: -18, headHeight: 180, headroom: -0.02, lookRoom: 0.2, inFrame: false, clipped: true, screenX: 40 }],
    }],
  };
  const clip = validateShotContinuity(clipped, blocking);
  assert.equal(clip.ok, false);
  assert.equal(clip.issues.some(issue => issue.code === 'head-clipping' || issue.code === 'headroom'), true);

  const zoomRush = {
    shots: [{
      shotIndex: 0, shotType: 'close_up', intention: 'isolate_character', movement: 'slow_push',
      startSec: 0, endSec: 0.6, duration: 0.6, focus: ['ari'], zoom: 3.6,
      camera: { keyframes: [{ at: 0, zoom: 1 }, { at: 1, zoom: 3.6 }] },
      subjects: [{ id: 'ari', kind: 'actor', look: 'right', headTop: 150, headroom: 0.12, lookRoom: 0.28, inFrame: true, screenX: 520 }],
    }],
  };
  const zoom = validateShotContinuity(zoomRush, blocking);
  assert.equal(zoom.ok, false);
  assert.equal(zoom.issues.some(issue => issue.code === 'excessive-zoom'), true);
});

test('buildAdjacentShotContactSheetSpec emits ordered timestamps covering shot boundaries and transitions', () => {
  const plan = planSceneCinematography(conversationScene(), conversationBlocking(), null, { format: 'sitcom' });
  const spec = buildAdjacentShotContactSheetSpec(plan);
  assert.equal(spec.kind, 'adjacent-shot-contact-sheet');
  assert.ok(spec.frames.length >= plan.shots.length * 3);
  for (const frame of spec.frames) {
    assert.equal(Number.isInteger(frame.shotIndex), true);
    assert.equal(Number.isFinite(frame.startSec), true);
    assert.equal(Number.isFinite(frame.midSec), true);
    assert.equal(Number.isFinite(frame.endSec), true);
    assert.equal(typeof frame.intention, 'string');
    assert.ok(frame.expectedEyeline != null);
    assert.ok(frame.midSec >= frame.startSec && frame.endSec >= frame.midSec);
  }
  for (let i = 1; i < spec.frames.length; i++) {
    assert.ok(spec.frames[i].atSec + 1e-9 >= spec.frames[i - 1].atSec);
  }
  for (const shot of plan.shots) {
    const samples = spec.frames.filter(frame => frame.shotIndex === shot.shotIndex);
    assert.ok(samples.some(frame => frame.sample === 'start' && frame.atSec === shot.startSec));
    assert.ok(samples.some(frame => frame.sample === 'mid'));
    assert.ok(samples.some(frame => frame.sample === 'end' && frame.atSec === shot.endSec));
  }
  for (let i = 0; i < plan.shots.length - 1; i++) {
    const cut = plan.shots[i + 1].startSec;
    assert.ok(spec.frames.some(frame => frame.sample === 'transition' && frame.shotIndex === plan.shots[i].shotIndex && Math.abs(frame.atSec - cut) < 1e-9));
  }
});
