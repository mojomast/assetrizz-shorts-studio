#!/usr/bin/env node
// Assemble a GitHub Pages theater from main: UI source, studio engine, catalog, optional media.
// The engine is nested as engine/public/core + engine/lib so ../../lib imports stay inside the
// project site (https://user.github.io/assetrizz-shorts-studio/), matching the live Pages layout.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTheaterManifest, resolveTheaterFile, rizztvPaths } from "../lib/rizztv-catalog.mjs";

const ROOT = path.dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const OUT = path.resolve(process.argv[2] || path.join(ROOT, "dist", "rizztv-pages"));
const paths = rizztvPaths();

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest, filter = () => true) {
  if (!fs.existsSync(src)) return;
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to, filter);
    else if (filter(from)) copyFile(from, to);
  }
}

function rewrite(file, replacements) {
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of replacements) text = text.split(from).join(to);
  fs.writeFileSync(file, text);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

copyFile(path.join(ROOT, "public", "rizztv.html"), path.join(OUT, "index.html"));
copyDir(path.join(ROOT, "public", "rizztv"), path.join(OUT, "rizztv"));
copyDir(path.join(ROOT, "public", "core"), path.join(OUT, "engine", "public", "core"));
copyDir(path.join(ROOT, "lib"), path.join(OUT, "engine", "lib"), (file) => file.endsWith(".mjs") || file.endsWith(".js") || file.endsWith(".json"));

rewrite(path.join(OUT, "rizztv", "player.mjs"), [
  ["from '../core/tv-frame.mjs'", "from '../engine/public/core/tv-frame.mjs'"],
]);
rewrite(path.join(OUT, "rizztv", "ads-entry.mjs"), [
  ["from '../../lib/", "from '../engine/lib/"],
  ["from '../core/tv-rigs.mjs'", "from '../engine/public/core/tv-rigs.mjs'"],
]);

const manifest = buildTheaterManifest();
fs.mkdirSync(path.join(OUT, "movies"), { recursive: true });
fs.writeFileSync(path.join(OUT, "movies", "manifest.json"), JSON.stringify(manifest, null, 2));
fs.mkdirSync(path.join(OUT, "ads"), { recursive: true });
fs.writeFileSync(path.join(OUT, "ads", "manifest.json"), JSON.stringify(manifest.ads, null, 2));

function publishRel(rel) {
  const src = resolveTheaterFile(rel);
  if (src) copyFile(src, path.join(OUT, rel));
  return !!src;
}

let chapters = 0, audio = 0, art = 0;
for (const movie of manifest.movies) {
  if (movie.cover && publishRel(movie.cover)) art++;
  if (movie.backdrop && publishRel(movie.backdrop)) art++;
  if (movie.castSheet) publishRel(movie.castSheet);
  for (const chapter of movie.chapters || []) {
    if (chapter.data && publishRel(chapter.data)) chapters++;
    if (chapter.audio && publishRel(chapter.audio)) audio++;
  }
}
for (const ad of manifest.ads.ads || []) {
  if (ad.audio && publishRel(ad.audio)) audio++;
}
publishRel("api/tv/catalog.json");
if (fs.existsSync(path.join(paths.media, "assets"))) copyDir(path.join(paths.media, "assets"), path.join(OUT, "assets"));
if (fs.existsSync(path.join(paths.content, "api"))) copyDir(path.join(paths.content, "api"), path.join(OUT, "api"));

fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
const report = {
  out: OUT,
  titles: manifest.movies.length,
  chapters,
  audio,
  art,
  mediaDir: paths.media,
  mediaPresent: fs.existsSync(paths.media),
};
fs.writeFileSync(path.join(OUT, "build-report.json"), JSON.stringify(report, null, 2));
console.log(`Built RizzTV Pages site at ${OUT}`);
console.log(report);
if (!audio) {
  console.warn("No voiced audio was found. Run npm run fetch:rizztv-media before publishing a playable site.");
}
