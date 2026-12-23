// Performance direction for conversational Director episodes.
// Pure: every exported function clones its inputs and never mutates the
// episode or project. Maps project.creative (characters, screenplay hints,
// sceneDirections) onto the editable performance fields the rig renderer and
// validator already understand:
//   stage.actors[].emotion                     per-actor baseline
//   line.acting {action, reaction, intensity}  acting presets (lib/acting.mjs)
//   line.performances {actorId: clipId}        stock clip or episode.motions id
//   line.direction {actorId: {...}}            gaze / listening / footPlant / handTarget / ...
//   episode.motions[]                          generated gesture clips (lib/motions.mjs)
import { emotions, normalizeEmotion, listeningStyles, gazeTargets } from './performance.mjs';
import { actingPresets } from './acting.mjs';
import { stockClips, generateMotion, normalizeMotion } from './motions.mjs';
import { position } from './stage.mjs';
import {
  estimateTurnTiming,
  segmentTurnIntoSubtitleCues,
  buildSceneTimeline,
  evaluateRuntimeFit,
  createPaceProfile,
  planScenePerformance,
  PACE_PROFILES,
} from './performance-timing.mjs';

export {
  estimateTurnTiming,
  segmentTurnIntoSubtitleCues,
  buildSceneTimeline,
  evaluateRuntimeFit,
  createPaceProfile,
  planScenePerformance,
  PACE_PROFILES,
};

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits;

// Deterministic gesture catalog generated through lib/motions.mjs. IDs are
// namespaced so they never collide with stock clips or library motion assets.
export const GESTURE_MOTIONS = Object.freeze({
  'conv-wave': { gesture: 'wave', duration: 2.0, name: 'Wave' },
  'conv-point': { gesture: 'point', duration: 2.0, name: 'Point' },
  'conv-nod': { gesture: 'nod', duration: 1.6, name: 'Nod' },
  'conv-skeptical': { gesture: 'skeptical', duration: 2.2, name: 'Skeptical' },
  'conv-surprised': { gesture: 'surprised', duration: 2.2, name: 'Surprised' },
  'conv-laugh': { gesture: 'laugh', duration: 2.4, name: 'Laugh' },
  'conv-think': { gesture: 'think', duration: 2.2, name: 'Think' },
  'conv-concerned': { gesture: 'concerned', duration: 2.2, name: 'Concerned' },
  'conv-present': { gesture: 'present', duration: 2.2, name: 'Present' },
  'conv-cheer': { gesture: 'celebrate', duration: 2.2, name: 'Cheer' },
  'conv-deadpan': { gesture: 'deadpan', duration: 2.0, name: 'Deadpan' },
  'conv-shrug': { gesture: 'shrug', duration: 2.0, name: 'Shrug' },
  'conv-warm': { gesture: 'warm', duration: 2.2, name: 'Warm' },
  'conv-suspicious': { gesture: 'suspicious', duration: 2.2, name: 'Suspicious' },
  'conv-nervous': { gesture: 'nervous', duration: 2.2, name: 'Nervous' },
});
export const GESTURE_MOTION_IDS = Object.freeze(Object.keys(GESTURE_MOTIONS));

// Acting preset -> gesture motion. Presets that have no distinct authored
// silhouette (auto, nod-like reactions) fall back to stock speaking/idle.
export const ACTING_MOTION = Object.freeze({
  wave: 'conv-wave', point: 'conv-point', nod: 'conv-nod', skeptical: 'conv-skeptical',
  surprised: 'conv-surprised', laugh: 'conv-laugh', think: 'conv-think',
  concerned: 'conv-concerned', present: 'conv-present', cheer: 'conv-cheer', deadpan: 'conv-deadpan',
});

const EMOTION_WORDS = [
  ['deadpan', /\b(deadpan|stoic|robot|android|droid|computer|\bai\b|butler|straight[- ]?man|unflappable|monotone|literal-minded|spock)\b/i],
  ['nervous', /\b(nervous|anxious|intern|rookie|worried|jittery|panicky|coward|newbie|apprentice|overwhelmed|flustered|terrified|waiter)\b/i],
  ['shy', /\b(shy|timid|quiet|introvert|bashful|mousy|soft-spoken)\b/i],
  ['suspicious', /\b(villain|rival|suspect|spy|detective|sleuth|suspicious|guarded|mysterious|noir|cynic|informant|smuggler)\b/i],
  ['impatient', /\b(impatient|grumpy|grouch|hothead|sarcastic|rushed|grouchy|curmudgeon|harried|exasperated)\b/i],
  ['angry', /\b(angry|furious|mad|rage|outraged|hostile|irate|seething)\b/i],
  ['exhausted', /\b(exhausted|tired|weary|sleepy|drained|fatigued|burnt[- ]?out|overworked)\b/i],
  ['confident', /\b(confident|assured|cool|suave|poised|self[- ]assured|commanding)\b/i],
  ['excited', /\b(excited|eager|thrilled|elated|enthusiastic|pumped|giddy)\b/i],
  ['triumphant', /\b(hero|captain|commander|champion|leader|star|admiral|general|ace|legend|overconfident)\b/i],
  ['warm', /\b(warm|cheerful|bubbly|friendly|host|optimist|mentor|mom|dad|nurse|teacher|sweet|kind|sidekick|librarian|chef|barista|guide)\b/i],
];

export function baselineEmotion(character = {}) {
  if (typeof character.emotion === 'string' && emotions.includes(character.emotion)) return character.emotion;
  const text = [character.role, character.personality, character.description, character.traits?.join?.(' '), character.name]
    .filter(Boolean).join(' ');
  let best = 'neutral', bestScore = 0;
  for (const [emotion, pattern] of EMOTION_WORDS) {
    const matches = text.match(new RegExp(pattern.source, 'gi')) ?? [];
    if (matches.length > bestScore) { best = emotion; bestScore = matches.length; }
  }
  return best;
}

export function validEmotion(value, fallback = 'neutral') {
  return typeof value === 'string' && emotions.includes(value) ? value : fallback;
}

function validActingPreset(value, fallback = 'auto') {
  return typeof value === 'string' && actingPresets.includes(value) ? value : fallback;
}

function validGaze(value, fallback = 'auto') {
  return typeof value === 'string' && (gazeTargets.includes(value) || /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,127}$/.test(value)) ? value : fallback;
}

function validListening(value, fallback = 'auto') {
  return typeof value === 'string' && listeningStyles.includes(value) ? value : fallback;
}
const LISTENING = ['auto', 'attentive', 'nod', 'smile', 'concern', 'skeptical', 'none'];

// Small deterministic hash (FNV-1a) for non-repeating but repeatable choices.
export function hash(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 0x9e3779b9; h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000 / 100000;
}

// ---- project.creative reading ---------------------------------------------

// Normalizes the flexible creative state into lookup tables. Anything missing
// (partial project, no screenplay yet) simply yields empty hints.
export function performanceHints(project = {}) {
  const creative = project?.creative ?? {};
  const characters = new Map();
  for (const character of Array.isArray(creative.characters) ? creative.characters : []) {
    if (!character) continue;
    for (const key of [character.id, character.name]) {
      if (typeof key === 'string' && key.trim()) characters.set(key, character);
    }
  }
  const screenplay = new Map();
  for (const scene of Array.isArray(creative.screenplay?.scenes) ? creative.screenplay.scenes : []) {
    if (!scene) continue;
    screenplay.set(String(scene.id ?? ''), Array.isArray(scene.lines) ? scene.lines : []);
  }
  const sceneDirections = creative.sceneDirections && typeof creative.sceneDirections === 'object' ? creative.sceneDirections : {};
  const global = {
    ...(creative.visual?.performance && typeof creative.visual.performance === 'object' ? creative.visual.performance : {}),
    ...(creative.direction?.performance && typeof creative.direction.performance === 'object' ? creative.direction.performance : {}),
    ...(creative.performance && typeof creative.performance === 'object' ? creative.performance : {}),
  };
  return { characters, screenplay, sceneDirections, global };
}

function scenePerformanceHint(hints, sceneId) {
  const raw = hints.sceneDirections?.[sceneId]?.performance;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

// Optional motion assets carried through project.creative.resources.items
// (kind "motion" / data.kind "motion") plus explicit options.motions.
export function projectMotions(project = {}, options = {}) {
  const out = [];
  const seen = new Set([...stockClips, ...GESTURE_MOTION_IDS]);
  const candidates = [];
  const items = project?.creative?.resources?.items;
  if (Array.isArray(items)) candidates.push(...items);
  if (Array.isArray(options.motions)) candidates.push(...options.motions);
  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    const data = item.data && typeof item.data === 'object' ? item.data : item;
    if ((item.kind ?? data.kind) && !['motion', 'animation', 'clip', 'gesture'].includes(item.kind ?? data.kind)) continue;
    if (!data.id || !Array.isArray(data.keys)) continue;
    try {
      const motion = normalizeMotion(data);
      if (seen.has(motion.id)) continue;
      seen.add(motion.id);
      out.push(motion);
    } catch { /* ignore malformed library items */ }
  }
  return out;
}

export function gestureMotions() {
  return Object.entries(GESTURE_MOTIONS).map(([id, spec]) =>
    generateMotion({ id, name: `Conv ${spec.name}`, gesture: spec.gesture, side: 'right', intensity: 1, duration: spec.duration, loop: false }));
}

// Merge generated + project motions into the (cloned) episode, capped at the
// validator's 64-motion budget. Existing episode motions win on ID conflict.
export function ensureMotions(episode, extra = []) {
  if (!episode || typeof episode !== 'object') return [];
  const existing = Array.isArray(episode.motions) ? episode.motions : [];
  const seen = new Set([...stockClips, ...existing.map(m => m?.id)]);
  const merged = [...existing];
  for (const motion of [...extra, ...gestureMotions()]) {
    if (!motion || seen.has(motion.id) || merged.length >= 64) continue;
    seen.add(motion.id);
    merged.push(motion);
  }
  if (merged.length) episode.motions = merged;
  return merged;
}

// ---- text / tone heuristics ------------------------------------------------

const TEXT_RULES = [
  [/\b(wow|whoa|amazing|incredible|unbelievable|no way|impossible|surpris(?:e|ed|ing)|shocked|gasp|what\?!|are you serious\?)/i, 'surprised'],
  [/\b(haha+|laugh(?:s|ing|ed)?|hilarious|joke|kidding|punchline|comedy gold)\b/i, 'laugh'],
  [/\b(cheers|hooray|let'?s go|we did it|victory|celebrate|success|we won|winner|awesome|fantastic|brilliant)\b/i, 'cheer'],
  [/\b(hello|hi there|hey there|welcome|greetings|good (?:morning|evening|afternoon))\b/i, 'wave'],
  [/\b(sorry|afraid|worried|worry|danger|oh no|problem|trouble|careful|scared|terrible|awful|alert)\b/i, 'concerned'],
  [/\b(but|seriously|doubt|unless|suspicious|strange|weird|unlikely|oh really|sure\.\.\.|come on)\b/i, 'skeptical'],
  [/\b(think|wonder|maybe|perhaps|consider|hmm+|let me think|figure out|clue|mystery|puzzle)\b/i, 'think'],
  [/\b(look at|over there|right there|that one|this one|see that|point(?:s|ing)?)\b/i, 'point'],
  [/\b(meet|introducing|here is|here's|this is|allow me|presenting|behold|ladies and gentlemen)\b/i, 'present'],
  [/\b(whatever|figures|typical|of course|great\.|wonderful\.|no\b.*\bno\b)/i, 'deadpan'],
];
const DEFAULT_ACTION = {
  warm: ['present', 'wave', 'nod', 'laugh'],
  deadpan: ['deadpan', 'present', 'nod'],
  nervous: ['concerned', 'think', 'present', 'surprised'],
  shy: ['nod', 'concerned', 'present', 'wave'],
  impatient: ['point', 'skeptical', 'present', 'deadpan'],
  suspicious: ['think', 'skeptical', 'point', 'deadpan'],
  triumphant: ['present', 'cheer', 'point', 'nod'],
  confident: ['present', 'point', 'nod', 'deadpan'],
  exhausted: ['concerned', 'deadpan', 'nod', 'think'],
  angry: ['point', 'skeptical', 'concerned', 'present'],
  excited: ['cheer', 'wave', 'laugh', 'present'],
  neutral: ['present', 'nod', 'point', 'think'],
};
const REACTION_FOR_ACTION = {
  laugh: 'laugh', surprised: 'surprised', cheer: 'cheer', concerned: 'concerned',
  skeptical: 'skeptical', wave: 'wave', point: 'nod', present: 'nod', think: 'think',
  deadpan: 'deadpan', nod: 'nod', auto: 'nod',
};
const LISTEN_FOR_EMOTION = {
  warm: 'smile', impatient: 'impatient', nervous: 'attentive', deadpan: 'none',
  triumphant: 'smile', suspicious: 'skeptical', shy: 'nod', neutral: 'attentive',
  confident: 'attentive', exhausted: 'attentive', angry: 'skeptical', excited: 'smile',
};
const SILENT_RULES = [
  [/\b(wav(?:e|es|ing)|greet(?:s|ing)?|hello)\b/i, 'wave'],
  [/\b(point(?:s|ing)?|gestur(?:e|es|ing) (?:at|to)|signals?)\b/i, 'point'],
  [/\b(nod(?:s|ding)?|agrees?)\b/i, 'nod'],
  [/\b(laugh(?:s|ing)?|giggl(?:e|es|ing))\b/i, 'laugh'],
  [/\b(shrug(?:s|ging)?)\b/i, 'shrug'],
  [/\b(surpris(?:e|ed)|startled?|gasp(?:s|ing)?|jumps?)\b/i, 'surprised'],
  [/\b(skep(?:tic|tical)|squint(?:s|ing)?|raises? an eyebrow|doubtful)\b/i, 'skeptical'],
  [/\b(think(?:s|ing)?|ponders?|studies|considers?|reads?|examin(?:e|es))\b/i, 'think'],
  [/\b(worr(?:y|ied)|frown(?:s|ing)?|concerned|sighs?)\b/i, 'concerned'],
  [/\b(cheer(?:s|ing)?|celebrat(?:e|es)|high[- ]five|toast(?:s)?)\b/i, 'cheer'],
  [/\b(present(?:s|ing)?|unveil(?:s|ing)?|reveals?|shows?)\b/i, 'present'],
];

export function emphasisOf(text = '', silent = false) {
  if (silent) return 0.2;
  const s = String(text);
  let e = 0.2;
  if (/!/.test(s)) e += 0.28;
  if (/\b[A-Z]{3,}\b/.test(s)) e += 0.14;
  if (/\b(never|always|stop|wait|please|love|hate|everything|nothing|run|help|fire|secret|murder|clue|impossible|amazing|terrible|finally|won|lost)\b/i.test(s)) e += 0.18;
  if (/\?/.test(s)) e += 0.08;
  if (/\.\.\.|…/.test(s)) e += 0.05;
  return clamp(e, 0.15, 0.95);
}

// Picks an acting action for a spoken line, respecting explicit hints and
// avoiding the same gesture as the actor's previous line.
export function inferSpeakerAction(text, emotion = 'neutral', { explicit, previous, recent = [], hint = {} } = {}) {
  if (explicit && actingPresets.includes(explicit) && explicit !== 'auto') return explicit;
  const matched = [];
  for (const [pattern, action] of TEXT_RULES) if (pattern.test(text)) matched.push(action);
  const bias = hint.actionBias && Array.isArray(hint.actionBias) ? hint.actionBias.filter(a => actingPresets.includes(a)) : null;
  if (bias?.length) matched.push(...bias);
  if (/\?\s*$/.test(text)) matched.push('skeptical', 'think');
  const avoid = new Set([previous, ...recent.slice(-2)].filter(a => a && a !== 'auto'));
  for (const action of matched) if (!avoid.has(action)) return action;
  const cycle = DEFAULT_ACTION[emotion] ?? DEFAULT_ACTION.neutral;
  for (const action of cycle) if (!avoid.has(action)) return action;
  for (const action of matched) if (action !== previous) return action;
  return cycle[0];
}

function inferSilentAction(actionText = '') {
  for (const [pattern, action] of SILENT_RULES) if (pattern.test(actionText)) return action;
  return null;
}

const PROP_WORDS = {
  cup: /\b(cup|mug|coffee|tea|latte|drink)\b/i, phone: /\b(phone|telephone|receiver|handset|call)\b/i,
  clipboard: /\b(clipboard|notes?|notebook|ledger|manifest)\b/i, mic: /\b(mic|microphone)\b/i,
  tray: /\b(tray)\b/i, box: /\b(box|crate|archive|file|book|volume|parcel|package|case)\b/i,
  pot: /\b(pot|stockpot|soup|stew)\b/i, ladle: /\b(ladle)\b/i, bowl: /\b(bowl)\b/i,
  cake: /\b(cake|dessert)\b/i, bouquet: /\b(bouquet|flowers?)\b/i, balloons: /\b(balloons?)\b/i,
  sign: /\b(sign|screen|monitor|terminal|panel|console|display)\b/i, table: /\b(table|desk|counter)\b/i,
  chair: /\b(chair|seat)\b/i, lamp: /\b(lamp|light)\b/i, plant: /\b(plant|fern)\b/i,
  bench: /\b(bench)\b/i, counter: /\b(counter|bar)\b/i, podium: /\b(podium)\b/i,
  carton: /\b(carton|milk)\b/i, fridge: /\b(fridge)\b/i,
};

function pickHandProp(line, hint, scene, actorId, present) {
  const props = Array.isArray(scene.props) ? scene.props : [];
  if (!props.length) return null;
  const actorPlacement = scene.placements?.find(p => p.actorId === actorId);
  const text = String(hint.prop ?? line.prop ?? '').toLowerCase();
  const spoken = String(line.text ?? '').toLowerCase();
  // Explicit prop hints win when they match a prop by id, label or kind.
  if (text.trim()) {
    const explicit = props.find(p => p.id.toLowerCase() === text.trim() || (p.label && p.label.toLowerCase().includes(text.trim())) || text.includes(p.kind));
    if (explicit && (explicit.ownerId === actorId || !explicit.ownerId)) return explicit.id;
  }
  if (!spoken) return null;
  for (const prop of props) {
    if (prop.ownerId && prop.ownerId !== actorId) continue;
    const label = String(prop.label ?? '').trim().toLowerCase();
    const pattern = PROP_WORDS[prop.kind];
    const named = (label.length >= 3 && spoken.includes(label)) || (pattern && pattern.test(spoken));
    if (!named) continue;
    if (prop.ownerId === actorId) return prop.id;
    const otherOwned = prop.ownerId && present.some(a => a.id === prop.ownerId);
    if (otherOwned) continue;
    const distance = actorPlacement ? Math.abs((actorPlacement.x ?? 640) - (prop.x ?? 640)) : 0;
    if (!prop.ownerId && distance > 420 && hash(scene.id, prop.id, line.text) > 0.35) continue;
    return prop.id;
  }
  return null;
}

// ---- main entry ------------------------------------------------------------

// Apply performance direction to a stage episode. Returns a new episode; the
// input is never mutated. Speaker, text, duration, sceneId and silent flags
// are never changed.
export function applyPerformance(episode, project = {}, options = {}) {
  const ep = structuredClone(episode);
  if (!ep?.stage || !Array.isArray(ep.stage.actors) || !Array.isArray(ep.stage.scenes) || !Array.isArray(ep.lines)) return ep;
  const hints = performanceHints(project);
  const scenePerf = Object.fromEntries(ep.stage.scenes.map(scene => [scene.id, scenePerformanceHint(hints, scene.id)]));
  const perfDefault = hints.sceneDirections?.default?.performance ?? hints.sceneDirections?.['*']?.performance ?? {};
  const extraMotions = projectMotions(project, options);
  const motions = ensureMotions(ep, extraMotions);
  const motionIds = new Set(motions.map(m => m.id));

  // Per-actor baselines from characters (or preserved existing actor emotions).
  const actorById = new Map(ep.stage.actors.map(a => [a.id, a]));
  const characterByActor = new Map();
  for (const actor of ep.stage.actors) {
    const character = hints.characters.get(actor.characterId) ?? hints.characters.get(actor.id) ?? hints.characters.get(actor.name) ?? {};
    characterByActor.set(actor.id, character);
    const existing = typeof actor.emotion === 'string' && emotions.includes(actor.emotion) ? actor.emotion : undefined;
    const baseline = existing ?? baselineEmotion(character);
    actor.emotion = validEmotion(perfDefault?.emotion, baseline);
    // A global performance hint may set a default baseline for untyped casts.
    const globalEmotion = hints.global.emotion ?? hints.global.baseline;
    if (!existing && typeof globalEmotion === 'string' && emotions.includes(globalEmotion)) actor.emotion = globalEmotion;
  }

  // Lines per scene and global start times.
  const sceneById = new Map(ep.stage.scenes.map(s => [s.id, s]));
  const starts = [];
  {
    let t = 0;
    for (const line of ep.lines) { starts.push(t); t += Number.isFinite(line.duration) ? line.duration : 1; }
  }
  const sceneLineCount = new Map();
  const lineHint = new Map(); // global index -> screenplay hint
  const sceneOrdinal = new Map();
  ep.lines.forEach((line, index) => {
    const sid = line.sceneId ?? ep.stage.scenes[0].id;
    const ordinal = sceneOrdinal.get(sid) ?? 0;
    sceneOrdinal.set(sid, ordinal + 1);
    sceneLineCount.set(sid, (sceneLineCount.get(sid) ?? 0) + 1);
    const script = hints.screenplay.get(String(sid));
    const source = script?.[ordinal];
    if (source && typeof source === 'object') lineHint.set(index, source);
  });

  const state = {
    lastAction: new Map(),       // actorId -> last spoken action
    lastMotion: new Map(),       // actorId -> last assigned custom motion
    lastListener: new Map(),     // actorId -> last listener clip (custom or stock)
    recentActions: [],
  };

  const clipForActor = (actorId, line, t) => {
    const scene = sceneById.get(line.sceneId);
    const placement = scene?.placements.find(p => p.actorId === actorId);
    if (!placement) return null;
    return position(placement, t);
  };
  const movingAt = (actorId, scene, start, end) => {
    const placement = scene?.placements.find(p => p.actorId === actorId);
    if (!placement?.path?.length) return false;
    const first = placement.start ?? 0;
    const last = placement.path.at(-1).at;
    return start < last && end > first;
  };

  ep.lines.forEach((line, index) => {
    const scene = sceneById.get(line.sceneId ?? ep.stage.scenes[0].id);
    if (!scene) return;
    const start = starts[index];
    const end = start + (Number.isFinite(line.duration) ? line.duration : 1);
    const mid = (start + end) / 2;
    const hint = lineHint.get(index) ?? {};
    const perf = scenePerf[scene.id] ?? {};
    const energy = clamp(Number.isFinite(perf.energy) ? perf.energy : 1, 0.5, 1.5);
    const intensityScale = clamp(Number.isFinite(perf.intensity) ? perf.intensity : 1, 0.5, 1.5);
    const placementHint = perf.placements?.[scene.id] ?? null;
    const silent = line.silent === true;
    const speakerId = !silent && line.actorId != null && actorById.has(line.actorId) ? line.actorId : null;
    const present = ep.stage.actors.filter(a => !!clipForActor(a.id, line, mid));
    if (!present.length) return;

    // Performances map starts from any authored entries (validated later).
    const performances = { ...(line.performances ?? {}) };
    const direction = {};
    const authoredDir = line.direction && typeof line.direction === 'object' ? line.direction : {};

    // ------ speaker ------
    let speakerAction = 'auto';
    let speakerEmotion = null;
    let reaction = validActingPreset(line.acting?.reaction, 'auto');
    let intensity = clamp(0.55 * energy * intensityScale, 0.2, 1);
    if (speakerId) {
      const actor = actorById.get(speakerId);
      const baseline = actor.emotion ?? 'neutral';
      const hintEmotion = validEmotion(hint.emotion ?? hint.acting?.emotion ?? perf.emotions?.[speakerId], baseline);
      speakerEmotion = hintEmotion;
      const explicit = hint.gesture ?? hint.acting?.action ?? perf.actions?.[speakerId];
      speakerAction = inferSpeakerAction(line.text ?? '', hintEmotion, {
        explicit: validActingPreset(explicit, 'auto'),
        previous: state.lastAction.get(speakerId),
        recent: state.recentActions,
        hint: { actionBias: perf.actionBias },
      });
      const emphasis = emphasisOf(line.text, false);
      intensity = clamp((0.42 + emphasis * 0.5) * energy * intensityScale, 0.25, 1);
      reaction = validActingPreset(hint.acting?.reaction, REACTION_FOR_ACTION[speakerAction] ?? 'nod');
      if (hint.acting?.intensity !== undefined && Number.isFinite(hint.acting.intensity)) intensity = clamp(hint.acting.intensity, 0, 1);
      line.acting = { action: speakerAction, reaction, intensity: round(intensity, 2) };

      // Speaker clip: authored gesture motion when the action reads as a
      // gesture, otherwise the speaking stock clip; never repeat the same
      // gesture motion on consecutive lines for the same actor.
      const mapped = ACTING_MOTION[speakerAction];
      const overrideMotion = perf.motions?.[speakerId] ?? options.motions?.[speakerId];
      const lastMotion = state.lastMotion.get(speakerId);
      let speakerClip = 'speaking';
      if (overrideMotion && motionIds.has(overrideMotion)) speakerClip = overrideMotion;
      else if (mapped && motionIds.has(mapped) && mapped !== lastMotion &&
        (speakerAction !== 'deadpan' || hash(ep.id, index, 'deadpan') < 0.4)) speakerClip = mapped;
      performances[speakerId] = speakerClip;
      if (speakerClip !== 'speaking' && !stockClips.includes(speakerClip)) state.lastMotion.set(speakerId, speakerClip);

      const interview = /\b(interview|sit(?:ting)?|seated)\b/i.test(`${line.text ?? ''} ${hint.action ?? ''} ${scene.name ?? ''}`);
      if (interview && speakerClip === 'speaking') speakerClip = 'idle';
      performances[speakerId] = speakerClip;
      const gaze = validGaze(hint.gaze ?? perf.gaze?.[speakerId], present.length > 1 ? 'partner' : 'audience');
      const cue = {
        emotion: speakerEmotion,
        gaze,
        listening: 'attentive',
        footPlant: !movingAt(speakerId, scene, start, end),
        amplitude: round(clamp(0.9 + (intensity - 0.5) * 0.4, 0.75, 1.2), 2),
        tempo: round(clamp(0.95 + (energy - 1) * 0.3, 0.8, 1.2), 2),
      };
      // Hand target: explicit prop hint or a prop label/kind named in the line.
      const handProp = pickHandProp(line, hint, scene, speakerId, present);
      if (handProp) cue.handTarget = { prop: handProp, hand: 'right', window: [0.18, 0.78] };
      direction[speakerId] = cue;
      state.lastAction.set(speakerId, speakerAction);
      state.recentActions.push(speakerAction);
      if (state.recentActions.length > 8) state.recentActions.shift();
    } else if (silent) {
      // Silent action beat: either the named actor performs it or a present
      // actor reacts so the beat is visible without changing the dialogue.
      const actionText = `${hint.action ?? ''} ${hint.text ?? ''} ${line.text ?? ''}`.trim();
      const inferred = inferSilentAction(actionText);
      const explicit = validActingPreset(hint.gesture ?? hint.acting?.action, 'auto');
      const action = explicit !== 'auto' ? explicit : inferred ?? (['present', 'nod', 'think', 'concerned'][Math.floor(hash(ep.id, index, 'silent') * 4)]);
      let beatActorId = line.actorId != null && actorById.has(line.actorId) ? line.actorId : null;
      if (!beatActorId) {
        const candidates = present.filter(a => a.id !== speakerId);
        beatActorId = candidates[Math.floor(hash(ep.id, index, 'beat') * candidates.length)]?.id ?? present[0]?.id ?? null;
      }
      line.acting = { action, reaction: 'auto', intensity: round(clamp(0.6 * energy, 0.25, 1), 2) };
      if (beatActorId) {
        const actor = actorById.get(beatActorId);
        const mapped = ACTING_MOTION[action];
        const lastMotion = state.lastMotion.get(beatActorId);
        const clip = mapped && motionIds.has(mapped) && mapped !== lastMotion ? mapped : 'apose';
        performances[beatActorId] = clip;
        if (clip !== 'apose') state.lastMotion.set(beatActorId, clip);
        const baseline = actor.emotion ?? 'neutral';
        const emotion = validEmotion(hint.emotion ?? perf.emotions?.[beatActorId], baseline);
        const propId = pickHandProp(line, hint, scene, beatActorId, present);
        const cue = {
          emotion, gaze: propId ? 'listener' : (present.length > 1 ? 'partner' : 'audience'),
          listening: 'auto', footPlant: !movingAt(beatActorId, scene, start, end),
          amplitude: round(clamp(0.95 * energy, 0.6, 1.4), 2), tempo: round(clamp(0.95 * energy, 0.6, 1.4), 2),
        };
        if (propId) cue.handTarget = { prop: propId, hand: 'right', window: [0.15, 0.85] };
        direction[beatActorId] = cue;
      }
    }

    // ------ listeners ------
    const tone = speakerId ? line.acting?.action : (silent ? line.acting?.action : 'auto');
    for (const actor of present) {
      if (actor.id === speakerId) continue;
      const baseline = actor.emotion ?? 'neutral';
      const last = state.lastListener.get(actor.id);
      // Reaction beats: only clearly theatrical line tones earn a listener
      // gesture, and only some of the time, so the camera does not over-cut to
      // listeners and nobody gestures nonstop between lines.
      const salt = hash(ep.id, actor.id, index, 'listen');
      const strong = ['laugh', 'surprised', 'cheer', 'wave', 'shrug'].includes(tone);
      const reactAction = strong && salt < 0.42 ? tone : null;
      if (reactAction && ACTING_MOTION[reactAction] && motionIds.has(ACTING_MOTION[reactAction]) && ACTING_MOTION[reactAction] !== last) {
        performances[actor.id] = ACTING_MOTION[reactAction];
        state.lastListener.set(actor.id, ACTING_MOTION[reactAction]);
      } else if (performances[actor.id] === undefined) {
        const idle = salt > 0.78 && !movingAt(actor.id, scene, start, end) ? 'auto' : 'idle';
        // Walking placements read best with the walk stock clip.
        const clip = movingAt(actor.id, scene, start, end) && salt < 0.5 ? 'walk' : idle;
        performances[actor.id] = clip;
        state.lastListener.set(actor.id, clip);
      }
      const emotion = validEmotion(perf.emotions?.[actor.id], baseline);
      const listen = reactAction === 'laugh' || reactAction === 'cheer' ? 'smile'
        : reactAction === 'concerned' ? 'concern'
          : reactAction === 'skeptical' ? 'skeptical'
            : validListening(perf.listening?.[actor.id], LISTEN_FOR_EMOTION[emotion] ?? 'attentive');
      direction[actor.id] = {
        emotion,
        gaze: validGaze(perf.gaze?.[actor.id], 'speaker'),
        listening: listen,
        footPlant: !movingAt(actor.id, scene, start, end),
        ...(reactAction === 'laugh' ? { amplitude: 1.1, tempo: 1.05 } : {}),
      };
    }

    // Merge with any authored direction (authored fields win) and keep only
    // known actor ids.
    for (const [actorId, cue] of Object.entries(authoredDir)) {
      if (!actorById.has(actorId) || !cue || typeof cue !== 'object') continue;
      direction[actorId] = { ...(direction[actorId] ?? {}), ...cue };
    }
    if (Object.keys(direction).length) line.direction = direction;
    if (Object.keys(performances).length) line.performances = performances;
  });

  // Opt-in natural timing / subtitle metadata. Default applyPerformance keeps
  // speaker, text, duration, sceneId and silent flags unchanged.
  if (options.naturalTiming) {
    return attachNaturalTiming(ep, options.naturalTiming === true ? { voiceEnabled: false } : { voiceEnabled: false, ...options.naturalTiming });
  }

  return ep;
}

function lineAsTurn(line, index) {
  return {
    turnId: line.turnId ?? line.id ?? `line-${index + 1}`,
    id: line.id,
    text: line.text ?? '',
    speaker: line.actorId ?? line.speaker ?? null,
    actorId: line.actorId,
    emotion: line.emotion ?? line.acting?.emotion ?? line.direction?.[line.actorId]?.emotion,
    conversationalRhythm: line.conversationalRhythm ?? line.rhythm,
    kind: line.kind ?? (line.silent ? (line.action ? 'physical_action' : 'intentional_pause') : 'dialogue'),
    silent: line.silent === true,
    action: line.action,
    pauses: line.pauses,
    interruption: line.interruption,
    overlapSec: line.overlapSec,
    concurrentReactions: line.concurrentReactions,
    concurrentAction: line.concurrentAction,
    establishingBeat: line.establishingBeat,
    heldExpressionSec: line.heldExpressionSec,
    reactionDelaySec: line.reactionDelaySec,
    offScreen: line.offScreen === true,
    visualPunchlineHoldSec: line.visualPunchlineHoldSec,
    comedic_beat: line.comedic_beat,
    scene_transition: line.scene_transition,
    listening_reaction: line.listening_reaction,
    physical_action: line.physical_action,
    audioAlignmentSlot: line.audioAlignmentSlot,
    actualAudioDurationMs: line.actualAudioDurationMs,
    duration: line.duration,
    emphasis: line.emphasis,
  };
}

// Attach natural timing estimates and independent subtitle cues without
// rewriting authored dialogue. Durations stay as authored unless
// options.applyEstimatedDurations is true.
export function attachNaturalTiming(episode, options = {}) {
  const ep = structuredClone(episode);
  if (!ep || !Array.isArray(ep.lines)) return ep;
  const voiceEnabled = options.voiceEnabled === true;
  const pace = options.paceProfile ?? options.pace ?? 'natural_conversation';
  const subtitleOptions = options.subtitles && typeof options.subtitles === 'object' ? options.subtitles : options;
  ep.lines.forEach((line, index) => {
    const turn = lineAsTurn(line, index);
    const timing = estimateTurnTiming(turn, { paceProfile: pace, voiceEnabled, index });
    line.performanceTiming = timing;
    line.audioAlignmentSlot = timing.audioAlignmentSlot;
    if (timing.cameraCutHint) line.cameraCutHint = timing.cameraCutHint;
    if (!line.silent && String(line.text ?? '').length) {
      const segmented = segmentTurnIntoSubtitleCues({
        ...turn,
        startSec: 0,
        durationSec: Number.isFinite(line.duration) ? line.duration : timing.durationSec,
      }, subtitleOptions);
      line.subtitleCues = segmented.cues;
    } else {
      line.subtitleCues = [];
    }
    if (options.applyEstimatedDurations === true && Number.isFinite(timing.durationSec)) {
      line.duration = timing.durationSec;
    }
  });
  if (options.timeline === true) {
    ep.performanceTimeline = buildSceneTimeline({
      id: ep.id,
      turns: ep.lines.map((line, index) => lineAsTurn(line, index)),
    }, { paceProfile: pace, voiceEnabled });
  }
  return ep;
}

// Plan natural timing for an episode or scene. Pure helper; does not enable speech.
export function planNaturalPerformance(episodeOrScene, options = {}) {
  const source = episodeOrScene && typeof episodeOrScene === 'object' ? episodeOrScene : {};
  if (Array.isArray(source.lines) && !Array.isArray(source.turns)) {
    return planScenePerformance({
      id: source.id,
      turns: source.lines.map((line, index) => lineAsTurn(line, index)),
    }, { voiceEnabled: false, ...options });
  }
  return planScenePerformance(source, { voiceEnabled: false, ...options });
}
