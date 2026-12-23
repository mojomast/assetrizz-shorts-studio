import test from 'node:test';
import assert from 'node:assert/strict';
import {emotions, emotionPreset, performanceLayers, restingPose, blinkAt, breathAt, composeLayers} from '../lib/performance.mjs';
import {applyPerformance, baselineEmotion} from '../lib/conv-performance.mjs';
import {generateMotion, sampleMotion, gestures} from '../lib/motions.mjs';
import {choreograph, recipes} from '../lib/choreography.mjs';
import {alignedStep, walkFootOffsets} from '../public/core/rig-animation.mjs';
import {personalityProfiles} from '../lib/acting.mjs';

test('personality resting poses are relaxed, asymmetric and distinct', () => {
  for (const name of ['nervous', 'confident', 'exhausted', 'angry', 'excited', 'suspicious', 'deadpan']) {
    assert.ok(emotions.includes(name), name);
    assert.ok(personalityProfiles.includes(name) || ['suspicious', 'deadpan'].includes(name));
    const preset = emotionPreset(name);
    assert.ok(preset.amplitude > 0 && preset.tempo > 0);
  }
  const confident = restingPose(0.5, 0.11, 'confident');
  const exhausted = restingPose(0.5, 0.11, 'exhausted');
  const angry = restingPose(0.5, 0.11, 'angry');
  const nervous = restingPose(0.5, 0.11, 'nervous');
  assert.ok(exhausted.left_wrist[1] > confident.left_wrist[1], 'exhausted shoulders drop further');
  assert.ok(confident.left_wrist[0] < nervous.left_wrist[0], 'confident arms rest more open');
  assert.ok(confident.left_wrist[0] > 20 && nervous.left_wrist[0] > confident.left_wrist[0], 'resting arms hang inward from the A-pose');
  assert.notDeepEqual(angry.torso, exhausted.torso);
  const sides = new Set([0.05, 0.2, 0.4, 0.6, 0.8, 0.95].map(seed => restingPose(0.2, seed, 'neutral').weightSide));
  assert.equal(sides.size, 2);
});

test('idle blink and breath phases desynchronize across actor seeds', () => {
  const samples = [];
  for (const seed of [0.13, 0.47, 0.81]) {
    const blinks = [];
    const breaths = [];
    for (let t = 0; t < 6; t += 0.05) {
      blinks.push(blinkAt(t, seed, 1) ? 1 : 0);
      breaths.push(breathAt(t, seed).lift);
    }
    samples.push({blinks: blinks.join(''), breaths});
  }
  assert.notEqual(samples[0].blinks, samples[1].blinks);
  assert.notEqual(samples[1].blinks, samples[2].blinks);
  const liftAt = (seed, t) => breathAt(t, seed).lift;
  assert.notEqual(liftAt(0.13, 1.0).toFixed(4), liftAt(0.81, 1.0).toFixed(4));
});

test('performance layers include rest, personality signatures and listener reactions', () => {
  const speaker = performanceLayers({t: 1.1, duration: 3, seed: 0.2, emotion: 'confident', talking: true, text: 'We open tonight.', unit: 1});
  const listener = performanceLayers({t: 1.1, duration: 3, seed: 0.8, emotion: 'nervous', talking: false, speakerActive: true, text: 'We open tonight.', unit: 1});
  assert.ok(speaker.layers.some(layer => layer.name === 'rest'));
  assert.ok(listener.layers.some(layer => layer.name === 'listen'));
  assert.ok(listener.layers.some(layer => layer.name === 'signature'));
  const a = composeLayers(speaker.layers);
  const b = composeLayers(listener.layers);
  assert.notDeepEqual(a.left_wrist, b.left_wrist);
  const exhausted = performanceLayers({t: 1.4, duration: 3, seed: 0.3, emotion: 'exhausted', talking: false, speakerActive: true, unit: 1});
  assert.ok(exhausted.rest.reactionLag > speaker.rest.reactionLag);
});

test('conversational performance maps personality and points listeners at the speaker', () => {
  assert.equal(baselineEmotion({role: 'terrified waiter'}), 'nervous');
  assert.equal(baselineEmotion({role: 'overconfident chef'}), 'triumphant');
  assert.equal(baselineEmotion({personality: 'exhausted dishwasher'}), 'exhausted');
  assert.equal(baselineEmotion({description: 'angry critic'}), 'angry');
  const episode = {
    id: 'perf-ep',
    lines: [
      {sceneId: 's1', actorId: 'chef', text: 'Service!', duration: 2},
      {sceneId: 's1', actorId: 'waiter', text: 'Yes chef.', duration: 2},
    ],
    stage: {
      actors: [
        {id: 'chef', name: 'Chef', characterId: 'chef', emotion: 'confident'},
        {id: 'waiter', name: 'Waiter', characterId: 'waiter', emotion: 'nervous'},
      ],
      scenes: [{id: 's1', placements: [{actorId: 'chef', x: 420, y: 560}, {actorId: 'waiter', x: 860, y: 560}], props: []}],
    },
  };
  const directed = applyPerformance(episode, {creative: {characters: [
    {id: 'chef', actorId: 'chef', role: 'confident chef'},
    {id: 'waiter', actorId: 'waiter', role: 'terrified waiter'},
  ]}});
  assert.equal(directed.lines[0].direction.waiter.gaze, 'speaker');
  assert.equal(directed.lines[0].direction.chef.gaze, 'partner');
  assert.notEqual(directed.stage.actors[0].emotion, directed.stage.actors[1].emotion);
  assert.equal(episode.lines[0].direction, undefined);
});

test('walk cycles plant stance feet and physical recipes stay editable', () => {
  const total = 800, leg = 600;
  const mid = alignedStep(220, total, leg);
  assert.ok(mid.leftLift + mid.rightLift > 0);
  const end = alignedStep(total, total, leg);
  assert.ok(Math.abs(end.leftOffset) < 1e-9 && Math.abs(end.rightOffset) < 1e-9);
  const moving = walkFootOffsets({x: 100, y: 500, path: [{at: 2, x: 500, y: 500}]},
    {x: 300, y: 500, scale: 1}, {scale: 1}, {legLength: 600}, 1);
  assert.equal(moving.moving, true);
  for (const gesture of ['sit', 'stand', 'pickup', 'drop', 'enter', 'exit']) {
    assert.ok(gestures.includes(gesture));
    const clip = generateMotion({id: gesture, name: gesture, gesture, duration: 2});
    assert.notDeepEqual(sampleMotion(clip, 1), sampleMotion(clip, 0));
  }
  for (const recipe of ['sit-down', 'stand-up', 'pickup-prop', 'drop-prop', 'enter-scene', 'exit-scene']) {
    assert.ok(recipes.includes(recipe));
  }
  const input = {id: 'rehearsal', kind: 'comedy', title: 'Pass', cast: ['Al', 'Bea'], lines: [
    {speaker: 0, text: 'Sit down.', duration: 3}, {speaker: 1, text: 'On it.', duration: 3},
  ]};
  const sat = choreograph(input, {recipe: 'sit-down', lineIndex: 0});
  assert.ok(sat.stage.scenes[0].placements[0].path?.length);
  const walked = choreograph(input, {recipe: 'walk-to-table', lineIndex: 1});
  assert.ok(walked.stage.scenes[0].placements.every(p => (p.path?.length ?? 0) >= 2));
});
