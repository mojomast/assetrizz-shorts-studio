// THE THERMOSTAT WARS: a 98-second military-documentary chronicle of a 3-day hallway siege.
import {defineFilm, ease, clamp, mix, rnd, TAU} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import * as A from './thermostat-wars-art.mjs';

const {SEPIA_INK, BRASS, ICE_BLUE, HEAT_RED, OLIVE, PARCHMENT} = A;

// ---- shots ----

// 0.0..8.0 — Cold open: archival sepia photograph of the hallway thermostat dropping to 68°F.
function coldOpen(k) {
  const temp = k.t < 2.0 ? 70 : k.tween(2.0, 3.2, 70, 68, 'inOut');
  const zoom = k.tween(0, 8, 1.0, 1.14, 'inOut');
  k.cam({x: 640, y: 340, zoom}, () => {
    A.hallwayWall(k, {temp});
    A.thermostatDial(k, 640, 305, 1.25, {temp, glow: .35});
  });
  k.grade('sepia', .72);
  A.archivalFrame(k, {plate: 'FIG. 1 — HALLWAY FRONT, DAY ONE'});
  k.oldFilm(.65);
  k.vignette(.45);
  k.fade(0, .8);
}

// 8.0..14.5 — Archival documentary title card.
function titleCard(k) {
  const zoom = k.tween(8.0, 14.5, 1.0, 1.05, 'linear');
  k.cam({x: 640, y: 360, zoom}, () => {
    A.docTitleCard(k, {
      u: k.p(8.1, 10.0, 'out'),
      title: 'THE THERMOSTAT WARS',
      tagline: 'Sixty-eight is winter. Seventy-two is treason.'
    });
  });
  k.oldFilm(.45);
  k.vignette(.5);
}

// 14.5..20.0 — Act 1: General Matthew talking-head interview (68°F).
function matthewInterview(k) {
  const zoom = k.tween(14.5, 20.0, 1.0, 1.06, 'inOut');
  k.cam({x: 640, y: 360, zoom}, () => {
    A.hallwayWall(k, {temp: 68});
    A.thermostatDial(k, 930, 275, .85, {temp: 68, glow: .3});
    A.sweaterStack(k, 930, 585, 1.05, {count: 6});
    k.actor('m', 580, 960, 1.85, {motion: 'arms-folded', emotion: 'confident', from: 14.5});
  });
  k.grade('sepia', .35);
  k.nameCard('GENERAL MATTHEW', 'Champion of 68°F', 14.8, 19.6, {x: 64, y: 500, color: '#8ad0ff'});
  k.oldFilm(.35);
  k.vignette(.38);
}

// 20.0..25.5 — Act 1: Commander Kyle talking-head interview (72°F defender, shivering).
function kyleInterview(k) {
  const zoom = k.tween(20.0, 25.5, 1.0, 1.06, 'inOut');
  k.cam({x: 640, y: 360, zoom}, () => {
    place(k, 'set.apartment-lounge', 640, 720);
    place(k, 'prop.orange-sofa', 640, 620, {scale: 1.45});
    k.actor('k', 640, 940, 1.8, {motion: 'argue', emotion: 'impatient', from: 20.0});
    A.blanketLayers(k, 640, 640, 1.25, {shiver: 1});
    place(k, 'prop.steaming-mug', 920, 540, {scale: 1.25});
  });
  k.grade('cold', .3);
  k.nameCard('COMMANDER KYLE', 'Defender of 72°F', 20.3, 25.1, {x: 64, y: 500, color: '#ff897a'});
  k.oldFilm(.35);
  k.vignette(.38);
}

// 25.5..33.0 — Act 1: Tactical apartment floorplan map with dawn raid & afternoon counter-offensive.
function tacticalMap1(k) {
  const raidU = k.p(25.9, 28.4, 'inOut');
  const counterU = k.p(29.6, 32.0, 'inOut');
  const temp = k.t < 27.8 ? 70 : k.t < 31.2 ? 68 : 72;
  const zoom = k.tween(25.5, 33.0, 1.02, 1.06, 'inOut');
  k.cam({x: 640, y: 360, zoom}, () => {
    A.floorplanMap(k, {
      raidU,
      counterU,
      temp,
      header: 'DAY ONE — THE OPENING SALVO'
    });
  });
  k.oldFilm(.35);
  k.vignette(.32);
}

// 33.0..38.0 — Act 1: Split-screen dial clash (68°F vs 72°F) + utility bill ticker.
function salvoDialSplit(k) {
  const t68 = k.tween(33.2, 34.4, 70, 68, 'out');
  const t72 = k.tween(33.2, 34.4, 70, 72, 'out');
  k.split([
    {
      pts: [[0, 0], [670, 0], [610, 720], [0, 720]],
      draw: () => {
        k.bg('#1a2a3a');
        A.thermostatDial(k, 315, 330, 1.38, {temp: t68, glow: .65});
        k.text('68°F — MATTHEW', 315, 112, {size: 32, font: 'Anton', weight: 400, fill: '#8ad0ff', tracking: 2});
      }
    },
    {
      pts: [[670, 0], [1280, 0], [1280, 720], [610, 720]],
      draw: () => {
        k.bg('#381814');
        A.thermostatDial(k, 965, 330, 1.38, {temp: t72, glow: .65});
        k.text('72°F — KYLE', 965, 112, {size: 32, font: 'Anton', weight: 400, fill: '#ff897a', tracking: 2});
      }
    }
  ], {gap: 10, color: BRASS});
  A.utilityTicker(k, 640, 520, {rate: '+$0.40/DAY', total: '$118', alert: k.t > 35.0});
  k.vignette(.35);
}

// 38.0..45.0 — Act 2: Escalation — Kyle deploys triple blankets and a space heater.
function blanketHeater(k) {
  const heaterIn = k.p(38.6, 39.8, 'back');
  k.cam({x: 640, y: 360, zoom: k.tween(38.0, 45.0, 1.0, 1.07, 'inOut')}, () => {
    place(k, 'set.apartment-lounge', 640, 720);
    place(k, 'prop.orange-sofa', 470, 610, {scale: 1.35});
    k.actor('k', 470, 860, 1.55, {motion: 'celebrate', emotion: 'triumphant', from: 38.2});
    A.blanketLayers(k, 470, 595, 1.15, {shiver: .2});
    A.spaceHeater(k, 875, 610 + (1 - heaterIn) * 240, 1.45, {on: true});
    k.text('LIVING ROOM SECTOR', 240, 102, {size: 26, font: 'Anton', weight: 400, fill: '#ffd9b0', stroke: SEPIA_INK, width: 6, tracking: 2});
  });
  A.utilityTicker(k, 1020, 96, {rate: '+$1.85/DAY', total: '$142', alert: true});
  k.grade('golden', .28);
  k.oldFilm(.3);
  k.vignette(.35);
}

// 45.0..52.0 — Act 2: Matthew installs a clear plastic lockbox over the 68°F dial.
function lockboxInstall(k) {
  const lockDrop = k.p(46.0, 47.3, 'bounce');
  const keyTurn = k.p(47.8, 48.8, 'inOut');
  const shake = k.on(47.2, 47.6) ? 9 * (1 - k.p(47.2, 47.6)) : 0;
  k.cam({x: 640, y: 360, zoom: k.tween(45.0, 52.0, 1.0, 1.08, 'inOut'), shake}, () => {
    A.hallwayWall(k, {temp: 68});
    A.thermostatDial(k, 480, 315, 1.3, {temp: 68, glow: .35, lockbox: true, lockDrop, keyTurn});
    k.actor('m', 920, 910, 1.7, {motion: 'arms-folded', emotion: 'triumphant', flip: true, from: 45.0});
    if (k.t > 47.3) {
      k.ring(480, 315, 47.3, {color: '#8ad0ff', r: 220, dur: .55, width: 8});
    }
  });
  k.grade('sepia', .25);
  k.oldFilm(.3);
  k.vignette(.35);
}

// 52.0..60.5 — Act 2: War-room dispatch telegrams fly back and forth.
function telegramBarrage(k) {
  A.parchmentBg(k, {dark: true, grid: true});
  if (k.t < 56.2) {
    const slide = k.p(52.0, 52.6, 'expoOut');
    A.telegramCard(k, mix(-420, 640, slide), 320, 1.0, {
      date: 'DAY 2 — 19:14 HRS',
      from: 'CMDR. KYLE (COUCH FLANK)',
      to: 'GEN. MATTHEW (BEDROOM HQ)',
      body: 'DEMAND 72°F IMMEDIATELY STOP\nTOES CRITICAL STOP',
      stamp: 'DENIED',
      stampU: k.p(54.2, 54.6, 'out'),
      rot: -2
    });
  } else {
    const slide = k.p(56.2, 56.8, 'expoOut');
    A.telegramCard(k, mix(1700, 640, slide), 320, 1.0, {
      date: 'DAY 2 — 19:17 HRS',
      from: 'GEN. MATTHEW (HALLWAY FRONT)',
      to: 'CMDR. KYLE (COUCH FLANK)',
      body: 'FOURTEEN SWEATERS AVAILABLE\nSTOP PUT ONE ON STOP',
      stamp: 'ESCALATION',
      stampU: k.p(58.4, 58.8, 'out'),
      rot: 2
    });
  }
  k.oldFilm(.45);
  k.vignette(.45);
}

// 60.5..64.5 — Showstopper lead-in: 02:14 AM stealth convergence in the dark hallway.
function midnightApproach(k) {
  const approach = k.p(60.5, 64.5, 'inOut');
  const ratio = k.tween(60.5, 62.2, 1.78, 2.39, 'inOut');
  A.hallwayWall(k, {night: true, temp: 68});
  A.thermostatDial(k, 640, 325, 1.05, {temp: 68, glow: 1.0, lockbox: true, lockDrop: 1, keyTurn: 1});
  k.actor('k', mix(120, 375, approach), 790, 1.45, {motion: 'step', emotion: 'suspicious', from: 60.5});
  k.actor('m', mix(1160, 905, approach), 790, 1.45, {motion: 'step', emotion: 'suspicious', flip: true, from: 60.5});
  k.spot([[640, 325, 340]], {dark: .76});
  k.letterbox(ratio);
  k.rr(1020, 108, 196, 46, 6, '#0d1018dd', {stroke: BRASS, width: 2});
  k.text('02:14 AM', 1118, 140, {size: 26, font: 'Courier 10 Pitch', weight: 700, fill: '#f4df9b'});
}

// Multiplane frozen scene helper for the 2.39 bullet-time orbit.
function bulletTimeWorld(k, cam) {
  k.stage3d(cam, [
    {
      z: 1850,
      draw: () => k.layer({x: 640, y: 360, scale: 2.3}, () => k.layer({x: -640, y: -360}, () => A.hallwayWall(k, {night: true, temp: 68})))
    },
    {
      z: 1240,
      draw: () => {
        k.actor('k', 310, 825, 1.5, {motion: 'point', emotion: 'angry', from: 64.5});
        k.actor('m', 970, 825, 1.5, {motion: 'point', emotion: 'angry', flip: true, from: 64.5});
      }
    },
    {
      z: 1000,
      draw: () => {
        A.thermostatDial(k, 640, 325, 1.25, {temp: 68, glow: 1.25, lockbox: true, lockDrop: 1, keyTurn: 1});
        A.reachingHand(k, 502, 325, 1.05, {side: 1, rot: -4, sleeve: HEAT_RED});
        A.reachingHand(k, 778, 325, 1.05, {side: -1, rot: 4, sleeve: ICE_BLUE});
      }
    },
    {
      z: 760,
      draw: () => {
        for (let i = 0; i < 18; i++) {
          const px = 140 + rnd(i, 31) * 1000;
          const py = 120 + rnd(i, 32) * 440;
          const r = 3 + rnd(i, 33) * 5;
          k.circle(px, py, r, i % 2 ? '#8ad0ff88' : '#ff997788');
        }
      }
    }
  ]);
}

// 64.5..73.5 — Showstopper: 2.39 bullet-time multiplane orbit using k.atTime().
function bulletTimeShowstopper(k) {
  // Compute real-timeline progress BEFORE entering k.atTime (where k.t is overridden!).
  const u = k.p(64.5, 73.5, 'inOut');
  const tag1 = k.p(64.9, 65.4, 'out');
  const tag2 = k.p(65.5, 66.0, 'out');
  const tag3 = k.p(66.1, 66.6, 'out');
  const cam = {
    x: 640 + Math.sin(u * TAU * .85) * 240,
    y: 335 - Math.sin(u * Math.PI) * 48,
    z: mix(-60, 110, Math.sin(u * Math.PI)),
    roll: Math.sin(u * TAU) * 4.5,
    focus: 1000,
    aperture: 14
  };

  k.atTime(64.5, () => bulletTimeWorld(k, cam));

  k.spot([[640, 330, 420]], {dark: .52});
  k.letterbox(2.39);

  // Tactical bullet-time callouts (inside letterboxed safe frame, above subtitles)
  const callout = (label, x, y, a, border) => {
    if (a <= .02) return;
    k.layer({x, y, alpha: a}, () => {
      const w = k.measure(label, {size: 21, font: 'Courier 10 Pitch', weight: 700}) + 28;
      k.rr(-w / 2, -22, w, 40, 5, '#120e0add', {stroke: border, width: 2.5});
      k.text(label, 0, 6, {size: 21, font: 'Courier 10 Pitch', weight: 700, fill: '#f7ebd2'});
    });
  };
  callout('TARGET: 70°F', 640, 134, tag1, BRASS);
  callout('SWEATER INVENTORY: 14', 240, 134, tag2, ICE_BLUE);
  callout('ENERGY BILL: $118', 1055, 134, tag3, HEAT_RED);
}

// 73.5..75.5 — Hands collide and click the dial squarely onto 70°F.
function midnightClash(k) {
  const ratio = k.tween(73.5, 75.2, 2.39, 1.78, 'inOut');
  const clickU = k.p(73.7, 74.3, 'expoOut');
  const dialTemp = mix(68, 70, clickU);
  const recoil = k.p(73.7, 74.6, 'out');
  const shake = k.on(73.6, 74.1) ? 11 * (1 - k.p(73.6, 74.1)) : 0;
  k.cam({x: 640, y: 360, shake}, () => {
    A.hallwayWall(k, {night: true, temp: dialTemp});
    A.thermostatDial(k, 640, 325, 1.32, {temp: dialTemp, glow: 1.1, lockbox: k.t < 73.7, lockDrop: 1, keyTurn: 1});
    A.reachingHand(k, mix(508, 430, recoil), 325, 1.05, {side: 1, rot: -4, sleeve: HEAT_RED});
    A.reachingHand(k, mix(772, 850, recoil), 325, 1.05, {side: -1, rot: 4, sleeve: ICE_BLUE});
    k.ring(640, 325, 73.7, {color: '#f4df9b', r: 260, dur: .6, width: 10});
    k.burst(640, 325, 73.7, {color: '#f4df9b', count: 14, r0: 60, r1: 210, dur: .5, width: 6});
  });
  k.letterbox(ratio);
}

// 75.5..83.5 — Resolution: Armistice of 70°F signed; neither brother is happy.
function armistice(k) {
  const docIn = k.p(76.0, 77.2, 'expoOut');
  const sealU = k.p(77.4, 78.0, 'out');
  A.hallwayWall(k, {temp: 70});
  A.thermostatDial(k, 640, 165, .72, {temp: 70, glow: .3});
  k.actor('m', 235, 845, 1.55, {motion: 'arms-folded', emotion: 'deadpan', from: 75.5});
  k.actor('k', 1045, 845, 1.55, {motion: 'shrug', emotion: 'deadpan', flip: true, from: 75.5});
  A.armisticeDoc(k, 640, mix(880, 428, docIn), .78, {sealU});
  k.grade('sepia', .42);
  k.oldFilm(.35);
  k.vignette(.35);
}

// 83.5..91.5 — Solemn documentary credits roll.
function creditsRoll(k) {
  A.parchmentBg(k, {dark: true});
  k.credits([
    'THE THERMOSTAT WARS',
    ' ',
    'GENERAL MATTHEW — 68°F',
    'COMMANDER KYLE — 72°F',
    'HALLWAY DIAL — 70°F',
    'SWEATER INVENTORY — 14',
    'UTILITY COMPANY — UNDEFEATED',
    ' ',
    'A RIZZTV ORIGINAL'
  ], 83.5, 91.5, {size: 32});
  k.oldFilm(.45);
  k.vignette(.5);
}

// 91.5..98.0 — Stinger: lights out, a silent sneaking hand nudges the dial to 69.5°F.
function stinger(k) {
  const reachIn = k.p(92.2, 93.4, 'inOut');
  const pullOut = k.p(94.6, 95.8, 'inOut');
  const temp = k.t < 93.6 ? 70 : k.tween(93.6, 94.3, 70, 69.5, 'inOut');
  const handX = mix(1180, 770, reachIn) + pullOut * 440;
  A.hallwayWall(k, {night: true, temp});
  A.thermostatDial(k, 640, 315, 1.45, {temp, glow: .95});
  A.reachingHand(k, handX, 320, 1.1, {side: -1, rot: 3, sleeve: '#2b3948'});
  if (k.t >= 94.0) {
    k.ring(640, 315, 94.0, {color: '#8ad0ff', r: 210, dur: .55, width: 7});
  }
  k.spot([[640, 315, 310]], {dark: .85});
  k.fade(97.2, 98.0, {out: true});
}

const cuts = [
  [0, coldOpen],
  [8.0, titleCard],
  [14.5, matthewInterview],
  [20.0, kyleInterview],
  [25.5, tacticalMap1],
  [33.0, salvoDialSplit],
  [38.0, blanketHeater],
  [45.0, lockboxInstall],
  [52.0, telegramBarrage],
  [60.5, midnightApproach],
  [64.5, bulletTimeShowstopper],
  [73.5, midnightClash],
  [75.5, armistice],
  [83.5, creditsRoll],
  [91.5, stinger]
];

const shotAt = t => {
  let fn = coldOpen;
  for (const [at, f] of cuts) if (t >= at) fn = f;
  return fn;
};

// ---- original procedural military-documentary tunes ----

const docMarch = {
  bpm: 96,
  chords: 'Dm Bb Gm A7',
  beatsPerChord: 4,
  drums: {
    snare: 'x.x-x.x-x-x-x...',
    boom: 'X.......x.......',
    tom: '............x.x.'
  },
  drumGain: .68,
  parts: [
    {voice: 'strings', pattern: 'x...............', octave: 4, mode: 'chord', gain: .46, length: 14},
    {voice: 'bass', pattern: 'x...x...x...x...', octave: 2, mode: 'root', gain: .45, length: 3}
  ],
  melody: [
    {voice: 'brass', notes: 'D4:4 F4:2 A4:6 G4:4 F4:4 E4:4 D4:8 -:4 A4:4 Bb4:4 A4:4 G4:4 F4:4 E4:8', gain: .48, loop: true}
  ]
};

const escalationTune = {
  bpm: 112,
  chords: 'Dm Gm Eb A7',
  beatsPerChord: 4,
  drums: {
    snare: 'x-x-x.x-X.x-x-x.',
    kick: 'x...x...x...x...',
    tom: '......x.......x.'
  },
  drumGain: .75,
  parts: [
    {voice: 'strings', pattern: 'x.x.x.x.x.x.x.x.', octave: 4, mode: 'arp', gain: .38, length: 2},
    {voice: 'bass', pattern: 'x..xx..xx..xx...', octave: 2, mode: 'fifth', gain: .5, length: 2}
  ],
  melody: [
    {voice: 'brass', notes: 'A4:2 A4:2 D5:4 -:2 C5:2 Bb4:4 A4:4 G4:4 A4:8', gain: .52, loop: true}
  ]
};

const midnightTune = {
  bpm: 76,
  chords: 'Dm Am Bb A7',
  beatsPerChord: 4,
  drums: {
    boom: 'X...............',
    snare: '........-.-.....'
  },
  drumGain: .6,
  parts: [
    {voice: 'strings', pattern: 'x...............', octave: 3, mode: 'chord', gain: .5, length: 16},
    {voice: 'sub', pattern: 'x...............', octave: 2, mode: 'root', gain: .55, length: 14}
  ],
  melody: [
    {voice: 'bell', notes: 'D5:4 -:4 A4:4 -:4 Bb4:4 -:4 A4:8', gain: .38, loop: true},
    {voice: 'choir', notes: 'F4:8 E4:8 D4:8 C#4:8', gain: .34, loop: true}
  ]
};

const armisticeTune = {
  bpm: 84,
  chords: 'F C Dm Bb',
  beatsPerChord: 4,
  drums: {
    snare: 'x...x...x...x...',
    boom: 'X...............'
  },
  drumGain: .42,
  parts: [
    {voice: 'strings', pattern: 'x...............', octave: 4, mode: 'chord', gain: .52, length: 15},
    {voice: 'piano', pattern: 'x...x...x...x...', octave: 4, mode: 'arp', gain: .34, length: 4}
  ],
  melody: [
    {voice: 'brass', notes: 'C4:4 F4:6 G4:2 A4:4 G4:4 F4:8 D4:4 F4:6 E4:2 D4:4 C4:12', gain: .44, loop: true}
  ]
};

export default defineFilm({
  id: 'thermostat-wars',
  title: 'THE THERMOSTAT WARS',
  tagline: 'Sixty-eight is winter. Seventy-two is treason.',
  seconds: 98,
  cast: {
    m: asset('character.matthew-hoodie'),
    k: asset('character.kyle-hoodie')
  },
  lines: [
    {from: 0.6, to: 3.5, who: null, text: 'Day One. The mercury fell to sixty-eight.'},
    {from: 3.8, to: 7.6, who: null, text: 'Two brothers. One hallway wall. Zero mercy.'},
    {from: 15.0, to: 19.5, who: 'm', text: 'Sixty-eight is crisp. Put on a sweater.'},
    {from: 20.5, to: 25.0, who: 'k', text: 'My toes are numb. Seventy-two is human rights.'},
    {from: 25.6, to: 29.3, who: null, text: '06:12 hours. Matthew launches a dawn raid to sixty-eight.'},
    {from: 29.5, to: 32.9, who: null, text: '13:40 hours. Kyle counter-attacks to seventy-two.'},
    {from: 33.3, to: 37.6, who: 'm', text: 'Forty cents a day, Kyle! We are heating the sky.'},
    {from: 38.4, to: 41.4, who: null, text: 'Day Two. The Living Room escalates.'},
    {from: 41.6, to: 44.8, who: 'k', text: 'Three blankets and a space heater. Come at me.'},
    {from: 45.2, to: 48.9, who: 'm', text: 'Behold. The clear plastic lockbox. Sixty-eight forever.'},
    {from: 49.1, to: 52.0, who: 'k', text: 'That is a violation of the Geneva Couch.'},
    {from: 52.4, to: 55.8, who: null, text: 'Diplomatic cables failed within minutes.'},
    {from: 56.5, to: 60.2, who: null, text: 'Both commanders prepared for a midnight raid.'},
    {from: 60.8, to: 64.2, who: null, text: 'Day Three. 02:14 AM. Two shadows enter the hallway.'},
    {from: 65.2, to: 68.8, who: 'm', text: 'Kyle. Step away from the brass bezel.'},
    {from: 69.2, to: 73.0, who: 'k', text: 'Never. Seventy-two or we freeze together.'},
    {from: 75.8, to: 79.4, who: null, text: 'At dawn, the Armistice of Seventy Degrees was signed.'},
    {from: 79.7, to: 83.3, who: null, text: 'Neither brother was happy. True peace had arrived.'},
    {from: 94.6, to: 97.6, who: null, text: 'Sixty-nine point five. History never sleeps.'}
  ],
  draw(k) {
    k.captionStyle = {y: 664, size: 32, fill: '#f7ebd2', accent: '#e8c474', bg: '#1b140de0'};
    const t = k.t;
    if (t >= 32.8 && t < 33.2) {
      k.whip(33.0, shotAt(32.5), shotAt(33.5), {dur: .36, dir: 1});
    } else {
      shotAt(t)(k);
    }
    k.wipe(8.0, {type: 'bars', colors: ['#2b2016', BRASS], dur: .5});
    k.wipe(14.5, {type: 'slide', color: '#1b140d', dur: .45});
    k.wipe(25.5, {type: 'iris', color: '#1b140d', dur: .5});
    k.grain(.06);
  },
  sound(s) {
    // Score cues
    s.music(docMarch, {from: 0, to: 37.8, gain: .48, fadeIn: .4, fadeOut: .6});
    s.music(escalationTune, {from: 38.0, to: 60.2, gain: .48, fadeIn: .3, fadeOut: .5});
    s.music(midnightTune, {from: 60.5, to: 75.2, gain: .52, fadeIn: .4, fadeOut: .4});
    s.music(armisticeTune, {from: 75.5, to: 91.4, gain: .48, fadeIn: .4, fadeOut: 1.0});

    // Subtle beds for ambience and stinger coverage
    s.bed('wind_breeze', 0, 8.0, .18);
    s.bed('amb_studio_room', 91.2, 98.0, .28);

    // Thermostat clicks, furnace whooshes, telegraph clatter, lockbox & bullet-time SFX
    const q = (r, t, gain = .45, o = {}) => s.q(r, t, {gain, ...o});
    q('light_switch', 2.4, .65, {rate: .85});
    q('whoosh_slow', 2.7, .35, {rate: .75});
    q('music_fanfare_short', 8.1, .45);
    q('paper_rustle', 25.7, .4);
    q('light_switch', 27.8, .6, {rate: .9});
    q('whoosh_slow', 28.0, .35, {rate: .8});
    q('light_switch', 31.2, .6, {rate: 1.15});
    q('whoosh_fast', 32.9, .45);
    q('fabric_rustle', 38.5, .5);
    q('dishwasher_steam', 39.2, .35, {rate: .7});
    q('impact_metal_clang', 47.2, .55, {rate: .85});
    q('door_locked_rattle', 48.0, .55);
    q('keyboard_typing', 52.3, .5);
    q('paper_rustle', 52.6, .4);
    q('impact_thud', 54.3, .65);
    q('keyboard_typing', 56.5, .5);
    q('paper_rustle', 56.8, .4);
    q('impact_thud', 58.5, .65);
    q('footstep_wood', 61.2, .45);
    q('footstep_wood', 62.1, .45);
    q('footstep_wood', 63.0, .45);
    q('reverse_swell', 63.4, .5);
    q('sub_drop', 64.5, .65);
    q('impact_boom', 73.7, .55);
    q('light_switch', 73.75, .7, {rate: 1.0});
    q('paper_rustle', 76.2, .45);
    q('impact_thud', 77.5, .5);
    q('footstep_wood', 92.4, .35);
    q('light_switch', 93.9, .72, {rate: .82});
    q('whoosh_slow', 94.2, .32, {rate: .7});
  }
});
