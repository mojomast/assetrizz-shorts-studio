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

const browserIO = {
  loadJson, loadImage,
  createCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  },
};
const caches = new WeakMap();

// Share pending loads as well as completed assets within one IO environment.
function cached(map, key, load) {
  if (!map.has(key)) map.set(key, load());
  return map.get(key);
}

function assetsFor(io) {
  if (!caches.has(io)) {
    const json = new Map(), images = new Map();
    // Match the browser loaders' null-on-missing contract for filesystem IO.
    const reader = (map, method) => (rel) => cached(map, rel, async () => {
      try { return await io[method](rel) ?? null; } catch { return null; }
    });
    caches.set(io, {
      json: reader(json, "loadJson"), image: reader(images, "loadImage"),
      createCanvas: (w, h) => io.createCanvas(w, h),
      heads: new Map(), sleeves: new Map(), gear: new Map(),
    });
  }
  return caches.get(io);
}

export async function loadRig(charId, io = browserIO) {
  if (!charId) return null;
  return assetsFor(io).json("assets/characters/" + encodeURIComponent(charId) + "/rig.json");
}

async function partImage(assets, charId, rel) {
  if (!charId || !rel) return null;
  return assets.image("assets/characters/" + encodeURIComponent(charId) + "/" + rel);
}

async function loadHeads(assets, charId, rig) {
  const base = await partImage(assets, charId, rig.parts.head.path);
  const heads = new Map([["neutral", base]]);
  if (!base) return heads;
  const variants = Object.entries(rig.head_deltas || {}).filter(([name]) => name !== "neutral");
  const patches = await Promise.all(variants.map(([, delta]) => partImage(assets, charId, delta?.path)));
  variants.forEach(([name, delta], i) => {
    if (patches[i] && delta.box) heads.set(name, headCanvas(assets, base, patches[i], delta));
  });
  return heads;
}

function headCanvas(assets, baseImg, patch, delta) {
  const off = assets.createCanvas(baseImg.naturalWidth || baseImg.width, baseImg.naturalHeight || baseImg.height);
  const octx = off.getContext("2d");
  octx.drawImage(baseImg, 0, 0);
  octx.globalCompositeOperation = "source-atop";
  octx.drawImage(patch, delta.box[0], delta.box[1]);
  octx.globalCompositeOperation = "source-over";
  return off;
}

async function trimmedSleeve(assets, charId, rig, side) {
  const rel = rig.arm_deformation?.[side + "_texture"] || ("sleeve-" + side + ".webp");
  const img = await partImage(assets, charId, rel);
  if (!img) return null;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const tmp = assets.createCanvas(w, h);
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
  const out = assets.createCanvas(110, 520);
  const octx = out.getContext("2d");
  // Real sleeve scans have an angled notch at the collar. Start below it.
  if (rig.arm_deformation?.half_width_top) y0 += Math.floor((y1-y0)*0.09);
  if (x1 >= x0 && y1 >= y0) octx.drawImage(img, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, 110, 520);
  else octx.drawImage(img, 0, 0, 110, 520);
  return out;
}

function drawTexturedTriangle(ctx, img, d0, d1, d2, s0, s1, s2) {
  const cx = (d0[0] + d1[0] + d2[0]) / 3;
  const cy = (d0[1] + d1[1] + d2[1]) / 3;
  const expand = (p) => {
    const dx = p[0] - cx, dy = p[1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    return [p[0] + (dx / len) * 1.25, p[1] + (dy / len) * 1.25];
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
    // Tuck the square end of the strip under the round shoulder patch.
    const shoulderFit = rig.arm_deformation?.half_width_top ? 0.54 + 0.46 * smooth(t * 7) : 1;
    const half = (hwTop + (hwBot - hwTop) * t) * scale * shoulderFit;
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

// A few catalog cutouts still carry their opaque chroma plate. Key only when
// the corners confirm a backdrop; don't remove pink details from normal art.
async function gearImage(assets, {path, tags}, autoFit) {
  const img = await assets.image(path);
  if (!img) return null;
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const canvas = assets.createCanvas(w, h), ctx = canvas.getContext('2d');
  if (!ctx.getImageData) return img;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h), data = pixels.data;
  const magenta = i => data[i] > 170 && data[i+1] < 70 && data[i+2] > 95 && data[i+3] > 160;
  const plate = [0, w-1, w*(h-1), w*h-1].every(p => magenta(p*4));
  // The opening in the back of the cap retains key color but the corners are clear.
  const cap = tags?.includes('backwards') && tags.includes('cap');
  if (!plate && !cap) return img;
  let left = w, right = 0, top = h, bottom = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (magenta(i)) data[i+3] = 0;
    if (data[i+3] < 32) continue;
    const x = (i/4) % w, y = Math.floor(i/4/w);
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  if (right < left) return img;
  if (!autoFit || cap) {
    ctx.putImageData(pixels,0,0);
    return canvas;
  }
  const cut = assets.createCanvas(right-left+1, bottom-top+1);
  cut.getContext('2d').putImageData(pixels,-left,-top);
  return cut;
}

function tuned(val) {
  return val.x != null || val.y != null || val.scale != null;
}

function fitAccessory(slot, item, img, aligned) {
  const [l,t,r,b] = aligned.headRig.parts.head.bounds;
  const face = Math.min(r-l, b-t);
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (slot === 'head_top') {
    item.scale = face * 0.81 / w;
    const {eyes, head_top} = aligned.S;
    if (eyes && head_top) item.crownOffset = eyes[1] - head_top[1] - face * 0.08 - h * item.scale / 2;
  } else if (slot === 'eyes') item.scale = face * 0.73 / w;
  else if (slot === 'neck_acc') {
    const span = dist(aligned.J.left_shoulder, aligned.J.right_shoulder);
    item.scale = Math.min(span * 0.72 / w, span * 0.8 / h);
    item.y = h * item.scale * 0.36;
  } else if (slot.includes('hand')) item.scale = Math.min(item.scale, face * 0.92 / Math.max(w,h));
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

// Gallery plates can be centered product shots rather than registration
// bounds. Fit those to the wearer; retain normal bboxes and authored edits.
function fitClothing(slot, meta, {torsoRig, J, S, rigH}) {
  if (!meta.bbox || !S.waist_socket || !S.neck_socket) return null;
  const [,t,,b] = meta.bbox;
  const [x,waist] = S.waist_socket, neck = S.neck_socket[1];
  const body = torsoRig.parts.body.bounds, width = body[2] - body[0];
  const ankle = (J.left_ankle[1] + J.right_ankle[1]) / 2;
  const box = (w,y,end) => [x-w/2,y,x+w/2,end];
  if (slot === 'shoes' && b-t > rigH * 0.2) {
    const span = dist(J.left_ankle,J.right_ankle) * 1.65;
    return box(span, ankle - span * 0.34, ankle + span * 0.25);
  }
  if (b-t < rigH * 0.72) return null;
  if (slot === 'bottom') return box(width * 1.19, waist-0.1*width, ankle+0.08*width);
  if (slot === 'outfit') return box(width * 1.53, neck, ankle+0.08*width);
  if (slot === 'top') return box(width * 1.12, neck, waist+0.12*width);
  return null;
}

function drawClothingOverlay(ctx, img, meta, item, scale, offsetX) {
  if (!img || !meta || !item) return;
  const [x0, y0, x1, y1] = item.fit || meta.bbox || [0, 0, 887, 1774];
  const cx = (x0 + x1) / 2 + (item.x || 0);
  const cy = (y0 + y1) / 2 + (item.y || 0);
  const w = (x1 - x0) * (item.scale || 1) * scale;
  const h = (y1 - y0) * (item.scale || 1) * scale;
  ctx.save();
  ctx.translate(offsetX + cx * scale, cy * scale);
  // Tall top previews include a display mannequin above and below the shirt.
  if (item.fit && meta.slot === 'top' && img.height > 2 * img.width) {
    ctx.drawImage(img, img.width * 0.11, img.height * 0.19, img.width * 0.78, img.height * 0.36, -w/2, -h/2, w, h);
  } else if (item.fit && meta.slot === 'outfit') {
    // Exclude the hanging sleeves; the rig draws articulated arms separately.
    ctx.drawImage(img, img.width * 0.2, 0, img.width * 0.6, img.height, -w*0.31, -h/2, w*0.62, h);
  } else ctx.drawImage(img, -w / 2, -h / 2, w, h);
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
  const headRig = rigs.get(parts.head);
  const body = torsoRig?.parts?.body, head = headRig?.parts?.head;
  if (!body?.pivot || !body.bounds || !head?.pivot || !head.bounds) return null;
  const tSock = torsoRig.sockets || {};
  const hSock = headRig.sockets || {};
  const J = {};
  const S = { ...tSock };
  const tNeck = tSock.neck_socket || torsoRig.parts.head?.pivot;
  if (!tNeck) return null;
  const hNeck = hSock.neck_socket || headRig.parts.head.pivot;
  const hdx = tNeck[0] - hNeck[0];
  const hdy = tNeck[1] - hNeck[1];
  const headPivot = [headRig.parts.head.pivot[0] + hdx, headRig.parts.head.pivot[1] + hdy];
  if (hSock.head_top) S.head_top = [hSock.head_top[0] + hdx, hSock.head_top[1] + hdy];
  if (hSock.eyes) S.eyes = [hSock.eyes[0] + hdx, hSock.eyes[1] + hdy];
  for (const side of ["left", "right"]) {
    const armRig = rigs.get(parts[side + "_sleeve"]) || rigs.get(parts[side + "_upper_arm"]) || torsoRig;
    const aSock = armRig.sockets || {};
    const tSh = tSock[side + "_shoulder_socket"] || torsoRig.joints?.[side + "_shoulder"];
    const aSh = aSock[side + "_shoulder_socket"] || armRig.joints?.[side + "_shoulder"];
    if (!tSh || !aSh) return null;
    const adx = tSh[0] - aSh[0], ady = tSh[1] - aSh[1];
    for (const jn of [side + "_shoulder", side + "_elbow", side + "_wrist"]) {
      if (!armRig.joints?.[jn]) return null;
      J[jn] = [armRig.joints[jn][0] + adx, armRig.joints[jn][1] + ady];
    }
    S[side + "_hand_prop"] = [...J[side + "_wrist"]];
  }
  for (const side of ["left", "right"]) {
    const legRig = rigs.get(parts[side + "_thigh"]) || torsoRig;
    const lSock = legRig.sockets || {};
    const tHip = tSock[side + "_hip_socket"] || torsoRig.joints?.[side + "_hip"];
    const lHip = lSock[side + "_hip_socket"] || legRig.joints?.[side + "_hip"];
    if (!tHip || !lHip) return null;
    const ldx = tHip[0] - lHip[0], ldy = tHip[1] - lHip[1];
    for (const jn of [side + "_hip", side + "_knee", side + "_ankle"]) {
      if (!legRig.joints?.[jn]) return null;
      J[jn] = [legRig.joints[jn][0] + ldx, legRig.joints[jn][1] + ldy];
    }
  }
  return { torsoRig, headRig, J, S, headPivot, rigW: torsoRig.canvas?.[0] || 887, rigH: torsoRig.canvas?.[1] || 1774 };
}

const rest = { left_wrist: [234, 895], right_wrist: [652, 895], left_ankle: [354, 1590], right_ankle: [535, 1590] };
const endpoints = Object.keys(rest);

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
  const a = clip.samples[i0]?.state;
  const b = clip.samples[i1]?.state;
  if (!a || !b) return null;
  const sample = {
    head_angle: mix(a.head_angle ?? 0, b.head_angle ?? 0, u),
    head_variant: u < 0.5 ? a.head_variant : b.head_variant,
    left_projection: a.left_projection ?? 1,
    right_projection: a.right_projection ?? 1,
  };
  for (const key of endpoints) {
    const p = a[key] ?? rest[key], q = b[key] ?? rest[key];
    sample[key] = [mix(p[0], q[0], u), mix(p[1], q[1], u)];
  }
  return sample;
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
  if (clipSample) {
    // Baked clips are authored on a canonical skeleton; retarget as offsets from rest wrists/ankles.
    for (const key of endpoints) {
      v[key][0] += clipSample[key][0] - rest[key][0];
      v[key][1] += clipSample[key][1] - rest[key][1];
    }
    v.head_angle = clipSample.head_angle;
    v.head_variant = clipSample.head_variant || "neutral";
    v.left_projection = clipSample.left_projection ?? 1;
    v.right_projection = clipSample.right_projection ?? 1;
    if (animName === "idle" || !animName) {
      const leftOut = clipSample.left_wrist[0] - rest.left_wrist[0];
      const rightOut = clipSample.right_wrist[0] - rest.right_wrist[0];
      if (Math.abs(leftOut) < 8 && Math.abs(rightOut) < 8) {
        v.left_wrist = [v.left_wrist[0] + 42, v.left_wrist[1] + 16];
        v.right_wrist = [v.right_wrist[0] - 42, v.right_wrist[1] + 18];
      }
    }
    return v;
  }
  if (animName === "apose") v.head_angle = 0;
  else if (animName === "idle" || !animName) {
    v.left_wrist = [lw0[0] + 42, lw0[1] + 16];
    v.right_wrist = [rw0[0] - 42, rw0[1] + 18];
    v.head_angle = 1.1 * s;
  }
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
  } else if (animName === "sit" || animName === "sit-down" || animName === "seated") {
    v.left_ankle = [la0[0] + 52, la0[1] - 168];
    v.right_ankle = [ra0[0] - 52, ra0[1] - 168];
    v.left_wrist = [lw0[0] + 28, lw0[1] + 36];
    v.right_wrist = [rw0[0] - 28, rw0[1] + 38];
    v.head_angle = 0.8 * s;
  } else if (t > 0.48 && t < 0.52) v.head_variant = "blink";
  return v;
}

export class RigInstance {
  constructor(cast, catalog, io = browserIO) {
    this.io = io;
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
    const assets = assetsFor(this.io);
    const ids = new Set(Object.values(this.parts).filter(Boolean));
    const rigs = new Map();
    await Promise.all([...ids].map(async (id) => rigs.set(id, await loadRig(id, this.io))));
    const aligned = computeAlignedRig(rigs, this.parts);
    if (!aligned) return null;
    const clipNames = ["idle", "speaking", "typing", "walk", "wave"];
    const headId = this.parts.head;
    const slotImgs = {};
    const loadSlot = async (key) => {
      const cid = this.parts[key];
      const rig = rigs.get(cid);
      if (!rig || key === "head") return;
      if (key.endsWith("_sleeve")) {
        const side = key.split("_")[0];
        slotImgs[key] = await cached(assets.sleeves, cid + "::" + side, () => trimmedSleeve(assets, cid, rig, side));
      } else if (rig.parts?.[key]) slotImgs[key] = await partImage(assets, cid, rig.parts[key].path);
    };
    const [heads, clips, sharedKeyboard, sharedTypingHand] = await Promise.all([
      cached(assets.heads, headId, () => loadHeads(assets, headId, aligned.headRig)),
      Promise.all(clipNames.map(async name => [name, await assets.json(`assets/shared/animations/${name}.json`)])),
      assets.image("assets/shared/props/keyboard.webp"),
      assets.image("assets/shared/parts/typing-hand-master.webp"),
      ...SLOTS.map(loadSlot),
    ]);
    slotImgs.head = heads.get("neutral");
    if (!slotImgs.head || !slotImgs.body) return null;
    const accImgs = {};
    const accMeta = new Map((this.catalog?.accessories || []).map((a) => [a.id, a]));
    const accessories = {};
    for (const [slot, val] of Object.entries(this.cast.accessories || {})) {
      const id = typeof val === "string" ? val : val?.id;
      if (!id) continue;
      const meta = accMeta.get(id);
      accessories[slot] = { id, x: val.x || 0, y: val.y || 0, scale: val.scale || (slot.includes("hand") ? 0.75 : slot === "eyes" ? 0.72 : 0.95) };
      if (meta) {
        const autoFit = !tuned(val);
        const img = await cached(assets.gear, `${meta.path}:${autoFit}`, () => gearImage(assets, meta, autoFit));
        accImgs[slot] = img;
        if (img && autoFit) fitAccessory(slot, accessories[slot], img, aligned);
      }
    }
    const clImgs = {};
    const clMeta = new Map((this.catalog?.clothing || []).map((c) => [c.id, c]));
    const clothing = {};
    for (const [slot, val] of Object.entries(this.cast.clothing || {})) {
      const id = typeof val === "string" ? val : val?.id;
      if (!id) continue;
      clothing[slot] = { id, x: val.x || 0, y: val.y || 0, scale: val.scale || 1 };
      const meta = clMeta.get(id);
      if (meta) {
        clImgs[slot] = await assets.image(meta.path);
        if (!tuned(val)) clothing[slot].fit = fitClothing(slot, meta, aligned);
      }
    }
    this.resources = { rigs, slotImgs, accImgs, clImgs, accessories, clothing, accMeta, clMeta,
      aligned, heads, animClips: new Map(clips), sharedKeyboard, sharedTypingHand };
    return this.resources;
  }

  socketsWorld(poseInfo) {
    return poseInfo;
  }

  // Rest bounds in unflipped, unit-scale coordinates relative to the draw origin.
  headFrame() {
    if (!this.resources) return null;
    const { headRig, headPivot, rigW, rigH } = this.resources.aligned;
    const { bounds: [x0, y0, x1, y1], pivot } = headRig.parts.head;
    return {
      x: (x0 + x1) / 2 + headPivot[0] - pivot[0] - rigW / 2,
      y: (y0 + y1) / 2 + headPivot[1] - pivot[1] - rigH,
      height: y1 - y0,
    };
  }

  draw(ctx, opts) {
    if (!this.resources) return null;
    const { rigs, slotImgs, accImgs, clImgs, accessories, clothing, clMeta } = this.resources;
    const { aligned, heads, animClips, sharedKeyboard, sharedTypingHand } = this.resources;
    const { torsoRig, headRig, J, S, headPivot, rigH, rigW } = aligned;
    const scale = opts.scale ?? 0.42;
    const flip = !!opts.flip;
    const clip = opts.clip || "idle";
    const time = opts.time || 0;
    const clipSample = sampleClip(opts.clipData ?? animClips.get(clip), time);
    const pose = computePose(J, clip, clip === "apose" ? 0 : (time % 1), clipSample);
    if (opts.viseme && opts.viseme !== "neutral") pose.head_variant = opts.viseme;
    else if (opts.viseme === "neutral" && opts.talking) pose.head_variant = "neutral";

    const delta = opts.poseDelta;
    if (delta) {
      for (const key of endpoints) {
        if (!delta[key]) continue;
        pose[key][0] += delta[key][0];
        pose[key][1] += delta[key][1];
      }
      if (delta.right_wrist?.some(n => n !== 0)) pose.right_elbow_override = null;
      pose.head_angle += delta.head_angle ?? 0;
      pose.head_variant = delta.head_variant ?? pose.head_variant;
    }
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

    const cachedHead = heads.get(pose.head_variant) || slotImgs.head;
    drawRigPart(ctx, cachedHead, headRig.parts.head, headPivot, pose.head_angle, scale, offsetX);

    for (const sock of ["eyes", "head_top"]) {
      if (accessories[sock] && accImgs[sock]) {
        const basePt = S[sock] || headPivot;
        // The fitted crown follows head rotation. Authored offsets stay in rig space.
        const localY = basePt[1] + (accessories[sock].crownOffset ?? 0);
        const rotRel = vrot([basePt[0] - headPivot[0], localY - headPivot[1]], pose.head_angle);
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
