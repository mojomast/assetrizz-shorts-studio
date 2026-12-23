// Rig-aware animation helpers: IK/reach clamping, grounded foot planting and
// stepping, stage<->rig contact transforms, and an articulated rig painter
// with improved sleeve deformation. Pure functions plus one Canvas-2D painter;
// no DOM or Node dependencies. RigInstance in rig.mjs stays untouched for
// legacy callers; tv-rigs.mjs opts into this module for directed performances.

const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const mix = (a, b, u) => a + (b - a) * u;
export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const angleDeg = (p, q) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
const vrot = (p, deg) => {
  const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
  return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca];
};

// Canonical rest endpoints used by AssetRizz baked clips (rig.mjs `rest`).
export const RIG_REST = Object.freeze({
  left_wrist: [234, 895], right_wrist: [652, 895], left_ankle: [354, 1590], right_ankle: [535, 1590],
});
export const ENDPOINTS = Object.freeze(['left_wrist', 'right_wrist', 'left_ankle', 'right_ankle']);
const STOCK_SPEAKING = ['neutral', 'talk_a', 'talk_e', 'talk_m', 'talk_o', 'talk_ee', 'talk_f', 'neutral', 'talk_u', 'talk_l', 'talk_s', 'talk_a'];

// ---- stage <-> item <-> rig transforms ------------------------------------

export function itemToWorld(item, x, y) {
  const a = ((item.rotation ?? 0) * Math.PI) / 180;
  if (item.flip) x = -x;
  const s = item.scale ?? 1;
  return { x: item.x + s * (x * Math.cos(a) - y * Math.sin(a)), y: item.y + s * (x * Math.sin(a) + y * Math.cos(a)) };
}
export function worldToItem(item, wx, wy) {
  const a = ((item.rotation ?? 0) * Math.PI) / 180;
  const s = item.scale ?? 1;
  const dx = (wx - item.x) / s, dy = (wy - item.y) / s;
  let x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a);
  if (item.flip) x = -x;
  return { x, y };
}
// Rig point -> stage world, exactly matching tv-stage's item transform followed
// by drawRigSeat's geometry placement inside the item-local frame.
export function rigToWorld(item, geometry, rigW, rigH, p) {
  const gs = geometry.scale;
  const lx = geometry.x - (rigW * gs) / 2 + p[0] * gs;
  const ly = geometry.y - rigH * gs + p[1] * gs;
  return itemToWorld(item, lx, ly);
}
export function worldToRig(item, geometry, rigW, rigH, world) {
  const local = worldToItem(item, world.x, world.y);
  const gs = geometry.scale;
  return [(local.x - geometry.x + (rigW * gs) / 2) / gs, (local.y - geometry.y + rigH * gs) / gs];
}
// Stage world displacement vector -> rig-space vector (for walk directions).
export function worldDeltaToRig(item, geometry, dx, dy) {
  const a = ((item.rotation ?? 0) * Math.PI) / 180;
  let x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a);
  if (item.flip) x = -x;
  const s = (item.scale ?? 1) * geometry.scale;
  return [x / s, y / s];
}
export function itemScaleToRig(item, geometry) {
  return Math.abs((item?.scale ?? 1) * geometry.scale) || 1e-6;
}

// Grip anchors (prop-local units before prop scale) for common hand props.
const PROP_GRIPS = { cup: [26, -29], mic: [0, -95], table: [0, -150], box: [0, -55], tray: [0, -72], cake: [0, -52], clipboard: [0, -70], phone: [0, -36], bowl: [0, -34] };
export function propGripLocal(kind) { return PROP_GRIPS[kind] ?? [0, -50]; }
// World position of a prop's grip anchor, honouring owner transforms baked
// into the stage item (x, y, scale, rotation, flip).
export function propGripWorld(propItem, offset) {
  const [gx, gy] = propGripLocal(propItem.prop.kind);
  const local = itemToWorld(propItem, gx, gy);
  return offset ? { x: local.x + offset[0], y: local.y + offset[1] } : local;
}

// ---- skeleton & legacy base pose ------------------------------------------

const skeletons = new WeakMap();
export function skeletonOf(actor) {
  const R = actor?.resources;
  if (!R) return null;
  if (skeletons.has(R)) return skeletons.get(R);
  const { aligned } = R;
  const { J, S, torsoRig, headRig, headPivot, rigW, rigH } = aligned;
  const sk = {
    J, S, torsoRig, headRig, headPivot, rigW, rigH, unit: rigH / 1774,
    centerX: (J.left_shoulder[0] + J.right_shoulder[0]) / 2,
    arm: {}, leg: {},
  };
  for (const side of ['left', 'right']) {
    sk.arm[side] = { rest: { root: J[side + '_shoulder'], joint: J[side + '_elbow'], end: J[side + '_wrist'] },
      l1: dist(J[side + '_shoulder'], J[side + '_elbow']), l2: dist(J[side + '_elbow'], J[side + '_wrist']) };
    sk.leg[side] = { rest: { root: J[side + '_hip'], joint: J[side + '_knee'], end: J[side + '_ankle'] },
      l1: dist(J[side + '_hip'], J[side + '_knee']), l2: dist(J[side + '_knee'], J[side + '_ankle']) };
  }
  sk.armLength = sk.arm.left.l1 + sk.arm.left.l2;
  sk.legLength = sk.leg.left.l1 + sk.leg.left.l2;
  sk.hipY = (J.left_hip[1] + J.right_hip[1]) / 2;
  // Rest bounds of feet relative to the ankles (used by ground checks).
  sk.footDrop = {};
  for (const side of ['left', 'right']) {
    const slot = side + '_foot';
    const foot = (R.rigs.get(actor.parts[slot]) ?? torsoRig).parts[slot];
    sk.footDrop[side] = foot?.bounds && foot.pivot ? foot.bounds[3] - foot.pivot[1] : 0;
  }
  skeletons.set(R, sk);
  return sk;
}

// Faithful port of rig.mjs sampleClip for baked AssetRizz clips.
export function sampleClipData(clip, timeSec) {
  if (!clip?.samples?.length) return null;
  const dur = (clip.duration_ms || 1000) / 1000;
  const loop = clip.loop !== false;
  let t = timeSec;
  if (loop) t = ((t % dur) + dur) % dur; else t = Math.max(0, Math.min(dur - 0.0001, t));
  const fps = clip.fps || 20;
  const f = t * fps;
  const i0 = Math.max(0, Math.min(clip.samples.length - 1, Math.floor(f)));
  const i1 = Math.max(0, Math.min(clip.samples.length - 1, i0 + 1));
  const u = f - i0;
  const a = clip.samples[i0]?.state, b = clip.samples[i1]?.state;
  if (!a || !b) return null;
  const sample = {
    head_angle: mix(a.head_angle ?? 0, b.head_angle ?? 0, u),
    head_variant: u < 0.5 ? a.head_variant : b.head_variant,
    left_projection: a.left_projection ?? 1, right_projection: a.right_projection ?? 1,
  };
  for (const key of ENDPOINTS) {
    const p = a[key] ?? RIG_REST[key], q = b[key] ?? RIG_REST[key];
    sample[key] = [mix(p[0], q[0], u), mix(p[1], q[1], u)];
  }
  return sample;
}

// Faithful port of rig.mjs computePose for stock clips (idle/wave/typing/...).
export function stockPose(J, animName, t, clipSample) {
  const s = Math.sin(t * TAU);
  const lw0 = J.left_wrist, rw0 = J.right_wrist, la0 = J.left_ankle, ra0 = J.right_ankle;
  const v = {
    left_wrist: [...lw0], right_wrist: [...rw0], left_ankle: [...la0], right_ankle: [...ra0],
    head_angle: 1.2 * s, head_variant: 'neutral', left_projection: 1, right_projection: 1, right_elbow_override: null,
  };
  if (clipSample) {
    // Baked clips are authored on a canonical skeleton; retarget as offsets from rest wrists/ankles.
    for (const key of ENDPOINTS) {
      v[key][0] += clipSample[key][0] - RIG_REST[key][0];
      v[key][1] += clipSample[key][1] - RIG_REST[key][1];
    }
    v.head_angle = clipSample.head_angle;
    v.head_variant = clipSample.head_variant || 'neutral';
    v.left_projection = clipSample.left_projection ?? 1;
    v.right_projection = clipSample.right_projection ?? 1;
    // AssetRizz idle samples sit on the A-pose wrists. Soften that hang so a
    // standing actor never reads as a mannequin even before personality layers.
    if (animName === 'idle' || !animName) {
      const leftOut = clipSample.left_wrist[0] - RIG_REST.left_wrist[0];
      const rightOut = clipSample.right_wrist[0] - RIG_REST.right_wrist[0];
      if (Math.abs(leftOut) < 8 && Math.abs(rightOut) < 8) {
        v.left_wrist = [v.left_wrist[0] + 42, v.left_wrist[1] + 16];
        v.right_wrist = [v.right_wrist[0] - 42, v.right_wrist[1] + 18];
      }
    }
    return v;
  }
  if (animName === 'apose') v.head_angle = 0;
  else if (animName === 'idle' || !animName) {
    // Relaxed hang instead of the identical stiff A-pose: elbows soften and
    // wrists drop a few centimetres so idle never reads as a mannequin.
    v.left_wrist = [lw0[0] + 42, lw0[1] + 16];
    v.right_wrist = [rw0[0] - 42, rw0[1] + 18];
    v.head_angle = 1.1 * s;
  }
  else if (animName === 'walk') {
    v.left_ankle = [la0[0] + 24 * s, la0[1] - 14 * Math.max(0, s)];
    v.right_ankle = [ra0[0] - 24 * s, ra0[1] - 14 * Math.max(0, -s)];
    v.left_wrist = [lw0[0] + 18 * s, lw0[1] - 6 * Math.abs(s)];
    v.right_wrist = [rw0[0] + 18 * s, rw0[1] - 6 * Math.abs(s)];
  } else if (animName === 'speaking') {
    v.head_variant = STOCK_SPEAKING[Math.floor(t * STOCK_SPEAKING.length * 3) % STOCK_SPEAKING.length];
    v.head_angle = 2.0 * Math.sin(t * TAU * 2);
    v.right_wrist = [rw0[0] + 22 * Math.sin(t * TAU * 2), rw0[1] - 28 * Math.max(0, Math.sin(t * TAU * 2))];
  } else if (animName === 'wave') {
    const q = smooth((t - 0.03) / 0.25) * (1 - smooth((t - 0.72) / 0.25));
    const sh = J.right_shoulder, restEl = J.right_elbow, restWr = J.right_wrist;
    const a = (mix(angleDeg(sh, restEl), 38.0, q) * Math.PI) / 180;
    const b = ((mix(angleDeg(restEl, restWr), 252.0, q) + 9.0 * Math.sin(t * TAU * 4) * q) * Math.PI) / 180;
    const l1 = dist(sh, restEl), l2 = dist(restEl, restWr);
    const mid = [sh[0] + l1 * Math.cos(a), sh[1] + l1 * Math.sin(a)];
    v.right_elbow_override = mid;
    v.right_wrist = [mid[0] + l2 * Math.cos(b), mid[1] + l2 * Math.sin(b)];
    v.head_angle = 1.5 * s;
  } else if (animName === 'typing') {
    const left = Math.sin(t * TAU * 4), right = Math.sin(t * TAU * 4 + Math.PI * 0.7);
    v.left_wrist = [355.0 + 9.0 * left, 845.0 + 4.0 * left];
    v.right_wrist = [635.0 + 9.0 * right, 845.0 + 4.0 * right];
    v.head_angle = 0.6 * s;
    v.left_projection = 0.88; v.right_projection = 0.88;
  } else if (animName === 'sit' || animName === 'sit-down' || animName === 'seated') {
    v.left_ankle = [la0[0] + 52, la0[1] - 168];
    v.right_ankle = [ra0[0] - 52, ra0[1] - 168];
    v.left_wrist = [lw0[0] + 28, lw0[1] + 36];
    v.right_wrist = [rw0[0] - 28, rw0[1] + 38];
    v.head_angle = 0.8 * s;
  } else if (t > 0.48 && t < 0.52) v.head_variant = 'blink';
  return v;
}

// Legacy pose (rig.mjs semantics) for an actor plus optional custom-motion deltas.
export function basePose(actor, { clip = 'idle', time = 0, clipData, custom = false, poseDelta, viseme, talking = false } = {}) {
  const sk = skeletonOf(actor);
  if (!sk) return null;
  const R = actor.resources;
  const sample = custom ? null : sampleClipData(clipData ?? R.animClips.get(clip), time);
  const pose = stockPose(sk.J, clip === 'apose' ? 'apose' : clip, clip === 'apose' ? 0 : (time % 1), sample);
  if (poseDelta) {
    for (const key of ENDPOINTS) {
      if (!poseDelta[key]) continue;
      pose[key][0] += poseDelta[key][0];
      pose[key][1] += poseDelta[key][1];
    }
    if (poseDelta.right_wrist?.some(n => n !== 0)) pose.right_elbow_override = null;
    pose.head_angle += poseDelta.head_angle ?? 0;
    pose.head_variant = poseDelta.head_variant ?? pose.head_variant;
  }
  if (viseme && viseme !== 'neutral') pose.head_variant = viseme;
  else if (viseme === 'neutral' && talking) pose.head_variant = 'neutral';
  pose.torso = [0, 0];
  pose.head = [0, 0];
  return pose;
}

export function restPose(sk) {
  return {
    left_wrist: [...sk.J.left_wrist], right_wrist: [...sk.J.right_wrist],
    left_ankle: [...sk.J.left_ankle], right_ankle: [...sk.J.right_ankle],
    head_angle: 0, head_variant: 'neutral', left_projection: 1, right_projection: 1, right_elbow_override: null,
    torso: [0, 0], head: [0, 0],
  };
}

export function copyPose(pose) {
  return {
    ...pose,
    left_wrist: [...pose.left_wrist], right_wrist: [...pose.right_wrist],
    left_ankle: [...pose.left_ankle], right_ankle: [...pose.right_ankle],
    torso: [...(pose.torso ?? [0, 0])], head: [...(pose.head ?? [0, 0])],
  };
}

// Linear blend between two poses; non-numeric fields follow `b`.
export function blendPoses(a, b, u) {
  if (u <= 0) return copyPose(a);
  if (u >= 1) return copyPose(b);
  const out = copyPose(b);
  for (const key of ENDPOINTS) out[key] = [mix(a[key][0], b[key][0], u), mix(a[key][1], b[key][1], u)];
  out.head_angle = mix(a.head_angle, b.head_angle, u);
  out.torso = [mix(a.torso?.[0] ?? 0, b.torso?.[0] ?? 0, u), mix(a.torso?.[1] ?? 0, b.torso?.[1] ?? 0, u)];
  out.head = [mix(a.head?.[0] ?? 0, b.head?.[0] ?? 0, u), mix(a.head?.[1] ?? 0, b.head?.[1] ?? 0, u)];
  out.left_projection = mix(a.left_projection ?? 1, b.left_projection ?? 1, u);
  out.right_projection = mix(a.right_projection ?? 1, b.right_projection ?? 1, u);
  if (a.head_variant !== b.head_variant) out.head_variant = u < 0.5 ? a.head_variant : b.head_variant;
  out.right_elbow_override = u < 0.5 ? a.right_elbow_override : b.right_elbow_override;
  return out;
}

// ---- inverse kinematics & reach constraints -------------------------------

function reachClamp(raw, l1, l2, opts = {}) {
  const maxExt = opts.maxExt ?? 0.985, minFold = opts.minFold ?? 0.16;
  const maxD = (l1 + l2) * maxExt;
  const minD = Math.min(maxD, Math.max(Math.abs(l1 - l2) + 1, (l1 + l2) * minFold));
  return { d: clamp(raw, minD, maxD), maxD, minD };
}

// Adaptive elbow branch: keeps the elbow on the outer/lower side of the
// shoulder-wrist chord (natural for hanging, raised and reaching arms) while
// staying mirror-symmetric. Knees keep the original rig.mjs outward branches.
export function solveTwoBone(root, restJoint, restEnd, target, { side = 'right', projection = 1, knee = false, centerX, maxExt, minFold, branch } = {}) {
  const l1 = dist(root, restJoint) * projection, l2 = dist(restJoint, restEnd) * projection;
  const dx = target[0] - root[0], dy = target[1] - root[1];
  const raw = Math.hypot(dx, dy);
  const { d, maxD, minD } = reachClamp(raw || 1e-6, l1, l2, { maxExt, minFold });
  const ux = (dx / (raw || 1)) || 0, uy = (dy / (raw || 1)) || 1;
  const end = [root[0] + ux * d, root[1] + uy * d];
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  const at = (b) => [root[0] + ux * along - b * uy * h, root[1] + uy * along + b * ux * h];
  let chosen, usedBranch;
  if (knee) {
    usedBranch = branch ?? (side === 'left' ? 1 : -1);
    chosen = at(usedBranch);
  } else {
    const plus = at(1), minus = at(-1);
    const baseScore = p => Math.abs(p[0] - centerX) + 0.8 * (p[1] - (root[1] + uy * along));
    if (branch === 1 || branch === -1) { usedBranch = branch; chosen = branch === 1 ? plus : minus; }
    else if (baseScore(plus) >= baseScore(minus)) { usedBranch = 1; chosen = plus; }
    else { usedBranch = -1; chosen = minus; }
  }
  return {
    joint: chosen, end, branch: usedBranch,
    clamped: raw > maxD + 1e-6 || raw < minD - 1e-6, overreach: Math.max(0, raw - maxD), shortfall: Math.max(0, minD - raw),
    reach: d / (l1 + l2 || 1), requestedReach: raw / (l1 + l2 || 1), raw, maxReach: maxD, minReach: minD,
  };
}

export function solveArm(sk, side, target, opts = {}) {
  const arm = sk.arm[side];
  return solveTwoBone(arm.rest.root, arm.rest.joint, arm.rest.end, target, {
    side, projection: opts.projection ?? 1, centerX: sk.centerX, maxExt: opts.maxExt ?? 0.982, minFold: opts.minFold ?? 0.16, branch: opts.branch,
  });
}
export function solveLeg(sk, side, target, opts = {}) {
  const leg = sk.leg[side];
  // Legs allow 1.2% extension slack so planted/foot-offset targets reach the
  // ground plane exactly (rig art legs are authored straight at rest).
  return solveTwoBone(leg.rest.root, leg.rest.joint, leg.rest.end, target, {
    side, knee: true, maxExt: opts.maxExt ?? 1.012, minFold: opts.minFold ?? 0.22,
  });
}

// Apply bounded joint adjustment/clamping to a pose. Limbs that would exceed
// their reach envelope are pulled back onto the reachable annulus (hands never
// fly off the arm, ankles never sink below the ground plane); the clamped
// targets become the drawn pose. With the free-joint offset rigs there is no
// true analytic IK for authored joint offsets, so targets are clamped here
// instead of being solved against an arbitrary skeleton.
export function resolvePose(sk, input, opts = {}) {
  const pose = copyPose(input);
  const groundTolerance = opts.groundTolerance ?? 0.5;
  pose.head_angle = clamp(pose.head_angle ?? 0, -(opts.maxHead ?? 60), opts.maxHead ?? 60);
  const arms = {}, legs = {};
  let maxOverreach = 0, clampedCount = 0;
  for (const side of ['left', 'right']) {
    const projection = pose[side + '_projection'] ?? 1;
    let arm;
    if (side === 'right' && pose.right_elbow_override && Number.isFinite(pose.right_elbow_override[0])) {
      // Stock wave fallback (no baked wave clip): honour the authored elbow.
      const tip = [...pose.right_wrist];
      const E = pose.right_elbow_override;
      arm = { joint: [...E], end: tip, branch: 0, clamped: false, overreach: 0, reach: dist(sk.J.right_shoulder, tip) / sk.armLength };
    } else arm = solveArm(sk, side, pose[side + '_wrist'], { projection, centerX: sk.centerX });
    if (arm.clamped) clampedCount++;
    maxOverreach = Math.max(maxOverreach, arm.overreach || 0);
    pose[side + '_wrist'] = arm.end;
    arms[side] = arm;
    // Feet: never below the ground plane; clamped to the leg reach envelope.
    const restAnkle = sk.J[side + '_ankle'];
    const ankle = [pose[side + '_ankle'][0], Math.min(pose[side + '_ankle'][1], restAnkle[1] + groundTolerance)];
    const leg = solveLeg(sk, side, ankle, { centerX: sk.centerX });
    if (leg.clamped) clampedCount++;
    maxOverreach = Math.max(maxOverreach, leg.overreach || 0);
    pose[side + '_ankle'] = leg.end;
    legs[side] = leg;
  }
  // Keep the head shift bounded so breathing/nods never detach the neck.
  const headLimit = sk.rigH * 0.035;
  pose.head = [clamp(pose.head[0], -headLimit, headLimit), clamp(pose.head[1], -headLimit, headLimit)];
  let penetration = 0;
  for (const side of ['left', 'right']) penetration = Math.max(penetration, pose[side + '_ankle'][1] - sk.J[side + '_ankle'][1] - groundTolerance);
  return {
    pose, arms, legs, clamped: clampedCount, maxOverreach,
    penetration: Math.max(0, penetration),
    clamps: { left: arms.left.clamped, right: arms.right.clamped, leftLeg: legs.left.clamped, rightLeg: legs.right.clamped },
  };
}

// Ground contact report in canonical rig units (positive lift = off ground).
export function grounding(sk, pose) {
  const out = { penetration: 0, contact: true, feet: {} };
  for (const side of ['left', 'right']) {
    const rest = sk.J[side + '_ankle'][1];
    const dy = pose[side + '_ankle'][1] - rest; // +down (penetration), -up (lift)
    const lift = Math.max(0, -dy);
    const pen = Math.max(0, dy);
    out.penetration = Math.max(out.penetration, pen);
    out.feet[side] = { lift, penetration: pen, contact: lift < 1.5 };
  }
  out.contact = out.feet.left.contact || out.feet.right.contact;
  return out;
}

// ---- stepping synchronized with placement paths ---------------------------

// Build linear movement segments from a placement exactly like lib/stage.mjs
// position(): anchor starts at (x,y,start), every later key forms a segment
// from the previous anchor. Returns stage-space segments with absolute times.
export function placementSegments(placement) {
  const segments = [];
  if (!placement?.path?.length) return segments;
  let x = placement.x, y = placement.y, at = placement.start ?? 0;
  for (const key of placement.path) {
    if (key.at > at && (key.x !== x || key.y !== y)) {
      segments.push({ t0: at, t1: key.at, x0: x, y0: y, x1: key.x, y1: key.y,
        length: Math.hypot(key.x - x, key.y - y) });
    }
    x = key.x; y = key.y; at = key.at;
  }
  return segments;
}

// Aligned step schedule over a whole walk of total rig distance D: one short
// start step (A) and closing step (A) around m full steps (4A each pair... S=2A),
// so planted feet drift backwards at exactly body speed (no world sliding) and
// both feet return to rest offsets at the final destination.
export function alignedStep(distance, total, legLength, { liftRatio = 0.042 } = {}) {
  const dir = [1, 0];
  const zero = { leftOffset: 0, rightOffset: 0, leftLift: 0, rightLift: 0, swing: null, closing: false, step: 0, steps: 1, stride: 0 };
  if (!(total > 4) || distance < 0) return zero;
  const d = clamp(distance, 0, total);
  const avgStride = clamp(legLength * 0.30, 0.16 * legLength, 0.36 * legLength);
  const n = Math.max(1, Math.round(total / avgStride));
  const S = total / n, A = S / 2;
  const liftH = legLength * liftRatio;
  const out = { leftOffset: 0, rightOffset: 0, leftLift: 0, rightLift: 0, swing: null, closing: false, step: 0, steps: n, stride: S, dir };
  const startEnd = A;
  const middleEnd = A + (n - 1) * S;
  let step, q, kind;
  if (d <= startEnd) { step = 0; q = d / A; kind = 'start'; }
  else if (d < middleEnd) {
    const local = d - startEnd;
    step = 1 + Math.floor(local / S);
    q = (local - (step - 1) * S) / S; kind = 'middle';
  } else { step = n; q = clamp((d - middleEnd) / A, 0, 1); kind = 'closing'; }
  const swingLeft = step % 2 === 0;
  let swingOffset, stanceOffset;
  if (kind === 'start') { swingOffset = A * smooth(q); stanceOffset = -A * q; }
  else if (kind === 'middle') { swingOffset = -A + 2 * A * smooth(q); stanceOffset = A - 2 * A * q; }
  else { swingOffset = -A + A * smooth(q); stanceOffset = A - A * q; }
  const lift = q <= 0 || q >= 1 ? 0 : liftH * Math.pow(Math.sin(Math.PI * q), 0.35);
  if (swingLeft) { out.leftOffset = swingOffset; out.rightOffset = stanceOffset; out.leftLift = lift; if (lift > 0) out.swing = 'left'; }
  else { out.rightOffset = swingOffset; out.leftOffset = stanceOffset; out.rightLift = lift; if (lift > 0) out.swing = 'right'; }
  out.closing = kind === 'closing';
  out.step = step; out.q = q; out.kind = kind;
  return out;
}

// World-time sample of walking state for an actor item. Returns zero offsets
// when the placement is not currently moving. `item` needs x/y/rotation/flip/
// scale (actor placement), `geometry` the rig geometry, `sk` the skeleton.
export function walkFootOffsets(placement, item, geometry, sk, t) {
  const still = { left: [0, 0], right: [0, 0], moving: false, dir: [1, 0], cumulative: 0, total: 0, speed: 0, remaining: 0, step: null };
  const segments = placementSegments(placement);
  if (!segments.length) return still;
  let elapsed = 0, totalLen = 0;
  for (const s of segments) { s.cum = totalLen; totalLen += s.length; s.duration = s.t1 - s.t0; }
  const factor = itemScaleToRig(item, geometry);
  let current = null, cumulative = 0;
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (t >= s.t0 && t < s.t1) {
      const u = (t - s.t0) / s.duration;
      current = { ...s, index: i, u };
      cumulative = s.cum + s.length * u;
      break;
    }
    if (t >= s.t1) cumulative = s.cum + s.length;
  }
  if (!current) return { ...still, moving: false };
  totalLen = totalLen || 1;
  elapsed = segments.reduce((sum, s) => sum + s.duration, 0) || 1;
  const totalRig = totalLen / factor;
  const distRig = cumulative / factor;
  const dirWorld = [(current.x1 - current.x0) / current.length, (current.y1 - current.y0) / current.length];
  const dirRig = worldDeltaToRig(item, geometry, dirWorld[0], dirWorld[1]);
  const dl = Math.hypot(dirRig[0], dirRig[1]) || 1;
  dirRig[0] /= dl; dirRig[1] /= dl;
  const step = alignedStep(distRig, totalRig, sk.legLength);
  const lift = (0, -1);
  const out = {
    moving: true, dir: dirRig, cumulative: distRig, total: totalRig,
    speed: current.length / (factor * current.duration), remaining: Math.max(0, totalRig - distRig),
    segment: current.index, segments: segments.length, step,
    left: [dirRig[0] * step.leftOffset, dirRig[1] * step.leftOffset - step.leftLift],
    right: [dirRig[0] * step.rightOffset, dirRig[1] * step.rightOffset - step.rightLift],
  };
  return out;
}

// ---- articulated rig painter ----------------------------------------------

function drawTexturedTriangle(ctx, img, d0, d1, d2, s0, s1, s2) {
  const cx = (d0[0] + d1[0] + d2[0]) / 3, cy = (d0[1] + d1[1] + d2[1]) / 3;
  const expand = (p) => {
    const dx = p[0] - cx, dy = p[1] - cy, len = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / len) * 1.15, p[1] + (dy / len) * 1.15];
  };
  const e0 = expand(d0), e1 = expand(d1), e2 = expand(d2);
  const x0 = d0[0], y0 = d0[1], x1 = d1[0], y1 = d1[1], x2 = d2[0], y2 = d2[1];
  const u0 = s0[0], v0 = s0[1], u1 = s1[0], v1 = s1[1], u2 = s2[0], v2 = s2[1];
  const denom = u0 * (v1 - v2) - v0 * (u1 - u2) + (u1 * v2 - u2 * v1);
  if (Math.abs(denom) < 1e-5) return;
  const a = (x0 * (v1 - v2) - v0 * (x1 - x2) + (x1 * v2 - x2 * v1)) / denom;
  const c = (u0 * (x1 - x2) - x0 * (u1 - u2) + (u1 * x2 - u2 * x1)) / denom;
  const e = (u0 * (v1 * x2 - v2 * x1) - v0 * (u1 * x2 - u2 * x1) + x0 * (u1 * v2 - u2 * v1)) / denom;
  const b = (y0 * (v1 - v2) - v0 * (y1 - y2) + (y1 * v2 - y2 * v1)) / denom;
  const d = (u0 * (y1 - y2) - y0 * (u1 - u2) + (u1 * y2 - u2 * y1)) / denom;
  const f = (u0 * (v1 * y2 - v2 * y1) - v0 * (u1 * y2 - u2 * y1) + y0 * (u1 * v2 - u2 * v1)) / denom;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

// Two articulated strips (upper arm / forearm) instead of one quadratic arc
// across both bones. Each texture half maps onto its own constant-length bone
// with a small overlap at the elbow, so wide gestures no longer stretch the
// sleeve texture along a long bulging curve.
export function drawArticulatedSleeve(ctx, texture, rig, shoulder, elbow, wrist, scale, offsetX) {
  if (!texture) return;
  const hwTop = rig?.arm_deformation?.half_width_top || 50;
  const hwBot = rig?.arm_deformation?.half_width_bottom || 36;
  const hwMid = (hwTop + hwBot) / 2;
  const tw = texture.width - 1, th = texture.height - 1;
  const steps = 6;
  const strip = (A, B, v0, v1, w0, w1, topTuck) => {
    const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, px = -uy, py = ux;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps;
      const d0 = t0 * len, d1 = t1 * len;
      const k0 = topTuck ? 0.54 + 0.46 * smooth(t0 * 3.64) : 1;
      const k1 = topTuck ? 0.54 + 0.46 * smooth(t1 * 3.64) : 1;
      const h0 = (w0 + (w1 - w0) * t0) * k0, h1 = (w0 + (w1 - w0) * t1) * k1;
      const a0 = [offsetX + (A[0] + ux * d0 + px * h0) * scale, (A[1] + uy * d0 + py * h0) * scale];
      const b0 = [offsetX + (A[0] + ux * d0 - px * h0) * scale, (A[1] + uy * d0 - py * h0) * scale];
      const a1 = [offsetX + (A[0] + ux * d1 + px * h1) * scale, (A[1] + uy * d1 + py * h1) * scale];
      const b1 = [offsetX + (A[0] + ux * d1 - px * h1) * scale, (A[1] + uy * d1 - py * h1) * scale];
      const va = (v0 + (v1 - v0) * t0) * th, vb = (v0 + (v1 - v0) * t1) * th;
      drawTexturedTriangle(ctx, texture, a0, b0, a1, [0, va], [tw, va], [0, vb]);
      drawTexturedTriangle(ctx, texture, b0, b1, a1, [tw, va], [tw, vb], [0, vb]);
    }
  };
  const over = 0.055;
  const upperEnd = [elbow[0] + (elbow[0] - shoulder[0]) * over, elbow[1] + (elbow[1] - shoulder[1]) * over];
  const lowerStart = [elbow[0] - (wrist[0] - elbow[0]) * over, elbow[1] - (wrist[1] - elbow[1]) * over];
  strip(shoulder, upperEnd, 0, 0.5 + over * 0.5, hwTop, hwMid * 1.03, true);
  strip(lowerStart, wrist, 0.5 - over * 0.5, 1, hwMid * 1.03, hwBot, false);
}

function drawRigPart(ctx, img, spec, target, rotDeg, scale, offsetX) {
  if (!img || !spec) return;
  const [x0, y0] = spec.bounds;
  const px = (spec.pivot[0] - x0) * scale, py = (spec.pivot[1] - y0) * scale;
  const w = (img.naturalWidth || img.width) * scale, h = (img.naturalHeight || img.height) * scale;
  ctx.save();
  ctx.translate(offsetX + target[0] * scale, target[1] * scale);
  if (Math.abs(rotDeg) > 0.005) ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.drawImage(img, -px, -py, w, h);
  ctx.restore();
}

function drawAccessory(ctx, img, item, anchor, rotDeg, scale, offsetX) {
  if (!img || !item) return;
  const s = (item.scale || 1) * scale;
  const w = (img.naturalWidth || img.width) * s, h = (img.naturalHeight || img.height) * s;
  ctx.save();
  ctx.translate(offsetX + (anchor[0] + (item.x || 0)) * scale, (anchor[1] + (item.y || 0)) * scale);
  if (Math.abs(rotDeg) > 0.005) ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawClothingOverlay(ctx, img, meta, item, scale, offsetX) {
  if (!img || !meta || !item) return;
  const [x0, y0, x1, y1] = item.fit || meta.bbox || [0, 0, 887, 1774];
  const cx = (x0 + x1) / 2 + (item.x || 0), cy = (y0 + y1) / 2 + (item.y || 0);
  const w = (x1 - x0) * (item.scale || 1) * scale, h = (y1 - y0) * (item.scale || 1) * scale;
  ctx.save();
  ctx.translate(offsetX + cx * scale, cy * scale);
  if (item.fit && meta.slot === 'top' && img.height > 2 * img.width) {
    ctx.drawImage(img, img.width * 0.11, img.height * 0.19, img.width * 0.78, img.height * 0.36, -w / 2, -h / 2, w, h);
  } else if (item.fit && meta.slot === 'outfit') {
    ctx.drawImage(img, img.width * 0.2, 0, img.width * 0.6, img.height, -w * 0.31, -h / 2, w * 0.62, h);
  } else ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

const add = (p, q) => [p[0] + (q?.[0] ?? 0), p[1] + (q?.[1] ?? 0)];

// Paint one rig with resolved joints inside the current item-local transform.
// `resolved` is the output of resolvePose, `pose` its clamped pose.
export function drawActor(ctx, actor, opts) {
  if (!actor?.resources) return null;
  const R = actor.resources;
  const { rigs, slotImgs, accImgs, clImgs, accessories, clothing, clMeta } = R;
  const { aligned, heads, sharedKeyboard, sharedTypingHand } = R;
  const { torsoRig, headRig, J, S, headPivot, rigH, rigW } = aligned;
  const scale = opts.scale ?? 0.42, flip = !!opts.flip, clip = opts.clip || 'idle';
  const pose = opts.pose;
  const { arms, legs } = opts.resolved ?? resolvePose(skeletonOf(actor), pose);
  const torso = pose.torso ?? [0, 0], headShift = pose.head ?? [0, 0];
  const upper = add(torso, [0, 0]);
  ctx.save();
  ctx.translate(opts.x, opts.y);
  if (flip) ctx.scale(-1, 1);
  ctx.translate(0, -rigH * scale);
  const offsetX = -(rigW * scale) / 2;
  const isTyping = clip === 'typing';

  if (accessories.back && accImgs.back) drawAccessory(ctx, accImgs.back, accessories.back, add(S.back || torsoRig.parts.body.pivot, upper), 0, scale, offsetX);

  if (isTyping) {
    ctx.save();
    ctx.fillStyle = '#533123'; ctx.strokeStyle = '#915f3d'; ctx.lineWidth = Math.max(1, 3 * scale);
    for (const lx of [78, 778]) {
      ctx.beginPath(); ctx.roundRect(offsetX + lx * scale, 1040 * scale, 26 * scale, 695 * scale, 5 * scale);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // Legs stay in the planted frame (never shifted by torso breathing/sway).
  for (const side of ['left', 'right']) {
    const hip = J[side + '_hip'], knee = J[side + '_knee'], ankle = J[side + '_ankle'];
    const mid = legs[side].joint, tip = legs[side].end;
    const da = angleDeg(hip, mid) - angleDeg(hip, knee);
    const db = angleDeg(mid, tip) - angleDeg(knee, ankle);
    const thighRig = rigs.get(actor.parts[side + '_thigh']) || torsoRig;
    const shinRig = rigs.get(actor.parts[side + '_shin']) || torsoRig;
    const footRig = rigs.get(actor.parts[side + '_foot']) || torsoRig;
    drawRigPart(ctx, slotImgs[side + '_thigh'], thighRig.parts[side + '_thigh'], hip, da, scale, offsetX);
    drawRigPart(ctx, slotImgs[side + '_shin'], shinRig.parts[side + '_shin'], mid, db, scale, offsetX);
    drawRigPart(ctx, slotImgs[side + '_foot'], footRig.parts[side + '_foot'], tip, 0, scale, offsetX);
  }

  // Upper body group: translated by breathing lift, weight shift and posture.
  drawRigPart(ctx, slotImgs.body, torsoRig.parts.body, add(torsoRig.parts.body.pivot, upper), 0, scale, offsetX);

  ctx.save();
  ctx.translate((upper[0]) * scale, (upper[1]) * scale);
  for (const cslot of ['bottom', 'shoes', 'top', 'outfit']) {
    if (clothing[cslot] && clImgs[cslot]) drawClothingOverlay(ctx, clImgs[cslot], clMeta.get(clothing[cslot].id), clothing[cslot], scale, offsetX);
  }
  ctx.restore();

  if (accessories.neck_acc && accImgs.neck_acc) drawAccessory(ctx, accImgs.neck_acc, accessories.neck_acc, add(S.neck_acc || headPivot, upper), 0, scale, offsetX);

  const headPivotShifted = add(add(headPivot, upper), headShift);
  const cachedHead = heads.get(pose.head_variant) || slotImgs.head;
  drawRigPart(ctx, cachedHead, headRig.parts.head, headPivotShifted, pose.head_angle, scale, offsetX);

  for (const sock of ['eyes', 'head_top']) {
    if (accessories[sock] && accImgs[sock]) {
      const basePt = S[sock] || headPivot;
      const localY = basePt[1] + (accessories[sock].crownOffset ?? 0);
      const rotRel = vrot([basePt[0] - headPivot[0], localY - headPivot[1]], pose.head_angle);
      // Head accessories follow the head shift as well as the torso shift.
      drawAccessory(ctx, accImgs[sock], accessories[sock], add([headPivotShifted[0] + rotRel[0], headPivotShifted[1] + rotRel[1]], [0, 0]), pose.head_angle, scale, offsetX);
    }
  }

  if (isTyping) {
    ctx.save();
    ctx.fillStyle = '#5d3523'; ctx.strokeStyle = '#e6b47b'; ctx.lineWidth = Math.max(1, 4 * scale);
    ctx.beginPath(); ctx.roundRect(offsetX + 55 * scale, 960 * scale, 775 * scale, 92 * scale, 12 * scale);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a36a40'; ctx.fillRect(offsetX + 55 * scale, 952 * scale, 775 * scale, 26 * scale);
    if (sharedKeyboard) ctx.drawImage(sharedKeyboard, offsetX + 230 * scale, 865 * scale, 430 * scale, 145 * scale);
    ctx.restore();
  }

  const wrists = {};
  for (const side of ['left', 'right']) {
    const solved = arms[side];
    const sh = add(J[side + '_shoulder'], upper);
    const mid = add(solved.joint, upper), tip = add(solved.end, upper);
    const el = J[side + '_elbow'], wr = J[side + '_wrist'];
    const da = angleDeg(sh, mid) - angleDeg(sh, el);
    const db = angleDeg(mid, tip) - angleDeg(el, wr);
    wrists[side] = tip;
    const sleeveCid = actor.parts[side + '_sleeve'];
    const useSegmented = actor.parts[side + '_upper_arm'] !== sleeveCid || actor.parts[side + '_forearm'] !== sleeveCid;
    if (useSegmented) {
      const uRig = rigs.get(actor.parts[side + '_upper_arm']) || torsoRig;
      const fRig = rigs.get(actor.parts[side + '_forearm']) || torsoRig;
      drawRigPart(ctx, slotImgs[side + '_upper_arm'], uRig.parts[side + '_upper_arm'], sh, da, scale, offsetX);
      drawRigPart(ctx, slotImgs[side + '_forearm'], fRig.parts[side + '_forearm'], mid, db, scale, offsetX);
    } else {
      drawArticulatedSleeve(ctx, slotImgs[side + '_sleeve'], rigs.get(sleeveCid) || torsoRig, sh, mid, tip, scale, offsetX);
    }
    if (isTyping && sharedTypingHand) {
      ctx.save();
      const hx = offsetX + (tip[0] - 45) * scale, hy = (tip[1] - 5) * scale;
      const hw = 90 * scale, hh = 125 * scale;
      if (side === 'left') { ctx.translate(hx + hw, hy); ctx.scale(-1, 1); ctx.drawImage(sharedTypingHand, 0, 0, hw, hh); }
      else ctx.drawImage(sharedTypingHand, hx, hy, hw, hh);
      ctx.restore();
    } else {
      const hRig = rigs.get(actor.parts[side + '_hand']) || torsoRig;
      drawRigPart(ctx, slotImgs[side + '_hand'], hRig.parts[side + '_hand'], tip, db * 0.6, scale, offsetX);
    }
    const cRig = rigs.get(actor.parts[side + '_shoulder_cap']) || torsoRig;
    drawRigPart(ctx, slotImgs[side + '_shoulder_cap'], cRig.parts[side + '_shoulder_cap'], sh, 0, scale, offsetX);
  }

  if (accessories.left_hand_prop && accImgs.left_hand_prop && wrists.left) drawAccessory(ctx, accImgs.left_hand_prop, accessories.left_hand_prop, wrists.left, 0, scale, offsetX);
  if (accessories.right_hand_prop && accImgs.right_hand_prop && wrists.right) drawAccessory(ctx, accImgs.right_hand_prop, accessories.right_hand_prop, wrists.right, 0, scale, offsetX);

  const headTop = S.head_top || headPivot;
  const rotRel = vrot([headTop[0] - headPivot[0], headTop[1] - headPivot[1]], pose.head_angle);
  const localHead = [headPivot[0] + upper[0] + headShift[0] + rotRel[0], headPivot[1] + upper[1] + headShift[1] + rotRel[1]];
  const worldHead = { x: opts.x + (flip ? -1 : 1) * (offsetX + localHead[0] * scale), y: opts.y - rigH * scale + localHead[1] * scale };
  const mouth = torsoRig.joints?.mouth || headPivot;
  const worldMouth = { x: opts.x + (flip ? -1 : 1) * (offsetX + (mouth[0] + upper[0] + headShift[0]) * scale), y: opts.y - rigH * scale + (mouth[1] + upper[1] + headShift[1]) * scale };
  ctx.restore();
  return {
    headTop: worldHead, mouth: worldMouth,
    bounds: { x: opts.x - (rigW * scale) / 2, y: opts.y - rigH * scale, w: rigW * scale, h: rigH * scale },
    sockets: {
      wrists: { left: wrists.left, right: wrists.right },
      elbows: { left: arms.left.joint, right: arms.right.joint },
      ankles: { left: legs.left.end, right: legs.right.end },
      knees: { left: legs.left.joint, right: legs.right.joint },
      head: headPivotShifted, torso: upper,
    },
  };
}

// Socket world positions for a drawn actor (without a canvas), matching
// drawActor's transform chain. Sockets are item-local rig-space joints.
export function socketWorld(item, geometry, rigW, rigH, p, torso = [0, 0], head = [0, 0], which = 'torso') {
  const shift = which === 'head' ? add(torso, head) : torso;
  return rigToWorld(item, geometry, rigW, rigH, add(p, shift));
}
