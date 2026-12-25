// Side panels (64-450 x 130-430) and corner cards (860-1216 x 130-290).
import { TAU, clamp, mix, noise, ease, rgba, rect, disc, ring, line, poly, roundRect, number } from './draw.mjs';
import { star5 } from './kits.mjs';
import { initials, clockText } from './strap.mjs';

const X = 66, Y = 133, W = 376, H = 288;
const decimals = v => Number.isInteger(v) ? 0 : 1;
const items = (g, fallback) => g.cue.items?.length ? g.cue.items : fallback;
const values = list => list.map(i => Number.isFinite(i.value) ? i.value : 0);

// Kicker, title and rule shared by the panels that hold a list of things.
function header(g, c, kicker, title, { x = X + 24 + g.inset, y = Y + 18, width = W - 48 - g.inset, size = 29, lines = 2, icon } = {}) {
  let top = y;
  const room = icon ? width - 48 : width;
  if (icon) g.icon(icon, x + width - 16, y + 16, 34, c.hi);
  if (kicker) { g.tag(kicker, x, top, 24, c, { delay: .16, max: room }); top += 35; } else top += 2;
  const head = g.text(title, x, top, 'head', size, { width: room, min: 15, lines, height: 64, color: c.ink, delay: .22, onDark: true });
  return top + head.height + 18;
}

const quote = {
  card(g) {
    const { title, detail, kicker, icon } = g.cue, words = detail || title, by = detail ? title : '';
    g.panel(X, Y + 12, W, H - 12, 'base', { solid: true }, c => {
      const x = X + 30 + g.inset, w = W - 60 - g.inset, foot = by ? 66 : 20;
      const mid = Y + 12 + 44 + (H - 12 - 44 - foot) / 2;
      g.text(words, x, mid, 'head', 34, { width: w, min: 15, lines: 7, height: H - 12 - 62 - foot, color: c.ink, middle: true, delay: .24, length: .7, onDark: true });
      if (by) { rect(g.ctx, c.hi, x, Y + H - 58, 38 * g.grow(.5, .4), 3); g.text(by, x, Y + H - 44, 'label', 19, { width: w, min: 10, height: 22, color: c.ink, delay: .55 }); if (kicker) g.text(kicker, x, Y + H - 22, 'label', 13, { width: w, min: 8, color: c.sub, delay: .62 }); }
    });
    g.panel(X + 22, Y - 2, 62, 48, 'spot', { delay: .12, flat: true }, c => g.icon(icon || 'quote', X + 53, Y + 22, 34, c.ink));
  },
  oversized(g) {
    // Scale carries it: a huge mark and the words on their own backing lines.
    const { title, detail, kicker } = g.cue, words = detail || title, by = detail ? [title, kicker].filter(Boolean).join('  ·  ') : kicker, c = g.P.base, h = by ? 196 : 232;
    const block = g.fit(words, 'head', { size: 40, min: 17, width: W - 34, lines: 6, height: h });
    const pad = block.size * .26, lead = Math.max(block.lead, block.size * 1.1), top = Y + 48, step = Math.min(lead + pad * .9, (h + 14) / block.lines.length);
    g.move(X, Y - 2, 90, 60, 0, () => g.icon('quote', X + 34, Y + 18, 66, g.P.spot.bg), .4, 'pop');
    block.lines.forEach((row, i) => { const y = top + i * step; g.move(X, y, row.width + 30, step + 1, .1 + i * .09, () => { rect(g.ctx, c.bg, X, y, row.width + 30, step + .8); g.text(row.text, X + 15, y + step / 2, 'head', block.size, { width: W, min: 8, color: c.ink, middle: true, reveal: 'none' }); }, .45, 'wipe'); });
    if (by) { const y = top + block.lines.length * step, s = g.P.spot, w = g.fit(by, 'label', { size: 16, min: 9, width: W - 30, height: 30 }).width + 30; g.move(X, y, w, 32, .5, () => { rect(g.ctx, s.bg, X, y, w, 32); g.text(by, X + 15, y + 16, 'label', 16, { width: W - 30, min: 9, height: 30, color: s.ink, middle: true, reveal: 'none' }); }, .4, 'wipe'); }
  },
  margin(g) {
    const { title, detail, kicker } = g.cue, words = detail || title, by = detail ? title : '';
    g.panel(X, Y, W, H, 'paper', {}, c => {
      const p = g.grow(.1, .7); rect(g.ctx, g.P.spot.bg, X + 22 + g.inset, Y + 28, 7, (H - 56) * p);
      const x = X + 50 + g.inset, w = W - 78 - g.inset; if (kicker) g.tag(kicker, x, Y + 26, 23, c, { delay: .2, max: w });
      const top = Y + (kicker ? 62 : 28), room = H - (top - Y) - (by ? 74 : 28);
      g.text(words, x, top + room / 2, 'body', 34, { width: w, min: 14, lines: 7, height: room, color: c.ink, middle: true, delay: .28, length: .7 });
      if (by) g.text(`— ${by}`, x, Y + H - 46, 'head', 21, { width: w, min: 11, color: c.hi, delay: .6 });
    });
  },
};

const fact = {
  card(g) {
    const { title, detail, kicker, icon } = g.cue;
    g.panel(X, Y + 26, W, H - 26, 'base', { solid: true }, c => {
      const x = X + 28 + g.inset, w = W - 56 - g.inset; g.tag(kicker || 'Did you know', x, Y + 48, 25, c, { delay: .2, max: 270 });
      const head = g.text(title, x, Y + 92, 'head', detail ? 34 : 44, { width: w, min: 17, lines: detail ? 2 : 4, height: detail ? 80 : 180, color: c.ink, delay: .28, onDark: true });
      if (detail) { const y = Y + 92 + head.height + 24; g.text(detail, x, y, 'body', 22, { width: w, min: 12, lines: 6, height: Y + H - 20 - y, color: c.sub, delay: .42 }); }
    });
    g.move(X + W - 100, Y - 1, 84, 84, .1, () => { const s = g.P.spot; disc(g.ctx, g.P.base.bg, X + W - 58, Y + 41, 43); disc(g.ctx, s.bg, X + W - 58, Y + 41, 38); g.icon(icon || 'bulb', X + W - 58, Y + 40 + Math.sin(g.t * 2.4) * 2, 42, s.ink); }, .5, 'pop');
  },
  note(g) {
    // A pinned note, slightly off square.
    const { ctx } = g, { title, detail, kicker, icon } = g.cue; ctx.save(); ctx.translate(X + W / 2, Y + H / 2); ctx.rotate(-.025); ctx.scale(.93, .93); ctx.translate(-X - W / 2, -Y - H / 2);
    g.panel(X, Y + 14, W - 6, H - 16, 'alt', {}, c => {
      const x = X + 28 + g.inset, w = W - 62 - g.inset; g.icon(icon || 'info', x + 20, Y + 62, 40, c.hi); g.text(kicker || 'Good to know', x + 54, Y + 62, 'label', 19, { width: w - 54, min: 10, color: c.hi, middle: true, delay: .2 });
      line(ctx, rgba(c.ink, .3), 2, x, Y + 94, x + w * g.grow(.2, .5), Y + 94);
      const head = g.text(title, x, Y + 112, 'head', 32, { width: w, min: 16, lines: detail ? 2 : 4, height: detail ? 74 : 150, color: c.ink, delay: .28 });
      if (detail) { const y = Y + 112 + head.height + 22; g.text(detail, x, y, 'body', 21, { width: w, min: 12, lines: 6, height: Y + H - 22 - y, color: c.ink, delay: .42 }); }
    });
    g.move(X + W / 2 - 40, Y, 80, 28, .3, () => { rect(ctx, rgba(g.P.spot.bg, .92), X + W / 2 - 44, Y + 2, 88, 26); }, .3); ctx.restore();
  },
};

// The number comes from the first item, or from digits in the title.
function statValue(g) {
  const first = g.cue.items?.[0]; if (Number.isFinite(first?.value)) return { value: first.value, unit: first.label, title: g.cue.title };
  const found = String(g.cue.title).match(/-?\d[\d,]*(?:\.\d+)?/); if (!found) return { value: null, unit: '', title: g.cue.title };
  const rest = g.cue.title.replace(found[0], '').trim(); return { value: Number(found[0].replace(/,/g, '')), unit: '', title: /^%/.test(rest) ? rest.slice(1).trim() || 'Percent' : rest || g.cue.kicker || g.cue.detail || 'Total', suffix: /^%/.test(rest) ? '%' : '' };
}
const stat = {
  big(g) {
    const { detail, kicker, icon } = g.cue, s = statValue(g), p = g.grow(.15, .95);
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const x = X + 28 + g.inset, w = W - 56 - g.inset; if (kicker) g.tag(kicker, x, Y + 22, 25, c, { delay: .16, max: w - 50 }); if (icon) g.icon(icon, X + W - 50, Y + 40, 42, c.hi);
      const top = Y + (kicker || icon ? 66 : 38);
      if (s.value === null) { g.text(s.title, x, top, 'head', 58, { width: w, min: 22, lines: 3, height: 150, color: c.ink, delay: .2 }); if (detail) g.text(detail, x, Y + H - 62, 'body', 20, { width: w, min: 12, lines: 2, height: 48, color: c.sub, delay: .5 }); return; }
      // Size from the final value so the figure holds still while it counts.
      const final = number(s.value, decimals(s.value)) + (s.suffix ?? ''), size = g.fit(final, 'num', { size: 116, min: 34, width: s.unit ? w - 96 : w }), shown = number(s.value * p, decimals(s.value)) + (s.suffix ?? '');
      g.text(shown, x - size.size * .03, top, 'num', size.size, { width: w, min: 20, color: c.hi, reveal: 'none' });
      if (s.unit) g.text(s.unit, x + size.width + 14, top + size.height, 'label', 20, { width: Math.max(70, w - size.width - 14), min: 8, lines: 2, height: 46, color: c.sub, middle: true, delay: .4 });
      const y = top + size.height + 24; rect(g.ctx, rgba(c.ink, .2), x, y, w, 3); rect(g.ctx, c.hi, x, y, w * p * .38, 3);
      const head = g.text(s.title, x, y + 19, 'head', 28, { width: w, min: 14, lines: 2, height: 62, color: c.ink, delay: .4 });
      if (detail) { const q = y + 19 + head.height + 17; g.text(detail, x, q, 'body', 18, { width: w, min: 10, lines: 3, height: Math.max(16, Y + H - 12 - q), color: c.sub, delay: .52 }); }
    });
  },
  ring(g) {
    const { ctx } = g, { detail, kicker } = g.cue, s = statValue(g), p = g.grow(.15, .95), target = s.value ?? 0, full = g.cue.items?.[1]?.value ?? 100, part = clamp(target / (full || 1));
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const cx = X + 116 + g.inset, cy = Y + 122, unit = s.unit === '%' || /percent/i.test(s.unit) || full === 100 && !s.unit ? '%' : '';
      ring(ctx, rgba(c.ink, .16), cx, cy, 78, 20); ring(ctx, c.hi, cx, cy, 78, 20, -TAU / 4, -TAU / 4 + TAU * part * p);
      const a = -TAU / 4 + TAU * part * p; disc(ctx, c.ink, cx + Math.cos(a) * 78, cy + Math.sin(a) * 78, 5);
      g.text(number(target * p, decimals(target)) + unit, cx, cy, 'num', 46, { width: 120, min: 16, color: c.ink, align: 'center', middle: true, reveal: 'none' });
      const x = cx + 104, w = X + W - 18 - x, fits = kicker && g.tag(kicker, 0, 0, 22, c, { measure: true }) <= w; if (fits) g.tag(kicker, x, Y + 36, 22, c, { delay: .2 });
      g.text(s.title, x, Y + (fits ? 76 : 60), 'head', 25, { width: w, min: 12, lines: 5, height: 124, color: c.ink, delay: .3 });
      const foot = [fits ? '' : kicker, detail || (unit ? '' : s.unit)].filter(Boolean).join('  ·  '); if (foot) { rect(ctx, rgba(c.ink, .18), X + 28 + g.inset, Y + 224, W - 56 - g.inset, 2); g.text(foot, X + 28 + g.inset, Y + 251, 'body', 20, { width: W - 56 - g.inset, min: 11, lines: 2, height: 46, color: c.sub, middle: true, delay: .45 }); }
    });
  },
  trend(g) {
    // Items are readings over time; the last is the figure that matters.
    const { ctx } = g, { title, detail, kicker } = g.cue, list = items(g, []), v = values(list); if (v.length < 2) return stat.big(g);
    const last = v.at(-1), delta = last - v[0], p = g.grow(.2, 1), low = Math.min(...v), span = Math.max(...v) - low || 1;
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const x = X + 26 + g.inset, w = W - 52 - g.inset, big = number(last, decimals(last)), f = g.fit(big, 'num', { size: 58, min: 22, width: 170 });
      const t = g.text(title, x, Y + 26, 'head', 25, { width: w - f.width - 26, min: 12, lines: 2, height: 56, color: c.ink, delay: .2 });
      g.text([kicker, detail].filter(Boolean).join('  ·  '), x, Y + 26 + t.height + 13, 'body', 17, { width: w - f.width - 26, min: 9, lines: 2, height: 40, color: c.sub, delay: .3 });
      g.text(number(mix(v[0], last, p), decimals(last)), x + w, Y + 26, 'num', f.size, { width: 180, min: 16, color: c.hi, align: 'right', reveal: 'none' }); g.icon(delta >= 0 ? 'trend-up' : 'trend-down', x + w - 14, Y + 26 + f.height + 22, 28, c.hi);
      const base = Y + H - 42, top = Y + 134, pt = i => [x + 12 + (w - 24) * i / (v.length - 1), base - 12 - (v[i] - low) / span * (base - top - 16)], at = p * (v.length - 1), path = [];
      for (let i = 0; i <= Math.floor(at); i++) path.push(...pt(i)); const i = Math.floor(at); if (i < v.length - 1) { const [a, b] = pt(i), [d, e] = pt(i + 1); path.push(mix(a, d, at - i), mix(b, e, at - i)); }
      rect(ctx, rgba(c.ink, .25), x, base, w, 2); const end = path.slice(-2);
      ctx.beginPath(); ctx.moveTo(path[0], base); for (let k = 0; k < path.length; k += 2) ctx.lineTo(path[k], path[k + 1]); ctx.lineTo(end[0], base); ctx.closePath(); ctx.fillStyle = rgba(c.hi, .18); ctx.fill();
      ctx.lineJoin = 'round'; line(ctx, c.hi, 5, ...path); disc(ctx, c.bg, ...end, 10); disc(ctx, c.hi, ...end, 7);
      const cell = w / v.length; list.forEach((item, k) => g.text(item.label, clamp(pt(k)[0], x + cell * .45, x + w - cell * .45), base + 10, 'label', 13, { width: cell - 6, min: 8, height: 34, color: c.sub, align: 'center', reveal: 'none' }));
    });
  },
};

function rows(g, list, draw, { icon } = {}) {
  g.panel(X, Y, W, H, 'base', { solid: true }, c => {
    const top = header(g, c, g.cue.kicker, g.cue.title, { lines: list.length > 4 ? 1 : 2, size: 28, icon: g.cue.icon ?? icon }), x = X + 24 + g.inset, w = W - 48 - g.inset, room = Y + H - 14 - top, step = Math.min(room / Math.max(1, list.length), 54);
    list.forEach((item, i) => { const p = ease.cubic(clamp((g.tau - .4 - i * .13) / .4)); if (p <= 0) return; g.ctx.save(); g.ctx.globalAlpha *= p; g.ctx.translate((1 - p) * 26, 0); draw(c, item, i, x, top + i * step, w, step, p); g.ctx.restore(); });
  });
}
// A row's label and note: side by side when both fit, stacked when the row is
// tall enough, otherwise run together so neither is lost.
function entryText(g, c, item, x, m, w, h, role) {
  const at = { width: w, min: 11, height: h - 5, color: c.ink, middle: true, reveal: 'none' };
  if (!item.detail) return g.text(item.label, x, m, role, 23, at);
  const label = g.fit(item.label, role, { size: 23, min: 17, width: w, height: h - 5 }), note = g.fit(item.detail, 'label', { size: 13, min: 11, width: w, height: h - 5 });
  if (label.lines.length === 1 && note.lines.length === 1 && label.width + note.width + 16 <= w) { g.text(item.label, x, m, role, 23, { ...at, min: 17 }); return g.text(item.detail, x + w, m, 'label', 13, { ...at, color: c.sub, align: 'right' }); }
  if (h > 40) { g.text(item.label, x, m - 9, role, 22, { ...at, height: h * .52 }); return g.text(item.detail, x, m + 13, 'label', 13, { ...at, min: 9, height: h * .38, color: c.sub }); }
  return g.text(`${item.label} · ${item.detail}`, x, m, 'body', 20, { ...at, min: 9 });
}
const plain = g => items(g, g.cue.detail ? String(g.cue.detail).split(/\s*[|•·;]\s*/).slice(0, 6).map(label => ({ label })) : [{ label: g.cue.title }]);
const list = {
  numbered(g) {
    rows(g, plain(g), (c, item, i, x, y, w, h) => {
      const s = g.P.spot, k = Math.min(32, h - 6), m = y + h / 2; g.kit.surface(g, x, m - k / 2, k, k, 'spot', s, { flat: true, box: true }); g.text(String(i + 1), x + k / 2, m, 'num', k * .62, { width: k, color: s.ink, align: 'center', middle: true, reveal: 'none' });
      entryText(g, c, item, x + k + 15, m, w - k - 15, h, 'head');
    });
  },
  checks(g) {
    rows(g, plain(g), (c, item, i, x, y, w, h) => {
      const { ctx } = g, k = Math.min(26, h - 8), m = y + h / 2, p = clamp((g.tau - .75 - i * .22) / .25); ctx.lineWidth = 3; ctx.strokeStyle = rgba(c.ink, .55); ctx.strokeRect(x + 2, m - k / 2, k, k);
      if (p > 0) { const u = clamp(p * 2.4), v = clamp((p - .42) / .58), a = [x + 7, m], b = [x + k * .48, m + k * .28], d = [x + k + 5, m - k * .55]; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(ctx, c.hi, 5, ...a, mix(a[0], b[0], u), mix(a[1], b[1], u), ...(v > 0 ? [mix(b[0], d[0], v), mix(b[1], d[1], v)] : [])); ctx.lineCap = 'butt'; }
      entryText(g, c, item, x + k + 18, m, w - k - 18, h, 'body');
    });
  },
};

const share = l => { const v = values(l).map(n => Math.max(0, n)), total = v.reduce((a, b) => a + b, 0); return v.map(n => total ? n / total * 100 : 0); };
const poll = {
  bars(g) {
    const l = items(g, [{ label: 'Yes', value: 0 }, { label: 'No', value: 0 }]), s = share(l), best = Math.max(...s), foot = g.cue.detail;
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const top = header(g, c, g.cue.kicker, g.cue.title, { lines: l.length > 4 ? 1 : 2, size: 28, icon: g.cue.icon }), x = X + 24 + g.inset, w = W - 48 - g.inset, end = Y + H - (foot ? 40 : 16), step = Math.min(62, (end - top) / l.length);
      l.forEach((item, i) => {
        const p = ease.cubic(clamp((g.tau - .4 - i * .12) / .8)), y = top + i * step, h = step - 7, win = s[i] === best && best > 0, inside = h < 36, bar = inside ? h : Math.min(15, h - 24), by = y + h - bar;
        rect(g.ctx, rgba(c.ink, .14), x, by, w, bar); rect(g.ctx, win ? g.P.spot.bg === c.bg ? c.hi : g.P.spot.bg : rgba(c.ink, .36), x, by, w * s[i] / 100 * p, bar);
        const ty = inside ? by + bar / 2 : y + (h - bar) / 2 - 1, k = inside ? { ink: c.ink } : c;
        if (inside) { g.ctx.save(); g.ctx.fillStyle = c.bg; g.ctx.globalAlpha *= .82; g.ctx.fillRect(x + 5, by + 2, w - 10, bar - 4); g.ctx.restore(); rect(g.ctx, win ? c.hi : rgba(c.ink, .4), x, y + h - 3, w * s[i] / 100 * p, 4); }
        g.text(item.label, x + (inside ? 9 : 0), ty, 'body', 21, { width: w - 84, min: 11, height: inside ? h - 3 : h - bar, color: k.ink, middle: true, reveal: 'none' }); g.text(`${Math.round(s[i] * p)}%`, x + w - (inside ? 9 : 0), ty, 'num', inside ? 19 : 25, { width: 70, min: 11, color: win ? c.hi : c.ink, align: 'right', middle: true, reveal: 'none' });
      });
      if (foot) g.text(foot, x, Y + H - 21, 'body', 15, { width: w, min: 10, height: 26, color: c.sub, middle: true, delay: .6 });
    });
  },
  columns(g) {
    const l = items(g, [{ label: 'Yes', value: 0 }, { label: 'No', value: 0 }]), s = share(l), best = Math.max(...s);
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const top = header(g, c, g.cue.kicker, g.cue.title, { lines: 2, size: 25, icon: g.cue.icon }) + 24, x = X + 24 + g.inset, w = W - 48 - g.inset, base = Y + H - 42, cell = w / l.length;
      rect(g.ctx, rgba(c.ink, .35), x, base, w, 2);
      l.forEach((item, i) => { const p = ease.cubic(clamp((g.tau - .35 - i * .1) / .8)), h = Math.max(2, (base - top) * s[i] / (best || 1) * p), win = s[i] === best && best > 0, bw = Math.min(76, cell - 14), bx = x + cell * (i + .5) - bw / 2; rect(g.ctx, win ? c.hi : rgba(c.ink, .38), bx, base - h, bw, h); g.text(`${Math.round(s[i] * p)}%`, bx + bw / 2, base - h - 12, 'num', 23, { width: cell - 4, min: 10, color: win ? c.hi : c.ink, align: 'center', middle: true, reveal: 'none' }); g.text(item.label, bx + bw / 2, base + 21, 'label', 16, { width: cell - 6, min: 9, lines: 2, height: 36, color: c.ink, align: 'center', middle: true, reveal: 'none' }); });
    });
  },
};

const ranked = g => [...items(g, [{ label: g.cue.title, value: 0 }])].map((item, i) => ({ ...item, value: Number.isFinite(item.value) ? item.value : 0, i })).sort((a, b) => b.value - a.value || a.i - b.i);
const leaderboard = {
  rows(g) {
    const l = ranked(g), best = Math.max(1, ...l.map(i => i.value));
    rows(g, l, (c, item, i, x, y, w, h) => {
      const m = y + h / 2, k = Math.min(30, h - 7), first = i === 0, s = first ? g.P.spot : c; if (first) g.kit.surface(g, x - 8, y + 1, w + 16, h - 4, 'spot', g.P.spot, { flat: true, box: true }); else rect(g.ctx, rgba(c.ink, .16), x, y + h - 2, w * clamp(item.value / best) * g.grow(.5 + i * .1, .7), 2);
      g.text(String(i + 1), x + k / 2, m - 1, 'num', k * .74, { width: k + 6, color: first ? s.ink : c.hi, align: 'center', middle: true, reveal: 'none' }); const v = number(item.value * g.grow(.4 + i * .1, .7), decimals(item.value)), f = g.fit(number(item.value, decimals(item.value)), 'num', { size: 24, min: 10, width: 110, height: h });
      entryText(g, s, item, x + k + 13, m - 1, w - k - 24 - f.width, h, first ? 'head' : 'body'); g.text(v, x + w - 2, m - 1, 'num', f.size, { width: 116, min: 8, color: s.ink, align: 'right', middle: true, reveal: 'none' });
    }, { icon: 'trophy' });
  },
  podium(g) {
    const l = ranked(g).slice(0, 3), order = [1, 0, 2].filter(i => l[i]);
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      header(g, c, g.cue.kicker, g.cue.title, { lines: 1, size: 27, icon: g.cue.icon ?? 'trophy' }); const cell = 108, x0 = X + (W + g.inset) / 2 - order.length * cell / 2, base = Y + H - 12;
      order.forEach((n, i) => { const item = l[n], h = [134, 100, 70][n] * g.grow(.3 + (2 - n) * .16, .6), x = x0 + i * cell, s = n ? g.P.alt : g.P.spot; rect(g.ctx, s.bg, x + 4, base - h, cell - 8, h); if (n) rect(g.ctx, c.hi, x + 4, base - h, cell - 8, 3); if (h > 40) g.text(String(n + 1), x + cell / 2, base - h + 27, 'num', 32, { width: 60, color: s.ink, align: 'center', middle: true, reveal: 'none' }); const a = g.grow(.6 + (2 - n) * .16, .3); if (a > 0) { g.ctx.save(); g.ctx.globalAlpha *= a; g.text(item.label, x + cell / 2, base - h - 39, 'body', 19, { width: cell - 10, min: 10, lines: 2, height: 36, color: c.ink, align: 'center', middle: true, reveal: 'none' }); g.text(number(item.value, decimals(item.value)), x + cell / 2, base - h - 12, 'num', 17, { width: cell - 8, min: 8, color: c.hi, align: 'center', middle: true, reveal: 'none' }); g.ctx.restore(); } });
    });
  },
};

// Generic messaging: no real app's layout, name or colours.
const message = {
  bubbles(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, body = [...(detail ? [{ label: title, detail }] : []), ...items(g, [])], thread = body.length ? body : [{ label: title, detail: title }];
    g.panel(X, Y, W, H, 'base', { solid: true }, c => {
      const x = X + 20 + g.inset, w = W - 40 - g.inset, s = g.P.spot; disc(ctx, s.bg, x + 18, Y + 32, 18); g.text(initials(title), x + 18, Y + 32, 'head', 16, { width: 28, color: s.ink, align: 'center', middle: true, reveal: 'none' }); g.text(title, x + 48, Y + (kicker ? 25 : 32), 'head', 21, { width: w - 90, min: 10, color: c.ink, middle: true, delay: .15 }); if (kicker) g.text(kicker, x + 48, Y + 45, 'label', 12, { width: w - 90, min: 7, color: c.sub, middle: true, delay: .2 }); g.icon('chat', x + w - 14, Y + 32, 26, c.hi); rect(ctx, rgba(c.ink, .2), x, Y + 60, w, 1.5);
      // Lay out upwards from the newest message that has arrived.
      const gap = Math.min(1.1, Math.max(.25, g.duration * .55 / thread.length)) / g.pace, seen = thread.map((m, i) => clamp((g.tau - .35 - i * gap) / .3)), shown = thread.map((m, i) => i).filter(i => seen[i] > 0), next = shown.length < thread.length;
      const measure = m => { const f = g.fit(m.detail || m.label, 'body', { size: 20, min: 12, width: w * .76 - 28, lines: 6, height: 170 }); return { f, h: f.height + 27, w: Math.max(54, f.width + 28) }; };
      ctx.save(); ctx.beginPath(); ctx.rect(X + 8, Y + 62, W - 16, H - 70); ctx.clip(); const total = shown.reduce((sum, i) => sum + (measure(thread[i]).h + 9) * ease.cubic(seen[i]), 0) + (next && shown.length ? 34 : 0); let y = Y + 74 - Math.max(0, total - (H - 88));
      for (const i of shown) { const m = thread[i], b = measure(m), p = ease.cubic(seen[i]), mine = m.label !== title && i > 0, k = mine ? g.P.spot : g.P.alt, bx = mine ? x + w - b.w : x; if (y + b.h > Y + 56) { ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * 18); roundRect(ctx, bx, y, b.w, b.h, 14); ctx.fillStyle = k.bg; ctx.fill(); poly(ctx, k.bg, mine ? bx + b.w - 20 : bx + 20, y + b.h - 8, mine ? bx + b.w + 2 : bx - 2, y + b.h + 3, mine ? bx + b.w - 2 : bx + 2, y + b.h - 18); g.text(m.detail || m.label, bx + 14, y + 13, 'body', 20, { width: w * .76 - 28, min: 12, lines: 6, height: 170, color: k.ink, reveal: 'none' }); ctx.restore(); } y += (b.h + 9) * p; }
      if (next && g.tau > .2) { roundRect(ctx, x, y, 58, 28, 14); ctx.fillStyle = g.P.alt.bg; ctx.fill(); for (let i = 0; i < 3; i++) disc(ctx, g.P.alt.ink, x + 17 + i * 12, y + 14 - Math.max(0, Math.sin(g.t * 7 - i * .9)) * 4, 3.4); } ctx.restore();
    });
  },
  notification(g) {
    const { title, detail, kicker, icon } = g.cue, all = [{ label: title, detail }, ...items(g, [])].slice(0, 3); let y = Y + 4;
    all.forEach((m, i) => { const w = W - 96 - g.inset, a = g.fit(m.detail ?? '', 'body', { size: i ? 17 : 20, min: 11, width: w, lines: i ? 1 : 4, height: i ? 24 : all.length > 1 ? 56 : 100 }), h = i ? 70 : Math.max(92, a.height + 72); g.panel(X, y, W, h, i ? 'alt' : 'base', { delay: i * .22, solid: true }, c => { const q = i ? 18 : 25; disc(g.ctx, g.P.spot.bg, X + 40 + g.inset, y + (i ? h / 2 : 42), q); g.icon(i ? 'chat' : icon || 'chat', X + 40 + g.inset, y + (i ? h / 2 : 42), q * 1.1, g.P.spot.ink); const x = X + 80 + g.inset; g.text(m.label, x, y + (i ? 25 : 31), 'head', i ? 18 : 23, { width: i || !kicker ? w : w - 90, min: 11, height: i ? 26 : 34, middle: true, color: c.ink, delay: .15 + i * .22 }); if (!i && kicker) g.text(kicker, X + W - 18, y + 31, 'label', 12, { width: 84, min: 9, height: 34, middle: true, color: c.sub, align: 'right', delay: .3 }); if (m.detail) g.text(m.detail, x, y + (i ? 42 : 54), 'body', i ? 17 : 20, { width: w, min: 11, lines: i ? 1 : 4, height: i ? 25 : all.length > 1 ? 56 : 100, color: c.sub, delay: .24 + i * .22 }); }); y += h + 9; });
  },
};

const CX = 862, CY = 133, CW = 346, CH = 148;
const callIn = {
  card(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue;
    g.panel(CX, CY, CW, CH, 'base', { solid: true }, c => {
      const x = CX + 62 + g.inset, y = CY + 62, s = g.P.spot; for (let i = 0; i < 2; i++) { const q = (g.t * .8 + i * .5) % 1; ring(ctx, rgba(c.hi, (1 - q) * .7), x, y, 32 + q * 17, 2.5); } disc(ctx, s.bg, x, y, 32); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(g.t * 16) * .1 * clamp(Math.sin(g.t * 2.2) * 3)); g.icon(icon || 'phone', 0, 0, 34, s.ink); ctx.restore();
      const tx = CX + 126 + g.inset, w = CW - 146 - g.inset; g.text(kicker || 'On the line', tx, CY + 22, 'label', 15, { width: w, min: 9, color: c.hi, delay: .2 }); g.text(title, tx, CY + 59, 'head', 29, { width: w, min: 13, lines: 2, height: 44, color: c.ink, middle: true, delay: .26, onDark: true }); if (detail) g.text(detail, tx, CY + 101, 'body', 18, { width: w, min: 10, lines: 2, height: 31, color: c.sub, middle: true, delay: .36 });
      const n = 26, a = CX + 24 + g.inset, bw = (CW - 116 - g.inset) / n; for (let i = 0; i < n; i++) { const h = 3 + 15 * Math.abs(Math.sin(g.t * 7 + i * .9) * noise(i, Math.floor(g.t * 5))) * g.grow(.3, .5); rect(ctx, rgba(c.hi, .85), a + i * bw, CY + CH - 21 - h / 2, bw - 4, h); } g.text(clockText(Math.floor(g.t)), CX + CW - 20, CY + CH - 21, 'num', 18, { width: 66, color: c.ink, align: 'right', middle: true, reveal: 'none' });
    });
  },
  line(g) {
    const { title, detail, kicker, icon } = g.cue, body = [kicker, detail].filter(Boolean).join('  ·  '), w = clamp(Math.max(g.fit(title, 'head', { size: 26, min: 13, width: 240, height: 36 }).width, g.fit(body, 'body', { size: 16, min: 9, width: 240, height: 28 }).width) + 106, 230, CW), x = CX + CW - w;
    g.panel(x, CY, w, 84, 'base', { solid: true }, c => { const f = body ? 28 : 42; g.text(title, x + 82, CY + f, 'head', 26, { width: w - 104, min: 13, height: 36, color: c.ink, middle: true, delay: .2 }); if (body) g.text(body, x + 82, CY + 61, 'body', 16, { width: w - 104, min: 9, height: 28, color: c.sub, middle: true, delay: .3 }); });
    g.panel(x, CY, 66, 84, 'spot', { delay: .08, flat: true }, c => { g.icon(icon || 'phone', x + 33, CY + 42, 34 + 3 * g.pulse, c.ink); });
  },
};

const nowPlaying = {
  vinyl(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue;
    g.panel(CX + 52, CY + 10, CW - 52, CH - 22, 'base', { delay: .12, solid: true }, c => {
      const x = CX + 150, w = CW - 172; g.text(kicker || 'Now playing', x, CY + 27, 'label', 14, { width: w - 40, min: 8, color: c.hi, delay: .3 }); g.text(title, x, CY + 67, 'head', 27, { width: w, min: 12, lines: 2, height: 46, color: c.ink, middle: true, delay: .34 }); if (detail) g.text(detail, x, CY + 106, 'body', 18, { width: w, min: 10, height: 34, color: c.sub, middle: true, delay: .42 });
      for (let i = 0; i < 4; i++) { const h = 4 + 14 * Math.abs(Math.sin(g.t * (5 + i) + i * 1.7)); rect(ctx, c.hi, CX + CW - 42 + i * 7, CY + 40 - h, 4.5, h); }
    });
    g.move(CX, CY, 140, 140, 0, () => { const x = CX + 71, y = CY + 71, a = g.t * 3.4; disc(ctx, '#0c0c0f', x, y, 69); for (const r of [62, 54, 46, 38]) ring(ctx, 'rgba(255,255,255,.12)', x, y, r, 1); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 66, a, a + .42); ctx.closePath(); ctx.moveTo(x, y); ctx.arc(x, y, 66, a + Math.PI, a + Math.PI + .42); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fill(); disc(ctx, g.P.spot.bg, x, y, 27); ctx.save(); ctx.translate(x, y); ctx.rotate(a); rect(ctx, g.P.spot.ink, 9, -2, 11, 4); ctx.restore(); disc(ctx, g.P.base.bg, x, y, 5); }, .5, 'pop');
  },
  wave(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue;
    g.panel(CX, CY, CW, 132, 'base', { solid: true }, c => {
      const x = CX + 24 + g.inset, w = CW - 48 - g.inset; g.icon(icon || 'music', x + 15, CY + 41, 32, c.hi); g.text(title, x + 46, CY + (detail ? 28 : 41), 'head', 25, { width: w - 46, min: 13, height: 36, color: c.ink, middle: true, delay: .2 }); if (detail) g.text([detail, kicker].filter(Boolean).join('  ·  '), x + 46, CY + 60, 'body', 17, { width: w - 46, min: 10, height: 32, color: c.sub, middle: true, delay: .3 });
      const n = 44, s = w / n, at = clamp(g.t / g.duration); for (let i = 0; i < n; i++) { const e = .25 + .75 * noise(i, 11), live = Math.abs(i / n - at) < .05 ? 1 + .3 * Math.sin(g.t * 18 + i) : 1, h = 34 * e * live * clamp(g.grow(.2 + i * .012, .4)); rect(ctx, i / n <= at ? c.hi : rgba(c.ink, .3), x + i * s, CY + 95 - h / 2, s - 3, h); }
    });
  },
};

const rating = {
  stamp(g) {
    // An advisory. The mark is the first word of the title when it is short.
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, words = title.trim().split(/\s+/), mark = words[0].length <= 4 && !icon ? words[0] : null, rest = mark ? words.slice(1).join(' ') : title, head = rest || kicker || detail || 'Advisory', sub = rest ? detail : kicker ? detail : '';
    g.panel(CX + 90, CY + 8, CW - 90, 96, 'base', { delay: .16, solid: true }, c => { const x = CX + 128, w = CW - 150; const both = sub || (rest && kicker); g.text(head, x, CY + (both ? 40 : 56), 'head', 25, { width: w, min: 12, lines: 2, height: both ? 46 : 72, color: c.ink, middle: true, delay: .32 }); if (both) g.text([rest ? kicker : '', sub].filter(Boolean).join('  ·  '), x, CY + 78, 'body', 17, { width: w, min: 10, lines: 2, height: 36, color: c.sub, middle: true, delay: .42 }); });
    g.move(CX, CY, 112, 112, 0, () => { const s = g.P.spot; g.kit.surface(g, CX + 2, CY, 108, 112, 'spot', s, { flat: true, box: true }); ctx.strokeStyle = s.ink; ctx.lineWidth = 3; ctx.strokeRect(CX + 11, CY + 9, 90, 94); if (mark) g.text(mark, CX + 56, CY + 56, 'head', 50, { width: 78, min: 14, color: s.ink, align: 'center', middle: true, reveal: 'none' }); else g.icon(icon || 'info', CX + 56, CY + 56, 56, s.ink); }, .45, 'slam');
  },
  stars(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, score = clamp(g.cue.items?.[0]?.value ?? 5, 0, 5), p = g.grow(.3, 1);
    g.panel(CX, CY, CW, CH, 'base', { solid: true }, c => {
      const x = CX + 26 + g.inset, w = CW - 52 - g.inset; g.text(title, x, CY + 36, 'head', 27, { width: w, min: 12, lines: 2, height: 44, color: c.ink, middle: true, delay: .18 });
      for (let i = 0; i < 5; i++) { const q = clamp(score * p - i), cx = x + 19 + i * 43, s = 19 * (q > 0 && q < 1 ? 1 + .2 * Math.sin(q * Math.PI) : 1); star5(ctx, cx, CY + 82, s); ctx.fillStyle = rgba(c.ink, .2); ctx.fill(); if (q > 0) { ctx.save(); ctx.beginPath(); ctx.rect(cx - 24, CY + 56, 5 + 38 * q, 52); ctx.clip(); star5(ctx, cx, CY + 82, s); ctx.fillStyle = c.hi; ctx.fill(); ctx.restore(); } }
      g.text((score * p).toFixed(1), x + w, CY + 82, 'num', 40, { width: 92, color: c.ink, align: 'right', middle: true, reveal: 'none' }); g.text([kicker, detail].filter(Boolean).join('  ·  '), x, CY + 124, 'body', 16, { width: w, min: 10, lines: 2, height: 34, color: c.sub, middle: true, delay: .5 });
    });
  },
};

export const panelTemplates = { quote, fact, stat, list, poll, leaderboard, message, 'call-in': callIn, 'now-playing': nowPlaying, rating };
