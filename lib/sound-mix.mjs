// Deterministic non-speech soundtrack mixer. Renders procedural recipes from
// lib/sound-library.mjs, resolves cue sheets from lib/sound-cues.mjs (including
// timeline-shaped episode.soundCues via lib/sound-episode.mjs), applies bus
// faders, fades, pan, speech-keyed ducking, peak ceiling and loudness
// normalization, and returns 48 kHz 16-bit stereo WAV bytes. Voice stays off.
import {
  SOUND_SAMPLE_RATE, renderRecipe, encodeWav, catalog, searchCatalog, getRecipe,
} from './sound-library.mjs';
import {
  resolveSoundCues, soundKeyIntervals, duckEnvelope, sampleCurve, busDefaults, duckDefaults,
  soundLimits, episodeDuration, applyCueRecipe, deriveSoundCues, cueRecipeList, cueRecipeCues,
} from './sound-cues.mjs';
import {
  normalizeMixerCues, resolveEpisodeSound, planCuePlayback, normalizeSoundMix, normalizeSoundSettings,
  validateEpisodeSoundCues, isTimelineCueList, libraryCuesToTimeline, appendEpisodeCues,
} from './sound-episode.mjs';

export const MIX_DEFAULTS = Object.freeze({
  sampleRate: SOUND_SAMPLE_RATE, targetLufs: -16, ceilingDb: -1, duck: true, duckOn: 'all',
  maxSeconds: 600, busGains: {}, normalize: true,
});
const dbToLinear = db => Math.pow(10, db / 20);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

function measure(left, right) {
  let peak = 0, sum = 0;
  for (let i = 0; i < left.length; i++) {
    const a = Math.abs(left[i]), b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
    sum += left[i] * left[i] + right[i] * right[i];
  }
  const rms = left.length ? Math.sqrt(sum / (left.length * 2)) : 0;
  const lufs = rms > 0 ? -0.691 + 10 * Math.log10(rms * rms) : -Infinity;
  return { peak, rms, lufs };
}

function shiftIntervals(intervals, from, duration) {
  return intervals.map(it => ({ start: Math.max(0, it.start - from), end: Math.min(duration, it.end - from) }))
    .filter(it => it.end > it.start);
}

export function mixEpisode(episode, options = {}) {
  const opts = { ...MIX_DEFAULTS, ...options };
  if (!Number.isFinite(opts.sampleRate) || opts.sampleRate < 8000 || opts.sampleRate > 96000) throw new Error('Invalid sample rate');
  if (!Number.isFinite(opts.ceilingDb) || opts.ceilingDb > 0 || opts.ceilingDb < -24) throw new Error('ceilingDb must be -24..0');
  if (!Number.isFinite(opts.targetLufs) || opts.targetLufs < -40 || opts.targetLufs > -5) throw new Error('targetLufs must be -40..-5');
  const from = Number.isFinite(opts.from) && opts.from > 0 ? opts.from : 0;
  const cueWarnings = [];
  // Accept timeline-shaped episode.soundCues (id/kind/start/duration/gain) as
  // well as library cue sheets by normalizing to library cues up front.
  const input = Array.isArray(episode?.soundCues)
    ? { ...episode, soundCues: normalizeMixerCues(episode.soundCues, { lineCount: episode?.lines?.length ?? 0, warnings: cueWarnings }) }
    : episode;
  const resolved = resolveSoundCues(input);
  const episodeSeconds = episodeDuration(episode);
  const cueEnd = resolved.cues.reduce((max, cue) => Math.max(max, cue.timelineEnd), 0);
  const fullEnd = Math.min(opts.maxSeconds, Math.max(episodeSeconds > 0 ? episodeSeconds : cueEnd, 0.05));
  const segStart = Math.min(from, fullEnd);
  const duration = Math.max(0.05, fullEnd - segStart);
  const segEnd = segStart + duration;
  const sr = opts.sampleRate;
  const frames = Math.max(1, Math.ceil(duration * sr));
  const left = new Float32Array(frames), right = new Float32Array(frames);
  const keyIntervals = opts.duck ? soundKeyIntervals(episode, { duckOn: opts.duckOn, resolved: resolved.cues }) : [];
  const shiftedKeys = shiftIntervals(keyIntervals, segStart, duration);
  const duckCurves = {};
  for (const bus of ['music', 'ambience']) {
    if (opts.duck && duckDefaults[bus]?.depthDb) duckCurves[bus] = duckEnvelope(shiftedKeys, duration, duckDefaults[bus]);
  }
  const busStats = {};
  for (const cue of resolved.cues) {
    if (cue.start >= fullEnd) continue;
    const rendered = renderRecipe(cue.recipe, cue.params, { seed: cue.seed });
    const srcL = rendered.left, srcR = rendered.right, srcRate = rendered.sampleRate;
    const region = cue.region;
    const regionStart = region ? Math.max(0, region.start) : 0;
    const regionEnd = region ? Math.min(rendered.duration, region.end) : rendered.duration;
    const sourceSpan = Math.max(0, regionEnd - regionStart);
    if (!sourceSpan) continue;
    const audible = Math.min(cue.audioSpan, fullEnd - cue.start);
    if (audible <= 0) continue;
    const absStart = Math.max(cue.start, segStart);
    const absEnd = Math.min(cue.start + audible, segEnd);
    if (absEnd <= absStart) continue;
    const localStart = absStart - cue.start;
    const bus = cue.bus;
    const busGain = dbToLinear((opts.busGains[bus] ?? 0) + (busDefaults[bus] ?? 0) + cue.gainDb);
    const pan = clamp(cue.pan ?? 0, -1, 1);
    const angle = (pan + 1) * Math.PI / 4;
    const gainL = Math.cos(angle) * Math.SQRT2, gainR = Math.sin(angle) * Math.SQRT2;
    const startFrame = Math.round((absStart - segStart) * sr);
    const outFrames = Math.max(0, Math.min(frames - startFrame, Math.ceil((absEnd - absStart) * sr)));
    const curve = duckCurves[bus];
    let energy = 0;
    for (let i = 0; i < outFrames; i++) {
      const t = localStart + i / sr;
      const local = cue.loop ? (t % sourceSpan) : t;
      if (!cue.loop && local >= sourceSpan) break;
      const srcTime = regionStart + local;
      const pos = srcTime * srcRate;
      const idx = Math.floor(pos), frac = pos - idx;
      if (idx >= srcL.length || (idx + 1 >= srcL.length && !cue.loop)) break;
      // The last sample of a loop blends into its first; stopping there would
      // end the bed after a single pass.
      const next = idx + 1 < srcL.length ? idx + 1 : Math.min(srcL.length - 1, Math.floor(regionStart * srcRate));
      const sL = srcL[idx] + (srcL[next] - srcL[idx]) * frac;
      const sR = srcR[idx] + (srcR[next] - srcR[idx]) * frac;
      let env = 1;
      if (cue.fadeIn > 0 && t < cue.fadeIn) env *= t / cue.fadeIn;
      if (cue.fadeOut > 0 && t > audible - cue.fadeOut) env *= Math.max(0, (audible - t) / cue.fadeOut);
      if (curve) env *= sampleCurve(curve, cue.start + t - segStart);
      const g = busGain * env;
      const outL = sL * g * gainL, outR = sR * g * gainR;
      left[startFrame + i] += outL;
      right[startFrame + i] += outR;
      energy += outL * outL + outR * outR;
    }
    const stat = busStats[bus] ??= { cues: 0, energy: 0 };
    stat.cues++; stat.energy += energy;
  }
  // Master: loudness target, soft peak knee, then a hard ceiling guarantee.
  let measured = measure(left, right);
  const ceiling = dbToLinear(opts.ceilingDb);
  let masterGain = 1;
  if (opts.normalize && Number.isFinite(measured.lufs) && measured.lufs > -Infinity) {
    masterGain = dbToLinear(opts.targetLufs - measured.lufs);
    if (measured.peak * masterGain > ceiling) masterGain = ceiling / Math.max(measured.peak, 1e-12);
  } else if (measured.peak > ceiling) masterGain = ceiling / measured.peak;
  if (masterGain !== 1) {
    for (let i = 0; i < frames; i++) { left[i] *= masterGain; right[i] *= masterGain; }
  }
  const knee = ceiling * 0.89;
  const span = Math.max(1e-9, ceiling - knee);
  let limited = 0;
  const softLimit = (sample) => {
    const a = Math.abs(sample);
    if (a <= knee) return sample;
    const limitedAbs = Math.min(ceiling, knee + span * Math.tanh((a - knee) / span));
    return Math.sign(sample) * limitedAbs;
  };
  for (let i = 0; i < frames; i++) {
    if (Math.abs(left[i]) > knee) { left[i] = softLimit(left[i]); limited++; }
    if (Math.abs(right[i]) > knee) { right[i] = softLimit(right[i]); limited++; }
    if (left[i] > ceiling) left[i] = ceiling;
    else if (left[i] < -ceiling) left[i] = -ceiling;
    if (right[i] > ceiling) right[i] = ceiling;
    else if (right[i] < -ceiling) right[i] = -ceiling;
  }
  measured = measure(left, right);
  const wav = encodeWav(left, right, sr);
  const silent = measured.peak < 1e-4;
  const warnings = [...cueWarnings, ...resolved.warnings];
  if (silent) warnings.push({ message: 'Soundtrack mix is silent; no audible non-speech energy was present.' });
  if (limited) warnings.push({ message: `Peak limiter engaged on ${limited} sample(s) to prevent clipping.` });
  return {
    wav, sampleRate: sr, channels: 2, frames, duration: round(duration, 4),
    peak: round(measured.peak, 5), peakDb: round(20 * Math.log10(Math.max(measured.peak, 1e-12)), 2),
    lufs: Number.isFinite(measured.lufs) ? round(measured.lufs, 2) : null,
    targetLufs: opts.targetLufs, ceilingDb: opts.ceilingDb, masterGain: round(masterGain, 4),
    cues: resolved.cues.length, warnings, limitedSamples: limited, silent,
    buses: Object.fromEntries(Object.entries(busStats).map(([bus, stat]) => [bus, { cues: stat.cues, energy: round(stat.energy, 5) }])),
    voice: 'disabled', range: { start: round(segStart, 4), end: round(segStart + duration, 4) },
  };
}

export function verifySoundtrack(mix, { ceilingDb = MIX_DEFAULTS.ceilingDb } = {}) {
  const problems = [];
  const wav = mix?.wav;
  if (!wav || typeof wav.length !== 'number') problems.push('missing WAV bytes');
  if (wav && wav.length >= 44) {
    const tag = (at, n) => String.fromCharCode(...wav.slice(at, at + n));
    if (tag(0, 4) !== 'RIFF' || tag(8, 4) !== 'WAVE') problems.push('WAV header is not RIFF/WAVE');
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
    if (view.getUint16(22, true) !== 2) problems.push('expected stereo soundtrack');
    if (view.getUint32(24, true) !== 48000) problems.push('expected 48 kHz soundtrack');
  } else if (wav) problems.push('WAV is too short');
  const ceiling = dbToLinear(ceilingDb);
  if (Number.isFinite(mix?.peak) && mix.peak > ceiling + 1e-6) problems.push(`peak ${mix.peak} exceeds ceiling`);
  if (mix?.voice && mix.voice !== 'disabled') problems.push('voice synthesis must remain disabled');
  if (mix?.silent) problems.push('exported soundtrack is silent');
  return {
    ok: problems.length === 0,
    problems,
    peak: mix?.peak ?? null,
    peakDb: mix?.peakDb ?? null,
    lufs: mix?.lufs ?? null,
    duration: mix?.duration ?? null,
    voice: 'disabled',
    reviewKind: 'deterministic-audio',
  };
}

export function mixEpisodeWav(episode, options = {}) {
  return mixEpisode(episode, options).wav;
}

// Full render helper: resolves episode cues / episode.sound / station.sound /
// soundMix option, mixes one WAV for [from, to) and returns mixer metadata.
// Returns null when nothing should be mixed (silent default).
export function mixEpisodeSoundtrack(episode, options = {}) {
  const { station, soundMix, from = 0, to, ...overrides } = options;
  const plan = resolveEpisodeSound(episode, { station, soundMix });
  if (!plan.enabled) return null;
  const end = Number.isFinite(to) ? to : Math.max(episodeDuration(episode), 0.05);
  const maxSeconds = Math.max(end, 0.05);
  const scored = { ...episode, soundCues: plan.cues };
  const mix = mixEpisode(scored, { ...plan.mixOptions, ...overrides, from, maxSeconds });
  return { ...mix, source: plan.source, warnings: [...plan.warnings, ...mix.warnings] };
}

export {
  catalog, searchCatalog, getRecipe, applyCueRecipe, deriveSoundCues, cueRecipeList, cueRecipeCues, soundLimits,
  resolveEpisodeSound, planCuePlayback, normalizeSoundMix, normalizeSoundSettings, normalizeMixerCues,
  validateEpisodeSoundCues, isTimelineCueList, libraryCuesToTimeline, appendEpisodeCues,
};
