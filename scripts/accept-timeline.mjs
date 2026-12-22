// Browser check for timeline graphics authoring and the schedule shortcut.
// Requires PLAYWRIGHT_MODULE and CHROMIUM_PATH; starts a disposable loopback server.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';

const modulePath = process.env.PLAYWRIGHT_MODULE || 'playwright-core';
const {chromium} = await import(modulePath.startsWith('file:') ? modulePath : /^[A-Za-z]:[\\/]/.test(modulePath) ? pathToFileURL(modulePath).href : modulePath);
const host = '127.0.0.1';
const probe = createServer().listen(0, host);
await once(probe, 'listening');
const port = probe.address().port;
probe.close();
await once(probe, 'close');
const editor = `http://${host}:${port}`;
const dataDir = await mkdtemp(join(process.env.TMPDIR || tmpdir(), 'accept-timeline-'));
const server = spawn(process.execPath, ['server.mjs'], {
  env: {...process.env, DATA_DIR: dataDir, PORT: String(port), VIEWER_PORT: '', HOSTS: host, TV_AGENT_PORT: '', ASSETRIZZ_SHA: ''},
  stdio: ['ignore', 'pipe', 'inherit']
});
const stopped = once(server, 'exit');
let browser;
try {
  let ready = false;
  server.stdout.on('data', chunk => { if (String(chunk).includes(`listening on ${host}:${port}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 200; i++) await delay(50);
  assert(ready, 'disposable server failed to start');
  const network = await (await fetch(editor + '/api/tv')).json();
  const episode = network.episodes[0];
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
  const page = await browser.newPage({viewport: {width: 1366, height: 768}});
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.stack));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`${editor}/timeline.html?episodeId=${encodeURIComponent(episode.id)}`);
  await page.locator('#status').filter({hasText: 'Ready'}).waitFor();
  await page.locator('#opening').click();
  await page.locator('#status').filter({hasText: 'Opening sequence added'}).waitFor();
  assert.equal(await page.locator('#clip option').count(), episode.lines.length + 3);
  await page.locator('#save').click();
  await page.locator('#status').filter({hasText: 'Episode saved'}).waitFor();
  await page.locator('#cueTitle').fill('GILDED SPOON LIVE');
  await page.locator('#cueTitle').press('Enter');
  await page.locator('#cueTitle').blur();
  await page.locator('#status').filter({hasText: 'Graphic edited'}).waitFor();
  await page.locator('#addCue').click();
  await page.locator('#status').filter({hasText: 'Graphic added'}).waitFor();
  await page.locator('#save').click();
  await page.locator('#status').filter({hasText: 'Episode saved'}).waitFor();
  let saved = (await (await fetch(editor + '/api/tv')).json()).episodes.find(e => e.id === episode.id);
  assert.deepEqual(saved.cues.map(c => [c.type, c.start, c.duration]), [['bumper',0,5],['explainer',5,4],['lower-third',9,4],['lower-third',9,4]]);
  assert.equal(saved.cues[2].title, 'GILDED SPOON LIVE');
  await page.locator('#scheduleLink').click();
  await page.waitForURL(/control\.html\?episodeId=/);
  await page.locator('#programming [data-list="slots"] .job').first().waitFor();
  const link = new URL(page.url());
  assert.equal(link.searchParams.get('episodeId'), episode.id);
  assert.equal(link.hash, '#programming');
  assert.equal(await page.locator('#program').inputValue(), episode.id);
  assert.match(await page.locator('#programming output').innerText(), /Draft weekly slot added/);
  assert.deepEqual(errors, []);
  console.log('Timeline opening sequence, graphic title/detail, cue add and schedule shortcut passed');
} finally {
  server.kill();
  await stopped;
  await browser?.close();
  await rm(dataDir, {recursive: true, force: true});
}
