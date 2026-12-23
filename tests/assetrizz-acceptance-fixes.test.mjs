// Regression coverage for the eight live-acceptance fixes after commit 9bc7bcb.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createCanvas, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;

import { createAssetService } from '../server/assets.mjs';
import { galleryPathCandidates, fetchPinned } from '../lib/assetrizz/catalog-sync.mjs';
import { resolveCreativeResource, semanticSuitability } from '../lib/assetrizz/policy.mjs';
import {
  resolveRuntime,
  bindEpisodeAssets,
  queryStoredCreativeLibrary,
} from '../lib/assetrizz/runtime.mjs';
import { openRuntimeIndex } from '../lib/assetrizz/runtime.mjs';
import { createAssetRizzApi } from '../server/assetrizz-api.mjs';
import { createLibrary } from '../server/library.mjs';
import { coverageBand, layerDisplacement, planParallaxComposition, groupParallaxLayers } from '../lib/assetrizz/parallax.mjs';
import { stageAt, drawStage } from '../public/core/tv-stage.mjs';
import { stockPose } from '../public/core/rig-animation.mjs';
import { preloadEpisodeAssetsHeadless } from '../lib/assetrizz/preload.mjs';
import { PINNED_ASSETRIZZ_COMMIT } from '../lib/assetrizz/availability.mjs';

test('pinned gallery catalog and character paths fall back when snapshot paths 404', async (t) => {
  assert.deepEqual(galleryPathCandidates('data/catalog.json'), ['data/catalog.json', 'gallery/data/catalog.json']);
  assert.ok(galleryPathCandidates('assets/characters/rigchar_001/rig.json').includes('gallery/assets/characters/rigchar_001/rig.json'));

  const cacheDir = await mkdtemp(join(tmpdir(), 'gallery-cache-'));
  t.after(() => rm(cacheDir, { recursive: true, force: true }));
  const pinSha = 'c'.repeat(40);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(String(url));
    if (String(url).includes('/gallery/')) {
      return new Response(JSON.stringify({ url: String(url), gallery: true }), { status: 200 });
    }
    return new Response('missing', { status: 404 });
  });

  const assets = createAssetService({ cacheDir, root: null, staticRoot: null, pinSha });
  const catalog = await assets.loadCatalog();
  assert.equal(catalog.gallery, true);
  assert.match(catalog.url, /gallery\/data\/catalog\.json$/);

  const character = await assets.fetchCached('assets/characters/rigchar_001_average_workwear/rig.json');
  assert.equal(character.cached, false);
  assert.ok(requests.some((url) => url.endsWith('/gallery/assets/characters/rigchar_001_average_workwear/rig.json')));

  const pinned = await fetchPinned('assets/characters/rigchar_002/rig.json', {
    cacheDir,
    pinnedCommit: pinSha,
    allowRemote: true,
    fetchImpl: globalThis.fetch,
  });
  assert.match(pinned.url, /gallery\/assets\/characters\/rigchar_002\/rig\.json$/);
});

test('split rig and static roots still serve character files from the rig root', async (t) => {
  const rigRoot = await mkdtemp(join(tmpdir(), 'rig-root-'));
  const staticRoot = await mkdtemp(join(tmpdir(), 'static-root-'));
  t.after(() => rm(rigRoot, { recursive: true, force: true }));
  t.after(() => rm(staticRoot, { recursive: true, force: true }));
  await mkdir(join(rigRoot, 'assets', 'characters', 'rigchar_001_average_workwear'), { recursive: true });
  await writeFile(join(rigRoot, 'assets', 'characters', 'rigchar_001_average_workwear', 'rig.json'), '{"id":"rigchar_001_average_workwear"}');
  await mkdir(join(staticRoot, 'assets'), { recursive: true });
  await writeFile(join(staticRoot, 'assets', 'manifest.jsonl'), '');

  const assets = createAssetService({
    cacheDir: join(rigRoot, 'cache'),
    root: rigRoot,
    staticRoot,
    pinSha: PINNED_ASSETRIZZ_COMMIT,
  });
  const hit = await assets.fetchCached('assets/characters/rigchar_001_average_workwear/rig.json');
  assert.equal(hit.cached, true);
  assert.match(hit.file, /rigchar_001_average_workwear/);
});

test('resolve and bind reject unrelated prop substitutions', async () => {
  const opened = await openRuntimeIndex({ allowRemote: true });
  assert.ok(opened.index, 'pinned catalog index required');

  const cases = [
    ['antique brass submarine periscope', 'brass_key'],
    ['tea trolley', 'poppy_cluster'],
    ['tea trolley', 'tea_bush'],
    ['teapot', 'chipped_paint'],
    ['cocoa cup', 'steam_geyser'],
    ['cocoa cup', 'brick_floor'],
    ['lantern', 'boarding_cutlass'],
  ];
  for (const [query, banned] of cases) {
    const resolved = await resolveRuntime({ query, style_pack: 'cozy_cartoon', role: 'prop' }, { allowRemote: true });
    const slug = `${resolved.resource?.slug || ''} ${resolved.resource?.subject || ''}`;
    assert.equal(slug.includes(banned), false, `${query} bound ${slug}`);
    assert.ok(['creative_library', 'procedural_svg', 'temporary_fallback', 'assetrizz'].includes(resolved.source), query);
    if (resolved.source === 'assetrizz') {
      assert.equal(semanticSuitability(resolved.resource, { query, role: 'prop' }).ok, true, query);
    }
  }

  const lantern = await resolveRuntime({ query: 'lantern', style_pack: 'cozy_cartoon', role: 'prop' }, { allowRemote: true });
  if (lantern.source === 'assetrizz') assert.match(String(lantern.resource.subject), /lantern/);

  const episode = {
    id: 'bind-props',
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'scene-1',
        name: 'Cabin',
        location: 'studio',
        placements: [{ actorId: 'mara', x: 640, y: 560 }],
        props: [
          { id: 'periscope', kind: 'box', label: 'antique brass submarine periscope', x: 400, y: 520 },
          { id: 'trolley', kind: 'box', label: 'tea trolley', x: 800, y: 520 },
        ],
      }],
    },
    studio: { version: 1 },
  };
  const bound = await bindEpisodeAssets(episode, { allowRemote: true, stylePack: 'cozy_cartoon' });
  const props = bound.studio.assetrizz.scenes['scene-1'].props;
  assert.equal(String(props.periscope.slug || '').includes('brass_key'), false);
  assert.equal(String(props.trolley.slug || '').includes('tea_bush'), false);
  assert.equal(String(props.trolley.slug || '').includes('poppy_cluster'), false);
  assert.ok(['creative_library', 'procedural_svg', 'temporary_fallback'].includes(props.periscope.source) || props.periscope.source === 'assetrizz');
});

test('railway and period interiors do not bind sci-fi or unrelated scene plates', async () => {
  const railway = await resolveRuntime({
    query: 'railway station background',
    category: 'backgrounds',
    role: 'background',
    style_pack: 'cozy_cartoon',
  }, { allowRemote: true });
  assert.notEqual(railway.resource?.subject, 'sci_fi_corridor');
  if (railway.source === 'assetrizz') {
    assert.match(String(railway.resource?.subject || railway.resource?.slug || ''), /railway|train|station|platform/i);
  }

  const period = await resolveRuntime({
    query: 'period interior background',
    category: 'backgrounds',
    role: 'background',
    indoor: true,
    style_pack: 'cozy_cartoon',
  }, { allowRemote: true });
  assert.notEqual(period.resource?.subject, 'sci_fi_corridor');
  assert.notEqual(period.resource?.subject, 'cave_interior');

  const cottage = await resolveRuntime({
    query: 'cozy cottage interior background',
    category: 'backgrounds',
    role: 'background',
    indoor: true,
    style_pack: 'cozy_cartoon',
  }, { allowRemote: true });
  assert.notEqual(cottage.resource?.subject, 'cozy_cottage');

  const bound = await bindEpisodeAssets({
    id: 'flagship-b',
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'station',
        name: '1940s railway station interior',
        location: 'railway',
        placements: [{ actorId: 'mara', x: 640, y: 560 }],
        props: [],
      }],
    },
    studio: { version: 1 },
  }, { allowRemote: true, stylePack: 'cozy_cartoon' });
  assert.notEqual(bound.studio.assetrizz.scenes.station.background.subject, 'sci_fi_corridor');
  assert.notEqual(bound.studio.assetrizz.scenes.station.background.source, 'assetrizz');
});

test('resolve queries the stored creative library when AssetRizz has no suitable match', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'library-resolve-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const library = createLibrary(dir);
  t.after(() => library.close());
  const item = {
    id: 'hero-periscope',
    version: '1.0.0',
    type: 'prop',
    name: 'antique brass submarine periscope',
    description: 'Approved studio periscope',
    tags: ['periscope', 'submarine'],
    data: { id: 'hero-periscope', kind: 'box', x: 100, y: 100, z: 1, scale: 1 },
    provenance: { source: 'studio' },
    license: 'studio',
  };
  const before = library(new URLSearchParams('status=all')).revision;
  library(new URLSearchParams(), { action: 'save', revision: before, item }, ['edit']);
  const revision = library(new URLSearchParams('status=all')).revision;
  library(new URLSearchParams(), { action: 'publish', revision, id: item.id, version: item.version }, ['edit']);

  const hits = queryStoredCreativeLibrary('antique brass submarine periscope', { creativeLibraryRoot: dir });
  assert.ok(hits.some((hit) => hit.id === 'hero-periscope'));

  const resolved = await resolveRuntime({
    query: 'antique brass submarine periscope',
    role: 'prop',
    style_pack: 'cozy_cartoon',
  }, { allowRemote: true, creativeLibraryRoot: dir });
  assert.equal(resolved.source, 'creative_library');
  assert.equal(resolved.priority, 3);
  assert.equal(resolved.resource.id, 'hero-periscope');
});

test('outdoor scenes auto-bind parallax and camera pan uses distinct layer depths', async () => {
  const bound = await bindEpisodeAssets({
    id: 'forest-parallax',
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'clearing',
        name: 'Forest clearing',
        location: 'park',
        placements: [{ actorId: 'mara', x: 640, y: 560 }],
        props: [],
      }],
    },
    studio: { version: 1 },
  }, { allowRemote: true, stylePack: 'cozy_cartoon' });
  const parallax = bound.studio.assetrizz.scenes.clearing.parallax;
  assert.ok(parallax?.layers?.length >= 2, 'forest clearing should bind a parallax group');
  assert.equal(parallax.biome, 'forest');
  assert.equal(bound.studio.assetrizz.scenes.clearing.background.subject, 'forest_clearing');

  const sky = Math.abs(layerDisplacement('sky', { x: 760 }).x - layerDisplacement('sky', { x: 520 }).x);
  const far = Math.abs(layerDisplacement('far', { x: 760 }).x - layerDisplacement('far', { x: 520 }).x);
  const mid = Math.abs(layerDisplacement('midground', { x: 760 }).x - layerDisplacement('midground', { x: 520 }).x);
  const near = Math.abs(layerDisplacement('near', { x: 760 }).x - layerDisplacement('near', { x: 520 }).x);
  assert.ok(sky < far && far < mid && mid < near, `depth order sky ${sky} far ${far} mid ${mid} near ${near}`);
  assert.notEqual(near, 66);
  assert.notEqual(sky, near);

  await preloadEpisodeAssetsHeadless(bound, { allowRemote: true });
  const framed = structuredClone(bound);
  framed.stage.scenes[0].placements = [];
  const render = (x) => {
    const canvas = createCanvas(1280, 720);
    const ctx = canvas.getContext('2d');
    drawStage(ctx, framed, { line: { duration: 1, silent: true, sceneId: 'clearing', camera: { easing: 'hold', keyframes: [{ at: 0, x, y: 360, zoom: 1.25 }] } }, progress: 0, t: 0 });
    return ctx.getImageData(0, 0, 1280, 720).data;
  };
  const left = render(560);
  const right = render(720);
  const bandDiff = (dataA, dataB, y0, y1) => {
    let diff = 0;
    for (let y = y0; y < y1; y++) {
      for (let x = 40; x < 200; x++) {
        const i = (y * 1280 + x) * 4;
        diff += Math.abs(dataA[i] - dataB[i]) + Math.abs(dataA[i + 1] - dataB[i + 1]);
      }
    }
    return diff;
  };
  const top = bandDiff(left, right, 8, 70);
  const bottom = bandDiff(left, right, 640, 700);
  assert.ok(bottom > top, `near band delta ${bottom} should exceed sky band delta ${top}`);
});

test('parallax bands overlap and outer plate edges are cropped', async () => {
  const far = coverageBand('far');
  const mid = coverageBand('midground');
  const near = coverageBand('near');
  assert.ok(far.y0 < Math.round(720 * 0.16), 'far band should bleed upward');
  assert.ok(mid.y0 < Math.round(720 * 0.38), 'mid band should bleed upward');
  assert.ok(near.y0 < Math.round(720 * 0.58), 'near band should bleed upward');
  assert.ok(far.y0 < mid.y0 && mid.y0 < near.y0);

  const opened = await openRuntimeIndex({ allowRemote: true });
  const rows = opened.index.filterScan({ category: 'backgrounds', subcategory: 'parallax', style_pack: 'cozy_cartoon' }, 1000)
    .filter((row) => String(row.subject || '').startsWith('coast_'));
  const group = groupParallaxLayers(rows).groups.find((item) => item.biome === 'coast');
  assert.ok(group);
  const plan = planParallaxComposition({ group, camera: { x: 700, y: 360, zoom: 1 } });
  assert.equal(plan.ok, true);
  assert.ok(plan.layers.every((layer) => layer.coverage.y0 <= (layer.layer === 'sky' ? 0 : 720)));
});

test('sit performance seats the actor in front of the bound chair', () => {
  const episode = {
    id: 'sit-scene',
    kind: 'talk',
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'parlour',
        name: 'Cozy cottage interior',
        location: 'apartment',
        placements: [{ actorId: 'mara', x: 500, y: 560 }],
        props: [{ id: 'armchair', kind: 'chair', label: 'armchair', x: 640, y: 560, z: 600 }],
      }],
    },
    lines: [{ duration: 2, text: 'Please sit.', actorId: 'mara', speaker: 0, sceneId: 'parlour', performances: { mara: 'sit' } }],
  };
  const staged = stageAt(episode, episode.lines[0], 0);
  const actor = staged.items.find((item) => item.actor);
  const chair = staged.items.find((item) => item.prop?.id === 'armchair');
  assert.equal(actor.seated, true);
  assert.equal(actor.seatPropId, 'armchair');
  assert.ok(actor.z > chair.z, `actor z ${actor.z} should draw in front of chair z ${chair.z}`);
  assert.ok(actor.y < chair.y, 'seated actor should sit down onto the chair');
  assert.equal(staged.items.at(-1).id, 'mara');

  const pose = stockPose({
    left_wrist: [300, 700], right_wrist: [500, 700],
    left_ankle: [340, 980], right_ankle: [460, 980],
  }, 'sit', 0, null);
  assert.ok(pose.left_ankle[1] < 900, 'sit pose should lift and bend the ankles');
});

test('cozy cottage interior scenes do not bind the exterior cottage plate', async () => {
  const bound = await bindEpisodeAssets({
    id: 'cottage-interior',
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'room',
        name: 'cozy cottage interior',
        location: 'apartment',
        placements: [{ actorId: 'mara', x: 640, y: 560 }],
        props: [],
      }],
    },
    studio: { version: 1 },
  }, { allowRemote: true, stylePack: 'cozy_cartoon' });
  assert.notEqual(bound.studio.assetrizz.scenes.room.background.subject, 'cozy_cottage');
});

test('assetrizz file responses include X-AssetRizz-SHA256', async () => {
  const headers = {};
  let status = 0;
  let body = null;
  const res = {
    writeHead(code, next) { status = code; Object.assign(headers, next); },
    end(payload) { body = payload; },
  };
  const api = createAssetRizzApi({
    send(response, code, payload) { response.writeHead(code, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(payload)); },
    readBody: async () => ({}),
    serveFile() { throw new Error('serveFile must not swallow the hash header'); },
  });
  const handled = await api(
    { method: 'GET', headers: {} },
    res,
    new URL('http://localhost/api/assetrizz/file/assets/cozy_cartoon/backgrounds/scene/tavern_interior_wide.png'),
  );
  assert.equal(handled, true);
  assert.equal(status, 200);
  assert.match(headers['X-AssetRizz-SHA256'] || '', /^[a-f0-9]{64}$/);
  const digest = createHash('sha256').update(body).digest('hex');
  assert.equal(headers['X-AssetRizz-SHA256'], digest);
});

test('policy suitability stays aligned between resolveCreativeResource and semanticSuitability', async () => {
  const opened = await openRuntimeIndex({ allowRemote: true });
  const tavern = resolveCreativeResource(
    { query: 'Old-fashioned inn', role: 'background', style: 'cozy_cartoon', styleMode: 'prefer' },
    { index: opened.index, catalogInstalled: true, preferredStyle: 'cozy_cartoon', pinnedCommit: PINNED_ASSETRIZZ_COMMIT },
  );
  assert.equal(tavern.source, 'assetrizz');
  assert.equal(tavern.resource.subject, 'tavern_interior');
  assert.equal(semanticSuitability(tavern.resource, { query: 'Old-fashioned inn', role: 'background' }).ok, true);
});
