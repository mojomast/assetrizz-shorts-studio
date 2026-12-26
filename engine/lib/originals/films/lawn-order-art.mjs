// Custom browser-safe vector art helpers for HOA: LAWN ORDER (lawn-order).

const INK = '#12161c';
const TAPE_YELLOW = '#f2c94c';
const BRASS_HI = '#f4d986';
const BRASS_MID = '#c89d3c';
const BRASS_LO = '#7a591c';
const MAHOGANY_HI = '#7c4124';
const MAHOGANY_MID = '#542914';
const MAHOGANY_LO = '#2d1409';
const RED = '#d9362b';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, u) => a + (b - a) * u;
const rnd = (i, c = 0) => {
  const s = Math.sin(i * 127.1 + c * 311.7 + 74.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Draws a stark black-and-white 1990s procedural location timestamp slate. */
export function proceduralSlate(k, location, timestamp, { progress = 1, sub = '' } = {}) {
  const u = clamp(progress);
  const lineW = mix(0, 820, clamp(u * 2.2));
  k.bg('#07080a');
  // Subtle procedural vignette framing
  k.rect(38, 34, 1204, 652, null, { stroke: '#ffffff18', width: 2 });
  // Location header
  const a1 = clamp(u * 3.5);
  k.text(location, 640, 326, {
    size: 70, font: 'Anton', weight: 400, fill: '#f4f6f8', tracking: 5, alpha: a1, max: 1120
  });
  // Crisp white hairline divider
  k.rect(640 - lineW / 2, 352, lineW, 3, '#e2e6ec', { alpha: a1 });
  // Timestamp line
  const a2 = clamp((u - 0.18) * 3.2);
  k.text(timestamp, 640, 412, {
    size: 38, font: 'Courier 10 Pitch', weight: 700, fill: '#cfd6df', tracking: 3, alpha: a2, max: 1100
  });
  if (sub) {
    k.text(sub, 640, 464, {
      size: 22, font: 'Inter', weight: 600, fill: '#9aa4b2', tracking: 4, alpha: a2, small: true, quiet: true
    });
  }
}

/** Draws a sagging yellow HOA crime-scene barrier tape strip between two points. */
export function crimeTape(k, x1, y1, x2, y2, { sag = 24, text = 'HOA CRIME SCENE — DO NOT MOW', alpha = 1 } = {}) {
  const c = k.ctx;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const wave = Math.sin(k.t * 2.8 + x1 * 0.01) * 5;
  k.layer({ x: x1, y: y1, rot: (angle * 180) / Math.PI, alpha }, () => {
    c.beginPath();
    c.moveTo(0, -14);
    c.quadraticCurveTo(len * 0.5, sag + wave - 14, len, -14);
    c.lineTo(len, 14);
    c.quadraticCurveTo(len * 0.5, sag + wave + 14, 0, 14);
    c.closePath();
    k.ink(TAPE_YELLOW, { stroke: INK, width: 2.5 });
    // Repeating diagonal hazard chevrons + small text along the tape
    const count = Math.max(1, Math.floor(len / 280));
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count;
      const tx = len * f;
      const ty = 4 * f * (1 - f) * (sag + wave) * 0.5;
      k.text(text, tx, ty + 5, {
        size: 14, font: 'Archivo Black', weight: 400, fill: INK, tracking: 1, small: true, quiet: true
      });
    }
  });
}

/** Draws the Oakridge Estates HOA monument sign with statutory turf limit. */
export function hoaSign(k, x, y, s = 1, { limitText = 'MAX TURF: 3.00 IN' } = {}) {
  k.layer({ x, y, scale: s }, () => {
    // Brick plinth
    k.rr(-118, -36, 236, 38, 4, '#6d4739', { stroke: INK, width: 3 });
    for (let i = 0; i < 6; i++) {
      k.rect(-110 + i * 38, -28, 32, 10, '#855847', { alpha: 0.7 });
      k.rect(-102 + i * 38, -14, 32, 10, '#5a392d', { alpha: 0.7 });
    }
    // Posts
    k.rect(-96, -152, 14, 118, '#dcd6c6', { stroke: INK, width: 3 });
    k.rect(82, -152, 14, 118, '#dcd6c6', { stroke: INK, width: 3 });
    // Main sign board
    k.rr(-108, -162, 216, 110, 6, '#1f3328', { stroke: '#d9c58e', width: 4 });
    k.rr(-100, -154, 200, 94, 4, null, { stroke: '#d9c58e88', width: 1.5 });
    k.text('OAKRIDGE ESTATES', 0, -124, {
      size: 18, font: 'Cardo', weight: 700, fill: '#f4ecd4', tracking: 1, small: true, quiet: true
    });
    k.rect(-72, -114, 144, 1.5, '#d9c58e88');
    k.text(limitText, 0, -88, {
      size: 17, font: 'Archivo Black', weight: 400, fill: TAPE_YELLOW, small: true, quiet: true
    });
    k.text('SECTION 4B ENFORCED', 0, -68, {
      size: 11, font: 'Inter', weight: 700, fill: '#cfd6df', small: true, quiet: true
    });
  });
}

/** Draws an early-morning suburban lawn crime scene backdrop with house, fence, and stakes. */
export function suburbanCrimeScene(k, { dawn = 0.5, includeTape = true } = {}) {
  // Cool procedural dawn sky
  k.bg(k.lin(0, 0, 0, 420, '#1e2c3e', '#4c657c', mix(0, 1, dawn) > 0.3 ? '#8aa1b0' : '#6c8094'));
  // Subtle morning mist band
  k.rect(0, 270, 1280, 140, k.lin(0, 270, 0, 410, '#cfdbe300', '#cfdbe344', '#cfdbe300'));
  // Distant suburban tree silhouettes
  for (let i = 0; i < 11; i++) {
    const tx = -40 + i * 135;
    const tr = 62 + rnd(i, 3) * 38;
    k.circle(tx, 340 - rnd(i, 4) * 30, tr, '#22332c');
  }
  // Colonial suburban house (left-centre background)
  k.layer({ x: 350, y: 375 }, () => {
    k.rect(-230, -170, 460, 170, '#cad0d4', { stroke: INK, width: 3 });
    // Clapboard siding lines
    for (let y = -152; y < 0; y += 18) k.rect(-228, y, 456, 2, '#9fa9b0', { alpha: 0.5 });
    // Pitched roof
    k.poly([[-256, -168], [0, -276], [256, -168]], '#37414a', { stroke: INK, width: 4 });
    k.rect(118, -258, 38, 76, '#6e493d', { stroke: INK, width: 3 });
    // Front door & glowing porch light
    k.rr(-32, -96, 64, 96, 4, '#2d4638', { stroke: INK, width: 3 });
    k.circle(0, -114, 28, k.rad(0, -114, 28, '#ffe7a066', '#ffe7a000'));
    k.circle(0, -114, 5, '#fff4cc');
    // Windows with shutters
    for (const wx of [-152, 100]) {
      k.rect(wx, -132, 66, 68, '#283848', { stroke: '#eef2f5', width: 4 });
      k.rect(wx + 31, -132, 4, 68, '#eef2f5');
      k.rect(wx, -100, 66, 4, '#eef2f5');
      k.rect(wx - 22, -132, 18, 68, '#2d4638', { stroke: INK, width: 2 });
      k.rect(wx + 70, -132, 18, 68, '#2d4638', { stroke: INK, width: 2 });
    }
  });
  // White picket fence across midground
  k.rect(0, 358, 1280, 8, '#dde2e6', { stroke: INK, width: 2 });
  k.rect(0, 394, 1280, 8, '#dde2e6', { stroke: INK, width: 2 });
  for (let fx = 10; fx < 1280; fx += 36) {
    k.poly([[fx, 422], [fx, 344], [fx + 10, 332], [fx + 20, 344], [fx + 20, 422]], '#eef2f5', { stroke: INK, width: 2 });
  }
  // Suburban manicured front lawn
  k.rect(0, 412, 1280, 308, k.lin(0, 412, 0, 720, '#3e6d43', '#274c2c', '#18331c'));
  // Mowing stripes
  for (let sx = 0; sx < 1280; sx += 120) {
    k.poly([[sx, 412], [sx + 60, 412], [sx + 10, 720], [sx - 50, 720]], '#ffffff', { alpha: 0.05 });
  }
  // Sidewalk edge at bottom
  k.rect(0, 646, 1280, 74, '#9ea6ad', { stroke: INK, width: 3 });
  for (let cx = 140; cx < 1280; cx += 240) k.line([[cx, 646], [cx - 32, 720]], '#6d757d', 3);
  // HOA Monument Sign on right
  hoaSign(k, 1080, 488, 0.92);
  // Yellow numbered evidence tent beside the offending blade
  k.layer({ x: 640, y: 582 }, () => {
    // Lone tall grass blade
    const sway = Math.sin(k.t * 2.2) * 3;
    k.ctx.beginPath();
    k.ctx.moveTo(-6, 0);
    k.ctx.quadraticCurveTo(-4 + sway * 0.4, -36, sway, -68);
    k.ctx.quadraticCurveTo(6 + sway * 0.4, -36, 6, 0);
    k.ctx.closePath();
    k.ink('#5fd154', { stroke: INK, width: 2 });
    // Evidence marker tent #1
    k.poly([[36, 2], [54, -38], [86, -38], [104, 2]], TAPE_YELLOW, { stroke: INK, width: 2.5 });
    k.text('1', 70, -10, { size: 22, font: 'Anton', weight: 400, fill: INK, small: true, quiet: true });
  });
  if (includeTape) {
    // Wooden crime-scene stakes + perimeter tape
    for (const [sx, sy] of [[120, 560], [520, 510], [880, 520], [1220, 565]]) {
      k.rect(sx - 5, sy - 70, 10, 74, '#9e7448', { stroke: INK, width: 2.5 });
    }
    crimeTape(k, 120, 504, 520, 456, { sag: 22 });
    crimeTape(k, 520, 456, 880, 464, { sag: 20 });
    crimeTape(k, 880, 464, 1220, 508, { sag: 22 });
  }
}

/** Draws a macro forensic brass vernier caliper measuring the lone 3.18 IN grass blade. */
export function macroCaliperScene(k, { jawProgress = 1, redLineProgress = 1, excessProgress = 1 } = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#0d141c', '#18242e', '#111b14'));
  k.grid({ gap: 48, color: '#ffffff0c', width: 1 });

  // Soil & neighboring compliant 2.85 IN grass blades (baseline y = 600)
  // Scale: 1.00 IN = 136 px -> 3.00 IN = 408 px (y = 192), 3.18 IN = 432.5 px (y = 167.5)
  const baseY = 588;
  const pxPerIn = 132;
  const limitY = baseY - 3.0 * pxPerIn; // 192
  const bladeTopY = baseY - 3.18 * pxPerIn; // 168.24

  // Background compliant grass blades
  for (let i = 0; i < 18; i++) {
    const gx = 90 + i * 66 + (rnd(i, 1) - 0.5) * 20;
    if (Math.abs(gx - 535) < 62) continue;
    const h = (2.55 + rnd(i, 2) * 0.38) * pxPerIn;
    const tilt = (rnd(i, 3) - 0.5) * 24 + Math.sin(k.t * 1.8 + i) * 4;
    k.ctx.beginPath();
    k.ctx.moveTo(gx - 9, baseY);
    k.ctx.quadraticCurveTo(gx - 3 + tilt * 0.5, baseY - h * 0.55, gx + tilt, baseY - h);
    k.ctx.quadraticCurveTo(gx + 9 + tilt * 0.5, baseY - h * 0.55, gx + 10, baseY);
    k.ctx.closePath();
    k.ink(k.lin(gx, baseY - h, gx, baseY, '#2e6b36', '#18381d'), { stroke: '#0c1f10', width: 2, alpha: 0.72 });
  }

  // Soil bed
  k.rect(0, baseY - 8, 1280, 140, k.lin(0, baseY, 0, 720, '#3a2c20', '#1c150f'), { stroke: INK, width: 3 });

  // The Suspect: towering lone Kentucky bluegrass blade at x = 535
  const sway = Math.sin(k.t * 2.4) * 3;
  k.circle(535, 340, 260, k.rad(535, 340, 260, '#5fd15426', '#5fd15400'));
  k.ctx.beginPath();
  k.ctx.moveTo(516, baseY);
  k.ctx.bezierCurveTo(514, baseY - 160, 520 + sway * 0.5, baseY - 310, 535 + sway, bladeTopY);
  k.ctx.bezierCurveTo(550 + sway * 0.5, baseY - 310, 556, baseY - 160, 554, baseY);
  k.ctx.closePath();
  k.ink(k.lin(516, bladeTopY, 556, baseY, '#7ef06c', '#3ea646', '#1f5e27'), { stroke: INK, width: 3.5 });
  // Central vein highlight
  k.line([[535, baseY - 8], [535 + sway * 0.5, baseY - 220], [535 + sway, bladeTopY + 14]], '#b6ff9e', 2.5, { alpha: 0.7 });

  // Statutory 3.00 IN red laser line
  const rl = clamp(redLineProgress);
  if (rl > 0) {
    const xEnd = mix(110, 1170, rl);
    k.line([[110, limitY], [xEnd, limitY]], RED, 3.5, { dash: [14, 8] });
    if (rl > 0.5) {
      k.rr(112, limitY - 36, 268, 30, 5, '#2b0b09e0', { stroke: RED, width: 2 });
      k.text('HOA LIMIT: 3.00 IN', 246, limitY - 15, {
        size: 19, font: 'Courier 10 Pitch', weight: 700, fill: '#ff8a80', small: true, quiet: true
      });
    }
  }

  // Machined Brass Vernier Caliper on the right side (x = 670)
  const jawY = mix(84, bladeTopY, clamp(jawProgress));
  const spineX = 710;
  // Main graduated brass spine
  k.rr(spineX, 86, 46, baseY - 76, 4, k.lin(spineX, 0, spineX + 46, 0, BRASS_HI, BRASS_MID, BRASS_LO), { stroke: INK, width: 3 });
  // Tick marks (0.00 to 3.50 IN)
  for (let q = 0; q <= 35; q++) {
    const ty = baseY - (q / 10) * pxPerIn;
    if (ty < 94) continue;
    const major = q % 10 === 0;
    const mid = q % 5 === 0;
    const tw = major ? 26 : mid ? 18 : 10;
    k.line([[spineX + 2, ty], [spineX + 2 + tw, ty]], INK, major ? 2.5 : 1.5);
    if (major) {
      k.text(`${(q / 10).toFixed(1)}`, spineX + 36, ty + 5, {
        size: 13, font: 'Courier 10 Pitch', weight: 700, fill: INK, small: true, quiet: true
      });
    }
  }
  // Fixed bottom jaw
  k.poly([
    [spineX, baseY - 16], [spineX + 46, baseY - 16], [spineX + 46, baseY + 12],
    [548, baseY + 12], [548, baseY], [spineX, baseY - 16]
  ], k.lin(548, baseY - 16, 756, baseY + 12, BRASS_HI, BRASS_MID, BRASS_LO), { stroke: INK, width: 3 });
  // Sliding upper vernier carriage + jaw
  k.poly([
    [542, jawY], [spineX + 54, jawY], [spineX + 54, jawY - 38],
    [spineX - 8, jawY - 38], [576, jawY - 16], [542, jawY]
  ], k.lin(542, jawY - 38, 760, jawY, BRASS_HI, BRASS_MID, BRASS_LO), { stroke: INK, width: 3 });
  // Brass thumb wheel
  k.circle(spineX + 58, jawY - 18, 12, BRASS_MID, { stroke: INK, width: 2.5 });
  k.line([[535 + sway, bladeTopY], [544, jawY]], '#ffffff', 2, { alpha: 0.6 });

  // Forensic readout panel on the right
  const ex = clamp(excessProgress);
  if (ex > 0) {
    k.layer({ x: 840, y: 158, alpha: ex }, () => {
      k.rr(0, 0, 360, 260, 10, '#0a0f15e8', { stroke: BRASS_MID, width: 3 });
      k.rect(0, 0, 360, 42, '#1b2633');
      k.text('FORENSIC TURF REPORT', 180, 28, {
        size: 20, font: 'Archivo Black', weight: 400, fill: TAPE_YELLOW
      });
      k.text('MEASURED BLADE', 24, 82, { size: 17, font: 'Courier 10 Pitch', fill: '#9fb0c2', align: 'left', small: true, quiet: true });
      k.text('3.18 IN', 336, 86, { size: 32, font: 'Anton', weight: 400, fill: '#7ef06c', align: 'right' });
      k.line([[24, 104], [336, 104]], '#ffffff22', 1.5);
      k.text('STATUTORY MAX', 24, 140, { size: 17, font: 'Courier 10 Pitch', fill: '#9fb0c2', align: 'left', small: true, quiet: true });
      k.text('3.00 IN', 336, 144, { size: 30, font: 'Anton', weight: 400, fill: '#e8edf2', align: 'right' });
      k.line([[24, 162], [336, 162]], '#ffffff22', 1.5);
      k.rr(20, 178, 320, 62, 6, '#3a100e', { stroke: RED, width: 2.5 });
      k.text('EXCESS', 36, 217, { size: 22, font: 'Courier 10 Pitch', weight: 700, fill: '#ff9b93', align: 'left' });
      k.text('+0.18 IN', 324, 222, { size: 38, font: 'Anton', weight: 400, fill: '#ff5247', align: 'right' });
    });
    // Excess bracket between 3.00 IN and 3.18 IN
    k.line([[474, bladeTopY], [492, bladeTopY], [492, limitY], [474, limitY]], '#ff5247', 3.5);
    k.text('0.18 IN', 462, (bladeTopY + limitY) / 2 + 8, {
      size: 24, font: 'Anton', weight: 400, fill: '#ff5247', align: 'right'
    });
  }
}

/** Draws Exhibit B: an unauthorized beige suburban mailbox with swatch card and evidence tent. */
export function exhibitMailbox(k, x, y, s = 1) {
  k.layer({ x, y, scale: s }, () => {
    // Wooden post
    k.rect(-18, -160, 36, 160, '#7c5a3c', { stroke: INK, width: 3.5 });
    k.rect(-72, -166, 144, 18, '#66492f', { stroke: INK, width: 3 });
    // Unauthorized BEIGE mailbox body
    k.rr(-84, -258, 168, 94, [42, 42, 6, 6], k.lin(0, -258, 0, -164, '#dfd2b8', '#c8b694', '#a89573'), { stroke: INK, width: 4 });
    // Front door arch
    k.rr(-84, -258, 62, 94, [38, 10, 4, 4], '#b5a280', { stroke: INK, width: 3.5 });
    k.circle(-54, -214, 7, '#5a4e3c', { stroke: INK, width: 2 });
    // Red flag
    k.rect(42, -238, 10, 56, RED, { stroke: INK, width: 2 });
    k.rect(42, -242, 34, 20, RED, { stroke: INK, width: 2 });
    // Swatch comparison card hanging beside it
    k.layer({ x: 146, y: -185, rot: 4 }, () => {
      k.rr(-88, -74, 176, 148, 8, '#121820', { stroke: '#d9c58e', width: 2.5 });
      k.text('COLOR AUDIT', 0, -48, { size: 16, font: 'Archivo Black', weight: 400, fill: TAPE_YELLOW, small: true, quiet: true });
      k.rr(-72, -36, 62, 48, 4, '#f3efe4', { stroke: INK, width: 2 });
      k.text('EGGSHELL', -41, 30, { size: 12, font: 'Courier 10 Pitch', weight: 700, fill: '#9fe6a0', small: true, quiet: true });
      k.text('OK', -41, 48, { size: 14, font: 'Anton', weight: 400, fill: '#9fe6a0', small: true, quiet: true });
      k.rr(10, -36, 62, 48, 4, '#cbb996', { stroke: RED, width: 3 });
      k.text('BEIGE', 41, 30, { size: 12, font: 'Courier 10 Pitch', weight: 700, fill: '#ff7a70', small: true, quiet: true });
      k.text('ILLEGAL', 41, 48, { size: 14, font: 'Anton', weight: 400, fill: '#ff7a70', small: true, quiet: true });
    });
    // Yellow evidence tent
    k.poly([[-122, 0], [-96, -54], [-54, -54], [-28, 0]], TAPE_YELLOW, { stroke: INK, width: 3 });
    k.text('B', -75, -14, { size: 32, font: 'Anton', weight: 400, fill: INK, small: true, quiet: true });
  });
}

/** Draws a clear forensic evidence bag containing a dandelion or document, anchored at centre. */
export function evidenceBag(k, x, y, s = 1, { label = 'EXHIBIT C', sub = 'UNLICENSED DANDELION', rot = 0 } = {}) {
  k.layer({ x, y, scale: s, rot }, () => {
    // Translucent plastic pouch
    k.rr(-118, -150, 236, 300, 10, '#dfe9f230', { stroke: '#e8f2faaa', width: 3 });
    // Zip-lock seal strip at top
    k.rect(-116, -122, 232, 12, '#d9362b', { alpha: 0.85 });
    k.line([[-116, -110], [116, -110]], '#ffffffaa', 2);
    // Dandelion inside the bag
    k.layer({ x: 0, y: 78, rot: -12 }, () => {
      k.line([[0, 0], [8, -124]], '#4d9c44', 7);
      // Leaves
      k.poly([[0, -14], [-42, -32], [-18, -44], [2, -26]], '#3c8536', { stroke: INK, width: 2 });
      k.poly([[4, -22], [44, -42], [20, -54], [4, -34]], '#3c8536', { stroke: INK, width: 2 });
      // Golden flower head
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        k.ellipse(8 + Math.cos(a) * 18, -132 + Math.sin(a) * 18, 12, 5, '#ffd23f', { stroke: '#b58412', width: 1 });
      }
      k.circle(8, -132, 13, '#f2a81d');
    });
    // White evidence tag card at bottom
    k.rr(-96, 62, 192, 68, 4, '#f5f1e6', { stroke: INK, width: 2.5 });
    k.rect(-96, 62, 192, 22, RED);
    k.text(label, 0, 79, { size: 15, font: 'Archivo Black', weight: 400, fill: '#ffffff', small: true, quiet: true });
    k.text(sub, 0, 108, { size: 13, font: 'Courier 10 Pitch', weight: 700, fill: INK, small: true, quiet: true });
    // Specular plastic sheen
    k.poly([[-96, -98], [-44, -98], [-86, 40], [-104, 40]], '#ffffff', { alpha: 0.14 });
  });
}

/** Draws a panelled mahogany HOA courtroom bench or witness stand with brass plaque. */
export function courtroomBench(k, x, y, w, h, { plaque = '' } = {}) {
  k.rect(x, y, w, h, k.lin(0, y, 0, y + h, MAHOGANY_HI, MAHOGANY_MID, MAHOGANY_LO), { stroke: INK, width: 4 });
  // Moulded top rail
  k.rr(x - 12, y - 16, w + 24, 22, 5, '#8f4f2d', { stroke: INK, width: 4 });
  // Recessed panels
  const count = Math.max(1, Math.round(w / 185));
  const pw = (w - 24) / count;
  for (let i = 0; i < count; i++) {
    k.rr(x + 18 + i * pw, y + 22, pw - 14, h - 42, 6, null, { stroke: BRASS_MID, width: 3, alpha: 0.5 });
  }
  if (plaque) {
    const tw = Math.min(w - 36, k.measure(plaque, { size: 22, font: 'Cardo', weight: 700 }) + 40);
    k.rr(x + w / 2 - tw / 2, y + 28, tw, 38, 4, k.lin(0, y + 28, 0, y + 66, BRASS_HI, BRASS_MID), { stroke: INK, width: 2.5 });
    k.text(plaque, x + w / 2, y + 54, {
      size: 22, font: 'Cardo', weight: 700, fill: INK, max: tw - 16, small: true, quiet: true
    });
  }
}

/** Draws a mahogany judge's gavel and sound block; swing 0 is raised, 1 is struck. */
export function gavelRig(k, x, y, s = 1, { swing = 1, impact = 0 } = {}) {
  k.layer({ x, y, scale: s }, () => {
    // Sound block
    k.rr(-78, 0, 156, 26, 7, MAHOGANY_LO, { stroke: INK, width: 3.5 });
    k.ellipse(0, 0, 74, 11, MAHOGANY_HI, { stroke: INK, width: 3.5 });
    // Impact shockwave
    if (impact > 0 && impact < 1) {
      k.ellipse(0, 0, 74 + impact * 110, 12 + impact * 22, null, { stroke: TAPE_YELLOW, width: 6 * (1 - impact), alpha: 1 - impact });
    }
    // Gavel pivoting from right handle
    k.layer({ x: 145, y: -22, rot: mix(52, 0, clamp(swing)) }, () => {
      k.rr(-158, 10, 170, 20, 9, MAHOGANY_HI, { stroke: INK, width: 3.5 });
      k.rr(-196, -32, 70, 82, 12, MAHOGANY_MID, { stroke: INK, width: 4 });
      k.rect(-198, -22, 74, 9, BRASS_HI, { stroke: INK, width: 2.5 });
      k.rect(-198, 30, 74, 9, BRASS_HI, { stroke: INK, width: 2.5 });
    });
  });
}

/** Draws the official Oakridge Meteorological Saturday Rain Log with animated VERIFIED stamp. */
export function rainLogDocument(k, x, y, s = 1, { stampProgress = 1, rot = 0 } = {}) {
  k.layer({ x, y, scale: s, rot }, () => {
    // Clipboard backing
    k.rr(-142, -184, 284, 368, 12, '#4a3525', { stroke: INK, width: 4 });
    k.rr(-44, -198, 88, 28, 6, BRASS_MID, { stroke: INK, width: 3 });
    // Paper sheet
    k.rect(-126, -162, 252, 328, '#f6f2e7', { stroke: INK, width: 2.5 });
    k.text('METEOROLOGICAL LOG', 0, -132, { size: 17, font: 'Archivo Black', weight: 400, fill: '#1a2736', small: true, quiet: true });
    k.text('OAKRIDGE STATION #04', 0, -112, { size: 12, font: 'Courier 10 Pitch', weight: 700, fill: '#4c5c6e', small: true, quiet: true });
    k.line([[-106, -102], [106, -102]], '#1a2736', 2);
    // Rainfall bar chart (Thu, Fri, SAT, Sun)
    const bars = [
      ['THU', 0.1, '#7a94ad'],
      ['FRI', 0.15, '#7a94ad'],
      ['SAT', 1.42, '#2b6cb0'],
      ['SUN', 0.05, '#7a94ad']
    ];
    bars.forEach(([day, val, col], i) => {
      const bx = -84 + i * 56;
      const bh = Math.max(8, val * 84);
      k.rect(bx - 16, 28 - bh, 32, bh, col, { stroke: INK, width: 2 });
      k.text(day, bx, 48, { size: 13, font: 'Courier 10 Pitch', weight: 700, fill: INK, small: true, quiet: true });
    });
    k.line([[-106, 28], [106, 28]], INK, 2);
    k.text('SAT 08:00: 1.42 IN RAIN', 0, 82, { size: 16, font: 'Courier 10 Pitch', weight: 700, fill: '#1a4971', small: true, quiet: true });
    k.text('MOWING ADVISORY: UNSAFE', 0, 106, { size: 14, font: 'Inter', weight: 800, fill: RED, small: true, quiet: true });
    // VERIFIED stamp
    const sp = clamp(stampProgress);
    if (sp > 0) {
      k.layer({ x: 18, y: -20, rot: -14, scale: mix(2.2, 1, sp), alpha: sp }, () => {
        k.rr(-84, -26, 168, 52, 6, null, { stroke: RED, width: 5 });
        k.text('VERIFIED', 0, 12, { size: 34, font: 'Anton', weight: 400, fill: RED, tracking: 3, small: true, quiet: true });
      });
    }
  });
}

/** Draws the bullet-time rotating forensic grass blade and spotlight telemetry readouts. */
export function spotlightTelemetry(k, { angle = 0, reveal = 1 } = {}) {
  const u = clamp(reveal);
  // Cone spotlight from top centre
  k.poly([[520, 0], [760, 0], [920, 720], [360, 720]], k.lin(640, 0, 640, 720, '#fff4cc38', '#fff4cc0a'), { alpha: u });
  // Rotating turntable ring
  k.ellipse(640, 528, 170, 32, '#0d141c99', { stroke: BRASS_MID, width: 3, alpha: u });
  k.arc(640, 528, 140, -60 + angle * 40, 60 + angle * 40, { stroke: TAPE_YELLOW, width: 2.5, alpha: 0.7 * u });

  // Rotating 3D-illusion Kentucky bluegrass blade
  const spinX = Math.cos(angle);
  const wScale = 0.28 + 0.72 * Math.abs(spinX);
  const baseY = 524;
  const limitY = 236;
  const topY = 212;
  k.layer({ x: 640, y: 0, alpha: u }, () => {
    k.ctx.beginPath();
    k.ctx.moveTo(-18 * wScale, baseY);
    k.ctx.bezierCurveTo(-22 * wScale, 390, -10 * wScale, 285, 4 * spinX, topY);
    k.ctx.bezierCurveTo(16 * wScale, 285, 22 * wScale, 390, 18 * wScale, baseY);
    k.ctx.closePath();
    k.ink(k.lin(-20, topY, 20, baseY, '#8ef57d', '#3ba644', '#1b5723'), { stroke: INK, width: 3 });
    k.line([[0, baseY - 6], [2 * spinX, topY + 14]], '#c8ffb8', 2.5, { alpha: 0.75 });
  });

  // Statutory red plane ring at 3.00 IN
  k.line([[440, limitY], [840, limitY]], RED, 3, { dash: [10, 6], alpha: u });

  // Clean non-overlapping telemetry cards (safe inside 2.39 letterbox: y = 92..628)
  const card = (x, y, label, val, col) => {
    k.rr(x, y, 344, 74, 8, '#0b1118e6', { stroke: col, width: 2.5, alpha: u });
    k.text(label, x + 16, y + 25, { size: 15, font: 'Courier 10 Pitch', weight: 700, fill: '#b8c6d6', align: 'left', alpha: u, small: true, quiet: true });
    k.text(val, x + 16, y + 59, { size: 30, font: 'Anton', weight: 400, fill: col, align: 'left', max: 312, alpha: u });
  };
  card(74, 136, 'BLADE HEIGHT', 'BLADE HEIGHT: 3.18 IN', '#7ef06c');
  card(74, 228, 'HOA STATUTE 4B', 'LIMIT: 3.00 IN', '#f4f6f8');
  card(74, 320, 'VIOLATION DELTA', 'EXCESS: 0.18 IN', '#ff5a4f');
  // Connector lines from telemetry to blade
  k.line([[418, 173], [636, topY]], '#7ef06c', 2, { alpha: 0.75 * u });
  k.line([[418, 265], [520, limitY]], '#f4f6f8', 2, { alpha: 0.65 * u });
  k.line([[418, 357], [608, (topY + limitY) / 2]], '#ff5a4f', 2, { alpha: 0.75 * u });
}

/** Draws a defiant golden dandelion sprouting to 3.20 IN behind the HOA sign. */
export function stingerDandelion(k, x, y, s = 1, { sprout = 1, showMeasure = 0 } = {}) {
  const u = clamp(sprout);
  const stemH = mix(18, 224, u);
  k.layer({ x, y, scale: s }, () => {
    const sway = Math.sin(k.t * 3.1) * 5 * u;
    // Leaves at base
    k.poly([[0, 0], [-48 * u, -24 * u], [-20 * u, -42 * u], [0, -14 * u]], '#3c8536', { stroke: INK, width: 2.5 });
    k.poly([[0, 0], [48 * u, -24 * u], [20 * u, -42 * u], [0, -14 * u]], '#3c8536', { stroke: INK, width: 2.5 });
    // Stem
    k.ctx.beginPath();
    k.ctx.moveTo(0, 0);
    k.ctx.quadraticCurveTo(sway * 0.5, -stemH * 0.5, sway, -stemH);
    k.ink(null, { stroke: '#52ad47', width: 9 });
    // Flower head
    const r = mix(4, 28, u);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + k.t * 0.2;
      k.ellipse(sway + Math.cos(a) * r * 0.85, -stemH + Math.sin(a) * r * 0.85, r * 0.52, r * 0.22, '#ffd23f', { stroke: '#b88412', width: 1.2 });
    }
    k.circle(sway, -stemH, r * 0.55, '#f5a623', { stroke: INK, width: 2 });
    // Measurement callout
    if (showMeasure > 0) {
      const m = clamp(showMeasure);
      k.line([[-96, -stemH], [sway - 28, -stemH]], RED, 3, { dash: [8, 5], alpha: m });
      k.rr(-248, -stemH - 26, 152, 48, 6, '#1a0a0ae8', { stroke: RED, width: 2.5, alpha: m });
      k.text('3.20 IN', -172, -stemH + 10, { size: 32, font: 'Anton', weight: 400, fill: '#ff5a4f', alpha: m });
    }
  });
}
