import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NAV_REGISTRY, WORKSPACE_RAIL } from '../public/unification-context.mjs';
import { ICON_NAMES } from '../public/unification-icons.mjs';

const root = process.cwd();
const read = rel => readFileSync(join(root, rel), 'utf8');

test('every navigation registry route exists and has a local icon', () => {
  for (const item of NAV_REGISTRY) {
    const file = item.path === '/' ? 'public/index.html' : `public${item.path}`;
    assert.ok(existsSync(join(root, file)), `missing route file for ${item.id}: ${file}`);
    assert.ok(ICON_NAMES.includes(item.icon), `missing icon ${item.icon} for ${item.id}`);
  }
  for (const item of WORKSPACE_RAIL) assert.ok(ICON_NAMES.includes(item.icon), `missing rail icon ${item.icon}`);
  const ids = NAV_REGISTRY.map(i => i.id);
  for (const id of ['home', 'create', 'library', 'universe', 'network', 'settings', 'watch', 'publish']) assert.ok(ids.includes(id), id);
});

test('authoring pages load the one shared stylesheet and shell/adapters', () => {
  const pages = ['home.html', 'create.html', 'index.html', 'produce.html', 'stage.html', 'motion.html', 'choreography.html', 'coverage.html', 'timeline.html', 'library.html', 'director.html', 'control.html', 'ops.html', 'network.html', 'publish.html', 'settings.html', 'universe.html', 'component-reference.html'];
  for (const page of pages) {
    const html = read(`public/${page}`);
    assert.match(html, /\/unification\.css/, `${page} must load unification.css`);
    assert.match(html, /\/unification-shell\.mjs/, `${page} must load the shared shell`);
    assert.ok(html.includes('rz-shell') === false || html.includes('/unification-shell.mjs'), `${page} shell script`);
  }
  // Primary nav labels appear in the shared shell module, not copy-pasted headers.
  const shell = read('public/unification-shell.mjs');
  assert.match(shell, /NAV_REGISTRY/);
  assert.match(shell, /\/api\/creative\/projects/);
  assert.match(shell, /\/api\/tv\/jobs/);
  // Legacy adapters own mapping; they must not map Studio project ids to creative project ids.
  const adapters = read('public/unification-adapters.mjs');
  assert.match(adapters, /index:\s*\{\}/);
  assert.doesNotMatch(adapters, /projectPick[^\n]*creativeProjectId/);
});

test('viewer surface stays separate from operator shell and privileged pages', () => {
  const watch = read('public/watch.html');
  for (const forbidden of ['unification-shell.mjs', 'unification.css', 'unification-adapters.mjs', '/api/creative', '/api/ops', '/control.html', '/network.html']) {
    assert.equal(watch.includes(forbidden), false, `watch.html must not reference ${forbidden}`);
  }
  const server = read('server.mjs');
  const viewerBlock = server.slice(server.indexOf('const viewerFiles'), server.indexOf('if (process.env.VIEWER_PORT)'));
  assert.ok(viewerBlock.length > 100, 'viewer allowlist block found');
  for (const forbidden of ['unification', 'home.html', 'network.html', 'publish.html', 'settings.html', 'universe.html', 'control.html', 'library.html', 'produce.html']) {
    assert.equal(viewerBlock.includes(forbidden), false, `viewer allowlist must not include ${forbidden}`);
  }
  // No external network resources / icon CDNs in shared assets.
  const css = read('public/unification.css');
  assert.equal(/@import\s+url\(/.test(css), false, 'no external CSS imports');
  for (const match of css.matchAll(/https?:\/\/[^\s)"']+/g)) {
    assert.equal(match[0], 'http://www.w3.org/2000/svg', `unexpected external URL in design system CSS: ${match[0]}`);
  }
});

test('create workspace rail covers the unified creative tools and preserves return context', () => {
  const html = read('public/create.html');
  for (const ws of ['story', 'stage', 'animate', 'camera', 'sound', 'graphics', 'timeline', 'preview', 'publish']) {
    assert.match(html, new RegExp(`data-workspace="${ws}"`), `workspace rail link ${ws}`);
  }
  assert.match(html, /id="publishLink"/);
  assert.match(html, /id="layoutBtn"/);
  assert.match(html, /id="resetLayoutBtn"/);
  const js = read('public/create.mjs');
  assert.match(js, /new URLSearchParams\(location\.search\)\.get\('project'\)/);
  assert.match(js, /was not found/);
  assert.match(js, /renderWorkspaceLinks/);
  assert.match(js, /readLayoutPreference/);
  assert.match(js, /writeLayoutPreference/);
});

test('new workspaces reference real APIs and never fake provider calls', () => {
  const home = read('public/home.mjs');
  for (const api of ['/api/creative/projects', '/api/recipes', '/api/tv/jobs', '/api/tv/history']) assert.ok(home.includes(api), `home uses ${api}`);
  const network = read('public/network.mjs');
  for (const api of ['/api/tv', '/api/tv/jobs', '/api/audience/state', '/api/ops/inventory', '/api/creative/projects']) assert.ok(network.includes(api), `network uses ${api}`);
  const publish = read('public/publish.mjs');
  for (const token of ['/api/tv', '/api/creative/projects', 'station.save', 'station.take']) assert.ok(publish.includes(token), `publish uses ${token}`);
  // No direct paid inference call is made from these authoring pages.
  for (const file of ['public/home.mjs', 'public/network.mjs', 'public/publish.mjs', 'public/settings.mjs', 'public/universe.mjs']) {
    const text = read(file);
    assert.doesNotMatch(text, /api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis\.com/, `${file} must not call providers directly`);
  }
});
