// One overlay being drawn at one instant. Templates talk to this object: it
// owns the clock (in, hold, out), the package and the resolved colours.
import { TAU, clamp, noise, ease, shape } from './draw.mjs';
import { fitText, setType, reportText } from './text.mjs';
import { drawIcon } from './icons.mjs';
import { kitFor, overlayPalette } from './kits.mjs';

const GLYPHS = '01<>/\\|=+-_#%';

export class Overlay {
  constructor(ctx, look, cue, station, t) {
    this.ctx = ctx; this.cue = cue; this.station = station ?? {}; this.programTime = t;
    this.kit = kitFor(look); this.P = overlayPalette(look, station);
    this.t = Math.max(0, t - cue.start); this.duration = cue.duration;
    // Entrances are designed for about 1.4 s. Short cues play the same moves faster.
    this.pace = Math.min(1, cue.duration * .42 / 1.4);
    this.tau = this.t / this.pace;
    const outLength = Math.min(.42, cue.duration * .2), left = cue.duration - this.t;
    this.o = ease.soft(clamp((outLength - left) / outLength));
    this.inset = this.kit.inset ?? 0;
    // A slow life signal for held graphics.
    this.pulse = .5 + .5 * Math.sin(this.t * 3.2);
  }
  lin(delay = 0, length = .5) { const s = this.kit.motion.speed; return clamp((this.tau - delay * s) / (length * s)); }
  p(delay = 0, length = .5) { return ease[this.kit.motion.ease](this.lin(delay, length)); }
  // Values never overshoot, whatever the package's easing.
  grow(delay = .2, length = .8) { return ease.cubic(clamp((this.tau - delay) / length)); }

  fit(value, role, options) { return fitText(this.ctx, value, this.kit[role], options); }

  // Moves everything drawn by `draw` in and out the way this package moves.
  move(x, y, w, h, delay, draw, length = .5, style = this.kit.motion.enter) {
    const { ctx, o } = this, r = this.lin(delay, length), p = this.p(delay, length);
    if (r <= 0 || o >= 1) return;
    if (r >= 1 && o <= 0) return draw();
    const cx = x + w / 2, cy = y + h / 2, out = this.kit.motion.out;
    ctx.save();
    if (r < 1) {
      if (style === 'wipe') { const s = this.kit.id === 'house' ? 26 : 0, e = x - 14 + (w + 30 + s) * p; shape(ctx, [x - 14, y - 14, e, y - 14, e - s, y + h + 14, x - 14, y + h + 14]); ctx.clip(); }
      else if (style === 'pop') { ctx.globalAlpha *= clamp(r * 5); ctx.translate(cx, cy); ctx.scale(.55 + .45 * p, .55 + .45 * p); ctx.translate(-cx, -cy); }
      else if (style === 'swing') { ctx.globalAlpha *= clamp(r * 4); ctx.translate(x + (1 - p) * -70, y + h); ctx.rotate((1 - p) * -.11); ctx.translate(-x, -y - h); }
      else if (style === 'step') { ctx.beginPath(); ctx.rect(x, y - 8, w + 10, h + 16); ctx.clip(); ctx.translate((p - 1) * w, 0); }
      else if (style === 'slam') { ctx.globalAlpha *= clamp(r * 4); ctx.translate(cx, cy); ctx.scale(1.3 - .3 * p, 1.3 - .3 * p); ctx.translate(-cx, -cy); }
      else if (style === 'lift') { ctx.globalAlpha *= clamp(r * 3); ctx.translate(0, (1 - p) * 44); }
      else if (style === 'slats') { const n = Math.max(4, Math.round(h / 16)), k = (h + 12) / n; ctx.beginPath(); for (let i = 0; i < n; i++) ctx.rect(x - 6, y - 6 + i * k, w + 12, k * p); ctx.clip(); }
      else if (style === 'scan') { const k = Math.max(3, (h + 12) * clamp(p * 1.6 - .6)), q = (w + 12) * clamp(p * 1.8); ctx.beginPath(); ctx.rect(cx - q / 2, cy - k / 2, q, k); ctx.clip(); if (noise(Math.floor(r * 12), 3) > .72) ctx.globalAlpha *= .45; }
      else if (style === 'brush') { const e = (w + 24) * p, n = 12; ctx.beginPath(); ctx.moveTo(x - 10, y - 10); for (let i = 0; i <= n; i++) ctx.lineTo(x - 10 + e + (noise(i, 5) - .5) * 60 * (1 - p), y - 10 + (h + 20) * i / n); ctx.lineTo(x - 10, y + h + 10); ctx.closePath(); ctx.clip(); }
      else if (style === 'settle') { ctx.globalAlpha *= clamp(r * 2.4); ctx.translate(cx, cy - (1 - p) * 16); ctx.rotate((1 - p) * -.016); ctx.translate(-cx, -cy); }
      else { ctx.globalAlpha *= p; ctx.translate((1 - p) * -16, 0); }
    }
    if (o > 0) {
      if (out === 'wipe') { ctx.beginPath(); ctx.rect(x - 14 + (w + 28) * o, y - 14, (w + 28) * (1 - o), h + 28); ctx.clip(); }
      else if (out === 'pop') { const s = 1 - .35 * o; ctx.globalAlpha *= 1 - o; ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy); }
      else if (out === 'drop') { ctx.globalAlpha *= 1 - o; ctx.translate(0, o * 40); }
      else if (out === 'step') { ctx.beginPath(); ctx.rect(x, y - 8, w + 10, h + 16); ctx.clip(); ctx.translate(Math.floor(o * 6) / 6 * -w, 0); }
      else if (out === 'slats') { const n = Math.max(4, Math.round(h / 16)), k = (h + 12) / n; ctx.beginPath(); for (let i = 0; i < n; i++) ctx.rect(x - 6, y - 6 + i * k + k * o, w + 12, k * (1 - o)); ctx.clip(); }
      else if (out === 'scan') { const k = Math.max(2, (h + 12) * (1 - o)); ctx.beginPath(); ctx.rect(x - 6, cy - k / 2, w + 12, k); ctx.clip(); }
      else ctx.globalAlpha *= 1 - o;
    }
    draw();
    ctx.restore();
  }

  // A surface in the package's shape language, with its contents.
  panel(x, y, w, h, tone = 'base', { delay = 0, length = .5, flat = false, box = false, solid = false, still = false } = {}, draw) {
    const c = typeof tone === 'string' ? this.P[tone] : tone;
    const paint = () => { this.kit.surface(this, x, y, w, h, typeof tone === 'string' ? tone : 'spot', c, { flat, box, solid }); draw?.(c); };
    if (still) paint(); else this.move(x, y, w, h, delay, paint, length);
    return c;
  }

  text(value, x, y, role, size, options = {}) {
    const { ctx, kit } = this;
    const { width = 400, lines = 1, height = Infinity, min, align = 'left', color = '#ffffff', delay = 0, length = .45, reveal = kit.motion.text, middle = false } = options;
    const block = fitText(ctx, value, kit[role], { size, min: min ?? size * .55, width, lines, height });
    if (!block.lines.length) return block;
    const raw = reveal === 'none' ? 1 : this.lin(delay, length + (block.lines.length - 1) * .08);
    if (raw <= 0) return block;
    const top = middle ? y - block.height / 2 : y;
    setType(ctx, block.type, block.size);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const paint = (text, px, py) => {
      if (kit.shadowText && role === 'head' && options.shadow !== false && options.onDark) { ctx.fillStyle = kit.shadowText; ctx.fillText(text, px + Math.max(1.5, block.size * .06), py + Math.max(1.5, block.size * .06)); }
      ctx.fillStyle = color; ctx.fillText(text, px, py);
    };
    block.lines.forEach((row, i) => {
      const px = align === 'center' ? x - row.width / 2 : align === 'right' ? x - row.width : x;
      const py = top + block.cap + i * block.lead;
      reportText(ctx, { text: row.text, x: px, y: py, width: row.width, size: block.size, box: width });
      if (raw >= 1) return paint(row.text, px, py);
      const r = clamp(raw * (1 + (block.lines.length - 1) * .25) - i * .25), p = ease[kit.motion.ease](r);
      if (r <= 0) return;
      ctx.save();
      if (reveal === 'rise') { ctx.beginPath(); ctx.rect(px - 8, py - block.size * .98, row.width + 16, block.size * 1.3); ctx.clip(); paint(row.text, px, py + (1 - p) * block.size * 1.2); }
      else if (reveal === 'pop' || reveal === 'slam') { const s = reveal === 'pop' ? .5 + .5 * p : 1.4 - .4 * p, mx = px + row.width / 2, my = py - block.cap / 2; ctx.globalAlpha *= clamp(r * 4); ctx.translate(mx, my); ctx.scale(s, s); paint(row.text, -row.width / 2, block.cap / 2); }
      else if (reveal === 'wipe') { ctx.beginPath(); ctx.rect(px - 6, py - block.size * 1.1, (row.width + 12) * clamp(p), block.size * 1.5); ctx.clip(); paint(row.text, px, py); }
      else if (reveal === 'step') paint(row.text.slice(0, Math.ceil(row.text.length * r)), px, py);
      else if (reveal === 'decode') {
        const done = Math.floor(row.text.length * r); let out = row.text.slice(0, done);
        for (let k = done; k < Math.min(row.text.length, done + 5); k++) out += row.text[k] === ' ' ? ' ' : GLYPHS[Math.floor(noise(k, Math.floor(this.t * 24)) * GLYPHS.length)];
        paint(out, px, py);
      } else if (reveal === 'drift') { ctx.globalAlpha *= p; const s = .965 + .035 * p, mx = align === 'left' ? px : px + row.width / 2; ctx.translate(mx, py); ctx.scale(s, s); paint(row.text, px - mx, 0); }
      else { ctx.globalAlpha *= p; paint(row.text, px, py); }
      ctx.restore();
    });
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    return block;
  }

  // The small label that names a graphic. Returns its width.
  tag(value, x, y, h, c, { align = 'left', delay = 0, max = 420, measure = false, perch = false } = {}) {
    const { kit } = this, bare = kit.tagPad === 0, size = h * (bare ? .68 : .54);
    const left = kit.tagLeft ?? (kit.tagPad ?? h * .42), right = kit.tagPad ?? h * .42;
    const block = this.fit(value, 'label', { size, min: 8, width: max - left - right });
    const w = block.width + left + right;
    if (measure || !block.lines.length) return w;
    const px = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    this.move(px - 4, y - 3, w + 8, h + 6, delay, () => {
      let color;
      // A tag sitting on a panel's edge needs its own ground; open tags have none.
      if (perch && kit.openTag) {
        const a = this.P.spot, pad = 14;
        kit.surface(this, px + left - pad, y, block.width + pad * 2, h, 'spot', a, { flat: true, box: true }); color = a.ink;
      }
      else color = kit.tag(this, value, px, y, w, h, c) ?? c.ink;
      this.text(value, px + left, y + h / 2, 'label', size, { width: max - left - right, min: 8, color, middle: true, reveal: 'none' });
    }, .35);
    return w;
  }

  icon(id, x, y, size, color, options) { drawIcon(this.ctx, id, x, y, size, color, { square: this.kit.id === 'minimal-vector' || this.kit.id === 'graphic-novel', ...options }); }

  // Full screen artwork, revealed and removed as a transition.
  backdrop(c, draw) {
    const { ctx, o, kit } = this, a = this.p(0, .6), r = this.lin(0, .6);
    if (r <= 0 || o >= 1) return;
    ctx.save();
    if (r < 1 || o > 0) this.cover(kit.cover, clamp(r < 1 ? a : 1), o);
    kit.back(this, c); draw();
    ctx.restore();
  }
  cover(kind, a, o = 0) {
    const { ctx } = this, W = 1280, H = 720;
    if (kind === 'fade') { ctx.globalAlpha *= a * (1 - o); return; }
    ctx.beginPath();
    if (kind === 'iris') { ctx.arc(640, 320, Math.max(0, 800 * a * (1 - o)), 0, TAU); }
    else if (kind === 'slant') { const l = -260 + (W + 520) * o, e = -260 + (W + 520) * a; ctx.moveTo(l + 130, 0); ctx.lineTo(e + 130, 0); ctx.lineTo(e - 130, H); ctx.lineTo(l - 130, H); }
    else if (kind === 'up') ctx.rect(0, H * (1 - a), W, H * (a - o));
    else if (kind === 'split') { const q = 420 * a * (1 - o); ctx.moveTo(-20, 420 - q); ctx.lineTo(W + 20, 260 - q); ctx.lineTo(W + 20, 260 + q * 1.35); ctx.lineTo(-20, 420 + q * 1.05); }
    else if (kind === 'blocks' || kind === 'grid') {
      const s = kind === 'blocks' ? 160 : 80;
      for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { const n = noise(x / s + 31 * y / s, 2); if (n * .92 < a && !(o > 0 && n * .98 < o)) ctx.rect(x, y, s + .6, s + .6); }
    } else if (kind === 'blinds') { for (let i = 0; i < 15; i++) ctx.rect(0, i * 48, W, 48.5 * a * (1 - o)); }
    else { const e = (W + 160) * a, l = (W + 160) * o; for (let i = 0; i <= 18; i++) ctx.lineTo(e - 80 + (noise(i, 4) - .5) * 130, H * i / 18); for (let i = 18; i >= 0; i--) ctx.lineTo(l - 90 + (o > 0 ? (noise(i, 7) - .5) * 130 : -80), H * i / 18); }
    ctx.closePath(); ctx.clip();
  }
}
