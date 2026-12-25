#!/usr/bin/env node
// Fetch optional RizzTV theater media (audio, cast sheets, published artwork) into data/rizztv-media.
// Heavy binaries stay out of git. Source chapter JSON and covers live in content/rizztv.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(new URL("../package.json", import.meta.url)));
const OUT = process.env.RIZZTV_MEDIA_DIR || path.join(ROOT, "data", "rizztv-media");
const REF = process.env.RIZZTV_MEDIA_REF || "origin/gh-pages";

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, { stdio: "inherit", cwd: ROOT, ...opts });
  if (result.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}

function extractArchive(ref, paths, dest) {
  return new Promise((resolve, reject) => {
    const archive = spawn("git", ["archive", ref, ...paths], { cwd: ROOT, stdio: ["ignore", "pipe", "inherit"] });
    const tar = spawn("tar", ["-x", "-C", dest], { stdio: ["pipe", "inherit", "inherit"] });
    archive.stdout.pipe(tar.stdin);
    let archiveCode = null, tarCode = null;
    const done = () => {
      if (archiveCode === null || tarCode === null) return;
      if (archiveCode !== 0) reject(new Error(`git archive failed (${archiveCode})`));
      else if (tarCode !== 0) reject(new Error(`tar extract failed (${tarCode})`));
      else resolve();
    };
    archive.on("error", reject);
    tar.on("error", reject);
    archive.on("close", (code) => { archiveCode = code; if (code !== 0) tar.stdin.end(); done(); });
    tar.on("close", (code) => { tarCode = code; done(); });
  });
}

fs.mkdirSync(OUT, { recursive: true });
console.log(`Fetching RizzTV media from ${REF} into ${OUT}`);
run("git", ["fetch", "origin", "gh-pages"]);
await extractArchive(REF, ["movies", "ads", "assets", "api"], OUT);

const audio = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(m4a|mp3|wav)$/i.test(entry.name)) audio.push(full);
  }
}
walk(OUT);
console.log(`Installed ${audio.length} audio files and published artwork under ${OUT}`);
console.log("Chapter JSON and covers remain in content/rizztv; this directory is gitignored.");
