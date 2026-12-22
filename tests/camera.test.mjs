import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCamera } from '../lib/camera.mjs';
import { applyCamera, cameraAt, cameraKeys, framings, motions } from '../public/core/tv-camera.mjs';

const first = { at: .25, x: 420, y: 300, zoom: 2 };
const last = { at: .75, x: 860, y: 360, zoom: 3 };

test('missing camera passes through; a camera applies a logical-stage transform', () => {
  assert.equal(normalizeCamera(undefined), undefined);
  assert.equal(applyCamera(null, { shot: 'left' }, 0), false);
  const calls = [];
  const ctx = { translate: (...p) => calls.push(['translate', ...p]), scale: (...p) => calls.push(['scale', ...p]) };
  const camera = normalizeCamera({ keyframes: [first] });
  assert.equal(applyCamera(ctx, { camera }, .5), true);
  assert.deepEqual(calls, [['translate', 640, 360], ['scale', 2, 2], ['translate', -420, -300]]);
});

test('camera contract rejects malformed presets and paths', () => {
  assert.deepEqual(normalizeCamera({ framing: 'speaker' }), { framing: 'speaker', motion: 'static', easing: 'smooth' });
  const badKeys = [[], [null], [last, first], [first, first], Array.from({ length: 33 }, (_, i) => ({ ...first, at: i / 32 }))];
  for (const bad of [{ x: -1 }, { y: 721 }, { zoom: 4.1 }, { at: NaN }, { at: 1.1 }, { x: '1' }, { zoom: Infinity }]) {
    badKeys.push([{ ...first, ...bad }]);
  }
  for (const camera of [null, [], 'wide', { framing: 'unknown' }, { motion: 'fly' }, { easing: 'fast' },
    { keyframes: [first], motion: 'push' }, { typo: 1 }, ...badKeys.map(keyframes => ({ keyframes }))]) {
    assert.throws(() => normalizeCamera(camera), /Invalid camera/);
  }
});

test('keyframes support out-of-order seeking, endpoint holds and cuts', () => {
  const sample = (easing, t) => cameraAt({ camera: { keyframes: [first, last], easing } }, t);
  assert.equal(sample('linear', 1).x, last.x);
  assert.deepEqual(sample('linear', .5), { x: 640, y: 330, zoom: 2.5 });
  assert.equal(sample('smooth', 0).x, first.x);
  assert.equal(sample('hold', .75).zoom, 3);
  assert.equal(sample('hold', .749).zoom, 2);
  assert.equal(sample('smooth', .375).zoom, 2.15625);
  assert.deepEqual(cameraAt({ camera: { keyframes: [{ ...first, x: 0, y: 720 }] } }, 0), { x: 320, y: 540, zoom: 2 });
});

test('all presets convert to editable paths without drifting or exposing stage edges', () => {
  for (const speaker of [0, 1]) for (const framing of framings) for (const motion of motions) {
    const line = { speaker, camera: normalizeCamera({ framing, motion }) };
    const path = { camera: normalizeCamera({ keyframes: cameraKeys(line) }) };
    for (const t of [0, .25, .5, .75, 1]) {
      const sample = cameraAt(line, t);
      assert.deepEqual(sample, cameraAt(path, t));
      const { x, y, zoom } = sample;
      assert.ok(x >= 640 / zoom && x <= 1280 - 640 / zoom);
      assert.ok(y >= 360 / zoom && y <= 720 - 360 / zoom);
    }
    if (framing === 'speaker') assert.equal(cameraAt(line, 0).x > 640, Boolean(speaker));
    if (framing === 'listener') assert.equal(cameraAt(line, 0).x < 640, Boolean(speaker));
  }
});
