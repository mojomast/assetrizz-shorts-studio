// Port of assetrizz gallery Canvas 2D rig renderer: 18 kitbash slots, two-bone IK,
// 12-strip quadratic Bézier sleeves, accessories, clothing, viseme deltas.
import { loadImage, loadJson } from "./assets.mjs";

export const SLOTS = [
  "head", "body",
  "left_shoulder_cap", "left_sleeve", "left_upper_arm", "left_forearm", "left_hand",
  "right_shoulder_cap", "right_sleeve", "right_upper_arm", "right_forearm", "right_hand",
  "left_thigh", "left_shin", "left_foot",
  "right_thigh", "right_shin", "right_foot",
];

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x) => { const c = clamp(x); return c * c * (3 - 2 * c); };
const windowFn = (t, a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)));
const mix = (a, b, u) => a + (b - a) * u;
const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const angleDeg = (p, q) => (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
const vrot = (p, deg) => {
  const a = (deg * Math.PI) / 180;
  const ca = Math.cos(a), sa = Math.sin(a);
  return [p[0] * ca - p[1] * sa, p[0] * sa + p[1] * ca];
};

function solveIK(a, restElbow, restEnd, target, branch, projection = 1.0) {
  const l1 = dist(a, restElbow) * projection;
  const l2 = dist(restElbow, restEnd) * projection;
  const dx = target[0] - a[0];
  const dy = target[1] - a[1];
  const raw = Math.hypot(dx, dy);
  const d = clamp(raw, Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.05);
  const ux = dx / (raw || 1.0);
  const uy = dy / (raw || 1.0);
  const end = [a[0] + ux * d, a[1] + uy * d];
  const along = (l1 * l1 - l2 * l2 + d * d) / (2.0 * d);
  const h = Math.sqrt(Math.max(0.0, l1 * l1 - along * along));
  const joint = [a[0] + ux * along - branch * uy * h, a[1] + uy * along + branch * ux * h];
  return [joint, end];
}

const rigCache = new Map();
const headCache = new Map();
const sleeveCache = new Map();
let sharedKeyboard = null;
let sharedTypingHand = null;
let animClips = null;

export async function loadRig(charId) {
  if (!charId) return null;
  if (rigCache.has(charId)) return rigCache.get(charId);
  const p = loadJson("assets/characters/" + encodeURIComponent(charId) + "/rig.json");
  rigCache.set(charId, p);
  return p;
}

async function partImage(charId, rel) {
  if (!charId || !rel) return null;
  return loadImage("assets/characters/" + encodeURIComponent(charId) + "/" + rel);
}

async function headCanvas(charId, rig, variant) {
  const v = variant || "neutral";
  const key = charId + "::" + v;
  if (headCache.has(key)) return headCache.get(key);
  const baseImg = await partImage(charId, rig.parts.head.path);
  if (!baseImg) return null;
  if (v === "neutral" || !rig.head_deltas?.[v]) {
    headCache.set(key, baseImg);
    return baseImg;
  }
  const delta = rig.head_deltas[v];
  const patch = await partImage(charId, delta.path);
  if (!patch) { headCache.set(key, baseImg); return baseImg; }
  const off = document.createElement("canvas");
  off.width = baseImg.naturalWidth || baseImg.width;
  off.height = baseImg.naturalHeight || baseImg.height;
  const octx = off.getContext("2d");
  octx.drawImage(baseImg, 0, 0);
  octx.globalCompositeOperation = "source-atop";
  octx.drawImage(patch, delta.box[0], delta.box[1]);
  octx.globalCompositeOperation = "source-over";
  headCache.set(key, off);
  return off;
}

async function trimmedSleeve(charId, rig, side) {
  const key = charId + "::" + side;
  if (sleeveCache.has(key)) return sleeveCache.get(key);
  const rel = rig.arm_deformation?.[side + "_texture"] || ("sleeve-" + side + ".webp");
  const img = await partImage(charId, rel);
  if (!img) return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const tmp = document.createElement("canvas");
  tmp.width = w; tmp.height = h;
  const tctx = tmp.getContext("2d");
  tctx.drawImage(img, 0, 0);
  const data = tctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= 8) {
        if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
      }
    }
  }
  const out = document.createElement("canvas");
  out.width = 110; out.height = 520;
  const octx = out.getContext("2d");
  if (x1 >= x0 && y1 >= y0) octx.drawImage(img, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, 110, 520);
  else octx.drawImage(img, 0, 0, 110, 520);
  sleeveCache.set(key, out);
  return out;
}

function drawTexturedTriangle(ctx, img, d0, d1, d2, s0, s1, s2) {
  const cx = (d0[0] + d1[0] + d2[0]) / 3;
  const cy = (d0[1] + d1[1] + d2[1]) / 3;
  const expand = (p) => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / len) * 0.65, p[1] + (dy / len) * 0.65];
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

function drawDeformedArm(ctx, texture, rig, shoulder, elbow, wrist, scale, offsetX) {
  if (!texture) return;
  const hwTop = rig?.arm_deformation?.half_width_top || 50;
  const hwBot = rig?.arm_deformation?.half_width_bottom || 36;
  const ctrl = [2 * elbow[0] - (shoulder[0] + wrist[0]) / 2, 2 * elbow[1] - (shoulder[1] + wrist[1]) / 2];
  const pt = (t) => {
    const u = 1 - t;
    const x = u * u * shoulder[0] + 2 * u * t * ctrl[0] + t * t * wrist[0];
    const y = u * u * shoulder[1] + 2 * u * t * ctrl[1] + t * t * wrist[1];
    const dx = 2 * (u * (ctrl[0] - shoulder[0]) + t * (wrist[0] - ctrl[0]));
    const dy = 2 * (u * (ctrl[1] - shoulder[1]) + t * (wrist[1] - ctrl[1]));
    const len = Math.hypot(dx, dy) || 1;
    const half = (hwTop + (hwBot - hwTop) * t) * scale;
    const sx = offsetX + x * scale;
    const sy = y * scale;
    return [[sx - (dy / len) * half, sy + (dx / len) * half], [sx + (dy / len) * half, sy - (dx / len) * half]];
  };
  const steps = 12;
  const tw = texture.width - 1;
  const th = texture.height - 1;
  for (let i = 0; i < steps; i++) {
    const t = i / steps, u = (i + 1) / steps;
    const [a, b] = pt(t), [c, d] = pt(u);
    drawTexturedTriangle(ctx, texture, a, b, c, [0, t * th], [tw, t * th], [0, u * th]);
    drawTexturedTriangle(ctx, texture, b, d, c, [tw, t * th], [tw, u * th], [0, u * th]);
  }
}

function drawRigPart(ctx, img, spec, target, rotDeg, scale, offsetX) {
  if (!img || !spec) return;
  const [x0, y0] = spec.bounds;
  const px = (spec.pivot[0] - x0) * scale;
  const py = (spec.pivot[1] - y0) * scale;
  const w = (img.naturalWidth || img.width) * scale;
  const h = (img.naturalHeight || img.height) * scale;
  ctx.save();
  ctx.translate(offsetX + target[0] * scale, target[1] * scale);
  if (Math.abs(rotDeg) > 0.005) ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.drawImage(img, -px, -py, w, h);
  ctx.restore();
}

function drawAccessory(ctx, img, item, anchor, rotDeg, scale, offsetX) {
  if (!img || !item) return;
  const s = (item.scale || 1) * scale;
  const w = (img.naturalWidth || img.width) * s;
  const h = (img.naturalHeight || img.height) * s;
  const tx = anchor[0] + (item.x || 0);
  const ty = anchor[1] + (item.y || 0);
  ctx.save();
  ctx.translate(offsetX + tx * scale, ty * scale);
  if (Math.abs(rotDeg) > 0.005) ctx.rotate((rotDeg * Math.PI) / 180);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawClothingOverlay(ctx, img, meta, item, scale, offsetX) {
  if (!img || !meta || !item) return;
  const [x0, y0, x1, y1] = meta.bbox || [0, 0, 887, 1774];
  const cx = (x0 + x1) / 2 + (item.x || 0);
  const cy = (y0 + y1) / 2 + (item.y || 0);
  const w = (x1 - x0) * (item.scale || 1) * scale;
  const h = (y1 - y0) * (item.scale || 1) * scale;
  ctx.save();
  ctx.translate(offsetX + cx * scale, cy * scale);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function resolveParts(cast) {
  const base = cast.base;
  const parts = {};
  for (const s of SLOTS) parts[s] = cast.parts?.[s] || base;
  if (!cast.parts?.left_sleeve) parts.left_sleeve = parts.left_upper_arm || base;
  if (!cast.parts?.right_sleeve) parts.right_sleeve = parts.right_upper_arm || base;
  return parts;
}

function computeAlignedRig(rigs, parts) {
  const torsoRig = rigs.get(parts.body);
  if (!torsoRig) return null;
  const headRig = rigs.get(parts.head) || torsoRig;
  const tSock = torsoRig.sockets || {};
  const hSock = headRig.sockets || {};
  const J = {};
  const S = { ...tSock };
  const tNeck = tSock.neck_socket || torsoRig.parts.head.pivot;
  const hNeck = hSock.neck_socket || headRig.parts.head.pivot;
  const hdx = tNeck[0] - hNeck[0];
  const hdy = tNeck[1] - hNeck[1];
  const headPivot = [headRig.parts.head.pivot[0] + hdx, headRig.parts.head.pivot[1] + hdy];
  if (hSock.head_top) S.head_top = [hSock.head_top[0] + hdx, hSock.head_top[1] + hdy];
  if (hSock.eyes) S.eyes = [hSock.eyes[0] + hdx, hSock.eyes[1] + hdy];
  for (const side of ["left", "right"]) {
    const armRig = rigs.get(parts[side + "_sleeve"]) || rigs.get(parts[side + "_upper_arm"]) || torsoRig;
    const aSock = armRig.sockets || {};
    const tSh = tSock[side + "_shoulder_socket"] || torsoRig.joints[side + "_shoulder"];
    const aSh = aSock[side + "_shoulder_socket"] || armRig.joints[side + "_shoulder"];
    const adx = tSh[0] - aSh[0], ady = tSh[1] - aSh[1];
    for (const jn of [side + "_shoulder", side + "_elbow", side + "_wrist"]) {
      J[jn] = [armRig.joints[jn][0] + adx, armRig.joints[jn][1] + ady];
    }
    S[side + "_hand_prop"] = [...J[side + "_wrist"]];
  }
  for (const side of ["left", "right"]) {
    const legRig = rigs.get(parts[side + "_thigh"]) || torsoRig;
    const lSock = legRig.sockets || {};
    const tHip = tSock[side + "_hip_socket"] || torsoRig.joints[side + "_hip"];
    const lHip = lSock[side + "_hip_socket"] || legRig.joints[side + "_hip"];
    const ldx = tHip[0] - lHip[0], ldy = tHip[1] - lHip[1];
    for (const jn of [side + "_hip", side + "_knee", side + "_ankle"]) {
      J[jn] = [legRig.joints[jn][0] + ldx, legRig.joints[jn][1] + ldy];
    }
  }
  return { torsoRig, headRig, J, S, headPivot };
}

function sampleClip(clip, timeSec) {
  if (!clip?.samples?.length) return null;
  const dur = (clip.duration_ms || 1000) / 1000;
  const loop = clip.loop !== false;
  let t = timeSec;
  if (loop) t = ((t % dur) + dur) % dur;
  else t = Math.max(0, Math.min(dur - 0.0001, t));
  const fps = clip.fps || 20;
  const f = t * fps;
  const i0 = Math.max(0, Math.min(clip.samples.length - 1, Math.floor(f)));
  const i1 = Math.max(0, Math.min(clip.samples.length - 1, i0 + 1));
  const u = f - i0;
  const a = clip.samples[i0].state;
  const b = clip.samples[i1].state;
  const mix2 = (p, q) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  return {
    left_wrist: mix2(a.left_wrist, b.left_wrist),
    right_wrist: mix2(a.right_wrist, b.right_wrist),
    left_ankle: mix2(a.left_ankle, b.left_ankle),
    right_ankle: mix2(a.right_ankle, b.right_ankle),
    head_angle: a.head_angle + (b.head_angle - a.head_angle) * u,
    head_variant: u < 0.5 ? a.head_variant : b.head_variant,
    left_projection: a.left_projection ?? 1,
    right_projection: a.right_projection ?? 1,
  };
}

function computePose(J, animName, t, clipSample) {
  const s = Math.sin(t * TAU);
  const lw0 = J.left_wrist, rw0 = J.right_wrist;
  const la0 = J.left_ankle, ra0 = J.right_ankle;
  const v = {
    left_wrist: [...lw0], right_wrist: [...rw0],
    left_ankle: [...la0], right_ankle: [...ra0],
    head_angle: 1.2 * s, head_variant: "neutral",
    left_projection: 1, right_projection: 1, right_elbow_override: null,
  };
  if (clipSample && animName !== "apose" && animName !== "wave") {
    // Baked clips are authored on a canonical skeleton; retarget as offsets from rest wrists/ankles.
    const rest = { left_wrist: [234, 895], right_wrist: [652, 895], left_ankle: [354, 1590], right_ankle: [535, 1590] };
    v.left_wrist = [lw0[0] + (clipSample.left_wrist[0] - rest.left_wrist[0]), lw0[1] + (clipSample.left_wrist[1] - rest.left_wrist[1])];
    v.right_wrist = [rw0[0] + (clipSample.right_wrist[0] - rest.right_wrist[0]), rw0[1] + (clipSample.right_wrist[1] - rest.right_wrist[1])];
    v.left_ankle = [la0[0] + (clipSample.left_ankle[0] - rest.left_ankle[0]), la0[1] + (clipSample.left_ankle[1] - rest.left_ankle[1])];
    v.right_ankle = [ra0[0] + (clipSample.right_ankle[0] - rest.right_ankle[0]), ra0[1] + (clipSample.right_ankle[1] - rest.right_ankle[1])];
    v.head_angle = clipSample.head_angle;
    v.head_variant = clipSample.head_variant || "neutral";
    v.left_projection = clipSample.left_projection ?? 1;
    v.right_projection = clipSample.right_projection ?? 1;
    return v;
  }
  if (animName === "apose") v.head_angle = 0;
  else if (animName === "walk") {
    v.left_ankle = [la0[0] + 24 * s, la0[1] - 14 * Math.max(0, s)];
    v.right_ankle = [ra0[0] - 24 * s, ra0[1] - 14 * Math.max(0, -s)];
    v.left_wrist = [lw0[0] + 18 * s, lw0[1] - 6 * Math.abs(s)];
    v.right_wrist = [rw0[0] + 18 * s, rw0[1] - 6 * Math.abs(s)];
  } else if (animName === "speaking") {
    const seq = ["neutral", "talk_a", "talk_e", "talk_m", "talk_o", "talk_ee", "talk_f", "neutral", "talk_u", "talk_l", "talk_s", "talk_a"];
    v.head_variant = seq[Math.floor(t * seq.length * 3) % seq.length];
    v.head_angle = 2.0 * Math.sin(t * TAU * 2);
    v.right_wrist = [rw0[0] + 22 * Math.sin(t * TAU * 2), rw0[1] - 28 * Math.max(0, Math.sin(t * TAU * 2))];
  } else if (animName === "wave") {
    const q = windowFn(t, 0.03, 0.28, 0.72, 0.97);
    const sh = J.right_shoulder, restEl = J.right_elbow, restWr = J.right_wrist;
    const a = (mix(angleDeg(sh, restEl), 38.0, q) * Math.PI) / 180;
    const b = ((mix(angleDeg(restEl, restWr), 252.0, q) + 9.0 * Math.sin(t * TAU * 4) * q) * Math.PI) / 180;
    const l1 = dist(sh, restEl), l2 = dist(restEl, restWr);
    const mid = [sh[0] + l1 * Math.cos(a), sh[1] + l1 * Math.sin(a)];
    v.right_elbow_override = mid;
    v.right_wrist = [mid[0] + l2 * Math.cos(b), mid[1] + l2 * Math.sin(b)];
    v.head_angle = 1.5 * s;
  } else if (animName === "typing") {
    const left = Math.sin(t * TAU * 4);
    const right = Math.sin(t * TAU * 4 + Math.PI * 0.7);
    v.left_wrist = [355.0 + 9.0 * left, 845.0 + 4.0 * left];
    v.right_wrist = [530.0 + 9.0 * right, 845.0 + 4.0 * right];
    v.head_angle = 0.6 * s;
    v.left_projection = 0.88; v.right_projection = 0.88;
  } else if (t > 0.48 && t < 0.52) v.head_variant = "blink";
  return v;
}

export class RigInstance {
  constructor(cast, catalog) {
    this.cast = cast;
    this.catalog = catalog;
    this.parts = resolveParts(cast);
    this.ready = null;
    this.resources = null;
  }

  async load() {
    if (this.ready) return this.ready;
    this.ready = this._load();
    return this.ready;
  }

  async _load() {
    if (!animClips) {
      animClips = {};
      await Promise.all(["idle", "speaking", "typing", "walk", "wave"].map(async (n) => {
        animClips[n] = await loadJson("assets/shared/animations/" + n + ".json");
      }));
    }
    if (!sharedKeyboard) sharedKeyboard = await loadImage("assets/shared/props/keyboard.webp");
    if (!sharedTypingHand) sharedTypingHand = await loadImage("assets/shared/parts/typing-hand-master.webp");
    const ids = new Set(Object.values(this.parts).filter(Boolean));
    const rigs = new Map();
    await Promise.all([...ids].map(async (id) => rigs.set(id, await loadRig(id))));
    const slotImgs = {};
    await Promise.all(SLOTS.map(async (key) => {
      const cid = this.parts[key];
      const rig = rigs.get(cid);
      if (!rig) return;
      if (key === "left_sleeve") slotImgs[key] = await trimmedSleeve(cid, rig, "left");
      else if (key === "right_sleeve") slotImgs[key] = await trimmedSleeve(cid, rig, "right");
      else if (key === "head") {
        slotImgs[key] = await headCanvas(cid, rig, "neutral");
        ["blink", "talk_a", "talk_e", "talk_ee", "talk_l", "talk_o", "talk_u", "talk_f", "talk_s", "talk_ch", "talk_m", "talk_blink"].forEach((v) => headCanvas(cid, rig, v));
      } else if (rig.parts[key]) slotImgs[key] = await partImage(cid, rig.parts[key].path);
    }));
    const accImgs = {};
    const accMeta = new Map((this.catalog?.accessories || []).map((a) => [a.id, a]));
    const accessories = {};
    for (const [slot, val] of Object.entries(this.cast.accessories || {})) {
      const id = typeof val === "string" ? val : val?.id;
      if (!id) continue;
      const meta = accMeta.get(id);
      accessories[slot] = { id, x: val.x || 0, y: val.y || 0, scale: val.scale || (slot.includes("hand") ? 0.75 : slot === "eyes" ? 0.72 : 0.95) };
      if (meta) accImgs[slot] = await loadImage(meta.path);
    }
    const clImgs = {};
    const clMeta = new Map((this.catalog?.clothing || []).map((c) => [c.id, c]));
    const clothing = {};
    for (const [slot, val] of Object.entries(this.cast.clothing || {})) {
      const id = typeof val === "string" ? val : val?.id;
      if (!id) continue;
      clothing[slot] = { id, x: val.x || 0, y: val.y || 0, scale: val.scale || 1 };
      const meta = clMeta.get(id);
      if (meta) clImgs[slot] = await loadImage(meta.path);
    }
    this.resources = { rigs, slotImgs, accImgs, clImgs, accessories, clothing, accMeta, clMeta };
    return this.resources;
  }

  socketsWorld(poseInfo) {
    return poseInfo;
  }

  draw(ctx, opts) {
    if (!this.resources) return null;
    const { rigs, slotImgs, accImgs, clImgs, accessories, clothing, clMeta } = this.resources;
    const aligned = computeAlignedRig(rigs, this.parts);
    if (!aligned) return null;
    const { torsoRig, headRig, J, S, headPivot } = aligned;
    const scale = opts.scale ?? 0.42;
    const flip = !!opts.flip;
    const clip = opts.clip || "idle";
    const time = opts.time || 0;
    const clipSample = sampleClip(animClips?.[clip], time);
    const pose = computePose(J, clip, clip === "apose" ? 0 : (time % 1), clipSample);
    if (opts.viseme && opts.viseme !== "neutral") pose.head_variant = opts.viseme;
    else if (opts.viseme === "neutral" && opts.talking) pose.head_variant = "neutral";

    const rigH = torsoRig.canvas?.[1] || 1774;
    const rigW = torsoRig.canvas?.[0] || 887;
    ctx.save();
    ctx.translate(opts.x, opts.y);
    if (flip) ctx.scale(-1, 1);
    ctx.translate(0, -rigH * scale);
    const offsetX = -(rigW * scale) / 2;
    const isTyping = clip === "typing";

    if (accessories.back && accImgs.back) drawAccessory(ctx, accImgs.back, accessories.back, S.back || torsoRig.parts.body.pivot, 0, scale, offsetX);

    if (isTyping) {
      ctx.save();
      ctx.fillStyle = "#533123";
      ctx.strokeStyle = "#915f3d";
      ctx.lineWidth = Math.max(1, 3 * scale);
      for (const lx of [78, 778]) {
        ctx.beginPath();
        ctx.roundRect(offsetX + lx * scale, 1040 * scale, 26 * scale, 695 * scale, 5 * scale);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }

    for (const [side, branch] of [["left", 1], ["right", -1]]) {
      const hip = J[side + "_hip"], knee = J[side + "_knee"], ankle = J[side + "_ankle"];
      const [mid, tip] = solveIK(hip, knee, ankle, pose[side + "_ankle"], branch, 1);
      const da = angleDeg(hip, mid) - angleDeg(hip, knee);
      const db = angleDeg(mid, tip) - angleDeg(knee, ankle);
      const thighRig = rigs.get(this.parts[side + "_thigh"]) || torsoRig;
      const shinRig = rigs.get(this.parts[side + "_shin"]) || torsoRig;
      const footRig = rigs.get(this.parts[side + "_foot"]) || torsoRig;
      drawRigPart(ctx, slotImgs[side + "_thigh"], thighRig.parts[side + "_thigh"], hip, da, scale, offsetX);
      drawRigPart(ctx, slotImgs[side + "_shin"], shinRig.parts[side + "_shin"], mid, db, scale, offsetX);
      drawRigPart(ctx, slotImgs[side + "_foot"], footRig.parts[side + "_foot"], tip, 0, scale, offsetX);
    }

    drawRigPart(ctx, slotImgs.body, torsoRig.parts.body, torsoRig.parts.body.pivot, 0, scale, offsetX);

    for (const cslot of ["bottom", "shoes", "top", "outfit"]) {
      if (clothing[cslot] && clImgs[cslot]) drawClothingOverlay(ctx, clImgs[cslot], clMeta.get(clothing[cslot].id), clothing[cslot], scale, offsetX);
    }

    if (accessories.neck_acc && accImgs.neck_acc) drawAccessory(ctx, accImgs.neck_acc, accessories.neck_acc, S.neck_acc || headPivot, 0, scale, offsetX);

    const headCid = this.parts.head;
    const cachedHead = headCache.get(headCid + "::" + pose.head_variant) || slotImgs.head;
    if (!headCache.has(headCid + "::" + pose.head_variant)) headCanvas(headCid, headRig, pose.head_variant);
    drawRigPart(ctx, cachedHead, headRig.parts.head, headPivot, pose.head_angle, scale, offsetX);

    for (const sock of ["eyes", "head_top"]) {
      if (accessories[sock] && accImgs[sock]) {
        const basePt = S[sock] || headPivot;
        const rotRel = vrot([basePt[0] - headPivot[0], basePt[1] - headPivot[1]], pose.head_angle);
        drawAccessory(ctx, accImgs[sock], accessories[sock], [headPivot[0] + rotRel[0], headPivot[1] + rotRel[1]], pose.head_angle, scale, offsetX);
      }
    }

    if (isTyping) {
      ctx.save();
      ctx.fillStyle = "#5d3523";
      ctx.strokeStyle = "#e6b47b";
      ctx.lineWidth = Math.max(1, 4 * scale);
      ctx.beginPath();
      ctx.roundRect(offsetX + 55 * scale, 960 * scale, 775 * scale, 92 * scale, 12 * scale);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#a36a40";
      ctx.fillRect(offsetX + 55 * scale, 952 * scale, 775 * scale, 26 * scale);
      if (sharedKeyboard) ctx.drawImage(sharedKeyboard, offsetX + 230 * scale, 865 * scale, 430 * scale, 145 * scale);
      ctx.restore();
    }

    const wrists = {};
    for (const side of ["left", "right"]) {
      const sh = J[side + "_shoulder"], el = J[side + "_elbow"], wr = J[side + "_wrist"];
      const branch = side === "right" && isTyping ? -1 : 1;
      let mid, tip;
      if (side === "right" && pose.right_elbow_override) { mid = pose.right_elbow_override; tip = pose.right_wrist; }
      else [mid, tip] = solveIK(sh, el, wr, pose[side + "_wrist"], branch, pose[side + "_projection"]);
      wrists[side] = tip;
      const da = angleDeg(sh, mid) - angleDeg(sh, el);
      const db = angleDeg(mid, tip) - angleDeg(el, wr);
      const sleeveCid = this.parts[side + "_sleeve"];
      const useSegmented = this.parts[side + "_upper_arm"] !== sleeveCid || this.parts[side + "_forearm"] !== sleeveCid;
      if (useSegmented) {
        const uRig = rigs.get(this.parts[side + "_upper_arm"]) || torsoRig;
        const fRig = rigs.get(this.parts[side + "_forearm"]) || torsoRig;
        drawRigPart(ctx, slotImgs[side + "_upper_arm"], uRig.parts[side + "_upper_arm"], sh, da, scale, offsetX);
        drawRigPart(ctx, slotImgs[side + "_forearm"], fRig.parts[side + "_forearm"], mid, db, scale, offsetX);
      } else {
        drawDeformedArm(ctx, slotImgs[side + "_sleeve"], rigs.get(sleeveCid) || torsoRig, sh, mid, tip, scale, offsetX);
      }
      if (isTyping && sharedTypingHand) {
        ctx.save();
        const hx = offsetX + (tip[0] - 45) * scale;
        const hy = (tip[1] - 5) * scale;
        const hw = 90 * scale, hh = 125 * scale;
        if (side === "left") { ctx.translate(hx + hw, hy); ctx.scale(-1, 1); ctx.drawImage(sharedTypingHand, 0, 0, hw, hh); }
        else ctx.drawImage(sharedTypingHand, hx, hy, hw, hh);
        ctx.restore();
      } else {
        const hRig = rigs.get(this.parts[side + "_hand"]) || torsoRig;
        drawRigPart(ctx, slotImgs[side + "_hand"], hRig.parts[side + "_hand"], tip, db * 0.6, scale, offsetX);
      }
      const cRig = rigs.get(this.parts[side + "_shoulder_cap"]) || torsoRig;
      drawRigPart(ctx, slotImgs[side + "_shoulder_cap"], cRig.parts[side + "_shoulder_cap"], sh, 0, scale, offsetX);
    }

    if (accessories.left_hand_prop && accImgs.left_hand_prop && wrists.left) drawAccessory(ctx, accImgs.left_hand_prop, accessories.left_hand_prop, wrists.left, 0, scale, offsetX);
    if (accessories.right_hand_prop && accImgs.right_hand_prop && wrists.right) drawAccessory(ctx, accImgs.right_hand_prop, accessories.right_hand_prop, wrists.right, 0, scale, offsetX);

    const headTop = S.head_top || headPivot;
    const rotRel = vrot([headTop[0] - headPivot[0], headTop[1] - headPivot[1]], pose.head_angle);
    const localHead = [headPivot[0] + rotRel[0], headPivot[1] + rotRel[1]];
    const worldHead = {
      x: opts.x + (flip ? -1 : 1) * (offsetX + localHead[0] * scale),
      y: opts.y - rigH * scale + localHead[1] * scale,
    };
    const mouth = torsoRig.joints?.mouth || headPivot;
    ctx.restore();
    return {
      headTop: worldHead,
      mouth: { x: opts.x + (flip ? -1 : 1) * (offsetX + mouth[0] * scale), y: opts.y - rigH * scale + mouth[1] * scale },
      bounds: { x: opts.x - (rigW * scale) / 2, y: opts.y - rigH * scale, w: rigW * scale, h: rigH * scale },
    };
  }
}
