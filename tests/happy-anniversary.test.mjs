import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

const PARTS = [
  'happy-anniversary-p1',
  'happy-anniversary-p2',
  'happy-anniversary-p3',
  'happy-anniversary-p4'
];

test('The Tech Guy: Happy Anniversary spans 600s across 4 parts', async () => {
  let total = 0;
  for (const id of PARTS) {
    const {default: film} = await import(`../lib/originals/films/${id}.mjs`);
    assert.equal(film.id, id);
    assert.equal(film.seconds, 150);
    assert.equal(film.cast.leo?.name, 'Leo Lafenetre');
    assert.ok(film.lines.length >= 15, `${id} should have full dialogue`);
    for (let i = 0; i < film.lines.length; i++) {
      const l = film.lines[i];
      const need = 0.6 + l.text.length / 20;
      assert.ok(l.to - l.from >= need - 0.05, `${id} line "${l.text}" too short`);
      if (i > 0) {
        assert.ok(l.from >= film.lines[i - 1].to - 0.001, `${id} line overlap at ${l.from}s`);
      }
    }
    total += film.seconds;
  }
  assert.equal(total, 600);
});

for (const id of PARTS) {
  test(`${id} draws deterministically and mixes continuous audio`, async () => {
    const {default: film} = await import(`../lib/originals/films/${id}.mjs`);
    const episode = castEpisode(film);
    await prepareRenderCast(episode);
    const paint = (t) => {
      const canvas = createCanvas(320, 180);
      const ctx = canvas.getContext('2d');
      ctx.scale(0.25, 0.25);
      const k = makeCine(ctx, film, episode);
      k.at(t);
      film.draw(k);
      k.captions();
      return Buffer.from(ctx.getImageData(0, 0, 320, 180).data.buffer);
    };
    for (const t of [0.5, 30, 60, 90, 120, 145]) paint(t);
    const sample = paint(75);
    paint(12);
    assert.ok(sample.equals(paint(75)), `${id} frame must be a pure function of time`);
    const {levels} = mixAd(film);
    assert.equal(levels.length, film.seconds);
    const quiet = levels.slice(0, -1).filter((d) => d < -48).length;
    assert.equal(quiet, 0, `${id} should have no silent seconds`);
  });
}
