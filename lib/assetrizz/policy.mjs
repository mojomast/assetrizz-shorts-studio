// Shared six-priority creative resource resolution policy.
// Human pins win; AssetRizz artwork is preferred; procedural SVG is a genuine
// gap fallback; temporary fallbacks are disclosed. Provenance is immutable.

import crypto from 'node:crypto';
import { AVAILABILITY_REASONS } from './availability.mjs';
import { searchAssets, normalizeQuery, expandTokens, detectIntent, STOPWORDS } from './search.mjs';
import { fallbackSvgHints, stylesCompatible, normalizeStyleMode } from './style-matrix.mjs';
import { sceneSetting } from './backgrounds.mjs';
import { PINNED_ASSETRIZZ_COMMIT, ASSETRIZZ_SOURCE_REPO } from './availability.mjs';

export const RESOLUTION_PRIORITIES = Object.freeze([
  { rank: 1, source: 'human_pinned', label: 'Human-selected or production-pinned resource' },
  { rank: 2, source: 'assetrizz', label: 'Suitable existing AssetRizz artwork' },
  { rank: 3, source: 'creative_library', label: 'Approved RizzTV creative library resource' },
  { rank: 4, source: 'composed', label: 'Non-destructive composition of existing artwork' },
  { rank: 5, source: 'procedural_svg', label: 'Original procedural SVG for a genuine gap' },
  { rank: 6, source: 'temporary_fallback', label: 'Disclosed temporary fallback' },
]);

const GENERIC_STANDINS = Object.freeze([
  'crate', 'box', 'counter', 'rectangle', 'generic', 'placeholder', 'cube',
]);

const PROCEDURAL_NATIVE = Object.freeze([
  'chart', 'chyron', 'lower third', 'lower-third', 'overlay', 'typography',
  'title card', 'broadcast graphic', 'caption', 'subtitle', 'graph',
]);

function freezeProvenance(value) {
  return Object.freeze({
    sourceRepo: value.sourceRepo || null,
    sourceCommit: value.sourceCommit || null,
    slug: value.slug || null,
    path: value.path || null,
    contentSha256: value.contentSha256 || null,
    version: value.version || null,
    transforms: Object.freeze([...(value.transforms || [])]),
    license: value.license || null,
  });
}

export function provenanceForAssetRizz(record, extras = {}) {
  return freezeProvenance({
    sourceRepo: extras.sourceRepo || ASSETRIZZ_SOURCE_REPO,
    sourceCommit: extras.sourceCommit || PINNED_ASSETRIZZ_COMMIT,
    slug: record.slug,
    path: record.path,
    contentSha256: extras.contentSha256 || record.sha256 || null,
    version: extras.version || extras.sourceCommit || PINNED_ASSETRIZZ_COMMIT,
    transforms: extras.transforms || [],
    license: record.license || extras.license || 'original, generated for Kyle Durepos',
  });
}

export function provenanceForLibrary(item, extras = {}) {
  return freezeProvenance({
    sourceRepo: extras.sourceRepo || 'rizztv-creative-library',
    sourceCommit: extras.sourceCommit || null,
    slug: item.id || item.slug,
    path: item.path || null,
    contentSha256: item.hash || item.contentSha256 || extras.contentSha256 || null,
    version: item.version || extras.version || null,
    transforms: extras.transforms || [],
    license: item.license || extras.license || 'studio',
  });
}

export function provenanceForGenerated(spec, extras = {}) {
  const payload = JSON.stringify({ spec, transforms: extras.transforms || [] });
  return freezeProvenance({
    sourceRepo: 'assetrizz-shorts-studio',
    sourceCommit: extras.sourceCommit || null,
    slug: spec.id || spec.slug || 'procedural',
    path: spec.path || null,
    contentSha256: extras.contentSha256 || crypto.createHash('sha256').update(payload).digest('hex'),
    version: extras.version || '1.0.0',
    transforms: extras.transforms || [],
    license: extras.license || 'MIT',
  });
}

function isProceduralNative(request) {
  const text = `${request.query || ''} ${request.kind || ''} ${request.role || ''}`.toLowerCase();
  return PROCEDURAL_NATIVE.some((token) => text.includes(token));
}

function looksLikeGenericStandin(candidate, request) {
  const subject = String(candidate?.subject || candidate?.kind || candidate?.id || '').toLowerCase();
  const query = String(request.query || request.subject || '').toLowerCase();
  const requestedGeneric = GENERIC_STANDINS.some((word) => new RegExp(`\\b${word}\\b`).test(query));
  if (requestedGeneric) return false;
  return GENERIC_STANDINS.some((word) => subject === word || subject.endsWith('_' + word));
}

function requestIsImportant(request) {
  if (request.important === false) return false;
  if (request.important === true) return true;
  const role = String(request.role || request.usage || '');
  return ['hero', 'narrative', 'story', 'prop', 'background'].includes(role) || !!request.query;
}

const GENERIC_QUERY_TOKENS = new Set([
  ...STOPWORDS,
  'background', 'interior', 'exterior', 'scene', 'wide', 'prop', 'furniture',
  'studio', 'hero', 'object', 'item', 'asset', 'artwork', 'plate',
]);

const MATERIAL_TOKENS = new Set([
  'brass', 'wooden', 'wood', 'antique', 'ornate', 'plain', 'worn', 'chipped',
  'iron', 'gold', 'silver', 'paint', 'metal', 'copper', 'bronze',
]);

const PERIOD_INTERIORS = new Set(['tavern_interior', 'tea_house', 'castle_hall']);

function candidateHay(match) {
  return [
    match?.slug, match?.subject, match?.category, match?.subcategory,
    match?.description, ...(match?.tags || []),
  ].join(' ').toLowerCase().replace(/[_/]+/g, ' ');
}

function hayHasToken(hay, token) {
  if (!token) return false;
  if (hay.includes(token)) return true;
  const expanded = expandTokens([token]);
  return expanded.some((word) => word && hay.includes(word));
}

function distinctiveNouns(query) {
  const normalized = normalizeQuery(query);
  return normalized.tokens.filter((token) => token && !GENERIC_QUERY_TOKENS.has(token) && !MATERIAL_TOKENS.has(token) && token.length > 1);
}

function backgroundCompatible(match, request) {
  const query = `${request.query || ''} ${request.subject || ''} ${request.location || ''} ${request.setting || ''} ${request.sceneName || ''}`.toLowerCase();
  const subject = String(match?.subject || '');
  const setting = sceneSetting(subject);
  const intent = detectIntent(query) || detectIntent(request.query || '');
  if (intent?.subjects?.includes(subject)) return { ok: true };

  if (/\b(railway|railroad|train station|railway station|station platform)\b/.test(query)
    && !/(station|railway|railroad|platform|train)/.test(subject)) {
    return { ok: false, detail: 'No railway-station plate exists; refusing an unrelated scene background.' };
  }
  if (/\bsci[- ]?fi\b|\bscience fiction\b|\bspaceship\b|\bspace station\b/.test(query)) {
    if (!/sci_fi|star_field|observatory|corridor/.test(subject) && subject !== 'sci_fi_corridor') {
      return { ok: false, detail: 'Requested sci-fi setting does not match this scene plate.' };
    }
  } else if (/sci_fi|star_field/.test(subject) && !/\b(sci|space|corridor|hallway|spaceship)\b/.test(query)) {
    return { ok: false, detail: 'A sci-fi corridor is not a compatible stand-in for this setting.' };
  }

  const wantsInterior = /\b(interior|inside|indoors)\b/.test(query) || request.indoor === true;
  const wantsExterior = /\b(exterior|outside|outdoors)\b/.test(query) || request.outdoor === true;
  if (wantsInterior && (setting?.plateView === 'exterior' || setting?.outdoor || subject === 'cozy_cottage')) {
    return { ok: false, detail: 'An exterior plate cannot represent an interior scene.' };
  }
  if (wantsExterior && setting?.indoor && setting?.plateView !== 'exterior') {
    return { ok: false, detail: 'An interior plate cannot represent an exterior scene.' };
  }
  if (/\bperiod\b/.test(query) && wantsInterior && !PERIOD_INTERIORS.has(subject)) {
    return { ok: false, detail: 'Period interiors require a compatible period room plate.' };
  }
  if (/\bcottage\b/.test(query) && wantsInterior && subject === 'cozy_cottage') {
    return { ok: false, detail: 'The cozy cottage plate is an exterior view.' };
  }
  return { ok: true };
}

export function semanticSuitability(match, request = {}) {
  if (!match) return { ok: false, reason: AVAILABILITY_REASONS.no_semantic_match, detail: 'No candidate.' };
  const query = String(request.query || request.subject || request.name || '');
  const intent = detectIntent(query);
  const hay = candidateHay(match);
  const nouns = distinctiveNouns(query);
  const intentHit = !!(intent?.subjects?.includes(match.subject));

  if ((request.category === 'backgrounds' || request.role === 'background' || match.category === 'backgrounds')
    && (request.category === 'backgrounds' || request.role === 'background' || /\b(background|interior|exterior|scene)\b/.test(query))) {
    const setting = backgroundCompatible(match, request);
    if (!setting.ok) return { ok: false, reason: AVAILABILITY_REASONS.matching_artwork_unsuitable, detail: setting.detail };
  }

  if (intentHit) return { ok: true };

  if (nouns.length) {
    const missing = nouns.filter((noun) => !hayHasToken(hay, noun));
    if (missing.length) {
      return {
        ok: false,
        reason: AVAILABILITY_REASONS.matching_artwork_unsuitable,
        detail: `Candidate ${match.slug || match.subject} does not represent ${missing.join(', ')}.`,
      };
    }
  } else if (request.category === 'backgrounds' || request.role === 'background') {
    return {
      ok: false,
      reason: AVAILABILITY_REASONS.matching_artwork_unsuitable,
      detail: 'Background request has no distinctive setting noun.',
    };
  }

  if (/\b(trolley|cart|periscope|teapot|cup|lantern|chair|armchair)\b/.test(query)
    && ['foliage', 'terrain', 'backgrounds'].includes(match.category)) {
    return { ok: false, reason: AVAILABILITY_REASONS.matching_artwork_unsuitable, detail: 'Foliage or terrain cannot stand in for the requested object.' };
  }
  return { ok: true };
}

function suitableAssetRizz(match, request, options) {
  if (!match) return { ok: false, reason: AVAILABILITY_REASONS.no_semantic_match };
  if (looksLikeGenericStandin(match, request) && requestIsImportant(request)) {
    return { ok: false, reason: AVAILABILITY_REASONS.matching_artwork_unsuitable, detail: 'Generic crate/box/counter stand-ins cannot represent an important narrative object.' };
  }
  const preferred = options.preferredStyle || request.style_pack || request.style;
  if (preferred && match.style_pack) {
    const compat = stylesCompatible(preferred, match.style_pack, options.styleMode || request.styleMode);
    if (!compat.ok && normalizeStyleMode(options.styleMode || request.styleMode) !== 'flexible') {
      return { ok: false, reason: AVAILABILITY_REASONS.matching_artwork_unsuitable, detail: compat.reason };
    }
  }
  if (request.minWidth && match.width && match.width < request.minWidth) {
    return { ok: false, reason: AVAILABILITY_REASONS.matching_artwork_unsuitable, detail: 'Resolution is unsuitable for the requested placement.' };
  }
  const semantic = semanticSuitability(match, request);
  if (!semantic.ok) return semantic;
  return { ok: true };
}

function disclosedFallback(request, reason, extras = {}) {
  return {
    ok: true,
    priority: 6,
    source: 'temporary_fallback',
    disclosed: true,
    fallbackReason: reason,
    query: request.query,
    resource: extras.resource || {
      kind: 'temporary_fallback',
      label: request.query || 'unresolved resource',
      note: 'Temporary fallback; not a silent substitute.',
    },
    provenance: freezeProvenance({
      sourceRepo: 'assetrizz-shorts-studio',
      sourceCommit: extras.sourceCommit || null,
      slug: 'temporary-fallback',
      path: null,
      contentSha256: null,
      version: 'temporary',
      transforms: [],
      license: 'studio-temporary',
    }),
    rationale: `Temporary fallback disclosed: ${reason}`,
  };
}

export function resolveCreativeResource(request = {}, context = {}) {
  const query = request.query || request.subject || request.name || '';
  const styleMode = normalizeStyleMode(request.styleMode || context.styleMode || 'prefer');
  const preferredStyle = request.style_pack || request.style || context.preferredStyle || 'cozy_cartoon';
  const availability = context.availability || null;
  const catalogInstalled = context.catalogInstalled
    ?? availability?.staticLibraryAvailability?.manifestPresent
    ?? !!(context.index && context.index.stats().entryCount > 0);

  if (request.humanSelection || request.pinned || context.humanSelection) {
    const pinned = request.humanSelection || request.pinned || context.humanSelection;
    return {
      ok: true,
      priority: 1,
      source: 'human_pinned',
      query,
      resource: pinned,
      provenance: pinned.provenance || provenanceForAssetRizz(pinned, {
        sourceCommit: pinned.sourceCommit || context.pinnedCommit,
        transforms: pinned.transforms || request.transforms || [],
      }),
      rationale: 'Preserved a deliberate human or production-pinned creative choice.',
    };
  }

  if (isProceduralNative(request) && request.preferProcedural !== false) {
    const hints = fallbackSvgHints(preferredStyle);
    const spec = {
      id: `svg-${String(query || 'graphic').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      kind: 'procedural_svg',
      query,
      style: hints,
    };
    return {
      ok: true,
      priority: 5,
      source: 'procedural_svg',
      query,
      resource: spec,
      fallbackReason: 'Broadcast graphics, typography, charts and overlays are naturally procedural.',
      provenance: provenanceForGenerated(spec, { transforms: request.transforms || [] }),
      rationale: 'Dynamic broadcast graphics continue to use original procedural SVG.',
    };
  }

  let assetSearch = null;
  if (context.index && catalogInstalled) {
    assetSearch = searchAssets(context.index, query, {
      category: request.category,
      categories: request.categories,
      excludeCategories: request.excludeCategories,
      subcategory: request.subcategory,
      style_pack: styleMode === 'strict' ? preferredStyle : request.style_pack,
      styleMode,
      minWidth: request.minWidth,
      role: request.role,
      limit: request.limit || 8,
    }, {
      availability,
      catalogInstalled: true,
      preferredStyle,
      styleMode,
      previousUsage: context.previousUsage,
      role: request.role,
    });

    if ((!assetSearch.matches || !assetSearch.matches.length) && request.subcategory) {
      assetSearch = searchAssets(context.index, query, {
        category: request.category,
        categories: request.categories,
        excludeCategories: request.excludeCategories,
        style_pack: styleMode === 'strict' ? preferredStyle : request.style_pack,
        styleMode,
        minWidth: request.minWidth,
        role: request.role,
        limit: request.limit || 8,
      }, {
        availability,
        catalogInstalled: true,
        preferredStyle,
        styleMode,
        previousUsage: context.previousUsage,
        role: request.role,
      });
    }

    const viable = [];
    for (const match of assetSearch.matches) {
      const suit = suitableAssetRizz(match, request, { preferredStyle, styleMode });
      if (suit.ok) viable.push(match);
    }
    if (!viable.length && assetSearch.matches.length) {
      assetSearch = {
        ...assetSearch,
        rejected: [
          ...(assetSearch.rejected || []),
          ...assetSearch.matches.map((match) => ({
            slug: match.slug,
            subject: match.subject,
            reason: semanticSuitability(match, request).detail || 'matching artwork unsuitable',
            unsuitable: true,
          })),
        ],
        matches: [],
        reason: AVAILABILITY_REASONS.matching_artwork_unsuitable,
        rationale: 'Search hits failed the shared semantic suitability threshold.',
      };
    }
    if (viable.length) {
      const chosen = viable[0];
      return {
        ok: true,
        priority: 2,
        source: 'assetrizz',
        query,
        resource: chosen,
        alternatives: viable.slice(1, 6),
        search: assetSearch,
        provenance: provenanceForAssetRizz(chosen, {
          sourceCommit: context.pinnedCommit || PINNED_ASSETRIZZ_COMMIT,
          transforms: request.transforms || [],
        }),
        rationale: chosen.rationale?.join('; ') || assetSearch.rationale,
      };
    }
  } else if (!catalogInstalled) {
    assetSearch = {
      matches: [],
      reason: availability?.staticLibraryAvailability?.status || AVAILABILITY_REASONS.catalog_not_installed,
      rationale: 'Static AssetRizz catalog is not installed; this is not a semantic miss.',
      catalogInstalled: false,
    };
  }

  const libraryHits = context.creativeLibraryHits || request.creativeLibraryHits || [];
  const approved = libraryHits.filter((item) => item && (item.status === 'published' || item.approved || item.status == null));
  if (approved.length) {
    const chosen = approved[0];
    return {
      ok: true,
      priority: 3,
      source: 'creative_library',
      query,
      resource: chosen,
      search: assetSearch,
      provenance: provenanceForLibrary(chosen, { transforms: request.transforms || [] }),
      rationale: 'Used an approved RizzTV creative library resource after AssetRizz lookup.',
    };
  }

  const compositions = context.composeCandidates || request.composeCandidates || [];
  if (compositions.length) {
    const chosen = compositions[0];
    return {
      ok: true,
      priority: 4,
      source: 'composed',
      query,
      resource: chosen,
      search: assetSearch,
      provenance: freezeProvenance({
        sourceRepo: chosen.sourceRepo || ASSETRIZZ_SOURCE_REPO,
        sourceCommit: chosen.sourceCommit || context.pinnedCommit || PINNED_ASSETRIZZ_COMMIT,
        slug: chosen.slug || chosen.id || 'composed',
        path: chosen.path || null,
        contentSha256: chosen.contentSha256 || chosen.sha256 || null,
        version: chosen.version || context.pinnedCommit || PINNED_ASSETRIZZ_COMMIT,
        transforms: chosen.transforms || request.transforms || ['compose'],
        license: chosen.license || 'original, generated for Kyle Durepos',
      }),
      rationale: chosen.rationale || 'Composed or adapted existing suitable artwork without destroying source references.',
    };
  }

  const catalogMissing = !catalogInstalled;
  const genuineGap = catalogInstalled && (
    !assetSearch?.matches?.length
    || assetSearch.reason === AVAILABILITY_REASONS.no_semantic_match
    || assetSearch.reason === AVAILABILITY_REASONS.matching_artwork_unsuitable
  );

  if ((genuineGap || request.allowGenerateWhenCatalogMissing) && context.generateSvg !== false) {
    const hints = fallbackSvgHints(preferredStyle);
    const spec = {
      id: `svg-${String(query || 'resource').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      kind: 'procedural_svg',
      query,
      style: hints,
    };
    const fallbackReason = catalogMissing
      ? `${assetSearch?.reason || AVAILABILITY_REASONS.catalog_not_installed}: static catalog unavailable, so original SVG is a disclosed generation fallback rather than a claim that the artwork does not exist.`
      : (assetSearch?.rationale || 'No suitable existing artwork; generated an original editable SVG.');
    return {
      ok: true,
      priority: 5,
      source: 'procedural_svg',
      query,
      resource: spec,
      search: assetSearch,
      fallbackReason,
      catalogReason: catalogMissing ? (assetSearch?.reason || AVAILABILITY_REASONS.catalog_not_installed) : (assetSearch?.reason || AVAILABILITY_REASONS.no_semantic_match),
      provenance: provenanceForGenerated(spec, { transforms: request.transforms || [] }),
      rationale: fallbackReason,
    };
  }

  if (catalogMissing) {
    return {
      ok: false,
      priority: null,
      source: null,
      query,
      resource: null,
      search: assetSearch,
      reason: assetSearch?.reason || AVAILABILITY_REASONS.catalog_not_installed,
      fallbackReason: 'Static catalog is not installed; refusing to report a semantic miss.',
      rationale: assetSearch?.rationale,
    };
  }

  if (request.allowTemporaryFallback || context.allowTemporaryFallback) {
    return disclosedFallback(request, assetSearch?.rationale || 'Generation failed and no suitable existing resource was available.');
  }

  return {
    ok: false,
    priority: null,
    source: null,
    query,
    resource: null,
    search: assetSearch,
    reason: assetSearch?.reason || AVAILABILITY_REASONS.no_semantic_match,
    rationale: assetSearch?.rationale || 'Unresolved resource request.',
  };
}

export function attachPublicationManifest(resolution, extras = {}) {
  return Object.freeze({
    query: resolution.query,
    source: resolution.source,
    priority: resolution.priority,
    fallbackReason: resolution.fallbackReason || null,
    provenance: resolution.provenance,
    publishedAt: extras.publishedAt || new Date().toISOString(),
    reconstructable: !!(resolution.provenance?.sourceCommit && (resolution.provenance?.path || resolution.source === 'procedural_svg' || resolution.source === 'human_pinned')),
  });
}

export { GENERIC_STANDINS };
