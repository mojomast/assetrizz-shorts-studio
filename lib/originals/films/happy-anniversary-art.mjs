// Shared art, cast, sets, props, and broadcast UI for THE TECH GUY: HAPPY ANNIVERSARY (4 parts, 10:00 total).
import {TAU, clamp, mix, rnd, ease} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';

const INK = '#1b2229';
const O = {stroke: INK, width: 3.5};

/** Shared cast built from verified lib/assets/ characters so all 4 parts share one consistent roster. */
export const CAST = {
  leo:      {name: 'Leo Lafenetre',      rig: asset('character.infomercial-host').rig},
  bex:      {name: 'Bex (Producer)',     rig: asset('character.bex').rig},
  ethel:    {name: 'Ethel (Modesto)',    rig: asset('character.grandma').rig},
  arthur:   {name: 'Arthur (Fresno)',    rig: asset('character.grandad').rig},
  gord:     {name: 'Gord (Bakersfield)', rig: asset('character.gord').rig},
  petrakis: {name: 'Mrs. Petrakis',      rig: asset('character.mrs-petrakis').rig},
  kevin:    {name: 'Kevin (Palo Alto)',  rig: asset('character.kevin').rig},
  barb:     {name: 'Barb (Chico)',       rig: asset('character.customer').rig},
  dave:     {name: 'Dave (Sacramento)',  rig: asset('character.dave').rig},
  vellum:   {name: 'Mr. Vellum, Esq.',   rig: asset('character.mr-vellum').rig},
  mover:    {name: 'Studio Mover',       rig: asset('character.big-dougie').rig}
};

/** Throbbing cartoon forehead vein. level: 0..1 (0 = hidden, 0.3 = visible twitch, 0.7 = branching, 1.0 = critical mass). */
export function foreheadVein(k, x, y, level = 0.5, {scale = 1} = {}) {
  const lv = clamp(level);
  if (lv <= 0.04) return;
  const freq = 2.4 + lv * 9.5;
  const pulse = 1 + Math.sin(k.t * freq * Math.PI) * (0.08 + lv * 0.22);
  const s = scale * (0.65 + lv * 0.85) * pulse;
  const col = lv > 0.75 ? '#d91636' : lv > 0.45 ? '#b82548' : '#8c3358';
  const glow = lv > 0.65 ? '#ff2a55' : '#cc3355';
  k.layer({x, y, scale: s}, () => {
    if (lv > 0.4) {
      k.circle(0, 0, 22 + lv * 14, k.rad(0, 0, 26 + lv * 14, glow + '88', glow + '00'));
    }
    const w = 3.2 + lv * 3.8;
    // Four-way angry cartoon cross-vein
    k.line([[-14, -4], [-4, -4], [-4, -14]], INK, w + 2.5);
    k.line([[-14, -4], [-4, -4], [-4, -14]], col, w);
    k.line([[14, -4], [4, -4], [4, -14]], INK, w + 2.5);
    k.line([[14, -4], [4, -4], [4, -14]], col, w);
    k.line([[-14, 4], [-4, 4], [-4, 14]], INK, w + 2.5);
    k.line([[-14, 4], [-4, 4], [-4, 14]], col, w);
    k.line([[14, 4], [4, 4], [4, 14]], INK, w + 2.5);
    k.line([[14, 4], [4, 4], [4, 14]], col, w);
    // Extra lightning branches at high rage
    if (lv > 0.55) {
      const b = clamp((lv - 0.55) / 0.45);
      k.line([[-12, -10], [-20 * b - 8, -18 * b - 6]], col, w * 0.75);
      k.line([[12, -10], [20 * b + 8, -18 * b - 6]], col, w * 0.75);
      k.line([[12, 10], [22 * b + 6, 16 * b + 4]], col, w * 0.7);
    }
    // Sweat drop at medium-high rage
    if (lv > 0.35) {
      const dropY = ((k.t * (18 + lv * 30)) % 28);
      k.ellipse(26, -8 + dropY, 4.5, 7, '#a8e6ff', {stroke: INK, width: 2, alpha: 0.85 * (1 - dropY / 32)});
    }
  });
}

/** Festive anniversary bunting banner draped across the top of the studio. */
export function anniversaryBanner(k, y = 78, {text = 'HAPPY 15TH ANNIVERSARY LEO & BRENDA!'} = {}) {
  k.line([[90, y - 14], [640, y + 14], [1190, y - 14]], INK, 4);
  const cols = ['#ff5a7a', '#ffd23f', '#52d6a0', '#58b4ff', '#ff8c42'];
  for (let i = 0; i < 15; i++) {
    const u = i / 14;
    const bx = mix(120, 1160, u);
    const sag = Math.sin(u * Math.PI) * 24;
    const by = y - 12 + sag;
    const sway = Math.sin(k.t * 2.2 + i * 0.7) * 3;
    k.poly([[bx - 22, by], [bx + 22, by], [bx + sway, by + 34]], cols[i % cols.length], {stroke: INK, width: 2.5});
  }
  k.rr(320, y - 24, 640, 40, 10, '#fff4dc', {stroke: '#d93654', width: 4});
  k.text(text, 640, y + 4, {size: 21, font: 'Archivo Black', fill: '#b81d38', max: 610, quiet: true});
}

/** Control-room glass window behind Leo showing Producer Bex cheering him on. */
export function controlRoomWindow(k, {showBex = true, bexEmotion = 'excited', bexMotion = 'big-wave', bexFrom = 0, sign = ''} = {}) {
  k.layer({x: 110, y: 120}, () => {
    k.rr(0, 0, 310, 215, 10, '#182433', {stroke: '#3c4d63', width: 6});
    k.layer({clip: [6, 6, 298, 203, 6]}, () => {
      k.rect(6, 6, 298, 203, k.lin(0, 6, 0, 209, '#24364d', '#141e2b'));
      // Mini audio mixer LEDs in control room
      for (let i = 0; i < 12; i++) {
        const h = 14 + Math.abs(Math.sin(k.t * 7 + i * 1.3)) * 28;
        k.rect(18 + i * 22, 195 - h, 14, h, h > 34 ? '#ff4a5a' : '#4ce08a', {alpha: 0.7});
      }
      if (showBex) k.actor('bex', 155, 345, 0.72, {emotion: bexEmotion, motion: bexMotion, from: bexFrom, shadow: false, feet: false});
      if (sign) {
        k.rr(24, 18, 262, 46, 6, '#fffdf5', {stroke: INK, width: 3});
        k.text(sign, 155, 48, {size: 17, font: 'Inter', weight: 800, fill: '#b81d38', max: 246, quiet: true});
      }
      // Subtle glass reflection diagonal
      k.poly([[18, 6], [78, 6], [28, 209], [-20, 209]], '#ffffff', {alpha: 0.08});
    });
    k.text('CONTROL BOOTH', 155, 204, {size: 13, font: 'Inter', weight: 800, fill: '#9cb6d4', quiet: true});
  });
}

/** Main Tech Guy Radio studio backdrop using lib/assets/ set.podcast-studio + wall clock + ON AIR lamp. */
export function studioBg(k, {air = true, banner = true, bannerText, showBex = true, bexEmotion = 'excited', bexMotion = 'big-wave', bexFrom = 0, bexSign = ''} = {}) {
  place(k, 'set.podcast-studio', 640, 720, {air});
  // Control room window on left
  controlRoomWindow(k, {showBex, bexEmotion, bexMotion, bexFrom, sign: bexSign});
  // Wall clock on right from lib/assets/
  place(k, 'prop.wall-clock', 1085, 240, {scale: 0.85});
  // Bright ON AIR studio lamp top-center-right
  const glow = air ? 0.75 + 0.25 * Math.sin(k.t * 4.5) : 0.15;
  k.rr(860, 128, 148, 48, 8, air ? '#d91e36' : '#3a2228', {stroke: INK, width: 4});
  if (air) k.circle(934, 152, 68, k.rad(934, 152, 68, '#ff2a4455', '#ff2a4400'), {alpha: glow});
  k.text('ON AIR', 934, 161, {size: 26, font: 'Archivo Black', fill: air ? '#fff8f0' : '#77555c', quiet: true});
  if (banner) anniversaryBanner(k, 76, {text: bannerText});
}

/** Foreground radio broadcast desk with boom mic, laptop, call-screener console, mug, divorce papers, optional cake/roses. */
export function broadcastDesk(k, {mug = 'intact', papers = true, laptop = true, phoneRing = false, mic = true, cake = false, roses = false, deskY = 535} = {}) {
  // Heavy wooden/steel broadcast desk
  k.rr(65, deskY, 1150, 210, 14, k.lin(0, deskY, 0, deskY + 210, '#4f3a2e', '#2c1f18'), O);
  k.rect(65, deskY, 1150, 18, '#6e503f', O);
  // Front broadcast nameplate
  k.rr(455, deskY + 46, 370, 56, 8, '#162230', {stroke: '#ffd23f', width: 3});
  k.text('THE TECH GUY LIVE', 640, deskY + 83, {size: 26, font: 'Archivo Black', fill: '#ffd23f', quiet: true});

  // Call-screener console (left)
  k.rr(125, deskY - 38, 200, 44, 8, '#26303d', O);
  for (let i = 0; i < 6; i++) {
    const lit = phoneRing && ((Math.floor(k.t * 5) + i) % 2 === 0);
    k.rr(138 + i * 30, deskY - 28, 22, 18, 4, lit ? '#ff4055' : (i === 0 ? '#3ee082' : '#4a5a6e'), {stroke: INK, width: 2});
  }
  k.text('LINES 1-6', 225, deskY - 44, {size: 13, font: 'Inter', weight: 800, fill: '#d6e3f0', quiet: true});

  // Laptop from lib/assets/ (right-center)
  if (laptop) place(k, 'prop.cartoon-laptop', 860, deskY + 10, {scale: 0.9});

  // Divorce papers stack (left-center)
  if (papers) {
    k.layer({x: 395, y: deskY - 8, rot: -5}, () => {
      k.rr(-56, -24, 112, 30, 3, '#fff9ee', {stroke: INK, width: 2.5});
      k.rr(-44, -18, 88, 18, 2, null, {stroke: '#c92a3e', width: 2.5});
      k.text('DIVORCE', 0, -4, {size: 13, font: 'Archivo Black', fill: '#c92a3e', quiet: true});
    });
  }

  // Leo's "WORLD'S BEST HUSBAND" mug
  if (mug !== 'none') {
    k.layer({x: 505, y: deskY - 2}, () => {
      if (mug === 'broken') {
        k.layer({x: -16, rot: -26}, () => k.rr(-14, -32, 24, 34, 4, '#fff4dc', O));
        k.layer({x: 18, rot: 28}, () => k.rr(-10, -32, 24, 34, 4, '#fff4dc', O));
        k.ellipse(0, 2, 42, 8, '#4a2810', {alpha: 0.75});
      } else {
        k.arc(22, -18, 11, -75, 75, {stroke: INK, width: 6});
        k.arc(22, -18, 11, -75, 75, {stroke: '#fff4dc', width: 3});
        k.rr(-22, -40, 44, 42, 6, '#fff4dc', O);
        k.rect(-20, -28, 40, 14, '#e63956');
        k.text('#1 HUBBY', 0, -17, {size: 10, font: 'Archivo Black', fill: '#fff', quiet: true});
        if (mug === 'cracked') {
          k.line([[-6, -40], [2, -24], [-4, -12], [5, 0]], INK, 2.5);
        }
      }
    });
  }

  // Optional anniversary cake from lib/assets/
  if (cake) {
    place(k, 'prop.iced-cake', 1045, deskY + 8, {scale: 1.05});
    k.rr(985, deskY - 92, 120, 26, 6, '#fff4dc', {stroke: '#d93654', width: 2.5});
    k.text('15 YRS!', 1045, deskY - 73, {size: 14, font: 'Archivo Black', fill: '#d93654', quiet: true});
  }

  // Optional roses bouquet
  if (roses) {
    k.layer({x: 1030, y: deskY + 2}, () => {
      k.poly([[-18, 0], [18, 0], [26, -54], [-26, -54]], '#8ecae6', O);
      for (const [rx, ry] of [[-14, -64], [0, -72], [15, -62], [-6, -54], [9, -56]]) {
        k.circle(rx, ry, 12, '#e63956', {stroke: INK, width: 2.5});
      }
    });
  }

  // Broadcast boom microphone
  if (mic) {
    k.line([[290, deskY + 4], [435, deskY - 128], [555, deskY - 102]], INK, 11);
    k.line([[290, deskY + 4], [435, deskY - 128], [555, deskY - 102]], '#7c8b9c', 5);
    k.layer({x: 562, y: deskY - 100, rot: 12}, () => {
      k.rr(-24, -16, 48, 32, 14, '#2b3440', O);
      k.rect(-14, -12, 6, 24, '#556578');
      k.rect(-2, -12, 6, 24, '#556578');
      k.rect(10, -12, 6, 24, '#556578');
    });
  }
}

/** Complete medium studio shot of Leo seated behind the Tech Guy desk with Bex in the booth and auto forehead vein. */
export function leoAtDesk(k, {
  x = 640, y = 695, scale = 1.15, emotion = 'warm', motion = 'lean-mic', from = 0,
  vein = 0.2, gaze = 'camera', air = true, banner = true, bannerText,
  mug = 'intact', papers = true, laptop = true, phoneRing = false, mic = true, cake = false, roses = false,
  showBex = true, bexEmotion = 'excited', bexMotion = 'big-wave', bexFrom = 0, bexSign = ''
} = {}) {
  studioBg(k, {air, banner, bannerText, showBex, bexEmotion, bexMotion, bexFrom, bexSign});
  k.actor('leo', x, y, scale, {emotion, motion, from, gaze, shadow: false, feet: false});
  // Place pulsing forehead vein on Leo's right temple/forehead
  foreheadVein(k, x + 20 * scale, y - 360 * scale, vein, {scale: 0.72 * scale});
  broadcastDesk(k, {mug, papers, laptop, phoneRing, mic, cake, roses});
}

/** Tight chest-up close-up of Leo where the forehead vein is HUGE and impossible to miss. */
export function leoCloseUp(k, {
  vein = 0.6, emotion = 'warm', motion = 'idle', from = 0, steam = false,
  redTint = 0, zoom = 1, shake = 0, x = 640, y = 1110, scale = 2.35
} = {}) {
  k.cam({x: 640, y: 360, zoom, shake}, () => {
    place(k, 'set.podcast-studio', 640, 720, {air: true});
    if (redTint > 0) k.rect(0, 0, 1280, 720, '#d91636', {alpha: clamp(redTint) * 0.28});
    k.actor('leo', x, y, scale, {emotion, motion, from, gaze: 'camera', shadow: false, feet: false});
    foreheadVein(k, x + 22 * scale, y - 362 * scale, vein, {scale: 0.92 * scale});
    if (steam) {
      asset('shot.smoke-plume').run(k, {start: Math.max(0, k.t - 4), x: x - 115, y: y - 320 * scale, color: '#ffffff'});
      asset('shot.smoke-plume').run(k, {start: Math.max(0, k.t - 4), x: x + 115, y: y - 320 * scale, color: '#ffffff'});
    }
  });
}

/** Picture-in-picture caller box with live audio waveform and city label. */
export function callerBox(k, actorId, name, city, {
  x = 935, y = 100, w = 310, h = 232, emotion = 'warm', motion = 'idle', from = 0,
  setId = 'set.homecoming-cottage', propId = null, propOpts = {}
} = {}) {
  k.layer({x, y}, () => {
    k.rr(-4, -4, w + 8, h + 8, 12, '#0f1722', {stroke: '#ffd23f', width: 4});
    k.layer({clip: [0, 0, w, h, 8]}, () => {
      k.layer({x: w / 2, y: h, scale: w / 1280 * 1.35}, () => place(k, setId, 0, 0));
      k.actor(actorId, w * 0.5, h + 150, 0.95, {emotion, motion, from, gaze: 'camera', shadow: false, feet: false});
      if (propId) place(k, propId, w * 0.78, h - 10, {scale: 0.55, ...propOpts});
      // Top live-call header
      k.rect(0, 0, w, 30, '#121c29dd');
      k.circle(16, 15, 6, '#3ee082');
      k.text('LIVE CALLER', 30, 20, {size: 13, font: 'Inter', weight: 800, fill: '#fff', align: 'left', quiet: true});
      // Mini waveform bars
      for (let i = 0; i < 8; i++) {
        const bh = 4 + Math.abs(Math.sin(k.t * 14 + i * 1.7)) * 14;
        k.rect(w - 86 + i * 9, 15 - bh / 2, 5, bh, '#ffd23f');
      }
      // Bottom caller chyron
      k.rect(0, h - 38, w, 38, '#0f1722e0');
      k.text(`${name} · ${city}`, w / 2, h - 13, {size: 15, font: 'Inter', weight: 800, fill: '#ffd23f', max: w - 20, quiet: true});
    });
  });
}

/** Dramatic split-screen between Leo (left) and the oblivious caller (right). */
export function splitCall(k, {
  leoEmotion = 'warm', leoMotion = 'lean-mic', leoFrom = 0, vein = 0.55,
  callerId, callerName, callerCity, callerEmotion = 'excited', callerMotion = 'big-wave', callerFrom = 0,
  callerSet = 'set.homecoming-cottage', callerExtra = null
} = {}) {
  k.split([
    {
      pts: [[0, 0], [670, 0], [610, 720], [0, 720]],
      draw: () => {
        place(k, 'set.podcast-studio', 320, 720, {air: true});
        k.actor('leo', 330, 990, 1.9, {emotion: leoEmotion, motion: leoMotion, from: leoFrom, gaze: 'right', shadow: false, feet: false});
        foreheadVein(k, 330 + 22 * 1.9, 990 - 360 * 1.9, vein, {scale: 1.55});
        k.rr(28, 56, 210, 36, 8, '#d91e36', {stroke: INK, width: 3});
        k.text('LEO LAFENETRE', 133, 81, {size: 17, font: 'Archivo Black', fill: '#fff', quiet: true});
      }
    },
    {
      pts: [[670, 0], [1280, 0], [1280, 720], [610, 720]],
      draw: () => {
        place(k, callerSet, 960, 720);
        k.actor(callerId, 960, 980, 1.85, {emotion: callerEmotion, motion: callerMotion, from: callerFrom, gaze: 'left', shadow: false, feet: false});
        callerExtra?.(k);
        k.rr(940, 56, 308, 36, 8, '#162230', {stroke: '#ffd23f', width: 3});
        k.text(`${callerName} · ${callerCity}`, 1094, 81, {size: 16, font: 'Archivo Black', fill: '#ffd23f', max: 290, quiet: true});
      }
    }
  ], {gap: 12, color: '#ffd23f'});
}

/** Framed tech-diagram / computer-screen insert card for showing the caller's absurdly simple problem. */
export function techInsert(k, {title = 'CALLER SCREEN', subtitle = '', bg = '#132236', drawContent} = {}) {
  k.bg('#0c141f');
  k.grid(44, '#ffffff', 0.05);
  k.rr(110, 54, 1060, 510, 20, bg, {stroke: '#ffd23f', width: 6});
  k.rect(110, 54, 1060, 54, '#1b2d45');
  for (let i = 0; i < 3; i++) k.circle(144 + i * 26, 81, 8, ['#ff5a5f', '#ffd23f', '#3ee082'][i]);
  k.text(title, 640, 90, {size: 26, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
  if (subtitle) k.text(subtitle, 1140, 88, {size: 16, font: 'Inter', weight: 700, fill: '#9ec2e6', align: 'right', quiet: true});
  k.layer({clip: [116, 112, 1048, 446, 10]}, () => drawContent?.(k));
}

/** Divorce decree document with bold red stamp. */
export function divorceDoc(k, x, y, {scale = 1, rot = -3, stamp = 'DISSOLVED', items = ['HOUSE: BRENDA', 'SUV: BRENDA', 'KIDS: BRENDA']} = {}) {
  k.layer({x, y, scale, rot}, () => {
    k.rr(-170, -210, 340, 420, 8, '#fff9ec', O);
    k.rect(-140, -176, 280, 6, INK);
    k.text('FINAL DECREE', 0, -142, {size: 26, font: 'Bitter', weight: 900, fill: INK, quiet: true});
    k.text('LAFENETRE v. LAFENETRE', 0, -112, {size: 16, font: 'Inter', weight: 800, fill: '#555', quiet: true});
    items.forEach((it, i) => {
      k.rect(-136, -80 + i * 48, 272, 34, '#f3e8d2');
      k.text(it, 0, -57 + i * 48, {size: 18, font: 'Inter', weight: 800, fill: INK, max: 256, quiet: true});
    });
    k.layer({x: 12, y: 112, rot: -14}, () => {
      k.rr(-126, -34, 252, 68, 8, null, {stroke: '#d91e36', width: 7});
      k.text(stamp, 0, 12, {size: 34, font: 'Archivo Black', fill: '#d91e36', quiet: true});
    });
  });
}

/** Smartphone text-message overlay (e.g., devastating texts from ex-wife Brenda). */
export function phoneText(k, sender, messages = [], {x = 850, y = 110, w = 360} = {}) {
  const h = 88 + messages.length * 64;
  k.layer({x, y}, () => {
    k.rr(0, 0, w, h, 24, '#111824', {stroke: '#556578', width: 5});
    k.rect(14, 18, w - 28, h - 36, '#1b2636');
    k.text(sender, w / 2, 48, {size: 20, font: 'Inter', weight: 800, fill: '#ff7085', quiet: true});
    messages.forEach((m, i) => {
      k.rr(26, 66 + i * 60, w - 52, 48, 14, '#2c3d55', {stroke: '#4f6582', width: 2});
      k.text(m, 40, 96 + i * 60, {size: 16, font: 'Inter', weight: 700, fill: '#fff', align: 'left', max: w - 76, quiet: true});
    });
  });
}

/** Top-right "INTERNAL PRESSURE" blood-pressure dial gauge. level: 0..1. */
export function pressureHud(k, level = 0.2, {x = 1185, y = 92} = {}) {
  const lv = clamp(level);
  const jitter = lv > 0.7 ? Math.sin(k.t * 48) * 5 * lv : 0;
  const col = lv > 0.78 ? '#ff2442' : lv > 0.45 ? '#ffaa22' : '#3ee082';
  k.layer({x, y}, () => {
    k.circle(0, 0, 48, '#101824e6', {stroke: col, width: 5});
    k.arc(0, 0, 36, -150, 150, {stroke: '#2c3c50', width: 8});
    k.arc(0, 0, 36, -150, mix(-150, 150, lv), {stroke: col, width: 8});
    const ang = (mix(-150, 150, lv) + jitter - 90) * Math.PI / 180;
    k.line([[0, 0], [Math.cos(ang) * 30, Math.sin(ang) * 30]], '#ffffff', 4);
    k.circle(0, 0, 6, col);
    k.text(`${Math.round(lv * 100)}%`, 0, 26, {size: 14, font: 'Archivo Black', fill: col, quiet: true});
    k.text('VEIN PSI', 0, -56, {size: 12, font: 'Inter', weight: 800, fill: '#ffd23f', quiet: true});
  });
}

/** Broadcast finishing pass: subtle scanlines, anger-reactive vignette, optional part badge & scrolling ticker. */
export function broadcastStock(k, {anger = 0, partLabel = '', ticker = '', tickerStart = 0} = {}) {
  const a = clamp(anger);
  k.scanlines(0.06 + a * 0.05);
  k.vignette(0.28 + a * 0.32, a > 0.5 ? '130,10,20' : '12,18,32');
  if (partLabel) {
    k.rr(1020, 14, 236, 28, 6, '#0f1722cc', {stroke: '#ffd23f', width: 2});
    k.text(partLabel, 1138, 33, {size: 13, font: 'Inter', weight: 800, fill: '#ffd23f', quiet: true});
  }
  if (ticker) {
    k.rect(0, 692, 1280, 28, '#121c29ee');
    k.rect(0, 692, 118, 28, '#d91e36');
    k.text('TECH GUY', 59, 711, {size: 13, font: 'Archivo Black', fill: '#fff', quiet: true});
    const span = 1800;
    const tx = 1280 - (((k.t - tickerStart) * 145) % span);
    k.layer({clip: [120, 692, 1160, 28]}, () => {
      k.text(ticker, tx, 711, {size: 15, font: 'Inter', weight: 700, fill: '#ffe8a3', align: 'left', quiet: true});
    });
  }
}
