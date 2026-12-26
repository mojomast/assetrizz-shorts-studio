import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {W, H} from '../lib/commercials/kit.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

const SETS = ['paper-wild', 'patent-pending', 'side-quests', 'silent-reels', 'lantern-tales',
  'punctuation', 'made-up-numbers', 'ink-hours', 'night-signal', 'dough-club'];
const file = name => new URL(`../lib/originals/films/set-${name}.mjs`, import.meta.url);
const load = async name => (await import(file(name))).default;

test('ten sets have distinct ids, titles and thirty distinct pieces', async () => {
  const films = await Promise.all(SETS.map(load));
  assert.equal(new Set(films.map(f => f.id)).size, 10);
  assert.equal(new Set(films.map(f => f.title)).size, 10);
  assert.equal(new Set(films.flatMap(f => f.segments)).size, 30);
});

for (const name of SETS) {
  test(`set-${name}: 90 seconds, readable lines, browser-safe source`, async () => {
    const film = await load(name);
    assert.equal(film.id, `set-${name}`);
    assert.equal(film.seconds, 90);
    let end = 0;
    for (const l of film.lines) {
      assert.ok(l.from >= end, `overlap at ${l.from}`);
      assert.ok(l.to <= film.seconds);
      assert.ok(l.to - l.from >= 0.6 + l.text.length / 20 - 1e-9, `too fast: ${l.text}`);
      end = l.to;
    }
    assert.doesNotMatch(readFileSync(file(name), 'utf8'), /from ['"](node:|@napi-rs)/);
  });

  test(`set-${name}: every piece draws, and the same time draws the same frame`, async () => {
    const film = await load(name);
    const frame = t => {
      const canvas = createCanvas(W, H);
      const k = makeCine(canvas.getContext('2d'), film, {}, {});
      k.at(t);
      film.draw(k);
      k.captions();
      return canvas.toBuffer('image/png');
    };
    const times = [1, 15, 29, 45, 75, 89];
    const first = times.map(frame);
    times.forEach((t, i) => assert.ok(first[i].equals(frame(t)), `frame at ${t}s differs`));
    assert.equal(new Set(first.map(b => b.toString('base64'))).size, times.length);
  });
}
