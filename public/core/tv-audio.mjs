// One playback head per page. The episode clock, not the media element, is authoritative.
// Line audio (existing WAV data URIs) and non-speech procedural sound cues are
// scheduled against that clock. Voice synthesis never happens in the browser;
// sound stays silent until the page's sound toggle is enabled by a user gesture.
import { planCuePlayback, duckAt } from '../../lib/sound-episode.mjs';
import { renderRecipe } from '../../lib/sound-library.mjs';
import { busDefaults } from '../../lib/sound-cues.mjs';

let player, source, activeLine, attempt;

export function syncAudio(episode, tSeconds, playing) {
  let offset = tSeconds;
  let line;
  if (Number.isFinite(offset) && offset >= 0) {
    for (const item of episode?.lines ?? []) {
      if (offset < item.duration) {
        line = item;
        break;
      }
      offset -= item.duration;
    }
  }
  const clip = line?.audio;
  if (typeof clip !== 'string' || !clip.startsWith('data:audio/wav;base64,')) {
    if (source) {
      player.pause();
      player.removeAttribute('src');
      player.load();
      source = activeLine = attempt = null;
    }
    return;
  }

  player ??= new Audio();
  const changed = activeLine !== line || source !== clip;
  if (source !== clip) {
    player.pause();
    player.src = source = clip;
    attempt = null;
  }
  activeLine = line;
  const pastEnd = Number.isFinite(player.duration) && offset >= player.duration;
  if (!playing || pastEnd) player.pause();
  if (pastEnd || player.error) return;
  if (changed || Math.abs(player.currentTime - offset) > (playing ? 0.12 : 0.001)) {
    player.currentTime = offset;
  }
  if (playing && player.paused && !attempt) {
    // A browser can reject autoplay until the next user gesture.
    const pending = player.play();
    attempt = pending;
    pending?.catch(() => {}).finally(() => { if (attempt === pending) attempt = null; });
  }
}

// ---------------------------------------------------------------------------
// Non-speech cue playback (pure helpers + WebAudio player)
// ---------------------------------------------------------------------------

const BROWSER_MASTER_TRIM = 0.65; // headroom for summed preview cues before the master compressor
const JUMP_BACK = 0.05, JUMP_FORWARD = 0.6, LOOKAHEAD = 0.02;
const round4 = n => Math.round(n * 10000) / 10000;

// Deterministic: cues that begin while the episode clock advances from fromT to toT.
export function cueStartsBetween(plan, fromT, toT) {
  if (!plan || !(toT > fromT)) return [];
  return plan.cues
    .filter(cue => cue.start > fromT && cue.start <= toT && cue.end > cue.start)
    .sort((a, b) => a.start - b.start || a.index - b.index)
    .map(cue => ({ index: cue.index, recipe: cue.recipe, at: round4(cue.start), offset: 0 }));
}

// Deterministic: cues already sounding at episode time t (seek / late join).
export function cuesResumeAt(plan, t) {
  if (!plan || !Number.isFinite(t) || t < 0) return [];
  return plan.cues
    .filter(cue => cue.start <= t && cue.end > t)
    .sort((a, b) => a.start - b.start || a.index - b.index)
    .map(cue => ({ index: cue.index, recipe: cue.recipe, at: round4(cue.start), offset: round4(t - cue.start) }));
}

function planSignature(episode, station) {
  return JSON.stringify([
    (episode?.lines ?? []).map(l => [l.duration, l.silent ?? false, typeof l.text === 'string' ? l.text.trim().length : 0]),
    episode?.soundCues ?? null,
    episode?.sound ?? null,
    station?.sound ?? null,
  ]);
}

// Envelope multiplier over the cue's audible span (fades match the WAV mixer).
function cueEnvelope(cue, localT) {
  let env = 1;
  if (cue.fadeIn > 0 && localT < cue.fadeIn) env *= Math.max(0, localT / cue.fadeIn);
  if (cue.fadeOut > 0 && localT > cue.audioSpan - cue.fadeOut) env *= Math.max(0, (cue.audioSpan - localT) / cue.fadeOut);
  return env;
}

export function createCuePlayer(env = {}) {
  const createContext = env.createContext ?? (() => {
    const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    return Ctor ? new Ctor() : null;
  });
  const render = env.renderRecipe ?? renderRecipe;
  let ctx = null, master = null, buses = {}, voices = new Map(), rendered = new Map();
  let currentKey = null, currentPlan = null, lastT = null, contextCreations = 0;

  function ensureContext() {
    if (ctx) return ctx;
    ctx = createContext();
    if (!ctx) return null;
    contextCreations++;
    master = ctx.createGain();
    master.gain.value = 1;
    // Browser preview has no offline limiter; a gentle compressor keeps summed
    // cues from clipping when several SFX land together. Voice stays off.
    if (typeof ctx.createDynamicsCompressor === 'function') {
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.5;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.12;
      master.connect(limiter);
      limiter.connect(ctx.destination);
    } else {
      master.connect(ctx.destination);
    }
    for (const bus of ['music', 'ambience', 'sfx', 'dialogue']) {
      const node = ctx.createGain();
      node.gain.value = 10 ** ((busDefaults[bus] ?? 0) / 20);
      node.connect(master);
      buses[bus] = node;
    }
    if (ctx.state === 'suspended') ctx.resume?.()?.catch?.(() => {});
    return ctx;
  }

  function bufferFor(cue) {
    const key = `${cue.recipe}|${JSON.stringify(cue.params ?? {})}|${cue.seed ?? ''}`;
    let entry = rendered.get(key);
    if (!entry) {
      const r = render(cue.recipe, cue.params ?? {}, { seed: cue.seed });
      const buffer = ctx.createBuffer(2, r.left.length, r.sampleRate);
      if (buffer.copyToChannel) {
        buffer.copyToChannel(r.left, 0);
        buffer.copyToChannel(r.right, 1);
      } else if (buffer.getChannelData) {
        buffer.getChannelData(0).set(r.left);
        buffer.getChannelData(1).set(r.right);
      }
      entry = { buffer, duration: r.left.length / r.sampleRate };
      rendered.set(key, entry);
    }
    return entry;
  }

  function stopVoice(voice, immediate = false) {
    try {
      if (immediate) voice.src.stop();
      else voice.src.stop(ctx.currentTime + 0.03);
    } catch { /* already stopped */ }
    try { voice.src.disconnect(); voice.gain.disconnect(); voice.pan?.disconnect(); } catch {}
  }

  function stopAll(immediate = true) {
    for (const voice of voices.values()) stopVoice(voice, immediate);
    voices.clear();
  }

  function startVoice(cue, episodeT, plan) {
    const audioCtx = ensureContext();
    if (!audioCtx) return false;
    if (voices.has(cue.index)) return true;
    const offsetInCue = Math.max(0, episodeT - cue.start);
    if (offsetInCue >= cue.audioSpan) return false;
    const { buffer, duration } = bufferFor(cue);
    const regionStart = cue.region ? Math.max(0, cue.region.start) : 0;
    const regionEnd = cue.region ? Math.min(duration, cue.region.end) : duration;
    const span = Math.max(0, regionEnd - regionStart);
    if (!span) return false;
    const remaining = cue.audioSpan - offsetInCue;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    let playOffset, stopAfter;
    if (cue.loop) {
      src.loop = true;
      src.loopStart = regionStart;
      src.loopEnd = regionEnd;
      playOffset = regionStart + (offsetInCue % span);
      stopAfter = remaining;
    } else {
      playOffset = regionStart + Math.min(offsetInCue, span);
      stopAfter = Math.min(remaining, span - (playOffset - regionStart));
      if (stopAfter <= 0.001) return false;
    }
    const gain = audioCtx.createGain();
    const base = 10 ** (cue.gainDb / 20) * BROWSER_MASTER_TRIM; // bus fader/duck lives on the bus node
    const when = audioCtx.currentTime + LOOKAHEAD;
    const endLocal = offsetInCue + stopAfter;
    const fadeOutStart = cue.fadeOut > 0 ? cue.audioSpan - cue.fadeOut : Infinity;
    let cursor = offsetInCue;
    gain.gain.setValueAtTime(base * cueEnvelope(cue, cursor), when);
    if (cue.fadeIn > 0 && offsetInCue < cue.fadeIn && cue.fadeIn < endLocal) {
      gain.gain.linearRampToValueAtTime(base, when + (cue.fadeIn - offsetInCue));
      cursor = cue.fadeIn;
    }
    if (cue.fadeOut > 0 && fadeOutStart > cursor && fadeOutStart < endLocal) {
      gain.gain.setValueAtTime(base, when + (fadeOutStart - offsetInCue));
    }
    if (cue.fadeOut > 0 && fadeOutStart < endLocal) {
      gain.gain.linearRampToValueAtTime(base * cueEnvelope(cue, endLocal), when + stopAfter);
    } else {
      gain.gain.setValueAtTime(base, when + stopAfter);
    }
    let tail = gain;
    let panNode = null;
    if (cue.pan && typeof audioCtx.createStereoPanner === 'function') {
      panNode = audioCtx.createStereoPanner();
      panNode.pan.value = Math.max(-1, Math.min(1, cue.pan));
      gain.connect(panNode);
      tail = panNode;
    }
    tail.connect(buses[cue.bus] ?? buses.sfx);
    src.connect(gain);
    src.start(when, playOffset);
    src.stop(when + stopAfter + 0.03);
    voices.set(cue.index, { src, gain, pan: panNode, end: cue.start + endLocal });
    return true;
  }

  function updateDuck(plan, t) {
    if (!ctx) return;
    for (const bus of ['music', 'ambience']) {
      const factor = duckAt(plan.keyIntervals, t, bus);
      const node = buses[bus];
      if (!node) continue;
      const target = (10 ** ((busDefaults[bus] ?? 0) / 20)) * factor;
      try { node.gain.setTargetAtTime(target, ctx.currentTime, 0.08); } catch { node.gain.value = target; }
    }
  }

  // Call every render tick with the authoritative episode clock. Returns the
  // playback plan (or null when disabled/silent) for callers and tests.
  function sync(episode, tSeconds, enabled, options = {}) {
    if (!enabled || !Number.isFinite(tSeconds) || tSeconds < 0) {
      stopAll(true);
      lastT = null;
      return null;
    }
    const key = planSignature(episode, options.station);
    if (key !== currentKey || !currentPlan) {
      currentKey = key;
      currentPlan = planCuePlayback(episode, { station: options.station });
      stopAll(true);
      lastT = null;
    }
    const plan = currentPlan;
    if (!plan.cues.length) { stopAll(true); lastT = tSeconds; return plan; }
    const audioCtx = ensureContext();
    if (!audioCtx) return plan; // No WebAudio (e.g. tests/headless env): plan only.
    const jumped = lastT === null || tSeconds < lastT - JUMP_BACK || tSeconds > lastT + JUMP_FORWARD;
    if (jumped) {
      stopAll(true);
      for (const item of cuesResumeAt(plan, tSeconds)) startVoice(plan.cues[item.index], tSeconds, plan);
    } else if (tSeconds > lastT) {
      for (const item of cueStartsBetween(plan, lastT, tSeconds)) startVoice(plan.cues[item.index], tSeconds, plan);
    }
    for (const [index, voice] of voices) {
      if (tSeconds >= voice.end - 0.015) {
        stopVoice(voice); voices.delete(index);
      }
    }
    updateDuck(plan, tSeconds);
    lastT = tSeconds;
    return plan;
  }

  return {
    sync,
    stop() { stopAll(true); lastT = null; currentKey = null; currentPlan = null; },
    state: () => ({
      enabled: Boolean(ctx), voices: voices.size, lastT, cues: currentPlan?.cues.length ?? 0,
      contextCreations, voiceSynthesis: false,
    }),
  };
}

const defaultCuePlayer = createCuePlayer();

export function syncSoundCues(episode, tSeconds, enabled, options = {}) {
  return defaultCuePlayer.sync(episode, tSeconds, enabled, options);
}
export function stopSoundCues() { defaultCuePlayer.stop(); }
export function cuePlayerState() { return defaultCuePlayer.state(); }
