// Writers' Room, live-failure honesty, and bounded screenplay revision.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  executeSpecialist,
  fixturePayload,
  createFixtureProvider,
} from '../lib/swarm/specialists.mjs';
import { createSwarmRunner } from '../lib/swarm/runner.mjs';
import {
  WRITERS_ROOM_ROLES,
  REVIEWER_CRITERIA,
  validateReviewFinding,
  runWritersRoomReview,
  verifyRevisionImpact,
  RevisionBudgetController,
  integrateRevisions,
} from '../lib/writers-room.mjs';

const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';

function sampleScreenplay() {
  return {
    title: 'Lantern Watch',
    scenes: [
      {
        id: 'scene-01',
        title: 'Scene 1',
        location: 'restaurant',
        objective: 'Establish the promise',
        characters: ['mara', 'jo'],
        props: ['lantern'],
        lines: [
          { turnId: 'scene-01:turn-01', speaker: 'mara', text: 'We still have the lantern.', protected: true },
          { turnId: 'scene-01:turn-02', speaker: 'jo', text: 'Then keep it lit until the ferry leaves.' },
        ],
      },
      {
        id: 'scene-02',
        title: 'Scene 2',
        location: 'restaurant',
        objective: 'Complicate the promise',
        characters: ['mara', 'jo'],
        props: ['lantern'],
        lines: [
          { turnId: 'scene-02:turn-01', speaker: 'mara', text: 'The wick is shorter than it was.' },
          { turnId: 'scene-02:turn-02', speaker: 'jo', text: 'Then we stop wasting the flame on speeches.' },
        ],
      },
    ],
  };
}

function liveEmptyProvider() {
  return {
    kind: 'model',
    live: true,
    async complete() {
      return { text: '', json: null, usage: { inputTokens: 1, outputTokens: 0 } };
    },
  };
}

function livePassProvider(payload) {
  return {
    kind: 'model',
    live: true,
    async complete() {
      return { text: JSON.stringify(payload), json: payload, usage: { inputTokens: 2, outputTokens: 2 } };
    },
  };
}

test('writers room roles expose distinct craft criteria', () => {
  assert.deepEqual([...WRITERS_ROOM_ROLES], [
    'story_editor',
    'dialogue_editor',
    'character_continuity_editor',
    'comedy_writer',
    'genre_specialist',
    'pacing_editor',
    'audience_advocate',
  ]);
  const focuses = new Set(WRITERS_ROOM_ROLES.map(role => REVIEWER_CRITERIA[role].focus));
  assert.equal(focuses.size, WRITERS_ROOM_ROLES.length);
  for (const role of WRITERS_ROOM_ROLES) {
    assert.ok(REVIEWER_CRITERIA[role].instructions.length >= 4, role);
  }
});

test('validateReviewFinding accepts grounded findings and rejects vague notes', () => {
  const screenplay = sampleScreenplay();
  const good = validateReviewFinding({
    findingId: 'dlg-1',
    reviewerRole: 'dialogue_editor',
    artifactRef: { sceneId: 'scene-01', turnId: 'scene-01:turn-02' },
    problem: 'Turn scene-01:turn-02 restates the plan without a playable obstacle.',
    audienceImpact: 'The viewer hears agreement instead of a turn in the scene.',
    proposedCorrection: 'Give Jo a concrete objection that forces Mara to protect the lantern.',
    severity: 'major',
    confidence: 0.81,
  }, screenplay);
  assert.equal(good.ok, true);
  assert.equal(good.finding.artifactRef.turnId, 'scene-01:turn-02');

  const vague = validateReviewFinding({
    findingId: 'vague-1',
    reviewerRole: 'pacing_editor',
    problem: 'needs work',
    audienceImpact: 'bad',
    proposedCorrection: 'fix it',
    severity: 'major',
    confidence: 0.9,
  }, screenplay);
  assert.equal(vague.ok, false);
  assert.ok(vague.errors.some(err => /artifactRef|ungrounded|vague/i.test(err)));
});

test('live provider failure never injects fixture dialogue or synthetic pass verdicts', async () => {
  const bible = {
    brief: 'Mara and Jo wait.',
    characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
    sceneCount: 1,
    approvedScreenplay: sampleScreenplay(),
  };
  const provider = liveEmptyProvider();

  await assert.rejects(
    () => executeSpecialist('head_writer', {
      provider,
      bible,
      task: { taskId: 'write-screenplay', inputs: { sceneCount: 1 } },
      mode: 'live',
    }),
    err => err.liveFailure === true && err.role === 'head_writer' && !/lantern/i.test(String(err.message)),
  );

  await assert.rejects(
    () => executeSpecialist('script_editor', {
      provider,
      bible,
      task: { taskId: 'script-review' },
      mode: 'live',
    }),
    err => err.liveFailure === true && err.role === 'script_editor',
  );

  await assert.rejects(
    () => executeSpecialist('continuity_supervisor', {
      provider,
      bible,
      task: { taskId: 'continuity-pass' },
      mode: 'live',
    }),
    err => err.liveFailure === true && err.role === 'continuity_supervisor',
  );

  await assert.rejects(
    () => executeSpecialist('visual_reviewer', {
      provider: livePassProvider({ visualFindings: [], defects: [], verdict: 'pass' }),
      bible,
      task: { taskId: 'scene-01-visual-review', inputs: { sceneId: 'scene-01' } },
      mode: 'live',
    }),
    err => err.liveFailure === true && /VisionReviewEvidence|image|fabricated pass/i.test(err.message),
  );

  const fixture = await executeSpecialist('head_writer', {
    provider: createFixtureProvider({ delayMs: 0 }),
    bible,
    task: { taskId: 'write-screenplay', inputs: { sceneCount: 1 } },
    mode: 'fixture',
    providerMode: 'fixture',
  });
  assert.ok(fixture.payload.screenplay?.scenes?.length >= 1);
});

test('parallel Writers Room review produces grounded findings with exact scene and turn ids', async () => {
  const screenplay = sampleScreenplay();
  const review = await runWritersRoomReview({
    screenplay,
    bible: {
      brief: BRIEF,
      genre: 'comedy',
      tone: 'warm',
      characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
      protectedDialogue: ['We still have the lantern.'],
    },
    roles: [...WRITERS_ROOM_ROLES],
    mode: 'fixture',
    providerMode: 'fixture',
    reviewerFns: Object.fromEntries(WRITERS_ROOM_ROLES.map(role => [role, async () => ([{
      findingId: `${role}-scene-02`,
      reviewerRole: role,
      artifactRef: { sceneId: 'scene-02', turnId: 'scene-02:turn-01' },
      problem: `${role} found that scene-02:turn-01 does not change the lantern stakes.`,
      audienceImpact: 'The viewer cannot tell why the second scene exists.',
      proposedCorrection: 'Make Mara discover a specific threat to the wick in scene-02:turn-01.',
      severity: role === 'story_editor' ? 'major' : 'minor',
      confidence: 0.77,
    }])])),
  });
  assert.equal(review.status, 'completed');
  assert.equal(review.findings.length, WRITERS_ROOM_ROLES.length);
  for (const finding of review.findings) {
    const checked = validateReviewFinding(finding, screenplay);
    assert.equal(checked.ok, true, checked.errors.join('; '));
    assert.equal(finding.artifactRef.sceneId, 'scene-02');
    assert.equal(finding.artifactRef.turnId, 'scene-02:turn-01');
  }
});

test('verifyRevisionImpact rejects protected-dialogue and continuity regressions', () => {
  const original = sampleScreenplay();
  const accepted = [{
    findingId: 'dlg-2',
    reviewerRole: 'dialogue_editor',
    artifactRef: { sceneId: 'scene-02', turnId: 'scene-02:turn-02' },
    problem: 'Turn scene-02:turn-02 scolds speeches without naming the ferry deadline.',
    audienceImpact: 'The viewer loses the ticking clock.',
    proposedCorrection: 'Have Jo name the ferry deadline while shielding the wick.',
    severity: 'major',
    confidence: 0.8,
  }];

  const damaged = structuredClone(original);
  damaged.scenes[0].lines[0].text = 'We lost the lantern.';
  damaged.scenes[0].lines[0].protected = false;
  const protectedFail = verifyRevisionImpact(original, damaged, accepted, {
    protectedDialogue: ['We still have the lantern.'],
  });
  assert.equal(protectedFail.ok, false);
  assert.equal(protectedFail.reverted, true);
  assert.equal(protectedFail.screenplay.scenes[0].lines[0].text, 'We still have the lantern.');
  assert.ok(protectedFail.regressions.some(row => /protected dialogue/i.test(row)));

  const continuityBreak = structuredClone(original);
  continuityBreak.scenes[1].location = 'submarine';
  continuityBreak.scenes[1].props = [];
  continuityBreak.scenes[1].lines[1].text = 'Have Jo name the ferry deadline while shielding the wick.';
  const continuityFail = verifyRevisionImpact(original, continuityBreak, accepted);
  assert.equal(continuityFail.ok, false);
  assert.ok(continuityFail.regressions.some(row => /continuity/i.test(row)));

  const repaired = structuredClone(original);
  repaired.scenes[1].lines[1].text = 'Have Jo name the ferry deadline while shielding the wick.';
  const ok = verifyRevisionImpact(original, repaired, accepted);
  assert.equal(ok.ok, true);
  assert.equal(ok.reverted, false);
  assert.ok(ok.diff.changed);
  assert.deepEqual(ok.repaired, ['dlg-2']);
});

test('revision budget stops at max rounds, zero blocking findings, and diminishing returns', () => {
  const budget = new RevisionBudgetController({ maxRounds: 2, minImprovement: 0.2 });
  const blocking = [{ severity: 'critical' }, { severity: 'major' }];
  assert.equal(budget.canRevise(blocking), true);
  budget.recordRound({ findingsBefore: blocking, findingsAfter: [{ severity: 'major' }, { severity: 'minor' }] });
  assert.equal(budget.canRevise([{ severity: 'major' }]), true);
  budget.recordRound({ findingsBefore: [{ severity: 'major' }], findingsAfter: [{ severity: 'major' }] });
  assert.equal(budget.snapshot().reason, 'max_rounds');
  assert.equal(budget.canRevise([{ severity: 'critical' }]), false);

  const early = new RevisionBudgetController({ maxRounds: 3, minImprovement: 0.2 });
  early.recordRound({
    findingsBefore: [{ severity: 'critical' }],
    findingsAfter: [],
  });
  assert.equal(early.snapshot().reason, 'no_blocking_findings');
  assert.equal(early.canRevise([]), false);

  const diminish = new RevisionBudgetController({ maxRounds: 3, minImprovement: 0.5 });
  diminish.recordRound({
    findingsBefore: [{ severity: 'major' }, { severity: 'minor' }],
    findingsAfter: [{ severity: 'major' }],
  });
  assert.equal(diminish.snapshot().reason, 'diminishing_returns');
  assert.equal(diminish.canRevise([{ severity: 'major' }]), false);
});

test('integrateRevisions keeps one screenplay and reverts a damaging rewrite', async () => {
  const original = sampleScreenplay();
  const findings = [{
    findingId: 'story-1',
    reviewerRole: 'story_editor',
    artifactRef: { sceneId: 'scene-02', turnId: 'scene-02:turn-01' },
    problem: 'Turn scene-02:turn-01 notices the wick but never forces a choice.',
    audienceImpact: 'The middle of the episode stalls.',
    proposedCorrection: 'Force Mara to choose between hiding the lantern and signaling the ferry.',
    severity: 'critical',
    confidence: 0.9,
  }];
  const damaged = await integrateRevisions({
    screenplay: original,
    acceptedFindings: findings,
    mode: 'fixture',
    revise: async () => {
      const next = structuredClone(original);
      next.scenes[0].lines[0].text = 'A different unprotected line.';
      return next;
    },
    bible: { protectedDialogue: ['We still have the lantern.'] },
  });
  assert.equal(damaged.revised, false);
  assert.equal(damaged.screenplay.scenes[0].lines[0].text, 'We still have the lantern.');
});

test('runner executes review, verified head-writer revision, and downstream tasks see the revised screenplay', async () => {
  const screenplay = sampleScreenplay();
  const revisedLine = 'Force Mara to choose between hiding the lantern and signaling the ferry.';
  let headWriterCalls = 0;
  const provider = {
    kind: 'mock',
    live: false,
    async complete(request) {
      if (request.role === 'head_writer') {
        headWriterCalls += 1;
        const accepted = request.revisionIntent?.acceptedFindings || request.inputs?.acceptedFindings || [];
        if (accepted.length) {
          const next = structuredClone(screenplay);
          next.scenes[1].lines[0].text = revisedLine;
          return {
            json: {
              screenplay: next,
              sceneObjectives: next.scenes.map(scene => ({ sceneId: scene.id, objective: scene.objective })),
              dialogue: next.scenes.flatMap(scene => scene.lines),
              sceneBreakdown: next.scenes.map(scene => ({
                sceneId: scene.id, location: scene.location, characters: scene.characters, props: scene.props,
              })),
            },
            usage: { inputTokens: 4, outputTokens: 4 },
          };
        }
        return {
          json: {
            screenplay,
            sceneObjectives: screenplay.scenes.map(scene => ({ sceneId: scene.id, objective: scene.objective })),
            dialogue: screenplay.scenes.flatMap(scene => scene.lines),
            sceneBreakdown: screenplay.scenes.map(scene => ({
              sceneId: scene.id, location: scene.location, characters: scene.characters, props: scene.props,
            })),
          },
          usage: { inputTokens: 4, outputTokens: 4 },
        };
      }
      if (request.role === 'script_editor') {
        const alreadyRevised = JSON.stringify(request.screenplay || request.slice?.approvedScreenplay || {}).includes(revisedLine);
        return {
          json: {
            reviewFindings: alreadyRevised ? [] : [{
              findingId: 'script-1',
              reviewerRole: 'script_editor',
              artifactRef: { sceneId: 'scene-02', turnId: 'scene-02:turn-01' },
              problem: 'Turn scene-02:turn-01 notices the wick but never forces a choice.',
              audienceImpact: 'The middle of the episode stalls.',
              proposedCorrection: revisedLine,
              severity: 'critical',
              confidence: 0.92,
            }],
            pacingNotes: alreadyRevised ? 'The revised turn now forces a choice.' : 'Scene 2 needs a turn.',
          },
          usage: { inputTokens: 3, outputTokens: 3 },
        };
      }
      const payload = fixturePayload(request.role, request);
      return { json: payload, text: JSON.stringify(payload), usage: { inputTokens: 1, outputTokens: 1 } };
    },
  };

  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 3,
    delayMs: 0,
    provider,
  });
  const production = await runner.startProduction(BRIEF, {
    productionId: 'prod-writers-room-loop',
    profile: { name: 'balanced', concurrency: 3 },
  });
  assert.equal(production.status, 'completed');
  assert.ok(headWriterCalls >= 2, `expected a revision call, got ${headWriterCalls}`);
  assert.equal(production.bible.approvedScreenplay.scenes[1].lines[0].text, revisedLine);
  assert.ok(production.tasks.some(task => task.taskId.startsWith('screenplay-revision-')));
  assert.ok(production.writersRoom?.revisions?.length >= 1);
  assert.equal(production.writersRoom.revisions[0].verification.ok, true);
  const revisionTask = production.tasks.find(task => task.taskId.startsWith('screenplay-revision-'));
  assert.ok(revisionTask?.endedAt);
  // Scene work runs beside the review. The scene a finding changed is checked
  // and approved again after the revision, other scenes keep their first pass,
  // and the episode is only assembled once the review is closed.
  const task = id => production.tasks.find(item => item.taskId === id);
  assert.ok(task('scene-02-approved').startedAt >= revisionTask.endedAt, 'the revised scene was approved before its revision');
  assert.equal(task('scene-01-blocking').attempts, 1);
  assert.ok(task('assemble-episode').startedAt >= task('script-review').endedAt, 'the episode was released before the review closed');
  assert.ok(production.episode.lines.some(line => revisedLine.includes(line.text) && line.sceneId === 'scene-02'));
  const events = runner.journal.all().filter(event => event.productionId === 'prod-writers-room-loop');
  assert.ok(events.some(event => event.type === 'review.started'));
  assert.ok(events.some(event => event.type === 'repair.completed'));
  const blockingSlice = production.artifacts['scene-01-blocking'];
  assert.ok(blockingSlice);
  assert.match(JSON.stringify(production.bible.approvedScreenplay), /signaling the ferry/);
});

test('live runner specialist failure is journaled and does not complete with fixture dialogue', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 2,
    delayMs: 0,
    provider: liveEmptyProvider(),
  });
  const production = await runner.startProduction('A short mystery where Mara and Jo find a brass ticket at the railway station.', {
    productionId: 'prod-live-fail',
    profile: { name: 'balanced', dag: 'coalesced' },
  });
  assert.equal(production.status, 'failed');
  const writer = production.tasks.find(task => task.taskId === 'write-screenplay' || task.role === 'head_writer');
  if (writer) assert.notEqual(writer.status, 'completed');
  const screenplayText = JSON.stringify(production.bible.approvedScreenplay || {});
  assert.equal(/We still have the/.test(screenplayText), false);
  const events = runner.journal.all().filter(event => event.productionId === 'prod-live-fail');
  assert.ok(events.some(event => event.type === 'task.failed' && event.liveFailure === true));
});
