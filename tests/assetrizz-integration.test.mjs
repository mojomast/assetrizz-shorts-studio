// AssetRizz-first integration: vertical slice render, Swarm lineage,
// missing-catalog diagnosis, and rigchar casting preflight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCanvas } from '@napi-rs/canvas';
import {
  PINNED_ASSETRIZZ_COMMIT,
  diagnoseAvailability,
} from '../lib/assetrizz/availability.mjs';
import {
  diagnoseRuntime,
  searchRuntime,
  bindEpisodeAssets,
  reconstructFromProvenance,
  retrieveRuntimeFile,
} from '../lib/assetrizz/runtime.mjs';
import { publicAvailabilityReason } from '../lib/assetrizz/public-reasons.mjs';
import { assemblePlayableEpisode } from '../lib/swarm/assemble-episode.mjs';
import { createSwarmRunner } from '../lib/swarm/runner.mjs';
import { createFixtureProvider } from '../lib/swarm/specialists.mjs';
import {
  runSentinelLineageProof,
  proveSequentialOverwriteDetected,
  verifySwarmLineage,
  exportManifestFromProject,
} from '../lib/swarm/lineage.mjs';
import { publicizeProduction } from '../server/swarm-runtime.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';
import { drawStage } from '../public/core/tv-stage.mjs';
import { preloadEpisodeAssetsHeadless } from '../lib/assetrizz/preload.mjs';
import { ensureRealRigsRoot } from './helpers/real-rigs.mjs';
import { resolveAssetRoots } from '../lib/assetrizz/availability.mjs';

globalThis.Path2D = (await import('@napi-rs/canvas')).Path2D;

function frameInk(draw) {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, 1280, 720);
  let ink = 0;
  let hash = 2166136261;
  for (let i = 0; i < data.length; i += 16) {
    if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) ink++;
    hash ^= data[i];
    hash = Math.imul(hash, 16777619);
  }
  return { ink, hash: hash >>> 0 };
}

test('vertical slice binds AssetRizz artwork and headless-renders real PNG backgrounds', async () => {
  const episode = {
    id: 'slice-tavern',
    title: 'Tavern slice',
    kind: 'comedy',
    cast: ['Mara'],
    stage: {
      version: 1,
      actors: [{ id: 'mara', name: 'Mara' }],
      scenes: [{
        id: 'scene-1',
        name: 'Tavern',
        location: 'studio',
        lighting: 'day',
        placements: [{ actorId: 'mara', x: 640, y: 560, scale: 0.9 }],
        props: [{ id: 'pot-1', kind: 'pot', label: 'COOKING POT', x: 420, y: 560, scale: 0.7 }],
      }],
    },
    lines: [{ speaker: 0, actorId: 'mara', sceneId: 'scene-1', text: 'The lantern stays on the table.', duration: 2, shot: 'wide' }],
    studio: { version: 1 },
  };

  const bound = await bindEpisodeAssets(episode, { allowRemote: true, stylePack: 'cozy_cartoon' });
  const background = bound.studio.assetrizz.scenes['scene-1'].background;
  assert.ok(background, 'scene background binding missing');
  assert.ok(['assetrizz', 'human_pinned', 'procedural_svg', 'temporary_fallback', 'composed', 'creative_library'].includes(background.source));
  if (background.source === 'assetrizz') {
    assert.equal(background.provenance.sourceCommit, PINNED_ASSETRIZZ_COMMIT);
    assert.ok(background.provenance.path);
    assert.ok(background.path);
    const reconstructed = await reconstructFromProvenance(background.provenance, { allowRemote: true });
    assert.equal(reconstructed.ok, true);
  }

  await preloadEpisodeAssetsHeadless(bound, { allowRemote: true });
  const procedural = frameInk((ctx) => drawStage(ctx, { ...episode, studio: { version: 1 } }, { line: episode.lines[0], progress: 0, t: 0 }));
  const rendered = frameInk((ctx) => drawStage(ctx, bound, { line: bound.lines[0], progress: 0, t: 0 }));
  assert.ok(rendered.ink > 1000, 'headless frame was blank');
  if (background.source === 'assetrizz' && background.path) {
    assert.notEqual(rendered.hash, procedural.hash, 'AssetRizz background did not change the rendered frame');
    const file = await retrieveRuntimeFile(background.path, { allowRemote: true });
    assert.ok(file.sha256);
  }
});

test('sentinel Swarm-to-export lineage proof rejects sequential overwrite', () => {
  const proof = runSentinelLineageProof();
  assert.equal(proof.ok, true);
  assert.equal(proof.survived.assetSlug, true);
  const overwrite = proveSequentialOverwriteDetected({
    screenplay: { scenes: [{ lines: [{ text: 'A rewritten line with no sentinel.' }] }] },
    props: [{ id: 'crate', kind: 'box' }],
  });
  assert.equal(overwrite.ok, true);
  assert.equal(overwrite.verification.overwrite.overwritten, true);
});

test('character-only snapshot reports catalog_not_installed rather than no semantic match', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'rig-only-int-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'data'), { recursive: true });
  await mkdir(join(root, 'assets', 'characters', 'rigchar_001_average_workwear'), { recursive: true });
  await writeFile(join(root, 'data', 'catalog.json'), JSON.stringify({
    version: 1, characters: [{ id: 'rigchar_001_average_workwear' }], accessories: [], clothing: [],
  }));
  await writeFile(join(root, 'assets', 'characters', 'rigchar_001_average_workwear', 'rig.json'), '{}');

  const diagnostic = await diagnoseAvailability({
    assetrizzRoot: root,
    characterRigRoot: root,
    staticRoot: root,
    snapshotRoot: root,
    cacheDir: join(root, 'cache'),
    remoteAvailable: true,
    pinnedCommit: PINNED_ASSETRIZZ_COMMIT,
  });
  assert.equal(diagnostic.staticLibraryAvailability.manifestPresent, false);
  assert.equal(diagnostic.staticLibraryAvailability.status, 'catalog_not_installed');
  assert.equal(publicAvailabilityReason(diagnostic.staticLibraryAvailability.status), 'catalog_not_installed');

  const search = await searchRuntime('tavern interior', {}, {
    assetrizzRoot: root,
    characterRigRoot: root,
    staticRoot: root,
    snapshotRoot: root,
    cacheDir: join(root, 'cache'),
    allowRemote: false,
  });
  assert.equal(search.catalogInstalled, false);
  assert.equal(search.reason, 'catalog_not_installed');
  assert.notEqual(search.reason, 'no_semantic_match');
});

test('Swarm episode casting uses real rigchar IDs that pass render preflight', async () => {
  const root = await ensureRealRigsRoot({ images: true });
  assert.ok(root, 'real rig snapshot unavailable');
  process.env.ASSETRIZZ_ROOT = root;
  process.env.ASSETRIZZ_RIGS_ROOT = root;

  const assembled = assemblePlayableEpisode({
    productionId: 'prod-cast-rigchar',
    title: 'Casting preflight',
    creativeBrief: 'Mara and Jo talk in the studio.',
    bible: {
      characters: [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }],
      approvedScreenplay: {
        scenes: [{ id: 'scene-1', title: 'Studio', lines: [{ speaker: 'mara', text: 'We start here.' }] }],
      },
    },
  });
  const bases = (assembled.stage?.actors || []).map((actor) => actor.rig?.base);
  assert.ok(bases.length >= 2);
  for (const base of bases) {
    assert.match(String(base), /^rigchar_/);
    assert.notEqual(base, 'host');
    assert.notEqual(base, 'bot');
    assert.notEqual(base, 'woman_dresses');
  }
  await prepareRenderCast(assembled);

  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 2,
    voiceEnabled: false,
    delayMs: 0,
    provider: createFixtureProvider({ delayMs: 0 }),
  });
  const production = await runner.startProduction('A short comedy where Mara and Jo share a lantern in the studio.', {
    productionId: 'prod-assetrizz-cast',
    profile: { name: 'balanced', dag: 'coalesced' },
  });
  assert.equal(production.status, 'completed');
  const swarmBases = (production.episode?.stage?.actors || []).map((actor) => actor.rig?.base);
  assert.ok(swarmBases.length >= 1);
  for (const base of swarmBases) assert.match(String(base), /^rigchar_/);
  await prepareRenderCast(production.episode);

  const published = publicizeProduction(production);
  assert.ok(published.lineage);
  assert.ok(published.assetDirector?.metrics);
  assert.ok(production.tasks.some((task) => task.role === 'asset_director'));
  const exported = exportManifestFromProject(production.episode, production);
  const lineage = verifySwarmLineage(production, production.episode, exported);
  assert.equal(lineage.ok, true, JSON.stringify(lineage.failed, null, 2));
  assert.equal(lineage.overwrite.overwritten, false);
  const metrics = published.assetDirector.metrics;
  assert.ok((metrics.assetrizzHits || 0) > 0, 'Swarm Asset Director should bind suitable AssetRizz artwork');
  const boundPaths = Object.values(production.episode?.studio?.assetrizz?.scenes || {})
    .flatMap((scene) => [scene.background?.path, ...Object.values(scene.props || {}).map((prop) => prop.path)])
    .filter(Boolean);
  assert.ok(boundPaths.length > 0, 'assembled episode should retain AssetRizz paths');
});

test('independent AssetRizz roots honor documented environment aliases', () => {
  const previous = {
    ASSETRIZZ_RIGS_ROOT: process.env.ASSETRIZZ_RIGS_ROOT,
    RIZZTV_LIBRARY_ROOT: process.env.RIZZTV_LIBRARY_ROOT,
    ASSETRIZZ_CACHE_DIR: process.env.ASSETRIZZ_CACHE_DIR,
    ASSETRIZZ_STATIC_ROOT: process.env.ASSETRIZZ_STATIC_ROOT,
  };
  process.env.ASSETRIZZ_RIGS_ROOT = '/tmp/rigs-root';
  process.env.RIZZTV_LIBRARY_ROOT = '/tmp/library-root';
  process.env.ASSETRIZZ_CACHE_DIR = '/tmp/assetrizz-cache';
  process.env.ASSETRIZZ_STATIC_ROOT = '/tmp/static-root';
  try {
    const roots = resolveAssetRoots();
    assert.equal(roots.characterRigRoot, '/tmp/rigs-root');
    assert.equal(roots.creativeLibraryRoot, '/tmp/library-root');
    assert.equal(roots.cacheDir, '/tmp/assetrizz-cache');
    assert.equal(roots.staticRoot, '/tmp/static-root');
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('runtime status distinguishes a missing local static catalog', async () => {
  const diagnostic = await diagnoseRuntime({
    assetrizzRoot: 'data/real-rigs',
    characterRigRoot: 'data/real-rigs',
    staticRoot: 'data/real-rigs',
    snapshotRoot: 'data/real-rigs',
    allowRemote: false,
    remoteAvailable: false,
  });
  if (diagnostic.staticLibraryAvailability?.manifestPresent) {
    assert.equal(diagnostic.catalogInstalled, true);
  } else {
    assert.equal(diagnostic.reason, 'catalog_not_installed');
    assert.equal(diagnostic.catalogInstalled, false);
  }
});
