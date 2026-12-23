// Shared, pure contract for the conversational Director release (see docs/conversational-release.md).
// Everything in this module is dependency-free and deterministic so tests and the
// engine can import it without touching the filesystem, network or model providers.
import { randomUUID } from 'node:crypto';

export const CONVERSATION_VERSION = 1;

export const PROJECT_MODES = Object.freeze(['quick', 'collaborative', 'full_control']);
export const PROJECT_STATUSES = Object.freeze([
  'idle', 'running', 'awaiting_checkpoint', 'awaiting_input', 'interrupted', 'failed', 'completed', 'cancelled',
]);
export const STAGE_STATUSES = Object.freeze(['pending', 'running', 'succeeded', 'failed', 'skipped', 'awaiting_input', 'recovered', 'cancelled']);
export const JOB_STATUSES = Object.freeze(['queued', 'running', 'awaiting_checkpoint', 'interrupted', 'completed', 'failed', 'cancelled']);
export const JOB_KINDS = Object.freeze(['produce', 'revise', 'chat', 'duplicate']);
export const RENDER_KINDS = Object.freeze(['preview', 'final', 'export']);
export const RENDER_STATUSES = Object.freeze(['queued', 'running', 'done', 'failed', 'cancelled']);

export const STAGE_IDS = Object.freeze([
  'brief.interpret', 'concept', 'cast', 'visual', 'outline',
  'screenplay.write', 'script.review', 'breakdown', 'resources.resolve', 'resources.create',
  'scenes.direction', 'scenes.construct', 'graphics', 'sound', 'storyboard.preview',
  'qa.review', 'qa.repair', 'save.episode', 'render.preview', 'present',
]);

export const STAGE_DEFS = Object.freeze([
  { id: 'brief.interpret', title: 'Interpret brief', description: 'Understand the request, duration, cast size and tone.' },
  { id: 'concept', title: 'Develop premise', description: 'Title, logline, conflict and resolution.' },
  { id: 'cast', title: 'Cast characters', description: 'Named characters with roles and personalities.' },
  { id: 'visual', title: 'Art direction', description: 'Palette, lighting, era and style.' },
  { id: 'outline', title: 'Outline scenes', description: 'Scene list, locations and beats.' },
  { id: 'screenplay.write', title: 'Write screenplay', description: 'Dialogue and timing, scene by scene.' },
  { id: 'script.review', title: 'Review script', description: 'Bounded pacing, duration and duplicate checks.' },
  { id: 'breakdown', title: 'Scene breakdown', description: 'List props, sets and reusable resources.' },
  { id: 'resources.resolve', title: 'Resolve resources', description: 'Search the library and reuse assets.' },
  { id: 'resources.create', title: 'Create assets', description: 'Create or fall back for missing assets.' },
  { id: 'scenes.direction', title: 'Stage scenes', description: 'Lighting, props, placements and sound events.' },
  { id: 'scenes.construct', title: 'Build episode', description: 'Construct a validated editable episode.' },
  { id: 'graphics', title: 'Graphics & transitions', description: 'Titles, lower thirds and credits.' },
  { id: 'sound', title: 'Sound plan', description: 'Non-speech cues; voice stays disabled.' },
  { id: 'storyboard.preview', title: 'Storyboard', description: 'Contact sheet and still frames.' },
  { id: 'qa.review', title: 'Quality review', description: 'Deterministic checks against the episode.' },
  { id: 'qa.repair', title: 'QA repair', description: 'Bounded targeted repairs.' },
  { id: 'save.episode', title: 'Save episode', description: 'Checked save to the network, respecting locks.' },
  { id: 'render.preview', title: 'Preview render', description: 'Short first-scene preview (720p, 12 fps).' },
  { id: 'present', title: 'Present', description: 'Summarize the finished episode.' },
]);

export const STAGE_TITLES = Object.freeze(Object.fromEntries(STAGE_DEFS.map(s => [s.id, s.title])));
export const STAGE_ORDER = STAGE_IDS;

export const CREATIVE_TASKS = Object.freeze([
  'brief.interpret', 'concept', 'outline', 'cast', 'visual', 'scene.write', 'script.review', 'scene.revise',
  'scene.breakdown', 'scene.direction', 'qa.review', 'revision.plan', 'assistant.reply',
]);

export const CHECKPOINT_IDS = Object.freeze(['concept', 'characters', 'visual_direction', 'screenplay', 'storyboard', 'final']);
export const CHECKPOINT_LABELS = Object.freeze({
  concept: 'Premise', characters: 'Characters', visual_direction: 'Visual direction',
  screenplay: 'Screenplay', storyboard: 'Storyboard', final: 'Final review',
});
export const DEFAULT_CHECKPOINTS = Object.freeze({
  quick: [],
  collaborative: ['concept', 'characters', 'screenplay', 'storyboard'],
  full_control: ['concept', 'characters', 'visual_direction', 'screenplay', 'storyboard', 'final'],
});
// Stage that must succeed before a checkpoint is offered / considered passed.
export const CHECKPOINT_STAGE = Object.freeze({
  concept: 'concept', characters: 'cast', visual_direction: 'visual', screenplay: 'script.review',
  storyboard: 'storyboard.preview', final: 'save.episode',
});

export const DEFAULT_BUDGETS = Object.freeze({
  maxProviderCalls: 60, maxCostUsd: 1.0, maxRepairCycles: 2, maxStageAttempts: 2,
});

export const DEFAULT_BRIEF = Object.freeze({
  genre: 'general', tone: 'warm', audience: 'general', durationSeconds: 60, aspectRatio: '16:9',
  artDirection: '', constraints: [], themes: [], autonomy: 'high', editorialMode: 'fiction',
});

export const STAGE_LOCATIONS = Object.freeze([
  'street', 'restaurant', 'studio', 'cafe', 'park', 'apartment', 'kitchen', 'classroom', 'library', 'banquet',
  'dining-room', 'railway', 'mining-town', 'archive', 'town-hall', 'spacecraft', 'orbit', 'detective-office', 'submarine', 'garage',
]);
export const PROP_KINDS = Object.freeze([
  'cup', 'table', 'chair', 'sign', 'mic', 'plant', 'counter', 'box', 'bench', 'lamp', 'cake', 'dishwasher',
  'fridge', 'carton', 'tray', 'bouquet', 'balloons', 'podium', 'clipboard', 'pot', 'ladle', 'bowl', 'phone',
  'clock', 'map', 'notebook', 'plate', 'book', 'console', 'viewport', 'planet', 'espresso', 'pothole', 'vector',
]);
export const EPISODE_KINDS = Object.freeze(['news', 'talk', 'comedy', 'game', 'documentary']);
export const EMOTIONS = Object.freeze(['neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy']);

export const MIN_DURATION = 8;
export const MAX_DURATION = 300;
export const MAX_SCENES = 8;
export const MAX_CAST = 8;

// ---------------------------------------------------------------------------
// Basic helpers
// ---------------------------------------------------------------------------
export function nowMs() { return Date.now(); }
export function isObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
export function clone(v) { return v === undefined ? undefined : structuredClone(v); }
export function arr(v) { return Array.isArray(v) ? v : []; }
export function str(v, max = 4000) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }
export function clamp(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}
export function round1(v) { return Math.round(Number(v) * 10) / 10; }
export function uniqueStrings(list, max = 50) {
  const out = [];
  for (const raw of arr(list)) {
    const s = str(raw, 300);
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= max) break;
  }
  return out;
}
export function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${randomUUID().replace(/-/g, '').slice(0, 8)}`;
}
export function slugId(value, fallback = 'item') {
  const base = String(value ?? '').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return base || fallback;
}
export function errorWith(status, code, message, extra = {}) {
  return Object.assign(new Error(message), { status, code, ...extra });
}

export function normalizeMode(value, fallback = 'quick') {
  return PROJECT_MODES.includes(value) ? value : fallback;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return s >= 60 ? `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s` : `${s}s`;
}

// ---------------------------------------------------------------------------
// Brief interpretation (generic heuristics; never hardcoded to one prompt)
// ---------------------------------------------------------------------------
const GENRE_KEYWORDS = [
  ['sci-fi', /\b(sci[\s-]?fi|science fiction|space|spaceship|robot|android|alien|future|orbit|planet|cyber|time travel|hologram)\b/i],
  ['mystery', /\b(mystery|detective|clue|whodunit|crime|investigat\w*|suspect|missing|heist|puzzle)\b/i],
  ['thriller', /\b(thriller|suspense|submarine|depth\s*\d+)\b/i],
  ['comedy', /\b(comedy|comedic|funny|sitcom|joke|hilarious|laugh|spoof|parody|slapstick)\b/i],
  ['news', /\b(news|newscast|bulletin|headline|anchor|reporter|journalis\w*)\b/i],
  ['talk', /\b(talk show|chat show|interview|panel show|host|guest)\b/i],
  ['game', /\b(game show|quiz|trivia|contest|challenge|competition)\b/i],
  ['commercial', /\b(commercial|advert\w*|promo|product launch|brand ad)\b/i],
  ['educational', /\b(educational|explain\w*|lesson|tutorial|learn|how it works|classroom)\b/i],
  ['documentary', /\b(documentary|nature|wildlife|history|biography|true story)\b/i],
  ['drama', /\b(drama|dramatic|thriller|romance|heartfelt|emotional|tense|family story|courtroom)\b/i],
];

export function genreFromText(text) {
  const t = String(text || '');
  for (const [genre, re] of GENRE_KEYWORDS) if (re.test(t)) return genre;
  return 'general';
}

export function episodeKindFor(genre, text = '') {
  const g = String(genre || '') + ' ' + String(text || '');
  if (/\b(thriller|mystery|suspense|detective|whodunit|noir)\b/i.test(g) && !/\b(comedy|sitcom|parody)\b/i.test(g)) return 'documentary';
  if (/\b(comedy|comedic|sitcom|funny|satire|parody)\b/i.test(g)) return 'comedy';
  if (/\b(news|bulletin|headline|anchor|report)\b/i.test(g)) return 'news';
  if (/\b(talk show|interview|panel|host)\b/i.test(g)) return 'talk';
  if (/\b(game show|quiz|trivia|contest)\b/i.test(g)) return 'game';
  if (/\b(drama|romance|tragedy)\b/i.test(g)) return 'documentary';
  return 'documentary';
}

export function genreTagFor(genre, text = '') {
  const g = String(genre || '') + ' ' + String(text || '');
  if (/\bthriller\b/i.test(g)) return 'THRILLER';
  if (/\b(mystery|detective|whodunit|clue)\b/i.test(g)) return 'MYSTERY';
  return String(episodeKindFor(genre, text) || 'documentary').toUpperCase();
}

const LOCATION_HINTS = [
  ['submarine', /\b(submarine|sub interior|pressure hull|sonar room)\b/i],
  ['railway', /\b(railway station|train station|railway platform|station platform|train_station|railway_platform|railway)\b/i],
  ['mining-town', /\b(abandoned (?:mining )?town|mining town|ghost town|mining_town|abandoned_town)\b/i],
  ['town-hall', /\b(town[- ]hall|debate stage|debate_stage|council chamber|civic hall)\b/i],
  ['spacecraft', /\b(retro[- ]sci-?fi(?: lab)?|observatory|spacecraft|starship|spaceship)\b/i],
  ['archive', /\b(historical archive|town archive|records office|municipal archive)\b/i],
  ['library', /\b(librar\w*|bookshelf|books|archive)\b/i],
  ['cafe', /\b(caf[eé]|coffee shop|barista|espresso)\b/i],
  ['kitchen', /\b(kitchen|bakery|bake|baking|chef|cook\w*|bread|recipe|restaurant kitchen)\b/i],
  ['restaurant', /\b(restaurant|diner|bistro|dining|waiter|menu)\b/i],
  ['classroom', /\b(classroom|school|teacher|student|lecture|university|college)\b/i],
  ['park', /\b(park|garden|outdoors|bench|lawn|trees?)\b/i],
  ['garage', /\b(garage|workshop)\b/i],
  ['apartment', /\b(apartment|flat|living room|home|house|bedroom|sofa|hallway|corridor)\b/i],
  ['detective-office', /\b(office|ledger|detective)\b/i],
  ['studio', /\b(studio|set|broadcast|television|tv|stage|podcast)\b/i],
  ['banquet', /\b(banquet|hall|ballroom|party|wedding|gala|reception)\b/i],
  ['street', /\b(street|city|downtown|sidewalk|alley|crosswalk)\b/i],
];

function hintedLocation(text) {
  const value = String(text ?? '').toLowerCase();
  if (!value.trim()) return null;
  for (const [loc, re] of LOCATION_HINTS) if (re.test(value)) return loc;
  return null;
}

export function mapLocation(candidate, hint = '', fallback = 'studio') {
  const raw = String(candidate ?? '').toLowerCase();
  const aliases = {
    town_hall: 'town-hall', debate_stage: 'town-hall', 'debate-stage': 'town-hall',
    train_station: 'railway', railway_platform: 'railway', 'train-station': 'railway',
    mining_town: 'mining-town', abandoned_town: 'mining-town',
    observatory: 'spacecraft', retro_scifi_lab: 'spacecraft',
    submarine_interior: 'submarine', 'submarine-interior': 'submarine',
    garage: 'garage', workshop: 'garage', garage_workshop: 'garage', hallway: 'apartment', corridor: 'apartment',
    diner: 'restaurant', office: 'detective-office',
  };
  const c = aliases[raw] || raw;
  const fromCandidate = hintedLocation(c);
  const fromHint = hintedLocation(hint);
  const hinted = (fromCandidate && fromCandidate !== 'studio') ? fromCandidate
    : (fromHint && fromHint !== 'studio') ? fromHint
    : (fromCandidate || fromHint);
  if (STAGE_LOCATIONS.includes(c) && c !== 'studio') return c;
  if (hinted && hinted !== 'studio') return hinted;
  if ((c === 'studio' || hinted === 'studio') && /\b(studio|broadcast|news|anchor)\b/i.test(`${raw === 'studio' ? '' : raw} ${hint}`)) return 'studio';
  if (c === 'studio' && !String(hint || '').trim()) return 'studio';
  const fallbackHint = hintedLocation(fallback);
  if (fallbackHint && fallbackHint !== 'studio') return fallbackHint;
  if (STAGE_LOCATIONS.includes(fallback) && fallback !== 'studio') return fallback;
  if (fallback === 'studio' && !fromHint) return 'studio';
  return (hinted && hinted !== 'studio') ? hinted : 'apartment';
}

const NUMBER_WORDS = { one: 1, a: 1, an: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, "forty-five": 45 };
function numberWords(text) {
  return String(text || '')
    .replace(/\b(one|two|couple|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty)[\s-]+(second|seconds|sec|minute|minutes|min|scene|scenes|character|characters|cast|people|person|presenter|presenters)\b/gi,
      (m, word, noun) => `${NUMBER_WORDS[word.toLowerCase()]}-${noun}`)
    .replace(/\b(one|two|couple|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty)\b/gi, m => String(NUMBER_WORDS[m.toLowerCase()]));
}

export function parseBriefHints(raw, fallback = {}) {
  const original = String(raw || '');
  const text = numberWords(original);
  const under = text.toLowerCase();
  const durationMatch = under.match(/(\d+(?:\.\d+)?)\s*(?:-|\s)?(?:second|seconds|secs?|s)\b/) || under.match(/(\d+(?:\.\d+)?)\s*(?:-|\s)?(?:minute|minutes|mins?)\b/);
  let durationSeconds = fallback.durationSeconds ?? DEFAULT_BRIEF.durationSeconds;
  if (durationMatch) {
    const n = Number(durationMatch[1]);
    const isMinutes = /minute|min/.test(durationMatch[0]);
    if (Number.isFinite(n) && n > 0) durationSeconds = n * (isMinutes ? 60 : 1);
  }
  durationSeconds = Math.round(clamp(durationSeconds, MIN_DURATION, MAX_DURATION));

  const sceneMatch = under.match(/(\d+)\s*(?:-|\s)?(?:scenes?|acts?)\b/);
  let sceneCount = fallback.sceneCount;
  if (sceneMatch) sceneCount = Number(sceneMatch[1]);
  if (!Number.isFinite(sceneCount) || sceneCount <= 0) sceneCount = Math.ceil(durationSeconds / 14);
  sceneCount = Math.round(clamp(sceneCount, 1, MAX_SCENES));

  const castMatch = under.match(/(\d+)\s*(?:-|\s)?(?:characters?|cast|people|persons?|presenters?|hosts?|actors?|voices?)\b/);
  let castCount = fallback.castCount;
  if (castMatch) castCount = Number(castMatch[1]);
  if (!Number.isFinite(castCount) || castCount <= 0) {
    if (/\b(solo|monologue|one[- ]person|narrator only)\b/.test(under)) castCount = 1;
    else if (/\b(6|six)\s+(distinct\s+)?(residents?|characters?|people|cast members?)\b/.test(under)) castCount = 6;
    else if (/\b(5|five)\s+(distinct\s+)?(residents?|characters?|people|cast members?)\b/.test(under)) castCount = 5;
    else if (/\b(4|four)\s+(distinct\s+)?(residents?|characters?|people|cast members?)\b/.test(under)) castCount = 4;
    else if (/\b(3|three)\s+(distinct\s+)?(residents?|characters?|people|cast members?)\b/.test(under)) castCount = 3;
    else if (/\b(ensemble|residents|passengers|food critic|townspeople)\b/.test(under)) castCount = 3;
    else castCount = 2;
  }
  castCount = Math.round(clamp(castCount, 1, MAX_CAST));

  const genre = fallback.genre && fallback.genre !== 'general' ? fallback.genre : genreFromText(original);
  const tone = /\b(dark|tense|serious|gritty)\b/i.test(original) ? 'serious'
    : /\b(funny|wacky|silly|lighthearted|hilarious|playful)\b/i.test(original) ? 'playful'
      : /\b(warm|heartfelt|wholesome|cozy|family)\b/i.test(original) ? 'warm'
        : /\b(epic|dramatic|thrilling)\b/i.test(original) ? 'dramatic' : (fallback.tone || 'warm');
  const audience = /\b(kids?|children|toddlers?|preschool)\b/i.test(original) ? 'kids'
    : /\b(teens?|teenagers?|young adults?)\b/i.test(original) ? 'teens'
      : /\b(adults?|grown[- ]ups?)\b/i.test(original) ? 'adults' : (fallback.audience || 'general');
  const aspectRatio = /\b(vertical|9:16|portrait|tiktok|reels?)\b/i.test(original) ? '9:16'
    : /\b(square|1:1)\b/i.test(original) ? '1:1' : (fallback.aspectRatio || '16:9');
  const autonomy = /\b(ask me|check with me|confirm|approve each|step by step|don'?t decide)\b/i.test(original) ? 'low' : (fallback.autonomy || 'high');
  const themes = uniqueStrings([
    ...(arr(fallback.themes)),
    ...(/\b(mystery|detective|clue)\b/i.test(original) ? ['mystery'] : []),
    ...(/\b(space|robot|future|sci[\s-]?fi)\b/i.test(original) ? ['technology'] : []),
    ...(/\b(friendship|friends?|team)\b/i.test(original) ? ['friendship'] : []),
    ...(/\b(family|home)\b/i.test(original) ? ['family'] : []),
  ], 8);
  const constraints = uniqueStrings(arr(fallback.constraints), 30);
  const artDirection = fallback.artDirection || (
    /\b(noir|black and white|monochrome)\b/i.test(original) ? 'high-contrast noir lighting'
      : /\b(pastel|soft)\b/i.test(original) ? 'soft pastel palette'
        : /\b(bright|vibrant|colorful|neon)\b/i.test(original) ? 'bright saturated palette' : ''
  );
  return {
    genre, tone, audience, durationSeconds, aspectRatio, artDirection: str(artDirection, 200),
    constraints, themes, autonomy,
    editorialMode: fallback.editorialMode === 'satire' ? 'satire' : 'fiction',
    sceneCount, castCount,
  };
}

export function normalizeStructured(structured, raw = '') {
  const base = parseBriefHints(raw, isObject(structured) ? structured : {});
  const s = isObject(structured) ? structured : {};
  const merged = { ...base, ...s };
  return {
    genre: str(merged.genre, 60) || 'general',
    tone: str(merged.tone, 60) || 'warm',
    audience: str(merged.audience, 40) || 'general',
    durationSeconds: Math.round(clamp(merged.durationSeconds, MIN_DURATION, MAX_DURATION)),
    aspectRatio: ['16:9', '9:16', '1:1', '4:3'].includes(merged.aspectRatio) ? merged.aspectRatio : '16:9',
    artDirection: str(merged.artDirection, 200),
    constraints: uniqueStrings(merged.constraints, 30),
    themes: uniqueStrings(merged.themes, 12),
    autonomy: merged.autonomy === 'low' ? 'low' : 'high',
    editorialMode: merged.editorialMode === 'satire' ? 'satire' : 'fiction',
    sceneCount: Math.round(clamp(merged.sceneCount ?? base.sceneCount, 1, MAX_SCENES)),
    castCount: Math.round(clamp(merged.castCount ?? base.castCount, 1, MAX_CAST)),
  };
}

export function normalizeBrief(raw, overrides = {}) {
  const rawText = str(typeof raw === 'string' ? raw : raw?.raw, 4000);
  const existing = isObject(raw) ? raw.structured : undefined;
  const merged = isObject(overrides) && Object.keys(overrides).length ? { ...(isObject(existing) ? existing : {}), ...overrides } : undefined;
  const structured = normalizeStructured(merged ?? (existing && Object.keys(existing).length ? existing : undefined), rawText);
  return { raw: rawText, structured };
}

export function normalizeBriefObject(brief) {
  if (!isObject(brief)) return normalizeBrief('');
  const raw = str(brief.raw, 4000);
  const hasStructured = isObject(brief.structured) && Object.keys(brief.structured).length > 0;
  return { raw, structured: normalizeStructured(hasStructured ? brief.structured : undefined, raw) };
}

// ---------------------------------------------------------------------------
// Provider / checkpoints / stages / creative defaults
// ---------------------------------------------------------------------------
export function normalizeBudgets(input) {
  const b = isObject(input) ? input : {};
  return {
    maxProviderCalls: Math.round(clamp(b.maxProviderCalls ?? DEFAULT_BUDGETS.maxProviderCalls, 1, 500)),
    maxCostUsd: clamp(b.maxCostUsd ?? DEFAULT_BUDGETS.maxCostUsd, 0, 100),
    maxRepairCycles: Math.round(clamp(b.maxRepairCycles ?? DEFAULT_BUDGETS.maxRepairCycles, 0, 6)),
    maxStageAttempts: Math.round(clamp(b.maxStageAttempts ?? DEFAULT_BUDGETS.maxStageAttempts, 1, 5)),
  };
}

export function normalizeProvider(input) {
  const p = isObject(input) ? input : {};
  const kind = p.kind === 'mock' ? 'mock' : 'model';
  const model = kind === 'mock' ? (str(p.model, 120) || 'mock:builtin-demo') : str(p.model, 160);
  return {
    kind, model,
    routing: isObject(p.routing) ? { ...p.routing } : {},
    features: isObject(p.features) ? { ...p.features } : {},
    budgets: normalizeBudgets(p.budgets),
  };
}

export function normalizeCheckpointState(id, value) {
  return ['pending', 'approved', 'skipped', 'changes'].includes(value) ? value : 'pending';
}

export function normalizeCheckpoints(mode, input, { keepDisabled = false } = {}) {
  const m = normalizeMode(mode);
  const raw = isObject(input) ? input : {};
  let enabled;
  if (Array.isArray(input)) enabled = input;
  else if (Array.isArray(raw.enabled)) enabled = raw.enabled;
  else enabled = m === 'quick' ? [] : DEFAULT_CHECKPOINTS[m];
  enabled = [...new Set(enabled.filter(id => CHECKPOINT_IDS.includes(id)))];
  if (m === 'quick' && !Array.isArray(input) && !Array.isArray(raw.enabled)) enabled = [];
  const previous = isObject(raw.state) ? raw.state : {};
  const state = {};
  for (const id of enabled) state[id] = normalizeCheckpointState(id, previous[id]);
  if (keepDisabled) for (const id of CHECKPOINT_IDS) if (!(id in state) && previous[id]) state[id] = normalizeCheckpointState(id, previous[id]);
  return { enabled, state };
}

export function makeStage(def) {
  return {
    id: def.id, title: def.title, status: 'pending',
    startedAt: null, finishedAt: null, attempts: 0, error: null, note: '',
  };
}

export function normalizeStages(stages) {
  const existing = new Map(arr(stages).filter(s => isObject(s) && typeof s.id === 'string').map(s => [s.id, s]));
  return STAGE_DEFS.map(def => {
    const old = existing.get(def.id) || {};
    const status = STAGE_STATUSES.includes(old.status) ? old.status : 'pending';
    return {
      id: def.id, title: def.title, status,
      startedAt: Number.isFinite(old.startedAt) ? old.startedAt : null,
      finishedAt: Number.isFinite(old.finishedAt) ? old.finishedAt : null,
      attempts: Number.isFinite(old.attempts) ? old.attempts : 0,
      error: typeof old.error === 'string' ? old.error : null,
      note: typeof old.note === 'string' ? old.note : '',
    };
  });
}

export function emptyCreative() {
  return {
    brief: {}, concept: {}, outline: { scenes: [] }, characters: [], visual: {},
    screenplay: { scenes: [] }, sceneDirections: {}, resources: {}, graphics: {}, sound: {}, qa: {},
    revisionPlan: null,
  };
}

export function normalizeCreative(input) {
  const c = isObject(input) ? input : {};
  const empty = emptyCreative();
  const out = { ...empty, ...c };
  out.brief = isObject(out.brief) ? out.brief : {};
  out.concept = isObject(out.concept) ? out.concept : {};
  out.outline = isObject(out.outline) && Array.isArray(out.outline.scenes) ? out.outline : { scenes: [] };
  out.characters = Array.isArray(out.characters) ? out.characters : [];
  out.visual = isObject(out.visual) ? out.visual : {};
  out.screenplay = isObject(out.screenplay) && Array.isArray(out.screenplay.scenes) ? out.screenplay : { scenes: [] };
  out.sceneDirections = isObject(out.sceneDirections) ? out.sceneDirections : {};
  out.resources = isObject(out.resources) ? out.resources : {};
  out.graphics = isObject(out.graphics) ? out.graphics : {};
  out.sound = isObject(out.sound) ? out.sound : {};
  out.qa = isObject(out.qa) ? out.qa : {};
  out.revisionPlan = out.revisionPlan ?? null;
  if (isObject(c.creativeIntent)) out.creativeIntent = c.creativeIntent;
  if (isObject(c.requirementReport)) out.requirementReport = c.requirementReport;
  if (Array.isArray(c.providerAttempts)) out.providerAttempts = c.providerAttempts.slice(-80);
  return out;
}

export function emptyUsage() {
  return { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, byStage: {}, model: null };
}

export function normalizeUsage(input) {
  const u = isObject(input) ? input : {};
  const unknownCostCalls = Number.isFinite(u.unknownCostCalls) ? u.unknownCostCalls : 0;
  return {
    calls: Number.isFinite(u.calls) ? u.calls : 0,
    inputTokens: Number.isFinite(u.inputTokens) ? u.inputTokens : 0,
    outputTokens: Number.isFinite(u.outputTokens) ? u.outputTokens : 0,
    costUsd: Number.isFinite(u.costUsd) ? u.costUsd : 0,
    costKnown: u.costKnown !== undefined ? !!u.costKnown : unknownCostCalls === 0,
    estimatedCalls: Number.isFinite(u.estimatedCalls) ? u.estimatedCalls : 0,
    reportedCalls: Number.isFinite(u.reportedCalls) ? u.reportedCalls : 0,
    unknownCostCalls,
    repairs: Number.isFinite(u.repairs) ? u.repairs : 0,
    attempts: Number.isFinite(u.attempts) ? u.attempts : 0,
    byStage: isObject(u.byStage) ? u.byStage : {},
    model: u.model ?? null,
    reasoningTokens: Number.isFinite(u.reasoningTokens) ? u.reasoningTokens : 0,
    fallbacks: Number.isFinite(u.fallbacks) ? u.fallbacks : 0,
    validationFailures: Number.isFinite(u.validationFailures) ? u.validationFailures : 0,
  };
}

export function emptyProtected() { return { characters: [], scenes: [], episodeTracks: [] }; }
export function normalizeProtected(input) {
  const p = isObject(input) ? input : {};
  return {
    characters: uniqueStrings(p.characters, 50),
    scenes: uniqueStrings(p.scenes, 50),
    episodeTracks: uniqueStrings(p.episodeTracks, 20).filter(t => ['dialogue', 'camera', 'acting', 'sound', 'graphics', 'cast', 'timing', 'set', 'all'].includes(t)),
  };
}

export function normalizeJob(job) {
  if (!isObject(job)) return null;
  return {
    id: typeof job.id === 'string' ? job.id : makeId('job'),
    kind: JOB_KINDS.includes(job.kind) ? job.kind : 'produce',
    runId: typeof job.runId === 'string' ? job.runId : makeId('run'),
    status: JOB_STATUSES.includes(job.status) ? job.status : 'queued',
    stage: job.stage ?? null,
    controlSeq: Number.isFinite(job.controlSeq) ? job.controlSeq : 0,
    startedAt: Number.isFinite(job.startedAt) ? job.startedAt : Date.now(),
    updatedAt: Number.isFinite(job.updatedAt) ? job.updatedAt : Date.now(),
    error: job.error ?? null,
    ...(job.request ? { request: clone(job.request) } : {}),
    ...(job.options ? { options: clone(job.options) } : {}),
  };
}

export function normalizeRender(render) {
  const r = isObject(render) ? render : {};
  return {
    id: typeof r.id === 'string' ? r.id : makeId('rr'),
    rendererJobId: r.rendererJobId ?? null,
    kind: RENDER_KINDS.includes(r.kind) ? r.kind : 'preview',
    status: RENDER_STATUSES.includes(r.status) ? r.status : 'queued',
    progress: Number.isFinite(r.progress) ? r.progress : 0,
    options: isObject(r.options) ? r.options : {},
    manifest: r.manifest ?? null,
    url: r.url ?? null,
    createdAt: Number.isFinite(r.createdAt) ? r.createdAt : Date.now(),
    finishedAt: Number.isFinite(r.finishedAt) ? r.finishedAt : null,
    ...(typeof r.error === 'string' ? { error: r.error } : {}),
  };
}

export function normalizeVersion(version) {
  const v = isObject(version) ? version : {};
  return {
    id: typeof v.id === 'string' ? v.id : makeId('v'),
    label: str(v.label, 120) || 'Version',
    at: Number.isFinite(v.at) ? v.at : Date.now(),
    episode: isObject(v.episode) ? v.episode : null,
    creativeSummary: isObject(v.creativeSummary) ? v.creativeSummary : {},
    reason: ['production', 'revision', 'manual-sync'].includes(v.reason) ? v.reason : 'revision',
    ...(isObject(v.creative) ? { creative: v.creative } : {}),
  };
}

export function normalizeMessage(message) {
  const m = isObject(message) ? message : {};
  return {
    id: typeof m.id === 'string' ? m.id : makeId('m'),
    role: ['user', 'assistant', 'system'].includes(m.role) ? m.role : 'assistant',
    text: typeof m.text === 'string' ? m.text : '',
    at: Number.isFinite(m.at) ? m.at : Date.now(),
    selection: isObject(m.selection) ? m.selection : {},
    meta: isObject(m.meta) ? m.meta : {},
  };
}

const ACTIVITY_TYPES = ['stage', 'progress', 'message', 'artifact', 'checkpoint', 'error', 'render', 'project'];

export function normalizeActivityEvent(event) {
  const e = isObject(event) ? event : {};
  return {
    seq: Number.isFinite(e.seq) ? e.seq : 0,
    at: Number.isFinite(e.at) ? e.at : Date.now(),
    type: ACTIVITY_TYPES.includes(e.type) ? e.type : 'progress',
    ...(e.stage ? { stage: String(e.stage) } : {}),
    ...(e.status ? { status: String(e.status) } : {}),
    ...(typeof e.message === 'string' ? { message: e.message.slice(0, 2000) } : {}),
    ...(isObject(e.data) ? { data: e.data } : {}),
  };
}

export function normalizeProject(raw) {
  const p = isObject(raw) ? raw : {};
  const mode = normalizeMode(p.mode);
  const activity = arr(p.activity).map(normalizeActivityEvent).filter(e => e.seq > 0);
  const maxSeq = activity.reduce((m, e) => Math.max(m, e.seq), 0);
  const versions = arr(p.versions).map(normalizeVersion);
  const versionIndex = versions.length ? Math.round(clamp(p.versionIndex, 0, versions.length - 1)) : 0;
  const project = {
    version: CONVERSATION_VERSION,
    id: typeof p.id === 'string' && /^[A-Za-z0-9_-]{1,96}$/.test(p.id) ? p.id : makeId('cp'),
    title: typeof p.title === 'string' ? p.title.slice(0, 120) : '',
    mode,
    status: PROJECT_STATUSES.includes(p.status) ? p.status : 'idle',
    createdAt: Number.isFinite(p.createdAt) ? p.createdAt : Date.now(),
    updatedAt: Number.isFinite(p.updatedAt) ? p.updatedAt : Date.now(),
    brief: normalizeBriefObject(p.brief),
    provider: normalizeProvider(p.provider),
    checkpoints: normalizeCheckpoints(mode, p.checkpoints, { keepDisabled: true }),
    messages: arr(p.messages).map(normalizeMessage),
    activity,
    conversationSummary: typeof p.conversationSummary === 'string' ? p.conversationSummary : '',
    decisions: isObject(p.decisions) ? p.decisions : {},
    stages: normalizeStages(p.stages),
    creative: normalizeCreative(p.creative),
    episode: isObject(p.episode) ? p.episode : null,
    episodeId: typeof p.episodeId === 'string' ? p.episodeId : null,
    episodeRevision: Number.isFinite(p.episodeRevision) ? p.episodeRevision : null,
    storyboard: {
      file: isObject(p.storyboard) && typeof p.storyboard.file === 'string' ? p.storyboard.file : null,
      frames: isObject(p.storyboard) && Array.isArray(p.storyboard.frames) ? p.storyboard.frames : [],
      updatedAt: isObject(p.storyboard) && Number.isFinite(p.storyboard.updatedAt) ? p.storyboard.updatedAt : 0,
    },
    preview: {
      renderId: isObject(p.preview) ? p.preview.renderId ?? null : null,
      status: isObject(p.preview) ? p.preview.status ?? null : null,
      url: isObject(p.preview) ? p.preview.url ?? null : null,
    },
    renders: arr(p.renders).map(normalizeRender),
    versions, versionIndex,
    undoStack: arr(p.undoStack).filter(x => typeof x === 'string'),
    redoStack: arr(p.redoStack).filter(x => typeof x === 'string'),
    protected: normalizeProtected(p.protected),
    job: normalizeJob(p.job),
    lastError: isObject(p.lastError) ? p.lastError : null,
    usage: normalizeUsage(p.usage),
    modelTrace: arr(p.modelTrace).slice(-80),
    // Additive engine fields (documented in docs/conversational-engine.md).
    controlSeq: Number.isFinite(p.controlSeq) ? p.controlSeq : 0,
    activitySeq: Math.max(Number.isFinite(p.activitySeq) ? p.activitySeq : 0, maxSeq),
    steering: arr(p.steering).filter(isObject),
    requests: isObject(p.requests) ? p.requests : {},
    autoResume: !!p.autoResume,
  };
  if (!project.episodeId && project.episode?.id) project.episodeId = project.episode.id;
  return project;
}

// ---------------------------------------------------------------------------
// Activity & messages (pure mutators on a project object)
// ---------------------------------------------------------------------------
export const MAX_ACTIVITY = 600;

export function appendActivity(project, event) {
  project.activitySeq = Math.max(Number(project.activitySeq) || 0, project.activity.reduce((m, e) => Math.max(m, e.seq || 0), 0)) + 1;
  const entry = normalizeActivityEvent({ ...event, seq: project.activitySeq, at: event?.at ?? Date.now() });
  project.activity.push(entry);
  if (project.activity.length > MAX_ACTIVITY) project.activity.splice(0, project.activity.length - MAX_ACTIVITY);
  return entry;
}

export function addMessage(project, { role = 'assistant', text = '', selection = {}, meta = {} } = {}) {
  const message = normalizeMessage({ id: makeId('m'), role, text, at: Date.now(), selection, meta });
  project.messages.push(message);
  if (project.messages.length > 400) project.messages.splice(0, project.messages.length - 400);
  return message;
}

export function summarizeActivity(project, since = 0) {
  const n = Number(since);
  if (!Number.isFinite(n)) return project.activity.slice();
  return project.activity.filter(e => e.seq > n);
}

export function creativeSummary(creative, episode) {
  const c = isObject(creative) ? creative : {};
  const scenes = arr(c.screenplay?.scenes);
  const total = episode ? arr(episode.lines).reduce((s, l) => s + (Number(l.duration) || 0), 0) : scenes.reduce((s, sc) => s + arr(sc.lines).reduce((a, l) => a + (Number(l.duration) || 0), 0), 0);
  return {
    title: c.concept?.title || '',
    logline: c.concept?.logline || '',
    genre: c.concept?.genre || c.brief?.genre || '',
    characters: arr(c.characters).map(ch => ch.name).filter(Boolean),
    sceneCount: scenes.length,
    scenes: scenes.map(sc => ({ id: sc.id, title: sc.title || '', location: sc.location || '' })),
    durationSeconds: Math.round(total * 10) / 10,
    sound: isObject(c.sound) ? { ...c.sound } : {},
  };
}

export function projectSummary(project) {
  let previewUrl = null;
  if (project.preview?.status === 'done' && project.preview.url) previewUrl = project.preview.url;
  let thumbnail = null;
  if (project.episode) {
    const first = arr(project.episode.lines)[0];
    const t = first ? Math.min(Math.max(0.5, (Number(first.duration) || 2) / 2), 5) : 1;
    thumbnail = `/api/creative/projects/${project.id}/frame.png?t=${Math.round(t * 10) / 10}`;
  }
  return {
    id: project.id, title: project.title || project.creative?.concept?.title || 'Untitled episode',
    status: project.status, mode: project.mode, updatedAt: project.updatedAt,
    createdAt: project.createdAt, episodeId: project.episodeId ?? null,
    previewUrl, thumbnail, statusTag: project.provider.kind === 'mock' ? 'mock' : 'model',
  };
}

// ---------------------------------------------------------------------------
// Revision plan (core fallback shape; conv-revise may normalise a richer plan)
// ---------------------------------------------------------------------------
export function normalizeBuiltinPlan(raw, project) {
  const plan = isObject(raw) ? raw : {};
  const ops = [];
  for (const op of arr(plan.operations)) {
    if (!isObject(op) || typeof op.type !== 'string') continue;
    const copy = { ...op };
    delete copy.scene;
    if (isObject(op.scene)) copy.scene = op.scene;
    delete copy.character;
    if (isObject(op.character)) copy.character = op.character;
    ops.push(copy);
  }
  return {
    intent: str(plan.intent, 80) || 'general',
    summary: str(plan.summary, 500) || 'Targeted revision',
    operations: ops,
  };
}

const REVISION_PATTERNS = [
  ['undo', /\b(undo|roll ?back|revert|go back|previous version|restore (the )?(last|previous))\b/i],
  ['redo', /\b(redo|reapply)\b/i],
  ['funnier', /\b(funnier|more (funny|humou?r|jokes?|comedy)|make (it|them) laugh|add (a )?joke|punchier)\b/i],
  ['shorter', /\b(shorter|shorten|cut (it|the length|some)|trim|faster pace|too long|condense|tighten)\b/i],
  ['longer', /\b(longer|lengthen|extend|expand|more detail)\b/i],
  ['ending', /\b(ending|final scene|last scene|finale|how it ends|end it|end with)\b/i],
  ['remove-character', /\b(remove|cut|drop|delete|write out)\b[^.]*\b(character|narrator|host|person|cast|role)\b|\bremove the narrator\b/i],
  ['add-character', /\b(add|introduce|bring in)\b[^.]*\b(character|narrator|host|new person|new cast)\b/i],
  ['rename', /\b(rename|call (him|her|them)|change (the )?name|name (the|him|her|it))\b/i],
  ['replace-character', /\b(swap|replace|recast|switch)\b[^.]*\b(character|cast member|for a|with a|the second|the first|the third)\b|\b(swap|replace|recast)\s+[A-Za-z]/i],
  ['replace-scene', /\b(replace|swap)\b[^.]*\b(scene|setting|location)\b|\breplace (the )?(first|second|third|fourth|fifth|last|opening|middle|closing|\d+(st|nd|rd|th)|one|two|three|four|five) scene\b|\breplace scene (one|two|three|four|five|\d+)\b/i],
  ['remove-scene', /\b(remove|cut|delete|drop)\b[^.]*\b(scene|act)\b/i],
  ['add-scene', /\b(add|insert|include)\b[^.]*\b(scene|act)\b/i],
  ['background', /\b(background|backdrop|set(ting)?|location|move (it|the scene) to|somewhere else|visual style|look|colour|color|palette)\b/i],
  ['lighting', /\b(lighting|light|darker|brighter|night|nighttime|daylight|dusk|moody)\b/i],
  ['preserve-script', /\bkeep the script( exactly)?( the same)?\b|\bsame script\b|\bdo not change the (script|dialogue)\b/i],
  ['remove-music', /\b(no music|remove (the )?(background )?(music|score)|without music|silent|drop the music)\b/i],
  ['add-music', /\b(add (some )?(music|score|soundtrack)|music (please|would)|soundtrack)\b/i],
  ['sound', /\b(sound|sfx|sound effect|ambience|louder|quieter|jingle|ding)\b/i],
  ['pacing', /\b(faster|slower|speed (it )?up|slow (it )?down|twice as fast|quicker|pace|pacing)\b/i],
  ['animation', /\b(animation|animate|motion|gesture|performance|acting|movement|camera|shot|zoom|only)\b/i],
  ['genre', /\b(genre|turn (it|this) into|make (it|this) a|different kind|thriller|horror|romance|western)\b/i],
  ['audience', /\b(audience|for kids|for children|for teens|for adults|family friendly|pg\b)\b/i],
  ['commercial', /\b(commercial|advert|promo|product ad|sponsor)\b/i],
  ['tone', /\b(tone|warmer|colder|darker|more serious|more dramatic|more emotional|less (silly|serious))\b/i],
  ['appearance', /\b(appearance|look|outfit|wardrobe|older|younger|taller|intimidating|scarier|costume|dress|suit|hair)\b/i],
  ['improve', /\b(improve|better|polish|stronger|punch up|tighten dialogue|more engaging)\b/i],
];

export function detectRevisionIntentBuiltin(text) {
  const t = String(text || '');
  for (const [intent, re] of REVISION_PATTERNS) if (re.test(t)) return intent;
  return null;
}

export function isQuestionBuiltin(text) {
  const t = String(text || '').trim();
  if (!t) return false;
  if (/\?$/.test(t)) return true;
  return /^(what|why|how|who|when|where|which|is|are|was|were|can|could|do|does|did|will|would|should|explain|tell me|show me|describe|summari[sz]e)\b/i.test(t);
}

function sceneNumberFromText(text) {
  const t = String(text || '').toLowerCase();
  if (/\bfirst|opening\b/.test(t)) return 1;
  if (/\bsecond\b/.test(t)) return 2;
  if (/\bthird\b/.test(t)) return 3;
  if (/\bfourth\b/.test(t)) return 4;
  if (/\bfifth\b/.test(t)) return 5;
  if (/\bsixth\b/.test(t)) return 6;
  if (/\bseventh\b/.test(t)) return 7;
  if (/\beighth\b/.test(t)) return 8;
  if (/\bpenultimate\b/.test(t)) return -2;
  if (/\b(last|final|closing)\b/.test(t)) return -1;
  const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
  const m = t.match(/\b(\d+)(?:st|nd|rd|th)?\s+scene\b/) || t.match(/\bscene\s+(\d+)\b/)
    || t.match(/\bscene\s+(one|two|three|four|five|six|seven|eight)\b/)
    || t.match(/\b(one|two|three|four|five|six|seven|eight)\s+scene\b/);
  if (!m) return null;
  return words[m[1]] || Number(m[1]);
}

// Deterministic fallback revision plan for the mock/offline path. Operates on
// the core creative shape (characters + screenplay.scenes).
export function buildBuiltinPlan(text, project) {
  const t = str(text, 4000);
  const lower = t.toLowerCase();
  const intent = detectRevisionIntentBuiltin(t) || 'improve';
  const scenes = arr(project?.creative?.screenplay?.scenes);
  const characters = arr(project?.creative?.characters);
  const operations = [];
  const notes = [];

  const countMatch = lower.match(/\b(?:replace|rewrite|change|rework)\b[^.]*\b(?:with|about|to|into)\b\s+(.+)$/i)
    || lower.match(/\b(?:make|set)\b[^.]*\b(?:scene|ending)\b[^.]*\b(?:about|with|to|in)\b\s+(.+)$/i);
  const subject = str(countMatch?.[1] || t, 220);

  if (intent === 'funnier') {
    operations.push({ type: 'tone', tone: 'playful', note: 'Heightened jokes and playful timing' });
    for (let i = 0; i < scenes.length; i += 2) {
      operations.push({ type: 'scene.rewrite', sceneId: scenes[i].id, tone: 'playful', prompt: 'Add a sharper punchline and a comic twist.', summary: `Punch up scene ${i + 1}` });
    }
    notes.push('Punched up jokes and comic timing');
  }
  if (intent === 'shorter') {
    const sceneNo = sceneNumberFromText(t);
    const factor = /\b(twice as fast|half the length|much shorter)\b/i.test(t) ? 0.5 : 0.75;
    if (sceneNo && scenes.length) {
      const idx = sceneNo < 0 ? scenes.length + sceneNo : Math.min(scenes.length, sceneNo) - 1;
      operations.push({ type: 'scene.shorten', sceneId: scenes[idx].id, factor, summary: `Shorten scene ${idx + 1}` });
    } else {
      operations.push({ type: 'pacing', factor, summary: 'Tighten pacing across the episode' });
    }
    notes.push('Made the episode tighter');
  }
  if (intent === 'longer') {
    operations.push({ type: 'pacing', factor: 1.2, summary: 'Give beats a little more room' });
    notes.push('Extended the pacing');
  }
  if (intent === 'ending' || /\bpreserve (the )?(original )?ending\b|\bkeep (the )?(original )?ending\b|\bsame ending\b/i.test(t)) {
    if (/\b(keep|preserve|same|don'?t change|do not change)\b/i.test(t) && !/\b(change|new|different|rewrite|make the ending)\b/i.test(t.replace(/\b(keep|preserve)\b[^.]*\bending\b/i, ''))) {
      operations.push({ type: 'ending.preserve', summary: 'Keep the original ending unchanged' });
      notes.push('Preserved the original ending');
    } else if (/\b(ending|final scene|last scene|finale|end it|end with)\b/i.test(t) && !/preserve|keep the ending/i.test(t)) {
      const hint = subject || 'a satisfying final beat';
      operations.push({ type: 'ending.rewrite', prompt: hint, summary: 'Rewrite the ending' });
      notes.push('Rewrote the ending');
    }
  }
  if (intent === 'remove-character') {
    const named = characters.find(c => c.name && new RegExp(`\\b${String(c.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(t));
    const roleMatch = lower.match(/\b(remove|cut|drop|delete|write out)\b[^.]*\b(narrator|host|sidekick|villain|rival|mentor|expert|rookie|skeptic)\b/);
    const target = named || characters.find(c => roleMatch && new RegExp(roleMatch[2], 'i').test(`${c.role} ${c.name} ${c.description}`)) || (characters.length > 1 ? characters[characters.length - 1] : null);
    if (target) {
      operations.push({ type: 'character.remove', characterId: target.id, summary: `Remove ${target.name}` });
      notes.push(`Removed ${target.name}`);
    }
  }
  if (intent === 'add-character') {
    operations.push({ type: 'character.add', character: { name: /narrator/i.test(t) ? 'The Narrator' : 'Newcomer', role: /narrator/i.test(t) ? 'narrator' : 'supporting', description: subject }, summary: 'Add a new character' });
    notes.push('Added a new character');
  }
  if (intent === 'rename') {
    const renameMatch = t.match(/\b(?:rename|call)\s+([A-Z][\w'-]+)\s+(?:to|as)\s+([A-Z][\w'-]+)/) || t.match(/\b(?:rename|call)\s+(?:him|her|them)\s+([A-Z][\w'-]+)/);
    const oldName = renameMatch?.[1];
    const newName = renameMatch?.[renameMatch.length - 1];
    const target = oldName ? characters.find(c => c.name.toLowerCase() === oldName.toLowerCase()) : characters[0];
    if (target && newName) {
      operations.push({ type: 'character.update', characterId: target.id, patch: { name: newName }, summary: `Rename ${target.name} to ${newName}` });
      notes.push(`Renamed ${target.name} to ${newName}`);
    }
  }
  if (intent === 'appearance' || /\bmake\s+(?:the\s+)?([A-Za-z][\w'-]*)\s+(?:more|less)\s+(?:intimidat\w*|scary|menac\w*|confident|formal|older|younger|serious|dramatic)\b/i.test(t)) {
    const m = t.match(/\bmake\s+(?:the\s+)?([A-Za-z][\w'-]*)\s+(?:more|less)\s+([a-z]+)/i);
    const wanted = m?.[1]?.toLowerCase();
    let target = wanted && !['it', 'this', 'that', 'them', 'him', 'her', 'the'].includes(wanted)
      ? characters.find(c => c.name.toLowerCase() === wanted || c.role.toLowerCase() === wanted || (wanted === 'villain' && /villain|rival|antagonist/i.test(`${c.role} ${c.description}`)))
      : null;
    target = target || characters[0];
    if (target) {
      const appearance = m ? `${target.appearance ? target.appearance + '; ' : ''}${m[0]}` : subject;
      operations.push({ type: 'character.update', characterId: target.id, patch: { appearance, emotion: /\b(intimidat\w*|scary|menac\w*)\b/i.test(t) ? 'suspicious' : undefined }, summary: `Update ${target.name}'s look` });
      notes.push(`Changed ${target.name}'s look`);
    }
  }
  if (intent === 'replace-scene') {
    const sceneNo = sceneNumberFromText(t);
    let idx = sceneNo === null ? 0 : sceneNo < 0 ? scenes.length + sceneNo : Math.min(scenes.length, sceneNo) - 1;
    idx = Math.max(0, Math.min(scenes.length - 1, idx));
    if (scenes[idx]) {
      operations.push({ type: 'scene.replace', sceneId: scenes[idx].id, prompt: subject, summary: `Replace scene ${idx + 1} with: ${subject.slice(0, 80)}` });
      notes.push(`Replaced scene ${idx + 1}`);
    }
  }
  if (intent === 'remove-scene') {
    const sceneNo = sceneNumberFromText(t);
    const idx = sceneNo === null ? scenes.length - 1 : sceneNo < 0 ? scenes.length + sceneNo : Math.min(scenes.length, sceneNo) - 1;
    if (scenes[idx] && scenes.length > 1) {
      operations.push({ type: 'scene.remove', sceneId: scenes[idx].id, summary: `Remove scene ${idx + 1}` });
      notes.push(`Removed scene ${idx + 1}`);
    }
  }
  if (intent === 'add-scene') {
    operations.push({ type: 'scene.add', prompt: subject, summary: 'Add a new scene' });
    notes.push('Added a new scene');
  }
  if (intent === 'background' || intent === 'lighting' || (intent === 'genre' && /\b(noir|western|horror|sci[\s-]?fi|pastel)\b/i.test(t))) {
    const visual = { ...(project?.creative?.visual || {}) };
    const locHint = /\b(restaurant|kitchen|cafe|library|park|apartment|classroom|studio|street|banquet|moon|space|ship|bridge|courtroom|press room|office)\b/i.exec(t)?.[0] || '';
    operations.push({ type: 'style.update', visual, hint: subject, location: locHint || undefined, lighting: /\bnight|darker|moody\b/i.test(t) ? 'night' : /\bdusk|sunset\b/i.test(t) ? 'dusk' : /\bday|bright\b/i.test(t) ? 'day' : undefined, summary: 'Update visual style' });
    notes.push('Updated the visual look');
  }
  if (intent === 'remove-music') {
    operations.push({ type: 'sound.update', removeMusic: true, removeAll: /\b(silent|no sound|without sound|no music at all)\b/i.test(t), summary: 'Remove background music' });
    notes.push('Removed background music');
  } else if (intent === 'add-music') {
    operations.push({ type: 'sound.update', music: true, summary: 'Add background music' });
    notes.push('Added background music');
  } else if (intent === 'sound') {
    operations.push({ type: 'sound.update', sfx: /\b(add|louder|more)\b/i.test(t) ? 'boost' : 'adjust', summary: 'Adjust sound design' });
    notes.push('Adjusted sound design');
  }
  if (intent === 'pacing' && !operations.some(o => o.type === 'pacing' || o.type === 'scene.shorten')) {
    const factor = /\b(slower|slow it down)\b/i.test(t) ? 1.25 : 0.75;
    operations.push({ type: 'pacing', factor, summary: 'Change pacing' });
    notes.push('Adjusted pacing');
  }
  if (intent === 'animation') {
    operations.push({ type: 'animation', prompt: subject, summary: 'Refresh animation and camera' });
    notes.push('Refreshed animation and camera work');
  }
  if (intent === 'genre') {
    const genre = genreFromText(t);
    if (genre !== 'general') {
      operations.push({ type: 'genre', genre, summary: `Shift genre toward ${genre}` });
      notes.push(`Shifted genre toward ${genre}`);
    }
  }
  if (intent === 'audience') {
    const audience = /\b(kids|children)\b/i.test(t) ? 'kids' : /\b(teens?)\b/i.test(t) ? 'teens' : /\b(adults?)\b/i.test(t) ? 'adults' : 'family';
    operations.push({ type: 'audience', audience, summary: `Tune for ${audience}` });
    notes.push(`Tuned for ${audience}`);
  }
  if (intent === 'tone') {
    const tone = /\b(darker|serious)\b/i.test(t) ? 'serious' : /\b(warm|emotional|heartfelt)\b/i.test(t) ? 'warm' : 'dramatic';
    operations.push({ type: 'tone', tone, summary: `Shift tone to ${tone}` });
    notes.push(`Shifted the tone to ${tone}`);
  }
  if (intent === 'commercial') {
    operations.push({ type: 'tone', tone: 'upbeat', summary: 'Give it a commercial spot feel' });
    notes.push('Gave it a commercial feel');
  }
  if (!operations.length || intent === 'improve') {
    // Keep the original ending untouched and sharpen the middle.
    operations.push({ type: 'ending.preserve', summary: 'Keep the original ending unchanged' });
    for (let i = 0; i < Math.max(1, scenes.length - 1); i++) {
      if (!scenes[i]) break;
      operations.push({ type: 'scene.rewrite', sceneId: scenes[i].id, prompt: 'Sharpen the dialogue and add a memorable beat.', summary: `Polish scene ${i + 1}` });
    }
    notes.push('Polished the dialogue while preserving the ending');
  }
  // Explicit "preserve ending" instruction always wins over an ending rewrite.
  if (/\b(preserve|keep|don'?t change|do not change)\b[^.]*\b(ending|final scene|last scene)\b/i.test(t) && !operations.some(o => o.type === 'ending.preserve')) {
    operations.push({ type: 'ending.preserve', summary: 'Keep the original ending unchanged' });
    notes.push('Preserved the original ending');
  }
  const summary = notes.join('; ') || 'Targeted revision';
  return { intent, summary, operations };
}

// ---------------------------------------------------------------------------
// Generic mock conventions shared by the offline writer and tests
// ---------------------------------------------------------------------------
export const MOCK_MODEL_ID = 'mock:builtin-demo';

export function providerStatusLabel(provider) {
  if (!provider) return 'unknown';
  return provider.kind === 'mock' ? 'Built-in demo writer (mock)' : (provider.model || 'Model');
}

export const ENDPOINTS = Object.freeze({
  status: 'GET /api/creative/status',
  providers: 'GET /api/creative/providers',
  projects: 'GET/POST /api/creative/projects',
  project: 'GET/PATCH/DELETE /api/creative/projects/:id',
  messages: 'POST /api/creative/projects/:id/messages',
  clearChat: 'POST /api/creative/projects/:id/messages/clear',
  sceneCast: 'POST /api/creative/projects/:id/scene-cast',
  cancel: 'POST /api/creative/projects/:id/cancel',
  resume: 'POST /api/creative/projects/:id/resume',
  retry: 'POST /api/creative/projects/:id/retry',
  checkpoint: 'POST /api/creative/projects/:id/checkpoint',
  undo: 'POST /api/creative/projects/:id/undo',
  redo: 'POST /api/creative/projects/:id/redo',
  versions: 'GET/POST /api/creative/projects/:id/versions',
  duplicate: 'POST /api/creative/projects/:id/duplicate',
  render: 'POST /api/creative/projects/:id/render',
  media: 'GET /api/creative/projects/:id/media/:renderId',
  captions: 'GET /api/creative/projects/:id/captions.srt',
  frame: 'GET /api/creative/projects/:id/frame.png?t=SECONDS',
  storyboard: 'GET /api/creative/projects/:id/storyboard.png',
  package: 'GET /api/creative/projects/:id/package',
  librarySave: 'POST /api/creative/projects/:id/library/save',
  schedule: 'POST /api/creative/projects/:id/schedule',
});
