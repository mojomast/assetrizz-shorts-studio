import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCanonicalScreenplay,
  normalizeCanonicalScreenplay,
  validateCanonicalScreenplay,
  compileScreenplayToEpisode,
  mapCompiledCuesToTurns,
  diffScreenplayRevisions,
  migrateLegacyScreenplay,
  reviseCanonicalScreenplay,
} from '../lib/canonical-screenplay.mjs';
import { assemblePlayableEpisode, episodeIsPlayable } from '../lib/swarm/assemble-episode.mjs';

const ACTORS = [
  { id: 'mara', name: 'Mara' },
  { id: 'jo', name: 'Jo' },
];

const LONG_DIALOGUE = [
  'Note: 11:47 is late, and the platform clock is still lying to us.',
  'I counted every lamp on this platform twice, then walked the timetable back to the dispatcher who swore the last train left at eleven.',
  'If we leave the brass lantern on the bench, the night porter will lock the gate and nobody on the last carriage will see the signal.',
  'Stay with me until the minute hand actually moves, because Rule one: never touch the espresso valve while the boiler is singing.',
].join(' ');

function productionWith(screenplay, scenes = {}, extra = {}) {
  return {
    productionId: extra.productionId || 'prod-canonical-assembly',
    title: extra.title || 'Canonical assembly',
    creativeBrief: extra.creativeBrief || 'Mara and Jo wait on the railway platform.',
    mode: extra.mode,
    bible: {
      genre: 'drama',
      lighting: extra.bibleLighting,
      characters: extra.characters || ACTORS,
      locations: extra.locations || [{ id: 'studio', name: 'Studio' }],
      props: extra.props || [{ id: 'lantern', label: 'brass lantern' }],
      approvedScreenplay: screenplay,
    },
    scenes,
    ...extra.production,
  };
}

test('canonical screenplay keeps stable ids, rich metadata, and untruncated dialogue', () => {
  const screenplay = createCanonicalScreenplay({
    title: 'Platform wait',
    characters: ACTORS,
    scenes: [{
      id: 'scene-platform',
      title: 'Platform',
      location: 'railway',
      sceneObjective: 'Hold the last train',
      characterState: { mara: { knowledge: ['the clock is wrong'], emotionalState: 'urgent' } },
      turns: [{
        turnId: 'turn-long',
        beatId: 'beat-hold',
        speaker: 'mara',
        kind: 'dialogue',
        text: LONG_DIALOGUE,
        protected: true,
        factualityTag: 'fiction',
        sourceRefs: [{ id: 'src-platform' }],
        performance: { emotion: 'nervous', tactic: 'warn', delivery: 'urgent', emphasis: ['11:47'], overlapsPrevious: false },
        revisions: [{ authorProvenance: 'human', note: 'locked line' }],
      }],
    }],
  });
  assert.equal(screenplay.scenes[0].sceneId, 'scene-platform');
  assert.equal(screenplay.scenes[0].turns[0].turnId, 'turn-long');
  assert.equal(screenplay.scenes[0].turns[0].beatId, 'beat-hold');
  assert.equal(screenplay.scenes[0].turns[0].characterId, 'mara');
  assert.equal(screenplay.characters[0].characterId, 'mara');
  assert.equal(screenplay.scenes[0].turns[0].text, LONG_DIALOGUE);
  assert.ok(screenplay.scenes[0].turns[0].text.length > 300);
  assert.equal(screenplay.scenes[0].turns[0].protected, true);
  assert.equal(screenplay.scenes[0].turns[0].factualityTag, 'fiction');
  assert.equal(screenplay.scenes[0].turns[0].performance.tactic, 'warn');
  assert.equal(validateCanonicalScreenplay(screenplay).ok, true);
});

test('sustained multi-sentence dialogue survives lossless with presentation cue splitting', () => {
  assert.ok(LONG_DIALOGUE.length > 300);
  const compiled = compileScreenplayToEpisode({
    characters: ACTORS,
    scenes: [{ id: 'scene-1', lines: [{ speaker: 'mara', text: LONG_DIALOGUE, turnId: 'turn-long' }] }],
  }, { actors: ACTORS });
  const authored = compiled.authoredTurns.find(turn => turn.turnId === 'turn-long');
  assert.equal(authored.text, LONG_DIALOGUE);
  const cueIds = compiled.cueMap.turnToCues['turn-long'];
  assert.ok(cueIds.length > 1, 'long turn should split into multiple presentation cues');
  for (const cueId of cueIds) {
    assert.equal(compiled.cueMap.cueToTurn[cueId], 'turn-long');
    const cue = compiled.subtitleCues.find(row => row.cueId === cueId);
    assert.ok(cue.text.length <= 84, `cue ${cueId} exceeded presentation length`);
    assert.ok(cue.duration <= 7);
  }
  const mapped = mapCompiledCuesToTurns(compiled);
  assert.deepEqual(mapped.cuesForTurn('turn-long'), cueIds);
  assert.equal(mapped.turnsForCue(cueIds[0]), 'turn-long');
  const reconstructed = cueIds.map(id => compiled.subtitleCues.find(cue => cue.cueId === id).text).join(' ');
  assert.equal(reconstructed, LONG_DIALOGUE);

  const assembled = assemblePlayableEpisode(productionWith({
    scenes: [{ id: 'scene-1', title: 'Platform', location: 'railway', lines: [{ speaker: 'mara', text: LONG_DIALOGUE }] }],
  }));
  const assembledTurn = assembled.authoredTurns.find(turn => turn.text === LONG_DIALOGUE);
  assert.ok(assembledTurn, 'assembled authoredTurns must keep the full dialogue');
  const assembledCues = assembled.cueMap.turnToCues[assembledTurn.turnId];
  assert.ok(assembledCues.length > 1);
  assert.equal(assembled.lines.filter(line => !line.silent).length, assembledCues.length);
  const spoken = assembled.lines.filter(line => !line.silent).map(line => line.text).join(' ');
  assert.equal(spoken, LONG_DIALOGUE);
  assert.equal(assembled.playable, true);
  assert.equal(episodeIsPlayable(assembled), true);
});

test('colons inside dialogue survive verbatim', () => {
  const text = 'Note: 11:47 is late.';
  const compiled = compileScreenplayToEpisode({
    scenes: [{ id: 'scene-1', lines: [{ speaker: 'mara', text }] }],
  }, { actors: ACTORS });
  assert.equal(compiled.authoredTurns[0].text, text);
  assert.equal(compiled.lines[0].text, text);

  const assembled = assemblePlayableEpisode(productionWith({
    scenes: [{ id: 'scene-1', lines: [{ speaker: 'mara', text: 'Rule one: never touch the espresso valve.' }] }],
  }));
  assert.equal(assembled.authoredTurns[0].text, 'Rule one: never touch the espresso valve.');
  assert.equal(assembled.lines[0].text, 'Rule one: never touch the espresso valve.');
});

test('silent actions stay silent and never become placeholder speech', () => {
  const compiled = compileScreenplayToEpisode({
    scenes: [{
      id: 'scene-1',
      lines: [
        { speaker: 'mara', kind: 'silent_action', silent: true, action: 'Mara lifts the lantern.', text: '' },
        { speaker: 'jo', text: 'I see it.' },
      ],
    }],
  }, { actors: ACTORS });
  assert.equal(compiled.authoredTurns[0].kind, 'silent_action');
  assert.equal(compiled.authoredTurns[0].silent, true);
  assert.equal(compiled.lines[0].silent, true);
  assert.equal(compiled.lines[0].text, '');
  assert.doesNotMatch(compiled.lines[0].text, /speaks\./);

  const assembled = assemblePlayableEpisode(productionWith({
    scenes: [{
      id: 'scene-1',
      lines: [
        { speaker: 'mara', silent: true, kind: 'silent_action', action: 'Mara lifts the lantern.' },
        { speaker: 'jo', text: 'I see it.' },
      ],
    }],
  }));
  assert.equal(assembled.lines[0].silent, true);
  assert.equal(assembled.lines[0].text, '');
  assert.equal(assembled.lines.some(line => /speaks\.|opens the scene\.|begins\./.test(line.text)), false);
});

test('unknown speaker IDs are never silently reassigned to another actor', () => {
  const compiled = compileScreenplayToEpisode({
    scenes: [{ id: 'scene-1', lines: [{ speaker: 'ghost-writer', text: 'Keep the original speaker.' }] }],
  }, { actors: ACTORS });
  assert.equal(compiled.lines[0].unresolvedSpeaker, true);
  assert.equal(compiled.lines[0].originalSpeaker, 'ghost-writer');
  assert.equal(compiled.lines[0].actorId, null);
  assert.equal(compiled.diagnostics.unresolvedSpeakers[0].originalSpeaker, 'ghost-writer');

  const assembled = assemblePlayableEpisode(productionWith({
    scenes: [{ id: 'scene-1', lines: [{ speaker: 'ghost-writer', text: 'Keep the original speaker.' }] }],
  }));
  assert.equal(assembled.lines[0].actorId, null);
  assert.equal(assembled.lines[0].speaker, -1);
  assert.notEqual(assembled.lines[0].actorId, 'mara');
  assert.notEqual(assembled.lines[0].actorId, 'jo');
  assert.equal(assembled.assemblyDiagnostics.unresolvedSpeakers[0].originalSpeaker, 'ghost-writer');
});

test('protected dialogue survives compilation and revision', () => {
  const original = createCanonicalScreenplay({
    characters: ACTORS,
    scenes: [{
      id: 'scene-1',
      turns: [
        { turnId: 'turn-lock', speaker: 'mara', text: 'Note: 11:47 is late.', protected: true },
        { turnId: 'turn-free', speaker: 'jo', text: 'Then we wait.', protected: false },
      ],
    }],
  });
  const compiled = compileScreenplayToEpisode(original, { actors: ACTORS });
  assert.equal(compiled.authoredTurns[0].text, 'Note: 11:47 is late.');
  assert.equal(compiled.diagnostics.protectedTurnsPreserved[0].text, 'Note: 11:47 is late.');

  const revised = reviseCanonicalScreenplay(original, {
    authorProvenance: 'revision_pass',
    turns: [
      { turnId: 'turn-lock', text: 'This rewrite must not land.' },
      { turnId: 'turn-free', text: 'Then we hold the gate.' },
    ],
  });
  assert.equal(revised.scenes[0].turns[0].text, 'Note: 11:47 is late.');
  assert.equal(revised.scenes[0].turns[1].text, 'Then we hold the gate.');
  const diff = diffScreenplayRevisions(original, revised);
  assert.equal(diff.protectedViolations.length, 0);
  assert.equal(diff.changed.some(row => row.turnId === 'turn-free'), true);

  const assembled = assemblePlayableEpisode(productionWith({
    scenes: [{
      id: 'scene-1',
      lines: [{ speaker: 'mara', text: 'Note: 11:47 is late.', protected: true }],
    }],
  }));
  assert.equal(assembled.authoredTurns[0].text, 'Note: 11:47 is late.');
  assert.equal(assembled.assemblyDiagnostics.protectedTurnsPreserved[0].preserved, true);
});

test('approved specialist decisions change assembled output and provenance', () => {
  const screenplay = {
    scenes: [
      { id: 'scene-1', title: 'Cafe', location: 'cafe', lines: [{ speaker: 'mara', text: 'We start here.' }] },
      { id: 'scene-2', title: 'Platform', location: 'railway', lines: [{ speaker: 'jo', text: 'Now we move.' }] },
    ],
  };
  const baseline = assemblePlayableEpisode(productionWith(screenplay, {
    'scene-1': {},
    'scene-2': {},
  }));
  assert.equal(baseline.stage.scenes[0].location, 'cafe');
  assert.equal(baseline.stage.scenes[1].location, 'railway');
  assert.equal(baseline.assemblyDiagnostics.provenance['scene-1'].location, 'specialist');
  assert.equal(baseline.assemblyDiagnostics.provenance['scene-1'].lighting, 'default_fallback');
  assert.equal(baseline.assemblyDiagnostics.provenance['scene-1'].blocking, 'default_fallback');

  const specialised = assemblePlayableEpisode(productionWith(screenplay, {
    'scene-1': {
      location: 'library',
      lighting: 'night',
      background: 'library',
      cast: ['mara', 'jo'],
      blocking: {
        placements: [
          { actorId: 'mara', x: 240, y: 540, scale: 1.1, facing: 'right' },
          { actorId: 'jo', x: 980, y: 550, scale: 0.95, facing: 'left' },
        ],
      },
      props: [{ id: 'ledger', label: 'night ledger', x: 700, y: 500, scale: 1.2 }],
      transforms: { ledger: { x: 710, y: 505, scale: 1.25 } },
      cameraPlan: { shots: [{ type: 'wide', zoom: 1.05, focus: ['mara'] }, { type: 'left', zoom: 1.9, focus: ['jo'] }] },
      motionTracks: [{ characterId: 'mara', clip: 'walk' }, { characterId: 'jo', clip: 'wave' }],
      performance: { mara: { emotion: 'suspicious' } },
      timing: { durations: [4] },
      graphics: { titles: [{ text: 'Night desk' }] },
      soundCues: [{ recipe: 'amb_studio_room', kind: 'ambience' }],
    },
    'scene-2': {
      location: 'submarine',
      lighting: 'dusk',
      blocking: { positions: [{ characterId: 'mara', x: 0.2, y: 560 }, { characterId: 'jo', mark: 'right' }] },
      cameraPlan: { shots: [{ type: 'wide', zoom: 1.1 }] },
    },
  }));

  assert.equal(specialised.stage.scenes[0].location, 'library');
  assert.equal(specialised.stage.scenes[0].lighting, 'night');
  assert.equal(specialised.stage.scenes[1].location, 'submarine');
  assert.equal(specialised.stage.scenes[1].lighting, 'dusk');
  assert.notEqual(specialised.stage.scenes[0].location, baseline.stage.scenes[0].location);
  assert.notEqual(specialised.stage.scenes[0].lighting, baseline.stage.scenes[0].lighting);
  assert.equal(specialised.stage.scenes[0].placements[0].x, 240);
  assert.equal(specialised.stage.scenes[0].placements[1].x, 980);
  assert.notDeepEqual(specialised.stage.scenes[0].placements, baseline.stage.scenes[0].placements);
  assert.equal(specialised.stage.scenes[0].props[0].x, 710);
  assert.equal(specialised.stage.scenes[0].props[0].scale, 1.25);
  assert.notEqual(specialised.lines[0].zoom, baseline.lines[0].zoom);
  assert.equal(specialised.lines[0].shot, 'wide');
  assert.equal(specialised.lines[0].duration, 4);
  assert.equal(specialised.lines[0].performances.mara, 'walk');
  assert.equal(specialised.lines[0].direction.mara.emotion, 'suspicious');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].blocking, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].cameraPlan, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].lighting, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].props, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].location, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].motionTracks, 'specialist');
  assert.equal(specialised.assemblyDiagnostics.provenance['scene-1'].performance, 'specialist');
  assert.equal(baseline.assemblyDiagnostics.provenance['scene-1'].cameraPlan, 'default_fallback');
  assert.equal(specialised.graphics['scene-1'].titles[0].text, 'Night desk');
  assert.equal(specialised.voiceEnabled, false);
});

test('legacy projects migrate cleanly and empty live screenplays fail closed', () => {
  const legacy = {
    title: 'Legacy episode',
    scenes: [{
      id: 'scene-1',
      title: 'Studio',
      lines: [
        { speaker: 'mara', text: 'Mara: We still have the lantern.' },
        { speaker: 'jo', text: 'Then keep it lit.' },
      ],
    }],
  };
  const migrated = migrateLegacyScreenplay(legacy);
  assert.equal(migrated.migratedFrom, 'legacy');
  assert.equal(migrated.scenes[0].turns[0].text, 'Mara: We still have the lantern.');
  assert.equal(migrated.scenes[0].turns[0].characterId, 'mara');
  const normalized = normalizeCanonicalScreenplay(legacy);
  assert.equal(normalized.scenes[0].turns[1].text, 'Then keep it lit.');

  const assembled = assemblePlayableEpisode(productionWith(legacy));
  assert.equal(assembled.authoredTurns[0].text, 'Mara: We still have the lantern.');
  assert.equal(assembled.lines[0].text, 'Mara: We still have the lantern.');
  assert.equal(assembled.playable, true);

  assert.throws(
    () => assemblePlayableEpisode(productionWith({ scenes: [] })),
    error => error.code === 'empty_screenplay',
  );

  const fixture = assemblePlayableEpisode(productionWith({ scenes: [] }, {}, { mode: 'fixture' }));
  assert.equal(fixture.assemblyDiagnostics.fixtureFallback, true);
  assert.equal(fixture.lines[0].silent, true);
  assert.equal(fixture.lines.some(line => /speaks\.|opens the scene\.|begins\./.test(line.text || '')), false);
});
