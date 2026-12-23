// Showrunner pure contracts: stage definitions, typed JSON contracts, objective
// critique/QA helpers and the deterministic MOCK creative provider. No I/O.
//
// The mock provider genuinely executes every creative task from the brief text
// (cast, setting, title, props, dialogue, staging, cues, continuity). It is not
// a language model and makes no network or paid calls.
import {locations, propKinds, propCatalog} from './scenery-vocabulary.mjs';
import {cueTypes} from './graphics.mjs';
import {stockClips, gestures} from './motions.mjs';
import {actingPresets} from './acting.mjs';
import {normalizeCues} from './graphics.mjs';

export const KINDS = Object.freeze(['news', 'talk', 'comedy', 'game', 'documentary']);
export const LIGHTING = Object.freeze(['day', 'dusk', 'night']);
export const EDITORIAL_MODES = Object.freeze(['fiction', 'satire', 'factual']);
export const TONES = Object.freeze(['warm', 'witty', 'suspenseful', 'deadpan', 'earnest']);
export const AUDIENCES = Object.freeze(['family', 'general', 'teens']);
export const SHOTS = Object.freeze(['auto', 'wide', 'left', 'right']);
export const TASK_ROLES = Object.freeze(['creative', 'writing', 'critic', 'director', 'repair']);
export const PROVIDER_KINDS = Object.freeze(['mock', 'model']);
export const EVIDENCE_MODES = Object.freeze(['none', 'job', 'mp4']);

export const DEFAULT_BUDGETS = Object.freeze({
  maxStageAttempts: 2,
  stageTimeoutMs: 60000,
  maxProviderCalls: 60,
  maxCostUsd: 1.0,
  maxJsonRepairs: 2,
  maxRevisions: 2,
  maxRepairs: 2,
  maxProductionRetries: 2,
  wallTimeMs: 900000,
});

export const BUDGET_LIMITS = Object.freeze({
  maxStageAttempts: [1, 5],
  stageTimeoutMs: [50, 600000],
  maxProviderCalls: [1, 500],
  maxCostUsd: [0, 1000],
  maxJsonRepairs: [0, 4],
  maxRevisions: [0, 5],
  maxRepairs: [0, 4],
  maxProductionRetries: [0, 5],
  wallTimeMs: [100, 3600000],
});

export const STAGE_IDS = Object.freeze([
  'brief.interpret', 'research.retrieve', 'premise', 'outline', 'screenplay', 'script.review',
  'breakdown', 'assets.fulfill', 'staging', 'cinematography', 'storyboard', 'qa.review',
  'render', 'editorial.review', 'publish.schedule', 'continuity.publish', 'harvest.import',
]);

// ---------------------------------------------------------------------------
// JSON contract validator (small, closed subset; deterministic error messages)
// ---------------------------------------------------------------------------
function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

export function validateSchema(schema, value, path = '$') {
  const errors = [];
  const fail = message => { errors.push(`${path}: ${message}`); };
  if (schema === true || schema === undefined) return errors;
  if (typeof schema === 'function') {
    const result = schema(value, path);
    if (result) errors.push(...(Array.isArray(result) ? result : [String(result)]));
    return errors;
  }
  if (schema && typeof schema === 'object' && Array.isArray(schema.enum)) {
    if (!schema.enum.includes(value)) fail(`expected one of ${schema.enum.map(v => JSON.stringify(v)).join(', ')}`);
    return errors;
  }
  if (schema && typeof schema === 'object' && Object.hasOwn(schema, 'const')) {
    if (value !== schema.const) fail(`expected ${JSON.stringify(schema.const)}`);
    return errors;
  }
  if (!schema || typeof schema !== 'object') return errors;
  if (Array.isArray(schema.anyOf)) {
    if (!schema.anyOf.some(branch => validateSchema(branch, value, path).length === 0)) {
      fail('value does not match any allowed shape');
    }
    return errors;
  }
  if (value === null) {
    if (schema.type !== 'null' && !(Array.isArray(schema.type) && schema.type.includes('null'))) fail('expected non-null value');
    return errors;
  }
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  const typeOk = !types.length || types.some(type => {
    switch (type) {
      case 'object': return isObj(value);
      case 'array': return Array.isArray(value);
      case 'string': return typeof value === 'string';
      case 'number': return typeof value === 'number' && Number.isFinite(value);
      case 'integer': return Number.isInteger(value);
      case 'boolean': return typeof value === 'boolean';
      case 'null': return value === null;
      case 'any': return true;
      default: return true;
    }
  });
  if (!typeOk) { fail(`expected ${types.join(' or ')}`); return errors; }
  if (types.includes('string') && typeof value === 'string') {
    const length = Array.from(value).length;
    if (schema.min !== undefined && length < schema.min) fail(`expected at least ${schema.min} characters`);
    if (schema.max !== undefined && length > schema.max) fail(`expected at most ${schema.max} characters`);
    if (schema.pattern && !schema.pattern.test(value)) fail(`does not match ${schema.pattern}`);
  }
  if (typeof value === 'number') {
    if (schema.min !== undefined && value < schema.min) fail(`expected >= ${schema.min}`);
    if (schema.max !== undefined && value > schema.max) fail(`expected <= ${schema.max}`);
    if (types.includes('integer') && !Number.isInteger(value)) fail('expected an integer');
  }
  if (Array.isArray(value)) {
    if (schema.min !== undefined && value.length < schema.min) fail(`expected at least ${schema.min} items`);
    if (schema.max !== undefined && value.length > schema.max) fail(`expected at most ${schema.max} items`);
    if (schema.items) value.forEach((entry, i) => {
      errors.push(...validateSchema(schema.items, entry, `${path}[${i}]`));
    });
  }
  if (isObj(value)) {
    const props = schema.props || {};
    if (Array.isArray(schema.required)) for (const key of schema.required) {
      if (!Object.hasOwn(value, key)) fail(`missing required property "${key}"`);
    }
    for (const key of Object.keys(value)) {
      if (!Object.hasOwn(props, key)) {
        if (schema.additional === true) continue;
        fail(`unexpected property "${key}"`);
        continue;
      }
      errors.push(...validateSchema(props[key], value[key], `${path}.${key}`));
    }
  }
  return errors;
}

export function checkContract(schema, value, label = 'value') {
  const errors = validateSchema(schema, value);
  if (errors.length) {
    const error = new Error(`${label} failed contract validation: ${errors.slice(0, 4).join('; ')}`);
    error.code = 'validation_error';
    error.details = errors.slice(0, 12);
    throw error;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Contract building blocks / schemas
// ---------------------------------------------------------------------------
const str = (min, max, extra = {}) => ({type: 'string', min, max, ...extra});
const num = (min, max) => ({type: 'number', min, max});
const int = (min, max) => ({type: 'integer', min, max});
const bool = () => ({type: 'boolean'});
const arr = (items, min, max) => ({type: 'array', items, min, max});
const obj = (props, required = Object.keys(props), extra = {}) => ({type: 'object', props, required, ...extra});
const nullable = schema => ({anyOf: [schema, {type: 'null'}]});
export const HEX = /^#[0-9a-fA-F]{6}$/;
export const SLUG = /^[a-z][a-z0-9-]{0,31}$/;
export const KEY = /^[a-z0-9][a-z0-9-]{0,39}$/;

export const SCHEMAS = {
  briefInterpret: obj({
    title: str(1, 120),
    logline: str(8, 300),
    format: obj({
      kind: {enum: [...KINDS]},
      durationSeconds: num(8, 120),
      lineCount: int(4, 40),
      tone: {enum: [...TONES]},
      audience: {enum: [...AUDIENCES]},
      editorialMode: {enum: [...EDITORIAL_MODES]},
    }),
    cast: arr(obj({name: str(1, 48), role: str(1, 100)}), 1, 8),
    themes: arr(str(1, 60), 1, 6),
    constraints: arr(str(1, 160), 0, 8),
  }),
  research: obj({
    universe: obj({
      characters: arr(obj({
        name: str(1, 48), bio: str(0, 2000), emotion: str(0, 128), personality: str(0, 500),
        goals: str(0, 500), appearance: str(0, 500), history: str(0, 2000), direction: str(0, 500),
      }, ['name'], {additional: true}), 0, 50),
      relationships: arr(obj({from: str(1, 48), to: str(1, 48), label: str(1, 500)}, ['from', 'to', 'label'], {additional: true}), 0, 100),
      publishedEvents: arr(obj({id: str(1, 128), episodeId: str(1, 96), summary: str(1, 2000)}, ['id', 'episodeId', 'summary'], {additional: true}), 0, 100),
      knowledge: {type: 'object', additional: true, props: {}},
    }),
    library: obj({
      hits: arr(obj({
        type: str(1, 32), id: str(1, 128), version: str(1, 32), name: str(1, 160), query: str(1, 200),
      }), 0, 60),
      counts: {type: 'object', additional: true, props: {}},
      queries: arr(str(1, 200), 0, 40),
    }),
    notes: arr(str(1, 300), 0, 20),
  }),
  premise: obj({
    title: str(1, 120),
    logline: str(8, 300),
    premise: str(10, 1200),
    setting: {enum: [...locations]},
    themes: arr(str(1, 60), 1, 6),
    characters: arr(obj({
      name: str(1, 48), role: str(1, 100), want: str(1, 160), flaw: str(1, 120),
    }), 1, 8),
    conflict: str(5, 300),
    resolution: str(5, 300),
    twist: str(1, 200),
  }, ['title', 'logline', 'premise', 'setting', 'themes', 'characters', 'conflict', 'resolution']),
  outline: obj({
    scenes: arr(obj({
      id: str(1, 32, {pattern: SLUG}),
      title: str(1, 60),
      location: {enum: [...locations]},
      lighting: {enum: [...LIGHTING]},
      purpose: str(1, 160),
      beats: arr(str(1, 160), 1, 5),
      cast: arr(str(1, 48), 1, 8),
      targetLines: int(1, 20),
    }), 1, 6),
  }),
  screenplay: obj({
    lines: arr(obj({
      sceneId: str(1, 40),
      speaker: nullable(str(1, 48)),
      text: str(0, 240),
      duration: num(1, 15),
      action: str(1, 160),
    }, ['sceneId', 'speaker', 'text', 'duration']), 4, 60),
  }),
  critique: obj({
    verdict: {enum: ['accept', 'revise']},
    issues: arr(obj({
      code: str(1, 48),
      severity: {enum: ['error', 'warning']},
      line: nullable(int(0, 59)),
      message: str(1, 300),
    }, ['code', 'severity', 'message']), 0, 20),
    notes: str(0, 600),
  }),
  propSpec: obj({
    kind: {enum: [...propKinds]},
    color: str(7, 7, {pattern: HEX}),
    label: str(1, 40),
    name: str(1, 60),
    scale: num(0.01, 20),
    reuse: bool(),
  }, ['kind']),
  breakdown: obj({
    cast: arr(obj({id: str(1, 32, {pattern: SLUG}), name: str(1, 48), role: str(1, 100)}), 1, 8),
    scenes: arr(obj({
      id: str(1, 32, {pattern: SLUG}), title: str(1, 60), location: {enum: [...locations]},
      lighting: {enum: [...LIGHTING]}, cast: arr(str(1, 32, {pattern: SLUG}), 0, 8),
    }), 1, 6),
    assetNeeds: arr(obj({
      key: str(1, 40, {pattern: KEY}),
      sceneId: str(1, 32, {pattern: SLUG}),
      type: {enum: ['prop']},
      description: str(4, 300),
      spec: obj({
        kind: {enum: [...propKinds]},
        color: str(7, 7, {pattern: HEX}),
        label: str(1, 40),
        name: str(1, 60),
        scale: num(0.01, 20),
        reuse: bool(),
      }, ['kind']),
    }), 1, 12),
  }, ['cast', 'scenes', 'assetNeeds']),
  discovery: obj({
    searched: arr(obj({
      key: str(1, 40), query: str(1, 200),
      matches: arr(obj({id: str(1, 128), version: str(1, 32), name: str(1, 160), type: str(1, 32)}), 0, 10),
    }), 0, 12),
    existing: arr(obj({key: str(1, 40), id: str(1, 128), version: str(1, 32)}), 0, 12),
    likelyMissing: arr(str(1, 40), 0, 12),
  }),
  staging: obj({
    actors: arr(obj({id: str(1, 32, {pattern: SLUG}), name: str(1, 48), role: str(1, 100)}), 1, 8),
    scenes: arr(obj({
      id: str(1, 32, {pattern: SLUG}),
      placements: arr(obj({
        actorId: str(1, 32, {pattern: SLUG}), x: num(0, 1280), y: num(0, 720),
        scale: num(0.25, 2), flip: bool(),
      }, ['actorId', 'x', 'y']), 1, 8),
    }), 1, 6),
    lines: arr(obj({
      index: int(0, 59),
      sceneId: str(1, 32, {pattern: SLUG}),
      actorId: nullable(str(1, 32, {pattern: SLUG})),
      shot: {enum: [...SHOTS]},
      focus: arr(str(1, 40), 0, 3),
      zoom: num(0.5, 5),
      acting: obj({
        action: {enum: [...actingPresets]}, reaction: {enum: [...actingPresets]}, intensity: num(0, 1),
      }),
      performances: {type: 'object', additional: true, props: {}},
    }, ['index', 'sceneId', 'actorId', 'shot']), 4, 60),
  }),
  cinematography: obj({
    cues: arr({type: 'object', additional: true, props: {}}, 0, 12),
    coverage: arr(obj({
      line: int(0, 59), shot: {enum: [...SHOTS]}, focus: arr(str(1, 40), 0, 3), zoom: num(0.5, 5),
    }, ['line']), 0, 40),
    sound: obj({
      dialogue: {enum: ['captions-only']},
      voice: {enum: ['disabled']},
      music: str(0, 80),
      ambience: str(0, 80),
      effects: arr(obj({line: int(0, 59), cue: str(1, 60)}), 0, 8),
    }, ['dialogue', 'voice', 'music', 'ambience']),
    markers: arr(obj({time: num(0, 15000), label: str(1, 80)}), 0, 20),
  }, ['cues', 'coverage', 'sound']),
  qaReview: obj({
    verdict: {enum: ['pass', 'repair']},
    issues: arr(obj({
      code: str(1, 48), severity: {enum: ['error', 'warning']}, message: str(1, 300),
      target: {enum: ['screenplay', 'staging', 'cinematography', 'general']},
    }, ['code', 'severity', 'message']), 0, 20),
    notes: str(0, 600),
  }),
  qaRepair: obj({
    summary: str(1, 300),
    screenplay: {type: 'object', additional: true, props: {}},
    staging: {type: 'object', additional: true, props: {}},
    cinematography: {type: 'object', additional: true, props: {}},
  }, ['summary']),
  continuity: obj({
    proposals: arr(obj({
      summary: str(5, 2000),
      witnesses: arr(str(1, 48), 1, 8),
      reaction: obj({
        name: str(1, 48), emotion: str(1, 128), goals: str(1, 500), appearance: str(1, 500),
      }, ['name']),
      relationship: obj({from: str(1, 48), to: str(1, 48), label: str(1, 128)}, ['from', 'to', 'label']),
    }, ['summary', 'witnesses']), 0, 4),
  }),
};

// ---------------------------------------------------------------------------
// Objective script checks (shared by mock critique, revision gate and QA)
// ---------------------------------------------------------------------------
export function countWords(text) { return String(text).trim().split(/\s+/).filter(Boolean).length; }
export function readingSpeed(text, duration) {
  return {cps: Array.from(String(text)).length / duration, wpm: countWords(text) * 60 / duration};
}
export function critiqueScreenplay(lines, format, scenes = []) {
  const issues = [];
  const seen = new Map();
  const sceneIds = new Set(scenes.map(s => s.id));
  let spoken = 0;
  for (const [index, line] of lines.entries()) {
    if (line.speaker === null) continue;
    spoken++;
    if (!String(line.text).trim()) issues.push({code: 'empty_line', severity: 'error', line: index, message: 'Spoken line has no text'});
    const {cps, wpm} = readingSpeed(line.text, line.duration);
    if (cps > 20) issues.push({code: 'pace', severity: 'error', line: index, message: `${cps.toFixed(1)} characters/s exceeds 20`});
    if (wpm > 210 || (line.duration >= 5 && wpm < 60)) {
      issues.push({code: 'pace_wpm', severity: 'error', line: index, message: `${Math.round(wpm)} words/min is outside 60–210`});
    }
    const key = String(line.text).normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
    if (key && seen.has(key)) issues.push({code: 'repeat_line', severity: 'error', line: index, message: `Repeats line ${seen.get(key) + 1}`});
    else if (key) seen.set(key, index);
    if (sceneIds.size && !sceneIds.has(line.sceneId)) {
      issues.push({code: 'unknown_scene', severity: 'error', line: index, message: `Unknown scene ${line.sceneId}`});
    }
  }
  if (spoken < 3) issues.push({code: 'too_short', severity: 'error', line: null, message: 'Fewer than three spoken lines'});
  if (format && spoken < Math.max(3, Math.floor(format.lineCount * 0.5))) {
    issues.push({code: 'line_count', severity: 'warning', line: null, message: `Only ${spoken} spoken lines for target ${format.lineCount}`});
  }
  return issues;
}
export function errorIssues(issues) { return issues.filter(issue => issue.severity === 'error'); }

// ---------------------------------------------------------------------------
// Deterministic helpers
// ---------------------------------------------------------------------------
export function hashString(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
const pick = (list, seed) => list[seed % list.length];
const cap = word => word ? word[0].toUpperCase() + word.slice(1) : word;
const slugify = (text, fallback = 'item') => {
  const slug = String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  return /^[a-z]/.test(slug) ? slug : `${fallback}-${slug || 'x'}`.slice(0, 32);
};

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'with', 'for', 'about', 'that', 'this',
  'is', 'are', 'be', 'who', 'when', 'where', 'while', 'after', 'before', 'they', 'their', 'must', 'should', 'make',
  'create', 'write', 'episode', 'short', 'show', 'series', 'please', 'new', 'original', 'into', 'from', 'at', 'by',
  'as', 'it', 'its', 'but', 'not', 'our', 'we', 'you', 'your', 'has', 'have', 'will', 'can', 'one', 'two', 'three',
  'argue', 'argues', 'fight', 'fights', 'struggle', 'struggles', 'debate', 'debates', 'discuss', 'discusses',
  'learn', 'learns', 'teach', 'teaches', 'find', 'finds', 'lose', 'loses', 'win', 'wins', 'keep', 'keeps',
  'save', 'saves', 'hide', 'hides', 'share', 'shares', 'want', 'wants', 'need', 'needs', 'try', 'tries',
  'plan', 'plans', 'discover', 'discovers', 'search', 'searches', 'race', 'races', 'wait', 'waits', 'work', 'works',
  'meet', 'meets', 'help', 'helps', 'love', 'loves', 'hate', 'hates', 'miss', 'misses', 'chase', 'chases', 'solve', 'solves']);

const LOCATION_WORDS = [
  [/railway station|train station|railway platform|station platform|\brailway\b|train_station|railway_platform/i, 'railway'],
  [/abandoned (?:mining )?town|mining town|ghost town|mining_town|abandoned_town/i, 'mining-town'],
  [/town[- ]hall|debate stage|debate_stage|council chamber|civic hall/i, 'town-hall'],
  [/retro[- ]sci-?fi(?: lab)?|observatory|retro_scifi_lab|spacecraft|starship/i, 'spacecraft'],
  [/kitchen|cook|chef|soup|dinner/i, 'kitchen'], [/caf[eé]|coffee|barista/i, 'cafe'], [/park|bench|pond/i, 'park'],
  [/library|book|archive/i, 'library'], [/classroom|school|lesson|teacher/i, 'classroom'], [/studio|broadcast|set\b/i, 'studio'],
  [/street|pier|alley|corner|sidewalk/i, 'street'], [/restaurant|diner|bistro|waiter/i, 'restaurant'],
  [/apartment|home|flat|flatmate|roommate/i, 'apartment'], [/banquet|wedding|hall|reception/i, 'banquet'],
];
const PROP_WORDS = [
  [/clock|pocket watch|winding key/i, 'clock'], [/casebook|\bbook\b|journal/i, 'book'], [/\bmap\b|atlas/i, 'map'],
  [/whistle|spoon|towel|shoebox|foundation stone/i, 'vector'],
  [/cup|mug|coffee/i, 'cup'], [/cake|birthday|wedding/i, 'cake'], [/fridge|refrigerator/i, 'fridge'],
  [/milk|carton/i, 'carton'], [/soup|pot|stew/i, 'pot'], [/ladle/i, 'ladle'], [/bowl/i, 'bowl'], [/tray|platter/i, 'tray'],
  [/bouquet|flowers?/i, 'bouquet'], [/balloon/i, 'balloons'], [/podium/i, 'podium'], [/clipboard|form|inspection/i, 'clipboard'],
  [/phone|telephone/i, 'phone'], [/dishwasher/i, 'dishwasher'], [/sign|placard|notice/i, 'sign'], [/microphone|mic\b/i, 'mic'],
  [/plant|fern|flowerpot/i, 'plant'], [/lamp|lantern/i, 'lamp'], [/box|parcel|package/i, 'box'], [/chair|seat/i, 'chair'],
  [/table|desk/i, 'table'], [/counter|till/i, 'counter'], [/bench/i, 'bench'],
];
const STARTER_PROPS = new Set(['fridge', 'carton', 'cup', 'cake', 'dishwasher', 'tray', 'bouquet', 'balloons', 'podium', 'clipboard', 'pot', 'ladle', 'bowl', 'phone', 'clock', 'map', 'book']);
const SIGNATURE_COLORS = ['#f0b24a', '#5cc8ff', '#ff7a9c', '#8de08a', '#c79bff', '#ff9f5a'];
const EMBLEMS = ['Truce', 'Signal', 'Recipe', 'Gamble', 'Promise', 'Riddle', 'Detour', 'Ledger'];
const NAME_POOL = ['Mara', 'Theo', 'Juno', 'Inez', 'Owen', 'Priya', 'Felix', 'Noor', 'Dante', 'Wren'];
const DEFAULT_LOCATIONS = ['cafe', 'studio', 'park', 'kitchen'];
const ROLES = ['owner', 'newcomer', 'regular', 'apprentice', 'skeptic', 'neighbour', 'inspector', 'rival'];
const ACTIONS = ['auto', 'present', 'wave', 'nod', 'think', 'skeptical'];
const REACTIONS = ['auto', 'nod', 'skeptical', 'laugh', 'surprised'];
const THEME_WORDS = [
  [/trust|honest|truth|promise/i, 'trust'], [/friend|friendship|loyal/i, 'friendship'], [/family|sister|brother|mother|father/i, 'family'],
  [/ambition|dream|career|work/i, 'ambition'], [/second chance|forgive|mistake/i, 'second chances'], [/secret|mystery|hidden|missing/i, 'secrets'],
  [/competition|contest|win|prize|trophy/i, 'competition'], [/neighbo|community|together/i, 'community'],
];

export function analyzeBrief(brief, options = {}) {
  const hash = hashString(brief);
  const text = String(brief).trim();
  // Names: explicit cast lists plus later capitalised tokens; fall back to the pool.
  const names = [];
  const addName = raw => {
    const name = cap(String(raw).trim());
    if (!/^[A-Z][a-z]{2,15}$/.test(name) || STOP.has(name.toLowerCase())) return;
    if (locations.includes(name.toLowerCase())) return;
    if (!names.includes(name)) names.push(name);
  };
  const explicit = text.match(/(?:characters?|cast|starring|featuring)\s*:?\s*([A-Z][a-z]+(?:\s*(?:,|and|&)\s*[A-Z][a-z]+)*)/i);
  if (explicit) for (const name of explicit[1].split(/\s*(?:,|and|&)\s*/)) addName(name);
  const STARTERS = new Set(['The', 'This', 'That', 'There', 'These', 'Those', 'When', 'Where', 'While', 'After',
    'Before', 'Every', 'Each', 'Some', 'Most', 'Many', 'Both', 'Each', 'Every', 'Please', 'Write', 'Create', 'Make',
    'Tonight', 'Meanwhile', 'Suddenly', 'Then', 'Later', 'Finally', 'First', 'Last', 'Next', 'Original', 'Short',
    'Episode', 'Series', 'Show', 'Two', 'Three', 'One', 'Our', 'Their', 'They', 'She', 'He', 'Her', 'His', 'But', 'And',
    'During', 'Although', 'Because', 'Inside', 'Outside', 'Under', 'Over', 'About', 'With', 'From', 'Into']);
  let sentenceStart = true;
  for (const token of text.split(/\s+/)) {
    const clean = token.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
    if (clean && /^[A-Z][a-z]{2,15}$/.test(clean) && names.length < 8 && (!sentenceStart || !STARTERS.has(clean))) addName(clean);
    sentenceStart = /[.!?]$/.test(token);
  }
  const pool = [...NAME_POOL.slice(hash % 5), ...NAME_POOL.slice(0, hash % 5)];
  const counted = text.match(/\b(\d+|three|four|five|six|seven|eight)\s+(?:distinct\s+)?(?:characters?|residents?|passengers?|people|cast(?: members)?)\b/i);
  const wordCount = { three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  let inferred = Number.isInteger(options.castSize) ? options.castSize : 0;
  if (!inferred && counted) inferred = /^\d+$/.test(counted[1]) ? Number(counted[1]) : (wordCount[counted[1].toLowerCase()] || 0);
  if (!inferred && /\b(ensemble|trio|three-person|residents|passengers|food critic|townspeople)\b/i.test(text)) inferred = 3;
  if (!inferred && names.length >= 3) inferred = names.length;
  const target = Math.max(1, Math.min(8, inferred || 2));
  for (const name of pool) { if (names.length >= target) break; if (!names.includes(name)) names.push(name); }
  const selected = names.slice(0, 8);
  const locationMatches = LOCATION_WORDS.filter(([pattern]) => pattern.test(text)).map(([, loc]) => loc);
  const location = options.location || locationMatches[0] || pick(DEFAULT_LOCATIONS, hash);
  const secondary = locationMatches[1] && locationMatches[1] !== location ? locationMatches[1]
    : pick(locations.filter(l => l !== location), hash >>> 3);
  const propMatches = PROP_WORDS.filter(([pattern]) => pattern.test(text)).map(([, kind]) => kind);
  const starterProp = options.starterProp || propMatches.find(kind => STARTER_PROPS.has(kind)) || 'cup';
  const signatureProp = propMatches.find(kind => !STARTER_PROPS.has(kind)) || 'sign';
  const themes = THEME_WORDS.filter(([pattern]) => pattern.test(text)).map(([, theme]) => theme);
  if (!themes.length) themes.push(pick(['second chances', 'trust', 'ambition', 'secrets'], hash >>> 5));
  const salient = text.replace(/[^A-Za-z0-9' -]/g, ' ').split(/\s+/).filter(Boolean)
    .filter(word => !STOP.has(word.toLowerCase()) && !selected.some(name => name.toLowerCase() === word.toLowerCase()));
  const titleWords = salient.slice(0, 2).map(cap);
  const title = options.title || `${titleWords.join(' ') || cap(selected[0])} ${pick(EMBLEMS, hash)}`.slice(0, 110);
  const editorialMode = options.editorialMode || 'fiction';
  const kindGuess = /\b(thriller|mystery|suspense|detective|whodunit|submarine)\b/i.test(text) ? 'documentary'
    : /\bdocumentary\b|investigat/i.test(text) ? 'documentary'
    : /\bnews\b|anchor|bulletin/i.test(text) ? 'news'
    : /\btalk show\b|interview/i.test(text) ? 'talk'
    : /\bgame show\b|quiz|contestant/i.test(text) ? 'game'
    : /\bcomedy\b|sitcom|funny/i.test(text) ? 'comedy'
    : /\b(drama|romance)\b/i.test(text) ? 'documentary'
    : 'documentary';
  const lineCount = 8;
  const durationSeconds = Math.max(8, Math.min(120, Math.round(lineCount * 4)));
  return {
    hash, title, location, secondary, starterProp, signatureProp, names: selected, themes,
    editorialMode, kindGuess, lineCount, durationSeconds,
  };
}

// ---------------------------------------------------------------------------
// Deterministic duration helper for the mock writer
// ---------------------------------------------------------------------------
export function safeDuration(text, min = 1.5, max = 9) {
  const chars = Array.from(String(text)).length;
  const words = countWords(text);
  let seconds = Math.max(chars / 13 + 0.7, words / 2.6);
  seconds = Math.max(min, Math.min(max, seconds));
  return Math.round(seconds * 2) / 2;
}

// ---------------------------------------------------------------------------
// MOCK creative provider: one deterministic function per structured task.
// `ctx.repair` marks JSON-repair calls, `ctx.input` is the validated stage input.
// Tests may wrap or override this provider; it never fakes success.
// ---------------------------------------------------------------------------
export function mockCreative(task, input, ctx = {}) {
  switch (task) {
    case 'brief.interpret': return mockBrief(input);
    case 'premise': return mockPremise(input);
    case 'outline': return mockOutline(input);
    case 'screenplay': return mockScreenplay(input, 0);
    case 'critique': return mockCritique(input);
    case 'screenplay.revise': return mockScreenplay(input, 1);
    case 'breakdown': return mockBreakdown(input);
    case 'staging': return mockStaging(input);
    case 'cinematography': return mockCinematography(input);
    case 'qa.review': return mockQaReview(input);
    case 'qa.repair': return mockQaRepair(input);
    case 'continuity.propose': return mockContinuity(input);
    default: throw new Error(`Unknown mock creative task: ${task}`);
  }
}
export const MOCK_TASKS = Object.freeze(['brief.interpret', 'premise', 'outline', 'screenplay', 'critique',
  'screenplay.revise', 'breakdown', 'staging', 'cinematography', 'qa.review', 'qa.repair', 'continuity.propose']);

function mockBrief(input) {
  const {brief, policy = {}} = input;
  const formatPolicy = policy.format || {};
  const analyzed = analyzeBrief(brief, {title: policy.title, location: formatPolicy.location, castSize: formatPolicy.castSize});
  const editorialMode = formatPolicy.editorialMode || policy.editorialMode || 'fiction';
  let kind = formatPolicy.kind || analyzed.kindGuess;
  if (editorialMode === 'factual' && !['news', 'documentary'].includes(kind)) kind = 'news';
  const hash = analyzed.hash;
  const characters = analyzed.names.map((name, i) => ({
    name, role: i === 0 ? 'lead' : i === 1 ? 'counterweight' : 'wildcard',
  }));
  const canon = characters.map(c => c.name).join(' and ');
  const title = analyzed.title;
  return {
    title,
    logline: `${canon} collide over ${analyzed.themes[0]} at the ${analyzed.location} in this original ${kind} short.`.slice(0, 300),
    format: {
      kind,
      durationSeconds: formatPolicy.durationSeconds ?? analyzed.durationSeconds,
      lineCount: formatPolicy.lineCount ?? analyzed.lineCount,
      tone: formatPolicy.tone ?? pick(TONES, hash >>> 2),
      audience: formatPolicy.audience ?? pick(AUDIENCES, hash >>> 4),
      editorialMode,
    },
    cast: characters,
    themes: analyzed.themes.slice(0, 4),
    constraints: [`Original ${kind} short for a local channel`, `Editorial mode: ${editorialMode}`, `Target ${formatPolicy.durationSeconds ?? analyzed.durationSeconds}s`],
  };
}

export function mockPremise(input) {
  const briefArtifact = input.briefArtifact;
  const format = briefArtifact.format;
  const analyzed = analyzeBrief(input.brief, {title: input.policy?.title, editorialMode: format.editorialMode});
  const cast = briefArtifact.cast;
  const lead = cast[0];
  const other = cast[1] || cast[0];
  const location = analyzed.location;
  const wants = ['Keep the doors open through the weekend', 'Prove the new idea before the deadline', 'Make peace before the last train', 'Win back the regulars\' trust'];
  const flaws = ['never asks for help', 'plans every sentence', 'hears only half a promise', 'keeps score in silence'];
  const characters = cast.map((entry, i) => ({
    name: entry.name,
    role: i === 0 ? 'lead' : i === 1 ? 'counterweight' : 'wildcard',
    want: `${pick(wants, analyzed.hash + i)}`.slice(0, 160),
    flaw: pick(flaws, (analyzed.hash >>> 3) + i),
  }));
  const theme = briefArtifact.themes[0];
  return {
    title: (input.policy?.title || briefArtifact.title).slice(0, 120),
    logline: `When ${lead.name} risks the ${location} on ${theme}, ${other.name} must choose between the safe plan and the right one.`.slice(0, 300),
    premise: `${lead.name} and ${other.name} share one shift at the ${location}. A small promise about ${theme} turns into a public test, and every shortcut costs more than the last.`.slice(0, 1200),
    setting: location,
    themes: briefArtifact.themes.slice(0, 4),
    characters,
    conflict: `${lead.name} wants to keep the plan; ${other.name} insists the truth is worth the risk.`.slice(5, 300),
    resolution: `${lead.name} and ${other.name} choose the harder promise together and the ${location} settles.`.slice(5, 300),
    ...(analyzed.hash % 2 ? {twist: 'The person keeping score was the one who needed help.'} : {}),
  };
}

function mockSceneCast(cast) {
  return cast.map(c => c.name);
}

function mockOutline(input) {
  const premise = input.premise;
  const format = input.format;
  const analyzed = analyzeBrief(input.brief, {location: premise.setting});
  const locations = [premise.setting, analyzed.secondary !== premise.setting ? analyzed.secondary : pick(locationsFallback(premise.setting), analyzed.hash), premise.setting];
  const lights = ['day', 'dusk', 'night'];
  const titles = ['The Opening', 'The Turn', 'The Last Word'];
  const purposes = ['Establish the promise and the routine', 'Complicate the promise and force a choice', 'Pay off the promise with a cost'];
  const beats = [
    ['Routine is interrupted', 'Lead names the stakes'],
    ['Counterweight tests the plan', 'A small truth slips out', 'The choice is made public'],
    ['The cost lands', 'Both sides answer for it', 'A quiet landing'],
  ];
  const distribution = [3, 3, 2];
  return {
    scenes: [0, 1, 2].map(i => ({
      id: `scene-${i + 1}`,
      title: titles[i],
      location: locations[i],
      lighting: lights[i],
      purpose: purposes[i],
      beats: beats[i],
      cast: mockSceneCast(premise.characters, i),
      targetLines: distribution[i],
    })),
  };
}
function locationsFallback(primary) {
  return locations.filter(l => l !== primary).slice(0, 4);
}

// Lines are built from brief-driven nouns so two different briefs produce
// different episodes. The initial draft has one genuinely rushed line; the
// critique loop and the revision task repair it.
function mockLines(input, revision) {
  const {premise, format} = input;
  const analyzed = analyzeBrief(input.brief || '', {location: premise.setting, starterProp: input.assets?.starterKind});
  const outline = input.outline?.scenes || [
    {id: 'scene-1', cast: premise.characters.map(c => c.name)}, {id: 'scene-2', cast: premise.characters.map(c => c.name)},
    {id: 'scene-3', cast: premise.characters.map(c => c.name)},
  ];
  const cast = premise.characters.map(c => c.name);
  const [a, b, c] = [cast[0], cast[1] || cast[0], cast[2] || cast[1] || cast[0]];
  const place = premise.setting;
  const propName = analyzed.starterProp;
  const theme = (premise.themes && premise.themes[0]) || 'trust';
  const signLabel = (input.assets?.signatureLabel || 'THE NOTICE').toUpperCase().slice(0, 24);
  const factual = format.editorialMode === 'factual';
  const silent = factual ? [] : [{scene: 1, after: 1}];
  const spacing = arrLine => arrLine.replace(/\s+/g, ' ').trim();
  const lines = [];
  const push = (sceneId, speaker, text, action) => {
    const clean = spacing(text).slice(0, 200);
    lines.push({sceneId, speaker, text: clean, duration: safeDuration(clean), ...(action ? {action} : {})});
  };
  if (factual) {
    const facts = [
      [`${a} opened the ${place} report with the main figure for ${theme}.`, `${b} confirmed the figure and the date of record.`],
      [`${b} described the ${propName} and why it matters to the ${place}.`, `${a} read the notice headed ${signLabel} into the record.`],
      [`${a} closed the bulletin with the next update time.`, `${b} signed off from the ${place}.`],
    ];
    outline.forEach((scene, i) => {
      const pair = facts[i % facts.length];
      push(scene.id, pair[0].startsWith(a) ? a : b, pair[0], 'present');
      push(scene.id, pair[1].startsWith(a) ? a : (cast.length > 2 && i === 1 ? c : b), pair[1], 'nod');
      if (i === 0) push(scene.id, b, `${b} added one line of context about the ${place} and the ${propName}.`, 'point');
      if (i === 1) push(scene.id, a, `${a} turned to ${b} for the detail behind the ${signLabel} notice.`, 'think');
    });
    return lines.slice(0, 10);
  }
  push(outline[0].id, a, `The ${place} opens at dawn, and the ${propName} is already waiting on the counter.`, 'present');
  push(outline[0].id, b, `You said the ${propName} was for later. Later keeps arriving early.`, 'skeptical');
  push(outline[0].id, a, `If we hold the line on ${theme}, nobody has to explain the ${signLabel} to anyone.`, 'point');
  if (outline[1]) {
    push(outline[1].id, null, '', undefined);
    push(outline[1].id, b, `I found the notice behind the ${propName}, ${a}. It has both our names on it.`, 'surprised');
    push(outline[1].id, a, `Then we read it out loud together, and we do not stop halfway.`, 'nod');
    if (cast.length > 2) push(outline[1].id, c, `I came for the ${place}, not for a speech. Say what changed.`, 'think');
  }
  if (outline[2]) {
    push(outline[2].id, b, `The ${signLabel} stays up, and the ${theme} belongs to the people who stayed.`, 'present');
    push(outline[2].id, a, `Then the ${place} stays open, and the ${propName} goes back where it belongs.`, 'wave');
    push(outline[2].id, cast.length > 2 ? c : b, `Same time tomorrow, ${a}?`, 'nod');
    if (cast.length > 2) push(outline[2].id, b, `Same time, and bring the good ${propName}.`, 'laugh');
  }
  return lines;
}

function mockScreenplay(input, revision) {
  const all = mockLines(input, revision);
  const lines = all.slice(0, input.format?.lineCount ? Math.max(4, input.format.lineCount) : all.length);
  const result = {lines};
  if (revision === 0) {
    // A genuinely rushed first line: reading speed exceeds the 20 chars/s rule.
    const idx = result.lines.findIndex(line => line.speaker !== null && Array.from(line.text).length > 30);
    if (idx >= 0) result.lines[idx] = {...result.lines[idx], duration: 1};
  }
  return result;
}

function mockCritique(input) {
  const {screenplay, format, outline} = input;
  const issues = critiqueScreenplay(screenplay.lines, format, outline?.scenes || []);
  return {
    verdict: errorIssues(issues).length ? 'revise' : 'accept',
    issues: issues.slice(0, 20),
    notes: errorIssues(issues).length ? 'The first draft rushes a line; tighten pacing and resubmit.' : 'Pacing, repeats and scene references pass the mock editor.',
  };
}

function mockBreakdown(input) {
  const {premise, outline, format} = input;
  const analyzed = analyzeBrief(input.brief || '', {location: premise.setting});
  const starterKind = STARTER_PROPS.has(analyzed.starterProp) ? analyzed.starterProp : 'cup';
  const cast = premise.characters.map(c => ({id: slugify(c.name, 'actor'), name: c.name, role: c.role}));
  const byName = new Map(cast.map(c => [c.name, c.id]));
  const scenes = outline.scenes.map(scene => {
    const ids = scene.cast.map(name => byName.get(name)).filter(Boolean);
    return {id: scene.id, title: scene.title, location: scene.location, lighting: scene.lighting, cast: ids.length ? ids : [cast[0].id]};
  });
  const color = pick(SIGNATURE_COLORS, analyzed.hash >>> 2);
  const label = `${(input.policy?.title || premise.title).toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, 22) || 'NOTICE'}`;
  const name = `${premise.title.slice(0, 42)} ${analyzed.signatureProp}`.slice(0, 60);
  const assetNeeds = [];
  for (const scene of scenes) {
    assetNeeds.push({
      key: `${scene.id}-${starterKind}`, sceneId: scene.id, type: 'prop',
      description: `A ${starterKind} for the ${scene.location} scene`,
      spec: {kind: starterKind},
    });
  }
  assetNeeds.push({
    key: `${scenes[0].id}-${analyzed.signatureProp}`, sceneId: scenes[0].id, type: 'prop',
    description: `A custom ${analyzed.signatureProp} reading ${label} for the ${scenes[0].location} scene`,
    spec: {kind: analyzed.signatureProp, color, label, name, scale: 1.1},
  });
  return {cast, scenes, assetNeeds};
}

function mockStaging(input) {
  const {breakdown, screenplay, premise} = input;
  const actorById = new Map(breakdown.cast.map(c => [c.id, c]));
  const sceneById = new Map(breakdown.scenes.map(s => [s.id, s]));
  const nameToId = new Map(breakdown.cast.map(c => [c.name, c.id]));
  const scenes = breakdown.scenes.map(scene => {
    const members = scene.cast.filter(id => actorById.has(id));
    const list = members.length ? members : [breakdown.cast[0].id];
    const placements = list.map((actorId, i) => ({
      actorId,
      x: list.length === 1 ? 640 : Math.round(180 + (920 * i) / Math.max(1, list.length - 1)),
      y: 560 + (i % 2 === 0 ? 0 : -12),
      scale: list.length > 4 ? 0.74 : list.length > 2 ? 0.82 : 0.9,
      flip: i >= list.length / 2,
    }));
    return {id: scene.id, placements};
  });
  const lines = screenplay.lines.map((line, index) => {
    const speakerId = line.speaker === null ? null : (nameToId.get(line.speaker) ?? null);
    const scene = sceneById.get(line.sceneId) || breakdown.scenes[0];
    const present = scene.cast.filter(id => actorById.has(id));
    const performances = {};
    for (const id of present) if (id !== speakerId) performances[id] = 'idle';
    if (speakerId) performances[speakerId] = 'speaking';
    const shot = index % 4 === 0 ? 'wide' : 'auto';
    const entry = {
      index, sceneId: scene.id, actorId: speakerId, shot,
      acting: {action: pick(ACTIONS, index + 1), reaction: pick(REACTIONS, index), intensity: index % 3 === 0 ? 0.5 : 0.8},
      ...(Object.keys(performances).length ? {performances} : {}),
    };
    if (speakerId && shot !== 'wide') { entry.focus = [speakerId]; entry.zoom = 1.25; }
    return entry;
  });
  return {
    actors: breakdown.cast.map(c => ({id: c.id, name: c.name, role: c.role})),
    scenes, lines,
  };
}

function mockCinematography(input) {
  const {screenplay, premise, format, staging} = input;
  const total = screenplay.lines.reduce((sum, line) => sum + line.duration, 0);
  const rounds = Math.round(total * 100) / 100;
  const title = (premise.title || 'Tonight').slice(0, 48);
  const cues = normalizeCues([
    {type: 'bumper', start: 0, duration: Math.min(2.5, Math.max(1, rounds * 0.08)), title: 'ORIGINAL SHORT', detail: `A ${format.kind} presentation`},
    {type: 'lower-third', start: Math.min(1.5, Math.max(0.2, rounds * 0.05)), duration: Math.min(3, Math.max(1, rounds * 0.12)), title, detail: (premise.logline || '').slice(0, 80)},
    ...(format.kind === 'documentary' ? [
      {type: 'location', start: Math.min(4, Math.max(2.2, rounds * 0.2)), duration: Math.min(2.4, Math.max(1.2, rounds * 0.1)), title: 'ARCHIVAL MAP', detail: 'Documentary map overlay'},
      {type: 'explainer', start: Math.min(7, Math.max(4.8, rounds * 0.32)), duration: Math.min(2.2, Math.max(1.2, rounds * 0.1)), title: 'FROM THE ARCHIVE', detail: 'Historical record'},
    ] : []),
    {type: 'credits', start: Math.max(0, Math.round((rounds - Math.min(3, rounds * 0.1)) * 100) / 100), duration: Math.min(3, Math.max(1, rounds * 0.1)), title: 'CREDITS', detail: 'An original AI showrunner production'},
  ]);
  const lastIndex = screenplay.lines.length - 1;
  return {
    cues,
    coverage: [],
    sound: {
      dialogue: 'captions-only', voice: 'disabled', music: 'none', ambience: `quiet ${premise.setting} room tone`,
      effects: [{line: Math.max(0, lastIndex), cue: 'closing lift'}],
    },
    markers: [{time: 0, label: 'cold open'}],
  };
}

function mockQaReview(input) {
  const failed = (input.checks || []).filter(check => !check.ok);
  return {
    verdict: failed.some(c => c.severity === 'error') ? 'repair' : 'pass',
    issues: [],
    notes: failed.length ? `Objective checks flagged: ${failed.map(c => c.code).join(', ')}` : 'No additional notes from the mock reviewer.',
  };
}

function mockQaRepair(input) {
  const issues = input.issues || [];
  const codes = new Set(issues.map(issue => issue.code));
  const patches = [];
  const result = {summary: ''};
  if (codes.has('cue_outside') || codes.has('cue_invalid')) {
    const total = input.episodeSummary?.duration ?? 0;
    const cleaned = (input.cinematography?.cues || []).filter(cue => cue && cue.start < total);
    result.cinematography = {...input.cinematography, cues: cleaned.length ? cleaned : normalizeCues([
      {type: 'bumper', start: 0, duration: Math.min(2, Math.max(1, total * 0.1)), title: 'ORIGINAL SHORT', detail: 'A local presentation'},
    ])};
    patches.push('cinematography');
  }
  if (codes.has('pace') || codes.has('pace_wpm') || codes.has('repeat_line') || codes.has('empty_line') || codes.has('line_count')) {
    const lines = input.screenplay.lines.map((line, index) => {
      if (line.speaker === null) return line;
      let text = String(line.text || '').trim() || `Line ${index + 1} keeps the scene moving.`;
      const issueHere = issues.some(issue => issue.line === index);
      if (codes.has('repeat_line') && issueHere) text = `Let us put that another way, beat ${index + 1}.`;
      if (Array.from(text).length > 200) text = Array.from(text).slice(0, 197).join('') + '...';
      const needsPace = issues.some(issue => issue.line === index && ['pace', 'pace_wpm'].includes(issue.code));
      return {...line, text, duration: needsPace || codes.has('line_count') ? safeDuration(text) : line.duration};
    });
    result.screenplay = {...input.screenplay, lines};
    patches.push('screenplay');
  }
  if (codes.has('duration_target')) {
    const target = input.format?.durationSeconds || 30;
    const lines = input.screenplay.lines;
    const total = lines.reduce((sum, line) => sum + line.duration, 0);
    if (total > 0) {
      const factor = target / total;
      result.screenplay = {...(result.screenplay || input.screenplay), lines: lines.map(line => ({
        ...line, duration: Math.max(1, Math.min(15, Math.round(line.duration * factor * 2) / 2)),
      }))};
      if (!patches.includes('screenplay')) patches.push('screenplay');
    }
  }
  if (codes.has('staging_bounds') || codes.has('blank_frame')) {
    result.staging = {...input.staging, scenes: input.staging.scenes.map(scene => ({
      ...scene, placements: scene.placements.map(p => ({
        ...p, x: Math.max(120, Math.min(1160, p.x)), y: Math.max(420, Math.min(640, p.y)), scale: Math.max(0.6, Math.min(1.1, p.scale ?? 0.9)),
      })),
    }))};
    patches.push('staging');
  }
  result.summary = patches.length ? `Applied deterministic mock repair to ${patches.join(', ')}` : `No deterministic mock repair mapped for ${[...codes].join(', ') || 'no codes'}`;
  return result;
}

function mockContinuity(input) {
  const {premise, screenplay, format} = input;
  const cast = premise.characters.map(c => c.name);
  const lead = premise.characters[0];
  const other = premise.characters[1] || premise.characters[0];
  const spoken = screenplay.lines.filter(line => line.speaker !== null).length;
  const proposals = [{
    summary: `${lead.name} and ${other.name} faced the ${premise.themes[0] || 'promise'} question at the ${premise.setting} across ${spoken} beats.`.slice(0, 2000),
    witnesses: [...new Set([lead.name, other.name])].slice(0, 8),
    reaction: {name: lead.name, emotion: pick(['determined', 'relieved', 'hopeful'], input.hash || 0), goals: lead.want.slice(0, 500)},
  }];
  if (cast.length > 2) {
    proposals.push({
      summary: `${cast[2]} watched the ${format.kind} unfold at the ${premise.setting} and kept their own counsel.`.slice(0, 2000),
      witnesses: [cast[2]],
      reaction: {name: cast[2], appearance: 'carrying the notice from the final scene'},
    });
  }
  return {proposals};
}

// ---------------------------------------------------------------------------
// Prompt templates for real-provider mode (task-role prompts)
// ---------------------------------------------------------------------------
export const ROLE_SYSTEM = {
  creative: 'You are the showrunner story editor for a local animated TV studio. You develop original short episodes. Respond with one JSON object only.',
  writing: 'You are a screenwriter for staged 2D animated short episodes with captions and no voice. Keep dialogue readable: at most 20 characters per second of screen time. Respond with one JSON object only.',
  critic: 'You are a strict script editor and continuity critic for short animated episodes. Check pacing, repeats, structure and continuity. Respond with one JSON object only.',
  director: 'You are an animation director planning breakdown, blocking, performance, camera and graphics for a 2D stage. Respond with one JSON object only.',
  repair: 'You repair structured production JSON from objective review issues. Change only what is needed and return one JSON object only.',
};
export const TASK_INSTRUCTIONS = {
  'brief.interpret': 'Interpret the brief into a format, title, logline, cast, themes and constraints.',
  premise: 'Write an original premise (title, logline, premise, setting, themes, characters with want/flaw, conflict, resolution).',
  outline: 'Write an outline of 1-6 scenes with valid stage locations, lighting, beats, cast subset and target line counts.',
  screenplay: 'Write the full screenplay as timed lines referencing outline scene ids and cast names. Use speaker null only for silent action lines.',
  critique: 'Critique the screenplay against pacing, repeats, scene references and line count. Return verdict accept or revise.',
  'screenplay.revise': 'Revise the screenplay to fix every critique issue while preserving the outline and characters.',
  breakdown: 'Break the screenplay into cast, scenes and missing/needed prop asset requests with declarative Asset Forge prop specs.',
  staging: 'Direct blocking, actor placements, per-line performance and camera choices for the staged episode.',
  cinematography: 'Plan graphics cues, camera coverage overrides, markers and a sound plan (captions-only, voice disabled).',
  'qa.review': 'Review objective QA check results and add any additional issues. Return pass or repair.',
  'qa.repair': 'Return corrected screenplay, staging and/or cinematography objects (only the parts that changed) for the listed issues.',
  'continuity.propose': 'Propose up to four universe continuity events for this episode with explicit witnesses, reactions or relationships.',
};

// ---------------------------------------------------------------------------
// Default production policy + validation (shared by server and tests)
// ---------------------------------------------------------------------------
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function invalid(message) { throw Object.assign(new Error(message), {status: 400}); }
function boundedInt(value, [min, max], label) {
  if (!Number.isInteger(value) || value < min || value > max) invalid(`${label} must be an integer ${min}–${max}`);
  return value;
}

export function normalizePolicy(input = {}) {
  if (!isRecord(input)) invalid('policy must be an object');
  const allowed = ['title', 'episodeId', 'format', 'provider', 'stationId', 'schedule', 'renderMode', 'assetReview',
    'editorialReview', 'scheduleApproval', 'continuity', 'continuityApproval', 'harvest', 'budgets', 'mock', 'authorizeRealProvider'];
  for (const key of Object.keys(input)) if (!allowed.includes(key)) invalid(`Unknown policy field: ${key}`);
  const policy = {};
  if (input.title !== undefined) {
    if (typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 120) invalid('policy.title must be 1–120 characters');
    policy.title = input.title.trim();
  }
  if (input.episodeId !== undefined) {
    if (typeof input.episodeId !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(input.episodeId)) invalid('policy.episodeId must match [a-zA-Z0-9_-]{1,96}');
    policy.episodeId = input.episodeId;
  }
  const format = {};
  if (input.format !== undefined) {
    if (!isRecord(input.format)) invalid('policy.format must be an object');
    const allowedFormat = ['kind', 'durationSeconds', 'lineCount', 'tone', 'audience', 'editorialMode', 'location', 'castSize'];
    for (const key of Object.keys(input.format)) if (!allowedFormat.includes(key)) invalid(`Unknown policy.format field: ${key}`);
    if (input.format.kind !== undefined) {
      if (!KINDS.includes(input.format.kind)) invalid(`policy.format.kind must be one of ${KINDS.join(', ')}`);
      format.kind = input.format.kind;
    }
    if (input.format.durationSeconds !== undefined) {
      if (typeof input.format.durationSeconds !== 'number' || !Number.isFinite(input.format.durationSeconds) || input.format.durationSeconds < 8 || input.format.durationSeconds > 120) invalid('policy.format.durationSeconds must be 8–120');
      format.durationSeconds = input.format.durationSeconds;
    }
    if (input.format.lineCount !== undefined) format.lineCount = boundedInt(input.format.lineCount, [4, 40], 'policy.format.lineCount');
    if (input.format.tone !== undefined) {
      if (!TONES.includes(input.format.tone)) invalid(`policy.format.tone must be one of ${TONES.join(', ')}`);
      format.tone = input.format.tone;
    }
    if (input.format.audience !== undefined) {
      if (!AUDIENCES.includes(input.format.audience)) invalid(`policy.format.audience must be one of ${AUDIENCES.join(', ')}`);
      format.audience = input.format.audience;
    }
    if (input.format.editorialMode !== undefined) {
      if (!EDITORIAL_MODES.includes(input.format.editorialMode)) invalid(`policy.format.editorialMode must be one of ${EDITORIAL_MODES.join(', ')}`);
      format.editorialMode = input.format.editorialMode;
    }
    if (input.format.location !== undefined) {
      if (!locations.includes(input.format.location)) invalid(`policy.format.location must be one of ${locations.join(', ')}`);
      format.location = input.format.location;
    }
    if (input.format.castSize !== undefined) format.castSize = boundedInt(input.format.castSize, [1, 8], 'policy.format.castSize');
  }
  const editorialMode = format.editorialMode || 'fiction';
  format.editorialMode = editorialMode;
  if (editorialMode === 'factual' && format.kind && !['news', 'documentary'].includes(format.kind)) {
    invalid('Factual editorial mode requires format.kind news or documentary');
  }
  policy.format = format;

  const providerInput = input.provider ?? {kind: 'mock'};
  let provider;
  if (providerInput === 'mock' || providerInput === 'model') provider = {kind: providerInput};
  else if (isRecord(providerInput)) {
    for (const key of Object.keys(providerInput)) if (!['kind', 'roles', 'models', 'model'].includes(key)) invalid(`Unknown policy.provider field: ${key}`);
    const kind = providerInput.kind ?? 'mock';
    if (!PROVIDER_KINDS.includes(kind)) invalid("policy.provider.kind must be 'mock' or 'model'");
    provider = {kind};
    if (providerInput.roles !== undefined) {
      if (!isRecord(providerInput.roles)) invalid('policy.provider.roles must be an object');
      provider.roles = {};
      for (const [role, list] of Object.entries(providerInput.roles)) {
        if (!TASK_ROLES.includes(role) && role !== 'default') invalid(`Unknown provider role: ${role}`);
        const ids = Array.isArray(list) ? list : [list];
        if (!ids.length || ids.length > 8 || ids.some(id => typeof id !== 'string' || !id.trim() || id.length > 160)) invalid(`policy.provider.roles.${role} must list 1–8 model IDs`);
        provider.roles[role] = ids.map(id => id.trim());
      }
    }
    if (providerInput.models !== undefined) {
      const ids = Array.isArray(providerInput.models) ? providerInput.models : [providerInput.models];
      if (!ids.length || ids.length > 8 || ids.some(id => typeof id !== 'string' || !id.trim() || id.length > 160)) invalid('policy.provider.models must list 1–8 model IDs');
      provider.models = ids.map(id => id.trim());
    }
    if (providerInput.model !== undefined) {
      if (typeof providerInput.model !== 'string' || !providerInput.model.trim() || providerInput.model.length > 160) invalid('policy.provider.model must be a model ID');
      provider.model = providerInput.model.trim();
    }
  } else invalid("policy.provider must be 'mock', 'model' or an object");
  policy.provider = provider;

  if (input.stationId !== undefined) {
    if (typeof input.stationId !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(input.stationId)) invalid('policy.stationId must be an identifier');
    policy.stationId = input.stationId;
  }
  const boolField = (value, fallback, label) => {
    if (value === undefined) return fallback;
    if (typeof value !== 'boolean') invalid(`${label} must be true or false`);
    return value;
  };
  const enumField = (value, list, fallback, label) => {
    if (value === undefined) return fallback;
    if (!list.includes(value)) invalid(`${label} must be one of ${list.join(', ')}`);
    return value;
  };
  policy.schedule = boolField(input.schedule, true, 'policy.schedule');
  policy.renderMode = enumField(input.renderMode, EVIDENCE_MODES, 'none', 'policy.renderMode');
  policy.assetReview = enumField(input.assetReview, ['auto', 'human'], 'auto', 'policy.assetReview');
  policy.editorialReview = enumField(input.editorialReview, ['auto', 'human'], 'auto', 'policy.editorialReview');
  policy.scheduleApproval = enumField(input.scheduleApproval, ['auto', 'human'], 'auto', 'policy.scheduleApproval');
  policy.continuity = enumField(input.continuity, ['none', 'propose', 'publish'], 'propose', 'policy.continuity');
  policy.continuityApproval = enumField(input.continuityApproval, ['auto', 'human'], policy.continuity === 'publish' ? 'human' : 'auto', 'policy.continuityApproval');
  // Canon publication is never automatic for a showrunner production.
  if (policy.continuity === 'publish') policy.continuityApproval = 'human';
  policy.harvest = boolField(input.harvest, true, 'policy.harvest');

  const budgets = {...DEFAULT_BUDGETS};
  if (input.budgets !== undefined) {
    if (!isRecord(input.budgets)) invalid('policy.budgets must be an object');
    for (const [key, value] of Object.entries(input.budgets)) {
      if (!Object.hasOwn(DEFAULT_BUDGETS, key)) invalid(`Unknown policy.budgets field: ${key}`);
      if (key === 'maxCostUsd') {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1000) invalid('policy.budgets.maxCostUsd must be 0–1000');
        budgets.maxCostUsd = value;
      } else budgets[key] = boundedInt(value, BUDGET_LIMITS[key], `policy.budgets.${key}`);
    }
  }
  policy.budgets = budgets;

  // Test-only mock simulation controls: delay and failure injection; never fake success.
  if (input.mock !== undefined) {
    if (!isRecord(input.mock)) invalid('policy.mock must be an object');
    for (const key of Object.keys(input.mock)) if (!['delayMs', 'faults'].includes(key)) invalid(`Unknown policy.mock field: ${key}`);
    const mock = {};
    if (input.mock.delayMs !== undefined) {
      if (!Number.isInteger(input.mock.delayMs) || input.mock.delayMs < 0 || input.mock.delayMs > 5000) invalid('policy.mock.delayMs must be an integer 0–5000');
      mock.delayMs = input.mock.delayMs;
    }
    if (input.mock.faults !== undefined) {
      if (!Array.isArray(input.mock.faults) || input.mock.faults.length > 20) invalid('policy.mock.faults must be an array of at most 20 entries');
      mock.faults = input.mock.faults.map((fault, i) => {
        if (!isRecord(fault)) invalid(`policy.mock.faults[${i}] must be an object`);
        for (const key of Object.keys(fault)) if (!['task', 'mode', 'times', 'onRepair'].includes(key)) invalid(`Unknown policy.mock.faults[${i}] field: ${key}`);
        const modes = ['invalid-json', 'invalid-schema', 'error', 'hang'];
        if (!modes.includes(fault.mode)) invalid(`policy.mock.faults[${i}].mode must be one of ${modes.join(', ')}`);
        if (fault.task !== undefined && (typeof fault.task !== 'string' || !MOCK_TASKS.includes(fault.task))) invalid(`policy.mock.faults[${i}].task must be a mock task name`);
        if (fault.times !== undefined && (!Number.isInteger(fault.times) || fault.times < 1 || fault.times > 50)) invalid(`policy.mock.faults[${i}].times must be 1–50`);
        return {...fault, times: fault.times ?? 1};
      });
    }
    policy.mock = mock;
  }
  return policy;
}

// ---------------------------------------------------------------------------
// Stage definitions: ordered pipeline, per-stage role/scope, budgets and the
// typed input/output contract exposed through GET /api/showrunner/contracts.
// ---------------------------------------------------------------------------
const looseRecord = {type: 'object', additional: true, props: {}};
const stageContract = (inputFields, output, inputRequired = Object.keys(inputFields)) =>
  ({input: obj(inputFields, inputRequired, {additional: false}), output});

export const STAGE_DEFS = Object.freeze([
  {
    id: 'brief.interpret', title: 'Brief interpretation and format selection', kind: 'model', role: 'creative',
    task: 'brief.interpret', scope: null, maxAttempts: 2,
    description: 'Reads the natural-language brief and selects format, editorial mode, cast, themes and constraints.',
    contract: stageContract(
      {brief: str(1, 4000), policy: {type: 'object', additional: true, props: {}}},
      SCHEMAS.briefInterpret),
  },
  {
    id: 'research.retrieve', title: 'Research and continuity retrieval', kind: 'tool', role: null,
    task: null, scope: null, maxAttempts: 1,
    description: 'Retrieves universe profiles, relationships, published events and cast knowledge, then searches the SQLite creative library for reusable resources.',
    contract: stageContract(
      {brief: str(1, 4000), briefArtifact: SCHEMAS.briefInterpret, policy: {type: 'object', additional: true, props: {}}},
      SCHEMAS.research),
  },
  {
    id: 'premise', title: 'Original premise', kind: 'model', role: 'creative',
    task: 'premise', scope: null, maxAttempts: 2,
    description: 'Creates an original title, logline, premise, characters, conflict and resolution grounded in the brief and research.',
    contract: stageContract(
      {brief: str(1, 4000), briefArtifact: SCHEMAS.briefInterpret, research: SCHEMAS.research, policy: {type: 'object', additional: true, props: {}}},
      SCHEMAS.premise),
  },
  {
    id: 'outline', title: 'Scene outline', kind: 'model', role: 'creative',
    task: 'outline', scope: null, maxAttempts: 2,
    description: 'Produces a validated scene outline with stage locations, lighting, beats and line targets.',
    contract: stageContract(
      {brief: str(1, 4000), premise: SCHEMAS.premise, briefArtifact: SCHEMAS.briefInterpret},
      SCHEMAS.outline),
  },
  {
    id: 'screenplay', title: 'Screenplay draft', kind: 'model', role: 'writing',
    task: 'screenplay', scope: null, maxAttempts: 2,
    description: 'Writes the first timed screenplay draft from the outline. The provider never emits a whole production in one response.',
    contract: stageContract(
      {brief: str(1, 4000), format: SCHEMAS.briefInterpret.props.format, premise: SCHEMAS.premise,
        outline: SCHEMAS.outline, research: SCHEMAS.research, briefArtifact: SCHEMAS.briefInterpret},
      SCHEMAS.screenplay),
  },
  {
    id: 'script.review', title: 'Script critique and bounded revision', kind: 'model', role: 'critic',
    task: 'critique', scope: null, maxAttempts: 2,
    description: 'Critiques the script (model critic plus objective reading-speed/repeat/scene checks) and runs up to budgets.maxRevisions revise cycles before accepting or failing.',
    contract: stageContract(
      {screenplay: SCHEMAS.screenplay, outline: SCHEMAS.outline, format: SCHEMAS.briefInterpret.props.format},
      obj({
        screenplay: SCHEMAS.screenplay,
        critique: SCHEMAS.critique,
        revisions: int(0, 5),
        history: arr(looseRecord, 1, 20),
      })),
  },
  {
    id: 'breakdown', title: 'Scene breakdown, locations, casting and resource discovery', kind: 'model', role: 'director',
    task: 'breakdown', scope: null, maxAttempts: 2,
    description: 'Breaks the screenplay into cast, scenes and declarative prop asset needs, then searches the published creative library for reuse candidates.',
    contract: stageContract(
      {brief: str(1, 4000), format: SCHEMAS.briefInterpret.props.format, premise: SCHEMAS.premise,
        outline: SCHEMAS.outline, screenplay: SCHEMAS.screenplay},
      obj({breakdown: SCHEMAS.breakdown, discovery: SCHEMAS.discovery})),
  },
  {
    id: 'assets.fulfill', title: 'Missing asset requests fulfilled through Asset Forge', kind: 'tool', role: null,
    task: null, scope: 'edit', maxAttempts: 2,
    description: 'Submits each asset need to Asset Forge with an idempotency key; existing publications are reused, missing assets are generated, validated and published (auto or human review), and the returned pins/items are recorded for episode application.',
    contract: stageContract(
      {breakdown: SCHEMAS.breakdown, discovery: SCHEMAS.discovery, assetReview: {enum: ['auto', 'human']}},
      obj({
        policy: {enum: ['auto', 'human']},
        needs: arr(obj({
          key: str(1, 40), sceneId: str(1, 32), requestId: str(1, 128),
          status: str(1, 32), resource: nullable(obj({id: str(1, 128), version: str(1, 32)})),
          reused: bool(), resolution: nullable(str(1, 32)),
        }, ['key', 'sceneId', 'requestId', 'status']), 1, 12),
      })),
  },
  {
    id: 'staging', title: 'Staging, blocking and performance direction', kind: 'model', role: 'director',
    task: 'staging', scope: null, maxAttempts: 2,
    description: 'Places actors per scene and directs per-line speaker, blocking, performance clips and camera framing.',
    contract: stageContract(
      {format: SCHEMAS.briefInterpret.props.format, breakdown: SCHEMAS.breakdown, screenplay: SCHEMAS.screenplay,
        assets: looseRecord, premise: SCHEMAS.premise},
      SCHEMAS.staging),
  },
  {
    id: 'cinematography', title: 'Cinematography, graphics and sound plan', kind: 'model', role: 'director',
    task: 'cinematography', scope: null, maxAttempts: 2,
    description: 'Plans validated graphics cues, camera coverage overrides, markers and a captions-only sound plan, then assembles the episode and validates it with episode().',
    contract: stageContract(
      {format: SCHEMAS.briefInterpret.props.format, screenplay: SCHEMAS.screenplay, staging: SCHEMAS.staging,
        premise: SCHEMAS.premise, outline: SCHEMAS.outline},
      obj({cinematography: SCHEMAS.cinematography, episodeSummary: looseRecord})),
  },
  {
    id: 'storyboard', title: 'Storyboard stills', kind: 'tool', role: null,
    task: null, scope: null, maxAttempts: 2,
    description: 'Renders storyboard and representative frame PNGs with the real canvas renderer and measures dimensions and non-blank pixel variance.',
    contract: stageContract(
      {episodeFile: str(1, 400), stationId: str(1, 96)},
      obj({
        storyboard: obj({file: str(1, 400), width: int(1, 100000), height: int(1, 100000), bytes: int(1, 100000000),
          sha256: str(64, 64), nonBlank: bool(), variance: num(0, 1000000)}),
        frames: arr(obj({file: str(1, 400), time: num(0, 3600), bytes: int(1, 100000000), sha256: str(64, 64)}), 1, 4),
      })),
  },
  {
    id: 'qa.review', title: 'Visual and QA review with bounded repair', kind: 'model', role: 'critic',
    task: 'qa.review', scope: null, maxAttempts: 2,
    description: 'Runs objective checks (episode validation, duration, reading speed, repeats, cue timing, render plan, library pins, storyboard pixels) plus a model QA pass, then bounded repair cycles that rebuild the episode and storyboard.',
    contract: stageContract(
      {episodeSummary: looseRecord, checks: arr(looseRecord, 0, 100), format: SCHEMAS.briefInterpret.props.format},
      obj({
        verdict: {enum: ['pass', 'fail']},
        checks: arr(looseRecord, 1, 100),
        issues: arr(looseRecord, 0, 100),
        repairs: int(0, 4),
        cycles: int(0, 8),
        episodeSummary: looseRecord,
      })),
  },
  {
    id: 'render', title: 'Local render (optional) or render job preparation', kind: 'tool', role: null,
    task: null, scope: 'render', maxAttempts: 2,
    description: 'With policy.renderMode job or mp4, submits the validated episode to the local renderer (requires render scope). none skips the stage. mp4 waits for the rendered manifest.',
    contract: stageContract(
      {episodeFile: str(1, 400), stationId: str(1, 96), renderMode: {enum: [...EVIDENCE_MODES]}},
      obj({skipped: bool(), mode: {enum: [...EVIDENCE_MODES]}, jobId: str(1, 128), status: str(1, 32)})),
  },
  {
    id: 'editorial.review', title: 'Editorial approval policy', kind: 'tool', role: null,
    task: null, scope: 'editorial', maxAttempts: 1,
    description: 'Evaluates broadcastable() and editorial policy. Fiction/satire pass automatically unless policy.editorialReview is human; factual programming always requires a human editorial approval with sourced, reviewed claims.',
    contract: stageContract(
      {episodeSummary: looseRecord, editorialReview: {enum: ['auto', 'human']}},
      obj({
        mode: {enum: [...EDITORIAL_MODES]}, broadcastable: bool(), requiresHuman: bool(),
        approvedBy: nullable(str(1, 128)), claims: arr(looseRecord, 0, 500),
      })),
  },
  {
    id: 'publish.schedule', title: 'Episode publication and station schedule', kind: 'tool', role: null,
    task: null, scope: 'schedule', maxAttempts: 2,
    description: 'Saves the episode through the checked network transaction (revision, locks, scopes, library pins) and appends it to the target station playlist through station.save.',
    contract: stageContract(
      {episodeSummary: looseRecord, schedule: bool(), scheduleApproval: {enum: ['auto', 'human']}, stationId: nullable(str(1, 96))},
      obj({
        episode: obj({id: str(1, 96), saved: bool(), alreadyPresent: bool()}),
        station: nullable(obj({id: str(1, 96), scheduled: bool(), alreadyPresent: bool(), playlistIndex: int(0, 499)})),
        networkRevision: int(0, 1e12),
      })),
  },
  {
    id: 'continuity.publish', title: 'Continuity proposals and gated canon publication', kind: 'model', role: 'critic',
    task: 'continuity.propose', scope: 'continuity', maxAttempts: 2,
    description: 'Creates universe proposals through the existing universe handler (explicit witnesses, reaction validation, deduplicated on replay). Publication, when policy.continuity is publish, uses the existing receipt-keyed universe.publish(episodeId, pollId) only after explicit human approval with continuity scope.',
    contract: stageContract(
      {episodeId: str(1, 96), episodeSummary: looseRecord, continuity: {enum: ['none', 'propose', 'publish']},
        continuityApproval: {enum: ['auto', 'human']}, premise: SCHEMAS.premise, screenplay: SCHEMAS.screenplay,
        format: SCHEMAS.briefInterpret.props.format},
      obj({
        mode: {enum: ['none', 'propose', 'publish']},
        proposals: arr(obj({id: str(1, 128), summary: str(1, 2000), witnesses: arr(str(1, 48), 0, 8), status: str(1, 32)}), 0, 8),
        published: bool(), pollId: nullable(str(1, 200)), publishedCount: int(0, 100),
      })),
  },
  {
    id: 'harvest.import', title: 'Library harvesting as drafts', kind: 'tool', role: null,
    task: null, scope: 'edit', maxAttempts: 2,
    description: 'Builds the harvest() review pack and imports each item into the SQLite creative library as a draft, renaming identifiers on conflict and never publishing.',
    contract: stageContract(
      {episodeId: str(1, 96), harvest: bool()},
      obj({
        imported: int(0, 100), skipped: int(0, 100), renamed: int(0, 100),
        items: arr(obj({id: str(1, 128), type: str(1, 32), name: str(1, 160), status: str(1, 32)}), 0, 100),
        counts: looseRecord,
      })),
  },
]);

export const STAGE_BY_ID = Object.freeze(Object.fromEntries(STAGE_DEFS.map(stage => [stage.id, stage])));
export function stageDefinition(id) {
  const stage = STAGE_BY_ID[id];
  if (!stage) throw new Error(`Unknown showrunner stage: ${id}`);
  return stage;
}

export const SHOWRUNNER_VERSION = '1.0.0';
