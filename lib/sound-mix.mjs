// Deterministic non-speech soundtrack mixer. Renders procedural recipes from
// lib/sound-library.mjs, resolves cue sheets from lib/sound-cues.mjs, applies
// bus faders, fades, pan, speech-keyed ducking, peak ceiling and loudness
// normalization, and returns 48 kHz 16-bit stereo WAV bytes. Voice stays off.
import {
  SOUND_SAMPLE_RATE, renderRecipe, encodeWav, catalog, searchCatalog, getRecipe,
} from './sound-library.mjs';
import {
  resolveSoundCues, soundKeyIntervals, duckEnvelope, sampleCurve, busDefaults, duckDefaults,
  soundLimits, episodeDuration, applyCueRecipe, deriveSoundCues, cueRecipeList,
} from './sound-cues.mjs';

export const MIX_DEFAULTS = Object.freeze({
  sampleRate: SOUND_SAMPLE_RATE, targetLufs: -16, ceilingDb: -1, duck: true, duckOn: 'all',
  maxSeconds: 300, busGains: {}, normalize: true,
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

export function mixEpisode(episode, options = {}) {
  const opts = { ...MIX_DEFAULTS, ...options };
  if (!Number.isFinite(opts.sampleRate) || opts.sampleRate < 8000 || opts.sampleRate > 96000) throw new Error('Invalid sample rate');
  if (!Number.isFinite(opts.ceilingDb) || opts.ceilingDb > 0 || opts.ceilingDb < -24) throw new Error('ceilingDb must be -24..0');
  if (!Number.isFinite(opts.targetLufs) || opts.targetLufs < -40 || opts.targetLufs > -5) throw new Error('targetLufs must be -40..-5');
  const resolved = resolveSoundCues(episode);
  const episodeSeconds = episodeDuration(episode);
  const cueEnd = resolved.cues.reduce((max, cue) => Math.max(max, cue.timelineEnd), 0);
  const duration = Math.min(opts.maxSeconds, Math.max(episodeSeconds > 0 ? episodeSeconds : cueEnd, 0.05));
  const sr = opts.sampleRate;
  const frames = Math.max(1, Math.ceil(duration * sr));
  const left = new Float32Array(frames), right = new Float32Array(frames);
  const keyIntervals = opts.duck ? soundKeyIntervals(episode, { duckOn: opts.duckOn, resolved: resolved.cues }) : [];
  const duckCurves = {};
  for (const bus of ['music', 'ambience']) {
    if (opts.duck && duckDefaults[bus]?.depthDb) duckCurves[bus] = duckEnvelope(keyIntervals, duration, duckDefaults[bus]);
  }
  const busStats = {};
  for (const cue of resolved.cues) {
    if (cue.start >= duration) continue;
    const rendered = renderRecipe(cue.recipe, cue.params, { seed: cue.seed });
    const srcL = rendered.left, srcR = rendered.right, srcRate = rendered.sampleRate;
    const region = cue.region;
    const regionStart = region ? Math.max(0, region.start) : 0;
    const regionEnd = region ? Math.min(rendered.duration, region.end) : rendered.duration;
    const sourceSpan = Math.max(0, regionEnd - regionStart);
    if (!sourceSpan) continue;
    const audible = Math.min(cue.audioSpan, duration - cue.start);
    if (audible <= 0) continue;
    const bus = cue.bus;
    const busGain = dbToLinear((opts.busGains[bus] ?? 0) + (busDefaults[bus] ?? 0) + cue.gainDb);
    const pan = clamp(cue.pan ?? 0, -1, 1);
    const angle = (pan + 1) * Math.PI / 4;
    const gainL = Math.cos(angle) * Math.SQRT2, gainR = Math.sin(angle) * Math.SQRT2;
    const startFrame = Math.round(cue.start * sr);
    const outFrames = Math.min(frames - startFrame, Math.ceil(audible * sr));
    const curve = duckCurves[bus];
    let energy = 0;
    for (let i = 0; i < outFrames; i++) {
      const t = i / sr;
      const local = cue.loop ? (t % sourceSpan) : t;
      if (!cue.loop && local >= sourceSpan) break;
      const srcTime = regionStart + local;
      const pos = srcTime * srcRate;
      const idx = Math.floor(pos), frac = pos - idx;
      if (idx + 1 >= srcL.length) break;
      const sL = srcL[idx] + (srcL[idx + 1] - srcL[idx]) * frac;
      const sR = srcR[idx] + (srcR[idx + 1] - srcR[idx]) * frac;
      let env = 1;
      if (cue.fadeIn > 0 && t < cue.fadeIn) env *= t / cue.fadeIn;
      if (cue.fadeOut > 0 && t > audible - cue.fadeOut) env *= Math.max(0, (audible - t) / cue.fadeOut);
      if (curve) env *= sampleCurve(curve, cue.start + t);
      const g = busGain * env;
      const outL = sL * g * gainL, outR = sR * g * gainR;
      left[startFrame + i] += outL;
      right[startFrame + i] += outR;
      energy += outL * outL + outR * outR;
    }
    const stat = busStats[bus] ??= { cues: 0, energy: 0 };
    stat.cues++; stat.energy += energy;
  }
  // Master: loudness target then peak ceiling (hard ceiling guarantee).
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
  measured = measure(left, right);
  const wav = encodeWav(left, right, sr);
  return {
    wav, sampleRate: sr, channels: 2, frames, duration: round(duration, 4),
    peak: round(measured.peak, 5), peakDb: round(20 * Math.log10(Math.max(measured.peak, 1e-12)), 2),
    lufs: Number.isFinite(measured.lufs) ? round(measured.lufs, 2) : null,
    targetLufs: opts.targetLufs, ceilingDb: opts.ceilingDb, masterGain: round(masterGain, 4),
    cues: resolved.cues.length, warnings: resolved.warnings,
    buses: Object.fromEntries(Object.entries(busStats).map(([bus, stat]) => [bus, { cues: stat.cues, energy: round(stat.energy, 5) }])),
    voice: 'disabled',
  };
}

export function mixEpisodeWav(episode, options = {}) {
  return mixEpisode(episode, options).wav;
}

export { catalog, searchCatalog, getRecipe, applyCueRecipe, deriveSoundCues, cueRecipeList, soundLimits };
