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
const DATA_DIR = await mkdtemp(join(tmpdir(), 'gallery-'));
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
  const desktop = { width: 1280, height: 950 };
  const page = await browser.newPage({ viewport: desktop, serviceWorkers: 'block', acceptDownloads: false });
  page.setDefaultTimeout(6000);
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
  async function shot(name, height) {
    await page.setViewportSize({width:1280, height});
    await page.mouse.move(0,0);
    await page.evaluate(() => window.scrollTo(0,0));
    await page.screenshot({path:`docs/screenshots/${name}.jpg`,quality:94});
  }
  await page.goto(viewer + '/');
  await $('#gridGuide summary').click();
  await $('.eg-cell').first().waitFor();
  await page.mouse.move(0,0);
  await $('#gridGuide').evaluate(el => el.scrollIntoView());
  const {y,height} = await $('#gridGuide').boundingBox();
  await page.screenshot({path:'docs/screenshots/guide.jpg', quality:94,
    clip:{x:0,y:y-12,width:1280,height:height+24}});
  await page.goto(editor + '/control.html');
  await $('nav a[href="#camera"]').click();
  const camera = key => $(`#camera [name=${key}]`);
  await camera('framing').selectOption('speaker');
  await camera('motion').selectOption('push');
  await camera('preset').click();
  await camera('scrub').fill('0.63');
  await shot('camera',1180);
  await $('nav a[href="#cues"]').click();
  const cue = key => $(`#cues [name=${key}]`);
  await cue('kind').selectOption('lower-third');
  await cue('station').selectOption({label:'Signal News'});
  await cue('headline').fill('Lantern Bay');
  await cue('detail').fill('The fog bell rings again');
  await cue('take').click();
  await $('#cues output').filter({hasText:/saved|updated/}).waitFor();
  await cue('seek').fill('2');
  await shot('graphics',1100);
  await page.goto(editor + '/graphics.html');
  await $('#status').filter({hasText:'Ready'}).waitFor();
  await $('#motion').click();
  await shot('graphics-gallery',1500);
  await page.goto(editor + '/timeline.html');
  await $('#fit').click();
  await $('#seek').fill('8');
  await $('#add').click();
  await $('#name').fill('Jo’s account');
  await $('#name').press('Tab');
  await $('#lines > *').nth(2).click();
  await $('#seek').fill('10');
  await shot('timeline',900);
  assert.deepEqual(issues, []);
  assert.deepEqual(issues, []);
} finally {
  server.kill();
  await stopped;
  await rm(DATA_DIR, { recursive: true, force: true });
  await browser?.close();
}
