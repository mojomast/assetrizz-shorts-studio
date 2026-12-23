// Wave 4 live gaps on c16d54c: AssetRizz location/prop resolution, Swarm
// spokenTurns assembly, Brief A duration trim, and vision evidence / z-order.
import test from 'node:test';
import assert from 'node:assert/strict';

import { mapLocation } from '../lib/conversation-contract.mjs';
import { resolveLocation } from '../lib/conv-scene.mjs';
import { identifyResourceRequests } from '../lib/swarm/asset-director.mjs';
import { searchAssets } from '../lib/assetrizz/search.mjs';
import { PINNED_ASSETRIZZ_COMMIT, resolveAssetRoots } from '../lib/assetrizz/availability.mjs';
import { coerceScreenplayTurns, compileScreenplayToEpisode } from '../lib/canonical-screenplay.mjs';
import { assemblePlayableEpisode } from '../lib/swarm/assemble-episode.mjs';
import { repairScreenplay, reviewScreenplay } from '../lib/conv-writing.mjs';
import { normalizeWrittenScene } from '../server/conversation-engine.mjs';
import { validateVisionReviewEvidence } from '../lib/visual-critic.mjs';
import { createVisionReviewEvidence, verifyVisionEvidence } from '../lib/vision-provider.mjs';
import { planTargetedRepairs, applyTargetedRepairs } from '../lib/visual-repair-loop.mjs';
import { sanitizeEpisodeForFrame } from '../server/render.mjs';
import { CUE_LANES } from '../public/core/tv-art.mjs';

function fakeIndex(rows) {
  return {
    stats: () => ({ entryCount: rows.length }),
    getBySubject: (subject) => rows.filter(row => row.subject === subject || row.slug?.includes(subject)),
    ftsSearch: () => rows,
  };
}

test('scene and brief locations resolve garage, diner and hallway instead of studio', () => {
  assert.equal(mapLocation('studio', 'night shift in a roadside diner', 'studio'), 'restaurant');
  assert.equal(mapLocation('studio', 'two mechanics in a garage workshop', 'studio'), 'apartment');
  assert.equal(resolveLocation({ location: 'studio', title: 'Piles nine' }, {}, 'They argue in the apartment hallway after closing.'), 'apartment');
  assert.equal(resolveLocation({ location: 'diner', title: 'Piles nine' }, {}, 'studio comedy'), 'restaurant');
  assert.equal(resolveLocation({ title: 'Starship bridge' }), 'studio');
});

test('Asset Director queries concrete scene locations and prop nouns, never studio titles', () => {
  const requests = identifyResourceRequests(
    { brief: 'A 75s comedy in a garage, then a roadside diner, then an apartment hallway.' },
    [
      { id: 's1', title: 'Piles nine', location: 'studio', description: 'The garage workbench is covered in tools.', props: [] },
      { id: 's2', title: 'Counter', location: 'studio', setting: 'diner', lines: [{ action: 'sets down a coffee mug and a dinner plate' }] },
      { id: 's3', title: 'Door', location: 'hallway', props: [{ label: 'toolbox' }] },
    ],
  );
  const backgrounds = requests.filter(item => item.kind === 'background').map(item => item.subject);
  assert.deepEqual(backgrounds, ['garage workshop', 'roadside diner', 'apartment hallway']);
  const props = requests.filter(item => item.kind === 'prop' || item.kind === 'hand_prop').map(item => item.subject);
  assert.ok(props.includes('coffee mug') || props.includes('mug'));
  assert.ok(props.includes('dinner plate') || props.includes('plate'));
  assert.ok(props.includes('toolbox'));
});

test('prop search excludes background plates and the AssetRizz pin is the requested commit', () => {
  const rows = [
    { slug: 'cozy_cartoon/backgrounds/scene/coffee_shop_counter', subject: 'coffee_shop_counter', category: 'backgrounds', subcategory: 'scene', style_pack: 'cozy_cartoon', width: 1280, height: 720, tags: ['coffee'] },
    { slug: 'cozy_cartoon/props/tabletop/coffee_mug', subject: 'coffee_mug', category: 'props', subcategory: 'tabletop', style_pack: 'cozy_cartoon', width: 256, height: 256, tags: ['mug', 'coffee'] },
  ];
  const hits = searchAssets(fakeIndex(rows), 'coffee mug', {
    categories: ['props', 'furniture'],
    excludeCategories: ['backgrounds'],
  }, { catalogInstalled: true });
  assert.ok(hits.matches.every(match => match.category !== 'backgrounds'));
  assert.equal(hits.matches[0]?.subject, 'coffee_mug');
  assert.equal(PINNED_ASSETRIZZ_COMMIT, 'c003e669d2322719620bd8e6c7e1aa1258bf4904');
  assert.equal(resolveAssetRoots({ pinnedCommit: PINNED_ASSETRIZZ_COMMIT }).pinnedCommit, PINNED_ASSETRIZZ_COMMIT);
});

test('Swarm assembly compiles spokenTurns and top-level dialogue with mapped actorIds', () => {
  const spoken = coerceScreenplayTurns({
    spokenTurns: [
      { speaker: 'Mara', text: 'The pie is still warm.' },
      { speaker: 'Ivo', text: 'Then we eat before the rush.' },
    ],
  });
  assert.equal(spoken.scenes[0].turns.length, 2);

  const compiled = compileScreenplayToEpisode({
    characters: [{ id: 'mara', name: 'Mara' }, { id: 'ivo', name: 'Ivo' }],
    dialogue: [
      { speaker: 'Mara', text: 'The pie is still warm.' },
      { speaker: 'Ivo', text: 'Then we eat before the rush.' },
    ],
  }, { actors: [{ id: 'mara', name: 'Mara' }, { id: 'ivo', name: 'Ivo' }] });
  assert.equal(compiled.lines.filter(line => !line.silent).length, 2);
  assert.equal(compiled.lines[0].actorId, 'mara');

  const assembled = assemblePlayableEpisode({
    productionId: 'prod-spoken',
    title: 'Diner rush',
    creativeBrief: 'Two cooks argue over the last pie in a neighborhood diner.',
    bible: {
      genre: 'comedy',
      characters: [{ id: 'mara', name: 'Mara' }, { id: 'ivo', name: 'Ivo' }],
      approvedScreenplay: {
        scenes: [{ id: 'scene-1', title: 'Counter', location: 'studio', spokenTurns: [
          { speaker: 'Mara', text: 'The pie is still warm.' },
          { speaker: 'Ivo', text: 'Then we eat before the rush.' },
        ] }],
      },
    },
    scenes: {},
  });
  assert.equal(assembled.lines.filter(line => !line.silent).length, 2);
  assert.equal(assembled.lines[0].actorId, 'mara');
  assert.equal(assembled.lines[1].actorId, 'ivo');
  assert.equal(assembled.stage.scenes[0].location, 'restaurant');
});

test('duration repair drops Light settles padding and lands Brief A inside tolerance', () => {
  const characters = [{ id: 'rae', name: 'Rae' }, { id: 'kit', name: 'Kit' }];
  const lines = [];
  for (let i = 0; i < 16; i++) {
    lines.push({
      speaker: i % 2 ? 'Kit' : 'Rae',
      text: `We still have to settle the restaurant ledger before anyone leaves tonight, line ${i + 1}.`,
      duration: 5.4,
      kind: 'dialogue',
    });
    lines.push({
      speaker: null, text: '', silent: true, kind: 'action', duration: 2.4,
      action: 'Light settles across the restaurant while the cast holds their marks.',
    });
  }
  const scenes = [{ id: 'scene-1', title: 'Service', location: 'restaurant', lighting: 'night', cast: ['Rae', 'Kit'], lines }];
  const before = reviewScreenplay({ scenes, characters, targetDuration: 75 });
  assert.ok(before.stats.durationSeconds > 100);
  const repaired = repairScreenplay({
    scenes, characters, targetDuration: 75, preserveAuthored: true, nonDestructive: true, mode: 'canonical',
  });
  const spoken = repaired.scenes.flatMap(scene => scene.lines).filter(line => String(line.text || '').trim());
  assert.equal(spoken.length, 16);
  assert.deepEqual(spoken.map(line => line.text), lines.filter(line => line.text).map(line => line.text));
  const after = reviewScreenplay({ scenes: repaired.scenes, characters, targetDuration: 75 });
  assert.equal(after.issues.some(issue => issue.code === 'duration_mismatch'), false, JSON.stringify({ stats: after.stats, issues: after.issues }));
  assert.ok(after.stats.durationSeconds <= 75 + Math.max(5, 75 * 0.15) + 0.05);
  assert.doesNotMatch(JSON.stringify(repaired.scenes), /Light settles across/);

  const normalized = normalizeWrittenScene({
    lines: [
      { speaker: 'rae', text: 'Keep the name on the ticket.', duration: 3 },
      { speaker: null, silent: true, action: 'A silent beat.', duration: 2 },
    ],
  }, { id: 's1', title: 'Diner', location: 'restaurant', lighting: 'night', cast: ['rae'], summary: '' }, {
    creative: { characters },
    brief: { raw: 'diner drama' },
    provider: { kind: 'model' },
  }, 12, { allowFixture: false });
  assert.doesNotMatch(JSON.stringify(normalized.lines), /Light settles across/);
});

test('validated vision evidence keeps requestHadImage and repaired mugs sit above counters', () => {
  const hash = 'a'.repeat(64);
  const evidence = createVisionReviewEvidence({
    evidenceId: 'ev-1',
    imageHash: hash,
    model: 'claude-haiku-5-5',
    provider: 'opencode-go',
    reviewPurpose: 'scene-composite',
    frameTimestamp: 1.2,
    structuredFindings: [{ defectType: 'floating_object', message: 'mug floats' }],
    requestHadImage: true,
    structuredResponse: true,
  });
  const checked = validateVisionReviewEvidence(evidence);
  assert.equal(checked.ok, true, checked.reason);
  assert.equal(checked.evidence.requestHadImage, true);
  assert.equal(verifyVisionEvidence({ ...evidence, ...checked.evidence, requestHadImage: checked.evidence.requestHadImage }).ok, true);

  const episode = {
    stage: {
      scenes: [{
        id: 's1',
        props: [
          { id: 'counter-1', kind: 'counter', x: 640, y: 590, z: 590 },
          { id: 'mug-1', kind: 'cup', label: 'mug', x: 700, y: 420, z: 420 },
        ],
        placements: [],
      }],
    },
  };
  const ops = planTargetedRepairs(episode, {
    findings: [{ id: 'visual.floating.mug-1', evidence: { sceneId: 's1', propId: 'mug-1', defectType: 'floating_object' } }],
  });
  const repaired = applyTargetedRepairs(episode, ops);
  const repairedEpisode = repaired.episode || repaired;
  const mug = repairedEpisode.stage.scenes[0].props.find(prop => prop.id === 'mug-1');
  const counter = repairedEpisode.stage.scenes[0].props.find(prop => prop.id === 'counter-1');
  assert.ok(mug.y >= 560);

  const framed = sanitizeEpisodeForFrame({
    title: 'Diner',
    cues: [{ type: 'lower-third', start: 0, duration: 2, title: 'Rae', detail: 'Cook', y: 440, height: 98 }],
    stage: repairedEpisode.stage,
  });
  assert.equal(framed.cues[0].y, 508);
  assert.equal(framed.cues[0].height, 36);
  assert.ok(CUE_LANES['lower-third'].y >= 508);
  assert.ok(CUE_LANES['lower-third'].y + CUE_LANES['lower-third'].height <= 546);
  const framedMug = framed.stage.scenes[0].props.find(prop => prop.id === 'mug-1');
  const framedCounter = framed.stage.scenes[0].props.find(prop => prop.id === 'counter-1');
  assert.ok((framedMug.z ?? framedMug.y) > (framedCounter.z ?? framedCounter.y));
});
