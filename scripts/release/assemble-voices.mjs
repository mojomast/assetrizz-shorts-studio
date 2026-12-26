// Mix downloaded voice lines over each title's sound bed and update the Pages checkout.
// Usage: node scripts/release/assemble-voices.mjs <pagesDir> <voicesDir with <title>/<i>.ogg>
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const [PAGES, VOICES] = process.argv.slice(2).map(p => path.resolve(p));
const lines = JSON.parse(fs.readFileSync('scripts/release/lines.json'));
const manifestPath = path.join(PAGES, 'movies/manifest.json'), manifest = JSON.parse(fs.readFileSync(manifestPath));
const ff = (cmd, args) => { const r = spawnSync(cmd, args, {encoding: 'utf8'}); if (r.status) throw Error(r.stderr); return r.stdout; };
const length = f => +ff('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]);
const byTitle = lines.reduce((m, l) => m.set(l.title, [...(m.get(l.title) ?? []), l]), new Map());
const report = {voiced: 0, missing: [], rushed: []};

for (const movie of manifest.movies) for (const chapter of movie.chapters) {
  const id = chapter.filmId ?? movie.id, mine = byTitle.get(id);
  if (!mine || chapter.voicedLines === mine.length) continue;
  const bed = path.join(PAGES, chapter.audio), inputs = ['-i', bed], filters = [], labels = [];
  // Series chapters time their lines by running duration; films carry explicit from/to.
  let starts;
  if (mine[0].from === undefined) {
    const data = JSON.parse(fs.readFileSync(path.join(PAGES, chapter.data)));
    let t = 0; starts = data.lines.map(l => { const at = t; t += l.duration; return at; });
  }
  mine.forEach((line, n) => {
    const file = path.join(VOICES, id, `${line.i}.ogg`);
    if (!fs.existsSync(file)) return report.missing.push(`${id}/${line.i}`);
    const from = line.from ?? starts[line.i];
    const nextStart = mine[n + 1] ? mine[n + 1].from ?? starts[mine[n + 1].i] : chapter.duration;
    const room = Math.max(.5, nextStart - from - .05), speed = Math.min(1.35, Math.max(1, length(file) / room));
    if (length(file) / speed > room + .2) report.rushed.push(`${id}/${line.i}`);
    inputs.push('-i', file);
    const k = labels.length + 1;
    filters.push(`[${k}:a]aresample=48000,atempo=${speed.toFixed(3)},atrim=0:${room.toFixed(3)},adelay=${Math.round(from * 1000)}:all=1[v${k}]`);
    labels.push(`[v${k}]`);
  });
  if (!labels.length) continue;
  const graph = [...filters,
    `${labels.join('')}amix=inputs=${labels.length}:normalize=0,apad,atrim=0:${chapter.duration + 5},asplit=2[speech][key]`,
    `[0:a]aresample=48000,volume=0.6,apad,atrim=0:${chapter.duration + 5}[bed]`,
    `[bed][key]sidechaincompress=threshold=0.02:ratio=6:attack=20:release=300[ducked]`,
    `[ducked][speech]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:${chapter.duration}[out]`].join(';');
  const out = bed + '.new.m4a', script = bed + '.graph';
  fs.writeFileSync(script, graph);
  ff('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', ...inputs, '-filter_complex_script', script, '-map', '[out]', '-ar', '48000', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out]);
  fs.renameSync(out, bed); fs.rmSync(script);
  chapter.voicedLines = labels.length; report.voiced += labels.length;
  console.log('voiced', id, `${labels.length}/${mine.length}`);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
}
console.log(report.voiced, 'lines mixed;', report.missing.length, 'missing;', report.rushed.length, 'still too long:', report.rushed.slice(0, 20));
