import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sets } from '../lib/sets.mjs';
import { drawBackdrop } from '../public/core/tv-sets.mjs';

test('backdrop choices have unique IDs and unknown choices leave the default stage available', () => {
  assert.equal(new Set(sets.map(({ id }) => id)).size, sets.length);
  for (const { id, title } of sets) {
    assert.match(id, /^[a-z][a-z0-9-]*$/);
    assert.ok(title.trim());
  }
  for (const id of [undefined, '', 'unknown', 'constructor', '__proto__']) {
    assert.equal(drawBackdrop(null, id, 0), false);
  }
});

test('all listed backdrops cover the frame, animate independently of playback history and restore camera state', async t => {
  const canvas = await import('@napi-rs/canvas').catch(() => null);
  if (!canvas) return t.skip('optional canvas renderer unavailable');
  const previous = globalThis.Path2D;
  globalThis.Path2D = canvas.Path2D;
  t.after(() => {
    if (previous === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previous;
  });
  const ctx = canvas.createCanvas(320, 180).getContext('2d');
  ctx.scale(.25, .25);
  const transform = ctx.getTransform();
  function render(id, seconds) {
    ctx.clearRect(0, 0, 1280, 720);
    assert.equal(drawBackdrop(ctx, id, seconds), true, id);
    assert.deepEqual(ctx.getTransform(), transform, id);
    assert.equal(ctx.lineCap, 'butt', id);
    const { data } = ctx.getImageData(0, 0, 320, 180);
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 255) assert.fail(`${id}: transparent pixel ${i >> 2}`);
    }
    return createHash('sha256').update(data).digest('hex');
  }
  const frames = new Set();
  for (const { id } of sets) {
    const first = render(id, 0);
    assert.notEqual(render(id, 2.75), first, id);
    assert.equal(render(id, 0), first, id);
    frames.add(first);
  }
  assert.equal(frames.size, sets.length);
});
