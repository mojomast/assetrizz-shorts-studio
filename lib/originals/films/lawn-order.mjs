// HOA: LAWN ORDER — a 1990s prime-time TV courtroom & police procedural crime drama
// investigating a single blade of Kentucky bluegrass measured at 3.18 inches.
import { defineFilm, clamp, mix, ease } from '../cine.mjs';
import { asset, place } from '../../assets/index.mjs';
import {
  proceduralSlate,
  crimeTape,
  hoaSign,
  suburbanCrimeScene,
  macroCaliperScene,
  exhibitMailbox,
  evidenceBag,
  courtroomBench,
  gavelRig,
  rainLogDocument,
  spotlightTelemetry,
  stingerDandelion
} from './lawn-order-art.mjs';

const INK = '#12161c';
const YELLOW = '#f2c94c';
const RED = '#d9362b';
const PAPER = '#f4f6f8';

const person = (id, name) => {
  const a = asset(id);
  return { name: name ?? a.name, rig: a.rig };
};

// ---- house look ----------------------------------------------------------
function proceduralLook(k, { indoor = false, bars = 1.85, vig = 0.54 } = {}) {
  if (indoor) {
    k.grade('golden', 0.28);
    k.grade('bleach', 0.24);
  } else {
    k.grade('bleach', 0.42);
    k.grade('cold', 0.26);
  }
  k.vignette(vig);
  k.grain(0.11);
  if (bars) k.letterbox(bars);
}

const push = (k, from, to, a, b) => mix(a, b, k.p(from, to, 'linear'));

// ---- shots ---------------------------------------------------------------

// 0.0 - 5.6: Cold Open 1 — Early morning suburban crime scene with yellow HOA tape
function coldOpenWide(k) {
  const u = k.p(0, 5.6, 'linear');
  k.stage3d({ x: mix(620, 650, u), y: mix(355, 368, u), z: mix(-20, 80, u), lens: 1000, focus: 1000, aperture: 10 }, [
    {
      z: 1080,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
          k.layer({ x: -640, y: -360 }, () => suburbanCrimeScene(k, { dawn: 0.45 + u * 0.2, includeTape: false }))
        );
      }
    },
    {
      z: 980,
      draw: () => {
        // Detective Matthew inspecting the grass blade; Inspector Marchetti taking notes
        k.actor('m', 530, 610, 0.86, { motion: 'think', emotion: 'suspicious', flip: false });
        k.actor('b', 810, 602, 0.84, { motion: 'present', emotion: 'deadpan', flip: true });
      }
    },
    {
      z: 740,
      draw: () => {
        // Foreground billowing yellow crime-scene tape (well clear of subtitle band)
        crimeTape(k, -120, 476, 1400, 454, { sag: 22, text: 'HOA CRIME SCENE — DO NOT MOW' });
      }
    }
  ]);
  proceduralLook(k, { indoor: false, bars: 1.85 });
}

// 5.6 - 9.2: Cold Open 2 — Low-angle close-up on Matthew measuring the lone blade
function coldOpenClose(k) {
  const z = push(k, 5.6, 9.2, 1.02, 1.14);
  k.cam({ x: 640, y: 360, zoom: z, rot: -3.5 }, () => {
    suburbanCrimeScene(k, { dawn: 0.65, includeTape: false });
    k.actor('m', 470, 1080, 2.35, { motion: 'point', emotion: 'suspicious', shadow: false });
    // Foreground towering grass blade silhouette + brass caliper edge on right
    const sway = Math.sin(k.t * 2.5) * 3;
    k.layer({ x: 860, y: 660 }, () => {
      k.ctx.beginPath();
      k.ctx.moveTo(-16, 0);
      k.ctx.quadraticCurveTo(-8, -190, sway, -370);
      k.ctx.quadraticCurveTo(14, -190, 16, 0);
      k.ctx.closePath();
      k.ink('#5fd154', { stroke: INK, width: 4 });
      k.rr(24, -374, 150, 28, 4, '#c89d3c', { stroke: INK, width: 3 });
      k.rr(-14, -374, 46, 16, 3, '#f4d986', { stroke: INK, width: 2.5 });
    });
  });
  proceduralLook(k, { indoor: false, bars: 1.85, vig: 0.66 });
}

// 9.2 - 11.8: DUN-DUN! Location Slate 1
function slateOne(k) {
  proceduralSlate(k, 'OAKRIDGE ESTATES', 'TUESDAY, 7:14 AM', {
    progress: k.p(9.2, 9.75, 'out'),
    sub: 'CASE #4B-318'
  });
  k.grain(0.14);
}

// 11.8 - 18.2: Title Sequence — HOA: LAWN ORDER
function titleCard(k) {
  const u = k.p(11.8, 18.2, 'linear');
  const slam1 = k.p(12.0, 12.45, 'expoOut');
  const slam2 = k.p(12.55, 13.0, 'expoOut');
  const tagA = k.p(13.3, 13.9, 'out');
  k.bg(k.lin(0, 0, 1280, 720, '#0a0e14', '#16202b', '#0d1218'));
  k.grid({ gap: 56, color: '#ffffff0c', width: 1, dx: u * 40 });

  // Vertical procedural crime-drama red & blue accent bars
  k.rect(0, 0, 18, 720, RED);
  k.rect(1262, 0, 18, 720, '#2a5ca8');

  // Sweeping brass caliper silhouette in background
  k.layer({ x: 640, y: 360, rot: -10 + u * 6, alpha: 0.16 }, () => {
    k.rr(-440, -18, 880, 36, 4, '#f4d986');
    k.rr(-240, -160, 32, 320, 4, '#f4d986');
    k.rr(mix(180, -120, k.p(12.0, 15.0, 'inOut')), -160, 32, 320, 4, '#f4d986');
  });

  // Main title lock-up
  k.layer({ x: 640, y: 270, scale: mix(1.8, 1, slam1), alpha: slam1 }, () => {
    k.text('HOA:', 0, 0, {
      size: 62, font: 'Courier 10 Pitch', weight: 700, fill: YELLOW, tracking: 10
    });
  });
  k.layer({ x: 640, y: 404, scale: mix(2.1, 1, slam2), alpha: slam2 }, () => {
    k.text('LAWN ORDER', 0, 0, {
      size: 148, font: 'Anton', weight: 400, fill: PAPER, stroke: INK, width: 10, tracking: 8
    });
  });
  // Thin statutory divider + tagline
  k.rect(640 - 440 * tagA, 434, 880 * tagA, 3, RED, { alpha: tagA });
  k.text('Three inches is the law. Three-point-two is anarchy.', 640, 490, {
    size: 32, font: 'Lora', italic: true, weight: 400, fill: '#dce3ec', alpha: tagA, max: 1120
  });
  // Subtle brass flare glint
  if (k.on(12.8, 16.5)) {
    k.flare(mix(320, 960, k.p(12.8, 16.5, 'inOut')), 360, { color: '#f4d986', alpha: 0.35, width: 520 });
  }
  k.vignette(0.6);
  k.grain(0.12);
  k.letterbox(1.85);
}

// 18.2 - 21.0: DUN-DUN! Location Slate 2
function slateTwo(k) {
  proceduralSlate(k, 'TURF FORENSICS LAB', 'TUESDAY, 10:02 AM', {
    progress: k.p(18.2, 18.75, 'out'),
    sub: 'OAKRIDGE COMPLIANCE DIVISION'
  });
  k.grain(0.14);
}

// 21.0 - 31.0: Act 1A — Forensic Macro View of the 3.18 IN Blade vs 3.00 IN Red Line
function actOneMacro(k) {
  const z = push(k, 21.0, 31.0, 1.0, 1.06);
  const jawP = k.p(21.4, 23.4, 'inOut');
  const redP = k.p(23.2, 25.0, 'out');
  const exP = k.p(25.8, 26.8, 'out');
  k.cam({ x: 640, y: 360, zoom: z }, () => {
    macroCaliperScene(k, { jawProgress: jawP, redLineProgress: redP, excessProgress: exP });
  });
  proceduralLook(k, { indoor: false, bars: 1.85, vig: 0.52 });
}

// 31.0 - 39.5: Act 1B — Split Screen: Exhibit B (Beige Mailbox) + Exhibit C (Evidence Bag Dandelion)
function actOneExhibits(k) {
  const slideL = (1 - k.p(31.0, 31.6, 'expoOut')) * 640;
  const slideR = (1 - k.p(35.2, 35.8, 'expoOut')) * 640;
  k.bg(INK);
  k.split([
    {
      pts: [[0, 0], [660, 0], [620, 720], [0, 720]],
      draw: () => {
        k.layer({ x: -slideL }, () => {
          k.bg(k.lin(0, 0, 0, 720, '#1e2c3a', '#354856', '#223526'));
          k.rect(0, 480, 700, 240, '#2a4d2f');
          exhibitMailbox(k, 275, 535, 1.02);
          k.rr(44, 78, 290, 46, 6, '#0c1016e0', { stroke: YELLOW, width: 2.5 });
          k.text('EXHIBIT B: MAILBOX', 189, 109, { size: 22, font: 'Archivo Black', weight: 400, fill: YELLOW });
        });
      }
    },
    {
      pts: [[660, 0], [1280, 0], [1280, 720], [620, 720]],
      draw: () => {
        k.layer({ x: slideR }, () => {
          k.bg(k.lin(620, 0, 1280, 720, '#131a22', '#1d2733'));
          k.grid({ gap: 44, color: '#ffffff0c', width: 1 });
          evidenceBag(k, 960, 356, 1.18, {
            label: 'EXHIBIT C',
            sub: 'ONE DANDELION',
            rot: Math.sin(k.t * 1.6) * 2.5
          });
          k.rr(920, 78, 310, 46, 6, '#0c1016e0', { stroke: RED, width: 2.5 });
          k.text('EXHIBIT C: DANDELION', 1075, 109, { size: 22, font: 'Archivo Black', weight: 400, fill: '#ff8a80' });
        });
      }
    }
  ], { gap: 10, color: '#0a0d12' });
  proceduralLook(k, { indoor: false, bars: 1.85, vig: 0.48 });
}

// 39.5 - 42.0: DUN-DUN! Location Slate 3
function slateThree(k) {
  proceduralSlate(k, 'OAKRIDGE HOA COURTROOM', 'THURSDAY, 6:30 PM', {
    progress: k.p(39.5, 40.05, 'out'),
    sub: 'HON. JUDGE VANCE PRESIDING'
  });
  k.grain(0.14);
}

// 42.0 - 47.0: Act 2A — Courtroom Establishing Crane-Down
function courtWide(k) {
  const u = k.p(42.0, 46.8, 'inOut');
  const slam = k.on(42.9, 43.3);
  k.stage3d({ x: 640, y: mix(270, 360, u), z: mix(-40, 70, u), lens: 1000, focus: 1000, aperture: 12 }, [
    {
      z: 1040,
      draw: () => {
        k.layer({ x: 640, y: 360, scale: 1.14 }, () =>
          k.layer({ x: -640, y: -360 }, () => place(k, 'set.courtroom', 640, 720))
        );
      }
    },
    {
      z: 980,
      draw: () => {
        // Judge Vance behind the high mahogany bench
        k.actor('j', 640, 560, 0.96, { motion: 'idle', emotion: 'deadpan', shadow: false });
        courtroomBench(k, 415, 382, 450, 175, { plaque: 'OAKRIDGE HOA COURT' });
        gavelRig(k, 795, 366, 0.56, { swing: slam ? 1 : k.on(42.6, 42.9) ? 0.1 : 0.7, impact: slam ? k.p(42.9, 43.3) : 0 });
        // Prosecutor Matthew (left) and Defendant Kyle (right)
        k.actor('m', 225, 675, 1.0, { motion: 'present', emotion: 'confident', flip: false });
        k.actor('k', 1055, 675, 1.0, { motion: 'nervous', emotion: 'nervous', flip: true });
        courtroomBench(k, 90, 558, 280, 145, { plaque: 'PROSECUTION' });
        courtroomBench(k, 910, 558, 280, 145, { plaque: 'WITNESS' });
      }
    }
  ]);
  proceduralLook(k, { indoor: true, bars: 1.85 });
}

// 47.0 - 52.5: Act 2B — Prosecutor Matthew Cross-Examines
function crossMatthew(k) {
  const z = push(k, 47.0, 52.5, 1.02, 1.14);
  k.cam({ x: 640, y: 360, zoom: z, rot: -2 }, () => {
    k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
      k.layer({ x: -640, y: -360 }, () => place(k, 'set.law-library-shelves', 640, 720))
    );
    k.actor('m', 580, 1080, 2.35, { motion: 'point', emotion: 'confident', shadow: false });
    courtroomBench(k, -40, 588, 1360, 160);
  });
  k.blinds({ angle: -18, alpha: 0.18, gap: 96, drift: 4 });
  proceduralLook(k, { indoor: true, bars: 1.85, vig: 0.6 });
}

// 52.5 - 56.8: Act 2C — Homeowner Kyle on the Witness Stand
function crossKyle(k) {
  const z = push(k, 52.5, 56.8, 1.02, 1.12);
  k.cam({ x: 640, y: 360, zoom: z, rot: 2 }, () => {
    k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
      k.layer({ x: -640, y: -360 }, () => place(k, 'set.marble-column-hall', 640, 720))
    );
    k.actor('k', 640, 1050, 2.3, { motion: 'hands-up', emotion: 'nervous', shadow: false });
    courtroomBench(k, 140, 518, 1000, 220, { plaque: 'WITNESS STAND' });
  });
  proceduralLook(k, { indoor: true, bars: 1.85, vig: 0.56 });
}

// 56.8 - 61.8: Act 2D — Vertigo Dolly-Zoom: "Rain is not an alibi in Section 4B."
function section4bVertigo(k) {
  const u = k.p(57.2, 60.8, 'inOut');
  const v = k.vertigo(u, { subject: 1000, from: 1150, to: 480 });
  k.stage3d({ x: 640, y: 360, ...v }, [
    {
      z: 1850,
      draw: () =>
        k.layer({ x: 640, y: 360, scale: 3.3 }, () =>
          k.layer({ x: -640, y: -360 }, () => place(k, 'set.law-library-shelves', 640, 720))
        )
    },
    {
      z: 1000,
      draw: () => {
        k.actor('m', 640, 1140, 2.55, { motion: 'argue', emotion: 'suspicious', shadow: false });
        courtroomBench(k, 40, 595, 1200, 160);
      }
    }
  ]);
  proceduralLook(k, { indoor: true, bars: 1.85, vig: 0.68 });
}

// 61.8 - 64.5: Act 2E — Kyle Produces the Official Weather Log
function kyleProducesLog(k) {
  const u = k.p(61.8, 63.0, 'back');
  k.cam({ x: 640, y: 360, zoom: push(k, 61.8, 64.5, 1.0, 1.12) }, () => {
    k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
      k.layer({ x: -640, y: -360 }, () => place(k, 'set.marble-column-hall', 640, 720))
    );
    k.actor('k', 440, 1020, 2.15, { motion: 'present', emotion: 'triumphant', shadow: false });
    rainLogDocument(k, mix(960, 860, u), mix(640, 345, u), 0.96, {
      stampProgress: k.p(62.8, 63.2, 'expoOut'),
      rot: -6
    });
    courtroomBench(k, -40, 592, 1360, 160);
  });
  proceduralLook(k, { indoor: true, bars: 1.85, vig: 0.52 });
}

// 64.5 - 75.5: SHOWSTOPPER — 2.39 Bullet-Time Courtroom Reveal via k.atTime()
function bulletTimeShowstopper(k) {
  // Compute ALL real-timeline progress values BEFORE entering k.atTime()!
  const u = k.p(64.5, 75.5, 'linear');
  const bars = mix(1.85, 2.39, k.p(64.5, 65.4, 'inOut'));
  const camX = k.keys([
    [64.5, 640], [67.8, 520], [71.5, 760], [75.5, 640]
  ]);
  const camY = k.keys([
    [64.5, 360], [68.0, 342], [72.0, 372], [75.5, 355]
  ]);
  const camZ = k.keys([
    [64.5, 0], [68.5, 190], [72.5, 220], [75.5, 60]
  ]);
  const camRoll = k.keys([
    [64.5, 0], [67.8, -4.5], [71.8, 4.5], [75.5, 0]
  ]);
  const bladeAngle = u * Math.PI * 3.2;
  const telemetryReveal = k.p(65.0, 66.2, 'out');
  const stampP = k.p(66.2, 66.7, 'expoOut');
  const gavelSwing = mix(0.05, 0.72, k.p(64.5, 75.5, 'inOut'));

  // Freeze courtroom actors at t = 64.5 while camera orbits in 3D!
  k.atTime(64.5, () => {
    k.stage3d({ x: camX, y: camY, z: camZ, lens: 1000, focus: 1000, aperture: 16, roll: camRoll }, [
      {
        z: 1850,
        draw: () =>
          k.layer({ x: 640, y: 360, scale: 2.35 }, () =>
            k.layer({ x: -640, y: -360 }, () => place(k, 'set.courtroom', 640, 720))
          )
      },
      {
        z: 1220,
        draw: () => {
          // Frozen Judge Vance mid-gavel raise
          k.actor('j', 640, 560, 0.92, { motion: 'surprised', emotion: 'deadpan', shadow: false });
          courtroomBench(k, 430, 392, 420, 155, { plaque: 'OAKRIDGE HOA COURT' });
        }
      },
      {
        z: 1000,
        draw: () => {
          // Frozen Prosecutor Matthew (left) and Defendant Kyle (right)
          k.actor('m', 250, 760, 1.35, { motion: 'point', emotion: 'suspicious', shadow: false });
          k.actor('k', 1030, 760, 1.35, { motion: 'present', emotion: 'triumphant', flip: true, shadow: false });
        }
      }
    ]);
  });

  // Dim courtroom slightly so spotlight + floating exhibits pop
  k.rect(0, 0, 1280, 720, '#070b12', { alpha: 0.44 * telemetryReveal });

  // Floating official rain log between the blade and Kyle
  rainLogDocument(k, 872 + Math.sin(u * Math.PI * 2) * 14, 304, 0.7, {
    stampProgress: stampP,
    rot: 4 - u * 6
  });

  // Rotating forensic grass blade + spotlight telemetry in centre-left
  spotlightTelemetry(k, { angle: bladeAngle, reveal: telemetryReveal });

  // Slow-motion floating gavel foreground zoom on bottom-right
  gavelRig(k, 965, 550, 0.68, { swing: gavelSwing });

  k.vignette(0.66);
  k.grain(0.1);
  k.letterbox(bars);
}

// 75.5 - 84.5: Resolution — The Verdict & Gavel Slam ($25.00 fine suspended)
function verdictShot(k) {
  const slamAt = 79.15;
  const hit = k.t >= slamAt;
  const shake = k.on(slamAt, slamAt + 0.42) ? 16 * (1 - k.p(slamAt, slamAt + 0.42)) : 0;
  if (k.t < 81.2) {
    // Judge Vance slams the gavel
    const swing = hit ? 1 : mix(0.05, 0.0, k.p(78.2, slamAt, 'in'));
    k.cam({ x: 640, y: 360, zoom: push(k, 75.5, 81.2, 1.02, 1.14), shake }, () => {
      k.layer({ x: 640, y: 360, scale: 1.18 }, () =>
        k.layer({ x: -640, y: -360 }, () => place(k, 'set.courtroom', 640, 720))
      );
      k.actor('j', 640, 820, 1.75, { motion: hit ? 'point' : 'idle', emotion: 'deadpan', shadow: false });
      courtroomBench(k, 160, 488, 960, 232, { plaque: 'HON. JUDGE VANCE' });
      gavelRig(k, 870, 466, 1.12, {
        swing: k.t < 78.2 ? 0.55 : swing,
        impact: hit ? k.p(slamAt, slamAt + 0.55) : 0
      });
    });
    if (hit) {
      const sp = k.p(slamAt, slamAt + 0.25, 'expoOut');
      k.layer({ x: 300, y: 214, rot: -7, scale: mix(2.0, 1, sp), alpha: sp }, () => {
        k.rr(-195, -48, 390, 96, 8, '#121820eb', { stroke: YELLOW, width: 5 });
        k.text('$25.00 SUSPENDED', 0, 15, { size: 44, font: 'Anton', weight: 400, fill: YELLOW, tracking: 2 });
      });
    }
  } else {
    // Two-shot reaction: Kyle relieved, Matthew smugly satisfied
    k.cam({ x: 640, y: 360, zoom: push(k, 81.2, 84.5, 1.02, 1.08) }, () => {
      k.layer({ x: 640, y: 360, scale: 1.16 }, () =>
        k.layer({ x: -640, y: -360 }, () => place(k, 'set.marble-column-hall', 640, 720))
      );
      k.actor('m', 370, 960, 1.95, { motion: 'nod', emotion: 'confident', shadow: false });
      k.actor('k', 910, 960, 1.95, { motion: 'celebrate', emotion: 'warm', flip: true, shadow: false });
      courtroomBench(k, -40, 588, 1360, 160);
    });
  }
  proceduralLook(k, { indoor: true, bars: 1.85 });
}

// 84.5 - 90.5: Procedural Credits Roll
function creditsRoll(k) {
  k.bg('#080a0e');
  k.layer({ x: 640, y: 360, alpha: 0.14 }, () => {
    gavelRig(k, 0, 40, 2.2, { swing: 1 });
  });
  k.credits([
    'HOA: LAWN ORDER',
    'A RizzTV Original Crime Drama',
    '',
    'Detective & Prosecutor — Matthew',
    'Defendant & Rain Log Keeper — Kyle',
    'Hon. Judge Vance — Oakridge HOA Board',
    'Turf Forensics — Inspector Marchetti',
    '',
    'Statutory Limit — 3.00 INCHES',
    'Exhibit A — 3.18 INCHES (Kentucky Bluegrass)',
    'Fine Assessed — $25.00 (Suspended)',
    '',
    'No grass was mowed during production.'
  ], 84.5, 90.5, { size: 30 });
  k.vignette(0.5);
  k.grain(0.12);
}

// 90.5 - 96.0: Stinger — Dandelion Sprouts to 3.20 IN Behind the HOA Sign + Final DUN-DUN!
function stingerShot(k) {
  if (k.t >= 94.2) {
    proceduralSlate(k, 'OAKRIDGE ESTATES', 'CASE REOPENED — 3.20 IN', {
      progress: k.p(94.2, 94.55, 'out'),
      sub: 'HOA: LAWN ORDER'
    });
    k.grain(0.15);
    return;
  }
  const sprout = k.p(90.9, 92.9, 'back');
  const measure = k.p(92.6, 93.1, 'out');
  k.cam({ x: 640, y: 360, zoom: push(k, 90.5, 94.2, 1.0, 1.12) }, () => {
    k.bg(k.lin(0, 0, 0, 500, '#1e2c3e', '#466177', '#7b94a5'));
    k.rect(0, 430, 1280, 290, k.lin(0, 430, 0, 720, '#36633b', '#1b381f'));
    // Defiant dandelion sprouting right behind the right edge of the HOA sign
    stingerDandelion(k, 770, 520, 1.25, { sprout, showMeasure: measure });
    hoaSign(k, 580, 540, 1.38, { limitText: 'MAX TURF: 3.00 IN' });
  });
  proceduralLook(k, { indoor: false, bars: 1.85, vig: 0.56 });
}

const SHOTS = [
  [0.0, coldOpenWide],
  [5.6, coldOpenClose],
  [9.2, slateOne],
  [11.8, titleCard],
  [18.2, slateTwo],
  [21.0, actOneMacro],
  [31.0, actOneExhibits],
  [39.5, slateThree],
  [42.0, courtWide],
  [47.0, crossMatthew],
  [52.5, crossKyle],
  [56.8, section4bVertigo],
  [61.8, kyleProducesLog],
  [64.5, bulletTimeShowstopper],
  [75.5, verdictShot],
  [84.5, creditsRoll],
  [90.5, stingerShot]
];

// ---- original procedural crime-drama score + DUN-DUN! SFX ----------------

const MAIN_THEME = {
  bpm: 104,
  swing: 0.12,
  chords: 'Dm Gm7 A7 Dm',
  beatsPerChord: 4,
  drums: {
    kick: 'X.....x.x.......',
    snare: '....x.......x...',
    hat: 'x.x.x.x.x.x.x.x.'
  },
  parts: [
    { voice: 'bass', mode: 'arp', octave: 2, pattern: 'X..x..x.x..x..-.', gain: 0.58, length: 2 },
    { voice: 'piano', mode: 'chord', octave: 3, pattern: 'x.....x...x.....', gain: 0.34, pan: -0.25, length: 3 }
  ],
  melody: [
    {
      voice: 'brass',
      notes: 'D4:4 F4:2 A4:6 G4:2 F4:2 | G4:4 Bb4:2 D5:6 C5:2 Bb4:2 | A4:6 G4:2 E4:4 C#4:4 | D4:12 -:4',
      gain: 0.42,
      pan: 0.2,
      loop: true
    }
  ]
};

const FORENSIC_PULSE = {
  bpm: 108,
  chords: 'Dm Dm7 Bbmaj7 A7',
  beatsPerChord: 4,
  drums: {
    kick: 'x.......x...x...',
    shaker: 'x.x.x.x.x.x.x.x.',
    wood: '....x.......x...'
  },
  parts: [
    { voice: 'bass', mode: 'root', octave: 2, pattern: 'x...x...x...x...', gain: 0.52, length: 2 },
    { voice: 'marimba', mode: 'arp', octave: 4, pattern: 'x.x.x.x.x.x.x.x.', gain: 0.28, pan: 0.2, length: 1 },
    { voice: 'piano', mode: 'chord', octave: 3, pattern: 'x.......-.x.....', gain: 0.26, pan: -0.2, length: 4 }
  ]
};

const COURT_TENSION = {
  bpm: 92,
  chords: 'Dm Gm A7 Dm',
  beatsPerChord: 4,
  drums: {
    kick: 'x...............',
    hat: '....-.......-...'
  },
  parts: [
    { voice: 'strings', mode: 'chord', octave: 3, pattern: 'x...............', gain: 0.38, length: 14 },
    { voice: 'bass', mode: 'root', octave: 2, pattern: 'x.......x.......', gain: 0.46, length: 4 },
    { voice: 'piano', mode: 'chord', octave: 4, pattern: '....x.......x...', gain: 0.22, pan: -0.2, length: 2 }
  ]
};

const BULLET_TIME_SCORE = {
  bpm: 84,
  chords: 'Dm Bbmaj7 Gm7 A7',
  beatsPerChord: 4,
  drums: {
    boom: 'X...............',
    snare: '........x.......',
    shaker: 'x...x...x...x...'
  },
  parts: [
    { voice: 'sub', mode: 'root', octave: 2, pattern: 'X.......x.......', gain: 0.5, length: 7 },
    { voice: 'strings', mode: 'chord', octave: 3, pattern: 'x...............', gain: 0.42, length: 15 },
    { voice: 'piano', mode: 'arp', octave: 4, pattern: 'x...x...x...x...', gain: 0.26, pan: -0.25, length: 2 }
  ],
  melody: [
    {
      voice: 'brass',
      notes: 'A4:6 F4:2 D4:8 | Bb4:6 G4:2 D4:8 | G4:4 A4:4 Bb4:4 C5:4 | A4:12 -:4',
      gain: 0.46,
      pan: 0.15,
      loop: true
    }
  ]
};

const OUTRO_THEME = {
  bpm: 98,
  swing: 0.1,
  chords: 'Dm Gm7 A7 Dm',
  beatsPerChord: 4,
  drums: {
    kick: 'x.......x.......',
    hat: 'x.x.x.x.x.x.x.x.'
  },
  parts: [
    { voice: 'bass', mode: 'fifth', octave: 2, pattern: 'x...x...x...x...', gain: 0.52, length: 3 },
    { voice: 'piano', mode: 'chord', octave: 3, pattern: 'x.....x...x.....', gain: 0.34, pan: -0.2, length: 3 }
  ],
  melody: [
    { voice: 'brass', notes: 'D4:4 F4:2 A4:6 G4:4 | F4:4 E4:4 D4:8', gain: 0.38, pan: 0.2, loop: false }
  ]
};

// Iconic two-note DUN-DUN! procedural gavel-chime cue
function dunDun(s, at) {
  s.music({
    bpm: 120,
    chords: 'Dm',
    drums: {},
    parts: [],
    melody: [
      { voice: 'bell', notes: 'D3+A3:3 -:1 G2+D3+G3:8', gain: 0.62, at: 0 },
      { voice: 'piano', notes: 'D2+D3:3 -:1 G1+G2:8', gain: 0.58, at: 0 },
      { voice: 'bass', notes: 'D2:3 -:1 G1:8', gain: 0.65, at: 0 }
    ]
  }, { from: at, to: at + 1.9, gain: 0.78 });
  s.q('impact_thud', at, { gain: 0.55, rate: 0.85 });
  s.q('impact_boom', at + 0.5, { gain: 0.6, rate: 0.78 });
}

export default defineFilm({
  id: 'lawn-order',
  title: 'HOA: LAWN ORDER',
  tagline: 'Three inches is the law. Three-point-two is anarchy.',
  seconds: 96,
  cast: {
    m: person('character.matthew-detective', 'Matthew'),
    k: person('character.kyle-carry-on', 'Kyle'),
    j: person('character.mr-vellum', 'Judge Vance'),
    b: person('character.officer-marchetti', 'Inspector Marchetti')
  },
  lines: [
    { from: 0.5, to: 3.2, who: 'm', text: 'Seven fourteen a.m. Oakridge Estates.' },
    { from: 3.3, to: 5.6, who: 'b', text: 'We got a live one, Detective.' },
    { from: 5.7, to: 9.1, who: 'm', text: 'Kentucky bluegrass. Three point one eight inches.' },
    { from: 21.4, to: 25.4, who: 'm', text: 'Oakridge law caps front turf at 3.00 inches.' },
    { from: 25.8, to: 30.5, who: 'm', text: 'This blade hit 3.18 inches. That is 0.18 inches over.' },
    { from: 31.4, to: 35.2, who: 'm', text: 'Exhibit B: an unauthorized beige mailbox.' },
    { from: 35.6, to: 39.2, who: 'm', text: 'And Exhibit C: one unlicensed dandelion.' },
    { from: 42.4, to: 46.6, who: 'j', text: 'Oakridge Estates versus Kyle. Section 4B violation.' },
    { from: 47.2, to: 51.8, who: 'm', text: 'Where were you on Saturday morning, Kyle?' },
    { from: 52.7, to: 56.3, who: 'k', text: 'Inside! It was raining all Saturday morning!' },
    { from: 57.0, to: 61.3, who: 'm', text: 'Rain is not an alibi in Section 4B.' },
    { from: 61.9, to: 64.4, who: 'k', text: 'Then read the weather log!' },
    { from: 65.2, to: 69.5, who: 'k', text: 'Official rain log: 1.42 inches. Mowing was unsafe!' },
    { from: 70.0, to: 75.0, who: 'm', text: '3.18 inches against a 3.00 limit. Excess 0.18. Still guilty.' },
    { from: 76.0, to: 79.0, who: 'j', text: 'The $25.00 fine is hereby...' },
    { from: 79.4, to: 84.2, who: 'j', text: 'Suspended! On condition of immediate mowing.' },
    { from: 90.8, to: 94.0, who: null, text: 'Meanwhile, behind the HOA sign: 3.20 inches.' }
  ],
  draw(k) {
    k.captionStyle = { y: 654, size: 31, bg: '#0c1016dc', fill: PAPER, accent: YELLOW };
    let shot = SHOTS[0][1];
    for (const [at, fn] of SHOTS) if (k.t >= at) shot = fn;
    shot(k);
    // Crisp wipe transitions on select act cuts
    k.wipe(61.8, { type: 'slide', color: '#080a0e', dur: 0.28 });
  },
  sound(s) {
    // Ambient beds keep every second alive with zero dead air
    s.bed('amb_outdoor_park', 0, 9.2, 0.24);
    s.bed('amb_office', 21.0, 39.5, 0.18);
    s.bed('amb_office', 42.0, 84.5, 0.2);
    s.bed('amb_outdoor_park', 90.5, 94.2, 0.25);

    // Cold open moody bass/piano
    s.music(COURT_TENSION, { from: 0, to: 9.1, gain: 0.44, fadeOut: 0.2 });
    s.q('footstep_grass', 0.8, { gain: 0.4 });
    s.q('footstep_grass', 1.6, { gain: 0.35 });
    s.q('camera_click', 6.2, { gain: 0.45 });

    // DUN-DUN! Slate 1 + Title Theme
    dunDun(s, 9.35);
    s.music(MAIN_THEME, { from: 11.8, to: 18.1, gain: 0.58, fadeOut: 0.25 });
    s.q('impact_thud', 12.0, { gain: 0.45 });
    s.q('impact_thud', 12.55, { gain: 0.5 });

    // DUN-DUN! Slate 2 + Act 1 Forensics
    dunDun(s, 18.35);
    s.music(FORENSIC_PULSE, { from: 21.0, to: 39.4, gain: 0.48, fadeOut: 0.25 });
    s.q('clipboard_clack', 23.2, { gain: 0.45 });
    s.q('sonar_ping', 25.8, { gain: 0.35, rate: 1.25 });
    s.q('whoosh_fast', 31.0, { gain: 0.4 });
    s.q('paper_rustle', 35.3, { gain: 0.45 });

    // DUN-DUN! Slate 3 + Act 2 Courtroom
    dunDun(s, 39.65);
    s.music(COURT_TENSION, { from: 42.0, to: 56.6, gain: 0.46, fadeOut: 0.25 });
    s.q('impact_thud', 42.9, { gain: 0.55 });
    s.q('chair_scrape', 47.1, { gain: 0.32 });

    // Drop music before Section 4B smackdown, swell back for weather log
    s.q('music_suspense_stab', 57.0, { gain: 0.5 });
    s.q('reverse_swell', 57.6, { gain: 0.38 });
    s.q('whoosh_fast', 61.8, { gain: 0.45 });
    s.q('paper_rustle', 62.1, { gain: 0.5 });
    s.q('impact_thud', 62.8, { gain: 0.45, rate: 1.2 });

    // Showstopper: 2.39 Bullet-Time Score
    s.q('sub_drop', 64.5, { gain: 0.55 });
    s.music(BULLET_TIME_SCORE, { from: 64.5, to: 75.5, gain: 0.56, fadeIn: 0.2, fadeOut: 0.3 });
    s.q('whoosh_slow', 68.0, { gain: 0.35 });
    s.q('whoosh_slow', 71.8, { gain: 0.35 });

    // Resolution & Gavel Slam
    s.music(COURT_TENSION, { from: 75.5, to: 79.0, gain: 0.38, fadeOut: 0.15 });
    s.q('impact_thud', 79.15, { gain: 0.72, rate: 0.85 });
    s.q('door_knock', 79.16, { gain: 0.45, rate: 0.75 });
    s.q('crowd_gasp', 79.35, { gain: 0.36 });
    s.music(OUTRO_THEME, { from: 79.5, to: 90.4, gain: 0.52, fadeOut: 0.4 });

    // Stinger + Final DUN-DUN!
    s.q('riser_short', 91.2, { gain: 0.35 });
    s.q('music_suspense_stab', 92.6, { gain: 0.48 });
    dunDun(s, 94.25);
  }
});
