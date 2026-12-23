// Pure, deterministic performance direction layer shared by the validator,
// choreography compiler and the browser/headless rig renderer. Nothing here
// touches the DOM or a canvas: every value is a closed-form function of time and
// a numeric seed so seeking and repeated renders are bit-for-bit repeatable.

export const emotions = Object.freeze([
  'neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy',
  'confident', 'exhausted', 'angry', 'excited',
]);

export const listeningStyles = Object.freeze([
  'auto', 'attentive', 'nod', 'smile', 'concern', 'skeptical', 'none',
]);

export const gazeTargets = Object.freeze(['auto', 'audience', 'camera', 'speaker', 'listener', 'partner', 'none']);

// Vector channels stored as [dx, dy]; head_angle is the only scalar channel.
export const vectorChannels = Object.freeze(['left_wrist', 'right_wrist', 'left_ankle', 'right_ankle', 'torso', 'head']);
export const scalarChannels = Object.freeze(['head_angle']);
export const channels = Object.freeze([...vectorChannels, ...scalarChannels]);

// Masks can name a single channel or one of these limb/body groups.
export const maskGroups = Object.freeze({
  all: channels,
  upper: ['left_wrist', 'right_wrist', 'torso', 'head', 'head_angle'],
  lower: ['left_ankle', 'right_ankle'],
  arms: ['left_wrist', 'right_wrist'],
  left_arm: ['left_wrist'],
  right_arm: ['right_wrist'],
  legs: ['left_ankle', 'right_ankle'],
  core: ['torso', 'head', 'head_angle'],
  face: ['head', 'head_angle'],
});

// Personality multipliers. `amplitude`/`tempo` scale authored gestures;
// `breath*`, `sway*`, `blink*`, `nod`, `tilt`, `lean`, `spread` shape the
// always-on layer; `signature` selects a distinctive fidget/posture motif.
export const emotionPresets = Object.freeze({
  neutral: Object.freeze({
    label: 'Neutral', description: 'Relaxed baseline breathing, sway and attentive listening.',
    amplitude: 1, tempo: 1, breathRate: 0.26, breathAmp: 1, swayAmp: 1, swayRate: 0.105,
    blinkRate: 1, nod: 1, tilt: 0, listen: 'attentive', signature: 'none', bounce: 0, spread: 0, lift: 0,
  }),
  warm: Object.freeze({
    label: 'Warm', description: 'Slower breath, open posture, encouraging nods and a friendly head tilt.',
    amplitude: 0.95, tempo: 0.92, breathRate: 0.22, breathAmp: 1.1, swayAmp: 1.15, swayRate: 0.085,
    blinkRate: 0.9, nod: 1.3, tilt: 5, listen: 'smile', signature: 'open', bounce: 0.12, spread: 9, lift: 2,
  }),
  impatient: Object.freeze({
    label: 'Impatient', description: 'Fast tempo, foot tap, wrist-check flicks and minimal listening patience.',
    amplitude: 1.05, tempo: 1.35, breathRate: 0.34, breathAmp: 0.9, swayAmp: 1.2, swayRate: 0.18,
    blinkRate: 1.15, nod: 0.25, tilt: -3, listen: 'impatient', signature: 'impatient', bounce: 0.1, spread: 3, lift: 0,
  }),
  nervous: Object.freeze({
    label: 'Nervous', description: 'Quick shallow breaths, frequent blinks, tucked fidgeting hands and darting gaze.',
    amplitude: 0.72, tempo: 1.2, breathRate: 0.5, breathAmp: 1.3, swayAmp: 0.55, swayRate: 0.23,
    blinkRate: 1.9, nod: 0.9, tilt: -4, listen: 'attentive', signature: 'nervous', bounce: 0.06, spread: -16, lift: -3,
  }),
  deadpan: Object.freeze({
    label: 'Deadpan', description: 'Flat posture, slow steady gaze, rare blinks and almost no gesturing.',
    amplitude: 0.32, tempo: 0.8, breathRate: 0.18, breathAmp: 0.55, swayAmp: 0.25, swayRate: 0.06,
    blinkRate: 0.5, nod: 0, tilt: 0, listen: 'none', signature: 'deadpan', bounce: 0, spread: 0, lift: 0,
  }),
  triumphant: Object.freeze({
    label: 'Triumphant', description: 'Chest up, wide stance, buoyant bounce and big, slow, confident gestures.',
    amplitude: 1.25, tempo: 0.95, breathRate: 0.28, breathAmp: 1.15, swayAmp: 0.9, swayRate: 0.13,
    blinkRate: 0.9, nod: 0.9, tilt: 2, listen: 'smile', signature: 'bounce', bounce: 0.55, spread: 15, lift: 5,
  }),
  suspicious: Object.freeze({
    label: 'Suspicious', description: 'Leaning back, sidelong head sweeps, narrow tilt and slow guarded gestures.',
    amplitude: 0.85, tempo: 0.85, breathRate: 0.23, breathAmp: 0.85, swayAmp: 0.5, swayRate: 0.08,
    blinkRate: 0.75, nod: 0.15, tilt: -9, listen: 'skeptical', signature: 'sweep', bounce: 0, spread: -3, lift: -2,
  }),
  shy: Object.freeze({
    label: 'Shy', description: 'Small inward posture, timid nod, frequent blinks and a soft leaning tilt.',
    amplitude: 0.62, tempo: 1.05, breathRate: 0.3, breathAmp: 0.85, swayAmp: 0.45, swayRate: 0.12,
    blinkRate: 1.45, nod: 1.05, tilt: 7, listen: 'nod', signature: 'shy', bounce: 0, spread: -20, lift: -4,
  }),
  confident: Object.freeze({
    label: 'Confident', description: 'Stable stance, deliberate gestures, direct eye contact and an open posture.',
    amplitude: 1.12, tempo: 0.9, breathRate: 0.22, breathAmp: 0.95, swayAmp: 0.55, swayRate: 0.08,
    blinkRate: 0.75, nod: 0.7, tilt: 1, listen: 'attentive', signature: 'confident', bounce: 0.04, spread: 14, lift: 4,
  }),
  exhausted: Object.freeze({
    label: 'Exhausted', description: 'Lowered shoulders, slumped posture, slower reactions and reduced gesture amplitude.',
    amplitude: 0.48, tempo: 0.68, breathRate: 0.16, breathAmp: 1.25, swayAmp: 0.7, swayRate: 0.07,
    blinkRate: 0.7, nod: 0.45, tilt: 4, listen: 'attentive', signature: 'exhausted', bounce: 0, spread: -6, lift: -8,
  }),
  angry: Object.freeze({
    label: 'Angry', description: 'Tense posture, sharper gestures, forward lean and locked attention.',
    amplitude: 1.28, tempo: 1.28, breathRate: 0.4, breathAmp: 1.05, swayAmp: 0.4, swayRate: 0.16,
    blinkRate: 0.65, nod: 0.2, tilt: -2, listen: 'skeptical', signature: 'angry', bounce: 0.08, spread: 6, lift: 1,
  }),
  excited: Object.freeze({
    label: 'Excited', description: 'Bright bounce, quicker reactions, open gestures and eager listening.',
    amplitude: 1.22, tempo: 1.22, breathRate: 0.38, breathAmp: 1.2, swayAmp: 1.05, swayRate: 0.16,
    blinkRate: 1.2, nod: 1.35, tilt: 3, listen: 'smile', signature: 'excited', bounce: 0.42, spread: 12, lift: 4,
  }),
});

// Resting-pose vocabulary. Values are canonical rig pixels before unit scaling.
// Per-actor seeds flip weight side and phase so two neutrals never share a stance.
export const restProfiles = Object.freeze({
  // armRelax pulls wrists inward from the baked A-pose toward a natural hang.
  neutral: Object.freeze({ shoulderDrop: 22, armRelax: 78, weightShift: 11, slump: 2, restTilt: 1.4, reactionLag: 0.08, gazeLock: 0.72, glanceAway: 0.1 }),
  warm: Object.freeze({ shoulderDrop: 18, armRelax: 70, weightShift: 10, slump: 0, restTilt: 3.2, reactionLag: 0.07, gazeLock: 0.8, glanceAway: 0.06 }),
  impatient: Object.freeze({ shoulderDrop: 16, armRelax: 74, weightShift: 8, slump: 1, restTilt: -2.4, reactionLag: 0.04, gazeLock: 0.45, glanceAway: 0.28 }),
  nervous: Object.freeze({ shoulderDrop: 14, armRelax: 108, weightShift: 7, slump: 6, restTilt: -2.8, reactionLag: 0.05, gazeLock: 0.32, glanceAway: 0.48 }),
  deadpan: Object.freeze({ shoulderDrop: 18, armRelax: 82, weightShift: 5, slump: 1, restTilt: 0.2, reactionLag: 0.12, gazeLock: 0.55, glanceAway: 0.04 }),
  triumphant: Object.freeze({ shoulderDrop: 10, armRelax: 52, weightShift: 12, slump: -4, restTilt: 1.6, reactionLag: 0.06, gazeLock: 0.78, glanceAway: 0.05 }),
  suspicious: Object.freeze({ shoulderDrop: 18, armRelax: 92, weightShift: 8, slump: 2, restTilt: -6, reactionLag: 0.1, gazeLock: 0.6, glanceAway: 0.22 }),
  shy: Object.freeze({ shoulderDrop: 26, armRelax: 112, weightShift: 8, slump: 7, restTilt: 5.5, reactionLag: 0.14, gazeLock: 0.4, glanceAway: 0.34 }),
  confident: Object.freeze({ shoulderDrop: 12, armRelax: 54, weightShift: 9, slump: -3.5, restTilt: 0.6, reactionLag: 0.05, gazeLock: 0.96, glanceAway: 0.02 }),
  exhausted: Object.freeze({ shoulderDrop: 38, armRelax: 96, weightShift: 14, slump: 14, restTilt: 3.8, reactionLag: 0.3, gazeLock: 0.48, glanceAway: 0.14 }),
  angry: Object.freeze({ shoulderDrop: 8, armRelax: 64, weightShift: 5, slump: -3, restTilt: -1.4, reactionLag: 0.03, gazeLock: 0.94, glanceAway: 0.03 }),
  excited: Object.freeze({ shoulderDrop: 12, armRelax: 58, weightShift: 10, slump: -3, restTilt: 2.2, reactionLag: 0.04, gazeLock: 0.82, glanceAway: 0.08 }),
});

export function restProfile(name = 'neutral') {
  return own(restProfiles, name) ? restProfiles[name] : restProfiles.neutral;
}

const own = (object, key) => Object.hasOwn(object, key);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function check(ok, message) { if (!ok) throw new Error('Performance: ' + message); }
function finite(value, min, max, label) {
  check(typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max, `${label} must be ${min} to ${max}`);
  return value;
}
const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,127}$/.test(value) &&
  !value.includes('..') && !own(Object.prototype, value);

export function emotionPreset(name = 'neutral') {
  return own(emotionPresets, name) ? emotionPresets[name] : emotionPresets.neutral;
}

export function normalizeEmotion(value) {
  if (value === undefined) return undefined;
  check(typeof value === 'string' && own(emotionPresets, value), 'unknown emotion preset');
  return value;
}

export function normalizeGaze(value) {
  if (value === undefined) return undefined;
  check(typeof value === 'string' && (gazeTargets.includes(value) || safeId(value)), 'invalid gaze target');
  return value;
}

export function normalizeListening(value) {
  if (value === undefined) return undefined;
  check(typeof value === 'string' && listeningStyles.includes(value), 'invalid listening style');
  return value;
}

// Returns a flat list of channel names for any channel/group mask input.
export function expandMask(mask) {
  const list = typeof mask === 'string' ? [mask] : mask;
  const out = new Set();
  for (const name of list ?? channels) {
    if (own(maskGroups, name)) for (const channel of maskGroups[name]) out.add(channel);
    else if (channels.includes(name)) out.add(name);
  }
  return [...out];
}

export function normalizeMask(value) {
  if (value === undefined) return undefined;
  const list = typeof value === 'string' ? [value] : value;
  check(Array.isArray(list) && list.length > 0 && list.length <= 12, 'mask must name channels or limb groups');
  return list.map(name => {
    check(typeof name === 'string' && (own(maskGroups, name) || channels.includes(name)), `unknown mask ${String(name)}`);
    return name;
  });
}

export function normalizeHandTarget(value) {
  if (value === undefined) return undefined;
  check(isObject(value), 'handTarget must be an object');
  const out = {};
  const keys = Object.keys(value);
  check(keys.length > 0, 'handTarget is empty');
  if (value.actor !== undefined || value.mutual !== undefined) {
    check(safeId(value.actor), 'handTarget.actor must be an actor ID');
    out.actor = value.actor;
    if (value.mutual !== undefined) { check(typeof value.mutual === 'boolean', 'handTarget.mutual must be boolean'); out.mutual = value.mutual; }
  } else if (value.prop !== undefined) {
    check(safeId(value.prop), 'handTarget.prop must be a prop ID');
    out.prop = value.prop;
  } else if (value.x !== undefined || value.y !== undefined) {
    out.x = finite(value.x, -4000, 4000, 'handTarget.x');
    out.y = finite(value.y, -4000, 4000, 'handTarget.y');
  } else check(false, 'handTarget needs actor, prop or stage x/y');
  if (value.hand !== undefined) {
    check(value.hand === 'left' || value.hand === 'right' || value.hand === 'both', 'handTarget.hand must be left, right or both');
    out.hand = value.hand;
  }
  if (value.offset !== undefined) {
    check(Array.isArray(value.offset) && value.offset.length === 2, 'handTarget.offset must be [x, y]');
    out.offset = [finite(value.offset[0], -2000, 2000, 'handTarget.offset x'), finite(value.offset[1], -2000, 2000, 'handTarget.offset y')];
  }
  if (value.window !== undefined) {
    check(Array.isArray(value.window) && value.window.length === 2, 'handTarget.window must be [from, to]');
    const from = finite(value.window[0], 0, 1, 'handTarget.window from'), to = finite(value.window[1], 0, 1, 'handTarget.window to');
    check(to > from, 'handTarget.window must increase');
    out.window = [from, to];
  }
  if (value.anchor !== undefined) {
    // Local stage-space hand mark used to derive a shared mutual contact point
    // before facing flips and placement scale are applied.
    check(Array.isArray(value.anchor) && value.anchor.length === 2, 'handTarget.anchor must be [x, y]');
    out.anchor = [finite(value.anchor[0], -2000, 2000, 'handTarget.anchor x'), finite(value.anchor[1], -2000, 2000, 'handTarget.anchor y')];
  }
  const allowed = new Set(['actor', 'prop', 'x', 'y', 'hand', 'offset', 'mutual', 'window', 'anchor']);
  for (const key of keys) check(allowed.has(key), `unknown handTarget field ${key}`);
  return out;
}

// Optional direction fields shared by line.acting, line.direction[actorId],
// stage actors and motion clips. Only supplied keys are emitted so existing
// normalized objects keep their historical deep-equal shape.
export function normalizeDirection(value) {
  if (value === undefined) return undefined;
  check(isObject(value), 'direction must be an object');
  const clean = {};
  for (const key of Object.keys(value)) {
    switch (key) {
      case 'emotion': clean.emotion = normalizeEmotion(value.emotion); break;
      case 'gaze': clean.gaze = normalizeGaze(value.gaze); break;
      case 'listening': clean.listening = normalizeListening(value.listening); break;
      case 'footPlant': check(typeof value.footPlant === 'boolean', 'footPlant must be boolean'); clean.footPlant = value.footPlant; break;
      case 'handTarget': clean.handTarget = normalizeHandTarget(value.handTarget); break;
      case 'blend': clean.blend = finite(value.blend, 0, 2, 'blend'); break;
      case 'mask': clean.mask = normalizeMask(value.mask); break;
      case 'amplitude': clean.amplitude = finite(value.amplitude, 0.25, 2, 'amplitude'); break;
      case 'tempo': clean.tempo = finite(value.tempo, 0.4, 2, 'tempo'); break;
      default: check(false, `unknown field ${key}`);
    }
  }
  return clean;
}

// ---- deterministic math helpers -------------------------------------------

const TAU = Math.PI * 2;
export const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export const smoothstep = (a, b, x) => {
  const u = clamp((x - a) / (b - a || 1e-9), 0, 1);
  return u * u * (3 - 2 * u);
};
// Smooth 0→1→0 pulse over a window of `width` seconds.
export const pulse = (t, at, width) => {
  const u = (t - at) / width;
  if (u <= 0 || u >= 1) return 0;
  return Math.sin(Math.PI * u) ** 2;
};
export function fraction(x) { return x - Math.floor(x); }
export function hash01(seed, salt = 0) {
  let h = (2166136261 ^ Math.imul((Math.floor(seed * 1e9) | 0) + 0x9e3779b9, 2654435761)) >>> 0;
  h = Math.imul(h ^ (salt + 0x85ebca6b), 0xc2b2ae35) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
// Stable numeric seed from strings/numbers (actors, line IDs).
export function seedOf(...parts) {
  let h = 2166136261;
  for (const part of parts) {
    const text = String(part);
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 0x1f; h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// Deterministic blink schedule: one closed-form blink per period plus an
// occasional double blink. Rate < 1 means longer, sparser blinks.
export function blinkAt(t, seed = 0, rate = 1) {
  if (!(t >= 0)) return false;
  const period = 3.1 / clamp(rate, 0.2, 4);
  const phase = hash01(seed, 11) * period;
  const k = Math.floor((t + phase) / period);
  const base = k * period - phase;
  const r1 = hash01(seed, k * 2 + 3), r2 = hash01(seed, k * 2 + 4);
  const at = base + period * (0.2 + 0.52 * r1);
  if (t >= at && t < at + 0.13) return true;
  if (r2 < 0.22 && t >= at + 0.24 && t < at + 0.24 + 0.11) return true;
  return false;
}

export function breathAt(t, seed = 0, preset = emotionPresets.neutral) {
  const period = 1 / clamp(preset.breathRate, 0.05, 2);
  const phase = (t / period + hash01(seed, 5)) * TAU;
  return { lift: 0.5 - 0.5 * Math.cos(phase), phase, period };
}

export function swayAt(t, seed = 0, preset = emotionPresets.neutral) {
  const rate = clamp(preset.swayRate, 0.01, 1);
  const a = Math.sin(TAU * rate * t + hash01(seed, 7) * TAU);
  const b = Math.sin(TAU * rate * 1.73 * t + 1.3 + hash01(seed, 9) * TAU);
  return { a, b, mix: 0.78 * a + 0.22 * b };
}

// Rhythmic beats for speech-layer overlap: one closed-form event list per line.
export function speechBeats({ text = '', duration = 3, seed = 0, tempo = 1 } = {}) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  if (!words) return [];
  const count = clamp(Math.round(words / 2.2), 1, 5);
  const beats = [];
  const span = Math.max(0.25, duration * 0.74);
  for (let i = 0; i < count; i++) {
    const jitter = (hash01(seed, 100 + i) - 0.5) * 0.12;
    const at = duration * 0.12 + span * ((i + 0.5) / count + jitter) / tempo;
    beats.push({ at: clamp(at, 0.08, Math.max(0.1, duration - 0.2)), side: hash01(seed, 200 + i) < 0.68 ? 'right' : 'left',
      power: 0.7 + 0.5 * hash01(seed, 300 + i) });
  }
  return beats;
}

// Listening reaction: style-specific head/torso vocabulary driven by closed-
// form nod/tilt events. `intensity` is 0..~1.5 from the preset and cues.
export function listenAt(t, { duration = 3, seed = 0, style = 'attentive', intensity = 1, text = '', lag = 0 } = {}) {
  const out = { head_angle: 0, head: [0, 0], torso: [0, 0], left_wrist: [0, 0], right_wrist: [0, 0], nod: 0, tilt: 0 };
  if (!style || style === 'none' || !(t >= 0) || t > duration + 0.5) return out;
  t = Math.max(0, t - Math.max(0, lag));
  const question = /\?\s*$/.test(String(text));
  const exclaim = /!\s*$/.test(String(text));
  const jitter = hash01(seed, 41);
  // Two staggered nods; emphatic lines nod earlier and stronger.
  const nodAt = i => duration * (i === 0 ? 0.26 + jitter * 0.08 : 0.6 + jitter * 0.06);
  const nodAmp = { attentive: 1, nod: 1.65, smile: 0.75, concern: 0.55, skeptical: 0.15, impatient: 0 }[style] ?? 1;
  let nod = 0;
  if (nodAmp > 0) {
    for (let i = 0; i < 2; i++) {
      const at = nodAt(i) + (exclaim ? (i ? -0.12 : -0.08) : 0);
      const p = pulse(t, at, 0.52);
      // Nod = head dips (down = +y) and pitches slightly while returning.
      nod += p * nodAmp;
      out.head[1] += 11 * p * nodAmp;
      out.head_angle += 5.5 * p * nodAmp * Math.cos((t - at) / 0.52 * Math.PI * 2 - 0.4);
      out.torso[1] += 2.0 * p * nodAmp;
    }
  }
  const tiltBias = { attentive: 1.4, nod: 0.5, smile: 6.5, concern: -6.5, skeptical: -10.5, impatient: -2, none: 0 }[style] ?? 1.5;
  const rise = smoothstep(0.05, 0.45, t);
  const tilt = tiltBias * (0.82 + 0.18 * Math.sin(TAU * 0.13 * t + seed * 6)) * rise;
  out.head_angle += tilt;
  out.tilt = tilt;
  // Subtle continuous listening micro-motion so a listener never reads as a frozen still.
  out.head_angle += 2.2 * Math.sin(TAU * 0.9 * t + seed * 4) * rise;
  out.torso[0] += 1.4 * Math.sin(TAU * 0.45 * t + seed * 3) * rise;
  // Body attitude per style.
  if (style === 'smile') {
    const bounce = 0.5 + 0.5 * Math.sin(TAU * (0.55 * t + jitter));
    out.torso[1] -= 2.2 * bounce * rise;
    out.left_wrist[1] -= 3.0 * rise; out.right_wrist[1] -= 3.0 * rise;
    out.left_wrist[0] -= 3.5 * rise; out.right_wrist[0] += 3.5 * rise;
  } else if (style === 'concern') {
    out.torso[1] += 2.2 * rise; out.head[1] -= 2.0 * rise;
    out.left_wrist[0] += 5 * rise; out.right_wrist[0] -= 5 * rise;
  } else if (style === 'skeptical') {
    // Lean away, chin up, slow dismissive head shake.
    out.head_angle += 2.6 * Math.sin(TAU * 0.9 * t + jitter * 5) * pulse(t, duration * 0.52, 0.9);
    out.head[1] -= 3.2 * rise;
    out.torso[0] += 4.0 * rise;
    out.torso[1] += 1.2 * rise;
  } else if (style === 'impatient') {
    // Looks away, taps toes (handled by signature layer), sharp short exhale.
    const sigh = pulse(t, duration * 0.48, 0.8);
    out.torso[1] += 3.5 * sigh;
    out.head_angle += 4.5 * smoothstep(0.2, 0.5, t) - 2.0 * pulse(t, duration * 0.8, 0.5);
  } else if (style === 'attentive') {
    if (question) out.head_angle += 3.5 * smoothstep(0.15, 0.5, t) * (1 - smoothstep(0.72, 0.95, t));
    out.head[0] += 1.2 * Math.sin(TAU * 0.21 * t + seed * 9);
  }
  if (question && (style === 'nod' || style === 'smile')) out.head_angle += 3.0 * rise;
  out.nod = nod;
  return out;
}

// Personality signature motifs layered on top of gestures and listening.
export function signatureAt(t, { seed = 0, em = emotionPresets.neutral } = {}) {
  const layer = { head_angle: 0, head: [0, 0], torso: [0, 0], left_wrist: [0, 0], right_wrist: [0, 0], left_ankle: [0, 0], right_ankle: [0, 0] };
  const phase = hash01(seed, 61);
  switch (em.signature) {
    case 'impatient': {
      // Toe tap every ~0.42 s plus a periodic wrist-check flick and glance.
      const tapPhase = fraction(t / 0.42 + phase);
      const tap = Math.sin(Math.PI * tapPhase) ** 2;
      layer.left_ankle[1] -= 13 * tap * (tapPhase < 0.5 ? 1 : 0);
      const cycle = fraction(t / 2.4 + phase);
      const flick = pulse(cycle, 0.08, 0.42) * 1;
      layer.right_wrist[0] += -24 * flick; layer.right_wrist[1] += -58 * flick;
      layer.right_wrist[0] += 3 * Math.sin(TAU * t / 0.42) * flick;
      layer.head_angle += -9 * flick + 2.0 * Math.sin(TAU * 0.34 * t + phase * 5);
      layer.head[1] += 4 * flick;
      break;
    }
    case 'nervous': {
      // Tucked, jittery hands and a tight shoulder shiver.
      const f = Math.sin(TAU * 3.1 * t + phase * 9), g = Math.sin(TAU * 2.7 * t + 1.7 + phase * 5);
      layer.left_wrist[0] += 24 + 5 * f; layer.left_wrist[1] += -30 + 4 * g;
      layer.right_wrist[0] += -24 + 5 * g; layer.right_wrist[1] += -30 + 4 * f;
      layer.torso[1] += 1.5 * Math.sin(TAU * 3.1 * t + phase);
      layer.head_angle += 1.8 * Math.sin(TAU * 1.9 * t + phase * 7);
      break;
    }
    case 'bounce': {
      // Buoyant heel bounce with chest held high and arms slightly lifted.
      const b = Math.abs(Math.sin(TAU * 1.45 * t + phase * 6));
      layer.torso[1] -= 7.5 * b;
      layer.head[1] -= 1.5 * b;
      layer.right_wrist[0] += 4 * b; layer.right_wrist[1] -= 11 * b;
      layer.left_wrist[0] -= 4 * b; layer.left_wrist[1] -= 11 * b;
      layer.head_angle += 1.4 * Math.sin(TAU * 0.72 * t + phase * 4);
      break;
    }
    case 'sweep': {
      // Sidelong surveillance sweep, guarded chin.
      const sweep = Math.sin(TAU * 0.24 * t + phase * 5) + 0.35 * Math.sin(TAU * 0.61 * t + phase * 3);
      layer.head_angle += 8.5 * sweep;
      layer.head[0] += 4.5 * sweep;
      layer.torso[0] += 2.0 * sweep;
      break;
    }
    case 'shy': {
      const rock = Math.sin(TAU * 0.33 * t + phase * 4);
      layer.torso[0] += 2.8 * rock;
      layer.right_wrist[0] += -13; layer.left_wrist[0] += 13;
      layer.right_wrist[1] += -6 + 2 * rock; layer.left_wrist[1] += -6 - 2 * rock;
      layer.head_angle += 2.5 * Math.sin(TAU * 0.2 * t + phase * 6);
      break;
    }
    case 'open': {
      const open = 0.5 + 0.5 * Math.sin(TAU * 0.17 * t + phase * 5);
      layer.left_wrist[0] -= 13 * open; layer.right_wrist[0] += 13 * open;
      layer.left_wrist[1] -= 7 * open; layer.right_wrist[1] -= 7 * open;
      layer.head_angle += 1.8 * Math.sin(TAU * 0.19 * t + phase * 3);
      break;
    }
    case 'confident': {
      const settle = 0.5 + 0.5 * Math.sin(TAU * 0.11 * t + phase * 4);
      layer.torso[1] -= 3.2;
      layer.left_wrist[0] -= 16 + 3 * settle; layer.right_wrist[0] += 16 + 3 * settle;
      layer.left_wrist[1] += 4; layer.right_wrist[1] += 5;
      layer.head_angle += 0.8 * Math.sin(TAU * 0.12 * t + phase * 3);
      break;
    }
    case 'exhausted': {
      const sag = 0.55 + 0.45 * Math.sin(TAU * 0.09 * t + phase * 5);
      layer.torso[1] += 8.5 * sag;
      layer.head[1] += 5.5 * sag;
      layer.left_wrist[1] += 14 * sag; layer.right_wrist[1] += 16 * sag;
      layer.left_wrist[0] += 6; layer.right_wrist[0] -= 5;
      layer.head_angle += 3.4 * sag;
      break;
    }
    case 'angry': {
      const pulseBeat = 0.5 + 0.5 * Math.sin(TAU * 0.55 * t + phase * 6);
      layer.torso[0] += 5.5; layer.torso[1] -= 1.5;
      layer.head[0] += 2.4;
      layer.left_wrist[0] += 8; layer.right_wrist[0] -= 8;
      layer.left_wrist[1] -= 10 + 6 * pulseBeat; layer.right_wrist[1] -= 12 + 7 * pulseBeat;
      layer.head_angle += -2.2 + 1.1 * Math.sin(TAU * 0.7 * t + phase * 4);
      break;
    }
    case 'excited': {
      const hop = Math.abs(Math.sin(TAU * 1.7 * t + phase * 5));
      layer.torso[1] -= 6.5 * hop;
      layer.head[1] -= 1.8 * hop;
      layer.left_wrist[0] -= 10 * hop; layer.right_wrist[0] += 10 * hop;
      layer.left_wrist[1] -= 14 * hop; layer.right_wrist[1] -= 14 * hop;
      layer.head_angle += 2.2 * Math.sin(TAU * 0.85 * t + phase * 3);
      break;
    }
    case 'deadpan': {
      layer.left_wrist[1] += 3; layer.right_wrist[1] += 4;
      layer.head_angle += 0.4 * Math.sin(TAU * 0.08 * t + phase * 2);
      break;
    }
    default: break;
  }
  return layer;
}

// Compose additive layers honouring per-layer channel masks and weights.
export function composeLayers(layers = []) {
  const out = {};
  for (const channel of vectorChannels) out[channel] = [0, 0];
  for (const channel of scalarChannels) out[channel] = 0;
  for (const layer of layers) {
    if (!layer || layer.weight === 0) continue;
    const weight = layer.weight ?? 1;
    const allowed = expandMask(layer.mask);
    for (const channel of allowed) {
      const value = layer.offsets?.[channel];
      if (value === undefined) continue;
      if (Array.isArray(out[channel])) {
        out[channel][0] += (value[0] ?? 0) * weight;
        out[channel][1] += (value[1] ?? 0) * weight;
      } else out[channel] += value * weight;
    }
  }
  return out;
}

// Build the ordered procedural layer stack for one actor on one line.
// All lengths are in canonical rig pixels (1774-unit tall rig) times `unit`.
export function performanceLayers({
  t = 0, duration = 3, text = '', seed = 0, emotion = 'neutral', listening = 'auto',
  talking = false, speakerActive = false, unit = 1, ampScale = 1, intensity = 1,
} = {}) {
  const em = emotionPreset(emotion);
  const rest = restingPose(t, seed, emotion in emotionPresets ? emotion : 'neutral');
  const layers = [];
  const calib = unit * ampScale * (0.55 + 0.45 * intensity);
  // 0. Relaxed resting pose: never the identical A-pose hang. Weight sits on
  // one hip, arms drop, and neighbouring actors use opposite supporting legs.
  layers.push({ name: 'rest', mask: channels, offsets: {
    torso: [rest.torso[0] * calib, rest.torso[1] * calib],
    head: [rest.head[0] * calib, rest.head[1] * calib],
    head_angle: rest.head_angle * calib,
    left_wrist: [rest.left_wrist[0] * calib, rest.left_wrist[1] * calib],
    right_wrist: [rest.right_wrist[0] * calib, rest.right_wrist[1] * calib],
    left_ankle: [rest.left_ankle[0] * calib, rest.left_ankle[1] * calib],
    right_ankle: [rest.right_ankle[0] * calib, rest.right_ankle[1] * calib],
  } });
  // 1. Breathing: upper body lifts on the inhale; shoulders and head follow.
  const breath = breathAt(t, seed, em);
  const lift = 7.5 * em.breathAmp * breath.lift * calib;
  layers.push({ name: 'breath', mask: 'upper', offsets: {
    torso: [0, -lift], head: [0, -0.3 * lift], head_angle: 0.5 * Math.sin(breath.phase + 0.6) * calib,
    left_wrist: [-0.18 * lift, -0.28 * lift], right_wrist: [0.18 * lift, -0.28 * lift],
  } });
  // 2. Weight shift / sway: slow lateral drift with a small head counter-tilt.
  const sway = swayAt(t, seed, em);
  const shift = 8.5 * em.swayAmp * sway.mix * calib;
  layers.push({ name: 'sway', mask: 'upper', offsets: {
    torso: [shift, 0.6 * Math.abs(shift)], head_angle: 1.5 * sway.b * calib, head: [1.2 * sway.a, 0],
  } });
  // 3. Posture: static (but gently alive) stance per personality.
  const alive = 0.8 + 0.2 * Math.sin(TAU * 0.14 * t + hash01(seed, 13) * TAU);
  const spread = em.spread * calib * alive;
  layers.push({ name: 'posture', mask: 'upper', offsets: {
    torso: [0, -em.lift * 0.9 * calib * alive], head_angle: em.tilt * 0.75 * calib * alive,
    left_wrist: [-spread, -Math.max(0, em.lift) * 0.3 * calib], right_wrist: [spread, -Math.max(0, em.lift) * 0.3 * calib],
  } });
  // 4. Listening reactions for non-speakers while someone holds the floor.
  let style = null, listen;
  if (speakerActive && !talking) {
    style = listening && listening !== 'auto' ? listening : em.listen;
    if (em.signature === 'impatient' && (!listening || listening === 'auto')) {
      // Still impatient while listening, but not when an explicit style was asked for.
      style = em.listen;
    }
    const result = listenAt(t, { duration, seed, style, intensity: em.nod * (0.7 + 0.3 * intensity), text, lag: rest.reactionLag });
    listen = result;
    if (style !== 'none') layers.push({ name: 'listen', mask: 'upper', weight: calib, offsets: {
      head_angle: result.head_angle, head: result.head, torso: result.torso, left_wrist: result.left_wrist, right_wrist: result.right_wrist,
    } });
  }
  // 5. Speech beats: small additive hand/head accents that overlap gestures.
  if (talking) {
    const beats = speechBeats({ text, duration, seed, tempo: em.tempo });
    const beat = { left_wrist: [0, 0], right_wrist: [0, 0], head_angle: 0, head: [0, 0] };
    beats.forEach((b, i) => {
      const p = pulse(t, b.at - 0.12, 0.46) * b.power * calib * 0.95;
      const hand = b.side;
      beat[hand + '_wrist'][0] += (hand === 'right' ? -10 : 10) * p;
      beat[hand + '_wrist'][1] += -17 * p;
      if (i % 2 === 1) beat.head_angle += (i % 4 === 1 ? 1 : -1) * 2.1 * p;
      beat.head[1] += -1.6 * p;
    });
    if (beats.length) layers.push({ name: 'speech', mask: ['left_wrist', 'right_wrist', 'head', 'head_angle'], offsets: beat });
  }
  // 6. Personality signature motif (toe taps, fidgets, bounce, sweep, ...).
  const signature = signatureAt(t, { seed, em });
  const hasSignature = Object.values(signature).some(value => Array.isArray(value) ? value[0] !== 0 || value[1] !== 0 : value !== 0);
  const sigMask = {};
  for (const [channel, value] of Object.entries(signature)) if (Array.isArray(value) ? value[0] !== 0 || value[1] !== 0 : value !== 0) sigMask[channel] = value;
  if (hasSignature) layers.push({ name: 'signature', mask: channels, weight: calib, offsets: sigMask });
  return { preset: em, emotion: emotion in emotionPresets ? emotion : 'neutral', style, layers, blink: blinkAt(t, seed, em.blinkRate),
    breath: lift, listen, signature: em.signature, ampScale, intensity, rest };
}

// Relaxed standing rest: dropped shoulders, soft elbows, asymmetric weight.
// `seed` selects the supporting leg and micro-asymmetry so neighbouring actors
// never share an identical silhouette or breath/blink phase.
export function restingPose(t, seed = 0, emotion = 'neutral') {
  const rest = restProfile(emotion);
  const side = hash01(seed, 17) < 0.5 ? -1 : 1;
  const asym = (hash01(seed, 19) - 0.5) * 8;
  const breathe = 0.5 + 0.5 * Math.sin(TAU * (emotionPreset(emotion).breathRate) * t + hash01(seed, 5) * TAU);
  const settle = 0.85 + 0.15 * Math.sin(TAU * 0.07 * t + hash01(seed, 23) * TAU);
  const drop = rest.shoulderDrop * settle;
  return {
    torso: [side * rest.weightShift, rest.slump + 0.6 * breathe],
    head: [side * 0.8, rest.slump * 0.25],
    head_angle: side * rest.restTilt,
    left_wrist: [rest.armRelax + asym, drop + 1.5],
    right_wrist: [-rest.armRelax + asym * 0.6, drop + 3.2],
    left_ankle: [side * -3.4, 0],
    right_ankle: [side * 3.4, 0],
    weightSide: side,
    reactionLag: rest.reactionLag,
    gazeLock: rest.gazeLock,
    glanceAway: rest.glanceAway,
  };
}

// Gesture sampling scalers for an emotion preset merged with a direction cue.
export function gestureScale(emotion = 'neutral', direction = {}) {
  const em = emotionPreset(emotion);
  return {
    amplitude: em.amplitude * (direction.amplitude ?? 1),
    tempo: em.tempo * (direction.tempo ?? 1),
  };
}
