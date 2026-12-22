import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { seed } from '../lib/network.mjs';
import { drawFrame, shotPlan } from '../public/core/tv-frame.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';

async function inventory(input, id) {
  const source = input ? JSON.parse(readFileSync(input === '-' ? 0 : input, 'utf8'))
    : (await import('../lib/shows.mjs')).recipes.map((await import('../lib/production-pack.mjs')).stageRecipe);
  const data = source.network ?? source;
  const list = Array.isArray(data) ? data : data.episodes ?? [data];
  const selected = id === undefined ? list : list.filter(e => e.id === id);
  if (!selected.length) throw new Error('No matching episodes');
  if (new Set(selected.map(e => e.id)).size !== selected.length) throw new Error('Duplicate episode ID');
  // Validate before planning shots: the renderer assumes legal camera directives.
  const { episodes, stations } = seed(selected, 0);
  return episodes.map(show => ({ show, station: data.stations?.find(s => s.playlist.includes(show.id))
    ?? stations.find(s => s.playlist.includes(show.id)) }));
}

// Sample between the masthead and captions, so graphics cannot hide a missing set.
function blank(ctx) {
  const { data } = ctx.getImageData(0, 70, 480, 130);
  let sum = 0, squares = 0;
  for (let i = 0; i < data.length; i += 4) {
    const y = (.213 * data[i] + .715 * data[i+1] + .072 * data[i+2]) * data[i+3] / 255;
    sum += y;
    squares += y * y;
  }
  const n = data.length / 4;
  return squares / n - (sum / n) ** 2 < 9;
}

function review({ show, station }, out, createCanvas) {
  const shots = show.stage ? show.lines.map(l=>JSON.stringify([l.sceneId,l.camera,l.focus??(l.shot==='auto'?l.actorId:l.shot),l.zoom])) : shotPlan(show);
  const seen = new Map(), findings = [], frames = [], sheets = [];
  const frame = createCanvas(480, 270), ctx = frame.getContext('2d');
  let sheet, grid, seconds = 0, held = 0, cuts = 0;
  for (const [i, line] of show.lines.entries()) {
    const { duration, speaker, text } = line;
    const shot = shots[i], time = seconds + duration / 2;
    const flag = (code, message, severity = 'warning') => findings.push({ line: i+1, severity, code, message });
    const before = findings.length;
    const wpm = text.split(/\s+/).length * 60 / duration;
    if (!line.silent&&(wpm > 210 || (duration >= 5 && wpm < 60))) flag('pace', `${Math.round(wpm)} words/min`);
    const key = text.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
    if (!line.silent&&seen.has(key)) flag('repeat', `Repeats line ${seen.get(key)}`);
    else seen.set(key, i+1);
    if (!show.stage&&!['wide', 'left', 'right'].includes(shot)) flag('camera', `Unresolved shot: ${shot}`, 'error');
    if (i && shot !== shots[i-1]) {
      cuts++;
      held = 0;
    }
    held += duration;
    if (held > 20 && held - duration <= 20) flag('hold', `More than 20s on ${shot}`);
    if (shot === (speaker ? 'left' : 'right') && duration > 2) flag('reaction', 'Long single on the listener');
    const cps = Array.from(text).length / duration;
    ctx.font = 'bold 29px Arial, sans-serif';
    if (!line.silent&&(cps > 20 || ctx.measureText(text).width > 2 * 1104)) {
      flag('caption', `${cps.toFixed(1)} characters/s; check reading time and page breaks`);
    }

    ctx.clearRect(0, 0, frame.width, frame.height);
    drawFrame(ctx, show, station, time);
    if (blank(ctx)) flag('blank', 'Near-flat picture behind graphics', 'error');
    const cell = i % 12;
    if (!cell) {
      const count = Math.min(12, show.lines.length - i);
      sheet = createCanvas(496 * Math.min(3, count), 310 * Math.ceil(count / 3));
      grid = sheet.getContext('2d');
      grid.fillStyle = '#101827';
      grid.fillRect(0, 0, sheet.width, sheet.height);
      grid.font = '16px sans-serif';
      sheets.push(`${show.id}-${sheets.length + 1}.png`);
    }
    const x = 8 + cell % 3 * 496, y = 8 + Math.floor(cell / 3) * 310;
    grid.drawImage(frame, x, y);
    const codes = findings.slice(before).map(f => f.code).join(', ');
    grid.fillStyle = codes ? '#ffcb71' : '#a4efd6';
    grid.fillText(`#${i+1}   ${time.toFixed(2)}s   ${shot}   ${codes}`, x, y+292, 478);
    frames.push({ line: i+1, time, shot, sheet: sheets.at(-1) });
    if (cell === 11 || i === show.lines.length - 1) writeFileSync(join(out, sheets.at(-1)), sheet.toBuffer('image/png'));
    seconds += duration;
  }
  return { id: show.id, title: show.title, station: station.id, seconds, cuts, sheets, frames, findings };
}

async function main() {
  const { values } = parseArgs({ options: {
    input: { type: 'string' }, episode: { type: 'string' }, out: { type: 'string', default: 'cache/review' },
    strict: { type: 'boolean' }, help: { type: 'boolean', short: 'h' },
  }});
  if (values.help) return console.log('node scripts/review.mjs [--input FILE|-] [--episode ID] [--out DIR] [--strict]');
  const entries = await inventory(values.input, values.episode);
  const { createCanvas, Path2D } = await import('@napi-rs/canvas');
  globalThis.Path2D ??= Path2D;
  mkdirSync(values.out, { recursive: true });
  const episodes=[];
  for(const entry of entries){
    await prepareRenderCast(entry.show);
    episodes.push(review(entry,values.out,createCanvas));
  }
  const findings = episodes.flatMap(e => e.findings);
  const errors = findings.filter(f => f.severity === 'error').length;
  const warnings = findings.length - errors;
  const file = join(values.out, 'report.json');
  writeFileSync(file, JSON.stringify({ errors, warnings, episodes }, null, 2) + '\n');
  console.log(`${episodes.length} episodes; ${errors} errors, ${warnings} warnings. ${file}`);
  if (errors || (values.strict && warnings)) process.exitCode = 1;
}

main().catch(error => {
  console.error(`Review failed: ${error.message}`);
  process.exitCode = 2;
});
