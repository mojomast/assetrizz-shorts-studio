// Browser acceptance for the guided Director: create/edit an episode in
// Producer, switch all six modes, walk a Teach-me guide with the coach overlay
// on Coverage, verify lock protection, preview/apply/undo camera + acting,
// create/undo a styled new episode, analyze state-derived suggestions, and
// capture screenshots at 1366x768 and 1024x768 under cache/experience.
// Run with TMPDIR, PLAYWRIGHT_MODULE and CHROMIUM_PATH set.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { loadPlaywright } from './playwright-module.mjs';

const playwright = await loadPlaywright();
const chromium = playwright.chromium || playwright.default?.chromium;
if (!chromium) throw new Error('Playwright chromium launcher unavailable; check PLAYWRIGHT_MODULE.');
const host = '127.0.0.1';
const probe = createServer().listen(0, host);
await once(probe, 'listening');
const port = probe.address().port;
probe.close();
await once(probe, 'close');
const base = `http://${host}:${port}`;
const tempRoot = process.env.TMPDIR ? resolve(process.env.TMPDIR) : tmpdir();
await mkdir(tempRoot, { recursive: true });
const dataDir = await mkdtemp(join(tempRoot, 'accept-director-'));
const shotsDir = resolve('cache', 'experience');
await mkdir(shotsDir, { recursive: true });
const server = spawn(process.execPath, ['server.mjs'], {
  env: { ...process.env, DATA_DIR: dataDir, PORT: String(port), VIEWER_PORT: '', HOSTS: host, TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
const stopped = once(server, 'exit');
let stderr = '';
server.stderr.on('data', chunk => { stderr += String(chunk); });
process.on('exit', () => server.kill());
let browser;

async function api(path, body) {
  const res = await fetch(base + '/api' + path, body !== undefined
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(data).slice(0, 300)}`);
  return data;
}

try {
  let ready = false;
  server.stdout.on('data', chunk => { if (String(chunk).includes(`listening on ${host}:${port}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 300; i++) await delay(50);
  assert(ready, `Disposable server failed to start: ${stderr.slice(0, 500)}`);
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const desktop = { width: 1366, height: 768 };
  const compact = { width: 1024, height: 768 };
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: 'block' });
  page.setDefaultTimeout(30000);
  const issues = [];
  const issue = message => { issues.push(message); console.error('ISSUE:', message); };
  page.on('pageerror', error => issue('pageerror: ' + error.stack));
  page.on('console', message => { if (message.type() === 'error') issue('console: ' + message.text()); });
  page.on('response', response => { if (response.status() >= 400) issue(`${response.status()} ${response.url()}`); });
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    issue(`Blocked external ${req.method()} ${req.url()}`);
    return route.abort();
  });
  const $ = selector => page.locator(selector);
  const shot = async name => { await page.screenshot({ path: join(shotsDir, name + '.png') }); console.log('Screenshot', `cache/experience/${name}.png`); };
  const status = () => $('#director-status').innerText();
  async function waitStatus(pattern) { await page.waitForFunction(p => new RegExp(p).test(document.getElementById('director-status')?.textContent || ''), pattern.source, { timeout: 30000 }).catch(async () => { throw new Error(`Status did not match ${pattern}: ${await status()}`); }); }
  async function setMode(mode) {
    await page.locator(`#mode-${mode}`).check();
    assert.equal(await page.locator(`#mode-${mode}`).isChecked(), true, `mode ${mode} checked`);
  }
  async function noOverflow(label, size) {
    await page.setViewportSize(size);
    await delay(120);
    const info = await page.evaluate(() => {
      const vw = window.innerWidth;
      const offenders = [];
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.visibility === 'hidden' || style.display === 'none' || el.classList.contains('skip')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        let p = el.parentElement; let clipped = false;
        while (p && p !== document.body) { const ps = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(ps.overflowX)) { clipped = true; break; } p = p.parentElement; }
        if (clipped) continue;
        if (rect.right > vw + 1 || rect.left < -1) offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} right=${Math.round(rect.right)}`);
      }
      return { scrollWidth: document.documentElement.scrollWidth, vw, offenders: offenders.slice(0, 8) };
    });
    assert(info.scrollWidth <= info.vw, `${label} at ${size.width}px: document scrollWidth ${info.scrollWidth} > ${info.vw}; offenders: ${info.offenders.join(', ')}`);
    assert.deepEqual(info.offenders, [], `${label} at ${size.width}px overflows horizontally`);
  }

  // 1. Create and edit an episode through Producer (human path).
  await page.goto(base + '/produce.html');
  await $('#new').waitFor();
  await $('#new').click();
  await $('#recipe').selectOption({ index: 0 });
  await $('#beats li').first().waitFor();
  await $('#create').click();
  const title = 'Director Acceptance: Harbor Canteen';
  await $('#title').fill(title);
  await $('#lines article:first-child textarea').fill('Welcome to the Director acceptance test at the harbor canteen.');
  await $('#save').click();
  await $('#status').filter({ hasText: 'Saved' }).waitFor();
  const episodeId = await $('#episode').inputValue();
  assert.ok(episodeId, 'episode created');
  assert.equal(await $('#directorLink').getAttribute('href'), `/director.html?episodeId=${encodeURIComponent(episodeId)}`);
  assert(await $('#renderLink').isVisible(), 'Producer mentions render');
  assert(await $('#soundLink').isVisible(), 'Producer mentions sound');
  console.log('Producer create/edit/save passed; Director link', episodeId);

  // 2. Open Director from Producer.
  await $('#directorLink').click();
  await page.waitForURL(/\/director\.html\?episodeId=/);
  await $('#director-status').filter({ hasText: 'Ready.' }).waitFor();
  assert.equal(await $('#director-episode').inputValue(), episodeId);
  await page.waitForFunction(() => document.querySelectorAll('#mode-options input[type=radio]').length === 6);
  assert.equal(await page.locator('input[name="director-mode"]').count(), 6);
  assert.equal(await $('#mode-teach').isChecked(), true, 'default mode is Teach me');

  // 3. Mode switching by click and keyboard; each mode explains itself.
  const modeChecks = [
    ['teach', 'Teach me'], ['suggest', 'read-only'], ['preview', 'reversible proposed operation batch'], ['assist', 'explicitly requested bounded action'],
    ['co-direct', 'only permitted areas'], ['autopilot', 'Hands off to the showrunner'],
  ];
  for (const [mode, phrase] of modeChecks) {
    await setMode(mode);
    const help = (await $('#mode-help').innerText()).toLowerCase();
    assert.ok(help.includes(phrase.toLowerCase()), `mode ${mode} help mentions "${phrase}" (got: ${help.slice(0, 120)})`);
  }
  await page.locator('#mode-teach').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('input[name="director-mode"]:checked').inputValue(), 'suggest', 'arrow keys move the mode radio group');
  await page.locator('#mode-suggest').focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('input[name="director-mode"]:checked').inputValue(), 'teach', 'left arrow returns to Teach me');
  console.log('Mode switching (click + keyboard) passed');

  // 4. Teach-me guide with progress, coach overlay on Coverage, dismiss and restart.
  await setMode('teach');
  await $('#guide-select').selectOption('camera');
  await $('[data-testid="plan-summary"]').waitFor();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="teach-step"]').length === 5);
  assert.match(await $('[data-testid="guide-step"] h3').innerText(), /Choose a coverage strategy/);
  assert.match(await $('[data-testid="guide-progress-label"]').innerText(), /^0\/5/);
  await $('#guide-next').click();
  assert.match(await $('[data-testid="guide-progress-label"]').innerText(), /^1\/5/);
  assert.match(await $('[data-testid="guide-step"] h3').innerText(), /Protect authorial shots/);
  await shot('director-teach-1366');
  await $('#guide-open').click();
  await page.waitForURL(/\/coverage\.html\?.*coach=camera%3A1|coach=camera:1/);
  await $('.coach-callout').waitFor();
  await page.waitForSelector('[data-coach-target="true"]');
  assert.equal(await page.locator('[data-coach-target="true"]').getAttribute('id'), 'preserve');
  assert.match(await $('.coach-callout h2').innerText(), /Protect authorial shots/);
  assert.equal(await $('#preserve').isChecked(), false, 'coach only highlights and never edits controls');
  await shot('guide-coach-coverage-1366');
  await $('.coach-callout button.coach-primary').click();
  await page.waitForFunction(() => document.querySelector('.coach-callout h2')?.textContent.includes('Review the storyboard'));
  await page.waitForFunction(() => document.querySelector('[data-coach-target="true"]')?.id === 'board');
  await $('.coach-callout a.coach-back').click();
  await page.waitForURL(/\/director\.html\?guide=camera&mode=teach/);
  await $('#director-status').filter({ hasText: 'Ready.' }).waitFor();
  assert.equal(await $('#guide-select').inputValue(), 'camera');
  assert.match(await $('[data-testid="guide-progress-label"]').innerText(), /^2\/5/);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid="teach-step"]').length === 5);
  assert.equal(await page.locator('[data-testid="teach-step"]').count(), 5);
  await $('#guide-dismiss').click();
  assert.equal(await $('#guide-dismissed').isVisible(), true);
  assert.match(await $('[data-testid="guide-progress-label"]').innerText(), /dismissed/);
  await $('#guide-restart').click();
  assert.equal(await $('#guide-dismissed').isVisible(), false);
  assert.match(await $('[data-testid="guide-progress-label"]').innerText(), /^0\/5/);
  console.log('Teach-me guide, coach overlay, progress/dismiss/restart passed');

  // 5. Lock protection: a locked camera track blocks the camera plan in the UI.
  let net = await api('/tv');
  let idx = await api('/tv/revisions', { kind: 'episode', id: episodeId, revision: net.revision, action: 'lock', track: 'camera' });
  assert.equal(idx.locks.some(l => l.id === episodeId && l.track === 'camera'), true);
  await $('#director-refresh').click();
  await waitStatus(/Reloaded network at revision/);
  await setMode('preview');
  await $('#director-scope').selectOption('episode');
  await $('[data-testid="intent"]').fill('Improve the camera work without changing the script');
  await $('[data-testid="plan"]').click();
  await $('[data-testid="plan-summary"]').waitFor();
  await page.waitForFunction(() => document.querySelector('[data-testid="plan-summary"]')?.textContent.includes('camera.improve') || document.body.textContent.includes('Intent: camera.improve'));
  assert.equal(await $('[data-testid="apply"]').isDisabled(), true, 'apply disabled while the camera track is locked');
  assert.match(await $('[data-testid="validation-errors"]').innerText(), /Blocked by lock: camera locked/);
  assert.match(await $('#context-locks').innerText(), /camera locked/);
  await page.waitForFunction(() => /camera locked/i.test(document.querySelector('#plan-result')?.textContent || ''));
  console.log('Locked-track protection in UI passed');
  idx = await api('/tv/revisions', { kind: 'episode', id: episodeId, revision: idx.revision, action: 'unlock', track: 'camera' });
  await $('#director-refresh').click();
  await waitStatus(/Reloaded network at revision/);

  // 6. Preview camera improvement with diff, storyboard and frame preview; network unchanged until Apply.
  const beforeEpisode = (await api('/tv')).episodes.find(e => e.id === episodeId);
  const revBefore = (await api('/tv')).revision;
  await $('[data-testid="plan"]').click();
  await $('[data-testid="plan-summary"]').waitFor();
  await page.waitForFunction(() => /Ready to apply/.test(document.querySelector('[data-testid="plan-status"]')?.textContent || ''));
  assert.equal(await $('[data-testid="apply"]').isEnabled(), true);
  assert.ok(await page.locator('[data-testid="diff-change"]').count() > 3, 'diff lists concrete changes');
  assert.ok(await page.locator('.sb-card').count() >= 1, 'storyboard cards rendered');
  await $('[data-testid="frame-preview"] img').first().waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="frame-preview"] img')].some(img => img.complete && img.naturalWidth > 0));
  const revAfterPlan = (await api('/tv')).revision;
  assert.equal(revAfterPlan, revBefore, 'planning/preview wrote nothing');
  assert.deepEqual((await api('/tv')).episodes.find(e => e.id === episodeId).lines, beforeEpisode.lines, 'episode untouched by preview');
  await noOverflow('Director preview (1366)', desktop);
  await shot('director-preview-1366');
  await $('[data-testid="apply"]').click();
  await $('[data-testid="applied-box"]').waitFor();
  await waitStatus(/Applied \d+ change/);
  const afterApplyNet = await api('/tv');
  assert.equal(afterApplyNet.revision, revBefore + 1, 'apply advanced the network revision once');
  const afterApply = afterApplyNet.episodes.find(e => e.id === episodeId);
  assert.notDeepEqual(afterApply.lines, beforeEpisode.lines, 'camera apply changed the episode');
  assert.equal(afterApply.lines[0].text, beforeEpisode.lines[0].text, 'script text preserved');
  assert.equal(afterApply.lines[0].duration, beforeEpisode.lines[0].duration, 'timing preserved');
  await shot('director-applied-1366');
  await page.waitForFunction(() => !document.getElementById('director-undo')?.disabled);
  await $('[data-testid="undo"]').click();
  await waitStatus(/Undone at revision/);
  const afterUndoNet = await api('/tv');
  assert.equal(afterUndoNet.revision, revBefore + 2, 'undo advanced the revision as a new checked write');
  assert.deepEqual(afterUndoNet.episodes.find(e => e.id === episodeId).lines, beforeEpisode.lines, 'undo restored the episode snapshot');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="proposal-item"]')].some(el => el.dataset.status === 'undone'));
  console.log('Preview → Apply → Undo camera flow passed');

  // 7. Assist acting request + apply + undo; check 1024x768 layout.
  await setMode('assist');
  await $('#director-scope').selectOption('episode');
  await $('[data-testid="intent"]').fill('Make this character look more impatient');
  await $('[data-testid="plan"]').click();
  await page.waitForFunction(() => /Ready to apply/.test(document.querySelector('[data-testid="plan-status"]')?.textContent || ''));
  assert.match(await $('[data-testid="plan-summary"]').innerText(), /acting\.impatient/);
  assert.ok(await page.locator('[data-testid="diff-change"][data-track="acting"]').count() >= 1);
  assert.ok(await page.locator('[data-testid="performance"]').count() === 1);
  await noOverflow('Director assist plan (1024)', compact);
  await shot('director-assist-1024');
  await $('[data-testid="apply"]').click();
  await $('[data-testid="applied-box"]').waitFor();
  await waitStatus(/Applied \d+ change/);
  const acted = (await api('/tv')).episodes.find(e => e.id === episodeId);
  assert.equal(acted.lines[0].acting?.emotion, 'impatient', 'acting emotion landed on line 1');
  await page.waitForFunction(() => !document.getElementById('director-undo')?.disabled);
  await $('[data-testid="undo"]').click();
  await waitStatus(/Undone at revision/);
  assert.deepEqual((await api('/tv')).episodes.find(e => e.id === episodeId).lines, beforeEpisode.lines, 'acting undo restored lines');
  console.log('Assist acting apply/undo passed');

  // 8. Suggest mode: state-derived analysis and preview hand-off.
  await setMode('suggest');
  await $('[data-testid="intent"]').fill('');
  await $('[data-testid="analyze"]').click();
  await page.waitForFunction(() => /Analysis ready/.test(document.getElementById('director-status')?.textContent || ''));
  const suggestionCount = await page.locator('[data-testid="suggestion"]').count();
  assert.ok(suggestionCount >= 4, `expected several suggestions, got ${suggestionCount}`);
  const firstReasons = await page.locator('[data-testid="suggestion"]').allInnerTexts();
  assert.ok(firstReasons.join(' ').includes('pier') || firstReasons.join(' ').includes('line'), 'suggestion evidence mentions real episode details');
  assert.equal(await page.locator('[data-testid="apply"]').count(), 0, 'analysis has no Apply button');
  await shot('director-suggest-1366');
  // Analyze a different episode to prove the evidence is state-derived, not static text.
  const stageEpisode = (await api('/tv')).episodes.find(e => e.id !== episodeId);
  assert.ok(stageEpisode, 'network has other seeded episodes');
  await $('#director-episode').selectOption(stageEpisode.id);
  await page.waitForFunction(title => document.getElementById('context-facts')?.textContent.startsWith(title), stageEpisode.title);
  await $('[data-testid="analyze"]').click();
  await page.waitForFunction(() => /Analysis ready/.test(document.getElementById('director-status')?.textContent || ''));
  const secondReasons = await page.locator('[data-testid="suggestion"]').allInnerTexts();
  assert.notDeepEqual(secondReasons, firstReasons, 'suggestions differ for a different episode');
  assert.ok(secondReasons.join(' ').includes('lines=') && (secondReasons.join(' ').includes(stageEpisode.lines[0].duration + 's') || secondReasons.join(' ').includes('Scene') || /scene|Scene/.test(secondReasons.join(' '))), 'suggestions for the second episode cite its own stats/scenes');
  // Open a suggestion in Preview.
  const previewBtn = page.locator('[data-testid="preview-suggestion"]').first();
  await previewBtn.click();
  await page.waitForFunction(() => document.getElementById('mode-preview')?.checked === true);
  await page.waitForFunction(() => /Ready to apply|Needs attention/.test(document.querySelector('[data-testid="plan-status"]')?.textContent || ''));
  assert.equal(await page.locator('[data-testid="apply"]').count(), 1);
  await $('[data-testid="discard"]').click();
  await waitStatus(/discarded/i);
  console.log('Suggest analysis (state-derived evidence) and Preview hand-off passed');

  // 9. Create a new restaurant with the same visual style, apply, then undo.
  await $('#director-episode').selectOption(episodeId);
  await setMode('co-direct');
  await $('#director-scope').selectOption('episode');
  const beforeCount = (await api('/tv')).episodes.length;
  await $('[data-testid="intent"]').fill('Create a new restaurant with the same visual style');
  await $('[data-testid="plan"]').click();
  await page.waitForFunction(() => /Ready to apply/.test(document.querySelector('[data-testid="plan-status"]')?.textContent || ''));
  assert.match(await $('[data-testid="plan-summary"]').innerText(), /scene\.new-restaurant/);
  const newPreview = await $('[data-testid="new-episode"]').innerText();
  assert.match(newPreview, /New restaurant/);
  assert.match(newPreview, /restaurant/);
  await noOverflow('Director new episode (1024)', compact);
  await shot('director-restaurant-1024');
  await $('[data-testid="apply"]').click();
  await $('[data-testid="applied-box"]').waitFor();
  await waitStatus(/Created episode/);
  let createdNet = await api('/tv');
  assert.equal(createdNet.episodes.length, beforeCount + 1, 'new episode added');
  const created = createdNet.episodes.find(e => !beforeEpisode || e.id !== episodeId && /New restaurant/.test(e.title) && e.id.startsWith('ep-restaurant-'));
  assert.ok(created, 'restaurant episode exists with a fresh id');
  assert.equal(created.stage.scenes.some(s => s.location === 'restaurant'), true, 'new scene uses the restaurant location');
  await page.waitForFunction(() => [...document.querySelectorAll('#director-episode option')].some(o => /New restaurant/.test(o.textContent)));
  await page.waitForFunction(() => !document.getElementById('director-undo')?.disabled);
  await $('[data-testid="undo"]').click();
  await waitStatus(/removed ep-restaurant-/);
  createdNet = await api('/tv');
  assert.equal(createdNet.episodes.length, beforeCount, 'undo removed the created episode');
  assert.equal(createdNet.episodes.some(e => e.id === created.id), false);
  console.log('Restaurant style copy + apply + undo passed');

  // 10. Proposal list, 1366 and 1024 screenshots after re-planning camera.
  await setMode('preview');
  await $('[data-testid="intent"]').fill('Improve the camera work without changing the script');
  await $('[data-testid="plan"]').click();
  await page.waitForFunction(() => /Ready to apply/.test(document.querySelector('[data-testid="plan-status"]')?.textContent || ''));
  assert.ok(await page.locator('[data-testid="proposal-item"]').count() >= 4, 'session proposal list populated');
  const countBeforeView = await page.locator('[data-testid="proposal-item"]').count();
  await page.locator('[data-testid="proposal-item"]').filter({ hasText: 'Character performance' }).first().locator('[data-testid="view-proposal"]').click();
  assert.match(await $('[data-testid="plan-result"]').innerText(), /acting\.impatient/);
  await page.locator('[data-testid="proposal-item"]').first().locator('[data-testid="view-proposal"]').click();
  assert.equal(await page.locator('[data-testid="proposal-item"]').count(), countBeforeView);
  await noOverflow('Director full plan (1366)', desktop);
  await shot('director-1366');
  await noOverflow('Director full plan (1024)', compact);
  await shot('director-1024');
  await page.setViewportSize(desktop);

  // 11. Control room link + coach overlay on the render guide.
  await page.goto(`${base}/control.html?episodeId=${encodeURIComponent(episodeId)}`);
  await page.waitForFunction(() => document.getElementById('directorLink')?.getAttribute('href')?.includes('/director.html?episodeId='));
  assert.ok(await $('#directorLink').isVisible(), 'Control room has a visible Director link');
  await page.goto(`${base}/control.html?episodeId=${encodeURIComponent(episodeId)}&coach=render:3#output`);
  await $('.coach-callout').waitFor();
  await page.waitForFunction(() => document.querySelector('[data-coach-target="true"]')?.id === 'export');
  assert.match(await $('.coach-callout h2').innerText(), /Render MP4/);
  await shot('guide-coach-control-1366');
  console.log('Control room Director link and coach overlay passed');

  assert.deepEqual(issues, [], 'browser issues: ' + issues.join(' | '));
  console.log('Director acceptance passed: mode switching, Teach guide, lock protection, preview frames, apply/undo, suggest, restaurant create/undo, viewports.');
} finally {
  server.kill();
  await stopped.catch(() => {});
  await browser?.close().catch(() => {});
  await rm(dataDir, { recursive: true, force: true });
}
