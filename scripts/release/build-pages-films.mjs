// Add every film on main that the Pages site does not have yet. Local only: writes into a gh-pages checkout.
// Usage: node scripts/release/build-pages-films.mjs <pagesDir> [--voices <dir of <filmId>.wav mixes>]
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, makeKit, mixAd} from '../../lib/commercials/kit.mjs';
import {encodeWav} from '../../lib/sound-library.mjs';
import {setCanvasFactory} from '../../lib/commercials/canvas.mjs';
import {makeCine} from '../../lib/originals/cine.mjs';
import {prepareRenderCast} from '../../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D; setCanvasFactory(createCanvas);
const ROOT = process.cwd(), PAGES = path.resolve(process.argv[2]), ENGINE = path.join(PAGES, 'engine');
const manifestPath = path.join(PAGES, 'movies/manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath));
const have = new Set(manifest.movies.flatMap(m => [m.id, m.filmId, ...(m.chapters ?? []).map(c => c.filmId)]));

const GROUPS = {
  'field-notes-mara-reed': ['Field Notes with Mara Reed', /^field-notes-mara-reed/],
  'outrun-the-pack': ['Outrun the Pack', /^outrun-the-pack-/],
  'brick-and-shorty': ['Brick & Shorty', /^brick-and-shorty-/],
  'painted-bench': ['The Painted Bench', /^painted-bench-ch/],
  'happy-anniversary': ['Happy Anniversary', /^happy-anniversary-p\d/],
};
const ids = fs.readdirSync('lib/originals/films').map(f => f.slice(0, -4))
  .filter(id => !/-(art|script)$/.test(id) && !id.startsWith('bumper-') && !have.has(id)).sort();

const copied = new Set();
function copyModule(rel) {               // rel is repo-relative, e.g. lib/originals/films/x.mjs
  if (copied.has(rel)) return; copied.add(rel);
  const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  for (const [, spec] of source.matchAll(/(?:from\s+|import\s*\(\s*|^import\s+)['"](\.[^'"]+)['"]/gm))
    copyModule(path.normalize(path.join(path.dirname(rel), spec)));
  const dest = path.join(ENGINE, rel);
  if (fs.existsSync(dest)) return;       // never replace what already serves published titles
  let text = source;
  if (text.includes("'@napi-rs/canvas'")) {
    let shim = path.relative(path.dirname(rel), 'lib/originals/browser-canvas.mjs');
    if (!shim.startsWith('.')) shim = './' + shim;
    text = text.replaceAll("'@napi-rs/canvas'", `'${shim}'`);
  }
  fs.mkdirSync(path.dirname(dest), {recursive: true}); fs.writeFileSync(dest, text);
}

const run = (args, input) => { const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', ...args], {input}); if (r.status) throw Error(String(r.stderr)); };

async function load(id) {
  const film = (await import(path.join(ROOT, `lib/originals/films/${id}.mjs`))).default;
  const episode = castEpisode(film); const cast = await prepareRenderCast(episode);
  const ads = {};
  for (const adId of film.ads ?? []) {
    const ad = (await import(path.join(ROOT, `lib/commercials/ads/${adId}.mjs`))).default, ep = castEpisode(ad);
    await prepareRenderCast(ep); ads[adId] = {ad, kit: makeKit(createCanvas(2, 2).getContext('2d'), ad, ep)};
    copyModule(`lib/commercials/ads/${adId}.mjs`);
  }
  return {film, episode, ads, errors: cast?.errors};
}
function frame({film, episode, ads}, t) {
  const canvas = createCanvas(1280, 720), ctx = canvas.getContext('2d'), k = makeCine(ctx, film, episode, {ads});
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1280, 720); ctx.save(); k.at(t); film.draw(k); ctx.restore(); return canvas;
}
function artwork(entry, title, dir) {
  const shot = frame(entry, Math.min(entry.film.seconds - 1, entry.film.seconds * .18));
  const webp = (canvas, name) => fs.writeFileSync(path.join(dir, name), canvas.toBuffer('image/webp', 84));
  webp(shot, 'backdrop.webp');
  const cover = createCanvas(600, 900), x = cover.getContext('2d');
  x.drawImage(shot, 400, 0, 480, 720, 0, 0, 600, 900);
  const g = x.createLinearGradient(0, 480, 0, 900); g.addColorStop(0, '#0000'); g.addColorStop(.6, '#000d'); g.addColorStop(1, '#000');
  x.fillStyle = g; x.fillRect(0, 480, 600, 420);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '64px Anton';
  const words = title.toUpperCase().split(' '), rows = [''];
  for (const w of words) { const next = (rows.at(-1) + ' ' + w).trim(); if (x.measureText(next).width > 540 && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = next; }
  rows.forEach((row, i) => x.fillText(row, 300, 850 - (rows.length - 1 - i) * 72, 560));
  webp(cover, 'cover.webp');
}

const groups = new Map();
for (const id of ids) {
  const key = Object.keys(GROUPS).find(g => GROUPS[g][1].test(id)) ?? id;
  (groups.get(key) ?? groups.set(key, []).get(key)).push(id);
}
const added = [], lines = [], problems = [];
for (const [movieId, filmIds] of groups) {
  const dir = path.join(PAGES, 'movies', movieId), chapters = []; let first;
  fs.mkdirSync(path.join(dir, 'audio'), {recursive: true});
  for (const [n, id] of filmIds.entries()) {
    const entry = await load(id); first ??= entry;
    const {film} = entry; if (entry.errors?.length) problems.push([id, entry.errors]);
    copyModule(`lib/originals/films/${id}.mjs`);
    const name = filmIds.length > 1 ? id : 'film', out = path.join(dir, 'audio', name + '.m4a'), mix = fs.existsSync(out) ? null : mixAd(film);
    if (mix) { const wav = encodeWav(mix.left, mix.right);
    run(['-i', 'pipe:0', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out], wav); }
    film.lines.forEach((l, i) => lines.push({film: id, i, from: l.from, to: l.to, who: l.who ?? 'Narrator', text: l.text}));
    chapters.push({id: `ch${String(n + 1).padStart(2, '0')}`, number: n + 1, title: film.title, tagline: film.tagline, seconds: film.seconds, duration: film.seconds,
      lines: film.lines.length, voicedLines: 0, filmId: id, audio: `movies/${movieId}/audio/${name}.m4a`});
    console.log('built', id);
  }
  const series = filmIds.length > 1, title = series ? GROUPS[movieId][0] : first.film.title;
  artwork(first, title, dir);
  added.push({id: movieId, title, subtitle: `RizzTV Original · ${first.film.tagline}`, duration: chapters.reduce((a, c) => a + c.duration, 0),
    chapterCount: chapters.length, unit: series ? 'episodes' : 'shorts', ...(series ? {} : {type: 'film', filmId: filmIds[0]}), chapters,
    kind: series ? 'series' : 'short', year: '2026', genres: ['RizzTV Originals', series ? 'Series' : 'Short', 'Comedy'],
    keywords: ['rizztv originals', title.toLowerCase()], synopsis: first.film.tagline, maturity: 'TV-PG',
    cover: `movies/${movieId}/cover.webp`, backdrop: `movies/${movieId}/backdrop.webp`});
}

const entryPath = path.join(ENGINE, 'films-entry.mjs');
let entrySource = fs.readFileSync(entryPath, 'utf8');
const newIds = [...groups.values()].flat(), varName = id => 'f_' + id.replaceAll('-', '_');
const imports = newIds.map(id => `import ${varName(id)} from './lib/originals/films/${id}.mjs';`).join('\n');
entrySource = entrySource.replace('export const FILMS = {', `${imports}\nexport const FILMS = {\n${newIds.map(id => `  '${id}': ${varName(id)},`).join('\n')}`);
fs.writeFileSync(entryPath, entrySource);
manifest.movies.push(...added);
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
console.log({titles: added.length, films: newIds.length, lines: lines.length, problems});
