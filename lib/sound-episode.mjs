// Bridge between the versioned episode/timeline soundCues schema and the
// procedural sound library/mixer. Pure JS shared by the node renderer, HTTP
// sound API and the browser playback helper. Voice synthesis stays disabled.
import {
  normalizeSoundCues, resolveSoundCues, cueRecipeCues, cueRecipeList, deriveSoundCues,
  soundLimits, busDefaults, episodeDuration, soundKeyIntervals, duckDefaults, applyCueRecipe,
} from './sound-cues.mjs';
import { getRecipe, recipeDuration, resolveRecipeParams } from './sound-library.mjs';

export const soundKinds = ['music', 'sfx', 'ambience', 'voice'];
export const timelineKindBus = { music: 'music', sfx: 'sfx', ambience: 'ambience', voice: 'dialogue' };
// Timeline cues without an explicit recipe map to a representative procedural
// recipe for their kind so existing editor lanes stay audible after integration.
export const timelineKindRecipe = { music: 'music_warm_pad', ambience: 'amb_studio_room', sfx: 'impact_thud' };
export const timelineExtraFields = [
  'recipe', 'params', 'seed', 'loop', 'bus', 'pan', 'fadeIn', 'fadeOut', 'priority', 'region',
];
const settingKeys = ['enabled', 'recipe', 'derive', 'intensity', 'duration', 'targetLufs', 'ceilingDb', 'duck', 'duckOn', 'busGains', 'normalize'];
const mixKeys = [...settingKeys, 'cues'];
const recipeIds = new Set(cueRecipeList().map(r => r.id));
const isRecord = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export function timelineGainToDb(gain) {
  if (!Number.isFinite(gain) || gain < 0 || gain > 2) throw new Error('gain must be 0–2 (linear)');
  if (gain <= 0) return soundLimits.gainMin;
  return round(Math.max(soundLimits.gainMin, Math.min(soundLimits.gainMax, 20 * Math.log10(gain))));
}

// Timeline-shaped cues carry {id, kind, start, duration, gain (linear)}; library
// cues carry {recipe, at|line,...} and are validated by lib/sound-cues.mjs.
export function isTimelineSoundCue(cue) {
  if (!isRecord(cue)) return false;
  if ('at' in cue || 'line' in cue) return false;
  return 'start' in cue || 'kind' in cue || 'id' in cue;
}

export function normalizeSoundSettings(value, label = 'sound settings') {
  if (value === undefined) return undefined;
  const fail = message => { throw new Error(`${label}: ${message}`); };
  if (!isRecord(value)) fail('expected an object');
  for (const key of Object.keys(value)) if (!settingKeys.includes(key)) fail(`unknown field "${key}"`);
  const out = {};
  if (value.enabled !== undefined) {
    if (typeof value.enabled !== 'boolean') fail('enabled must be true or false');
    out.enabled = value.enabled;
  }
  if (value.recipe !== undefined) {
    if (value.recipe === null) out.recipe = null;
    else if (typeof value.recipe !== 'string' || !recipeIds.has(value.recipe)) fail(`recipe must be one of ${[...recipeIds].join(', ')}`);
    else out.recipe = value.recipe;
  }
  if (value.derive !== undefined) {
    if (typeof value.derive !== 'boolean') fail('derive must be true or false');
    out.derive = value.derive;
  }
  if (value.intensity !== undefined) {
    if (!Number.isFinite(value.intensity) || value.intensity < 0.5 || value.intensity > 1.5) fail('intensity must be 0.5–1.5');
    out.intensity = value.intensity;
  }
  if (value.duration !== undefined) {
    if (!Number.isFinite(value.duration) || value.duration < 8 || value.duration > soundLimits.durationMax) fail(`duration must be 8–${soundLimits.durationMax} seconds`);
    out.duration = value.duration;
  }
  if (value.targetLufs !== undefined) {
    if (!Number.isFinite(value.targetLufs) || value.targetLufs < -40 || value.targetLufs > -5) fail('targetLufs must be -40..-5');
    out.targetLufs = value.targetLufs;
  }
  if (value.ceilingDb !== undefined) {
    if (!Number.isFinite(value.ceilingDb) || value.ceilingDb > 0 || value.ceilingDb < -24) fail('ceilingDb must be -24..0');
    out.ceilingDb = value.ceilingDb;
  }
  if (value.duck !== undefined) {
    if (typeof value.duck !== 'boolean') fail('duck must be true or false');
    out.duck = value.duck;
  }
  if (value.duckOn !== undefined) {
    if (!['all', 'audio', 'none'].includes(value.duckOn)) fail('duckOn must be all, audio or none');
    out.duckOn = value.duckOn;
  }
  if (value.normalize !== undefined) {
    if (typeof value.normalize !== 'boolean') fail('normalize must be true or false');
    out.normalize = value.normalize;
  }
  if (value.busGains !== undefined) {
    if (!isRecord(value.busGains)) fail('busGains must be an object of bus faders in dB');
    const buses = {};
    for (const [bus, db] of Object.entries(value.busGains)) {
      if (!(bus in busDefaults)) fail(`busGains has unknown bus "${bus}"`);
      if (!Number.isFinite(db) || db < -48 || db > 24) fail(`busGains.${bus} must be -48..24 dB`);
      buses[bus] = db;
    }
    out.busGains = buses;
  }
  return out;
}

// Render/job option soundMix: boolean, cue recipe id, or settings object with
// optional explicit `cues` (array). false mutes everything including episode cues.
export function normalizeSoundMix(value) {
  if (value === undefined || value === null) return undefined;
  if (value === false) return { enabled: false };
  if (value === true) return { enabled: true };
  if (typeof value === 'string') return normalizeSoundSettings({ recipe: value }, 'soundMix');
  const fail = message => { throw new Error(`soundMix: ${message}`); };
  if (!isRecord(value)) fail('expected true, false, a cue recipe id or an object');
  for (const key of Object.keys(value)) if (!mixKeys.includes(key)) fail(`unknown field "${key}"`);
  const { cues, ...rest } = value;
  const out = normalizeSoundSettings(rest, 'soundMix');
  if (cues !== undefined) {
    if (!Array.isArray(cues) || cues.length > soundLimits.cues) fail(`cues must be an array of up to ${soundLimits.cues} cues`);
    out.cues = cues;
  }
  return out;
}

// Convert one timeline cue into library-cue input. Returns null for cues that
// stay intentionally silent (voice without a recipe, raw audio-only clips).
function timelineToLibrary(raw, index, warnings, { validateOnly = false } = {}) {
  const fail = message => { throw new Error(`Sound cue ${index + 1}: ${message}`); };
  const kind = raw.kind ?? 'sfx';
  if (!soundKinds.includes(kind)) fail(`unknown kind "${kind}"`);
  if (typeof raw.start !== 'number' || !Number.isFinite(raw.start) || raw.start < 0 || raw.start >= 15000) fail('invalid start time');
  if (raw.duration !== undefined && (!Number.isFinite(raw.duration) || raw.duration < 0.1 || raw.duration > 15000)) fail('duration must be 0.1–15000 seconds');
  if (raw.gain !== undefined && (!Number.isFinite(raw.gain) || raw.gain < 0 || raw.gain > 2)) fail('gain must be 0–2');
  if (raw.label !== undefined && (typeof raw.label !== 'string' || !raw.label.trim() || raw.label.length > 80)) fail('label must be 1–80 characters');
  if (raw.recipe === undefined && kind === 'voice') {
    warnings.push({ cue: index, message: `Cue ${index + 1}: voice cues remain disabled (no speech synthesis); skipped.` });
    return null;
  }
  if (raw.recipe === undefined && raw.audio !== undefined) {
    warnings.push({ cue: index, message: `Cue ${index + 1}: embedded cue audio clips are not mixed; use line audio or a procedural recipe.` });
    return null;
  }
  const recipeId = raw.recipe ?? timelineKindRecipe[kind];
  let recipe, natural;
  try {
    recipe = getRecipe(recipeId);
    const params = raw.params === undefined ? {} : resolveRecipeParams(recipeId, raw.params);
    natural = recipeDuration(recipe, params);
  } catch (err) { fail(err.message); }
  const loop = raw.loop ?? (Boolean(recipe.loop) && raw.duration !== undefined && raw.duration > natural + 1e-6);
  const tooLong = raw.duration !== undefined && raw.duration > soundLimits.durationMax;
  if (tooLong && loop && !validateOnly) fail(`duration must be 0.1–${soundLimits.durationMax} seconds for a looping cue when mixing`);
  // A one-shot longer than the recipe simply ends naturally; omit the crop.
  const duration = raw.duration !== undefined && !tooLong ? raw.duration : undefined;
  const converted = { recipe: recipeId };
  if (raw.label !== undefined) converted.label = raw.label;
  converted.at = raw.start;
  if (duration !== undefined) converted.duration = duration;
  if (loop) converted.loop = true;
  if (raw.region !== undefined) converted.region = raw.region;
  const bus = raw.bus ?? (kind === 'voice' ? 'dialogue' : timelineKindBus[kind]);
  converted.bus = bus;
  converted.gain = timelineGainToDb(raw.gain ?? 1);
  if (raw.pan !== undefined) converted.pan = raw.pan;
  if (raw.fadeIn !== undefined) converted.fadeIn = raw.fadeIn;
  if (raw.fadeOut !== undefined) converted.fadeOut = raw.fadeOut;
  if (raw.priority !== undefined) converted.priority = raw.priority;
  if (raw.params !== undefined) converted.params = raw.params;
  if (raw.seed !== undefined) converted.seed = raw.seed;
  if (raw.audio !== undefined) warnings.push({ cue: index, message: `Cue ${index + 1}: embedded audio ignored because a procedural recipe is selected.` });
  return converted;
}

export function normalizeMixerCues(rawCues, { lineCount, warnings = [], validateOnly = false } = {}) {
  if (!Array.isArray(rawCues)) throw new Error('soundCues must be an array');
  const mapped = [];
  rawCues.forEach((raw, index) => {
    if (isTimelineSoundCue(raw)) {
      const converted = timelineToLibrary(raw, index, warnings, { validateOnly });
      if (converted) mapped.push(converted);
    } else mapped.push(raw);
  });
  return normalizeSoundCues(mapped, { lineCount });
}

// Validate episode soundCues for network saves: both schemas accepted.
export function validateEpisodeSoundCues(rawCues, { lineCount } = {}) {
  if (rawCues === undefined) return;
  const warnings = [];
  normalizeMixerCues(rawCues, { lineCount, warnings, validateOnly: true });
}

function cuePack(recipe, episode, settings, warnings) {
  const duration = settings.duration ?? Math.max(8, episodeDuration(episode));
  const cues = cueRecipeCues(recipe, { duration, at: 0, intensity: settings.intensity });
  return normalizeMixerCues(cues, { lineCount: episode?.lines?.length ?? 0, warnings });
}

// Resolve the effective soundtrack plan for an episode from episode cues,
// episode.sound, station.sound and the per-render soundMix option.
export function resolveEpisodeSound(episode, { station, soundMix, lineCount } = {}) {
  const warnings = [];
  const optionMix = normalizeSoundMix(soundMix);
  const stationSound = normalizeSoundSettings(station?.sound, 'station.sound');
  const episodeSound = normalizeSoundSettings(episode?.sound, 'episode.sound');
  const settings = { ...(stationSound ?? {}), ...(episodeSound ?? {}), ...(optionMix ?? {}) };
  const count = Number.isInteger(lineCount) ? lineCount : (episode?.lines?.length ?? 0);
  const rawEpisodeCues = Array.isArray(episode?.soundCues) ? episode.soundCues : [];
  let cues = [], source = 'none';
  if (optionMix?.enabled !== false) {
    const auto = stationSound?.enabled !== false && episodeSound?.enabled !== false && optionMix?.enabled !== false;
    if (rawEpisodeCues.length) {
      cues = normalizeMixerCues(rawEpisodeCues, { lineCount: count, warnings });
      source = 'episode';
    } else if (Array.isArray(settings.cues) && settings.cues.length) {
      cues = normalizeMixerCues(settings.cues, { lineCount: count, warnings });
      source = 'option';
    } else if (auto) {
      const recipe = settings.recipe;
      if (recipe) {
        cues = cuePack(recipe, episode, settings, warnings);
        source = 'recipe';
      } else if (settings.derive === true) {
        cues = normalizeMixerCues(deriveSoundCues(episode), { lineCount: count, warnings });
        source = 'derived';
      }
    }
  }
  const mixOptions = {};
  for (const layer of [stationSound, episodeSound, optionMix]) {
    for (const key of ['targetLufs', 'ceilingDb', 'duck', 'duckOn', 'busGains', 'normalize']) {
      if (layer?.[key] !== undefined) mixOptions[key] = layer[key];
    }
  }
  return {
    enabled: cues.length > 0 && optionMix?.enabled !== false,
    cues, source, mixOptions, warnings, lineCount: count, settings,
  };
}

// Pure playback plan used by public/core/tv-audio.mjs and tests: resolved
// cues in absolute episode time plus ducking intervals.
export function planCuePlayback(episode, { station, soundMix } = {}) {
  const plan = resolveEpisodeSound(episode, { station, soundMix });
  if (!plan.cues.length) return { duration: episodeDuration(episode), cues: [], keyIntervals: [], warnings: plan.warnings };
  const scored = { ...episode, soundCues: plan.cues };
  const resolved = resolveSoundCues(scored);
  const keyIntervals = soundKeyIntervals(scored, { duckOn: plan.mixOptions.duckOn ?? 'all', resolved: resolved.cues });
  return { duration: resolved.duration, cues: resolved.cues, keyIntervals, warnings: [...plan.warnings, ...resolved.warnings] };
}

export function activeCuesAt(cues, t) {
  return cues.filter(cue => cue.start <= t && cue.end > t);
}

export function isTimelineCueList(cues) {
  return Array.isArray(cues) && cues.length > 0 && cues.every(cue => isTimelineSoundCue(cue));
}

const kindForBus = { music: 'music', ambience: 'ambience', dialogue: 'voice' };
function uniqueTimelineId(base, used) {
  let id = base, n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

// Convert absolute, resolved library cues (e.g. cue pack or derived cues) into
// timeline-schema lanes so they can be appended to a network episode and saved.
export function libraryCuesToTimeline(cues, episode, { prefix = 'cue', existingIds = [] } = {}) {
  const resolved = resolveSoundCues({ ...episode, soundCues: cues }).cues;
  const used = new Set(existingIds);
  return resolved.map(cue => {
    const slug = String(cue.recipe).replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 24) || 'cue';
    const span = cue.loop ? cue.timelineSpan : cue.audioSpan;
    const base = prefix ? `${prefix}-${slug}` : slug;
    const out = {
      id: uniqueTimelineId(base, used),
      kind: kindForBus[cue.bus] ?? 'sfx',
      label: (cue.label || cue.recipe).slice(0, 80),
      start: round(Math.max(0, cue.start), 3),
      duration: round(Math.min(15000, Math.max(0.1, span)), 3),
      gain: Math.max(0, Math.min(2, round(10 ** (cue.gainDb / 20), 3))),
      recipe: cue.recipe,
      bus: cue.bus,
    };
    if (cue.loop) out.loop = true;
    if (cue.region) out.region = { ...cue.region };
    if (cue.params && Object.keys(cue.params).length) out.params = { ...cue.params };
    if (cue.seed !== undefined) out.seed = cue.seed;
    if (cue.pan) out.pan = cue.pan;
    if (cue.fadeIn) out.fadeIn = cue.fadeIn;
    if (cue.fadeOut) out.fadeOut = cue.fadeOut;
    if (cue.priority !== 5) out.priority = cue.priority;
    return out;
  });
}

// Append a cue pack or derived cues to an episode, preserving the cue schema
// style already used by the episode (timeline lanes vs. library cue sheet).
export function appendEpisodeCues(episode, cues, { label = 'cue', schema = 'auto' } = {}) {
  const lines = episode?.lines ?? [];
  const existing = Array.isArray(episode?.soundCues) ? episode.soundCues : [];
  const timeline = schema === 'timeline' || (schema !== 'library' && (isTimelineCueList(existing) || (existing.length === 0 && episode?.stage !== undefined)));
  if (!timeline) {
    const combined = normalizeSoundCues([...existing, ...cues], { lineCount: lines.length });
    if (combined.length > soundLimits.cues) throw new Error(`Sound cue track is full (${soundLimits.cues} max)`);
    return { ...episode, soundCues: combined };
  }
  const added = libraryCuesToTimeline(cues, episode, { prefix: label, existingIds: existing.map(c => c.id) });
  if (existing.length + added.length > 100) throw new Error('Sound cue track is full (100 max)');
  return { ...episode, soundCues: [...existing, ...added] };
}

export function cueMixGain(cue, busGains = {}) {
  const db = (busGains[cue.bus] ?? 0) + (busDefaults[cue.bus] ?? 0) + cue.gainDb;
  return 10 ** (db / 20);
}

export function duckAt(intervals, t, bus) {
  const defaults = duckDefaults[bus];
  if (!defaults?.depthDb) return 1;
  // Exponential approach matching lib/sound-cues.mjs duckEnvelope, evaluated directly.
  let active = false;
  for (const it of intervals) { if (it.start <= t && it.end > t) { active = true; break; } if (it.start > t) break; }
  return active ? 10 ** (defaults.depthDb / 20) : 1;
}

export { busDefaults, soundLimits, episodeDuration, cueRecipeList, applyCueRecipe };
