// Sound cue schema, named cue packs, derivation helpers and ducking math.
// Pure JS shared by the network validator, the Node mixer, the HTTP sound API
// and the browser playback helper.
import { getRecipe, recipeDuration, resolveRecipeParams, busForCategory, searchCatalog } from './sound-library.mjs';

export const soundBuses = ['dialogue', 'ambience', 'sfx', 'music'];
// Static bus faders in dB, applied before ducking and mastering.
export const busDefaults = { dialogue: 0, ambience: -6, sfx: 0, music: -8 };
// Ducking under speech (or important lines/cues). Depth is relative to the bus fader.
export const duckDefaults = {
  music: { depthDb: -8, attack: 0.15, release: 0.4 },
  ambience: { depthDb: -4, attack: 0.15, release: 0.4 },
  sfx: { depthDb: 0, attack: 0.15, release: 0.4 },
  dialogue: { depthDb: 0, attack: 0.15, release: 0.4 },
};
export const soundLimits = {
  cues: 200, atMax: 15000, lineMax: 500, offsetMax: 30, gainMin: -48, gainMax: 12, panMin: -1, panMax: 1,
  fadeMax: 30, durationMin: 0.05, durationMax: 300, regionMax: 600, priorityMin: 0, priorityMax: 10,
  importantPriority: 8, maxVoices: 32, labelMax: 80, paramsMaxKeys: 16, minCueSeconds: 0.02,
};

const cueFields = ['label', 'recipe', 'at', 'line', 'offset', 'duration', 'loop', 'region', 'gain', 'pan', 'fadeIn', 'fadeOut', 'bus', 'priority', 'params', 'seed'];
const isRecord = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function episodeDuration(episode) {
  return (episode?.lines ?? []).reduce((sum, line) => sum + (Number.isFinite(line?.duration) ? line.duration : 0), 0);
}

export function lineStarts(episode) {
  const starts = [];
  let t = 0;
  for (const line of episode?.lines ?? []) { starts.push(t); t += Number.isFinite(line?.duration) ? line.duration : 0; }
  return starts;
}

export function normalizeSoundCues(value, { lineCount } = {}) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) throw new Error('Expected soundCues array');
  if (value.length > soundLimits.cues) throw new Error(`Expected up to ${soundLimits.cues} sound cues`);
  return value.map((raw, index) => {
    const fail = message => { throw new Error(`Sound cue ${index + 1}: ${message}`); };
    if (!isRecord(raw)) fail('expected an object');
    for (const key of Object.keys(raw)) if (!cueFields.includes(key)) fail(`unknown field "${key}"`);
    if (typeof raw.recipe !== 'string' || !raw.recipe) fail('recipe is required');
    let recipe;
    try { recipe = getRecipe(raw.recipe); } catch { fail(`unknown recipe "${raw.recipe}"`); }
    const out = { recipe: recipe.id };
    if (raw.label !== undefined) {
      if (typeof raw.label !== 'string' || !raw.label.trim() || raw.label.length > soundLimits.labelMax) fail(`label must be 1–${soundLimits.labelMax} characters`);
      out.label = raw.label.trim().replace(/\s+/g, ' ');
    }
    if (raw.at !== undefined && raw.line !== undefined) fail('use either at or line, not both');
    if (raw.line !== undefined) {
      const maxLine = Number.isInteger(lineCount) ? lineCount - 1 : soundLimits.lineMax - 1;
      if (!Number.isInteger(raw.line) || raw.line < 0 || raw.line > maxLine) fail(`line must be an integer from 0 to ${Math.max(0, maxLine)}`);
      const offset = raw.offset === undefined ? 0 : raw.offset;
      if (!Number.isFinite(offset) || offset < 0 || offset > soundLimits.offsetMax) fail(`offset must be 0–${soundLimits.offsetMax} seconds`);
      out.line = raw.line;
      out.offset = offset;
    } else {
      const at = raw.at === undefined ? 0 : raw.at;
      if (!Number.isFinite(at) || at < 0 || at > soundLimits.atMax) fail(`at must be 0–${soundLimits.atMax} seconds`);
      out.at = at;
    }
    if (raw.loop !== undefined && typeof raw.loop !== 'boolean') fail('loop must be true or false');
    out.loop = raw.loop === true;
    if (raw.params !== undefined) {
      if (!isRecord(raw.params) || Object.keys(raw.params).length > soundLimits.paramsMaxKeys) fail('params must be an object with at most 16 keys');
      let resolved;
      try { resolved = resolveRecipeParams(recipe.id, raw.params); } catch (err) { fail(err.message.replace(/^Sound recipe [^:]+: /, '')); }
      if (Object.keys(recipe.parameters ?? {}).length) out.params = resolved;
    }
    const params = out.params ?? resolveRecipeParams(recipe.id, {});
    const natural = recipeDuration(recipe, params);
    if (raw.duration !== undefined) {
      if (!Number.isFinite(raw.duration) || raw.duration < soundLimits.durationMin || raw.duration > soundLimits.durationMax) fail(`duration must be ${soundLimits.durationMin}–${soundLimits.durationMax} seconds`);
      out.duration = raw.duration;
    }
    if (raw.region !== undefined) {
      if (!isRecord(raw.region)) fail('region must be an object with start and end');
      const keys = Object.keys(raw.region);
      if (keys.some(k => !['start', 'end'].includes(k))) fail('region only accepts start and end');
      const { start, end } = raw.region;
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > soundLimits.regionMax || end - start < soundLimits.durationMin || end > natural + 1e-6) {
        fail(`region must satisfy 0 <= start < end <= recipe duration (${natural.toFixed(3)} s)`);
      }
      out.region = { start, end };
    }
    const base = out.region ? out.region.end - out.region.start : natural;
    const span = out.loop ? (out.duration ?? base) : Math.min(out.duration ?? base, base);
    const gain = raw.gain === undefined ? 0 : raw.gain;
    if (!Number.isFinite(gain) || gain < soundLimits.gainMin || gain > soundLimits.gainMax) fail(`gain must be ${soundLimits.gainMin}–${soundLimits.gainMax} dB`);
    out.gain = gain;
    const pan = raw.pan === undefined ? 0 : raw.pan;
    if (!Number.isFinite(pan) || pan < soundLimits.panMin || pan > soundLimits.panMax) fail(`pan must be ${soundLimits.panMin}–${soundLimits.panMax}`);
    out.pan = pan;
    const fadeIn = raw.fadeIn === undefined ? 0 : raw.fadeIn, fadeOut = raw.fadeOut === undefined ? 0 : raw.fadeOut;
    if (!Number.isFinite(fadeIn) || fadeIn < 0 || fadeIn > soundLimits.fadeMax) fail(`fadeIn must be 0–${soundLimits.fadeMax} seconds`);
    if (!Number.isFinite(fadeOut) || fadeOut < 0 || fadeOut > soundLimits.fadeMax) fail(`fadeOut must be 0–${soundLimits.fadeMax} seconds`);
    if (fadeIn + fadeOut > span + 1e-9) fail(`fadeIn + fadeOut (${(fadeIn + fadeOut).toFixed(3)} s) exceeds the audible cue length (${span.toFixed(3)} s)`);
    out.fadeIn = fadeIn;
    out.fadeOut = fadeOut;
    const bus = raw.bus === undefined ? busForCategory[recipe.category] : raw.bus;
    if (!soundBuses.includes(bus)) fail(`bus must be one of ${soundBuses.join(', ')}`);
    out.bus = bus;
    const priority = raw.priority === undefined ? 5 : raw.priority;
    if (!Number.isInteger(priority) || priority < soundLimits.priorityMin || priority > soundLimits.priorityMax) fail(`priority must be an integer ${soundLimits.priorityMin}–${soundLimits.priorityMax}`);
    out.priority = priority;
    if (raw.seed !== undefined) {
      if (!Number.isInteger(raw.seed) || raw.seed < 0 || raw.seed > 0x7fffffff) fail('seed must be an integer 0–2147483647');
      out.seed = raw.seed;
    }
    // Keep a readable, stable key order.
    const ordered = { recipe: out.recipe };
    for (const k of ['label', 'at', 'line', 'offset', 'duration', 'loop', 'region', 'bus', 'gain', 'pan', 'fadeIn', 'fadeOut', 'priority', 'params', 'seed']) {
      if (out[k] !== undefined) ordered[k] = out[k];
    }
    return ordered;
  });
}

// Resolve every cue to absolute episode time and rendered lengths.
export function resolveSoundCues(episode, { lineCount } = {}) {
  const lines = episode?.lines ?? [];
  const normalized = normalizeSoundCues(episode?.soundCues, { lineCount: lineCount ?? lines.length }) ?? [];
  const starts = lineStarts(episode), duration = episodeDuration(episode);
  const warnings = [];
  const cues = normalized.map((cue, index) => {
    const recipe = getRecipe(cue.recipe);
    const params = cue.params ?? resolveRecipeParams(recipe.id, {});
    const naturalDuration = recipeDuration(recipe, params);
    const base = cue.region ? cue.region.end - cue.region.start : naturalDuration;
    const span = cue.duration ?? base;
    const audioSpan = cue.loop ? span : Math.min(span, base);
    let start;
    if (cue.line !== undefined) {
      if (cue.line >= lines.length) throw new Error(`Sound cue ${index + 1}: line ${cue.line} is outside the episode`);
      start = starts[cue.line] + (cue.offset ?? 0);
    } else start = cue.at ?? 0;
    if (start >= duration - 1e-9) warnings.push({ cue: index, message: `Cue ${index + 1} starts at or after the episode end (${start.toFixed(2)} s) and will not be heard.` });
    if (cue.loop && !recipe.loop) warnings.push({ cue: index, message: `Cue ${index + 1} loops "${recipe.id}", which is not a seamless loop recipe; expect seam clicks.` });
    const fadeIn = cue.fadeIn ?? 0, fadeOut = cue.fadeOut ?? 0;
    if (fadeIn + fadeOut > audioSpan + 1e-9) throw new Error(`Sound cue ${index + 1}: fades exceed the audible cue length`);
    return {
      index, recipe: recipe.id, category: recipe.category, label: cue.label ?? `${recipe.id}`, bus: cue.bus,
      gainDb: cue.gain, pan: cue.pan, fadeIn, fadeOut, loop: Boolean(cue.loop), region: cue.region ?? null,
      params, seed: cue.seed, priority: cue.priority, start, audioSpan, timelineSpan: span,
      end: start + audioSpan, timelineEnd: start + span, naturalDuration, line: cue.line ?? null, offset: cue.offset ?? 0,
    };
  });
  return { cues, warnings, duration };
}

// ---------------------------------------------------------------------------
// Named cue packs (scene templates). Times are relative to the pack window.
// ---------------------------------------------------------------------------

const clampDuration = (d, min = 8) => {
  if (!Number.isFinite(d) || d < min || d > soundLimits.durationMax) throw new Error(`Cue recipe duration must be ${min}–${soundLimits.durationMax} seconds`);
  return d;
};
const scaleGain = (dB, intensity) => Math.round(Math.max(soundLimits.gainMin, Math.min(soundLimits.gainMax, dB + 20 * Math.log10(intensity))) * 10) / 10;

const cueRecipes = [
  {
    id: 'sitcom_kitchen_scene', title: 'Sitcom kitchen scene', defaultDuration: 20,
    description: 'Kitchen room tone, dishwasher, tile footsteps, plates, fridge groan, pot clatter, a comedy punctuation and studio laughter.',
    tags: ['comedy', 'sitcom', 'kitchen', 'interior'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      return [
        { label: 'Kitchen room tone', recipe: 'amb_kitchen_room', at: a, duration: d, loop: true, bus: 'ambience', gain: g(-12), fadeIn: 0.6, fadeOut: 1.0, priority: 3 },
        { label: 'Dishwasher running', recipe: 'dishwasher_hum', at: a + 0.07 * d, duration: 0.3 * d, loop: true, gain: g(-11), pan: 0.35, fadeIn: 0.4, fadeOut: 0.7, priority: 4 },
        { recipe: 'footstep_tile', at: a + 0.12 * d, gain: g(-9), pan: -0.3, seed: 11, params: { weight: 0.9 } },
        { recipe: 'footstep_tile', at: a + 0.16 * d, gain: g(-10), pan: -0.15, seed: 12, params: { weight: 0.85 } },
        { recipe: 'plate_clink', at: a + 0.28 * d, gain: g(-8), pan: 0.25 },
        { recipe: 'fridge_groan', at: a + 0.4 * d, gain: g(-7), pan: 0.1, priority: 5 },
        { recipe: 'pot_clatter', at: a + 0.56 * d, gain: g(-7), pan: 0.22, params: { pots: 2 } },
        { recipe: 'footsteps_walk', at: a + 0.64 * d, duration: 2.75, gain: g(-10), pan: -0.1, params: { surface: 'tile', steps: 5, pace: 0.55 } },
        { recipe: 'music_comedy_punctuation', at: a + 0.86 * d, gain: g(-5), bus: 'music', priority: 6 },
        { recipe: 'crowd_laugh', at: a + 0.885 * d, gain: g(-5), pan: 0.05, priority: 7, params: { size: 0.9 } },
      ];
    },
  },
  {
    id: 'news_broadcast', title: 'News broadcast', defaultDuration: 20,
    description: 'News stinger, newsroom bed, urgent music bed, keyboards, a phone ring and transition whooshes.',
    tags: ['news', 'broadcast', 'studio', 'interior'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      return [
        { label: 'News open', recipe: 'station_news_stinger', at: a, gain: g(-4), priority: 7 },
        { label: 'Newsroom ambience', recipe: 'amb_newsroom', at: a, duration: d, loop: true, bus: 'ambience', gain: g(-15), fadeIn: 0.5, fadeOut: 0.8, priority: 3 },
        { label: 'News bed', recipe: 'music_news_bed', at: a + 0.1, duration: Math.max(1, d - 0.6), loop: true, bus: 'music', gain: g(-11), fadeIn: 0.4, fadeOut: 1.0, priority: 4 },
        { recipe: 'keyboard_typing', at: a + 0.16 * d, gain: g(-12), pan: -0.3 },
        { recipe: 'phone_ring_office', at: a + 0.38 * d, gain: g(-12), pan: 0.35, params: { rings: 1 } },
        { recipe: 'whoosh_fast', at: a + 0.5 * d, gain: g(-10) },
        { recipe: 'keyboard_typing', at: a + 0.62 * d, gain: g(-12), pan: 0.25, params: { speed: 1.2 } },
        { recipe: 'commercial_whoosh_in', at: a + Math.max(0.5, d - 0.85), gain: g(-10) },
      ];
    },
  },
  {
    id: 'commercial_break', title: 'Commercial break', defaultDuration: 12,
    description: 'Commercial whoosh in, jingle, sparkle and pop accents, bumper and whoosh out.',
    tags: ['commercial', 'promo', 'break', 'ad'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      const t = (x) => a + Math.min(x, Math.max(0, d - 0.9));
      return [
        { label: 'Commercial in', recipe: 'commercial_whoosh_in', at: a, gain: g(-4), priority: 6 },
        { recipe: 'commercial_jingle_sting', at: t(0.7), gain: g(-4), bus: 'music', priority: 6 },
        { recipe: 'commercial_sparkle', at: t(1.85), gain: g(-8) },
        { recipe: 'commercial_pop', at: t(2.45), gain: g(-8) },
        { recipe: 'commercial_sparkle', at: t(3.2), gain: g(-10), params: { density: 0.7 } },
        { recipe: 'whoosh_slow', at: t(4.6), gain: g(-8) },
        { recipe: 'commercial_jingle_sting', at: t(5.6), gain: g(-5), bus: 'music', params: { root: 65 } },
        { recipe: 'commercial_pop', at: t(6.8), gain: g(-9), pan: 0.2 },
        { recipe: 'commercial_bumper', at: a + Math.max(0.4, d - 1.95), gain: g(-4), priority: 6 },
        { label: 'Commercial out', recipe: 'commercial_whoosh_out', at: a + Math.max(0.1, d - 0.85), gain: g(-5) },
      ];
    },
  },
  {
    id: 'crowd_entrance', title: 'Crowd entrance', defaultDuration: 12,
    description: 'Game-show intro, walking footsteps, big applause and cheer, wheel tick and correct-answer chime.',
    tags: ['gameshow', 'crowd', 'entrance', 'applause'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      const t = (x) => a + Math.min(x, Math.max(0, d - 0.6));
      return [
        { label: 'Round intro', recipe: 'gameshow_round_intro', at: a, gain: g(-4), priority: 7 },
        { recipe: 'footsteps_walk', at: a + 0.35, duration: 2.6, gain: g(-10), pan: -0.2, params: { surface: 'tile', steps: 5, pace: 0.52 } },
        { label: 'Applause', recipe: 'crowd_applause_large', at: t(2.4), gain: g(-5), priority: 7 },
        { recipe: 'crowd_cheer', at: t(3.0), gain: g(-6), pan: 0.08, priority: 6 },
        { recipe: 'gameshow_wheel_tick', at: t(6.2), gain: g(-10), params: { ticks: 14 } },
        { recipe: 'gameshow_correct', at: t(7.6), gain: g(-7) },
        { recipe: 'crowd_applause_small', at: t(8.4), gain: g(-7) },
        { recipe: 'music_warm_pad', at: t(6.4), duration: Math.max(0.5, d - Math.min(6.4, Math.max(0, d - 0.6))), loop: true, bus: 'music', gain: g(-18), fadeIn: 0.8, fadeOut: 0.8, priority: 2, params: { root: 48, brightness: 0.8 } },
      ];
    },
  },
  {
    id: 'weather_rain_scene', title: 'Weather: rain scene', defaultDuration: 15,
    description: 'Heavy rain and breeze beds, distant thunder, a closing door and a low warm pad.',
    tags: ['weather', 'rain', 'storm', 'mood'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      return [
        { label: 'Rain', recipe: 'rain_heavy', at: a, duration: d, loop: true, bus: 'ambience', gain: g(-8), fadeIn: 0.8, fadeOut: 1.0, priority: 3 },
        { label: 'Wind', recipe: 'wind_breeze', at: a, duration: d, loop: true, bus: 'ambience', gain: g(-14), fadeIn: 1.0, fadeOut: 1.0, priority: 3, params: { speed: 0.8 } },
        { label: 'Warm pad', recipe: 'music_warm_pad', at: a, duration: d, loop: true, bus: 'music', gain: g(-20), fadeIn: 1.2, fadeOut: 1.2, priority: 2, params: { root: 53, brightness: 0.7 } },
        { recipe: 'thunder_roll', at: a + 0.42 * d, gain: g(-5), priority: 8, params: { distance: 0.35 } },
        { recipe: 'door_close', at: a + 0.68 * d, gain: g(-8), pan: 0.15 },
        { recipe: 'footsteps_walk', at: a + 0.72 * d, duration: 2.5, gain: g(-11), pan: -0.15, params: { surface: 'wood', steps: 4, pace: 0.6 } },
      ];
    },
  },
  {
    id: 'mystery_suspense', title: 'Mystery / suspense', defaultDuration: 15,
    description: 'Suspense pulse, storm wind, creaking door, wood footsteps, boom and string stab.',
    tags: ['mystery', 'suspense', 'tension', 'drama'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      return [
        { label: 'Suspense pulse', recipe: 'music_suspense_pulse', at: a, duration: d, loop: true, bus: 'music', gain: g(-8), fadeIn: 0.6, fadeOut: 0.8, priority: 4, params: { tempo: 84, root: 48 } },
        { label: 'Storm wind', recipe: 'wind_storm', at: a, duration: d, loop: true, bus: 'ambience', gain: g(-16), fadeIn: 1.0, fadeOut: 1.0, priority: 3, params: { force: 0.7 } },
        { recipe: 'door_open_creak', at: a + 0.22 * d, gain: g(-8), pan: -0.3 },
        { recipe: 'footsteps_walk', at: a + 0.3 * d, duration: 2.6, gain: g(-11), pan: 0.1, params: { surface: 'wood', steps: 4, pace: 0.62 } },
        { label: 'Boom', recipe: 'impact_boom', at: a + 0.62 * d, gain: g(-6), priority: 8 },
        { label: 'String stab', recipe: 'music_suspense_stab', at: a + 0.62 * d, gain: g(-5), bus: 'music', priority: 7 },
        { recipe: 'thunder_roll', at: a + 0.86 * d, gain: g(-10), params: { distance: 0.8 } },
      ];
    },
  },
  {
    id: 'game_show_round', title: 'Game-show round', defaultDuration: 16,
    description: 'Round intro, applause, wheel spin, timer, buzzer, wrong/correct cues, time-up, jackpot and cheer.',
    tags: ['gameshow', 'quiz', 'round', 'crowd'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      const t = (x) => a + Math.min(x, Math.max(0, d - 0.6));
      return [
        { recipe: 'gameshow_round_intro', at: a, gain: g(-4), priority: 7 },
        { recipe: 'crowd_applause_large', at: t(2.2), gain: g(-7), priority: 6 },
        { recipe: 'gameshow_wheel_tick', at: t(5.0), gain: g(-8) },
        { recipe: 'gameshow_timer', at: t(6.3), gain: g(-12), params: { beeps: 3 } },
        { recipe: 'gameshow_buzzer', at: t(7.5), gain: g(-12) },
        { recipe: 'gameshow_wrong', at: t(8.0), gain: g(-10) },
        { recipe: 'gameshow_correct', at: t(8.8), gain: g(-7) },
        { recipe: 'gameshow_time_up', at: t(9.8), gain: g(-9) },
        { recipe: 'gameshow_jackpot', at: t(11.2), gain: g(-4), priority: 7 },
        { recipe: 'crowd_cheer', at: t(11.6), gain: g(-6), priority: 6 },
      ];
    },
  },
  {
    id: 'station_close', title: 'Station close', defaultDuration: 15,
    description: 'Warm pad, majestic sign-off, off-air carrier hum and a final channel switch click.',
    tags: ['station', 'signoff', 'close', 'broadcast'],
    build({ duration: d, a, intensity }) {
      const g = dB => scaleGain(dB, intensity);
      const offAt = Math.min(5.2, d * 0.42);
      return [
        { recipe: 'music_warm_pad', at: a, duration: Math.min(d, 7), loop: true, bus: 'music', gain: g(-18), fadeIn: 0.8, fadeOut: 1.5, priority: 2 },
        { label: 'Sign-off', recipe: 'station_signoff', at: a + 0.2, gain: g(-4), bus: 'music', priority: 6 },
        { label: 'Off-air carrier', recipe: 'station_offair_hum', at: a + offAt, duration: Math.max(0.5, d - offAt - 0.1), loop: true, bus: 'ambience', gain: g(-12), fadeIn: 1.0, fadeOut: 0.5, priority: 3 },
        { recipe: 'station_channel_switch', at: a + Math.max(0.2, d - 0.75), gain: g(-8) },
      ];
    },
  },
];

export function cueRecipeList() {
  return cueRecipes.map(({ id, title, description, tags, defaultDuration }) => ({ id, title, description, tags: [...tags], defaultDuration }));
}

export function cueRecipeCues(name, options = {}) {
  const pack = cueRecipes.find(r => r.id === name);
  if (!pack) throw new Error(`Unknown cue recipe: ${name}`);
  const duration = clampDuration(options.duration ?? pack.defaultDuration);
  const at = options.at ?? 0;
  if (!Number.isFinite(at) || at < 0 || at > soundLimits.atMax) throw new Error(`Cue recipe at must be 0–${soundLimits.atMax} seconds`);
  const intensity = options.intensity ?? 1;
  if (!Number.isFinite(intensity) || intensity < 0.5 || intensity > 1.5) throw new Error('Cue recipe intensity must be 0.5–1.5');
  const cues = pack.build({ duration, a: at, intensity });
  return normalizeSoundCues(cues);
}

// Append a cue pack to an episode without saving it.
export function applyCueRecipe(name, episode, options = {}) {
  const duration = options.duration ?? Math.max(8, episodeDuration(episode));
  const cues = cueRecipeCues(name, { ...options, duration, at: options.at ?? 0 });
  const lines = episode?.lines ?? [];
  const combined = [...(normalizeSoundCues(episode?.soundCues, { lineCount: lines.length }) ?? []), ...cues];
  if (combined.length > soundLimits.cues) throw new Error(`Sound cue track is full (${soundLimits.cues} max)`);
  return { ...episode, soundCues: normalizeSoundCues(combined, { lineCount: lines.length }) };
}

// ---------------------------------------------------------------------------
// Automatic cue suggestions from markers, scenes, graphics and acting.
// ---------------------------------------------------------------------------

const locationAmbience = {
  kitchen: 'amb_kitchen_room', restaurant: 'amb_restaurant', cafe: 'amb_restaurant', diner: 'amb_restaurant',
  banquet: 'amb_banquet_hall', hall: 'amb_banquet_hall', office: 'amb_office', newsroom: 'amb_newsroom',
  studio: 'amb_studio_room', park: 'amb_outdoor_park', garden: 'amb_outdoor_park', street: 'amb_outdoor_street',
  city: 'amb_outdoor_street', outdoor: 'amb_outdoor_street', arena: 'amb_arena_crowd', stadium: 'amb_arena_crowd',
  station: 'amb_outdoor_street', railway: 'amb_outdoor_street', platform: 'amb_outdoor_street',
  spacecraft: 'station_offair_hum', spaceship: 'station_offair_hum', abandoned: 'wind_breeze',
};

const markerSounds = [
  [/thunder|storm/i, { recipe: 'thunder_roll', gain: -6, priority: 7 }],
  [/rain|drizzle/i, { recipe: 'rain_heavy', loop: true, duration: 8, gain: -10, bus: 'ambience', fadeIn: 0.5, fadeOut: 0.8 }],
  [/applause|clap/i, { recipe: 'crowd_applause_large', gain: -6, priority: 6 }],
  [/laughter|laugh/i, { recipe: 'crowd_laugh', gain: -6 }],
  [/cheer/i, { recipe: 'crowd_cheer', gain: -6 }],
  [/gasp/i, { recipe: 'crowd_gasp', gain: -7 }],
  [/knock/i, { recipe: 'door_knock', gain: -6 }],
  [/door/i, { recipe: 'door_open_creak', gain: -8 }],
  [/phone|ring/i, { recipe: 'phone_ring_classic', gain: -8 }],
  [/dishwasher|marguerite/i, { recipe: 'dishwasher_hum', loop: true, duration: 6, gain: -10, fadeIn: 0.3, fadeOut: 0.6 }],
  [/steam/i, { recipe: 'dishwasher_steam', gain: -6 }],
  [/clock|chime|11:47|tick/i, { recipe: 'gameshow_timer', gain: -8, priority: 6 }],
  [/plate|cake|crash/i, { recipe: 'kitchen_crash', gain: -6, priority: 7 }],
  [/train|railway|locomotive/i, { recipe: 'whoosh_slow', gain: -8 }],
  [/wind|abandoned|ghost town/i, { recipe: 'wind_breeze', loop: true, duration: 8, gain: -14, bus: 'ambience', fadeIn: 0.6, fadeOut: 0.8 }],
  [/pot|clatter|chaos|suds/i, { recipe: 'pot_clatter', gain: -6 }],
  [/sizzle|fry|cook/i, { recipe: 'sizzle_pan', loop: true, duration: 5, gain: -10, bus: 'ambience' }],
  [/pour/i, { recipe: 'pouring_water', gain: -7 }],
  [/fridge/i, { recipe: 'fridge_groan', gain: -8 }],
  [/explosion|boom/i, { recipe: 'impact_boom', gain: -5, priority: 8 }],
  [/impact|hit/i, { recipe: 'impact_thud', gain: -6, priority: 6 }],
  [/glass|shatter/i, { recipe: 'impact_glass_break', gain: -6 }],
  [/suspense|tension|mystery/i, { recipe: 'music_suspense_pulse', loop: true, duration: 8, gain: -12, bus: 'music', fadeIn: 0.6, fadeOut: 0.8 }],
  [/heartfelt|warm|pad/i, { recipe: 'music_warm_pad', loop: true, duration: 8, gain: -14, bus: 'music', fadeIn: 0.8, fadeOut: 1 }],
  [/news/i, { recipe: 'music_news_bed', loop: true, duration: 8, gain: -13, bus: 'music', fadeIn: 0.5, fadeOut: 0.8 }],
  [/rock|theme/i, { recipe: 'music_rock_1994_theme', loop: true, duration: 7.68, gain: -12, bus: 'music', fadeIn: 0.2, fadeOut: 0.6 }],
  [/commercial|sponsor|\bad\b/i, { recipe: 'commercial_jingle_sting', gain: -7 }],
  [/game ?show|quiz|round/i, { recipe: 'gameshow_round_intro', gain: -6 }],
  [/credits|outro|sign-?off|goodnight/i, { recipe: 'station_signoff', gain: -7 }],
  [/riser/i, { recipe: 'riser_short', gain: -8 }],
  [/ident|station/i, { recipe: 'station_ident', gain: -7 }],
  [/laugh/i, { recipe: 'crowd_laugh', gain: -6 }],
];

export function deriveSoundCues(episode, { at = 0, limit = 80 } = {}) {
  if (!episode || !Array.isArray(episode.lines)) throw new Error('Expected an episode with lines');
  if (!Number.isFinite(at) || at < 0 || at > soundLimits.atMax) throw new Error('Derive offset must be a valid time');
  const lines = episode.lines, starts = lineStarts(episode), duration = episodeDuration(episode);
  const cues = [];
  const push = cue => { if (cues.length < limit) cues.push(cue); };
  const kindOpen = { news: { recipe: 'station_news_stinger', gain: -5, priority: 7 }, game: { recipe: 'station_game_show_stinger', gain: -6, priority: 6 }, comedy: { recipe: 'station_comedy_bumper', gain: -8, priority: 5 }, talk: { recipe: 'station_ident', gain: -8, priority: 5 } }[episode.kind];
  if (kindOpen) push({ label: 'Opening stinger', ...kindOpen, at });
  // Scene ambience from the stage model.
  const scenes = Array.isArray(episode.stage?.scenes) ? episode.stage.scenes : [];
  const span = new Map();
  lines.forEach((line, i) => {
    const id = line.sceneId ?? scenes[0]?.id;
    if (id === undefined || !Number.isFinite(line.duration)) return;
    const cur = span.get(id) ?? { start: Infinity, end: -Infinity };
    cur.start = Math.min(cur.start, starts[i]); cur.end = Math.max(cur.end, starts[i] + line.duration);
    span.set(id, cur);
  });
  for (const scene of scenes) {
    const win = span.get(scene.id); if (!win || win.end <= win.start) continue;
    const recipe = locationAmbience[String(scene.location ?? '').toLowerCase()];
    if (!recipe) continue;
    const len = win.end - win.start;
    const fade = Math.min(0.5, len * 0.25);
    push({ label: `${scene.name ?? scene.location} ambience`, recipe, at: at + win.start, duration: len, loop: true, bus: 'ambience', gain: -14, fadeIn: fade, fadeOut: fade, priority: 3 });
  }
  // Graphics cues imply transitions and weather.
  for (const cue of episode.cues ?? []) {
    if (!cue || !Number.isFinite(cue.start) || !Number.isFinite(cue.duration)) continue;
    if (cue.type === 'bumper') push({ recipe: 'whoosh_fast', at: at + cue.start, gain: -8, priority: 5 });
    else if (cue.type === 'coming-up') push({ recipe: 'commercial_whoosh_in', at: at + cue.start, gain: -8, priority: 5 });
    else if (cue.type === 'weather') push({ label: 'Weather bed', recipe: 'rain_light', at: at + cue.start, duration: Math.min(8, cue.duration), loop: true, bus: 'ambience', gain: -16, fadeIn: 0.4, fadeOut: 0.5, priority: 3 });
  }
  // Markers by keyword.
  for (const marker of episode.markers ?? []) {
    const label = String(marker?.label ?? '').trim();
    if (!label || !Number.isFinite(marker.time)) continue;
    for (const [pattern, sound] of markerSounds) {
      if (!pattern.test(label)) continue;
      push({ label: label.slice(0, 80), ...sound, at: Math.min(soundLimits.atMax, at + marker.time) });
      break;
    }
  }
  // Acting reactions as gentle studio-audience suggestions.
  lines.forEach((line, i) => {
    const reaction = line?.acting?.reaction ?? line?.acting?.action;
    if (!Number.isFinite(line?.duration)) return;
    if (reaction === 'laugh') push({ recipe: 'crowd_laugh', at: at + starts[i], gain: -14, priority: 4, params: { size: 0.6, energy: 0.8 } });
    else if (reaction === 'cheer') push({ recipe: 'crowd_cheer', at: at + starts[i], gain: -13, priority: 4, params: { energy: 0.8 } });
    else if (reaction === 'surprised') push({ recipe: 'crowd_gasp', at: at + starts[i], gain: -15, priority: 4, params: { size: 0.7 } });
  });
  // Drop cues that land after the episode (except the opening stinger) and sort stably by time.
  const kept = cues.map((cue, i) => ({ cue, i, time: cue.at ?? 0 })).filter(x => x.i === 0 || x.time < at + duration + 0.01);
  kept.sort((a, b) => a.time - b.time || a.i - b.i);
  return normalizeSoundCues(kept.map(x => x.cue), { lineCount: lines.length });
}

// ---------------------------------------------------------------------------
// Ducking math (shared by mixer and browser automation planning)
// ---------------------------------------------------------------------------

export function mergeIntervals(intervals, gap = 0) {
  const sorted = intervals.filter(x => Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start)
    .map(x => ({ start: x.start, end: x.end })).sort((a, b) => a.start - b.start || a.end - b.end);
  const out = [];
  for (const it of sorted) {
    const last = out[out.length - 1];
    if (last && it.start <= last.end + gap) last.end = Math.max(last.end, it.end);
    else out.push({ ...it });
  }
  return out;
}

// Key windows that duck music/ambience: spoken lines (or only lines that carry
// WAV audio when mode='audio') plus important cues (priority >= 8 on sfx/dialogue).
export function soundKeyIntervals(episode, { duckOn = 'all', resolved = null } = {}) {
  const keys = [];
  if (duckOn !== 'none') {
    let t = 0;
    for (const line of episode?.lines ?? []) {
      const dur = Number.isFinite(line?.duration) ? line.duration : 0;
      const spoken = !line?.silent && typeof line?.text === 'string' && line.text.trim().length > 0;
      if (dur > 0 && spoken && (duckOn === 'all' || (duckOn === 'audio' && line.audio))) keys.push({ start: t, end: t + dur });
      t += dur;
    }
  }
  const cues = resolved ?? resolveSoundCues(episode).cues;
  for (const cue of cues) {
    if (cue.priority >= soundLimits.importantPriority && cue.bus !== 'music' && cue.bus !== 'ambience' && cue.end > cue.start) keys.push({ start: cue.start, end: cue.end });
  }
  return mergeIntervals(keys, 0.05);
}

// Control-rate ducking gain curve (linear multiplier) for one bus.
export function duckEnvelope(intervals, duration, { depthDb = -8, attack = 0.15, release = 0.4, stepMs = 10 } = {}) {
  const step = stepMs / 1000, count = Math.max(1, Math.ceil(duration / step) + 1), gain = new Float32Array(count);
  const merged = mergeIntervals(intervals);
  if (!depthDb) return { gain, step, depthDb: 0, attack, release };
  const atk = 1 - Math.exp(-step / Math.max(1e-3, attack / 3));
  const rel = 1 - Math.exp(-step / Math.max(1e-3, release / 3));
  let state = 0, idx = 0;
  const activeAt = t => {
    while (idx < merged.length && merged[idx].end <= t) idx++;
    return idx < merged.length && merged[idx].start <= t;
  };
  for (let i = 0; i < count; i++) {
    const t = i * step, target = activeAt(t) ? 1 : 0;
    state += (target - state) * (target > state ? atk : rel);
    gain[i] = Math.pow(10, (depthDb * state) / 20);
  }
  return { gain, step, depthDb, attack, release };
}

// Linear interpolation into a control-rate curve.
export function sampleCurve(curve, seconds) {
  const pos = seconds / curve.step;
  if (pos <= 0) return curve.gain[0];
  const last = curve.gain.length - 1;
  if (pos >= last) return curve.gain[last];
  const i = Math.floor(pos), f = pos - i;
  return curve.gain[i] + (curve.gain[i + 1] - curve.gain[i]) * f;
}

export const soundSchema = {
  path: 'episode.soundCues',
  bus: soundBuses, busDefaultsDb: busDefaults, ducking: duckDefaults, limits: soundLimits,
  fields: {
    recipe: 'library recipe id (see /api/sound/catalog)', label: 'optional 1–80 character label',
    at: 'absolute seconds from episode start (0–15000); use at or line, not both',
    line: '0-based line index; timing follows that line; optional offset: 0–30 s inside the line',
    duration: '0.05–300 s audible length; loops repeat, one-shots crop or end naturally',
    loop: 'boolean; repeat the recipe (or region) to fill duration',
    region: '{start,end} seconds inside the rendered recipe (0 <= start < end <= recipe duration)',
    bus: 'dialogue | ambience | sfx | music (default by recipe category)',
    gain: 'dB, -48–12 (default 0)', pan: '-1 (left) … 1 (right), default 0',
    fadeIn: 'seconds 0–30', fadeOut: 'seconds 0–30; fadeIn+fadeOut <= audible length',
    priority: 'integer 0–10 (default 5); >= 8 ducks music/ambience as an important cue and wins polyphony cuts',
    params: 'recipe parameter overrides', seed: 'optional integer 0–2147483647 for variation',
  },
  example: [
    { label: 'Kitchen bed', recipe: 'amb_kitchen_room', at: 0, duration: 12, loop: true, bus: 'ambience', gain: -12, fadeIn: 0.6, fadeOut: 1, priority: 3 },
    { recipe: 'door_open_creak', line: 1, offset: 0.4, gain: -6, pan: -0.3 },
    { recipe: 'crowd_laugh', line: 2, gain: -5, bus: 'sfx', priority: 7 },
  ],
  cueRecipes: cueRecipeList().map(r => r.id),
  catalog: '/api/sound/catalog', preview: '/api/sound/preview/{id}.wav', derive: 'POST /api/sound/derive', guide: 'docs/sound-design.md',
};
