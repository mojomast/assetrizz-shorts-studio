import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { syncStage } from '../lib/stage.mjs';
import { drawFrame } from '../public/core/tv-frame.mjs';
import { rigGeometry } from '../public/core/tv-rigs.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;
const root = process.env.ASSETRIZZ_ROOT;
assert(root && global.gc, 'Set ASSETRIZZ_ROOT and use node --expose-gc');
const selection = await readFile(join(root, 'selection.json'));
assert.equal(createHash('sha256').update(selection).digest('hex'),
  'a0f1b483e0287f394c90352c5c38712520bb1e7163e757ab54053abe6ce891a2');
const bases = JSON.parse(selection);
const station = { logo: 'TV', number: 15, name: 'Stage' };
const frame = createCanvas(1280, 720), ctx = frame.getContext('2d');
const sheet = createCanvas(720, 810), tiles = sheet.getContext('2d');
// Portable peak memory: the OS high-water mark (ru_maxrss, KiB on Windows
// and Linux) combined with a live RSS sample so platforms without a high-water
// mark still report a lower bound. Darwin reports ru_maxrss in bytes.
function peakBytes(){
  let peak = process.memoryUsage.rss();
  const { maxRSS } = process.resourceUsage();
  if (Number.isFinite(maxRSS) && maxRSS > 0) peak = Math.max(peak, process.platform === 'darwin' ? maxRSS : maxRSS * 1024);
  return peak;
}
const peakMB = () => peakBytes() / 1e6;
const round = n => Number(n.toFixed(2));

function makeEpisode(count) {
  const columns = Math.min(8, Math.max(1, count)), rows = Math.ceil(count / columns);
  const actors = Array.from({ length: count }, (_, i) => ({
    id: `actor-${i}`, name: `Actor ${i}`, rig: { base: bases[i % bases.length] }
  }));
  const placements = actors.map(({ id }, i) => ({
    actorId: id, x: 40 + (i % columns + .5) * 1200 / columns,
    y: 125 + (Math.floor(i / columns) + 1) * 565 / rows,
    scale: Math.min(1.2, 5 / columns, 1.25 / rows)
  }));
  const scene = { id: 'set', name: 'Studio', location: 'studio', placements, props: [] };
  return syncStage({ id: 'bench', kind: 'talk', title: `Cast: ${count}`,
    stage: { version: 1, actors, scenes: [scene] },
    lines: [{ duration: 3, text: '', actorId: null, silent: true, shot: 'wide' }] });
}

async function measure(count, tile) {
  const episode = makeEpisode(count);
  const start = performance.now();
  await prepareRenderCast(episode);
  const prepMs = performance.now() - start;
  for (let i = 0; i < count; i++) assert(rigGeometry(episode, i), `Unprepared seat ${i}`);
  const samples = [];
  for (let i = 0; i < 45; i++) {
    const before = performance.now();
    drawFrame(ctx, episode, station, i / 30);
    ctx.getImageData(640, 360, 1, 1); // Force raster completion without a full-frame copy.
    if (i >= 5) samples.push(performance.now() - before);
    assert(peakMB() < 345, `RSS ${peakMB()} MB at ${count}:${i}`);
  }
  tiles.drawImage(frame, tile % 2 * 360, Math.floor(tile / 2) * 202.5, 360, 202.5);
  samples.sort((a, b) => a - b);
  const mean = samples.reduce((a, b) => a + b) / samples.length;
  console.log({ count, prepMs: round(prepMs), meanMs: round(mean), p95Ms: round(samples[37]),
    fps: round(1000 / mean), rssMB: round(process.memoryUsage.rss() / 1e6), peakMB: round(peakMB()) });
}

for (const [tile, count] of [0, 1, 2, 4, 8, 16, 32].entries()) {
  await measure(count, tile);
  await setImmediate();
  global.gc();
  await setImmediate(); // Let native finalizers run before loading the next cast.
}
// Honor TMPDIR on every platform (Windows os.tmpdir() ignores it).
const outDir = process.env.TMPDIR || tmpdir();
await mkdir(outDir, { recursive: true });
const path = join(outDir, 'bench-stage.png');
await writeFile(path, sheet.toBuffer('image/png'));
console.log({ path, peakMB: round(peakMB()) });
