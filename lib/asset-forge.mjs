// Declarative, deterministic asset generation for the creative library.
// No eval, no dynamic imports, no network, no generated code: every spec is
// checked against closed per-type schemas and built through the studio's own
// validators (normalizeMotion/normalizeRig/normalizeStage/normalizeCues).
import {createHash} from 'node:crypto';
import {
  normalizeMotion, normalizeRig, generateMotion, assetId, stockClips, gestures
} from './motions.mjs';
import {normalizeCues, cueTypes, cueMetrics} from './graphics.mjs';
import {normalizeStage} from './stage.mjs';
import {locations, propKinds} from '../public/core/scenery.mjs';
import {starterItems} from './starter.mjs';
import {
  normalizeVectorArt, importSvgToVectorArt, repairVectorArt, inspectVectorArt
} from './vector-art.mjs';
import {
  VECTOR_PROP_RECIPES, NARRATIVE_PROP_RECIPES, vectorPropPresetNames, findVectorPropRecipe,
  SCENE_BACKDROP_RECIPES, sceneBackdropPresetNames, findSceneBackdropRecipe,
  resolveRecipeParams, buildRecipeArt
} from './vector-recipes.mjs';

export const FORGE_VERSION = '1.1.0';
export const FORGE_TYPES = Object.freeze(['prop', 'motion', 'camera', 'scene', 'character', 'graphics']);
export const MAX_SPEC_BYTES = 6144;
export const FORGE_LICENSE = Object.freeze({
  name: 'MIT',
  origin: 'Studio original',
  terms: 'MIT-compatible'
});

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const RESERVED_MOTION_IDS = new Set(stockClips);

function fail(message, status = 400) {
  throw Object.assign(new Error(`Forge: ${message}`), {status});
}
function messageOf(error) {
  return error && typeof error.message === 'string' ? error.message : String(error);
}
function record(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function assertJson(value, depth = 0) {
  if (depth > 20) fail('Spec nesting too deep');
  if (value === null || typeof value === 'boolean') return;
  if (typeof value === 'string') {
    if (value.length > 4000) fail('Spec text is too long');
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) fail('Spec text contains control characters');
    return;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) fail('Spec numbers must be finite');
    return;
  }
  if (Array.isArray(value)) {
    if (value.length > 128) fail('Spec array is too long');
    for (const entry of value) assertJson(entry, depth + 1);
    return;
  }
  if (record(value)) {
    const keys = Object.keys(value);
    if (keys.length > 64) fail('Spec object has too many fields');
    for (const key of keys) {
      if (UNSAFE_KEYS.has(key) || key.length > 48 || !/^[A-Za-z_][\w.:-]*$/.test(key)) {
        fail(`Unsafe or invalid spec field ${JSON.stringify(key)}`);
      }
      assertJson(value[key], depth + 1);
    }
    return;
  }
  fail('Spec must contain only JSON values');
}
function assertKeys(value, allowed, label) {
  if (!record(value)) fail(`${label} must be an object`);
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) fail(`Unexpected ${label} field "${key}"`);
  }
}
function text(value, label, {max = 120, min = 1} = {}) {
  if (typeof value !== 'string') fail(`${label} must be text`);
  if (/[\u0000-\u001f\u007f]/.test(value)) fail(`${label} contains control characters`);
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) fail(`${label} must be ${min}–${max} characters`);
  return trimmed;
}
function bool(value, label) {
  if (typeof value !== 'boolean') fail(`${label} must be true or false`);
  return value;
}
function num(value, label, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${label} must be ${min}–${max}`);
  }
  return value;
}
function hexColor(value, label = 'color') {
  if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) fail(`${label} must be #rrggbb`);
  return value.toLowerCase();
}
function identifier(value, label, max = 128) {
  if (typeof value !== 'string' || value.length > max || !/^[\w-][\w.-]*$/.test(value) ||
      value.includes('..') || UNSAFE_KEYS.has(value)) {
    fail(`Invalid ${label}`);
  }
  return value;
}
function tagList(value, label = 'tags') {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 12) fail(`${label} must contain up to 12 tags`);
  const tags = [];
  for (const raw of value) {
    if (typeof raw !== 'string') fail(`${label} entries must be text`);
    const tag = raw.trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z0-9][a-z0-9_.:-]{0,31}$/.test(tag)) fail(`Invalid tag ${JSON.stringify(raw)}`);
    if (!tags.includes(tag)) tags.push(tag);
  }
  return tags;
}
function reuseFlag(value) {
  return value === undefined ? true : bool(value, 'reuse');
}
function truncate(value, max) {
  return value.length > max ? value.slice(0, max).trimEnd() : value;
}
function titleCase(value) {
  return String(value).replace(/[-_]+/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase());
}
function slugify(value, max = 40) {
  const slug = String(value).normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (slug || 'character').slice(0, max).replace(/-+$/g, '') || 'character';
}
function foldBrief(brief) {
  return String(brief ?? '').normalize('NFKC').toLowerCase();
}
function earliest(textValue, entries) {
  let best;
  for (const [name, pattern] of entries) {
    const match = pattern.exec(textValue);
    if (match && (!best || match.index < best.index)) best = {name, index: match.index};
  }
  return best?.name;
}

export function canonicalJson(value) {
  if (Array.isArray(value)) return value.map(canonicalJson);
  if (record(value)) {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalJson(value[key])]));
  }
  return value;
}
export function sha256Hex(textValue) {
  return createHash('sha256').update(String(textValue)).digest('hex');
}
function stableStringify(value) {
  return JSON.stringify(canonicalJson(value));
}

// ---------------------------------------------------------------------------
// Curated presets. Starter-backed presets copy the published starter payloads,
// so an unmodified preset request resolves to an identical content hash and the
// forge links the existing publication instead of generating a duplicate.
// ---------------------------------------------------------------------------
function starterItem(id) {
  const item = starterItems.find(entry => entry.id === id);
  if (!item) throw new Error(`Starter item ${id} is missing`);
  return item;
}
function starterProp(starterId, tags, aliases = []) {
  const item = starterItem(starterId);
  const data = item.data;
  return {
    kind: data.kind, propId: data.id, name: item.name, color: data.color,
    label: data.label ?? '', scale: data.scale, position: [data.x, data.y, data.z], tags, aliases
  };
}
const PROP_PRESETS = {
  fridge: starterProp('fridge', ['kitchen', 'appliance'], ['refrigerator']),
  'milk-carton': starterProp('milk-carton', ['kitchen', 'food'], ['carton']),
  cup: starterProp('house-cup', ['cafe', 'carry'], ['coffee-cup']),
  cake: starterProp('wedding-cake', ['banquet', 'wedding', 'celebration'], ['wedding-cake']),
  dishwasher: starterProp('dishwasher', ['kitchen', 'appliance', 'dishpit']),
  tray: starterProp('serving-tray', ['banquet', 'serving']),
  bouquet: starterProp('flower-bouquet', ['banquet', 'flowers', 'decor'], ['flowers']),
  balloons: starterProp('balloon-bundle', ['party', 'celebration'], ['balloon-bundle']),
  podium: starterProp('podium', ['speech', 'press', 'conference', 'studio']),
  clipboard: starterProp('inspection-clipboard', ['office', 'inspection', 'checklist']),
  pot: starterProp('old-bessie', ['kitchen', 'soup', 'wedding']),
  ladle: starterProp('silver-ladle', ['kitchen', 'serving']),
  bowl: starterProp('serving-bowl', ['kitchen', 'serving']),
  phone: starterProp('desk-phone', ['office', 'newsroom'])
};
const KIND_PRESETS = {
  fridge: 'fridge', carton: 'milk-carton', cup: 'cup', cake: 'cake', dishwasher: 'dishwasher',
  tray: 'tray', bouquet: 'bouquet', balloons: 'balloons', podium: 'podium',
  clipboard: 'clipboard', pot: 'pot', ladle: 'ladle', bowl: 'bowl', phone: 'phone'
};
function vectorPropPreset(recipe) {
  return {
    kind: 'vector', propId: recipe.preset, name: recipe.title, color: recipe.colors[recipe.main],
    label: recipe.defaultLabel ?? '', scale: 1, position: [640, 570, 640], tags: [...recipe.tags],
    aliases: recipe.aliases, recipe
  };
}
const VECTOR_PROP_PRESETS = Object.fromEntries(Object.entries(VECTOR_PROP_RECIPES).map(([name, recipe]) => [name, vectorPropPreset(recipe)]));
const NARRATIVE_PROP_PRESETS = Object.fromEntries(Object.entries(NARRATIVE_PROP_RECIPES).map(([name, recipe]) => [name, vectorPropPreset(recipe)]));
const PROP_PRESET_TABLE = {...PROP_PRESETS, ...VECTOR_PROP_PRESETS, ...NARRATIVE_PROP_PRESETS};
const PROP_ALIASES = Object.fromEntries(Object.entries(PROP_PRESET_TABLE).flatMap(([name, preset]) =>
  preset.aliases.map(alias => [alias, name])));
const PROP_HINT_PATTERNS = [
  ['station-clock', /\b((railway|station|platform)\s+clock|clock showing|11:47)\b/],
  ['espresso-machine', /\b(espresso machine|coffee machine|coffee maker)\b/],
  ['detective-notebook', /\b(detective notebook|clue notebook|case notes)\b/],
  ['historical-map', /\b(historical map|town map|documentary map)\b/],
  ['pothole-sign', /\b(pothole sign|pothole marker|landmark pothole)\b/],
  ['spacecraft-console', /\b(spacecraft console|bridge console|ship console)\b/],
  ['spacecraft-viewport', /\b(spacecraft viewport|bridge viewport|view[- ]?port)\b/],
  ['orbital-planet', /\b(orbital planet|second earth|planet exterior)\b/],
  ['broken-dishwasher', /\b(broken|dead|out[- ]of[- ]order)\s+dish\s?washer\b/],
  ['debate-podium', /\b(debate podium|town[- ]hall podium|podium microphone)\b/],
  ['serving-plate', /\b(serving plate|dinner plate|dropped plate)\b/],
  ['dishpit', /\b(dish[ -]?pit( station)?|composite dish\s?pit|dish station)\b/],
  ['vector-dishwasher', /\b(commercial|hood[- ]type|industrial|restaurant|conveyor)\s+dish\s?washers?\b/],
  ['broken-fridge', /\b(broken|dented|out[- ]of[- ]order|dead)\s+(refrigerator|fridge)\b|\b(refrigerator|fridge)\s+(is\s+)?(broken|dead|out of order)\b/],
  ['wedding-cake', /\b(wedding|four[- ]tier|tiered)\s+cake\b/],
  ['office-chair', /\b((rolling|swivel|desk|task|office)\s+(office\s+)?chair|office\s+chair|rolling\s+chair)\b/],
  ['cash-register', /\b(cash register|antique till|vintage till|till)\b/],
  ['bank-sign', /\b(regional bank sign|bank sign|bank marquee|bank facade sign|bank building sign|bank signage)\b/],
  ['hands-plate', /\bhands?[- ](and[- ])?plate\b|\bhands?(\s+(holding|and|with|on))?\s+(a\s+)?(serving\s+)?(plate|platter)\b|\bserving hands\b/],
  ['fridge', /\b(fridge|refrigerator)\b/],
  ['milk-carton', /\b(milk[ -]?carton|carton)\b/],
  ['dishwasher', /\bdish\s?washer\b/],
  ['trophy', /\b(troph(?:y|ies)|awards?|(?:loving|championship|winner'?s)[ -]cups?)\b/],
  ['cup', /\b(cup|mug|coffee)\b/],
  ['cake', /\bcake\b/],
  ['tray', /\btray\b/],
  ['bouquet', /\b(bouquet|flowers?)\b/],
  ['balloons', /\bballoons?\b/],
  ['podium', /\b(podium|lectern)\b/],
  ['clipboard', /\bclipboard\b/],
  ['pot', /\b(stockpot|pot)\b/],
  ['ladle', /\bladle\b/],
  ['bowl', /\bbowl\b/],
  ['phone', /\bphone\b/]
];
const COLOR_WORDS = {
  red: '#d64545', blue: '#3672c9', green: '#3f9b62', gold: '#d4a63a', golden: '#d4a63a', brass: '#bf903f',
  purple: '#8b5bb1', orange: '#e97748', pink: '#e86a9a', yellow: '#f2c94c',
  white: '#f7f2e5', black: '#2b3138', teal: '#1f8a8a', brown: '#8b5a3c', silver: '#c9d4da'
};
const COLOR_NAMES = {'#ffca54': 'gold', '#d64545': 'red', '#3672c9': 'blue', '#3f9b62': 'green',
  '#d4a63a': 'gold', '#8b5bb1': 'purple', '#e97748': 'orange', '#e86a9a': 'pink',
  '#f2c94c': 'yellow', '#f7f2e5': 'white', '#2b3138': 'black', '#1f8a8a': 'teal',
  '#8b5a3c': 'brown', '#c9d4da': 'silver', '#bf903f': 'brass'};
function colorName(hex) {
  return COLOR_NAMES[hex] ?? hex;
}

function starterScene(starterId, tags) {
  const item = starterItem(starterId);
  const data = item.data;
  return {sceneId: data.id, name: item.name, location: data.location, lighting: data.lighting, tags};
}
const SCENE_PRESETS = {
  kitchen: starterScene('gilded-kitchen', ['kitchen', 'location', 'set', 'restaurant', 'day']),
  banquet: starterScene('gilded-banquet', ['banquet', 'location', 'set', 'wedding', 'reception', 'dusk']),
  classroom: starterScene('room-12', ['classroom', 'location', 'set', 'school', 'day']),
  library: starterScene('reading-room', ['library', 'location', 'set', 'reading', 'dusk']),
  studio: {sceneId: 'studio', name: 'Studio set', location: 'studio', lighting: 'day', tags: ['studio', 'location', 'set', 'day']},
  cafe: {sceneId: 'cafe', name: 'Cafe set', location: 'cafe', lighting: 'day', tags: ['cafe', 'location', 'set', 'day']},
  'snowy-street': {
    sceneId: 'snowy-street', name: 'Snowy Canadian street', location: 'street', lighting: 'day',
    backdropPreset: 'snowy-street', tags: ['street', 'location', 'set', 'winter', 'snow', 'canada', 'background', 'vector']
  }
};
const SCENE_ALIASES = {
  'banquet-hall': 'banquet', 'reading-room': 'library', 'school': 'classroom',
  'snowy-canadian-street': 'snowy-street', 'winter-street': 'snowy-street', 'snowy-street-background': 'snowy-street'
};
const SNOWY_STREET_HINT = /\b(snowy|snow[- ]covered|snow[- ]capped|winter|canadian|canada)\b[^.]*\b(street|town|road|background|backdrop|scene|set|village)\b/;
const LOCATION_PRESETS = {kitchen: 'kitchen', banquet: 'banquet', classroom: 'classroom', library: 'library', studio: 'studio', cafe: 'cafe'};
const LOCATION_HINT_PATTERNS = [
  ['street', /\b(street|road|town|village)\b/],
  ['kitchen', /\bkitchen\b/],
  ['banquet', /\b(banquet|ballroom|reception hall|hall)\b/],
  ['classroom', /\b(classroom|school)\b/],
  ['library', /\b(library|reading room|study)\b/],
  ['studio', /\bstudio\b/],
  ['cafe', /\b(caf[eé]|coffee shop|coffeehouse)\b/],
  ['restaurant', /\b(restaurant|diner|bistro)\b/],
  ['street', /\b(street|harbor|harbour|pier|boardwalk)\b/],
  ['park', /\bpark|garden\b/],
  ['apartment', /\b(apartment|flat|living room)\b/]
];
const LIGHTING_HINT_PATTERNS = [
  ['night', /\b(night|midnight|after dark)\b/],
  ['dusk', /\b(dusk|sunset|evening)\b/],
  ['day', /\b(day|daylight|morning|noon)\b/]
];

function starterCamera(starterId) {
  const item = starterItem(starterId);
  const data = item.data;
  return {shot: data.shot, zoom: data.zoom, focus: [...(data.focus ?? [])], name: item.name, tags: ['framing', data.shot]};
}
const CAMERA_PRESETS = {
  wide: starterCamera('house-wide'),
  follow: starterCamera('follow-dialogue'),
  left: starterCamera('left-aside'),
  right: starterCamera('right-reaction'),
  insert: starterCamera('prop-insert'),
  'two-shot': starterCamera('two-shot-tight'),
  establish: starterCamera('wide-establish'),
  speaker: starterCamera('speaker-close'),
  reaction: starterCamera('reaction-snap'),
  detail: starterCamera('detail-insert'),
  group: starterCamera('group-medium')
};
const CAMERA_ALIASES = {'close-up': 'speaker', closeup: 'speaker', tight: 'speaker', 'two-shot-tight': 'two-shot'};
const CAMERA_HINT_PATTERNS = [
  ['two-shot', /\btwo[ -]?shot\b/],
  ['speaker', /\b(close[ -]?up|closeup|speaker|single)\b/],
  ['insert', /\binsert\b/],
  ['detail', /\b(detail|macro)\b/],
  ['reaction', /\breaction\b/],
  ['establish', /\bestablish(ing)?\b/],
  ['wide', /\b(wide|full stage|room)\b/],
  ['group', /\b(group|ensemble)\b/],
  ['follow', /\b(follow|dialogue|conversation)\b/],
  ['left', /\bleft\b/],
  ['right', /\bright\b/]
];

function starterCharacter(starterId, tags) {
  const item = starterItem(starterId);
  const data = item.data;
  return {actorId: data.id, name: data.name, role: data.role ?? null, rig: structuredClone(data.rig ?? null), tags};
}
const CHARACTER_PRESETS = {
  marnie: starterCharacter('marnie', ['lantern-bay', 'cast', 'owner', 'restaurant']),
  milo: starterCharacter('milo', ['lantern-bay', 'cast', 'server', 'restaurant']),
  verity: starterCharacter('verity', ['lantern-bay', 'cast', 'reporter', 'news']),
  nana: starterCharacter('nana', ['lantern-bay', 'cast', 'regular', 'restaurant']),
  gull: starterCharacter('gull', ['lantern-bay', 'cast', 'regular', 'harbor']),
  crumb: starterCharacter('crumb', ['lantern-bay', 'cast', 'inspector', 'clipboard']),
  priya: starterCharacter('priya', ['lantern-bay', 'cast', 'wedding-planner', 'banquet']),
  theo: starterCharacter('theo', ['lantern-bay', 'cast', 'technician', 'groom', 'banquet'])
};
const CHARACTER_ALIASES = {gideon: 'gull', lachlan: 'crumb'};
const CHARACTER_HINT_PATTERNS = [
  ['marnie', /\bmarnie\b/], ['milo', /\bmilo\b/], ['verity', /\bverity\b/], ['nana', /\bnana\b/],
  ['gull', /\b(gideon|gull)\b/], ['crumb', /\b(lachlan|crumb)\b/], ['priya', /\bpriya\b/],
  ['theo', /\btheo\b/]
];

const GESTURE_PRESETS = {
  wave: {gesture: 'wave', name: 'Wave greeting', side: 'right', intensity: 0.8, duration: 2, loop: false, tags: ['gesture', 'greeting']},
  point: {gesture: 'point', name: 'Pointing cue', side: 'right', intensity: 0.8, duration: 2, loop: false, tags: ['gesture', 'direction']},
  bow: {gesture: 'bow', name: 'Stage bow', side: 'right', intensity: 0.8, duration: 2.2, loop: false, tags: ['gesture', 'respect']},
  shrug: {gesture: 'shrug', name: 'Shrug it off', side: 'right', intensity: 0.8, duration: 2, loop: false, tags: ['gesture', 'doubt']},
  celebrate: {gesture: 'celebrate', name: 'Celebration cheer', side: 'right', intensity: 0.8, duration: 2, loop: false, tags: ['gesture', 'celebration']},
  step: {gesture: 'step', name: 'Careful step', side: 'right', intensity: 0.8, duration: 2, loop: true, tags: ['gesture', 'walk']},
  nod: {gesture: 'nod', name: 'Nod', side: 'right', intensity: 0.8, duration: 1.6, loop: false, tags: ['gesture', 'agreement']}
};
const KEYFRAME_PRESETS = {
  'curious-tilt': {
    name: 'Curious tilt', duration: 2.4, loop: false, tags: ['reaction', 'curious'],
    keys: [
      {at: 0, ease: 'smooth', head_angle: 0},
      {at: 0.3, ease: 'smooth', head_angle: 12, right_wrist: [-20, -40]},
      {at: 0.62, ease: 'hold', head_angle: 14, right_wrist: [-20, -40]},
      {at: 0.75, ease: 'smooth', head_angle: 2},
      {at: 1, ease: 'smooth', head_angle: 0}
    ]
  },
  'double-nod': {
    name: 'Double nod', duration: 1.8, loop: false, tags: ['gesture', 'agreement'],
    keys: [
      {at: 0, ease: 'smooth', head_angle: 0},
      {at: 0.24, ease: 'smooth', head_angle: 14},
      {at: 0.44, ease: 'smooth', head_angle: 2},
      {at: 0.64, ease: 'smooth', head_angle: 12},
      {at: 0.84, ease: 'smooth', head_angle: 0},
      {at: 1, ease: 'smooth', head_angle: 0}
    ]
  },
  'sway-loop': {
    name: 'Gentle sway loop', duration: 2.6, loop: true, tags: ['idle', 'loop', 'sway'],
    keys: [
      {at: 0, ease: 'smooth', head_angle: -3, right_wrist: [-12, -20], left_wrist: [12, -20]},
      {at: 0.25, ease: 'smooth', head_angle: 4, right_wrist: [-6, -42], left_wrist: [18, -16]},
      {at: 0.5, ease: 'smooth', head_angle: 5, right_wrist: [-12, -20], left_wrist: [12, -20]},
      {at: 0.75, ease: 'smooth', head_angle: -2, right_wrist: [-18, -16], left_wrist: [6, -42]},
      {at: 1, ease: 'smooth', head_angle: -3, right_wrist: [-12, -20], left_wrist: [12, -20]}
    ]
  }
};
const MOTION_PRESETS = {...GESTURE_PRESETS, ...KEYFRAME_PRESETS};
const MOTION_ALIASES = {curious: 'curious-tilt', sway: 'sway-loop'};
const MOTION_HINT_PATTERNS = [
  ['double-nod', /\bdouble[ -]?nod\b/],
  ['curious-tilt', /\b(curious|tilt(ing)?|quizzical)\b/],
  ['sway-loop', /\bsway(ing)?\b/],
  ['wave', /\b(wav(e|es|ing)|greet(s|ing)?|hello|hi)\b/],
  ['point', /\bpoint(s|ing)?\b/],
  ['bow', /\bbow(s|ing)?\b/],
  ['shrug', /\bshrug(s|ging)?\b/],
  ['celebrate', /\b(celebrat(e|es|ing|ion)|cheer(s|ing)?|congratulat\w*|hooray)\b/],
  ['step', /\b(step(s|ping)?|march(es|ing)?|tiptoe|walk(s|ing)?)\b/],
  ['nod', /\bnod(s|ding)?\b/]
];

function starterGraphics(starterId, tags) {
  const item = starterItem(starterId);
  return {name: item.name, tags, cues: structuredClone(item.data.cues)};
}
const GRAPHICS_PARAM_DEFAULTS = {
  'weather-update': {
    headline: 'LANTERN BAY HARBOUR', subhead: 'Snow squalls - dress warm', celsius: -7,
    ticker: 'Snowfall warning overnight - Ferry crossings may pause - Harbour temperature -7C'
  },
  'regional-bank-ad': {
    headline: 'HARBOUR DISTRICT BANK', subhead: 'Neighbourhood banking since 1962',
    ticker: 'Free chequing for students - Mortgage advice in branch - Sponsored message'
  },
  'ads-break': {
    headline: 'SPONSOR MESSAGE', subhead: 'Local advertisers - Fictional',
    ticker: 'Ad break - Supporters of local programming - Back after this'
  }
};
function buildGraphicsCues(presetName, overrides = {}) {
  const v = {...GRAPHICS_PARAM_DEFAULTS[presetName], ...overrides};
  const cues = [];
  if (presetName === 'weather-update') {
    cues.push({type: 'weather', start: 0, duration: 6, title: v.headline, detail: v.subhead, celsius: v.celsius});
    cues.push({type: 'ticker', start: 6.5, duration: 8, title: 'WEATHER', detail: v.ticker});
    cues.push({type: 'coming-up', start: 15, duration: 5, title: 'STORM WATCH', detail: 'Full forecast after the break'});
  } else if (presetName === 'regional-bank-ad') {
    cues.push({type: 'bumper', start: 0, duration: 5, title: v.headline, detail: v.subhead});
    cues.push({type: 'lower-third', start: 5.5, duration: 5, title: 'OPEN A LOCAL SAVINGS ACCOUNT', detail: 'A fictional regional bank - Sponsored message'});
    cues.push({type: 'ticker', start: 11, duration: 8, title: 'LOCAL BANK', detail: v.ticker});
    cues.push({type: 'coming-up', start: 19.5, duration: 5, title: 'VISIT YOUR LOCAL BRANCH', detail: 'Harbour District Bank - Member of the community'});
  } else if (presetName === 'ads-break') {
    cues.push({type: 'bumper', start: 0, duration: 5, title: v.headline, detail: v.subhead});
    cues.push({type: 'ticker', start: 5.5, duration: 7, title: 'AD BREAK', detail: v.ticker});
    cues.push({type: 'lower-third', start: 13, duration: 5, title: 'BACK AFTER THE BREAK', detail: 'Local programming continues shortly'});
  }
  return normalizeCues(cues);
}

const GRAPHICS_PRESETS = {
  'breaking-news': starterGraphics('breaking-news-banner', ['graphics', 'news', 'breaking', 'ticker', 'lower-third']),
  opening: starterGraphics('station-opening-package', ['graphics', 'opening', 'bumper', 'ident', 'lower-third']),
  credits: starterGraphics('rolling-credits', ['graphics', 'credits', 'closing', 'ident']),
  weather: starterGraphics('weather-and-promo', ['graphics', 'weather', 'promo', 'coming-up', 'chart']),
  'lower-third': {
    name: 'Lower third', tags: ['graphics', 'lower-third', 'title'],
    cues: [{type: 'lower-third', start: 0.5, duration: 5, title: 'SPOTLIGHT', detail: 'Studio original'}]
  },
  scoreboard: {
    name: 'Scoreboard', tags: ['graphics', 'scoreboard', 'sport'],
    cues: [{type: 'scoreboard', start: 0, duration: 6, title: 'HOME', detail: 'AWAY', scoreA: 2, scoreB: 1}]
  },
  countdown: {
    name: 'Standby countdown', tags: ['graphics', 'countdown', 'standby'],
    cues: [{type: 'countdown', start: 0, duration: 5, title: 'STAND BY', detail: 'Back in a moment'}]
  },
  'coming-up': {
    name: 'Coming up card', tags: ['graphics', 'coming-up', 'promo'],
    cues: [{type: 'coming-up', start: 0, duration: 5, title: 'COMING UP', detail: 'Next on RizzTV'}]
  },
  chart: {
    name: 'Chart card', tags: ['graphics', 'chart', 'data'],
    cues: [{type: 'chart', start: 0, duration: 5, title: 'POLL', detail: 'Share of viewers', percent: 68}]
  },
  'weather-update': {
    name: 'Weather update', tags: ['graphics', 'weather', 'update', 'forecast', 'ad', 'original-art'],
    parameterized: true, cues: buildGraphicsCues('weather-update')
  },
  'regional-bank-ad': {
    name: 'Regional bank ad', tags: ['graphics', 'ad', 'bank', 'regional', 'sponsor', 'original-art'],
    parameterized: true, cues: buildGraphicsCues('regional-bank-ad')
  },
  'ads-break': {
    name: 'Ad break card', tags: ['graphics', 'ad', 'break', 'promo', 'original-art'],
    parameterized: true, cues: buildGraphicsCues('ads-break')
  }
};
const GRAPHICS_ALIASES = {
  'breaking-news-banner': 'breaking-news', 'station-opening': 'opening', 'rolling-credits': 'credits',
  'weather-and-promo': 'weather', score: 'scoreboard', 'weather-graphic': 'weather-update',
  'weather-ad': 'weather-update', 'bank-ad': 'regional-bank-ad', 'regional-bank': 'regional-bank-ad',
  'ad-break': 'ads-break'
};
const GRAPHICS_HINT_PATTERNS = [
  ['weather-update', /\b(weather (update|graphic|ad|forecast|promo|segment)|snow forecast|winter storm|storm watch)\b/],
  ['regional-bank-ad', /\b(regional bank|bank (ad|advert|commercial|promo)|local bank ad|credit union ad)\b/],
  ['ads-break', /\b(ad break|ads? graphics?|commercial break|promo break|sponsor message)\b/],
  ['breaking-news', /\b(breaking|news bulletin|bulletin)\b/],
  ['weather', /\b(weather|forecast|temperature)\b/],
  ['credits', /\b(credits|closing)\b/],
  ['opening', /\b(opening|station ident|ident|bumper)\b/],
  ['scoreboard', /\b(scoreboard|score|home and away)\b/],
  ['countdown', /\bcountdown\b/],
  ['coming-up', /\b(coming[ -]?up|up next)\b/],
  ['chart', /\b(chart|poll|percentage)\b/],
  ['lower-third', /\b(lower[ -]?third|name ?plate|caption)\b/]
];

export function listPresets() {
  const names = table => Object.keys(table);
  return {
    prop: names(PROP_PRESET_TABLE), motion: names(MOTION_PRESETS), camera: names(CAMERA_PRESETS),
    scene: names(SCENE_PRESETS), character: names(CHARACTER_PRESETS), graphics: names(GRAPHICS_PRESETS)
  };
}

function getPreset(table, aliases, value, label) {
  if (typeof value !== 'string') fail(`${label} preset must be text`);
  const key = value.trim().toLowerCase();
  const name = Object.hasOwn(table, key) ? key : Object.hasOwn(aliases, key) ? aliases[key] : undefined;
  if (!name || !Object.hasOwn(table, name)) fail(`Unknown ${label} preset ${JSON.stringify(value)}`);
  return {name, preset: table[name]};
}

function checkType(raw, expectedType) {
  const type = raw.type ?? expectedType;
  if (typeof type !== 'string' || !FORGE_TYPES.includes(type)) {
    fail(`Unsupported forge type ${JSON.stringify(type)}; expected one of ${FORGE_TYPES.join(', ')}`);
  }
  if (expectedType !== undefined && type !== expectedType) {
    fail(`Spec type "${type}" does not match request type "${expectedType}"`);
  }
  return type;
}

// ---------------------------------------------------------------------------
// Per-type strict spec normalization. Normalization is idempotent: the stored
// normalized spec can be normalized again to the same value and spec hash.
// Brief hints only fill fields that the explicit spec left open.
// ---------------------------------------------------------------------------
function propHint(brief) {
  const textValue = foldBrief(brief);
  const preset = earliest(textValue, PROP_HINT_PATTERNS);
  const colorMatch = /\b(red|blue|green|golden|gold|brass|purple|orange|pink|yellow|white|black|teal|brown|silver)\b/.exec(textValue);
  return {preset, color: colorMatch ? COLOR_WORDS[colorMatch[1]] : undefined};
}
function propLabel(value, label = 'label') {
  if (typeof value !== 'string') fail(`${label} must be text`);
  if (/[\u0000-\u001f\u007f]/.test(value)) fail(`${label} contains control characters`);
  return value === '' ? '' : text(value, label, {max: 40});
}
function recipeError(error) {
  if (error?.message?.startsWith('Forge: ')) throw error;
  fail(messageOf(error).replace(/^Vector art: /, ''));
}
function normalizeVectorArtField(raw) {
  try {
    if (raw.svg !== undefined && raw.art !== undefined) fail('Specify art or svg, not both');
    return raw.svg !== undefined ? importSvgToVectorArt(raw.svg) : normalizeVectorArt(raw.art);
  } catch (error) {
    if (error?.message?.startsWith('Forge: ')) throw error;
    fail(messageOf(error).replace(/^Vector art: /, ''));
  }
}
function vectorPropParams(recipe, raw, hint) {
  try {
    return resolveRecipeParams(recipe, {
      color: raw.color, palette: raw.palette, parts: raw.parts, variant: raw.variant, label: raw.label
    }, {hintColor: hint.color});
  } catch (error) { recipeError(error); }
}
function normalizePropSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'kind', 'color', 'label', 'name', 'scale', 'tags', 'reuse', 'palette', 'parts', 'variant', 'art', 'svg'], 'prop spec');
  const hint = propHint(brief);
  const customArt = raw.art !== undefined || raw.svg !== undefined;
  const vectorParamKeys = raw.palette !== undefined || raw.parts !== undefined || raw.variant !== undefined;
  let presetName;
  let recipe;
  if (raw.preset !== undefined) {
    if (typeof raw.preset !== 'string') fail('prop preset must be text');
    recipe = findVectorPropRecipe(raw.preset);
    if (recipe) presetName = recipe.preset;
    else presetName = getPreset(PROP_PRESETS, PROP_ALIASES, raw.preset, 'prop').name;
  }
  const tags = tagList(raw.tags);
  const reuse = reuseFlag(raw.reuse);
  const scale = raw.scale !== undefined ? num(raw.scale, 'scale', 0.01, 20) : 1;

  if (customArt) {
    if (raw.preset !== undefined) fail('Custom vector art cannot be combined with a preset');
    if (raw.kind !== undefined && raw.kind !== 'vector') fail(`Custom vector art builds a vector, not a ${raw.kind}`);
    if (vectorParamKeys) fail('palette, parts and variant apply only to vector presets');
    const art = normalizeVectorArtField(raw);
    const color = raw.color !== undefined ? hexColor(raw.color) : (hint.color ?? '#ffca54');
    const label = raw.label !== undefined ? propLabel(raw.label) : '';
    const name = raw.name !== undefined ? text(raw.name, 'name', {max: 120}) : truncate(`Original vector art${label ? ` · ${label}` : ''}`, 120);
    return {type: 'prop', kind: 'vector', art, color, label, name, scale, tags, reuse};
  }

  if (presetName === undefined) {
    if (raw.kind === 'vector') {
      const hinted = hint.preset ? findVectorPropRecipe(hint.preset) : undefined;
      if (hinted) { recipe = hinted; presetName = hinted.preset; }
      else fail('Vector prop spec requires a vector preset or art');
    } else if (raw.kind === undefined) {
      const hinted = hint.preset ? findVectorPropRecipe(hint.preset) : undefined;
      if (hinted) { recipe = hinted; presetName = hinted.preset; }
      else presetName = hint.preset;
    } else {
      if (typeof raw.kind !== 'string' || !propKinds.includes(raw.kind)) fail(`Unknown prop kind ${JSON.stringify(raw.kind)}`);
      if (Object.hasOwn(KIND_PRESETS, raw.kind)) presetName = KIND_PRESETS[raw.kind];
    }
  } else if (raw.kind !== undefined) {
    if (!(raw.kind === 'vector' && recipe) && (typeof raw.kind !== 'string' || !propKinds.includes(raw.kind))) {
      fail(`Unknown prop kind ${JSON.stringify(raw.kind)}`);
    }
  }
  if (!recipe && presetName) recipe = findVectorPropRecipe(presetName);
  if (raw.kind === 'vector' && !recipe) fail(`Preset "${presetName ?? ''}" builds a non-vector prop, not a vector`);

  if (recipe) {
    if (raw.kind !== undefined && raw.kind !== 'vector') fail(`Preset "${presetName}" builds a vector, not a ${raw.kind}`);
    if (presetName === 'trophy' && raw.variant === undefined && /\b(?:starless|(?:no|without) (?:a )?(?:star|crest))\b/.test(foldBrief(brief))) {
      raw = {...raw, variant: 'plain'};
    }
    const params = vectorPropParams(recipe, raw, hint);
    const diffs = [];
    const defaultColor = recipe.colors[recipe.main];
    if (params.color !== defaultColor) diffs.push(colorName(params.color));
    if (params.palette) diffs.push('custom palette');
    if (raw.parts !== undefined && params.parts.length !== recipe.parts.length) diffs.push(`${params.parts.length} parts`);
    if (raw.variant !== undefined && params.variant !== (recipe.variants?.[0])) diffs.push(params.variant);
    if (params.label !== (recipe.defaultLabel ?? '')) diffs.push(params.label ? `label "${params.label}"` : 'unlabelled');
    if (scale !== 1) diffs.push(`scale ${scale}`);
    const defaultName = diffs.length ? `${recipe.title} · ${diffs.join(', ')}` : recipe.title;
    const name = raw.name !== undefined ? text(raw.name, 'name', {max: 120}) : truncate(defaultName, 120);
    return {
      type: 'prop', preset: presetName, kind: 'vector', color: params.color,
      ...(params.palette ? {palette: params.palette} : {}),
      ...(raw.parts !== undefined ? {parts: params.parts} : {}),
      ...(raw.variant !== undefined ? {variant: params.variant} : {}),
      label: params.label, name, scale, tags, reuse
    };
  }

  // Legacy typed prop path (unchanged behaviour, plus reject vector-only fields).
  if (vectorParamKeys) fail('palette, parts and variant apply only to vector presets');
  if (raw.preset === undefined && raw.kind === undefined) presetName = hint.preset;
  const preset = presetName ? PROP_PRESETS[presetName] : undefined;
  if (presetName && !preset) fail(`Unknown prop preset ${JSON.stringify(raw.preset ?? presetName)}`);
  const kind = raw.kind ?? preset?.kind;
  if (!kind) fail('Prop spec requires kind, preset or a recognizable brief');
  if (preset && preset.kind !== kind) fail(`Preset "${presetName}" builds a ${preset.kind}, not a ${kind}`);
  const color = raw.color !== undefined ? hexColor(raw.color) : (hint.color ?? preset?.color ?? '#ffca54');
  const label = raw.label !== undefined ? propLabel(raw.label) : (preset?.label ?? '');
  const finalScale = raw.scale !== undefined ? scale : (preset?.scale ?? 1);
  const presetLabel = preset?.label ?? '';
  const diffs = [];
  if (preset) {
    if (color !== preset.color) diffs.push(colorName(color));
    if (label !== presetLabel) diffs.push(label ? `label "${label}"` : 'unlabelled');
    if (finalScale !== preset.scale) diffs.push(`scale ${finalScale}`);
  }
  const baseName = preset?.name ?? titleCase(kind);
  const defaultName = preset
    ? (diffs.length ? `${baseName} · ${diffs.join(', ')}` : baseName)
    : `${titleCase(kind)} · ${colorName(color)}`;
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 120}) : truncate(defaultName, 120);
  return {type: 'prop', ...(presetName ? {preset: presetName} : {}), kind, color, label, name, scale: finalScale, tags, reuse};
}

function normalizeSceneProp(raw, index) {
  const label = `scene prop ${index + 1}`;
  assertKeys(raw, ['kind', 'color', 'label', 'scale', 'x', 'y', 'z', 'preset', 'art', 'svg', 'palette', 'parts', 'variant'], label);
  const hasArtInput = raw.art !== undefined || raw.svg !== undefined;
  const vectorPresetInput = raw.preset !== undefined;
  const wantsVector = raw.kind === 'vector' || hasArtInput || vectorPresetInput;
  const x = raw.x !== undefined ? num(raw.x, `${label} x`, -100000, 100000) : 640;
  const y = raw.y !== undefined ? num(raw.y, `${label} y`, -100000, 100000) : 570;
  const scale = raw.scale !== undefined ? num(raw.scale, `${label} scale`, 0.01, 20) : 1;
  const z = raw.z !== undefined ? num(raw.z, `${label} z`, -100000, 100000) : undefined;
  if (!wantsVector) {
    if (typeof raw.kind !== 'string' || !propKinds.includes(raw.kind)) fail(`Unknown ${label} kind ${JSON.stringify(raw.kind)}`);
    const out = {kind: raw.kind, x, y, scale};
    if (z !== undefined) out.z = z;
    if (raw.color !== undefined) out.color = hexColor(raw.color, `${label} color`);
    if (raw.label !== undefined) {
      if (typeof raw.label !== 'string') fail(`${label} label must be text`);
      const value = raw.label === '' ? '' : text(raw.label, `${label} label`, {max: 40});
      if (value) out.label = value;
    }
    return out;
  }
  const vectorParamKeys = raw.palette !== undefined || raw.parts !== undefined || raw.variant !== undefined;
  let art, color, labelValue;
  if (hasArtInput) {
    if (vectorPresetInput) fail(`${label}: art/svg cannot be combined with a preset`);
    if (raw.kind !== undefined && raw.kind !== 'vector') fail(`${label}: custom vector art builds a vector, not a ${raw.kind}`);
    if (vectorParamKeys) fail(`${label}: palette, parts and variant apply only to vector presets`);
    if (raw.svg !== undefined && raw.art !== undefined) fail('Specify art or svg, not both');
    try {
      art = raw.svg !== undefined ? importSvgToVectorArt(raw.svg) : normalizeVectorArt(raw.art);
    } catch (error) { recipeError(error); }
    color = raw.color !== undefined ? hexColor(raw.color, `${label} color`) : '#ffca54';
    labelValue = raw.label !== undefined ? propLabel(raw.label, `${label} label`) : '';
  } else {
    const recipe = vectorPresetInput ? findVectorPropRecipe(raw.preset) : undefined;
    if (!recipe) fail(vectorPresetInput ? `${label}: unknown vector prop preset ${JSON.stringify(raw.preset)}` : `${label}: vector prop requires a preset, art or svg`);
    if (raw.kind !== undefined && raw.kind !== 'vector') fail(`${label}: preset "${recipe.preset}" builds a vector, not a ${raw.kind}`);
    const params = vectorPropParams(recipe, raw, {});
    art = normalizeVectorArt(buildRecipeArt(recipe, params));
    color = params.color;
    labelValue = params.label;
  }
  const out = {kind: 'vector', x, y, scale};
  if (z !== undefined) out.z = z;
  out.color = color;
  if (labelValue) out.label = labelValue;
  out.art = art;
  return out;
}
function sceneHint(brief) {
  const textValue = foldBrief(brief);
  const location = earliest(textValue, LOCATION_HINT_PATTERNS);
  const lighting = earliest(textValue, LIGHTING_HINT_PATTERNS);
  const snowy = SNOWY_STREET_HINT.test(textValue);
  const preset = snowy ? 'snowy-street' : (location ? LOCATION_PRESETS[location] : undefined);
  return {location, lighting, preset, snowy};
}
function normalizeSceneSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'name', 'location', 'lighting', 'props', 'backdrop', 'backdropPreset',
    'palette', 'parts', 'variant', 'label', 'tags', 'reuse'], 'scene spec');
  const hint = sceneHint(brief);
  const hasBackdrop = raw.backdrop !== undefined || raw.backdropPreset !== undefined;
  const backdropParamKeys = raw.palette !== undefined || raw.parts !== undefined || raw.variant !== undefined;
  let presetName;
  if (raw.preset !== undefined) presetName = getPreset(SCENE_PRESETS, SCENE_ALIASES, raw.preset, 'scene').name;
  else if (raw.location !== undefined && raw.props === undefined && !hasBackdrop) {
    presetName = typeof raw.location === 'string' && Object.hasOwn(LOCATION_PRESETS, raw.location) ? LOCATION_PRESETS[raw.location] : undefined;
  } else if (raw.location === undefined && raw.props === undefined && !hasBackdrop) {
    presetName = hint.preset ?? (hint.location ? LOCATION_PRESETS[hint.location] : undefined) ?? 'studio';
  }
  const preset = presetName ? SCENE_PRESETS[presetName] : undefined;
  let backdropName;
  if (raw.backdropPreset !== undefined) {
    if (typeof raw.backdropPreset !== 'string') fail('backdropPreset must be text');
    const recipe = findSceneBackdropRecipe(raw.backdropPreset);
    if (!recipe) fail(`Unknown backdrop preset ${JSON.stringify(raw.backdropPreset)}`);
    backdropName = recipe.preset;
  } else if (preset?.backdropPreset) backdropName = preset.backdropPreset;
  const backdropRecipe = backdropName ? SCENE_BACKDROP_RECIPES[backdropName] : undefined;
  const location = raw.location ?? preset?.location ?? backdropRecipe?.location ?? hint.location ?? 'studio';
  if (typeof location !== 'string' || !locations.includes(location)) fail(`Unknown scene location ${JSON.stringify(location)}`);
  if (preset && location !== preset.location) fail(`Preset "${presetName}" builds a ${preset.location} location, not ${location}`);
  const lighting = raw.lighting ?? hint.lighting ?? preset?.lighting ?? 'day';
  if (typeof lighting !== 'string' || !['day', 'dusk', 'night'].includes(lighting)) fail('lighting must be day, dusk or night');
  if (raw.props !== undefined && !Array.isArray(raw.props)) fail('props must be an array');
  const rawProps = raw.props ?? [];
  if (rawProps.length > 24) fail('Scene supports up to 24 curated props');
  const props = rawProps.map(normalizeSceneProp);
  let backdrop, palette, parts, variant, backdropLabel;
  if (raw.backdrop !== undefined) {
    if (raw.backdropPreset !== undefined) fail('Specify backdrop or backdropPreset, not both');
    if (backdropParamKeys) fail('palette, parts and variant require a backdropPreset');
    if (raw.label !== undefined) fail('label applies only to vector backdrop presets');
    if (preset?.backdropPreset) fail('backdrop cannot be combined with a scene preset that defines its own backdrop');
    try { backdrop = normalizeVectorArt(raw.backdrop); } catch (error) { recipeError(error); }
  } else if (backdropRecipe) {
    let params;
    try {
      params = resolveRecipeParams(backdropRecipe, {palette: raw.palette, parts: raw.parts, variant: raw.variant, label: raw.label}, {lighting});
    } catch (error) { recipeError(error); }
    if (params.palette) palette = params.palette;
    if (raw.parts !== undefined) parts = params.parts;
    if (raw.variant !== undefined) variant = params.variant;
    backdropLabel = params.label;
  } else {
    if (backdropParamKeys) fail('palette, parts and variant require a backdropPreset');
    if (raw.label !== undefined) fail('label applies only to vector backdrop presets');
  }
  const tags = tagList(raw.tags);
  const reuse = reuseFlag(raw.reuse);
  const propsLabel = `${props.length} prop${props.length === 1 ? '' : 's'}`;
  let defaultName;
  if (preset) {
    const diffs = [];
    if (lighting !== preset.lighting) diffs.push(lighting);
    if (props.length) diffs.push(propsLabel);
    if (backdropRecipe) {
      if (palette) diffs.push('custom palette');
      if (parts && parts.length !== backdropRecipe.parts.length) diffs.push(`${parts.length} parts`);
      if (backdropLabel !== (backdropRecipe.defaultLabel ?? '')) diffs.push(backdropLabel ? `label "${backdropLabel}"` : 'unlabelled');
    }
    defaultName = diffs.length ? `${preset.name} · ${diffs.join(', ')}` : preset.name;
  } else {
    const list = backdropRecipe ? [backdropRecipe.title] : [`${titleCase(location)} set`];
    if (backdropRecipe) {
      if (lighting !== 'day') list.push(lighting);
      if (palette) list.push('custom palette');
      if (parts && parts.length !== backdropRecipe.parts.length) list.push(`${parts.length} parts`);
      if (backdropLabel !== (backdropRecipe.defaultLabel ?? '')) list.push(backdropLabel ? `label "${backdropLabel}"` : 'unlabelled');
    } else if (lighting !== 'day') list.push(lighting);
    if (props.length) list.push(propsLabel);
    defaultName = list.join(' · ');
  }
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 100}) : truncate(defaultName, 100);
  return {
    type: 'scene', ...(presetName ? {preset: presetName} : {}), location, lighting, props,
    ...(backdrop ? {backdrop} : {}), ...(backdropName ? {backdropPreset: backdropName} : {}),
    ...(palette ? {palette} : {}), ...(parts ? {parts} : {}), ...(variant ? {variant} : {}),
    ...(backdropName ? {label: backdropLabel} : {}), name, tags, reuse
  };
}

function validateRig(value, label = 'rig') {
  if (value === null) return null;
  assertKeys(value, ['base', 'fullBody', 'flip', 'scale', 'parts', 'accessories', 'clothing'], label);
  for (const field of ['parts', 'accessories', 'clothing']) {
    if (value[field] !== undefined && !record(value[field])) fail(`${label} ${field} must be an object`);
  }
  try {
    return normalizeRig(value);
  } catch (error) {
    fail(messageOf(error));
  }
}
function rigSignature(rig) {
  return rig === null ? 'none' : sha256Hex(stableStringify(rig)).slice(0, 8);
}
function characterHint(brief) {
  const preset = earliest(foldBrief(brief), CHARACTER_HINT_PATTERNS);
  return {preset};
}
function normalizeCharacterSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'name', 'actorId', 'role', 'rig', 'characterId', 'hidden', 'tags', 'reuse'], 'character spec');
  const explicit = raw.name !== undefined || raw.actorId !== undefined || raw.role !== undefined ||
    raw.rig !== undefined || raw.characterId !== undefined;
  const hint = characterHint(brief);
  let presetName;
  if (raw.preset !== undefined) presetName = getPreset(CHARACTER_PRESETS, CHARACTER_ALIASES, raw.preset, 'character').name;
  else if (!explicit && hint.preset) presetName = hint.preset;
  const preset = presetName ? CHARACTER_PRESETS[presetName] : undefined;
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 48}) : preset?.name;
  if (!name) fail('Character spec requires a name, a preset or a recognizable brief');
  let role;
  if (raw.role === null) role = null;
  else if (raw.role !== undefined) role = text(raw.role, 'role', {max: 100});
  else role = preset?.role ?? null;
  const rig = raw.rig !== undefined
    ? validateRig(raw.rig, 'rig')
    : (preset ? validateRig(structuredClone(preset.rig), 'rig') : null);
  const actorId = raw.actorId !== undefined
    ? identifier(raw.actorId, 'actorId', 64)
    : (preset?.actorId ?? slugify(name, 40));
  const characterId = raw.characterId !== undefined && raw.characterId !== null
    ? identifier(raw.characterId, 'characterId', 128)
    : null;
  const hidden = raw.hidden !== undefined ? bool(raw.hidden, 'hidden') : false;
  const tags = tagList(raw.tags);
  const reuse = reuseFlag(raw.reuse);
  return {
    type: 'character', ...(presetName ? {preset: presetName} : {}),
    actorId, name, role, rig, characterId, hidden, tags, reuse
  };
}

function cameraHint(brief) {
  return earliest(foldBrief(brief), CAMERA_HINT_PATTERNS);
}
function normalizeCameraSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'shot', 'zoom', 'focus', 'name', 'tags', 'reuse'], 'camera spec');
  const explicit = raw.shot !== undefined || raw.zoom !== undefined || raw.focus !== undefined;
  let presetName;
  if (raw.preset !== undefined) presetName = getPreset(CAMERA_PRESETS, CAMERA_ALIASES, raw.preset, 'camera').name;
  else if (!explicit) presetName = cameraHint(brief) ?? 'follow';
  const preset = presetName ? CAMERA_PRESETS[presetName] : undefined;
  const shot = raw.shot ?? preset?.shot ?? 'auto';
  if (typeof shot !== 'string' || !['auto', 'wide', 'left', 'right'].includes(shot)) fail('shot must be auto, wide, left or right');
  const zoom = raw.zoom !== undefined ? num(raw.zoom, 'zoom', 0.5, 5) : (preset?.zoom ?? 1.25);
  let focus;
  if (raw.focus !== undefined) {
    if (!Array.isArray(raw.focus) || raw.focus.length > 32) fail('focus must list up to 32 targets');
    focus = [];
    for (const entry of raw.focus) {
      const target = identifier(entry, 'focus target', 128);
      if (focus.includes(target)) fail(`Duplicate focus target "${target}"`);
      focus.push(target);
    }
  } else focus = [...(preset?.focus ?? [])];
  const tags = tagList(raw.tags);
  const reuse = reuseFlag(raw.reuse);
  const changed = preset ? shot !== preset.shot || zoom !== preset.zoom ||
    JSON.stringify(focus) !== JSON.stringify(preset.focus ?? []) : false;
  let defaultName;
  if (preset && !changed) defaultName = preset.name;
  else {
    const suffix = `${shot} ×${zoom}${focus.length ? ` · ${focus.length} focus` : ''}`;
    defaultName = preset ? `${preset.name} · ${suffix}` : `Camera ${suffix}`;
  }
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 120}) : truncate(defaultName, 120);
  return {type: 'camera', ...(presetName ? {preset: presetName} : {}), shot, zoom, focus, name, tags, reuse};
}

function motionClipId(value) {
  let id;
  try {
    id = assetId(value);
  } catch (error) {
    fail(messageOf(error));
  }
  if (RESERVED_MOTION_IDS.has(id)) fail(`Clip ID "${id}" is reserved`);
  return id;
}
function validateKeyframesInput(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) fail('keyframes must contain 1–100 keys');
  return value.map((key, index) => {
    const label = `keyframe ${index + 1}`;
    assertKeys(key, ['at', 'ease', 'head_angle', 'left_wrist', 'right_wrist', 'left_ankle', 'right_ankle'], label);
    if (typeof key.at !== 'number' || !Number.isFinite(key.at)) fail(`${label} at must be a number`);
    if (key.ease !== undefined && typeof key.ease !== 'string') fail(`${label} ease must be text`);
    if (key.head_angle !== undefined && (typeof key.head_angle !== 'number' || !Number.isFinite(key.head_angle))) {
      fail(`${label} head_angle must be a number`);
    }
    for (const joint of ['left_wrist', 'right_wrist', 'left_ankle', 'right_ankle']) {
      if (key[joint] === undefined) continue;
      const pair = key[joint];
      if (!Array.isArray(pair) || pair.length !== 2 || pair.some(n => typeof n !== 'number' || !Number.isFinite(n))) {
        fail(`${label} ${joint} must be two finite numbers`);
      }
    }
    return {...key};
  });
}
function normalizeMotionSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'source', 'gesture', 'side', 'intensity', 'duration', 'loop', 'clipId', 'name', 'tags', 'reuse', 'keyframes'], 'motion spec');
  const hint = earliest(foldBrief(brief), MOTION_HINT_PATTERNS);
  const explicit = raw.gesture !== undefined || raw.keyframes !== undefined;
  let presetName;
  if (raw.preset !== undefined) presetName = getPreset(MOTION_PRESETS, MOTION_ALIASES, raw.preset, 'motion').name;
  else if (!explicit && hint) presetName = hint;
  const gesturePreset = presetName && Object.hasOwn(GESTURE_PRESETS, presetName) ? GESTURE_PRESETS[presetName] : undefined;
  const keyframePreset = presetName && Object.hasOwn(KEYFRAME_PRESETS, presetName) ? KEYFRAME_PRESETS[presetName] : undefined;
  if (raw.source !== undefined && !['gesture', 'keyframes'].includes(raw.source)) fail("source must be 'gesture' or 'keyframes'");
  if (raw.keyframes !== undefined && raw.gesture !== undefined) fail('Specify gesture or keyframes, not both');
  if (raw.keyframes !== undefined && gesturePreset) fail(`Preset "${presetName}" is a gesture preset and cannot take keyframes`);
  if (raw.gesture !== undefined && keyframePreset) fail(`Preset "${presetName}" is a keyframe template and cannot take a gesture`);
  let mode;
  if (raw.keyframes !== undefined) mode = 'keyframes';
  else if (raw.gesture !== undefined) mode = 'gesture';
  else if (keyframePreset) mode = 'keyframes';
  else if (gesturePreset) mode = 'gesture';
  else if (raw.source !== undefined) mode = raw.source;
  else fail('Motion spec requires a gesture, keyframes, a preset or a recognizable brief');
  if (raw.source !== undefined && raw.source !== mode) fail(`source "${raw.source}" does not match the motion spec`);
  const tags = tagList(raw.tags);
  const reuse = reuseFlag(raw.reuse);

  if (mode === 'gesture') {
    if (raw.keyframes !== undefined) fail('Gesture motions cannot include keyframes');
    const gesture = raw.gesture ?? (gesturePreset ? gesturePreset.gesture : hint);
    if (typeof gesture !== 'string' || !gestures.includes(gesture)) fail(`Unknown gesture ${JSON.stringify(gesture)}`);
    if (gesturePreset && gesture !== gesturePreset.gesture) fail(`Preset "${presetName}" uses gesture "${gesturePreset.gesture}"`);
    const base = gesturePreset ?? GESTURE_PRESETS[gesture];
    const side = raw.side ?? base.side;
    if (!['left', 'right'].includes(side)) fail("side must be 'left' or 'right'");
    const intensity = raw.intensity !== undefined ? num(raw.intensity, 'intensity', 0, 1) : base.intensity;
    const duration = raw.duration !== undefined ? num(raw.duration, 'duration', 0.2, 30) : base.duration;
    const loop = raw.loop !== undefined ? bool(raw.loop, 'loop') : base.loop;
    const clipId = raw.clipId !== undefined ? motionClipId(raw.clipId) : `forge-${presetName ?? gesture}`;
    const diffs = [];
    if (side !== base.side) diffs.push(`${side} hand`);
    if (intensity !== base.intensity) diffs.push(`intensity ${intensity}`);
    if (duration !== base.duration) diffs.push(`${duration}s`);
    if (loop !== base.loop) diffs.push(loop ? 'looping' : 'one-shot');
    const defaultName = diffs.length ? `${base.name} · ${diffs.join(', ')}` : base.name;
    const name = raw.name !== undefined ? text(raw.name, 'name', {max: 80}) : truncate(defaultName, 80);
    return {
      type: 'motion', ...(presetName ? {preset: presetName} : {}), source: 'gesture',
      gesture, side, intensity, duration, loop, clipId, name, tags, reuse
    };
  }

  if (raw.side !== undefined || raw.intensity !== undefined) fail('side and intensity apply only to gesture motions');
  if (raw.gesture !== undefined) fail('Keyframe motions cannot include a gesture');
  const rawKeys = raw.keyframes !== undefined ? validateKeyframesInput(raw.keyframes) : keyframePreset.keys.map(key => ({...key}));
  const duration = raw.duration !== undefined ? num(raw.duration, 'duration', 0.2, 30) : (keyframePreset?.duration ?? 2);
  const loop = raw.loop !== undefined ? bool(raw.loop, 'loop') : (keyframePreset?.loop ?? false);
  const clipId = raw.clipId !== undefined ? motionClipId(raw.clipId) : `forge-${presetName ?? 'keys'}`;
  let baseKeys;
  let givenClip;
  try {
    givenClip = normalizeMotion({id: clipId, name: 'Keyframe candidate', duration, loop, keys: rawKeys});
    if (keyframePreset) {
      baseKeys = normalizeMotion({id: 'forge-template', name: keyframePreset.name, duration: keyframePreset.duration, loop: keyframePreset.loop, keys: keyframePreset.keys}).keys;
    }
  } catch (error) {
    fail(messageOf(error));
  }
  let defaultName;
  if (keyframePreset) {
    const diffs = [];
    if (duration !== keyframePreset.duration) diffs.push(`${duration}s`);
    if (loop !== keyframePreset.loop) diffs.push(loop ? 'looping' : 'one-shot');
    if (JSON.stringify(givenClip.keys) !== JSON.stringify(baseKeys)) diffs.push('custom keys');
    defaultName = diffs.length ? `${keyframePreset.name} · ${diffs.join(', ')}` : keyframePreset.name;
  } else defaultName = `Keyframe motion · ${duration}s${loop ? ' loop' : ''}`;
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 80}) : truncate(defaultName, 80);
  let clip;
  try {
    clip = normalizeMotion({id: clipId, name, duration, loop, keys: rawKeys});
  } catch (error) {
    fail(messageOf(error));
  }
  return {
    type: 'motion', ...(presetName ? {preset: presetName} : {}), source: 'keyframes',
    duration, loop, clipId, name, keyframes: clip.keys, tags, reuse
  };
}

function validateCues(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) fail('cues must contain 1–100 entries');
  value.forEach((cue, index) => {
    const label = `cue ${index + 1}`;
    if (!record(cue)) fail(`${label} must be an object`);
    if (typeof cue.type !== 'string' || !cueTypes.includes(cue.type)) fail(`${label} has an unknown template`);
    const allowed = ['type', 'start', 'duration', 'title', 'detail'];
    if (cue.type === 'scoreboard') allowed.push('scoreA', 'scoreB');
    const metric = cueMetrics[cue.type];
    if (metric) allowed.push(metric.key);
    assertKeys(cue, allowed, label);
  });
  try {
    return normalizeCues(value);
  } catch (error) {
    fail(messageOf(error));
  }
}
function graphicsHint(brief) {
  return earliest(foldBrief(brief), GRAPHICS_HINT_PATTERNS);
}
function normalizeGraphicsSpec(raw, brief) {
  assertKeys(raw, ['type', 'preset', 'name', 'cues', 'tags', 'reuse', 'headline', 'subhead', 'ticker', 'celsius'], 'graphics spec');
  const params = {};
  if (raw.headline !== undefined) params.headline = text(raw.headline, 'headline', {max: 48});
  if (raw.subhead !== undefined) {
    if (typeof raw.subhead !== 'string') fail('subhead must be text');
    if (/[\u0000-\u001f\u007f]/.test(raw.subhead)) fail('subhead contains control characters');
    const trimmed = raw.subhead.trim();
    if (trimmed.length > 80) fail('subhead must be 0–80 characters');
    params.subhead = trimmed;
  }
  if (raw.ticker !== undefined) params.ticker = text(raw.ticker, 'ticker', {max: 240});
  if (raw.celsius !== undefined) {
    if (!Number.isInteger(raw.celsius) || raw.celsius < -100 || raw.celsius > 100) fail('celsius must be an integer from -100 to 100');
    params.celsius = raw.celsius;
  }
  const hasParams = Object.keys(params).length > 0;
  let presetName;
  if (raw.preset !== undefined) presetName = getPreset(GRAPHICS_PRESETS, GRAPHICS_ALIASES, raw.preset, 'graphics').name;
  else if (raw.cues === undefined) presetName = graphicsHint(brief) ?? 'lower-third';
  const preset = presetName ? GRAPHICS_PRESETS[presetName] : undefined;
  if (hasParams) {
    if (!preset?.parameterized) fail('headline, subhead, ticker and celsius apply only to weather-update, regional-bank-ad or ads-break presets');
    if (raw.cues !== undefined) fail('Specify cues or headline/subhead/ticker/celsius, not both');
  }
  const baseCues = preset ? validateCues(preset.parameterized ? buildGraphicsCues(presetName, {}) : preset.cues) : null;
  let cues;
  if (raw.cues !== undefined) cues = validateCues(raw.cues);
  else if (preset?.parameterized) cues = validateCues(buildGraphicsCues(presetName, hasParams ? params : {}));
  else if (preset) cues = baseCues;
  else fail('Graphics spec requires cues, a preset or a recognizable brief');
  const customCues = !baseCues || JSON.stringify(cues) !== JSON.stringify(baseCues);
  let defaultName;
  if (preset && !customCues) defaultName = preset.name;
  else if (preset) defaultName = `${preset.name} · custom cues`;
  else defaultName = `Graphics: ${cues[0].title}`;
  const name = raw.name !== undefined ? text(raw.name, 'name', {max: 120}) : truncate(defaultName, 120);
  return {type: 'graphics', ...(presetName ? {preset: presetName} : {}), name, cues, tags: tagList(raw.tags), reuse: reuseFlag(raw.reuse)};
}

// Deterministic builders
// ---------------------------------------------------------------------------
function normalizeCameraData(data) {
  const keys = Object.keys(data);
  if (!keys.length || keys.some(key => !['focus', 'shot', 'zoom'].includes(key))) fail('Expected camera settings');
  if (data.focus !== undefined) {
    if (!Array.isArray(data.focus) || data.focus.length > 100) fail('Expected up to 100 focus targets');
    for (const target of data.focus) identifier(target, 'focus target');
  }
  if (data.zoom !== undefined) num(data.zoom, 'zoom', 0.5, 5);
  if (data.shot !== undefined && !['auto', 'wide', 'left', 'right'].includes(data.shot)) fail('Invalid shot');
  return {...data};
}
function stagePart(type, value) {
  const scene = type === 'scene' ? value : {
    id: 'sample', name: 'Sample', location: 'studio', placements: [], props: type === 'prop' ? [value] : []
  };
  if (record(scene)) {
    if (!locations.includes(scene.location)) fail('Unknown location');
    if (scene.lighting !== undefined && !['day', 'dusk', 'night'].includes(scene.lighting)) fail('Unknown lighting');
  }
  const ids = new Set();
  if (record(scene) && Array.isArray(scene.placements)) for (const placement of scene.placements) ids.add(identifier(placement.actorId, 'actorId'));
  if (record(scene) && Array.isArray(scene.props)) {
    for (const prop of scene.props) {
      if (!record(prop)) fail('Expected prop object');
      if (!propKinds.includes(prop.kind)) fail('Unknown prop');
      if (prop.ownerId != null) ids.add(identifier(prop.ownerId, 'ownerId'));
    }
  }
  const actors = type === 'character' ? [value] : Array.from(ids, id => ({id, name: 'Target'}));
  const result = normalizeStage({version: 1, actors, scenes: [scene]});
  if (type === 'character') return result.actors[0];
  return type === 'prop' ? result.scenes[0].props[0] : result.scenes[0];
}

// Normalize candidate payloads with the studio validators. This mirrors the
// library's payload() checks; the library preview save remains authoritative.
export function normalizeCandidateData(type, data) {
  if (!FORGE_TYPES.includes(type)) fail(`Unsupported forge type ${JSON.stringify(type)}`);
  if (!record(data)) fail('Candidate data must be an object');
  try {
    switch (type) {
      case 'prop': return stagePart('prop', data);
      case 'scene': return stagePart('scene', data);
      case 'character': return stagePart('character', data);
      case 'motion': return normalizeMotion(data);
      case 'graphics': {
        const keys = Object.keys(data);
        if (keys.length !== 1 || keys[0] !== 'cues') fail('Graphics data accepts only cues');
        const cues = normalizeCues(data.cues);
        if (cues === undefined) fail('Graphics data requires cues');
        return {cues};
      }
      case 'camera': return normalizeCameraData(data);
    }
  } catch (error) {
    if (error?.message?.startsWith('Forge: ')) throw error;
    fail(messageOf(error));
  }
}

function buildData(spec) {
  switch (spec.type) {
    case 'prop': {
      const preset = spec.preset ? PROP_PRESET_TABLE[spec.preset] : undefined;
      const [x, y, z] = preset?.position ?? [640, 570, 640];
      if (spec.kind === 'vector') {
        let art = spec.art;
        if (!art) {
          const recipe = spec.preset ? findVectorPropRecipe(spec.preset) : null;
          if (!recipe) fail('Vector prop requires art or a vector preset');
          const params = resolveRecipeParams(recipe, {
            color: spec.color, palette: spec.palette, parts: spec.parts, variant: spec.variant, label: spec.label
          });
          art = normalizeVectorArt(buildRecipeArt(recipe, params));
        }
        return {
          id: spec.preset ?? 'vector-art', kind: 'vector', x, y, z, scale: spec.scale,
          ...(spec.color ? {color: spec.color} : {}), ...(spec.label ? {label: spec.label} : {}), art
        };
      }
      return {
        id: preset?.propId ?? spec.kind, kind: spec.kind, x, y, z, scale: spec.scale,
        ...(spec.color ? {color: spec.color} : {}), ...(spec.label ? {label: spec.label} : {})
      };
    }
    case 'scene': {
      const preset = spec.preset ? SCENE_PRESETS[spec.preset] : undefined;
      const props = spec.props.map((entry, index) => ({
        id: `${entry.kind}-${index + 1}`, kind: entry.kind, x: entry.x, y: entry.y, scale: entry.scale,
        ...(entry.z !== undefined ? {z: entry.z} : {}), ...(entry.color ? {color: entry.color} : {}),
        ...(entry.label ? {label: entry.label} : {})
      }));
      let backdrop = spec.backdrop;
      if (!backdrop && spec.backdropPreset) {
        const recipe = SCENE_BACKDROP_RECIPES[spec.backdropPreset];
        if (!recipe) fail(`Unknown backdrop preset ${JSON.stringify(spec.backdropPreset)}`);
        const params = resolveRecipeParams(recipe, {
          palette: spec.palette, parts: spec.parts, variant: spec.variant, label: spec.label
        }, { lighting: spec.lighting });
        backdrop = normalizeVectorArt(buildRecipeArt(recipe, params, spec.lighting));
      }
      return {
        id: preset?.sceneId ?? 'main', name: spec.name, location: spec.location,
        lighting: spec.lighting, placements: [], props,
        ...(backdrop ? {backdrop} : {}), ...(spec.backdropPreset ? {backdropPreset: spec.backdropPreset} : {})
      };
    }
    case 'character':
      return {
        id: spec.actorId, name: spec.name, ...(spec.role ? {role: spec.role} : {}),
        ...(spec.characterId ? {characterId: spec.characterId} : {}), ...(spec.hidden ? {hidden: true} : {}),
        rig: spec.rig ?? null
      };
    case 'motion':
      if (spec.source === 'gesture') {
        return generateMotion({
          id: spec.clipId, name: spec.name, gesture: spec.gesture, side: spec.side,
          intensity: spec.intensity, duration: spec.duration, loop: spec.loop
        });
      }
      return normalizeMotion({id: spec.clipId, name: spec.name, duration: spec.duration, loop: spec.loop, keys: spec.keyframes});
    case 'camera':
      return {focus: [...spec.focus], zoom: spec.zoom, shot: spec.shot};
    case 'graphics':
      return {cues: spec.cues.map(cue => ({...cue}))};
  }
  fail('Unsupported forge type');
}

function intrinsicTags(spec) {
  switch (spec.type) {
    case 'prop': {
      const preset = spec.preset ? PROP_PRESET_TABLE[spec.preset] : undefined;
      const tags = [spec.kind, ...(preset?.tags ?? [])];
      if (!preset || spec.color !== preset.color) tags.push(`color-${spec.color.slice(1)}`);
      return tags;
    }
    case 'scene': {
      const preset = spec.preset ? SCENE_PRESETS[spec.preset] : undefined;
      const tags = preset ? [...preset.tags] : [spec.location, 'location', 'set', spec.lighting];
      if (preset && spec.lighting !== preset.lighting) tags.push(spec.lighting);
      if (spec.props.length) tags.push('props');
      return tags;
    }
    case 'camera': {
      const preset = spec.preset ? CAMERA_PRESETS[spec.preset] : undefined;
      const tags = preset ? [...preset.tags] : ['framing', spec.shot];
      if (spec.focus.length) tags.push('focus');
      return tags;
    }
    case 'character': {
      const preset = spec.preset ? CHARACTER_PRESETS[spec.preset] : undefined;
      const tags = preset ? [...preset.tags] : ['character'];
      const baseRig = preset ? validateRig(structuredClone(preset.rig), 'rig') : null;
      const rigChanged = preset ? stableStringify(spec.rig) !== stableStringify(baseRig) : spec.rig !== null;
      if (rigChanged) tags.push(`rig-${rigSignature(spec.rig)}`);
      const roleChanged = preset ? (spec.role ?? null) !== (preset.role ?? null) : spec.role !== null;
      if (roleChanged) tags.push(`role-${slugify(spec.role ?? 'none', 24)}`);
      return tags;
    }
    case 'motion': {
      const tags = [spec.source === 'gesture' ? 'gesture' : 'keyframes'];
      if (spec.preset && Object.hasOwn(GESTURE_PRESETS, spec.preset)) {
        const base = GESTURE_PRESETS[spec.preset];
        tags.push(...base.tags);
        const changed = spec.gesture !== base.gesture || spec.side !== base.side || spec.intensity !== base.intensity ||
          spec.duration !== base.duration || spec.loop !== base.loop;
        if (changed) tags.push(`variant-${sha256Hex(stableStringify([spec.gesture, spec.side, spec.intensity, spec.duration, spec.loop])).slice(0, 8)}`);
      } else if (spec.preset && Object.hasOwn(KEYFRAME_PRESETS, spec.preset)) {
        const base = KEYFRAME_PRESETS[spec.preset];
        tags.push(...base.tags);
        const baseKeys = normalizeMotion({id: 'forge-template', name: base.name, duration: base.duration, loop: base.loop, keys: base.keys}).keys;
        const changed = spec.duration !== base.duration || spec.loop !== base.loop ||
          JSON.stringify(spec.keyframes) !== JSON.stringify(baseKeys);
        if (changed) tags.push(`variant-${sha256Hex(stableStringify([spec.duration, spec.loop, spec.keyframes])).slice(0, 8)}`);
      } else if (spec.source === 'gesture') {
        tags.push(spec.gesture, `side-${spec.side}`);
      }
      return tags;
    }
    case 'graphics': {
      const preset = spec.preset ? GRAPHICS_PRESETS[spec.preset] : undefined;
      if (!preset) return ['graphics', `cues-${spec.cues.length}`];
      const presetCues = validateCues(preset.cues);
      const custom = JSON.stringify(spec.cues) !== JSON.stringify(presetCues);
      return [...preset.tags, ...(custom ? ['custom-cues', `cues-${spec.cues.length}`] : [])];
    }
  }
  return [];
}
function candidateTags(spec, specHash) {
  const tags = ['forge', `forge:${spec.type}`, `forge-key:${specHash.slice(0, 16)}`, ...intrinsicTags(spec), ...spec.tags];
  return [...new Set(tags.map(tag => tag.toLowerCase()))].slice(0, 50);
}
function defaultDescription(spec) {
  return truncate(`Deterministic studio ${spec.type} generated by Asset Forge ${FORGE_VERSION}` +
    `${spec.preset ? ` from the ${spec.preset} preset` : ''} using a declarative specification.`, 4000);
}

export function normalizeSpec(input, {brief = '', type: expectedType} = {}) {
  let raw;
  if (input === undefined || input === null) raw = {};
  else if (record(input)) raw = input;
  else fail('Spec must be an object');
  if (typeof brief !== 'string') fail('Brief must be text');
  assertJson(raw);
  const type = checkType(raw, expectedType);
  let normalized;
  switch (type) {
    case 'prop': normalized = normalizePropSpec(raw, brief); break;
    case 'scene': normalized = normalizeSceneSpec(raw, brief); break;
    case 'character': normalized = normalizeCharacterSpec(raw, brief); break;
    case 'camera': normalized = normalizeCameraSpec(raw, brief); break;
    case 'motion': normalized = normalizeMotionSpec(raw, brief); break;
    case 'graphics': normalized = normalizeGraphicsSpec(raw, brief); break;
    default: fail(`Unsupported forge type ${JSON.stringify(type)}`);
  }
  const bytes = Buffer.byteLength(JSON.stringify(normalized));
  if (bytes > MAX_SPEC_BYTES) fail(`Spec is ${bytes} bytes; the limit is ${MAX_SPEC_BYTES}`, 413);
  try {
    normalizeCandidateData(type, buildData(normalized));
  } catch (error) {
    fail(error?.message?.startsWith('Forge: ') ? error.message.slice(7) : messageOf(error));
  }
  return normalized;
}

export function specHashOf(spec) {
  return sha256Hex(stableStringify(spec));
}
export function contentHash(type, data) {
  return sha256Hex(stableStringify({type, data}));
}
export function candidateIdForSpecHash(specHash, type, generatorVersion = FORGE_VERSION) {
  const digest = sha256Hex(`${generatorVersion}\n${specHash}`).slice(0, 10);
  return `forge-${type}-${digest}`;
}
export function candidateIdFor(spec, generatorVersion = FORGE_VERSION) {
  return candidateIdForSpecHash(specHashOf(spec), spec.type, generatorVersion);
}

export function generateAsset(spec, {requestId = 'unassigned', brief = ''} = {}) {
  if (!record(spec) || !FORGE_TYPES.includes(spec.type)) fail('Expected a normalized forge spec');
  const type = spec.type;
  const data = normalizeCandidateData(type, buildData(spec));
  const hash = contentHash(type, data);
  const hashKey = specHashOf(spec);
  const id = candidateIdForSpecHash(hashKey, type);
  const provenance = {
    source: 'Studio original', generator: 'asset-forge', generatorVersion: FORGE_VERSION,
    requestId: String(requestId), specHash: hashKey,
    ...(spec.preset ? {preset: spec.preset} : {}), brief: String(brief ?? '').slice(0, 200)
  };
  return {
    id, version: '1.0.0', type, name: spec.name, description: defaultDescription(spec),
    tags: candidateTags(spec, hashKey), data, dependencies: [],
    provenance, license: {...FORGE_LICENSE}, hash
  };
}

// ---------------------------------------------------------------------------
// Reuse search: exact content hash, previous forge spec tag, then name+tags.
// Deterministic tie-break: highest published version, then ID.
// ---------------------------------------------------------------------------
function compareVersions(a, b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (left[i] !== right[i]) return left[i] - right[i];
  return 0;
}
function fold(value) {
  return String(value).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}
export function findReusable(published, candidate, specHash, {reuse = true} = {}) {
  if (!reuse) return null;
  const keyTag = `forge-key:${specHash.slice(0, 16)}`;
  const name = fold(candidate.name);
  const signature = candidate.tags.filter(tag => !tag.startsWith('forge'));
  const order = (a, b) => compareVersions(b.version, a.version) || a.id.localeCompare(b.id);
  const pool = published.filter(item => item.type === candidate.type && item.status === 'published');
  const byHash = pool.filter(item => item.hash === candidate.hash).sort(order);
  if (byHash.length) return {matchedBy: 'hash', item: byHash[0]};
  const byTag = pool.filter(item => Array.isArray(item.tags) && item.tags.includes(keyTag)).sort(order);
  if (byTag.length) return {matchedBy: 'tag', item: byTag[0]};
  if (signature.length) {
    const byName = pool.filter(item => fold(item.name) === name && signature.every(tag => (item.tags ?? []).includes(tag))).sort(order);
    if (byName.length) return {matchedBy: 'name', item: byName[0]};
  }
  return null;
}
export function forgeKeyTag(specHash) {
  return `forge-key:${specHash.slice(0, 16)}`;
}
