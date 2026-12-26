// Backdrops copied out of the commercials, without their actors, products and copy.
import { paint } from './sets-kit.mjs';

const TAU = Math.PI * 2;
const ad = (file) => `lib/commercials/ads/${file}.mjs`;

// ---------- agent-dave ----------
function dotPaper(k, { paper = '#f6f3ec', dot = '#d9d3c4', gap = 42 } = {}) {
  k.bg(paper);
  for (let y = gap / 2; y < 720; y += gap) for (let x = gap / 2; x < 1280; x += gap) k.circle(x, y, 2.4, dot);
}
function officeDesk(k, { desk = true } = {}) {
  k.bg(k.lin(0, 0, 0, 560, '#8b8a74', '#a19d82', '#77745f'));
  k.rect(0, 392, 1280, 9, '#5d5a49');
  k.rect(0, 401, 1280, 330, '#676450');
  for (let i = 0; i < 9; i++) k.rect(i * 160 - 20, 401, 3, 330, '#565341');
  const fl = k.t % 1.9 < 0.07 ? 0.75 : 1;
  k.poly([[420, 0], [860, 0], [1240, 720], [40, 720]], k.lin(0, 0, 0, 640, '#fffbd866', '#fffbd800'), { alpha: fl });
  k.rr(410, 0, 460, 22, 4, '#55523f');
  k.rr(425, 16, 430, 15, 7, '#fffdea', { alpha: fl });
  const notes = ['#ffd84f', '#ff9a72', '#fff0a6', '#ffb648'];
  for (let i = 0; i < 15; i++) {
    const x = 66 + (i % 5) * 57 + k.rnd(i) * 14, y = 122 + Math.floor(i / 5) * 68 + k.rnd(i, 1) * 14;
    k.layer({ x, y, rot: (k.rnd(i, 2) - 0.5) * 18 }, () => {
      k.rect(0, 0, 50, 50, notes[i % 4]);
      for (let j = 0; j < 3; j++) k.line([[8, 14 + j * 11], [20 + k.rnd(i, 5 + j) * 22, 14 + j * 11]], '#4a4433', 2.4);
    });
  }
  k.rect(965, 232, 270, 12, '#51402b');
  [['#c8c1ad', 34], ['#3f4d4c', 30], ['#b5532d', 38], ['#c8c1ad', 30], ['#6f6a55', 42]].reduce((x, [c, w], i) => {
    k.rr(x, 232 - 92 - (i % 3) * 10, w, 92 + (i % 3) * 10, 3, c, { stroke: '#2d2a20', width: 2.5 });
    k.rect(x + 7, 175, w - 14, 22, '#fffbe9');
    return x + w + 3;
  }, 980);
  if (!desk) return;
  k.rect(-10, 548, 1300, 190, k.lin(0, 548, 0, 720, '#7a5231', '#543519'));
  k.rect(-10, 534, 1300, 20, '#a4713f');
  k.rect(-10, 552, 1300, 4, '#3a2411');
  for (const x of [170, 1000]) {
    k.rr(x, 585, 190, 110, 6, '#6a4526', { stroke: '#3a2411', width: 3 });
    k.rr(x + 75, 630, 40, 9, 4, '#d8b04a');
  }
}

// ---------- benchmaxx ----------
function hype(k, { base = '#090b07', tone = '#14180e', tone2 = '#1f2615', acid = '#c4ff0e', speed = 1 } = {}) {
  k.bg(base);
  const step = 230, off = (k.t * 190 * speed) % step;
  for (let i = -3; i < 9; i++) {
    const x = i * step + off, w = 60 + 70 * k.rnd(i - Math.floor((k.t * 190 * speed) / step) + 90, 1);
    k.poly([[x, 740], [x + 300, -20], [x + 300 + w, -20], [x + w, 740]], i % 2 ? tone : tone2);
  }
  for (const [x, w, v] of [[-40, 16, 1], [1130, 34, 0.6], [1184, 10, 0.6]]) {
    k.poly([[x + 20 * k.wave(0.5, v), 740], [x + 300, -20], [x + 300 + w, -20], [x + w, 740]], acid, { alpha: 0.8 });
  }
}
function corridor(k) {
  k.bg('#d9d6cb');
  k.rect(-40, 560, 1360, 200, '#a9a698');
  k.rect(-40, 548, 1360, 14, '#8f8c7e');
  k.rect(0, 0, 1280, 58, '#c9c6ba');
  k.rr(420, 26, 440, 18, 6, '#f7f6ef');
  k.rr(618, 112, 374, 520, 6, '#6e7268');
  k.rect(636, 130, 338, 490, k.lin(636, 130, 974, 620, '#c4d3d2', '#8fa3a4', '#a9babb'));
  k.poly([[690, 130], [770, 130], [650, 420], [636, 420], [636, 290]], '#ffffff40');
  k.rr(916, 330, 20, 150, 10, '#3c4038');
  k.rr(913, 326, 26, 18, 6, '#2a2d27');
  k.rr(913, 466, 26, 18, 6, '#2a2d27');
}

// ---------- beta-air ----------
function bank(k, y, color, { off = 0, r = 90, seed = 0 } = {}) {
  const step = r * 1.25, n = Math.ceil(1500 / step) + 2, o = ((off % (step * 8)) + step * 8) % (step * 8);
  k.ctx.beginPath();
  for (let i = -9; i < n; i++) {
    const j = ((i % 8) + 8) % 8, q = r * (0.75 + k.rnd(j, seed) * 0.6), x = i * step + o, cy = y + k.rnd(j, seed + 1) * r * 0.35;
    k.ctx.moveTo(x + q, cy);
    k.ctx.arc(x, cy, q, 0, 7);
  }
  k.ctx.rect(-80, y + r * 0.2, 1440, 800);
  k.ink(color);
}
function posterSky(k, { sunX = 890, sunY = 430, drift = 1 } = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#4f9fae', '#8fcbd0', '#c9e4dc'));
  k.rays(sunX, sunY + 40, '#fbf0d833', { count: 18, speed: 0.006, r: 1300 });
  k.circle(sunX, sunY, 236, '#eeb244');
  bank(k, 500, '#c9e4dc', { off: -k.t * 22 * drift, r: 74, seed: 3 });
  bank(k, 580, '#fffaf0', { off: -k.t * 52 * drift, r: 88, seed: 6 });
  bank(k, 676, '#fbf0d8', { off: -k.t * 120 * drift, r: 104, seed: 1 });
}

// ---------- cash-4-compute ----------
function marquee(k, { bulbs = true } = {}) {
  k.bg(k.rad(640, 360, 900, [0, '#a80d22'], [0.45, '#26060a'], [1, '#0d0707']));
  k.rays(640, 360, '#ff2a3f', { count: 18, speed: 0.05, alpha: 0.3 });
  if (!bulbs) return;
  let n = 0;
  const put = (x, y, i) => {
    const on = (i + Math.floor(k.t * 6)) % 3 === 0;
    k.circle(x, y, 8.5, '#5a3204');
    k.circle(x, y, 7, on ? '#fffbe0' : '#e79a18');
  };
  k.line([[13, 13], [1267, 13], [1267, 707], [13, 707], [13, 13]], '#7a0b18', 22, { join: 'miter' });
  for (let x = 13; x < 1267; x += 44) put(x, 13, n++);
  for (let y = 13; y < 707; y += 43.4) put(1267, y, n++);
  for (let x = 1267; x > 13; x -= 44) put(x, 707, n++);
  for (let y = 707; y > 13; y -= 43.4) put(13, y, n++);
}

// ---------- cloud-ten ----------
function quiltSky(k, { dim = 0, clouds = true } = {}) {
  const c = k.ctx, W = 172, H = 132;
  k.bg(k.lin(0, 0, 0, 720, '#4a4490', '#7f78c6', '#b3abe4'));
  for (let j = -1; j < 14; j++) {
    for (let i = -1; i < 10; i++) {
      const x = -W + i * W + (j % 2 ? W / 2 : 0), y = -H + (j * H) / 2, v = 0.5 + 0.5 * Math.sin(i * 2.1 + j * 1.7);
      c.beginPath();
      c.moveTo(x, y - H / 2);
      c.quadraticCurveTo(x + W * 0.2, y - H * 0.12, x + W / 2, y);
      c.quadraticCurveTo(x + W * 0.2, y + H * 0.12, x, y + H / 2);
      c.quadraticCurveTo(x - W * 0.2, y + H * 0.12, x - W / 2, y);
      c.quadraticCurveTo(x - W * 0.2, y - H * 0.12, x, y - H / 2);
      c.closePath();
      k.ink(k.rad(x - 22, y - 20, 96, [0, `rgba(255,255,255,${0.17 + 0.05 * v})`], [0.6, 'rgba(255,255,255,.02)'], [1, 'rgba(36,28,96,.20)']));
    }
  }
  for (let j = -1; j < 14; j++) {
    for (let i = -1; i < 10; i++) {
      const x = -W + i * W + (j % 2 ? 0 : W / 2), y = -H + (j * H) / 2;
      k.circle(x, y, 5, k.rad(x - 2, y - 2, 7.5, '#fffdf0', '#ffe8a0', '#c9a65a'));
      if ((i * 7 + j * 3) % 9 === 0) k.star(x, y, 15 * (0.6 + 0.4 * Math.sin(k.t * 2 + i * 3 + j * 5)), '#fff6cf', { points: 4, inner: 0.16, alpha: 0.8 });
    }
  }
  if (clouds) {
    for (const [y, seed, cols] of [[640, 3, ['#ffffff', '#cfc9f2', '#8d86d0']], [710, 8, ['#ffffff', '#e8e4fb', '#aaa3e0']]]) {
      for (let i = 0; i < 12; i++) {
        const x = i * 140 - 100, r = 74 + k.rnd(i, seed) * 60;
        k.circle(x, y + k.rnd(i, seed + 1) * 26, r, k.rad(x - r * 0.3, y - r * 0.45, r * 1.5, ...cols));
      }
    }
  }
  if (dim) k.bg(`rgba(30,24,78,${dim})`);
}

// ---------- context-crunch ----------
function cerealDots(k, x, y, w, h, color, { gap = 26, r = 10 } = {}) {
  k.layer({ clip: [x, y, w, h] }, () => {
    for (let j = 0; j * gap * 0.87 <= h; j++) {
      const v = k.mix(0, 0.75, (j * gap * 0.87) / h);
      if (v > 0.06) for (let i = 0; i * gap <= w + gap; i++) k.circle(x + i * gap + ((j % 2) * gap) / 2, y + j * gap * 0.87, r * v, color);
    }
  });
}
function breakfast(k, { table = true, a = '#f9b9c6', b = '#fcd0d6', dot = '#ee7f9b' } = {}) {
  k.bg(a);
  k.rays(640, 360, b, { count: 16, speed: 0.012, r: 1300 });
  cerealDots(k, -20, 330, 1320, 400, dot);
  if (!table) return;
  const y = 590;
  k.layer({ clip: [-80, y, 1440, 300] }, () => {
    k.rect(-80, y, 1440, 240, '#fff4dc');
    for (let i = -9; i < 10; i++) {
      k.poly([[640 + i * 110, y], [640 + i * 110 + 55, y], [640 + (i * 110 + 55) * 2.1, y + 220], [640 + i * 110 * 2.1, y + 220]], '#f47a2c', { alpha: 0.9 });
    }
    for (let j = 0; j < 3; j++) k.rect(-80, y + [18, 58, 112][j], 1440, [16, 26, 34][j], '#ffc845', { alpha: 0.75 });
  });
  k.line([[-80, y], [1360, y]], '#2a1720', 8);
}

// ---------- crumb, dash-off, wrapper ----------
function creamStudio(k, { glow = 0.5 } = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#fbf3e4', [0.78, '#f5ead6'], [0.86, '#ead9ba'], [1, '#f3e5cb']));
  k.bg(k.rad(760, 300, 620, '#fffdf5ee', '#fffdf500'));
  if (glow > 0) {
    k.rays(640, 300, '#ffe6a0', { count: 18, speed: 0.012, r: 1100, alpha: 0.42 * glow });
    k.bg(k.rad(640, 280, 480, '#fff8dcff', '#fff8dc00'));
  }
}
function popWall(k, { a = '#0b3fd6', b = '#1f63ff', x = 640, y = 360 } = {}) {
  k.bg(a);
  k.rays(x, y, b, { count: 18, speed: 0.02, r: 1300 });
  k.halftone('#ffffff14', { gap: 28, r: 9, angle: 1.2 });
}
function mintStudio(k, { wind = true } = {}) {
  k.bg(k.lin(0, 0, 900, 720, '#ffffff', '#c9f7ee', '#5ef0d0'));
  k.bg(k.rad(640, 330, 560, '#ffffffdd', '#ffffff00'));
  if (!wind) return;
  for (let i = 0; i < 9; i++) {
    const y = 40 + k.rnd(i, 1) * 640, u = (k.rnd(i, 2) + (k.t * 900 * (0.5 + k.rnd(i, 3))) / 2200) % 1, x = u * 2000 - 500, len = 180 + k.rnd(i, 4) * 260;
    k.line([[x, y], [x + len, y]], '#ffffff', 2 + k.rnd(i, 5) * 3, { alpha: 0.8 });
  }
}

// ---------- fort-nox ----------
const INK = '#2a1710', PARCH = '#ecd8a9', STONE = '#e9dcc6', GOLD = '#e2ab35';
const O = { stroke: INK, width: 3.5 };
const curve = (k, fn, fill, o = O) => {
  k.ctx.beginPath();
  fn(k.ctx);
  k.ink(fill, o);
};
function merlons(k, x, y, w, n, fill) {
  const q = w / (n * 2 - 1), c = k.ctx;
  c.beginPath();
  c.moveTo(x, y + 26);
  for (let i = 0; i < n; i++) {
    c.lineTo(x + i * 2 * q, y);
    c.lineTo(x + (i * 2 + 1) * q, y);
    c.lineTo(x + (i * 2 + 1) * q, y + 26);
    if (i < n - 1) c.lineTo(x + (i * 2 + 2) * q, y + 26);
  }
  c.lineTo(x + w, y + 44);
  c.lineTo(x, y + 44);
  c.closePath();
  k.ink(fill, O);
}
function bricks(k, x, y, w, h, seed) {
  k.layer({ clip: [x, y, w, h] }, () => {
    for (let i = 0; i < (w * h) / 2100; i++) {
      const X = x + Math.floor((k.rnd(i, seed) * w) / 30) * 30, Y = y + 8 + Math.floor((k.rnd(i, seed + 1) * h) / 20) * 20;
      k.rr(X, Y, 24, 12, 2, null, { stroke: '#a5885a', width: 2, alpha: 0.7 });
    }
  });
}
function cone(k, x, y, w, h, col) {
  curve(k, (c) => {
    c.moveTo(x - w / 2, y);
    c.quadraticCurveTo(x - w * 0.12, y - h * 0.5, x, y - h);
    c.quadraticCurveTo(x + w * 0.12, y - h * 0.5, x + w / 2, y);
    c.quadraticCurveTo(x, y + 12, x - w / 2, y);
  }, col);
  k.line([[x, y - h], [x, y - h - 34]], INK, 4);
  k.poly([[x, y - h - 34], [x + 34, y - h - 26 + 5 * k.wave(1.2)], [x, y - h - 14]], '#cf3b22', { stroke: INK, width: 3 });
}
function manuscript(k, { painted = true } = {}) {
  k.bg(k.lin(0, 0, 1280, 720, '#f0dfb4', PARCH, '#e2c78d'));
  for (let i = 0; i < 26; i++) {
    const x = k.rnd(i) * 1280, y = k.rnd(i, 1) * 720, r = 20 + 60 * k.rnd(i, 2);
    k.circle(x, y, r, k.rad(x, y, r, '#b98a4a22', '#b98a4a00'));
  }
  for (let i = 0; i < 150; i++) k.circle(k.rnd(i, 5) * 1280, k.rnd(i, 6) * 720, 0.8 + 1.4 * k.rnd(i, 7), '#8a5a2a55');
  if (!painted) return;
  k.rect(92, 60, 1096, 582, '#1f3f9c');
  for (let j = 0; j < 11; j++) for (let i = 0; i < 19; i++) {
    const x = 110 + i * 58 + (j % 2 ? 29 : 0), y = 70 + j * 56;
    if (x > 1170) continue;
    k.poly([[x, y - 20], [x + 20, y], [x, y + 20], [x - 20, y]], '#2a4fb4');
    k.circle(x, y, 4, '#f7d774');
  }
  k.rr(85, 53, 1110, 596, 3, null, { stroke: INK, width: 19 });
  k.rr(85, 53, 1110, 596, 3, null, { stroke: GOLD, width: 13 });
}
function castle(k, { night = false, snow = false } = {}) {
  k.bg(night ? k.lin(0, 0, 0, 600, '#0c1540', '#2a3f7a') : k.lin(0, 0, 0, 600, '#1f3f9c', '#5c86cf'));
  for (let i = 0; i < 40; i++) k.star(k.rnd(i, 30) * 1280, k.rnd(i, 31) * 300, 5, '#f7d774', { points: 6, inner: 0.4 });
  const GX = 640;
  k.rect(834, 238, 56, 200, STONE, O);
  cone(k, 862, 240, 82, 92, '#cf3b22');
  k.rect(280, 372, 720, 240, STONE, O);
  bricks(k, 280, 410, 720, 190, 3);
  merlons(k, 280, 352, 720, 12, STONE);
  for (const x of [220, 932]) {
    k.rect(x, 222, 128, 390, '#f1e6d3', O);
    bricks(k, x, 230, 128, 360, 7);
    cone(k, x + 64, 224, 160, 132, '#1f3f9c');
    k.rr(x + 50, 262, 28, 52, [14, 14, 0, 0], night ? '#ffd978' : '#152a6b', O);
  }
  k.rect(GX - 104, 280, 208, 330, '#f1e6d3', O);
  bricks(k, GX - 104, 300, 208, 130, 9);
  merlons(k, GX - 116, 252, 232, 5, '#f1e6d3');
  k.rr(GX - 70, 424, 140, 186, [70, 70, 0, 0], '#cdb892', O);
  k.rr(GX - 56, 438, 112, 172, [56, 56, 0, 0], '#152a6b', O);
  k.layer({ clip: (c) => c.roundRect(GX - 56, 438, 112, 172, [56, 56, 0, 0]) }, () => {
    for (let i = 0; i < 5; i++) k.line([[GX - 44 + i * 22, 430], [GX - 44 + i * 22, 610]], GOLD, 6);
    for (let i = 0; i < 7; i++) k.line([[GX - 60, 456 + i * 28], [GX + 60, 456 + i * 28]], GOLD, 6);
  });
  curve(k, (c) => {
    c.moveTo(-40, 602);
    for (let i = 0; i <= 26; i++) c.quadraticCurveTo(-40 + i * 54 - 27, 584, -40 + i * 54, 600);
    c.lineTo(1340, 760);
    c.lineTo(-40, 760);
    c.closePath();
  }, snow ? '#e8eef0' : '#3f7a45');
}

// ---------- hallucinex ----------
function blobPath(k, cx, cy, rx, ry, seed, wob = 0.06, n = 22) {
  const c = k.ctx;
  const pt = (i) => {
    const j = ((i % n) + n) % n, a = (j / n) * TAU, q = 1 + (k.rnd(j, seed) - 0.5) * 2 * wob;
    return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q];
  };
  for (let i = 0; i <= n; i++) {
    const [x, y] = pt(i), [x2, y2] = pt(i + 1);
    if (i) c.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2);
    else c.moveTo((x + x2) / 2, (y + y2) / 2);
  }
  c.closePath();
}
function wash(k, cx, cy, rx, ry, color, seed = 1, { alpha = 0.4, wob = 0.08, edge = 0.3 } = {}) {
  for (let i = 0; i < 3; i++) {
    k.ctx.beginPath();
    blobPath(k, cx, cy, rx * (1 - i * 0.05), ry * (1 - i * 0.05), seed + i * 7, wob);
    k.ink(color, { alpha, ...(i === 0 && edge ? { stroke: color, width: 2.5 } : {}) });
  }
}
function hill(k, y, amp, color, shift, seed, low = '#ffffff') {
  const c = k.ctx, f = (x) => y + Math.sin((x + shift) / 310 + seed) * amp + Math.sin((x + shift) / 127 + seed * 2) * amp * 0.28;
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    c.moveTo(-90, 820);
    for (let x = -90; x <= 1370; x += 20) c.lineTo(x, f(x) + j * 9);
    c.lineTo(1370, 820);
    c.closePath();
    k.ink(j ? k.lin(0, y - amp, 0, y + 260, color, low) : color, { alpha: j ? 0.8 : 0.55 });
  }
}
function flowers(k, y, spread, shift, size, n, seed) {
  const cols = ['#f49ab0', '#ffffff', '#f7c65b', '#b7a0e0', '#ef8a72'];
  for (let i = 0; i < n; i++) {
    const x = ((((k.rnd(i, seed) * 1500 - shift) % 1500) + 1500) % 1500) - 110, yy = y + k.rnd(i, seed + 1) * spread;
    const s = size * (0.7 + k.rnd(i, seed + 2) * 0.6), sw = 6 * k.wave(0.35, i * 0.13);
    k.line([[x, yy], [x + sw * 0.4, yy - s * 1.4], [x + sw, yy - s * 2.6]], '#6fa07a', Math.max(1.5, s * 0.14));
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU + i;
      k.circle(x + sw + Math.cos(a) * s * 0.42, yy - s * 2.6 + Math.sin(a) * s * 0.42, s * 0.36, cols[i % 5], { alpha: 0.85 });
    }
    k.circle(x + sw, yy - s * 2.6, s * 0.26, cols[i % 5] === '#f7c65b' ? '#d98a3a' : '#f7c65b');
  }
}
function meadow(k, { scroll = 0 } = {}) {
  const walk = k.t * scroll;
  k.bg(k.lin(0, 0, 0, 560, '#bfe0f0', '#fbe7dd', '#fff4d8'));
  for (let i = 0; i < 7; i++) wash(k, ((i * 233 + k.t * 7) % 1600) - 160, 70 + k.rnd(i, 8) * 190, 120 + k.rnd(i, 9) * 90, 20 + k.rnd(i, 10) * 20, '#ffffff', i * 3, { alpha: 0.2, edge: 0 });
  for (let i = 4; i > 0; i--) wash(k, 640, 330, 70 * (1 + i * 0.42), 70 * (1 + i * 0.42), '#ffd9a0', i, { alpha: 0.09, wob: 0.03, edge: 0 });
  wash(k, 640, 330, 70, 70, '#ffc27a', 9, { alpha: 0.55, wob: 0.025 });
  hill(k, 430, 34, '#cfe2dc', walk * 0.18, 2);
  hill(k, 492, 28, '#bcdcc0', walk * 0.4, 5);
  for (let i = 0; i < 5; i++) {
    const x = ((((i * 330 - walk * 0.4) % 1650) + 1650) % 1650) - 150;
    k.rect(x - 4, 455, 8, 60, '#a58d78');
    wash(k, x, 428, 46, 52, '#8fc4a0', i + 3, { alpha: 0.45 });
  }
  hill(k, 556, 14, '#a5d3a8', walk, 4, '#dff0cf');
  flowers(k, 600, 45, walk, 11, 34, 21);
}
function rainyRoom(k) {
  k.bg('#fffaf1');
  k.layer({ clip: () => blobPath(k, 640, 300, 690, 335, 77, 0.035, 30) }, () => {
    k.bg(k.lin(0, 0, 0, 600, '#b9c7d6', '#d5dbe2'));
    for (let i = 0; i < 9; i++) wash(k, 90 + i * 145, 120 + k.rnd(i, 1) * 330, 150, 110, i % 2 ? '#a5b6c9' : '#e2e2e4', i, { alpha: 0.16, edge: 0 });
    k.rr(486, 84, 300, 330, 6, '#f3f1ec', { stroke: '#8b9bad', width: 3 });
    k.layer({ clip: [502, 100, 268, 298] }, () => {
      k.rect(502, 100, 268, 298, k.lin(0, 100, 0, 398, '#8fa5bd', '#c3ced9'));
      wash(k, 560, 400, 130, 60, '#7f98a0', 4, { alpha: 0.4, edge: 0 });
      wash(k, 720, 410, 120, 80, '#8aa2a5', 5, { alpha: 0.4, edge: 0 });
      for (let i = 0; i < 34; i++) {
        const y = 100 + ((k.rnd(i, 1) * 330 + k.t * (150 + k.rnd(i, 2) * 90)) % 330), x = 502 + k.rnd(i, 3) * 268;
        k.line([[x, y], [x - 3, y + 15]], '#ffffff90', 2);
      }
    });
    k.rect(631, 100, 10, 298, '#f3f1ec');
    k.rect(502, 240, 268, 10, '#f3f1ec');
    k.poly([[140, 210], [220, 210], [246, 286], [114, 286]], '#ecc894', { stroke: '#b99566', width: 2.5 });
    k.rect(176, 286, 8, 320, '#a58d78');
    k.rect(-50, 556, 1400, 120, k.lin(0, 556, 0, 640, '#b8977c', '#d3b79d'));
    k.line([[-50, 556], [1340, 556]], '#8f735d', 3);
  });
}

// ---------- my-first-startup ----------
const TOY = { red: ['#ff3d3d', '#c91c40', '#ff9a86'], yellow: ['#ffd21f', '#f09a00', '#fff3a0'], green: ['#2fcb52', '#128a45', '#a4f59a'], orange: ['#ff8a1f', '#d65300', '#ffcb85'], blue: ['#1f8fff', '#1059c9', '#8fd0ff'] };
const NAVY = '#1d1650';
function toyCloud(k, x, y, s) {
  k.layer({ x, y, scale: s }, () => {
    const b = [[-70, 0, 38], [-26, -28, 50], [34, -20, 44], [74, 4, 32]];
    for (const [a, c, r] of b) k.circle(a, c, r + 6, NAVY);
    k.rr(-112, -8, 222, 50, 25, NAVY);
    k.rr(-106, -6, 210, 42, 21, '#c4e4ff');
    for (const [a, c, r] of b) k.circle(a, c, r, '#c4e4ff');
    for (const [a, c, r] of b) k.circle(a - 3, c - 6, r - 6, '#ffffff');
    k.rr(-98, -10, 190, 34, 17, '#ffffff');
  });
}
function playset(k, { sky = ['#46c3ff', '#62cdff'], floor = 'green' } = {}) {
  const y = 590, c = TOY[floor];
  k.bg(sky[0]);
  k.rays(640, 430, sky[1], { count: 12, speed: 0.05 });
  [[60, 330, 0.9, 9], [1225, 300, 1, -9], [930, 390, 0.5, 12], [330, 400, 0.5, -12]].forEach(([x, cy, s, v], i) => toyCloud(k, x + v * k.t, cy + Math.sin(k.t * 3 + i) * 6, s));
  for (let x = -30; x < 1340; x += 74) {
    k.ctx.beginPath();
    k.ctx.arc(x, y + 2, 21, Math.PI, 0);
    k.ctx.closePath();
    k.ink(c[0], { stroke: NAVY, width: 6 });
    k.ellipse(x - 7, y - 9, 5, 3, c[2]);
  }
  k.rect(-80, y, 1440, 220, c[0], { stroke: NAVY, width: 6 });
  k.rect(-80, y + 6, 1440, 12, c[2]);
  k.rect(-80, y + 72, 1440, 80, c[1]);
}

// ---------- nobody ----------
function ridge(k, y, h, off, seed, fill) {
  const c = k.ctx;
  c.beginPath();
  c.moveTo(-90, 740);
  for (let x = -90; x <= 1370; x += 10) {
    const q = (x + off) * 0.001;
    c.lineTo(x, y - h * (0.5 + 0.5 * Math.sin(q * 3.1 + seed)) * (0.55 + 0.45 * Math.sin(q * 7.7 + seed * 2.3)) - h * 0.16 * Math.abs(Math.sin(q * 31 + seed)));
  }
  c.lineTo(1370, 740);
  c.closePath();
  k.ink(fill);
}
function coast(k, { dawn = false, speed = 1 } = {}) {
  const t = k.t;
  k.bg(dawn
    ? k.lin(0, 0, 0, 430, [0, '#27366b'], [0.45, '#7a6fae'], [0.78, '#e79d9c'], [1, '#ffd9b4'])
    : k.lin(0, 0, 0, 430, [0, '#0a1230'], [0.42, '#26386d'], [0.74, '#6f5b9d'], [0.93, '#c57f9b'], [1, '#f0a893']));
  if (!dawn) for (let i = 0; i < 46; i++) k.circle(k.rnd(i) * 1280, k.rnd(i, 1) * 210, 0.6 + k.rnd(i, 2), '#fff', { alpha: 0.25 + 0.35 * k.rnd(i, 3) });
  const sx = dawn ? 980 : 1060;
  k.circle(sx, 408, 330, k.rad(sx, 408, 330, dawn ? '#fff0cfcc' : '#ffb39a88', '#ffb39a00'));
  k.rect(-80, 408, 1440, 130, dawn ? k.lin(0, 408, 0, 520, '#f3b9a4', '#5d6597') : k.lin(0, 408, 0, 520, '#b9809f', '#1d2a55'));
  for (let i = 0; i < 34; i++) {
    const y = 412 + (i / 34) ** 1.6 * 92, w = 30 + k.rnd(i) * 150, x = sx + (k.rnd(i, 1) - 0.5) * (260 + i * 34) + Math.sin(t * 1.4 + i) * 10;
    k.rect(x - w / 2, y, w, 1.4 + i * 0.05, '#ffe3d0', { alpha: 0.18 + 0.4 * Math.abs(Math.sin(t * 1.7 + i * 2.1)) });
  }
  ridge(k, 424, 92, t * 26 * speed, 1.2, k.lin(0, 330, 0, 430, dawn ? '#8c7fb0' : '#4d4a86', dawn ? '#d39aa9' : '#7f628f'));
  ridge(k, 462, 150, t * 110 * speed + 400, 3.4, k.lin(0, 330, 0, 500, dawn ? '#4c4d86' : '#202b59', dawn ? '#77689a' : '#3d3a6e'));
  k.rect(-80, 500, 1440, 300, k.lin(0, 500, 0, 720, dawn ? '#544f7a' : '#1c2548', dawn ? '#1d2145' : '#070b1a'));
  k.rect(-80, 500, 1440, 2, dawn ? '#ffd2b8' : '#9d86bd', { alpha: 0.7 });
  for (let i = 0; i < 26; i++) {
    const w = 180 + k.rnd(i, 4) * 420, x = (((k.rnd(i, 5) * 1900 - t * 1500 * speed * (0.7 + i / 60)) % 1900) + 1900) % 1900 - 420;
    k.rect(x, 512 + i * 8, w, 1.6, dawn ? '#ffcdb6' : '#8d8ccb', { alpha: 0.1 + 0.12 * k.rnd(i, 6) });
  }
  const off = (t * 1250 * speed) % 170;
  for (let x = -170; x < 1500; x += 170) {
    const px = x - off + 170;
    k.rect(px - 13, 474, 26, 44, k.lin(px - 13, 0, px + 13, 0, '#0b112600', '#0b1126dd', '#0b112600'));
  }
  k.rr(-90, 468, 1460, 16, 3, k.lin(0, 468, 0, 484, [0, dawn ? '#ffe0cd' : '#a9a0d8'], [0.35, '#4a5488'], [0.6, '#1a2146'], [1, '#454f83']));
}

// ---------- please-cover ----------
function sheet(k, y, color, { amp = 26, len = 560, ph = 0, shade = '#0a142b66' } = {}) {
  k.layer({ shadow: [0, -7, 13, shade] }, () => {
    const c = k.ctx;
    c.beginPath();
    c.moveTo(-60, 900);
    for (let x = -60; x <= 1340; x += 20) c.lineTo(x, y + amp * Math.sin((x / len) * 6.283 + ph) + amp * 0.35 * Math.sin((x / len) * 14.3 + ph * 2));
    c.lineTo(1340, 900);
    c.closePath();
    k.ink(color);
  });
}
function paperHills(k) {
  k.bg('#fbf3e2');
  k.layer({ shadow: [0, 5, 16, '#0a142b40'] }, () => {
    k.circle(960, 320, 238, '#f7dcc0');
    k.circle(960, 320, 190, '#f3c3a4');
  });
  [['#eedcbd', 452, 1.2, 640], ['#9fb4cc', 548, 2.9, 520], ['#3f6096', 640, 4.4, 700]].forEach(([c, y, ph, len], i) =>
    sheet(k, y + 4 * k.wave(0.18, i * 0.3), c, { ph: ph + k.t * 0.05, len, shade: '#0a142b3d' }));
}
function paperKitchen(k) {
  const paper = (o, fn) => k.layer({ shadow: [2, 7, 9, '#0a142b80'], ...o }, fn);
  k.bg('#24406f');
  for (let i = 0; i < 150; i++) {
    const x = k.rnd(i) * 1280, y = k.rnd(i, 1) * 720, a = k.rnd(i, 2) * 6.3;
    k.line([[x, y], [x + 9 * Math.cos(a), y + 9 * Math.sin(a)]], '#ffffff12', 1);
  }
  paper({}, () => {
    k.rr(290, 84, 256, 290, 20, '#9fb4cc');
    k.rr(306, 100, 224, 258, 10, '#182b52');
  });
  k.layer({ clip: [306, 100, 224, 258, 10] }, () => {
    paper({}, () => k.circle(480, 152, 27, '#fbf3e2'));
    [[338, 130], [372, 176], [436, 122], [330, 226], [505, 230]].forEach(([x, y], i) => k.star(x, y, 5 + 1.5 * k.wave(0.5, i * 0.3), '#fbf3e2', { points: 4, inner: 0.3 }));
    sheet(k, 308, '#0f1d3a', { amp: 12, len: 190 });
  });
  paper({ x: 150, y: 650 }, () => {
    k.rr(-92, -500, 184, 500, 22, '#9fb4cc');
    k.rr(-82, -490, 164, 166, 14, '#b6c7da');
    k.rr(-82, -314, 164, 300, 14, '#b6c7da');
    k.rr(56, -452, 11, 84, 5, '#182b52');
    k.rr(56, -290, 11, 120, 5, '#182b52');
    k.rr(-60, -270, 52, 62, 3, '#fbf3e2');
    k.rr(-52, -250, 36, 5, 2, '#dd4335');
  });
  paper({}, () => {
    k.rect(560, 520, 780, 34, '#eedcbd');
    k.rect(580, 554, 760, 200, '#182b52');
    for (let i = 0; i < 4; i++) k.rr(606 + i * 180, 580, 156, 150, 8, '#3f6096');
  });
  paper({}, () => {
    k.rr(930, 400, 230, 120, 16, '#3f6096');
    k.rr(950, 420, 140, 80, 8, '#0f1d3a');
    k.rr(770, 438, 90, 82, [36, 36, 10, 10], '#fbf3e2');
  });
}

// ---------- prompt-and-sons ----------
function tvStage(k) {
  k.bg(k.rad(640, 330, 820, '#4a86ff', '#1238c8', '#071654'));
  k.rays(640, 330, '#ffffff', { count: 18, speed: 0.035, alpha: 0.16 });
  k.rect(-80, 560, 1440, 240, k.lin(0, 560, 0, 720, '#c9ced8', '#6d7689'));
  for (let i = 0; i < 24; i++) {
    k.poly([[640 + (i - 12) * 60, 560], [640 + (i - 11) * 60, 560], [640 + (i - 11) * 150, 720], [640 + (i - 12) * 150, 720]], i % 2 ? '#ffffff' : '#e0141e', { alpha: 0.75 });
  }
}
function portraitCurtain(k, { frames = true } = {}) {
  k.bg('#7a0712');
  for (let i = 0; i < 22; i++) k.rect(i * 62 - 20, -10, 62, 740, k.lin(i * 62 - 20, 0, i * 62 + 42, 0, '#5a030c', '#c41422', '#5a030c'));
  if (!frames) return;
  ['#7fa8ff', '#ffd24a', '#a8e88a'].forEach((c, i) => {
    const x = 270 + i * 370, y = 350;
    k.line([[x, y - 490], [x - 60, y - 170]], '#d8b050', 4);
    k.line([[x, y - 490], [x + 60, y - 170]], '#d8b050', 4);
    k.ellipse(x + 8, y + 12, 146, 178, '#00000077');
    k.ellipse(x, y, 146, 178, k.lin(x - 146, y - 178, x + 146, y + 178, '#fff3a8', '#c58a10', '#ffe88a', '#8a5a06', '#ffdf6b'), { stroke: '#4a2c00', width: 4 });
    k.ellipse(x, y, 122, 154, k.rad(x, y - 20, 170, '#ffffff', c, '#2a2a3a'), { stroke: '#6b4400', width: 5 });
  });
}

// ---------- real-human ----------
const glow = (k, x, y, r, c, a) => k.circle(x, y, r, k.rad(x, y, r, c + 'cc', c + '00'), { alpha: a });
function neonCity(k, { dx = 0, hor = 560, moon = true } = {}) {
  k.bg(k.lin(0, 0, 0, hor, [0, '#0a0628'], [0.5, '#2a0f5c'], [0.82, '#8a1f80'], [1, '#ff4f93']));
  for (let i = 0; i < 60; i++) k.circle(k.rnd(i, 1) * 1280, k.rnd(i, 2) * 330, 0.8 + k.rnd(i, 3) * 1.4, '#ffffff', { alpha: 0.25 + 0.4 * Math.abs(k.wave(0.2, k.rnd(i))) });
  if (moon) {
    const [mx, my, mr] = [930, 190, 78];
    glow(k, mx, my, 230, '#ff7ac0', 0.4);
    k.circle(mx, my, mr, k.lin(mx - mr, my - mr, mx + mr, my + mr, '#fff4e2', '#ff9ccb'));
    [[-0.35, -0.3, 0.2], [0.3, 0.1, 0.27], [-0.15, 0.45, 0.15], [0.42, -0.45, 0.11]].forEach(([a, b, q]) => k.circle(mx + a * mr, my + b * mr, q * mr, '#e9729f', { alpha: 0.28 }));
  }
  [[0.35, '#4a1a78', 300, 0.35, 64], [0.7, '#220d4e', 360, 0.5, 84], [1.2, '#0d0726', 250, 0.75, 112]].forEach(([par, col, tall, lit, step], l) => {
    if (l) k.rect(-80, hor - 60 + l * 40, 1440, 400, ['', '#1c0a42', '#150a36'][l]);
    for (let i = -2; i < 24; i++) {
      const w = step * (0.75 + 0.5 * k.rnd(i + 9, l + 3)), h = tall * (0.3 + 0.7 * k.rnd(i + 9, l + 6));
      const x = ((((i * step + dx * par) % (step * 24)) + step * 24) % (step * 24)) - step * 2;
      k.rect(x, hor - h + l * 46, w, h + 300, col);
      if (k.rnd(i + 9, l + 9) > 0.7) k.rect(x + w * 0.48, hor - h + l * 46 - 34, 3, 34, col);
      if (l) for (let r = 0; r < Math.floor((h - 20) / 19); r++) for (let q = 0; q < Math.floor((w - 14) / 15); q++) {
        const n = k.rnd(r * 13 + q * 7 + i * 31, l + 12);
        if (n > lit) k.rect(x + 9 + q * 15, hor - h + l * 46 + 14 + r * 19, 7, 10, n > 0.93 ? '#ff7ab8' : n > 0.86 ? '#5ccfff' : '#ffd9a0', { alpha: 0.35 + (0.6 * (n - lit)) / (1 - lit) });
      }
    }
  });
  k.rect(-80, hor - 120, 1440, 200, k.lin(0, hor - 120, 0, hor + 80, '#ff4f9300', '#ff4f9340'));
}
function neonLoft(k) {
  k.layer({ clip: [0, 0, 1280, 560] }, () => neonCity(k, { dx: -k.t * 5, hor: 540, moon: false }));
  k.rect(-80, 540, 1440, 260, k.lin(0, 540, 0, 720, '#1a0b3c', '#070314'));
  k.rect(-80, 534, 1440, 12, k.lin(0, 534, 0, 546, '#ff5aa8', '#3a1360'));
  for (let i = 0; i < 9; i++) k.line([[640 + (i - 4) * 150, 546], [640 + (i - 4) * 330, 740]], '#ff5aa8', 1.4, { alpha: 0.13 });
  k.rect(-20, -20, 44, 570, '#0b051e');
  k.rect(1256, -20, 60, 570, '#0b051e');
  k.rect(692, -20, 16, 560, '#0b051e');
  k.line([[709, -20], [709, 534]], '#ff5aa8', 1.5, { alpha: 0.6 });
  k.line([[25, -20], [25, 534]], '#27b4ff', 1.5, { alpha: 0.5 });
}

// ---------- select-all-squares ----------
function fogSignal(k, { lit = 0 } = {}) {
  k.bg(k.lin(0, 90, 0, 630, '#071314', '#17383a'));
  for (let i = 0; i < 9; i++) {
    const h = 90 + k.rnd(i, 8) * 190;
    k.rect(i * 150 - 40, 630 - h, 130, h + 160, '#0a1b1c');
  }
  k.layer({ x: 1010, y: 300, scale: 1.75 }, () => {
    k.rect(-7, 70, 14, 300, k.lin(-7, 0, 7, 0, '#8fa5a0', '#2a3a3a'), { stroke: '#081011', width: 2 });
    k.rr(-36, -74, 72, 150, 12, k.lin(-36, 0, 36, 0, '#2c4644', '#0d1a1b'), { stroke: '#050b0c', width: 4 });
    ['#e8372c', '#c99a3a', '#49b392'].forEach((c, i) => {
      const cy = -46 + i * 46;
      k.circle(0, cy, 17, '#081112', { stroke: '#050b0c', width: 3 });
      k.circle(0, cy, 15, i === lit ? c : '#1c2f2f');
      if (i === lit) k.circle(0, cy, 44, k.rad(0, cy, 44, c + '88', c + '00'));
    });
  });
  for (let i = 0; i < 4; i++) {
    const x = 200 + i * 330 + Math.sin(k.t * 0.3 + i) * 40;
    k.ellipse(x, 560, 360, 70, k.rad(x, 560, 360, '#5fa39a2a', '#5fa39a00'));
  }
}

// ---------- server-farm-estates ----------
const GREEN = '#1d4a39', MID = '#4d8460', CREAM = '#f6ead2', WALL = '#eadbbd', CLAY = '#c9633f', PEACH = '#e8a57e', DARK = '#0c211d';
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const blend = (a, b, u) => {
  const y = hex(b);
  return `#${hex(a).map((v, i) => Math.round(v + (y[i] - v) * u).toString(16).padStart(2, '0')).join('')}`;
};
function farmWall(k, q, n) {
  const top = 64;
  k.rect(-80, -80, 1440, 200, q('#bcd8cb'));
  for (let i = 0; i < 5; i++) {
    const x = i * 330;
    k.rr(x + 20, top - 34, 118, 60, 4, q('#b9a77f'));
    k.rr(x + 34, top - 48, 34, 30, 3, q('#a08e68'));
    k.rr(x + 84, top - 48, 34, 30, 3, q('#a08e68'));
  }
  k.rect(-80, top, 1440, 660, k.lin(0, top, 0, 600, q('#e2d0a9'), q(WALL)));
  k.rect(-80, top, 1440, 10, q('#c9b58a'));
  k.rect(-80, 206, 1440, 6, q('#cfbd94'));
  for (let x = 0; x < 1300; x += 36) k.rect(x, 212, 2, 400, q('#dccba5'));
  for (let i = 0; i < 10; i++) {
    const x = i * 144 + 72, y = 140, r = 52;
    k.circle(x, y, r + 7, q('#cbb88f'));
    k.circle(x, y, r, q('#2b4a40'));
    k.layer({ x, y, rot: k.t * 330 + i * 37 }, () => {
      for (let j = 0; j < 6; j++) {
        k.ctx.rotate(TAU / 6);
        k.ctx.beginPath();
        k.ctx.moveTo(0, 0);
        k.ctx.bezierCurveTo(r * 0.25, -r * 0.2, r * 0.55, -r * 0.95, r * 0.12, -r * 0.94);
        k.ctx.bezierCurveTo(-r * 0.3, -r * 0.9, -r * 0.2, -r * 0.3, 0, 0);
        k.ink(q('#6f8f7f'));
      }
    });
    for (const v of [0.38, 0.7]) k.circle(x, y, r * v, null, { stroke: q('#d9c9a3'), width: 2 });
    k.circle(x, y, r * 0.17, q('#d9c9a3'));
  }
  const tone = ['#7dffa8', '#7dffa8', '#ffb648', '#ff6a52', '#7fd4ff', '#7dffa8'];
  for (let i = 0; i < 58; i++) for (let r = 0; r < (n ? 17 : 1); r++) {
    const on = k.rnd(i, r + 3);
    if (r && on < 0.42) continue;
    const x = i * 23, y = 222 + r * 20, s = r ? 7.5 : 5;
    k.rr(x, y, s, s, 1.8, tone[Math.floor(k.rnd(i, r + 20) * 6)], { alpha: (r ? 1 : 0.55) * (0.55 + 0.45 * Math.sin(k.t * (2 + on * 4) + on * 60)) });
  }
}
function farmCottage(k, x, y, q, lit, s = 1) {
  const win = (wx, wy, w, h) => {
    k.rr(wx - 5, wy - 5, w + 10, h + 10, 3, q('#fffaf0'));
    k.rect(wx, wy, w, h, k.lin(wx, wy, wx + w, wy + h, blend(q('#5d8a7f'), '#ffd98a', lit), blend(q('#40695f'), '#ffbf5c', lit)));
    k.rect(wx + w / 2 - 2, wy, 4, h, q('#fffaf0'));
    k.rect(wx, wy + h * 0.45, w, 4, q('#fffaf0'));
    k.rr(wx - 9, wy + h + 5, w + 18, 8, 2, q(CLAY));
  };
  k.layer({ x, y, scale: s }, () => {
    k.ellipse(0, 4, 300, 16, '#17352a', { alpha: 0.22 });
    k.rr(120, -330, 38, 110, 3, q('#b5532f'));
    k.rect(-225, -178, 450, 178, q('#fbf3e2'));
    k.layer({ clip: (c) => { c.moveTo(-256, -168); c.lineTo(-196, -286); c.lineTo(196, -286); c.lineTo(256, -168); c.closePath(); } }, () => {
      k.rect(-262, -286, 524, 120, q(CLAY));
      for (let ry = -286, r = 0; ry < -166; ry += 15, r++) for (let rx = -262 - (r % 2) * 13; rx < 262; rx += 26) k.rr(rx + 1, ry, 24, 19, 8, q(['#c9633f', '#d1704b', '#bd5936'][Math.floor(k.rnd(Math.round((rx + 262) / 13), r) * 3)]));
    });
    k.poly([[-190, 0], [-190, -186], [-100, -296], [-10, -186], [-10, 0]], q('#fffaf0'));
    k.line([[-212, -168], [-100, -306], [12, -168]], q('#a84a2a'), 17, { join: 'miter' });
    k.circle(-100, -222, 17, q(GREEN));
    k.circle(-100, -222, 11, blend(q('#5d8a7f'), '#ffd98a', lit));
    win(-150, -150, 100, 78);
    win(18, -142, 58, 64);
    win(164, -142, 46, 64);
    k.rr(96, -120, 48, 120, [22], q(GREEN));
    k.circle(131, -54, 3.5, q('#f0c869'));
    [-180, -140, -60, -20, 40, 190, 216].forEach((a, i) => k.ellipse(a, -6, 27, 17, q(i % 2 ? MID : '#5f9670')));
  });
}
function farmSuburb(k, { night = false } = {}) {
  const q = (c) => (night ? blend(c, DARK, 0.84) : c);
  farmWall(k, q, night);
  for (let i = 0; i < 12; i++) k.ellipse(i * 120 + 30 * k.rnd(i, 1), 556, 92, 30 + 20 * k.rnd(i, 2), q(i % 2 ? '#7ea67b' : '#93b586'));
  k.rect(-80, 556, 1440, 260, k.lin(0, 556, 0, 720, q('#a5c08d'), q('#6d9b6a')));
  k.poly([[745, 566], [795, 566], [870, 740], [700, 740]], q('#ecd9b2'));
  farmCottage(k, 660, 566, q, night ? 1 : 0);
  for (const [x, y, s] of [[190, 590, 1], [1140, 600, 1.15]]) k.layer({ x, y, scale: s }, () => {
    k.rect(-8, -130, 16, 130, q('#8a5a3c'));
    for (const [a, b, r] of [[-40, -150, 48], [20, -175, 56], [50, -130, 40]]) k.circle(a + Math.sin(k.t * 3 + a) * 4, b, r, q(MID));
  });
}

// ---------- singularity-calendar ----------
const SNOW = '#f8f4ea', WOOD = '#7a4726', BARK = '#4a2814', XGOLD = '#f0b64a';
function festiveParlour(k) {
  const t = k.t, flick = 0.8 + 0.12 * Math.sin(t * 9) + 0.08 * Math.sin(t * 23);
  k.bg(k.lin(0, 0, 1280, 0, '#0f3327', '#14402f', '#1b5240'));
  for (let i = 0; i < 22; i++) k.rect(i * 60, 0, 26, 620, '#ffffff', { alpha: 0.022 });
  k.bg(k.rad(960, 330, 560, '#ffc76655', '#ffc76600'));
  k.rr(50, 54, 610, 540, 14, BARK);
  k.rr(58, 60, 594, 526, 10, k.lin(0, 60, 0, 586, '#a3683a', WOOD));
  k.layer({ clip: [76, 78, 558, 490, 6] }, () => {
    k.rect(76, 78, 558, 490, k.lin(0, 78, 0, 568, '#081a27', '#12394a', '#2d6470'));
    k.circle(520, 170, 30, '#fdf2cf', { alpha: 0.9 });
    [[110, 150], [250, 110], [470, 130], [590, 170]].forEach(([x, h]) => k.poly([[x - 62, 500], [x + 62, 500], [x, 500 - h]], '#0b2c33'));
    k.ellipse(340, 560, 420, 86, '#a9c6cc');
    for (let i = 0; i < 46; i++) {
      const z = 0.4 + 0.6 * k.rnd(i), Y = (k.rnd(i, 1) * 490 + t * 70 * z) % 490, X = (k.rnd(i, 2) * 558 + 18 * Math.sin(t * 0.9 + i) + 558) % 558;
      k.circle(76 + X, 78 + Y, 3.6 * z, SNOW, { alpha: 0.9 * z });
    }
  });
  k.rect(70, 563, 570, 14, WOOD);
  k.line([[355, 78], [355, 563]], WOOD, 10);
  k.rect(-10, 618, 1300, 120, BARK);
  k.rect(-10, 606, 1300, 34, k.lin(0, 606, 0, 640, '#b0713c', WOOD));
  k.rect(-10, 640, 1300, 90, k.lin(0, 640, 0, 730, '#35170c', '#e0702a'), { alpha: flick });
  for (let i = 0; i < 44; i++) {
    const x = i * 30 - 6, y = 648 + 15 * Math.abs(Math.sin(i * 0.42));
    for (const s of [-1, 0, 1]) k.line([[x, y], [x + s * 22 + 5, y + 21]], s ? '#23614a' : '#2f7a5c', 7);
    if (i % 5 === 2) k.circle(x, y + 7, 7, '#d5324a');
  }
  for (const [x, h] of [[1214, 96], [1252, 62]]) {
    k.rr(x - 13, 608 - h, 26, h, 4, '#fff7e2');
    k.circle(x, 592 - h, 60, k.rad(x, 592 - h, 60, '#ffc95a66', '#ffc95a00'), { alpha: flick });
    k.ellipse(x, 590 - h, 6.5, 15, XGOLD);
  }
  for (let i = 0; i < 14; i++) {
    const x = (i + 0.5) * (1280 / 14), y = -4 + 36 * Math.abs(Math.sin(((i + 0.5) / 14) * Math.PI * 3.5));
    const c = [XGOLD, '#e8495a', SNOW, '#69c497'][i % 4], on = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.7);
    k.line([[x - 46, y], [x, y], [x + 46, y]], '#0a1f18', 4);
    k.circle(x, y + 15, 34, k.rad(x, y + 15, 34, c + '88', c + '00'), { alpha: on });
    k.ellipse(x, y + 15, 7.5, 11, c);
  }
}

// ---------- sponsor-a-junior ----------
function sunsetOffice(k, { grey = false } = {}) {
  k.rect(-80, -80, 1440, 640, k.lin(0, 0, 0, 520, '#6a4560', [0.4, '#c4674f'], [0.75, '#f0a14b'], '#ffd48a'));
  k.circle(420, 410, 210, k.rad(420, 410, 210, '#ffe6a866', '#ffe6a800'));
  k.circle(420, 410, 86, k.rad(420, 410, 86, '#fff3cb', '#ffd98a'));
  for (let i = 0; i < 17; i++) {
    const h = 70 + 170 * k.rnd(i, 60), x = i * 92 - 90;
    k.rect(x, 520 - h, 84, h + 20, '#8b4f50');
    for (let j = 0; j < h / 26 - 1; j++) for (let q = 0; q < 3; q++) if (k.rnd(i * 9 + q, j + 70) > 0.55) k.rect(x + 12 + q * 24, 530 - h + j * 26, 12, 13, '#ffcf7d', { alpha: 0.75 });
  }
  for (let x = -40; x < 1340; x += 276) k.rect(x, -80, 13, 640, '#33262d');
  k.rect(-80, 148, 1440, 8, '#33262d');
  k.rect(-80, 496, 1440, 26, '#33262d');
  k.rect(-80, 522, 1440, 300, k.lin(0, 522, 0, 720, '#8f5a37', '#4d2f26'));
  for (let i = 0; i < 4; i++) {
    const x = 70 + i * 330;
    k.rect(x, 470, 170, 12, '#4a3130');
    k.rect(x + 12, 482, 9, 60, '#3a2628');
    k.rect(x + 148, 482, 9, 60, '#3a2628');
    k.rr(x + 44, 404, 84, 58, 5, '#33262d');
    k.rr(x + 50, 410, 72, 46, 3, '#d98f4a');
    k.rect(x + 80, 460, 12, 12, '#33262d');
  }
  if (grey) {
    for (const [mode, fill, alpha] of [['saturation', '#808080', 0.86], ['multiply', '#a9bac6', 0.8]]) k.layer({ blend: mode, alpha }, () => k.rect(-80, -80, 1440, 880, fill));
  }
}

// ---------- tokens ----------
const PROSE = 'certainly great question it is important to note that delve into the rich tapestry of testament to synergy ';
function proseSilk(k, { dark = true } = {}) {
  k.bg(dark ? k.lin(0, 0, 1280, 720, '#050506', '#26272a') : '#f1f0ed');
  const c = k.ctx, size = 30, step = size * 0.74;
  c.save();
  c.font = `300 ${size}px "Noto Serif CJK JP"`;
  c.fillStyle = dark ? '#fff' : '#000';
  const base = c.globalAlpha * (dark ? 0.8 : 0.3);
  for (let r = 0; r < 22; r++) for (let i = 0, x = -40 - ((k.t * 26 + r * 9) % step); x < 1320; x += step, i++) {
    const ch = PROSE[(i + Math.floor((k.t * 26 + r * 9) / step) + r * 17) % PROSE.length];
    if (ch === ' ') continue;
    const p = x * 0.0052 + r * 0.21 + k.t * 0.16 * TAU + Math.sin(x * 0.0023 + r * 0.13 - k.t * 0.5) * 1.6, s = Math.cos(p);
    const a = 0.05 + 0.95 * Math.max(0, s * 0.5 + 0.5) ** 3.2;
    c.globalAlpha = base * a;
    c.save();
    c.translate(x, -10 + r * 36 + Math.sin(p) * 64);
    c.rotate(s * 0.32);
    c.fillText(ch, 0, 0);
    c.restore();
  }
  c.restore();
}

// ---------- vibe-a-code ----------
const BROWN = '#43200d', HOT = '#ef5a12', AVO = '#7f9422', OLIVE = '#566414', MUS = '#f4b81f', CRM = '#fff0c9', TAN = '#d9822b';
const VO = { stroke: BROWN, width: 5 };
function seventiesKitchen(k, { counter = true } = {}) {
  k.bg(k.lin(0, 0, 0, 560, '#ffb84a', '#ff9a2e'));
  for (let j = 0; j < 6; j++) for (let i = 0; i < 13; i++) {
    const x = i * 106 - 10, y = j * 106 + 20;
    k.rr(x - 49, y - 49, 98, 98, 12, (i + j) % 2 ? '#ffc766' : '#ffae3d');
    for (const [a, b] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) k.circle(x + a, y + b, 20, (i + j) % 2 ? '#f98a1f' : '#ffd98a');
    k.circle(x, y, 12, (i + j) % 2 ? CRM : HOT);
  }
  k.rr(56, 92, 290, 276, 14, CRM, VO);
  k.rect(74, 110, 254, 240, k.lin(0, 110, 0, 350, '#7fd6e8', '#d6f4e6'), VO);
  k.circle(268, 166, 32, '#fff3a6');
  k.ellipse(120, 350, 110, 56, AVO);
  k.ellipse(270, 356, 120, 48, OLIVE);
  k.rect(74, 330, 254, 20, CRM);
  k.rect(196, 110, 10, 240, CRM);
  for (const q of [0, 1]) k.layer({ x: q ? 346 : 56, y: 86, sx: q ? -1 : 1 }, () => {
    k.ctx.beginPath();
    k.ctx.moveTo(-8, 0);
    k.ctx.lineTo(136, 0);
    k.ctx.quadraticCurveTo(100, 130, 20, 190);
    k.ctx.lineTo(28, 286);
    k.ctx.lineTo(-8, 286);
    k.ctx.closePath();
    k.ink(k.lin(0, 0, 120, 0, HOT, '#ff9147', HOT), VO);
  });
  k.rr(38, 74, 326, 20, 10, BROWN);
  k.rect(930, -20, 380, 226, AVO, VO);
  for (const x of [946, 1070, 1194]) {
    k.rr(x, 4, 110, 184, 10, k.lin(x, 0, x + 110, 0, '#95a72c', AVO), { stroke: OLIVE, width: 5 });
    k.circle(x + 96, 100, 7, MUS, { stroke: BROWN, width: 3 });
  }
  k.rr(938, 346, 330, 18, 5, '#8a4414', VO);
  for (const [x, c, h] of [[976, HOT, 70], [1050, CRM, 88], [1128, MUS, 62], [1204, AVO, 80]]) {
    k.rr(x - 30, 346 - h, 60, h, 12, c, VO);
    k.rr(x - 34, 338 - h, 68, 16, 7, '#8a4414', VO);
  }
  for (const x of [470, 820]) k.layer({ x, y: -10, rot: 2 * Math.sin(k.t * 1.3 + x) }, () => {
    k.line([[0, 0], [0, 70]], BROWN, 5);
    k.ctx.beginPath();
    k.ctx.arc(0, 130, 66, Math.PI, 0);
    k.ctx.closePath();
    k.ink(k.lin(-66, 0, 66, 0, '#ff8b3a', HOT, '#a92c05'), VO);
    k.ellipse(0, 130, 66, 10, '#fff8d0', { stroke: BROWN, width: 4 });
  });
  if (!counter) return;
  const y = 530;
  k.rect(-60, y + 30, 1400, 260, k.lin(0, y + 30, 0, 720, AVO, OLIVE));
  for (let i = 0; i < 9; i++) k.rr(i * 166 - 60, y + 52, 146, 190, 14, k.lin(0, y + 52, 0, y + 200, '#95a72c', '#6d7f1c'), { stroke: OLIVE, width: 5 });
  k.rr(-60, y - 8, 1400, 44, 8, k.lin(0, y - 8, 0, y + 36, '#ffffff', CRM, '#d9b878'), VO);
  k.rect(-60, y + 20, 1400, 6, HOT);
}
function vanStripes(k, { x = 640, y = 360, base = '#566414' } = {}) {
  const cols = [BROWN, HOT, TAN, MUS, CRM], w = 62, r0 = 250;
  k.bg(base);
  cols.forEach((c, i) => k.circle(x, y, r0 + (cols.length - i) * w + 10 * Math.sin(k.t * 2 - i * 0.7), c));
  k.circle(x, y, r0 + 10 * Math.sin(k.t * 2 - 4), base);
}

// ---------- were-you-summarized ----------
function lawBooks(k, { pillars = true } = {}) {
  const SPINE = ['#5d1f1b', '#17402f', '#6b4a1e', '#23314f', '#7a2a22', '#0f3024', '#8a6a35', '#3f1512'], gold = '#e3bd62';
  k.rect(-80, -80, 1440, 900, '#170805');
  for (let r = 0; r < 6; r++) {
    let x = -60, i = 0;
    const base = -30 + (r + 1) * 132;
    while (x < 1340) {
      const w = 24 + k.rnd(i, r + 20) * 26, h = 102 - k.rnd(i, r + 40) * 24, col = SPINE[Math.floor(k.rnd(Math.floor(i / 4), r + 9) * 8)];
      k.rr(x, base - h, w - 2, h, [4], k.lin(x, 0, x + w, 0, [0, '#12060488'], [0.3, col], [0.6, col], [1, '#0c0402']));
      k.rect(x, base - h, w - 2, h, col, { alpha: 0.42 });
      k.rect(x + 2, base - h + 13, w - 6, 3, gold, { alpha: 0.75 });
      k.rect(x + 2, base - 16, w - 6, 3, gold, { alpha: 0.7 });
      x += w;
      i++;
    }
    k.rect(-80, base, 1440, 16, k.lin(0, base, 0, base + 16, '#8a4a2f', '#3a160d'));
    k.rect(-80, base + 16, 1440, 11, '#00000077');
  }
  if (pillars) for (const x of [250, 640, 1030]) k.rect(x - 12, -80, 24, 900, k.lin(x - 12, 0, x + 12, 0, '#3a160d', '#87452b', '#2b0f08'));
}
function column(k, x, top, bot, w) {
  const h = bot - top;
  k.rect(x - w * 0.5, top + w * 0.26, w, h - w * 0.5, k.lin(x - w / 2, 0, x + w / 2, 0, [0, '#8d8574'], [0.25, '#f6f0e0'], [0.55, '#ddd4c0'], [1, '#756c5c']));
  for (let i = 0; i < 7; i++) {
    const px = x - w / 2 + w * ((i + 0.5) / 7);
    k.rect(px - w * 0.035, top + w * 0.3, w * 0.05, h - w * 0.58, k.lin(px - w * 0.035, 0, px + w * 0.02, 0, '#6f675755', '#ffffff66'));
  }
  k.rr(x - w * 0.66, top, w * 1.32, w * 0.15, 4, '#efe7d6');
  k.rr(x - w * 0.57, top + w * 0.15, w * 1.14, w * 0.13, w * 0.06, '#cfc5b0');
  k.rr(x - w * 0.57, bot - w * 0.27, w * 1.14, w * 0.13, w * 0.06, '#cfc5b0');
  k.rr(x - w * 0.66, bot - w * 0.15, w * 1.32, w * 0.16, 3, '#e5dcc8');
}
function marbleHall(k) {
  k.bg(k.lin(0, 0, 0, 720, '#d8cdb6', '#9b8f78'));
  k.rect(-80, 60, 1440, 560, k.lin(0, 60, 0, 620, '#3a5a4b', '#17342a'));
  k.rect(-80, -80, 1440, 130, k.lin(0, 0, 0, 50, '#efe6d2', '#a99e87'));
  for (let i = 0; i < 34; i++) k.rect(-60 + i * 42, 34, 24, 14, '#8d8370');
  k.rect(-80, 600, 1440, 200, k.lin(0, 600, 0, 720, '#e8dec8', '#85795f'));
  for (let i = -9; i < 10; i++) k.line([[640 + i * 70, 600], [640 + i * 190, 760]], '#6b604a55', 2);
  k.line([[-80, 640], [1360, 640]], '#6b604a55', 2);
  for (const x of [90, 430, 860, 1200]) column(k, x, 50, 606, 104);
}

// ---------- wingbot ----------
function bokeh(k, n, colors, { seed = 0, alpha = 0.3, y1 = 720, big = 74 } = {}) {
  for (let i = 0; i < n; i++) {
    const r = 14 + big * k.rnd(i, seed) ** 2, x = k.rnd(i, seed + 1) * 1400 - 60 + k.wave(0.05, k.rnd(i, 8)) * 36;
    const y = k.mix(0, y1, k.rnd(i, seed + 2)) - k.t * (5 + r * 0.12), a = alpha * (0.55 + 0.45 * k.wave(0.18, k.rnd(i, 9)));
    k.circle(x, y, r, colors[i % colors.length], { alpha: a * 0.55 });
    k.circle(x, y, r, null, { stroke: colors[i % colors.length], width: 2, alpha: a });
  }
}
function swell(k, y, color, { amp = 12, len = 300, speed = 0.25, ph = 0 } = {}) {
  const c = k.ctx;
  c.beginPath();
  c.moveTo(-90, 860);
  for (let x = -90; x <= 1370; x += 18) c.lineTo(x, y + amp * Math.sin((x / len + k.t * speed + ph) * 6.283));
  c.lineTo(1370, 860);
  c.closePath();
  k.ink(color);
}
function sunsetBeach(k, { jetty = true } = {}) {
  k.bg(k.lin(0, 0, 0, 430, '#b8285a', '#e8628a', '#ffc79f'));
  k.circle(470, 320, 170, '#ffb454');
  k.circle(470, 320, 138, '#ffd08a');
  bokeh(k, 12, ['#fff2e3', '#ffb454'], { seed: 12, alpha: 0.35, y1: 340 });
  swell(k, 404, '#d2527a', { amp: 4, len: 220 });
  for (let i = 0; i < 7; i++) k.rr(470 - (150 - i * 14) + k.wave(0.4, i * 0.2) * 14, 420 + i * 17, 2 * (150 - i * 14), 7, 4, '#ffb454', { alpha: 0.75 });
  if (jetty) {
    k.rect(900, 470, 420, 22, '#4a1230');
    for (const x of [930, 1050, 1170, 1260]) k.rect(x, 486, 14, 150, '#6d1a41');
  }
  swell(k, 520, '#a92d60', { amp: 9, len: 260, ph: 0.3 });
  swell(k, 582, '#6d1a41', { amp: 10, len: 330, speed: -0.3 });
  swell(k, 604, '#4a1230', { amp: 9, len: 280, speed: 0.35, ph: 0.5 });
}
function candleRestaurant(k) {
  k.bg(k.lin(0, 0, 0, 720, '#6d1a41', '#b8285a'));
  for (let i = 0; i < 18; i++) k.rect(i * 80 - 60, -60, 34, 700, '#ffffff08');
  k.rr(376, 8, 528, 452, [264, 264, 14, 14], '#4a1230');
  k.layer({ clip: [392, 24, 496, 424, [248, 248, 6, 6]] }, () => {
    k.rect(380, 0, 520, 470, k.lin(0, 0, 0, 460, '#f7a08f', '#ffb454', '#fff2e3'));
    k.circle(640, 330, 120, '#fff2e3a0');
    bokeh(k, 14, ['#fff2e3', '#b8285a'], { seed: 4, alpha: 0.5, y1: 430, big: 44 });
  });
  k.line([[640, 24], [640, 448]], '#4a1230', 12);
  for (const x of [190, 1090]) {
    k.circle(x, 130, 150, k.rad(x, 130, 150, '#ffd08a66', '#ffd08a00'));
    k.poly([[x - 56, 140], [x + 56, 140], [x + 30, 80], [x - 30, 80]], '#ffb454');
  }
  k.ellipse(640, 640, 470, 120, '#fff2e3');
  k.rect(170, 640, 940, 120, '#fff2e3');
  for (let i = 0; i < 10; i++) k.line([[210 + i * 96, 660], [200 + i * 99, 730]], '#e8c9bd', 3);
  for (const x of [560, 720]) {
    k.rr(x - 8, 500, 16, 110, 5, '#b8285a');
    k.circle(x, 488, 40, k.rad(x, 488, 40, '#ffd08acc', '#ffd08a00'));
    k.ellipse(x, 486, 7, 15 + 2 * Math.sin(k.t * 9 + x), '#ffb454');
  }
}

export default [
  paint('dot grid paper', 'Warm off-white product-launch page with a dot grid.', 'paper ui tech minimal startup backdrop', ad('agent-dave'), dotPaper),
  paint('startup office desk', 'Khaki office with sticky-note wall, shelf, ceiling tube and a big wooden desk (desk:false for wall only).', 'office desk interior night work', ad('agent-dave'), officeDesk),
  paint('hype stripes', 'Scrolling black diagonal slashes with acid-green edges, for sports and supplement energy.', 'abstract sport energy stripes backdrop', ad('benchmaxx'), hype),
  paint('corridor glass door', 'Flat grey institutional corridor with one glass door.', 'corridor door office interior drab', ad('benchmaxx'), corridor),
  paint('travel poster sky', 'Mid-century sunburst sky over three drifting banks of cloud.', 'sky clouds sun retro poster flight exterior', ad('beta-air'), posterSky),
  paint('infomercial sunburst', 'Hot red rotating sunburst with chasing marquee bulbs (bulbs:false to drop).', 'studio red gold shop tv marquee backdrop', ad('cash-4-compute'), marquee),
  paint('quilted night sky', 'Tufted lavender upholstery sky with button stars and soft clouds (dim 0..1).', 'night sky dream bedtime clouds soft', ad('cloud-ten'), quiltSky),
  paint('breakfast sunburst table', 'Saturday-morning cartoon sunburst, dots and a chequered breakfast table (table:false).', 'kitchen cartoon cereal pink table', ad('context-crunch'), breakfast),
  paint('cream product studio', 'Seamless cream sweep with warm glow for a hero product (glow 0..1).', 'studio product seamless minimal warm', ad('crumb'), creamStudio),
  paint('pop burst wall', 'Loud halftone sunburst wall; set a, b, x, y colours and centre.', 'abstract blue comic halftone advert', ad('dash-off'), popWall),
  paint('mint launch studio', 'White-to-mint gradient with speed lines.', 'studio mint clean speed product', ad('wrapper'), mintStudio),
  paint('manuscript page', 'Stained medieval parchment with a gold-framed blue miniature (painted:false for bare parchment).', 'parchment medieval page paper fantasy', ad('fort-nox'), manuscript),
  paint('storybook castle', 'Illuminated-manuscript castle with gatehouse and portcullis (night, snow).', 'castle medieval fantasy exterior gate', ad('fort-nox'), castle),
  paint('watercolour meadow', 'Gentle pharma-advert hills, sun and flowers; scroll pans them.', 'meadow countryside outdoor day calm flowers', ad('hallucinex'), meadow),
  paint('rainy watercolour lounge', 'Soft watercolour living room with a rainy window and standard lamp.', 'interior living room rain home calm', ad('hallucinex'), rainyRoom),
  paint('toy playset', 'Moulded-plastic sky, clouds and pegged base board (sky:[a,b], floor colour).', 'toy kids bright outdoor cartoon', ad('my-first-startup'), playset),
  paint('coast highway dusk', 'Moving night highway beside the sea and mountains (dawn, speed).', 'road highway car sea mountains night dawn exterior', ad('nobody'), coast),
  paint('paper cut hills', 'Layered cut-paper hills under a paper sun.', 'hills paper craft sunset outdoor', ad('please-cover'), paperHills),
  paint('paper cut kitchen', 'Navy shadow-box kitchen at night with fridge, window and counter.', 'kitchen night interior paper home', ad('please-cover'), paperKitchen),
  paint('local tv stage', 'Blue public-access studio with rays and a striped floor.', 'studio tv stage local advert blue', ad('prompt-and-sons'), tvStage),
  paint('heritage portrait curtain', 'Red velvet curtain with three hanging gilt oval frames (frames:false).', 'curtain portraits theatre red family', ad('prompt-and-sons'), portraitCurtain),
  paint('neon city night', 'Eighties synth skyline with pink moon and parallax towers (dx, hor, moon).', 'city skyline night neon synthwave exterior', ad('real-human'), neonCity),
  paint('neon loft window', 'Dark loft with a tall window on the neon city.', 'interior window night neon apartment', ad('real-human'), neonLoft),
  paint('foggy signal', 'A lone traffic light over a dim teal town in fog (lit 0..2).', 'street fog night traffic light thriller', ad('select-all-squares'), fogSignal),
  paint('server farm suburb', 'Cottage and trees in front of an enormous data-centre wall of fans (night).', 'suburb house datacentre exterior satire', ad('server-farm-estates'), farmSuburb),
  paint('festive parlour', 'Green holiday room with snowy window, mantel, candles and fairy lights.', 'christmas winter interior cosy snow holiday', ad('singularity-calendar'), festiveParlour),
  paint('sunset open office', 'Orange sunset through office windows with desks and skyline (grey:true for bleak).', 'office sunset city interior desks', ad('sponsor-a-junior'), sunsetOffice),
  paint('word silk void', 'Rippling silk made of chatbot prose, luxury-perfume style (dark:false for white).', 'abstract text monochrome luxury void', ad('tokens'), proseSilk),
  paint('seventies kitchen', 'Orange tiled 1970s kitchen with cabinets, pendants and counter (counter:false).', 'kitchen retro 70s interior orange', ad('vibe-a-code'), seventiesKitchen),
  paint('seventies van stripes', 'Pulsing concentric brown, orange and mustard rings.', 'abstract retro 70s stripes backdrop', ad('vibe-a-code'), vanStripes),
  paint('law library shelves', 'Wall of gilt law books and mahogany uprights (pillars:false).', 'library books lawyer interior wood', ad('were-you-summarized'), lawBooks),
  paint('marble column hall', 'Grand courthouse hall with marble columns and a polished floor.', 'court hall columns interior grand', ad('were-you-summarized'), marbleHall),
  paint('sunset beach jetty', 'Pink beach sunset with rolling flat waves and a jetty (jetty:false).', 'beach sea sunset holiday romance exterior', ad('wingbot'), sunsetBeach),
  paint('candlelit restaurant', 'Romantic table for two before an arched window.', 'restaurant dinner date candle interior', ad('wingbot'), candleRestaurant),
];
