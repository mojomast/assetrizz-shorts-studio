// Deterministic procedural sound library for AssetRizz Studio / RizzTV.
// Pure JavaScript (no Node or browser globals) so the exact same recipes render
// for HTTP previews, WAV/MP4 exports and the browser sound-cue player.
// Every sound is original synthesis: no samples, downloads or copyrighted assets.

export const LIBRARY_VERSION = 1;
export const SOUND_SAMPLE_RATE = 48000;
const SR = SOUND_SAMPLE_RATE;
const TAU = Math.PI * 2;

export const soundCategories = [
  'footsteps', 'doors', 'drawers', 'kitchen', 'ambience', 'weather', 'crowd', 'impacts',
  'objects', 'phone', 'gameshow', 'station', 'commercial', 'music', 'transitions',
  'submarine', 'animals', 'vehicles',
];

export const busForCategory = {
  footsteps: 'sfx', doors: 'sfx', drawers: 'sfx', kitchen: 'sfx', ambience: 'ambience',
  weather: 'ambience', crowd: 'sfx', impacts: 'sfx', objects: 'sfx', phone: 'sfx',
  gameshow: 'sfx', station: 'sfx', commercial: 'sfx', music: 'music', transitions: 'sfx',
  submarine: 'sfx', animals: 'sfx', vehicles: 'sfx',
};

// ---------------------------------------------------------------------------
// Deterministic randomness
// ---------------------------------------------------------------------------

export function hashSeed(...parts) {
  const text = parts.map(p => typeof p === 'string' ? p : JSON.stringify(p)).join('|');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed >>> 0);
  const r = () => next();
  r.range = (a, b) => a + (b - a) * next();
  r.int = (a, b) => Math.floor(a + (b - a + 1) * next());
  r.pick = list => list[Math.min(list.length - 1, Math.floor(next() * list.length))];
  r.bi = () => next() * 2 - 1;
  r.chance = p => next() < p;
  r.sub = name => makeRng(hashSeed(seed, name));
  return r;
}

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

// ---------------------------------------------------------------------------
// Buffers, mixing helpers
// ---------------------------------------------------------------------------

const sec = s => Math.max(1, Math.round(s * SR));
const db = d => Math.pow(10, d / 20);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

function stereoBuf(seconds) {
  const n = sec(seconds);
  return { l: new Float32Array(n), r: new Float32Array(n) };
}

function fitStereo(b, seconds) {
  const n = sec(seconds);
  if (b.l.length === n && b.r.length === n) return b;
  const l = new Float32Array(n), r = new Float32Array(n);
  l.set(b.l.subarray(0, Math.min(n, b.l.length)));
  r.set(b.r.subarray(0, Math.min(n, b.r.length)));
  return { l, r };
}

function addMono(b, m, at = 0, gain = 1, pan = 0) {
  const gl = (pan > 0 ? 1 - pan : 1) * gain, gr = (pan < 0 ? 1 + pan : 1) * gain;
  const start = Math.round(at * SR), L = b.l, R = b.r, n = L.length;
  for (let i = 0; i < m.length; i++) {
    const j = start + i;
    if (j < 0) continue;
    if (j >= n) break;
    L[j] += m[i] * gl; R[j] += m[i] * gr;
  }
}

function addStereo(b, s, at = 0, gain = 1) {
  const start = Math.round(at * SR), n = b.l.length;
  for (let i = 0; i < s.l.length; i++) {
    const j = start + i;
    if (j < 0) continue;
    if (j >= n) break;
    b.l[j] += s.l[i] * gain; b.r[j] += s.r[i] * gain;
  }
}

function panStereo(m, pan = 0) {
  const gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
  const l = new Float32Array(m.length), r = new Float32Array(m.length);
  for (let i = 0; i < m.length; i++) { l[i] = m[i] * gl; r[i] = m[i] * gr; }
  return { l, r };
}

// Continuous-bed loop: the continuation past `seconds` is crossfaded into the
// head, so the end flows into the start with no seam (input length N+F).
function wrapTail(b, seconds) {
  const n = sec(seconds), F = Math.max(1, Math.min(n, b.l.length - n));
  const out = { l: new Float32Array(n), r: new Float32Array(n) };
  for (const [src, dst] of [[b.l, out.l], [b.r, out.r]]) {
    for (let i = 0; i < F; i++) {
      const w = smooth((i + 1) / (F + 1));
      dst[i] = src[i] * w + src[n + i] * (1 - w);
    }
    for (let i = F; i < n; i++) dst[i] = src[i];
  }
  return out;
}

// Rhythmic loop with a downbeat at 0: material past `seconds` (ring-outs,
// reverb tails) is folded back additively so the downbeat stays intact.
function wrapAdd(b, seconds) {
  const n = sec(seconds), L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < b.l.length; i++) { const j = i % n; L[j] += b.l[i]; R[j] += b.r[i]; }
  return { l: L, r: R };
}

// Crossfade the extra tail (input length N+F) into the head, leaving N frames
// whose end flows naturally into their start.
function seamless(b, seconds, fade = 0.35) {
  const N = sec(seconds), F = Math.max(1, Math.min(N, sec(fade)));
  const out = { l: new Float32Array(N), r: new Float32Array(N) };
  for (const [src, dst] of [[b.l, out.l], [b.r, out.r]]) {
    for (let i = 0; i < F; i++) {
      const w = smooth((i + 1) / (F + 1));
      dst[i] = src[i] * w + src[N + i] * (1 - w);
    }
    for (let i = F; i < N; i++) dst[i] = src[i];
  }
  return out;
}

function edgeFade(l, r, inMs = 1.5, outMs = 6) {
  const ni = Math.min(l.length, Math.round(inMs * SR / 1000)), no = Math.min(l.length, Math.round(outMs * SR / 1000));
  for (let i = 0; i < ni; i++) { const w = smooth((i + 0.5) / ni); l[i] *= w; r[i] *= w; }
  for (let i = 0; i < no; i++) { const w = smooth((i + 0.5) / no); l[l.length - 1 - i] *= w; r[r.length - 1 - i] *= w; }
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

class BQ {
  constructor(type, f, q = 0.7071, gainDb = 0) {
    const w0 = TAU * clamp(f, 12, SR * 0.47) / SR, c = Math.cos(w0), s = Math.sin(w0);
    const alpha = s / (2 * q), A = Math.pow(10, gainDb / 40);
    let b0, b1, b2, a0 = 1 + alpha, a1 = -2 * c, a2 = 1 - alpha;
    switch (type) {
      case 'lp': b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; break;
      case 'hp': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; break;
      case 'bp': b0 = alpha; b1 = 0; b2 = -alpha; break;
      case 'notch': b0 = 1; b1 = -2 * c; b2 = 1; break;
      case 'peak': b0 = 1 + alpha * A; b1 = -2 * c; b2 = 1 - alpha * A; a0 = 1 + alpha / A; a1 = -2 * c; a2 = 1 - alpha / A; break;
      case 'hs': {
        const sq = 2 * Math.sqrt(A) * alpha;
        b0 = A * ((A + 1) + (A - 1) * c + sq); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - sq);
        a0 = (A + 1) - (A - 1) * c + sq; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - sq; break;
      }
      case 'ls': {
        const sq = 2 * Math.sqrt(A) * alpha;
        b0 = A * ((A + 1) - (A - 1) * c + sq); b1 = 2 * A * ((A - 1) - (A + 1) * c); b2 = A * ((A + 1) - (A - 1) * c - sq);
        a0 = (A + 1) + (A - 1) * c + sq; a1 = -2 * ((A - 1) + (A + 1) * c); a2 = (A + 1) + (A - 1) * c - sq; break;
      }
      default: b0 = 1; b1 = 0; b2 = 0;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; this.z1 = 0; this.z2 = 0;
  }
  step(x) {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
  run(buf) { for (let i = 0; i < buf.length; i++) buf[i] = this.step(buf[i]); return buf; }
}

const bq = (buf, type, f, q, gainDb) => new BQ(type, f, q, gainDb).run(buf);
const bqCopy = (buf, type, f, q, gainDb) => {
  const out = Float32Array.from(buf); return new BQ(type, f, q, gainDb).run(out);
};

// Chamberlin state-variable band-pass with per-sample center frequency.
function sweepBP(src, q, freqAt, gain = 1) {
  const n = src.length, out = new Float32Array(n);
  const damp = 1 / Math.max(0.5, q);
  let low = 0, band = 0;
  for (let i = 0; i < n; i++) {
    const f = 2 * Math.sin(Math.PI * clamp(freqAt(i / n, i), 20, SR / 7.5) / SR);
    low += f * band;
    const high = src[i] - low - damp * band;
    band += f * high;
    out[i] = band * gain;
  }
  return out;
}

// Time-varying one-pole low-pass.
function sweepLP(src, alphaAt) {
  const out = new Float32Array(src.length);
  let y = 0;
  for (let i = 0; i < src.length; i++) {
    const a = clamp(alphaAt(i / src.length, i), 0.0005, 0.999);
    y += a * (src[i] - y);
    out[i] = y;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Noise sources
// ---------------------------------------------------------------------------

function white(n, rng) {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = rng() * 2 - 1;
  return out;
}

function pink(n, rng) {
  const out = new Float32Array(n);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < n; i++) {
    const w = rng() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520; b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return out;
}

function brown(n, rng) {
  const out = new Float32Array(n);
  let y = 0;
  for (let i = 0; i < n; i++) { y = (y + (rng() * 2 - 1) * 0.02) * 0.998; out[i] = y * 3.5; }
  return out;
}

// Percussive noise burst with optional filter.
function burst(seconds, rng, { type = 'bp', f = 1800, q = 0.8, attack = 0.002, tau = 0.05, gain = 1, lp = 0, hp = 0 } = {}) {
  const n = sec(seconds), out = new Float32Array(n);
  const att = Math.max(1, Math.round(attack * SR)), k = Math.exp(-1 / Math.max(1, tau * SR));
  let env = 1;
  for (let i = 0; i < n; i++) {
    const w = rng() * 2 - 1;
    if (i < att) env = smooth((i + 1) / att);
    else env *= k;
    out[i] = w * env;
  }
  if (type) bq(out, type, f, q);
  if (lp) bq(out, 'lp', lp, 0.707);
  if (hp) bq(out, 'hp', hp, 0.707);
  if (gain !== 1) for (let i = 0; i < n; i++) out[i] *= gain;
  return out;
}

// ---------------------------------------------------------------------------
// Tonal and physical-model helpers
// ---------------------------------------------------------------------------

function polyBlep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}

// One band-limited synth note. Frequency glides, vibrato and envelopes are
// amplitude/phase controls only, so it stays stable at any pitch.
function noteMono(freq, seconds, opts = {}) {
  const {
    wave = 'saw', gain = 1, attack = 0.005, decay = 0, sustain = 1, release = 0.04,
    vibrato = 0, vibratoRate = 5.5, vibratoDelay = 0, detune = 0, fmRatio = 2, fmIndex = 0, fmDecay = 0,
    glideFrom = 0, glideTime = 0.04, lp = 0, lpQ = 0.7, phase0 = 0,
  } = opts;
  const n = sec(seconds), out = new Float32Array(n);
  const f = freq * Math.pow(2, detune / 1200);
  const attN = Math.max(1, Math.round(attack * SR)), decN = Math.max(1, decay * SR);
  const relN = Math.max(1, Math.min(n, Math.round(release * SR))), holdEnd = n - relN;
  let phase = phase0 % 1;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let fr = f;
    if (glideFrom) fr = glideFrom * Math.pow(freq / glideFrom, smooth(clamp(t / Math.max(1e-4, glideTime), 0, 1)));
    if (vibrato && t >= vibratoDelay) fr *= 1 + vibrato * Math.sin(TAU * vibratoRate * Math.max(0, t - vibratoDelay));
    const dt = fr / SR;
    phase += dt; if (phase >= 1) phase -= 1;
    let s;
    if (wave === 'sine') s = Math.sin(TAU * phase);
    else if (wave === 'tri') s = 1 - 4 * Math.abs(phase - 0.5);
    else if (wave === 'saw') s = 2 * phase - 1 - polyBlep(phase, dt);
    else if (wave === 'square') s = (phase < 0.5 ? 1 : -1) + polyBlep(phase, dt) - polyBlep((phase + 0.5) % 1, dt);
    else if (wave === 'fm') {
      const idx = fmIndex * Math.exp(-t / Math.max(1e-4, fmDecay || 1e9));
      s = Math.sin(TAU * phase + idx * Math.sin(TAU * phase * fmRatio));
    } else s = Math.sin(TAU * phase);
    let env = i < attN ? smooth((i + 1) / attN) : 1;
    if (decay > 0 && i >= attN) env *= sustain + (1 - sustain) * Math.exp(-(i - attN) / decN);
    if (i >= holdEnd) env *= 0.5 + 0.5 * Math.cos(Math.PI * (i - holdEnd + 1) / relN);
    out[i] = s * env * gain;
  }
  if (lp) bq(out, 'lp', lp, lpQ);
  return out;
}

// Exponentially decaying sine with optional pitch glide.
function thumpMono(seconds, { f0 = 90, f1 = 50, dropTau = 0.04, tau = 0.15, attack = 0.002, gain = 1, phase = 0 } = {}) {
  const n = sec(seconds), out = new Float32Array(n), att = Math.max(1, Math.round(attack * SR));
  let ph = phase;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / dropTau);
    ph += TAU * f / SR;
    let env = Math.exp(-t / tau);
    if (i < att) env *= smooth((i + 1) / att);
    out[i] = Math.sin(ph) * env * gain;
  }
  return out;
}

// Sum of exponentially decaying partials: modes = [[freq, amp, tau], ...].
function modalMono(seconds, modes, { attack = 0.0008, gain = 1, detune = 0, rngModes = null } = {}) {
  const n = sec(seconds), out = new Float32Array(n), att = Math.max(1, Math.round(attack * SR));
  for (const [f, amp, tau] of modes) {
    if (!(f > 8) || f >= SR * 0.47) continue;
    const w = TAU * f / SR, k = Math.exp(-1 / Math.max(1, tau * SR));
    const ph = rngModes ? rngModes() * TAU : 0;
    let env = amp;
    for (let i = 0; i < n; i++) { out[i] += env * Math.sin(w * i + ph); env *= k; }
  }
  if (detune) { /* reserved */ }
  for (let i = 0; i < att && i < n; i++) out[i] *= smooth((i + 1) / att);
  if (gain !== 1) for (let i = 0; i < n; i++) out[i] *= gain;
  return out;
}

// Karplus-Strong plucked string.
function pluck(freq, seconds, { decay = 0.995, damp = 0.5, gain = 1, rng, bright = 0.5, pick = 0.2 } = {}) {
  const n = sec(seconds), out = new Float32Array(n);
  const len = Math.max(2, Math.round(SR / freq));
  const ring = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const w = rng() * 2 - 1;
    lp += (bright / 0.5) * 0.5 * (w - lp);
    ring[i] = lp;
  }
  // simple pick-position comb to soften or brighten the excitation
  if (pick > 0) { const d = Math.max(1, Math.round(len * pick)); const c = ring.slice(); for (let i = 0; i < len; i++) ring[i] = c[i] - 0.6 * c[(i + d) % len]; }
  let idx = 0, prev = 0;
  const release = Math.round(Math.min(n * 0.2, 0.03 * SR));
  for (let i = 0; i < n; i++) {
    const cur = ring[idx];
    const filtered = damp * cur + (1 - damp) * prev;
    prev = cur;
    ring[idx] = filtered * decay;
    idx++; if (idx >= len) idx = 0;
    let env = 1;
    if (i > n - release) env = smooth((n - i) / release);
    out[i] = cur * gain * env;
  }
  return out;
}

// Two-operator bell / mallet tone.
function bellMono(seconds, base, { ratios = [1, 2.76, 5.4, 8.93], amps = [1, 0.45, 0.22, 0.1], taus = [0.9, 0.45, 0.22, 0.12], gain = 1, strike = 0.25, rng, pitchDrop = 0 } = {}) {
  const n = sec(seconds), out = new Float32Array(n), att = Math.max(1, Math.round(0.001 * SR));
  for (let m = 0; m < ratios.length; m++) {
    const f = base * ratios[m];
    if (f >= SR * 0.45) continue;
    const w = TAU * f / SR, k = Math.exp(-1 / (Math.max(0.01, taus[m] ?? 0.2) * SR));
    let env = amps[m] ?? 0.2;
    for (let i = 0; i < n; i++) { out[i] += env * Math.sin(w * i); env *= k; }
  }
  if (strike && rng) {
    const b = burst(Math.min(seconds, 0.05), rng, { type: 'bp', f: Math.min(7000, base * 2.2), q: 0.9, tau: 0.006, gain: strike * 4 });
    for (let i = 0; i < b.length && i < n; i++) out[i] += b[i];
  }
  for (let i = 0; i < att && i < n; i++) out[i] *= smooth((i + 1) / att);
  if (gain !== 1) for (let i = 0; i < n; i++) out[i] *= gain;
  return out;
}

// Metallic struck plate / pot / tray: inharmonic partials.
function metalMono(seconds, base, rng, { size = 1, gain = 1, spread = 1, tau = 0.9, strike = 0.4, ratios = [1, 1.59, 2.14, 2.65, 3.16, 4.2, 5.43, 6.8] } = {}) {
  const modes = [], rr = rng.sub ? rng.sub('metal') : rng;
  for (let m = 0; m < ratios.length; m++) {
    const detune = 1 + (rr() - 0.5) * 0.02 * spread;
    modes.push([base * ratios[m] * detune, (1 / (1 + m * 0.45)) * (m % 2 ? 0.8 : 1), tau * (0.95 - m * 0.085) * (0.8 + 0.4 * rr())]);
  }
  const out = modalMono(seconds, modes, { gain, attack: 0.0008 });
  const n = out.length;
  if (strike) {
    const b = burst(Math.min(seconds, 0.08), rng.sub ? rng.sub('strike') : rng, { type: 'bp', f: Math.min(9000, base * 3.2), q: 0.7, tau: 0.012 * size, gain: strike });
    for (let i = 0; i < b.length && i < n; i++) out[i] += b[i];
  }
  return out;
}

// Ceramic plate / cup clink.
function clinkMono(seconds, base, rng, { tau = 0.16, gain = 1, strike = 0.35 } = {}) {
  const ratios = [1, 1.48, 2.1, 2.73, 3.4, 4.61];
  const modes = ratios.map((r, m) => [base * r * (1 + (rng() - 0.5) * 0.03), 1 / (1 + m * 0.6), tau * (1 - m * 0.13)]);
  const out = modalMono(seconds, modes, { gain });
  if (strike) {
    const b = burst(Math.min(seconds, 0.05), rng, { type: 'bp', f: Math.min(9000, base * 1.8), q: 0.8, tau: 0.006, gain: strike * 2.5 });
    for (let i = 0; i < b.length && i < out.length; i++) out[i] += b[i];
  }
  return out;
}

// Human-ish formant voice: glottal pulse source through parallel band-passes,
// shaped into syllables. Used for babble, laughter and crowd reactions.
function formantVoice(seconds, rng, opts = {}) {
  const {
    pitch = 140, pitchEnd = pitch, formants = [[700, 7, 1], [1200, 9, 0.7], [2600, 11, 0.25]],
    syllables = 0, rate = 4.2, gain = 1, breath = 0.06, jitter = 0.012, attack = 0.08, release = 0.2,
    syllableDecay = 0.3, vowelShift = null, tremor = 0,
  } = opts;
  const n = sec(seconds), src = new Float32Array(n);
  let phase = rng(), jit = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n, t = i / SR;
    if (i % 240 === 0) jit = (rng() - 0.5) * jitter * 2;
    const f0 = (pitch + (pitchEnd - pitch) * smooth(x)) * (1 + jit) * (1 + tremor * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 2));
    const dt = f0 / SR; phase += dt; if (phase >= 1) phase -= 1;
    const pulse = (2 * phase - 1) - 0.35 * Math.sin(TAU * phase); // saw + tilt
    src[i] = pulse + (rng() * 2 - 1) * breath * 2;
  }
  const out = new Float32Array(n);
  for (let m = 0; m < formants.length; m++) {
    const [f, q, g] = formants[m];
    const flt = new BQ('bp', f, q);
    for (let i = 0; i < n; i++) {
      let ff = f;
      if (vowelShift) ff = f * (1 + vowelShift(i / n));
      let y;
      if (vowelShift) { const dyn = new BQ('bp', ff, q); y = dyn.step(src[i]); }
      else { y = flt.step(src[i]); }
      out[i] += y * g;
    }
  }
  // syllable gating
  if (syllables > 0) {
    const dur = seconds / syllables;
    for (let i = 0; i < n; i++) {
      const t = i / SR, s = Math.floor(t / dur), local = (t - s * dur) / dur;
      if (local < 0.08 || local > 0.92) { out[i] *= 0.05; continue; }
      const w = smooth((local - 0.08) / 0.14) * (1 - smooth((local - 0.60) / 0.30));
      out[i] *= 0.1 + 0.9 * w * Math.exp(-local * syllableDecay);
    }
  }
  const aN = Math.max(1, Math.round(attack * SR)), rN = Math.max(1, Math.round(release * SR));
  for (let i = 0; i < n; i++) {
    let e = 1;
    if (i < aN) e *= smooth((i + 1) / aN);
    if (i > n - rN) e *= smooth((n - i) / rN);
    out[i] *= e * gain;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Space: compact Freeverb-style stereo reverb, returns extended buffers.
// ---------------------------------------------------------------------------

function withReverb(l, r, { room = 0.5, damp = 0.4, mix = 0.25, tail = 0.6, width = 1 } = {}) {
  const dryN = l.length, tailN = sec(tail), n = dryN + tailN;
  const outL = new Float32Array(n), outR = new Float32Array(n);
  const scale = SR / 44100, rm = clamp(room, 0, 1);
  const fb = 0.70 + 0.26 * rm, damp1 = clamp(damp, 0, 1) * 0.4, damp2 = 1 - damp1;
  const combBase = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const apBase = [556, 441, 341, 225];
  const mkCombs = off => combBase.map(d => {
    const len = Math.max(8, Math.round((d + off) * scale * (0.8 + 0.5 * rm)));
    return { buf: new Float32Array(len), idx: 0, store: 0 };
  });
  const mkAps = off => apBase.map(d => ({ buf: new Float32Array(Math.max(4, Math.round((d + off) * scale))), idx: 0 }));
  const cL = mkCombs(0), cR = mkCombs(23), aL = mkAps(0), aR = mkAps(23);
  const ig = 0.045;
  const w1 = width / 2 + 0.5, w2 = (1 - width) / 2;
  for (let i = 0; i < n; i++) {
    const x = i < dryN ? (l[i] + r[i]) * 0.5 * ig : 0;
    let sl = 0, sr = 0;
    for (const c of cL) {
      const y = c.buf[c.idx];
      c.store = y * damp2 + c.store * damp1;
      c.buf[c.idx] = x + c.store * fb;
      if (++c.idx >= c.buf.length) c.idx = 0;
      sl += y;
    }
    for (const c of cR) {
      const y = c.buf[c.idx];
      c.store = y * damp2 + c.store * damp1;
      c.buf[c.idx] = x + c.store * fb;
      if (++c.idx >= c.buf.length) c.idx = 0;
      sr += y;
    }
    for (const a of aL) {
      const b = a.buf[a.idx];
      a.buf[a.idx] = sl + b * 0.5;
      if (++a.idx >= a.buf.length) a.idx = 0;
      sl = b - sl;
    }
    for (const a of aR) {
      const b = a.buf[a.idx];
      a.buf[a.idx] = sr + b * 0.5;
      if (++a.idx >= a.buf.length) a.idx = 0;
      sr = b - sr;
    }
    const wetL = sl * w1 + sr * w2, wetR = sr * w1 + sl * w2;
    outL[i] = (i < dryN ? l[i] : 0) + wetL * mix;
    outR[i] = (i < dryN ? r[i] : 0) + wetR * mix;
  }
  return { l: outL, r: outR };
}

function softClip(samples, drive = 1) {
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh(samples[i] * drive);
  return samples;
}

// ---------------------------------------------------------------------------
// Drum voices (mono)
// ---------------------------------------------------------------------------

function kickMono({ f0 = 155, f1 = 46, dropTau = 0.035, tau = 0.16, click = 0.5, dur = 0.5 } = {}) {
  const n = sec(dur), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / dropTau);
    ph += TAU * f / SR;
    out[i] = Math.sin(ph) * Math.exp(-t / tau) * (1 + 0.15 * Math.sin(TAU * f * 2 * t));
  }
  if (click) {
    const c = burst(0.02, () => 0, { type: null });
    // deterministic click via filtered step instead of noise
    for (let i = 0; i < 120 && i < n; i++) out[i] += click * Math.exp(-i / 30) * Math.sin(TAU * 1800 * i / SR);
  }
  softClip(out, 1.3);
  for (let i = n - 400; i < n; i++) if (i >= 0) out[i] *= smooth((n - i) / 400);
  return out;
}

function snareMono(rng, { tau = 0.11, tone = 185, toneGain = 0.55, noiseGain = 0.85, dur = 0.4, bright = 0.55 } = {}) {
  const n = sec(dur), out = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = tone * (1 + 0.5 * Math.exp(-t / 0.02));
    ph += TAU * f / SR;
    out[i] += Math.sin(ph) * Math.exp(-t / 0.07) * toneGain;
  }
  const nz = burst(dur, rng, { type: 'bp', f: 1200 + bright * 2200, q: 0.45, tau, gain: noiseGain });
  const nz2 = burst(dur, rng, { type: 'hp', f: 4500, q: 0.7, tau: tau * 0.6, gain: noiseGain * 0.4 });
  for (let i = 0; i < n; i++) out[i] += nz[i] + nz2[i];
  softClip(out, 1.2);
  for (let i = n - 300; i < n; i++) if (i >= 0) out[i] *= smooth((n - i) / 300);
  return out;
}

function hatMono(rng, { tau = 0.025, dur = 0.16, f = 7800, gain = 0.6 } = {}) {
  const n = sec(dur), out = new Float32Array(n);
  const nz = burst(dur, rng, { type: 'hp', f, q: 0.8, tau, gain });
  const nz2 = burst(dur, rng, { type: 'bp', f: f * 0.72, q: 1.1, tau: tau * 0.8, gain: gain * 0.5 });
  for (let i = 0; i < n; i++) out[i] = nz[i] + nz2[i];
  return out;
}

function clapMono(rng, { dur = 0.35, f = 1400, q = 0.9 } = {}) {
  const n = sec(dur), out = new Float32Array(n);
  for (const [at, g, tau] of [[0, 0.7, 0.012], [0.011, 0.8, 0.012], [0.023, 0.9, 0.014], [0.036, 1, 0.085]]) {
    const b = burst(0.25, rng, { type: 'bp', f, q, tau, gain: g });
    const s = Math.round(at * SR);
    for (let i = 0; i < b.length && s + i < n; i++) out[s + i] += b[i];
  }
  return out;
}

function crashMono(rng, { dur = 1.6, tau = 0.55, f = 5200, gain = 0.7 } = {}) {
  const n = sec(dur), out = new Float32Array(n);
  for (let i = 0; i < 9; i++) {
    const base = f * (0.75 + i * 0.11 + rng() * 0.05);
    const b = burst(dur, rng, { type: 'bp', f: base, q: 2.2, tau: tau * (0.7 + rng() * 0.6), gain: gain * 0.22 });
    for (let j = 0; j < n; j++) out[j] += b[j];
  }
  const nz = burst(dur, rng, { type: 'hp', f: 6000, q: 0.6, tau: tau * 0.9, gain: gain * 0.5 });
  for (let j = 0; j < n; j++) out[j] += nz[j];
  for (let j = n - 600; j < n; j++) if (j >= 0) out[j] *= smooth((n - j) / 600);
  return out;
}

// ---------------------------------------------------------------------------
// Param schemas and recipe registry
// ---------------------------------------------------------------------------

const P = {
  num: (dflt, min, max, description, step = 0.01) => ({ type: 'number', default: dflt, min, max, step, description }),
  int: (dflt, min, max, description) => ({ type: 'integer', default: dflt, min, max, description }),
  en: (values, dflt, description) => ({ type: 'enum', values, default: dflt, description }),
  bool: (dflt, description) => ({ type: 'boolean', default: dflt, description }),
};

const note = (semis, root) => 440 * Math.pow(2, (root + semis - 69) / 12);

export function getRecipe(id) {
  const r = recipes.find(x => x.id === id);
  if (!r) throw new Error(`Unknown sound recipe: ${id}`);
  return r;
}

export function resolveRecipeParams(id, input) {
  const recipe = getRecipe(id);
  if (input === undefined || input === null) input = {};
  if (typeof input !== 'object' || Array.isArray(input)) throw new Error(`Sound recipe ${id}: params must be an object`);
  const keys = Object.keys(recipe.parameters ?? {});
  for (const key of Object.keys(input)) if (!keys.includes(key)) throw new Error(`Sound recipe ${id}: unknown parameter "${key}"`);
  const out = {};
  for (const key of keys) {
    const spec = recipe.parameters[key];
    const value = input[key] === undefined ? spec.default : input[key];
    if (spec.type === 'number' || spec.type === 'integer') {
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Sound recipe ${id}: ${key} must be a number`);
      if (spec.type === 'integer' && !Number.isInteger(value)) throw new Error(`Sound recipe ${id}: ${key} must be an integer`);
      if (value < spec.min || value > spec.max) throw new Error(`Sound recipe ${id}: ${key} must be ${spec.min}–${spec.max}`);
      out[key] = value;
    } else if (spec.type === 'enum') {
      if (!spec.values.includes(value)) throw new Error(`Sound recipe ${id}: ${key} must be one of ${spec.values.join(', ')}`);
      out[key] = value;
    } else if (spec.type === 'boolean') {
      if (typeof value !== 'boolean') throw new Error(`Sound recipe ${id}: ${key} must be true or false`);
      out[key] = value;
    }
  }
  return out;
}

export function recipeDuration(id, params) {
  const recipe = typeof id === 'string' ? getRecipe(id) : id;
  const p = resolveRecipeParams(recipe.id, params);
  return recipe.durationFrom ? recipe.durationFrom(p) : recipe.duration;
}

export function catalog() {
  return recipes.map(recipe => ({
    id: recipe.id, category: recipe.category, bus: recipe.bus, loop: Boolean(recipe.loop),
    duration: Number(recipeDuration(recipe).toFixed(4)), dynamic: Boolean(recipe.durationFrom),
    peak: recipe.peak ?? 0.89, seed: recipe.seed, description: recipe.description, tags: [...recipe.tags],
    parameters: Object.fromEntries(Object.entries(recipe.parameters ?? {}).map(([k, v]) => [k, { ...v, ...(v.values ? { values: [...v.values] } : {}) }])),
    license: 'Original procedural synthesis (AssetRizz Studio); no external or copyrighted assets',
  }));
}

export function searchCatalog({ q, category, tag, loop, bus } = {}) {
  const text = typeof q === 'string' ? q.trim().toLowerCase() : '';
  return catalog().filter(r => {
    if (category && r.category !== category) return false;
    if (tag && !r.tags.includes(tag)) return false;
    if (bus && r.bus !== bus) return false;
    if (loop !== undefined && r.loop !== loop) return false;
    if (!text) return true;
    const hay = `${r.id} ${r.category} ${r.description} ${r.tags.join(' ')}`.toLowerCase();
    return text.split(/\s+/).every(word => hay.includes(word));
  });
}

export function renderRecipe(id, params = {}, { seed } = {}) {
  const recipe = getRecipe(id);
  const p = resolveRecipeParams(id, params);
  if (seed !== undefined && (!Number.isInteger(seed) || seed < 0 || seed > 0x7fffffff)) throw new Error('Seed must be an integer 0–2147483647');
  const actualSeed = seed === undefined ? hashSeed(recipe.seed, stableStringify(p)) : seed;
  const rng = makeRng(hashSeed(recipe.seed, actualSeed));
  const raw = recipe.render(p, rng, actualSeed, recipe);
  const target = recipeDuration(recipe, p);
  const fitted = fitStereo(raw, target);
  let { l, r } = fitted;
  // Remove DC and normalize to the recipe's declared peak ceiling (never clipping).
  let meanL = 0, meanR = 0; for (let i = 0; i < l.length; i++) { meanL += l[i]; meanR += r[i]; }
  meanL /= l.length; meanR /= r.length;
  let peak = 0;
  for (let i = 0; i < l.length; i++) { l[i] -= meanL; r[i] -= meanR; const a = Math.max(Math.abs(l[i]), Math.abs(r[i])); if (a > peak) peak = a; }
  if (!recipe.loop) edgeFade(l, r, 1.5, 6);
  const targetPeak = recipe.peak ?? 0.89;
  if (peak > 0) {
    const g = targetPeak / peak;
    for (let i = 0; i < l.length; i++) { l[i] *= g; r[i] *= g; }
  }
  // recompute true output stats
  let outPeak = 0, sq = 0;
  for (let i = 0; i < l.length; i++) { const a = Math.abs(l[i]), b = Math.abs(r[i]); if (a > outPeak) outPeak = a; if (b > outPeak) outPeak = b; sq += l[i] * l[i] + r[i] * r[i]; }
  let rms = Math.sqrt(sq / (l.length * 2));
  if (peak > 0 && outPeak > 0) rms *= targetPeak / outPeak; // account for edge fade
  rms = Math.min(rms, outPeak);
  return {
    id: recipe.id, category: recipe.category, bus: recipe.bus, loop: Boolean(recipe.loop), seed: actualSeed, params: p,
    sampleRate: SR, channels: 2, frames: l.length, duration: l.length / SR,
    left: l, right: r, peak: Number(outPeak.toFixed(5)), rms: Number(rms.toFixed(5)),
  };
}

// 16-bit PCM stereo WAV with deterministic TPDF dither. Returns a Uint8Array.
export function encodeWav(left, right, sampleRate = SR, { dither = true } = {}) {
  const frames = Math.min(left.length, right.length), dataBytes = frames * 4;
  const bytes = new Uint8Array(44 + dataBytes), view = new DataView(bytes.buffer);
  const tag = (at, s) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
  tag(0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true); view.setUint16(34, 16, true); tag(36, 'data'); view.setUint32(40, dataBytes, true);
  let state = 0x9e3779b9 >>> 0;
  const rnd = () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
  for (let i = 0; i < frames; i++) {
    for (let ch = 0; ch < 2; ch++) {
      const x = ch === 0 ? left[i] : right[i];
      let v = Math.round(clamp(x, -1, 1) * 32767 + (dither ? (rnd() - rnd()) * 0.5 : 0));
      v = clamp(v, -32768, 32767);
      view.setInt16(44 + i * 4 + ch * 2, v, true);
    }
  }
  return bytes;
}

export function renderRecipeWav(id, params = {}, { seed, dither = true } = {}) {
  const r = renderRecipe(id, params, { seed });
  return { ...r, wav: encodeWav(r.left, r.right, r.sampleRate, { dither }), left: undefined, right: undefined };
}

// ---------------------------------------------------------------------------
// Shared musical helpers used by several music / stinger recipes
// ---------------------------------------------------------------------------

function addBell(b, freq, at, seconds, opts = {}) {
  const { gain = 0.5, pan = 0, tau = 0.6, detune = 0, strike = 0.2, rng = null } = opts;
  const m = bellMono(seconds, freq * Math.pow(2, detune / 1200), { gain, tau, ratios: opts.ratios, amps: opts.amps, taus: opts.taus, strike, rng });
  addMono(b, m, at, 1, pan);
}

function addNote(b, freq, at, seconds, opts = {}) {
  const { gain = 0.4, pan = 0, detune = 0, stereo = 0, ...rest } = opts;
  if (stereo) {
    addMono(b, noteMono(freq, seconds, { ...rest, gain, detune: detune - stereo }), at, 1, -0.6 + pan);
    addMono(b, noteMono(freq, seconds, { ...rest, gain, detune: detune + stereo }), at, 1, 0.6 + pan);
  } else addMono(b, noteMono(freq, seconds, { ...rest, gain, detune }), at, 1, pan);
}

function addPluck(b, freq, at, seconds, opts = {}) {
  const { gain = 0.5, pan = 0, rng } = opts;
  addMono(b, pluck(freq, seconds, { ...opts, gain, rng }), at, 1, pan);
}

// White-noise babble bed from layered formant voices. Deterministic.
function babbleBed(seconds, rng, { voices = 12, pitch = [95, 190], level = 1, rate = [3.2, 5.4], breath = 0.08, pitchEnd = null, vowelShift = null, formantSets = null } = {}) {
  const n = sec(seconds), out = new Float32Array(n);
  for (let v = 0; v < voices; v++) {
    const r = rng.sub(`v${v}`);
    const f0 = r.range(pitch[0], pitch[1]);
    const fEnd = pitchEnd ? r.range(pitchEnd[0], pitchEnd[1]) : f0 * r.range(0.92, 1.04);
    const sets = formantSets ?? [
      [[r.range(420, 760), 6, 1], [r.range(950, 1500), 8, 0.7], [r.range(2300, 2900), 10, 0.22]],
      [[r.range(280, 480), 6, 1], [r.range(750, 1100), 8, 0.65], [r.range(2200, 2700), 10, 0.2]],
      [[r.range(520, 820), 6, 1], [r.range(1700, 2300), 9, 0.55], [r.range(2600, 3100), 11, 0.25]],
    ];
    const fset = sets[Math.floor(r() * sets.length)];
    const voice = formantVoice(seconds, r, {
      pitch: f0, pitchEnd: fEnd, formants: fset, gain: r.range(0.5, 1) * level, breath,
      syllables: Math.max(1, Math.round(seconds * r.range(rate[0], rate[1]))), rate: 1, attack: Math.min(0.4, seconds * 0.15), release: Math.min(0.6, seconds * 0.2),
      vowelShift, tremor: r.range(0, 0.015),
    });
    const pan = r.range(-0.8, 0.8);
    const gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
    for (let i = 0; i < n; i++) { out[i] += voice[i] * 0.5; }
    void gl; void gr;
  }
  return out;
}

function addBabbleStereo(b, seconds, rng, opts = {}) {
  const n = sec(seconds);
  const half = Math.max(1, Math.round((opts.voices ?? 12) / 2));
  for (let side = 0; side < 2; side++) {
    const r = rng.sub(`side${side}`);
    const voices = side === 0 ? half : (opts.voices ?? 12) - half;
    if (voices <= 0) continue;
    const bed = babbleBed(seconds, r, { ...opts, voices });
    for (let i = 0; i < n; i++) {
      const v = bed[i];
      if (side === 0) { b.l[i] += v * 0.8 + 0.2 * v; b.r[i] += v * 0.25; }
      else { b.r[i] += v * 0.8 + 0.2 * v; b.l[i] += v * 0.25; }
    }
  }
}

// ===========================================================================
// PART A — footsteps, doors, drawers, kitchen
// ===========================================================================

const addInto = (out, m, at = 0, gain = 1) => {
  const s = Math.round(at * SR);
  for (let i = 0; i < m.length && s + i < out.length; i++) if (s + i >= 0) out[s + i] += m[i] * gain;
};

function stepMono(surface, rng, weight = 1, scale = 1) {
  const r = rng.sub ? rng.sub('step') : rng;
  const out = new Float32Array(sec(0.42));
  const w = weight, k = scale;
  if (surface === 'wood') {
    addInto(out, thumpMono(0.26, { f0: 104 * k, f1: 60 * k, dropTau: 0.024, tau: 0.06, gain: 0.55 * w }));
    addInto(out, modalMono(0.34, [[168 * k, 0.5, 0.075], [312 * k, 0.3, 0.052], [522 * k, 0.18, 0.03], [880 * k, 0.09, 0.018]], { gain: 0.7 * w }));
    addInto(out, burst(0.08, r, { type: 'lp', f: 1100 * k, q: 0.6, tau: 0.016, gain: 0.45 * w }));
    addInto(out, burst(0.03, r, { type: 'bp', f: 2400 * k, q: 0.8, tau: 0.004, gain: 0.22 }));
  } else if (surface === 'tile') {
    addInto(out, burst(0.05, r, { type: 'hp', f: 2200 * k, q: 0.7, tau: 0.009, gain: 0.65 * w }));
    addInto(out, burst(0.08, r, { type: 'bp', f: 1500 * k, q: 1.1, tau: 0.02, gain: 0.4 * w }));
    addInto(out, modalMono(0.2, [[430 * k, 0.35, 0.032], [920 * k, 0.22, 0.02], [1520 * k, 0.12, 0.012]], { gain: 0.6 * w }));
    addInto(out, thumpMono(0.15, { f0: 130 * k, f1: 78 * k, tau: 0.035, gain: 0.3 * w }));
  } else if (surface === 'carpet') {
    addInto(out, burst(0.22, r, { type: 'lp', f: 420 * k, q: 0.6, attack: 0.006, tau: 0.048, gain: 0.9 * w }));
    addInto(out, thumpMono(0.22, { f0: 82 * k, f1: 48 * k, dropTau: 0.03, tau: 0.07, gain: 0.55 * w }));
    addInto(out, burst(0.05, r, { type: 'lp', f: 900, q: 0.5, tau: 0.012, gain: 0.12 * w }));
  } else if (surface === 'concrete') {
    addInto(out, burst(0.08, r, { type: 'bp', f: 1700 * k, q: 0.6, tau: 0.014, gain: 0.55 * w }));
    addInto(out, burst(0.06, r, { type: 'lp', f: 500 * k, q: 0.7, tau: 0.02, gain: 0.4 * w }));
    addInto(out, thumpMono(0.2, { f0: 120 * k, f1: 62 * k, dropTau: 0.022, tau: 0.05, gain: 0.5 * w }));
    addInto(out, burst(0.04, r, { type: 'hp', f: 3200, q: 0.7, tau: 0.006, gain: 0.18 * w }));
  } else if (surface === 'gravel') {
    const grains = 9;
    for (let g = 0; g < grains; g++) {
      const at = r.range(0, 0.16);
      addInto(out, burst(0.05, r, { type: 'bp', f: r.range(2200, 5600) * k, q: r.range(0.9, 1.8), attack: 0.0015, tau: r.range(0.005, 0.014), gain: r.range(0.18, 0.42) * w }), at);
    }
    addInto(out, burst(0.16, r, { type: 'bp', f: 1500 * k, q: 0.5, attack: 0.008, tau: 0.045, gain: 0.4 * w }));
    addInto(out, thumpMono(0.16, { f0: 95 * k, f1: 55 * k, tau: 0.045, gain: 0.28 * w }));
  } else if (surface === 'grass') {
    addInto(out, burst(0.24, r, { type: 'bp', f: 2600 * k, q: 0.5, attack: 0.016, tau: 0.055, gain: 0.55 * w }));
    addInto(out, burst(0.2, r, { type: 'lp', f: 380, q: 0.6, attack: 0.008, tau: 0.05, gain: 0.55 * w }));
    addInto(out, thumpMono(0.18, { f0: 74 * k, f1: 46 * k, tau: 0.05, gain: 0.3 * w }));
  } else if (surface === 'metal') {
    addInto(out, metalMono(0.4, 330 * k, r, { tau: 0.4, strike: 0.35, gain: 0.34 * w, ratios: [1, 2.02, 2.96, 4.1, 5.5] }));
    addInto(out, thumpMono(0.2, { f0: 110 * k, f1: 62 * k, tau: 0.05, gain: 0.4 * w }));
    addInto(out, burst(0.06, r, { type: 'bp', f: 1900 * k, q: 0.8, tau: 0.012, gain: 0.35 * w }));
  } else if (surface === 'stairs') {
    addInto(out, stepMono('wood', r.sub('a'), w, k));
    const second = stepMono('wood', r.sub('b'), w * 0.8, k * 1.08);
    addInto(out, second, 0.075);
    addInto(out, thumpMono(0.25, { f0: 78 * k, f1: 48 * k, tau: 0.08, gain: 0.28 * w }));
  }
  return out;
}

function footstepGen(surface) {
  return (p, rng) => {
    const m = stepMono(surface, rng.sub('step'), p.weight);
    return panStereo(m, rng.sub('pan').range(-0.08, 0.08));
  };
}

const gFootstepsWalk = (p, rng) => {
  const dur = (p.steps - 1) * p.pace + 0.42;
  const b = stereoBuf(dur);
  for (let i = 0; i < p.steps; i++) {
    const r = rng.sub(`step${i}`);
    const m = stepMono(p.surface, r, p.weight * r.range(0.82, 1.05), r.range(0.96, 1.04));
    const at = i * p.pace + (i ? r.range(-0.012, 0.012) : 0);
    addMono(b, m, at, 1, (i % 2 ? 1 : -1) * 0.14 + r.range(-0.04, 0.04));
  }
  return b;
};

const gDoorOpenCreak = (p, rng, seed) => {
  const b = stereoBuf(1.4), r = rng.sub('creak');
  // Latch release
  addMono(b, modalMono(0.12, [[1450, 0.5, 0.018], [2630, 0.3, 0.012], [820, 0.3, 0.02]], { gain: 0.5 }), 0.02, 1, 0.05);
  addMono(b, burst(0.04, rng.sub('latch'), { type: 'hp', f: 2400, tau: 0.005, gain: 0.35 }), 0.02, 1, 0.05);
  // Stick-slip hinge creak
  const n = sec(1.25), cr = new Float32Array(n);
  const slips = p.slips | 0;
  let ph = 0, ratePhase = 0, ampEnv = 0.5;
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / 1.25;
    const rate = 13 + 15 * Math.sin(Math.PI * Math.min(1, x * 1.05)) + 3 * Math.sin(TAU * 0.7 * t);
    ratePhase += rate / SR;
    const slipPos = ratePhase - Math.floor(ratePhase);
    const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, slipPos * 1.7))), 1.4);
    const f = p.pitch * (520 + 240 * Math.sin(Math.PI * x) + 60 * Math.sin(TAU * 1.3 * t) + 22 * Math.sin(TAU * 9.3 * t));
    ph += TAU * f / SR;
    const tone = Math.sin(ph) + 0.42 * Math.sin(2 * ph + 0.4) + 0.2 * Math.sin(3 * ph + 1.1);
    const noise = (r() * 2 - 1) * 0.28;
    const env = smooth(Math.min(1, t / 0.12)) * smooth(Math.min(1, (1.25 - t) / 0.2));
    cr[i] = (tone * 0.6 + noise) * pulse * env * 0.55;
  }
  bq(cr, 'bp', 760 * p.pitch, 1.1);
  addMono(b, cr, 0.06, 1, -0.1);
  // Low hinge groan and door body
  const g = noteMono(82 * p.pitch, 1.1, { wave: 'saw', attack: 0.3, release: 0.35, lp: 280, gain: 0.22 });
  for (let i = 0; i < g.length; i++) g[i] *= 1 + 0.35 * Math.sin(TAU * 4.3 * i / SR);
  addMono(b, g, 0.12, 1, 0.08);
  void slips;
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.5, mix: 0.14, tail: 0.22 });
  return { l: rv.l, r: rv.r };
};

const gDoorClose = (p, rng, seed) => {
  const b = stereoBuf(0.8), w = p.weight;
  const latchRng = rng.sub('latch');
  addMono(b, modalMono(0.12, [[1380, 0.5, 0.016], [2510, 0.3, 0.011], [760, 0.3, 0.02]], { gain: 0.55 }), 0.04, 1, 0.04);
  addMono(b, burst(0.04, latchRng, { type: 'hp', f: 2600, tau: 0.005, gain: 0.3 }), 0.04, 1, 0.04);
  addMono(b, thumpMono(0.3, { f0: 108, f1: 62, dropTau: 0.03, tau: 0.075, gain: 0.65 * w }), 0.07);
  addMono(b, modalMono(0.3, [[176, 0.5, 0.07], [322, 0.3, 0.05], [548, 0.18, 0.03]], { gain: 0.6 * w }), 0.07);
  addMono(b, burst(0.12, rng.sub('thud'), { type: 'lp', f: 1300, q: 0.6, tau: 0.022, gain: 0.5 * w }), 0.07);
  addMono(b, thumpMono(0.12, { f0: 150, f1: 95, tau: 0.03, gain: 0.2 * w }), 0.155, 1, 0.12);
  addMono(b, burst(0.05, rng.sub('rattle'), { type: 'bp', f: 1900, q: 0.9, tau: 0.01, gain: 0.14 * w }), 0.21, 1, -0.1);
  return b;
};

const gDoorSlam = (p, rng, seed) => {
  const b = stereoBuf(1.0), w = p.force;
  const r = rng.sub('slam');
  addMono(b, thumpMono(0.5, { f0: 102, f1: 40, dropTau: 0.035, tau: 0.16, gain: 0.95 * w }), 0.02);
  addMono(b, burst(0.3, r, { type: 'lp', f: 2300, q: 0.5, tau: 0.055, gain: 0.8 * w }), 0.02);
  addMono(b, modalMono(0.5, [[178, 0.55, 0.13], [326, 0.34, 0.09], [565, 0.2, 0.055], [910, 0.1, 0.03]], { gain: 0.7 * w }), 0.02);
  for (const [at, g, pan] of [[0.11, 0.22, 0.2], [0.17, 0.14, -0.18], [0.25, 0.08, 0.12]]) {
    addMono(b, modalMono(0.12, [[240, 0.5, 0.03], [520, 0.3, 0.02]], { gain: g * w }), at, 1, pan);
  }
  softClip(b.l, 1.2); softClip(b.r, 1.2);
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.45, mix: 0.24, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gDoorKnock = (p, rng, seed) => {
  const dur = 0.3 + (p.knocks - 1) * 0.27 + 0.35;
  const b = stereoBuf(dur);
  for (let i = 0; i < p.knocks; i++) {
    const r = rng.sub(`knock${i}`), w = p.weight * (i === 0 ? 1 : r.range(0.85, 1.02));
    const k = 1 + r.range(-0.03, 0.03);
    const m = new Float32Array(sec(0.3));
    const modes = [[172 * k, 0.6, 0.055], [298 * k, 0.42, 0.045], [515 * k, 0.28, 0.03], [790 * k, 0.16, 0.02], [1260 * k, 0.08, 0.012]];
    addInto(m, modalMono(0.28, modes, { gain: 0.8 * w }), 0);
    addInto(m, burst(0.04, r, { type: 'bp', f: 1500 * k, q: 0.7, tau: 0.007, gain: 0.55 * w }), 0);
    addInto(m, thumpMono(0.16, { f0: 120 * k, f1: 74 * k, tau: 0.045, gain: 0.45 * w }), 0);
    addMono(b, m, 0.04 + i * 0.27, 1, r.range(-0.08, 0.08));
  }
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.5, mix: 0.16, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gDoorLockedRattle = (p, rng, seed) => {
  const dur = (p.attempts - 1) * 0.3 + 0.62;
  const b = stereoBuf(dur);
  for (let a = 0; a < p.attempts; a++) {
    const r = rng.sub(`try${a}`), base = 0.03 + a * 0.3;
    for (let j = 0; j < 4; j++) {
      const m = modalMono(0.1, [[1180 + r.range(-80, 80), 0.5, 0.015], [2050, 0.3, 0.01], [3100, 0.15, 0.006]], { gain: 0.45 });
      addMono(b, m, base + j * 0.045 + r.range(0, 0.012), 1, 0.06);
      addMono(b, burst(0.03, r, { type: 'hp', f: 2600, tau: 0.004, gain: 0.2 }), base + j * 0.045, 1, 0.06);
    }
    // door flexing in the frame
    for (let j = 0; j < 3; j++) {
      addMono(b, modalMono(0.16, [[150, 0.5, 0.04], [270, 0.3, 0.03], [470, 0.15, 0.02]], { gain: 0.42 }), base + 0.1 + j * 0.055 + r.range(0, 0.01), 1, -0.05);
    }
    addMono(b, burst(0.08, r, { type: 'lp', f: 700, tau: 0.02, gain: 0.3 }), base + 0.11);
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.5, mix: 0.12, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const gDrawerOpen = (p, rng, seed) => {
  const b = stereoBuf(0.7), w = p.weight;
  addMono(b, modalMono(0.08, [[1500, 0.4, 0.012], [2400, 0.25, 0.008]], { gain: 0.3 }), 0.02, 1, 0.05);
  // Wooden slide with friction flutter
  const n = sec(0.48), slide = new Float32Array(n), sr = rng.sub('slide');
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / 0.48;
    const env = smooth(Math.min(1, t / 0.06)) * (0.75 + 0.25 * Math.sin(TAU * 13 * t + 0.5)) * (1 - 0.35 * x);
    const nz = (sr() * 2 - 1) * env;
    lp += 0.22 * (nz - lp);
    slide[i] = lp;
  }
  bq(slide, 'bp', 820, 0.7);
  addMono(b, slide, 0.07, 1.9 * w, -0.08);
  addMono(b, thumpMono(0.22, { f0: 132, f1: 78, dropTau: 0.028, tau: 0.055, gain: 0.55 * w }), 0.52);
  addMono(b, modalMono(0.2, [[205, 0.5, 0.05], [365, 0.3, 0.035], [610, 0.15, 0.02]], { gain: 0.5 * w }), 0.52);
  addMono(b, burst(0.06, rng.sub('stop'), { type: 'bp', f: 1700, q: 0.7, tau: 0.012, gain: 0.25 }), 0.52, 1, 0.1);
  return b;
};

const gDrawerClose = (p, rng, seed) => {
  const b = stereoBuf(0.55), w = p.weight;
  const sr = rng.sub('slide'), n = sec(0.3), slide = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = smooth(Math.min(1, t / 0.04)) * (0.65 + 0.35 * t / 0.3);
    lp += 0.24 * ((sr() * 2 - 1) * env - lp);
    slide[i] = lp;
  }
  bq(slide, 'bp', 900, 0.7);
  addMono(b, slide, 0.02, 1.6 * w, 0.06);
  addMono(b, thumpMono(0.26, { f0: 118, f1: 64, dropTau: 0.03, tau: 0.065, gain: 0.7 * w }), 0.3);
  addMono(b, modalMono(0.25, [[180, 0.5, 0.06], [330, 0.3, 0.04], [560, 0.16, 0.022]], { gain: 0.6 * w }), 0.3);
  addMono(b, burst(0.08, rng.sub('thud'), { type: 'lp', f: 1500, q: 0.6, tau: 0.018, gain: 0.48 * w }), 0.3);
  addMono(b, burst(0.05, rng.sub('rattle'), { type: 'bp', f: 2100, q: 0.9, tau: 0.009, gain: 0.15 }), 0.37, 1, -0.1);
  return b;
};

const gDrawerMetal = (p, rng, seed) => {
  const b = stereoBuf(0.8), w = p.weight;
  const sr = rng.sub('slide'), n = sec(0.46), slide = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / 0.46;
    const rough = 0.6 + 0.4 * Math.abs(Math.sin(TAU * (26 + 14 * x) * t));
    slide[i] = (sr() * 2 - 1) * smooth(Math.min(1, t / 0.03)) * rough;
  }
  bq(slide, 'bp', 2100, 0.9);
  addMono(b, slide, 0.04, 1.3 * w, -0.05);
  addMono(b, metalMono(0.45, 395, rng.sub('clank'), { tau: 0.3, strike: 0.5, gain: 0.5 * w, ratios: [1, 1.86, 2.73, 3.9, 5.2] }), 0.46, 1, 0.05);
  addMono(b, thumpMono(0.2, { f0: 140, f1: 82, tau: 0.045, gain: 0.4 * w }), 0.46);
  return b;
};

const gDishwasherHum = (p, rng, seed) => {
  const total = 8, extra = 0.5, n = sec(total + extra), L = new Float32Array(n), R = new Float32Array(n);
  const rl = rng.sub('L'), rr = rng.sub('R'), rc = rng.sub('ctl');
  const nL = pink(n, rl), nR = pink(n, rr), wL = white(n, rl), wR = white(n, rr);
  const sloshL = new BQ('lp', 430, 0.6), sloshR = new BQ('lp', 430, 0.6);
  const sprayL = new BQ('bp', 2900, 0.55), sprayR = new BQ('bp', 2900, 0.55);
  const motor = new BQ('lp', 520, 0.8);
  const load = p.load;
  const phaseTicks = Array.from({ length: 7 }, () => ({ at: rc.range(0.3, total - 0.4), f: rc.range(1100, 2600), tau: rc.range(0.02, 0.05), g: rc.range(0.04, 0.11) }));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const am = 0.85 + 0.15 * Math.sin(TAU * t / 2 + 0.4);
    const common = 0.20 * Math.sin(TAU * 50 * t) + 0.15 * Math.sin(TAU * 100 * t + 0.6) + 0.055 * Math.sin(TAU * 150 * t + 1.1)
      + 0.04 * Math.sin(TAU * 200 * t) + 0.065 * Math.sin(TAU * 49.75 * t + 0.3) + 0.028 * Math.sin(TAU * 379 * t) * (0.7 + 0.3 * Math.sin(TAU * 0.625 * t));
    const saw = motor.step(2 * ((t * 190) % 1) - 1) * 0.07;
    const sloshEnv = 0.55 + 0.35 * Math.sin(TAU * t / 2.0) + 0.10 * Math.sin(TAU * t / 0.5 + 1);
    const sprayEnv = Math.pow(Math.max(0, Math.sin(TAU * t / 1.6)), 1.5) * 0.22;
    const l = (common * am + saw) * load + sloshL.step(nL[i] * 3.1) * sloshEnv * 0.5 * load + sprayL.step(wL[i]) * sprayEnv * 0.42 * load;
    const r = (common * am + saw) * load + sloshR.step(nR[i] * 3.1) * sloshEnv * 0.5 * load + sprayR.step(wR[i]) * sprayEnv * 0.42 * load;
    L[i] = l; R[i] = r;
  }
  const ticks = makeRng(hashSeed(seed, 'ticks'));
  for (const tk of phaseTicks) {
    const m = modalMono(0.25, [[tk.f, 1, tk.tau], [tk.f * 1.51, 0.5, tk.tau * 0.7], [tk.f * 2.2, 0.25, tk.tau * 0.5]], { gain: tk.g });
    const pan = ticks.range(-0.5, 0.5), gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
    const s = Math.round(tk.at * SR);
    for (let i = 0; i < m.length && s + i < n; i++) { L[s + i] += m[i] * gl; R[s + i] += m[i] * gr; }
  }
  return seamless({ l: L, r: R }, total, 0.5);
};

const gDishwasherSteam = (p, rng, seed) => {
  const dur = 2.6, n = sec(dur), b = stereoBuf(dur), k = p.intensity;
  // pressure valve pop
  addMono(b, thumpMono(0.2, { f0: 130, f1: 62, dropTau: 0.02, tau: 0.06, gain: 0.55 * k }), 0.03);
  addMono(b, burst(0.05, rng.sub('pop'), { type: 'bp', f: 1900, q: 0.8, tau: 0.01, gain: 0.4 * k }), 0.03);
  const mk = (name, pan) => {
    const r = rng.sub(name), w = white(n, r), src = Float32Array.from(w);
    const hp = new BQ('hp', 2300, 0.7), bp = new BQ('bp', 4700, 0.8);
    for (let i = 0; i < n; i++) { const x = hp.step(w[i]); src[i] = x + bp.step(x) * 1.1; }
    return sweepBP(src, 2.8, (x) => 3800 - 1500 * smooth(x) + 180 * Math.sin(TAU * 3.1 * x), 1.0 * pan);
  };
  const swL = sweepBP(white(n, rng.sub('swL')), 3.2, x => 3700 - 1400 * smooth(x), 1), swR = sweepBP(white(n, rng.sub('swR')), 3.2, x => 3500 - 1300 * smooth(x), 1);
  const hL = Float32Array.from(white(n, rng.sub('hL'))), hR = Float32Array.from(white(n, rng.sub('hR')));
  bq(hL, 'hp', 2400, 0.7); bq(hR, 'hp', 2400, 0.7);
  void mk;
  const popAt = 0.09;
  for (let i = 0; i < n; i++) {
    const t = i / SR, tt = t - popAt;
    if (tt < 0) continue;
    const env = (1 - Math.exp(-tt / 0.045)) * Math.exp(-tt / 0.85) * (1 + 0.16 * Math.sin(TAU * 7.3 * t) + 0.1 * Math.sin(TAU * 12.1 * t + 1));
    const low = (rng.sub('u')() * 0 + Math.sin(TAU * 63 * t) * 0.05 * Math.exp(-tt / 0.6));
    b.l[i] += (hL[i] * 0.5 + swL[i] * 0.3 + low) * env * 1.15 * k;
    b.r[i] += (hR[i] * 0.5 + swR[i] * 0.3 + low) * env * 1.15 * k;
  }
  return b;
};

const gPotClatter = (p, rng, seed) => {
  const b = stereoBuf(1.8), k = p.hardness;
  for (let i = 0; i < p.pots; i++) {
    const r = rng.sub(`pot${i}`);
    const base = r.range(310, 470) * (0.85 + 0.15 * k);
    const pan = r.range(-0.35, 0.35), at = 0.03 + i * 0.24 + r.range(0, 0.05);
    addMono(b, metalMono(1.3, base, r, { tau: 0.55 + r.range(0, 0.2), strike: 0.55, gain: 0.62 * k }), at, 1, pan);
    addMono(b, metalMono(0.7, base * 1.012, r, { tau: 0.35, strike: 0.35, gain: 0.3 * k }), at + r.range(0.13, 0.19), 1, pan * 0.8);
    addMono(b, metalMono(0.45, base * 1.03, r, { tau: 0.22, strike: 0.25, gain: 0.15 * k }), at + r.range(0.26, 0.36), 1, pan * 0.6);
    addMono(b, thumpMono(0.2, { f0: 125, f1: 72, tau: 0.05, gain: 0.3 * k }), at);
  }
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.4, mix: 0.16, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const gFridgeGroan = (p, rng, seed) => {
  const dur = 3.2, n = sec(dur), b = stereoBuf(dur), r = rng.sub('groan');
  let ph1 = 0, ph2 = 0, ph3 = 0;
  const f1 = new BQ('bp', 205 * p.pitch, 5), f2 = new BQ('bp', 430 * p.pitch, 6), f3 = new BQ('bp', 760 * p.pitch, 7);
  const motor = new BQ('lp', 420, 0.9);
  const growl = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const swell = smooth(t / 0.45) * (1 - smooth((t - 2.15) / 1.0));
    const base = 54 * p.pitch * (1 + 0.06 * Math.sin(TAU * 0.31 * t) + 0.035 * Math.sin(TAU * 0.82 * t) - 0.08 * Math.sin(Math.PI * clamp(t / 2.4, 0, 1)));
    const wob = 1 + 0.07 * Math.sin(TAU * 2.1 * t) + 0.03 * Math.sin(TAU * 6.7 * t);
    ph1 += TAU * base * wob / SR;
    ph2 += TAU * base * 1.5 * wob / SR;
    ph3 += TAU * base * 2.02 / SR;
    const saw = 0.6 * (2 * ((ph1 / TAU) % 1) - 1) + 0.3 * (2 * ((ph2 / TAU) % 1) - 1) + 0.15 * Math.sin(ph3);
    const rough = 0.72 + 0.28 * Math.sin(TAU * 23.7 * t);
    const src = saw * rough + (r() * 2 - 1) * 0.06;
    growl[i] = (f1.step(src) * 1.2 + f2.step(src) * 0.8 + f3.step(src) * 0.4) * swell;
  }
  addMono(b, growl, 0, 0.85, -0.05);
  // compressor drone
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, swell = smooth(t / 0.3) * (1 - smooth((t - 2.3) / 0.8));
    hum[i] = (0.26 * Math.sin(TAU * 60 * t) + 0.2 * Math.sin(TAU * 120 * t + 0.5) + 0.09 * Math.sin(TAU * 180 * t + 1.2) + 0.05 * Math.sin(TAU * 240 * t)) * swell + motor.step((r() * 2 - 1) * 0.12) * swell;
  }
  addMono(b, hum, 0, 0.55, 0.12);
  // rattle ticks
  const tr = rng.sub('ticks');
  for (let i = 0; i < 5; i++) {
    addMono(b, modalMono(0.18, [[r.range(900, 1500), 1, 0.022], [r.range(1900, 2600), 0.5, 0.012]], { gain: 0.05 }), tr.range(0.4, 2.5), 1, tr.range(-0.4, 0.4));
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.55, mix: 0.12, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

const gFridgeDoor = (p, rng, seed) => {
  const b = stereoBuf(0.9), w = p.weight;
  addMono(b, thumpMono(0.25, { f0: 88, f1: 42, dropTau: 0.03, tau: 0.065, gain: 0.7 * w }), 0.02);
  addMono(b, burst(0.08, rng.sub('thump'), { type: 'lp', f: 900, tau: 0.02, gain: 0.4 * w }), 0.02);
  // sticky seal peel crackle
  const r = rng.sub('seal'), n = sec(0.26), peel = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / 0.26;
    const env = smooth(Math.min(1, t / 0.02)) * (1 - smooth(Math.max(0, (x - 0.55) / 0.45)));
    peel[i] = (r() * 2 - 1) * env * (0.35 + 0.65 * Math.pow(Math.abs(Math.sin(TAU * (45 + 60 * x) * t)), 3));
  }
  bq(peel, 'bp', 780, 1.3);
  addMono(b, peel, 0.04, 1.6, 0.06);
  // bottles clink inside
  for (const [at, f, pan, g] of [[0.34, 2250, -0.25, 0.2], [0.46, 2920, 0.2, 0.15], [0.58, 2600, -0.1, 0.1]]) {
    addMono(b, bellMono(0.35, f * 0.9, { ratios: [1, 1.72, 2.9, 4.3], amps: [1, 0.5, 0.3, 0.15], taus: [0.12, 0.08, 0.05, 0.03], strike: 0.2, rng: rng.sub(`bottle${at}`), gain: g }), at, 1, pan);
  }
  return b;
};

const gPlateClink = (p, rng, seed) => {
  const r = rng.sub('clink');
  const base = 1950 * p.pitch * r.range(0.94, 1.06);
  const b = stereoBuf(0.7);
  addMono(b, clinkMono(0.65, base, r, { tau: 0.15, gain: 0.8, strike: 0.4 }), 0.01, 1, -0.12);
  addMono(b, clinkMono(0.65, base * 1.62, r, { tau: 0.11, gain: 0.5, strike: 0.25 }), 0.09 + p.pitch * 0.02, 1, 0.16);
  addMono(b, clinkMono(0.6, base * 0.81, r, { tau: 0.19, gain: 0.42, strike: 0.2 }), 0.2, 1, 0.02);
  addMono(b, thumpMono(0.12, { f0: 170, f1: 110, tau: 0.03, gain: 0.15 }), 0.01);
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.35, mix: 0.1, tail: 0.12 });
  return { l: rv.l, r: rv.r };
};
const gPlateStack = (p, rng, seed) => {
  const b = stereoBuf(1.2), r = rng.sub('stack');
  let at = 0.02;
  for (let i = 0; i < p.count; i++) {
    const f = 1880 * p.pitch * r.range(0.86, 1.12);
    addMono(b, clinkMono(0.55, f, r, { tau: 0.13 + r.range(0, 0.06), gain: 0.62 - i * 0.05, strike: 0.35 }), at, 1, r.range(-0.3, 0.3));
    at += r.range(0.06, 0.11);
  }
  // ceramic slide between plates
  const slide = burst(0.45, r, { type: 'bp', f: 3300, q: 1.1, attack: 0.03, tau: 0.16, gain: 0.35 });
  addMono(b, slide, 0.06, 1, 0.05);
  addMono(b, clinkMono(0.4, 1620 * p.pitch, r, { tau: 0.16, gain: 0.45, strike: 0.25 }), 0.62 + (p.count - 3) * 0.03, 1, -0.1);
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.35, mix: 0.1, tail: 0.12 });
  return { l: rv.l, r: rv.r };
};

const gPouringWater = (p, rng, seed) => {
  const dur = 3.0, n = sec(dur), b = stereoBuf(dur), r = rng.sub('pour');
  const rL = rng.sub('nL'), rR = rng.sub('nR');
  const pL = pink(n, rL), pR = pink(n, rR);
  const bpL = new BQ('bp', 1050, 0.55), bpR = new BQ('bp', 1100, 0.55), hpL = new BQ('hp', 420, 0.7), hpR = new BQ('hp', 420, 0.7);
  const flow = p.flow;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = smooth(Math.min(1, t / 0.14)) * (1 - smooth(Math.max(0, (t - 2.72) / 0.26)));
    const flut = 0.86 + 0.1 * Math.sin(TAU * 11.3 * t) + 0.05 * Math.sin(TAU * 17.7 * t + 0.7);
    const g = env * flut * 0.62 * flow;
    b.l[i] += bpL.step(hpL.step(pL[i] * 2.6)) * g;
    b.r[i] += bpR.step(hpR.step(pR[i] * 2.6)) * g;
  }
  // bubbles rising in pitch as the vessel fills
  for (let k = 0; k < 64; k++) {
    const at = r.range(0.05, 2.72), x = at / 3.0;
    const f0 = (330 + 620 * x) * r.range(0.85, 1.2) * Math.sqrt(flow);
    const len = r.range(0.025, 0.06), m = thumpMono(len + 0.02, { f0: f0, f1: f0 * r.range(1.3, 1.8), dropTau: -0.03, tau: len * 0.45, attack: 0.003, gain: r.range(0.08, 0.22) * flow });
    addMono(b, m, at, 1, r.range(-0.45, 0.45));
  }
  // final splash and vessel clunk
  addMono(b, burst(0.3, rng.sub('splash'), { type: 'lp', f: 1600, q: 0.5, attack: 0.01, tau: 0.07, gain: 0.4 * flow }), 2.68);
  addMono(b, thumpMono(0.16, { f0: 150, f1: 90, tau: 0.04, gain: 0.22 }), 2.72, 1, 0.05);
  return b;
};

const gFaucetRun = (p, rng, seed) => {
  const total = 5, extra = 0.4, n = sec(total + extra), b = stereoBuf(total + extra);
  for (const [side, rname] of [['l', 'L'], ['r', 'R']]) {
    const r = rng.sub(rname), pk = pink(n, r), wh = white(n, r);
    const bp = new BQ('bp', 880 + (side === 'r' ? 60 : 0), 0.5), hp = new BQ('hp', 260, 0.7), hi = new BQ('bp', 3900, 0.7);
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const flut = 0.86 + 0.1 * Math.sin(TAU * 9.1 * t + (side === 'r' ? 1.3 : 0)) + 0.05 * Math.sin(TAU * 14.3 * t);
      dst[i] = (bp.step(hp.step(pk[i] * 2.8)) + hi.step(wh[i]) * 0.16) * flut * 0.7 * p.flow;
    }
  }
  return seamless(b, total, 0.4);
};

const gSizzlePan = (p, rng, seed) => {
  const total = 5, extra = 0.4, n = sec(total + extra), b = stereoBuf(total + extra);
  for (const [side, rname] of [['l', 'L'], ['r', 'R']]) {
    const r = rng.sub(rname), wh = white(n, r), pk = pink(n, r);
    const hp = new BQ('hp', 3600, 0.7), bp = new BQ('bp', 2100, 0.6), src = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const swell = 0.72 + 0.18 * Math.sin(TAU * 0.3 * t + (side === 'r' ? 2 : 0)) + 0.1 * Math.sin(TAU * 0.85 * t);
      src[i] = (hp.step(wh[i]) * 0.62 + bp.step(pk[i] * 2) * 0.22) * swell * 0.72 * p.heat;
    }
  }
  const pr = rng.sub('pops');
  const pops = Math.round(46 * p.heat);
  for (let k = 0; k < pops; k++) {
    const at = pr.range(0.05, total + extra - 0.1), f = pr.range(2800, 6800), len = pr.range(0.012, 0.035);
    const m = burst(len, pr.sub(`p${k}`), { type: 'bp', f, q: 1.4, attack: 0.0006, tau: len * 0.3, gain: pr.range(0.3, 0.9) });
    addMono(b, m, at, 1, pr.range(-0.5, 0.5));
  }
  const low = thumpMono(total + extra, { f0: 115, f1: 112, dropTau: 1, tau: 8, attack: 0.3, gain: 0.04 });
  addMono(b, low, 0, 1, 0);
  return seamless(b, total, 0.4);
};

const gKettleWhistle = (p, rng, seed) => {
  const dur = 4.0, n = sec(dur), b = stereoBuf(dur), r = rng.sub('kettle');
  const hissL = new BQ('bp', 4300, 0.5), hissR = new BQ('bp', 4700, 0.5);
  const wL = white(n, rng.sub('hL')), wR = white(n, rng.sub('hR'));
  const body = new BQ('bp', 430, 4), wh = white(n, rng.sub('wb'));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = smooth(Math.min(1, t / 0.9)) * (1 - smooth(Math.max(0, (t - 3.35) / 0.5)));
    const rise = smooth(Math.min(1, t / 1.5));
    const f = p.pitch * (1380 + 680 * rise + 18 * Math.sin(TAU * 6.1 * t) * Math.min(1, t / 2)) * (1 + 0.004 * Math.sin(TAU * 11.7 * t));
    ph += TAU * f / SR;
    const tone = Math.sin(ph) + 0.28 * Math.sin(2 * ph + 0.3) + 0.1 * Math.sin(3 * ph);
    const harm = (Math.sin(TAU * 420 * t) * 0.5 + body.step(wh[i]) * 0.4) * 0.06 * env;
    const hiss = (0.85 + 0.1 * Math.sin(TAU * 8.3 * t)) * env;
    const flut = 0.88 + 0.12 * Math.sin(TAU * 6.1 * t);
    b.l[i] = (tone * 0.36 * flut + hissL.step(wL[i]) * 0.24) * env + harm;
    b.r[i] = (tone * 0.36 * flut + hissR.step(wR[i]) * 0.24) * env + harm;
  }
  return b;
};

const gMicrowaveDing = (p, rng, seed) => {
  const b = stereoBuf(1.8);
  addMono(b, bellMono(1.5, 1340 * p.pitch, { ratios: [1, 2.76, 5.4, 8.93], amps: [1, 0.42, 0.2, 0.09], taus: [0.62, 0.34, 0.17, 0.09], strike: 0.2, rng: rng.sub('bell'), gain: 0.7 }), 0.01, 1, 0.04);
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.3, mix: 0.2, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gOvenTimerBeep = (p, rng, seed) => {
  const dur = 0.05 + (p.beeps - 1) * 0.22 + 0.16;
  const b = stereoBuf(dur), r = rng.sub('beep');
  for (let k = 0; k < p.beeps; k++) {
    const n = sec(0.11), m = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = smooth(Math.min(1, t / 0.006)) * (1 - smooth(Math.max(0, (t - 0.075) / 0.03)));
      m[i] = (Math.sin(TAU * 2730 * p.pitch * t) + 0.28 * Math.sin(TAU * 2730 * p.pitch * 3 * t) + 0.1 * Math.sin(TAU * 2730 * p.pitch * 5 * t)) * env * 0.55;
    }
    addMono(b, m, 0.04 + k * 0.22, 1, 0.04);
    void r;
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.3, mix: 0.12, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const gKitchenCrash = (p, rng, seed) => {
  const b = stereoBuf(2.4), s = p.size;
  addMono(b, metalMono(1.6, 330 / s, rng.sub('pot1'), { tau: 0.75, strike: 0.6, size: s, gain: 0.6 }), 0.02, 1, -0.2);
  addMono(b, thumpMono(0.35, { f0: 110, f1: 52, dropTau: 0.03, tau: 0.1, gain: 0.55 }), 0.02);
  addMono(b, burst(0.4, rng.sub('splash'), { type: 'lp', f: 2100, q: 0.5, attack: 0.004, tau: 0.08, gain: 0.45 }), 0.06);
  addMono(b, shardsMono(1.3, rng.sub('shards'), { count: 26, bright: 1.15 / s, gain: 0.5 }), 0.1, 1, 0.15);
  addMono(b, metalMono(1.3, 410 / s, rng.sub('pot2'), { tau: 0.6, strike: 0.5, size: s, gain: 0.48 }), 0.33, 1, 0.28);
  // lid wobbling to rest
  let at = 0.62, step = 0.11;
  for (let k = 0, g = 0.3; k < 7; k++, g *= 0.82, step *= 1.08) {
    addMono(b, metalMono(0.35, 1480 / s * rng.sub(`lid${k}`).range(0.97, 1.03), rng.sub(`lidr${k}`), { tau: 0.11, strike: 0.3, gain: g, ratios: [1, 1.58, 2.31, 3.05, 4.4] }), at, 1, 0.1 * Math.sin(k * 1.9));
    at += step + rng.sub(`lidj${k}`).range(0, 0.02);
  }
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.4, mix: 0.22, tail: 0.35 });
  return { l: rv.l, r: rv.r };
};

const partA = [
  { id: 'footstep_wood', category: 'footsteps', duration: 0.42, seed: 1001, peak: 0.82, description: 'Single footstep on a hollow wooden floor.', tags: ['footstep', 'wood', 'interior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('wood') },
  { id: 'footstep_tile', category: 'footsteps', duration: 0.42, seed: 1002, peak: 0.82, description: 'Single footstep on hard ceramic tile with a bright click.', tags: ['footstep', 'tile', 'kitchen', 'interior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('tile') },
  { id: 'footstep_carpet', category: 'footsteps', duration: 0.42, seed: 1003, peak: 0.82, description: 'Soft muffled footstep on carpet.', tags: ['footstep', 'carpet', 'soft', 'interior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('carpet') },
  { id: 'footstep_concrete', category: 'footsteps', duration: 0.42, seed: 1004, peak: 0.82, description: 'Snappy footstep on concrete or pavement.', tags: ['footstep', 'concrete', 'street', 'exterior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('concrete') },
  { id: 'footstep_gravel', category: 'footsteps', duration: 0.42, seed: 1005, peak: 0.82, description: 'Crunching footstep on gravel with scattered grains.', tags: ['footstep', 'gravel', 'exterior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('gravel') },
  { id: 'footstep_grass', category: 'footsteps', duration: 0.42, seed: 1006, peak: 0.82, description: 'Soft rustling footstep on grass or lawn.', tags: ['footstep', 'grass', 'park', 'exterior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('grass') },
  { id: 'footstep_metal', category: 'footsteps', duration: 0.42, seed: 1007, peak: 0.82, description: 'Ringing footstep on a metal grate or platform.', tags: ['footstep', 'metal', 'industrial'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('metal') },
  { id: 'footstep_stairs', category: 'footsteps', duration: 0.42, seed: 1008, peak: 0.82, description: 'Two-part hollow footfall on wooden stairs.', tags: ['footstep', 'stairs', 'wood', 'interior'], parameters: { weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: footstepGen('stairs') },
  { id: 'footsteps_walk', category: 'footsteps', duration: 3.17, durationFrom: p => (p.steps - 1) * p.pace + 0.42, seed: 1009, peak: 0.84, description: 'A walking sequence of footsteps on a chosen surface, slightly panned left/right.', tags: ['footstep', 'walk', 'sequence', 'movement'], parameters: { surface: P.en(['wood', 'tile', 'carpet', 'concrete', 'gravel', 'grass', 'metal', 'stairs'], 'wood', 'Walking surface'), steps: P.int(6, 2, 12, 'Number of steps'), pace: P.num(0.55, 0.3, 1, 'Seconds between steps', 0.01), weight: P.num(1, 0.4, 1.8, 'Step weight / loudness', 0.05) }, render: gFootstepsWalk },

  { id: 'door_open_creak', category: 'doors', duration: 1.4, seed: 1101, peak: 0.82, description: 'Latch release and a long stick-slip hinge creak as a door swings open.', tags: ['door', 'open', 'creak', 'interior'], parameters: { pitch: P.num(1, 0.7, 1.5, 'Creak pitch multiplier', 0.01) }, render: gDoorOpenCreak },
  { id: 'door_close', category: 'doors', duration: 0.8, seed: 1102, peak: 0.86, description: 'Door pulled shut with a latch click, soft body thud and frame rattle.', tags: ['door', 'close', 'interior'], parameters: { weight: P.num(1, 0.5, 1.8, 'Door weight / loudness', 0.05) }, render: gDoorClose },
  { id: 'door_slam', category: 'doors', duration: 1.0, seed: 1103, peak: 0.9, description: 'Heavy door slam with low impact, wood body and a short room tail.', tags: ['door', 'slam', 'impact', 'dramatic'], parameters: { force: P.num(1, 0.5, 1.6, 'Slam force', 0.05) }, render: gDoorSlam },
  { id: 'door_knock', category: 'doors', duration: 1.19, durationFrom: p => 0.3 + (p.knocks - 1) * 0.27 + 0.35, seed: 1104, peak: 0.85, description: 'Rhythmic knuckle knocks on a wooden door.', tags: ['door', 'knock', 'entrance'], parameters: { knocks: P.int(3, 1, 6, 'Number of knocks'), weight: P.num(1, 0.5, 1.6, 'Knock weight', 0.05) }, render: gDoorKnock },
  { id: 'door_locked_rattle', category: 'doors', duration: 0.92, durationFrom: p => (p.attempts - 1) * 0.3 + 0.62, seed: 1105, peak: 0.82, description: 'Locked door handle jiggling and rattling in the frame.', tags: ['door', 'locked', 'rattle', 'frustration'], parameters: { attempts: P.int(2, 1, 4, 'Handle attempts') }, render: gDoorLockedRattle },

  { id: 'drawer_open', category: 'drawers', duration: 0.7, seed: 1201, peak: 0.82, description: 'Wooden drawer sliding open and stopping against its runners.', tags: ['drawer', 'open', 'wood', 'kitchen'], parameters: { weight: P.num(1, 0.5, 1.6, 'Drawer weight', 0.05) }, render: gDrawerOpen },
  { id: 'drawer_close', category: 'drawers', duration: 0.55, seed: 1202, peak: 0.84, description: 'Wooden drawer pushed shut with a thunk and small rattle.', tags: ['drawer', 'close', 'wood', 'kitchen'], parameters: { weight: P.num(1, 0.5, 1.6, 'Drawer weight', 0.05) }, render: gDrawerClose },
  { id: 'drawer_metal', category: 'drawers', duration: 0.8, seed: 1203, peak: 0.84, description: 'Metal filing-cabinet drawer rattling open and clanking shut.', tags: ['drawer', 'metal', 'office', 'file'], parameters: { weight: P.num(1, 0.5, 1.6, 'Drawer weight', 0.05) }, render: gDrawerMetal },

  { id: 'dishwasher_hum', category: 'kitchen', duration: 8, loop: true, seed: 1301, peak: 0.72, description: 'Seamless commercial dishwasher loop: motor hum, sloshing water, spray cycles and rack ticks.', tags: ['kitchen', 'dishwasher', 'hum', 'loop', 'appliance'], parameters: { load: P.num(1, 0.4, 1.6, 'Machine load / intensity', 0.05) }, render: gDishwasherHum },
  { id: 'dishwasher_steam', category: 'kitchen', duration: 2.6, seed: 1302, peak: 0.84, description: 'Pressure valve pop followed by a fluttering burst of steam hiss.', tags: ['kitchen', 'dishwasher', 'steam', 'hiss', 'appliance'], parameters: { intensity: P.num(1, 0.4, 1.6, 'Steam intensity', 0.05) }, render: gDishwasherSteam },
  { id: 'pot_clatter', category: 'kitchen', duration: 1.8, seed: 1303, peak: 0.88, description: 'Metal pots clattering and bouncing on a kitchen counter.', tags: ['kitchen', 'pot', 'clatter', 'metal', 'cookware'], parameters: { pots: P.int(2, 1, 4, 'Number of pots'), hardness: P.num(1, 0.5, 1.5, 'Brightness / strike hardness', 0.05) }, render: gPotClatter },
  { id: 'fridge_groan', category: 'kitchen', duration: 3.2, seed: 1304, peak: 0.8, description: 'Old refrigerator compressor groaning to life with a rumbling groan and rattle.', tags: ['kitchen', 'fridge', 'groan', 'appliance', 'low'], parameters: { pitch: P.num(1, 0.6, 1.4, 'Groan pitch multiplier', 0.05) }, render: gFridgeGroan },
  { id: 'fridge_door', category: 'kitchen', duration: 0.9, seed: 1305, peak: 0.84, description: 'Refrigerator door pulled open: suction thump, seal peel and bottle clinks.', tags: ['kitchen', 'fridge', 'door', 'seal'], parameters: { weight: P.num(1, 0.5, 1.6, 'Door weight', 0.05) }, render: gFridgeDoor },
  { id: 'plate_clink', category: 'kitchen', duration: 0.7, seed: 1306, peak: 0.8, description: 'Ceramic plate clinks: a strike with two softer settling pings.', tags: ['kitchen', 'plate', 'clink', 'ceramic', 'restaurant'], parameters: { pitch: P.num(1, 0.8, 1.6, 'Plate pitch multiplier', 0.05) }, render: gPlateClink },
  { id: 'plate_stack', category: 'kitchen', duration: 1.2, seed: 1307, peak: 0.8, description: 'Stack of plates being set down and sliding into place.', tags: ['kitchen', 'plate', 'stack', 'ceramic', 'restaurant'], parameters: { count: P.int(4, 2, 8, 'Plate clinks in the stack'), pitch: P.num(1, 0.8, 1.5, 'Plate pitch multiplier', 0.05) }, render: gPlateStack },
  { id: 'pouring_water', category: 'kitchen', duration: 3.0, seed: 1308, peak: 0.78, description: 'Water poured into a vessel with a rising stream of bubbles and a final splash.', tags: ['kitchen', 'water', 'pour', 'liquid'], parameters: { flow: P.num(1, 0.5, 1.6, 'Flow rate', 0.05) }, render: gPouringWater },
  { id: 'faucet_run', category: 'kitchen', duration: 5, loop: true, seed: 1309, peak: 0.68, description: 'Seamless running faucet and sink water bed.', tags: ['kitchen', 'water', 'faucet', 'loop'], parameters: { flow: P.num(1, 0.5, 1.6, 'Flow rate', 0.05) }, render: gFaucetRun },
  { id: 'sizzle_pan', category: 'kitchen', duration: 5, loop: true, seed: 1310, peak: 0.72, description: 'Seamless hot-pan sizzle with crackling pops.', tags: ['kitchen', 'sizzle', 'frying', 'cooking', 'loop'], parameters: { heat: P.num(1, 0.5, 1.6, 'Heat / sizzle density', 0.05) }, render: gSizzlePan },
  { id: 'kettle_whistle', category: 'kitchen', duration: 4.0, seed: 1311, peak: 0.8, description: 'Kettle coming to a boil and whistling a rising steam tone.', tags: ['kitchen', 'kettle', 'whistle', 'steam'], parameters: { pitch: P.num(1, 0.85, 1.3, 'Whistle pitch multiplier', 0.01) }, render: gKettleWhistle },
  { id: 'microwave_ding', category: 'kitchen', duration: 1.8, seed: 1312, peak: 0.8, description: 'Microwave bell ding with inharmonic shimmer.', tags: ['kitchen', 'microwave', 'ding', 'bell'], parameters: { pitch: P.num(1, 0.85, 1.3, 'Bell pitch multiplier', 0.01) }, render: gMicrowaveDing },
  { id: 'oven_timer_beep', category: 'kitchen', duration: 0.65, durationFrom: p => 0.05 + (p.beeps - 1) * 0.22 + 0.16, seed: 1313, peak: 0.76, description: 'Electronic oven-timer beeps.', tags: ['kitchen', 'timer', 'beep', 'electronic'], parameters: { beeps: P.int(3, 1, 6, 'Number of beeps'), pitch: P.num(1, 0.85, 1.3, 'Beep pitch multiplier', 0.01) }, render: gOvenTimerBeep },
  { id: 'kitchen_crash', category: 'kitchen', duration: 2.4, seed: 1314, peak: 0.9, description: 'Kitchen catastrophe: pots, plates, shards, splash and a wobbling lid.', tags: ['kitchen', 'crash', 'pots', 'plates', 'incident', 'chaos'], parameters: { size: P.num(1, 0.5, 1.5, 'Crash size (larger = lower / heavier)', 0.05) }, render: gKitchenCrash },
];
// ===========================================================================
// PART B — ambience, weather, crowd, impacts
// ===========================================================================

function bedNoise(b, n, rng, { pinkAmt = 1, whiteAmt = 0, lp = 500, hp = 0, gain = 0.3, mod = null, bp = 0, q = 0.6 } = {}) {
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const r = rng.sub(name);
    const p = pink(n, r), w = white(n, r);
    const f1 = lp ? new BQ('lp', lp, 0.7) : null, f2 = hp ? new BQ('hp', hp, 0.7) : null, f3 = bp ? new BQ('bp', bp, q) : null;
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      let x = p[i] * 2.6 * pinkAmt + w[i] * whiteAmt;
      if (f1) x = f1.step(x);
      if (f2) x = f2.step(x);
      if (f3) x = f3.step(x);
      const t = i / SR;
      const m = mod ? mod(t, side) : 1;
      dst[i] += x * gain * m;
    }
  }
}

const gAmbRestaurant = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('air'), { lp: 320, gain: 0.5, mod: t => 0.9 + 0.1 * Math.sin(TAU * 0.08 * t) });
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; hum[i] = 0.03 * Math.sin(TAU * 100 * t) + 0.02 * Math.sin(TAU * 50 * t + 0.4); }
  addMono(b, hum, 0, 1, 0.1);
  addBabbleStereo(b, total + extra, rng.sub('babble'), { voices: 16, pitch: [95, 210], level: 0.3, rate: [2.8, 5.0], breath: 0.1 });
  const r = rng.sub('props');
  for (let k = 0; k < 13; k++) {
    const at = r.range(0.1, total + extra - 0.5);
    if (r.chance(0.7)) addMono(b, clinkMono(0.5, r.range(1700, 2700), r.sub(`c${k}`), { tau: r.range(0.09, 0.17), gain: r.range(0.08, 0.2), strike: 0.25 }), at, 1, r.range(-0.7, 0.7));
    else addMono(b, bellMono(0.6, r.range(1500, 2300), { ratios: [1, 2.32, 4.25], amps: [1, 0.4, 0.2], taus: [0.3, 0.14, 0.07], strike: 0.1, rng: r.sub(`g${k}`), gain: r.range(0.05, 0.11) }), at, 1, r.range(-0.6, 0.6));
  }
  for (let k = 0; k < 2; k++) {
    const rr = r.sub(`ch${k}`), m = burst(0.32, rr, { type: 'bp', f: rr.range(380, 520), q: 3.5, attack: 0.05, tau: 0.12, gain: 0.1 });
    addMono(b, m, rr.range(1, total - 1), 1, rr.range(-0.5, 0.5));
  }
  return wrapTail(b, total);
};

const gAmbOffice = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('hvac'), { lp: 480, gain: 0.75, mod: t => 0.92 + 0.08 * Math.sin(TAU * 0.11 * t) });
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; hum[i] = 0.02 * Math.sin(TAU * 120 * t) + 0.012 * Math.sin(TAU * 240 * t + 0.4) + 0.004 * Math.sin(TAU * 360 * t); }
  addMono(b, hum, 0, 1, 0);
  // fluorescent ballast buzz
  const r = rng.sub('furniture');
  const buzz = noteMono(120, total + extra, { wave: 'saw', lp: 2400, gain: 0.03, attack: 0.3, release: 0.3 });
  addMono(b, buzz, 0, 1, 0.4);
  for (const [at, len, pan] of [[1.2, 1.4, -0.3], [5.3, 1.1, 0.35], [8.9, 1.7, -0.1]]) {
    addMono(b, typingMono(len, r.sub(`kb${at}`), { keys: Math.round(len * 6.5), gain: 0.16 }), at, 1, pan);
  }
  // printer
  const pr = burst(1.25, r.sub('printer'), { type: 'bp', f: 720, q: 0.8, attack: 0.08, tau: 2, gain: 0.1 });
  for (let i = 0; i < pr.length; i++) { const t = i / SR; pr[i] *= (0.55 + 0.45 * Math.abs(Math.sin(TAU * 24 * t))) * smooth(Math.min(1, t / 0.08)) * smooth(Math.min(1, (1.25 - t) / 0.2)); }
  addMono(b, pr, 3.1, 1, 0.45);
  // distant phone warble
  for (const [at, pan] of [[6.7, -0.6]]) {
    const rr = r.sub('phone'), m = new Float32Array(sec(0.9));
    for (let i = 0; i < m.length; i++) {
      const t = i / SR, war = Math.sin(TAU * 16 * t) > 0 ? 1 : 0;
      m[i] = (Math.sin(TAU * 980 * t) + Math.sin(TAU * 1240 * t)) * war * smooth(Math.min(1, t / 0.02)) * smooth(Math.min(1, (0.9 - t) / 0.05)) * 0.12;
    }
    bq(m, 'lp', 1700, 0.7);
    addMono(b, m, at, 1, pan);
    void rr;
  }
  // chair creak
  addMono(b, burst(0.4, r.sub('chair'), { type: 'bp', f: 820, q: 2.5, attack: 0.08, tau: 0.16, gain: 0.06 }), 9.8, 1, -0.45);
  return wrapTail(b, total);
};

const gAmbOutdoorStreet = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('traffic'), { lp: 420, gain: 1.0, mod: t => 0.75 + 0.2 * Math.sin(TAU * 0.09 * t) + 0.08 * Math.sin(TAU * 0.23 * t + 1) });
  bedNoise(b, n, rng.sub('hiss'), { lp: 0, hp: 2800, whiteAmt: 0.18, pinkAmt: 0, gain: 0.12, mod: t => 0.7 + 0.3 * Math.sin(TAU * 0.13 * t + 2) });
  bedNoise(b, n, rng.sub('breeze'), { lp: 0, bp: 620, q: 0.7, gain: 0.55, mod: t => 0.45 + 0.35 * Math.sin(TAU * 0.11 * t + 0.5) });
  // car pass-by with pan sweep
  const cr = rng.sub('car'), cn = sec(3.0), car = new Float32Array(cn), low = new Float32Array(cn);
  const cw = pink(cn, cr), cbp = new BQ('bp', 700, 0.6), clp = new BQ('lp', 220, 0.7);
  for (let i = 0; i < cn; i++) {
    const t = i / SR, x = t / 3.0, env = Math.pow(Math.sin(Math.PI * x), 2.2);
    car[i] = cbp.step(cw[i] * 3) * env * 0.85;
    low[i] = clp.step(cw[i] * 3) * env * 0.7;
    const pan = (x * 2 - 1) * 0.75, gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
    const s = Math.round((4.6 + t) * SR);
    if (s + i < n) { b.l[s + i] += (car[i] * gl + low[i]); b.r[s + i] += (car[i] * gr + low[i]); }
  }
  const br = rng.sub('birds');
  for (const [at, pan] of [[1.6, -0.6], [7.2, 0.55], [9.1, 0.2]]) {
    const m = chirpMono(br, br.range(3000, 3900), br.int(2, 4));
    addMono(b, m, at, 0.18, pan);
  }
  return wrapTail(b, total);
};

const gAmbOutdoorPark = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('breeze'), { lp: 760, gain: 0.6, mod: t => 0.6 + 0.3 * Math.sin(TAU * 0.1 * t) + 0.1 * Math.sin(TAU * 0.27 * t + 1) });
  bedNoise(b, n, rng.sub('leaves'), { lp: 0, hp: 3400, whiteAmt: 0.3, pinkAmt: 0.15, gain: 0.35, mod: t => 0.4 + 0.3 * Math.sin(TAU * 0.43 * t) * Math.sin(TAU * 0.11 * t + 0.4) + 0.3 });
  bedNoise(b, n, rng.sub('city'), { lp: 280, gain: 0.55 });
  const br = rng.sub('birds');
  for (let k = 0; k < 7; k++) {
    const at = br.range(0.2, total + extra - 1.5), pan = br.range(-0.75, 0.75);
    addMono(b, chirpMono(br, br.range(2600, 4300), br.int(2, 5), br.range(0.06, 0.11)), at, br.range(0.14, 0.3), pan);
  }
  addBabbleStereo(b, total + extra, rng.sub('kids'), { voices: 4, pitch: [220, 330], level: 0.08, rate: [2.4, 4.2], breath: 0.12 });
  return wrapTail(b, total);
};

const gAmbArenaCrowd = (p, rng, seed) => {
  const total = 12, extra = 0.9, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('roar'), { lp: 0, bp: 560, q: 0.45, gain: 0.95, mod: t => 0.8 + 0.15 * Math.sin(TAU * 0.07 * t) + 0.08 * Math.sin(TAU * 0.19 * t + 1) });
  bedNoise(b, n, rng.sub('roar2'), { lp: 0, bp: 1300, q: 0.5, gain: 0.42, mod: t => 0.75 + 0.2 * Math.sin(TAU * 0.09 * t + 0.6) });
  bedNoise(b, n, rng.sub('rumble'), { lp: 190, gain: 0.85 });
  addBabbleStereo(b, total + extra, rng.sub('crowd'), { voices: 22, pitch: [85, 205], level: 0.2, rate: [1.3, 2.8], breath: 0.12 });
  const r = rng.sub('bits');
  for (let k = 0; k < 5; k++) {
    const at = r.range(0.2, total - 0.5), pan = r.range(-0.6, 0.6);
    for (let c = 0; c < 9; c++) addMono(b, clapMono(r.sub(`cl${k}_${c}`), { dur: 0.22, f: r.range(1100, 2100), q: 0.9 }), at + c * r.range(0.13, 0.19), 0.16, pan + r.range(-0.25, 0.25));
  }
  for (const [at, pan, f] of [[3.4, 0.3, 2500], [8.6, -0.4, 2850]]) {
    const m = noteMono(f, 0.5, { wave: 'sine', glideFrom: f * 0.82, glideTime: 0.18, vibrato: 0.02, vibratoRate: 7, attack: 0.03, release: 0.15, gain: 0.14 });
    addMono(b, m, at, 1, pan);
  }
  const rv = withReverb(b.l, b.r, { room: 0.85, damp: 0.35, mix: 0.3, tail: 0.8 });
  return wrapTail(rv, total);
};

const gAmbKitchenRoom = (p, rng, seed) => {
  const total = 10, extra = 0.7, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('vent'), { lp: 720, gain: 0.55, mod: t => 0.9 + 0.1 * Math.sin(TAU * 0.1 * t) });
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, wob = 0.85 + 0.15 * Math.sin(TAU * 0.15 * t + 0.5);
    hum[i] = (0.1 * Math.sin(TAU * 100 * t) + 0.075 * Math.sin(TAU * 200 * t + 0.4) + 0.035 * Math.sin(TAU * 300 * t + 1.1) + 0.06 * Math.sin(TAU * 50 * t)) * wob;
  }
  addMono(b, hum, 0, 1, -0.15);
  const r = rng.sub('bits');
  for (let t = 0.6; t < total + extra - 0.3; t += 1.0) {
    addMono(b, modalMono(0.08, [[1900, 0.6, 0.006], [3100, 0.3, 0.004], [740, 0.25, 0.012]], { gain: 0.06 }), t + r.range(-0.01, 0.01), 1, 0.4);
  }
  for (let k = 0; k < 3; k++) {
    addMono(b, modalMono(0.4, [[r.range(800, 1400), 1, 0.05], [r.range(1500, 2300), 0.5, 0.03]], { gain: 0.045 }), r.range(0.5, total - 0.5), 1, r.range(-0.5, 0.5));
  }
  return wrapTail(b, total);
};

const gAmbStudioRoom = (p, rng, seed) => {
  const total = 10, extra = 0.7, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('ac'), { lp: 330, gain: 0.6, mod: t => 0.95 + 0.05 * Math.sin(TAU * 0.08 * t) });
  bedNoise(b, n, rng.sub('air'), { lp: 0, hp: 5200, pinkAmt: 0.2, whiteAmt: 0.16, gain: 0.14 });
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / SR; hum[i] = 0.012 * Math.sin(TAU * 60 * t) + 0.008 * Math.sin(TAU * 120 * t + 0.7) + 0.003 * Math.sin(TAU * 180 * t); }
  addMono(b, hum, 0, 1, 0);
  return wrapTail(b, total);
};

const gAmbNewsroom = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('hvac'), { lp: 520, gain: 0.5 });
  addBabbleStereo(b, total + extra, rng.sub('voices'), { voices: 10, pitch: [95, 195], level: 0.22, rate: [2.6, 4.6], breath: 0.12 });
  const r = rng.sub('furniture');
  for (const [at, len, pan] of [[0.4, 1.2, -0.3], [2.6, 1.5, 0.3], [5.2, 1.1, -0.15], [7.5, 1.6, 0.25], [10.1, 1.0, 0.05]]) {
    addMono(b, typingMono(len, r.sub(`kb${at}`), { keys: Math.round(len * 7), gain: 0.2 }), at, 1, pan);
  }
  // teletype bursts
  for (const [at, pan] of [[1.5, 0.4], [6.3, -0.35]]) {
    const rr = r.sub(`tt${at}`);
    let t = 0;
    for (let k = 0; k < 22; k++) {
      addMono(b, modalMono(0.03, [[rr.range(2400, 3600), 1, 0.004], [rr.range(900, 1300), 0.4, 0.008]], { gain: 0.11 }), at + t, 1, pan + rr.range(-0.1, 0.1));
      t += rr.range(0.028, 0.05);
    }
  }
  // TV news chatter wash (masked, mid-band)
  const tv = formantVoice(1.8, r.sub('tv'), { pitch: 130, formants: [[620, 5, 1], [1100, 7, 0.6], [2500, 9, 0.2]], syllables: 9, rate: 1, breath: 0.1, gain: 0.12, attack: 0.15, release: 0.3 });
  bq(tv, 'bp', 950, 0.9);
  addMono(b, tv, 3.6, 1, -0.5);
  const pr = burst(1.1, r.sub('printer'), { type: 'bp', f: 780, q: 0.9, attack: 0.06, tau: 2, gain: 0.1 });
  for (let i = 0; i < pr.length; i++) { const t = i / SR; pr[i] *= 0.55 + 0.45 * Math.abs(Math.sin(TAU * 27 * t)); }
  addMono(b, pr, 8.3, 1, 0.5);
  for (const [at, pan] of [[4.2, -0.6], [9.6, 0.55]]) {
    const m = new Float32Array(sec(0.75));
    for (let i = 0; i < m.length; i++) {
      const t = i / SR, war = Math.sin(TAU * 16 * t) > 0 ? 1 : 0;
      m[i] = (Math.sin(TAU * 1020 * t) + Math.sin(TAU * 1280 * t)) * war * smooth(Math.min(1, t / 0.02)) * smooth(Math.min(1, (0.75 - t) / 0.05)) * 0.11;
    }
    bq(m, 'lp', 1800, 0.7);
    addMono(b, m, at, 1, pan);
  }
  return wrapTail(b, total);
};

const gAmbBanquetHall = (p, rng, seed) => {
  const total = 12, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('hall'), { lp: 380, gain: 0.55, mod: t => 0.88 + 0.12 * Math.sin(TAU * 0.07 * t + 0.4) });
  bedNoise(b, n, rng.sub('air'), { lp: 0, bp: 900, q: 0.5, gain: 0.38, mod: t => 0.75 + 0.2 * Math.sin(TAU * 0.06 * t + 1.1) });
  addBabbleStereo(b, total + extra, rng.sub('guests'), { voices: 16, pitch: [90, 205], level: 0.26, rate: [2.2, 4.2], breath: 0.1 });
  const r = rng.sub('props');
  for (let k = 0; k < 10; k++) {
    const at = r.range(0.2, total - 0.3);
    addMono(b, bellMono(0.7, r.range(3200, 5600), { ratios: [1, 2.32, 4.25], amps: [1, 0.35, 0.15], taus: [0.3, 0.14, 0.07], strike: 0.1, rng: r.sub(`tin${k}`), gain: r.range(0.035, 0.085) }), at, 1, r.range(-0.8, 0.8));
  }
  for (let k = 0; k < 6; k++) addMono(b, clinkMono(0.5, r.range(1700, 2500), r.sub(`cl${k}`), { tau: 0.14, gain: r.range(0.07, 0.15), strike: 0.25 }), r.range(0.2, total - 0.2), 1, r.range(-0.7, 0.7));
  const rv = withReverb(b.l, b.r, { room: 0.85, damp: 0.4, mix: 0.3, tail: 0.8 });
  return wrapTail(rv, total);
};

function chirpMono(rng, base, syllables = 3, len = 0.085) {
  const gap = len * 0.82, total = syllables * gap + 0.08, out = new Float32Array(sec(total));
  for (let s = 0; s < syllables; s++) {
    const n = sec(len), f0 = base * rng.range(0.9, 1.12), f1 = f0 * rng.range(1.15, 1.5);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const x = i / n, t = i / SR;
      const f = f0 + (f1 - f0) * smooth(x) + 120 * Math.sin(TAU * (38 + 14 * rng()) * t);
      ph += TAU * f / SR;
      const env = Math.sin(Math.PI * Math.pow(x, 0.6)) ** 1.5;
      const v = (Math.sin(ph) + 0.22 * Math.sin(2 * ph)) * env * 0.5;
      const at = Math.round((s * gap + t) * SR);
      if (at < out.length) out[at] += v;
    }
  }
  return out;
}

const gRainLight = (p, rng, seed) => {
  const total = 10, extra = 0.6, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('rain'), { lp: 0, hp: 1500, whiteAmt: 1, pinkAmt: 0.35, gain: 0.42 * p.density, mod: t => 0.82 + 0.14 * Math.sin(TAU * 0.11 * t) + 0.06 * Math.sin(TAU * 0.31 * t + 1) });
  bedNoise(b, n, rng.sub('wash'), { lp: 600, gain: 0.35 });
  const r = rng.sub('drops');
  const drops = Math.round(70 * p.density);
  for (let k = 0; k < drops; k++) {
    const at = r.range(0, total + extra - 0.1), f = r.range(1800, 5200), len = r.range(0.01, 0.03);
    const m = thumpMono(len + 0.01, { f0: f, f1: f * 0.72, dropTau: 0.004, tau: len * 0.35, attack: 0.0008, gain: r.range(0.05, 0.2) });
    addMono(b, m, at, p.density, r.range(-0.8, 0.8));
  }
  return wrapTail(b, total);
};

const gRainHeavy = (p, rng, seed) => {
  const total = 10, extra = 0.6, n = sec(total + extra), b = stereoBuf(total + extra), k = p.intensity;
  bedNoise(b, n, rng.sub('rain'), { lp: 5600, hp: 260, whiteAmt: 1, pinkAmt: 0.6, gain: 0.36 * k, mod: t => 0.84 + 0.12 * Math.sin(TAU * 0.09 * t) + 0.06 * Math.sin(TAU * 0.26 * t + 0.7) });
  bedNoise(b, n, rng.sub('roar'), { lp: 950, gain: 0.5 * k });
  bedNoise(b, n, rng.sub('rumble'), { lp: 190, gain: 0.55 * k });
  bedNoise(b, n, rng.sub('hiss'), { lp: 0, hp: 4800, whiteAmt: 0.5, pinkAmt: 0, gain: 0.22 * k });
  const r = rng.sub('splash');
  for (let c = 0; c < 34 * k; c++) {
    const m = burst(0.12, r.sub(`s${c}`), { type: 'bp', f: r.range(900, 2600), q: 0.8, attack: 0.002, tau: r.range(0.012, 0.03), gain: r.range(0.1, 0.3) });
    addMono(b, m, r.range(0, total + extra - 0.2), k, r.range(-0.8, 0.8));
  }
  return wrapTail(b, total);
};

const gWindBreeze = (p, rng, seed) => {
  const total = 10, extra = 0.6, n = sec(total + extra), b = stereoBuf(total + extra), k = p.speed;
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const r = rng.sub(name), src = pink(n, r);
    for (let i = 0; i < src.length; i++) src[i] *= 3.2;
    const body = sweepLP(src, (x, i) => {
      const t = i / SR;
      const cutoff = (260 + 620 * k) * (0.55 + 0.3 * Math.sin(TAU * 0.09 * t + (side === 'r' ? 0.7 : 0)) + 0.2 * Math.sin(TAU * 0.19 * t + 1)) * 1.25;
      return 1 - Math.exp(-TAU * cutoff / SR);
    });
    const puff = sweepBP(white(n, r), 1.6, (x, i) => {
      const t = i / SR;
      return (420 + 320 * k) * (1 + 0.35 * Math.sin(TAU * 0.13 * t + (side === 'r' ? 1.2 : 0)) + 0.15 * Math.sin(TAU * 0.29 * t));
    }, 1);
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const swell = 0.55 + 0.28 * Math.sin(TAU * 0.08 * t + (side === 'r' ? 0.9 : 0)) + 0.17 * Math.sin(TAU * 0.21 * t + 0.3);
      dst[i] += (body[i] * 1.4 + puff[i] * 0.34) * swell * k;
    }
  }
  return wrapTail(b, total);
};

const gWindStorm = (p, rng, seed) => {
  const total = 10, extra = 0.6, n = sec(total + extra), b = stereoBuf(total + extra), k = p.force;
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const r = rng.sub(name), src = white(n, r);
    const howl = sweepBP(src, 4.2, (x, i) => {
      const t = i / SR, ph = side === 'r' ? 0.8 : 0;
      return (540 + 210 * k) * (1 + 0.42 * Math.sin(TAU * 0.07 * t + ph) + 0.18 * Math.sin(TAU * 0.17 * t + 1.3));
    }, 1);
    const src2 = pink(n, r); for (let i = 0; i < n; i++) src2[i] *= 3.4;
    const low = sweepLP(src2, (x, i) => { const t = i / SR; return 1 - Math.exp(-TAU * (150 + 90 * k) * (0.8 + 0.3 * Math.sin(TAU * 0.11 * t + (side === 'r' ? 1 : 0))) / SR); });
    const buff = sweepLP(white(n, r), () => 1 - Math.exp(-TAU * 380 / SR));
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR, ph = side === 'r' ? 0.7 : 0;
      const gust = 0.42 + 0.34 * Math.sin(TAU * 0.075 * t + ph) + 0.18 * Math.sin(TAU * 0.19 * t + 1.1) + 0.06 * Math.sin(TAU * 0.51 * t);
      const g2 = Math.max(0.08, gust);
      dst[i] += (howl[i] * 0.95 + low[i] * 0.9 + buff[i] * 0.2 * (0.6 + 0.4 * Math.sin(TAU * 2.7 * t) * Math.sin(TAU * 0.31 * t + ph))) * g2 * k;
    }
  }
  return wrapTail(b, total);
};

const gThunderRoll = (p, rng, seed) => {
  const dur = 5.5, n = sec(dur), b = stereoBuf(dur), dist = p.distance, k = p.power;
  // crack (closer = brighter and louder)
  const r = rng.sub('crack');
  const crack = burst(0.5, r, { type: 'hp', f: 900, q: 0.6, attack: 0.004, tau: 0.035, gain: 0.75 * (1.1 - dist) * k });
  addMono(b, crack, 0.14, 1, 0.1);
  addMono(b, burst(0.35, r, { type: 'bp', f: 520, q: 0.5, attack: 0.006, tau: 0.05, gain: 0.55 * (1.05 - dist * 0.7) * k }), 0.14, 1, -0.1);
  // initial boom + rolling swells
  addMono(b, thumpMono(1.4, { f0: 78, f1: 30, dropTau: 0.09, tau: 0.38 + dist * 0.15, attack: 0.012, gain: 0.85 * k }), 0.16);
  const swells = [[0.22, 1.0, 0.7], [0.85, 0.75, 0.65], [1.6, 0.9, 0.8], [2.45, 0.6, 0.7], [3.35, 0.45, 0.85], [4.2, 0.25, 0.7]];
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const rr = rng.sub(name), bn = brown(n, rr), pn = pink(n, rr);
    const lp = new BQ('lp', 130 + 110 * (1 - dist), 0.7), lp2 = new BQ('lp', 320 + 500 * (1 - dist), 0.7);
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let env = 0;
      for (let s = 0; s < swells.length; s++) {
        const [at, amp, wid] = swells[s], d = t - at - (side === 'r' ? 0.03 * s : 0);
        if (d > 0) env += amp * Math.exp(-d / wid) * (1 - Math.exp(-d / 0.06));
      }
      const swell = env * smooth(Math.min(1, t / 0.16)) * (0.8 + 0.2 * Math.sin(TAU * 1.3 * t + (side === 'r' ? 1 : 0)));
      dst[i] += (lp.step(bn[i] * 2.6) * 1.05 + lp2.step(pn[i] * 2.2) * 0.55 * (1 - dist * 0.5)) * swell * 1.25 * k;
    }
  }
  const sub = thumpMono(4.5, { f0: 44, f1: 31, dropTau: 0.4, tau: 1.6, attack: 0.3, gain: 0.3 * k });
  for (let i = 0; i < sub.length; i++) sub[i] *= 0.6 + 0.4 * Math.sin(TAU * 0.7 * i / SR) ** 2;
  addMono(b, sub, 0.2);
  const rv = withReverb(b.l, b.r, { room: 0.7, damp: 0.55, mix: 0.2, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

// Crowd reaction helpers -----------------------------------------------------

function addClapCrowd(b, rng, { clappers, start = 0, end, swell = 0.3, fade = 0.8, gain = 0.25, rate = [3.2, 5.0], f = [950, 2500], envFn = null }) {
  for (let c = 0; c < clappers; c++) {
    const r = rng.sub(`clapper${c}`);
    const pan = r.range(-0.85, 0.85), cf = r.range(f[0], f[1]), cq = r.range(0.7, 1.4), tau = r.range(0.011, 0.024), cr = r.range(rate[0], rate[1]);
    const g = r.range(0.5, 1) * gain;
    let t = start + r.range(0, 1 / cr);
    while (t < end) {
      const x = (t - start) / Math.max(1e-6, end - start);
      const env = envFn ? envFn(t) : smooth(Math.min(1, (t - start) / swell)) * smooth(Math.min(1, (end - t) / fade));
      const m = burst(tau * 9, r.sub(`c${Math.round(t * 1000)}`), { type: 'bp', f: cf * r.range(0.9, 1.1), q: cq, attack: 0.0008, tau, gain: g * env });
      addMono(b, m, t, 1, pan);
      t += (1 / cr) * r.range(0.82, 1.18);
    }
  }
}

const gApplauseSmall = (p, rng, seed) => {
  const dur = 3.5, b = stereoBuf(dur), k = p.energy;
  const r = rng.sub('crowd');
  addClapCrowd(b, r, { clappers: 15, start: 0, end: dur, swell: 0.32, fade: 0.75, gain: 0.42 * k });
  bedNoise(b, sec(dur), r.sub('bed'), { lp: 0, bp: 1300, q: 0.5, pinkAmt: 0.8, whiteAmt: 0.2, gain: 0.12 * k, mod: t => smooth(Math.min(1, t / 0.4)) * smooth(Math.min(1, (dur - t) / 0.8)) });
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.4, mix: 0.16, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gApplauseLarge = (p, rng, seed) => {
  const dur = 5.0, b = stereoBuf(dur), k = p.energy;
  const r = rng.sub('crowd');
  const envFn = t => smooth(Math.min(1, t / 0.55)) * (0.82 + 0.18 * Math.sin(TAU * 0.7 * t)) * smooth(Math.min(1, (dur - t) / 1.25));
  addClapCrowd(b, r, { clappers: 40, start: 0, end: dur, swell: 0.55, fade: 1.25, gain: 0.34 * k, envFn });
  bedNoise(b, sec(dur), r.sub('roar'), { lp: 0, bp: 1050, q: 0.45, pinkAmt: 0.8, whiteAmt: 0.25, gain: 0.34 * k, mod: (t) => smooth(Math.min(1, t / 0.6)) * smooth(Math.min(1, (dur - t) / 1.4)) });
  const wr = r.sub('whoops');
  for (let w = 0; w < 4; w++) {
    const v = formantVoice(0.75, wr, { pitch: wr.range(300, 430), pitchEnd: wr.range(360, 500), formants: [[380, 8, 1], [840, 9, 0.7], [2450, 10, 0.2]], syllables: 1, attack: 0.08, release: 0.35, breath: 0.1, gain: 0.17 * k });
    addMono(b, v, wr.range(0.5, 2.4), 1, wr.range(-0.7, 0.7));
  }
  for (let w = 0; w < 2; w++) {
    const f = wr.range(2300, 3000);
    addMono(b, noteMono(f, 0.45, { wave: 'sine', glideFrom: f * 0.8, glideTime: 0.15, vibrato: 0.025, attack: 0.03, release: 0.15, gain: 0.09 * k }), wr.range(0.8, 3.2), 1, wr.range(-0.6, 0.6));
  }
  const rv = withReverb(b.l, b.r, { room: 0.72, damp: 0.35, mix: 0.28, tail: 0.45 });
  return { l: rv.l, r: rv.r };
};

const gCrowdCheer = (p, rng, seed) => {
  const dur = 3.0, b = stereoBuf(dur), k = p.energy, r = rng.sub('cheer');
  addClapCrowd(b, r, { clappers: 22, start: 0, end: dur, swell: 0.3, fade: 0.9, gain: 0.28 * k });
  bedNoise(b, sec(dur), r.sub('roar'), { lp: 0, bp: 880, q: 0.45, pinkAmt: 0.7, whiteAmt: 0.3, gain: 0.4 * k, mod: t => smooth(Math.min(1, t / 0.3)) * smooth(Math.min(1, (dur - t) / 1.0)) });
  for (let w = 0; w < 7; w++) {
    const rr = r.sub(`v${w}`), start = rr.range(0.05, 1.1), len = rr.range(0.55, 0.95);
    const v = formantVoice(len, rr, { pitch: rr.range(270, 480), pitchEnd: rr.range(380, 620), formants: [[360, 8, 1], [820, 9, 0.7], [2450, 10, 0.2]], syllables: 1, attack: 0.07, release: 0.38, breath: 0.1, gain: rr.range(0.16, 0.3) * k, tremor: 0.02 });
    addMono(b, v, start, 1, rr.range(-0.75, 0.75));
  }
  for (let w = 0; w < 3; w++) {
    const rr = r.sub(`wh${w}`), f = rr.range(2200, 3100);
    addMono(b, noteMono(f, 0.5, { wave: 'sine', glideFrom: f * 0.78, glideTime: 0.16, vibrato: 0.03, vibratoRate: 7.5, attack: 0.04, release: 0.16, gain: 0.11 * k }), rr.range(0.3, 1.9), 1, rr.range(-0.7, 0.7));
  }
  const rv = withReverb(b.l, b.r, { room: 0.65, damp: 0.35, mix: 0.22, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gCrowdLaugh = (p, rng, seed) => {
  const dur = 2.5, b = stereoBuf(dur), k = p.energy, r = rng.sub('laugh');
  const voices = Math.max(3, Math.round(4 + p.size * 5));
  for (let v = 0; v < voices; v++) {
    const rr = r.sub(`v${v}`);
    const start = rr.range(0.04, 0.42 + (1 - p.size) * 0.2);
    const pitch = rr.range(105, 265) * (1.12 - p.size * 0.16);
    const syl = rr.int(3, 7), len = Math.min(1.75, syl / rr.range(4.0, 5.3) + 0.28);
    const m = formantVoice(len, rr, {
      pitch, pitchEnd: pitch * rr.range(0.82, 0.94), formants: [[rr.range(640, 860), 5.5, 1], [rr.range(1050, 1380), 7.5, 0.78], [2580, 10, 0.24]],
      syllables: syl, attack: 0.02, release: 0.26, syllableDecay: 0.42, breath: 0.14, gain: rr.range(0.34, 0.62) * k,
    });
    addMono(b, m, start, 1, rr.range(-0.8, 0.8));
  }
  // collective breath
  bedNoise(b, sec(dur), r.sub('room'), { lp: 0, bp: 1100, q: 0.5, pinkAmt: 0.7, whiteAmt: 0.3, gain: 0.09 * k, mod: t => smooth(Math.min(1, t / 0.15)) * smooth(Math.min(1, (dur - t) / 0.7)) });
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.35, mix: 0.2, tail: 0.35 });
  return { l: rv.l, r: rv.r };
};

const gCrowdGasp = (p, rng, seed) => {
  const dur = 1.2, n = sec(dur), b = stereoBuf(dur), r = rng.sub('gasp'), k = p.size;
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const rr = r.sub(name), w = white(n, rr), pk = pink(n, rr);
    for (let i = 0; i < n; i++) pk[i] *= 3.2;
    const src = Float32Array.from(w);
    for (let i = 0; i < n; i++) src[i] = w[i] * 0.7 + pk[i] * 0.4;
    const sw = sweepBP(src, 1.5, (x) => 520 + 560 * smooth(Math.min(1, x * 1.7)), 1.5);
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = smooth(Math.min(1, t / 0.24)) * (1 - smooth(Math.max(0, (t - 0.26) / 0.3)));
      dst[i] += sw[i] * env * 0.9 * k;
    }
  }
  for (let v = 0; v < 4; v++) {
    const rr = r.sub(`v${v}`);
    const m = formantVoice(0.6, rr, { pitch: rr.range(150, 215), pitchEnd: rr.range(175, 230), formants: [[520, 6, 1], [900, 8, 0.62], [2500, 10, 0.2]], syllables: 0, attack: 0.1, release: 0.36, breath: 0.1, gain: 0.16 * k });
    addMono(b, m, rr.range(0.02, 0.12), 1, rr.range(-0.7, 0.7));
  }
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.35, mix: 0.16, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

const gCrowdGroan = (p, rng, seed) => {
  const dur = 1.6, b = stereoBuf(dur), r = rng.sub('groan'), k = p.size;
  for (let v = 0; v < 7; v++) {
    const rr = r.sub(`v${v}`), p0 = rr.range(140, 210), p1 = p0 * rr.range(0.55, 0.68);
    const m = formantVoice(rr.range(1.15, 1.5), rr, { pitch: p0, pitchEnd: p1, formants: [[rr.range(520, 660), 6, 1], [rr.range(820, 980), 8, 0.7], [2500, 10, 0.18]], syllables: 0, attack: 0.07, release: 0.55, breath: 0.08, gain: rr.range(0.24, 0.42) * k });
    addMono(b, m, rr.range(0.03, 0.2), 1, rr.range(-0.7, 0.7));
  }
  bedNoise(b, sec(dur), r.sub('air'), { lp: 0, bp: 500, q: 0.5, pinkAmt: 0.7, whiteAmt: 0.2, gain: 0.06 * k, mod: t => smooth(Math.min(1, t / 0.1)) * smooth(Math.min(1, (dur - t) / 0.6)) });
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.4, mix: 0.16, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gCrowdOooh = (p, rng, seed) => {
  const dur = 1.5, b = stereoBuf(dur), r = rng.sub('oooh'), k = p.size;
  for (let v = 0; v < 6; v++) {
    const rr = r.sub(`v${v}`), p0 = rr.range(135, 190), p1 = p0 * rr.range(1.45, 1.85);
    const m = formantVoice(rr.range(1.0, 1.3), rr, { pitch: p0, pitchEnd: p1, formants: [[330, 7, 1], [780, 9, 0.68], [2400, 10, 0.18]], syllables: 0, attack: 0.16, release: 0.5, breath: 0.1, gain: rr.range(0.24, 0.42) * k });
    addMono(b, m, rr.range(0.02, 0.16), 1, rr.range(-0.7, 0.7));
  }
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.4, mix: 0.16, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

// Impacts --------------------------------------------------------------------

const gImpactThud = (p, rng, seed) => {
  const dur = 0.7, b = stereoBuf(dur), w = p.weight, k = p.pitch;
  addMono(b, thumpMono(0.5, { f0: 96 * k, f1: 42 * k, dropTau: 0.028, tau: 0.12, gain: 0.9 * w }), 0.01);
  addMono(b, modalMono(0.4, [[68 * k, 0.5, 0.13], [124 * k, 0.3, 0.07]], { gain: 0.55 * w }), 0.01);
  addMono(b, burst(0.15, rng.sub('body'), { type: 'lp', f: 420, q: 0.6, tau: 0.03, gain: 0.55 * w }), 0.01);
  addMono(b, burst(0.04, rng.sub('tick'), { type: 'bp', f: 1500, q: 0.7, tau: 0.005, gain: 0.16 }), 0.01);
  softClip(b.l, 1.25); softClip(b.r, 1.25);
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.6, mix: 0.12, tail: 0.12 });
  return { l: rv.l, r: rv.r };
};

const gImpactPunch = (p, rng, seed) => {
  const dur = 0.45, b = stereoBuf(dur), w = p.weight;
  addMono(b, thumpMono(0.25, { f0: 155, f1: 66, dropTau: 0.022, tau: 0.06, gain: 0.85 * w }), 0.008);
  addMono(b, burst(0.12, rng.sub('slap'), { type: 'bp', f: 1150, q: 0.7, attack: 0.001, tau: 0.022, gain: 0.8 * w }), 0.008);
  addMono(b, burst(0.04, rng.sub('skin'), { type: 'hp', f: 2600, q: 0.7, tau: 0.006, gain: 0.4 * w }), 0.008);
  softClip(b.l, 1.6); softClip(b.r, 1.6);
  const rv = withReverb(b.l, b.r, { room: 0.3, damp: 0.6, mix: 0.1, tail: 0.08 });
  return { l: rv.l, r: rv.r };
};

const gImpactSlap = (p, rng, seed) => {
  const dur = 0.3, b = stereoBuf(dur), w = p.weight;
  addMono(b, burst(0.05, rng.sub('slap'), { type: 'hp', f: 2200, q: 0.7, attack: 0.0006, tau: 0.012, gain: 0.75 * w }), 0.005);
  addMono(b, burst(0.07, rng.sub('mid'), { type: 'bp', f: 3000, q: 0.9, attack: 0.0008, tau: 0.016, gain: 0.6 * w }), 0.005);
  addMono(b, thumpMono(0.08, { f0: 230, f1: 170, tau: 0.018, gain: 0.35 * w }), 0.005);
  softClip(b.l, 1.3); softClip(b.r, 1.3);
  return b;
};

function shardsMono(seconds, rng, { count = 30, bright = 1, gain = 1 } = {}) {
  const out = new Float32Array(sec(seconds));
  addInto(out, burst(0.06, rng, { type: 'hp', f: 4200, q: 0.6, attack: 0.0006, tau: 0.014, gain: 0.75 }));
  addInto(out, burst(0.1, rng, { type: 'bp', f: 2600, q: 0.6, attack: 0.001, tau: 0.03, gain: 0.45 }));
  for (let k = 0; k < count; k++) {
    const at = Math.pow(rng(), 2.1) * seconds * 0.8, f = rng.range(2500, 7200) * bright;
    const len = Math.min(seconds - at, rng.range(0.18, 0.5)), tau = rng.range(0.03, 0.16);
    const m = bellMono(len, f, { ratios: [1, 1.63, 2.41, 3.3], amps: [1, 0.5, 0.3, 0.15], taus: [tau, tau * 0.6, tau * 0.4, tau * 0.25], strike: 0.2, rng: rng.sub(`s${k}`), gain: rng.range(0.15, 0.45) });
    addInto(out, m, at);
  }
  if (gain !== 1) for (let i = 0; i < out.length; i++) out[i] *= gain;
  return out;
}

const gImpactGlassBreak = (p, rng, seed) => {
  const dur = 1.6, b = stereoBuf(dur), s = p.size, r = rng.sub('glass');
  addMono(b, burst(0.08, r, { type: 'hp', f: 4000, q: 0.6, attack: 0.0006, tau: 0.016, gain: 0.7 }), 0.01);
  addMono(b, burst(0.16, r, { type: 'bp', f: 2400, q: 0.6, attack: 0.001, tau: 0.035, gain: 0.55 }), 0.01);
  addMono(b, thumpMono(0.2, { f0: 140, f1: 80, tau: 0.04, gain: 0.3 }), 0.01);
  const count = Math.round(40 * s);
  for (let k = 0; k < count; k++) {
    const rr = r.sub(`sh${k}`), at = Math.pow(rr(), 2.0) * 1.15 + 0.015, f = rr.range(2400, 7200) / Math.sqrt(s);
    const len = Math.min(dur - at - 0.02, rr.range(0.2, 0.55)), tau = rr.range(0.03, 0.15);
    const m = bellMono(len, f, { ratios: [1, 1.63, 2.41, 3.3], amps: [1, 0.5, 0.3, 0.15], taus: [tau, tau * 0.6, tau * 0.4, tau * 0.25], strike: 0.2, rng: rr, gain: rr.range(0.14, 0.42) });
    addMono(b, m, at, 1, rr.range(-0.7, 0.7));
  }
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.3, mix: 0.18, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

const gImpactCrash = (p, rng, seed) => {
  const dur = 1.8, b = stereoBuf(dur), s = p.size, r = rng.sub('crash');
  addMono(b, burst(0.4, r, { type: 'lp', f: 4200 / Math.sqrt(s), q: 0.5, attack: 0.001, tau: 0.085, gain: 0.85 }), 0.01);
  addMono(b, thumpMono(0.5, { f0: 105, f1: 44, dropTau: 0.03, tau: 0.14, gain: 0.85 }), 0.01);
  addMono(b, modalMono(0.6, [[150, 0.5, 0.12], [260, 0.35, 0.08], [430, 0.2, 0.05]], { gain: 0.5 }), 0.01);
  for (let k = 0; k < 22; k++) {
    const rr = r.sub(`d${k}`), at = 0.03 + Math.pow(rr(), 1.6) * 1.15, f = rr.range(300, 3200) / s;
    const m = rr.chance(0.55)
      ? modalMono(0.3, [[f, 1, rr.range(0.02, 0.07)], [f * 1.62, 0.5, rr.range(0.015, 0.04)], [f * 2.7, 0.25, 0.02]], { gain: rr.range(0.12, 0.34) })
      : burst(0.08, rr, { type: 'bp', f, q: 0.9, tau: rr.range(0.01, 0.025), gain: rr.range(0.3, 0.7) });
    addMono(b, m, at, 1, rr.range(-0.7, 0.7));
  }
  softClip(b.l, 1.2); softClip(b.r, 1.2);
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.45, mix: 0.2, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gImpactMetalClang = (p, rng, seed) => {
  const dur = 1.8, b = stereoBuf(dur), r = rng.sub('clang');
  addMono(b, metalMono(1.7, 195 / p.size * p.pitch, r, { tau: 1.05 * Math.sqrt(p.size), strike: 0.65, gain: 0.8, ratios: [1, 1.41, 1.93, 2.56, 3.17, 4.31, 5.4, 6.8, 8.1] }), 0.01, 1, -0.08);
  addMono(b, thumpMono(0.3, { f0: 95, f1: 48, tau: 0.08, gain: 0.5 }), 0.01);
  addMono(b, burst(0.1, r, { type: 'bp', f: 2100, q: 0.7, tau: 0.014, gain: 0.4 }), 0.01, 1, 0.06);
  const rv = withReverb(b.l, b.r, { room: 0.6, damp: 0.35, mix: 0.2, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gImpactBoom = (p, rng, seed) => {
  const dur = 2.4, n = sec(dur), b = stereoBuf(dur), k = p.power, r = rng.sub('boom');
  addMono(b, thumpMono(1.9, { f0: 62, f1: 27, dropTau: 0.12, tau: 0.55, attack: 0.004, gain: 1.0 * k }), 0.01);
  // growling mid layer
  const growl = new Float32Array(sec(1.4));
  let ph = 0;
  for (let i = 0; i < growl.length; i++) {
    const t = i / SR, f = 92 * Math.exp(-t / 0.5) + 42;
    ph += TAU * f / SR;
    growl[i] = (Math.sin(ph) + 0.5 * Math.sin(2 * ph) + 0.3 * Math.sin(3 * ph)) * Math.exp(-t / 0.38) * (0.8 + 0.2 * Math.sin(TAU * 31 * t));
  }
  bq(growl, 'lp', 300, 0.8);
  addMono(b, growl, 0.01, 0.6 * k);
  addMono(b, burst(0.4, r, { type: 'lp', f: 900, q: 0.6, attack: 0.002, tau: 0.07, gain: 0.5 * k }), 0.01);
  const nL = brown(n, rng.sub('rL')), nR = brown(n, rng.sub('rR')), lpL = new BQ('lp', 150, 0.7), lpR = new BQ('lp', 150, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = Math.exp(-t / 0.7) * smooth(Math.min(1, t / 0.01));
    b.l[i] += lpL.step(nL[i] * 2.2) * env * 0.6 * k; b.r[i] += lpR.step(nR[i] * 2.2) * env * 0.6 * k;
  }
  softClip(b.l, 1.15); softClip(b.r, 1.15);
  const rv = withReverb(b.l, b.r, { room: 0.8, damp: 0.5, mix: 0.25, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const partB = [
  { id: 'amb_restaurant', category: 'ambience', duration: 12, loop: true, seed: 2001, peak: 0.68, description: 'Seamless busy restaurant bed: diner murmur, airflow, cutlery clinks and chair creaks.', tags: ['ambience', 'restaurant', 'interior', 'crowd', 'loop'], parameters: {}, render: gAmbRestaurant },
  { id: 'amb_office', category: 'ambience', duration: 12, loop: true, seed: 2002, peak: 0.64, description: 'Seamless office room tone: HVAC, fluorescent buzz, keyboard bursts, printer and a distant phone.', tags: ['ambience', 'office', 'interior', 'work', 'loop'], parameters: {}, render: gAmbOffice },
  { id: 'amb_outdoor_street', category: 'ambience', duration: 12, loop: true, seed: 2003, peak: 0.66, description: 'Seamless city street bed: traffic wash, breeze, a passing car and sparse birds.', tags: ['ambience', 'outdoor', 'street', 'city', 'loop'], parameters: {}, render: gAmbOutdoorStreet },
  { id: 'amb_outdoor_park', category: 'ambience', duration: 12, loop: true, seed: 2004, peak: 0.64, description: 'Seamless park bed: breeze, rustling leaves, birdsong and distant city wash.', tags: ['ambience', 'outdoor', 'park', 'nature', 'loop'], parameters: {}, render: gAmbOutdoorPark },
  { id: 'amb_arena_crowd', category: 'ambience', duration: 12, loop: true, seed: 2005, peak: 0.7, description: 'Seamless large-venue crowd murmur with reverberant roar, claps and whistles.', tags: ['ambience', 'arena', 'crowd', 'stadium', 'loop'], parameters: {}, render: gAmbArenaCrowd },
  { id: 'amb_kitchen_room', category: 'ambience', duration: 10, loop: true, seed: 2006, peak: 0.62, description: 'Seamless commercial kitchen room tone: fridge compressor hum, ventilation and clock ticks.', tags: ['ambience', 'kitchen', 'interior', 'appliance', 'loop'], parameters: {}, render: gAmbKitchenRoom },
  { id: 'amb_studio_room', category: 'ambience', duration: 10, loop: true, seed: 2007, peak: 0.58, description: 'Seamless quiet studio room tone: soft HVAC, mains hum and air.', tags: ['ambience', 'studio', 'interior', 'room-tone', 'loop'], parameters: {}, render: gAmbStudioRoom },
  { id: 'amb_newsroom', category: 'ambience', duration: 12, loop: true, seed: 2008, peak: 0.66, description: 'Seamless newsroom bed: keyboards, teletype bursts, muted voices, TV chatter and phones.', tags: ['ambience', 'newsroom', 'office', 'news', 'loop'], parameters: {}, render: gAmbNewsroom },
  { id: 'amb_banquet_hall', category: 'ambience', duration: 12, loop: true, seed: 2009, peak: 0.68, description: 'Seamless banquet-hall bed: reverberant guests, chandelier tinkles and plated cutlery.', tags: ['ambience', 'banquet', 'hall', 'reception', 'loop'], parameters: {}, render: gAmbBanquetHall },

  { id: 'rain_light', category: 'weather', duration: 10, loop: true, seed: 2101, peak: 0.68, description: 'Seamless light rain and drizzle with sparse drops.', tags: ['weather', 'rain', 'drizzle', 'loop', 'outdoor'], parameters: { density: P.num(1, 0.4, 1.6, 'Droplet density', 0.05) }, render: gRainLight },
  { id: 'rain_heavy', category: 'weather', duration: 10, loop: true, seed: 2102, peak: 0.74, description: 'Seamless heavy downpour with low rumble, splashes and high hiss.', tags: ['weather', 'rain', 'downpour', 'storm', 'loop'], parameters: { intensity: P.num(1, 0.5, 1.5, 'Rain intensity', 0.05) }, render: gRainHeavy },
  { id: 'wind_breeze', category: 'weather', duration: 10, loop: true, seed: 2103, peak: 0.64, description: 'Seamless gentle breeze with slow air swells.', tags: ['weather', 'wind', 'breeze', 'loop', 'outdoor'], parameters: { speed: P.num(1, 0.4, 1.6, 'Wind speed', 0.05) }, render: gWindBreeze },
  { id: 'wind_storm', category: 'weather', duration: 10, loop: true, seed: 2104, peak: 0.76, description: 'Seamless storm wind: howling gusts, buffeting and low rumble.', tags: ['weather', 'wind', 'storm', 'gust', 'loop'], parameters: { force: P.num(1, 0.5, 1.5, 'Storm force', 0.05) }, render: gWindStorm },
  { id: 'thunder_roll', category: 'weather', duration: 5.5, seed: 2105, peak: 0.9, description: 'Thunderclap with crack and long rolling rumble; distance trades crack for rumble.', tags: ['weather', 'thunder', 'storm', 'dramatic'], parameters: { distance: P.num(0.4, 0.2, 1, 'Distance (higher = more distant rumble)', 0.05), power: P.num(1, 0.5, 1.5, 'Power / loudness', 0.05) }, render: gThunderRoll },

  { id: 'crowd_applause_small', category: 'crowd', duration: 3.8, seed: 2201, peak: 0.8, description: 'Small studio-audience applause with a gentle room.', tags: ['crowd', 'applause', 'studio', 'sitcom', 'reaction'], parameters: { energy: P.num(1, 0.5, 1.5, 'Applause energy', 0.05) }, render: gApplauseSmall },
  { id: 'crowd_applause_large', category: 'crowd', duration: 5.4, seed: 2202, peak: 0.86, description: 'Large arena applause swelling with whoops, whistles and a big room tail.', tags: ['crowd', 'applause', 'arena', 'reaction'], parameters: { energy: P.num(1, 0.5, 1.5, 'Applause energy', 0.05) }, render: gApplauseLarge },
  { id: 'crowd_cheer', category: 'crowd', duration: 3.3, seed: 2203, peak: 0.86, description: 'Crowd cheer with whoops, whistles, claps and a roar.', tags: ['crowd', 'cheer', 'reaction', 'celebration'], parameters: { energy: P.num(1, 0.5, 1.5, 'Cheer energy', 0.05) }, render: gCrowdCheer },
  { id: 'crowd_laugh', category: 'crowd', duration: 2.8, seed: 2204, peak: 0.82, description: 'Sitcom studio-audience laugh built from overlapping laughers.', tags: ['crowd', 'laugh', 'studio', 'sitcom', 'reaction'], parameters: { size: P.num(1, 0.4, 1.5, 'Audience size', 0.05), energy: P.num(1, 0.5, 1.5, 'Laugh energy', 0.05) }, render: gCrowdLaugh },
  { id: 'crowd_gasp', category: 'crowd', duration: 1.45, seed: 2205, peak: 0.8, description: 'Collective audience gasp and sharp inhale.', tags: ['crowd', 'gasp', 'reaction', 'surprise'], parameters: { size: P.num(1, 0.4, 1.5, 'Crowd size', 0.05) }, render: gCrowdGasp },
  { id: 'crowd_groan', category: 'crowd', duration: 1.9, seed: 2206, peak: 0.8, description: 'Crowd groan: a descending collective disappointment.', tags: ['crowd', 'groan', 'reaction', 'disappointment'], parameters: { size: P.num(1, 0.4, 1.5, 'Crowd size', 0.05) }, render: gCrowdGroan },
  { id: 'crowd_oooh', category: 'crowd', duration: 1.8, seed: 2207, peak: 0.8, description: 'Impressed rising crowd “oooh”.', tags: ['crowd', 'oooh', 'reaction', 'impressed'], parameters: { size: P.num(1, 0.4, 1.5, 'Crowd size', 0.05) }, render: gCrowdOooh },

  { id: 'impact_thud', category: 'impacts', duration: 0.7, seed: 2301, peak: 0.9, description: 'Heavy low thud for bodies, furniture or soft drops.', tags: ['impact', 'thud', 'low', 'hit'], parameters: { weight: P.num(1, 0.4, 1.6, 'Impact weight', 0.05), pitch: P.num(1, 0.6, 1.5, 'Pitch multiplier', 0.05) }, render: gImpactThud },
  { id: 'impact_punch', category: 'impacts', duration: 0.45, seed: 2302, peak: 0.9, description: 'Cartoon-friendly punch impact: skin slap, body thump and room.', tags: ['impact', 'punch', 'hit', 'action'], parameters: { weight: P.num(1, 0.4, 1.6, 'Impact weight', 0.05) }, render: gImpactPunch },
  { id: 'impact_slap', category: 'impacts', duration: 0.3, seed: 2303, peak: 0.88, description: 'Sharp comic slap with a short body.', tags: ['impact', 'slap', 'comedy', 'hit'], parameters: { weight: P.num(1, 0.4, 1.6, 'Impact weight', 0.05) }, render: gImpactSlap },
  { id: 'impact_glass_break', category: 'impacts', duration: 1.6, seed: 2304, peak: 0.88, description: 'Glass shattering into scattering tinkling shards.', tags: ['impact', 'glass', 'shatter', 'break'], parameters: { size: P.num(1, 0.5, 1.5, 'Glass size (larger = more, lower shards)', 0.05) }, render: gImpactGlassBreak },
  { id: 'impact_crash', category: 'impacts', duration: 1.8, seed: 2305, peak: 0.9, description: 'Generic crash of debris with low impact and rattling fragments.', tags: ['impact', 'crash', 'debris', 'break'], parameters: { size: P.num(1, 0.5, 1.5, 'Crash size', 0.05) }, render: gImpactCrash },
  { id: 'impact_metal_clang', category: 'impacts', duration: 1.8, seed: 2306, peak: 0.9, description: 'Big ringing metal clang with long inharmonic decay.', tags: ['impact', 'metal', 'clang', 'ring'], parameters: { size: P.num(1, 0.5, 1.5, 'Plate size', 0.05), pitch: P.num(1, 0.7, 1.5, 'Pitch multiplier', 0.05) }, render: gImpactMetalClang },
  { id: 'impact_boom', category: 'impacts', duration: 2.4, seed: 2307, peak: 0.92, description: 'Cinematic sub boom with growl, rumble burst and reverb tail.', tags: ['impact', 'boom', 'cinematic', 'trailer', 'dramatic'], parameters: { power: P.num(1, 0.5, 1.5, 'Boom power', 0.05) }, render: gImpactBoom },
];
// ===========================================================================
// PART C1 — object handling
// ===========================================================================

function typingMono(seconds, rng, { keys = 14, gain = 0.3 } = {}) {
  const out = new Float32Array(sec(seconds)), r = rng.sub('keys');
  for (let k = 0; k < keys; k++) {
    const at = r.range(0.01, Math.max(0.02, seconds - 0.08));
    const rr = r.sub(`k${k}`), space = k > 0 && k % 6 === 0;
    const f = space ? rr.range(260, 340) : rr.range(820, 1450);
    const m = modalMono(0.06, space ? [[f, 1, 0.018], [f * 2.1, 0.4, 0.012], [f * 3.6, 0.2, 0.007]] : [[f, 0.8, 0.01], [f * 1.9, 0.5, 0.007], [f * 3.3, 0.3, 0.005], [rr.range(170, 260), 0.5, 0.014]], { gain: gain * rr.range(0.65, 1) });
    const click = burst(0.02, rr, { type: 'hp', f: 3200, tau: 0.0035, gain: gain * rr.range(0.25, 0.5) });
    addInto(out, m, at); addInto(out, click, at);
  }
  return out;
}

const gPaperRustle = (p, rng, seed) => {
  const dur = 1.4, b = stereoBuf(dur), r = rng.sub('paper');
  for (let g = 0; g < 9; g++) {
    const at = r.range(0.01, 0.95), len = r.range(0.12, 0.34), rr = r.sub(`g${g}`);
    const m = burst(len, rr, { type: 'bp', f: rr.range(2600, 5200) * p.size, q: rr.range(0.5, 1.1), attack: r.range(0.01, 0.035), tau: len * r.range(0.18, 0.3), gain: r.range(0.3, 0.7) });
    addMono(b, m, at, 1, r.range(-0.35, 0.35));
    if (g % 3 === 0) addMono(b, burst(0.08, rr, { type: 'lp', f: 380, attack: 0.012, tau: 0.03, gain: 0.25 }), at, 1, 0);
  }
  return b;
};

const gPaperTear = (p, rng, seed) => {
  const dur = 0.7, b = stereoBuf(dur), r = rng.sub('tear');
  let t = 0.02;
  while (t < 0.64) {
    const x = t / 0.7, rr = r.sub(`g${Math.round(t * 10000)}`), len = rr.range(0.004, 0.014);
    const m = burst(len, rr, { type: 'bp', f: rr.range(3000, 6200) * p.speed, q: 1.6, attack: 0.0008, tau: len * 0.4, gain: rr.range(0.25, 0.7) * (0.4 + 0.6 * x) });
    addMono(b, m, t, 1, r.range(-0.2, 0.2));
    t += rr.range(0.006, 0.024) / (0.5 + x * p.speed);
  }
  const zip = noteMono(1400, 0.5, { wave: 'saw', glideFrom: 850, glideTime: 0.4, attack: 0.05, release: 0.1, lp: 3200, gain: 0.12 });
  addMono(b, zip, 0.06, 1, 0);
  return b;
};

const gBookDrop = (p, rng, seed) => {
  const dur = 0.8, b = stereoBuf(dur), w = p.weight, r = rng.sub('book');
  addMono(b, thumpMono(0.4, { f0: 92, f1: 44, dropTau: 0.03, tau: 0.085, gain: 0.85 * w }), 0.02);
  addMono(b, modalMono(0.4, [[112, 0.5, 0.08], [194, 0.35, 0.06], [292, 0.2, 0.04]], { gain: 0.55 * w }), 0.02);
  addMono(b, burst(0.12, r, { type: 'bp', f: 1250, q: 0.6, attack: 0.001, tau: 0.026, gain: 0.6 * w }), 0.02);
  for (const [at, f, g] of [[0.13, 1900, 0.26], [0.21, 2400, 0.18], [0.3, 2100, 0.11], [0.4, 2600, 0.06]]) {
    addMono(b, burst(0.1, r, { type: 'bp', f, q: 0.7, attack: 0.008, tau: 0.03, gain: g * w }), at, 1, r.range(-0.25, 0.25));
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.5, mix: 0.12, tail: 0.15 });
  return { l: rv.l, r: rv.r };
};

const gClipboardClack = (p, rng, seed) => {
  const dur = 0.5, b = stereoBuf(dur), r = rng.sub('clip');
  addMono(b, modalMono(0.12, [[1480, 0.6, 0.014], [2820, 0.4, 0.01], [4100, 0.2, 0.006]], { gain: 0.55 * p.weight }), 0.02);
  addMono(b, burst(0.03, r, { type: 'hp', f: 2800, tau: 0.004, gain: 0.35 * p.weight }), 0.02);
  addMono(b, modalMono(0.2, [[242, 0.6, 0.03], [428, 0.38, 0.022], [690, 0.2, 0.014]], { gain: 0.55 * p.weight }), 0.024);
  addMono(b, modalMono(0.08, [[1750, 0.4, 0.008], [3100, 0.2, 0.006]], { gain: 0.16 }), 0.15, 1, 0.05);
  return b;
};

const gChairScrape = (p, rng, seed) => {
  const dur = p.length + 0.15, b = stereoBuf(dur), r = rng.sub('scrape');
  const n = sec(p.length), m = new Float32Array(n);
  const surf = p.surface;
  let ph = 0, ratePh = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / p.length;
    const rate = 42 + 36 * Math.sin(Math.PI * x) + 8 * Math.sin(TAU * 3.1 * t);
    ratePh += rate / SR;
    const pulse = Math.pow(Math.abs(Math.sin(Math.PI * ratePh)), 0.7);
    const f = 310 + 190 * Math.sin(Math.PI * x) + 24 * Math.sin(TAU * 5.3 * t);
    ph += TAU * f / SR;
    const tone = Math.sin(ph) + 0.45 * Math.sin(2 * ph + 0.4) + 0.2 * Math.sin(3.2 * ph);
    const noise = (r() * 2 - 1) * 0.7;
    const env = smooth(Math.min(1, t / 0.07)) * smooth(Math.min(1, (p.length - t) / 0.14)) * (0.55 + 0.45 * Math.sin(Math.PI * x));
    m[i] = (tone * 0.55 + noise) * pulse * env * 0.65;
  }
  if (surf === 'tile') { bq(m, 'bp', 1250, 0.8); addMono(b, burst(0.1, r, { type: 'hp', f: 2400, tau: 0.03, gain: 0.1 }), 0.03); }
  else if (surf === 'carpet') { bq(m, 'lp', 750, 0.7); addMono(b, thumpMono(0.15, { f0: 80, f1: 55, tau: 0.04, gain: 0.2 }), 0.04); }
  else { bq(m, 'bp', 640, 0.7); addMono(b, modalMono(0.3, [[165, 0.5, 0.07], [310, 0.3, 0.045]], { gain: 0.22 }), dur - 0.38); }
  addMono(b, m, 0.03, 1, -0.1);
  const th = new Float32Array(sec(0.2));
  for (let i = 0; i < th.length; i++) { const t = i / SR; th[i] = Math.sin(TAU * (150 - 60 * t) * t) * Math.exp(-t / 0.035) * 0.5; }
  addMono(b, th, 0.02, 0.5 * (surf === 'carpet' ? 0.8 : 1));
  return b;
};

const gCupSetDown = (p, rng, seed) => {
  const dur = 0.6, b = stereoBuf(dur), w = p.weight, r = rng.sub('cup');
  addMono(b, clinkMono(0.5, 2050 * r.range(0.93, 1.07), r, { tau: 0.12, gain: 0.55 * w, strike: 0.3 }), 0.02, 1, -0.05);
  addMono(b, bellMono(0.4, 3100 * r.range(0.95, 1.05), { ratios: [1, 1.55, 2.4], amps: [1, 0.5, 0.25], taus: [0.09, 0.05, 0.03], strike: 0.15, rng: r, gain: 0.2 * w }), 0.022, 1, 0.08);
  if (p.surface === 'wood') { addMono(b, thumpMono(0.22, { f0: 158, f1: 92, dropTau: 0.025, tau: 0.055, gain: 0.65 * w }), 0.022); addMono(b, modalMono(0.2, [[240, 0.4, 0.04], [420, 0.2, 0.025]], { gain: 0.35 * w }), 0.022); }
  else if (p.surface === 'tile') { addMono(b, burst(0.06, r, { type: 'bp', f: 2300, q: 0.9, tau: 0.011, gain: 0.5 * w }), 0.022); addMono(b, thumpMono(0.12, { f0: 180, f1: 110, tau: 0.028, gain: 0.35 * w }), 0.022); }
  else { addMono(b, metalMono(0.45, 470, r, { tau: 0.2, strike: 0.3, gain: 0.32 * w, ratios: [1, 1.72, 2.6, 3.8] }), 0.022); addMono(b, thumpMono(0.15, { f0: 150, f1: 95, tau: 0.035, gain: 0.35 * w }), 0.022); }
  return b;
};

const gGlassClink = (p, rng, seed) => {
  const dur = 0.8, b = stereoBuf(dur), r = rng.sub('glass'), k = p.pitch;
  const mk = (base, rr) => bellMono(0.75, base * k, { ratios: [1, 2.32, 4.25, 6.63], amps: [1, 0.5, 0.24, 0.1], taus: [0.42, 0.2, 0.1, 0.06], strike: 0.18, rng: rr, gain: 0.7 });
  addMono(b, mk(1760 * r.range(0.99, 1.01), r.sub('a')), 0.015, 1, -0.22);
  addMono(b, mk(1835 * r.range(0.99, 1.01), r.sub('b')), 0.03, 1, 0.24);
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.25, mix: 0.14, tail: 0.15 });
  return { l: (rv.l.subarray(0, sec(dur))), r: (rv.r.subarray(0, sec(dur))) };
};

const gTrayDrop = (p, rng, seed) => {
  const dur = 1.3, b = stereoBuf(dur), w = p.weight, r = rng.sub('tray');
  addMono(b, metalMono(1.0, 265, r, { tau: 0.5, strike: 0.5, gain: 0.55 * w, ratios: [1, 1.68, 2.9, 4.3, 5.9] }), 0.02, 1, -0.1);
  addMono(b, thumpMono(0.3, { f0: 115, f1: 62, tau: 0.07, gain: 0.55 * w }), 0.02);
  addMono(b, burst(0.15, r, { type: 'bp', f: 1700, q: 0.6, tau: 0.03, gain: 0.5 * w }), 0.02);
  for (let k = 0; k < 12; k++) {
    const rr = r.sub(`c${k}`), at = 0.04 + Math.pow(rr(), 1.4) * 0.85, f = rr.range(1300, 3900);
    const m = bellMono(0.35, f, { ratios: [1, 1.72, 2.9, 4.3], amps: [1, 0.5, 0.3, 0.15], taus: [rr.range(0.05, 0.16), 0.06, 0.03, 0.02], strike: 0.25, rng: rr, gain: rr.range(0.1, 0.26) * w });
    addMono(b, m, at, 1, rr.range(-0.65, 0.65));
  }
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.35, mix: 0.16, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const gLightSwitch = (p, rng, seed) => {
  const dur = 0.25, b = stereoBuf(dur), on = p.on, r = rng.sub('sw');
  addMono(b, burst(0.02, r, { type: 'hp', f: 3400, q: 0.7, tau: 0.003, gain: 0.6 }), 0.01);
  addMono(b, modalMono(0.1, [[on ? 420 : 360, 0.6, 0.012], [1750, 0.35, 0.007], [2900, 0.15, 0.004]], { gain: 0.5 }), 0.01);
  addMono(b, modalMono(0.08, [[on ? 190 : 160, 0.5, 0.02], [330, 0.3, 0.014]], { gain: 0.28 }), 0.012);
  if (!on) addMono(b, modalMono(0.06, [[2600, 0.2, 0.005], [1300, 0.3, 0.008]], { gain: 0.18 }), 0.055);
  return b;
};

const gCameraClick = (p, rng, seed) => {
  const dur = 0.25, b = stereoBuf(dur), r = rng.sub('cam');
  const click = (rr) => {
    const m = new Float32Array(sec(0.06));
    addInto(m, modalMono(0.06, [[1950, 0.6, 0.007], [3300, 0.4, 0.004], [820, 0.4, 0.012]], { gain: 0.55 }), 0);
    addInto(m, burst(0.02, rr, { type: 'hp', f: 3000, tau: 0.003, gain: 0.3 }), 0);
    return m;
  };
  addMono(b, click(r.sub('c1')), 0.01, 1, -0.03);
  const n = sec(0.085), whir = new Float32Array(n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = Math.sin(Math.PI * t / 0.085) ** 0.8;
    ph += (185 + 35 * t / 0.085) / SR;
    const s = 2 * (ph % 1) - 1;
    lp += 0.25 * (s + (r() * 2 - 1) * 0.5 - lp);
    whir[i] = lp * env * (0.6 + 0.4 * Math.sin(TAU * 55 * t)) * 0.35;
  }
  addMono(b, whir, 0.045, 1, 0.04);
  addMono(b, click(r.sub('c2')), 0.12, 1, 0.03);
  return b;
};

const gKeyboardTyping = (p, rng, seed) => {
  const b = stereoBuf(2.2);
  const keys = Math.round(15 * p.speed);
  addMono(b, typingMono(2.05, rng.sub('type'), { keys, gain: 0.62 }), 0.02, 1, -0.05);
  return b;
};

const gCartonThump = (p, rng, seed) => {
  const dur = 0.55, b = stereoBuf(dur), w = p.weight, r = rng.sub('carton');
  addMono(b, modalMono(0.35, [[102, 0.6, 0.085], [171, 0.42, 0.06], [262, 0.25, 0.04], [404, 0.12, 0.025]], { gain: 0.7 * w }), 0.01);
  addMono(b, thumpMono(0.2, { f0: 118, f1: 68, dropTau: 0.03, tau: 0.055, gain: 0.55 * w }), 0.01);
  addMono(b, burst(0.1, r, { type: 'bp', f: 820, q: 0.6, attack: 0.001, tau: 0.022, gain: 0.6 * w }), 0.01);
  addMono(b, burst(0.05, r, { type: 'bp', f: 1900, q: 0.8, tau: 0.01, gain: 0.2 * w }), 0.012, 1, 0.08);
  // liquid slosh settling inside
  const n = sec(0.35), sl = new Float32Array(n), pnk = pink(n, r);
  const lp = new BQ('lp', 360, 0.8);
  for (let i = 0; i < n; i++) { const t = i / SR; sl[i] = lp.step(pnk[i] * 3) * Math.exp(-t / 0.13) * (0.6 + 0.4 * Math.sin(TAU * 6.5 * t + 0.5)) * 0.34 * w; }
  addMono(b, sl, 0.05, 1, -0.06);
  return b;
};

const gCorkPop = (p, rng, seed) => {
  const dur = 0.45, b = stereoBuf(dur), k = p.pitch, r = rng.sub('cork');
  addMono(b, thumpMono(0.12, { f0: 820 * k, f1: 390 * k, dropTau: 0.012, tau: 0.02, attack: 0.001, gain: 0.85 }), 0.01);
  addMono(b, burst(0.04, r, { type: 'hp', f: 2400, q: 0.7, tau: 0.006, gain: 0.55 }), 0.01);
  const n = sec(0.4), fz = white(n, rng.sub('fizz')); bq(fz, 'hp', 4200, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR; fz[i] *= Math.exp(-t / 0.12) * (0.55 + 0.45 * Math.abs(Math.sin(TAU * 31 * t))) * 0.4; }
  addMono(b, fz, 0.03, 1, 0.05);
  return b;
};

const gFabricRustle = (p, rng, seed) => {
  const dur = 0.9, n = sec(dur), b = stereoBuf(dur);
  for (const [side, name, f] of [['l', 'L', 820], ['r', 'R', 1080]]) {
    const r = rng.sub(name), w = white(n, r), bp = new BQ('bp', f, 0.75), bp2 = new BQ('bp', f * 2.4, 1.1), dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = t / dur;
      const env = Math.pow(Math.sin(Math.PI * x), 1.3) * (0.6 + 0.4 * Math.sin(TAU * 2.1 * t + (side === 'r' ? 1.2 : 0)) ** 2);
      dst[i] = (bp.step(w[i]) * 1.4 + bp2.step(w[i]) * 0.45) * env;
    }
  }
  return b;
};

const partC1 = [
  { id: 'paper_rustle', category: 'objects', duration: 1.4, seed: 3001, peak: 0.78, description: 'Paper sheet rustling and handling bursts.', tags: ['object', 'paper', 'rustle', 'handling', 'office'], parameters: { size: P.num(1, 0.5, 1.6, 'Paper size / brightness', 0.05) }, render: gPaperRustle },
  { id: 'paper_tear', category: 'objects', duration: 0.7, seed: 3002, peak: 0.82, description: 'Sheet of paper tearing with accelerating crackle.', tags: ['object', 'paper', 'tear', 'handling', 'office'], parameters: { speed: P.num(1, 0.5, 1.5, 'Tear speed', 0.05) }, render: gPaperTear },
  { id: 'book_drop', category: 'objects', duration: 0.8, seed: 3003, peak: 0.88, description: 'Heavy book dropped on a hard surface with fluttering pages.', tags: ['object', 'book', 'drop', 'thud', 'handling'], parameters: { weight: P.num(1, 0.5, 1.6, 'Book weight', 0.05) }, render: gBookDrop },
  { id: 'clipboard_clack', category: 'objects', duration: 0.5, seed: 3004, peak: 0.82, description: 'Clipboard spring clip snapping and board knocking.', tags: ['object', 'clipboard', 'clack', 'office', 'handling'], parameters: { weight: P.num(1, 0.5, 1.6, 'Knock weight', 0.05) }, render: gClipboardClack },
  { id: 'chair_scrape', category: 'objects', duration: 1.15, durationFrom: p => p.length + 0.15, seed: 3005, peak: 0.8, description: 'Chair scraping across the floor with stick-slip friction.', tags: ['object', 'chair', 'scrape', 'furniture', 'interior'], parameters: { length: P.num(1, 0.5, 1.8, 'Scrape length in seconds', 0.05), surface: P.en(['wood', 'tile', 'carpet'], 'wood', 'Floor surface') }, render: gChairScrape },
  { id: 'cup_set_down', category: 'objects', duration: 0.6, seed: 3006, peak: 0.8, description: 'Ceramic cup set down on a wooden, tiled or metal counter.', tags: ['object', 'cup', 'clink', 'restaurant', 'handling'], parameters: { surface: P.en(['wood', 'tile', 'metal'], 'wood', 'Surface'), weight: P.num(1, 0.5, 1.6, 'Placement weight', 0.05) }, render: gCupSetDown },
  { id: 'glass_clink', category: 'objects', duration: 0.8, seed: 3007, peak: 0.76, description: 'Two wine glasses touching in a toast with a long shimmering ring.', tags: ['object', 'glass', 'clink', 'toast', 'restaurant'], parameters: { pitch: P.num(1, 0.85, 1.3, 'Glass pitch multiplier', 0.01) }, render: gGlassClink },
  { id: 'tray_drop', category: 'objects', duration: 1.3, seed: 3008, peak: 0.88, description: 'Metal serving tray dropped with rattling cutlery.', tags: ['object', 'tray', 'drop', 'restaurant', 'clatter'], parameters: { weight: P.num(1, 0.5, 1.6, 'Drop weight', 0.05) }, render: gTrayDrop },
  { id: 'light_switch', category: 'objects', duration: 0.25, seed: 3009, peak: 0.78, description: 'Wall light-switch snap on or off.', tags: ['object', 'switch', 'click', 'interior'], parameters: { on: P.bool(true, 'true = heavier on-click, false = lighter off-click') }, render: gLightSwitch },
  { id: 'camera_click', category: 'objects', duration: 0.25, seed: 3010, peak: 0.8, description: 'Camera shutter click with tiny focus-motor whir.', tags: ['object', 'camera', 'shutter', 'click', 'studio'], parameters: {}, render: gCameraClick },
  { id: 'keyboard_typing', category: 'objects', duration: 2.2, seed: 3011, peak: 0.78, description: 'Burst of mechanical keyboard typing.', tags: ['object', 'keyboard', 'typing', 'office', 'newsroom'], parameters: { speed: P.num(1, 0.6, 1.5, 'Typing speed', 0.05) }, render: gKeyboardTyping },
  { id: 'carton_thump', category: 'objects', duration: 0.55, seed: 3012, peak: 0.84, description: 'Cardboard carton set down or tossed with a hollow thump and liquid slosh.', tags: ['object', 'carton', 'box', 'thump', 'kitchen', 'handling'], parameters: { weight: P.num(1, 0.5, 1.6, 'Weight', 0.05) }, render: gCartonThump },
  { id: 'cork_pop', category: 'objects', duration: 0.45, seed: 3013, peak: 0.84, description: 'Champagne cork popping with a fizzing tail.', tags: ['object', 'cork', 'pop', 'toast', 'celebration'], parameters: { pitch: P.num(1, 0.8, 1.3, 'Pop pitch multiplier', 0.01) }, render: gCorkPop },
  { id: 'fabric_rustle', category: 'objects', duration: 0.9, seed: 3014, peak: 0.72, description: 'Soft cloth movement and rustle for hugs or costume business.', tags: ['object', 'fabric', 'cloth', 'rustle', 'soft'], parameters: {}, render: gFabricRustle },
];
// ===========================================================================
// PART C2 — phone and game-show cues
// ===========================================================================

function phoneBell(seconds, base, rng, gain = 0.6) {
  const n = sec(seconds), out = new Float32Array(n), rr = rng.sub('bell');
  let p1 = 0, p2 = 0;
  const strikeP = rr() * TAU;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    strikeP + 0; // striker phase is time based
    p1 += TAU * base / SR; p2 += TAU * base * 1.27 / SR;
    const a = 0.6 * Math.sin(p1) + 0.28 * Math.sin(2.32 * p1) + 0.13 * Math.sin(4.25 * p1);
    const b = 0.5 * Math.sin(p2) + 0.24 * Math.sin(2.32 * p2) + 0.1 * Math.sin(4.25 * p2);
    const ring = Math.pow(Math.abs(Math.sin(Math.PI * 21.5 * t)), 0.55) * 0.82 + 0.18;
    const env = smooth(Math.min(1, t / 0.012)) * smooth(Math.min(1, (seconds - t) / 0.05));
    out[i] = ((a + b * 0.7) * 0.55 + 0.12 * Math.sin(TAU * 470 * t)) * ring * env * gain;
  }
  return out;
}

const gPhoneRingClassic = (p, rng, seed) => {
  const rings = p.rings, dur = (rings - 1) * 1.75 + 1.55, b = stereoBuf(dur);
  for (let k = 0; k < rings; k++) {
    const r = rng.sub(`ring${k}`), at = k * 1.75;
    addMono(b, phoneBell(1.1, 1310 * p.pitch, r, 0.62), at + 0.01, 1, -0.06);
    addMono(b, phoneBell(1.08, 1630 * p.pitch, r.sub('hi'), 0.4), at + 0.035, 1, 0.08);
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.4, mix: 0.12, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

function officeWarble(seconds, out, { f1 = 1040, f2 = 1300, rate = 17 } = {}) {
  const n = sec(seconds);
  for (let i = 0; i < n; i++) {
    const t = i / SR, war = Math.tanh(3.2 * Math.sin(TAU * rate * t));
    const env = smooth(Math.min(1, t / 0.008)) * smooth(Math.min(1, (seconds - t) / 0.03));
    out[i] = (Math.sin(TAU * f1 * t) * 0.55 + Math.sin(TAU * f2 * t) * 0.42 + 0.1 * Math.sin(TAU * 2 * f1 * t)) * war * env;
  }
  return out;
}

const gPhoneRingOffice = (p, rng, seed) => {
  const rings = p.rings, dur = (rings - 1) * 1.75 + 1.55, b = stereoBuf(dur);
  for (let k = 0; k < rings; k++) {
    const at = k * 1.75;
    for (const [off, len] of [[0.02, 0.42], [0.56, 0.42]]) {
      const m = officeWarble(len, new Float32Array(sec(len)), { f1: 1020 * p.pitch, f2: 1280 * p.pitch, rate: 17 });
      addMono(b, m, at + off, 0.5, 0.04);
    }
  }
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.45, mix: 0.1, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

const gPhoneMobileBuzz = (p, rng, seed) => {
  const pulses = p.pulses, dur = pulses * 0.62 + 0.55, b = stereoBuf(dur);
  for (let k = 0; k < pulses; k++) {
    const at = 0.02 + k * 0.62, n = sec(0.44), m = new Float32Array(n), r = makeRng(hashSeed(seed, `buzz${k}`));
    let ph = 0, lp = 0;
    const bp = new BQ('bp', 205, 1.2);
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = smooth(Math.min(1, t / 0.025)) * smooth(Math.min(1, (0.44 - t) / 0.03));
      ph += (165 + 6 * Math.sin(TAU * 12 * t)) / SR;
      const saw = 2 * (ph % 1) - 1;
      lp += 0.4 * (saw + (r() * 2 - 1) * 0.35 - lp);
      const spin = 0.62 + 0.38 * Math.abs(Math.sin(TAU * 31 * t));
      m[i] = bp.step(lp) * spin * env * 1.6;
    }
    addMono(b, m, at, 0.55, 0.05);
  }
  const dingAt = 0.02 + pulses * 0.62 + 0.02;
  addMono(b, bellMono(0.42, 2280, { ratios: [1, 2.76, 5.4], amps: [1, 0.35, 0.12], taus: [0.16, 0.08, 0.04], strike: 0.1, gain: 0.22 }), dingAt, 1, 0.05);
  return b;
};

const gPhoneDialTone = (p, rng, seed) => {
  const dur = 2.0, n = sec(dur), b = stereoBuf(dur), r = rng.sub('line');
  const freqs = p.region === 'us' ? [350, 440] : p.region === 'eu' ? [425] : [350];
  const ph = freqs.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = smooth(Math.min(1, t / 0.025)) * smooth(Math.min(1, (dur - t) / 0.09));
    let v = 0;
    for (let f = 0; f < freqs.length; f++) { ph[f] += TAU * freqs[f] / SR; v += Math.sin(ph[f]) * (f === 0 ? 0.6 : 0.5); }
    v *= env * 0.62;
    b.l[i] = v; b.r[i] = v;
  }
  bedNoise(b, n, r, { lp: 3200, hp: 400, whiteAmt: 0.3, pinkAmt: 0.3, gain: 0.015 });
  return b;
};

const gPhoneHangup = (p, rng, seed) => {
  const dur = 0.8, b = stereoBuf(dur), r = rng.sub('hang');
  const click = (rr, f, g) => {
    const m = new Float32Array(sec(0.25));
    addInto(m, modalMono(0.2, [[f, 0.6, 0.012], [f * 1.62, 0.4, 0.008], [f * 2.9, 0.2, 0.005]], { gain: g }), 0);
    addInto(m, modalMono(0.2, [[f * 0.28, 0.5, 0.03], [f * 0.5, 0.3, 0.02]], { gain: g * 0.6 }), 0);
    addInto(m, burst(0.03, rr, { type: 'hp', f: 2600, tau: 0.004, gain: g * 0.5 }), 0);
    return m;
  };
  addMono(b, click(r.sub('c1'), 1500, 0.6), 0.02, 1, -0.04);
  addMono(b, thumpMono(0.2, { f0: 160, f1: 88, tau: 0.045, gain: 0.5 }), 0.14);
  addMono(b, click(r.sub('c2'), 1150, 0.75), 0.15, 1, 0.05);
  addMono(b, click(r.sub('c3'), 1750, 0.25), 0.24, 1, -0.02);
  addMono(b, click(r.sub('c4'), 1350, 0.14), 0.31, 1, 0.03);
  return b;
};

const gGameshowBuzzer = (p, rng, seed) => {
  const dur = 0.8, n = sec(dur), b = stereoBuf(dur), k = p.pitch;
  const r = rng.sub('bz');
  let p1 = 0, p2 = 0, p3 = 0, lp = 0, bp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = smooth(Math.min(1, t / 0.004)) * smooth(Math.min(1, (dur - 0.03 - t) / 0.025));
    p1 += 116 * k / SR; p2 += 173 * k / SR; p3 += 58 * k / SR;
    const s = 2 * (p1 % 1) - 1 + 0.7 * (2 * (p2 % 1) - 1) + 0.4 * (p3 % 1 < 0.5 ? 1 : -1);
    const rough = 0.72 + 0.28 * Math.sin(TAU * 31 * t);
    bp += 0.35 * (Math.tanh(s * 1.4) * rough - bp);
    lp += 0.55 * (bp - lp);
    const v = lp * env * 0.62;
    b.l[i] = v; b.r[i] = v;
  }
  return b;
};

const gGameshowCorrect = (p, rng, seed) => {
  const dur = 1.4, b = stereoBuf(dur), k = p.pitch, r = rng.sub('ok');
  const notes = [84, 88, 91, 96];
  notes.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12) * k, at = 0.02 + i * 0.085;
    addMono(b, bellMono(0.9, f, { ratios: [1, 2.0, 4.0, 5.4], amps: [1, 0.35, 0.16, 0.08], taus: [0.42, 0.2, 0.1, 0.06], strike: 0.12, rng: r.sub(`n${i}`), gain: 0.42 }), at, 1, -0.2 + i * 0.14);
    addMono(b, noteMono(f * 0.5, 0.5, { wave: 'tri', attack: 0.004, decay: 0.1, sustain: 0.3, release: 0.2, gain: 0.14 }), at, 1, 0);
  });
  const chordAt = 0.29;
  for (const [m, pan] of [[72, -0.3], [76, 0.3], [79, -0.1], [84, 0.15]]) {
    addMono(b, noteMono(440 * Math.pow(2, (m - 69) / 12) * k, 0.9, { wave: 'tri', attack: 0.01, decay: 0.2, sustain: 0.45, release: 0.4, vibrato: 0.004, gain: 0.11 }), chordAt, 1, pan);
  }
  for (const [at, f] of [[0.34, 5200], [0.42, 6400], [0.5, 7600]]) addMono(b, bellMono(0.3, f, { ratios: [1, 2.32], amps: [1, 0.4], taus: [0.12, 0.06], strike: 0.05, gain: 0.06 }), at, 1, r.range(-0.6, 0.6));
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.3, mix: 0.2, tail: 0.35 });
  return { l: rv.l, r: rv.r };
};

const gGameshowWrong = (p, rng, seed) => {
  const dur = 0.9, b = stereoBuf(dur), k = p.pitch;
  for (const [at, f, len, g] of [[0.02, 233 * k, 0.24, 0.6], [0.3, 185 * k, 0.42, 0.62]]) {
    const m = noteMono(f, len, { wave: 'saw', attack: 0.008, release: 0.09, lp: 980, gain: g });
    const m2 = noteMono(f * 1.5, len, { wave: 'square', attack: 0.008, release: 0.09, lp: 900, gain: g * 0.35 });
    for (let i = 0; i < m.length; i++) m[i] = Math.tanh((m[i] + m2[i]) * 1.5) * (0.85 + 0.15 * Math.sin(TAU * 27 * i / SR));
    addMono(b, m, at, 1, 0.02);
  }
  addMono(b, thumpMono(0.25, { f0: 98, f1: 58, tau: 0.07, gain: 0.35 }), 0.3);
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.5, mix: 0.1, tail: 0.15 });
  return { l: rv.l, r: rv.r };
};

const gGameshowTimer = (p, rng, seed) => {
  const dur = (p.beeps - 1) * 0.24 + 0.2, b = stereoBuf(dur);
  for (let k = 0; k < p.beeps; k++) {
    const n = sec(0.1), m = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = smooth(Math.min(1, t / 0.004)) * (1 - smooth(Math.max(0, (t - 0.065) / 0.03)));
      m[i] = (Math.sin(TAU * 1000 * p.pitch * t) + 0.3 * Math.sin(TAU * 3000 * p.pitch * t) + 0.1 * Math.sin(TAU * 5000 * p.pitch * t)) * env * 0.55;
    }
    addMono(b, m, 0.02 + k * 0.24, 1, 0.03);
  }
  const rv = withReverb(b.l, b.r, { room: 0.4, damp: 0.3, mix: 0.12, tail: 0.15 });
  return { l: rv.l, r: rv.r };
};

const gGameshowTimeUp = (p, rng, seed) => {
  const dur = 1.6, b = stereoBuf(dur), k = p.pitch, r = rng.sub('up');
  for (let i = 0; i < 3; i++) addMono(b, bellMono(0.8, 1480 * k, { ratios: [1, 2.76, 5.4], amps: [1, 0.4, 0.18], taus: [0.32, 0.16, 0.08], strike: 0.2, rng: r.sub(`b${i}`), gain: 0.42 }), 0.01 + i * 0.11, 1, i % 2 ? 0.15 : -0.15);
  // long alarm buzz
  const n = sec(1.0), m = new Float32Array(n);
  let p1 = 0, p2 = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = smooth(Math.min(1, t / 0.01)) * smooth(Math.min(1, (1.0 - t) / 0.25));
    p1 += 104 * k / SR; p2 += 156 * k / SR;
    const s = (2 * (p1 % 1) - 1) + 0.7 * (2 * (p2 % 1) - 1);
    lp += 0.22 * (Math.tanh(s * 1.3) * (0.75 + 0.25 * Math.sin(TAU * 26 * t)) - lp);
    m[i] = lp * env * 0.55;
  }
  addMono(b, m, 0.36, 1, 0);
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.4, mix: 0.14, tail: 0.2 });
  return { l: rv.l, r: rv.r };
};

const gGameshowJackpot = (p, rng, seed) => {
  const dur = 2.6, b = stereoBuf(dur), r = rng.sub('jack');
  // coin cascade
  for (let k = 0; k < 52; k++) {
    const rr = r.sub(`c${k}`), at = Math.pow(rr(), 1.3) * 1.2, f = rr.range(3200, 8200);
    const m = bellMono(0.28, f, { ratios: [1, 1.63, 2.41, 3.3], amps: [1, 0.5, 0.3, 0.15], taus: [rr.range(0.03, 0.1), 0.04, 0.025, 0.015], strike: 0.15, rng: rr, gain: rr.range(0.07, 0.2) });
    addMono(b, m, at, 1, rr.range(-0.75, 0.75));
  }
  // rising chime arpeggio
  [72, 76, 79, 84, 88, 91, 96].forEach((midi, i) => {
    const f = 440 * Math.pow(2, (midi - 69) / 12), at = 0.05 + i * 0.065;
    addMono(b, bellMono(0.9, f, { ratios: [1, 2.76, 5.4], amps: [1, 0.38, 0.15], taus: [0.4, 0.19, 0.09], strike: 0.1, rng: r.sub(`ch${i}`), gain: 0.24 }), at, 1, -0.4 + i * 0.13);
  });
  // brass-like fanfare chord at 0.62
  for (const [midi, pan, g] of [[60, -0.3, 0.2], [64, 0.3, 0.18], [67, -0.15, 0.17], [72, 0.15, 0.2], [76, 0, 0.13]]) {
    addNote(b, 440 * Math.pow(2, (midi - 69) / 12), 0.62, 1.35, { wave: 'saw', attack: 0.02, decay: 0.45, sustain: 0.55, release: 0.3, vibrato: 0.006, vibratoRate: 6, lp: 3600, lpQ: 0.9, gain: g, pan });
  }
  addMono(b, crashMono(r.sub('crash'), { dur: 1.7, tau: 0.55, f: 5600, gain: 0.5 }), 0.62, 1, 0.1);
  const rv = withReverb(b.l, b.r, { room: 0.6, damp: 0.3, mix: 0.22, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gGameshowReveal = (p, rng, seed) => {
  const dur = 1.8, b = stereoBuf(dur), r = rng.sub('reveal'), k = p.pitch;
  // drum roll (accelerating)
  let t = 0.02, gap = 0.075, g = 0.16;
  while (t < 0.97) {
    const rr = r.sub(`d${Math.round(t * 1000)}`);
    const m = burst(0.07, rr, { type: 'bp', f: 1900, q: 0.7, attack: 0.001, tau: 0.018, gain: g * (0.6 + 0.4 * t) });
    addInto(m, modalMono(0.06, [[210, 0.5, 0.02], [330, 0.3, 0.014]], { gain: g * 0.6 }), 0);
    addMono(b, m, t, 1, rr.range(-0.3, 0.3));
    t += gap; gap = Math.max(0.022, gap * 0.93); g = Math.min(0.3, g + 0.008);
  }
  // noise riser
  const n = sec(1.0), sw = new Float32Array(n), w = white(n, r.sub('sw'));
  const ris = sweepBP(w, 1.4, (x) => 420 + 3600 * x * x, 1);
  for (let i = 0; i < n; i++) ris[i] *= Math.pow(i / n, 2) * 0.38;
  addMono(b, ris, 0, 1, 0);
  // chord stab + crash at 1.02
  const stab = 1.02;
  for (const [midi, pan, gg] of [[48, 0, 0.24], [60, -0.3, 0.2], [64, 0.3, 0.18], [67, -0.15, 0.18], [72, 0.2, 0.2], [74, 0, 0.12]]) {
    addNote(b, 440 * Math.pow(2, (midi - 69) / 12) * k, stab, 0.65, { wave: 'saw', attack: 0.004, decay: 0.2, sustain: 0.4, release: 0.3, lp: 4200, lpQ: 0.9, gain: gg, pan });
  }
  addMono(b, crashMono(r.sub('crash'), { dur: 1.4, tau: 0.45, f: 5000, gain: 0.55 }), stab, 1, 0.08);
  const rv = withReverb(b.l, b.r, { room: 0.65, damp: 0.3, mix: 0.24, tail: 0.45 });
  return { l: rv.l, r: rv.r };
};

const gGameshowWheelTick = (p, rng, seed) => {
  const dur = 1.2, b = stereoBuf(dur), r = rng.sub('tick'), N = p.ticks;
  for (let k = 0; k < N; k++) {
    const at = 0.02 + 1.02 * Math.pow(k / N, 1.55), rr = r.sub(`t${k}`);
    const m = modalMono(0.09, [[1120, 0.6, 0.009], [2380, 0.4, 0.006], [3900, 0.2, 0.004]], { gain: (0.6 - 0.25 * k / N) * (0.85 + 0.15 * p.speed) });
    const c = burst(0.03, rr, { type: 'bp', f: 1900, q: 0.9, tau: 0.005, gain: 0.2 });
    addMono(b, m, at, 1, rr.range(-0.08, 0.08)); addMono(b, c, at, 1, rr.range(-0.08, 0.08));
  }
  const rv = withReverb(b.l, b.r, { room: 0.35, damp: 0.4, mix: 0.1, tail: 0.12 });
  return { l: rv.l, r: rv.r };
};

const gGameshowRoundIntro = (p, rng, seed) => {
  const dur = 3.2, b = stereoBuf(dur), k = p.pitch, r = rng.sub('round'), beat = 60 / 144;
  // drums
  for (let i = 0; i < 7; i++) addMono(b, kickMono({ f0: 150, f1: 46, tau: 0.15, click: 0.5 }), i * beat, 0.7, 0);
  for (const i of [1, 3, 5]) addMono(b, snareMono(r.sub(`sn${i}`), { tau: 0.1, gain: 0.9 }), i * beat, 0.5, 0.05);
  for (let i = 0; i < 14; i++) addMono(b, hatMono(r.sub(`h${i}`), { tau: 0.022, gain: 0.5 }), i * beat / 2, 0.5, i % 2 ? 0.25 : -0.2);
  for (const at of [0, 4 * beat, 6 * beat]) addMono(b, crashMono(r.sub(`cr${at}`), { dur: 1.6, tau: 0.5, f: 5400, gain: 0.6 }), at, 0.75, 0.12);
  // brass synth chords: C – F – G – C
  const chords = [
    [0, [60, 64, 67, 72], 0.8], [beat * 2, [65, 69, 72, 77], 0.8], [beat * 4, [67, 71, 74, 79], 0.8], [beat * 5, [60, 64, 67, 72, 76, 84], 1.5],
  ];
  for (const [at, notes, len] of chords) {
    notes.forEach((midi, i) => {
      const f = 440 * Math.pow(2, (midi - 69) / 12) * k;
      addNote(b, f, at, len, { wave: 'saw', attack: 0.012, decay: 0.25, sustain: 0.66, release: 0.18, lp: 3000, lpQ: 0.9, gain: 0.15, pan: -0.35 + i * 0.16 });
      addNote(b, f, at, len, { wave: 'square', attack: 0.015, decay: 0.2, sustain: 0.45, release: 0.18, lp: 1700, gain: 0.05, pan: 0.35 - i * 0.16 });
    });
  }
  // lead motif
  [[76, 0], [79, beat * 2], [81, beat * 3], [84, beat * 4], [86, beat * 5], [91, beat * 6]].forEach(([midi, at], i) => {
    const f = 440 * Math.pow(2, (midi - 69) / 12) * k, len = i === 5 ? 1.2 : beat * 0.95;
    addMono(b, noteMono(f, len, { wave: 'saw', attack: 0.01, decay: 0.15, sustain: 0.7, release: 0.12, vibrato: 0.007, vibratoRate: 6.2, vibratoDelay: 0.12, lp: 4200, lpQ: 1.1, gain: 0.24 }), at, 1, 0.1);
    addMono(b, bellMono(Math.min(len, 0.5), f * 2, { ratios: [1, 2.76], amps: [1, 0.3], taus: [0.2, 0.1], strike: 0.06, gain: 0.07 }), at, 1, -0.15);
  });
  const rv = withReverb(b.l, b.r, { room: 0.58, damp: 0.32, mix: 0.2, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gGameshowDoorOpen = (p, rng, seed) => {
  const dur = 1.6, b = stereoBuf(dur), r = rng.sub('door'), k = p.pitch;
  for (const [side, name, off] of [['l', 'L', 0], ['r', 'R', 0.08]]) {
    const rr = r.sub(name), n = sec(0.7), sw = sweepBP(white(n, rr), 1.5, (x) => 350 + 3900 * x * x, 1);
    for (let i = 0; i < n; i++) sw[i] *= Math.pow(Math.sin(Math.PI * Math.min(1, i / n * 1.08)), 1.5) * 0.5;
    const dst = new Float32Array(sec(dur));
    addInto(dst, sw, off);
    if (side === 'l') for (let i = 0; i < dst.length; i++) b.l[i] += dst[i] * 0.9 - (b.r[i] || 0) * 0; else for (let i = 0; i < dst.length; i++) b.r[i] += dst[i] * 0.9;
  }
  for (let k2 = 0; k2 < 10; k2++) {
    const rr = r.sub(`sp${k2}`), at = rr.range(0.1, 0.62), f = rr.range(3600, 7600);
    addMono(b, bellMono(0.35, f, { ratios: [1, 2.32, 4.25], amps: [1, 0.4, 0.2], taus: [0.16, 0.08, 0.04], strike: 0.08, gain: 0.11 }), at, 1, rr.range(-0.65, 0.65));
  }
  const stab = 0.58;
  for (const [midi, pan, g] of [[48, 0, 0.22], [60, -0.3, 0.2], [64, 0.3, 0.18], [67, -0.12, 0.18], [72, 0.2, 0.2], [76, 0, 0.14], [79, 0.1, 0.1]]) {
    addNote(b, 440 * Math.pow(2, (midi - 69) / 12) * k, stab, 0.9, { wave: 'saw', attack: 0.03, decay: 0.3, sustain: 0.55, release: 0.3, vibrato: 0.005, lp: 3800, lpQ: 0.9, gain: g, pan });
  }
  addMono(b, bellMono(0.8, 4186 * k, { ratios: [1, 2.76, 5.4], amps: [1, 0.35, 0.15], taus: [0.4, 0.2, 0.1], strike: 0.1, gain: 0.16 }), stab, 1, 0.15);
  addMono(b, crashMono(r.sub('cr'), { dur: 1.0, tau: 0.35, f: 6000, gain: 0.4 }), stab, 1, -0.05);
  const rv = withReverb(b.l, b.r, { room: 0.6, damp: 0.3, mix: 0.4, tail: 0 }); // room is small; tail already fits inside dur
  void rv;
  const rv2 = withReverb(b.l.subarray(0, sec(1.4)), b.r.subarray(0, sec(1.4)), { room: 0.62, damp: 0.3, mix: 0.2, tail: 0.2 });
  return { l: rv2.l, r: rv2.r };
};

const partC2 = [
  { id: 'phone_ring_classic', category: 'phone', duration: 3.3, durationFrom: p => (p.rings - 1) * 1.75 + 1.55, seed: 3101, peak: 0.82, description: 'Classic twin-bell desk telephone ringing in bursts.', tags: ['phone', 'ring', 'desk', 'office', 'interior'], parameters: { rings: P.int(2, 1, 4, 'Number of ring bursts'), pitch: P.num(1, 0.85, 1.25, 'Bell pitch multiplier', 0.01) }, render: gPhoneRingClassic },
  { id: 'phone_ring_office', category: 'phone', duration: 3.3, durationFrom: p => (p.rings - 1) * 1.75 + 1.55, seed: 3102, peak: 0.76, description: 'Electronic office phone double-ring warble.', tags: ['phone', 'ring', 'office', 'electronic'], parameters: { rings: P.int(2, 1, 4, 'Number of double-ring cycles'), pitch: P.num(1, 0.85, 1.25, 'Warble pitch multiplier', 0.01) }, render: gPhoneRingOffice },
  { id: 'phone_mobile_buzz', category: 'phone', duration: 1.79, durationFrom: p => p.pulses * 0.62 + 0.55, seed: 3103, peak: 0.8, description: 'Mobile phone vibrating on a table followed by a soft notification ding.', tags: ['phone', 'mobile', 'buzz', 'vibrate', 'notification'], parameters: { pulses: P.int(2, 1, 4, 'Number of buzz pulses') }, render: gPhoneMobileBuzz },
  { id: 'phone_dial_tone', category: 'phone', duration: 2.0, seed: 3104, peak: 0.6, description: 'Continuous telephone dial tone (US, EU or UK).', tags: ['phone', 'dial-tone', 'line', 'tone'], parameters: { region: P.en(['us', 'eu', 'uk'], 'us', 'Dial-tone region') }, render: gPhoneDialTone },
  { id: 'phone_hangup', category: 'phone', duration: 0.8, seed: 3105, peak: 0.84, description: 'Telephone receiver picked up and dropped back onto the cradle.', tags: ['phone', 'hangup', 'cradle', 'click'], parameters: {}, render: gPhoneHangup },

  { id: 'gameshow_buzzer', category: 'gameshow', duration: 0.8, seed: 3201, peak: 0.84, description: 'Harsh game-show lockout buzzer.', tags: ['gameshow', 'buzzer', 'wrong', 'lockout', 'quiz'], parameters: { pitch: P.num(1, 0.7, 1.4, 'Buzzer pitch multiplier', 0.01) }, render: gGameshowBuzzer },
  { id: 'gameshow_correct', category: 'gameshow', duration: 1.4, seed: 3202, peak: 0.82, description: 'Bright rising chime arpeggio and major chord for a correct answer.', tags: ['gameshow', 'correct', 'ding', 'quiz', 'win'], parameters: { pitch: P.num(1, 0.85, 1.25, 'Pitch multiplier', 0.01) }, render: gGameshowCorrect },
  { id: 'gameshow_wrong', category: 'gameshow', duration: 0.9, seed: 3203, peak: 0.82, description: 'Two-tone descending “wrong answer” buzz.', tags: ['gameshow', 'wrong', 'quiz', 'fail'], parameters: { pitch: P.num(1, 0.75, 1.35, 'Pitch multiplier', 0.01) }, render: gGameshowWrong },
  { id: 'gameshow_timer', category: 'gameshow', duration: 0.68, durationFrom: p => (p.beeps - 1) * 0.24 + 0.2, seed: 3204, peak: 0.76, description: 'Countdown timer beeps for quiz questions.', tags: ['gameshow', 'timer', 'beep', 'countdown', 'quiz'], parameters: { beeps: P.int(3, 1, 6, 'Number of beeps'), pitch: P.num(1, 0.85, 1.25, 'Beep pitch multiplier', 0.01) }, render: gGameshowTimer },
  { id: 'gameshow_time_up', category: 'gameshow', duration: 1.6, seed: 3205, peak: 0.86, description: 'Bell triple followed by a long time-up alarm buzz.', tags: ['gameshow', 'time-up', 'alarm', 'quiz'], parameters: { pitch: P.num(1, 0.8, 1.25, 'Pitch multiplier', 0.01) }, render: gGameshowTimeUp },
  { id: 'gameshow_jackpot', category: 'gameshow', duration: 2.6, seed: 3206, peak: 0.88, description: 'Jackpot: cascading coins, rising chimes, brass fanfare and cymbal.', tags: ['gameshow', 'jackpot', 'win', 'prize', 'fanfare'], parameters: {}, render: gGameshowJackpot },
  { id: 'gameshow_reveal', category: 'gameshow', duration: 1.8, seed: 3207, peak: 0.88, description: 'Accelerating drum roll and riser into a bright reveal chord.', tags: ['gameshow', 'reveal', 'drumroll', 'riser', 'sting'], parameters: { pitch: P.num(1, 0.85, 1.25, 'Pitch multiplier', 0.01) }, render: gGameshowReveal },
  { id: 'gameshow_wheel_tick', category: 'gameshow', duration: 1.2, seed: 3208, peak: 0.78, description: 'Decelerating prize-wheel peg ticks.', tags: ['gameshow', 'wheel', 'tick', 'spin'], parameters: { ticks: P.int(14, 6, 24, 'Number of ticks'), speed: P.num(1, 0.5, 1.5, 'Tick energy', 0.05) }, render: gGameshowWheelTick },
  { id: 'gameshow_round_intro', category: 'gameshow', duration: 3.2, seed: 3209, peak: 0.88, description: 'Bright game-show round-opening fanfare with drums, synth brass and lead motif.', tags: ['gameshow', 'intro', 'fanfare', 'theme', 'quiz'], parameters: { pitch: P.num(1, 0.85, 1.2, 'Key pitch multiplier', 0.01) }, render: gGameshowRoundIntro },
  { id: 'gameshow_door_open', category: 'gameshow', duration: 1.6, seed: 3210, peak: 0.86, description: 'Prize-door whoosh and sparkle into a triumphant major chord.', tags: ['gameshow', 'door', 'prize', 'whoosh', 'sting'], parameters: { pitch: P.num(1, 0.85, 1.2, 'Key pitch multiplier', 0.01) }, render: gGameshowDoorOpen },
];
// ===========================================================================
// PART C3 — station idents/stingers and commercial transitions
// ===========================================================================

function addBrass(b, midi, at, seconds, { gain = 0.2, pan = 0, lp = 3000, vibrato = 0.004, attack = 0.015, sustain = 0.65 } = {}) {
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  addNote(b, f, at, seconds, { wave: 'saw', attack, decay: 0.22, sustain, release: 0.16, vibrato, vibratoRate: 5.8, vibratoDelay: 0.14, lp, lpQ: 0.9, gain, pan });
}

const gStationIdent = (p, rng, seed) => {
  const dur = 4.0, b = stereoBuf(dur), r = rng.sub('ident'), root = p.root;
  // warm pad bed
  for (const [off, pan, g] of [[0, -0.4, 0.11], [7, 0.4, 0.1], [12, 0, 0.1], [16, -0.25, 0.08], [19, 0.25, 0.07]]) {
    addNote(b, note(off, root), 0.12, 3.3, { wave: 'saw', attack: 0.45, decay: 1.5, sustain: 0.7, release: 0.7, detune: 7, stereo: 0.05, lp: 1500, lpQ: 0.7, gain: g, pan });
  }
  // three-note brass ident: 5 – 8 – 10 (fifth, octave, major third above octave)
  const motif = [[7, 0.14, 0.5], [12, 0.62, 0.5], [16, 1.08, 2.25]];
  for (const [off, at, len] of motif) {
    const midi = root + 12 + off;
    addBrass(b, midi, at, len, { gain: 0.3, pan: -0.08, lp: 3400, vibrato: len > 1 ? 0.006 : 0.002 });
    addMono(b, bellMono(Math.min(1.2, len + 0.15), note(midi + 12, 0), { ratios: [1, 2.76, 5.4], amps: [1, 0.34, 0.14], taus: [0.5, 0.24, 0.11], strike: 0.1, rng: r.sub(`b${off}`), gain: 0.16 }), at + 0.005, 1, 0.2);
    addNote(b, note(midi, root), at, len, { wave: 'tri', attack: 0.02, decay: 0.4, sustain: 0.55, release: 0.25, gain: 0.14, pan: 0.15 });
  }
  addNote(b, note(0, root), 0.1, 3.2, { wave: 'sine', attack: 0.25, decay: 1.2, sustain: 0.6, release: 0.8, gain: 0.3 });
  // shimmer swell
  const n = sec(2.2), sh = white(n, r.sub('sh')), hp = new BQ('hs', 5200, 0.7, 6);
  for (let i = 0; i < n; i++) { const t = i / SR; const env = Math.pow(Math.sin(Math.PI * Math.min(1, t / 1.25)), 1.6) * (t < 1.25 ? 1 : Math.exp(-(t - 1.25) / 0.4)); sh[i] = hp.step(sh[i]) * env * 0.09; }
  addMono(b, sh, 0.95, 1, 0.15);
  const rv = withReverb(b.l, b.r, { room: 0.62, damp: 0.32, mix: 0.26, tail: 0.5 });
  return { l: rv.l, r: rv.r };
};

const gStationNewsStinger = (p, rng, seed) => {
  const dur = 3.4, b = stereoBuf(dur), r = rng.sub('news'), root = p.root, k = p.urgency;
  // timpani-like hits
  for (const [at, g] of [[0.01, 0.6], [0.25, 0.45], [0.5, 0.5], [0.74, 0.4], [0.96, 0.8]]) {
    const rr = r.sub(`tp${at}`);
    addMono(b, thumpMono(0.9, { f0: 115, f1: 72, dropTau: 0.05, tau: 0.28, gain: g * 0.8 }), at);
    addMono(b, burst(0.2, rr, { type: 'lp', f: 520, q: 0.6, tau: 0.05, gain: g * 0.45 }), at, 1, 0.05);
  }
  // urgent brass stabs then held minor chord
  for (const [off, at, len] of [[12, 0.05, 0.18], [15, 0.25, 0.18], [19, 0.45, 0.18], [22, 0.65, 0.26]]) {
    addBrass(b, root + off, at, len, { gain: 0.24 * (0.8 + 0.2 * k), pan: -0.15, lp: 3600 * k, vibrato: 0 });
    addBrass(b, root + off + 12, at, len, { gain: 0.09 * k, pan: 0.2, lp: 4200 * k, vibrato: 0 });
  }
  for (const [off, pan, g] of [[0, -0.3, 0.22], [7, 0.3, 0.18], [12, 0, 0.22], [15, -0.15, 0.16], [19, 0.15, 0.14]]) {
    addBrass(b, root + 12 + off, 0.95, 1.75, { gain: g * k, pan, lp: 3200, vibrato: 0.006 });
  }
  addMono(b, thumpMono(1.2, { f0: 100, f1: 42, dropTau: 0.08, tau: 0.5, gain: 0.55 }), 0.95);
  // teletype / ticker ticks
  const tr = r.sub('tt');
  for (let k2 = 0; k2 < 26; k2++) {
    const at = 0.08 + k2 * 0.036 + tr.range(-0.008, 0.008);
    addMono(b, modalMono(0.03, [[tr.range(2400, 3600), 1, 0.004], [tr.range(900, 1300), 0.4, 0.008]], { gain: 0.1 }), at, 1, tr.range(-0.4, 0.4));
  }
  // riser into the hit
  const n = sec(0.9), sw = sweepBP(white(n, r.sub('ris')), 1.4, (x) => 380 + 3200 * x * x, 1);
  for (let i = 0; i < n; i++) sw[i] *= Math.pow(i / n, 2) * 0.34;
  addMono(b, sw, 0.08, 1, 0);
  addMono(b, crashMono(r.sub('cr'), { dur: 1.8, tau: 0.5, f: 5200, gain: 0.55 }), 0.95, 1, 0.1);
  const rv = withReverb(b.l, b.r, { room: 0.6, damp: 0.35, mix: 0.22, tail: 0.45 });
  return { l: rv.l, r: rv.r };
};

const gStationComedyBumper = (p, rng, seed) => {
  const dur = 2.4, b = stereoBuf(dur), r = rng.sub('comedy'), root = p.root;
  // tuba-ish bass "bum"
  for (const [off, at, len] of [[0, 0.06, 0.32], [0, 0.74, 0.5]]) {
    const f = note(off, root - 12);
    addMono(b, noteMono(f, len, { wave: 'saw', attack: 0.02, decay: 0.18, sustain: 0.55, release: 0.12, lp: 620, lpQ: 1.4, vibrato: 0.008, gain: 0.5 }), at, 1, 0);
    addMono(b, noteMono(f, len, { wave: 'tri', attack: 0.02, decay: 0.18, sustain: 0.5, release: 0.12, gain: 0.3 }), at, 1, 0);
  }
  // bouncy reed/marimba melody: 1 – 5 – 6 – 8
  for (const [off, at, len, pan] of [[12, 0.06, 0.18, -0.15], [19, 0.28, 0.18, 0.15], [21, 0.5, 0.18, -0.08], [24, 0.72, 0.42, 0.1]]) {
    const f = note(off, root);
    addMono(b, noteMono(f, len, { wave: 'saw', attack: 0.012, decay: 0.1, sustain: 0.5, release: 0.08, lp: 1500, lpQ: 1.6, gain: 0.26 }), at, 1, pan);
    addMono(b, bellMono(len + 0.25, f, { ratios: [1, 3.9, 9.2], amps: [1, 0.3, 0.08], taus: [0.22, 0.08, 0.03], strike: 0.08, rng: r.sub(`m${off}`), gain: 0.3 }), at, 1, -pan);
  }
  // woodblock ticks & soft cymbal swish
  for (const [at, g] of [[0.28, 0.16], [0.5, 0.2], [0.72, 0.16], [1.16, 0.12]]) addMono(b, modalMono(0.08, [[1320, 0.6, 0.012], [2100, 0.3, 0.007]], { gain: g }), at, 1, 0.3);
  const n = sec(0.7), sw = white(n, r.sub('sw')), hp = new BQ('hp', 4800, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR; sw[i] = hp.step(sw[i]) * Math.pow(Math.sin(Math.PI * t / 0.7), 2) * 0.22; }
  addMono(b, sw, 1.05, 1, -0.1);
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.4, mix: 0.18, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gStationGameShowStinger = (p, rng, seed) => {
  const dur = 2.6, b = stereoBuf(dur), r = rng.sub('gs'), root = p.root, k = p.pitch;
  const seq = [0, 4, 7, 12, 16, 19, 24];
  seq.forEach((off, i) => {
    const at = 0.03 + i * 0.062, f = note(off + 12, root) * k;
    addMono(b, bellMono(0.8, f, { ratios: [1, 2.76, 5.4], amps: [1, 0.36, 0.15], taus: [0.4, 0.2, 0.09], strike: 0.12, rng: r.sub(`n${i}`), gain: 0.24 }), at, 1, -0.45 + i * 0.15);
    addNote(b, f * 0.5, at, 0.24, { wave: 'saw', attack: 0.008, decay: 0.08, sustain: 0.55, release: 0.07, lp: 3600 * k, lpQ: 0.9, gain: 0.14, pan: 0.3 - i * 0.08 });
  });
  for (const [midi, pan, g] of [[root - 12, 0, 0.24], [root, -0.3, 0.18], [root + 4, 0.3, 0.17], [root + 7, -0.12, 0.16], [root + 12, 0.12, 0.19], [root + 16, 0, 0.12]]) {
    addBrass(b, midi, 0.46, 1.45, { gain: g * 0.9, pan, lp: 3600, vibrato: 0.005 });
    addMono(b, bellMono(0.7, 440 * Math.pow(2, (midi + 12 - 69) / 12), { ratios: [1, 2.76], amps: [1, 0.3], taus: [0.3, 0.15], strike: 0.08, gain: 0.07 * k }), 0.46, 1, -pan);
  }
  addMono(b, kickMono({ f0: 150, f1: 48, tau: 0.14, gain: 0.8 }), 0.46, 0.8, 0);
  addMono(b, clapMono(r.sub('clap'), { dur: 0.3, f: 1500, q: 0.8 }), 0.46, 0.35, 0.1);
  addMono(b, crashMono(r.sub('cr'), { dur: 1.6, tau: 0.45, f: 5600, gain: 0.5 }), 0.46, 1, 0.08);
  const rv = withReverb(b.l, b.r, { room: 0.58, damp: 0.3, mix: 0.22, tail: 0.4 });
  return { l: rv.l, r: rv.r };
};

const gStationSignoff = (p, rng, seed) => {
  const dur = 4.5, b = stereoBuf(dur), r = rng.sub('signoff'), root = p.root;
  // slow descending progression: I – vi – IV – I (majestic)
  const chords = [[0.1, [0, 4, 7, 12, 16], 1.15], [1.05, [-3, 0, 4, 9, 12], 1.1], [1.95, [-7, -3, 0, 5, 8], 1.1], [2.85, [-12, 0, 4, 7, 12], 1.0]];
  for (const [at, offs, len] of chords) {
    for (const off of offs) {
      addNote(b, note(off, root), at, len, { wave: 'saw', attack: 0.22, decay: 0.6, sustain: 0.72, release: 0.45, detune: 6, stereo: 0.045, lp: 1450, lpQ: 0.7, gain: 0.085, pan: (off % 3) * 0.1 });
      addNote(b, note(off + 12, root), at, len, { wave: 'tri', attack: 0.25, decay: 0.6, sustain: 0.65, release: 0.45, gain: 0.055, pan: -(off % 3) * 0.08 });
    }
  }
  // horn melody descending: 5 – 4 – 3 – 1
  [[7, 0.15, 0.85], [5, 0.95, 0.85], [4, 1.85, 0.85], [0, 2.75, 1.35]].forEach(([off, at, len], i) => {
    addMono(b, noteMono(note(off + 12, root), len, { wave: 'saw', attack: 0.09, decay: 0.35, sustain: 0.75, release: 0.3, vibrato: 0.005, vibratoRate: 5, vibratoDelay: 0.25, lp: 1300, lpQ: 0.8, gain: 0.19 }), at, 1, -0.12 + i * 0.06);
  });
  addNote(b, note(-12, root), 0.1, 3.7, { wave: 'sine', attack: 0.3, decay: 1.4, sustain: 0.65, release: 0.6, gain: 0.26 });
  // gentle chime cluster at resolution
  for (const [off, pan] of [[24, -0.3], [28, 0.3], [31, 0]]) addMono(b, bellMono(1.2, note(off, root), { ratios: [1, 2.76, 5.4], amps: [1, 0.3, 0.12], taus: [0.5, 0.24, 0.1], strike: 0.06, gain: 0.07 }), 2.9, 1, pan);
  // station cut: brief static before carrier drops
  const n = sec(0.22), sz = white(n, r.sub('static')), bp = new BQ('bp', 2600, 0.8);
  for (let i = 0; i < n; i++) { const t = i / SR; sz[i] = bp.step(sz[i]) * smooth(Math.min(1, t / 0.03)) * smooth(Math.min(1, (0.22 - t) / 0.02)) * 0.22; }
  const rv = withReverb(b.l, b.r, { room: 0.65, damp: 0.35, mix: 0.26, tail: 0.72 });
  const out = { l: Float32Array.from(rv.l.subarray(0, sec(dur))), r: Float32Array.from(rv.r.subarray(0, sec(dur))) };
  // fade music down under the static cut
  for (let i = 0; i < out.l.length; i++) { const t = i / SR; if (t > 4.0) { const g = 1 - smooth(Math.min(1, (t - 4.0) / 0.18)); out.l[i] *= g; out.r[i] *= g; } }
  addMono(out, sz, 4.08, 1, 0);
  return out;
};

const gStationOffairHum = (p, rng, seed) => {
  const total = 6, extra = 0.5, n = sec(total + extra), b = stereoBuf(total + extra);
  const r = rng.sub('off');
  const hum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR, wob = 0.9 + 0.1 * Math.sin(TAU * 0.17 * t);
    hum[i] = (0.3 * Math.sin(TAU * 60 * t) + 0.16 * Math.sin(TAU * 120 * t + 0.5) + 0.08 * Math.sin(TAU * 180 * t + 1) + 0.035 * Math.sin(TAU * 240 * t)) * wob;
  }
  addMono(b, hum, 0, 1, 0);
  bedNoise(b, n, r, { lp: 0, hp: 2200, whiteAmt: 0.5, pinkAmt: 0.1, gain: 0.12, mod: t => 0.8 + 0.2 * Math.sin(TAU * 0.3 * t) });
  return wrapTail(b, total);
};

const gStationChannelSwitch = (p, rng, seed) => {
  const dur = 0.6, b = stereoBuf(dur), r = rng.sub('ch');
  const n = sec(0.32), st = white(n, r), bp = new BQ('bp', 2900, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR; st[i] = bp.step(st[i]) * smooth(Math.min(1, t / 0.008)) * Math.exp(-t / 0.09) * 0.7; }
  addMono(b, st, 0.01, 1, -0.05);
  // flyback whine chirp
  let ph = 0;
  const wn = sec(0.22), wh = new Float32Array(wn);
  for (let i = 0; i < wn; i++) { const t = i / SR, f = 2400 + 5200 * Math.pow(t / 0.22, 1.3); ph += TAU * f / SR; wh[i] = Math.sin(ph) * Math.exp(-t / 0.11) * 0.22; }
  addMono(b, wh, 0.02, 1, 0.1);
  addMono(b, modalMono(0.1, [[1400, 0.5, 0.01], [2600, 0.3, 0.006]], { gain: 0.5 }), 0.33, 1, 0);
  addMono(b, thumpMono(0.15, { f0: 150, f1: 85, tau: 0.03, gain: 0.3 }), 0.33);
  return b;
};

// Commercial -----------------------------------------------------------------

const gCommercialWhooshIn = (p, rng, seed) => {
  const dur = 0.8, n = sec(dur), b = stereoBuf(dur), k = p.tone;
  for (const [side, name, shift] of [['l', 'L', 0], ['r', 'R', 0.05]]) {
    const rr = rng.sub(name), sw = sweepBP(white(n, rr), 1.3, (x) => 260 + (3600 * k) * Math.pow(x, 1.8), 1);
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = t / 0.68, env = x > 1 ? 0 : Math.pow(x, 2.4) * (x > 0.86 ? (1 - x) / 0.14 : 1);
      sw[i] *= env * 0.9;
    }
    const panAt = t => clamp(t / 0.68, 0, 1) * 1.3 - 0.65;
    for (let i = 0; i < n; i++) {
      const t = i / SR + shift * 0, pan = panAt(t), gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
      void gl; void gr;
    }
    if (side === 'l') { for (let i = 0; i < n; i++) { const pan = clamp(i / SR / 0.68, 0, 1) * 1.3 - 0.65; b.l[i] += sw[i] * (pan > 0 ? 1 - pan : 1); } }
    else { for (let i = 0; i < n; i++) { const pan = clamp(i / SR / 0.68, 0, 1) * 1.3 - 0.65; b.r[i] += sw[i] * (pan < 0 ? 1 + pan : 1); } }
  }
  // airy tail and sparkle ping
  addMono(b, burst(0.3, rng.sub('air'), { type: 'hp', f: 4200, attack: 0.05, tau: 0.09, gain: 0.16 }), 0.5, 1, 0.3);
  addMono(b, bellMono(0.35, 3300 * k, { ratios: [1, 2.32, 4.25], amps: [1, 0.4, 0.2], taus: [0.14, 0.07, 0.04], strike: 0.08, gain: 0.14 }), 0.58, 1, 0.3);
  return b;
};

const gCommercialWhooshOut = (p, rng, seed) => {
  const dur = 0.8, n = sec(dur), b = stereoBuf(dur), k = p.tone;
  for (const side of ['l', 'r']) {
    const rr = rng.sub(side), sw = sweepBP(white(n, rr), 1.3, (x) => 280 + (3600 * k) * Math.pow(1 - x, 2.1), 1);
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = t / 0.75, env = x >= 1 ? 0 : Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.02)), 1.3) * (1 - 0.35 * x);
      sw[i] *= env * 0.85;
    }
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const pan = 0.65 - clamp(i / SR / 0.75, 0, 1) * 1.3;
      dst[i] += sw[i] * (side === 'l' ? (pan > 0 ? 1 - pan : 1) : (pan < 0 ? 1 + pan : 1));
    }
  }
  return b;
};

const gCommercialJingleSting = (p, rng, seed) => {
  const dur = 2.2, b = stereoBuf(dur), r = rng.sub('jingle'), root = p.root, beat = 60 / 132, bright = p.brightness;
  // plucked ukulele-style chords: C – F – C – G, landing on C
  const chords = [[0, [0, 4, 7, 12]], [beat, [5, 9, 12, 17]], [beat * 2, [0, 4, 7, 12]], [beat * 3, [7, 11, 14, 19]], [beat * 4, [0, 4, 7, 12, 16]]];
  for (const [at, offs] of chords) {
    offs.forEach((off, i) => {
      const rr = r.sub(`p${at}_${i}`), f = note(off + 12, root);
      addMono(b, pluck(f, 0.9, { decay: 0.992, damp: 0.45, bright: 0.65, pick: 0.18, gain: 0.34, rng: rr }), at + i * 0.012, 1, -0.35 + i * 0.12);
    });
    addMono(b, pluck(note(offs[0], root - 12), 0.5, { decay: 0.994, damp: 0.55, bright: 0.3, pick: 0.1, gain: 0.46, rng: r.sub(`b${at}`) }), at, 1, 0);
  }
  // glock melody: 3-5-8-7-8-10(hold)
  [[4, 0], [7, beat * 0.5], [12, beat], [11, beat * 1.5], [12, beat * 2], [16, beat * 3], [19, beat * 4]].forEach(([off, at], i) => {
    const f = note(off + 12, root), rr = r.sub(`g${i}`);
    addMono(b, bellMono(i === 6 ? 0.9 : 0.55, f, { ratios: [1, 2.76, 5.4, 8.93], amps: [1, 0.4 * bright, 0.18 * bright, 0.08 * bright], taus: [0.34, 0.17, 0.08, 0.05], strike: 0.12, rng: rr, gain: 0.24 }), at, 1, 0.25 - (i % 2) * 0.3);
  });
  // handclaps and shaker
  for (const at of [beat, beat * 3]) addMono(b, clapMono(r.sub(`cl${at}`), { dur: 0.25, f: 1500, q: 0.85 }), at, 0.34, 0.15);
  for (let i = 0; i < 9; i++) addMono(b, hatMono(r.sub(`sh${i}`), { tau: 0.018, f: 6200, gain: 0.22 * bright }), i * beat / 2, 1, i % 2 ? 0.3 : -0.25);
  addMono(b, thumpMono(0.3, { f0: 120, f1: 60, tau: 0.08, gain: 0.4 }), beat * 4, 0.7, 0);
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.3, mix: 0.16, tail: 0.32 });
  return { l: rv.l, r: rv.r };
};

const gCommercialSparkle = (p, rng, seed) => {
  const dur = 1.0, b = stereoBuf(dur), r = rng.sub('sparkle');
  const count = Math.round(14 + p.density * 16);
  for (let k = 0; k < count; k++) {
    const rr = r.sub(`s${k}`), at = Math.pow(rr(), 1.4) * 0.62, f = rr.range(2800, 7800) * p.pitch * (1 + at * 0.25);
    addMono(b, bellMono(0.5, f, { ratios: [1, 2.32, 4.25], amps: [1, 0.4, 0.18], taus: [rr.range(0.08, 0.2), 0.07, 0.035], strike: 0.08, rng: rr, gain: rr.range(0.1, 0.24) }), at, 1, rr.range(-0.7, 0.7));
  }
  const n = sec(0.9), air = white(n, r.sub('air')), hp = new BQ('hp', 5200, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR; air[i] = hp.step(air[i]) * Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.9)), 1.6) * 0.07; }
  addMono(b, air, 0.01, 1, 0);
  const rv = withReverb(b.l, b.r, { room: 0.6, damp: 0.25, mix: 0.24, tail: 0.25 });
  return { l: rv.l, r: rv.r };
};

const gCommercialPop = (p, rng, seed) => {
  const dur = 0.35, b = stereoBuf(dur), k = p.pitch;
  addMono(b, thumpMono(0.12, { f0: 980 * k, f1: 260 * k, dropTau: 0.016, tau: 0.028, attack: 0.001, gain: 0.85 }), 0.01);
  addMono(b, burst(0.03, rng.sub('pop'), { type: 'hp', f: 2200, tau: 0.004, gain: 0.45 }), 0.01);
  addMono(b, thumpMono(0.12, { f0: 210 * k, f1: 150 * k, tau: 0.035, gain: 0.3 }), 0.03);
  return b;
};

const gCommercialBumper = (p, rng, seed) => {
  const dur = 1.8, b = stereoBuf(dur), root = p.root, r = rng.sub('bumper');
  // swish in
  const sw = burst(0.32, r.sub('sw'), { type: 'bp', f: 1600, q: 0.8, attack: 0.14, tau: 0.09, gain: 0.3 });
  addMono(b, sw, 0.0, 1, -0.2);
  // three-note logo: 1 – 5 – 8 (root, fifth, octave)
  [[0, 0.06, 0.3], [7, 0.34, 0.3], [12, 0.62, 0.9]].forEach(([off, at, len], i) => {
    const f = note(off + 12, root);
    addNote(b, f, at, len, { wave: 'saw', attack: 0.01, decay: 0.16, sustain: 0.6, release: 0.22, lp: 3200, lpQ: 0.9, vibrato: i === 2 ? 0.005 : 0, gain: 0.28, pan: -0.1 + i * 0.1 });
    addMono(b, bellMono(len + 0.3, f, { ratios: [1, 2.76, 5.4], amps: [1, 0.35, 0.15], taus: [0.34, 0.16, 0.08], strike: 0.12, rng: r.sub(`b${i}`), gain: 0.22 }), at, 1, 0.15 - i * 0.1);
    addNote(b, f * 0.5, at, len, { wave: 'tri', attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.2, gain: 0.14, pan: 0 });
  });
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.3, mix: 0.22, tail: 0.38 });
  return { l: rv.l, r: rv.r };
};

const partC3 = [
  { id: 'station_ident', category: 'station', duration: 4.0, seed: 3301, peak: 0.84, description: 'Warm three-note station ident with brass motif, pad, bells and shimmer tail.', tags: ['station', 'ident', 'logo', 'broadcast', 'sting'], parameters: { root: P.int(48, 45, 57, 'Tonic MIDI note (45=A2 … 57=A3)') }, render: gStationIdent },
  { id: 'station_news_stinger', category: 'station', duration: 3.4, seed: 3302, peak: 0.88, description: 'Urgent news stinger: timpani, brass stabs, held minor chord, ticker ticks and crash.', tags: ['station', 'news', 'stinger', 'broadcast', 'urgent'], parameters: { root: P.int(50, 45, 57, 'Tonic MIDI note'), urgency: P.num(1, 0.6, 1.4, 'Urgency / brightness', 0.05) }, render: gStationNewsStinger },
  { id: 'station_comedy_bumper', category: 'station', duration: 2.4, seed: 3303, peak: 0.84, description: 'Playful bouncy comedy bumper: tuba bass, reed/marimba motif, woodblocks and swish.', tags: ['station', 'comedy', 'bumper', 'sitcom', 'sting'], parameters: { root: P.int(55, 48, 60, 'Tonic MIDI note') }, render: gStationComedyBumper },
  { id: 'station_game_show_stinger', category: 'station', duration: 2.6, seed: 3304, peak: 0.86, description: 'Sparkling game-show station stinger with bells, synth brass, kick and crash.', tags: ['station', 'gameshow', 'stinger', 'bright'], parameters: { root: P.int(60, 53, 65, 'Tonic MIDI note'), pitch: P.num(1, 0.85, 1.2, 'Pitch multiplier', 0.01) }, render: gStationGameShowStinger },
  { id: 'station_signoff', category: 'station', duration: 4.5, seed: 3305, peak: 0.82, description: 'Slow majestic sign-off: choir pad, horn melody, chimes and a final static station cut.', tags: ['station', 'signoff', 'close', 'anthem', 'broadcast'], parameters: { root: P.int(53, 48, 60, 'Tonic MIDI note') }, render: gStationSignoff },
  { id: 'station_offair_hum', category: 'station', duration: 6, loop: true, seed: 3306, peak: 0.6, description: 'Seamless dead-air carrier hum and faint static for off-air or test-pattern screens.', tags: ['station', 'offair', 'hum', 'static', 'loop'], parameters: {}, render: gStationOffairHum },
  { id: 'station_channel_switch', category: 'station', duration: 0.6, seed: 3307, peak: 0.8, description: 'TV channel change: static burst, flyback chirp and click.', tags: ['station', 'channel', 'static', 'switch', 'tv'], parameters: {}, render: gStationChannelSwitch },

  { id: 'commercial_whoosh_in', category: 'commercial', duration: 0.8, seed: 3401, peak: 0.82, description: 'Rising stereo whoosh into a commercial or promo with a sparkle ping.', tags: ['commercial', 'whoosh', 'transition', 'promo'], parameters: { tone: P.num(1, 0.6, 1.5, 'Brightness / sweep reach', 0.05) }, render: gCommercialWhooshIn },
  { id: 'commercial_whoosh_out', category: 'commercial', duration: 0.8, seed: 3402, peak: 0.82, description: 'Falling stereo whoosh out of a commercial or promo.', tags: ['commercial', 'whoosh', 'transition', 'promo'], parameters: { tone: P.num(1, 0.6, 1.5, 'Brightness / sweep reach', 0.05) }, render: gCommercialWhooshOut },
  { id: 'commercial_jingle_sting', category: 'commercial', duration: 2.2, seed: 3403, peak: 0.86, description: 'Upbeat ukulele-style jingle sting with glockenspiel melody, claps and shaker.', tags: ['commercial', 'jingle', 'sting', 'upbeat', 'ad'], parameters: { root: P.int(60, 53, 65, 'Tonic MIDI note'), brightness: P.num(1, 0.5, 1.5, 'Brightness', 0.05) }, render: gCommercialJingleSting },
  { id: 'commercial_sparkle', category: 'commercial', duration: 1.0, seed: 3404, peak: 0.78, description: 'Magical cascading sparkle chimes with airy shimmer.', tags: ['commercial', 'sparkle', 'chime', 'magic', 'transition'], parameters: { pitch: P.num(1, 0.8, 1.3, 'Pitch multiplier', 0.01), density: P.num(1, 0.4, 1.5, 'Sparkle density', 0.05) }, render: gCommercialSparkle },
  { id: 'commercial_pop', category: 'commercial', duration: 0.35, seed: 3405, peak: 0.82, description: 'Bubbly pop for price tags, logos and bullet points.', tags: ['commercial', 'pop', 'bubble', 'accent'], parameters: { pitch: P.num(1, 0.8, 1.3, 'Pitch multiplier', 0.01) }, render: gCommercialPop },
  { id: 'commercial_bumper', category: 'commercial', duration: 1.8, seed: 3406, peak: 0.84, description: 'Three-note synth logo with swish and bell layer for “coming up next” bumpers.', tags: ['commercial', 'bumper', 'logo', 'transition'], parameters: { root: P.int(57, 50, 62, 'Tonic MIDI note') }, render: gCommercialBumper },
];
// ===========================================================================
// PART D1 — musical cues (stings, beds, themes)
// ===========================================================================

const gMusicComedyPunctuation = (p, rng, seed) => {
  const dur = 1.2, b = stereoBuf(dur), r = rng.sub('pun'), root = p.root;
  const note1 = note(0, root), note2 = note(-2, root);
  const mk = (f, rr) => {
    const n = sec(0.24), m = noteMono(f, 0.24, { wave: 'saw', attack: 0.006, decay: 0.07, sustain: 0.4, release: 0.08, lp: 680, lpQ: 1.6, gain: 0.55 });
    const t2 = noteMono(f, 0.24, { wave: 'tri', attack: 0.006, decay: 0.08, sustain: 0.4, release: 0.08, gain: 0.35 });
    for (let i = 0; i < n; i++) m[i] += t2[i];
    addInto(m, pluck(f, 0.2, { decay: 0.992, damp: 0.5, bright: 0.5, gain: 0.35, rng: rr }), 0);
    return m;
  };
  addMono(b, mk(note2 * 1.5, r.sub('d')), 0.03, 1, -0.1);
  addMono(b, mk(note1 * 1.0, r.sub('b')), 0.22, 1, 0.1);
  addMono(b, snareMono(r.sub('sn'), { tau: 0.14, tone: 190, toneGain: 0.35, noiseGain: 0.9, dur: 0.5, bright: 0.8 }), 0.41, 0.55, -0.05);
  addMono(b, crashMono(r.sub('cr'), { dur: 0.9, tau: 0.28, f: 6200, gain: 0.5 }), 0.41, 0.75, 0.08);
  addMono(b, thumpMono(0.4, { f0: 125, f1: 68, tau: 0.1, gain: 0.5 }), 0.41);
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.4, mix: 0.16, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gMusicSuspenseStab = (p, rng, seed) => {
  const b = stereoBuf(3.8), root = p.root, k = p.intensity;
  const swell = sec(0.82);
  for (const [off, pan, g] of [[12, -0.45, 0.16], [13, 0.45, 0.14], [18, -0.2, 0.13], [19, 0.2, 0.13], [24, 0, 0.1]]) {
    const f = note(off, root);
    const n = swell, m = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / SR, env = Math.pow(t / 0.82, 1.8) * (1 - smooth(Math.max(0, (t - 0.76) / 0.06)));
      const trem = 0.72 + 0.28 * Math.sin(TAU * (9.5 + off * 0.35) * t + off);
      const a = 2 * (((f * 0.995 * t) % 1)) - 1, c = 2 * (((f * 1.006 * t + 0.3) % 1)) - 1;
      m[i] = (a + c) * 0.5 * env * trem * g * k;
    }
    bq(m, 'lp', 1100 + 900 * k, 0.9);
    addMono(b, m, 0.01, 1, pan);
  }
  const hit = 0.78, low = note(0, root - 12), pn = new Float32Array(sec(1.4));
  for (const [mult, amp, tau] of [[1, 0.7, 0.55], [2.01, 0.4, 0.4], [3.02, 0.25, 0.28], [4.1, 0.14, 0.18], [5.3, 0.08, 0.12]]) {
    const w = TAU * low * 2 * mult / SR, kk = Math.exp(-1 / (tau * SR));
    let env = amp; for (let i = 0; i < pn.length; i++) { pn[i] += env * Math.sin(w * i * (1 + 0.0003 * i)); env *= kk; }
  }
  addMono(b, pn, hit, 0.8 * k, -0.05);
  addMono(b, thumpMono(0.9, { f0: 72, f1: 36, dropTau: 0.07, tau: 0.3, gain: 0.8 * k }), hit);
  for (const [off, pan, g] of [[24, -0.3, 0.14], [27, 0.3, 0.12]]) {
    addMono(b, noteMono(note(off, root), 1.1, { wave: 'saw', attack: 0.004, decay: 0.5, sustain: 0.3, release: 0.5, lp: 3800, gain: g * k }), hit, 1, pan);
  }
  const rv = withReverb(b.l, b.r, { room: 0.72, damp: 0.4, mix: 0.28, tail: 1.6 });
  return { l: Float32Array.from(rv.l.subarray(0, sec(2.4))), r: Float32Array.from(rv.r.subarray(0, sec(2.4))) };
};

const gMusicSuspensePulse = (p, rng, seed) => {
  const tempo = p.tempo, beat = 60 / tempo, total = 16 * beat, extra = 0.7, b = stereoBuf(total + extra), r = rng.sub('pulse'), root = p.root;
  for (let k = 0; k < 8; k++) {
    const at = k * 2 * beat;
    addMono(b, thumpMono(0.5, { f0: 78, f1: 38, dropTau: 0.04, tau: 0.14, gain: 0.72 }), at, 1, 0);
    addMono(b, thumpMono(0.45, { f0: 66, f1: 36, dropTau: 0.04, tau: 0.12, gain: 0.45 }), at + 0.2, 1, 0.05);
  }
  const n = b.l.length;
  for (const [off, g, pan] of [[-12, 0.3, -0.15], [-6, 0.16, 0.2], [12, 0.08, 0]]) {
    const m = noteMono(note(off, root), total + extra, { wave: 'saw', attack: 1.2, release: 0.8, lp: 240, lpQ: 0.9, gain: g });
    for (let i = 0; i < n; i++) m[i] *= 0.78 + 0.22 * Math.sin(TAU * i / SR / (2 * beat) + off);
    addMono(b, m, 0, 1, pan);
  }
  for (let k = 0; k < 32; k++) {
    const at = k * beat / 2, rr = r.sub(`t${k}`);
    addMono(b, modalMono(0.05, [[2400, 0.6, 0.006], [3700, 0.3, 0.004], [1200, 0.3, 0.01]], { gain: k % 2 ? 0.09 : 0.14 }), at, 1, k % 2 ? 0.35 : -0.3);
    if (k % 8 === 0) addMono(b, pluck(note(0, root - 12), beat * 3, { decay: 0.996, damp: 0.6, bright: 0.3, pick: 0.1, gain: 0.42, rng: rr }), at, 1, 0);
  }
  return wrapAdd(b, total);
};

const gMusicWarmPad = (p, rng, seed) => {
  const total = 10, extra = 0.8, n = sec(total + extra), b = stereoBuf(total + extra), r = rng.sub('pad'), root = p.root, bright = p.brightness;
  const cut = 900 + 900 * bright;
  const voicing = [[0, 0, 0.19], [7, -0.45, 0.15], [11, 0.45, 0.12], [14, -0.25, 0.12], [16, 0.25, 0.12], [24, 0, 0.07]];
  for (const [off, pan, g] of voicing) {
    const f = note(off, root + 12);
    for (const [det, pn, gg] of [[-7, -0.5, 0.55], [0, 0, 0.6], [7, 0.5, 0.55]]) {
      const m = noteMono(f, total + extra, { wave: 'saw', detune: det, attack: 1.4, release: 1.0, gain: g * gg, lp: cut, lpQ: 0.7 });
      for (let i = 0; i < m.length; i++) { const t = i / SR; m[i] *= 0.86 + 0.14 * Math.sin(TAU * t / 5 + off * 0.4 + det * 0.05); }
      addMono(b, m, 0, 1, pan + pn * 0.35);
    }
    addMono(b, noteMono(f * 2, total + extra, { wave: 'sine', attack: 1.2, release: 1.0, gain: g * 0.16 }), 0, 1, pan * 0.5);
  }
  for (const ch of ['l', 'r']) {
    const src = Float32Array.from(b[ch]);
    const out = sweepLP(src, (x, i) => { const t = i / SR; const c = cut * (0.8 + 0.28 * Math.sin(TAU * t / 5 + (ch === 'r' ? 0.6 : 0))); return 1 - Math.exp(-TAU * c / SR); });
    for (let i = 0; i < n; i++) b[ch][i] = out[i] * 1.25;
  }
  bedNoise(b, n, r.sub('air'), { lp: 0, hp: 3800, whiteAmt: 0.2, pinkAmt: 0.2, gain: 0.1 });
  return wrapTail(b, total);
};

const gMusicNewsBed = (p, rng, seed) => {
  const tempo = p.tempo, beat = 60 / tempo, total = 16 * beat, extra = 0.7, b = stereoBuf(total + extra), r = rng.sub('newsbed'), root = p.root, k = p.intensity;
  const sixteenth = beat / 4;
  const pat = [0, 0, 3, 0, 7, 0, 3, 10, 0, 0, 3, 0, 7, 0, 10, 12];
  for (let k2 = 0; k2 < 64; k2++) {
    const step = k2 % 16, at = k2 * sixteenth, off = pat[step];
    const accent = step % 4 === 0 ? 1 : step % 2 === 0 ? 0.78 : 0.6;
    const m = noteMono(note(off, root + 12), sixteenth * 1.6, { wave: 'saw', attack: 0.004, decay: 0.05, sustain: 0.36, release: 0.04, lp: 1500 + 500 * k + accent * 400, lpQ: 1.3, gain: 0.125 * accent * k });
    addMono(b, m, at, 1, step % 2 ? 0.3 : -0.3);
    addMono(b, noteMono(note(off + 12, root + 12), sixteenth * 1.2, { wave: 'square', attack: 0.004, decay: 0.04, sustain: 0.25, release: 0.03, lp: 2600, gain: 0.035 * accent * k }), at, 1, step % 2 ? -0.2 : 0.2);
  }
  for (let bar = 0; bar < 4; bar++) {
    for (const [bOff, len, off] of [[0, beat * 0.9, 0], [1.5, beat * 0.9, 0], [2, beat * 0.9, 0], [3.5, beat * 0.5, 7], [3.75, beat * 0.25, 10]]) {
      const at = (bar * 4 + bOff) * beat, f = note(off, root - 12);
      addMono(b, noteMono(f, len, { wave: 'saw', attack: 0.008, decay: 0.12, sustain: 0.5, release: 0.05, lp: 380, lpQ: 1.1, gain: 0.34 * k }), at, 1, 0);
      addMono(b, noteMono(f, len, { wave: 'sine', attack: 0.008, decay: 0.12, sustain: 0.6, release: 0.05, gain: 0.34 * k }), at, 1, 0);
    }
    const bassOff = [0, -4, 3, -2][bar];
    for (const off of [12, 15, 19, 24]) {
      const m = noteMono(note(off + bassOff, root), beat * 4, { wave: 'saw', attack: 0.25, release: 0.35, detune: 5, lp: 900, gain: 0.045 * k });
      addMono(b, m, bar * 4 * beat, 1, (off % 2 ? 0.4 : -0.4));
    }
  }
  for (let k2 = 0; k2 < 64; k2++) {
    const at = k2 * sixteenth, rr = r.sub(`h${k2}`);
    addMono(b, hatMono(rr, { tau: 0.014, f: 7400, gain: k2 % 4 === 2 ? 0.45 : 0.26 }), at, 0.6 * k, k2 % 2 ? 0.28 : -0.24);
    if (k2 % 8 === 0) addMono(b, kickMono({ f0: 135, f1: 45, tau: 0.13, gain: 0.75 }), at, 0.62 * k, 0);
    if (k2 % 8 === 4) addMono(b, snareMono(rr.sub('sn'), { tau: 0.085, tone: 195, gain: 0.75, dur: 0.3, bright: 0.5 }), at, 0.5 * k, 0.04);
    if (k2 % 16 === 12) addMono(b, modalMono(0.06, [[1480, 0.7, 0.008], [2600, 0.4, 0.005]], { gain: 0.32 * k }), at, 1, -0.3);
  }
  return wrapAdd(b, total);
};

const partD1 = [
  { id: 'music_comedy_punctuation', category: 'music', duration: 1.2, seed: 4001, peak: 0.84, description: 'Classic “ba-dum-tss” comedy punctuation: two pizzicato/tuba notes and a snare-cymbal sizzle.', tags: ['music', 'comedy', 'punctuation', 'sitcom', 'sting'], parameters: { root: P.int(55, 48, 60, 'Tonic MIDI note') }, render: gMusicComedyPunctuation },
  { id: 'music_suspense_stab', category: 'music', duration: 2.4, seed: 4002, peak: 0.88, description: 'Tremolo string cluster swelling into a low piano hit with reverb tail.', tags: ['music', 'suspense', 'stab', 'drama', 'tension'], parameters: { root: P.int(48, 43, 55, 'Tonic MIDI note'), intensity: P.num(1, 0.5, 1.5, 'Intensity / brightness', 0.05) }, render: gMusicSuspenseStab },
  { id: 'music_suspense_pulse', category: 'music', duration: 11.43, durationFrom: p => 16 * 60 / p.tempo, loop: true, seed: 4003, peak: 0.8, description: 'Seamless suspense loop: heartbeat pulse, breathing low drone, ticking eighths and sparse bass plucks.', tags: ['music', 'suspense', 'pulse', 'tension', 'loop'], parameters: { tempo: P.num(84, 60, 110, 'Tempo in BPM', 1), root: P.int(48, 43, 55, 'Tonic MIDI note') }, render: gMusicSuspensePulse },
  { id: 'music_warm_pad', category: 'music', duration: 10, loop: true, seed: 4004, peak: 0.78, description: 'Seamless lush detuned major-add9 pad with slow filter movement.', tags: ['music', 'pad', 'warm', 'bed', 'loop'], parameters: { root: P.int(48, 43, 55, 'Tonic MIDI note'), brightness: P.num(1, 0.4, 1.5, 'Pad brightness', 0.05) }, render: gMusicWarmPad },
  { id: 'music_news_bed', category: 'music', duration: 8.57, durationFrom: p => 16 * 60 / p.tempo, loop: true, seed: 4005, peak: 0.8, description: 'Seamless urgent news bed: minor synth ostinato, pulsing bass, pads and ticking percussion.', tags: ['music', 'news', 'bed', 'broadcast', 'loop'], parameters: { tempo: P.num(112, 90, 140, 'Tempo in BPM', 1), root: P.int(48, 43, 55, 'Tonic MIDI note'), intensity: P.num(1, 0.4, 1.2, 'Arrangement intensity', 0.05) }, render: gMusicNewsBed },
];
const gMusicRock1994Theme = (p, rng, seed) => {
  const tempo = p.tempo, beat = 60 / tempo, e = beat / 2, total = 16 * beat, extra = 1.2;
  const b = stereoBuf(total + extra), r = rng.sub('rock'), root = p.root, drive = 1.4 + p.distortion * 2.2;
  const bars = [0, 3, 10, 5];
  const guitarHit = (midi, at, seconds, { pan = -0.45, chug = false, gain = 0.3, driveMul = 1 } = {}) => {
    const n = sec(seconds), m = new Float32Array(n);
    for (const [off, g, det] of [[0, 0.5, -5], [0, 0.5, 6], [7, 0.42, 4], [12, 0.3, -6]]) {
      const mm = noteMono(440 * Math.pow(2, (midi + off - 69) / 12), seconds, { wave: 'saw', detune: det, attack: 0.004, decay: chug ? 0.05 : 0.28, sustain: chug ? 0.22 : 0.84, release: 0.05, gain: g });
      for (let i = 0; i < n && i < mm.length; i++) m[i] += mm[i];
    }
    const d = drive * driveMul;
    for (let i = 0; i < n; i++) m[i] = Math.tanh(m[i] * d) * 0.8;
    bq(m, 'lp', 3100, 0.85); bq(m, 'peak', 950, 1.1, 3.5); bq(m, 'hp', 95, 0.7);
    addMono(b, m, at, gain, pan);
  };
  for (let bar = 0; bar < 4; bar++) {
    const chord = root + 12 + bars[bar], barAt = bar * 4 * beat;
    // driving eighth-note power-chord pattern: long, chug, chug, long, chug, chug
    const hits = [[0, 2 * e * 0.9, false], [2, e * 0.9, true], [3, e * 0.9, true], [4, 2 * e * 0.9, false], [6, e * 0.9, true], [7, e * 0.9, true]];
    for (const [idx, len, chug] of hits) {
      guitarHit(chord, barAt + idx * e, len, { pan: -0.45, chug, gain: 0.3, driveMul: 1 });
      guitarHit(chord, barAt + idx * e + 0.004, len, { pan: 0.45, chug, gain: 0.3, driveMul: 0.86 });
    }
    // bass eighths on the chord root
    const bassF = root - 12 + bars[bar];
    for (let i = 0; i < 8; i++) {
      const at = barAt + i * e, vel = i % 4 === 0 ? 1 : 0.82;
      addMono(b, noteMono(note(bassF, 0), e * 0.92, { wave: 'saw', attack: 0.006, decay: 0.1, sustain: 0.6, release: 0.04, lp: 520, lpQ: 1.1, gain: 0.3 * vel }), at, 1, 0);
      addMono(b, noteMono(note(bassF - 12, 0), e * 0.92, { wave: 'sine', attack: 0.006, decay: 0.1, sustain: 0.7, release: 0.04, gain: 0.36 * vel }), at, 1, 0);
    }
    // drums: kick 0, 2, 2.5? ; snare 1, 3 ; hats eighths ; crash on bars 0 and 2
    for (const k of [0, 2.5, 5, 6.5]) addMono(b, kickMono({ f0: 150, f1: 48, tau: 0.15, click: 0.6 }), barAt + k * e, 0.8, 0);
    for (const s of [2, 6]) addMono(b, snareMono(r.sub(`sn${bar}_${s}`), { tau: 0.13, tone: 185, noiseGain: 0.95, dur: 0.4, bright: 0.6 }), barAt + s * e, 0.62, 0.04);
    for (let i = 0; i < 8; i++) addMono(b, hatMono(r.sub(`h${bar}_${i}`), { tau: i === 7 ? 0.12 : 0.022, f: 7600, gain: i === 7 ? 0.5 : 0.42, dur: i === 7 ? 0.35 : 0.16 }), barAt + i * e, 0.5, i % 2 ? 0.28 : -0.24);
    if (bar === 0 || bar === 2) addMono(b, crashMono(r.sub(`cr${bar}`), { dur: 1.8, tau: 0.55, f: 5600, gain: 0.55 }), barAt, 0.85, 0.12);
  }
  // tom/snare fill at the end of bar 3
  [[3, 0.55], [3.25, 0.6], [3.5, 0.66], [3.75, 0.72]].forEach(([beatPos, g], i) => {
    addMono(b, snareMono(r.sub(`fill${i}`), { tau: 0.09, tone: 165 + i * 12, gain: 0.9, dur: 0.25 }), 12 * beat + beatPos * beat, 0.55 * g, -0.2 + i * 0.13);
  });
  // pentatonic lead riff over bars 2–3 (D and A power chords)
  const riff = [[24, 8, 1.4], [27, 9.5, 0.5], [29, 10, 1.4], [27, 11.5, 0.5], [31, 12, 1.4], [29, 13.5, 0.5], [27, 14, 0.5], [24, 14.5, 1.25]];
  for (const [off, beatPos, lenBeats] of riff) {
    const f = note(off + 12, root), len = lenBeats * beat, long = lenBeats > 0.8;
    for (const [pan, det] of [[-0.3, -4], [0.3, 5]]) {
      const m = noteMono(f, len, { wave: 'saw', detune: det, attack: 0.008, decay: 0.2, sustain: 0.78, release: 0.07, vibrato: long ? 0.012 : 0, vibratoRate: 5.8, vibratoDelay: 0.18, gain: 0.42 });
      for (let i = 0; i < m.length; i++) m[i] = Math.tanh(m[i] * 2.4) * 0.7;
      bq(m, 'lp', 3200, 0.9); bq(m, 'peak', 1100, 1.1, 3);
      addMono(b, m, beatPos * beat, 0.36, pan);
    }
  }
  const rv = withReverb(b.l, b.r, { room: 0.45, damp: 0.5, mix: 0.11, tail: 0.6 });
  return wrapAdd(rv, total);
};

const gMusicJazzSting = (p, rng, seed) => {
  const dur = 2.6, b = stereoBuf(dur), r = rng.sub('jazz'), root = p.root;
  // brushed snare swishes
  for (const [at, pan] of [[0.02, -0.2], [0.24, 0.15], [0.46, -0.1], [0.68, 0.2], [1.0, -0.15]]) {
    const rr = r.sub(`br${at}`);
    const m = burst(0.22, rr, { type: 'bp', f: rr.range(3200, 4800), q: 0.7, attack: 0.03, tau: 0.07, gain: 0.22 });
    addMono(b, m, at, 1, pan);
  }
  // walking upright bass
  for (const [at, off, len, pan] of [[0.02, -12, 0.42, 0], [0.34, -9, 0.42, 0.05], [0.58, -7, 0.42, 0], [0.9, -5, 0.42, 0.05]]) {
    const f = note(off, root), rr = r.sub(`b${at}`);
    addMono(b, pluck(f, len, { decay: 0.996, damp: 0.6, bright: 0.22, pick: 0.12, gain: 0.55, rng: rr }), at, 1, pan);
    addMono(b, noteMono(f, len, { wave: 'sine', attack: 0.01, decay: 0.15, sustain: 0.4, release: 0.1, gain: 0.22 }), at, 1, pan);
  }
  // electric-piano FM chord (add9)
  for (const [off, pan, g] of [[12, -0.35, 0.16], [16, 0.3, 0.14], [19, -0.1, 0.13], [23, 0.2, 0.12], [26, 0, 0.1]]) {
    const f = note(off, root);
    addMono(b, noteMono(f, 1.5, { wave: 'fm', fmRatio: 2, fmIndex: 1.5, fmDecay: 0.2, attack: 0.008, decay: 0.55, sustain: 0.26, release: 0.5, gain: g, vibrato: 0.002, gain: g }), 0.04, 1, pan);
    addMono(b, noteMono(f, 0.9, { wave: 'fm', fmRatio: 7, fmIndex: 1.2, fmDecay: 0.08, attack: 0.004, decay: 0.2, sustain: 0.1, release: 0.3, gain: g * 0.35 }), 0.04, 1, -pan);
  }
  addMono(b, noteMono(note(0, root), 1.3, { wave: 'fm', fmRatio: 2, fmIndex: 1.2, fmDecay: 0.2, attack: 0.008, decay: 0.5, sustain: 0.25, release: 0.5, gain: 0.15 }), 0.04, 1, 0);
  // muted trumpet pickup and fall
  [[19, 0.12, 0.15], [18, 0.28, 0.15], [19, 0.44, 0.22], [16, 0.68, 0.5]].forEach(([off, at, len], i) => {
    const f = note(off, root);
    const m = noteMono(f, len, { wave: 'saw', attack: 0.015, decay: 0.1, sustain: 0.75, release: 0.08, vibrato: 0.011, vibratoRate: 5.6, vibratoDelay: 0.12, glideFrom: i === 3 ? f * 1.05 : 0, glideTime: 0.2, lp: 1900, lpQ: 1.2, gain: 0.3 });
    bq(m, 'peak', 1350, 1.6, 5);
    for (let j = 0; j < m.length && i === 3; j++) { const t = j / SR; m[j] *= 1 - 0.35 * t / len; }
    addMono(b, m, at, 1, 0.18);
  });
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.4, mix: 0.2, tail: 0.45 });
  return { l: rv.l, r: rv.r };
};

const gMusicSadTrombone = (p, rng, seed) => {
  const dur = 2.6, b = stereoBuf(dur), r = rng.sub('trombone'), root = p.root;
  const notes = [[0, 0.03, 0.27], [-1, 0.34, 0.27], [-2, 0.65, 0.27], [-3, 0.97, 1.3]];
  notes.forEach(([off, at, len], i) => {
    const last = i === 3, f = note(off, root);
    const raw = new Float32Array(sec(len + 0.06));
    const a = noteMono(f, len + 0.06, { wave: 'saw', attack: 0.035, decay: 0.12, sustain: 0.82, release: last ? 0.16 : 0.07, vibrato: last ? 0.016 : 0.004, vibratoRate: 5.4, vibratoDelay: 0.22, glideFrom: last ? f * 1.04 : 0, glideTime: 0.16, gain: 0.6 });
    const s = noteMono(f * 0.5, len + 0.06, { wave: 'tri', attack: 0.04, decay: 0.12, sustain: 0.75, release: last ? 0.16 : 0.07, vibrato: last ? 0.01 : 0.003, vibratoRate: 5.4, vibratoDelay: 0.22, gain: 0.3 });
    for (let j = 0; j < raw.length; j++) raw[j] = a[j] + s[j];
    // "wah": time-varying low-pass with brass formant
    const wah = sweepLP(raw, (x) => { const c = 240 + 1650 * Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.02)), 0.75); return 1 - Math.exp(-TAU * c / SR); });
    for (let j = 0; j < wah.length; j++) wah[j] = wah[j] * 0.78 + raw[j] * 0.22;
    bq(wah, 'peak', 1050, 1.4, 4);
    addMono(b, wah, at, 0.62, 0.04);
    void r;
  });
  const rv = withReverb(b.l, b.r, { room: 0.5, damp: 0.45, mix: 0.18, tail: 0.3 });
  return { l: rv.l, r: rv.r };
};

const gMusicFanfareShort = (p, rng, seed) => {
  const dur = 2.2, b = stereoBuf(dur), r = rng.sub('fanfare'), root = p.root, k = p.brightness;
  for (const [at, off, len, g] of [[0.02, 7, 0.11, 0.22], [0.15, 7, 0.11, 0.24], [0.28, 7, 0.13, 0.26], [0.44, 12, 0.17, 0.3], [0.64, 16, 0.17, 0.32], [0.84, 19, 1.0, 0.34]]) {
    addBrass(b, root + off, at, len, { gain: g, pan: -0.1, lp: 2600 + 1400 * k, vibrato: len > 0.5 ? 0.007 : 0.002 });
    addMono(b, bellMono(Math.min(len + 0.25, 1.1), note(off + 12, root), { ratios: [1, 2.76, 5.4], amps: [1, 0.35 * k, 0.14 * k], taus: [0.35, 0.16, 0.08], strike: 0.1, rng: r.sub(`b${off}`), gain: 0.14 }), at + 0.004, 1, 0.2);
  }
  for (const [off, pan, g] of [[-12, 0, 0.22], [0, -0.3, 0.16], [4, 0.3, 0.14], [7, -0.15, 0.15], [12, 0.15, 0.17]]) {
    addBrass(b, root + off, 0.84, 1.02, { gain: g, pan, lp: 2800 + 900 * k, vibrato: 0.005 });
  }
  addMono(b, thumpMono(0.7, { f0: 110, f1: 68, dropTau: 0.05, tau: 0.24, gain: 0.6 }), 0.84);
  addMono(b, thumpMono(0.4, { f0: 105, f1: 70, tau: 0.14, gain: 0.35 }), 0.02);
  // snare roll into the final chord
  let t = 0.5, gap = 0.055;
  while (t < 0.82) { const i = Math.round(t * 1000); addMono(b, burst(0.06, r.sub(`rl${i}`), { type: 'bp', f: 2100, q: 0.7, tau: 0.018, gain: 0.22 + (t - 0.5) * 0.5 }), t, 0.5, 0.05); gap = Math.max(0.026, gap * 0.9); t += gap; }
  addMono(b, crashMono(r.sub('cr'), { dur: 1.3, tau: 0.4, f: 5800, gain: 0.5 }), 0.84, 1, 0.08);
  const rv = withReverb(b.l, b.r, { room: 0.55, damp: 0.35, mix: 0.2, tail: 0.35 });
  return { l: rv.l, r: rv.r };
};

const gMusicRomanticSwell = (p, rng, seed) => {
  const dur = 5.0, b = stereoBuf(4.0), r = rng.sub('romantic'), root = p.root;
  const arp = [[0, 12], [1, 16], [2, 19], [3, 23], [4, 28], [5, 31], [6, 35]];
  for (const [i, off] of arp) {
    addMono(b, pluck(note(off, root), 1.8, { decay: 0.996, damp: 0.36, bright: 0.55, pick: 0.15, gain: 0.36, rng: r.sub(`h${i}`) }), 0.05 + i * 0.085, 1, -0.5 + i * 0.16);
  }
  for (const [i, off] of [[0, 24], [1, 28], [2, 31], [3, 35]]) {
    addMono(b, pluck(note(off, root), 1.6, { decay: 0.996, damp: 0.4, bright: 0.5, pick: 0.15, gain: 0.2, rng: r.sub(`h2${i}`) }), 0.85 + i * 0.1, 1, 0.4 - i * 0.18);
  }
  for (const [off, pan, g] of [[12, -0.4, 0.09], [16, 0.4, 0.085], [19, -0.2, 0.085], [23, 0.2, 0.08], [28, 0, 0.055]]) {
    addNote(b, note(off, root), 0.35, 3.1, { wave: 'saw', attack: 1.0, decay: 1.2, sustain: 0.78, release: 1.3, detune: 6, stereo: 0.05, lp: 1550, lpQ: 0.7, gain: g, pan });
    addNote(b, note(off + 12, root), 0.6, 2.8, { wave: 'tri', attack: 0.9, decay: 1.2, sustain: 0.7, release: 1.2, gain: g * 0.4, pan: -pan });
  }
  for (const [at, off] of [[1.45, 36], [2.0, 40]]) addMono(b, bellMono(1.3, note(off, root), { ratios: [1, 2.76, 5.4], amps: [1, 0.3, 0.12], taus: [0.6, 0.3, 0.14], strike: 0.08, rng: r.sub(`b${at}`), gain: 0.1 }), at, 1, at === 1.45 ? -0.25 : 0.25);
  const rv = withReverb(b.l, b.r, { room: 0.7, damp: 0.35, mix: 0.27, tail: 1.25 });
  return { l: Float32Array.from(rv.l.subarray(0, sec(dur))), r: Float32Array.from(rv.r.subarray(0, sec(dur))) };
};

const gMusicMysteryPizzicato = (p, rng, seed) => {
  const tempo = p.tempo, beat = 60 / tempo, e = beat / 2, total = 16 * beat, extra = 0.7, b = stereoBuf(total + extra), r = rng.sub('mystery'), root = p.root;
  const barRoots = [0, 0, 5, 7], pat = [0, null, 0, 3, null, 0, 5, 3];
  for (let bar = 0; bar < 4; bar++) {
    const br = barRoots[bar];
    for (let i = 0; i < 8; i++) {
      const off = pat[i]; if (off === null) continue;
      const at = bar * 4 * beat + i * e, f = note(br + off + 12, root);
      addMono(b, pluck(f, 0.5, { decay: 0.986, damp: 0.42, bright: 0.4, pick: 0.15, gain: i === 0 ? 0.62 : 0.5, rng: r.sub(`p${bar}_${i}`) }), at, 1, i % 2 ? 0.28 : -0.2);
    }
    for (const beatPos of [0, 2]) {
      const f = note(br - 12, root), len = 0.24;
      addMono(b, noteMono(f, len, { wave: 'saw', attack: 0.012, decay: 0.09, sustain: 0.45, release: 0.06, lp: 540, lpQ: 1.3, gain: 0.42 }), bar * 4 * beat + beatPos * beat, 1, 0);
      addMono(b, noteMono(f, len, { wave: 'tri', attack: 0.012, decay: 0.09, sustain: 0.5, release: 0.06, gain: 0.3 }), bar * 4 * beat + beatPos * beat, 1, 0);
    }
    for (const beatPos of [1, 3]) addMono(b, modalMono(0.07, [[1240, 0.6, 0.012], [2050, 0.3, 0.007]], { gain: 0.16 }), bar * 4 * beat + beatPos * beat, 1, 0.35);
    if (bar % 2 === 1) addMono(b, bellMono(0.9, 3600, { ratios: [1, 2.32, 4.25], amps: [1, 0.3, 0.14], taus: [0.4, 0.2, 0.1], strike: 0.08, gain: 0.07 }), bar * 4 * beat + 3 * beat, 1, -0.4);
  }
  const drone = noteMono(note(-12, root), total + extra, { wave: 'sine', attack: 0.8, release: 0.8, gain: 0.14 });
  addMono(b, drone, 0, 1, 0);
  return wrapAdd(b, total);
};

const partD2a = [
  { id: 'music_rock_1994_theme', category: 'music', duration: 7.68, durationFrom: p => 16 * 60 / p.tempo, loop: true, seed: 4006, peak: 0.9, description: 'Seamless rock-ish 1994 station theme: driving distorted power chords, bass, live drums and a pentatonic lead riff.', tags: ['music', 'rock', 'theme', 'station', '1994', 'loop'], parameters: { tempo: P.num(125, 100, 150, 'Tempo in BPM', 1), root: P.int(52, 45, 57, 'Tonic MIDI note (52=E3)'), distortion: P.num(1, 0.3, 1.3, 'Guitar distortion drive', 0.05) }, render: gMusicRock1994Theme },
  { id: 'music_jazz_sting', category: 'music', duration: 2.6, seed: 4007, peak: 0.82, description: 'Late-night talk-show jazz sting: brushed snare, walking bass, FM electric piano and muted trumpet fall.', tags: ['music', 'jazz', 'sting', 'talkshow', 'cool'], parameters: { root: P.int(55, 48, 60, 'Tonic MIDI note') }, render: gMusicJazzSting },
  { id: 'music_sad_trombone', category: 'music', duration: 2.6, seed: 4008, peak: 0.84, description: 'Classic “wah wah wah waaah” descending sad trombone.', tags: ['music', 'trombone', 'sad', 'comedy', 'fail'], parameters: { root: P.int(62, 55, 67, 'Starting MIDI note') }, render: gMusicSadTrombone },
  { id: 'music_fanfare_short', category: 'music', duration: 2.2, seed: 4009, peak: 0.86, description: 'Short brass fanfare with pickup triplets, snare roll, held major chord and cymbal.', tags: ['music', 'fanfare', 'brass', 'win', 'triumph'], parameters: { root: P.int(60, 53, 65, 'Tonic MIDI note'), brightness: P.num(1, 0.5, 1.5, 'Brass brightness', 0.05) }, render: gMusicFanfareShort },
  { id: 'music_romantic_swell', category: 'music', duration: 5.0, seed: 4010, peak: 0.8, description: 'Harp arpeggios over a swelling warm string pad with soft bells.', tags: ['music', 'romantic', 'harp', 'pad', 'swell'], parameters: { root: P.int(53, 46, 58, 'Tonic MIDI note') }, render: gMusicRomanticSwell },
  { id: 'music_mystery_pizzicato', category: 'music', duration: 9.23, durationFrom: p => 16 * 60 / p.tempo, loop: true, seed: 4011, peak: 0.8, description: 'Seamless sneaky pizzicato mystery loop with tiptoe plucks, staccato bass, woodblock and triangle.', tags: ['music', 'mystery', 'pizzicato', 'sneaky', 'loop'], parameters: { tempo: P.num(104, 80, 130, 'Tempo in BPM', 1), root: P.int(50, 43, 57, 'Tonic MIDI note') }, render: gMusicMysteryPizzicato },
];
// ===========================================================================
// PART D3 — fades, risers and transitions; final recipe registry
// ===========================================================================

function riserCore(p, rng, seconds, { layers = 1, tone = 1 } = {}) {
  const n = sec(seconds), b = stereoBuf(seconds), r = rng.sub('riser');
  for (const [side, name, delay] of [['l', 'L', 0], ['r', 'R', 0.012]]) {
    const rr = r.sub(name), w = white(n, rr);
    const sw = sweepBP(w, 2.0, (x) => 240 + 4600 * tone * Math.pow(x, 2.2), 1);
    const dst = b[side];
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, i / SR - delay), x = Math.min(1, t / seconds);
      const env = Math.pow(x, 2.3) * (x > 0.985 ? (1 - x) / 0.015 : 1);
      dst[i] += sw[i] * env * 0.95;
    }
  }
  // pitched rise with accelerating tremolo
  const m = new Float32Array(n);
  let ph = 0, trem = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, x = t / seconds;
    const f = (120 + 620 * x * x) * tone;
    ph += TAU * f / SR;
    const rate = 5 + 24 * x * x;
    trem += rate / SR;
    const tr = 0.62 + 0.38 * Math.sin(TAU * trem);
    const env = Math.pow(x, 2.0) * (x > 0.985 ? Math.max(0, (1 - x) / 0.015) : 1);
    m[i] = (Math.sin(ph) * 0.6 + 0.35 * Math.sin(2 * ph) + 0.2 * Math.sin(0.5 * ph)) * tr * env * 0.42;
  }
  addMono(b, m, 0, 1, 0);
  // sub swell
  addMono(b, thumpMono(seconds, { f0: 46, f1: 68, dropTau: -seconds, tau: seconds * 3, attack: seconds * 0.6, gain: 0.2 }), 0, 1, 0);
  if (layers > 1) {
    // accelerating roll ticks and high shimmer
    let t = seconds * 0.5, gap = 0.12;
    while (t < seconds - 0.03) {
      const i = Math.round(t * 1000);
      addMono(b, burst(0.06, r.sub(`tick${i}`), { type: 'bp', f: 2100, q: 0.7, tau: 0.016, gain: 0.2 + 0.35 * (t / seconds) }), t, 0.6, Math.sin(i) * 0.3);
      gap = Math.max(0.025, gap * 0.9); t += gap;
    }
    const n2 = n, sz = white(n2, r.sub('shi')), hp = new BQ('hp', 6000, 0.7);
    for (let i = 0; i < n2; i++) { const x = i / n2; sz[i] = hp.step(sz[i]) * Math.pow(x, 3) * 0.26; }
    addMono(b, sz, 0, 1, 0.2);
  }
  return b;
}

const gRiserShort = (p, rng) => riserCore(p, rng, 1.6, { layers: 1, tone: p.tone });
const gRiserLong = (p, rng) => riserCore(p, rng, 4.0, { layers: 2, tone: p.tone });

const gReverseSwell = (p, rng, seed) => {
  const dur = 1.5, n = sec(dur), b = stereoBuf(dur), r = rng.sub('rev'), tone = p.tone, end = 1.42;
  for (const [side, name] of [['l', 'L'], ['r', 'R']]) {
    const rr = r.sub(name), w = white(n, rr), hp = new BQ('hp', 1600, 0.7), bp = new BQ('bp', 3600 * tone, 0.7), dst = b[side];
    const partials = [2200, 3170, 3890, 4750, 5830, 7120].map((f, i) => ({ f: f * tone * (1 + (i % 2 ? 0.012 : -0.008)), ph: rr() * TAU }));
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = Math.min(1, t / end), env = Math.pow(x, 3.2) * (t > end ? Math.max(0, 1 - (t - end) / 0.03) : 1);
      let part = 0; for (const q of partials) part += Math.sin(TAU * q.f * t + q.ph) / 6;
      dst[i] += (hp.step(w[i]) * 0.5 + bp.step(w[i]) * 0.65 + part * 0.55) * env * 0.8;
    }
  }
  return b;
};

const gWhooshFast = (p, rng, seed) => {
  const dur = 0.6, n = sec(dur), b = stereoBuf(dur), k = p.tone;
  for (const side of ['l', 'r']) {
    const rr = rng.sub(side), sw = sweepBP(white(n, rr), 1.8, (x) => { const s = Math.sin(Math.PI * Math.pow(x, 0.85)); return 500 + (2900 * k) * Math.pow(s, 1.5); }, 1);
    for (let i = 0; i < n; i++) {
      const x = i / n, env = Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.04)), 1.6);
      const pan = x * 1.5 - 0.75, gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
      const v = sw[i] * env * 0.95;
      if (side === 'l') b.l[i] += v * gl; else b.r[i] += v * gr;
    }
  }
  return b;
};

const gWhooshSlow = (p, rng, seed) => {
  const dur = 1.5, n = sec(dur), b = stereoBuf(dur), k = p.tone;
  for (const side of ['l', 'r']) {
    const rr = rng.sub(side), w = white(n, rr);
    const sw = sweepBP(w, 1.5, (x) => { const s = Math.sin(Math.PI * Math.pow(x, 0.9)); return 260 + (2000 * k) * Math.pow(s, 1.4); }, 1);
    const air = sweepBP(w, 1.1, (x) => 1200 + 1800 * Math.sin(Math.PI * x), 1);
    for (let i = 0; i < n; i++) {
      const x = i / n, env = Math.pow(Math.sin(Math.PI * Math.min(1, x * 1.02)), 1.4);
      const pan = 0.7 - x * 1.4, gl = pan > 0 ? 1 - pan : 1, gr = pan < 0 ? 1 + pan : 1;
      const v = (sw[i] * 0.9 + air[i] * 0.3) * env;
      if (side === 'l') b.l[i] += v * gl; else b.r[i] += v * gr;
    }
  }
  return b;
};

const gSubDrop = (p, rng, seed) => {
  const dur = 1.8, n = sec(dur), b = stereoBuf(dur), k = p.pitch, r = rng.sub('sub');
  addMono(b, thumpMono(1.5, { f0: 118 * k, f1: 27 * k, dropTau: 0.32, tau: 0.55, attack: 0.008, gain: 1.0 }), 0.01);
  const m = new Float32Array(n);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = (27 * k) * (1 + 0.03 * Math.sin(TAU * 4 * t));
    ph += TAU * f / SR;
    const env = smooth(Math.min(1, t / 0.12)) * Math.exp(-Math.max(0, t - 0.5) / 0.7);
    m[i] = (Math.sin(ph) + 0.3 * Math.sin(2 * ph)) * env * 0.42;
  }
  addMono(b, m, 0, 1, 0);
  const nL = brown(n, r.sub('rL')), nR = brown(n, r.sub('rR')), lpL = new BQ('lp', 140, 0.7), lpR = new BQ('lp', 140, 0.7);
  for (let i = 0; i < n; i++) { const t = i / SR, env = smooth(Math.min(1, t / 0.03)) * Math.exp(-t / 0.45); b.l[i] += lpL.step(nL[i] * 2.4) * env * 0.85; b.r[i] += lpR.step(nR[i] * 2.4) * env * 0.85; }
  softClip(b.l, 1.3); softClip(b.r, 1.3);
  return b;
};

const partD3 = [
  { id: 'riser_short', category: 'transitions', duration: 1.6, seed: 4101, peak: 0.86, description: 'Short cinematic riser: swept noise, rising tone and sub swell ending on a cut.', tags: ['transition', 'riser', 'build', 'fade', 'sting'], parameters: { tone: P.num(1, 0.7, 1.4, 'Riser brightness', 0.05) }, render: gRiserShort },
  { id: 'riser_long', category: 'transitions', duration: 4.0, seed: 4102, peak: 0.88, description: 'Long cinematic riser with accelerating roll ticks, shimmer, swept noise and rising tone.', tags: ['transition', 'riser', 'build', 'long', 'trailer'], parameters: { tone: P.num(1, 0.7, 1.4, 'Riser brightness', 0.05) }, render: gRiserLong },
  { id: 'reverse_swell', category: 'transitions', duration: 1.5, seed: 4103, peak: 0.82, description: 'Reversed-cymbal style swell building to a sharp cut for reveals.', tags: ['transition', 'swell', 'reverse', 'reveal'], parameters: { tone: P.num(1, 0.7, 1.4, 'Shimmer brightness', 0.05) }, render: gReverseSwell },
  { id: 'whoosh_fast', category: 'transitions', duration: 0.6, seed: 4104, peak: 0.82, description: 'Quick L-to-R stereo whoosh for fast cuts.', tags: ['transition', 'whoosh', 'fast', 'cut', 'pan'], parameters: { tone: P.num(1, 0.7, 1.4, 'Whoosh brightness', 0.05) }, render: gWhooshFast },
  { id: 'whoosh_slow', category: 'transitions', duration: 1.5, seed: 4105, peak: 0.8, description: 'Slow R-to-L airy stereo whoosh for scene changes.', tags: ['transition', 'whoosh', 'slow', 'scene', 'pan'], parameters: { tone: P.num(1, 0.7, 1.4, 'Whoosh brightness', 0.05) }, render: gWhooshSlow },
  { id: 'sub_drop', category: 'transitions', duration: 1.8, seed: 4106, peak: 0.92, description: 'Descending sub-bass drop with rumble tail.', tags: ['transition', 'sub', 'drop', 'bass', 'impact'], parameters: { pitch: P.num(1, 0.7, 1.3, 'Pitch multiplier', 0.01) }, render: gSubDrop },
];

// ===========================================================================
// PART E — aboard a submarine
// ===========================================================================

const gHullHum = (p, rng) => {
  const total = 8, extra = 0.5, n = sec(total + extra), b = stereoBuf(total + extra);
  bedNoise(b, n, rng.sub('air'), { lp: 420, gain: 0.3 });
  bedNoise(b, n, rng.sub('sea'), { lp: 120, gain: 0.5, mod: t => 0.8 + 0.2 * Math.sin(TAU * t / 4) });
  for (let i = 0; i < n; i++) {
    const t = i / SR, hum = (Math.sin(TAU * 50 * t) * 0.5 + Math.sin(TAU * 100 * t) * 0.3 + Math.sin(TAU * 149.5 * t) * 0.12) * 0.16;
    b.l[i] += hum; b.r[i] += hum;
  }
  return wrapTail(b, total);
};

const gSonarPing = (p, rng) => {
  const dur = 3, n = sec(dur), b = stereoBuf(dur);
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = 1040 * p.pitch * (1 - 0.012 * Math.min(1, t / 0.6));
    const v = (Math.sin(TAU * f * t) + 0.18 * Math.sin(TAU * f * 2.01 * t)) * smooth(t / 0.006) * (0.75 * Math.exp(-t / 0.16) + 0.25 * Math.exp(-t / 0.7));
    b.l[i] = b.r[i] = v * 0.6;
  }
  addMono(b, noteMono(1034 * p.pitch, 0.8, { attack: 0.03, release: 0.4, gain: 0.05 }), 0.55, 1, 0.4);
  const rv = withReverb(b.l, b.r, { room: 0.92, damp: 0.25, mix: 0.42, tail: 0 });
  return { l: rv.l.subarray(0, n), r: rv.r.subarray(0, n) };
};

const gKlaxon = () => {
  const total = 2.4, n = sec(total), b = stereoBuf(total);
  let ph = 0; const lp = new BQ('lp', 1700, 0.9), hp = new BQ('hp', 190, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR, on = t < 1.35;
    const f = 300 + 190 * smooth(Math.min(1, t / 0.55));
    ph += f / SR;
    const saw = 2 * (ph % 1) - 1, sq = (ph % 1) < 0.42 ? 1 : -1;
    const env = on ? smooth(t / 0.04) * (1 - smooth((t - 1.2) / 0.15)) : 0;
    const v = hp.step(lp.step((saw * 0.5 + sq * 0.5) * (0.82 + 0.18 * Math.sin(TAU * 38 * t)))) * env * 0.6;
    b.l[i] = v; b.r[i] = v;
  }
  return b;
};

const gSparklerFizzle = (p, rng) => {
  const dur = 3.6, n = sec(dur), b = stereoBuf(dur), r = rng.sub('crackle'), w = white(n, rng.sub('w'));
  const hp = new BQ('hp', 4200, 0.7);
  for (let i = 0; i < n; i++) {
    const t = i / SR, gasp = t < 1.5 ? 1 : t < 2.6 ? 0.45 * Math.max(0, Math.sin(TAU * 2.3 * t)) : 0;
    const v = hp.step(w[i]) * smooth(t / 0.05) * gasp * (1 - 0.5 * t / dur) * 0.4;
    b.l[i] = v; b.r[i] = v;
  }
  for (let c = 0; c < 46; c++) {
    const at = 1.9 * Math.pow(r(), 1.3);
    addMono(b, burst(0.03, r.sub(`c${c}`), { type: 'hp', f: r.range(2500, 6000), tau: 0.004, gain: r.range(0.2, 0.7) }), at, 1, r.range(-0.6, 0.6));
  }
  addMono(b, burst(0.5, rng.sub('damp'), { type: 'bp', f: 700, q: 1.2, attack: 0.02, tau: 0.13, gain: 0.8 }), 2.7);
  addMono(b, burst(0.12, rng.sub('drip'), { type: 'bp', f: 1500, q: 6, attack: 0.002, tau: 0.025, gain: 0.7 }), 3.25);
  return b;
};

const gFuseBurn = (p, rng) => {
  const total = 3, extra = 0.4, n = sec(total + extra), b = stereoBuf(total + extra), r = rng.sub('spit');
  bedNoise(b, n, rng.sub('hiss'), { lp: 0, hp: 3600, whiteAmt: 1, pinkAmt: 0, gain: 0.2, mod: t => 0.7 + 0.3 * Math.sin(TAU * 11 * t) * Math.sin(TAU * 3.7 * t) });
  for (let c = 0; c < 40; c++) addMono(b, burst(0.025, r.sub(`c${c}`), { type: 'hp', f: r.range(2200, 5200), tau: 0.004, gain: r.range(0.15, 0.5) }), r.range(0, total + 0.3), 1, r.range(-0.4, 0.4));
  return wrapTail(b, total);
};

const gWaterBlast = (p, rng) => {
  const dur = 4, n = sec(dur), b = stereoBuf(dur), k = p.force;
  addMono(b, thumpMono(1.2, { f0: 95, f1: 30, dropTau: 0.1, tau: 0.35, gain: 1.1 * k }), 0);
  const env = t => smooth(t / 0.03) * (0.55 + 0.45 * Math.exp(-t / 0.7)) * (1 - smooth((t - 2.6) / 1.35));
  bedNoise(b, n, rng.sub('roar'), { lp: 1300, gain: 0.9 * k, mod: env });
  bedNoise(b, n, rng.sub('spray'), { lp: 0, hp: 2200, whiteAmt: 0.8, pinkAmt: 0.3, gain: 0.4 * k, mod: env });
  bedNoise(b, n, rng.sub('deep'), { lp: 160, gain: 0.9 * k, mod: env });
  softClip(b.l, 1.1); softClip(b.r, 1.1);
  return b;
};

const gWaterSlosh = (p, rng) => {
  const total = 8, extra = 0.6, n = sec(total + extra), b = stereoBuf(total + extra), r = rng.sub('lap');
  bedNoise(b, n, rng.sub('body'), { lp: 620, gain: 0.55, mod: t => 0.45 + 0.4 * Math.sin(TAU * t / 2.667) + 0.15 * Math.sin(TAU * t / 1.6) });
  bedNoise(b, n, rng.sub('top'), { lp: 2600, hp: 700, whiteAmt: 0.4, gain: 0.16, mod: t => Math.max(0, Math.sin(TAU * t / 2.667 + 1)) });
  for (let c = 0; c < 22; c++) {
    const f = r.range(420, 1300), at = r.range(0, total);
    addMono(b, burst(0.16, r.sub(`d${c}`), { type: 'bp', f, q: 7, attack: 0.006, tau: 0.03, gain: r.range(0.2, 0.6) }), at, 1, r.range(-0.8, 0.8));
  }
  return wrapTail(b, total);
};

const gSplash = (p, rng) => {
  const dur = 1.6, b = stereoBuf(dur), r = rng.sub('drops');
  addMono(b, burst(0.9, rng.sub('a'), { type: 'lp', f: 1500, q: 0.6, attack: 0.008, tau: 0.16, gain: 1.4 * p.size }), 0);
  addMono(b, burst(1.1, rng.sub('b'), { type: 'hp', f: 2400, q: 0.6, attack: 0.03, tau: 0.22, gain: 0.45 * p.size }), 0.04);
  for (let c = 0; c < 18; c++) addMono(b, burst(0.12, r.sub(`d${c}`), { type: 'bp', f: r.range(600, 2000), q: 8, attack: 0.003, tau: 0.02, gain: r.range(0.2, 0.7) }), r.range(0.15, 1.35), 1, r.range(-0.7, 0.7));
  return b;
};

const gRadioSquelch = (p, rng) => {
  const dur = 0.9, n = sec(dur), b = stereoBuf(dur), w = white(n, rng.sub('w')), bp = new BQ('bp', 1900, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / SR, env = t < 0.22 ? 1 : t < 0.62 ? 0.16 : t < 0.8 ? 0.9 : 0;
    const v = bp.step(w[i]) * env * 0.7 + (t < 0.05 ? Math.sin(TAU * 1350 * t) * 0.3 : 0);
    b.l[i] = v; b.r[i] = v;
  }
  return b;
};

const gHullGroan = (p, rng) => {
  const dur = 3.4, n = sec(dur), b = stereoBuf(dur), w = brown(n, rng.sub('w'));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = 118 - 34 * smooth(t / 2.4) + 9 * Math.sin(TAU * 1.3 * t) + 5 * Math.sin(TAU * 4.7 * t);
    ph += TAU * f / SR;
    const env = smooth(t / 0.5) * (1 - smooth((t - 1.9) / 1.4)), grit = 0.6 + 0.4 * Math.sin(TAU * 23 * t + 3 * Math.sin(TAU * 2.1 * t));
    const v = (Math.sin(ph) + 0.6 * Math.sin(2.37 * ph) * grit + 0.35 * Math.sin(4.1 * ph) * grit + w[i] * 0.6) * env * 0.4;
    b.l[i] = v; b.r[i] = v;
  }
  const rv = withReverb(b.l, b.r, { room: 0.88, damp: 0.5, mix: 0.35, tail: 0 });
  return { l: rv.l.subarray(0, n), r: rv.r.subarray(0, n) };
};

const gGooseHonk = (p, rng) => {
  const dur = 1.5, n = sec(dur), b = stereoBuf(dur), w = white(n, rng.sub('w'));
  const f1 = new BQ('bp', 950 / Math.sqrt(p.size), 3.2), f2 = new BQ('bp', 1900 / Math.sqrt(p.size), 4), lp = new BQ('lp', 260, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, u = t < 0.42 ? t / 0.36 : (t - 0.46) / 0.62;
    const on = u >= 0 && u <= 1 ? smooth(u / 0.08) * (1 - smooth((u - 0.7) / 0.3)) : 0;
    const f = (t < 0.42 ? 330 : 430) / p.size * (1 + 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)))) * (1 + 0.02 * Math.sin(TAU * 31 * t));
    ph += f / SR;
    const reed = ((ph % 1) < 0.24 ? 1 : -0.32) + w[i] * 0.12;
    const v = (f1.step(reed) * 1.1 + f2.step(reed) * 0.7 + lp.step(reed) * 0.5 * p.size) * on * 0.7;
    b.l[i] = v; b.r[i] = v;
  }
  const rv = withReverb(b.l, b.r, { room: 0.8, damp: 0.45, mix: 0.28, tail: 0 });
  return { l: rv.l.subarray(0, n), r: rv.r.subarray(0, n) };
};

const gWhistleBlow = (p, rng) => {
  const dur = 1.8, n = sec(dur), b = stereoBuf(dur), w = white(n, rng.sub('w')), hp = new BQ('bp', 2700, 1.4);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, sag = p.sag * smooth((t - 0.5) / 1.1);
    const f = 2650 * (1 - 0.42 * sag) * (1 + 0.035 * Math.sin(TAU * (34 - 22 * sag) * t));
    ph += TAU * f / SR;
    const env = smooth(t / 0.02) * (p.sag > 0 ? 1 - smooth((t - 0.6) / 1.1) : 1 - smooth((t - 0.55) / 0.12));
    const v = (Math.sin(ph) * (0.75 + 0.25 * Math.sin(TAU * 34 * t)) * 0.5 + hp.step(w[i]) * (0.16 + 0.5 * sag)) * env;
    b.l[i] = v; b.r[i] = v;
  }
  return b;
};

const gHoldMusic = () => {
  const total = 9.6, b = stereoBuf(total + 0.8), beat = 0.6;
  const chords = [[57, 60, 64, 67], [50, 57, 60, 65], [55, 59, 62, 65], [48, 55, 59, 64]], tune = [76, 0, 74, 72, 0, 74, 72, 69, 71, 0, 72, 74, 71, 0, 67, 0];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  chords.forEach((c, k) => {
    for (const s of [0, 1.5, 3]) for (const m of c) addNote(b, hz(m), k * 4 * beat + s * beat, 0.34, { wave: 'tri', attack: 0.01, decay: 0.2, sustain: 0.3, release: 0.1, gain: 0.07, pan: 0.2 });
    for (const [s, d] of [[0, 0], [1.5, 0], [2, 7], [3.5, 7]]) addNote(b, hz(c[0] - 12 + d), k * 4 * beat + s * beat, 0.4, { wave: 'sine', attack: 0.01, decay: 0.3, sustain: 0.4, release: 0.08, gain: 0.26 });
  });
  tune.forEach((m, i) => { if (m) addNote(b, hz(m), i * beat, 0.52, { wave: 'sine', attack: 0.02, vibrato: 0.006, release: 0.14, gain: 0.2, pan: -0.1 }); });
  // Squeeze it down a telephone line.
  for (const ch of [b.l, b.r]) { const hp = new BQ('hp', 330, 0.7), lp = new BQ('lp', 2900, 0.7); for (let i = 0; i < ch.length; i++) ch[i] = lp.step(hp.step(ch[i])); softClip(ch, 1.4); }
  return wrapAdd(b, total);
};

const gTruckRev = (p, rng) => {
  const dur = 3.2, n = sec(dur), b = stereoBuf(dur), w = brown(n, rng.sub('w')), lp = new BQ('lp', 1500, 0.8), hp = new BQ('hp', 45, 0.7);
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR, rev = t < 0.9 ? smooth(t / 0.35) * (1 - 0.6 * smooth((t - 0.5) / 0.4)) : smooth((t - 0.9) / 0.5) * (1 - 0.75 * smooth((t - 2) / 1.1));
    const f = p.pitch * (38 + 84 * rev); ph += f / SR;
    const c = ph % 1, c2 = (ph * 2.5) % 1, fire = Math.exp(-c * 7) + 0.6 * Math.exp(-c2 * 9) - 0.24;
    const v = hp.step(lp.step(fire * (0.5 + 0.6 * rev) + w[i] * (0.5 + rev) * 0.6)) * smooth(t / 0.03) * (1 - smooth((t - 2.6) / 0.6));
    b.l[i] = v; b.r[i] = v;
  }
  softClip(b.l, 2.2); softClip(b.r, 2.2);
  return b;
};

const gFireworkBurst = (p, rng) => {
  const dur = 2.8, b = stereoBuf(dur), r = rng.sub('crackle');
  addMono(b, thumpMono(0.9, { f0: 120, f1: 38, dropTau: 0.05, tau: 0.22, gain: 1 * p.size }), 0);
  addMono(b, burst(0.5, rng.sub('air'), { type: 'lp', f: 1400, attack: 0.002, tau: 0.09, gain: 0.8 * p.size }), 0);
  for (let c = 0; c < 70; c++) addMono(b, burst(0.03, r.sub(`c${c}`), { type: 'hp', f: r.range(2200, 6500), tau: 0.004, gain: r.range(0.1, 0.4) }), 0.25 + 1.7 * Math.pow(r(), 0.8), 1, r.range(-0.9, 0.9));
  const rv = withReverb(b.l, b.r, { room: 0.85, damp: 0.5, mix: 0.3, tail: 0 }), n = sec(dur);
  return { l: rv.l.subarray(0, n), r: rv.r.subarray(0, n) };
};

const partE = [
  { id: 'sub_hull_hum', category: 'submarine', duration: 8, loop: true, seed: 5101, peak: 0.6, description: 'Seamless submarine interior: hull hum, ventilation and slow sea pressure.', tags: ['submarine', 'ambience', 'hum', 'loop'], parameters: {}, render: gHullHum },
  { id: 'sonar_ping', category: 'submarine', duration: 3, seed: 5102, peak: 0.82, description: 'Active sonar ping with a long wet tail and a faint return.', tags: ['submarine', 'sonar', 'radar', 'ping'], parameters: { pitch: P.num(1, 0.6, 1.5, 'Pitch multiplier', 0.05) }, render: gSonarPing },
  { id: 'klaxon_alarm', category: 'submarine', duration: 2.4, loop: true, seed: 5103, peak: 0.78, description: 'Rising red-alert klaxon with a gap, loops as an alarm.', tags: ['submarine', 'alarm', 'klaxon', 'alert', 'loop'], parameters: {}, render: gKlaxon },
  { id: 'sparkler_fizzle', category: 'submarine', duration: 3.6, seed: 5104, peak: 0.78, description: 'A damp sparkler crackles, gasps twice and dies.', tags: ['firework', 'sparkler', 'fizzle', 'comedy', 'sad'], parameters: {}, render: gSparklerFizzle },
  { id: 'fuse_burn', category: 'submarine', duration: 3, loop: true, seed: 5105, peak: 0.66, description: 'Seamless burning fuse: hiss and spitting sparks.', tags: ['firework', 'fuse', 'hiss', 'loop'], parameters: {}, render: gFuseBurn },
  { id: 'water_blast', category: 'submarine', duration: 4, seed: 5106, peak: 0.92, description: 'High-pressure wall of water bursting into a compartment.', tags: ['water', 'flood', 'burst', 'impact'], parameters: { force: P.num(1, 0.5, 1.5, 'Water force', 0.05) }, render: gWaterBlast },
  { id: 'water_slosh', category: 'submarine', duration: 8, loop: true, seed: 5107, peak: 0.66, description: 'Seamless indoor water sloshing with drips.', tags: ['water', 'slosh', 'flood', 'pool', 'loop'], parameters: {}, render: gWaterSlosh },
  { id: 'water_splash', category: 'submarine', duration: 1.6, seed: 5108, peak: 0.84, description: 'Body splashing into water with falling drops.', tags: ['water', 'splash', 'pool', 'comedy'], parameters: { size: P.num(1, 0.4, 1.5, 'Splash size', 0.05) }, render: gSplash },
  { id: 'radio_squelch', category: 'submarine', duration: 0.9, seed: 5109, peak: 0.7, description: 'Handheld radio key-up and squelch tail.', tags: ['radio', 'squelch', 'intercom', 'static'], parameters: {}, render: gRadioSquelch },
  { id: 'hold_music', category: 'phone', duration: 9.6, loop: true, seed: 5113, peak: 0.6, description: 'Seamless telephone hold music: a small, patient bossa nova.', tags: ['phone', 'hold', 'music', 'office', 'loop'], parameters: {}, render: gHoldMusic },
  { id: 'truck_rev', category: 'vehicles', duration: 3.2, seed: 5114, peak: 0.88, description: 'A very large engine revving twice, monster truck style.', tags: ['truck', 'engine', 'rev', 'rally'], parameters: { pitch: P.num(1, 0.6, 1.6, 'Engine pitch', 0.05) }, render: gTruckRev },
  { id: 'firework_burst', category: 'submarine', duration: 2.8, seed: 5115, peak: 0.88, description: 'A firework shell bursting and crackling.', tags: ['firework', 'burst', 'boom', 'celebration'], parameters: { size: P.num(1, 0.5, 1.5, 'Shell size', 0.05) }, render: gFireworkBurst },
  { id: 'goose_honk', category: 'animals', duration: 1.5, seed: 5111, peak: 0.86, description: 'A two-note goose honk; larger sizes sound alarmingly large.', tags: ['goose', 'animal', 'honk', 'comedy'], parameters: { size: P.num(1, 0.6, 3, 'Goose size', 0.1) }, render: gGooseHonk },
  { id: 'whistle_blow', category: 'submarine', duration: 1.8, seed: 5112, peak: 0.7, description: 'Lifeguard pea whistle, optionally running out of breath.', tags: ['whistle', 'lifeguard', 'pool', 'comedy'], parameters: { sag: P.num(0, 0, 1, 'How sadly it deflates', 0.05) }, render: gWhistleBlow },
  { id: 'hull_groan', category: 'submarine', duration: 3.4, seed: 5110, peak: 0.78, description: 'Pressure hull groaning at depth.', tags: ['submarine', 'metal', 'groan', 'suspense'], parameters: {}, render: gHullGroan },
];

export const recipes = [...partA, ...partB, ...partC1, ...partC2, ...partC3, ...partD1, ...partD2a, ...partD3, ...partE];
