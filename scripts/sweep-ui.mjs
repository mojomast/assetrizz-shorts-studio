#!/usr/bin/env node
// Visit every page at desktop and phone widths and report what a first-time user
// would trip over: console errors, failed requests, horizontal overflow, unnamed
// controls, clipped or covered controls. Screenshots are written next to the report.
//
//   BASE=http://127.0.0.1:8795 node scripts/sweep-ui.mjs [out-dir] [page ...]
//
// PLAYWRIGHT_MODULE and CHROME_PATH override the browser. Exits 1 on any error,
// failed request, overflow or unnamed control.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright } from './playwright-module.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.BASE || 'http://127.0.0.1:8795').replace(/\/$/, '');
const [outArg, ...only] = process.argv.slice(2);
const out = path.resolve(outArg || path.join(os.tmpdir(), 'rizz-sweep'));
const pages = only.length ? only : (await fs.readdir(path.join(root, 'public')))
  .filter(name => name.endsWith('.html')).map(name => '/' + name).sort();
const widths = [{ name: '1440', width: 1440, height: 900 }, { name: '390', width: 390, height: 844 }];

const { chromium } = await loadPlaywright();
const chrome = process.env.CHROME_PATH;
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
await fs.mkdir(out, { recursive: true });

function inspect() {
  const vw = document.documentElement.clientWidth;
  const label = el => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : ''}`;
  const visible = el => {
    if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  // True when an ancestor scrolls or deliberately hides this element sideways.
  const contained = el => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowX !== 'visible') return true;
    }
    return false;
  };
  const controls = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button]')].filter(visible);
  const unnamed = controls.filter(el => {
    const name = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')
      || [...(el.labels || [])].map(l => l.textContent).join('') || el.textContent
      || (['submit', 'button'].includes(el.type) && el.value) || el.getAttribute('placeholder') || el.querySelector('img[alt]')?.alt;
    return !String(name || '').trim();
  }).map(label);
  const offscreen = controls.filter(el => {
    const r = el.getBoundingClientRect();
    return (r.right > vw + 1 || r.left < -1) && !contained(el) && !el.matches('.rz-skip, .skipLink');
  }).map(label);
  const clipped = controls.filter(el => el.matches('button, a, [role=button]') && el.scrollWidth > el.clientWidth + 2
    && getComputedStyle(el).overflowX !== 'visible').map(el => `${label(el)} "${el.textContent.trim().slice(0, 30)}"`);
  const covered = controls.filter(el => {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x >= vw || y >= innerHeight) return false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue;
      const box = p.getBoundingClientRect();
      if (y < box.top || y > box.bottom || x < box.left || x > box.right) return false;
    }
    const top = document.elementFromPoint(x, y);
    return top && top !== el && !el.contains(top) && !top.contains(el) && !el.labels?.[0]?.contains(top);
  }).map(el => {
    const r = el.getBoundingClientRect();
    return `${label(el)} under ${label(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))}`;
  });
  return { overflow: Math.max(0, document.documentElement.scrollWidth - vw), unnamed, offscreen, clipped, covered };
}

const report = [];
for (const size of widths) {
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' });
  for (const route of pages) {
    const page = await context.newPage();
    const errors = [], failed = [], requests = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e.message || e)));
    page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().replace(base, '')}`); });
    page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') failed.push(`${r.failure()?.errorText} ${r.url().replace(base, '')}`); });
    page.on('request', r => requests.push(r.url().replace(base, '')));
    let load = null;
    try {
      await page.goto(base + route, { waitUntil: 'load', timeout: 30000 });
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const settled = requests.length;
      await page.waitForTimeout(3000);
      load = { requests: requests.length, idleRequestsIn3s: requests.slice(settled) };
      const found = await page.evaluate(inspect);
      const shot = path.join(out, `${route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'index'}-${size.name}.png`);
      await page.screenshot({ path: shot });
      report.push({ route, width: size.name, errors, failed, ...found, ...load, shot });
    } catch (error) {
      report.push({ route, width: size.name, errors: [...errors, String(error.message || error)], failed, overflow: 0, unnamed: [], offscreen: [], clipped: [], covered: [] });
    }
    await page.close();
  }
  await context.close();
}
await browser.close();
await fs.writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2));

let bad = 0;
for (const row of report) {
  const lines = [];
  for (const key of ['errors', 'failed', 'unnamed', 'offscreen', 'clipped', 'covered']) {
    if (row[key]?.length) lines.push(`  ${key}: ${[...new Set(row[key])].slice(0, 8).join(' | ')}`);
  }
  if (row.overflow) lines.push(`  horizontal overflow: ${row.overflow}px`);
  if (row.idleRequestsIn3s?.length > 2) lines.push(`  idle requests in 3s: ${row.idleRequestsIn3s.length} (${[...new Set(row.idleRequestsIn3s)].slice(0, 4).join(', ')})`);
  if (row.errors.length || row.failed.length || row.unnamed.length || row.overflow) bad++;
  console.log(`${row.route} @${row.width}${lines.length ? '\n' + lines.join('\n') : ' ok'}`);
}
console.log(`\n${report.length} views, ${bad} with problems. Report and screenshots: ${out}`);
process.exitCode = bad ? 1 : 0;
