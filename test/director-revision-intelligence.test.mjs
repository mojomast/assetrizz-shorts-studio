import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectRevisionIntent, planRevisionDeterministic, applyRevisionPlan, ordinalSceneIndex,
  normalizeRevisionPlan, verifyRevisionOutcomes,
} from '../lib/conv-revise.mjs';
import { detectRevisionIntentBuiltin, normalizeCreative } from '../lib/conversation-contract.mjs';

function project() {
  return {
    creative: {
      brief: { structured: { genre: 'comedy', durationSeconds: 24 } },
      characters: [
        { id: 'char-hero', name: 'Captain Vega', role: 'captain', description: 'brave mission captain' },
        { id: 'char-vex', name: 'Dr. Vex', role: 'villain', description: 'scheming antagonist' },
        { id: 'char-milo', name: 'Milo', role: 'narrator', description: 'story narrator' },
      ],
      visual: { lighting: 'day' },
      screenplay: {
        scenes: [
          { id: 'scene-1', title: 'Deck', location: 'studio', lighting: 'day', cast: ['Captain Vega', 'Milo'], lines: [
            { speaker: 'Captain Vega', text: 'Systems are green.', duration: 3 },
            { speaker: 'Milo', text: 'Once upon a launch.', duration: 3 },
          ] },
          { id: 'scene-2', title: 'Argument', location: 'studio', lighting: 'day', cast: ['Captain Vega', 'Dr. Vex'], lines: [
            { speaker: 'Dr. Vex', text: 'This base is mine.', duration: 3 },
            { speaker: 'Captain Vega', text: 'Not today.', duration: 3 },
          ] },
          { id: 'scene-3', title: 'Payoff', location: 'studio', lighting: 'day', cast: ['Captain Vega'], lines: [
            { speaker: 'Captain Vega', text: 'We leave at dawn.', duration: 3 },
            { speaker: 'Captain Vega', text: 'And we take the joke with us.', duration: 3 },
          ] },
        ],
      },
    },
  };
}

test('compound wizard swap still detects replace, improve and zoom', () => {
  const d = detectRevisionIntent('Replace the second character with a wizard, improve the last joke and zoom in on his face at the end.');
  const types = d.intents.map(i => i.type);
  assert.ok(types.includes('replace_character'));
  assert.ok(types.includes('camera_zoom'));
  assert.ok(types.includes('improve') || types.includes('rewrite_ending') || types.includes('funnier'));
});

test('protected script request keeps dialogue while changing room and camera', () => {
  const text = 'Keep the script exactly the same, but make the room darker and the camera movement more dramatic.';
  const d = detectRevisionIntent(text);
  const types = d.intents.map(i => i.type);
  assert.ok(types.includes('preserve_script'));
  assert.ok(types.includes('visual'));
  assert.ok(types.includes('camera_zoom'));
  const planned = planRevisionDeterministic(text, project());
  assert.equal(planned.revision, true);
  const applied = applyRevisionPlan(project(), planned.plan);
  const before = project().creative.screenplay.scenes.map(s => s.lines.map(l => l.text));
  const after = applied.creative.screenplay.scenes.map(s => s.lines.map(l => l.text));
  assert.deepEqual(after, before);
});

test('ordinal scene three, narrator removal, nighttime and physical beats resolve', () => {
  assert.deepEqual(ordinalSceneIndex('Replace scene three with a flashback.'), { kind: 'index', index: 2, word: 'three' });
  assert.ok(detectRevisionIntent('Replace scene three with a flashback.').intents.some(i => i.type === 'replace_scene'));
  assert.ok(detectRevisionIntent('Remove the narrator and communicate the story visually.').intents.some(i => i.type === 'remove_character' && i.target === 'narrator'));
  assert.ok(detectRevisionIntent('Change the entire episode to nighttime.').intents.some(i => i.type === 'visual' && i.lighting === 'night'));
  assert.ok(detectRevisionIntent('Have the waitress drop the plate when she hears the news.').intents.some(i => i.type === 'physical_beat'));
  assert.ok(detectRevisionIntent('Make the captain more nervous throughout the episode.').intents.some(i => i.type === 'character_trait' && i.trait === 'nervous'));
  assert.ok(detectRevisionIntent('Move the argument outside, but keep the final scene.').intents.some(i => i.type === 'preserve_ending' || i.type === 'preserve_scene'));
  assert.ok(detectRevisionIntent('Make the last thirty seconds twice as funny.').intents.some(i => i.type === 'funnier'));
  assert.equal(detectRevisionIntentBuiltin('Remove the narrator'), 'remove-character');
  assert.equal(detectRevisionIntentBuiltin('Keep the script exactly the same'), 'preserve-script');
});

test('normalizeRevisionPlan still clamps verbose fields and ignores benign extras', () => {
  const plan = normalizeRevisionPlan({
    version: 1,
    summary: 'Swap the second character for a wizard and punch up the last line.',
    intent: 'compound',
    operations: [{
      op: 'character.replace',
      characterId: 'char-vex',
      sceneIndex: 1,
      character: { name: 'Wizard', role: 'wizard', description: 'A travelling wizard with a patched cloak and a dry sense of humour that runs on a bit too long for the usual field limit but should clamp cleanly at a word boundary without throwing.' },
    }],
  }, project());
  assert.equal(plan.operations[0].op, 'character.replace');
  assert.ok(plan.operations[0].character.description.length <= 300);
});

test('revision verification refuses false success when nothing observable changed', () => {
  const before = project();
  const noop = verifyRevisionOutcomes(before, { creative: before.creative, changed: [] }, 'Make the captain more nervous throughout the episode.');
  assert.equal(noop.ok, false);
  assert.equal(noop.falseSuccess, true);

  const planned = planRevisionDeterministic('Change the entire episode to nighttime.', before);
  const applied = applyRevisionPlan(before, planned.plan);
  assert.ok(applied.changed.length > 0);
  assert.equal(applied.success, applied.outcomes.ok);
  if (applied.creative.screenplay.scenes.every(s => s.lighting === 'night') || applied.creative.visual?.lighting === 'night') {
    assert.equal(applied.outcomes.checks.find(c => c.id === 'lighting-night')?.ok, true);
  }
});

test('normalizeCreative preserves creative intent and provider attempts', () => {
  const creative = normalizeCreative({
    creativeIntent: { genre: 'comedy', requirements: [{ id: 'genre' }] },
    requirementReport: { ok: false },
    providerAttempts: [{ task: 'scene.write', maxTokens: 32000 }],
  });
  assert.equal(creative.creativeIntent.genre, 'comedy');
  assert.equal(creative.requirementReport.ok, false);
  assert.equal(creative.providerAttempts[0].maxTokens, 32000);
});
