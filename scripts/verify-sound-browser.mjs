// Real-browser verification of sound cue playback gating and UI controls.
// Spawns a disposable server, then drives Producer, Watch (viewer port),
// Stage and Control room with Chromium. Requires PLAYWRIGHT_MODULE and
// CHROMIUM_PATH (or an installed playwright-core + browser).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { loadPlaywright } from './playwright-module.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = await loadPlaywright();
const host = '127.0.0.1';
async function freePort() {
  const probe = createServer().listen(0, host);
  await once(probe, 'listening');
  const port = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return port;
}
const [PORT, VIEWER_PORT] = await Promise.all([freePort(), freePort()]);
const editor = `http://${host}:${PORT}`, viewer = `http://${host}:${VIEWER_PORT}`;
const data = await mkdtemp(join(tmpdir(), 'sound-browser-'));
const child = spawn(process.execPath, ['server.mjs'], {
  cwd: root,
  env: { ...process.env, DATA_DIR: data, PORT: String(PORT), VIEWER_PORT: String(VIEWER_PORT), HOSTS: host,
    TV_AGENT_PORT: '', ASSETRIZZ_SHA: '', TMPDIR: process.env.TMPDIR || tmpdir() },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverErr = '';
child.stderr.on('data', chunk => { serverErr = (serverErr + chunk).slice(-1500); });
let browser;
const results = {};
try {
  let ready = false;
  child.stdout.on('data', chunk => { if (String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for (let i = 0; !ready && child.exitCode === null && i < 300; i++) await delay(50);
  assert.ok(ready, 'server did not start: ' + serverErr);

  const api = async (path, body) => {
    const res = await fetch(editor + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    assert.ok(res.ok, `${path}: ${JSON.stringify(data)}`);
    return data;
  };
  const network = await api('/api/tv');
  const episode = {
    id: 'sound-browser-ep', title: 'Sound Browser Check', kind: 'comedy', cast: ['Marguerite', 'Theo'],
    lines: [
      { speaker: 0, text: 'The kitchen is open for business.', duration: 3, shot: 'wide' },
      { speaker: 1, text: 'Let us get the plates out.', duration: 3, shot: 'wide' },
    ],
    soundCues: [
      { id: 'bed', kind: 'ambience', label: 'Kitchen tone', start: 0, duration: 6, gain: 0.5, recipe: 'amb_kitchen_room', bus: 'ambience', loop: true, fadeIn: 0.2, fadeOut: 0.3 },
      { id: 'pop', kind: 'sfx', label: 'Cork pop', start: 0.2, duration: 0.5, gain: 1, recipe: 'cork_pop', bus: 'sfx' },
      { id: 'clink', kind: 'sfx', label: 'Plate clink', start: 1.0, duration: 0.5, gain: 1, recipe: 'plate_clink', bus: 'sfx' },
      { id: 'bed2', kind: 'music', label: 'Warm bed', start: 0, duration: 6, gain: 0.4, recipe: 'music_warm_pad', bus: 'music', loop: true },
    ],
  };
  const station = {
    id: 'sound-browser-station', name: 'Sound Check', number: '91', logo: 'SC', accent: '#56efdb', enabled: true,
    start: Date.now(), playlist: ['sound-browser-ep'],
  };
  await api('/api/tv', { revision: network.revision, operations: [{ type: 'episode.save', episode }, { type: 'station.save', station }] });
  // Direct API sanity before driving browsers.
  const status = await api('/api/sound/status');
  assert.equal(status.voice, 'disabled');
  assert.equal(status.cueRecipes, 8);
  const docs = await fetch(editor + '/docs/sound-integration.md');
  assert.equal(docs.status, 200);
  assert.match(await docs.text(), /Sound integration/);

  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--disable-dev-shm-usage', '--no-sandbox', '--autoplay-policy=user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block' });
  await context.addInitScript(() => {
    window.__audio = { created: 0, sources: 0, starts: 0, stops: 0, resumed: 0, contexts: 0 };
    const Orig = window.AudioContext || window.webkitAudioContext;
    if (Orig) {
      class TrackedAudioContext extends Orig {
        constructor(...args) { super(...args); window.__audio.created++; window.__audio.contexts++; }
        createBufferSource() {
          const source = super.createBufferSource();
          const start = source.start.bind(source), stop = source.stop.bind(source);
          window.__audio.sources++;
          source.start = (...a) => { window.__audio.starts++; return start(...a); };
          source.stop = (...a) => { window.__audio.stops++; return stop(...a); };
          return source;
        }
        resume() { window.__audio.resumed++; return super.resume(); }
      }
      window.AudioContext = TrackedAudioContext;
      if (window.webkitAudioContext) window.webkitAudioContext = TrackedAudioContext;
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const issues = [];
  page.on('pageerror', error => issues.push('pageerror: ' + error.message));
  page.on('response', response => { if (response.status() >= 400) issues.push(`${response.status()} ${response.url()}`); });
  const audio = () => page.evaluate(() => ({ ...window.__audio }));
  const waitAudio = async (predicate, label) => {
    for (let i = 0; i < 160; i++) {
      const state = await audio();
      if (predicate(state)) return state;
      await delay(50);
    }
    assert.fail(`${label}: audio state ${JSON.stringify(await audio())}`);
  };

  // --- Producer: sound off by default, no autoplay, toggle on starts cues, recipe apply + save persist.
  await page.goto(`${editor}/produce.html?episodeId=${episode.id}`);
  await page.locator('main:not([hidden])').waitFor();
  assert.equal(await page.locator('#soundToggle').innerText(), 'Sound off');
  assert.equal(await page.locator('#soundToggle').getAttribute('aria-pressed'), 'false');
  await page.locator('#soundCues .row').nth(3).waitFor();
  assert.equal(await page.locator('#soundCues .row').count(), 4);
  assert.equal((await audio()).created, 0, 'AudioContext must not be created before a gesture');
  await page.locator('#play').click();
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 0.25);
  assert.equal((await audio()).created, 0, 'preview with Sound off must stay silent');
  await page.locator('#play').click();
  const producerBefore = await audio();
  await page.locator('#soundToggle').click();
  assert.equal(await page.locator('#soundToggle').innerText(), 'Sound on');
  // Paused preview: toggling Sound on must not create a context or autoplay until Play is pressed.
  assert.equal((await audio()).created, 0, 'Sound on while paused must not autoplay');
  await page.locator('#play').click();
  const producerPlaying = await waitAudio(s => s.created >= 1 && s.starts >= 1, 'producer playing with sound on');
  const producerOn = producerPlaying;
  await page.locator('#play').click();
  const producerPaused = await waitAudio(s => s.stops > producerPlaying.stops, 'producer pause should stop cue voices');
  results.producer = { before: producerBefore, afterToggle: producerOn, playing: producerPlaying, paused: producerPaused };
  // Apply a cue recipe through the UI, save, reload and confirm the cues persisted.
  await page.locator('#soundRecipe').selectOption('commercial_break');
  await page.locator('#soundApply').click();
  await page.waitForFunction(() => document.querySelectorAll('#soundCues .row').length === 14);
  assert.match(await page.locator('#soundStatus').innerText(), /Added 10 cues/);
  await page.locator('#save').click();
  await page.locator('#status').filter({ hasText: 'Saved' }).waitFor();
  await page.reload();
  await page.locator('main:not([hidden])').waitFor();
  await page.locator('#episode').selectOption(episode.id);
  await page.waitForFunction(() => document.querySelectorAll('#soundCues .row').length === 14);
  const savedEpisode = (await api('/api/tv')).episodes.find(e => e.id === episode.id);
  assert.equal(savedEpisode.soundCues.length, 14);
  assert.ok(savedEpisode.soundCues.every(c => c.id && c.recipe && typeof c.start === 'number'));
  const docsHref = await page.locator('.soundLinks a').first().getAttribute('href');
  assert.equal(docsHref, '/docs/sound-integration.md');
  results.producerSavedCues = savedEpisode.soundCues.length;

  // --- Watch (viewer port): Sound off by default; toggle creates context and starts cues.
  const viewerPage = await context.newPage();
  viewerPage.setDefaultTimeout(20000);
  viewerPage.on('pageerror', error => issues.push('viewer pageerror: ' + error.message));
  viewerPage.on('response', response => { if (response.status() >= 400) issues.push(`viewer ${response.status()} ${response.url()}`); });
  await viewerPage.goto(viewer + '/');
  await viewerPage.locator('#info').waitFor();
  await viewerPage.locator('.tune').filter({ hasText: station.name }).click();
  await viewerPage.locator('#title').filter({ hasText: episode.title }).waitFor();
  assert.equal(await viewerPage.locator('#audioToggle').innerText(), 'Sound off');
  const viewerAudio = () => viewerPage.evaluate(() => ({ ...window.__audio }));
  assert.equal((await viewerAudio()).created, 0, 'viewer must not create AudioContext before gesture');
  await delay(350);
  assert.equal((await viewerAudio()).created, 0, 'viewer must not autoplay sound');
  await viewerPage.locator('#audioToggle').click();
  let viewerOn = null;
  for (let i = 0; i < 160; i++) {
    viewerOn = await viewerAudio();
    if (viewerOn.created >= 1 && viewerOn.starts >= 1) break;
    await delay(50);
  }
  assert.ok(viewerOn.created >= 1 && viewerOn.starts >= 1, `viewer cue playback did not start: ${JSON.stringify(viewerOn)}`);
  assert.equal(await viewerPage.locator('#audioToggle').getAttribute('aria-pressed'), 'true');
  results.watch = viewerOn;
  await viewerPage.close();

  // --- Stage: sound off by default; no context on Play; toggle on starts cues while playing.
  await page.goto(`${editor}/stage.html?episodeId=${episode.id}`);
  await page.locator('main:not([inert])').waitFor();
  assert.equal(await page.locator('#soundToggle').innerText(), 'Sound off');
  assert.equal(await page.locator('#soundToggle').getAttribute('aria-pressed'), 'false');
  const stageBaseline = await audio();
  await page.locator('#play').click();
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 0.2);
  assert.equal((await audio()).created, 0, 'Stage preview with Sound off must stay silent');
  await page.locator('#soundToggle').click();
  const stageOn = await waitAudio(s => s.created >= 1 && s.starts >= 1, 'stage sound on while playing');
  await page.locator('#play').click(); // pause
  await waitAudio(s => s.stops > stageOn.stops, 'stage pause should stop cue voices');
  results.stage = { baseline: stageBaseline, playing: stageOn };
  await page.close();

  // --- Control room Sound tab: library status, cue recipe preview and existing voice-off controls intact.
  const control = await context.newPage();
  control.setDefaultTimeout(20000);
  control.on('pageerror', error => issues.push('control pageerror: ' + error.message));
  control.on('response', response => { if (response.status() >= 400) issues.push(`control ${response.status()} ${response.url()}`); });
  await control.goto(editor + '/control.html#sound');
  await control.locator('#sound [name=source]').waitFor();
  assert.equal(await control.locator('#sound [name=source]').inputValue(), 'disabled');
  await control.locator('[data-proc-status]').filter({ hasText: 'procedural recipes' }).waitFor();
  const procText = await control.locator('[data-proc-status]').innerText();
  assert.match(procText, /118 procedural recipes · 8 cue packs .* voice disabled/);
  await control.locator('[name=previewRecipe]').click();
  assert.match(await control.locator('[data-cue-audio]').getAttribute('src'), /\/api\/sound\/preview\/.+\.wav$/);
  const previewUrl = new URL(await control.locator('[data-cue-audio]').getAttribute('src'), editor).href;
  results.controlPreviewUrl = previewUrl;
  const previewRes = await control.request.get(previewUrl);
  assert.equal(previewRes.status(), 200);
  assert.equal(previewRes.headers()['content-type'], 'audio/wav');
  results.control = { procText, previewUrl };
  await control.close();

  assert.deepEqual(issues, [], 'browser issues: ' + issues.join(' | '));
  console.log(JSON.stringify({ ok: true, results, issues }, null, 2));
} catch (error) {
  console.error('verify-sound-browser failed:', error.message);
  console.error('results so far:', JSON.stringify(results));
  if (serverErr) console.error('server stderr tail:', serverErr);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (child.exitCode === null) { const exit = once(child, 'exit'); child.kill(); await exit; }
  await rm(data, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
