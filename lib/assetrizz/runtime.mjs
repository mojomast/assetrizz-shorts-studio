// Shared AssetRizz runtime: independent roots, catalog index, search,
// six-priority resolution, lazy pinned retrieval, and episode binding.
// Missing assets/manifest.jsonl is diagnosed; it is never treated as a miss.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  PINNED_ASSETRIZZ_COMMIT,
  ASSETRIZZ_SOURCE_REPO,
  resolveAssetRoots,
  diagnoseAvailability,
} from './availability.mjs';
import {
  ensurePinnedManifest,
  fetchPinned,
  retrieveAsset,
  syncCatalogMetadata,
  syncFullLibrary,
  sha256,
} from './catalog-sync.mjs';
import { openAssetIndex } from './index.mjs';
import { searchAssets } from './search.mjs';
import {
  resolveCreativeResource,
  attachPublicationManifest,
  provenanceForAssetRizz,
} from './policy.mjs';
import { buildBackgroundCatalog, isSceneBackground, sceneSetting } from './backgrounds.mjs';
import { groupParallaxLayers, compatibleGroup, planParallaxComposition, layerFromEntry } from './parallax.mjs';
import { semanticSuitability } from './policy.mjs';
import { publicAvailabilityReason, withPublicReason } from './public-reasons.mjs';
import { createAssetDirector } from '../swarm/asset-director.mjs';

const indexes = new Map();

function defaultCacheDir(options = {}) {
  if (options.cacheDir) return options.cacheDir;
  if (process.env.ASSETRIZZ_CACHE_DIR) return path.resolve(process.env.ASSETRIZZ_CACHE_DIR);
  const data = process.env.DATA_DIR || path.resolve('data');
  return path.join(data, 'assetrizz-cache');
}

export function runtimeRoots(options = {}) {
  const roots = resolveAssetRoots({
    ...options,
    cacheDir: defaultCacheDir(options),
    pinnedCommit: options.pinnedCommit || process.env.ASSETRIZZ_SHA || PINNED_ASSETRIZZ_COMMIT,
  });
  if (!roots.characterRigRoot) {
    const fallback = path.resolve('data/real-rigs');
    if (fs.existsSync(fallback)) {
      return runtimeRoots({ ...options, characterRigRoot: fallback, snapshotRoot: options.snapshotRoot || fallback });
    }
  }
  return roots;
}

function indexKey(roots) {
  return `${roots.cacheDir}::${roots.staticRoot || ''}::${roots.pinnedCommit}`;
}

export async function diagnoseRuntime(options = {}) {
  const roots = runtimeRoots(options);
  const diagnostic = await diagnoseAvailability({
    ...options,
    assetrizzRoot: options.assetrizzRoot || roots.compatRoot,
    snapshotRoot: roots.snapshotRoot,
    characterRigRoot: roots.characterRigRoot,
    staticRoot: roots.staticRoot,
    cacheDir: roots.cacheDir,
    pinnedCommit: roots.pinnedCommit,
    remoteAvailable: options.remoteAvailable !== false,
  });
  const localReason = diagnostic.staticLibraryAvailability?.status || null;
  return {
    ...diagnostic,
    reason: publicAvailabilityReason(localReason),
    moduleReason: localReason,
    catalogInstalled: diagnostic.staticLibraryAvailability?.manifestPresent === true,
    catalogStatus: diagnostic.staticLibraryAvailability?.manifestPresent
      ? 'ready'
      : (publicAvailabilityReason(localReason) || 'catalog_not_installed'),
    pinnedCommit: roots.pinnedCommit,
    sourceRepo: ASSETRIZZ_SOURCE_REPO,
    roots: diagnostic.roots,
  };
}

async function locateManifest(options = {}) {
  const roots = runtimeRoots(options);
  const local = [
    roots.staticRoot && path.join(roots.staticRoot, 'assets', 'manifest.jsonl'),
    roots.snapshotRoot && path.join(roots.snapshotRoot, 'assets', 'manifest.jsonl'),
    roots.compatRoot && path.join(roots.compatRoot, 'assets', 'manifest.jsonl'),
  ].find((file) => file && fs.existsSync(file));
  if (local) return { file: local, local: true, roots };
  if (options.allowRemote === false) {
    const cached = path.join(roots.cacheDir, roots.pinnedCommit.slice(0, 12));
    if (fs.existsSync(cached)) {
      const names = fs.readdirSync(cached).filter((name) => name.includes('manifest.jsonl'));
      if (names[0]) return { file: path.join(cached, names[0]), local: false, cached: true, roots };
    }
    return { file: null, local: false, roots, reason: 'catalog_not_installed' };
  }
  const fetched = await ensurePinnedManifest({
    ...options,
    cacheDir: roots.cacheDir,
    pinnedCommit: roots.pinnedCommit,
    staticRoot: roots.staticRoot,
    snapshotRoot: roots.snapshotRoot,
    allowRemote: options.allowRemote !== false,
  });
  return { file: fetched.file, local: fetched.local === true, cached: fetched.cached === true, roots };
}

export async function openRuntimeIndex(options = {}) {
  const located = await locateManifest(options);
  if (!located.file) {
    return { index: null, located, reason: located.reason || 'catalog_not_installed' };
  }
  const key = `${indexKey(located.roots)}::${located.file}`;
  if (indexes.has(key)) return { index: indexes.get(key), located, reason: null };
  const dbPath = options.dbPath || path.join(located.roots.cacheDir, 'asset-index.sqlite');
  const index = openAssetIndex({ dbPath, manifestPath: located.file, pinnedCommit: located.roots.pinnedCommit });
  indexes.set(key, index);
  return { index, located, reason: null };
}

export async function searchRuntime(query, filters = {}, options = {}) {
  const diagnostic = await diagnoseRuntime(options);
  const opened = await openRuntimeIndex(options);
  if (!opened.index) {
    return withPublicReason({
      query,
      matches: [],
      results: [],
      catalogInstalled: false,
      reason: diagnostic.moduleReason || 'catalog_not_installed',
      rationale: 'The static AssetRizz catalog is not installed. A missing manifest is not evidence that the requested artwork does not exist.',
      availability: diagnostic,
    });
  }
  const result = searchAssets(opened.index, query, filters, {
    availability: diagnostic,
    catalogInstalled: true,
    preferredStyle: filters.style_pack || filters.stylePack || options.preferredStyle,
    styleMode: filters.styleMode || options.styleMode,
  });
  const matches = (result.matches || []).map((row) => ({
    ...row,
    source: row.source || 'assetrizz',
    thumb: row.path ? `/api/assetrizz/file/${String(row.path).split('/').map(encodeURIComponent).join('/')}` : null,
  }));
  return withPublicReason({
    ...result,
    matches,
    results: matches,
    items: matches,
    availability: diagnostic,
    catalogSource: opened.located.local ? 'local' : 'pinned-cache',
  });
}

function foldLibrary(value) {
  return String(value || '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

export function queryStoredCreativeLibrary(query, options = {}) {
  const roots = runtimeRoots(options);
  const dirs = [
    options.libraryRoot,
    options.creativeLibraryRoot,
    roots.creativeLibraryRoot,
  ].filter(Boolean);
  const needle = foldLibrary(query);
  const terms = needle.split(' ').filter((term) => term.length > 1);
  if (!terms.length) return [];
  for (const dir of dirs) {
    const file = path.join(dir, 'library.sqlite');
    if (!fs.existsSync(file)) continue;
    let db;
    try {
      db = new DatabaseSync(file, { readOnly: true });
      const rows = db.prepare(`SELECT content, status FROM resources WHERE status='published'`).all();
      const hits = [];
      for (const row of rows) {
        let item;
        try { item = JSON.parse(row.content); } catch { continue; }
        const hay = foldLibrary([item.id, item.name, item.type, item.description, ...(item.tags || [])].join(' '));
        if (terms.every((term) => hay.includes(term))) {
          hits.push({ ...item, status: row.status, approved: true });
        }
      }
      if (hits.length) return hits;
    } catch {
      /* library is optional */
    } finally {
      try { db?.close(); } catch { /* ignore */ }
    }
  }
  return [];
}

export async function resolveRuntime(request = {}, options = {}) {
  const diagnostic = await diagnoseRuntime(options);
  const opened = await openRuntimeIndex(options);
  const supplied = options.creativeLibraryHits || request.creativeLibraryHits || [];
  const stored = supplied.length ? [] : queryStoredCreativeLibrary(request.query || request.subject || request.name || '', options);
  const resolution = resolveCreativeResource(request, {
    index: opened.index,
    availability: diagnostic,
    catalogInstalled: !!opened.index,
    pinnedCommit: diagnostic.pinnedCommit,
    preferredStyle: request.style_pack || request.style || options.preferredStyle || 'cozy_cartoon',
    creativeLibraryHits: supplied.length ? supplied : stored,
    humanSelection: request.humanSelection || request.pinned || options.humanSelection,
  });
  const publication = attachPublicationManifest(resolution);
  const provenance = resolution.provenance
    ? { ...resolution.provenance, sha256: resolution.provenance.contentSha256 || resolution.resource?.sha256 || null }
    : null;
  return withPublicReason({
    ...resolution,
    provenance,
    publication,
    reason: resolution.reason || (resolution.ok ? null : diagnostic.moduleReason),
    availability: diagnostic,
  });
}

export async function listBackgrounds(options = {}) {
  const opened = await openRuntimeIndex(options);
  if (!opened.index) {
    const diagnostic = await diagnoseRuntime(options);
    return withPublicReason({
      backgrounds: [],
      reason: diagnostic.moduleReason || 'catalog_not_installed',
      availability: diagnostic,
    });
  }
  const rows = opened.index.filterScan({ category: 'backgrounds' }, 1000);
  const catalog = buildBackgroundCatalog(rows.filter(isSceneBackground));
  return { backgrounds: catalog.scenes, subjects: catalog.subjects, styles: catalog.styles, count: catalog.sceneCount };
}

export async function listParallax(options = {}) {
  const opened = await openRuntimeIndex(options);
  if (!opened.index) {
    const diagnostic = await diagnoseRuntime(options);
    return withPublicReason({
      groups: [],
      reason: diagnostic.moduleReason || 'catalog_not_installed',
      availability: diagnostic,
    });
  }
  const rows = opened.index.filterScan({ category: 'backgrounds', subcategory: 'parallax' }, 1000);
  return groupParallaxLayers(rows);
}

export async function retrieveRuntimeFile(rel, options = {}) {
  const roots = runtimeRoots(options);
  return fetchPinned(rel, {
    ...options,
    cacheDir: roots.cacheDir,
    pinnedCommit: roots.pinnedCommit,
    staticRoot: roots.staticRoot,
    snapshotRoot: roots.snapshotRoot,
    characterRigRoot: roots.characterRigRoot,
    assetrizzRoot: roots.compatRoot,
    allowRemote: options.allowRemote !== false,
  });
}

export async function syncRuntime(body = {}, options = {}) {
  if (body.confirm !== true && body.optIn !== true) {
    const error = new Error('Offline AssetRizz sync is opt-in. Pass confirm:true to download pinned metadata or artwork into the cache.');
    error.code = 'sync_opt_in_required';
    throw error;
  }
  const roots = runtimeRoots(options);
  const syncOptions = {
    ...options,
    cacheDir: roots.cacheDir,
    pinnedCommit: roots.pinnedCommit,
    staticRoot: roots.staticRoot,
    snapshotRoot: roots.snapshotRoot,
    destRoot: body.destRoot || path.join(roots.cacheDir, 'library', roots.pinnedCommit),
  };
  if (body.mode === 'full') return syncFullLibrary({ ...syncOptions, limit: body.limit });
  return syncCatalogMetadata(syncOptions);
}

function publicationRecord(resolution) {
  const provenance = resolution?.provenance || {};
  return {
    source: resolution?.source || null,
    priority: resolution?.priority || null,
    fallbackReason: resolution?.fallbackReason || resolution?.rationale || null,
    reason: publicAvailabilityReason(resolution?.reason) || null,
    slug: resolution?.resource?.slug || provenance.slug || null,
    path: resolution?.resource?.path || provenance.path || null,
    subject: resolution?.resource?.subject || resolution?.query || null,
    category: resolution?.resource?.category || null,
    stylePack: resolution?.resource?.style_pack || resolution?.resource?.stylePack || null,
    provenance: {
      sourceRepo: provenance.sourceRepo || ASSETRIZZ_SOURCE_REPO,
      sourceCommit: provenance.sourceCommit || PINNED_ASSETRIZZ_COMMIT,
      slug: provenance.slug || resolution?.resource?.slug || null,
      path: provenance.path || resolution?.resource?.path || null,
      sha256: provenance.sha256 || provenance.contentSha256 || resolution?.resource?.sha256 || null,
      version: provenance.version || provenance.sourceCommit || PINNED_ASSETRIZZ_COMMIT,
      transforms: provenance.transforms || [],
      license: provenance.license || null,
    },
  };
}

function publicationProvenance(selected = {}) {
  const raw = selected.provenance || {};
  return {
    sourceRepo: raw.sourceRepo || (selected.priority === 'assetrizz' || selected.source === 'assetrizz' ? ASSETRIZZ_SOURCE_REPO : raw.repository || selected.source || null),
    sourceCommit: raw.sourceCommit || raw.commit || (selected.path ? PINNED_ASSETRIZZ_COMMIT : null),
    slug: raw.slug || selected.slug || null,
    path: raw.path || selected.path || null,
    sha256: raw.sha256 || raw.contentSha256 || selected.sha256 || null,
    version: raw.version || raw.sourceCommit || raw.commit || (selected.path ? PINNED_ASSETRIZZ_COMMIT : null),
    transforms: raw.transforms || [],
    license: raw.license || null,
  };
}

function existingPin(episode, sceneId, key) {
  const current = episode?.studio?.assetrizz?.scenes?.[sceneId]?.[key];
  if (current?.source === 'human_pinned' || current?.priority === 1 || current?.humanPinned) return current;
  return null;
}

function sceneQueryText(scene) {
  return [scene?.name, scene?.location, scene?.setting, scene?.description].filter(Boolean).join(' ');
}

function sceneWantsInterior(scene) {
  const text = sceneQueryText(scene).toLowerCase();
  if (/\b(exterior|outside|outdoors|garden)\b/.test(text)) return false;
  if (/\b(interior|inside|indoors|room)\b/.test(text)) return true;
  if (/\b(cottage|tavern|tea house|parlour|parlor)\b/.test(text) && !/\bexterior\b/.test(text)) return true;
  return false;
}

function biomeForScene(scene, background) {
  const text = `${sceneQueryText(scene)} ${background?.subject || ''} ${background?.slug || ''}`.toLowerCase();
  if (/\b(forest|clearing|park|grove)\b/.test(text)) return 'forest';
  if (/\b(coast|beach|ocean|shore|harbor|harbour)\b/.test(text)) return 'coast';
  if (/\b(desert|dune)\b/.test(text)) return 'desert';
  if (/\b(mountain|peak|valley)\b/.test(text)) return 'mountains';
  if (/\b(night town|night_town|village night)\b/.test(text)) return 'night_town';
  const subject = background?.subject;
  const setting = subject ? sceneSetting(subject) : null;
  if (setting?.outdoor) {
    if (/forest|clearing|grove/.test(subject)) return 'forest';
    if (/coast|tide|harbor|ocean/.test(subject)) return 'coast';
    if (/desert/.test(subject)) return 'desert';
    if (/mountain|snowy|valley/.test(subject)) return 'mountains';
  }
  return null;
}

async function bindSceneParallax(scene, background, previous, options) {
  if (previous?.layers?.length) return previous;
  const biome = biomeForScene(scene, background);
  if (!biome) return null;
  const opened = await openRuntimeIndex(options);
  if (!opened.index) return null;
  const rows = opened.index.filterScan({ category: 'backgrounds', subcategory: 'parallax' }, 1000);
  const grouped = groupParallaxLayers(rows);
  const stylePack = options.stylePack || background?.stylePack || 'cozy_cartoon';
  const group = compatibleGroup(grouped.groups, { stylePack, biome })
    || grouped.groups.find((item) => item.biome === biome);
  if (!group || !Object.keys(group.layers).length) return null;
  const plan = planParallaxComposition({ group, camera: { x: 640, y: 360, zoom: 1 } });
  if (!plan.ok) return null;
  return {
    biome: group.biome,
    stylePack: group.stylePack,
    layers: Object.values(group.layers).map((entry) => ({
      layer: layerFromEntry(entry),
      slug: entry.slug,
      path: entry.path,
      subject: entry.subject,
      sha256: entry.sha256 || null,
    })),
    plan,
  };
}

// Specific AssetRizz scene plates, most specific first.
const SPECIFIC_PLATES = [
  [/\broadside diner\b|\bdiner\b/, 'roadside diner'],
  [/\bgarage workshop\b|\bgarage\b/, 'garage workshop'],
  [/\bauto repair(?: garage)?\b/, 'auto repair garage'],
  [/\b(?:mechanical )?workshop\b/, 'workshop'],
];

const LOCATION_PLATE_QUERIES = {
  restaurant: 'restaurant',
  'dining room': 'restaurant dining room',
  cafe: 'cafe',
  apartment: 'apartment',
  library: 'library interior',
  classroom: 'classroom',
  kitchen: 'kitchen',
};

const PLACE_WORDS = /\b(station|platform|railway|railroad|forest|clearing|woods|park|garden|diner|restaurant|kitchen|cafe|garage|workshop|library|classroom|school|office|street|alley|beach|coast|harbor|harbour|cottage|tavern|castle|cave|dungeon|corridor|hallway|apartment|bedroom|hospital|church|museum|market|farm|barn|rooftop|bridge|observatory|laboratory|lab|interior|exterior|room|hall|shop|store|desert|mountain|valley|swamp|meadow|orchard|foundry|mine|village|town|studio set)\b/;

export function sceneNameDescribesPlace(name) {
  return PLACE_WORDS.test(cleanPlace(name).toLowerCase());
}

function cleanPlace(value) {
  return String(value || '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Background search text for a scene. Uses the scene location / setting (plus the
 * brief or title when they name a more specific plate) and never the abstract
 * scene title ("House Rules", "Ceremony"), which used to be searched as
 * "<title> background" and fell back to procedural SVG.
 */
export function backgroundQueryForScene(scene = {}, episode = {}, options = {}) {
  const location = cleanPlace(scene.location).toLowerCase();
  // A scene name is usable only when it actually describes the place
  // ("Forest clearing", "1940s railway station interior"), never an abstract
  // story title ("House Rules", "Ceremony", "Betsy Starts").
  const namePlace = sceneNameDescribesPlace(scene.name) ? cleanPlace(scene.name).toLowerCase() : '';
  const setting = cleanPlace(scene.setting).toLowerCase() || namePlace;
  const sceneOwn = [setting, location, cleanPlace(scene.description)].filter(Boolean).join(' ');
  const context = [
    options.brief, options.title,
    episode?.brief?.raw, typeof episode?.brief === 'string' ? episode.brief : '',
    episode?.studio?.brief, episode?.title,
  ].filter(v => typeof v === 'string').join(' ').toLowerCase().replace(/[-_]+/g, ' ');
  const specific = (text) => {
    for (const [pattern, query] of SPECIFIC_PLATES) if (pattern.test(text)) return query;
    return null;
  };
  const own = specific(sceneOwn);
  if (own) return own;
  if (setting && setting !== location && !LOCATION_PLATE_QUERIES[setting]) return setting;
  // A generic stage location (apartment/studio) or a restaurant can be refined
  // by the brief/title, e.g. a loosely mapped garage workshop or a roadside diner.
  const refinable = {
    restaurant: /\bdiner\b/,
    cafe: /\bdiner\b/,
    apartment: /\b(garage|workshop)\b/,
    studio: /\b(diner|garage|workshop|restaurant)\b/,
    '': /\b(diner|garage|workshop|restaurant)\b/,
  };
  if (Object.hasOwn(refinable, location) && refinable[location].test(context)) {
    const fromContext = specific(context);
    if (fromContext) return fromContext;
  }
  if (location && LOCATION_PLATE_QUERIES[location]) return LOCATION_PLATE_QUERIES[location];
  if (location && location !== 'studio') return location;
  if (setting) return setting;
  return specific(context) || location || 'studio';
}

export async function bindEpisodeAssets(episode, options = {}) {
  if (!episode?.stage?.scenes) return episode;
  const next = structuredClone(episode);
  const studio = next.studio && typeof next.studio === 'object' ? next.studio : { version: 1 };
  studio.version = 1;
  const previous = studio.assetrizz && typeof studio.assetrizz === 'object' ? studio.assetrizz : {};
  const scenes = { ...(previous.scenes || {}) };
  const provenance = [];
  const fallbackReasons = [];

  for (const scene of next.stage.scenes) {
    const pinnedBg = existingPin(next, scene.id, 'background') || (scene.humanBackground || options.humanSelections?.[scene.id]?.background);
    const background = pinnedBg
      ? { ...pinnedBg, source: 'human_pinned', humanPinned: true }
      : publicationRecord(await resolveRuntime({
        query: backgroundQueryForScene(scene, next, options),
        category: 'backgrounds',
        subcategory: 'scene',
        role: 'background',
        location: scene.location,
        sceneName: scene.name,
        indoor: sceneWantsInterior(scene),
        outdoor: /\b(exterior|outside|outdoors)\b/.test(sceneQueryText(scene).toLowerCase()),
        style_pack: options.stylePack || 'cozy_cartoon',
        humanSelection: options.humanSelections?.[scene.id]?.background,
      }, options));
    if (background.source !== 'assetrizz' && background.source !== 'human_pinned') {
      fallbackReasons.push({ sceneId: scene.id, kind: 'background', reason: background.fallbackReason || background.reason, source: background.source });
    }
    const props = {};
    for (const prop of scene.props || []) {
      const pinned = existingPin(next, scene.id, 'props')?.[prop.id] || options.humanSelections?.[scene.id]?.props?.[prop.id];
      const resolved = pinned
        ? { ...pinned, source: 'human_pinned', humanPinned: true }
        : publicationRecord(await resolveRuntime({
          query: prop.label || prop.kind || prop.id,
          category: /table|chair|shelf|clock|armchair/.test(String(prop.label || prop.kind || '')) ? 'furniture' : undefined,
          role: 'prop',
          style_pack: options.stylePack || 'cozy_cartoon',
        }, options));
      props[prop.id] = resolved;
      if (resolved.source !== 'assetrizz' && resolved.source !== 'human_pinned') {
        fallbackReasons.push({ sceneId: scene.id, kind: 'prop', propId: prop.id, reason: resolved.fallbackReason || resolved.reason, source: resolved.source });
      }
      if (resolved.provenance) provenance.push(resolved.provenance);
    }
    if (background.provenance) provenance.push(background.provenance);
    scenes[scene.id] = {
      background,
      props,
      handProps: previous.scenes?.[scene.id]?.handProps || [],
      parallax: await bindSceneParallax(scene, background, previous.scenes?.[scene.id]?.parallax, options),
    };
  }

  studio.assetrizz = {
    version: 1,
    pinnedCommit: PINNED_ASSETRIZZ_COMMIT,
    sourceRepo: ASSETRIZZ_SOURCE_REPO,
    scenes,
    provenance,
    fallbackReasons,
    publication: provenance.map((item) => ({ ...item })),
    boundAt: new Date().toISOString(),
  };
  next.studio = studio;
  return next;
}

export function applyResourceManifest(episode, manifest, options = {}) {
  if (!episode || !manifest) return episode;
  const next = structuredClone(episode);
  const studio = next.studio && typeof next.studio === 'object' ? next.studio : { version: 1 };
  studio.version = 1;
  const scenes = { ...(studio.assetrizz?.scenes || {}) };
  const resources = manifest.resources || {};
  const bindings = manifest.sceneBindings || {};
  for (const scene of next.stage?.scenes || []) {
    const binding = bindings[scene.id] || bindings[scene.id.replace(/^scene-0/, 'scene-')] || {};
    const pick = (id) => resources[id] || null;
    const bgId = Array.isArray(binding.background) ? binding.background[0] : binding.background;
    const bg = pick(bgId);
    const props = { ...(scenes[scene.id]?.props || {}) };
    for (const prop of scene.props || []) {
      const ids = [...(binding.props || []), ...(binding.furniture || [])];
      const needle = String(prop.label || prop.kind || prop.id || '').toLowerCase();
      const match = ids.map(pick).find((row) => {
        const hay = `${row?.selected?.slug || ''} ${row?.request?.subject || ''} ${row?.selected?.rationale || ''}`.toLowerCase();
        return !needle || hay.includes(needle) || needle.split(/\s+/).some((token) => token && hay.includes(token));
      }) || ids.map(pick).find(Boolean);
      if (match?.selected) {
        const selected = match.selected;
        props[prop.id] = {
          source: selected.priority || selected.source,
          slug: selected.slug,
          path: selected.path,
          provenance: publicationProvenance(selected),
          fallbackReason: selected.priority === 'assetrizz' ? null : selected.rationale,
        };
      }
    }
    scenes[scene.id] = {
      ...(scenes[scene.id] || {}),
      background: bg?.selected ? {
        source: bg.selected.priority || bg.selected.source,
        slug: bg.selected.slug,
        path: bg.selected.path,
        provenance: publicationProvenance(bg.selected),
        fallbackReason: bg.selected.priority === 'assetrizz' ? null : bg.selected.rationale,
      } : scenes[scene.id]?.background || null,
      props,
      handProps: (binding.handProps || []).map(pick).filter(Boolean),
    };
  }
  studio.assetrizz = {
    version: 1,
    pinnedCommit: PINNED_ASSETRIZZ_COMMIT,
    sourceRepo: ASSETRIZZ_SOURCE_REPO,
    scenes,
    manifest,
    provenance: Object.values(resources).map((row) => row?.selected?.provenance).filter(Boolean),
    metrics: manifest.metrics || options.metrics || null,
  };
  next.studio = studio;
  next.productionResourceManifest = manifest;
  return next;
}

export async function reconstructFromProvenance(provenance, options = {}) {
  if (!provenance?.path) {
    return { ok: false, reason: 'validation_failed', error: 'Provenance is missing a path' };
  }
  const hit = await retrieveAsset({ path: provenance.path, sha256: provenance.sha256 || provenance.contentSha256 }, {
    ...options,
    cacheDir: runtimeRoots(options).cacheDir,
    pinnedCommit: provenance.sourceCommit || PINNED_ASSETRIZZ_COMMIT,
    allowRemote: options.allowRemote !== false,
  });
  const expected = provenance.sha256 || provenance.contentSha256;
  if (expected && hit.sha256 !== expected) {
    return { ok: false, reason: 'validation_failed', expected, actual: hit.sha256 };
  }
  return { ok: true, file: hit.file, sha256: hit.sha256, path: provenance.path, sourceCommit: provenance.sourceCommit };
}

export function createRuntimeDirector(options = {}) {
  return createAssetDirector({
    resolver: {
      async availability() {
        const diagnostic = await diagnoseRuntime(options);
        const remoteUsable = options.allowRemote !== false;
        const localInstalled = diagnostic.catalogInstalled === true;
        return {
          ...diagnostic,
          localCatalogInstalled: localInstalled,
          catalogInstalled: localInstalled || remoteUsable,
          // Local snapshot diagnosis stays catalog_not_installed on /status.
          // The director may still search the pinned remote catalog.
          status: localInstalled ? 'ready' : (remoteUsable ? 'pinned_remote' : diagnostic.catalogStatus),
          catalogStatus: localInstalled ? 'ready' : (remoteUsable ? 'pinned_remote' : diagnostic.catalogStatus),
        };
      },
      async resolve(request) {
        const { STYLE_PACKS } = await import('./style-matrix.mjs');
        const requestedStyle = request.stylePack || options.preferredStyle || 'cozy_cartoon';
        const stylePack = STYLE_PACKS[requestedStyle] ? requestedStyle : 'cozy_cartoon';
        const category = request.kind === 'background' ? 'backgrounds'
          : request.kind === 'furniture' ? 'furniture'
          : (request.kind === 'prop' || request.kind === 'hand_prop') ? undefined
          : undefined;
        const resolved = await resolveRuntime({
          query: request.subject || request.query,
          category,
          categories: (request.kind === 'prop' || request.kind === 'hand_prop') ? ['props', 'furniture'] : undefined,
          excludeCategories: request.kind === 'background' ? undefined : ['backgrounds'],
          subcategory: request.kind === 'background' ? 'scene' : undefined,
          style_pack: stylePack,
          humanSelection: request.humanSelection || request.pinned,
          role: request.kind === 'background' ? 'background' : request.kind,
        }, options);
        const match = resolved.resource || resolved.search?.matches?.[0] || null;
        return {
          match,
          candidates: resolved.search?.matches || (match ? [match] : []),
          rationale: resolved.rationale,
          diagnosis: resolved.reason,
          confidence: resolved.ok ? 0.9 : 0,
        };
      },
    },
    library: options.library,
  });
}

export { retrieveAsset, sha256, PINNED_ASSETRIZZ_COMMIT, semanticSuitability };
