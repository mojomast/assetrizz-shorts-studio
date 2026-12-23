// Guided Director: deterministic intent recognition, planning, validation, diff
// summaries, permissions/locks and reversible proposals for six explicit modes.
// Pure and synchronous: no I/O, clock, randomness or paid providers. Stateful
// proposal storage, apply/undo, frame rendering and handoffs live in
// server/director.mjs.
import { episode as validateEpisode } from './network.mjs';
import { directEpisode, formats, formatProfiles } from './coverage.mjs';
import { toStage, syncStage } from './stage.mjs';
import { harvest } from './harvest.mjs';
import { normalizeActing, actingPresets } from './acting.mjs';
import { emotionPresets } from './performance.mjs';
import { locations } from './scenery-vocabulary.mjs';
import { guides, guideSummaries, guideById, guideForText, parseCoach, getGuide, stepHref } from './director-guides.mjs';
import {
  extractCreativeIntent, verifyRequirements, planTargetedCorrections, correctLostRequirements, looksLikeProductionBrief,
} from './creative-intent.mjs';
import { maxTokensForTask, normalizeProviderAttempt, recordProviderAttempt, TASK_TOKEN_BUDGETS } from './providers.mjs';

export const DIRECTOR_VERSION = 1;
export const TRACKS = Object.freeze(['dialogue', 'camera', 'acting', 'sound', 'graphics', 'cast', 'timing', 'set']);
export const SCOPE_KINDS = Object.freeze(['project', 'episode', 'scene', 'actor', 'lines', 'tracks', 'camera', 'graphics']);
export const EMOTIONS = Object.freeze(Object.keys(emotionPresets));

// ---------------------------------------------------------------------------
// Small deterministic helpers (browser-safe: no node: imports)
// ---------------------------------------------------------------------------
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => v === undefined ? undefined : structuredClone(v);
function httpError(status, message, code) {
  return Object.assign(new Error(message), { status }, code ? { code } : {});
}
function deq(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return false;
  if (typeof a !== 'object') return Number.isNaN(a) && Number.isNaN(b);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!deq(a[i], b[i])) return false;
    return true;
  }
  const ka = Object.keys(a).filter(k => a[k] !== undefined);
  const kb = Object.keys(b).filter(k => b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!Object.hasOwn(b, k) || !deq(a[k], b[k])) return false;
  return true;
}
function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (isObj(v)) return Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, stable(v[k])]));
  return v;
}
function hashText(text) {
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x85ebca6b) >>> 0;
    h2 = (h2 ^ (h2 >>> 13)) >>> 0;
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
const escapeRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unique = list => [...new Set(list)];
function slug(text, max = 48) {
  const s = String(text || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (s || 'scene').slice(0, max).replace(/-+$/g, '') || 'scene';
}
function compact(value, max = 220) {
  if (value === undefined) return null;
  if (typeof value === 'string') return value.length > max ? value.slice(0, max - 1) + '…' : value;
  if (value === null || typeof value !== 'object') return value;
  const json = JSON.stringify(value);
  if (json.length <= Math.max(max * 2, 360)) return clone(value);
  if (Array.isArray(value)) return { length: value.length, sample: value.slice(0, 4).map(v => compact(v, 60)) };
  return { keys: Object.keys(value).slice(0, 12), preview: json.slice(0, max) + '…' };
}
function readPath(obj, path) {
  if (!path) return obj;
  let cur = obj;
  for (const token of String(path).match(/[^.[\]]+/g) || []) {
    if (cur == null) return undefined;
    cur = cur[/^\d+$/.test(token) ? Number(token) : token];
  }
  return cur;
}

// Mirrors server/revisions.mjs trackValue, with the Director also guarding
// line.direction (acting) and soundCues (sound) so locks are never bypassed.
export function trackValue(item, key) {
  if (!item) return undefined;
  switch (key) {
    case 'cast': return [item.cast, item.rigs, item.stage?.actors];
    case 'dialogue': return item.lines.map(l => [l.text, l.speaker, l.actorId, l.silent]);
    case 'camera': return item.lines.map(l => [l.shot, l.camera, l.focus, l.zoom]);
    case 'acting': return [item.motions, item.lines.map(l => [l.acting, l.clips, l.performances, l.direction]), item.stage?.scenes.map(s => s.placements)];
    case 'sound': return [item.lines.map(l => l.audio), item.soundCues];
    case 'graphics': return [item.cues, item.transitions];
    case 'timing': return item.lines.map(l => l.duration);
    case 'set': return [item.kind, item.set, item.stage?.scenes, item.lines.map(l => l.sceneId)];
    default: return item;
  }
}
export function changedTracks(before, after) {
  const changed = [];
  for (const track of TRACKS) if (!deq(trackValue(before, track), trackValue(after, track))) changed.push(track);
  if (!changed.length && !deq(before, after)) changed.push('all');
  return changed;
}
export function episodeLocks(locks, episodeId) {
  return (Array.isArray(locks) ? locks : []).filter(l => l.kind === 'episode' && l.id === episodeId).map(l => l.track);
}

// ---------------------------------------------------------------------------
// Modes, scopes and intent catalogue
// ---------------------------------------------------------------------------
const modeDefs = [
  {
    id: 'teach', label: 'Teach me', short: 'TEACH ME', writes: false, preview: false, apply: false, undo: false,
    applyScopes: [], planScopes: [], icon: '?', tone: 'read',
    summary: 'Contextual guided steps highlight the real controls on Producer, Control, Stage, Timeline, Coverage and Library. No edits.',
    when: 'When you want to learn a production task step by step.',
    guardrails: 'Never edits, saves, locks or renders anything. Progress, dismiss and restart are stored only in this browser.',
    human: 'Mode selector, guide picker, step progress, and highlighted real controls through the coach overlay.',
  },
  {
    id: 'suggest', label: 'Suggest', short: 'SUGGEST', writes: false, preview: true, apply: false, undo: false,
    applyScopes: [], planScopes: [], icon: 'i', tone: 'read',
    summary: 'Analyzes the selected episode or scene and recommends concrete improvements with reasons derived from its real state.',
    when: 'When you want a review or ideas without committing to anything.',
    guardrails: 'Read-only. Plans show proposed operations, diffs and validation but Apply is disabled; switch to Preview to apply.',
    human: 'Analyze button, ranked suggestions with evidence and an Open in Preview action.',
  },
  {
    id: 'preview', label: 'Preview', short: 'PREVIEW', writes: false, preview: true, apply: true, undo: true,
    applyScopes: ['edit'], planScopes: [], icon: '◎', tone: 'propose',
    summary: 'Builds a reversible proposed operation batch with diffs, storyboard and frame previews without writing.',
    when: 'When you want to inspect exact changes before committing them.',
    guardrails: 'Planning never writes. Apply requires the edit scope, the expected revision, unlocked tracks and a valid episode.',
    human: 'Plan button, proposal list, diff, storyboard/frame preview, Apply and Discard.',
  },
  {
    id: 'assist', label: 'Assist', short: 'ASSIST', writes: true, preview: true, apply: true, undo: true,
    applyScopes: ['edit'], planScopes: [], icon: '→', tone: 'propose',
    summary: 'Performs the explicitly requested bounded action on the selected target after you review the proposal.',
    when: 'When you know exactly what you want changed and want a tight, reversible edit.',
    guardrails: 'Bounded to the recognized intent, selected scope and allowed tracks. Never overwrites locked fields or stale revisions.',
    human: 'Intent box with examples, scope picker, Apply and Undo.',
  },
  {
    id: 'co-direct', label: 'Co-direct', short: 'CO-DIRECT', writes: true, preview: true, apply: true, undo: true,
    applyScopes: ['edit'], planScopes: [], icon: '✦', tone: 'propose',
    summary: 'Improves only permitted areas and tracks, respecting locks and revisions, with preview then apply.',
    when: 'When you want the Director to handle part of the work while you keep protected areas.',
    guardrails: 'Tracks outside the selected scope are skipped and listed. Locked tracks are never written. Apply re-checks the revision and locks.',
    human: 'Scope picker including tracks, blocked/skipped transparency, Apply and Undo.',
  },
  {
    id: 'autopilot', label: 'Autopilot', short: 'AUTOPILOT', writes: true, preview: true, apply: true, undo: false,
    applyScopes: ['edit'], planScopes: [], icon: '⏩', tone: 'handoff',
    summary: 'Hands off to the showrunner, Factory or season autopilot with explicit budgets and permissions. Clearly labeled as a handoff.',
    when: 'When you want a bounded automation to run instead of editing fields directly.',
    guardrails: 'Nothing starts until you confirm the handoff. The mock showrunner is $0 and no paid provider is called. Factory and season jobs are asynchronous and are not undone by the Director.',
    human: 'Handoff card with engine, budgets, required scopes and Start handoff button.',
  },
];
export const modes = Object.freeze(modeDefs.map(m => Object.freeze(m)));
const modeAliases = { 'teach-me': 'teach', 'teach me': 'teach', teach: 'teach', suggest: 'suggest', suggestions: 'suggest', preview: 'preview', assist: 'assist', 'co-direct': 'co-direct', codirect: 'co-direct', 'co direct': 'co-direct', 'co_direct': 'co-direct', autopilot: 'autopilot', auto: 'autopilot' };
export function normalizeMode(value) {
  const key = String(value ?? 'suggest').trim().toLowerCase();
  const id = modeAliases[key];
  if (!id) throw httpError(400, `Unknown Director mode “${value}”. Use one of: ${modes.map(m => m.id).join(', ')}.`, 'unknown_mode');
  return id;
}
export function modeInfo(mode) { return modes.find(m => m.id === normalizeMode(mode)); }

const scopeLabels = {
  project: 'Whole project (network)', episode: 'Selected episode', scene: 'Selected scene', actor: 'Selected actor',
  lines: 'Selected lines', tracks: 'Selected tracks', camera: 'Camera & framing', graphics: 'Graphics',
};
export const scopeOptions = SCOPE_KINDS.map(kind => ({ kind, label: scopeLabels[kind], track: kind === 'camera' ? 'camera' : kind === 'graphics' ? 'graphics' : null }));

export function normalizeScope(input, { episode, selection } = {}) {
  const raw = typeof input === 'string' ? { kind: input } : (isObj(input) ? input : {});
  const sel = isObj(selection) ? selection : {};
  let kind = String(raw.kind ?? sel.scope ?? 'episode').trim().toLowerCase();
  if (kind === 'show' || kind === 'network') kind = 'project';
  if (!SCOPE_KINDS.includes(kind)) throw httpError(400, `Unknown scope “${raw.kind}”. Use one of: ${SCOPE_KINDS.join(', ')}.`, 'unknown_scope');
  const scope = { kind };
  const sceneId = raw.sceneId ?? (kind === 'scene' ? raw.id : undefined) ?? sel.sceneId;
  const actorId = raw.actorId ?? (kind === 'actor' ? raw.id : undefined) ?? sel.actorId;
  if (kind === 'scene') {
    if (sceneId) scope.id = String(sceneId);
    else if (episode?.stage) scope.id = episode.stage.scenes[0]?.id;
  }
  if (kind === 'actor') {
    if (actorId) scope.id = String(actorId);
  }
  if (kind === 'tracks' || Array.isArray(raw.tracks) || Array.isArray(sel.tracks)) {
    const source = Array.isArray(raw.tracks) ? raw.tracks : Array.isArray(sel.tracks) ? sel.tracks : [];
    const tracks = unique(source.map(t => String(t).toLowerCase())).filter(t => t === 'all' || TRACKS.includes(t));
    if (kind === 'tracks' && !tracks.length) tracks.push('all');
    if (tracks.length) scope.tracks = tracks;
  }
  const rawLines = raw.lineIndexes ?? sel.lineIndexes;
  let lineIndexes = null;
  if (Array.isArray(rawLines) && rawLines.length) lineIndexes = unique(rawLines.map(Number).filter(Number.isInteger));
  else if (Number.isInteger(sel.lineIndex)) lineIndexes = [sel.lineIndex];
  if (lineIndexes) {
    if (episode) {
      const bad = lineIndexes.filter(i => i < 0 || i >= episode.lines.length);
      if (bad.length) throw httpError(400, `Line selection outside the episode (${bad.map(i => i + 1).join(', ')}).`, 'bad_line_selection');
    }
    if (!lineIndexes.length) lineIndexes = null;
  }
  if (lineIndexes) scope.lineIndexes = lineIndexes;
  else if (kind === 'lines') {
    if (Number.isInteger(sel.lineIndex)) scope.lineIndexes = [sel.lineIndex];
    // otherwise all lines are in scope; the target reports that explicitly
  }
  return scope;
}

export function trackAllowed(track, scope) {
  if (!scope) return true;
  if (scope.kind === 'camera') return track === 'camera';
  if (scope.kind === 'graphics') return track === 'graphics';
  if (scope.kind === 'actor') return track === 'acting';
  if (Array.isArray(scope.tracks) && scope.tracks.length) return scope.tracks.includes('all') || scope.tracks.includes(track);
  return true;
}

// ---------------------------------------------------------------------------
// Recognizer
// ---------------------------------------------------------------------------
const emotionWords = {
  impatient: ['impatient', 'restless', 'fidgety', 'antsy', 'irritated', 'annoyed', 'fed up'],
  nervous: ['nervous', 'anxious', 'worried', 'jittery', 'uneasy', 'scared'],
  warm: ['warm', 'friendly', 'welcoming', 'cheerful', 'happy', 'kind'],
  deadpan: ['deadpan', 'flat', 'expressionless', 'stone-faced', 'unimpressed', 'blank'],
  triumphant: ['triumphant', 'victorious', 'proud', 'confident', 'celebratory', 'cocky'],
  suspicious: ['suspicious', 'doubtful', 'skeptical', 'wary', 'distrustful', 'paranoid'],
  shy: ['shy', 'timid', 'bashful', 'withdrawn', 'meek'],
  neutral: ['neutral', 'calm', 'relaxed', 'composed', 'even-keeled'],
};
const locationWords = {
  restaurant: ['restaurant', 'diner', 'bistro', 'eatery', 'brasserie', 'grill'],
  cafe: ['cafe', 'café', 'coffee shop', 'coffeehouse'],
  kitchen: ['kitchen'],
  park: ['park', 'garden'],
  street: ['street', 'alley', 'pavement'],
  studio: ['studio', 'newsroom'],
  apartment: ['apartment', 'flat', 'living room'],
  banquet: ['banquet', 'ballroom', 'hall'],
  classroom: ['classroom', 'school'],
  library: ['library', 'reading room'],
};
const formatWords = {
  sitcom: ['sitcom'], news: ['news', 'bulletin'], documentary: ['documentary'], interview: ['interview'],
  debate: ['debate'], 'late-night': ['late-night', 'late night', 'talkshow', 'talk show'], educational: ['educational', 'explainer'],
  reality: ['reality'], action: ['action'], drama: ['drama', 'dramatic'], mystery: ['mystery', 'suspense'],
  comedy: ['comedy'], 'game-show': ['game-show', 'game show'], 'product-demo': ['product-demo', 'product demo', 'demo'],
};
const kindFormat = { comedy: 'sitcom', news: 'news', talk: 'interview', documentary: 'documentary', game: 'game-show' };

function earliestWord(lower, map) {
  let best = null;
  for (const [key, words] of Object.entries(map)) {
    for (const word of words) {
      const re = new RegExp(`(^|[^a-z0-9-])${escapeRe(word)}([^a-z0-9-]|$)`, 'i');
      const m = re.exec(lower);
      if (m && (!best || m.index < best.index || (m.index === best.index && word.length > best.word.length))) best = { key, word, index: m.index };
    }
  }
  return best;
}
export function detectEmotion(text) {
  const best = earliestWord(String(text || '').toLowerCase(), emotionWords);
  return best ? best.key : null;
}
export function detectLocation(text) {
  const best = earliestWord(String(text || '').toLowerCase(), locationWords);
  return best ? best.key : null;
}
export function detectFormat(text) {
  const best = earliestWord(String(text || '').toLowerCase(), formatWords);
  return best && formats.includes(best.key) ? best.key : null;
}

export const INTENTS = Object.freeze([
  {
    id: 'acting.impatient', label: 'Direct a character performance',
    example: 'Make this character look more impatient',
    description: 'Sets the selected actor’s emotion, tempo and listening across their lines with acting presets and per-actor direction cues.',
    engines: ['line.acting (normalizeActing)', 'line.direction (normalizeDirection)', 'emotionPresets'], tracks: ['acting'],
    undoStrategy: 'restore-episode-snapshot',
  },
  {
    id: 'scene.dramatic', label: 'Make a scene more dramatic',
    example: 'Make this scene more dramatic',
    description: 'Composes lighting, camera coverage, pacing and performance intensity for one scene, skipping locked tracks.',
    engines: ['stage.scenes[].lighting', 'lib/coverage.mjs directEpisode(drama)', 'line.duration', 'line.acting'], tracks: ['set', 'camera', 'timing', 'acting'],
    undoStrategy: 'restore-episode-snapshot',
  },
  {
    id: 'camera.improve', label: 'Improve camera coverage',
    example: 'Improve the camera work without changing the script',
    description: 'Replans shot framing with the camera director while preserving dialogue, speakers, timing and order.',
    engines: ['lib/camera-director.mjs directEpisode', 'line.shot/focus/zoom/camera'], tracks: ['camera'],
    undoStrategy: 'restore-episode-snapshot',
  },
  {
    id: 'scene.new-restaurant', label: 'Create a styled new scene/episode',
    example: 'Create a new restaurant with the same visual style',
    description: 'Copies the selected episode’s visual style (or a matching published library scene recipe) into a new episode for a new location.',
    engines: ['toStage', 'library scene recipe + resource pin', 'episode.save (new id)'], tracks: ['set'],
    undoStrategy: 'remove-created-episode',
  },
  {
    id: 'library.find-carry', label: 'Find and apply a library animation',
    example: 'Find a suitable animation for carrying three plates',
    description: 'Searches and ranks library records with rationale, then optionally applies the best published motion to the selected line and actor.',
    engines: ['library snapshot search/ranking', 'motion clip copy + line.clips/performances', 'resource pin'], tracks: ['acting'],
    undoStrategy: 'restore-episode-snapshot',
  },
  {
    id: 'library.template', label: 'Turn a scene into a reusable template',
    example: 'Turn this scene into a reusable template',
    description: 'Harvests the selected scene with lib/harvest.mjs plus a scene template item and saves them as library drafts.',
    engines: ['lib/harvest.mjs harvest()', 'library import (draft)'], tracks: ['library'],
    undoStrategy: 'delete-library-drafts',
  },
]);
export const intentById = new Map(INTENTS.map(i => [i.id, i]));

export function recognizeIntent(text, ctx = {}) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const scores = new Map();
  const add = (id, n, why) => {
    const entry = scores.get(id) || { id, score: 0, matched: [] };
    entry.score += n; if (why) entry.matched.push(why); scores.set(id, entry);
  };
  const words = s => new RegExp(`(^|[^a-z0-9-])(${s})([^a-z0-9-]|$)`, 'i').test(lower);
  const emotion = detectEmotion(lower);
  const location = detectLocation(lower);
  const format = detectFormat(lower);

  if (words('turn|make|save|capture|convert|export|create|harvest|reuse|reusable') && words('template|reusable|reuse|harvest') && !words('find|search')) add('library.template', 6, 'template/reuse wording');
  if (words('find|search|suggest|recommend|which|what|pick|need|suitable') && words('animation|animations|motion|motions|clip|clips|gesture|library|resource')) add('library.find-carry', 5, 'library search wording');
  if (words('carry|carrying|carries|plates?|tray|serving|juggle|balanc\\w*')) add('library.find-carry', 2, 'carrying/plates phrase');
  if (words('camera|cameras|coverage|shots?|framing|cinematograph\\w*') && words('improve|better|plan|replan|direct|coverage|fix|vary|tighten|work|upgrade')) add('camera.improve', 5, 'camera/coverage wording');
  if (scores.has('camera.improve') && /\bwithout (changing|touching|altering|editing) (the )?(script|dialogue|lines|words)\b/.test(lower)) add('camera.improve', 3, 'script-preservation constraint');
  if (words('dramatic|dramati[sz]e|tension|tense|intense|intensify|suspenseful|moodier|gritty|more drama')) add('scene.dramatic', 6, 'dramatic wording');
  if (emotion && (words('make|look|feel|act|seem|be|play|more|less') || words('character|actor|performance|acting'))) add('acting.impatient', 6, `emotion “${emotion}” with performance wording`);
  if (words('character|actor|performance|acting') && words('impatient|emotion|performance|acting')) add('acting.impatient', 3, 'character performance target');
  if (location && (words('new|create|make|build|open|another|second') || /\bsame\b.*\b(style|look|visual)\b/.test(lower))) add('scene.new-restaurant', 6, `${location} + create wording`);
  if (/\b(same|similar|matching) (visual )?(style|look)\b/.test(lower)) add('scene.new-restaurant', 2, 'visual style constraint');
  const order = ['library.template', 'library.find-carry', 'camera.improve', 'scene.new-restaurant', 'scene.dramatic', 'acting.impatient'];
  let best = null;
  for (const id of order) {
    const entry = scores.get(id);
    if (entry && (!best || entry.score > best.score)) best = entry;
  }
  if (!best) return null;
  const info = intentById.get(best.id);
  return {
    id: best.id, label: info.label, example: info.example, description: info.description,
    confidence: Math.round(Math.min(1, 0.5 + best.score / 14) * 100) / 100,
    score: best.score, matched: unique(best.matched),
    params: {
      emotion, location, format,
      lineIndexes: extractLineIndexes(lower, ctx.lineCount ?? 0),
    },
  };
}

function extractLineIndexes(text, count) {
  const out = [];
  const re = /\blines?\s+(\d+(?:\s*(?:,|and|&|-|–|to)\s*\d+)*)/gi;
  let m;
  while ((m = re.exec(text))) {
    for (const part of m[1].split(/\s*(?:,|and|&)\s*/i)) {
      const range = part.split(/\s*(?:-|–|to)\s*/i).map(Number);
      // Never turn a mistyped line number into a whole-episode edit.
      if (range.length > 2 || range.some(n => !Number.isSafeInteger(n) || n < 1 || n > (count || 500))) {
        throw httpError(400, `Select lines between 1 and ${count || 500}.`, 'invalid_line_range');
      }
      if (range.length === 2) for (let i = Math.min(...range); i <= Math.max(...range); i++) out.push(i - 1);
      else if (range.length === 1) out.push(range[0] - 1);
    }
  }
  const uniqueOut = unique(out.filter(i => i >= 0 && (!count || i < count)));
  return uniqueOut.length ? uniqueOut : null;
}

// ---------------------------------------------------------------------------
// Workbench: scoped, lock-aware editing of a cloned episode
// ---------------------------------------------------------------------------
class Bench {
  constructor(episode, { scope, locked, selection, emptyMessage }) {
    this.original = episode ? clone(episode) : null;
    this.ep = episode ? clone(episode) : null;
    this.scope = scope;
    this.locked = locked;
    this.selection = selection || {};
    this.changes = [];
    this.blocked = [];
    this.scopeSkipped = [];
    this.notes = [];
    this.emptyMessage = emptyMessage || 'No changes: the selection already matches this direction.';
    this._groups = new Map();
  }
  allows(track) { return trackAllowed(track, this.scope); }
  isLocked(track) { return this.locked.has(track) || this.locked.has('all'); }
  can(track) { return this.allows(track) && !this.isLocked(track); }
  permit(track, summary, group = track) {
    if (!this.allows(track)) {
      this._skip(track, summary, group);
      return false;
    }
    if (this.isLocked(track)) {
      this._block(track, summary, group);
      return false;
    }
    return true;
  }
  _skip(track, summary, group) {
    const key = `scope|${track}|${group}`;
    const existing = this._groups.get(key);
    if (existing) { existing.count++; return; }
    const entry = { track, group, reason: `Scope “${this.scope.kind}” does not permit ${track}`, summary, count: 1 };
    this._groups.set(key, entry); this.scopeSkipped.push(entry);
  }
  _block(track, summary, group) {
    const key = `lock|${track}|${group}`;
    const existing = this._groups.get(key);
    if (existing) { existing.count++; return; }
    const entry = { track, group, reason: `${track} track is locked`, summary, count: 1 };
    this._groups.set(key, entry); this.blocked.push(entry);
  }
  blockManual(track, summary, group = track) { this._block(track, summary, group); }
  skipManual(track, summary, group = track) { this._skip(track, summary, group); }
  record(track, path, summary, fn, group = track) {
    if (!this.permit(track, summary, group)) return false;
    const before = clone(readPath(this.ep, path));
    fn(this.ep);
    const after = clone(readPath(this.ep, path));
    if (deq(before, after)) return false;
    this.changes.push({ track, path, summary, before: compact(before), after: compact(after) });
    return true;
  }
  push(change) { this.changes.push(change); }
}

function buildDiff(changes, before, after) {
  const counts = {};
  for (const c of changes) counts[c.track] = (counts[c.track] || 0) + 1;
  const summary = changes.length
    ? `${changes.length} change${changes.length === 1 ? '' : 's'} · ` + Object.entries(counts).map(([t, n]) => `${t}: ${n}`).join(', ')
    : 'No changes';
  const lines = changes.map(c => `${c.summary} [${c.track}] ${c.path}`);
  const scriptFields = changes.filter(c => /^lines\[\d+\]\.(text|speaker|actorId|silent)$/.test(c.path) || /^lines\[\d+\]\.duration$/.test(c.path));
  return {
    summary, counts, changes: changes.map(c => ({ ...c })),
    text: [summary, ...lines].join('\n'),
    scriptChanged: scriptFields.some(c => !/\.duration$/.test(c.path)),
    timingChanged: scriptFields.some(c => /\.duration$/.test(c.path)),
  };
}

function changedLineIndexes(changes, after) {
  const set = new Set();
  for (const c of changes) {
    const m = /^lines\[(\d+)\]/.exec(c.path || '');
    if (m && after?.lines?.[Number(m[1])]) set.add(Number(m[1]));
  }
  return [...set].sort((a, b) => a - b);
}

function storyboardFor(beforeEp, afterEp, lineIndexes, planByLine) {
  if (!afterEp) return [];
  const starts = [];
  let total = 0;
  for (const l of afterEp.lines) { starts.push(total); total += l.duration; }
  return lineIndexes.slice(0, 60).map(i => {
    const b = beforeEp?.lines?.[i], a = afterEp.lines[i];
    if (!a) return null;
    const p = planByLine?.get?.(i) ?? null;
    return {
      line: i + 1, start: +starts[i].toFixed(3), at: +(starts[i] + a.duration / 2).toFixed(3), duration: a.duration,
      speaker: a.speaker >= 0 ? (afterEp.cast?.[a.speaker] ?? null) : null,
      text: a.text || '',
      before: b ? { shot: b.shot ?? 'auto', focus: b.focus ?? [], zoom: b.zoom ?? null, camera: !!b.camera, acting: b.acting ?? null } : null,
      after: {
        shot: a.shot ?? 'auto', focus: a.focus ?? [], zoom: a.zoom ?? null, camera: !!a.camera, acting: a.acting ?? null,
        direction: a.direction ?? null, shotType: p?.shotType ?? null, templateName: p?.templateName ?? null,
        motion: p?.motion ?? null, reasons: p?.reasons?.slice(0, 2) ?? [],
      },
    };
  }).filter(Boolean);
}

function resolveActor(episode, { text = '', scope, selection = {} }) {
  if (!episode) return null;
  const lower = String(text).toLowerCase();
  if (episode.stage?.actors?.length) {
    const actors = episode.stage.actors;
    const named = actors.find(a => new RegExp(`(^|[^a-z0-9])${escapeRe(a.name.toLowerCase())}([^a-z0-9]|$)`).test(lower));
    const wanted = named || (scope.kind === 'actor' ? actors.find(a => a.id === scope.id || a.name.toLowerCase() === String(scope.id).toLowerCase()) : null)
      || actors.find(a => a.id === selection.actorId) || null;
    if (wanted) return { id: wanted.id, name: wanted.name, index: actors.indexOf(wanted) };
    const li = scope.lineIndexes?.[0] ?? selection.lineIndex;
    const line = Number.isInteger(li) ? episode.lines[li] : null;
    const fallback = (line && actors.find(a => a.id === line.actorId)) || actors.find(a => a.id === episode.lines.find(l => l.actorId)?.actorId) || actors[0];
    return fallback ? { id: fallback.id, name: fallback.name, index: actors.indexOf(fallback) } : null;
  }
  const cast = episode.cast || [];
  const namedIdx = cast.findIndex(n => new RegExp(`(^|[^a-z0-9])${escapeRe(n.toLowerCase())}([^a-z0-9]|$)`).test(lower));
  if (namedIdx >= 0) return { id: `actor-${namedIdx + 1}`, name: cast[namedIdx], index: namedIdx };
  const raw = (scope.kind === 'actor' ? scope.id : null) ?? selection.actorId ?? null;
  if (raw) {
    const m = /^actor-(\d+)$/.exec(String(raw));
    if (m && cast[Number(m[1]) - 1] !== undefined) return { id: `actor-${Number(m[1])}`, name: cast[Number(m[1]) - 1], index: Number(m[1]) - 1 };
    const idx = cast.findIndex(n => n.toLowerCase() === String(raw).toLowerCase());
    if (idx >= 0) return { id: `actor-${idx + 1}`, name: cast[idx], index: idx };
  }
  const li = scope.lineIndexes?.[0] ?? selection.lineIndex;
  const line = Number.isInteger(li) ? episode.lines[li] : null;
  const idx = line && line.speaker >= 0 ? line.speaker : (episode.lines.find(l => l.speaker >= 0)?.speaker ?? 0);
  if (cast[idx] === undefined) return null;
  return { id: `actor-${idx + 1}`, name: cast[idx], index: idx };
}

function resolveSceneId(episode, { text = '', scope, selection = {} }) {
  const stage = episode?.stage;
  if (scope.kind === 'scene' && scope.id) {
    if (stage && !stage.scenes.some(s => s.id === scope.id)) throw httpError(400, `Unknown scene: ${scope.id}`);
    return scope.id;
  }
  if (selection.sceneId) {
    if (stage && !stage.scenes.some(s => s.id === selection.sceneId)) throw httpError(400, `Unknown scene: ${selection.sceneId}`);
    return selection.sceneId;
  }
  const lower = String(text).toLowerCase();
  if (stage) {
    const named = stage.scenes.find(s => lower.includes(s.name.toLowerCase()));
    if (named) return named.id;
    const loc = detectLocation(lower);
    if (loc) { const byLoc = stage.scenes.find(s => s.location === loc); if (byLoc) return byLoc.id; }
    return stage.scenes[0]?.id ?? null;
  }
  return null;
}

function lineIndexesFor(bench, sceneId, { sceneOnly = false } = {}) {
  const lines = bench.ep.lines;
  let list = lines.map((_, i) => i);
  if (bench.scope.lineIndexes?.length) return list.filter(i => bench.scope.lineIndexes.includes(i));
  if (sceneOnly && sceneId && bench.ep.stage) {
    const scoped = list.filter(i => lines[i].sceneId === sceneId);
    if (scoped.length) return scoped;
  }
  return list;
}

// ---------------------------------------------------------------------------
// Intent builders
// ---------------------------------------------------------------------------
function buildActing(wb, ctx, intent) {
  const actor = resolveActor(ctx.episode, { text: ctx.text, scope: wb.scope, selection: ctx.selection });
  if (!actor) throw httpError(400, 'No actor or cast member is available to direct. Add a cast member first.', 'no_actor');
  const emotion = intent.params.emotion || 'impatient';
  const preset = emotionPresets[emotion] || emotionPresets.neutral;
  const listeningMap = { impatient: 'skeptical', nervous: 'attentive', warm: 'smile', deadpan: 'none', triumphant: 'smile', suspicious: 'skeptical', shy: 'nod', neutral: 'attentive' };
  const reactionMap = { impatient: 'skeptical', nervous: 'concerned', warm: 'present', deadpan: 'deadpan', triumphant: 'cheer', suspicious: 'skeptical', shy: 'present', neutral: 'present' };
  const listening = listeningMap[emotion];
  const isStage = !!ctx.episode.stage;
  const indexes = lineIndexesFor(wb, ctx.sceneId, { sceneOnly: false });
  const target = {
    kind: wb.scope.kind, episodeId: ctx.episode.id, episodeTitle: ctx.episode.title,
    actorId: actor.id, actorName: actor.name, sceneId: ctx.sceneId, lineIndexes: indexes,
    ...(wb.scope.tracks ? { tracks: wb.scope.tracks } : {}),
  };
  const performance = [];
  let speakerLines = 0, listenerLines = 0;
  for (const i of indexes) {
    const line = ctx.episode.lines[i];
    const isSpeaker = isStage ? (line.actorId === actor.id || wb.ep.lines[i].actorId === actor.id) : line.speaker === actor.index;
    if (isSpeaker) {
      speakerLines++;
      const beforeActing = clone(wb.ep.lines[i].acting);
      wb.record('acting', `lines[${i}].acting`,
        `Line ${i + 1}: ${actor.name} performance → ${emotion} (tempo ${preset.tempo}×, amplitude ${preset.amplitude}×)`, ep => {
          const prev = normalizeActing(ep.lines[i].acting || {});
          ep.lines[i].acting = { ...prev, emotion, tempo: preset.tempo, amplitude: preset.amplitude };
        });
      if (isStage) {
        wb.record('acting', `lines[${i}].direction`,
          `Line ${i + 1}: ${actor.name} direction adds ${emotion} emotion and ${listening} listening`, ep => {
            ep.lines[i].direction ??= {};
            ep.lines[i].direction[actor.id] = { ...(ep.lines[i].direction[actor.id] || {}), emotion, listening, tempo: preset.tempo, amplitude: preset.amplitude };
          }, 'acting lines');
      }
      performance.push({ line: i + 1, role: 'speaker', before: beforeActing ?? null, after: wb.ep.lines[i].acting ?? null });
    } else if (isStage) {
      listenerLines++;
      const beforeDirection = clone(wb.ep.lines[i].direction?.[actor.id]);
      wb.record('acting', `lines[${i}].direction`,
        `Line ${i + 1}: ${actor.name} listens as ${emotion} (${listening})`, ep => {
          ep.lines[i].direction ??= {};
          ep.lines[i].direction[actor.id] = { ...(ep.lines[i].direction[actor.id] || {}), emotion, listening };
        }, 'acting lines');
      performance.push({ line: i + 1, role: 'listener', before: beforeDirection ?? null, after: wb.ep.lines[i].direction?.[actor.id] ?? null });
    } else if ((ctx.episode.cast?.length ?? 0) === 2) {
      listenerLines++;
      const beforeActing = clone(wb.ep.lines[i].acting);
      wb.record('acting', `lines[${i}].acting`,
        `Line ${i + 1}: ${actor.name} listener reaction → ${reactionMap[emotion]}`, ep => {
          const prev = normalizeActing(ep.lines[i].acting || {});
          ep.lines[i].acting = { ...prev, reaction: reactionMap[emotion], intensity: Math.max(prev.intensity, 0.7), emotion, tempo: preset.tempo, amplitude: preset.amplitude };
        }, 'acting lines');
      performance.push({ line: i + 1, role: 'listener', before: beforeActing ?? null, after: wb.ep.lines[i].acting ?? null });
    }
  }
  const rationale = [
    `Selected actor: ${actor.name} (${actor.id}); ${speakerLines} speaking line${speakerLines === 1 ? '' : 's'} and ${listenerLines} listening line${listenerLines === 1 ? '' : 's'} in scope.`,
    `Uses the built-in “${emotion}” emotion preset: tempo ${preset.tempo}×, amplitude ${preset.amplitude}×, ${listening} listening — “${preset.description}”.`,
    isStage
      ? 'Per-actor line.direction cues make the emotion precise even when the actor is not speaking; line.acting directs their spoken lines.'
      : 'Presenter-format episodes use line.acting only (emotion on spoken lines, reaction on listener lines); convert to Stage for per-actor gaze and listening.',
  ];
  return {
    target, rationale, performance,
    preview: { performance: performance.slice(0, 60), storyboard: [] },
    previewLineIndexes: indexes,
    params: { emotion, actorId: actor.id, actorName: actor.name },
  };
}

function convertToStage(wb, summary = 'Convert the presenter layout to a movable stage so scene lighting and blocking can be directed') {
  if (wb.ep.stage) return false;
  const needed = ['set', 'acting', 'cast', 'dialogue'];
  const blockedTracks = [];
  const skippedTracks = [];
  for (const track of needed) {
    if (!wb.allows(track)) { wb.skipManual(track, 'Stage conversion for scene/camera direction', 'stage conversion'); skippedTracks.push(track); }
    else if (wb.isLocked(track)) { wb.blockManual(track, 'Stage conversion for scene/camera direction', 'stage conversion'); blockedTracks.push(track); }
  }
  if (blockedTracks.length || skippedTracks.length) {
    wb.notes.push(`Stage conversion skipped because ${[...blockedTracks, ...skippedTracks].join(', ')} ${blockedTracks.length + skippedTracks.length === 1 ? 'is' : 'are'} ${blockedTracks.length ? 'locked' : 'outside scope'}${blockedTracks.length && skippedTracks.length ? ' or outside scope' : ''}; legacy or partial-direction fallbacks apply where possible.`);
    return false;
  }
  const changed = wb.record('set', 'stage', summary, ep => {
    const staged = toStage(ep);
    for (const key of Object.keys(ep)) delete ep[key];
    Object.assign(ep, staged);
  });
  return changed;
}

function applyCameraPlan(wb, ctx, direction, { lineIndexes, sceneOnly = false, converted = false }) {
  const indexes = lineIndexes;
  const planByLine = new Map(direction.plan.map(p => [p.line, p]));
  const isStage = !!wb.ep.stage;
  let framingChanges = 0, focusChanges = 0, cameraMoves = 0;
  for (const i of indexes) {
    const p = planByLine.get(i);
    if (!p) continue;
    const line = wb.ep.lines[i];
    if (isStage) {
      if ((line.shot ?? 'auto') !== p.framing) {
        if (wb.record('camera', `lines[${i}].shot`, `Line ${i + 1}: shot ${line.shot ?? 'auto'} → ${p.framing} (${p.shotType})`, ep => { ep.lines[i].shot = p.framing; }, 'camera lines')) framingChanges++;
      }
      const beforeFocus = JSON.stringify(line.focus ?? []);
      if (beforeFocus !== JSON.stringify(p.focus ?? [])) {
        if (wb.record('camera', `lines[${i}].focus`, `Line ${i + 1}: focus ${JSON.stringify(line.focus ?? [])} → ${JSON.stringify(p.focus ?? [])} (${p.templateName})`, ep => { ep.lines[i].focus = [...p.focus]; }, 'camera lines')) focusChanges++;
      }
      const beforeZoom = line.zoom ?? null;
      if (beforeZoom !== (p.zoom ?? null)) {
        wb.record('camera', `lines[${i}].zoom`, `Line ${i + 1}: zoom ${beforeZoom ?? 'auto'} → ${p.zoom ?? 'auto'}`, ep => {
          if (p.zoom == null) delete ep.lines[i].zoom; else ep.lines[i].zoom = p.zoom;
        }, 'camera lines');
      }
      const beforeCamera = JSON.stringify(line.camera ?? null);
      if (beforeCamera !== JSON.stringify(p.camera ?? null)) {
        wb.record('camera', `lines[${i}].camera`, `Line ${i + 1}: ${p.camera ? `camera move ${p.motion}` : 'camera preset removed'}`, ep => {
          if (p.camera) ep.lines[i].camera = clone(p.camera); else delete ep.lines[i].camera;
        }, 'camera lines');
        if (p.camera) cameraMoves++;
      }
    } else {
      // Legacy presenter fallback: only shot side is persisted by the episode validator.
      if ((line.shot ?? 'auto') !== p.framing) {
        if (wb.record('camera', `lines[${i}].shot`, `Line ${i + 1}: shot ${line.shot ?? 'auto'} → ${p.framing} (${p.shotType}; focus/zoom need a stage)`, ep => { ep.lines[i].shot = p.framing; }, 'camera lines')) framingChanges++;
      }
    }
  }
  return { planByLine, framingChanges, focusChanges, cameraMoves, isStage, converted };
}

function buildCameraImprove(wb, ctx, intent) {
  const format = intent.params.format || kindFormat[ctx.episode.kind] || 'balanced';
  const formatId = formats.includes(format) ? format : 'sitcom';
  // Never stage-convert (or plan anything) when the camera track itself is locked or outside scope.
  if (!wb.allows('camera') || wb.isLocked('camera')) {
    wb.permit('camera', 'Apply camera coverage changes', 'camera plan');
    return {
      target: { kind: wb.scope.kind, episodeId: ctx.episode.id, episodeTitle: ctx.episode.title, sceneId: ctx.sceneId, lineIndexes: [], format: formatId },
      rationale: [wb.isLocked('camera')
        ? 'The camera track is locked on this episode, so no framing changes are proposed and the layout is left untouched.'
        : `Scope “${wb.scope.kind}” does not permit camera changes.`],
      preview: { storyboard: [], performance: [], recommendations: [] }, previewLineIndexes: [], params: { format: formatId },
    };
  }
  const converted = convertToStage(wb, 'Convert the presenter layout to a stage so focus, zoom and camera moves can be applied');
  const indexes = lineIndexesFor(wb, ctx.sceneId, { sceneOnly: ctx.scopeKind === 'scene' });
  let direction;
  try {
    direction = directEpisode(clone(wb.ep), { strategy: formatId });
  } catch (error) {
    throw httpError(400, `Camera direction failed: ${error.message}`, 'camera_failed');
  }
  const applied = applyCameraPlan(wb, ctx, direction, { lineIndexes: indexes, converted });
  const d = direction.diagnostics;
  const rationale = [
    `Uses the automatic camera director format “${d.formatName}” (${d.format}) with ${d.shots ? Object.values(d.shots).reduce((a, b) => a + (b || 0), 0) : 0} planned shots, ${d.cuts} cuts and ${d.averageShotLength}s average shot length.`,
    applied.isStage
      ? 'Framing is written to line.shot, line.focus, line.zoom and line.camera; dialogue text, speakers, durations and order are untouched.'
      : 'Stage conversion was skipped (locked or out of scope), so only legacy shot sides were written; script text, speakers and durations are untouched.',
    `Coverage mix: ${Object.entries(d.coverage || {}).filter(([k, v]) => typeof v === 'number' && v > 0 && !['unsupported', 'inlineCutaways'].includes(k)).map(([k, v]) => `${k} ${v}`).join(', ') || 'n/a'}.`,
  ];
  if (wb.notes.length) rationale.push(...wb.notes);
  const target = {
    kind: wb.scope.kind, episodeId: ctx.episode.id, episodeTitle: ctx.episode.title, sceneId: ctx.sceneId,
    lineIndexes: indexes, format: formatId, formatName: d.formatName,
    ...(wb.scope.tracks ? { tracks: wb.scope.tracks } : {}),
  };
  return {
    target, rationale,
    preview: {
      storyboard: storyboardFor(ctx.episode, wb.ep, applied.isStage ? indexes : indexes, applied.planByLine),
      diagnostics: d, converted: applied.converted,
    },
    previewLineIndexes: indexes, params: { format: formatId, formatName: d.formatName }, formatId,
  };
}

function buildDramatic(wb, ctx) {
  const rationale = [];
  const converted = convertToStage(wb, 'Convert the presenter layout to a movable stage so lighting, blocking and focus can be directed');
  if (converted) rationale.push('Converted the presenter layout to a movable stage with toStage() so scene lighting, blocking and focus-based framing can be directed.');
  const sceneId = wb.ep.stage ? (ctx.sceneId && wb.ep.stage.scenes.some(s => s.id === ctx.sceneId) ? ctx.sceneId : wb.ep.stage.scenes[0].id) : null;
  // 1. Lighting (set track)
  if (wb.ep.stage && sceneId) {
    const idx = wb.ep.stage.scenes.findIndex(s => s.id === sceneId);
    const scene = wb.ep.stage.scenes[idx];
    const current = scene.lighting ?? 'day';
    const next = current === 'day' ? 'dusk' : current === 'dusk' ? 'night' : null;
    if (next) {
      const changed = wb.record('set', `stage.scenes[${idx}].lighting`, `Scene “${scene.name}”: lighting ${current} → ${next} for stronger contrast`, ep => { ep.stage.scenes[idx].lighting = next; });
      if (changed) rationale.push(`Scene “${scene.name}” lighting moved ${current} → ${next}; dusk/night raises contrast without changing the set or script.`);
    } else {
      rationale.push(`Scene “${scene.name}” is already lit ${current}; lighting left unchanged.`);
    }
  } else if (wb.ep.stage && !sceneId) {
    rationale.push('No scene available for lighting.');
  }
  // 2. Camera (camera track) with the drama format
  const sceneOnly = !!sceneId;
  const indexes = lineIndexesFor(wb, sceneId, { sceneOnly });
  let direction = null, applied = null;
  try {
    direction = directEpisode(clone(wb.ep), { strategy: 'drama' });
    applied = applyCameraPlan(wb, ctx, direction, { lineIndexes: indexes, converted });
    rationale.push(`Camera director “drama” format replans ${indexes.length} line${indexes.length === 1 ? '' : 's'} in the scene with motivated push-ins, OTS coverage and closer reaction shots.`);
  } catch (error) {
    rationale.push(`Camera replan unavailable: ${error.message}.`);
  }
  // 3. Pacing (timing track): let the scene's last spoken beat land
  const spoken = indexes.filter(i => !wb.ep.lines[i].silent && wb.ep.lines[i].speaker >= 0);
  const beat = spoken.length ? spoken[spoken.length - 1] : indexes[indexes.length - 1];
  if (Number.isInteger(beat)) {
    const current = wb.ep.lines[beat].duration;
    const next = Math.round(Math.min(30, current + (current <= 6 ? 0.5 : 1.0)) * 10) / 10;
    if (next > current) {
      const changed = wb.record('timing', `lines[${beat}].duration`, `Line ${beat + 1}: hold ${current}s → ${next}s so the scene's final beat lands`, ep => { ep.lines[beat].duration = next; });
      if (changed) rationale.push(`Extended line ${beat + 1} by ${+(next - current).toFixed(2)}s (${current}s → ${next}s) to give the scene's closing beat room.`);
    }
  }
  // 4. Acting (acting track): raise intensity, amplitude, slow tempo
  let actingCount = 0;
  for (const i of indexes) {
    const line = wb.ep.lines[i];
    const prev = normalizeActing(line.acting || {});
    const next = { ...prev, intensity: Math.max(prev.intensity ?? 1, 0.85), tempo: Math.min(prev.tempo ?? 1, 0.9), amplitude: Math.max(prev.amplitude ?? 1, 1.15) };
    if (deq(prev, next)) continue;
    if (wb.record('acting', `lines[${i}].acting`, `Line ${i + 1}: performance tempo ${prev.tempo ?? 1}→${next.tempo}, amplitude ${prev.amplitude ?? 1}→${next.amplitude}`, ep => { ep.lines[i].acting = next; }, 'acting lines')) actingCount++;
  }
  if (actingCount) rationale.push(`Raised performance amplitude to 1.15× and slowed tempo to 0.9× on ${actingCount} line${actingCount === 1 ? '' : 's'} for weightier delivery.`);
  if (wb.notes.length) rationale.push(...wb.notes);

  const scene = wb.ep.stage?.scenes.find(s => s.id === sceneId);
  const target = {
    kind: wb.scope.kind, episodeId: ctx.episode.id, episodeTitle: ctx.episode.title,
    sceneId, sceneName: scene?.name ?? null, location: scene?.location ?? null,
    lineIndexes: indexes, ...(wb.scope.tracks ? { tracks: wb.scope.tracks } : {}),
  };
  return {
    target, rationale,
    preview: {
      storyboard: direction ? storyboardFor(ctx.episode, wb.ep, indexes, applied.planByLine) : storyboardFor(ctx.episode, wb.ep, indexes),
      diagnostics: direction?.diagnostics ?? null,
      scene: scene ? { id: scene.id, name: scene.name, location: scene.location, lighting: scene.lighting ?? 'day', props: scene.props.length, placements: scene.placements.length } : null,
      converted,
    },
    previewLineIndexes: indexes,
    params: { sceneId, lighting: scene?.lighting ?? null, tracks: ['set', 'camera', 'timing', 'acting'] },
  };
}

function safeIdPart(text, max = 30) { return slug(text, max).replace(/-/g, '-') || 'item'; }

function buildNewRestaurant(wb, ctx, intent) {
  const location = intent.params.location || 'restaurant';
  if (!locations.includes(location)) throw httpError(400, `Unsupported location: ${location}`);
  const label = location === 'restaurant' ? 'restaurant' : location;
  const source = ctx.episode;
  const staged = toStage(clone(source));
  const srcScene = staged.stage.scenes.find(s => s.id === ctx.sceneId) || staged.stage.scenes[0];
  const libraryItems = Array.isArray(ctx.libraryItems) ? ctx.libraryItems : [];
  // Rank library scene recipes for the new location by visual-style similarity.
  const candidates = libraryItems.filter(i => i.type === 'scene' && i.data?.location === location && (i.status === 'published' || i.status === undefined));
  const srcKinds = new Set((srcScene.props || []).map(p => p.kind));
  const scored = candidates.map(item => {
    const data = item.data || {};
    let score = 0; const why = [];
    if ((data.lighting ?? 'day') === (srcScene.lighting ?? 'day')) { score += 3; why.push(`lighting ${data.lighting ?? 'day'} matches`); }
    const sharedKinds = (data.props || []).filter(p => srcKinds.has(p.kind)).map(p => p.kind);
    score += sharedKinds.length * 2; if (sharedKinds.length) why.push(`shared props ${unique(sharedKinds).join(', ')}`);
    if (srcScene.backdrop && data.backdrop) { score += 1; why.push('backdrop present'); }
    if ((data.name || '').toLowerCase().includes(location)) score += 0.5;
    if (!why.length) why.push(`matching ${location} location${data.lighting ? ` (${data.lighting} look)` : ''}`);
    return { item, score, why };
  }).sort((a, b) => b.score - a.score || String(a.item.id).localeCompare(String(b.item.id)));
  const recipe = scored[0] || null;
  const recipeData = recipe?.item?.data || null;

  const usedEpisodeIds = new Set((ctx.network?.episodes || []).map(e => e.id));
  let newId = `ep-${slug(location, 24)}-${hashText(ctx.episode.id + '|' + location + '|' + ctx.revision).slice(0, 8)}`;
  for (let n = 2; usedEpisodeIds.has(newId); n++) newId = `ep-${slug(location, 24)}-${hashText(ctx.episode.id + '|' + location + '|' + ctx.revision).slice(0, 8)}-${n}`;
  const otherScenes = staged.stage.scenes.filter(s => s.id !== srcScene.id);
  let sceneId = `scene-${slug(location, 36)}-1`;
  for (let n = 2; staged.stage.scenes.some(s => s.id === sceneId) && n < 1000; n++) sceneId = `scene-${slug(location, 36)}-${n}`;
  const actors = staged.stage.actors;
  const newScene = {
    id: sceneId, name: `New ${label}`, location,
    ...(srcScene.lighting ? { lighting: srcScene.lighting } : recipeData?.lighting ? { lighting: recipeData.lighting } : {}),
    ...(srcScene.backdrop ? { backdrop: clone(srcScene.backdrop) } : recipeData?.backdrop ? { backdrop: clone(recipeData.backdrop) } : {}),
    placements: [], props: [],
  };
  let actorIndex = 0;
  const ownerMap = new Map();
  const actorIds = new Set(actors.map(a => a.id));
  if (recipeData) {
    for (const p of recipeData.placements || []) {
      if (!actors.length) break;
      const target = actors[actorIndex % actors.length];
      ownerMap.set(p.actorId, target.id);
      if (!newScene.placements.some(x => x.actorId === target.id)) newScene.placements.push({ ...clone(p), actorId: target.id });
      actorIndex++;
    }
    const usedPropIds = new Set(actorIds);
    for (const p of recipeData.props || []) {
      const prop = clone(p);
      let pid = prop.id || p.kind;
      for (let n = 2; usedPropIds.has(pid); n++) pid = `${p.id || p.kind}-${n}`;
      prop.id = pid; usedPropIds.add(pid);
      if (prop.ownerId !== undefined) {
        if (ownerMap.has(prop.ownerId)) prop.ownerId = ownerMap.get(prop.ownerId);
        else if (!actorIds.has(prop.ownerId)) delete prop.ownerId;
      }
      newScene.props.push(prop);
    }
  } else {
    for (const p of srcScene.placements || []) {
      if (!actorIds.has(p.actorId)) continue;
      newScene.placements.push(clone(p));
      if (!newScene.placements.some(x => x.actorId === p.actorId)) newScene.placements.push({ actorId: p.actorId, x: 640, y: 600 });
    }
    newScene.props = clone(srcScene.props || []);
  }
  // Every actor must appear at most once in placements.
  const seen = new Set();
  newScene.placements = newScene.placements.filter(p => actorIds.has(p.actorId) && !seen.has(p.actorId) && seen.add(p.actorId));
  if (actors.length && !newScene.placements.length) {
    const cols = Math.max(1, Math.min(actors.length, 3));
    actors.forEach((a, i) => newScene.placements.push({ actorId: a.id, x: Math.round(1280 * ((i % cols) + 1) / (cols + 1)), y: 600 }));
  }

  const next = staged;
  next.id = newId;
  next.title = `${source.title} — New ${label}`.slice(0, 120);
  next.stage = { version: 1, actors: clone(staged.stage.actors), scenes: [newScene, ...clone(otherScenes)] };
  const focusTargets = new Set([...actorIds, ...newScene.props.map(p => p.id)]);
  for (const line of next.lines) {
    // Only lines staged in the copied scene move to the new location; other scenes keep their lines.
    if (line.sceneId !== srcScene.id) continue;
    line.sceneId = sceneId;
    if (line.focus) {
      const kept = line.focus.filter(id => focusTargets.has(id));
      if (kept.length) line.focus = kept; else delete line.focus;
    }
    delete line.camera;
  }
  delete next.decisions;
  if (recipe?.item && recipe.item.status !== 'draft') {
    const pin = { id: recipe.item.id, version: recipe.item.version };
    next.resources = [...(next.resources || []).filter(r => !(r.id === pin.id && r.version === pin.version)), pin];
  }
  // Validate through the real episode contract before proposing.
  let validated;
  try { validated = validateEpisode(next); }
  catch (error) { throw httpError(400, `New ${label} episode failed validation: ${error.message}`, 'invalid_new_episode'); }
  // Keep the validated output as the proposed episode (normalized).
  Object.assign(wb, { ep: validated });
  const style = {
    sourceEpisodeId: source.id, sourceSceneId: srcScene.id, sourceLighting: srcScene.lighting ?? 'day',
    sourcePropKinds: unique([...srcKinds]), sourceHasBackdrop: !!srcScene.backdrop,
    libraryRecipe: recipe ? { id: recipe.item.id, version: recipe.item.version, name: recipe.item.name, why: recipe.why, score: recipe.score } : null,
  };
  wb.push({ track: 'set', path: `newEpisode(${newId})`, summary: `Create new episode “${validated.title}” (${newId}) with scene “${newScene.name}” at location ${location}`, before: null, after: { episodeId: newId, sceneId, location, lighting: newScene.lighting ?? 'day', props: newScene.props.length, placements: newScene.placements.length } });
  wb.push({ track: 'set', path: `newEpisode(${newId}).scene`, summary: recipe ? `Reuse library scene recipe ${recipe.item.id}@${recipe.item.version} (${recipe.why.join('; ') || 'same location'})` : `Copy the source scene layout, lighting and ${source.set ? 'backdrop set “' + source.set + '”' : 'placement style'}`, before: { sceneId: srcScene.id, location: srcScene.location, lighting: srcScene.lighting ?? 'day', props: (srcScene.props || []).length }, after: { sceneId, location, lighting: newScene.lighting ?? 'day', props: newScene.props.length } });
  if (recipe?.item) wb.push({ track: 'set', path: `resources[${recipe.item.id}]`, summary: `Pin published library recipe ${recipe.item.id}@${recipe.item.version}`, before: null, after: { id: recipe.item.id, version: recipe.item.version } });
  const rationale = [
    `Adds a brand-new episode (${newId}); the selected episode “${source.title}” is never modified, so its locks and revision content are unaffected.`,
    recipe
      ? `Copies visual style from the published library scene recipe ${recipe.item.id}@${recipe.item.version} (“${recipe.item.name}”) — ${recipe.why.join(', ') || 'matching location'} — with ${newScene.props.length} props and location ${location}.`
      : `Copies the source scene’s lighting, backdrop and placement style into a new ${location} scene with ${newScene.props.length} props.`,
    `Reuses the source episode’s cast (${actors.length}), dialogue (${validated.lines.length} lines) and pacing as an editable starting point; decisions, per-line camera moves and stale focus targets are cleared.`,
    'Saves a new episode with a fresh ID, so nothing is silently overwritten. Undo removes the created episode.',
  ];
  // Storyboard of the new episode: every line is in the new scene.
  const starts = []; let total = 0;
  for (const l of validated.lines) { starts.push(total); total += l.duration; }
  const storyboard = validated.lines.slice(0, 30).map((l, i) => ({
    line: i + 1, start: +starts[i].toFixed(3), at: +(starts[i] + l.duration / 2).toFixed(3), duration: l.duration,
    speaker: l.speaker >= 0 ? validated.cast[l.speaker] : null, text: l.text,
    before: null, after: { shot: l.shot ?? 'auto', focus: l.focus ?? [], zoom: l.zoom ?? null, camera: !!l.camera, acting: l.acting ?? null, shotType: null, templateName: null, motion: null, reasons: [] },
  }));
  return {
    target: { kind: wb.scope.kind, episodeId: source.id, episodeTitle: source.title, sceneId: srcScene.id, location, newEpisodeId: newId },
    rationale,
    preview: {
      newEpisode: { id: newId, title: validated.title, kind: validated.kind, cast: validated.cast, scene: { ...newScene, props: newScene.props.map(p => ({ id: p.id, kind: p.kind, label: p.label ?? null, color: p.color ?? null })) }, lineCount: validated.lines.length, duration: +total.toFixed(2) },
      style, storyboard, libraryRecipe: style.libraryRecipe, convertedFromPresenter: !source.stage,
    },
    previewLineIndexes: storyboard.map(s => s.line - 1),
    params: { location, newEpisodeId: newId, sceneId, recipe: style.libraryRecipe }, createsEpisode: newId,
  };
}

const searchStop = new Set(['find', 'a', 'an', 'the', 'suitable', 'for', 'of', 'to', 'with', 'and', 'animation', 'animations', 'motion', 'motions', 'clip', 'clips', 'library', 'best', 'good', 'that', 'this', 'in', 'on', 'please', 'can', 'you', 'me', 'i', 'need', 'want', 'show', 'suggest', 'recommend', 'which', 'what', 'is', 'are', 'look', 'search', 'pick', 'resource', 'resources', 'gesture', 'gestures']);
const tokenSynonyms = {
  carry: ['carry', 'carrying', 'carried', 'hold', 'holding', 'lift', 'walk', 'transport', 'serve', 'serving'],
  carrying: ['carry', 'carrying', 'carried', 'hold', 'holding', 'lift', 'walk', 'transport', 'serve', 'serving'],
  plate: ['plate', 'plates', 'tray', 'serving', 'dish', 'bowl', 'banquet', 'cafeteria'],
  plates: ['plate', 'plates', 'tray', 'serving', 'dish', 'bowl', 'banquet', 'cafeteria'],
  three: ['three', 'stack', 'tray', 'serving'],
  waiter: ['waiter', 'server', 'serving', 'tray', 'restaurant'],
  waitress: ['waitress', 'server', 'serving', 'tray', 'restaurant'],
  juggle: ['juggle', 'hot-potato', 'balance', 'fumble'],
  box: ['box', 'parcel', 'heavy', 'carry'],
  cup: ['cup', 'carry', 'cafe'],
  loop: ['loop'],
  walk: ['walk', 'locomotion', 'carry'],
};
const typeWords = [['motion', ['animation', 'animations', 'motion', 'motions', 'clip', 'clips', 'gesture', 'gestures']], ['prop', ['prop', 'props']], ['scene', ['scene', 'scenes', 'set']], ['camera', ['camera', 'cameras', 'shot']], ['graphics', ['graphics', 'graphic', 'lower-third', 'cue']], ['character', ['character', 'characters']]];
function extractSearchTokens(text) {
  const lower = String(text || '').toLowerCase();
  const raw = (lower.match(/[a-z0-9][a-z0-9-]*/g) || []).filter(t => !searchStop.has(t) && t.length > 1);
  return unique(raw).slice(0, 10);
}
function expandTokens(tokens) {
  const expanded = [];
  for (const token of tokens) {
    expanded.push({ token, kind: 'keyword' });
    const syns = tokenSynonyms[token] || [];
    for (const s of syns) if (s !== token) expanded.push({ token: s, kind: 'synonym', from: token });
  }
  return expanded;
}

export function rankLibrary(episodeOrText, libraryItems, queryText) {
  const text = String(queryText ?? episodeOrText ?? '');
  const items = Array.isArray(libraryItems) ? libraryItems : [];
  const lower = text.toLowerCase();
  const preferredType = (typeWords.find(([, words]) => words.some(w => new RegExp(`(^|[^a-z0-9-])${escapeRe(w)}([^a-z0-9-]|$)`).test(lower)))?.[0]) || null;
  const baseTokens = extractSearchTokens(text);
  const tokens = expandTokens(baseTokens);
  const scored = [];
  for (const item of items) {
    if (preferredType && item.type !== preferredType) continue;
    const status = item.status || 'published';
    if (status === 'deprecated') continue;
    const id = String(item.id || '').toLowerCase(), name = String(item.name || '').toLowerCase();
    const desc = String(item.description || '').toLowerCase();
    const tags = (item.tags || []).map(t => String(t).toLowerCase());
    const dataText = JSON.stringify([item.data?.id, item.data?.name, item.data?.label, item.data?.kind, item.data?.description].filter(Boolean)).toLowerCase();
    let score = 0; const rationale = []; const warnings = [];
    const matched = new Set();
    for (const t of tokens) {
      const weight = t.kind === 'keyword' ? 1 : 0.55;
      let hit = 0;
      if (id === t.token) { score += 5 * weight; hit = 1; rationale.push(`id is “${t.token}”${t.from ? ` (synonym of “${t.from}”)` : ''}`); }
      else if (id.includes(t.token)) { score += 3.4 * weight; hit = 1; rationale.push(`id mentions “${t.token}”${t.from ? ` (synonym of “${t.from}”)` : ''}`); }
      if (name.includes(t.token)) { score += 3 * weight; hit = 1; rationale.push(`name “${item.name}” mentions “${t.token}”`); }
      if (tags.some(tag => tag === t.token)) { score += 2.6 * weight; hit = 1; rationale.push(`tag “${t.token}”`); }
      else if (tags.some(tag => tag.includes(t.token))) { score += 1.8 * weight; hit = 1; rationale.push(`tag matches “${t.token}”`); }
      if (desc.includes(t.token)) { score += 1.5 * weight; hit = 1; rationale.push(`description mentions “${t.token}”`); }
      if (dataText.includes(t.token)) { score += 1.2 * weight; hit = 1; }
      if (hit) matched.add(t.token);
    }
    if (preferredType === item.type) score += 0.4;
    if (status === 'published') score += 0.5;
    score += Math.min(0.5, (item.uses || 0) * 0.05);
    if (item.favorite) score += 0.25;
    if (!score) continue;
    // Honest warnings from real metadata.
    const wordsInItem = new Set([id, name, desc, ...tags].join(' ').split(/[^a-z0-9-]+/).filter(Boolean));
    for (const base of baseTokens) {
      if (['three', 'carry', 'carrying', 'plate', 'plates', 'a', 'the'].includes(base)) continue;
      if (!matched.has(base)) warnings.push(`no direct “${base}” match in this record`);
    }
    if (item.type === 'motion' && baseTokens.includes('plates') && !wordsInItem.has('plate') && !wordsInItem.has('plates') && !wordsInItem.has('tray') && !wordsInItem.has('serving')) {
      warnings.push('carries one item (cup/box) rather than named plates/tray');
    }
    scored.push({
      id: item.id, version: item.version, type: item.type, name: item.name,
      description: item.description ?? '', status, score: Math.round(score * 100) / 100,
      rationale: unique(rationale).slice(0, 6), warnings: unique(warnings).slice(0, 3), matched: [...matched],
      dataSummary: item.type === 'motion' ? { duration: item.data?.duration, loop: !!item.data?.loop, frames: item.data?.keys?.length ?? 0 }
        : item.type === 'prop' ? { kind: item.data?.kind, label: item.data?.label ?? null }
        : item.type === 'scene' ? { location: item.data?.location, lighting: item.data?.lighting ?? 'day', props: item.data?.props?.length ?? 0 }
        : { keys: Object.keys(item.data || {}).slice(0, 8) },
    });
  }
  scored.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id) || String(a.version).localeCompare(String(b.version)));
  return { query: text, preferredType, tokens: tokens.map(t => t.token), baseTokens, total: scored.length, recommendations: scored.slice(0, 5) };
}

function buildLibraryFind(wb, ctx, intent) {
  const libraryItems = ctx.libraryItems;
  if (!Array.isArray(libraryItems)) throw httpError(503, 'Library snapshot is unavailable for search.', 'library_unavailable');
  const ranking = rankLibrary(ctx.episode, libraryItems, ctx.text);
  let recommendations = ranking.recommendations;
  let fallback = null;
  if (!recommendations.length && ranking.preferredType) {
    const second = rankLibrary(ctx.episode, libraryItems, ctx.text.replace(/\b(animation|animations|motion|motions|clip|clips|gesture|gestures|prop|props|scene|scenes|camera)\b/gi, ' '));
    recommendations = second.recommendations; fallback = `No ${ranking.preferredType} matched; showing other library types.`;
  }
  const top = recommendations[0] || null;
  const item = top ? libraryItems.find(i => i.id === top.id && i.version === top.version) : null;
  const rationale = [];
  let applied = null;
  let targetLine = ctx.scope.lineIndexes?.[0] ?? ctx.selection.lineIndex ?? null;
  const actor = resolveActor(ctx.episode, { text: ctx.text, scope: wb.scope, selection: ctx.selection });
  if (top) rationale.push(`Ranked ${ranking.total} matching library record${ranking.total === 1 ? '' : 's'} for “${ranking.query}”; top pick ${top.id}@${top.version} (${top.type}) scores ${top.score}: ${top.rationale.slice(0, 3).join('; ') || 'type and status match'}.`);
  else rationale.push(`No library record matched the search “${ranking.query}”.`);
  if (top && top.warnings.length) rationale.push(`Caveats: ${top.warnings.join('; ')}.`);
  if (fallback) rationale.push(fallback);

  if (item && item.type === 'motion' && item.status === 'published') {
    targetLine ??= ctx.episode.lines.findIndex(l => l.speaker >= 0);
    if (targetLine == null || targetLine < 0 || targetLine >= ctx.episode.lines.length) targetLine = 0;
    if (!actor) throw httpError(400, 'No actor is available for the animation.', 'no_actor');
    const clipIdBase = String(item.data.id || item.id).replace(/[^\w-]/g, '-').slice(0, 60);
    const existingClipIds = new Set([...(ctx.episode.motions || []).map(m => m.id), ...(ctx.episode.lines.flatMap(l => l.clips || []))]);
    let clipId = clipIdBase;
    for (let n = 2; existingClipIds.has(clipId); n++) clipId = `${clipIdBase}-${n}`;
    const isStage = !!ctx.episode.stage;
    const seat = isStage ? ctx.episode.stage.actors.findIndex(a => a.id === actor.id) : actor.index;
    if (wb.permit('acting', `Apply motion ${item.id}@${item.version} to line ${targetLine + 1} · ${actor.name}`, 'library motion')) {
      wb.record('acting', 'motions', `Add motion clip “${item.name}” as “${clipId}” (${item.data.duration ?? '?'}s${item.data.loop ? ', loop' : ''})`, ep => {
        ep.motions = [...(ep.motions || []), { ...clone(item.data), id: clipId }];
      }, 'library motion');
      if (isStage) {
        wb.record('acting', `lines[${targetLine}].performances`, `Line ${targetLine + 1}: ${actor.name} performs “${item.name}”`, ep => {
          ep.lines[targetLine].performances = { ...(ep.lines[targetLine].performances || {}), [actor.id]: clipId };
          syncStage(ep);
        }, 'library motion');
      } else {
        wb.record('acting', `lines[${targetLine}].clips`, `Line ${targetLine + 1}: ${actor.name} performs “${item.name}”`, ep => {
          const clips = ep.cast.map((_, i) => ep.lines[targetLine].clips?.[i] ?? 'auto');
          clips[seat] = clipId;
          ep.lines[targetLine].clips = clips;
        }, 'library motion');
      }
      wb.record('acting', 'resources', `Pin resource ${item.id}@${item.version} on the episode`, ep => {
        ep.resources = [...(ep.resources || []).filter(r => !(r.id === item.id && r.version === item.version)), { id: item.id, version: item.version }];
      }, 'library motion');
      applied = { itemId: item.id, version: item.version, clipId, line: targetLine + 1, actorId: actor.id, actorName: actor.name };
      rationale.push(`Apply is proposed as line ${targetLine + 1} for ${actor.name} (${isStage ? 'line.performances → clips via syncStage' : 'line.clips seat ' + (seat + 1)}) plus the motion clip copy and resource pin; undo restores the episode snapshot.`);
    }
  } else if (item) {
    rationale.push(item.type === 'motion' && item.status !== 'published'
      ? `“${top.id}” is ${item.status}, not published, so it is a recommendation only and cannot be applied to an episode.`
      : `“${item.name}” is a ${item.type}; recommendations of this type are applied from Library, not to episode fields.`);
  }
  return {
    target: { kind: wb.scope.kind, episodeId: ctx.episode.id, episodeTitle: ctx.episode.title, query: ctx.text, type: ranking.preferredType, lineIndexes: targetLine != null ? [targetLine] : [] },
    rationale,
    preview: { recommendations, ranking: { query: ranking.query, preferredType: ranking.preferredType, tokens: ranking.tokens, total: ranking.total, fallback }, applied },
    previewLineIndexes: applied ? [applied.line - 1] : [],
    params: { query: ctx.text, type: ranking.preferredType, applied, recommendationCount: recommendations.length },
    allowRecommendationOnly: !applied,
  };
}

function buildLibraryTemplate(wb, ctx) {
  const libraryItems = ctx.libraryItems;
  if (!Array.isArray(libraryItems)) throw httpError(503, 'Library snapshot is unavailable for template capture.', 'library_unavailable');
  if (!Number.isFinite(ctx.libraryRevision)) throw httpError(400, 'Library revision is required for template proposals.', 'library_revision_required');
  const source = ctx.episode;
  const staged = toStage(clone(source));
  const scene = staged.stage.scenes.find(s => s.id === ctx.sceneId) || staged.stage.scenes[0];
  const sceneLines = staged.lines.filter(l => l.sceneId === scene.id);
  const mini = { ...staged, stage: { ...staged.stage, scenes: [scene] }, lines: sceneLines, cues: staged.cues, decisions: undefined };
  const harvested = harvest([mini]);
  const usedActors = new Set([...(scene.placements || []).map(p => p.actorId), ...(scene.props || []).map(p => p.ownerId).filter(Boolean)]);
  const usedClips = new Set(sceneLines.flatMap(l => Object.values(l.performances || {})));
  const related = harvested.items.filter(item =>
    (item.type === 'prop') ||
    (item.type === 'character' && usedActors.has(item.data.id)) ||
    (item.type === 'motion' && usedClips.has(item.data.id)) ||
    (item.type === 'graphics' && (staged.cues?.length > 0))
  );
  const templateIdBase = `scene-${slug(scene.name || scene.id, 52)}-template`;
  const template = {
    id: templateIdBase, version: '1.0.0', type: 'scene',
    name: `${scene.name} · reusable template`.slice(0, 160),
    description: `Reusable scene template captured from “${source.title}” · scene “${scene.name}” (${scene.location}, ${scene.lighting ?? 'day'} lighting) with ${scene.placements.length} placements and ${scene.props.length} props. Captured with ${sceneLines.length} scene lines. Place actors and reuse as a starting point; confirm rights before publishing.`.slice(0, 3900),
    tags: unique(['template', 'scene', scene.location, scene.lighting ?? 'day', 'reusable', 'director', source.kind]).slice(0, 30),
    data: clone(scene),
    dependencies: [],
    provenance: { source: 'Director · Turn this scene into a reusable template', episodeId: source.id, sceneId: scene.id, episodes: [source.id], harvested: related.length },
    license: 'Unspecified — confirm rights before publishing',
    status: 'draft',
  };
  const draftItems = [template, ...related.map(item => ({ ...item, tags: unique([...(item.tags || []), 'template']).slice(0, 50), status: 'draft' }))];
  // Deterministic collision handling against the current library snapshot.
  const existing = new Map(libraryItems.map(i => [`${i.id}@${i.version}`, i]));
  const usedIds = new Set(libraryItems.map(i => i.id));
  const contentKey = item => JSON.stringify(stable({ type: item.type, data: item.data }));
  for (const item of draftItems) {
    const sameId = libraryItems.filter(i => i.id === item.id);
    if (sameId.some(i => i.type !== item.type)) {
      const base = item.id; let n = 2; while (usedIds.has(`${base}-${n}`)) n++;
      item.id = `${base}-${n}`; usedIds.add(item.id);
    }
    const mine = contentKey(item);
    const clash = (libraryItems.filter(i => i.id === item.id)).some(i => contentKey(i) !== mine);
    if (clash) {
      let [maj, min, pat] = item.version.split('.').map(Number);
      for (let guard = 0; guard < 5000; guard++) {
        pat++;
        const v = `${maj}.${min}.${pat}`;
        const hit = existing.get(`${item.id}@${v}`);
        if (!hit || contentKey(hit) === mine) { item.version = v; break; }
      }
    }
  }
  for (const item of draftItems) {
    wb.push({ track: 'library', path: `library.${item.type}.${item.id}@${item.version}`, summary: `Capture draft ${item.type} “${item.name}” as ${item.id}@${item.version}`, before: null, after: { id: item.id, version: item.version, type: item.type, name: item.name, status: 'draft' } });
  }
  const counts = {};
  for (const item of draftItems) counts[item.type] = (counts[item.type] || 0) + 1;
  const rationale = [
    `Reuses lib/harvest.mjs on the selected scene “${scene.name}” (${scene.location}, ${scene.placementCount ?? scene.placements.length} placements, ${scene.props.length} props) and adds a portable scene template item.`,
    `Creates ${draftItems.length} draft librar${draftItems.length === 1 ? 'y item' : 'y items'} (${Object.entries(counts).map(([t, n]) => `${t}: ${n}`).join(', ')}); nothing is published.`,
    'Draft IDs and versions avoid collisions with the current library snapshot. Undo deletes draft items (published items are deprecated instead).',
  ];
  return {
    target: { kind: wb.scope.kind, episodeId: source.id, episodeTitle: source.title, sceneId: scene.id, sceneName: scene.name, location: scene.location },
    rationale,
    operations: [{ type: 'library.import', revision: ctx.libraryRevision, items: draftItems, summary: `Import ${draftItems.length} draft template item${draftItems.length === 1 ? '' : 's'} into the creative library` }],
    preview: {
      capture: {
        templateId: template.id, version: template.version, sceneId: scene.id, sceneName: scene.name,
        counts, total: draftItems.length,
        items: draftItems.map(i => ({ id: i.id, version: i.version, type: i.type, name: i.name, status: 'draft', provenance: i.provenance ?? null })),
        libraryRevision: ctx.libraryRevision,
      },
    },
    previewLineIndexes: [],
    params: { sceneId: scene.id, sceneName: scene.name, templateId: template.id, itemCount: draftItems.length, libraryRevision: ctx.libraryRevision },
    virtual: true,
  };
}

// ---------------------------------------------------------------------------
// Suggest analysis (state-derived) and Teach plan
// ---------------------------------------------------------------------------
export function analyzeEpisode(episode, { text = '', scope, selection = {}, locks = [] } = {}) {
  const suggestions = [];
  const lines = episode.lines;
  const duration = lines.reduce((s, l) => s + l.duration, 0);
  const speakerCounts = new Map();
  for (const line of lines) if (line.speaker >= 0) speakerCounts.set(line.speaker, (speakerCounts.get(line.speaker) || 0) + 1);
  const avg = lines.length ? duration / lines.length : 0;
  const locked = new Set(episodeLocks(locks, episode.id));
  const sceneId = resolveSceneId(episode, { text, scope: scope || { kind: 'episode' }, selection });

  // 1. Stage this episode (presenter layout cannot use lighting, focus or blocking).
  if (!episode.stage) {
    suggestions.push({
      id: 'stage-conversion', intentId: 'scene.dramatic', priority: 'high',
      title: 'Stage this episode for scene-level direction',
      reason: `“${episode.title}” uses the fixed presenter layout (${episode.cast.length} cast, ${lines.length} lines, ${duration.toFixed(1)}s). Converting with toStage() enables lighting, blocking and focus-based framing.`,
      evidence: [`lines=${lines.length}`, `cast=${episode.cast.join(', ')}`, `stage=false`, `duration=${duration.toFixed(1)}s`],
      intentText: 'Make this scene more dramatic', newer: true,
    });
  }

  // 2. Lighting suggestion from real scene lighting values.
  if (episode.stage?.scenes?.length) {
    const dayScenes = episode.stage.scenes.filter(s => (s.lighting ?? 'day') === 'day');
    const duskNight = episode.stage.scenes.length - dayScenes.length;
    const first = dayScenes[0] || episode.stage.scenes[0];
    suggestions.push({
      id: 'lighting', intentId: 'scene.dramatic', priority: dayScenes.length ? 'high' : 'low',
      title: dayScenes.length ? `Deepen the lighting on “${first.name}”` : 'Compose camera, pacing and acting on the scene',
      reason: dayScenes.length
        ? `Scene “${first.name}” is lit day; ${duskNight} of ${episode.stage.scenes.length} scenes use dusk or night. Moving day→dusk raises contrast, then camera/pacing/acting compose around it.`
        : `All ${episode.stage.scenes.length} scene(s) already use dusk or night lighting; the same dramatic request now focuses on camera, pacing and acting.`,
      evidence: episode.stage.scenes.map(s => `${s.name}: ${s.lighting ?? 'day'} (${s.props.length} props, ${s.placements.length} placements)`),
      intentText: 'Make this scene more dramatic', newer: true,
    });
  }

  // 3. Camera coverage measured against the camera director.
  let formatId = kindFormat[episode.kind] || 'sitcom';
  let cameraDiagnostics = null, cameraChanged = null;
  try {
    const staged = toStage(clone(episode));
    const direction = directEpisode(clone(staged), { strategy: formatId });
    cameraDiagnostics = direction.diagnostics;
    let changed = 0;
    for (let i = 0; i < staged.lines.length; i++) {
      const a = staged.lines[i], b = direction.episode.lines[i];
      if ((a.shot ?? 'auto') !== (b.shot ?? 'auto') || JSON.stringify(a.focus ?? []) !== JSON.stringify(b.focus ?? []) || (a.zoom ?? null) !== (b.zoom ?? null) || JSON.stringify(a.camera ?? null) !== JSON.stringify(b.camera ?? null)) changed++;
    }
    cameraChanged = changed;
    const d = direction.diagnostics;
    suggestions.push({
      id: 'camera', intentId: 'camera.improve', priority: changed > 0 ? 'high' : 'low',
      title: `Replan camera coverage with the “${d.formatName}” director`,
      reason: changed > 0
        ? `${changed} of ${staged.lines.length} lines change framing under the “${d.formatName}” format (${formatId}). The plan yields ${d.cuts} cuts, ${d.averageShotLength}s average shot length and ${d.coverage.closeUps + d.coverage.reactionCloseUps} close/reaction shots, without touching dialogue or timing.`
        : `Current framing already matches the “${d.formatName}” format on all ${staged.lines.length} lines (0 changes, ${d.cuts} cuts).`,
      evidence: [`format=${formatId}`, `changedLines=${changed}/${staged.lines.length}`, `cuts=${d.cuts}`, `averageShotLength=${d.averageShotLength}s`, `closeUps=${d.coverage.closeUps}`, `reactionCloseUps=${d.coverage.reactionCloseUps}`, `safeAreaPass=${d.composition.safeAreaPass}/${d.plannedLines}`, ...(d.issues.length ? [`issues=${d.issues.length}`] : [])],
      intentText: 'Improve the camera work without changing the script', newer: true, available: changed > 0,
    });
  } catch (error) {
    suggestions.push({ id: 'camera', intentId: 'camera.improve', priority: 'low', title: 'Camera analysis unavailable', reason: error.message, evidence: [], intentText: 'Improve the camera work without changing the script', newer: true, available: false });
  }

  // 4. Acting: find the actor with the most default "auto" lines.
  const defaultActing = new Map();
  lines.forEach((line, i) => {
    if (line.speaker < 0) return;
    const a = line.acting;
    if (!a || ((a.action ?? 'auto') === 'auto' && (a.reaction ?? 'auto') === 'auto' && a.emotion === undefined)) {
      defaultActing.set(line.speaker, [...(defaultActing.get(line.speaker) || []), i + 1]);
    }
  });
  const topSeat = [...defaultActing.entries()].sort((a, b) => b[1].length - a[1].length)[0];
  if (topSeat) {
    const [seat, lineNums] = topSeat;
    const name = episode.cast[seat];
    const emotion = { comedy: 'deadpan', news: 'warm', talk: 'suspicious', game: 'triumphant', documentary: 'nervous' }[episode.kind] || 'impatient';
    suggestions.push({
      id: 'acting', intentId: 'acting.impatient', priority: lineNums.length >= 2 ? 'high' : 'medium',
      title: `Direct ${name}’s performance`,
      reason: `${name} speaks ${speakerCounts.get(seat) || 0} of ${lines.length} lines; ${lineNums.length} of them use default auto acting (lines ${lineNums.slice(0, 8).join(', ')}${lineNums.length > 8 ? '…' : ''}). A ${emotion} performance preset gives the scene a clearer point of view.`,
      evidence: [`actor=${name}`, `speakerLines=${speakerCounts.get(seat) || 0}`, `autoActingLines=${lineNums.length}`, `lines=${lineNums.slice(0, 12).join(',')}`, `suggestedEmotion=${emotion}`],
      intentText: `Make ${name} look more ${emotion}`, newer: true,
    });
  } else if (episode.cast.length) {
    const name = episode.cast[0];
    suggestions.push({
      id: 'acting', intentId: 'acting.impatient', priority: 'low',
      title: 'Refine the established performances',
      reason: `Every spoken line already has explicit acting direction; adjust intent or intensity for ${name} if the scene still feels flat.`,
      evidence: lines.filter(l => l.acting).map((l, i) => `acting=${JSON.stringify(l.acting)}`).slice(0, 4),
      intentText: `Make ${name} look more impatient`, newer: true,
    });
  }

  // 5. Pacing: longest line vs average.
  const longestIndex = lines.reduce((best, l, i) => l.duration > lines[best].duration ? i : best, 0);
  const longest = lines[longestIndex];
  if (longest && (longest.duration >= 6 || avg >= 4.5)) {
    suggestions.push({
      id: 'pacing', intentId: 'scene.dramatic', priority: 'medium',
      title: `Tighten the pacing around line ${longestIndex + 1}`,
      reason: longest.duration >= 6
        ? `Line ${longestIndex + 1} runs ${longest.duration}s (“${(longest.text || '').slice(0, 50)}…”); with ${lines.length} lines averaging ${avg.toFixed(1)}s, the scene has room to contrast a held closing beat with tighter coverage.`
        : `Average line length is ${avg.toFixed(1)}s across ${lines.length} lines (longest ${longest.duration}s at line ${longestIndex + 1}). A dramatic pass holds the closing beat and varies coverage.`,
      evidence: [`lines=${lines.length}`, `averageLineSeconds=${avg.toFixed(2)}`, `longestLine=${longestIndex + 1}:${longest.duration}s`, `duration=${duration.toFixed(1)}s`],
      intentText: 'Make this scene more dramatic', newer: true,
    });
  }

  // 6. Reusable template (measured from the selected scene).
  const staged = toStage(clone(episode));
  const scene = staged.stage.scenes.find(s => s.id === sceneId) || staged.stage.scenes[0];
  const sceneLines = staged.lines.filter(l => l.sceneId === scene.id).length;
  suggestions.push({
    id: 'template', intentId: 'library.template', priority: 'medium',
    title: `Turn “${scene.name}” into a reusable template`,
    reason: `Scene “${scene.name}” has ${scene.props.length} props, ${scene.placements.length} placements and ${sceneLines} line${sceneLines === 1 ? '' : 's'}; capturing it would save draft library items instead of rebuilding it by hand.`,
    evidence: [`scene=${scene.id}`, `location=${scene.location}`, `lighting=${scene.lighting ?? 'day'}`, `props=${scene.props.length}`, `placements=${scene.placements.length}`, `sceneLines=${sceneLines}`],
    intentText: 'Turn this scene into a reusable template', newer: true,
  });

  // 7. Advice-only pointers to real gaps (no intent writes).
  if (!(episode.cues?.length)) suggestions.push({
    id: 'graphics', intentId: null, guide: 'graphics', priority: 'low', title: 'Add broadcast graphics',
    reason: `0 graphics cues are attached across ${lines.length} lines. A lower third or opening ident can establish place and speakers.`,
    evidence: ['cues=0', `lines=${lines.length}`], intentText: null, available: false,
  });
  const soundCues = episode.soundCues?.length || 0, recordings = lines.filter(l => l.audio).length;
  if (!soundCues && !recordings) suggestions.push({
    id: 'sound', intentId: null, guide: 'sound', priority: 'low', title: 'Consider non-speech sound',
    reason: `No sound cues or WAV recordings are attached (${lines.length} lines). Voice synthesis stays disabled; sound mixing is optional and currently library-only.`,
    evidence: ['soundCues=0', 'recordings=0'], intentText: null, available: false,
  });

  if (locked.size) for (const s of suggestions) if (s.intentId) {
    const intent = intentById.get(s.intentId);
    const blocked = (intent?.tracks || []).filter(t => locked.has(t) || locked.has('all'));
    if (blocked.length) s.lockedTracks = blocked;
  }
  return {
    suggestions,
    stats: {
      episodeId: episode.id, title: episode.title, kind: episode.kind, lines: lines.length, duration: +duration.toFixed(2),
      averageLineSeconds: +avg.toFixed(2), stage: !!episode.stage, scenes: staged.stage.scenes.length,
      cues: episode.cues?.length || 0, soundCues, recordings,
      cameraFormat: formatId, cameraChangedLines: cameraChanged, cameraDiagnostics: cameraDiagnostics ? {
        cuts: cameraDiagnostics.cuts, averageShotLength: cameraDiagnostics.averageShotLength, issues: cameraDiagnostics.issues.length,
        coverage: cameraDiagnostics.coverage, composition: cameraDiagnostics.composition,
      } : null,
      lockedTracks: [...locked],
    },
  };
}

function buildTeachPlan(input, ctx, mode) {
  const guideId = input.guide || ctx.guide;
  let guide = guideId ? guideById.get(String(guideId)) : guideForText(ctx.text, input.page || ctx.page || '');
  if (!guide) guide = guideForText(ctx.text, input.page || ctx.page || '');
  const steps = guide.steps.map((s, index) => ({ ...s, index, number: index + 1, href: s.href }));
  const episode = ctx.episode;
  // Contextual preface derived from real episode state.
  const context = episode ? [
    `Episode “${episode.title}” (${episode.kind}) has ${episode.lines.length} line${episode.lines.length === 1 ? '' : 's'}, ${episode.lines.reduce((n, l) => n + l.duration, 0).toFixed(1)}s, ${episode.cast.length} cast member${episode.cast.length === 1 ? '' : 's'}${episode.stage ? ` and ${episode.stage.scenes.length} staged scene${episode.stage.scenes.length === 1 ? '' : 's'}` : ' using the presenter layout'}.`,
    ...(ctx.locks?.length ? [`Locked tracks on this episode: ${ctx.locks.join(', ')}.`] : []),
  ] : ['Select an episode to make the guide specific to your production.'];
  const plan = {
    mode: mode.id, modeLabel: mode.label, modeInfo: mode,
    intent: {
      id: 'teach.walkthrough', label: `Guided walkthrough: ${guide.title}`, description: guide.summary, confidence: 1, matched: ['guide selection'],
      example: guide.steps[0]?.title ?? '', params: { guide: guide.id, guideTitle: guide.title, stepCount: steps.length },
    },
    target: {
      kind: episode ? 'episode' : 'project', episodeId: episode?.id ?? null, episodeTitle: episode?.title ?? null,
      guide: guide.id, guideTitle: guide.title, pages: unique(steps.map(s => s.page)), context,
    },
    scope: { kind: 'project' }, summary: guide.summary, rationale: context,
    operations: [], changes: [], diff: { summary: 'No changes (teach mode is read-only)', counts: {}, changes: [], text: 'No changes (teach mode is read-only)', scriptChanged: false, timingChanged: false },
    preview: {
      guide: { id: guide.id, title: guide.title, summary: guide.summary, estimatedMinutes: guide.estimatedMinutes, docs: guide.docs },
      guides: guideSummaries(), steps,
      storyboard: [], performance: [], recommendations: [],
    },
    validation: { ok: true, errors: [], warnings: [], revision: ctx.revision, expectedRevision: ctx.revision, locked: false, stale: false },
    locks: { checked: true, active: ctx.locks, blocked: [], skipped: [], notes: [] },
    authorization: { mode: 'teach', planScopes: [], requiredScopes: [], granted: ctx.scopes, ok: true, applyAllowed: false, readOnly: true, reason: 'Teach me never edits.' },
    reversible: { undo: false, kind: 'none', strategy: 'none', reason: 'No edits are proposed in Teach me.' },
    undo: { token: null, revision: ctx.revision, available: false, strategy: 'none' },
    revision: ctx.revision, libraryRevision: ctx.libraryRevision ?? null, previewRevision: ctx.libraryRevision ?? null,
    writes: false, requiresApply: false, applyAllowed: false, steps: steps.map(s => ({ ...s })), guide: { id: guide.id, title: guide.title, docs: guide.docs, estimatedMinutes: guide.estimatedMinutes }, suggestions: [],
  };
  plan.id = 'dir-' + hashText(JSON.stringify(stable({ mode: 'teach', guide: guide.id, revision: ctx.revision, episodeId: episode?.id ?? null })));
  return plan;
}

// ---------------------------------------------------------------------------
// Autopilot handoff plan
// ---------------------------------------------------------------------------
function buildAutopilot(ctx, mode) {
  const text = ctx.text;
  const lower = text.toLowerCase().replace(/^\s*(autopilot|handoff)\s*[:\-]\s*/i, '');
  const episode = ctx.episode;
  const options = ctx.options || {};
  const scope = ctx.scope;
  const episodeDuration = episode ? episode.lines.reduce((n, l) => n + l.duration, 0) : 0;
  let engine = /\b(render|export|mp4|factory|publish|take|air)\b/.test(lower) ? 'factory'
    : /\b(season|batch|series|multiple|rows?)\b/.test(lower) || /\b[2-9]\s+(new\s+)?episodes?\b/.test(lower) ? 'autopilot'
    : 'showrunner';
  if (engine === 'factory' && !episode) throw httpError(400, 'Select an episode to hand off to Factory.', 'episode_required');
  if (engine === 'autopilot' && !episode) throw httpError(400, 'Select a template episode for a season handoff.', 'episode_required');
  const network = ctx.network || { stations: [] };
  const pickDefaultStation = () => {
    const stations = network.stations || [];
    return stations.find(s => s.enabled && episode && s.playlist.includes(episode.id)) || stations.find(s => s.enabled) || null;
  };
  const budgets = {
    maxProviderCalls: Math.max(1, Math.min(500, Math.round(Number(options.maxProviderCalls) || 30))),
    maxCostUsd: 0, maxStageAttempts: Math.max(1, Math.min(5, Math.round(Number(options.maxStageAttempts) || 2))),
  };
  let requiredScopes, operations, handoff, rationale;
  if (engine === 'showrunner') {
    const brief = text.replace(/^(autopilot|handoff)\s*[:\-]\s*/i, '').trim() ||
      (episode ? `Create a new ${episode.kind} episode in the style of “${episode.title}” featuring ${episode.cast.slice(0, 3).join(' and ')}.` : 'Create a short original studio episode.');
    const briefText = brief.slice(0, 2000);
    if (!briefText) throw httpError(400, 'Describe the episode brief for the showrunner.', 'brief_required');
    const policy = {
      ...(options.title ? { title: String(options.title).slice(0, 120) } : {}),
      format: { kind: episode?.kind || 'comedy', ...(options.lineCount ? { lineCount: Math.max(4, Math.min(40, Number(options.lineCount) || 8)) } : {}) },
      // schedule:true without stationId saves the new episode without scheduling it on a station.
      provider: { kind: 'mock' }, schedule: true, continuity: 'none', harvest: false,
      budgets,
    };
    requiredScopes = ['edit'];
    operations = [{ type: 'showrunner.start', brief: briefText, policy, summary: `Hand off to the showrunner (mock provider, $0) for a new ${policy.format.kind} episode` }];
    handoff = {
      engine: 'showrunner', engineLabel: 'Showrunner (AI staged pipeline)', provider: 'mock — deterministic, $0, no network or paid calls',
      state: 'not_started', label: 'AUTOPILOT HANDOFF · SHOWRUNNER', budgets, brief: briefText, policy,
      requiredScopes, effects: ['Runs the 17-stage showrunner pipeline (checkpointed under data/showrunner).', 'Saves one new episode (not scheduled on any station) and does not call paid providers.', 'Undo removes the newly created episode while it is still unscheduled and unlocked.'],
      note: 'Nothing runs until you press Start handoff.',
    };
    rationale = [
      `Hands off to the showrunner with the deterministic mock provider (budget: ${budgets.maxProviderCalls} provider calls, $${budgets.maxCostUsd} cost ceiling, ${budgets.maxStageAttempts} attempts/stage).`,
      'Clearly labeled as a handoff: the Director does not write episode fields; the showrunner saves the resulting episode with its own validated transaction.',
      `Brief: “${briefText}”.`,
    ];
  } else {
    const station = (network.stations || []).find(s => s.id === (ctx.selection.stationId || options.stationId || '')) || pickDefaultStation();
    if (!station) throw httpError(400, 'No enabled station is available for the handoff.', 'station_required');
    if (engine === 'factory') {
      requiredScopes = ['edit', 'render', 'schedule'];
      operations = [{ type: 'factory.queue', stationId: station.id, episodeId: episode.id, summary: `Queue Factory render & publish for “${episode.title}” → ${station.number} · ${station.name}` }];
      handoff = {
        engine: 'factory', engineLabel: 'Factory (render + append to station loop)', provider: 'local renderer — no paid provider',
        state: 'not_started', label: 'AUTOPILOT HANDOFF · FACTORY', station: { id: station.id, name: station.name, number: station.number },
        episodeId: episode.id, budgets: { maxSeconds: Math.ceil(episodeDuration), retries: 0, maxAttempts: 1, estimatedSeconds: Math.ceil(episodeDuration) },
        requiredScopes, effects: ['Submits one local render job (MP4 export).', `When the render succeeds the episode is appended to station ${station.number} · ${station.name} if it is still unchanged and broadcastable.`, 'Asynchronous: not undone by the Director. Cancel the job in Control → Automation.'],
        note: 'Nothing is queued until you press Start handoff. Rendering takes real CPU time.',
      };
      rationale = [`Hands off “${episode.title}” (${episodeDuration.toFixed(1)}s) to the local Factory for station ${station.number} · ${station.name}, with one render attempt and no automatic retries.`, 'Requires edit, render and schedule scopes. Asynchronous jobs are not reversible from the Director.'];
    } else {
      const rowMatch = /\b(\d+)\s+(?:new\s+)?episodes?\b/.exec(lower);
      const rows = Math.max(1, Math.min(5, Number(options.rows) || (rowMatch ? Number(rowMatch[1]) : 2)));
      const topicMatch = /\babout\s+(.+?)(?:[.!?]|$)/i.exec(text);
      const topic = (topicMatch?.[1] || episode.title).trim().slice(0, 80);
      const maxSeconds = Math.min(3600, Math.max(Math.round(numberOr(options.maxSeconds, 600)), Math.ceil(episodeDuration * rows)));
      const prefix = String(options.prefix || `dir-${slug(episode.id, 16)}-${hashText(episode.id + ctx.revision + text).slice(0, 6)}`).slice(0, 60);
      const request = {
        templateId: episode.id, stationId: station.id, maxSeconds, retries: 0, maxAttempts: rows,
        plan: {
          prefix, seed: 'director',
          shared: { title: `{{number}} · {{topic}}`, lines: { 1: { text: '{{Now playing|Up next}}: {{topic}}.' } } },
          rows: Array.from({ length: rows }, (_, i) => ({ vars: { topic: rows === 1 ? topic : `${topic} (${i + 1})` } })),
        },
      };
      requiredScopes = ['edit', 'render', 'schedule'];
      operations = [{ type: 'autopilot.start', request, summary: `Start a ${rows}-episode season from “${episode.title}” on ${station.number} · ${station.name}` }];
      handoff = {
        engine: 'autopilot', engineLabel: 'Season autopilot (expand, save, Factory, append)', provider: 'local renderer — no paid provider',
        state: 'not_started', label: 'AUTOPILOT HANDOFF · SEASON', station: { id: station.id, name: station.name, number: station.number },
        budgets: { rows, maxSeconds, retries: 0, maxAttempts: rows, templateSeconds: +episodeDuration.toFixed(2), maxTotalSeconds: rows * episodeDuration },
        requiredScopes, request,
        effects: [`Expands ${rows} episode${rows === 1 ? '' : 's'} from “${episode.title}” with prefix “${prefix}”.`, 'Saves the batch, renders each through Factory and appends successful episodes to the station loop in order.', 'Asynchronous season: not undone by the Director. Cancel it in Control → Autopilot.'],
        note: 'Nothing is saved or rendered until you press Start handoff.',
      };
      rationale = [`Hands off a ${rows}-episode season to the autopilot handler (max ${maxSeconds}s total, ${rows} factory attempts, 0 retries).`, 'Requires edit, render and schedule scopes. Uses local rendering only; no paid provider calls.', `Prefix “${prefix}” keeps new episodes distinct from “${episode.id}”.`];
    }
  }
  const plan = {
    mode: mode.id, modeLabel: mode.label, modeInfo: mode,
    intent: { id: 'autopilot.handoff', label: handoff.engineLabel, description: 'Autopilot handoff to a bounded automation engine, clearly labeled with budgets and permissions.', confidence: 1, matched: [`engine:${handoff.engine}`], example: 'Hand off to the showrunner / Factory / season autopilot', params: { engine: handoff.engine, ...(handoff.request ? { request: handoff.request } : {}) } },
    target: { kind: 'autopilot', engine: handoff.engine, episodeId: episode?.id ?? null, episodeTitle: episode?.title ?? null, ...(handoff.station ? { stationId: handoff.station.id } : {}) },
    scope, summary: `${handoff.label}: ${handoff.engineLabel}`, rationale,
    operations, changes: [], diff: { summary: `Autopilot handoff (${handoff.engine}) — no direct field edits`, counts: {}, changes: [], text: `Autopilot handoff (${handoff.engine}) — no direct field edits. Nothing runs until confirmed.`, scriptChanged: false, timingChanged: false },
    preview: { handoff, storyboard: [], performance: [], recommendations: [] },
    validation: { ok: true, errors: [], warnings: ['This is an automation handoff, not a direct field edit.', ...(handoff.engine !== 'showrunner' ? ['Factory and season jobs run asynchronously and cannot be undone by the Director.'] : [])], revision: ctx.revision, expectedRevision: ctx.revision, locked: false, stale: false },
    locks: { checked: true, active: ctx.locks, blocked: [], skipped: [], notes: episode ? ['Locks protect existing fields; this handoff does not modify the selected episode directly.'] : [] },
    authorization: { mode: 'autopilot', planScopes: [], requiredScopes, granted: ctx.scopes, ok: requiredScopes.every(s => ctx.scopes.includes(s)), applyAllowed: false, readOnly: false, reason: null },
    reversible: { undo: handoff.engine === 'showrunner', kind: 'handoff', strategy: handoff.engine === 'showrunner' ? 'remove-created-episode' : 'none', reason: handoff.engine === 'showrunner' ? null : 'Asynchronous Factory/season jobs are cancelled in Control, not undone by the Director.' },
    undo: { token: null, revision: ctx.revision, available: handoff.engine === 'showrunner', strategy: handoff.engine === 'showrunner' ? 'remove-created-episode' : 'none' },
    revision: ctx.revision, libraryRevision: ctx.libraryRevision ?? null, previewRevision: ctx.libraryRevision ?? null,
    writes: false, requiresApply: true, applyAllowed: false, handoff, steps: [], suggestions: [],
  };
  return plan;
}
function numberOr(v, fallback) { const n = Number(v); return Number.isFinite(n) ? n : fallback; }

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------
export function planDirector(input = {}) {
  if (!isObj(input)) throw httpError(400, 'Expected a Director plan request object');
  const mode = modeInfo(input.mode ?? 'suggest');
  const text = String(input.text ?? input.command ?? '').trim();
  if (text.length > 4000) throw httpError(400, 'Direction request is too long (max 4000 characters).', 'text_too_long');
  const network = isObj(input.network) ? input.network : { revision: numberOr(input.revision, 0), episodes: [], stations: [], branches: [] };
  const revision = numberOr(input.revision, numberOr(network.revision, 0));
  const allLocks = Array.isArray(input.locks) ? input.locks : [];
  const scopes = Array.isArray(input.scopes) ? input.scopes.map(String) : [];
  const libraryItems = Array.isArray(input.libraryItems) ? input.libraryItems : null;
  const libraryRevision = Number.isFinite(input.libraryRevision) ? input.libraryRevision : null;
  const selection = isObj(input.selection) ? input.selection : {};
  const options = isObj(input.options) ? input.options : {};
  const episodes = Array.isArray(network.episodes) ? network.episodes : [];
  const episodeId = input.episodeId ?? selection.episodeId ?? episodes[0]?.id ?? null;
  const sourceEpisode = episodes.find(e => e.id === episodeId) || null;
  if (!sourceEpisode && !['teach', 'autopilot'].includes(mode.id)) {
    throw httpError(404, episodeId ? `Unknown episode: ${episodeId}` : 'Select an episode for the Director.', 'episode_required');
  }
  const locked = new Set(episodeLocks(allLocks, sourceEpisode?.id ?? null));
  const scope = normalizeScope(input.scope ?? selection.scope, { episode: sourceEpisode, selection });
  const ctx = {
    mode, text, network, revision, scopes, libraryItems, libraryRevision, selection, options,
    episode: sourceEpisode, episodeId, locked, scope, scopeKind: scope.kind, locks: [...locked],
    guide: input.guide, page: input.page,
  };
  if (mode.id === 'teach') return buildTeachPlan(input, ctx, mode);
  if (mode.id === 'autopilot') return finalizeAutopilot(buildAutopilot(ctx, mode), ctx);

  const creativeIntent = text ? extractCreativeIntent(text) : null;
  if (looksLikeProductionBrief(text) && mode.id === 'suggest') {
    const production = {
      brief: sourceEpisode,
      screenplay: { scenes: sourceEpisode.stage?.scenes || [] },
      characters: (sourceEpisode.cast || []).map((name, i) => ({ id: `cast-${i}`, name, role: name })),
      episode: sourceEpisode,
    };
    const report = verifyRequirements(creativeIntent, production);
    return {
      id: 'creative-intent-' + hashText(text + ':' + (sourceEpisode?.id || '')),
      mode: mode.id,
      intent: { id: 'creative.intent', label: 'Creative intent', params: { brief: text.slice(0, 240) } },
      creativeIntent,
      requirementReport: report,
      targetedCorrections: planTargetedCorrections(report),
      tokenBudgets: TASK_TOKEN_BUDGETS,
      summary: `Extracted ${creativeIntent.requirements.length} creative requirements from the production brief.`,
      writes: false, requiresApply: false, applyAllowed: false,
    };
  }
  const intent = recognizeIntent(text, { lineCount: sourceEpisode.lines.length });
  if (!intent || (intent.id === 'scene.new-restaurant' && !intent.params.location)) {
    if (mode.id === 'suggest') return planSuggestAnalysis(ctx, input, mode);
    throw httpError(400, 'Could not recognize a supported direction request. Try one of the six examples, or switch to Suggest mode to analyze the episode.', 'unrecognized_intent');
  }
  if (intent.params.format && intent.id !== 'camera.improve' && intent.id !== 'scene.dramatic') delete intent.params.format;
  // Scope "camera" on a dramatic request: camera intent keeps the requested format.
  ctx.sceneId = resolveSceneId(sourceEpisode, { text, scope, selection });
  // Apply explicit line selections from the request text only when the scope did not specify lines.
  if (!scope.lineIndexes && intent.params.lineIndexes?.length) scope.lineIndexes = intent.params.lineIndexes;
  return finalizeIntentPlan(ctx, mode, intent);
}

function planSuggestAnalysis(ctx, input, mode) {
  const episode = ctx.episode;
  const analysis = analyzeEpisode(episode, { text: ctx.text, scope: ctx.scope, selection: ctx.selection, locks: input.locks || [] });
  const plan = {
    mode: mode.id, modeLabel: mode.label, modeInfo: mode,
    intent: {
      id: 'suggest.analysis', label: 'Episode review and suggestions',
      description: 'Analyzes the selected episode and recommends concrete, state-derived improvements with reasons.',
      confidence: 1, matched: ['episode analysis'], example: 'Analyze this episode', params: { suggestionCount: analysis.suggestions.length },
    },
    target: { kind: ctx.scope.kind, episodeId: episode.id, episodeTitle: episode.title, sceneId: ctx.sceneId, ...(ctx.scope.tracks ? { tracks: ctx.scope.tracks } : {}) },
    scope: ctx.scope, summary: `${analysis.suggestions.length} suggestion${analysis.suggestions.length === 1 ? '' : 's'} for “${episode.title}”`, rationale: [
      `Analyzed ${analysis.stats.lines} lines (${analysis.stats.duration}s, average ${analysis.stats.averageLineSeconds}s) with ${analysis.stats.scenes} scene${analysis.stats.scenes === 1 ? '' : 's'} and ${analysis.stats.cues} graphics cue${analysis.stats.cues === 1 ? '' : 's'}.`,
      ...analysis.suggestions.slice(0, 3).map(s => `${s.title}: ${s.reason}`),
    ],
    operations: [], changes: [], diff: { summary: 'No changes proposed yet (Suggest is read-only)', counts: {}, changes: [], text: 'No changes proposed yet (Suggest is read-only)', scriptChanged: false, timingChanged: false },
    preview: { suggestions: analysis.suggestions, stats: analysis.stats, storyboard: [], performance: [], recommendations: [] },
    validation: { ok: true, errors: [], warnings: ctx.locks.length ? [`Episode has locked tracks: ${ctx.locks.join(', ')}. Suggestions that touch them are flagged.`] : [], revision: ctx.revision, expectedRevision: ctx.revision, locked: ctx.locks.length > 0, stale: false },
    locks: { checked: true, active: ctx.locks, blocked: [], skipped: [], notes: [] },
    authorization: { mode: mode.id, planScopes: [], requiredScopes: [], granted: ctx.scopes, ok: true, applyAllowed: false, readOnly: true, reason: 'Suggest mode is read-only. Open a suggestion in Preview to apply it.' },
    reversible: { undo: false, kind: 'none', strategy: 'none', reason: 'No edits are proposed.' },
    undo: { token: null, revision: ctx.revision, available: false, strategy: 'none' },
    revision: ctx.revision, libraryRevision: ctx.libraryRevision, previewRevision: ctx.libraryRevision,
    writes: false, requiresApply: false, applyAllowed: false, steps: [], suggestions: analysis.suggestions,
  };
  plan.id = 'dir-' + hashText(JSON.stringify(stable({ mode: 'suggest', analysis: analysis.suggestions.map(s => [s.id, s.reason]), revision: ctx.revision, episodeId: episode.id, scope: ctx.scope })));
  return plan;
}

function finalizeAutopilot(plan, ctx) {
  const required = plan.authorization.requiredScopes;
  const ok = required.every(s => ctx.scopes.includes(s));
  plan.authorization.ok = ok;
  plan.authorization.applyAllowed = ok && plan.validation.ok;
  if (!ok) plan.authorization.reason = `Requires ${required.filter(s => !ctx.scopes.includes(s)).join(', ')} scope.`;
  plan.applyAllowed = plan.authorization.applyAllowed;
  plan.requiresApply = true;
  plan.summary = `${plan.handoff.label}: ${plan.handoff.engineLabel}`;
  plan.id = 'dir-' + hashText(JSON.stringify(stable({ mode: 'autopilot', revision: ctx.revision, engine: plan.handoff.engine, episodeId: ctx.episode?.id ?? null, ops: plan.operations.map(o => ({ type: o.type, summary: o.summary })) })));
  plan.undo = { token: null, revision: ctx.revision, available: plan.reversible.undo, strategy: plan.reversible.strategy };
  return plan;
}

function finalizeIntentPlan(ctx, mode, intent) {
  const episode = ctx.episode;
  const bench = new Bench(episode, { scope: ctx.scope, locked: ctx.locked, selection: ctx.selection, emptyMessage: 'No changes: the selection already matches this direction.' });
  let result, ops = [];
  try {
    if (intent.id === 'acting.impatient') result = buildActing(bench, ctx, intent);
    else if (intent.id === 'scene.dramatic') result = buildDramatic(bench, ctx);
    else if (intent.id === 'camera.improve') result = buildCameraImprove(bench, ctx, intent);
    else if (intent.id === 'scene.new-restaurant') result = buildNewRestaurant(bench, ctx, intent);
    else if (intent.id === 'library.find-carry') result = buildLibraryFind(bench, ctx, intent);
    else if (intent.id === 'library.template') result = buildLibraryTemplate(bench, ctx);
    else throw httpError(400, `Unsupported intent: ${intent.id}`, 'unrecognized_intent');
  } catch (error) {
    if (!error.status) error.status = 400;
    throw error;
  }
  const changes = bench.changes.map(c => ({ ...c }));
  // Determine operations.
  if (result.operations) ops = result.operations;
  else if (result.virtual) ops = [];
  else if (bench.changes.length && bench.ep) {
    ops = [{ type: 'episode.save', episode: clone(bench.ep), track: bench.changes.length === 1 ? bench.changes[0].track : 'mixed', summary: `${intent.label} on “${episode.title}” (${bench.changes.length} change${bench.changes.length === 1 ? '' : 's'})` }];
  }
  // Validation.
  const errors = [], warnings = [];
  if (bench.blocked.length) warnings.push(...bench.blocked.map(b => `Locked ${b.track}: ${b.summary}${b.count > 1 ? ` (+${b.count - 1} more)` : ''} — skipped`));
  if (bench.scopeSkipped.length) warnings.push(...bench.scopeSkipped.map(b => `Outside scope (${b.track}): ${b.summary}${b.count > 1 ? ` (+${b.count - 1} more)` : ''} — skipped`));
  if (bench.ep) {
    try { validateEpisode(clone(bench.ep)); }
    catch (error) { errors.push(`Episode validation failed: ${error.message}`); }
    // Creating a brand-new episode never modifies the locked source episode, so only
    // in-place edits are checked for indirect locked-track leakage.
    const leaked = result.createsEpisode ? [] : changedTracks(bench.original, bench.ep).filter(t => ctx.locked.has(t) || ctx.locked.has('all'));
    if (leaked.length) errors.push(`Plan would change locked track${leaked.length === 1 ? '' : 's'}: ${leaked.join(', ')}`);
  }
  if (result.allowRecommendationOnly && !ops.length) {
    // Recommendation-only is valid, unless a lock or the scope blocked the episode apply it proposed.
    if (bench.blocked.length && !bench.scopeSkipped.length) errors.push(`Blocked by lock: ${unique(bench.blocked.map(b => b.track)).join(', ')} locked`);
    else if (bench.scopeSkipped.length && !bench.blocked.length) errors.push(`Scope “${ctx.scope.kind}” does not permit the tracks this intent changes (${unique(bench.scopeSkipped.map(b => b.track)).join(', ')}).`);
  } else if (!bench.changes.length && !errors.length) {
    if (bench.blocked.length && !bench.scopeSkipped.length) errors.push(`Blocked by lock: ${unique(bench.blocked.map(b => b.track)).join(', ')} locked`);
    else if (bench.scopeSkipped.length && !bench.blocked.length) errors.push(`Scope “${ctx.scope.kind}” does not permit the tracks this intent changes (${unique(bench.scopeSkipped.map(b => b.track)).join(', ')}).`);
    else if (bench.blocked.length && bench.scopeSkipped.length) errors.push(`No changes permitted: blocked by locks (${unique(bench.blocked.map(b => b.track)).join(', ')}) or outside scope (${unique(bench.scopeSkipped.map(b => b.track)).join(', ')}).`);
    else errors.push(bench.emptyMessage);
  }
  if (intent.id === 'camera.improve') {
    const dialogueChanged = changes.filter(c => /^lines\[\d+\]\.(text|speaker|actorId|silent|duration)$/.test(c.path));
    if (dialogueChanged.length) errors.push('Script preservation check failed: dialogue or timing changed.');
  }
  const diff = buildDiff(changes, bench.original, bench.ep);
  if (optsSafe(result).createsEpisode) diff.summary = `Creates new episode ${result.createsEpisode} · ` + diff.summary;
  // Apply scopes.
  let applyScopes = [];
  if (mode.apply) {
    if (ops.some(o => o.type === 'episode.save' || o.type === 'episode.remove')) {
      applyScopes.push('edit');
      for (const op of ops) if (op.type === 'episode.save') {
        const previous = (ctx.network.episodes || []).find(e => e.id === op.episode.id);
        if ((previous?.editorial) !== (op.episode.editorial)) { if (!applyScopes.includes('editorial')) applyScopes.push('editorial'); }
      }
    }
    if (ops.some(o => o.type === 'library.import')) applyScopes.push('edit');
    applyScopes = unique(applyScopes);
  }
  const authOk = applyScopes.every(s => ctx.scopes.includes(s));
  const validationOk = errors.length === 0;
  const recommendationOnly = !!result.allowRecommendationOnly && !ops.length;
  const applyAllowed = !!(mode.apply && validationOk && authOk && ops.length > 0);
  const applyReason = !mode.apply ? `${mode.label} mode is read-only. ${mode.id === 'suggest' ? 'Open the suggestion in Preview to apply it.' : ''}`.trim()
    : !validationOk ? errors[0]
    : recommendationOnly ? 'Recommendation only — nothing to apply to episode fields.'
    : !authOk ? `Requires ${applyScopes.filter(s => !ctx.scopes.includes(s)).join(', ')} scope.`
    : null;
  const undoable = !!(ops.length && validationOk && ['preview', 'assist', 'co-direct'].includes(mode.id));
  const undoStrategy = ops.some(o => o.type === 'library.import') ? 'delete-library-drafts'
    : result.createsEpisode ? 'remove-created-episode' : 'restore-episode-snapshot';
  const plan = {
    mode: mode.id, modeLabel: mode.label, modeInfo: mode,
    intent: {
      id: intent.id, label: intent.label, description: intent.description, confidence: intent.confidence,
      matched: intent.matched, example: intent.example, params: result.params ?? intent.params,
    },
    target: result.target, scope: ctx.scope, summary: intentStatement(intent, result, mode),
    rationale: result.rationale || [],
    operations: ops, changes, diff,
    preview: {
      storyboard: result.preview?.storyboard ?? [], performance: result.preview?.performance ?? [], recommendations: result.preview?.recommendations ?? [],
      lineIndexes: result.previewLineIndexes ?? [],
      frames: [], ...result.preview,
    },
    validation: { ok: validationOk, errors, warnings, revision: ctx.revision, expectedRevision: ctx.revision, libraryRevision: ctx.libraryRevision, locked: bench.blocked.length > 0 || ctx.locked.size > 0, stale: false },
    locks: { checked: true, active: ctx.locks, blocked: bench.blocked, skipped: bench.scopeSkipped, notes: bench.notes },
    authorization: { mode: mode.id, planScopes: [], requiredScopes: applyScopes, granted: ctx.scopes, ok: authOk, applyAllowed, readOnly: !mode.apply, reason: applyReason },
    reversible: { undo: undoable, kind: ops.some(o => o.type === 'library.import') ? 'library' : result.createsEpisode ? 'network-create' : 'network', strategy: undoStrategy, reason: !undoable ? (!mode.apply ? `${mode.label} is read-only.` : recommendationOnly ? 'Recommendation only.' : 'No applicable operation.') : null },
    undo: { token: null, revision: ctx.revision, available: undoable, strategy: undoable ? undoStrategy : 'none' },
    revision: ctx.revision, libraryRevision: ctx.libraryRevision ?? null, previewRevision: ops.some(o => o.type === 'library.import') ? ctx.libraryRevision : null,
    writes: false, requiresApply: applyAllowed || (mode.apply && !recommendationOnly && ops.length > 0), applyAllowed,
    steps: [], suggestions: [],
  };
  plan.id = 'dir-' + hashText(JSON.stringify(stable({
    mode: mode.id, intent: intent.id, revision: ctx.revision, libraryRevision: ops.some(o => o.type === 'library.import') ? ctx.libraryRevision : null,
    episodeId: episode.id, target: plan.target, scope: ctx.scope, changes: changes.map(c => [c.track, c.path, c.after]),
    ops: ops.map(o => o.type === 'episode.save' ? { type: o.type, id: o.episode.id } : o.type === 'library.import' ? { type: o.type, items: o.items.map(i => `${i.id}@${i.version}`) } : { type: o.type }),
  })));
  return plan;
}
function optsSafe(result) { return result || {}; }
function intentStatement(intent, result, mode) {
  const t = result.target || {};
  const where = t.sceneName ? `scene “${t.sceneName}”` : t.actorName ? `${t.actorName}` : t.episodeTitle ? `“${t.episodeTitle}”` : 'selection';
  const prefix = mode.id === 'suggest' ? 'Suggested: ' : '';
  const creates = result.createsEpisode ? ` → new episode ${result.createsEpisode}` : '';
  if (intent.id === 'library.find-carry') return `${prefix}${intent.label} on ${where}${result.preview?.applied ? ` · apply ${result.preview.applied.itemId} to line ${result.preview.applied.line}` : ' · recommendation only'}`;
  if (intent.id === 'library.template') return `${prefix}${intent.label} on ${where}`;
  return `${prefix}${intent.label} on ${where}${creates}`;
}

// ---------------------------------------------------------------------------
// Capability / parity matrix
// ---------------------------------------------------------------------------
export const TEST_COVERAGE = Object.freeze([
  { file: 'tests/director.test.mjs', name: 'modes expose six explicit modes with write, preview, undo and authorization flags', covers: ['modes'] },
  { file: 'tests/director.test.mjs', name: 'TEACH ME returns contextual guided steps for real controls and never edits', covers: ['teach'] },
  { file: 'tests/director.test.mjs', name: 'SUGGEST analyzes real episode state and evidence changes with the episode', covers: ['suggest'] },
  { file: 'tests/director.test.mjs', name: 'PREVIEW plans all six intents without writing and returns complete plan fields', covers: ['preview', 'acting.impatient', 'scene.dramatic', 'camera.improve', 'scene.new-restaurant', 'library.find-carry', 'library.template'] },
  { file: 'tests/director.test.mjs', name: 'camera improvement preserves the script and uses the camera director', covers: ['preview', 'assist', 'camera.improve'] },
  { file: 'tests/director.test.mjs', name: 'acting direction makes the selected character impatient on real lines', covers: ['assist', 'co-direct', 'acting.impatient'] },
  { file: 'tests/director.test.mjs', name: 'dramatic scene composes lighting, camera, pacing and acting while skipping locked or out-of-scope tracks', covers: ['co-direct', 'preview', 'scene.dramatic'] },
  { file: 'tests/director.test.mjs', name: 'library ranking explains carrying-three-plates recommendations and applies the top motion', covers: ['preview', 'assist', 'library.find-carry'] },
  { file: 'tests/director.test.mjs', name: 'scene template capture proposes collision-free library drafts with undo metadata', covers: ['preview', 'assist', 'co-direct', 'library.template'] },
  { file: 'tests/director.test.mjs', name: 'new restaurant copies visual style into a fresh episode without touching the source', covers: ['preview', 'co-direct', 'scene.new-restaurant'] },
  { file: 'tests/director.test.mjs', name: 'suggest and teach are read-only and apply enforces edit scope, freshness and locks', covers: ['suggest', 'teach', 'preview'] },
  { file: 'tests/director.test.mjs', name: 'apply and undo restore episodes, remove created episodes and reject stale undo', covers: ['undo', 'assist', 'co-direct'] },
  { file: 'tests/director.test.mjs', name: 'library template apply imports drafts and undo deletes or deprecates them', covers: ['undo', 'library.template'] },
  { file: 'tests/director.test.mjs', name: 'autopilot handoff is labeled with engine, budgets and permissions and runs mock showrunner on apply', covers: ['autopilot'] },
  { file: 'tests/director.test.mjs', name: 'capability matrix reports human controls, agent endpoints, preview/undo/auth and tests', covers: ['capabilities'] },
  { file: 'tests/director.test.mjs', name: 'HTTP director routes enforce agent scopes, stale revisions, locks, frame preview and undo', covers: ['http', 'capabilities', 'auth'] },
]);

const endpoints = Object.freeze([
  { method: 'GET', path: '/api/director/modes', auth: 'operator or agent token', writes: false, description: 'Six modes, scopes, tracks, six example intents and guide summaries.' },
  { method: 'GET', path: '/api/director/capabilities', auth: 'operator or agent token', writes: false, description: 'Human UI control vs agent endpoint parity matrix with preview/undo/auth/tests.' },
  { method: 'GET', path: '/api/director/proposals', auth: 'operator or agent token', writes: false, description: 'Summary of stored proposals (status, revision, mode, intent).' },
  { method: 'POST', path: '/api/director/plan', auth: 'operator or agent token (no write scope needed)', writes: false, description: 'Plan/suggest/preview a request; nothing is written. Optional frames:true renders before/after PNG frames for preview.' },
  { method: 'POST', path: '/api/director/apply', auth: 'operator or agent with required scopes (usually edit)', writes: true, description: 'Checked commit of a stored proposal or inline plan with expected revision, allowed scopes/tracks and lock re-check.' },
  { method: 'POST', path: '/api/director/undo', auth: 'operator or agent with edit scope', writes: true, description: 'Reverses the last apply using its undo token as a new checked revision.' },
]);

export function modesPayload() {
  return {
    version: DIRECTOR_VERSION,
    modes: modes.map(m => ({ ...m })),
    scopes: scopeOptions, tracks: [...TRACKS], defaultMode: 'suggest',
    intents: INTENTS.map(i => ({ ...i })),
    examples: INTENTS.map(i => ({ intentId: i.id, text: i.example })),
    guides: guideSummaries(),
    endpoints: endpoints.map(e => ({ ...e })),
    docs: '/docs/director.md',
  };
}

export function capabilitiesMatrix() {
  const modeTests = {
    teach: ['TEACH ME returns contextual guided steps for real controls and never edits', 'suggest and teach are read-only and apply enforces edit scope, freshness and locks'],
    suggest: ['SUGGEST analyzes real episode state and evidence changes with the episode', 'suggest and teach are read-only and apply enforces edit scope, freshness and locks'],
    preview: ['PREVIEW plans all six intents without writing and returns complete plan fields', 'apply and undo restore episodes, remove created episodes and reject stale undo'],
    assist: ['acting direction makes the selected character impatient on real lines', 'library ranking explains carrying-three-plates recommendations and applies the top motion', 'apply and undo restore episodes, remove created episodes and reject stale undo'],
    'co-direct': ['dramatic scene composes lighting, camera, pacing and acting while skipping locked or out-of-scope tracks', 'new restaurant copies visual style into a fresh episode without touching the source', 'apply and undo restore episodes, remove created episodes and reject stale undo'],
    autopilot: ['autopilot handoff is labeled with engine, budgets and permissions and runs mock showrunner on apply'],
  };
  const intentTests = {
    'acting.impatient': ['acting direction makes the selected character impatient on real lines'],
    'scene.dramatic': ['dramatic scene composes lighting, camera, pacing and acting while skipping locked or out-of-scope tracks'],
    'camera.improve': ['camera improvement preserves the script and uses the camera director'],
    'scene.new-restaurant': ['new restaurant copies visual style into a fresh episode without touching the source'],
    'library.find-carry': ['library ranking explains carrying-three-plates recommendations and applies the top motion'],
    'library.template': ['scene template capture proposes collision-free library drafts with undo metadata', 'library template apply imports drafts and undo deletes or deprecates them'],
  };
  const matrixModes = {};
  for (const m of modes) {
    const applyable = m.apply;
    matrixModes[m.id] = {
      id: m.id, label: m.label,
      human: {
        ui: true, entry: `/director.html?mode=${m.id}`, control: m.human,
        writes: m.writes, preview: m.preview, apply: m.apply, undo: m.undo,
        keyboard: 'Native radio group (arrow keys), labeled form controls, visible focus, status region',
        viewports: ['1366x768', '1024x768'],
      },
      agent: {
        endpoint: 'POST /api/director/plan',
        plan: 'POST /api/director/plan',
        apply: applyable ? 'POST /api/director/apply' : null,
        undo: m.undo ? 'POST /api/director/undo' : null,
        auth: 'Bearer TV_AGENT_TOKEN',
        requiredPlanScopes: m.planScopes, requiredApplyScopes: m.applyScopes,
        writes: m.writes, preview: m.preview, applyAllowed: m.apply, undoable: m.undo,
      },
      auth: { plan: m.planScopes, apply: m.applyScopes },
      preview: m.preview, apply: m.apply, undo: m.undo, writes: m.writes, locksRespected: true, staleRevisionProtected: true,
      tests: modeTests[m.id],
    };
  }
  return {
    version: DIRECTOR_VERSION, generatedBy: 'lib/director.mjs',
    surfaces: {
      human: {
        entry: '/director.html', links: ['/produce.html nav (Director)', '/control.html header (Director)', '/stage.html', '/timeline.html', '/coverage.html', '/library.html'],
        coach: '/coach.mjs overlay on Producer, Control, Stage, Timeline, Coverage, Library and Director',
        gestures: ['mode radio group', 'episode/scope selects', 'intent box + example chips', 'plan', 'apply', 'undo', 'discard', 'guide progress/dismiss/restart'],
      },
      agent: {
        entry: '/api/director/*', auth: 'Authorization: Bearer <TV_AGENT_TOKEN>', tokenEnv: 'TV_AGENT_TOKEN',
        scopesEnv: 'TV_AGENT_SCOPES', reads: 'any valid agent token', plans: 'any valid agent token (nothing written)',
        applies: 'requires the scopes listed per mode/intent (edit; add editorial when editorial policy changes; edit+render+schedule for Factory/season handoffs)',
        viewer: 'denied (403)',
      },
    },
    modes: matrixModes,
    intents: INTENTS.map(i => ({
      id: i.id, label: i.label, example: i.example, description: i.description, engines: i.engines, tracks: i.tracks, undoStrategy: i.undoStrategy,
      human: { control: 'Intent box example chip + scope picker + Plan; review diff/storyboard then Apply or Undo', entry: '/director.html' },
      agent: { endpoint: 'POST /api/director/plan', apply: 'POST /api/director/apply', undo: 'POST /api/director/undo', requiredApplyScopes: ['edit'], extraApplyScopes: i.id === 'scene.new-restaurant' ? ['editorial when the new episode carries editorial policy and the caller is an agent'] : [] },
      allowedModes: ['suggest', 'preview', 'assist', 'co-direct'],
      preview: true, undoable: true, locksRespected: true, staleRevisionProtected: true,
      tests: intentTests[i.id],
    })),
    endpoints: endpoints.map(e => ({ ...e })),
    tests: TEST_COVERAGE.map(t => ({ ...t })),
    acceptance: { file: 'scripts/accept-director.mjs', screenshots: 'cache/experience/', viewports: ['1366x768', '1024x768'] },
    gaps: [
      'Teach me highlights real controls but cannot programmatically press them for you.',
      'Preview frames render PNGs of before/after at one changed line; storyboard cards are framing data, not a full pre-commit MP4.',
      'Factory and season autopilot handoffs are asynchronous and are cancelled in Control, not undone by the Director.',
      'Real-provider showrunner execution is not triggered by the Director; the handoff forces the deterministic mock provider and a $0 cost budget.',
      'Sound mixing and soundCues are not yet wired into rendering, so the Director does not propose audio edits.',
    ],
  };
}

export {
  extractCreativeIntent, verifyRequirements, planTargetedCorrections, correctLostRequirements, looksLikeProductionBrief,
};
export { maxTokensForTask, normalizeProviderAttempt, recordProviderAttempt, TASK_TOKEN_BUDGETS };
export { guides, guideSummaries, guideById, guideForText, parseCoach, getGuide, stepHref };
