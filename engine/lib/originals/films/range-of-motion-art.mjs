// Custom 1990s public-TV science lab vector art for RANGE OF MOTION.
import { TAU, clamp, mix, rnd, ease } from '../cine.mjs';

const TEAL_DARK = '#132a30';
const TEAL_MID = '#1b3d46';
const TEAL_LIGHT = '#285864';
const CREAM = '#f4edd6';
const CREAM_SHADE = '#dfd4b5';
const BRASS = '#e6b446';
const BRASS_HI = '#f7d98a';
const BRASS_DARK = '#9b701d';
const CYAN = '#4be0d2';
const CORAL = '#e85a47';
const CORAL_DARK = '#b63829';
const INK = '#101b1f';
const WOOD = '#6f4627';
const WOOD_DARK = '#4a2c16';
const OUT = { stroke: INK, width: 3.5 };
const OUT_THIN = { stroke: INK, width: 2.2 };

function spineChain(hipX, hipY, bend, totalLen, segs = 8) {
  const b = clamp(bend, 0, 1.08);
  const totalDeg = b <= 0.5 ? mix(0, 90, b / 0.5) : mix(90, 190, (b - 0.5) / 0.5);
  const totalRad = (totalDeg * Math.PI) / 180;
  const pts = [[hipX, hipY]];
  let x = hipX;
  let y = hipY;
  const segLen = totalLen / segs;
  // Progressive forward flexion: base leans, upper lumbar/thoracic curves tightly at high bend.
  for (let i = 1; i <= segs; i++) {
    const u = i / segs;
    const angleFromUp = totalRad * Math.pow(u, 0.82);
    const a = -Math.PI / 2 + angleFromUp;
    x += Math.cos(a) * segLen;
    y += Math.sin(a) * segLen;
    pts.push([x, y, a]);
  }
  return { pts, totalDeg };
}

/** Heavy 1990s science-show demonstration bench anchored at bottom-center (x, y), ~760x240 at scale 1 with top surface at y - 210*scale. */
export function labBench(k, x, y, { scale = 1, label = 'BIOMECHANICS LAB', flasks = true } = {}) {
  k.layer({ x, y, scale }, () => {
    // Ground contact shadow
    k.ellipse(0, 0, 386, 12, '#00000040');

    // Recessed plinth toe-kick
    k.rr(-350, -18, 700, 18, [2, 2, 4, 4], '#0c191d', OUT_THIN);

    // Main teal-slate cabinet body
    k.rr(-364, -186, 728, 170, 6, k.lin(0, -186, 0, -16, TEAL_MID, TEAL_DARK), OUT);

    // Decorative front cabinet panels (left, center, right)
    for (const [px, pw] of [[-344, 152], [-178, 356], [192, 152]]) {
      k.rr(px, -168, pw, 134, 4, TEAL_DARK, { stroke: TEAL_LIGHT, width: 2.2 });
      k.rr(px + 6, -162, pw - 12, 122, 3, null, { stroke: '#0c1c20', width: 1.8 });
    }

    // Brass trim rails & corner rivets
    k.rect(-362, -182, 724, 7, k.lin(-362, 0, 362, 0, BRASS_DARK, BRASS_HI, BRASS, BRASS_DARK));
    k.rect(-362, -26, 724, 6, k.lin(-362, 0, 362, 0, BRASS_DARK, BRASS, BRASS_HI, BRASS_DARK));
    for (const rx of [-350, 350]) {
      for (const ry of [-166, -38]) {
        k.circle(rx, ry, 4.5, BRASS_HI, { stroke: INK, width: 1.5 });
      }
    }

    // Center brass nameplate
    k.rr(-168, -134, 336, 62, 6, k.lin(0, -134, 0, -72, BRASS_HI, BRASS_DARK), OUT_THIN);
    k.rr(-160, -126, 320, 46, 4, TEAL_DARK, { stroke: BRASS_DARK, width: 1.8 });
    for (const sx of [-152, 152]) {
      for (const sy of [-118, -88]) k.circle(sx, sy, 2.5, BRASS);
    }
    if (label) {
      k.text(label, 0, -95, {
        size: 24,
        font: 'Inter',
        weight: 800,
        fill: CREAM,
        max: 292,
        tracking: 1.2,
        small: true,
        quiet: true
      });
    }

    // Heavy overhanging slate laboratory tabletop (top surface at y = -210)
    k.rr(-380, -210, 760, 26, [6, 6, 3, 3], k.lin(0, -210, 0, -184, '#2d5863', '#152d34'), OUT);
    k.rect(-376, -208, 752, 4, '#5fa3b0', { alpha: 0.45 });
    k.rect(-378, -190, 756, 5, BRASS, { alpha: 0.85 });

    // Optional outer-edge lab apparatus (center -210..+210 left clear for actors behind bench)
    if (flasks) {
      // Left: two bubbling Erlenmeyer flasks
      const drawFlask = (fx, h, w, liquid, seed) => {
        k.layer({ x: fx, y: -210 }, () => {
          const nw = w * 0.28;
          // Liquid inside lower cone
          k.poly(
            [[-w * 0.42, -h * 0.48], [w * 0.42, -h * 0.48], [w * 0.5, -4], [-w * 0.5, -4]],
            liquid,
            { alpha: 0.85 }
          );
          k.ellipse(0, -h * 0.48, w * 0.42, 4, '#ffffff', { alpha: 0.35 });
          // Rising bubbles
          for (let i = 0; i < 4; i++) {
            const u = (k.t * (0.55 + rnd(seed + i, 1) * 0.35) + rnd(seed + i, 2)) % 1;
            const bx = (rnd(seed + i, 3) - 0.5) * w * 0.48 * (1 - u * 0.5);
            const by = mix(-8, -h * 0.88, u);
            k.circle(bx, by, 2.2 + rnd(seed + i, 4) * 2.2, '#ffffff', { alpha: 0.75 * (1 - u * 0.6) });
          }
          // Glass outline
          k.poly(
            [[-nw, -h], [nw, -h], [nw, -h * 0.68], [w * 0.52, -3], [-w * 0.52, -3], [-nw, -h * 0.68]],
            '#d9f7f524',
            { stroke: INK, width: 2.6 }
          );
          // Glass neck lip & highlight
          k.rr(-nw - 4, -h - 4, nw * 2 + 8, 6, 3, CREAM, { stroke: INK, width: 2 });
          k.line([[-w * 0.34, -12], [-nw * 0.8, -h * 0.62]], '#ffffff88', 2.4);
          // Graduations
          for (let t = 1; t <= 3; t++) {
            k.line([[w * 0.14, -t * h * 0.14], [w * 0.28, -t * h * 0.14]], CREAM, 1.5, { alpha: 0.7 });
          }
        });
      };
      drawFlask(-318, 68, 52, CYAN, 11);
      drawFlask(-260, 50, 40, BRASS, 29);

      // Right: brass Vernier caliper on tabletop + small amber reagent bottle
      k.layer({ x: 292, y: -210 }, () => {
        // Reagent bottle at far right
        k.rr(24, -46, 32, 46, [6, 6, 2, 2], '#b65b26', OUT_THIN);
        k.rr(32, -56, 16, 12, 2, '#d88840', OUT_THIN);
        k.rr(30, -62, 20, 7, 2, INK);
        k.rect(27, -34, 26, 16, CREAM);
        k.line([[30, -28], [50, -28]], INK, 1.6);
        k.line([[30, -23], [46, -23]], INK, 1.4);

        // Brass caliper resting on two small blocks
        k.rr(-56, -20, 72, 10, 2, k.lin(0, -20, 0, -10, BRASS_HI, BRASS_DARK), OUT_THIN);
        k.poly([[-56, -20], [-56, -48], [-44, -48], [-42, -20]], BRASS, OUT_THIN);
        k.poly([[-22, -20], [-22, -46], [-12, -46], [-8, -20]], BRASS_HI, OUT_THIN);
        k.rr(-24, -22, 20, 14, 2, BRASS_DARK, OUT_THIN);
        for (let i = 0; i < 7; i++) {
          k.line([[-38 + i * 8, -20], [-38 + i * 8, -15]], INK, 1.2);
        }
      });
    }
  });
}

/** Giant semicircular brass-and-slate lab protractor anchored at bottom-center (x, y), radius ~220 (~460x250 at scale 1). */
export function protractor(k, x, y, { scale = 1, deg = 90, redFrom = 160, label = '' } = {}) {
  k.layer({ x, y, scale }, () => {
    const R = 216;
    const cy = -24;
    const c = k.ctx;
    const degToRad = (d) => Math.PI + (clamp(d, -6, 208) / 200) * Math.PI;

    // Outer brass semicircular housing
    c.beginPath();
    c.arc(0, cy, R + 8, Math.PI, 0, false);
    c.lineTo(R + 8, 0);
    c.lineTo(-R - 8, 0);
    c.closePath();
    k.ink(k.lin(-R, cy - R, R, cy, BRASS_HI, BRASS, BRASS_DARK), OUT);

    // Inner slate-teal dial face
    c.beginPath();
    c.arc(0, cy, R - 6, Math.PI, 0, false);
    c.closePath();
    k.ink(k.rad(0, cy - 20, R, TEAL_LIGHT, TEAL_DARK), OUT_THIN);

    // Subtle inner cream scale band
    c.beginPath();
    c.arc(0, cy, R - 14, Math.PI, 0, false);
    c.arc(0, cy, R - 64, 0, Math.PI, true);
    c.closePath();
    k.ink(CREAM, { stroke: BRASS_DARK, width: 2 });

    // Red-striped danger wedge from redFrom to 200°
    const r0 = degToRad(clamp(redFrom, 0, 200));
    const r1 = degToRad(200);
    if (r1 > r0 + 0.01) {
      c.save();
      c.beginPath();
      c.arc(0, cy, R - 14, r0, r1, false);
      c.arc(0, cy, R - 64, r1, r0, true);
      c.closePath();
      k.ink(CORAL, { alpha: 0.92 });
      c.clip();
      for (let s = -260; s < 300; s += 16) {
        k.line([[s, cy - R], [s + 140, cy + 20]], CORAL_DARK, 6, { alpha: 0.65 });
      }
      c.restore();
      c.beginPath();
      c.arc(0, cy, R - 14, r0, r1, false);
      c.arc(0, cy, R - 64, r1, r0, true);
      c.closePath();
      k.ink(null, { stroke: INK, width: 2 });
    }

    // Degree ticks (0° to 200°) and numeric markings
    for (let d = 0; d <= 200; d += 5) {
      const a = degToRad(d);
      const major = d % 20 === 0;
      const mid = d % 10 === 0;
      const rOut = R - 15;
      const rIn = major ? R - 34 : mid ? R - 27 : R - 22;
      const inRed = d >= redFrom;
      k.line(
        [[Math.cos(a) * rIn, cy + Math.sin(a) * rIn], [Math.cos(a) * rOut, cy + Math.sin(a) * rOut]],
        inRed ? CREAM : INK,
        major ? 2.8 : mid ? 1.8 : 1.2
      );
      if (major) {
        const rTxt = R - 48;
        const yOff = d === 0 || d === 200 ? -5 : 5;
        k.text(String(d), Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt + yOff, {
          size: 13,
          font: 'Inter',
          weight: 800,
          fill: inRed ? CREAM : INK,
          stroke: inRed ? INK : undefined,
          width: inRed ? 2.5 : 0,
          small: true,
          quiet: true
        });
      }
    }

    // Inner recessed readout window
    c.beginPath();
    c.arc(0, cy, R - 78, Math.PI, 0, false);
    c.closePath();
    k.ink(TEAL_DARK, { stroke: BRASS, width: 3 });

    // Bold degree readout
    const inDanger = deg >= redFrom;
    k.text(`${Math.round(deg)}°`, 0, cy - 62, {
      size: 56,
      font: 'Archivo Black',
      weight: 400,
      fill: inDanger ? CORAL : CREAM,
      stroke: INK,
      width: 4,
      small: true,
      quiet: true
    });

    // Animated brass pointer needle (slight tension jitter inside danger zone)
    const jitter = inDanger ? Math.sin(k.t * 31) * 0.9 : 0;
    const na = degToRad(deg + jitter);
    k.layer({ x: 0, y: cy, rot: (na * 180) / Math.PI }, () => {
      // Needle shadow
      k.poly([[-22, 4], [R - 20, 4], [-22, 11]], '#00000044');
      // Brass pointer shaft
      k.poly([[-26, -6], [R - 18, 0], [-26, 6]], k.lin(-26, -6, -26, 6, BRASS_HI, BRASS_DARK), {
        stroke: INK,
        width: 2.2
      });
      k.circle(R - 46, 0, 5, inDanger ? CORAL : CYAN, { stroke: INK, width: 1.8 });
    });

    // Center brass pivot nut
    k.circle(0, cy, 18, k.rad(-4, cy - 4, 20, BRASS_HI, BRASS_DARK), OUT_THIN);
    k.circle(0, cy, 7, TEAL_DARK, { stroke: BRASS_HI, width: 1.8 });

    // Heavy flat brass base bar + optional label
    k.rr(-R - 10, -24, (R + 10) * 2, 24, 5, k.lin(0, -24, 0, 0, BRASS, BRASS_DARK), OUT);
    if (label) {
      k.rr(-130, -21, 260, 18, 3, TEAL_DARK, { stroke: BRASS_HI, width: 1.2 });
      k.text(label, 0, -7, {
        size: 13,
        font: 'Inter',
        weight: 800,
        fill: CREAM,
        max: 244,
        tracking: 1,
        small: true,
        quiet: true
      });
    }
  });
}

/** Chunky 1990s CRT X-ray telemetry monitor anchored at center (x, y), ~440x330 at scale 1, showing articulated spine flexion. */
export function spineMonitor(
  k,
  x,
  y,
  { scale = 1, bend = 0, label = 'LUMBAR TELEMETRY', alert = false, zone = false } = {}
) {
  k.layer({ x, y, scale }, () => {
    // Outer chunky 90s CRT casing
    k.rr(-220, -165, 440, 330, 18, k.lin(0, -165, 0, 165, CREAM, '#b8ae92'), OUT);
    // Inner dark bezel recess
    k.rr(-204, -149, 408, 258, 14, TEAL_DARK, OUT_THIN);

    // CRT Screen area (clipped)
    const sx = -194;
    const sy = -139;
    const sw = 388;
    const sh = 238;
    k.layer({ clip: [sx, sy, sw, sh, 10] }, () => {
      // Deep X-ray CRT phosphor background
      k.rect(sx, sy, sw, sh, k.rad(0, -20, 240, '#10343c', '#07171b'));

      // Cyan telemetry grid
      for (let gx = sx + 24; gx < sx + sw; gx += 28) {
        k.line([[gx, sy], [gx, sy + sh]], CYAN, 1, { alpha: 0.16 });
      }
      for (let gy = sy + 20; gy < sy + sh; gy += 28) {
        k.line([[sx, gy], [sx + sw, gy]], CYAN, 1, { alpha: 0.16 });
      }

      // Baseline floor
      const floorY = 82;
      k.line([[sx + 16, floorY], [sx + sw - 16, floorY]], CYAN, 2, { alpha: 0.6 });

      // Articulated X-ray skeleton standing on baseline
      const hipX = -58;
      const hipY = -6;
      const kneeX = -48;
      const kneeY = 38;
      const footX = -56;
      const { pts, totalDeg } = spineChain(hipX, hipY, bend, 102, 8);
      const shoulder = pts[6];
      const neck = pts[8];
      const headAngle = neck[2];
      const headX = neck[0] + Math.cos(headAngle) * 18;
      const headY = neck[1] + Math.sin(headAngle) * 18;

      // Legs (femur, tibia, foot)
      k.line([[hipX, hipY], [kneeX, kneeY], [footX, floorY]], CYAN, 5.5, { alpha: 0.9 });
      k.line([[hipX - 6, hipY], [kneeX - 5, kneeY], [footX - 6, floorY]], CYAN, 3, { alpha: 0.45 });
      k.line([[footX - 6, floorY], [footX + 18, floorY]], CYAN, 4.5);
      k.circle(hipX, hipY, 7, '#0a2026', { stroke: CYAN, width: 2.5 });
      k.circle(kneeX, kneeY, 4.5, '#0a2026', { stroke: CYAN, width: 2 });

      // Pelvis silhouette ellipse
      k.ellipse(hipX + 2, hipY + 3, 13, 8, CYAN, { alpha: 0.25, stroke: CYAN, width: 2 });

      // Optional PERSONAL RESEARCH ZONE bracket near lower torso / thighs
      if (zone) {
        const zx = hipX + 12;
        const zy = hipY - 8;
        k.rr(zx - 10, zy, 56, 52, 8, BRASS, {
          alpha: 0.14,
          stroke: BRASS,
          width: 2,
          dash: [5, 4]
        });
        k.line([[zx + 46, zy + 24], [74, zy + 24]], BRASS, 1.8, { dash: [4, 3] });
        k.circle(zx + 46, zy + 24, 3.2, BRASS);
        k.rr(74, zy + 6, 112, 34, 4, '#081b20dd', { stroke: BRASS, width: 1.6 });
        k.text('PERSONAL', 130, zy + 20, {
          size: 11,
          font: 'Inter',
          weight: 800,
          fill: BRASS_HI,
          small: true,
          quiet: true
        });
        k.text('RESEARCH ZONE', 130, zy + 33, {
          size: 10.5,
          font: 'Inter',
          weight: 800,
          fill: CREAM,
          small: true,
          quiet: true
        });
      }

      // Spine curve + individual glowing vertebrae
      k.line(
        pts.map((p) => [p[0], p[1]]),
        CYAN,
        3.5,
        { alpha: 0.85 }
      );
      for (let i = 1; i < pts.length; i++) {
        const [vx, vy, va] = pts[i];
        k.circle(vx, vy, i === 6 ? 4.8 : 3.6, '#d9fffb', { stroke: CYAN, width: 1.8 });
        // Ribcage arcs on thoracic segments 3..6
        if (i >= 3 && i <= 6) {
          const ribLen = i === 5 || i === 4 ? 14 : 10;
          const rx = vx + Math.cos(va + Math.PI / 2) * ribLen;
          const ry = vy + Math.sin(va + Math.PI / 2) * ribLen;
          k.line([[vx, vy], [rx, ry]], CYAN, 2.2, { alpha: 0.55 });
        }
      }

      // Hanging arm from shoulder
      const armEndX = shoulder[0] + mix(10, -4, clamp(bend));
      const armEndY = Math.min(floorY - 4, shoulder[1] + 54);
      k.line([[shoulder[0], shoulder[1]], [(shoulder[0] + armEndX) / 2 + 4, (shoulder[1] + armEndY) / 2], [armEndX, armEndY]], CYAN, 3, {
        alpha: 0.7
      });

      // X-ray Skull
      k.circle(headX, headY, 13, '#0b242a', { stroke: '#b8fff8', width: 2.8 });
      const eyeX = headX + Math.cos(headAngle + Math.PI / 2) * 5;
      const eyeY = headY + Math.sin(headAngle + Math.PI / 2) * 5;
      k.circle(eyeX, eyeY, 2.4, CYAN);

      // Glowing dotted clearance arrows at deep bend (>0.72)
      if (bend > 0.72) {
        const alpha = clamp((bend - 0.72) / 0.2);
        const pulse = 0.78 + 0.22 * Math.sin(k.t * 1.2 * TAU);
        const targetX = hipX + 18;
        const targetY = hipY + 26;
        k.line([[headX, headY], [targetX, targetY]], BRASS_HI, 2.5, {
          dash: [4, 4],
          dashOffset: -k.t * 18,
          alpha: alpha * pulse
        });
        // Small directional arrowheads pointing toward clearance target
        const dirA = Math.atan2(targetY - headY, targetX - headX);
        const tipX = mix(headX, targetX, 0.85);
        const tipY = mix(headY, targetY, 0.85);
        k.poly(
          [
            [tipX, tipY],
            [tipX - Math.cos(dirA - 0.5) * 8, tipY - Math.sin(dirA - 0.5) * 8],
            [tipX - Math.cos(dirA + 0.5) * 8, tipY - Math.sin(dirA + 0.5) * 8]
          ],
          BRASS_HI,
          { alpha: alpha * pulse }
        );
        k.circle(headX, headY, 20, null, {
          stroke: BRASS,
          width: 1.8,
          dash: [4, 4],
          alpha: alpha * 0.75
        });
      }

      // Hip flexion angle readout (top-left of screen)
      k.text(`FLEX ${Math.round(totalDeg)}°`, sx + 14, sy + 24, {
        size: 16,
        font: 'Courier 10 Pitch',
        weight: 700,
        fill: totalDeg >= 160 ? CORAL : CYAN,
        align: 'left',
        small: true,
        quiet: true
      });
      k.text(`L1-L5 OK`, sx + 14, sy + 42, {
        size: 12,
        font: 'Courier 10 Pitch',
        weight: 700,
        fill: CYAN,
        alpha: 0.7,
        align: 'left',
        small: true,
        quiet: true
      });

      // Alert badge with gentle pulse (< 1.5 Hz -> 1.1 Hz)
      if (alert) {
        const p = 0.78 + 0.22 * Math.sin(k.t * 1.1 * TAU);
        k.rr(sx + sw - 156, sy + 10, 144, 28, 5, CORAL, {
          alpha: p,
          stroke: CREAM,
          width: 1.8
        });
        k.text('LIMIT EXCEEDED', sx + sw - 84, sy + 29, {
          size: 13.5,
          font: 'Inter',
          weight: 900,
          fill: CREAM,
          alpha: p,
          small: true,
          quiet: true
        });
      }

      // Subtle CRT scanlines + glass glare
      for (let yLine = sy; yLine < sy + sh; yLine += 5) {
        k.rect(sx, yLine, sw, 1.4, '#00000028');
      }
      k.line([[sx + 18, sy + 14], [sx + 92, sy + 14]], '#ffffff22', 4);
    });

    // Bottom control panel strip: nameplate, knobs, power LED
    k.rr(-198, 118, 224, 32, 5, TEAL_DARK, { stroke: INK, width: 2 });
    k.text(label, -86, 140, {
      size: 16,
      font: 'Inter',
      weight: 800,
      fill: CREAM,
      max: 206,
      small: true,
      quiet: true
    });

    // Tuning dials
    for (const [kx, kr] of [[68, 14], [108, 14], [148, 11]]) {
      k.circle(kx, 134, kr, TEAL_MID, OUT_THIN);
      k.circle(kx, 134, kr * 0.65, BRASS, { stroke: INK, width: 1.5 });
      k.line([[kx, 134], [kx + kr * 0.55, 134 - kr * 0.3]], INK, 2);
    }
    // Power LED
    k.circle(184, 134, 6.5, alert ? CORAL : CYAN, { stroke: INK, width: 1.8 });
    k.circle(182, 132, 2, '#ffffff');
  });
}

/** Framed slate-green classroom chalkboard anchored at center (x, y), ~560x340 at scale 1, with chalk spine-arc diagram and equation. */
export function chalkboard(
  k,
  x,
  y,
  { scale = 1, title = 'THEORY OF FLEX', deg = 180, note = 'NO PARTNER REQUIRED' } = {}
) {
  k.layer({ x, y, scale }, () => {
    // Wooden outer frame
    k.rr(-280, -170, 560, 340, 8, k.lin(-280, -170, 280, 170, '#865833', WOOD_DARK), OUT);
    k.rr(-264, -154, 528, 304, 4, null, { stroke: '#a06f44', width: 2.2 });

    // Slate-green chalkboard surface
    k.rect(-258, -148, 516, 294, k.rad(-40, -20, 340, '#1f4448', TEAL_DARK), OUT_THIN);

    // Subtle chalk dust smudge clouds
    k.ellipse(-90, 20, 110, 44, CREAM, { alpha: 0.04 });
    k.ellipse(120, -30, 95, 36, CREAM, { alpha: 0.035 });

    // Top chalk title + double chalk underline
    k.text(title, 0, -110, {
      size: 28,
      font: 'Bitter',
      weight: 800,
      fill: CREAM,
      max: 470,
      tracking: 1.5,
      small: true,
      quiet: true
    });
    k.line([[-210, -98], [210, -98]], CREAM, 2.2, { alpha: 0.75 });
    k.line([[-180, -92], [180, -92]], BRASS, 1.6, { alpha: 0.65 });

    // Left diagram: chalk spine-arc with radius r, arc length L, and degree callout
    const cx = -138;
    const cy = 54;
    const r = 68;
    const rad = (clamp(deg, 15, 210) * Math.PI) / 180;
    // Reference vertical axis
    k.line([[cx, cy + 28], [cx, cy - 92]], CREAM, 2, { dash: [6, 5], alpha: 0.65 });
    k.line([[cx - 72, cy + 28], [cx + 88, cy + 28]], CREAM, 2, { alpha: 0.65 });
    // Swept chalk spine arc
    const c = k.ctx;
    c.beginPath();
    c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + rad, false);
    k.ink(null, { stroke: CYAN, width: 4.5 });
    // Radius line and pivot dot
    const endA = -Math.PI / 2 + rad;
    k.line([[cx, cy], [cx + Math.cos(endA) * r, cy + Math.sin(endA) * r]], BRASS_HI, 2.5);
    k.circle(cx, cy, 4.5, CREAM);
    k.circle(cx + Math.cos(endA) * r, cy + Math.sin(endA) * r, 5, CYAN);
    // Small chalk labels r and L
    k.text('r', cx + Math.cos(endA) * r * 0.5 + 16, cy + Math.sin(endA) * r * 0.5 + 2, {
      size: 18,
      font: 'Lora',
      italic: true,
      weight: 700,
      fill: BRASS_HI,
      small: true,
      quiet: true
    });
    k.text('L', cx + r + 16, cy - 30, {
      size: 18,
      font: 'Lora',
      italic: true,
      weight: 700,
      fill: CYAN,
      small: true,
      quiet: true
    });
    // Degree callout placed cleanly left of the vertical axis
    k.text(`${Math.round(deg)}°`, cx - 54, cy - 8, {
      size: 36,
      font: 'Bitter',
      weight: 900,
      fill: BRASS,
      small: true,
      quiet: true
    });

    // Subtle vertical divider
    k.line([[0, -78], [0, 126]], CREAM, 1.5, { dash: [4, 6], alpha: 0.35 });

    // Right side: equation θ = L / r + underlined note
    k.text('θ = L / r', 126, -34, {
      size: 40,
      font: 'Lora',
      italic: true,
      weight: 700,
      fill: CREAM,
      small: true,
      quiet: true
    });
    k.text('r → min,  θ → MAX', 126, 6, {
      size: 17,
      font: 'Courier 10 Pitch',
      weight: 700,
      fill: CYAN,
      alpha: 0.9,
      small: true,
      quiet: true
    });

    // Underlined chalk note
    k.rr(16, 36, 222, 66, 6, '#ffffff0a', { stroke: BRASS, width: 2, dash: [6, 4] });
    k.text(note, 127, 72, {
      size: 20,
      font: 'Bitter',
      weight: 800,
      fill: CREAM,
      max: 204,
      small: true,
      quiet: true
    });
    k.line([[32, 85], [222, 85]], CORAL, 3);
    k.line([[44, 92], [210, 92]], CORAL, 1.8);

    // Bottom wooden chalk tray + felt eraser + chalk sticks
    k.rr(-264, 146, 528, 22, 4, k.lin(0, 146, 0, 168, '#8a5a34', WOOD_DARK), OUT_THIN);
    // Eraser
    k.rr(-196, 130, 68, 16, 3, '#2d2926', OUT_THIN);
    k.rr(-194, 124, 64, 9, 2, '#9a6b42', { stroke: INK, width: 1.8 });
    // Chalk sticks
    k.rr(112, 138, 42, 8, 2, CREAM, { stroke: INK, width: 1.4 });
    k.rr(164, 139, 34, 7, 2, BRASS_HI, { stroke: INK, width: 1.4 });
  });
}

/** Tall frosted-glass clinical demonstration booth anchored at bottom-center (x, y), ~440x540 at scale 1, with folding silhouette behind glass. */
export function frostedBooth(
  k,
  x,
  y,
  { scale = 1, bend = 0, open = 0, glow = 0.6, sign = 'DO NOT DISTURB' } = {}
) {
  k.layer({ x, y, scale }, () => {
    // Contact shadow
    k.ellipse(0, 0, 228, 12, '#00000042');

    // Outer steel-and-slate booth cabinet
    k.rr(-220, -540, 440, 540, [10, 10, 4, 4], k.lin(-220, 0, 220, 0, '#2a4b54', TEAL_DARK, '#2a4b54'), OUT);

    // Top clinical header bar with indicator lamp
    k.rr(-206, -528, 412, 34, 5, TEAL_DARK, OUT_THIN);
    k.text('CLINICAL FLEXION CHAMBER', -20, -506, {
      size: 14,
      font: 'Inter',
      weight: 800,
      fill: CREAM_SHADE,
      tracking: 1.6,
      small: true,
      quiet: true
    });
    k.circle(176, -511, 8, bend >= 0.85 ? CORAL : CYAN, { stroke: INK, width: 2 });

    // Interior chamber & silhouette (clipped to glass opening)
    const ix = -196;
    const iy = -486;
    const iw = 392;
    const ih = 462;
    k.layer({ clip: [ix, iy, iw, ih, 4] }, () => {
      // Backlit studio interior
      const g = clamp(glow);
      k.rect(ix, iy, iw, ih, k.rad(0, -250, 290, '#dff5f0', '#204a54'));
      if (g > 0.01) {
        k.circle(0, -230, 260, k.rad(0, -230, 260, `rgba(244,237,214,${(0.55 * g).toFixed(2)})`, 'rgba(244,237,214,0)'));
      }
      // Interior floor
      k.rect(ix, -44, iw, 24, '#143038');

      // Subtle golden aura & sparkles at extreme bend (>= 0.82)
      if (bend >= 0.82) {
        const u = clamp((bend - 0.82) / 0.14);
        const pulse = 0.82 + 0.18 * Math.sin(k.t * 1.1 * TAU);
        k.circle(
          -4,
          -175,
          165,
          k.rad(-4, -175, 165, `rgba(230,180,70,${(0.68 * u * pulse).toFixed(2)})`, 'rgba(230,180,70,0)')
        );
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + k.t * 0.35;
          const dist = 86 + rnd(i, 7) * 44;
          const sx = -4 + Math.cos(a) * dist;
          const sy = -175 + Math.sin(a) * dist * 0.8;
          const sr = (8 + rnd(i, 8) * 7) * u * (0.75 + 0.25 * Math.sin(k.t * 2.5 + i));
          k.star(sx, sy, sr, BRASS_HI, { points: 4, inner: 0.25, alpha: 0.95 * u });
        }
      }

      // Crisp dark PG silhouette of a person folding progressively deeper
      const floorY = -36;
      const hipX = -32;
      const hipY = -194;
      const kneeX = -18;
      const kneeY = -114;
      const footX = -28;
      const { pts } = spineChain(hipX, hipY, bend, 158, 8);
      const shoulder = pts[6];
      const neck = pts[8];
      const ha = neck[2];
      const headX = neck[0] + Math.cos(ha) * 28;
      const headY = neck[1] + Math.sin(ha) * 28;

      const SIL = '#101f24';
      // Feet & standing legs
      k.line([[hipX, hipY], [kneeX, kneeY], [footX, floorY]], SIL, 34);
      k.line([[hipX - 10, hipY], [kneeX - 10, kneeY], [footX - 10, floorY]], SIL, 24);
      k.rr(footX - 24, floorY - 10, 56, 16, 7, SIL);

      // Curved torso silhouette along spine
      k.line(
        pts.map((p) => [p[0], p[1]]),
        SIL,
        46
      );
      k.circle(hipX, hipY, 24, SIL);
      k.circle(shoulder[0], shoulder[1], 22, SIL);

      // Hanging arms reaching downward toward shins/knees
      const handX = mix(shoulder[0] + 10, footX + 12, clamp(bend));
      const handY = Math.min(floorY - 12, shoulder[1] + 92);
      k.line(
        [[shoulder[0], shoulder[1]], [mix(shoulder[0], handX, 0.5) + 8, mix(shoulder[1], handY, 0.5)], [handX, handY]],
        SIL,
        17
      );

      // Head silhouette
      k.circle(headX, headY, 24, SIL);

      // Frosted sliding glass door (slides right with open 0..1)
      const slideX = clamp(open) * 185;
      k.layer({ x: slideX }, () => {
        // Translucent teal-frosted glass
        k.rect(ix, iy, iw, ih, 'rgba(196, 236, 232, 0.48)');
        // Diagonal frosted glass sheen streaks
        for (const [gx, gw] of [[-160, 44], [-55, 22], [75, 58]]) {
          k.poly(
            [[gx, iy], [gx + gw, iy], [gx + gw - 140, iy + ih], [gx - 140, iy + ih]],
            '#ffffff',
            { alpha: 0.14 }
          );
        }
        // Subtle horizontal privacy frost bands
        for (let fy = iy + 18; fy < iy + ih; fy += 24) {
          k.rect(ix, fy, iw, 2, '#ffffff', { alpha: 0.12 });
        }
        // Left brass door stile & vertical handle
        k.rect(ix, iy, 16, ih, k.lin(ix, 0, ix + 16, 0, BRASS_DARK, BRASS_HI, BRASS), { stroke: INK, width: 2 });
        k.rr(ix + 24, -278, 12, 92, 5, k.lin(ix + 24, 0, ix + 36, 0, BRASS_HI, BRASS_DARK), OUT_THIN);

        // Hanging sign tag on door handle
        if (sign) {
          const sway = Math.sin(k.t * 1.9) * 2.2;
          k.layer({ x: ix + 30, y: -236, rot: sway }, () => {
            k.arc(0, 0, 12, -160, 160, { stroke: BRASS_DARK, width: 3 });
            k.rr(-36, 12, 72, 96, 8, CREAM, OUT_THIN);
            k.rr(-30, 18, 60, 84, 5, null, { stroke: CORAL, width: 2.2 });
            k.circle(0, 26, 4.5, TEAL_DARK);
            const words = String(sign).split(' ');
            const lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : words;
            lines.forEach((w, idx) => {
              k.text(w, 0, 56 + idx * 18, {
                size: 13,
                font: 'Inter',
                weight: 900,
                fill: CORAL_DARK,
                max: 54,
                small: true,
                quiet: true
              });
            });
          });
        }
      });
    });

    // Crisp brass inner frame around glass opening
    k.rr(ix, iy, iw, ih, 4, null, { stroke: BRASS, width: 4 });
    k.rr(ix - 2, iy - 2, iw + 4, ih + 4, 5, null, OUT_THIN);

    // Bottom threshold rail
    k.rr(-224, -22, 448, 22, 4, k.lin(0, -22, 0, 0, BRASS, BRASS_DARK), OUT);
  });
}

/** Bold 1990s public-TV science-show title lettering with teal-and-brass 3D shadow stack and crisp ink stroke. */
export function scienceTitle(k, text, x, y, { size = 128, scale = 1, rot = -2, accent = CYAN } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    const s = { size, font: 'Archivo Black', weight: 400 };
    const stack = [
      [14, 14, INK],
      [11, 11, TEAL_DARK],
      [8, 8, TEAL_MID],
      [4.5, 4.5, BRASS]
    ];
    for (const [dx, dy, col] of stack) {
      k.text(text, dx, dy, { ...s, fill: col, stroke: col, width: 10, quiet: true });
    }
    // Main cream lettering with crisp dark ink stroke
    const w = k.text(text, 0, 0, { ...s, fill: CREAM, stroke: INK, width: 5.5 });
    // Sleek PBS-science underline rule in accent + brass
    if (w > 0) {
      const hw = w * 0.5;
      k.rr(-hw, 14, w, 7, 3, accent, { stroke: INK, width: 2 });
      k.rect(-hw + 14, 24, w - 28, 3.5, BRASS);
    }
  });
}

/** Animated 1990s PBS-style science lower-third card sliding cleanly between from and to above the subtitle band. */
export function chyron(k, heading, sub, from, to, { x = 80, y = 525, accent = CYAN } = {}) {
  const u = k.inOut(from, to, 0.42, 0.35, 'expoOut');
  if (u <= 0.002) return;
  const hStyle = { size: 32, font: 'Inter', weight: 800, align: 'left' };
  const sStyle = { size: 21, font: 'Inter', weight: 600, align: 'left' };
  const w = Math.max(k.measure(heading, hStyle), k.measure(sub, sStyle)) + 64;
  k.layer({ x: x - (1 - u) * 520, y, alpha: clamp(u * 1.4) }, () => {
    // Card body
    k.rr(0, -48, w, 86, [4, 10, 10, 4], '#132a30f0', { stroke: INK, width: 3 });
    // Brass bottom rule & left accent bar
    k.rect(0, -48, 12, 86, accent);
    k.rect(12, 33, w - 16, 5, BRASS);
    // Small telemetry corner tick top-right
    k.line([[w - 22, -40], [w - 10, -40], [w - 10, -28]], accent, 2.2, { alpha: 0.75 });
    // Text
    k.text(heading, 28, -10, { ...hStyle, fill: CREAM });
    k.text(sub, 28, 22, { ...sStyle, fill: accent });
  });
}

/** Brass surveyor's plumb-bob hanging downward from (x, y) (~260px long at scale 1) with optional cyan laser-level beam. */
export function plumbBob(k, x, y, { scale = 1, swing = 0, laser = true } = {}) {
  k.layer({ x, y, scale }, () => {
    // Fixed ceiling mounting bracket
    k.rr(-18, -8, 36, 10, 3, BRASS_DARK, OUT_THIN);
    k.circle(0, 4, 6, BRASS_HI, { stroke: INK, width: 2 });

    // Subtle fixed vertical reference plumb line when laser is on
    if (laser) {
      k.line([[0, 10], [0, 390]], CYAN, 1.4, { dash: [6, 6], alpha: 0.28 });
    }

    // Swinging cord + turned brass weight + laser beam
    k.layer({ x: 0, y: 4, rot: swing }, () => {
      // Optional cyan laser-level beam extending down from the brass tip
      if (laser) {
        const pulse = 0.8 + 0.2 * Math.sin(k.t * 1.4 * TAU);
        k.line([[0, 256], [0, 395]], CYAN, 9, { alpha: 0.22 * pulse });
        k.line([[0, 256], [0, 395]], '#b8fff8', 2.4, { alpha: 0.9 * pulse });
        k.circle(0, 258, 5, '#ffffff', { alpha: 0.85 * pulse });
      }

      // Braided cord
      k.line([[0, 4], [0, 174]], INK, 4.5);
      k.line([[0, 4], [0, 174]], CREAM_SHADE, 2.2);

      // Brass collar nut
      k.rr(-11, 172, 22, 12, 3, k.lin(-11, 0, 11, 0, BRASS_DARK, BRASS_HI, BRASS_DARK), OUT_THIN);

      // Turned solid brass plumb-bob cone (y = 184..256)
      k.poly(
        [[-22, 184], [22, 184], [24, 196], [4, 246], [0, 256], [-4, 246], [-24, 196]],
        k.lin(-24, 0, 24, 0, BRASS_DARK, BRASS_HI, BRASS, BRASS_DARK),
        OUT
      );
      // Calibration rings & specular highlight
      k.line([[-22, 196], [22, 196]], INK, 2);
      k.line([[-18, 208], [18, 208]], BRASS_DARK, 1.8);
      k.line([[-8, 188], [-3, 238]], '#ffffff88', 2.8);
      // Steel needle tip
      k.poly([[-3.5, 244], [3.5, 244], [0, 256]], '#d8e4e8', { stroke: INK, width: 1.6 });
    });
  });
}

/** Official brass-sealed framed plaque anchored at center (x, y), ~460x320 at scale 1, with wax seal and ribbons. */
export function certificate(k, x, y, { scale = 1, deg = 187, rot = 0 } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    // Heavy mahogany plaque frame
    k.rr(-230, -160, 460, 320, 10, k.lin(-230, -160, 230, 160, WOOD, WOOD_DARK), OUT);

    // Brass corner brackets
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        k.poly(
          [
            [sx * 228, sy * 158],
            [sx * 194, sy * 158],
            [sx * 194, sy * 146],
            [sx * 216, sy * 146],
            [sx * 216, sy * 124],
            [sx * 228, sy * 124]
          ],
          BRASS,
          { stroke: INK, width: 1.6 }
        );
      }
    }

    // Inner parchment field
    k.rr(-204, -134, 408, 268, 4, k.rad(0, -10, 260, CREAM, CREAM_SHADE), OUT_THIN);
    // Double formal border
    k.rr(-192, -122, 384, 244, 2, null, { stroke: BRASS_DARK, width: 2.8 });
    k.rr(-186, -116, 372, 232, 2, null, { stroke: TEAL_MID, width: 1.5 });

    // Top mini protractor crest
    k.arc(0, -82, 20, -90, 90, { stroke: BRASS_DARK, width: 3 });
    k.line([[-22, -82], [22, -82]], TEAL_DARK, 2);
    k.circle(0, -82, 3.5, BRASS);

    // Society header
    k.text('ROYAL SOCIETY OF DEEP BENDING', 0, -48, {
      size: 19,
      font: 'Bitter',
      weight: 800,
      fill: TEAL_DARK,
      max: 344,
      tracking: 0.8,
      small: true,
      quiet: true
    });
    k.line([[-132, -36], [132, -36]], BRASS, 2.2);

    // Main certification degree readout
    k.text(`${Math.round(deg)}° — SELF-CONTAINED`, 0, 8, {
      size: 29,
      font: 'Bitter',
      weight: 900,
      fill: INK,
      max: 350,
      small: true,
      quiet: true
    });
    k.line([[-150, 24], [150, 24]], TEAL_MID, 1.8);

    // Subtitle & signature line on left
    k.text('CERTIFIED AUTONOMOUS FLEXION', -34, 52, {
      size: 12.5,
      font: 'Inter',
      weight: 700,
      fill: TEAL_MID,
      tracking: 0.9,
      small: true,
      quiet: true
    });
    k.line([[-158, 92], [-22, 92]], INK, 1.6);
    k.text('DR. B. LUMBAR, CHAIR', -90, 108, {
      size: 11,
      font: 'Lora',
      italic: true,
      weight: 700,
      fill: TEAL_DARK,
      small: true,
      quiet: true
    });

    // Official coral wax seal + swallowtail ribbons (bottom-right)
    const sx = 128;
    const sy = 72;
    // Left & right silk ribbons
    k.poly([[sx - 18, sy + 12], [sx - 30, sy + 54], [sx - 16, sy + 46], [sx - 4, sy + 56], [sx + 2, sy + 14]], TEAL_MID, {
      stroke: INK,
      width: 2
    });
    k.poly([[sx + 4, sy + 14], [sx + 8, sy + 56], [sx + 20, sy + 46], [sx + 34, sy + 54], [sx + 22, sy + 12]], BRASS, {
      stroke: INK,
      width: 2
    });
    // Scalloped wax seal
    k.star(sx, sy, 31, CORAL, { points: 14, inner: 0.84, stroke: CORAL_DARK, width: 2.2 });
    k.circle(sx, sy, 22, CORAL_DARK, { stroke: BRASS_HI, width: 2 });
    k.star(sx, sy, 12, BRASS_HI, { points: 5, inner: 0.45 });
  });
}
