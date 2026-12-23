import { loadImage, rizzUrl } from "./assets.mjs";
import { RigInstance } from "./rig.mjs";
import { evaluate } from "./evaluate.mjs";
import { layoutBubble, drawBubble } from "./bubbles.mjs";

const rigs = new Map();
const spriteCache = new Map();

export function resetRenderer() {
  rigs.clear();
}

export async function preloadProject(project, catalog) {
  const jobs = [];
  for (const cast of Object.values(project.cast || {})) {
    if (cast.kind === "sprite") {
      const slug = cast.slug || cast.ref?.slug;
      if (slug) jobs.push(loadSprite(slug));
    } else if (cast.base) {
      const key = JSON.stringify(cast);
      if (!rigs.has(key)) {
        const inst = new RigInstance(cast, catalog);
        rigs.set(key, inst);
        jobs.push(inst.load());
      } else jobs.push(rigs.get(key).load());
    }
  }
  for (const scene of project.scenes || []) {
    for (const layer of scene.background?.layers || []) {
      const slug = layer.ref?.slug || layer.slug;
      if (slug) jobs.push(loadSprite(slug));
    }
    for (const prop of scene.props || []) {
      const slug = prop.slug || prop.ref?.slug;
      if (slug) jobs.push(loadSprite(slug));
    }
  }
  await Promise.all(jobs);
  if (document.fonts?.ready) await document.fonts.ready;
  const { preloadEpisodeAssetImages } = await import('./assetrizz-images.mjs');
  const { loadImage } = await import('./assets.mjs');
  await preloadEpisodeAssetImages(project, (path) => loadImage(`/api/assetrizz/file/${String(path).split('/').map(encodeURIComponent).join('/')}`));
}

async function loadSprite(slug) {
  if (spriteCache.has(slug)) return spriteCache.get(slug);
  const path = slug.startsWith("assets/") ? slug : "assets/" + slug.replace(/\.png$/, "") + ".png";
  const p = loadImage(path);
  spriteCache.set(slug, p);
  return p;
}

function rigFor(cast, catalog) {
  const key = JSON.stringify(cast);
  if (!rigs.has(key)) rigs.set(key, new RigInstance(cast, catalog));
  return rigs.get(key);
}

function drawCover(ctx, img, w, h, ox, oy) {
  if (!img) return;
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale, dh = ih * scale;
  ctx.drawImage(img, ox + (w - dw) / 2, oy + (h - dh) / 2, dw, dh);
}

function applyCamera(ctx, cam, stage) {
  ctx.translate(stage.width / 2, stage.height / 2);
  ctx.rotate(cam.rotation || 0);
  ctx.scale(cam.zoom || 1, cam.zoom || 1);
  ctx.translate(-cam.x, -cam.y);
}

function drawSpeedLines(ctx, stage, t) {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2;
  const cx = stage.width / 2, cy = stage.height / 2;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + t;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
    ctx.lineTo(cx + Math.cos(a) * stage.width, cy + Math.sin(a) * stage.height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawVignette(ctx, stage, strength = 0.45) {
  const g = ctx.createRadialGradient(stage.width / 2, stage.height / 2, stage.height * 0.2, stage.width / 2, stage.height / 2, stage.height * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, stage.width, stage.height);
}

function drawSpotlight(ctx, stage, x, y) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, stage.width, stage.height);
  ctx.globalCompositeOperation = "destination-out";
  const g = ctx.createRadialGradient(x, y, 20, x, y, 280);
  g.addColorStop(0, "rgba(0,0,0,0.85)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 280, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export async function renderFrame(ctx, project, time, catalog, opts = {}) {
  const state = evaluate(project, time);
  const stage = project.stage;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fillStageBackground(ctx, stage);

  const cam = state.camera;
  // background layers with parallax
  for (const layer of state.scene.background?.layers || []) {
    const slug = layer.ref?.slug || layer.slug;
    const img = slug ? await loadSprite(slug) : null;
    const px = (cam.x - stage.width / 2) * (layer.parallax ?? 1);
    const py = (cam.y - stage.height / 2) * (layer.parallax ?? 1);
    ctx.save();
    applyCamera(ctx, { ...cam, x: stage.width / 2 + px * 0.15, y: stage.height / 2 + py * 0.15, zoom: 1 + ((cam.zoom || 1) - 1) * (layer.parallax ?? 1) }, stage);
    drawCover(ctx, img, stage.width * 1.25, stage.height * 1.25, -stage.width * 0.125 - px, -stage.height * 0.125 - py);
    ctx.restore();
  }

  ctx.save();
  applyCamera(ctx, cam, stage);

  const drawables = [];
  for (const prop of state.props) drawables.push({ z: prop.z ?? 5, kind: "prop", item: prop });
  for (const actor of state.actors) drawables.push({ z: actor.z ?? 10, kind: "actor", item: actor });
  drawables.sort((a, b) => a.z - b.z);

  const anchors = {};
  for (const d of drawables) {
    if (d.kind === "prop") {
      const img = await loadSprite(d.item.slug || d.item.ref?.slug);
      if (img) {
        const s = d.item.scale || 1;
        const w = (img.naturalWidth || img.width) * s;
        const h = (img.naturalHeight || img.height) * s;
        ctx.save();
        ctx.globalAlpha = d.item.opacity ?? 1;
        ctx.translate(d.item.x, d.item.y);
        ctx.rotate(d.item.rotation || 0);
        ctx.drawImage(img, -w / 2, -h, w, h);
        ctx.restore();
      }
    } else {
      const cast = project.cast[d.item.cast];
      if (!cast) continue;
      if (cast.kind === "sprite") {
        const img = await loadSprite(cast.slug);
        if (img) ctx.drawImage(img, d.item.x - 80, d.item.y - 160, 160, 160);
        anchors[d.item.id] = { headTop: { x: d.item.x, y: d.item.y - 170 }, bounds: { x: d.item.x - 80, y: d.item.y - 160, w: 160, h: 160 } };
      } else {
        const inst = rigFor(cast, catalog);
        await inst.load();
        const info = inst.draw(ctx, {
          x: d.item.x, y: d.item.y, scale: d.item.scale, flip: d.item.flip || cast.flip,
          clip: d.item.clip, time: d.item.clipTime ?? time, poseDelta: d.item.poseDelta,
          viseme: d.item.viseme, talking: d.item.talking,
        });
        if (info) anchors[d.item.id] = info;
      }
    }
  }
  ctx.restore();

  // bubbles in screen space, anchored through camera
  const placed = [];
  const bubbles = [];
  for (const line of state.dialogues) {
    const anc = anchors[line.speaker]?.headTop || { x: stage.width / 2, y: stage.height * 0.3 };
    const screen = worldToScreen(anc, cam, stage);
    const layout = layoutBubble(ctx, line, screen, placed, stage);
    layout.stageW = stage.width;
    layout.stageH = stage.height;
    placed.push(layout);
    bubbles.push({ id: line.id, speaker: line.speaker, text: line.text, bubble: line.bubble, layout });
    drawBubble(ctx, line.bubble, layout, line, time);
  }
  state.bubbles = bubbles;
  state.anchors = anchors;

  for (const fx of state.fx) {
    if (fx.fx === "speed_lines" || fx.fx === "speed-lines") drawSpeedLines(ctx, stage, time);
    if (fx.fx === "vignette") drawVignette(ctx, stage, fx.params?.strength ?? 0.45);
    if (fx.fx === "spotlight") {
      const actor = state.actors.find((a) => a.id === fx.params?.target) || state.actors[0];
      const p = actor ? worldToScreen({ x: actor.x, y: actor.y - 200 }, cam, stage) : { x: stage.width / 2, y: stage.height / 2 };
      drawSpotlight(ctx, stage, p.x, p.y);
    }
    if (fx.fx === "flash") {
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - fx.local / 0.25)})`;
      ctx.fillRect(0, 0, stage.width, stage.height);
    }
    if (fx.fx === "tint") {
      ctx.fillStyle = fx.params?.color || "rgba(20,30,80,0.25)";
      ctx.fillRect(0, 0, stage.width, stage.height);
    }
  }

  if (stage.letterbox || state.fx.some((f) => f.fx === "letterbox")) {
    const bar = Math.round(stage.height * 0.1);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, stage.width, bar);
    ctx.fillRect(0, stage.height - bar, stage.width, bar);
  }

  if (opts.safeArea && stage.aspect === "9:16") {
    ctx.strokeStyle = "rgba(240,180,41,0.35)";
    ctx.strokeRect(stage.width * 0.06, stage.height * 0.08, stage.width * 0.88, stage.height * 0.84);
  }

  // scene transition overlay
  if (state.transition) drawTransition(ctx, stage, state.transition);

  ctx.restore();
  return state;
}

function fillStageBackground(ctx, stage) {
  const bg = stage.background || "#0b0b12";
  if (typeof bg === "string" && bg.startsWith("linear:")) {
    const [c1, c2] = bg.slice(7).split(",");
    const g = ctx.createLinearGradient(0, 0, 0, stage.height);
    g.addColorStop(0, (c1 || "#121826").trim());
    g.addColorStop(1, (c2 || "#0b0b12").trim());
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, stage.width, stage.height);
}

export function worldToScreen(pt, cam, stage) {
  const z = cam.zoom || 1;
  let x = (pt.x - cam.x) * z + stage.width / 2;
  let y = (pt.y - cam.y) * z + stage.height / 2;
  if (cam.rotation) {
    const dx = x - stage.width / 2, dy = y - stage.height / 2;
    const c = Math.cos(cam.rotation), s = Math.sin(cam.rotation);
    x = stage.width / 2 + dx * c - dy * s;
    y = stage.height / 2 + dx * s + dy * c;
  }
  return { x, y };
}

export function screenToWorld(pt, cam, stage) {
  let x = pt.x, y = pt.y;
  if (cam.rotation) {
    const dx = x - stage.width / 2, dy = y - stage.height / 2;
    const c = Math.cos(-cam.rotation), s = Math.sin(-cam.rotation);
    x = stage.width / 2 + dx * c - dy * s;
    y = stage.height / 2 + dx * s + dy * c;
  }
  const z = cam.zoom || 1;
  return { x: (x - stage.width / 2) / z + cam.x, y: (y - stage.height / 2) / z + cam.y };
}

export function actorBounds(actor) {
  const scale = actor.scale || 0.42;
  const w = 887 * scale;
  const h = 1774 * scale;
  return { x: actor.x - w / 2, y: actor.y - h, w, h };
}

export function propBounds(prop) {
  const s = prop.scale || 1;
  const w = 220 * s, h = 220 * s;
  return { x: prop.x - w / 2, y: prop.y - h, w, h };
}

export function drawEditorOverlay(ctx, frame, selectedId, extras = {}) {
  if (!frame) return null;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const stage = frame.stage;
  if (extras.guides) {
    ctx.strokeStyle = "rgba(106,169,255,0.7)";
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 4]);
    for (const g of extras.guides) {
      ctx.beginPath();
      if (g.axis === "x") {
        const a = worldToScreen({ x: g.value, y: 0 }, frame.camera, stage);
        const b = worldToScreen({ x: g.value, y: stage.height }, frame.camera, stage);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      } else {
        const a = worldToScreen({ x: 0, y: g.value }, frame.camera, stage);
        const b = worldToScreen({ x: stage.width, y: g.value }, frame.camera, stage);
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  if (extras.motionPath) {
    const a = worldToScreen(extras.motionPath.from, frame.camera, stage);
    const b = worldToScreen(extras.motionPath.to, frame.camera, stage);
    ctx.strokeStyle = "#6aa9ff";
    ctx.fillStyle = "#6aa9ff";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - 14 * Math.cos(ang - 0.4), b.y - 14 * Math.sin(ang - 0.4));
    ctx.lineTo(b.x - 14 * Math.cos(ang + 0.4), b.y - 14 * Math.sin(ang + 0.4));
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  let box = null;
  const bubble = (frame.bubbles || []).find((b) => b.id === selectedId);
  if (bubble) {
    const { x, y, w, h } = bubble.layout;
    box = { x, y, w, h, handle: 14, kind: "bubble" };
  } else if (selectedId) {
    const item = [...(frame.actors || []), ...(frame.props || [])].find((a) => a.id === selectedId);
    if (item) {
      const isActor = frame.actors?.some((a) => a.id === selectedId);
      const bounds = isActor ? actorBounds(item) : propBounds(item);
      const tl = worldToScreen({ x: bounds.x, y: bounds.y }, frame.camera, stage);
      const br = worldToScreen({ x: bounds.x + bounds.w, y: bounds.y + bounds.h }, frame.camera, stage);
      box = {
        x: Math.min(tl.x, br.x), y: Math.min(tl.y, br.y),
        w: Math.abs(br.x - tl.x), h: Math.abs(br.y - tl.y),
        handle: 14, kind: isActor ? "actor" : "prop",
      };
    }
  }
  if (!box) return null;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.strokeStyle = "#f0b429";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 5]);
  ctx.strokeRect(box.x, box.y, box.w, box.h);
  ctx.setLineDash([]);
  ctx.fillStyle = "#f0b429";
  for (const [hx, hy] of [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]]) {
    ctx.fillRect(hx - box.handle / 2, hy - box.handle / 2, box.handle, box.handle);
  }
  if (box.kind === "prop") {
    const rx = box.x + box.w / 2, ry = box.y - 22;
    ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(rx, box.y); ctx.lineTo(rx, ry); ctx.stroke();
    box.rotate = { x: rx, y: ry };
  }
  ctx.restore();
  return box;
}

function drawTransition(ctx, stage, tr) {
  const p = tr.progress;
  const type = tr.type;
  ctx.save();
  if (type === "fade_from_black" || type === "fade") {
    ctx.fillStyle = `rgba(0,0,0,${1 - p})`;
    ctx.fillRect(0, 0, stage.width, stage.height);
  } else if (type === "fade_from_white") {
    ctx.fillStyle = `rgba(255,255,255,${1 - p})`;
    ctx.fillRect(0, 0, stage.width, stage.height);
  } else if (type === "iris") {
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.rect(0, 0, stage.width, stage.height);
    ctx.arc(stage.width / 2, stage.height / 2, Math.hypot(stage.width, stage.height) * 0.55 * p, 0, Math.PI * 2, true);
    ctx.fill("evenodd");
  } else if (type === "wipe" || type === "wipe_left") {
    ctx.fillStyle = "#000";
    ctx.fillRect(stage.width * p, 0, stage.width, stage.height);
  } else if (type === "crossfade") {
    ctx.fillStyle = `rgba(0,0,0,${0.35 * (1 - p)})`;
    ctx.fillRect(0, 0, stage.width, stage.height);
  } else if (type === "whip" || type === "whip_pan") {
    ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - Math.abs(p - 0.5) * 2)})`;
    ctx.fillRect(0, 0, stage.width, stage.height);
  }
  ctx.restore();
}

export function renderFrameSync() {}
export { rizzUrl };
