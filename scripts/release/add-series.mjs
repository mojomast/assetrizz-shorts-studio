// Add the series pilots on main to the Pages checkout. Run scripts/build-show-chapters.mjs first.
// Usage: node scripts/release/add-series.mjs <pagesDir> <mediaDir from build-show-chapters>
import fs from 'node:fs';
import path from 'node:path';

const [PAGES, MEDIA] = process.argv.slice(2).map(p => path.resolve(p));
const source = JSON.parse(fs.readFileSync('content/rizztv/movies/manifest.json'));
const manifestPath = path.join(PAGES, 'movies/manifest.json'), manifest = JSON.parse(fs.readFileSync(manifestPath));
const female = JSON.parse(fs.readFileSync('scripts/release/female-voices.json'));
for (const id of ['night-rate', 'good-bones', 'hench', 'maple-court', 'high-water', ...Object.keys(female)]) {
  if (manifest.movies.some(m => m.id === id)) continue;
  const movie = (source.movies ?? source).find(m => m.id === id), from = path.join('content/rizztv/movies', id), to = path.join(PAGES, 'movies', id);
  fs.cpSync(from, to, {recursive: true});
  fs.cpSync(path.join(MEDIA, 'movies', id, 'audio'), path.join(to, 'audio'), {recursive: true});
  movie.chapters.forEach(c => { c.voicedLines = 0; });
  manifest.movies.push(movie);
  console.log('added', id);
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
