// Procedural vector scenery for the conversational Director release.
//
// createBackdrop() composes original declarative artwork (lib/vector-art.mjs)
// for arbitrary scene descriptions: spaceship bridge, moon/space outpost,
// courtroom, press conference room, library, restaurant, street, real-estate
// office and a generic interior/exterior set. Everything is plain JSON (shapes,
// gradients, text and declarative animation) — no eval, no SVG DOM, no external
// URLs. Every result passes normalizeVectorArt / inspectVectorArt (text
// contrast is repaired declaratively when needed) and is deterministic for a
// given seed.
//
// Ownership: conv-cast-art. See docs/conversation-cast-art.md.

import {
  normalizeVectorArt, inspectVectorArt, repairVectorArt, drawVectorBackdrop,
  VECTOR_LIMITS
} from './vector-art.mjs';
import {propKinds, locations} from './scenery-vocabulary.mjs';
import {findVectorPropRecipe, resolveRecipeParams, buildRecipeArt} from './vector-recipes.mjs';
import {artKindFromText} from './hero-props.mjs';

// ---------------------------------------------------------------------------
// Tiny declarative DSL (same idea as lib/vector-recipes.mjs)
// ---------------------------------------------------------------------------
const R = (x, y, w, h, fill, extra = {}) => ({kind: 'rect', x, y, w, h, ...(fill !== undefined ? {fill} : {}), ...extra});
const RR = (x, y, w, h, rx, fill, extra = {}) => ({kind: 'roundRect', x, y, w, h, rx, ry: rx, ...(fill !== undefined ? {fill} : {}), ...extra});
const C = (cx, cy, r, fill, extra = {}) => ({kind: 'circle', cx, cy, r, ...(fill !== undefined ? {fill} : {}), ...extra});
const E = (cx, cy, rx, ry, fill, extra = {}) => ({kind: 'ellipse', cx, cy, rx, ry, ...(fill !== undefined ? {fill} : {}), ...extra});
const PG = (points, fill, extra = {}) => ({kind: 'polygon', points, ...(fill !== undefined ? {fill} : {}), ...extra});
const PL = (points, stroke, strokeWidth, extra = {}) => ({kind: 'polyline', points, ...(stroke ? {stroke, strokeWidth} : {}), ...extra});
const P = (d, fill, extra = {}) => ({kind: 'path', d, ...(fill !== undefined ? {fill} : {}), ...extra});
const T = (text, x, y, size, fill, extra = {}) => ({kind: 'text', text: cleanText(text), x, y, size, fill, weight: 'bold', ...extra});
const G = (items, extra = {}) => ({kind: 'group', items, ...extra});

export const BACKDROP_WIDTH = 1280;
export const BACKDROP_HEIGHT = 720;
const HEX6 = /^#[0-9a-f]{6}$/i;
const HEX_ANY = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function cleanText(value) {
  const s = String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return (s || 'SIGN').slice(0, 60);
}
function hex6(value) {
  if (typeof value !== 'string' || !HEX_ANY.test(value.trim())) return null;
  let d = value.trim().toLowerCase().slice(1);
  if (d.length === 3) d = d.split('').map(c => c + c).join('');
  if (d.length === 8) d = d.slice(0, 6);
  return '#' + d;
}
function hexToRgb(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r, g, b) {
  const h = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
function mix(a, b, t) {
  const [ar, ag, ab] = hexToRgb(a), [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
}
function alpha(color, a) { return hex6(color) + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0'); }
const lin = (x1, y1, x2, y2, stops) => ({type: 'linear', x1, y1, x2, y2, stops: stops.map(([at, color]) => ({at, color}))});
const rad = (cx, cy, r, stops) => ({type: 'radial', cx, cy, r, stops: stops.map(([at, color]) => ({at, color}))});

function seededRng(seed) {
  let state = 2166136261 >>> 0;
  const text = String(seed ?? 'seed');
  for (let i = 0; i < text.length; i++) { state ^= text.charCodeAt(i); state = Math.imul(state, 16777619) >>> 0; }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function round(v, digits = 1) { const f = 10 ** digits; return Math.round(v * f) / f; }

// ---------------------------------------------------------------------------
// Era, palette and lighting grading
// ---------------------------------------------------------------------------
const ERA_REMAP = {
  retro70s: {accent: '#e07a2f', accent2: '#f2b544', glow: '#ffd27a', screen: '#221a10', screenText: '#ffb347'},
  eighties: {accent: '#ff3ea5', accent2: '#2de2e6', glow: '#ff7ad1', screen: '#160b2e', screenText: '#6ffcff'},
  futuristic: {accent: '#2fe4ff', accent2: '#8f7dff', glow: '#7df9ff', screen: '#041a22', screenText: '#8efff2'},
  historic: {accent: '#c9982f', accent2: '#8a3b2a', glow: '#ffd98a', screen: '#1d1a12', screenText: '#f4d58d'}
};
const GRADE_KEYS = new Set([
  'skyTop', 'skyBot', 'wall', 'wallHi', 'wallLo', 'floor', 'floorHi', 'floorLo', 'trim', 'trimHi', 'panel', 'panelHi', 'panelLo',
  'frame', 'frameHi', 'frameLo', 'wood', 'woodHi', 'woodLo', 'metal', 'metalHi', 'metalLo', 'shelf', 'shelfHi', 'desk', 'deskHi',
  'cabinet', 'cabinetHi', 'roof', 'cityA', 'cityB', 'hill', 'ground', 'groundHi', 'groundLo', 'crater', 'craterLo', 'rock', 'rockHi',
  'curtain', 'curtainHi', 'drape', 'drapeHi', 'counter', 'counterHi', 'chair', 'seat', 'stone', 'stoneHi', 'bench', 'rail', 'path',
  'rug', 'rugHi', 'tile', 'tileAlt', 'awning', 'awningA', 'awningAlt', 'wainscot', 'wainscotHi', 'solar', 'solarHi', 'base', 'baseHi',
  'baseLo', 'appliance', 'applianceHi', 'cushion', 'sidewalk', 'sidewalkHi', 'podium', 'podiumHi', 'podiumLo', 'planter'
]);
const ERA_WORDS = {
  retro70s: /(1970|seventies|\b70s\b|retro|vintage|disco|old[- ]school|classic era)/,
  eighties: /(1980|eighties|\b80s\b|synthwave|neon)/,
  futuristic: /(futuristic|cyberpunk|\bcyber\b|year 2\d{3}|23\d\d|24\d\d|25\d\d|far future)/,
  historic: /(victorian|medieval|ancient|19[0-5]\d|noir|period piece|black and white|black-and-white)/
};

export function parseLighting(value, fallback = 'day') {
  const v = String(value ?? '').toLowerCase();
  if (/night|midnight|dark|dim|late/.test(v)) return 'night';
  if (/dusk|sunset|evening|twilight|golden|dawn|sunrise/.test(v)) return 'dusk';
  if (/day|morning|afternoon|noon|bright|sunny/.test(v)) return 'day';
  return fallback;
}
export function detectEra(...texts) {
  const text = texts.filter(Boolean).join(' ').toLowerCase();
  for (const key of ['eighties', 'retro70s', 'historic', 'futuristic']) if (ERA_WORDS[key].test(text)) return key;
  return 'modern';
}

function applyOverrides(roles, palette) {
  if (!palette) return;
  if (Array.isArray(palette)) {
    const order = ['accent', 'accent2', 'glow', 'screenText', 'wall', 'skyTop', 'floor', 'trim'];
    palette.forEach((value, i) => { const c = hex6(value); if (c && order[i] && Object.hasOwn(roles, order[i])) roles[order[i]] = c; });
    return;
  }
  if (typeof palette !== 'object') return;
  const aliases = {primary: 'accent', secondary: 'accent2', accentColor: 'accent', highlight: 'accent2'};
  for (const [rawKey, value] of Object.entries(palette)) {
    const c = hex6(value); if (!c) continue;
    let key = rawKey;
    if (!Object.hasOwn(roles, key) && !Object.hasOwn(roles, aliases[key] ?? '')) {
      if (key === 'background' || key === 'bg') key = Object.hasOwn(roles, 'wall') ? 'wall' : 'skyTop';
      else if (key === 'floorColor') key = 'floor';
    }
    if (aliases[key] && Object.hasOwn(roles, aliases[key])) key = aliases[key];
    if (Object.hasOwn(roles, key)) roles[key] = c;
  }
}

function gradeRoles(baseRoles, {lighting = 'day', era = 'modern', palette} = {}) {
  const out = {...baseRoles};
  for (const key of Object.keys(out)) {
    const value = out[key];
    if (typeof value !== 'string' || !HEX6.test(value)) continue;
    if (lighting === 'night') {
      if (key.startsWith('win') || key === 'lamp') out[key] = mix(value, '#ffe29a', 0.55);
      else if (key === 'skyTop') out[key] = mix(value, '#070d1e', 0.64);
      else if (key === 'skyBot') out[key] = mix(value, '#12213f', 0.5);
      else if (GRADE_KEYS.has(key)) out[key] = mix(value, '#0a1226', 0.58);
    } else if (lighting === 'dusk') {
      if (key.startsWith('win') || key === 'lamp') out[key] = mix(value, '#ffd08a', 0.4);
      else if (key === 'skyTop') out[key] = mix(value, '#43356f', 0.5);
      else if (key === 'skyBot') out[key] = mix(value, '#f29a62', 0.55);
      else if (GRADE_KEYS.has(key)) out[key] = mix(value, '#e8946a', 0.16);
    }
  }
  const remap = ERA_REMAP[era];
  if (remap) for (const [k, v] of Object.entries(remap)) if (Object.hasOwn(out, k)) out[k] = v;
  applyOverrides(out, palette);
  return out;
}

// ---------------------------------------------------------------------------
// Set classification (generic keyword heuristics)
// ---------------------------------------------------------------------------
const SET_RULES = [
  ['railway', /railway station|train station|railway platform|station platform|\brailway\b/],
  ['mining-town', /abandoned (?:mining )?town|mining town|ghost town/],
  ['submarine', /submarine|pressure hull|sonar room/],
  ['observatory', /observatory|telescope dome|starfield/],
  ['town-hall', /town[- ]hall|debate stage|council chamber|civic hall/],
  ['detective-office', /detective(?:'s)? office|private eye office|noir office/],
  ['dining-room', /dining room|restaurant dining/],
  ['spacecraft', /spacecraft interior|spaceship interior|ship interior|bridge interior/],
  ['orbit', /orbital planet|planet exterior|second earth|orbit exterior/],
  ['archive', /historical archive|town archive|records office|municipal archive/],
  ['courtroom', /court\s*room|court\s*house|courthouse|\btrial\b|\btribunal\b|hearing room|\bjury\b|judge'?s? bench|\bjudicial\b/],
  ['press', /press (?:conference|room|briefing|gaggle|corps|center)|news (?:conference|briefing)|media (?:briefing|room|conference)|briefing room|\bpresser\b/],
  ['library', /\blibrary\b|reading room|bookshop|book store|bookstore|\barchive\b|rare books|periodicals|athenaeum|\bstacks\b/],
  ['restaurant', /restaurant|\bdiner\b|bistro|brasserie|\bcafe\b|caf\u00e9|coffee shop|tavern|\bpub\b|eatery|pizzeria|steakhouse|noodle bar|\bramen\b|bakery/],
  ['spaceship', /spaceship|starship|space ship|star ship|spacecraft|space station|orbital station|starship bridge|\bcockpit\b|flight deck|command deck|mission control|\brocket\b|\bshuttle\b|space cruiser|\bcruiser\b|ship'?s? bridge|\bbridge\b of (?:the )?(?:ship|vessel)/],
  ['office', /real estate|real-estate|realtor|realty|property (?:office|listing)|listing office|open house|\boffice\b|boardroom|conference room|cubicle|newsroom|\bstartup\b|\bheadquarters\b|\bworkplace\b/],
  ['spacecraft', /retro[- ]sci-?fi(?:\s+lab)?|observatory|retro_scifi_lab/],
  ['moon', /\bmoon\b|lunar|\bmars\b|martian|planet(?:ary)? surface|\bplanet\b|asteroid|\bcrater\b|outer space|deep space|in space|space(?:walk|port| outpost| colony| station)|\bspace\b|starfield|galaxy|nebula|satellite/],
  ['street', /\bstreet\b|sidewalk|\balley\b|downtown|\bcity\b|town square|\bpark\b|\boutdoor|exterior|\broad\b|avenue|boulevard|storefront|marketplace|\bmarket\b|garden|forest|woods|countryside|beach|desert|mountain|\bcampus\b|\bplaza\b|village/]
];
const INTERIOR_VARIANTS = [
  ['kitchen', /kitchen|cooking|\bchef\b|galley|pantry/],
  ['cafe', /\bcafe\b|caf\u00e9|coffee shop|espresso|barista/],
  ['classroom', /classroom|school|lecture|lesson|chalkboard/],
  ['studio', /\bstudio\b|broadcast|recording|podcast|soundstage/],
  ['apartment', /apartment|living room|\bflat\b|\bhome\b|bedroom|lounge/],
  ['banquet', /banquet|ballroom|reception|gala|wedding|dance hall/]
];

export function detectBackdropSet({description = '', location = ''} = {}) {
  const loc = String(location ?? '').trim().toLowerCase();
  // An explicit non-studio stage location wins over genre keywords in the
  // description (e.g. a sci-fi "apartment" or "classroom" scene should not all
  // collapse to the moon backdrop simply because the brief mentions space).
  const explicitLocationSet = {
    library: ['library', 'default'], restaurant: ['restaurant', 'default'],
    cafe: ['interior', 'cafe'], kitchen: ['interior', 'kitchen'], classroom: ['interior', 'classroom'],
    apartment: ['interior', 'apartment'], banquet: ['interior', 'banquet'],
    street: ['street', /park|garden|forest|woods|campus/.test(`${description} ${location}`.toLowerCase()) ? 'park' : 'street'],
    'dining-room': ['dining-room', 'default'], railway: ['railway', 'default'],
    'mining-town': ['mining-town', 'default'], archive: ['archive', 'default'],
    'town-hall': ['town-hall', 'default'], spacecraft: ['spacecraft', 'default'],
    orbit: ['orbit', 'default'],     'detective-office': ['detective-office', 'default'],
    train_station: ['railway', 'default'], railway_platform: ['railway', 'default'],
    mining_town: ['mining-town', 'default'], abandoned_town: ['mining-town', 'default'],
    town_hall: ['town-hall', 'default'], debate_stage: ['town-hall', 'default'],
    retro_scifi_lab: ['spacecraft', 'default'], observatory: ['spacecraft', 'default'],
    submarine: ['submarine', 'default'], submarine_interior: ['submarine', 'default'],
  }[loc];
  if (explicitLocationSet) return { set: explicitLocationSet[0], variant: explicitLocationSet[1] };
  const text = `${description ?? ''} ${location ?? ''}`.toLowerCase();
  const streetish = /street|sidewalk|storefront|downtown|\balley\b|boulevard|avenue|city block|marketplace|plaza|boardwalk|shopfront/.test(text);
  const interiorish = /\b(cozy|interior|living room|sitting room|parlou?r|apartment|bedroom|lounge|indoor room|inside the room)\b/.test(text)
    && !/\b(street|sidewalk|storefront|boardwalk|shopfront|downtown)\b/.test(text);
  if (interiorish) {
    for (const [variant, re] of INTERIOR_VARIANTS) if (re.test(text)) return {set: 'interior', variant};
    return {set: 'interior', variant: /cozy|living room|sitting room|parlou?r|lounge/.test(text) ? 'apartment' : 'generic'};
  }
  for (const [set, re] of SET_RULES) {
    if (re.test(text)) {
      // A cafe or bookshop on a street is part of the street set, not the
      // interior set; a named library/restaurant still wins over street words.
      if (set === 'library' && streetish && !/library|reading room|archive|rare books|\bstacks\b/.test(text)) continue;
      if (set === 'restaurant' && streetish && !/restaurant|\bdiner\b|bistro|tavern|\bpub\b|eatery|steakhouse/.test(text)) continue;
      let variant = 'default';
      if (set === 'street') variant = /park|garden|forest|woods|campus/.test(text) ? 'park' : (/market|plaza|storefront|village/.test(text) ? 'market' : 'street');
      if (set === 'moon') variant = /space station|orbital|satellite/.test(text) ? 'station' : 'surface';
      return {set, variant};
    }
  }
  for (const [variant, re] of INTERIOR_VARIANTS) if (re.test(text)) return {set: 'interior', variant};
  return {set: 'interior', variant: 'generic'};
}

// ---------------------------------------------------------------------------
// Base role palettes
// ---------------------------------------------------------------------------
const PALETTES = {
  spaceship: {
    skyTop: '#050b1c', skyBot: '#12305a', star: '#eaf6ff', planetA: '#4fb3d9', planetB: '#2a6f97', moon: '#ffe9b0',
    wall: '#16253d', wallHi: '#22395c', wallLo: '#0b1628', floor: '#0d1729', floorHi: '#1c2e4a', floorLo: '#060d18', panel: '#1b2c47',
    panelHi: '#2b4569', panelLo: '#101c30', trim: '#3a587f', metal: '#5d7ea3', accent: '#37d6e0', accent2: '#f2a541',
    glow: '#7df3ff', screen: '#061320', screenText: '#8ef7e8', ink: '#08111d', text: '#fff3cc',
    red: '#ff6b5e', green: '#5be3a1', amber: '#ffd166'
  },
  moon: {
    skyTop: '#040817', skyBot: '#12203f', star: '#eaf6ff', planetA: '#5bc0eb', planetB: '#2a6f97', planetC: '#6dbf67',
    moon: '#f2e9c9', ground: '#8a8fa3', groundHi: '#b9bfd1', groundLo: '#4a5068', crater: '#6a7088', craterLo: '#3a3f55',
    rock: '#6f7690', rockHi: '#9aa3bd', base: '#d9dee8', baseHi: '#f4f6fa', baseLo: '#9aa5b8', winA: '#ffd980',
    winB: '#ffd980', solar: '#3b6ea5', solarHi: '#5d93c9', accent: '#37d6e0', accent2: '#f2a541', glow: '#7df3ff',
    screen: '#061320', screenText: '#8ef7e8', ink: '#0b1020', text: '#fff3cc', red: '#ff6b5e', flag: '#e2574c'
  },
  courtroom: {
    wall: '#6b4a32', wallHi: '#8a6242', wallLo: '#4a3222', panel: '#5a3b28', panelHi: '#7a5336', panelLo: '#3a2518',
    wood: '#8b5e3c', woodHi: '#b07d50', woodLo: '#5e3d27', woodDeep: '#3a2518', trim: '#d9a441', trimHi: '#f5d27a',
    floor: '#4a3224', floorHi: '#6b4a32', floorLo: '#2a1c14', carpet: '#7a2e2e', carpetHi: '#9c4141',
    curtain: '#7a2e35', curtainHi: '#9e4750', paper: '#f4e3c1', ink: '#1a120c', text: '#fff3cc', textDark: '#2a1810',
    sealA: '#1f4e5f', glow: '#ffe6a8', lamp: '#ffe6a8', winA: '#ffd980', winB: '#ffd980', red: '#b23a3a', blue: '#2f4f7f',
    accent: '#d9a441', accent2: '#b23a3a', screen: '#1b2a22', screenText: '#f4d58d'
  },
  press: {
    wall: '#22405c', wallHi: '#2f5678', wallLo: '#152b40', drape: '#1b3550', drapeHi: '#28496b', panel: '#2a4f72',
    panelHi: '#3b6a94', panelLo: '#1a3650', trim: '#d9a441', metal: '#9fb3c8', dark: '#0e1c2b', floor: '#1a2c3e',
    floorHi: '#27415a', floorLo: '#0e1a28', podium: '#3a2a22', podiumHi: '#5a4034', podiumLo: '#241812',
    emblemA: '#f4e3c1', emblemB: '#d9a441', sealA: '#1f4e5f', accent: '#e2b33c', accent2: '#3fa7d6', glow: '#ffe9a6',
    lamp: '#fff1c4', flash: '#ffffff', seat: '#22384f', ink: '#0b1420', text: '#fff3cc', screen: '#0b1a2a', screenText: '#8ef0e0', red: '#ff6b5e'
  },
  library: {
    wall: '#6f4f37', wallHi: '#8f6a4a', wallLo: '#4a3324', wood: '#5b3b26', woodHi: '#7d5436', woodLo: '#3a2518',
    shelf: '#4a2f1e', shelfHi: '#6b472e', floor: '#4d3324', floorHi: '#6e4a32', floorLo: '#2c1c12', rug: '#8a2f2f',
    rugHi: '#b04646', spineA: '#c0392b', spineB: '#2e6f8f', spineC: '#d9a441', page: '#f4e8cf', curtain: '#7a2e35',
    curtainHi: '#9e4750', lamp: '#ffe6a8', lampShade: '#2e6b4f', lampBase: '#d9a441', glow: '#ffe6a8', winA: '#ffd980',
    winB: '#ffd980', skyTop: '#1a2c4e', skyBot: '#3c5a86', moon: '#f5efd8', star: '#eaf6ff', sign: '#2a1c12', trim: '#d9a441',
    ink: '#1b120c', text: '#fff3cc', accent: '#d9a441', accent2: '#2e6f8f', screen: '#101c18', screenText: '#f4d58d'
  },
  restaurant: {
    wall: '#7a4a3a', wallHi: '#9c6650', wallLo: '#4e2c22', wainscot: '#3e2a22', wainscotHi: '#5a3e32', floor: '#5b3a2a',
    floorHi: '#7e5440', floorLo: '#3a2418', counter: '#6b4228', counterHi: '#8d5c3a', metal: '#c8d3da', table: '#8b3a3a',
    tableHi: '#b04f4f', cloth: '#f4e8d0', chair: '#3a2a22', bottleA: '#4f7d63', bottleB: '#d9a441', bottleC: '#c0392b',
    windowSkyTop: '#1a2c4e', windowSkyBot: '#f29a62', winA: '#ffd980', winB: '#ffcf8a', lamp: '#ffd980', lampShade: '#c0392b',
    glow: '#ffe0a0', neon: '#ff7a8a', sign: '#1e1512', accent: '#e2b33c', accent2: '#c0392b', screen: '#101c18',
    screenText: '#ffb347', ink: '#1b120c', text: '#fff3cc', plant: '#3f7a52', plantHi: '#5aa36c', pot: '#b5653f', trim: '#d9a441'
  },
  street: {
    skyTop: '#3f7fc4', skyBot: '#cfe6f7', sun: '#fff6d8', glow: '#fff0b3', cloud: '#ffffff', star: '#eaf6ff', moon: '#f5efd8',
    cityA: '#51627a', cityB: '#3e4c62', winA: '#ffd980', winB: '#ffe6a3', b1: '#b64a3c', b2: '#3f6f8f', b3: '#d9a441',
    b4: '#4f7d63', awningA: '#c0392b', awningB: '#2e6f8f', awningC: '#d9a441', door: '#4a2f22', trim: '#f4e3c1',
    signPlate: '#1f3348', signInk: '#fff3cc', road: '#4a5566', roadLine: '#e9e2c8', sidewalk: '#b9b3a4', sidewalkHi: '#d8d2c2',
    pole: '#2a3442', lamp: '#ffe6a3', trunk: '#5b3a2e', leaf: '#2f6b58', leafHi: '#3f8a6c', leafLo: '#245448', hedge: '#3f7a52',
    ink: '#14202d', text: '#fff3cc', accent: '#e2b33c', accent2: '#3fa7d6', screen: '#101c2c', screenText: '#8ef0e0',
    ground: '#5a8f5e', groundHi: '#74ad75', path: '#d9c7a8'
  },
  office: {
    wall: '#d9cdb8', wallHi: '#efe5d2', wallLo: '#b3a48c', wainscot: '#3f6a6a', wainscotHi: '#538585', floor: '#8a6a4a',
    floorHi: '#b08a62', floorLo: '#5e4630', trim: '#f4ede0', wood: '#7a5236', woodHi: '#a1734e', woodLo: '#4e3320',
    metal: '#9fb3c8', metalHi: '#d7e2ec', dark: '#1a2430', skyTop: '#2a4f7a', skyBot: '#8fb8d9', cityA: '#3f5878',
    cityB: '#55708f', winA: '#ffd980', winB: '#ffe6a3', screen: '#0f2233', screenText: '#8ef0e0', paper: '#f7f2e6',
    paperLine: '#a8a095', accent: '#2f8f8a', accent2: '#e2903c', glow: '#ffe9a6', lamp: '#ffe9a6', plant: '#3f7a52',
    plantHi: '#5aa36c', pot: '#b5653f', hero: '#d64545', ink: '#1b2430', text: '#fff3cc', glass: '#bfe0ef', sun: '#fff0b3'
  },
  interior: {
    wall: '#c9b79a', wallHi: '#e3d5bd', wallLo: '#9e8b70', wainscot: '#6b4a37', wainscotHi: '#8a644c', floor: '#8a6a4a',
    floorHi: '#b08a62', floorLo: '#5e4630', trim: '#f4ede0', wood: '#7a5236', woodHi: '#a1734e', woodLo: '#4e3320',
    metal: '#9fb3c8', dark: '#1a2430', skyTop: '#2a4f7a', skyBot: '#a9cbe6', sun: '#fff0b3', cloud: '#ffffff',
    winA: '#ffd980', winB: '#ffe6a3', curtain: '#9c4a48', curtainHi: '#c06662', screen: '#122430', screenText: '#9ff0dd',
    accent: '#c0663a', accent2: '#3f7a8a', glow: '#ffe6a8', lampShade: '#2e6b4f', lampBase: '#d9a441', lamp: '#ffe6a8',
    plant: '#3f7a52', plantHi: '#5aa36c', pot: '#b5653f', paper: '#f7f2e6', paperLine: '#a8a095', rug: '#8a2f2f',
    rugHi: '#b04646', cushion: '#3f6a8a', cushionHi: '#5a86a8', appliance: '#d7dde2', applianceHi: '#eef3f6',
    ink: '#1b120c', text: '#fff3cc', textDark: '#1b120c', red: '#d64545', seat: '#7a5a3a', chalk: '#2e4a3a', chalkLine: '#dfe9dc', steam: '#ffffff'
  }
};
PALETTES['dining-room'] = PALETTES.restaurant;
PALETTES.railway = PALETTES.street;
PALETTES['mining-town'] = PALETTES.street;
PALETTES.archive = PALETTES.library;
PALETTES['town-hall'] = PALETTES.press;
PALETTES.spacecraft = PALETTES.spaceship;
PALETTES.orbit = PALETTES.moon;
PALETTES['detective-office'] = PALETTES.office;

// ---------------------------------------------------------------------------
// Reusable scenery fragments
// ---------------------------------------------------------------------------
function plateLabel(it, text, cx, y, size, plateFill, textFill, {w, h = 36, rx = 8, font = 'serif', stroke} = {}) {
  const label = cleanText(text).toUpperCase().slice(0, 32);
  const width = w ?? Math.max(80, Math.round(label.length * size * 0.62 + 32));
  it.push(RR(round(cx - width / 2), y, width, h, rx, plateFill, stroke ? {stroke, strokeWidth: 3} : {}));
  it.push(T(label, cx, round(y + h * 0.68), size, textFill, {align: 'center', font, maxWidth: width - 16}));
}

function floorLamp(it, x, y, p, {phase = 0.2} = {}) {
  it.push(E(x, y, 34, 9, p.dark, {opacity: 0.35}));
  it.push(R(x - 4, y - 150, 8, 150, p.lampBase));
  it.push(PG([[x - 34, y - 150], [x + 34, y - 150], [x + 22, y - 190], [x - 22, y - 190]], p.lampShade, {stroke: p.dark, strokeWidth: 3}));
  it.push(C(x, y - 148, 86, rad(x, y - 148, 86, [[0, alpha(p.glow, 0.5)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.35, amplitude: 6, phase}}));
}

function pottedPlant(it, x, y, p, {scale = 1, phase = 0.15} = {}) {
  const s = scale;
  it.push(PG([[x - 26 * s, y - 44 * s], [x + 26 * s, y - 44 * s], [x + 18 * s, y], [x - 18 * s, y]], p.pot, {stroke: p.ink, strokeWidth: 3}));
  it.push(G([
    E(x, y - 74 * s, 16 * s, 36 * s, p.plant, {transform: {rotate: -10}}),
    E(x - 26 * s, y - 64 * s, 14 * s, 32 * s, p.plantHi, {transform: {rotate: -38}}),
    E(x + 26 * s, y - 64 * s, 14 * s, 32 * s, p.plant, {transform: {rotate: 36}}),
    E(x + 4 * s, y - 104 * s, 13 * s, 30 * s, p.plantHi, {transform: {rotate: 8}})
  ], {anim: {type: 'sway', speed: 0.3, amplitude: 1.6, phase}}));
}

function windowUnit(it, x, y, w, h, p, {curtain = true, sun = true, frame = null} = {}) {
  const f = frame ?? p.woodHi;
  it.push(RR(x - 12, y - 12, w + 24, h + 24, 10, f, {stroke: p.woodLo, strokeWidth: 5}));
  it.push(RR(x, y, w, h, 5, lin(x, y, x, y + h, [[0, p.skyTop], [1, p.skyBot]])));
  if (sun) it.push(C(x + w * 0.76, y + h * 0.26, Math.min(w, h) * 0.11, p.sun, {anim: {type: 'pulse', speed: 0.25, amplitude: 4, phase: 0.1}}));
  it.push(E(x + w * 0.3, y + h * 0.34, w * 0.16, h * 0.06, p.cloud, {opacity: 0.85, anim: {type: 'float', speed: 0.2, amplitude: 5, phase: 0.2}}));
  it.push(R(x + w / 2 - 3, y, 6, h, f));
  it.push(R(x, y + h * 0.52, w, 5, f));
  if (curtain) {
    it.push(R(x - 30, y - 26, w + 60, 8, p.woodLo));
    it.push(PG([[x - 30, y - 18], [x + 16, y - 18], [x + 2, y + h + 16], [x - 44, y + h + 30]], p.curtain, {stroke: p.woodLo, strokeWidth: 3}));
    it.push(PG([[x + w + 30, y - 18], [x + w - 16, y - 18], [x + w - 2, y + h + 16], [x + w + 44, y + h + 30]], p.curtainHi, {stroke: p.woodLo, strokeWidth: 3}));
  }
}

function framedArt(it, x, y, w, h, p, kind = 0) {
  it.push(RR(x, y, w, h, 6, p.woodLo, {stroke: p.woodHi, strokeWidth: 6}));
  it.push(R(x + 10, y + 10, w - 20, h - 20, p.paper));
  if (kind % 3 === 0) it.push(C(x + w / 2, y + h / 2, Math.min(w, h) * 0.24, p.accent2));
  else if (kind % 3 === 1) it.push(PG([[x + 16, y + h - 16], [x + w / 2, y + 18], [x + w - 16, y + h - 16]], p.accent));
  else it.push(E(x + w / 2, y + h / 2, w * 0.3, h * 0.16, p.plant, {transform: {rotate: -14}}));
}

// ---------------------------------------------------------------------------
// Set builders. Each returns an array of raw items on a 1280x720 canvas.
// ---------------------------------------------------------------------------
function buildSpaceship(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.55, p.wall], [1, p.wallLo]])));
  it.push(PG([[0, 0], [1280, 0], [1120, 96], [160, 96]], p.wallLo));
  it.push(RR(120, 84, 1040, 22, 11, p.panelLo, {stroke: p.trim, strokeWidth: 3}));
  for (let i = 0; i < 5; i++) it.push(RR(250 + i * 170, 88, 70, 14, 7, i % 2 ? p.accent : p.panelHi,
    {opacity: 0.9, ...(i % 2 ? {anim: {type: 'flicker', speed: 0.6 + i * 0.1, amplitude: 12, phase: i * 0.17}} : {})}));
  // Main viewscreen
  const sx = 330, sy = 120, sw = 620, sh = 290;
  it.push(RR(sx - 16, sy - 16, sw + 32, sh + 32, 22, p.panel, {stroke: p.trim, strokeWidth: 5}));
  it.push(RR(sx, sy, sw, sh, 14, lin(sx, sy, sx, sy + sh, [[0, p.skyTop], [0.62, p.skyBot], [1, p.skyTop]])));
  for (let i = 0; i < 12; i++) {
    const x = round(sx + 24 + rng() * (sw - 48)), y = round(sy + 18 + rng() * (sh * 0.62)), r = round(1.4 + rng() * 2.2, 2);
    it.push(C(x, y, r, p.star, {anim: {type: 'blink', speed: round(0.3 + rng() * 0.7, 2), phase: round(rng(), 2)}}));
  }
  const pcx = sx + sw - 128, pcy = sy + sh - 112;
  it.push(C(pcx, pcy, 128, rad(pcx, pcy, 128, [[0, alpha(p.glow, 0.36)], [1, alpha(p.glow, 0)]])));
  it.push(C(pcx, pcy, 72, lin(pcx - 60, pcy - 70, pcx + 60, pcy + 70, [[0, p.planetA], [1, p.planetB]])));
  it.push(E(pcx, pcy, 72, 17, p.panelLo, {opacity: 0.35, transform: {rotate: -14}}));
  it.push(E(pcx, pcy, 108, 26, 'none', {stroke: p.accent, strokeWidth: 4, opacity: 0.7, transform: {rotate: -14}}));
  for (let i = 0; i < 3; i++) it.push(R(sx + 8, sy + 24 + i * 26, sw - 16, 3, p.accent, {opacity: 0.16}));
  it.push(RR(sx + sw - 200, sy + sh - 46, 184, 30, 8, p.screen, {stroke: p.metal, strokeWidth: 2}));
  it.push(T('ORBITAL NAV', sx + sw - 108, sy + sh - 25, 15, p.screenText, {align: 'center', font: 'mono', maxWidth: 168}));
  // Side consoles
  for (const side of [0, 1]) {
    const flip = side === 1;
    it.push(PG(flip ? [[1280, 330], [1280, 640], [1040, 610], [1010, 380]] : [[0, 330], [0, 640], [240, 610], [270, 380]], p.panel, {stroke: p.trim, strokeWidth: 3}));
    it.push(PG(flip ? [[1280, 360], [1280, 420], [1030, 440], [1060, 380]] : [[0, 360], [0, 420], [250, 440], [220, 380]], p.panelHi));
    for (let i = 0; i < 3; i++) {
      const cx = flip ? 1240 - i * 34 : 40 + i * 34;
      it.push(C(cx, 470 + (i % 2) * 26, 9, [p.amber, p.red, p.green][i], {anim: {type: i === 1 ? 'flicker' : 'blink', speed: 0.5 + i * 0.3, amplitude: 10, phase: i * 0.25}}));
    }
    it.push(RR(flip ? 1150 : 40, 540, 90, 12, 6, p.accent, {opacity: 0.85}));
    it.push(RR(flip ? 1150 : 40, 562, 60, 10, 5, p.accent2, {opacity: 0.8}));
    for (let i = 0; i < 3; i++) it.push(RR(flip ? 1168 : 46, 592 + i * 12, 50 - i * 10, 6, 3, p.metal, {opacity: 0.55}));
  }
  // Floor
  it.push(R(0, 600, 1280, 120, lin(0, 600, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  it.push(PG([[240, 720], [1040, 720], [920, 620], [360, 620]], p.floor, {opacity: 0.9}));
  // Center console
  it.push(RR(440, 560, 400, 70, 16, p.panel, {stroke: p.trim, strokeWidth: 4}));
  it.push(RR(456, 548, 368, 18, 9, p.accent, {opacity: 0.75, anim: {type: 'pulse', speed: 0.4, amplitude: 5, phase: 0.1}}));
  it.push(RR(478, 500, 120, 52, 8, p.screen, {stroke: p.metal, strokeWidth: 4}));
  it.push(T('SHIELDS 98%', 538, 532, 14, p.screenText, {align: 'center', font: 'mono', maxWidth: 104}));
  it.push(RR(682, 500, 120, 52, 8, p.screen, {stroke: p.metal, strokeWidth: 4}));
  it.push(T('COURSE SET', 742, 532, 14, p.screenText, {align: 'center', font: 'mono', maxWidth: 104}));
  for (let i = 0; i < 4; i++) it.push(E(400 + i * 160, 668, 44, 8, p.glow, {opacity: 0.5, anim: {type: 'pulse', speed: 0.5, amplitude: 8, phase: i * 0.25}}));
  void ctx; void p.winA;
  return it;
}

function buildMoon(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 520, [[0, p.skyTop], [0.7, p.skyBot], [1, p.skyTop]])));
  for (let i = 0; i < 14; i++) {
    it.push(C(round(20 + rng() * 1240), round(16 + rng() * 330), round(1.3 + rng() * 2.2, 2), p.star,
      {anim: {type: 'blink', speed: round(0.3 + rng() * 0.6, 2), phase: round(rng(), 2)}}));
  }
  it.push(C(1010, 150, 170, rad(1010, 150, 170, [[0, alpha(p.accent, 0.32)], [1, alpha(p.accent, 0)]])));
  it.push(C(1010, 150, 84, lin(950, 80, 1070, 220, [[0, p.planetA], [1, p.planetB]])));
  it.push(E(978, 128, 34, 20, p.planetC, {opacity: 0.85, transform: {rotate: -20}}));
  it.push(E(1040, 176, 26, 14, p.planetC, {opacity: 0.7, transform: {rotate: 18}}));
  it.push(E(1022, 100, 22, 9, p.star, {opacity: 0.5, transform: {rotate: -24}}));
  it.push(C(620, 96, 30, p.moon, {anim: {type: 'float', speed: 0.18, amplitude: 4, phase: 0.2}}));
  it.push(C(610, 88, 7, p.crater, {opacity: 0.4}));
  it.push(C(630, 104, 5, p.crater, {opacity: 0.35}));
  // Surface
  it.push(PG([[0, 452], [180, 430], [400, 448], [640, 420], [860, 446], [1080, 426], [1280, 448], [1280, 720], [0, 720]], p.groundLo));
  it.push(PG([[0, 520], [260, 488], [520, 506], [760, 484], [1000, 510], [1280, 490], [1280, 720], [0, 720]], p.ground));
  it.push(E(640, 770, 860, 190, p.groundHi));
  for (const [cx, cy, rx, ry] of [[150, 606, 78, 20], [1070, 646, 96, 24], [560, 660, 56, 14], [820, 604, 40, 10]]) {
    it.push(E(cx, cy, rx, ry, p.crater));
    it.push(E(cx, cy - 3, round(rx * 0.76), round(ry * 0.6), p.craterLo));
  }
  it.push(PG([[40, 580], [96, 530], [150, 556], [136, 600], [60, 606]], p.rock, {stroke: p.craterLo, strokeWidth: 4}));
  it.push(PG([[1160, 610], [1214, 552], [1262, 590], [1240, 632]], p.rockHi, {stroke: p.craterLo, strokeWidth: 4}));
  it.push(PG([[886, 560], [922, 522], [958, 560]], p.rock, {stroke: p.craterLo, strokeWidth: 3}));
  // Habitat domes + connector
  it.push(RR(540, 468, 200, 44, 22, p.baseLo, {stroke: p.ink, strokeWidth: 4}));
  it.push(E(420, 484, 136, 128, lin(350, 356, 490, 612, [[0, p.baseHi], [1, p.baseLo]]), {stroke: p.ink, strokeWidth: 5}));
  it.push(RR(366, 476, 36, 50, 8, p.winA, {stroke: p.ink, strokeWidth: 4, anim: {type: 'pulse', speed: 0.3, amplitude: 4, phase: 0.1}}));
  it.push(RR(436, 462, 44, 60, 10, p.winB, {stroke: p.ink, strokeWidth: 4}));
  it.push(E(222, 494, 66, 62, lin(170, 432, 274, 556, [[0, p.base], [1, p.baseLo]]), {stroke: p.ink, strokeWidth: 4}));
  it.push(RR(206, 482, 32, 34, 6, p.winA, {stroke: p.ink, strokeWidth: 3}));
  it.push(R(716, 432, 70, 44, p.base, {stroke: p.ink, strokeWidth: 4}));
  it.push(R(444, 252, 7, 108, p.baseLo));
  it.push(C(447, 246, 10, p.red, {anim: {type: 'blink', speed: 0.7, phase: 0.1}}));
  // Solar array
  it.push(PG([[900, 500], [1040, 468], [1050, 512], [910, 544]], p.solar, {stroke: p.ink, strokeWidth: 4}));
  it.push(PL([[946, 492], [957, 532]], p.solarHi, 3));
  it.push(PL([[991, 482], [1002, 522]], p.solarHi, 3));
  it.push(PL([[950, 515], [1010, 501]], p.solarHi, 3));
  it.push(R(965, 536, 10, 34, p.baseLo));
  it.push(E(970, 570, 34, 8, p.craterLo, {opacity: 0.6}));
  // Flag
  it.push(R(1110, 420, 6, 120, p.baseHi));
  it.push(PG([[1116, 424], [1182, 436], [1166, 470], [1116, 462]], p.flag, {stroke: p.ink, strokeWidth: 3, anim: {type: 'sway', speed: 0.4, amplitude: 2.2, phase: 0.2}}));
  it.push(R(0, 0, 0, 0, p.accent2, {opacity: 0}));
  return it;
}

function buildCourtroom(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 566, lin(0, 0, 0, 566, [[0, p.wallHi], [0.5, p.wall], [1, p.wallLo]])));
  // Pilasters
  for (const x of [26, 212, 1002, 1188]) {
    it.push(RR(x, 62, 68, 444, 6, lin(x, 0, x + 68, 0, [[0, p.woodLo], [0.5, p.woodHi], [1, p.woodLo]]), {stroke: p.woodDeep, strokeWidth: 3}));
    it.push(RR(x - 10, 54, 88, 28, 8, p.woodHi, {stroke: p.woodDeep, strokeWidth: 3}));
    it.push(RR(x - 10, 486, 88, 24, 6, p.woodLo, {stroke: p.woodDeep, strokeWidth: 3}));
  }
  // Seal
  it.push(C(640, 172, 88, p.woodLo, {stroke: p.trim, strokeWidth: 6}));
  it.push(C(640, 172, 66, p.sealA, {stroke: p.trim, strokeWidth: 4}));
  const star = [];
  for (let i = 0; i < 10; i++) { const rr = i % 2 === 0 ? 38 : 16, a = -Math.PI / 2 + i * Math.PI / 5; star.push([round(640 + Math.cos(a) * rr), round(172 + Math.sin(a) * rr)]); }
  it.push(PG(star, p.trim));
  // Flags
  it.push(R(500, 104, 6, 238, p.woodLo));
  it.push(PG([[506, 112], [590, 124], [580, 190], [506, 178]], p.red, {stroke: p.woodDeep, strokeWidth: 3, anim: {type: 'sway', speed: 0.35, amplitude: 2.2, phase: 0.1}}));
  it.push(R(774, 104, 6, 238, p.woodLo));
  it.push(PG([[774, 112], [690, 124], [700, 190], [774, 178]], p.blue, {stroke: p.woodDeep, strokeWidth: 3, anim: {type: 'sway', speed: 0.35, amplitude: 2.2, phase: 0.5}}));
  // Judge chair + bench
  it.push(RR(582, 252, 116, 160, 22, p.woodLo, {stroke: p.trim, strokeWidth: 4}));
  it.push(RR(598, 268, 84, 118, 16, p.curtain));
  it.push(RR(356, 468, 568, 40, 10, p.woodDeep));
  it.push(RR(386, 398, 508, 96, 12, lin(0, 398, 0, 494, [[0, p.woodHi], [1, p.wood]]), {stroke: p.trim, strokeWidth: 4}));
  it.push(RR(366, 386, 548, 20, 10, p.woodHi, {stroke: p.woodDeep, strokeWidth: 3}));
  plateLabel(it, 'COURT IN SESSION', 640, 418, 22, p.sealA, p.text, {w: 320, h: 44, rx: 8, font: 'serif', stroke: p.trim});
  it.push(RR(860, 364, 54, 16, 5, p.woodLo));
  it.push(RR(872, 344, 30, 18, 5, p.woodHi, {transform: {rotate: -24}, stroke: p.woodDeep, strokeWidth: 2}));
  // Witness stand left
  it.push(RR(112, 346, 76, 108, 18, p.woodLo, {stroke: p.trim, strokeWidth: 3}));
  it.push(RR(64, 432, 212, 108, 10, p.wood, {stroke: p.trim, strokeWidth: 4}));
  it.push(RR(80, 448, 180, 76, 8, p.woodLo));
  // Jury box right
  it.push(RR(828, 462, 404, 28, 9, p.woodHi, {stroke: p.woodDeep, strokeWidth: 3}));
  it.push(RR(842, 490, 380, 88, 10, p.wood, {stroke: p.trim, strokeWidth: 4}));
  for (let i = 0; i < 6; i++) it.push(RR(852 + i * 60, 414, 46, 68, 12, i % 2 ? p.curtain : p.curtainHi, {stroke: p.woodDeep, strokeWidth: 3}));
  // Floor + carpet
  it.push(R(0, 566, 1280, 154, lin(0, 566, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  it.push(PL([[160, 566], [40, 720]], p.woodDeep, 4, {opacity: 0.5}));
  it.push(PL([[1120, 566], [1240, 720]], p.woodDeep, 4, {opacity: 0.5}));
  it.push(PG([[536, 566], [744, 566], [880, 720], [400, 720]], p.carpet, {stroke: p.trim, strokeWidth: 4}));
  it.push(PG([[580, 590], [700, 590], [780, 690], [500, 690]], 'none', {stroke: p.carpetHi, strokeWidth: 5}));
  // Wall sconces
  for (const [x, ph] of [[316, 0.1], [964, 0.55]]) {
    it.push(C(x, 236, 84, rad(x, 236, 84, [[0, alpha(p.glow, 0.55)], [1, alpha(p.glow, 0)]]), {anim: {type: 'flicker', speed: 0.9, amplitude: 10, phase: ph}}));
    it.push(PG([[x - 22, 244], [x + 22, 244], [x + 14, 214], [x - 14, 214]], p.trim, {stroke: p.woodDeep, strokeWidth: 3}));
    it.push(R(x - 3, 244, 6, 26, p.trim));
  }
  void rng;
  return it;
}

function buildPress(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.55, p.wall], [1, p.wallLo]])));
  // Drapes
  for (const side of [0, 1]) {
    const xs = side ? [1160, 1196, 1232] : [48, 84, 120];
    for (const x of xs) it.push(R(x, 0, 34, 470, side ? p.drape : p.drapeHi, {opacity: 0.9}));
    it.push(RR(side ? 1140 : 20, 0, 120, 20, 10, p.trim));
  }
  // Press backdrop panel
  it.push(RR(248, 86, 784, 330, 18, lin(0, 86, 0, 416, [[0, p.panelHi], [1, p.panel]]), {stroke: p.trim, strokeWidth: 5}));
  for (let row = 0; row < 3; row++) for (let col = 0; col < 7; col++) {
    const cx = 290 + col * 116, cy = 132 + row * 100;
    it.push(C(cx, cy, 26, (row + col) % 2 ? p.emblemA : p.emblemB, {opacity: 0.16}));
  }
  plateLabel(it, 'PRESS BRIEFING', 640, 40, 28, p.dark, p.text, {w: 500, h: 54, rx: 12, font: 'serif', stroke: p.trim});
  // Side screens / flags
  for (let i = 0; i < 2; i++) {
    const x = 70 + i * 130;
    it.push(RR(x, 150, 112, 86, 8, p.screen, {stroke: p.metal, strokeWidth: 4}));
    it.push(RR(x + 10, 158, 60, 10, 4, p.screenText, {opacity: 0.8}));
    it.push(RR(x + 10, 176, 88, 7, 3, p.screenText, {opacity: 0.45}));
    it.push(RR(x + 10, 190, 72, 7, 3, p.screenText, {opacity: 0.45}));
  }
  for (let i = 0; i < 2; i++) {
    const x = 1000 + i * 110;
    it.push(R(x, 150, 6, 210, p.metal));
    it.push(PG([[x + 6, 160], [x + 76, 172], [x + 68, 222], [x + 6, 210]], i ? p.accent2 : p.red, {stroke: p.ink, strokeWidth: 3, anim: {type: 'sway', speed: 0.32, amplitude: 2, phase: i * 0.4}}));
  }
  // Floor + spotlight
  it.push(R(0, 416, 1280, 304, lin(0, 416, 0, 720, [[0, p.floorHi], [1, p.floor]])));
  it.push(E(640, 520, 440, 230, rad(640, 520, 440, [[0, alpha(p.glow, 0.34)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.3, amplitude: 4, phase: 0.1}}));
  // Podium + mic
  it.push(PG([[550, 612], [730, 612], [708, 428], [572, 428]], lin(550, 430, 730, 615, [[0, p.podiumHi], [1, p.podium]]), {stroke: p.dark, strokeWidth: 4}));
  it.push(RR(558, 416, 164, 24, 8, p.podiumHi, {stroke: p.dark, strokeWidth: 4}));
  it.push(C(640, 520, 38, p.sealA, {stroke: p.trim, strokeWidth: 4}));
  it.push(C(640, 520, 18, p.trim));
  it.push(RR(635, 376, 9, 44, 4, p.metal));
  it.push(E(640, 378, 17, 10, p.dark));
  it.push(C(640, 364, 8, p.red, {anim: {type: 'blink', speed: 0.8, phase: 0.1}}));
  // Press silhouettes
  for (const cx of [95, 265, 435, 845, 1015, 1185]) {
    const col = (Math.round(cx / 100) % 2) ? p.seat : p.dark;
    it.push(RR(cx - 72, 690, 144, 60, 26, col));
    it.push(C(cx, 676, 40, col));
    it.push(C(cx + (cx < 640 ? 22 : -22), 668, 10, p.metal, {opacity: 0.6}));
  }
  // Camera flashes
  for (let i = 0; i < 7; i++) {
    const x = round(160 + rng() * 960), y = round(300 + rng() * 110), r = round(3 + rng() * 4, 1);
    it.push(C(x, y, r, p.flash, {anim: {type: 'blink', speed: round(0.8 + rng() * 1.6, 2), phase: round(rng(), 2)}}));
  }
  return it;
}

function buildLibrary(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.6, p.wall], [1, p.wallLo]])));
  // Arched window
  it.push(RR(494, 88, 292, 276, 134, p.woodLo, {stroke: p.woodHi, strokeWidth: 5}));
  it.push(RR(512, 106, 256, 240, 118, lin(0, 106, 0, 346, [[0, p.skyTop], [1, p.skyBot]])));
  it.push(C(706, 180, 26, p.moon));
  it.push(C(566, 150, 3, p.star, {anim: {type: 'blink', speed: 0.6, phase: 0.2}}));
  it.push(C(606, 190, 2.5, p.star, {anim: {type: 'blink', speed: 0.9, phase: 0.6}}));
  it.push(C(678, 140, 2.5, p.star, {anim: {type: 'blink', speed: 0.7, phase: 0.4}}));
  it.push(R(638, 106, 4, 240, p.woodLo));
  it.push(R(512, 262, 256, 4, p.woodLo));
  it.push(R(430, 74, 420, 10, p.woodHi));
  it.push(PG([[446, 84], [516, 84], [504, 372], [430, 392]], p.curtain, {stroke: p.woodLo, strokeWidth: 3}));
  it.push(PG([[834, 84], [764, 84], [776, 372], [850, 392]], p.curtainHi, {stroke: p.woodLo, strokeWidth: 3}));
  plateLabel(it, 'PUBLIC LIBRARY', 640, 38, 19, p.sign, p.text, {w: 230, h: 34, rx: 8, font: 'serif', stroke: p.trim});
  // Bookshelves
  for (const side of [0, 1]) {
    const x = side ? 968 : 32, w = 248, y = 112;
    it.push(RR(x, y, w, 452, 8, p.shelf, {stroke: p.woodLo, strokeWidth: 4}));
    for (let row = 0; row < 4; row++) {
      const shelfY = y + 96 + row * 92;
      it.push(R(x + 10, shelfY, w - 20, 10, p.shelfHi));
      let bx = x + 20;
      for (let b = 0; b < 6; b++) {
        const bw = round(18 + rng() * 12), bh = round(48 + rng() * 26);
        const fill = [p.spineA, p.spineB, p.spineC][Math.floor(rng() * 3)];
        it.push(RR(round(bx), shelfY - bh, bw, bh, 2, fill, {stroke: p.woodLo, strokeWidth: 2}));
        bx += bw + 4 + rng() * 6;
      }
    }
  }
  // Ladder
  it.push(PL([[1012, 566], [1052, 142]], p.woodHi, 7));
  it.push(PL([[1054, 566], [1094, 142]], p.woodHi, 7));
  for (let i = 0; i < 5; i++) it.push(PL([[round(1018 + i * 7.5), round(230 + i * 70)], [round(1060 + i * 7.5), round(230 + i * 70)]], p.woodLo, 5));
  // Floor + rug
  it.push(R(0, 564, 1280, 156, lin(0, 564, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  it.push(E(640, 678, 330, 34, p.rug, {stroke: p.rugHi, strokeWidth: 5}));
  // Reading table
  it.push(E(736, 468, 118, 118, rad(736, 468, 118, [[0, alpha(p.glow, 0.42)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.4, amplitude: 5, phase: 0.2}}));
  it.push(RR(430, 524, 420, 26, 12, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
  it.push(R(462, 550, 18, 76, p.woodLo));
  it.push(R(800, 550, 18, 76, p.woodLo));
  it.push(R(472, 498, 88, 14, p.spineB, {stroke: p.woodLo, strokeWidth: 2}));
  it.push(R(478, 486, 76, 12, p.spineA, {stroke: p.woodLo, strokeWidth: 2}));
  it.push(R(486, 474, 60, 12, p.spineC, {stroke: p.woodLo, strokeWidth: 2}));
  it.push(E(740, 520, 36, 9, p.lampBase));
  it.push(R(737, 458, 6, 62, p.lampBase));
  it.push(PG([[696, 464], [784, 464], [768, 436], [712, 436]], p.lampShade, {stroke: p.woodLo, strokeWidth: 3}));
  // Chandelier
  it.push(C(640, 44, 110, rad(640, 44, 110, [[0, alpha(p.glow, 0.4)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.3, amplitude: 5, phase: 0.5}}));
  it.push(R(637, 0, 6, 30, p.trim));
  it.push(PG([[596, 44], [684, 44], [664, 26], [616, 26]], p.lampBase));
  return it;
}

function buildRestaurant(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.55, p.wall], [1, p.wallLo]])));
  it.push(R(0, 424, 1280, 136, lin(0, 424, 0, 560, [[0, p.wainscotHi], [1, p.wainscot]])));
  it.push(R(0, 416, 1280, 10, p.trim));
  // Window (left)
  it.push(RR(64, 132, 340, 268, 14, p.wainscot, {stroke: p.wainscotHi, strokeWidth: 6}));
  it.push(RR(82, 150, 304, 232, 8, lin(0, 150, 0, 382, [[0, p.windowSkyTop], [1, p.windowSkyBot]])));
  it.push(C(326, 196, 24, p.lamp, {anim: {type: 'pulse', speed: 0.3, amplitude: 5, phase: 0.1}}));
  it.push(PG([[82, 356], [140, 312], [196, 338], [256, 300], [310, 332], [386, 314], [386, 382], [82, 382]], p.wallLo));
  it.push(R(230, 150, 6, 232, p.wainscotHi));
  it.push(R(82, 262, 304, 5, p.wainscotHi));
  // Bar shelves + bottles
  it.push(RR(820, 140, 392, 226, 10, p.wainscot, {stroke: p.wainscotHi, strokeWidth: 5}));
  it.push(R(834, 216, 364, 8, p.wainscotHi));
  it.push(R(834, 292, 364, 8, p.wainscotHi));
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const bx = 846 + i * 39 + (i % 2) * 3, by = row ? 292 : 216;
    const col = [p.bottleA, p.bottleB, p.bottleC][(i + row) % 3];
    it.push(RR(bx, by - 42, 18, 42, 6, col, {stroke: p.ink, strokeWidth: 2}));
    it.push(RR(bx + 5, by - 54, 8, 14, 2, col, {stroke: p.ink, strokeWidth: 2}));
  }
  // Bar counter + pendant lamps
  it.push(RR(800, 442, 448, 132, 12, lin(0, 442, 0, 574, [[0, p.counterHi], [1, p.counter]]), {stroke: p.wainscot, strokeWidth: 4}));
  it.push(RR(786, 424, 476, 22, 10, p.wainscotHi, {stroke: p.wainscot, strokeWidth: 4}));
  for (const [x, ph] of [[872, 0.1], [1004, 0.45], [1136, 0.75]]) {
    it.push(R(x - 2, 96, 4, 120, p.metal));
    it.push(C(x, 248, 74, rad(x, 248, 74, [[0, alpha(p.glow, 0.5)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.35, amplitude: 6, phase: ph}}));
    it.push(PG([[x - 34, 232], [x + 34, 232], [x + 18, 200], [x - 18, 200]], p.lampShade, {stroke: p.ink, strokeWidth: 3}));
  }
  // Neon sign
  it.push(RR(938, 46, 212, 58, 12, p.sign, {stroke: p.neon, strokeWidth: 3}));
  it.push(T('BISTRO', 1044, 86, 30, p.neon, {align: 'center', font: 'serif', maxWidth: 180, anim: {type: 'flicker', speed: 0.5, amplitude: 14, phase: 0.2}}));
  // Floor
  it.push(R(0, 560, 1280, 160, lin(0, 560, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  it.push(PL([[0, 620], [1280, 620]], p.floorLo, 4, {opacity: 0.35}));
  it.push(PL([[0, 676], [1280, 676]], p.floorLo, 4, {opacity: 0.35}));
  // Tables & chairs
  for (const [tx, ty, rx] of [[300, 570, 122], [590, 622, 100]]) {
    it.push(E(tx, ty, rx, round(rx * 0.22), p.table, {stroke: p.wainscot, strokeWidth: 4}));
    it.push(E(tx, ty - 6, round(rx * 0.58), round(rx * 0.11), p.cloth));
    it.push(C(tx - round(rx * 0.28), ty - 9, 9, p.cloth, {stroke: p.wainscotHi, strokeWidth: 2}));
    it.push(C(tx + round(rx * 0.28), ty - 9, 9, p.cloth, {stroke: p.wainscotHi, strokeWidth: 2}));
    it.push(R(tx - 8, ty + 16, 16, 96, p.wainscot));
  }
  for (const cx of [118, 470, 724]) {
    it.push(RR(cx, 424, 58, 124, 16, p.chair, {stroke: p.wainscot, strokeWidth: 4}));
    it.push(RR(cx - 8, 546, 74, 16, 6, p.wainscotHi, {stroke: p.wainscot, strokeWidth: 3}));
    it.push(R(cx + 8, 562, 10, 60, p.wainscot));
    it.push(R(cx + 40, 562, 10, 60, p.wainscot));
  }
  pottedPlant(it, 1236, 600, p, {scale: 1.05, phase: 0.3});
  void rng;
  return it;
}

function buildStreet(p, ctx) {
  const it = [], rng = ctx.rng, park = ctx.variant === 'park';
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 560, [[0, p.skyTop], [1, p.skyBot]])));
  if (ctx.lighting === 'night') for (let i = 0; i < 8; i++) {
    it.push(C(round(30 + rng() * 1220), round(18 + rng() * 200), round(1.4 + rng() * 2, 2), p.star, {anim: {type: 'blink', speed: round(0.4 + rng() * 0.6, 2), phase: round(rng(), 2)}}));
  }
  it.push(C(1040, 128, 170, rad(1040, 128, 170, [[0, alpha(p.glow, 0.55)], [1, alpha(p.glow, 0)]])));
  it.push(C(1040, 128, ctx.lighting === 'night' ? 38 : 46, ctx.lighting === 'night' ? p.moon : p.sun));
  for (const [x, y, s, ph] of [[420, 110, 1, 0.1], [190, 180, 0.7, 0.4], [760, 80, 0.8, 0.7]]) {
    it.push(G([E(x, y, 70 * s, 22 * s, p.cloud, {opacity: 0.9}), E(x + 46 * s, y - 12 * s, 48 * s, 20 * s, p.cloud, {opacity: 0.9}), E(x - 44 * s, y + 4 * s, 40 * s, 16 * s, p.cloud, {opacity: 0.9})],
      {anim: {type: 'float', speed: 0.12, amplitude: 7, phase: ph}}));
  }
  // Skyline
  for (const [x, top, w, col] of [[0, 300, 180, p.cityB], [140, 250, 150, p.cityA], [840, 280, 170, p.cityA], [980, 236, 140, p.cityB], [1110, 296, 170, p.cityA]]) {
    it.push(R(x, top, w, 546 - top, col));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) it.push(R(x + 22 + c * 40, top + 26 + r * 46, 20, 26, p.winA, {opacity: 0.75}));
  }
  if (park) {
    it.push(R(0, 470, 1280, 250, lin(0, 470, 0, 720, [[0, p.groundHi], [1, p.ground]])));
    it.push(PG([[420, 720], [640, 500], [720, 500], [980, 720]], p.path, {stroke: p.sidewalkHi, strokeWidth: 4}));
    for (const [x, y, s, ph] of [[150, 590, 1.1, 0.2], [1090, 600, 1.2, 0.55], [900, 560, 0.8, 0.35]]) {
      it.push(G([R(x - 12, y - 120, 24, 122, p.trunk, {stroke: p.ink, strokeWidth: 4}),
        E(x, y - 186 * 1, 84 * s, 74 * s, p.leaf, {stroke: p.ink, strokeWidth: 4}),
        E(x - 54 * s, y - 150, 56 * s, 48 * s, p.leafLo, {stroke: p.ink, strokeWidth: 4}),
        E(x + 56 * s, y - 154, 58 * s, 50 * s, p.leafHi, {stroke: p.ink, strokeWidth: 4})],
        {anim: {type: 'sway', speed: 0.26, amplitude: 1.6, phase: ph}}));
    }
    // Park bench
    it.push(RR(470, 566, 220, 20, 8, p.trunk, {stroke: p.ink, strokeWidth: 4}));
    it.push(RR(470, 520, 220, 16, 7, p.trunk, {stroke: p.ink, strokeWidth: 4}));
    it.push(R(486, 586, 14, 50, p.pole, {stroke: p.ink, strokeWidth: 3}));
    it.push(R(660, 586, 14, 50, p.pole, {stroke: p.ink, strokeWidth: 3}));
    for (const [x, col] of [[320, p.b1], [380, p.b3], [800, p.accent2], [860, p.b1], [1000, p.glow]]) {
      it.push(C(x, 640, 9, col, {stroke: p.ink, strokeWidth: 2, anim: {type: 'sway', speed: 0.4, amplitude: 3, phase: x / 1280}}));
    }
    return it;
  }
  // Storefront row
  const buildings = [
    [30, 244, 400, p.b1, p.awningA, ctx.signs[0]],
    [444, 214, 392, p.b2, p.awningB, ctx.signs[1]],
    [850, 252, 400, p.b3, p.awningC, ctx.signs[2]]
  ];
  for (const [x, top, w, col, awn, sign] of buildings) {
    it.push(R(x, top, w, 548 - top, col, {stroke: p.ink, strokeWidth: 4}));
    it.push(RR(x - 8, top - 16, w + 16, 20, 5, mix(col, '#ffffff', 0.25), {stroke: p.ink, strokeWidth: 4}));
    for (const wx of [x + w * 0.14, x + w * 0.62]) it.push(R(wx, top + 92, w * 0.24, 46, p.winA, {stroke: p.ink, strokeWidth: 3}));
    it.push(RR(x + w * 0.08, top + 156, w * 0.42, 94, 8, p.winB, {stroke: p.ink, strokeWidth: 4}));
    it.push(PG([[x + w * 0.06, top + 144], [x + w * 0.56, top + 144], [x + w * 0.52, top + 176], [x + w * 0.1, top + 176]], awn, {stroke: p.ink, strokeWidth: 3}));
    it.push(R(x + w * 0.66, 388, w * 0.22, 160, p.door, {stroke: p.ink, strokeWidth: 4}));
    it.push(C(x + w * 0.82, 468, 4.5, p.trim));
    plateLabel(it, sign, x + w / 2, top + 18, 23, p.signPlate, p.signInk, {w: w - 110, h: 44, rx: 9, font: 'serif', stroke: p.trim});
  }
  // Trees flanking the shops
  for (const [x, base, s, ph] of [[18, 590, 0.8, 0.2], [1262, 594, 0.86, 0.55]]) {
    it.push(G([R(x - 10, base - 100, 20, 102, p.trunk, {stroke: p.ink, strokeWidth: 4}),
      E(x, base - 150, 68 * s, 62 * s, p.leaf, {stroke: p.ink, strokeWidth: 4}),
      E(x - 40 * s, base - 122, 46 * s, 40 * s, p.leafLo, {stroke: p.ink, strokeWidth: 4}),
      E(x + 42 * s, base - 126, 46 * s, 40 * s, p.leafHi, {stroke: p.ink, strokeWidth: 4})],
      {anim: {type: 'sway', speed: 0.27, amplitude: 1.8, phase: ph}}));
  }
  // Street + sidewalk
  it.push(R(0, 548, 1280, 172, lin(0, 548, 0, 720, [[0, p.road], [1, p.ink]])));
  it.push(R(0, 526, 1280, 30, p.sidewalk, {stroke: p.sidewalkHi, strokeWidth: 4}));
  it.push(PL([[30, 648], [150, 648]], p.roadLine, 8));
  it.push(PL([[250, 648], [370, 648]], p.roadLine, 8));
  it.push(PL([[470, 648], [590, 648]], p.roadLine, 8));
  it.push(PL([[690, 648], [810, 648]], p.roadLine, 8));
  it.push(PL([[910, 648], [1030, 648]], p.roadLine, 8));
  it.push(PL([[1130, 648], [1250, 648]], p.roadLine, 8));
  // Street lamps
  for (const [x, ph] of [[196, 0.15], [1088, 0.55]]) {
    it.push(R(x - 5, 300, 10, 270, p.pole, {stroke: p.ink, strokeWidth: 4}));
    it.push(P(`M ${x} 304 Q ${x + 26} 272 ${x + 54} 296`, 'none', {stroke: p.pole, strokeWidth: 8}));
    it.push(C(x + 54, 312, 78, rad(x + 54, 312, 78, [[0, alpha(p.glow, 0.55)], [1, alpha(p.glow, 0)]]),
      {anim: {type: ctx.lighting === 'night' ? 'flicker' : 'pulse', speed: 0.7, amplitude: 12, phase: ph}}));
    it.push(RR(x + 36, 294, 38, 18, 8, p.lamp, {stroke: p.ink, strokeWidth: 4}));
  }
  return it;
}

function buildOffice(p, ctx) {
  const it = [], rng = ctx.rng;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.55, p.wall], [1, p.wallLo]])));
  it.push(R(0, 432, 1280, 140, lin(0, 432, 0, 572, [[0, p.wainscotHi], [1, p.wainscot]])));
  it.push(R(0, 424, 1280, 10, p.trim));
  // Window with city view
  it.push(RR(694, 106, 448, 304, 14, p.woodHi, {stroke: p.woodLo, strokeWidth: 6}));
  it.push(RR(712, 124, 412, 268, 8, lin(0, 124, 0, 392, [[0, p.skyTop], [1, p.skyBot]])));
  it.push(C(1048, 176, 26, p.sun, {opacity: 0.9}));
  it.push(R(736, 274, 70, 118, p.cityB));
  it.push(R(812, 230, 86, 162, p.cityA));
  it.push(R(906, 262, 62, 130, p.cityB));
  it.push(R(976, 212, 80, 180, p.cityA));
  it.push(R(1062, 282, 52, 110, p.cityB));
  for (let i = 0; i < 8; i++) it.push(R(round(744 + (i % 4) * 78 + (i > 3 ? 20 : 0)), 250 + (i > 3 ? 52 : 0), 16, 20, p.winA, {opacity: 0.8}));
  for (let i = 0; i < 3; i++) it.push(R(712, 128 + i * 22, 412, 9, p.trim, {opacity: 0.78}));
  it.push(R(915, 124, 6, 268, p.woodHi));
  // Listing board
  it.push(RR(70, 104, 424, 280, 14, p.woodLo, {stroke: p.woodHi, strokeWidth: 6}));
  it.push(RR(88, 122, 388, 244, 8, p.paper));
  it.push(T('OPEN HOUSE', 282, 172, 34, p.ink, {align: 'center', font: 'serif', maxWidth: 340}));
  for (let i = 0; i < 4; i++) {
    const cx = 106 + (i % 2) * 182, cy = 196 + Math.floor(i / 2) * 82;
    it.push(RR(cx, cy, 164, 68, 7, p.trim, {stroke: p.paperLine, strokeWidth: 3}));
    it.push(R(cx + 12, cy + 10, 92, 11, i % 2 ? p.accent : p.accent2));
    it.push(R(cx + 12, cy + 30, 136, 6, p.paperLine));
    it.push(R(cx + 12, cy + 44, 76, 6, p.accent));
  }
  it.push(RR(346, 332, 114, 30, 15, p.hero));
  it.push(T('FOR SALE', 403, 352, 15, p.text, {align: 'center', maxWidth: 104}));
  // Wall clock
  it.push(C(640, 150, 38, p.paper, {stroke: p.woodLo, strokeWidth: 6}));
  it.push(PL([[640, 150], [640, 124]], p.ink, 4));
  it.push(PL([[640, 150], [660, 160]], p.ink, 4));
  // Desk with monitor and phone
  it.push(RR(150, 356, 118, 166, 22, p.wainscot, {stroke: p.dark, strokeWidth: 4}));
  it.push(RR(166, 372, 86, 134, 16, p.wainscotHi));
  it.push(R(292, 496, 18, 26, p.metal));
  it.push(RR(212, 388, 196, 120, 10, p.dark, {stroke: p.metal, strokeWidth: 5}));
  it.push(RR(224, 400, 172, 96, 5, p.screen));
  it.push(T('LISTINGS', 310, 426, 15, p.screenText, {align: 'center', font: 'mono', maxWidth: 150}));
  for (let i = 0; i < 4; i++) it.push(R(242 + i * 36, 482 - (i % 2 ? 24 : 12) - i * 4, 22, 12 + (i % 2 ? 24 : 12) + i * 4, i % 2 ? p.accent2 : p.screenText, {opacity: 0.85}));
  it.push(RR(444, 486, 48, 30, 6, p.dark));
  it.push(RR(450, 474, 36, 9, 4, p.metal));
  it.push(RR(500, 494, 18, 24, 4, p.hero));
  it.push(RR(110, 524, 480, 28, 10, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
  it.push(RR(140, 552, 420, 70, 8, lin(0, 552, 0, 622, [[0, p.wood], [1, p.woodLo]]), {stroke: p.woodLo, strokeWidth: 4}));
  it.push(R(158, 622, 18, 62, p.woodLo));
  it.push(R(524, 622, 18, 62, p.woodLo));
  // Floor
  it.push(R(0, 572, 1280, 148, lin(0, 572, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  it.push(E(760, 668, 300, 34, p.accent2, {opacity: 0.35, stroke: p.woodLo, strokeWidth: 4}));
  // Ceiling light
  it.push(C(640, 40, 150, rad(640, 40, 150, [[0, alpha(p.glow, 0.42)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.3, amplitude: 4, phase: 0.2}}));
  it.push(R(637, 0, 6, 26, p.metal));
  it.push(PG([[600, 52], [680, 52], [664, 30], [616, 30]], p.metalHi, {stroke: p.dark, strokeWidth: 3}));
  pottedPlant(it, 1172, 606, p, {scale: 1.05, phase: 0.3});
  void rng;
  return it;
}

function buildInterior(p, ctx) {
  const it = [], rng = ctx.rng, v = ctx.variant;
  it.push(R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, p.wallHi], [0.55, p.wall], [1, p.wallLo]])));
  it.push(R(0, 440, 1280, 142, lin(0, 440, 0, 582, [[0, p.wainscotHi], [1, p.wainscot]])));
  it.push(R(0, 432, 1280, 10, p.trim));
  it.push(R(0, 580, 1280, 140, lin(0, 580, 0, 720, [[0, p.floorHi], [1, p.floorLo]])));
  const variant = v === 'default' ? 'generic' : v;
  if (variant === 'kitchen') {
    // Wall cabinets + hood
    for (let i = 0; i < 3; i++) {
      it.push(RR(112 + i * 126, 116, 116, 124, 8, p.appliance, {stroke: p.metal, strokeWidth: 4}));
      it.push(RR(round(162 + i * 126), 158, 8, 34, 3, p.metal));
    }
    it.push(PG([[520, 100], [760, 100], [720, 172], [560, 172]], p.applianceHi, {stroke: p.metal, strokeWidth: 5}));
    it.push(R(630, 172, 20, 196, p.appliance));
    it.push(RR(750, 116, 210, 244, 10, p.skyTop, {opacity: 0.25}));
    // Fridge
    it.push(RR(1044, 280, 170, 300, 14, p.applianceHi, {stroke: p.metal, strokeWidth: 5}));
    it.push(R(1044, 446, 170, 8, p.metal));
    it.push(RR(1184, 326, 8, 92, 4, p.metal));
    it.push(RR(1184, 474, 8, 70, 4, p.metal));
    it.push(RR(1072, 310, 62, 46, 6, p.paper, {stroke: p.paperLine, strokeWidth: 2}));
    it.push(PL([[1080, 326], [1126, 326]], p.accent, 3));
    it.push(PL([[1080, 338], [1112, 338]], p.paperLine, 3));
    // Counter + cabinets + oven
    it.push(RR(86, 428, 900, 30, 10, p.trim, {stroke: p.metal, strokeWidth: 4}));
    it.push(RR(100, 458, 872, 122, 8, lin(0, 458, 0, 580, [[0, p.appliance], [1, p.metal]]), {stroke: p.metal, strokeWidth: 4}));
    for (let i = 0; i < 4; i++) it.push(PL([[130 + i * 150, 470], [130 + i * 150, 568]], p.metal, 4, {opacity: 0.7}));
    for (let i = 0; i < 4; i++) it.push(RR(160 + i * 150, 480, 44, 8, 4, p.metal));
    it.push(RR(430, 458, 190, 122, 8, p.dark, {stroke: p.metal, strokeWidth: 4}));
    it.push(RR(452, 494, 146, 66, 6, p.screen, {stroke: p.metal, strokeWidth: 3}));
    it.push(C(470, 476, 6, p.red, {anim: {type: 'blink', speed: 0.6, phase: 0.2}}));
    it.push(E(780, 428, 60, 12, p.dark, {stroke: p.metal, strokeWidth: 4}));
    it.push(RR(760, 386, 40, 34, 14, p.metal, {stroke: p.dark, strokeWidth: 3}));
    it.push(C(700, 420, 26, rad(700, 420, 26, [[0, alpha(p.glow, 0.4)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.4, amplitude: 6, phase: 0.1}}));
    it.push(RR(668, 404, 46, 26, 10, p.metal, {stroke: p.dark, strokeWidth: 3}));
    it.push(PG([[676, 404], [706, 404], [696, 388], [686, 388]], p.steam || p.paper, {opacity: 0.6, anim: {type: 'steam', speed: 0.5, amplitude: 30, phase: 0.2}}));
  } else if (variant === 'cafe') {
    it.push(RR(100, 104, 400, 250, 12, p.chalk, {stroke: p.woodHi, strokeWidth: 9}));
    it.push(T('MENU', 300, 166, 38, p.chalkLine, {align: 'center', font: 'serif', maxWidth: 300}));
    it.push(PL([[140, 204], [380, 204]], p.chalkLine, 4, {opacity: 0.7}));
    it.push(PL([[140, 250], [440, 250]], p.chalkLine, 4, {opacity: 0.6}));
    it.push(PL([[140, 296], [350, 296]], p.chalkLine, 4, {opacity: 0.6}));
    windowUnit(it, 900, 118, 250, 220, p, {sun: true});
    it.push(RR(720, 430, 500, 140, 12, lin(0, 430, 0, 570, [[0, p.woodHi], [1, p.wood]]), {stroke: p.woodLo, strokeWidth: 4}));
    it.push(RR(700, 412, 540, 24, 10, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
    it.push(RR(900, 316, 170, 98, 10, p.metal, {stroke: p.dark, strokeWidth: 4}));
    it.push(RR(922, 334, 54, 38, 6, p.screen));
    it.push(C(1012, 342, 10, p.accent));
    it.push(C(1036, 342, 10, p.accent2));
    it.push(RR(956, 388, 52, 14, 4, p.dark));
    for (let i = 0; i < 3; i++) it.push(RR(770 + i * 30, 394, 20, 20, 4, p.paper));
    for (const [x, ph] of [[190, 0.1], [360, 0.45], [530, 0.8]]) {
      it.push(R(x - 2, 0, 4, 96, p.metal));
      it.push(C(x, 196, 70, rad(x, 196, 70, [[0, alpha(p.glow, 0.5)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.35, amplitude: 6, phase: ph}}));
      it.push(PG([[x - 30, 186], [x + 30, 186], [x + 16, 158], [x - 16, 158]], p.lampShade, {stroke: p.dark, strokeWidth: 3}));
    }
    for (const [tx, ty] of [[210, 600], [520, 640]]) {
      it.push(E(tx, ty, 84, 18, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
      it.push(R(tx - 7, ty + 14, 14, 66, p.woodLo));
      it.push(C(tx - 22, ty - 6, 10, p.paper, {stroke: p.paperLine, strokeWidth: 2}));
      it.push(C(tx + 18, ty - 6, 10, p.paper, {stroke: p.paperLine, strokeWidth: 2}));
    }
  } else if (variant === 'classroom') {
    it.push(RR(120, 104, 640, 286, 10, p.chalk, {stroke: p.woodHi, strokeWidth: 10}));
    it.push(T('A  B  C', 440, 210, 46, p.chalkLine, {align: 'center', font: 'serif', maxWidth: 520}));
    it.push(PL([[180, 262], [690, 262]], p.chalkLine, 5, {opacity: 0.7}));
    it.push(PL([[180, 310], [560, 310]], p.chalkLine, 5, {opacity: 0.6}));
    it.push(PL([[180, 352], [640, 352]], p.chalkLine, 5, {opacity: 0.5}));
    windowUnit(it, 880, 118, 270, 220, p, {sun: true});
    it.push(RR(180, 510, 360, 24, 10, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
    it.push(RR(210, 534, 300, 64, 8, p.wood, {stroke: p.woodLo, strokeWidth: 4}));
    it.push(R(228, 598, 16, 54, p.woodLo));
    it.push(R(476, 598, 16, 54, p.woodLo));
    for (const [x, y] of [[730, 586], [920, 612]]) {
      it.push(RR(x, y - 70, 130, 18, 8, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
      it.push(R(x + 10, y - 52, 10, 74, p.metal));
      it.push(R(x + 108, y - 52, 10, 74, p.metal));
      it.push(RR(x + 24, y - 92, 76, 20, 6, p.accent2, {stroke: p.woodLo, strokeWidth: 3}));
    }
    it.push(R(640, 590, 14, 70, p.woodLo));
  } else if (variant === 'studio') {
    it.push(RR(90, 120, 560, 440, 26, lin(0, 120, 0, 560, [[0, p.accent2], [1, p.cushionHi]]), {stroke: p.dark, strokeWidth: 5}));
    it.push(RR(130, 164, 480, 170, 18, p.screen, {stroke: p.metal, strokeWidth: 5}));
    it.push(T('ON AIR', 370, 264, 42, p.screenText, {align: 'center', font: 'mono', maxWidth: 420}));
    it.push(PL([[760, 560], [840, 392]], p.dark, 8));
    it.push(PL([[760, 560], [700, 392]], p.dark, 8));
    it.push(PL([[760, 560], [800, 560]], p.dark, 8));
    it.push(RR(664, 300, 130, 86, 12, p.dark, {stroke: p.metal, strokeWidth: 4}));
    it.push(C(676, 316, 9, p.red, {anim: {type: 'blink', speed: 0.7, phase: 0.1}}));
    it.push(C(806, 344, 34, p.metal, {stroke: p.dark, strokeWidth: 5}));
    it.push(C(808, 344, 20, p.screen));
    it.push(R(910, 190, 12, 356, p.metal));
    it.push(RR(850, 132, 190, 130, 12, p.paper, {stroke: p.dark, strokeWidth: 5}));
    it.push(C(944, 214, 150, rad(944, 214, 150, [[0, alpha(p.glow, 0.4)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.3, amplitude: 4, phase: 0.3}}));
    it.push(RR(1040, 362, 110, 150, 20, p.cushion, {stroke: p.dark, strokeWidth: 4}));
    it.push(RR(1054, 380, 82, 116, 14, p.cushionHi));
  } else {
    // Window(s) and wall art shared by apartment / banquet / generic
    windowUnit(it, 110, 122, 300, 240, p, {sun: true, curtain: variant !== 'apartment'});
    framedArt(it, 480, 132, 116, 140, p, 0);
    framedArt(it, 626, 106, 150, 118, p, rng() > 0.5 ? 1 : 2);
    if (variant === 'apartment') {
      it.push(RR(610, 420, 460, 150, 26, p.cushion, {stroke: p.dark, strokeWidth: 5}));
      it.push(RR(610, 350, 460, 96, 26, p.cushionHi, {stroke: p.dark, strokeWidth: 5}));
      it.push(RR(586, 440, 44, 100, 18, p.cushionHi, {stroke: p.dark, strokeWidth: 4}));
      it.push(RR(1050, 440, 44, 100, 18, p.cushionHi, {stroke: p.dark, strokeWidth: 4}));
      it.push(RR(642, 438, 112, 76, 14, p.accent2, {stroke: p.dark, strokeWidth: 4}));
      it.push(RR(776, 438, 112, 76, 14, p.paper, {stroke: p.dark, strokeWidth: 4}));
      it.push(E(840, 620, 128, 22, p.rug, {stroke: p.rugHi, strokeWidth: 5}));
      floorLamp(it, 1120, 600, p, {phase: 0.25});
    } else if (variant === 'banquet') {
      it.push(E(640, 664, 380, 40, p.rug, {stroke: p.rugHi, strokeWidth: 5}));
      for (const [tx, ty, w] of [[260, 560, 460], [780, 566, 420]]) {
        it.push(RR(tx, ty - 26, w, 26, 10, p.paper, {stroke: p.paperLine, strokeWidth: 3}));
        it.push(RR(tx + 30, ty, w - 60, 84, 6, p.paper, {opacity: 0.92}));
      }
      for (let i = 0; i < 4; i++) {
        const cx = 120 + i * 100;
        it.push(RR(cx, 440, 54, 112, 16, p.accent2, {stroke: p.dark, strokeWidth: 4}));
        it.push(RR(cx - 6, 548, 66, 14, 6, p.woodHi, {stroke: p.dark, strokeWidth: 3}));
      }
      for (let i = 0; i < 3; i++) {
        const cx = 640 + (i - 1) * 130;
        it.push(RR(cx, 430, 54, 112, 16, p.accent, {stroke: p.dark, strokeWidth: 4}));
        it.push(RR(cx - 6, 538, 66, 14, 6, p.woodHi, {stroke: p.dark, strokeWidth: 3}));
      }
      for (const [x, ph] of [[460, 0.1], [820, 0.55]]) {
        it.push(C(x, 70, 120, rad(x, 70, 120, [[0, alpha(p.glow, 0.45)], [1, alpha(p.glow, 0)]]), {anim: {type: 'pulse', speed: 0.3, amplitude: 5, phase: ph}}));
        it.push(R(x - 3, 0, 6, 34, p.trim));
        it.push(PG([[x - 44, 56], [x + 44, 56], [x + 26, 36], [x - 26, 36]], p.lampBase));
      }
      it.push(E(640, 556, 40, 12, p.paper, {stroke: p.paperLine, strokeWidth: 3}));
      it.push(RR(612, 512, 56, 44, 8, p.paper, {stroke: p.paperLine, strokeWidth: 3}));
      it.push(C(640, 506, 8, p.red));
    } else {
      it.push(E(760, 660, 280, 34, p.rug, {stroke: p.rugHi, strokeWidth: 5}));
      it.push(RR(520, 508, 300, 24, 10, p.woodHi, {stroke: p.woodLo, strokeWidth: 4}));
      it.push(R(544, 532, 16, 76, p.woodLo));
      it.push(R(780, 532, 16, 76, p.woodLo));
      it.push(RR(590, 458, 160, 50, 8, p.paper, {stroke: p.paperLine, strokeWidth: 3}));
      it.push(RR(388, 440, 72, 148, 18, p.woodLo, {stroke: p.paperLine, strokeWidth: 4}));
      it.push(RR(884, 440, 72, 148, 18, p.woodLo, {stroke: p.paperLine, strokeWidth: 4}));
      it.push(RR(360, 574, 98, 16, 6, p.woodHi, {stroke: p.woodLo, strokeWidth: 3}));
      it.push(RR(886, 574, 98, 16, 6, p.woodHi, {stroke: p.woodLo, strokeWidth: 3}));
      floorLamp(it, 1150, 606, p, {phase: 0.2});
    }
  }
  if (variant !== 'apartment') pottedPlant(it, variant === 'banquet' ? 80 : 1210, 630, p, {scale: variant === 'banquet' ? 0.9 : 1.15, phase: 0.25});
  return it;
}
function buildTownHall(p) {
  return [
    R(0, 0, 1280, 720, '#3a4a78'),
    R(0, 0, 1280, 400, '#2a3458'),
    R(80, 48, 1120, 280, '#5a3a28'),
    R(120, 70, 1040, 36, '#d9a441'),
    T('TOWN HALL', 640, 96, 28, '#2a2018', {align: 'center', maxWidth: 400}),
    R(0, 430, 1280, 290, '#6a4a38'),
    RR(540, 400, 200, 110, 8, '#5a3a28'),
    RR(220, 430, 160, 90, 8, '#5a3a28'),
    RR(900, 430, 160, 90, 8, '#5a3a28'),
    ...[160, 300, 440, 840, 980, 1120].map(x => C(x, 640, 22, '#1a1420')),
  ];
}
function buildObservatory(p) {
  return [
    R(0, 0, 1280, 720, '#071226'),
    P('M0 280Q640 20 1280 280V0H0Z', '#0d1c38'),
    C(980, 160, 90, '#10243f', {stroke: '#8fd4f0', strokeWidth: 6}),
    ...Array.from({length: 24}, (_, i) => C((i * 97) % 1280, (i * 53) % 240, 2, '#eaf6ff')),
    RR(860, 210, 180, 28, 10, '#3a4a62'),
    R(0, 430, 1280, 290, '#0d1729'),
    RR(160, 400, 280, 90, 10, '#1b2c47'),
    RR(840, 400, 280, 90, 10, '#1b2c47'),
  ];
}
function buildRailway(p) {
  return [
    R(0, 0, 1280, 720, '#7eb6d8'),
    P('M0 180Q200 80 420 180T860 160T1280 190V280H0Z', '#6a7380'),
    R(0, 250, 1280, 180, '#6a7380'),
    R(0, 424, 1280, 10, '#2a3138'),
    R(0, 452, 1280, 10, '#2a3138'),
    R(0, 478, 1280, 242, '#c8b89a'),
    C(640, 168, 70, '#f4efe0', {stroke: '#243147', strokeWidth: 6}),
    T('11:47', 640, 176, 26, '#243147', {align: 'center', maxWidth: 90}),
    RR(980, 120, 220, 140, 8, '#1b2430'),
    T('DEPARTURES', 1090, 150, 16, '#f2c14e', {align: 'center', maxWidth: 180}),
  ];
}
function buildMiningTown(p) {
  return [
    R(0, 0, 1280, 720, '#d8a070'),
    P('M0 300L180 240L360 290L560 210L780 280L1020 220L1280 270V438H0Z', '#8a5a40'),
    R(0, 438, 1280, 282, '#c4a070'),
    R(80, 218, 160, 220, '#6a4030'),
    R(280, 258, 160, 180, '#7a4a34'),
    R(900, 238, 160, 200, '#5a3828'),
    R(620, 180, 80, 258, '#3a3030'),
    P('M600 180H720L660 120Z', '#4a4038'),
  ];
}
function buildSubmarine(p) {
  return [
    R(0, 0, 1280, 720, '#1a2428'),
    R(0, 0, 1280, 430, '#243238'),
    R(0, 70, 1280, 18, '#4a5a60'),
    R(0, 150, 1280, 14, '#3a4a50'),
    C(280, 220, 86, '#0d2a22', {stroke: '#5be3a1', strokeWidth: 8}),
    C(280, 220, 40, 'none', {stroke: '#7dffb0', strokeWidth: 3}),
    C(980, 180, 46, '#d9dde4', {stroke: '#1b2430', strokeWidth: 5}),
    C(1100, 180, 46, '#d9dde4', {stroke: '#1b2430', strokeWidth: 5}),
    R(0, 430, 1280, 290, '#2a3338'),
  ];
}

const BUILDERS = {
  spaceship: buildSpaceship, moon: buildMoon, courtroom: buildCourtroom, press: buildPress,
  library: buildLibrary, restaurant: buildRestaurant, street: buildStreet, office: buildOffice, interior: buildInterior,
  'dining-room': buildRestaurant, railway: buildRailway, 'mining-town': buildMiningTown, archive: buildLibrary,
  'town-hall': buildTownHall, spacecraft: buildObservatory, orbit: buildMoon, 'detective-office': buildOffice,
  submarine: buildSubmarine, observatory: buildObservatory,
};

// ---------------------------------------------------------------------------
// Finalization: normalize, repair text contrast, inspect, fallback if unsafe.
// ---------------------------------------------------------------------------
function fallbackDoc(width, height, label = 'SCENE') {
  const items = [
    R(0, 0, 1280, 720, lin(0, 0, 0, 720, [[0, '#1b2a44'], [1, '#0d1626']])),
    R(0, 560, 1280, 160, lin(0, 560, 0, 720, [[0, '#26374d'], [1, '#131e2e']])),
    C(1010, 140, 80, rad(1010, 140, 80, [[0, '#ffe9a6'], [1, '#ffe9a600']])),
    C(1010, 140, 42, '#ffe9a6'),
    RR(440, 470, 400, 96, 14, '#0f1c2e', {stroke: '#7df3ff', strokeWidth: 4}),
    T(label, 640, 530, 30, '#fff3cc', {align: 'center', font: 'serif', maxWidth: 360})
  ];
  const W = width, H = height;
  if (W === 1280 && H === 720) return {version: 1, width: W, height: H, items};
  return {version: 1, width: W, height: H, items: [G(items, {transform: {scaleX: W / 1280, scaleY: H / 720}})]};
}

function clampSize(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(VECTOR_LIMITS.minSize, Math.min(VECTOR_LIMITS.maxSize, Math.round(n)));
}

export function finishVectorArt(raw, {width, height, logicalWidth = BACKDROP_WIDTH, logicalHeight = BACKDROP_HEIGHT} = {}) {
  const W = clampSize(width ?? raw?.width, logicalWidth), H = clampSize(height ?? raw?.height, logicalHeight);
  try {
    let items = raw.items;
    if (W !== logicalWidth || H !== logicalHeight) {
      // Keep the logical composition, scaled through one wrapper group.
      if (items.length + 1 <= VECTOR_LIMITS.maxItems) {
        items = [G(items, {transform: {scaleX: round(W / logicalWidth, 4), scaleY: round(H / logicalHeight, 4)}})];
      }
    }
    const doc = {version: 1, width: W, height: H, items};
    const normalized = normalizeVectorArt(doc, {label: 'backdrop'});
    const repaired = repairVectorArt(normalized);
    if (inspectVectorArt(repaired.art).ok) return repaired.art;
    return finishVectorArt({items: fallbackDoc(1280, 720).items.slice()}, {width: W, height: H});
  } catch {
    try {
      const fb = fallbackDoc(W, H);
      const normalized = normalizeVectorArt(fb);
      const fixed = repairVectorArt(normalized);
      return inspectVectorArt(fixed.art).ok ? fixed.art : normalized;
    } catch {
      return normalizeVectorArt({
        version: 1, width: 64, height: 64,
        items: [{kind: 'rect', x: 0, y: 0, w: 64, h: 64, fill: '#1b2a44'}]
      });
    }
  }
}

function sceneSigns(text, set = '') {
  const t = String(text ?? '').toLowerCase();
  const found = [];
  const table = [['CAFE', /cafe|coffee|bakery|espresso|bistro/], ['BOOKS', /book|library|news|press|archive/], ['MARKET', /market|grocery|shop|store|fruit/],
    ['FLOWERS', /flower|florist|garden/], ['HOTEL', /hotel|inn|lodge/], ['THEATER', /theater|theatre|cinema|studio/],
    ['PHARMACY', /pharmacy|clinic|doctor|drug/], ['HARDWARE', /hardware|repair|workshop|supply/], ['BANK', /bank|finance|credit/], ['BISTRO', /diner|restaurant|tavern/]];
  for (const [label, re] of table) if (re.test(t)) found.push(label);
  if (set === 'street') {
    for (const filler of ['CAFE', 'BOOKS', 'MARKET']) if (!found.includes(filler)) found.push(filler);
  }
  return found.slice(0, 3);
}

/**
 * Procedurally compose a declarative vector backdrop for a scene description.
 * Returns valid, contrast-inspected vectorArt (lib/vector-art.mjs), 1280x720 by default.
 */
export function createBackdrop({description = '', location = '', lighting = '', palette = null, era = '', seed = '', width = BACKDROP_WIDTH, height = BACKDROP_HEIGHT} = {}) {
  const W = clampSize(width, BACKDROP_WIDTH), H = clampSize(height, BACKDROP_HEIGHT);
  try {
    const {set, variant} = detectBackdropSet({description, location});
    const detectedEra = detectEra(era, description);
    const eraKey = detectedEra !== 'modern' ? detectedEra : 'modern';
    const light = parseLighting(lighting, 'day');
    const roles = gradeRoles(PALETTES[set] ?? PALETTES.interior, {lighting: light, era: eraKey, palette});
    const ctx = {
      rng: seededRng(`${seed}|${set}|${variant}|${light}|${eraKey}`), variant, lighting: light,
      signs: sceneSigns(description, set), label: cleanText(location || set)
    };
    const builder = BUILDERS[set] ?? buildInterior;
    const items = builder(roles, ctx);
    return finishVectorArt({items}, {width: W, height: H});
  } catch {
    return finishVectorArt({items: []}, {width: W, height: H});
  }
}

/**
 * Backdrop for a screenplay scene. Accepts an already valid `scene.backdrop`
 * and otherwise derives description/location/lighting/era/palette from the
 * scene and project `visual` direction.
 */
export function backdropForScene(scene = {}, {visual = {}, seed = ''} = {}) {
  const s = scene ?? {}, v = visual ?? {};
  if (s.backdrop && typeof s.backdrop === 'object') {
    try {
      const normalized = normalizeVectorArt(s.backdrop);
      const fixed = repairVectorArt(normalized);
      if (inspectVectorArt(fixed.art).ok) return fixed.art;
    } catch { /* fall through to procedural generation */ }
  }
  const direction = [v.artDirection, v.style, v.look, v.description, v.paletteName].filter(Boolean).join(' ');
  const description = [
    s.description, s.setting, s.backdropDescription, s.title, direction
  ].filter(Boolean).join('. ');
  const lighting = s.lighting || s.timeOfDay || v.lighting || 'day';
  const palette = s.palette || v.palette || null;
  const era = [s.era, v.era].filter(Boolean).join(' ');
  const key = s.id ?? s.title ?? s.location ?? 'scene';
  return createBackdrop({
    description, location: s.location ?? s.set ?? '', lighting, palette, era,
    seed: `${seed}|${key}`, width: s.backdropWidth, height: s.backdropHeight
  });
}

// ---------------------------------------------------------------------------
// Vector prop artwork (used for original prop specs and Forge fallbacks)
// ---------------------------------------------------------------------------
function propFallbackArt(kind, p) {
  return [
    RR(20, 20, 220, 220, 22, p.dark, {stroke: p.trim, strokeWidth: 6}),
    RR(48, 60, 164, 110, 10, p.screen, {stroke: p.metal, strokeWidth: 5}),
    T('NAV', 130, 126, 34, p.screenText, {align: 'center', font: 'mono', maxWidth: 140}),
    C(70, 198, 12, p.amber, {anim: {type: 'blink', speed: 0.8, phase: 0.1}}),
    C(110, 198, 12, p.red, {anim: {type: 'flicker', speed: 0.7, amplitude: 12, phase: 0.3}}),
    C(150, 198, 12, p.green),
    RR(180, 188, 40, 20, 6, p.accent)
  ];
}
const PROP_ART_PALETTES = {
  console: {dark: '#16253d', trim: '#5d7ea3', screen: '#061320', screenText: '#8ef7e8', metal: '#8fb2d4', amber: '#ffd166', red: '#ff6b5e', green: '#5be3a1', accent: '#37d6e0'},
  'coffee-machine': {body: '#c8d3da', bodyHi: '#eef3f6', dark: '#2a313c', metal: '#9fb3c8', screen: '#10231f', screenText: '#8ef0c0', amber: '#ffd166', red: '#ff6b5e', coffee: '#5b3a2a', steam: '#ffffff', accent: '#d9a441'},
  bookshelf: {frame: '#5b3b26', frameHi: '#7d5436', shelf: '#4a2f1e', spineA: '#c0392b', spineB: '#2e6f8f', spineC: '#d9a441', spineD: '#4f7d63', ink: '#1b120c', text: '#fff3cc', dark: '#3a2518', accent: '#d9a441', trim: '#b07d50'}
};

function heroPropArt(kind, label = '') {
  const key = artKindFromText(kind) === 'generic-hero' && kind !== 'generic-hero' ? kind : (kind || 'generic-hero');
  const ink = '#2a2018';
  const brass = '#c9a227';
  const paper = '#f4efe0';
  const stamp = String(label || '').slice(0, 12).toUpperCase();
  const items = [];
  if (key === 'pocket-watch') {
    items.push(C(110, 128, 62, paper, {stroke: brass, strokeWidth: 8}));
    items.push(C(110, 128, 8, ink));
    items.push(PL([[110, 128], [110, 86]], ink, 4));
    items.push(PL([[110, 128], [142, 140]], brass, 4));
    items.push(RR(96, 48, 28, 18, 6, brass, {stroke: ink, strokeWidth: 3}));
  } else if (key === 'winding-key') {
    items.push(C(78, 110, 28, brass, {stroke: ink, strokeWidth: 5}));
    items.push(C(78, 110, 10, paper));
    items.push(RR(100, 102, 78, 16, 6, brass, {stroke: ink, strokeWidth: 4}));
    items.push(RR(168, 86, 18, 48, 4, brass, {stroke: ink, strokeWidth: 4}));
  } else if (key === 'shift-whistle') {
    items.push(RR(48, 108, 120, 36, 16, brass, {stroke: ink, strokeWidth: 5}));
    items.push(C(168, 126, 22, '#e8d48a', {stroke: ink, strokeWidth: 4}));
    items.push(RR(70, 78, 18, 36, 6, brass, {stroke: ink, strokeWidth: 4}));
  } else if (key === 'toast-spoon') {
    items.push(E(86, 92, 28, 36, '#d08a4c', {stroke: ink, strokeWidth: 4}));
    items.push(RR(78, 120, 16, 110, 8, '#c9843a', {stroke: ink, strokeWidth: 4}));
  } else if (key === 'dish-towel') {
    items.push(RR(40, 48, 140, 180, 8, '#f2efe4', {stroke: ink, strokeWidth: 5}));
    items.push(RR(40, 48, 140, 28, 8, '#d9c7a0'));
    items.push(PL([[58, 110], [160, 110]], '#c4b48a', 3));
    items.push(PL([[58, 140], [160, 140]], '#c4b48a', 3));
  } else if (key === 'worn-shoebox') {
    items.push(RR(36, 88, 148, 92, 8, '#8a6238', {stroke: ink, strokeWidth: 5}));
    items.push(RR(28, 68, 164, 28, 6, '#a67845', {stroke: ink, strokeWidth: 5}));
    items.push(T(stamp || 'SHOES', 110, 140, 16, paper, {align: 'center', maxWidth: 120}));
  } else if (key === 'foundation-stone') {
    items.push(PG([[40, 170], [70, 70], [160, 62], [186, 168]], '#8d8478', {stroke: ink, strokeWidth: 5}));
    items.push(T(stamp || '1892', 112, 128, 16, paper, {align: 'center', maxWidth: 90}));
  } else if (key === 'storage-tin') {
    items.push(RR(58, 70, 104, 140, 10, '#9aa5b8', {stroke: ink, strokeWidth: 5}));
    items.push(RR(52, 58, 116, 22, 6, '#c5ced8', {stroke: ink, strokeWidth: 4}));
  } else if (key === 'traffic-cone') {
    items.push(PG([[110, 36], [168, 196], [52, 196]], '#e36b2c', {stroke: ink, strokeWidth: 5}));
    items.push(RR(46, 188, 128, 22, 4, '#f0d7a2', {stroke: ink, strokeWidth: 4}));
    items.push(RR(78, 108, 64, 16, 3, '#fff3cc'));
  } else if (key === 'brass-ticket') {
    items.push(RR(42, 78, 136, 84, 8, brass, {stroke: ink, strokeWidth: 5}));
    items.push(C(58, 120, 8, paper));
    items.push(PL([[78, 104], [156, 104]], ink, 3));
    items.push(PL([[78, 128], [146, 128]], ink, 3));
  } else if (key === 'swinging-cage') {
    items.push(PL([[110, 28], [110, 58]], ink, 4));
    items.push(RR(62, 58, 96, 140, 10, '#8a9098', {stroke: ink, strokeWidth: 5}));
    for (const x of [78, 98, 118, 138]) items.push(PL([[x, 66], [x, 188]], ink, 3));
  } else if (key === 'sonar-screen') {
    items.push(C(110, 120, 78, '#0d2a22', {stroke: '#3d6b58', strokeWidth: 8}));
    items.push(C(110, 120, 48, 'none', {stroke: '#5be3a1', strokeWidth: 3}));
    items.push(PL([[110, 120], [156, 86]], '#7dffb0', 3));
  } else if (key === 'pressure-gauge') {
    items.push(C(110, 118, 70, '#d9dde4', {stroke: ink, strokeWidth: 6}));
    items.push(C(110, 118, 8, ink));
    items.push(PL([[110, 118], [148, 86]], '#b42318', 4));
  } else if (key === 'telescope') {
    items.push(RR(48, 96, 124, 28, 10, '#3a4a62', {stroke: ink, strokeWidth: 4}));
    items.push(RR(150, 88, 28, 44, 8, brass, {stroke: ink, strokeWidth: 4}));
    items.push(PL([[90, 124], [70, 196]], ink, 5));
    items.push(PL([[120, 124], [150, 196]], ink, 5));
  } else if (key === 'periscope') {
    items.push(RR(96, 36, 28, 118, 8, brass, {stroke: ink, strokeWidth: 5}));
    items.push(RR(96, 36, 62, 28, 8, brass, {stroke: ink, strokeWidth: 5}));
    items.push(RR(138, 28, 34, 22, 6, '#7ec8e3', {stroke: ink, strokeWidth: 4}));
    items.push(RR(78, 146, 64, 22, 8, brass, {stroke: ink, strokeWidth: 5}));
    items.push(RR(70, 164, 80, 36, 8, '#8a6238', {stroke: ink, strokeWidth: 4}));
    items.push(C(110, 182, 8, '#2a2018'));
  } else if (key === 'bound-book' || key === 'station-clock' || key === 'historical-map') {
    if (key === 'bound-book') {
      items.push(RR(58, 48, 108, 156, 6, '#6b3a2a', {stroke: ink, strokeWidth: 5}));
      items.push(RR(70, 60, 84, 132, 3, paper));
      items.push(PL([[78, 88], [146, 88]], '#c9b48a', 3));
      const bookLabel = String(label || 'CASEBOOK').toUpperCase().split(/\s+/).slice(0, 2).join(' ').slice(0, 16);
      items.push(T(bookLabel, 112, 150, 13, ink, {align: 'center', maxWidth: 78}));
    } else if (key === 'station-clock') {
      items.push(C(110, 118, 70, paper, {stroke: brass, strokeWidth: 8}));
      items.push(PL([[110, 118], [110, 78]], ink, 4));
      items.push(PL([[110, 118], [142, 132]], brass, 4));
    } else {
      items.push(RR(40, 56, 140, 140, 6, '#e7d7a8', {stroke: ink, strokeWidth: 5}));
      items.push(PL([[58, 150], [96, 96], [140, 128], [164, 78]], '#3d6b58', 4));
    }
  } else if (key === 'coffee-machine') {
    return null;
  } else if (key === 'cake') {
    items.push(RR(58, 118, 104, 70, 8, '#f2d6a2', {stroke: ink, strokeWidth: 5}));
    items.push(RR(70, 78, 80, 48, 8, '#f7efe0', {stroke: ink, strokeWidth: 4}));
    items.push(C(110, 70, 8, '#e85243'));
  } else if (key === 'podium') {
    items.push(RR(70, 70, 80, 28, 4, '#6b4a32', {stroke: ink, strokeWidth: 4}));
    items.push(PG([[78, 98], [142, 98], [158, 200], [62, 200]], '#5a3a28', {stroke: ink, strokeWidth: 5}));
  } else {
    // Distinct silhouette from the label hash so unmatched props are never the same cream card.
    const hue = [...String(label || key)].reduce((n, ch) => n + ch.charCodeAt(0), 0);
    const fill = ['#3d6b8a', '#8a4a38', '#4f7d63', '#6b4a78'][hue % 4];
    items.push(PG([[110, 40], [176, 120], [110, 200], [44, 120]], fill, {stroke: ink, strokeWidth: 5}));
    items.push(C(110, 120, 18, brass, {stroke: ink, strokeWidth: 3}));
  }
  return {version: 1, width: 220, height: 240, items};
}

/**
 * Create a small valid vector artwork for an original vector prop.
 * Supported kinds: console, coffee-machine, bookshelf. Unknown kinds get a
 * distinct hero-prop drawing rather than a shipping crate. Always passes inspectVectorArt.
 */
export function createPropArt(kind = 'console', {label = ''} = {}) {
  const key = String(kind || label || 'console').toLowerCase();
  const resolved = artKindFromText(`${kind} ${label}`);
  let raw;
  const recipe = key === 'coffee-machine' || key === 'console' || key === 'bookshelf' ? undefined : findVectorPropRecipe(key);
  const heroKey = resolved !== 'generic-hero' ? resolved : key;
  if (heroKey !== 'coffee-machine' && heroKey !== 'console' && heroKey !== 'bookshelf' && (resolved !== 'generic-hero' || !recipe)) {
    const hero = heroPropArt(heroKey, label || kind);
    if (hero) return finishVectorArt(hero, {width: hero.width, height: hero.height, logicalWidth: hero.width, logicalHeight: hero.height});
  }
  if (recipe) {
    const params = resolveRecipeParams(recipe, label ? {label: String(label).slice(0, 40)} : {});
    const built = buildRecipeArt(recipe, params);
    const normalized = normalizeVectorArt({version: 1, ...built});
    const repaired = repairVectorArt(normalized);
    return inspectVectorArt(repaired.art).ok ? repaired.art : normalized;
  }
  if (key === 'coffee-machine') {
    const p = PROP_ART_PALETTES['coffee-machine'];
    raw = {width: 220, height: 280, items: [
      RR(20, 30, 180, 232, 20, p.body, {stroke: p.dark, strokeWidth: 6}),
      RR(36, 44, 148, 46, 10, p.bodyHi, {stroke: p.dark, strokeWidth: 4}),
      C(66, 68, 9, p.green, {anim: {type: 'blink', speed: 0.8, phase: 0.1}}),
      C(92, 68, 9, p.amber, {anim: {type: 'flicker', speed: 0.6, amplitude: 10, phase: 0.4}}),
      C(118, 68, 9, p.red),
      RR(60, 104, 100, 34, 8, p.screen, {stroke: p.dark, strokeWidth: 4}),
      T('BREW', 110, 128, 19, p.screenText, {align: 'center', font: 'mono', maxWidth: 88}),
      RR(60, 146, 12, 24, 4, p.metal),
      RR(148, 146, 12, 24, 4, p.metal),
      PG([[66, 178], [154, 178], [142, 240], [78, 240]], p.coffee, {stroke: p.dark, strokeWidth: 5}),
      RR(52, 236, 116, 22, 6, p.dark),
      RR(108, 186, 18, 22, 6, p.metal),
      C(110, 166, 22, '#ffffff', {opacity: 0.35, anim: {type: 'steam', speed: 0.45, amplitude: 42, phase: 0.2}}),
      C(96, 166, 14, '#ffffff', {opacity: 0.3, anim: {type: 'steam', speed: 0.5, amplitude: 52, phase: 0.55}})
    ]};
    if (label) { raw.items.push(RR(40, 8, 140, 26, 8, p.dark)); raw.items.push(T(String(label).slice(0, 16).toUpperCase(), 110, 27, 15, '#fff3cc', {align: 'center', maxWidth: 126})); }
    raw = {version: 1, ...raw};
  } else if (key === 'bookshelf') {
    const p = PROP_ART_PALETTES.bookshelf;
    const items = [RR(16, 10, 188, 276, 10, p.frame, {stroke: p.ink, strokeWidth: 6})];
    const rng = seededRng('bookshelf');
    const colors = [p.spineA, p.spineB, p.spineC, p.spineD];
    for (let row = 0; row < 4; row++) {
      const sy = 78 + row * 62;
      items.push(R(28, sy, 164, 8, p.frameHi));
      let bx = 34;
      for (let b = 0; b < 6; b++) {
        const bw = round(16 + rng() * 9), bh = round(34 + rng() * 16);
        items.push(RR(round(bx), sy - bh, bw, bh, 2, colors[Math.floor(rng() * colors.length)], {stroke: p.ink, strokeWidth: 2}));
        bx += bw + 3 + rng() * 4;
      }
    }
    raw = {version: 1, width: 220, height: 300, items};
  } else {
    const p = PROP_ART_PALETTES.console;
    raw = {version: 1, width: 260, height: 220, items: [
      RR(14, 24, 232, 180, 22, p.dark, {stroke: p.trim, strokeWidth: 6}),
      RR(36, 42, 188, 92, 10, p.screen, {stroke: p.metal, strokeWidth: 5}),
      T('NAV CONSOLE', 130, 96, 22, p.screenText, {align: 'center', font: 'mono', maxWidth: 168}),
      C(58, 168, 11, p.amber, {anim: {type: 'blink', speed: 0.8, phase: 0.1}}),
      C(92, 168, 11, p.red, {anim: {type: 'flicker', speed: 0.7, amplitude: 12, phase: 0.3}}),
      C(126, 168, 11, p.green),
      RR(156, 158, 54, 20, 6, p.accent, {anim: {type: 'pulse', speed: 0.4, amplitude: 6, phase: 0.2}})
    ]};
    if (label) { raw.items.push(RR(60, 2, 140, 26, 8, p.dark)); raw.items.push(T(String(label).slice(0, 16).toUpperCase(), 130, 21, 15, '#fff3cc', {align: 'center', maxWidth: 126})); }
  }
  return finishVectorArt(raw, {width: raw.width, height: raw.height, logicalWidth: raw.width, logicalHeight: raw.height});
}

// ---------------------------------------------------------------------------
// Scene prop suggestions (storytelling). Every entry is a valid stage prop
// spec: a standard propKind or `kind:"vector"` with original art.
// ---------------------------------------------------------------------------
const PROP_ANCHORS = [
  {x: 176, y: 624, scale: 1}, {x: 1104, y: 624, scale: 1}, {x: 92, y: 566, scale: 0.88},
  {x: 1188, y: 566, scale: 0.88}, {x: 320, y: 470, scale: 0.72}, {x: 960, y: 470, scale: 0.72}, {x: 640, y: 640, scale: 0.8}
];
const SET_DEFAULT_PROPS = {
  spaceship: [{kind: 'vector', art: 'console'}, {kind: 'vector', art: 'console'}, {kind: 'chair', color: '#2b4569'}, {kind: 'clipboard'}],
  moon: [{kind: 'sign', label: 'LUNAR BASE', color: '#1f4e5f'}, {kind: 'box', color: '#9aa5b8'}, {kind: 'lamp'}, {kind: 'clipboard'}],
  courtroom: [{kind: 'podium', color: '#5e3d27'}, {kind: 'mic', color: '#9fb3c8'}, {kind: 'sign', label: 'EXHIBIT A', color: '#1f4e5f'}, {kind: 'clipboard'}, {kind: 'phone'}],
  press: [{kind: 'podium', color: '#5a4034', label: 'PRESS'}, {kind: 'mic', color: '#9fb3c8'}, {kind: 'phone'}, {kind: 'clipboard'}],
  library: [{kind: 'vector', art: 'bookshelf'}, {kind: 'vector', art: 'bookshelf'}, {kind: 'lamp'}, {kind: 'cup'}, {kind: 'clipboard'}],
  restaurant: [{kind: 'table'}, {kind: 'chair'}, {kind: 'cup'}, {kind: 'plant'}, {kind: 'tray'}],
  street: [{kind: 'bench'}, {kind: 'sign', label: 'MAIN ST'}, {kind: 'plant'}, {kind: 'box'}],
  office: [{kind: 'table', label: ''}, {kind: 'chair'}, {kind: 'vector', art: 'coffee-machine'}, {kind: 'phone'}, {kind: 'sign', label: 'OPEN HOUSE'}, {kind: 'plant'}],
  interior: [{kind: 'plant'}, {kind: 'lamp'}, {kind: 'table'}, {kind: 'chair'}, {kind: 'cup'}],
  'dining-room': [{kind: 'table'}, {kind: 'chair'}, {kind: 'cake'}, {kind: 'tray'}, {kind: 'plate'}],
  railway: [{kind: 'clock', label: '11:47'}, {kind: 'bench'}, {kind: 'sign', label: 'PLATFORM'}],
  'mining-town': [{kind: 'sign', label: 'MINE'}, {kind: 'map'}, {kind: 'lamp'}],
  archive: [{kind: 'table'}, {kind: 'map'}, {kind: 'book'}, {kind: 'lamp'}],
  'town-hall': [{kind: 'podium'}, {kind: 'mic'}, {kind: 'pothole', label: 'POTHOLE'}, {kind: 'sign', label: 'DEBATE'}],
  spacecraft: [{kind: 'console'}, {kind: 'viewport'}, {kind: 'chair'}],
  orbit: [{kind: 'planet'}, {kind: 'viewport'}],
  'detective-office': [{kind: 'table'}, {kind: 'notebook'}, {kind: 'phone'}, {kind: 'lamp'}],
};
const INTERIOR_PROP_DEFAULTS = {
  kitchen: [{kind: 'counter'}, {kind: 'pot'}, {kind: 'ladle'}, {kind: 'bowl'}, {kind: 'fridge'}],
  cafe: [{kind: 'counter'}, {kind: 'cup'}, {kind: 'sign', label: 'MENU'}, {kind: 'plant'}],
  classroom: [{kind: 'table'}, {kind: 'chair'}, {kind: 'clipboard'}, {kind: 'sign', label: 'NOTICE'}],
  studio: [{kind: 'lamp'}, {kind: 'chair'}, {kind: 'sign', label: 'ON AIR'}, {kind: 'clipboard'}],
  apartment: [{kind: 'lamp'}, {kind: 'plant'}, {kind: 'cup'}, {kind: 'table'}, {kind: 'phone'}],
  banquet: [{kind: 'table'}, {kind: 'chair'}, {kind: 'cake'}, {kind: 'balloons'}, {kind: 'bouquet'}, {kind: 'tray'}],
  generic: [{kind: 'plant'}, {kind: 'lamp'}, {kind: 'table'}, {kind: 'chair'}, {kind: 'cup'}, {kind: 'sign', label: 'STUDIO'}]
};
const PROP_KEYWORD_RULES = [
  [/(?:railway|station|platform)\s+clock|clock showing 11:47/, {kind: 'clock', label: '11:47'}],
  [/historical map|town map|documentary map/, {kind: 'map'}],
  [/detective notebook|clue notebook|case notes/, {kind: 'notebook'}],
  [/serving plate|dinner plate|dropped plate/, {kind: 'plate'}],
  [/pothole sign|pothole marker|landmark pothole/, {kind: 'pothole', label: 'POTHOLE'}],
  [/spacecraft console|bridge console|ship console/, {kind: 'console'}],
  [/spacecraft viewport|bridge viewport|view[- ]?port/, {kind: 'viewport'}],
  [/orbital planet|second earth/, {kind: 'planet'}],
  [/wedding cake|tiered cake/, {kind: 'vector', art: 'wedding-cake'}],
  [/broken dishwasher|dead dishwasher/, {kind: 'vector', art: 'broken-dishwasher'}],
  [/coffee machine|espresso|coffee maker/, {kind: 'vector', art: 'coffee-machine'}],
  [/\bconsole\b|control panel|computer terminal|workstation|\bterminal\b|nav(?:igation)? (?:screen|desk|console)/, {kind: 'vector', art: 'console'}],
  [/bookshelf|bookcase|shelf of books|row of books|\bbooks\b/, {kind: 'vector', art: 'bookshelf'}],
  [/microphone|\bmic\b|speech|announcement|press conference|briefing/, {kind: 'mic'}],
  [/podium|lectern/, {kind: 'podium'}],
  [/birthday|celebration|\bparty\b|\bcake\b/, {kind: 'cake'}],
  [/balloon/, {kind: 'balloons'}],
  [/bouquet|flowers?\b|wedding/, {kind: 'bouquet'}],
  [/\bcoffee\b|\bcup\b|\bmug\b|tea\b/, {kind: 'cup'}],
  [/telephone|\bphone\b|hotline|receiver/, {kind: 'phone'}],
  [/clipboard|paperwork|notes\b|documents?\b|evidence|manuscript|ledger/, {kind: 'clipboard'}],
  [/\bsign\b|banner|placard|poster|notice board/, {kind: 'sign'}],
  [/\b((?:great\s+)?brass\s+clock(?:\s+pedestal)?|\bclock\b)/, {kind: 'clock', label: 'CLOCK'}],
  [/pocket watch|\bwatch\b/, {kind: 'vector', art: 'pocket-watch'}],
  [/winding key|\bkey\b/, {kind: 'vector', art: 'winding-key'}],
  [/casebook|\bbook\b|journal/, {kind: 'book'}],
  [/\bmap\b|atlas/, {kind: 'map'}],
  [/whistle/, {kind: 'vector', art: 'shift-whistle'}],
  [/spoon|utensil/, {kind: 'vector', art: 'toast-spoon'}],
  [/towel/, {kind: 'vector', art: 'dish-towel'}],
  [/shoebox/, {kind: 'vector', art: 'worn-shoebox'}],
  [/foundation stone|\bstone\b/, {kind: 'vector', art: 'foundation-stone'}],
  [/delivery|\bbox\b|package|parcel|crate/, {kind: 'box'}],
  [/\btray\b|serving platter|appetizers/, {kind: 'tray'}],
  [/\bbowl\b|\bsoup\b/, {kind: 'bowl'}],
  [/\bpot\b|stockpot|cooking/, {kind: 'pot'}],
  [/\bladle\b/, {kind: 'ladle'}],
  [/refrigerator|\bfridge\b/, {kind: 'fridge'}],
  [/dishwasher/, {kind: 'dishwasher'}],
  [/potted plant|\bplant\b|houseplant/, {kind: 'plant'}],
  [/floor lamp|\blamp\b|lantern/, {kind: 'lamp'}],
  [/desk|\btable\b|countertop/, {kind: 'table'}],
  [/\bchair\b|\bseat\b|stool/, {kind: 'chair'}],
  [/bench/, {kind: 'bench'}],
  [/counter|bar top/, {kind: 'counter'}]
];

function propSpecFor(entry, index) {
  const anchor = PROP_ANCHORS[index % PROP_ANCHORS.length];
  const kind = propKinds.includes(entry.kind) ? entry.kind : 'sign';
  const spec = {
    id: `prop-${kind === 'vector' ? String(entry.art || 'art').replace(/[^a-z0-9]+/gi, '-').toLowerCase() : kind}-${index + 1}`,
    kind, x: anchor.x, y: anchor.y, scale: anchor.scale, z: 640 - index * 10
  };
  if (entry.label) spec.label = String(entry.label).slice(0, 40);
  if (entry.color && /^#[\da-f]{6}$/i.test(entry.color)) spec.color = entry.color.toLowerCase();
  if (kind === 'vector') spec.art = createPropArt(entry.art || 'console', {label: entry.label});
  return spec;
}

/**
 * Suggest renderable storytelling props for a scene.
 * @returns {Array<{id:string,kind:string,x:number,y:number,scale:number,color?:string,label?:string,art?:object}>}
 */
export function suggestSceneProps(scene = {}, visual = {}) {
  const s = scene ?? {};
  const lineText = Array.isArray(s.lines) ? s.lines.map(l => `${l?.text ?? ''} ${l?.action ?? ''} ${l?.prop ?? ''}`).join(' ') : '';
  const text = [s.description, s.title, s.action, s.notes, ...(Array.isArray(s.props) ? s.props.map(p => typeof p === 'string' ? p : p?.kind ?? '') : []), lineText].filter(Boolean).join(' ');
  const {set, variant} = detectBackdropSet({description: text, location: s.location ?? s.set ?? ''});
  const direction = visual && typeof visual === 'object' ? [visual.artDirection, visual.props, visual.description].filter(Boolean).join(' ') : '';
  const allText = `${text} ${s.location ?? ''} ${direction}`.toLowerCase();
  const seed = `${s.id ?? s.title ?? set}|${variant}`;
  const chosen = [];
  const seen = new Set();
  const add = entry => {
    const key = entry.kind === 'vector' ? `vector:${entry.art || 'console'}` : entry.kind;
    if (seen.has(key) || chosen.length >= 6) return;
    seen.add(key); chosen.push({...entry});
  };
  // Keyword-driven props first (story beats mentioned in the scene).
  for (const [re, entry] of PROP_KEYWORD_RULES) if (re.test(allText)) add(entry);
  // Scene-set defaults.
  const defaults = set === 'interior' ? (INTERIOR_PROP_DEFAULTS[variant] ?? INTERIOR_PROP_DEFAULTS.generic) : (SET_DEFAULT_PROPS[set] ?? SET_DEFAULT_PROPS.interior);
  for (const entry of defaults) add(entry);
  // Guarantee a sign for sets that benefit from a readable set label when room remains.
  if (chosen.length < 4 && set !== 'library') add({kind: 'sign', label: String(s.title ?? s.location ?? 'STUDIO').slice(0, 24).toUpperCase()});
  return chosen.map((entry, i) => propSpecFor(entry, i));
}

// Draw helper re-exported for tests/tools that already import this module.
export {drawVectorBackdrop};
