// THE TECH GUY: HAPPY ANNIVERSARY — Part 4 (THE FINALE, 7:30-10:00, 150s)
// Leo Lafenetre endures his final segment as Caller #7 (Dave) and Caller #8 (Brenda's divorce attorney)
// push his forehead vein to critical mass before a saintly, dead-calm sign-off from a wooden crate.
import {defineFilm, clamp, mix, rnd, ease} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './happy-anniversary-art.mjs';

const INK = '#1b2229';
const O = {stroke: INK, width: 3.5};
const push = (k, from, to, a, b) => mix(a, b, k.p(from, to, 'linear'));

const TICKER =
  'HAPPY 15TH ANNIVERSARY LEO & BRENDA!  ★  CALL 1-800-TECH-GUY  ★  ' +
  'SPECIAL THANKS TO DAVE IN SACRAMENTO FOR THE CAKE  ★  ' +
  'REMINDER: CHECK IF YOUR MONITOR IS PLUGGED IN BEFORE CALLING  ★  ';

const LINES = [
  // Act 1: 0-16s — Submarine Pressure
  {from: 0.8, to: 4.5, who: 'leo', text: 'Welcome back to our final segment of The Tech Guy.'},
  {from: 5.0, to: 9.8, who: 'leo', text: 'Everything is fine. My pulse is a totally normal 190.'},
  {from: 10.5, to: 14.0, who: 'bex', text: 'Leo! A listener just couriered a cake to the desk!'},
  {from: 14.4, to: 16.0, who: 'leo', text: 'Oh, wonderful.'},

  // Act 2: 16-64s — Caller #7: Dave from Sacramento
  {from: 16.4, to: 20.6, who: 'dave', text: 'Leo! Dave in Sacramento! Did my surprise cake arrive?'},
  {from: 21.0, to: 25.0, who: 'dave', text: 'Happy 15th to the happiest couple in radio!'},
  {from: 25.6, to: 30.2, who: 'leo', text: 'Thank you, Dave. The frosting says 15 years. How sweet.'},
  {from: 31.2, to: 35.8, who: 'dave', text: 'Quick question—my monitor is pitch black! Is it a virus?'},
  {from: 36.2, to: 40.6, who: 'leo', text: 'Let us check, Dave. Is the power light on the monitor lit?'},
  {from: 41.4, to: 46.0, who: 'dave', text: 'No, the switch is on OFF. Also I wear dark shades indoors.'},
  {from: 46.5, to: 50.8, who: 'dave', text: 'Wait—should I wipe my hard drive? I have a magnet ready.'},
  {from: 51.8, to: 56.2, who: 'leo', text: 'Please put the magnet down, Dave. Press the power button.'},
  {from: 56.6, to: 60.0, who: 'leo', text: 'And perhaps consider removing the sunglasses.'},
  {from: 60.4, to: 63.6, who: 'dave', text: 'WHOA! You are a wizard! Give Brenda a hug!'},

  // Act 3: 64-114s — Caller #8: Mr. Vellum, Esq. & Showstopper Meltdown
  {from: 64.4, to: 68.8, who: 'vellum', text: "Happy Anniversary, Leo! Mr. Vellum, Brenda's attorney!"},
  {from: 69.2, to: 73.2, who: 'leo', text: 'Hello, Counselor. You are live on The Tech Guy.'},
  {from: 73.8, to: 78.6, who: 'vellum', text: 'Quick tech question! How do I attach a PDF to an email?'},
  {from: 79.0, to: 84.0, who: 'vellum', text: 'It is the court order seizing your studio desk and mic.'},
  {from: 84.4, to: 87.8, who: 'leo', text: 'One moment, Counselor. Let me check my notes.'},
  {from: 99.0, to: 101.8, who: 'leo', text: 'Inhale... exhale... pure serenity.'},
  {from: 102.2, to: 107.6, who: 'leo', text: 'Click the paperclip icon, Counselor. Thank you for calling.'},
  {from: 108.0, to: 111.6, who: 'vellum', text: 'Oh, there it is! Sent! Have a lovely evening, Leo!'},
  {from: 111.9, to: 113.9, who: 'leo', text: 'My pleasure.'},

  // Act 4: 114-150s — Repo Sign-Off, Credits & Post-Credits Tag
  {from: 114.4, to: 118.4, who: 'mover', text: 'Excuse me, sir. Court order for the desk and mic.'},
  {from: 118.8, to: 123.2, who: 'leo', text: 'Of course! Mind the frosting. That is our show, folks!'},
  {from: 123.4, to: 125.9, who: 'bex', text: 'Nailed it, Leo! Best anniversary!'},
  {from: 140.8, to: 145.0, who: 'dave', text: 'Sorry Leo, Happy Anniversary—is my laptop supposed to be on fire?'}
];

// ---- Helpers ---------------------------------------------------------------

function collarSteam(k, x = 640, y = 430, {alpha = 0.55, rise = 220} = {}) {
  asset('shot.smoke-plume').run(k, {
    start: Math.max(0, k.t - 4), x: x - 62, y, color: '#ffffff', rise, spread: 58, count: 14, alpha
  });
  asset('shot.smoke-plume').run(k, {
    start: Math.max(0, k.t - 4), x: x + 62, y, color: '#ffffff', rise, spread: 58, count: 14, alpha
  });
}

function stock(k, anger = 0.5, {ticker = true} = {}) {
  A.broadcastStock(k, {
    anger,
    partLabel: 'PART 4 · FINALE',
    ticker: ticker ? TICKER : '',
    tickerStart: 0
  });
}

// ---- Shots -----------------------------------------------------------------

// 0-4.8s: Submarine pressure open — boiler-room studio with broken mug, roses, cake, steam.
function shotOpenWide(k) {
  const z = push(k, 0, 4.8, 1.0, 1.08);
  k.cam({zoom: z, shake: 0.9}, () => {
    A.leoAtDesk(k, {
      emotion: 'nervous', motion: 'lean-mic', from: 0, vein: 0.90,
      mug: 'broken', roses: true, cake: true,
      bexEmotion: 'excited', bexMotion: 'big-wave', bexSign: 'FINAL SEGMENT — SMILE!'
    });
    place(k, 'prop.balloon-bunch', 1170, 520, {scale: 0.85});
    collarSteam(k, 640, 415, {alpha: 0.55, rise: 190});
  });
  A.pressureHud(k, 0.90);
  stock(k, 0.65);
}

// 4.8-10.5s: Tight pressure-cooker close-up of Leo forcing a polite smile.
function shotOpenClose(k) {
  const z = push(k, 4.8, 10.5, 1.0, 1.11);
  A.leoCloseUp(k, {
    vein: 0.91, emotion: 'warm', motion: 'idle', from: 4.8,
    steam: true, redTint: 0.35, zoom: z, shake: 1.4
  });
  A.pressureHud(k, 0.91);
  stock(k, 0.72);
}

// 10.5-16.0s: Bex cheers about the surprise cake; phone rings at 14.2s.
function shotCakeCue(k) {
  const ring = k.t >= 14.2;
  A.leoAtDesk(k, {
    emotion: ring ? 'nervous' : 'deadpan', motion: 'lean-mic', from: 10.5, vein: 0.92,
    mug: 'broken', roses: true, cake: true, phoneRing: ring,
    bexEmotion: 'excited', bexMotion: 'celebrate', bexFrom: 10.5,
    bexSign: ring ? 'LINE 1: DAVE!' : 'CAKE FROM A FAN!'
  });
  place(k, 'prop.balloon-bunch', 1170, 520, {scale: 0.85});
  collarSteam(k, 640, 415, {alpha: 0.6, rise: 210});
  A.pressureHud(k, 0.92);
  stock(k, 0.75);
}

// 16.0-25.2s: Split-screen with Dave from Sacramento wishing Happy 15th!
function shotDaveSplit1(k) {
  A.splitCall(k, {
    leoEmotion: 'warm', leoMotion: 'lean-mic', leoFrom: 16, vein: 0.92,
    callerId: 'dave', callerName: 'DAVE', callerCity: 'SACRAMENTO',
    callerEmotion: 'excited', callerMotion: 'big-wave', callerFrom: 16,
    callerSet: 'set.open-plan-office',
    callerExtra: () => {
      place(k, 'prop.balloon-bunch', 1185, 650, {scale: 0.75});
      place(k, 'prop.pass-lanyard', 755, 580, {scale: 0.7});
      if (k.t >= 20.8) asset('shot.confetti-rain').run(k, {start: 20.8, count: 36});
    }
  });
  A.pressureHud(k, 0.92, {x: 640, y: 112});
  stock(k, 0.74);
}

// 25.2-31.0s: Leo stares at the 15 YRS cake while Dave's PiP beams happily.
function shotDaveDesk(k) {
  A.leoAtDesk(k, {
    emotion: 'warm', motion: 'nod', from: 25.2, vein: 0.93,
    mug: 'broken', roses: true, cake: true,
    bexEmotion: 'excited', bexMotion: 'celebrate', bexSign: '15 YEARS!!'
  });
  collarSteam(k, 640, 415, {alpha: 0.65, rise: 230});
  A.callerBox(k, 'dave', 'DAVE', 'SACRAMENTO', {
    x: 930, y: 112, emotion: 'excited', motion: 'laugh', from: 25.2,
    setId: 'set.open-plan-office', propId: 'prop.iced-cake'
  });
  A.pressureHud(k, 0.93, {x: 1185, y: 418});
  stock(k, 0.78);
}

// 31.0-41.0s: Split-screen — Dave thinks his pitch-black monitor is a virus.
function shotDaveSplit2(k) {
  A.splitCall(k, {
    leoEmotion: 'concerned', leoMotion: 'think', leoFrom: 31, vein: 0.94,
    callerId: 'dave', callerName: 'DAVE', callerCity: 'SACRAMENTO',
    callerEmotion: 'nervous', callerMotion: 'shrug', callerFrom: 31,
    callerSet: 'set.open-plan-office',
    callerExtra: () => {
      place(k, 'prop.cartoon-laptop', 775, 675, {scale: 0.85});
    }
  });
  A.pressureHud(k, 0.94, {x: 640, y: 112});
  stock(k, 0.8);
}

// 41.0-51.5s: Tech Insert — Pitch-black monitor with POWER OFF switch + indoor sunglasses!
function shotDaveInsert(k) {
  const pulse = 0.5 + 0.5 * Math.sin(k.t * 8);
  const highlight = k.p(46.0, 47.0);
  A.techInsert(k, {
    title: "DAVE'S WORKSTATION · SACRAMENTO",
    subtitle: 'LIVE DIAGNOSTIC',
    bg: '#162436',
    drawContent: () => {
      // Desk surface
      k.rect(116, 445, 1048, 120, '#3a2d24');
      k.rect(116, 445, 1048, 10, '#5a4638');

      // Monitor stand + bezel
      k.rect(585, 395, 110, 56, '#2a3442', O);
      k.rr(515, 442, 250, 18, 6, '#394658', O);
      k.rr(365, 138, 550, 275, 16, '#222b36', {stroke: '#4e5f75', width: 5});
      // Pitch-black screen
      k.rr(388, 158, 504, 220, 8, '#07090d', {stroke: '#11161f', width: 3});
      k.text('NO SIGNAL (POWERED OFF)', 640, 274, {
        size: 22, font: 'Inter', weight: 800, fill: '#3f5066', quiet: true
      });

      // Power button bottom-right of bezel — blatantly OFF
      const btnX = 858, btnY = 396;
      k.circle(btnX, btnY, 13, '#3b151c', {stroke: '#ff3855', width: 3});
      k.line([[btnX, btnY - 7], [btnX, btnY + 1]], '#ff3855', 3);
      k.arc(btnX, btnY, 6, -45, 225, {stroke: '#ff3855', width: 2.5});

      // Callout badge pointing to POWER OFF
      k.line([[btnX + 16, btnY - 6], [965, 330]], '#ff3855', 4);
      k.rr(930, 275, 210, 62, 10, '#d91e36', {stroke: '#fff', width: 3});
      k.text('POWER: OFF', 1035, 314, {size: 22, font: 'Archivo Black', fill: '#fff', quiet: true});
      if (highlight > 0) {
        k.circle(btnX, btnY, 22 + pulse * 10, null, {stroke: '#ffd23f', width: 5, alpha: highlight});
      }

      // Giant pair of dark aviator sunglasses sitting right in front of the screen!
      k.layer({x: 640, y: 418, rot: -4}, () => {
        // Temples
        k.line([[-118, -14], [-152, -46]], '#1a1f28', 7);
        k.line([[118, -14], [152, -46]], '#1a1f28', 7);
        // Bridge + frame
        k.line([[-18, -16], [18, -16]], '#ffd23f', 6);
        k.rr(-122, -26, 106, 62, 22, '#05070a', {stroke: '#ffd23f', width: 5});
        k.rr(16, -26, 106, 62, 22, '#05070a', {stroke: '#ffd23f', width: 5});
        // Lens glare
        k.poly([[-104, -18], [-78, -18], [-98, 26], [-114, 26]], '#ffffff', {alpha: 0.16});
        k.poly([[34, -18], [60, -18], [40, 26], [24, 26]], '#ffffff', {alpha: 0.16});
      });

      // Callout badge for indoor sunglasses
      k.line([[518, 420], [340, 385]], '#ffd23f', 4);
      k.rr(142, 340, 212, 72, 10, '#101824', {stroke: '#ffd23f', width: 3});
      k.text('INDOOR SHADES', 248, 372, {size: 18, font: 'Archivo Black', fill: '#ffd23f', quiet: true});
      k.text('TINT: 100%', 248, 398, {size: 15, font: 'Inter', weight: 800, fill: '#fff', quiet: true});

      // Horseshoe magnet sitting menacingly on the left!
      if (k.t >= 46.2) {
        const mu = k.p(46.2, 46.8, 'back');
        k.layer({x: 245, y: 235, scale: mu, rot: Math.sin(k.t * 10) * 6}, () => {
          k.arc(0, 0, 42, 180, 360, {stroke: '#d91e36', width: 20});
          k.rect(-52, 0, 20, 28, '#cbd5e1', O);
          k.rect(32, 0, 20, 28, '#cbd5e1', O);
          k.text('MAGNET', 0, 56, {size: 16, font: 'Archivo Black', fill: '#ff5a7a', quiet: true});
        });
      }
    }
  });
  stock(k, 0.82);
}

// 51.5-60.0s: Peak vein 0.95 close-up with steam, redTint 0.7, brief aberration pulse!
function shotDaveVeinPeak(k) {
  const z = push(k, 51.5, 60.0, 1.0, 1.16);
  A.leoCloseUp(k, {
    vein: 0.95, emotion: k.t < 55.5 ? 'nervous' : 'warm', motion: 'idle', from: 51.5,
    steam: true, redTint: 0.7, zoom: z, shake: k.t < 56 ? 3.2 : 1.4
  });
  A.pressureHud(k, 0.95);
  stock(k, 0.9);
  if (k.on(53.0, 55.2)) k.aberration(5);
}

// 60.0-64.0s: Dave rejoices; Line 1 flashes red for Caller #8 at 62.5s!
function shotDaveHappy(k) {
  const ring = k.t >= 62.5;
  A.leoAtDesk(k, {
    emotion: 'warm', motion: 'lean-mic', from: 60.0, vein: 0.94,
    mug: 'broken', roses: true, cake: true, phoneRing: ring,
    bexEmotion: 'excited', bexMotion: 'big-wave', bexSign: ring ? 'VIP ATTORNEY ON 1!' : 'GREAT ADVICE!'
  });
  A.callerBox(k, 'dave', 'DAVE', 'SACRAMENTO', {
    x: 930, y: 112, emotion: 'excited', motion: 'celebrate', from: 60.0,
    setId: 'set.open-plan-office'
  });
  A.pressureHud(k, 0.94, {x: 1185, y: 418});
  stock(k, 0.8);
}

// 64.0-73.5s: Caller #8 (THE CLIMAX) — Mr. Vellum, Esq. on split-screen!
function shotVellumSplit(k) {
  A.splitCall(k, {
    leoEmotion: 'nervous', leoMotion: 'nervous', leoFrom: 64, vein: 0.98,
    callerId: 'vellum', callerName: 'MR. VELLUM, ESQ.', callerCity: 'FAMILY LAW',
    callerEmotion: 'warm', callerMotion: 'present', callerFrom: 64,
    callerSet: 'set.velvet-talk-show-set',
    callerExtra: () => {
      A.divorceDoc(k, 1140, 445, {
        scale: 0.52, rot: 7, stamp: 'SEIZED',
        items: ['HOUSE: BRENDA', 'CAR: BRENDA', 'STUDIO: BRENDA']
      });
      place(k, 'prop.stamped-form', 765, 650, {scale: 0.8});
    }
  });
  A.pressureHud(k, 0.98, {x: 640, y: 112});
  stock(k, 0.92);
}

// 73.5-82.5s: Tech Insert — Vellum's email draft with GIANT blinking paperclip icon!
function shotVellumInsert(k) {
  const blink = Math.sin(k.t * 10) > 0;
  const pulse = 0.5 + 0.5 * Math.sin(k.t * 7);
  A.techInsert(k, {
    title: 'VELLUM & ASSOCIATES · NEW EMAIL',
    subtitle: 'ATTACH COURT ORDER',
    bg: '#f4f7fb',
    drawContent: () => {
      // Email header fields
      k.rect(140, 128, 1000, 46, '#e6edf5', {stroke: '#b9c9dc', width: 2});
      k.text('TO:  county-sheriff@seizure-enforcement.gov', 162, 158, {
        size: 19, font: 'Inter', weight: 800, fill: '#1b2229', align: 'left', quiet: true
      });
      k.rect(140, 182, 1000, 48, '#fff0f2', {stroke: '#d91e36', width: 3});
      k.text('SUBJECT:  RE: SEIZURE OF STUDIO DESK & MIC', 162, 214, {
        size: 21, font: 'Archivo Black', fill: '#b81d38', align: 'left', quiet: true
      });

      // Email body box
      k.rr(140, 242, 650, 200, 10, '#ffffff', {stroke: '#cbd5e1', width: 2.5});
      k.text('Dear Deputies,', 166, 282, {size: 20, font: 'Inter', weight: 700, fill: '#1b2229', align: 'left', quiet: true});
      k.text('Please repossess Leo Lafenetre’s broadcast', 166, 318, {size: 20, font: 'Inter', weight: 700, fill: '#1b2229', align: 'left', quiet: true});
      k.text('desk, laptop, and microphone immediately.', 166, 350, {size: 20, font: 'Inter', weight: 700, fill: '#1b2229', align: 'left', quiet: true});
      k.text('Happy 15th! — Mr. Vellum, Esq.', 166, 396, {size: 19, font: 'Inter', weight: 800, fill: '#475569', align: 'left', quiet: true});

      // Attachment preview chip
      k.rr(140, 456, 480, 56, 10, '#ffe4e8', {stroke: '#d91e36', width: 3});
      k.text('PDF:  SEIZURE_DESK_AND_MIC.pdf (14 KB)', 166, 492, {
        size: 19, font: 'Inter', weight: 800, fill: '#b81d38', align: 'left', quiet: true
      });

      // GIANT BLINKING PAPERCLIP ICON on right
      const cx = 965, cy = 365;
      k.circle(cx, cy, 104 + pulse * 14, blink ? '#ffd23f44' : '#ff244233', {
        stroke: blink ? '#ffd23f' : '#d91e36', width: 6
      });
      k.circle(cx, cy, 82, '#162230', {stroke: '#ffd23f', width: 5});
      // Drawn paperclip glyph
      k.layer({x: cx, y: cy, rot: -32}, () => {
        k.line([[-18, 42], [-18, -32]], '#ffffff', 10);
        k.arc(0, -32, 18, 180, 360, {stroke: '#ffffff', width: 10});
        k.line([[18, -32], [18, 28]], '#ffffff', 10);
        k.arc(6, 28, 12, 0, 180, {stroke: '#ffffff', width: 10});
        k.line([[-6, 28], [-6, -20]], '#ffffff', 10);
      });
      k.rr(860, 476, 210, 42, 8, blink ? '#d91e36' : '#162230', {stroke: '#ffd23f', width: 3});
      k.text('ATTACH FILE', 965, 504, {size: 19, font: 'Archivo Black', fill: '#fff', quiet: true});
    }
  });
  stock(k, 0.94);
}

// 82.5-86.0s: CRITICAL MASS 1.00 — Vein sparks and erupts on extreme close-up!
function shotCriticalMass(k) {
  const z = push(k, 82.5, 86.0, 1.12, 1.32);
  A.leoCloseUp(k, {
    vein: 1.0, emotion: 'nervous', motion: 'nervous', from: 82.5,
    steam: true, redTint: 0.85, zoom: z, shake: 4.5
  });
  asset('shot.spark-shower').run(k, {
    start: 83.0, x: 700, y: 245, rate: 3.5, dur: 3.5, color: '#ffd23f', power: 440
  });
  A.pressureHud(k, 1.0);
  stock(k, 1.0);
}

// 86.0-88.2s: Thought-bubble launch into Leo's internal meltdown!
function shotThoughtLaunch(k) {
  const z = push(k, 86.0, 88.2, 1.0, 1.25);
  k.cam({zoom: z, shake: 2.5}, () => {
    A.leoAtDesk(k, {
      emotion: 'deadpan', motion: 'idle', from: 86.0, vein: 1.0,
      mug: 'broken', roses: true, cake: true,
      bexEmotion: 'concerned', bexMotion: 'think', bexSign: 'LEO... BREATHE!'
    });
    collarSteam(k, 640, 415, {alpha: 0.75, rise: 240});
    asset('shot.thought-bubble').run(k, {
      start: 86.0, end: 88.5, x: 920, y: 215, from: [675, 295], text: '',
      inner: () => {
        k.rect(-230, -150, 460, 300, '#7a0c1c');
        k.star(0, 0, 115, '#ff6a2a', {points: 11, inner: 0.55, rot: k.t * 90});
        k.star(0, 0, 72, '#ffd23f', {points: 9, inner: 0.5, rot: -k.t * 120});
        k.text('CRITICAL', 0, 14, {size: 38, font: 'Archivo Black', fill: '#fff', stroke: INK, width: 6, quiet: true});
      }
    });
  });
  A.pressureHud(k, 1.0);
  stock(k, 1.0);
}

// 88.2-98.5s: THE SHOWSTOPPER — Full-screen internal meltdown (stage3d + vertigo + speed-lines + popup-storm + cartoon-boom)!
function shotMeltdown(k) {
  const u = k.p(88.2, 96.0, 'inOut');
  const vert = k.vertigo(u, {subject: 1000, from: 1000, to: 420});
  const roll = Math.sin(k.t * 4.5) * 3.8 * u;
  const shake = 2.5 + 5.5 * u;

  k.stage3d({...vert, x: 640, y: 360, roll, shake, aperture: 18}, [
    // Oversized background plane at z=1850 so vertigo dolly-zoom never reveals edges
    {
      z: 1850,
      draw: () => {
        k.rect(-1800, -1100, 4880, 2920, '#1e0409');
        k.layer({x: 640, y: 360, scale: 3.4}, () => {
          place(k, 'set.confession-spotlight', 0, 360);
        });
        // Spinning crimson rage rays
        k.layer({x: 640, y: 360, rot: k.t * 28}, () => {
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            k.poly([
              [0, 0],
              [Math.cos(a) * 2400, Math.sin(a) * 2400],
              [Math.cos(a + 0.16) * 2400, Math.sin(a + 0.16) * 2400]
            ], '#d91636', {alpha: 0.28});
          }
        });
        // Orbiting giant divorce decrees in the background
        for (let i = 0; i < 4; i++) {
          const ang = k.t * 0.9 + i * 1.57;
          A.divorceDoc(k, 640 + Math.cos(ang) * 760, 360 + Math.sin(ang) * 380, {
            scale: 1.25, rot: ang * 40, stamp: 'TAKEN',
            items: ['HOUSE: GONE', 'CAR: GONE', 'DESK: GONE']
          });
        }
      }
    },
    // Subject plane at z=1000: Leo & massive critical forehead vein
    {
      z: 1000,
      draw: () => {
        k.actor('leo', 640, 1080, 2.25, {
          emotion: 'nervous', motion: 'flail', from: 88.2, gaze: 'camera', shadow: false, feet: false
        });
        A.foreheadVein(k, 640 + 48, 1080 - 360 * 2.25, 1.0, {scale: 2.35});
        asset('shot.smoke-plume').run(k, {
          start: 88.0, x: 515, y: 330, color: '#ffe4e8', rise: 420, spread: 140, count: 22, alpha: 0.72
        });
        asset('shot.smoke-plume').run(k, {
          start: 88.0, x: 765, y: 330, color: '#ffe4e8', rise: 420, spread: 140, count: 22, alpha: 0.72
        });
        asset('shot.spark-shower').run(k, {
          start: 88.5, x: 688, y: 265, rate: 3.2, dur: 9.5, color: '#ffd23f', power: 580
        });
      }
    },
    // Foreground parallax props at z=680
    {
      z: 680,
      draw: () => {
        const fly = k.t - 88.2;
        k.layer({x: 210 + Math.sin(fly * 2.4) * 55, y: 520 + Math.cos(fly * 3.1) * 35, rot: -14 + fly * 12}, () => {
          place(k, 'prop.iced-cake', 0, 0, {scale: 1.1});
        });
        k.layer({x: 1060 + Math.cos(fly * 2.1) * 55, y: 500 + Math.sin(fly * 2.8) * 35, rot: 16 - fly * 14}, () => {
          place(k, 'prop.stamped-form', 0, 0, {scale: 1.15});
        });
      }
    }
  ]);

  // Speed lines + Popup storm (ramps up right before KABOOM so Leo's 3D vertigo meltdown is clearly visible!) + Cartoon boom!
  asset('shot.speed-lines').run(k, {
    start: 88.2, end: 98.5, x: 640, y: 340, mode: 'radial', color: '#ff3855', count: 85
  });
  if (k.t >= 92.8) {
    asset('shot.popup-storm').run(k, {
      start: 92.8, count: 6, title: 'LEO_BRAIN.EXE', button: 'SMILE',
      messages: ['HAPPY 15TH!', 'POWER BUTTON IS OFF', 'ATTACH SEIZURE.PDF', 'STAY POLITE ON AIR'],
      seed: 7
    });
  }
  if (k.t >= 96.0) {
    asset('shot.cartoon-boom').run(k, {
      start: 96.0, x: 640, y: 340, size: 1.15, word: 'KABOOM!',
      bits: ['#ff2442', '#ffd23f', '#ffffff', '#1b2229']
    });
  }

  // Crimson rage grade + brief aberration on the boom peak
  k.rect(0, 0, 1280, 720, '#b80018', {alpha: 0.24});
  k.grade('horror', 0.4);
  A.pressureHud(k, 1.0);
  if (k.on(96.0, 97.5)) k.aberration(7);
}

// 98.5-102.0s: SUDDEN DEAD-CALM SNAP — Leo inhales serenely like a saint.
function shotSaintlySnap(k) {
  const z = push(k, 98.5, 102.0, 1.05, 1.0);
  A.leoCloseUp(k, {
    vein: 0.10, emotion: 'warm', motion: 'nod', from: 98.5,
    steam: false, redTint: 0, zoom: z, shake: 0
  });
  k.godrays(640, -60, {color: '#fff3c4', alpha: 0.38, count: 10, spread: 1.7});
  k.grade('golden', 0.38);
  A.pressureHud(k, 0.08);
  stock(k, 0.0, {ticker: false});
}

// 102.0-114.0s: Polite punchline to Mr. Vellum, Esq.
function shotVellumSignoff(k) {
  if (k.t < 108.5) {
    A.splitCall(k, {
      leoEmotion: 'warm', leoMotion: 'warm', leoFrom: 102, vein: 0.12,
      callerId: 'vellum', callerName: 'MR. VELLUM, ESQ.', callerCity: 'FAMILY LAW',
      callerEmotion: 'excited', callerMotion: 'celebrate', callerFrom: 102,
      callerSet: 'set.velvet-talk-show-set'
    });
    k.grade('golden', 0.16);
    A.pressureHud(k, 0.10, {x: 640, y: 112});
    stock(k, 0.05);
  } else {
    A.leoAtDesk(k, {
      emotion: 'warm', motion: 'nod', from: 108.5, vein: 0.12,
      mug: 'broken', roses: true, cake: true,
      bexEmotion: 'warm', bexMotion: 'celebrate', bexSign: 'PURE CLASS!'
    });
    k.grade('golden', 0.2);
    A.pressureHud(k, 0.10);
    stock(k, 0.05);
  }
}

// 114.0-126.0s: Studio Mover calmly carries away Leo's desk/laptop while Leo signs off from an upturned wooden crate!
function shotMoverRepo(k) {
  const walkIn = k.p(114.0, 117.5, 'inOut');
  const haulOut = k.p(118.2, 122.8, 'inOut');
  const deskShift = haulOut * 1180;
  const moverX = k.t < 118.2 ? mix(-120, 420, walkIn) : mix(420, 1480, haulOut);

  A.studioBg(k, {
    air: true, banner: true,
    bexEmotion: 'warm', bexMotion: 'celebrate', bexFrom: 114,
    bexSign: 'GREAT SHOW LEO!'
  });
  place(k, 'prop.balloon-bunch', 1175, 525, {scale: 0.85});

  // Leo calmly waving behind his upturned wooden crate
  k.actor('leo', 640, 695, 1.12, {
    emotion: 'warm', motion: k.t >= 118.8 ? 'wave' : 'warm', from: 118.8,
    gaze: 'camera', shadow: false, feet: false
  });
  A.foreheadVein(k, 640 + 20 * 1.12, 695 - 360 * 1.12, 0.14, {scale: 0.72 * 1.12});

  // Upturned wooden crate replacing Leo's desk (always visible once desk moves)
  place(k, 'prop.wooden-crate', 640, 698, {scale: 1.45});
  if (haulOut > 0.05) {
    place(k, 'prop.iced-cake', 715, 578, {scale: 0.85});
    k.rr(662, 496, 106, 22, 6, '#fff4dc', {stroke: '#d93654', width: 2.5});
    k.text('15 YRS!', 715, 512, {size: 13, font: 'Archivo Black', fill: '#d93654', quiet: true});
  }

  // The broadcast desk + laptop + mic sliding away as the Mover carries them off!
  if (haulOut < 0.99) {
    k.layer({x: deskShift, y: haulOut > 0 ? -18 * Math.sin(haulOut * Math.PI) : 0}, () => {
      A.broadcastDesk(k, {
        mug: 'broken', papers: true, laptop: true, mic: true,
        cake: haulOut <= 0.05, roses: true
      });
    });
  }

  // Studio Mover (character.big-dougie) walking in and hauling the desk offscreen
  k.actor('mover', moverX, 715, 1.18, {
    emotion: 'warm', motion: k.t < 118.2 ? 'walk' : 'carry', from: 114,
    gaze: 'right', shadow: true, feet: true
  });

  k.grade('golden', 0.24);
  stock(k, 0.05);
}

// 126.0-140.0s: Credits over empty studio with Leo on the upturned crate & gentle confetti.
function shotCredits(k) {
  const z = push(k, 126.0, 140.0, 1.0, 1.06);
  k.cam({zoom: z}, () => {
    A.studioBg(k, {
      air: true, banner: true,
      bexEmotion: 'warm', bexMotion: 'big-wave', bexFrom: 126,
      bexSign: 'SEE YOU NEXT WEEK!'
    });
    place(k, 'prop.balloon-bunch', 1175, 525, {scale: 0.85});
    k.actor('leo', 640, 695, 1.12, {
      emotion: 'warm', motion: 'sit-watch', from: 126,
      gaze: 'camera', shadow: false, feet: false
    });
    place(k, 'prop.wooden-crate', 640, 698, {scale: 1.45});
    place(k, 'prop.iced-cake', 715, 578, {scale: 0.85});
    asset('shot.confetti-rain').run(k, {start: 126.0, count: 42});
  });
  k.grade('golden', 0.28);
  A.broadcastStock(k, {anger: 0.0});
  asset('shot.card-credits').run(k, {
    start: 126.0,
    hold: 3.5,
    y: 625,
    rows: [
      'THE TECH GUY: HAPPY ANNIVERSARY',
      'Starring Leo Lafenetre',
      'With Bex, Dave & Mr. Vellum, Esq.',
      'A RizzTV Original'
    ]
  });
}

// 140.0-150.0s: Post-credits tag — Phone rings one last time ("is my laptop supposed to be on fire?"),
// Leo stares silently, vein pulsing softly, gently clicks the console off -> shot.end-iris closes to black!
function postCreditsScene(k) {
  const clickedOff = k.t >= 144.8;
  const veinLv = clickedOff ? 0.62 : mix(0.32, 0.58, k.p(140.5, 144.8));
  A.leoCloseUp(k, {
    vein: veinLv, emotion: 'deadpan', motion: 'idle', from: 140,
    steam: false, redTint: 0.08, zoom: push(k, 140.0, 146.5, 1.0, 1.09), shake: 0
  });
  // Small glowing call console button at bottom-left corner that Leo clicks OFF at 144.8s
  const blink = !clickedOff && Math.sin(k.t * 14) > 0;
  k.layer({x: 112, y: 540}, () => {
    k.rr(-62, -32, 124, 64, 10, '#182230', {stroke: '#4e5f75', width: 3});
    k.rr(-44, -18, 88, 36, 6, clickedOff ? '#2b3440' : (blink ? '#ff3855' : '#991b2e'), {stroke: INK, width: 2.5});
    k.text(clickedOff ? 'OFF AIR' : 'LINE 1', 0, 7, {
      size: 16, font: 'Archivo Black', fill: clickedOff ? '#7a8a9e' : '#ffffff', quiet: true
    });
  });
  A.broadcastStock(k, {anger: 0.25});
}

function shotPostCredits(k) {
  if (k.t < 145.5) {
    postCreditsScene(k);
    return;
  }
  asset('shot.end-iris').run(k, {
    start: 145.5,
    close: 1.4,
    x: 640,
    y: 300,
    title: 'THE END',
    sub: 'Happy 15th Anniversary, Leo.',
    scene: postCreditsScene
  });
}

const SHOTS = [
  [0, shotOpenWide],
  [4.8, shotOpenClose],
  [10.5, shotCakeCue],
  [16.0, shotDaveSplit1],
  [25.2, shotDaveDesk],
  [31.0, shotDaveSplit2],
  [41.0, shotDaveInsert],
  [51.5, shotDaveVeinPeak],
  [60.0, shotDaveHappy],
  [64.0, shotVellumSplit],
  [73.5, shotVellumInsert],
  [82.5, shotCriticalMass],
  [86.0, shotThoughtLaunch],
  [88.2, shotMeltdown],
  [98.5, shotSaintlySnap],
  [102.0, shotVellumSignoff],
  [114.0, shotMoverRepo],
  [126.0, shotCredits],
  [140.0, shotPostCredits]
];

export default defineFilm({
  id: 'happy-anniversary-p4',
  title: 'THE TECH GUY: HAPPY ANNIVERSARY — Part 4',
  tagline: 'Click the paperclip icon, Counselor. Thank you for calling.',
  seconds: 150,
  cast: {
    leo: A.CAST.leo,
    bex: A.CAST.bex,
    dave: A.CAST.dave,
    vellum: A.CAST.vellum,
    mover: A.CAST.mover
  },
  lines: LINES,
  draw(k) {
    k.captionStyle = {y: 650, size: 30, bg: '#0c141fe8', fill: '#fff8ec', accent: '#ffd23f'};
    let shot = SHOTS[0][1];
    for (const [at, fn] of SHOTS) if (k.t >= at) shot = fn;
    shot(k);
  },
  sound(s) {
    const m = (id, from, to, gain = 0.45) => s.music(asset('music.' + id).tune, {from, to, gain});
    const cue = (id, at, opts = {}) => asset('sound.' + id).cue(s, at, opts);

    // Continuous studio room tone bed from 0-150s so every second stays well above -45 dB
    s.bed('amb_studio_room', 0, 150, 0.28);

    // Act 1: Submarine pressure
    m('horror-pulse', 0, 16.0, 0.44);
    cue('phone-interrupt', 14.2, {gain: 0.65});

    // Act 2: Dave from Sacramento
    m('jingle-slick-tech', 16.0, 41.0, 0.36);
    m('panic-strings', 41.0, 51.5, 0.44);
    m('horror-pulse', 51.5, 60.0, 0.46);
    cue('alarm-red-alert', 52.6, {gain: 0.35, length: 2.2});
    m('jingle-slick-tech', 60.0, 64.0, 0.36);
    cue('crowd-ovation', 60.8, {gain: 0.36});
    cue('phone-interrupt', 62.5, {gain: 0.65});

    // Act 3: Mr. Vellum, Esq. & Showstopper Meltdown
    m('lawyer-drums', 64.0, 84.0, 0.46);
    m('panic-strings', 84.0, 88.2, 0.46);
    cue('suspense-build', 84.5, {gain: 0.58});
    m('epic-battle', 88.2, 98.5, 0.54);
    cue('explosion-thud', 96.0, {gain: 0.78});
    cue('record-scratch-stop', 98.5, {gain: 0.72});

    // Saintly calm response & Repo Finale + Credits
    m('warm-resolution', 102.0, 138.5, 0.44);
    m('curtain-button', 138.5, 140.0, 0.5);

    // Post-credits tag
    cue('phone-interrupt', 140.2, {gain: 0.65});
    cue('rimshot-button', 144.8, {gain: 0.58});
  }
});
