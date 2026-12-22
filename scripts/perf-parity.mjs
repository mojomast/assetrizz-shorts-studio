// Pixel-parity harness: hashes rendered frames so cache/layout changes can be
// compared against a baseline build. Run with ASSETRIZZ_ROOT set for rig cases.
//   node scripts/perf-parity.mjs --out cache/hashes-before.json
//   node scripts/perf-parity.mjs --compare cache/hashes-before.json
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { syncStage } from '../lib/stage.mjs';
import { drawFrame } from '../public/core/tv-frame.mjs';
import { locations } from '../public/core/scenery.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;
const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const out = arg('--out'), compare = arg('--compare');
const root = process.env.ASSETRIZZ_ROOT;
const bases = root ? JSON.parse(await readFile(`${root}/selection.json`, 'utf8')) : [];
const station = { logo: 'TV', number: 15, name: 'Stage', accent: '#56efdb' };
const cases = [];

function stageEpisode({ count = 3, location = 'studio', lighting = 'day', props = [], lines, title = 'Parity', kind = 'talk' }) {
  const actors = Array.from({ length: count }, (_, i) => ({
    id: `actor-${i}`, name: ['May Bo', 'Tim Lee', 'Ada'][i % 3],
    ...(root && i < 2 ? { rig: { base: bases[i % bases.length] } } : {}),
  }));
  const placements = actors.map(({ id }, i) => ({
    actorId: id, x: 300 + i * 280, y: 500 + (i % 2) * 45,
    scale: 0.9 - i * 0.12,
    ...(i === 1 ? { end: 7, path: [{ at: 2, x: 420, y: 540 }, { at: 5, x: 700, y: 520 }] } : {}),
  }));
  return syncStage({
    id: `parity-${location}`, kind, title,
    stage: { version: 1, actors, scenes: [{ id: 'main', name: 'Main', location, lighting, placements, props }] },
    lines: lines ?? [{ duration: 6, text: 'A short caption for parity.', actorId: 'actor-0', shot: 'wide' }],
  });
}

const times = [0, 0.33, 0.7, 1.25, 2.4, 3.9, 5.2];
for (const location of locations) for (const lighting of ['day', 'dusk', 'night']) {
  const ep = stageEpisode({
    location, lighting, title: `${location} ${lighting}`,
    props: [
      { id: 'cup-1', kind: 'cup', ownerId: 'actor-0', x: 50, y: -150, scale: 0.6 },
      { id: 'lamp-1', kind: 'lamp', x: 1040, y: 540, scale: 0.8 },
      { id: 'sign-1', kind: 'sign', x: 170, y: 530, label: 'PIER 9', color: '#17646b' },
      { id: 'cake-1', kind: 'cake', x: 880, y: 550, label: 'HI' },
    ],
  });
  for (const t of times) cases.push({ name: `stage/${location}/${lighting}/720p/t${t}`, ep, w: 1280, h: 720, t });
}

// Camera moves, focus, silence and multi-line cues exercise non-identity transforms.
const camera = stageEpisode({
  location: 'park', lighting: 'dusk', count: 3, title: 'Camera',
  lines: [
    { duration: 3, text: 'Wide opening line that wraps across a couple of rows to exercise the lower third layout.', actorId: 'actor-0', shot: 'left' },
    { duration: 3, text: '', actorId: 'actor-1', shot: 'right', silent: true },
    { duration: 3, text: 'Focus group.', actorId: 'actor-2', focus: ['actor-1', 'sign-1'], zoom: 1.6 },
    { duration: 3, text: 'Keyframed camera.', actorId: 'actor-0', camera: { keyframes: [{ at: 0, x: 500, y: 330, zoom: 1.3 }, { at: 3, x: 720, y: 380, zoom: 1.8 }] } },
  ],
});
for (const t of [0.2, 1.4, 3.2, 4.5, 6.8, 8.9, 10.5, 11.7]) cases.push({ name: `stage/camera/t${t}`, ep: camera, w: 1280, h: 720, t });

const classic = (kind, rigged) => ({
  id: `classic-${kind}`, kind, title: `Classic ${kind}`, cast: ['Host', 'Guest'],
  ...(rigged ? { rigs: [{ base: bases[0] }, { base: bases[1] }] } : {}),
  lines: [
    { duration: 2.5, text: 'Welcome back to the program.', speaker: 0 },
    { duration: 2.5, text: 'Glad to be here with the latest headlines and a longer caption that pages.', speaker: 1 },
  ],
  cues: [{ type: 'ticker', title: 'LIVE', detail: 'Lantern Bay news and weather', start: 0.5, duration: 4 }],
});
for (const kind of ['news', 'talk', 'comedy', 'game', 'documentary']) for (const rigged of root ? [false, true] : [false]) {
  const ep = classic(kind, rigged);
  for (const t of [0.4, 1.7, 3.1, 4.6]) cases.push({ name: `classic/${kind}/${rigged ? 'rig' : 'art'}/t${t}`, ep, w: 1280, h: 720, t });
}

// Multiple canvas sizes and device scales, including non-integer and narrow sizes.
const sizes = [[480, 270], [500, 281], [640, 360], [960, 540], [1280, 720], [1920, 1080], [720, 1280], [1080, 1920]];
for (const [w, h] of sizes) for (const location of ['studio', 'street', 'library', 'kitchen']) {
  const ep = stageEpisode({
    location, lighting: 'night', title: `Size ${w}x${h}`,
    props: [{ id: 'balloons-1', kind: 'balloons', x: 900, y: 560 }, { id: 'bowl-1', kind: 'bowl', ownerId: 'actor-0', x: 40, y: -140 }],
  });
  for (const t of [0, 0.8, 2.6]) cases.push({ name: `size/${w}x${h}/${location}/t${t}`, ep, w, h, t });
}

const canvas = createCanvas(16, 16);
const ctx = canvas.getContext('2d');
const prepared = new Map();
for (const { ep } of cases) {
  if (prepared.has(ep)) continue;
  if (ep.rigs?.some(Boolean)) await prepareRenderCast(ep);
  prepared.set(ep, true);
}
const digests = {};
for (const { name, ep, w, h, t } of cases) {
  canvas.width = w; canvas.height = h;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  drawFrame(ctx, ep, station, t);
  digests[name] = createHash('sha256').update(ctx.getImageData(0, 0, w, h).data).digest('hex');
}
console.log(`hashed ${Object.keys(digests).length} frames (rigs: ${root ? 'yes' : 'no'})`);
if (out) { await writeFile(out, JSON.stringify(digests, null, 2) + '\n'); console.log('wrote', out); }
if (compare) {
  const before = JSON.parse(await readFile(compare, 'utf8'));
  const changed = Object.keys(digests).filter(k => before[k] !== digests[k]);
  const missing = Object.keys(before).filter(k => !(k in digests));
  console.log({ compared: Object.keys(digests).length, changed: changed.length, missing: missing.length });
  if (changed.length) console.log('changed:', changed.slice(0, 20));
  if (missing.length) console.log('missing:', missing.slice(0, 20));
  if (changed.length || missing.length) process.exitCode = 1;
}
