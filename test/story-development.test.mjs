import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createStoryBible, validateStoryBible,
  createCausalOutline, validateCausalOutline,
  createNarrativeTracker, recordSetup, recordPayoff, auditNarrativeDependencies,
  recordCharacterKnowledge, recordCharacterAssertion,
  selectDraftingStrategy, buildSequenceContextHandoff,
} from '../lib/story-development.mjs';
import { createShowrunner } from '../server/showrunner-engine.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';

function validBible(overrides = {}) {
  return createStoryBible({
    centralQuestion: 'Whether the night clerk will admit the till is short before the audit.',
    audienceHook: 'A missing cash bag turns a quiet overnight shift into a public test of trust.',
    specificPremiseElement: 'The only spare key is taped under the night clerk\'s own time clock.',
    characterObjectives: [
      { characterId: 'rhea', name: 'Rhea', objective: 'Keep the audit clean', opposingPressure: 'The till is already short' },
      { characterId: 'omar', name: 'Omar', objective: 'Find the missing bag', opposingPressure: 'Rhea will not open the safe' },
    ],
    relationships: [
      { from: 'Rhea', to: 'Omar', relationship: 'coworkers covering the same overnight desk', history: 'Omar once covered a late deposit for Rhea' },
    ],
    stakes: 'If the shortage is hidden, both clerks lose the desk.',
    intendedEmotion: 'tense',
    endingOrDiscovery: 'The bag was logged under the wrong drawer and both clerks sign the correction.',
    whatChanges: 'Rhea stops hiding the shortage and Omar stops treating the audit as a hunt.',
    ...overrides,
  });
}

function causalScene(overrides = {}) {
  return {
    sceneId: 'scene-1',
    immediateBefore: 'The overnight desk has just opened.',
    participants: [
      { characterId: 'rhea', wants: 'Keep the audit clean', obstacle: 'The till is short' },
    ],
    sceneTurn: 'Rhea notices the spare key is gone.',
    causalLinkToNext: 'therefore Omar searches the loading bay because the key is missing',
    ...overrides,
  };
}

test('createStoryBible and validateStoryBible require the dramatic planning fields', () => {
  const bible = validBible();
  const ok = validateStoryBible(bible);
  assert.equal(ok.ok, true, ok.issues.map(issue => issue.message).join('; '));
  const broken = validateStoryBible({ ...bible, centralQuestion: '', characterObjectives: [] });
  assert.equal(broken.ok, false);
  assert.ok(broken.issues.some(issue => issue.field === 'centralQuestion' || issue.code === 'missing_objectives'));
});

test('causal outline validation catches and-then gaps and missing scene turns', () => {
  const connected = createCausalOutline({
    scenes: [
      causalScene(),
      causalScene({
        sceneId: 'scene-2',
        immediateBefore: 'After scene-1: Rhea notices the spare key is gone.',
        sceneTurn: 'Omar finds the cash bag tag in the loading bay.',
        causalLinkToNext: 'but Rhea still refuses to open the safe',
        participants: [{ characterId: 'omar', wants: 'Find the missing bag', obstacle: 'Rhea will not open the safe' }],
      }),
      causalScene({
        sceneId: 'scene-3',
        immediateBefore: 'After scene-2: Omar finds the cash bag tag in the loading bay.',
        sceneTurn: 'Both clerks sign the corrected log.',
        causalLinkToNext: '',
        participants: [
          { characterId: 'rhea', wants: 'Keep the audit clean', obstacle: 'The shortage is now public' },
          { characterId: 'omar', wants: 'Find the missing bag', obstacle: 'The bag was misfiled, not stolen' },
        ],
      }),
    ],
  });
  const good = validateCausalOutline(connected);
  assert.equal(good.ok, true, good.issues.map(issue => issue.message).join('; '));

  const andThen = createCausalOutline({
    scenes: [
      causalScene({ causalLinkToNext: 'and then they walk to the loading bay' }),
      causalScene({
        sceneId: 'scene-2',
        immediateBefore: 'After scene-1: Rhea notices the spare key is gone.',
        sceneTurn: 'Omar looks around.',
        causalLinkToNext: '',
        participants: [{ characterId: 'omar', wants: 'Find the missing bag', obstacle: 'The bay is dark' }],
      }),
    ],
  });
  const gap = validateCausalOutline(andThen);
  assert.equal(gap.ok, false);
  assert.ok(gap.issues.some(issue => issue.code === 'and_then_gap' || issue.code === 'disconnected_causal_link'));

  const missingTurn = createCausalOutline({
    scenes: [
      causalScene({ sceneTurn: '', causalLinkToNext: 'therefore Omar searches the bay' }),
    ],
  });
  missingTurn.scenes[0].sceneTurn = '';
  const turn = validateCausalOutline(missingTurn);
  assert.equal(turn.ok, false);
  assert.ok(turn.issues.some(issue => issue.code === 'missing_scene_turn'));
});

test('character knowledge leak detection and unresolved setup/payoff auditing', () => {
  const tracker = createNarrativeTracker();
  recordSetup(tracker, {
    id: 'spare-key',
    description: 'The spare key is taped under the time clock.',
    sceneId: 'scene-1',
    promisedPayoff: 'The key opens the misfiled drawer.',
  });
  recordCharacterKnowledge(tracker, 'rhea', 'till is short');
  const leak = recordCharacterAssertion(tracker, {
    characterId: 'omar',
    fact: 'till is short',
    sceneId: 'scene-1',
  });
  assert.ok(leak);
  assert.equal(leak.code, 'knowledge_leak');

  const open = auditNarrativeDependencies(tracker);
  assert.equal(open.ok, false);
  assert.ok(open.unresolvedSetups.some(entry => entry.id === 'spare-key'));
  assert.ok(open.knowledgeLeaks.some(entry => entry.characterId === 'omar'));

  recordPayoff(tracker, { setupId: 'spare-key', sceneId: 'scene-3', description: 'The key opens the misfiled drawer.' });
  recordCharacterKnowledge(tracker, 'omar', 'till is short');
  tracker.knowledgeLeaks.length = 0;
  const closed = auditNarrativeDependencies(tracker);
  assert.equal(closed.unresolvedSetups.length, 0);
  assert.equal(closed.knowledgeLeaks.length, 0);
  assert.equal(closed.ok, true, closed.issues.map(issue => issue.message).join('; '));
});

test('selectDraftingStrategy chooses full-context head-writer for short episodes', () => {
  const short = selectDraftingStrategy({ sceneCount: 3, durationSeconds: 90 });
  assert.equal(short.strategy, 'single_head_writer_full_context');
  const long = selectDraftingStrategy({ sceneCount: 8, durationSeconds: 300 });
  assert.equal(long.strategy, 'hierarchical_sequence_handoff');
});

test('buildSequenceContextHandoff includes actual preceding dialogue turns for longer productions', () => {
  const precedingDialogueTurns = [
    { sceneId: 'scene-1', speaker: 'Rhea', text: 'The spare key is not under the clock.', action: 'checks the clock', duration: 3 },
    { sceneId: 'scene-1', speaker: 'Omar', text: 'Then the bag left this desk with someone.', action: 'opens the log', duration: 3 },
  ];
  const handoff = buildSequenceContextHandoff({
    sequenceIndex: 1,
    storyBible: validBible(),
    precedingDialogueTurns,
    emotionalState: { rhea: 'guarded', omar: 'urgent' },
    unresolvedPromises: [{ id: 'promise-spare-key', description: 'The key opens the misfiled drawer.' }],
  });
  assert.equal(handoff.kind, 'NarrativeStateHandoff');
  assert.equal(handoff.precedingDialogueTurns.length, 2);
  assert.equal(handoff.precedingDialogueTurns[0].text, 'The spare key is not under the clock.');
  assert.equal(handoff.precedingDialogueTurns[1].text, 'Then the bag left this desk with someone.');
  assert.match(handoff.precedingDialogueText.join(' '), /The spare key is not under the clock/);
  assert.notEqual(handoff.precedingDialogueTurns[0].text, validBible().audienceHook);
});

test('showrunner integration stores story development artifacts without breaking the mock pipeline', async t => {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'story-dev-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const sr = createShowrunner(dir, () => ({ revision: 1, episodes: [], stations: [], branches: [] }), null);
  const prod = await sr.run({
    brief: 'A tense overnight desk drama where two clerks discover the till is short before the morning audit.',
    policy: { schedule: false, continuity: 'none', harvest: false },
  });
  assert.equal(prod.status, 'succeeded');
  assert.ok(prod.artifacts.storyBible);
  assert.equal(validateStoryBible(prod.artifacts.storyBible).ok, true);
  assert.ok(prod.artifacts.causalOutline);
  assert.equal(validateCausalOutline(prod.artifacts.causalOutline).ok, true);
  assert.equal(prod.artifacts.storyDevelopment.drafting.strategy, 'single_head_writer_full_context');
  assert.doesNotThrow(() => validateEpisode(prod.episode));
});
