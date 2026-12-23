import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { drawFrame } from '../public/core/tv-frame.mjs';
import {
  locations, drawLocation, drawLocationReference, sceneryCacheStats, clearSceneryCache,
  setSceneryCacheEnabled,
} from '../public/core/scenery.mjs';
import { syncStage } from '../lib/stage.mjs';

const canvas = await import('@napi-rs/canvas').catch(() => null);
const station = { logo: 'TV', number: 15, name: 'Stage', accent: '#56efdb' };

function harness() {
  globalThis.Path2D = canvas.Path2D;
  const target = canvas.createCanvas(16, 16);
  const reference = canvas.createCanvas(16, 16);
  const size = (c, w, h) => {
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(w / 1280, 0, 0, h / 720, 0, 0);
    return ctx;
  };
  const digest = (ctx, w, h) => createHash('sha256').update(ctx.getImageData(0, 0, w, h).data).digest('hex');
  return { target, reference, size, digest };
}

function locationPair(h, location, lighting, t, w = 1280, high = 720) {
  const a = h.size(h.target, w, high);
  drawLocation(a, location, lighting, t);
  const b = h.size(h.reference, w, high);
  drawLocationReference(b, location, lighting, t);
  return { cached: a, reference: b, w, high };
}

test('scenery cache frames match uncached vectors for every location, lighting, time and size', { skip: !canvas }, () => {
  const h = harness();
  clearSceneryCache();
  try {
    const times = [0, 0.23, 1.25, 3.9];
    let checked = 0;
    for (const location of locations) for (const lighting of ['day', 'dusk', 'night']) for (const t of times) {
      const { cached, reference, w, high } = locationPair(h, location, lighting, t);
      assert.equal(h.digest(cached, w, high), h.digest(reference, w, high), `${location}/${lighting} t=${t}`);
      checked++;
    }
    for (const [w, high] of [[480, 270], [500, 281], [640, 360], [960, 540], [1920, 1080]]) {
      for (const location of ['studio', 'street', 'library', 'kitchen', 'classroom']) for (const t of [0, 0.7, 2.6]) {
        const { cached, reference } = locationPair(h, location, 'night', t, w, high);
        assert.equal(h.digest(cached, w, high), h.digest(reference, w, high), `${location} ${w}x${high} t=${t}`);
        checked++;
      }
    }
    assert.equal(checked, locations.length * 3 * 4 + 5 * 5 * 3);
  } finally { clearSceneryCache(); setSceneryCacheEnabled(true); }
});

function stageEpisode(location, lighting = 'day') {
  const actors = ['May', 'Bo'].map((name, i) => ({ id: name, name, ...(i ? { rig: undefined } : {}) }));
  const scene = {
    id: 'main', name: 'Main', location, lighting,
    placements: [
      { actorId: 'May', x: 340, y: 505, scale: .9 },
      { actorId: 'Bo', x: 760, y: 530, scale: .85, end: 5, path: [{ at: 2, x: 900, y: 520 }] },
    ],
    props: [{ id: 'mug', kind: 'cup', ownerId: 'Bo', x: 40, y: -140, scale: .6 }],
  };
  return syncStage({
    id: `perf-${location}`, kind: 'talk', title: `Frame ${location}`,
    stage: { version: 1, actors, scenes: [scene] },
    lines: [
      { duration: 3, text: 'A caption that wraps across rows when the frame is rendered at wide sizes.', actorId: 'May', shot: 'wide' },
      { duration: 3, text: '', actorId: 'Bo', shot: 'left', silent: true },
    ],
  });
}

function frameDigest(h, ep, t, w, high) {
  const ctx = h.size(h.target, w, high);
  drawFrame(ctx, ep, station, t);
  return h.digest(ctx, w, high);
}

test('drawFrame with cached scenery equals cache-disabled frames, including camera shots and odd sizes', { skip: !canvas }, () => {
  const h = harness();
  clearSceneryCache();
  try {
    const cases = [
      ['studio', [0, 0.6, 2.4, 4.1, 5.5]],
      ['library', [0, 0.6, 2.4, 4.1, 5.5]],
      ['kitchen', [0.1, 1.3, 2.9, 5.2]],
      ['classroom', [0, 0.9, 2.7, 4.6]],
      ['restaurant', [0.2, 1.8, 4.4]],
    ];
    for (const [location, times] of cases) {
      const ep = stageEpisode(location, location === 'library' ? 'night' : 'day');
      for (const [w, high] of [[1280, 720], [640, 360], [500, 281]]) for (const t of times) {
        clearSceneryCache();
        setSceneryCacheEnabled(true);
        const cached = frameDigest(h, ep, t, w, high);
        setSceneryCacheEnabled(false);
        const live = frameDigest(h, ep, t, w, high);
        setSceneryCacheEnabled(true);
        assert.equal(cached, live, `${location} ${w}x${high} t=${t}`);
        // A second frame from the warmed cache must stay identical as t changes.
        const warmed = frameDigest(h, ep, t + 0.37, w, high);
        setSceneryCacheEnabled(false);
        const liveNext = frameDigest(h, ep, t + 0.37, w, high);
        setSceneryCacheEnabled(true);
        assert.equal(warmed, liveNext, `${location} ${w}x${high} t=${t + 0.37}`);
      }
    }
  } finally { setSceneryCacheEnabled(true); clearSceneryCache(); }
});

test('scenery cache bounds, keying, eviction and bypass are enforced', { skip: !canvas }, () => {
  const h = harness();
  clearSceneryCache();
  setSceneryCacheEnabled(true);
  try {
    let ctx = h.size(h.target, 1280, 720);
    drawLocation(ctx, 'studio', 'day', 0);
    let stats = sceneryCacheStats();
    assert.equal(stats.entries, 1);
    assert.equal(stats.misses, 1);
    assert.equal(stats.hits, 0);
    assert.equal(stats.bytes, 1280 * 720 * 4);
    drawLocation(ctx, 'studio', 'day', 1);
    stats = sceneryCacheStats();
    assert.equal(stats.hits, 1);
    assert.equal(stats.entries, 1);

    // Lighting and location are separate keys.
    drawLocation(ctx, 'studio', 'night', 0);
    drawLocation(ctx, 'library', 'day', 0);
    stats = sceneryCacheStats();
    assert.equal(stats.entries, 3);
    assert.equal(stats.misses, 3);
    // Unknown locations share the street layer.
    drawLocation(ctx, 'not-a-location', 'day', .5);
    const hitsBeforeStreet = sceneryCacheStats().hits;
    drawLocation(ctx, 'street', 'day', .5);
    stats = sceneryCacheStats();
    assert.equal(stats.entries, 4);
    assert.equal(stats.misses, 4);
    assert.equal(stats.hits, hitsBeforeStreet + 1);

    // Resizing the backing store selects a different layer and matches vectors.
    for (const [w, high] of [[640, 360], [500, 281]]) {
      ctx = h.size(h.target, w, high);
      const before = sceneryCacheStats().entries;
      drawLocation(ctx, 'studio', 'day', .8);
      assert.equal(sceneryCacheStats().entries, before + 1);
      const ref = h.size(h.reference, w, high);
      drawLocationReference(ref, 'studio', 'day', .8);
      assert.equal(h.digest(ctx, w, high), h.digest(ref, w, high));
    }

    // Camera zoom transforms are not 1:1 and must bypass the cache.
    const beforeBypass = sceneryCacheStats();
    const zoom1 = h.size(h.target, 1280, 720);
    const zoom2 = h.size(h.reference, 1280, 720);
    for (const z of [zoom1, zoom2]) { z.translate(640, 360); z.scale(1.35, 1.35); z.translate(-600, -330); }
    drawLocation(zoom1, 'studio', 'day', .4);
    drawLocationReference(zoom2, 'studio', 'day', .4);
    assert.equal(h.digest(zoom1, 1280, 720), h.digest(zoom2, 1280, 720));
    const afterBypass = sceneryCacheStats();
    assert.equal(afterBypass.entries, beforeBypass.entries);
    assert.equal(afterBypass.bypass, beforeBypass.bypass + 1);

    // Filling past the byte budget evicts old layers and keeps totals bounded.
    clearSceneryCache();
    for (let i = 0; i < 14; i++) {
      const w = 1264 + i * 8, high = 720;
      const c = h.size(h.target, w, high);
      drawLocation(c, 'studio', 'day', i / 10);
      const s = sceneryCacheStats();
      assert.ok(s.bytes <= s.maxBytes, `bytes ${s.bytes} > ${s.maxBytes}`);
      assert.ok(s.entries * w * high * 4 >= s.bytes);
      assert.ok(s.paths <= s.pathLimit);
    }
    const evicted = sceneryCacheStats();
    assert.ok(evicted.evictions > 0);
    assert.ok(evicted.entries < 14);
    assert.ok(evicted.bytes <= evicted.maxBytes);
    // The most recently drawn size is still a hit.
    const newest = 1264 + 13 * 8;
    const hitCtx = h.size(h.target, newest, 720);
    const hitsBefore = sceneryCacheStats().hits;
    drawLocation(hitCtx, 'studio', 'day', .2);
    assert.equal(sceneryCacheStats().hits, hitsBefore + 1);

    // Disabling the cache bypasses storage but leaves rendering identical.
    clearSceneryCache();
    setSceneryCacheEnabled(false);
    const off = h.size(h.target, 640, 360);
    drawLocation(off, 'library', 'night', 1.1);
    const refOff = h.size(h.reference, 640, 360);
    drawLocationReference(refOff, 'library', 'night', 1.1);
    assert.equal(h.digest(off, 640, 360), h.digest(refOff, 640, 360));
    const disabled = sceneryCacheStats();
    assert.equal(disabled.enabled, false);
    assert.equal(disabled.entries, 0);
    assert.equal(disabled.misses, 0);
    assert.equal(disabled.hits, 0);
  } finally { setSceneryCacheEnabled(true); clearSceneryCache(); }
});
