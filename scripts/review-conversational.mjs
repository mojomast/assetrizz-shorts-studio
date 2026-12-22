#!/usr/bin/env node
// Independent visual/story quality review harness for the conversational Director release.
//
// What it does (all through the real HTTP API; deterministic provider.kind="mock", no real model calls):
//   1. Starts the real server on a free local port with a fresh DATA_DIR, local rig snapshot and a minimal env.
//   2. Submits the requested 300 s sci-fi comedy and 180 s mystery and captures frames across all scenes.
//      (At the original base b8bbcb9 both failed at mock scene.write; commit a9ce3bd fixed that P0.)
//   3. Submits "Make me a funny cartoon. Surprise me." (60 s), captures its storyboard and line-midpoint frames.
//   4. Runs a Test D-style revision on a 36 s / 3-scene cartoon, with before/after captures and undo/redo checks.
//   5. Renders short previews (18 s and 24 s, 12 fps, 720p), measures 4 fps static holds, checks MP4 streams.
//   6. Starts a second server with an empty rig root (no available rigs) to inspect the fallback actors.
//   7. Writes analysis JSON, full-resolution artifacts under cache/, and four small contact sheets.
//
// Usage:
//   node scripts/review-conversational.mjs [--out cache/conversation-quality/repro]
//        [--evidence docs/evidence/conversation-quality] [--port 18881]
//        [--rigs <path-to-real-rigs>] [--skip-renders] [--no-evidence]
//
// Requires @napi-rs/canvas (optional dependency) and ffmpeg/ffprobe on PATH. No production file is modified.
// This script is a review tool only; it contains no product logic and is never imported by the server.

import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const {values: args} = parseArgs({options: {
  out: {type: 'string', default: 'cache/conversation-quality/repro'},
  evidence: {type: 'string', default: 'docs/evidence/conversation-quality'},
  port: {type: 'string', default: '18881'},
  base: {type: 'string'},
  rigs: {type: 'string'},
  'skip-renders': {type: 'boolean', default: false},
  'no-evidence': {type: 'boolean', default: false},
}});
const OUT = path.resolve(ROOT, args.out);
const EVIDENCE = path.resolve(ROOT, args.evidence);
const TMP = path.join(OUT, 'tmp');
fs.mkdirSync(OUT, {recursive: true});
fs.mkdirSync(TMP, {recursive: true});
process.env.TMPDIR = TMP;

let canvasLib;
try { canvasLib = await import('@napi-rs/canvas'); }
catch { throw new Error('This review harness needs @napi-rs/canvas. Run `npm ci --include=optional` in the worktree (or make the dependency resolvable) first.'); }
const {createCanvas, loadImage} = canvasLib;

function findRigs() {
  const candidates = [
    args.rigs,
    process.env.ASSETRIZZ_ROOT,
    path.join(ROOT, 'data', 'real-rigs'),
    path.resolve(ROOT, '..', '..', 'assetrizz-shorts-studio', 'data', 'real-rigs'),
    path.resolve(ROOT, '..', 'assetrizz-shorts-studio', 'data', 'real-rigs'),
  ].filter(Boolean).map(p => path.resolve(ROOT, p));
  for (const c of candidates) if (fs.existsSync(path.join(c, 'data', 'catalog.json')) && fs.existsSync(path.join(c, 'assets', 'characters'))) return c;
  throw new Error('Local AssetRizz rig snapshot not found. Pass --rigs <real-rigs dir> (must contain data/catalog.json and assets/characters).');
}

function minimalEnv(extra = {}) {
  const keep = ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'SystemDrive', 'ComSpec', 'PATHEXT', 'WINDIR', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'HOMEDRIVE', 'HOMEPATH'];
  const env = {};
  for (const k of keep) if (process.env[k] !== undefined) env[k] = process.env[k];
  return {...env, TMPDIR: TMP, TV_SHOWRUNNER_ALLOW_REAL: '', TV_AGENT_TOKEN: '', TV_AGENT_PORT: '', ...extra};
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function startServer({port, dataDir, rigsRoot, label}) {
  fs.rmSync(dataDir, {recursive: true, force: true});
  fs.mkdirSync(dataDir, {recursive: true});
  const logFile = path.join(OUT, `${label}.log`);
  const log = fs.createWriteStream(logFile);
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: ROOT, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: minimalEnv({DATA_DIR: dataDir, PORT: String(port), HOSTS: '127.0.0.1', ASSETRIZZ_ROOT: rigsRoot}),
  });
  child.stdout.pipe(log); child.stderr.pipe(log);
  const base = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 25000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Server (${label}) exited ${child.exitCode}; see ${logFile}`);
    try { const r = await fetch(`${base}/api/creative/status`); if (r.ok) return {base, child, log, port}; } catch { /* not up yet */ }
    await sleep(300);
  }
  child.kill();
  throw new Error(`Server (${label}) did not start; see ${logFile}`);
}

async function stopServer(server) {
  if (!server) return;
  try { server.child.kill(); } catch { /* ignore */ }
  await sleep(300);
  try { server.log.end(); } catch { /* ignore */ }
}

async function api(base, pathname, {method = 'GET', body} = {}) {
  const r = await fetch(base + pathname, {
    method, headers: body !== undefined ? {'Content-Type': 'application/json'} : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const type = r.headers.get('content-type') || '';
  const data = type.includes('json') ? await r.json() : Buffer.from(await r.arrayBuffer());
  if (!r.ok) { const e = new Error(`${method} ${pathname} -> ${r.status}: ${typeof data === 'string' ? data : (data.error || JSON.stringify(data).slice(0, 240))}`); e.status = r.status; e.data = data; throw e; }
  return data;
}

const TERMINAL = new Set(['completed', 'failed', 'cancelled', 'awaiting_input', 'awaiting_checkpoint', 'interrupted']);
async function waitForProject(base, id, maxMs = 180000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const p = await api(base, `/api/creative/projects/${id}`);
    if (TERMINAL.has(p.status) && !['queued', 'running'].includes(p.job?.status || '')) return p;
    await sleep(400);
  }
  throw new Error(`Timed out waiting for project ${id}`);
}

async function createEpisode(base, {key, brief, maxMs}) {
  const project = await api(base, '/api/creative/projects', {method: 'POST', body: {mode: 'quick', provider: {kind: 'mock'}, brief}});
  const done = await waitForProject(base, project.id, maxMs);
  saveProject(done, key);
  return done;
}

function saveProject(project, key) {
  const dir = path.join(OUT, 'projects'); fs.mkdirSync(dir, {recursive: true});
  const file = path.join(dir, `${key}.json`); fs.writeFileSync(file, JSON.stringify(project, null, 1));
  return file;
}

function lineTimeline(episode) {
  let t = 0; const out = [];
  for (const [i, line] of (episode?.lines || []).entries()) {
    const start = t, end = t + line.duration; t = end;
    out.push({i, start, end, mid: Math.round(((start + end) / 2) * 100) / 100, sceneId: line.sceneId, actorId: line.actorId, silent: !!line.silent, text: line.text, focus: line.focus || [], zoom: line.zoom ?? 1, shot: line.shot});
  }
  return {duration: t, timeline: out};
}

async function captureEpisode(base, project, key, {indices} = {}) {
  const dir = path.join(OUT, 'frames', key); fs.mkdirSync(dir, {recursive: true});
  const {duration, timeline} = lineTimeline(project.episode);
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({projectId: project.id, key, title: project.title, duration, timeline}, null, 1));
  const sb = await api(base, `/api/creative/projects/${project.id}/storyboard.png`);
  fs.writeFileSync(path.join(dir, 'storyboard.png'), sb);
  const picked = new Set(indices ?? timeline.map(t => t.i));
  for (const it of timeline) {
    if (!picked.has(it.i)) continue;
    const png = await api(base, `/api/creative/projects/${project.id}/frame.png?t=${it.mid}`);
    fs.writeFileSync(path.join(dir, `line-${String(it.i + 1).padStart(2, '0')}_t${it.mid.toFixed(2)}.png`), png);
  }
  return {dir, duration, timeline};
}

async function sendRevision(base, id, text) {
  const r = await api(base, `/api/creative/projects/${id}/messages`, {method: 'POST', body: {text}});
  if (r.job?.id) {
    const t0 = Date.now();
    while (Date.now() - t0 < 180000) {
      const p = await api(base, `/api/creative/projects/${id}`);
      if (TERMINAL.has(p.status) && !['queued', 'running'].includes(p.job?.status || '')) return p;
      await sleep(400);
    }
  }
  return waitForProject(base, id);
}

async function submitRender(base, id, key, {start, end}) {
  const submitted = await api(base, `/api/creative/projects/${id}/render`, {method: 'POST', body: {kind: 'preview', preset: '720p', fps: 12, start, end}});
  const rid = submitted.render.id;
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    const p = await api(base, `/api/creative/projects/${id}`);
    const rec = p.renders.find(r => r.id === rid);
    if (rec?.status === 'done') {
      const mp4 = await api(base, rec.url || `/api/creative/projects/${id}/media/${rid}`);
      const dir = path.join(OUT, 'media', key); fs.mkdirSync(dir, {recursive: true});
      const file = path.join(dir, `${key}.mp4`); fs.writeFileSync(file, mp4);
      fs.writeFileSync(path.join(dir, 'render.json'), JSON.stringify(rec, null, 1));
      return {record: rec, file};
    }
    if (['failed', 'cancelled'].includes(rec?.status)) throw new Error(`Render ${key} ${rec.status}: ${rec.error || ''}`);
    await sleep(800);
  }
  throw new Error(`Render ${key} timed out`);
}

function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_frames:format=duration,size,format_name', '-of', 'json', file], {encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`ffprobe failed for ${file}: ${r.stderr}`);
  return JSON.parse(r.stdout);
}

// Measure with the repository's canonical 4 fps static-hold script (spawned, because it parses process.argv at load).
function measureStatic(mp4, key) {
  const dir = path.dirname(mp4), name = path.basename(mp4, '.mp4'), outFile = path.join(OUT, 'static-holds', `${key}.json`);
  fs.mkdirSync(path.dirname(outFile), {recursive: true});
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'measure-static-holds.mjs'), dir, '--only', name, '--out', outFile, '--quiet'], {cwd: ROOT, encoding: 'utf8', env: {...process.env, TMPDIR: TMP}});
  if (r.status !== 0) throw new Error(`measure-static-holds failed for ${mp4}: ${r.stderr || r.stdout}`);
  return JSON.parse(fs.readFileSync(outFile, 'utf8'))[name];
}

function extractFrame(mp4, t, file) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(t), '-i', mp4, '-frames:v', '1', file], {encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`ffmpeg extract failed at ${t}s: ${r.stderr}`);
}

function ngramsOf(texts) {
  const words = texts.join(' ').toLowerCase().match(/[a-z0-9']+/g) || [];
  const map = new Map();
  for (let n = 3; n <= 5; n++) for (let s = 0; s <= words.length - n; s++) { const g = words.slice(s, s + n).join(' '); map.set(g, (map.get(g) || 0) + 1); }
  return [...map.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 8);
}

function analyzeProject(p) {
  const c = p.creative || {}, e = p.episode || {}, lines = e.lines || [], spoken = lines.filter(l => !l.silent && l.text);
  const chars = spoken.reduce((a, l) => a + l.text.length, 0), secs = spoken.reduce((a, l) => a + l.duration, 0);
  const byScene = new Map(); let acc = 0;
  for (const l of lines) { const o = [acc, acc + l.duration]; acc += l.duration; if (!byScene.has(l.sceneId)) byScene.set(l.sceneId, []); byScene.get(l.sceneId).push({line: l, ...{start: o[0], end: o[1]}}); }
  const sceneStats = [...byScene.entries()].map(([sid, arr]) => {
    const sc = e.stage?.scenes?.find(s => s.id === sid) || {}, ls = arr.map(x => x.line), sp = ls.filter(l => !l.silent && l.text);
    const cc = sp.reduce((a, l) => a + l.text.length, 0), ss = sp.reduce((a, l) => a + l.duration, 0);
    return {
      id: sid, name: sc.name, start: arr[0].start, end: arr[arr.length - 1].end, location: sc.location, lighting: sc.lighting,
      backdropItems: sc.backdrop?.items?.length || 0, props: (sc.props || []).map(pr => `${pr.kind}${pr.label ? ':' + pr.label : ''}${pr.ownerId ? '@' + pr.ownerId : ''}`),
      lines: arr.length, spoken: sp.length, silent: arr.length - sp.length, avgCps: ss ? +(cc / ss).toFixed(1) : 0,
      reactionFocused: ls.filter(l => !l.silent && Array.isArray(l.focus) && l.focus.length && l.shot !== 'wide' && !l.focus.includes(l.actorId)).length,
    };
  });
  const reaction = spoken.filter(l => Array.isArray(l.focus) && l.focus.length && l.shot !== 'wide' && !l.focus.includes(l.actorId));
  const soundKinds = {}; for (const s of e.soundCues || []) soundKinds[s.kind] = (soundKinds[s.kind] || 0) + 1;
  const cq = c.qa || {};
  const checks = [...(cq.review?.checks || []), ...(cq.issues || [])];
  const warnings = [...new Set(checks.filter(x => x.ok === false).map(x => `${x.id}: ${x.severity || ''} ${x.message}`))];
  const moving = lines.filter(l => { const k = l.camera?.keyframes; if (!Array.isArray(k) || k.length < 2) return false; const a = k[0], b = k[k.length - 1]; return Math.abs((a.zoom || 1) - (b.zoom || 1)) > 0.02 || Math.abs((a.x || 0) - (b.x || 0)) > 1 || Math.abs((a.y || 0) - (b.y || 0)) > 1; });
  return {
    id: p.id, title: p.title, status: p.status, targetSeconds: p.brief?.structured?.durationSeconds, provider: p.provider?.kind, rawBrief: p.brief?.raw,
    duration: lines.reduce((a, l) => a + l.duration, 0), spokenLines: spoken.length, silentLines: lines.length - spoken.length, sceneCount: e.stage?.scenes?.length || 0, castSize: e.stage?.actors?.length || 0,
    avgCps: secs ? +(chars / secs).toFixed(2) : 0, maxCps: Math.max(0, ...spoken.map(l => +(l.text.length / l.duration).toFixed(2))),
    artDirection: e.artDirection, kind: e.kind, cast: (c.characters || []).map(ch => ({name: ch.name, role: ch.role, rig: ch.rig?.base || null, clothing: ch.rig?.clothing || null, notes: ch.appearanceNotes})),
    concept: {logline: c.concept?.logline, premise: c.concept?.premise, conflict: c.concept?.conflict, resolution: c.concept?.resolution},
    locations: (e.stage?.scenes || []).map(s => `${s.id}=${s.location}/${s.lighting}`),
    backdrops: (e.stage?.scenes || []).filter(s => s.backdrop).length, soundKinds, hasVoiceCue: (e.soundCues || []).some(s => s.kind === 'voice'),
    cues: (e.cues || []).map(q => `${q.type}@${q.start}+${q.duration}: ${q.title || q.text || ''}`),
    reactionCutaways: reaction.length, reactionShare: +(reaction.length / Math.max(1, spoken.length)).toFixed(2), movingCameraLines: moving.length,
    repeatedNgrams: ngramsOf(spoken.map(l => l.text)), sceneStats, qaWarnings: warnings, qaOk: cq.review?.ok ?? cq.ok ?? null, qaSummary: cq.review?.summary || cq.summary || '',
  };
}

async function composeSheet(spec) {
  const cols = spec.cols || 4, tw = spec.tw || 330, th = Math.round(tw * 9 / 16), pad = 10, labelH = spec.labelH || 58, headH = spec.title ? 46 : 0;
  const rows = Math.ceil(spec.items.length / cols), W = cols * tw + (cols + 1) * pad, H = headH + rows * (th + labelH + pad) + pad;
  const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#101418'; ctx.fillRect(0, 0, W, H);
  if (spec.title) { ctx.fillStyle = '#f4f7fa'; ctx.font = 'bold 24px Arial'; ctx.textBaseline = 'middle'; ctx.fillText(spec.title, pad, headH / 2 + 2); }
  const labelSize = spec.labelSize || 15, subSize = spec.subSize || 13;
  for (let i = 0; i < spec.items.length; i++) {
    const it = spec.items[i], x = pad + (i % cols) * (tw + pad), y = headH + pad + Math.floor(i / cols) * (th + labelH + pad);
    const img = await loadImage(it.file);
    ctx.drawImage(img, x, y, tw, th);
    ctx.strokeStyle = '#2a3038'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, th - 1);
    ctx.textBaseline = 'top'; ctx.fillStyle = '#ffe68a'; ctx.font = `bold ${labelSize}px Arial`;
    ctx.fillText(String(it.label || ''), x + 2, y + th + 4);
    if (it.sub) {
      ctx.fillStyle = '#c9d2dc'; ctx.font = `${subSize}px Arial`;
      const words = String(it.sub).split(/\s+/), lines = []; let cur = '';
      const max = Math.floor(tw / (subSize * 0.52));
      for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur.trim()); cur = w; } else cur += ' ' + w; }
      if (cur.trim()) lines.push(cur.trim());
      lines.slice(0, 2).forEach((l, k) => { const cut = l.length > 96 ? l.slice(0, 95) + '…' : l; ctx.fillText(cut, x + 2, y + th + 24 + k * (subSize + 2)); });
    }
  }
  fs.mkdirSync(path.dirname(spec.out), {recursive: true});
  fs.writeFileSync(spec.out, canvas.toBuffer('image/jpeg', spec.quality || 68));
  return {file: spec.out, bytes: fs.statSync(spec.out).size, width: W, height: H};
}

function makeSheetItems(dir, indices) {
  const tl = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8')).timeline;
  return indices.map(i => {
    const it = tl[i];
    const focus = it.focus?.length ? it.focus.join('+') : 'wide';
    const label = `L${it.i + 1} | ${it.mid.toFixed(1)}s | ${it.sceneId} | ${it.silent ? 'silent' : `>>${focus} z${it.zoom}`}`;
    return {file: path.join(dir, `line-${String(it.i + 1).padStart(2, '0')}_t${it.mid.toFixed(2)}.png`), label, sub: it.text ? `"${it.text}"` : '(no dialogue - action beat)'};
  });
}

// ---------------------------------------------------------------------------------------------------------------------
const gitHead = (() => { try { return spawnSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).stdout.trim(); } catch { return null; } })();
const summary = {startedAt: new Date().toISOString(), gitHead, root: ROOT, out: OUT, cases: [], revision: null, renders: {}, staticHolds: {}, fallback: null, sheets: [], checks: {}};
let mainServer = null, fallbackServer = null;
try {
  if (args.base) { mainServer = {base: args.base.replace(/\/$/, ''), child: null, log: null, port: new URL(args.base).port, external: true}; }
  else {
    const rigs = findRigs();
    summary.rigs = rigs;
    mainServer = await startServer({port: Number(args.port), dataDir: path.join(OUT, 'data-main'), rigsRoot: rigs, label: 'server-main'});
    summary.server = {mode: 'spawned', base: mainServer.base, rigs};
  }
  const base = mainServer.base;
  const status = await api(base, '/api/creative/status');
  summary.voice = status.voice;

  // 1. Requested episodes and substitutes.
  const cases = [
    {key: 'scifi-300s', brief: 'A five-minute sci-fi comedy about astronauts selling moon real estate. Dry, retro sci-fi tone.', capture: [1, 2, 4, 6, 13, 19, 28, 37, 46, 58, 64, 71]},
    {key: 'mystery-180s', brief: 'A three-minute mystery about a librarian who finds the same final sentence in every book.', capture: [1, 2, 4, 6, 11, 17, 18, 22, 27, 32, 37, 40]},
    {key: 'cartoon-60s', brief: 'Make me a funny cartoon. Surprise me.', capture: [0, 1, 2, 3, 5, 9, 12, 13]},
    {key: 'testd-base', brief: 'A 36-second funny cartoon about a sneaky villain trying to steal a prize pie from a clever baker. Surprise me.', capture: [0, 4, 7]},
    {key: 'testd-villain-base', brief: 'A 36-second funny cartoon mystery with three characters about a sneaky villain trying to steal a prize pie from a clever baker. Surprise me.', capture: [4, 6]},
  ];
  const results = {};
  for (const tc of cases) {
    let project; let createError = null;
    try {
      const created = await api(base, '/api/creative/projects', {method: 'POST', body: {mode: 'quick', provider: {kind: 'mock'}, brief: tc.brief}});
      project = await waitForProject(base, created.id);
      saveProject(project, tc.key);
    } catch (e) { createError = String(e.message || e); }
    const row = {key: tc.key, brief: tc.brief, id: project?.id || null, status: project?.status || 'request_failed', createError};
    if (project?.status === 'failed') row.error = {message: project.lastError?.message, code: project.lastError?.code, stage: project.lastError?.stage};
    if (project?.status === 'completed') {
      row.analysis = analyzeProject(project);
      if (tc.capture?.length) row.capture = await captureEpisode(base, project, tc.key, {indices: tc.capture});
      row.capture = row.capture ? {dir: row.capture.dir, frames: tc.capture.length + 1} : null;
    }
    results[tc.key] = {project, row};
    summary.cases.push(row);
    console.log(`${tc.key}: ${row.status}${row.error ? ' - ' + row.error.message : ''}`);
  }

  // Resume confirms a failed long production is repeatable (not a transient race). Only runs when the case failed.
  const longCase = results['scifi-300s']?.project;
  if (longCase?.status === 'failed' && mainServer.child) {
    try {
      await api(base, `/api/creative/projects/${longCase.id}/resume`, {method: 'POST', body: {}});
      const again = await waitForProject(base, longCase.id);
      saveProject(again, 'scifi-300s-after-resume');
      summary.resumeAfterFailure = {status: again.status, error: again.lastError?.message || null};
    } catch (e) { summary.resumeAfterFailure = {status: 'request_error', error: String(e.message || e)}; }
  }

  // 2. Test D revision on the 3-scene episode.
  const td = results['testd-base']?.project;
  if (td?.status === 'completed') {
    const request = 'Replace the second scene with a press conference, make the villain more intimidating, remove the background music, and preserve the original ending.';
    const revised = await sendRevision(base, td.id, request);
    saveProject(revised, 'testd-revised');
    const revisedCap = await captureEpisode(base, revised, 'testd-revised', {indices: [0, 3, 4, 5, 7]});
    const h = s => JSON.stringify(s);
    const baseScenes = Object.fromEntries((td.creative.screenplay?.scenes || []).map(s => [s.id, {lines: h(s.lines), title: s.title, location: s.location}]));
    const revScenes = Object.fromEntries((revised.creative.screenplay?.scenes || []).map(s => [s.id, {lines: h(s.lines), title: s.title, location: s.location}]));
    const firstSceneId = Object.keys(baseScenes)[0];
    const baseEnd = (td.creative.screenplay?.scenes || []).at(-1), revEnd = (revised.creative.screenplay?.scenes || []).at(-1);
    const baseCast = h(td.creative.characters), revCast = h(revised.creative.characters);
    const rawPlan = revised.creative.revisionPlan?.raw;
    const ops = rawPlan?.operations || [];
    summary.revision = {
      request, status: revised.status, episodeRevision: revised.episodeRevision,
      scene1Preserved: baseScenes[firstSceneId]?.lines === revScenes[firstSceneId]?.lines,
      scene2: {before: baseScenes.s2?.title, after: revScenes.s2?.title, location: revScenes.s2?.location, linesChanged: baseScenes.s2?.lines !== revScenes.s2?.lines, newLines: (revised.creative.screenplay?.scenes || []).find(s => s.id === 's2')?.lines?.map(l => l.text)},
      endingPreservedExactly: h(baseEnd?.lines) === h(revEnd?.lines), endingTexts: revEnd?.lines?.map(l => l.text),
      castUnchanged: baseCast === revCast, villainOpPlanned: ops.some(o => String(o.op || '').startsWith('character.')), planOps: ops.map(o => o.op + (o.target ? ':' + o.target : '') + (o.sceneId ? ':' + o.sceneId : '')),
      musicBefore: (td.episode.soundCues || []).filter(c => c.kind === 'music').map(c => `${c.recipe}@${c.start}`),
      musicAfter: (revised.episode.soundCues || []).filter(c => c.kind === 'music').map(c => `${c.recipe}@${c.start}`),
      voiceCueAfter: (revised.episode.soundCues || []).some(c => c.kind === 'voice'),
      qaWarnings: analyzeProject(revised).qaWarnings, qaOk: revised.creative.qa?.review?.ok ?? revised.creative.qa?.ok ?? null,
      assistantReply: [...(revised.messages || [])].reverse().find(m => m.role === 'assistant')?.text || '',
    };
    // undo / redo
    try {
      const u = await api(base, `/api/creative/projects/${td.id}/undo`, {method: 'POST', body: {}});
      const r = await api(base, `/api/creative/projects/${td.id}/redo`, {method: 'POST', body: {}});
      summary.revision.undoRedo = {undoRestored: u.restored?.label || null, redoRestored: r.restored?.label || null, afterRevision: r.project?.episodeRevision};
      saveProject(r.project || revised, 'testd-redo-current');
    } catch (e) { summary.revision.undoRedo = {error: String(e.message || e)}; }
    results['testd-revised'] = {project: revised, row: {key: 'testd-revised', id: revised.id, status: revised.status, capture: {dir: revisedCap.dir, frames: 6}}};

    // Second Test D variant whose cast actually contains a role matching "villain" (prime suspect),
    // so the planner can target a character; checks whether the appearance really changes.
    const tv = results['testd-villain-base']?.project;
    if (tv?.status === 'completed') {
      const vrev = await sendRevision(base, tv.id, request);
      saveProject(vrev, 'testd-villain-revised');
      const vCap = await captureEpisode(base, vrev, 'testd-villain-revised', {indices: [3, 4, 6]});
      const vOps = vrev.creative.revisionPlan?.raw?.operations || [];
      const vBase = [...(tv.creative.characters || [])].reverse().find(c => /suspect|villain|rival|antagonist|enemy/i.test(`${c.role} ${c.description || ''}`)) || (tv.creative.characters || []).at(-1);
      const vAfter = (vrev.creative.characters || []).find(c => c.id === vBase?.id);
      const aBase = (tv.episode.stage.actors || []).find(a => a.id === vBase?.id), aAfter = (vrev.episode.stage.actors || []).find(a => a.id === vBase?.id);
      const vBaseEnd = (tv.creative.screenplay?.scenes || []).at(-1), vAfterEnd = (vrev.creative.screenplay?.scenes || []).at(-1);
      summary.revision.villainCase = {
        status: vrev.status, projectId: tv.id, episodeRevision: vrev.episodeRevision, planOps: vOps.map(o => o.op + (o.target ? ':' + o.target : '') + (o.sceneId ? ':' + o.sceneId : '')),
        target: {name: vBase?.name, role: vBase?.role, idPreserved: vBase?.id === vAfter?.id, namePreserved: vBase?.name === vAfter?.name},
        rigChanged: h(vBase?.rig) !== h(vAfter?.rig), clothingChanged: h(vBase?.rig?.clothing) !== h(vAfter?.rig?.clothing),
        appearanceBefore: vBase?.appearance || null, appearanceAfter: vAfter?.appearance || null,
        rawRequestAppendedToAppearance: String(vAfter?.appearance || '').includes(request),
        emotionBefore: aBase?.emotion || null, emotionAfter: aAfter?.emotion || null,
        actingBefore: (tv.episode.lines || []).filter(l => l.actorId === vBase?.id).map(l => l.acting || null),
        actingAfter: (vrev.episode.lines || []).filter(l => l.actorId === vAfter?.id).map(l => l.acting || null),
        endingPreservedExactly: h(vBaseEnd?.lines) === h(vAfterEnd?.lines),
        musicAfter: (vrev.episode.soundCues || []).filter(c => c.kind === 'music').map(c => c.recipe),
        scene2Title: (vrev.creative.screenplay?.scenes || []).find(s => s.id === 's2')?.title,
        scene2Props: ((vrev.episode.stage.scenes || []).find(s => s.id === 's2')?.props || []).map(p => `${p.kind}${p.label ? ':' + p.label : ''}`),
      };
      results['testd-villain-revised'] = {project: vrev, row: {key: 'testd-villain-revised', id: vrev.id, status: vrev.status, capture: {dir: vCap.dir, frames: 4}}};
      summary.revision.villainCase.target.visibleActor = 'vBase/vAfter checks use names + rigs; s3 line 7 frames compare the visible character';
      console.log(`testd-villain-revised: ${vrev.status} rigChanged=${summary.revision.villainCase.rigChanged} emotion ${aBase?.emotion}->${aAfter?.emotion}`);
    }
  }

  // 3. Short preview renders and static-hold measurement.
  if (!args['skip-renders']) {
    const cartoon = results['cartoon-60s']?.project;
    const revised = results['testd-revised']?.project;
    const jobs = [];
    if (cartoon?.status === 'completed') jobs.push({key: 'cartoon-60s-0-18', id: cartoon.id, start: 0, end: 18});
    if (revised?.status === 'completed') jobs.push({key: 'testd-revised-0-24', id: revised.id, start: 0, end: 24});
    for (const j of jobs) {
      const out = await submitRender(base, j.id, j.key, j);
      const pr = probe(out.file);
      const streams = pr.streams || [];
      const m = measureStatic(out.file, j.key);
      summary.renders[j.key] = {file: out.file, bytes: fs.statSync(out.file).size, streams: streams.map(s => ({type: s.codec_type, codec: s.codec_name, width: s.width, height: s.height, fps: s.r_frame_rate, frames: s.nb_frames})), duration: Number(pr.format?.duration), videoStreams: streams.filter(s => s.codec_type === 'video').length, audioStreams: streams.filter(s => s.codec_type === 'audio').length};
      summary.staticHolds[j.key] = m;
      const dec = path.join(OUT, 'decoded', j.key); fs.mkdirSync(dec, {recursive: true});
      const times = j.key.startsWith('cartoon') ? [1.2, 10.6, 17.3] : [12.5, 16.0, 22.6];
      for (const t of times) extractFrame(out.file, t, path.join(dec, `t${t.toFixed(2)}.png`));
      console.log(`render ${j.key}: ${summary.renders[j.key].duration}s ${streams.map(s => s.codec_type + ':' + s.codec_name).join(',')} static=${m.staticFraction}`);
    }
  }

  // 4. No-rig fallback server.
  if (!args.base) {
    const emptyRigs = path.join(OUT, 'empty-rigs'); fs.rmSync(emptyRigs, {recursive: true, force: true});
    fs.mkdirSync(path.join(emptyRigs, 'data'), {recursive: true});
    fs.copyFileSync(path.join(summary.rigs, 'data', 'catalog.json'), path.join(emptyRigs, 'data', 'catalog.json'));
    fallbackServer = await startServer({port: Number(args.port) + 1, dataDir: path.join(OUT, 'data-fallback'), rigsRoot: emptyRigs, label: 'server-fallback'});
    const fp = await createEpisode(fallbackServer.base, {key: 'fallback-30s', brief: 'A 30-second funny cartoon about a clumsy robot at a bakery. Surprise me.'});
    if (fp.status === 'completed') {
      const fc = await captureEpisode(fallbackServer.base, fp, 'fallback-30s', {indices: [0, 3, 6, 8]});
      results['fallback-30s'] = {project: fp, row: {key: 'fallback-30s', id: fp.id, status: fp.status, capture: {dir: fc.dir, frames: 5}}};
      summary.fallback = analyzeProject(fp);
    } else summary.fallback = {status: fp.status, error: fp.lastError?.message || null};
    await stopServer(fallbackServer); fallbackServer = null;
    console.log('fallback-30s:', summary.fallback?.status || summary.fallback?.error);
  }

  // 5. Contact sheets.
  const evDir = args['no-evidence'] ? path.join(OUT, 'sheets') : EVIDENCE;
  const sheetJobs = [];
  const capDir = k => results[k]?.row?.capture?.dir;
  if (capDir('scifi-300s')) sheetJobs.push({out: path.join(evDir, 'contact-01-scifi-5min.jpg'), cols: 4, tw: 330, quality: 68, labelSize: 14, title: '01  Sci-fi comedy: 5-minute request (300s target, 304s built, 8 scenes, 4 cast) - mock writer', items: makeSheetItems(capDir('scifi-300s'), [1, 2, 4, 6, 13, 19, 28, 37, 46, 58, 64, 71])});
  if (capDir('mystery-180s')) sheetJobs.push({out: path.join(evDir, 'contact-02-mystery-3min.jpg'), cols: 4, tw: 330, quality: 68, labelSize: 14, title: '02  Mystery: 3-minute request (180s target, 184s built, 8 scenes, 3 cast) - mock writer', items: makeSheetItems(capDir('mystery-180s'), [1, 2, 4, 6, 11, 17, 18, 22, 27, 32, 37, 40])});
  if (capDir('cartoon-60s')) {
    const items = [];
    const preview = path.join(OUT, 'decoded', 'cartoon-60s-0-18', 't1.20.png');
    if (fs.existsSync(preview)) items.push({file: preview, label: '60s cartoon, rendered preview t=1.2s', sub: 'opening lower third + dialogue over cafe scene'});
    else {
      // fall back to a full-resolution API frame at t=0.2 if renders were skipped
      const p = results['cartoon-60s'].project; const png = await api(base, `/api/creative/projects/${p.id}/frame.png?t=0.2`); const f = path.join(OUT, 'frames', 'cartoon-60s', 't0.20.png'); fs.writeFileSync(f, png); items.push({file: f, label: '60s cartoon, API frame t=0.2s', sub: 'opening lower third + dialogue'});
    }
    items.push(...makeSheetItems(capDir('cartoon-60s'), [1, 3, 5]));
    if (capDir('fallback-30s')) items.push(...makeSheetItems(capDir('fallback-30s'), [0, 3, 6, 8]));
    else items.push(...makeSheetItems(capDir('cartoon-60s'), [9, 12, 13]));
    sheetJobs.push({out: path.join(evDir, 'contact-03-cartoon-and-fallback.jpg'), cols: 4, tw: 330, quality: 68, title: capDir('fallback-30s') ? '03  "Funny cartoon, surprise me" 60s (top) and no-rig fallback cast 30s (bottom)' : '03  "Funny cartoon, surprise me" 60s (mock writer)', items});
  }
  if (capDir('testd-base') && capDir('testd-revised')) {
    const b = makeSheetItems(capDir('testd-base'), [4, 7]), a = makeSheetItems(capDir('testd-revised'), [3, 4, 5, 7]);
    const items = [
      {...b[0], label: 'BEFORE S2 | t=19.0s | cafe | z1.8', sub: 'old dialogue: ' + b[0].sub},
      {...b[1], label: 'BEFORE ending | t=32.5s | z1.8', sub: b[1].sub},
      {...a[0], label: 'AFTER S2 press conf. | t=12.5s | z1.8', sub: '"...arrived with the mic and a load of confidence."'},
      {...a[1], label: 'AFTER S2 press conf. | t=16.0s | z1.79', sub: '"We are not lost, Lena. We are taking the scenic route..."'},
      {...a[2], label: 'AFTER S2 press conf. | t=20.5s | z1.21', sub: '"If the inspector sees the scene, she will not see the funny side."'},
    ];
    const f12 = path.join(OUT, 'decoded', 'testd-revised-0-24', 't12.50.png'), f16 = path.join(OUT, 'decoded', 'testd-revised-0-24', 't16.00.png');
    if (fs.existsSync(f12)) items.push({file: f12, label: 'AFTER S2 rendered | t=12.5s', sub: 'press briefing backdrop; location card still says STUDIO'});
    if (fs.existsSync(f16)) items.push({file: f16, label: 'AFTER S2 rendered | t=16.0s', sub: 'Theo visually unchanged; ON AIR sign covers podium'});
    items.push({...a[3], label: 'AFTER ending | t=32.5s | z1.77', sub: 'IDENTICAL dialogue + durations to BEFORE; no music cue'});
    const vb = capDir('testd-villain-base') ? makeSheetItems(capDir('testd-villain-base'), [6]) : [], va = capDir('testd-villain-revised') ? makeSheetItems(capDir('testd-villain-revised'), [6, 3, 4]) : [];
    if (vb.length && va.length === 3) {
      items.push(
        {...vb[0], label: 'VILLAIN CASE before | t=26.0s | s3', sub: 'Dante (right, blue shirt/green cardigan) in library'},
        {...va[0], label: 'VILLAIN CASE after | t=26.0s | s3', sub: 'Dante visibly identical: same rig, clothes, hair; only deadpan metadata'},
        {...va[1], label: 'VILLAIN CASE after | t=13.0s | S2 press conf.', sub: 'PRESS BRIEFING set + location card; stage lamp/chair props'},
        {...va[2], label: 'VILLAIN CASE after | t=17.0s | Dante speaks', sub: 'camera stays on listener Priya; Dante off-screen in his own line'},
      );
    }
    sheetJobs.push({out: path.join(evDir, 'contact-04-testd-revision.jpg'), cols: 4, tw: 330, quality: 68, labelSize: 14, title: '04  Test D revision x2: S2 replaced, music gone, ending kept; villain not visibly changed', items});
  }
  for (const spec of sheetJobs) { const s = await composeSheet(spec); summary.sheets.push(s); console.log('sheet', s.file, s.bytes); }
  const evidenceBytes = sheetJobs.reduce((a, s) => a + (fs.existsSync(s.out) ? fs.statSync(s.out).size : 0), 0);
  summary.evidenceBytes = evidenceBytes;

  // 6. Verdict-oriented assertions kept as plain data.
  summary.checks = {
    voiceDisabled: status.voice === 'disabled',
    requestedFiveMinuteCompleted: results['scifi-300s']?.project?.status === 'completed',
    requestedThreeMinuteCompleted: results['mystery-180s']?.project?.status === 'completed',
    requestedFiveMinuteWithinTarget: Math.abs((results['scifi-300s']?.row?.analysis?.duration ?? 0) - 300) <= 45,
    requestedThreeMinuteWithinTarget: Math.abs((results['mystery-180s']?.row?.analysis?.duration ?? 0) - 180) <= 27,
    anyVoiceCue: summary.cases.some(c => c.analysis?.hasVoiceCue) || !!summary.revision?.voiceCueAfter,
    revisionEndingPreserved: summary.revision?.endingPreservedExactly ?? null,
    revisionScene2Replaced: summary.revision ? summary.revision.scene2.linesChanged && summary.revision.scene2.after === 'Press Conference' : null,
    revisionMusicRemoved: summary.revision ? summary.revision.musicAfter.length === 0 : null,
    revisionVillainChanged: summary.revision ? !summary.revision.castUnchanged || summary.revision.villainOpPlanned : null,
    villainCasePlannerApplied: summary.revision?.villainCase ? summary.revision.villainCase.planOps.some(o => o.startsWith('character.')) : null,
    villainCaseRigChanged: summary.revision?.villainCase?.rigChanged ?? null,
    villainCaseClothingChanged: summary.revision?.villainCase?.clothingChanged ?? null,
    villainCaseRawRequestInAppearance: summary.revision?.villainCase?.rawRequestAppendedToAppearance ?? null,
    staticHoldFraction: Object.fromEntries(Object.entries(summary.staticHolds).map(([k, v]) => [k, v.staticFraction])),
    evidenceUnder1MB: evidenceBytes <= 1024 * 1024,
  };
} finally {
  await stopServer(fallbackServer);
  await stopServer(mainServer);
}
summary.finishedAt = new Date().toISOString();
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, 'review-results.json'), JSON.stringify(summary, null, 1));
console.log('\nsummary:', JSON.stringify(summary.checks, null, 1));
console.log('results:', path.join(OUT, 'review-results.json'), '| evidence bytes:', summary.evidenceBytes);
