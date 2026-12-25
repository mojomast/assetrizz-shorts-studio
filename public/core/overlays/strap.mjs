// The strip above the captions (64-1216 x 438-540) and the score lane.
import { TAU, clamp, mix, noise, ease, rgba, rect, disc, ring, line, poly, roundRect } from './draw.mjs';
import { contrastRatio } from '../tv-art.mjs';
import { weatherIcon } from './icons.mjs';
import { setType } from './text.mjs';

const initials = name => String(name).split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).slice(0, 2).map(w => w.match(/[\p{L}\p{N}]/u)[0].toUpperCase()).join('') || '•';
const clockText = s => [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
export const readout = (cue, t) => {
  if (cue.type === 'chart') return `${cue.percent ?? 0}%`;
  if (cue.type === 'weather') return `${cue.celsius ?? 0}°C`;
  if (cue.type !== 'clock' && cue.type !== 'countdown') return '';
  return clockText(cue.type === 'clock' ? Math.floor(t) : Math.max(0, Math.ceil(cue.duration - (t - cue.start) - 1e-9)));
};

// Title over supporting copy, optically centred between two edges.
function stack(g, c, title, detail, x, y, h, width, size, sub, delay = .2, options = {}) {
  const { color = c.ink, subColor = c.sub, align = 'left', role = 'body', onDark = true } = options;
  if (!detail) return g.text(title, x, y + h / 2, 'head', size * 1.12, { width, lines: h > 70 ? 2 : 1, height: h - 12, color, middle: true, delay, align, onDark });
  const top = { size, min: size * .5, width, height: h * .52 }, under = { size: sub, min: sub * .68, width, height: h * .37 };
  const head = g.fit(title, 'head', top), body = g.fit(detail, role, under), gap = Math.min(17, h * .18, Math.max(4, h - 16 - head.height - body.height)), y0 = y + (h - head.height - gap - body.height) / 2;
  g.text(title, x, y0, 'head', size, { ...top, color, delay, align, onDark });
  g.text(detail, x, y0 + head.height + gap, role, sub, { ...under, color: subColor, delay: delay + .12, align });
  return head;
}

const lowerThird = {
  classic(g) {
    const { title, detail, kicker, icon } = g.cue, pad = 24 + g.inset, tile = icon ? 92 : 0, x = 64 + tile;
    const bare = !detail && !kicker;
    const name = g.fit(title, 'head', { size: bare ? 44 : 37, min: 20, width: 760 }), w = clamp(name.width + pad + 50, 260, 860), h = bare ? 66 : 54, y = bare ? 464 : 443;
    if (!bare) {
      const role = g.fit(detail ?? '', 'label', { size: 17, min: 11, width: 640 });
      const lead = kicker ? g.fit(kicker, 'label', { size: 17, min: 11, width: 260 }).width + (detail ? 34 : 0) : 0;
      g.panel(x, 497, role.width + lead + pad + 34, 36, 'spot', { delay: .16 }, c => {
        if (kicker) { g.text(kicker, x + pad, 515.5, 'label', 17, { width: 260, min: 11, color: c.hi, middle: true, delay: .3 }); if (detail) rect(g.ctx, rgba(c.ink, .5), x + pad + lead - 18, 507, 2, 17); }
        if (detail) g.text(detail, x + pad + lead, 515.5, 'label', 17, { width: 640, min: 11, color: c.ink, middle: true, delay: .34 });
      });
    }
    g.panel(x, y, w, h, 'base', {}, c => g.text(title, x + pad, y + h / 2, 'head', bare ? 44 : 37, { width: 760, min: 20, color: c.ink, middle: true, delay: .14, onDark: true }));
    if (icon) g.panel(64, 443, 84, 90, 'accent', { delay: .06 }, c => g.icon(icon, 106 + g.inset / 2, 488, 50, c.ink));
  },
  split(g) {
    const { title, detail, kicker, icon } = g.cue, pad = 24, y = 462, h = 66;
    const name = g.fit(title, 'head', { size: 34, min: 19, width: detail || kicker ? 560 : 1000, lines: detail ? 2 : 1, height: 52 }), ix = icon ? 44 : 0;
    const w = name.width + pad * 2 + ix + g.inset + 14, side = 1152 - w;
    if (detail || kicker) {
      const body = g.fit(detail ?? '', 'body', { size: 23, min: 15, width: side - 64, lines: kicker ? 1 : 2, height: kicker ? 24 : 50 }), k = kicker ? g.fit(kicker, 'label', { size: 14, min: 9, width: side - 64 }).width : 0;
      g.panel(64 + w - 14, y, Math.min(side + 14, Math.max(body.width, k) + 66), h, 'base', { delay: .2 }, c => {
        const bx = 64 + w + 12;
        if (kicker) g.text(kicker, bx, y + 14, 'label', 14, { width: side - 64, min: 9, color: c.hi, delay: .4 });
        if (detail) g.text(detail, bx, y + (kicker ? 44 : h / 2), 'body', 23, { width: side - 64, min: 15, lines: kicker ? 1 : 2, height: kicker ? 24 : 50, color: c.ink, middle: true, delay: .44 });
      });
    }
    g.panel(64, y, w, h, 'spot', {}, c => {
      if (icon) g.icon(icon, 64 + pad + g.inset + 13, y + h / 2, 32, c.ink);
      g.text(title, 64 + pad + g.inset + ix, y + h / 2, 'head', 34, { width: detail || kicker ? 560 : 1000, min: 19, lines: detail ? 2 : 1, height: 52, color: c.ink, middle: true, delay: .14 });
    });
  },
  minimal(g) {
    // Copy on its own snug backing, no plate.
    const { title, detail, kicker } = g.cue, rows = [[title, 'head', 40, 52, 'base', 1000]];
    if (detail) rows.push([detail, 'body', 21, 32, 'spot', 1060]);
    if (kicker) { if (detail) rows[1][0] = `${kicker}  ·  ${detail}`; else rows.push([kicker, 'body', 21, 32, 'spot', 1060]); }
    let y = 534 - rows.reduce((sum, r) => sum + r[3], 0);
    rows.forEach(([value, role, size, h, tone, width], i) => {
      const c = g.P[tone], w = g.fit(value, role, { size, min: size * .5, width }).width + 36;
      g.move(64, y, w, h, i * .14, () => { rect(g.ctx, c.bg, 64, y, w, h); g.text(value, 82, y + h / 2, role, size, { width, min: size * .5, color: c.ink, middle: true, delay: .1 + i * .16 }); }, .5, 'wipe');
      y += h;
    });
  },
  badge(g) {
    const { title, detail, kicker, icon } = g.cue, { ctx } = g, r = 43, cx = 110, cy = 488;
    const width = 780, name = g.fit(title, 'head', { size: 34, min: 18, width }), sub = [kicker, detail].filter(Boolean).join('  ·  ');
    const body = g.fit(sub, 'body', { size: 19, min: 12, width });
    const w = Math.max(name.width, body.width) + 110;
    g.panel(cx, 454, w, 70, 'base', { delay: .14 }, c => stack(g, c, title, sub, cx + 62, 454, 68, width, 34, 19, .3));
    g.move(cx - r, cy - r, r * 2, r * 2, 0, () => {
      const c = g.P.spot; disc(ctx, g.P.base.bg, cx, cy, r + 4); disc(ctx, c.bg, cx, cy, r);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(g.t * .5); ctx.setLineDash([9, 6]); ring(ctx, rgba(c.ink, .55), 0, 0, r - 6, 2); ctx.restore();
      if (icon) g.icon(icon, cx, cy, 44, c.ink); else g.text(initials(title), cx, cy, 'head', 34, { width: 60, color: c.ink, align: 'center', middle: true, reveal: 'none' });
    }, .5, 'pop');
  },
};

const scoreboard = {
  stack(g) {
    const { title, detail = '', scoreA = 0, scoreB = 0 } = g.cue;
    [[title, scoreA, 'spot', scoreA >= scoreB], [detail, scoreB, 'accent', scoreB >= scoreA]].forEach(([name, score, tone, lead], i) => {
      const y = 37 + i * 39;
      g.panel(690, y, 246, 37, 'base', { delay: i * .12, flat: true }, c => {
        g.text(name, 710, y + 18.5, 'label', 20, { width: 142, min: 9, color: c.ink, middle: true, delay: .2 + i * .1 });
        const s = g.P[tone]; rect(g.ctx, s.bg, 690, y, 7, 37); rect(g.ctx, lead ? s.bg : g.P.alt.bg, 866, y, 70, 37);
        g.text(String(Math.round(score * g.grow(.2, .5))), 901, y + 18.5, 'num', 27, { width: 60, color: lead ? s.ink : g.P.alt.ink, align: 'center', middle: true, reveal: 'none' });
      });
    });
  },
  tiles(g) {
    const { title, detail = '', scoreA = 0, scoreB = 0 } = g.cue;
    [[title, scoreA, 'spot', 690], [detail, scoreB, 'accent', 815]].forEach(([name, score, tone, x], i) => {
      g.move(x, 38, 121, 76, i * .12, () => {
        const c = g.P[tone], b = g.P.base; rect(g.ctx, c.bg, x, 38, 121, 48); rect(g.ctx, b.bg, x, 86, 121, 28);
        g.text(String(Math.round(score * g.grow(.2, .5))), x + 60, 62, 'num', 42, { width: 106, color: c.ink, align: 'center', middle: true, reveal: 'none' });
        g.text(name, x + 60, 100, 'label', 16, { width: 108, min: 8, color: b.ink, align: 'center', middle: true, reveal: 'none' });
      });
    });
  },
};

const bumper = {
  ident(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, sub = detail || g.station.name || '';
    g.panel(64, 442, 1146, 92, 'base', {}, c => {
      const k = kicker ? g.tag(kicker, 1176, 458, 26, c, { align: 'right', delay: .5, max: 260 }) + 24 : 0;
      stack(g, c, title, sub, 344, 442, 90, 830 - k, 46, 21, .3);
    });
    g.panel(64, 442, 236, 92, 'spot', { delay: .08 }, c => {
      ctx.save(); ctx.beginPath(); ctx.rect(66, 444, 230, 86); ctx.clip();
      for (let i = 0; i < 3; i++) { const q = 60 + ((g.t * 36 + i * 100) % 300); poly(ctx, rgba(c.ink, .09), q, 442, q + 34, 442, q + 6, 534, q - 28, 534); } ctx.restore();
      g.text(g.station.logo || initials(g.station.name || title), 176 + g.inset / 2, 488, 'head', 56, { width: 180, color: c.ink, align: 'center', middle: true, delay: .22 });
    });
  },
  slab(g) {
    const { title, detail, kicker } = g.cue, sub = [kicker, detail].filter(Boolean).join('  ·  '), size = sub ? 50 : 60;
    const w = clamp(g.fit(title, 'head', { size, min: 26, width: 900 }).width + 120, 460, 1050), x = 640 - w / 2;
    for (const [side, d] of [[-1, .22], [1, .22]]) for (let i = 0; i < 3; i++) {
      const p = g.grow(d + i * .07, .6) * (1 - g.o), len = (i === 0 ? 1 : i === 1 ? .7 : .45) * Math.min(300, x - 84), y = 464 + i * 20, bx = side < 0 ? x - 14 - len * p : x + w + 14;
      rect(g.ctx, [g.P.spot, g.P.accent, g.P.base][i].bg, bx, y, len * p, 10);
    }
    g.panel(x, 442, w, sub ? 60 : 88, 'spot', {}, c => g.text(title, 640, sub ? 472 : 486, 'head', size, { width: 900, min: 26, color: c.ink, align: 'center', middle: true, delay: .16 }));
    if (sub) { const bw = g.fit(sub, 'label', { size: 17, min: 11, width: 900 }).width + 48; g.panel(640 - bw / 2, 502, bw, 32, 'base', { delay: .24 }, c => g.text(sub, 640, 518, 'label', 17, { width: 900, min: 11, color: c.ink, align: 'center', middle: true, delay: .4 })); }
  },
  orbit(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, cx = 126, cy = 489, sub = [kicker, detail || g.station.name].filter(Boolean).join('  ·  ');
    const w = clamp(Math.max(g.fit(title, 'head', { size: 42, min: 21, width: 860 }).width, g.fit(sub, 'body', { size: 21, min: 14, width: 860 }).width) + 140, 420, 1080);
    g.panel(cx, 450, w, 78, 'base', { delay: .18 }, c => stack(g, c, title, sub, cx + 78, 450, 76, 860, 42, 21, .36));
    g.move(cx - 50, cy - 50, 100, 100, 0, () => {
      disc(ctx, g.P.spot.bg, cx, cy, 48); disc(ctx, g.P.base.bg, cx, cy, 39);
      ring(ctx, g.P.accent.bg, cx, cy, 44, 5, g.t * 1.6, g.t * 1.6 + 1.9);
      if (icon) g.icon(icon, cx, cy, 44, g.P.base.ink); else g.text(g.station.logo || initials(title), cx, cy, 'head', 32, { width: 64, color: g.P.base.ink, align: 'center', middle: true, reveal: 'none' });
      disc(ctx, g.P.accent.bg, cx + Math.cos(g.t * 1.6 + 1.9) * 44, cy + Math.sin(g.t * 1.6 + 1.9) * 44, 6);
    }, .5, 'pop');
  },
};

const explainer = {
  card(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue;
    g.panel(64, 442, 1146, 92, 'paper', {}, c => {
      const k = kicker ? g.tag(kicker, 1180, 456, 24, c, { align: 'right', delay: .5, max: 250 }) + 20 : 0;
      stack(g, c, title, detail, 196, 440, 88, 980 - k, 36, 22, .26, { onDark: false });
      rect(ctx, rgba(c.ink, .16), 190, 526, 1000, 4); rect(ctx, c.hi, 190, 526, 1000 * clamp(g.t / g.duration), 4);
    });
    g.panel(64, 442, 104, 92, 'spot', { delay: .08 }, c => g.icon(icon || 'info', 116 + g.inset / 2, 488, 56, c.ink));
  },
  note(g) {
    const { title, kicker, icon } = g.cue, detail = [kicker, g.cue.detail].filter(Boolean).join('  ·  '), tw = g.fit(title, 'head', { size: 30, min: 16, width: 340, lines: 2, height: 66 }).width + 104;
    if (detail) { const dw = g.fit(detail, 'body', { size: 26, min: 15, width: 1086 - tw, lines: 2, height: 62 }).width; g.panel(64 + tw - 12, 452, dw + 60, 78, 'base', { delay: .22 }, c => { g.text(detail, 64 + tw + 14, 491, 'body', 26, { width: 1086 - tw, min: 15, lines: 2, height: 62, color: c.ink, middle: true, delay: .4 }); }); }
    g.panel(64, 446, tw, 88, 'spot', {}, c => {
      g.icon(icon || 'bulb', 100 + g.inset / 2, 490, 38, c.ink);
      g.text(title, 132 + g.inset / 2, 490, 'head', 30, { width: 340, min: 16, lines: 2, height: 66, color: c.ink, middle: true, delay: .16 });
    });
  },
};

const ticker = {
  crawl(g) {
    const { ctx } = g, { title, detail = '', kicker } = g.cue, lw = clamp(g.fit(title, 'head', { size: 27, min: 14, width: 270, height: 50 }).width + 62, 150, 330), y = 474, h = 58;
    g.panel(64, y, 1146, h, 'base', { solid: true }, c => {
      ctx.save(); ctx.beginPath(); ctx.rect(64 + lw + 4, y, 1130 - lw, h); ctx.clip();
      const size = 28, role = g.kit.body, copy = role.upper ? detail.toUpperCase() : detail, parts = copy.split(/\s*[|•]\s*/).filter(Boolean);
      setType(ctx, role, size); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      const widths = parts.map(part => ctx.measureText(part).width + 84), stride = widths.reduce((sum, w) => sum + w, 0);
      const m = y + h / 2, mark = g.P.spot.bg === c.bg ? c.hi : g.P.spot.bg;
      let x = 64 + lw + 32 + (1 - g.grow(.1, .8)) * 260 - (Math.max(0, g.t - .4) * 104) % (stride || 1);
      for (let i = 0; parts.length && x < 1216; x += widths[i++ % parts.length]) {
        const w = widths[i % parts.length]; if (x + w < 64) continue;
        ctx.fillStyle = c.ink; ctx.fillText(parts[i % parts.length], x, m + size * .35);
        poly(ctx, mark, x + w - 52, m, x + w - 42, m - 10, x + w - 32, m, x + w - 42, m + 10);
      }
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.restore();
    });
    g.panel(64, y, lw, h, 'spot', { delay: .1 }, c => g.text(title, 64 + lw / 2 + g.inset / 2, y + h / 2, 'head', 27, { width: 270, min: 14, height: 50, color: c.ink, align: 'center', middle: true, delay: .2 }));
    if (kicker) g.tag(kicker, 64, 444, 26, g.P.base, { delay: .4, perch: true });
  },
  flip(g) {
    const { ctx } = g, { title, detail = '', kicker } = g.cue, parts = detail.split(/\s*[|•·;]\s*|(?<=[.!?])\s+/).filter(Boolean), items = parts.length ? parts : [title];
    const hold = Math.max(1.6, Math.min(4, g.duration / items.length)), at = g.t / hold, i = Math.floor(at) % items.length, q = items.length > 1 ? clamp((at % 1) * hold / .32) : 1;
    g.panel(64, 452, 1146, 80, 'base', { delay: .08, solid: true }, c => {
      ctx.save(); ctx.beginPath(); ctx.rect(70, 492, 1080, 36); ctx.clip();
      const row = (n, dy) => g.text(items[n], 88 + g.inset, 510 + dy, 'body', 25, { width: 1030, min: 11, height: 34, color: c.ink, middle: true, reveal: 'none' });
      row(i, (1 - ease.cubic(q)) * 38); if (q < 1 && at >= 1) row((i + items.length - 1) % items.length, -ease.cubic(q) * 38);
      ctx.restore();
      if (items.length > 1) items.slice(0, 8).forEach((_, n) => rect(ctx, n === i % 8 ? c.hi : rgba(c.ink, .28), 1176, 460 + n * 8.4, 14, 4));
      if (kicker) g.text(kicker, 1150, 472, 'label', 15, { width: 300, min: 9, align: 'right', color: c.hi, middle: true, delay: .4 });
    });
    const w = g.fit(title, 'head', { size: 23, min: 13, width: 560 }).width + 50;
    g.panel(64, 444, w, 42, 'spot', {}, c => g.text(title, 86 + g.inset, 465, 'head', 23, { width: 560, min: 13, height: 36, color: c.ink, middle: true, delay: .16 }));
  },
};

const people = g => g.cue.items?.length ? g.cue.items : [{ label: g.cue.detail || g.cue.title, detail: g.cue.detail ? g.cue.title : '' }];
const credits = {
  pair(g) {
    // Role right, name left, meeting on a centre rule.
    const { ctx } = g, { title, detail, kicker } = g.cue;
    if (!detail || kicker) return credits.stack(g);
    const a = g.fit(title, 'label', { size: 21, min: 11, width: 420 }).width, b = g.fit(detail, 'head', { size: 40, min: 18, width: 600 }).width, x = clamp(640 - (a + b + 48) / 2, 92, 480) + a + 24;
    g.panel(x - a - 58, 450, a + b + 116 + g.inset, 78, 'base', { solid: true }, c => {
      g.text(title, x - 24, 489, 'label', 21, { width: 420, min: 11, color: c.sub, align: 'right', middle: true, delay: .2 });
      const p = g.grow(.1, .5); rect(ctx, c.hi, x - 1.5, 489 - 24 * p, 3, 48 * p);
      g.text(detail, x + 24, 489, 'head', 40, { width: 600, min: 18, color: c.ink, middle: true, delay: .32, onDark: true });
    });
  },
  stack(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, small = detail ? [kicker, title].filter(Boolean).join('  ·  ') : kicker, big = detail || title;
    const w = clamp(Math.max(g.fit(big, 'head', { size: 44, min: 20, width: 880 }).width, small ? g.fit(small, 'label', { size: 17, min: 10, width: 800 }).width + 140 : 0) + 120, 420, 1120), x = 640 - w / 2;
    g.panel(x, 442, w, 92, 'base', { solid: true }, c => {
      if (small) {
        const s = g.text(small, 640, 459, 'label', 17, { width: 800, min: 10, color: c.hi, align: 'center', delay: .2 }), p = g.grow(.3, .6), q = Math.min(70, (w - s.width) / 2 - 56) * p;
        for (const d of [-1, 1]) line(ctx, rgba(c.hi, .7), 1.5, 640 + d * (s.width / 2 + 18), 465, 640 + d * (s.width / 2 + 18 + q), 465);
      }
      g.text(big, 640, small ? 503 : 488, 'head', 44, { width: 880, min: 20, color: c.ink, align: 'center', middle: true, delay: .3, onDark: true });
    });
  },
  crawl(g) {
    // Pages of three names; each page deals itself in.
    const list = people(g), pages = Math.ceil(list.length / 3), span = g.duration / pages, page = Math.min(pages - 1, Math.floor(g.t / span)), local = (g.t - page * span) / Math.min(1, span * .4);
    const head = g.cue.items?.length ? g.cue.title : g.cue.kicker, lw = head ? g.fit(head, 'head', { size: 27, min: 14, width: 230, lines: 2, height: 64 }).width + 60 : 0;
    const row = list.slice(page * 3, page * 3 + 3), cell = (1110 - lw) / Math.max(row.length, list.length > 2 ? 3 : list.length);
    g.panel(64, 444, 1146, 88, 'base', { solid: true }, c => row.forEach((item, i) => {
      const x = 64 + lw + 28 + i * cell, p = ease.cubic(clamp(local - i * .14)); g.ctx.save(); g.ctx.globalAlpha *= page ? p : clamp(g.grow(.25 + i * .12, .4)); g.ctx.translate(0, (1 - p) * 10);
      if (i) rect(g.ctx, rgba(c.ink, .2), x - 18, 464, 1.5, 48);
      if (item.detail) g.text(item.detail, x, 454, 'label', 14, { width: cell - 34, min: 9, height: 24, color: c.hi, reveal: 'none' });
      g.text(item.label, x, item.detail ? 503 : 488, 'head', 27, { width: cell - 34, min: 13, lines: 2, height: 42, color: c.ink, middle: true, reveal: 'none' }); g.ctx.restore();
    }));
    if (head) g.panel(64, 444, lw, 88, 'spot', { delay: .08 }, c => g.text(head, 64 + lw / 2 + g.inset / 2, 488, 'head', 27, { width: 230, min: 14, lines: 2, height: 64, color: c.ink, align: 'center', middle: true, delay: .18 }));
  },
};

const standby = {
  bars(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, sub = [kicker, detail || g.station.name].filter(Boolean).join('  ·  ');
    const colors = ['#d8d8d2', '#d9c832', '#37bcc6', '#3fae4e', '#b84aa8', '#cf3c36', '#2f55b8'];
    g.panel(230, 442, 820, 92, 'base', { solid: true }, c => {
      ctx.save(); ctx.beginPath(); ctx.rect(242, 452, 236, 70); ctx.clip();
      const bw = 236 / 7; colors.forEach((color, i) => { const p = g.grow(.1 + i * .05, .4); rect(ctx, g.kit.id === 'noir' ? `rgb(${[222, 190, 160, 130, 98, 70, 44][i]},${[218, 186, 157, 127, 96, 68, 43][i]},${[206, 176, 148, 120, 90, 64, 40][i]})` : color, 242 + i * bw, 522 - 70 * p, bw + .6, 70 * p); });
      rect(ctx, 'rgba(255,255,255,.18)', 242, 452 + (g.t * 40) % 80 - 10, 236, 8); ctx.restore();
      stack(g, c, title, sub, 506, 442, 90, 510, 36, 20, .3);
    });
  },
  signal(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, sub = [kicker, detail || g.station.name].filter(Boolean).join('  ·  ');
    const w = clamp(Math.max(g.fit(title, 'head', { size: 36, min: 18, width: 640 }).width, g.fit(sub, 'body', { size: 20, min: 12, width: 640 }).width) + 240, 460, 900), x = 640 - w / 2;
    g.panel(x, 446, w, 86, 'base', { solid: true }, c => {
      if (icon) g.icon(icon, x + 68, 489, 48, c.hi); else { disc(ctx, c.hi, x + 58, 489, 7); for (let i = 0; i < 3; i++) { const q = clamp(Math.sin(g.t * 3 - i * .8) * .5 + .6); for (const s of [0, Math.PI]) ring(ctx, rgba(c.hi, .25 + .75 * q), x + 58, 489, 17 + i * 9, 4, s - .72, s + .72); } }
      stack(g, c, title, sub, x + 122, 446, 84, 640, 36, 20, .26);
      for (let i = 0; i < 3; i++) disc(ctx, rgba(c.hi, .25 + .75 * clamp(Math.sin(g.t * 4 - i * .9))), x + w - 74 + i * 18, 489, 5);
    });
  },
};

function digits(g, value, x, y, size, color, bg) {
  // Fixed cells stop the readout from jittering as it counts.
  const cell = size * .66; let px = x;
  for (const ch of value) { const w = ch === ':' ? cell * .5 : cell; if (bg && ch !== ':') { roundRect(g.ctx, px + 1.5, y - size * .56, w - 3, size * 1.12, 4); g.ctx.fillStyle = bg; g.ctx.fill(); } g.text(ch, px + w / 2, y, 'num', size, { width: w * 1.1, color, align: 'center', middle: true, reveal: 'none' }); px += w; }
}
const digitWidth = (value, size) => [...value].reduce((w, ch) => w + size * .66 * (ch === ':' ? .5 : 1), 0);

const clock = {
  digital(g) {
    const { title, detail, kicker } = g.cue, value = readout(g.cue, g.programTime), dw = digitWidth(value, 50) + 56, sub = [kicker, detail].filter(Boolean).join('  ·  ');
    const tw = Math.max(g.fit(title, 'head', { size: 32, min: 17, width: 560 }).width, g.fit(sub, 'body', { size: 19, min: 12, width: 560 }).width) + 74;
    g.panel(64 + dw - 10, 454, tw, 72, 'base', { delay: .16 }, c => { stack(g, c, title, sub, 64 + dw + 22, 452, 72, 560, 32, 19, .3); });
    g.panel(64, 446, dw, 86, 'spot', {}, c => { digits(g, value, 92 + g.inset / 2, 486, 50, c.ink); const s = (g.programTime % 60) / 60; rect(g.ctx, rgba(c.ink, .22), 86 + g.inset, 519, dw - 46, 4); rect(g.ctx, c.ink, 86 + g.inset, 519, (dw - 46) * s, 4); });
  },
  dial(g) {
    const { ctx } = g, { title, detail } = g.cue, cx = 110, cy = 488, value = readout(g.cue, g.programTime), s = g.programTime % 60;
    const tw = Math.max(g.fit(title, 'head', { size: 30, min: 16, width: 520 }).width, g.fit(detail ?? '', 'body', { size: 19, min: 12, width: 520 }).width), dw = digitWidth(value, 36);
    g.panel(cx, 456, tw + dw + 150, 66, 'base', { delay: .14 }, c => { digits(g, value, cx + 62, 489, 36, c.hi); rect(ctx, rgba(c.ink, .25), cx + 76 + dw, 470, 1.5, 38); stack(g, c, title, detail, cx + 94 + dw, 456, 64, 520, 30, 19, .3); });
    g.move(64, 442, 92, 92, 0, () => {
      disc(ctx, g.P.spot.bg, cx, cy, 45); disc(ctx, g.P.paper.bg, cx, cy, 38); const ink = g.P.paper.ink;
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = i % 3 ? 32 : 29; line(ctx, ink, i % 3 ? 1.5 : 3, cx + Math.sin(a) * r, cy - Math.cos(a) * r, cx + Math.sin(a) * 35, cy - Math.cos(a) * 35); }
      const m = g.programTime / 60 * TAU / 60 * 60, a = s * TAU / 60; line(ctx, ink, 4, cx, cy, cx + Math.sin(m / 60) * 20, cy - Math.cos(m / 60) * 20); line(ctx, g.P.paper.hi, 2.5, cx - Math.sin(a) * 7, cy + Math.cos(a) * 7, cx + Math.sin(a) * 30, cy - Math.cos(a) * 30); disc(ctx, ink, cx, cy, 4);
    }, .5, 'pop');
  },
};

const chart = {
  bar(g) {
    const { ctx } = g, { title, detail, percent = 0, kicker } = g.cue, p = g.grow(.15, .75), n = 24, x0 = 500, step = 25, sub = [kicker, detail].filter(Boolean).join('  ·  ');
    g.panel(64, 442, 1146, 92, 'base', { solid: true }, c => {
      stack(g, c, title, sub, 90 + g.inset, 442, 90, 380 - g.inset, 32, 20, .2);
      for (let i = 0; i < n; i++) { const lit = clamp(percent * p / 100 * n - i); rect(ctx, rgba(c.ink, .17), x0 + i * step, 466, step - 4, 44); if (lit > 0) rect(ctx, c.hi, x0 + i * step, 466, (step - 4) * lit, 44); }
      g.text(`${Math.round(percent * p)}%`, 1192, 488, 'num', 50, { width: 86, min: 20, color: c.ink, align: 'right', middle: true, reveal: 'none' });
    });
  },
  split(g) {
    const { ctx } = g, { title, detail, percent = 0, items } = g.cue, p = g.grow(.15, .8), at = 64 + 1146 * mix(.5, clamp(percent / 100, .0, 1), p), a = g.P.spot, b = g.P.alt;
    g.panel(64, 440, 1146, 32, 'base', { flat: true, solid: true }, c => { g.text([title, detail].filter(Boolean).join('  —  '), 640, 456, 'label', 17, { width: 1090, min: 10, color: c.ink, align: 'center', middle: true, delay: .2 }); });
    g.move(64, 472, 1146, 60, .1, () => {
      rect(ctx, b.bg, 64, 472, 1146, 60); rect(ctx, a.bg, 64, 472, at - 64, 60); rect(ctx, a.ink, at - 1.5, 472, 3, 60);
      const left = at - 64, right = 1210 - at, la = items?.[0]?.label, lb = items?.[1]?.label;
      const side = (value, name, x, w, c, align) => { if (w < 60) return; const s = align === 'left' ? 1 : -1, v = g.fit(`${value}%`, 'num', { size: 42, min: 16, width: w - 36 }); g.text(`${value}%`, x + s * 20, 502, 'num', 42, { width: w - 36, min: 16, color: c.ink, align, middle: true, reveal: 'none' }); if (name && w - v.width > 120) g.text(name, x + s * (36 + v.width), 502, 'label', 18, { width: w - v.width - 60, min: 9, color: c.ink, align, middle: true, reveal: 'none' }); };
      side(Math.round(percent * p), la, 64, left, a, 'left'); side(100 - Math.round(percent * p), lb, 1210, right, b, 'right');
    });
  },
};

const comingUp = {
  promo(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, tag = kicker || 'Coming up';
    const w = clamp(Math.max(g.fit(title, 'head', { size: 40, min: 20, width: 760 }).width, g.fit(detail ?? '', 'body', { size: 21, min: 14, width: 760 }).width) + 150, 400, 910), tw = g.fit(tag, 'head', { size: 24, min: 12, width: 168, lines: 2, height: 58 }).width + 50, x = 1210 - w - tw;
    g.panel(x + tw - 10, 442, w + 10, 92, 'base', { delay: .1 }, c => {
      stack(g, c, title, detail, x + tw + 26, 442, 90, Math.min(760, w - 136), 40, 21, .28);
      for (let i = 0; i < 3; i++) { const q = 1118 + i * 20, a = .25 + .75 * clamp(Math.sin(g.t * 5 - i * .9)); ctx.lineJoin = 'miter'; line(ctx, rgba(c.hi, a), 6, q, 470, q + 15, 488, q, 506); }
    });
    g.panel(x, 442, tw, 92, 'spot', {}, c => icon ? (g.icon(icon, x + tw / 2, 472, 34, c.ink), g.text(tag, x + tw / 2, 513, 'label', 16, { width: tw - 24, min: 9, height: 30, color: c.ink, align: 'center', middle: true, delay: .2 })) : g.text(tag, x + tw / 2 + g.inset / 2, 488, 'head', 24, { width: 168, min: 12, lines: 2, height: 58, color: c.ink, align: 'center', middle: true, delay: .14 }));
  },
  next(g) {
    // A running order: this programme, then what follows.
    const { ctx } = g, { title, detail, kicker, items } = g.cue, list = items?.length ? items.slice(0, 3) : [{ label: title, detail }], lead = items?.length ? title : kicker || 'Next';
    const lw = g.fit(lead, 'head', { size: 34, min: 15, width: 230, lines: 2, height: 64 }).width + 64, cell = Math.min(420, (1146 - lw) / list.length);
    list.forEach((item, i) => { const x = 64 + lw + i * cell; g.panel(x + 6, 448, cell - 8, 84, i ? 'alt' : 'base', { delay: .14 + i * .12 }, c => { stack(g, c, item.label, item.detail, x + 28 + g.inset, 448, 82, cell - 62 - g.inset, 28, 17, .3 + i * .12, { role: 'label', subColor: c.hi }); }); });
    g.panel(64, 442, lw, 92, 'spot', {}, c => { g.text(lead, 64 + lw / 2 + g.inset / 2, 488, 'head', 34, { width: 230, min: 15, lines: 2, height: 64, color: c.ink, align: 'center', middle: true, delay: .14 }); });
  },
};

const location = {
  pin(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, sub = [kicker, detail].filter(Boolean).join('  ·  ');
    const w = Math.max(g.fit(title, 'head', { size: 40, min: 19, width: 780 }).width, g.fit(sub, 'body', { size: 21, min: 13, width: 780 }).width) + 150;
    g.panel(64, 452, w, 78, 'paper', {}, c => stack(g, c, title, sub, 170, 452, 76, 780, 40, 21, .24, { onDark: false }));
    const drop = g.lin(.12, .5), y = 478 - (1 - ease.cubic(drop)) * 60 - Math.abs(Math.sin(drop * Math.PI * 2)) * 8 * (1 - drop), r = (g.t * .7) % 1;
    if (drop > 0 && g.o < 1) { ctx.save(); ctx.globalAlpha *= clamp(drop * 3) * (1 - g.o); ctx.beginPath(); ctx.ellipse(118, 516, 12 + r * 22, 4 + r * 7, 0, 0, TAU); ctx.strokeStyle = rgba(g.P.paper.hi, 1 - r); ctx.lineWidth = 2.5; ctx.stroke();
      // A package whose highlight matches its paper needs a darker pin.
      const c = contrastRatio(g.P.spot.bg, g.P.paper.bg) > 1.4 ? g.P.spot : { bg: g.P.paper.hi, ink: g.P.paper.bg }; ctx.beginPath(); ctx.moveTo(118, y + 38); ctx.bezierCurveTo(88, y + 6, 84, y - 34, 118, y - 34); ctx.bezierCurveTo(152, y - 34, 148, y + 6, 118, y + 38); ctx.closePath(); ctx.fillStyle = c.bg; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = g.P.paper.bg; ctx.stroke();
      if (icon && icon !== 'pin') g.icon(icon, 118, y - 9, 24, c.ink); else disc(ctx, c.ink, 118, y - 9, 9); ctx.restore(); }
  },
  map(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, sub = [kicker, detail].filter(Boolean).join('  ·  ');
    const w = Math.max(g.fit(title, 'head', { size: 36, min: 18, width: 700 }).width, g.fit(sub, 'body', { size: 20, min: 13, width: 700 }).width) + 74;
    g.panel(262, 454, w, 72, 'base', { delay: .2 }, c => stack(g, c, title, sub, 296, 454, 70, 700, 36, 20, .36));
    g.panel(64, 442, 212, 92, 'alt', { solid: true }, c => {
      ctx.save(); ctx.beginPath(); ctx.rect(70, 448, 200, 80); ctx.clip();
      ctx.beginPath(); for (let k = 0; k < 6; k++) for (let i = 0; i <= 20; i++) { const x = 70 + i * 10, y = 442 + k * 18 + Math.sin(i * .5 + k * .7) * 9; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = rgba(c.ink, .28); ctx.lineWidth = 1.4; ctx.stroke();
      const p = g.grow(.35, .9); ctx.save(); ctx.setLineDash([8, 6]); ctx.beginPath(); for (let i = 0; i <= 20 * p; i++) { const u = i / 20, x = 86 + 118 * u, y = 516 - 34 * u + Math.sin(u * 7) * 12; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.strokeStyle = c.hi; ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
      disc(ctx, c.ink, 86, 516, 5); const r = (g.t * .8) % 1; if (p > .95) { ring(ctx, rgba(c.hi, 1 - r), 204, 490, 7 + r * 20, 2.5); g.icon('pin', 204, 478, 32, c.ink, { weight: 3 }); }
      ctx.restore();
    });
  },
};

function weatherArt(g, id, x, y, size, color, accent) {
  const { ctx } = g; ctx.save();
  if (id === 'sun') { ctx.translate(x, y); ctx.rotate(g.t * .25); g.icon('sun', 0, 0, size, accent); }
  else if (id === 'wind' || id === 'fog') g.icon(id, x + Math.sin(g.t * 1.6) * size * .05, y, size, color);
  else { g.icon(id, x + Math.sin(g.t * .9) * size * .03, y, size, color); if (id === 'storm' && noise(Math.floor(g.t * 6), 2) > .8) g.icon('bolt', x, y + size * .18, size * .5, accent); }
  ctx.restore();
}
const weather = {
  strip(g) {
    const { title, detail, celsius = 0, icon, kicker } = g.cue, id = icon || weatherIcon(detail || title), value = `${celsius < 0 ? '−' : ''}${Math.round(Math.abs(celsius) * g.grow(.15, .6))}°`;
    g.panel(620, 442, 590, 92, 'base', { delay: .16 }, c => { const k = kicker ? g.tag(kicker, 1184, 450, 22, c, { align: 'right', delay: .5, max: 200 }) : 0; stack(g, c, title, detail, 656 + g.inset, 442, 88, 520 - g.inset - (k ? k + 14 : 0), 36, 22, .3); });
    g.panel(368, 442, 264, 92, 'spot', {}, c => { weatherArt(g, id, 422 + g.inset / 2, 488, 66, c.ink, c.ink); g.text(value, 616, 488, 'num', 64, { width: 146, min: 24, color: c.ink, align: 'right', middle: true, delay: .1 }); });
  },
  outlook(g) {
    // Current conditions, then up to five days from the items.
    const { title, detail, celsius = 0, icon, items = [] } = g.cue, days = items.slice(0, 5), value = `${celsius < 0 ? '−' : ''}${Math.round(Math.abs(celsius) * g.grow(.15, .6))}°`, lw = days.length ? 470 : 760;
    g.panel(64, 442, lw, 92, 'base', { solid: true }, c => { weatherArt(g, icon || weatherIcon(detail || title), 116 + g.inset, 488, 64, c.hi, c.hi); stack(g, c, title, detail, 162 + g.inset, 442, 90, lw - 270 - g.inset, 28, 18, .24); g.text(value, 64 + lw - 24, 488, 'num', 54, { width: 124, min: 22, color: c.ink, align: 'right', middle: true, delay: .1 }); });
    const cell = days.length ? (1138 - lw) / days.length : 0;
    days.forEach((day, i) => { const x = 72 + lw + i * cell; g.panel(x, 442, cell - 8, 92, i % 2 ? 'alt' : 'base', { delay: .2 + i * .08, solid: true, flat: true }, c => { const m = x + (cell - 8) / 2; g.text(day.label, m, 462, 'label', 15, { width: cell - 20, min: 9, height: 28, middle: true, color: c.ink, align: 'center', reveal: 'none' }); weatherArt(g, weatherIcon(day.detail), m, 490, 30, c.hi, c.hi); g.text(Number.isFinite(day.value) ? `${Math.round(day.value)}°` : '–', m, 511, 'num', 22, { width: cell - 20, min: 10, color: c.ink, align: 'center', reveal: 'none' }); }); });
  },
};

const countdown = {
  bar(g) {
    const { ctx } = g, { title, detail, kicker } = g.cue, value = readout(g.cue, g.programTime), left = clamp(1 - g.t / g.duration), hot = g.duration - g.t < 5.5, sub = [kicker, detail].filter(Boolean).join('  ·  ');
    g.panel(190, 442, 900, 92, 'base', { solid: true }, c => { stack(g, c, title, sub, 218 + g.inset, 438, 84, 590, 36, 21, .24); rect(ctx, rgba(c.ink, .18), 216, 520, 602, 6); rect(ctx, c.hi, 216, 520, 602 * left, 6); });
    g.panel(840, 442, 250, 92, hot ? g.P.alert : 'spot', { delay: .1 }, c => { const s = hot ? 1 + .06 * (1 - (g.t % 1)) : 1, w = digitWidth(value, 60), k = Math.min(1, 218 / w); ctx.save(); ctx.translate(965, 488); ctx.scale(s * k, s * k); digits(g, value, -w / 2, 0, 60, c.ink); ctx.restore(); });
  },
  ring(g) {
    const { ctx } = g, { title, detail } = g.cue, value = readout(g.cue, g.programTime), remain = Math.max(0, Math.ceil(g.duration - g.t - 1e-9)), left = clamp(1 - g.t / g.duration), cx = 640, cy = 488;
    const half = 440; if (detail) g.panel(cx + 30, 458, half, 62, 'base', { delay: .16 }, c => g.text(detail, cx + 74, 489, 'body', 22, { width: half - 80, min: 12, lines: 2, height: 46, color: c.ink, middle: true, delay: .34 }));
    g.panel(cx - 30 - half, 458, half, 62, 'base', { delay: .16 }, c => g.text(title, cx - 74, 489, 'head', 28, { width: half - 90, min: 14, lines: 2, height: 48, color: c.ink, align: 'right', middle: true, delay: .3 }));
    g.move(cx - 48, cy - 48, 96, 96, 0, () => { disc(ctx, g.P.spot.bg, cx, cy, 47); ring(ctx, rgba(g.P.spot.ink, .25), cx, cy, 39, 6); ring(ctx, g.P.spot.ink, cx, cy, 39, 6, -TAU / 4, -TAU / 4 + TAU * left); g.text(remain < 100 ? String(remain) : value, cx, cy, 'num', remain < 100 ? 40 : 24, { width: 62, color: g.P.spot.ink, align: 'center', middle: true, reveal: 'none' }); }, .5, 'pop');
  },
};

const breaking = {
  band(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, a = g.P.alert, tag = kicker || 'Breaking', tw = g.fit(tag, 'head', { size: 30, min: 14, width: 220 }).width + (icon ? 96 : 56);
    g.panel(64, 442, 1146, 92, 'base', { delay: .16, solid: true }, c => stack(g, c, title, detail, 64 + tw + 30, 442, 88, 1090 - tw, 42, 22, .34));
    g.panel(64, 442, tw, 92, a, {}, c => { const f = clamp(1 - (g.t % 1.6) * 2.2); rect(ctx, `rgba(255,255,255,${.22 * f})`, 68, 446, tw - 26, 82); if (icon) g.icon(icon, 100, 488, 36, c.ink); g.text(tag, 64 + tw / 2 + (icon ? 18 : 0), 488, 'head', 30, { width: 220, min: 14, color: c.ink, align: 'center', middle: true, delay: .12 }); });
  },
  stack(g) {
    const { title, detail, kicker } = g.cue, tag = kicker || 'Breaking news', hw = clamp(g.fit(title, 'head', { size: 42, min: 21, width: 1060 }).width + 70, 420, 1146), tw = g.fit(tag, 'label', { size: 17, min: 10, width: 400 }).width + 64;
    if (detail) { const dw = g.fit(detail, 'body', { size: 20, min: 12, width: 1040 }).width + 56; g.panel(64, 508, dw, 27, 'alt', { delay: .34, flat: true }, c => g.text(detail, 86 + g.inset, 521.5, 'body', 20, { width: 1040, min: 11, height: 24, color: c.ink, middle: true, delay: .5 })); }
    const h = detail ? 44 : 62; g.panel(64, 464, hw, h, 'base', { delay: .14 }, c => g.text(title, 88 + g.inset, 464 + h / 2, 'head', detail ? 36 : 44, { width: 1060, min: 18, color: c.ink, middle: true, delay: .28, onDark: true }));
    g.panel(64, 438, tw, 27, g.P.alert, { flat: true }, c => { disc(g.ctx, rgba(c.ink, .35 + .65 * g.pulse), 82, 451.5, 5); g.text(tag, 98, 451.5, 'label', 17, { width: 400, min: 10, color: c.ink, middle: true, delay: .1 }); });
  },
  flash(g) {
    // The label owns the strap first, then hands it to the headline.
    const { ctx } = g, { title, detail, kicker } = g.cue, a = g.P.alert, turn = clamp((g.tau - .95) / .45), p = ease.soft(turn);
    if (p < 1) g.panel(64, 442, 1146, 92, a, { length: .25 }, c => { ctx.save(); ctx.beginPath(); ctx.rect(66, 444, 1136, 86); ctx.clip(); for (let i = 0; i < 9; i++) { const x = 40 + ((i * 150 + g.t * 420) % 1350); poly(ctx, rgba(c.ink, .1), x, 442, x + 60, 442, x + 20, 534, x - 40, 534); } ctx.restore(); g.text(kicker || 'Breaking', 637, 488, 'head', 62, { width: 1040, color: c.ink, align: 'center', middle: true, length: .25 }); });
    if (p > 0) { ctx.save(); ctx.beginPath(); ctx.rect(64, 438, 1152 * p, 102); ctx.clip(); g.panel(64, 442, 1146, 92, 'base', { still: g.o <= 0, solid: true }, c => { rect(ctx, a.bg, 64, 442, 18, 92); stack(g, c, title, detail, 112, 442, 90, 1060, 42, 23, 0); }); ctx.restore(); }
  },
};

const alert = {
  caution(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, c = g.P.caution;
    g.move(64, 440, 1146, 94, 0, () => {
      rect(ctx, c.ink, 64, 440, 1146, 94); rect(ctx, c.bg, 64, 453, 1146, 68);
      ctx.save(); ctx.beginPath(); ctx.rect(64, 440, 1146, 10); ctx.rect(64, 524, 1146, 10); ctx.clip(); ctx.beginPath(); const d = (g.t * 26) % 40; for (let x = 20 - 40 + d; x < 1230; x += 40) { ctx.moveTo(x + 18, 440); ctx.lineTo(x + 38, 440); ctx.lineTo(x - 56 + 38, 534); ctx.lineTo(x - 56 + 18, 534); } ctx.fillStyle = c.bg; ctx.fill(); ctx.restore();
      const k = kicker ? g.fit(kicker, 'label', { size: 18, min: 10, width: 220, lines: 2, height: 44 }).width + 34 : 0;
      ctx.save(); ctx.translate(112, 487); const s = 1 + .05 * g.pulse; ctx.scale(s, s); g.icon(icon || 'alert', 0, 0, 50, c.ink, { weight: 2.4 }); ctx.restore();
      stack(g, c, title, detail, 158, 453, 68, 1020 - k, 34, 20, .2, { onDark: false });
      if (k) { rect(ctx, c.ink, 1210 - k - 8, 464, 2, 46); g.text(kicker, 1194, 487, 'label', 18, { width: 220, min: 10, lines: 2, height: 44, color: c.ink, align: 'right', middle: true, delay: .3 }); }
    });
  },
  notice(g) {
    const { title, kicker, icon } = g.cue, detail = [kicker, g.cue.detail].filter(Boolean).join('  ·  '), w = clamp(Math.max(g.fit(title, 'head', { size: 32, min: 17, width: 860 }).width, g.fit(detail, 'body', { size: 20, min: 12, width: 860 }).width) + 160, 420, 1080), x = 640 - w / 2;
    g.panel(x, 448, w, 84, 'base', { solid: true }, c => stack(g, c, title, detail, x + 108, 448, 82, 860, 32, 20, .24));
    g.panel(x, 448, 86, 84, g.P.caution, { delay: .06 }, c => g.icon(icon || 'alert', x + 42 + g.inset / 2, 490, 46, c.ink));
  },
};

export const strapTemplates = {
  'lower-third': lowerThird, scoreboard, bumper, explainer, ticker, credits, standby, clock, chart, 'coming-up': comingUp, location, weather, countdown, breaking, alert,
};
export { stack, digits, digitWidth, initials, clockText };
