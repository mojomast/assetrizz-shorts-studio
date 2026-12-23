// Visual set design and asset inspection for RizzTV.
// Candidate thumbnails are scored before important backgrounds and props bind.
// Vision reviews are never fabricated: without an image-capable callback the
// inspection stays geometry_and_metadata_only with visionModelUsed false.
// Spatial annotations are keyed to immutable (assetId, sha256) identity.

import { createHash } from 'node:crypto';
import { STAGE, sceneSetting, describeBackground } from './backgrounds.mjs';

export const INSPECTION_CRITERIA = Object.freeze([
  'semanticSuitability',
  'artStyle',
  'perspective',
  'orientation',
  'aspectRatio',
  'era',
  'lighting',
  'transparency',
  'bakedInObjects',
  'usableFloorArea',
  'existingFurniture',
  'visualClutter',
  'potentialStagingConflicts',
]);

export const SPATIAL_PROVENANCE = Object.freeze([
  'assetrizz_verified',
  'human_edited',
  'vision_derived',
  'heuristic',
]);

export const EVALUATION_PROVENANCE = Object.freeze([
  'multimodal_verified',
  'metadata_heuristic',
]);

export const INSPECTION_MODES = Object.freeze([
  'multimodal',
  'geometry_and_metadata_only',
]);

const FURNITURE_SURFACE_RE = /\b(table|counter|desk|bar|surface|bench)\b/i;
const FURNITURE_SEAT_RE = /\b(chair|stool|seat|armchair|sofa|bench)\b/i;
const FURNITURE_ANY_RE = /\b(table|counter|desk|bar|chair|stool|seat|armchair|sofa|bench|furniture)\b/i;

const isObj = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const asArray = value => (Array.isArray(value) ? value : []);
const asObject = value => (isObj(value) ? value : {});
const clone = value => (value === undefined ? undefined : structuredClone(value));

function nowIso() {
  return new Date().toISOString();
}

function clamp01(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function freezeDeep(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  if (Array.isArray(value)) {
    for (const item of value) freezeDeep(item);
    return Object.freeze(value);
  }
  for (const entry of Object.values(value)) freezeDeep(entry);
  return Object.freeze(value);
}

function normalizeSubject(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function semanticTokens(value) {
  return normalizeSubject(value).split(' ').filter(token => token.length > 1 && !['the', 'and', 'for', 'with'].includes(token));
}

function candidateHay(candidate) {
  return normalizeSubject([
    candidate?.subject,
    candidate?.name,
    candidate?.slug,
    candidate?.label,
    candidate?.description,
    candidate?.category,
    candidate?.subcategory,
    ...(candidate?.tags || []),
  ].filter(Boolean).join(' '));
}

function candidateAssetId(candidate) {
  return String(
    candidate?.assetId
    || candidate?.id
    || candidate?.slug
    || candidate?.path
    || candidate?.sha256
    || 'unknown-asset',
  );
}

function candidateSha256(candidate) {
  return candidate?.sha256
    || candidate?.assetSha256
    || candidate?.contentSha256
    || candidate?.hash
    || candidate?.provenance?.sha256
    || candidate?.provenance?.contentSha256
    || null;
}

export function spatialMetaKey(assetId, assetSha256) {
  return `${String(assetId || 'unknown-asset')}::${String(assetSha256 || 'unhashed')}`;
}

export function hashImageBytes(bytes) {
  if (!bytes) return null;
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (!buf.length) return null;
  return createHash('sha256').update(buf).digest('hex');
}

function decodeMaybeBase64(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  if (!/^[A-Za-z0-9+/=\s]+$/.test(trimmed) || trimmed.length < 16) return null;
  try {
    return Buffer.from(trimmed, 'base64');
  } catch {
    return null;
  }
}

export function extractImageBytes(candidate = {}, options = {}) {
  const sources = [
    options.thumbnail,
    options.imageBytes,
    candidate.thumbnailBytes,
    candidate.imageBytes,
    candidate.bytes,
    candidate.thumbnail,
    candidate.image,
  ];
  for (const source of sources) {
    if (!source) continue;
    if (Buffer.isBuffer(source) || source instanceof Uint8Array) return Buffer.from(source);
    if (typeof source === 'string') {
      const decoded = decodeMaybeBase64(source);
      if (decoded?.length) return decoded;
    }
    if (isObj(source) && (source.bytes || source.data)) {
      const nested = extractImageBytes({ bytes: source.bytes || source.data });
      if (nested) return nested;
    }
  }
  return null;
}

export function readImageHeader(bytes) {
  if (!bytes) return { ok: false, reason: 'missing-bytes' };
  const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  if (buf.length < 10) return { ok: false, reason: 'truncated-header' };

  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    if (buf.length < 24) return { ok: false, reason: 'truncated-png', format: 'png' };
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const colorType = buf.length > 25 ? buf[25] : null;
    const hasAlpha = colorType === 4 || colorType === 6;
    return {
      ok: true,
      format: 'png',
      width,
      height,
      colorType,
      hasAlpha,
      transparency: hasAlpha ? 'alpha-channel' : 'opaque',
      orientation: width === height ? 'square' : (width > height ? 'landscape' : 'portrait'),
      aspectRatio: height ? Number((width / height).toFixed(4)) : null,
    };
  }

  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buf.length) {
      if (buf[offset] !== 0xff) break;
      const marker = buf[offset + 1];
      const size = buf.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        const height = buf.readUInt16BE(offset + 5);
        const width = buf.readUInt16BE(offset + 7);
        return {
          ok: true,
          format: 'jpeg',
          width,
          height,
          hasAlpha: false,
          transparency: 'opaque',
          orientation: width === height ? 'square' : (width > height ? 'landscape' : 'portrait'),
          aspectRatio: height ? Number((width / height).toFixed(4)) : null,
        };
      }
      offset += 2 + size;
    }
    return { ok: false, reason: 'jpeg-sof-missing', format: 'jpeg' };
  }

  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const flags = buf[20];
      const width = 1 + buf.readUIntLE(24, 3);
      const height = 1 + buf.readUIntLE(27, 3);
      const hasAlpha = Boolean(flags & 0x10);
      return {
        ok: true,
        format: 'webp',
        width,
        height,
        hasAlpha,
        transparency: hasAlpha ? 'alpha-channel' : 'opaque',
        orientation: width === height ? 'square' : (width > height ? 'landscape' : 'portrait'),
        aspectRatio: height ? Number((width / height).toFixed(4)) : null,
      };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      return {
        ok: true,
        format: 'webp',
        width,
        height,
        hasAlpha: false,
        transparency: 'opaque',
        orientation: width === height ? 'square' : (width > height ? 'landscape' : 'portrait'),
        aspectRatio: height ? Number((width / height).toFixed(4)) : null,
      };
    }
    return { ok: false, reason: 'webp-header-unsupported', format: 'webp' };
  }

  return { ok: false, reason: 'unknown-format' };
}

function scoreSemanticSuitability(candidate, request = {}) {
  if (candidate?.suitable === false) return 0;
  if (candidate?.suitable === true || candidate?.accepted === true) return 1;
  const tokens = semanticTokens(request.subject || request.query || request.location || '');
  if (!tokens.length) return 0.55;
  const hay = candidateHay(candidate);
  const hits = tokens.filter(token => hay.includes(token) || hay.includes(token.replace(/s$/, '')));
  if (!hits.length) return 0.12;
  return clamp01(hits.length / tokens.length, 0.12);
}

function scoreArtStyle(candidate, request = {}) {
  const wanted = request.stylePack || request.style_pack || request.style || '';
  const actual = candidate?.style_pack || candidate?.stylePack || candidate?.style || '';
  if (!wanted) return actual ? 0.7 : 0.5;
  if (!actual) return 0.45;
  if (normalizeSubject(actual) === normalizeSubject(wanted)) return 1;
  if (normalizeSubject(actual).includes(normalizeSubject(wanted)) || normalizeSubject(wanted).includes(normalizeSubject(actual))) return 0.72;
  return 0.28;
}

function inferEra(candidate, request = {}) {
  return candidate?.era
    || candidate?.period
    || request.era
    || (/pixel/.test(String(candidate?.style_pack || candidate?.stylePack || '')) ? 'retro-pixel' : null)
    || (/tavern|castle|dungeon|tea house|cottage/.test(candidateHay(candidate)) ? 'period-fantasy' : 'contemporary-cartoon');
}

function inferLighting(candidate) {
  if (candidate?.lighting) return candidate.lighting;
  const setting = sceneSetting(candidate?.subject);
  if (setting?.lighting) return setting.lighting;
  if (setting?.timeOfDay) return setting.timeOfDay;
  const hay = candidateHay(candidate);
  if (/\bnight\b/.test(hay)) return 'night';
  if (/\bdusk|sunset\b/.test(hay)) return 'dusk';
  return 'day';
}

function inferPerspective(candidate, header) {
  if (candidate?.perspective) return candidate.perspective;
  const setting = sceneSetting(candidate?.subject);
  if (setting?.indoor) return 'interior-one-point';
  if (setting?.outdoor) return 'exterior-establishing';
  if (header?.orientation === 'portrait') return 'portrait-object';
  return candidate?.category === 'backgrounds' ? 'scene-plate' : 'object-front';
}

function furnitureFromRegions(regions = []) {
  const existingFurniture = [];
  const bakedInObjects = [];
  for (const region of asArray(regions)) {
    const label = String(region.label || region.reason || region.id || 'baked object');
    const item = {
      id: region.id || label,
      label,
      x: num(region.x),
      y: num(region.y),
      width: num(region.w ?? region.width),
      height: num(region.h ?? region.height),
      kind: FURNITURE_SEAT_RE.test(label) ? 'seating' : (FURNITURE_SURFACE_RE.test(label) ? 'surface' : 'object'),
    };
    bakedInObjects.push(item);
    if (FURNITURE_ANY_RE.test(label) || region.kind === 'furniture') existingFurniture.push(item);
  }
  return { existingFurniture, bakedInObjects };
}

function usableFloorFromPolygon(polygon, width = STAGE.width, height = STAGE.height) {
  const pts = asArray(polygon);
  if (pts.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    area += x1 * y2 - x2 * y1;
  }
  const polyArea = Math.abs(area) / 2;
  const stageArea = Math.max(1, width * height);
  return clamp01(polyArea / stageArea);
}

function emptyEvaluation(overrides = {}) {
  return {
    semanticSuitability: 0,
    artStyle: 0,
    perspective: 'unknown',
    orientation: 'unknown',
    aspectRatio: null,
    era: 'unknown',
    lighting: 'unknown',
    transparency: 'unknown',
    bakedInObjects: [],
    usableFloorArea: 0,
    existingFurniture: [],
    visualClutter: 0,
    potentialStagingConflicts: [],
    ...overrides,
  };
}

function evaluationScore(evaluation) {
  const semantic = clamp01(evaluation.semanticSuitability);
  const style = clamp01(evaluation.artStyle);
  const clutterPenalty = clamp01(evaluation.visualClutter) * 0.15;
  const conflictPenalty = Math.min(0.3, asArray(evaluation.potentialStagingConflicts).length * 0.08);
  const floorBonus = clamp01(evaluation.usableFloorArea) * 0.1;
  return Number((semantic * 0.46 + style * 0.24 + 0.2 + floorBonus - clutterPenalty - conflictPenalty).toFixed(4));
}

function visionCallbackFrom(options = {}) {
  if (typeof options.vision === 'function') return options.vision;
  if (typeof options.visionCallback === 'function') return options.visionCallback;
  if (typeof options.inspectImage === 'function') return options.inspectImage;
  if (typeof options.vision?.inspect === 'function') return options.vision.inspect.bind(options.vision);
  if (typeof options.vision?.review === 'function') return options.vision.review.bind(options.vision);
  return null;
}

function visionProviderEvidence(result, options = {}) {
  const src = asObject(result);
  const provider = src.provider || src.visionProvider || options.vision?.provider || options.provider || null;
  const model = src.model || src.visionModel || options.vision?.model || options.model || null;
  const imageHash = src.imageHash || src.sha256 || src.contentSha256 || null;
  return { provider, model, imageHash };
}

function hasRealVisionEvidence({ imageHash, provider, model, callbackUsed }) {
  return Boolean(callbackUsed && imageHash && (provider || model));
}

function mergeVisionEvaluation(base, visionResult) {
  const src = asObject(visionResult?.evaluation || visionResult);
  const next = { ...base };
  for (const key of INSPECTION_CRITERIA) {
    if (src[key] !== undefined) next[key] = clone(src[key]);
  }
  if (src.notes) next.notes = src.notes;
  return next;
}

function heuristicEvaluation(candidate, request, header) {
  const spatial = deriveBackgroundSpatialMeta(candidate, { request, header, skipStore: true });
  const width = header?.width || candidate?.width || STAGE.width;
  const height = header?.height || candidate?.height || STAGE.height;
  const orientation = header?.orientation
    || candidate?.orientation
    || (width === height ? 'square' : (width > height ? 'landscape' : 'portrait'));
  const aspectRatio = header?.aspectRatio
    || candidate?.aspectRatio
    || (height ? Number((width / height).toFixed(4)) : null);
  const transparency = candidate?.transparent === true || candidate?.transparency === 'transparent'
    ? 'transparent'
    : (header?.transparency || candidate?.transparency || (candidate?.category === 'backgrounds' ? 'opaque' : 'unknown'));
  const baked = furnitureFromRegions(
    candidate?.foregroundOcclusionRegions
    || candidate?.bakedInObjects
    || spatial.tablesAndSurfaces.concat(spatial.seating).map(item => ({
      id: item.id,
      label: item.label,
      x: item.x,
      y: item.y,
      w: item.width,
      h: item.height,
    })),
  );
  const existingFurniture = asArray(candidate?.existingFurniture).length
    ? asArray(candidate.existingFurniture)
    : (spatial.tablesAndSurfaces.length || spatial.seating.length
      ? [...spatial.tablesAndSurfaces, ...spatial.seating]
      : baked.existingFurniture);
  const bakedInObjects = asArray(candidate?.bakedInObjects).length
    ? asArray(candidate.bakedInObjects)
    : baked.bakedInObjects;
  const visualClutter = candidate?.visualClutter != null
    ? clamp01(candidate.visualClutter)
    : clamp01(bakedInObjects.length / 8);
  const potentialStagingConflicts = [];
  const requestHay = normalizeSubject(`${request.subject || ''} ${request.kind || ''}`);
  if (FURNITURE_ANY_RE.test(requestHay)) {
    for (const item of existingFurniture) {
      potentialStagingConflicts.push({
        kind: 'duplicate_furniture',
        existingId: item.id,
        existingLabel: item.label,
        request: request.subject || request.kind,
      });
    }
  }
  return emptyEvaluation({
    semanticSuitability: scoreSemanticSuitability(candidate, request),
    artStyle: scoreArtStyle(candidate, request),
    perspective: inferPerspective(candidate, header),
    orientation,
    aspectRatio,
    era: inferEra(candidate, request),
    lighting: inferLighting(candidate),
    transparency,
    bakedInObjects,
    usableFloorArea: candidate?.usableFloorArea != null
      ? clamp01(candidate.usableFloorArea)
      : usableFloorFromPolygon(spatial.floorPolygon, width, height),
    existingFurniture,
    visualClutter,
    potentialStagingConflicts,
  });
}

export async function inspectAssetCandidates(candidates = [], request = {}, options = {}) {
  const list = asArray(candidates);
  const vision = visionCallbackFrom(options);
  const ranked = [];
  let visionModelUsed = false;
  let multimodalCount = 0;

  for (const candidate of list) {
    const bytes = extractImageBytes(candidate, options);
    const header = bytes ? readImageHeader(bytes) : {
      ok: Boolean(candidate?.width && candidate?.height),
      width: candidate?.width || null,
      height: candidate?.height || null,
      orientation: candidate?.width && candidate?.height
        ? (candidate.width === candidate.height ? 'square' : (candidate.width > candidate.height ? 'landscape' : 'portrait'))
        : 'unknown',
      aspectRatio: candidate?.width && candidate?.height
        ? Number((candidate.width / candidate.height).toFixed(4))
        : null,
      transparency: candidate?.transparent ? 'transparent' : (candidate?.transparency || 'unknown'),
      format: candidate?.format || null,
      reason: bytes ? undefined : 'no-image-bytes',
    };
    const hashedBytes = bytes ? hashImageBytes(bytes) : null;
    const declaredHash = candidateSha256(candidate);
    const imageHash = hashedBytes || declaredHash || null;
    let evaluation = heuristicEvaluation(candidate, request, header);
    let provenance = 'metadata_heuristic';
    let visionEvidence = {
      visionModelUsed: false,
      provider: null,
      model: null,
      imageHash,
      callbackInvoked: false,
    };

    if (vision && (bytes || imageHash) && options.visionEnabled !== false) {
      visionEvidence.callbackInvoked = true;
      try {
        const visionResult = await vision({
          candidate,
          thumbnail: bytes,
          imageBytes: bytes,
          imageHash,
          header,
          request,
          criteria: INSPECTION_CRITERIA,
        });
        const evidence = visionProviderEvidence(visionResult, options);
        const verifiedHash = evidence.imageHash || imageHash;
        if (hasRealVisionEvidence({
          imageHash: verifiedHash,
          provider: evidence.provider,
          model: evidence.model,
          callbackUsed: true,
        })) {
          evaluation = mergeVisionEvaluation(evaluation, visionResult);
          provenance = 'multimodal_verified';
          visionModelUsed = true;
          multimodalCount += 1;
          visionEvidence = {
            visionModelUsed: true,
            provider: evidence.provider,
            model: evidence.model,
            imageHash: verifiedHash,
            callbackInvoked: true,
          };
        } else {
          visionEvidence = {
            ...visionEvidence,
            visionModelUsed: false,
            provider: evidence.provider,
            model: evidence.model,
            imageHash: verifiedHash,
            incompleteEvidence: true,
            note: 'Vision callback returned without imageHash and model/provider evidence; evaluation stays metadata_heuristic.',
          };
        }
      } catch (error) {
        visionEvidence = {
          ...visionEvidence,
          visionModelUsed: false,
          error: String(error?.message || error),
          note: 'Vision callback failed; inspection fell back to geometry and metadata.',
        };
      }
    }

    const record = {
      candidate,
      assetId: candidateAssetId(candidate),
      sha256: declaredHash || hashedBytes || null,
      evaluation: freezeDeep({
        ...evaluation,
        criteria: INSPECTION_CRITERIA,
      }),
      score: evaluationScore(evaluation),
      provenance,
      inspectionMode: provenance === 'multimodal_verified' ? 'multimodal' : 'geometry_and_metadata_only',
      visionModelUsed: visionEvidence.visionModelUsed === true,
      visionEvidence: freezeDeep(visionEvidence),
      header: freezeDeep(header),
    };
    ranked.push(record);
  }

  ranked.sort((a, b) => b.score - a.score || String(a.assetId).localeCompare(String(b.assetId)));
  ranked.forEach((item, index) => {
    item.rank = index + 1;
  });

  const inspectionMode = visionModelUsed ? 'multimodal' : 'geometry_and_metadata_only';
  return {
    request: {
      subject: request.subject || request.query || null,
      kind: request.kind || null,
      stylePack: request.stylePack || request.style_pack || null,
    },
    inspectionMode,
    reviewKind: inspectionMode,
    visionModelUsed,
    multimodalCount,
    candidateCount: ranked.length,
    provenance: visionModelUsed ? 'multimodal_verified' : 'metadata_heuristic',
    ranked,
    selected: ranked[0] || null,
  };
}

function regionToSurface(region, index) {
  const width = num(region.w ?? region.width, 120);
  const height = num(region.h ?? region.height, 80);
  const x = num(region.x);
  const y = num(region.y);
  return {
    id: region.id || `surface-${index + 1}`,
    label: region.label || region.reason || region.id || 'surface',
    x,
    y,
    width,
    height,
    surfaceY: num(region.surfaceY, y + Math.round(height * 0.35)),
  };
}

function regionToSeat(region, index) {
  const width = num(region.w ?? region.width, 80);
  const height = num(region.h ?? region.height, 80);
  const x = num(region.x);
  const y = num(region.y);
  return {
    id: region.id || `seat-${index + 1}`,
    label: region.label || region.reason || region.id || 'seat',
    x: x + Math.round(width / 2),
    y: y + height,
    seatY: num(region.seatY, y + Math.round(height * 0.7)),
    facing: region.facing || 'center',
    width,
    height,
  };
}

function verifiedSpatialFromAsset(asset = {}) {
  const blobs = [
    asset.spatialMeta,
    asset.backgroundSpatialMeta,
    asset.assetrizzSpatialMeta,
    asset.verifiedSpatialMeta,
    asset.metadata?.spatialMeta,
    asset.metadata?.backgroundSpatialMeta,
  ].filter(isObj);
  for (const blob of blobs) {
    const provenance = blob.provenance || asset.spatialProvenance || 'assetrizz_verified';
    if (provenance === 'assetrizz_verified' || blob.verified === true || blob.approved === true) {
      return { ...blob, provenance: provenance === 'human_edited' ? 'human_edited' : 'assetrizz_verified' };
    }
  }
  if (isObj(asset.spatialMeta) && asset.spatialMeta.provenance === 'assetrizz_verified') {
    return asset.spatialMeta;
  }
  return null;
}

function heuristicSpatialFromScene(asset = {}, options = {}) {
  const subjectKey = String(asset.subject || '')
    .toLowerCase()
    .replace(/\s+/g, '_');
  const setting = sceneSetting(asset.subject) || sceneSetting(subjectKey) || sceneSetting(
    String(asset.slug || '').split('/').pop()?.replace(/_wide$|_close$|_night$|_day$/, '') || '',
  );
  const described = (asset.category === 'backgrounds' || asset.kind === 'background' || setting)
    ? describeBackground({
      category: 'backgrounds',
      subcategory: 'scene',
      subject: setting?.subject || asset.subject,
      slug: asset.slug,
      path: asset.path,
      style_pack: asset.style_pack || asset.stylePack,
      width: asset.width || options.header?.width || STAGE.width,
      height: asset.height || options.header?.height || STAGE.height,
      sha256: candidateSha256(asset),
      license: asset.license,
      pivot: asset.pivot,
      palette: asset.palette,
    })
    : null;

  const width = described?.width || asset.width || options.header?.width || STAGE.width;
  const height = described?.height || asset.height || options.header?.height || STAGE.height;
  const horizon = setting?.horizon ?? 0.62;
  const horizonY = Math.round(height * horizon);
  const staging = described?.safeStagingBounds;
  const floorPolygon = asArray(staging?.polygon).length
    ? staging.polygon
    : [[180, horizonY], [width - 180, horizonY], [width - 100, height - 20], [100, height - 20]];
  const occlusion = asArray(described?.foregroundOcclusionRegions);
  const tablesAndSurfaces = [];
  const seating = [];
  occlusion.forEach((region, index) => {
    const label = `${region.id || ''} ${region.reason || ''}`;
    if (FURNITURE_SEAT_RE.test(label) && !FURNITURE_SURFACE_RE.test(label)) seating.push(regionToSeat(region, index));
    else if (FURNITURE_ANY_RE.test(label) || setting?.bakedFurniture) {
      if (FURNITURE_SEAT_RE.test(label)) seating.push(regionToSeat(region, index));
      if (FURNITURE_SURFACE_RE.test(label) || !FURNITURE_SEAT_RE.test(label)) tablesAndSurfaces.push(regionToSurface(region, index));
    }
  });

  const provenance = described?.ok && setting && (setting.foregroundOcclusionRegions || setting.safeStagingBounds)
    ? 'assetrizz_verified'
    : 'heuristic';

  return {
    horizonY,
    floorPolygon,
    walkableRegions: [{
      id: 'main-floor',
      polygon: floorPolygon,
      floorY: staging?.floorY || [horizonY, height - 20],
    }],
    depthLayers: {
      foregroundOcclusion: occlusion.map(region => ({
        id: region.id,
        x: region.x,
        y: region.y,
        width: region.w ?? region.width,
        height: region.h ?? region.height,
        reason: region.reason || null,
      })),
      midground: { y0: horizonY, y1: Math.round(height * 0.86) },
      background: { y0: 0, y1: horizonY },
    },
    doorsAndEntrances: asArray(asset.doorsAndEntrances),
    tablesAndSurfaces,
    seating,
    perspective: {
      cameraHeight: setting?.indoor ? 1.4 : 1.6,
      vanishingPoint: { x: Math.round(width / 2), y: horizonY },
      scaleNear: 1,
      scaleFar: setting?.indoor ? 0.72 : 0.55,
    },
    scaleReferences: asArray(described?.suitableActorPlacements).map(mark => ({
      id: mark.id,
      x: mark.x,
      y: mark.y,
      kind: 'actor-mark',
    })),
    safePlacementZones: [{
      id: 'safe-floor',
      polygon: floorPolygon,
      actorMarks: staging?.actorMarks || [],
    }],
    confidence: provenance === 'assetrizz_verified' ? 0.9 : 0.46,
    provenance,
    visualNotes: described?.visualNotes || setting?.lighting || null,
  };
}

export function normalizeBackgroundSpatialMeta(input = {}, identity = {}) {
  const src = asObject(input);
  const assetId = String(src.assetId || identity.assetId || candidateAssetId(identity) || 'unknown-asset');
  const sha256 = src.sha256 || src.assetSha256 || identity.sha256 || identity.assetSha256 || candidateSha256(identity) || null;
  const assetVersion = src.assetVersion || identity.assetVersion || sha256 || identity.version || null;
  const provenance = SPATIAL_PROVENANCE.includes(src.provenance) ? src.provenance : (identity.provenance || 'heuristic');
  return freezeDeep({
    assetId,
    assetVersion,
    sha256,
    horizonY: num(src.horizonY, Math.round(STAGE.height * 0.62)),
    floorPolygon: asArray(src.floorPolygon),
    walkableRegions: asArray(src.walkableRegions),
    depthLayers: {
      foregroundOcclusion: asArray(src.depthLayers?.foregroundOcclusion),
      midground: src.depthLayers?.midground || null,
      background: src.depthLayers?.background || null,
    },
    doorsAndEntrances: asArray(src.doorsAndEntrances),
    tablesAndSurfaces: asArray(src.tablesAndSurfaces).map((item, index) => ({
      id: item.id || `surface-${index + 1}`,
      label: item.label || item.id || 'surface',
      x: num(item.x),
      y: num(item.y),
      width: num(item.width ?? item.w),
      height: num(item.height ?? item.h),
      surfaceY: num(item.surfaceY, num(item.y) + Math.round(num(item.height ?? item.h) * 0.35)),
    })),
    seating: asArray(src.seating).map((item, index) => ({
      id: item.id || `seat-${index + 1}`,
      label: item.label || item.id || 'seat',
      x: num(item.x),
      y: num(item.y),
      seatY: num(item.seatY, num(item.y)),
      facing: item.facing || 'center',
    })),
    perspective: {
      cameraHeight: num(src.perspective?.cameraHeight, 1.5),
      vanishingPoint: src.perspective?.vanishingPoint || { x: STAGE.width / 2, y: num(src.horizonY, 446) },
      scaleNear: num(src.perspective?.scaleNear, 1),
      scaleFar: num(src.perspective?.scaleFar, 0.6),
    },
    scaleReferences: asArray(src.scaleReferences),
    safePlacementZones: asArray(src.safePlacementZones),
    confidence: clamp01(src.confidence, provenance === 'heuristic' ? 0.45 : 0.8),
    provenance,
    approved: src.approved === true,
    updatedAt: src.updatedAt || nowIso(),
  });
}

export function deriveBackgroundSpatialMeta(asset = {}, options = {}) {
  const store = options.store || options.spatialMetaStore || null;
  const assetId = candidateAssetId(asset);
  const sha256 = candidateSha256(asset);
  if (store && !options.skipStore) {
    const cached = store.lookup({ assetId, sha256, asset, productionId: options.productionId });
    if (cached) return cached;
  }

  const verified = verifiedSpatialFromAsset(asset);
  if (verified) {
    return normalizeBackgroundSpatialMeta({
      ...verified,
      provenance: verified.provenance === 'human_edited' ? 'human_edited' : 'assetrizz_verified',
      approved: verified.approved === true || verified.provenance === 'assetrizz_verified',
    }, { assetId, sha256, assetVersion: asset.assetVersion || sha256 });
  }

  if (options.visionDerived && isObj(options.visionDerived)) {
    return normalizeBackgroundSpatialMeta({
      ...options.visionDerived,
      provenance: 'vision_derived',
      approved: false,
    }, { assetId, sha256 });
  }

  const derived = heuristicSpatialFromScene(asset, options);
  return normalizeBackgroundSpatialMeta({
    ...derived,
    approved: derived.provenance === 'assetrizz_verified',
  }, { assetId, sha256, assetVersion: asset.assetVersion || sha256 });
}

export class SpatialMetaStore {
  constructor(options = {}) {
    this.records = new Map();
    this.productionIndex = new Map();
    this.persist = typeof options.persist === 'function' ? options.persist : null;
  }

  key(assetId, sha256) {
    return spatialMetaKey(assetId, sha256);
  }

  get(assetId, sha256) {
    const record = this.records.get(this.key(assetId, sha256));
    return record ? freezeDeep(clone(record)) : null;
  }

  put(meta, extras = {}) {
    const normalized = normalizeBackgroundSpatialMeta(meta, extras);
    const key = this.key(normalized.assetId, normalized.sha256);
    const stored = freezeDeep({
      ...clone(normalized),
      storedAt: nowIso(),
      productionIds: [...new Set([...(this.records.get(key)?.productionIds || []), extras.productionId].filter(Boolean))],
    });
    this.records.set(key, stored);
    if (extras.productionId) {
      const list = this.productionIndex.get(extras.productionId) || [];
      if (!list.includes(key)) list.push(key);
      this.productionIndex.set(extras.productionId, list);
    }
    if (this.persist) this.persist(stored);
    return freezeDeep(clone(stored));
  }

  lookup({ assetId, sha256, asset, productionId } = {}) {
    const id = assetId || (asset ? candidateAssetId(asset) : null);
    const hash = sha256 || (asset ? candidateSha256(asset) : null);
    const cached = id ? this.get(id, hash) : null;
    const verified = asset ? verifiedSpatialFromAsset(asset) : null;

    if (cached?.provenance === 'human_edited') {
      if (productionId) this.noteProduction(cached, productionId);
      return cached;
    }
    if (verified) {
      const preferred = this.put({
        ...verified,
        assetId: id,
        sha256: hash,
        provenance: 'assetrizz_verified',
        approved: true,
      }, { assetId: id, sha256: hash, productionId });
      return preferred;
    }
    if (cached?.approved || cached?.provenance === 'assetrizz_verified') {
      if (productionId) this.noteProduction(cached, productionId);
      return this.get(id, hash);
    }
    if (cached) {
      if (productionId) this.noteProduction(cached, productionId);
      return cached;
    }
    return null;
  }

  noteProduction(meta, productionId) {
    if (!meta || !productionId) return;
    const key = this.key(meta.assetId, meta.sha256);
    const current = this.records.get(key);
    if (!current) return;
    const productionIds = [...new Set([...(current.productionIds || []), productionId])];
    this.records.set(key, freezeDeep({ ...clone(current), productionIds }));
    const list = this.productionIndex.get(productionId) || [];
    if (!list.includes(key)) list.push(key);
    this.productionIndex.set(productionId, list);
  }

  rememberDerived(asset, options = {}) {
    const derived = deriveBackgroundSpatialMeta(asset, { ...options, store: null, skipStore: true });
    const existing = this.lookup({ asset, productionId: options.productionId });
    if (existing?.provenance === 'human_edited') return existing;
    if (existing?.provenance === 'assetrizz_verified' && existing.approved) return existing;
    if (derived.provenance === 'assetrizz_verified') {
      return this.put({ ...derived, approved: true }, {
        assetId: derived.assetId,
        sha256: derived.sha256,
        productionId: options.productionId,
      });
    }
    if (existing) return existing;
    return this.put(derived, {
      assetId: derived.assetId,
      sha256: derived.sha256,
      productionId: options.productionId,
    });
  }

  humanEdit(assetId, sha256, patch = {}, extras = {}) {
    const current = this.get(assetId, sha256) || deriveBackgroundSpatialMeta({
      assetId,
      slug: assetId,
      sha256,
    }, { skipStore: true });
    const next = this.put({
      ...clone(current),
      ...asObject(patch),
      assetId,
      sha256,
      provenance: 'human_edited',
      approved: patch.approved !== false,
    }, { assetId, sha256, productionId: extras.productionId });
    return next;
  }

  approve(assetId, sha256) {
    const current = this.get(assetId, sha256);
    if (!current) return null;
    return this.put({ ...clone(current), approved: true }, { assetId, sha256 });
  }

  list() {
    return [...this.records.values()].map(item => freezeDeep(clone(item)));
  }
}

function boxesOverlap(a, b, pad = 24) {
  if (!a || !b) return false;
  const ax = num(a.x);
  const ay = num(a.y);
  const aw = num(a.width ?? a.w, 80);
  const ah = num(a.height ?? a.h, 80);
  const bx = num(b.x);
  const by = num(b.y);
  const bw = num(b.width ?? b.w, 80);
  const bh = num(b.height ?? b.h, 80);
  return ax < bx + bw + pad && ax + aw + pad > bx && ay < by + bh + pad && ay + ah + pad > by;
}

function furnitureKind(subject) {
  const hay = normalizeSubject(subject);
  if (FURNITURE_SEAT_RE.test(hay) && !FURNITURE_SURFACE_RE.test(hay)) return 'seating';
  if (FURNITURE_SURFACE_RE.test(hay)) return 'surface';
  if (FURNITURE_ANY_RE.test(hay)) return 'furniture';
  return null;
}

function defaultPlacement(spatialMeta) {
  const zone = spatialMeta?.safePlacementZones?.[0];
  const mark = zone?.actorMarks?.[1] || zone?.actorMarks?.[0];
  if (mark) return { x: mark.x - 60, y: mark.y - 40, width: 120, height: 80 };
  const surface = spatialMeta?.tablesAndSurfaces?.[0];
  if (surface) return { x: surface.x, y: surface.y, width: surface.width, height: surface.height };
  return { x: 520, y: 520, width: 160, height: 90 };
}

export function detectDuplicateFurnitureConflict({
  background = null,
  spatialMeta = null,
  prop = null,
  request = null,
  placement = null,
} = {}) {
  const meta = spatialMeta
    || background?.spatialMeta
    || background?.selected?.spatialMeta
    || (background ? deriveBackgroundSpatialMeta(background.selected || background, { skipStore: true }) : null);
  const subject = request?.subject || prop?.subject || prop?.label || prop?.kind || '';
  const kind = furnitureKind(subject);
  if (!meta || !kind) {
    return freezeDeep({
      conflict: false,
      blocked: false,
      diagnosis: 'no_furniture_conflict',
      recommendation: null,
      reuseAnchor: null,
    });
  }

  const surfaces = asArray(meta.tablesAndSurfaces);
  const seats = asArray(meta.seating);
  const existing = kind === 'seating' ? seats : (kind === 'surface' ? surfaces : [...surfaces, ...seats]);
  if (!existing.length) {
    return freezeDeep({
      conflict: false,
      blocked: false,
      diagnosis: 'no_existing_furniture',
      recommendation: null,
      reuseAnchor: null,
    });
  }

  const target = placement || prop?.placement || request?.placement || defaultPlacement(meta);
  const overlapping = existing.find(item => boxesOverlap(target, {
    x: item.x,
    y: item.y,
    width: item.width || 100,
    height: item.height || 80,
  })) || (!placement && !prop?.placement && !request?.placement ? existing[0] : null);

  if (!overlapping) {
    return freezeDeep({
      conflict: false,
      blocked: false,
      diagnosis: 'clear_of_existing_furniture',
      recommendation: 'Place the new furniture outside occupied baked-in zones.',
      reuseAnchor: null,
      existingFurniture: existing,
    });
  }

  const reuseAnchor = kind === 'seating'
    ? {
      type: 'seat',
      id: overlapping.id,
      label: overlapping.label,
      x: overlapping.x,
      y: overlapping.y,
      seatY: overlapping.seatY ?? overlapping.y,
      facing: overlapping.facing || 'center',
    }
    : {
      type: 'surface',
      id: overlapping.id,
      label: overlapping.label,
      x: overlapping.x,
      y: overlapping.y,
      width: overlapping.width,
      height: overlapping.height,
      surfaceY: overlapping.surfaceY ?? overlapping.y,
    };

  return freezeDeep({
    conflict: true,
    blocked: true,
    diagnosis: 'duplicate_furniture_conflict',
    reason: `Background already contains ${overlapping.label || overlapping.id} in the requested zone.`,
    recommendation: `Reuse the existing ${reuseAnchor.type} anchor "${reuseAnchor.label}" instead of spawning a duplicate ${subject || 'furniture'} prop.`,
    reuseAnchor,
    existingFurniture: existing,
    requested: { subject, kind, placement: target },
    backgroundAssetId: meta.assetId,
    backgroundSha256: meta.sha256,
  });
}

export function createSpatialMetaStore(options) {
  return new SpatialMetaStore(options);
}

export default {
  inspectAssetCandidates,
  deriveBackgroundSpatialMeta,
  detectDuplicateFurnitureConflict,
  SpatialMetaStore,
  createSpatialMetaStore,
  normalizeBackgroundSpatialMeta,
  readImageHeader,
};
