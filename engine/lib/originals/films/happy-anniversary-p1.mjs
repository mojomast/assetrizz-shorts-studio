// THE TECH GUY: HAPPY ANNIVERSARY — Part 1 (0:00-2:30, 150s)
import {defineFilm, clamp, mix, ease} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './happy-anniversary-art.mjs';

const INK = '#1b2229';
const O = {stroke: INK, width: 3.5};
const TICKER = 'CALL 1-800-TECH-GUY  ·  HAPPY 15TH ANNIVERSARY LEO & BRENDA!  ·  LIVE COMPUTER HELP ALL MORNING  ·  12 ANNIVERSARY CALLERS ON HOLD  ·  ';

function drawMovingVehicles(k, u) {
  const truckX = mix(420, 1560, ease.in(clamp(u)));
  const suvX = mix(110, 1280, ease.in(clamp(u * 1.08)));
  const bounce = Math.sin(k.t * 28) * 2.5;

  // Exhaust puffs behind departing vehicles
  for (let i = 0; i < 6; i++) {
    const px = suvX - 115 - i * 34 - ((k.t * 90) % 28);
    const py = 548 - i * 6 + Math.sin(k.t * 6 + i) * 5;
    k.circle(px, py, 12 + i * 5, '#d8dee6', {alpha: clamp(0.45 - i * 0.06) * (1 - clamp(u * 1.1 - 0.1))});
  }

  // Moving truck (ahead)
  k.layer({x: truckX, y: 505 + bounce}, () => {
    k.rr(-150, -118, 220, 112, 8, '#f5efe1', O);
    k.rect(-146, -86, 212, 34, '#d93654');
    k.text('HIS STUFF', -40, -63, {size: 18, font: 'Archivo Black', fill: '#fff', quiet: true});
    k.rr(70, -82, 86, 76, 10, '#e35a4a', O);
    k.rr(92, -70, 52, 34, 6, '#9fd8f5', {stroke: INK, width: 2.5});
    k.circle(-98, -2, 24, '#242b33', O);
    k.circle(-98, -2, 10, '#a6b3c2');
    k.circle(110, -2, 24, '#242b33', O);
    k.circle(110, -2, 10, '#a6b3c2');
  });

  // Shiny SUV (trailing)
  k.layer({x: suvX, y: 530 - bounce}, () => {
    k.rr(-112, -56, 224, 52, 14, '#2b6cb0', O);
    k.poly([[-76, -56], [-44, -98], [58, -98], [88, -56]], '#2b6cb0', O);
    k.poly([[-62, -58], [-38, -88], [10, -88], [10, -58]], '#a8dcf7', {stroke: INK, width: 2.5});
    k.poly([[18, -58], [18, -88], [50, -88], [72, -58]], '#a8dcf7', {stroke: INK, width: 2.5});
    k.rr(-102, -32, 68, 20, 4, '#ffd23f', {stroke: INK, width: 2});
    k.text('BRENDA', -68, -17, {size: 12, font: 'Archivo Black', fill: INK, quiet: true});
    k.circle(-62, 0, 22, '#242b33', O);
    k.circle(-62, 0, 9, '#d6e2ef');
    k.circle(64, 0, 22, '#242b33', O);
    k.circle(64, 0, 9, '#d6e2ef');
  });
}

function drawBathrobeOverlay(k, x, y, scale = 1) {
  k.layer({x, y, scale}, () => {
    // Cozy terrycloth bathrobe covering shoulders, chest, and waist over Leo's outfit
    k.poly([[-60, -298], [60, -298], [76, -110], [-76, -110]], '#7fa6c9', O);
    // Plush shawl collar & V-neck lapels
    k.poly([[-44, -304], [0, -218], [44, -304], [24, -304], [0, -248], [-24, -304]], '#e4effa', {stroke: INK, width: 3});
    // Robe sleeves / shoulder cuffs
    k.rr(-74, -294, 28, 86, 10, '#6e95b8', O);
    k.rr(46, -294, 28, 86, 10, '#6e95b8', O);
    // Waist sash belt and tied ends
    k.rect(-68, -206, 136, 16, '#4f7699', {stroke: INK, width: 2.5});
    k.poly([[-6, -196], [-24, -148], [-8, -144], [4, -192]], '#4f7699', {stroke: INK, width: 2});
    k.poly([[6, -196], [22, -144], [8, -142], [-2, -192]], '#4f7699', {stroke: INK, width: 2});
  });
}

function drawStudioHeadset(k, x, y, {scale = 1, rot = 14} = {}) {
  k.layer({x, y, scale, rot}, () => {
    k.arc(0, 0, 32, -170, -10, {stroke: INK, width: 10});
    k.arc(0, 0, 32, -170, -10, {stroke: '#4e5d6e', width: 5});
    k.rr(-38, -8, 16, 30, 7, '#222b36', O);
    k.rr(22, -8, 16, 30, 7, '#222b36', O);
    k.line([[28, 14], [10, 34], [-6, 34]], INK, 4.5);
    k.circle(-10, 34, 6, '#d93654', {stroke: INK, width: 2});
  });
}

function shotColdOpenDriveway(k) {
  const u = k.p(0, 8, 'linear');
  k.cam({x: 640, y: 360, zoom: mix(1.0, 1.06, u)}, () => {
    place(k, 'set.twilight-garden', 640, 720);
    // Warm dawn horizon band
    k.rect(0, 330, 1280, 150, k.lin(0, 330, 0, 480, '#ff8e5300', '#ffaa6466'));
    // Concrete driveway apron
    k.poly([[0, 520], [1280, 520], [1280, 720], [0, 720]], '#5a6370', {stroke: INK, width: 3});
    k.line([[0, 520], [1280, 520]], '#9aa6b5', 4);
    drawMovingVehicles(k, k.p(0.6, 7.6, 'linear'));

    // Leo stranded in bathrobe holding single headset
    k.actor('leo', 250, 620, 0.96, {emotion: 'exhausted', motion: 'deadpan', from: 0, gaze: 'right', shadow: true});
    drawBathrobeOverlay(k, 250, 620, 0.96);
    drawStudioHeadset(k, 314, 472, {scale: 0.95, rot: 20});

    // Top-right dawn clock badge
    k.rr(1025, 48, 210, 52, 10, '#101824dd', {stroke: '#ffd23f', width: 3});
    k.text('6:40 AM', 1130, 83, {size: 28, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
  });
  k.grade('cold', 0.35);
}

function shotColdOpenHallway(k) {
  place(k, 'set.sunrise-hallway', 640, 720);
  // Stamped form littering empty floor
  place(k, 'prop.stamped-form', 250, 560, {scale: 1.5, rot: -18});
  place(k, 'prop.stamped-form', 345, 580, {scale: 1.35, rot: 12});
  k.actor('leo', 285, 625, 1.0, {emotion: 'exhausted', motion: 'shrug', from: 8, gaze: 'right', shadow: false});
  drawBathrobeOverlay(k, 285, 625, 1.0);
  drawStudioHeadset(k, 355, 482, {scale: 0.9, rot: -14});

  // Divorce decree slams in at 8.8s
  const docU = ease.back(k.p(8.5, 9.2, 'linear'));
  if (docU > 0) {
    A.divorceDoc(k, 645, 315, {
      scale: 0.92 * docU,
      rot: -3,
      stamp: 'DISSOLVED',
      items: ['HOUSE: BRENDA', 'SUV: BRENDA', 'KIDS: BRENDA', 'ROUTER: BRENDA']
    });
  }

  // Devastating texts from Brenda pop in at 12.2s
  const txtU = ease.expoOut(k.p(12.2, 12.8, 'linear'));
  if (txtU > 0) {
    k.layer({x: mix(380, 0, txtU), y: 0, alpha: txtU}, () => {
      A.phoneText(k, 'BRENDA (EX-WIFE)', [
        'Took the SUV & kids!',
        'Changed Netflix password.',
        'Happy 15th Anniversary!'
      ], {x: 880, y: 128, w: 356});
    });
  }
}

function shotColdOpenWatch(k) {
  asset('shot.handheld').run(k, {
    amp: 0.7,
    zoom: mix(1.04, 1.12, k.p(15, 26, 'linear')),
    scene: () => {
      place(k, 'set.twilight-garden', 640, 720);
      k.rect(0, 320, 1280, 180, k.lin(0, 320, 0, 500, '#ff8e5300', '#ffb57077'));
      k.poly([[0, 520], [1280, 520], [1280, 720], [0, 720]], '#5a6370', {stroke: INK, width: 3});

      // Close-medium Leo in bathrobe checking watch, forcing a broadcast smile at 21s
      const fakeSmile = k.t >= 21.0;
      k.actor('leo', 520, 880, 1.65, {
        emotion: fakeSmile ? 'warm' : 'exhausted',
        motion: fakeSmile ? 'lean-mic' : 'think',
        from: fakeSmile ? 21 : 15,
        gaze: 'camera',
        shadow: false,
        feet: false
      });
      drawBathrobeOverlay(k, 520, 880, 1.65);
      drawStudioHeadset(k, 632, 536, {scale: 1.3, rot: 12});
      if (fakeSmile) A.foreheadVein(k, 520 + 22 * 1.65, 880 - 360 * 1.65, 0.14, {scale: 1.05});

      // Watch / countdown inset on right
      k.layer({x: 965, y: 265}, () => {
        k.circle(0, 0, 114, '#101824ee', {stroke: '#ffd23f', width: 6});
        place(k, 'prop.wall-clock', 0, 68, {scale: 2.0});
        k.rr(-118, 92, 236, 44, 10, '#d91e36', {stroke: INK, width: 3});
        k.text('ON AIR IN 20 MIN', 0, 121, {size: 19, font: 'Archivo Black', fill: '#fff', quiet: true});
      });
    }
  });
}

function shotTitleSequence(k) {
  if (k.on(26, 34)) {
    asset('shot.retro-title').run(k, {
      start: 26,
      small: 'THE TECH GUY',
      big: 'HAPPY ANNIVERSARY',
      sub: 'PART 1  ·  LIVE CALL-IN SPECIAL',
      colors: ['#162230', '#d91e36', '#ff6b4a', '#ffd23f', '#3ee082'],
      paper: '#fff4dc'
    });
    asset('shot.confetti-rain').run(k, {start: 26, count: 140});
  } else {
    // 34-40s: Studio reveal behind confetti + character card
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: 'big-wave',
      from: 34,
      vein: mix(0.10, 0.16, k.p(34, 40)),
      bexEmotion: 'excited',
      bexMotion: 'celebrate',
      bexFrom: 34,
      bexSign: '15TH ANNIVERSARY!'
    });
    place(k, 'prop.balloon-bunch', 135, 550, {scale: 0.72});
    place(k, 'prop.balloon-bunch', 1145, 550, {scale: 0.72, flip: true});
    asset('shot.confetti-rain').run(k, {start: 26, count: 110});
    asset('shot.character-card').run(k, {
      start: 34.4,
      name: 'LEO LAFENETRE',
      role: 'Host. Newly divorced. Still polite.',
      color: '#d91e36',
      side: 'right',
      y: 300
    });
  }
}

function shotStudioIntro(k) {
  const vein = mix(0.16, 0.25, k.p(40, 58));
  if (k.on(48.0, 51.2)) {
    // Tight comic insert on the #1 HUBBY mug sitting next to DIVORCE papers
    k.cam({x: 455, y: 500, zoom: mix(1.85, 2.05, k.p(48, 51.2))}, () => {
      A.leoAtDesk(k, {
        emotion: 'warm',
        motion: 'idle',
        from: 40,
        vein,
        bexEmotion: 'excited',
        bexMotion: 'big-wave',
        bexSign: '15TH ANNIVERSARY SPECIAL!'
      });
    });
    k.rr(405, 86, 470, 50, 10, '#101824e6', {stroke: '#ffd23f', width: 3});
    k.text('TWO VERY DIFFERENT MORNINGS', 640, 119, {size: 22, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
  } else {
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: k.t >= 50 ? 'lean-mic' : 'nod',
      from: k.t >= 50 ? 50 : 40,
      vein,
      bexEmotion: 'excited',
      bexMotion: k.t >= 45 ? 'celebrate' : 'big-wave',
      bexFrom: 40,
      bexSign: '15TH ANNIVERSARY SPECIAL!'
    });
    place(k, 'prop.balloon-bunch', 120, 555, {scale: 0.68});
    place(k, 'prop.balloon-bunch', 1160, 555, {scale: 0.68, flip: true});
  }
  A.pressureHud(k, vein, {x: 1185, y: 114});
}

function drawCapsLockInsert(k) {
  A.techInsert(k, {
    title: "ETHEL'S EMAIL SCREEN",
    subtitle: 'MODESTO, CA',
    bg: '#162538',
    drawContent: () => {
      // Email compose card on left (leaving clean room on right for callerBox)
      k.rr(142, 128, 728, 224, 12, '#fffdf7', O);
      k.rect(142, 128, 728, 40, '#e6edf5');
      k.text('TO: TIMMY@GRANDSON.MAIL  |  SUBJ: HELLO DEAR', 162, 155, {
        size: 15, font: 'Inter', weight: 800, fill: '#33465c', align: 'left', max: 690, quiet: true
      });
      k.text('DEAR TIMMY PLEASE BRING BACK', 506, 220, {
        size: 31, font: 'Archivo Black', fill: '#b81d38', max: 690, quiet: true
      });
      k.text('MY CASSEROLE DISH LOVE NANA', 506, 270, {
        size: 31, font: 'Archivo Black', fill: '#b81d38', max: 690, quiet: true
      });
      k.text('(WHY AM I YELLING AT HIM?!)', 506, 322, {
        size: 22, font: 'Inter', weight: 800, fill: '#d93654', max: 690, quiet: true
      });

      // Keyboard diagram below with giant glowing CAPS LOCK key
      k.rr(160, 376, 960, 160, 14, '#243244', O);
      const pulse = 0.6 + 0.4 * Math.sin(k.t * 10);
      // Glowing CAPS LOCK key
      k.circle(298, 456, 106, k.rad(298, 456, 106, '#ffd23f99', '#ffd23f00'), {alpha: pulse});
      k.rr(190, 405, 216, 102, 12, '#ffd23f', {stroke: '#d91e36', width: 5});
      k.circle(218, 429, 10, '#3ee082', {stroke: INK, width: 2});
      k.text('ON', 242, 435, {size: 14, font: 'Archivo Black', fill: '#0f5e30', align: 'left', quiet: true});
      k.text('CAPS LOCK', 298, 477, {size: 28, font: 'Archivo Black', fill: INK, quiet: true});

      // Neighboring normal keys
      const keys = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'];
      keys.forEach((ch, i) => {
        k.rr(424 + i * 84, 410, 72, 92, 10, '#dce5f0', O);
        k.text(ch, 460 + i * 84, 466, {size: 28, font: 'Archivo Black', fill: '#2a3747', quiet: true});
      });

      // Bouncing red pointer arrow
      const bob = Math.sin(k.t * 8) * 8;
      k.poly([[298, 394 + bob], [276, 358 + bob], [320, 358 + bob]], '#ff2a44', {stroke: INK, width: 3});
    }
  });
}

function shotCallerEthel(k) {
  const vein = mix(0.25, 0.39, k.p(58, 104));

  if (k.on(58, 62.5)) {
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: 'lean-mic',
      from: 58,
      vein: 0.25,
      phoneRing: true,
      bexEmotion: 'excited',
      bexMotion: 'point',
      bexSign: 'LINE 1: ETHEL!'
    });
  } else if (k.on(62.5, 72.5)) {
    A.splitCall(k, {
      leoEmotion: 'warm',
      leoMotion: 'nod',
      leoFrom: 62.5,
      vein: mix(0.25, 0.34, k.p(62.5, 72.5)),
      callerId: 'ethel',
      callerName: 'ETHEL',
      callerCity: 'MODESTO',
      callerEmotion: 'excited',
      callerMotion: 'big-wave',
      callerFrom: 62.5,
      callerSet: 'set.homecoming-cottage',
      callerExtra: () => place(k, 'prop.corded-handset', 1125, 650, {scale: 0.65, rot: -12})
    });
  } else if (k.on(72.5, 80.5)) {
    // Leo holds his saintly smile while thought-bubble flashes empty driveway + DISSOLVED
    A.leoAtDesk(k, {
      x: 420,
      emotion: 'warm',
      motion: 'lean-mic',
      from: 72.5,
      vein: 0.35,
      bexEmotion: 'warm',
      bexMotion: 'idle',
      bexSign: 'SO SWEET!'
    });
    asset('shot.thought-bubble').run(k, {
      start: 72.8,
      end: 79.8,
      x: 840,
      y: 255,
      from: [470, 320],
      text: 'My house...',
      inner: () => {
        k.layer({x: 0, y: 120, scale: 0.36}, () => place(k, 'set.twilight-garden', 0, 0));
        k.rect(-210, 45, 420, 90, '#5a6370');
        k.layer({x: 0, y: -6, rot: -10}, () => {
          k.rr(-118, -32, 236, 64, 8, '#fff4dcdd', {stroke: '#d91e36', width: 6});
          k.text('DISSOLVED', 0, 12, {size: 32, font: 'Archivo Black', fill: '#d91e36', quiet: true});
        });
      }
    });
  } else if (k.on(80.5, 84.5)) {
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: 'think',
      from: 80.5,
      vein: 0.36,
      bexEmotion: 'warm',
      bexMotion: 'idle',
      bexSign: 'LINE 1 LIVE'
    });
    A.callerBox(k, 'ethel', 'ETHEL', 'MODESTO', {
      x: 880, y: 112, w: 340, h: 240,
      emotion: 'nervous', motion: 'flail', from: 80.5,
      propId: 'prop.cartoon-laptop', propOpts: {scale: 0.38}
    });
  } else if (k.on(84.5, 93.8)) {
    drawCapsLockInsert(k);
    A.callerBox(k, 'ethel', 'ETHEL', 'MODESTO', {
      x: 890, y: 124, w: 260, h: 246,
      emotion: 'concerned', motion: 'shrug', from: 84.5
    });
  } else if (k.on(93.8, 99.2)) {
    A.leoCloseUp(k, {
      vein: 0.38,
      emotion: 'warm',
      motion: 'point',
      from: 93.8,
      zoom: mix(1.0, 1.08, k.p(93.8, 99.2)),
      shake: 1.2
    });
  } else {
    A.splitCall(k, {
      leoEmotion: 'warm',
      leoMotion: 'deadpan',
      leoFrom: 99.2,
      vein: 0.39,
      callerId: 'ethel',
      callerName: 'ETHEL',
      callerCity: 'MODESTO',
      callerEmotion: 'triumphant',
      callerMotion: 'celebrate',
      callerFrom: 99.2,
      callerSet: 'set.homecoming-cottage'
    });
  }

  if (k.on(62.5, 72.5) || k.t >= 99.2) {
    A.pressureHud(k, vein, {x: 640, y: 112});
  } else if (!k.on(84.5, 93.8)) {
    A.pressureHud(k, vein, {x: 1185, y: 114});
  }
}

function drawWirelessLaptopInsert(k) {
  A.techInsert(k, {
    title: "ARTHUR'S WIRELESS LAPTOP",
    subtitle: 'FRESNO, CA',
    bg: '#152233',
    drawContent: () => {
      // Desk surface
      k.rect(116, 446, 1048, 120, '#3a2c24');
      k.line([[116, 446], [1164, 446]], INK, 4);

      // Laptop on left with giant dead 0% battery overlay
      place(k, 'prop.cartoon-laptop', 325, 458, {scale: 1.05});
      k.rr(218, 248, 214, 114, 8, '#0c121a', {stroke: '#3c4d63', width: 3});
      // Red dead battery icon
      const blink = Math.sin(k.t * 8) > -0.2 ? 1 : 0.35;
      k.layer({x: 325, y: 294, alpha: blink}, () => {
        k.rr(-42, -20, 78, 40, 6, null, {stroke: '#ff3850', width: 5});
        k.rect(36, -9, 10, 18, '#ff3850');
        k.rect(-34, -12, 10, 24, '#ff3850');
        k.text('0% BATTERY', 0, 42, {size: 17, font: 'Archivo Black', fill: '#ff5266', quiet: true});
      });

      // Neatly coiled unplugged power cable in center-left
      k.layer({x: 590, y: 416}, () => {
        for (let i = 0; i < 4; i++) {
          k.ellipse(0, 0, 56 - i * 7, 30 - i * 4, null, {stroke: INK, width: 7});
        }
        k.rr(-22, -16, 44, 30, 6, '#1f2833', O);
        // Loose plug dangling toward outlet
        k.line([[50, -8], [105, -16], [142, -46]], INK, 7);
        k.rr(136, -64, 24, 28, 5, '#2b3440', O);
        k.line([[160, -56], [176, -56]], '#cfd8e3', 4);
        k.line([[160, -42], [176, -42]], '#cfd8e3', 4);
      });

      // Empty wall outlet cleanly left of callerBox
      k.layer({x: 822, y: 342}, () => {
        k.rr(-42, -58, 84, 116, 10, '#f4efe2', O);
        k.circle(0, -22, 16, '#dce3eb', {stroke: INK, width: 2.5});
        k.rect(-7, -30, 4, 11, INK);
        k.rect(3, -30, 4, 11, INK);
        k.circle(0, 24, 16, '#dce3eb', {stroke: INK, width: 2.5});
        k.rect(-7, 16, 4, 11, INK);
        k.rect(3, 16, 4, 11, INK);
      });

      // Flashing gap callout cleanly centered above cable & outlet
      const bob = Math.sin(k.t * 9) * 6;
      k.rr(540, 176 + bob, 276, 48, 10, '#d91e36', {stroke: '#ffd23f', width: 3});
      k.text('NOT PLUGGED IN', 678, 208 + bob, {size: 22, font: 'Archivo Black', fill: '#fff', quiet: true});
    }
  });
}

function shotCallerArthur(k) {
  const vein = mix(0.39, 0.48, k.p(104, 143));
  const mugState = k.t >= 136.8 ? 'cracked' : 'intact';

  if (k.on(104, 108.6)) {
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: 'lean-mic',
      from: 104,
      vein: 0.40,
      phoneRing: true,
      bexEmotion: 'excited',
      bexMotion: 'big-wave',
      bexSign: 'LINE 2: ARTHUR!'
    });
  } else if (k.on(108.6, 121.0)) {
    A.splitCall(k, {
      leoEmotion: 'warm',
      leoMotion: k.t >= 114.5 ? 'deadpan' : 'nod',
      leoFrom: 108.6,
      vein: mix(0.40, 0.46, k.p(108.6, 121.0)),
      callerId: 'arthur',
      callerName: 'ARTHUR',
      callerCity: 'FRESNO',
      callerEmotion: k.t >= 118.5 ? 'concerned' : 'excited',
      callerMotion: k.t >= 118.5 ? 'shrug' : 'big-wave',
      callerFrom: 108.6,
      callerSet: 'set.homecoming-cottage',
      callerExtra: () => place(k, 'prop.smartphone', 1120, 560, {scale: 1.5, rot: -10})
    });
    if (k.on(114.4, 117.4)) {
      asset('shot.speed-lines').run(k, {start: 114.4, end: 117.4, x: 330, y: 310, color: '#ffd23f', count: 55});
    }
  } else if (k.on(121.0, 133.2)) {
    drawWirelessLaptopInsert(k);
    A.callerBox(k, 'arthur', 'ARTHUR', 'FRESNO', {
      x: 890, y: 124, w: 260, h: 246,
      emotion: 'skeptical', motion: 'shrug', from: 121
    });
  } else if (k.on(133.2, 137.4)) {
    // Tight shot on Leo's desk as his grip cracks the #1 HUBBY mug!
    k.cam({x: 560, y: 465, zoom: mix(1.22, 1.38, k.p(133.2, 137.4)), shake: k.t >= 136.8 ? 4.5 : 1.0}, () => {
      A.leoAtDesk(k, {
        emotion: 'warm',
        motion: 'lean-mic',
        from: 133.2,
        vein: 0.47,
        mug: mugState,
        bexEmotion: 'warm',
        bexMotion: 'idle',
        bexSign: 'STAY CALM!'
      });
    });
    if (k.t >= 136.8) {
      k.rr(390, 88, 220, 44, 8, '#ffd23f', {stroke: INK, width: 3});
      k.text('CRACK!', 500, 119, {size: 26, font: 'Archivo Black', fill: '#d91e36', quiet: true});
    }
  } else if (k.on(137.4, 143.2)) {
    // Polite explosion close-up: vein at 0.48, subtle shake, saintly warm smile
    A.leoCloseUp(k, {
      vein: 0.48,
      emotion: 'warm',
      motion: 'present',
      from: 137.4,
      redTint: 0.28,
      zoom: mix(1.04, 1.16, k.p(137.4, 143.2)),
      shake: 3.2
    });
  } else {
    // 143.2-150s: Snappy broadcast bumper tease
    A.leoAtDesk(k, {
      emotion: 'warm',
      motion: 'big-wave',
      from: 143.2,
      vein: 0.48,
      mug: 'cracked',
      phoneRing: true,
      banner: false,
      bexEmotion: 'excited',
      bexMotion: 'celebrate',
      bexFrom: 143.2,
      bexSign: '12 MORE CALLERS!'
    });
    place(k, 'prop.balloon-bunch', 120, 555, {scale: 0.68});
    place(k, 'prop.balloon-bunch', 1160, 555, {scale: 0.68, flip: true});
    asset('shot.confetti-rain').run(k, {start: 143.2, count: 95});

    // Clean top-center bumper pill in the banner slot (unobstructed!)
    const bu = ease.back(k.p(144.0, 144.6, 'linear'));
    if (bu > 0) {
      k.layer({x: 640, y: 76, scale: bu}, () => {
        k.rr(-280, -32, 560, 64, 12, '#101824f0', {stroke: '#ffd23f', width: 4});
        k.text('NEXT: 12 MORE CALLERS ON HOLD!', 0, 10, {size: 25, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
      });
    }
  }

  if (k.on(108.6, 121.0)) {
    A.pressureHud(k, vein, {x: 640, y: 112});
  } else if (!k.on(121.0, 133.2)) {
    A.pressureHud(k, vein, {x: 1185, y: 114});
  }
}

export default defineFilm({
  id: 'happy-anniversary-p1',
  title: 'THE TECH GUY: HAPPY ANNIVERSARY — Part 1',
  tagline: 'She took the house, the SUV, and the kids. Now please turn off Caps Lock.',
  seconds: 150,
  cast: {
    leo: A.CAST.leo,
    bex: A.CAST.bex,
    ethel: A.CAST.ethel,
    arthur: A.CAST.arthur
  },
  lines: [
    {from: 1.5, to: 5.2, who: null, text: "6:40 AM. Leo Lafenetre's former driveway."},
    {from: 9.8, to: 13.8, who: null, text: 'Fifteen years of marriage, summarized in four lines.'},
    {from: 16.4, to: 20.4, who: 'leo', text: 'She even took the mesh router. The good one.'},
    {from: 21.0, to: 24.8, who: 'leo', text: 'Deep breath, Leo. Show starts in twenty minutes.'},
    {from: 35.0, to: 39.2, who: 'leo', text: 'Good morning! Welcome to The Tech Guy Live!'},
    {from: 40.4, to: 44.8, who: 'bex', text: 'Happy 15th Anniversary, Leo! I hung a giant banner!'},
    {from: 45.2, to: 49.4, who: 'bex', text: 'And I shined up your Number One Hubby mug!'},
    {from: 50.0, to: 54.0, who: 'leo', text: 'What a... memorable morning, Bex. Truly unforgettable.'},
    {from: 54.4, to: 57.6, who: 'bex', text: 'Phones are jammed with anniversary wishes!'},
    {from: 58.6, to: 62.2, who: 'leo', text: 'Line one! Ethel in Modesto, you are on the air.'},
    {from: 62.8, to: 67.2, who: 'ethel', text: 'Happy 15th Anniversary to you and sweet Brenda!'},
    {from: 67.6, to: 72.0, who: 'ethel', text: 'You two must be celebrating in that gorgeous house!'},
    {from: 73.0, to: 77.6, who: 'leo', text: 'Thank you, Ethel. It is a very... quiet house today.'},
    {from: 78.2, to: 83.2, who: 'ethel', text: 'Quick question: why is my PC SHOUTING at my grandson?'},
    {from: 83.8, to: 88.4, who: 'ethel', text: 'Every email comes out in giant angry capital letters!'},
    {from: 89.2, to: 93.6, who: 'leo', text: 'Look at the left side of your keyboard, Ethel.'},
    {from: 94.0, to: 98.6, who: 'leo', text: 'Tap the key labeled Caps Lock. Just once, gently.'},
    {from: 99.2, to: 103.6, who: 'ethel', text: 'It worked! You are a wizard! Hug Brenda for me!'},
    {from: 104.6, to: 108.4, who: 'leo', text: 'Line two! Arthur in Fresno, welcome to the show!'},
    {from: 109.0, to: 113.6, who: 'arthur', text: 'Congrats on fifteen years! Hug the kids for me!'},
    {from: 114.0, to: 118.2, who: 'arthur', text: 'Bet you are cruising to dinner in that shiny SUV!'},
    {from: 118.8, to: 123.4, who: 'arthur', text: 'Anyway, my brand-new wireless laptop will not turn on.'},
    {from: 124.0, to: 128.2, who: 'arthur', text: 'I took it right out of the box. Completely dead!'},
    {from: 128.8, to: 133.0, who: 'leo', text: 'Arthur, is the power cord plugged into the wall?'},
    {from: 133.4, to: 137.2, who: 'arthur', text: 'No! The box clearly says it is a wireless laptop!'},
    {from: 137.8, to: 142.8, who: 'leo', text: 'Wireless means Wi-Fi, Arthur. Not electricity. Plug it in.'},
    {from: 143.6, to: 149.4, who: 'leo', text: 'Stay tuned—twelve more anniversary callers on hold!'}
  ],
  draw(k) {
    // Keep subtitles comfortably clear of the bottom ticker
    k.captionStyle = {y: 642, size: 30, fill: '#ffffff', accent: '#ffd23f', bg: '#0c141fd9'};

    if (k.on(0, 8)) {
      shotColdOpenDriveway(k);
    } else if (k.on(8, 15)) {
      shotColdOpenHallway(k);
    } else if (k.on(15, 26)) {
      k.whip(26, shotColdOpenWatch, shotTitleSequence, {dur: 0.4, dir: 1});
    } else if (k.on(26, 40)) {
      k.whip(26, shotColdOpenWatch, shotTitleSequence, {dur: 0.4, dir: 1});
    } else if (k.on(40, 58)) {
      shotStudioIntro(k);
    } else if (k.on(58, 104)) {
      shotCallerEthel(k);
    } else {
      shotCallerArthur(k);
    }

    // Broadcast finishing pass from studio onward; crisp film vignette in cold open
    if (k.t < 26) {
      k.vignette(0.36, '10,16,28');
      k.fade(0, 0.8);
    } else {
      const anger = k.t < 40 ? 0.05 : mix(0.12, 0.48, k.p(40, 150));
      A.broadcastStock(k, {
        anger,
        partLabel: 'PART 1 · 0:00-2:30',
        ticker: k.t >= 34 ? TICKER : '',
        tickerStart: 34
      });
    }
    k.fade(149.3, 150, {out: true});
  },
  sound(s) {
    // 0-26s: Cold Open dawn heartbreak
    s.music(asset('music.sad-whistle').tune, {from: 0, to: 26.2, gain: 0.44, fadeIn: 0.3, fadeOut: 0.6});
    asset('sound.vehicle-getaway').cue(s, 1.0, {gain: 0.72, pan: 0.25});
    asset('sound.stamp-approval').cue(s, 8.8, {gain: 0.80});
    asset('sound.notification-pileup').cue(s, 12.2, {gain: 0.55, count: 3});

    // 26-40s: Upbeat broadcast title sequence
    s.music(asset('music.jingle-slick-tech').tune, {from: 25.8, to: 40.3, gain: 0.52, fadeIn: 0.2, fadeOut: 0.5});
    asset('sound.drum-roll-reveal').cue(s, 26.0, {gain: 0.60});
    asset('sound.toast-and-clink').cue(s, 34.4, {gain: 0.52});

    // 40-58s: Studio intro with Producer Bex
    s.music(asset('music.muzak-office').tune, {from: 39.8, to: 58.3, gain: 0.36, fadeIn: 0.3, fadeOut: 0.4});
    asset('sound.rimshot-button').cue(s, 53.6, {gain: 0.55});

    // 58-104s: Caller #1 Ethel (Caps Lock)
    asset('sound.phone-interrupt').cue(s, 58.0, {gain: 0.72});
    s.music(asset('music.muzak-office').tune, {from: 58.0, to: 84.2, gain: 0.30, fadeIn: 0.2, fadeOut: 0.4});
    asset('sound.stamp-approval').cue(s, 72.8, {gain: 0.68});
    s.music(asset('music.gameshow-thinking').tune, {from: 83.8, to: 104.3, gain: 0.36, fadeIn: 0.3, fadeOut: 0.4});
    asset('sound.typing-session').cue(s, 84.6, {gain: 0.65, length: 3.2});
    asset('sound.rimshot-button').cue(s, 98.8, {gain: 0.60});
    asset('sound.sitcom-fail').cue(s, 102.0, {gain: 0.62});

    // 104-150s: Caller #2 Arthur (Wireless laptop)
    asset('sound.phone-interrupt').cue(s, 104.2, {gain: 0.72});
    s.music(asset('music.muzak-office').tune, {from: 104.0, to: 121.2, gain: 0.32, fadeIn: 0.2, fadeOut: 0.4});
    asset('sound.record-scratch-stop').cue(s, 114.4, {gain: 0.64});
    s.music(asset('music.gameshow-thinking').tune, {from: 120.8, to: 143.4, gain: 0.38, fadeIn: 0.3, fadeOut: 0.4});
    asset('sound.sitcom-fail').cue(s, 136.8, {gain: 0.74});

    // 143-150s: Broadcast bumper tease
    s.music(asset('music.jingle-slick-tech').tune, {from: 143.0, to: 150.0, gain: 0.50, fadeIn: 0.2, fadeOut: 0.5});
    s.music(asset('music.sting-fall').tune, {from: 148.2, to: 150.0, gain: 0.42});
    asset('sound.rimshot-button').cue(s, 149.0, {gain: 0.55});
  }
});
