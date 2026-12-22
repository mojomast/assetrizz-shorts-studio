#!/usr/bin/env node
// Unified browser acceptance harness for the RizzTV Studio unification release (W3-01).
//
// Real `server.mjs` child process on ephemeral loopback ports (operator + viewer),
// disposable DATA_DIR under data/tmp, real Chromium via Playwright (data/verify +
// data/browsers) and the real product UI/API only. Every Director production uses
// explicit provider.kind="mock" (built-in demo writer). Provider API keys are
// stripped from the child environment and all non-loopback requests are aborted
// and reported, so no paid model or external network call can happen.
//
// Usage (from the repository root):
//   node scripts/accept-unification.mjs                 # every area + screenshots
//   node scripts/accept-unification.mjs --only=REF,SEC  # subset (prerequisites auto-run)
//   node scripts/accept-unification.mjs --keep          # keep DATA_DIR + browser profile
//   node scripts/accept-unification.mjs --no-shots      # skip final screenshot pass
// Optional env: PLAYWRIGHT_MODULE, CHROMIUM_PATH, TMPDIR, ASSETRIZZ_ROOT.
// Outputs: docs/unification/screenshots/*.png, docs/unification/verification-w3.json,
//          cache/unification-acceptance/report.json (full log copy).

import { spawn, execFile } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { loadPlaywright } from './playwright-module.mjs';

const execFileAsync = promisify(execFile);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP_ROOT = join(ROOT, 'data', 'tmp');
const output = process.env.RIZZ_ACCEPT_DIR ? resolve(process.env.RIZZ_ACCEPT_DIR) : join(ROOT, 'docs', 'unification');
const SHOTS_DIR = join(output, 'screenshots');
const OUT_JSON = join(output, 'verification-w3.json');
const SCRATCH = join(ROOT, 'cache', 'unification-acceptance');

const AREAS = ['REF', 'NAV', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'SEC', 'SHOTS'];
const AREA_TITLES = {
  REF: 'Reference pages (load/errors/overflow/focus/responsive/keyboard/states)',
  NAV: 'Shared shell, primary nav, active state, project switcher, deep links, context persistence',
  A: 'Journey A — Home → Create (mock demo writer) → revise → Render MP4 → reload persistence',
  B: 'Journey B — Manual + AI collaboration (Producer, Motion, Coverage, Director drawer, undo, shared history)',
  C: 'Journey C — Library reuse across two productions + Asset Forge request',
  D: 'Journey D — Publish/schedule (six steps, one-time override, drift, metadata, rotation, conflict)',
  E: 'Journey E — Network workspace (new station, tabs, programming, take now, watch/guide, audience poll/chat)',
  F: 'Journey F — Two Director projects, project switcher, rail traversal, back/forward, reload',
  G: 'Journey G — Recovery (long mock production, navigate away/back, cancel/resume, stale 409)',
  SEC: 'Viewer boundary + no external/paid-provider calls',
  SHOTS: 'Screenshots (populated viewport captures + visual data)',
};
const argv = process.argv.slice(2);
const hasFlag = n => argv.includes(`--${n}`);
const optVal = (n, d = '') => { const hit = argv.find(a => a.startsWith(`--${n}=`)); return hit ? hit.slice(n.length + 3) : d; };
const ONLY = new Set(optVal('only', AREAS.join(',')).split(',').map(s => s.trim().toUpperCase()).filter(Boolean));
const KEEP = hasFlag('keep');
const NO_SHOTS = hasFlag('no-shots');
const PREREQ = {
  REF: [], A: [], F: ['A'], NAV: ['A', 'F'], B: ['A'], C: ['A', 'F'], D: ['A', 'B'], E: ['A', 'F', 'B', 'D'], G: ['A'], SEC: [],
  SHOTS: ['A', 'F', 'NAV', 'B', 'C', 'D', 'E'],
};
function selected(area) {
  if (ONLY.has(area)) return true;
  for (const a of ONLY) if ((PREREQ[a] || []).includes(area)) return true;
  return false;
}
const RUN = Object.fromEntries(AREAS.map(a => [a, selected(a)]));
if (NO_SHOTS) RUN.SHOTS = false;
if (ONLY.has('SHOTS')) for (const a of ['REF', 'NAV', 'A', 'B', 'C', 'D', 'E', 'F']) RUN[a] = true;

/* ------------------------------------------------------------------ checks */
const checks = [];
const startedAt = new Date();
const results = { startedAt: startedAt.toISOString(), harness: 'scripts/accept-unification.mjs', provider: 'mock only (built-in demo writer, provider.kind="mock"); no paid model or external network calls', node: process.version, areas: {}, checks: [], artifacts: {} };
let currentArea = 'INIT';
function section(area, title) { currentArea = area; console.log(`\n=== [${area}] ${title} ===`); }
function record(area, id, status, detail) {
  const text = String(detail ?? '').replace(/\s+/g, ' ').trim();
  const entry = { area, id, status, detail: text.slice(0, 2400) };
  checks.push(entry);
  const tag = status === 'pass' ? 'PASS' : status === 'partial' ? 'PARTIAL' : status === 'info' ? 'INFO' : 'FAIL';
  console.log(`  ${tag.padEnd(7)} ${id} — ${text.slice(0, 470)}`);
  return status;
}
const pass = (area, id, detail) => record(area, id, 'pass', detail);
const fail = (area, id, detail) => record(area, id, 'fail', detail);
const partial = (area, id, detail) => record(area, id, 'partial', detail);
const expect = (area, id, cond, detail) => cond ? pass(area, id, detail) : fail(area, id, detail);
function info(id, detail) { record(currentArea, id, 'info', detail); }

/* ------------------------------------------------------------------ environment + server */
const ENV_ALLOW = ['PATH', 'SystemRoot', 'SYSTEMROOT', 'windir', 'PATHEXT', 'COMSPEC', 'TEMP', 'TMP', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'OS', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'ProgramFiles', 'ProgramFiles(x86)', 'ProgramData', 'CommonProgramFiles', 'COMPUTERNAME', 'USERNAME', 'USERDOMAIN'];
const baseEnv = Object.fromEntries(ENV_ALLOW.filter(k => process.env[k] !== undefined).map(k => [k, process.env[k]]));
const pwPath = process.env.PLAYWRIGHT_MODULE || join(ROOT, 'data', 'verify', 'node_modules', 'playwright-core', 'index.mjs');
const chromiumPath = process.env.CHROMIUM_PATH || join(ROOT, 'data', 'browsers', 'chromium_headless_shell-1260', 'chrome-headless-shell-win64', 'chrome-headless-shell.exe');
const RESERVED_PORTS = new Set([18960, 18961]); // running soak — never touch

async function freePort() {
  for (;;) {
    const probe = createServer();
    probe.listen(0, '127.0.0.1');
    await once(probe, 'listening');
    const { port } = probe.address();
    probe.close();
    await once(probe, 'close');
    if (!RESERVED_PORTS.has(port)) return port;
  }
}

let server = null; // { base, viewerBase, port, viewerPort, proc, dataDir, output }
async function startServer() {
  await mkdir(TMP_ROOT, { recursive: true });
  const dataDir = await mkdtemp(join(TMP_ROOT, 'unification-accept-'));
  const port = await freePort();
  let viewerPort = await freePort();
  while (viewerPort === port) viewerPort = await freePort();
  const env = {
    ...baseEnv,
    DATA_DIR: dataDir, PORT: String(port), VIEWER_PORT: String(viewerPort), HOSTS: '127.0.0.1',
    TV_AGENT_PORT: '', ASSETRIZZ_SHA: '', TMPDIR: TMP_ROOT, ASSETRIZZ_ROOT: join(ROOT, 'data', 'real-rigs'),
  };
  const proc = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  proc.stdout.on('data', d => { output += String(d); });
  proc.stderr.on('data', d => { output += String(d); });
  for (let i = 0; i < 500 && !output.includes(`listening on 127.0.0.1:${port}`) && proc.exitCode === null; i++) await delay(50);
  if (!output.includes(`listening on 127.0.0.1:${port}`)) { proc.kill(); throw new Error('server.mjs did not start: ' + output.slice(0, 600)); }
  server = { base: `http://127.0.0.1:${port}`, viewerBase: `http://127.0.0.1:${viewerPort}`, port, viewerPort, proc, dataDir, output: () => output };
  return server;
}
async function stopServer() {
  if (!server) return;
  const { proc, dataDir } = server;
  try { proc.kill(); await Promise.race([once(proc, 'exit'), delay(4000)]); } catch { /* already gone */ }
  server = null;
  if (!KEEP) await rm(dataDir, { recursive: true, force: true }).catch(() => {});
}

let base = '';
let viewerBase = '';
async function http(method, url, body, headers = {}) {
  const res = await fetch(url, { method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: body !== undefined ? JSON.stringify(body) : undefined, cache: 'no-store', redirect: 'manual' });
  const type = res.headers.get('content-type') || '';
  let data;
  if (type.includes('json')) data = await res.json().catch(() => null);
  else data = Buffer.from(await res.arrayBuffer());
  return { status: res.status, ok: res.ok, data, type, headers: res.headers };
}
const getJson = async path => (await http('GET', base + path)).data;
const creative = (path, opts = {}) => http(opts.method || 'GET', base + '/api/creative' + path, opts.body);
const tvApi = (path, opts = {}) => http(opts.method || 'GET', base + '/api/tv' + path, opts.body);
const libraryApi = (opts = {}) => http(opts.method || 'GET', base + '/api/tv/library', opts.body);
async function getProject(id) { const r = await creative(`/projects/${encodeURIComponent(id)}`); if (r.status !== 200) throw new Error(`GET creative project ${id} -> ${r.status}`); return r.data; }
async function getTv() { const r = await tvApi(''); if (r.status !== 200) throw new Error(`GET /api/tv -> ${r.status}`); return r.data; }
const errText = e => String(e && (e.stack || e.message) || e).slice(0, 600);
const totalIssueCount = s => s.issueSummary().total;

/* ------------------------------------------------------------------ browser sessions */
let browser = null;
const externalAttempts = []; // every non-loopback request attempted by any page/context
const consoleLog = (s, m) => `${s}: ${m}`;

async function makeSession(name, { origins, viewport = { width: 1366, height: 768 } } = {}) {
  const allowOrigins = origins || [base];
  const state = { issues: { console: [], pageerror: [], failed: [], external: [], expectedFail: [] }, expectFail: [], pages: [] };
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block', acceptDownloads: false });
  state.ctx = ctx;
  await ctx.route('**/*', route => {
    const req = route.request();
    const u = new URL(req.url());
    if (allowOrigins.includes(u.origin) || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
    externalAttempts.push(`${name}: ${u.href.slice(0, 200)}`);
    state.issues.external.push(u.href.slice(0, 200));
    return route.abort();
  });
  state.attach = page => {
    state.pages.push(page);
    page.on('pageerror', e => state.issues.pageerror.push(`${name}: ${String(e.stack || e).slice(0, 400)}`));
    page.on('console', msg => { if (msg.type() === 'error') state.issues.console.push(`${name}: ${msg.text().slice(0, 320)}`); });
    page.on('dialog', d => { if (d.type() === 'beforeunload') d.accept().catch(() => {}); else d.dismiss().catch(() => {}); }); // native alert/confirm must never appear; beforeunload prompts (dirty editors) are accepted so navigation can proceed
    page.on('response', r => {
      if (r.status() < 400) return;
      const u = r.url();
      const shown = u.replace(base, '').replace(viewerBase, '[viewer]');
      if (state.expectFail.some(re => re.test(u))) { state.issues.expectedFail.push(`${r.status()} ${shown}`); return; }
      state.issues.failed.push(`${r.status()} ${shown}`);
    });
    return page;
  };
  state.page = state.attach(await ctx.newPage());
  state.page.setDefaultTimeout(25000);
  state.resetIssues = () => { for (const k of Object.keys(state.issues)) state.issues[k] = []; state.expectFail = []; };
  state.issueSummary = () => {
    const uniq = a => [...new Set(a)];
    const consoleErrors = uniq(state.issues.console);
    return { console: consoleErrors, pageerror: uniq(state.issues.pageerror), failed: uniq(state.issues.failed), external: uniq(state.issues.external), expectedFail: uniq(state.issues.expectedFail), total: consoleErrors.length + uniq(state.issues.pageerror).length + uniq(state.issues.failed).length + uniq(state.issues.external).length };
  };
  return state;
}
function fmtIssues(s) {
  const i = s.issueSummary();
  return `console=${i.console.length ? JSON.stringify(i.console).slice(0, 260) : 0}, pageerror=${i.pageerror.length ? JSON.stringify(i.pageerror).slice(0, 220) : 0}, http>=400=${i.failed.length ? JSON.stringify(i.failed).slice(0, 260) : 0}, external=${i.external.length ? JSON.stringify(i.external).slice(0, 160) : 0}`;
}

const SETTLE = {
  home: () => !document.querySelector('#continueBody .rz-loading') && !document.querySelector('#recentBody .rz-loading') && !document.querySelector('#activityBody .rz-loading'),
  create: () => { const c = document.getElementById('composerInput'); const ms = document.getElementById('modelSummary'); return !!c && c.offsetWidth > 0 && ms && !/Checking model/.test(ms.textContent || ''); },
  library: () => { const n = document.getElementById('notice'); return n && !/^Loading/.test(n.textContent || '') && document.getElementById('cards')?.childElementCount > 0; },
  network: () => { const t = document.getElementById('nw-rev-text'); return t && !/Loading/.test(t.textContent || ''); },
  publish: () => document.getElementById('workflow')?.hidden === false || document.getElementById('chooser')?.hidden === false || /unavailable/i.test(document.querySelector('.pub-empty')?.textContent || ''),
  watch: () => document.querySelectorAll('#channels [role="button"], #channels > *').length > 0 && document.getElementById('player')?.dataset.state !== 'loading',
  producer: () => /Saved|Ready|Unsaved/.test(document.getElementById('status')?.textContent || '') && document.querySelectorAll('#lines article').length > 0,
  stage: () => /Saved|Ready|revision|Convert/i.test(document.getElementById('status')?.textContent || '') && !document.getElementById('main')?.hidden,
  motion: () => /Saved|Ready|Loading/i.test(document.getElementById('status')?.textContent || '') && !/Loading cast/.test(document.getElementById('status')?.textContent || '') && document.getElementById('episode')?.options.length > 0,
  coverage: () => /Saved|ready|plan|Line/i.test(document.getElementById('status')?.textContent || '') && document.querySelectorAll('#board article').length > 0,
  timeline: () => document.querySelectorAll('#episode option, #tracks *').length > 0 && !/Loading/i.test(document.body.innerText.slice(0, 400)),
  control: () => { const s = document.getElementById('status'); return document.getElementById('program')?.options.length > 0; },
  director: () => document.getElementById('director-episode')?.options.length > 0,
  universe: () => !document.querySelector('.uz-loading, .rz-loading'),
  settings: () => !document.querySelector('.rz-loading, .st-loading'),
  ops: () => /Ready|Loaded|stations|inventory/i.test(document.body.innerText.slice(0, 2500)),
  studio: () => document.querySelectorAll('canvas').length > 0,
};
async function settle(page, id, extraMs = 350) {
  const cond = SETTLE[id];
  if (cond) await page.waitForFunction(cond, null, { timeout: 15000, polling: 120 }).catch(() => {});
  await page.waitForFunction(() => document.readyState === 'complete', null, { timeout: 8000 }).catch(() => {});
  await delay(extraMs);
}
async function goto(path, id, { session } = {}) {
  const s = session || mainSession;
  await s.page.goto(base + path, { waitUntil: 'load' });
  if (id) await settle(s.page, id);
}
async function waitFn(page, fn, arg, { timeout = 20000, label = 'condition' } = {}) {
  try { await page.waitForFunction(fn, arg, { timeout, polling: 100 }); return true; }
  catch { return false; }
}
const short = (v, n = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/* ------------------------------------------------------------------ screenshots */
const shotsTaken = [];
async function shot(name, { page, session, fullPage = false, scrollTo = '' } = {}) {
  const p = page || (session || mainSession).page;
  if (scrollTo) { await p.evaluate(sel => { const el = document.querySelector(sel); if (!el) return; el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -64); }, scrollTo).catch(() => {}); await delay(420); }
  else await p.evaluate(() => { window.scrollTo(0, 0); }).catch(() => {});
  await p.mouse.move(1, 1).catch(() => {});
  await delay(180);
  await p.waitForFunction(() => document.fonts?.status === 'loaded', null, { timeout: 3000 }).catch(() => {});
  const file = join(SHOTS_DIR, name + '.png');
  await p.screenshot({ path: file, fullPage });
  const st = await stat(file);
  let dims = null;
  try { const head = (await readFile(file)).subarray(0, 24); if (head.toString('latin1', 1, 4) === 'PNG') dims = { w: head.readUInt32BE(16), h: head.readUInt32BE(20) }; } catch { /* ignore */ }
  const entry = { name: `${name}.png`, bytes: st.size, dims };
  const idx = shotsTaken.findIndex(x => x.name === entry.name);
  if (idx >= 0) shotsTaken[idx] = entry; else shotsTaken.push(entry);
  return file;
}

/* ------------------------------------------------------------------ page audits */
async function auditVisual(page, { expectShell } = {}) {
  return page.evaluate(({ expectShell }) => {
    const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
    const h1s = [...document.querySelectorAll('h1')].filter(vis).map(e => (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80));
    const vw = window.innerWidth;
    const offenders = [];
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.visibility === 'hidden' || cs.display === 'none') continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      if (r.right <= 0) continue; // off-screen skip links parked to the left of the viewport
      let p = el.parentElement, clipped = false;
      while (p && p !== document.body) { const ps = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(ps.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (clipped) continue;
      if (r.right > vw + 1 || r.left < -1) offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''} [${Math.round(r.left)}..${Math.round(r.right)}]`);
    }
    const shell = !!document.getElementById('rz-shell');
    const navCurrent = [...document.querySelectorAll('#rz-primary-nav [aria-current="page"]')].map(a => a.dataset.nav);
    return {
      title: document.title, h1s, shell, navCurrent, scrollWidth: document.documentElement.scrollWidth, innerWidth: vw,
      bodyScrollWidth: document.body.scrollWidth, offenders: [...new Set(offenders)].slice(0, 8),
      shellExpected: expectShell === undefined ? null : expectShell,
      brokenImages: [...document.querySelectorAll('img')].filter(i => vis(i) && i.complete && i.naturalWidth === 0).map(i => i.id || i.src.slice(0, 60)),
    };
  }, { expectShell });
}
async function focusAudit(page, maxTabs = 10) {
  await page.evaluate(() => { window.scrollTo(0, 0); const a = document.activeElement; if (a && a !== document.body && typeof a.blur === 'function') a.blur(); });
  const sample = []; const failures = []; const seen = new Set(); let count = 0;
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { end: true };
      const cs = getComputedStyle(el);
      const width = parseFloat(cs.outlineWidth) || 0;
      const outlineVisible = cs.outlineStyle !== 'none' && width > 0;
      const shadow = !!cs.boxShadow && cs.boxShadow !== 'none';
      const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
      return {
        key: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls,
        label: (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 28),
        indicator: outlineVisible || shadow, focusVisible: el.matches(':focus-visible'), outline: `${cs.outlineStyle} ${width}px`, shadow: shadow ? cs.boxShadow.slice(0, 60) : 'none',
        top: Math.round(el.getBoundingClientRect().top),
      };
    });
    if (r.end) break;
    const uniq = r.key + '|' + r.label;
    if (seen.has(uniq)) break;
    seen.add(uniq); count += 1;
    sample.push(`${r.key}${r.label ? `("${r.label}")` : ''}`);
    if (!r.indicator) failures.push({ key: r.key, label: r.label, outline: r.outline, shadow: r.shadow, focusVisible: r.focusVisible });
  }
  return { count, sample, failures };
}

/* ================================================================== REF */
const REF_PAGES = [
  { id: 'home', path: '/home.html', shell: true, nav: 'home', extra: true },
  { id: 'create', path: '/create.html', shell: true, nav: 'create', extra: true },
  { id: 'library', path: '/library.html', shell: true, nav: 'library' },
  { id: 'universe', path: '/universe.html', shell: true, nav: 'universe' },
  { id: 'network', path: '/network.html', shell: true, nav: 'network', extra: true },
  { id: 'publish', path: '/publish.html', shell: true, nav: null },
  { id: 'settings', path: '/settings.html', shell: true, nav: 'settings' },
  { id: 'watch', path: '/watch.html', shell: false, nav: null },
  { id: 'component-reference', path: '/component-reference.html', shell: true, nav: null },
  { id: 'producer', path: '/produce.html', shell: true, nav: null },
  { id: 'stage', path: '/stage.html', shell: true, nav: null },
  { id: 'motion', path: '/motion.html', shell: true, nav: null },
  { id: 'coverage', path: '/coverage.html', shell: true, nav: null },
  { id: 'timeline', path: '/timeline.html', shell: true, nav: null },
  { id: 'control', path: '/control.html', shell: true, nav: null },
  { id: 'director', path: '/director.html', shell: true, nav: null },
  { id: 'choreography', path: '/choreography.html', shell: true, nav: null },
  { id: 'ops', path: '/ops.html', shell: true, nav: null },
  { id: 'studio', path: '/', shell: true, nav: null },
];
const VIEWPORTS = [{ w: 1366, h: 768, name: '1366x768' }, { w: 1024, h: 768, name: '1024x768' }, { w: 1920, h: 1080, name: '1920x1080' }, { w: 390, h: 844, name: '390x844' }];

let mainSession = null;
async function areaREF() {
  section('REF', 'Reference pages: load, shell/nav, horizontal overflow, focus, keyboard, states');
  const s = await makeSession('ref', { origins: [base] });
  const page = s.page;
  try {
    for (const spec of REF_PAGES) {
      s.resetIssues();
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(base + spec.path, { waitUntil: 'load' });
      await settle(page, spec.id);
      const info = await auditVisual(page, { expectShell: spec.shell });
      const issues = s.issueSummary();
      const loadOk = issues.total === 0 && info.title.length > 0 && info.h1s.length >= 1;
      expect('REF', `${spec.id}:load`, loadOk, `title "${short(info.title, 60)}", visible h1 ${JSON.stringify(info.h1s).slice(0, 130)}, brokenImages ${info.brokenImages.length}; ${fmtIssues(s)}`);
      const navOk = info.shell === spec.shell && (spec.nav ? (info.navCurrent.length === 1 && info.navCurrent[0] === spec.nav) : true);
      expect('REF', `${spec.id}:shell`, navOk, `shell present=${info.shell} (expected ${spec.shell}), aria-current=[${info.navCurrent.join(',')}] (expected ${spec.nav || 'none'})`);
      // Visible focus on Tab.
      const focus = await focusAudit(page, 10);
      expect('REF', `${spec.id}:focus`, focus.count > 0 && focus.failures.length === 0, `${focus.count} Tab stops: ${short(focus.sample.join(' → '), 280)}${focus.failures.length ? `; NO VISIBLE INDICATOR: ${JSON.stringify(focus.failures).slice(0, 360)}` : '; every sampled stop shows outline/box-shadow'}`);
      // Responsive overflow at 4 (or 5) viewports.
      const vps = spec.extra ? [...VIEWPORTS, { w: 2560, h: 1440, name: '2560x1440' }] : VIEWPORTS;
      const res = [];
      for (const vp of vps) {
        if (vp.w === 1366) { res.push({ name: vp.name, sw: info.scrollWidth, iw: info.innerWidth, offenders: info.offenders }); continue; }
        await page.setViewportSize({ width: vp.w, height: vp.h });
        await page.waitForFunction(w => window.innerWidth === w, vp.w, { timeout: 4000 }).catch(() => {});
        await delay(260);
        const a = await auditVisual(page);
        res.push({ name: vp.name, sw: a.scrollWidth, iw: a.innerWidth, offenders: a.offenders });
      }
      const bad = res.filter(r => r.sw > r.iw || r.offenders.length);
      expect('REF', `${spec.id}:overflow`, bad.length === 0, res.map(r => `${r.name}: ${r.sw}/${r.iw}${r.offenders.length ? ` offenders=${r.offenders.join(',')}` : ''}`).join('; '));
      // console/page errors caused by resizing/reflow
      const after = s.issueSummary();
      if (after.total) fail('REF', `${spec.id}:resize-errors`, JSON.stringify(after).slice(0, 500));
    }

    // ---------------- keyboard shortcuts (fresh session, no data needed)
    const k = await makeSession('kbd', { origins: [base] });
    try {
      const p = k.page;
      await p.goto(base + '/home.html', { waitUntil: 'load' }); await settle(p, 'home');
      await p.keyboard.press('Shift+Slash');
      const helpOpen = await waitFn(p, () => document.getElementById('rz-shortcuts-dialog')?.open === true, null, { timeout: 3000 });
      const helpText = helpOpen ? short(await p.locator('#rz-shortcuts-dialog').innerText(), 120) : '';
      await p.keyboard.press('Escape');
      const helpClosed = await waitFn(p, () => !document.getElementById('rz-shortcuts-dialog')?.open, null, { timeout: 3000 });
      expect('REF', 'kbd:help', helpOpen && helpClosed, `"?" opened help dialog (open=${helpOpen}, "${helpText}") and Esc closed it (closed=${helpClosed})`);
      await p.keyboard.press('Alt+KeyD');
      const drawerVisible = await waitFn(p, () => { const d = document.getElementById('rz-director-drawer'); return d && !d.hidden && d.classList.contains('open'); }, null, { timeout: 4000 });
      const drawerFocus = await waitFn(p, () => { const d = document.getElementById('rz-director-drawer'); const a = document.activeElement; return !!(d && !d.hidden && a && d.contains(a)); }, null, { timeout: 2500 });
      const drawerDbg = await p.evaluate(() => { const d = document.getElementById('rz-director-drawer'); const a = document.activeElement; const i = document.getElementById('rz-director-input'); return { hidden: d?.hidden, cls: d?.className, active: a ? (a.tagName + '#' + a.id) : null, inputDisabled: i?.disabled, msg: (d?.querySelector('#rz-director-messages')?.innerText || '').replace(/\s+/g, ' ').slice(0, 90) }; });
      await p.keyboard.press('Escape');
      const drawerClosed = await waitFn(p, () => document.getElementById('rz-director-drawer')?.hidden === true, null, { timeout: 3000 });
      expect('REF', 'kbd:alt-d-home', drawerVisible && drawerClosed, `Alt+D opened the Director drawer (class "${drawerDbg.cls}", message "${drawerDbg.msg}") and Esc closed it=${drawerClosed}`);
      expect('REF', 'kbd:alt-d-home-focus', drawerVisible && drawerFocus, `focus moved into the opened drawer=${drawerFocus}; activeElement after Alt+D is ${drawerDbg.active}, #rz-director-input disabled=${drawerDbg.inputDisabled} (openDirector calls focus() in rAF after resolveDirectorProject disabled the field)`);
      await p.keyboard.press('Alt+Digit2');
      const wentCreate = await p.waitForURL(/\/create\.html/, { timeout: 6000 }).then(() => true).catch(() => false);
      expect('REF', 'kbd:alt-2-create', wentCreate, `Alt+2 navigated to ${p.url().replace(base, '')}`);
      await settle(p, 'create');
      await p.keyboard.press('Alt+KeyD');
      const focusComposer = await waitFn(p, () => document.activeElement?.id === 'composerInput', null, { timeout: 3000 });
      const drawerStillHidden = await p.evaluate(() => document.getElementById('rz-director-drawer')?.hidden !== false);
      expect('REF', 'kbd:alt-d-create', focusComposer && drawerStillHidden, `Alt+D on Create focuses the persistent composer #composerInput=${focusComposer}, drawer stays closed=${drawerStillHidden}`);
      // Shell shortcuts deliberately ignore keystrokes while a text field is focused; blur the composer before Alt+P.
      await p.evaluate(() => { const a = document.activeElement; if (a && typeof a.blur === 'function') a.blur(); });
      await p.keyboard.press('Alt+KeyP');
      const wentPublish = await p.waitForURL(/\/publish\.html/, { timeout: 6000 }).then(() => true).catch(() => false);
      await settle(p, 'publish');
      const pubState = await p.evaluate(() => ({ chooser: !document.getElementById('chooser')?.hidden, workflow: !document.getElementById('workflow')?.hidden, heading: document.querySelector('.pub-step h2')?.textContent || '' }));
      expect('REF', 'kbd:alt-p-publish', wentPublish && (pubState.chooser || pubState.workflow), `Alt+P navigated to ${p.url().replace(base, '')} (chooser=${pubState.chooser}, workflow=${pubState.workflow}, heading "${short(pubState.heading, 50)}")`);
      // Network tabs: click + keyboard (ArrowDown / ArrowRight / Enter)
      await p.goto(base + '/network.html', { waitUntil: 'load' }); await settle(p, 'network');
      const tabState = () => p.evaluate(() => ({ focus: document.activeElement?.id || '', selected: [...document.querySelectorAll('#nw-tabs [role="tab"]')].filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.area), visible: [...document.querySelectorAll('.nw-panel')].filter(x => !x.hidden).map(x => x.dataset.panel), hash: location.hash }));
      await p.locator('#nw-tab-overview').click();
      const t0 = await tabState();
      await p.locator('#nw-tab-overview').focus();
      await p.keyboard.press('ArrowDown');
      const t1 = await tabState();
      await p.keyboard.press('ArrowRight');
      const t2 = await tabState();
      await p.keyboard.press('Enter');
      const t3 = await tabState();
      const tabOk = t0.selected.join() === 'overview' && t1.focus === 'nw-tab-stations' && t1.selected.join() === 'stations' && t2.focus === 'nw-tab-programming' && t2.selected.join() === 'programming' && t3.selected.join() === 'programming' && t3.hash === '#programming';
      expect('REF', 'kbd:network-tabs', tabOk, `click overview→[${t0.selected}]/panel[${t0.visible}]; ArrowDown→focus ${t1.focus} selected[${t1.selected}] panel[${t1.visible}]; ArrowRight→focus ${t2.focus} selected[${t2.selected}]; Enter→hash ${t3.hash} selected[${t3.selected}]`);
      // Every network tab reachable by click
      const tabResults = [];
      for (const area of ['stations', 'programming', 'production', 'live', 'audience', 'operations', 'overview']) {
        await p.locator(`#nw-tab-${area}`).click();
        await delay(160);
        const st = await tabState();
        const panelText = short(await p.locator(`#nw-panel-${area}`).innerText(), 70);
        tabResults.push({ area, ok: st.selected.join() === area && st.visible.join() === area && st.hash === '#' + area && panelText.length > 0, panelText });
      }
      expect('REF', 'kbd:network-tabs-click', tabResults.every(r => r.ok), 'clicked ' + tabResults.map(r => `${r.area}${r.ok ? '✓' : '✗'}`).join(' ') + `; panels render text (e.g. operations: "${tabResults.find(r => r.area === 'operations')?.panelText}")`);
      // Watch shortcuts: ? / Esc / ArrowRight / ArrowLeft
      await p.goto(base + '/watch.html', { waitUntil: 'load' }); await settle(p, 'watch');
      await p.locator('#player').click({ position: { x: 10, y: 10 } }).catch(() => {});
      const s0 = await p.evaluate(() => ({ station: document.getElementById('station')?.textContent || '', title: document.getElementById('title')?.textContent || '', helpOpen: document.getElementById('helpDialog')?.open === true }));
      await p.keyboard.press('Shift+Slash');
      const wHelp = await waitFn(p, () => document.getElementById('helpDialog')?.open === true, null, { timeout: 2500 });
      await p.keyboard.press('Escape');
      const wHelpClosed = await waitFn(p, () => document.getElementById('helpDialog')?.open !== true, null, { timeout: 2500 });
      await p.keyboard.press('ArrowRight');
      const rightChanged = await waitFn(p, prev => (document.getElementById('station')?.textContent || '') !== prev, s0.station, { timeout: 4000 });
      const s1 = await p.evaluate(() => ({ station: document.getElementById('station')?.textContent || '', title: document.getElementById('title')?.textContent || '' }));
      await p.keyboard.press('ArrowLeft');
      const leftBack = await waitFn(p, prev => (document.getElementById('station')?.textContent || '') === prev, s0.station, { timeout: 4000 });
      const s2 = await p.evaluate(() => ({ station: document.getElementById('station')?.textContent || '', title: document.getElementById('title')?.textContent || '' }));
      expect('REF', 'kbd:watch-shortcuts', wHelp && wHelpClosed && rightChanged && leftBack, `"?" opened watch help=${wHelp}, Esc closed=${wHelpClosed}; ArrowRight "${s0.station}" → "${s1.station}" (${rightChanged}); ArrowLeft back to "${s2.station}" (${leftBack})`);
      const watchIssues = k.issueSummary();
      expect('REF', 'kbd:no-errors', watchIssues.total === 0, fmtIssues(k));
    } finally { await k.ctx.close(); }

    // ---------------- loading / empty / error states
    const e = await makeSession('states', { origins: [base] });
    try {
      const p = e.page;
      // Home: creative projects outage → error state with retry, then recovery.
      await p.route('**/api/creative/projects', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Simulated outage for acceptance test' }) }));
      e.expectFail = [/\/api\/creative\/projects$/];
      await p.goto(base + '/home.html', { waitUntil: 'load' });
      const homeErrShown = await waitFn(p, () => !!document.querySelector('#continueBody .rz-error-state, #recentBody .rz-error-state'), null, { timeout: 9000 });
      const homeErr = await p.evaluate(() => ({ continueText: document.getElementById('continueBody')?.innerText || '', retry: !!document.querySelector('#continueBody button, #continueBody [role="button"]') }));
      await p.unroute('**/api/creative/projects');
      e.resetIssues();
      const retryBtn = p.locator('#continueBody button').first();
      if (await retryBtn.count()) await retryBtn.click();
      const homeRecovered = await waitFn(p, () => !document.querySelector('#continueBody .rz-error-state'), null, { timeout: 9000 });
      expect('REF', 'state:home-error', homeErrShown && homeErr.retry && homeRecovered, `503 on /api/creative/projects → error state shown=${homeErrShown} ("${short(homeErr.continueText, 110)}"), retry button=${homeErr.retry}; after unroute+retry recovered=${homeRecovered}`);
      // Network: /api/tv outage → error state, refresh recovers.
      await p.route('**/api/tv', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Simulated TV outage for acceptance test' }) }));
      e.expectFail = [/\/api\/tv$/];
      await p.goto(base + '/network.html', { waitUntil: 'load' });
      const netErrShown = await waitFn(p, () => { const el = document.getElementById('nw-overview-error'); return el && !el.hidden && (el.innerText || '').length > 10; }, null, { timeout: 10000 });
      const netErr = await p.evaluate(() => ({ error: document.getElementById('nw-overview-error')?.innerText || '', pill: document.getElementById('nw-rev-text')?.textContent || '', state: document.getElementById('nw-overview-stats')?.textContent || '' }));
      await p.unroute('**/api/tv');
      e.resetIssues();
      await p.locator('#nw-refresh').click();
      const netRecovered = await waitFn(p, () => /revision/i.test(document.getElementById('nw-rev-text')?.textContent || '') && document.getElementById('nw-overview-error')?.hidden !== false, null, { timeout: 10000 });
      const netAfter = await p.evaluate(() => ({ pill: document.getElementById('nw-rev-text')?.textContent || '', stations: document.querySelectorAll('#nw-overview-stations .nw-station-card').length }));
      expect('REF', 'state:network-error', netErrShown && netRecovered, `503 on /api/tv → #nw-overview-error shown=${netErrShown} ("${short(netErr.error, 110)}"), pill "${short(netErr.pill, 40)}"; Refresh recovered=${netRecovered} (pill "${short(netAfter.pill, 40)}", ${netAfter.stations} station cards)`);
      // Publish: unknown project id → chooser with honest "not found" message, workflow hidden.
      e.expectFail = [/\/api\/creative\/projects\/does-not-exist-acceptance/];
      await p.goto(base + '/publish.html?project=does-not-exist-acceptance', { waitUntil: 'load' });
      await settle(p, 'publish');
      const pubErr = await p.evaluate(() => ({ chooser: !document.getElementById('chooser')?.hidden, workflow: !document.getElementById('workflow')?.hidden, text: document.getElementById('chooser')?.innerText || document.querySelector('.pub-empty')?.innerText || '' }));
      expect('REF', 'state:publish-missing', pubErr.chooser && !pubErr.workflow && /not found|unavailable|could not/i.test(pubErr.text), `publish.html?project=does-not-exist-acceptance → chooser=${pubErr.chooser}, workflow=${pubErr.workflow}, message "${short(pubErr.text, 150)}"`);
      // Library: empty search state.
      await p.goto(base + '/library.html', { waitUntil: 'load' }); await settle(p, 'library');
      e.resetIssues();
      await p.locator('#search').fill('zzzz-no-such-asset-acceptance');
      const libEmpty = await waitFn(p, () => /No matches/i.test(document.getElementById('notice')?.textContent || '') && document.getElementById('cards')?.childElementCount === 0, null, { timeout: 4000 });
      const libText = await p.locator('#notice').innerText();
      expect('REF', 'state:library-empty', libEmpty, `search with no matches → notice "${short(libText, 110)}", cards 0`);
    } finally { await e.ctx.close(); }
  } finally { await s.ctx.close().catch(() => {}); }
}

/* ================================================================== SEC */
async function areaSEC() {
  section('SEC', 'Viewer listener boundary + no external/paid-provider calls');
  const probes = [
    ['viewer_root', viewerBase + '/', [200], /watch\.mjs|id="player"/, null],
    ['viewer_watch', viewerBase + '/watch.html', [200], /id="player"/, null],
    ['viewer_shell_mjs', viewerBase + '/unification-shell.mjs', [403, 404], null, /rz-shell|NAV_REGISTRY/],
    ['viewer_shell_css', viewerBase + '/unification.css', [403, 404], null, /--rz-bg/],
    ['viewer_home', viewerBase + '/home.html', [403, 404], null, /continueSection/],
    ['viewer_network', viewerBase + '/network.html', [403, 404], null, /nw-tabs/],
    ['viewer_control', viewerBase + '/control.html', [403, 404], null, /program/],
    ['viewer_create', viewerBase + '/create.html', [403, 404], null, /composerInput/],
    ['viewer_creative_projects', viewerBase + '/api/creative/projects', [403, 404], null, /"projects"/],
    ['viewer_tv_commands', viewerBase + '/api/tv/commands', [403, 404], null, /"commands"/],
    ['viewer_tv_library', viewerBase + '/api/tv/library', [403, 404], null, /"items"/],
    ['viewer_audience_operator', viewerBase + '/api/audience/control', [403, 404], null, /"stations"/],
  ];
  const rows = [];
  for (const [id, url, want, bodyRe, leakRe] of probes) {
    const r = await http('GET', url);
    const text = Buffer.isBuffer(r.data) ? r.data.toString('utf8') : JSON.stringify(r.data || '');
    const statusOk = want.includes(r.status);
    const bodyOk = !bodyRe || bodyRe.test(text);
    const noLeak = !leakRe || !leakRe.test(text);
    rows.push({ id, status: r.status, ok: statusOk && bodyOk && noLeak });
    expect('SEC', id, statusOk && bodyOk && noLeak, `${new URL(url).pathname} on viewer port → HTTP ${r.status}${statusOk ? '' : ` (expected ${want.join('/')})`}${bodyOk ? '' : ' body marker missing'}${noLeak ? '' : ' LEAKED operator payload'}`);
  }
  // viewer /api/tv: only enabled stations, no operator commands
  const vtv = await http('GET', viewerBase + '/api/tv');
  const vs = vtv.data || {};
  const onlyEnabled = Array.isArray(vs.stations) && vs.stations.length > 0 && vs.stations.every(s => s.enabled !== false);
  expect('SEC', 'viewer_tv_payload', vtv.status === 200 && onlyEnabled && !('commands' in vs), `viewer /api/tv HTTP ${vtv.status}, ${vs.stations?.length || 0} stations, all enabled=${onlyEnabled}, episodes=${vs.episodes?.length || 0}`);
  const opHome = await http('GET', base + '/home.html');
  const opCreative = await http('GET', base + '/api/creative/projects');
  const opShell = await http('GET', base + '/unification-shell.mjs');
  expect('SEC', 'operator_port_works', opHome.status === 200 && opCreative.status === 200 && opShell.status === 200, `operator: /home.html ${opHome.status}, /api/creative/projects ${opCreative.status}, /unification-shell.mjs ${opShell.status}`);
  // Real browser on the viewer listener
  const v = await makeSession('viewer', { origins: [viewerBase] });
  try {
    const p = v.page;
    await p.goto(viewerBase + '/', { waitUntil: 'load' });
    await waitFn(p, () => document.querySelectorAll('#channels > *').length > 0 && document.getElementById('player')?.dataset.state !== 'loading', null, { timeout: 12000 });
    await delay(600);
    const info = await p.evaluate(() => ({
      title: document.title, h1: document.querySelector('h1')?.innerText?.replace(/\s+/g, ' ') || '', shell: !!document.getElementById('rz-shell'), rizz: typeof window.RizzShell, bodyClass: document.body.className,
      adminLinks: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /home\.html|network\.html|control\.html|create\.html|unification/.test(h || '')),
      channels: [...document.querySelectorAll('#channels > *')].length, station: document.getElementById('station')?.textContent || '', title2: document.getElementById('title')?.textContent || '',
      hasAdminWords: /creative projects|API key|Control room|Network overview/i.test(document.body.innerText || ''),
    }));
    const vi = v.issueSummary();
    expect('SEC', 'viewer_root_browser', info.shell === false && info.rizz === 'undefined' && info.adminLinks.length === 0 && vi.total === 0 && info.channels > 0, `viewer / → title "${info.title}", h1 "${info.h1}", #rz-shell=${info.shell}, window.RizzShell=${info.rizz}, body "${info.bodyClass}", ${info.channels} channels, now playing "${short(info.station, 30)} · ${short(info.title2, 40)}", admin links=${info.adminLinks.length}, ${fmtIssues(v)}`);
  } finally { await v.ctx.close().catch(() => {}); }
  // No paid providers / external calls
  const summaries = (await creative('/projects')).data?.projects || [];
  const projects = [];
  for (const sum of summaries) { const d = await creative(`/projects/${encodeURIComponent(sum.id)}`); if (d.status === 200) projects.push(d.data); }
  const kinds = projects.map(p => `${p.title || p.id}:${p.provider?.kind}`);
  const allMock = projects.length > 0 && projects.every(p => p.provider?.kind === 'mock');
  const providerDetail = `${projects.length} creative projects; provider kinds: ${kinds.join(', ') || '(none yet)'}`;
  if (projects.length) expect('SEC', 'no_paid_provider', allMock, providerDetail);
  else info('no_paid_provider', `${providerDetail} — SEC ran without Journey A (subset run); every project created by the full run is asserted mock`);
  expect('SEC', 'no_external_requests', externalAttempts.length === 0, `non-loopback requests attempted across every browser session: ${externalAttempts.length}${externalAttempts.length ? ' → ' + JSON.stringify(externalAttempts.slice(0, 5)) : ''}`);
  const status = await creative('/status');
  expect('SEC', 'fresh_data_no_model', status.data?.provider?.kind === 'none' || status.data?.provider?.configured === false, `fresh DATA_DIR /api/creative/status provider.kind=${status.data?.provider?.kind}, configured=${status.data?.provider?.configured} (provider API keys stripped from child env)`);
  results.artifacts.security = { probes: rows, externalAttempts };
}

/* ================================================================== shared helpers for journeys */
const M = { projectA: null, projectB: null, ui: {} };
const PROMPT_A = 'Make a 30-second animated comedy about a trapeze artist who quits the circus to become a small-town baker.';
const PROMPT_B = 'Make a 30-second animated comedy about a lighthouse cat who runs a midnight bakery for insomniac seagulls.';
const RAIL = [
  { ws: 'stage', page: 'stage', re: /\/stage\.html/, select: '#episode', label: 'Stage' },
  { ws: 'animate', page: 'motion', re: /\/motion\.html/, select: '#episode', label: 'Animate (Motion)' },
  { ws: 'camera', page: 'coverage', re: /\/coverage\.html/, select: '#episode', label: 'Camera (Coverage)' },
  { ws: 'sound', page: 'control', re: /\/control\.html/, select: '#program', hash: '#sound', label: 'Sound (Control #sound)' },
  { ws: 'graphics', page: 'control', re: /\/control\.html/, select: '#program', hash: '#cues', label: 'Graphics (Control #cues)' },
  { ws: 'timeline', page: 'timeline', re: /\/timeline\.html/, select: '#episode', label: 'Timeline' },
  { ws: 'publish', page: 'publish', re: /\/publish\.html/, select: null, label: 'Publish' },
];

async function ctxOf(p) {
  return p.evaluate(() => {
    const c = window.RizzShell?.getContext?.() || {};
    return { creativeProjectId: c.creativeProjectId, episodeId: c.episodeId, sceneId: c.sceneId, stationId: c.stationId, selectedActors: c.selectedActors || [], workspace: c.workspace, page: c.page, returnTo: c.returnTo };
  });
}
async function projectRow(id, { timeout = 90000 } = {}) {
  const t0 = Date.now();
  for (;;) {
    const p = await getProject(id);
    const active = ['queued', 'running'].includes(p.job?.status) || ['running', 'queued'].includes(p.status);
    if (!active) return p;
    if (Date.now() - t0 > timeout) throw new Error(`project ${id} did not finish within ${timeout}ms (status ${p.status}, job ${p.job?.status})`);
    await delay(200);
  }
}
async function waitRenders(id, { timeout = 90000 } = {}) {
  const t0 = Date.now();
  for (;;) {
    const p = await getProject(id);
    if (!(p.renders || []).some(r => ['queued', 'running'].includes(r.status))) return p;
    if (Date.now() - t0 > timeout) return p;
    await delay(300);
  }
}
async function produceViaApi(prompt, { mode = 'quick', timeout = 90000 } = {}) {
  const created = await creative('/projects', { method: 'POST', body: { mode, provider: { kind: 'mock' }, brief: prompt } });
  if (created.status !== 201) throw new Error(`POST /api/creative/projects -> ${created.status} ${JSON.stringify(created.data).slice(0, 240)}`);
  const id = created.data.id;
  const p = await projectRow(id, { timeout });
  const r = await waitRenders(id, { timeout });
  return r;
}
async function openProjectMenu(p) {
  await p.locator('#rz-project-btn').click();
  const open = await waitFn(p, () => { const m = document.getElementById('rz-project-menu'); return m && !m.hidden && !!m.querySelector('[data-project-id], [data-network-episode]'); }, null, { timeout: 9000 });
  return p.evaluate(opened => {
    const m = document.getElementById('rz-project-menu');
    return {
      open: opened, text: (m?.innerText || '').replace(/\s+/g, ' '), hidden: m?.hidden, expanded: document.getElementById('rz-project-btn')?.getAttribute('aria-expanded'),
      labels: [...m.querySelectorAll('.rz-menu-label')].map(x => x.textContent.trim()),
      projects: [...m.querySelectorAll('[data-project-id]')].map(b => ({ id: b.dataset.projectId, text: (b.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 100), current: b.classList.contains('active') })),
      episodes: m.querySelectorAll('[data-network-episode]').length,
      head: (m.querySelector('.rz-popover-head')?.innerText || '').replace(/\s+/g, ' ').trim(),
    };
  }, open);
}
async function onScreenText(p) {
  return short(await p.evaluate(() => document.body.innerText || ''), 100000);
}

/* ================================================================== A */
async function areaA() {
  section('A', 'Journey A — Home → Create (built-in demo writer) → 30s prompt → progress → revision → Render MP4 → reload');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  await goto('/home.html', 'home');
  const card = p.locator('#quickStart a[href="/create.html"]').first();
  const href = await card.getAttribute('href');
  const homeShell = await p.locator('#rz-shell').count();
  await card.click();
  const wentCreate = await p.waitForURL(/\/create\.html/, { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'create');
  expect('A', 'home_create_entry', wentCreate && homeShell === 1, `Home quick-start "Create with Director" (href ${href}) in shell → ${p.url().replace(base, '')}`);

  // 1) Explicit built-in demo writer through the real setup UI.
  const bannerVisible = await p.locator('#setupBanner').isVisible().catch(() => false);
  let how = '';
  if (bannerVisible && await p.locator('#bannerMockBtn').isVisible().catch(() => false)) {
    how = `clicked #bannerMockBtn "${short(await p.locator('#bannerMockBtn').innerText(), 70)}"`;
    await p.locator('#bannerMockBtn').click();
  } else {
    await p.locator('#openSetupBtn').click();
    await p.locator('#setupDialog[open]').waitFor({ state: 'visible', timeout: 6000 });
    how = `setup dialog #useMockBtn "${short(await p.locator('#useMockBtn').innerText(), 70)}"`;
    await p.locator('#useMockBtn').click();
    await waitFn(p, () => !document.getElementById('setupDialog')?.open, null, { timeout: 6000 });
  }
  const mockReady = await waitFn(p, () => /demo writer|mock/i.test(document.getElementById('modelSummary')?.textContent || ''), null, { timeout: 8000 });
  const modelSummary = short(await p.locator('#modelSummary').innerText(), 120);
  const badge = await p.evaluate(() => { const b = document.getElementById('mockBadge'); return b ? { hidden: b.hidden, text: b.textContent.trim() } : null; });
  expect('A', 'explicit_mock_writer', mockReady, `${how} → #modelSummary "${modelSummary}"; #mockBadge ${JSON.stringify(badge)}`);
  await shot('create-setup-mock-1366');

  // 2) Send a short original prompt and observe real progress.
  await p.evaluate(() => {
    window.__w3 = { progress: [], started: performance.now() };
    const grab = () => {
      const pill = document.getElementById('projectStatus')?.textContent || '';
      const latest = document.getElementById('latestMessage')?.textContent || '';
      const stages = [...document.querySelectorAll('#stageList .stageRow')].filter(r => r.dataset.status && r.dataset.status !== 'pending').map(r => `${r.dataset.stageId}:${r.dataset.status}`).join(',');
      const line = `${pill} | ${latest}`;
      if (window.__w3.progress.at(-1)?.line !== line) window.__w3.progress.push({ at: Math.round(performance.now() - window.__w3.started), pill, latest, stages });
    };
    grab(); window.__w3.timer = setInterval(grab, 40);
  });
  await p.locator('#composerInput').fill(PROMPT_A);
  const sendAt = Date.now();
  await p.locator('#sendBtn').click();
  const completed = await waitFn(p, () => /Completed|Failed|Cancelled/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 90000 });
  const prodMs = Date.now() - sendAt;
  const progress = await p.evaluate(() => { clearInterval(window.__w3.timer); return window.__w3.progress; });
  const distinctMsgs = [...new Set(progress.map(x => x.latest).filter(Boolean))];
  const distinctStages = [...new Set(progress.flatMap(x => x.stages.split(',').filter(Boolean)))];
  const statusPill = short(await p.locator('#projectStatus').innerText(), 60);
  await waitFn(p, () => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0, null, { timeout: 20000 });
  let pid = ''; try { pid = new URL(p.url()).searchParams.get('project') || ''; } catch { /* ignore */ }
  if (!pid) pid = await p.evaluate(() => document.getElementById('projectPick')?.value || '');
  await waitFn(p, () => document.querySelectorAll('#renderList .renderItem').length > 0 && !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]'), null, { timeout: 70000 });
  await delay(400);
  let proj = await getProject(pid);
  expect('A', 'ui_production_completed', completed && proj.status === 'completed' && proj.provider?.kind === 'mock', `prompt sent via #composerInput/#sendBtn → "${statusPill}" in ${prodMs} ms; project ${pid} "${proj.title}" status=${proj.status}, provider.kind=${proj.provider?.kind} model=${proj.provider?.model}, episodeId=${proj.episodeId}`);
  expect('A', 'live_progress_visible', distinctMsgs.length >= 3 && distinctStages.length >= 4, `${progress.length} DOM polls, ${distinctMsgs.length} distinct progress messages, ${distinctStages.length} stage states; sequence: ${distinctMsgs.map(m => short(m, 46)).join(' → ')}`);
  const dom = await p.evaluate(() => {
    const canvas = document.getElementById('previewCanvas'); let luma = null;
    try { const ctx = canvas.getContext('2d'); const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data; let min = 255, max = 0, sum = 0, n = 0; for (let i = 0; i < d.length; i += 4000) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; min = Math.min(min, v); max = Math.max(max, v); sum += v; n++; } luma = { min: Math.round(min), max: Math.round(max), mean: Math.round(sum / n) }; } catch (e) { luma = { error: String(e).slice(0, 80) }; }
    return {
      canvas: { w: canvas.width, h: canvas.height, luma },
      sceneCards: document.querySelectorAll('#storyboardStrip .sceneCard').length,
      sceneThumbs: [...document.querySelectorAll('#storyboardStrip img')].filter(i => i.complete && i.naturalWidth > 0).length,
      castCards: document.querySelectorAll('#castGrid > *').length, castText: (document.getElementById('castGrid')?.innerText || '').replace(/\s+/g, ' ').slice(0, 120),
      timelineScenes: document.querySelectorAll('#timelineTrack .tlScene').length,
      previewTitle: document.getElementById('previewTitle')?.textContent || '', previewSub: document.getElementById('previewSub')?.textContent || '',
      versions: document.querySelectorAll('#versionList li').length,
      renders: [...document.querySelectorAll('#renderList .renderItem')].map(i => ({ status: i.dataset.status, text: (i.innerText || '').replace(/\s+/g, ' ').slice(0, 120) })),
    };
  });
  const previewOk = dom.canvas.luma && dom.canvas.luma.max > dom.canvas.luma.min && dom.sceneCards >= 3 && dom.castCards >= 1 && dom.timelineScenes >= 3;
  expect('A', 'preview_storyboard_cast', previewOk, `canvas ${dom.canvas.w}x${dom.canvas.h} luma ${JSON.stringify(dom.canvas.luma)}; preview "${short(dom.previewTitle, 40)}" / "${short(dom.previewSub, 50)}"; ${dom.sceneCards} storyboard cards (${dom.sceneThumbs} thumbnails loaded); ${dom.castCards} cast [${dom.castText}]; ${dom.timelineScenes} timeline scenes; renders ${JSON.stringify(dom.renders)}`);
  await shot('create-populated-1366');

  // 3) Conversational revision via the Create chat.
  const revText = 'Make it funnier.';
  await p.locator('#composerInput').fill(revText);
  await p.locator('#sendBtn').click();
  const revDone = await waitFn(p, () => /Completed/i.test(document.getElementById('projectStatus')?.textContent || '') && document.querySelectorAll('#versionList li').length >= 2, null, { timeout: 90000 });
  await waitFn(p, () => document.querySelectorAll('#renderList .renderItem').length > 0 && !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]'), null, { timeout: 90000 });
  await delay(500);
  proj = await getProject(pid);
  const revUi = await p.evaluate(() => ({
    versions: document.querySelectorAll('#versionList li').length,
    versionText: (document.getElementById('versionList')?.innerText || '').replace(/\s+/g, ' ').slice(0, 260),
    messages: (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' ').slice(-700),
    renders: [...document.querySelectorAll('#renderList .renderItem')].map(i => ({ status: i.dataset.status, text: (i.innerText || '').replace(/\s+/g, ' ').slice(0, 100) })),
    exportSummary: document.getElementById('exportSummary')?.textContent || '',
  }));
  const revOk = revDone && (proj.versions || []).length >= 2 && proj.versionIndex >= 1 && revUi.versions >= 2 && /Make it funnier/i.test(revUi.messages);
  expect('A', 'conversational_revision', revOk, `"${revText}" via #composerInput → versions ${proj.versions?.length} (index ${proj.versionIndex}): ${(proj.versions || []).map(v => `${short(v.label, 40)} [${v.reason}]`).join(' > ')}; UI ${revUi.versions} version items; renders ${JSON.stringify(revUi.renders)}; reply tail "${short(revUi.messages, 220)}"`);

  // 4) Render MP4 (720p, 12 fps) through the real Export controls.
  await p.locator('#exportPreset').selectOption('720p');
  await p.locator('#exportFps').selectOption('12');
  const exportAt = Date.now();
  await p.locator('#renderFinalBtn').click();
  const exportDone = await waitFn(p, () => [...document.querySelectorAll('#renderList .renderItem')].some(i => /MP4 export/i.test(i.innerText || '') && i.dataset.status === 'done'), null, { timeout: 180000 });
  const exportMs = Date.now() - exportAt;
  await delay(600);
  proj = await getProject(pid);
  const exp = (proj.renders || []).filter(r => r.kind === 'export').at(-1);
  const expUi = await p.evaluate(() => ({
    summary: document.getElementById('exportSummary')?.textContent || '',
    items: [...document.querySelectorAll('#renderList .renderItem')].filter(i => /MP4 export/i.test(i.innerText || '')).map(i => (i.innerText || '').replace(/\s+/g, ' ').slice(0, 180)),
    downloads: [...document.querySelectorAll('#renderList .renderItem a[download]')].map(a => ({ name: a.getAttribute('download'), href: a.getAttribute('href') })),
  }));
  let mediaInfo = null;
  if (exp?.id) {
    const media = await http('GET', `${base}/api/creative/projects/${pid}/media/${exp.id}`);
    const buf = Buffer.isBuffer(media.data) ? media.data : Buffer.from('');
    const ftyp = buf.length > 12 ? buf.subarray(4, 8).toString('latin1') : '';
    mediaInfo = { status: media.status, type: media.type, bytes: buf.length, ftyp, sha256: buf.length ? (await import('node:crypto')).createHash('sha256').update(buf).digest('hex').slice(0, 16) : '' };
    if (buf.length) {
      const file = join(SCRATCH, 'journey-a-export.mp4');
      await writeFile(file, buf);
      try {
        const { stdout } = await execFileAsync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate', '-of', 'json', file], { timeout: 20000 });
        const probe = JSON.parse(stdout); const v = (probe.streams || []).find(x => x.codec_type === 'video') || {}; const a = (probe.streams || []).find(x => x.codec_type === 'audio') || {};
        mediaInfo.ffprobe = { duration: Number(probe.format?.duration) || null, video: `${v.codec_name || '?'} ${v.width || '?'}x${v.height || '?'} @${v.r_frame_rate || '?'}`, audio: a.codec_name ? `${a.codec_name} ${a.sample_rate}Hz/${a.channels}ch` : 'none' };
      } catch (e) { mediaInfo.ffprobe = { error: errText(e).slice(0, 160) }; }
    }
  }
  const expOk = exportDone && exp?.status === 'done' && exp?.options?.preset === '720p' && Number(exp?.options?.fps) === 12 && mediaInfo?.status === 200 && /video\/mp4/.test(mediaInfo.type) && mediaInfo.bytes > 20000 && mediaInfo.ftyp === 'ftyp';
  expect('A', 'render_mp4', expOk, `clicked #renderFinalBtn (preset 720p, fps 12) → done in ${exportMs} ms; render ${exp?.id} status=${exp?.status} options=${JSON.stringify(exp?.options)} manifest=${JSON.stringify({ duration: exp?.manifest?.duration, frames: exp?.manifest?.frames, size: exp?.manifest?.size })}; media HTTP ${mediaInfo?.status} ${mediaInfo?.type} ${mediaInfo?.bytes} bytes ftyp=${mediaInfo?.ftyp}; ffprobe ${JSON.stringify(mediaInfo?.ffprobe)}; UI "${short(expUi.items[0], 100)}" download="${expUi.downloads.at(-1)?.name}"`);
  await shot('create-export-done-1366');

  // 5) Reload persistence: project, chat, episode, render.
  await p.reload({ waitUntil: 'load' });
  await settle(p, 'create');
  await waitFn(p, () => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0 && /Completed/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 30000 });
  await delay(700);
  const after = await getProject(pid);
  const rl = await p.evaluate(() => ({
    url: location.pathname + location.search, pick: document.getElementById('projectPick')?.value || '', status: document.getElementById('projectStatus')?.textContent || '',
    scenes: document.querySelectorAll('#storyboardStrip .sceneCard').length, cast: document.querySelectorAll('#castGrid > *').length,
    versions: document.querySelectorAll('#versionList li').length, renders: [...document.querySelectorAll('#renderList .renderItem')].map(i => i.dataset.status),
    messages: (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' '), title: document.getElementById('previewTitle')?.textContent || '',
    modelSummary: document.getElementById('modelSummary')?.textContent || '', publishHref: document.getElementById('publishLink')?.getAttribute('href') || '', advancedHref: document.getElementById('advancedEditorLink')?.getAttribute('href') || '',
  }));
  const rlOk = rl.pick === pid && rl.scenes >= 3 && rl.cast >= 1 && rl.versions >= 2 && rl.renders.filter(s => s === 'done').length >= 2 && /Make it funnier/i.test(rl.messages) && /mock|demo writer/i.test(rl.modelSummary) && after.versions?.length === proj.versions?.length && after.episodeId === proj.episodeId;
  expect('A', 'reload_persistence', rlOk, `reload → projectPick ${rl.pick} (expected ${pid}), status "${short(rl.status, 40)}", ${rl.scenes} scene cards, ${rl.cast} cast, ${rl.versions} versions (API ${after.versions?.length}), renders [${rl.renders.join(',')}], chat mentions "Make it funnier"=${/Make it funnier/i.test(rl.messages)}, mock label "${short(rl.modelSummary, 60)}", title "${short(rl.title, 40)}"`);
  const issues = s.issueSummary();
  expect('A', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  const tvNow = await getTv();
  const epNet = tvNow.episodes.find(e => e.id === proj.episodeId);
  M.projectA = { id: pid, episodeId: proj.episodeId, title: proj.title, episodeTitle: epNet?.title || proj.episode?.title || proj.title, cast: proj.episode?.cast || epNet?.cast || [], lines: proj.episode?.lines?.length || epNet?.lines?.length || 0, versions: proj.versions?.length || 1, exportRenderId: exp?.id || '', exportBytes: mediaInfo?.bytes || 0, durationSeconds: exp?.manifest?.duration || null, networkRevisionAtCreate: tvNow.revision };
  results.artifacts.journeyA = { ...M.projectA, prodMs, exportMs, media: mediaInfo };
}

/* ================================================================== F */
async function railTraverse(project, label) {
  const s = mainSession, p = s.page;
  const rows = [];
  for (const t of RAIL) {
    await goto(`/create.html?project=${encodeURIComponent(project.id)}`, 'create');
    const hrefReady = await waitFn(p, ({ ep }) => { const a = document.querySelector('#createWorkspaceRail a[data-workspace="stage"]'); return !!a && a.getAttribute('href')?.includes('episodeId=' + ep); }, { ep: project.episodeId }, { timeout: 9000 });
    const railHref = await p.locator(`#createWorkspaceRail [data-workspace="${t.ws}"]`).getAttribute('href');
    const picked = await p.evaluate(() => document.getElementById('projectPick')?.value || '');
    if (!hrefReady || picked !== project.id) { rows.push({ ws: t.ws, ok: false, why: `create not ready (hrefReady=${hrefReady}, projectPick=${picked}, railHref=${railHref})` }); continue; }
    await p.locator(`#createWorkspaceRail [data-workspace="${t.ws}"]`).click();
    const navigated = await p.waitForURL(t.re, { timeout: 10000 }).then(() => true).catch(() => false);
    if (!navigated) { rows.push({ ws: t.ws, ok: false, why: `did not navigate (${p.url().replace(base, '')})` }); continue; }
    await settle(p, t.page);
    const url = new URL(p.url());
    const ctx = await ctxOf(p);
    const ui = await p.evaluate(({ sel, hash, page }) => {
      const pick = sel ? (document.querySelector(sel)?.value || '') : '';
      const src = page === 'publish' ? ((document.getElementById('sourceBody')?.innerText || '') + ' ' + (document.getElementById('workflow')?.innerText || '')).replace(/\s+/g, ' ').slice(0, 900) : '';
      const wf = document.getElementById('workflow') ? !document.getElementById('workflow').hidden : null;
      return { pick, src, wf, hash: location.hash, shellProject: document.getElementById('rz-project-name')?.textContent || '' };
    }, { sel: t.select, hash: t.hash || '', page: t.page });
    const epOk = (url.searchParams.get('episodeId') || '') === project.episodeId && ctx.episodeId === project.episodeId && ctx.creativeProjectId === project.id && (!t.select || ui.pick === project.episodeId) && (!t.hash || ui.hash === t.hash) && (t.page !== 'publish' || (ui.wf === true && (ui.src.includes(project.title) || ui.src.includes(project.episodeId))));
    const urlProject = url.searchParams.get('project') || '';
    rows.push({ ws: t.ws, ok: epOk, url: url.pathname + url.search + url.hash, urlProject, pick: ui.pick, ctxEp: ctx.episodeId, ctxProj: ctx.creativeProjectId, hash: ui.hash, wf: ui.wf, shellProject: short(ui.shellProject, 40), srcOk: t.page === 'publish' ? ui.src.includes(project.title) : null });
    // Return to Create through the shared primary nav; context must persist.
    await p.locator('#rz-primary-nav a[data-nav="create"]').click();
    const backCreate = await p.waitForURL(/\/create\.html/, { timeout: 10000 }).then(() => true).catch(() => false);
    await settle(p, 'create');
    // Wait for the async project fetch as well as the shell. The checks below
    // still require the exact URL, project selection and network identity.
    await waitFn(p, id => document.getElementById('projectPick')?.value === id, project.id, { timeout: 9000 }).catch(() => {});
    const back = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', url: location.pathname + location.search, title: document.getElementById('previewTitle')?.textContent || '', messages: (document.getElementById('messages')?.innerText || '').slice(0, 4000) }));
    const backCtx = await ctxOf(p);
    const backUrl = new URL(p.url());
    rows[rows.length - 1].back = { ok: backCreate && back.pick === project.id && (backUrl.searchParams.get('project') || '') === project.id && backCtx.creativeProjectId === project.id && backCtx.episodeId === project.episodeId, pick: back.pick, url: back.url, urlProject: backUrl.searchParams.get('project') || '', ctxProj: backCtx.creativeProjectId, ctxEp: backCtx.episodeId };
  }
  return rows;
}
async function areaF() {
  section('F', 'Journey F — two Director projects, project switcher, rail traversal, back/forward, reload');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA;
  // Second distinct Director project through the real API (mock provider).
  const projB = await produceViaApi(PROMPT_B);
  const tvB = await getTv();
  const epB = tvB.episodes.find(e => e.id === projB.episodeId);
  const epA = tvB.episodes.find(e => e.id === A.episodeId);
  M.projectB = { id: projB.id, episodeId: projB.episodeId, title: projB.title, episodeTitle: epB?.title || projB.title, cast: projB.episode?.cast || epB?.cast || [], lines: projB.episode?.lines?.length || 0, versions: projB.versions?.length || 1 };
  expect('F', 'second_project_api', projB.status === 'completed' && projB.provider?.kind === 'mock' && projB.id !== A.id && projB.episodeId && projB.episodeId !== A.episodeId && !!epB && projB.title !== A.title, `POST /api/creative/projects {mode:"quick", provider:{kind:"mock"}} → "${projB.title}" (${projB.id}) status=${projB.status} provider=${projB.provider?.kind}, episode ${projB.episodeId}; distinct from project A ("${A.title}" / ${A.id} / ${A.episodeId}); project A episode still present=${!!epA}`);

  // Project menu on Home lists creative projects and network episodes; switch B → A.
  await goto('/home.html', 'home');
  const menuHome = await openProjectMenu(p);
  const listsBoth = menuHome.labels.includes('Creative projects') && menuHome.labels.includes('Network episodes') && menuHome.projects.some(x => x.id === A.id) && menuHome.projects.some(x => x.id === projB.id) && menuHome.episodes > 0;
  expect('F', 'project_menu_lists', menuHome.open && listsBoth, `menu head "${menuHome.head}", labels [${menuHome.labels.join(', ')}], ${menuHome.projects.length} creative projects (A="${short(menuHome.projects.find(x => x.id === A.id)?.text, 60)}", B="${short(menuHome.projects.find(x => x.id === projB.id)?.text, 60)}"), ${menuHome.episodes} network episodes listed`);
  await p.locator(`#rz-project-menu [data-project-id="${projB.id}"]`).click();
  const toB = await p.waitForURL(new RegExp(`/create\\.html\\?.*project=${projB.id}`), { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'create');
  await waitFn(p, (ep) => document.getElementById('previewTitle')?.textContent && document.getElementById('projectPick')?.value === ep, projB.id, { timeout: 9000 }).catch(() => {});
  const uiB = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', title: document.getElementById('previewTitle')?.textContent || '', messages: (document.getElementById('messages')?.innerText || '').slice(0, 1200), url: location.pathname + location.search }));
  const bOk = toB && uiB.pick === projB.id && !/trapeze/i.test(uiB.messages) && (uiB.title.toLowerCase().includes('lighthouse') || /bakery|seagull|cat/i.test(uiB.title) || uiB.title.length > 0);
  expect('F', 'switch_to_project_b', bOk, `clicked project B in shell menu → ${short(uiB.url, 90)}; #projectPick=${uiB.pick}, previewTitle "${short(uiB.title, 50)}", chat does not contain project A text=${!/trapeze/i.test(uiB.messages)}; chat head "${short(uiB.messages, 120)}"`);
  // Switch back to A through the shell menu on Create.
  const menuCreate = await openProjectMenu(p);
  const curB = menuCreate.projects.find(x => x.id === projB.id);
  await p.locator(`#rz-project-menu [data-project-id="${A.id}"]`).click();
  const toA = await p.waitForURL(new RegExp(`/create\\.html\\?.*project=${A.id}`), { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'create');
  await waitFn(p, (ep) => document.getElementById('projectPick')?.value === ep && /trapeze/i.test(document.getElementById('previewTitle')?.textContent || ''), A.id, { timeout: 9000 }).catch(() => {});
  const uiA = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', title: document.getElementById('previewTitle')?.textContent || '', messages: (document.getElementById('messages')?.innerText || '').slice(0, 1500), url: location.pathname + location.search }));
  expect('F', 'switch_to_project_a', toA && uiA.pick === A.id && /trapeze/i.test(uiA.title) && /trapeze/i.test(uiA.messages) && !/lighthouse/i.test(uiA.title), `menu on Create marked B as Current=${curB?.current === true}; clicked project A → ${short(uiA.url, 90)}; #projectPick=${uiA.pick}, previewTitle "${short(uiA.title, 50)}", chat mentions trapeze=${/trapeze/i.test(uiA.messages)}`);

  // Rail traversal for both projects (each tool selected the right episode; Create nav restored context).
  for (const [label, proj] of [['a', { ...A }], ['b', M.projectB]]) {
    const rows = await railTraverse(proj, label);
    const epAll = rows.every(r => r.ok);
    const backAll = rows.every(r => r.back?.ok);
    const urlProjectDropped = rows.filter(r => r.urlProject !== proj.id).map(r => r.ws);
    expect('F', `rail_traverse_${label}`, epAll, `project ${proj.id} ("${short(proj.title, 30)}" / episode ${proj.episodeId}) rail tools: ` + rows.map(r => `${r.ws}${r.ok ? '✓' : '✗'}${r.ws === 'publish' ? `(workflow=${r.wf}, source mentions title=${r.srcOk})` : ''}`).join(' ') + `; URL project param missing on: [${urlProjectDropped.join(',') || 'none'}]`);
    if (urlProjectDropped.length) fail('F', `rail_url_project_${label}`, `${label.toUpperCase()}: rail target URL dropped the project param: ${urlProjectDropped.join(', ')} (entry URL had project=${proj.id}; e.g. ${rows.find(r => urlProjectDropped.includes(r.ws))?.url})`);
    else pass('F', `rail_url_project_${label}`, `${label.toUpperCase()}: every rail target URL retained project=${proj.id} and episodeId=${proj.episodeId}`);
    expect('F', `rail_return_create_${label}`, backAll, `after each rail tool, clicking shell "Create" restored project "${short(proj.title, 30)}" (${proj.id}) and episode ${proj.episodeId}: ` + rows.map(r => `${r.ws}${r.back?.ok ? '✓' : `✗(pick=${r.back?.pick}, urlProj=${r.back?.urlProject}, ctxProj=${r.back?.ctxProj}, ctxEp=${r.back?.ctxEp})`}`).join(' '));
    results.artifacts['rail_' + label] = rows;
  }

  // Browser back / forward / reload with URL + adapter context.
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 });
  await p.locator('#createWorkspaceRail [data-workspace="stage"]').click();
  await p.waitForURL(/\/stage\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'stage');
  const stageBefore = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search }));
  await p.goBack({ waitUntil: 'load' });
  await settle(p, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 }).catch(() => {});
  const backInfo = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', title: document.getElementById('previewTitle')?.textContent || '', url: location.pathname + location.search }));
  await p.goForward({ waitUntil: 'load' });
  await settle(p, 'stage');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const fwdInfo = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  await p.reload({ waitUntil: 'load' });
  await settle(p, 'stage');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const relInfo = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {}, shellProject: document.getElementById('rz-project-name')?.textContent || '' }));
  const bfOk = stageBefore.pick === A.episodeId && backInfo.pick === A.id && new URL(base + backInfo.url).searchParams.get('project') === A.id && /trapeze/i.test(backInfo.title) && fwdInfo.pick === A.episodeId && fwdInfo.ctx.creativeProjectId === A.id && fwdInfo.ctx.episodeId === A.episodeId && relInfo.pick === A.episodeId && relInfo.ctx.creativeProjectId === A.id && relInfo.ctx.episodeId === A.episodeId;
  expect('F', 'back_forward_reload', bfOk, `create A → Stage (${short(stageBefore.url, 70)}, #episode=${stageBefore.pick}) → Back → Create #projectPick=${backInfo.pick}, title "${short(backInfo.title, 40)}", url ${short(backInfo.url, 70)} → Forward → Stage #episode=${fwdInfo.pick}, ctx project=${fwdInfo.ctx.creativeProjectId}/episode=${fwdInfo.ctx.episodeId} → Reload → #episode=${relInfo.pick}, ctx project=${relInfo.ctx.creativeProjectId}/episode=${relInfo.ctx.episodeId}, shell "${short(relInfo.shellProject, 40)}"`);

  // No data lost: both projects and their episodes remain intact.
  const list = (await creative('/projects')).data?.projects || [];
  const aNow = await getProject(A.id), bNow = await getProject(projB.id);
  const intA = list.find(x => x.id === A.id), intB = list.find(x => x.id === projB.id);
  const intact = !!intA && !!intB && aNow.status === 'completed' && bNow.status === 'completed' && aNow.versions?.length >= A.versions && bNow.versions?.length >= 1 && aNow.episodeId === A.episodeId && bNow.episodeId === projB.episodeId;
  expect('F', 'no_data_lost', intact, `projects API lists ${list.length} projects; A "${aNow.title}" status=${aNow.status} versions=${aNow.versions?.length} episode=${aNow.episodeId}; B "${bNow.title}" status=${bNow.status} versions=${bNow.versions?.length} episode=${bNow.episodeId}`);
  const issues = s.issueSummary();
  expect('F', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
}

/* ================================================================== NAV */
async function areaNAV() {
  section('NAV', 'Shared shell, primary nav, active aria-current, Watch, switcher, deep links, context persistence');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA, B = M.projectB;
  // 1) Primary nav registry rendered by the shell.
  await goto('/home.html', 'home');
  const nav = await p.evaluate(() => ({
    shell: !!document.getElementById('rz-shell'), links: [...document.querySelectorAll('#rz-primary-nav a')].map(a => ({ nav: a.dataset.nav, label: (a.innerText || '').trim(), href: a.getAttribute('href') })),
    watch: { text: (document.getElementById('rz-watch-link')?.innerText || '').trim(), href: document.getElementById('rz-watch-link')?.getAttribute('href') },
    brand: (document.querySelector('#rz-shell .rz-brand')?.innerText || '').replace(/\s+/g, ' ').trim(), directorBtn: (document.getElementById('rz-director-btn')?.innerText || '').trim(), help: !!document.getElementById('rz-help-btn'),
  }));
  const wantNav = [['home', 'Home', '/home.html'], ['create', 'Create', '/create.html'], ['library', 'Library', '/library.html'], ['universe', 'Universe', '/universe.html'], ['network', 'Network', '/network.html'], ['settings', 'Settings', '/settings.html']];
  const navLabelsOk = wantNav.every(([id, label, path]) => nav.links.some(l => l.nav === id && l.label === label && l.href.split('?')[0] === path));
  expect('NAV', 'primary_nav_links', nav.shell && navLabelsOk && nav.links.length === 6 && nav.watch.text === 'Watch' && nav.watch.href.startsWith('/watch.html'), `shell=${nav.shell}, brand "${nav.brand}", primary=[${nav.links.map(l => `${l.label}→${l.href.split('?')[0]}`).join(', ')}], Watch "${nav.watch.text}"→${nav.watch.href}, Director button "${nav.directorBtn}", help=${nav.help}`);
  // 2) Each authoring page reachable by clicking its primary nav link; aria-current set on it and only it.
  const settleMap = { home: 'home', create: 'create', library: 'library', universe: 'universe', network: 'network', settings: 'settings' };
  const rows = [];
  for (const [id, label, path] of wantNav) {
    await goto('/home.html', 'home');
    await p.locator(`#rz-primary-nav a[data-nav="${id}"]`).click();
    const okUrl = await p.waitForURL(u => u.pathname === path, { timeout: 10000 }).then(() => true).catch(() => false);
    await settle(p, settleMap[id]);
    const st = await auditVisual(p, { expectShell: true });
    rows.push({ id, okUrl, path: new URL(p.url()).pathname, shell: st.shell, cur: st.navCurrent, allCurrent: await p.evaluate(() => document.querySelectorAll('[aria-current]').length), title: short(st.title, 40) });
  }
  const navOk = rows.every(r => r.okUrl && r.path === `/${r.id}.html` && r.shell && r.cur.length === 1 && r.cur[0] === r.id);
  expect('NAV', 'primary_nav_navigation', navOk, rows.map(r => `${r.id}${r.okUrl && r.shell && r.cur.join() === r.id ? '✓' : '✗'}→${r.path} aria-current=[${r.cur.join(',')}]`).join('; '));
  // 3) Watch link → viewer watch page without operator shell.
  await goto('/home.html', 'home');
  await p.locator('#rz-watch-link').click();
  const watchUrl = await p.waitForURL(/\/watch\.html/, { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'watch');
  const w = await p.evaluate(() => ({ shell: !!document.getElementById('rz-shell'), rizz: typeof window.RizzShell, drawer: !!document.getElementById('rz-director-drawer'), title: document.title, channels: document.querySelectorAll('#channels > *').length, navLinks: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /home\.html|create\.html|network\.html|control\.html|library\.html|universe\.html|settings\.html|publish\.html/.test(h || '')) }));
  expect('NAV', 'watch_no_shell', watchUrl && !w.shell && w.rizz === 'undefined' && !w.drawer && w.navLinks.length === 0, `Watch link → ${p.url().replace(base, '')}; #rz-shell=${w.shell}, window.RizzShell=${w.rizz}, drawer=${w.drawer}, admin-page links=${w.navLinks.length}, ${w.channels} channels, title "${w.title}"`);

  // 4) Project switcher on Home lists both creative projects + network episodes; switching opens the right content.
  await goto('/home.html', 'home');
  const menu = await openProjectMenu(p);
  const listOk = menu.open && menu.labels.includes('Creative projects') && menu.labels.includes('Network episodes') && menu.projects.some(x => x.id === A.id) && menu.projects.some(x => x.id === B.id) && menu.episodes > 0;
  expect('NAV', 'switcher_lists', listOk, `head "${menu.head}", labels [${menu.labels.join(', ')}], creative projects [${menu.projects.map(x => short(x.text, 46)).join(' | ')}], ${menu.episodes} network episode buttons`);
  // Switch to B from the switcher: URL + content must be B, never A.
  await p.locator(`#rz-project-menu [data-project-id="${B.id}"]`).click();
  const toB = await p.waitForURL(new RegExp(`/create\\.html\\?.*project=${B.id}`), { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, B.id, { timeout: 9000 }).catch(() => {});
  const swB = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', title: document.getElementById('previewTitle')?.textContent || '', messages: (document.getElementById('messages')?.innerText || '').slice(0, 1000), url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  expect('NAV', 'switcher_switch_a_to_b', toB && swB.pick === B.id && swB.ctx.creativeProjectId === B.id && swB.ctx.episodeId === B.episodeId && !/trapeze/i.test(swB.messages + swB.title), `Home switcher → project "${short(B.title, 30)}" → ${short(swB.url, 96)}; #projectPick=${swB.pick}, previewTitle "${short(swB.title, 44)}", ctx episode=${swB.ctx.episodeId}, A content absent=${!/trapeze/i.test(swB.messages + swB.title)}`);
  // Switch to a network episode from the switcher on Create → Producer with that episode selected.
  await openProjectMenu(p);
  await p.locator('#rz-project-menu [data-network-episode="pier-guest"]').click();
  const toEp = await p.waitForURL(/\/produce\.html\?.*episodeId=pier-guest/, { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'producer');
  await waitFn(p, () => document.getElementById('episode')?.value === 'pier-guest', null, { timeout: 9000 }).catch(() => {});
  const swEp = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', title: document.getElementById('title')?.value || '', shellProject: document.getElementById('rz-project-name')?.textContent || '', ctx: window.RizzShell?.getContext?.() || {}, url: location.pathname + location.search }));
  expect('NAV', 'switcher_network_episode', toEp && swEp.pick === 'pier-guest' && swEp.ctx.episodeId === 'pier-guest' && /After the last ferry/i.test(swEp.title), `switcher network episode "pier-guest" on Create → ${short(swEp.url, 90)}; #episode=${swEp.pick}, #title="${short(swEp.title, 34)}", shell project "${short(swEp.shellProject, 34)}", ctx project="${swEp.ctx.creativeProjectId}" episode=${swEp.ctx.episodeId}`);

  // 5) Browser back/forward and reload preserve context (A: Create → Library → back/forward/reload).
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 });
  await p.locator('#rz-primary-nav a[data-nav="library"]').click();
  await p.waitForURL(/\/library\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'library');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const libState = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {}, projectLabel: document.getElementById('rz-project-name')?.textContent || '' }));
  await p.goBack({ waitUntil: 'load' });
  await settle(p, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 }).catch(() => {});
  const backC = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  await p.goForward({ waitUntil: 'load' });
  await settle(p, 'library');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const fwdL = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  await p.reload({ waitUntil: 'load' });
  await settle(p, 'library');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const relL = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {}, projectLabel: document.getElementById('rz-project-name')?.textContent || '' }));
  const bfOk = libState.pick === A.episodeId && new URL(base + libState.url).searchParams.get('project') === A.id && libState.ctx.creativeProjectId === A.id && backC.pick === A.id && new URL(base + backC.url).searchParams.get('project') === A.id && fwdL.pick === A.episodeId && fwdL.ctx.creativeProjectId === A.id && relL.pick === A.episodeId && relL.ctx.creativeProjectId === A.id && relL.ctx.episodeId === A.episodeId;
  expect('NAV', 'back_forward_reload_context', bfOk, `Create A → nav Library (${short(libState.url, 80)}, #episode=${libState.pick}, shell "${short(libState.projectLabel, 30)}") → Back → Create pick=${backC.pick} url ${short(backC.url, 60)} → Forward → Library #episode=${fwdL.pick} ctx project=${fwdL.ctx.creativeProjectId} → Reload → #episode=${relL.pick}, ctx project=${relL.ctx.creativeProjectId}/episode=${relL.ctx.episodeId}, shell "${short(relL.projectLabel, 30)}"`);

  // 6) Explicit missing project on Create never shows an unrelated project.
  s.resetIssues();
  s.expectFail = [/\/api\/creative\/projects\/does-not-exist-w301/];
  await p.goto(base + '/create.html?project=does-not-exist-w301', { waitUntil: 'load' });
  await settle(p, 'create');
  await waitFn(p, () => /not found/i.test(document.getElementById('toast')?.innerText || ''), null, { timeout: 9000 }).catch(() => {});
  const missing = await p.evaluate(() => ({
    toast: document.getElementById('toast')?.innerText || '', pick: document.getElementById('projectPick')?.value || '', pickText: document.getElementById('projectPick')?.selectedOptions?.[0]?.textContent || '',
    title: document.getElementById('previewTitle')?.textContent || '', messages: (document.getElementById('messages')?.innerText || '').slice(0, 600), ctx: window.RizzShell?.getContext?.() || {}, status: document.getElementById('projectStatus')?.textContent || '',
    scenes: document.querySelectorAll('#storyboardStrip .sceneCard').length, shellProject: document.getElementById('rz-project-name')?.textContent || '', versions: document.querySelectorAll('#versionList li').length,
  }));
  const unrelatedShown = new RegExp(`${A.title}|${B.title}`, 'i').test(missing.title + ' ' + missing.messages.slice(0, 300)) || missing.scenes > 0 || missing.versions > 0;
  const missingOk = /not found/i.test(missing.toast) && !unrelatedShown && /No episode yet|No project/i.test(missing.title);
  expect('NAV', 'missing_project_not_substituted', missingOk, `?project=does-not-exist-w301 → toast "${short(missing.toast, 90)}"; workspace previewTitle "${short(missing.title, 40)}", status "${short(missing.status, 24)}", ${missing.scenes} scenes, ${missing.versions} versions, ctx.creativeProjectId="${missing.ctx.creativeProjectId}"; unrelated project A/B workspace content shown=${unrelatedShown}`);
  const pickerStale = missing.pick === A.id || missing.pick === B.id;
  expect('NAV', 'missing_project_picker_state', !pickerStale, `#projectPick="${missing.pick}" ("${short(missing.pickText, 44)}"), shell project button "${short(missing.shellProject, 44)}" while the workspace is a blank not-found project${pickerStale ? ' — the picker still displays an unrelated existing project' : ''}`);
  s.resetIssues();

  // 7) Deep link with project + episodeId + sceneId on Stage: requested episode selected, adapter context stays.
  const tv = await getTv(); const epA = tv.episodes.find(e => e.id === A.episodeId);
  const scenes = [...new Set((epA?.lines || []).map(l => l.sceneId).filter(Boolean))];
  const reqScene = scenes.find(s => s !== epA?.lines?.[0]?.sceneId) || scenes[0] || 'scene-2';
  await p.goto(`${base}/stage.html?project=${A.id}&episodeId=${A.episodeId}&sceneId=${encodeURIComponent(reqScene)}`, { waitUntil: 'load' });
  await settle(p, 'stage');
  await waitFn(p, (ep) => document.getElementById('episode')?.value === ep, A.episodeId, { timeout: 9000 }).catch(() => {});
  const deep = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', pickText: document.getElementById('episode')?.selectedOptions?.[0]?.textContent || '', uiScene: document.getElementById('scene')?.value || '', uiSceneName: document.getElementById('sceneName')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {}, shellProject: document.getElementById('rz-project-name')?.textContent || '' }));
  const deepOk = deep.pick === A.episodeId && deep.ctx.episodeId === A.episodeId && deep.ctx.creativeProjectId === A.id && deep.ctx.sceneId === reqScene && new URL(base + deep.url).searchParams.get('sceneId') === reqScene && new URL(base + deep.url).searchParams.get('episodeId') === A.episodeId;
  expect('NAV', 'deep_link_stage', deepOk, `stage.html?project=${A.id}&episodeId=${A.episodeId}&sceneId=${reqScene} → #episode=${deep.pick} ("${short(deep.pickText, 34)}", expected ${A.episodeId}), shell project="${short(deep.shellProject, 34)}", ctx project=${deep.ctx.creativeProjectId} episode=${deep.ctx.episodeId} scene=${deep.ctx.sceneId}, url ${short(deep.url, 96)}`);
  info('deep_link_scene_ui', `Stage page's own scene select shows "${deep.uiScene}"${deep.uiSceneName ? ` ("${deep.uiSceneName}")` : ''} for line 1 while the deep link requested sceneId=${reqScene}; shell context keeps ${deep.ctx.sceneId}. Stage does not jump its editor to the requested scene.`);

  // 8) Context persists across rail clicks: Stage → Motion/Coverage/Sound/Graphics/Timeline → Create/Publish.
  const railRows = [];
  for (const t of RAIL) {
    await goto(`/create.html?project=${A.id}`, 'create');
    await waitFn(p, ({ ep }) => document.querySelector('#createWorkspaceRail a[data-workspace="stage"]')?.getAttribute('href')?.includes('episodeId=' + ep), { ep: A.episodeId }, { timeout: 9000 });
    await p.locator(`#createWorkspaceRail [data-workspace="${t.ws}"]`).click();
    await p.waitForURL(t.re, { timeout: 10000 }).catch(() => {});
    await settle(p, t.page);
    const u = new URL(p.url());
    const ctx = await ctxOf(p);
    const sel = t.select ? await p.locator(t.select).inputValue().catch(() => '') : (t.page === 'publish' ? await waitFn(p, (ep) => (document.getElementById('workflow')?.innerText || '').includes(ep), A.episodeId, { timeout: 9000 }) : false);
    const hashOk = !t.hash || u.hash === t.hash;
    const row = { ws: t.ws, page: t.page, urlProject: u.searchParams.get('project') || '', urlEpisode: u.searchParams.get('episodeId') || '', hash: u.hash, ctxProject: ctx.creativeProjectId, ctxEpisode: ctx.episodeId, ctxStation: ctx.stationId, selectValue: t.select ? sel : null, publishHasEpisode: t.page === 'publish' ? Boolean(sel) : null };
    railRows.push(row);
    // Return to Create through the shared primary nav.
    await p.locator('#rz-primary-nav a[data-nav="create"]').click();
    await p.waitForURL(/\/create\.html/, { timeout: 10000 }).catch(() => {});
    await settle(p, 'create');
    await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 }).catch(() => {});
    row.back = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  }
  const selOk = railRows.every(r => r.ctxProject === A.id && r.ctxEpisode === A.episodeId && r.urlEpisode === A.episodeId && (!RAIL.find(t => t.ws === r.ws)?.hash || r.hash === RAIL.find(t => t.ws === r.ws).hash) && (r.selectValue === A.episodeId || r.publishHasEpisode === true));
  const backOk = railRows.every(r => r.back.pick === A.id && new URL(base + r.back.url).searchParams.get('project') === A.id && r.back.ctx.creativeProjectId === A.id && r.back.ctx.episodeId === A.episodeId);
  expect('NAV', 'rail_context_persistence', selOk, railRows.map(r => `${r.ws}${r.ctxProject === A.id && r.ctxEpisode === A.episodeId && r.selectValue !== '' ? '✓' : '✗'}[ep=${r.urlEpisode}, proj=${r.urlProject || 'MISSING'}, ctx=${r.ctxProject}/${r.ctxEpisode}${r.selectValue !== null ? `, ui=${r.selectValue}` : ''}${r.hash ? `, hash=${r.hash}` : ''}]`).join(' → '));
  expect('NAV', 'rail_return_to_create', backOk, railRows.map(r => `after ${r.ws}: Create pick=${r.back.pick}${r.back.pick === A.id ? '✓' : '✗'} url=${short(r.back.url, 54)}`).join(' → '));
  const droppedProject = railRows.filter(r => r.urlProject !== A.id).map(r => r.ws);
  if (droppedProject.length) fail('NAV', 'rail_url_keeps_project', `rail target URL is missing project=${A.id} after: ${droppedProject.join(', ')} (tool page rewrote the URL; shell store still carried it so returning to Create restored the project)`);
  else pass('NAV', 'rail_url_keeps_project', `all rail targets kept project=${A.id} in the URL`);
  const issues = s.issueSummary();
  expect('NAV', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.nav = { railRows };
}

/* ================================================================== B */
async function waitProjectIdle(id, predicate, { timeout = 150000 } = {}) {
  const t0 = Date.now();
  let last = null;
  for (;;) {
    last = await getProject(id);
    const active = ['queued', 'running'].includes(last.job?.status) || ['running', 'queued'].includes(last.status);
    if (!active && predicate(last)) return { project: last, timedOut: false };
    if (Date.now() - t0 > timeout) return { project: last, timedOut: true };
    await delay(350);
  }
}
const covFp = ep => JSON.stringify({ lines: (ep.lines || []).map(l => ({ shot: l.shot ?? null, camera: l.camera ?? null, focus: l.focus ?? null, zoom: l.zoom ?? null, clips: l.clips ?? null })), coverage: ep.coverage ?? null });
const isActiveProject = p => ['queued', 'running'].includes(p.job?.status) || ['running', 'queued'].includes(p.status);

async function openDirectorDrawer(p) {
  if (!(await p.evaluate(() => { const d = document.getElementById('rz-director-drawer'); return d && !d.hidden && d.classList.contains('open'); }))) {
    await p.locator('#rz-director-btn').click();
  }
  const open = await waitFn(p, () => { const d = document.getElementById('rz-director-drawer'); return d && !d.hidden && d.classList.contains('open'); }, null, { timeout: 6000 });
  return open;
}
async function drawerState(p) {
  return p.evaluate(() => ({
    open: (() => { const d = document.getElementById('rz-director-drawer'); return !!d && !d.hidden && d.classList.contains('open'); })(),
    title: document.getElementById('rz-director-title')?.textContent || '', context: document.getElementById('rz-director-context')?.textContent || '',
    messages: (document.getElementById('rz-director-messages')?.innerText || '').replace(/\s+/g, ' ').slice(0, 4000), inputDisabled: document.getElementById('rz-director-input')?.disabled, sendDisabled: document.getElementById('rz-director-send')?.disabled,
    hint: document.getElementById('rz-director-hint')?.textContent || '', focused: document.activeElement?.id || '',
  }));
}
async function drawerWaitReady(p, timeout = 15000) {
  return waitFn(p, () => { const i = document.getElementById('rz-director-input'); const m = document.getElementById('rz-director-messages'); return !!i && !i.disabled && !!m && !/Connecting to the Director/.test(m.innerText || '') && (m.innerText || '').trim().length > 10; }, null, { timeout });
}

async function areaB() {
  section('B', 'Journey B — manual edits (Producer/Motion/Coverage) + Director drawer revision, survival, undo, shared history');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA, EP = A.episodeId;

  // 1) Open Producer through Create's advanced-editor link.
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, ep => (document.getElementById('advancedEditorLink')?.getAttribute('href') || '').includes('episodeId=' + ep), EP, { timeout: 9000 });
  const advHref = await p.locator('#advancedEditorLink').getAttribute('href');
  await p.locator('#advancedEditorLink').click();
  const wentProd = await p.waitForURL(/\/produce\.html/, { timeout: 10000 }).then(() => true).catch(() => false);
  await settle(p, 'producer');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  const prod0 = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', title: document.getElementById('title')?.value || '', lines: document.querySelectorAll('#lines article').length, url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  expect('B', 'producer_open', wentProd && prod0.pick === EP && prod0.ctx.episodeId === EP && prod0.ctx.creativeProjectId === A.id && prod0.lines >= 3, `#advancedEditorLink (${short(advHref, 78)}) → ${short(prod0.url, 80)}; #episode=${prod0.pick}, #title "${short(prod0.title, 34)}", ${prod0.lines} screenplay lines, ctx project=${prod0.ctx.creativeProjectId} episode=${prod0.ctx.episodeId}`);

  // 2) Manual edit in Producer: last dialogue line text + speaker, save, confirm network revision.
  const tvB0 = await getTv(); const epB0 = tvB0.episodes.find(e => e.id === EP);
  const lastIdx = prod0.lines - 1;
  const MARKER = 'ACCEPTANCE MANUAL LINE: The baker flips the pancake and catches it on a rolling pin.';
  const lastArt = p.locator('#lines article').nth(lastIdx);
  const speakerSel = lastArt.locator('select').first();
  const speakerBefore = await speakerSel.inputValue();
  const speakerOptions = await speakerSel.evaluate(el => [...el.options].map(o => ({ v: o.value, t: o.textContent })));
  const otherSpeaker = (speakerOptions.find(o => o.v !== speakerBefore && o.v !== '-1') || { v: speakerBefore }).v;
  await lastArt.locator('textarea').fill(MARKER);
  if (otherSpeaker !== speakerBefore) await speakerSel.selectOption(otherSpeaker);
  const dirty = await p.evaluate(() => ({ status: document.getElementById('status')?.textContent || '', saveDisabled: document.getElementById('save')?.disabled }));
  await p.locator('#save').click();
  const savedOk = await waitFn(p, () => /^Saved\b/.test((document.getElementById('status')?.textContent || '').trim()) && document.getElementById('save')?.disabled === true, null, { timeout: 15000 });
  const tvB1 = await getTv(); const epB1 = tvB1.episodes.find(e => e.id === EP);
  const netLast = epB1?.lines?.[lastIdx] || {};
  const manualOk = savedOk && dirty.status === 'Unsaved changes' && netLast.text === MARKER && String(netLast.speaker) === String(otherSpeaker) && tvB1.revision === tvB0.revision + 1;
  expect('B', 'producer_manual_edit_saved', manualOk, `edited #lines article ${lastIdx + 1}: dialogue → "${short(MARKER, 60)}", speaker ${speakerBefore} → ${otherSpeaker} (${short((speakerOptions.find(o => o.v === otherSpeaker) || {}).t, 20)}); pre-save status "${dirty.status}" (save disabled=${dirty.saveDisabled}); after Save status "${short(await p.locator('#status').innerText(), 20)}"; API episode lines[${lastIdx}].text matches=${netLast.text === MARKER}, speaker=${netLast.speaker}; network revision ${tvB0.revision} → ${tvB1.revision}`);
  M.B = { lastIdx, marker: MARKER, speakerBefore, speaker: otherSpeaker, revAfterProducer: tvB1.revision };

  // 3) Select an actor (playhead shot button) so shell context.selectedActors is set.
  await p.locator('#shots button').first().click();
  await waitFn(p, () => (window.RizzShell?.getContext?.().selectedActors || []).length > 0, null, { timeout: 4000 }).catch(() => {});
  const selCtx = await ctxOf(p);
  const actorName = selCtx.selectedActors[0] || '';
  expect('B', 'producer_selected_actor_context', selCtx.selectedActors.length === 1 && !!actorName, `clicked #shots button 1 → shell context.selectedActors=${JSON.stringify(selCtx.selectedActors)} (episode=${selCtx.episodeId})`);

  // 4) Motion editor through the rail: generate a starter motion, apply to line 1, save.
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, ep => document.querySelector('#createWorkspaceRail a[data-workspace="animate"]')?.getAttribute('href')?.includes('episodeId=' + ep), EP, { timeout: 9000 });
  await p.locator('#createWorkspaceRail [data-workspace="animate"]').click();
  await p.waitForURL(/\/motion\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'motion');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  const motionPick = await p.locator('#episode').inputValue();
  const motionName = `Acceptance Shrug ${Math.random().toString(36).slice(2, 6)}`;
  await p.locator('#create').click();
  await p.locator('#generator[open]').waitFor({ state: 'visible', timeout: 6000 });
  await p.locator('#gesture').selectOption('Shrug');
  await p.locator('#newName').fill(motionName);
  await p.locator('#length').fill('2');
  await p.locator('#generate button.primary').click();
  const genClosed = await waitFn(p, () => !document.getElementById('generator')?.open && document.getElementById('save')?.disabled === false, null, { timeout: 6000 });
  const seatVal = await p.locator('#seat').inputValue().catch(() => '0');
  const applyEnabled = await p.locator('#apply').isEnabled().catch(() => false);
  if (applyEnabled) await p.locator('#apply').click();
  const applied = await waitFn(p, () => /Applied/i.test(document.getElementById('status')?.textContent || ''), null, { timeout: 5000 });
  await p.locator('#save').click();
  const motionSaved = await waitFn(p, () => /^Saved\b/.test((document.getElementById('status')?.textContent || '').trim()) && !document.getElementById('status')?.classList.contains('error'), null, { timeout: 20000 });
  const tvM = await getTv(); const epM = tvM.episodes.find(e => e.id === EP);
  const clip = (epM?.motions || []).find(m => m.name === motionName);
  const line0Clips = epM?.lines?.[0]?.clips || [];
  const clipApplied = !!clip && (line0Clips[Number(seatVal)] === clip.id || line0Clips.includes(clip.id));
  expect('B', 'motion_editor_generate_apply_save', motionPick === EP && genClosed && applied && motionSaved && !!clip && clipApplied, `rail Animate → #episode=${motionPick}; #create → Shrug "${motionName}" (duration 2s) generated (dialog closed=${genClosed}); Apply to line 1/seat ${seatVal} (enabled=${applyEnabled}, status Applied=${applied}) → Save (${motionSaved}); episode.motions now has ${clip?.id} name "${clip?.name}"; lines[0].clips=${JSON.stringify(line0Clips)}`);
  M.B.motionName = motionName; M.B.motionId = clip?.id || '';

  // 5) Coverage through the rail: change strategy and save the plan.
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, ep => document.querySelector('#createWorkspaceRail a[data-workspace="camera"]')?.getAttribute('href')?.includes('episodeId=' + ep), EP, { timeout: 9000 });
  await p.locator('#createWorkspaceRail [data-workspace="camera"]').click();
  await p.waitForURL(/\/coverage\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'coverage');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  const cov0 = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', strategy: document.getElementById('strategy')?.value || '', strategies: [...(document.getElementById('strategy')?.options || [])].map(o => o.value), cards: document.querySelectorAll('#board article').length, hint: document.getElementById('hint')?.textContent || '', status: document.getElementById('status')?.textContent || '' }));
  const targetStrategy = cov0.strategies.find(x => x !== cov0.strategy) || cov0.strategy;
  const epBeforeCov = (await getTv()).episodes.find(e => e.id === EP);
  const fpBeforeCov = covFp(epBeforeCov);
  await p.locator('#strategy').selectOption(targetStrategy);
  const compiled = await waitFn(p, () => /^Preview only/.test(document.getElementById('status')?.textContent || '') && document.getElementById('save')?.disabled === false, null, { timeout: 6000 });
  await p.locator('#save').click();
  const covSaved = await waitFn(p, () => /^Saved · revision/i.test(document.getElementById('status')?.textContent || ''), null, { timeout: 20000 });
  const tvC = await getTv(); const epAfterCov = tvC.episodes.find(e => e.id === EP);
  const fpAfterCov = covFp(epAfterCov);
  const covChanged = fpAfterCov !== fpBeforeCov;
  const covStatus = short(await p.locator('#status').innerText(), 50);
  expect('B', 'coverage_editor_save', cov0.pick === EP && cov0.cards >= 3 && compiled && covSaved && covChanged, `rail Camera → #episode=${cov0.pick}, ${cov0.cards} storyboard cards, strategy "${cov0.strategy}" → "${targetStrategy}" (options ${cov0.strategies.join('/')}); preview compiled=${compiled} ("${short(cov0.hint, 60)}"); Save status "${covStatus}"; network revision ${tvB1.revision} → ${tvC.revision}; episode camera/shot/coverage fields changed=${covChanged}`);
  M.B.fpAfterCov = fpAfterCov;
  if (!covChanged) info('coverage_fields', `Before save: ${short(fpBeforeCov, 200)} | after: ${short(fpAfterCov, 200)}`);

  // 6) Director drawer on Producer with selected actor: same conversation, real revision POST, manual edits survive.
  await goto(`/produce.html?project=${A.id}&episodeId=${EP}`, 'producer');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  await p.locator('#shots button').first().click();
  await waitFn(p, () => (window.RizzShell?.getContext?.().selectedActors || []).length > 0, null, { timeout: 4000 }).catch(() => {});
  const selActor2 = (await ctxOf(p)).selectedActors[0] || '';
  const projBefore = await getProject(A.id);
  const epBeforeRev = (await getTv()).episodes.find(e => e.id === EP);
  const openingBefore = epBeforeRev.lines[0].text;
  const versionsBefore = projBefore.versions.length;
  await openDirectorDrawer(p);
  const ready = await drawerWaitReady(p, 15000);
  await delay(300);
  const d0 = await drawerState(p);
  const lastAssistantBefore = [...projBefore.messages].reverse().find(m => m.role === 'assistant')?.text || '';
  const historyShared = d0.messages.includes('Make it funnier.') && (!lastAssistantBefore || d0.messages.includes(lastAssistantBefore.slice(0, 40))) && d0.title === projBefore.title;
  const ctxBannerOk = /Selected actors:/i.test(d0.context) && d0.context.includes(selActor2) && /Episode:/i.test(d0.context);
  expect('B', 'director_drawer_open_shared_history', ready && d0.open && historyShared && ctxBannerOk, `drawer on Producer: title "${short(d0.title, 34)}", banner "${short(d0.context, 130)}"; history shows Create conversation ("Make it funnier."=${d0.messages.includes('Make it funnier.')}, latest reply=${lastAssistantBefore ? d0.messages.includes(lastAssistantBefore.slice(0, 40)) : 'n/a'}); input disabled=${d0.inputDisabled}, send disabled=${d0.sendDisabled}`);
  // Send the revision from the drawer.
  const drawerAsk = 'Make the opening line funnier';
  const respP = p.waitForResponse(r => r.url().includes(`/api/creative/projects/${A.id}/messages`) && r.request().method() === 'POST', { timeout: 20000 }).catch(() => null);
  await p.locator('#rz-director-input').fill(drawerAsk);
  await p.locator('#rz-director-send').click();
  const resp = await respP;
  const respStatus = resp ? resp.status() : 0;
  let postBody = null; try { postBody = resp ? resp.request().postDataJSON() : null; } catch { /* ignore */ }
  const selPayload = JSON.stringify(postBody?.selection || {});
  expect('B', 'drawer_revision_post', respStatus === 202 && postBody?.text === drawerAsk && selPayload.includes(selActor2), `POST /api/creative/projects/${A.id}/messages from drawer → HTTP ${respStatus}; body text="${postBody?.text}", selection=${selPayload}`);
  const gotRev = await waitProjectIdle(A.id, pr => pr.messages.length > projBefore.messages.length && pr.status !== 'running' && pr.status !== 'queued', { timeout: 120000 });
  await waitFn(p, () => !document.getElementById('rz-director-send')?.disabled, null, { timeout: 25000 }).catch(() => {});
  await delay(300);
  const d1 = await drawerState(p);
  const projAfterRev = gotRev.project;
  const lastReply = [...projAfterRev.messages].reverse().find(m => m.role === 'assistant')?.text || '';
  const epAfterRev = (await getTv()).episodes.find(e => e.id === EP);
  const drawerRevOk = !gotRev.timedOut && projAfterRev.status === 'completed' && (projAfterRev.versions || []).length > versionsBefore && epAfterRev.lines[0].text !== openingBefore && d1.messages.includes(lastReply.slice(0, 30));
  if (drawerRevOk) pass('B', 'drawer_revision_completed', `"${drawerAsk}" via drawer with selected actor "${selActor2}" → project status=${projAfterRev.status}, versions ${projBefore.versions.length} → ${projAfterRev.versions.length} (idx ${projAfterRev.versionIndex}, latest "${short(projAfterRev.versions.at(-1)?.label, 44)}" [${projAfterRev.versions.at(-1)?.reason}]); opening line "${short(openingBefore, 48)}" → "${short(epAfterRev.lines[0].text, 60)}"; drawer reply "${short(lastReply, 130)}"`);
  else fail('B', 'drawer_revision_completed', `"${drawerAsk}" via drawer with selected actor "${selActor2}" → project status=${projAfterRev.status}, lastError=${JSON.stringify(projAfterRev.lastError)}; versions ${projBefore.versions.length} → ${projAfterRev.versions.length} (idx ${projAfterRev.versionIndex}, latest "${short(projAfterRev.versions.at(-1)?.label, 40)}" [${projAfterRev.versions.at(-1)?.reason}]); opening line "${short(openingBefore, 44)}" → "${short(epAfterRev.lines[0].text, 44)}" (changed=${epAfterRev.lines[0].text !== openingBefore}); drawer reply "${short(lastReply, 200)}"`);
  const keepOf = ep => ({
    lastLineText: ep.lines[lastIdx]?.text === MARKER, speaker: String(ep.lines[lastIdx]?.speaker) === String(otherSpeaker),
    motion: (ep.motions || []).some(m => m.name === motionName), coverage: covFp(ep) === fpAfterCov,
  });
  const keepFmt = (k, ep) => `manual line text=${k.lastLineText} ("${short(ep.lines[lastIdx]?.text, 54)}"), edited speaker=${k.speaker} (${ep.lines[lastIdx]?.speaker}), motion "${motionName}"=${k.motion} (episode motions: ${(ep.motions || []).slice(0, 4).map(m => m.name).join(', ')}${(ep.motions || []).length > 4 ? '…' : ''}), coverage plan=${k.coverage}`;
  const keepDrawer = keepOf(epAfterRev);
  if (drawerRevOk) {
    if (Object.values(keepDrawer).every(Boolean)) pass('B', 'manual_edits_survive_ai_revision', `after drawer revision: ${keepFmt(keepDrawer, epAfterRev)}`);
    else partial('B', 'manual_edits_survive_ai_revision', `drawer revision succeeded but did not preserve unrelated manual edits: ${keepFmt(keepDrawer, epAfterRev)}; version list: ${(projAfterRev.versions || []).map((v, i) => `${i}:${v.label.slice(0, 34)}[${v.reason}]`).join(' | ')}`);
  } else partial('B', 'manual_edits_survive_ai_revision', `drawer revision did not complete; manual edits on the network after it: ${keepFmt(keepDrawer, epAfterRev)}`);

  // Second revision through Create's chat (fresh page ⇒ no context selection attached).
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 }).catch(() => {});
  await delay(500);
  const preChat = await getProject(A.id);
  const versionsPreChat = preChat.versions.length;
  const preChatCtx = await ctxOf(p);
  const openingPreChat = epAfterRev.lines[0].text;
  const chatAsk = 'Make the opening line funnier';
  await p.locator('#composerInput').fill(chatAsk);
  await p.locator('#sendBtn').click();
  const gotChat = await waitProjectIdle(A.id, pr => pr.versions.length > versionsPreChat && !isActiveProject(pr) && [...pr.messages].slice(-3).some(m => m.role === 'assistant'), { timeout: 150000 });
  await waitFn(p, () => /Completed/i.test(document.getElementById('projectStatus')?.textContent || '') && !/Running|Planning|Sending|Thinking|Working/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 30000 }).catch(() => {});
  await delay(500);
  const projChat = gotChat.project;
  const chatReply = [...projChat.messages].reverse().find(m => m.role === 'assistant')?.text || '';
  const epChat = (await getTv()).episodes.find(e => e.id === EP);
  const chatRevOk = !gotChat.timedOut && projChat.status === 'completed' && projChat.versions.length > versionsPreChat && epChat.lines[0].text !== openingPreChat;
  if (chatRevOk) pass('B', 'create_chat_revision', `Create #composerInput "${chatAsk}" with no selection chips (selectedActors=${JSON.stringify(preChatCtx.selectedActors)}) → status=${projChat.status}, versions ${versionsPreChat} → ${projChat.versions.length} (idx ${projChat.versionIndex}), latest "${short(projChat.versions.at(-1)?.label, 44)}" [${projChat.versions.at(-1)?.reason}]; opening line "${short(openingPreChat, 44)}" → "${short(epChat.lines[0].text, 56)}"; reply "${short(chatReply, 140)}"`);
  else partial('B', 'create_chat_revision', `Create chat "${chatAsk}" (no selection) → status=${projChat.status}, versions ${versionsPreChat} → ${projChat.versions.length}, opening "${short(openingPreChat, 40)}" → "${short(epChat.lines[0].text, 40)}", lastError=${JSON.stringify(projChat.lastError)}; reply "${short(chatReply, 160)}"`);
  const keepChat = keepOf(epChat);
  const afterRevOpening = epChat.lines[0].text;
  M.B.afterRev = { versions: projChat.versions.length, versionIndex: projChat.versionIndex, openingFunnier: afterRevOpening, openingDrawer: epAfterRev.lines[0].text, openingBefore, reply: lastShort(chatReply, 160) };

  // Undo twice from Create: first reverts the Create revision to the drawer-revision version, second reaches the "Manual edits" version.
  await waitFn(p, () => document.querySelectorAll('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]').length === 0, null, { timeout: 70000 }).catch(() => {});
  await waitFn(p, () => document.getElementById('undoBtn')?.disabled === false, null, { timeout: 15000 }).catch(() => {});
  const idxBeforeUndo = projChat.versionIndex;
  await p.locator('#undoBtn').click();
  const undone1 = await waitFn(p, () => document.getElementById('redoBtn')?.disabled === false, null, { timeout: 15000 }).catch(() => false);
  const afterUndo1 = await waitProjectIdle(A.id, pr => pr.versionIndex < idxBeforeUndo, { timeout: 20000 });
  await delay(500);
  const epUndo1 = (await getTv()).episodes.find(e => e.id === EP);
  const undo1Ok = undone1 && afterUndo1.project.versionIndex === idxBeforeUndo - 1 && epUndo1.lines[0].text === epAfterRev.lines[0].text;
  expect('B', 'undo_restores_previous_episode', undo1Ok, `Create #undoBtn → versionIndex ${idxBeforeUndo} → ${afterUndo1.project.versionIndex} (expected ${idxBeforeUndo - 1}); opening line "${short(epChat.lines[0].text, 48)}" → "${short(epUndo1.lines[0].text, 48)}" (previous version's line "${short(epAfterRev.lines[0].text, 48)}", restored=${epUndo1.lines[0].text === epAfterRev.lines[0].text}); toast "${short(await p.locator('#toast').innerText().catch(() => ''), 76)}"`);
  // Second undo reaches the "Manual edits" version and must bring the manual work back.
  await waitFn(p, () => document.getElementById('undoBtn')?.disabled === false, null, { timeout: 15000 }).catch(() => {});
  await p.locator('#undoBtn').click();
  const afterUndo2 = await waitProjectIdle(A.id, pr => pr.versionIndex < afterUndo1.project.versionIndex, { timeout: 20000 });
  await delay(500);
  const epUndo2 = (await getTv()).episodes.find(e => e.id === EP);
  const keepUndo2 = keepOf(epUndo2);
  const prevLabel = afterUndo2.project.versions?.[afterUndo2.project.versionIndex]?.label || '';
  if (Object.values(keepUndo2).every(Boolean)) pass('B', 'undo_recovers_manual_edits', `second Undo → versionIndex ${afterUndo2.project.versionIndex} ("${short(prevLabel, 40)}" [${afterUndo2.project.versions?.[afterUndo2.project.versionIndex]?.reason}]); manual edits back: ${keepFmt(keepUndo2, epUndo2)}`);
  else partial('B', 'undo_recovers_manual_edits', `second Undo → versionIndex ${afterUndo2.project.versionIndex} ("${short(prevLabel, 40)}"); manual edits in that version: ${keepFmt(keepUndo2, epUndo2)}`);
  // Redo both revisions so the project continues from the latest version.
  let redoOk = true;
  for (let i = 0; i < 2; i++) {
    await waitFn(p, () => document.getElementById('redoBtn')?.disabled === false, null, { timeout: 15000 }).catch(() => {});
    await p.locator('#redoBtn').click();
    const r = await waitProjectIdle(A.id, pr => pr.versionIndex > afterUndo2.project.versionIndex + i, { timeout: 20000 });
    if (r.project.versionIndex !== afterUndo2.project.versionIndex + i + 1) redoOk = false;
    await delay(350);
  }
  const afterRedo = await waitProjectIdle(A.id, pr => pr.versionIndex === idxBeforeUndo, { timeout: 15000 });
  const epRedo = (await getTv()).episodes.find(e => e.id === EP);
  expect('B', 'redo_reapplies_revisions', redoOk && afterRedo.project.versionIndex === idxBeforeUndo && epRedo.lines[0].text === afterRevOpening, `two #redoBtn clicks → versionIndex ${afterRedo.project.versionIndex} (expected ${idxBeforeUndo}); opening line "${short(epRedo.lines[0].text, 50)}" matches latest revised line=${epRedo.lines[0].text === afterRevOpening}`);

  // 8) Drawer outside Create asks a non-destructive question; history is shared with Create after reload.
  await goto(`/produce.html?project=${A.id}&episodeId=${EP}`, 'producer');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  await openDirectorDrawer(p);
  const ready2 = await drawerWaitReady(p, 15000);
  const d2 = await drawerState(p);
  const histOk = ready2 && d2.messages.includes(drawerAsk) && d2.messages.includes('Make it funnier.');
  const q = 'In one sentence, what happens in the opening scene?';
  const msgsBeforeQ = (await getProject(A.id)).messages.length; const verBeforeQ = (await getProject(A.id)).versions.length;
  const respQ = p.waitForResponse(r => r.url().includes(`/api/creative/projects/${A.id}/messages`) && r.request().method() === 'POST', { timeout: 20000 }).catch(() => null);
  await p.locator('#rz-director-input').fill(q);
  await p.locator('#rz-director-send').click();
  const rq = await respQ; const qStatus = rq ? rq.status() : 0;
  const gotQ = await waitProjectIdle(A.id, pr => pr.messages.length > msgsBeforeQ + 1 && [...pr.messages].slice(msgsBeforeQ).some(m => m.role === 'assistant'), { timeout: 90000 });
  await waitFn(p, () => !document.getElementById('rz-director-send')?.disabled, null, { timeout: 20000 }).catch(() => {});
  const qReply = [...gotQ.project.messages].reverse().find(m => m.role === 'assistant')?.text || '';
  const qVersionsSame = gotQ.project.versions.length === verBeforeQ;
  expect('B', 'drawer_outside_create_question', histOk && qStatus === 202 && !gotQ.timedOut && qReply.length > 0, `Producer drawer history includes drawer revision="${d2.messages.includes(drawerAsk)}" and Create revision="${d2.messages.includes('Make it funnier.')}"; POST "${q}" → HTTP ${qStatus}; reply "${short(qReply, 140)}"; versions ${verBeforeQ} → ${gotQ.project.versions.length} (non-destructive question kept versions unchanged=${qVersionsSame})`);
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, () => (document.getElementById('messages')?.innerText || '').includes('opening scene'), null, { timeout: 9000 }).catch(() => {});
  const uiHasQ = await p.evaluate(() => ({ messages: (document.getElementById('messages')?.innerText || '').replace(/\s+/g, ' '), versions: document.querySelectorAll('#versionList li').length }));
  expect('B', 'drawer_history_shared_with_create', uiHasQ.messages.includes(q) && uiHasQ.messages.includes(drawerAsk), `reloaded Create for "${A.title}" → chat transcript contains the drawer question=${uiHasQ.messages.includes(q)} and drawer revision request=${uiHasQ.messages.includes(drawerAsk)}; versions in UI=${uiHasQ.versions}; transcript tail "${short(uiHasQ.messages.slice(-260), 260)}"`);
  const issues = s.issueSummary();
  expect('B', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.journeyB = { marker: MARKER, lastIdx, speaker: otherSpeaker, motionName, motionId: M.B.motionId, openingBefore, openingDrawer: epAfterRev.lines[0].text, openingLatest: afterRevOpening, keepAfterDrawer: keepDrawer, keepAfterCreate: keepChat, keepAfterUndo2: keepUndo2, drawerVerdict: { status: projAfterRev.status, lastError: projAfterRev.lastError || null, versions: projAfterRev.versions.length, reply: lastReply.slice(0, 600) }, questionReply: qReply };
}
function lastShort(text, n = 160) { return short(text, n); }

/* ================================================================== C */
async function areaC() {
  section('C', 'Journey C — Library: search/browse motions, inspect, apply to episode A, apply in project B, Asset Forge request');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA, B = M.projectB, EP = A.episodeId, EPB = B.episodeId;

  // 1) Open Library from Create A via the shared nav with episode context.
  await goto(`/create.html?project=${A.id}`, 'create');
  await p.locator('#rz-primary-nav a[data-nav="library"]').click();
  await p.waitForURL(/\/library\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'library');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  const lib0 = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', pickText: document.getElementById('episode')?.selectedOptions?.[0]?.textContent || '', shell: document.getElementById('rz-project-name')?.textContent || '', url: location.pathname + location.search, notice: document.getElementById('notice')?.textContent || '', cards: document.querySelectorAll('#cards article[data-item-id]').length, ctx: window.RizzShell?.getContext?.() || {} }));
  expect('C', 'library_episode_context', lib0.pick === EP && lib0.ctx.episodeId === EP && lib0.ctx.creativeProjectId === A.id && lib0.cards > 0, `Create A → nav Library → #episode=${lib0.pick} ("${short(lib0.pickText, 34)}"), shell "${short(lib0.shell, 34)}", ${lib0.cards} cards, notice "${short(lib0.notice, 70)}", ctx project=${lib0.ctx.creativeProjectId} episode=${lib0.ctx.episodeId}, url ${short(lib0.url, 86)}`);

  // 2) Search motions for "wave", inspect the first motion card.
  await p.locator('#search').fill('wave');
  const waveCards = await waitFn(p, () => { const cards = [...document.querySelectorAll('#cards article[data-item-id]')]; return cards.length > 0 && cards.some(c => /motion/i.test(c.innerText || '')); }, null, { timeout: 6000 }).catch(() => false);
  const wave = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('#cards article[data-item-id]')];
    const el = cards.find(c => /motion/i.test(c.innerText || '') && /wave/i.test(c.innerText || '')) || cards.find(c => /motion/i.test(c.innerText || ''));
    return { id: el?.dataset.itemId || '', version: el?.dataset.version || '', text: (el?.innerText || '').replace(/\s+/g, ' ').slice(0, 150), notice: document.getElementById('notice')?.textContent || '', count: cards.length };
  });
  expect('C', 'library_search_motion', waveCards && !!wave.id, `search "wave" → ${wave.count} matching cards, notice "${short(wave.notice, 70)}"; candidate ${wave.id}@${wave.version} "${short(wave.text, 80)}"`);
  await p.locator(`#cards article[data-item-id="${wave.id}"] button.card`).first().click();
  const sheetOpen = await waitFn(p, () => document.getElementById('sheet')?.open === true, null, { timeout: 5000 });
  await delay(250);
  const insp = await p.evaluate(() => ({ heading: document.getElementById('heading')?.textContent || '', text: (document.getElementById('panel')?.innerText || '').replace(/\s+/g, ' ').slice(0, 700), buttons: [...document.querySelectorAll('#panel button')].map(b => (b.innerText || '').trim()).filter(Boolean), applyBtn: [...document.querySelectorAll('#panel button')].some(b => /^Apply to episode$/i.test((b.innerText || '').trim())) }));
  expect('C', 'library_inspect_item', sheetOpen && /wave/i.test(insp.heading + wave.id) && insp.applyBtn && /Dependencies:|Source:/i.test(insp.text), `inspector dialog "${insp.heading}": buttons [${insp.buttons.join(', ')}]; text "${short(insp.text, 220)}"`);
  await shot('library-motion-inspector-1366');

  // 3) Apply the published motion to line 1 / an actor of episode A.
  const tvPreApplyA = await getTv(); const epAPre = tvPreApplyA.episodes.find(e => e.id === EP);
  await p.locator('#panel button', { hasText: /^Apply to episode$/i }).click();
  const applyView = await waitFn(p, () => /^Apply /i.test(document.getElementById('heading')?.textContent || ''), null, { timeout: 5000 });
  await delay(200);
  const applyFields = await p.evaluate(() => ({ heading: document.getElementById('heading')?.textContent || '', selects: [...document.querySelectorAll('#panel select')].map(sel => ({ label: (sel.closest('label')?.innerText || '').trim().split('\n')[0].slice(0, 20), value: sel.value, options: [...sel.options].slice(0, 6).map(o => `${o.value}=${o.textContent.slice(0, 26)}`) })), text: (document.getElementById('panel')?.innerText || '').replace(/\s+/g, ' ').slice(0, 360) }));
  // Explicitly choose an actor (first non-empty option) and line 1.
  const actorSelect = p.locator('#panel select').last();
  const actorOpts = await actorSelect.evaluate(sel => [...sel.options].map(o => o.value));
  const chosenActor = actorOpts.find(v => v && v !== '') || '';
  if (chosenActor) await actorSelect.selectOption(chosenActor).catch(() => {});
  const targetLine = await p.locator('#panel select').first().inputValue().catch(() => '0');
  await p.locator('#panel button', { hasText: /^Apply & save/i }).click();
  const applyClosed = await waitFn(p, () => document.getElementById('sheet')?.open !== true && /Saved/i.test(document.getElementById('notice')?.textContent || ''), null, { timeout: 20000 });
  const tvPostApplyA = await getTv(); const epAPost = tvPostApplyA.episodes.find(e => e.id === EP);
  const appliedClips = epAPost?.lines?.map(l => l.clips || null).filter(Boolean) || [];
  const aHasClip = JSON.stringify(appliedClips).includes(wave.id) && (epAPost.motions || []).some(m => m.id === wave.id);
  const noticeA = await p.locator('#notice').innerText().catch(() => '');
  expect('C', 'library_apply_to_episode_a', applyView && applyClosed && aHasClip && tvPostApplyA.revision > tvPreApplyA.revision, `"${insp.heading}" → Apply to episode (dialog "${short(applyFields.heading, 50)}", fields ${JSON.stringify(applyFields.selects.map(x => `${x.label}:${x.value}`))}); picked actor "${chosenActor}", line index ${targetLine}; Apply & save → sheet closed + notice "${short(noticeA, 100)}"; API: lines clips=${JSON.stringify(appliedClips)}, motions [${(epAPost.motions || []).map(m => m.name).slice(0, 8).join(', ')}] contains ${wave.id}@${wave.version}=${aHasClip}; revision ${tvPreApplyA.revision} → ${tvPostApplyA.revision}`);
  M.C = { motionId: wave.id, motionVersion: wave.version, epASnapshotAfterApply: JSON.stringify(epAPost) };

  // 4) Switch to project B's episode in Library via the shell project switcher (network episodes list) and apply a "shrug" motion there.
  const menuLib = await openProjectMenu(p);
  await p.locator(`#rz-project-menu [data-network-episode="${EPB}"]`).click();
  await p.waitForURL(/\/library\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'library');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EPB, { timeout: 9000 }).catch(() => {});
  const libB = await p.evaluate(() => ({ pick: document.getElementById('episode')?.value || '', shell: document.getElementById('rz-project-name')?.textContent || '', url: location.pathname + location.search, ctx: window.RizzShell?.getContext?.() || {} }));
  expect('C', 'library_switcher_to_project_b', libB.pick === EPB && libB.ctx.episodeId === EPB && libB.ctx.creativeProjectId === B.id, `Library project switcher → network episode ${EPB} (B "${short(B.title, 26)}") → #episode=${libB.pick}, shell "${short(libB.shell, 34)}", ctx project=${libB.ctx.creativeProjectId} episode=${libB.ctx.episodeId}, url ${short(libB.url, 70)} (menu had ${menuLib.episodes} episodes)`);
  await p.locator('#search').fill('shrug');
  const shrugCards = await waitFn(p, () => { const cards = [...document.querySelectorAll('#cards article[data-item-id]')]; return cards.length > 0 && cards.some(c => /motion/i.test(c.innerText || '')); }, null, { timeout: 6000 }).catch(() => false);
  const shrug = await p.evaluate(() => {
    const cards = [...document.querySelectorAll('#cards article[data-item-id]')];
    const el = cards.find(c => /motion/i.test(c.innerText || '')) || cards[0];
    return { id: el?.dataset.itemId || '', version: el?.dataset.version || '', text: (el?.innerText || '').replace(/\s+/g, ' ').slice(0, 140), count: cards.length, notice: document.getElementById('notice')?.textContent || '' };
  });
  await p.locator(`#cards article[data-item-id="${shrug.id}"] button.card`).first().click();
  await waitFn(p, () => document.getElementById('sheet')?.open === true, null, { timeout: 5000 });
  await delay(200);
  const inspB = await p.evaluate(() => ({ heading: document.getElementById('heading')?.textContent || '', applyBtn: [...document.querySelectorAll('#panel button')].some(b => /^Apply to episode$/i.test((b.innerText || '').trim())) }));
  let applyB = false; let noticeB = '';
  if (inspB.applyBtn) {
    const tvPreApplyB = await getTv();
    await p.locator('#panel button', { hasText: /^Apply to episode$/i }).click();
    await waitFn(p, () => /^Apply /i.test(document.getElementById('heading')?.textContent || ''), null, { timeout: 5000 });
    await delay(150);
    const selB = await p.evaluate(() => [...document.querySelectorAll('#panel select')].map(sel => ({ label: (sel.closest('label')?.innerText || '').trim().split('\n')[0].slice(0, 16), value: sel.value, opts: [...sel.options].map(o => o.value) })));
    const actorB = p.locator('#panel select').last();
    const valB = (selB.at(-1)?.opts || []).find(v => v && v !== '') || '';
    if (valB) await actorB.selectOption(valB).catch(() => {});
    await p.locator('#panel button', { hasText: /^Apply & save/i }).click();
    const closedB = await waitFn(p, () => document.getElementById('sheet')?.open !== true && /Saved/i.test(document.getElementById('notice')?.textContent || ''), null, { timeout: 20000 });
    noticeB = await p.locator('#notice').innerText().catch(() => '');
    await delay(250);
    const tvPostApplyB = await getTv(); const epBPost = tvPostApplyB.episodes.find(e => e.id === EPB);
    const clipsB = (epBPost?.lines || []).map(l => l.clips || null).filter(Boolean);
    applyB = closedB && JSON.stringify(clipsB).includes(shrug.id) && (epBPost.motions || []).some(m => m.id === shrug.id) && tvPostApplyB.revision > tvPreApplyB.revision;
    M.C.bMotionId = shrug.id;
    info('library_apply_b_detail', `dialog fields ${JSON.stringify(selB.map(x => `${x.label}:${x.value}`))}; notice "${short(noticeB, 110)}"; episode B clips=${JSON.stringify(clipsB)}, motions=[${(epBPost.motions || []).map(m => m.name).join(', ')}]`);
  }
  expect('C', 'library_apply_in_project_b', shrugCards && !!shrug.id && inspB.applyBtn && applyB, `search "shrug" in episode B → ${shrug.count} cards, picked ${shrug.id}@${shrug.version} "${short(shrug.text, 70)}"; inspector "${short(inspB.heading, 44)}" has Apply=${inspB.applyBtn}; Apply & save in B=${applyB}; notice "${short(noticeB, 100)}"`);
  // Original episode A must be unchanged by the work in project B.
  const tvAfterB = await getTv(); const epANow = tvAfterB.episodes.find(e => e.id === EP);
  expect('C', 'episode_a_unchanged_by_b', JSON.stringify(epANow) === M.C.epASnapshotAfterApply, `episode A ${EP} identical to snapshot after its own apply=${JSON.stringify(epANow) === M.C.epASnapshotAfterApply} (network revision ${tvPostApplyA.revision} → ${tvAfterB.revision}; episode B ${EPB} changed=${JSON.stringify(tvAfterB.episodes.find(e => e.id === EPB)?.lines?.map(l => l.clips)) !== '[]'})`);

  // 5) Asset Forge request submitted through the real Library > Requests UI.
  const libBefore = await libraryApi(); const reqCountBefore = (libBefore.data?.requests || []).length;
  await p.locator('#requests').click();
  await waitFn(p, () => document.getElementById('sheet')?.open === true && /Asset requests/i.test(document.getElementById('heading')?.textContent || ''), null, { timeout: 5000 });
  await delay(150);
  const submitForgeRequest = async (type, brief) => {
    s.expectFail = [/\/api\/tv\/forge$/];
    const reqSelect = p.locator('#panel select').first();
    await reqSelect.selectOption(type).catch(() => {});
    await p.locator('#panel textarea').fill(brief);
    const checkedNow = await p.locator('#panel input[type="checkbox"]').isChecked().catch(() => false);
    if (!checkedNow) await p.locator('#panel input[type="checkbox"]').check().catch(() => {});
    const respP = p.waitForResponse(r => r.url().includes('/api/tv/forge') && r.request().method() === 'POST', { timeout: 12000 }).catch(() => null);
    await p.locator('#panel button', { hasText: /^Submit request$/i }).click();
    let req = null; const t0 = Date.now();
    while (Date.now() - t0 < 20000) {
      const lib = await libraryApi();
      req = (lib.data?.requests || []).find(r => r.description === brief);
      if (req && !['open', 'generating', ''].includes(req.status || '')) break;
      if (req && Date.now() - t0 > 4000 && req.status === 'open') break;
      await delay(400);
    }
    const resp = await respP;
    let forgeErr = null;
    if (resp && resp.status() >= 400) { let data = null; try { data = await resp.json(); } catch { /* ignore */ } forgeErr = { status: resp.status(), error: data?.error || '', body: data }; }
    await delay(300);
    const notice = await p.locator('#notice').innerText().catch(() => '');
    return { req, forgeErr, notice, checkedNow };
  };
  const badBrief = 'A brass acceptance trophy with a tiny star on top';
  const r1 = await submitForgeRequest('prop', badBrief);
  const req1 = r1.req; const libAfter1 = await libraryApi(); const sheetText1 = await p.locator('#panel').innerText().catch(() => '');
  const r1Created = !!req1 && req1.id !== '' && req1.type === 'prop' && libAfter1.data.requests.length === reqCountBefore + 1;
  if (r1Created && r1.forgeErr) partial('C', 'asset_forge_request', `Library → #requests → Asset requests: type prop, brief "${badBrief}" (generate & validate checked=${r1.checkedNow}) → Submit request; record ${req1.id} created (requests ${reqCountBefore} → ${libAfter1.data.requests.length}, final status ${req1.status}); but POST /api/tv/forge returned HTTP ${r1.forgeErr.status} "${short(r1.forgeErr.error, 130)}" → the request stays open and the UI notice says "${short(r1.notice, 140)}"; sheet lists the request=${sheetText1.includes(badBrief)}`);
  else if (r1Created) pass('C', 'asset_forge_request', `Library → #requests: type prop, brief "${badBrief}" → record ${req1.id} created (requests ${reqCountBefore} → ${libAfter1.data.requests.length}, status ${req1.status}, resource=${req1.resource ? `${req1.resource.id}@${req1.resource.version}` : 'none'}); notice "${short(r1.notice, 140)}"`);
  else fail('C', 'asset_forge_request', `request record ${req1 ? `${req1.id} status=${req1.status}` : 'not found'} (requests ${reqCountBefore} → ${libAfter1.data?.requests?.length}); forge error=${JSON.stringify(r1.forgeErr)}; notice "${short(r1.notice, 140)}"`);
  // Second request with a brief the Forge generator recognizes end-to-end (and approve through the UI if it needs review).
  const goodBrief = 'A chocolate wedding cake with a tiny star for the midnight bakery counter';
  const r2 = await submitForgeRequest('prop', goodBrief);
  let req2 = r2.req; let approved2 = false;
  if (req2 && req2.status === 'review') {
    approved2 = await p.evaluate((brief) => {
      const ps = [...document.querySelectorAll('#panel p')].filter(x => (x.textContent || '').trim() === brief);
      const row = ps.map(x => x.nextElementSibling).find(el => el && new RegExp('Approve', 'i').test(el.innerText || ''));
      const btn = row && [...row.querySelectorAll('button')].find(b => /Approve & publish/i.test(b.innerText || ''));
      if (btn) { btn.click(); return true; } return false;
    }, goodBrief).catch(() => false);
    if (approved2) {
      const tA = Date.now();
      while (Date.now() - tA < 20000) {
        const lib = await libraryApi(); req2 = (lib.data?.requests || []).find(r => r.id === req2.id);
        if (req2 && req2.resource && !['review', 'generating', 'open'].includes(req2.status || '')) break;
        await delay(500);
      }
    }
  }
  const sheetText2 = await p.locator('#panel').innerText().catch(() => '');
  const r2Ok = !!req2 && !r2.forgeErr && !['open', 'generating', 'review', 'failed', 'cancelled'].includes(req2.status || '') && !!req2.resource;
  if (r2Ok) pass('C', 'asset_forge_generate', `second request type prop brief "${goodBrief}" (recognizable prop kind) → POST /api/tv/forge ok, request ${req2.id} status=${req2.status} attempts=${req2.attempts ?? '-'} policy=${req2.reviewPolicy ?? '-'} pin=${req2.resource ? `${req2.resource.id}@${req2.resource.version}` : 'none'}${req2.candidate ? ` candidate=${req2.candidate.id}` : ''}${approved2 ? ' (approved via sheet "Approve & publish")' : ''}; sheet lists brief=${sheetText2.includes(goodBrief)}; notice "${short(await p.locator('#notice').innerText().catch(() => ''), 120)}"`);
  else partial('C', 'asset_forge_generate', `second request brief "${goodBrief}" → record ${req2 ? `${req2.id} status=${req2.status}` : 'not found'}, forge error=${JSON.stringify(r2.forgeErr)}, candidate=${req2?.candidate?.id || 'none'}, resource=${req2?.resource ? `${req2.resource.id}@${req2.resource.version}` : 'none'}; notice "${short(await p.locator('#notice').innerText().catch(() => ''), 150)}"`);
  await p.locator('#close').click().catch(() => {});
  await p.evaluate(() => document.getElementById('sheet')?.close()).catch(() => {});
  M.C.forge = { badBriefRequest: req1 ? { id: req1.id, status: req1.status, httpError: r1.forgeErr || null } : null, goodBriefRequest: req2 ? { id: req2.id, status: req2.status, pin: req2.resource ? `${req2.resource.id}@${req2.resource.version}` : null } : null };
  const ci = s.issueSummary();
  // The first, deliberately vague prop brief is rejected by /api/tv/forge with HTTP 400 (documented in asset_forge_request); its browser console line is expected.
  const expectedForgeConsole = s.expectFail.some(re => String(re).includes('forge'));
  const unexpectedConsole = ci.console.filter(t => !(expectedForgeConsole && /Failed to load resource.*\b400\b/.test(t)));
  const unexpectedHttp = ci.failed.filter(t => !/^400 \/api\/tv\/forge$/.test(t));
  expect('C', 'no_console_or_network_errors', unexpectedConsole.length === 0 && unexpectedHttp.length === 0 && ci.pageerror.length === 0 && ci.external.length === 0, `unexpected console=${unexpectedConsole.length ? JSON.stringify(unexpectedConsole).slice(0, 240) : 0}${ci.console.length ? ` (${ci.console.length} expected console line from the rejected Asset Forge brief)` : ''}, pageerror=${ci.pageerror.length}, unexpected http>=400=${unexpectedHttp.length ? JSON.stringify(unexpectedHttp) : 0} (expected: ${JSON.stringify(ci.expectedFail)}), external=${ci.external.length}`);
  results.artifacts.journeyC = { motionA: wave.id, motionB: shrug.id, forge: M.C.forge };
}

/* ================================================================== D */
async function areaD() {
  section('D', 'Journey D — Publish: six steps, station, one-time override, readback, guide link, drift, metadata + rotation, conflict');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA, EP = A.episodeId;

  // 1) Open Publish from Create's workspace rail and verify all six steps.
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, ep => document.querySelector('#createWorkspaceRail a[data-workspace="publish"]')?.getAttribute('href')?.includes('episodeId=' + ep), EP, { timeout: 9000 });
  const railPublish = await p.locator('#createWorkspaceRail a[data-workspace="publish"]').getAttribute('href');
  await p.locator('#createWorkspaceRail a[data-workspace="publish"]').click();
  await p.waitForURL(/\/publish\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'publish');
  await waitFn(p, () => document.getElementById('workflow')?.hidden === false, null, { timeout: 12000 }).catch(() => {});
  const steps = await p.evaluate(() => ({
    url: location.pathname + location.search,
    stepper: [...document.querySelectorAll('#stepper .pub-step-link, #stepper a')].map(a => (a.innerText || '').replace(/\s+/g, ' ').trim()),
    sections: ['source', 'station', 'metadata', 'readiness', 'schedule', 'confirm'].map(k => { const el = document.getElementById('step-' + k); const r = el?.getBoundingClientRect(); return { k, present: !!el, visible: !!el && r.width > 0 && r.height > 0, heading: (el?.querySelector('h2')?.textContent || '').trim() }; }),
    pills: ['source', 'station', 'metadata', 'readiness', 'schedule', 'confirm'].map(k => `${k}:${document.getElementById('pill-' + k)?.textContent || ''}`),
    ctx: window.RizzShell?.getContext?.() || {},
  }));
  const six = steps.sections.every(x => x.present && x.visible) && steps.stepper.length === 6;
  expect('D', 'six_steps_visible', six, `rail Publish (${short(railPublish, 84)}) → ${short(steps.url, 96)}; stepper [${steps.stepper.join(' | ')}]; sections ${steps.sections.map(x => `${x.k}:${short(x.heading, 26)}${x.visible ? '✓' : '✗HIDDEN'}`).join(', ')}; pills [${steps.pills.join(', ')}]`);

  // 2) Destination station + one-time override (tomorrow, station-local wall time).
  await p.locator('#stationSelect').selectOption('ch2');
  await waitFn(p, () => /Signal News/.test((document.getElementById('stationFacts')?.innerText || '') + (document.getElementById('confirmSummary')?.innerText || '')), null, { timeout: 7000 }).catch(() => {});
  await p.locator('input[name="pubAction"][value="override"]').check();
  await waitFn(p, () => document.getElementById('panel-override')?.hidden === false, null, { timeout: 5000 });
  const dateStr = await p.evaluate(() => { const d = new Date(Date.now() + 24 * 3600 * 1000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  const timeStr = '04:17';
  await p.locator('#ovDate').fill(dateStr);
  await p.locator('#ovTime').fill(timeStr);
  await p.locator('#ovMinutes').fill('2');
  await waitFn(p, () => /Start epoch:\s*\d+\s*ms/.test(document.getElementById('ovComputed')?.innerText || ''), null, { timeout: 6000 }).catch(() => {});
  const readOv = () => p.evaluate(() => ({
    computed: (document.getElementById('ovComputed')?.innerText || '').replace(/\s+/g, ' '), conflicts: (document.getElementById('ovConflicts')?.innerText || '').replace(/\s+/g, ' '),
    pill: document.getElementById('pill-confirm')?.textContent || '', confirm: (document.getElementById('confirmSummary')?.innerText || '').replace(/\s+/g, ' ').slice(0, 600),
    ackShown: document.getElementById('ovAckWrap')?.hidden === false, publishDisabled: document.getElementById('publishBtn')?.disabled, blockers: (document.getElementById('confirmBlockers')?.innerText || '').replace(/\s+/g, ' ').slice(0, 300),
  }));
  let ov = await readOv(); let ackTicked = false;
  if (ov.ackShown) { await p.locator('#ovAck').check(); ackTicked = true; await delay(350); ov = await readOv(); }
  const epoch = Number((/Start epoch:\s*(\d+)\s*ms/.exec(ov.computed) || [])[1] || 0);
  const ready = await waitFn(p, () => document.getElementById('publishBtn')?.disabled === false, null, { timeout: 8000 }).catch(() => false);

  // 3) Publish and verify authoritative /api/tv state + readback UI.
  let result = null;
  if (ready) {
    await shot('publish-ready-override-1366');
    await p.locator('#publishBtn').click();
    const done = await waitFn(p, () => { const r = document.getElementById('resultBox'); return !!r && !r.hidden && r.dataset.ok === 'true'; }, null, { timeout: 25000 }).catch(() => false);
    result = await p.evaluate(() => {
      const r = document.getElementById('resultBox');
      return { done: !!r && !r.hidden, ok: r?.dataset.ok || '', heading: document.getElementById('resultHeading')?.textContent || '', text: (r?.innerText || '').replace(/\s+/g, ' ').slice(0, 2200), checks: [...(r?.querySelectorAll('.pub-verify li') || [])].map(li => ({ ok: li.dataset.ok, text: (li.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 120) })), links: [...(r?.querySelectorAll('.pub-result-actions a') || [])].map(a => ({ text: (a.innerText || '').trim(), href: a.getAttribute('href') || '' })) };
    });
    result.doneFlag = done;
  }
  const tvAfterPub = await getTv(); const st2 = tvAfterPub.stations.find(x => x.id === 'ch2');
  const ovRow = (st2?.programming?.overrides || []).find(r => r.episodeId === EP && r.start === epoch);
  const pubOk = ready && result?.ok === 'true' && /Published to RizzTV/.test(result.heading) && !!ovRow && Number(ovRow.minutes) === 2 && ovRow.start > Date.now() && result.checks.length >= 3 && result.checks.every(c => c.ok === 'true') && /One-time override/i.test(result.text) && /Signal News/.test(result.text);
  expect('D', 'publish_one_time_override', pubOk, `station ch2 "Signal News", action override, date ${dateStr} time ${timeStr} (2 min) → computed "${short(ov.computed, 130)}" (epoch ${epoch}), conflicts "${short(ov.conflicts, 90)}", ack shown=${ov.ackShown} ticked=${ackTicked}, pill "${ov.pill}", publish enabled=${ready}${result ? `; result heading "${result.heading}" ok=${result.ok}, checks ${result.checks.filter(c => c.ok === 'true').length}/${result.checks.length} ✓` : '; NO RESULT'}; /api/tv ch2 programming.overrides has row ${JSON.stringify(ovRow || null)} (revision ${tvAfterPub.revision}); readback text "${short(result?.text, 300)}"`);
  if (result) {
    info('publish_readback_text', `heading "${result.heading}"; checks: ${result.checks.map(c => `${c.ok === 'true' ? '✓' : '✗'} ${c.text}`).join(' | ')}`);
  }
  // Guide link + watch link from the result panel.
  const guideLink = (result?.links || []).find(l => /program guide/i.test(l.text)) || { text: '', href: '' };
  const watchLink = (result?.links || []).find(l => /View channel in Watch/i.test(l.text)) || { text: '', href: '' };
  const guideUrl = new URL(guideLink.href, base);
  const guideHttp = guideLink.href ? await http('GET', guideUrl.href) : { status: 0, data: Buffer.from('') };
  let guidePage = null;
  if (guideLink.href) {
    const gp = s.attach(await s.ctx.newPage()); gp.setDefaultTimeout(25000);
    try {
      await gp.goto(guideUrl.href, { waitUntil: 'load' });
      if (guideUrl.pathname === '/watch.html') {
        await settle(gp, 'watch');
        await waitFn(gp, () => document.getElementById('station')?.textContent?.includes('Signal News'), null, { timeout: 9000 }).catch(() => {});
        await waitFn(gp, () => !!document.querySelector('#gridGuide details[open]') || !document.getElementById('gridGuide')?.hidden, null, { timeout: 6000 }).catch(() => {});
        await delay(400);
        guidePage = await gp.evaluate(() => ({ kind: 'watch', url: location.pathname + location.search, station: document.getElementById('station')?.textContent || '', guideOpen: !!document.querySelector('#gridGuide details[open]'), guideText: (document.getElementById('gridGuide')?.innerText || '').replace(/\s+/g, ' ').slice(0, 160) }));
      } else {
        await settle(gp, 'control');
        await waitFn(gp, () => document.getElementById('channel')?.options.length > 0, null, { timeout: 9000 }).catch(() => {});
        await delay(300);
        guidePage = await gp.evaluate(() => ({ kind: 'control', hash: location.hash, url: location.pathname + location.search + location.hash, station: document.getElementById('channel')?.value || '', program: document.getElementById('program')?.value || '' }));
      }
    } finally { await gp.close().catch(() => {}); }
  }
  const guideOk = !!guideLink.href && guideHttp.status === 200 && /guide/i.test(guideLink.href) && (
    (guidePage?.kind === 'watch' && guideUrl.searchParams.get('stationId') === 'ch2' && /Signal News/.test(guidePage.station || '') && guidePage.guideOpen) ||
    (guidePage?.kind === 'control' && guideUrl.pathname === '/control.html' && guideUrl.hash === '#programming' && guidePage.station === 'ch2' && guidePage.program === EP)
  );
  expect('D', 'publish_guide_link', guideOk, `result link "${guideLink.text}" → ${short(guideLink.href, 120)}; GET → HTTP ${guideHttp.status}; opened ${guidePage?.kind} page: ${JSON.stringify(guidePage).slice(0, 300)}`);
  let watchPage = null;
  if (watchLink.href) {
    const wp = s.attach(await s.ctx.newPage()); wp.setDefaultTimeout(25000);
    try {
      await wp.goto(new URL(watchLink.href, base).href, { waitUntil: 'load' }); await settle(wp, 'watch');
      await delay(500);
      watchPage = await wp.evaluate(() => ({ url: location.pathname + location.search, station: document.getElementById('station')?.textContent || '', title: document.getElementById('title')?.textContent || '', guideHasStation: (document.getElementById('channels')?.innerText || '').includes('Signal News'), channels: document.querySelectorAll('#channels button.tune').length }));
    } finally { await wp.close().catch(() => {}); }
  }
  expect('D', 'publish_watch_link', !!watchLink.href && /Signal News/.test(watchPage?.station || '') && watchPage?.title?.length > 0, `result link "${watchLink.text}" → ${short(watchLink.href, 110)}; opened Watch: current station "${short(watchPage?.station, 40)}", now playing "${short(watchPage?.title, 44)}", guide lists Signal News=${watchPage?.guideHasStation} (${watchPage?.channels} channels)`);

  // 4) Edit the episode after publishing (Producer title) → schedule still points at the episode; Publish page shows drift honestly.
  await p.goto(`${base}/produce.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'producer');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  const origTitle = await p.locator('#title').inputValue();
  const driftTitle = `${origTitle} (Drift Cut)`;
  await p.locator('#title').fill(driftTitle);
  await p.locator('#save').click();
  const driftSaved = await waitFn(p, () => /^Saved\b/.test((document.getElementById('status')?.textContent || '').trim()), null, { timeout: 15000 });
  const tvDrift = await getTv(); const epDrift = tvDrift.episodes.find(e => e.id === EP); const ovDrift = (tvDrift.stations.find(x => x.id === 'ch2')?.programming?.overrides || []).find(r => r.episodeId === EP && r.start === epoch);
  expect('D', 'edit_after_publish_keeps_schedule', driftSaved && epDrift?.title === driftTitle && !!ovDrift, `Producer #title "${origTitle}" → "${driftTitle}" saved=${driftSaved}; network episode title "${epDrift?.title}"; ch2 override still present=${!!ovDrift} (episodeId=${ovDrift?.episodeId}, start unchanged=${ovDrift?.start === epoch}); network revision ${tvAfterPub.revision} → ${tvDrift.revision}`);
  await p.goto(`${base}/publish.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'publish');
  await waitFn(p, () => document.getElementById('workflow')?.hidden === false, null, { timeout: 12000 }).catch(() => {});
  await p.locator('#stationSelect').selectOption('ch2').catch(() => {});
  await delay(500);
  const driftUi = await p.evaluate(() => ({
    source: (document.getElementById('sourceBody')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1400), metadata: (document.getElementById('step-metadata')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1200), readiness: (document.getElementById('readinessBody')?.innerText || '').replace(/\s+/g, ' ').slice(0, 1600),
    sourcePill: document.getElementById('pill-source')?.textContent || '', readPill: document.getElementById('pill-readiness')?.textContent || '',
  }));
  const driftText = driftUi.source + ' ' + driftUi.metadata + ' ' + driftUi.readiness;
  const driftShown = /differs/i.test(driftUi.source) && /Project draft title|draft title/i.test(driftText) && driftText.includes(driftTitle);
  expect('D', 'publish_drift_honesty', driftShown, `reloaded Publish after editing live title: source pill "${driftUi.sourcePill}", readiness pill "${driftUi.readPill}"; source mentions differs=${/differs/i.test(driftUi.source)}; draft-title fact shown=${/Project draft title|draft title/i.test(driftText)}; new live title shown=${driftText.includes(driftTitle)}; snippet: "${short((driftUi.source.match(/[^.]*differs[^.]*\./) || [''])[0] || driftUi.source, 220)}"`);

  // 5) Metadata change + "Add to rotation" (playlist) on another station (ch4 Punchline); must be distinct from the ch2 override.
  const finalTitle = `${origTitle} — Final Cut`;
  await p.locator('#metaTitle').fill(finalTitle);
  await p.locator('#stationSelect').selectOption('ch4');
  await waitFn(p, () => /Punchline/.test((document.getElementById('stationFacts')?.innerText || '') + (document.getElementById('confirmSummary')?.innerText || '')), null, { timeout: 7000 }).catch(() => {});
  await p.locator('input[name="pubAction"][value="playlist"]').check();
  const ready2 = await waitFn(p, () => document.getElementById('publishBtn')?.disabled === false && /rotation|playlist/i.test(document.getElementById('confirmSummary')?.innerText || ''), null, { timeout: 8000 }).catch(() => false);
  if (ready2) await p.locator('#publishBtn').click();
  const done2 = ready2 ? await waitFn(p, () => { const r = document.getElementById('resultBox'); return !!r && !r.hidden && r.dataset.ok === 'true'; }, null, { timeout: 25000 }).catch(() => false) : false;
  const res2 = await p.evaluate(() => ({ heading: document.getElementById('resultHeading')?.textContent || '', text: (document.getElementById('resultBox')?.innerText || '').replace(/\s+/g, ' ').slice(0, 700), checks: [...document.querySelectorAll('#resultBox .pub-verify li')].map(li => li.dataset.ok) }));
  const tvRot = await getTv();
  const st4 = tvRot.stations.find(x => x.id === 'ch4'); const st2b = tvRot.stations.find(x => x.id === 'ch2'); const epRot = tvRot.episodes.find(e => e.id === EP);
  const ch4Has = (st4?.playlist || []).includes(EP);
  const ch4OverridesForEp = (st4?.programming?.overrides || []).filter(r => r.episodeId === EP).length;
  const ch2Still = (st2b?.programming?.overrides || []).some(r => r.episodeId === EP && r.start === epoch);
  const rotOk = done2 && res2.heading.includes('Published to RizzTV') && res2.checks.length >= 3 && res2.checks.every(x => x === 'true') && ch4Has && epRot?.title === finalTitle && ch2Still && ch4OverridesForEp === 0;
  expect('D', 'publish_metadata_and_rotation', rotOk, `#metaTitle "${finalTitle}", station ch4 "Punchline", action playlist → pill ready=${ready2}; result "${res2.heading}" (${res2.checks.filter(x => x === 'true').length}/${res2.checks.length} readback checks ✓) "${short(res2.text, 150)}"; /api/tv: ch4 playlist includes episode=${ch4Has} (position ${(st4?.playlist || []).indexOf(EP) + 1}/${st4?.playlist?.length}), ch4 overrides for episode=${ch4OverridesForEp}; ch2 override intact=${ch2Still}; live episode title "${epRot?.title}"`);
  await shot('publish-result-readback-1366', { scrollTo: '#resultBox' });

  // 6) Conflict/blocker state: re-enter the same ch2 override slot → overlap explained, confirmation required, Publish disabled until acknowledged.
  await p.goto(`${base}/publish.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'publish');
  await waitFn(p, () => document.getElementById('workflow')?.hidden === false, null, { timeout: 12000 }).catch(() => {});
  await p.locator('#stationSelect').selectOption('ch2');
  await waitFn(p, () => /Signal News/.test((document.getElementById('stationFacts')?.innerText || '') + (document.getElementById('confirmSummary')?.innerText || '')), null, { timeout: 7000 }).catch(() => {});
  await p.locator('input[name="pubAction"][value="override"]').check();
  await p.locator('#ovDate').fill(dateStr); await p.locator('#ovTime').fill(timeStr); await p.locator('#ovMinutes').fill('2');
  const conflictSeen = await waitFn(p, () => { const el = document.getElementById('ovConflicts'); return el && /Overlaps existing/i.test(el.innerText || ''); }, null, { timeout: 7000 }).catch(() => false);
  await delay(300);
  const conflict = await p.evaluate(() => ({ conflicts: (document.getElementById('ovConflicts')?.innerText || '').replace(/\s+/g, ' '), ackShown: document.getElementById('ovAckWrap')?.hidden === false, ackText: (document.getElementById('ovAckText')?.textContent || '').replace(/\s+/g, ' '), pill: document.getElementById('pill-confirm')?.textContent || '', disabled: document.getElementById('publishBtn')?.disabled, blockers: (document.getElementById('confirmBlockers')?.innerText || '').replace(/\s+/g, ' ').slice(0, 320) }));
  let conflictAfterAck = null;
  if (conflict.ackShown) {
    await p.locator('#ovAck').check();
    const enabledAfterAck = await waitFn(p, () => document.getElementById('publishBtn')?.disabled === false, null, { timeout: 6000 }).catch(() => false);
    conflictAfterAck = await p.evaluate(() => ({ pill: document.getElementById('pill-confirm')?.textContent || '', disabled: document.getElementById('publishBtn')?.disabled }));
    conflictAfterAck.enabledFlag = enabledAfterAck;
  }
  const conflictOk = conflictSeen && conflict.ackShown && conflict.disabled === true && /Confirm replacing/i.test(conflict.ackText) && conflictAfterAck?.enabledFlag === true;
  expect('D', 'publish_conflict_blocker', conflictOk, `same ch2 slot ${dateStr} ${timeStr} again → pill "${conflict.pill}", Publish disabled=${conflict.disabled}, conflicts "${short(conflict.conflicts, 200)}"; ack shown=${conflict.ackShown} "${short(conflict.ackText, 130)}"; after ticking #ovAck → pill "${conflictAfterAck?.pill}", Publish enabled=${conflictAfterAck?.enabledFlag} (not published; nothing else saved)`);
  M.D = { stationId: 'ch2', stationName: 'Signal News', dateStr, timeStr, minutes: 2, epoch, finalTitle, driftTitle, origTitle, rotationStation: 'ch4' };
  const issues = s.issueSummary();
  expect('D', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.journeyD = { ...M.D, guideHref: guideLink.href, watchHref: watchLink.href, readbackText: result?.text?.slice(0, 900) || '' };
}

/* ================================================================== E */
async function areaE() {
  section('E', 'Journey E — Network: new station via UI, tabs/AX keys, programming, live Take now, overview refresh, Watch/guide, audience poll/chat');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA, B = M.projectB, EP = A.episodeId, EPB = B.episodeId;
  const NEW_ID = 'acceptance-ch', NEW_NUM = '77', NEW_NAME = 'Acceptance Channel', NEW_LOGO = 'AC', NEW_ACCENT = '#3fa7ff';
  await goto('/network.html', 'network');
  await waitFn(p, () => document.querySelectorAll('#nw-overview-stations .nw-station-card').length >= 10, null, { timeout: 12000 }).catch(() => {});
  const revBefore = await p.evaluate(() => document.getElementById('nw-rev-text')?.textContent || '');

  // 1) Create a new station through the Stations tab form.
  await p.locator('#nw-tab-stations').click();
  await waitFn(p, () => document.getElementById('nw-panel-stations')?.hidden === false, null, { timeout: 4000 });
  await p.locator('.nw-station-list-card [data-action="station-new"]').click();
  const newMode = await waitFn(p, () => document.getElementById('nw-station-form-title')?.textContent === 'New station' && document.getElementById('nw-station-id')?.readOnly === false, null, { timeout: 5000 });
  await p.locator('#nw-station-id').fill(NEW_ID);
  await p.locator('#nw-station-number').fill(NEW_NUM);
  await p.locator('#nw-station-name').fill(NEW_NAME);
  await p.locator('#nw-station-logo').fill(NEW_LOGO);
  await p.locator('#nw-station-accent').fill(NEW_ACCENT);
  if (!(await p.locator('#nw-station-enabled').isChecked())) await p.locator('#nw-station-enabled').check();
  await p.locator('#nw-station-save').click();
  let tvAfterCreate = null; let station = null; const tCreate = Date.now();
  while (Date.now() - tCreate < 12000) {
    tvAfterCreate = await getTv(); station = tvAfterCreate.stations.find(x => x.id === NEW_ID);
    if (station) break; await delay(300);
  }
  await delay(400);
  const stationStatus = await p.locator('#nw-station-status').innerText().catch(() => '');
  const createOk = newMode && !!station && station.number === NEW_NUM && station.name === NEW_NAME && station.logo === NEW_LOGO && String(station.accent).toLowerCase() === NEW_ACCENT && station.enabled === true;
  expect('E', 'network_create_station', createOk, `Stations → New station (#nw-station-id editable=${newMode}) → id ${NEW_ID}, number ${NEW_NUM}, name "${NEW_NAME}", logo ${NEW_LOGO}, accent ${NEW_ACCENT}, enabled → status "${short(stationStatus, 80)}"; /api/tv station=${station ? JSON.stringify({ id: station.id, number: station.number, name: station.name, logo: station.logo, accent: station.accent, enabled: station.enabled, playlist: station.playlist }) : 'MISSING'}; revision "${revBefore}" → ${tvAfterCreate?.revision}`);

  // 2) Tabs by click + keyboard on the populated page.
  const tabState = () => p.evaluate(() => ({ focus: document.activeElement?.id || '', selected: [...document.querySelectorAll('#nw-tabs [role="tab"]')].filter(t => t.getAttribute('aria-selected') === 'true').map(t => t.dataset.area), visible: [...document.querySelectorAll('.nw-panel')].filter(x => x.hidden === false).map(x => x.dataset.panel), hash: location.hash }));
  const clickSeq = [];
  for (const area of ['overview', 'stations', 'programming', 'production', 'live', 'audience', 'operations']) {
    await p.locator(`#nw-tab-${area}`).click(); await delay(200);
    const st = await tabState(); const txt = short(await p.locator(`#nw-panel-${area}`).innerText(), 60);
    clickSeq.push({ area, ok: st.selected.join() === area && st.visible.join() === area && st.hash === '#' + area && txt.length > 0, txt });
  }
  await p.locator('#nw-tab-overview').focus();
  await p.keyboard.press('ArrowDown'); const k1 = await tabState();
  await p.keyboard.press('ArrowRight'); const k2 = await tabState();
  await p.keyboard.press('Enter'); const k3 = await tabState();
  const kbOk = clickSeq.every(x => x.ok) && k1.focus === 'nw-tab-stations' && k1.selected.join() === 'stations' && k2.focus === 'nw-tab-programming' && k2.selected.join() === 'programming' && k3.hash === '#programming' && k3.selected.join() === 'programming';
  expect('E', 'network_tabs_click_and_keyboard', kbOk, `clicked ${clickSeq.map(x => `${x.area}${x.ok ? '✓' : '✗'}`).join(' ')}; keyboard from Overview: ArrowDown→${k1.focus}/${k1.selected} panel[${k1.visible}], ArrowRight→${k2.focus}/${k2.selected}, Enter→hash ${k3.hash}; sample panel text (operations) "${clickSeq.find(x => x.area === 'operations')?.txt}"`);

  // 3) Programming tab: select the new station; inventory + schedule info.
  await p.locator('#nw-tab-programming').click();
  await waitFn(p, id => { const sel = document.getElementById('nw-prog-station'); return sel && [...sel.options].some(o => o.value === id); }, NEW_ID, { timeout: 8000 });
  await p.locator('#nw-prog-station').selectOption(NEW_ID);
  await waitFn(p, () => !/Loading/i.test(document.getElementById('nw-prog-count')?.textContent || '') && !(document.getElementById('nw-prog-summary')?.querySelector('.nw-loading')), null, { timeout: 9000 }).catch(() => {});
  await delay(400);
  const prog = await p.evaluate(() => ({ station: document.getElementById('nw-prog-station')?.value || '', zone: document.getElementById('nw-prog-zone')?.textContent || '', count: (document.getElementById('nw-prog-count')?.textContent || '').trim(), summary: (document.getElementById('nw-prog-summary')?.innerText || '').replace(/\s+/g, ' ').slice(0, 320), airings: (document.getElementById('nw-prog-airings')?.innerText || '').replace(/\s+/g, ' ').slice(0, 260), invRows: document.querySelectorAll('#nw-prog-episodes tr').length, table: (document.getElementById('nw-prog-table')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200) }));
  expect('E', 'network_programming_station', prog.station === NEW_ID && /episodes?|programs?\b/i.test(prog.count) && prog.invRows > 0 && prog.summary.length > 0, `#nw-prog-station=${prog.station}; zone "${prog.zone}"; counts "${short(prog.count, 70)}"; schedule summary "${short(prog.summary, 220)}"; airings "${short(prog.airings, 160)}"; inventory rows=${prog.invRows} (table "${short(prog.table, 120)}")`);

  // 4) Live Control: select new station + an existing episode → Take now → confirm → verify API.
  await p.locator('#nw-tab-live').click();
  await waitFn(p, id => { const sel = document.getElementById('nw-live-station'); return sel && [...sel.options].some(o => o.value === id); }, NEW_ID, { timeout: 8000 });
  await p.locator('#nw-live-station').selectOption(NEW_ID);
  await waitFn(p, (ep) => { const sel = document.getElementById('nw-take-episode'); return !!sel && [...sel.options].some(o => o.value === ep); }, EP, { timeout: 8000 });
  await p.locator('#nw-take-episode').selectOption(EP);
  const takeAt = Date.now();
  await p.locator('#nw-take-submit').click();
  const confirmOpen = await waitFn(p, () => document.getElementById('nw-confirm')?.open === true, null, { timeout: 5000 });
  const confirmTxt = await p.evaluate(() => ({ title: document.getElementById('nw-confirm-title')?.textContent || '', message: document.getElementById('nw-confirm-message')?.textContent || '' }));
  await p.locator('#nw-confirm-accept').click();
  let tvTake = null; let taken = null; const tTake = Date.now();
  while (Date.now() - tTake < 12000) {
    tvTake = await getTv(); taken = tvTake.stations.find(x => x.id === NEW_ID);
    if (taken && taken.playlist?.[0] === EP) break; await delay(300);
  }
  await delay(400);
  const live = await p.evaluate(() => ({ status: (document.getElementById('nw-live-status')?.textContent || '').trim(), output: (document.getElementById('nw-live-output')?.innerText || '').replace(/\s+/g, ' ').slice(0, 260) }));
  const takeOk = confirmOpen && taken?.playlist?.[0] === EP && Number(taken?.start) >= takeAt - 5000 && Number(taken?.start) <= Date.now() + 2000;
  expect('E', 'network_live_take_now', takeOk, `Live Control station ${NEW_ID} + episode ${EP} → confirm dialog "${confirmTxt.title}": "${short(confirmTxt.message, 120)}" → #nw-confirm-accept → status "${short(live.status, 90)}", output "${short(live.output, 140)}"; /api/tv station playlist[0]=${taken?.playlist?.[0]} (expected ${EP}), playlist=[${(taken?.playlist || []).join(',')}], start=${new Date(Number(taken?.start)).toISOString()} (take requested ${new Date(takeAt).toISOString()})`);

  // 5) Overview after refresh shows the updated revision/state including the new station.
  await p.locator('#nw-tab-overview').click();
  await waitFn(p, () => document.getElementById('nw-panel-overview')?.hidden === false, null, { timeout: 4000 });
  await p.locator('#nw-refresh').click();
  await waitFn(p, (n) => document.querySelectorAll('#nw-overview-stations .nw-station-card').length >= n, 11, { timeout: 10000 }).catch(() => {});
  await delay(500);
  const tvFinal = await getTv();
  const ovw = await p.evaluate(() => ({ rev: (document.getElementById('nw-rev-text')?.textContent || '').trim(), sync: (document.getElementById('nw-sync-text')?.textContent || '').trim(), cards: document.querySelectorAll('#nw-overview-stations .nw-station-card').length, hasNew: (document.getElementById('nw-overview-stations')?.innerText || '').includes('Acceptance Channel'), stats: (document.getElementById('nw-overview-stats')?.innerText || '').replace(/\s+/g, ' ').slice(0, 280), stationsTitle: (document.getElementById('nw-overview-stations-title')?.textContent || '') }));
  expect('E', 'network_overview_refresh', ovw.cards >= 11 && ovw.hasNew && ovw.rev.includes(String(tvFinal.revision)) && /enabled stations/i.test(ovw.stats) && ovw.stats.includes(String(tvFinal.stations.length)), `Overview after Refresh: pill "${short(ovw.rev, 60)}" (API revision ${tvFinal.revision}), sync "${short(ovw.sync, 50)}", ${ovw.cards} station cards, includes "${NEW_NAME}"=${ovw.hasNew}; stats "${short(ovw.stats, 200)}"`);

  // 6) Watch operator page: station in guide, tune, guide grid, now/next, no admin shell.
  await p.goto(`${base}/watch.html?stationId=${NEW_ID}`, { waitUntil: 'load' }); await settle(p, 'watch');
  await waitFn(p, () => (document.getElementById('station')?.textContent || '').includes('Acceptance'), null, { timeout: 8000 }).catch(() => {});
  await delay(600);
  const w1 = await p.evaluate(() => ({ url: location.pathname + location.search, station: document.getElementById('station')?.textContent || '', title: document.getElementById('title')?.textContent || '', following: document.getElementById('following')?.textContent || '', times: document.getElementById('times')?.textContent || '', guideHas: (document.getElementById('channels')?.innerText || '').includes('Acceptance Channel'), tuneBtn: !!document.querySelector(`#channels button.tune[data-station="${'acceptance-ch'}"]`), shell: !!document.getElementById('rz-shell'), adminLinks: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /home\.html|network\.html|control\.html|create\.html|library\.html|universe\.html|settings\.html|publish\.html/.test(h || '')), adminWords: /Control room|Network overview|Creative projects|API key/i.test(document.body.innerText || '') }));
  await p.locator('#player').click({ position: { x: 12, y: 12 } }).catch(() => {});
  await p.keyboard.press('KeyG');
  await delay(500);
  const guide = await p.evaluate(() => { const g = document.getElementById('gridGuide'); const d = g?.querySelector('details'); return { open: d?.open === true, text: (g?.innerText || '').replace(/\s+/g, ' ').slice(0, 260), stationsInGrid: [...g.querySelectorAll('*')].filter(el => el.children.length === 0 && /Acceptance Channel/.test(el.textContent || '')).length, summary: (d?.querySelector('summary')?.textContent || '').trim() }; });
  const watchOk = /Acceptance Channel/.test(w1.station) && w1.title.length > 0 && w1.guideHas && w1.tuneBtn && !w1.shell && w1.adminLinks.length === 0 && !w1.adminWords;
  expect('E', 'watch_operator_station_guide', watchOk, `watch.html?stationId=${NEW_ID} → tuned station "${short(w1.station, 40)}", now "${short(w1.title, 44)}" (${short(w1.times, 30)}), up next "${short(w1.following, 34)}"; guide lists station=${w1.guideHas} (tune button=${w1.tuneBtn}); operator shell=${w1.shell}, admin links=${w1.adminLinks.length}, admin vocabulary=${w1.adminWords}`);
  expect('E', 'watch_guide_grid', guide.open && guide.text.length > 20, `pressed G → guide grid details open=${guide.open}, summary "${short(guide.summary, 60)}", grid text "${short(guide.text, 180)}"`);

  // 7) Audience poll + chat via real viewer UI on the disposable station.
  const pollCreate = await http('POST', base + '/api/audience/poll', { stationId: NEW_ID, episodeIds: [EP, EPB], seconds: 180 });
  const pollData = pollCreate.data?.poll;
  expect('E', 'audience_poll_opened_api', pollCreate.status === 201 && pollData?.status === 'open' && pollData.options?.length === 2, `POST /api/audience/poll {stationId:${NEW_ID}, episodeIds:[${EP},${EPB}], seconds:180} → HTTP ${pollCreate.status}, poll ${pollData?.id} status=${pollData?.status} options=${JSON.stringify((pollData?.options || []).map(o => `${o.id}:${o.title}`))}`);
  const voteBtn = p.locator('#audience [data-poll] button').first();
  const voteAppeared = await waitFn(p, () => !!document.querySelector('#audience [data-poll] button'), null, { timeout: 9000 }).catch(() => false);
  let voteRes = null;
  if (voteAppeared) {
    const voteLabel = short(await voteBtn.innerText(), 60);
    await voteBtn.click();
    const voted = await waitFn(p, () => /Vote recorded/i.test(document.querySelector('#audience [role="status"]')?.textContent || ''), null, { timeout: 6000 }).catch(() => false);
    await delay(600);
    const audState = await http('GET', base + `/api/audience/state?stationId=${NEW_ID}`, undefined, { Cookie: '' });
    const cookie = audState.headers.getSetCookie?.()?.[0]?.split(';')[0] || '';
    voteRes = { voteLabel, voted, status: (await p.locator('#audience [role="status"]').innerText().catch(() => '')).trim(), pollText: short(await p.locator('#audience [data-poll]').innerText(), 220) };
  }
  const audAfterVote = await http('GET', base + `/api/audience/control?stationId=${NEW_ID}`);
  const pollAfter = audAfterVote.data?.poll;
  const votesTotal = (pollAfter?.options || []).reduce((n, o) => n + Number(o.count || 0), 0);
  expect('E', 'audience_vote_viewer_ui', voteAppeared && voteRes?.voted && votesTotal >= 1, voteAppeared ? `watch audience panel showed poll buttons; clicked "${voteRes.voteLabel}" → status "${voteRes.status}"; poll text "${voteRes.pollText}"; /api/audience/control poll options=${JSON.stringify((pollAfter?.options || []).map(o => `${o.title}:${o.count}`))} total votes=${votesTotal}` : `poll buttons never appeared in #audience within 9s (poll ${pollData?.id} open on ${NEW_ID}); poll state: ${JSON.stringify(pollAfter || null).slice(0, 200)}`);
  // Chat via viewer UI.
  const chatMsg = 'Hello from the acceptance audience';
  let chatUi = { posted: false, status: '' };
  const chatInput = p.locator('#audience form[data-chatform] input[name="text"]');
  if (await chatInput.count()) {
    await p.locator('#audience form[data-chatform] input[name="name"]').fill('Acceptance Guest').catch(() => {});
    await chatInput.fill(chatMsg);
    await p.locator('#audience form[data-chatform] button').click();
    chatUi.posted = await waitFn(p, () => /Sent for review/i.test(document.querySelector('#audience [role="status"]')?.textContent || ''), null, { timeout: 6000 }).catch(() => false);
    chatUi.status = (await p.locator('#audience [role="status"]').innerText().catch(() => '')).trim();
  }
  const audAfterChat = await http('GET', base + `/api/audience/control?stationId=${NEW_ID}`);
  const pending = (audAfterChat.data?.messages || []).find(m => m.text === chatMsg);
  expect('E', 'audience_chat_viewer_ui', chatUi.posted && !!pending && pending.approved === false, `watch #audience chat form → "${chatUi.status}" (posted=${chatUi.posted}); /api/audience/control messages include pending "${short(pending?.text, 40)}" by "${pending?.name}" approved=${pending?.approved}`);
  M.E = { stationId: NEW_ID, stationName: NEW_NAME, stationNumber: NEW_NUM, pollId: pollData?.id || '', voted: votesTotal };
  const issues = s.issueSummary();
  expect('E', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.journeyE = M.E;
}

/* ================================================================== G */
async function areaG() {
  section('G', 'Journey G — recovery: 300s mock production via UI, navigate away/back, reload persistence, cancel/resume, stale 409');
  const s = mainSession, p = s.page;
  s.resetIssues();
  await p.setViewportSize({ width: 1366, height: 768 });
  const A = M.projectA;
  const LONG1 = 'Make a five-minute animated comedy about a lighthouse cat who opens a midnight bakery for insomniac seagulls and a very grumpy pelican health inspector.';
  const LONG2 = 'Make a five-minute animated comedy about a lighthouse cat who hosts a midnight baking contest for insomniac seagulls and a sleepy owl judge.';
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id, A.id, { timeout: 9000 });

  // 1) New 300s production via the Create UI; leave immediately for Home and Network.
  await p.locator('#newProjectBtn').click();
  const createdNew = await waitFn(p, (prev) => { const v = new URLSearchParams(location.search).get('project') || ''; return v && v !== prev && document.getElementById('projectPick')?.value === v; }, A.id, { timeout: 9000 }).catch(() => false);
  const gid = await p.evaluate(() => new URL(location.href).searchParams.get('project') || '');
  await p.locator('#composerInput').fill(LONG1);
  const sendAt = Date.now();
  await p.locator('#sendBtn').click();
  const runningSeen = await waitFn(p, () => /Running|Queued|Planning/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 5000 }).catch(() => false);
  await p.locator('#rz-primary-nav a[data-nav="home"]').click();
  await p.waitForURL(/\/home\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'home');
  const caughtHome = await waitFn(p, (id) => { const c = document.getElementById('continueBody'); return !!c && (!!c.querySelector(`a[href*="project=${id}"]`) || /Rendering|Queued|Preview render/i.test(c.innerText || '')); }, gid, { timeout: 8000 }).catch(() => false);
  const homeSnap = await p.evaluate(() => ({ text: (document.getElementById('continueBody')?.innerText || '').replace(/\s+/g, ' ').slice(0, 320), links: [...document.querySelectorAll('#continueBody a[href]')].map(a => a.getAttribute('href')).slice(0, 4), scroll: (document.body.innerText || '').length }));
  await p.locator('#rz-primary-nav a[data-nav="network"]').click();
  await p.waitForURL(/\/network\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'network');
  await waitFn(p, () => { const el = document.getElementById('nw-overview-production'); return el && !el.querySelector('.nw-loading'); }, null, { timeout: 10000 }).catch(() => {});
  const netSnap = await p.evaluate(() => ({ prod: (document.getElementById('nw-overview-production')?.innerText || '').replace(/\s+/g, ' ').slice(0, 280), stats: (document.getElementById('nw-overview-stats')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200), jobs: (document.getElementById('nw-jobs-summary')?.textContent || '').slice(0, 100) }));
  // Back to Create through the nav (context should reopen the same project).
  await p.locator('#rz-primary-nav a[data-nav="create"]').click();
  await p.waitForURL(/\/create\.html/, { timeout: 10000 }).catch(() => {});
  await settle(p, 'create');
  await waitFn(p, (id) => document.getElementById('projectPick')?.value === id && !/No project|Idle/i.test(document.getElementById('projectStatus')?.textContent || ''), gid, { timeout: 9000 }).catch(() => {});
  const backPick = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', url: location.pathname + location.search, status: document.getElementById('projectStatus')?.textContent || '', latest: document.getElementById('latestMessage')?.textContent || '', title: document.getElementById('previewTitle')?.textContent || '' }));
  const stillRunningOnReturn = /Running|Queued|Planning|Rendering|Writing|Understanding/i.test(backPick.status + ' ' + backPick.latest);
  const doneG = await waitFn(p, () => /Completed|Failed|Cancelled/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 180000 }).catch(() => false);
  const totalMs = Date.now() - sendAt;
  await waitFn(p, () => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0, null, { timeout: 20000 }).catch(() => {});
  await waitFn(p, () => !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]'), null, { timeout: 90000 }).catch(() => {});
  await delay(400);
  const gProj = gid ? await getProject(gid).catch(() => null) : null;
  const gStatus = short(await p.locator('#projectStatus').innerText().catch(() => ''), 40);
  expect('G', 'long_production_navigate_away_and_back', createdNew && runningSeen && doneG && gProj?.status === 'completed' && gProj?.provider?.kind === 'mock', `#newProjectBtn → project ${gid} (titled "${short(gProj?.title || '', 40)}"); sent 300s prompt → Running visible=${runningSeen}; navigated Home → Network → Create (returned to project ${backPick.pick === gid ? 'same' : 'DIFFERENT: ' + backPick.pick}, URL ${short(backPick.url, 70)}, status "${short(backPick.status, 22)}", running on return=${stillRunningOnReturn}); completed=${doneG} in ${(totalMs / 1000).toFixed(1)} s; API status=${gProj?.status}, provider=${gProj?.provider?.kind}, episode=${gProj?.episodeId}`);
  expect('G', 'home_continue_shows_active', caughtHome, `Home #continueBody while production active=${caughtHome}: "${short(homeSnap.text, 260)}" (links ${JSON.stringify(homeSnap.links)}); Network overview production: "${short(netSnap.prod, 180)}" stats "${short(netSnap.stats, 120)}"`);

  // Reload Create: persistence of the long production.
  await p.reload({ waitUntil: 'load' }); await settle(p, 'create');
  await waitFn(p, () => document.querySelectorAll('#storyboardStrip .sceneCard').length > 0 && /Completed/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 25000 }).catch(() => {});
  await delay(500);
  const rl = await p.evaluate(() => ({ pick: document.getElementById('projectPick')?.value || '', title: document.getElementById('previewTitle')?.textContent || '', scenes: document.querySelectorAll('#storyboardStrip .sceneCard').length, cast: document.querySelectorAll('#castGrid > *').length, versions: document.querySelectorAll('#versionList li').length, status: document.getElementById('projectStatus')?.textContent || '' }));
  expect('G', 'reload_persistence_long', rl.pick === gid && rl.scenes >= 3 && rl.cast >= 1 && /Completed/i.test(rl.status), `reload → #projectPick=${rl.pick}, previewTitle "${short(rl.title, 40)}", status "${short(rl.status, 24)}", ${rl.scenes} scene cards, ${rl.cast} cast, ${rl.versions} versions`);
  M.G = { longProjectId: gid, longTitle: gProj?.title || '', longEpisodeId: gProj?.episodeId || '', longMs: totalMs, caughtHome, stillRunningOnReturn };

  // 2) Cancel a running 300s production via the UI, then resume it to completion; verify coherent result.
  await p.locator('#newProjectBtn').click();
  const created2 = await waitFn(p, (prev) => { const v = new URLSearchParams(location.search).get('project') || ''; return v && v !== prev && document.getElementById('projectPick')?.value === v; }, gid, { timeout: 9000 }).catch(() => false);
  const gid2 = await p.evaluate(() => new URL(location.href).searchParams.get('project') || '');
  await p.locator('#composerInput').fill(LONG2);
  await p.locator('#sendBtn').click();
  const running2 = await waitFn(p, () => /Running|Queued|Planning/i.test(document.getElementById('projectStatus')?.textContent || '') && document.getElementById('stopBtn')?.hidden === false && document.getElementById('stopBtn')?.disabled === false, null, { timeout: 6000 }).catch(() => false);
  await p.locator('#stopBtn').click();
  const cancelSeen = await waitFn(p, () => { const st = (document.getElementById('projectStatus')?.textContent || '').toLowerCase(); return /cancel|stopped|interrupt/.test(st); }, null, { timeout: 12000 }).catch(() => false);
  let p2 = null; const tCancel = Date.now();
  while (Date.now() - tCancel < 8000) { p2 = await getProject(gid2); if (p2.status === 'cancelled' || p2.status === 'interrupted') break; await delay(250); }
  const cancelPill = short(await p.locator('#projectStatus').innerText().catch(() => ''), 40);
  const resumeVisible = await p.locator('#resumeBtn').isVisible().catch(() => false);
  let resumeSeen = false; let p3 = null;
  if (resumeVisible) {
    const resumeAt = Date.now();
    await p.locator('#resumeBtn').click();
    resumeSeen = await waitFn(p, () => /Completed|Failed/i.test(document.getElementById('projectStatus')?.textContent || ''), null, { timeout: 180000 }).catch(() => false);
    let t3 = Date.now(); while (Date.now() - t3 < 6000) { p3 = await getProject(gid2); if (p3.status === 'completed' || p3.status === 'failed') break; await delay(300); }
    M.G.resumeMs = Date.now() - resumeAt;
  }
  const resumeOk = created2 && running2 && cancelSeen && (p2?.status === 'cancelled' || p2?.status === 'interrupted') && resumeVisible && resumeSeen && p3?.status === 'completed' && !!p3?.episodeId && (p3?.episode?.lines?.length || 0) > 0 && !p3?.lastError;
  if (resumeOk) pass('G', 'cancel_then_resume', `#newProjectBtn → ${gid2}; sent 300s prompt → Running + #stopBtn enabled=${running2}; clicked #stopBtn → pill "${cancelPill}" (UI cancelled=${cancelSeen}, API status=${p2?.status}); #resumeBtn visible=${resumeVisible} → clicked → completed=${resumeSeen} in ${((M.G.resumeMs || 0) / 1000).toFixed(1)} s; final API status=${p3?.status}, episode=${p3?.episodeId}, lines=${p3?.episode?.lines?.length}, lastError=${JSON.stringify(p3?.lastError ?? null)}, versions=${p3?.versions?.length}`);
  else partial('G', 'cancel_then_resume', `created=${created2}, running=${running2}, stop clicked, cancel UI=${cancelSeen} (pill "${cancelPill}", API ${p2?.status}), resume button visible=${resumeVisible}, resume completed=${resumeSeen}, final API status=${p3?.status}, episode=${p3?.episodeId || 'none'}, lines=${p3?.episode?.lines?.length || 0}, lastError=${JSON.stringify(p3?.lastError ?? null)}`);

  // 3) Stale revision / 409 handling on a disposable seeded episode (Producer draft + old revision commit).
  s.resetIssues();
  s.expectFail = [/\/api\/tv$/];
  await p.goto(`${base}/produce.html?episodeId=pier-tide`, { waitUntil: 'load' }); await settle(p, 'producer');
  await waitFn(p, () => document.getElementById('episode')?.value === 'pier-tide', null, { timeout: 9000 }).catch(() => {});
  const staleText = 'STALE 409 TEST EDIT — must not be saved over a newer network revision';
  const firstLine = p.locator('#lines article textarea').first();
  await firstLine.fill(staleText);
  const tvS0 = await getTv();
  const bump = await tvApi('', { method: 'POST', body: { revision: tvS0.revision, operations: [{ type: 'station.save', station: tvS0.stations[0] }] } });
  await p.locator('#save').click();
  const conflictSeenUi = await waitFn(p, () => { const st = document.getElementById('status'); return !!st && st.classList.contains('error') && /revis|conflict|changed/i.test(st.textContent || ''); }, null, { timeout: 10000 }).catch(() => false);
  await delay(300);
  const uiConflict = await p.evaluate(() => ({ status: document.getElementById('status')?.textContent || '', isError: document.getElementById('status')?.classList.contains('error'), draft: document.querySelector('#lines article textarea')?.value || '', saveDisabled: document.getElementById('save')?.disabled, shellSave: document.getElementById('rz-save-label')?.textContent || '' }));
  const tvS1 = await getTv(); const epTide = tvS1.episodes.find(e => e.id === 'pier-tide');
  const stalePost = await tvApi('', { method: 'POST', body: { revision: tvS0.revision, operations: [{ type: 'episode.save', episode: { ...epTide, title: 'STALE DIRECT POST' } }] } });
  const staleOk = bump.status === 200 && tvS1.revision === tvS0.revision + 1 && conflictSeenUi && epTide?.title !== 'STALE DIRECT POST' && !String(epTide?.lines?.[0]?.text || '').startsWith('STALE 409') && uiConflict.draft === staleText && stalePost.status === 409;
  expect('G', 'stale_revision_409', staleOk, `Producer opened pier-tide at revision ${tvS0.revision}, edited line 1 (draft retained=${uiConflict.draft === staleText}); API station.save bumped revision ${tvS0.revision} → ${tvS1.revision}; Producer #save → status.error=${uiConflict.isError} "${short(uiConflict.status, 130)}", draft kept in textarea=${uiConflict.draft === staleText}, save disabled=${uiConflict.saveDisabled}; network pier-tide title "${epTide?.title}" unchanged, line 1 not overwritten=${!String(epTide?.lines?.[0]?.text || '').startsWith('STALE 409')}; direct POST /api/tv with old revision → HTTP ${stalePost.status} (${short(stalePost.data?.error || '', 100)})`);
  s.resetIssues();
  M.G.cancelProjectId = gid2;
  const issues = s.issueSummary();
  expect('G', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.journeyG = M.G;
}

/* ================================================================== SHOTS */
async function areaSHOTS() {
  section('SHOTS', 'Final populated screenshots (viewport captures) + screenshot data');
  const s = mainSession, p = s.page;
  s.resetIssues();
  const A = M.projectA, B = M.projectB, EP = A.episodeId;
  const resize = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForFunction(ww => window.innerWidth === ww, w, { timeout: 5000 }).catch(() => {}); await delay(420); };
  const atSizes = async (label, list) => { for (const [w, h, name] of list) { await resize(w, h); await shot(`${label}-${name}`); } };
  // Home
  await resize(1366, 768);
  await goto('/home.html', 'home');
  await waitFn(p, () => !document.querySelector('#continueBody .rz-loading') && !document.querySelector('#recentBody .rz-loading') && !document.querySelector('#activityBody .rz-loading') && !document.querySelector('#exportsBody .rz-loading'), null, { timeout: 15000 }).catch(() => {});
  await delay(500);
  await atSizes('home', [[1366, 768, '1366'], [1024, 768, '1024'], [390, 844, '390'], [1920, 1080, '1920'], [2560, 1440, '2560']]);
  // Create (project A, completed + export)
  await resize(1366, 768);
  await goto(`/create.html?project=${A.id}`, 'create');
  await waitFn(p, () => document.querySelectorAll('#storyboardStrip .sceneCard').length >= 3 && /Completed/i.test(document.getElementById('projectStatus')?.textContent || '') && !document.querySelector('#renderList .renderItem[data-status="queued"], #renderList .renderItem[data-status="running"]'), null, { timeout: 25000 }).catch(() => {});
  await delay(700);
  await atSizes('create-populated', [[1366, 768, '1366'], [1920, 1080, '1920'], [2560, 1440, '2560'], [390, 844, '390']]);
  // Network overview
  await resize(1366, 768);
  await goto('/network.html', 'network');
  await waitFn(p, () => document.querySelectorAll('#nw-overview-stations .nw-station-card').length >= 11 && !document.querySelector('#nw-overview-stats .nw-loading'), null, { timeout: 15000 }).catch(() => {});
  await delay(600);
  await atSizes('network-overview', [[1366, 768, '1366'], [1920, 1080, '1920'], [2560, 1440, '2560'], [390, 844, '390']]);
  // Publish populated (workflow, station chosen, override panel filled but not published)
  await resize(1366, 768);
  await p.goto(`${base}/publish.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'publish');
  await waitFn(p, () => document.getElementById('workflow')?.hidden === false, null, { timeout: 12000 }).catch(() => {});
  await p.locator('#stationSelect').selectOption('ch2').catch(() => {});
  await waitFn(p, () => /Signal News/.test((document.getElementById('stationFacts')?.innerText || '') + (document.getElementById('confirmSummary')?.innerText || '')), null, { timeout: 7000 }).catch(() => {});
  await p.locator('input[name="pubAction"][value="override"]').check().catch(() => {});
  if (M.D) { await p.locator('#ovDate').fill(M.D.dateStr).catch(() => {}); await p.locator('#ovTime').fill('05:30').catch(() => {}); await p.locator('#ovMinutes').fill('3').catch(() => {}); }
  await delay(700);
  await atSizes('publish-populated', [[1366, 768, '1366'], [390, 844, '390']]);
  // Settings
  await resize(1366, 768);
  await goto('/settings.html', 'settings'); await delay(700);
  await shot('settings-1366');
  // Universe
  await goto('/universe.html', 'universe'); await delay(900);
  await shot('universe-1366');
  // Library (with project A episode context)
  await p.goto(`${base}/library.html?episodeId=${EP}&project=${A.id}`, { waitUntil: 'load' }); await settle(p, 'library');
  await waitFn(p, () => document.querySelectorAll('#cards article[data-item-id]').length > 0 && document.getElementById('search')?.value === '', null, { timeout: 10000 }).catch(() => {});
  await delay(900);
  await shot('library-1366');
  // Producer editor (project A episode)
  await p.goto(`${base}/produce.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'producer');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  await delay(800);
  await shot('producer-editor-1366');
  // Stage (project A episode)
  await p.goto(`${base}/stage.html?project=${A.id}&episodeId=${EP}`, { waitUntil: 'load' }); await settle(p, 'stage');
  await waitFn(p, ep => document.getElementById('episode')?.value === ep, EP, { timeout: 9000 }).catch(() => {});
  await delay(900);
  await shot('stage-1366');
  // Watch (operator page; tuned to the acceptance station created in Journey E when present)
  const watchUrl = M.E?.stationId ? `/watch.html?stationId=${M.E.stationId}` : '/watch.html';
  await p.goto(base + watchUrl, { waitUntil: 'load' }); await settle(p, 'watch');
  await delay(900);
  await resize(1366, 768); await shot('watch-1366');
  await resize(390, 844); await shot('watch-390');
  // Component reference
  await resize(1366, 768);
  await goto('/component-reference.html', 'settings'); await delay(700);
  await shot('component-reference-1366');

  // Verify every captured file exists, is a PNG with expected dimensions and total size is reasonable.
  const totalBytes = shotsTaken.reduce((n, x) => n + x.bytes, 0);
  const badShots = [];
  for (const sh of shotsTaken) {
    const f = join(SHOTS_DIR, sh.name);
    try { const buf = await readFile(f); if (buf.subarray(1, 4).toString('latin1') !== 'PNG' || !sh.dims || sh.bytes < 3000) badShots.push(`${sh.name} (${sh.bytes}B ${JSON.stringify(sh.dims)})`); }
    catch { badShots.push(`${sh.name} (missing)`); }
  }
  expect('SHOTS', 'screenshots_valid', badShots.length === 0 && shotsTaken.length >= 20 && totalBytes < 25 * 1024 * 1024, `${shotsTaken.length} PNGs, ${(totalBytes / 1024 / 1024).toFixed(2)} MB total, invalid=${badShots.length ? JSON.stringify(badShots) : 0}: ${shotsTaken.map(x => `${x.name.replace('.png', '')} ${x.dims?.w}x${x.dims?.h} ${(x.bytes / 1024).toFixed(0)}KB`).join('; ')}`);
  const issues = s.issueSummary();
  expect('SHOTS', 'no_console_or_network_errors', issues.total === 0, fmtIssues(s));
  results.artifacts.screenshots = shotsTaken;
}


/* ================================================================== MAIN */
async function main() {
  console.log(`accept-unification: areas=[${AREAS.filter(a => RUN[a]).join(', ')}]`);
  await mkdir(SHOTS_DIR, { recursive: true }); await mkdir(SCRATCH, { recursive: true });
  await startServer();
  base = server.base; viewerBase = server.viewerBase;
  console.log(`server.mjs pid=${server.proc.pid} operator=${base} viewer=${viewerBase} DATA_DIR=${server.dataDir}`);
  const { chromium } = await loadPlaywright(pwPath);
  if (!existsSync(chromiumPath)) throw new Error('Chromium not found at ' + chromiumPath);
  browser = await chromium.launch({ executablePath: chromiumPath, args: ['--disable-dev-shm-usage', '--no-sandbox'] });
  let fatal = null;
  try {
    const status = (await creative('/status')).data;
    console.log(`provider before work: kind=${status?.provider?.kind} configured=${status?.provider?.configured}`);
  } catch (e) { console.log('status probe failed', errText(e)); }
  // One failing area must never abort the remaining journeys: record the exception and continue.
  const runArea = async (area, fn) => {
    try { await fn(); }
    catch (e) { const msg = errText(e); console.error(`\nAREA ${area} EXCEPTION: ${msg}`); record(area, 'area_exception', 'fail', `unexpected harness/UI exception in area ${area}: ${msg}`); }
  };
  try {
    if (RUN.REF) await runArea('REF', areaREF);
    mainSession = await makeSession('main', { origins: [base, viewerBase] });
    mainSession.page.setDefaultTimeout(30000);
    try {
      if (RUN.A) await runArea('A', areaA);
      if (RUN.F) await runArea('F', areaF);
      if (RUN.NAV) await runArea('NAV', areaNAV);
      if (RUN.B) await runArea('B', areaB);
      if (RUN.C) await runArea('C', areaC);
      if (RUN.D) await runArea('D', areaD);
      if (RUN.E) await runArea('E', areaE);
      if (RUN.G) await runArea('G', areaG);
      if (RUN.SEC) await runArea('SEC', areaSEC);
      if (RUN.SHOTS) await runArea('SHOTS', areaSHOTS);
    } finally { await mainSession.ctx.close().catch(() => {}); }
  } catch (e) {
    fatal = errText(e);
    console.error('\nHARNESS ERROR:', fatal);
    record('HARNESS', 'fatal', 'fail', fatal);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await stopServer();
  }
  // Collect run context (git revision / dirty files) for the report without touching the repository.
  try {
    const { stdout: rev } = await execFileAsync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, timeout: 5000 });
    const { stdout: st } = await execFileAsync('git', ['status', '--short'], { cwd: ROOT, timeout: 5000 });
    results.tree = { head: rev.trim(), dirty: st.split(/\r?\n/).map(x => x.trim()).filter(Boolean) };
  } catch { /* git may be unavailable */ }
  finalize(fatal);
}

function finalize(fatal) {
  const areas = {};
  for (const c of checks) {
    const a = areas[c.area] || (areas[c.area] = { pass: 0, fail: 0, partial: 0, info: 0, total: 0 });
    a[c.status] = (a[c.status] || 0) + 1; a.total += 1;
  }
  const totals = Object.values(areas).reduce((t, a) => ({ pass: t.pass + a.pass, fail: t.fail + a.fail, partial: t.partial + a.partial, info: t.info + a.info, total: t.total + a.total }), { pass: 0, fail: 0, partial: 0, info: 0, total: 0 });
  const defects = checks.filter(c => c.status === 'fail' || c.status === 'partial').map(c => ({ area: c.area, id: c.id, status: c.status, detail: c.detail }));
  const durationMs = Date.now() - startedAt.getTime();
  console.log('\n================ SUMMARY ================');
  for (const [area, a] of Object.entries(areas)) console.log(`  ${area.padEnd(6)} ${a.pass} pass, ${a.fail} fail, ${a.partial} partial${a.info ? `, ${a.info} info` : ''}`);
  console.log(`  TOTAL  ${totals.pass} pass, ${totals.fail} fail, ${totals.partial} partial, ${totals.info} info in ${(durationMs / 1000).toFixed(1)}s${fatal ? ' — HARNESS ERROR: ' + fatal : ''}`);
  if (defects.length) { console.log('  Non-passing checks:'); for (const d of defects) console.log(`   - [${d.status.toUpperCase()}] ${d.area}/${d.id}: ${d.detail.slice(0, 260)}`); }
  results.finishedAt = new Date().toISOString(); results.durationMs = durationMs;
  results.summary = { totals, areas }; results.checks = checks; results.defects = defects; results.fatal = fatal || null;
  results.shots = shotsTaken;
  results.artifacts = { ...(results.artifacts || {}), externalAttempts, dataDirKept: KEEP ? server?.dataDir : null };
  results.limitations = [
    'All Director productions use the explicit built-in demo writer (provider.kind="mock"); no real model inference or paid API is exercised.',
    'Screenshots are viewport captures at the listed size; they are data artifacts for manual/visual review, not pixel baselines.',
  ];
  writeFile(OUT_JSON, JSON.stringify(results, null, 2)).then(() => {
    console.log(`report: ${OUT_JSON.replace(ROOT, '.')}`);
    process.exitCode = (fatal || totals.fail > 0) ? 1 : 0;
  }).catch(err => { console.error('failed to write report', err); process.exitCode = 1; });
}

main().catch(async err => {
  console.error('FATAL', err);
  try { if (browser) await browser.close(); } catch { /* ignore */ }
  try { await stopServer(); } catch { /* ignore */ }
  process.exit(1);
});
