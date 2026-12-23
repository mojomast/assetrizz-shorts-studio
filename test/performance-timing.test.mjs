import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PACE_PROFILES,
  PACE_PROFILE_IDS,
  createPaceProfile,
  estimateTurnTiming,
  buildSceneTimeline,
  segmentTurnIntoSubtitleCues,
  evaluateRuntimeFit,
  countSyllablesInWord,
  analyzeDialogueText,
} from '../lib/performance-timing.mjs';
import {
  applyPerformance,
  attachNaturalTiming,
  estimateTurnTiming as convEstimateTurnTiming,
  segmentTurnIntoSubtitleCues as convSegmentTurnIntoSubtitleCues,
  baselineEmotion,
} from '../lib/conv-performance.mjs';

const VOICE_OFF = { voiceEnabled: false, paceProfile: 'natural_conversation' };

function reconstruct(cues) {
  return cues.map(cue => cue.text).join('');
}

test('pace profiles are editable and include the required presets', () => {
  for (const id of [
    'snappy_comedy', 'natural_conversation', 'measured_drama',
    'observational_doc', 'silent_physical_comedy', 'fast_banter',
  ]) {
    assert.ok(PACE_PROFILES[id], id);
    assert.ok(PACE_PROFILE_IDS.includes(id));
    const profile = createPaceProfile(id);
    assert.equal(profile.id, id);
    for (const key of ['baseWpm', 'pauseScale', 'reactionBeatSeconds', 'sceneTransitionSeconds', 'comedicHoldSeconds']) {
      assert.equal(typeof profile[key], 'number');
      assert.ok(profile[key] > 0);
    }
  }
  const custom = createPaceProfile('fast_banter', {
    baseWpm: 160, pauseScale: 0.9, reactionBeatSeconds: 0.5,
    sceneTransitionSeconds: 0.7, comedicHoldSeconds: 0.6,
  });
  assert.equal(custom.baseWpm, 160);
  assert.equal(custom.pauseScale, 0.9);
  assert.equal(PACE_PROFILES.fast_banter.baseWpm, 192);
  const fromObject = createPaceProfile({ id: 'measured_drama', baseWpm: 110 });
  assert.equal(fromObject.baseWpm, 110);
  assert.equal(fromObject.pauseScale, PACE_PROFILES.measured_drama.pauseScale);
});

test('English syllable heuristic counts real words rather than letters', () => {
  assert.equal(countSyllablesInWord('cat'), 1);
  assert.ok(countSyllablesInWord('conversation') >= 3);
  assert.ok(countSyllablesInWord('timing') >= 2);
  assert.ok(countSyllablesInWord('hesitant') >= 3);
  const analysis = analyzeDialogueText('Well, I never expected that.');
  assert.equal(analysis.wordCount, 5);
  assert.ok(analysis.syllableCount >= 7);
  assert.equal(analysis.punctuation.comma, 1);
  assert.equal(analysis.punctuation.period, 1);
});

test('natural timing varies across reactions, explanations, hesitations, interruptions, and silent comedy with voice disabled', () => {
  const reaction = estimateTurnTiming({
    turnId: 'r1', kind: 'listening_reaction', speaker: 'bea', text: '', emotion: 'surprised',
  }, VOICE_OFF);
  const explanation = estimateTurnTiming({
    turnId: 'e1',
    kind: 'dialogue',
    speaker: 'ari',
    text: 'I stayed late because the ledger did not match the crates, and I wanted to know who signed the last page before anyone else arrived.',
    conversationalRhythm: 'measured',
    emotion: 'reflective',
  }, VOICE_OFF);
  const hesitant = estimateTurnTiming({
    turnId: 'h1',
    kind: 'dialogue',
    speaker: 'bea',
    text: 'I... I thought, well, maybe we should wait?',
    conversationalRhythm: 'halting',
    emotion: 'hesitant',
    pauses: [{ durationSec: 0.4 }, 0.25],
  }, VOICE_OFF);
  const snapped = estimateTurnTiming({
    turnId: 'b1',
    kind: 'dialogue',
    speaker: 'ari',
    text: 'No.',
    emotion: 'angry',
    conversationalRhythm: 'fast',
  }, VOICE_OFF);
  const silent = estimateTurnTiming({
    turnId: 'p1',
    kind: 'physical_action',
    speaker: 'ari',
    action: 'Ari slips on the wet tile and catches the cake at the last second.',
    silent: true,
  }, { voiceEnabled: false, paceProfile: 'silent_physical_comedy' });
  const pause = estimateTurnTiming({
    turnId: 's1', kind: 'intentional_pause', silenceSec: 1.1,
  }, VOICE_OFF);

  for (const timing of [reaction, explanation, hesitant, snapped, silent, pause]) {
    assert.equal(timing.voiceEnabled, false);
    assert.ok(timing.durationSec > 0);
    assert.ok(timing.audioAlignmentSlot);
    assert.equal(typeof timing.audioAlignmentSlot.estimatedDurationMs, 'number');
  }

  const durations = [reaction.durationSec, explanation.durationSec, hesitant.durationSec, snapped.durationSec, silent.durationSec];
  assert.equal(new Set(durations.map(v => v.toFixed(3))).size, durations.length, `expected distinct durations, got ${durations.join(', ')}`);
  assert.ok(explanation.durationSec > hesitant.durationSec);
  assert.ok(hesitant.durationSec > snapped.durationSec);
  assert.ok(reaction.durationSec < explanation.durationSec);
  assert.ok(silent.speechSec === 0);
  assert.ok(explanation.syllableCount > snapped.syllableCount);
  assert.ok(hesitant.pauseSec > snapped.pauseSec);

  const timeline = buildSceneTimeline({
    id: 'banter',
    turns: [
      { turnId: 't1', speaker: 'ari', text: 'You moved the ledger.', emotion: 'suspicious' },
      { turnId: 't2', speaker: 'bea', text: 'I— wait, I can explain the whole—', interruption: false },
      { turnId: 't3', speaker: 'ari', text: 'Do not.', interruption: true, overlapSec: 0.2, emotion: 'angry', conversationalRhythm: 'fast' },
      { turnId: 't4', kind: 'physical_action', speaker: 'bea', action: 'Bea freezes with the book half-shut.', silent: true },
    ],
  }, VOICE_OFF);

  assert.equal(timeline.voiceEnabled, false);
  assert.equal(timeline.events.length, 4);
  const spokenDurations = timeline.events.filter(e => e.text).map(e => e.durationSec);
  assert.ok(new Set(spokenDurations.map(v => v.toFixed(3))).size > 1, 'conversation must speed up and slow down');
  const interrupted = timeline.events[1];
  const interrupter = timeline.events[2];
  assert.equal(interrupted.timing.trimmedByInterruption, true);
  assert.ok(interrupter.startSec < interrupted.endSec, 'interrupter starts before the trimmed tail finishes');
  assert.ok(interrupter.overlapSec > 0);
});

test('performance events land on the timeline: concurrent reaction, action, holds, off-screen, punchline, silence, overlap', () => {
  const timeline = buildSceneTimeline({
    id: 'perf',
    turns: [
      {
        turnId: 'est',
        kind: 'scene_transition',
        establishingBeat: true,
        text: '',
      },
      {
        turnId: 'line',
        speaker: 'ari',
        text: 'The door was already open when I got here.',
        concurrentAction: { action: 'sets down the lamp', durationSec: 0.8 },
        concurrentReactions: [{ actorId: 'bea', reaction: 'surprised', startOffsetSec: 0.45 }],
        heldExpressionSec: 0.7,
        reactionDelaySec: 0.3,
        overlapSec: 0,
      },
      {
        turnId: 'off',
        speaker: 'mara',
        text: 'Then you already know why I stayed.',
        offScreen: true,
      },
      {
        turnId: 'punch',
        speaker: 'bea',
        text: 'That is not my lamp.',
        visualPunchlineHoldSec: 0.85,
        comedic_beat: true,
      },
      {
        turnId: 'hush',
        kind: 'intentional_pause',
        silenceSec: 0.9,
      },
    ],
  }, VOICE_OFF);

  const line = timeline.events.find(e => e.turnId === 'line');
  assert.equal(line.concurrentReactions.length, 1);
  assert.equal(line.concurrentReactions[0].actorId, 'bea');
  assert.ok(Math.abs(line.concurrentReactions[0].startSec - (line.startSec + 0.45 + 0.3)) < 0.001);
  assert.equal(line.concurrentAction.action, 'sets down the lamp');
  assert.equal(line.heldExpressionSec, 0.7);
  assert.ok(line.timing.holdSec >= 0.7);

  const off = timeline.events.find(e => e.turnId === 'off');
  assert.equal(off.offScreen, true);

  const punch = timeline.events.find(e => e.turnId === 'punch');
  assert.equal(punch.visualPunchlineHoldSec, 0.85);
  assert.ok(punch.cameraCutHint?.cut);

  const hush = timeline.events.find(e => e.turnId === 'hush');
  assert.equal(hush.kind, 'intentional_pause');
  assert.ok(hush.durationSec >= 0.9);

  const est = timeline.events.find(e => e.turnId === 'est');
  assert.equal(est.establishingBeat, true);
  assert.ok(est.cameraCutHint?.cut);
});

test('camera hints fire on story beats and do not force a cut on every speaker change', () => {
  const timeline = buildSceneTimeline({
    id: 'coverage',
    turns: [
      { turnId: 'a1', speaker: 'ari', text: 'You came back.' },
      { turnId: 'b1', speaker: 'bea', text: 'The last train was delayed.' },
      { turnId: 'a2', speaker: 'ari', text: 'I kept the porch light on.' },
      { turnId: 'b2', speaker: 'bea', text: 'I noticed.' },
      { turnId: 'beat', kind: 'comedic_beat', speaker: 'ari', text: '', comedic_beat: true },
      { turnId: 'a3', speaker: 'ari', text: 'Tea?' },
    ],
  }, VOICE_OFF);

  const dialogue = timeline.events.filter(e => ['a1', 'b1', 'a2', 'b2', 'a3'].includes(e.turnId));
  assert.equal(dialogue.length, 5);
  for (const event of dialogue) {
    assert.equal(event.cameraCutHint, undefined, `${event.turnId} should not force a cut on speaker change`);
  }
  const speakers = dialogue.map(e => e.speaker);
  assert.deepEqual(speakers, ['ari', 'bea', 'ari', 'bea', 'ari']);
  assert.equal(timeline.events.find(e => e.turnId === 'beat').cameraCutHint.cut, true);
  const forcedCuts = timeline.events.filter(e => e.cameraCutHint?.cut).length;
  assert.ok(forcedCuts < timeline.events.length, 'not every event is a camera cut');
  assert.equal(forcedCuts, 1);
});

test('audio alignment override hooks replace estimated speech without requiring synthesis', () => {
  const estimated = estimateTurnTiming({
    turnId: 'aud1',
    speaker: 'ari',
    text: 'Hold the lantern higher so I can read the mark.',
    audioAlignmentSlot: { slotId: 'slot-lantern' },
  }, VOICE_OFF);
  assert.equal(estimated.usedAudioOverride, false);
  assert.equal(estimated.audioAlignmentSlot.slotId, 'slot-lantern');
  assert.equal(estimated.actualAudioDurationMs, null);

  const aligned = estimateTurnTiming({
    turnId: 'aud1',
    speaker: 'ari',
    text: 'Hold the lantern higher so I can read the mark.',
    audioAlignmentSlot: { slotId: 'slot-lantern' },
    actualAudioDurationMs: 2400,
  }, VOICE_OFF);
  assert.equal(aligned.voiceEnabled, false);
  assert.equal(aligned.usedAudioOverride, true);
  assert.equal(aligned.actualAudioDurationMs, 2400);
  assert.equal(aligned.audioAlignmentSlot.aligned, true);
  assert.ok(Math.abs(aligned.speechSec - 2.4) < 0.001);
  assert.notEqual(aligned.durationSec, estimated.durationSec);
});

test('BBC/Netflix subtitle segmentation preserves authored text and respects line, duration, and CPS limits', () => {
  const authored = 'When I jumped on the bus, I saw the man who had taken the basket from the old lady, and I shouted for the driver to stop before the next corner.';
  const turn = {
    turnId: 'sub1',
    text: authored,
    startSec: 1.5,
    durationSec: 8.4,
  };
  const result = segmentTurnIntoSubtitleCues(turn, { maxCps: 20 });
  assert.equal(result.turnId, 'sub1');
  assert.ok(result.cues.length >= 2);
  assert.equal(reconstruct(result.cues), authored);

  for (const cue of result.cues) {
    assert.equal(cue.turnId, 'sub1');
    assert.ok(cue.cueId);
    assert.ok(Array.isArray(cue.lines));
    assert.ok(cue.lines.length >= 1 && cue.lines.length <= 2);
    for (const line of cue.lines) assert.ok(line.length <= 42, `line too long: ${line}`);
    assert.ok(cue.durationSec + 1e-9 >= 0.833, `cue shorter than 0.833s: ${cue.durationSec}`);
    assert.ok(cue.durationSec <= 7.0 + 1e-9, `cue longer than 7s: ${cue.durationSec}`);
    assert.ok(cue.cps <= 20 + 0.05, `cps ${cue.cps} exceeds 20`);
    assert.equal(cue.text, authored.slice(
      authored.indexOf(cue.text) >= 0 ? result.cues.slice(0, cue.index).reduce((n, c) => n + c.text.length, 0) : 0,
      result.cues.slice(0, cue.index + 1).reduce((n, c) => n + c.text.length, 0),
    ));
  }

  const children = segmentTurnIntoSubtitleCues(turn, { audience: 'children' });
  assert.equal(reconstruct(children.cues), authored);
  for (const cue of children.cues) assert.ok(cue.cps <= 17 + 0.05, `children cps ${cue.cps}`);
});

test('subtitle breaks prefer sentence, clause, and conjunction boundaries over mid-phrase splits', () => {
  const authored = 'On two minor occasions immediately following the war, small numbers of people were seen crossing the border.';
  const { cues } = segmentTurnIntoSubtitleCues({ turnId: 'bbc', text: authored, durationSec: 6.5 }, { maxCps: 20 });
  assert.equal(reconstruct(cues), authored);
  const joinedLines = cues.flatMap(cue => cue.lines);
  for (const line of joinedLines) {
    assert.equal(/\b(the|a|an)$/i.test(line), false, `article stranded at end of line: ${line}`);
    assert.equal(/\s$/.test(line), false);
  }
  // A natural clause break after the comma should be preferred when the cue splits.
  if (cues.length > 1) {
    const first = cues[0].text;
    assert.ok(/war,\s*$/.test(first) || /following\s*$/.test(first) || first.includes('war,'), `expected a linguistic break, got ${JSON.stringify(first)}`);
  }
  for (const cue of cues) {
    const rebuilt = cue.lines.join(' ').replace(/\s+/g, ' ').trim();
    const visible = cue.text.replace(/\s+/g, ' ').trim();
    assert.equal(rebuilt, visible);
    for (const line of cue.lines) {
      assert.equal(line.includes('  '), false);
      assert.ok(!/^[A-Za-z]+$/.test(line) || authored.includes(line));
    }
  }
});

test('evaluateRuntimeFit returns editorial advisories without mutating dialogue', () => {
  const shortScenes = {
    scenes: [
      {
        id: 'thin',
        turns: [
          { turnId: 's1', speaker: 'ari', text: 'Hi.' },
          { turnId: 's2', speaker: 'bea', text: 'Hey.' },
        ],
      },
    ],
  };
  const frozenShort = JSON.stringify(shortScenes);
  const shortFit = evaluateRuntimeFit(shortScenes, { targetSeconds: 45, voiceEnabled: false });
  assert.equal(JSON.stringify(shortScenes), frozenShort);
  assert.equal(shortFit.status, 'short');
  assert.equal(shortFit.recommendation, 'enrich_scene_substance');
  assert.equal(shortFit.dialogueMutated, false);
  assert.ok(shortFit.diagnostics.length >= 1);
  assert.match(shortFit.diagnostics[0].diagnosis, /substance|thin|spoken/i);
  assert.ok(shortFit.diagnostics[0].enrichWith.length >= 2);
  assert.match(shortFit.diagnostics[0].avoid, /filler/i);

  const longScenes = {
    scenes: [
      {
        id: 'packed',
        turns: Array.from({ length: 10 }, (_, i) => ({
          turnId: `p${i}`,
          speaker: i % 2 ? 'bea' : 'ari',
          text: 'This explanation keeps going because the witness wants every crate counted twice before anyone leaves the room.',
        })),
      },
      {
        id: 'spare',
        turns: [
          { turnId: 'q1', speaker: 'ari', text: 'We should go.' },
          { turnId: 'q2', speaker: 'bea', text: 'After you.' },
        ],
      },
    ],
  };
  const frozenLong = JSON.stringify(longScenes);
  const longFit = evaluateRuntimeFit(longScenes, { targetSeconds: 12, voiceEnabled: false });
  assert.equal(JSON.stringify(longScenes), frozenLong);
  assert.equal(longFit.status, 'long');
  assert.equal(longFit.recommendation, 'editorial_story_trim');
  assert.equal(longFit.dialogueMutated, false);
  assert.equal(longFit.lowestTurnScenes[0].sceneId, 'spare');
  assert.match(longFit.diagnostics[0].trimAdvice, /speed every line|truncate/i);
  assert.equal(longScenes.scenes[0].turns[0].text.includes('explanation'), true);
});

test('conv-performance re-exports timing helpers and keeps applyPerformance backward compatible', () => {
  assert.equal(typeof convEstimateTurnTiming, 'function');
  assert.equal(typeof convSegmentTurnIntoSubtitleCues, 'function');
  assert.equal(baselineEmotion({ role: 'terrified waiter' }), 'nervous');

  const episode = {
    id: 'compat',
    stage: {
      actors: [
        { id: 'ari', name: 'Ari', characterId: 'ari' },
        { id: 'bea', name: 'Bea', characterId: 'bea' },
      ],
      scenes: [{
        id: 's1',
        placements: [{ actorId: 'ari', x: 420, y: 560 }, { actorId: 'bea', x: 860, y: 560 }],
        props: [],
      }],
    },
    lines: [
      { sceneId: 's1', actorId: 'ari', text: 'You came back.', duration: 2 },
      { sceneId: 's1', actorId: 'bea', text: 'The last train was delayed.', duration: 3 },
    ],
  };
  const before = JSON.stringify(episode);
  const directed = applyPerformance(episode, { creative: { characters: [] } });
  assert.equal(JSON.stringify(episode), before);
  assert.equal(directed.lines[0].text, 'You came back.');
  assert.equal(directed.lines[0].duration, 2);
  assert.equal(directed.lines[1].duration, 3);
  assert.equal(directed.lines[0].performanceTiming, undefined);

  const enhanced = applyPerformance(episode, { creative: { characters: [] } }, { naturalTiming: true });
  assert.equal(enhanced.lines[0].duration, 2);
  assert.equal(enhanced.lines[0].text, 'You came back.');
  assert.ok(enhanced.lines[0].performanceTiming);
  assert.equal(enhanced.lines[0].performanceTiming.voiceEnabled, false);
  assert.ok(Array.isArray(enhanced.lines[0].subtitleCues));
  assert.equal(enhanced.lines[0].subtitleCues.map(c => c.text).join(''), 'You came back.');

  const attached = attachNaturalTiming(episode, { voiceEnabled: false });
  assert.equal(episode.lines[0].performanceTiming, undefined);
  assert.ok(attached.lines[1].performanceTiming.durationSec > 0);
  assert.notEqual(attached.lines[0].performanceTiming.durationSec, attached.lines[1].performanceTiming.durationSec);
});
