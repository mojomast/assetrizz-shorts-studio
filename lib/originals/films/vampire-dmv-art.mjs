// Reusable gothic-bureaucracy art helpers for NIGHT SHIFT AT THE DMV (vampire-dmv).
import {clamp, mix, ease, TAU} from '../cine.mjs';

export const GOTHIC_BG = '#140e1f';
export const CRIMSON = '#9e1b32';
export const BRIGHT_RED = '#e63946';
export const GOLD = '#f2c96b';
export const DMV_MINT = '#b8cfb8';
export const DMV_WALL = '#d3dac9';
export const FLUORESCENT = '#e8f7e6';
export const INK = '#1a1523';
export const PARCHMENT = '#efe1bd';
export const DAWN_ORANGE = '#ff8c42';

// Retro glowing 24-HR DMV neon sign with a tiny perched bat silhouette.
export function dmvNeonSign(k, x, y, {scale = 1, flicker = true} = {}) {
  const pulse = flicker ? (.86 + .14 * Math.sin(k.t * 17) * Math.cos(k.t * 5.3)) : 1;
  k.layer({x, y, scale}, () => {
    k.rr(-190, -56, 380, 112, 14, '#1a1626', {stroke: '#3a324d', width: 5});
    k.rr(-178, -44, 356, 88, 9, '#120e1b', {stroke: '#5be3a6', width: 3, alpha: pulse});
    k.text('24-HR DMV', 0, 8, {
      size: 46, font: 'Anton', weight: 400, fill: '#7effc0',
      stroke: '#166b46', width: 4, tracking: 4, alpha: pulse, small: true
    });
    k.text('TRI-STATE NIGHT BRANCH', 0, 34, {
      size: 15, font: 'Inter', weight: 700, fill: '#ff8a8a',
      tracking: 3, alpha: pulse * .9, small: true
    });
    // Tiny silhouette bat perched on top-right corner
    k.layer({x: 145, y: -62, scale: .42}, () => {
      k.ellipse(0, 0, 16, 20, '#0c0814');
      k.poly([[-12, -4], [-48, -22], [-34, 10], [-10, 8]], '#0c0814');
      k.poly([[12, -4], [48, -22], [34, 10], [10, 8]], '#0c0814');
      k.circle(-5, -6, 2.5, GOLD);
      k.circle(5, -6, 2.5, GOLD);
    });
  });
}

// Top-right sunrise countdown HUD (stays clear of subtitle zone and top-left RizzTV bug).
export function sunriseHud(k, {clock = '03:47 AM', minsLeft = 91, urgent = false} = {}) {
  const accent = urgent ? BRIGHT_RED : GOLD;
  const blink = urgent ? (.7 + .3 * Math.sin(k.t * 8)) : 1;
  k.layer({x: 1095, y: 42}, () => {
    k.rr(-158, -26, 316, 62, 10, '#120d1ce6', {stroke: accent, width: 2.5, alpha: blink});
    k.text(clock, -142, -1, {size: 21, font: 'Courier 10 Pitch', weight: 700, fill: '#ffffff', align: 'left', quiet: true});
    k.text(`SUNRISE: ${minsLeft}m`, 142, -1, {size: 18, font: 'Courier 10 Pitch', weight: 700, fill: accent, align: 'right', quiet: true});
    // Progress bar toward dawn
    const progress = clamp(1 - minsLeft / 95);
    k.rr(-142, 12, 284, 12, 6, '#2b223d');
    k.rr(-142, 12, Math.max(12, 284 * progress), 12, 6, urgent ? BRIGHT_RED : DAWN_ORANGE);
  });
}

// Red LED DMV "NOW SERVING" wall display.
export function nowServingBoard(k, x, y, {num = 'B-666', label = 'NOW SERVING', scale = 1} = {}) {
  k.layer({x, y, scale}, () => {
    k.rr(-130, -56, 260, 112, 10, '#1a1a1f', {stroke: '#555866', width: 4});
    k.rect(-116, -44, 232, 24, '#2a2a33');
    k.text(label, 0, -27, {size: 15, font: 'Inter', weight: 800, fill: '#d6dfd0', tracking: 2, small: true});
    k.rr(-116, -14, 232, 58, 6, '#0d0608', {stroke: '#3a161c', width: 2});
    k.text(num, 0, 32, {
      size: 46, font: 'Courier 10 Pitch', weight: 700, fill: '#ff3b4e',
      shadow: [0, 0, 10, '#ff2233aa'], small: true
    });
  });
}

// High crimson-lined gothic vampire collar & cravat worn around Count Vladislav's shoulders.
export function vampireCollar(k, x, y, scale = 1) {
  k.layer({x, y, scale}, () => {
    // High winged gothic collar behind head/shoulders
    k.poly([[-72, 24], [-96, -82], [-34, -42], [0, -24], [34, -42], [96, -82], [72, 24]], '#120b1a', {
      stroke: '#2e1d3d', width: 3
    });
    k.poly([[-62, 20], [-82, -68], [-32, -34], [0, -18], [32, -34], [82, -68], [62, 20]], CRIMSON);
    // Silver bat clasp + cravat
    k.poly([[-18, 22], [18, 22], [12, 74], [0, 88], [-12, 74]], '#f2ece1', {stroke: '#c9bfa8', width: 2});
    k.circle(0, 30, 8, GOLD, {stroke: '#5e4312', width: 2});
  });
}

// Gothic-bureaucracy title card combining a crimson stained-glass arch with a DMV ticket stub.
export function dmvTitleCard(k, {u = 1, title = 'NIGHT SHIFT AT THE DMV', tagline = 'Expired Since 1792. Please Take a Number.'} = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#10091a', '#24132e', '#1a2420'));
  // Subtle stained-glass gothic arch behind title
  k.layer({x: 640, y: 360, alpha: .35 * u}, () => {
    k.circle(0, -120, 260, k.rad(0, -120, 260, '#9e1b3288', '#140e1f00'));
    for (let i = -3; i <= 3; i++) {
      k.line([[i * 90, -340], [i * 90, 340]], '#3f234f', 2);
    }
    k.arc(0, -40, 260, 270, 90, {stroke: GOLD, width: 4});
  });
  // Decorative DMV ticket stub badge above title
  const stubY = mix(-80, 145, ease.back(clamp(u * 1.2)));
  k.layer({x: 640, y: stubY, rot: -2.5}, () => {
    k.rr(-130, -42, 260, 84, 8, '#f5e8c8', {stroke: '#b59f72', width: 3});
    k.rect(-130, -42, 260, 22, CRIMSON);
    k.text('TAKE A NUMBER', 0, -26, {size: 13, font: 'Inter', weight: 800, fill: '#fff', tracking: 2, small: true});
    k.text('B-666', 0, 24, {size: 42, font: 'Courier 10 Pitch', weight: 700, fill: INK, small: true});
  });
  // Main title & tagline
  k.layer({x: 640, y: 345, scale: mix(.88, 1, ease.out(u)), alpha: u}, () => {
    k.text(title, 0, 0, {
      size: 86, font: 'Anton', weight: 400, fill: '#fff5dc',
      stroke: '#3a0b18', width: 10, tracking: 4, shadow: [0, 8, 18, '#000000cc']
    });
    k.rect(-340, 24, 680, 4, GOLD, {alpha: .85});
    k.text(tagline, 0, 72, {
      size: 30, font: 'Lora', italic: true, weight: 600, fill: '#b8e8c8'
    });
  });
}

// Close-up insert of Vladislav's 1792 parchment birth certificate with slamming red rubber stamp.
export function birthCertInsert(k, {stampU = 0} = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#1c1824', '#2a2d28'));
  // Counter surface
  k.rect(0, 500, 1280, 220, '#8d998b');
  k.layer({x: 640, y: 305, rot: -1.5}, () => {
    // Parchment sheet
    k.rr(-330, -225, 660, 450, 8, PARCHMENT, {stroke: '#8a7248', width: 6, shadow: [0, 12, 24, '#00000099']});
    k.rr(-310, -205, 620, 410, 4, 'none', {stroke: '#b0915a', width: 2});
    k.text('CERTIFICATE OF LIVE BIRTH', 0, -148, {size: 30, font: 'Lora', weight: 700, fill: '#3d2817', tracking: 2});
    k.line([[-240, -132], [240, -132]], '#8a7248', 2);
    k.text('NAME: COUNT VLADISLAV III', 0, -76, {size: 28, font: 'Lora', italic: true, fill: '#2a1a0e'});
    k.text('DATE: OCT 31, 1792', 0, -22, {size: 28, font: 'Lora', italic: true, fill: '#2a1a0e'});
    k.text('PARISH: CASTLE DREAD', 0, 32, {size: 26, font: 'Lora', italic: true, fill: '#2a1a0e'});
    k.text('INK: FINE CALFSKIN & QUILL', 0, 86, {size: 20, font: 'Lora', fill: '#6e5638', small: true});
    // Crimson wax seal
    k.circle(210, 130, 42, CRIMSON, {stroke: '#5e0e1c', width: 4});
    k.circle(210, 130, 30, 'none', {stroke: GOLD, width: 2, alpha: .7});
    k.text('1792', 210, 138, {size: 20, font: 'Lora', weight: 700, fill: GOLD, small: true});
  });

  // Slamming red rubber stamp: INVALID: NO BARCODE
  if (stampU > 0) {
    const s = mix(2.4, 1, ease.expoOut(clamp(stampU)));
    k.layer({x: 640, y: 310, rot: -12, scale: s, alpha: clamp(stampU * 3)}, () => {
      k.rr(-275, -52, 550, 104, 10, '#e6394626', {stroke: BRIGHT_RED, width: 8});
      k.text('INVALID: NO BARCODE', 0, 14, {
        size: 36, font: 'Anton', weight: 400, fill: BRIGHT_RED, tracking: 2
      });
    });
  }
}

// Castle Dread "Utility Bill" overlay card showing 0.00 kWh and haunted moat.
export function castleUtilityBill(k, x, y, {u = 1} = {}) {
  k.layer({x, y, scale: mix(.85, 1, ease.back(clamp(u))), alpha: clamp(u * 2)}, () => {
    k.rr(-255, -150, 510, 300, 12, '#f7f3e8', {stroke: '#546158', width: 4, shadow: [0, 10, 20, '#000000aa']});
    k.rect(-255, -150, 510, 52, '#24302c');
    k.text('CASTLE DREAD UTILITY AUDIT', 0, -116, {size: 22, font: 'Anton', weight: 400, fill: GOLD, tracking: 2});
    k.text('ELECTRIC: 0.00 kWh (3,000 CANDLES)', 0, -45, {size: 22, font: 'Courier 10 Pitch', weight: 700, fill: INK});
    k.text('WATER: HAUNTED MOAT (UNMETERED)', 0, 10, {size: 22, font: 'Courier 10 Pitch', weight: 700, fill: INK});
    k.text('WI-FI: NONE (CARRIER BATS ONLY)', 0, 65, {size: 22, font: 'Courier 10 Pitch', weight: 700, fill: INK});
    k.rr(-185, 94, 370, 38, 6, BRIGHT_RED);
    k.text('PROOF OF RESIDENCY: FAILED', 0, 120, {size: 18, font: 'Inter', weight: 800, fill: '#fff', small: true});
  });
}

// Classic DMV Snellen eye chart with line 4 reading "B A T S".
export function eyeChart(k, x, y, scale = 1, {highlightLine4 = 0, blur = 0} = {}) {
  k.layer({x, y, scale, blur}, () => {
    k.rr(-170, -240, 340, 480, 8, '#f6f8f2', {stroke: '#445047', width: 6, shadow: [0, 8, 18, '#00000055']});
    k.text('DMV VISION TEST', 0, -206, {size: 16, font: 'Inter', weight: 800, fill: '#445047', tracking: 2, small: true});
    k.text('E', 0, -120, {size: 86, font: 'Courier 10 Pitch', weight: 700, fill: '#111', small: true});
    k.text('F   P', 0, -56, {size: 56, font: 'Courier 10 Pitch', weight: 700, fill: '#111', small: true});
    k.text('T  O  Z', 0, 0, {size: 40, font: 'Courier 10 Pitch', weight: 700, fill: '#111', small: true});
    // Green / red divider lines
    k.rect(-135, 16, 270, 5, '#2b9348');
    // Line 4: B A T S
    if (highlightLine4 > 0) {
      k.rr(-140, 32, 280, 48, 6, '#ffd23f55', {stroke: '#e63946', width: 3, alpha: highlightLine4});
    }
    k.text('4', -148, 64, {size: 16, font: 'Inter', weight: 800, fill: '#c1121f', small: true});
    k.text('B  A  T  S', 0, 68, {size: 32, font: 'Courier 10 Pitch', weight: 700, fill: '#111'});
    k.rect(-135, 86, 270, 4, '#c1121f');
    k.text('L P E D F C Z', 0, 126, {size: 20, font: 'Courier 10 Pitch', weight: 700, fill: '#222', small: true});
    k.text('E D F C Z P', 0, 164, {size: 15, font: 'Courier 10 Pitch', weight: 700, fill: '#333', small: true});
    k.text('F E L O P Z D', 0, 198, {size: 12, font: 'Courier 10 Pitch', weight: 700, fill: '#444', small: true});
  });
}

// Animated vampire bat (Vladislav in bat form) with flapping crimson-lined wings and tiny fangs.
export function vampireBat(k, x, y, scale = 1, {flapSpeed = 14, upsideDown = false} = {}) {
  const flap = Math.sin(k.t * flapSpeed);
  const wingY = flap * 42;
  k.layer({x, y, scale, sy: upsideDown ? -1 : 1}, () => {
    // Left wing
    k.poly([
      [-14, -4], [-72, -36 + wingY], [-120, -14 + wingY * 1.1],
      [-92, 24 + wingY * .5], [-56, 16 + wingY * .3], [-16, 14]
    ], '#181024', {stroke: '#36224a', width: 2.5});
    k.poly([
      [-18, 0], [-68, -24 + wingY], [-94, 14 + wingY * .5], [-54, 10 + wingY * .3]
    ], CRIMSON, {alpha: .8});
    // Right wing
    k.poly([
      [14, -4], [72, -36 + wingY], [120, -14 + wingY * 1.1],
      [92, 24 + wingY * .5], [56, 16 + wingY * .3], [16, 14]
    ], '#181024', {stroke: '#36224a', width: 2.5});
    k.poly([
      [18, 0], [68, -24 + wingY], [94, 14 + wingY * .5], [54, 10 + wingY * .3]
    ], CRIMSON, {alpha: .8});
    // Body & pointed ears
    k.ellipse(0, 4, 24, 30, '#1e142e', {stroke: '#3b2852', width: 2});
    k.poly([[-16, -20], [-22, -46], [-4, -26]], '#1e142e');
    k.poly([[16, -20], [22, -46], [4, -26]], '#1e142e');
    // Glowing eyes
    k.circle(-8, -8, 5, GOLD);
    k.circle(8, -8, 5, GOLD);
    k.circle(-8, -8, 2, '#111');
    k.circle(8, -8, 2, '#111');
    // Cute tiny fangs
    k.poly([[-6, 6], [-3, 14], [0, 6]], '#ffffff');
    k.poly([[0, 6], [3, 14], [6, 6]], '#ffffff');
    // Tiny crimson bow-tie / cravat so it's unmistakably Count Vladislav!
    k.poly([[-10, 24], [10, 24], [0, 34]], CRIMSON);
  });
}

// Hand-drawn crayon portrait of Count Vladislav taped onto notebook paper.
export function crayonPortrait(k, x, y, scale = 1, {rot = 0} = {}) {
  k.layer({x, y, scale, rot}, () => {
    // Notebook paper
    k.rr(-72, -92, 144, 184, 4, '#fffdf5', {stroke: '#c9c2b0', width: 2, shadow: [0, 4, 10, '#00000044']});
    // Faint blue notebook lines
    for (let ly = -64; ly <= 76; ly += 20) {
      k.line([[-66, ly], [66, ly]], '#b7d4f5', 1);
    }
    // Masking tape strips at top & bottom
    k.layer({x: 0, y: -92, rot: -4}, () => k.rect(-34, -10, 68, 20, '#f2e0a2dd'));
    k.layer({x: 0, y: 92, rot: 3}, () => k.rect(-30, -9, 60, 18, '#f2e0a2dd'));
    // Crayon cape (wobbly crimson triangle)
    k.poly([[-44, 72], [0, 6], [44, 72]], '#d62828', {stroke: '#222', width: 3});
    // Crayon head & slicked black widow's peak
    k.circle(0, -18, 30, '#f5e6d8', {stroke: '#222', width: 3});
    k.poly([[-30, -24], [-18, -52], [0, -34], [18, -52], [30, -24], [18, -32], [0, -20], [-18, -32]], '#111');
    // Goofy eyes + giant crayon smile with two fangs
    k.circle(-11, -18, 4, '#111');
    k.circle(11, -18, 4, '#111');
    k.line([[-15, -2], [0, 6], [15, -2]], '#111', 3);
    k.poly([[-10, 0], [-6, 13], [-2, 2]], '#fff', {stroke: '#111', width: 1.5});
    k.poly([[2, 2], [6, 13], [10, 0]], '#fff', {stroke: '#111', width: 1.5});
    // Tiny scribbled caption
    k.text('VLAD :)', 0, 62, {size: 15, font: 'Courier 10 Pitch', weight: 700, fill: '#222', small: true});
  });
}

// DMV calibration mirror behind the camera lens: empty blue backdrop + floating cravat (or taped crayon portrait!).
export function vampireMirror(k, x, y, w, h, {crayon = false, flashU = 0} = {}) {
  k.layer({x, y}, () => {
    // Steel mirror frame
    k.rr(-w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 12, '#64707a', {stroke: '#2d343b', width: 4, shadow: [0, 10, 22, '#00000088']});
    // Mirror glass showing DMV blue photo backdrop
    k.rr(-w / 2, -h / 2, w, h, 6, k.lin(0, -h / 2, 0, h / 2, '#4a7ec7', '#2f5c9c'));
    // Subtle diagonal specular sheen
    k.poly([[-w / 2 + 16, -h / 2], [-w / 2 + 76, -h / 2], [-w / 2 + 24, h / 2], [-w / 2 - 36, h / 2]], '#ffffff', {alpha: .14});
    // Floating cravat in the empty mirror (vampire casts no reflection!)
    if (!crayon) {
      const bob = Math.sin(k.t * 3) * 4;
      k.layer({x: 0, y: 42 + bob}, () => {
        k.poly([[-16, -12], [16, -12], [10, 32], [0, 44], [-10, 32]], '#f5efe6', {stroke: '#c9bfa8', width: 2});
        k.circle(0, -4, 7, GOLD, {stroke: '#5e4312', width: 2});
      });
      k.text('NO SUBJECT DETECTED', 0, -h / 2 + 30, {
        size: 16, font: 'Courier 10 Pitch', weight: 700, fill: '#ffdf6b', small: true
      });
    } else {
      // Crayon portrait reflected cleanly in the mirror!
      crayonPortrait(k, 0, 8, Math.min(w / 195, h / 235), {rot: 2});
      k.text('SUBJECT DETECTED ✓', 0, -h / 2 + 30, {
        size: 16, font: 'Courier 10 Pitch', weight: 700, fill: '#80ffaa', small: true
      });
    }
    if (flashU > 0) {
      k.rr(-w / 2, -h / 2, w, h, 6, '#ffffff', {alpha: flashU});
    }
  });
}

// Shiny new laminated Tri-State Driver's License featuring the crayon portrait as Vladislav's photo.
export function vampireLicenseCard(k, x, y, scale = 1, {u = 1} = {}) {
  k.layer({x, y, scale: scale * mix(.75, 1, ease.back(clamp(u))), rot: mix(-8, -2, ease.out(clamp(u)))}, () => {
    k.rr(-260, -158, 520, 316, 18, k.lin(-260, -158, 260, 158, '#eef5ff', '#d6e7f7', '#e9f7ec'), {
      stroke: '#3a5d8a', width: 5, shadow: [0, 14, 28, '#00000099']
    });
    // Header bar
    k.rr(-260, -158, 520, 56, [18, 18, 0, 0], '#1d3c6a');
    k.text('TRI-STATE DRIVER LICENSE', -238, -122, {size: 22, font: 'Anton', weight: 400, fill: '#ffffff', align: 'left', tracking: 1.5});
    k.text('REAL ID ★', 238, -123, {size: 17, font: 'Inter', weight: 800, fill: GOLD, align: 'right', small: true});
    // Photo box with crayon portrait
    k.rr(-236, -84, 150, 196, 8, '#3d70b8', {stroke: '#1d3c6a', width: 3});
    crayonPortrait(k, -161, 14, .88, {rot: 0});
    // License details
    k.text('DL: VAMP-1792-666', -62, -58, {size: 21, font: 'Courier 10 Pitch', weight: 700, fill: '#b81d2c', align: 'left'});
    k.text('COUNT VLADISLAV III', -62, -20, {size: 26, font: 'Inter', weight: 800, fill: '#111c2d', align: 'left'});
    k.text('1 CASTLE DREAD WAY', -62, 16, {size: 20, font: 'Inter', weight: 600, fill: '#2a3c54', align: 'left'});
    k.text('DOB: 10/31/1792   EXP: 10/31/2030', -62, 52, {size: 17, font: 'Courier 10 Pitch', weight: 700, fill: '#2a3c54', align: 'left', small: true});
    k.text('EYES: RED   ORGAN DONOR: NO', -62, 86, {size: 17, font: 'Courier 10 Pitch', weight: 700, fill: '#7a1c28', align: 'left', small: true});
    // Holographic sheen
    const sheenX = mix(-260, 260, (k.t * .5) % 1);
    k.poly([[sheenX - 40, -158], [sheenX + 20, -158], [sheenX - 30, 158], [sheenX - 90, 158]], '#ffffff', {alpha: .28});
  });
}

// Sleek midnight gothic hearse/sedan with bat-wing tailfins.
export function gothicHearse(k, x, y, scale = 1, {headlights = true} = {}) {
  k.layer({x, y, scale}, () => {
    if (headlights) {
      k.poly([[165, -24], [430, -76], [430, 26]], k.lin(165, -24, 430, -24, '#ffe999bb', '#ffe99900'));
    }
    // Bat-wing rear fin
    k.poly([[-170, -34], [-210, -86], [-132, -62], [-108, -34]], '#181124', {stroke: CRIMSON, width: 3});
    // Car body
    k.rr(-176, -42, 348, 62, 16, '#140e1f', {stroke: '#443359', width: 3});
    // Cabin roof
    k.poly([[-122, -42], [-86, -98], [54, -98], [102, -42]], '#1e162e', {stroke: '#443359', width: 3});
    // Tinted crimson windows
    k.poly([[-106, -46], [-78, -88], [-12, -88], [-12, -46]], '#5e1424');
    k.poly([[4, -46], [4, -88], [46, -88], [84, -46]], '#5e1424');
    // Chrome trim & license plate
    k.line([[-166, -12], [164, -12]], GOLD, 3);
    // Wheels
    for (const wx of [-104, 102]) {
      k.circle(wx, 20, 30, '#0a0810', {stroke: '#444', width: 4});
      k.circle(wx, 20, 14, GOLD);
    }
  });
}

// Crumbling Sumerian clay tablet for the post-credits B-667 gag.
export function clayTablet(k, x, y, scale = 1) {
  k.layer({x, y, scale}, () => {
    k.rr(-52, -66, 104, 132, 14, '#c29b6c', {stroke: '#785836', width: 4, shadow: [0, 6, 14, '#00000066']});
    for (let row = -40; row <= 36; row += 18) {
      k.line([[-34, row], [34, row]], '#634627', 2.5, {dash: [8, 6, 4, 6]});
    }
    k.text('3100 BC', 0, 54, {size: 13, font: 'Courier 10 Pitch', weight: 700, fill: '#4d351b', small: true});
  });
}

// Stylized gothic-DMV end credits card with required FICTION · SYNTHETIC disclosure.
export function creditsCard(k, {u = 1} = {}) {
  k.bg(k.lin(0, 0, 0, 720, '#0f0918', '#1e122b', '#121b18'));
  k.layer({x: 640, y: 360, alpha: clamp(u * 2)}, () => {
    k.rr(-440, -255, 880, 480, 18, '#160f24eb', {stroke: GOLD, width: 3});
    k.text('NIGHT SHIFT AT THE DMV', 0, -180, {
      size: 54, font: 'Anton', weight: 400, fill: '#fff5dc', tracking: 3
    });
    k.rect(-260, -158, 520, 3, CRIMSON);
    k.text('COUNT VLADISLAV  ·  SHARON (WINDOW 4)', 0, -104, {size: 24, font: 'Inter', weight: 700, fill: GOLD});
    k.text('MATTHEW & KYLE  ·  WAITING ROOM BENCH', 0, -64, {size: 22, font: 'Inter', weight: 600, fill: '#cfe5d3'});
    k.text('A RIZZTV ORIGINAL GOTHIC BUREAUCRACY COMEDY', 0, -12, {size: 21, font: 'Lora', italic: true, fill: '#e6d8f0'});
    k.text('NO REAL PEOPLE, BRANDS, OR MUNICIPAL AGENCIES', 0, 38, {size: 20, font: 'Inter', weight: 600, fill: '#b8b0c7'});
    // Prominent disclosure badge
    k.rr(-190, 86, 380, 56, 10, CRIMSON, {stroke: GOLD, width: 2.5});
    k.text('FICTION · SYNTHETIC', 0, 123, {
      size: 28, font: 'Anton', weight: 400, fill: '#ffffff', tracking: 4
    });
    k.text('PLEASE TAKE A NUMBER ON YOUR WAY OUT', 0, 186, {size: 18, font: 'Courier 10 Pitch', weight: 700, fill: '#94c9a9', small: true});
  });
}
