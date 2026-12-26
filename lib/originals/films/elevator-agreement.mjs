// THE ELEVATOR AGREEMENT: Fourteen floors. Zero eye contact.
// A Cold War diplomatic thriller about two polite strangers negotiating elevator etiquette.
import { defineFilm, rig, ease, clamp, mix } from '../cine.mjs';
import { place } from '../../assets/index.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import {
  brassDoors,
  floorDial,
  diplomaticCabin,
  neutralZoneMap,
  defconMeter,
  redPhoneConsole,
  buttonPanel,
  hoverHand,
  treatyCard,
  traceArrow,
  corridorOutside
} from './elevator-agreement-art.mjs';

const SERIF = 'GFS Baskerville';
const MONO = 'DejaVu Sans Mono';
const GOLD = '#e6c267';
const CREAM = '#f5ecd7';
const CRIMSON = '#d9382e';

const CAPTION_STYLE = { fill: CREAM, accent: GOLD, bg: '#0d1318dc' };

// Oversize cabin on a far stage3d plane so dolly/vertigo never exposes edges.
function cabinPlane(k, opts) {
  return {
    z: 1800,
    draw: () => k.layer({ x: 640, y: 360, scale: 1.85 }, () =>
      k.layer({ x: -640, y: -360 }, () => diplomaticCabin(k, opts))
    )
  };
}

function accordTimer(k, elapsedSec) {
  const s = Math.max(0, Math.floor(elapsedSec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  k.rr(1022, 18, 234, 34, 5, '#0d1318cc', { stroke: GOLD, width: 1.8 });
  k.text(`ACCORD  ${mm}:${ss}`, 1139, 41, {
    size: 16, font: MONO, weight: 700, fill: GOLD, small: true, quiet: true
  });
}

function calloutBox(k, x, y, title, value, { color = GOLD, alpha = 1 } = {}) {
  if (alpha <= 0.01) return;
  k.layer({ x, y, alpha }, () => {
    const w = Math.max(k.measure(title, { size: 15, font: MONO }), k.measure(value, { size: 22, font: MONO })) + 32;
    k.rr(-w / 2, -32, w, 62, 6, '#0b1218e8', { stroke: color, width: 2.5 });
    k.text(title, 0, -10, { size: 15, font: MONO, weight: 700, fill: '#b8c8d0', small: true, quiet: true });
    k.text(value, 0, 18, { size: 22, font: MONO, weight: 700, fill: color });
  });
}

// =========================================================================
// SHOTS
// =========================================================================

// 0.0 - 9.0s: Cold open at Lobby (Floor 1)
function coldOpen(k) {
  if (k.on(0, 3.2)) {
    // Brass doors part open at Lobby; Matthew & Kyle step in from opposite edges
    const open = k.p(0.2, 1.4, 'inOut');
    const stepIn = k.p(1.0, 3.0, 'out');
    k.stage3d({ z: k.tween(0, 3.2, -30, 50, 'inOut'), y: 360 }, [
      cabinPlane(k, {
        floor: 1,
        open,
        outside: () => {
          k.rect(0, 0, 1280, 720, '#d8d2c0');
          k.layer({ x: 640, y: 610, scale: 0.56 }, () =>
            k.layer({ x: -640, y: -720 }, () => place(k, 'set.tech-reception', 640, 720))
          );
        }
      }),
      {
        z: 1020,
        draw: () => {
          k.actor('m', mix(240, 440, stepIn), 682, 1.18, { motion: stepIn < 0.85 ? 'walk' : 'idle', emotion: 'confident', from: 1.0 });
          k.actor('k', mix(1040, 840, stepIn), 682, 1.18, { motion: stepIn < 0.85 ? 'walk' : 'idle', emotion: 'neutral', flip: true, from: 1.1 });
        }
      }
    ]);
  } else if (k.on(3.2, 6.2)) {
    // Doors close; both immediately snap gaze straight up to Floor 1 dial
    const open = 1 - k.p(3.2, 4.4, 'inOut');
    k.stage3d({ z: k.tween(3.2, 6.2, 40, 110, 'inOut'), y: 350 }, [
      cabinPlane(k, { floor: 1, open }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 420, 688, 1.24, { motion: 'arms-folded', emotion: 'deadpan', gaze: 'up' });
          k.actor('k', 860, 688, 1.24, { motion: 'idle', emotion: 'deadpan', gaze: 'up', flip: true });
        }
      }
    ]);
  } else {
    // 6.2 - 9.0s: Split-focus close-up: glowing Floor 1 dial + deadpan eyes locked upward
    k.bg('#1a0e08');
    k.plate(() => diplomaticCabin(k, { floor: 1 }), { blur: 8 });
    k.actor('m', 310, 1160, 2.35, { motion: 'deadpan', emotion: 'deadpan', gaze: 'up', shadow: false });
    k.actor('k', 970, 1160, 2.35, { motion: 'deadpan', emotion: 'deadpan', gaze: 'up', flip: true, shadow: false });
    floorDial(k, 640, 250, { floor: 1, scale: 1.55 });
  }
  accordTimer(k, Math.max(0, k.t - 3.2));
  k.grade('tealOrange', 0.45);
}

// 9.0 - 15.0s: Designed Title Sequence
function titleSequence(k) {
  const shut = k.p(9.0, 9.65, 'expoIn');
  k.bg('#140d09');
  brassDoors(k, { open: 1 - shut, x: 0, y: 0, w: 1280, h: 720 });
  // Dark vignette center panel for high-contrast gold typography
  const panelA = k.p(9.6, 10.1, 'out');
  k.rr(160, 128, 960, 444, 10, '#0e1419e6', { stroke: GOLD, width: 4, alpha: panelA });
  k.rr(174, 142, 932, 416, 6, null, { stroke: '#d4af5555', width: 2, alpha: panelA });

  // Sweeping Art-Deco dial emblem at top of title card
  const sweepFloor = k.tween(9.7, 13.8, 1, 14, 'inOut');
  k.layer({ alpha: panelA }, () => floorDial(k, 640, 224, { floor: sweepFloor, scale: 0.72 }));

  k.kinetic('THE ELEVATOR', 640, 344, {
    start: 9.8, by: 'word', stagger: 0.16, style: 'rise',
    size: 86, font: 'Anton', weight: 400, fill: GOLD, tracking: 8, end: 15.0
  });
  k.kinetic('AGREEMENT', 640, 434, {
    start: 10.2, by: 'char', stagger: 0.06, style: 'blur',
    size: 92, font: 'Anton', weight: 400, fill: CREAM, tracking: 14, end: 15.0
  });
  k.text('Fourteen floors. Zero eye contact.', 640, 496, {
    size: 32, font: 'Lora', italic: true, weight: 400, fill: '#e8d5a8',
    alpha: k.p(11.1, 11.7)
  });
  k.text('GENEVA LIFT PROTOCOL  ·  FLOORS 1–14', 640, 540, {
    size: 19, font: MONO, weight: 700, fill: '#c87d55', tracking: 4,
    alpha: k.p(11.9, 12.4)
  });
}

// 15.0 - 25.0s: Act 1 — Article I (Gaze Protocol, Floors 1 -> 6)
function act1Gaze(k) {
  const fl = k.keys([
    [15.0, 1], [19.0, 4], [21.6, 4], [22.4, 6], [25.0, 6]
  ], 'linear');

  if (k.on(15.0, 19.0)) {
    // Rack focus from brass floor dial down to diplomats + Article I parchment
    const focus = k.keys([[15.0, 1750], [16.8, 1750], [18.4, 1000]]);
    k.stage3d({ z: k.tween(15.0, 19.0, 20, 90, 'inOut'), focus, aperture: 22 }, [
      cabinPlane(k, { floor: fl }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 240, 688, 1.2, { motion: 'idle', emotion: 'deadpan', gaze: 'up' });
          k.actor('k', 1040, 688, 1.2, { motion: 'idle', emotion: 'deadpan', gaze: 'up', flip: true });
        }
      }
    ]);
    const cardU = k.inOut(15.2, 18.9, 0.35, 0.25, 'out');
    k.layer({ x: 640, y: 272, scale: 0.84 * (0.9 + 0.1 * cardU), alpha: cardU }, () =>
      treatyCard(k, 0, 0, {
        article: 'ARTICLE I',
        heading: 'GAZE PROTOCOL',
        body: 'Stare strictly at the brass floor dial.',
        sealProgress: k.p(15.6, 16.2)
      })
    );
  } else {
    // 19.0 - 25.0s: Climbing Floor 4 -> 6 with crisp brass dial inset & rigid stares
    const push = k.p(19.0, 25.0, 'linear');
    k.stage3d({ z: mix(60, 150, push), y: 345 }, [
      cabinPlane(k, { floor: fl }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 400, 700, 1.32, { motion: 'arms-folded', emotion: 'confident', gaze: 'up' });
          k.actor('k', 880, 700, 1.32, { motion: 'idle', emotion: 'deadpan', gaze: 'up', flip: true });
        }
      }
    ]);
    // Magnified Art-Deco dial overlay top-center
    floorDial(k, 640, 134, { floor: fl, scale: 0.92 });
  }
  accordTimer(k, k.t - 3.2);
  k.grade('tealOrange', 0.4);
}

// 25.0 - 35.0s: Act 1 — Article II (64 cm Neutral Zone overhead summit map)
function act1NeutralZone(k) {
  const prog = k.p(25.3, 27.6, 'out');
  const shift = k.p(32.5, 34.5, 'inOut');
  k.cam({ zoom: k.tween(25.0, 35.0, 1.0, 1.06, 'linear') }, () => {
    neutralZoneMap(k, { progress: prog, shift });
  });
  accordTimer(k, k.t - 3.2);
}

// 35.0 - 51.0s: Act 2 — Crisis at Floor 7 ("Crazy weather")
function act2Crisis(k) {
  if (k.on(35.0, 38.2)) {
    // Floor 7: Kyle coughs and starts to say "Crazy wea—"
    k.stage3d({ z: k.tween(35.0, 38.2, 80, 140, 'inOut'), y: 350 }, [
      cabinPlane(k, { floor: 7 }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 410, 700, 1.32, { motion: 'idle', emotion: 'deadpan', gaze: 'up' });
          k.actor('k', 860, 700, 1.32, { motion: 'nervous', emotion: 'nervous', from: 35.2, flip: true });
        }
      }
    ]);
    floorDial(k, 640, 132, { floor: 7, scale: 0.85 });
  } else if (k.on(38.2, 41.8)) {
    // CRISIS! Dolly zoom (k.vertigo) on Matthew's horrified face + DEFCON Etiquette Meter spiking to 1
    const u = k.p(38.2, 41.6, 'inOut');
    const pulse = 0.5 + 0.5 * Math.sin((k.t - 38.2) * Math.PI * 2.2); // 1.1 Hz gentle pulse (< 2 Hz)
    k.stage3d({ ...k.vertigo(u, { from: 1080, to: 460 }), x: 560, y: 350, roll: mix(0, -5, u), shake: 2.5 }, [
      cabinPlane(k, { floor: 7, alert: true, lightPulse: pulse }),
      {
        z: 1000,
        draw: () => k.actor('m', 470, 1080, 2.25, { motion: 'surprised', emotion: 'angry', from: 38.2, shadow: false })
      }
    ]);
    // DEFCON Etiquette Meter spiking 4 -> 1
    const lvl = k.tween(38.2, 39.4, 4, 1, 'expoOut');
    defconMeter(k, 1030, 310, { level: lvl, scale: 1.02, pulse });
    k.grade('cold', 0.25);
  } else if (k.on(41.8, 46.5)) {
    // 3-panel diplomatic hotline split screen: Matthew | Red Phone | Kyle
    const pulse = 0.5 + 0.5 * Math.sin((k.t - 41.8) * Math.PI * 2.0); // 1.0 Hz
    k.split([
      {
        pts: [[0, 0], [430, 0], [390, 720], [0, 720]],
        draw: () => {
          k.bg('#1c100a');
          k.plate(() => diplomaticCabin(k, { floor: 7, alert: true, lightPulse: pulse }), { blur: 6 });
          k.actor('m', 210, 1140, 2.35, { motion: 'argue', emotion: 'angry', from: 41.8, shadow: false });
        }
      },
      {
        pts: [[430, 0], [850, 0], [890, 720], [390, 720]],
        draw: () => {
          k.bg('#141b20');
          k.rect(390, 0, 500, 720, k.rad(640, 340, 360, '#5a1612', '#12181e'));
          redPhoneConsole(k, 640, 360, { ring: k.t < 45.2, scale: 1.15 });
          k.text('SMALL TALK ALERT', 640, 140, { size: 30, font: MONO, weight: 700, fill: '#ff6a5a' });
          k.text('FLOOR 7  ·  ARTICLE III', 640, 182, { size: 20, font: MONO, fill: GOLD });
        }
      },
      {
        pts: [[850, 0], [1280, 0], [1280, 720], [890, 720]],
        draw: () => {
          k.bg('#1c100a');
          k.plate(() => diplomaticCabin(k, { floor: 7, alert: true, lightPulse: pulse }), { blur: 6 });
          k.actor('k', 1070, 1140, 2.35, { motion: 'hands-up', emotion: 'nervous', from: 41.8, flip: true, shadow: false });
        }
      }
    ], { gap: 8, color: GOLD });
  } else {
    // 46.5 - 51.0s: Crisis averted! Dial climbs 8 -> 9 -> 10, DEFCON drops back to 5
    const fl = k.keys([[46.5, 8], [47.2, 9], [49.8, 9], [51.0, 10]], 'linear');
    k.stage3d({ z: k.tween(46.5, 51.0, 90, 40, 'out'), y: 355 }, [
      cabinPlane(k, { floor: fl }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 400, 690, 1.24, { motion: 'idle', emotion: 'confident', gaze: 'up' });
          k.actor('k', 880, 690, 1.24, { motion: 'idle', emotion: 'shy', gaze: 'up', flip: true });
        }
      }
    ]);
    defconMeter(k, 1040, 230, { level: k.tween(46.5, 47.6, 1, 5, 'out'), scale: 0.72 });
    const stampU = k.inOut(47.0, 50.6, 0.25, 0.25, 'back');
    if (stampU > 0.01) {
      k.layer({ x: 260, y: 210, scale: stampU, rot: -7 }, () => {
        k.rr(-170, -34, 340, 68, 8, '#0f241be8', { stroke: '#44d68c', width: 4 });
        k.text('CRISIS AVERTED', 0, 12, { size: 32, font: MONO, weight: 700, fill: '#44d68c' });
      });
    }
    floorDial(k, 640, 128, { floor: fl, scale: 0.8 });
  }
  accordTimer(k, k.t - 3.2);
}

// 51.0 - 70.0s: SHOWSTOPPER — Floor 11 Jogger at 18m & 2.39 Bullet-Time via k.atTime()
function showstopperBulletTime(k) {
  // Smoothly tighten letterbox into 2.39 widescreen epic ratio
  const ratio = k.t < 53.0
    ? mix(16 / 9, 2.39, k.p(51.0, 52.8, 'inOut'))
    : k.t > 68.2
      ? mix(2.39, 16 / 9, k.p(68.2, 70.0, 'inOut'))
      : 2.39;

  if (k.on(51.0, 55.0)) {
    // Doors open at Floor 11; jogger spotted 18 metres down the hall!
    const open = k.p(51.1, 52.2, 'out');
    k.stage3d({ z: k.tween(51.0, 55.0, 20, 130, 'inOut'), y: 350 }, [
      cabinPlane(k, {
        floor: 11,
        open,
        outside: () => {
          corridorOutside(k, { showMarkers: true });
          // Jogger waving far down the corridor at 18 M
          k.actor('j', 640, 528, 0.42, { motion: 'big-wave', emotion: 'excited', from: 51.4 });
        }
      }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 340, 710, 1.32, { motion: 'surprised', emotion: 'suspicious', from: 52.0 });
          k.actor('k', 940, 710, 1.32, { motion: 'surprised', emotion: 'nervous', from: 52.2, flip: true });
        }
      }
    ]);
    // Distance callout badge
    if (k.t > 52.0) {
      calloutBox(k, 640, 168, 'CORRIDOR RADAR', 'JOGGER: 18 M', { color: '#ffcf5a', alpha: k.p(52.0, 52.5) });
    }
  } else if (k.on(55.0, 66.0)) {
    // 2.39 BULLET-TIME SHOWSTOPPER!
    // Compute ALL real-timeline progress & orbit camera values BEFORE entering k.atTime!
    const realT = k.t;
    const btU = k.p(55.0, 66.0, 'linear');
    const orbitX = 640 + Math.sin(btU * Math.PI * 1.45) * 145;
    const orbitY = 360 + Math.cos(btU * Math.PI * 1.2) * 24;
    const orbitZ = mix(-40, 140, Math.sin(btU * Math.PI));
    const orbitRoll = Math.sin(btU * Math.PI * 2) * 3.8;
    const call1A = k.p(55.4, 56.0) * (1 - k.p(65.4, 66.0));
    const call2A = k.p(58.4, 59.0) * (1 - k.p(65.4, 66.0));
    const call3A = k.p(61.8, 62.4) * (1 - k.p(65.4, 66.0));
    const trace1 = k.p(55.5, 56.8, 'out');
    const trace2 = k.p(58.5, 59.8, 'out');
    const trace3 = k.p(61.9, 63.2, 'out');
    const frozenT = 55.0 + (realT - 55.0) * 0.03; // 3% bullet-time dilation

    k.atTime(frozenT, () => {
      k.stage3d({ x: orbitX, y: orbitY, z: orbitZ, roll: orbitRoll, focus: 920, aperture: 22 }, [
        {
          z: 1850,
          draw: () => k.layer({ x: 640, y: 360, scale: 2.1 }, () =>
            k.layer({ x: -640, y: -360 }, () => {
              corridorOutside(k, { showMarkers: true });
              k.actor('j', 640, 526, 0.56, { motion: 'walk', emotion: 'excited', from: 54.0 });
            })
          )
        },
        {
          z: 1320,
          draw: () => {
            k.actor('k', 240, 930, 1.85, { motion: 'point', emotion: 'nervous', shadow: false });
            k.actor('m', 1040, 930, 1.85, { motion: 'point-left', emotion: 'confident', flip: true, shadow: false });
          }
        },
        {
          z: 960,
          draw: () => buttonPanel(k, 640, 360, {
            scale: 1.08, floor: 11, highlightOpen: true, highlightClose: true
          })
        },
        {
          z: 820,
          draw: () => {
            // Kyle's hand hovering millimetres from DOOR OPEN (left)
            hoverHand(k, 456, 464, { side: -1, scale: 1.05, rot: 8, sleeve: '#5d4a36' });
            // Matthew's hand hovering millimetres from DOOR CLOSE (right)
            hoverHand(k, 824, 464, { side: 1, scale: 1.05, rot: -8, sleeve: '#24384a' });
          }
        }
      ]);
    });

    // Floating Cold War bullet-time telemetry callouts (using pre-computed alphas & traces)
    k.grade('tealOrange', 0.55);
    traceArrow(k, [[340, 200], [550, 250]], trace1, '#ffcf5a', 3, 11);
    calloutBox(k, 224, 192, 'INCOMING TARGET', 'JOGGER ETA: 4.2s', { color: '#ffcf5a', alpha: call1A });

    traceArrow(k, [[940, 196], [740, 248]], trace2, '#7fe3c0', 3, 11);
    calloutBox(k, 1054, 192, 'CORRIDOR GAP', 'DISTANCE: 18 M', { color: '#7fe3c0', alpha: call2A });

    traceArrow(k, [[936, 336], [748, 424]], trace3, '#ff6a5a', 3, 11);
    calloutBox(k, 1050, 330, 'HARDWARE STATUS', 'DOOR CLOSE: UNCONNECTED?', { color: '#ff6a5a', alpha: call3A });
  } else {
    // 66.0 - 70.0s: Real-time snap! Matthew furiously mashes DOOR CLOSE ("I tried! The button is broken!")
    const mash = Math.max(0, Math.sin((k.t - 66.0) * 26));
    k.cam({ zoom: k.tween(66.0, 70.0, 1.04, 1.12, 'out'), shake: 3.0 }, () => {
      k.plate(() => diplomaticCabin(k, { floor: 11, open: 1 - k.p(68.0, 70.0, 'in') }), { blur: 6 });
      buttonPanel(k, 560, 322, { scale: 1.12, floor: 11, closePress: mash, highlightClose: true });
      hoverHand(k, 738 - mash * 22, 430, { side: 1, scale: 1.14, rot: -5, sleeve: '#24384a' });
      k.ring(636, 430, 66.2, { color: CRIMSON, r: 115, dur: 0.45, width: 6 });
      k.ring(636, 430, 67.0, { color: CRIMSON, r: 115, dur: 0.45, width: 6 });
      k.ring(636, 430, 67.8, { color: CRIMSON, r: 115, dur: 0.45, width: 6 });
      k.ring(636, 430, 68.6, { color: CRIMSON, r: 115, dur: 0.45, width: 6 });
    });
  }

  k.letterbox(ratio);
}

// 70.0 - 82.0s: Resolution — Doors shut, Floor 14 chimes, Silent Nod Accord ratified
function resolution(k) {
  if (k.on(70.0, 74.5)) {
    const open = 1 - k.p(70.0, 71.1, 'expoIn');
    const fl = k.keys([[70.0, 11], [71.2, 11], [74.3, 14]], 'inOut');
    k.stage3d({ z: k.tween(70.0, 74.5, 100, 30, 'out'), y: 355 }, [
      cabinPlane(k, {
        floor: fl,
        open,
        outside: () => {
          corridorOutside(k, { showMarkers: false });
          k.actor('j', 640, 635, 1.05, { motion: 'hands-up', emotion: 'exhausted', from: 70.0 });
        }
      }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 400, 690, 1.25, { motion: 'arms-folded', emotion: 'triumphant', gaze: 'up' });
          k.actor('k', 880, 690, 1.25, { motion: 'idle', emotion: 'warm', gaze: 'up', flip: true });
        }
      }
    ]);
    floorDial(k, 640, 134, { floor: fl, scale: 0.88 });
  } else {
    // 74.5 - 82.0s: Floor 14 opens; Silent Nod Accord parchment ratified & synchronized solemn nod
    const open = k.p(74.6, 75.8, 'out');
    k.stage3d({ z: k.tween(74.5, 82.0, 40, 90, 'inOut'), y: 355 }, [
      cabinPlane(k, {
        floor: 14,
        open,
        outside: () => {
          k.rect(0, 0, 1280, 720, '#e8dfc8');
          k.layer({ x: 640, y: 610, scale: 0.56 }, () =>
            k.layer({ x: -640, y: -720 }, () => place(k, 'set.tech-reception', 640, 720))
          );
        }
      }),
      {
        z: 1000,
        draw: () => {
          k.actor('m', 230, 694, 1.22, { motion: 'nod', emotion: 'confident', from: 76.2 });
          k.actor('k', 1050, 694, 1.22, { motion: 'nod', emotion: 'warm', from: 76.2, flip: true });
        }
      }
    ]);
    const cardU = k.inOut(74.8, 81.8, 0.4, 0.3, 'out');
    k.layer({ x: 640, y: 274, scale: 0.86 * (0.9 + 0.1 * cardU), alpha: cardU }, () =>
      treatyCard(k, 0, 0, {
        article: 'FLOOR 14  ·  TREATY RATIFIED',
        heading: 'THE SILENT NOD ACCORD',
        body: 'Zero eye contact across fourteen floors.',
        sealProgress: k.p(75.5, 76.2),
        signProgress: k.p(76.2, 78.6, 'inOut'),
        stampText: k.t >= 78.8 ? 'RATIFIED' : ''
      })
    );
  }
  accordTimer(k, Math.min(71.5, k.t - 3.2));
  k.grade('golden', 0.35);
}

// 82.0 - 88.5s: Diplomatic Credits Roll
function creditsRoll(k) {
  k.bg('#0d1216');
  k.layer({ alpha: 0.25 }, () => floorDial(k, 640, 360, { floor: 14, scale: 2.2 }));
  k.credits([
    'THE ELEVATOR AGREEMENT',
    '',
    'STARRING',
    'MATTHEW  ·  DELEGATE LEFT',
    'KYLE  ·  DELEGATE RIGHT',
    'THE JOGGER  ·  18 METRES AWAY',
    '',
    'DIRECTED BY  THE SILENT NOD COMMITTEE',
    'NEUTRAL ZONE SURVEY  ·  64 CM CERTIFIED',
    'DOOR CLOSE BUTTON  ·  UNVERIFIED',
    '',
    'A RizzTV ORIGINAL'
  ], 82.0, 88.5, { size: 30 });
  k.fade(82.0, 82.5);
  k.fade(88.0, 88.5, { out: true });
}

// 88.5 - 96.0s: Post-Credits Stinger — Walking side by side to the exact same coffee shop
function stingerCoffee(k) {
  const walkU = k.p(88.8, 94.8, 'linear');
  k.stage3d({ x: mix(600, 680, walkU), y: 360, z: mix(0, 60, walkU) }, [
    {
      z: 1550,
      draw: () => k.layer({ x: 640, y: 360, scale: 1.65 }, () =>
        k.layer({ x: -640, y: -360 }, () => place(k, 'set.coffee-shop', 640, 720))
      )
    },
    {
      z: 1000,
      draw: () => {
        const mx = mix(340, 500, walkU);
        const kx = mx + 250; // Strict 64 cm shoulder buffer preserved!
        k.actor('m', mx, 688, 1.2, { motion: walkU < 0.85 ? 'walk' : 'idle', emotion: 'deadpan', gaze: 'camera', from: 88.8 });
        k.actor('k', kx, 688, 1.2, { motion: walkU < 0.85 ? 'walk' : 'idle', emotion: 'deadpan', gaze: 'camera', from: 88.8 });
        // Identical takeaway coffee cups on the cafe counter beside them
        place(k, 'prop.takeaway-cups', 920, 470, { scale: 0.9 });
        // Dashed 64 cm neutral-zone buffer reminder between their shoulders
        k.line([[mx + 70, 326], [kx - 70, 326]], '#ffcf5a', 3, { dash: [8, 6] });
        k.rr((mx + kx) / 2 - 44, 290, 88, 28, 5, '#0d1318d8', { stroke: GOLD, width: 2 });
        k.text('64 CM', (mx + kx) / 2, 310, { size: 17, font: MONO, weight: 700, fill: '#ffcf5a', small: true, quiet: true });
      }
    }
  ]);
  k.grade('golden', 0.3);
  k.fade(88.5, 89.0);
  k.fade(95.3, 96.0, { out: true });
}

// =========================================================================
// FILM DEFINITION
// =========================================================================

export default defineFilm({
  id: 'elevator-agreement',
  title: 'THE ELEVATOR AGREEMENT',
  tagline: 'Fourteen floors. Zero eye contact.',
  seconds: 96,
  cast: {
    m: CO.cast.m,
    k: CO.cast.k,
    j: { name: 'The Jogger', emotion: 'excited', rig: rig('1212_athletic_hacker') }
  },
  ads: [],
  lines: [
    { from: 0.8, to: 3.2, who: null, text: 'Lobby. Fourteen floors to go.' },
    { from: 3.5, to: 6.2, who: 'm', text: 'Doors closing. Engage gaze protocol.' },
    { from: 6.5, to: 8.8, who: 'k', text: 'Eyes locked on floor one.' },
    { from: 15.2, to: 18.8, who: null, text: 'Article One: stare strictly at the brass floor dial.' },
    { from: 19.2, to: 22.0, who: 'k', text: 'Floor four. Still no eye contact.' },
    { from: 22.3, to: 25.0, who: 'm', text: 'Floor six. Discipline is holding.' },
    { from: 25.3, to: 28.6, who: null, text: 'Article Two: maintain a 64 cm neutral zone.' },
    { from: 28.9, to: 32.4, who: 'm', text: 'Sixty-four centimetres. Not one millimetre less.' },
    { from: 32.6, to: 35.0, who: 'k', text: 'My briefcase is on the border.' },
    { from: 35.3, to: 37.6, who: 'k', text: 'Floor seven. Crazy wea—' },
    { from: 38.2, to: 41.6, who: 'm', text: 'Stand down! Small talk violates Article Three!' },
    { from: 42.0, to: 45.2, who: 'k', text: 'Retracting weather remark. It was a cough.' },
    { from: 46.6, to: 49.8, who: 'm', text: 'Floor nine. Treaty restored. Keep staring.' },
    { from: 51.2, to: 54.7, who: null, text: 'Floor eleven. Incoming jogger at eighteen metres.' },
    { from: 55.1, to: 58.3, who: 'k', text: 'Eighteen metres. Do we hold the door?' },
    { from: 58.7, to: 62.1, who: 'm', text: 'ETA 4.2 seconds. We would owe him a nod.' },
    { from: 62.5, to: 65.5, who: 'k', text: 'Wait. Is Door Close even connected?' },
    { from: 66.1, to: 69.5, who: 'm', text: 'I tried! The button is broken! So sorry!' },
    { from: 70.2, to: 73.6, who: null, text: 'Doors secured. Ascending to floor fourteen.' },
    { from: 74.6, to: 78.2, who: 'm', text: 'Floor fourteen. The Silent Nod Accord is ratified.' },
    { from: 78.5, to: 81.2, who: 'k', text: 'A pleasure never knowing you.' },
    { from: 89.0, to: 92.2, who: null, text: 'Three minutes later. Same coffee shop.' },
    { from: 92.6, to: 95.6, who: 'm', text: 'Do not look at me. Order the oat latte.' }
  ],

  draw(k) {
    k.captionStyle = CAPTION_STYLE;

    if (k.on(0, 9.0)) coldOpen(k);
    else if (k.on(9.0, 15.0)) titleSequence(k);
    else if (k.on(15.0, 25.0)) act1Gaze(k);
    else if (k.on(25.0, 35.0)) act1NeutralZone(k);
    else if (k.on(35.0, 51.0)) act2Crisis(k);
    else if (k.on(51.0, 70.0)) showstopperBulletTime(k);
    else if (k.on(70.0, 82.0)) resolution(k);
    else if (k.on(82.0, 88.5)) creditsRoll(k);
    else stingerCoffee(k);

    // Subtle film stock vignette
    k.vignette(0.32, '10,8,6');

    // Crisp diplomatic wipes on act boundaries
    k.wipe(15.0, { type: 'slide', color: '#140d09', dur: 0.42 });
    k.wipe(25.0, { type: 'bars', colors: ['#140d09', GOLD, '#1a2d36'], dur: 0.45 });
    k.wipe(35.0, { type: 'slide', color: '#140d09', dur: 0.36 });
    k.wipe(51.0, { type: 'flash', color: '#fff3cf', dur: 0.28 });
    k.wipe(70.0, { type: 'slide', color: '#140d09', dur: 0.38 });
  },

  sound(s) {
    // Continuous subtle elevator cable & shaft hum bed so silence never drops out
    s.bed('sub_hull_hum', 0, 82, 0.12);
    s.bed('amb_restaurant', 88.5, 96, 0.22);

    // 1. Cold Open & Title: Cold War espionage-chamber theme (120 BPM, D minor)
    const spyTheme = {
      bpm: 120,
      chords: 'Dm Gm A7 Dm',
      beatsPerChord: 4,
      drums: { wood: 'x...x...x...x...', shaker: '..x...x...x...x.' },
      drumGain: 0.55,
      parts: [
        { voice: 'pluck', mode: 'arp', octave: 4, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.38, pan: -0.15 },
        { voice: 'bass', mode: 'root', octave: 2, pattern: 'x.......x...x...', gain: 0.5, length: 3 },
        { voice: 'strings', mode: 'chord', octave: 3, pattern: 'x...............', gain: 0.26, length: 14 }
      ],
      melody: [
        { voice: 'piano', notes: 'D5:2 F5:2 A5:4 G5:2 F5:2 E5:4 | G5:2 Bb5:2 A5:4 E5:4 -:4', gain: 0.36, pan: 0.12, loop: true }
      ]
    };
    s.music(spyTheme, { from: 0, to: 15.0, gain: 0.44, fadeIn: 0.3, fadeOut: 0.4 });

    // 2. Act 1 (15 - 35s): Ticking diplomatic summit chamber groove
    const summitGroove = {
      bpm: 120,
      chords: 'Dm Bb Gm A7',
      beatsPerChord: 4,
      drums: { wood: 'x...x...x...x...', hat: 'x.x.x.x.', kick: 'x.......x.......' },
      drumGain: 0.5,
      parts: [
        { voice: 'marimba', mode: 'arp', octave: 4, pattern: 'x..xx..xx..xx...', gain: 0.34, pan: 0.18 },
        { voice: 'bass', mode: 'fifth', octave: 2, pattern: 'x...x...x...x...', gain: 0.46, length: 2 },
        { voice: 'strings', mode: 'chord', octave: 4, pattern: 'x...............', gain: 0.22, length: 14, from: 10 }
      ],
      melody: [
        { voice: 'bell', notes: 'A5:4 -:4 F5:4 -:4 | G5:4 -:4 E5:4 -:4', gain: 0.22, pan: -0.2, loop: true }
      ]
    };
    s.music(summitGroove, { from: 15.0, to: 35.0, gain: 0.42, fadeIn: 0.3, fadeOut: 0.4 });

    // 3. Act 2 Crisis (38 - 51s): High-stakes Cold War brass & timpani pulse
    const crisisScore = {
      bpm: 132,
      chords: 'Dm Ebdim A7 Dm',
      beatsPerChord: 2,
      drums: { boom: 'x.......x.......', snare: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx' },
      drumGain: 0.7,
      parts: [
        { voice: 'brass', mode: 'chord', octave: 3, pattern: 'x...x...x.......', gain: 0.42, length: 2 },
        { voice: 'bass', mode: 'root', octave: 2, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.5, length: 1 }
      ],
      melody: [
        { voice: 'strings', notes: 'D5:2 Eb5:2 D5:2 C#5:2 D5:4 -:4', gain: 0.36, loop: true }
      ]
    };
    s.music(crisisScore, { from: 38.0, to: 46.8, gain: 0.48, fadeIn: 0.1, fadeOut: 0.5 });

    // Brief calm restoration (46.8 - 51.0s)
    s.music(spyTheme, { from: 46.8, to: 51.0, gain: 0.34, fadeIn: 0.3, fadeOut: 0.2 });

    // 4. Bullet-Time Showstopper (51 - 70s): Suspended low-tempo orchestral tension -> frantic finale
    const bulletScore = {
      bpm: 84,
      chords: 'Dm C Bb A7',
      beatsPerChord: 4,
      drums: { boom: 'x...............', wood: '....x.......x...' },
      drumGain: 0.65,
      parts: [
        { voice: 'pad', mode: 'chord', octave: 3, pattern: 'x...............', gain: 0.44, length: 16 },
        { voice: 'sub', mode: 'root', octave: 2, pattern: 'x...............', gain: 0.45, length: 16 },
        { voice: 'bell', mode: 'arp', octave: 5, pattern: 'x...x...x...x...', gain: 0.26, pan: 0.2 }
      ],
      melody: [
        { voice: 'choir', notes: 'A4:8 Bb4:8 | G4:8 A4:8', gain: 0.32, loop: true }
      ]
    };
    s.music(bulletScore, { from: 51.0, to: 66.0, gain: 0.48, fadeIn: 0.2, fadeOut: 0.2 });
    s.music(crisisScore, { from: 66.0, to: 70.2, gain: 0.5, fadeIn: 0.05, fadeOut: 0.3 });

    // 5. Resolution & Credits (70.2 - 88.5s): Dignified diplomatic treaty chord resolution + spy reprise
    const resolutionTheme = {
      bpm: 108,
      chords: 'Dm Gm C F Bb A7 Dm Dm',
      beatsPerChord: 4,
      drums: { wood: 'x...x...x...x...', shaker: '..x...x...x...x.' },
      drumGain: 0.4,
      parts: [
        { voice: 'strings', mode: 'chord', octave: 3, pattern: 'x...............', gain: 0.38, length: 15 },
        { voice: 'piano', mode: 'arp', octave: 4, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.32, pan: -0.15 },
        { voice: 'bass', mode: 'root', octave: 2, pattern: 'x.......x.......', gain: 0.44, length: 6 }
      ],
      melody: [
        { voice: 'brass', notes: 'D4:4 F4:4 A4:8 | G4:4 F4:4 E4:4 A4:4 | D5:12 -:4', gain: 0.3, at: 4.0 }
      ]
    };
    s.music(resolutionTheme, { from: 70.2, to: 88.5, gain: 0.44, fadeIn: 0.3, fadeOut: 1.0 });

    // 6. Stinger (88.5 - 96.0s): Dry deadpan upright-bass & marimba coffee-shop spy coda
    const stingerTune = {
      bpm: 112,
      chords: 'Dm A7 Dm Dm',
      beatsPerChord: 4,
      drums: { snap: '....x.......x...', shaker: 'x.x.x.x.' },
      drumGain: 0.45,
      parts: [
        { voice: 'bass', mode: 'fifth', octave: 2, pattern: 'x...x...x...x...', gain: 0.5, length: 2 },
        { voice: 'pluck', mode: 'chord', octave: 4, pattern: '..x...x...x...x.', gain: 0.32 }
      ],
      melody: [
        { voice: 'marimba', notes: 'D5:2 F5:2 E5:2 D5:2 A4:4 -:4 | D5:4 -:4 D4+A4+D5:8', gain: 0.42 }
      ]
    };
    s.music(stingerTune, { from: 88.5, to: 96.0, gain: 0.44, fadeIn: 0.2, fadeOut: 0.6 });

    // --- Elevator Chimes, Doors, Alarms & Foley SFX ---
    // Lobby door chime & slide
    s.q('microwave_ding', 0.2, { gain: 0.55, rate: 0.76 });
    s.q('whoosh_slow', 0.35, { gain: 0.28, rate: 0.85 });
    s.q('footsteps_walk', 1.1, { gain: 0.32 });
    s.q('door_close', 3.4, { gain: 0.42, rate: 0.85 });
    // Title brass door slam
    s.q('door_slam', 9.55, { gain: 0.55, rate: 0.82 });
    s.q('microwave_ding', 9.8, { gain: 0.45, rate: 0.68 });
    // Article I & II paper/dial ticks
    s.q('paper_rustle', 15.2, { gain: 0.35 });
    s.q('gameshow_wheel_tick', 19.0, { gain: 0.32 });
    s.q('gameshow_wheel_tick', 22.3, { gain: 0.32 });
    s.q('whoosh_fast', 25.0, { gain: 0.32 });
    s.q('clipboard_clack', 25.4, { gain: 0.35 });
    // Floor 7 Crisis: throat clear beat -> stab -> klaxon -> red phone
    s.q('gameshow_wheel_tick', 35.1, { gain: 0.36 });
    s.q('music_suspense_stab', 38.0, { gain: 0.62 });
    s.q('klaxon_alarm', 38.3, { gain: 0.32, to: 41.6 });
    s.q('phone_ring_classic', 42.0, { gain: 0.38, to: 45.0 });
    s.q('impact_thud', 47.0, { gain: 0.45 }); // CRISIS AVERTED stamp
    // Floor 11 Showstopper: elevator chime, door open, sub drop into bullet-time
    s.q('microwave_ding', 51.05, { gain: 0.6, rate: 0.78 });
    s.q('whoosh_slow', 51.2, { gain: 0.3, rate: 0.9 });
    s.q('sub_drop', 55.0, { gain: 0.55 });
    s.q('sonar_ping', 55.5, { gain: 0.28, rate: 1.1 });
    s.q('sonar_ping', 58.6, { gain: 0.28, rate: 1.2 });
    s.q('sonar_ping', 62.0, { gain: 0.28, rate: 0.95 });
    // Frantic DOOR CLOSE button mashing
    for (const bt of [66.2, 66.6, 67.0, 67.4, 67.8, 68.2, 68.6, 69.0]) {
      s.q('light_switch', bt, { gain: 0.5, rate: 1.05 });
    }
    // Doors shut & Floor 14 arrival chime + treaty seal
    s.q('door_close', 70.6, { gain: 0.48, rate: 0.8 });
    s.q('microwave_ding', 74.55, { gain: 0.65, rate: 0.84 });
    s.q('whoosh_slow', 74.7, { gain: 0.28 });
    s.q('paper_rustle', 75.0, { gain: 0.38 });
    s.q('impact_thud', 78.8, { gain: 0.48 }); // RATIFIED stamp
    // Stinger coffee shop footsteps & cup set down
    s.q('footsteps_walk', 89.0, { gain: 0.3 });
    s.q('cup_set_down', 94.2, { gain: 0.4 });
  }
});
