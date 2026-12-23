import test from 'node:test';
import assert from 'node:assert/strict';
import {
  emotions, listeningStyles, gazeTargets, emotionPresets, emotionPreset, normalizeEmotion, normalizeGaze,
  normalizeListening, normalizeDirection, normalizeHandTarget, expandMask, composeLayers, listenAt,
  signatureAt, performanceLayers, gestureScale, blinkAt, breathAt, swayAt, speechBeats, seedOf, restingPose,
} from '../lib/performance.mjs';
import {
  RIG_REST, solveTwoBone, grounding, alignedStep, placementSegments, walkFootOffsets,
  itemToWorld, worldToItem, rigToWorld, worldToRig,
} from '../public/core/rig-animation.mjs';

test('performance presets, direction validation and deterministic layers are well-formed', () => {
  assert.equal(emotions.length, 12);
  assert.ok(emotions.includes('confident') && emotions.includes('exhausted') && emotions.includes('angry') && emotions.includes('excited'));
  assert.equal(listeningStyles.includes('nod'), true);
  assert.equal(gazeTargets.includes('speaker'), true);
  for (const name of emotions) {
    const preset = emotionPreset(name);
    assert.ok(preset.label && preset.description);
    assert.ok(preset.breathRate > 0 && preset.swayRate > 0);
  }
  assert.throws(() => normalizeEmotion('unknown'), /unknown emotion/);
  assert.equal(normalizeGaze('speaker'), 'speaker');
  assert.equal(normalizeListening('attentive'), 'attentive');
  assert.throws(() => normalizeGaze('not a gaze'), /invalid gaze/);
  assert.throws(() => normalizeListening('not a style'), /invalid listening/);
  const dir = normalizeDirection({ emotion: 'impatient', gaze: 'speaker', listening: 'nod', footPlant: true,
    handTarget: { actor: 'bo', hand: 'right', mutual: true, anchor: [80, -220], window: [0.2, 0.8] } });
  assert.equal(dir.emotion, 'impatient');
  assert.equal(dir.handTarget.mutual, true);
  assert.deepEqual(dir.handTarget.anchor, [80, -220]);
  assert.throws(() => normalizeHandTarget({ hand: 'right' }), /needs actor/);
  assert.throws(() => normalizeHandTarget({ actor: 'bo', hand: 'right', window: [0.8, 0.2] }), /window/);
  assert.equal(expandMask('arms').includes('left_wrist'), true);
  assert.equal(expandMask('face').includes('head_angle'), true);
});

test('listening, signatures, breathing and speech beats are deterministic and distinct', () => {
  const a = listenAt(1.2, { duration: 4, seed: 7, style: 'nod', text: 'Really?' });
  const b = listenAt(1.2, { duration: 4, seed: 7, style: 'nod', text: 'Really?' });
  assert.deepEqual(a, b);
  let maxNod = 0;
  for (let t = 0.4; t < 3.6; t += 0.1) maxNod = Math.max(maxNod, listenAt(t, { duration: 4, seed: 7, style: 'nod', text: 'Really?' }).nod);
  assert.ok(maxNod > 0.2);
  const attentive = listenAt(1.2, { duration: 4, seed: 7, style: 'attentive' });
  const skeptical = listenAt(1.2, { duration: 4, seed: 7, style: 'skeptical' });
  assert.notDeepEqual(attentive, skeptical);
  const signatures = emotions.map((name, i) => JSON.stringify(signatureAt(0.7, { seed: i, em: emotionPresets[name] })));
  assert.equal(new Set(signatures).size >= 8, true);
  const restA = restingPose(0.4, 1, 'confident');
  const restB = restingPose(0.4, 2, 'exhausted');
  assert.notDeepEqual(restA.left_wrist, restB.left_wrist);
  assert.notEqual(restA.weightSide, undefined);
  assert.deepEqual(blinkAt(1.0, 3), blinkAt(1.0, 3));
  assert.deepEqual(breathAt(1.0, 3), breathAt(1.0, 3));
  assert.deepEqual(swayAt(1.0, 3), swayAt(1.0, 3));
  const beats = speechBeats({ text: 'One two three four five six seven', duration: 3, seed: 2 });
  assert.ok(beats.length >= 1 && beats.every(beat => beat.at >= 0 && beat.at <= 3));
  assert.equal(seedOf('episode', 2), seedOf('episode', 2));
  assert.notEqual(seedOf('episode', 2), seedOf('episode', 3));
  assert.notEqual(gestureScale('deadpan'), gestureScale('triumphant'));
});

test('layer composition honours masks and weights without mutating inputs', () => {
  const layers = [
    { name: 'a', mask: ['head_angle', 'head'], offsets: { head_angle: 4, head: [1, 2] } },
    { name: 'b', mask: 'arms', weight: 0.5, offsets: { right_wrist: [10, -20], head_angle: 99 } },
  ];
  const before = JSON.stringify(layers);
  const out = composeLayers(layers);
  assert.equal(JSON.stringify(layers), before);
  assert.equal(out.head_angle, 4);
  assert.deepEqual(out.head, [1, 2]);
  assert.deepEqual(out.right_wrist, [5, -10]);
  assert.deepEqual(out.left_wrist, [0, 0]);
  const stack = performanceLayers({ emotion: 'impatient', seed: 3, duration: 3, t: 1.2, talking: true,
    text: 'Did you see this?', progress: 0.4, direction: { gaze: 'speaker', listening: 'nod' } });
  assert.ok(stack.layers.some(layer => layer.name === 'breath'));
  assert.ok(stack.layers.some(layer => layer.name === 'signature'));
});

test('two-bone IK clamps unreachable targets and grounding reports contact', () => {
  const sk = {
    J: { ...RIG_REST, left_shoulder: [0, 0], right_shoulder: [0, 0], left_elbow: [0, 100], right_elbow: [0, 100],
      left_wrist: [0, 200], right_wrist: [0, 200], left_hip: [0, 0], right_hip: [0, 0], left_knee: [0, 100],
      right_knee: [0, 100], left_ankle: [0, 200], right_ankle: [0, 200] },
    arm: { right: { l1: 100, l2: 100 }, left: { l1: 100, l2: 100 } },
    leg: { right: { l1: 100, l2: 100 }, left: { l1: 100, l2: 100 } },
    legLength: 200, unit: 1,
  };
  const solved = solveTwoBone([0, 0], [0, 100], [0, 200], [500, 0], { maxExt: 0.982 });
  assert.equal(solved.clamped, true);
  assert.ok(solved.reach <= 0.982 + 1e-6);
  const grounded = grounding(sk, { left_ankle: [0, 200], right_ankle: [0, 190] });
  assert.equal(grounded.contact, true);
  assert.equal(grounded.penetration, 0);
  assert.equal(grounded.feet.right.lift, 10);
  const sunk = grounding(sk, { left_ankle: [0, 205], right_ankle: [0, 190] });
  assert.equal(sunk.penetration, 5);
});

test('aligned stepping keeps stance feet world-stationary and ends at rest', () => {
  const total = 1000, leg = 600;
  const n = Math.max(1, Math.round(total / Math.min(leg * 0.36, Math.max(leg * 0.16, leg * 0.30))));
  const S = total / n, A = S / 2;
  const sample = d => alignedStep(d, total, leg);
  assert.ok(Math.abs(sample(0).leftOffset) < 1e-9);
  assert.ok(Math.abs(sample(0).rightOffset) < 1e-9);
  const end = sample(total);
  assert.ok(Math.abs(end.leftOffset) < 1e-9);
  assert.ok(Math.abs(end.rightOffset) < 1e-9);
  assert.ok(Math.abs(end.leftLift) < 1e-9);
  assert.ok(Math.abs(end.rightLift) < 1e-9);
  // During the first step the stance (right) foot offset cancels body travel.
  const midStart = sample(A * 0.5);
  assert.ok(Math.abs(A * 0.5 + midStart.rightOffset) < 1e-6);
  // During a middle step the stance foot world position stays constant.
  const d1 = A + S * 0.25, d2 = A + S * 0.75;
  const p1 = sample(d1), p2 = sample(d2);
  const stance = p1.leftLift === 0 ? 'leftOffset' : 'rightOffset';
  assert.ok(Math.abs((d1 + p1[stance]) - (d2 + p2[stance])) < 1e-6);
  assert.ok(sample(A + S * 0.5).leftLift + sample(A + S * 0.5).rightLift > 0);
  const segments = placementSegments({ x: 100, y: 500, path: [{ at: 2, x: 500, y: 500 }, { at: 3, x: 500, y: 500 }] });
  assert.equal(segments.length, 1);
  assert.equal(segments[0].length, 400);
  const still = walkFootOffsets({ x: 100, y: 500 }, { x: 100, y: 500, scale: 1 }, { scale: 1 }, { legLength: 600 }, 0);
  assert.equal(still.moving, false);
  const moving = walkFootOffsets({ x: 100, y: 500, path: [{ at: 2, x: 500, y: 500 }] },
    { x: 300, y: 500, scale: 1 }, { scale: 1 }, { legLength: 600 }, 1);
  assert.equal(moving.moving, true);
  assert.ok(moving.step.steps >= 1);
});

test('world/rig transforms round-trip under scale, flip and rotation', () => {
  const item = { x: 640, y: 600, scale: 0.9, rotation: 12, flip: true };
  const geometry = { x: 2, y: 10, scale: 0.25 };
  const p = [321, 777];
  const world = rigToWorld(item, geometry, 887, 1774, p);
  const back = worldToRig(item, geometry, 887, 1774, world);
  assert.ok(Math.abs(back[0] - p[0]) < 1e-6 && Math.abs(back[1] - p[1]) < 1e-6);
  const local = itemToWorld(item, 50, -80);
  const inv = worldToItem(item, local.x, local.y);
  assert.ok(Math.abs(inv.x - 50) < 1e-6 && Math.abs(inv.y + 80) < 1e-6);
});
