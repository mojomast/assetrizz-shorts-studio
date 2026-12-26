// PIGEON CITY HALL (tiny-mayor-big-pigeon):
// A 4-inch-tall mayor tries to pass a $400 park budget while an enormous,
// politically savvy pigeon filibusters the town hall meeting.
import {defineFilm, clamp, mix, rnd, ease} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';

const INK = '#1a202c';
const PAPER = '#f6eed9';
const GOLD = '#d4a23a';
const CRIMSON = '#b83227';
const NAVY = '#182436';

const person = id => {
  const a = asset(id);
  return {name: a.name, rig: a.rig};
};

// ---- custom art: Barnaby the enormous politically savvy pigeon -------------
function pigeon(k, x, y, s = 1, {
  flip = false,
  open = 0,
  bob = 0,
  flap = 0,
  glasses = true,
  tie = true,
  brow = 0,
  blink = false
} = {}) {
  k.layer({x, y, sx: (flip ? -1 : 1) * s, sy: s}, () => {
    // Feet (origin = bottom centre)
    for (const fx of [-42, 34]) {
      k.line([[fx, -78], [fx - 4, -8]], '#cf5f52', 12);
      k.line([[fx - 4, -8], [fx - 34, 2]], '#cf5f52', 9);
      k.line([[fx - 4, -8], [fx + 30, 4]], '#cf5f52', 9);
      k.line([[fx - 4, -8], [fx + 8, 8]], '#cf5f52', 9);
    }
    // Tail feathers
    k.poly([[-110, -140], [-250, -68], [-235, -36], [-95, -90]], '#414c5a', {stroke: INK, width: 5});
    k.poly([[-110, -125], [-235, -42], [-210, -16], [-85, -80]], '#2d3642', {stroke: INK, width: 4});
    // Back wing (when flapping)
    if (flap > 0.05) {
      k.layer({x: -10, y: -230, rot: -35 - flap * 45}, () => {
        k.poly([[0, 0], [-210, -180], [-260, -80], [-190, 10], [-40, 40]], '#637384', {stroke: INK, width: 5});
      });
    }
    // Plump pigeon body
    k.ellipse(-18, -195, 146, 118, k.rad(-50, -240, 210, '#a8b7c6', '#697a8c'), {stroke: INK, width: 6});
    // Front wing with classic double dark wing-bars
    k.layer({x: -24, y: -210, rot: flap * 58}, () => {
      k.ellipse(-28, 12, 112, 68, '#8fa0b2', {stroke: INK, width: 5, rot: -12});
      k.line([[-110, -6], [-18, -28]], '#2d3642', 12);
      k.line([[-98, 22], [-4, -2]], '#2d3642', 11);
      // Primary wingtips
      k.poly([[-130, 10], [-175, 48], [-120, 46], [-78, 28]], '#3b4554', {stroke: INK, width: 4});
    });
    // Neck + iridescent emerald/violet sheen
    const bx = bob * 18, by = Math.abs(bob) * -8;
    k.poly([[18, -245], [88, -250], [116 + bx * 0.5, -390 + by], [28 + bx * 0.5, -390 + by]], '#7b8c9e', {stroke: INK, width: 5});
    k.ellipse(66 + bx * 0.3, -325 + by * 0.5, 46, 26, '#2fa87c', {alpha: 0.85});
    k.ellipse(68 + bx * 0.35, -352 + by * 0.6, 42, 20, '#8d4db8', {alpha: 0.82});
    // Power tie with gold clip
    if (tie) {
      k.poly([[62, -280], [92, -280], [108, -142], [77, -108], [46, -142]], CRIMSON, {stroke: INK, width: 4});
      k.poly([[62, -280], [92, -280], [86, -258], [68, -258]], '#8c1f18', {stroke: INK, width: 3});
      k.rect(58, -195, 38, 8, GOLD, {stroke: INK, width: 2});
    }
    // Head
    const hx = 74 + bx, hy = -426 + by;
    k.circle(hx, hy, 56, '#8496a8', {stroke: INK, width: 5});
    // Beak (upper + animated lower)
    const jaw = clamp(open) * 28;
    k.poly([[hx + 44, hy - 8], [hx + 112, hy + 8 - jaw * 0.35], [hx + 44, hy + 14]], '#505a66', {stroke: INK, width: 4});
    k.poly([[hx + 42, hy + 12], [hx + 102, hy + 16 + jaw], [hx + 38, hy + 26 + jaw * 0.5]], '#3c444f', {stroke: INK, width: 4});
    // White cere above beak
    k.ellipse(hx + 52, hy - 6, 14, 9, '#f2efe6', {stroke: INK, width: 3});
    // Expressive amber-gold eye
    if (blink) {
      k.line([[hx + 4, hy - 10], [hx + 32, hy - 10]], INK, 5);
    } else {
      k.circle(hx + 18, hy - 12, 16, '#f2b22e', {stroke: INK, width: 4});
      k.circle(hx + 21, hy - 12, 7, INK);
      k.circle(hx + 24, hy - 16, 3, '#ffffff');
    }
    // Stern parliamentary brow
    if (brow > 0.05) {
      k.line([[hx - 2, hy - 30 + brow * 8], [hx + 36, hy - 22 + brow * 10]], '#414c5a', 6);
    }
    // Tiny brass reading spectacles
    if (glasses) {
      k.circle(hx + 26, hy - 6, 19, '#ffffff33', {stroke: GOLD, width: 4});
      k.line([[hx - 14, hy - 14], [hx + 7, hy - 8]], GOLD, 4);
      k.line([[hx + 45, hy - 6], [hx + 54, hy - 4]], GOLD, 4);
    }
  });
}

// Tiny wooden gavel held or slammed by Mayor Matthew
function miniGavel(k, x, y, s = 1, swing = 0) {
  k.layer({x, y, scale: s, rot: mix(-35, 22, clamp(swing))}, () => {
    k.rect(-5, -56, 10, 60, '#7c4824', {stroke: INK, width: 2.5});
    k.rr(-24, -72, 48, 22, 5, '#593115', {stroke: INK, width: 3});
    k.rect(-18, -72, 6, 22, GOLD);
    k.rect(12, -72, 6, 22, GOLD);
  });
}

// Municipal rubber stamp (custom prop for the Midnight Cloture landing)
function rubberStamp(k, x, y, s = 1) {
  k.layer({x, y, scale: s}, () => {
    k.ellipse(0, -82, 26, 22, '#6e3d1e', {stroke: INK, width: 3});
    k.rect(-11, -66, 22, 34, '#8a5028', {stroke: INK, width: 3});
    k.rr(-56, -34, 112, 22, 5, '#593115', {stroke: INK, width: 3});
    k.rect(-50, -12, 100, 12, CRIMSON, {stroke: INK, width: 2.5});
  });
}

// Municipal podium / mahogany council bench front
function councilBench(k, x, y, w, h, label) {
  k.rr(x, y, w, h, 8, '#5a331c', {stroke: INK, width: 5});
  k.rr(x + 14, y + 14, w - 28, h - 28, 4, '#6e4023', {stroke: '#3a1f0e', width: 3});
  k.rect(x - 10, y - 10, w + 20, 18, '#7a4929', {stroke: INK, width: 4});
  if (label) {
    const bw = Math.min(w - 50, Math.max(200, label.length * 16 + 40));
    k.rr(x + w / 2 - bw / 2, y + 26, bw, 40, 6, GOLD, {stroke: INK, width: 3});
    k.text(label, x + w / 2, y + 54, {size: 23, font: 'Anton', weight: 400, fill: INK, max: bw - 16, quiet: true});
  }
}

// Floating feathers for chaos beats
function feathers(k, n, seed, drift = 0) {
  for (let i = 0; i < n; i++) {
    const x = ((rnd(i, seed) * 1500 + drift * (40 + rnd(i, seed + 3) * 80)) % 1500) - 110;
    const y = ((rnd(i, seed + 1) * 800 + drift * (25 + rnd(i, seed + 4) * 55)) % 800) - 40;
    k.layer({x, y, rot: rnd(i, seed + 2) * 360 + drift * 40}, () => {
      k.ellipse(0, 0, 22, 7, i % 3 === 0 ? '#a8b7c6' : '#dfe6ed', {stroke: '#414c5a', width: 2});
      k.line([[-22, 0], [26, 0]], '#414c5a', 1.5);
    });
  }
}

// ---- shared look & disclosure ----------------------------------------------
const push = (k, from, to, a, b) => mix(a, b, k.p(from, to, 'linear'));
const wall = (k, id, {zoom = 1, x = 640, y = 360, rot = 0, ...opts} = {}) =>
  k.cam({x, y, zoom, rot}, () => place(k, id, 640, 720, opts));

function civicLook(k, {bars = 2.05, vig = 0.48, grade = 'golden', amount = 0.35} = {}) {
  if (grade && amount > 0) k.grade(grade, amount);
  if (vig) k.vignette(vig);
  k.grain(0.11);
  if (bars) k.letterbox(bars);
}

// Persistent FICTION · SYNTHETIC disclosure chip on story frames (top-right, clear of RizzTV bug)
function disclosure(k) {
  k.rr(1062, 14, 198, 28, 6, '#0d1522cc', {stroke: GOLD, width: 1.5});
  k.text('FICTION · SYNTHETIC', 1161, 33, {
    size: 14,
    weight: 800,
    fill: PAPER,
    tracking: 1.2,
    small: true,
    quiet: true
  });
}

// Helper: is Barnaby speaking right now?
const PIGEON_SPEAKS = [
  [22.5, 26.0], [39.1, 41.9], [47.0, 50.6], [62.9, 66.3], [96.0, 99.8], [125.2, 128.4]
];
const pigeonTalk = t => PIGEON_SPEAKS.some(([a, b]) => t >= a && t < b) ? 0.35 + 0.55 * Math.abs(Math.sin(t * 14)) : 0;

// ---- shots -----------------------------------------------------------------

// 1. Cold open (0 - 5s): Sunny Pebbleton Park, 4-inch Mayor Matthew on a coffee mug
function coldOpen(k) {
  const z = push(k, 0, 5, 1.02, 1.12);
  k.cam({zoom: z, y: 360}, () => {
    place(k, 'set.city-park', 640, 720);
    // Deputy Mayor Kyle (normal height) beside a whiteboard
    place(k, 'prop.sync-whiteboard', 960, 545, {
      scale: 0.85,
      title: 'PARK BUDGET',
      items: [['$400 TOTAL', false], ['3 NEW BENCHES', false], ['0 LOOSE CRUMBS', false]]
    });
    k.actor('k', 760, 670, 0.95, {motion: 'present', emotion: 'warm'});
    place(k, 'creature.bow-tie', 760, 670, {scale: 0.95});
    // Giant table + coffee mug pedestal for 4-inch Mayor Matthew
    place(k, 'prop.wooden-stool', 360, 700, {scale: 1.05});
    place(k, 'prop.cream-mug', 360, 540, {scale: 0.95, color: '#f2e8cf'});
    // 4-inch Mayor Matthew standing proudly on top of the mug
    k.actor('m', 360, 446, 0.34, {motion: 'present', emotion: 'confident'});
    place(k, 'creature.top-hat', 360, 446, {scale: 0.34});
    miniGavel(k, 412, 392, 0.55, k.on(2.8, 3.2) ? 1 : 0);
  });
  civicLook(k, {grade: 'golden', amount: 0.25, vig: 0.35});
  k.nameCard('MAYOR MATTHEW', '4 inches tall · 100% mandate', 0.8, 4.4, {x: 70, y: 150, color: GOLD});
}

// 2. The shadow falls (5 - 9.5s): City Hall steps quake as a colossal pigeon arrives
function shadowFalls(k) {
  const shadowGrow = k.p(5.2, 8.8, 'inOut');
  asset('shot.stomp-quake').run(k, {
    hits: [5.8, 6.9, 8.0],
    amp: 18,
    floor: 640,
    scene: k2 => {
      wall(k2, 'set.marble-column-hall', {zoom: 1.08});
      // Giant ominous pigeon shadow creeping across the marble floor
      k2.ellipse(mix(1280, 620, shadowGrow), 590, mix(180, 640, shadowGrow), 120, '#0a1018', {alpha: 0.52});
      // Tiny Mayor Matthew on Kyle's clipboard
      k2.actor('k', 420, 660, 0.95, {motion: 'surprised', emotion: 'excited'});
      place(k2, 'creature.bow-tie', 420, 660, {scale: 0.95});
      place(k2, 'prop.clipboard', 530, 500, {scale: 0.95, rot: -8});
      k2.actor('m', 530, 466, 0.32, {motion: 'hands-up', emotion: 'nervous'});
      place(k2, 'creature.top-hat', 530, 466, {scale: 0.32});
      // A single enormous wingtip & foot stepping into the right side of frame
      pigeon(k2, mix(1420, 1080, k2.p(6.8, 8.6, 'expoOut')), 740, 1.35, {flip: true, flap: 0.25, brow: 0.6});
    }
  });
  civicLook(k, {grade: 'tealOrange', amount: 0.35, vig: 0.6});
}

// 3. Prestige Title Sequence (9.5 - 15.5s)
function titleSeq(k) {
  k.cam({zoom: push(k, 9.5, 15.5, 1.0, 1.1)}, () => {
    place(k, 'set.marble-column-hall', 640, 720);
    // Silhouette of tiny mayor facing giant pigeon in the hall
    k.layer({alpha: 0.35}, () => {
      pigeon(k, 920, 690, 1.15, {flip: true, brow: 0.3});
      k.actor('m', 340, 640, 0.32, {motion: 'point', emotion: 'confident'});
    });
  });
  k.godrays(640, 60, {color: '#ffe5a3', alpha: 0.28, count: 9});
  asset('shot.prestige-title').run(k, {
    start: 9.5,
    end: 15.5,
    top: 'PIGEON',
    word: 'CITY HALL',
    sub: 'A 4-Inch Mayor. A 9-Foot Filibuster.',
    dim: 0.6,
    gold: GOLD
  });
  civicLook(k, {bars: 2.39, vig: 0.5, amount: 0.2});
}

// 4. Inside the Chamber (15.5 - 22.0s): 3D multiplane crane into Pebbleton Town Hall
function chamberWide(k) {
  const u = k.p(15.5, 18.8, 'inOut');
  k.stage3d({x: 640, y: mix(200, 360, u), z: mix(-40, 70, u), lens: 1000, aperture: 10, focus: 1000}, [
    {
      z: 1300,
      draw: () => k.layer({x: 640, y: 360, scale: 1.45}, () => k.layer({x: -640, y: -360}, () => place(k, 'set.courtroom', 640, 720)))
    },
    {
      z: 1000,
      draw: () => {
        // Clerk Linda & Counsel Vellum at side tables
        k.actor('c', 220, 620, 0.85, {motion: k.t > 19.5 ? 'present' : 'typing', emotion: 'deadpan'});
        k.actor('v', 1050, 620, 0.85, {motion: 'think', emotion: 'deadpan'});
        place(k, 'prop.manual-book', 1000, 560, {scale: 0.85});
        // Council bench centre
        councilBench(k, 380, 460, 520, 180, 'PEBBLETON COUNCIL');
        // Kyle beside bench
        k.actor('k', 810, 640, 0.88, {motion: 'idle', emotion: 'warm'});
        place(k, 'creature.bow-tie', 810, 640, {scale: 0.88});
        // Stack of law books + towering gold mic + 4-inch Mayor Matthew
        place(k, 'prop.strategy-stack', 610, 455, {scale: 0.72});
        place(k, 'prop.gold-mic', 670, 455, {scale: 0.65});
        k.actor('m', 610, 396, 0.31, {motion: 'present', emotion: 'confident'});
        place(k, 'creature.top-hat', 610, 396, {scale: 0.31});
        miniGavel(k, 565, 360, 0.5, k.on(16.2, 16.6) ? 1 : 0);
      }
    },
    {
      z: 680,
      blur: 1.5,
      draw: () => {
        place(k, 'prop.theatre-seats', 220, 740, {scale: 1.0});
        place(k, 'prop.theatre-seats', 1060, 740, {scale: 1.0});
      }
    }
  ]);
  civicLook(k, {bars: 2.05});
}

// 5. Enter Barnaby (22.0 - 28.5s): Dolly zoom (vertigo) on the 9-foot pigeon at the lectern
function enterBarnaby(k) {
  const u = k.p(22.0, 25.0, 'inOut');
  const v = k.vertigo(u, {subject: 1000, from: 1280, to: 420});
  const walkIn = k.p(22.0, 23.2, 'expoOut');
  k.stage3d({x: 640, y: 360, ...v}, [
    {
      z: 1950,
      draw: () => k.layer({x: 640, y: 360, scale: 3.4}, () => k.layer({x: -640, y: -360}, () => place(k, 'set.courtroom', 640, 720)))
    },
    {
      z: 1000,
      draw: () => {
        pigeon(k, mix(1160, 620, walkIn), 680, 1.18, {
          flip: true,
          open: pigeonTalk(k.t),
          bob: Math.sin(k.t * 4.5) * 0.45,
          brow: 0.4,
          blink: k.on(24.2, 24.38)
        });
        place(k, 'prop.triplicate-forms', 420, 600, {scale: 1.05});
        place(k, 'prop.boom-mic-stand', 360, 660, {scale: 0.95});
      }
    }
  ]);
  asset('shot.character-card').run(k, {
    start: 22.8,
    name: 'BARNABY',
    role: 'District 4 · Undefeated at Bread',
    color: CRIMSON,
    side: 'right',
    y: 230
  });
  civicLook(k, {bars: 2.05, vig: 0.58});
}

// 6. The Loophole (28.5 - 35.0s): Rack focus from bylaws parchment to Counsel Vellum to tiny Matthew
function theLoophole(k) {
  const focusShift = k.p(31.2, 32.6, 'inOut');
  k.stage3d({x: push(k, 28.5, 35.0, 610, 670), y: 360, lens: 1000, aperture: 36, focus: mix(680, 1380, focusShift)}, [
    {
      z: 2000,
      draw: () => k.layer({x: 640, y: 360, scale: 2.2}, () => k.layer({x: -640, y: -360}, () => place(k, 'set.law-library-shelves', 640, 720)))
    },
    {
      z: 1380,
      draw: () => {
        k.actor('k', 960, 860, 1.55, {motion: 'shrug', emotion: 'warm'});
        place(k, 'creature.bow-tie', 960, 860, {scale: 1.55});
        place(k, 'prop.cream-mug', 760, 630, {scale: 0.95});
        k.actor('m', 760, 535, 0.42, {motion: 'impatient', emotion: 'angry'});
        place(k, 'creature.top-hat', 760, 535, {scale: 0.42});
      }
    },
    {
      z: 1020,
      draw: () => {
        k.actor('v', 340, 870, 1.55, {motion: 'present', emotion: 'deadpan'});
      }
    },
    {
      z: 680,
      draw: () => {
        place(k, 'prop.paper-scroll', 510, 620, {scale: 0.95});
      }
    }
  ]);
  civicLook(k, {bars: 2.05});
}

// 7. Versus Split (35.0 - 42.0s): Tiny Mayor Matthew vs. Enormous Barnaby
function versusDebate(k) {
  k.captionStyle = {y: 120, size: 30, bg: '#182436ee', fill: PAPER, accent: GOLD};
  asset('shot.versus-split').run(k, {
    start: 35.0,
    names: ['MAYOR MATTHEW (4")', 'BARNABY (9 FT)'],
    badge: 'ORDER',
    color: GOLD,
    left: k2 => {
      place(k2, 'set.courtroom', 640, 720);
      // Giant coffee mug & towering mic behind tiny Matthew in close-up
      place(k2, 'prop.cream-mug', 450, 720, {scale: 2.1});
      k2.actor('m', 640, 960, 2.0, {motion: 'argue', emotion: 'angry'});
      place(k2, 'creature.top-hat', 640, 960, {scale: 2.0});
      miniGavel(k2, 810, 520, 1.8, Math.abs(Math.sin(k2.t * 8)));
    },
    right: k2 => {
      place(k2, 'set.marble-column-hall', 640, 720);
      pigeon(k2, 640, 830, 1.5, {
        flip: true,
        open: pigeonTalk(k2.t),
        bob: Math.sin(k2.t * 5) * 0.4,
        brow: 0.55
      });
    }
  });
  civicLook(k, {bars: 0, vig: 0.4, amount: 0.25});
}

// 8. C-SPAN Live Filibuster (42.0 - 51.0s): News ticker + rolling hour counter
function cspanFilibuster(k) {
  k.captionStyle = {y: 126, size: 30, bg: '#182436ee', fill: PAPER, accent: GOLD};
  k.cam({zoom: push(k, 42.0, 51.0, 1.0, 1.06)}, () => {
    place(k, 'set.press-room', 640, 720);
    // Barnaby tirelessly reading from a massive parchment into the mic
    pigeon(k, 740, 610, 1.05, {
      flip: true,
      open: pigeonTalk(k.t) || 0.25 + 0.25 * Math.abs(Math.sin(k.t * 10)),
      bob: Math.sin(k.t * 3.5) * 0.3,
      glasses: true,
      brow: 0.2
    });
    place(k, 'prop.boom-mic-stand', 470, 590, {scale: 0.9});
    place(k, 'prop.manual-book', 540, 580, {scale: 0.85});
    // Exhausted Clerk Linda slumped in background
    k.actor('c', 180, 560, 0.72, {motion: 'idle', emotion: 'exhausted'});
    // Picture-in-picture Reporter Bex on left
    k.rr(46, 170, 236, 175, 10, NAVY, {stroke: GOLD, width: 4});
    k.layer({clip: [50, 174, 228, 167, 8]}, () => {
      k.rect(50, 174, 228, 167, '#22354f');
      k.actor('n', 164, 520, 0.82, {motion: 'present', emotion: 'concerned'});
      place(k, 'prop.hand-mic', 214, 340, {scale: 0.52});
    });
  });
  asset('shot.loop-counter').run(k, {
    label: 'HRS',
    steps: [[42.0, 1], [44.2, 3], [46.5, 6], [49.0, 9]],
    x: 880,
    y: 52,
    color: GOLD
  });
  asset('shot.news-ticker').run(k, {
    start: 42.0,
    kicker: 'CABLE 8 LIVE',
    headline: 'FILIBUSTER ENTERS HOUR SIX: PRETZEL RECIPES READ INTO RECORD',
    items: [
      'Park bench vote delayed indefinitely',
      'Pigeon cites 1984 Bavarian dough statute',
      'Mayor Matthew demands taller phonebook',
      'Local bakery stock surges 400%'
    ],
    color: CRIMSON
  });
  civicLook(k, {bars: 0, vig: 0.3, grade: 'tealOrange', amount: 0.2});
}

// 9. Backroom War Room (51.0 - 59.0s): Tiny Matthew paces on a desk while Kyle pitches a terrible plan
function warRoom(k) {
  const pace = Math.sin((k.t - 51) * 2.2) * 90;
  k.cam({zoom: push(k, 51, 59, 1.02, 1.1), rot: -2}, () => {
    place(k, 'set.meeting-room', 640, 720, {
      slide: ['OPERATION: SHINY', '1. FAKE HAWK', '2. ARTISANAL PASTRY']
    });
    // Giant wooden desk in foreground
    place(k, 'prop.office-desk', 440, 720, {scale: 1.3});
    place(k, 'prop.cream-mug', 230, 520, {scale: 1.05});
    place(k, 'prop.pencil', 570, 515, {scale: 1.1, rot: 12});
    // 4-inch Mayor Matthew pacing frantically on top of the desk
    k.actor('m', 420 + pace, 505, 0.4, {
      motion: 'walk',
      emotion: 'impatient',
      flip: Math.cos((k.t - 51) * 2.2) < 0
    });
    place(k, 'creature.top-hat', 420 + pace, 505, {scale: 0.4});
    // Kyle proudly presenting his whiteboard & giant pastry
    k.actor('k', 940, 680, 1.05, {motion: 'present', emotion: 'excited'});
    place(k, 'creature.bow-tie', 940, 680, {scale: 1.05});
    place(k, 'prop.muffin', 830, 490, {scale: 0.8});
  });
  civicLook(k, {bars: 2.05, grade: 'golden', amount: 0.3});
}

// 10. Countermeasure #1: The Pastry Trap (59.0 - 66.5s)
function pastryTrap(k) {
  const slide = k.p(59.3, 61.6, 'expoOut');
  const stamped = k.t > 63.6;
  k.cam({zoom: push(k, 59, 66.5, 1.02, 1.1), shake: k.on(63.6, 63.95) ? 14 : 0}, () => {
    place(k, 'set.courtroom', 640, 720);
    // Kyle peeking from left holding string
    k.actor('k', 150, 670, 0.95, {motion: 'point', emotion: 'excited'});
    place(k, 'creature.bow-tie', 150, 670, {scale: 0.95});
    // Pastry sliding across chamber floor on a string
    const px = mix(240, 560, slide);
    k.line([[210, 560], [px, 590]], '#d8c9a8', 3);
    place(k, 'prop.muffin', px, 620, {scale: 1.05});
    place(k, 'prop.golden-toast', px - 70, 635, {scale: 0.85, rot: -12});
    // Barnaby inspecting with total parliamentary disdain
    pigeon(k, 890, 680, 1.18, {
      flip: true,
      open: pigeonTalk(k.t),
      bob: stamped ? 0.3 : -0.35,
      brow: 0.85,
      glasses: true
    });
    if (stamped) {
      const u = k.p(63.6, 63.95, 'back');
      k.layer({x: 540, y: 420, rot: -10, scale: u}, () => {
        k.rr(-190, -56, 380, 108, 10, PAPER, {stroke: CRIMSON, width: 10});
        k.text('ETHICS FORM 9', 0, 18, {size: 56, font: 'Anton', weight: 400, fill: CRIMSON, quiet: true});
      });
    }
  });
  asset('shot.comic-balloon').run(k, {
    start: 60.0,
    end: 62.6,
    text: 'FREE PASTRY!',
    x: 340,
    y: 230,
    tail: [180, 380],
    shout: true,
    size: 46
  });
  civicLook(k, {bars: 2.05});
}

// 11. The Polls Shift (66.5 - 74.5s): Approval value-ticker skyrockets + cheering crowd
function pollsShift(k) {
  k.cam({zoom: push(k, 66.5, 74.5, 1.0, 1.08)}, () => {
    place(k, 'set.village-hall-seating', 640, 720, {open: true});
    // Cheering supporters waving bread signs
    k.actor('n', 210, 640, 0.9, {motion: 'present', emotion: 'excited'});
    place(k, 'prop.hand-mic', 270, 480, {scale: 0.65});
    // Barnaby basking in camera flashes
    pigeon(k, 760, 640, 1.08, {flip: true, flap: 0.12 + 0.08 * Math.sin(k.t * 4), bob: Math.sin(k.t * 3) * 0.3});
    // Tiny Matthew fuming in foreground right on a briefcase
    place(k, 'prop.briefcase', 1080, 630, {scale: 0.85});
    k.actor('m', 1080, 520, 0.36, {motion: 'argue', emotion: 'angry', flip: true});
    place(k, 'creature.top-hat', 1080, 520, {scale: 0.36});
    // Paparazzi camera flashes (gentle, well below 2 Hz)
    for (const at of [67.8, 69.5, 71.2]) {
      const a = clamp(1 - Math.abs(k.t - at) / 0.18);
      if (a > 0) k.circle(760, 320, 340, k.rad(760, 320, 340, '#ffffff', '#ffffff00'), {alpha: a * 0.55});
    }
  });
  asset('shot.value-ticker').run(k, {
    start: 66.8,
    label: 'PIGEON POLL',
    prefix: '',
    steps: [[0, 12], [1.4, 48], [2.8, 79], [4.2, 94]],
    y: 74
  });
  civicLook(k, {bars: 0, vig: 0.4, grade: 'golden', amount: 0.25});
}

// 12. SHOWSTOPPER: Parliamentary Cloture in Bullet-Time (74.5 - 83.5s)
const BULLET_PLANES = [
  {
    z: 1950,
    draw: k => k.layer({x: 640, y: 360, scale: 2.3}, () => k.layer({x: -640, y: -360}, () => place(k, 'set.courtroom', 640, 720)))
  },
  {
    z: 1380,
    draw: k => {
      k.actor('c', 190, 690, 1.0, {motion: 'surprised', emotion: 'nervous'});
      k.actor('v', 1110, 690, 1.0, {motion: 'think', emotion: 'deadpan'});
      place(k, 'prop.wall-clock', 640, 180, {scale: 1.05});
      feathers(k, 16, 5, 0.3);
    }
  },
  {
    z: 1000,
    draw: k => {
      // Barnaby mid-flap unleashing a procedural windstorm
      pigeon(k, 830, 680, 1.22, {flip: true, flap: 0.95, open: 0.7, brow: 0.8});
      // Tiny Mayor Matthew launched off a giant red stapler holding the Park Budget!
      place(k, 'prop.stapler', 260, 580, {scale: 1.15, rot: -18});
      k.layer({x: 470, y: 340, rot: 22}, () => {
        k.actor('m', 0, 90, 0.56, {motion: 'hands-up', emotion: 'confident'});
        place(k, 'creature.top-hat', 0, 90, {scale: 0.56});
        place(k, 'prop.stamped-form', 58, -50, {scale: 0.75, rot: 14});
      });
      // Kyle airborne-adjacent holding his croissant
      k.actor('k', 1050, 740, 1.15, {motion: 'celebrate', emotion: 'excited'});
      place(k, 'creature.bow-tie', 1050, 740, {scale: 1.15});
      place(k, 'prop.muffin', 980, 460, {scale: 0.72, rot: -25});
      // Flying triplicate forms & toast
      for (const [fx, fy, fr] of [[350, 210, -28], [620, 440, 34], [700, 190, -14], [940, 260, 42]]) {
        place(k, 'prop.triplicate-forms', fx, fy, {scale: 0.65, rot: fr});
      }
    }
  },
    {
      z: 660,
      blur: 1.5,
      draw: k => {
        place(k, 'prop.golden-toast', 240, 530, {scale: 1.0, rot: -32});
        rubberStamp(k, 630, 585, 0.95);
        feathers(k, 10, 14, 0.7);
      }
    }
];

function clotureShowstopper(k) {
  if (k.t < 76.0) {
    // Launch anticipation with speed lines!
    const u = k.p(74.5, 76.0, 'expoIn');
    k.cam({zoom: mix(1.0, 1.24, u), rot: mix(0, -6, u)}, () => {
      place(k, 'set.courtroom', 640, 720);
      place(k, 'prop.stapler', 340, 620, {scale: 1.4});
      k.actor('m', mix(340, 540, u), mix(520, 280, u), 0.55, {motion: 'hands-up', emotion: 'confident'});
      place(k, 'creature.top-hat', mix(340, 540, u), mix(520, 280, u), {scale: 0.55});
      pigeon(k, 920, 690, 1.25, {flip: true, flap: u * 0.9, open: 0.6});
    });
    asset('shot.speed-lines').run(k, {start: 74.8, end: 76.0, x: 460, y: 360, color: '#ffe5a3', count: 60});
    civicLook(k, {bars: 2.39, amount: 0.3});
    return;
  }
  asset('shot.bullet-time').run(k, {
    start: 76.0,
    freeze: 76.0,
    planes: BULLET_PLANES,
    aperture: 8,
    bars: false,
    moves: [
      [0, [640, 360, 0, 0]],
      [1.8, [460, 330, 260, -7]],
      [3.8, [850, 370, 240, 7]],
      [5.8, [1010, 420, 190, -4]],
      [7.5, [640, 360, -60, 0]]
    ],
    notes: [
      {text: 'MAYOR MATTHEW (4" OF PROCEDURE)', x: 470, y: 310, z: 1000, from: 0.5, to: 2.4, side: 1},
      {text: 'BARNABY (WINGSPAN: BIPARTISAN)', x: 830, y: 330, z: 1000, from: 2.6, to: 4.5, side: -1},
      {text: 'KYLE (STILL HOLDING THE PASTRY)', x: 1040, y: 420, z: 1000, from: 4.8, to: 6.9, side: -1}
    ]
  });
  civicLook(k, {bars: 2.39, vig: 0.55, amount: 0.32});
}

// 13. Midnight Landing & The Rider (83.5 - 91.5s)
function midnightStamp(k) {
  const land = k.p(83.5, 84.3, 'bounce');
  const footDown = k.p(87.4, 88.4, 'expoOut');
  k.cam({
    zoom: push(k, 83.5, 91.5, 1.04, 1.14),
    shake: (k.on(84.2, 84.6) ? 14 : 0) + (k.on(88.2, 88.6) ? 18 : 0)
  }, () => {
    place(k, 'set.courtroom', 640, 720);
    councilBench(k, 160, 470, 960, 260, 'OFFICIAL CLERK DESK');
    // Giant Park Budget document on the desk
    place(k, 'prop.stamped-form', 620, 490, {scale: 1.3});
    // Rubber stamp slammed down by 4-inch Mayor Matthew
    const sy = mix(220, 468, land);
    rubberStamp(k, 520, sy, 1.1);
    k.actor('m', 520, sy - 102, 0.38, {motion: 'celebrate', emotion: 'triumphant'});
    place(k, 'creature.top-hat', 520, sy - 102, {scale: 0.38});
    // Counsel Vellum inspecting with shock
    k.actor('v', 230, 510, 0.9, {motion: 'think', emotion: 'concerned'});
    // Barnaby gently setting a rider scroll on the right side of the bill
    if (k.t > 87.2) {
      pigeon(k, mix(1280, 940, footDown), 540, 0.95, {flip: true, bob: -0.25, brow: 0.1});
      place(k, 'prop.paper-scroll', mix(1060, 760, footDown), 485, {scale: 0.65});
    }
  });
  if (k.t > 84.2 && k.t < 87.2) {
    const u = k.p(84.2, 84.55, 'back');
    k.layer({x: 640, y: 180, scale: u, rot: -5}, () => {
      k.rr(-190, -52, 380, 98, 10, PAPER, {stroke: '#277a4b', width: 9});
      k.text('PASSED!', 0, 22, {size: 68, font: 'Anton', weight: 400, fill: '#277a4b', quiet: true});
    });
  }
  civicLook(k, {bars: 2.05});
}

// 14. The Compromise (91.5 - 100.5s): Close-up on the Rider + Hand-to-Wing Respect
function theCompromise(k) {
  if (k.t < 95.8) {
    // Insert of the amended Park Budget parchment + Matthew reacting
    k.cam({zoom: push(k, 91.5, 95.8, 1.0, 1.08)}, () => {
      place(k, 'set.law-library-shelves', 640, 720);
      k.layer({x: 640, y: 310, rot: -1.5}, () => {
        k.rr(-410, -210, 820, 390, 12, PAPER, {stroke: INK, width: 6});
        k.text('ORDINANCE #400 — PEBBLETON PARK', 0, -145, {size: 32, font: 'Anton', weight: 400, fill: NAVY});
        k.line([[-350, -125], [350, -125]], GOLD, 4);
        k.text('• 3 OAK BENCHES ($320)', -330, -70, {size: 28, font: 'Cardo', fill: INK, align: 'left'});
        k.text('• 1 DRINKING FOUNTAIN ($80)', -330, -20, {size: 28, font: 'Cardo', fill: INK, align: 'left'});
        k.text('+ RIDER 400-B: DESIGNATED CRUMB TERRACE', -330, 48, {size: 29, font: 'Anton', weight: 400, fill: CRIMSON, align: 'left'});
        k.text('  (Sourdough preferred; rye acceptable)', -330, 92, {size: 24, font: 'Lora', italic: true, fill: CRIMSON, align: 'left'});
      });
    });
    civicLook(k, {bars: 2.05, grade: 'golden', amount: 0.3});
    return;
  }
  // Warm two-shot: tiny Matthew looking up, giant Barnaby nodding respectfully
  k.cam({zoom: push(k, 95.8, 100.5, 1.0, 1.08)}, () => {
    place(k, 'set.courtroom', 640, 720);
    place(k, 'prop.office-desk', 440, 720, {scale: 1.2});
    k.actor('m', 430, 510, 0.48, {motion: 'nod', emotion: 'warm'});
    place(k, 'creature.top-hat', 430, 510, {scale: 0.48});
    pigeon(k, 830, 690, 1.15, {
      flip: true,
      open: pigeonTalk(k.t),
      bob: Math.sin(k.t * 3.5) * 0.35,
      brow: 0,
      glasses: true
    });
  });
  k.godrays(640, 80, {color: '#fff1c1', alpha: 0.22, count: 7});
  civicLook(k, {bars: 2.05, grade: 'golden', amount: 0.4});
}

// 15. Ribbon Cutting in Pebbleton Park (100.5 - 111.0s)
function ribbonCutting(k) {
  const cut = k.t > 104.2;
  const openRibbon = k.p(104.2, 105.6, 'expoOut');
  k.cam({zoom: push(k, 100.5, 111.0, 1.0, 1.08)}, () => {
    place(k, 'set.city-park', 640, 720);
    // New oak park bench (waiting bench) + crimson ribbon
    place(k, 'prop.waiting-bench', 500, 640, {scale: 1.15});
    if (!cut) {
      k.rect(240, 496, 520, 16, CRIMSON, {stroke: INK, width: 3});
    } else {
      k.line([[240, 504], [mix(490, 310, openRibbon), mix(504, 590, openRibbon)]], CRIMSON, 14);
      k.line([[760, 504], [mix(510, 690, openRibbon), mix(504, 590, openRibbon)]], CRIMSON, 14);
    }
    // 4-inch Mayor Matthew standing on the new bench with scissors
    k.actor('m', 500, 500, 0.36, {motion: cut ? 'celebrate' : 'present', emotion: 'triumphant'});
    place(k, 'creature.top-hat', 500, 500, {scale: 0.36});
    place(k, 'prop.scissors', 536, 474, {scale: 0.28, open: cut ? 0.1 : 0.7});
    // Barnaby lounging regally on the Designated Crumb Terrace
    pigeon(k, 930, 650, 1.05, {flip: true, flap: cut ? 0.25 : 0.05, bob: Math.sin(k.t * 3) * 0.25, brow: 0});
    place(k, 'prop.golden-toast', 790, 640, {scale: 0.8});
    // Kyle happily celebrating with Clerk Linda
    k.actor('k', 220, 650, 0.92, {motion: 'celebrate', emotion: 'excited'});
    place(k, 'creature.bow-tie', 220, 650, {scale: 0.92});
    k.actor('c', 110, 650, 0.88, {motion: 'nod', emotion: 'warm'});
  });
  if (cut) {
    asset('shot.confetti-rain').run(k, {
      start: 104.2,
      count: 110,
      colors: [GOLD, CRIMSON, '#2fa87c', '#ffffff', '#4aa3ff']
    });
  }
  civicLook(k, {bars: 2.05, grade: 'golden', amount: 0.3, vig: 0.35});
}

// 16. End Iris & Civic Credits (111.0 - 124.5s)
function endingCredits(k) {
  if (k.t < 115.6) {
    asset('shot.end-iris').run(k, {
      start: 111.0,
      x: 640,
      y: 440,
      close: 1.5,
      title: 'BILL PASSED',
      sub: 'Vote: 4–0 (1 Coo)',
      scene: k2 => {
        place(k2, 'set.city-park', 640, 720);
        place(k2, 'prop.waiting-bench', 500, 640, {scale: 1.15});
        k2.actor('m', 500, 500, 0.36, {motion: 'celebrate', emotion: 'triumphant'});
        place(k2, 'creature.top-hat', 500, 500, {scale: 0.36});
        pigeon(k2, 930, 650, 1.05, {flip: true, bob: 0.1});
      }
    });
    return;
  }
  // Civic credits cards over deep slate navy
  k.bg(NAVY);
  asset('shot.lint-motes').run(k, {start: 115.6, count: 45, color: '#ffe5a3', drift: 10});
  asset('shot.card-credits').run(k, {
    start: 115.6,
    hold: 2.2,
    y: 370,
    color: PAPER,
    rows: [
      'PIGEON CITY HALL',
      'Mayor Matthew  ·  4 Inches',
      'Barnaby  ·  District 4',
      'No Crumbs Were Wasted'
    ]
  });
  k.letterbox(2.05);
}

// 17. Post-Credits Stinger (124.5 - 132.0s): Barnaby announces his run for Governor
function postCredits(k) {
  k.cam({zoom: push(k, 124.5, 132.0, 1.02, 1.1)}, () => {
    place(k, 'set.press-room', 640, 720);
    // Campaign banner behind podium
    k.rr(340, 68, 600, 82, 8, NAVY, {stroke: GOLD, width: 5});
    k.text('BARNABY FOR GOVERNOR', 640, 124, {size: 44, font: 'Anton', weight: 400, fill: GOLD, max: 560});
    // Barnaby commanding the press podium
    pigeon(k, 760, 650, 0.92, {
      flip: true,
      open: pigeonTalk(k.t),
      bob: Math.sin(k.t * 4) * 0.3,
      glasses: true,
      brow: 0.2
    });
    councilBench(k, 320, 470, 640, 210, 'PRESS BRIEFING');
    place(k, 'prop.gold-mic', 540, 466, {scale: 0.72});
    // Tiny Mayor Matthew peeking exhausted over the rim of the podium
    k.actor('m', 430, 500, 0.35, {motion: 'idle', emotion: 'exhausted'});
    place(k, 'creature.top-hat', 430, 500, {scale: 0.35});
  });
  civicLook(k, {bars: 2.05, vig: 0.45});
}

const SHOTS = [
  [0, coldOpen],
  [5.0, shadowFalls],
  [9.5, titleSeq],
  [15.5, chamberWide],
  [22.0, enterBarnaby],
  [28.5, theLoophole],
  [35.0, versusDebate],
  [42.0, cspanFilibuster],
  [51.0, warRoom],
  [59.0, pastryTrap],
  [66.5, pollsShift],
  [74.5, clotureShowstopper],
  [83.5, midnightStamp],
  [91.5, theCompromise],
  [100.5, ribbonCutting],
  [111.0, endingCredits],
  [124.5, postCredits]
];

export default defineFilm({
  id: 'tiny-mayor-big-pigeon',
  title: 'PIGEON CITY HALL',
  tagline: 'A 4-inch mayor. A 9-foot filibuster.',
  seconds: 132,
  cast: {
    m: {...person('character.matthew-detective'), name: 'Mayor Matthew'},
    k: {...person('character.kyle-detective'), name: 'Deputy Kyle'},
    c: {...person('character.linda'), name: 'Clerk Linda'},
    v: {...person('character.mr-vellum'), name: 'Counsel Vellum'},
    n: {...person('character.bex'), name: 'Reporter Bex'},
    p: {name: 'Barnaby (Pigeon)', rig: asset('character.mr-vellum').rig}
  },
  lines: [
    {from: 0.4, to: 4.6, who: 'm', text: 'Four hundred dollars. Three new benches. Zero loose crumbs.'},
    {from: 5.4, to: 9.1, who: 'k', text: 'Good news, sir. Public Comment has one registrant.'},
    {from: 16.0, to: 19.2, who: 'm', text: 'Call the roll. Let us pass the Park Budget.'},
    {from: 19.5, to: 21.8, who: 'c', text: 'Item one: Public Comment.'},
    {from: 22.5, to: 26.0, who: 'p', text: 'COO. (I yield myself the floor for nine hours.)'},
    {from: 26.3, to: 28.4, who: 'm', text: 'He is a bird! Overruled!'},
    {from: 28.7, to: 32.5, who: 'v', text: 'Section 4B: Any taxpayer who resides on the statue may speak.'},
    {from: 32.7, to: 35.0, who: 'k', text: 'He paid in shiny bottlecaps.'},
    {from: 35.6, to: 38.8, who: 'm', text: 'Bench funding is non-negotiable, Barnaby!'},
    {from: 39.1, to: 41.9, who: 'p', text: 'COO. (I propose a Crumb Stimulus.)'},
    {from: 42.4, to: 46.7, who: 'n', text: 'Hour six. The pigeon is reading every pretzel recipe since 1984.'},
    {from: 47.0, to: 50.6, who: 'p', text: 'COO. (Chapter nine: Sesame versus Poppy Seed.)'},
    {from: 51.3, to: 55.1, who: 'm', text: 'He is crushing us in the polls. Give me a counter-motion.'},
    {from: 55.4, to: 58.8, who: 'k', text: 'Easy. I brought a fake hawk and a croissant.'},
    {from: 59.4, to: 62.6, who: 'k', text: 'Look! An unregulated artisanal pastry!'},
    {from: 62.9, to: 66.3, who: 'p', text: 'COO. (Nice try. Ethics Disclosure Form 9.)'},
    {from: 66.8, to: 71.2, who: 'n', text: "Barnaby's approval hits ninety-four percent on a pro-fountain platform."},
    {from: 71.5, to: 74.3, who: 'm', text: 'He is only pro-fountain to bathe in it!'},
    {from: 74.7, to: 77.4, who: 'm', text: 'Point of order! I invoke Cloture!'},
    {from: 78.2, to: 82.6, who: 'c', text: 'Motion is airborne. Parliamentarian, check the ceiling height.'},
    {from: 84.0, to: 87.2, who: 'm', text: 'Stamped! The Park Budget is law!'},
    {from: 87.6, to: 91.2, who: 'v', text: 'Wait. He attached Rider 400-B while you were mid-air.'},
    {from: 92.0, to: 95.6, who: 'm', text: 'Three benches... and a designated crumb terrace?'},
    {from: 96.0, to: 99.8, who: 'p', text: 'COO. (Bipartisanship tastes like sourdough.)'},
    {from: 101.2, to: 105.0, who: 'm', text: 'I hereby declare Pebbleton Park open to all residents.'},
    {from: 105.4, to: 108.3, who: 'k', text: 'Even the tall ones?'},
    {from: 108.6, to: 110.8, who: 'm', text: 'Especially the tall ones.'},
    {from: 125.2, to: 128.4, who: 'p', text: 'COO. (I am forming an exploratory committee.)'},
    {from: 128.8, to: 131.5, who: 'm', text: 'I need a taller podium.'}
  ],
  draw(k) {
    k.captionStyle = {y: 652, size: 30, bg: '#182436e8', fill: PAPER, accent: GOLD};
    let shot = SHOTS[0][1];
    for (const [at, fn] of SHOTS) if (k.t >= at) shot = fn;
    shot(k);
    // Story-frame disclosure chip (omitted only on pure black title/credits gap if desired, kept on all story frames)
    if (k.t < 112.5 || k.t >= 124.5) disclosure(k);
    k.fade(0, 0.35);
    k.fade(131.4, 132.0, {out: true});
  },
  sound(s) {
    const m = (id, from, to, gain = 0.45) => s.music(asset('music.' + id).tune, {from, to, gain});
    const cue = (id, at, opts) => asset('sound.' + id).cue(s, at, opts);

    // Cold open: bright park ambience + jaunty parade
    s.bed('amb_outdoor_park', 0, 5.0, 0.25);
    m('jingle-brass-parade', 0, 5.0, 0.42);
    s.q('impact_thud', 2.85, {gain: 0.3, rate: 1.5});

    // Shadow falls: giant pigeon stomps
    m('kaiju-march', 5.0, 9.5, 0.5);
    cue('giant-stomps', 5.8, {count: 3, every: 1.1});

    // Prestige Title fanfare
    m('epic-cathedral', 9.5, 15.5, 0.48);
    s.q('music_fanfare_short', 9.6, {gain: 0.45});

    // Inside Chamber
    s.bed('amb_office', 15.5, 35.0, 0.22);
    m('noir-held-breath', 15.5, 22.0, 0.45);
    s.q('impact_thud', 16.25, {gain: 0.35, rate: 1.4});
    s.q('clipboard_clack', 19.5, {gain: 0.35});

    // Enter Barnaby: deep pigeon coo + drama
    m('noir-threat', 22.0, 28.5, 0.48);
    s.q('door_slam', 22.05, {gain: 0.45});
    s.q('goose_honk', 22.6, {gain: 0.42, rate: 0.62});
    cue('crowd-turns', 23.0);

    // The Loophole
    m('gameshow-thinking', 28.5, 35.0, 0.42);
    s.q('paper_rustle', 28.8, {gain: 0.45});
    s.q('paper_rustle', 31.3, {gain: 0.35});

    // Versus Split
    m('lawyer-drums', 35.0, 42.0, 0.48);
    s.q('whoosh_fast', 35.05, {gain: 0.45});
    s.q('impact_boom', 35.45, {gain: 0.38});
    s.q('goose_honk', 39.2, {gain: 0.38, rate: 0.65});

    // C-SPAN Filibuster
    s.bed('amb_newsroom', 42.0, 51.0, 0.24);
    m('muzak-office', 42.0, 51.0, 0.4);
    cue('news-breaking', 42.0);
    s.q('goose_honk', 47.1, {gain: 0.35, rate: 0.6});

    // Backroom War Room
    m('caper-planning', 51.0, 59.0, 0.45);
    s.q('chair_scrape', 51.2, {gain: 0.3});
    s.q('paper_rustle', 55.5, {gain: 0.35});

    // Pastry Trap
    m('noir-sneak', 59.0, 66.5, 0.45);
    s.q('whoosh_slow', 59.4, {gain: 0.35});
    s.q('goose_honk', 63.0, {gain: 0.4, rate: 0.64});
    cue('stamp-approval', 63.5);
    cue('sitcom-fail', 64.2);

    // Polls Shift
    m('gameshow-bonus', 66.5, 74.5, 0.45);
    cue('paparazzi', 67.5, {count: 6});
    cue('crowd-ovation', 68.8);

    // Showstopper: Bullet-Time Cloture
    m('action-ostinato', 74.5, 83.5, 0.5);
    s.q('riser_short', 74.7, {gain: 0.42});
    s.q('whoosh_fast', 75.8, {gain: 0.5});
    s.q('impact_boom', 76.0, {gain: 0.45});
    s.q('goose_honk', 76.1, {gain: 0.38, rate: 0.55});
    s.q('whoosh_slow', 78.2, {gain: 0.32});
    s.q('whoosh_slow', 80.5, {gain: 0.32});

    // Midnight Stamp & Rider
    m('epic-battle', 83.5, 91.5, 0.45);
    s.q('impact_thud', 84.2, {gain: 0.55});
    cue('stamp-approval', 84.2);
    s.q('crowd_gasp', 87.6, {gain: 0.45});
    s.q('impact_thud', 88.2, {gain: 0.45, rate: 0.7});

    // The Compromise
    m('warm-resolution', 91.5, 100.5, 0.45);
    s.q('paper_rustle', 91.8, {gain: 0.4});
    s.q('goose_honk', 96.1, {gain: 0.35, rate: 0.68});

    // Ribbon Cutting
    s.bed('amb_outdoor_park', 100.5, 111.0, 0.25);
    m('epic-triumph', 100.5, 111.0, 0.48);
    s.q('paper_tear', 104.2, {gain: 0.45, rate: 1.2});
    cue('crowd-ovation', 104.4);
    s.q('commercial_sparkle', 104.5, {gain: 0.4});

    // End Iris & Credits
    m('noir-epilogue', 111.0, 124.5, 0.46);
    s.q('music_fanfare_short', 112.5, {gain: 0.4});

    // Post-credits stinger
    cue('news-breaking', 124.5);
    m('lawyer-drums', 124.6, 131.8, 0.46);
    s.q('goose_honk', 125.3, {gain: 0.42, rate: 0.62});
    cue('rimshot-button', 130.6);
  }
});
