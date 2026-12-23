import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectWritingQualityIssues, polishScreenplay, writingStagesForDuration, reviewScreenplay, repairScreenplay,
} from '../lib/conv-writing.mjs';
import { WRITING_QUALITY_GUIDES } from '../lib/director-guides.mjs';

function codes(scenes) {
  return new Set(detectWritingQualityIssues({ scenes }).map(i => i.code));
}

test('writing stages scale from 15s spots to 10-minute episodes', () => {
  assert.deepEqual(writingStagesForDuration(15).stages, ['brief.interpret', 'scene.write']);
  assert.ok(writingStagesForDuration(30).stages.includes('concept'));
  assert.ok(writingStagesForDuration(60).stages.includes('cast'));
  assert.ok(writingStagesForDuration(120).stages.includes('outline'));
  assert.ok(writingStagesForDuration(300).stages.includes('polish'));
  assert.ok(writingStagesForDuration(600).stages.includes('polish'));
  assert.deepEqual(WRITING_QUALITY_GUIDES.stagesByRuntime[15], ['brief.interpret', 'scene.write']);
});

test('writing-quality detectors catch filler, exposition, echoes, action dialogue, explained jokes and stock endings', () => {
  const found = codes([{
    id: 's1',
    lines: [
      { speaker: 'A', text: 'Okay.', duration: 2 },
      { speaker: 'B', text: 'Okay.', duration: 2 },
      { speaker: 'A', text: 'As you know, our mission is to save the town tonight.', duration: 4 },
      { speaker: 'B', text: 'I am walking to the door.', duration: 3 },
      { speaker: 'A', text: 'That is funny because he slipped.', duration: 3 },
      { speaker: 'B', text: 'Thanks for watching.', duration: 2 },
    ],
  }]);
  for (const code of ['generic_filler', 'echo_line', 'excessive_exposition', 'action_dialogue', 'explained_joke', 'stock_ending']) {
    assert.ok(found.has(code), `expected ${code}, got ${[...found].join(', ')}`);
  }
});

test('identical speaking styles and empty agreement are flagged', () => {
  const found = codes([{
    id: 's1',
    lines: [
      { speaker: 'Ada', text: 'Yes we should open the cafe before the crowd arrives today.', duration: 4 },
      { speaker: 'Ben', text: 'Yes we should open the cafe before the crowd arrives today please.', duration: 4 },
      { speaker: 'Ada', text: 'I agree that the keys are on the hook by the window.', duration: 4 },
      { speaker: 'Ben', text: 'I agree that the keys are on the hook by the window now.', duration: 4 },
    ],
  }]);
  assert.ok(found.has('empty_agreement') || found.has('identical_voices') || found.has('echo_line'));
});

test('reviewScreenplay reports quality warnings without turning a valid script into an error verdict', () => {
  const review = reviewScreenplay({
    scenes: [{
      id: 's1', cast: ['Mara', 'Theo'],
      lines: [
        { speaker: 'Mara', text: 'We should open the cafe before the crowd arrives.', duration: 3 },
        { speaker: null, text: '', silent: true, action: 'Theo flips the sign on the door.', duration: 2 },
        { speaker: 'Theo', text: 'Give me one minute to find the keys.', duration: 3 },
        { speaker: 'Mara', text: 'They are on the hook by the window.', duration: 3 },
      ],
    }],
    characters: ['Mara', 'Theo'],
    targetDuration: 11,
  });
  assert.equal(review.verdict, 'accept', JSON.stringify(review.issues));
});

test('polishScreenplay moves visible-action dialogue to silent beats and never inserts stock filler', () => {
  const polished = polishScreenplay({
    scenes: [{
      id: 's1',
      lines: [
        { speaker: 'Mara', text: 'I am walking to the door.', duration: 3 },
        { speaker: 'Theo', text: 'The wedding cake is still in the van.', duration: 3 },
      ],
    }],
  });
  assert.equal(polished.authoredDialoguePreserved, true);
  assert.equal(polished.scenes[0].lines[0].silent, true);
  assert.equal(polished.scenes[0].lines[0].text, '');
  assert.match(polished.scenes[0].lines[0].action, /walking to the door/);
  assert.equal(polished.scenes[0].lines[1].text, 'The wedding cake is still in the van.');
  assert.ok(!polished.scenes[0].lines.some(l => /It can wait|Not tonight|We should go/.test(l.text || '')));
});

test('repairScreenplay still preserves authored dialogue on a short target', () => {
  const chars = [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }];
  const authored = Array.from({ length: 6 }, (_, i) => ({
    speaker: i % 2 ? 'Theo' : 'Mara',
    text: `Authored cafe line ${i + 1} keeps the espresso gag alive.`,
    duration: 3,
  }));
  const repaired = repairScreenplay({
    scenes: [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'], lines: authored }],
    characters: chars,
    targetDuration: 18,
  });
  const texts = repaired.scenes.flatMap(s => s.lines.map(l => l.text)).filter(Boolean);
  assert.ok(texts.some(t => t.includes('espresso gag')));
  assert.ok(!texts.some(t => /^(It can wait|Not tonight|We should go)\.?$/.test(t)));
});
