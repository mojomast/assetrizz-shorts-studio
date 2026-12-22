import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCues } from '../lib/graphics.mjs';
import { activeCues, cueReadout, drawCues } from '../public/core/tv-cues.mjs';

const base = { start: 60, duration: 61, title: 'North', detail: 'South' };

test('chart and weather accept only their own bounded integer fields', () => {
  for (const [type, key, min, max] of [['chart', 'percent', 0, 100], ['weather', 'celsius', -100, 100]]) {
    for (const value of [min, 0, max]) {
      const cue = { ...base, type, [key]: value };
      assert.deepEqual(normalizeCues([cue]), [cue]);
      assert.throws(() => normalizeCues([{ ...cue, type: 'location' }]), /unknown field/);
    }
    for (const value of [undefined, null, '1', NaN, Infinity, 0.1, min - 1, max + 1]) {
      assert.throws(() => normalizeCues([{ ...base, type, [key]: value }]), new RegExp(key));
    }
  }
});

test('episode clock and countdown follow seeks and keep running behind a promo', () => {
  const [clock, timer, promo] = normalizeCues([
    { ...base, type: 'clock', duration: 120 },
    { ...base, type: 'countdown' },
    { ...base, type: 'coming-up', start: 62, duration: 4 },
  ]);
  const at = t => activeCues([clock, timer, promo], t)[0];
  assert.equal(cueReadout(at(60), 60), '01:01');
  assert.equal(at(63), promo);
  assert.equal(cueReadout(at(66), 66), '00:55');
  assert.equal(cueReadout(at(120.99), 120.99), '00:01');
  assert.equal(cueReadout(at(121), 121), '02:01');
  assert.equal(cueReadout(at(61), 61), '01:00');
  assert.equal(cueReadout(clock, 14999.9), '249:59');
});

const canvas = await import('@napi-rs/canvas').catch(() => null);
test('percentage fill and signed temperature change rendered pixels', { skip: !canvas }, () => {
  function render(fields) {
    const ctx = canvas.createCanvas(1280, 102).getContext('2d');
    ctx.translate(0, -438);
    drawCues(ctx, { cues: normalizeCues([{ ...base, ...fields }]) }, {}, 61);
    return ctx;
  }
  const middle = percent => [...render({ type: 'chart', percent }).getImageData(800, 50, 1, 1).data];
  assert.deepEqual(middle(0), middle(45));
  assert.notDeepEqual(middle(45), middle(55));
  const temperature = celsius => render({ type: 'weather', celsius }).getImageData(470, 0, 160, 102).data;
  assert.notDeepEqual(temperature(-18), temperature(18));
});
