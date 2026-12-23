import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, copyFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';

import {
  PINNED_ASSETRIZZ_COMMIT,
  AVAILABILITY_REASONS,
  diagnoseAvailability,
  classifyAvailability,
  detectLayout,
  resolveAssetRoots,
} from '../lib/assetrizz/availability.mjs';
import {
  fetchPinned,
  retrieveAsset,
  syncCatalogMetadata,
  syncFullLibrary,
  pinnedRawUrl,
} from '../lib/assetrizz/catalog-sync.mjs';
import { openAssetIndex } from '../lib/assetrizz/index.mjs';
import { searchAssets, normalizeQuery, detectIntent, detectNegativeGuards } from '../lib/assetrizz/search.mjs';
import {
  UPSTREAM_STYLE_PACK_IDS,
  STYLE_PACKS,
  stylesCompatible,
  compatibleStylePacks,
  fallbackSvgHints,
  assertNoArbitraryMix,
  buildCompatibilityMatrix,
} from '../lib/assetrizz/style-matrix.mjs';
import {
  resolveCreativeResource,
  provenanceForAssetRizz,
  attachPublicationManifest,
  RESOLUTION_PRIORITIES,
} from '../lib/assetrizz/policy.mjs';

const PIN = PINNED_ASSETRIZZ_COMMIT;
const MANIFEST_URL = pinnedRawUrl('assets/manifest.jsonl', PIN);
const CATALOG_URL = pinnedRawUrl('gallery/data/catalog.json', PIN);

async function download(url, dest) {
  const res = await fetch(url, { headers: { 'User-Agent': 'assetrizz-shorts-test/1.0' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(dest, buf);
  return buf;
}

async function ensurePinnedMetadata(dir) {
  const manifest = join(dir, 'manifest.jsonl');
  const catalog = join(dir, 'catalog.json');
  const localManifest = '/tmp/assetrizz-pin/manifest.jsonl';
  const localCatalog = '/tmp/assetrizz-pin/catalog.json';
  if (existsSync(localManifest)) await copyFile(localManifest, manifest);
  else await download(MANIFEST_URL, manifest);
  if (existsSync(localCatalog)) await copyFile(localCatalog, catalog);
  else await download(CATALOG_URL, catalog);
  return { manifest, catalog };
}

function parseJsonl(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => JSON.parse(l));
}

let shared;

test.before(async () => {
  const dir = await mkdtemp(join(tmpdir(), 'assetrizz-director-'));
  const meta = await ensurePinnedMetadata(dir);
  const dbPath = join(dir, 'assets.sqlite');
  const index = openAssetIndex({ dbPath, manifestPath: meta.manifest, pinnedCommit: PIN });
  shared = { dir, meta, index, rows: parseJsonl(await readFile(meta.manifest, 'utf8')), catalog: JSON.parse(await readFile(meta.catalog, 'utf8')) };
});

test.after(async () => {
  shared?.index?.close();
  if (shared?.dir) await rm(shared.dir, { recursive: true, force: true });
});

test('pinned upstream inventory counts match the verified snapshot', () => {
  const { rows, catalog } = shared;
  assert.equal(rows.length, 17337);
  assert.equal(new Set(rows.map((r) => r.slug)).size, 17337);
  assert.equal(new Set(rows.map((r) => r.path)).size, 17337);
  assert.equal(new Set(rows.map((r) => r.sha256)).size, 17337);
  const styles = new Set(rows.map((r) => r.style_pack));
  const cats = new Set(rows.map((r) => r.category));
  assert.equal(styles.size, 23);
  assert.equal(cats.size, 18);
  assert.equal(rows.filter((r) => r.category === 'backgrounds' && r.subcategory === 'scene').length, 629);
  assert.equal(rows.filter((r) => r.category === 'backgrounds' && r.subcategory === 'parallax').length, 359);
  const props = rows.filter((r) => r.category === 'props');
  const furniture = rows.filter((r) => r.category === 'furniture');
  assert.equal(props.length, 1838);
  assert.equal(furniture.length, 818);
  assert.equal(props.length + furniture.length, 2656);
  assert.equal(new Set([...props, ...furniture].map((r) => r.subject)).size, 1534);
  assert.equal(catalog.characters.length, 1932);
  assert.equal(catalog.accessories.length, 580);
  assert.equal(catalog.clothing.length, 359);
  assert.equal(catalog.accessories.filter((a) => a.slot === 'right_hand_prop').length, 88);
  assert.equal(catalog.accessories.filter((a) => a.slot === 'left_hand_prop').length, 76);
  assert.equal(UPSTREAM_STYLE_PACK_IDS.length, 23);
});

test('character-only snapshot reports catalog_not_installed rather than no semantic match', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'rig-only-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'data'), { recursive: true });
  await mkdir(join(root, 'assets', 'characters', 'rigchar_001_average_workwear'), { recursive: true });
  await writeFile(join(root, 'data', 'catalog.json'), JSON.stringify({
    version: 1, characters: [{ id: 'rigchar_001_average_workwear' }], accessories: [], clothing: [],
  }));
  await writeFile(join(root, 'assets', 'characters', 'rigchar_001_average_workwear', 'rig.json'), '{}');

  const layout = detectLayout(root);
  assert.equal(layout.kind, 'character_snapshot');
  assert.equal(layout.manifestPath, null);

  const diagnostic = await diagnoseAvailability({
    assetrizzRoot: root,
    characterRigRoot: root,
    staticRoot: root,
    snapshotRoot: root,
    cacheDir: join(root, 'cache'),
    remoteAvailable: true,
    pinnedCommit: PIN,
  });

  assert.equal(diagnostic.pinnedCommit, PIN);
  assert.equal(diagnostic.characterAvailability.status, 'available');
  assert.equal(diagnostic.characterAvailability.localRigs, 1);
  assert.equal(diagnostic.staticLibraryAvailability.manifestPresent, false);
  assert.equal(diagnostic.staticLibraryAvailability.status, AVAILABILITY_REASONS.catalog_not_installed);
  assert.equal(diagnostic.manifestEntryCount, 0);
  assert.equal(diagnostic.missingFiles, null);
  assert.notEqual(diagnostic.staticLibraryAvailability.status, AVAILABILITY_REASONS.no_semantic_match);

  const search = searchAssets(null, 'tavern interior', {}, {
    catalogInstalled: false,
    availability: diagnostic,
  });
  assert.equal(search.reason, AVAILABILITY_REASONS.catalog_not_installed);
  assert.equal(search.matches.length, 0);
  assert.match(search.rationale, /not evidence/i);

  const resolved = resolveCreativeResource(
    { query: 'tavern interior', role: 'background' },
    { catalogInstalled: false, availability: diagnostic, generateSvg: false },
  );
  assert.equal(resolved.ok, false);
  assert.equal(resolved.reason, AVAILABILITY_REASONS.catalog_not_installed);
  assert.notEqual(resolved.reason, AVAILABILITY_REASONS.no_semantic_match);
});

test('availability reasons stay distinct and ASSETRIZZ_ROOT compatibility is preserved', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'roots-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const previous = process.env.ASSETRIZZ_ROOT;
  process.env.ASSETRIZZ_ROOT = root;
  t.after(() => {
    if (previous === undefined) delete process.env.ASSETRIZZ_ROOT;
    else process.env.ASSETRIZZ_ROOT = previous;
  });
  const roots = resolveAssetRoots({});
  assert.equal(roots.compatRoot, root);
  assert.equal(roots.characterRigRoot, root);
  assert.equal(roots.staticRoot, root);

  assert.equal(classifyAvailability({ catalogPresent: false, catalogInstalled: false }), AVAILABILITY_REASONS.catalog_not_installed);
  assert.equal(classifyAvailability({ catalogPresent: true, catalogReadable: false, catalogInstalled: false }), AVAILABILITY_REASONS.catalog_unavailable);
  assert.equal(classifyAvailability({
    catalogPresent: true, catalogReadable: true, catalogInstalled: true, semanticMatch: true, suitable: true,
    resourceListed: true, localFilePresent: false, remoteAvailable: true,
  }), AVAILABILITY_REASONS.matching_resource_unavailable_locally);
  assert.equal(classifyAvailability({
    catalogPresent: true, catalogReadable: true, catalogInstalled: true, semanticMatch: true, suitable: true,
    resourceListed: true, localFilePresent: false, remoteAvailable: false,
  }), AVAILABILITY_REASONS.catalog_installed_resource_missing);
  assert.equal(classifyAvailability({
    catalogPresent: true, catalogReadable: true, catalogInstalled: true, semanticMatch: true, suitable: false,
  }), AVAILABILITY_REASONS.matching_artwork_unsuitable);
  assert.equal(classifyAvailability({
    catalogPresent: true, catalogReadable: true, catalogInstalled: true, semanticMatch: false,
  }), AVAILABILITY_REASONS.no_semantic_match);
  assert.equal(classifyAvailability({
    catalogPresent: true, catalogReadable: true, catalogInstalled: true, semanticMatch: true, validationOk: false,
  }), AVAILABILITY_REASONS.resource_validation_failed);
});

test('SQLite FTS5 index builds once and serves repeated searches without reparsing', () => {
  const { index } = shared;
  const built = index.stats();
  assert.equal(built.entryCount, 17337);
  assert.equal(built.parseCount, 1);
  const started = Date.now();
  for (let i = 0; i < 40; i += 1) {
    const hits = index.ftsSearch('"tavern" OR "clock"', { category: undefined }, 10);
    assert.ok(hits.length > 0);
  }
  const elapsed = Date.now() - started;
  index.ensureBuilt(shared.meta.manifest);
  assert.equal(index.stats().parseCount, 1);
  assert.equal(index.stats().buildCount, 1);
  assert.ok(elapsed < 2000, `40 FTS searches took ${elapsed}ms`);
  const tavern = index.getBySubject('tavern_interior');
  assert.ok(tavern.length >= 7);
  assert.ok(tavern.every((row) => row.path.includes('/backgrounds/scene/')));
});

test('semantic search finds intended subjects and explains ranking', () => {
  const { index } = shared;
  const cases = [
    ['Cafe furniture', ['wooden_table', 'dining_table', 'wooden_chair', 'armchair', 'rocking_chair']],
    ['Old grandfather clock', ['longcase_clock']],
    ['Library shelving', ['bookshelf', 'tall_bookshelf']],
    ['Kitchen shelving', ['kitchen_hutch', 'spice_shelf']],
    ['Magical cooking vessel', ['cauldron']],
    ['Space station hallway', ['sci_fi_corridor']],
    ['Old-fashioned inn', ['tavern_interior']],
    ['Storage container', ['crate', 'chest']],
  ];
  for (const [query, subjects] of cases) {
    const result = searchAssets(index, query, { limit: 8, styleMode: 'prefer' }, { catalogInstalled: true, preferredStyle: 'cozy_cartoon' });
    assert.equal(result.catalogInstalled, true, query);
    assert.ok(result.matches.length > 0, `${query} returned no matches: ${result.rationale}`);
    const topSubjects = result.matches.slice(0, 5).map((m) => m.subject);
    assert.ok(subjects.some((s) => topSubjects.includes(s)), `${query} top subjects ${topSubjects.join(',')} expected one of ${subjects.join(',')}`);
    assert.ok(result.matches[0].rationale.length > 0, query);
    assert.ok(result.matches[0].score > 0, query);
  }
  assert.equal(detectIntent('Cafe furniture')?.id, 'cafe_furniture');
  assert.equal(normalizeQuery('Old_Grandfather-Clock').text.includes('clock'), true);
});

test('semantic guardrails refuse espresso/pot, telephone/clock and railway/village substitutions', () => {
  const { index } = shared;
  const espresso = searchAssets(index, 'espresso machine', { limit: 8 }, { catalogInstalled: true });
  assert.equal(espresso.matches.some((m) => m.subject === 'cooking_pot' || m.subject === 'cauldron'), false);
  assert.ok(detectNegativeGuards('espresso machine').some((g) => g.id === 'espresso_is_not_cooking_pot'));
  if (espresso.matches.length === 0) assert.equal(espresso.reason, AVAILABILITY_REASONS.no_semantic_match);

  const phone = searchAssets(index, 'telephone', { limit: 8 }, { catalogInstalled: true });
  assert.equal(phone.matches.some((m) => m.subject === 'wall_clock' || m.subject === 'longcase_clock'), false);
  assert.ok(detectNegativeGuards('desk telephone').some((g) => g.id === 'telephone_is_not_wall_clock'));

  const railway = searchAssets(index, 'railway station', { limit: 8 }, { catalogInstalled: true, preferredStyle: 'cozy_cartoon' });
  assert.equal(railway.matches.some((m) => m.subject === 'village_street'), false);
  assert.ok(detectNegativeGuards('railway station').some((g) => g.id === 'railway_is_not_village_street'));
});

test('style matrix covers 23 packs and blocks arbitrary pixel/watercolor mixing', () => {
  assert.equal(Object.keys(STYLE_PACKS).filter((id) => id !== 'riggable_puppet').length, 23);
  assert.equal(stylesCompatible('cozy_cartoon', 'cozy_cartoon', 'strict').ok, true);
  assert.equal(stylesCompatible('cozy_cartoon', 'pixel_16bit', 'strict').ok, false);
  assert.equal(stylesCompatible('cozy_cartoon', 'storybook_gouache', 'prefer').ok, false);
  assert.equal(stylesCompatible('cozy_cartoon', 'cel_shaded_anime', 'prefer').ok, true);
  assert.equal(stylesCompatible('pixel_16bit', 'ink_watercolor', 'flexible').ok, false);
  assert.equal(stylesCompatible('pixel_16bit', 'ink_watercolor', 'mixed_media').ok, true);
  assert.equal(stylesCompatible('riggable_puppet', 'cozy_cartoon', 'prefer').ok, true);
  assert.equal(stylesCompatible('riggable_puppet', 'pixel_32', 'prefer').ok, false);
  const prefer = compatibleStylePacks('cozy_cartoon', 'prefer');
  assert.ok(prefer.includes('cozy_cartoon'));
  assert.ok(prefer.includes('cel_shaded_anime'));
  assert.equal(prefer.includes('pixel_16bit'), false);
  const hints = fallbackSvgHints('cozy_cartoon');
  assert.equal(hints.lineWeight, 3);
  assert.ok(hints.palette.length >= 4);
  const mix = assertNoArbitraryMix(['pixel_16bit', 'ink_watercolor', 'isometric_voxel'], 'prefer');
  assert.equal(mix.ok, false);
  const matrix = buildCompatibilityMatrix('strict');
  assert.equal(matrix.matrix.dark_scifi.dark_scifi.ok, true);
  assert.equal(matrix.matrix.dark_scifi.cozy_cartoon.ok, false);
});

test('six-priority policy preserves pins, prefers AssetRizz, and records SVG fallback reasons', () => {
  const { index } = shared;
  assert.equal(RESOLUTION_PRIORITIES.length, 6);

  const pinned = resolveCreativeResource({
    query: 'wooden chair',
    humanSelection: {
      slug: 'cozy_cartoon/furniture/seat/wooden_chair_plain',
      path: 'assets/cozy_cartoon/props/object/wooden_chair_plain.png',
      sha256: 'abc',
      license: 'original, generated for Kyle Durepos',
    },
  }, { index, catalogInstalled: true });
  assert.equal(pinned.priority, 1);
  assert.equal(pinned.source, 'human_pinned');

  const tavern = resolveCreativeResource(
    { query: 'Old-fashioned inn', role: 'background', style: 'cozy_cartoon', styleMode: 'prefer' },
    { index, catalogInstalled: true, preferredStyle: 'cozy_cartoon', pinnedCommit: PIN },
  );
  assert.equal(tavern.source, 'assetrizz');
  assert.equal(tavern.priority, 2);
  assert.equal(tavern.resource.subject, 'tavern_interior');
  assert.equal(tavern.provenance.sourceCommit, PIN);
  assert.equal(tavern.provenance.sourceRepo, 'https://github.com/mojomast/assetrizz');
  assert.ok(tavern.provenance.contentSha256);
  assert.ok(tavern.provenance.path.includes('tavern_interior'));

  const library = resolveCreativeResource(
    { query: 'espresso machine', role: 'hero' },
    {
      index, catalogInstalled: true,
      creativeLibraryHits: [{ id: 'espresso-hero', version: '1.0.0', status: 'published', hash: 'libhash', license: 'studio' }],
    },
  );
  assert.equal(library.source, 'creative_library');
  assert.equal(library.priority, 3);

  const composed = resolveCreativeResource(
    { query: 'espresso machine', role: 'hero' },
    {
      index, catalogInstalled: true,
      composeCandidates: [{ id: 'composed-espresso', transforms: ['recolor', 'label'], sha256: 'c0ffee', license: 'studio' }],
    },
  );
  assert.equal(composed.source, 'composed');
  assert.equal(composed.priority, 4);

  const gap = resolveCreativeResource(
    { query: 'espresso machine', role: 'hero', style: 'cozy_cartoon' },
    { index, catalogInstalled: true, preferredStyle: 'cozy_cartoon' },
  );
  assert.equal(gap.source, 'procedural_svg');
  assert.equal(gap.priority, 5);
  assert.ok(gap.fallbackReason);
  assert.notEqual(gap.resource.subject, 'cooking_pot');

  const crate = resolveCreativeResource(
    { query: 'antique radio', role: 'hero', important: true },
    {
      index: {
        stats: () => ({ entryCount: 1 }),
        getBySubject: () => [],
        ftsSearch: () => [{
          slug: 'cozy_cartoon/props/object/crate_plain',
          path: 'assets/cozy_cartoon/props/object/crate_plain.png',
          subject: 'crate', category: 'props', style_pack: 'cozy_cartoon',
          width: 384, height: 384, tags: ['crate'], description: 'crate', sha256: '11', license: 'original, generated for Kyle Durepos',
          frame_info: { kind: 'single', grid: [1, 1] },
        }],
      },
      catalogInstalled: true,
    },
  );
  assert.notEqual(crate.resource?.subject, 'crate');
  assert.ok(['procedural_svg', 'temporary_fallback'].includes(crate.source) || crate.ok === false);

  const temporary = resolveCreativeResource(
    { query: 'espresso machine', role: 'hero', allowTemporaryFallback: true },
    { index, catalogInstalled: true, generateSvg: false, allowTemporaryFallback: true },
  );
  assert.equal(temporary.source, 'temporary_fallback');
  assert.equal(temporary.priority, 6);
  assert.equal(temporary.disclosed, true);
});

test('immutable provenance stays pinned if upstream main moves', () => {
  const record = shared.index.getBySubject('sci_fi_corridor', { style_pack: 'dark_scifi' })[0];
  assert.ok(record);
  const provenance = provenanceForAssetRizz(record, { sourceCommit: PIN, transforms: ['contain', 'ambient-tint'] });
  assert.equal(provenance.sourceCommit, PIN);
  assert.equal(provenance.contentSha256, record.sha256);
  assert.equal(provenance.path, record.path);
  assert.deepEqual(provenance.transforms, ['contain', 'ambient-tint']);
  const published = attachPublicationManifest({
    query: 'space station hallway',
    source: 'assetrizz',
    priority: 2,
    provenance,
  });
  assert.equal(published.reconstructable, true);
  assert.equal(published.provenance.sourceCommit, PIN);
  assert.notEqual(published.provenance.sourceCommit, 'main');
  const moved = provenanceForAssetRizz(record, { sourceCommit: 'ffffffffffffffffffffffffffffffffffffffff' });
  assert.notEqual(moved.sourceCommit, provenance.sourceCommit);
});

test('pinned lazy retrieval verifies SHA-256 and full sync refuses the Studio git tree', async (t) => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'asset-cache-'));
  t.after(() => rm(cacheDir, { recursive: true, force: true }));
  const record = shared.rows.find((r) => r.slug === 'cozy_cartoon/backgrounds/scene/tavern_interior_wide')
    || shared.rows.find((r) => r.subject === 'tavern_interior' && r.style_pack === 'cozy_cartoon');
  assert.ok(record, 'tavern interior record missing from pinned manifest');

  const got = await retrieveAsset(record, { cacheDir, pinnedCommit: PIN, allowRemote: true });
  assert.equal(got.sha256, record.sha256);
  const bytes = await readFile(got.file);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), record.sha256);
  assert.ok(bytes.length > 1000);

  await assert.rejects(
    () => retrieveAsset({ ...record, sha256: '0'.repeat(64) }, { cacheDir: cacheDir + '-bad', pinnedCommit: PIN }),
    /SHA-256 mismatch/,
  );

  const meta = await syncCatalogMetadata({
    cacheDir,
    pinnedCommit: PIN,
    staticRoot: join(cacheDir, 'missing-static'),
    snapshotRoot: join(cacheDir, 'missing-snap'),
    characterRigRoot: join(cacheDir, 'missing-rigs'),
  });
  assert.ok(meta.manifest.file);
  assert.ok(meta.catalog.file);
  assert.equal(meta.state.mode, 'metadata');

  await assert.rejects(
    () => syncFullLibrary({ cacheDir, destRoot: join(process.cwd(), 'assets-upstream-copy'), limit: 1 }),
    /Refusing to write/,
  );

  const offline = await mkdtemp(join(tmpdir(), 'offline-lib-'));
  t.after(() => rm(offline, { recursive: true, force: true }));
  const synced = await syncFullLibrary({
    cacheDir,
    destRoot: offline,
    pinnedCommit: PIN,
    limit: 1,
    concurrency: 1,
  });
  assert.equal(synced.total, 1);
  assert.equal(synced.errors.length, 0);
  assert.ok(synced.downloaded + synced.skipped >= 1);
});

test('upstream repo and gallery snapshot layouts are both recognized', async (t) => {
  const repo = await mkdtemp(join(tmpdir(), 'upstream-layout-'));
  t.after(() => rm(repo, { recursive: true, force: true }));
  await mkdir(join(repo, 'gallery', 'data'), { recursive: true });
  await mkdir(join(repo, 'gallery', 'assets', 'characters'), { recursive: true });
  await mkdir(join(repo, 'assets'), { recursive: true });
  await writeFile(join(repo, 'gallery', 'data', 'catalog.json'), '{"version":1,"characters":[],"accessories":[],"clothing":[]}');
  await writeFile(join(repo, 'assets', 'manifest.jsonl'), '{"slug":"x","path":"assets/x.png"}\n');
  const layout = detectLayout(repo);
  assert.equal(layout.kind, 'upstream_repo');
  assert.ok(layout.catalogPath.endsWith(join('gallery', 'data', 'catalog.json')));
  assert.ok(layout.manifestPath.endsWith(join('assets', 'manifest.jsonl')));

  const fetched = await fetchPinned('assets/manifest.jsonl', {
    cacheDir: join(repo, 'cache'),
    staticRoot: repo,
    snapshotRoot: repo,
    pinnedCommit: PIN,
    allowRemote: false,
  });
  assert.equal(fetched.local, true);
});
