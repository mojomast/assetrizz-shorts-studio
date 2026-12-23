// Asset Director, swarm lineage proof, and human asset-browser contract.
// Fixture resolvers only; no paid inference and no network fetches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssetDirector, identifyResourceRequests, RESOLUTION_PRIORITIES } from '../lib/swarm/asset-director.mjs';
import {
  ProductionLineageTracker,
  verifySwarmLineage,
  detectSequentialOverwrite,
  runSentinelLineageProof,
  proveSequentialOverwriteDetected,
  assembleFromAcceptedArtifacts,
  exportManifestFromProject,
  SENTINEL,
} from '../lib/swarm/lineage.mjs';
import {
  SEARCH_ENDPOINT,
  AVAILABILITY_ENDPOINT,
  FILTER_KEYS,
  buildSearchQuery,
  matchesFilters,
  filterAssets,
  normalizeFilters,
} from '../public/asset-browser.mjs';

const TAVERN_BRIEF = {
  productionId: 'prod-tavern-reuse',
  brief: 'A tavern conversation with shared furniture across two scenes.',
  stylePack: 'cozy_cartoon',
  location: 'tavern interior',
};

const TAVERN_SCENES = [
  {
    id: 'scene-1',
    location: 'tavern interior',
    furniture: ['wooden table', 'wooden chair'],
    props: ['cooking pot', 'barrel'],
    handProps: [{ subject: 'tankard', characterId: 'mara' }],
    environmentDetails: ['hearth glow'],
  },
  {
    id: 'scene-2',
    location: 'tavern interior',
    furniture: ['wooden table', 'wooden chair'],
    props: ['cooking pot', 'broken appliance'],
  },
];

function fixtureResolver(overrides = {}) {
  const catalog = [
    { slug: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide', subject: 'tavern interior', category: 'backgrounds', style_pack: 'cozy_cartoon', path: 'assets/cozy_cartoon/backgrounds/scene/tavern_interior_wide.png', width: 1280, height: 720, source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/furniture/wooden_table', subject: 'wooden table', category: 'furniture', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/furniture/wooden_chair', subject: 'wooden chair', category: 'furniture', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/props/cooking_pot', subject: 'cooking pot', category: 'props', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/props/barrel', subject: 'barrel', category: 'props', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/props/tankard', subject: 'tankard', category: 'props', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'cozy_cartoon/vfx/hearth_glow', subject: 'hearth glow', category: 'visual_effects', style_pack: 'cozy_cartoon', source: 'assetrizz', localAvailable: true },
    { slug: 'pixel/props/generic_crate', subject: 'crate', category: 'props', style_pack: 'pixel', source: 'assetrizz', localAvailable: true },
  ];
  return {
    availability: async () => overrides.availability || {
      catalogInstalled: true,
      status: 'ready',
      manifestEntryCount: 17337,
      locallyAvailableFiles: 120,
    },
    resolve: async request => {
      if (typeof overrides.resolve === 'function') return overrides.resolve(request, catalog);
      const needle = String(request.subject || '').toLowerCase();
      const candidates = catalog.filter(item => {
        const hay = `${item.subject} ${item.slug} ${item.category}`.toLowerCase();
        return needle.split(/\s+/).every(token => hay.includes(token) || hay.includes(token.replace(/s$/, '')));
      });
      return {
        candidates,
        match: candidates[0] || null,
        rationale: candidates[0] ? `Matched ${candidates[0].slug}` : 'No semantic match',
        diagnosis: candidates[0] ? 'matched' : 'no_semantic_match',
        confidence: candidates[0] ? 0.91 : 0,
      };
    },
  };
}

test('identifyResourceRequests collects backgrounds, furniture, props, hand props and environment details', () => {
  const requests = identifyResourceRequests(TAVERN_BRIEF, TAVERN_SCENES);
  const kinds = new Set(requests.map(item => item.kind));
  assert.ok(kinds.has('background'));
  assert.ok(kinds.has('furniture'));
  assert.ok(kinds.has('prop'));
  assert.ok(kinds.has('hand_prop'));
  assert.ok(kinds.has('environment'));
  assert.equal(requests.filter(item => item.subject === 'tavern interior').length, 2);
});

test('Asset Director deduplicates equivalent cross-scene requests and reports reuse metrics', async () => {
  const director = createAssetDirector({ resolver: fixtureResolver() });
  const result = await director.resolveProduction({ brief: TAVERN_BRIEF, scenes: TAVERN_SCENES });
  const manifest = result.productionResourceManifest;
  const tavern = Object.values(manifest.resources).find(resource => resource.subject === 'tavern interior');
  const pot = Object.values(manifest.resources).find(resource => resource.subject === 'cooking pot');
  const table = Object.values(manifest.resources).find(resource => resource.subject === 'wooden table');

  assert.ok(tavern, 'tavern background resolved');
  assert.deepEqual(tavern.scenes, ['scene-1', 'scene-2']);
  assert.equal(tavern.selected.slug, 'cozy_cartoon/backgrounds/scene/tavern_interior_wide');
  assert.equal(tavern.selected.priority, 'assetrizz');
  assert.ok(Object.isFrozen(tavern));
  assert.ok(Object.isFrozen(tavern.selected));
  assert.equal(manifest.sceneBindings['scene-1'].background, tavern.resourceId);
  assert.equal(manifest.sceneBindings['scene-2'].background, tavern.resourceId);
  assert.equal(pot.scenes.length, 2);
  assert.equal(table.scenes.length, 2);

  const metrics = director.getMetrics();
  assert.ok(metrics.assetrizzHits >= 1);
  assert.ok(metrics.duplicatesAvoided >= 3, `expected duplicate avoidance, got ${metrics.duplicatesAvoided}`);
  assert.ok(metrics.crossSceneReuses >= 3, `expected cross-scene reuse, got ${metrics.crossSceneReuses}`);
  assert.equal(typeof metrics.avgLookupMs, 'number');
  assert.equal(typeof metrics.cacheHitRate, 'number');
  assert.ok(metrics.cacheHitRate > 0, 'repeated lookups should hit the director cache');

  const broken = Object.values(manifest.resources).find(resource => resource.subject === 'broken appliance');
  assert.ok(broken);
  assert.equal(broken.selected.priority, 'procedural_svg');
  assert.match(broken.rationale, /generated an original editable fallback/i);
  assert.ok(metrics.generatedSvgs >= 1);
  assert.ok(metrics.failedSearches >= 1);
});

test('human lock blocks replace and style changes; unlocked replace records provenance', async () => {
  const director = createAssetDirector({ resolver: fixtureResolver() });
  await director.resolveProduction({ brief: TAVERN_BRIEF, scenes: TAVERN_SCENES });
  const pot = Object.values(director.getManifest().resources).find(resource => resource.subject === 'cooking pot');
  director.lockResource(pot.resourceId);
  assert.equal(director.getManifest().resources[pot.resourceId].locked, true);

  assert.throws(
    () => director.replaceResource(pot.resourceId, { slug: 'cozy_cartoon/props/barrel', source: 'assetrizz' }),
    err => err.code === 'locked',
  );
  await assert.rejects(
    () => director.changeStyle(pot.resourceId, 'pixel_adventure'),
    err => err.code === 'locked',
  );
  await assert.rejects(
    () => director.generateAlternative(pot.resourceId),
    err => err.code === 'locked',
  );

  const chair = Object.values(director.getManifest().resources).find(resource => resource.subject === 'wooden chair');
  const replaced = director.replaceResource(chair.resourceId, {
    slug: 'cozy_cartoon/furniture/stool',
    source: 'human_pinned',
    stylePack: 'cozy_cartoon',
    rationale: 'Human swapped the chair for a stool.',
  });
  assert.equal(replaced.resources[chair.resourceId].selected.slug, 'cozy_cartoon/furniture/stool');
  assert.equal(replaced.resources[chair.resourceId].selected.priority, 'human_pinned');
  assert.equal(replaced.resources[chair.resourceId].humanOverride.action, 'replace');
});

test('human-pinned resources outrank AssetRizz and missing catalogs are not reported as no-match', async () => {
  const director = createAssetDirector({
    resolver: fixtureResolver({
      availability: { catalogInstalled: false, status: 'catalog_not_installed', manifestEntryCount: 0 },
    }),
  });
  const pinned = await director.resolveProduction({
    brief: {
      ...TAVERN_BRIEF,
      pinnedResources: [{ subject: 'cooking pot', slug: SENTINEL.assetSlug, source: 'human_pinned' }],
    },
    scenes: [{ id: 'scene-1', location: 'tavern interior', props: ['cooking pot', 'quantum flux capacitor'] }],
  });
  const pot = Object.values(pinned.productionResourceManifest.resources).find(resource => resource.subject === 'cooking pot');
  assert.equal(pot.selected.priority, 'human_pinned');
  assert.equal(pot.selected.slug, SENTINEL.assetSlug);

  const missingCatalog = Object.values(pinned.productionResourceManifest.resources).find(resource => resource.subject === 'tavern interior');
  assert.notEqual(missingCatalog.diagnosis, 'no_semantic_match');
  assert.ok(['catalog_not_installed', 'procedural_svg', 'temporary_fallback'].includes(missingCatalog.selected.priority) || missingCatalog.diagnosis === 'catalog_not_installed');
  assert.ok(director.getMetrics().unavailableCatalogs >= 1);
  assert.match(missingCatalog.rationale + missingCatalog.selected.rationale, /catalog|fallback|generated/i);
});

test('creative library is used after AssetRizz miss and generic crates are not accepted for narrative objects', async () => {
  const libraryItems = [];
  const director = createAssetDirector({
    resolver: fixtureResolver({
      resolve: async request => {
        if (/espresso/i.test(request.subject)) {
          return { candidates: [{ slug: 'pixel/props/generic_crate', subject: 'crate', category: 'props', source: 'assetrizz' }], match: null };
        }
        return { candidates: [], match: null, diagnosis: 'no_semantic_match' };
      },
    }),
    library: {
      search: async subject => (/espresso/i.test(subject)
        ? [{ id: 'lib-espresso-machine', slug: 'library/espresso_machine', name: 'espresso machine', subject: 'espresso machine', source: 'creative_library' }]
        : []),
      save: async item => { libraryItems.push(item); return item; },
    },
  });
  const result = await director.resolveProduction({
    brief: { productionId: 'prod-library', stylePack: 'cozy_cartoon' },
    scenes: [{ id: 'scene-1', props: ['espresso machine'] }],
  });
  const espresso = Object.values(result.productionResourceManifest.resources)[0];
  assert.equal(espresso.selected.priority, 'creative_library');
  assert.equal(espresso.selected.slug, 'library/espresso_machine');
  assert.equal(director.getMetrics().creativeLibraryHits, 1);
  assert.notEqual(espresso.selected.slug, 'pixel/props/generic_crate');

  const saved = await director.saveToLibrary(espresso.resourceId);
  assert.equal(saved.id, 'library/espresso_machine');
  assert.equal(libraryItems.length, 1);

  director.reuseAcrossScenes(espresso.resourceId, ['scene-2']);
  assert.deepEqual(director.getManifest().resources[espresso.resourceId].scenes, ['scene-1', 'scene-2']);
});

test('Observatory view reports per-scene selections, rationale and execution metrics', async () => {
  const director = createAssetDirector({ resolver: fixtureResolver() });
  await director.resolveProduction({ brief: TAVERN_BRIEF, scenes: TAVERN_SCENES });
  const view = director.getObservatoryView();
  assert.equal(view.role, 'asset_director');
  assert.ok(view.scenes.length >= 2);
  const scene1 = view.scenes.find(scene => scene.sceneId === 'scene-1');
  assert.ok(scene1.requested.includes('tavern interior'));
  assert.ok(scene1.selected.some(item => item.slug === 'cozy_cartoon/backgrounds/scene/tavern_interior_wide'));
  assert.ok(scene1.selected.every(item => item.rationale && item.source));
  for (const key of [
    'assetrizzHits', 'creativeLibraryHits', 'compositions', 'generatedSvgs', 'failedSearches',
    'missingLocalFiles', 'unavailableCatalogs', 'duplicatesAvoided', 'crossSceneReuses',
    'avgLookupMs', 'cacheHitRate',
  ]) {
    assert.equal(typeof view.metrics[key], 'number', key);
  }
  assert.ok(view.events.some(event => event.type === 'asset.discovered'));
  assert.deepEqual(RESOLUTION_PRIORITIES, [
    'human_pinned', 'assetrizz', 'creative_library', 'composed', 'procedural_svg', 'temporary_fallback',
  ]);
});

test('composition uses existing table and chair artwork for a furniture request', async () => {
  const director = createAssetDirector({
    resolver: {
      availability: async () => ({ catalogInstalled: true, status: 'ready' }),
      resolve: async () => ({
        candidates: [
          { slug: 'cozy_cartoon/furniture/wooden_table', subject: 'wooden table', category: 'furniture', style_pack: 'cozy_cartoon' },
          { slug: 'cozy_cartoon/furniture/wooden_chair', subject: 'wooden chair', category: 'furniture', style_pack: 'cozy_cartoon' },
        ],
      }),
    },
  });
  const result = await director.resolveProduction({
    brief: { productionId: 'prod-compose' },
    scenes: [{ id: 'scene-1', furniture: ['cafe furniture'] }],
  });
  const furniture = Object.values(result.productionResourceManifest.resources)[0];
  assert.equal(furniture.selected.priority, 'composed');
  assert.match(furniture.selected.slug, /^composed:/);
  assert.equal(director.getMetrics().compositions, 1);
});

test('ProductionLineageTracker records submission, acceptance, assembly and export', () => {
  const tracker = new ProductionLineageTracker('prod-track');
  tracker.recordSubmission({ artifactId: 'a1', authoringRole: 'head_writer', payload: { screenplay: { scenes: [] } } });
  tracker.recordAcceptance({ artifactId: 'a1', authoringRole: 'head_writer', payload: { screenplay: { scenes: [] } } });
  tracker.recordAssembly({ lines: [] });
  tracker.recordExport({ screenplayLines: [] });
  const snap = tracker.snapshot();
  assert.equal(snap.submissions.length, 1);
  assert.equal(snap.acceptances.length, 1);
  assert.ok(snap.assembly);
  assert.ok(snap.exported);
});

test('sentinel specialist outputs survive swarm assembly and export unchanged', () => {
  const proof = runSentinelLineageProof();
  assert.equal(proof.ok, true, JSON.stringify(proof.verification.failed, null, 2));
  assert.equal(proof.survived.screenplayLine, true);
  assert.equal(proof.survived.assetSlug, true);
  assert.equal(proof.survived.cameraZoom, true);
  assert.equal(proof.survived.motionCue, true);
  assert.ok(proof.assembledProject.consumedSwarmArtifacts);
  assert.ok(proof.assembledProject.lines.some(line => line.text.includes('SENTINEL_LINE_7f3a9c')));
  assert.ok(JSON.stringify(proof.exportedManifest).includes(SENTINEL.assetSlug));
  assert.ok(proof.exportedManifest.cameraZooms.includes(SENTINEL.cameraZoom));
  assert.ok(proof.exportedManifest.motionCues.includes(SENTINEL.motionCue));
  assert.equal(proof.verification.overwrite.overwritten, false);

  const assembled = assembleFromAcceptedArtifacts(proof.production);
  const exported = exportManifestFromProject(assembled, proof.production);
  const verified = verifySwarmLineage(proof.production, assembled, exported);
  assert.equal(verified.ok, true);
});

test('lineage verifier flags silent sequential overwrite of accepted swarm artifacts', () => {
  const flagged = proveSequentialOverwriteDetected();
  assert.equal(flagged.ok, true);
  assert.equal(flagged.verification.ok, false);
  assert.equal(flagged.verification.overwrite.overwritten, true);
  const codes = flagged.verification.overwrite.reasons.map(reason => reason.code);
  assert.ok(codes.includes('screenplay_overwrite') || codes.includes('duplicated_sequential_generation'));
  assert.ok(codes.includes('asset_overwrite') || codes.includes('camera_overwrite') || codes.includes('motion_overwrite'));

  const production = flagged.verification.tracker ? runSentinelLineageProof().production : null;
  const sequential = {
    generatedBy: 'sequential',
    source: 'sequential-director',
    lines: [{ text: 'Independent sequential dialogue.' }],
    props: [{ slug: 'procedural/generic-crate' }],
  };
  const overwrite = detectSequentialOverwrite(runSentinelLineageProof().production, sequential);
  assert.equal(overwrite.overwritten, true);
  void production;
});

test('asset browser query contract encodes every required filter against the shared endpoints', () => {
  assert.equal(SEARCH_ENDPOINT, '/api/assetrizz/search');
  assert.equal(AVAILABILITY_ENDPOINT, '/api/assetrizz/availability');
  assert.deepEqual([...FILTER_KEYS], [
    'category', 'subject', 'stylePack', 'resolution', 'transparency',
    'backgroundType', 'compatibility', 'source', 'availability',
    'favorites', 'recentlyUsed',
  ]);

  const query = buildSearchQuery({
    q: 'tavern interior',
    category: 'backgrounds',
    subject: 'tavern',
    stylePack: 'cozy_cartoon',
    resolution: 'hd',
    transparency: 'opaque',
    backgroundType: 'complete_scene',
    compatibility: 'cozy_cartoon',
    source: 'assetrizz',
    availability: 'local',
    favorites: true,
    recentlyUsed: true,
    limit: 24,
    offset: 0,
  });
  assert.equal(query.endpoint, SEARCH_ENDPOINT);
  assert.match(query.url, /^\/api\/assetrizz\/search\?/);
  for (const key of ['q', 'category', 'subject', 'stylePack', 'resolution', 'transparency', 'backgroundType', 'compatibility', 'source', 'availability', 'favorites', 'recentlyUsed', 'limit', 'offset']) {
    assert.equal(query.params.has(key), true, key);
  }
  assert.equal(query.params.get('stylePack'), 'cozy_cartoon');
  assert.equal(query.params.get('backgroundType'), 'complete_scene');
  assert.equal(normalizeFilters({ style_pack: 'pixel' }).stylePack, 'pixel');
});

test('asset browser filters distinguish complete scenes, parallax layers, favorites and availability', () => {
  const items = [
    { slug: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide', subject: 'tavern interior', category: 'backgrounds', subcategory: 'scene', style_pack: 'cozy_cartoon', width: 1280, height: 720, source: 'assetrizz', localAvailable: true, transparent: false },
    { slug: 'cozy_cartoon/backgrounds/parallax/forest_sky', subject: 'forest sky', category: 'backgrounds', subcategory: 'parallax', style_pack: 'cozy_cartoon', width: 1280, height: 720, source: 'assetrizz', localAvailable: true, layer: 'sky' },
    { slug: 'cozy_cartoon/props/cooking_pot', subject: 'cooking pot', category: 'props', style_pack: 'cozy_cartoon', width: 256, height: 256, source: 'assetrizz', localAvailable: false, transparent: true },
    { slug: 'library/espresso_machine', subject: 'espresso machine', category: 'props', stylePack: 'studio', width: 512, height: 512, source: 'creative_library', localAvailable: true },
  ];

  const scenes = filterAssets(items, { category: 'backgrounds', backgroundType: 'complete_scene' });
  assert.equal(scenes.length, 1);
  assert.equal(scenes[0].subject, 'tavern interior');

  const parallax = filterAssets(items, { backgroundType: 'parallax' });
  assert.equal(parallax.length, 1);
  assert.equal(parallax[0].subcategory, 'parallax');

  const missing = filterAssets(items, { availability: 'missing' });
  assert.equal(missing.length, 1);
  assert.equal(missing[0].slug, 'cozy_cartoon/props/cooking_pot');

  const library = filterAssets(items, { source: 'creative_library' });
  assert.equal(library.length, 1);

  const favorite = filterAssets(items, { favorites: true }, { favorites: ['cozy_cartoon/props/cooking_pot'] });
  assert.equal(favorite.length, 1);

  const recent = filterAssets(items, { recentlyUsed: true }, { recentlyUsed: ['library/espresso_machine'] });
  assert.equal(recent.length, 1);

  assert.equal(matchesFilters(items[0], { q: 'tavern cozy', stylePack: 'cozy_cartoon' }), true);
  assert.equal(matchesFilters(items[2], { transparency: 'transparent', resolution: 'small' }), true);
  assert.equal(matchesFilters(items[0], { q: 'spaceship' }), false);
});
