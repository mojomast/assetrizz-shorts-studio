// Small shared drawing vocabulary for the overlay packages. Everything is a
// pure function of its arguments: noise is hashed, never random.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, p) => a + (b - a) * p;
export const noise = (n, seed = 0) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };

export const ease = {
  linear: p => p,
  cubic: p => 1 - (1 - p) ** 3,
  expo: p => p >= 1 ? 1 : 1 - 2 ** (-10 * p),
  soft: p => p * p * (3 - 2 * p),
  in: p => p * p * p,
  back: p => { const c = 1.5, q = p - 1; return 1 + (c + 1) * q ** 3 + c * q * q; },
  elastic: p => p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2 ** (-9 * p) * Math.sin((p * 9 - .75) * TAU / 3),
  steps: p => Math.ceil(p * 7) / 7,
};

export function rgba(hex, alpha) {
  const v = hex.slice(1), n = parseInt(v.length === 3 ? v.replace(/./g, '$&$&') : v, 16);
  return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${alpha})`;
}

export function rect(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
export function disc(ctx, color, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fillStyle = color; ctx.fill(); }
export function ring(ctx, color, x, y, r, width, from = 0, to = TAU) {
  if (to <= from) return;
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), from, to);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
export function line(ctx, color, width, ...points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) i ? ctx.lineTo(points[i], points[i + 1]) : ctx.moveTo(points[i], points[i + 1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
export function shape(ctx, points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) i ? ctx.lineTo(points[i], points[i + 1]) : ctx.moveTo(points[i], points[i + 1]);
  ctx.closePath();
}
export function poly(ctx, color, ...points) { shape(ctx, points); ctx.fillStyle = color; ctx.fill(); }
export function roundRect(ctx, x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q); ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q); ctx.arcTo(x, y, x + w, y, q); ctx.closePath();
}
export function fade(ctx, x0, y0, x1, y1, ...stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]);
  return g;
}
// One path for a whole field of dots keeps halftone to a single fill.
export function dots(ctx, color, x, y, w, h, gap, radius) {
  ctx.beginPath();
  let row = 0;
  for (let py = y + gap / 2; py < y + h; py += gap, row++) for (let px = x + (row % 2 ? gap : gap / 2); px < x + w; px += gap) {
    const r = radius((px - x) / w, (py - y) / h);
    if (r > .35) { ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU); }
  }
  ctx.fillStyle = color; ctx.fill();
}
export function number(value, decimals = 0) {
  const [whole, part] = Math.abs(value).toFixed(decimals).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${value < 0 && Number(value.toFixed(decimals)) !== 0 ? '−' : ''}${grouped}${part ? '.' + part : ''}`;
}
