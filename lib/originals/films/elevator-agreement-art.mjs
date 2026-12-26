// Custom vector art helpers for THE ELEVATOR AGREEMENT (browser-safe ESM, pure in k.t).

const INK = '#16110d';
const BRASS_HI = '#f0d58c';
const BRASS = '#c89e48';
const BRASS_LO = '#7c5b20';
const WOOD_HI = '#6b3d24';
const WOOD = '#472515';
const WOOD_LO = '#261209';
const PARCHMENT = '#f2e8cf';
const CRIMSON = '#c82d25';
const TEAL = '#1a2d36';
const MONO = 'DejaVu Sans Mono';
const SERIF = 'GFS Baskerville';

/** Draws a polyline via k.trace and places an arrowhead at the tip using cumulative arc length. */
export function traceArrow(k, pts, u, color = '#d4af55', width = 4, headSize = 14) {
  const q = k.clamp(u);
  if (q <= 0.005 || pts.length < 2) return pts[0];
  const tip = k.trace(pts, q, color, width);
  const segs = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  if (total <= 1e-4) return tip;
  let target = total * q;
  let idx = segs.length - 1;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] + 1e-6) { idx = i; break; }
    target -= segs[i];
  }
  const [x0, y0] = pts[idx];
  const [x1, y1] = pts[idx + 1];
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  k.poly([
    tip,
    [tip[0] + Math.cos(a1) * headSize, tip[1] + Math.sin(a1) * headSize],
    [tip[0] + Math.cos(a2) * headSize, tip[1] + Math.sin(a2) * headSize]
  ], color);
  return tip;
}

/** Draws brushed brass Art-Deco elevator doors parting horizontally by open (0..1). */
export function brassDoors(k, { open = 0, x = 0, y = 0, w = 1280, h = 720 } = {}) {
  const half = w / 2;
  const slide = k.clamp(open) * half;
  k.layer({ clip: [x, y, w, h] }, () => {
    for (const side of [-1, 1]) {
      const dx = side < 0 ? x - slide : x + half + slide;
      k.rect(dx, y, half, h, k.lin(dx, y, dx + half, y, BRASS_LO, BRASS, BRASS_HI, BRASS, BRASS_LO), { stroke: INK, width: 4 });
      // Subtle vertical brushed-metal sheen lines
      for (let i = 1; i < 8; i++) {
        const lx = dx + (half * i) / 8;
        k.line([[lx, y + 6], [lx, y + h - 6]], i % 2 ? '#ffffff1a' : '#00000018', 2);
      }
      // Art-Deco inset panel & chevron motif
      const pad = Math.max(18, half * 0.11);
      k.rect(dx + pad, y + pad * 1.1, half - pad * 2, h - pad * 2.2, null, { stroke: '#4d3612', width: 3 });
      k.rect(dx + pad + 8, y + pad * 1.1 + 8, half - (pad + 8) * 2, h - (pad * 1.1 + 8) * 2, null, { stroke: '#fff3c466', width: 2 });
      const mx = dx + half / 2;
      const my = y + h * 0.24;
      k.line([[mx - half * 0.2, my + 24], [mx, my], [mx + half * 0.2, my + 24]], '#4d361288', 3);
      k.line([[mx - half * 0.14, my + 38], [mx, my + 18], [mx + half * 0.14, my + 38]], '#fff3c466', 2);
      // Rubber door bumper along center seam
      const seamX = side < 0 ? dx + half - 6 : dx;
      k.rect(seamX, y, 6, h, '#1b1612');
    }
  });
}

/** Draws a glowing Art-Deco half-moon brass floor-indicator dial (floors 1 through 14). */
export function floorDial(k, x, y, { floor = 1, scale = 1, alert = false } = {}) {
  const fl = k.clamp(floor, 1, 14);
  const fInt = Math.round(fl);
  const deg = -78 + ((fl - 1) / 13) * 156; // clockwise from 12 o'clock (-78 deg to +78 deg)
  k.layer({ x, y, scale }, () => {
    // Outer brass arch
    k.ctx.save();
    k.ctx.beginPath();
    k.ctx.arc(0, 18, 126, Math.PI, 0);
    k.ctx.lineTo(126, 36);
    k.ctx.lineTo(-126, 36);
    k.ctx.closePath();
    k.ink(k.lin(-126, -108, 126, 36, BRASS_LO, BRASS_HI, BRASS_LO), { stroke: INK, width: 4 });
    k.ctx.restore();

    // Dark recessed dial face
    k.ctx.save();
    k.ctx.beginPath();
    k.ctx.arc(0, 18, 112, Math.PI, 0);
    k.ctx.lineTo(112, 26);
    k.ctx.lineTo(-112, 26);
    k.ctx.closePath();
    k.ink(alert ? '#2b0d0d' : '#121619', { stroke: BRASS, width: 2.5 });
    k.ctx.restore();

    // Illuminated Art-Deco scale arc (k.arc: 0 deg = 12 o'clock, clockwise)
    k.arc(0, 18, 96, -78, 78, { stroke: alert ? '#ff554488' : '#d4af5566', width: 4 });
    k.arc(0, 18, 74, -78, deg, { stroke: alert ? '#ff4a3a' : '#ffcf5a', width: 4 });

    // Floor ticks and numerals 1..14
    for (let n = 1; n <= 14; n++) {
      const a = (-78 + ((n - 1) / 13) * 156) * Math.PI / 180;
      const sx = Math.sin(a), cy = -Math.cos(a);
      const active = n === fInt;
      k.line([[sx * 82, 18 + cy * 82], [sx * 95, 18 + cy * 95]], active ? '#fff0b8' : BRASS, active ? 3.5 : 2);
      if (active || n === 1 || n === 7 || n === 11 || n === 14) {
        if (active) k.circle(sx * 101, 18 + cy * 101, 11, alert ? '#ff4a3a55' : '#ffcf5a44');
        k.text(String(n), sx * 101, 18 + cy * 101 + 4, {
          size: active ? 14 : 11, font: MONO, weight: 700,
          fill: active ? (alert ? '#ff8a7a' : '#fff2b2') : '#c8b07a',
          small: true, quiet: true
        });
      }
    }

    // Sweeping brass needle
    const nr = deg * Math.PI / 180;
    k.line([[0, 18], [Math.sin(nr) * 76, 18 - Math.cos(nr) * 76]], alert ? '#ff5544' : '#ffe28a', 4);
    k.circle(0, 18, 13, k.rad(-3, 14, 14, BRASS_HI, BRASS_LO), { stroke: INK, width: 2.5 });

    // Crisp etched readout plaque
    k.rr(-38, -28, 76, 30, 5, '#0b0e10', { stroke: alert ? '#ff5544' : BRASS, width: 2 });
    k.text(`FL ${fInt}`, 0, -8, {
      size: 16, font: MONO, weight: 700,
      fill: alert ? '#ff6a5a' : '#ffe082', small: true, quiet: true
    });
  });
}

/** Draws a one-point perspective office hallway seen through open elevator doors. */
export function corridorOutside(k, { showMarkers = true } = {}) {
  // Deep corridor walls, floor, ceiling
  k.rect(0, 0, 1280, 720, '#1e272e');
  k.poly([[0, 0], [1280, 0], [790, 265], [490, 265]], k.lin(0, 0, 0, 265, '#3b4a54', '#1d252b'));
  k.poly([[0, 720], [1280, 720], [790, 515], [490, 515]], k.lin(0, 515, 0, 720, '#2c363e', '#515e66'));
  // Left & right office walls with doors
  k.poly([[0, 0], [490, 265], [490, 515], [0, 720]], k.lin(0, 0, 490, 0, '#5a6870', '#2b353c'));
  k.poly([[1280, 0], [790, 265], [790, 515], [1280, 720]], k.lin(1280, 0, 790, 0, '#5a6870', '#2b353c'));
  // Far end window glow
  k.rect(490, 265, 300, 250, k.lin(490, 265, 490, 515, '#7fa6b8', '#3e5966'));
  k.rect(520, 285, 240, 150, '#b5dce8', { alpha: 0.45 });
  // Fluorescent ceiling strips receding
  for (let i = 0; i < 4; i++) {
    const u = (i + 0.5) / 4;
    const y = k.mix(80, 255, u);
    const w = k.mix(220, 60, u);
    k.rr(640 - w / 2, y, w, 10 - u * 5, 3, '#e8f6ff', { alpha: 0.75 });
  }
  if (showMarkers) {
    for (const [label, y] of [['18 M', 530], ['12 M', 575], ['6 M', 630]]) {
      const hw = k.mix(90, 240, (y - 515) / 205);
      k.line([[640 - hw, y], [640 + hw, y]], '#ffd23f66', 2, { dash: [8, 6] });
      k.text(label, 640 + hw - 26, y - 5, { size: 12, font: MONO, fill: '#ffd23faa', small: true, quiet: true });
    }
  }
}

/** Draws the wood-paneled diplomatic elevator cabin in one-point perspective with brass doors and dial. */
export function diplomaticCabin(k, { floor = 1, open = 0, outside, alert = false, lightPulse = 0 } = {}) {
  const hw = 350, top = 112, bot = 568, l = 640 - hw, r = 640 + hw, far = 1600;
  k.rect(-far, -far, 1280 + far * 2, 720 + far * 2, WOOD_LO);

  // Coffered mahogany ceiling
  k.poly([[-far, -far], [1280 + far, -far], [r, top], [l, top]], k.lin(0, 0, 0, top, '#1a0c06', '#3d2012'));
  // Marble checkerboard diplomatic floor
  k.poly([[-far, 720 + far], [1280 + far, 720 + far], [r, bot], [l, bot]], k.lin(0, bot, 0, 720, '#3a352c', '#181512'));
  for (let i = -3; i <= 3; i++) {
    k.line([[640 + i * 95, bot], [640 + i * 260, 760]], '#c89e482a', 2);
  }
  for (let j = 1; j <= 4; j++) {
    const y = k.mix(bot, 720, (j / 4) ** 1.35);
    k.line([[l - j * 140, y], [r + j * 140, y]], '#c89e4824', 2);
  }

  // Side wood-paneled walls with brass rails
  for (const s of [-1, 1]) {
    const edge = s < 0 ? l : r;
    const out = 640 + s * (640 + far);
    k.poly([[out, -far], [edge, top], [edge, bot], [out, 720 + far]],
      k.lin(edge, 0, edge + s * 460, 0, WOOD_HI, WOOD, WOOD_LO), { stroke: INK, width: 4 });
    // Vertical wainscot molding ribs
    for (let i = 1; i < 5; i++) {
      const u = i / 5;
      const x = edge + s * u * u * 640;
      k.line([[x, top - u * u * 260], [x, bot + u * u * 340]], '#1a0c06', 3 + u * 4);
      k.line([[x + s * 5, top - u * u * 260], [x + s * 5, bot + u * u * 340]], '#9e623833', 2);
    }
    // Polished brass handrail
    k.line([[edge, 422], [640 + s * 780, 588]], BRASS_HI, 13);
    k.line([[edge, 429], [640 + s * 780, 598]], BRASS_LO, 5);
  }

  // Back mahogany wall & doorway frame
  k.rect(l, top, hw * 2, bot - top, k.lin(l, 0, r, 0, WOOD, WOOD_HI, WOOD), { stroke: INK, width: 5 });
  // Decorative wall trim panels beside doorway
  const dw = 206, dt = bot - 368;
  k.rect(l + 18, dt + 14, (640 - dw) - l - 34, 340, null, { stroke: '#c89e4866', width: 2 });
  k.rect(640 + dw + 16, dt + 14, r - (640 + dw) - 34, 340, null, { stroke: '#c89e4866', width: 2 });

  // Doorway recess + outside view + brass doors
  k.rect(640 - dw, dt, dw * 2, 368, '#0b0e10');
  k.layer({ clip: [640 - dw, dt, dw * 2, 368] }, () => {
    if (open > 0.005 && outside) outside(k);
    brassDoors(k, { open, x: 640 - dw, y: dt, w: dw * 2, h: 368 });
  });
  k.rect(640 - dw - 9, dt - 9, dw * 2 + 18, 377, null, { stroke: BRASS, width: 9 });
  k.rect(640 - dw - 13, dt - 13, dw * 2 + 26, 385, null, { stroke: INK, width: 3 });

  // Art-Deco floor indicator dial above doorway
  floorDial(k, 640, dt - 42, { floor, scale: 0.56, alert });

  // Side brass button panel
  const bx = r - 48;
  k.rr(bx - 24, 306, 48, 148, 6, k.lin(bx - 24, 306, bx + 24, 454, BRASS_HI, BRASS, BRASS_LO), { stroke: INK, width: 3 });
  for (let i = 0; i < 4; i++) {
    k.circle(bx - 9, 326 + i * 22, 5.5, i === 1 ? '#ffe082' : '#2a2016', { stroke: INK, width: 1.5 });
    k.circle(bx + 9, 326 + i * 22, 5.5, '#2a2016', { stroke: INK, width: 1.5 });
  }
  k.circle(bx - 9, 430, 8, '#3b5c49', { stroke: INK, width: 2 });
  k.circle(bx + 9, 430, 8, CRIMSON, { stroke: INK, width: 2 });

  // Warm recessed ceiling fixture (or gentle crimson alert tint < 1.5 Hz)
  const glow = alert ? '#ff4a3a' : '#fff0c4';
  const alpha = alert ? 0.45 + 0.3 * lightPulse : 0.85;
  k.rr(490, top - 30, 300, 16, 8, glow, { alpha });
  k.ellipse(640, top + 4, 340, 84, k.rad(640, top + 4, 340, alert ? '#ff3a2844' : '#ffe8a844', '#00000000'));
}

/** Draws the overhead Cold War diplomatic summit tactical map showing NEUTRAL ZONE: 64 CM. */
export function neutralZoneMap(k, { progress = 1, shift = 0 } = {}) {
  k.bg('#0f1c22');
  k.grid({ gap: 40, color: '#2b4a5644', width: 1 });

  // Map outer frame
  k.rr(64, 44, 1152, 608, 10, '#13242c', { stroke: BRASS, width: 4 });
  k.rr(76, 56, 1128, 584, 6, null, { stroke: '#d4af5544', width: 2 });

  // Header classification bar
  k.text('ARTICLE II  ·  ELEVATOR SUMMIT TACTICAL SCHEMATIC', 640, 96, {
    size: 23, font: MONO, weight: 700, fill: BRASS_HI, tracking: 3
  });

  // Top-down elevator cabin floorplan (centered)
  const cx = 640, cy = 365, cw = 580, ch = 360;
  k.rect(cx - cw / 2, cy - ch / 2, cw, ch, '#1c313b', { stroke: BRASS_HI, width: 5 });
  // Brass doors at top of schematic
  k.rect(cx - 140, cy - ch / 2 - 8, 280, 16, BRASS, { stroke: INK, width: 2 });
  k.text('BRASS DOORS (NORTH)', cx, cy - ch / 2 - 18, { size: 15, font: MONO, fill: '#b9d1dc', small: true, quiet: true });

  // Demilitarized neutral zone band down the center
  const zw = 180;
  k.rect(cx - zw / 2, cy - ch / 2 + 6, zw, ch - 12, '#c82d2522');
  k.line([[cx - zw / 2, cy - ch / 2 + 6], [cx - zw / 2, cy + ch / 2 - 6]], '#ff6a5a', 3, { dash: [12, 8] });
  k.line([[cx + zw / 2, cy - ch / 2 + 6], [cx + zw / 2, cy + ch / 2 - 6]], '#ff6a5a', 3, { dash: [12, 8] });

  // Top-down diplomat icons: Matthew (left) and Kyle (right)
  const mx = cx - 190, kx = cx + 190 - shift * 18;
  const drawHead = (x, y, label, coat, hair) => {
    k.layer({ x, y }, () => {
      k.ellipse(0, 6, 62, 34, '#00000055');
      k.ellipse(0, 0, 58, 30, coat, { stroke: BRASS_HI, width: 3 });
      k.circle(0, -2, 26, hair, { stroke: INK, width: 3 });
      k.ellipse(0, -28, 7, 5, '#d8a982'); // nose pointing north toward doors
      k.text(label, 0, 54, { size: 18, font: MONO, weight: 700, fill: PARCHMENT, small: true, quiet: true });
    });
  };
  drawHead(mx, cy + 28, 'MATTHEW', '#2d4b63', '#6b492e');
  drawHead(kx, cy + 28, 'KYLE', '#5d4a36', '#4a311f');

  // Kyle's briefcase inching toward the DMZ border
  k.rr(kx - 78, cy + 6, 22, 46, 4, '#7a4a24', { stroke: BRASS_HI, width: 2 });
  k.text('BRIEFCASE', kx - 67, cy + 72, { size: 13, font: MONO, fill: '#ffcf5a', small: true, quiet: true });

  // Gaze vectors pointing strictly North toward floor dial
  traceArrow(k, [[mx, cy - 10], [mx, cy - 140]], progress, '#7fe3c0', 3.5, 12);
  traceArrow(k, [[kx, cy - 10], [kx, cy - 140]], progress, '#7fe3c0', 3.5, 12);

  // Caliper measurement arrows across the 64 cm Neutral Zone
  const calY = cy - 30;
  traceArrow(k, [[cx - 10, calY], [cx - zw / 2 + 4, calY]], progress, '#ff6a5a', 4, 13);
  traceArrow(k, [[cx + 10, calY], [cx + zw / 2 - 4, calY]], progress, '#ff6a5a', 4, 13);

  // Bold Neutral Zone callout plaque
  k.rr(cx - 165, cy - 110, 330, 56, 8, '#0b1419e8', { stroke: '#ff6a5a', width: 3 });
  k.text('NEUTRAL ZONE: 64 CM', cx, cy - 73, { size: 26, font: MONO, weight: 700, fill: '#ffcf5a' });

  // Side legend notes (small decorative telemetry)
  k.text('GAZE VECTOR: 0° NORTH', 110, 210, { size: 15, font: MONO, fill: '#7fe3c0', align: 'left', small: true, quiet: true });
  k.text('EYE CONTACT: 0.0%', 110, 240, { size: 15, font: MONO, fill: '#7fe3c0', align: 'left', small: true, quiet: true });
  k.text('SHOULDER BUFFER: 64 CM', 970, 210, { size: 15, font: MONO, fill: '#ffcf5a', align: 'left', small: true, quiet: true });
  k.text('SMALL TALK: FORBIDDEN', 970, 240, { size: 15, font: MONO, fill: '#ff6a5a', align: 'left', small: true, quiet: true });
}

/** Draws a Cold War DEFCON-style Etiquette Alert meter (level 5 = calm down to 1 = small talk crisis). */
export function defconMeter(k, x, y, { level = 5, scale = 1, pulse = 0 } = {}) {
  const levels = [
    [1, 'SMALL TALK IMMINENT', '#ff3b30'],
    [2, 'THROAT CLEARED', '#ff7b29'],
    [3, 'BRIEFCASE SHIFT', '#ffcf33'],
    [4, 'SILENT TENSION', '#5cc8ff'],
    [5, 'TOTAL SILENCE', '#44d68c']
  ];
  k.layer({ x, y, scale }, () => {
    k.rr(-168, -140, 336, 280, 10, '#101518e8', { stroke: BRASS, width: 3.5 });
    k.text('ETIQUETTE ALERT', 0, -106, { size: 22, font: MONO, weight: 700, fill: BRASS_HI });
    levels.forEach(([num, label, col], idx) => {
      const yy = -74 + idx * 40;
      const active = num === Math.round(level);
      const glow = active ? 0.85 + 0.15 * pulse : 0.22;
      k.rr(-148, yy, 296, 32, 5, active ? col : '#1d252b', { stroke: active ? '#fff' : '#3a464e', width: active ? 2.5 : 1.5, alpha: glow });
      k.text(`${num}  ${label}`, -134, yy + 22, {
        size: 16, font: MONO, weight: 700, align: 'left',
        fill: active ? '#101214' : '#7b8b94', small: true, quiet: true
      });
    });
  });
}

/** Draws a Cold War diplomatic red hotline phone on a mahogany plinth. */
export function redPhoneConsole(k, x, y, { ring = false, scale = 1 } = {}) {
  const vib = ring ? Math.sin(k.t * 48) * 4 : 0;
  const tilt = ring ? Math.sin(k.t * 42) * 5 : 0;
  k.layer({ x, y, scale }, () => {
    // Mahogany plinth
    k.rr(-110, 42, 220, 42, 6, k.lin(-110, 42, 110, 84, WOOD_LO, WOOD_HI, WOOD_LO), { stroke: BRASS, width: 3 });
    k.text('ETIQUETTE HOTLINE', 0, 69, { size: 14, font: MONO, weight: 700, fill: BRASS_HI, small: true, quiet: true });
    // Red phone body
    k.poly([[-72, 42], [-56, -16], [56, -16], [72, 42]], k.lin(-72, -16, 72, 42, '#9e1c16', '#e0352b', '#8c1712'), { stroke: INK, width: 4 });
    // Brass rotary dial plate (no numbers — direct line!)
    k.circle(0, 14, 24, '#f2e8cf', { stroke: BRASS_HI, width: 3 });
    k.circle(0, 14, 9, CRIMSON, { stroke: INK, width: 2 });
    // Cradle prongs
    k.rect(-46, -28, 12, 14, '#7a120e', { stroke: INK, width: 2 });
    k.rect(34, -28, 12, 14, '#7a120e', { stroke: INK, width: 2 });
    // Handset
    k.layer({ x: vib, y: -32, rot: tilt }, () => {
      k.rr(-84, -14, 168, 22, 11, '#e0352b', { stroke: INK, width: 3.5 });
      k.ellipse(-70, 2, 24, 18, '#c82d25', { stroke: INK, width: 3.5 });
      k.ellipse(70, 2, 24, 18, '#c82d25', { stroke: INK, width: 3.5 });
      k.line([[-56, -8], [56, -8]], '#ff9a8e', 3);
    });
    if (ring) {
      for (const s of [-1, 1]) {
        k.arc(s * 96, -34, 22, s > 0 ? 40 : -110, s > 0 ? 110 : -40, { stroke: '#ffcf5a', width: 4 });
        k.arc(s * 96, -34, 36, s > 0 ? 35 : -115, s > 0 ? 115 : -35, { stroke: '#ff6a5a', width: 3, alpha: 0.75 });
      }
    }
  });
}

/** Draws a close-up brushed-brass elevator button panel featuring DOOR OPEN and DOOR CLOSE. */
export function buttonPanel(k, x, y, { scale = 1, closePress = 0, openPress = 0, floor = 11, highlightClose = false, highlightOpen = false } = {}) {
  k.layer({ x, y, scale }, () => {
    // Brushed brass plate
    k.rr(-150, -230, 300, 460, 14, k.lin(-150, -230, 150, 230, BRASS_LO, BRASS_HI, BRASS, BRASS_LO), { stroke: INK, width: 5 });
    k.rr(-136, -216, 272, 432, 10, null, { stroke: '#4d3612', width: 2.5 });
    // Corner rivets
    for (const [rx, ry] of [[-124, -204], [124, -204], [-124, 204], [124, 204]]) {
      k.circle(rx, ry, 5, BRASS_LO, { stroke: INK, width: 1.5 });
    }
    // Top floor readout
    k.rr(-82, -194, 164, 46, 6, '#0e1316', { stroke: BRASS_HI, width: 2.5 });
    k.text(`FLOOR ${Math.round(floor)}`, 0, -162, { size: 24, font: MONO, weight: 700, fill: '#ffe082', small: true, quiet: true });

    // Upper floor buttons (11..14)
    const nums = [11, 12, 13, 14];
    nums.forEach((n, i) => {
      const bx = -72 + (i % 2) * 144;
      const by = -100 + Math.floor(i / 2) * 72;
      const lit = n === 14 || n === Math.round(floor);
      k.circle(bx, by, 26, lit ? '#ffcf5a' : '#26211a', { stroke: lit ? '#fff5cc' : BRASS_HI, width: 3.5 });
      k.text(String(n), bx, by + 8, { size: 22, font: MONO, weight: 700, fill: lit ? '#16110d' : '#e0c688', small: true, quiet: true });
    });

    // Divider line
    k.line([[-112, 22], [112, 22]], '#4d3612', 3);

    // Big hero buttons: DOOR OPEN (left) vs DOOR CLOSE (right)
    const drawHeroBtn = (bx, by, sym, label, col, press, glow) => {
      const s = 1 - press * 0.1;
      if (glow) k.circle(bx, by, 56, k.rad(bx, by, 56, col + '88', col + '00'));
      k.layer({ x: bx, y: by + press * 5, scale: s }, () => {
        k.circle(0, 0, 42, '#1b1713', { stroke: BRASS_HI, width: 4 });
        k.circle(0, 0, 35, col, { stroke: '#fff3d1', width: 2.5 });
        k.text(sym, 0, 9, { size: 26, font: MONO, weight: 700, fill: '#fff', small: true, quiet: true });
      });
      k.text(label, bx, by + 68, { size: 17, font: MONO, weight: 700, fill: '#1a120a', small: true, quiet: true });
    };
    drawHeroBtn(-68, 96, '◀|▶', 'DOOR OPEN', '#2b7a5b', openPress, highlightOpen);
    drawHeroBtn(68, 96, '▶|◀', 'DOOR CLOSE', '#c82d25', closePress, highlightClose);
  });
}

/** Draws a stylized diplomat hand in sleeve/cuff reaching toward a button (side: -1 left, +1 right). */
export function hoverHand(k, x, y, { side = 1, scale = 1, rot = 0, sleeve = '#24384a' } = {}) {
  k.layer({ x, y, scale, rot, sx: side }, () => {
    // Jacket sleeve & crisp shirt cuff
    k.rr(42, -32, 180, 64, 10, sleeve, { stroke: INK, width: 4 });
    k.rr(24, -28, 26, 56, 4, '#f4efe2', { stroke: INK, width: 3 });
    k.circle(38, 12, 4, BRASS_HI, { stroke: INK, width: 1.5 });
    // Palm & curled fingers
    k.rr(-36, -24, 68, 48, 18, '#e3b48c', { stroke: INK, width: 3.5 });
    // Extended index finger pointing left (toward button at origin)
    k.rr(-84, -14, 58, 20, 10, '#e3b48c', { stroke: INK, width: 3.5 });
    k.rr(-82, -10, 12, 12, 5, '#f2d3b8'); // fingernail
    // Thumb & curled lower fingers
    k.rr(-32, 14, 38, 16, 8, '#d5a178', { stroke: INK, width: 3 });
    k.rr(-24, -30, 34, 14, 7, '#d5a178', { stroke: INK, width: 3 });
  });
}

/** Draws a Cold War diplomatic parchment treaty card with Art-Deco border, wax seal and optional signature. */
export function treatyCard(k, x, y, { article = 'ARTICLE I', heading = 'GAZE PROTOCOL', body = '', sealProgress = 1, signProgress = 0, stampText = '', scale = 1 } = {}) {
  k.layer({ x, y, scale }, () => {
    // Drop shadow & parchment body
    k.rr(-310, -172, 628, 356, 8, '#00000066');
    k.rr(-314, -178, 628, 356, 8, k.lin(-314, -178, 314, 178, '#f7efda', PARCHMENT, '#e4d5b0'), { stroke: BRASS_LO, width: 5 });
    k.rr(-298, -162, 596, 324, 4, null, { stroke: BRASS, width: 2 });

    // Top diplomatic crest line
    k.text(article, 0, -118, { size: 28, font: MONO, weight: 700, fill: CRIMSON, tracking: 3 });
    k.line([[-210, -102], [210, -102]], BRASS_LO, 2);
    k.text(heading, 0, -54, { size: 48, font: SERIF, weight: 700, fill: '#1d1814', max: 550 });
    if (body) {
      k.block(body, 0, -2, { size: 28, font: 'Lora', weight: 600, fill: '#352c24', maxWidth: 530, leading: 1.28 });
    }

    // Signature line + animated ink flourish
    if (signProgress > 0.01) {
      k.line([[-210, 118], [50, 118]], '#4a3d30', 2);
      k.text('SIGNATORIES: M. & K.', -80, 140, { size: 14, font: MONO, fill: '#5b4b3c', small: true, quiet: true });
      const sigPts = [
        [-195, 108], [-178, 86], [-164, 112], [-146, 84], [-128, 110],
        [-96, 104], [-72, 88], [-54, 110], [-22, 94], [12, 108], [38, 96]
      ];
      k.trace(sigPts, signProgress, '#182436', 4);
    }

    // Crimson wax seal
    if (sealProgress > 0.01) {
      const s = k.ease.back(k.clamp(sealProgress));
      k.layer({ x: 214, y: 98, scale: s }, () => {
        k.poly([[-14, 14], [-22, 62], [-4, 52], [4, 62], [14, 14]], '#8c1712');
        k.star(0, 0, 38, CRIMSON, { points: 14, inner: 0.84, stroke: '#6e110d', width: 3 });
        k.circle(0, 0, 25, '#a81e18', { stroke: '#e88b7e', width: 2 });
        k.text('14', 0, 8, { size: 22, font: SERIF, weight: 700, fill: '#f7e6c4', small: true, quiet: true });
      });
    }

    // Optional crimson rubber stamp
    if (stampText) {
      k.layer({ x: 0, y: 42, rot: -9 }, () => {
        const sw = k.measure(stampText, { size: 32, font: MONO }) + 36;
        k.rr(-sw / 2, -28, sw, 52, 6, '#c82d2518', { stroke: CRIMSON, width: 4 });
        k.text(stampText, 0, 10, { size: 32, font: MONO, weight: 700, fill: CRIMSON });
      });
    }
  });
}
