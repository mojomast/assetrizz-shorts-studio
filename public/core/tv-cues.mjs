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

export function drawCues(ctx, episode, station, t) {
  if (!episode.cues?.length) return;
  const accent = station.accent || mint;
  function box(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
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
