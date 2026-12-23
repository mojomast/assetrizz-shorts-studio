// Visual set design, candidate thumbnail inspection, and spatial metadata.
// Offline runs stay honest: no vision callback means geometry_and_metadata_only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  inspectAssetCandidates,
  deriveBackgroundSpatialMeta,
  detectDuplicateFurnitureConflict,
  SpatialMetaStore,
  createSpatialMetaStore,
  readImageHeader,
  INSPECTION_CRITERIA,
} from '../lib/assetrizz/visual-inspection.mjs';
import { createAssetDirector } from '../lib/swarm/asset-director.mjs';

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makePng({ width = 32, height = 18, alpha = false } = {}) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = alpha ? 6 : 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((width * (alpha ? 4 : 3) + 1) * height, 180);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', raw),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const TAVERN_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const HALL_SHA = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

function tavernCandidate(overrides = {}) {
  const thumbnailBytes = Object.prototype.hasOwnProperty.call(overrides, 'thumbnailBytes')
    ? overrides.thumbnailBytes
    : makePng({ width: 1280, height: 720 });
  return {
    slug: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
    assetId: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
    subject: 'tavern_interior',
    name: 'tavern interior',
    category: 'backgrounds',
    subcategory: 'scene',
    style_pack: 'cozy_cartoon',
    width: 1280,
    height: 720,
    sha256: TAVERN_SHA,
    thumbnailBytes,
    ...overrides,
  };
}

function hallCandidate(overrides = {}) {
  return {
    slug: 'cozy_cartoon/backgrounds/scene/castle_hall_wide',
    assetId: 'cozy_cartoon/backgrounds/scene/castle_hall_wide',
    subject: 'castle_hall',
    category: 'backgrounds',
    style_pack: 'cozy_cartoon',
    width: 1280,
    height: 720,
    sha256: HALL_SHA,
    thumbnailBytes: makePng({ width: 640, height: 360 }),
    ...overrides,
  };
}

test('offline candidate inspection stays geometry_and_metadata_only without a vision callback', async () => {
  const tavern = tavernCandidate();
  const header = readImageHeader(tavern.thumbnailBytes);
  assert.equal(header.ok, true);
  assert.equal(header.width, 1280);
  assert.equal(header.height, 720);
  assert.equal(header.orientation, 'landscape');

  const result = await inspectAssetCandidates(
    [tavern, hallCandidate()],
    { subject: 'tavern interior', kind: 'background', stylePack: 'cozy_cartoon' },
  );

  assert.equal(result.visionModelUsed, false);
  assert.equal(result.inspectionMode, 'geometry_and_metadata_only');
  assert.equal(result.reviewKind, 'geometry_and_metadata_only');
  assert.equal(result.provenance, 'metadata_heuristic');
  assert.equal(result.ranked.length, 2);
  for (const item of result.ranked) {
    assert.equal(item.visionModelUsed, false);
    assert.equal(item.provenance, 'metadata_heuristic');
    assert.equal(item.inspectionMode, 'geometry_and_metadata_only');
    for (const key of INSPECTION_CRITERIA) {
      assert.notEqual(item.evaluation[key], undefined, key);
    }
    assert.ok(Array.isArray(item.evaluation.bakedInObjects));
    assert.ok(Array.isArray(item.evaluation.existingFurniture));
    assert.ok(Array.isArray(item.evaluation.potentialStagingConflicts));
  }
  assert.equal(result.selected.candidate.slug, tavern.slug);
  assert.ok(result.selected.evaluation.semanticSuitability > result.ranked[1].evaluation.semanticSuitability);
});

test('mock multimodal callback produces verified evidence only with imageHash and provider', async () => {
  const tavern = tavernCandidate();
  const imageHash = createHash('sha256').update(tavern.thumbnailBytes).digest('hex');
  let sawImage = false;

  const verified = await inspectAssetCandidates(
    [tavern],
    { subject: 'tavern interior', kind: 'background', stylePack: 'cozy_cartoon' },
    {
      vision: async ({ thumbnail, imageHash: hash, criteria }) => {
        sawImage = Buffer.isBuffer(thumbnail) && thumbnail.length > 0;
        assert.equal(hash, imageHash);
        assert.deepEqual(criteria, INSPECTION_CRITERIA);
        return {
          provider: 'mock-vision',
          model: 'mock-multimodal-v1',
          imageHash: hash,
          evaluation: {
            semanticSuitability: 0.97,
            artStyle: 0.94,
            perspective: 'interior-one-point',
            orientation: 'landscape',
            aspectRatio: 1.7778,
            era: 'period-fantasy',
            lighting: 'dusk',
            transparency: 'opaque',
            bakedInObjects: [{ id: 'foreground-table', label: 'baked-in round table' }],
            usableFloorArea: 0.28,
            existingFurniture: [{ id: 'foreground-table', label: 'table' }],
            visualClutter: 0.4,
            potentialStagingConflicts: [{ kind: 'duplicate_furniture', existingId: 'foreground-table' }],
          },
        };
      },
    },
  );

  assert.equal(sawImage, true);
  assert.equal(verified.visionModelUsed, true);
  assert.equal(verified.inspectionMode, 'multimodal');
  assert.equal(verified.provenance, 'multimodal_verified');
  assert.equal(verified.selected.provenance, 'multimodal_verified');
  assert.equal(verified.selected.visionEvidence.imageHash, imageHash);
  assert.equal(verified.selected.visionEvidence.provider, 'mock-vision');
  assert.equal(verified.selected.visionEvidence.model, 'mock-multimodal-v1');
  assert.equal(verified.selected.evaluation.semanticSuitability, 0.97);
  assert.equal(verified.selected.evaluation.lighting, 'dusk');

  const incomplete = await inspectAssetCandidates(
    [tavernCandidate({ thumbnailBytes: null, sha256: null })],
    { subject: 'tavern interior', kind: 'background' },
    {
      vision: async () => ({
        evaluation: { semanticSuitability: 0.99 },
      }),
    },
  );
  assert.equal(incomplete.visionModelUsed, false);
  assert.equal(incomplete.inspectionMode, 'geometry_and_metadata_only');
  assert.equal(incomplete.selected.provenance, 'metadata_heuristic');
  assert.notEqual(incomplete.selected.evaluation.semanticSuitability, 0.99);
});

test('SpatialMetaStore caches by immutable assetId+sha256, prefers verified AssetRizz metadata, honors human edits, and reuses across productions', () => {
  const store = createSpatialMetaStore();
  assert.ok(store instanceof SpatialMetaStore);

  const asset = tavernCandidate({
    spatialMeta: {
      assetId: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
      sha256: TAVERN_SHA,
      horizonY: 403,
      floorPolygon: [[380, 530], [900, 530], [940, 690], [340, 690]],
      tablesAndSurfaces: [{ id: 'bar-counter', label: 'bar counter', x: 300, y: 340, width: 520, height: 200, surfaceY: 410 }],
      seating: [{ id: 'hearth-chair', label: 'hearth chair', x: 1010, y: 540, seatY: 500, facing: 'left' }],
      provenance: 'assetrizz_verified',
      approved: true,
      confidence: 0.93,
    },
  });

  const first = store.rememberDerived(asset, { productionId: 'prod-a' });
  assert.equal(first.provenance, 'assetrizz_verified');
  assert.equal(first.sha256, TAVERN_SHA);
  assert.equal(first.tablesAndSurfaces[0].id, 'bar-counter');
  assert.equal(store.get(asset.assetId, TAVERN_SHA).horizonY, 403);

  const otherHash = store.get(asset.assetId, HALL_SHA);
  assert.equal(otherHash, null);

  store.put({
    assetId: asset.assetId,
    sha256: TAVERN_SHA,
    horizonY: 100,
    provenance: 'heuristic',
    approved: false,
    tablesAndSurfaces: [],
  });
  const preferred = store.lookup({ asset, productionId: 'prod-b' });
  assert.equal(preferred.provenance, 'assetrizz_verified');
  assert.equal(preferred.tablesAndSurfaces[0].label, 'bar counter');

  const edited = store.humanEdit(asset.assetId, TAVERN_SHA, {
    horizonY: 418,
    tablesAndSurfaces: [{ id: 'human-table', label: 'hero table', x: 500, y: 520, width: 180, height: 90, surfaceY: 548 }],
  }, { productionId: 'prod-b' });
  assert.equal(edited.provenance, 'human_edited');
  assert.equal(edited.horizonY, 418);
  assert.equal(edited.approved, true);

  const reused = store.lookup({
    assetId: asset.assetId,
    sha256: TAVERN_SHA,
    asset,
    productionId: 'prod-c',
  });
  assert.equal(reused.provenance, 'human_edited');
  assert.equal(reused.tablesAndSurfaces[0].id, 'human-table');
  const cached = store.get(asset.assetId, TAVERN_SHA);
  assert.ok(cached.productionIds.includes('prod-a') || cached.productionIds.includes('prod-b') || cached.productionIds.includes('prod-c'));

  const derived = deriveBackgroundSpatialMeta({
    slug: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
    subject: 'tavern_interior',
    category: 'backgrounds',
    width: 1280,
    height: 720,
    sha256: TAVERN_SHA,
  });
  assert.equal(derived.assetId, 'cozy_cartoon/backgrounds/scene/tavern_interior_wide');
  assert.equal(derived.sha256, TAVERN_SHA);
  assert.ok(Array.isArray(derived.floorPolygon) && derived.floorPolygon.length >= 3);
  assert.ok(derived.tablesAndSurfaces.length >= 1);
  assert.ok(derived.seating.length >= 1);
  assert.ok(derived.perspective.vanishingPoint);
  assert.ok(['assetrizz_verified', 'heuristic'].includes(derived.provenance));
});

test('detectDuplicateFurnitureConflict blocks a second table on a baked-in table and recommends the surface anchor', () => {
  const spatialMeta = deriveBackgroundSpatialMeta({
    slug: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
    assetId: 'cozy_cartoon/backgrounds/scene/tavern_interior_wide',
    subject: 'tavern_interior',
    category: 'backgrounds',
    width: 1280,
    height: 720,
    sha256: TAVERN_SHA,
  });
  assert.ok(spatialMeta.tablesAndSurfaces.length >= 1, 'tavern plate should expose baked-in surfaces');
  const existing = spatialMeta.tablesAndSurfaces.find(item => /table|counter|bar/i.test(`${item.id} ${item.label}`))
    || spatialMeta.tablesAndSurfaces[0];

  const conflict = detectDuplicateFurnitureConflict({
    spatialMeta,
    request: { subject: 'wooden table', kind: 'furniture' },
    placement: {
      x: existing.x,
      y: existing.y,
      width: existing.width,
      height: existing.height,
    },
  });

  assert.equal(conflict.conflict, true);
  assert.equal(conflict.blocked, true);
  assert.equal(conflict.diagnosis, 'duplicate_furniture_conflict');
  assert.match(conflict.recommendation, /reuse the existing surface anchor/i);
  assert.equal(conflict.reuseAnchor.type, 'surface');
  assert.equal(conflict.reuseAnchor.id, existing.id);
  assert.equal(conflict.reuseAnchor.surfaceY, existing.surfaceY);

  const clear = detectDuplicateFurnitureConflict({
    spatialMeta: {
      ...spatialMeta,
      tablesAndSurfaces: [],
      seating: [],
    },
    request: { subject: 'wooden table', kind: 'furniture' },
  });
  assert.equal(clear.blocked, false);
});

test('asset director inspects candidates, stores spatial meta, and reuses baked-in tavern furniture', async () => {
  const store = createSpatialMetaStore();
  const director = createAssetDirector({
    spatialMetaStore: store,
    resolver: {
      availability: async () => ({ catalogInstalled: true, status: 'ready', manifestEntryCount: 10 }),
      resolve: async request => {
        if (/tavern/i.test(request.subject)) {
          return { candidates: [tavernCandidate(), hallCandidate()], match: tavernCandidate() };
        }
        if (/table/i.test(request.subject)) {
          return {
            candidates: [{
              slug: 'cozy_cartoon/furniture/wooden_table',
              subject: 'wooden table',
              category: 'furniture',
              style_pack: 'cozy_cartoon',
              sha256: 'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
            }],
          };
        }
        return { candidates: [], match: null, diagnosis: 'no_semantic_match' };
      },
    },
  });

  const result = await director.resolveProduction({
    productionId: 'prod-inspect-1',
    brief: { productionId: 'prod-inspect-1', stylePack: 'cozy_cartoon' },
    scenes: [{ id: 'scene-1', location: 'tavern interior', furniture: ['wooden table'] }],
  });

  const background = Object.values(result.productionResourceManifest.resources)
    .find(resource => resource.kind === 'background');
  const table = Object.values(result.productionResourceManifest.resources)
    .find(resource => resource.subject === 'wooden table');

  assert.equal(background.selected.priority, 'assetrizz');
  assert.equal(background.selected.slug, 'cozy_cartoon/backgrounds/scene/tavern_interior_wide');
  assert.equal(background.visionModelUsed, false);
  assert.equal(background.inspectionMode, 'geometry_and_metadata_only');
  assert.ok(background.spatialMeta);
  assert.equal(background.spatialMeta.sha256, TAVERN_SHA);
  assert.ok(store.get(background.spatialMeta.assetId, TAVERN_SHA));

  assert.equal(table.diagnosis, 'duplicate_furniture_conflict');
  assert.equal(table.selected.reusedExistingSurface, true);
  assert.match(table.rationale, /reuse the existing surface anchor/i);
  assert.equal(table.selected.surfaceAnchor.type, 'surface');

  const again = await director.resolveProduction({
    productionId: 'prod-inspect-2',
    brief: { productionId: 'prod-inspect-2', stylePack: 'cozy_cartoon' },
    scenes: [{ id: 'scene-1', location: 'tavern interior' }],
  });
  const reusedBg = Object.values(again.productionResourceManifest.resources)
    .find(resource => resource.kind === 'background');
  assert.equal(reusedBg.spatialMeta.sha256, TAVERN_SHA);
  assert.equal(store.get(reusedBg.spatialMeta.assetId, TAVERN_SHA).provenance, background.spatialMeta.provenance);
});
