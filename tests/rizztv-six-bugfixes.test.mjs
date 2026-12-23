// Regression coverage for the six live-demo bugs found on the combined
// PR #33 + PR #34 build (diner comedy + garage silent comedy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import { backgroundQueryForScene, bindEpisodeAssets } from '../lib/assetrizz/runtime.mjs';
import { resolveLocation } from '../lib/conv-scene.mjs';
import { mapLocation } from '../lib/conversation-contract.mjs';
import { locations } from '../lib/scenery-vocabulary.mjs';
import { resolveGenre, extractSfxCues } from '../lib/assetrizz-audio.mjs';
import { normalizeWrittenScene } from '../server/conversation-engine.mjs';
import { summaryBeats, silentBeatAction, isMissingOrGenericAction } from '../lib/silent-beats.mjs';

const ASSET_ROOT = process.env.ASSETRIZZ_ROOT || '/workspace/assetrizz';
const haveLibrary = existsSync(`${ASSET_ROOT}/assets/manifest.jsonl`) || existsSync(`${ASSET_ROOT}/manifest.jsonl`);

// 1. Background lookup
test('background query uses scene location/setting and brief, never the abstract scene title', () => {
  assert.equal(backgroundQueryForScene({ name: 'House Rules', location: 'restaurant' }, { title: 'Diner Coffee & the Last Slice of Pie' }), 'roadside diner');
  assert.equal(backgroundQueryForScene({ name: 'House Rules', location: 'restaurant' }, {}), 'restaurant');
  assert.equal(backgroundQueryForScene({ name: 'The Refill Gambit', location: 'restaurant' }, {}, { brief: 'Set: a roadside diner (roadside_diner)' }), 'roadside diner');
  assert.equal(backgroundQueryForScene({ name: 'Ceremony', location: 'garage' }, {}), 'garage workshop');
  assert.equal(backgroundQueryForScene({ name: 'Ceremony', location: 'apartment' }, { title: 'Garage Workshop: The Stubborn Machine' }), 'garage workshop');
  assert.equal(backgroundQueryForScene({ name: 'X', location: 'park' }, { title: 'diner' }), 'park');
  for (const q of [backgroundQueryForScene({ name: 'House Rules', location: 'restaurant' }, {}), backgroundQueryForScene({ name: 'Ceremony', location: 'garage' }, {})]) {
    assert.doesNotMatch(q, /House Rules|Ceremony|background/);
  }
});

test('bindEpisodeAssets resolves real AssetRizz scene plates for diner and garage', { skip: !haveLibrary && 'AssetRizz library not present' }, async () => {
  const prev = process.env.ASSETRIZZ_ROOT;
  if (!prev) process.env.ASSETRIZZ_ROOT = ASSET_ROOT;
  try {
    const diner = await bindEpisodeAssets({
      title: 'Diner Coffee & the Last Slice of Pie',
      stage: { scenes: [{ id: 'sc_01', name: 'House Rules', location: 'restaurant', props: [] }] },
    }, { allowRemote: false, stylePack: 'cozy_cartoon', brief: 'Set: a roadside diner (roadside_diner)' });
    const dinerBg = diner.studio.assetrizz.scenes.sc_01.background;
    assert.equal(dinerBg.source, 'assetrizz', JSON.stringify(dinerBg));
    assert.match(String(dinerBg.slug || dinerBg.provenance?.slug), /diner|restaurant/);

    const garage = await bindEpisodeAssets({
      title: 'Garage Workshop: The Stubborn Machine',
      stage: { scenes: [{ id: '1', name: 'Ceremony', location: 'garage', props: [] }] },
    }, { allowRemote: false, stylePack: 'cozy_cartoon' });
    const garageBg = garage.studio.assetrizz.scenes['1'].background;
    assert.equal(garageBg.source, 'assetrizz', JSON.stringify(garageBg));
    assert.match(String(garageBg.slug || garageBg.provenance?.slug), /garage_workshop|auto_repair_garage|mechanical_workshop/);
  } finally {
    if (!prev) delete process.env.ASSETRIZZ_ROOT;
  }
});

// 2. Garage location mapping
test('garage / workshop stay a first-class garage location instead of apartment', () => {
  assert.ok(locations.includes('garage'));
  assert.equal(resolveLocation({ location: 'garage' }), 'garage');
  assert.equal(resolveLocation({ location: 'garage_workshop' }), 'garage');
  assert.equal(resolveLocation({ setting: 'cluttered garage workshop' }), 'garage');
  assert.equal(resolveLocation({ title: 'Ceremony' }, {}, 'in a cluttered garage workshop (garage_workshop)'), 'garage');
  assert.equal(resolveLocation({ location: 'apartment' }), 'apartment');
  assert.equal(mapLocation('garage'), 'garage');
  assert.equal(mapLocation('workshop'), 'garage');
  assert.equal(mapLocation('garage_workshop'), 'garage');
  assert.equal(mapLocation('', 'a silent comedy in a garage workshop'), 'garage');
});

// 3. Music genre detection
test('diner talk comedy gets the sitcom score, interviews keep the interview bed', () => {
  assert.equal(resolveGenre({ title: 'Diner Coffee & the Last Slice of Pie', kind: 'talk', lines: [{ text: 'Refill?', speaker: 0 }] }), 'sitcom');
  assert.equal(resolveGenre({ title: 'Late Night Banter', kind: 'talk', lines: [{ text: 'Hi', speaker: 0 }] }), 'sitcom');
  assert.equal(resolveGenre({ title: 'Sitcom Comedy', kind: 'Talk', lines: [{ text: 'Hi', speaker: 0 }] }), 'sitcom');
  assert.equal(resolveGenre({ title: 'A Conversation', kind: 'talk', lines: [{ text: 'Hi', speaker: 0 }] }), 'sitcom');
  assert.equal(resolveGenre({ title: 'Interview with the Mayor', kind: 'talk', lines: [{ text: 'Welcome', speaker: 0 }] }), 'interview');
  assert.equal(resolveGenre({ title: 'Studio visit', kind: 'interview', lines: [{ text: 'Welcome', speaker: 0 }] }), 'interview');
});

test('silent visual comedy is detected from zero spoken lines or silent cues', () => {
  const silentLines = [{ speaker: null, text: '', silent: true, action: 'Wren hauls on the wrench.' }];
  assert.equal(resolveGenre({ title: 'Garage Workshop: The Stubborn Machine', kind: 'comedy', lines: silentLines }), 'silent_visual_comedy');
  assert.equal(resolveGenre({ title: 'The Stubborn Machine', kind: 'Sitcom', lines: silentLines }), 'silent_visual_comedy');
  assert.equal(resolveGenre({ title: 'A Silent Comedy', kind: 'drama', lines: [{ text: 'Hello', speaker: 0 }] }), 'silent_visual_comedy');
  assert.equal(resolveGenre({ title: 'Wordless Slapstick', kind: 'comedy', lines: [{ text: 'Hello', speaker: 0 }] }), 'silent_visual_comedy');
  assert.equal(resolveGenre({ title: 'Last Call at the Gilded Spoon', kind: 'comedy', lines: [{ text: 'Hi', speaker: 0 }] }), 'sitcom');
});

// 4 + 5. SFX matching
function dinerSfxEpisode() {
  const props = [{ id: 'prop-plate', kind: 'plate' }, { id: 'prop-box', kind: 'box' }, { id: 'prop-counter', kind: 'counter' }];
  return {
    title: 'Diner Coffee & the Last Slice of Pie',
    stage: { scenes: [{ id: 's1', name: 'House Rules', location: 'restaurant', props }] },
    lines: [
      { sceneId: 's1', speaker: 0, text: 'You look like a man who orders the usual.', duration: 2 },
      { sceneId: 's1', speaker: 1, text: 'The usual is a theory.', action: 'Dell pours coffee into Vera\'s mug.', duration: 2 },
      { sceneId: 's1', speaker: 0, text: 'Then let us test it.', duration: 2 },
      { sceneId: 's1', speaker: 1, text: 'Service!', action: 'Vera taps the diner bell twice.', duration: 2 },
      { sceneId: 's1', speaker: 0, text: 'Nobody rings that bell but me.', duration: 2 },
      { sceneId: 's1', speaker: 1, text: 'I rang it.', duration: 2 },
    ],
  };
}

test('SFX matching ignores static scene prop ids and does not repeat one cue on every line', () => {
  const cues = extractSfxCues(dinerSfxEpisode());
  const tags = cues.map(c => c.tag);
  assert.ok(!tags.includes('paper'), `paper from prop-box leaked: ${tags}`);
  assert.ok(tags.filter(t => t === 'clink').length <= 1, `clink spam: ${tags}`);
  // Lines with no sound business and no props in their text produce no prop cues.
  const quiet = extractSfxCues({
    stage: { scenes: [{ id: 's1', name: 'Plates and boxes', location: 'restaurant', props: [{ id: 'prop-plate' }, { id: 'prop-box' }, { id: 'prop-cup' }] }] },
    lines: [
      { sceneId: 's1', text: 'Good evening.', duration: 2 },
      { sceneId: 's1', text: 'Evening.', duration: 2 },
      { sceneId: 's1', text: 'Cold out.', duration: 2 },
    ],
  });
  assert.deepEqual(quiet.map(c => c.tag), ['whoosh']);
});

test('identical consecutive SFX cues are deduplicated', () => {
  const cues = extractSfxCues({
    stage: { scenes: [{ id: 's1', props: [] }] },
    lines: [
      { sceneId: 's1', action: 'A mug clinks.', duration: 2 },
      { sceneId: 's1', action: 'The mug clinks again.', duration: 2 },
      { sceneId: 's1', text: 'Pause.', duration: 2 },
      { sceneId: 's1', action: 'Another clink of the mug.', duration: 2 },
    ],
  });
  assert.deepEqual(cues.map(c => c.tag), ['clink', 'clink']);
  assert.ok(cues.every(c => !('lineIndex' in c)));
});

test('coffee pouring and diner bell have their own SFX rules', () => {
  const cues = extractSfxCues(dinerSfxEpisode());
  const pour = cues.find(c => c.tag === 'pour');
  const bell = cues.find(c => c.tag === 'bell');
  assert.ok(pour, JSON.stringify(cues));
  assert.equal(pour.kind, 'pour');
  assert.ok(bell, JSON.stringify(cues));
  assert.equal(bell.recipe, 'magic.pickup_chime');
});

// 6. Silent-scene filler
const PAYOFF = 'The whole collapse resolves in one continuous, readable chain: the falling toolbox kicks the loose wrench, the wrench clatters onto the flywheel lower rim and wedges as a lever, the last paint can drops off the top crate.';

test('silent beats without actions recover the scene-summary payoff instead of repeated filler', () => {
  const project = { provider: { kind: 'model' }, brief: { raw: 'silent garage comedy' }, creative: { characters: [{ id: 'wren', name: 'Wren' }, { id: 'pim', name: 'Pim' }] } };
  const outline = { id: '3', title: 'Betsy Starts', location: 'garage', lighting: 'dusk', cast: ['wren', 'pim'], summary: PAYOFF };
  const written = { scene: { id: '3', lines: Array.from({ length: 6 }, (_, i) => ({ speaker: null, text: '', silent: true, duration: 1.3, ...(i === 5 ? { description: 'Betsy coughs once and roars to life.' } : {}) })) } };
  const scene = normalizeWrittenScene(written, outline, project, 8, { sceneIndex: 2, sceneCount: 3 });
  const actions = scene.lines.map(l => l.action);
  assert.ok(actions.every(a => !/nudged into clearer view/.test(a)), JSON.stringify(actions));
  assert.equal(new Set(actions).size > 1, true, JSON.stringify(actions));
  assert.equal(actions[5], 'Betsy coughs once and roars to life.');
  assert.ok(actions.slice(0, 5).some(a => /toolbox|wrench|paint can|collapse/.test(a)), JSON.stringify(actions));
  assert.equal(scene.location, 'garage');
});

test('real silent action beats are preserved', () => {
  assert.equal(silentBeatAction('Wren grins and hauls.', { summary: PAYOFF }, 0, 'fallback'), 'Wren grins and hauls.');
  assert.equal(isMissingOrGenericAction('A practical object on the apartment set is nudged into clearer view.'), true);
  assert.equal(isMissingOrGenericAction('Pim tips the oil can.'), false);
  assert.ok(summaryBeats(PAYOFF).length >= 3);
  assert.equal(silentBeatAction('', {}, 0, 'fallback'), 'fallback');
});
