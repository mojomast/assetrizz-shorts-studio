import { resolveArtDirection, cueTheme, ensureContrast, CUE_LANES } from './tv-art.mjs';

const ink = '#091427', white = '#ffffff', mint = '#80ffe1', gold = '#ffcc61';

// Two independent keyers. Later entries take priority until their out point.
export function activeCues(cues, t) {
  let score, strap;
  for (const cue of cues ?? []) {
    if (t < cue.start || t >= cue.start + cue.duration) continue;
    if (cue.type === 'scoreboard') score = cue;
    else strap = cue;
  }
  return [score, strap].filter(Boolean);
}

export function cueReadout(cue, t) {
  if (cue.type === 'chart') return `${cue.percent ?? 0}%`;
  if (cue.type === 'weather') return `${cue.celsius ?? 0}°C`;
  if (cue.type !== 'clock' && cue.type !== 'countdown') return '';
  const seconds = cue.type === 'clock' ? Math.floor(t) : Math.max(0, Math.ceil(cue.duration - (t - cue.start) - 1e-9));
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export function drawCues(ctx, episode, station, t, options = {}) {
  const look = resolveArtDirection(options?.artDirection, episode?.artDirection, station?.artDirection);
  if (look) return drawStyledCues(ctx, episode, station, t, look);
  return drawLegacyCues(ctx, episode, station, t);
}

function drawLegacyCues(ctx, episode, station, t) {
  if (!episode.cues?.length) return;
  const accent = station.accent || mint;
  function box(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  function disc(color, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function label(text, x, y, width, size, color = white, align = 'left', family = 'Arial, sans-serif') {
    ctx.font = `bold ${size}px ${family}`;
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, width);
  }
  for (const cue of activeCues(episode.cues, t)) {
    const { title, detail = '', type } = cue;
    const elapsed = t - cue.start, progress = elapsed / cue.duration;
    ctx.save();
    if (type === 'lower-third' && CUE_LANES['lower-third']) {
      const lane = CUE_LANES['lower-third'];
      ctx.beginPath();
      ctx.rect(lane.x, lane.y, lane.width, lane.height);
      ctx.clip();
    }
    ctx.textBaseline = 'middle';
    switch (type) {
      case 'scoreboard':
        // The gap between masthead copy and channel identification.
        for (const [i, name] of [title, detail].entries()) {
          const y = 37 + i * 39, color = i ? gold : mint;
          box(ink, 695, y, 234, 37);
          box(color, 695, y, 6, 37);
          box(color, 865, y, 64, 37);
          label(name, 712, y + 19, 141, 21);
          label(String(i ? cue.scoreB : cue.scoreA), 897, y + 19, 54, 26, ink, 'center');
        }
        break;
      case 'bumper':
        box(ink, 130, 440, 1020, 94);
        ctx.save();
        ctx.transform(1, 0, -.24, 1, 117, 0);
        for (let i = 0; i < 4; i++) {
          box(i === 3 ? white : accent, 104 + i * 21 + 6 * Math.sin(elapsed * 4 - i), 440, 14, 94);
        }
        box(accent, 1120, 440, 46, 94);
        ctx.restore();
        label(station.logo, 300, 488, 170, 54, mint, 'center');
        box('#53667f', 413, 454, 2, 66);
        label(title, 443, 473, 633, 34);
        label(detail || station.name, 443, 509, 633, 23, mint);
        break;
      case 'explainer':
        box('#fff6df', 64, 444, 1152, 90);
        box('#253b64', 64, 444, 116, 90);
        label('i', 122, 490, 64, 62, gold, 'center', 'Georgia, serif');
        label(title, 202, 470, 990, 31, ink);
        label(detail, 202, 508, 990, 24, ink);
        box('#dd681e', 180, 529, 1036 * progress, 5);
        break;
      case 'ticker': {
        box(ink, 64, 474, 1152, 56);
        box(gold, 64, 474, 246, 56);
        label(title, 187, 503, 218, 24, ink, 'center');
        ctx.beginPath();
        ctx.rect(326, 474, 874, 56);
        ctx.clip();
        ctx.font = 'bold 27px Arial, sans-serif';
        const stride = ctx.measureText(detail).width + 90;
        for (let x = 326 - (elapsed * 110) % stride; detail && x < 1200; x += stride) {
          label(detail, x, 503, stride, 27);
          box(gold, x + stride - 51, 497, 11, 11);
        }
        break;
      }
      case 'credits':
        box('#211733', 64, 454, 1152, 76);
        box(gold, 495, 466, 2, 52);
        label(title, 469, 493, 381, 24, gold, 'right');
        label(detail, 525, 492, 668, 34, white, 'left', 'Georgia, serif');
        break;
      case 'standby':
        box(ink, 262, 442, 756, 92);
        [white, gold, mint, '#62bcff', '#d697fa', '#ff807a'].forEach((color, i) => {
          box(color, 262 + 126 * i, 442, 126, 10);
        });
        label(title, 640, 476, 702, 30, white, 'center');
        label(detail || station.name, 640, 512, 702, 22, mint, 'center');
        break;
      case 'clock':
        box(ink, 64, 452, 734, 78);
        box(mint, 64, 452, 208, 78);
        label(cueReadout(cue, t), 168, 492, 184, 44, ink, 'center', 'monospace');
        label(title, 296, detail ? 476 : 491, 476, 30);
        label(detail, 296, 509, 476, 22, mint);
        box(accent, 272, 526, 526 * (t % 60) / 60, 4);
        break;
      case 'chart':
        box('#122f3d', 64, 444, 1152, 90);
        label(title, 88, detail ? 472 : 489, 440, 30);
        label(detail, 88, 508, 440, 22, mint);
        box('#406373', 552, 472, 500, 34);
        box(mint, 552, 472, 5 * (cue.percent ?? 0), 34);
        for (let i = 1; i < 10; i++) box('#122f3d', 552 + 50 * i, 472, 2, 34);
        label(cueReadout(cue, t), 1134, 490, 130, 41, mint, 'center');
        break;
      case 'coming-up':
        box('#381b55', 320, 442, 896, 92);
        box(gold, 320, 442, 224, 92);
        label('COMING UP', 432, 489, 196, 29, ink, 'center');
        label(title, 568, detail ? 472 : 488, 544, 33);
        label(detail, 568, 508, 544, 23, gold);
        for (let i = 0; i < 2; i++) {
          const x = 1130 + 30 * i + 5 * Math.sin(elapsed * 4);
          ctx.beginPath();
          ctx.moveTo(x, 466);
          ctx.lineTo(x + 23, 488);
          ctx.lineTo(x, 510);
          ctx.fillStyle = i ? gold : white;
          ctx.fill();
        }
        break;
      case 'location':
        box('#fff6df', 64, 448, 664, 84);
        box('#a1293e', 64, 448, 86, 84);
        disc(white, 107, 481, 21);
        ctx.beginPath();
        ctx.moveTo(89, 492);
        ctx.lineTo(107, 519);
        ctx.lineTo(125, 492);
        ctx.fill();
        disc('#a1293e', 107, 481, 9);
        label(title, 172, detail ? 475 : 490, 534, 32, ink);
        label(detail, 172, 510, 534, 22, '#a1293e');
        break;
      case 'weather':
        box('#10386b', 408, 442, 808, 92);
        box('#bae9ff', 408, 442, 226, 92);
        box(ink, 442, 458, 14, 48);
        disc(ink, 449, 506, 15);
        box(gold, 446, 474, 6, 32);
        disc(gold, 449, 506, 10);
        label(cueReadout(cue, t), 548, 489, 146, 44, ink, 'center');
        label(title, 658, detail ? 472 : 488, 532, 32);
        label(detail, 658, 508, 532, 23, '#bae9ff');
        break;
      case 'countdown':
        box('#43172a', 218, 442, 844, 92);
        label(title, 244, detail ? 470 : 485, 550, 32);
        label(detail, 244, 505, 550, 22, gold);
        box('#ff866d', 818, 442, 244, 92);
        label(cueReadout(cue, t), 940, 489, 212, 52, ink, 'center', 'monospace');
        box(gold, 218, 527, 600 * (1 - progress), 7);
        break;
      case 'lower-third':
        box(ink, 64, 508, 720, 36);
        box(accent, 64, 508, 10, 36);
        box(accent, 74, 508, 710 * Math.min(1, elapsed * 3), 3);
        label(title, 88, detail ? 518 : 526, 680, 16);
        label(detail, 88, 534, 680, 12, mint);
        break;
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Art-directed renderer. Templates keep their positions and lanes; palette,
// typography and panel ornament come from the resolved art-direction tokens.
function rrPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function styledPanel(ctx, x, y, w, h, th, fill = th.panel, options = {}) {
  const r = options.radius ?? th.radius;
  const bw = options.border ?? th.borderWidth;
  const stroke = options.stroke ?? th.stroke;
  ctx.save();
  if (options.shadow !== false && th.shadow) {
    ctx.fillStyle = th.shadow;
    rrPath(ctx, x + 3, y + 4, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  rrPath(ctx, x, y, w, h, r);
  ctx.fill();
  // Inner ornament clipped to the panel silhouette.
  ctx.save();
  rrPath(ctx, x, y, w, h, r);
  ctx.clip();
  const plate = th.plate;
  if (plate === 'bevel' || th.scanlines) {
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.fillRect(x, y + h - 3, w, 3);
    if (th.scanlines) {
      ctx.fillStyle = 'rgba(4,8,20,.13)';
      for (let sy = y + 4; sy < y + h - 2; sy += 4) ctx.fillRect(x, sy, w, 1.5);
    }
  }
  if (plate === 'ribbon') {
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(x, y, w, 2.5);
    ctx.fillStyle = th.block;
    ctx.fillRect(x + w - 46, y, 46, 5);
  } else if (plate === 'band') {
    ctx.fillStyle = th.block;
    ctx.fillRect(x, y, w, 4);
  } else if (plate === 'slab') {
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(x, y, w, 3);
  } else if (plate === 'card') {
    ctx.fillStyle = th.block;
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    ctx.fillRect(x, y + 5, w, 2);
  } else if (plate === 'frame') {
    ctx.strokeStyle = th.stroke;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.65;
    ctx.strokeRect(x + 6.5, y + 6.5, w - 13, h - 13);
    ctx.globalAlpha = 1;
  } else if (plate === 'film') {
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.fillRect(x, y, w, 7);
    ctx.fillRect(x, y + h - 7, w, 7);
    ctx.fillStyle = th.stroke;
    ctx.globalAlpha = 0.55;
    for (let sx = x + 8; sx < x + w - 8; sx += 22) {
      ctx.fillRect(sx, y + 2, 9, 3);
      ctx.fillRect(sx, y + h - 5, 9, 3);
    }
    ctx.globalAlpha = 1;
  } else if (plate === 'hud') {
    ctx.fillStyle = th.stroke;
    ctx.globalAlpha = 0.22;
    for (let sy = y + 3; sy < y + h; sy += 5) ctx.fillRect(x, sy, w, 1);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = th.stroke;
    ctx.lineWidth = 2;
    const c = 14;
    for (const [cx, cy, dx, dy] of [[x + 3, y + 3, 1, 1], [x + w - 3, y + 3, -1, 1], [x + 3, y + h - 3, 1, -1], [x + w - 3, y + h - 3, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * c);
      ctx.stroke();
    }
  } else if (plate === 'paper') {
    ctx.fillStyle = th.stroke;
    ctx.globalAlpha = 0.18;
    ctx.fillRect(x, y + h - 9, w, 1);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (bw > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = bw;
    rrPath(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, r - bw / 2));
    ctx.stroke();
  }
  ctx.restore();
}

function styledText(ctx, text, x, y, width, size, family, weight, color, align = 'left') {
  const value = String(text ?? '');
  if (!value) return 0;
  const font = s => `${weight === '900' ? '900' : 'bold'} ${s}px ${family}`;
  ctx.font = font(size);
  const measured = ctx.measureText(value).width;
  let used = size;
  if (measured > width && measured > 0) {
    used = Math.max(Math.round(size * 0.72), Math.floor(size * width / measured));
    if (used < size) { ctx.font = font(used); }
  }
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y, width);
  return { used, overflow: measured > width + 0.5, measured, width };
}

export function cueTextOverflow(cue) {
  const boxes = {
    bumper: [{ field: 'title', width: 633, size: 34 }, { field: 'detail', width: 633, size: 23 }],
    explainer: [{ field: 'title', width: 990, size: 31 }, { field: 'detail', width: 990, size: 24 }],
    ticker: [{ field: 'title', width: 218, size: 24 }],
    credits: [{ field: 'title', width: 381, size: 24 }, { field: 'detail', width: 668, size: 34 }],
    'lower-third': [{ field: 'title', width: 802, size: 34 }, { field: 'detail', width: 802, size: 23 }],
    location: [{ field: 'title', width: 534, size: 32 }, { field: 'detail', width: 534, size: 22 }],
  }[cue?.type] ?? [{ field: 'title', width: 700, size: 30 }, { field: 'detail', width: 700, size: 22 }];
  const hits = [];
  for (const box of boxes) {
    const text = String(cue?.[box.field] ?? '');
    if (!text) continue;
    const estimated = text.length * box.size * 0.56;
    if (estimated > box.width) hits.push({ field: box.field, estimated: Math.round(estimated), width: box.width, text: text.slice(0, 80) });
  }
  return hits;
}

function solid(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawStyledCues(ctx, episode, station, t, look) {
  if (!episode.cues?.length) return;
  const th = cueTheme(look, station);
  const fam = { heading: th.fonts.heading, label: th.fonts.label, mono: th.fonts.mono };
  const W = { heading: th.weightHeading, label: th.weightLabel, mono: 'bold' };
  const up = text => th.upper ? String(text ?? '').toUpperCase() : String(text ?? '');
  for (const cue of activeCues(episode.cues, t)) {
    const { title, detail = '', type } = cue;
    const elapsed = t - cue.start, progress = elapsed / cue.duration;
    const lane = CUE_LANES[type];
    ctx.save();
    if (lane) {
      ctx.beginPath();
      ctx.rect(lane.x, lane.y, lane.width, lane.height);
      ctx.clip();
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const dial = (x, y, radius, color) => {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
    };
    switch (type) {
      case 'scoreboard': {
        for (const [i, name] of [title, detail].entries()) {
          const y = 37 + i * 39, textColor = i ? th.textAlt : th.text;
          styledPanel(ctx, 695, y, 234, 37, th, th.panel, { radius: Math.min(8, th.radius), border: Math.min(2, th.borderWidth) });
          solid(ctx, th.block, 695, y, 6, 37);
          solid(ctx, th.block, 865, y, 64, 37);
          styledText(ctx, up(name), 712, y + 19, 141, 21, fam.label, W.label, textColor);
          styledText(ctx, String(i ? cue.scoreB : cue.scoreA), 897, y + 19, 54, 26, fam.mono, 'bold', th.onBlock, 'center');
        }
        break;
      }
      case 'bumper': {
        styledPanel(ctx, 130, 440, 1020, 94, th);
        // Oblique motif keeps the legacy geometry using the look palette.
        ctx.save();
        ctx.beginPath();
        ctx.rect(134, 444, 240, 86);
        ctx.clip();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.transform(1, 0, -.24, 1, 117, 0);
          solid(ctx, i === 3 ? th.block : (i % 2 ? th.textAlt : th.accent), 104 + i * 21 + 6 * Math.sin(elapsed * 4 - i), 440, 14, 94);
          ctx.restore();
        }
        ctx.restore();
        styledText(ctx, up(station.logo ?? ''), 300, 488, 170, 54, fam.heading, W.heading, th.textAlt, 'center');
        solid(ctx, th.stroke, 413, 454, 2, 66);
        styledText(ctx, up(title), 443, 473, 633, 34, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail || station.name || ''), 443, 509, 633, 23, fam.label, W.label, th.textAlt);
        break;
      }
      case 'explainer': {
        styledPanel(ctx, 64, 444, 1152, 90, th, th.paper);
        styledPanel(ctx, 64, 444, 116, 90, th, th.panelAlt, { radius: th.radius, shadow: false });
        styledText(ctx, 'i', 122, 490, 64, 62, 'Georgia, serif', 'bold', th.onAlt, 'center');
        styledText(ctx, up(title), 202, 470, 990, 31, fam.heading, W.heading, th.onPaper);
        styledText(ctx, up(detail), 202, 508, 990, 24, fam.label, W.label, th.onPaper);
        solid(ctx, th.panelAlt, 180, 526, 1036, 5);
        solid(ctx, th.block, 180, 526, 1036 * Math.max(0, Math.min(1, progress)), 5);
        break;
      }
      case 'ticker': {
        styledPanel(ctx, 64, 474, 1152, 56, th);
        styledPanel(ctx, 64, 474, 246, 56, th, th.block, { radius: th.radius, shadow: false, border: Math.min(2, th.borderWidth), stroke: th.onBlock });
        styledText(ctx, up(title), 187, 503, 218, 24, fam.label, W.label, th.onBlock, 'center');
        ctx.save();
        ctx.beginPath();
        ctx.rect(326, 474, 882, 56);
        ctx.clip();
        ctx.font = `${W.label === '900' ? '900' : 'bold'} 27px ${fam.label}`;
        const copy = up(detail);
        const stride = ctx.measureText(copy).width + 90;
        for (let x = 326 - (elapsed * 110) % stride; copy && x < 1200; x += stride) {
          styledText(ctx, copy, x, 503, stride, 27, fam.label, W.label, th.text);
          solid(ctx, th.textAlt, x + stride - 51, 497, 11, 11);
        }
        ctx.restore();
        break;
      }
      case 'credits': {
        styledPanel(ctx, 64, 454, 1152, 76, th);
        solid(ctx, th.stroke, 495, 466, 2, 52);
        styledText(ctx, up(title), 469, 493, 381, 24, fam.label, W.label, th.textAlt, 'right');
        styledText(ctx, detail, 525, 492, 668, 34, fam.heading, W.heading, th.text, 'left');
        break;
      }
      case 'standby': {
        styledPanel(ctx, 262, 442, 756, 92, th);
        const bars = [th.text, th.block, th.textAlt, th.stroke, th.accent, th.textAlt];
        bars.forEach((color, i) => solid(ctx, color, 262 + 126 * i, 444, 126, 9));
        styledText(ctx, up(title), 640, 479, 702, 30, fam.heading, W.heading, th.text, 'center');
        styledText(ctx, up(detail || station.name || ''), 640, 513, 702, 22, fam.label, W.label, th.textAlt, 'center');
        break;
      }
      case 'clock': {
        styledPanel(ctx, 64, 452, 734, 78, th);
        styledPanel(ctx, 64, 452, 208, 78, th, th.block, { shadow: false, border: Math.min(2, th.borderWidth), stroke: th.onBlock });
        styledText(ctx, cueReadout(cue, t), 168, 492, 184, 44, fam.mono, 'bold', th.onBlock, 'center');
        styledText(ctx, up(title), 296, detail ? 476 : 491, 476, 30, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 296, 509, 476, 22, fam.label, W.label, th.textAlt);
        solid(ctx, th.panelAlt, 272, 524, 526, 4);
        solid(ctx, th.block, 272, 524, 526 * (t % 60) / 60, 4);
        break;
      }
      case 'chart': {
        styledPanel(ctx, 64, 444, 1152, 90, th);
        styledText(ctx, up(title), 88, detail ? 472 : 489, 440, 30, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 88, 508, 440, 22, fam.label, W.label, th.textAlt);
        styledPanel(ctx, 552, 472, 500, 34, th, th.panelAlt, { radius: Math.min(8, th.radius), border: 0, shadow: false });
        solid(ctx, th.block, 552, 472 + 3, 5 * Math.min(100, Math.max(0, cue.percent ?? 0)), 28);
        for (let i = 1; i < 10; i++) solid(ctx, th.panel, 552 + 50 * i, 472, 2, 34);
        styledText(ctx, cueReadout(cue, t), 1134, 490, 130, 41, fam.mono, 'bold', th.textAlt, 'center');
        break;
      }
      case 'coming-up': {
        styledPanel(ctx, 320, 442, 896, 92, th);
        styledPanel(ctx, 320, 442, 224, 92, th, th.block, { shadow: false, border: Math.min(2, th.borderWidth), stroke: th.onBlock });
        styledText(ctx, 'COMING UP', 432, 489, 196, 29, fam.heading, W.heading, th.onBlock, 'center');
        styledText(ctx, up(title), 568, detail ? 472 : 488, 544, 33, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 568, 508, 544, 23, fam.label, W.label, th.textAlt);
        for (let i = 0; i < 2; i++) {
          const x = 1130 + 30 * i + 5 * Math.sin(elapsed * 4);
          ctx.beginPath();
          ctx.moveTo(x, 466);
          ctx.lineTo(x + 23, 488);
          ctx.lineTo(x, 510);
          ctx.closePath();
          ctx.fillStyle = i ? th.block : th.text;
          ctx.fill();
        }
        break;
      }
      case 'location': {
        styledPanel(ctx, 64, 448, 664, 84, th, th.paper);
        styledPanel(ctx, 64, 448, 86, 84, th, th.block, { shadow: false, border: Math.min(2, th.borderWidth), stroke: th.onBlock });
        dial(107, 481, 21, th.onBlock);
        ctx.beginPath();
        ctx.moveTo(89, 492);
        ctx.lineTo(107, 519);
        ctx.lineTo(125, 492);
        ctx.closePath();
        ctx.fillStyle = th.onBlock;
        ctx.fill();
        dial(107, 481, 9, th.block);
        styledText(ctx, up(title), 172, detail ? 475 : 490, 534, 32, fam.heading, W.heading, th.onPaper);
        styledText(ctx, up(detail), 172, 510, 534, 22, fam.label, W.label, ensureContrast(th.block, th.paper, 4.5));
        break;
      }
      case 'weather': {
        styledPanel(ctx, 408, 442, 808, 92, th);
        styledPanel(ctx, 408, 442, 226, 92, th, th.paper, { shadow: false });
        // Sun/thermometer glyph in readable ink on the light block.
        solid(ctx, th.onPaper, 442, 458, 14, 48);
        dial(449, 506, 15, th.onPaper);
        solid(ctx, th.block, 446, 474, 6, 32);
        dial(449, 506, 10, th.block);
        styledText(ctx, cueReadout(cue, t), 548, 489, 146, 44, fam.mono, 'bold', th.onPaper, 'center');
        styledText(ctx, up(title), 658, detail ? 472 : 488, 532, 32, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 658, 508, 532, 23, fam.label, W.label, th.textAlt);
        break;
      }
      case 'countdown': {
        styledPanel(ctx, 218, 442, 844, 92, th);
        styledText(ctx, up(title), 244, detail ? 470 : 485, 550, 32, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 244, 505, 550, 22, fam.label, W.label, th.textAlt);
        styledPanel(ctx, 818, 442, 244, 92, th, th.block, { shadow: false, border: Math.min(2, th.borderWidth), stroke: th.onBlock });
        styledText(ctx, cueReadout(cue, t), 940, 489, 212, 52, fam.mono, 'bold', th.onBlock, 'center');
        solid(ctx, th.panelAlt, 218, 527, 600, 7);
        solid(ctx, th.block, 218, 527, 600 * Math.max(0, Math.min(1, 1 - progress)), 7);
        break;
      }
      case 'lower-third': {
        styledPanel(ctx, 64, 508, 720, 36, th);
        solid(ctx, th.block, 64, 508, 10, 36);
        solid(ctx, th.block, 74, 508, 710 * Math.min(1, elapsed * 3), 3);
        styledText(ctx, up(title), 88, detail ? 518 : 526, 680, 16, fam.heading, W.heading, th.text);
        styledText(ctx, up(detail), 88, 534, 680, 12, fam.label, W.label, th.textAlt);
        break;
      }
    }
    ctx.restore();
  }
}
