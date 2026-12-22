// Run from the repo root with PLAYWRIGHT_MODULE and CHROMIUM_PATH set.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { loadPlaywright } from './playwright-module.mjs';

const { chromium } = await loadPlaywright();
const host = '127.0.0.1';
async function port() {
  const probe = createServer().listen(0, host);
  await once(probe, 'listening');
  const number = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return number;
}
const [PORT, VIEWER_PORT] = await Promise.all([port(), port()]);
const editor = `http://${host}:${PORT}`, viewer = `http://${host}:${VIEWER_PORT}`;
const DATA_DIR = await mkdtemp(join(tmpdir(), 'accept-ui-'));
const server = spawn(process.execPath, ['server.mjs'], {
  env: { DATA_DIR, PORT, VIEWER_PORT, HOSTS: host, TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' },
  stdio: ['ignore', 'pipe', 'inherit']
});
const stopped = once(server, 'exit');
process.on('exit', () => server.kill());
let browser;
try {
  let ready = false;
  server.stdout.on('data', chunk => { if (String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 200; i++) await delay(50);
  assert(ready, 'Disposable server failed to start');
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const desktop = { width: 1366, height: 768 };
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: 'block', acceptDownloads: false });
  page.setDefaultTimeout(20000);
  const issues = [];
  function issue(message) { issues.push(message); console.error(message); }
  page.on('pageerror', err => issue(err.stack));
  page.on('response', r => { if (r.status() >= 400) issue(`${r.status()} ${r.url()}`); });
  await page.route('**/*', route => {
    const req = route.request(), { origin, pathname } = new URL(req.url());
    const read = req.method() === 'GET' && (!pathname.startsWith('/api/voice') || pathname === '/api/voice/status');
    const save = origin === editor && pathname === '/api/tv' && req.method() === 'POST';
    if ([editor, viewer].includes(origin) && (read || save) && !(origin === editor && ['/', '/index.html'].includes(pathname))) return route.continue();
    issue(`Blocked ${req.method()} ${req.url()}`);
    return route.abort();
  });
  const $ = selector => page.locator(selector);
  const line = field => page.getByLabel(`${field} for line 1`, { exact: true });
  const shot = name => page.screenshot({ path: `docs/${name}.jpg`, quality: 91 });
  async function widths(name) {
    for (const size of [desktop, { width: 1920, height: 1080 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(size);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      if (width > size.width) {
        const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('*')).filter(x=>x.getBoundingClientRect().right+scrollX>innerWidth||x.scrollWidth>x.clientWidth+10).map(x=>[x.id||x.className||x.tagName,x.scrollWidth,x.clientWidth].join(':')).slice(0,15));
        issue(`${name}: ${width}px document at ${size.width}px (${overflow.join(', ')})`);
      }
    }
    await page.setViewportSize(desktop);
  }

  const title = 'Pier 9: The Chowder Report', name = 'Harbor Live';
  const dialogue = 'Good evening, Lantern Bay. A geyser of chowder just hit Pier 9.';
  await page.goto(editor + '/produce.html');
  await $('#new').click();
  await $('#recipe').selectOption({ index: 0 });
  await $('#beats li').first().waitFor();
  await $('#create').click();
  await $('#title').fill(title);
  await line('Dialogue').fill(dialogue);
  await line('Seconds').fill('9');
  await line('Shot').selectOption('wide');
  await $('#lines summary').first().click();
  await line('Speaker action').selectOption('point');
  await line('Listener action').selectOption('surprised');
  await line('Acting intensity').press('ArrowLeft');
  const intensity = await line('Acting intensity').inputValue();
  await $('#manage').click();
  await $('#newStation').click();
  const brand = { name, number: '42', logo: 'HB', accent: '#41dfce' };
  for (const [key, value] of Object.entries(brand)) await $('#' + key).fill(value);
  await $('#playlist').getByText(title, { exact: false }).waitFor();
  await $('#stations [data-close]').click();
  await $('#save').click();
  await $('#status').getByText('Saved', { exact: true }).waitFor();
  await page.reload();
  await $('#episode').selectOption({ label: title });
  await $('#station').selectOption({ label: `42 · ${name}` });
  await $('#manage').click();
  for (const [key, value] of Object.entries(brand)) assert.equal(await $('#' + key).inputValue(), value);
  await $('#stations [data-close]').click();
  await $('#lines summary').first().click();
  for (const [field, value] of Object.entries({ Dialogue: dialogue, Seconds: '9', Shot: 'wide',
    'Speaker action': 'point', 'Listener action': 'surprised', 'Acting intensity': intensity })) {
    assert.equal(await line(field).inputValue(), value, field);
  }
  await $('#play').click();
  await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 2);
  await $('#play').click();
  await shot('producer');
  await widths('Producer');
  console.log('Producer edits, save, reload and preview passed');

  await page.goto(viewer + '/');
  await $('#info').waitFor();
  await $('.tune').filter({ hasText: name }).click();
  await $('#title').filter({ hasText: title }).waitFor();
  assert.equal(await $('#logo').innerText(), brand.logo);
  await $('#next').click();
  assert.notEqual(await $('#title').innerText(), title);
  await $('#prev').click();
  await $('#title').filter({ hasText: title }).waitFor();
  await shot('viewer');
  await $('#gridGuide summary').click();
  await $('.eg-forward').click();
  await $('.eg-cell').filter({ hasText: title }).last().click();
  await $('#eg-title').filter({ hasText: title }).waitFor();
  await $('dialog .eg-watch').click();
  await widths('Viewer with schedule');
  console.log('Live viewer, channel changes and program details passed');

  await page.goto(editor + '/control.html');
  const tabs = await $('nav a').evaluateAll(links => links.map(a => a.hash));
  for (const id of ['output','season','camera','cues','editorial','factory','moderator','universe','sound']) assert(tabs.includes('#' + id), id);
  for (const id of tabs) {
    await $(`nav a[href="${id}"]`).click();
    await $(id).waitFor();
    const inventory = ['#moderator','#programming','#hls'].includes(id) ? name : title;
    await $(id + ' option').filter({ hasText: inventory }).first().waitFor({ state: 'attached' });
    if (id === '#sound') assert.equal(await $('#sound [name=source]').inputValue(), 'disabled');
    await widths(id);
    console.log('Loaded', id);
  }
  assert.deepEqual(issues, []);
} finally {
  server.kill();
  await stopped;
  await rm(DATA_DIR, { recursive: true, force: true });
  await browser?.close();
}
