// Creative resource resolution for the conversational Director release.
//
// resolveResources():
//   1. searches the published creative library for an existing reusable item,
//   2. otherwise submits an Asset Forge request, runs it and approves/publishes
//      it (review requests are approved in auto mode; `reviewPolicy:'review'`
//      leaves them awaiting human review),
//   3. verifies the published pin in the library,
//   4. falls back to deterministic inline procedural art / prop specs if the
//      library or Forge are unavailable or fail, with an honest warning.
//
// saveReusable(): saves a project character, scene or asset to the creative
// library (draft or published) using the library `import` action with shapes
// that pass server/library.mjs normalization.
//
// Both functions are graceful when `library` / `forge` / `assets` are missing
// (unit tests, offline demos). No network or paid calls are made here — the
// optional assets service is only read for local rig metadata.
//
// Ownership: conv-cast-art. See docs/conversation-cast-art.md.

import crypto from 'node:crypto';
import {normalizeStage} from '../lib/stage.mjs';
import {normalizeRig, normalizeMotion} from '../lib/motions.mjs';
import {normalizeCues} from '../lib/graphics.mjs';
import {normalizeVectorArt, inspectVectorArt, repairVectorArt} from '../lib/vector-art.mjs';
import {locations, propKinds} from '../lib/scenery-vocabulary.mjs';
import {MAX_SPEC_BYTES} from '../lib/asset-forge.mjs';
import {findVectorPropRecipe, buildRecipeArt, resolveRecipeParams} from '../lib/vector-recipes.mjs';
import {characterLibraryItem} from '../lib/conv-cast.mjs';
import {
  createBackdrop, createPropArt, suggestSceneProps, detectBackdropSet, parseLighting
} from '../lib/conv-art.mjs';

const KIND_TO_TYPE = {
  prop: 'prop', vector: 'prop', scene: 'scene', motion: 'motion', graphics: 'graphics',
  character: 'character', camera: 'camera'
};
const LIBRARY_TYPES = ['prop', 'scene', 'character', 'motion', 'graphics', 'camera', 'episode', 'other'];
const SPEC_KEYS = {
  prop: ['preset', 'kind', 'color', 'label', 'name', 'scale', 'tags', 'reuse', 'palette', 'parts', 'variant', 'art', 'svg'],
  scene: ['preset', 'location', 'lighting', 'props', 'name', 'tags', 'reuse'],
  character: ['preset', 'name', 'actorId', 'role', 'rig', 'characterId', 'hidden', 'tags', 'reuse'],
  motion: ['preset', 'source', 'gesture', 'side', 'intensity', 'duration', 'loop', 'clipId', 'name', 'tags', 'reuse', 'keyframes'],
  camera: ['preset', 'shot', 'zoom', 'focus', 'name', 'tags', 'reuse'],
  graphics: ['preset', 'name', 'cues', 'tags', 'reuse']
};
const HEX6 = /^#[0-9a-f]{6}$/i;
const VECTOR_PRESET_HINTS = [
  ['vector-dishwasher', /dishwasher|dish pit|dish-pit|washing up/],
  ['broken-fridge', /broken (?:fridge|refrigerator)|out of order fridge|dented fridge/],
  ['wedding-cake', /wedding cake|tiered cake|celebration cake/],
  ['office-chair', /office chair|swivel chair|desk chair/],
  ['cash-register', /cash register|\btill\b|antique register/],
  ['bank-sign', /bank sign|bank marquee|bank facade/],
  ['hands-plate', /serving platter|hands holding|serving plate/],
  ['dishpit', /dish ?pit station|dish station/]
];
const VECTOR_ART_HINTS = [
  ['coffee-machine', /coffee machine|espresso machine|coffee maker|espresso/],
  ['bookshelf', /bookshelf|bookcase|shelf of books|books\b/],
  ['console', /console|control panel|computer terminal|workstation|\bterminal\b|nav(?:igation)? (?:screen|desk|console)/]
];

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
function record(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function words(v) { return String(v ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function clip(v, max) { return String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
function slug(v, max = 40) {
  const s = words(v).replace(/\s+/g, '-').slice(0, max).replace(/-+$/g, '');
  return s || 'item';
}
function uniq(list) { return [...new Set(list)]; }
function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(v => canonicalJson(v));
  if (record(value)) {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = canonicalJson(value[k]);
    return out;
  }
  return value;
}
function sha256Hex(text) { return crypto.createHash('sha256').update(String(text)).digest('hex'); }
function contentHash(type, data) { return sha256Hex(JSON.stringify(canonicalJson({type, data}))); }
function jsonBytes(v) { return Buffer.byteLength(JSON.stringify(v)); }
function envValue(env, ...keys) {
  if (!record(env)) return undefined;
  for (const k of keys) if (env[k] !== undefined && env[k] !== null && env[k] !== '') return env[k];
  return undefined;
}
function flag(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const s = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  return fallback;
}
function validId(v, max = 128) {
  return typeof v === 'string' && v.length <= max && /^[\w-][\w.-]*$/.test(v) && !v.includes('..') && !Object.hasOwn(Object.prototype, v);
}
function safeVectorArt(raw) {
  if (!raw || typeof raw !== 'object') return null;
  try {
    const normalized = normalizeVectorArt(raw);
    const fixed = repairVectorArt(normalized);
    return inspectVectorArt(fixed.art).ok ? fixed.art : repairVectorArt(normalized).art;
  } catch { return null; }
}
function titleFromText(text, fallback = 'Scene') {
  const clean = clip(text, 120);
  if (!clean) return fallback;
  const short = clean.split(' ').slice(0, 7).join(' ');
  return (short.charAt(0).toUpperCase() + short.slice(1)).slice(0, 60);
}
function vectorPresetForText(text) {
  const t = String(text ?? '').toLowerCase();
  for (const [preset, re] of VECTOR_PRESET_HINTS) if (re.test(t)) return preset;
  return null;
}
function vectorArtKindForText(text) {
  const t = String(text ?? '').toLowerCase();
  for (const [kind, re] of VECTOR_ART_HINTS) if (re.test(t)) return kind;
  return 'console';
}

// ---------------------------------------------------------------------------
// Description helpers (generic heuristics, shared by Forge specs + fallbacks)
// ---------------------------------------------------------------------------
export function locationForDescription(description, fallback = 'apartment') {
  const {set, variant} = detectBackdropSet({description});
  if (set === 'library') return 'library';
  if (set === 'restaurant') return 'restaurant';
  if (set === 'street') return 'street';
  if (set === 'moon') return 'park';
  if (set === 'interior') {
    if (['kitchen', 'cafe', 'classroom', 'studio', 'apartment', 'banquet'].includes(variant)) return variant;
    return 'apartment';
  }
  return fallback;
}

function cleanStageForgeKeys(obj) {
  return record(obj) ? obj : {};
}

function tokensForNeed(need, spec) {
  const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'some', 'scene', 'prop', 'asset', 'need', 'needs', 'want', 'wants', 'should', 'must', 'have', 'has', 'our', 'her', 'his', 'their', 'its', 'are', 'was', 'were', 'will', 'would', 'could', 'about', 'over', 'near', 'around', 'there', 'here', 'then', 'than', 'them', 'they', 'you', 'your', 'make', 'made', 'using', 'use', 'used', 'one', 'two']);
  const specText = record(spec) ? [spec.name, spec.label, spec.preset, spec.kind, spec.location, ...(Array.isArray(spec.tags) ? spec.tags : [])].filter(Boolean).join(' ') : '';
  const descText = [need?.name, need?.description, need?.query, ...(Array.isArray(need?.tags) ? need.tags : [])].filter(Boolean).join(' ');
  const specTokens = words(specText).split(' ').filter(w => w.length >= 2 && !stop.has(w));
  const descTokens = words(descText).split(' ').filter(w => w.length >= 3 && !stop.has(w));
  return uniq([...specTokens, ...descTokens]).slice(0, 12);
}

function needScoringTokens(need, spec) {
  // Tokens in the order we want them used for the SQLite query (spec words first).
  return tokensForNeed(need, spec);
}

function scoreLibraryCandidate(item, need, spec, tokens, kind) {
  if (!record(item) || item.status !== 'published') return -1;
  const type = KIND_TO_TYPE[kind];
  if (!type || item.type !== type) return -1;
  const data = record(item.data) ? item.data : {};
  if (kind === 'vector' && data.kind !== 'vector') return -1;
  if (kind === 'prop' && record(spec) && spec.kind && spec.kind !== 'vector' && data.kind !== spec.kind) return -1;
  if (kind === 'vector' && record(spec) && spec.preset && data.preset && data.preset !== spec.preset) return -1;
  if (item.type === 'scene' && record(spec) && spec.location && data.location !== spec.location) return -1;
  if (item.type === 'character' && record(spec) && spec.actorId && data.id !== spec.actorId) return -1;
  const hay = words([
    item.id, item.name, item.description, item.type, data.kind, data.preset, data.name, data.label, data.location,
    data.id, data.role, ...(Array.isArray(item.tags) ? item.tags : [])
  ].join(' '));
  const matched = tokens.filter(t => hay.includes(t));
  if (record(spec)) {
    const named = [spec.name, spec.label, spec.preset].filter(Boolean).map(words).filter(Boolean);
    for (const n of named) if (n.length >= 3 && hay.includes(n)) return 100 + matched.length;
  }
  if (!matched.length) return -1;
  if (tokens.length <= 2) return matched.length === tokens.length ? matched.length * 2 : -1;
  const needCount = Math.min(tokens.length, Math.max(2, Math.ceil(tokens.length * 0.5)));
  if (matched.length < needCount && matched.length / tokens.length < 0.66) return -1;
  return matched.length * 2 + (item.type === 'prop' ? (hay.includes(words(spec?.kind ?? '')) ? 2 : 0) : 0);
}

function searchPublished({library, type, tokens, needIndex, sceneId, kind, queries, warnings}) {
  if (typeof library !== 'function' || !tokens.length) return [];
  const attempts = [];
  const two = tokens.slice(0, 2).join(' ');
  if (two) attempts.push(two);
  if (tokens.length > 2) attempts.push(tokens[0]);
  const tried = new Set();
  for (const q of attempts) {
    if (!q || tried.has(q)) continue;
    tried.add(q);
    let page;
    try {
      page = library(new URLSearchParams({status: 'published', type, q, limit: 16}));
    } catch (error) {
      warnings.push(`Library search failed for ${type} "${q}": ${clip(error?.message ?? error, 160)}`);
      queries.push({needIndex, sceneId, kind, type, query: q, hits: 0, error: clip(error?.message ?? error, 160)});
      return [];
    }
    const items = Array.isArray(page?.items) ? page.items : [];
    queries.push({needIndex, sceneId, kind, type, query: q, hits: items.length});
    if (items.length) return items;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Forge request shaping
// ---------------------------------------------------------------------------
function specFromSuggestion(need, kind) {
  const base = record(need.spec) ? need.spec : {};
  const description = clip([need.description, need.name].filter(Boolean).join(' '), 2000);
  const suggestion = suggestSceneProps({id: need.id, title: base.name ?? need.name, description, location: base.location ?? '', lighting: base.lighting}, {})[0];
  const spec = {};
  if (suggestion) {
    if (suggestion.kind === 'vector') {
      const preset = vectorPresetForText(description);
      if (preset) spec.preset = preset;
      else { spec.kind = 'vector'; spec.art = suggestion.art ?? createPropArt(vectorArtKindForText(description)); }
      if (base.name) spec.name = clip(base.name, 120);
      if (base.label) spec.label = clip(base.label, 40);
      if (base.color && HEX6.test(base.color)) spec.color = base.color.toLowerCase();
    } else {
      spec.kind = suggestion.kind;
      if (base.name) spec.name = clip(base.name, 120);
      if (base.label) spec.label = clip(base.label, 40);
      if (base.color && HEX6.test(base.color)) spec.color = base.color.toLowerCase();
    }
  }
  return spec;
}

/**
 * Convert a need's spec into a Forge-accepted declarative spec (only known
 * fields, normalized art, derived kind/preset when the caller left them open).
 * Returns null when the spec cannot fit Forge's 6144-byte spec limit.
 */
export function forgeSpecForNeed(type, need, kind) {
  const raw = cleanStageForgeKeys(need?.spec);
  const allowed = SPEC_KEYS[type] ?? [];
  const spec = {};
  for (const key of allowed) if (raw[key] !== undefined) spec[key] = raw[key];
  const tags = uniq([
    ...(Array.isArray(spec.tags) ? spec.tags : []),
    ...(Array.isArray(need?.tags) ? need.tags : []),
    'conversational-director'
  ].map(t => words(t).replace(/\s+/g, '-')).filter(t => t && t.length <= 32)).slice(0, 12);
  if (tags.length) spec.tags = tags;
  if (spec.reuse === undefined && need?.reuse !== undefined) spec.reuse = need.reuse === true;
  const description = clip(need?.description ?? '', 4000);

  if (type === 'prop') {
    if (kind === 'vector') {
      spec.kind = 'vector';
      if (spec.art !== undefined) {
        const art = safeVectorArt(spec.art);
        if (art) spec.art = art; else delete spec.art;
      }
      if (spec.preset) delete spec.art;
      if (!spec.preset && !spec.art) {
        const preset = vectorPresetForText(description);
        if (preset) spec.preset = preset;
        else spec.art = createPropArt(vectorArtKindForText(description));
      }
      if (spec.kind && spec.color && !HEX6.test(String(spec.color))) delete spec.color;
      if (spec.label !== undefined) spec.label = clip(spec.label, 40);
      if (spec.name !== undefined) spec.name = clip(spec.name, 120);
    } else if (!spec.kind && !spec.preset && !spec.art && !spec.svg) {
      Object.assign(spec, specFromSuggestion(need, kind));
    } else if (spec.kind === 'vector') {
      // A prop need asking for the generic "vector" kind.
      delete spec.kind;
      if (!spec.preset && !spec.art) {
        const preset = vectorPresetForText(description);
        if (preset) spec.preset = preset;
        else { spec.kind = 'vector'; spec.art = createPropArt(vectorArtKindForText(description)); }
      }
    }
    if (spec.label !== undefined) spec.label = clip(spec.label, 40);
    if (spec.name !== undefined) spec.name = clip(spec.name, 120);
    if (spec.color !== undefined && !HEX6.test(String(spec.color))) delete spec.color;
  } else if (type === 'scene') {
    if (!spec.location) spec.location = locationForDescription(description);
    if (!locations.includes(spec.location)) spec.location = locationForDescription(description, 'apartment');
    if (spec.location === 'studio' && !/\b(studio|broadcast|news|anchor)\b/i.test(description)) {
      spec.location = locationForDescription(description, 'apartment');
    }
    if (!spec.lighting) spec.lighting = parseLighting(need?.lighting, 'day');
    if (!['day', 'dusk', 'night'].includes(spec.lighting)) spec.lighting = 'day';
    if (!spec.name) spec.name = clip(need?.name ?? titleFromText(need?.description ?? '', 'Scene'), 100);
  } else if (type === 'character') {
    const c = record(need?.character) ? need.character : {};
    if (!spec.name) spec.name = clip(raw.name ?? c.name ?? need?.name ?? titleFromText(need?.description ?? '', 'Character'), 48);
    if (!spec.actorId) { const a = c.actorId ?? raw.actorId ?? slug(c.id ?? spec.name, 40); if (validId(a, 64)) spec.actorId = a; }
    if (!spec.role && c.role) spec.role = clip(c.role, 100);
    if (spec.rig === undefined && c.rig && typeof c.rig === 'object') spec.rig = c.rig;
    if (spec.rig !== undefined && spec.rig !== null) {
      try { spec.rig = normalizeRig(spec.rig); } catch { delete spec.rig; }
    }
  } else if (type === 'camera') {
    if (!spec.shot && spec.zoom === undefined && !spec.focus) spec.shot = 'auto';
    if (spec.name !== undefined) spec.name = clip(spec.name, 120);
  } else if (type === 'graphics') {
    if (!Array.isArray(spec.cues) && !spec.preset) {
      const title = clip(need?.spec?.title ?? need?.name ?? titleFromText(need?.description ?? '', 'Original Graphic'), 48);
      const cueType = /weather/.test(description) ? 'weather' : /score|match/.test(description) ? 'scoreboard' : /credit/.test(description) ? 'credits' : /breaking/.test(description) ? 'breaking-news' : 'lower-third';
      spec.cues = [{type: cueType, start: 0, duration: 4, title, detail: 'Original graphic'}];
    }
    if (spec.name !== undefined) spec.name = clip(spec.name, 120);
  } else if (type === 'motion') {
    if (!spec.preset && !spec.source && !spec.gesture && !Array.isArray(spec.keyframes)) {
      spec.gesture = /wave/.test(description) ? 'wave' : /bow/.test(description) ? 'bow' : /shrug/.test(description) ? 'shrug' : /celebrat/.test(description) ? 'celebrate' : /point/.test(description) ? 'point' : /step/.test(description) ? 'step' : 'nod';
    }
    if (spec.name !== undefined) spec.name = clip(spec.name, 80);
  }
  if (jsonBytes(spec) > MAX_SPEC_BYTES) {
    // Artwork is the only large field in practice; drop it once and retry.
    if (spec.art !== undefined) {
      delete spec.art;
      if (type === 'prop' && !spec.preset) {
        const preset = vectorPresetForText(description);
        if (preset) spec.preset = preset;
      }
    }
    if (jsonBytes(spec) > MAX_SPEC_BYTES) return null;
  }
  return spec;
}

export function forgeIdempotencyKey({projectId = 'project', sceneId = null, need = {}, kind = 'prop', index = 0} = {}) {
  if (typeof need.idempotencyKey === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(need.idempotencyKey) && !need.idempotencyKey.includes('..')) return need.idempotencyKey;
  const scope = slug(projectId, 24);
  const label = words([kind, need.name ?? '', need.description ?? '', (need.spec?.preset ?? need.spec?.kind ?? need.spec?.location ?? '')].join(' '))
    .replace(/\s+/g, '-').slice(0, 44).replace(/-+$/g, '') || 'need';
  const digest = sha256Hex(JSON.stringify([projectId ?? '', sceneId ?? '', kind, index, need.description ?? '', need.spec ?? null, need.name ?? ''])).slice(0, 10);
  const key = `conv-${scope}-${label}-${digest}`.slice(0, 120).replace(/-+$/g, '');
  return key;
}

// ---------------------------------------------------------------------------
// Inline deterministic fallback resources
// ---------------------------------------------------------------------------
function makePropData(raw, fallbackText) {
  const spec = record(raw) ? raw : {};
  let suggestion = null;
  if (spec.preset !== undefined) {
    const recipe = findVectorPropRecipe(spec.preset);
    if (recipe) {
      try {
        const art = safeVectorArt(buildRecipeArt(recipe, resolveRecipeParams(recipe, {
          color: HEX6.test(String(spec.color ?? '')) ? spec.color : undefined,
          label: typeof spec.label === 'string' ? spec.label : undefined
        })));
        if (art) suggestion = {kind: 'vector', art};
      } catch { /* fall through to description-based art */ }
    }
  }
  if (suggestion === null && spec.kind && propKinds.includes(spec.kind) && spec.kind !== 'vector') {
    suggestion = {kind: spec.kind};
  } else if (suggestion === null && spec.art) {
    suggestion = {kind: 'vector', art: safeVectorArt(spec.art) ?? createPropArt(vectorArtKindForText(fallbackText))};
  } else if (suggestion === null && spec.kind === 'vector') {
    suggestion = {kind: 'vector', art: createPropArt(vectorArtKindForText(fallbackText))};
  } else if (suggestion === null) {
    suggestion = suggestSceneProps({id: 'fallback', title: spec.name, description: [fallbackText, spec.label].filter(Boolean).join(' '), location: spec.location ?? ''}, {})[0]
      ?? {kind: 'sign', label: 'PROP'};
  }
  const anchor = suggestion;
  const prop = {
    id: validId(spec.id, 120) ? spec.id : `prop-${String(anchor.kind === 'vector' ? 'art' : anchor.kind).replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-1`,
    kind: propKinds.includes(anchor.kind) ? anchor.kind : 'sign',
    x: Number.isFinite(spec.x) ? spec.x : (anchor.x ?? 640),
    y: Number.isFinite(spec.y) ? spec.y : (anchor.y ?? 570),
    scale: Number.isFinite(spec.scale) && spec.scale >= 0.01 && spec.scale <= 20 ? spec.scale : (anchor.scale ?? 1),
    z: Number.isFinite(spec.z) ? spec.z : 640
  };
  if (Number.isFinite(spec.rotation)) prop.rotation = spec.rotation;
  if (HEX6.test(String(spec.color ?? ''))) prop.color = String(spec.color).toLowerCase();
  else if (anchor.color && HEX6.test(anchor.color)) prop.color = anchor.color.toLowerCase();
  const label = spec.label ?? anchor.label;
  if (typeof label === 'string' && label.length <= 100) prop.label = label;
  if (prop.kind === 'vector') prop.art = anchor.art ?? createPropArt(vectorArtKindForText(fallbackText));
  const stage = normalizeStage({version: 1, actors: [], scenes: [{id: 'sample', name: 'Sample', location: 'studio', placements: [], props: [prop]}]});
  return stage.scenes[0].props[0];
}

function makeSceneData(rawScene, context = {}) {
  const s = record(rawScene) ? rawScene : {};
  const description = clip([s.description, s.backdropDescription, s.title, s.name, context.description].filter(Boolean).join('. '), 1000);
  const location = locations.includes(s.location) ? s.location : locationForDescription(description, 'studio');
  const lighting = ['day', 'dusk', 'night'].includes(s.lighting) ? s.lighting : parseLighting(s.lighting ?? context.lighting, 'day');
  const name = clip(s.name ?? s.title ?? titleFromText(description, 'Scene'), 100) || 'Scene';
  const props = [];
  for (const [index, p] of (Array.isArray(s.props) ? s.props : []).slice(0, 16).entries()) {
    if (!record(p) || !propKinds.includes(p.kind)) continue;
    const clean = {id: validId(p.id, 120) ? p.id : `prop-${index + 1}`, kind: p.kind, x: Number.isFinite(p.x) ? p.x : 640, y: Number.isFinite(p.y) ? p.y : 570};
    for (const key of ['z', 'scale', 'rotation']) if (Number.isFinite(p[key])) clean[key] = p[key];
    if (HEX6.test(String(p.color ?? ''))) clean.color = String(p.color).toLowerCase();
    if (typeof p.label === 'string' && p.label.length <= 100) clean.label = p.label;
    if (p.kind === 'vector') {
      const art = safeVectorArt(p.art);
      if (!art) continue;
      clean.art = art;
    }
    props.push(clean);
  }
  const scene = {id: validId(s.id, 120) ? s.id : slug(s.id ?? name, 60), name, location, lighting, placements: [], props};
  let backdrop = safeVectorArt(s.backdrop);
  if (!backdrop && context.backdrop !== false) {
    backdrop = createBackdrop({
      description, location, lighting,
      era: s.era ?? context.era ?? '', palette: s.palette ?? context.palette ?? null,
      seed: `${context.seed ?? ''}|${scene.id}`
    });
  }
  if (backdrop) scene.backdrop = backdrop;
  const stage = normalizeStage({version: 1, actors: [], scenes: [scene]});
  return stage.scenes[0];
}

function makeCharacterData(raw) {
  const c = record(raw) ? raw : {};
  const name = clip(c.name ?? c.title ?? 'Character', 48) || 'Character';
  const id = validId(c.actorId ?? c.id, 127) ? (c.actorId ?? c.id) : slug(c.actorId ?? c.id ?? name, 48);
  const actor = {id, name, rig: null};
  if (c.rig && typeof c.rig === 'object') {
    try { actor.rig = normalizeRig(c.rig); } catch { actor.rig = null; }
  }
  if (c.role) actor.role = clip(c.role, 100);
  const stage = normalizeStage({version: 1, actors: [actor], scenes: [{id: 'sample', name: 'Sample', location: 'studio', placements: [], props: []}]});
  return stage.actors[0];
}

function makeMotionData(raw, {strict = false} = {}) {
  const m = record(raw) ? raw : {};
  const reserved = ['auto', 'idle', 'speaking', 'typing', 'walk', 'wave', 'apose'];
  const wanted = m.id ?? m.clipId;
  const candidate = {
    id: validId(wanted, 120) && !reserved.includes(wanted) ? wanted : 'conv-gesture',
    name: clip(m.name ?? 'Conversational gesture', 80) || 'Gesture',
    duration: Number.isFinite(m.duration) ? Math.min(30, Math.max(0.2, m.duration)) : 1.2,
    loop: m.loop === true,
    keys: m.keys === undefined ? [{at: 0, ease: 'smooth', head_angle: 0}, {at: 0.5, ease: 'smooth', head_angle: 8}, {at: 1, ease: 'smooth', head_angle: 0}] : m.keys
  };
  try { return normalizeMotion(candidate); } catch (error) {
    if (strict) throw error;
    return normalizeMotion({id: 'conv-nod', name: 'Nod', duration: 1.2, loop: false, keys: [{at: 0}, {at: 0.5, head_angle: 8}, {at: 1}]});
  }
}

function makeFallbackItem(need, {project, reason, kind, type}) {
  const spec = record(need?.spec) ? need.spec : {};
  const description = clip(need?.description ?? need?.name ?? '', 1000);
  const name = clip(spec.name ?? need?.name ?? titleFromText(description, type === 'prop' ? 'Original prop' : titleFromText(description, 'Resource')), 120) || 'Inline resource';
  let data, itemType = type;
  if (type === 'prop') data = makePropData(spec, description);
  else if (type === 'scene') data = makeSceneData({...spec, name: spec.name ?? need?.name}, {description, seed: project?.id ?? '', era: project?.creative?.visual?.era, palette: project?.creative?.visual?.palette, lighting: need?.lighting});
  else if (type === 'character') data = makeCharacterData({...spec, name: spec.name ?? need?.name, description});
  else if (type === 'motion') data = makeMotionData(spec);
  else if (type === 'camera') {
    data = {};
    if (['auto', 'wide', 'left', 'right'].includes(spec.shot)) data.shot = spec.shot; else data.shot = 'auto';
    data.zoom = Number.isFinite(spec.zoom) && spec.zoom >= 0.5 && spec.zoom <= 5 ? spec.zoom : 1;
    data.focus = Array.isArray(spec.focus) ? spec.focus.filter(x => validId(x)).slice(0, 32) : [];
  } else if (type === 'graphics') {
    const title = clip(spec.title ?? spec.name ?? need?.name ?? titleFromText(description, 'Original Graphic'), 48) || 'Graphic';
    let cues;
    try { cues = normalizeCues(Array.isArray(spec.cues) && spec.cues.length ? spec.cues : [{type: 'lower-third', start: 0, duration: 3, title, detail: 'Original graphic'}]); } catch { cues = undefined; }
    if (!cues) cues = normalizeCues([{type: 'lower-third', start: 0, duration: 3, title: 'Graphic', detail: 'Original graphic'}]);
    data = {cues: Array.isArray(cues) ? cues : []};
  } else data = {};
  const digest = sha256Hex(JSON.stringify([project?.id ?? '', kind, need?.sceneId ?? '', description, spec])).slice(0, 10);
  return {
    id: `inline-${itemType}-${digest}`.slice(0, 120),
    version: '1.0.0',
    type: itemType,
    name,
    description: clip(description || name, 500),
    tags: ['conversational-director', 'inline-fallback', ...(type === 'prop' && data.kind === 'vector' ? ['vector'] : []), itemType],
    data,
    dependencies: [],
    provenance: {source: 'Studio original', generator: 'conv-resources-inline', reason: clip(reason, 240), ...(project?.id ? {projectId: String(project.id)} : {})},
    license: {name: 'Studio original', origin: 'Conversational Director', terms: 'Original procedural artwork'},
    status: 'fallback'
  };
}

// ---------------------------------------------------------------------------
// Forge driving
// ---------------------------------------------------------------------------
async function driveForge(forge, initial, {scopes, actor, autoRun, approveReview}) {
  let res = initial;
  const steps = [];
  const submitInfo = {created: initial?.created === true, duplicate: initial?.duplicate === true, initialStatus: initial?.request?.status};
  let request = res?.request;
  if (!request?.id || typeof forge.run !== 'function' || typeof forge.approve !== 'function') {
    return {res, steps, error: 'Asset Forge did not return a request'};
  }
  let status = request.status;
  if (status === 'open' || status === 'generating') {
    if (!autoRun) return {res, steps, queued: true};
    res = forge.run(request.id, {scopes, actor});
    steps.push('run');
    request = res?.request;
    status = request?.status;
  }
  if (status === 'review') {
    if (!approveReview) return {res, steps, awaitingReview: true};
    res = forge.approve(request.id, {scopes, actor});
    steps.push('approve');
    request = res?.request;
    status = request?.status;
  }
  return {res, steps, submitInfo};
}

async function verifyPublishedPin(library, pin) {
  if (typeof library !== 'function') return {ok: true, item: null};
  if (!pin?.id || !pin?.version) return {ok: false, reason: 'Forge returned no resource pin'};
  try {
    const page = library(new URLSearchParams({status: 'all', id: pin.id, version: pin.version, limit: 5}));
    const found = (page?.items ?? []).find(it => it.id === pin.id && it.version === pin.version);
    if (!found) return {ok: false, reason: `published pin ${pin.id}@${pin.version} is missing from the library`};
    if (found.status !== 'published') return {ok: false, reason: `${pin.id}@${pin.version} is ${found.status}, not published`};
    return {ok: true, item: found};
  } catch (error) {
    return {ok: false, reason: `could not verify ${pin.id}@${pin.version}: ${clip(error?.message ?? error, 160)}`};
  }
}

/**
 * Resolve creative resource needs for a production run.
 *
 * @param {object} args
 * @param {object} [args.project] project state (id, creative.visual)
 * @param {Array<{kind:string,description?:string,sceneId?:string,spec?:object,idempotencyKey?:string,name?:string,tags?:string[]}>} args.needs
 * @param {Function} [args.library] creative library function from createLibrary()
 * @param {object} [args.forge] forge instance from createForge()
 * @param {object} [args.assets] asset service (optional, for character rig hints)
 * @param {object} [args.env] options/env: {actor, scopes, autoRun, autoPublish, reviewPolicy, approveReview}
 */
export async function resolveResources({project = null, needs = [], library = null, forge = null, assets = null, env = {}} = {}) {
  const list = Array.isArray(needs) ? needs : [];
  const projectId = project?.id ?? 'project';
  const visual = record(project?.creative?.visual) ? project.creative.visual : (record(project?.visual) ? project.visual : {});
  const actor = clip(envValue(env, 'actor', 'CONV_RESOURCE_ACTOR') ?? 'conversational-director', 64) || 'conversational-director';
  const envScopes = envValue(env, 'scopes', 'CONV_RESOURCE_SCOPES');
  const scopes = Array.isArray(envScopes) ? envScopes : (typeof envScopes === 'string' ? envScopes.split(',').map(s => s.trim()).filter(Boolean) : ['edit']);
  const autoRun = flag(envValue(env, 'autoRun', 'CONV_RESOURCE_AUTORUN'), true);
  const reviewPolicyRaw = String(envValue(env, 'reviewPolicy', 'CONV_RESOURCE_REVIEW_POLICY') ?? '').trim().toLowerCase();
  const reviewPolicy = reviewPolicyRaw === 'review' ? 'review' : (flag(envValue(env, 'autoPublish', 'CONV_RESOURCE_AUTOPUBLISH'), true) ? 'autoPublish' : 'review');
  const approveReview = flag(envValue(env, 'approveReview', 'CONV_RESOURCE_APPROVE_REVIEW'), reviewPolicy === 'autoPublish');

  const out = {items: [], applied: [], appliedByScene: {}, created: 0, reused: 0, failed: 0, warnings: [], queries: [], forgeRequests: [], review: 0};
  const hasLibrary = typeof library === 'function';
  const hasForge = Boolean(forge) && (typeof forge === 'object' || typeof forge === 'function') && typeof forge.submit === 'function' && typeof forge.run === 'function' && typeof forge.approve === 'function';
  if (!hasLibrary) out.warnings.push('Creative library is not available; skipping published reuse search and pin verification.');
  if (!hasForge) out.warnings.push('Asset Forge is not available; using deterministic inline artwork for resource needs.');

  let catalog = null;
  const ensureCatalog = async () => {
    if (catalog !== null) return catalog;
    try {
      if (assets && typeof assets.catalogWithAvailability === 'function') catalog = await assets.catalogWithAvailability();
      else if (assets && typeof assets.loadCatalog === 'function') catalog = await assets.loadCatalog();
      else catalog = {characters: [], clothing: [], accessories: []};
    } catch { catalog = {characters: [], clothing: [], accessories: []}; }
    return catalog;
  };

  const pushApplied = (entry, sceneId) => {
    const applied = {sceneId: sceneId ?? null, needIndex: entry.needIndex, kind: entry.kind, type: entry.type, id: entry.id, version: entry.version, pin: entry.pin, item: entry.item, data: entry.data, source: entry.source, status: entry.status, fallback: entry.fallback === true};
    out.applied.push(applied);
    const key = sceneId ?? 'global';
    (out.appliedByScene[key] ??= []).push(applied);
  };
  const warn = message => { if (!out.warnings.includes(message)) out.warnings.push(message); };

  for (let index = 0; index < list.length; index++) {
    const need = record(list[index]) ? list[index] : {};
    const kind = String(need.kind ?? '').toLowerCase();
    const type = KIND_TO_TYPE[kind] ?? null;
    const sceneId = need.sceneId ?? null;
    const label = clip(need.description ?? need.name ?? kind, 120);
    const base = {needIndex: index, kind, type, sceneId, description: label};
    if (!type) {
      out.failed++;
      out.items.push({...base, status: 'failed', source: 'none', applied: false, item: null, data: null, pin: null, fallback: false, warning: `Unsupported resource kind "${kind}".`});
      warn(`Unsupported resource kind "${kind}" for "${label}"; skipped.`);
      continue;
    }
    const rawSpec = record(need.spec) ? need.spec : {};
    const spec = forgeSpecForNeed(type, need, kind);
    const tokens = needScoringTokens(need, spec ?? rawSpec);

    // 0) AssetRizz-first: human pins, then suitable AssetRizz artwork.
    if ((assets || need.humanSelection || need.pinned) && (need.humanSelection || need.pinned || kind === 'prop' || kind === 'scene' || kind === 'vector')) {
      try {
        const { resolveRuntime } = await import('../lib/assetrizz/runtime.mjs');
        const locationQuery = kind === 'scene'
          ? [need.spec?.location, need.location, need.setting, need.description, project?.brief?.raw].filter(Boolean).join(' ')
          : [need.spec?.label, need.spec?.kind, need.label, need.description].filter(Boolean).join(' ');
        const resolved = await resolveRuntime({
          query: locationQuery || label,
          humanSelection: need.humanSelection || need.pinned,
          category: kind === 'scene' ? 'backgrounds' : undefined,
          categories: kind === 'prop' ? ['props', 'furniture'] : undefined,
          excludeCategories: kind === 'scene' ? undefined : ['backgrounds'],
          subcategory: kind === 'scene' ? 'scene' : undefined,
          role: kind === 'scene' ? 'background' : kind,
        }, { allowRemote: true });
        if (resolved.ok && (resolved.source === 'human_pinned' || resolved.source === 'assetrizz')) {
          const entry = {
            ...base,
            status: 'reused',
            source: resolved.source,
            item: resolved.resource,
            data: resolved.resource,
            id: resolved.resource?.slug || resolved.resource?.id,
            version: resolved.provenance?.version || null,
            pin: null,
            applied: true,
            reused: true,
            created: false,
            fallback: false,
            matchedBy: 'assetrizz-director',
            provenance: resolved.provenance,
            fallbackReason: resolved.fallbackReason || null,
          };
          out.items.push(entry); out.reused++; pushApplied(entry, sceneId);
          continue;
        }
        if (resolved.reason && resolved.reason !== 'no_semantic_match') {
          warn(`AssetRizz ${resolved.reason} for "${label}"; continuing through library and Forge.`);
        }
      } catch (error) {
        warn(`AssetRizz lookup failed for "${label}": ${String(error.message || error).slice(0, 160)}`);
      }
    }

    // 1) Published library reuse
    const candidates = hasLibrary ? searchPublished({library, type, tokens, needIndex: index, sceneId, kind, queries: out.queries, warnings: out.warnings}) : [];
    let reusedItem = null;
    if (candidates.length) {
      let best = -1;
      for (const item of candidates) {
        const score = scoreLibraryCandidate(item, need, spec ?? rawSpec, tokens, kind);
        if (score > best) { best = score; reusedItem = item; }
      }
      if (best < 0) reusedItem = null;
    }
    if (reusedItem) {
      const pin = {id: reusedItem.id, version: reusedItem.version};
      const entry = {...base, status: 'reused', source: 'library', item: reusedItem, data: reusedItem.data ?? null, id: pin.id, version: pin.version, pin, applied: true, reused: true, created: false, fallback: false, matchedBy: 'library-search'};
      out.items.push(entry); out.reused++; pushApplied(entry, sceneId);
      continue;
    }

    // 2) Asset Forge (submit -> run -> approve/reuse), with verification
    let entry = null;
    let fallbackReason = '';
    if (hasForge && spec === null) fallbackReason = `spec exceeds the Asset Forge ${MAX_SPEC_BYTES}-byte limit`;
    else if (hasForge && !scopes.includes('edit')) fallbackReason = 'resource scopes lack "edit" permission for Asset Forge';
    else if (hasForge) {
      const description = clip(need.description ?? need.name ?? spec.name ?? spec.preset ?? spec.kind ?? titleFromText(descriptionOfSpec(spec), 'Resource'), 4000) || 'Resource';
      const idempotencyKey = forgeIdempotencyKey({projectId, sceneId, need, kind, index});
      const input = {type, description, spec, reviewPolicy, idempotencyKey, priority: typeof need.priority === 'string' || typeof need.priority === 'number' ? need.priority : 'normal'};
      try {
        const initial = forge.submit(input, {scopes, actor, autoRun});
        const driven = await driveForge(forge, initial, {scopes, actor, autoRun, approveReview});
        const res = driven.res ?? initial;
        const request = res.request ?? {};
        const requestId = request.id ?? initial.request?.id;
        out.forgeRequests.push({needIndex: index, sceneId, kind, type, idempotencyKey, requestId, policy: request.reviewPolicy ?? reviewPolicy, steps: driven.steps, status: request.status});
        if (driven.queued) {
          const pin = request.candidate ?? null;
          const warning = `Asset Forge request ${requestId} for "${label}" was submitted but not run (autoRun disabled).`;
          entry = {...base, status: 'queued', source: 'forge', item: res.item ?? null, data: res.item?.data ?? null, id: pin?.id ?? null, version: pin?.version ?? null, pin, applied: false, reused: false, created: false, fallback: false, idempotencyKey, requestId, warning};
          warn(warning);
        } else if (driven.awaitingReview) {
          const pin = request.candidate ?? null;
          const warning = `Asset Forge request ${requestId} for "${label}" is awaiting review; approve it in the library to publish.`;
          entry = {...base, status: 'review', source: 'forge', item: res.item ?? null, data: res.item?.data ?? null, id: pin?.id ?? null, version: pin?.version ?? null, pin, applied: false, reused: false, created: initial.created === true, fallback: false, idempotencyKey, requestId, warning};
          out.created += initial.created === true ? 1 : 0;
          out.review++;
          warn(warning);
        } else if (request.status === 'fulfilled') {
          const pin = res.resource ?? request.resource ?? request.candidate ?? null;
          const wasReused = Boolean(res.reused || request.resolution === 'reused' || (initial.created === false && initial.duplicate === true && initial.request?.status === 'fulfilled'));
          const check = await verifyPublishedPin(library, pin);
          if (!check.ok) {
            fallbackReason = check.reason;
          } else {
            const item = check.item ?? res.item ?? null;
            const warning = wasReused ? null : undefined;
            entry = {...base, status: wasReused ? 'reused' : 'created', source: 'forge', item, data: item?.data ?? null, id: pin.id, version: pin.version, pin, applied: item?.status === 'published' || !hasLibrary, reused: wasReused, created: !wasReused, fallback: false, idempotencyKey, requestId, matchedBy: wasReused ? (request.evidence?.reuse?.matchedBy ?? 'forge-reuse') : undefined, warning};
            if (warning) entry.warning = warning;
          }
        } else {
          const diag = Array.isArray(request.diagnostics) && request.diagnostics.length ? request.diagnostics[request.diagnostics.length - 1].message : '';
          fallbackReason = `Asset Forge request ${requestId ?? ''} ended as ${request.status ?? 'unknown'}${request.lastError ? `: ${request.lastError}` : (diag ? `: ${diag}` : '')}`;
        }
      } catch (error) {
        fallbackReason = `Asset Forge request failed: ${clip(error?.message ?? error, 240)}`;
      }
    } else if (!hasForge) {
      fallbackReason = 'Asset Forge is not available';
    }

    if (entry) {
      out.items.push(entry);
      if (entry.status === 'created') { out.created++; pushApplied(entry, sceneId); }
      else if (entry.status === 'reused') { out.reused++; pushApplied(entry, sceneId); }
      continue;
    }

    // 3) Deterministic inline fallback so production can continue.
    const reason = fallbackReason || 'resource could not be resolved through the library or Asset Forge';
    let item;
    try {
      item = makeFallbackItem(need, {project, reason, kind, type});
    } catch (error) {
      out.failed++;
      const warning = `Inline fallback failed for "${label}": ${clip(error?.message ?? error, 200)}`;
      out.items.push({...base, status: 'failed', source: 'inline', item: null, data: null, id: null, version: null, pin: null, applied: false, fallback: false, warning});
      warn(warning);
      continue;
    }
    const warning = `Used inline procedural ${type} for "${label}": ${reason}.`;
    const fallbackEntry = {...base, status: 'fallback', source: 'inline', item, data: item.data, id: item.id, version: item.version, pin: {id: item.id, version: item.version}, applied: true, reused: false, created: false, fallback: true, warning, reason};
    out.items.push(fallbackEntry);
    out.failed++;
    warn(warning);
    pushApplied(fallbackEntry, sceneId);
  }
  return out;
}

function descriptionOfSpec(spec) {
  if (!record(spec)) return '';
  return [spec.name, spec.label, spec.preset, spec.kind, spec.location, ...(Array.isArray(spec.tags) ? spec.tags : [])].filter(Boolean).join(' ');
}

// ---------------------------------------------------------------------------
// saveReusable: save a character / scene / asset to the creative library
// ---------------------------------------------------------------------------
function normalizeAssetData(type, rawData, fallbackId) {
  const data = record(rawData) ? rawData : {};
  if (type === 'prop') {
    const clean = {
      id: validId(data.id, 120) ? data.id : 'prop-1',
      kind: propKinds.includes(data.kind) ? data.kind : 'sign',
      x: Number.isFinite(data.x) ? data.x : 640,
      y: Number.isFinite(data.y) ? data.y : 570
    };
    for (const key of ['z', 'scale', 'rotation', 'start', 'end']) if (Number.isFinite(data[key])) clean[key] = data[key];
    if (HEX6.test(String(data.color ?? ''))) clean.color = String(data.color).toLowerCase();
    if (typeof data.label === 'string' && data.label.length <= 100) clean.label = data.label;
    if (data.kind === 'vector') clean.art = safeVectorArt(data.art);
    return normalizeStage({version: 1, actors: [], scenes: [{id: 'sample', name: 'Sample', location: 'studio', placements: [], props: [clean]}]}).scenes[0].props[0];
  }
  if (type === 'scene') return makeSceneData(data, {backdrop: false});
  if (type === 'character') return makeCharacterData(data);
  if (type === 'motion') return makeMotionData({...data, id: data.id ?? data.clipId ?? fallbackId}, {strict: true});
  if (type === 'graphics') {
    const cues = normalizeCues(Array.isArray(data.cues) ? data.cues : []);
    if (cues === undefined) throw Object.assign(new Error('Graphics data requires cues'), {status: 400});
    return {cues};
  }
  if (type === 'camera') {
    const out = {};
    for (const key of ['shot', 'zoom', 'focus']) if (data[key] !== undefined) out[key] = data[key];
    return out;
  }
  if (type === 'other') throw Object.assign(new Error('Asset type "other" is not supported by saveReusable'), {status: 400});
  throw Object.assign(new Error(`Unsupported asset type "${type}"`), {status: 400});
}

function buildReusableItem({kind, character, scene, asset, project, version}) {
  const projectId = project?.id ? String(project.id) : undefined;
  if (kind === 'character') {
    if (!record(character)) throw Object.assign(new Error('saveReusable requires a character object'), {status: 400});
    return characterLibraryItem(character, {projectId, version});
  }
  if (kind === 'scene') {
    if (!record(scene)) throw Object.assign(new Error('saveReusable requires a scene object'), {status: 400});
    const sceneData = makeSceneData(scene, {backdrop: true, seed: projectId ?? '', era: scene.era, palette: scene.palette});
    const rawId = scene.id ?? scene.name ?? scene.title ?? 'scene';
    const id = validId(scene.libraryId, 127) ? scene.libraryId : `conv-scene-${slug(rawId, 48)}`;
    const name = clip(scene.name ?? scene.title ?? 'Scene', 100) || 'Scene';
    return {
      id, version: version ?? '1.0.0', type: 'scene', name,
      description: clip(scene.description ?? scene.title ?? `Reusable ${sceneData.location} scene (${sceneData.lighting})`, 500),
      tags: uniq(['conversational-director', 'scene', sceneData.location, sceneData.lighting].map(t => words(t).replace(/\s+/g, '-')).filter(Boolean)),
      data: sceneData, dependencies: [],
      provenance: {source: 'Studio original', generator: 'conversational-director', ...(projectId ? {projectId} : {})},
      license: {name: 'Studio original', origin: 'Conversational Director', terms: 'Reuse inside this Studio'}
    };
  }
  if (kind === 'asset') {
    if (!record(asset)) throw Object.assign(new Error('saveReusable requires an asset object'), {status: 400});
    let type = String(asset.type ?? '').toLowerCase();
    if (!type) {
      const k = String(asset.kind ?? '').toLowerCase();
      type = k === 'vector' ? 'prop' : k;
    }
    if (!LIBRARY_TYPES.includes(type) || type === 'episode') throw Object.assign(new Error(`Unsupported asset type "${asset.type ?? asset.kind ?? ''}"`), {status: 400});
    if (type === 'character') return buildReusableItem({kind: 'character', character: {...(asset.data ?? {}), name: asset.name ?? asset.data?.name, description: asset.description}, project, version});
    if (type === 'scene') return buildReusableItem({kind: 'scene', scene: {...(asset.data ?? {}), name: asset.name ?? asset.data?.name}, project, version});
    const data = normalizeAssetData(type, asset.data, asset.id);
    const rawId = asset.id ?? asset.name ?? asset.data?.id ?? type;
    const id = validId(asset.id, 127) ? asset.id : `conv-${type}-${slug(rawId, 48)}`;
    const name = clip(asset.name ?? asset.data?.name ?? asset.data?.label ?? asset.data?.id ?? `${type} asset`, 160) || `${type} asset`;
    return {
      id, version: version ?? '1.0.0', type, name,
      description: clip(asset.description ?? `Reusable ${type} saved from a conversational production`, 500),
      tags: uniq(['conversational-director', type, ...(Array.isArray(asset.tags) ? asset.tags : [])].map(t => words(t).replace(/\s+/g, '-')).filter(t => t && t.length <= 48)).slice(0, 20),
      data, dependencies: [], provenance: {source: 'Studio original', generator: 'conversational-director', ...(projectId ? {projectId} : {})},
      license: {name: 'Studio original', origin: 'Conversational Director', terms: 'Reuse inside this Studio'}
    };
  }
  throw Object.assign(new Error(`Unknown kind "${kind}" (expected character, scene or asset)`), {status: 400});
}

function bumpVersion(version, rows) {
  const parse = v => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v ?? '')); return m ? m.slice(1).map(Number) : [1, 0, 0]; };
  const [maj, min, basePatch] = parse(version);
  let patch = basePatch;
  for (const row of rows) { const [rM, rN, rP] = parse(row.version); if (rM === maj && rN === min) patch = Math.max(patch, rP + 1); }
  return `${maj}.${min}.${patch}`;
}

/**
 * Save a reusable character, scene or asset into the creative library.
 * Uses the library `import` action (preview first, then commit). Published
 * items are immutable; re-saving changed content bumps the patch version.
 *
 * @returns {Promise<{ok:boolean, saved:boolean, status?:string, reused?:boolean, item?:object, pin?:{id:string,version:string}, revision?:number, error?:string, code?:number, warnings?:string[]}>}
 */
export async function saveReusable({kind, character, scene, asset, library, scopes = ['edit'], project = null, publish = true, version} = {}) {
  const warnings = [];
  if (typeof library !== 'function') return {ok: false, saved: false, error: 'Creative library is not available', warnings: ['Creative library is not available; nothing was saved.']};
  const useScopes = Array.isArray(scopes) ? scopes : [];
  if (!useScopes.includes('edit')) return {ok: false, saved: false, error: 'Requires edit permission', code: 403, warnings: ['Saving to the library requires the "edit" scope.']};
  let baseItem;
  try {
    baseItem = buildReusableItem({kind, character, scene, asset, project, version});
  } catch (error) {
    return {ok: false, saved: false, error: clip(error?.message ?? error, 300), code: Number.isInteger(error?.status) ? error.status : 400, warnings};
  }
  const desiredStatus = publish === false ? 'draft' : 'published';
  const hash = contentHash(baseItem.type, baseItem.data);
  const read = params => library(new URLSearchParams(params));
  const revisionNow = () => read({status: 'all', limit: 1}).revision;
  const rowsFor = id => (read({status: 'all', id, limit: 100}).items ?? []).filter(r => r.id === id);
  const findRow = (candidateId, candidateVersion) => (read({status: 'all', id: candidateId, version: candidateVersion, limit: 5}).items ?? []).find(r => r.id === candidateId && r.version === candidateVersion) ?? null;

  try {
    let id = baseItem.id;
    let rows = rowsFor(id);
    // An id may be taken by a different type in the library; keep families clean.
    if (rows.length && rows.some(r => r.type !== baseItem.type)) {
      id = `${baseItem.id}-${baseItem.type}`;
      rows = rowsFor(id);
    }
    const same = rows.find(r => r.hash === hash);
    if (same) {
      if (same.status === 'published' || !publish) {
        return {ok: true, saved: true, status: same.status === 'published' ? 'published' : same.status, reused: true, item: same, pin: {id: same.id, version: same.version}, revision: revisionNow(), warnings};
      }
      if (same.status === 'draft' || same.status === 'review') {
        // Publish the existing draft instead of importing a duplicate.
        const previewRev = revisionNow();
        library(new URLSearchParams('status=all'), {revision: previewRev, action: 'publish', id: same.id, version: same.version, preview: true}, useScopes);
        const commitRev = revisionNow();
        const result = library(new URLSearchParams('status=all'), {revision: commitRev, action: 'publish', id: same.id, version: same.version}, useScopes);
        const row = findRow(same.id, same.version) ?? {...same, status: 'published'};
        return {ok: true, saved: true, status: 'published', reused: false, publishedFrom: same.status, item: row, pin: {id: row.id, version: row.version}, revision: result?.revision ?? commitRev + 1, warnings};
      }
      // Deprecated immutable publication: fall through and create a new version.
    }
    let attempt = 0, lastError = null;
    let candidateVersion = bumpVersion(baseItem.version, rows);
    for (attempt = 0; attempt < 4; attempt++) {
      const candidate = {...baseItem, id, version: candidateVersion, status: desiredStatus};
      try {
        // Preview validates the normalized shape and rolls back.
        const previewRev = revisionNow();
        library(new URLSearchParams('status=all'), {revision: previewRev, action: 'import', items: [candidate], preview: true}, useScopes);
        const commitRev = revisionNow();
        const result = library(new URLSearchParams('status=all'), {revision: commitRev, action: 'import', items: [candidate]}, useScopes);
        const row = findRow(candidate.id, candidate.version);
        if (!row) throw Object.assign(new Error('Saved item could not be read back from the library'), {status: 500});
        return {ok: true, saved: true, status: row.status, reused: false, item: row, pin: {id: row.id, version: row.version}, revision: result?.revision ?? commitRev + 1, warnings};
      } catch (error) {
        lastError = error;
        const status = Number(error?.status);
        if (status === 409 && attempt < 3) {
          rows = rowsFor(id);
          candidateVersion = bumpVersion(baseItem.version, rows);
          continue;
        }
        throw error;
      }
    }
    throw lastError ?? new Error('Could not save item');
  } catch (error) {
    return {ok: false, saved: false, error: clip(error?.message ?? error, 300), code: Number.isInteger(error?.status) ? error.status : 400, warnings};
  }
}
