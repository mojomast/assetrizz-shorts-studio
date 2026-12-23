// Shared by the operator preview and the server. All times are in seconds.
const wavPrefix = "data:audio/wav;base64,";
export const maxLineBytes = 1024 * 1024;

export function validateEpisodeAudio(lines) {
  let total = 0;
  for (const { audio } of lines) {
    if (audio === undefined) continue;
    if (typeof audio !== "string" || !audio.startsWith(wavPrefix) ||
        audio.length > wavPrefix.length + Math.ceil(maxLineBytes / 3) * 4) {
      throw new Error("Expected WAV data URI up to 1 MB per line.");
    }
    const encoded = audio.slice(wavPrefix.length);
    let raw;
    try { raw = atob(encoded); } catch { throw new Error("Invalid WAV base64."); }
    if (!raw.startsWith("RIFF") || raw.slice(8, 12) !== "WAVE" || btoa(raw) !== encoded) {
      throw new Error("Only WAV files can be saved.");
    }
    if (raw.length > maxLineBytes) throw new Error("WAV exceeds 1 MB per line.");
    total += raw.length;
    if (total > 4 * maxLineBytes) throw new Error("Audio would exceed 4 MB per episode.");
  }
}

export function audioLine(line) {
  const { text, speaker, duration } = line ?? {};
  if (typeof text !== "string" || !text.trim() || text.length > 500 ||
      !Number.isSafeInteger(speaker) || speaker < 0 || !Number.isFinite(duration) || duration < 0.1 || duration > 60) {
    throw new RangeError("Expected 1–500 characters, nonnegative speaker index and 0.1–60 seconds.");
  }
  return { text: text.trim(), speaker, duration };
}

export function estimateTiming(line) {
  const { text, duration } = audioLine(line);
  const words = [];
  const visemes = [];
  for (const match of text.matchAll(/\S+/gu)) {
    const word = match[0];
    const start = duration * (match.index / text.length);
    const end = duration * ((match.index + word.length) / text.length);
    words.push({ word, start, end });
    const shape = /[ou]/i.test(word) ? "round" : /[ei]/i.test(word) ? "wide" : "open";
    visemes.push({ at: start, shape }, { at: start + (end - start) * 0.8, shape: "closed" });
  }
  return { estimated: true, duration, words, visemes };
}

export function inspectWav(bytes) {
  if (!(bytes instanceof Uint8Array) && !(typeof Buffer !== 'undefined' && Buffer.isBuffer(bytes))) {
    throw new Error('Expected WAV bytes.');
  }
  const wav = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (wav.length < 44) throw new Error('WAV is too short.');
  const tag = (at, n) => String.fromCharCode(...wav.slice(at, at + n));
  if (tag(0, 4) !== 'RIFF' || tag(8, 4) !== 'WAVE') throw new Error('Not a RIFF/WAVE file.');
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const channels = view.getUint16(22, true);
  const sampleRate = view.getUint32(24, true);
  const bits = view.getUint16(34, true);
  const dataBytes = view.getUint32(40, true);
  if (bits !== 16) throw new Error('Only 16-bit PCM WAV is inspected.');
  const samples = Math.floor(Math.min(dataBytes, wav.length - 44) / 2);
  let peak = 0, sum = 0, clipped = 0, silent = 0;
  for (let i = 0; i < samples; i++) {
    const s = view.getInt16(44 + i * 2, true) / 32768;
    const a = Math.abs(s);
    if (a > peak) peak = a;
    if (a >= 0.999) clipped++;
    if (a < 1e-4) silent++;
    sum += s * s;
  }
  const rms = samples ? Math.sqrt(sum / samples) : 0;
  return {
    channels, sampleRate, bits, samples, duration: sampleRate ? samples / (sampleRate * Math.max(1, channels)) : 0,
    peak, peakDb: peak > 0 ? 20 * Math.log10(peak) : -Infinity, rms,
    clipped, silentRatio: samples ? silent / samples : 1, voice: 'disabled',
  };
}

export function verifyExportAudio(bytes, { ceilingDb = -1, requireAudible = true } = {}) {
  const info = inspectWav(bytes);
  const problems = [];
  const ceiling = 10 ** (ceilingDb / 20);
  if (info.peak > ceiling + 1e-4) problems.push(`peak ${info.peak.toFixed(4)} exceeds ${ceilingDb} dBTP ceiling`);
  if (info.clipped) problems.push(`${info.clipped} clipped sample(s)`);
  if (requireAudible && info.peak < 1e-4) problems.push('exported audio is silent');
  return { ok: problems.length === 0, problems, ...info, reviewKind: 'deterministic-audio' };
}

// Deterministic, quiet mono PCM with one softened pulse per word.
export function mockWav(line) {
  const { words, duration } = estimateTiming(line);
  const rate = 16000;
  const samples = Math.round(rate * duration);
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const tag = (at, text) => bytes.set(new TextEncoder().encode(text), at);
  tag(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, samples * 2, true);
  for (const { word, start, end } of words) {
    const hz = (line.speaker ? 330 : 220) + (word.length % 5) * 12;
    const length = Math.min(0.24, (end - start) * 0.8);
    for (let i = Math.ceil(start * rate); i < (start + length) * rate; i++) {
      const t = i / rate - start;
      const envelope = Math.sin(Math.PI * t / length);
      view.setInt16(44 + 2 * i, 3500 * envelope * Math.sin(2 * Math.PI * hz * t), true);
    }
  }
  return bytes;
}
