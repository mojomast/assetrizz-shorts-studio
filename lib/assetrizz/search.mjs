// Natural-language AssetRizz search with synonym, slug, category and style
// awareness. Ranking is calibrated and always returns a human-readable rationale.
// Semantic guardrails refuse superficially similar but functionally different art.

import { AVAILABILITY_REASONS, classifyAvailability } from './availability.mjs';
import { rankStyleMatch, normalizeStyleMode } from './style-matrix.mjs';

const STOPWORDS = new Set([
  'a', 'an', 'the', 'of', 'for', 'and', 'or', 'to', 'in', 'on', 'with', 'from',
  'old', 'fashioned', 'style', 'some', 'any', 'please', 'need', 'needs',
]);

const IRREGULAR = Object.freeze({
  shelves: 'shelf',
  shelveses: 'shelf',
  knives: 'knife',
  leaves: 'leaf',
  children: 'child',
  mice: 'mouse',
  furniture: 'furniture',
});

const SYNONYMS = Object.freeze({
  cafe: ['cafe', 'coffeehouse', 'coffee shop'],
  furniture: ['furniture', 'furnishings'],
  table: ['table', 'desk'],
  chair: ['chair', 'seat', 'stool'],
  clock: ['clock', 'timepiece'],
  grandfather: ['grandfather', 'longcase', 'tallcase'],
  bookshelf: ['bookshelf', 'bookcase', 'shelving', 'shelf'],
  shelving: ['shelving', 'shelf', 'bookshelf', 'hutch'],
  kitchen: ['kitchen', 'cookhouse'],
  cauldron: ['cauldron', 'kettle'],
  hallway: ['hallway', 'corridor', 'passage'],
  corridor: ['corridor', 'hallway', 'passage'],
  inn: ['inn', 'tavern', 'pub'],
  tavern: ['tavern', 'inn', 'pub'],
  lantern: ['lantern', 'oil lantern', 'oil_lantern', 'hanging lantern'],
  crate: ['crate', 'box'],
  chest: ['chest', 'coffer'],
  storage: ['storage', 'store'],
  vessel: ['vessel', 'pot'],
  magical: ['magical', 'magic', 'witch'],
  space: ['space', 'sci_fi', 'scifi', 'science'],
  station: ['station'],
});

const COMPOUNDS = Object.freeze({
  grandfatherclock: 'grandfather clock',
  longcaseclock: 'longcase clock',
  bookshelf: 'book shelf',
  bookcase: 'book case',
  coffeeshop: 'coffee shop',
  scifi: 'sci fi',
  sciencefiction: 'science fiction',
  oldfashioned: 'old fashioned',
});

// Query patterns that must resolve to specific subjects when those subjects exist.
const INTENT_RULES = Object.freeze([
  {
    id: 'cafe_furniture',
    test: /\b(cafe|coffee shop|coffeehouse)\b.*\b(furniture|table|chair|seat)|\b(furniture|tables?|chairs?)\b.*\b(cafe|coffee)/i,
    subjects: ['wooden_table', 'dining_table', 'wooden_chair', 'armchair', 'rocking_chair'],
    categories: ['furniture', 'props'],
    function: 'cafe_seating',
  },
  {
    id: 'storage_container',
    test: /\bstorage\s+(container|box|crate|chest)|\b(container|crate|chest)\b/i,
    subjects: ['crate', 'chest'],
    categories: ['props', 'furniture'],
    function: 'storage',
    unless: /\b(espresso|coffee machine|telephone|phone)\b/i,
  },
  {
    id: 'grandfather_clock',
    test: /\b(grandfather|longcase|tallcase)\s+clock|\bgrandfather\b/i,
    subjects: ['longcase_clock'],
    categories: ['furniture'],
    function: 'timekeeping_furniture',
  },
  {
    id: 'library_shelving',
    test: /\b(library|book)\s+(shelving|shelf|shelves|case|cases)|\bbookshel(f|ves)|\bbookcase/i,
    subjects: ['bookshelf', 'tall_bookshelf'],
    categories: ['props', 'furniture'],
    function: 'library_storage',
  },
  {
    id: 'kitchen_shelving',
    test: /\bkitchen\s+(shelving|shelf|shelves|hutch|storage)|\bspice\s+(shelf|rack)/i,
    subjects: ['kitchen_hutch', 'spice_shelf', 'spice_rack'],
    categories: ['furniture', 'props'],
    function: 'kitchen_storage',
  },
  {
    id: 'magical_cooking_vessel',
    test: /\b(magical|magic|witch(?:es)?)\s+(cooking\s+)?(vessel|pot|cauldron)|\bcauldron\b/i,
    subjects: ['cauldron'],
    categories: ['props'],
    function: 'magical_cooking',
  },
  {
    id: 'space_station_hallway',
    test: /\b(space\s+station|spaceship|sci[- ]?fi|science[- ]fiction)\s+(hallway|corridor|passage)|\bspace station hallway\b/i,
    subjects: ['sci_fi_corridor'],
    categories: ['backgrounds'],
    function: 'sci_fi_interior',
  },
  {
    id: 'old_fashioned_inn',
    test: /\b(old[- ]fashioned|historic|traditional)?\s*(inn|tavern|public house)\b|\bold-fashioned inn\b/i,
    subjects: ['tavern_interior'],
    categories: ['backgrounds'],
    function: 'inn_interior',
  },
]);

// Pairs that must never be treated as matches.
const NEGATIVE_GUARDS = Object.freeze([
  {
    id: 'espresso_is_not_cooking_pot',
    query: /\b(espresso(\s+machine)?|coffee\s+machine|coffee\s+maker)\b/i,
    rejectSubjects: ['cooking_pot', 'cauldron', 'clay_oven', 'tea_set'],
    rejectTokens: ['pot', 'cauldron', 'oven'],
    reason: 'An espresso machine is not a cooking pot or cauldron.',
  },
  {
    id: 'telephone_is_not_wall_clock',
    query: /\b(telephone|phone|desk phone|rotary phone)\b/i,
    rejectSubjects: ['wall_clock', 'longcase_clock', 'sundial'],
    rejectTokens: ['clock'],
    reason: 'A telephone is not a wall clock.',
  },
  {
    id: 'railway_is_not_village_street',
    query: /\b(railway|railroad|train)\s+station|\brailway\b/i,
    rejectSubjects: ['village_street', 'village_cottage', 'lantern_festival_street'],
    rejectTokens: ['village'],
    reason: 'A railway station is not a village street.',
  },
]);

const CATEGORY_HINTS = Object.freeze([
  [/\b(background|interior|exterior|hallway|corridor|street|landscape|scene)\b/i, 'backgrounds'],
  [/\b(chair|table|shelf|shelving|bed|wardrobe|clock|hutch)\b/i, 'furniture'],
  [/\b(prop|barrel|crate|cauldron|pot|chest)\b/i, 'props'],
  [/\b(vehicle|cart|wagon|locomotive|ferry)\b/i, 'vehicles'],
  [/\b(building|cottage|inn exterior|lighthouse)\b/i, 'buildings'],
  [/\b(tree|bush|foliage|plant)\b/i, 'foliage'],
]);

export function singularize(token) {
  const t = String(token || '').toLowerCase();
  if (IRREGULAR[t]) return IRREGULAR[t];
  if (t.endsWith('ies') && t.length > 4) return t.slice(0, -3) + 'y';
  if (t.endsWith('sses')) return t.slice(0, -2);
  if (t.endsWith('ches') || t.endsWith('shes') || t.endsWith('xes')) return t.slice(0, -2);
  if (t.endsWith('s') && !t.endsWith('ss') && t.length > 3) return t.slice(0, -1);
  return t;
}

export function normalizeQuery(query) {
  let raw = String(query || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/[^a-z0-9\s]+/g, ' ');
  raw = raw.replace(/\s+/g, ' ').trim();
  const compact = raw.replace(/\s+/g, '');
  if (COMPOUNDS[compact]) raw = COMPOUNDS[compact];
  const tokens = raw.split(' ').filter(Boolean).map((token) => {
    if (COMPOUNDS[token]) return COMPOUNDS[token];
    return token;
  }).join(' ').split(' ').filter(Boolean);
  const normalized = tokens.map(singularize);
  return { raw: String(query || ''), text: normalized.join(' '), tokens: normalized, originalTokens: tokens };
}

export function expandTokens(tokens) {
  const out = new Set(tokens);
  for (const token of tokens) {
    const syn = SYNONYMS[token];
    if (syn) for (const word of syn) out.add(singularize(word.replace(/\s+/g, '')));
    for (const [key, words] of Object.entries(SYNONYMS)) {
      if (words.includes(token) || key === token) {
        out.add(key);
        for (const word of words) out.add(singularize(word.replace(/\s+/g, '')));
      }
    }
  }
  return [...out];
}

export function detectIntent(query) {
  const text = String(query || '');
  for (const rule of INTENT_RULES) {
    if (rule.unless && rule.unless.test(text)) continue;
    if (rule.test.test(text)) return rule;
  }
  return null;
}

export function detectNegativeGuards(query) {
  return NEGATIVE_GUARDS.filter((guard) => guard.query.test(String(query || '')));
}

function ftsMatchExpression(tokens) {
  const cleaned = tokens
    .map((t) => t.replace(/[^a-z0-9]/g, ''))
    .filter((t) => t && !STOPWORDS.has(t) && t.length > 1);
  if (!cleaned.length) return null;
  return cleaned.map((t) => `"${t}"`).join(' OR ');
}

function localAvailable(record, availability) {
  if (!availability) return null;
  if (availability.staticLibraryAvailability?.status === AVAILABILITY_REASONS.catalog_not_installed) return false;
  const missing = availability.missingFiles;
  if (!Array.isArray(missing)) return availability.localFilesAvailable > 0;
  return !missing.includes(record.path);
}

function heroSuitable(record, request = {}) {
  const role = request.role || request.usage || '';
  const minHero = request.minWidth || (role === 'hero' || role === 'background' ? 256 : 0);
  if (record.category === 'icons' && (role === 'hero' || role === 'furniture' || role === 'background')) {
    return { ok: false, reason: 'Icons are too small for hero, furniture or background use.' };
  }
  if (minHero && record.width && record.width < minHero) {
    return { ok: false, reason: `Resolution ${record.width}x${record.height} is below the requested minimum.` };
  }
  const grid = record.frame_info?.grid;
  if (Array.isArray(grid) && (grid[0] > 1 || grid[1] > 1) && (role === 'hero' || request.singleObject)) {
    return { ok: false, reason: 'Sprite sheets and turnarounds are not single hero objects.' };
  }
  if (record.frame_info?.kind === 'turnaround' && request.singleObject) {
    return { ok: false, reason: 'Turnaround sheets are not single objects.' };
  }
  return { ok: true };
}

function scoreCandidate(record, ctx) {
  const reasons = [];
  let score = 0;
  const subject = String(record.subject || '');
  const hay = [
    record.slug, record.subject, record.category, record.subcategory,
    record.style_pack, record.description, ...(record.tags || []),
  ].join(' ').toLowerCase().replace(/[_/]+/g, ' ');

  if (ctx.intent?.subjects?.includes(subject)) {
    score += 48;
    reasons.push(`Intent ${ctx.intent.id} maps to subject ${subject}`);
  }
  if (ctx.normalized.tokens.includes(subject) || ctx.normalized.text.replace(/\s+/g, '_') === subject) {
    score += 36;
    reasons.push(`Exact subject match for ${subject}`);
  }
  if (subject && ctx.normalized.text.includes(subject.replace(/_/g, ' '))) {
    score += 18;
    reasons.push(`Query contains subject phrase ${subject.replace(/_/g, ' ')}`);
  }

  let overlap = 0;
  for (const token of ctx.expanded) {
    if (!token || STOPWORDS.has(token)) continue;
    if (hay.includes(token)) overlap += 1;
  }
  score += overlap * 4;
  if (overlap) reasons.push(`Matched ${overlap} normalized token${overlap === 1 ? '' : 's'}`);

  if (ctx.filters.category && record.category === ctx.filters.category) {
    score += 10;
    reasons.push(`Category ${record.category} matches the request`);
  } else if (ctx.intent?.categories?.includes(record.category)) {
    score += 8;
    reasons.push(`Category ${record.category} fits the requested function`);
  } else if (ctx.categoryHint && record.category === ctx.categoryHint) {
    score += 6;
    reasons.push(`Category hint ${ctx.categoryHint}`);
  }

  if (ctx.preferredStyle) {
    const style = rankStyleMatch(record.style_pack, ctx.preferredStyle, ctx.styleMode);
    if (style.ok) {
      score += Math.round(style.score * 16);
      reasons.push(style.reason);
    } else {
      score -= 20;
      reasons.push(style.reason);
    }
    ctx.styleResult = style;
  }

  if (record.category === 'backgrounds' && record.subcategory === 'scene') {
    score += 4;
    reasons.push('Complete scene background');
  }
  if (record.width >= 384) {
    score += 3;
    reasons.push(`Usable resolution ${record.width}x${record.height}`);
  } else if (record.width && record.width <= 64) {
    score -= 6;
    reasons.push(`Small sprite ${record.width}x${record.height}`);
  }

  const available = localAvailable(record, ctx.availability);
  if (available === true) {
    score += 5;
    reasons.push('Available locally');
  } else if (available === false && ctx.availability?.remoteAvailable) {
    score += 1;
    reasons.push('Listed in catalog; file can be retrieved from the pinned remote');
  }

  if (ctx.previousUsage?.includes(record.slug) || ctx.previousUsage?.includes(record.subject)) {
    score += 7;
    reasons.push('Previously used successfully in this production');
  }

  if (typeof record.fts_rank === 'number') {
    score += Math.max(0, 8 - Math.abs(record.fts_rank));
  }

  return { score, reasons, available };
}

function rejectedByGuard(record, guards) {
  for (const guard of guards) {
    if (guard.rejectSubjects.includes(record.subject)) {
      return guard;
    }
  }
  return null;
}

export function searchAssets(index, query, filters = {}, context = {}) {
  const availability = context.availability || null;
  const catalogInstalled = context.catalogInstalled
    ?? availability?.staticLibraryAvailability?.manifestPresent
    ?? (index && index.stats().entryCount > 0);

  if (!catalogInstalled) {
    const reason = availability?.staticLibraryAvailability?.status === AVAILABILITY_REASONS.catalog_unavailable
      ? AVAILABILITY_REASONS.catalog_unavailable
      : AVAILABILITY_REASONS.catalog_not_installed;
    return {
      query,
      matches: [],
      reason,
      catalogInstalled: false,
      rationale: reason === AVAILABILITY_REASONS.catalog_not_installed
        ? 'The static AssetRizz catalog is not installed. A missing manifest is not evidence that the requested artwork does not exist.'
        : 'The static AssetRizz catalog is installed but unreadable.',
    };
  }

  const normalized = normalizeQuery(query);
  const intent = detectIntent(query) || detectIntent(normalized.text);
  const guards = detectNegativeGuards(query);
  const expanded = expandTokens(normalized.tokens);
  const categoryHint = filters.category || CATEGORY_HINTS.find(([re]) => re.test(query) || re.test(normalized.text))?.[1] || null;
  const preferredStyle = filters.style_pack || filters.style || context.preferredStyle || null;
  const styleMode = normalizeStyleMode(filters.styleMode || context.styleMode || 'prefer');
  const limit = Math.max(1, Math.min(40, Number(filters.limit) || 12));

  const candidates = new Map();
  const add = (row) => { if (row?.slug) candidates.set(row.slug, row); };

  if (intent) {
    for (const subject of intent.subjects) {
      for (const row of index.getBySubject(subject, { style_pack: filters.style_pack })) add(row);
    }
  }
  for (const token of normalized.tokens) {
    const subjectGuess = token.replace(/\s+/g, '_');
    for (const row of index.getBySubject(subjectGuess, { style_pack: filters.style_pack })) add(row);
  }

  const match = ftsMatchExpression([...expanded, ...(intent?.subjects || []).flatMap((s) => s.split('_'))]);
  if (match) {
    for (const row of index.ftsSearch(match, {
      category: filters.category,
      subcategory: filters.subcategory,
      style_pack: filters.style_pack,
      minWidth: filters.minWidth,
      minHeight: filters.minHeight,
    }, 120)) add(row);
  }

  if (filters.subject) {
    for (const row of index.getBySubject(filters.subject, filters)) add(row);
  }

  const scored = [];
  const rejected = [];
  for (const record of candidates.values()) {
    if (filters.category && record.category !== filters.category) continue;
    if (Array.isArray(filters.categories) && filters.categories.length && !filters.categories.includes(record.category)) continue;
    if (Array.isArray(filters.excludeCategories) && filters.excludeCategories.includes(record.category)) continue;
    if (filters.subcategory && record.subcategory !== filters.subcategory) continue;
    if (filters.style_pack && record.style_pack !== filters.style_pack && styleMode === 'strict') continue;
    if (filters.perspective === 'isometric' && record.style_pack !== 'isometric_voxel') continue;
    if (filters.perspective === 'side' && !['pixel_16bit', 'pixel_32', 'retro_8bit', 'monochrome_1bit'].includes(record.style_pack)
      && record.category === 'characters') continue;

    const guard = rejectedByGuard(record, guards);
    if (guard) {
      rejected.push({ slug: record.slug, subject: record.subject, reason: guard.reason, guard: guard.id });
      continue;
    }

    const suitability = heroSuitable(record, { ...filters, ...context });
    if (!suitability.ok && (filters.role === 'hero' || context.role === 'hero' || filters.singleObject)) {
      rejected.push({ slug: record.slug, subject: record.subject, reason: suitability.reason });
      continue;
    }

    const ctx = {
      intent, normalized, expanded, filters, categoryHint, preferredStyle, styleMode,
      availability, previousUsage: context.previousUsage || [],
    };
    const ranked = scoreCandidate(record, ctx);
    if (preferredStyle) {
      const style = rankStyleMatch(record.style_pack, preferredStyle, styleMode);
      if (!style.ok && styleMode !== 'flexible') {
        rejected.push({ slug: record.slug, subject: record.subject, reason: style.reason, unsuitable: true });
        continue;
      }
    }
    if (ranked.score <= 0) continue;
    scored.push({
      ...record,
      score: ranked.score,
      availableLocally: ranked.available,
      rationale: ranked.reasons,
      suitability,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  const matches = scored.slice(0, limit);

  if (!matches.length) {
    const unsuitable = rejected.some((r) => r.unsuitable);
    const reason = classifyAvailability({
      catalogInstalled: true,
      catalogReadable: true,
      catalogPresent: true,
      semanticMatch: false,
      suitable: !unsuitable,
    }) || (unsuitable
      ? AVAILABILITY_REASONS.matching_artwork_unsuitable
      : AVAILABILITY_REASONS.no_semantic_match);
    return {
      query,
      normalized: normalized.text,
      intent: intent?.id || null,
      matches: [],
      rejected: rejected.slice(0, 12),
      reason: guards.length && !unsuitable ? AVAILABILITY_REASONS.no_semantic_match : reason,
      catalogInstalled: true,
      rationale: guards.length
        ? guards.map((g) => g.reason).join(' ')
        : 'No semantically suitable AssetRizz artwork matched this request.',
      guards: guards.map((g) => g.id),
    };
  }

  const top = matches[0];
  let reason = null;
  if (availability && top.availableLocally === false) {
    reason = availability.remoteAvailable
      ? AVAILABILITY_REASONS.matching_resource_unavailable_locally
      : AVAILABILITY_REASONS.catalog_installed_resource_missing;
  }

  return {
    query,
    normalized: normalized.text,
    intent: intent?.id || null,
    matches,
    rejected: rejected.slice(0, 12),
    reason,
    catalogInstalled: true,
    rationale: top.rationale.join('; '),
    guards: guards.map((g) => g.id),
  };
}

export function explainCandidate(candidate) {
  if (!candidate) return 'No candidate.';
  return `${candidate.slug} (${candidate.subject}, ${candidate.style_pack}) score ${candidate.score}: ${(candidate.rationale || []).join('; ')}`;
}

export { INTENT_RULES, NEGATIVE_GUARDS, STOPWORDS };
