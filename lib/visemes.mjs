// Deterministic text-to-viseme lip sync for assetrizz's 12 delta visemes.
// Pure functions of (text, time) — no wall clock, no audio required.

export const VISEMES = [
  "blink", "talk_a", "talk_e", "talk_ee", "talk_l", "talk_o",
  "talk_u", "talk_f", "talk_s", "talk_ch", "talk_m", "talk_blink",
];

const DIGRAPHS = [
  ["tch", "talk_ch"], ["ch", "talk_ch"], ["sh", "talk_ch"],
  ["ee", "talk_ee"], ["ea", "talk_ee"], ["oo", "talk_u"], ["oa", "talk_o"],
];

const LETTER = {
  a: "talk_a",
  e: "talk_e",
  i: "talk_ee",
  y: "talk_ee",
  o: "talk_o",
  u: "talk_u",
  w: "talk_u",
  f: "talk_f",
  v: "talk_f",
  l: "talk_l",
  s: "talk_s",
  z: "talk_s",
  j: "talk_ch",
  m: "talk_m",
  b: "talk_m",
  p: "talk_m",
};

export function stripMarkup(text) {
  return String(text || "")
    .replace(/\{\/?[a-z]+(?:=[^}]*)?\}/gi, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

function visemeForToken(tok, next) {
  if (!tok) return null;
  if (tok === "c") {
    const n = (next || "").toLowerCase();
    return "eiy".includes(n) ? "talk_s" : "talk_a";
  }
  if (LETTER[tok]) return LETTER[tok];
  if (/[a-z]/.test(tok)) return "talk_e";
  return null;
}

export function textToVisemeUnits(text) {
  const raw = stripMarkup(text).toLowerCase();
  const units = [];
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (!/[a-z]/.test(ch)) {
      units.push({ viseme: null, weight: /[.,!?;:]/.test(ch) ? 1.4 : 0.7, closed: true });
      i += 1;
      continue;
    }
    let matched = false;
    for (const [g, v] of DIGRAPHS) {
      if (raw.startsWith(g, i)) {
        units.push({ viseme: v, weight: 1.15, closed: false });
        i += g.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const next = raw[i + 1] || "";
    const v = visemeForToken(ch, next);
    const vowel = "aeiouy".includes(ch);
    units.push({ viseme: v, weight: vowel ? 1.25 : 0.85, closed: false });
    i += 1;
  }
  return units;
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dialogueDuration(text, explicit) {
  if (typeof explicit === "number" && explicit > 0) return explicit;
  const n = stripMarkup(text).replace(/\s+/g, " ").trim().length;
  return Math.max(1.2, n / 16) + 0.4;
}

export function buildVisemeTrack(text, duration, lineId = "line") {
  const dur = Math.max(0.2, Number(duration) || dialogueDuration(text));
  const units = textToVisemeUnits(text);
  const totalW = units.reduce((s, u) => s + u.weight, 0) || 1;
  const events = [];
  let t = 0;
  for (const u of units) {
    const slice = (u.weight / totalW) * dur;
    events.push({ t, viseme: u.closed ? null : u.viseme, closed: u.closed });
    t += slice;
  }
  // Merge runs shorter than ~60ms and cap mouth changes near 12/s.
  const merged = [];
  for (const ev of events) {
    const prev = merged[merged.length - 1];
    if (prev && ev.t - prev.t < 0.06) continue;
    if (prev && prev.viseme === ev.viseme && prev.closed === ev.closed) continue;
    merged.push(ev);
  }
  const maxEvents = Math.max(2, Math.ceil(dur * 12));
  const stepped = merged.length <= maxEvents
    ? merged
    : merged.filter((_, i) => i % Math.ceil(merged.length / maxEvents) === 0);

  const rng = mulberry32(hashSeed(lineId));
  const blinks = [];
  let bt = 0.35 + rng() * 0.8;
  while (bt < dur - 0.12) {
    blinks.push(bt);
    bt += 2 + rng() * 3;
  }
  return { duration: dur, events: stepped, blinks, lineId };
}

export function visemeAt(track, localT) {
  if (!track) return "neutral";
  const t = Math.max(0, localT);
  if (t >= track.duration) return "neutral";
  let vis = null;
  for (const ev of track.events) {
    if (ev.t <= t) vis = ev.closed ? null : ev.viseme;
    else break;
  }
  const blinking = track.blinks.some((b) => t >= b && t < b + 0.12);
  if (blinking) return vis ? "talk_blink" : "blink";
  return vis || "neutral";
}

export function idleBlinkAt(time, actorId = "actor", rate = 1) {
  const rng = mulberry32(hashSeed(actorId + ":blink"));
  const phase = rng() * 2.4;
  const period = (2.6 + rng() * 1.8) / Math.max(0.35, Math.min(3, rate || 1));
  const local = ((time + phase) % period + period) % period;
  return local < 0.12 ? "blink" : "neutral";
}
