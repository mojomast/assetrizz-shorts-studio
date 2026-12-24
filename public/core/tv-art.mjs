// ---------------------------------------------------------------------------
// Art-direction runtime (profiles, WCAG contrast, safe areas, cue themes, audit).
// Lives beside the picture layer so editor and viewer module allowlists need no
// new files; lib/art-direction.mjs re-exports this module for Node consumers.
// Coherent art-direction profiles, WCAG contrast utilities and broadcast graphics
// audits. Pure and browser-safe: tv-frame/tv-cues import this module directly.
// Nothing here runs unless a look is selected; legacy output is untouched.

import { overlayPalette } from './overlays/kits.mjs';

const hex2 = value => value.toString(16).padStart(2, '0');

export function parseColor(value) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  let match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
  if (match) {
    const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
    return { r: parseInt(digits.slice(0, 2), 16), g: parseInt(digits.slice(2, 4), 16), b: parseInt(digits.slice(4, 6), 16), a: 1 };
  }
  match = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(text);
  if (match) {
    const channel = v => Math.max(0, Math.min(255, Math.round(Number(v))));
    return { r: channel(match[1]), g: channel(match[2]), b: channel(match[3]), a: match[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(match[4]))) };
  }
  return null;
}

export function toHex(color) {
  const c = typeof color === 'string' ? parseColor(color) : color;
  if (!c) throw new Error(`Invalid colour: ${color}`);
  return '#' + hex2(c.r) + hex2(c.g) + hex2(c.b);
}

export function mixHex(a, b, amount) {
  const ca = parseColor(a), cb = parseColor(b);
  if (!ca || !cb) throw new Error('Invalid colour');
  const t = Math.max(0, Math.min(1, amount));
  const mix = (x, y) => Math.round(x + (y - x) * t);
  return '#' + hex2(mix(ca.r, cb.r)) + hex2(mix(ca.g, cb.g)) + hex2(mix(ca.b, cb.b));
}

// WCAG 2.2 relative luminance / contrast ratio (SC 1.4.3, 1.4.11).
export function relativeLuminance(color) {
  const c = parseColor(color);
  if (!c) throw new Error(`Invalid colour: ${color}`);
  const channel = v => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
}

export function contrastRatio(a, b) {
  const la = relativeLuminance(a), lb = relativeLuminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

// Return a colour close to `preferred` that reaches `min` against `background`.
// Mixing walks toward black or white, whichever direction yields the target with
// less movement; if neither can reach it, the higher-contrast pole wins.
export function ensureContrast(foreground, background, min = 4.5) {
  const fg = parseColor(foreground), bg = parseColor(background);
  if (!fg || !bg) throw new Error('Invalid colour');
  if (contrastRatio(toHex(fg), toHex(bg)) >= min) return toHex(fg);
  const base = toHex(fg), bgHex = toHex(bg);
  let best = null;
  for (const pole of ['#000000', '#ffffff']) {
    let lo = 0, hi = 1, found = null;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      const candidate = mixHex(base, pole, mid);
      if (contrastRatio(candidate, bgHex) >= min) { found = candidate; hi = mid; }
      else lo = mid;
    }
    if (found) {
      const ratio = contrastRatio(found, bgHex);
      if (!best || ratio < best.ratio) best = { color: found, ratio };
    }
  }
  if (best) return best.color;
  return contrastRatio('#ffffff', bgHex) >= contrastRatio('#000000', bgHex) ? '#ffffff' : '#000000';
}

// Choose readable text ink for a background. Preferred ink is kept when it
// passes; otherwise the better of black/white wins (same crossover rule used by
// broadcast lower thirds, made explicit and testable).
export function pickTextColor(background, preferred, min = 4.5) {
  const bg = parseColor(background);
  if (!bg) throw new Error(`Invalid colour: ${background}`);
  const bgHex = toHex(bg);
  if (preferred) {
    try {
      const pref = toHex(preferred);
      if (contrastRatio(pref, bgHex) >= min) return pref;
    } catch { /* fall through to poles */ }
  }
  const white = contrastRatio('#ffffff', bgHex), black = contrastRatio('#000000', bgHex);
  return white >= black ? '#ffffff' : '#000000';
}

export function blendOver(top, bottom, alpha) {
  const t = parseColor(top), b = parseColor(bottom);
  if (!t || !b) throw new Error('Invalid colour');
  const a = Math.max(0, Math.min(1, alpha));
  const mix = (x, y) => Math.round(x * a + y * (1 - a));
  return '#' + hex2(mix(t.r, b.r)) + hex2(mix(t.g, b.g)) + hex2(mix(t.b, b.b));
}

// ---------------------------------------------------------------------------
// Broadcast safe areas at 1280×720 logical pixels.
// EBU R 95: action safe 3.5% per edge, graphics safe 5% per edge.
export const SAFE_AREAS = Object.freeze({
  width: 1280, height: 720,
  action: Object.freeze({ x: 45, y: 25, width: 1190, height: 670 }),
  graphics: Object.freeze({ x: 64, y: 36, width: 1152, height: 648 }),
  masthead: Object.freeze({ x: 0, y: 0, width: 1280, height: 122 }),
  faceZone: Object.freeze({ x: 64, y: 128, width: 1152, height: 300 }),
  caption: Object.freeze({ x: 64, y: 546, width: 1152, height: 138 }),
  cueStrip: Object.freeze({ x: 64, y: 438, width: 1152, height: 102 }),
  scoreLane: Object.freeze({ x: 688, y: 36, width: 252, height: 80 }),
});

// Graphics lanes. One cue shows per lane at once. Copy and plates stay inside
// these rectangles; a `bleed` lane may also paint artwork to the frame edge.
// Side panels and corner cards may share the picture with a face; the strap,
// scoreboard and full lanes never enter the caption area.
export const GRAPHIC_LANES = Object.freeze({
  scoreboard: Object.freeze({ layer: 'scoreboard', x: 688, y: 36, width: 252, height: 80 }),
  strap: Object.freeze({ layer: 'strap', x: 64, y: 438, width: 1152, height: 102 }),
  corner: Object.freeze({ layer: 'corner', x: 860, y: 130, width: 356, height: 160 }),
  side: Object.freeze({ layer: 'side', x: 64, y: 130, width: 386, height: 300 }),
  full: Object.freeze({ layer: 'full', x: 64, y: 36, width: 1152, height: 500, bleed: true }),
});

// The lane each cue template is allowed to paint inside.
export const CUE_LANES = Object.freeze(Object.fromEntries(Object.entries({
  strap: ['bumper', 'explainer', 'ticker', 'credits', 'standby', 'clock', 'chart', 'coming-up', 'location', 'weather', 'countdown', 'lower-third', 'breaking', 'alert'],
  scoreboard: ['scoreboard'],
  corner: ['call-in', 'now-playing', 'rating'],
  side: ['quote', 'fact', 'stat', 'list', 'poll', 'leaderboard', 'message'],
  full: ['title-card', 'chapter', 'versus', 'stinger'],
}).flatMap(([lane, types]) => types.map(type => [type, GRAPHIC_LANES[lane]]))));

// Text boxes per template: width available to each copy field (line width times
// lines) and the nominal bold font size. Shared by the audit so heavy shrinking
// can be reported without pixels.
export const CUE_TEXT_BOXES = Object.freeze({
  scoreboard: [{ field: 'title', width: 141, size: 21, family: 'label', max: 12 }, { field: 'detail', width: 141, size: 21, family: 'label', max: 12 }],
  bumper: [{ field: 'title', width: 633, size: 34, family: 'heading' }, { field: 'detail', width: 633, size: 23, family: 'label' }],
  explainer: [{ field: 'title', width: 990, size: 31, family: 'heading' }, { field: 'detail', width: 990, size: 24, family: 'label' }],
  ticker: [{ field: 'title', width: 218, size: 24, family: 'label' }],
  credits: [{ field: 'title', width: 381, size: 24, family: 'label' }, { field: 'detail', width: 668, size: 34, family: 'heading' }],
  standby: [{ field: 'title', width: 702, size: 30, family: 'heading' }, { field: 'detail', width: 702, size: 22, family: 'label' }],
  clock: [{ field: 'title', width: 476, size: 30, family: 'heading' }, { field: 'detail', width: 476, size: 22, family: 'label' }],
  chart: [{ field: 'title', width: 440, size: 30, family: 'heading' }, { field: 'detail', width: 440, size: 22, family: 'label' }],
  'coming-up': [{ field: 'title', width: 544, size: 33, family: 'heading' }, { field: 'detail', width: 544, size: 23, family: 'label' }],
  location: [{ field: 'title', width: 534, size: 32, family: 'heading' }, { field: 'detail', width: 534, size: 22, family: 'label' }],
  weather: [{ field: 'title', width: 532, size: 32, family: 'heading' }, { field: 'detail', width: 532, size: 23, family: 'label' }],
  countdown: [{ field: 'title', width: 550, size: 32, family: 'heading' }, { field: 'detail', width: 550, size: 22, family: 'label' }],
  'lower-third': [{ field: 'title', width: 760, size: 37, family: 'heading' }, { field: 'detail', width: 720, size: 17, family: 'label' }],
  breaking: [{ field: 'title', width: 850, size: 42, family: 'heading' }, { field: 'detail', width: 850, size: 22, family: 'label' }],
  alert: [{ field: 'title', width: 860, size: 34, family: 'heading' }, { field: 'detail', width: 860, size: 20, family: 'label' }],
  'title-card': [{ field: 'title', width: 2880, size: 104, family: 'heading' }, { field: 'detail', width: 1720, size: 30, family: 'label' }],
  chapter: [{ field: 'title', width: 1990, size: 72, family: 'heading' }, { field: 'detail', width: 1320, size: 27, family: 'label' }],
  versus: [{ field: 'title', width: 1260, size: 72, family: 'heading' }, { field: 'detail', width: 1060, size: 24, family: 'label' }],
  stinger: [{ field: 'title', width: 2020, size: 112, family: 'heading' }, { field: 'detail', width: 1880, size: 30, family: 'label' }],
  quote: [{ field: 'title', width: 350, size: 19, family: 'label' }, { field: 'detail', width: 2300, size: 30, family: 'heading' }],
  fact: [{ field: 'title', width: 700, size: 34, family: 'heading' }, { field: 'detail', width: 2100, size: 22, family: 'label' }],
  stat: [{ field: 'title', width: 700, size: 28, family: 'heading' }, { field: 'detail', width: 1000, size: 18, family: 'label' }],
  list: [{ field: 'title', width: 720, size: 28, family: 'heading' }],
  poll: [{ field: 'title', width: 720, size: 28, family: 'heading' }, { field: 'detail', width: 720, size: 15, family: 'label' }],
  leaderboard: [{ field: 'title', width: 720, size: 28, family: 'heading' }],
  message: [{ field: 'title', width: 560, size: 21, family: 'heading' }, { field: 'detail', width: 1500, size: 20, family: 'label' }],
  'call-in': [{ field: 'title', width: 480, size: 29, family: 'heading' }, { field: 'detail', width: 480, size: 18, family: 'label' }],
  'now-playing': [{ field: 'title', width: 440, size: 27, family: 'heading' }, { field: 'detail', width: 340, size: 18, family: 'label' }],
  rating: [{ field: 'title', width: 480, size: 25, family: 'heading' }, { field: 'detail', width: 480, size: 17, family: 'label' }],
});

function rectInside(inner, outer) {
  return inner.x >= outer.x - 1e-6 && inner.y >= outer.y - 1e-6 &&
    inner.x + inner.width <= outer.x + outer.width + 1e-6 && inner.y + inner.height <= outer.y + outer.height + 1e-6;
}
function rectsIntersect(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
function rectArea(r) { return r.width * r.height; }

// ---------------------------------------------------------------------------
// Art-direction profiles. Each look supplies a palette treatment, grading
// filter, tint, vignette, atmosphere/lighting overlay, typography, broadcast
// graphics tokens and character-grounding preferences.
export const ART_DIRECTIONS = Object.freeze([
  {
    id: 'illustrated-sitcom', name: 'Illustrated Sitcom',
    tagline: 'Warm storybook half-hour comedy',
    description: 'Clean saturated colour, a soft warm key light, cream serif titles and rounded ribbon plaques.',
    worksFor: ['comedy', 'sitcom'],
    grade: { contrast: 1.06, saturate: 1.16, brightness: 1.03, sepia: 0.03, hueRotate: 0, tint: '#ffb066', tintMode: 'soft-light', tintStrength: 0.10 },
    vignette: { strength: 0.26, color: '#1d1026', inner: 0.58, outer: 1.08 },
    lighting: { kind: 'studio-key', color: '#ffe2b0', color2: '#ffb37a', strength: 0.22 },
    atmosphere: { kind: 'dust', color: '#ffe9c4', density: 26, opacity: 0.28, speed: 8 },
    typography: { heading: 'Georgia, "Times New Roman", serif', label: '"Trebuchet MS", Verdana, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#1c2748', panelAlt: '#31427a', paper: '#fff4dc', block: '#ffd166', text: '#fff8ea', textAlt: '#ffd98a', stroke: '#ffd166', radius: 14, plate: 'ribbon', borderWidth: 2, accentMode: 'station', scanlines: false, shadow: 'rgba(8,10,28,.45)' },
    grounding: { opacity: 0.34, width: 1.35, height: 1.45, color: '#1a0f28', glow: 0.16, glowColor: '#ffcf8a' },
  },
  {
    id: 'stylized-sitcom', name: 'Stylized Sitcom',
    tagline: 'Bold prime-time studio comedy',
    description: 'Punchy magenta and teal, crisp cel key, chunky slab plaques and uppercase labels.',
    worksFor: ['comedy', 'sitcom', 'talk'],
    grade: { contrast: 1.11, saturate: 1.26, brightness: 1.02, sepia: 0, hueRotate: -2, tint: '#ff4fa3', tintMode: 'soft-light', tintStrength: 0.08 },
    vignette: { strength: 0.32, color: '#140a2e', inner: 0.6, outer: 1.06 },
    lighting: { kind: 'neon', color: '#ff4fa3', color2: '#27e0d0', strength: 0.18 },
    atmosphere: { kind: 'sparkle', color: '#fff1b8', density: 20, opacity: 0.3, speed: 14 },
    typography: { heading: '"Arial Black", "Arial Bold", Arial, sans-serif', label: 'Arial, sans-serif', mono: '"Courier New", monospace', upper: true, headingWeight: '900', labelWeight: 'bold' },
    graphics: { panel: '#1a0f33', panelAlt: '#3a1d5e', paper: '#fff0f7', block: '#ffd23f', text: '#ffffff', textAlt: '#7ff3e6', stroke: '#ff5aa8', radius: 16, plate: 'slab', borderWidth: 3, accentMode: 'station', scanlines: false, shadow: 'rgba(20,8,40,.5)' },
    grounding: { opacity: 0.36, width: 1.4, height: 1.5, color: '#160a30', glow: 0.2, glowColor: '#ff8ac4' },
  },
  {
    id: 'retro-1990s-tv', name: 'Retro 1990s TV',
    tagline: 'NTSC broadcast nostalgia',
    description: 'Soft scanlines, warm CRT bloom, beveled navy plaques and monospace readouts.',
    worksFor: ['comedy', 'talk', 'game'],
    grade: { contrast: 1.05, saturate: 1.12, brightness: 1.02, sepia: 0.12, hueRotate: -6, tint: '#ffb35c', tintMode: 'soft-light', tintStrength: 0.10 },
    vignette: { strength: 0.46, color: '#070a1c', inner: 0.5, outer: 1.02 },
    lighting: { kind: 'crt-bloom', color: '#dfe8ff', color2: '#ffd9a0', strength: 0.2 },
    atmosphere: { kind: 'scanlines', color: '#050918', density: 4, opacity: 0.1, speed: 0 },
    typography: { heading: 'Verdana, Geneva, sans-serif', label: 'Verdana, Geneva, sans-serif', mono: '"Courier New", monospace', upper: true, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#141a3c', panelAlt: '#2a3570', paper: '#eef2ff', block: '#ffd76a', text: '#f6f8ff', textAlt: '#7fe9ff', stroke: '#6a7cff', radius: 5, plate: 'bevel', borderWidth: 2, accentMode: 'station', scanlines: true, shadow: 'rgba(4,6,20,.55)' },
    grounding: { opacity: 0.32, width: 1.25, height: 1.4, color: '#080b1e', glow: 0.14, glowColor: '#8fb4ff' },
  },
  {
    id: 'detailed-illustrated', name: 'Detailed Illustrated',
    tagline: 'Painted modern animated feature',
    description: 'Deep contrast, teal-orange grade, soft window light, gentle haze and elegant serif captions.',
    worksFor: ['drama', 'comedy', 'mystery'],
    grade: { contrast: 1.1, saturate: 1.08, brightness: 0.99, sepia: 0.03, hueRotate: 0, tint: '#1f7a8c', tintMode: 'soft-light', tintStrength: 0.14 },
    vignette: { strength: 0.36, color: '#081826', inner: 0.55, outer: 1.05 },
    lighting: { kind: 'window-shafts', color: '#ffd9a0', color2: '#ffeccd', strength: 0.22 },
    atmosphere: { kind: 'haze', color: '#ffe8cf', density: 5, opacity: 0.12, speed: 5 },
    typography: { heading: 'Georgia, "Times New Roman", serif', label: '"Trebuchet MS", Verdana, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#12263a', panelAlt: '#1f4058', paper: '#fdf3dd', block: '#ffcf7a', text: '#fdf6e3', textAlt: '#9fe6da', stroke: '#ffcf7a', radius: 10, plate: 'band', borderWidth: 1.5, accentMode: 'station', scanlines: false, shadow: 'rgba(4,14,24,.5)' },
    grounding: { opacity: 0.34, width: 1.3, height: 1.35, color: '#081a26', glow: 0.16, glowColor: '#ffd9a4' },
  },
  {
    id: 'cartoon', name: 'Cartoon',
    tagline: 'Bright Saturday-morning energy',
    description: 'High saturation, punchy cel-light wedge, thick ink outlines and white outlined plaques.',
    worksFor: ['comedy', 'game', 'educational'],
    grade: { contrast: 1.08, saturate: 1.34, brightness: 1.06, sepia: 0, hueRotate: 0, tint: '#fff3a8', tintMode: 'soft-light', tintStrength: 0.08 },
    vignette: { strength: 0.16, color: '#1d2a6b', inner: 0.68, outer: 1.1 },
    lighting: { kind: 'cel-light', color: '#fff6c2', color2: '#9be7ff', strength: 0.2 },
    atmosphere: { kind: 'sparkle', color: '#ffffff', density: 14, opacity: 0.32, speed: 10 },
    typography: { heading: '"Arial Black", "Arial Bold", Arial, sans-serif', label: '"Arial Bold", Arial, sans-serif', mono: '"Courier New", monospace', upper: true, headingWeight: '900', labelWeight: 'bold' },
    graphics: { panel: '#fffdf4', panelAlt: '#ffe45c', paper: '#ffffff', block: '#ff6b6b', text: '#17172e', textAlt: '#2b2b55', stroke: '#17172e', radius: 14, plate: 'outline', borderWidth: 4, accentMode: 'station', scanlines: false, shadow: 'rgba(20,20,50,.35)' },
    grounding: { opacity: 0.3, width: 1.3, height: 1.3, color: '#1b1b3a', glow: 0.1, glowColor: '#fff1a8' },
  },
  {
    id: 'minimal-vector', name: 'Minimal Vector',
    tagline: 'Flat Swiss modernism',
    description: 'Restrained flat colour, hairline rules, zero grain and crisp white cards with grotesk captions.',
    worksFor: ['educational', 'product-demo', 'news'],
    grade: { contrast: 1.02, saturate: 0.94, brightness: 1.02, sepia: 0, hueRotate: 0, tint: '#f2f0ea', tintMode: 'soft-light', tintStrength: 0.06 },
    vignette: { strength: 0.1, color: '#101114', inner: 0.72, outer: 1.12 },
    lighting: { kind: 'studio-key', color: '#ffffff', color2: '#e8ecf2', strength: 0.08 },
    atmosphere: { kind: 'none', color: '#ffffff', density: 0, opacity: 0, speed: 0 },
    typography: { heading: '"Helvetica Neue", Helvetica, Arial, sans-serif', label: '"Helvetica Neue", Helvetica, Arial, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#ffffff', panelAlt: '#111318', paper: '#ffffff', block: '#111318', text: '#111318', textAlt: '#1c1f26', stroke: '#111318', radius: 0, plate: 'flat', borderWidth: 0, accentMode: 'station', scanlines: false, shadow: 'rgba(0,0,0,.25)' },
    grounding: { opacity: 0.22, width: 1.2, height: 1.1, color: '#101318', glow: 0.08, glowColor: '#ffffff' },
  },
  {
    id: 'graphic-novel', name: 'Graphic Novel',
    tagline: 'Ink-heavy comic panel',
    description: 'Crushed contrast, desaturated inks with a hot yellow spot colour, halftone dots and heavy framed captions.',
    worksFor: ['action', 'mystery', 'drama'],
    grade: { contrast: 1.26, saturate: 0.84, brightness: 0.98, sepia: 0.04, hueRotate: 0, tint: '#ffcf33', tintMode: 'soft-light', tintStrength: 0.06 },
    vignette: { strength: 0.5, color: '#050507', inner: 0.5, outer: 1.02 },
    lighting: { kind: 'cel-light', color: '#f2f4ff', color2: '#ffd23f', strength: 0.2 },
    atmosphere: { kind: 'halftone', color: '#0a0a0c', density: 22, opacity: 0.16, speed: 0 },
    typography: { heading: 'Impact, "Arial Black", Arial, sans-serif', label: '"Arial Black", Arial, sans-serif', mono: '"Courier New", monospace', upper: true, headingWeight: '900', labelWeight: '900' },
    graphics: { panel: '#0d0d10', panelAlt: '#26262c', paper: '#fff7df', block: '#f5e642', text: '#fbf7e8', textAlt: '#f5e642', stroke: '#f5e642', radius: 0, plate: 'frame', borderWidth: 3, accentMode: 'station', scanlines: false, shadow: 'rgba(0,0,0,.6)' },
    grounding: { opacity: 0.42, width: 1.45, height: 1.35, color: '#050507', glow: 0.08, glowColor: '#ffe45c' },
  },
  {
    id: 'educational', name: 'Educational',
    tagline: 'Friendly classroom explainer',
    description: 'Bright even light, sky-blue grade, rounded cards, generous labels and clear progress accents.',
    worksFor: ['educational', 'product-demo', 'documentary'],
    grade: { contrast: 1.02, saturate: 1.08, brightness: 1.04, sepia: 0, hueRotate: 0, tint: '#bfe4ff', tintMode: 'soft-light', tintStrength: 0.08 },
    vignette: { strength: 0.14, color: '#0d2a4a', inner: 0.7, outer: 1.1 },
    lighting: { kind: 'studio-key', color: '#e8f5ff', color2: '#fff6d8', strength: 0.16 },
    atmosphere: { kind: 'dust', color: '#ffffff', density: 14, opacity: 0.16, speed: 6 },
    typography: { heading: 'Verdana, Geneva, sans-serif', label: 'Verdana, Geneva, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#14385c', panelAlt: '#1f5687', paper: '#f4fbff', block: '#ffd166', text: '#f7fbff', textAlt: '#a9e8ff', stroke: '#ffd166', radius: 14, plate: 'card', borderWidth: 2, accentMode: 'station', scanlines: false, shadow: 'rgba(6,24,44,.4)' },
    grounding: { opacity: 0.26, width: 1.3, height: 1.25, color: '#0c2238', glow: 0.12, glowColor: '#cfeaff' },
  },
  {
    id: 'noir', name: 'Noir',
    tagline: 'Monochrome shadows and blinds',
    description: 'Near-desaturated silver gel, deep blacks, venetian-blind shadows, film grain and small-caps serif film strips.',
    worksFor: ['mystery', 'drama', 'news'],
    grade: { contrast: 1.32, saturate: 0.12, brightness: 0.96, sepia: 0.06, hueRotate: 0, tint: '#8fa3bf', tintMode: 'soft-light', tintStrength: 0.12 },
    vignette: { strength: 0.68, color: '#030406', inner: 0.46, outer: 1.0 },
    lighting: { kind: 'blinds', color: '#0a0f1a', color2: '#dfe6f2', strength: 0.34 },
    atmosphere: { kind: 'grain', color: '#ffffff', density: 90, opacity: 0.09, speed: 12 },
    typography: { heading: 'Georgia, "Times New Roman", serif', label: 'Georgia, "Times New Roman", serif', mono: '"Courier New", monospace', upper: true, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#0b0c0f', panelAlt: '#1b1d22', paper: '#e9e5d8', block: '#e8d9b0', text: '#f2efe6', textAlt: '#d9d4c4', stroke: '#e8d9b0', radius: 0, plate: 'film', borderWidth: 1.5, accentMode: 'silver', scanlines: false, shadow: 'rgba(0,0,0,.65)' },
    grounding: { opacity: 0.44, width: 1.35, height: 1.3, color: '#020304', glow: 0.12, glowColor: '#cfd8e8' },
  },
  {
    id: 'cinematic-drama', name: 'Cinematic Drama',
    tagline: 'Anamorphic prestige drama',
    description: 'Teal shadows and amber window light, low-key contrast, soft shadow detail and wide-spaced serif titles.',
    worksFor: ['drama', 'mystery', 'documentary'],
    grade: { contrast: 1.14, saturate: 0.98, brightness: 0.97, sepia: 0.04, hueRotate: 0, tint: '#0f4c5c', tintMode: 'soft-light', tintStrength: 0.18 },
    vignette: { strength: 0.6, color: '#040d12', inner: 0.48, outer: 1.02 },
    lighting: { kind: 'window-shafts', color: '#ffbe78', color2: '#ffe0b8', strength: 0.26 },
    atmosphere: { kind: 'grain', color: '#f4e6cf', density: 36, opacity: 0.05, speed: 9 },
    typography: { heading: 'Georgia, "Times New Roman", serif', label: '"Trebuchet MS", Verdana, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#0d1b22', panelAlt: '#17343c', paper: '#f2eadb', block: '#ffc27a', text: '#f4efe4', textAlt: '#9ad8d2', stroke: '#ffc27a', radius: 2, plate: 'band', borderWidth: 1, accentMode: 'station', scanlines: false, shadow: 'rgba(2,10,14,.55)' },
    grounding: { opacity: 0.38, width: 1.35, height: 1.35, color: '#030d12', glow: 0.16, glowColor: '#ffc888' },
  },
  {
    id: 'science-fiction', name: 'Science Fiction',
    tagline: 'Neon HUD interface',
    description: 'Cyan and violet grade, scanlines, drifting particles, monospace captions and bracketed HUD panels.',
    worksFor: ['action', 'mystery', 'news'],
    grade: { contrast: 1.1, saturate: 1.2, brightness: 1.0, sepia: 0, hueRotate: 0, tint: '#22d3ee', tintMode: 'soft-light', tintStrength: 0.13 },
    vignette: { strength: 0.42, color: '#030716', inner: 0.54, outer: 1.05 },
    lighting: { kind: 'neon', color: '#38e8ff', color2: '#8b5cf6', strength: 0.2 },
    atmosphere: { kind: 'stars', color: '#bdf6ff', density: 40, opacity: 0.34, speed: 18 },
    typography: { heading: '"Trebuchet MS", Verdana, sans-serif', label: '"Courier New", "Consolas", monospace', mono: '"Courier New", monospace', upper: true, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#071226', panelAlt: '#0e2646', paper: '#dff7ff', block: '#4ff3ff', text: '#e8fbff', textAlt: '#c9a9ff', stroke: '#4ff3ff', radius: 2, plate: 'hud', borderWidth: 1.5, accentMode: 'station', scanlines: true, shadow: 'rgba(2,8,20,.55)' },
    grounding: { opacity: 0.34, width: 1.35, height: 1.3, color: '#020b1a', glow: 0.22, glowColor: '#4ff3ff' },
  },
  {
    id: 'documentary', name: 'Documentary',
    tagline: 'Observational field report',
    description: 'Muted natural colour, available window light, fine grain, serif titles and understated paper caption cards.',
    worksFor: ['documentary', 'news', 'interview'],
    grade: { contrast: 1.01, saturate: 0.86, brightness: 1.0, sepia: 0.07, hueRotate: 0, tint: '#c9a66b', tintMode: 'soft-light', tintStrength: 0.09 },
    vignette: { strength: 0.3, color: '#11100d', inner: 0.6, outer: 1.08 },
    lighting: { kind: 'window-shafts', color: '#d5e4ff', color2: '#f4ead8', strength: 0.13 },
    atmosphere: { kind: 'grain', color: '#fff8e8', density: 40, opacity: 0.045, speed: 8 },
    typography: { heading: 'Georgia, "Times New Roman", serif', label: 'Arial, sans-serif', mono: '"Courier New", monospace', upper: false, headingWeight: 'bold', labelWeight: 'bold' },
    graphics: { panel: '#f3ecd9', panelAlt: '#1e2c3a', paper: '#f7f1e1', block: '#8a2d2d', text: '#1e1b16', textAlt: '#2d4a5a', stroke: '#1e1b16', radius: 2, plate: 'paper', borderWidth: 1, accentMode: 'station', scanlines: false, shadow: 'rgba(10,8,6,.4)' },
    grounding: { opacity: 0.26, width: 1.25, height: 1.2, color: '#1a1611', glow: 0.1, glowColor: '#f0e2c8' },
  },
]);

export const artDirectionIds = Object.freeze(ART_DIRECTIONS.map(look => look.id));
const byId = new Map(ART_DIRECTIONS.map(look => [look.id, look]));

// Conversational profile names requested by production. Canonical ids stay the
// twelve looks already stored on episodes; aliases resolve onto those looks.
export const VISUAL_DIRECTION_ALIASES = Object.freeze({
  'illustrated-cartoon': 'cartoon',
  'retro-scifi': 'science-fiction',
  'retro-sci-fi': 'science-fiction',
  'noir-mystery': 'noir',
  'local-tv': 'retro-1990s-tv',
  sitcom: 'illustrated-sitcom',
  'childrens-tv': 'cartoon',
  'childrens-television': 'cartoon',
});
export const visualDirectionIds = Object.freeze([
  'illustrated-cartoon', 'retro-scifi', 'noir-mystery', 'local-tv', 'documentary',
  'sitcom', 'educational', 'graphic-novel', 'childrens-tv', 'cinematic-drama',
]);

export function canonicalArtDirection(id) {
  if (typeof id !== 'string') return id;
  const key = id.trim().toLowerCase();
  return VISUAL_DIRECTION_ALIASES[key] ?? key;
}

export function getArtDirection(id) {
  if (id === undefined || id === null || id === '' || id === 'default' || id === 'none') return null;
  if (typeof id !== 'string') return null;
  const canonical = canonicalArtDirection(id);
  return byId.get(canonical) ?? null;
}

// Resolve the active look. Precedence: explicit option, episode, station.
// Unknown ids are ignored (legacy output) rather than throwing inside draw loops.
export function resolveArtDirection(...candidates) {
  for (const candidate of candidates) {
    if (candidate === undefined || candidate === null) continue;
    const id = typeof candidate === 'string' ? candidate : candidate.artDirection;
    if (id === undefined || id === null || id === '' || id === 'default' || id === 'none') continue;
    const look = getArtDirection(canonicalArtDirection(id));
    if (look) return look;
  }
  return null;
}

export function normalizeArtDirection(value) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Unknown art direction: expected default or ${artDirectionIds.join(', ')}`);
  }
  if (value === 'default') return 'default';
  const canonical = canonicalArtDirection(value);
  if (!byId.has(canonical)) {
    throw new Error(`Unknown art direction: expected default or ${artDirectionIds.join(', ')}`);
  }
  return canonical;
}

// Resolve broadcast graphics tokens for a look + station accent. Every text
// colour is contrast-checked against the surface it is drawn on (4.5:1).
export function cueTheme(lookOrId, station = {}) {
  const look = typeof lookOrId === 'string' ? getArtDirection(lookOrId) : lookOrId;
  const g = look?.graphics;
  const stationAccent = /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(station?.accent ?? '') ? toHex(station.accent) : '#56efdb';
  if (!g) {
    // Legacy defaults, documented for audits; tv-cues keeps its original code
    // path so pixel output stays identical when no look is selected.
    return {
      legacy: true, look: null,
      panel: '#091427', panelAlt: '#253b64', paper: '#fff6df', block: stationAccent,
      onAlt: pickTextColor('#253b64', '#ffcc61'), onPaper: '#091427', highlightText: '#ffcc61',
      text: '#ffffff', textAlt: '#80ffe1', highlight: '#ffcc61', onBlock: pickTextColor(stationAccent, '#091427'),
      accent: stationAccent, onAccent: pickTextColor(stationAccent, '#091427'),
      stroke: '#091427', track: '#406373', radius: 0, plate: 'flat', borderWidth: 0,
      fonts: { label: 'Arial, sans-serif', heading: 'Arial, sans-serif', mono: 'monospace' },
      upper: false, scanlines: false, shadow: 'rgba(0,0,0,.4)', weightLabel: 'bold', weightHeading: 'bold',
    };
  }
  let accent = stationAccent;
  if (g.accentMode === 'profile' && g.block) accent = toHex(g.block);
  if (g.accentMode === 'tinted') accent = mixHex(stationAccent, g.stroke ?? g.block ?? '#ffffff', 0.35);
  if (g.accentMode === 'silver') accent = mixHex(mixHex(stationAccent, '#c9c9c9', 0.78), '#0b0c0f', 0.08);
  const panel = toHex(g.panel), panelAlt = toHex(g.panelAlt ?? g.panel);
  const paper = toHex(g.paper ?? g.panelAlt ?? g.panel);
  const block = toHex(accent);
  const prefer = (color, bg, min = 4.5) => {
    try { return ensureContrast(toHex(color), bg, min); } catch { return pickTextColor(bg, null, min); }
  };
  return {
    legacy: false, look: look.id,
    panel, panelAlt, paper, block,
    text: prefer(g.text, panel), textAlt: prefer(g.textAlt, panel),
    onAlt: prefer(g.text ?? '#ffffff', panelAlt),
    onBlock: pickTextColor(block, g.text ?? g.ink ?? '#ffffff'),
    onPaper: pickTextColor(paper, g.text ?? g.ink ?? '#111111'),
    onPanelText: prefer(g.text, panel), highlightText: prefer(g.textAlt, panel),
    accent, onAccent: pickTextColor(accent, g.text ?? g.ink ?? '#ffffff'),
    stroke: toHex(g.stroke ?? g.panelAlt ?? '#ffffff'), track: panelAlt,
    radius: g.radius ?? 0, plate: g.plate ?? 'flat', borderWidth: g.borderWidth ?? 0,
    scanlines: !!g.scanlines, shadow: g.shadow ?? 'rgba(0,0,0,.4)',
    fonts: { label: look.typography.label, heading: look.typography.heading, mono: look.typography.mono },
    upper: !!look.typography.upper, weightLabel: look.typography.labelWeight ?? 'bold',
    weightHeading: look.typography.headingWeight ?? 'bold',
  };
}

// Masthead / lower-third tokens (graphics styling in tv-frame).
export function frameTheme(look, station = {}) {
  const cue = cueTheme(look, station);
  if (!look) {
    return { ...cue, heading: 'Arial, sans-serif', label: 'Arial, sans-serif', titleUpper: false, chipInk: cue.onAccent, slugBg: '#080f20' };
  }
  return {
    ...cue,
    heading: look.typography.heading, label: look.typography.label,
    titleUpper: !!look.typography.upper,
    chipInk: pickTextColor(cue.accent, look.graphics.panel),
    slugBg: toHex(look.graphics.panel),
    headingWeight: look.typography.headingWeight ?? 'bold', labelWeight: look.typography.labelWeight ?? 'bold',
  };
}

// Location/lighting coherence: nudges the grade and overlays so a look reads
// naturally in each stage environment without touching scenery artwork.
const WARM_LOCATIONS = new Set(['kitchen', 'banquet', 'restaurant', 'cafe', 'apartment', 'library', 'dining-room', 'archive', 'detective-office', 'town-hall']);
export function resolveEnvironment(look, { location, lighting = 'day' } = {}) {
  if (!look) return null;
  const warm = location ? WARM_LOCATIONS.has(location) : null;
  const night = lighting === 'night', dusk = lighting === 'dusk';
  const grade = { ...look.grade };
  let brightness = grade.brightness ?? 1;
  let tint = grade.tint, tintStrength = grade.tintStrength ?? 0;
  let lightColor = look.lighting.color, lightStrength = look.lighting.strength;
  let vignette = look.vignette.strength, opacity = look.atmosphere.opacity ?? 0;
  if (lighting === 'night') {
    brightness *= 0.955; tintStrength += 0.035; tint = mixHex(tint, '#1b2a55', 0.45);
    lightStrength *= 1.12; vignette += 0.07;
  } else if (dusk) {
    tintStrength += 0.03; tint = mixHex(tint, '#ff9a5c', 0.4);
    lightColor = mixHex(lightColor, '#ffc48a', 0.35); lightStrength *= 1.08; vignette += 0.03;
  }
  if (warm === true) lightColor = mixHex(lightColor, '#ffd39a', 0.3);
  if (warm === false) { lightColor = mixHex(lightColor, '#a9d4ff', 0.3); tintStrength += 0.015; }
  const filter = [
    `contrast(${(grade.contrast ?? 1).toFixed(3)})`,
    `saturate(${(grade.saturate ?? 1).toFixed(3)})`,
    `brightness(${brightness.toFixed(3)})`,
    grade.sepia ? `sepia(${grade.sepia.toFixed(3)})` : '',
    grade.hueRotate ? `hue-rotate(${grade.hueRotate}deg)` : '',
  ].filter(Boolean).join(' ');
  return {
    location: location ?? null, lighting, warm,
    filter, brightness, tint, tintMode: grade.tintMode ?? 'soft-light', tintStrength: Math.min(0.4, tintStrength),
    lightColor, lightStrength: Math.min(0.5, lightStrength),
    vignette: Math.min(0.85, vignette), atmosphereOpacity: opacity, atmosphereDensity: look.atmosphere.density ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Graphics audit: safe areas, fitting/overflow, collisions and WCAG contrast.
function estimateWidth(text, size, family, weight = 'bold') {
  const factor = /mono|Courier|Consolas/i.test(family) ? 0.6 : /Georgia|Times|serif/i.test(family) && !/sans-serif/i.test(family) ? 0.53 : 0.57;
  return String(text ?? '').length * size * factor * (weight === 'bold' || weight === '900' ? 1.04 : 1);
}

function measureWidth(measure, text, size, family, weight) {
  if (typeof measure === 'function') return measure(text, size, family, weight);
  return estimateWidth(text, size, family, weight);
}

// Semantic contrast pairs each template paints (foreground token, background token, role).
const TEXT_PAIRS = {
  scoreboard: [['text', 'panel'], ['textAlt', 'panel'], ['onBlock', 'block']],
  bumper: [['text', 'panel'], ['textAlt', 'panel'], ['onBlock', 'block']],
  explainer: [['onPaper', 'paper'], ['onAlt', 'panelAlt'], ['textAlt', 'panel'], ['onBlock', 'block']],
  ticker: [['onBlock', 'block'], ['text', 'panel'], ['textAlt', 'panel']],
  credits: [['textAlt', 'panel'], ['text', 'panel']],
  standby: [['text', 'panel'], ['textAlt', 'panel']],
  clock: [['onBlock', 'block'], ['text', 'panel'], ['textAlt', 'panel']],
  chart: [['text', 'panel'], ['textAlt', 'panel'], ['onBlock', 'block']],
  'coming-up': [['onBlock', 'block'], ['text', 'panel'], ['textAlt', 'panel']],
  location: [['onPaper', 'paper'], ['onBlock', 'block'], ['textAlt', 'panel']],
  weather: [['onBlock', 'block'], ['text', 'panel'], ['textAlt', 'panel']],
  countdown: [['text', 'panel'], ['textAlt', 'panel'], ['onBlock', 'block']],
  'lower-third': [['text', 'panel'], ['textAlt', 'panel'], ['onAccent', 'accent']],
};
const PANEL_PAIRS = [['text', 'panel'], ['textAlt', 'panel'], ['onBlock', 'block']];
const textPairs = type => TEXT_PAIRS[type] ?? (CUE_LANES[type] ? PANEL_PAIRS : []);

export function checkCueLayout(cue, theme, { measure } = {}) {
  const issues = [];
  const lane = CUE_LANES[cue.type];
  const problems = [];
  if (!lane) problems.push(`unknown template ${cue.type}`);
  else {
    if (!rectInside(lane, SAFE_AREAS.graphics)) problems.push('lane outside graphics safe area');
    if (lane.layer === 'scoreboard' && !rectInside(lane, SAFE_AREAS.scoreLane)) problems.push('scoreboard outside score lane');
    const label = `cue ${cue.type} "${String(cue.title ?? '').slice(0, 24)}"`;
    for (const box of CUE_TEXT_BOXES[cue.type] ?? []) {
      const text = String(cue[box.field] ?? '');
      if (!text) continue;
      const family = box.family === 'heading' ? theme.fonts.heading : box.family === 'mono' ? theme.fonts.mono : theme.fonts.label;
      const weight = box.family === 'heading' ? theme.weightHeading : theme.weightLabel;
      const width = measureWidth(measure, text, box.size, family, weight);
      if (width > box.width) {
        const ratio = width / box.width;
        // Styled renderers shrink to 72% before squeezing; legacy relies on fillText maxWidth.
        if (!theme.legacy && ratio > 1 / 0.72) problems.push(`${label}: ${box.field} overflows (${Math.round(width)}px > ${box.width}px)`);
        else if (theme.legacy && ratio > 1.25) problems.push(`${label}: ${box.field} heavily condensed (${ratio.toFixed(2)}×)`);
      }
    }
    const pairs = textPairs(cue.type);
    for (const [fgKey, bgKey] of pairs) {
      const fg = fgKey === 'onBlock' ? theme.onBlock : theme[fgKey];
      const bg = theme[bgKey];
      if (!fg || !bg) continue;
      const ratio = contrastRatio(fg, bg);
      if (ratio < 4.5) problems.push(`${label}: ${fgKey} on ${bgKey} contrast ${ratio.toFixed(2)} < 4.5`);
    }
    for (const issue of problems) issues.push({ cue: cue.type, title: cue.title, start: cue.start, duration: cue.duration, issue });
  }
  return issues;
}

// Full graphics audit for an episode + station + optional art direction:
// contrast pairs, safe-area containment, text fitting and simultaneous collisions.
export function auditGraphics(episode, station = {}, options = {}) {
  const look = resolveArtDirection(options.artDirection, episode?.artDirection, station?.artDirection);
  const theme = cueTheme(look, station);
  const palette = overlayPalette(look, station);
  const measure = options.measure;
  const cues = Array.isArray(episode?.cues) ? episode.cues : [];
  const issues = [];
  const checks = [];
  const mw = (text, size, family, weight) => measureWidth(measure, text, size, family, weight);
  for (const cue of cues) {
    const lane = CUE_LANES[cue.type];
    // The inks and surfaces the overlay package really paints with.
    const pairs = Object.entries(palette).flatMap(([tone, c]) => ['ink', 'sub', 'hi'].map(ink => [`${ink}`, tone, c[ink], c.bg])).map(([fgKey, bgKey, fg, bg]) => {
      return { pair: `${fgKey}/${bgKey}`, fg, bg, ratio: Number(contrastRatio(fg, bg).toFixed(2)), required: 4.5, pass: contrastRatio(fg, bg) >= 4.5 };
    });
    const boxes = (CUE_TEXT_BOXES[cue.type] ?? []).map(box => {
      const text = String(cue[box.field] ?? '');
      const family = box.family === 'heading' ? theme.fonts.heading : box.family === 'mono' ? theme.fonts.mono : theme.fonts.label;
      const weight = box.family === 'heading' ? theme.weightHeading : theme.weightLabel;
      const width = text ? mw(text, box.size, family, weight) : 0;
      return { field: box.field, width: Math.round(width), available: box.width, ratio: box.width ? Number((width / box.width).toFixed(3)) : 0, fits: width <= box.width, shrinkable: !theme.legacy && width <= box.width / 0.72 };
    });
    const cueIssues = checkCueLayout(cue, theme, { measure });
    checks.push({
      cue: { type: cue.type, title: cue.title, start: cue.start, duration: cue.duration },
      layer: lane?.layer ?? 'strap', lane: lane ?? null,
      safeArea: !!lane && rectInside(lane, SAFE_AREAS.graphics), pairs, boxes, issues: cueIssues.map(x => x.issue),
    });
    issues.push(...cueIssues);
  }
  // Simultaneous collisions: cues that overlap in time in one lane share its
  // keyer (last active wins); the earlier one is hidden, not composited.
  const collisions = [];
  for (let i = 0; i < cues.length; i++) for (let j = i + 1; j < cues.length; j++) {
    const a = cues[i], b = cues[j];
    const overlap = Math.min(a.start + a.duration, b.start + b.duration) - Math.max(a.start, b.start);
    if (overlap <= 0) continue;
    const la = CUE_LANES[a.type], lb = CUE_LANES[b.type];
    if (!la || !lb) continue;
    if (la.layer !== lb.layer) {
      // A full screen graphic takes the frame and fades the other lanes out.
      if (la.bleed || lb.bleed) continue;
      if (rectsIntersect(la, lb)) { collisions.push({ a: a.type, b: b.type, overlap, reason: 'lane overlap' }); issues.push({ cue: a.type, issue: `overlaps ${b.type} lane` }); }
      continue;
    }
    const [top, under] = b.start >= a.start ? [b, a] : [a, b];
    collisions.push({ a: a.type, b: b.type, overlap, reason: 'keyer preemption (last active wins)', preempted: under.type, winner: top.type });
  }
  // Reserved regions must not intersect the cue lanes.
  for (const [name, lane] of Object.entries(CUE_LANES)) {
    for (const reserved of ['strap', 'scoreboard'].includes(lane.layer) ? ['caption', 'faceZone'] : ['caption']) {
      if (rectsIntersect(lane, SAFE_AREAS[reserved])) issues.push({ cue: name, issue: `lane intersects ${reserved}` });
    }
  }
  return { ok: issues.length === 0, look: look?.id ?? 'default', theme, checks, collisions, issues, safeAreas: SAFE_AREAS };
}

// Publishable pack data: art-direction profiles and their broadcast tokens.
export function artDirectionPack() {
  return {
    version: '1.0.0',
    kind: 'art-direction-pack',
    items: ART_DIRECTIONS.map(look => ({
      id: `art-direction.${look.id}`, version: '1.0.0', type: 'art-direction', name: look.name,
      description: `${look.tagline}. ${look.description}`,
      tags: ['art-direction', 'look', ...look.worksFor],
      data: structuredClone(look),
    })),
  };
}

// All poses are functions of program time, including the practical lights.
const ink = '#191831', cream = '#fff9e9', gold = '#ffcc59'
const { sin, cos, PI } = Math

function paint(c) {
  c.lineJoin = c.lineCap = 'round'
  function finish(p, fill, width, stroke = ink) {
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (width) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p) }
  }
  function path(d, fill, width = 0, stroke) {
    finish(new Path2D(d), fill, width, stroke)
  }
  function oval(x,y,w,h,...style) {
    const p = new Path2D()
    p.ellipse(x,y,w,h,0,0,2*PI)
    finish(p,...style)
  }
  function box(x,y,w,h,r,...style) {
    const p = new Path2D()
    p.roundRect(x,y,w,h,r)
    finish(p,...style)
  }
  function grad(y,h,...colors) {
    const g = c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color))
    return g
  }
  return {path,oval,box,grad}
}

export function drawSet(c, kind, t) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  const talk = kind==='talk', doc = kind==='documentary'
  if (kind==='comedy') {
    box(0,0,1280,720,0,'#541438')
    for(let x=-40;x<1360;x+=86) {
      const fabric = c.createLinearGradient(x-50,0,x+36,0)
      ;['#511136','#a92048','#da4353','#731138'].forEach((v,i)=>fabric.addColorStop(i/3,v))
      box(x-50,0,87,650,0,fabric)
    }
    for(let i=0;i<=32;i++) {
      const x=i*40, y=45+60*Math.abs(sin(i*PI/16))
      if(i<32) path(`M${x} ${y}L${x+40} ${45+60*Math.abs(sin((i+1)*PI/16))}`,null,4)
      oval(x,y+6,16,16,'#ffc85a32'); oval(x,y+6,6,7,'#fff2b0')
    }
  } else if(kind==='game') {
    box(0,0,1280,720,0,grad(0,560,'#311258','#9540cd','#3440c6'))
    for(let i=0;i<32;i++) {
      c.save(); c.translate(640,420); c.rotate(i*PI/16+t*.025)
      path('M0 0L-52 -850H52Z','#ffaaff16'); c.restore()
    }
    for(let x of [350,930]) {
      box(x-269,54,538,764,269,null,48,'#30184d')
      box(x-269,54,538,764,269,null,37,'#e23686')
      for(let i=-5;i<=25;i++) {
        const a=i*PI/20, u=x-269*cos(a), y=323-269*sin(a)
        oval(u,y,12,12,'#821968'); oval(u,y-2,10,10,(i+6+Math.floor(t*5))%4?'#fff6ae':'#ff9f45')
      }
    }
  } else {
    const sky = doc?['#469ca7','#ffebac','#ff9f69']:talk?['#131944','#614596','#ff857c']:['#1147ae','#4baee8','#cefcff']
    box(0,0,1280,720,0,grad(0,450,...sky))
    if(talk) for(let i=1;i<96;i++) oval(i*227%1280,i*i*7%272,1.5,1.5,'#ffffff9a')
    const sun = talk?1010:205
    for(let r of [110,76,54]) oval(sun,156,r,r,r===54?'#fff5c4':'#fff8dc1f')
    for(let i=0;i<12;i++) box((i*337+t*3)%1550-200,92+i*19,80+i*9,7,4,'#fffffe24')
    if(doc) {
      for(let [j,color] of ['#729c99','#38767b','#1d485b'].entries()) {
        let d='M0 650'
        for(let x=0;x<=1300;x+=25) {
          const y=270+j*94+50*sin(x*.012+j)+32*cos(x*.022)
          d+=`L${x} ${y}`
          if(j) path(`M${x-25} ${y+25}l25 -${55+j*30+22*sin(x)}L${x+24} ${y+25}Z`,color)
        }
        path(d+'V650Z',color)
      }
      for(let i=0;i<6;i++) {
        c.save(); c.translate(595+32*i+t*2%400,130+23*sin(i)); c.scale(1,cos(i+t*3))
        path('M-9 -5Q-4 -6 0 0Q4 -6 9 -5',null,2,'#233d53'); c.restore()
      }
    } else {
      for(let j=0;j<2;j++) for(let i=0;i<21;i++) {
        const x=i*66-30*j, y=210+j*116+(i*97+j*45)%164
        const wall=talk?['#453574','#232451'][j]:['#518ccc','#2557a1'][j]
        box(x+12,y-12,31,24,0,wall); box(x,y,62,540-y,0,wall)
        box(x,y,12,540-y,0,'#ffffff12')
        for(let k=0;k<24;k++) if((k*i+k+j)%5 && y+15+15*Math.floor(k/3)<519)
          box(x+17+k%3*14,y+13+15*Math.floor(k/3),8,5,0,talk?'#ffda8975':'#aeeaff70')
      }
      for(let x of [110,640,1170]) {
        box(x-12,0,24,538,0,'#151f4b'); box(x-12,0,4,538,0,'#89cdff')
      }
      path('M0 50Q640 151 1280 50V0H0Z','#141735')
      path('M0 55Q640 156 1280 55',null,7,talk?'#ffaf78':'#83f5ff')
      box(0,462,1280,138,0,'#172243'); box(0,470,1280,7,0,talk?'#ffaf78':'#83f5ff')
    }
  }
  for(let x of [250,1030]) {
    c.save(); c.translate(x,0); c.rotate(.15*sin(.5*t+x))
    path('M-55 -10H55L255 560H-255Z',grad(0,560,'#fff9e428','#ffffff00')); c.restore()
  }
  c.restore()
}

// Seat only mirrors the rig. Casting is stable across shows and shot order.
const complexions = [ ['#bd674c','#8f4239'], ['#ffbd91','#e88066'],
  ['#904839','#672e30'], ['#e39765','#b95e43'], ['#ffd1aa','#e89676'] ]
const wardrobe = ['#254d97','#f4515d','#139f9b','#734abc','#df7030','#137ea6','#b6336b','#54746a']
function costume(name, seat) {
  const key = name?.trim().normalize('NFC').toLowerCase()
  if (!key) return {style:seat, tone:seat, trim:gold, glasses:!seat}
  let n=2166136261
  for (const ch of key) n=Math.imul(n ^ ch.codePointAt(0),16777619)
  n=(n ^ n>>>16)>>>0
  const style=n%6
  return {style, tone:(n>>>5)%complexions.length, coat:wardrobe[(n>>>9)%wardrobe.length],
    trim:[gold,'#79ffed','#ff8899','#fff3cf'][(n>>>13)%4],
    glasses:style===0 || ((n>>>16)%4===0 && style!==1),
    width:.94+(n>>>19)%7*.02, mark:(n>>>23)%3}
}

// Targets in actor-local space. Positive X always points toward the other seat.
// Keep this renderer standalone for hosts that load it as a single module.
const directions = {
  present:   {gaze:0, tilt:-.08, brow:6, arm:-.67, wrist:.38, lean:6},
  point:     {gaze:10, tilt:.10, brow:-3, slant:-.22, arm:-.88, wrist:.14, lean:12, finger:1},
  wave:      {gaze:0, tilt:-.14, brow:7, arm:-1.19, wrist:-.22, smile:1, elbow:113},
  nod:       {gaze:8, tilt:.06, lids:.8, smile:.6, lean:7, arm:.56},
  skeptical: {gaze:10, tilt:-.17, slant:-.16, arch:12, lids:.58, frown:.84, lean:-11, arm:.55},
  surprised: {gaze:6, tilt:-.09, brow:12, lids:1.16, round:1, lean:-14, arm:-1.27, wrist:-.28, elbow:118},
  laugh:     {gaze:4, tilt:-.18, lids:0, smile:1, lean:-8, arm:-1.98, fist:1},
  think:     {gaze:-5, up:6, tilt:.16, arch:7, frown:.63, arm:-2.05, finger:1},
  concerned: {gaze:7, up:-3, tilt:.09, slant:.32, brow:4, frown:1, lean:9, arm:-1.91, fist:1},
  cheer:     {gaze:1, up:3, brow:10, tilt:-.11, smile:1, arm:-1.39, fist:1},
  deadpan:   {gaze:0, lids:.46, frown:.53, arm:.56}
}

function ease(x) {
  x = Math.min(1,Math.max(0,x))
  return x*x*(3-2*x)
}

function cue(acting, active, progress, t) {
  const id = active ? acting?.action : acting?.reaction
  const target = directions[id]
  if (!target) return {mix:0}
  const delay = active ? 0 : .14
  const enter = ease((progress-delay)/.21)
  const exit = ease((1-progress)/.19)
  const mix = enter*exit*(acting.intensity ?? 1)
  const pose = {...target, mix, dy:0, dx:0, rise:0, turn:0, wrist:target.wrist ?? 0}
  // Line position places the beat; seconds keep tremors and waves at human speed.
  switch(id) {
    case 'wave':
      pose.wrist += .46*sin(t*10)
      pose.arm += .12*sin(t*10+.7)
      break
    case 'nod': {
      const dip = (1-cos((progress-delay)*6*PI))/2
      pose.dy = 20*dip-6
      pose.turn = .09*dip
      pose.up = 4*dip
      break
    }
    case 'surprised': pose.rise = -12; pose.dy = -6; break
    case 'cheer': pose.rise = -12+9*sin(t*9); pose.arm += .16*sin(t*9-.4); break
    case 'laugh': pose.rise = 7*sin(t*15); pose.dy = 5*sin(t*15-.7); break
    case 'skeptical': pose.dx = 6*sin(t*6); break
    case 'point': pose.arm += .08*sin(t*6); break
    case 'deadpan': pose.still = true; break
  }
  return pose
}

export function drawPresenter(c,kind,item,line,progress,t,delta) {
  const {seat,actor,selected,active,moving}=item
  const acting=selected==='auto'?line.acting:{action:selected,reaction:selected}
  const pose=cue(acting,active,progress,t)
  const walking=selected==='walk'||(selected==='auto'&&moving)
  const stride=walking?sin((selected==='auto'?t+seat*.37:progress*line.duration)*2*PI):0
  performer(c,seat,active&&!line.silent,t,kind,actor.name,pose,{stride,delta})
}

function performer(c, seat, active, t, kind, name, pose, standing) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  const look = costume(name, seat%2)
  const {style, trim, glasses} = look
  const guest = style===1 || style===2 || style===4
  const {mix} = pose
  const blend = (base, target=base) => base+(target-base)*mix
  const beat = t+seat*1.73, energy = (active?(kind==='comedy'?1.28:1):.28)*(pose.still?1-mix:1)
  const bounce = energy*(4*sin(beat*5)+3*sin(beat*8.6))
  if(standing){
    c.scale(.6,.6)
    c.translate(0,-505)
    for(const side of [-1,1]) {
      const foot=standing.delta?.[side<0?'left_ankle':'right_ankle']
      const x=side*(62+standing.stride*38)+(foot?.[0]??0)*.32
      const y=487-Math.max(0,standing.stride*side)*32+(foot?.[1]??0)*.32
      path(`M${side*62} 272L${x} ${y-38}`,null,89,ink)
      path(`M${side*62} 272L${x} ${y-38}`,null,77,side<0?'#313153':'#40406b')
      box(x-46,y-21,108,37,17,ink,5)
      box(x-43,y+6,102,8,4,cream)
    }
    c.translate(0,bounce-7*Math.abs(standing.stride))
  }else{
    c.translate(seat?860:420,295+bounce)
    c.scale(seat?-1:1,1)
  }
  const [skin,shade] = complexions[look.tone]
  const coat = look.coat || ({news:['#254d97','#f4515d'],talk:['#514498','#139f9b'],comedy:['#e85442','#f5aa29'],game:['#128ba9','#fa506e'],documentary:['#54746a','#cc6c39']})[kind]?.[seat] || '#245ca6'
  const hair = ['#22203c','#882342','#38213e','#535572','#342065','#8f4224'][style]
  if(!standing){
    box(-146,100,276,268,54,'#252343',6)
    box(-135,110,254,248,48,null,3,'#57527c')
  }
  if (mix) c.translate(blend(0,pose.lean)*.4,blend(0,pose.rise))
  path('M-150 300Q-146 147 -96 129L-44 108H42L98 129Q148 145 160 300Z',grad(130,174,coat,ink),6)
  path('M-53 123L8 263L68 123Z',guest?ink:cream,4)
  path('M-41 68H40V123Q0 165 -41 123Z',shade,5)
  if(style===3) {
    path('M-40 117L6 136L50 116L30 180L6 150L-21 180Z',cream,4)
    path('M6 143Q-42 105 -32 167L6 151Q50 180 44 121Z',trim,5)
    box(-3,134,18,21,5,coat,3)
    for(let y of [177,198]) oval(8,y,4,4,ink)
  } else if(style===5 || style===2) {
    path('M-49 114Q0 161 54 113L42 202L9 260L-36 176Z',ink,4)
    for(let y of [155,174,193]) box(-34,y,84,7,3,trim)
    path('M-43 111Q0 153 50 111',null,9,trim)
  } else if(!guest) {
    path('M-13 145L9 135L29 145L17 164L33 236L6 274L-17 231L1 164Z','#ff6154',4)
    path('M-42 104L9 136L-24 166L-58 120ZM40 105L9 136L40 164L57 120Z',cream,4)
  } else {
    box(-46,118,94,48,12,ink)
    path('M-37 148Q7 215 49 146',null,3,trim); oval(7,181,7,9,trim)
  }
  path('M-44 106L9 267L-87 168L-65 153L-88 140ZM48 108L9 267L91 165L73 153L90 137Z',coat,5)
  path('M-95 149Q-124 162 -129 225M99 149Q115 156 122 174',null,6,'#ffffff50')
  path('M-87 206L-43 201L-41 213L-85 218Z',coat,3)
  oval(-60,143,7,7,trim,3)
  if(standing){
    const [dx,dy]=standing.delta?.left_wrist??[0,0]
    const x=-146+standing.stride*22+dx*.28,y=292+dy*.28
    path(`M-100 171L${x} ${y}`,null,68,ink)
    path(`M-100 171L${x} ${y}`,null,57,coat)
    oval(x,y+20,30,34,skin,5)
  }

  // Head pivot and delayed secondary motion.
  c.save(); c.translate(energy*5*sin(beat*3),bounce*.55)
  if(standing?.delta)c.rotate(standing.delta.head_angle*PI/180)
  if (mix) {
    c.translate(blend(0,pose.lean)+mix*pose.dx, mix*pose.dy)
    c.rotate(blend(0,pose.tilt)+mix*pose.turn)
  }
  c.rotate((guest?-.034:.018)+energy*.058*sin(beat*3.9-.4))
  c.scale(look.width ?? 1,1)
  if(style===1) path('M-124 73C-103 39 -157 -90 -52 -124C95 -161 119 -50 112 23Q108 69 131 86Q94 121 7 108Q-90 125 -134 92Z',hair,6)
  if(style===2) {
    path('M-92 61Q-141 69 -137 17Q-174 -5 -145 -45Q-171 -90 -129 -105Q-125 -153 -74 -137Q-44 -174 -5 -149Q41 -174 60 -140Q109 -151 114 -111Q157 -97 135 -58Q162 -19 131 3Q143 50 87 56Z',hair,6)
    for(let [x,y] of [[-134,-60],[-112,-96],[-64,-122],[2,-131],[68,-115],[109,-79]])
      path(`M${x} ${y}q5 -17 25 -10`,null,7,'#694065')
  }
  if(style===4) {
    path('M-124 88L-110 -43Q-92 -142 15 -125Q121 -119 116 -21L124 80L72 98L-83 102Z',hair,6)
    path('M-110 75L-103 22L-97 78Z','#8763dd')
  }
  path('M-88 -26Q-90 -107 13 -104Q101 -107 99 -21L102 24Q97 96 27 107Q-61 112 -81 38Z',skin,6)
  path('M-83 -22Q-64 109 58 92Q-44 132 -81 38Z',shade)
  oval(-82,18,24,27,skin,5)
  path('M-94 15Q-91 3 -78 17L-85 27',null,4,shade)
  if(style===2) {
    path('M-93 -7Q-119 -49 -90 -85Q-48 -126 4 -109Q69 -125 100 -72Q117 -28 77 -58Q52 -43 35 -72Q0 -49 -19 -73Q-39 -46 -65 -61L-69 -4Z',hair,5)
    path('M-105 -54Q-55 -147 83 -96',null,10,trim)
    path('M-83 37L-68 61L-83 78L-99 61Z',trim,4); oval(-83,42,6,6,cream,3)
  } else if(style===3) {
    path('M-88 0Q-116 -90 -55 -106Q-32 -135 21 -114Q89 -129 105 -66L108 -14L93 -36L82 -80Q53 -93 37 -82L11 -68Q-23 -96 -49 -73L-68 6Z','#a5acc9',5)
    path('M-77 -60Q-38 -120 13 -98M30 -100Q65 -114 84 -93',null,7,'#edf1ff')
    path('M-76 13Q-49 37 -27 42Q-34 76 19 79Q69 81 69 46L100 26Q93 119 26 119Q-61 118 -76 13Z','#8186a6',5)
    path('M-32 79L-21 90M-13 90L-3 98M65 85L55 95',null,5,'#cdd4e6')
  } else if(style===4) {
    path('M-92 -5L-104 -41Q-89 -132 13 -120Q111 -117 108 -41L75 -62L58 -86L59 -62L-45 -57L-64 34L-79 2Z','#5636a2',5)
    path('M-79 -66Q-58 -104 -1 -109L-28 -70L-55 -68L-40 -88L-64 -68Z','#a581fa')
    path('M-84 -60L-56 -36M-82 -35L-58 -58',null,6,trim)
    oval(-85,38,10,10,trim,4); oval(66,35,3,3,ink)
  } else if(style===5) {
    path('M-87 -7Q-107 -47 -79 -87L-39 -72L-64 5Z',hair,5)
    path('M-84 -42L-63 -57M-79 -25L-67 -33',null,5,trim)
    path('M-78 -73L-103 -123L-66 -112L-73 -146L-24 -121Q31 -150 97 -126L71 -111L124 -96Q109 -55 30 -59Z','#ffad32',6)
    path('M-34 -96L-49 -119L1 -99L-4 -113L76 -85Z','#fff5ab')
    oval(-87,39,7,7,trim,3)
    path('M3 87L30 88L18 103Z',hair,3)
  } else if(style===1) {
    path('M-86 1C-114 -31 -117 -103 -47 -122C32 -148 97 -111 106 -54Q58 -53 40 -88Q29 -48 -61 -37L-69 7Z','#c83744',5)
    path('M-96 -39Q-85 -121 12 -115Q-59 -100 -96 -39M-53 -56Q1 -76 16 -103Q14 -70 -53 -56','#ff7350')
    oval(-88+sin(beat*5)*2,53,12,20,null,9); oval(-88+sin(beat*5)*2,53,12,20,null,5,trim)
  } else {
    path('M-89 -7Q-119 -62 -89 -90L-109 -85Q-100 -121 -51 -116C-14 -156 47 -110 93 -146L87 -124Q137 -128 110 -80C88 -45 6 -56 -45 -72Q-62 -58 -64 10L-76 12Z',hair,6)
    path('M-81 -89Q-52 -122 15 -115T87 -123Q61 -92 -4 -100Q-58 -110 -81 -89M-91 -67Q-87 -78 -70 -80L-85 -35Z','#48446b')
    path('M-34 -87Q47 -70 83 -93',null,4,'#57527e')
  }
  const blink = Math.min(1,Math.abs((beat+1.29)%3.67-1.83)*11)*blend(1,pose.lids)
  const gaze = blend((active && kind==='news'?1:8)+2*sin(beat*2),pose.gaze)
  const up = blend(0,pose.up)
  for(let x of [-23,61]) {
    const side=x<0?-1:1
    oval(x+side*8,30,17,8,'#df444451')
    if(style===1 || look.mark===1) for(let i=0;i<3;i++) oval(x+side*(9*i+1),27+4*(i%2),2,2,'#773439a6')
    if(blink<.12) {
      path(`M${x-19} 1q18 -16 38 0`,null,6)
    } else {
      c.save(); c.translate(x,-3); c.scale(1,blink)
      oval(0,0,21,24,cream,4)
      oval(gaze,-up,10,15,ink); oval(gaze-3,-7-up,3.5,4,'white')
      c.restore()
      if(guest) path(`M${x-side*20} -4q${side*12} ${-38*blink} ${side*46} ${-14*blink}`,null,5)
    }
    if(glasses && style===0) oval(x,0,35,33,'#ffffff0f',6)
    else if(glasses) box(x-35,-30,70,60,16,'#ffffff10',6)
    const brow = blend(0,pose.brow)+side*blend(0,pose.arch)
    c.save(); c.translate(x,-41-energy*(4+5*sin(beat*6+side))-brow); c.scale(side,1)
    c.rotate(blend(0,pose.slant))
    path('M-19 0Q1 -15 22 0Q1 -6 -17 7Z',hair,3); c.restore()
  }
  if(glasses) path('M-83 -6L-58 -4M12 0Q19 -6 26 0',null,6)
  if(look.mark===2) oval(-31,43,3,3,ink)
  path('M19 4L31 21Q30 26 17 26',shade,3)
  const smile = blend(0,pose.smile), frown = blend(0,pose.frown), round = blend(0,pose.round)
  const voice = active?Math.max(0,.45+.38*sin(beat*18)+.25*sin(beat*29)):0
  c.save(); c.translate(19,48+4*frown); c.scale(1-.24*voice+.21*smile-.3*frown,1)
  if(round>.2) {
    oval(0,6,9+6*round,4+11*round+5*voice,'#4d1732',4)
    oval(0,9+6*round+4*voice,8,3,'#ff6975')
  } else if(frown>.3) {
    const depth = 15-33*frown
    path(`M-26 0Q0 ${depth} 26 0Q0 ${depth+34*voice} -26 0Z`,'#4d1732',5)
  } else if(voice>.08 || smile>.28) {
    c.scale(1,Math.max(.42+voice,smile*(1+.13*sin(beat*15))))
    path('M-31 -5Q-4 2 32 -6Q22 27 0 26Q-22 26 -31 -5Z','#4d1732',4)
    path('M-25 -2Q0 3 26 -3L21 5Q0 10 -20 5Z',cream)
    path('M-14 19Q1 8 15 18Q2 30 -14 19','#ff6975')
  } else path(`M-28 -3Q0 ${15-33*frown} 29 -6`,null,5)
  c.restore(); c.restore()

  // Pull the elbows inward as both hands enter the two-shot.
  c.save(); c.translate(blend(116,pose.elbow ?? 91),blend(228,pose.arm>0?230:196))
  if(standing?.delta){
    const [x,y]=standing.delta.right_wrist
    c.rotate(Math.atan2(y*.4,110+x*.25))
  }
  const lift = active?.55+.45*sin(beat*3.7):0
  c.rotate(blend(.45-lift*1.36,pose.arm))
  path('M-25 -18Q-35 25 5 33L65 18L62 -26L1 -23',coat,5)
  box(50,-26,19,47,4,cream,4)
  if (mix) {
    c.translate(68,0); c.rotate(mix*pose.wrist); c.translate(-68,0)
  }
  const finger = blend(0,pose.finger), curl = finger+blend(0,pose.fist)
  const tip = 137-22*curl+31*finger, palm = 139-28*curl
  path(`M68 -15Q79 -19 83 ${-39+12*curl}Q92 ${-53+14*curl} 98 ${-40+10*curl}L96 -23L${tip-11} -33Q${tip+4} -36 ${tip} ${-24+7*finger}L${palm-2} ${-24+12*finger}Q${palm+10} -10 ${palm} -4Q${palm+3} 5 ${palm-16} 12Q99 26 68 13Z`,skin,5)
  path(`M${palm-2} ${-24+12*finger}l-16 5M${palm} -4l-15 5M96 -23Q106 -19 105 -10`,null,3,shade)
  c.restore(); c.restore()
}

export function drawCast(c, kind, speaker, t, cast, line, progress=.5, drawSeat) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  for(let seat=0; seat<2; seat++) {
    if(drawSeat?.(seat)) continue;
    const active = speaker===seat
    performer(c,seat,active,t,kind,cast?.[seat],cue(line?.acting,active,progress,t))
  }
  const wood = ['documentary','talk','comedy'].includes(kind)
  path('M0 527H1280V720H0Z',grad(527,193,wood?'#bc6247':'#4459a2',ink),6)
  box(0,583,1280,137,0,ink); box(0,588,1280,8,0,wood?gold:'#5be9ff')
  for(let x of [248,1032]) {
    c.save(); c.translate(x,551); c.scale(x<640?1:-1,1)
    oval(0,1,79,10,'#130f354d')
    if(kind==='game') {
      oval(0,-16,47,28,'#ff344e',5); oval(-12,-31,16,5,'#ffad97')
      box(-58,-9,116,16,6,gold,5)
    } else {
      oval(-38,-34,19,17,null,15); oval(-38,-34,19,17,null,8,cream)
      box(-33,-66,66,67,12,cream,5); box(13,-61,12,57,6,'#d7dae9')
      oval(0,-62,32,7,'#653638',4)
      c.translate(76,0)
      oval(0,0,38,7,ink); box(-6,-65,12,63,4,'#9da9d0',4)
      c.translate(0,-72); c.rotate(.34)
      path('M-30 -3V10C-30 48 30 48 30 10V-3',null,7)
      box(-22,-50,44,78,22,grad(-50,78,'#dcecff','#586285'),5)
      for(let i=0;i<5;i++) box(-15,-36+9*i,30,5,2,ink)
      oval(0,15,4,4,'#ff5856')
    }
    c.restore()
  }
  c.restore()
}

// ---------------------------------------------------------------------------
// Art-direction helpers (grounding and environment overlays). These are pure
// canvas operations layered around the existing scenery/rig artwork; the
// scenery and rig modules themselves are untouched.
function rgba(color, alpha) {
  const c = parseColor(color)
  if (!c) return `rgba(0,0,0,${alpha})`
  return `rgba(${c.r},${c.g},${c.b},${Math.max(0, Math.min(1, alpha))})`
}

const hash01 = (a, b) => {
  let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}

// Soft contact shadows and floor bounce under stage actors. `items` and
// `camera` come from stageAt()/stageCamera() at the current frame so the
// grounding follows camera moves, paths and depth order exactly.
export function drawContactShadows(ctx, items, camera, grounding) {
  if (!grounding || !items?.length || !camera) return
  const { x: cx, y: cy, zoom } = camera
  ctx.save()
  for (const item of items) {
    if (!item.actor) continue
    const px = (item.x - cx) * zoom + 640
    const py = (item.y - cy) * zoom + 360
    const rx = 106 * item.scale * zoom * (grounding.width ?? 1.3)
    const ry = 16 * item.scale * zoom * (grounding.height ?? 1.3)
    if (px + rx < -40 || px - rx > 1320 || py + ry < 0 || py - ry > 760) continue
    if (grounding.glow) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.translate(px, py)
      ctx.scale(rx * 1.9, ry * 2.6)
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      glow.addColorStop(0, rgba(grounding.glowColor ?? '#ffffff', grounding.glow * 0.55))
      glow.addColorStop(1, rgba(grounding.glowColor ?? '#ffffff', 0))
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(0, 0, 1, 0, 2 * Math.PI)
      ctx.fill()
      ctx.restore()
    }
    ctx.save()
    ctx.translate(px, py + ry * 0.18)
    ctx.scale(rx, ry)
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    const a = grounding.opacity ?? 0.3
    shade.addColorStop(0, rgba(grounding.color ?? '#0b0b16', a))
    shade.addColorStop(0.55, rgba(grounding.color ?? '#0b0b16', a * 0.55))
    shade.addColorStop(1, rgba(grounding.color ?? '#0b0b16', 0))
    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, 2 * Math.PI)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

// Environment lighting, atmosphere, tint and vignette applied to the picture
// layer (never to broadcast graphics). `env` is resolveEnvironment(look, ...).
export function drawEnvironmentOverlay(ctx, look, env, t) {
  if (!look || !env) return
  const W = 1280, H = 720
  const light = env.lightColor, light2 = look.lighting.color2 ?? env.lightColor
  const strength = env.lightStrength
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  // 1. Directional / practical lighting overlay.
  switch (look.lighting.kind) {
    case 'studio-key': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const key = ctx.createRadialGradient(640, 150, 40, 640, 210, 620)
      key.addColorStop(0, rgba(light, strength * 0.75))
      key.addColorStop(0.55, rgba(light, strength * 0.3))
      key.addColorStop(1, rgba(light, 0))
      ctx.fillStyle = key
      ctx.fillRect(0, 0, W, H)
      const floor = ctx.createLinearGradient(0, 520, 0, 720)
      floor.addColorStop(0, rgba(light, 0))
      floor.addColorStop(1, rgba(light, strength * 0.35))
      ctx.fillStyle = floor
      ctx.fillRect(0, 520, W, 200)
      ctx.restore()
      break
    }
    case 'window-shafts': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(t * 0.35 + i * 1.7) * 10
        const x = 120 + i * 190 + sway
        const g = ctx.createLinearGradient(x, 0, x + 300, 720)
        g.addColorStop(0, rgba(i === 1 ? light2 : light, strength * (0.55 - i * 0.1)))
        g.addColorStop(0.7, rgba(light, strength * 0.14))
        g.addColorStop(1, rgba(light, 0))
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(x, -10)
        ctx.lineTo(x + 150, -10)
        ctx.lineTo(x + 500, 730)
        ctx.lineTo(x + 310, 730)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
      break
    }
    case 'neon': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.7)
      const left = ctx.createRadialGradient(90, 300, 10, 90, 300, 520)
      left.addColorStop(0, rgba(light, strength * 0.8 * pulse))
      left.addColorStop(1, rgba(light, 0))
      ctx.fillStyle = left
      ctx.fillRect(0, 0, 700, H)
      const right = ctx.createRadialGradient(1190, 330, 10, 1190, 330, 520)
      right.addColorStop(0, rgba(light2, strength * 0.8 * pulse))
      right.addColorStop(1, rgba(light2, 0))
      ctx.fillStyle = right
      ctx.fillRect(580, 0, 700, H)
      ctx.restore()
      break
    }
    case 'blinds': {
      ctx.save()
      ctx.translate(360, 210)
      ctx.rotate(-0.3)
      ctx.globalCompositeOperation = 'multiply'
      ctx.fillStyle = rgba(light, Math.min(0.75, strength * 1.5))
      for (let i = -8; i < 14; i++) ctx.fillRect(-520, i * 46, 1100, 21)
      ctx.globalCompositeOperation = 'screen'
      ctx.fillStyle = rgba(light2, strength * 0.28)
      for (let i = -8; i < 14; i++) ctx.fillRect(-520, i * 46 + 27, 1100, 9)
      ctx.restore()
      break
    }
    case 'crt-bloom': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const top = ctx.createLinearGradient(0, 0, 0, 300)
      top.addColorStop(0, rgba(light, strength * 0.75))
      top.addColorStop(1, rgba(light, 0))
      ctx.fillStyle = top
      ctx.fillRect(0, 0, W, 300)
      const glow = ctx.createRadialGradient(640, 360, 80, 640, 360, 700)
      glow.addColorStop(0, rgba(light2, strength * 0.35))
      glow.addColorStop(1, rgba(light2, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
      break
    }
    case 'cel-light': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const off = Math.sin(t * 0.25) * 6
      ctx.fillStyle = rgba(light, strength * 0.62)
      ctx.beginPath()
      ctx.moveTo(700 + off, -10)
      ctx.lineTo(1290, -10)
      ctx.lineTo(1290, 260 + off)
      ctx.lineTo(420 + off, 740)
      ctx.lineTo(250 + off, 740)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = rgba(light2, strength * 0.32)
      ctx.beginPath()
      ctx.moveTo(980, -10)
      ctx.lineTo(1290, -10)
      ctx.lineTo(1290, 140)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      break
    }
    case 'lamp-pool': {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      const pool = ctx.createRadialGradient(640, 520, 20, 640, 480, 460)
      pool.addColorStop(0, rgba(light, strength * 0.8))
      pool.addColorStop(1, rgba(light, 0))
      ctx.fillStyle = pool
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
      break
    }
  }
  // 2. Palette tint wash.
  if (env.tint && env.tintStrength > 0) {
    ctx.save()
    ctx.globalCompositeOperation = env.tintMode || 'soft-light'
    ctx.fillStyle = rgba(env.tint, env.tintStrength)
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
  }
  // 3. Atmosphere.
  const air = look.atmosphere
  const density = Math.round((air.density ?? 0) * (env.atmosphereDensity > 0 ? 1 : 0))
  const opacity = (air.opacity ?? 0) * (air.kind === 'halftone' ? 1 : 1)
  if (air.kind === 'scanlines') {
    ctx.save()
    ctx.fillStyle = rgba(air.color, air.opacity ?? 0.1)
    for (let y = 1; y < H; y += Math.max(2, Math.round(air.density ?? 4))) ctx.fillRect(0, y, W, 1.4)
    ctx.restore()
  } else if (air.kind === 'halftone') {
    ctx.save()
    ctx.fillStyle = rgba(air.color, air.opacity ?? 0.14)
    const step = 26
    for (let gy = 0; gy < H / step; gy++) for (let gx = 0; gx < W / step; gx++) {
      const x = gx * step + step / 2, y = gy * step + step / 2
      // Dots gather in two opposing corners, leaving faces and captions clean.
      const d1 = Math.hypot(x, y), d2 = Math.hypot(W - x, H - y)
      const near = Math.min(d1, d2)
      if (near > 330) continue
      const r = 1.2 + 3.8 * (1 - near / 330)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()
  } else if (air.kind === 'grain') {
    ctx.save()
    const frame = Math.floor(t * (air.speed ?? 10))
    ctx.fillStyle = rgba(air.color, opacity)
    for (let i = 0; i < density; i++) {
      const x = Math.floor(hash01(i * 3 + 1, frame) * W)
      const y = Math.floor(hash01(i * 3 + 2, frame + 7) * H)
      const w = 1 + Math.floor(hash01(i * 3 + 3, frame + 19) * 2)
      ctx.fillRect(x, y, w, 1)
    }
    ctx.restore()
  } else if (air.kind && air.kind !== 'none' && density > 0) {
    ctx.save()
    const rise = air.kind === 'dust' || air.kind === 'haze' || air.kind === 'sparkle'
    for (let i = 0; i < density; i++) {
      const seedX = hash01(i, 11), seedY = hash01(i, 23), seedS = hash01(i, 37)
      const speed = air.speed ?? 8
      const x = (seedX * W + Math.sin(t * 0.35 + i * 1.9) * (air.kind === 'sparkle' ? 26 : 18) + t * (rise ? 3 : 0)) % W
      let y = seedY * H + (rise ? -t * speed : t * speed) * (0.4 + seedS * 0.8)
      y = ((y % H) + H) % H
      const twinkle = air.kind === 'sparkle' || air.kind === 'stars' ? 0.45 + 0.55 * Math.abs(Math.sin(t * (1.2 + seedS * 2) + i)) : 1
      const radius = air.kind === 'sparkle' || air.kind === 'stars' ? 1 + seedS * 1.8 : 0.8 + seedS * 2.2
      ctx.fillStyle = rgba(air.color, opacity * twinkle * (0.5 + seedS * 0.5))
      ctx.beginPath()
      ctx.arc((x + W) % W, y, radius, 0, 2 * Math.PI)
      ctx.fill()
    }
    ctx.restore()
  }
  // 4. Vignette.
  if (env.vignette > 0) {
    ctx.save()
    const g = ctx.createRadialGradient(640, 360, 330, 640, 360, 760)
    g.addColorStop(0, rgba(look.vignette.color, 0))
    g.addColorStop(0.62, rgba(look.vignette.color, env.vignette * 0.35))
    g.addColorStop(1, rgba(look.vignette.color, env.vignette))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
  }
  ctx.restore()
}

export function productionPalette(lookOrId) {
  const look = typeof lookOrId === 'string' ? getArtDirection(lookOrId) : lookOrId;
  if (!look) {
    return { key: '#ffe2b0', fill: '#8fb4d8', shadow: '#1a1424', floor: '#3a3348', accent: '#56efdb', paper: '#fff6df' };
  }
  return {
    key: look.lighting.color,
    fill: look.lighting.color2 ?? look.grade.tint,
    shadow: look.grounding.color,
    floor: mixHex(look.grounding.color, look.graphics.panel, 0.35),
    accent: look.graphics.stroke,
    paper: look.graphics.paper,
    tint: look.grade.tint,
  };
}

export function depthLayers(lookOrId) {
  const look = typeof lookOrId === 'string' ? getArtDirection(lookOrId) : lookOrId;
  const haze = look?.atmosphere?.opacity ?? 0.08;
  return Object.freeze({
    background: { parallax: 0.18, haze: Math.min(0.28, haze + 0.06), contrast: 0.92 },
    midground: { parallax: 0.55, haze: haze * 0.5, contrast: 1 },
    foreground: { parallax: 1, haze: 0, contrast: 1.04 },
  });
}

export function characterHarmonize(lookOrId) {
  const look = typeof lookOrId === 'string' ? getArtDirection(lookOrId) : lookOrId;
  return {
    preserveArtwork: true,
    distort: false,
    washOut: false,
    ambientTint: look ? mixHex('#ffffff', look.grade.tint, 0.12) : '#ffffff',
    tintStrength: look ? Math.min(0.12, (look.grade.tintStrength ?? 0.08) * 0.7) : 0,
    floorShadow: look?.grounding ?? { opacity: 0.3, width: 1.3, height: 1.3, color: '#101018' },
  };
}

export function reviseArtDirection(current, request = '') {
  const text = String(request ?? '').toLowerCase();
  const rules = [
    [/illustrated[- ]cartoon|saturday[- ]morning|cartoon/, 'illustrated-cartoon'],
    [/retro[- ]sci-?fi|retro science/, 'retro-scifi'],
    [/noir|mystery/, 'noir-mystery'],
    [/local[- ]tv|community television|public access/, 'local-tv'],
    [/documentary|observational/, 'documentary'],
    [/sitcom|multi-?cam/, 'sitcom'],
    [/educational|classroom|explainer/, 'educational'],
    [/graphic[- ]novel|comic/, 'graphic-novel'],
    [/children'?s|kids tv/, 'childrens-tv'],
    [/cinematic|prestige drama/, 'cinematic-drama'],
  ];
  for (const [pattern, id] of rules) if (pattern.test(text)) return normalizeArtDirection(id);
  if (typeof current === 'string' && current) return normalizeArtDirection(current);
  return 'default';
}

export function visualDirectionPack() {
  return {
    version: '1.0.0',
    kind: 'visual-direction-pack',
    profiles: visualDirectionIds.map(id => {
      const look = getArtDirection(id);
      return {
        id, canonical: look.id, name: look.name, tagline: look.tagline,
        palette: productionPalette(look), depth: depthLayers(look), harmonize: characterHarmonize(look),
      };
    }),
  };
}
