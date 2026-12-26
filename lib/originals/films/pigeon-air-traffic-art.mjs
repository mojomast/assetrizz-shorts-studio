// Custom reusable art for TOWER CONTROL: PIGEON ONE (pigeon-air-traffic).
import { W, H, TAU, clamp, mix, ease } from '../cine.mjs';

const INK = '#121820';
const RADAR_GREEN = '#39ff88';
const AMBER = '#ffbe3b';
const ALERT_RED = '#ff4444';
const SKY_TOP = '#1f4e79';
const SKY_MID = '#6aa5d6';
const SKY_HORIZON = '#e8d7b7';

// Draw the city park skyline, trees, runway path, and bench-top ATC tower.
export function parkTowerBackdrop(k, { dusk = 0, fog = 0, redAlert = false, includeTower = true } = {}) {
  const topCol = redAlert ? '#2b0d14' : dusk > 0.5 ? '#15223d' : SKY_TOP;
  const midCol = redAlert ? '#5a1a22' : dusk > 0.5 ? '#5b4b7a' : SKY_MID;
  const botCol = redAlert ? '#a63838' : dusk > 0.5 ? '#e88b5a' : SKY_HORIZON;
  k.bg(k.lin(0, 0, 0, 440, topCol, midCol, botCol));

  // Soft drifting park clouds
  const drift = (k.t * 14) % 1500;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 270 + drift) % 1540) - 130;
    const cy = 62 + (i % 3) * 44;
    const sc = 0.75 + (i % 3) * 0.22;
    k.layer({ x: cx, y: cy, scale: sc, alpha: redAlert ? 0.35 : 0.72 }, () => {
      k.ellipse(0, 0, 96, 28, '#f8f4ea');
      k.ellipse(-36, -12, 48, 22, '#ffffff');
      k.ellipse(34, -10, 52, 24, '#ffffff');
    });
  }

  // Distant city skyline silhouettes
  const buildings = [
    [20, 260, 74, 150], [104, 215, 62, 195], [176, 250, 82, 160],
    [270, 190, 58, 220], [340, 240, 90, 170], [870, 225, 76, 185],
    [956, 185, 64, 225], [1030, 245, 86, 165], [1128, 210, 72, 200],
    [1208, 255, 76, 155]
  ];
  for (const [bx, by, bw, bh] of buildings) {
    k.rect(bx, by, bw, bh, dusk > 0.5 ? '#262b44' : '#536c84');
    // Subtle lit office windows
    for (let wy = by + 16; wy < by + bh - 26; wy += 24) {
      for (let wx = bx + 12; wx < bx + bw - 14; wx += 18) {
        if (k.rnd(wx * 7 + wy, 3) > 0.58) {
          k.rect(wx, wy, 7, 11, dusk > 0.5 ? '#ffd670' : '#cde0f0', { alpha: 0.48 });
        }
      }
    }
  }

  // Lush rolling park grass hills
  k.ellipse(320, 420, 460, 95, dusk > 0.5 ? '#2b4f38' : '#4a8546');
  k.ellipse(980, 425, 480, 100, dusk > 0.5 ? '#244532' : '#3d743b');
  k.rect(0, 410, W, 310, dusk > 0.5 ? '#223e2e' : '#3c6e3a');

  // Park tree line
  const trees = [90, 230, 385, 920, 1075, 1205];
  for (let i = 0; i < trees.length; i++) {
    const tx = trees[i];
    const ty = 372 + (i % 2) * 14;
    k.rect(tx - 9, ty - 28, 18, 66, '#5c3d28');
    k.circle(tx, ty - 54, 46, dusk > 0.5 ? '#1f442c' : '#2d6634', { stroke: INK, width: 2.5 });
    k.circle(tx - 24, ty - 38, 30, dusk > 0.5 ? '#265336' : '#3a7a40');
    k.circle(tx + 22, ty - 40, 32, dusk > 0.5 ? '#1b3b26' : '#27592d');
  }

  // Asphalt park path styled as Runway 27-Bench (dark lower band keeps subtitles crisp)
  k.poly([[0, 520], [W, 520], [W, H], [0, H]], '#2a3038');
  k.line([[0, 520], [W, 520]], '#cfd6de', 4);
  // Dashed runway centerline kept above y=550 or very muted so subtitle zone stays clean
  for (let x = 40; x < W; x += 110) {
    k.rect(x, 534, 52, 6, '#e6d8a2', { alpha: 0.45 });
  }
  // Subtle dark grounding vignette along bottom band for effortless caption legibility
  k.rect(0, 555, W, 165, k.lin(0, 555, 0, H, '#10141a00', '#0a0e1488'));

  if (includeTower) {
    benchTowerRig(k, 210, 495, { scale: 1 });
  }

  if (fog > 0.01) {
    k.rect(0, 0, W, H, '#d8dfd8', { alpha: clamp(fog) * 0.62 });
  }
}

// Draw the makeshift park-bench ATC tower with milk-crate console and paper-cup anemometer.
export function benchTowerRig(k, x, y, { scale = 1 } = {}) {
  k.layer({ x, y, scale }, () => {
    // Bench iron legs
    k.rect(-96, -54, 14, 62, '#222830', { stroke: INK, width: 2 });
    k.rect(82, -54, 14, 62, '#222830', { stroke: INK, width: 2 });
    // Wooden bench slats (backrest + seat)
    k.rr(-110, -118, 220, 20, 4, '#8b5a34', { stroke: INK, width: 2.5 });
    k.rr(-110, -92, 220, 20, 4, '#9a653c', { stroke: INK, width: 2.5 });
    k.rr(-116, -62, 232, 18, 4, '#7a4d2c', { stroke: INK, width: 2.5 });

    // Milk crate ATC console perched on the bench
    k.rr(-64, -158, 128, 44, 4, '#2f5d8a', { stroke: INK, width: 2.5 });
    for (let gx = -50; gx <= 40; gx += 22) {
      k.rect(gx, -148, 12, 24, '#1b3652');
    }

    // Stenciled TOWER 01 placard
    k.rr(-56, -84, 112, 28, 4, '#f2e8cf', { stroke: INK, width: 2 });
    k.text('TOWER 01', 0, -64, { size: 16, font: 'Archivo Black', fill: INK, quiet: true });

    // Rotating paper-cup anemometer mast on the right side
    k.rect(86, -214, 6, 152, '#495462', { stroke: INK, width: 2 });
    const spin = Math.cos(k.t * 9);
    k.line([[89 - 34 * spin, -210], [89 + 34 * spin, -210]], '#d0d7e0', 3);
    k.circle(89 - 34 * spin, -210, 8, '#f4efe6', { stroke: INK, width: 2 });
    k.circle(89 + 34 * spin, -210, 8, '#f4efe6', { stroke: INK, width: 2 });
    // Mini red beacon on mast top
    const blink = Math.sin(k.t * 6) > 0 ? 1 : 0.35;
    k.circle(89, -222, 6, ALERT_RED, { alpha: blink });
  });
}

// Draw the glowing phosphor-green ATC radar scope with a rotating salted pretzel sweep arm.
export function pretzelRadarScreen(k, x, y, r = 175, {
  alert = false,
  bitten = false,
  blips = [
    { id: 'PIG-01', a: 0.7, d: 0.42 },
    { id: 'PIG-04', a: 2.4, d: 0.66 },
    { id: 'PIG-07', a: 4.3, d: 0.56 }
  ],
  showGull = false
} = {}) {
  const accent = alert ? ALERT_RED : RADAR_GREEN;
  const sweep = (k.t * 1.9) % TAU;

  k.layer({ x, y }, () => {
    // Housing bezel
    k.circle(0, 0, r + 18, '#1e252d', { stroke: INK, width: 5 });
    k.circle(0, 0, r + 8, '#2d3742', { stroke: '#4d5b6b', width: 2 });
    // Phosphor screen
    k.circle(0, 0, r, k.rad(0, 0, r, alert ? '#2e0d12' : '#0b2919', '#05110a'));

    // Range rings & crosshairs
    for (const f of [0.33, 0.66, 0.96]) {
      k.circle(0, 0, r * f, null, { stroke: accent, width: 1.4, alpha: 0.35 });
    }
    k.line([[-r, 0], [r, 0]], accent, 1.2, { alpha: 0.3 });
    k.line([[0, -r], [0, r]], accent, 1.2, { alpha: 0.3 });

    // Sweep wedge glow
    const c = k.ctx;
    c.save();
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, sweep - 0.65, sweep);
    c.closePath();
    c.fillStyle = alert ? '#ff444438' : '#39ff8838';
    c.fill();
    c.restore();

    // The Salted Pretzel Sweep Arm!
    k.layer({ rot: (sweep * 180) / Math.PI }, () => {
      // Main pretzel crust loops along the sweep axis
      const len = bitten ? r * 0.68 : r * 0.92;
      k.line([[0, 0], [len, 0]], '#8c4b1e', 11, { cap: 'round' });
      k.line([[0, 0], [len, 0]], '#c87532', 6, { cap: 'round' });
      // Pretzel knot center
      k.ellipse(len * 0.38, -11, 22, 12, null, { stroke: '#b86728', width: 7 });
      k.ellipse(len * 0.38, 11, 22, 12, null, { stroke: '#b86728', width: 7 });
      // Coarse salt crystals
      for (const [sx, sy] of [[len * 0.2, -3], [len * 0.42, -16], [len * 0.56, 12], [len * 0.72, -2]]) {
        k.rect(sx, sy, 5, 5, '#ffffff', { alpha: 0.92 });
      }
      if (bitten) {
        // Bite mark notches at tip
        k.circle(len + 4, -4, 7, '#05110a');
        k.circle(len + 6, 5, 6, '#05110a');
      }
    });

    // Center runway FRY-01 marker
    k.star(0, 0, 10, 5, 5, AMBER);
    k.text('FRY-01', 0, 22, { size: 12, font: 'DejaVu Sans Mono', fill: AMBER, quiet: true });

    // Pigeon blips
    for (const b of blips) {
      const ang = b.a + k.t * 0.55;
      const bx = Math.cos(ang) * r * b.d;
      const by = Math.sin(ang) * r * b.d;
      const pulse = 0.55 + 0.45 * Math.sin(k.t * 7 + b.a);
      k.circle(bx, by, 7, accent, { alpha: pulse });
      k.circle(bx, by, 13, null, { stroke: accent, width: 1.5, alpha: pulse * 0.55 });
      k.text(b.id, bx + 14, by - 8, { size: 12, font: 'DejaVu Sans Mono', fill: accent, align: 'left', quiet: true });
    }

    // Rogue Seagull giant blip
    if (showGull) {
      const gx = Math.cos(-0.6 + k.t * 0.3) * r * 0.55;
      const gy = Math.sin(-0.6 + k.t * 0.3) * r * 0.55;
      const blink = Math.sin(k.t * 10) > 0 ? 1 : 0.4;
      k.circle(gx, gy, 15, ALERT_RED, { alpha: blink });
      k.rr(gx - 22, gy - 22, 44, 44, 4, null, { stroke: ALERT_RED, width: 2.5, alpha: blink });
      k.text('GULL-X', gx + 26, gy - 6, { size: 14, font: 'Archivo Black', fill: ALERT_RED, align: 'left', quiet: true });
    }
  });
}

// Draw the single dropped golden crinkle-cut french fry on Runway 27-Bench.
export function goldenFrenchFry(k, x, y, { scale = 1, rot = -12, gleam = true } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    // Contact shadow
    k.ellipse(4, 14, 52, 11, '#00000066');
    // Crinkle-cut fry body
    const c = k.ctx;
    c.beginPath();
    c.moveTo(-48, -10);
    for (let px = -42; px <= 46; px += 12) {
      c.lineTo(px, px % 24 === 0 ? -13 : -7);
    }
    c.lineTo(50, 9);
    for (let px = 44; px >= -46; px -= 12) {
      c.lineTo(px, px % 24 === 0 ? 12 : 6);
    }
    c.closePath();
    k.ink(k.lin(0, -14, 0, 14, '#ffe169', '#f2a922', '#c97a10'), { stroke: INK, width: 2.6 });

    // Golden highlight ridge
    k.line([[-38, -4], [38, -4]], '#fff3b0', 3, { alpha: 0.75, cap: 'round' });

    // Salt crystals
    for (const [sx, sy] of [[-26, -2], [-6, 3], [14, -5], [30, 2]]) {
      k.rect(sx, sy, 4, 4, '#ffffff', { alpha: 0.92 });
    }

    // Heroic shimmer star
    if (gleam) {
      const s = 0.7 + 0.35 * Math.sin(k.t * 6);
      k.star(18, -16, 13 * s, 4 * s, 4, '#fff8d6', { alpha: 0.9 });
    }
  });
}

// Draw a dropped onion ring for the post-credits stinger.
export function droppedOnionRing(k, x, y, { scale = 1 } = {}) {
  k.layer({ x, y, scale }, () => {
    k.ellipse(4, 16, 42, 12, '#00000066');
    k.ellipse(0, 0, 38, 22, null, { stroke: INK, width: 17 });
    k.ellipse(0, 0, 38, 22, null, { stroke: '#d68627', width: 12 });
    k.ellipse(0, -2, 36, 19, null, { stroke: '#f7c156', width: 4 });
    const s = 0.75 + 0.25 * Math.sin(k.t * 7);
    k.star(24, -18, 12 * s, 4 * s, 4, '#fff4c2');
  });
}

// Draw an expressive city pigeon with wing-flap animation, goggles, landing gear, and optional fry.
export function cityPigeon(k, x, y, {
  scale = 1,
  flip = false,
  bank = 0,
  flapSpeed = 14,
  gearDown = false,
  goggles = true,
  carryingFry = false,
  callsign = ''
} = {}) {
  const wing = Math.sin(k.t * flapSpeed);
  k.layer({ x, y, sx: (flip ? -1 : 1) * scale, sy: scale, rot: bank }, () => {
    // Far wing
    k.layer({ x: -4, y: -12, rot: -26 + wing * 36 }, () => {
      k.poly([[0, 0], [-42, -32], [-56, -8], [-18, 6]], '#5c6b7a', { stroke: INK, width: 2.2 });
    });

    // Tail feathers
    k.poly([[-32, 6], [-64, 18], [-58, 2], [-34, -4]], '#3f4b57', { stroke: INK, width: 2.2 });

    // Plump grey body
    k.ellipse(0, 4, 38, 22, '#8b99a8', { stroke: INK, width: 2.5 });
    // Two dark wing bars on body
    k.line([[-14, 2], [10, 6]], '#333d47', 4, { cap: 'round' });
    k.line([[-10, 10], [14, 13]], '#333d47', 3.5, { cap: 'round' });

    // Iridescent green/purple neck band
    k.ellipse(24, -8, 15, 13, '#389978', { stroke: INK, width: 2 });
    k.ellipse(22, -4, 12, 7, '#7c5299', { alpha: 0.72 });

    // Head
    k.circle(32, -22, 15, '#7e8c9b', { stroke: INK, width: 2.4 });
    // Beak
    k.poly([[45, -24], [60, -19], [45, -15]], '#e6b84c', { stroke: INK, width: 2 });
    // White cere
    k.circle(45, -23, 3.2, '#f4f4f4');

    // Eye or aviator goggles
    if (goggles) {
      k.line([[18, -26], [42, -25]], '#3b2c1e', 4);
      k.circle(35, -24, 6.5, '#7be3ff', { stroke: '#4a3520', width: 2.6 });
      k.circle(36.5, -25.5, 2, '#ffffff');
    } else {
      k.circle(36, -24, 4, '#ff8c24', { stroke: INK, width: 1.5 });
      k.circle(37, -24, 1.8, INK);
    }

    // Carrying the golden fry in beak!
    if (carryingFry) {
      goldenFrenchFry(k, 74, -14, { scale: 0.42, rot: 14, gleam: true });
    }

    // Landing gear (tiny orange pigeon feet)
    if (gearDown) {
      k.line([[2, 22], [8, 42]], '#e86f38', 3.5);
      k.line([[8, 42], [20, 44]], '#e86f38', 3);
      k.line([[8, 42], [15, 49]], '#e86f38', 3);
      k.line([[-10, 22], [-6, 40]], '#d65d28', 3.5);
      k.line([[-6, 40], [5, 43]], '#d65d28', 3);
    } else {
      k.line([[-8, 22], [-20, 26]], '#e86f38', 3);
    }

    // Near wing
    k.layer({ x: 2, y: -4, rot: 10 - wing * 42 }, () => {
      k.poly([[0, 0], [-46, -26], [-62, -2], [-22, 14]], '#758596', { stroke: INK, width: 2.4 });
      k.line([[-16, -6], [-46, -12]], '#3a4654', 3);
    });
  });

  if (callsign) {
    k.rr(x - 36, y - 58 * scale, 72, 20, 5, '#0b141ccc', { stroke: RADAR_GREEN, width: 1.4 });
    k.text(callsign, x, y - 43 * scale, { size: 12, font: 'DejaVu Sans Mono', fill: RADAR_GREEN, quiet: true });
  }
}

// Draw the menacing oversized rogue coastal seagull violating Class-B airspace.
export function rogueSeagull(k, x, y, { scale = 1, flip = false, bank = 0, lockBox = false } = {}) {
  const wing = Math.sin(k.t * 9.5);
  k.layer({ x, y, sx: (flip ? -1 : 1) * scale, sy: scale, rot: bank }, () => {
    // Far swept wing
    k.layer({ x: -8, y: -14, rot: -20 + wing * 28 }, () => {
      k.poly([[0, 0], [-74, -48], [-108, -22], [-34, 8]], '#b6c2cf', { stroke: INK, width: 2.8 });
      k.poly([[-74, -48], [-108, -22], [-86, -18]], '#232a32');
    });

    // White body
    k.ellipse(0, 6, 54, 28, '#f4f6f8', { stroke: INK, width: 2.8 });
    k.poly([[-44, 6], [-84, 18], [-78, -2], [-44, -6]], '#e6ebf0', { stroke: INK, width: 2.4 });

    // Thick neck and head
    k.circle(44, -22, 22, '#ffffff', { stroke: INK, width: 2.8 });

    // Sharp yellow beak with iconic red spot
    k.poly([[62, -26], [96, -17], [90, -10], [60, -12]], '#f2c138', { stroke: INK, width: 2.4 });
    k.circle(82, -13, 4.5, ALERT_RED);

    // Angry gull eye + furrowed brow
    k.circle(50, -25, 5, '#ffe066', { stroke: INK, width: 1.8 });
    k.circle(51, -25, 2.2, INK);
    k.line([[40, -33], [60, -27]], INK, 4.2, { cap: 'round' });

    // Near wing with black tips
    k.layer({ x: 4, y: -4, rot: 14 - wing * 32 }, () => {
      k.poly([[0, 0], [-78, -36], [-112, -4], [-36, 18]], '#cfd8e3', { stroke: INK, width: 2.8 });
      k.poly([[-78, -36], [-112, -4], [-86, 4]], '#1c2229');
    });
  });

  if (lockBox) {
    const s = 88 * scale;
    const blink = Math.sin(k.t * 10) > 0 ? 1 : 0.45;
    k.rr(x - s, y - s * 0.72, s * 2, s * 1.44, 6, null, { stroke: ALERT_RED, width: 3, alpha: blink });
    k.text('CLASS-B VIOLATION', x, y - s * 0.78, { size: 14, font: 'Archivo Black', fill: ALERT_RED, quiet: true });
  }
}

// Draw a park toddler stroller with circular holding-pattern airspace rings above it.
export function toddlerStroller(k, x, y, { scale = 1, showRings = true } = {}) {
  k.layer({ x, y, scale }, () => {
    if (showRings) {
      k.ellipse(0, -150, 210, 44, null, { stroke: RADAR_GREEN, width: 2.5, alpha: 0.65 });
      k.ellipse(0, -210, 170, 34, null, { stroke: AMBER, width: 2, alpha: 0.55 });
      k.text('HOLDING PATTERN · 400 FT', 0, -256, { size: 15, font: 'DejaVu Sans Mono', fill: AMBER, quiet: true });
    }
    // Frame & push handle
    k.line([[-58, -106], [-32, -46], [42, -46]], '#333d47', 6, { cap: 'round' });
    k.line([[-70, -106], [-52, -106]], '#1a2028', 8, { cap: 'round' });
    // Canopy & seat fabric
    k.arc(-6, -68, 46, Math.PI, Math.PI * 1.85, '#e85d4a', { stroke: INK, width: 3 });
    k.rr(-42, -70, 84, 34, 10, '#3a7ca5', { stroke: INK, width: 3 });
    // Sippy cup on tray
    k.rr(34, -84, 16, 22, 4, '#ffd23f', { stroke: INK, width: 2 });
    k.rect(38, -90, 8, 6, '#e85d4a');
    // Wheels
    const spin = (k.t * 180) % 360;
    for (const wx of [-32, 36]) {
      k.circle(wx, -16, 18, '#222830', { stroke: INK, width: 3 });
      k.circle(wx, -16, 8, '#cfd6de');
      k.layer({ x: wx, y: -16, rot: spin }, () => k.line([[-7, 0], [7, 0]], INK, 2));
    }
  });
}

// Draw a stone park fountain with animated water arcs and a whipping crosswind windsock.
export function parkFountain(k, x, y, { scale = 1, wind = 1 } = {}) {
  k.layer({ x, y, scale }, () => {
    // Stone basin
    k.ellipse(0, 0, 150, 34, '#8b95a0', { stroke: INK, width: 3 });
    k.ellipse(0, -6, 134, 24, '#4fa3d1');
    // Pedestal & upper bowl
    k.rr(-24, -108, 48, 98, 6, '#9ea8b3', { stroke: INK, width: 2.8 });
    k.ellipse(0, -108, 72, 18, '#adb7c2', { stroke: INK, width: 2.8 });

    // Blown water spray arcs (bent horizontally by crosswind)
    for (let i = 0; i < 7; i++) {
      const ph = ((k.t * 2.2 + i * 0.16) % 1);
      const sx = mix(0, 130 * wind + (i - 3) * 18, ph);
      const sy = -114 - Math.sin(ph * Math.PI) * 78 + ph * ph * 112;
      k.circle(sx, sy, 6 + (1 - ph) * 5, '#cdefff', { alpha: 0.78 * (1 - ph * 0.5) });
    }

    // Red-and-white striped park windsock mast on left
    k.rect(-195, -230, 7, 232, '#495462', { stroke: INK, width: 2 });
    const whip = Math.sin(k.t * 16) * 8;
    const wLen = 92 * clamp(wind, 0.4, 1.3);
    k.poly([
      [-188, -222],
      [-188 + wLen, -214 + whip],
      [-188 + wLen, -196 + whip],
      [-188, -192]
    ], '#f4f6f8', { stroke: INK, width: 2.4 });
    // Red stripes on windsock
    for (let s = 0; s < 3; s++) {
      const x1 = -188 + (s * 2 * wLen) / 5;
      const x2 = -188 + ((s * 2 + 1) * wLen) / 5;
      k.rect(x1, -220 + s * 2, x2 - x1, 22, '#e63946', { alpha: 0.92 });
    }
  });
}

// Draw the looming municipal street sweeper truck (SWEEP-9) with spinning bristles and beacon.
export function streetSweeper(k, x, y, { scale = 1, lights = true } = {}) {
  k.layer({ x, y, scale }, () => {
    // Headlight cones cutting through dust/mist
    if (lights) {
      k.poly([[-170, -54], [-460, -140], [-460, 42], [-170, -20]], '#fff3b0', { alpha: 0.22 });
    }

    // Main sanitation truck body
    k.rr(-168, -172, 336, 126, 14, '#e0a82e', { stroke: INK, width: 3.5 });
    // White municipal stripe
    k.rect(-166, -104, 332, 22, '#f4f6f8');
    k.text('SWEEP-9', 24, -87, { size: 18, font: 'Archivo Black', fill: INK, quiet: true });

    // Cab windshield on left (approaching right-to-left)
    k.rr(-154, -156, 84, 46, 8, '#2b455c', { stroke: INK, width: 2.8 });
    k.line([[-142, -146], [-112, -118]], '#7fc8f8', 4, { alpha: 0.45 });

    // Flashing amber warning beacon on roof
    const blink = Math.sin(k.t * 14) > 0 ? 1 : 0.35;
    k.rr(-120, -198, 28, 26, 6, AMBER, { stroke: INK, width: 2.5 });
    k.circle(-106, -186, 36 * blink, AMBER, { alpha: 0.28 * blink });

    // Heavy grille & headlights
    k.rr(-174, -82, 22, 38, 4, '#2d353e', { stroke: INK, width: 2.4 });
    k.circle(-170, -64, 9, '#fff5b8');

    // Giant spinning street-sweeper bristle drum underneath front
    const spin = (k.t * 420) % 360;
    k.layer({ x: -112, y: -22, rot: spin }, () => {
      k.circle(0, 0, 34, '#39424d', { stroke: INK, width: 3 });
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10;
        k.line([[0, 0], [Math.cos(a) * 38, Math.sin(a) * 38]], '#d4c89a', 4);
      }
      k.circle(0, 0, 10, '#e63946');
    });

    // Heavy rear wheels
    for (const wx of [-24, 108]) {
      k.circle(wx, -26, 30, '#1e242b', { stroke: INK, width: 3 });
      k.circle(wx, -26, 13, '#b8c2cc');
    }
  });
}

// Draw dual-circle binocular optical mask with upper reticle telemetry (keeps y>=550 clear).
export function binocularsOverlay(k, { label = 'RUNWAY 27-BENCH', wind = 'WIND 270 @ 18 KT' } = {}) {
  const c = k.ctx;
  c.save();
  c.fillStyle = '#070a0f';
  c.beginPath();
  c.rect(0, 0, W, H);
  // Two overlapping lens cutouts
  c.arc(430, 345, 290, 0, TAU, true);
  c.arc(850, 345, 290, 0, TAU, true);
  c.fill('evenodd');
  c.restore();

  // Subtle green optical crosshairs inside lenses
  k.line([[330, 345], [530, 345]], RADAR_GREEN, 1.4, { alpha: 0.55 });
  k.line([[430, 245], [430, 445]], RADAR_GREEN, 1.4, { alpha: 0.55 });
  k.line([[750, 345], [950, 345]], RADAR_GREEN, 1.4, { alpha: 0.55 });
  k.line([[850, 245], [850, 445]], RADAR_GREEN, 1.4, { alpha: 0.55 });

  // Upper telemetry labels (well clear of subtitle band)
  k.text(label, 430, 118, { size: 17, font: 'DejaVu Sans Mono', fill: RADAR_GREEN, quiet: true });
  k.text(wind, 850, 118, { size: 17, font: 'DejaVu Sans Mono', fill: AMBER, quiet: true });
}

// Draw neon-tape breadstick marshalling wands in Kyle's hands.
export function breadstickWands(k, x, y, { scale = 1, wave = 1 } = {}) {
  const w1 = Math.sin(k.t * 10) * 32 * wave;
  const w2 = Math.cos(k.t * 10) * 32 * wave;
  k.layer({ x, y, scale }, () => {
    k.layer({ x: -48, y: -12, rot: -35 + w1 }, () => {
      k.rr(-6, -68, 12, 74, 5, '#d9a05b', { stroke: INK, width: 2 });
      k.rr(-7, -64, 14, 38, 4, '#ff6a2a', { alpha: 0.92 });
    });
    k.layer({ x: 48, y: -12, rot: 35 + w2 }, () => {
      k.rr(-6, -68, 12, 74, 5, '#d9a05b', { stroke: INK, width: 2 });
      k.rr(-7, -64, 14, 38, 4, '#ff6a2a', { alpha: 0.92 });
    });
  });
}

// Draw subtle top-right ATC telemetry bar (strictly y: 18..58, never touching subtitles).
export function atcHudTop(k, { sector = 'BENCH TOWER', freq = '118.4 MHz', status = 'RUSH HOUR', alert = false } = {}) {
  const col = alert ? ALERT_RED : RADAR_GREEN;
  k.rr(860, 16, 396, 40, 8, '#091017cc', { stroke: col, width: 1.6 });
  k.circle(882, 36, 6, col, { alpha: 0.55 + 0.45 * Math.sin(k.t * 8) });
  k.text(`${sector} · ${freq} · ${status}`, 900, 42, {
    size: 14,
    font: 'DejaVu Sans Mono',
    fill: '#eef4fa',
    align: 'left',
    quiet: true
  });
}

// Draw the designed aviation-thriller title sequence card for TOWER CONTROL: PIGEON ONE.
export function atcStripTitle(k, { progress = 1 } = {}) {
  const u = clamp(progress);
  const slam1 = ease.expoOut(clamp(u * 2.2));
  const slam2 = ease.expoOut(clamp((u - 0.18) * 2.2));
  const subA = ease.out(clamp((u - 0.42) * 2.4));

  k.bg(k.lin(0, 0, W, H, '#08111a', '#102436', '#070e15'));
  k.grid({ gap: 48, color: '#39ff8814', width: 1, dx: (k.t * 28) % 48 });

  // Background pretzel radar silhouette
  k.layer({ x: 960, y: 350, alpha: 0.34 }, () => {
    pretzelRadarScreen(k, 0, 0, 230, { alert: false });
  });

  // Aviation hazard chevron stripes on left edge
  k.rect(0, 0, 20, H, AMBER);
  k.rect(20, 0, 8, H, RADAR_GREEN);

  // Title typography
  k.layer({ x: mix(-280, 96, slam1), y: 245, alpha: slam1 }, () => {
    k.text('TOWER CONTROL:', 0, 0, {
      size: 62,
      font: 'Archivo Black',
      fill: AMBER,
      align: 'left',
      stroke: INK,
      width: 6
    });
  });

  k.layer({ x: mix(1400, 96, slam2), y: 378, alpha: slam2 }, () => {
    k.text('PIGEON ONE', 0, 0, {
      size: 118,
      font: 'Anton',
      fill: '#ffffff',
      align: 'left',
      stroke: INK,
      width: 8
    });
  });

  k.rect(96, 412, 640 * slam2, 5, RADAR_GREEN);

  if (subA > 0.02) {
    k.text('RUNWAY 27-BENCH · ONE FRY · FOURTEEN FLOCKS', 96, 464, {
      size: 24,
      font: 'DejaVu Sans Mono',
      fill: '#c8f5dc',
      align: 'left',
      alpha: subA
    });
  }
}
