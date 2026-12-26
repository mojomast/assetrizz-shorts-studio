// NIGHT SHIFT AT THE DMV: a 165-second gothic bureaucracy comedy.
import {defineFilm, ease, clamp, mix} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './vampire-dmv-art.mjs';

const {CRIMSON, GOLD, BRIGHT_RED} = A;

// Helper to draw Count Vladislav with his signature high gothic crimson collar.
function drawVlad(k, x, y, scale, opts = {}) {
  // Position collar around Vlad's shoulders (scale 1 = 390px tall, shoulders ~ y - 240*scale)
  A.vampireCollar(k, x, y - 240 * scale, scale * .78);
  k.actor('vlad', x, y, scale, opts);
}

// Overlay banner converting the counter set signage cleanly to DMV · WINDOW 4.
function dmvCounterHeader(k) {
  k.rr(440, 12, 400, 74, 8, '#1a332a', {stroke: '#9bf0b4', width: 3});
  k.text('TRI-STATE DMV · WINDOW 4', 640, 58, {
    size: 28, font: 'Anton', weight: 400, fill: '#e8f7e6', tracking: 2, small: true
  });
}

// ---- shots ----

// 0.0..5.5 — Cold open exterior: 24-Hour DMV in pouring gothic rain at 3:47 AM.
function coldOpenExterior(k) {
  const zoom = k.tween(0, 5.5, 1.0, 1.1, 'inOut');
  k.cam({x: 640, y: 350, zoom}, () => {
    place(k, 'set.night-high-street', 640, 720);
    place(k, 'prop.street-lamp-tree', 180, 660, {scale: 1.0});
    A.dmvNeonSign(k, 640, 150, {scale: 1.08, flicker: true});
    const vx = k.tween(0.5, 4.6, 260, 640, 'out');
    const vy = 670 - Math.abs(Math.sin(k.t * 4)) * 12;
    place(k, 'creature.red-cape', vx, vy - 180, {scale: 1.15});
    drawVlad(k, vx, vy, 1.15, {motion: 'walk', emotion: 'determined', from: 0.2});
    place(k, 'prop.terms-parchment', vx + 88, vy - 165, {scale: .18, rot: -12});
  });
  asset('shot.rain').run(k, {start: 0, count: 90, alpha: .55, wind: -140, floor: 660});
  k.grade('night', .55);
  A.sunriseHud(k, {clock: '03:47 AM', minsLeft: 91, urgent: false});
  k.vignette(.48);
  k.fade(0, .7);
}

// 5.5..11.0 — Inside the fluorescent DMV waiting lobby: Matthew & Kyle slumped, NOW SERVING B-666.
function lobbyWaiting(k) {
  const zoom = k.tween(5.5, 11.0, 1.0, 1.06, 'inOut');
  const ticketNum = k.t < 7.2 ? 'B-665' : 'B-666';
  k.cam({x: 640, y: 355, zoom}, () => {
    place(k, 'set.interview-waiting-room', 640, 720);
    place(k, 'prop.pendant-lamp', 340, 130, {scale: .9});
    place(k, 'prop.pendant-lamp', 940, 130, {scale: .9});
    A.nowServingBoard(k, 640, 155, {num: ticketNum, scale: 1.08});
    place(k, 'prop.waiting-bench', 270, 565, {scale: 1.05});
    place(k, 'prop.waiting-bench', 1010, 565, {scale: 1.05});
    k.actor('m', 210, 625, .98, {motion: 'sit-watch', emotion: 'tired', from: 5.5});
    k.actor('k', 350, 625, .98, {motion: 'sit-perch', emotion: 'curious', from: 5.5});
    drawVlad(k, 640, 665, 1.22, {motion: 'present', emotion: 'confident', from: 5.8});
  });
  asset('shot.lint-motes').run(k, {start: 5.5, count: 24, color: '#d8f5e0', drift: 14});
  k.grade('cold', .22);
  A.sunriseHud(k, {clock: '03:51 AM', minsLeft: 87, urgent: false});
  k.vignette(.32);
}

// 11.0..18.5 — Designed gothic-bureaucracy title card.
function titleSequence(k) {
  const u = k.p(11.1, 13.4, 'out');
  k.cam({x: 640, y: 360, zoom: k.tween(11.0, 18.5, 1.0, 1.06, 'linear')}, () => {
    A.dmvTitleCard(k, {
      u,
      title: 'NIGHT SHIFT AT THE DMV',
      tagline: 'Expired Since 1792. Please Take a Number.'
    });
  });
  asset('shot.lint-motes').run(k, {start: 11.0, count: 32, color: GOLD, drift: 18});
  k.vignette(.45);
}

// 18.5..25.0 — Act 1: Window 4 confrontation, Vladislav unfurls the 1792 birth certificate.
function windowFourIntro(k) {
  const zoom = k.tween(18.5, 25.0, 1.0, 1.05, 'inOut');
  k.cam({x: 640, y: 350, zoom}, () => {
    place(k, 'set.lost-property-office', 640, 720);
    dmvCounterHeader(k);
    place(k, 'prop.wall-clock', 640, 150, {scale: .95});
    A.nowServingBoard(k, 230, 140, {num: 'B-666', label: 'WINDOW 4', scale: .78});
    // Sharon behind counter on right
    k.actor('sharon', 910, 620, 1.18, {motion: 'deadpan', emotion: 'unimpressed', from: 18.5, flip: true});
    place(k, 'prop.next-please-counter', 900, 560, {scale: 1.05});
    place(k, 'prop.silver-laptop', 840, 442, {scale: .72});
    place(k, 'prop.steaming-mug', 990, 445, {scale: .68});
    place(k, 'prop.triplicate-forms', 770, 448, {scale: .65});
    // Count Vladislav presenting his 1792 parchment on left
    drawVlad(k, 380, 665, 1.24, {motion: 'present', emotion: 'confident', from: 18.8});
    const scrollScale = mix(.08, .28, k.p(19.2, 20.6, 'back'));
    place(k, 'prop.terms-parchment', 560, 480, {scale: scrollScale, rot: -8});
  });
  k.nameCard('COUNT VLADISLAV', 'Expired Since 1792', 19.0, 22.8, {x: 56, y: 475, color: CRIMSON});
  k.nameCard('SHARON', 'Senior Clerk · Window 4', 21.2, 24.7, {x: 845, y: 475, color: '#9bf0b4'});
  A.sunriseHud(k, {clock: '03:58 AM', minsLeft: 80, urgent: false});
  k.vignette(.3);
}

// 25.0..32.5 — Insert: 1792 parchment birth certificate slammed with INVALID: NO BARCODE.
function birthCertReject(k) {
  const stampU = k.p(26.4, 27.0, 'out');
  const shake = k.on(26.4, 26.85) ? 9 * (1 - k.p(26.4, 26.85, 'linear')) : 0;
  k.cam({x: 640, y: 350, zoom: k.tween(25.0, 32.5, 1.0, 1.05, 'inOut'), shake}, () => {
    A.birthCertInsert(k, {stampU});
  });
  A.sunriseHud(k, {clock: '04:03 AM', minsLeft: 75, urgent: false});
  k.vignette(.35);
}

// 32.5..42.0 — Diagonal split-screen showdown: Vladislav outraged vs. Sharon calmly typing.
function splitShowdown(k) {
  k.split([
    {
      pts: [[0, 0], [670, 0], [610, 720], [0, 720]],
      draw: () => {
        k.bg(k.lin(0, 0, 0, 720, '#290c18', '#140814'));
        k.rays(310, 290, '#9e1b3233', {count: 10, speed: .03, r: 640});
        drawVlad(k, 315, 790, 1.55, {motion: 'argue', emotion: 'angry', from: 32.6});
        k.text('COUNT VLADISLAV', 310, 96, {size: 32, font: 'Anton', weight: 400, fill: GOLD, tracking: 2});
      }
    },
    {
      pts: [[670, 0], [1280, 0], [1280, 720], [610, 720]],
      draw: () => {
        k.bg(k.lin(0, 0, 0, 720, '#22332a', '#16211c'));
        k.actor('sharon', 965, 780, 1.5, {motion: 'typing', emotion: 'unimpressed', from: 32.5, flip: true});
        place(k, 'prop.silver-laptop', 860, 520, {scale: .95});
        k.text('SHARON · WINDOW 4', 965, 96, {size: 32, font: 'Anton', weight: 400, fill: '#9bf0b4', tracking: 2});
      }
    }
  ], {gap: 10, color: GOLD});
  k.vignette(.3);
}

// 42.0..49.5 — Act 2: Sharon demands two utility bills from the last 90 days.
function utilityDemand(k) {
  k.cam({x: 640, y: 350, zoom: k.tween(42.0, 49.5, 1.0, 1.06, 'inOut')}, () => {
    place(k, 'set.lost-property-office', 640, 720);
    dmvCounterHeader(k);
    place(k, 'prop.wall-clock', 640, 145, {scale: .9});
    k.actor('sharon', 895, 625, 1.2, {motion: 'point-left', emotion: 'deadpan', from: 42.3, flip: true});
    place(k, 'prop.next-please-counter', 890, 560, {scale: 1.05});
    place(k, 'prop.clipboard', 810, 448, {scale: .85});
    place(k, 'prop.stamped-form', 960, 448, {scale: .75});
    drawVlad(k, 385, 665, 1.24, {motion: 'surprised', emotion: 'shocked', from: 42.6});
  });
  A.sunriseHud(k, {clock: '04:12 AM', minsLeft: 66, urgent: false});
  k.vignette(.3);
}

// 49.5..58.0 — Flashback cutaway to Castle Dread: 3,000 candles and a haunted moat.
function castleFlashback(k) {
  k.stage3d({
    x: k.tween(49.5, 58.0, 610, 670, 'inOut'),
    y: 350,
    z: k.tween(49.5, 58.0, 0, 140, 'inOut'),
    lens: 1000,
    focus: 1000,
    aperture: 22
  }, [
    {
      z: 1450,
      draw: () => {
        k.layer({x: 640, y: 360, scale: 1.65}, () => {
          place(k, 'set.storybook-castle', 0, 360);
        });
      }
    },
    {
      z: 1000,
      draw: () => {
        A.castleUtilityBill(k, 640, 315, {u: k.p(50.2, 51.4, 'out')});
      }
    }
  ]);
  k.godrays(640, 20, {color: '#c9b3ff', alpha: .22, count: 7, spread: 1.3});
  k.grade('horror', .42);
  A.sunriseHud(k, {clock: '04:16 AM', minsLeft: 62, urgent: false});
  k.vignette(.45);
}

// 58.0..68.0 — Waiting bench peanut gallery: Kyle suggests Wi-Fi bill, Matthew deadpans.
function lobbyBanter(k) {
  k.cam({x: 640, y: 355, zoom: k.tween(58.0, 68.0, 1.0, 1.07, 'inOut')}, () => {
    place(k, 'set.interview-waiting-room', 640, 720);
    A.nowServingBoard(k, 640, 138, {num: 'B-666', scale: .92});
    place(k, 'prop.waiting-bench', 640, 565, {scale: 1.35});
    k.actor('k', 490, 635, 1.18, {motion: 'point', emotion: 'excited', from: 58.3});
    k.actor('m', 790, 635, 1.18, {motion: 'shrug', emotion: 'skeptical', from: 63.0, flip: true});
    place(k, 'prop.steaming-mug', 640, 488, {scale: .7});
  });
  A.sunriseHud(k, {clock: '04:22 AM', minsLeft: 56, urgent: false});
  k.vignette(.3);
}

// 68.0..75.0 — Act 3: Vision Test bay — Sharon points Vladislav to the yellow line and eye chart.
function visionTestSetup(k) {
  k.cam({x: 640, y: 350, zoom: k.tween(68.0, 75.0, 1.0, 1.05, 'inOut')}, () => {
    place(k, 'set.evaluation-test-room', 640, 720);
    A.eyeChart(k, 995, 295, .86, {highlightLine4: k.p(70.5, 72.0)});
    // Yellow floor tape line
    k.rect(250, 540, 260, 12, '#ffd23f');
    drawVlad(k, 380, 655, 1.18, {motion: 'think', emotion: 'concerned', from: 68.5});
    k.actor('sharon', 680, 635, 1.12, {motion: 'point', emotion: 'deadpan', from: 68.4});
    place(k, 'prop.clipboard', 625, 460, {scale: .72});
  });
  A.sunriseHud(k, {clock: '04:31 AM', minsLeft: 47, urgent: false});
  k.vignette(.28);
}

// 75.0..83.0 — Vertigo dolly zoom on the Snellen eye chart as Line 4 ("B A T S") taunts Vladislav.
function visionVertigo(k) {
  const u = k.p(75.3, 82.0, 'inOut');
  const cam = k.vertigo(u, {subject: 1000, from: 1000, to: 540});
  k.stage3d({...cam, x: 640, y: 330, aperture: 28}, [
    {
      z: 1650,
      draw: () => {
        k.layer({x: 640, y: 360, scale: 2.3}, () => {
          place(k, 'set.evaluation-test-room', 0, 360);
        });
      }
    },
    {
      z: 1000,
      draw: () => {
        const blur = mix(5, 0, k.p(78.5, 81.2, 'out'));
        A.eyeChart(k, 640, 305, 1.12, {highlightLine4: k.p(78.0, 80.5), blur});
      }
    }
  ]);
  k.grade('cold', .28);
  A.sunriseHud(k, {clock: '04:36 AM', minsLeft: 42, urgent: false});
  k.vignette(.42);
}

// 83.0..93.0 — SHOWSTOPPER #1: Vladislav poofs into a bat on DMV CCTV & reads Line 4 upside-down!
function batShowstopper(k) {
  const poofDone = k.t >= 84.0;
  const batX = k.tween(84.0, 88.2, 360, 745, 'inOut');
  const batY = k.tween(84.0, 88.2, 380, 320, 'inOut') + Math.sin(k.t * 9) * 14;
  // Bullet-time freeze orbit around 88.4..91.8 while Vladislav reads B-A-T-S!
  const freeze = k.t >= 88.4 && k.t < 91.8;
  const renderMoment = kk => {
    place(kk, 'set.evaluation-test-room', 640, 720);
    A.eyeChart(kk, 955, 295, .98, {highlightLine4: 1});
    if (!poofDone) {
      drawVlad(kk, 360, 650, 1.15, {motion: 'hands-up', emotion: 'determined', from: 83.0});
    } else {
      A.vampireBat(kk, batX, batY, 1.25, {flapSpeed: 18, upsideDown: kk.t >= 88.2});
    }
    kk.actor('k', 210, 650, 1.05, {motion: 'celebrate', emotion: 'excited', from: 83.4});
  };

  if (freeze) {
    const orbitZoom = k.tween(88.4, 91.8, 1.08, 1.22, 'inOut');
    const orbitRot = k.tween(88.4, 91.8, -3, 3, 'inOut');
    k.cam({x: 780, y: 315, zoom: orbitZoom, rot: orbitRot}, () => {
      k.atTime(88.4, renderMoment);
    });
  } else {
    k.cam({x: 640, y: 350, zoom: 1.04}, () => renderMoment(k));
  }

  asset('shot.smoke-plume').run(k, {start: 83.2, x: 360, y: 420, color: '#9e1b32', rise: 220, spread: 140, count: 22, alpha: .75});
  if (k.t >= 84.2 && k.t < 88.3) {
    asset('shot.speed-lines').run(k, {start: 84.2, end: 88.3, x: 955, y: 320, mode: 'radial', color: '#ffd23f', count: 26});
  }
  asset('shot.cctv-overlay').run(k, {start: 83.0, name: 'CAM 04 · VISION BAY', night: true});
}

// 93.0..102.0 — Vladislav poofs back; Sharon fails him for unauthorized echolocation.
function visionFail(k) {
  const stampU = k.p(95.2, 95.8, 'out');
  k.cam({x: 640, y: 350, zoom: k.tween(93.0, 102.0, 1.0, 1.06, 'inOut')}, () => {
    place(k, 'set.evaluation-test-room', 640, 720);
    A.eyeChart(k, 1040, 290, .75, {highlightLine4: 1});
    drawVlad(k, 380, 660, 1.2, {motion: 'celebrate', emotion: 'triumphant', from: 93.1});
    k.actor('sharon', 745, 650, 1.18, {motion: 'arms-folded', emotion: 'unimpressed', from: 93.5, flip: true});
    place(k, 'prop.clipboard', 665, 470, {scale: .78});
    if (stampU > 0) {
      k.layer({x: 615, y: 142, rot: -5, scale: mix(2.1, 1, ease.expoOut(stampU))}, () => {
        k.rr(-235, -38, 470, 76, 10, '#140c18e6', {stroke: BRIGHT_RED, width: 6});
        k.text('FAIL: SECTION 9-C (BAT)', 0, 12, {size: 34, font: 'Anton', weight: 400, fill: BRIGHT_RED, tracking: 2});
      });
    }
  });
  asset('shot.smoke-plume').run(k, {start: 93.0, x: 380, y: 420, color: '#692a54', rise: 180, spread: 110, count: 16, alpha: .6});
  A.sunriseHud(k, {clock: '04:46 AM', minsLeft: 32, urgent: false});
  k.vignette(.32);
}

// 102.0..110.0 — Act 4: Sunrise approaches outside glass doors; Sharon points to the photo booth.
function photoBoothIntro(k) {
  const dawnU = k.p(102.0, 110.0, 'linear');
  k.cam({x: 640, y: 350, zoom: k.tween(102.0, 110.0, 1.0, 1.05, 'inOut')}, () => {
    place(k, 'set.corridor-glass-door', 640, 720);
    // Warm amber pre-dawn glow bleeding through the corridor glass
    k.rect(0, 0, 1280, 420, k.lin(0, 0, 0, 420, '#ff8c4266', '#ff8c4200'), {alpha: .35 + dawnU * .35});
    // DMV Blue Photo Backdrop on right
    k.rr(820, 130, 310, 400, 8, '#3668ad', {stroke: '#1d3c6a', width: 5});
    k.text('DMV PHOTO', 975, 165, {size: 18, font: 'Inter', weight: 800, fill: '#cfe2ff', tracking: 2, small: true});
    place(k, 'prop.camera-lens', 620, 440, {scale: .95});
    k.actor('sharon', 515, 650, 1.15, {motion: 'point', emotion: 'deadpan', from: 102.4});
    drawVlad(k, 965, 660, 1.2, {motion: 'nervous', emotion: 'nervous', from: 103.0, flip: true});
  });
  A.sunriseHud(k, {clock: '04:56 AM', minsLeft: 22, urgent: true});
  k.vignette(.35);
}

// 110.0..122.0 — SHOWSTOPPER #2: Split view — Vladislav smiling vs. EMPTY MIRROR (floating cravat!).
function mirrorCrisis(k) {
  const flash1 = k.on(115.2, 115.7) ? 1 - k.p(115.2, 115.7, 'out') : 0;
  const flash2 = k.on(118.4, 118.9) ? 1 - k.p(118.4, 118.9, 'out') : 0;
  const flashU = Math.max(flash1, flash2);
  k.split([
    {
      pts: [[0, 0], [640, 0], [640, 720], [0, 720]],
      draw: () => {
        k.bg('#284c82');
        drawVlad(k, 320, 730, 1.48, {motion: 'surprised', emotion: 'nervous', from: 110.6});
        k.text('REALITY', 320, 96, {size: 32, font: 'Anton', weight: 400, fill: '#ffffff', tracking: 3});
      }
    },
    {
      pts: [[640, 0], [1280, 0], [1280, 720], [640, 720]],
      draw: () => {
        k.bg('#1a222d');
        A.vampireMirror(k, 960, 325, 340, 360, {crayon: false, flashU});
        k.text('MIRROR BEHIND CAMERA', 960, 96, {size: 30, font: 'Anton', weight: 400, fill: GOLD, tracking: 2});
      }
    }
  ], {gap: 10, color: '#111'});
  if (flashU > .05) {
    asset('shot.spark-shower').run(k, {start: 115.2, x: 960, y: 220, rate: 4, dur: .5, color: '#fff3b0', power: 260});
  }
  A.sunriseHud(k, {clock: '05:03 AM', minsLeft: 15, urgent: true});
  k.vignette(.3);
}

// 122.0..134.0 — Panic at 9 minutes to sunrise! Matthew & Kyle hatch the crayon portrait loophole.
function crayonPlan(k) {
  const portraitIn = k.p(129.5, 131.0, 'back');
  k.cam({x: 640, y: 350, zoom: k.tween(122.0, 134.0, 1.0, 1.06, 'inOut')}, () => {
    place(k, 'set.corridor-glass-door', 640, 720);
    // Brightening dawn light
    k.rect(0, 0, 1280, 480, k.lin(0, 0, 0, 480, '#ff8c42aa', '#ff8c4200'), {alpha: .62});
    k.godrays(1080, 40, {color: '#ffd68a', alpha: .32, count: 8, spread: 1.4});
    drawVlad(k, 315, 665, 1.22, {motion: 'flail', emotion: 'panicked', from: 122.4});
    k.actor('m', 660, 650, 1.15, {motion: 'point', emotion: 'confident', from: 128.4});
    k.actor('k', 945, 650, 1.15, {motion: 'present', emotion: 'triumphant', from: 129.2, flip: true});
    if (portraitIn > 0) {
      A.crayonPortrait(k, 815, 345, portraitIn * 1.15, {rot: -5});
    }
  });
  A.sunriseHud(k, {clock: '05:09 AM', minsLeft: 9, urgent: true});
  k.vignette(.34);
}

// 134.0..142.5 — Climax: Crayon portrait taped to mirror -> Sharon checks manual -> APPROVED + License Card!
function crayonApproval(k) {
  const licenseU = k.p(138.6, 139.8, 'out');
  k.cam({x: 640, y: 350, zoom: k.tween(134.0, 142.5, 1.0, 1.05, 'inOut')}, () => {
    place(k, 'set.lost-property-office', 640, 720);
    dmvCounterHeader(k);
    if (k.t < 138.5) {
      A.vampireMirror(k, 380, 295, 290, 320, {crayon: true, flashU: k.on(136.0, 136.4) ? 1 - k.p(136.0, 136.4) : 0});
      k.actor('sharon', 895, 645, 1.22, {motion: 'nod', emotion: 'neutral', from: 134.5, flip: true});
      place(k, 'prop.next-please-counter', 890, 560, {scale: 1.05});
      place(k, 'prop.manual-book', 780, 446, {scale: .9});
      if (k.t >= 136.6) {
        k.layer({x: 640, y: 170, rot: -6, scale: mix(2.0, 1, ease.expoOut(k.p(136.6, 137.1)))}, () => {
          k.rr(-170, -40, 340, 80, 10, '#102b1ae6', {stroke: '#3ddc97', width: 6});
          k.text('APPROVED', 0, 16, {size: 46, font: 'Anton', weight: 400, fill: '#3ddc97', tracking: 5});
        });
      }
    } else {
      k.rays(640, 305, '#ffd23f33', {count: 14, speed: .05, r: 760});
      A.vampireLicenseCard(k, 640, 310, 1.12, {u: licenseU});
    }
  });
  A.sunriseHud(k, {clock: '05:16 AM', minsLeft: 2, urgent: true});
  k.vignette(.28);
}

// 142.5..151.0 — Pre-dawn getaway: Vladislav speeds off in his gothic hearse as Matthew & Kyle cheer!
function dawnGetaway(k) {
  const carX = k.tween(143.0, 150.5, 220, 1340, 'in');
  k.cam({x: 640, y: 350, zoom: k.tween(142.5, 151.0, 1.0, 1.06, 'inOut')}, () => {
    place(k, 'set.coast-highway-dusk', 640, 720);
    // Rising golden sun on the horizon
    k.circle(1090, 290, 74, k.rad(1090, 290, 74, '#fff7cc', '#ff8c42aa', '#ff8c4200'));
    k.godrays(1090, 290, {color: '#ffe08a', alpha: .26, count: 9, spread: 1.5, dir: Math.PI});
    A.gothicHearse(k, carX, 500, 1.0, {headlights: true});
    // Matthew and Kyle waving from the roadside (never overlapping subtitle zone)
    k.actor('m', 190, 625, 1.02, {motion: 'wave', emotion: 'happy', from: 143.5});
    k.actor('k', 325, 625, 1.02, {motion: 'big-wave', emotion: 'excited', from: 145.2});
  });
  k.grade('golden', .35);
  A.sunriseHud(k, {clock: '05:18 AM', minsLeft: 0, urgent: false});
  k.vignette(.3);
}

// 151.0..159.0 — Stylized end credits card with FICTION · SYNTHETIC disclosure.
function creditsShot(k) {
  A.creditsCard(k, {u: k.p(151.0, 152.2, 'out')});
  k.vignette(.4);
}

// 159.0..165.0 — Post-credits stinger: Window 4 calls B-667 — Bog Witch with a Sumerian clay tablet!
function postCreditsGag(k) {
  k.cam({x: 640, y: 350, zoom: k.tween(159.0, 165.0, 1.0, 1.04, 'inOut')}, () => {
    place(k, 'set.lost-property-office', 640, 720);
    dmvCounterHeader(k);
    A.nowServingBoard(k, 230, 140, {num: 'B-667', label: 'WINDOW 4', scale: .82});
    k.actor('sharon', 910, 625, 1.18, {motion: 'deadpan', emotion: 'unimpressed', from: 159.0, flip: true});
    place(k, 'prop.next-please-counter', 900, 560, {scale: 1.05});
    place(k, 'prop.steaming-mug', 990, 445, {scale: .68});
    k.actor('next', 390, 655, 1.18, {motion: 'present', emotion: 'confused', from: 159.2});
    A.clayTablet(k, 565, 440, 1.05);
  });
  A.sunriseHud(k, {clock: '05:21 AM', minsLeft: 0, urgent: false});
  k.vignette(.32);
  k.fade(164.3, 165.0, {out: true});
}

function shotAt(t) {
  if (t < 5.5) return coldOpenExterior;
  if (t < 11.0) return lobbyWaiting;
  if (t < 18.5) return titleSequence;
  if (t < 25.0) return windowFourIntro;
  if (t < 32.5) return birthCertReject;
  if (t < 42.0) return splitShowdown;
  if (t < 49.5) return utilityDemand;
  if (t < 58.0) return castleFlashback;
  if (t < 68.0) return lobbyBanter;
  if (t < 75.0) return visionTestSetup;
  if (t < 83.0) return visionVertigo;
  if (t < 93.0) return batShowstopper;
  if (t < 102.0) return visionFail;
  if (t < 110.0) return photoBoothIntro;
  if (t < 122.0) return mirrorCrisis;
  if (t < 134.0) return crayonPlan;
  if (t < 142.5) return crayonApproval;
  if (t < 151.0) return dawnGetaway;
  if (t < 159.0) return creditsShot;
  return postCreditsGag;
}

export default defineFilm({
  id: 'vampire-dmv',
  title: 'NIGHT SHIFT AT THE DMV',
  tagline: 'Expired Since 1792. Please Take a Number.',
  seconds: 165,
  cast: {
    vlad: {...asset('character.tanaka-san'), name: 'Count Vladislav'},
    sharon: {...asset('character.linda'), name: 'Sharon'},
    m: asset('character.matthew-hoodie'),
    k: asset('character.kyle-hoodie'),
    next: {...asset('character.bog-witch'), name: 'Ticket B-667'}
  },
  lines: [
    {from: 0.8, to: 4.6, who: null, text: '3:47 AM. Ninety-one minutes until sunrise.'},
    {from: 5.6, to: 10.6, who: 'vlad', text: 'Four centuries of darkness, and I hold ticket B-666.'},
    {from: 19.0, to: 24.4, who: 'vlad', text: 'Behold my birth certificate! Inked on fine calfskin in 1792!'},
    {from: 25.4, to: 31.4, who: 'sharon', text: 'Not accepted. No state barcode, and the wax seal jams the scanner.'},
    {from: 32.8, to: 37.3, who: 'vlad', text: 'I am an immortal nobleman! My lineage predates asphalt!'},
    {from: 37.7, to: 41.6, who: 'sharon', text: 'Still need a laminated primary ID, sir. Next.'},
    {from: 42.5, to: 48.6, who: 'sharon', text: 'Also, I need two utility bills from the last ninety days.'},
    {from: 49.8, to: 56.8, who: 'vlad', text: 'I live in Castle Dread! We burn three thousand candles and have a haunted moat!'},
    {from: 58.4, to: 62.6, who: 'k', text: 'Bro, just show her your castle Wi-Fi bill. Works every time.'},
    {from: 63.0, to: 67.4, who: 'm', text: 'Kyle, he does not have Wi-Fi. He arrived as fog.'},
    {from: 68.5, to: 74.2, who: 'sharon', text: 'Fine. Temporary waiver. Stand behind the yellow line and read line four.'},
    {from: 75.4, to: 81.2, who: 'vlad', text: 'These fluorescent tubes sear my eyes! Line four is microscopic!'},
    {from: 83.4, to: 88.0, who: 'k', text: 'WHOA! He turned into a bat! Definitely legal in traffic court!'},
    {from: 88.4, to: 92.6, who: 'vlad', text: 'Line four reads B-A-T-S! Nailed it! Echolocation!'},
    {from: 93.6, to: 101.2, who: 'sharon', text: 'Automatic fail. Shape-shifting violates Section 9-C. Back behind the tape.'},
    {from: 102.5, to: 109.0, who: 'sharon', text: 'Last hurdle. Stand on the blue X and look in the mirror behind the camera.'},
    {from: 110.6, to: 116.2, who: 'vlad', text: 'A mirror?! I have not cast a reflection since the Treaty of Utrecht!'},
    {from: 116.8, to: 121.6, who: 'sharon', text: 'Look at the preview. It is just a blue wall and a floating cravat.'},
    {from: 122.4, to: 127.8, who: 'vlad', text: 'Sunrise is in nine minutes! I will turn to ash in the handicap lane!'},
    {from: 128.4, to: 133.4, who: 'm', text: 'Wait! Policy 44-B says he must appear in the mirror. Not how.'},
    {from: 134.4, to: 139.2, who: 'sharon', text: 'Technically... a reflection is visible in the mirror. Approved.'},
    {from: 139.8, to: 144.8, who: 'vlad', text: 'YES! Laminated! Real ID! I can finally rent a mid-size sedan!'},
    {from: 145.4, to: 150.2, who: 'k', text: 'Drive safe, Count! Watch out for garlic trucks on Route Nine!'},
    {from: 159.4, to: 164.4, who: 'sharon', text: 'Number B-667? Sir, a Sumerian clay tablet is not a utility bill.'}
  ],
  draw(k) {
    k.captionStyle = {y: 662, size: 31, fill: '#fff8e8', accent: GOLD, bg: '#120b1ee0'};
    const t = k.t;
    if (t >= 32.3 && t < 32.7) {
      k.whip(32.5, shotAt(32.0), shotAt(33.0), {dur: .36, dir: 1});
    } else if (t >= 109.8 && t < 110.2) {
      k.whip(110.0, shotAt(109.5), shotAt(110.5), {dur: .36, dir: -1});
    } else {
      shotAt(t)(k);
    }
    k.wipe(11.0, {type: 'bars', colors: ['#140e1f', CRIMSON], dur: .48});
    k.wipe(18.5, {type: 'slide', color: '#140e1f', dur: .42});
    k.wipe(49.5, {type: 'iris', color: '#140e1f', dur: .48});
    k.wipe(151.0, {type: 'slide', color: '#100918', dur: .45});
    k.grain(.05);
  },
  sound(s) {
    // Gothic cathedral organ vs. soul-crushing DMV office muzak — continuous through 165.0s
    s.music(asset('music.epic-cathedral').tune, {from: 0, to: 18.2, gain: .44, fadeIn: .4, fadeOut: .5});
    s.music(asset('music.muzak-office').tune, {from: 18.3, to: 49.3, gain: .42, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.horror-creep').tune, {from: 49.4, to: 58.0, gain: .44, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.muzak-office').tune, {from: 58.0, to: 75.0, gain: .40, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.panic-strings').tune, {from: 75.0, to: 93.0, gain: .44, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.muzak-office').tune, {from: 93.0, to: 110.0, gain: .40, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.horror-creep').tune, {from: 110.0, to: 122.0, gain: .44, fadeIn: .3, fadeOut: .3});
    s.music(asset('music.caper-marimba').tune, {from: 122.0, to: 142.5, gain: .44, fadeIn: .3, fadeOut: .4});
    s.music(asset('music.hymn-jaunty').tune, {from: 142.5, to: 159.0, gain: .46, fadeIn: .3, fadeOut: .5});
    s.music(asset('music.muzak-office').tune, {from: 159.0, to: 165.0, gain: .42, fadeIn: .2, fadeOut: .3});

    // Subtle atmospheric beds ensuring zero silent frames through 165.0s
    s.bed('rain_light', 0, 5.6, .24);
    s.bed('amb_office', 5.6, 142.5, .18);
    s.bed('wind_breeze', 142.5, 151.0, .20);
    s.bed('amb_office', 151.0, 165.0, .22);

    // Asset sound cues + crisp Foley SFX
    asset('sound.haunted-house').cue(s, 0.4, {gain: .55});
    asset('sound.door-arrival').cue(s, 5.5, {gain: .5});
    s.q('microwave_ding', 7.2, {gain: .55});
    s.q('paper_rustle', 19.2, {gain: .5});
    asset('sound.stamp-approval').cue(s, 26.4, {gain: .65});
    asset('sound.typing-session').cue(s, 37.5, {gain: .45});
    s.q('thunder_roll', 49.6, {gain: .55});
    s.q('clipboard_clack', 68.4, {gain: .5});
    asset('sound.magic-poof').cue(s, 83.2, {gain: .65});
    s.q('whoosh_fast', 84.5, {gain: .5});
    asset('sound.record-scratch-stop').cue(s, 93.4, {gain: .5});
    asset('sound.sitcom-fail').cue(s, 95.2, {gain: .55});
    asset('sound.alarm-red-alert').cue(s, 102.2, {gain: .35});
    asset('sound.paparazzi').cue(s, 115.2, {gain: .55});
    asset('sound.paparazzi').cue(s, 118.4, {gain: .5});
    s.q('paper_rustle', 129.6, {gain: .5});
    asset('sound.stamp-approval').cue(s, 136.6, {gain: .65});
    asset('sound.wish-granted').cue(s, 138.6, {gain: .6});
    s.q('truck_rev', 143.2, {gain: .55});
    s.q('microwave_ding', 159.1, {gain: .55});
    asset('sound.rimshot-button').cue(s, 163.8, {gain: .55});
  }
});
