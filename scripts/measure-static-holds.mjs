// Static-hold measurement for rendered episodes. Replicates the independent QA
// 4 fps frame-difference analysis (cache/qa-wave2/static-holds.json):
//   ffmpeg -> fps=4, scale=320:180, JPEG q:v 2 frames (the JPEG intermediate is
//   part of the original analysis and changes frame-difference values);
//   region rows 46..118, cols 10..310 of the 180p sample;
//   mean absolute luminance difference between consecutive samples;
//   static when diff < 0.6 (out of 255).
// Validated: running it on the QA baseline MP4s reproduces
// cache/qa-wave2/static-holds.json values.
// Usage: node scripts/measure-static-holds.mjs <mediaDir> [--out file.json] [--only id,id] [--quiet]
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {createCanvas, loadImage} from '@napi-rs/canvas';

const {values, positionals} = parseArgs({allowPositionals: true, options: {
  out: {type: 'string'}, only: {type: 'string', default: ''}, quiet: {type: 'boolean'}
}});
const W = 320, H = 180, X0 = 10, X1 = 310, Y0 = 46, Y1 = 118, FPS = 4, THRESHOLD = 0.6;
// Python's round() uses half-to-even; JS toFixed() rounds halves up. The QA
// baseline was produced with Python round(), so mirror it exactly.
function round(value, digits) {
  const factor = 10 ** digits;
  const scaled = value * factor;
  const floor = Math.floor(scaled);
  const diff = scaled - floor;
  let rounded;
  if (Math.abs(diff - 0.5) < 1e-9) rounded = floor % 2 === 0 ? floor : floor + 1;
  else rounded = Math.round(scaled);
  return Number((rounded / factor).toFixed(digits));
}

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

export async function measureEpisode(file) {
  const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'static-holds-'));
  try {
    const decode = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file,
      '-vf', `fps=${FPS},scale=${W}:${H}`, '-q:v', '2', join(tmp, '%05d.jpg')], {encoding: 'utf8'});
    if (decode.status !== 0) throw new Error(`ffmpeg failed for ${file}: ${decode.stderr}`);
    const files = readdirSync(tmp).filter(name => name.endsWith('.jpg')).sort();
    const size = (X1 - X0) * (Y1 - Y0);
    let prev = null;
    const diffs = [];
    for (const name of files) {
      const image = await loadImage(join(tmp, name));
      ctx.drawImage(image, 0, 0, W, H);
      const {data} = ctx.getImageData(0, 0, W, H);
      const cur = new Uint8Array(size);
      let k = 0;
      for (let y = Y0; y < Y1; y++) {
        for (let x = X0; x < X1; x++, k++) {
          const p = (y * W + x) * 4;
          // Same ITU-R 601-2 fixed-point luma as Pillow's convert('L').
          cur[k] = (data[p] * 19595 + data[p + 1] * 38470 + data[p + 2] * 7471 + 0x8000) >> 16;
        }
      }
      if (prev) {
        let sum = 0;
        for (let i = 0; i < size; i++) sum += Math.abs(cur[i] - prev[i]);
        diffs.push(sum / size);
      }
      prev = cur;
    }
    const samples = files.length;
    const flags = diffs.map(diff => diff < THRESHOLD);
    const runs = [];
    let run = 0;
    for (let i = 0; i < flags.length; i++) {
      if (flags[i]) { run++; continue; }
      if (run) { runs.push({length: run, start: i - run + 1, end: i + 1}); run = 0; }
    }
    if (run) runs.push({length: run, start: flags.length - run + 1, end: flags.length});
    const toRow = item => [round(item.length / FPS, 2), round(item.start / FPS, 2), round(item.end / FPS, 2)];
    const longest = [...runs].sort((a, b) => b.length - a.length || a.start - b.start).slice(0, 6).map(toRow);
    const sorted = [...diffs].sort((a, b) => a - b);
    const median = sorted.length ? (sorted.length % 2 ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2) : 0;
    const mean = diffs.length ? diffs.reduce((sum, value) => sum + value, 0) / diffs.length : 0;
    const staticCount = flags.filter(Boolean).length;
    const longRuns = runs.filter(item => item.length / FPS >= 1.5 - 1e-9);
    return {
      samples,
      durationApprox: round(samples / FPS, 1),
      staticFraction: round(diffs.length ? staticCount / diffs.length : 0, 3),
      medianDiff: round(median, 2),
      meanDiff: round(mean, 2),
      longestStaticRuns: longest,
      countStaticGte1_5s: longRuns.length,
      staticShareOfTimeInRunsGte1_5s: round(longRuns.reduce((sum, item) => sum + item.length / FPS, 0) / (samples / FPS), 3)
    };
  } finally {
    rmSync(tmp, {recursive: true, force: true});
  }
}

async function main() {
  const dir = resolve(positionals[0] || 'data/flagships');
  if (!existsSync(dir)) throw new Error(`Media directory not found: ${dir}`);
  const only = new Set(values.only.split(',').map(s => s.trim()).filter(Boolean));
  const files = readdirSync(dir).filter(name => name.endsWith('.mp4') && (!only.size || only.has(name.slice(0, -4)))).sort();
  if (!files.length) throw new Error(`No MP4 files in ${dir}`);
  const report = {};
  for (const name of files) {
    const id = name.slice(0, -4);
    report[id] = await measureEpisode(join(dir, name));
    if (!values.quiet) console.log(id, JSON.stringify(report[id]));
  }
  if (values.out) {
    const target = resolve(values.out);
    mkdirSync(dirname(target), {recursive: true});
    writeFileSync(target, JSON.stringify(report, null, 1) + '\n');
    if (!values.quiet) console.log('wrote', target);
  }
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (invokedDirectly) await main();
