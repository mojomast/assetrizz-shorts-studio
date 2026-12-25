// Constrained declarative vector artwork for Asset Forge, the creative library
// and the stage renderer.
//
// A vector document is plain JSON:
//   {version: 1, width, height, items: [shape | group | text ...]}
// Shapes are rect, roundRect, circle, ellipse, polygon, polyline and path
// (safe absolute/relative M/L/H/V/C/Q/Z subset). Text uses local/system font
// stacks only. Paint is a hex colour (#rgb, #rrggbb, #rrggbbaa), "none" or a
// linear/radial gradient created from validated stops. Groups nest up to four
// levels. Animation is declarative (steam, snow, sway, shine, pulse, float,
// flicker, spin, blink) and evaluated as a pure function of time.
//
// There is no HTML/SVG DOM usage, no eval, no external URL, no image loading
// and no script execution. This module is isomorphic: browser modules import
// it through /lib/vector-art.mjs and Node imports it directly.

export const VECTOR_VERSION = 1;
export const VECTOR_LIMITS = Object.freeze({
  minSize: 16, maxSize: 2048, maxItems: 160, maxGroupDepth: 4, maxText: 80,
  maxPathChars: 1200, maxPathCommands: 160, maxPoints: 128, maxStops: 8,
  maxColors: 48, maxGradients: 24, maxImportItems: 96, maxImportBytes: 12000,
  minTextContrast: 3.0
});

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const ID_RE = /^[A-Za-z][\w-]{0,31}$/;
const COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FONTS = Object.freeze({
  sans: 'Arial, Helvetica, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Consolas, "Courier New", monospace'
});
const FONT_NAMES = ['sans', 'serif', 'mono'];
const WEIGHTS = ['normal', 'bold'];
const ALIGNS = ['left', 'center', 'right'];
const ANIM_DEFAULTS = Object.freeze({
  steam: {speed: 0.5, amplitude: 44, phase: 0},
  snow: {speed: 0.32, amplitude: 46, phase: 0},
  sway: {speed: 0.35, amplitude: 3, phase: 0},
  shine: {speed: 0.6, amplitude: 24, phase: 0},
  pulse: {speed: 0.5, amplitude: 6, phase: 0},
  float: {speed: 0.4, amplitude: 6, phase: 0},
  flicker: {speed: 1.2, amplitude: 20, phase: 0},
  spin: {speed: 0.4, amplitude: 1, phase: 0},
  blink: {speed: 0.8, amplitude: 0, phase: 0}
});
export const VECTOR_ANIMATIONS = Object.freeze(Object.keys(ANIM_DEFAULTS));

function fail(message) {
  throw new Error(`Vector art: ${message}`);
}
function record(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function assertKeys(value, allowed, label) {
  if (!record(value)) fail(`${label} must be an object`);
  for (const key of Object.keys(value)) {
    if (UNSAFE_KEYS.has(key) || !allowed.includes(key)) fail(`Unexpected ${label} field "${key}"`);
  }
}
function number(value, label, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${label} must be a finite number from ${min} to ${max}`);
  }
  return value;
}
function integer(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) fail(`${label} must be an integer from ${min} to ${max}`);
  return value;
}
function bool(value, label) {
  if (typeof value !== 'boolean') fail(`${label} must be true or false`);
  return value;
}
function hex(value, label = 'color') {
  if (typeof value !== 'string' || !COLOR_RE.test(value.trim())) fail(`${label} must be a hex color #rgb, #rrggbb or #rrggbbaa`);
  let digits = value.trim().toLowerCase().slice(1);
  if (digits.length === 3) digits = digits.split('').map(c => c + c).join('');
  return `#${digits}`;
}
function identifier(value, label = 'id') {
  if (typeof value !== 'string' || !ID_RE.test(value)) fail(`${label} must match [A-Za-z][A-Za-z0-9_-]{0,31}`);
  return value;
}

export function hexToRgba(value) {
  const color = hex(value);
  const digits = color.slice(1);
  const r = parseInt(digits.slice(0, 2), 16);
  const g = parseInt(digits.slice(2, 4), 16);
  const b = parseInt(digits.slice(4, 6), 16);
  const a = digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1;
  return {r, g, b, a};
}
function colorAlpha(color) {
  const digits = color.slice(1);
  return digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1;
}
function withAlpha(color, alpha) {
  const base = hex(color).slice(0, 7);
  const a = Math.max(0, Math.min(1, colorAlpha(color) * alpha));
  return base + Math.round(a * 255).toString(16).padStart(2, '0');
}
function composite(fg, bg) {
  const f = hexToRgba(fg), b = hexToRgba(bg);
  const a = f.a + b.a * (1 - f.a);
  if (a <= 0) return {r: 0, g: 0, b: 0, a: 0};
  return {
    r: (f.r * f.a + b.r * b.a * (1 - f.a)) / a,
    g: (f.g * f.a + b.g * b.a * (1 - f.a)) / a,
    b: (f.b * f.a + b.b * b.a * (1 - f.a)) / a, a
  };
}
function srgbChannel(value) {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
export function relativeLuminance(color) {
  const {r, g, b} = hexToRgba(color);
  return 0.2126 * srgbChannel(r) + 0.7152 * srgbChannel(g) + 0.0722 * srgbChannel(b);
}
export function contrastRatio(a, b) {
  const la = relativeLuminance(a), lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

// ---------------------------------------------------------------------------
// Paint and animation normalization
// ---------------------------------------------------------------------------
function normalizeStops(stops, label) {
  if (!Array.isArray(stops) || stops.length < 2 || stops.length > VECTOR_LIMITS.maxStops) {
    fail(`${label} requires 2â€“${VECTOR_LIMITS.maxStops} gradient stops`);
  }
  let last = -1;
  return stops.map((stop, index) => {
    assertKeys(stop, ['at', 'color'], `${label} stop ${index + 1}`);
    const at = number(stop.at, `${label} stop ${index + 1} at`, 0, 1);
    if (at < last) fail(`${label} stops must be in ascending offset order`);
    last = at;
    return {at, color: hex(stop.color, `${label} stop ${index + 1} color`)};
  });
}
function normalizePaint(raw, label, {allowNone = true} = {}) {
  if (typeof raw === 'string') {
    if (allowNone && raw.trim().toLowerCase() === 'none') return 'none';
    return hex(raw, label);
  }
  if (!record(raw)) fail(`${label} must be a hex color, "none" or a gradient object`);
  if (raw.type === 'linear') {
    assertKeys(raw, ['type', 'x1', 'y1', 'x2', 'y2', 'stops'], label);
    return {
      type: 'linear',
      x1: number(raw.x1, `${label} x1`, -4096, 4096), y1: number(raw.y1, `${label} y1`, -4096, 4096),
      x2: number(raw.x2, `${label} x2`, -4096, 4096), y2: number(raw.y2, `${label} y2`, -4096, 4096),
      stops: normalizeStops(raw.stops, label)
    };
  }
  if (raw.type === 'radial') {
    assertKeys(raw, ['type', 'cx', 'cy', 'r', 'stops'], label);
    return {
      type: 'radial',
      cx: number(raw.cx, `${label} cx`, -4096, 4096), cy: number(raw.cy, `${label} cy`, -4096, 4096),
      r: number(raw.r, `${label} r`, 1, 4096),
      stops: normalizeStops(raw.stops, label)
    };
  }
  fail(`${label} gradient type must be "linear" or "radial"`);
}

function normalizeAnim(raw, label) {
  assertKeys(raw, ['type', 'speed', 'amplitude', 'phase'], label);
  if (typeof raw.type !== 'string' || !Object.hasOwn(ANIM_DEFAULTS, raw.type)) {
    fail(`${label} type must be one of ${VECTOR_ANIMATIONS.join(', ')}`);
  }
  const base = ANIM_DEFAULTS[raw.type];
  return {
    type: raw.type,
    speed: raw.speed === undefined ? base.speed : number(raw.speed, `${label} speed`, 0.05, 4),
    amplitude: raw.amplitude === undefined ? base.amplitude : number(raw.amplitude, `${label} amplitude`, 0, 200),
    phase: raw.phase === undefined ? base.phase : number(raw.phase, `${label} phase`, 0, 1)
  };
}

function normalizeTransform(raw, label) {
  assertKeys(raw, ['x', 'y', 'rotate', 'scale', 'scaleX', 'scaleY'], label);
  if (raw.scale !== undefined && (raw.scaleX !== undefined || raw.scaleY !== undefined)) {
    fail(`${label} cannot combine scale with scaleX/scaleY`);
  }
  const out = {};
  const x = raw.x === undefined ? 0 : number(raw.x, `${label} x`, -4096, 4096);
  const y = raw.y === undefined ? 0 : number(raw.y, `${label} y`, -4096, 4096);
  const rotate = raw.rotate === undefined ? 0 : number(raw.rotate, `${label} rotate`, -3600, 3600);
  let sx = 1, sy = 1;
  if (raw.scale !== undefined) {
    sx = sy = number(raw.scale, `${label} scale`, 0.01, 8);
  }
  if (raw.scaleX !== undefined) sx = number(raw.scaleX, `${label} scaleX`, -8, 8);
  if (raw.scaleY !== undefined) sy = number(raw.scaleY, `${label} scaleY`, -8, 8);
  if (Math.abs(sx) < 0.01 || Math.abs(sy) < 0.01) fail(`${label} scaleX/scaleY magnitude must be at least 0.01`);
  if (x !== 0) out.x = x;
  if (y !== 0) out.y = y;
  if (rotate !== 0) out.rotate = rotate;
  if (sx !== 1) out.scaleX = sx;
  if (sy !== 1) out.scaleY = sy;
  return Object.keys(out).length ? out : undefined;
}

// ---------------------------------------------------------------------------
// Safe path subset. Only M/m L/l H/h V/v C/c Q/q Z/z are accepted. Inputs are
// converted to canonical absolute commands so rendering and hashing do not
// depend on relative shorthand or number formatting.
// ---------------------------------------------------------------------------
const PATH_ARITY = {M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0};
function fmtNumber(value) {
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}
export function normalizePathData(d) {
  if (typeof d !== 'string') fail('path d must be text');
  const source = d.trim();
  if (!source) fail('path d cannot be empty');
  if (source.length > VECTOR_LIMITS.maxPathChars) fail(`path d exceeds ${VECTOR_LIMITS.maxPathChars} characters`);
  const tokens = [];
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === ',') { i++; continue; }
    if (/[A-Za-z]/.test(ch)) {
      if (!'MLHVQCZmlhvqcz'.includes(ch)) fail(`path command "${ch}" is not in the safe subset (M L H V C Q Z)`);
      tokens.push(ch); i++; continue;
    }
    if (!/[0-9+\-.]/.test(ch)) fail(`path d contains an unsupported character "${ch}"`);
    const match = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(source.slice(i, i + 32));
    if (!match) fail(`path d has an invalid number near "${source.slice(i, i + 8)}"`);
    const value = Number(match[0]);
    if (!Number.isFinite(value)) fail('path numbers must be finite');
    tokens.push(value); i += match[0].length;
  }
  if (!tokens.length) fail('path d cannot be empty');
  const commands = [];
  let pos = 0, cmd = null, x = 0, y = 0, startX = 0, startY = 0, commandCount = 0, closed = false;
  const readNumber = label => {
    if (pos >= tokens.length || typeof tokens[pos] !== 'number') fail(`path ${label} is missing a number`);
    return tokens[pos++];
  };
  while (pos < tokens.length) {
    const token = tokens[pos];
    if (typeof token === 'string') {
      pos++;
      cmd = token;
      if (cmd === 'Z' || cmd === 'z') {
        if (!commands.length) fail('path Z requires a preceding subpath');
        commands.push('Z'); x = startX; y = startY; cmd = null; closed = true; continue;
      }
      if (!commands.length && cmd !== 'M' && cmd !== 'm') fail('path d must start with M');
      if (closed && cmd !== 'M' && cmd !== 'm') fail('path d must restart with M after Z');
      closed = false;
    } else {
      if (!cmd) fail(closed ? 'path d must restart with M after Z' : 'path d must start with a move command (M)');
      if (cmd === 'M') cmd = 'L';
      else if (cmd === 'm') cmd = 'l';
    }
    const upper = cmd.toUpperCase();
    const relative = cmd !== upper;
    const arity = PATH_ARITY[upper];
    const args = [];
    for (let n = 0; n < arity; n++) args.push(readNumber(`${cmd} argument ${n + 1}`));
    commandCount++;
    if (commandCount > VECTOR_LIMITS.maxPathCommands) fail(`path d exceeds ${VECTOR_LIMITS.maxPathCommands} commands`);
    const ox = relative ? x : 0, oy = relative ? y : 0;
    if (upper === 'M' || upper === 'L') {
      x = args[0] + ox; y = args[1] + oy;
      if (Math.abs(x) > 8192 || Math.abs(y) > 8192) fail('path coordinates are out of range');
      commands.push(`${upper} ${fmtNumber(x)} ${fmtNumber(y)}`);
      if (upper === 'M') { startX = x; startY = y; }
    } else if (upper === 'H') {
      x = args[0] + ox;
      if (Math.abs(x) > 8192) fail('path coordinates are out of range');
      commands.push(`H ${fmtNumber(x)}`);
    } else if (upper === 'V') {
      y = args[0] + oy;
      if (Math.abs(y) > 8192) fail('path coordinates are out of range');
      commands.push(`V ${fmtNumber(y)}`);
    } else if (upper === 'C') {
      const pts = [];
      for (let p = 0; p < 3; p++) {
        const px = args[p * 2] + ox, py = args[p * 2 + 1] + oy;
        if (Math.abs(px) > 8192 || Math.abs(py) > 8192) fail('path coordinates are out of range');
        pts.push(fmtNumber(px), fmtNumber(py));
      }
      x = args[4] + ox; y = args[5] + oy;
      if (Math.abs(x) > 8192 || Math.abs(y) > 8192) fail('path coordinates are out of range');
      commands.push(`C ${pts.join(' ')}`);
    } else if (upper === 'Q') {
      const pts = [];
      for (let p = 0; p < 2; p++) {
        const px = args[p * 2] + ox, py = args[p * 2 + 1] + oy;
        if (Math.abs(px) > 8192 || Math.abs(py) > 8192) fail('path coordinates are out of range');
        pts.push(fmtNumber(px), fmtNumber(py));
      }
      x = args[2] + ox; y = args[3] + oy;
      if (Math.abs(x) > 8192 || Math.abs(y) > 8192) fail('path coordinates are out of range');
      commands.push(`Q ${pts.join(' ')}`);
    }
  }
  if (!commands.length) fail('path d has no drawable commands');
  return commands.join(' ');
}

function normalizePoints(raw, label, min, max) {
  if (!Array.isArray(raw) || raw.length < min || raw.length > VECTOR_LIMITS.maxPoints) {
    fail(`${label} requires ${min}â€“${VECTOR_LIMITS.maxPoints} points`);
  }
  return raw.map((point, index) => {
    if (!Array.isArray(point) || point.length !== 2) fail(`${label} point ${index + 1} must be [x, y]`);
    return [number(point[0], `${label} point ${index + 1} x`, -4096, 4096),
      number(point[1], `${label} point ${index + 1} y`, -4096, 4096)];
  });
}

const GEOMETRY_KEYS = {
  rect: ['x', 'y', 'w', 'h'],
  roundRect: ['x', 'y', 'w', 'h', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  polygon: ['points'],
  polyline: ['points'],
  path: ['d']
};
const PAINT_KEYS = ['fill', 'stroke', 'strokeWidth', 'opacity', 'transform', 'anim', 'id'];
const TEXT_KEYS = ['kind', 'text', 'x', 'y', 'size', 'fill', 'font', 'weight', 'align', 'maxWidth', 'opacity', 'transform', 'anim', 'id'];
const GROUP_KEYS = ['kind', 'items', 'opacity', 'transform', 'anim', 'id'];

function normalizeShape(raw, kind, label, depth) {
  const keys = ['kind', ...GEOMETRY_KEYS[kind], ...PAINT_KEYS];
  assertKeys(raw, keys, label);
  const item = {kind};
  if (kind === 'rect') {
    item.x = number(raw.x, `${label} x`, -4096, 4096); item.y = number(raw.y, `${label} y`, -4096, 4096);
    item.w = number(raw.w, `${label} w`, 0, 4096); item.h = number(raw.h, `${label} h`, 0, 4096);
  } else if (kind === 'roundRect') {
    item.x = number(raw.x, `${label} x`, -4096, 4096); item.y = number(raw.y, `${label} y`, -4096, 4096);
    item.w = number(raw.w, `${label} w`, 0, 4096); item.h = number(raw.h, `${label} h`, 0, 4096);
    const rx = raw.rx === undefined ? 0 : number(raw.rx, `${label} rx`, 0, 2048);
    const ry = raw.ry === undefined ? rx : number(raw.ry, `${label} ry`, 0, 2048);
    item.rx = Math.min(rx, item.w / 2); item.ry = Math.min(ry, item.h / 2);
  } else if (kind === 'circle') {
    item.cx = number(raw.cx, `${label} cx`, -4096, 4096); item.cy = number(raw.cy, `${label} cy`, -4096, 4096);
    item.r = number(raw.r, `${label} r`, 0, 2048);
  } else if (kind === 'ellipse') {
    item.cx = number(raw.cx, `${label} cx`, -4096, 4096); item.cy = number(raw.cy, `${label} cy`, -4096, 4096);
    item.rx = number(raw.rx, `${label} rx`, 0, 2048); item.ry = number(raw.ry, `${label} ry`, 0, 2048);
  } else if (kind === 'polygon') {
    item.points = normalizePoints(raw.points, `${label} points`, 3, 128);
  } else if (kind === 'polyline') {
    item.points = normalizePoints(raw.points, `${label} points`, 2, 128);
  } else if (kind === 'path') {
    item.d = normalizePathData(raw.d);
  }
  if (raw.fill !== undefined) item.fill = normalizePaint(raw.fill, `${label} fill`);
  if (raw.stroke !== undefined) {
    if (typeof raw.stroke !== 'string') fail(`${label} stroke must be a hex color or "none"`);
    item.stroke = raw.stroke.trim().toLowerCase() === 'none' ? 'none' : hex(raw.stroke, `${label} stroke`);
  }
  if (raw.strokeWidth !== undefined) {
    if (raw.strokeWidth !== 0) item.strokeWidth = number(raw.strokeWidth, `${label} strokeWidth`, 0, 64);
  } else if (item.stroke && item.stroke !== 'none') item.strokeWidth = 2;
  return commonItem(raw, item, label);
}
function commonItem(raw, item, label) {
  if (raw.id !== undefined) item.id = identifier(raw.id, `${label} id`);
  if (raw.opacity !== undefined) {
    const opacity = number(raw.opacity, `${label} opacity`, 0, 1);
    if (opacity !== 1) item.opacity = opacity;
  }
  if (raw.transform !== undefined) {
    const transform = normalizeTransform(raw.transform, `${label} transform`);
    if (transform) item.transform = transform;
  }
  if (raw.anim !== undefined) item.anim = normalizeAnim(raw.anim, `${label} anim`);
  return item;
}

function normalizeText(raw, label, depth) {
  assertKeys(raw, TEXT_KEYS, label);
  if (typeof raw.text !== 'string') fail(`${label} text must be a string`);
  if (/[\u0000-\u001f\u007f]/.test(raw.text)) fail(`${label} text contains control characters`);
  const value = raw.text.trim();
  if (!value || value.length > VECTOR_LIMITS.maxText) fail(`${label} text must be 1â€“${VECTOR_LIMITS.maxText} characters`);
  if (raw.fill === undefined) fail(`${label} text requires fill`);
  const item = {
    kind: 'text', text: value,
    x: number(raw.x, `${label} x`, -4096, 4096), y: number(raw.y, `${label} y`, -4096, 4096),
    size: number(raw.size, `${label} size`, 6, 160),
    fill: normalizePaint(raw.fill, `${label} fill`, {allowNone: false})
  };
  if (raw.font !== undefined) {
    if (!FONT_NAMES.includes(raw.font)) fail(`${label} font must be sans, serif or mono`);
    if (raw.font !== 'sans') item.font = raw.font;
  }
  if (raw.weight !== undefined) {
    if (!WEIGHTS.includes(raw.weight)) fail(`${label} weight must be normal or bold`);
    if (raw.weight !== 'bold') item.weight = raw.weight;
  }
  if (raw.align !== undefined) {
    if (!ALIGNS.includes(raw.align)) fail(`${label} align must be left, center or right`);
    if (raw.align !== 'left') item.align = raw.align;
  }
  if (raw.maxWidth !== undefined) item.maxWidth = number(raw.maxWidth, `${label} maxWidth`, 8, 4096);
  return commonItem(raw, item, label);
}

function normalizeItem(raw, label, depth, stats) {
  if (!record(raw)) fail(`${label} must be an object`);
  if (stats.items >= stats.maxItems) fail(`artwork exceeds ${stats.maxItems} items`);
  stats.items++;
  const kind = raw.kind;
  if (kind === 'group') {
    if (depth >= VECTOR_LIMITS.maxGroupDepth) fail(`group nesting exceeds ${VECTOR_LIMITS.maxGroupDepth} levels`);
    assertKeys(raw, GROUP_KEYS, label);
    if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > stats.maxItems) {
      fail(`${label} items must contain 1â€“${stats.maxItems} entries`);
    }
    const item = {kind: 'group'};
    const base = {...raw};
    delete base.items;
    commonItem(base, item, label);
    item.items = raw.items.map((child, index) => normalizeItem(child, `${label}.${index + 1}`, depth + 1, stats));
    return item;
  }
  if (kind === 'text') return normalizeText(raw, label, depth);
  if (typeof kind === 'string' && Object.hasOwn(GEOMETRY_KEYS, kind)) return normalizeShape(raw, kind, label, depth);
  fail(`${label} has unknown item kind ${JSON.stringify(kind)}`);
}

function collectStats(art) {
  const colors = new Set();
  let gradients = 0;
  function paint(p) {
    if (!p || typeof p === 'string') { if (p && p !== 'none') colors.add(p); return; }
    gradients++;
    for (const stop of p.stops) colors.add(stop.color);
  }
  function walk(item) {
    if (item.fill !== undefined) paint(item.fill);
    if (item.stroke !== undefined && item.stroke !== 'none') colors.add(item.stroke);
    if (item.kind === 'group') item.items.forEach(walk);
  }
  art.items.forEach(walk);
  return {colors: [...colors].sort(), gradients};
}

// Validate and normalize a raw vector document. Idempotent: normalizing an
// already-normalized document returns an identical object.
export function normalizeVectorArt(raw, {maxItems = VECTOR_LIMITS.maxItems, label = 'artwork'} = {}) {
  assertKeys(raw, ['version', 'width', 'height', 'items'], label);
  if (raw.version !== undefined && raw.version !== VECTOR_VERSION) fail(`${label} version must be ${VECTOR_VERSION}`);
  const width = number(raw.width, `${label} width`, VECTOR_LIMITS.minSize, VECTOR_LIMITS.maxSize);
  const height = number(raw.height, `${label} height`, VECTOR_LIMITS.minSize, VECTOR_LIMITS.maxSize);
  if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > maxItems) {
    fail(`${label} items must contain 1â€“${maxItems} entries`);
  }
  const stats = {items: 0, maxItems};
  const items = raw.items.map((item, index) => normalizeItem(item, `${label} item ${index + 1}`, 0, stats));
  const art = {version: VECTOR_VERSION, width, height, items};
  const counts = collectStats(art);
  if (counts.colors.length > VECTOR_LIMITS.maxColors) {
    fail(`${label} uses ${counts.colors.length} colors; the limit is ${VECTOR_LIMITS.maxColors}`);
  }
  if (counts.gradients > VECTOR_LIMITS.maxGradients) fail(`${label} uses more than ${VECTOR_LIMITS.maxGradients} gradients`);
  return art;
}

export function isVectorArt(value) {
  try {
    normalizeVectorArt(value);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Canvas 2D renderer. Context state is always restored. All animation is a
// deterministic function of absolute time so seeking matches playback.
// ---------------------------------------------------------------------------
function animState(anim, t) {
  const cycles = anim.phase + t * anim.speed;
  const f = cycles - Math.floor(cycles);
  const angle = 2 * Math.PI * cycles;
  switch (anim.type) {
    case 'steam':
      return {dx: 8 * Math.sin(angle), dy: -anim.amplitude * f, alpha: 0.25 + 0.75 * (1 - f), scale: 0.9 + 0.25 * f};
    case 'snow':
      return {dx: anim.amplitude * 0.18 * Math.sin(angle), dy: anim.amplitude * f,
        alpha: 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(angle * 1.7))};
    case 'sway':
      return {rotate: anim.amplitude * Math.sin(angle)};
    case 'shine':
      return {dx: anim.amplitude * Math.sin(angle), alpha: 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(angle))};
    case 'pulse':
      return {scale: 1 + (anim.amplitude / 100) * Math.sin(angle)};
    case 'float':
      return {dy: anim.amplitude * Math.sin(angle)};
    case 'flicker': {
      const value = 0.72 + 0.28 * Math.sin(angle) * Math.sin(angle * 2.3 + 0.7);
      return {alpha: Math.max(0.2, Math.min(1, value))};
    }
    case 'spin':
      return {rotate: 360 * f};
    case 'blink':
      return {alpha: f < 0.5 ? 1 : 0.15};
    default:
      return {};
  }
}
function paintStyle(ctx, paint) {
  if (paint === undefined || paint === null || paint === 'none') return null;
  if (typeof paint === 'string') return paint;
  const gradient = paint.type === 'radial'
    ? ctx.createRadialGradient(paint.cx, paint.cy, 0, paint.cx, paint.cy, paint.r)
    : ctx.createLinearGradient(paint.x1, paint.y1, paint.x2, paint.y2);
  for (const stop of paint.stops) gradient.addColorStop(stop.at, stop.color);
  return gradient;
}
function roundRectPath(ctx, x, y, w, h, rx, ry) {
  rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rx, y);
  ctx.lineTo(x + w - rx, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + ry);
  ctx.lineTo(x + w, y + h - ry);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rx, y + h);
  ctx.lineTo(x + rx, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - ry);
  ctx.lineTo(x, y + ry);
  ctx.quadraticCurveTo(x, y, x + rx, y);
  ctx.closePath();
}
// Path2D-free tracing that tracks the current point for H/V.
function replayPath(ctx, d) {
  const tokens = d.split(' ');
  let i = 0, cx = 0, cy = 0;
  ctx.beginPath();
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'Z') { ctx.closePath(); continue; }
    if (cmd === 'M') { cx = Number(tokens[i++]); cy = Number(tokens[i++]); ctx.moveTo(cx, cy); }
    else if (cmd === 'L') { cx = Number(tokens[i++]); cy = Number(tokens[i++]); ctx.lineTo(cx, cy); }
    else if (cmd === 'H') { cx = Number(tokens[i++]); ctx.lineTo(cx, cy); }
    else if (cmd === 'V') { cy = Number(tokens[i++]); ctx.lineTo(cx, cy); }
    else if (cmd === 'C') {
      const x1 = Number(tokens[i++]), y1 = Number(tokens[i++]), x2 = Number(tokens[i++]), y2 = Number(tokens[i++]);
      cx = Number(tokens[i++]); cy = Number(tokens[i++]);
      ctx.bezierCurveTo(x1, y1, x2, y2, cx, cy);
    } else if (cmd === 'Q') {
      const x1 = Number(tokens[i++]), y1 = Number(tokens[i++]);
      cx = Number(tokens[i++]); cy = Number(tokens[i++]);
      ctx.quadraticCurveTo(x1, y1, cx, cy);
    } else break;
  }
}
function shapePath(ctx, item) {
  switch (item.kind) {
    case 'rect':
      ctx.beginPath(); ctx.rect(item.x, item.y, item.w, item.h); break;
    case 'roundRect':
      roundRectPath(ctx, item.x, item.y, item.w, item.h, item.rx, item.ry); break;
    case 'circle':
      ctx.beginPath(); ctx.ellipse(item.cx, item.cy, item.r, item.r, 0, 0, Math.PI * 2); break;
    case 'ellipse':
      ctx.beginPath(); ctx.ellipse(item.cx, item.cy, item.rx, item.ry, 0, 0, Math.PI * 2); break;
    case 'polygon':
    case 'polyline':
      ctx.beginPath();
      item.points.forEach(([px, py], index) => index ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
      if (item.kind === 'polygon') ctx.closePath();
      break;
    case 'path':
      replayPath(ctx, item.d); break;
  }
}
function applyTransform(ctx, item, anim) {
  const tf = item.transform;
  const x = (tf?.x ?? 0) + (anim?.dx ?? 0);
  const y = (tf?.y ?? 0) + (anim?.dy ?? 0);
  if (x || y) ctx.translate(x, y);
  const rotate = (tf?.rotate ?? 0) + (anim?.rotate ?? 0);
  if (rotate) ctx.rotate(rotate * Math.PI / 180);
  const scale = anim?.scale ?? 1;
  const sx = (tf?.scaleX ?? 1) * scale, sy = (tf?.scaleY ?? 1) * scale;
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
}
function drawVectorItem(ctx, item, t) {
  const anim = item.anim ? animState(item.anim, t) : null;
  const alpha = (item.opacity ?? 1) * (anim?.alpha ?? 1);
  if (alpha <= 0) return;
  const previousAlpha = ctx.globalAlpha;
  ctx.save();
  try {
    ctx.globalAlpha = previousAlpha * alpha;
    applyTransform(ctx, item, anim);
    if (item.kind === 'group') {
      for (const child of item.items) drawVectorItem(ctx, child, t);
      return;
    }
    if (item.kind === 'text') {
      const weight = item.weight ?? 'bold';
      ctx.font = `${weight} ${item.size}px ${FONTS[item.font ?? 'sans']}`;
      ctx.textAlign = item.align ?? 'left';
      ctx.textBaseline = 'alphabetic';
      const fill = paintStyle(ctx, item.fill);
      ctx.fillStyle = fill ?? '#000000';
      const matrix = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
      const mirrored = !!(matrix && matrix.a < 0);
      if (mirrored) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.scale(-1, 1);
        ctx.translate(-item.x, -item.y);
      }
      if (item.maxWidth !== undefined) ctx.fillText(item.text, item.x, item.y, item.maxWidth);
      else ctx.fillText(item.text, item.x, item.y);
      if (mirrored) ctx.restore();
      return;
    }
    shapePath(ctx, item);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const fill = paintStyle(ctx, item.fill);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (item.stroke && item.stroke !== 'none') {
      ctx.strokeStyle = item.stroke;
      ctx.lineWidth = item.strokeWidth ?? 2;
      ctx.stroke();
    }
  } finally {
    ctx.restore();
  }
}

// Draw a normalized (or raw, defensively normalized) document. With
// anchor:'bottom' the artwork is centered horizontally with its bottom edge on
// the caller's origin, which is the stage prop convention. With anchor:'top'
// the artwork occupies [0,width] x [0,height] in the current space.
export function drawVectorArt(ctx, art, t = 0, {anchor = 'top', shadow = false} = {}) {
  const doc = isVectorArt(art) ? art : normalizeVectorArt(art);
  const time = Number.isFinite(t) ? t : 0;
  ctx.save();
  try {
    if (anchor === 'bottom') {
      if (shadow) {
        ctx.save();
        ctx.globalAlpha *= 0.24;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(12, doc.width * 0.42), Math.max(5, Math.min(18, doc.width * 0.05)), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.translate(-doc.width / 2, -doc.height);
    }
    for (const item of doc.items) drawVectorItem(ctx, item, time);
  } finally {
    ctx.restore();
  }
}

// Draw a scene backdrop over the 1280x720 stage, covered and clipped.
export function drawVectorBackdrop(ctx, art, t = 0, {width = 1280, height = 720} = {}) {
  const doc = isVectorArt(art) ? art : normalizeVectorArt(art);
  const scale = Math.max(width / doc.width, height / doc.height);
  const offsetX = (width - doc.width * scale) / 2;
  const offsetY = (height - doc.height * scale) / 2;
  ctx.save();
  try {
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    for (const item of doc.items) drawVectorItem(ctx, item, t);
  } finally {
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Structural inspection, contrast checks and declarative repair
// ---------------------------------------------------------------------------
function paintColors(paint) {
  if (!paint || paint === 'none') return [];
  if (typeof paint === 'string') return [paint];
  return paint.stops.map(stop => stop.color);
}
function flattenItems(items, out = []) {
  for (const item of items) {
    if (item.kind === 'group') flattenItems(item.items, out);
    else out.push(item);
  }
  return out;
}
// Conservative text contrast: every text item is checked against the paint of
// the nearest preceding filled shape (the visual backing plate in flat art) and
// against every stop when gradients are involved.
export function inspectVectorArt(raw, {minContrast = VECTOR_LIMITS.minTextContrast} = {}) {
  const art = isVectorArt(raw) ? raw : normalizeVectorArt(raw);
  const flat = flattenItems(art.items);
  let backing = null;
  const checks = [], issues = [];
  let textCount = 0;
  flat.forEach((item, index) => {
    if (item.kind !== 'text') {
      if (item.fill && item.fill !== 'none') {
        const colors = paintColors(item.fill).filter(color => colorAlpha(color) > 0.2);
        if (colors.length) backing = colors;
      }
      return;
    }
    textCount++;
    const fills = paintColors(item.fill);
    const backgrounds = backing ?? ['#334155'];
    let worst = Infinity, pair;
    for (const fill of fills) for (const bg of backgrounds) {
      const ratio = contrastRatio(fill, bg);
      if (ratio < worst) { worst = ratio; pair = [fill, bg]; }
    }
    const passed = worst >= minContrast;
    const check = {index, text: item.text, contrast: Math.round(worst * 100) / 100, passed};
    checks.push(check);
    if (!passed) issues.push(`text "${item.text}" contrast ${check.contrast} is below ${minContrast}`);
    void pair;
  });
  const counts = collectStats(art);
  return {
    itemCount: flat.length, textCount, colors: counts.colors, gradients: counts.gradients,
    contrastMin: checks.length ? Math.min(...checks.map(check => check.contrast)) : null,
    contrastChecks: checks, issues, ok: issues.length === 0
  };
}

const TEXT_CANDIDATES = ['#101820', '#ffffff', '#fff3cc', '#000000', '#7a1f1f'];
function bestTextColor(backgrounds) {
  let best = '#000000', bestRatio = -1;
  for (const candidate of TEXT_CANDIDATES) {
    const ratio = Math.min(...backgrounds.map(bg => contrastRatio(candidate, bg)));
    if (ratio > bestRatio + 1e-9) { best = candidate; bestRatio = ratio; }
  }
  return {color: best, ratio: Math.round(bestRatio * 100) / 100};
}
// Declarative repair: recolor low-contrast text to a readable palette colour.
// Never mutates its input; returns a re-normalized document and a repair log.
export function repairVectorArt(raw, {minContrast = VECTOR_LIMITS.minTextContrast} = {}) {
  const art = normalizeVectorArt(isVectorArt(raw) ? raw : normalizeVectorArt(raw));
  const next = JSON.parse(JSON.stringify(art));
  const repairs = [];
  const flat = flattenItems(next.items);
  let backing = null;
  flat.forEach((item, index) => {
    if (item.kind !== 'text') {
      if (item.fill && item.fill !== 'none') {
        const colors = paintColors(item.fill).filter(color => colorAlpha(color) > 0.2);
        if (colors.length) backing = colors;
      }
      return;
    }
    const fills = paintColors(item.fill);
    const backgrounds = backing ?? ['#334155'];
    let worst = Infinity;
    for (const fill of fills) for (const bg of backgrounds) worst = Math.min(worst, contrastRatio(fill, bg));
    if (worst >= minContrast) return;
    const best = bestTextColor(backgrounds);
    repairs.push({
      index, kind: 'contrast', text: item.text,
      from: typeof item.fill === 'string' ? item.fill : 'gradient',
      to: best.color, contrastBefore: Math.round(worst * 100) / 100, contrastAfter: best.ratio
    });
    item.fill = best.color;
  });
  // If a gradient stop was the backing, bestTextColor covers it; re-normalize.
  return {art: normalizeVectorArt(next), repairs};
}

// ---------------------------------------------------------------------------
// Safe static SVG export from a validated document
// ---------------------------------------------------------------------------
function xmlEscape(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function numStr(value) {
  return fmtNumber(value);
}
export function exportVectorSvg(raw, {title = ''} = {}) {
  const art = normalizeVectorArt(isVectorArt(raw) ? raw : normalizeVectorArt(raw));
  const defs = [];
  let gradientId = 0;
  function colorAttrs(color, prefix) {
    const digits = color.slice(1);
    if (digits.length === 8) {
      return ` ${prefix}="${color.slice(0, 7)}" ${prefix}-opacity="${Math.round(parseInt(digits.slice(6), 16) / 255 * 1000) / 1000}"`;
    }
    return ` ${prefix}="${color}"`;
  }
  function paintAttr(paint) {
    if (paint === undefined || paint === 'none') return ' fill="none"';
    if (typeof paint === 'string') return colorAttrs(paint, 'fill');
    const id = `g${++gradientId}`;
    const stops = paint.stops.map(stop => `<stop offset="${stop.at}"${colorAttrs(stop.color, 'stop-color')}/>`).join('');
    if (paint.type === 'linear') {
      defs.push(`<linearGradient id="${id}" x1="${numStr(paint.x1)}" y1="${numStr(paint.y1)}" x2="${numStr(paint.x2)}" y2="${numStr(paint.y2)}">${stops}</linearGradient>`);
    } else {
      defs.push(`<radialGradient id="${id}" cx="${numStr(paint.cx)}" cy="${numStr(paint.cy)}" r="${numStr(paint.r)}">${stops}</radialGradient>`);
    }
    return ` fill="url(#${id})"`;
  }
  function attrs(item) {
    let out = '';
    const tf = item.transform;
    if (tf) {
      const parts = [];
      if (tf.x || tf.y) parts.push(`translate(${numStr(tf.x ?? 0)} ${numStr(tf.y ?? 0)})`);
      if (tf.rotate) parts.push(`rotate(${numStr(tf.rotate)})`);
      if ((tf.scaleX ?? 1) !== 1 || (tf.scaleY ?? 1) !== 1) parts.push(`scale(${numStr(tf.scaleX ?? 1)} ${numStr(tf.scaleY ?? 1)})`);
      if (parts.length) out += ` transform="${parts.join(' ')}"`;
    }
    if (item.opacity !== undefined) out += ` opacity="${item.opacity}"`;
    return out;
  }
  function paintAttrs(item) {
    let out = paintAttr(item.fill);
    if (item.stroke && item.stroke !== 'none') {
      out += colorAttrs(item.stroke, 'stroke') + ` stroke-width="${item.strokeWidth ?? 2}" stroke-linejoin="round" stroke-linecap="round"`;
    }
    return out;
  }
  function render(item) {
    const extra = attrs(item);
    switch (item.kind) {
      case 'group':
        return `<g${extra}>${item.items.map(render).join('')}</g>`;
      case 'rect':
        return `<rect x="${numStr(item.x)}" y="${numStr(item.y)}" width="${numStr(item.w)}" height="${numStr(item.h)}"${paintAttrs(item)}${extra}/>`;
      case 'roundRect':
        return `<rect x="${numStr(item.x)}" y="${numStr(item.y)}" width="${numStr(item.w)}" height="${numStr(item.h)}" rx="${numStr(item.rx)}" ry="${numStr(item.ry)}"${paintAttrs(item)}${extra}/>`;
      case 'circle':
        return `<circle cx="${numStr(item.cx)}" cy="${numStr(item.cy)}" r="${numStr(item.r)}"${paintAttrs(item)}${extra}/>`;
      case 'ellipse':
        return `<ellipse cx="${numStr(item.cx)}" cy="${numStr(item.cy)}" rx="${numStr(item.rx)}" ry="${numStr(item.ry)}"${paintAttrs(item)}${extra}/>`;
      case 'polygon':
      case 'polyline':
        return `<${item.kind} points="${item.points.map(p => `${numStr(p[0])},${numStr(p[1])}`).join(' ')}"${paintAttrs(item)}${extra}/>`;
      case 'path':
        return `<path d="${item.d}"${paintAttrs(item)}${extra}/>`;
      case 'text': {
        const family = item.font === 'serif' ? 'serif' : item.font === 'mono' ? 'monospace' : 'sans-serif';
        const anchor = item.align === 'center' ? 'middle' : item.align === 'right' ? 'end' : 'start';
        return `<text x="${numStr(item.x)}" y="${numStr(item.y)}" font-family="${family}" font-size="${numStr(item.size)}" font-weight="${item.weight ?? 'bold'}" text-anchor="${anchor}"${paintAttr(item.fill)}${extra}>${xmlEscape(item.text)}</text>`;
      }
      default:
        return '';
    }
  }
  const body = art.items.map(render).join('');
  const titleTag = title ? `<title>${xmlEscape(String(title).slice(0, 120))}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${art.width}" height="${art.height}" viewBox="0 0 ${art.width} ${art.height}">` +
    titleTag + (defs.length ? `<defs>${defs.join('')}</defs>` : '') + body + '</svg>';
}

// ---------------------------------------------------------------------------
// Strict sanitizer/importer for simple SVG input. It is a whitelist tokenizer,
// not a browser DOM parser: it never executes or fetches anything. Only basic
// shapes, groups, text, local gradients and the safe path subset survive.
// Rejected: scripts, event handlers, foreignObject, images/use/href, style and
// external url() references, DOCTYPE/entities, animations and unknown markup.
// ---------------------------------------------------------------------------
const SVG_TAGS = new Set(['svg', 'g', 'defs', 'lineargradient', 'radialgradient', 'stop', 'rect', 'circle',
  'ellipse', 'polygon', 'polyline', 'path', 'text']);
const SVG_ATTRS = new Set(['id', 'xmlns', 'width', 'height', 'viewbox', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
  'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity',
  'stroke-opacity', 'transform', 'font-size', 'font-weight', 'font-family', 'text-anchor', 'offset',
  'stop-color', 'stop-opacity']);
const NAMED_COLORS = Object.freeze({
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00',
  orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', grey: '#808080', gray: '#808080',
  silver: '#c0c0c0', teal: '#008080', navy: '#000080', brown: '#a52a2a', transparent: '#00000000'
});
const NUMBER_RE = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
const XML_ENTITIES = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'"};

function svgFail(message) {
  fail(`SVG rejected: ${message}`);
}
function svgNumber(value, label) {
  const trimmed = String(value ?? '').trim();
  if (trimmed.length > 32 || !NUMBER_RE.test(trimmed)) svgFail(`${label} must be a number`);
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) svgFail(`${label} must be finite`);
  return parsed;
}
function svgNumberList(value, label, count) {
  const parts = String(value ?? '').trim().split(/[\s,]+/).filter(Boolean);
  if (parts.length !== count) svgFail(`${label} expects ${count} numbers`);
  return parts.map((part, index) => svgNumber(part, `${label} ${index + 1}`));
}
function svgColor(value, label, inherited) {
  if (value === undefined || value === null || value === '') return inherited;
  const textValue = String(value).trim().toLowerCase();
  if (textValue === 'none') return 'none';
  if (textValue === 'currentcolor') return inherited ?? '#000000';
  if (Object.hasOwn(NAMED_COLORS, textValue)) return NAMED_COLORS[textValue];
  if (COLOR_RE.test(textValue)) return hex(textValue, label);
  svgFail(`${label} uses an unsupported color "${String(value).slice(0, 32)}"`);
}
function svgOpacity(value, label, base = 1) {
  if (value === undefined) return base;
  const textValue = String(value).trim();
  let parsed;
  if (textValue.endsWith('%')) parsed = svgNumber(textValue.slice(0, -1), label) / 100;
  else parsed = svgNumber(textValue, label);
  if (parsed < 0 || parsed > 1) svgFail(`${label} must be between 0 and 1`);
  return base * parsed;
}
function svgDecodeText(raw) {
  if (raw.includes('<') || raw.includes('>')) svgFail('text content contains markup characters');
  return raw.replace(/&([a-zA-Z]+);/g, (match, name) => {
    if (Object.hasOwn(XML_ENTITIES, name)) return XML_ENTITIES[name];
    svgFail(`unsupported entity &${name};`);
  }).replace(/&/g, () => svgFail('unescaped ampersand in text'));
}
function svgTransform(value) {
  if (value === undefined) return undefined;
  const textValue = String(value).trim();
  if (!textValue) return undefined;
  const out = {};
  const seen = [];
  const re = /(translate|rotate|scale)\s*\(([^()]*)\)\s*/gy;
  let match, consumed = 0;
  while ((match = re.exec(textValue))) {
    consumed = re.lastIndex;
    const name = match[1];
    seen.push(name);
    const args = match[2].trim().split(/[\s,]+/).filter(Boolean).map((part, index) => svgNumber(part, `transform ${name} ${index + 1}`));
    if (name === 'translate') {
      if (args.length < 1 || args.length > 2) svgFail('translate() expects 1 or 2 numbers');
      out.x = (out.x ?? 0) + args[0]; out.y = (out.y ?? 0) + (args[1] ?? 0);
    } else if (name === 'rotate') {
      if (args.length !== 1) svgFail('rotate() expects one angle');
      out.rotate = (out.rotate ?? 0) + args[0];
    } else {
      if (args.length < 1 || args.length > 2) svgFail('scale() expects 1 or 2 numbers');
      out.scaleX = (out.scaleX ?? 1) * args[0]; out.scaleY = (out.scaleY ?? 1) * (args[1] ?? args[0]);
    }
  }
  if (consumed !== textValue.length) svgFail('unsupported transform syntax');
  if (out.x !== undefined && out.y === undefined) out.y = 0;
  return out;
}
function parseSvgToken(source) {
  const root = {name: '#root', attrs: {}, children: []};
  const stack = [root];
  let i = 0;
  const tagRe = /^<(\/?)\s*([A-Za-z][A-Za-z0-9-]*)((?:\s+[A-Za-z][A-Za-z0-9:-]*\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/;
  const attrRe = /([A-Za-z][A-Za-z0-9:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  while (i < source.length) {
    if (source[i] === '<') {
      const slice = source.slice(i, i + 8192);
      const match = tagRe.exec(slice);
      if (!match) svgFail('malformed or unsupported tag');
      const [whole, closing, rawName, rawAttrs, selfClosing] = match;
      const name = rawName.toLowerCase();
      if (!SVG_TAGS.has(name)) svgFail(`element <${rawName}> is not allowed`);
      if (closing) {
        if (rawAttrs.trim() || selfClosing) svgFail('malformed closing tag');
        const top = stack.pop();
        if (!top || top.name !== name) svgFail(`mismatched closing tag </${rawName}>`);
        i += whole.length;
        continue;
      }
      const attrs = {};
      attrRe.lastIndex = 0;
      let attrMatch, last = 0;
      while ((attrMatch = attrRe.exec(rawAttrs))) {
        if (rawAttrs.slice(last, attrMatch.index).trim()) svgFail('malformed attribute list');
        last = attrMatch.index + attrMatch[0].length;
        const attrName = attrMatch[1].toLowerCase();
        const attrValue = attrMatch[2] !== undefined ? attrMatch[2] : attrMatch[3];
        if (/^on/.test(attrName)) svgFail(`event handler attribute ${attrName} is not allowed`);
        if (!SVG_ATTRS.has(attrName)) svgFail(`attribute ${attrName} is not allowed`);
        if (Object.hasOwn(attrs, attrName)) svgFail(`duplicate attribute ${attrName}`);
        if (/[<>]/.test(attrValue)) svgFail(`attribute ${attrName} contains markup characters`);
        if (/&(?!(?:amp|lt|gt|quot|apos);)/.test(attrValue)) svgFail(`attribute ${attrName} contains unsupported entities`);
        attrs[attrName] = attrValue.replace(/&(amp|lt|gt|quot|apos);/g, (m, entity) => XML_ENTITIES[entity]);
        const lowerValue = attrValue.toLowerCase();
        if (/javascript:|data:|expression\(|@import|vbscript:/.test(lowerValue)) svgFail(`attribute ${attrName} contains a forbidden value`);
        if (lowerValue.includes('url(') && !/^url\(#[A-Za-z][\w-]{0,31}\)$/.test(attrValue.trim())) {
          svgFail(`attribute ${attrName} may only reference a local gradient id`);
        }
      }
      if (rawAttrs.slice(last).trim()) svgFail('malformed attribute list');
      const node = {name, attrs, children: []};
      stack[stack.length - 1].children.push(node);
      if (!selfClosing) stack.push(node);
      i += whole.length;
    } else {
      const next = source.indexOf('<', i);
      const chunk = next === -1 ? source.slice(i) : source.slice(i, next);
      if (chunk.trim()) {
        const parent = stack[stack.length - 1];
        if (parent.name !== 'text' && parent.name !== 'stop') svgFail('unexpected text content outside <text>');
        parent.children.push({name: '#text', text: svgDecodeText(chunk)});
      }
      i = next === -1 ? source.length : next;
    }
  }
  if (stack.length !== 1) svgFail('unclosed element');
  if (root.children.length !== 1) svgFail('expected a single <svg> root');
  return root.children[0];
}

export function importSvgToVectorArt(source, {maxItems = VECTOR_LIMITS.maxImportItems, maxBytes = VECTOR_LIMITS.maxImportBytes} = {}) {
  if (typeof source !== 'string') svgFail('input must be text');
  const bytes = new TextEncoder().encode(source).length;
  if (bytes > maxBytes) svgFail(`input is ${bytes} bytes; the limit is ${maxBytes}`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(source)) svgFail('input contains control characters');
  const lower = source.toLowerCase();
  for (const blocked of ['<!doctype', '<!entity', '<!element', '<!attlist', '<script', '<foreignobject',
    '<iframe', '<object', '<embed', '<image', '<use', '<style', '<link', '<meta', '<animate', '<set',
    '<audio', '<video', '<canvas', '<?xml-stylesheet', 'javascript:', 'data:', 'onload=', 'onerror=']) {
    if (lower.includes(blocked)) svgFail(`forbidden construct ${blocked}`);
  }
  const root = parseSvgToken(source);
  if (root.name !== 'svg') svgFail('root element must be <svg>');
  for (const key of Object.keys(root.attrs)) {
    if (!['xmlns', 'width', 'height', 'viewbox'].includes(key)) svgFail(`unsupported <svg> attribute ${key}`);
  }
  if (root.attrs.xmlns !== undefined && root.attrs.xmlns !== 'http://www.w3.org/2000/svg') svgFail('unsupported SVG namespace');
  let width, height, viewBox;
  if (root.attrs.viewbox !== undefined) {
    const box = svgNumberList(root.attrs.viewbox, 'viewBox', 4);
    if (box[0] !== 0 || box[1] !== 0) svgFail('viewBox origin must be 0 0');
    if (box[2] <= 0 || box[3] <= 0) svgFail('viewBox size must be positive');
    viewBox = {width: box[2], height: box[3]};
  }
  if (root.attrs.width !== undefined) width = svgNumber(root.attrs.width.replace(/px$/i, ''), 'width');
  if (root.attrs.height !== undefined) height = svgNumber(root.attrs.height.replace(/px$/i, ''), 'height');
  width ??= viewBox?.width ?? 256;
  height ??= viewBox?.height ?? 256;
  const parseUnits = raw => svgNumber(String(raw).trim().replace(/px$/i, ''), 'length');

  const gradients = new Map();
  function readStops(node) {
    const stops = [];
    for (const child of node.children) {
      if (child.name === '#text') { if (child.text.trim()) svgFail('unexpected text in gradient'); continue; }
      if (child.name !== 'stop') svgFail(`<${child.name}> is not allowed inside a gradient`);
      for (const key of Object.keys(child.attrs)) {
        if (!['offset', 'stop-color', 'stop-opacity'].includes(key)) svgFail(`unsupported <stop> attribute ${key}`);
      }
      const rawOffset = child.attrs.offset ?? '0';
      let at;
      if (rawOffset.trim().endsWith('%')) at = svgNumber(rawOffset.trim().slice(0, -1), 'stop offset') / 100;
      else at = svgNumber(rawOffset, 'stop offset');
      if (at < 0 || at > 1) svgFail('stop offset must be within 0â€“1');
      const baseColor = svgColor(child.attrs['stop-color'] ?? '#000000', 'stop-color');
      if (baseColor === 'none') svgFail('stop-color cannot be none');
      const alpha = svgOpacity(child.attrs['stop-opacity'] ?? '1', 'stop-opacity');
      stops.push({at, color: alpha < 0.999 ? withAlpha(baseColor, alpha) : baseColor});
    }
    if (stops.length < 2) svgFail('gradient requires at least two stops');
    return stops;
  }
  function collectGradients(node) {
    for (const child of node.children) {
      if (child.name === '#text') { if (child.text.trim()) svgFail('unexpected text in defs'); continue; }
      if (child.name === 'lineargradient' || child.name === 'radialgradient') {
        const allowed = child.name === 'lineargradient' ? ['id', 'x1', 'y1', 'x2', 'y2'] : ['id', 'cx', 'cy', 'r'];
        for (const key of Object.keys(child.attrs)) if (!allowed.includes(key)) svgFail(`unsupported gradient attribute ${key}`);
        const id = child.attrs.id;
        if (typeof id !== 'string' || !ID_RE.test(id)) svgFail('gradient id must match [A-Za-z][A-Za-z0-9_-]{0,31}');
        if (gradients.has(id)) svgFail(`duplicate gradient id ${id}`);
        const stops = readStops(child);
        if (child.name === 'lineargradient') {
          gradients.set(id, {
            type: 'linear',
            x1: child.attrs.x1 === undefined ? 0 : parseUnits(child.attrs.x1),
            y1: child.attrs.y1 === undefined ? 0 : parseUnits(child.attrs.y1),
            x2: child.attrs.x2 === undefined ? 1 : parseUnits(child.attrs.x2),
            y2: child.attrs.y2 === undefined ? 0 : parseUnits(child.attrs.y2),
            stops
          });
        } else {
          if (child.attrs.r === undefined) svgFail('radialGradient requires r');
          gradients.set(id, {
            type: 'radial',
            cx: child.attrs.cx === undefined ? 0 : parseUnits(child.attrs.cx),
            cy: child.attrs.cy === undefined ? 0 : parseUnits(child.attrs.cy),
            r: parseUnits(child.attrs.r),
            stops
          });
        }
      } else if (child.name === 'defs' || child.name === 'g') collectGradients(child);
      else svgFail(`<${child.name}> is not allowed inside defs`);
    }
  }
  function resolveSvgPaint(value, opacity, inherited, label) {
    if (value === undefined) {
      const base = inherited ?? '#000000';
      if (base === 'none') return 'none';
      return opacity < 0.999 ? withAlpha(base, opacity) : base;
    }
    const textValue = String(value).trim();
    const ref = /^url\(#([A-Za-z][\w-]{0,31})\)$/.exec(textValue);
    if (ref) {
      const gradient = gradients.get(ref[1]);
      if (!gradient) svgFail(`${label} references unknown gradient #${ref[1]}`);
      if (opacity < 0.999) svgFail(`${label} opacity on gradients is not supported; use stop-opacity`);
      return JSON.parse(JSON.stringify(gradient));
    }
    if (/url\(/i.test(textValue)) svgFail(`${label} external url() references are not allowed`);
    const color = svgColor(textValue, label, inherited);
    if (color === 'none') return 'none';
    return opacity < 0.999 ? withAlpha(color, opacity) : color;
  }
  function styleOf(attrs, inherited) {
    const fillOp = svgOpacity(attrs['fill-opacity'] ?? '1', 'fill-opacity');
    const strokeOp = svgOpacity(attrs['stroke-opacity'] ?? '1', 'stroke-opacity');
    const fill = attrs.fill !== undefined ? resolveSvgPaint(attrs.fill, fillOp, inherited.fill, 'fill') : inherited.fill;
    const stroke = attrs.stroke !== undefined ? resolveSvgPaint(attrs.stroke, strokeOp, inherited.stroke, 'stroke') : inherited.stroke;
    let strokeWidth = inherited.strokeWidth;
    if (attrs['stroke-width'] !== undefined) {
      strokeWidth = svgNumber(attrs['stroke-width'], 'stroke-width');
      if (strokeWidth < 0 || strokeWidth > 64) svgFail('stroke-width must be 0â€“64');
    }
    return {fill, stroke, strokeWidth};
  }
  function buildItem(node, inherited, depth) {
    if (depth > VECTOR_LIMITS.maxGroupDepth) svgFail('group nesting is too deep');
    const attrs = node.attrs;
    const style = styleOf(attrs, inherited);
    const opacity = svgOpacity(attrs.opacity ?? '1', 'opacity');
    const transform = svgTransform(attrs.transform);
    const common = {};
    if (opacity < 0.999) common.opacity = opacity;
    if (transform) common.transform = transform;
    const attachPaint = (item, {fill = true, stroke = true} = {}) => {
      if (fill) item.fill = style.fill ?? '#000000';
      if (stroke && style.stroke && style.stroke !== 'none') {
        item.stroke = style.stroke;
        if (style.strokeWidth !== undefined) item.strokeWidth = style.strokeWidth;
      }
      return {...item, ...common};
    };
    const numberAttr = (key, fallback, label = key) => attrs[key] === undefined ? fallback : parseUnits(attrs[key]);
    switch (node.name) {
      case 'g': {
        if (Object.keys(attrs).some(key => !['transform', 'opacity', 'fill', 'stroke', 'stroke-width', 'fill-opacity', 'stroke-opacity'].includes(key))) {
          svgFail('unsupported attribute on <g>');
        }
        const children = node.children.filter(child => child.name !== '#text' || child.text.trim());
        for (const child of children) {
          if (child.name === '#text') svgFail('unexpected text inside <g>');
          if (child.name === 'defs' || child.name === 'lineargradient' || child.name === 'radialgradient') svgFail('gradients belong inside <defs>');
        }
        const inheritedNext = {fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth};
        const items = children.map(child => buildItem(child, inheritedNext, depth + 1));
        if (!items.length) svgFail('empty <g> is not allowed');
        return {kind: 'group', items, ...common};
      }
      case 'rect': {
        const x = numberAttr('x', 0), y = numberAttr('y', 0), w = numberAttr('width', 0), h = numberAttr('height', 0);
        const rxRaw = attrs.rx === undefined ? 0 : parseUnits(attrs.rx);
        const ryRaw = attrs.ry === undefined ? rxRaw : parseUnits(attrs.ry);
        if (rxRaw > 0 || ryRaw > 0) {
          return attachPaint({kind: 'roundRect', x, y, w, h, rx: rxRaw, ry: ryRaw});
        }
        return attachPaint({kind: 'rect', x, y, w, h});
      }
      case 'circle': {
        const cx = numberAttr('cx', 0), cy = numberAttr('cy', 0);
        if (attrs.r === undefined) svgFail('<circle> requires r');
        return attachPaint({kind: 'circle', cx, cy, r: parseUnits(attrs.r)});
      }
      case 'ellipse': {
        const cx = numberAttr('cx', 0), cy = numberAttr('cy', 0);
        if (attrs.rx === undefined || attrs.ry === undefined) svgFail('<ellipse> requires rx and ry');
        return attachPaint({kind: 'ellipse', cx, cy, rx: parseUnits(attrs.rx), ry: parseUnits(attrs.ry)});
      }
      case 'polygon':
      case 'polyline': {
        const parts = String(attrs.points ?? '').trim().split(/[\s,]+/).filter(Boolean);
        if (parts.length < 4 || parts.length % 2) svgFail(`${node.name} points must be coordinate pairs`);
        const points = [];
        for (let p = 0; p < parts.length; p += 2) points.push([svgNumber(parts[p], 'points x'), svgNumber(parts[p + 1], 'points y')]);
        return attachPaint({kind: node.name, points});
      }
      case 'path': {
        if (attrs.d === undefined) svgFail('<path> requires d');
        return attachPaint({kind: 'path', d: attrs.d});
      }
      case 'text': {
        for (const key of Object.keys(attrs)) {
          if (!['x', 'y', 'font-size', 'fill', 'fill-opacity', 'font-family', 'font-weight', 'text-anchor', 'opacity', 'transform', 'stroke', 'stroke-width', 'stroke-opacity'].includes(key)) {
            svgFail(`unsupported <text> attribute ${key}`);
          }
        }
        const rawText = node.children.map(child => {
          if (child.name !== '#text') svgFail('nested elements inside <text> are not allowed');
          return child.text;
        }).join('').replace(/\s+/g, ' ').trim();
        if (!rawText) svgFail('<text> requires text content');
        const size = attrs['font-size'] === undefined ? 16 : parseUnits(attrs['font-size']);
        if (size < 6 || size > 160) svgFail('font-size must be 6â€“160');
        const family = String(attrs['font-family'] ?? 'sans-serif').toLowerCase();
        const font = /mono|courier|consolas/.test(family) ? 'mono'
          : /sans-serif|arial|helvetica|system-ui/.test(family) ? 'sans'
            : /serif|georgia|times/.test(family) ? 'serif' : 'sans';
        const weightRaw = String(attrs['font-weight'] ?? 'bold').trim().toLowerCase();
        const weight = weightRaw === 'bold' || weightRaw === 'bolder' || Number(weightRaw) >= 600 ? 'bold' : 'normal';
        const anchorRaw = String(attrs['text-anchor'] ?? 'start').trim().toLowerCase();
        const align = anchorRaw === 'middle' ? 'center' : anchorRaw === 'end' ? 'right' : 'left';
        const fill = resolveSvgPaint(attrs.fill, svgOpacity(attrs['fill-opacity'] ?? '1', 'fill-opacity'), inherited.fill, 'fill');
        if (fill === 'none') svgFail('text fill cannot be none');
        return {
          kind: 'text', text: rawText, x: numberAttr('x', 0), y: numberAttr('y', 0), size,
          fill, ...(font !== 'sans' ? {font} : {}), ...(weight !== 'bold' ? {weight} : {}),
          ...(align !== 'left' ? {align} : {}), ...common
        };
      }
      default:
        svgFail(`element <${node.name}> is not allowed here`);
    }
  }
  const baseStyle = {fill: '#000000', stroke: undefined, strokeWidth: undefined};
  const items = [];
  for (const child of root.children) {
    if (child.name === '#text') { if (child.text.trim()) svgFail('unexpected text content'); continue; }
    if (child.name === 'defs') { collectGradients(child); continue; }
    if (child.name === 'lineargradient' || child.name === 'radialgradient') {
      collectGradients({name: 'defs', attrs: {}, children: [child]});
      continue;
    }
    items.push(buildItem(child, baseStyle, 0));
  }
  if (!items.length) svgFail('SVG contains no drawable items');
  return normalizeVectorArt({version: VECTOR_VERSION, width, height, items}, {maxItems});
}

// Fallback artwork used when a vector prop is drawn without art (for example a
// plain library preview of a raw {kind:'vector'} stub). Stage validation still
// requires real art on saved vector props.
export const DEFAULT_VECTOR_ART = normalizeVectorArt({
  version: VECTOR_VERSION, width: 240, height: 240,
  items: [
    {kind: 'roundRect', x: 14, y: 14, w: 212, h: 212, rx: 20, fill: '#17324a', stroke: '#0b1622', strokeWidth: 6},
    {kind: 'circle', cx: 120, cy: 104, r: 58, fill: '#f2a541'},
    {kind: 'polygon', points: [[120, 60], [168, 104], [120, 148], [72, 104]], fill: '#fff3cc', stroke: '#0b1622', strokeWidth: 4},
    {kind: 'path', d: 'M 34 174 Q 120 142 206 174', stroke: '#7fd8c8', strokeWidth: 8},
    {kind: 'text', text: 'ORIGINAL ART', x: 120, y: 210, size: 20, fill: '#fff3cc', align: 'center', maxWidth: 196}
  ]
});
