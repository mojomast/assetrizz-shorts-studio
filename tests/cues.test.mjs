import test from 'node:test';
import assert from 'node:assert/strict';
import { cueTypes, normalizeCues } from '../lib/graphics.mjs';
import { seed, transact } from '../lib/network.mjs';
import { activeCues } from '../public/core/tv-cues.mjs';
import { drawFrame } from '../public/core/tv-frame.mjs';
import { CUE_LANES } from '../public/core/tv-art.mjs';

const canvas = await import('@napi-rs/canvas').catch(() => null);
const episode = { id: 'match', kind: 'game', title: 'Final round', cast: ['A', 'B'],
  lines: [{ speaker: 0, text: 'Ready?', duration: 8, shot: 'left' }] };
const cue = { type: 'ticker', start: 1, duration: 5, title: 'North', detail: 'South' };
const score = { ...cue, type: 'scoreboard', scoreA: 5, scoreB: 0 };

test('optional cues validate timing, copy, shape and score limits', () => {
  assert.equal(normalizeCues(undefined), undefined);
  assert.deepEqual(normalizeCues([{ ...cue, title: '  North ' }]), [cue]);
  for (const invalid of [null, {}, Array(101).fill(cue), [null], ...[
    { type: 'custom' }, { start: -1 }, { start: NaN }, { duration: Infinity }, { duration: '5' },
    { duration: 0 }, { title: '  ' }, { detail: 'a'.repeat(241) }, { extra: true },
    { type: 'scoreboard' }, { ...score, scoreA: 1.5 }, { ...score, scoreB: 1000 },
  ].map(change => [{ ...cue, ...change }])]) assert.throws(() => normalizeCues(invalid));
});

test('episode.save takes, revises and clears a graphic without changing the clock', () => {
  let network = seed([episode], 123);
  for (const cues of [[score], [{ ...score, scoreB: 1 }], []]) {
    network = transact(network, { revision: network.revision, operations: [
      { type: 'episode.save', episode: { ...network.episodes[0], cues } },
    ] }, ['edit']);
    assert.deepEqual(network.episodes[0].cues, cues);
    assert.equal(network.stations[0].start, 123);
  }
});

test('independent layers, temporary replacement and exclusive out points', () => {
  const interrupt = { ...cue, type: 'standby', start: 2, duration: 1 };
  const cues = [cue, score, interrupt];
  assert.deepEqual(activeCues(cues, .99), []);
  assert.deepEqual(activeCues(cues, 1), [score, cue]);
  assert.deepEqual(activeCues(cues, 2), [score, interrupt]);
  assert.deepEqual(activeCues(cues, 3), [score, cue]);
  assert.deepEqual(activeCues(cues, 6), []);
});

test('all templates change program pixels only in safe graphic lanes', { skip: !canvas }, () => {
  globalThis.Path2D = canvas.Path2D;
  const station = seed([episode]).stations[0];
  const ctx = canvas.createCanvas(1280, 720).getContext('2d');
  function render(cues) {
    drawFrame(ctx, { ...episode, cues }, station, 2);
    return Buffer.from(ctx.getImageData(0, 0, 1280, 720).data);
  }
  const base = render(), images = [];
  for (const type of cueTypes) {
    const image = render([type === 'scoreboard' ? score : { ...cue, type }]);
    assert.ok(!image.equals(base), type);
    assert.ok(!images.some(other => other.equals(image)), type);
    images.push(image);
    // Each graphic paints only inside its published lane. Full screen graphics
    // bleed to the frame edge; tests/overlays.test.mjs checks the caption there.
    const lane = CUE_LANES[type];
    if (lane.bleed) continue;
    for (let y = 0; y < 720; y++) {
      const [l, r] = y >= lane.y && y < lane.y + lane.height ? [lane.x, lane.x + lane.width] : [0, 0];
      const row = y * 1280 * 4;
      for (const [x, end] of [[0, l], [r, 1280]]) {
        const slice = pixels => pixels.subarray(row + 4 * x, row + 4 * end);
        assert.ok(slice(base).equals(slice(image)), `${type}, row ${y}`);
      }
    }
  }
  assert.ok(render([{ ...cue, start: 3 }]).equals(base));
});
