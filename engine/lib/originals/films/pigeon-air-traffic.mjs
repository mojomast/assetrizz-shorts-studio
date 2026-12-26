// TOWER CONTROL: PIGEON ONE — an aviation thriller parody set atop a park-bench
// air-traffic-control tower during pigeon rush hour over a single dropped french fry.
import { defineFilm, clamp, mix, ease, W, H } from '../cine.mjs';
import { asset, place } from '../../assets/index.mjs';
import {
  parkTowerBackdrop,
  benchTowerRig,
  pretzelRadarScreen,
  goldenFrenchFry,
  droppedOnionRing,
  cityPigeon,
  rogueSeagull,
  toddlerStroller,
  parkFountain,
  streetSweeper,
  binocularsOverlay,
  breadstickWands,
  atcHudTop,
  atcStripTitle
} from './pigeon-air-traffic-art.mjs';

const AMBER = '#ffbe3b';
const RADAR_GREEN = '#39ff88';
const ALERT_RED = '#ff4444';
const PAPER = '#f4f8fc';

const person = (id, name) => {
  const a = asset(id);
  return { name: name ?? a.name, rig: a.rig };
};

export const USED_ASSETS = [
  'set.city-park',
  'set.cloud-filled-sky',
  'set.sonar-console-close',
  'set.sonar-room',
  'set.mission-control',
  'set.lily-pond-evening',
  'prop.waiting-bench',
  'prop.steaming-mug',
  'prop.whistle',
  'prop.big-red-button',
  'prop.red-lever',
  'prop.digital-clock',
  'prop.traffic-light',
  'character.commander-reyes',
  'character.matthew-carry-on',
  'character.kyle-carry-on',
  'character.officer-marchetti',
  'creature.headset',
  'creature.shades',
  'creature.whistle',
  'creature.goose-hero',
  'shot.strip-title',
  'shot.versus-split',
  'shot.speed-lines',
  'shot.smoke-plume',
  'shot.confetti-rain',
  'shot.bullet-time',
  'shot.cctv-overlay',
  'shot.end-iris',
  'music.war-room',
  'music.action-ostinato',
  'music.panic-strings',
  'music.military-mobilise',
  'music.fanfare-small',
  'music.warm-resolution',
  'sound.alarm-red-alert',
  'sound.honk-flock',
  'sound.monster-honk',
  'sound.splash-down',
  'sound.crowd-ovation'
];

// ---- house look ----------------------------------------------------------
function thrillerLook(k, { grade = 'tealOrange', amount = 0.42, bars = 1.85, vig = 0.52 } = {}) {
  k.grade(grade, amount);
  k.vignette(vig);
  k.grain(0.09);
  if (bars) k.letterbox(bars);
}

// ---- custom aviation thriller score (original themes + asset tunes) ------
const TOWER_THEME = {
  bpm: 118,
  swing: 0.05,
  chords: 'Am F C G',
  beatsPerChord: 4,
  drums: {
    kick: 'x...x...x..x....',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.'
  },
  parts: [
    { voice: 'bass', mode: 'root', octave: 2, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.52, length: 1 },
    { voice: 'strings', mode: 'chord', octave: 3, pattern: 'x.......x.......', gain: 0.34, length: 7 }
  ],
  melody: [
    { voice: 'brass', notes: 'A4:4 E5:2 D5:2 C5:4 B4:4 | A4:6 G4:2 A4:8', gain: 0.44, pan: 0.15, loop: true }
  ]
};

const ZERO_VIS_SCORE = {
  bpm: 126,
  swing: 0,
  chords: 'Dm Bb Gm A7',
  beatsPerChord: 4,
  drums: {
    kick: 'x..xx...x..xx...',
    snare: '....x.......x..x',
    hat: 'xxxxxxxxxxxxxxxx'
  },
  parts: [
    { voice: 'sub', mode: 'root', octave: 1, pattern: 'x.......x.......', gain: 0.56, length: 6 },
    { voice: 'strings', mode: 'arp', octave: 4, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.36, length: 2 }
  ],
  melody: [
    { voice: 'brass', notes: 'D4:6 F4:2 A4:4 G4:4 | Bb4:6 A4:2 E4:8', gain: 0.46, pan: -0.1, loop: true }
  ]
};

const STINGER_OUTRO = {
  bpm: 108,
  swing: 0.08,
  chords: 'Am Em F E7',
  beatsPerChord: 4,
  drums: {
    kick: 'x.......x...x...',
    hat: 'x.x.x.x.x.x.x.x.'
  },
  parts: [
    { voice: 'bass', mode: 'fifth', octave: 2, pattern: 'x...x...x...x...', gain: 0.48, length: 3 },
    { voice: 'piano', mode: 'chord', octave: 3, pattern: 'x.....x...x.....', gain: 0.32, length: 3 }
  ],
  melody: [
    { voice: 'bell', notes: 'E5:4 D5:2 C5:2 B4:8 | A4:4 C5:4 E5:8', gain: 0.36, loop: true }
  ]
};

// ---- shots ---------------------------------------------------------------

// 0.0 - 4.2: Cold Open 1 — Multiplane push into the park as the single golden fry drops
function shotColdOpenDrop(k) {
  const u = k.p(0, 4.2, 'out');
  const fryY = mix(110, 504, ease.bounce(clamp(k.p(0.6, 2.2, 'linear'))));
  k.stage3d({ x: mix(610, 650, u), y: mix(345, 368, u), z: mix(-30, 95, u), lens: 1000, focus: 980, aperture: 12 }, [
    {
      z: 1120,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.2 }, () =>
          k.layer({ x: -640, y: -360 }, () => {
            place(k, 'set.city-park', 640, 360, { scale: 1 });
            parkTowerBackdrop(k, { includeTower: true });
          })
        );
      }
    },
    {
      z: 960,
      draw: () => {
        goldenFrenchFry(k, 680, fryY, { scale: 1.35, rot: mix(-42, -8, clamp(k.p(0.6, 2.0))), gleam: true });
        cityPigeon(k, mix(1120, 910, u), 200, { scale: 0.9, flip: true, bank: -8, callsign: 'PIG-01' });
      }
    }
  ]);
  k.godrays(680, 90, { color: '#ffe599', alpha: 0.22 });
  if (k.t > 1.9) k.flare(680, 500, { color: AMBER, alpha: 0.55 * (1 - k.p(2.0, 4.1)), width: 540 });
  atcHudTop(k, { status: 'OBJECT ON RWY 27' });
  thrillerLook(k, { grade: 'golden', amount: 0.32 });
}

// 4.2 - 8.0: Cold Open 2 — Binoculars snap onto the dropped french fry
function shotColdOpenBinoculars(k) {
  const u = k.p(4.2, 8.0, 'inOut');
  k.cam({ x: mix(620, 665, u), y: 360, zoom: mix(1.06, 1.26, u) }, () => {
    parkTowerBackdrop(k, { includeTower: false });
    goldenFrenchFry(k, 640, 465, { scale: 1.9, rot: -6, gleam: true });
    cityPigeon(k, mix(300, 520, u), 270, { scale: 1.05, bank: 12, callsign: 'PIG-01' });
    cityPigeon(k, mix(960, 800, u), 240, { scale: 0.92, flip: true, bank: -10, callsign: 'PIG-04' });
  });
  binocularsOverlay(k, { label: 'TARGET: CRINKLE FRY', wind: 'WIND 270 @ 18 KT' });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.38 });
}

// 8.0 - 10.6: Title Montage — Sliding strips of trouble (4 distinct scenes, no duplicate cast)
function shotTitleStrips(k) {
  asset('shot.strip-title').run(k, {
    start: 8.0,
    dur: 2.6,
    bg: '#09121a',
    colors: [AMBER, RADAR_GREEN, '#4aa3ff', ALERT_RED],
    panels: [
      kk => {
        parkTowerBackdrop(kk, { includeTower: false });
        kk.actor('c', 640, 680, 1.35, { motion: 'point', from: 8.0, emotion: 'confident' });
      },
      kk => {
        place(kk, 'set.sonar-console-close', 640, 360);
        pretzelRadarScreen(kk, 640, 340, 185);
      },
      kk => {
        place(kk, 'set.cloud-filled-sky', 640, 360);
        cityPigeon(kk, 540, 300, { scale: 1.5, bank: 14, callsign: 'PIG-01' });
        cityPigeon(kk, 780, 380, { scale: 1.25, flip: true, bank: -12, callsign: 'PIG-04' });
      },
      kk => {
        parkTowerBackdrop(kk, { includeTower: false });
        goldenFrenchFry(kk, 640, 380, { scale: 2.2, rot: -10 });
      }
    ]
  });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.3, bars: 1.85 });
}

// 10.6 - 15.0: Main Title Lock-up — TOWER CONTROL: PIGEON ONE
function shotTitleCard(k) {
  atcStripTitle(k, { progress: k.p(10.6, 14.6, 'linear') });
  k.vignette(0.48);
  k.grain(0.1);
}

// 15.0 - 22.0: Act 1.1 — Establishing Bench Tower with Clive, Matthew, and Kyle
function shotTowerBriefing(k) {
  const u = k.p(15.0, 22.0, 'linear');
  k.stage3d({ x: mix(625, 655, u), y: 358, z: mix(0, 55, u), lens: 1000, focus: 1000, aperture: 8 }, [
    {
      z: 1090,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.15 }, () =>
          k.layer({ x: -640, y: -360 }, () => parkTowerBackdrop(k, { includeTower: false }))
        );
      }
    },
    {
      z: 990,
      draw: () => {
        benchTowerRig(k, 380, 505, { scale: 1.15 });
        place(k, 'prop.waiting-bench', 940, 515, { scale: 0.52 });
        place(k, 'prop.steaming-mug', 340, 345, { scale: 0.45 });
        place(k, 'prop.digital-clock', 435, 342, { scale: 0.42 });
        // Clive atop tower, Matthew beside console, Kyle marshalling on right
        k.actor('c', 380, 480, 0.88, { motion: 'present', from: 15.2, emotion: 'confident' });
        place(k, 'creature.headset', 380, 178, { scale: 0.42 });
        k.actor('m', 610, 520, 0.88, { motion: 'think', from: 15.8, emotion: 'skeptical', flip: true });
        k.actor('k', 890, 525, 0.88, { motion: 'big-wave', from: 16.0, emotion: 'excited', flip: true });
        breadstickWands(k, 890, 330, { scale: 0.9 });
      }
    }
  ]);
  k.nameCard('COMMANDER CLIVE', 'BENCH TOWER CHIEF · SECTOR 01', 15.5, 20.5, { x: 70, y: 455, color: AMBER });
  atcHudTop(k, { status: 'SHIFT START' });
  thrillerLook(k);
}

// 22.0 - 28.0: Act 1.2 — Pretzel Radar Insert lighting up with Rush Hour blips
function shotPretzelRadarInsert(k) {
  const u = k.p(22.0, 28.0, 'linear');
  k.cam({ x: 640, y: 360, zoom: mix(1.0, 1.12, u) }, () => {
    place(k, 'set.sonar-console-close', 640, 360);
    k.rect(0, 0, W, H, '#071219', { alpha: 0.55 });
    pretzelRadarScreen(k, 640, 310, 195, {
      blips: [
        { id: 'PIG-01', a: 0.4, d: 0.35 },
        { id: 'PIG-04', a: 1.8, d: 0.58 },
        { id: 'PIG-07', a: 3.1, d: 0.64 },
        { id: 'PIG-11', a: 4.5, d: 0.72 },
        { id: 'PIG-14', a: 5.4, d: 0.48 }
      ]
    });
    place(k, 'prop.whistle', 1020, 440, { scale: 0.65 });
    place(k, 'prop.steaming-mug', 230, 455, { scale: 0.65 });
  });
  atcHudTop(k, { status: '14 CONTACTS INBOUND' });
  thrillerLook(k, { grade: 'cold', amount: 0.35 });
}

// 28.0 - 33.0: Act 1.3 — Clive & Matthew two-shot, Clive slams the Big Red Button
function shotRushHourButton(k) {
  const slam = k.p(31.2, 31.7, 'expoOut');
  const shake = k.on(31.2, 32.0) ? 7 * (1 - k.p(31.2, 32.0)) : 0;
  k.cam({ x: 640, y: 360, zoom: mix(1.02, 1.09, k.p(28.0, 33.0)), shake }, () => {
    place(k, 'set.mission-control', 640, 360);
    k.rect(0, 0, W, H, '#0d1b26', { alpha: 0.35 });
    k.actor('m', 400, 620, 1.25, { motion: 'shrug', from: 28.2, emotion: 'warm' });
    k.actor('c', 860, 620, 1.3, { motion: slam > 0.1 ? 'point-left' : 'arms-folded', from: slam > 0.1 ? 31.2 : 28.0, emotion: 'angry', flip: true });
    place(k, 'prop.big-red-button', 640, 485 - slam * 10, { scale: 0.78 });
    place(k, 'prop.traffic-light', 1120, 310, { scale: 0.55 });
  });
  if (slam > 0.2) k.burst(640, 445, { count: 14, color: ALERT_RED, r1: 20, r2: 110 * slam, alpha: 1 - slam });
  atcHudTop(k, { status: slam > 0.1 ? 'RUSH HOUR LOCK' : 'STANDBY', alert: slam > 0.1 });
  thrillerLook(k);
}

// 33.0 - 41.0: Act 2.1 — Holding Pattern above the Toddler's Stroller
function shotStrollerHolding(k) {
  const u = k.p(33.0, 41.0, 'linear');
  const sx = mix(220, 960, u);
  k.stage3d({ x: mix(600, 670, u), y: 350, z: mix(0, 45, u), lens: 1000, focus: 1000 }, [
    {
      z: 1100,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.15 }, () =>
          k.layer({ x: -640, y: -360 }, () => {
            place(k, 'set.cloud-filled-sky', 640, 260, { scale: 1 });
            parkTowerBackdrop(k, { includeTower: false });
          })
        );
      }
    },
    {
      z: 990,
      draw: () => {
        toddlerStroller(k, sx, 515, { scale: 1.08, showRings: true });
        // Three pigeons orbiting in stacked circular holding patterns
        const a1 = k.t * 1.4;
        const a2 = k.t * 1.4 + 2.1;
        const a3 = k.t * 1.4 + 4.2;
        cityPigeon(k, sx + Math.cos(a1) * 200, 360 + Math.sin(a1) * 42, {
          scale: 0.95,
          flip: Math.sin(a1) > 0,
          bank: Math.cos(a1) * 14,
          callsign: 'PIG-01'
        });
        cityPigeon(k, sx + Math.cos(a2) * 165, 295 + Math.sin(a2) * 34, {
          scale: 0.85,
          flip: Math.sin(a2) > 0,
          bank: Math.cos(a2) * 12,
          callsign: 'PIG-04'
        });
        cityPigeon(k, sx + Math.cos(a3) * 185, 235 + Math.sin(a3) * 28, {
          scale: 0.78,
          flip: Math.sin(a3) > 0,
          bank: Math.cos(a3) * 12,
          callsign: 'PIG-07'
        });
      }
    }
  ]);
  atcHudTop(k, { status: 'HOLDING @ STROLLER' });
  thrillerLook(k, { grade: 'golden', amount: 0.28 });
}

// 41.0 - 48.0: Act 2.2 — Whip pan to Kyle marshalling & Warden Marchetti's sweeper warning
function shotKyleAndWarden(k) {
  const after = kk => {
    const u = kk.p(41.0, 48.0, 'linear');
    kk.cam({ x: 640, y: 360, zoom: mix(1.0, 1.08, u) }, () => {
      parkTowerBackdrop(kk, { includeTower: false });
      goldenFrenchFry(kk, 640, 515, { scale: 1.05 });
      kk.actor('k', 420, 555, 1.15, { motion: 'big-wave', from: 41.2, emotion: 'excited' });
      breadstickWands(kk, 420, 310, { scale: 1.15, wave: 1.3 });
      kk.actor('p', 900, 555, 1.12, { motion: 'present', from: 44.2, emotion: 'deadpan', flip: true });
      place(kk, 'creature.whistle', 900, 340, { scale: 0.36 });
    });
    atcHudTop(kk, { status: 'SWEEPER ETA 90 SEC' });
    thrillerLook(kk);
  };
  k.whip(41.2, shotStrollerHolding, after, { dur: 0.38, dir: 1 });
}

// 48.0 - 56.0: Act 2.3 — 3-Panel Split Screen Comms (Matthew caught eating the pretzel radar!)
function shotSplitComms(k) {
  const bitten = k.t >= 51.6;
  k.split([
    {
      pts: [[0, 0], [640, 0], [640, 360], [0, 360]],
      draw: kk => {
        place(kk, 'set.mission-control', 320, 180, { scale: 0.85 });
        kk.actor('c', 320, 460, 1.15, { motion: bitten ? 'surprised' : 'point', from: bitten ? 51.8 : 48.0, emotion: bitten ? 'angry' : 'confident' });
        kk.text('TOWER 01', 120, 74, { size: 18, font: 'Archivo Black', fill: AMBER, quiet: true });
      }
    },
    {
      pts: [[0, 360], [640, 360], [640, 720], [0, 720]],
      draw: kk => {
        place(kk, 'set.sonar-console-close', 320, 540, { scale: 0.85 });
        pretzelRadarScreen(kk, 190, 495, 105, { bitten });
        kk.actor('m', 460, 675, 0.92, { motion: bitten ? 'nervous' : 'think', from: bitten ? 51.6 : 48.0, emotion: bitten ? 'shy' : 'neutral', flip: true });
      }
    },
    {
      pts: [[640, 0], [1280, 0], [1280, 720], [640, 720]],
      draw: kk => {
        kk.bg(kk.lin(640, 0, 640, 720, '#1f4e79', '#6aa5d6', '#3c6e3a'));
        place(kk, 'set.cloud-filled-sky', 960, 260, { scale: 1.05 });
        cityPigeon(kk, 960, 310 + Math.sin(kk.t * 4) * 18, { scale: 1.55, bank: 10, callsign: 'PIG-01' });
        kk.text('PIGEON ONE · ON FINAL', 960, 90, { size: 18, font: 'DejaVu Sans Mono', fill: RADAR_GREEN, quiet: true });
      }
    }
  ], { gap: 8, color: '#090e14' });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.3, bars: 0 });
}

// 56.0 - 64.0: Act 3.1 — Crosswind Emergency at the Park Fountain
function shotFountainCrosswind(k) {
  const u = k.p(56.0, 64.0, 'linear');
  k.stage3d({ x: mix(620, 665, u), y: 355, z: mix(-15, 60, u), lens: 1000, focus: 990, shake: 3.5 }, [
    {
      z: 1100,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
          k.layer({ x: -640, y: -360 }, () => {
            place(k, 'set.lily-pond-evening', 640, 360, { scale: 1 });
            parkTowerBackdrop(k, { dusk: 0.3, includeTower: false });
          })
        );
      }
    },
    {
      z: 980,
      draw: () => {
        parkFountain(k, 690, 505, { scale: 1.15, wind: 1.25 });
        const wobble = Math.sin(k.t * 9) * 24;
        cityPigeon(k, mix(240, 640, u), 295 + wobble, {
          scale: 1.15,
          bank: wobble * 0.9,
          flapSpeed: 22,
          gearDown: true,
          callsign: 'PIG-04'
        });
      }
    }
  ]);
  // Horizontal wind streaks
  for (let i = 0; i < 12; i++) {
    const wx = ((k.t * 900 + i * 170) % 1500) - 100;
    const wy = 90 + (i % 6) * 70;
    k.line([[wx, wy], [wx + 120, wy + 8]], '#e6f4ff', 2.2, { alpha: 0.35 });
  }
  atcHudTop(k, { status: 'CROSSWIND 28 KT', alert: true });
  thrillerLook(k, { grade: 'cold', amount: 0.45 });
}

// 64.0 - 72.0: Act 3.2 — Close-up on Clive pulling the Red Lever and calling Crab Angle
function shotCliveCrabVector(k) {
  const pull = k.p(66.5, 67.3, 'expoOut');
  k.cam({ x: 640, y: 360, zoom: mix(1.04, 1.14, k.p(64.0, 72.0)), rot: -2.2 }, () => {
    place(k, 'set.sonar-room', 640, 360);
    k.rect(0, 0, W, H, '#08131d', { alpha: 0.42 });
    k.actor('c', 500, 960, 2.05, { motion: 'point', from: 64.2, emotion: 'confident', shadow: false });
    place(k, 'creature.shades', 500, 250, { scale: 0.65 });
    place(k, 'prop.red-lever', 930, 445, { scale: 0.82, rot: mix(-22, 24, pull) });
    pretzelRadarScreen(k, 960, 225, 118, { alert: true });
  });
  atcHudTop(k, { status: 'CRAB 14 DEG RIGHT', alert: true });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.48 });
}

// 72.0 - 82.0: Act 3.3 — Pigeon Four skims fountain spray with Ghost Trails & aborts go-around
function shotFountainGoAround(k) {
  const u = k.p(72.0, 82.0, 'linear');
  const px = mix(180, 1160, u);
  const py = u < 0.52 ? mix(260, 435, u / 0.52) : mix(435, 145, (u - 0.52) / 0.48);
  const bank = u < 0.52 ? 18 : -28;

  parkTowerBackdrop(k, { dusk: 0.35, includeTower: false });
  parkFountain(k, 640, 510, { scale: 1.2, wind: 1.3 });

  // Motion-trail ghosts on Pigeon Four's dramatic skim & go-around
  k.ghosts(kk => {
    const gu = kk.p(72.0, 82.0, 'linear');
    const gpx = mix(180, 1160, gu);
    const gpy = gu < 0.52 ? mix(260, 435, gu / 0.52) : mix(435, 145, (gu - 0.52) / 0.48);
    cityPigeon(kk, gpx, gpy, { scale: 1.22, bank, flapSpeed: 24, gearDown: gu < 0.52, callsign: 'PIG-04' });
  }, { count: 4, gap: 0.09, fade: 0.52 });

  if (k.on(76.4, 79.8)) {
    asset('shot.speed-lines').run(k, { start: 76.4, end: 79.8, x: px, y: py, mode: 'side', color: '#e6f6ff', count: 45 });
  }
  atcHudTop(k, { status: k.t > 76.8 ? 'PIG-04 GO-AROUND' : 'SHORT FINAL', alert: true });
  thrillerLook(k, { grade: 'cold', amount: 0.4 });
}

// 82.0 - 89.0: Act 4.1 — Red Alert! Rogue Seagull GULL-X breaches Class-B airspace on Radar
function shotRedAlertRadar(k) {
  const pulse = 0.5 + 0.5 * Math.sin(k.t * 7);
  k.cam({ x: 640, y: 360, zoom: mix(1.0, 1.12, k.p(82.0, 89.0)), shake: 3 }, () => {
    place(k, 'set.sonar-room', 640, 360);
    k.rect(0, 0, W, H, '#2a060a', { alpha: 0.52 + 0.14 * pulse });
    pretzelRadarScreen(k, 640, 315, 195, { alert: true, bitten: true, showGull: true });
    // Subtle cameo silhouette of a rival park goose checking out the commotion on edge
    place(k, 'creature.goose-hero', 155, 485, { scale: 0.45 });
  });
  atcHudTop(k, { status: 'CLASS-B BREACH!', alert: true });
  thrillerLook(k, { grade: 'horror', amount: 0.35 });
}

// 89.0 - 96.0: Act 4.2 — Vertigo Dolly-Zoom on Commander Clive as Gull Shadow sweeps over
function shotVertigoClive(k) {
  const u = k.p(89.0, 96.0, 'inOut');
  const shadowX = mix(-280, 1480, u);
  k.stage3d({ x: 640, y: 350, ...k.vertigo(u, { subject: 980, from: 1020, to: 470 }), aperture: 14 }, [
    {
      z: 1850,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 3.1 }, () =>
          k.layer({ x: -640, y: -360 }, () => parkTowerBackdrop(k, { redAlert: true, includeTower: false }))
        );
      }
    },
    {
      z: 980,
      draw: () => {
        benchTowerRig(k, 640, 560, { scale: 1.35 });
        k.actor('c', 640, 550, 1.35, { motion: 'surprised', from: 89.2, emotion: 'nervous' });
      }
    },
    {
      z: 760,
      draw: () => {
        // Giant sweeping gull shadow across the tower
        k.poly([
          [shadowX, 180], [shadowX + 260, 80], [shadowX + 420, 220],
          [shadowX + 200, 250], [shadowX + 260, 390], [shadowX, 280]
        ], '#05070a', { alpha: 0.45 });
      }
    }
  ]);
  atcHudTop(k, { status: 'HOSTILE GULL-X', alert: true });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.52, vig: 0.64 });
}

// 96.0 - 103.0: Act 4.3 — Versus Split Screen: Pigeon One vs Rogue Seagull
function shotVersusSplit(k) {
  asset('shot.versus-split').run(k, {
    start: 96.0,
    names: ['', ''],
    badge: 'VS',
    color: AMBER,
    left: kk => {
      kk.bg(kk.lin(0, 0, 0, 720, '#1f4e79', '#6aa5d6', '#d8e6f2'));
      place(kk, 'set.cloud-filled-sky', 320, 290, { scale: 1.1 });
      cityPigeon(kk, 320, 340 + Math.sin(kk.t * 6) * 14, { scale: 1.85, bank: 10, goggles: true, callsign: 'PIG-01' });
    },
    right: kk => {
      parkTowerBackdrop(kk, { redAlert: true, includeTower: false });
      rogueSeagull(kk, 940, 340 + Math.cos(kk.t * 5) * 16, { scale: 1.48, flip: true, bank: -10, lockBox: true });
    }
  });
  // Place versus labels in the upper zone so bottom subtitle band stays 100% clear
  k.rr(84, 84, 240, 42, 8, '#091017cc', { stroke: RADAR_GREEN, width: 2 });
  k.text('PIGEON ONE', 204, 113, { size: 24, font: 'Archivo Black', fill: RADAR_GREEN });
  k.rr(936, 84, 260, 42, 8, '#1a080acc', { stroke: ALERT_RED, width: 2 });
  k.text('ROGUE SEAGULL', 1066, 113, { size: 24, font: 'Archivo Black', fill: ALERT_RED });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.25, bars: 1.85 });
}

// 103.0 - 110.0: Act 4.4 — Dogfight Barrel Roll & Kyle's Decoy Pretzel Crumb
function shotDogfightDecoy(k) {
  const u = k.p(103.0, 110.0, 'linear');
  parkTowerBackdrop(k, { dusk: 0.4, includeTower: false });
  // Kyle tossing decoy pretzel crumb toward right sky
  k.actor('k', 240, 535, 0.98, { motion: 'celebrate', from: 104.5, emotion: 'excited' });
  const crumbX = mix(275, 1150, ease.out(k.p(104.2, 108.5)));
  const crumbY = 390 - Math.sin(k.p(104.2, 108.5) * Math.PI) * 230;
  k.circle(crumbX, crumbY, 12, '#c87532', { stroke: '#121820', width: 2.5 });
  k.rect(crumbX - 3, crumbY - 3, 4, 4, '#ffffff');

  // Rogue Seagull chasing the decoy crumb off-sector!
  rogueSeagull(k, mix(520, 1240, k.p(105.0, 109.8, 'inOut')), mix(220, 140, u), {
    scale: 1.25,
    bank: -14,
    lockBox: k.t < 107.8
  });

  // Pigeon One barrel-rolling cleanly underneath toward Runway 27
  const roll = k.p(103.5, 106.5) * 360;
  cityPigeon(k, mix(820, 480, u), 320 + Math.sin(u * Math.PI) * 55, {
    scale: 1.18,
    flip: true,
    bank: roll,
    callsign: 'PIG-01'
  });
  asset('shot.speed-lines').run(k, { start: 103.5, end: 109.5, x: 640, y: 290, mode: 'side', color: '#fff3c4', count: 50 });
  atcHudTop(k, { status: 'GULL-X DIVERTED' });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.4 });
}

// 110.0 - 118.0: Act 5.1 — Street Sweeper SWEEP-9 arrives in a Zero-Visibility Dust Cloud!
function shotSweeperZeroVis(k) {
  const u = k.p(110.0, 118.0, 'linear');
  k.cam({ x: 640, y: 360, zoom: mix(1.0, 1.1, u), shake: 4.5 }, () => {
    parkTowerBackdrop(k, { dusk: 0.55, fog: mix(0.2, 0.85, u), includeTower: false });
    goldenFrenchFry(k, 310, 512, { scale: 1.25 });
    streetSweeper(k, mix(1180, 680, u), 505, { scale: 1.25, lights: true });
    asset('shot.smoke-plume').run(k, { start: 110.0, x: mix(1060, 560, u), y: 505, color: '#c8c4b4', rise: 360, spread: 240, count: 30, alpha: 0.68 });
  });
  asset('shot.cctv-overlay').run(k, { start: 110.0, name: 'RWY 27 CAM · VISIBILITY 0 FT', night: false });
  thrillerLook(k, { grade: 'bleach', amount: 0.45, bars: 2.39 });
}

// 118.0 - 126.0: Act 5.2 — Extreme Close-Up: Clive switches to Pretzel Instruments Only
function shotInstrumentsOnly(k) {
  const u = k.p(118.0, 126.0, 'linear');
  k.cam({ x: 640, y: 360, zoom: mix(1.04, 1.16, u) }, () => {
    place(k, 'set.sonar-console-close', 640, 360);
    k.actor('c', 470, 1020, 2.25, { motion: 'lean-mic', from: 118.2, emotion: 'confident', shadow: false });
    pretzelRadarScreen(k, 890, 310, 170, { alert: false, bitten: true, blips: [{ id: 'PIG-01', a: 0.2, d: 0.14 }] });
  });
  k.spot([[470, 300, 310], [890, 310, 230]], { dark: 0.72, color: '#04080e' });
  atcHudTop(k, { status: 'IFR · PRETZEL ONLY' });
  thrillerLook(k, { grade: 'tealOrange', amount: 0.5, bars: 2.39 });
}

// 126.0 - 136.0: Act 5.3 — THE SHOWSTOPPER: 2.39 Bullet-Time Zero-Visibility Touchdown!
function shotBulletTimeTouchdown(k) {
  const u = k.p(126.0, 136.0, 'linear');
  asset('shot.bullet-time').run(k, {
    start: 126.0,
    freeze: 126.4,
    aperture: 10,
    bars: true,
    moves: [
      [0, [640, 360, 40, -2]],
      [3.5, [490, 350, 200, 3]],
      [7.0, [740, 345, 160, -3]],
      [10.0, [640, 360, 80, 0]]
    ],
    notes: [
      { text: 'PIGEON ONE (GEAR DOWN)', x: 475, y: 390, z: 980, from: 0.8, to: 4.0, side: 1 },
      { text: 'FRY-01 (0.4 SEC LEFT)', x: 485, y: 500, z: 980, from: 3.4, to: 7.0, side: 1 },
      { text: 'SWEEP-9 BRISTLES', x: 760, y: 465, z: 950, from: 5.8, to: 9.2, side: -1 }
    ],
    planes: [
      {
        z: 1180,
        draw: kk => {
          kk.layer({ x: 640, y: 360, scale: 1.32 }, () =>
            kk.layer({ x: -640, y: -360 }, () => parkTowerBackdrop(kk, { dusk: 0.55, fog: 0.52, includeTower: false }))
          );
        }
      },
      {
        z: 980,
        draw: kk => {
          goldenFrenchFry(kk, 480, 505, { scale: 1.45, rot: -4, gleam: true });
          cityPigeon(kk, 465, 428, { scale: 1.45, bank: -6, gearDown: true, goggles: true, callsign: 'PIG-01' });
        }
      },
      {
        z: 950,
        draw: kk => {
          streetSweeper(kk, 875, 505, { scale: 1.32, lights: true });
        }
      }
    ]
  });
  k.flare(480, 498, { color: AMBER, alpha: 0.55 * (0.6 + 0.4 * Math.sin(u * Math.PI * 3)), width: 620 });
  thrillerLook(k, { grade: 'golden', amount: 0.3, bars: 2.39 });
}

// 136.0 - 142.0: Act 5.4 — Touchdown Snag & Vertical Climb over the Sweeper!
function shotHeroicLiftoff(k) {
  const u = k.p(136.0, 142.0, 'out');
  parkTowerBackdrop(k, { dusk: 0.45, fog: mix(0.45, 0.05, u), includeTower: false });
  streetSweeper(k, mix(820, 420, u), 505, { scale: 1.25, lights: true });
  // Pigeon One snags the fry and rockets vertically over the beacon!
  cityPigeon(k, mix(465, 920, u), mix(435, 130, u), {
    scale: 1.32,
    bank: -32,
    flapSpeed: 24,
    carryingFry: true,
    goggles: true,
    callsign: 'PIG-01'
  });
  asset('shot.speed-lines').run(k, { start: 136.0, end: 139.2, x: 640, y: 310, mode: 'radial', color: '#fff3b0', count: 65 });
  asset('shot.confetti-rain').run(k, { start: 137.4, count: 110 });
  atcHudTop(k, { status: 'TOUCHDOWN CONFIRMED' });
  thrillerLook(k, { grade: 'golden', amount: 0.36 });
}

// 142.0 - 148.5: Epilogue — Golden-Hour Salute at Bench Tower as Pigeon One flies past
function shotVictorySalute(k) {
  const u = k.p(142.0, 148.5, 'linear');
  k.stage3d({ x: 640, y: 355, z: mix(50, -10, u), lens: 1000, focus: 1000 }, [
    {
      z: 1080,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.15 }, () =>
          k.layer({ x: -640, y: -360 }, () => parkTowerBackdrop(k, { dusk: 0.72, includeTower: false }))
        );
      }
    },
    {
      z: 990,
      draw: () => {
        benchTowerRig(k, 310, 508, { scale: 1.1 });
        k.actor('c', 310, 485, 0.88, { motion: 'salute', from: 142.2, emotion: 'triumphant' });
        k.actor('m', 530, 520, 0.88, { motion: 'salute', from: 142.4, emotion: 'warm' });
        k.actor('k', 745, 520, 0.88, { motion: 'celebrate', from: 142.2, emotion: 'excited', flip: true });
        k.actor('p', 960, 520, 0.88, { motion: 'nod', from: 143.0, emotion: 'warm', flip: true });
        cityPigeon(k, mix(120, 1180, u), 175 - Math.sin(u * Math.PI) * 40, {
          scale: 1.05,
          bank: -6,
          carryingFry: true,
          goggles: true,
          callsign: 'PIG-01'
        });
      }
    }
  ]);
  k.godrays(640, 80, { color: '#ffd88a', alpha: 0.28 });
  atcHudTop(k, { status: 'SECTOR CLEAR' });
  thrillerLook(k, { grade: 'golden', amount: 0.42 });
}

// 148.5 - 158.0: Credits Card with explicit FICTION · SYNTHETIC disclosure
function shotCreditsCard(k) {
  const u = k.p(148.5, 158.0, 'linear');
  k.bg(k.lin(0, 0, W, H, '#081018', '#112233', '#070d14'));
  k.grid({ gap: 56, color: '#39ff8810', width: 1, dx: u * 30 });

  const a = k.inOut(148.5, 158.0, 0.6, 0.6);
  k.layer({ alpha: a }, () => {
    k.text('TOWER CONTROL: PIGEON ONE', 640, 155, { size: 54, font: 'Anton', fill: AMBER });
    k.rect(390, 180, 500, 4, RADAR_GREEN);

    const rows = [
      'COMMANDER CLIVE — BENCH TOWER CHIEF',
      'MATTHEW — PRETZEL RADAR OFFICER',
      'KYLE — BREADSTICK GROUND MARSHALLER',
      'WARDEN MARCHETTI — PARK SANITATION',
      'PIGEON ONE — HEAVY CRINKLE CARGO'
    ];
    rows.forEach((r, i) => {
      k.text(r, 640, 245 + i * 44, { size: 22, font: 'DejaVu Sans Mono', fill: PAPER });
    });

    k.rr(465, 488, 350, 44, 8, '#0b1824', { stroke: AMBER, width: 2 });
    k.text('FICTION · SYNTHETIC', 640, 518, { size: 22, font: 'Archivo Black', fill: AMBER });
  });
  k.vignette(0.5);
  k.grain(0.08);
}

// 158.0 - 165.0: Post-Credits Stinger — A Dropped Onion Ring lands on Runway 28!
function shotOnionRingStinger(k) {
  const ringY = mix(140, 496, ease.bounce(clamp(k.p(158.4, 159.8))));
  const scene = kk => {
    parkTowerBackdrop(kk, { dusk: 0.85, includeTower: false });
    benchTowerRig(kk, 270, 505, { scale: 1.05 });
    kk.actor('c', 270, 480, 0.88, { motion: kk.t > 160.2 ? 'point' : 'idle', from: 160.2, emotion: 'confident' });
    droppedOnionRing(kk, 780, ringY, { scale: 1.45 });
    pretzelRadarScreen(kk, 1050, 215, 105, {
      alert: kk.t > 160.0,
      bitten: true,
      blips: [{ id: 'RING-28', a: 1.2, d: 0.25 }]
    });
    atcHudTop(kk, { status: kk.t > 160.0 ? 'NEW CONTACT: RWY 28' : 'DUSK WATCH', alert: kk.t > 160.0 });
    thrillerLook(kk, { grade: 'night', amount: 0.25, bars: 1.85 });
  };

  if (k.t < 162.7) {
    scene(k);
  } else {
    asset('shot.end-iris').run(k, {
      start: 162.7,
      scene,
      x: 780,
      y: 496,
      title: 'THE END',
      sub: 'Runway 28 open.',
      close: 0.75
    });
  }
}

const SHOTS = [
  [0.0, shotColdOpenDrop],
  [4.2, shotColdOpenBinoculars],
  [8.0, shotTitleStrips],
  [10.6, shotTitleCard],
  [15.0, shotTowerBriefing],
  [22.0, shotPretzelRadarInsert],
  [28.0, shotRushHourButton],
  [33.0, shotStrollerHolding],
  [41.0, shotKyleAndWarden],
  [48.0, shotSplitComms],
  [56.0, shotFountainCrosswind],
  [64.0, shotCliveCrabVector],
  [72.0, shotFountainGoAround],
  [82.0, shotRedAlertRadar],
  [89.0, shotVertigoClive],
  [96.0, shotVersusSplit],
  [103.0, shotDogfightDecoy],
  [110.0, shotSweeperZeroVis],
  [118.0, shotInstrumentsOnly],
  [126.0, shotBulletTimeTouchdown],
  [136.0, shotHeroicLiftoff],
  [142.0, shotVictorySalute],
  [148.5, shotCreditsCard],
  [158.0, shotOnionRingStinger]
];

export default defineFilm({
  id: 'pigeon-air-traffic',
  title: 'TOWER CONTROL: PIGEON ONE',
  tagline: 'One dropped french fry. Fourteen incoming flocks. Zero mercy.',
  seconds: 165,
  cast: {
    c: person('character.commander-reyes', 'Commander Clive'),
    m: person('character.matthew-carry-on', 'Matthew'),
    k: person('character.kyle-carry-on', 'Kyle'),
    p: person('character.officer-marchetti', 'Warden Marchetti')
  },
  lines: [
    { from: 0.5, to: 3.8, who: null, text: '11:42 a.m. Central Park Bench. Sector One.' },
    { from: 4.3, to: 7.9, who: 'c', text: 'Visual confirmed. One crinkle fry on Runway 27.' },
    { from: 15.2, to: 18.8, who: 'c', text: 'People, this is what we trained on park benches for.' },
    { from: 19.0, to: 21.8, who: 'k', text: 'Breadstick wands are hot, Commander!' },
    { from: 22.2, to: 27.2, who: 'm', text: 'Pretzel radar shows fourteen pigeons inbound from the deli.' },
    { from: 27.6, to: 30.3, who: 'm', text: 'Could we just let them share the fry?' },
    { from: 30.6, to: 33.9, who: 'c', text: 'Sharing is anarchy. Engaging Rush Hour Protocol.' },
    { from: 34.3, to: 39.8, who: 'c', text: 'Pigeon One, Pigeon Four: hold at 400 feet above the stroller.' },
    { from: 41.4, to: 44.3, who: 'k', text: 'Stroller rolling through Taxiway Alpha!' },
    { from: 44.5, to: 48.0, who: 'p', text: 'Tower, Street Sweeper Nine leaves in ninety seconds.' },
    { from: 48.3, to: 51.5, who: 'c', text: 'Matthew, read Pigeon One’s bearing off the pretzel.' },
    { from: 51.8, to: 55.6, who: 'm', text: 'Slight problem. I got hungry and ate Northeast.' },
    { from: 56.4, to: 62.0, who: 'c', text: 'Fountain crosswinds hitting twenty-eight knots! Windsock is horizontal!' },
    { from: 64.2, to: 68.4, who: 'c', text: 'Pigeon Four, crab fourteen degrees right into the mist!' },
    { from: 68.7, to: 71.8, who: 'c', text: 'Hold your wingtip above the bronze cherub!' },
    { from: 72.8, to: 76.4, who: 'm', text: 'Too much fountain spray! He is losing lift!' },
    { from: 76.8, to: 81.4, who: 'c', text: 'Abort! Go around, Pigeon Four! Pigeon One, you are cleared.' },
    { from: 82.4, to: 87.6, who: 'm', text: 'Red alert! Massive coastal contact violating Class-B airspace!' },
    { from: 89.4, to: 94.4, who: 'c', text: 'No transponder. No flight plan. That is a rogue seagull.' },
    { from: 96.4, to: 102.0, who: null, text: 'Three pounds of harbor arrogance versus one fearless city pigeon.' },
    { from: 103.3, to: 106.7, who: 'k', text: 'Launching decoy pretzel crumb! Take the bait!' },
    { from: 107.0, to: 109.9, who: 'c', text: 'Airspace clear! Pigeon One, dive now!' },
    { from: 110.4, to: 116.0, who: 'p', text: 'Sweeper Nine on the path! Visibility dropping to zero!' },
    { from: 118.2, to: 122.4, who: 'c', text: 'Forget the binoculars. We are flying on pretzel instruments.' },
    { from: 122.7, to: 125.9, who: 'c', text: 'Drop landing gear, Pigeon One. Trust my voice.' },
    { from: 126.8, to: 131.6, who: 'c', text: 'Three feet. Two feet. Bristles closing at ten knots.' },
    { from: 132.0, to: 135.8, who: 'c', text: 'Flare wings now... snag the fry and pull up!' },
    { from: 136.4, to: 141.2, who: 'k', text: 'Touchdown and liftoff! He cleared the beacon with the fry!' },
    { from: 142.5, to: 148.0, who: 'c', text: 'Outstanding airmanship, Pigeon One. Runway 27 is officially closed.' },
    { from: 159.3, to: 162.6, who: 'c', text: 'Tower to all flocks. Onion ring on Runway 28.' }
  ],
  draw(k) {
    k.captionStyle = { y: 654, size: 30, bg: '#081018dc', fill: PAPER, accent: AMBER };
    let shot = SHOTS[0][1];
    for (const [at, fn] of SHOTS) if (k.t >= at) shot = fn;
    shot(k);
    k.wipe(15.0, { type: 'slide', color: '#070e15', dur: 0.25 });
    k.wipe(82.0, { type: 'flash', color: '#ff3333', dur: 0.22 });
    k.wipe(110.0, { type: 'slide', color: '#14181e', dur: 0.26 });
  },
  sound(s) {
    // Continuous ambient park/weather beds across the entire 165.0s runtime (zero silent gaps!)
    s.bed('amb_outdoor_park', 0, 56.0, 0.24);
    s.bed('wind_storm', 56.0, 82.0, 0.28);
    s.bed('amb_outdoor_park', 82.0, 110.0, 0.22);
    s.bed('wind_breeze', 110.0, 142.0, 0.26);
    s.bed('amb_outdoor_park', 142.0, 165.0, 0.24);

    // 0 - 8.0: Cold open suspense + fry drop impact
    s.music(asset('music.war-room').tune, { from: 0, to: 8.0, gain: 0.44, fadeOut: 0.2 });
    s.q('whoosh_fast', 0.6, { gain: 0.42 });
    s.q('impact_thud', 2.0, { gain: 0.55, rate: 1.15 });
    s.q('radio_squelch', 4.3, { gain: 0.45 });

    // 8.0 - 15.0: Title montage & main aviation fanfare
    s.music(asset('music.fanfare-small').tune, { from: 8.0, to: 15.0, gain: 0.55, fadeOut: 0.25 });
    s.q('whoosh_fast', 8.1, { gain: 0.35 });
    s.q('impact_boom', 10.7, { gain: 0.52 });

    // 15.0 - 33.0: Act 1 Bench Tower & Pretzel Radar
    s.music(TOWER_THEME, { from: 15.0, to: 33.0, gain: 0.46, fadeIn: 0.2, fadeOut: 0.2 });
    s.q('sonar_ping', 22.4, { gain: 0.45 });
    s.q('sonar_ping', 24.4, { gain: 0.4, rate: 1.1 });
    s.q('sonar_ping', 26.4, { gain: 0.4, rate: 1.18 });
    s.q('impact_thud', 31.2, { gain: 0.65, rate: 0.9 });
    s.q('whistle_blow', 31.4, { gain: 0.35 });

    // 33.0 - 56.0: Act 2 Stroller Holding Pattern & Split Comms
    s.music(asset('music.action-ostinato').tune, { from: 33.0, to: 56.0, gain: 0.46, fadeOut: 0.2 });
    s.q('whoosh_fast', 41.1, { gain: 0.48 });
    s.q('radio_squelch', 44.5, { gain: 0.42 });
    s.q('radio_squelch', 48.3, { gain: 0.38 });
    s.q('music_comedy_punctuation', 51.7, { gain: 0.48 });

    // 56.0 - 82.0: Act 3 Fountain Crosswind Emergency
    s.music(asset('music.panic-strings').tune, { from: 56.0, to: 82.0, gain: 0.48, fadeOut: 0.25 });
    s.q('impact_metal_clang', 66.6, { gain: 0.45, rate: 0.85 });
    asset('sound.splash-down').cue(s, 75.8, { gain: 0.55 });
    s.q('whoosh_fast', 77.2, { gain: 0.5 });

    // 82.0 - 110.0: Act 4 Rogue Seagull in Class-B Airspace
    asset('sound.alarm-red-alert').cue(s, 82.1, { gain: 0.55 });
    s.music(asset('music.military-mobilise').tune, { from: 82.0, to: 110.0, gain: 0.48, fadeOut: 0.25 });
    asset('sound.monster-honk').cue(s, 90.2, { gain: 0.58 });
    s.q('sub_drop', 96.0, { gain: 0.55 });
    asset('sound.honk-flock').cue(s, 104.6, { gain: 0.5 });
    s.q('whoosh_fast', 107.2, { gain: 0.45 });

    // 110.0 - 142.0: Act 5 Zero-Visibility Sweeper & Bullet-Time Touchdown Showstopper
    s.q('truck_rev', 110.4, { gain: 0.52 });
    s.music(ZERO_VIS_SCORE, { from: 110.0, to: 142.0, gain: 0.52, fadeIn: 0.2, fadeOut: 0.3 });
    s.q('sonar_ping', 119.0, { gain: 0.42 });
    s.q('sonar_ping', 122.0, { gain: 0.42, rate: 1.15 });
    s.q('sub_drop', 126.0, { gain: 0.62 });
    s.q('whoosh_slow', 129.0, { gain: 0.38 });
    s.q('whoosh_slow', 132.5, { gain: 0.38 });
    s.q('riser_short', 134.8, { gain: 0.45 });
    s.q('impact_boom', 136.0, { gain: 0.55 });
    asset('sound.crowd-ovation').cue(s, 136.8, { gain: 0.58 });

    // 142.0 - 158.0: Victory Salute & Credits
    s.music(asset('music.warm-resolution').tune, { from: 142.0, to: 158.0, gain: 0.48, fadeIn: 0.25, fadeOut: 0.35 });

    // 158.0 - 165.0: Post-Credits Onion Ring Stinger (continuous music & SFX all the way to 165.0s!)
    s.music(STINGER_OUTRO, { from: 158.0, to: 165.0, gain: 0.46, fadeIn: 0.15, fadeOut: 0.25 });
    s.q('impact_thud', 159.4, { gain: 0.52, rate: 1.1 });
    s.q('sonar_ping', 160.1, { gain: 0.48, rate: 1.2 });
    s.q('radio_squelch', 160.2, { gain: 0.42 });
  }
});
