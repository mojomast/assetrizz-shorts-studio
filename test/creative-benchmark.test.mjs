// Independent creative evaluation suite. Sample episodes below are metric
// fixtures only. They are not benchmark stories, expected jokes, or quality
// targets for live production.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  BENCHMARK_BRIEFS,
  CANONICAL_BRIEF_IDS,
  CREATIVE_DIAGNOSTIC_IDS,
  CREATIVE_RUBRIC_DIMENSIONS,
  CREATIVE_RUBRIC_IDS,
  DURATION_IDS,
  DURATION_MATRIX,
  PRODUCTION_PATHS,
  computeCreativeDiagnostics,
  createBlindComparisonBundle,
  expandBriefMatrix,
  getBenchmarkBrief,
  loadHoldoutBriefs,
  saveBenchmarkArtifacts,
  unblindComparisonResults,
  validateRubricEvaluation,
} from '../lib/creative-benchmark.mjs';
import {
  diagnoseSwarmProduction,
  runSwarmBenchmark,
  validateBenchmarkReport,
} from '../lib/swarm/benchmark.mjs';

function words(text) {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

function silentComedyEpisode() {
  return {
    id: 'silent-fixture',
    title: 'Silent fixture',
    kind: 'comedy',
    cast: ['Ada', 'Bea'],
    lines: [
      { speaker: -1, actorId: null, text: '', duration: 2, silent: true, action: 'sets a cup on the counter', sceneId: 'scene-1', shot: 'wide' },
      { speaker: -1, actorId: null, text: '', duration: 3, silent: true, action: 'the machine rattles', sceneId: 'scene-1', shot: 'wide' },
      { speaker: -1, actorId: null, text: '', duration: 2.5, silent: true, action: 'looks at the other worker', sceneId: 'scene-1', shot: 'left' },
      { speaker: -1, actorId: null, text: '', duration: 1.5, silent: true, action: 'the cup tips', sceneId: 'scene-1', shot: 'right' },
    ],
    stage: {
      version: 1,
      actors: [{ id: 'ada', name: 'Ada' }, { id: 'bea', name: 'Bea' }],
      scenes: [{ id: 'scene-1', name: 'Counter', location: 'studio', placements: [], props: [{ id: 'cup', label: 'cup' }] }],
    },
  };
}

function sustainedDrama() {
  const lines = [
    { speaker: 'Ada', text: 'I kept the ledger because the night clerk asked me to wait until the last ferry had gone.', duration: 6, sceneId: 'scene-1' },
    { speaker: 'Bea', text: 'Then why is the second stamp dated after the timetable says the office closed?', duration: 5, sceneId: 'scene-1' },
    { speaker: 'Ada', text: 'Because someone rewrote the hour, and I need you to look at the ink before you decide I invented it.', duration: 7, sceneId: 'scene-1' },
    { speaker: 'Bea', text: 'Show me the page.', duration: 2, sceneId: 'scene-1' },
    { speaker: 'Ada', text: 'Here. The colon after the station code is still wet: look.', duration: 4, sceneId: 'scene-1' },
    { speaker: 'Bea', text: 'If that mark is real, the overnight entry cannot belong to the passenger who boarded at dusk.', duration: 6, sceneId: 'scene-2' },
    { speaker: 'Ada', text: 'Then we stay until the discrepancy is written down in both books.', duration: 4, sceneId: 'scene-2' },
  ];
  return {
    screenplay: {
      scenes: [
        { id: 'scene-1', title: 'Office', lines: lines.slice(0, 5).map(line => ({ ...line })) },
        { id: 'scene-2', title: 'Platform', lines: lines.slice(5).map(line => ({ ...line })) },
      ],
    },
    episode: {
      id: 'drama-fixture',
      title: 'Drama fixture',
      kind: 'talk',
      cast: ['Ada', 'Bea'],
      lines: lines.map(line => ({
        speaker: line.speaker === 'Ada' ? 0 : 1,
        actorId: line.speaker === 'Ada' ? 'ada' : 'bea',
        text: line.text,
        duration: line.duration,
        sceneId: line.sceneId,
        shot: 'auto',
      })),
    },
    characters: [{ id: 'ada', name: 'Ada' }, { id: 'bea', name: 'Bea' }],
  };
}

function completeRubric(overrides = {}) {
  const dimensions = {};
  for (const id of CREATIVE_RUBRIC_IDS) {
    dimensions[id] = {
      score: 3,
      reason: `${id} is supported by a specific observed beat.`,
      evidence: 'Scene 1, line 2: the reply addresses the previous turn.',
    };
  }
  return { dimensions: { ...dimensions, ...overrides } };
}

test('canonical briefs A–L exist with production constraints and no expected creative outputs', () => {
  assert.deepEqual(BENCHMARK_BRIEFS.map(brief => brief.id), [...CANONICAL_BRIEF_IDS]);
  assert.equal(BENCHMARK_BRIEFS.length, 12);
  const expected = {
    A: /two diner employees.*broken coffee machine.*physical business/i,
    B: /three siblings.*late father's garage.*apparently worthless object/i,
    C: /municipal meeting.*increasingly specific complaint.*personal feud/i,
    D: /overnight railway worker.*ticket.*historical timetable/i,
    E: /retro science-fiction submarine crew.*inspection officer/i,
    F: /mockumentary about a struggling local business/i,
    G: /documentary-style explanation of a verified real-world topic.*sources and visual examples/i,
    H: /talk-show host interviewing a difficult guest who persistently avoids answering/i,
    I: /silent visual comedy dependent entirely on prop placement, timing, and character reactions/i,
    J: /continuing episode using characters and consequences established in a previous production/i,
    K: /single-location production with five or more interacting actors/i,
    L: /multi-location production requiring persistent prop identity, lighting changes, and a meaningful visual reveal/i,
  };
  for (const brief of BENCHMARK_BRIEFS) {
    assert.match(brief.brief, expected[brief.id]);
    assert.ok(brief.constraints.length >= 2, brief.id);
    assert.deepEqual(brief.paths, ['sequential', 'swarm']);
    assert.equal(brief.expectedDialogue, undefined);
    assert.equal(brief.expectedJoke, undefined);
    assert.equal(brief.sampleStory, undefined);
    assert.equal(getBenchmarkBrief(brief.id).id, brief.id);
  }
  assert.equal(getBenchmarkBrief('I').silent, true);
  assert.equal(getBenchmarkBrief('J').requiresPreviousProduction, true);
});

test('duration matrix and dual path tags expand across the suite', () => {
  assert.deepEqual(DURATION_IDS, ['short_20_40s', 'standard_60_90s', 'multi_scene_120_180s']);
  assert.equal(DURATION_MATRIX.short_20_40s.minSeconds, 20);
  assert.equal(DURATION_MATRIX.short_20_40s.maxSeconds, 40);
  assert.equal(DURATION_MATRIX.standard_60_90s.minSeconds, 60);
  assert.equal(DURATION_MATRIX.standard_60_90s.maxSeconds, 90);
  assert.equal(DURATION_MATRIX.multi_scene_120_180s.minSeconds, 120);
  assert.equal(DURATION_MATRIX.multi_scene_120_180s.maxSeconds, 180);
  assert.deepEqual([...PRODUCTION_PATHS], ['sequential', 'swarm']);
  const matrix = expandBriefMatrix();
  assert.equal(matrix.length, 12 * 3 * 2);
  assert.ok(matrix.every(row => PRODUCTION_PATHS.includes(row.path)));
  assert.ok(matrix.every(row => DURATION_IDS.includes(row.durationId)));
  assert.ok(matrix.some(row => row.briefId === 'A' && row.path === 'swarm' && row.durationId === 'short_20_40s'));
});

test('holdout loader reads unseen briefs from JSON outside the core suite', () => {
  const dir = mkdtempSync(join(tmpdir(), 'holdout-briefs-'));
  try {
    const file = join(dir, 'holdout.json');
    writeFileSync(file, JSON.stringify({
      briefs: [
        {
          id: 'HOLD-NIGHT-BUS',
          title: 'Night bus holdout',
          brief: 'A night-bus driver and a dispatcher reconcile a missing fare bag before the depot audit.',
          constraints: ['Keep the fare bag as a persistent prop.'],
        },
      ],
    }));
    const loaded = loadHoldoutBriefs(file);
    assert.equal(loaded.briefs.length, 1);
    assert.equal(loaded.briefs[0].id, 'HOLD-NIGHT-BUS');
    assert.equal(loaded.briefs[0].holdout, true);
    assert.deepEqual(loaded.briefs[0].paths, ['sequential', 'swarm']);
    assert.equal(loaded.matrix.length, 1 * 3 * 2);
    assert.throws(() => loadHoldoutBriefs({ briefs: [{ id: 'A', brief: 'collision' }] }), /collides/);
    assert.throws(() => loadHoldoutBriefs('{'), /could not be parsed/);
    assert.throws(() => loadHoldoutBriefs({ briefs: [] }), /non-empty/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('computeCreativeDiagnostics measures silent comedy with zero spoken lines', () => {
  const episode = silentComedyEpisode();
  const diagnostics = computeCreativeDiagnostics({
    episode,
    screenplay: {
      scenes: [{
        id: 'scene-1',
        lines: episode.lines.map(line => ({ speaker: null, text: '', duration: line.duration, silent: true, action: line.action })),
      }],
    },
  });
  for (const id of CREATIVE_DIAGNOSTIC_IDS) {
    assert.ok(diagnostics[id], `missing diagnostic ${id}`);
    assert.ok(diagnostics.metrics[id], `missing metrics.${id}`);
  }
  assert.equal(diagnostics.diagnosticOnly, true);
  assert.equal(diagnostics.qualityScore, null);
  assert.equal(diagnostics.spokenLineCount, 0);
  assert.equal(diagnostics.silent, true);
  assert.equal(diagnostics.utteranceLengthDistribution.spokenCount, 0);
  assert.equal(diagnostics.utteranceLengthDistribution.mean, 0);
  assert.equal(diagnostics.utteranceLengthDistribution.shareAtMost6Words, 0);
  assert.equal(diagnostics.repeatedPhraseRate.rate, 0);
  assert.equal(diagnostics.consecutiveShortExchanges.consecutiveShortPairs, 0);
  assert.equal(diagnostics.speakerDistribution.spokenCount, 0);
  assert.equal(diagnostics.pauseDistribution.pauseCount, 4);
  assert.equal(diagnostics.pauseDistribution.min, 1.5);
  assert.equal(diagnostics.pauseDistribution.max, 3);
  assert.equal(diagnostics.shotDurationDistribution.count, 4);
  assert.equal(diagnostics.subtitleReadingSpeed.spokenCount, 0);
  assert.equal(diagnostics.subtitleReadingSpeed.exceeding20CpsShare, 0);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.authoredTurnCount, 0);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.turnSurvivalRate, 1);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.unavailable, true);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.claimedVisionReview, false);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.unavailable, true);
  assert.equal(diagnostics.voiceEnabled, false);
});

test('computeCreativeDiagnostics measures sustained-dialogue drama across all 11 metrics', () => {
  const drama = sustainedDrama();
  const spoken = drama.screenplay.scenes.flatMap(scene => scene.lines);
  const lengths = spoken.map(line => words(line.text));
  const diagnostics = computeCreativeDiagnostics({
    ...drama,
    outline: { scenes: [{ id: 'scene-1', summary: 'Office ledger' }, { id: 'ghost', summary: 'Unmentioned zeppelin hangar inventory' }] },
    visionEvidence: {
      reviewKind: 'deterministic-geometry',
      visionModelUsed: false,
      inspectedShots: 7,
      findings: [{ id: 'visual.overlap.ada.bea', severity: 'warning' }, { id: 'visual.ok', ok: true }],
    },
    repairs: [
      { issueId: 'pace', status: 'success' },
      { issueId: 'overlap', status: 'failed' },
      { issueId: 'crop', status: 'regression', regression: true },
    ],
  });

  const sorted = lengths.slice().sort((a, b) => a - b);
  assert.equal(diagnostics.spokenLineCount, 7);
  assert.equal(diagnostics.utteranceLengthDistribution.min, sorted[0]);
  assert.equal(diagnostics.utteranceLengthDistribution.max, sorted[sorted.length - 1]);
  assert.equal(diagnostics.utteranceLengthDistribution.shareAtMost6Words, Math.round((lengths.filter(n => n <= 6).length / 7) * 10000) / 10000);
  assert.equal(diagnostics.utteranceLengthDistribution.shareOver15Words, Math.round((lengths.filter(n => n > 15).length / 7) * 10000) / 10000);
  assert.ok(diagnostics.utteranceLengthDistribution.mean > 6);
  assert.ok(diagnostics.repeatedPhraseRate.ngramCount > 0);
  assert.equal(typeof diagnostics.repeatedPhraseRate.rate, 'number');
  assert.equal(diagnostics.consecutiveShortExchanges.spokenCount, 7);
  assert.equal(diagnostics.speakerDistribution.speakers.length, 2);
  assert.equal(diagnostics.speakerDistribution.speakers.find(row => row.speaker === 'Ada').count, 4);
  assert.equal(diagnostics.speakerDistribution.speakers.find(row => row.speaker === 'Bea').count, 3);
  assert.ok(diagnostics.speakerDistribution.gini >= 0);
  assert.ok(diagnostics.speakerDistribution.balance <= 1);
  assert.equal(diagnostics.pauseDistribution.pauseCount, 0);
  assert.equal(diagnostics.shotDurationDistribution.count, 7);
  assert.equal(diagnostics.shotDurationDistribution.min, 2);
  assert.equal(diagnostics.shotDurationDistribution.max, 7);
  assert.equal(diagnostics.subtitleReadingSpeed.spokenCount, 7);
  assert.equal(diagnostics.subtitleReadingSpeed.lines.length, 7);
  const wet = diagnostics.subtitleReadingSpeed.lines.find(row => row.characters === Array.from(spoken[4].text).length);
  assert.ok(wet);
  assert.equal(wet.cps, Math.round((Array.from(spoken[4].text).length / 4) * 10000) / 10000);
  assert.ok(diagnostics.unresolvedNarrativeDependencies.unresolved.some(item => item.kind === 'outline-beat-absent'));
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.turnSurvivalRate, 1);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.characterSurvivalRate, 1);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.colonTurnCount, 1);
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.colonPreservationRate, 1);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.inspectedShots, 7);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.defectCount, 1);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.defectsPerInspectedShot, Math.round((1 / 7) * 10000) / 10000);
  assert.equal(diagnostics.visualDefectsPerInspectedShot.claimedVisionReview, false);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.attempted, 3);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.succeeded, 1);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.failed, 1);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.regressions, 1);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.successRate, Math.round((1 / 3) * 10000) / 10000);
  assert.equal(diagnostics.repairSuccessAndRegressionRates.regressionRate, Math.round((1 / 3) * 10000) / 10000);
});

test('dialogue preservation detects dropped turns and lost colons', () => {
  const drama = sustainedDrama();
  const compiled = structuredClone(drama.episode);
  compiled.lines = compiled.lines.filter((_, index) => index !== 3);
  compiled.lines[3].text = compiled.lines[3].text.replace(':', '');
  const diagnostics = computeCreativeDiagnostics({
    screenplay: drama.screenplay,
    episode: compiled,
    characters: drama.characters,
  });
  assert.ok(diagnostics.dialoguePreservationThroughCompilation.turnSurvivalRate < 1);
  assert.ok(diagnostics.dialoguePreservationThroughCompilation.missingTurns.some(turn => turn.text === 'Show me the page.'));
  assert.equal(diagnostics.dialoguePreservationThroughCompilation.colonPreservationRate, 0);
});

test('validateRubricEvaluation rejects missing qualitative reasons and out-of-range scores', () => {
  assert.equal(CREATIVE_RUBRIC_DIMENSIONS.length, 15);
  assert.equal(CREATIVE_RUBRIC_IDS.length, 15);
  for (const dimension of CREATIVE_RUBRIC_DIMENSIONS) {
    assert.deepEqual(Object.keys(dimension.scale), ['1', '2', '3', '4', '5']);
  }
  const ok = validateRubricEvaluation(completeRubric());
  assert.equal(ok.ok, true, ok.errors.join('; '));

  const missingReason = completeRubric({
    pacing: { score: 3, reason: '', evidence: 'Scene 2, line 1: the hold lasts two seconds.' },
  });
  const missingReasonResult = validateRubricEvaluation(missingReason);
  assert.equal(missingReasonResult.ok, false);
  assert.ok(missingReasonResult.errors.some(error => /pacing is missing a qualitative reason/.test(error)));

  const missingEvidence = completeRubric({
    continuity: { score: 4, reason: 'The prop stays the same cup.', evidence: '' },
  });
  const missingEvidenceResult = validateRubricEvaluation(missingEvidence);
  assert.equal(missingEvidenceResult.ok, false);
  assert.ok(missingEvidenceResult.errors.some(error => /continuity is missing specific scene\/line evidence/.test(error)));

  const outOfRange = completeRubric({
    originality: { score: 6, reason: 'Too high.', evidence: 'Scene 1, line 1.' },
  });
  assert.equal(validateRubricEvaluation(outOfRange).ok, false);
  assert.ok(validateRubricEvaluation(outOfRange).errors.some(error => /originality score must be an integer from 1 to 5/.test(error)));

  const zero = completeRubric({
    performance: { score: 0, reason: 'Too low.', evidence: 'Scene 1, line 1.' },
  });
  assert.equal(validateRubricEvaluation(zero).ok, false);

  const missingDimension = completeRubric();
  delete missingDimension.dimensions.entertainmentValue;
  assert.equal(validateRubricEvaluation(missingDimension).ok, false);
});

test('createBlindComparisonBundle strips identifying labels and unblind maps scores back', () => {
  const dir = mkdtempSync(join(tmpdir(), 'blind-ab-'));
  try {
    const baseline = {
      briefId: 'B',
      productionId: 'prod-baseline-secret',
      projectId: 'proj-111',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:30:00.000Z',
      branch: 'cursor/secret-baseline-branch',
      model: 'secret-model',
      episode: sustainedDrama().episode,
      screenplay: sustainedDrama().screenplay,
    };
    const candidate = {
      briefId: 'B',
      productionId: 'prod-candidate-secret',
      createdAt: '2026-12-02T08:00:00.000Z',
      branchName: 'cursor/secret-candidate-branch',
      provider: 'hidden-provider',
      episode: silentComedyEpisode(),
    };
    const bundle = createBlindComparisonBundle({
      baseline,
      candidate,
      briefId: 'B',
      seed: 'fixed-seed-for-test',
      outDir: dir,
    });
    const packed = JSON.stringify(bundle.pack);
    assert.equal(bundle.pack.labels[0], 'Production X');
    assert.equal(bundle.pack.labels[1], 'Production Y');
    assert.doesNotMatch(packed, /prod-baseline-secret|prod-candidate-secret|proj-111/);
    assert.match(packed, /scene-1/);
    assert.doesNotMatch(packed, /2026-12-01T12:00:00.000Z|2026-12-02T08:00:00.000Z/);
    assert.doesNotMatch(packed, /cursor\/secret-baseline-branch|cursor\/secret-candidate-branch/);
    assert.doesNotMatch(packed, /secret-model|hidden-provider/);
    assert.doesNotMatch(packed, /"baseline"|"candidate"/);
    assert.equal(existsSync(join(dir, 'blind-key.json')), true);
    assert.equal(existsSync(join(dir, 'blind-pack', 'comparison.json')), true);
    const key = JSON.parse(readFileSync(join(dir, 'blind-key.json'), 'utf8'));
    assert.equal(key.seed, 'fixed-seed-for-test');
    assert.ok(['baseline', 'candidate'].includes(key.mapping['Production X']));
    assert.notEqual(key.mapping['Production X'], key.mapping['Production Y']);

    const again = createBlindComparisonBundle({ baseline, candidate, briefId: 'B', seed: 'fixed-seed-for-test' });
    assert.deepEqual(again.key.mapping, bundle.key.mapping);

    const blindScores = {
      scores: {
        'Production X': { entertainmentValue: { score: 4, reason: 'Held attention.', evidence: 'Scene 1, line 1.' } },
        'Production Y': { entertainmentValue: { score: 2, reason: 'Drifted.', evidence: 'Scene 2, line 3.' } },
      },
    };
    const unblinded = unblindComparisonResults(blindScores, key);
    assert.equal(unblinded[key.mapping['Production X']].entertainmentValue.score, 4);
    assert.equal(unblinded[key.mapping['Production Y']].entertainmentValue.score, 2);
    assert.ok(unblinded.baseline);
    assert.ok(unblinded.candidate);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('saveBenchmarkArtifacts retains the full artifact set and marks fixture provenance', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bench-artifacts-'));
  try {
    const drama = sustainedDrama();
    const diagnostics = computeCreativeDiagnostics(drama);
    const saved = saveBenchmarkArtifacts(dir, {
      brief: getBenchmarkBrief('D'),
      outline: { scenes: [{ id: 'scene-1' }] },
      rawScreenplay: drama.screenplay,
      revisedScreenplay: drama.screenplay,
      compiledScreenplay: drama.episode,
      previewFrames: [{ name: 'shot-001.png', bytes: Buffer.from('png') }],
      visionEvidence: {
        present: false,
        visionModelUsed: false,
        claimedVisionReview: false,
        reason: 'No vision review was performed. Evidence was not fabricated.',
      },
      appliedRepairs: { repairs: [] },
      diagnostics,
      costsAndTiming: { wallTimeMs: 12, voiceEnabled: false },
      provenance: {
        live: false,
        fixture: true,
        kind: 'fixture',
        claimedLiveProduction: false,
        voiceEnabled: false,
        disclaimer: 'Fixture, mock, or offline diagnostic output. This is not a successful live production.',
      },
    });
    for (const name of [
      'brief.json', 'outline.json', 'raw-screenplay.json', 'revised-screenplay.json',
      'compiled-screenplay.json', 'vision-evidence.json', 'applied-repairs.json',
      'diagnostics.json', 'costs-and-timing.json', 'provenance.json',
    ]) {
      assert.equal(existsSync(join(dir, name)), true, name);
    }
    assert.equal(existsSync(join(dir, 'preview-frames', 'shot-001.png')), true);
    assert.equal(existsSync(join(dir, 'episode.mp4')), false);
    const provenance = JSON.parse(readFileSync(join(dir, 'provenance.json'), 'utf8'));
    assert.equal(provenance.live, false);
    assert.equal(provenance.fixture, true);
    assert.equal(provenance.claimedLiveProduction, false);
    assert.match(provenance.disclaimer, /not a successful live production/);
    assert.equal(saved.provenance.voiceEnabled, false);
    assert.throws(() => saveBenchmarkArtifacts(dir, {
      provenance: { live: true, fixture: true, voiceEnabled: false },
    }), /cannot be both live and fixture/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('swarm benchmark helpers diagnose a production without breaking existing report validation', async () => {
  const drama = sustainedDrama();
  const diagnostics = diagnoseSwarmProduction({
    brief: 'fixture brief',
    bible: { characters: drama.characters, approvedScreenplay: drama.screenplay },
    episode: drama.episode,
  });
  assert.equal(diagnostics.spokenLineCount, 7);
  const report = await runSwarmBenchmark({
    brief: 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.',
    modes: [1],
    delayMs: 0,
    skipShowrunnerBaseline: true,
  });
  const check = validateBenchmarkReport(report);
  assert.equal(check.ok, true, check.errors.join('; '));
  assert.equal(report.live, false);
  assert.equal(report.runs[0].metrics.voiceEnabled, false);
});

test('CLI offline runner writes fixture-labelled artifacts for selected briefs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'creative-cli-'));
  try {
    const result = spawnSync(process.execPath, [
      'scripts/creative-benchmark.mjs',
      '--briefs', 'A,I',
      '--mode', 'sequential',
      '--offline',
      '--out', dir,
    ], { encoding: 'utf8', cwd: join(dirname(fileURLToPath(import.meta.url)), '..') });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const summary = JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8'));
    assert.equal(summary.live, false);
    assert.equal(summary.fixture, true);
    assert.equal(summary.voiceEnabled, false);
    assert.match(summary.disclaimer, /No live production is claimed/);
    const provenance = JSON.parse(readFileSync(join(dir, 'A-sequential-standard_60_90s', 'provenance.json'), 'utf8'));
    assert.equal(provenance.live, false);
    assert.equal(provenance.fixture, true);
    assert.equal(provenance.claimedLiveProduction, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
