// Browser acceptance for the Observatory. Runs against the mock live server by
// default, or against a running studio with OBSERVATORY_URL.
//   PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROMIUM_PATH=/usr/bin/google-chrome node scripts/accept-observatory.mjs
// Screenshots and report.json go to cache/observatory (gitignored) or OUT_DIR.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { loadPlaywright } from './playwright-module.mjs';
import { startLiveMockServer } from '../tests/fixtures/swarm-live-mock.mjs';

const out = resolve(process.env.OUT_DIR || 'cache/observatory'); await mkdir(out, { recursive: true });
const external = process.env.OBSERVATORY_URL;
const mock = external ? null : await startLiveMockServer({ speed: Number(process.env.SPEED || 1) });
const base = external || mock.url;
const pw = await loadPlaywright(), chromium = pw.chromium || pw.default.chromium;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const report = [], problems = [];
const pass = name => { report.push(name); console.log(`  ok  ${name}`); };
const LONG = 120000;
let page;
async function open(width, height) {
  page = await browser.newPage({ viewport: { width, height } }); page.setDefaultTimeout(20000);
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => { if (message.type() === 'error') problems.push(`${message.text()} ${message.location().url || ''}`); });
}
const state = () => page.evaluate(() => window.__observatory.state);
const live = () => page.evaluate(() => window.__observatory.live);
const until = (fn, arg, timeout = LONG) => page.waitForFunction(fn, arg, { timeout });
const shot = name => page.screenshot({ path: join(out, `${name}.png`) });
const start = async (brief, { provider = 'demo' } = {}) => {
  await page.goto(`${base}/observatory.html`); await until(() => window.__observatory);
  if (!await page.isVisible('#obsStart')) await page.click('#obsNewBtn');
  await page.fill('#obsBriefInput', brief); await page.check(`[name=obsProviderChoice][value=${provider}]`); await page.click('#obsStartBtn');
  await page.waitForSelector('#obsDesk:not([hidden])');
};
const settled = () => until(() => { const r = window.__observatory.state.receipts.at(-1); return r && r.state !== 'sending'; }, null, 20000);

try {
  await open(1440, 900);
  await start('A comedy in a harbour diner where Mara, Jo and Pim lose the lantern that guides the boats.');
  assert.match(await page.textContent('#obsProvider'), /Demo/); pass('starts a build and labels it as a demo');

  await until(() => window.__observatory.state.frames > 5 && window.__observatory.state.playing);
  assert.equal((await state()).problem, '');
  const ink = await page.evaluate(() => { const c = document.querySelector('#obsCanvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, seen = new Set(); for (let i = 0; i < d.length; i += 997 * 4) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return seen.size; });
  assert.ok(ink > 20, 'the canvas holds a real picture'); assert.equal((await live()).status, 'running'); pass('plays the partial episode while the build runs');
  await shot('1-watching');
  await until(() => document.querySelectorAll('.obs-frame-picture canvas').length > 0); pass('film strip shows drawn thumbnails');
  await until(() => document.querySelectorAll('.obs-run').length > 5); pass('lanes show journal work');

  // Edit one line while other specialists are working.
  await page.locator('.obs-frame-button').nth(1).click();
  assert.equal((await state()).follow, false); assert.match(await page.textContent('#obsFollowBtn'), /Return/); pass('picking a scene leaves follow mode');
  await page.locator('.obs-line-text').first().click();
  const area = page.locator('.obs-line-input:visible').first();
  await area.fill('We are out of matches, and I am not taking questions'); const time = (await state()).time;
  const cursor = (await live()).cursor;
  await until(c => window.__observatory.live.cursor > c + 3 || window.__observatory.live.status === 'completed', cursor);
  await page.waitForTimeout(1200);
  assert.equal(await area.inputValue(), 'We are out of matches, and I am not taking questions');
  assert.ok(await area.evaluate(node => node === document.activeElement)); assert.ok(Math.abs((await state()).time - time) < 3, 'playhead stays on the line');
  pass('typing keeps its focus, its text and the playhead through live updates');
  await shot('2-typing');
  await page.keyboard.press('Enter'); await settled();
  const receipt = (await state()).receipts.at(-1); assert.equal(receipt.state, 'saved');
  const now = await live(); assert.equal(now.scenes[1].lines[0].text, 'We are out of matches, and I am not taking questions');
  assert.ok(receipt.ids.length < now.tasks.length / 2, 'only part of the floor reran'); assert.match(await page.textContent('#obsReceipt'), /Line saved in scene 2/);
  pass(`inline edit saved during the run; ${receipt.again.length} of ${now.tasks.length} tasks reran, ${receipt.kept} others kept going`);
  await until(() => document.querySelector('#obsCanvas') && window.__observatory.state.episodeRev >= window.__observatory.live.episodeRev, null, 20000);
  await shot('3-saved');

  await page.locator('#obsTabScene').focus();
  await page.locator('.obs-line-text').first().click(); await page.keyboard.type('xx'); await page.keyboard.press('Escape');
  assert.equal(await page.locator('.obs-line-text').first().textContent(), 'We are out of matches, and I am not taking questions'); pass('Esc cancels an edit');

  await page.keyboard.press('u'); await settled();
  await until(() => window.__observatory.live.scenes[1].lines[0].text !== 'We are out of matches, and I am not taking questions', null, 20000); pass('U undoes the change');

  await page.keyboard.press('l'); await until(() => window.__observatory.live.scenes[1].locked, null, 20000);
  assert.ok(await page.locator('.obs-line-text').first().isDisabled());
  const refused = await page.evaluate(async () => { const l = window.__observatory.live; const r = await fetch(`/api/swarm/productions/${l.productionId}/control`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'edit_line', sceneId: l.scenes[1].sceneId, lineId: l.scenes[1].lines[0].lineId, text: 'no' }) }); return r.status; });
  assert.equal(refused, 409); problems.splice(0, problems.length, ...problems.filter(p => !/409/.test(p)));
  await page.locator('#obsLockSceneBtn').click(); await until(() => !window.__observatory.live.scenes[1].locked, null, 20000); pass('L locks a scene, edits are refused, unlock restores them');

  // A server refusal keeps the words and says why.
  await page.route('**/control', route => route.fulfill({ status: 409, contentType: 'application/json', body: '{"error":"Scene 2 is locked. Unlock it to make changes."}' }), { times: 1 });
  await page.locator('.obs-line-text').first().click(); await page.locator('.obs-line-input:visible').first().fill('Keep these words'); await page.keyboard.press('Enter');
  await page.waitForSelector('.obs-line-error:visible'); assert.match(await page.textContent('.obs-line-error:visible'), /locked/);
  assert.equal(await page.locator('.obs-line-input:visible').first().inputValue(), 'Keep these words'); problems.splice(0, problems.length, ...problems.filter(p => !/409/.test(p)));
  await page.locator('.obs-line-input:visible').first().press('Escape'); pass('a refused edit rolls back, explains itself and keeps the typed words');

  await page.keyboard.press('/'); assert.ok(await page.locator('#obsCommandInput').evaluate(n => n === document.activeElement)); await page.keyboard.press('Escape');
  await page.locator('h1').click(); await page.keyboard.press('?'); assert.ok(await page.isVisible('#obsHelp')); await page.click('#obsHelpClose'); pass('keyboard: / opens the note bar and ? lists the keys');

  // Drop the stream, edit during the gap, come back without losing or repeating events.
  if (mock) mock.refuseStreams(true); else { await page.route('**/events?*', route => route.abort()); await page.evaluate(() => window.__observatory.dropStream()); }
  await until(() => !window.__observatory.state.streamOk, null, 20000); await page.waitForSelector('#obsBanner:not([hidden])');
  await page.waitForTimeout(1500); if (mock) mock.refuseStreams(false); else await page.unroute('**/events?*');
  await until(() => window.__observatory.state.streamOk, null, 30000); problems.splice(0, problems.length, ...problems.filter(p => !/503|ERR_FAILED|ERR_INCOMPLETE|ERR_CONNECTION|ERR_EMPTY/.test(p))); pass('reconnects after the live feed drops and says so meanwhile');

  // Overlay: preview first, then save.
  await page.click('#obsAddCueBtn'); await page.waitForSelector('.obs-cue-form:not([hidden])'); await page.locator('.obs-cue-form input').first().fill('NO MATCHES'); await page.waitForSelector('#obsPreviewTag:not([hidden])');
  await shot('4-overlay'); const cues = (await live()).scenes[1].cues.length;
  await page.click('.obs-cue-form [type=submit]'); await until(n => window.__observatory.live.scenes[1].cues.length > n, cues, 20000); pass('adds an overlay with a preview before saving');

  await page.click('#obsFollowBtn').catch(() => {});
  await until(() => window.__observatory.live.status === 'completed'); await page.waitForTimeout(600);
  await page.click('#obsTabFloor'); await page.waitForSelector('#obsFinish:not([hidden])'); await shot('5-finished');
  await page.click('#obsSaveEpisode'); await page.waitForSelector('#obsFinish a[href*="produce.html"]'); pass('finish panel saves the episode and links to editors that open it');
  await page.click('#obsPlayBtn'); await page.selectOption('#obsReplaySpeed', '12'); await until(() => document.querySelectorAll('.obs-frame[data-picture="empty"]').length === 0); await shot('6-replay');
  await page.click('#obsReplayExit'); assert.equal((await state()).replay, false); pass('replays the recorded build');

  await page.locator('#obsAdvanced summary').click(); await page.waitForSelector('#obsEventTable tbody tr'); assert.match(await page.getAttribute('#obsReportBtn', 'href'), /report\?download=1/);
  await page.click('#ccLaunchBtn'); await page.waitForSelector('#ccDrawer:not([hidden])'); await page.click('#ccCloseBtn'); pass('advanced area keeps the journal, report and creative controls');

  await start('Another diner story with a real model.', { provider: 'live' });
  if (mock || (await live()).provider.fallbackReason) { await page.waitForSelector('#obsFallback:not([hidden])'); assert.match(await page.textContent('#obsFallback'), /demo build/i); await shot('7-fallback'); pass('a fall back from live to demo is announced with the reason'); }
  await page.close();

  await open(390, 844); await start('A small story for a small screen in a harbour diner.');
  await until(() => window.__observatory.state.frames > 5);
  await page.locator('.obs-frame-button').first().click(); await page.waitForSelector('.obs-side.is-sheet'); await page.waitForTimeout(400); await shot('8-phone');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
  const boxes = await page.evaluate(() => [document.querySelector('.obs-screen').getBoundingClientRect().bottom, document.querySelector('.obs-side').getBoundingClientRect().top]); assert.ok(boxes[0] <= boxes[1] + 1, 'the sheet does not cover the picture');
  await page.click('#obsSheetClose'); pass('phone: stage, strip and the editor as a sheet');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.deepEqual(problems.filter(p => !/409|503/.test(p)), []); pass('no console errors');
} catch (error) { await shot('failure').catch(() => {}); console.error(error); console.error(problems); process.exitCode = 1; }
finally { await writeFile(join(out, 'report.json'), JSON.stringify({ base, passed: report, problems }, null, 2)); await browser.close(); await mock?.close(); process.exit(); }
