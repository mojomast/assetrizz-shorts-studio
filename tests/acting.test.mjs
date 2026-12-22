import test from 'node:test';
import assert from 'node:assert/strict';
import { actingPresets, normalizeActing } from '../lib/acting.mjs';
import { drawCast } from '../public/core/tv-art.mjs';

test('optional acting preserves old lines and allows one-sided direction', () => {
  assert.equal(normalizeActing(undefined), undefined);
  assert.deepEqual(normalizeActing({reaction:'nod'}), {action:'auto', reaction:'nod', intensity:1});
  assert.deepEqual(normalizeActing({action:'point', intensity:0}), {action:'point', reaction:'auto', intensity:0});
});

test('reject malformed cues before rendering', () => {
  for (const value of [null, false, [], 'wave', {action:'constructor'}, {reaction:'bad'}, {action:3}]) {
    assert.throws(() => normalizeActing(value), /Acting/);
  }
  for (const intensity of [-.01, 1.01, NaN, Infinity, null, '0.5']) {
    assert.throws(() => normalizeActing({intensity}), /intensity/);
  }
});

test('poses are distinct, seekable and return to the unmodified shot', async t => {
  const canvas = await import('@napi-rs/canvas').catch(err => {
    if (err.code !== 'ERR_MODULE_NOT_FOUND') throw err;
  });
  if (!canvas) return t.skip('optional Canvas renderer unavailable');
  const previous = globalThis.Path2D;
  globalThis.Path2D = canvas.Path2D;
  t.after(() => {
    if (previous === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = previous;
  });
  function frame(acting, progress=.5) {
    const ctx = canvas.createCanvas(320,180).getContext('2d');
    ctx.scale(.25,.25);
    drawCast(ctx,'talk',1,.31,['Ari','Jo'],{acting:normalizeActing(acting)},progress);
    return Buffer.from(ctx.getImageData(0,0,320,180).data).toString('base64');
  }
  const base = frame();
  for (const role of ['action','reaction']) {
    const shots = new Set(actingPresets.map(id => frame({[role]:id})));
    assert.equal(shots.size,actingPresets.length);
    assert.ok(shots.has(base));
  }
  const cue = {action:'wave',reaction:'laugh'};
  const mid = frame(cue);
  for (const p of [1,0]) assert.ok(frame(cue,p) === base);
  assert.ok(frame({...cue,intensity:0}) === base);
  assert.ok(frame({...cue,intensity:.5}) !== mid);
  assert.ok(frame(cue,.1) === frame({action:'wave'},.1));
  assert.ok(frame(cue) === mid);
});
