// Reusable vector art for THE THERMOSTAT WARS: brass dial, tactical floorplan, telegrams, lockbox, and war-room props.
const TAU = Math.PI * 2;

export const PARCHMENT = '#efe3c8';
export const PARCHMENT_DARK = '#d8c59e';
export const SEPIA_INK = '#2b2016';
export const BRASS = '#c99b43';
export const BRASS_DARK = '#6e4f1c';
export const ICE_BLUE = '#2f7fc0';
export const HEAT_RED = '#c43628';
export const OLIVE = '#4d5b3c';
export const AMBER = '#e8a838';

const degToRad = deg => (deg - 90) * Math.PI / 180;
const tempToDeg = temp => (temp - 70) * 12;

/** Archival sepia-parchment backdrop with optional tactical grid and aged-paper mottling. */
export function parchmentBg(k, {grid = false, dark = false} = {}) {
  const c1 = dark ? '#2a2117' : '#f3e8cf';
  const c2 = dark ? '#18120c' : '#d7c299';
  k.bg(k.rad(640, 360, 860, c1, c2));
  for (let i = 0; i < 24; i++) {
    const x = k.rnd(i, 11) * k.W;
    const y = k.rnd(i, 12) * k.H;
    const r = 40 + k.rnd(i, 13) * 120;
    k.circle(x, y, r, dark ? '#00000018' : '#7b5b340e');
  }
  if (grid) {
    k.grid({gap: 64, color: dark ? '#e5cfa316' : '#5a432618', width: 1});
  }
}

/** Apartment hallway wall with wainscoting, framed portrait, doorway trim, and temperature-tinted light. */
export function hallwayWall(k, {night = false, temp = 70} = {}) {
  const cold = k.clamp((70 - temp) / 3);
  const warm = k.clamp((temp - 70) / 3);
  const wallTop = night ? '#1b202b' : (cold > .1 ? '#cad6de' : warm > .1 ? '#e6ccb4' : '#ded2ba');
  const wallBot = night ? '#12151e' : (cold > .1 ? '#aebec9' : warm > .1 ? '#d4b292' : '#c9b99a');
  k.bg(k.lin(0, 0, 0, 560, wallTop, wallBot));
  // Subtle wallpaper stripes
  for (let x = 0; x < k.W; x += 48) {
    k.rect(x, 0, 14, 430, night ? '#ffffff06' : '#5a44280c');
  }
  // Left doorway (living room) and right doorway (bedroom)
  const trim = night ? '#262934' : '#f3ebd8';
  const doorDark = night ? '#0b0e16' : '#3a2c20';
  k.rr(40, 90, 175, 470, 4, trim, {stroke: SEPIA_INK, width: 3});
  k.rect(58, 108, 139, 452, doorDark);
  k.rr(1065, 90, 175, 470, 4, trim, {stroke: SEPIA_INK, width: 3});
  k.rect(1083, 108, 139, 452, doorDark);
  // Framed landscape painting on left of thermostat
  k.rr(275, 135, 150, 115, 4, '#5e4324', {stroke: SEPIA_INK, width: 3});
  k.rect(287, 147, 126, 91, night ? '#242c38' : '#d9ccb2');
  k.poly([[287, 238], [328, 184], [368, 222], [392, 195], [413, 238]], night ? '#1a232e' : '#7b8a6b');
  k.circle(384, 170, 10, night ? '#8fa4bd' : '#e8b63f');
  // Framed thermostat-rule plaque on right
  k.rr(860, 148, 142, 92, 4, '#5e4324', {stroke: SEPIA_INK, width: 3});
  k.rect(870, 158, 122, 72, night ? '#272a30' : '#efe3c8');
  k.text('HOME', 931, 188, {size: 16, font: 'Cardo', fill: night ? '#b8b1a0' : SEPIA_INK, small: true, quiet: true});
  k.text('SWEET', 931, 206, {size: 14, font: 'Cardo', fill: night ? '#969082' : '#6c5338', small: true, quiet: true});
  k.text('70°F', 931, 223, {size: 14, font: 'Cardo', fill: night ? '#969082' : '#6c5338', small: true, quiet: true});
  // Wainscoting + chair rail
  k.rect(0, 420, k.W, 140, night ? '#1d222e' : '#c7b595');
  k.rect(0, 412, k.W, 14, trim, {stroke: SEPIA_INK, width: 2});
  for (let x = 230; x <= 980; x += 110) {
    k.rr(x, 440, 88, 98, 3, 'none', {stroke: night ? '#2d3444' : '#9c8867', width: 2});
  }
  // Hardwood floor
  k.rect(0, 560, k.W, 160, k.lin(0, 560, 0, 720, night ? '#1b1714' : '#7b5836', night ? '#0c0a08' : '#4a321d'));
  k.rect(0, 554, k.W, 10, trim, {stroke: SEPIA_INK, width: 2});
  for (let y = 588; y < 720; y += 28) {
    k.line([[0, y], [k.W, y]], '#00000028', 2);
  }
  // Ambient cold/warm wash
  if (cold > .05) k.rect(0, 0, k.W, k.H, '#78b8ff', {alpha: cold * (night ? .14 : .12)});
  if (warm > .05) k.rect(0, 0, k.W, k.H, '#ff6a33', {alpha: warm * (night ? .14 : .13)});
}

/** Brass-bezel round hallway thermostat dial with accurate clockwise-from-12-o'clock arc, ticks, and needle. */
export function thermostatDial(k, x, y, s = 1, {
  temp = 70,
  glow = 0,
  showReadout = true,
  lockbox = false,
  lockDrop = 1,
  keyTurn = 0
} = {}) {
  const clampedTemp = k.clamp(temp, 60, 80);
  const needleDeg = tempToDeg(clampedTemp);
  const isCold = clampedTemp < 69.75;
  const isHot = clampedTemp > 70.25;
  const accent = isCold ? ICE_BLUE : isHot ? HEAT_RED : '#c99b43';

  k.layer({x, y, scale: s}, () => {
    // Wall backing plate & drop shadow
    k.ellipse(6, 12, 134, 134, '#00000044');
    if (glow > 0) {
      k.circle(0, 0, 175, k.rad(0, 0, 175, accent + 'bb', accent + '00'), {alpha: glow});
    }
    // Outer brass bezel
    k.circle(0, 0, 126, k.lin(-95, -95, 95, 95, '#f0d38c', BRASS, BRASS_DARK), {stroke: SEPIA_INK, width: 4});
    k.circle(0, 0, 114, k.lin(-80, -80, 80, 80, '#6a4b19', '#d8b058', '#523810'));
    // Inner cream dial face
    k.circle(0, 0, 104, k.rad(-18, -22, 120, '#fcf7ea', '#e5d4b1'), {stroke: BRASS_DARK, width: 3});

    // Coloured temperature arcs (k.arc uses degrees clockwise from 12 o'clock)
    k.arc(0, 0, 86, -120, -4, {stroke: ICE_BLUE, width: 10, alpha: .85});
    k.arc(0, 0, 86, 4, 120, {stroke: HEAT_RED, width: 10, alpha: .85});
    k.arc(0, 0, 86, -4, 4, {stroke: OLIVE, width: 12, alpha: .95});

    // Radial ticks for 60..80 F
    for (let degTemp = 60; degTemp <= 80; degTemp++) {
      const deg = tempToDeg(degTemp);
      const rad = degToRad(deg);
      const major = degTemp % 2 === 0;
      const r1 = major ? 66 : 73;
      const r2 = 80;
      k.line(
        [[Math.cos(rad) * r1, Math.sin(rad) * r1], [Math.cos(rad) * r2, Math.sin(rad) * r2]],
        degTemp === 70 ? OLIVE : SEPIA_INK,
        major ? 3 : 1.5
      );
      if (degTemp === 64 || degTemp === 68 || degTemp === 70 || degTemp === 72 || degTemp === 76) {
        const lr = 52;
        k.text(String(degTemp), Math.cos(rad) * lr, Math.sin(rad) * lr + 5, {
          size: degTemp === 70 ? 15 : 13,
          font: 'Courier 10 Pitch',
          weight: 700,
          fill: degTemp === 68 ? ICE_BLUE : degTemp === 72 ? HEAT_RED : SEPIA_INK,
          small: true,
          quiet: true
        });
      }
    }

    // Center brand engraving
    k.text('HONEYWELL-ISH', 0, -20, {size: 9, font: 'Cardo', fill: '#6c5338', tracking: 1.5, small: true, quiet: true});

    // Active needle (exact same clockwise-from-12-o'clock geometry)
    const nRad = degToRad(needleDeg);
    const nx = Math.cos(nRad), ny = Math.sin(nRad);
    k.line([[-nx * 18, -ny * 18], [nx * 74, ny * 74]], '#00000044', 7);
    k.line([[-nx * 18, -ny * 18], [nx * 74, ny * 74]], accent, 5);
    k.poly([
      [nx * 82, ny * 82],
      [nx * 64 - ny * 6, ny * 64 + nx * 6],
      [nx * 64 + ny * 6, ny * 64 - nx * 6]
    ], accent);

    // Center brass hub
    k.circle(0, 0, 15, k.lin(-10, -10, 10, 10, '#f7df9d', BRASS_DARK), {stroke: SEPIA_INK, width: 2.5});
    k.circle(0, 0, 5, '#2b2016');

    // Bottom readout window
    if (showReadout) {
      k.rr(-44, 34, 88, 34, 6, '#1f1913', {stroke: BRASS, width: 2.5});
      const label = Number.isInteger(clampedTemp) ? `${clampedTemp}°F` : `${clampedTemp.toFixed(1)}°F`;
      k.text(label, 0, 58, {
        size: 21,
        font: 'Courier 10 Pitch',
        weight: 700,
        fill: isCold ? '#8ad0ff' : isHot ? '#ff897a' : '#f4df9b',
        small: true,
        quiet: true
      });
    }

    // Glass highlight arc
    k.arc(0, 0, 96, -55, 25, {stroke: '#ffffff', width: 4, alpha: .32});

    if (lockbox) {
      plasticLockbox(k, 0, 0, 1, {drop: lockDrop, keyTurn});
    }
  });
}

/** Clear polycarbonate thermostat lockbox with brass hinge, vent slots, screws, and keyhole. */
export function plasticLockbox(k, x, y, s = 1, {drop = 1, keyTurn = 0} = {}) {
  const dy = (1 - k.clamp(drop)) * -180;
  k.layer({x, y: y + dy, scale: s, alpha: k.clamp(drop * 2)}, () => {
    k.rr(-148, -148, 296, 296, 16, '#dcebf52e', {stroke: '#eef7ffbb', width: 4});
    k.rr(-140, -140, 280, 280, 12, 'none', {stroke: '#5a788c66', width: 2});
    // Diagonal specular glass sheen
    k.poly([[-120, -138], [-55, -138], [-138, -20], [-138, -88]], '#ffffff33');
    k.poly([[40, -138], [88, -138], [-88, 138], [-134, 138]], '#ffffff22');
    // Top & bottom ventilation slots
    for (let i = -3; i <= 3; i++) {
      k.rr(i * 28 - 8, -134, 16, 6, 3, '#2b201655');
      k.rr(i * 28 - 8, 128, 16, 6, 3, '#2b201655');
    }
    // Corner mounting screws
    for (const [sx, sy] of [[-126, -126], [126, -126], [-126, 126], [126, 126]]) {
      k.circle(sx, sy, 7, '#b8c4cc', {stroke: SEPIA_INK, width: 1.5});
      k.line([[sx - 4, sy - 4], [sx + 4, sy + 4]], SEPIA_INK, 1.5);
    }
    // Brass lock cylinder on right edge
    k.rr(112, -24, 34, 48, 6, BRASS, {stroke: SEPIA_INK, width: 2.5});
    k.circle(129, 0, 11, '#f0d38c', {stroke: SEPIA_INK, width: 2});
    k.layer({x: 129, y: 0, rot: keyTurn * 90}, () => {
      k.rect(-2.5, -7, 5, 14, SEPIA_INK);
    });
    // Left hinge
    k.rr(-154, -42, 12, 84, 3, '#9aa8b2', {stroke: SEPIA_INK, width: 2});
  });
}

/** Animated tactical troop arrow using k.trace and cumulative arc-length segment selection for the arrowhead. */
export function traceArrow(k, pts, u, color, width = 8, {head = 20, dash} = {}) {
  const q = k.clamp(u);
  if (q <= 0.01 || pts.length < 2) return;
  const lens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    lens.push(d);
    total += d;
  }
  const tip = k.trace(pts, q, color, width, dash ? {dash} : {});
  let target = total * q;
  let seg = lens.length - 1;
  for (let i = 0; i < lens.length; i++) {
    if (target <= lens[i] + 1e-6 || i === lens.length - 1) {
      seg = i;
      break;
    }
    target -= lens[i];
  }
  const dx = pts[seg + 1][0] - pts[seg][0];
  const dy = pts[seg + 1][1] - pts[seg][1];
  const ang = Math.atan2(dy, dx);
  const bx = tip[0] - Math.cos(ang) * head;
  const by = tip[1] - Math.sin(ang) * head;
  const px = -Math.sin(ang) * (head * .58);
  const py = Math.cos(ang) * (head * .58);
  k.poly([tip, [bx + px, by + py], [bx - px, by - py]], color);
}

/** Overhead WWII tactical floorplan map of the apartment with animated blue/red troop arrows. */
export function floorplanMap(k, {
  raidU = 0,
  counterU = 0,
  temp = 70,
  showHeater = false,
  showLockbox = false,
  header = 'THEATER OF OPERATIONS — APT. 4B'
} = {}) {
  parchmentBg(k, {grid: true});
  // Double map border
  k.rr(44, 38, 1192, 644, 8, 'none', {stroke: SEPIA_INK, width: 4});
  k.rr(54, 48, 1172, 624, 4, 'none', {stroke: SEPIA_INK, width: 1.5});

  // Top map banner
  k.rr(340, 22, 600, 44, 4, PARCHMENT, {stroke: SEPIA_INK, width: 3});
  k.text(header, 640, 52, {size: 23, font: 'Cardo', weight: 700, fill: SEPIA_INK, tracking: 2});

  // Floorplan walls
  const wallStroke = {stroke: SEPIA_INK, width: 6};
  // Living Room Sector (left)
  k.rect(110, 115, 430, 440, '#e5d4b0', wallStroke);
  // Hallway Front (center)
  k.rect(540, 170, 220, 330, '#eadbc0', wallStroke);
  // Bedroom HQ (top-right)
  k.rect(760, 115, 400, 230, '#e2cfa8', wallStroke);
  // Kitchen Supply (bottom-right)
  k.rect(760, 345, 400, 210, '#dfd0b2', wallStroke);

  // Doorway openings
  k.rect(535, 290, 12, 86, '#eadbc0');
  k.rect(755, 210, 12, 74, '#eadbc0');
  k.rect(755, 400, 12, 74, '#eadbc0');

  // Furniture silhouettes on blueprint
  // Couch Flank in Living Room
  k.rr(145, 365, 220, 86, 10, '#b58d5b', {stroke: SEPIA_INK, width: 3});
  k.rr(156, 378, 62, 60, 6, '#c89f6d', {stroke: SEPIA_INK, width: 2});
  k.rr(224, 378, 62, 60, 6, '#c89f6d', {stroke: SEPIA_INK, width: 2});
  k.rr(292, 378, 62, 60, 6, '#c89f6d', {stroke: SEPIA_INK, width: 2});
  // Coffee table
  k.rr(185, 275, 140, 52, 6, '#c9b48d', {stroke: SEPIA_INK, width: 2.5});
  // Bed in Bedroom HQ
  k.rr(940, 145, 185, 140, 8, '#c5b08a', {stroke: SEPIA_INK, width: 2.5});
  k.rr(1065, 160, 46, 50, 5, '#efe3c8', {stroke: SEPIA_INK, width: 2});
  k.rr(1065, 220, 46, 50, 5, '#efe3c8', {stroke: SEPIA_INK, width: 2});

  // Sector labels
  k.text('LIVING ROOM SECTOR', 325, 160, {size: 22, font: 'Anton', weight: 400, fill: '#4a3824', tracking: 1.5});
  k.text('COUCH FLANK', 255, 490, {size: 20, font: 'Anton', weight: 400, fill: HEAT_RED, tracking: 1.5});
  k.text('HALLWAY FRONT', 650, 212, {size: 22, font: 'Anton', weight: 400, fill: SEPIA_INK, tracking: 1.5});
  k.text('BEDROOM HQ', 955, 326, {size: 18, font: 'Cardo', weight: 700, fill: '#4a3824', small: true, quiet: true});
  k.text('KITCHEN SUPPLY', 960, 460, {size: 18, font: 'Cardo', weight: 700, fill: '#4a3824', small: true, quiet: true});

  // Thermostat objective marker on Hallway Front north wall
  const tx = 650, ty = 328;
  const pulse = 1 + Math.sin(k.t * 6) * .1;
  k.circle(tx, ty, 30 * pulse, null, {stroke: temp < 70 ? ICE_BLUE : temp > 70 ? HEAT_RED : OLIVE, width: 3, alpha: .6});
  k.star(tx, ty, 20, BRASS, {stroke: SEPIA_INK, width: 2});
  k.text(`${temp}°F`, tx, ty + 48, {
    size: 22,
    font: 'Courier 10 Pitch',
    weight: 700,
    fill: temp < 70 ? ICE_BLUE : temp > 70 ? HEAT_RED : OLIVE
  });

  if (showHeater) {
    k.circle(395, 405, 22, '#ff6a2a55', {stroke: HEAT_RED, width: 2.5});
    k.text('HEATER', 395, 444, {size: 15, font: 'Courier 10 Pitch', weight: 700, fill: HEAT_RED, small: true, quiet: true});
  }
  if (showLockbox) {
    k.rr(tx - 24, ty - 24, 48, 48, 6, '#88c8ff33', {stroke: ICE_BLUE, width: 3});
  }

  // Animated troop arrows (arc-length accurate arrowheads)
  if (raidU > 0) {
    traceArrow(k, [[980, 220], [820, 245], [725, 245], [678, 310]], raidU, ICE_BLUE, 10, {head: 24});
    if (raidU > .45) {
      k.text('GEN. MATTHEW (68°F)', 880, 198, {size: 17, font: 'Courier 10 Pitch', weight: 700, fill: ICE_BLUE, small: true, quiet: true});
    }
  }
  if (counterU > 0) {
    traceArrow(k, [[255, 360], [450, 330], [565, 330], [622, 330]], counterU, HEAT_RED, 10, {head: 24});
    if (counterU > .45) {
      k.text('CMDR. KYLE (72°F)', 340, 248, {size: 17, font: 'Courier 10 Pitch', weight: 700, fill: HEAT_RED, small: true, quiet: true});
    }
  }

  // Compass rose (bottom left, above subtitle band)
  k.layer({x: 112, y: 582}, () => {
    k.circle(0, 0, 24, PARCHMENT, {stroke: SEPIA_INK, width: 2});
    k.star(0, 0, 18, SEPIA_INK, {points: 4, inner: .24});
    k.text('N', 0, -28, {size: 13, font: 'Cardo', weight: 700, fill: SEPIA_INK, small: true, quiet: true});
  });

  // Legend (bottom right, above subtitle band)
  k.text('BLUE: 68°F ADVANCE   |   RED: 72°F COUNTER-STRIKE', 895, 586, {
    size: 15,
    font: 'Courier 10 Pitch',
    weight: 700,
    fill: '#4a3824',
    small: true,
    quiet: true
  });
}

/** Archival war-room dispatch telegram card with typewriter copy and optional animated rubber stamp. */
export function telegramCard(k, x, y, s = 1, {
  date = 'DAY 2 — 14:08 HRS',
  from = 'GEN. MATTHEW',
  to = 'LIVING ROOM SECTOR',
  body = 'PUT ON A SWEATER STOP',
  stamp = '',
  stampU = 0,
  rot = -2
} = {}) {
  k.layer({x, y, scale: s, rot}, () => {
    // Drop shadow and cream telegram sheet
    k.rr(-330 + 8, -195 + 10, 660, 390, 6, '#00000044');
    k.rr(-330, -195, 660, 390, 6, '#f6ebd2', {stroke: SEPIA_INK, width: 3});
    // Header band
    k.rect(-330, -195, 660, 66, '#d9c293');
    k.line([[-330, -129], [330, -129]], SEPIA_INK, 3);
    k.text('DOMESTIC WAR ROOM — TELEGRAM', 0, -153, {size: 26, font: 'Anton', weight: 400, fill: SEPIA_INK, tracking: 2});
    // Meta lines
    k.text(`DATE: ${date}`, -300, -96, {size: 17, font: 'Courier 10 Pitch', weight: 700, fill: '#5b452c', align: 'left', small: true, quiet: true});
    k.text(`FROM: ${from}`, -300, -68, {size: 18, font: 'Courier 10 Pitch', weight: 700, fill: SEPIA_INK, align: 'left', small: true, quiet: true});
    k.text(`TO:   ${to}`, -300, -40, {size: 18, font: 'Courier 10 Pitch', weight: 700, fill: SEPIA_INK, align: 'left', small: true, quiet: true});
    k.line([[-304, -22], [304, -22]], '#8c7350', 2);
    // Telegram body
    k.block(body, 0, 34, {
      size: 32,
      font: 'Courier 10 Pitch',
      weight: 700,
      fill: SEPIA_INK,
      maxWidth: 580,
      leading: 1.35
    });
    // Perforated bottom dots
    for (let px = -300; px <= 300; px += 24) {
      k.circle(px, 174, 3, '#b8a27a');
    }
    // Red rubber stamp
    if (stamp && stampU > 0) {
      const sc = k.mix(2.2, 1, k.ease.expoOut(k.clamp(stampU)));
      k.layer({x: 155, y: 112, rot: -14, scale: sc, alpha: k.clamp(stampU * 3)}, () => {
        const w = Math.max(190, k.measure(stamp, {size: 34, font: 'Anton', weight: 400}) + 36);
        k.rr(-w / 2, -28, w, 56, 6, 'none', {stroke: HEAT_RED, width: 5});
        k.text(stamp, 0, 12, {size: 34, font: 'Anton', weight: 400, fill: HEAT_RED, tracking: 2, quiet: true});
      });
    }
  });
}

/** Portable glowing-coil electric space heater with animated orange quartz bars and heat shimmer. */
export function spaceHeater(k, x, y, s = 1, {on = true} = {}) {
  k.layer({x, y, scale: s}, () => {
    k.ellipse(0, 6, 76, 12, '#00000044');
    if (on) {
      const pulse = .85 + Math.sin(k.t * 14) * .15;
      k.circle(0, -68, 130, k.rad(0, -68, 130, '#ff6420aa', '#ff642000'), {alpha: .65 * pulse});
    }
    // Body housing
    k.rr(-66, -138, 132, 138, 14, '#4e4842', {stroke: SEPIA_INK, width: 4});
    k.rr(-54, -124, 108, 92, 8, '#1f1a17', {stroke: '#786f66', width: 2.5});
    // Glowing heating elements
    for (let i = 0; i < 3; i++) {
      const cy = -104 + i * 26;
      k.rr(-44, cy, 88, 12, 6, on ? '#ff5a22' : '#4a3d38');
      if (on) k.rr(-38, cy + 3, 76, 6, 3, '#ffd56a');
    }
    // Protective grill bars
    for (let gx = -42; gx <= 42; gx += 14) {
      k.line([[gx, -122], [gx, -34]], '#8c837a', 2);
    }
    // Control knobs
    k.circle(-28, -16, 7, BRASS, {stroke: SEPIA_INK, width: 1.5});
    k.circle(28, -16, 7, on ? HEAT_RED : '#666', {stroke: SEPIA_INK, width: 1.5});
    // Rising heat waves
    if (on) {
      for (let i = -1; i <= 1; i++) {
        const phase = k.t * 5 + i * 1.4;
        const pts = Array.from({length: 6}, (_, j) => [
          i * 30 + Math.sin(phase + j * .9) * 8,
          -148 - j * 16
        ]);
        k.line(pts, '#ff9848', 3, {alpha: .55});
      }
    }
  });
}

/** Triple-layered wool blanket cocoon wrapped around a defender, with shivering jitter. */
export function blanketLayers(k, x, y, s = 1, {shiver = 1} = {}) {
  const jx = shiver * Math.sin(k.t * 42) * 3.5;
  k.layer({x: x + jx, y, scale: s}, () => {
    // Outer burgundy plaid blanket
    k.poly([[-92, -165], [92, -165], [116, 0], [-116, 0]], '#8c2d2d', {stroke: SEPIA_INK, width: 4});
    for (let dx = -70; dx <= 70; dx += 35) {
      k.line([[dx, -162], [dx * 1.15, -4]], '#d6a44b', 3, {alpha: .6});
    }
    for (let dy = -130; dy <= -30; dy += 34) {
      k.line([[-96, dy], [96, dy]], '#451616', 3, {alpha: .6});
    }
    // Middle olive wool layer
    k.poly([[-74, -172], [74, -172], [90, -56], [-90, -56]], OLIVE, {stroke: SEPIA_INK, width: 3.5});
    // Inner cream fleece collar
    k.rr(-62, -184, 124, 34, 16, '#efe5d0', {stroke: SEPIA_INK, width: 3});
  });
}

/** Stacked tower of folded knit wool sweaters for General Matthew's inventory. */
export function sweaterStack(k, x, y, s = 1, {count = 6} = {}) {
  const colors = ['#4d5b3c', '#3d5a73', '#8c4b32', '#6a5b47', '#2f4e6b', '#7d6238'];
  k.layer({x, y, scale: s}, () => {
    k.ellipse(0, 4, 62, 10, '#00000038');
    for (let i = 0; i < count; i++) {
      const yy = -24 * (i + 1);
      const dx = Math.sin(i * 2.1) * 5;
      k.rr(-52 + dx, yy, 104, 24, 8, colors[i % colors.length], {stroke: SEPIA_INK, width: 2.5});
      k.line([[-40 + dx, yy + 12], [40 + dx, yy + 12]], '#ffffff28', 2, {dash: [6, 6]});
    }
  });
}

/** Documentary utility-bill ticker badge showing daily surcharge and running total. */
export function utilityTicker(k, x, y, {rate = '+$0.40/DAY', total = '$118', alert = false} = {}) {
  k.layer({x, y}, () => {
    k.rr(-175, -34, 350, 68, 8, '#1e1711ee', {stroke: alert ? HEAT_RED : BRASS, width: 3});
    k.text('UTILITY IMPACT', -154, -8, {size: 13, font: 'Courier 10 Pitch', weight: 700, fill: '#cbb68e', align: 'left', small: true, quiet: true});
    k.text(rate, -154, 21, {size: 24, font: 'Courier 10 Pitch', weight: 700, fill: alert ? '#ff7c6e' : '#f4d27a', align: 'left'});
    k.line([[28, -22], [28, 22]], '#6b563c', 2);
    k.text('EST. BILL', 44, -8, {size: 13, font: 'Courier 10 Pitch', weight: 700, fill: '#cbb68e', align: 'left', small: true, quiet: true});
    k.text(total, 44, 21, {size: 24, font: 'Courier 10 Pitch', weight: 700, fill: '#ffffff', align: 'left'});
  });
}

/** Stylized reaching hand and sweater/hoodie sleeve, origin at the fingertip. */
export function reachingHand(k, x, y, s = 1, {side = 1, rot = 0, sleeve = '#3d5a73', skin = '#e8be9c'} = {}) {
  k.layer({x, y, scale: s, rot, sx: side}, () => {
    // Sleeve & cuff extending to the left (-x)
    k.rr(-390, -42, 260, 84, 16, sleeve, {stroke: SEPIA_INK, width: 4});
    k.rr(-155, -45, 34, 90, 8, '#d9cdb4', {stroke: SEPIA_INK, width: 3.5});
    // Palm & wrist
    k.rr(-126, -34, 78, 68, 18, skin, {stroke: SEPIA_INK, width: 3.5});
    // Thumb
    k.poly([[-72, -30], [-36, -54], [-18, -40], [-48, -12]], skin, {stroke: SEPIA_INK, width: 3.5});
    // Extended index finger reaching to (0, 0)
    k.rr(-56, -15, 58, 22, 11, skin, {stroke: SEPIA_INK, width: 3.5});
    // Curled lower fingers
    k.rr(-62, 7, 42, 16, 8, skin, {stroke: SEPIA_INK, width: 3});
    k.rr(-66, 21, 36, 15, 7, skin, {stroke: SEPIA_INK, width: 3});
  });
}

/** Signed 70F Armistice Treaty parchment with wax seal. */
export function armisticeDoc(k, x, y, s = 1, {sealU = 1} = {}) {
  k.layer({x, y, scale: s}, () => {
    k.rr(-240 + 8, -165 + 10, 480, 330, 8, '#00000044');
    k.rr(-240, -165, 480, 330, 8, '#f5e8ca', {stroke: BRASS_DARK, width: 4});
    k.rr(-226, -151, 452, 302, 4, 'none', {stroke: BRASS, width: 1.5});
    k.text('ARMISTICE OF 70°F', 0, -96, {size: 36, font: 'Cardo', weight: 700, fill: SEPIA_INK, tracking: 2});
    k.line([[-170, -78], [170, -78]], BRASS_DARK, 2);
    k.block('NEITHER SIDE IS COMFORTABLE.\nTHEREFORE PEACE IS ACHIEVED.', 0, -24, {
      size: 25,
      font: 'Lora',
      italic: true,
      weight: 400,
      fill: '#473421',
      maxWidth: 420,
      leading: 1.38
    });
    // Signature lines
    k.line([[-190, 96], [-40, 96]], SEPIA_INK, 2);
    k.line([[40, 96], [190, 96]], SEPIA_INK, 2);
    k.text('Gen. Matthew', -115, 86, {size: 22, font: 'Lora', italic: true, fill: ICE_BLUE, small: true, quiet: true});
    k.text('Cmdr. Kyle', 115, 86, {size: 22, font: 'Lora', italic: true, fill: HEAT_RED, small: true, quiet: true});
    // Wax seal
    if (sealU > 0) {
      const sc = k.mix(2, 1, k.ease.expoOut(k.clamp(sealU)));
      k.layer({x: 0, y: 108, scale: sc}, () => {
        k.circle(0, 0, 28, HEAT_RED, {stroke: '#6e1912', width: 3});
        k.circle(0, 0, 20, 'none', {stroke: '#f0b8a8', width: 1.5});
        k.text('70°', 0, 7, {size: 18, font: 'Anton', weight: 400, fill: '#f6ebd2', small: true, quiet: true});
      });
    }
  });
}

/** Archival Ken Burns documentary title card with brass corner brackets and serif typography. */
export function docTitleCard(k, {u = 1, title = 'THE THERMOSTAT WARS', tagline = 'Sixty-eight is winter. Seventy-two is treason.'} = {}) {
  parchmentBg(k, {dark: true});
  const a = k.clamp(u);
  // Decorative brass frame
  k.rr(86, 86, 1108, 548, 6, 'none', {stroke: BRASS, width: 3, alpha: .75 * a});
  k.rr(102, 102, 1076, 516, 4, 'none', {stroke: BRASS, width: 1.2, alpha: .45 * a});
  // Corner ornaments
  for (const [cx, cy] of [[102, 102], [1178, 102], [102, 618], [1178, 618]]) {
    k.circle(cx, cy, 8, BRASS, {alpha: .85 * a});
  }
  k.text('A RIZZTV ARCHIVAL DOCUMENTARY', 640, 212, {
    size: 22,
    font: 'Courier 10 Pitch',
    weight: 700,
    fill: '#d8be8a',
    tracking: 4,
    alpha: k.clamp(u * 2)
  });
  k.line([[380, 240], [900, 240]], BRASS, 2, {alpha: .7 * a});
  k.text(title, 640, 362, {
    size: 86,
    font: 'Cardo',
    weight: 700,
    fill: '#f7ebd2',
    tracking: 4,
    max: 1020,
    alpha: k.clamp((u - .1) * 2.5)
  });
  k.line([[440, 404], [840, 404]], BRASS, 2, {alpha: .7 * a});
  k.text(tagline, 640, 468, {
    size: 32,
    font: 'Lora',
    italic: true,
    weight: 400,
    fill: '#e6cfa0',
    alpha: k.clamp((u - .3) * 2.2)
  });
  k.text('APT. 4B — THE THREE-DAY SIEGE', 640, 548, {
    size: 18,
    font: 'Courier 10 Pitch',
    weight: 700,
    fill: '#a8926a',
    tracking: 3,
    small: true,
    quiet: true,
    alpha: k.clamp((u - .4) * 2)
  });
}

/** Sepia archival photograph matte frame with museum plate caption. */
export function archivalFrame(k, {plate = 'FIG. 1 — HALLWAY FRONT, DAY ONE'} = {}) {
  // Matte border
  k.rect(0, 0, k.W, 46, '#1a140e');
  k.rect(0, k.H - 46, k.W, 46, '#1a140e');
  k.rect(0, 0, 56, k.H, '#1a140e');
  k.rect(k.W - 56, 0, 56, k.H, '#1a140e');
  k.rr(56, 46, k.W - 112, k.H - 92, 4, 'none', {stroke: '#c9a66b', width: 2.5, alpha: .8});
  if (plate) {
    k.text(plate, 1212, 31, {
      size: 16,
      font: 'Courier 10 Pitch',
      weight: 700,
      fill: '#d8be8a',
      align: 'right',
      small: true,
      quiet: true
    });
  }
}
