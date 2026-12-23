// First-class Production Swarm Asset Director.
// Resolves backgrounds, furniture, props, hand props and environmental details
// through one shared 6-priority policy. Equivalent scene requests share one
// immutable resource reference in the authoritative production manifest.
// Speech synthesis stays disabled. This module never schedules swarm tasks.

import { createHash } from 'node:crypto';
import {
  inspectAssetCandidates,
  detectDuplicateFurnitureConflict,
  createSpatialMetaStore,
} from '../assetrizz/visual-inspection.mjs';

export const ASSET_DIRECTOR_ROLE = 'asset_director';

export const RESOLUTION_PRIORITIES = Object.freeze([
  'human_pinned',
  'assetrizz',
  'creative_library',
  'composed',
  'procedural_svg',
  'temporary_fallback',
]);

export const RESOURCE_KINDS = Object.freeze([
  'background',
  'furniture',
  'prop',
  'hand_prop',
  'environment',
]);

export const ASSET_DIRECTOR_SPECIALIST = Object.freeze({
  role: ASSET_DIRECTOR_ROLE,
  title: 'Asset Director',
  department: 'art',
  allowedOutputs: Object.freeze(['productionResourceManifest', 'assetResolutionReport']),
  bibleSliceKeys: Object.freeze(['brief', 'visualStyle', 'locations', 'props', 'narrative', 'characters']),
});

export const EMPTY_METRICS = Object.freeze({
  assetrizzHits: 0,
  creativeLibraryHits: 0,
  compositions: 0,
  generatedSvgs: 0,
  failedSearches: 0,
  missingLocalFiles: 0,
  unavailableCatalogs: 0,
  duplicatesAvoided: 0,
  crossSceneReuses: 0,
  avgLookupMs: 0,
  cacheHitRate: 0,
});

const GENERIC_STANDIN_RE = /\b(crate|box|rectangle|counter|placeholder|generic[-_ ]?(?:prop|block|cube))\b/i;
const LITERAL_CONTAINER_RE = /\b(crate|chest|storage container|storage box|barrel|trunk)\b/i;

const isObj = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const asArray = value => (Array.isArray(value) ? value : []);
const asObject = value => (isObj(value) ? value : {});
const clone = value => (value === undefined ? undefined : structuredClone(value));

function nowIso() {
  return new Date().toISOString();
}

function slugKey(value) {
  return String(value || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'item';
}

function normalizeSubject(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/[^a-z0-9\s-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fingerprint(value) {
  return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex');
}

function freezeDeep(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value;
  if (Array.isArray(value)) {
    for (const item of value) freezeDeep(item);
    return Object.freeze(value);
  }
  for (const entry of Object.values(value)) freezeDeep(entry);
  return Object.freeze(value);
}

function emptyMetrics() {
  return { ...EMPTY_METRICS, lookupCount: 0, lookupMsTotal: 0, cacheHits: 0, cacheLookups: 0 };
}

function publicMetrics(metrics) {
  const lookupCount = metrics.lookupCount || 0;
  const cacheLookups = metrics.cacheLookups || 0;
  return {
    assetrizzHits: metrics.assetrizzHits || 0,
    creativeLibraryHits: metrics.creativeLibraryHits || 0,
    compositions: metrics.compositions || 0,
    generatedSvgs: metrics.generatedSvgs || 0,
    failedSearches: metrics.failedSearches || 0,
    missingLocalFiles: metrics.missingLocalFiles || 0,
    unavailableCatalogs: metrics.unavailableCatalogs || 0,
    duplicatesAvoided: metrics.duplicatesAvoided || 0,
    crossSceneReuses: metrics.crossSceneReuses || 0,
    avgLookupMs: lookupCount ? Number((metrics.lookupMsTotal / lookupCount).toFixed(3)) : 0,
    cacheHitRate: cacheLookups ? Number((metrics.cacheHits / cacheLookups).toFixed(4)) : 0,
  };
}

function requestKey({ kind, subject, stylePack, function: fn }) {
  return [kind || 'prop', slugKey(normalizeSubject(subject)), slugKey(stylePack || 'any'), slugKey(fn || 'stage')].join('::');
}

function sceneIdOf(scene, index) {
  return String(scene?.id || scene?.sceneId || `scene-${index + 1}`);
}

function namedList(value) {
  return asArray(value).map(item => {
    if (typeof item === 'string') return { subject: item, label: item };
    const src = asObject(item);
    const subject = src.subject || src.name || src.label || src.id || src.slug || '';
    return { ...src, subject: String(subject), label: String(src.label || src.name || subject) };
  }).filter(item => item.subject);
}

function looksLikeGenericStandin(candidate, request) {
  const hay = `${candidate?.slug || ''} ${candidate?.subject || ''} ${candidate?.name || ''} ${candidate?.label || ''}`;
  if (!GENERIC_STANDIN_RE.test(hay)) return false;
  return !LITERAL_CONTAINER_RE.test(request.subject || '');
}

function semanticTokens(value) {
  return normalizeSubject(value).split(' ').filter(token => token.length > 1 && !['the', 'and', 'for', 'with'].includes(token));
}

function candidateMatchesRequest(candidate, request) {
  if (!candidate) return false;
  if (candidate.suitable === false) return false;
  if (candidate.suitable === true || candidate.accepted === true) return true;
  const requestTokens = semanticTokens(request.subject);
  if (!requestTokens.length) return true;
  const hay = normalizeSubject(`${candidate.subject || ''} ${candidate.name || ''} ${candidate.slug || ''} ${candidate.label || ''} ${(candidate.tags || []).join(' ')}`);
  const hits = requestTokens.filter(token => hay.includes(token) || hay.includes(token.replace(/s$/, '')));
  if (requestTokens.length === 1) return hits.length === 1;
  return hits.length >= Math.min(2, requestTokens.length) || hits.length === requestTokens.length;
}

function candidateStyle(candidate) {
  return candidate?.style_pack || candidate?.stylePack || candidate?.style || '';
}

function candidateSlug(candidate) {
  return candidate?.slug || candidate?.id || candidate?.assetSlug || candidate?.path || '';
}

function candidateSource(candidate, fallback) {
  return candidate?.source || candidate?.repository || fallback;
}

function disclosedSvg(subject, stylePack) {
  const label = String(subject || 'missing resource').slice(0, 48);
  const safe = label.replace(/[<>&]/g, '');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="${safe}">`,
    `<title>${safe}</title>`,
    `<desc>Original editable fallback for ${safe}${stylePack ? ` in ${stylePack}` : ''}.</desc>`,
    `<rect x="24" y="24" width="208" height="208" rx="16" fill="none" stroke="#f5b942" stroke-width="8"/>`,
    `<text x="128" y="136" text-anchor="middle" font-size="18" fill="#eef2f6">${safe}</text>`,
    `</svg>`,
  ].join('');
}

function makeSelected({
  priority,
  source,
  slug,
  path,
  stylePack,
  confidence,
  rationale,
  provenance,
  candidate,
  extra = {},
}) {
  return freezeDeep({
    priority,
    source,
    slug: slug || null,
    path: path || candidate?.path || null,
    stylePack: stylePack || candidateStyle(candidate) || null,
    confidence: Number.isFinite(confidence) ? confidence : 0,
    rationale: String(rationale || ''),
    provenance: freezeDeep({
      repository: provenance?.repository || source,
      commit: provenance?.commit || candidate?.commit || candidate?.sourceCommit || null,
      fingerprint: provenance?.fingerprint || candidate?.fingerprint || (slug ? fingerprint({ slug, path, source }) : null),
      license: provenance?.license || candidate?.license || candidate?.licensing || null,
      ...asObject(provenance),
    }),
    sha256: candidate?.sha256 || extra.sha256 || null,
    width: candidate?.width || extra.width || null,
    height: candidate?.height || extra.height || null,
    category: candidate?.category || extra.category || null,
    localAvailable: extra.localAvailable ?? candidate?.localAvailable ?? candidate?.available ?? null,
    ...extra,
  });
}

async function maybeCall(fn, ...args) {
  if (typeof fn !== 'function') return null;
  return fn(...args);
}

function extractCandidates(result) {
  if (!result) return [];
  if (Array.isArray(result)) return result;
  if (Array.isArray(result.candidates)) return result.candidates;
  if (Array.isArray(result.results)) return result.results;
  if (Array.isArray(result.items)) return result.items;
  if (result.match) return [result.match, ...asArray(result.alternatives)];
  if (result.selected) return [result.selected];
  return [];
}

const LOCATION_QUERY_RULES = [
  [/\b(garage|workshop)\b/i, 'garage workshop'],
  [/\b(diner|roadside diner)\b/i, 'roadside diner'],
  [/\b(hallway|corridor)\b/i, 'apartment hallway'],
  [/\b(kitchen)\b/i, 'kitchen'],
  [/\b(office|ledger)\b/i, 'office'],
  [/\b(submarine)\b/i, 'submarine'],
  [/\b(train station|railway station|railway)\b/i, 'railway station'],
  [/\b(restaurant|bistro)\b/i, 'restaurant'],
  [/\b(cafe|coffee shop)\b/i, 'coffee shop'],
  [/\b(apartment|flat)\b/i, 'apartment'],
];

const PROP_NOUN_RE = /\b(drip coffee maker|coffee maker|espresso machine|coffee machine|coffee mug|dinner plate|apple pie|toolbox|tool box|mug|cup|plate|pie|kettle|toaster|lamp|phone|clipboard)\b/gi;

function concreteBackgroundSubject(scene, briefText) {
  const fields = [
    scene?.location, scene?.setting, scene?.description, scene?.set, scene?.background,
    scene?.summary, briefText,
  ].map(value => (typeof value === 'string' ? value : (value?.subject || value?.name || value?.id || ''))).filter(Boolean);
  for (const field of fields) {
    const text = String(field).trim();
    if (!text || /^studio$/i.test(text) || text === '[object Object]') continue;
    for (const [pattern, subject] of LOCATION_QUERY_RULES) if (pattern.test(text)) return subject;
    if (!/^(scene|piles nine)$/i.test(text)) return text;
  }
  const brief = String(briefText || '');
  for (const [pattern, subject] of LOCATION_QUERY_RULES) if (pattern.test(brief)) return subject;
  return fields.find(Boolean) || null;
}

function propNounsFromScene(scene) {
  const texts = [
    ...(Array.isArray(scene?.props) ? scene.props.map(item => (typeof item === 'string' ? item : item?.label || item?.name || item?.id || item?.kind || '')) : []),
    ...(Array.isArray(scene?.lines) ? scene.lines.map(line => `${line?.prop || ''} ${line?.action || ''} ${line?.text || ''}`) : []),
    ...(Array.isArray(scene?.turns) ? scene.turns.map(line => `${line?.prop || ''} ${line?.action || ''} ${line?.text || ''}`) : []),
  ].join(' ');
  return [...new Set((texts.match(PROP_NOUN_RE) || []).map(item => item.toLowerCase()))];
}

function catalogUnavailable(availability) {
  if (!availability) return false;
  const status = String(availability.status || availability.catalogStatus || availability.state || '').toLowerCase();
  if (availability.catalogInstalled === false) return true;
  if (availability.staticLibraryAvailable === false && availability.manifestEntryCount === 0) return true;
  return ['not_installed', 'catalog_not_installed', 'unavailable', 'catalog_unavailable', 'missing'].includes(status);
}

export function identifyResourceRequests(brief = {}, sceneRequirements = []) {
  const briefObj = typeof brief === 'string' ? { brief } : asObject(brief);
  const stylePack = briefObj.stylePack || briefObj.visualStyle || briefObj.style || '';
  const scenes = asArray(sceneRequirements).length
    ? asArray(sceneRequirements)
    : asArray(briefObj.scenes).length
      ? asArray(briefObj.scenes)
      : asArray(briefObj.narrativeStructure?.scenes).length
        ? asArray(briefObj.narrativeStructure.scenes)
        : [{
          id: 'scene-1',
          location: briefObj.location || briefObj.background,
          props: briefObj.props,
          furniture: briefObj.furniture,
          handProps: briefObj.handProps,
          environmentDetails: briefObj.environmentDetails,
        }];

  const requests = [];
  const briefText = [briefObj.brief, briefObj.location, briefObj.setting, briefObj.background, briefObj.description]
    .map(value => (typeof value === 'string' ? value : ''))
    .filter(Boolean)
    .join(' ');
  scenes.forEach((scene, index) => {
    const sceneId = sceneIdOf(scene, index);
    const sceneStyle = scene.stylePack || scene.visualStyle || stylePack;
    const background = concreteBackgroundSubject(scene, briefText);
    if (background) {
      requests.push({
        sceneId,
        kind: 'background',
        subject: background,
        stylePack: sceneStyle,
        function: 'environment',
        pinned: scene.pinnedBackground || scene.background?.pinned || briefObj.pinnedBackground || null,
        humanSelected: scene.background?.humanSelected || scene.humanSelectedBackground || null,
      });
    }
    for (const item of namedList(scene.furniture || briefObj.furniture)) {
      requests.push({
        sceneId, kind: 'furniture', subject: item.subject, stylePack: item.stylePack || sceneStyle,
        function: item.function || 'set-dressing', pinned: item.pinned || item.humanPinned || null,
        humanSelected: item.humanSelected || null, narrativeImportant: item.narrativeImportant !== false,
      });
    }
    const sceneProps = namedList(scene.props || briefObj.props);
    const seenPropSubjects = new Set(sceneProps.map(item => String(item.subject || '').toLowerCase()));
    const inferredProps = propNounsFromScene(scene)
      .filter(subject => ![...seenPropSubjects].some(existing => existing.includes(subject) || subject.includes(existing)))
      .map(subject => ({ subject }));
    for (const item of [...sceneProps, ...inferredProps]) {
      requests.push({
        sceneId, kind: item.kind === 'hand_prop' ? 'hand_prop' : 'prop', subject: item.subject,
        stylePack: item.stylePack || sceneStyle, function: item.function || 'narrative-prop',
        pinned: item.pinned || item.humanPinned || null, humanSelected: item.humanSelected || null,
        narrativeImportant: item.narrativeImportant !== false,
      });
    }
    for (const item of namedList(scene.handProps || scene.hand_props || briefObj.handProps)) {
      requests.push({
        sceneId, kind: 'hand_prop', subject: item.subject, stylePack: item.stylePack || sceneStyle,
        function: item.function || 'held-object', pinned: item.pinned || item.humanPinned || null,
        humanSelected: item.humanSelected || null, characterId: item.characterId || null,
        narrativeImportant: true,
      });
    }
    for (const item of namedList(scene.environmentDetails || scene.environment || briefObj.environmentDetails)) {
      requests.push({
        sceneId, kind: 'environment', subject: item.subject, stylePack: item.stylePack || sceneStyle,
        function: item.function || 'dressing', pinned: item.pinned || item.humanPinned || null,
        humanSelected: item.humanSelected || null,
      });
    }
  });
  return requests;
}

export function createAssetDirector({
  resolver,
  library,
  assetForge,
  vision,
  visionCallback,
  spatialMetaStore,
} = {}) {
  const metrics = emptyMetrics();
  const cache = new Map();
  const events = [];
  const locks = new Set();
  const humanOverrides = new Map();
  const spatialStore = spatialMetaStore || createSpatialMetaStore();
  const visionFn = typeof vision === 'function' ? vision : (visionCallback || vision || null);
  const sceneSpatial = new Map();
  let manifest = freezeDeep({
    version: 1,
    productionId: null,
    stylePack: null,
    resources: {},
    sceneBindings: {},
    requestIndex: {},
    metrics: publicMetrics(metrics),
    updatedAt: nowIso(),
  });

  function emit(type, payload = {}) {
    const event = freezeDeep({
      type,
      at: nowIso(),
      role: ASSET_DIRECTOR_ROLE,
      ...payload,
    });
    events.push(event);
    return event;
  }

  function snapshotManifest() {
    return freezeDeep({
      ...clone(manifest),
      metrics: publicMetrics(metrics),
      updatedAt: nowIso(),
    });
  }

  function commitManifest(next) {
    manifest = freezeDeep({
      ...next,
      metrics: publicMetrics(metrics),
      updatedAt: nowIso(),
    });
    return snapshotManifest();
  }

  async function readAvailability() {
    const probes = [
      maybeCall(resolver?.availability?.bind?.(resolver) || resolver?.availability),
      maybeCall(resolver?.getAvailability?.bind?.(resolver) || resolver?.getAvailability),
      maybeCall(library?.availability?.bind?.(library) || library?.availability),
    ];
    for (const probe of probes) {
      const value = await probe;
      if (value) return value;
    }
    return resolver?.catalog ? { catalogInstalled: true, ...asObject(resolver.catalog) } : null;
  }

  async function searchResolver(request) {
    const started = Date.now();
    metrics.lookupCount += 1;
    metrics.cacheLookups += 1;
    const cacheKey = requestKey(request);
    if (cache.has(cacheKey)) {
      metrics.cacheHits += 1;
      metrics.lookupMsTotal += Date.now() - started;
      return { ...cache.get(cacheKey), cacheHit: true };
    }

    const availability = await readAvailability();
    if (catalogUnavailable(availability)) {
      metrics.unavailableCatalogs += 1;
      metrics.lookupMsTotal += Date.now() - started;
      const miss = {
        availability,
        catalogUnavailable: true,
        candidates: [],
        rationale: 'AssetRizz catalog is not installed or unavailable; missing catalog is not evidence that the asset does not exist.',
        diagnosis: availability?.catalogInstalled === false || /not_installed|missing/i.test(String(availability?.status || ''))
          ? 'catalog_not_installed'
          : 'catalog_unavailable',
      };
      cache.set(cacheKey, miss);
      return miss;
    }

    let result = null;
    try {
      if (typeof resolver?.resolve === 'function') result = await resolver.resolve(request);
      else if (typeof resolver?.search === 'function') result = await resolver.search(request.subject, request);
      else if (typeof resolver === 'function') result = await resolver(request);
    } catch (error) {
      metrics.failedSearches += 1;
      metrics.lookupMsTotal += Date.now() - started;
      return {
        availability,
        candidates: [],
        error: String(error?.message || error),
        rationale: `AssetRizz lookup failed: ${String(error?.message || error).slice(0, 180)}`,
        diagnosis: 'resource_validation_failed',
      };
    }

    const candidates = extractCandidates(result).filter(candidate => !looksLikeGenericStandin(candidate, request) || request.kind === 'prop' && LITERAL_CONTAINER_RE.test(request.subject));
    const missingLocal = candidates.filter(candidate => candidate.localAvailable === false || candidate.available === false || candidate.missingLocalFile);
    if (missingLocal.length) metrics.missingLocalFiles += missingLocal.length;
    const inspection = await inspectCandidatesForRequest(candidates, request);
    const rankedCandidates = rankCandidatesByInspection(candidates, inspection);
    const payload = {
      availability,
      catalogUnavailable: false,
      candidates: rankedCandidates,
      inspection,
      match: result?.match || rankedCandidates[0] || candidates[0] || null,
      rationale: result?.rationale || result?.reason || '',
      diagnosis: result?.diagnosis || (rankedCandidates.length ? 'matched' : 'no_semantic_match'),
      confidence: result?.confidence,
    };
    cache.set(cacheKey, payload);
    metrics.lookupMsTotal += Date.now() - started;
    return payload;
  }

  async function searchLibrary(request) {
    if (!library) return [];
    try {
      if (typeof library.search === 'function') return extractCandidates(await library.search(request.subject, request));
      if (typeof library.find === 'function') return extractCandidates(await library.find(request));
      if (typeof library.list === 'function') {
        const items = extractCandidates(await library.list());
        const needle = normalizeSubject(request.subject);
        return items.filter(item => normalizeSubject(`${item.subject || ''} ${item.name || ''} ${item.id || ''} ${(item.tags || []).join(' ')}`).includes(needle));
      }
    } catch {
      return [];
    }
    return [];
  }

  async function tryCompose(request, assetrizzCandidates, libraryCandidates) {
    if (typeof resolver?.compose === 'function') {
      const composed = await resolver.compose(request, { assetrizzCandidates, libraryCandidates });
      if (composed) return composed;
    }
    const pool = [...asArray(assetrizzCandidates), ...asArray(libraryCandidates)];
    if (request.kind === 'furniture' || /\bfurniture|table and chairs|cafe furniture\b/i.test(request.subject)) {
      const table = pool.find(item => /\btable\b/i.test(`${item.subject || ''} ${item.slug || ''} ${item.name || ''}`));
      const chair = pool.find(item => /\bchair\b/i.test(`${item.subject || ''} ${item.slug || ''} ${item.name || ''}`));
      if (table && chair) {
        return {
          slug: `composed:${candidateSlug(table)}+${candidateSlug(chair)}`,
          parts: [table, chair],
          stylePack: candidateStyle(table) || candidateStyle(chair),
          rationale: `Composed ${request.subject} from existing table and chair artwork.`,
        };
      }
    }
    if (request.kind === 'background' && pool.filter(item => item.category === 'backgrounds' || item.kind === 'parallax' || item.layer).length >= 2) {
      const layers = pool.filter(item => item.layer || item.parallax || /parallax|layer/i.test(item.subcategory || '')).slice(0, 6);
      if (layers.length >= 2) {
        return {
          slug: `composed:parallax:${layers.map(candidateSlug).join('+')}`,
          parts: layers,
          stylePack: candidateStyle(layers[0]),
          rationale: `Assembled ${request.subject} from compatible existing layers.`,
        };
      }
    }
    return null;
  }

  async function generateProcedural(request) {
    if (assetForge) {
      try {
        if (typeof assetForge.generate === 'function') {
          return await assetForge.generate(request);
        }
        if (typeof assetForge.generateAsset === 'function') {
          const specInput = {
            type: request.kind === 'background' ? 'scene' : 'prop',
            name: String(request.subject || 'fallback').slice(0, 80),
            brief: request.subject,
          };
          const spec = typeof assetForge.normalizeSpec === 'function'
            ? assetForge.normalizeSpec(specInput, { brief: String(request.subject || '') })
            : specInput;
          return await assetForge.generateAsset(spec, { requestId: requestKey(request), brief: request.subject });
        }
      } catch (error) {
        return { error: String(error?.message || error) };
      }
    }
    return {
      id: `svg-${slugKey(request.subject)}`,
      slug: `procedural/${slugKey(request.subject)}`,
      name: request.subject,
      type: 'prop',
      svg: disclosedSvg(request.subject, request.stylePack),
      editable: true,
      source: 'procedural_svg',
    };
  }

  function importantVisualRequest(request) {
    if (!request) return false;
    if (request.narrativeImportant === false && request.kind !== 'background') return false;
    return ['background', 'furniture', 'prop', 'hand_prop'].includes(request.kind);
  }

  async function inspectCandidatesForRequest(candidates, request) {
    if (!importantVisualRequest(request) || !asArray(candidates).length) {
      return {
        inspectionMode: 'geometry_and_metadata_only',
        reviewKind: 'geometry_and_metadata_only',
        visionModelUsed: false,
        provenance: 'metadata_heuristic',
        ranked: [],
      };
    }
    try {
      return await inspectAssetCandidates(candidates, request, {
        vision: visionFn,
        visionEnabled: Boolean(visionFn),
      });
    } catch (error) {
      emit('asset.inspection_failed', { subject: request.subject, error: String(error?.message || error) });
      return {
        inspectionMode: 'geometry_and_metadata_only',
        reviewKind: 'geometry_and_metadata_only',
        visionModelUsed: false,
        provenance: 'metadata_heuristic',
        ranked: [],
        error: String(error?.message || error),
      };
    }
  }

  function rankCandidatesByInspection(candidates, inspection) {
    const ranked = asArray(inspection?.ranked);
    if (!ranked.length) return candidates;
    const ordered = [];
    const seen = new Set();
    for (const item of ranked) {
      if (!item?.candidate || seen.has(item.candidate)) continue;
      seen.add(item.candidate);
      ordered.push(item.candidate);
    }
    for (const candidate of candidates) {
      if (!seen.has(candidate)) ordered.push(candidate);
    }
    return ordered;
  }

  function inspectionForCandidate(inspection, candidate) {
    return asArray(inspection?.ranked).find(item => item.candidate === candidate || candidateSlug(item.candidate) === candidateSlug(candidate)) || null;
  }

  function spatialMetaForBackground(selected, request, productionId) {
    const asset = {
      ...(selected || {}),
      assetId: selected?.slug || selected?.assetId || request?.subject,
      slug: selected?.slug,
      subject: request?.subject || selected?.subject,
      sha256: selected?.sha256,
      width: selected?.width,
      height: selected?.height,
      category: selected?.category || 'backgrounds',
      kind: 'background',
      spatialMeta: selected?.spatialMeta || selected?.backgroundSpatialMeta,
    };
    const cached = spatialStore.lookup({
      assetId: asset.assetId,
      sha256: asset.sha256,
      asset,
      productionId,
    });
    const meta = cached || spatialStore.rememberDerived(asset, { productionId, request });
    if (request?.sceneId) sceneSpatial.set(request.sceneId, meta);
    return meta;
  }

  function sceneBackgroundMeta(sceneId, resources, sceneBindings) {
    if (sceneSpatial.has(sceneId)) return sceneSpatial.get(sceneId);
    const backgroundId = sceneBindings?.[sceneId]?.background;
    const resource = backgroundId ? resources?.[backgroundId] : null;
    return resource?.spatialMeta || resource?.selected?.spatialMeta || null;
  }

  function furnitureConflictForRequest(request, resources, sceneBindings) {
    if (request.kind !== 'furniture' && request.kind !== 'prop') return null;
    if (!/\b(table|counter|desk|bar|chair|stool|seat|armchair|sofa|bench|furniture)\b/i.test(request.subject || '')) return null;
    const spatialMeta = sceneBackgroundMeta(request.sceneId, resources, sceneBindings);
    if (!spatialMeta) return null;
    const conflict = detectDuplicateFurnitureConflict({
      spatialMeta,
      request,
      placement: request.placement || null,
    });
    return conflict?.blocked ? conflict : null;
  }

  function pinFromRequest(request, brief) {
    if (request.humanSelected) return request.humanSelected;
    if (request.pinned) return request.pinned;
    const pins = asArray(brief?.pinnedResources || brief?.humanSelectedAssets || brief?.pins);
    const needle = normalizeSubject(request.subject);
    return pins.find(pin => {
      const subject = normalizeSubject(pin.subject || pin.name || pin.slug || pin.id);
      return subject && (subject === needle || needle.includes(subject) || subject.includes(needle));
    }) || null;
  }

  async function resolveOne(request, brief) {
    const pin = pinFromRequest(request, brief);
    if (pin) {
      const selected = typeof pin === 'string'
        ? { slug: pin, source: 'human_pinned' }
        : pin;
      return {
        selected: makeSelected({
          priority: 'human_pinned',
          source: 'human_pinned',
          slug: candidateSlug(selected),
          path: selected.path,
          stylePack: candidateStyle(selected) || request.stylePack,
          confidence: 1,
          rationale: `Preserved human-selected or production-pinned resource for ${request.subject}.`,
          candidate: selected,
          provenance: { repository: selected.repository || 'human', commit: selected.commit || null },
        }),
        alternatives: [],
        diagnosis: 'human_pinned',
      };
    }

    const assetrizz = await searchResolver(request);
    if (assetrizz.catalogUnavailable) {
      emit('asset.catalog_unavailable', { subject: request.subject, diagnosis: assetrizz.diagnosis });
    }

    const suitable = asArray(assetrizz.candidates).find(candidate => {
      if (looksLikeGenericStandin(candidate, request) && request.narrativeImportant !== false) return false;
      if (!candidateMatchesRequest(candidate, request) && assetrizz.match !== candidate) return false;
      if (assetrizz.match === candidate && !candidateMatchesRequest(candidate, request) && candidate.suitable !== true) return false;
      if (candidate.suitable === false) return false;
      if (request.stylePack && candidateStyle(candidate) && brief?.styleMatch === 'strict' && candidateStyle(candidate) !== request.stylePack) return false;
      return true;
    });

    if (suitable && !assetrizz.catalogUnavailable) {
      metrics.assetrizzHits += 1;
      const inspected = inspectionForCandidate(assetrizz.inspection, suitable);
      const extra = {
        localAvailable: suitable.localAvailable ?? suitable.available ?? true,
        category: suitable.category || request.kind,
        visualEvaluation: inspected?.evaluation || suitable.visualEvaluation || null,
        inspectionMode: inspected?.inspectionMode || assetrizz.inspection?.inspectionMode || 'geometry_and_metadata_only',
        visionModelUsed: inspected?.visionModelUsed === true,
        visualProvenance: inspected?.provenance || 'metadata_heuristic',
      };
      if (request.kind === 'background') {
        extra.spatialMeta = spatialMetaForBackground({ ...suitable, ...extra, sha256: suitable.sha256 }, request, brief?.productionId);
      }
      return {
        selected: makeSelected({
          priority: 'assetrizz',
          source: candidateSource(suitable, 'assetrizz'),
          slug: candidateSlug(suitable),
          path: suitable.path,
          stylePack: candidateStyle(suitable) || request.stylePack,
          confidence: suitable.confidence ?? assetrizz.confidence ?? 0.86,
          rationale: suitable.rationale || assetrizz.rationale || `Selected AssetRizz artwork ${candidateSlug(suitable)} for ${request.subject}.`,
          candidate: suitable,
          extra,
        }),
        alternatives: assetrizz.candidates.filter(item => item !== suitable).slice(0, 8),
        diagnosis: suitable.localAvailable === false ? 'matching_resource_unavailable_locally' : 'assetrizz',
        inspection: assetrizz.inspection || null,
      };
    }

    if (!assetrizz.catalogUnavailable && !suitable) metrics.failedSearches += 1;

    const libraryHits = await searchLibrary(request);
    const libraryMatch = libraryHits.find(item => !looksLikeGenericStandin(item, request) || LITERAL_CONTAINER_RE.test(request.subject));
    if (libraryMatch) {
      metrics.creativeLibraryHits += 1;
      return {
        selected: makeSelected({
          priority: 'creative_library',
          source: 'creative_library',
          slug: candidateSlug(libraryMatch),
          path: libraryMatch.path,
          stylePack: candidateStyle(libraryMatch) || request.stylePack,
          confidence: libraryMatch.confidence ?? 0.74,
          rationale: libraryMatch.rationale || `Selected approved creative-library resource ${candidateSlug(libraryMatch)} for ${request.subject}.`,
          candidate: libraryMatch,
        }),
        alternatives: libraryHits.filter(item => item !== libraryMatch).slice(0, 8),
        diagnosis: 'creative_library',
      };
    }

    const composed = await tryCompose(request, assetrizz.candidates, libraryHits);
    if (composed) {
      metrics.compositions += 1;
      return {
        selected: makeSelected({
          priority: 'composed',
          source: 'composed',
          slug: composed.slug,
          stylePack: composed.stylePack || request.stylePack,
          confidence: composed.confidence ?? 0.68,
          rationale: composed.rationale || `Composed ${request.subject} from existing suitable artwork.`,
          candidate: composed,
          extra: { parts: composed.parts || [] },
        }),
        alternatives: [],
        diagnosis: 'composed',
      };
    }

    const generated = await generateProcedural(request);
    if (generated && !generated.error) {
      metrics.generatedSvgs += 1;
      return {
        selected: makeSelected({
          priority: 'procedural_svg',
          source: 'procedural_svg',
          slug: generated.slug || generated.id,
          stylePack: request.stylePack,
          confidence: 0.42,
          rationale: `No suitable existing artwork for ${request.subject}; generated an original editable fallback.`,
          candidate: generated,
          extra: { svg: generated.svg || generated.data?.svg || null, generated: true, forgeId: generated.id || null },
        }),
        alternatives: [],
        diagnosis: assetrizz.catalogUnavailable ? assetrizz.diagnosis : (assetrizz.diagnosis || 'no_semantic_match'),
      };
    }

    return {
      selected: makeSelected({
        priority: 'temporary_fallback',
        source: 'temporary_fallback',
        slug: `temporary/${slugKey(request.subject)}`,
        stylePack: request.stylePack,
        confidence: 0.1,
        rationale: `Generation failed for ${request.subject}; temporary fallback disclosed. ${generated?.error || assetrizz.rationale || 'No suitable resource was available.'}`,
        extra: { temporary: true, disclosed: true },
      }),
      alternatives: [],
      diagnosis: 'temporary_fallback',
    };
  }

  function bindScene(sceneBindings, sceneId, kind, resourceId) {
    const current = sceneBindings[sceneId] || { sceneId, background: null, furniture: [], props: [], handProps: [], environment: [] };
    if (kind === 'background') current.background = resourceId;
    else if (kind === 'furniture') current.furniture = [...new Set([...current.furniture, resourceId])];
    else if (kind === 'hand_prop') current.handProps = [...new Set([...current.handProps, resourceId])];
    else if (kind === 'environment') current.environment = [...new Set([...current.environment, resourceId])];
    else current.props = [...new Set([...current.props, resourceId])];
    sceneBindings[sceneId] = current;
  }

  async function resolveProduction(input = {}) {
    const brief = typeof input.brief === 'string' ? { brief: input.brief, ...input } : { ...asObject(input.brief), ...asObject(input) };
    const scenes = input.scenes || input.sceneRequirements || brief.scenes || [];
    const requests = identifyResourceRequests(brief, scenes);
    const productionId = input.productionId || brief.productionId || manifest.productionId || 'production';
    const resources = { ...clone(manifest.resources) };
    const sceneBindings = { ...clone(manifest.sceneBindings) };
    const requestIndex = { ...clone(manifest.requestIndex) };
    const report = [];

    emit('asset.requested', { productionId, requestCount: requests.length });

    for (const request of requests) {
      const key = requestKey(request);
      const existingId = requestIndex[key];
      if (existingId && resources[existingId]) {
        metrics.duplicatesAvoided += 1;
        metrics.cacheLookups += 1;
        metrics.cacheHits += 1;
        const resource = resources[existingId];
        if (!resource.scenes.includes(request.sceneId)) {
          metrics.crossSceneReuses += 1;
          resources[existingId] = freezeDeep({
            ...clone(resource),
            scenes: [...resource.scenes, request.sceneId],
            reused: true,
          });
        }
        bindScene(sceneBindings, request.sceneId, request.kind, existingId);
        report.push({
          sceneId: request.sceneId,
          request,
          resourceId: existingId,
          reused: true,
          selected: resources[existingId].selected,
        });
        continue;
      }

      const pinnedRequest = pinFromRequest(request, brief);
      const conflict = pinnedRequest ? null : furnitureConflictForRequest(request, resources, sceneBindings);
      if (conflict) {
        metrics.duplicatesAvoided += 1;
        const resourceId = `res-${slugKey(key)}`;
        const anchor = conflict.reuseAnchor || {};
        const selected = makeSelected({
          priority: 'assetrizz',
          source: 'assetrizz',
          slug: `${conflict.backgroundAssetId || 'background'}#${anchor.id || 'existing-surface'}`,
          stylePack: request.stylePack,
          confidence: 0.9,
          rationale: conflict.recommendation,
          extra: {
            reusedExistingSurface: true,
            surfaceAnchor: anchor,
            stagingConflict: conflict,
            generated: false,
            inspectionMode: 'geometry_and_metadata_only',
            visionModelUsed: false,
          },
        });
        const record = freezeDeep({
          resourceId,
          requestKey: key,
          kind: request.kind,
          subject: request.subject,
          stylePack: selected.stylePack || request.stylePack || null,
          selected,
          alternatives: [],
          diagnosis: conflict.diagnosis,
          scenes: [request.sceneId],
          locked: locks.has(resourceId),
          humanOverride: humanOverrides.get(resourceId) || null,
          rationale: selected.rationale,
          confidence: selected.confidence,
          provenance: selected.provenance,
          spatialMeta: sceneBackgroundMeta(request.sceneId, resources, sceneBindings),
          stagingConflict: conflict,
        });
        resources[resourceId] = record;
        requestIndex[key] = resourceId;
        bindScene(sceneBindings, request.sceneId, request.kind, resourceId);
        report.push({
          sceneId: request.sceneId,
          request,
          resourceId,
          reused: true,
          selected: record.selected,
          stagingConflict: conflict,
        });
        emit('asset.staging_conflict', {
          productionId,
          resourceId,
          sceneId: request.sceneId,
          diagnosis: conflict.diagnosis,
          recommendation: conflict.recommendation,
        });
        continue;
      }

      const resolved = await resolveOne(request, { ...brief, productionId });
      let selected = resolved.selected;
      if (request.kind === 'background' && !selected.spatialMeta) {
        const spatialMeta = spatialMetaForBackground(selected, request, productionId);
        selected = freezeDeep({ ...clone(selected), spatialMeta });
      }
      const resourceId = `res-${slugKey(key)}`;
      const record = freezeDeep({
        resourceId,
        requestKey: key,
        kind: request.kind,
        subject: request.subject,
        stylePack: selected.stylePack || request.stylePack || null,
        selected,
        alternatives: resolved.alternatives || [],
        diagnosis: resolved.diagnosis,
        scenes: [request.sceneId],
        locked: locks.has(resourceId),
        humanOverride: humanOverrides.get(resourceId) || null,
        rationale: selected.rationale,
        confidence: selected.confidence,
        provenance: selected.provenance,
        spatialMeta: selected.spatialMeta || (request.kind === 'background' ? sceneSpatial.get(request.sceneId) : null),
        visualEvaluation: selected.visualEvaluation || null,
        inspectionMode: selected.inspectionMode || resolved.inspection?.inspectionMode || null,
        visionModelUsed: selected.visionModelUsed === true,
      });
      resources[resourceId] = record;
      requestIndex[key] = resourceId;
      bindScene(sceneBindings, request.sceneId, request.kind, resourceId);
      report.push({ sceneId: request.sceneId, request, resourceId, reused: false, selected: record.selected });
      emit('asset.discovered', {
        productionId,
        resourceId,
        slug: record.selected.slug,
        priority: record.selected.priority,
        sceneId: request.sceneId,
      });
    }

    commitManifest({
      version: 1,
      productionId,
      stylePack: brief.stylePack || brief.visualStyle || null,
      resources,
      sceneBindings,
      requestIndex,
    });

    const observatory = getObservatoryView();
    return freezeDeep({
      role: ASSET_DIRECTOR_ROLE,
      productionResourceManifest: snapshotManifest(),
      assetResolutionReport: {
        productionId,
        requests: requests.length,
        uniqueResources: Object.keys(resources).length,
        scenes: observatory.scenes,
        metrics: publicMetrics(metrics),
        decisions: report,
      },
      metrics: publicMetrics(metrics),
      observatory,
    });
  }

  function requireResource(resourceId) {
    const resource = manifest.resources[resourceId];
    if (!resource) {
      const error = new Error(`Unknown resource ${resourceId}`);
      error.code = 'not_found';
      throw error;
    }
    return resource;
  }

  function replaceResource(resourceId, replacement, options = {}) {
    const current = requireResource(resourceId);
    if ((current.locked || locks.has(resourceId)) && options.unlock !== true) {
      const error = new Error(`Resource ${resourceId} is locked; human lock cannot be overwritten`);
      error.code = 'locked';
      throw error;
    }
    const selected = makeSelected({
      priority: options.priority || replacement.priority || 'human_pinned',
      source: replacement.source || 'human_pinned',
      slug: candidateSlug(replacement),
      path: replacement.path,
      stylePack: candidateStyle(replacement) || current.stylePack,
      confidence: replacement.confidence ?? 1,
      rationale: replacement.rationale || `Human replaced ${current.subject} with ${candidateSlug(replacement)}.`,
      candidate: replacement,
    });
    const next = freezeDeep({
      ...clone(current),
      selected,
      locked: options.unlock === true ? false : current.locked,
      humanOverride: { action: 'replace', at: nowIso(), replacement: selected },
      rationale: selected.rationale,
      confidence: selected.confidence,
      provenance: selected.provenance,
    });
    if (options.unlock === true) locks.delete(resourceId);
    humanOverrides.set(resourceId, next.humanOverride);
    const resources = { ...clone(manifest.resources), [resourceId]: next };
    commitManifest({ ...clone(manifest), resources });
    emit('asset.replaced', { resourceId, slug: selected.slug });
    return snapshotManifest();
  }

  function lockResource(resourceId) {
    const current = requireResource(resourceId);
    locks.add(resourceId);
    const next = freezeDeep({ ...clone(current), locked: true });
    commitManifest({ ...clone(manifest), resources: { ...clone(manifest.resources), [resourceId]: next } });
    emit('asset.locked', { resourceId, slug: current.selected?.slug });
    return snapshotManifest();
  }

  async function changeStyle(resourceId, stylePack, brief = {}) {
    const current = requireResource(resourceId);
    if (current.locked || locks.has(resourceId)) {
      const error = new Error(`Resource ${resourceId} is locked; style cannot change`);
      error.code = 'locked';
      throw error;
    }
    const resolved = await resolveOne({
      sceneId: current.scenes[0],
      kind: current.kind,
      subject: current.subject,
      stylePack,
      function: current.kind,
    }, { ...brief, stylePack, styleMatch: brief.styleMatch || 'prefer' });
    const next = freezeDeep({
      ...clone(current),
      stylePack,
      selected: resolved.selected,
      alternatives: resolved.alternatives || [],
      diagnosis: resolved.diagnosis,
      humanOverride: { action: 'changeStyle', at: nowIso(), stylePack },
      rationale: resolved.selected.rationale,
    });
    cache.clear();
    commitManifest({ ...clone(manifest), stylePack, resources: { ...clone(manifest.resources), [resourceId]: next } });
    emit('asset.style_changed', { resourceId, stylePack, slug: resolved.selected.slug });
    return snapshotManifest();
  }

  async function generateAlternative(resourceId, brief = {}) {
    const current = requireResource(resourceId);
    if (current.locked || locks.has(resourceId)) {
      const error = new Error(`Resource ${resourceId} is locked; alternative generation blocked`);
      error.code = 'locked';
      throw error;
    }
    const generated = await generateProcedural({
      kind: current.kind,
      subject: `${current.subject} alternate`,
      stylePack: current.stylePack,
    });
    metrics.generatedSvgs += 1;
    const selected = makeSelected({
      priority: 'procedural_svg',
      source: 'procedural_svg',
      slug: generated.slug || generated.id,
      stylePack: current.stylePack,
      confidence: 0.4,
      rationale: `Human requested an alternative for ${current.subject}.`,
      candidate: generated,
      extra: { svg: generated.svg || null, generated: true },
    });
    const next = freezeDeep({
      ...clone(current),
      selected,
      humanOverride: { action: 'generateAlternative', at: nowIso() },
      rationale: selected.rationale,
    });
    commitManifest({ ...clone(manifest), resources: { ...clone(manifest.resources), [resourceId]: next } });
    emit('asset.generated', { resourceId, slug: selected.slug });
    void brief;
    return snapshotManifest();
  }

  function reuseAcrossScenes(resourceId, sceneIds = []) {
    const current = requireResource(resourceId);
    const scenes = [...new Set([...current.scenes, ...asArray(sceneIds).map(String)])];
    const added = scenes.filter(id => !current.scenes.includes(id));
    metrics.crossSceneReuses += added.length;
    metrics.duplicatesAvoided += added.length;
    const next = freezeDeep({ ...clone(current), scenes, reused: scenes.length > 1 });
    const sceneBindings = clone(manifest.sceneBindings);
    for (const sceneId of added) bindScene(sceneBindings, sceneId, current.kind, resourceId);
    commitManifest({
      ...clone(manifest),
      resources: { ...clone(manifest.resources), [resourceId]: next },
      sceneBindings,
    });
    emit('asset.reused', { resourceId, scenes });
    return snapshotManifest();
  }

  async function saveToLibrary(resourceId) {
    const current = requireResource(resourceId);
    const item = {
      id: current.selected.slug || current.resourceId,
      name: current.subject,
      type: current.kind,
      source: current.selected.source,
      stylePack: current.stylePack,
      provenance: current.provenance,
      selected: current.selected,
    };
    if (typeof library?.save === 'function') await library.save(item);
    else if (typeof library?.add === 'function') await library.add(item);
    emit('asset.saved_to_library', { resourceId, id: item.id });
    return item;
  }

  function getMetrics() {
    return publicMetrics(metrics);
  }

  function getObservatoryView() {
    const resources = Object.values(manifest.resources || {}).map(resource => ({
      resourceId: resource.resourceId,
      kind: resource.kind,
      subject: resource.subject,
      scenes: resource.scenes,
      locked: resource.locked,
      selected: resource.selected,
      rationale: resource.rationale,
      confidence: resource.confidence,
      stylePack: resource.stylePack,
      diagnosis: resource.diagnosis,
      alternatives: resource.alternatives,
      provenance: resource.provenance,
    }));
    const scenes = Object.values(manifest.sceneBindings || {}).map(binding => {
      const ids = [
        binding.background,
        ...asArray(binding.furniture),
        ...asArray(binding.props),
        ...asArray(binding.handProps),
        ...asArray(binding.environment),
      ].filter(Boolean);
      return {
        sceneId: binding.sceneId,
        requested: ids.map(id => manifest.resources[id]?.subject).filter(Boolean),
        selected: ids.map(id => manifest.resources[id]).filter(Boolean).map(resource => ({
          resourceId: resource.resourceId,
          slug: resource.selected?.slug,
          source: resource.selected?.source,
          stylePack: resource.stylePack,
          confidence: resource.confidence,
          rationale: resource.rationale,
          priority: resource.selected?.priority,
        })),
        missing: ids.map(id => manifest.resources[id]).filter(resource => resource?.selected?.priority === 'temporary_fallback'),
        generated: ids.map(id => manifest.resources[id]).filter(resource => resource?.selected?.priority === 'procedural_svg'),
      };
    });
    return freezeDeep({
      role: ASSET_DIRECTOR_ROLE,
      productionId: manifest.productionId,
      metrics: publicMetrics(metrics),
      resources,
      scenes,
      events: events.slice(),
    });
  }

  async function execute(ctx = {}) {
    return resolveProduction({
      brief: ctx.brief || ctx.bible || ctx.inputs?.brief || ctx,
      scenes: ctx.scenes || ctx.sceneRequirements || ctx.inputs?.scenes || ctx.bible?.narrativeStructure?.scenes,
      productionId: ctx.productionId || ctx.production?.productionId,
      stylePack: ctx.stylePack || ctx.bible?.visualStyle,
    });
  }

  return {
    role: ASSET_DIRECTOR_ROLE,
    specialist: ASSET_DIRECTOR_SPECIALIST,
    resolveProduction,
    execute,
    identifyResourceRequests,
    replaceResource,
    lockResource,
    changeStyle,
    generateAlternative,
    reuseAcrossScenes,
    saveToLibrary,
    getManifest: snapshotManifest,
    getMetrics,
    getObservatoryView,
    getEvents: () => events.slice(),
  };
}

export default createAssetDirector;
