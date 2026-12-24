// Full screen graphics. Artwork bleeds to the frame edge; copy stays above the
// captions (64-1216 x 36-536), so a line can still be spoken over any of them.
import { TAU, clamp, ease, rgba, rect, disc, line, poly } from './draw.mjs';
import { initials } from './strap.mjs';

const titleCard = {
  center(g) {
    const { title, detail, kicker, icon } = g.cue, c = g.P.back;
    g.backdrop(c, () => {
      const head = g.fit(title, 'head', { size: 104, min: 40, width: 960, lines: 3, height: 270 }), foot = detail ? g.fit(detail, 'body', { size: 30, min: 16, width: 860, lines: 2, height: 74 }) : null;
      const top = kicker ? 34 + 40 : icon ? 66 + 28 : 0, total = top + head.height + (foot ? 58 + foot.height : 0); let y = 296 - total / 2;
      if (icon && !kicker) { g.icon(icon, 640, y + 30, 62, c.hi); y += top; } if (kicker) { g.tag(kicker, 640, y, 34, c, { align: 'center', delay: .35 }); y += top; }
      g.text(title, 640, y, 'head', 104, { width: 960, min: 40, lines: 3, height: 270, color: c.ink, align: 'center', delay: .28, length: .7, onDark: true }); y += head.height;
      if (foot) { const p = g.grow(.6, .6); line(g.ctx, c.hi, 3, 640 - 46 * p, y + 29, 640 + 46 * p, y + 29); g.text(detail, 640, y + 58, 'body', 30, { width: 860, min: 16, lines: 2, height: 74, color: c.sub, align: 'center', delay: .7 }); }
    });
  },
  poster(g) {
    // Flush left and as large as the words allow.
    const { title, detail, kicker, icon } = g.cue, c = g.P.back;
    g.backdrop(c, () => {
      const x = 96, bottom = detail ? 432 : 490, head = g.fit(title, 'head', { size: 160, min: 46, width: 1040, lines: 3, height: 340 });
      g.text(title, x, bottom - head.height, 'head', 160, { width: 1040, min: 46, lines: 3, height: 340, color: c.ink, delay: .22, length: .8, onDark: true });
      if (kicker) g.tag(kicker, x, Math.max(74, bottom - head.height - 62), 34, c, { delay: .5 }); if (icon) g.icon(icon, 1168, 112, 72, c.hi);
      if (detail) { rect(g.ctx, c.hi, x, 484, 60 * g.grow(.5, .5), 6); g.text(detail, x + 82, 487, 'body', 30, { width: 980, min: 15, lines: 2, height: 66, color: c.sub, middle: true, delay: .65 }); }
    });
  },
  strip(g) {
    // The scene stays visible above and below one wide band.
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, a = g.grow(0, .5) * (1 - g.o); ctx.save(); ctx.globalAlpha *= a * .5; rect(ctx, '#05070c', 0, 0, 1280, 720); ctx.restore();
    g.panel(-20, 196, 1330, 214, 'base', { solid: true, length: .7 }, c => {
      const w = icon ? 900 : 1040, head = g.fit(title, 'head', { size: 92, min: 36, width: w, lines: 2, height: 138 }), sub = detail ? g.fit(detail, 'body', { size: 27, min: 14, width: 980 }) : null, y = 303 - (head.height + (sub ? 30 + sub.height : 0)) / 2;
      g.text(title, 640, y, 'head', 92, { width: w, min: 36, lines: 2, height: 138, color: c.ink, align: 'center', delay: .24, length: .7, onDark: true }); if (detail) g.text(detail, 640, y + head.height + 30, 'body', 27, { width: 980, min: 14, color: c.sub, align: 'center', delay: .55 }); if (icon) g.icon(icon, 120, 303, 84, c.hi);
    });
    if (kicker) g.tag(kicker, 640, 180, 34, g.P.base, { align: 'center', delay: .5, perch: true });
    for (const [y, d] of [[184, 1], [424, -1]]) { const p = g.grow(.2, .8) * (1 - g.o); if (!kicker || d < 0) rect(ctx, g.P.spot.bg, d > 0 ? 0 : 1280 - 1280 * p, y, 1280 * p, 5); }
  },
  split(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, c = g.P.back, s = g.P.spot;
    g.backdrop(c, () => {
      const p = g.p(.1, .7), x = 1280 - 452 * p; ctx.save(); poly(ctx, s.bg, x + 70, 0, 1280, 0, 1280, 720, x - 70, 720); poly(ctx, g.P.accent.bg, x + 46, 0, x + 70, 0, x - 70, 720, x - 94, 720); ctx.restore();
      const r = g.p(.4, .6); if (r > 0) { ctx.save(); ctx.translate(1072, 292); ctx.scale(r, r); if (icon) g.icon(icon, 0, 0, 216, s.ink, { weight: 1.6 }); else g.text(initials(title), 0, 0, 'head', 188, { width: 290, color: s.ink, align: 'center', middle: true, reveal: 'none' }); ctx.restore(); }
      const head = g.fit(title, 'head', { size: 92, min: 36, width: 610, lines: 4, height: 300 }), sub = detail ? g.fit(detail, 'body', { size: 27, min: 15, width: 580, lines: 3, height: 90 }) : null, y = 300 - (head.height + (sub ? 40 + sub.height : 0) + (kicker ? 60 : 0)) / 2;
      if (kicker) g.tag(kicker, 96, y, 34, c, { delay: .4 }); g.text(title, 96, y + (kicker ? 60 : 0), 'head', 92, { width: 610, min: 36, lines: 4, height: 300, color: c.ink, delay: .3, length: .7, onDark: true }); if (detail) g.text(detail, 96, y + (kicker ? 60 : 0) + head.height + 40, 'body', 27, { width: 580, min: 15, lines: 3, height: 90, color: c.sub, delay: .65 });
    });
  },
};

const chapterNumber = g => { const found = `${g.cue.kicker ?? ''} ${g.cue.items?.[0]?.value ?? ''}`.match(/\d+|\b[IVX]+\b/); return found ? found[0] : null; };
const chapter = {
  numeral(g) {
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, c = g.P.back, n = chapterNumber(g);
    g.backdrop(c, () => {
      const x = n || icon ? 520 : 140;
      if (n) g.text(n, 292, 296, 'num', 330, { width: 350, min: 120, color: c.hi, align: 'center', middle: true, delay: .1, length: .7 }); else if (icon) g.icon(icon, 296, 296, 210, c.hi, { weight: 1.5 });
      if (n || icon) rect(ctx, rgba(c.ink, .5), 484, 296 - 120 * g.grow(.3, .6), 2, 240 * g.grow(.3, .6));
      const w = 1184 - x, head = g.fit(title, 'head', { size: 72, min: 30, width: w, lines: 3, height: 210 }), sub = detail ? g.fit(detail, 'body', { size: 27, min: 15, width: w, lines: 2, height: 66 }) : null, y = 296 - (head.height + (sub ? 34 + sub.height : 0) + 58) / 2;
      g.tag(kicker || 'Chapter', x, y, 32, c, { delay: .35 }); g.text(title, x, y + 58, 'head', 72, { width: w, min: 30, lines: 3, height: 210, color: c.ink, delay: .4, length: .6, onDark: true }); if (detail) g.text(detail, x, y + 58 + head.height + 34, 'body', 27, { width: w, min: 15, lines: 2, height: 66, color: c.sub, delay: .7 });
    });
  },
  plate(g) {
    // A plate over the running scene: a lighter chapter break.
    const { ctx } = g, { title, detail, kicker, icon } = g.cue, a = g.grow(0, .5) * (1 - g.o); ctx.save(); ctx.globalAlpha *= a * .42; rect(ctx, '#05070c', 0, 0, 1280, 720); ctx.restore();
    const w = clamp(Math.max(g.fit(title, 'head', { size: 62, min: 27, width: 800, lines: 2, height: 128 }).width, g.fit(detail ?? '', 'body', { size: 25, min: 13, width: 800 }).width) + 150, 520, 1000), x = 640 - w / 2;
    g.panel(x, 176, w, 236, 'base', { solid: true, length: .65 }, c => {
      const head = g.fit(title, 'head', { size: 62, min: 27, width: 800, lines: 2, height: 128 }), y = (icon ? 318 : 302) - (head.height + (detail ? 30 + 20 : 0)) / 2; if (icon) g.icon(icon, 640, 224, 34, c.hi);
      g.text(title, 640, y, 'head', 62, { width: 800, min: 27, lines: 2, height: 128, color: c.ink, align: 'center', delay: .3, length: .6, onDark: true }); if (detail) g.text(detail, 640, y + head.height + 28, 'body', 25, { width: 800, min: 13, color: c.sub, align: 'center', delay: .5 });
    });
    g.tag(kicker || 'Chapter', 640, 160, 36, g.P.base, { align: 'center', delay: .4, perch: true });
  },
  index(g) {
    // Contents page: this chapter picked out of the running order.
    const { ctx } = g, { title, detail, kicker, items = [] } = g.cue, c = g.P.back, listed = items.length ? items : [{ label: title }], current = Math.max(0, listed.findIndex(i => i.label.toLowerCase() === title.toLowerCase()));
    g.backdrop(c, () => {
      g.tag(kicker || 'Chapter', 96, 92, 32, c, { delay: .25 }); const head = g.text(title, 96, 156, 'head', 64, { width: 480, min: 28, lines: 4, height: 260, color: c.ink, delay: .3, length: .6, onDark: true }); if (detail) g.text(detail, 96, 156 + head.height + 34, 'body', 25, { width: 460, min: 14, lines: 4, height: 120, color: c.sub, delay: .5 });
      const step = Math.min(72, 420 / listed.length), y0 = 300 - step * listed.length / 2; listed.forEach((item, i) => { const p = ease.cubic(clamp((g.tau - .4 - i * .1) / .4)); if (p <= 0) return; ctx.save(); ctx.globalAlpha *= p; ctx.translate((1 - p) * 40, 0); const y = y0 + i * step, on = i === current, k = on ? g.P.spot : g.P.base; g.kit.surface(g, 640, y, 540, step - 12, on ? 'spot' : 'base', k, { flat: true, box: true }); g.text(String(i + 1).padStart(2, '0'), 684, y + (step - 12) / 2, 'num', 26, { width: 54, color: on ? k.ink : k.hi, align: 'center', middle: true, reveal: 'none' }); g.text(item.label, 726, y + (step - 12) / 2, 'head', 27, { width: 430, min: 13, height: step - 14, color: k.ink, middle: true, reveal: 'none' }); ctx.restore(); });
    });
  },
};

function sides(g) {
  const { title, detail, items } = g.cue; if (items?.length >= 2) return [items[0], items[1], title, detail];
  const parts = title.split(/\s+(?:vs?\.?|versus)\s+/i); return parts.length === 2 ? [{ label: parts[0] }, { label: parts[1] }, '', detail] : [{ label: title }, { label: detail || 'Challenger' }, '', ''];
}
const versus = {
  clash(g) {
    const { ctx } = g, [a, b, event, note] = sides(g), p = g.p(0, .55), q = 1 - g.o, A = g.P.spot, B = g.P.accent.bg === A.bg ? g.P.base : g.P.accent, d = (1 - p) * 760 + (1 - q) * 900;
    ctx.save(); poly(ctx, A.bg, -100 - d, -10, 716 - d, -10, 564 - d, 730, -100 - d, 730); poly(ctx, B.bg, 716 + d, -10, 1380 + d, -10, 1380 + d, 730, 564 + d, 730);
    ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = 40 + i * 92; ctx.moveTo(x - d + 60, 0); ctx.lineTo(x - d + 84, 0); ctx.lineTo(x - d - 64, 720); ctx.lineTo(x - d - 88, 720); } ctx.fillStyle = rgba(A.ink, .055); ctx.fill(); if (p > .92 && q > .1) line(ctx, g.P.base.bg, 14, 716 - d, -10, 564 - d, 730); ctx.restore();
    [[a, A, 300, -1], [b, B, 980, 1]].forEach(([side, c, x, s], i) => { ctx.save(); ctx.globalAlpha *= q; ctx.translate(s * d * .3, 0); const head = g.text(side.label, x, 286, 'head', 72, { width: 420, min: 24, lines: 3, height: 210, color: c.ink, align: 'center', middle: true, delay: .3 + i * .08 }); if (side.detail) g.text(side.detail, x, 286 + head.height / 2 + 38, 'body', 24, { width: 400, min: 12, lines: 2, height: 56, color: c.ink, align: 'center', delay: .5 }); if (Number.isFinite(side.value)) g.text(String(Math.round(side.value * g.grow(.4, .7))), x, 124, 'num', 78, { width: 220, color: c.ink, align: 'center', middle: true, reveal: 'none' }); ctx.restore(); });
    g.move(566, 214, 148, 148, .34, () => { const k = g.P.base, z = 1 + .05 * Math.sin(g.t * 5); ctx.save(); ctx.translate(640, 288); ctx.scale(z, z); disc(ctx, k.ink, 0, 0, 74); disc(ctx, k.bg, 0, 0, 66); g.text('VS', 0, 0, 'head', 62, { width: 104, color: k.ink, align: 'center', middle: true, reveal: 'none' }); ctx.restore(); }, .4, 'slam');
    const strap = [g.cue.kicker, event, note].filter(Boolean).join('  ·  '); if (strap) { const w = g.fit(strap, 'label', { size: 24, min: 12, width: 1060, height: 42 }).width + 64; g.panel(640 - w / 2, 474, w, 50, 'base', { delay: .5, solid: true }, c => g.text(strap, 640, 499, 'label', 24, { width: 1060, min: 12, height: 42, color: c.ink, align: 'center', middle: true, delay: .65 })); }
  },
  card(g) {
    const { ctx } = g, [a, b, event, note] = sides(g), c = g.P.back;
    g.backdrop(c, () => {
      const top = event || g.cue.kicker || 'Head to head'; g.text(top, 640, 84, 'head', 46, { width: 1000, min: 20, color: c.ink, align: 'center', delay: .25, onDark: true }); const sub = [event ? g.cue.kicker : '', note].filter(Boolean).join('  ·  '); if (sub) g.text(sub, 640, 140, 'body', 23, { width: 1000, min: 12, color: c.sub, align: 'center', delay: .35 });
      [[a, 'spot', 110], [b, 'accent', 700]].forEach(([side, tone, x], i) => g.panel(x, 186, 470, 326, 'base', { delay: .2 + i * .14, solid: true }, k => { const s = g.P[tone], m = x + 235; disc(ctx, s.bg, m, 278, 62); g.text(Number.isFinite(side.value) ? String(Math.round(side.value * g.grow(.4, .7))) : initials(side.label), m, 278, 'head', 52, { width: 96, color: s.ink, align: 'center', middle: true, reveal: 'none' }); g.text(side.label, m, side.detail ? 402 : 425, 'head', 42, { width: 400, min: 18, lines: 2, height: 92, color: k.ink, align: 'center', middle: true, delay: .45 + i * .14 }); if (side.detail) g.text(side.detail, m, 474, 'body', 22, { width: 400, min: 12, color: k.sub, align: 'center', middle: true, delay: .55 + i * .14 }); }));
      g.move(590, 300, 100, 100, .55, () => { disc(ctx, g.P.spot.bg, 640, 349, 44); g.text('VS', 640, 349, 'head', 36, { width: 62, color: g.P.spot.ink, align: 'center', middle: true, reveal: 'none' }); }, .4, 'pop');
    });
  },
};

// A stinger is a transition: it fully covers the frame at its midpoint, so a
// scene can change underneath it.
const beat = g => { const u = clamp(g.t / g.duration), a = clamp(u / .34), b = clamp((u - .66) / .34); return [ease.soft(a), ease.soft(b), clamp((u - .2) / .16) * (1 - clamp((u - .58) / .09))]; };
function stingerCopy(g, c, alpha) {
  if (alpha <= 0) return; const { ctx } = g, { title, detail, kicker, icon } = g.cue; ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(640, 292); ctx.scale(.9 + .1 * alpha, .9 + .1 * alpha); ctx.translate(-640, -292);
  if (icon) g.icon(icon, 640, 166, 84, c.ink); const head = g.text(title, 640, 300, 'head', 112, { width: 1010, min: 40, lines: 2, height: 220, color: c.ink, align: 'center', middle: true, reveal: 'none', onDark: true }), sub = [kicker, detail].filter(Boolean).join('  ·  '); if (sub) g.text(sub, 640, 300 + head.height / 2 + 36, 'body', 30, { width: 940, min: 15, lines: 2, height: 72, color: c.ink, align: 'center', reveal: 'none' }); ctx.restore();
}
const stinger = {
  wipe(g) {
    const { ctx } = g, [a, b, show] = beat(g), A = g.P.spot; [[g.P.base.bg, 0], [g.P.accent.bg, .12], [A.bg, .24]].forEach(([color, lag]) => { const e = clamp((a - lag * .6) / (1 - lag * .6)), f = clamp((b - (.24 - lag) * .6) / (1 - (.24 - lag) * .6)), l = -320 + 1920 * f, r = -320 + 1920 * e; if (r > l) poly(ctx, color, l + 160, -5, r + 160, -5, r - 160, 725, l - 160, 725); }); stingerCopy(g, A, show);
  },
  burst(g) {
    const { ctx } = g, [a, b, show] = beat(g), A = g.P.spot; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1280, 720); if (b > 0) { ctx.moveTo(640 + 900 * b, 292); ctx.arc(640, 292, 900 * b, 0, TAU, true); } ctx.clip('evenodd');
    [[g.P.accent.bg, 1.18], [g.P.base.bg, 1.08], [A.bg, 1]].forEach(([color, k]) => { const r = 880 * Math.min(1.25, a * k); ctx.beginPath(); for (let i = 0; i < 40; i++) { const t = i * TAU / 40 + g.t * .3, q = r * (i % 2 ? .86 : 1.12); ctx.lineTo(640 + Math.cos(t) * q, 292 + Math.sin(t) * q); } ctx.closePath(); ctx.fillStyle = color; ctx.fill(); });
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const t = i * TAU / 16 + g.t * .3; ctx.moveTo(640, 292); ctx.lineTo(640 + Math.cos(t) * 900 * a, 292 + Math.sin(t) * 900 * a); ctx.lineTo(640 + Math.cos(t + .19) * 900 * a, 292 + Math.sin(t + .19) * 900 * a); } ctx.fillStyle = rgba(A.ink, .07); ctx.fill(); ctx.restore(); stingerCopy(g, A, show);
  },
  shutter(g) {
    const { ctx } = g, [a, b, show] = beat(g), c = g.P.back, n = 8; ctx.save(); ctx.beginPath(); for (let i = 0; i < n; i++) { const e = clamp(a * 1.6 - i * .6 / n), f = clamp(b * 1.6 - (n - 1 - i) * .6 / n), x = i * 160; if (i % 2) ctx.rect(x, 720 - 720 * e + 0, 160.6, Math.max(0, 720 * e - 720 * f)); else ctx.rect(x, 720 * f, 160.6, Math.max(0, 720 * e - 720 * f)); } ctx.clip(); g.kit.back(g, c); ctx.restore(); stingerCopy(g, c, show);
  },
};
export const fullTemplates = { 'title-card': titleCard, chapter, versus, stinger };
