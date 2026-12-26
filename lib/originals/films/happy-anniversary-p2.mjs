// THE TECH GUY: HAPPY ANNIVERSARY — Part 2 (2:30-5:00, 150s)
// Fifteen years of marriage, zero Any keys, and one upside-down mouse.
import {defineFilm, clamp, mix, ease, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './happy-anniversary-art.mjs';

const INK = '#1b2229';
const O = {stroke: INK, width: 3.5};
const TICKER = 'CALL 1-800-TECH-GUY · WISH LEO & BRENDA A HAPPY 15TH! · LIVE FROM STUDIO B · CAKE AT 3PM! · ';

const LINES = [
  // 0-18s: Segment 2 Bumper & Studio Return
  {from: 3.8,   to: 7.5,   who: 'bex',      text: "We're back! Fourteen lines lit up for your fifteenth!"},
  {from: 7.7,   to: 11.0,  who: 'bex',      text: "All anniversary love, Leo! You're America's husband!"},
  {from: 11.3,  to: 14.9,  who: 'leo',      text: 'Welcome back, folks. Nothing says romance like live tech.'},
  {from: 15.1,  to: 17.9,  who: 'leo',      text: 'My mug cracked from pure joy. Line Three!'},

  // 18-70s: Caller #3 — Gord from Bakersfield (The ANY Key)
  {from: 18.5,  to: 21.8,  who: 'leo',      text: "Gord in Bakersfield! You're live on The Tech Guy."},
  {from: 22.2,  to: 26.5,  who: 'gord',     text: 'Happy Anniversary, Leo! Taking Brenda and the kids to the lake?'},
  {from: 26.8,  to: 30.8,  who: 'gord',     text: 'Bet that gorgeous new SUV handles mountain roads like butter!'},
  {from: 31.4,  to: 35.2,  who: 'leo',      text: "Oh, she's definitely taking the SUV to the lake, Gord."},
  {from: 35.5,  to: 39.4,  who: 'leo',      text: "I've embraced a smaller, wetter commute. What's your issue?"},
  {from: 39.8,  to: 43.8,  who: 'gord',     text: "It says 'Press Any Key to Continue.' I looked twenty minutes!"},
  {from: 44.0,  to: 47.2,  who: 'gord',     text: 'I see Ctrl, Alt, Escape... Leo, where is the ANY key?'},
  // 47.2-50.0s: Versus-split visual gag (no subtitle collision at bottom)
  {from: 50.2,  to: 53.9,  who: 'gord',     text: 'I even checked the back of the keyboard! Did mine fall off?'},
  {from: 54.1,  to: 56.0,  who: 'gord',     text: 'Can I order a new ANY key?'},
  {from: 56.5,  to: 60.5,  who: 'leo',      text: '[INTERNAL SCREAMING AT 140 DECIBELS]'},
  {from: 61.3,  to: 65.4,  who: 'leo',      text: 'Truly any key will work, Gord. Try the big long one at the bottom.'},
  {from: 65.7,  to: 69.6,  who: 'gord',     text: "IT WORKED! You're a wizard, Leo! Give Brenda a hug from me!"},

  // 70-96s: Mid-Show Break & Devastating Texts from Brenda
  {from: 70.2,  to: 73.9,  who: 'leo',      text: 'Quick commercial break, folks. Back in twenty-five seconds.'},
  {from: 74.6,  to: 78.1,  who: 'leo',      text: 'She took the Wi-Fi router. I am literally The Tech Guy.'},
  {from: 78.3,  to: 81.8,  who: 'leo',      text: 'Changed the streaming password. My whole watchlist!'},
  {from: 81.9,  to: 85.1,  who: 'leo',      text: 'And the kids say hi from my lake in my SUV.'},
  {from: 85.5,  to: 89.6,  who: 'leo',      text: 'Breathe, Leo. Professionalism. You are a pillar of calm.'},
  {from: 90.6,  to: 93.6,  who: 'bex',      text: 'Back live in three... two... one... smile, Leo!'},
  {from: 94.0,  to: 95.9,  who: 'leo',      text: "And we're back!"},

  // 96-150s: Caller #4 — Mrs. Petrakis (Upside-Down Mouse) & Bouquet Cliffhanger
  {from: 96.4,  to: 99.6,  who: 'leo',      text: 'Mrs. Petrakis! Welcome to The Tech Guy.'},
  {from: 99.9,  to: 103.6, who: 'petrakis', text: 'Leo, you and Brenda are proof that true love never fades!'},
  {from: 104.0, to: 107.8, who: 'petrakis', text: 'Now help me, dear! My computer mouse is possessed!'},
  {from: 108.1, to: 112.1, who: 'petrakis', text: 'I push up, the arrow goes down! Left goes right! Call a priest!'},
  {from: 112.5, to: 116.5, who: 'leo',      text: 'Mrs. Petrakis, look down. Which way is the cord pointing?'},
  {from: 116.8, to: 121.6, who: 'petrakis', text: 'Straight into my cardigan, dear! Like a tiny electronic leash!'},
  {from: 122.2, to: 126.4, who: 'leo',      text: 'Gently lift the mouse and rotate it one hundred eighty degrees.'},
  {from: 126.7, to: 131.0, who: 'leo',      text: 'Point the cord away from your cardigan, toward the monitor.'},
  {from: 131.3, to: 135.8, who: 'petrakis', text: 'Oh! The demon is gone! May you and Brenda have fifty more years!'},
  {from: 136.3, to: 140.2, who: 'bex',      text: 'Leo! Listeners sent a surprise bouquet for you and Brenda!'},
  {from: 140.5, to: 144.3, who: 'leo',      text: 'Wonderful. Put it right beside my divorce decree, Bex.'},
  {from: 144.8, to: 149.2, who: 'bex',      text: 'Wait till Segment Three — the anniversary bakery just arrived!'}
];

/** Mini scene inside Leo's thought bubble: pedaling a tiny scooter in pouring rain while Brenda's SUV splashes past. */
function drawScooterRain(k) {
  const t = k.t;
  // Stormy sky & wet road
  k.rect(-230, -140, 460, 280, k.lin(0, -140, 0, 140, '#2a3a4d', '#495f75'));
  k.rect(-230, 56, 460, 90, '#2b323b');
  k.rect(-230, 88, 460, 6, '#ffd23f', {alpha: 0.7});
  // Dark rain cloud
  for (const [cx, cy, r] of [[-70, -86, 38], [-20, -96, 46], [42, -88, 40], [95, -80, 32]]) {
    k.circle(cx, cy, r, '#1d2733');
  }
  // Brenda's big SUV speeding off to the right with puddle splash
  const suvX = mix(10, 155, clamp((t - 31.4) / 7.5));
  k.layer({x: suvX, y: 58}, () => {
    k.rr(-56, -42, 112, 34, 8, '#e63956', {stroke: INK, width: 2.5});
    k.rr(-38, -62, 74, 24, 6, '#b8e3ff', {stroke: INK, width: 2.5});
    k.circle(-34, -4, 13, '#1a1f26', {stroke: '#9aa8b8', width: 3});
    k.circle(34, -4, 13, '#1a1f26', {stroke: '#9aa8b8', width: 3});
    k.text('LAKE TRIP', 0, -21, {size: 11, font: 'Archivo Black', fill: '#fff', quiet: true});
    // Splash droplets behind SUV
    for (let i = 0; i < 6; i++) {
      const sp = ((t * 9 + i * 0.4) % 1);
      k.circle(-58 - sp * 45, -8 - Math.sin(sp * Math.PI) * 28, 5 * (1 - sp * 0.5), '#9ad8ff', {alpha: 0.85});
    }
  });
  // Tiny red scooter + soaked Leo on the left
  const bob = Math.sin(t * 14) * 3;
  k.layer({x: -72, y: 66 + bob}, () => {
    // Tiny scooter deck, stem, handlebars, tiny wheels
    k.circle(-24, 0, 9, '#1a1f26', {stroke: '#d0dce8', width: 2.5});
    k.circle(26, 0, 9, '#1a1f26', {stroke: '#d0dce8', width: 2.5});
    k.rr(-26, -8, 54, 7, 3, '#ff4d5a', {stroke: INK, width: 2});
    k.line([[22, -6], [16, -64], [6, -68]], INK, 4);
    k.line([[22, -6], [16, -64], [6, -68]], '#d0dce8', 2);
    // Mini Leo figure hunched on scooter
    k.actor('leo', -4, -6, 0.28, {emotion: 'exhausted', motion: 'nervous', from: 31, shadow: false, feet: false});
  });
  // Pouring diagonal rain streaks
  for (let i = 0; i < 34; i++) {
    const rx = ((k.rnd(i, 1) * 480 - t * 90) % 480 + 480) % 480 - 240;
    const ry = ((k.rnd(i, 2) * 280 + t * 340) % 280) - 140;
    k.line([[rx, ry], [rx - 7, ry + 18]], '#b6e2ff', 2, {alpha: 0.65});
  }
  // Label
  k.rr(-118, -112, 236, 28, 6, '#0f1722cc');
  k.text('MY NEW COMMUTE', 0, -92, {size: 15, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
}

/** Giant illustrated keyboard for Gord's "Where is the ANY key?" techInsert. */
function drawAnyKeyKeyboard(k) {
  const t = k.t;
  // Keyboard chassis
  k.rr(150, 150, 980, 368, 22, '#d8dde4', {stroke: INK, width: 5});
  k.rr(166, 164, 948, 340, 14, '#eef2f6', {stroke: '#9aa7b8', width: 3});

  const rows = [
    ['ESC', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'DEL'],
    ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['CAPS', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'ENTER'],
    ['SHIFT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', 'SHIFT']
  ];
  const rowY = [182, 244, 306, 368];
  rows.forEach((row, r) => {
    let x = 186;
    row.forEach((label) => {
      const w = (label === 'ENTER' || label === 'SHIFT') ? 98 : (label === 'CAPS' || label === 'TAB') ? 76 : 66;
      const hi = label === 'ESC' || label === 'ENTER' || label === 'SHIFT';
      k.rr(x, rowY[r], w, 48, 8, hi ? '#fff1c9' : '#ffffff', {stroke: hi ? '#d91e36' : '#6c7a8c', width: hi ? 3.5 : 2.5});
      k.text(label, x + w / 2, rowY[r] + 31, {size: label.length > 2 ? 14 : 20, font: 'Inter', weight: 800, fill: INK, quiet: true});
      x += w + 8;
    });
  });

  // Bottom row: CTRL, ALT, giant SPACE bar, MISSING [ANY?] dashed slot, CTRL
  const by = 432;
  k.rr(186, by, 82, 52, 8, '#ffffff', {stroke: '#6c7a8c', width: 2.5});
  k.text('CTRL', 227, by + 33, {size: 16, font: 'Inter', weight: 800, fill: INK, quiet: true});
  k.rr(276, by, 72, 52, 8, '#ffffff', {stroke: '#6c7a8c', width: 2.5});
  k.text('ALT', 312, by + 33, {size: 16, font: 'Inter', weight: 800, fill: INK, quiet: true});
  // Giant SPACE bar
  k.rr(356, by, 382, 52, 8, '#fff1c9', {stroke: '#d91e36', width: 4});
  k.text('SPACE (TRY THIS ONE, GORD)', 547, by + 33, {size: 18, font: 'Archivo Black', fill: '#b81d38', quiet: true});
  // Missing ANY key slot!
  const pulse = 0.6 + 0.4 * Math.sin(t * 7);
  k.rr(746, by, 162, 52, 8, '#ffe0e5', {stroke: '#d91e36', width: 4, alpha: 0.7 + 0.3 * pulse});
  k.text('ANY ???', 827, by + 34, {size: 20, font: 'Archivo Black', fill: '#d91e36', quiet: true});
  k.rr(916, by, 178, 52, 8, '#ffffff', {stroke: '#6c7a8c', width: 2.5});
  k.text('CTRL', 1005, by + 33, {size: 16, font: 'Inter', weight: 800, fill: INK, quiet: true});

  // Pulsing red question-mark badges over ESC, ENTER, SHIFT, SPACE
  const qSpots = [[219, 180], [1028, 304], [235, 366], [547, 428]];
  qSpots.forEach(([qx, qy], i) => {
    const sc = 1 + 0.14 * Math.sin(t * 6 + i * 1.3);
    k.layer({x: qx, y: qy, scale: sc}, () => {
      k.circle(0, 0, 20, '#d91e36', {stroke: '#fff', width: 3});
      k.text('?', 0, 8, {size: 24, font: 'Archivo Black', fill: '#fff', quiet: true});
    });
  });

  // Sweeping detective magnifying glass searching for the ANY key
  const mx = mix(300, 855, 0.5 + 0.5 * Math.sin(t * 1.6));
  const my = 310 + Math.cos(t * 2.1) * 70;
  k.layer({x: mx, y: my, rot: -18}, () => {
    k.line([[38, 38], [88, 88]], INK, 14);
    k.line([[38, 38], [88, 88]], '#8d5524', 8);
    k.circle(0, 0, 52, '#a8e6ff', {alpha: 0.25});
    k.circle(0, 0, 52, null, {stroke: '#ffd23f', width: 8});
    k.circle(0, 0, 56, null, {stroke: INK, width: 3});
  });
}

/** Hilarious top-down diagram of Mrs. Petrakis's corded mouse held completely upside-down. */
function drawUpsideDownMouse(k) {
  const t = k.t;
  // Wood desk & blue mousepad
  k.rect(116, 112, 1048, 446, '#2a394c');
  // Top monitor edge (for spatial reference)
  k.rr(410, 122, 460, 44, 8, '#0f1722', {stroke: '#556578', width: 3});
  k.text('MONITOR SCREEN (UP HERE)', 640, 151, {size: 18, font: 'Archivo Black', fill: '#7ee8fa', quiet: true});

  // Mousepad in center
  k.rr(450, 198, 380, 250, 18, '#1e4d6b', {stroke: '#8ecae6', width: 4});

  // Rotation animation after 118.5s to hint the 180° fix
  const rotHint = t > 118.5 ? ease.inOut(clamp((t - 118.5) / 2.2)) * 28 * Math.sin((t - 118.5) * 3) : 0;

  // Upside-down corded mouse (buttons at bottom, cable exiting downward toward stomach!)
  k.layer({x: 640, y: 318, rot: rotHint}, () => {
    // Wavy black cord going STRAIGHT DOWN toward Mrs. Petrakis's stomach
    k.line([[0, 74], [8, 118], [-12, 156], [4, 196]], '#0c1016', 9);
    k.line([[0, 74], [8, 118], [-12, 156], [4, 196]], '#4a5a6e', 3);
    // Mouse body (inverted!)
    k.ellipse(0, 0, 56, 82, '#eef2f6', {stroke: INK, width: 4.5});
    // Divider & buttons at the BOTTOM (upside-down!)
    k.line([[-52, 14], [52, 14]], INK, 3);
    k.line([[0, 14], [0, 80]], INK, 3);
    k.rr(-8, 28, 16, 30, 6, '#3a4a5e', {stroke: INK, width: 2.5});
    // Tiny label on palm rest
    k.text('UPSIDE', 0, -32, {size: 12, font: 'Archivo Black', fill: '#d91e36', quiet: true});
    k.text('DOWN!', 0, -16, {size: 12, font: 'Archivo Black', fill: '#d91e36', quiet: true});
  });

  // Bottom cardigan / stomach banner where the cord plugs into her lap
  k.rr(430, 486, 420, 52, 14, '#c86b85', {stroke: INK, width: 3.5});
  k.text("MRS. PETRAKIS'S CARDIGAN (CORD HERE!)", 640, 519, {size: 17, font: 'Archivo Black', fill: '#fff', quiet: true});

  // Left callout: PUSH UP -> ARROW GOES DOWN
  const bob = Math.sin(t * 6) * 5;
  k.rr(144, 214, 274, 196, 14, '#111b29e8', {stroke: '#ff5a5f', width: 4});
  k.text('HAND PUSHES UP ↑', 281, 256, {size: 19, font: 'Archivo Black', fill: '#3ee082', quiet: true});
  k.line([[281, 274], [281, 326 + bob]], '#ff5a5f', 7);
  k.poly([[267, 314 + bob], [295, 314 + bob], [281, 338 + bob]], '#ff5a5f');
  k.text('CURSOR GOES DOWN ↓', 281, 378, {size: 19, font: 'Archivo Black', fill: '#ff5a5f', quiet: true});

  // Right callout: PUSH LEFT -> ARROW GOES RIGHT + 180° FIX
  k.rr(862, 214, 274, 196, 14, '#111b29e8', {stroke: '#ffd23f', width: 4});
  k.text('HAND PUSHES LEFT ←', 999, 256, {size: 18, font: 'Archivo Black', fill: '#3ee082', quiet: true});
  k.text('CURSOR GOES RIGHT →', 999, 304, {size: 18, font: 'Archivo Black', fill: '#ff5a5f', quiet: true});
  k.rr(886, 332, 226, 56, 10, '#1e4231', {stroke: '#3ee082', width: 3});
  k.text('FIX: ROTATE 180°', 999, 368, {size: 20, font: 'Archivo Black', fill: '#3ee082', quiet: true});
}

/** Segment 2 Bumper (0-3.6s) */
function drawBumper(k) {
  place(k, 'set.podcast-studio', 640, 720, {air: true});
  k.rect(0, 0, 1280, 720, '#0e1726', {alpha: 0.55});
  k.rays(640, 340, {count: 18, color: '#ffd23f', alpha: 0.14, speed: 12});
  place(k, 'prop.balloon-bunch', 190, 560 + Math.sin(k.t * 2.5) * 12, {scale: 0.9});
  place(k, 'prop.balloon-bunch', 1090, 560 + Math.cos(k.t * 2.5) * 12, {scale: 0.9});
  place(k, 'prop.red-phone-handset', 640, 215 + Math.sin(k.t * 24) * 4, {scale: 0.65, rot: Math.sin(k.t * 26) * 8});

  const pop = k.p(0.15, 0.75, 'back');
  k.layer({x: 640, y: 345, scale: 0.8 + 0.2 * pop}, () => {
    k.rr(-390, -110, 780, 220, 20, '#132033f0', {stroke: '#ffd23f', width: 7});
    k.text('THE TECH GUY: LIVE', 0, -24, {size: 58, font: 'Archivo Black', fill: '#ffd23f', stroke: INK, width: 6});
    k.text('SEGMENT 2 — STILL ON THE AIR', 0, 38, {size: 30, font: 'Inter', weight: 900, fill: '#ffffff'});
    k.text('15TH ANNIVERSARY SPECIAL!', 0, 82, {size: 24, font: 'Archivo Black', fill: '#ff6b85'});
  });
}

/** Producer Bex in the control booth (3.6-10.8s) */
function drawBexBooth(k) {
  place(k, 'set.call-centre-desk', 640, 720);
  // Show plan whiteboard on the right wall
  place(k, 'prop.sync-whiteboard', 965, 465, {
    scale: 0.92,
    title: 'SHOW PLAN',
    items: [['1. Celebrate Leo!', false], ['2. Easy Tech Qs!', false], ['3. Bouquet + Cake!', false]]
  });
  place(k, 'prop.balloon-bunch', 135, 560, {scale: 0.78});
  place(k, 'prop.steaming-mug', 560, 565, {scale: 1.0});
  k.actor('bex', 360, 775, 1.42, {emotion: 'excited', motion: 'big-wave', from: 3.6, gaze: 'camera', shadow: false});
  // Bex's giant studio cue-card sign cleanly above her head
  const bob = Math.sin(k.t * 4) * 4;
  k.layer({x: 370, y: 102 + bob, rot: -1.5}, () => {
    k.rr(-245, -36, 490, 72, 12, '#fffdf5', {stroke: '#d91e36', width: 6});
    k.text('14 CALLS WAITING — ALL ANNIVERSARY!', 0, 10, {size: 22, font: 'Archivo Black', fill: '#b81d38', max: 460});
  });
}

/** Internal silent-scream cutaway inside Leo's head (56-61s) */
function drawInternalScream(k) {
  asset('shot.handheld').run(k, {
    amp: 2.2,
    zoom: 1.08,
    scene: () => {
      place(k, 'set.confession-spotlight', 640, 720);
      asset('shot.speed-lines').run(k, {start: 56, end: 61, x: 640, y: 340, mode: 'radial', color: '#ff2a55', count: 70});
      k.rect(0, 0, 1280, 720, '#d91636', {alpha: 0.2});
      k.actor('leo', 640, 1085, 2.25, {emotion: 'angry', motion: 'flail', from: 56, gaze: 'camera', shadow: false, feet: false});
      A.foreheadVein(k, 640 + 34 * 2.25, 1085 - 376 * 2.25, 0.82, {scale: 1.45});
      k.rr(420, 56, 440, 44, 10, '#101824e6', {stroke: '#ff2a55', width: 4});
      k.text("INSIDE LEO'S HEAD (MUTED)", 640, 86, {size: 22, font: 'Archivo Black', fill: '#ff5a7a', quiet: true});
    }
  });
}

/** Mid-show break: Leo reading devastating texts from Brenda (74-85s) */
function drawBrendaTexts(k) {
  A.studioBg(k, {air: false, banner: true, bexEmotion: 'neutral', bexMotion: 'typing', bexFrom: 70, bexSign: 'OFF AIR — 25s'});
  const lv = mix(0.56, 0.64, clamp((k.t - 74) / 11));
  const emo = k.t < 78 ? 'concerned' : 'angry';
  k.actor('leo', 390, 790, 1.45, {emotion: emo, motion: 'nervous', from: 74, gaze: 'right', shadow: false, feet: false});
  A.foreheadVein(k, 390 + 20 * 1.45, 790 - 360 * 1.45, lv, {scale: 1.05});
  A.broadcastDesk(k, {mug: 'cracked', papers: true, laptop: true, mic: true});
  place(k, 'prop.smartphone', 540, 518, {scale: 1.5, rot: -12});

  const msgs = ['Took the Wi-Fi router too'];
  if (k.t >= 78.0) msgs.push('Changed the streaming password');
  if (k.t >= 81.5) msgs.push('Kids say hi from the lake!');
  A.phoneText(k, 'BRENDA (EX-WIFE)', msgs, {x: 785, y: 125, w: 430});
}

/** Bex's 3... 2... 1... countdown to ON AIR (90.5-93.8s) */
function drawCountdown(k) {
  place(k, 'set.call-centre-desk', 640, 720);
  k.actor('bex', 420, 760, 1.55, {emotion: 'excited', motion: 'point', from: 90.5, gaze: 'camera', shadow: false});
  const num = k.t < 91.6 ? '3' : k.t < 92.7 ? '2' : '1';
  const pulse = 1 + 0.14 * Math.sin(k.t * 14);
  k.layer({x: 865, y: 315, scale: pulse}, () => {
    k.circle(0, 0, 130, '#121c29ee', {stroke: '#ffd23f', width: 10});
    k.text(num, 0, 48, {size: 148, font: 'Archivo Black', fill: '#ffd23f', stroke: INK, width: 8, quiet: true});
  });
  k.rr(700, 105, 330, 46, 10, '#d91e36', {stroke: INK, width: 4});
  k.text('BACK LIVE IN...', 865, 137, {size: 24, font: 'Archivo Black', fill: '#fff', quiet: true});
}

/** Current vein level across Part 2 (0.45 -> 0.74). */
function veinAt(t) {
  if (t < 18) return 0.45;
  if (t < 31) return mix(0.48, 0.56, clamp((t - 18) / 13));
  if (t < 56) return mix(0.56, 0.60, clamp((t - 31) / 25));
  if (t < 61) return 0.80;
  if (t < 74) return 0.55;
  if (t < 85) return mix(0.56, 0.64, clamp((t - 74) / 11));
  if (t < 90.5) return 0.64;
  if (t < 112) return mix(0.62, 0.66, clamp((t - 90.5) / 21.5));
  if (t < 136) return 0.68;
  return mix(0.68, 0.74, clamp((t - 136) / 14));
}

export default defineFilm({
  id: 'happy-anniversary-p2',
  title: 'THE TECH GUY: HAPPY ANNIVERSARY — Part 2',
  tagline: 'Fifteen years of marriage, zero Any keys, and one upside-down mouse.',
  seconds: 150,
  cast: {
    leo: A.CAST.leo,
    bex: A.CAST.bex,
    gord: A.CAST.gord,
    petrakis: A.CAST.petrakis
  },
  lines: LINES,

  draw(k) {
    const t = k.t;
    const vein = veinAt(t);

    // ---- 0-18s: Segment 2 Bumper & Studio Return ----
    if (k.on(0, 3.6)) {
      drawBumper(k);
    } else if (k.on(3.6, 10.8)) {
      drawBexBooth(k);
    } else if (k.on(10.8, 18.0)) {
      const z = mix(1.0, 1.07, k.p(10.8, 18.0, 'inOut'));
      k.cam({x: 640, y: 360, zoom: z}, () => {
        A.leoAtDesk(k, {
          emotion: 'warm', motion: 'lean-mic', from: 10.8, vein: 0.45,
          mug: 'cracked', papers: true, bexSign: '14 CALLS WAITING!'
        });
      });

    // ---- 18-70s: Caller #3 — Gord from Bakersfield ----
    } else if (k.on(18.0, 22.0)) {
      A.leoAtDesk(k, {
        emotion: 'warm', motion: 'lean-mic', from: 18.0, vein: 0.48,
        mug: 'cracked', papers: true, phoneRing: t < 19.8, bexSign: 'LINE 3: GORD'
      });
      A.callerBox(k, 'gord', 'GORD', 'BAKERSFIELD', {
        setId: 'set.open-plan-office', propId: 'prop.red-phone-handset',
        emotion: 'excited', motion: 'big-wave', from: 18.2
      });
    } else if (k.on(22.0, 31.0)) {
      A.splitCall(k, {
        leoEmotion: 'warm', leoMotion: 'lean-mic', leoFrom: 22.0, vein,
        callerId: 'gord', callerName: 'GORD', callerCity: 'BAKERSFIELD',
        callerEmotion: 'excited', callerMotion: 'celebrate', callerFrom: 22.0,
        callerSet: 'set.open-plan-office'
      });
    } else if (k.on(31.0, 39.5)) {
      // Leo left with frozen smile + thought bubble of tiny scooter in pouring rain
      A.studioBg(k, {air: true, banner: true, bexEmotion: 'warm', bexMotion: 'idle', bexSign: 'SO SWEET!'});
      k.actor('leo', 360, 740, 1.32, {emotion: 'warm', motion: 'lean-mic', from: 31.0, gaze: 'camera', shadow: false, feet: false});
      A.foreheadVein(k, 360 + 20 * 1.32, 740 - 360 * 1.32, 0.56, {scale: 0.96});
      A.broadcastDesk(k, {mug: 'cracked', papers: true, laptop: false, mic: true});
      asset('shot.thought-bubble').run(k, {
        start: 31.1, end: 39.3, x: 875, y: 265, from: [425, 290], inner: drawScooterRain
      });
    } else if (k.on(39.5, 47.2)) {
      A.splitCall(k, {
        leoEmotion: 'deadpan', leoMotion: 'lean-mic', leoFrom: 39.5, vein: 0.58,
        callerId: 'gord', callerName: 'GORD', callerCity: 'BAKERSFIELD',
        callerEmotion: 'concerned', callerMotion: 'think', callerFrom: 39.5,
        callerSet: 'set.open-plan-office'
      });
    } else if (k.on(47.2, 50.0)) {
      // Dramatic versus-split gag: Gord vs The Any Key
      asset('shot.versus-split').run(k, {
        start: 47.2,
        names: ['GORD', 'THE ANY KEY'],
        badge: 'VS',
        color: '#ffd23f',
        left: () => {
          place(k, 'set.open-plan-office', 640, 720);
          k.actor('gord', 640, 960, 1.85, {emotion: 'concerned', motion: 'shrug', from: 47.2, shadow: false, feet: false});
        },
        right: () => {
          k.bg('#132236');
          k.grid(40, '#ffffff', 0.06);
          k.rr(490, 220, 300, 180, 22, '#fff1c9', {stroke: '#d91e36', width: 8});
          k.text('ANY?', 640, 336, {size: 76, font: 'Archivo Black', fill: '#d91e36', quiet: true});
        }
      });
    } else if (k.on(50.0, 55.75)) {
      A.techInsert(k, {
        title: "GORD'S KEYBOARD — WHERE IS [ANY]?",
        subtitle: '20 MINS ELAPSED',
        drawContent: drawAnyKeyKeyboard
      });
    } else if (k.on(55.75, 61.25)) {
      // Tape-tear into and out of Leo's silent internal scream
      if (t < 56.3) {
        asset('shot.tape-tear').run(k, {
          at: 56.0, dur: 0.5,
          from: () => A.techInsert(k, {title: "GORD'S KEYBOARD — WHERE IS [ANY]?", subtitle: '20 MINS ELAPSED', drawContent: drawAnyKeyKeyboard}),
          to: drawInternalScream
        });
      } else if (t > 60.75) {
        asset('shot.tape-tear').run(k, {
          at: 61.0, dur: 0.5,
          from: drawInternalScream,
          to: () => A.leoCloseUp(k, {vein: 0.56, emotion: 'warm', motion: 'nod', from: 61.0, zoom: 1.04})
        });
      } else {
        drawInternalScream(k);
      }
    } else if (k.on(61.25, 65.5)) {
      A.leoCloseUp(k, {vein: 0.56, emotion: 'warm', motion: 'nod', from: 61.0, zoom: 1.04});
    } else if (k.on(65.5, 70.0)) {
      A.leoAtDesk(k, {
        emotion: 'warm', motion: 'lean-mic', from: 65.5, vein: 0.56,
        mug: 'cracked', papers: true, bexSign: 'NAILED IT!'
      });
      A.callerBox(k, 'gord', 'GORD', 'BAKERSFIELD', {
        setId: 'set.open-plan-office', emotion: 'triumphant', motion: 'celebrate', from: 65.5
      });

    // ---- 70-96s: Mid-Show Break & Devastating Texts from Brenda ----
    } else if (k.on(70.0, 74.0)) {
      A.leoAtDesk(k, {
        air: false, emotion: 'exhausted', motion: 'idle', from: 70.0, vein: 0.54,
        mug: 'cracked', papers: true, bexEmotion: 'neutral', bexMotion: 'typing', bexSign: 'OFF AIR — 25s'
      });
      place(k, 'prop.smartphone', 735, 520, {scale: 1.25, rot: 8});
    } else if (k.on(74.0, 85.0)) {
      drawBrendaTexts(k);
    } else if (k.on(85.0, 90.5)) {
      const z = mix(1.0, 1.12, k.p(85.0, 90.5, 'inOut'));
      asset('shot.handheld').run(k, {
        amp: 1.5, zoom: 1.02,
        scene: () => A.leoCloseUp(k, {
          vein: 0.64, emotion: 'angry', motion: 'impatient', from: 85.0,
          redTint: 0.65, shake: 3.2, zoom: z
        })
      });
    } else if (k.on(90.5, 93.8)) {
      drawCountdown(k);
    } else if (k.on(93.8, 96.0)) {
      // ON AIR snaps back RED — instant warm broadcast smile!
      A.leoAtDesk(k, {
        air: true, emotion: 'warm', motion: 'big-wave', from: 93.8, vein: 0.62,
        mug: 'cracked', papers: true, bexEmotion: 'excited', bexMotion: 'celebrate', bexSign: 'BACK LIVE!'
      });

    // ---- 96-150s: Caller #4 — Mrs. Petrakis & Bouquet Cliffhanger ----
    } else if (k.on(96.0, 103.8)) {
      A.splitCall(k, {
        leoEmotion: 'warm', leoMotion: 'lean-mic', leoFrom: 96.0, vein: 0.64,
        callerId: 'petrakis', callerName: 'MRS. PETRAKIS', callerCity: 'PASADENA',
        callerEmotion: 'excited', callerMotion: 'celebrate', callerFrom: 96.0,
        callerSet: 'set.homecoming-cottage',
        callerExtra: (kk) => asset('shot.confetti-rain').run(kk, {start: 96.0, count: 48})
      });
    } else if (k.on(103.8, 112.2)) {
      A.leoAtDesk(k, {
        emotion: 'warm', motion: 'lean-mic', from: 103.8, vein: 0.66,
        mug: 'cracked', papers: true, bexSign: 'LINE 4: PETRAKIS'
      });
      place(k, 'prop.steaming-mug', 610, 535, {scale: 0.85});
      A.callerBox(k, 'petrakis', 'MRS. PETRAKIS', 'PASADENA', {
        setId: 'set.homecoming-cottage', emotion: 'nervous', motion: 'flail', from: 103.8
      });
      // Confetti drifting inside her caller box
      k.layer({clip: [935, 100, 310, 232, 8]}, () => {
        asset('shot.confetti-rain').run(k, {start: 103.8, count: 28});
      });
    } else if (k.on(112.2, 122.0)) {
      A.techInsert(k, {
        title: "MRS. PETRAKIS'S DESK — TOP VIEW",
        subtitle: 'STATUS: 180° INVERTED',
        drawContent: drawUpsideDownMouse
      });
    } else if (k.on(122.0, 136.0)) {
      // Vein hits 0.68 with faint wisps of steam while Leo gives a serene step-by-step tutorial
      const z = mix(1.02, 1.09, k.p(122.0, 136.0, 'inOut'));
      A.leoCloseUp(k, {
        vein: 0.68, emotion: 'warm', motion: 'nod', from: 122.0,
        steam: true, redTint: 0.28, zoom: z
      });
    } else if (k.on(136.0, 144.5)) {
      // Bex walks in with surprise anniversary bouquet + balloons!
      const walkX = mix(1180, 895, k.p(136.0, 138.2, 'expoOut'));
      A.leoAtDesk(k, {
        emotion: 'warm', motion: 'deadpan', from: 136.0, vein: 0.71,
        mug: 'cracked', papers: true, roses: true,
        bexEmotion: 'excited', bexMotion: 'celebrate', bexSign: 'SURPRISE!'
      });
      k.actor('bex', walkX, 680, 1.05, {emotion: 'excited', motion: 'present', from: 136.0, gaze: 'left', shadow: false, feet: false});
      place(k, 'prop.balloon-bunch', walkX + 210, 485, {scale: 0.62});
      // Gift card perched cleanly above the bouquet on the right
      k.rr(978, 392, 234, 52, 10, '#fffdf5', {stroke: '#d91e36', width: 3.5});
      k.text('TO LEO & BRENDA', 1095, 415, {size: 15, font: 'Archivo Black', fill: '#b81d38', quiet: true});
      k.text('FROM YOUR CALLERS!', 1095, 435, {size: 13, font: 'Inter', weight: 800, fill: INK, quiet: true});
    } else {
      // 144.5-150s: Tense cliffhanger push-in for Part 3
      const z = mix(1.04, 1.2, k.p(144.5, 150.0, 'inOut'));
      A.leoCloseUp(k, {
        vein: 0.74, emotion: 'warm', motion: 'idle', from: 144.5,
        steam: true, redTint: 0.48, shake: 2.2, zoom: z
      });
      k.rr(340, 62, 600, 52, 12, '#101824eb', {stroke: '#ffd23f', width: 4});
      k.text('NEXT: PART 3 — THE CAKE ARRIVES', 640, 97, {size: 26, font: 'Archivo Black', fill: '#ffd23f'});
    }

    // Transitions & HUD overlays
    k.wipe(3.6, {type: 'bars', colors: ['#ffd23f', '#d91e36']});
    k.wipe(93.8, {type: 'flash', color: '#ffffff'});
    if (t >= 10.8 && t < 144.5 && !k.on(47.2, 50.0) && !k.on(55.75, 61.25) && !k.on(50.0, 55.75) && !k.on(112.2, 122.0)) {
      const rightBusy = k.on(18.0, 31.0) || k.on(39.5, 47.2) || k.on(65.5, 70.0) || k.on(74.0, 85.0) || k.on(96.0, 112.2);
      A.pressureHud(k, vein, rightBusy ? {x: 80, y: 158} : {x: 1195, y: 102});
    }

    // Broadcast finishing pass + scrolling ticker
    A.broadcastStock(k, {
      anger: clamp((vein - 0.42) / 0.45),
      partLabel: 'PART 2 OF 4 · 2:30-5:00',
      ticker: t < 144.5 ? TICKER : '',
      tickerStart: 0
    });
    k.fade(0, 0.4);
    k.fade(149.2, 150.0, {out: true});
  },

  sound(s) {
    // Continuous studio room ambience so no second is ever silent
    s.bed('amb_studio_room', 0, 150, 0.16);

    // 0-18s: Upbeat Tech Guy return jingle
    s.music(asset('music.jingle-slick-tech').tune, {from: 0, to: 18.0, gain: 0.38, fadeOut: 0.6});
    s.q('commercial_bumper', 0.2, {gain: 0.45});

    // 18-31s: Caller #3 rings in + cheerful office muzak
    asset('sound.phone-interrupt').cue(s, 18.0, {gain: 0.55});
    s.music(asset('music.muzak-office').tune, {from: 18.2, to: 31.0, gain: 0.26, fadeIn: 0.4, fadeOut: 0.5});

    // 31-39.5s: Thought bubble — sad bells + pouring rain
    s.music(asset('music.sad-bells').tune, {from: 31.0, to: 39.5, gain: 0.34, fadeIn: 0.3, fadeOut: 0.4});
    s.bed('rain_light', 31.2, 39.2, 0.28);

    // 39.5-56s: Gord's ANY key mystery — gameshow thinking + keyboard typing
    s.music(asset('music.gameshow-thinking').tune, {from: 39.5, to: 55.8, gain: 0.30, fadeIn: 0.3, fadeOut: 0.3});
    s.q('impact_thud', 47.2, {gain: 0.55});
    s.q('gameshow_reveal', 47.5, {gain: 0.4});
    asset('sound.typing-session').cue(s, 50.2, {gain: 0.45, length: 3.2});

    // 56-61s: Silent internal scream cutaway!
    asset('sound.record-scratch-stop').cue(s, 55.9, {gain: 0.65});
    s.music(asset('music.panic-strings').tune, {from: 56.1, to: 61.0, gain: 0.42, fadeIn: 0.1, fadeOut: 0.2});
    s.q('kettle_whistle', 57.0, {gain: 0.32});

    // 61-70s: Snap back to serene broadcast smile
    asset('sound.rimshot-button').cue(s, 61.0, {gain: 0.5});
    s.music(asset('music.muzak-office').tune, {from: 61.2, to: 70.0, gain: 0.28, fadeIn: 0.2, fadeOut: 0.4});

    // 70-85s: ON AIR off + devastating texts from Brenda
    s.q('light_switch', 70.0, {gain: 0.55});
    s.q('radio_squelch', 70.1, {gain: 0.35});
    asset('sound.typing-session').cue(s, 70.6, {gain: 0.28, length: 2.0});
    s.music(asset('music.sad-bells').tune, {from: 70.2, to: 85.0, gain: 0.32, fadeIn: 0.4, fadeOut: 0.4});
    s.q('phone_mobile_buzz', 74.3, {gain: 0.55});
    s.q('phone_mobile_buzz', 78.0, {gain: 0.55});
    s.q('phone_mobile_buzz', 81.5, {gain: 0.6});

    // 85-90.5s: Vein spike close-up
    s.music(asset('music.panic-strings').tune, {from: 85.0, to: 90.5, gain: 0.36, fadeIn: 0.2, fadeOut: 0.3});
    s.q('kettle_whistle', 86.2, {gain: 0.35});

    // 90.5-96s: Bex countdown 3... 2... 1... ON AIR!
    s.music(asset('music.gameshow-thinking').tune, {from: 90.5, to: 93.8, gain: 0.24});
    s.q('oven_timer_beep', 90.6, {gain: 0.45});
    s.q('oven_timer_beep', 91.7, {gain: 0.45});
    s.q('oven_timer_beep', 92.8, {gain: 0.5});
    s.q('light_switch', 93.8, {gain: 0.55});
    s.music(asset('music.sting-two-note').tune, {from: 93.8, to: 96.0, gain: 0.42});

    // 96-112.2s: Caller #4 Mrs. Petrakis rings in
    asset('sound.phone-interrupt').cue(s, 96.0, {gain: 0.55});
    s.music(asset('music.muzak-office').tune, {from: 96.2, to: 112.2, gain: 0.26, fadeIn: 0.3, fadeOut: 0.4});

    // 112.2-122s: Upside-down mouse diagram
    s.music(asset('music.gameshow-thinking').tune, {from: 112.2, to: 122.0, gain: 0.30, fadeIn: 0.2, fadeOut: 0.3});
    asset('sound.sitcom-fail').cue(s, 114.8, {gain: 0.5});

    // 122-144.5s: Steam + warm step-by-step tutorial + surprise bouquet
    s.music(asset('music.muzak-office').tune, {from: 122.0, to: 144.5, gain: 0.26, fadeIn: 0.3, fadeOut: 0.4});
    s.q('dishwasher_steam', 123.0, {gain: 0.35});
    s.q('dishwasher_steam', 128.5, {gain: 0.32});
    asset('sound.rimshot-button').cue(s, 131.6, {gain: 0.48});
    s.q('commercial_sparkle', 136.4, {gain: 0.45});

    // 144.5-150s: Cliffhanger for Part 3
    asset('sound.record-scratch-stop').cue(s, 144.5, {gain: 0.55});
    s.music(asset('music.panic-strings').tune, {from: 144.6, to: 148.6, gain: 0.38, fadeIn: 0.1, fadeOut: 0.3});
    s.music(asset('music.sting-two-note').tune, {from: 148.4, to: 150.0, gain: 0.42});
  }
});
