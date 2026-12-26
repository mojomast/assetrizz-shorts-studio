// Every spoken line that still needs a voice, with a stable character name for casting.
// Writes scripts/release/lines.json.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const SERIES = ['night-rate', 'good-bones', 'hench', 'maple-court', 'high-water'];
const list = JSON.parse(process.argv[2] ? fs.readFileSync(process.argv[2]) : execFileSync('git', ['show', 'origin/gh-pages:movies/manifest.json']));
const have = new Set(list.movies.flatMap(x => [x.id, x.filmId, ...(x.chapters ?? []).map(c => c.filmId)]));
const title = s => s.replace(/^character\./, '').replace(/-hoodie$/, '').replace(/-in$|In$/, '').replace(/(^|[-_ ])\w/g, c => c.toUpperCase()).replaceAll('-', ' ');
const lines = [];
for (const f of fs.readdirSync('lib/originals/films').sort()) {
  const id = f.slice(0, -4);
  if (/-(art|script)$/.test(id) || id.startsWith('bumper-') || have.has(id)) continue;
  const film = (await import(`../../lib/originals/films/${f}`)).default;
  film.lines.forEach((l, i) => {
    const member = l.who ? film.cast?.[l.who] : null;
    const who = l.who == null ? 'Narrator' : member?.name ?? member?.id ?? l.who;
    lines.push({title: id, i, who: title(String(who)), from: l.from, to: l.to, text: l.text});
  });
}
for (const id of SERIES) {
  const d = JSON.parse(fs.readFileSync(`content/rizztv/movies/${id}/chapters/ep01.json`));
  d.lines.forEach((l, i) => {
    if (!l.text || l.speaker < 0) return;
    const c = d.cast[l.speaker];  // a name string
    lines.push({title: id, i, who: title(String(typeof c === 'string' ? c : c.name ?? c.id)), seconds: l.duration, text: l.text});
  });
}
fs.writeFileSync('scripts/release/lines.json', JSON.stringify(lines, null, 1));
const who = {};
for (const l of lines) (who[l.who] ??= {n: 0, in: new Set()}).n++, who[l.who].in.add(l.title);
console.log(lines.length, 'lines,', lines.reduce((a, l) => a + l.text.length, 0), 'characters');
console.log(Object.entries(who).sort().map(([k, v]) => `${k}:${v.n}:${[...v.in][0]}`).join(' | '));
