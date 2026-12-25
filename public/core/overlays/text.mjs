// Type fitting for overlays. Copy wraps and then shrinks until it fits its box;
// it is never clipped, condensed or cut short. Layouts are cached because the
// same copy is drawn thirty times a second.
const CAP = .73, DESCENT = .24;
const layouts = new Map(), widths = new Map();
const LIMIT = 600;

const remember = (map, key, value) => {
  if (map.size >= LIMIT) map.delete(map.keys().next().value);
  map.set(key, value);
  return value;
};

export function setType(ctx, type, size) {
  ctx.font = `${type.style ? type.style + ' ' : ''}${type.weight ?? 'bold'} ${size}px ${type.family}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${((type.track ?? 0) * size).toFixed(2)}px`;
}

function widthOf(ctx, type, size, text) {
  const key = `${type.key}|${size}|${text}`;
  const known = widths.get(key);
  if (known !== undefined) return known;
  setType(ctx, type, size);
  // The browser adds the last letter's tracking to the advance; ignore it.
  const trail = 'letterSpacing' in ctx ? (type.track ?? 0) * size : 0;
  return remember(widths, key, Math.max(0, ctx.measureText(text).width - trail));
}

function wrapWords(ctx, type, size, words, width, split) {
  const rows = [];
  let row = '';
  for (const word of words) {
    const next = row ? `${row} ${word}` : word;
    if (widthOf(ctx, type, size, next) <= width) { row = next; continue; }
    if (row) rows.push(row);
    row = word;
    if (widthOf(ctx, type, size, word) <= width) continue;
    if (!split) return null;
    row = '';
    for (const ch of word) {
      if (row && widthOf(ctx, type, size, row + ch) > width) { rows.push(row); row = ''; }
      row += ch;
    }
  }
  if (row) rows.push(row);
  return rows;
}

// Two even lines read better than one long and one orphan.
function balance(ctx, type, size, words, width, rows) {
  if (rows.length < 2) return rows;
  let low = width * .45, high = width, best = rows;
  for (let i = 0; i < 6; i++) {
    const middle = (low + high) / 2, trial = wrapWords(ctx, type, size, words, middle, false);
    if (trial && trial.length <= rows.length) { best = trial; high = middle; } else low = middle;
  }
  return best;
}

const READABLE = 12.5;
// The largest size, whole words first, that satisfies the box.
function settle(ctx, type, words, { size, min, width, height, lines, tall }) {
  for (const split of [false, true]) {
    const floor = split ? 5 : min;
    for (let used = split ? min : size; ; used -= Math.max(.5, used * .035)) {
      const last = used <= floor; if (last) used = floor;
      const rows = words.length ? wrapWords(ctx, type, used, words, width, split) : [];
      if (rows && rows.length <= lines && tall(rows.length, used) <= height) return [used, split ? rows : balance(ctx, type, used, words, width, rows)];
      if (last) { if (split) return [used, rows ?? []]; break; }
    }
  }
}

export function fitText(ctx, value, type, { size, min = size * .55, width, lines = 1, height = Infinity }) {
  const text = type.upper ? String(value ?? '').toUpperCase() : String(value ?? '');
  const key = `${type.key}|${size}|${min}|${width}|${lines}|${height}|${text}`;
  const known = layouts.get(key);
  if (known) return known;
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lead = type.lead ?? 1.12;
  const tall = (n, s) => CAP * s + (n - 1) * lead * s + DESCENT * s;
  let used = 0, rows = [];
  // Too many words for the intended line count: use another line, when the box
  // is tall enough, rather than dropping below a readable size.
  for (let extra = 0; extra <= 4 && used < READABLE; extra++) {
    const [trial, found] = settle(ctx, type, words, { size, min, width, height, lines: lines + extra, tall });
    if (trial > used * 1.04) { used = trial; rows = found; }
    if (height === Infinity || !words.length) break;
  }
  const measured = rows.map(row => ({ text: row, width: widthOf(ctx, type, used, row) }));
  return remember(layouts, key, {
    type, size: used, lines: measured, lead: lead * used, cap: CAP * used,
    width: Math.max(0, ...measured.map(row => row.width)),
    // Height from cap line to last baseline: what the eye aligns to.
    height: rows.length ? CAP * used + (rows.length - 1) * lead * used : 0,
  });
}

let probe = null;
// Tests observe every settled line with the box it was given.
export function setTextProbe(callback) { probe = callback; }
export function reportText(ctx, line) { if (probe) probe(ctx, line); }
export function clearTextCache() { layouts.clear(); widths.clear(); }
