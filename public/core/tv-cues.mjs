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

export function drawCues(ctx, episode, station, t) {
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
        box(ink, 64, 445, 860, 88);
        box(accent, 64, 445, 12, 88);
        box(accent, 76, 445, 848 * Math.min(1, elapsed * 3), 4);
        label(title, 98, detail ? 474 : 490, 802, 34);
        label(detail, 98, 511, 802, 23, mint);
        break;
    }
    ctx.restore();
  }
}
