// Run from the repo root with PLAYWRIGHT_MODULE and CHROMIUM_PATH set.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { makeRigLibrary } from '../tests/fixtures/rig.mjs';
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
const dir = await mkdtemp(join(tmpdir(), 'accept-rigs-'));
let server, stopped, browser;
try {
  await makeRigLibrary(dir);
  // Library browsing expects a rigchar_ ID. Only change the disposable copy.
  const path = join(dir, 'data/catalog.json');
  const catalog = JSON.parse(await readFile(path, 'utf8'));
  const character = catalog.characters[0];
  const chars = join(dir, 'assets/characters');
  await rename(join(chars, character.id), join(chars, 'rigchar_dial'));
  character.id = 'rigchar_dial';
  await writeFile(path, JSON.stringify(catalog));

  server = spawn(process.execPath, ['server.mjs'], {
    env: { DATA_DIR: join(dir, 'state'), ASSETRIZZ_ROOT: dir, ASSETRIZZ_SHA: '',
      PORT, VIEWER_PORT, HOSTS: host, TV_AGENT_PORT: '' },
    stdio: ['ignore', 'pipe', 'inherit']
  });
  stopped = once(server, 'exit');
  process.on('exit', () => server.kill());
  let ready = false;
  server.stdout.on('data', chunk => { if (String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 200; i++) await delay(50);
  assert(ready, 'Disposable server failed to start');

  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  const page = await browser.newPage({ viewport: { width: 1366, height: 850 }, serviceWorkers: 'block', acceptDownloads: false });
  page.setDefaultTimeout(10000);
  const issues = [];
  function issue(message) { issues.push(message); console.error(message); }
  page.on('pageerror', err => issue(err.stack));
  page.on('response', res => {
    // The minimal fixture omits optional typing props and three unused animations.
    const optional = /^\/assets\/rizz\/assets\/shared\/(animations\/(speaking|typing|walk)\.json|props\/keyboard\.webp|parts\/typing-hand-master\.webp)$/;
    if ([404, 502].includes(res.status()) && optional.test(new URL(res.url()).pathname)) return;
    if (res.status() >= 400) issue(`${res.status()} ${res.url()}`);
  });
  await page.route('**/*', route => {
    const req = route.request(), { origin, pathname } = new URL(req.url());
    const read = req.method() === 'GET' && (!pathname.startsWith('/api/voice') || pathname === '/api/voice/status');
    const save = origin === editor && pathname === '/api/tv' && req.method() === 'POST';
    if ([editor, viewer].includes(origin) && (read || save)) return route.continue();
    issue(`Blocked ${req.method()} ${req.url()}`);
    return route.abort();
  });

  const $ = selector => page.locator(selector);
  const line = field => page.getByLabel(`${field} for line 1`, { exact: true });
  // Check the rendered right glove (#ff18dd), not just a successful asset request.
  async function glove(selector) {
    await page.waitForFunction(selector => {
      const canvas = document.querySelector(selector);
      if (!canvas) return false;
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] === 24 && data[i + 2] === 221 && ++count >= 50) return true;
      }
      return false;
    }, selector, { polling: 200 });
    console.log('Found pink glove:', selector);
  }

  const title = 'Dial In: The Morning Show', station = 'Radio Live';
  await page.goto(editor + '/produce.html');
  await line('Dialogue').waitFor();
  await $('#title').fill(title);
  await $('#left').fill('Dial');
  await line('Speaker').selectOption('0');
  await line('Shot').selectOption('wide');
  await line('Seconds').fill('30');
  await line('Dialogue').fill('Good morning! You’re on the air with Dial.');
  await $('#castingBtn').click();
  await $('.casting .thumbs').check();
  const result = $('.casting .results button').filter({ hasText: 'Dial' });
  await result.click();
  await $('.casting .notice:empty').waitFor({ state: 'attached' });
  await $('.casting .primary').click();
  await $('.casting').waitFor({ state: 'detached' });
  await $('#lines summary').first().click();
  await line('Left clip').selectOption('wave');
  await glove('canvas');
  await $('#manage').click();
  await $('#newStation').click();
  await $('#name').fill(station);
  await $('#stations [data-close]').click();
  await $('#save').click();
  await $('#status').getByText('Saved', { exact: true }).waitFor();
  await page.reload();
  await $('#episode').selectOption({ label: title });
  await $('#lines summary').first().click();
  assert.equal(await line('Left clip').inputValue(), 'wave');
  await glove('canvas');
  await $('#castingBtn').click();
  await $('.casting .thumbs').check();
  await result.locator('img').evaluate(img => img.decode());
  assert.equal(await result.getAttribute('aria-pressed'), 'true');
  await glove('.casting canvas');
  await page.screenshot({ path: 'docs/screenshots/casting.jpg', quality: 91 });

  await page.keyboard.press('Escape');
  await $('#motionLink').click();
  await $('#create').waitFor();
  console.log('Motion preview:',await $('#castStatus').textContent(),await $('#status').textContent());
  await $('#next').click();
  await $('#next').click(); // Raise glove above desk at the second wave key.
  await glove('canvas');
  await $('#create').click();
  await $('#gesture').selectOption('Celebrate');
  await $('#newName').fill('Victory salute');
  await $('#repeat').check();
  await $('#generate').evaluate(form=>form.requestSubmit());
  await $('#next').click();
  await $('#next').click();
  await $('#apply').click();
  await $('#save').click();
  await $('#status').getByText('Saved',{exact:true}).waitFor();
  await page.reload();
  await $('#assigned').filter({hasText:'Victory salute'}).waitFor();
  await $('#next').click();
  await $('#next').click();
  await glove('canvas');
  await page.screenshot({path:'docs/screenshots/motion.jpg',quality:91});

  await page.goto(viewer + '/');
  await $('.tune').filter({ hasText: station }).click();
  await $('#title').filter({ hasText: title }).waitFor();
  await glove('#screen canvas');
  assert.deepEqual(issues, []);
} finally {
  server?.kill();
  await stopped;
  await browser?.close();
  await rm(dir, { recursive: true, force: true });
}
