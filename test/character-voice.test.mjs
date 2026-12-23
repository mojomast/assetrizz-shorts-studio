import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCharacterVoiceProfile,
  mergeVoiceProfile,
  formatVoiceProfileForPrompt,
  buildDialogueWritingGuidance,
  analyzeDialogueQuality,
  buildSpeakerBlindTest,
  scoreSpeakerBlindEvaluation,
} from '../lib/character-voice.mjs';
import {
  analyzeDialogueQuality as writingAnalyzeDialogueQuality,
  buildDialogueWritingGuidance as writingBuildDialogueWritingGuidance,
  polishScreenplay,
  repairScreenplay,
  reviewScreenplay,
} from '../lib/conv-writing.mjs';

const MARA = createCharacterVoiceProfile({
  characterId: 'mara',
  name: 'Mara',
  vocabularyAndRegister: 'precise cafe slang, short clauses',
  conversationalRhythm: 'answers late, then over-explains',
  sentenceStructure: 'starts with a correction',
  backgroundAndExperience: 'opened the cafe after a failed catering business',
  wants: 'keep the morning rush from collapsing',
  fears: 'being seen as unprepared',
  flaws: 'controls the pastry case like a vault',
  contradictions: 'asks for help, then refuses it',
  humourStyle: 'dry understatement',
  socialStatusAndConfidence: 'owner, brittle confidence',
  defaultEmotionalStrategies: 'deflect with inventory facts',
  behaviourUnderPressure: 'counts cups out loud',
  relationshipBehaviour: {
    theo: { stance: 'fond exasperation', tactics: 'assigns him tiny jobs', notes: 'trusts his hands more than his timing' },
  },
  knowledge: {
    knows: ['the cafe keys are on the hook'],
    secrets: ['she hid the ledger in the flour tin'],
    misconceptions: ['Theo wants to buy the cafe'],
  },
  evadedTopics: ['the catering failure'],
  arcOverTime: 'learns to let Theo close the till',
});

const THEO = createCharacterVoiceProfile({
  characterId: 'theo',
  name: 'Theo',
  vocabularyAndRegister: 'loose, sensory, food metaphors',
  conversationalRhythm: 'interrupts himself',
  sentenceStructure: 'run-on explanations',
  wants: 'prove he can run a shift alone',
  fears: 'dropping the wedding cake',
  flaws: 'says yes before checking the clock',
  humourStyle: 'earnest panic',
  knowledge: { knows: ['the sign is crooked'], secrets: [], misconceptions: [] },
  relationshipBehaviour: { mara: 'tries to impress her with speed' },
});

function codesOf(result) {
  return new Set((result.issues || result).map(issue => issue.code));
}

test('CharacterVoiceProfile creation, editing, relationships, and prompt formatting', () => {
  assert.equal(MARA.characterId, 'mara');
  assert.equal(MARA.name, 'Mara');
  assert.equal(MARA.wants, 'keep the morning rush from collapsing');
  assert.deepEqual(MARA.knowledge.secrets, ['she hid the ledger in the flour tin']);
  assert.equal(MARA.relationshipBehaviour.theo.stance, 'fond exasperation');
  assert.ok(MARA.evadedTopics.includes('the catering failure'));

  const edited = mergeVoiceProfile(MARA, {
    fears: 'the health inspector arriving early',
    relationshipBehaviour: { juno: { stance: 'wary courtesy', tactics: 'keeps receipts' } },
    knowledge: { knows: ['Juno pays in cash'] },
    evadedTopics: ['the catering failure', 'her brother'],
  });
  assert.equal(edited.wants, MARA.wants, 'unspecified fields survive a merge');
  assert.equal(edited.fears, 'the health inspector arriving early');
  assert.equal(edited.relationshipBehaviour.theo.tactics, 'assigns him tiny jobs');
  assert.equal(edited.relationshipBehaviour.juno.stance, 'wary courtesy');
  assert.ok(edited.knowledge.knows.includes('the cafe keys are on the hook'));
  assert.ok(edited.knowledge.knows.includes('Juno pays in cash'));
  assert.deepEqual(edited.evadedTopics, ['the catering failure', 'her brother']);

  const prompt = formatVoiceProfileForPrompt([edited, THEO]);
  assert.match(prompt, /Character Mara \(mara\)/);
  assert.match(prompt, /Wants: keep the morning rush/);
  assert.match(prompt, /toward theo: fond exasperation/);
  assert.match(prompt, /Secrets: she hid the ledger in the flour tin/);
  assert.match(prompt, /Character Theo \(theo\)/);
});

test('buildDialogueWritingGuidance replaces short-line quotas with motivated craft advice', () => {
  const built = buildDialogueWritingGuidance({
    characters: [MARA, THEO],
    scene: { purpose: 'Mara needs Theo to stall the inspector' },
    stylisticExceptions: ['callback'],
  });
  assert.match(built.prompt, /wants something/);
  assert.match(built.prompt, /influence someone/);
  assert.match(built.prompt, /reacting to what just happened/);
  assert.match(built.prompt, /concealing something/);
  assert.match(built.prompt, /longer natural explanations/);
  assert.match(built.prompt, /incomplete thoughts/);
  assert.match(built.prompt, /awkward silence/);
  assert.match(built.prompt, /callbacks/);
  assert.match(built.prompt, /physical action/);
  assert.match(built.prompt, /Do not add filler words, stutters/);
  assert.doesNotMatch(built.prompt, /keep all lines short/i);
  assert.match(built.prompt, /fond exasperation/);
  assert.equal(typeof writingBuildDialogueWritingGuidance, 'function');
  assert.match(writingBuildDialogueWritingGuidance({ characters: [MARA] }).prompt, /Character Mara/);
});

test('analyzeDialogueQuality catches anti-patterns and respects stylisticExceptions', () => {
  const staccato = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'Go now.', duration: 2 },
        { speaker: 'Theo', text: 'Wait here.', duration: 2 },
        { speaker: 'Mara', text: 'Look out.', duration: 2 },
        { speaker: 'Theo', text: 'Hold still.', duration: 2 },
        { speaker: 'Mara', text: 'Come back.', duration: 2 },
      ],
    }],
  });
  assert.ok(codesOf(staccato).has('uniform_sentence_length'), [...codesOf(staccato)].join(', '));

  const roundRobin = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Ada', text: 'The kiln is hotter than the ledger admits.', duration: 3 },
        { speaker: 'Ben', text: 'I packed the blue glaze behind the sink.', duration: 3 },
        { speaker: 'Cy', text: 'Nobody asked the night watch about the cracked tile.', duration: 3 },
        { speaker: 'Ada', text: 'Then we open the east window before the clay skins over.', duration: 3 },
        { speaker: 'Ben', text: 'Leave the cracked tile where the inspector can trip on honesty.', duration: 3 },
        { speaker: 'Cy', text: 'I already told the night watch the kiln was a rumour.', duration: 3 },
      ],
    }],
  });
  assert.ok(codesOf(roundRobin).has('mechanical_round_robin'), [...codesOf(roundRobin)].join(', '));

  const obvious = analyzeDialogueQuality({
    scenes: [{ id: 's1', lines: [{ speaker: 'Mara', text: 'I am walking to the door.', duration: 3 }] }],
  });
  assert.ok(codesOf(obvious).has('obvious_action_narration'));

  const ending = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'The inspector already signed the form.', duration: 3 },
        { speaker: 'Theo', text: 'Together we can do anything if we believe in ourselves.', duration: 3 },
      ],
    }],
  });
  assert.ok(codesOf(ending).has('generic_inspirational_ending'));

  const leak = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Theo', text: 'I know she hid the ledger in the flour tin.', duration: 3 },
      ],
    }],
    voiceProfiles: [MARA, THEO],
  });
  assert.ok(codesOf(leak).has('knowledge_leak'), [...codesOf(leak)].join(', '));

  const visible = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: null, silent: true, action: 'Theo watches Mara hide the ledger in the flour tin.', duration: 3, text: '' },
        { speaker: 'Theo', text: 'I know she hid the ledger in the flour tin.', duration: 3 },
      ],
    }],
    voiceProfiles: [MARA, THEO],
  });
  assert.equal(codesOf(visible).has('knowledge_leak'), false);

  const callback = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'The cake is still in the van.', duration: 3 },
        { speaker: 'Theo', text: 'Okay.', duration: 2 },
        { speaker: 'Mara', text: 'The cake is still in the van.', duration: 3 },
      ],
    }],
    stylisticExceptions: ['callback', 'intentional_callback'],
  });
  assert.equal(codesOf(callback).has('filler_dialogue'), false);

  const silent = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: null, silent: true, action: 'Mara slips; the cake hangs in the air.', duration: 6, text: '' },
        { speaker: null, silent: true, action: 'Theo catches the cake with a tray.', duration: 5, text: '' },
      ],
    }],
    stylisticExceptions: ['silent_comedy'],
  });
  assert.equal(silent.issues.length, 0);
  assert.equal(silent.silent, true);

  const deadpan = analyzeDialogueQuality({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'Fine.', duration: 2 },
        { speaker: 'Theo', text: 'Fine.', duration: 2 },
        { speaker: 'Mara', text: 'Fine.', duration: 2 },
        { speaker: 'Theo', text: 'Fine.', duration: 2 },
      ],
    }],
    stylisticExceptions: ['deadpan'],
  });
  assert.equal(codesOf(deadpan).has('uniform_sentence_length'), false);

  assert.equal(typeof writingAnalyzeDialogueQuality, 'function');
});

test('speaker-blind evaluation strips labels and scores accuracy plus a confusion matrix', () => {
  const scenes = [{
    id: 's1',
    cast: ['Mara', 'Theo'],
    lines: [
      { id: 't1', speaker: 'Mara', text: 'The pastry case is not a suggestion box.', duration: 3 },
      { id: 't2', speaker: 'Theo', text: 'I already told the cake we would be gentle.', duration: 3 },
      { id: 't3', speaker: 'Mara', text: 'Then stop negotiating with pastry.', duration: 3 },
    ],
  }];
  const blind = buildSpeakerBlindTest({ scenes, characters: [MARA, THEO] });
  assert.equal(blind.turns.length, 3);
  assert.deepEqual(blind.turns.map(t => t.turnId), ['t1', 't2', 't3']);
  for (const turn of blind.turns) {
    assert.equal('speaker' in turn, false);
    assert.ok(turn.text);
  }
  assert.equal(blind.publicBundle.turns[0].text, 'The pastry case is not a suggestion box.');
  assert.equal(blind.answerKey.t1, 'mara');
  assert.equal(blind.answerKey.t2, 'theo');

  const scored = scoreSpeakerBlindEvaluation(blind, [
    { turnId: 't1', guessedCharacterId: 'mara' },
    { turnId: 't2', guessedCharacterId: 'mara' },
    { turnId: 't3', guessedCharacterId: 'Mara' },
  ]);
  assert.equal(scored.total, 3);
  assert.equal(scored.correct, 2);
  assert.equal(scored.accuracy, 2 / 3);
  assert.equal(scored.perCharacter.mara.discriminability, 1);
  assert.equal(scored.perCharacter.theo.correct, 0);
  assert.equal(scored.confusionMatrix.theo.mara, 1);
  assert.equal(scored.confusionMatrix.mara.mara, 2);
});

test('repairScreenplay no longer injects filler into silent comedies', () => {
  const chars = [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }];
  const scenes = [{
    id: 'scene-1', title: 'Cake', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'],
    lines: [
      { speaker: null, text: '', silent: true, action: 'Mara slips; the cake hangs in the air.', duration: 6 },
      { speaker: null, text: '', silent: true, action: 'Theo catches the cake with a tray.', duration: 7 },
    ],
  }];
  const repaired = repairScreenplay({
    scenes,
    characters: chars,
    targetDuration: 13,
    allowSilentEpisode: true,
    mode: 'silent',
    brief: 'A silent visual comedy about a wedding cake',
  });
  const spoken = repaired.scenes.flatMap(s => s.lines).filter(l => l.speaker && String(l.text || '').trim());
  assert.equal(spoken.length, 0, JSON.stringify(repaired.scenes));
  assert.equal(repaired.scenes[0].lines[0].duration, 6);
  assert.equal(repaired.scenes[0].lines[1].duration, 7);
  assert.ok(!repaired.repairs.some(r => r.code === 'too_few_lines'));
  assert.ok(!repaired.scenes[0].lines.some(l => /clipboard|We still have time|Tell me again why/.test(l.text || '')));
});

test('canonical repair preserves colons, long thoughts, callbacks, unknown speakers, and authored runtime', () => {
  const chars = [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }];
  const longThought = `Listen: I have been standing behind this counter since dawn, and I still cannot tell you whether we should open: the keys are missing, the sign is crooked, Theo is late again, and the wedding cake is sitting in a van that may or may not still be outside.`;
  assert.ok(longThought.length > 240);
  const scenes = [{
    id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'],
    lines: [
      { speaker: 'Mara', text: 'The cake is still in the van.', duration: 3 },
      { speaker: 'Theo', text: longThought, duration: 14 },
      { speaker: 'Mara', text: 'The cake is still in the van.', duration: 3, callback: true },
      { speaker: 'Ghost', text: 'I am not on the call sheet, and I am staying.', duration: 4 },
      { speaker: null, text: '', silent: true, action: 'Theo wheels the cake through the doorway in one careful physical gag.', duration: 8 },
    ],
  }];
  const repaired = repairScreenplay({
    scenes,
    characters: chars,
    targetDuration: 12,
    mode: 'canonical',
    preserveAuthored: true,
    allowCallbacks: true,
    preserveUnknownSpeakers: true,
  });
  const texts = repaired.scenes[0].lines.map(l => l.text).filter(Boolean);
  assert.ok(texts.some(t => t.includes('Listen:') && t.includes('may or may not still be outside')));
  assert.equal(texts.filter(t => t === 'The cake is still in the van.').length, 2);
  assert.ok(!texts.some(t => /, part \d+\./.test(t)));
  const ghost = repaired.scenes[0].lines.find(l => /call sheet/.test(l.text || ''));
  assert.equal(ghost.speaker, 'Ghost');
  assert.ok(repaired.repairs.some(r => r.code === 'unknown_speaker' && r.action === 'review_finding'));
  const action = repaired.scenes[0].lines.find(l => l.silent);
  assert.equal(action.duration, 8);
  assert.ok(repaired.scenes[0].lines.some(l => l.text === longThought));
  assert.ok(repaired.repairs.some(r => r.code === 'editorial_runtime_advisory' && (r.action === 'simplify_story' || r.action === 'enrich_scene_substance')));
  assert.ok(!repaired.repairs.some(r => r.code === 'duration_trim' && r.action === 'drop_line' && /extra/.test(r.message)));
});

test('legacy repairScreenplay still accepts a repaired 60s screenplay and polish still preserves authored dialogue', () => {
  const chars = [{ id: 'mara', name: 'Mara', role: 'lead' }, { id: 'theo', name: 'Theo', role: 'sidekick' }];
  const scenes = [{
    id: 'scene-1', title: 'One', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'],
    lines: [
      { speaker: 'Mara', text: 'We are here to talk about the plan.', duration: 3 },
      { speaker: 'Theo', text: 'I have a feeling it will not go well.', duration: 3 },
      { speaker: 'Mara', text: 'Let us start anyway.', duration: 3 },
    ],
  }];
  const padded = repairScreenplay({ scenes, characters: chars, targetDuration: 60, outline: { scenes: [{ id: 'scene-1', targetSeconds: 60 }] } });
  const review = reviewScreenplay({ scenes: padded.scenes, characters: chars, targetDuration: 60, outline: { scenes: [{ id: 'scene-1', targetSeconds: 60 }] } });
  assert.equal(review.verdict, 'accept', JSON.stringify(review.issues));

  const polished = polishScreenplay({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'I am walking to the door.', duration: 3 },
        { speaker: 'Theo', text: 'The wedding cake is still in the van.', duration: 3 },
      ],
    }],
    characters: chars,
  });
  assert.equal(polished.authoredDialoguePreserved, true);
  assert.equal(polished.scenes[0].lines[0].silent, true);
  assert.equal(polished.scenes[0].lines[1].text, 'The wedding cake is still in the van.');
  assert.ok(polished.writingGuidance?.prompt);
  assert.ok(Array.isArray(polished.dialogueQuality?.issues));
});
