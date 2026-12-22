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
  ctx.fillStyle = stage.background || "#0b0b12";
  ctx.fillRect(0, 0, stage.width, stage.height);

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
        ctx.drawImage(img, d.item.x - w / 2, d.item.y - h, w, h);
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
          clip: d.item.clip, time: time, viseme: d.item.viseme, talking: d.item.talking,
        });
        if (info) anchors[d.item.id] = info;
      }
    }
  }
  ctx.restore();

  // bubbles in screen space, anchored through camera
  const placed = [];
  for (const line of state.dialogues) {
    const anc = anchors[line.speaker]?.headTop || { x: stage.width / 2, y: stage.height * 0.3 };
    const screen = worldToScreen(anc, cam, stage);
    const layout = layoutBubble(ctx, line, screen, placed, stage);
    layout.stageW = stage.width;
    layout.stageH = stage.height;
    placed.push(layout);
    drawBubble(ctx, line.bubble, layout, line, time);
  }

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

function worldToScreen(pt, cam, stage) {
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
