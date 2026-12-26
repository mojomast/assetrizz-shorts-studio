// Thirteen graphics packages: the house style for episodes without a look, plus
// one per art direction. A package decides shape, type, texture, tags, full
// screen backdrops and how things move; templates only decide composition.
import { ensureContrast, pickTextColor, mixHex, cueTheme } from '../tv-art.mjs';
import {
  TAU, clamp, mix, noise, ease, rgba, rect, disc, ring, line, shape, poly, roundRect, fade, dots,
} from './draw.mjs';
import { setType, fitText } from './text.mjs';

const sans = 'Inter, "Helvetica Neue", Helvetica, "Liberation Sans", Arial, sans-serif';
const black = '"Arial Black", "Archivo Black", "Liberation Sans", Arial, sans-serif';
const impact = 'Impact, Anton, "Liberation Sans Narrow", "Arial Narrow", Arial, sans-serif';
const narrow = '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';
const serif = 'Georgia, Gelasio, "Liberation Serif", "Times New Roman", serif';
const human = '"Trebuchet MS", "Fira Sans", Verdana, sans-serif';
const wide = 'Verdana, "DejaVu Sans", Geneva, sans-serif';
const mono = '"Courier New", "Liberation Mono", monospace';

const type = (family, weight, options = {}) => ({ family, weight, ...options });
const swatch = (bg, ink, sub, hi = sub) => ({
  bg, ink: ensureContrast(ink, bg, 4.5), sub: ensureContrast(sub, bg, 4.5), hi: ensureContrast(hi, bg, 4.5),
});
const on = (bg, sub) => { const ink = pickTextColor(bg, '#ffffff', 4.5); return swatch(bg, ink, sub ?? ink); };

// Shapes -------------------------------------------------------------------
const slant = (ctx, x, y, w, h, s = Math.min(20, h * .28)) => shape(ctx, [x, y, x + w, y, x + w - s, y + h, x, y + h]);
const chamfer = (ctx, x, y, w, h, c = Math.min(16, h * .28)) => shape(ctx, [x, y, x + w - c, y, x + w, y + c, x + w, y + h, x + c, y + h, x, y + h - c]);
function brush(ctx, x, y, w, h, seed = 1) {
  ctx.beginPath(); ctx.moveTo(x + 6, y);
  ctx.lineTo(x + w - 8, y + 1);
  const n = Math.max(4, Math.round(h / 11));
  for (let i = 0; i <= n; i++) ctx.lineTo(x + w - noise(i, seed) * 13, y + 2 + (h - 3) * i / n);
  ctx.lineTo(x + 8, y + h);
  for (let i = n; i >= 0; i--) ctx.lineTo(x + noise(i, seed + 9) * 8, y + 2 + (h - 4) * i / n);
  ctx.closePath();
}
function wobble(ctx, x, y, w, h, r, beat) {
  const q = Math.min(r, w / 2, h / 2), j = i => (noise(i, beat) - .5) * 2.4;
  ctx.beginPath(); ctx.moveTo(x + q, y + j(1));
  ctx.quadraticCurveTo(x + w / 2, y + j(2) * 1.5, x + w - q, y + j(3)); ctx.quadraticCurveTo(x + w, y, x + w + j(4), y + q);
  ctx.quadraticCurveTo(x + w + j(5), y + h / 2, x + w + j(6), y + h - q); ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h + j(7));
  ctx.quadraticCurveTo(x + w / 2, y + h + j(8) * 1.5, x + q, y + h + j(9)); ctx.quadraticCurveTo(x, y + h, x + j(10), y + h - q);
  ctx.quadraticCurveTo(x + j(11), y + h / 2, x + j(12), y + q); ctx.quadraticCurveTo(x, y, x + q, y + j(1)); ctx.closePath();
}
function crooked(ctx, x, y, w, h, seed) {
  const k = Math.min(7, h * .1), j = i => noise(i, seed) * k;
  shape(ctx, [x + j(1), y + j(2), x + w - j(3), y + j(4) * .4, x + w - j(5) * .4, y + h - j(6), x + j(7) * .4, y + h - j(8) * .4]);
}
const tilt = (ctx, x, y, w, h, k = Math.min(8, h * .12)) => shape(ctx, [x + k, y + k * .7, x + w, y, x + w - k, y + h - k * .5, x, y + h]);
const seedOf = (x, y, w) => Math.round(x * 3 + y * 7 + w) % 97;

// Every surface fills, decorates inside its outline, then strokes. `o.flat`
// asks for a quiet version for small nested blocks.
function clipped(ctx, draw) { ctx.save(); ctx.clip(); draw(); ctx.restore(); }

const boilBeat = g => Math.floor(g.t * 7) % 4;

export const KITS = {
  house: {
    head: type(sans, 800, { track: -.018, lead: 1.06 }), label: type(sans, 700, { upper: true, track: .07 }), body: type(sans, 600, { lead: 1.25 }),
    num: type(sans, 800, { track: -.03 }), motion: { enter: 'wipe', ease: 'expo', text: 'rise', out: 'wipe', speed: 1 }, cover: 'slant',
    tones: a => ({ base: swatch('#0b1530', '#ffffff', '#b9c8e6', a), alt: swatch('#1c2d55', '#ffffff', '#c8d6f2', a), spot: on(a), accent: on('#ffcc61'), paper: swatch('#f4f7ff', '#0b1530', '#3c4b70', '#26407f'), back: swatch('#0a1330', '#ffffff', '#b9c8e6', a) }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g;
      if (!o.flat) { slant(ctx, x + 4, y + 5, w, h); ctx.fillStyle = 'rgba(2,6,18,.42)'; ctx.fill(); }
      o.box ? shape(ctx, [x, y, x + w, y, x + w, y + h, x, y + h]) : slant(ctx, x, y, w, h);
      ctx.fillStyle = tone === 'base' || tone === 'alt' ? fade(ctx, 0, y, 0, y + h, 0, mixHex(c.bg, '#ffffff', .09), .5, c.bg, 1, mixHex(c.bg, '#000000', .25)) : c.bg;
      ctx.fill();
      if (!o.flat) clipped(ctx, () => {
        const s = ((g.t * 90) % (w + 900)) - 200;
        poly(ctx, rgba('#ffffff', .05), x + s, y, x + s + 90, y, x + s + 30, y + h, x + s - 60, y + h);
        if (tone === 'base') rect(ctx, g.P.spot.bg, x, y + h - 4, w, 4);
      });
    },
    tag(g, label, x, y, w, h) { const { ctx } = g; shape(ctx, [x + 6, y, x + w, y, x + w - 6, y + h, x, y + h]); ctx.fillStyle = g.P.spot.bg; ctx.fill(); return g.P.spot.ink; },
    back(g, c) {
      const { ctx } = g, d = g.t * 9;
      rect(ctx, fade(ctx, 0, 0, 1280, 720, 0, '#14265c', .55, c.bg, 1, '#050916'), 0, 0, 1280, 720);
      for (let i = 0; i < 6; i++) { const x = -260 + i * 270 + (d % 270); poly(ctx, rgba(i % 3 ? '#4c6bc4' : g.P.spot.bg, i % 3 ? .1 : .07), x, 0, x + 130, 0, x - 120, 720, x - 250, 720); }
      poly(ctx, g.P.spot.bg, 0, 0, 74, 0, 0, 212); poly(ctx, g.P.spot.bg, 1280, 720, 1206, 720, 1280, 508);
      line(ctx, rgba(g.P.spot.bg, .5), 2, 96, 0, 0, 274); line(ctx, rgba(g.P.spot.bg, .5), 2, 1184, 720, 1280, 446);
    },
  },

  'illustrated-sitcom': {
    head: type(serif, 700, { lead: 1.06, track: -.005 }), label: type(human, 700, { track: .02 }), body: type(human, 700, { lead: 1.22 }), num: type(serif, 700),
    motion: { enter: 'pop', ease: 'back', text: 'pop', out: 'pop', speed: 1.05 }, cover: 'iris',
    tones: (a, p) => ({ base: swatch('#fff4dc', '#33203c', '#7a4a3a', '#b03a2e'), alt: swatch('#f7dfae', '#33203c', '#6b3f2c', '#9c3226'), spot: swatch('#c8402f', '#fff8ea', '#ffe6c4', '#ffe08a'), accent: on(p.block), paper: swatch('#fffaf0', '#33203c', '#7a4a3a', '#b03a2e'), back: swatch('#24305c', '#fff4dc', '#ffd98a', '#ffd166') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, r = Math.min(20, h * .3);
      if (!o.flat) { roundRect(ctx, x + 1, y + 6, w, h, r); ctx.fillStyle = 'rgba(48,22,40,.38)'; ctx.fill(); }
      roundRect(ctx, x, y, w, h, r); ctx.fillStyle = c.bg; ctx.fill();
      if (o.flat) return;
      roundRect(ctx, x + 1.5, y + 1.5, w - 3, h - 3, r - 1); ctx.lineWidth = 3; ctx.strokeStyle = tone === 'base' || tone === 'paper' ? '#c8402f' : '#fff4dc'; ctx.stroke();
      ctx.save(); ctx.setLineDash([7, 6]); roundRect(ctx, x + 7, y + 7, w - 14, h - 14, Math.max(2, r - 6)); ctx.lineWidth = 1.4; ctx.strokeStyle = rgba(c.sub, .5); ctx.stroke(); ctx.restore();
    },
    tag(g, label, x, y, w, h) {
      const { ctx } = g, n = h * .36;
      poly(ctx, '#8f2a1f', x - 9, y + 5, x + 14, y + 5, x + 14, y + h + 4, x - 9, y + h + 4, x - 2, y + h / 2 + 4);
      shape(ctx, [x, y, x + w, y, x + w - n, y + h / 2, x + w, y + h, x, y + h]); ctx.fillStyle = g.P.spot.bg; ctx.fill(); return g.P.spot.ink;
    },
    tagPad: 12,
    back(g, c) {
      const { ctx } = g, r = 900;
      rect(ctx, c.bg, 0, 0, 1280, 720);
      ctx.save(); ctx.translate(640, 300); ctx.rotate(g.t * .03);
      ctx.beginPath(); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a + TAU / 36) * r, Math.sin(a + TAU / 36) * r); }
      ctx.fillStyle = rgba('#4a63b4', .26); ctx.fill(); ctx.restore();
      for (const [y, s] of [[0, 1], [720, -1]]) for (let i = 0; i < 17; i++) { disc(ctx, '#c8402f', i * 80, y, 48); disc(ctx, '#ffd166', i * 80, y + s * 24, 7); }
    },
  },

  'stylized-sitcom': {
    head: type(black, 900, { upper: true, track: -.02, lead: 1 }), label: type(sans, 800, { upper: true, track: .05 }), body: type(sans, 700, { lead: 1.2 }), num: type(black, 900, { track: -.04 }),
    motion: { enter: 'swing', ease: 'back', text: 'pop', out: 'drop', speed: .9 }, cover: 'split',
    tones: (a, p) => ({ base: swatch('#24124a', '#ffffff', '#8ff6ea', '#ffd23f'), alt: swatch('#4a2283', '#ffffff', '#b8fff6', '#ffe27a'), spot: swatch('#ffd23f', '#24124a', '#4a2283', '#8a1458'), accent: swatch('#ff4fa3', '#24124a', '#24124a'), paper: swatch('#fff0f7', '#24124a', '#6b1f63', '#b01265'), back: swatch('#24124a', '#ffffff', '#8ff6ea', '#ffd23f') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g;
      if (!o.flat) { tilt(ctx, x + 6, y + 6, w, h); ctx.fillStyle = tone === 'spot' ? '#ff4fa3' : tone === 'accent' ? '#24124a' : '#ff4fa3'; ctx.fill(); }
      o.box ? shape(ctx, [x, y, x + w, y, x + w, y + h, x, y + h]) : tilt(ctx, x, y, w, h); ctx.fillStyle = c.bg; ctx.fill();
      if (!o.flat && w > 120) clipped(ctx, () => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = x + w - 92 + i * 17; ctx.moveTo(q + h * .35, y); ctx.lineTo(q + h * .35 + 6, y); ctx.lineTo(q + 6, y + h); ctx.lineTo(q, y + h); } ctx.fillStyle = rgba('#ff4fa3', tone === 'base' || tone === 'alt' ? .26 : .3); ctx.fill(); });
    },
    tag(g, label, x, y, w, h) { const { ctx } = g; ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-.035); roundRect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = g.P.spot.bg; ctx.fill(); ctx.restore(); return g.P.spot.ink; },
    back(g, c) {
      const { ctx } = g;
      rect(ctx, c.bg, 0, 0, 1280, 720);
      poly(ctx, '#3b1c70', 0, 720, 0, 340, 1280, 90, 1280, 720);
      for (let i = 5; i > 0; i--) disc(ctx, i % 2 ? '#ff4fa3' : '#24124a', 1190, 70, i * 46 + Math.sin(g.t * 2 + i) * 5);
      for (let i = 4; i > 0; i--) disc(ctx, i % 2 ? '#27e0d0' : '#3b1c70', 60, 690, i * 48 + Math.sin(g.t * 2 + i) * 5);
      ctx.beginPath(); for (let i = 0; i < 9; i++) { const x = 40 + i * 26; ctx.moveTo(x, 54); ctx.lineTo(x + 12, 54); ctx.lineTo(x - 22, 110); ctx.lineTo(x - 34, 110); } ctx.fillStyle = '#ffd23f'; ctx.fill();
    },
  },

  'retro-1990s-tv': {
    head: type(wide, 700, { upper: true, style: 'italic', track: -.04, lead: 1.08 }), label: type(wide, 700, { upper: true, track: 0 }), body: type(wide, 700, { lead: 1.25, track: -.01 }), num: type(mono, 700, { track: -.03 }),
    motion: { enter: 'step', ease: 'steps', text: 'step', out: 'step', speed: 1 }, cover: 'blocks',
    tones: (a, p) => ({ base: swatch('#17207a', '#ffffff', '#ffe27a', '#ffe27a'), alt: swatch('#0b5a72', '#ffffff', '#fff0a8', '#ffe27a'), spot: swatch('#ffd23a', '#17207a', '#4a1a5e', '#8a1420'), accent: on('#b3202e'), paper: swatch('#d8dcea', '#141a4c', '#3a2a78', '#8a1420'), back: swatch('#141a66', '#ffffff', '#ffe27a', '#7fe9ff') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, b = o.flat ? 2 : 4;
      if (!o.flat) rect(ctx, 'rgba(0,0,0,.5)', x + 5, y + 5, w, h);
      rect(ctx, fade(ctx, 0, y, 0, y + h, 0, mixHex(c.bg, '#ffffff', .2), .48, mixHex(c.bg, '#ffffff', .04), .5, c.bg, 1, mixHex(c.bg, '#000000', .22)), x, y, w, h);
      ctx.beginPath(); for (let q = y + 3; q < y + h; q += 4) ctx.rect(x, q, w, 1); ctx.fillStyle = 'rgba(0,0,20,.12)'; ctx.fill();
      poly(ctx, rgba('#ffffff', .6), x, y, x + w, y, x + w - b, y + b, x + b, y + b, x + b, y + h - b, x, y + h);
      poly(ctx, 'rgba(0,0,30,.55)', x + w, y + h, x, y + h, x + b, y + h - b, x + w - b, y + h - b, x + w - b, y + b, x + w, y);
      if (!o.flat) clipped2(ctx, x, y, w, h, () => { const s = ((g.t * 240) % (w + 1100)) - 160; poly(ctx, 'rgba(255,255,255,.2)', x + s, y, x + s + 34, y, x + s - 6, y + h, x + s - 40, y + h); });
    },
    tag(g, label, x, y, w, h) { KITS['retro-1990s-tv'].surface(g, x, y, w, h, 'spot', g.P.spot, { flat: true }); return g.P.spot.ink; },
    shadowText: 'rgba(0,0,24,.85)',
    back(g, c) {
      const { ctx } = g;
      rect(ctx, fade(ctx, 0, 0, 0, 720, 0, '#080b34', .62, '#2a2f9a', .63, '#0b1050', 1, '#050722'), 0, 0, 1280, 720);
      ctx.beginPath(); for (let i = -14; i <= 14; i++) { ctx.moveTo(640 + i * 34, 452); ctx.lineTo(640 + i * 190, 720); }
      for (let i = 0; i < 9; i++) { const q = ((i + g.t * .8) % 9) / 9, y = 452 + 268 * q * q; ctx.moveTo(0, y); ctx.lineTo(1280, y); }
      ctx.strokeStyle = 'rgba(127,233,255,.42)'; ctx.lineWidth = 1.5; ctx.stroke();
      for (let i = 0; i < 5; i++) { const q = g.t * .5 + i * 1.3, x = 110 + i * 262, y = 88 + Math.sin(q) * 14, s = 26, k = Math.cos(q) * s; poly(ctx, ['#ffd23a', '#7fe9ff', '#ff5f9a'][i % 3], x - k, y - s, x + k, y - s * .8, x + k, y + s * .8, x - k, y + s); }
      ctx.beginPath(); for (let y = 0; y < 720; y += 4) ctx.rect(0, y, 1280, 1.2); ctx.fillStyle = 'rgba(0,0,20,.2)'; ctx.fill();
    },
  },

  'detailed-illustrated': {
    head: type(serif, 700, { lead: 1.08 }), label: type(human, 700, { track: .05, upper: true }), body: type(serif, 400, { style: 'italic', lead: 1.22 }), num: type(serif, 700),
    motion: { enter: 'brush', ease: 'soft', text: 'fade', out: 'fade', speed: 1.3 }, cover: 'brush',
    tones: (a, p) => ({ base: swatch('#10293a', '#fdf6e3', '#a8e0d6', '#ffcf7a'), alt: swatch('#1d4a5c', '#fdf6e3', '#c4efe6', '#ffd994'), spot: swatch('#e8a94a', '#10212e', '#3a2208', '#5c1f10'), accent: on('#a8452f'), paper: swatch('#fdf3dd', '#12263a', '#5a4422', '#94361f'), back: swatch('#0f2b3c', '#fdf6e3', '#a8e0d6', '#ffcf7a') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, s = seedOf(x, y, w);
      if (!o.flat) { brush(ctx, x + 3, y + 5, w, h, s); ctx.fillStyle = 'rgba(4,14,24,.42)'; ctx.fill(); }
      brush(ctx, x, y, w, h, s); ctx.fillStyle = o.flat ? c.bg : fade(ctx, x, y, x + w, y + h, 0, mixHex(c.bg, '#ffffff', .07), 1, mixHex(c.bg, '#000000', .16)); ctx.fill();
      if (o.flat) return;
      clipped(ctx, () => {
        ctx.beginPath(); for (let i = 0; i < 7; i++) { const q = y + h * (i + .5) / 7; ctx.moveTo(x, q); ctx.bezierCurveTo(x + w * .3, q - 6 - i, x + w * .7, q + 7, x + w, q - 2); }
        ctx.strokeStyle = rgba(c.ink, .045); ctx.lineWidth = h / 16; ctx.stroke();
      });
      if (h > 40) { line(ctx, c.hi, 1.6, x + 16, y + 6, x + w - 20, y + 6); line(ctx, rgba(c.hi, .55), 1, x + 16, y + h - 6, x + w - 20, y + h - 6); }
    },
    tag(g, label, x, y, w, h, c) { const { ctx } = g, m = y + h / 2; for (const q of [x + 5, x + w - 5]) poly(ctx, c.hi, q - 5, m, q, m - 5, q + 5, m, q, m + 5); return c.hi; },
    back(g, c) {
      const { ctx } = g;
      rect(ctx, fade(ctx, 0, 0, 0, 720, 0, '#0b2231', .5, '#17475a', .8, '#5c6d5c', 1, '#c98b4b'), 0, 0, 1280, 720);
      disc(ctx, rgba('#ffcf7a', .08), 1040, 470, 210); disc(ctx, rgba('#ffcf7a', .12), 1040, 470, 160); disc(ctx, '#ffcf7a', 1040, 470, 108);
      for (const [k, color, base, amp] of [[1, '#2b5a62', 508, 46], [2, '#1a4350', 566, 40], [3, '#0d2836', 626, 34]]) {
        ctx.beginPath(); ctx.moveTo(0, 720); for (let x = 0; x <= 1280; x += 40) ctx.lineTo(x, base + Math.sin(x * .0052 * k + k * 2 + g.t * .02 * k) * amp + Math.sin(x * .017 + k) * 9); ctx.lineTo(1280, 720); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
      }
      for (let i = 0; i < 26; i++) disc(ctx, rgba('#fff3d2', .2 + .5 * noise(i, 4)), noise(i) * 1280, noise(i, 2) * 330, .8 + noise(i, 3) * 1.4);
    },
  },

  cartoon: {
    head: type(black, 900, { upper: true, track: -.02, lead: 1 }), label: type(black, 900, { upper: true, track: 0 }), body: type(sans, 800, { lead: 1.18 }), num: type(black, 900, { track: -.03 }),
    motion: { enter: 'pop', ease: 'elastic', text: 'pop', out: 'pop', speed: 1 }, cover: 'iris',
    tones: (a, p) => ({ base: swatch('#ffffff', '#17172e', '#4a2fa8', '#c22a3a'), alt: swatch('#ffe45c', '#17172e', '#3a2a80', '#b01f30'), spot: swatch('#ff6b6b', '#17172e', '#17172e'), accent: swatch('#54d6ff', '#17172e', '#17172e'), paper: swatch('#ffffff', '#17172e', '#4a2fa8', '#c22a3a'), back: swatch('#ffcf33', '#17172e', '#5a1a5e', '#a3142c') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, b = boilBeat(g) + seedOf(x, y, w), s = o.flat ? 3 : 5, r = Math.min(26, h * .38);
      if (!o.flat) { wobble(ctx, x + 4, y + 7, w - 4, h - 4, r, b); ctx.fillStyle = '#17172e'; ctx.fill(); }
      wobble(ctx, x + s / 2, y + s / 2, w - s, h - s, r, b); ctx.fillStyle = c.bg; ctx.fill();
      if (!o.flat && tone !== 'base' && tone !== 'paper') { ctx.save(); ctx.beginPath(); ctx.ellipse(x + r * .9, y + 12, 9, 4, -.5, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); ctx.restore(); }
      wobble(ctx, x + s / 2, y + s / 2, w - s, h - s, r, b); ctx.lineWidth = s; ctx.lineJoin = 'round'; ctx.strokeStyle = '#17172e'; ctx.stroke();
    },
    tag(g, label, x, y, w, h) {
      const { ctx } = g, b = boilBeat(g); ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-.04);
      wobble(ctx, -w / 2, -h / 2, w, h, h / 2, b); ctx.fillStyle = g.P.accent.bg; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#17172e'; ctx.stroke(); ctx.restore(); return g.P.accent.ink;
    },
    back(g, c) {
      const { ctx } = g, colors = ['#ff6b6b', '#ff8d4f', '#ffb03b', '#ffcf33'];
      rect(ctx, colors[0], 0, 0, 1280, 720);
      [620, 500, 390].forEach((r, i) => { disc(ctx, colors[i + 1], 640, 300, r + Math.sin(g.t * 3 - i) * 8); });
      for (let i = 0; i < 9; i++) { const x = 70 + noise(i, 6) * 1140, y = i % 2 ? 60 + noise(i, 7) * 40 : 590 + noise(i, 8) * 90; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(g.t * 2 + i) * .3); star5(ctx, 0, 0, 20 + noise(i) * 14); ctx.fillStyle = i % 3 ? '#ffffff' : '#54d6ff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#17172e'; ctx.stroke(); ctx.restore(); }
    },
  },

  'minimal-vector': {
    head: type(sans, 700, { track: -.035, lead: 1.02 }), label: type(sans, 600, { track: 0 }), body: type(sans, 500, { lead: 1.28, track: -.01 }), num: type(sans, 700, { track: -.055 }),
    motion: { enter: 'wipe', ease: 'cubic', text: 'rise', out: 'wipe', speed: .85 }, cover: 'up',
    tones: (a, p) => ({ base: swatch('#ffffff', '#111318', '#5b606b', '#111318'), alt: swatch('#eceef1', '#111318', '#50555f', '#111318'), spot: swatch('#111318', '#ffffff', '#c6cad2', '#ffffff'), accent: on(a), paper: swatch('#ffffff', '#111318', '#5b606b', '#111318'), back: swatch('#f4f4f1', '#111318', '#555a64', '#111318') }),
    surface(g, x, y, w, h, tone, c) { rect(g.ctx, c.bg, x, y, w, h); },
    tag(g, label, x, y, w, h, c) { rect(g.ctx, g.P.accent.bg, x, y + h / 2 - 6, 12, 12); return c.sub; },
    tagLeft: 20, tagPad: 0,
    back(g, c) {
      const { ctx } = g; rect(ctx, c.bg, 0, 0, 1280, 720);
      disc(ctx, g.P.accent.bg, 1120, 130 + Math.sin(g.t * .4) * 8, 150); rect(ctx, '#111318', 1120, 280, 160, 160); rect(ctx, '#dfe1e4', 960, 440, 160, 280); rect(ctx, '#111318', 64, 56, 46, 6);
    },
  },

  'graphic-novel': {
    head: type(impact, 400, { upper: true, track: .012, lead: 1.06 }), label: type(narrow, 700, { upper: true, track: .05 }), body: type(narrow, 700, { lead: 1.16, upper: true, track: .02 }), num: type(impact, 400),
    motion: { enter: 'slam', ease: 'expo', text: 'slam', out: 'cut', speed: .55 }, cover: 'split',
    tones: (a, p) => ({ base: swatch('#f5e642', '#0d0d10', '#33300a', '#8a0f16'), alt: swatch('#fffbe9', '#0d0d10', '#3a3a3a', '#a3121c'), spot: swatch('#0d0d10', '#fffbe9', '#f5e642', '#f5e642'), accent: on('#c4161c'), paper: swatch('#fffbe9', '#0d0d10', '#3a3a3a', '#a3121c'), back: swatch('#f5e642', '#0d0d10', '#33300a', '#8a0f16') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, s = seedOf(x, y, w), b = o.flat ? 2.5 : 4;
      if (!o.flat) { crooked(ctx, x + 6, y + 7, w, h, s); ctx.fillStyle = '#0d0d10'; ctx.fill(); }
      crooked(ctx, x, y, w, h, s); ctx.fillStyle = c.bg; ctx.fill();
      if (!o.flat && w > 160) clipped(ctx, () => dots(ctx, tone === 'spot' ? '#3a3a40' : rgba(tone === 'base' ? '#e0951a' : '#0d0d10', tone === 'base' ? .8 : .22), x + w * .55, y, w * .45, h, 9, (u, v) => 4.6 * clamp(u * .8 + v * .55 - .5)));
      crooked(ctx, x, y, w, h, s); ctx.lineWidth = b; ctx.lineJoin = 'miter'; ctx.strokeStyle = tone === 'spot' ? '#fffbe9' : '#0d0d10'; ctx.stroke();
    },
    tag(g, label, x, y, w, h) { const { ctx } = g; shape(ctx, [x + 3, y + 1, x + w, y - 2, x + w - 4, y + h + 1, x, y + h]); ctx.fillStyle = '#c4161c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#0d0d10'; ctx.stroke(); return '#ffffff'; },
    back(g, c) {
      const { ctx } = g; rect(ctx, c.bg, 0, 0, 1280, 720);
      ctx.beginPath(); const beat = Math.floor(g.t * 6) % 3;
      for (let i = 0; i < 44; i++) { const a = i * TAU / 44 + noise(i, beat) * .08, q = 430 + noise(i, beat + 5) * 160, k = .012 + noise(i, 3) * .03; ctx.moveTo(640 + Math.cos(a) * q * 1.25, 300 + Math.sin(a) * q * .72); ctx.lineTo(640 + Math.cos(a - k) * 1100, 300 + Math.sin(a - k) * 1100); ctx.lineTo(640 + Math.cos(a + k) * 1100, 300 + Math.sin(a + k) * 1100); }
      ctx.fillStyle = '#0d0d10'; ctx.fill();
      dots(ctx, '#e0951a', 0, 430, 1280, 290, 17, (u, v) => 9 * clamp(v - .12));
    },
  },

  educational: {
    head: type(wide, 700, { track: -.03, lead: 1.1 }), label: type(wide, 700, { track: -.01 }), body: type(wide, 400, { lead: 1.3, track: -.01 }), num: type(wide, 700, { track: -.05 }),
    motion: { enter: 'lift', ease: 'back', text: 'wipe', out: 'drop', speed: 1.1 }, cover: 'up',
    tones: (a, p) => ({ base: swatch('#ffffff', '#12355b', '#2b628f', '#a0410d'), alt: swatch('#dff1ff', '#12355b', '#1f5687', '#96400f'), spot: swatch('#1766a6', '#ffffff', '#dff1ff', '#ffe38a'), accent: swatch('#ffc83d', '#12355b', '#12355b'), paper: swatch('#fffdf3', '#12355b', '#2b628f', '#a0410d'), back: swatch('#12466f', '#ffffff', '#bfe6ff', '#ffd86b') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g, r = Math.min(18, h * .28);
      if (!o.flat) { roundRect(ctx, x, y + 5, w, h, r); ctx.fillStyle = 'rgba(9,40,72,.35)'; ctx.fill(); }
      roundRect(ctx, x, y, w, h, r); ctx.fillStyle = c.bg; ctx.fill();
      if (o.flat) return;
      if (tone === 'base' || tone === 'paper' || tone === 'alt') clipped(ctx, () => { dots(ctx, rgba('#1766a6', .16), x, y, w, h, 18, () => 1.2); rect(ctx, '#1766a6', x, y, 9, h); rect(ctx, '#ffc83d', x, y + h * .62, 9, h * .38); });
    },
    tag(g, label, x, y, w, h) { const { ctx } = g; roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = g.P.accent.bg; ctx.fill(); disc(ctx, g.P.accent.ink, x + h * .5, y + h / 2, h * .15); return g.P.accent.ink; },
    tagLeft: 24, inset: 10,
    back(g, c) {
      const { ctx } = g; rect(ctx, c.bg, 0, 0, 1280, 720);
      ctx.beginPath(); for (let x = 20; x < 1280; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, 720); } for (let y = 20; y < 720; y += 40) { ctx.moveTo(0, y); ctx.lineTo(1280, y); } ctx.strokeStyle = 'rgba(191,230,255,.12)'; ctx.lineWidth = 1; ctx.stroke();
      const w = g.t * .3; ctx.lineCap = 'round';
      ring(ctx, '#ffc83d', 1130, 120, 62, 9, w, w + 4.4); poly(ctx, '#ff8a5c', 84, 640, 164, 640, 124, 566); roundRect(ctx, 1080, 590, 84, 84, 14); ctx.fillStyle = '#49b6ff'; ctx.fill();
      line(ctx, '#7fe0b0', 9, 60, 96, 100, 66, 140, 96, 180, 66, 220, 96); ctx.lineCap = 'butt';
    },
  },

  noir: {
    head: type(serif, 700, { upper: true, track: .07, lead: 1.16 }), label: type(serif, 400, { upper: true, track: .2 }), body: type(serif, 400, { style: 'italic', lead: 1.26, track: .01 }), num: type(serif, 400, { track: .01 }),
    motion: { enter: 'slats', ease: 'soft', text: 'fade', out: 'slats', speed: 1.35 }, cover: 'blinds',
    tones: () => ({ base: swatch('#08090b', '#f2efe6', '#c9c3b2', '#e8d9b0'), alt: swatch('#24262c', '#f2efe6', '#d3cdbd', '#e8d9b0'), spot: swatch('#e9e5d8', '#0b0c0f', '#4a463c', '#4a463c'), accent: swatch('#e8d9b0', '#0b0c0f', '#4a4433'), paper: swatch('#e9e5d8', '#0b0c0f', '#4a463c', '#4a463c'), back: swatch('#08090b', '#f2efe6', '#c9c3b2', '#e8d9b0') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g;
      if (o.flat) return rect(ctx, c.bg, x, y, w, h);
      rect(ctx, rgba(c.bg, tone === 'base' ? .93 : 1), x, y, w, h);
      const q = Math.floor(g.t * 12);
      ctx.beginPath(); for (let i = 0; i < 12; i++) ctx.rect(x + noise(i, q) * w, y + noise(i, q + 3) * h, 1.4, 1.4); ctx.fillStyle = rgba(c.ink, .22); ctx.fill();
      line(ctx, c.hi, 2, x, y + 1, x + w, y + 1); line(ctx, rgba(c.hi, .55), 1, x, y + 5.5, x + w, y + 5.5); line(ctx, rgba(c.hi, .55), 1, x, y + h - 5.5, x + w, y + h - 5.5); line(ctx, c.hi, 2, x, y + h - 1, x + w, y + h - 1);
    },
    tag(g, label, x, y, w, h, c) { const { ctx } = g, m = y + h / 2; line(ctx, c.hi, 1.2, x, m, x + 20, m); line(ctx, c.hi, 1.2, x + w - 20, m, x + w, m); return c.hi; },
    tagLeft: 30, tagPad: 30,
    back(g, c) {
      const { ctx } = g; rect(ctx, '#060709', 0, 0, 1280, 720);
      const s = Math.sin(g.t * .25) * 18; ctx.save(); ctx.transform(1, -.18, 0, 1, s, 150);
      ctx.beginPath(); for (let i = 0; i < 12; i++) ctx.rect(700, -90 + i * 52, 620, 27); ctx.fillStyle = fade(ctx, 700, 0, 1320, 0, 0, 'rgba(233,229,216,0)', .6, 'rgba(233,229,216,.17)', 1, 'rgba(233,229,216,.3)'); ctx.fill(); ctx.restore();
      rect(ctx, rgba('#e8d9b0', .8), 64, 40, 1152, 1.5); rect(ctx, rgba('#e8d9b0', .4), 64, 46, 1152, 1);
      const q = Math.floor(g.t * 12); ctx.beginPath(); for (let i = 0; i < 90; i++) ctx.rect(noise(i, q) * 1280, noise(i, q + 5) * 720, 1.6, 1.6); ctx.rect(noise(3, q) * 1280, 0, 1, 720); ctx.fillStyle = 'rgba(242,239,230,.14)'; ctx.fill();
    },
  },

  'cinematic-drama': {
    head: type(serif, 400, { track: .035, lead: 1.16 }), label: type(human, 400, { upper: true, track: .24 }), body: type(serif, 400, { style: 'italic', lead: 1.3 }), num: type(serif, 400, { track: 0 }),
    motion: { enter: 'drift', ease: 'soft', text: 'drift', out: 'fade', speed: 1.7 }, cover: 'fade', panelless: true,
    tones: () => ({ base: swatch('#081218', '#f6f0e4', '#a9d6d0', '#ffc27a'), alt: swatch('#17343c', '#f6f0e4', '#bfe4df', '#ffcf94'), spot: swatch('#ffc27a', '#0d1b22', '#3a2410', '#5a2a0c'), accent: swatch('#ffc27a', '#0d1b22', '#3a2410'), paper: swatch('#f2eadb', '#0d1b22', '#4a4030', '#7a4412'), back: swatch('#071116', '#f6f0e4', '#a9d6d0', '#ffc27a') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g;
      if (o.flat || tone !== 'base') return rect(ctx, o.flat ? c.bg : rgba(c.bg, .95), x, y, w, h);
      const tail = Math.min(110, w * .2), inner = Math.max(.02, 1 - tail / w);
      ctx.fillStyle = o.solid ? rgba(c.bg, .9) : fade(ctx, x, 0, x + w, 0, 0, rgba(c.bg, .92), inner, rgba(c.bg, .86), 1, rgba(c.bg, 0)); ctx.fillRect(x, y, w, h);
      const lit = g.p(.1, .9); rect(ctx, o.solid ? c.hi : fade(ctx, x, 0, x + w, 0, 0, c.hi, .5, c.hi, 1, rgba(c.hi, 0)), x, y, w * lit, 1.5);
      const f = x + ((g.t * 46) % (w + 300)) - 150; ctx.save(); ctx.beginPath(); ctx.rect(x, y - 1, w, 4); ctx.clip(); rect(ctx, fade(ctx, f - 80, 0, f + 80, 0, 0, 'rgba(255,240,214,0)', .5, 'rgba(255,240,214,.95)', 1, 'rgba(255,240,214,0)'), f - 80, y - 1, 160, 3.5); ctx.restore();
    },
    tag(g, label, x, y, w, h, c) { return c.hi; }, tagPad: 0, tagLeft: 0,
    back(g, c) {
      const { ctx } = g; rect(ctx, '#050d11', 0, 0, 1280, 720);
      const r = ctx.createRadialGradient(640, 330, 40, 640, 330, 760); r.addColorStop(0, '#16404a'); r.addColorStop(.55, '#0a1f27'); r.addColorStop(1, 'rgba(4,10,14,0)'); ctx.fillStyle = r; ctx.fillRect(0, 0, 1280, 720);
      const f = 640 + Math.sin(g.t * .16) * 130; rect(ctx, fade(ctx, f - 520, 0, f + 520, 0, 0, 'rgba(255,190,120,0)', .5, 'rgba(255,200,140,.32)', 1, 'rgba(255,190,120,0)'), 0, 104, 1280, 2);
      for (let i = 0; i < 34; i++) disc(ctx, rgba('#ffd9a8', .08 + .3 * noise(i, 4)), (noise(i) * 1280 + g.t * (4 + 9 * noise(i, 5))) % 1280, 70 + noise(i, 2) * 560, .8 + noise(i, 3) * 2);
      rect(ctx, '#000000', 0, 0, 1280, 62); rect(ctx, '#000000', 0, 694, 1280, 26);
    },
  },

  'science-fiction': {
    head: type(human, 700, { upper: true, track: .05, lead: 1.1 }), label: type(mono, 700, { upper: true, track: .04 }), body: type(mono, 700, { lead: 1.24 }), num: type(mono, 700, { track: -.03 }),
    motion: { enter: 'scan', ease: 'cubic', text: 'decode', out: 'scan', speed: 1 }, cover: 'grid',
    tones: () => ({ base: swatch('#061327', '#eafcff', '#9fd8e8', '#4ff3ff'), alt: swatch('#11305a', '#eafcff', '#b4e6f2', '#6ff6ff'), spot: swatch('#4ff3ff', '#041022', '#0a3550', '#3a1a80'), accent: swatch('#b58cff', '#0b0726', '#0b0726'), paper: swatch('#dff7ff', '#06203a', '#1f4a70', '#4a2a9c'), back: swatch('#040b1c', '#eafcff', '#9fd8e8', '#4ff3ff') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g; chamfer(ctx, x, y, w, h); ctx.fillStyle = o.flat || tone !== 'base' ? c.bg : rgba(c.bg, .92); ctx.fill();
      if (o.flat) return;
      const edge = tone === 'spot' ? '#eafcff' : '#4ff3ff';
      clipped(ctx, () => {
        ctx.beginPath(); for (let q = x + 12; q < x + w; q += 24) for (let v = y + 12; v < y + h; v += 24) ctx.rect(q, v, 1.5, 1.5); ctx.fillStyle = rgba(edge, tone === 'spot' ? 0 : .22); ctx.fill();
        const s = y + ((g.t * 46) % (h + 60)) - 30; rect(ctx, fade(ctx, 0, s, 0, s + 24, 0, rgba(edge, 0), 1, rgba(edge, tone === 'spot' ? .4 : .1)), x, s, w, 24);
      });
      chamfer(ctx, x + .8, y + .8, w - 1.6, h - 1.6); ctx.lineWidth = 1.5; ctx.strokeStyle = rgba(edge, .75); ctx.stroke();
      const n = Math.min(22, h * .34); ctx.lineWidth = 4; ctx.strokeStyle = edge; ctx.beginPath(); ctx.moveTo(x + 2, y + n); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x + n, y + 2); ctx.moveTo(x + w - 2, y + h - n); ctx.lineTo(x + w - 2, y + h - 2); ctx.lineTo(x + w - n, y + h - 2); ctx.stroke();
    },
    tag(g, label, x, y, w, h, c) { const { ctx } = g; for (const [q, d] of [[x + 1, 6], [x + w - 1, -6]]) line(ctx, c.hi, 2, q + d, y + 2, q, y + 2, q, y + h - 2, q + d, y + h - 2); return c.hi; },
    back(g, c) {
      const { ctx } = g; rect(ctx, fade(ctx, 0, 0, 0, 720, 0, '#030716', .7, '#0b1c44', 1, '#1b1450'), 0, 0, 1280, 720);
      for (let i = 0; i < 50; i++) disc(ctx, rgba('#bdf6ff', .2 + .6 * noise(i, 4)), (noise(i) * 1280 + g.t * 5 * noise(i, 6)) % 1280, noise(i, 2) * 560, .7 + noise(i, 3));
      ctx.beginPath(); for (let i = 0; i < 16; i++) { ctx.moveTo(i * 86, 0); ctx.lineTo(i * 86, 720); } for (let i = 0; i < 9; i++) { ctx.moveTo(0, i * 86); ctx.lineTo(1280, i * 86); } ctx.strokeStyle = 'rgba(79,243,255,.07)'; ctx.lineWidth = 1; ctx.stroke();
      ring(ctx, 'rgba(79,243,255,.18)', 640, 300, 266, 1.5); ring(ctx, 'rgba(79,243,255,.45)', 640, 300, 280, 3, g.t * .4, g.t * .4 + 1.1); ring(ctx, 'rgba(181,140,255,.5)', 640, 300, 280, 3, g.t * .4 + 3.1, g.t * .4 + 3.9);
      ctx.strokeStyle = '#4ff3ff'; ctx.lineWidth = 3; ctx.beginPath(); for (const [x, y, a, b] of [[64, 44, 1, 1], [1216, 44, -1, 1], [64, 676, 1, -1], [1216, 676, -1, -1]]) { ctx.moveTo(x + a * 34, y); ctx.lineTo(x, y); ctx.lineTo(x, y + b * 34); } ctx.stroke();
    },
  },

  documentary: {
    head: type(serif, 700, { lead: 1.12, track: -.008 }), label: type(mono, 700, { upper: true, track: .02 }), body: type(serif, 400, { lead: 1.28 }), num: type(serif, 700, { track: -.02 }),
    motion: { enter: 'settle', ease: 'cubic', text: 'fade', out: 'fade', speed: 1.2 }, cover: 'fade',
    tones: () => ({ base: swatch('#f3ecd9', '#1e1b16', '#5a5040', '#8a2d2d'), alt: swatch('#e2d6b8', '#1e1b16', '#54472f', '#7e2424'), spot: swatch('#8a2d2d', '#fbf5e6', '#f3dfc0', '#ffe2ae'), accent: swatch('#2d4a5a', '#f7f1e1', '#d5e0e2', '#f1d9a0'), paper: swatch('#fbf6e8', '#1e1b16', '#5a5040', '#8a2d2d'), back: swatch('#efe6cf', '#1e1b16', '#5a5040', '#8a2d2d') }),
    surface(g, x, y, w, h, tone, c, o) {
      const { ctx } = g;
      if (!o.flat) rect(ctx, 'rgba(24,18,10,.32)', x + 2, y + 4, w, h);
      rect(ctx, c.bg, x, y, w, h);
      if (o.flat) return;
      const s = seedOf(x, y, w); ctx.beginPath(); for (let i = 0; i < w * h / 1500; i++) ctx.rect(x + noise(i, s) * w, y + noise(i, s + 3) * h, 1 + noise(i, 5) * 2.4, 1); ctx.fillStyle = rgba(c.ink, .09); ctx.fill();
      if (tone === 'base' || tone === 'paper') { rect(ctx, '#8a2d2d', x, y, 6, h); }
    },
    tag(g, label, x, y, w, h, c) { const { ctx } = g; ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-.012); ctx.strokeStyle = c.hi; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2); ctx.restore(); return c.hi; },
    inset: 6,
    back(g, c) {
      const { ctx } = g; rect(ctx, c.bg, 0, 0, 1280, 720);
      ctx.strokeStyle = 'rgba(94,78,46,.2)'; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let k = 1; k < 9; k++) for (const [cx, cy] of [[1110, 150], [120, 640]]) for (let i = 0; i <= 40; i++) { const a = i * TAU / 40, r = k * 34 * (1 + .16 * Math.sin(a * 3 + k * .5) + .08 * Math.sin(a * 5)), px = cx + Math.cos(a) * r * 1.3, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.stroke(); ctx.beginPath(); for (let i = 0; i < 400; i++) ctx.rect(noise(i) * 1280, noise(i, 2) * 720, 1 + noise(i, 5) * 3, 1); ctx.fillStyle = 'rgba(50,38,16,.12)'; ctx.fill();
      rect(ctx, '#8a2d2d', 64, 44, 1152, 5); rect(ctx, '#1e1b16', 64, 54, 1152, 1);
    },
  },
};
function clipped2(ctx, x, y, w, h, draw) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); draw(); ctx.restore(); }
export function star5(ctx, x, y, r, inner = .46) {
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath();
}

const OPEN_TAGS = ['detailed-illustrated', 'minimal-vector', 'noir', 'cinematic-drama', 'science-fiction', 'documentary'];
for (const [id, kit] of Object.entries(KITS)) {
  kit.id = id; kit.openTag = OPEN_TAGS.includes(id);
  for (const key of ['head', 'label', 'body', 'num']) kit[key].key = `${id}.${key}`;
}

const palettes = new Map();
// Resolved colours for a package and station accent. Every ink is checked
// against its own surface, so templates cannot pick an illegible pair.
export function overlayPalette(look, station = {}) {
  const id = look?.id && KITS[look.id] ? look.id : 'house';
  const accent = cueTheme(null, station).accent, key = `${id}|${accent}`;
  let palette = palettes.get(key);
  if (!palette) {
    palette = { ...KITS[id].tones(accent, look?.graphics ?? {}), alert: id === 'noir' ? swatch('#e9e5d8', '#0b0c0f', '#4a463c') : id === 'science-fiction' ? swatch('#ff5d73', '#12040a', '#12040a') : swatch('#c8162b', '#ffffff', '#ffe3d8'), caution: swatch('#ffc21a', '#17140a', '#3d2f05', '#7a1408') };
    if (palettes.size > 60) palettes.clear();
    palettes.set(key, palette);
  }
  return palette;
}
export const kitFor = look => KITS[look?.id] ?? KITS.house;
export { ease, mix, fitText, setType };
