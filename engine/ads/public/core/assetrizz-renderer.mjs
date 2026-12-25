// AssetRizz Canvas2D renderer. Pure ES module: identical draw path in the
// browser and in @napi-rs/canvas. Camera space matches tv-stage.mjs
// (1280×720, translate 640,360 → scale zoom → translate -x,-y). Image load
// failures never throw out of the frame loop; they append a diagnostic.

import {
  STAGE, computePlacement, lightingGrade, planBackgroundComposition,
} from '../../lib/assetrizz/backgrounds.mjs';
import {
  planParallaxComposition, coverageBand, PARALLAX_EDGE_CROP, PARALLAX_EDGE_BLEED, PARALLAX_BAND_FEATHER,
} from '../../lib/assetrizz/parallax.mjs';
import {
  planPropDraw, poseAt, contactShadowEllipse, alphaBoundingBox,
  attachHandProp, interpretFrameInfo,
} from '../../lib/assetrizz/props.mjs';

const diagnostics = [];

export function renderDiagnostics() {
  return diagnostics.slice();
}
export function clearRenderDiagnostics() {
  diagnostics.length = 0;
}
function note(kind, detail) {
  diagnostics.push({ kind, detail, at: diagnostics.length });
}

export function applyStageCamera(ctx, camera = { x: 640, y: 360, zoom: 1 }) {
  const zoom = camera.zoom ?? 1;
  ctx.translate(STAGE.width / 2, STAGE.height / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-(camera.x ?? 640), -(camera.y ?? 360));
}

function imageSize(image) {
  if (!image) return null;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) return null;
  return { width, height };
}

function scratch(ctx, w, h) {
  try {
    if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w, h);
    const Ctor = ctx?.canvas?.constructor;
    if (typeof Ctor === 'function') return new Ctor(w, h);
  } catch { /* fall through */ }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  return null;
}

function readPixels(ctx, image) {
  const size = imageSize(image);
  if (!size) return null;
  const canvas = scratch(ctx, size.width, size.height);
  if (!canvas) return null;
  canvas.width = size.width;
  canvas.height = size.height;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.drawImage(image, 0, 0);
  try {
    return c.getImageData(0, 0, size.width, size.height);
  } catch (error) {
    note('pixel-read-failed', String(error?.message ?? error));
    return null;
  }
}

export async function loadAssetImage(source, loader) {
  if (!source) {
    note('missing-source', 'No image source');
    return null;
  }
  if (typeof source !== 'string' && imageSize(source)) return source;
  try {
    if (typeof loader === 'function') {
      const image = await loader(source);
      if (!image || !imageSize(image)) {
        note('load-failed', String(source));
        return null;
      }
      return image;
    }
    if (typeof Image === 'function') {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = source;
      await image.decode();
      return image;
    }
  } catch (error) {
    note('load-failed', `${source}: ${error?.message ?? error}`);
    return null;
  }
  note('load-failed', String(source));
  return null;
}

function drawFallback(ctx, x, y, w, h, label) {
  ctx.save();
  ctx.fillStyle = '#2a2438';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#c9b48a';
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillStyle = '#f3e6c4';
  ctx.font = '16px sans-serif';
  ctx.fillText(label || 'missing asset', x + 12, y + 28);
  ctx.restore();
}

export function applyTreatments(ctx, treatments = {}, bounds = STAGE) {
  const { palette, contrast = 1, brightness = 1, tint = null, lighting = null } = treatments;
  if (lighting) {
    const grade = lightingGrade(lighting, tint);
    if (grade.overlay) {
      ctx.save();
      ctx.fillStyle = grade.overlay;
      ctx.fillRect(0, 0, bounds.width, bounds.height);
      ctx.restore();
    }
  } else if (tint) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, bounds.width, bounds.height);
    ctx.restore();
  }
  if (brightness !== 1 || contrast !== 1 || palette) {
    try {
      const image = ctx.getImageData(0, 0, bounds.width, bounds.height);
      const data = image.data;
      const c = contrast, b = brightness;
      for (let i = 0; i < data.length; i += 4) {
        for (let k = 0; k < 3; k++) {
          let v = data[i + k] / 255;
          v = (v - 0.5) * c + 0.5;
          v *= b;
          data[i + k] = Math.max(0, Math.min(255, Math.round(v * 255)));
        }
      }
      ctx.putImageData(image, 0, 0);
    } catch (error) {
      note('treatment-failed', String(error?.message ?? error));
    }
  }
}

export function drawBackground(ctx, image, planOrEntry, options = {}) {
  const plan = planOrEntry?.placement ? planOrEntry : planBackgroundComposition({
    entry: planOrEntry, ...options,
  });
  ctx.save();
  try {
    if (!image || !imageSize(image)) {
      note('background-missing', plan?.meta?.path ?? 'background');
      if (typeof options.onFallback === 'function') options.onFallback({ kind: 'background', plan });
      drawFallback(ctx, 0, 0, STAGE.width, STAGE.height, 'background unavailable');
      return { ok: false, plan };
    }
    const size = imageSize(image);
    const placement = plan.placement ?? computePlacement({ srcW: size.width, srcH: size.height, fit: options.fit ?? 'cover' });
    ctx.drawImage(
      image,
      placement.sx, placement.sy, placement.sWidth, placement.sHeight,
      placement.dx, placement.dy, placement.dw, placement.dh,
    );
    const grade = plan.grade ?? lightingGrade(options.lighting ?? 'day', options.ambientTint);
    if (grade.overlay) {
      ctx.fillStyle = grade.overlay;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    } else if (grade.tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = grade.tint;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      ctx.restore();
    }
    return { ok: true, plan, placement };
  } catch (error) {
    note('background-draw-failed', String(error?.message ?? error));
    drawFallback(ctx, 0, 0, STAGE.width, STAGE.height, 'background error');
    return { ok: false, error };
  } finally {
    ctx.restore();
  }
}

export function drawParallax(ctx, imagesByLayer, plan, options = {}) {
  const composition = plan?.layers ? plan : planParallaxComposition(plan ?? options);
  ctx.save();
  try {
    if (!composition?.ok) {
      note('parallax-plan-failed', composition?.reason ?? 'no-plan');
      drawFallback(ctx, 0, 0, STAGE.width, STAGE.height, 'parallax unavailable');
      return { ok: false, composition };
    }
    let drawn = 0;
    for (const layer of composition.layers) {
      const image = imagesByLayer?.[layer.layer] ?? imagesByLayer?.[layer.entry?.slug] ?? imagesByLayer?.[layer.entry?.path];
      const size = imageSize(image);
      if (!size) {
        note('parallax-layer-missing', layer.layer);
        continue;
      }
      const dx = layer.displacement?.x ?? 0;
      const dy = layer.displacement?.y ?? 0;
      const cover = computePlacement({ srcW: size.width, srcH: size.height, fit: 'cover' });
      const band = layer.coverage ?? coverageBand(layer.layer);
      const crop = PARALLAX_EDGE_CROP;
      const bleed = PARALLAX_EDGE_BLEED;
      const sx = Math.min(cover.sx + crop, cover.sx + Math.max(0, cover.sWidth - crop * 2));
      const sy = Math.min(cover.sy + crop, cover.sy + Math.max(0, cover.sHeight - crop * 2));
      const sWidth = Math.max(1, cover.sWidth - crop * 2);
      const sHeight = Math.max(1, cover.sHeight - crop * 2);
      const destX = cover.dx + dx - bleed;
      const destY = cover.dy + dy - bleed;
      const destW = cover.dw + bleed * 2;
      const destH = cover.dh + bleed * 2;
      if (band.y0 <= 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, STAGE.width, STAGE.height);
        ctx.clip();
        ctx.drawImage(image, sx, sy, sWidth, sHeight, destX, destY, destW, destH);
        ctx.restore();
      } else {
        const feather = Math.min(PARALLAX_BAND_FEATHER, Math.max(8, band.y1 - band.y0));
        const steps = 8;
        for (let step = 0; step < steps; step++) {
          const y0 = band.y0 + (feather * step) / steps;
          const y1 = band.y0 + (feather * (step + 1)) / steps;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y0, STAGE.width, Math.max(1, y1 - y0));
          ctx.clip();
          ctx.globalAlpha = (step + 1) / steps;
          ctx.drawImage(image, sx, sy, sWidth, sHeight, destX, destY, destW, destH);
          ctx.restore();
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, band.y0 + feather, STAGE.width, Math.max(1, STAGE.height - (band.y0 + feather)));
        ctx.clip();
        ctx.drawImage(image, sx, sy, sWidth, sHeight, destX, destY, destW, destH);
        ctx.restore();
      }
      drawn++;
    }
    const fog = composition.atmosphere?.fog ?? options.atmosphere?.fog ?? 0;
    const tint = composition.atmosphere?.tint ?? options.atmosphere?.tint;
    if (fog > 0) {
      ctx.fillStyle = `rgba(210,220,230,${Math.min(0.65, fog)})`;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    }
    if (tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, STAGE.width, STAGE.height);
      ctx.restore();
    }
    if (!drawn) {
      if (typeof options.onFallback === 'function') options.onFallback({ kind: 'parallax', composition });
      drawFallback(ctx, 0, 0, STAGE.width, STAGE.height, 'parallax layers missing');
      return { ok: false, composition };
    }
    return { ok: true, composition, drawn };
  } catch (error) {
    note('parallax-draw-failed', String(error?.message ?? error));
    return { ok: false, error };
  } finally {
    ctx.restore();
  }
}

export function drawProp(ctx, image, entry, placement = {}, time = 0) {
  const size = imageSize(image);
  const plan = planPropDraw(entry, placement, size);
  const pose = poseAt(plan, time);
  ctx.save();
  try {
    if (!pose) return { ok: true, skipped: true, plan };
    if (!image || !size) {
      note('prop-missing', entry?.path ?? plan.id);
      if (typeof placement.onFallback === 'function') placement.onFallback({ kind: 'prop', plan });
      drawFallback(ctx, pose.x - 40, pose.y - 80, 80, 80, 'prop');
      return { ok: false, plan };
    }
    const frame = interpretFrameInfo(entry, size);
    let bbox = placement.bbox ?? null;
    if (!bbox) {
      const pixels = readPixels(ctx, image);
      if (pixels) {
        if (frame.sliced) {
          // Bound the sliced cell only.
          const cell = {
            data: new Uint8ClampedArray(frame.sWidth * frame.sHeight * 4),
            width: frame.sWidth,
            height: frame.sHeight,
          };
          for (let y = 0; y < frame.sHeight; y++) {
            const src = ((frame.sy + y) * pixels.width + frame.sx) * 4;
            cell.data.set(pixels.data.subarray(src, src + frame.sWidth * 4), y * frame.sWidth * 4);
          }
          bbox = alphaBoundingBox(cell);
        } else {
          bbox = alphaBoundingBox(pixels);
        }
      }
    }
    if (plan.shadow && pose.shadow !== false) {
      const shadow = contactShadowEllipse(pose, bbox);
      ctx.fillStyle = '#15132d40';
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y, shadow.rx, shadow.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(pose.x, pose.y);
    ctx.rotate((pose.rotation ?? 0) * Math.PI / 180);
    ctx.scale(pose.flip ? -pose.scale : pose.scale, pose.scale);
    ctx.globalAlpha = pose.opacity ?? 1;
    const dw = frame.sWidth;
    const dh = frame.sHeight;
    const pivot = plan.pivot;
    // Ground to the alpha bbox bottom when the category is grounded, so
    // transparent margins do not float the object above the contact point.
    let ox = -dw * pivot.x;
    let oy = -dh * pivot.y;
    if (plan.format.grounded && bbox && !bbox.empty) {
      ox = -(bbox.x + bbox.w / 2);
      oy = -(bbox.y + bbox.h);
    }
    ctx.drawImage(image, frame.sx, frame.sy, frame.sWidth, frame.sHeight, ox, oy, dw, dh);
    return { ok: true, plan: pose, bbox, frame };
  } catch (error) {
    note('prop-draw-failed', String(error?.message ?? error));
    return { ok: false, error, plan };
  } finally {
    ctx.restore();
  }
}

export function drawHandProp(ctx, image, attachment) {
  ctx.save();
  try {
    if (!attachment?.ok) {
      note('hand-prop-unattached', attachment?.reason ?? 'missing-attachment');
      return { ok: false, attachment };
    }
    const size = imageSize(image);
    if (!image || !size) {
      note('hand-prop-missing', attachment.accessory?.id ?? 'hand-prop');
      drawFallback(ctx, attachment.x - 16, attachment.y - 16, 32, 32, 'hand');
      return { ok: false, attachment };
    }
    ctx.translate(attachment.x, attachment.y);
    ctx.rotate((attachment.rotation ?? 0) * Math.PI / 180);
    const scale = attachment.scale ?? 1;
    ctx.scale(attachment.flip ? -scale : scale, scale);
    // Gallery accessories are centred on the wrist socket, matching rig.mjs.
    ctx.drawImage(image, -size.width / 2, -size.height / 2, size.width, size.height);
    return { ok: true, attachment };
  } catch (error) {
    note('hand-prop-draw-failed', String(error?.message ?? error));
    return { ok: false, error };
  } finally {
    ctx.restore();
  }
}

export function drawComposite(ctx, images, composite, time = 0) {
  const results = [];
  const parts = [...(composite.parts ?? [])].sort((a, b) => (a.z ?? 0) - (b.z ?? 0));
  for (const part of parts) {
    const image = images?.[part.id] ?? images?.[part.entry?.slug];
    results.push(drawProp(ctx, image, part.entry, {
      ...part,
      x: (composite.x ?? 0) + (part.localX ?? 0),
      y: (composite.y ?? 0) + (part.localY ?? 0),
    }, time));
  }
  return results;
}

export function drawAssetRizzScene(ctx, scene = {}, time = 0) {
  const camera = scene.camera ?? { x: 640, y: 360, zoom: 1 };
  ctx.save();
  try {
    applyStageCamera(ctx, camera);
    if (scene.parallax) {
      drawParallax(ctx, scene.parallax.images, scene.parallax.plan ?? scene.parallax, scene.parallax);
    } else if (scene.background) {
      drawBackground(ctx, scene.background.image, scene.background.entry ?? scene.background.plan, scene.background);
    }
    const props = [...(scene.props ?? [])].sort((a, b) => (a.z ?? a.y ?? 0) - (b.z ?? b.y ?? 0));
    for (const prop of props) {
      if (prop.hold?.state?.startsWith('attached')) continue;
      drawProp(ctx, prop.image, prop.entry, prop, time);
    }
    for (const held of scene.handProps ?? []) {
      const attachment = held.attachment ?? attachHandProp(held);
      drawHandProp(ctx, held.image, attachment);
    }
    if (scene.treatments) applyTreatments(ctx, scene.treatments);
    return { ok: true, diagnostics: renderDiagnostics() };
  } catch (error) {
    note('scene-draw-failed', String(error?.message ?? error));
    return { ok: false, diagnostics: renderDiagnostics() };
  } finally {
    ctx.restore();
  }
}

export { STAGE };
