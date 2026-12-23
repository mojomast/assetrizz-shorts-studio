// Automated camera head-clearance bounds. Close-ups may still be requested,
// but default coverage keeps actor heads inside the frame with headroom.

import {
  actorFitsDoorway, actorBox as spatialActorBox, isWalkable, sceneGeometry, STAGE_HEIGHT as SPATIAL_STAGE_HEIGHT,
} from './spatial-blocking.mjs';

export const SAFE_AUTO_ZOOM = 2.2;
export const HEAD_CROP_ZOOM = 2.35;
export const HEADROOM_RATIO = 0.08;
export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function clampAutomatedZoom(zoom, { preserved = false } = {}) {
  if (!Number.isFinite(zoom)) return zoom;
  if (preserved) return clamp(zoom, 0.5, 5);
  return clamp(zoom, 0.5, SAFE_AUTO_ZOOM);
}

export function clampCameraKeyframes(camera, options = {}) {
  if (!camera || !Array.isArray(camera.keyframes)) return camera;
  return {
    ...camera,
    keyframes: camera.keyframes.map(kf => ({
      ...kf,
      zoom: Number.isFinite(kf.zoom) ? clampAutomatedZoom(kf.zoom, options) : kf.zoom,
    })),
  };
}

export function actorHeadTop(actor = {}) {
  const scale = Number.isFinite(actor.scale) ? actor.scale : 1;
  const faceY = Number.isFinite(actor.geometry?.faceY) ? actor.geometry.faceY : -303;
  const y = Number.isFinite(actor.y) ? actor.y : 560;
  return y + (faceY - 78) * scale;
}

export function actorTorsoBox(actor = {}) {
  const scale = Number.isFinite(actor.scale) ? actor.scale : 1;
  const y = Number.isFinite(actor.y) ? actor.y : 560;
  const x = Number.isFinite(actor.x) ? actor.x : 640;
  const headTop = actorHeadTop(actor);
  return {
    left: x - 90 * scale,
    right: x + 90 * scale,
    top: headTop,
    bottom: y,
    headTop,
  };
}

export function headClearance(camera, actors = []) {
  const zoom = Number.isFinite(camera?.zoom) ? camera.zoom : 1;
  const y = Number.isFinite(camera?.y) ? camera.y : 360;
  const viewH = STAGE_HEIGHT / Math.max(zoom, 0.01);
  const viewTop = y - viewH / 2;
  const framed = (Array.isArray(actors) ? actors : []).filter(Boolean);
  if (!framed.length) {
    return { ok: true, headroom: HEADROOM_RATIO, minHeadTop: null, viewTop, requiredTop: viewTop };
  }
  const minHeadTop = Math.min(...framed.map(actorHeadTop));
  const headroomPx = minHeadTop - viewTop;
  const headroom = headroomPx / viewH;
  return {
    ok: headroom + 1e-6 >= HEADROOM_RATIO,
    headroom,
    headroomPx,
    minHeadTop,
    viewTop,
    requiredTop: minHeadTop - HEADROOM_RATIO * viewH,
    zoom,
    y,
  };
}

export function constrainCameraToHeads(camera = {}, actors = [], { preserved = false } = {}) {
  const framed = (Array.isArray(actors) ? actors : []).filter(a => a && Number.isFinite(a.y));
  let zoom = Number.isFinite(camera.zoom) ? camera.zoom : 1;
  if (!preserved) zoom = clampAutomatedZoom(zoom);
  let x = Number.isFinite(camera.x) ? camera.x : 640;
  let y = Number.isFinite(camera.y) ? camera.y : 360;
  if (!framed.length) {
    if (zoom > 1) {
      x = clamp(x, 640 / zoom, STAGE_WIDTH - 640 / zoom);
      y = clamp(y, 360 / zoom, STAGE_HEIGHT - 360 / zoom);
    } else if (zoom >= 1) {
      x = clamp(x, 640 - 96, 640 + 96);
      y = clamp(y, 360 - 24, 360 + 24);
    }
    return { x, y, zoom };
  }
  const boxes = framed.map(actorTorsoBox);
  const minHead = Math.min(...boxes.map(b => b.top));
  const maxFeet = Math.max(...boxes.map(b => b.bottom));
  const applyHeadroom = () => {
    const viewH = STAGE_HEIGHT / zoom;
    const maxY = minHead - HEADROOM_RATIO * viewH + viewH / 2;
    y = Math.min(y, maxY);
    if (zoom > 1) {
      x = clamp(x, 640 / zoom, STAGE_WIDTH - 640 / zoom);
      y = clamp(y, 360 / zoom, STAGE_HEIGHT - 360 / zoom);
      const viewTop = y - viewH / 2;
      const needTop = minHead - HEADROOM_RATIO * viewH;
      if (viewTop > needTop) y = clamp(needTop + viewH / 2, 360 / zoom, STAGE_HEIGHT - 360 / zoom);
    } else if (zoom >= 1) {
      // Zoom 1.0 still allows a bounded horizontal pan so wider parallax plates
      // (or overscanned cover plates) can travel without locking x at 640.
      x = clamp(x, 640 - 96, 640 + 96);
      y = clamp(y, 360 / zoom, STAGE_HEIGHT - 360 / zoom);
    }
  };
  applyHeadroom();
  // Zoom out only when the stage clamp still leaves a head cropped or the
  // viewport would show legs without the head and torso.
  for (let i = 0; i < 8; i++) {
    const clearance = headClearance({ x, y, zoom }, framed);
    const viewH = STAGE_HEIGHT / zoom;
    const viewBottom = y + viewH / 2;
    const torsoVisible = viewBottom >= minHead + Math.min(220, Math.max(120, (maxFeet - minHead) * 0.45));
    if (clearance.ok && torsoVisible) break;
    if (preserved || zoom <= 1) break;
    zoom = clampAutomatedZoom(Math.max(1, zoom - 0.15));
    applyHeadroom();
  }
  return { x, y, zoom };
}

export function clampEpisodeCamera(episode, options = {}) {
  if (!episode || !Array.isArray(episode.lines)) return episode;
  const scenes = new Map((episode.stage?.scenes ?? []).map(scene => [scene.id, scene]));
  for (const line of episode.lines) {
    if (!line || typeof line !== 'object') continue;
    if (Number.isFinite(line.zoom)) line.zoom = clampAutomatedZoom(line.zoom, options);
    if (line.camera) line.camera = clampCameraKeyframes(line.camera, options);
    const scene = scenes.get(line.sceneId);
    const actors = (scene?.placements ?? []).map(p => ({ ...p, scale: p.scale ?? 1 }));
    const focus = Array.isArray(line.focus) && line.focus.length
      ? actors.filter(a => line.focus.includes(a.actorId))
      : actors;
    if (line.camera?.keyframes?.length && focus.length) {
      line.camera = {
        ...line.camera,
        keyframes: line.camera.keyframes.map(kf => {
          const next = constrainCameraToHeads(kf, focus, options);
          return { ...kf, x: next.x, y: next.y, zoom: next.zoom };
        }),
      };
    }
  }
  return episode;
}

export function reframeSpeakerLine(line, actorId) {
  if (!line) return line;
  line.shot = 'auto';
  if (actorId) line.focus = [actorId];
  line.zoom = clampAutomatedZoom(Math.min(Number.isFinite(line.zoom) ? line.zoom : 1.85, 1.9));
  if (line.camera) line.camera = clampCameraKeyframes(line.camera);
  return line;
}

export function snapPropToSurface(prop, floorY = 600) {
  if (!prop) return prop;
  prop.y = floorY;
  if (Array.isArray(prop.path)) {
    for (const key of prop.path) key.y = floorY;
  }
  return prop;
}

export function clampPropToStage(prop) {
  if (!prop || prop.ownerId) return prop;
  if (Number.isFinite(prop.x)) prop.x = clamp(prop.x, 24, 1256);
  if (Number.isFinite(prop.y)) prop.y = clamp(Math.max(prop.y, 0), 140, 704);
  if (Array.isArray(prop.path)) {
    for (const key of prop.path) {
      if (Number.isFinite(key.x)) key.x = clamp(key.x, 24, 1256);
      if (Number.isFinite(key.y)) key.y = clamp(Math.max(key.y, 0), 140, 704);
    }
  }
  return prop;
}

export function checkGroundContact(actor, scene = {}) {
  if (!actor || !Number.isFinite(actor.x) || !Number.isFinite(actor.y)) {
    return { ok: false, reason: 'invalid-transform', actorId: actor?.actorId ?? actor?.id ?? null };
  }
  const geometry = sceneGeometry(scene);
  const seated = actor.seated === true || actor.pose === 'seated' || Boolean(actor.seatedOn);
  if (seated) {
    const seat = (geometry.seating ?? []).find(item => item.id === actor.seatedOn) ?? geometry.seating[0];
    if (!seat) return { ok: true, reason: null, actorId: actor.actorId ?? actor.id, seated: true };
    const aligned = Math.abs(actor.y - seat.seatY) <= 1.5 && Math.abs(actor.x - seat.x) <= 8;
    return {
      ok: aligned,
      reason: aligned ? null : 'seat-misaligned',
      actorId: actor.actorId ?? actor.id,
      seated: true,
      seatY: seat.seatY,
      y: actor.y,
    };
  }
  const onFloor = isWalkable({ x: actor.x, y: actor.y }, geometry);
  return {
    ok: Boolean(onFloor),
    reason: onFloor ? null : 'off-floor',
    actorId: actor.actorId ?? actor.id,
    x: actor.x,
    y: actor.y,
  };
}

export function checkDoorwayFit(actor, doorway) {
  return actorFitsDoorway(actor, doorway);
}

export function checkActorHeadroom(actor, camera = {}, { stageHeight = STAGE_HEIGHT } = {}) {
  const box = spatialActorBox(actor);
  const zoom = Number.isFinite(camera?.zoom) ? camera.zoom : 1;
  const y = Number.isFinite(camera?.y) ? camera.y : stageHeight / 2;
  const viewH = stageHeight / Math.max(zoom, 0.01);
  const viewTop = y - viewH / 2;
  const headroomPx = box.top - viewTop;
  const headroom = headroomPx / viewH;
  return {
    ok: headroom + 1e-6 >= HEADROOM_RATIO && box.top >= 0 && box.top < (stageHeight ?? SPATIAL_STAGE_HEIGHT),
    headroom,
    headroomPx,
    headTop: box.top,
    viewTop,
    actorId: actor?.actorId ?? actor?.id ?? null,
  };
}

export function inspectBlockingSafety(scene = {}, camera = {}) {
  const geometry = sceneGeometry(scene);
  const actors = Array.isArray(scene.placements) ? scene.placements : [];
  const findings = [];
  for (const actor of actors) {
    const ground = checkGroundContact(actor, scene);
    if (!ground.ok) findings.push({ id: `safety.ground.${ground.actorId}`, ...ground });
    const head = checkActorHeadroom(actor, camera);
    if (!head.ok) findings.push({ id: `safety.headroom.${head.actorId}`, ...head });
    if (actor.entering || actor.exiting || actor.doorwayId) {
      const door = geometry.doorsAndEntrances.find(item => item.id === actor.doorwayId) ?? geometry.doorsAndEntrances[0];
      const fit = checkDoorwayFit(actor, door);
      if (!fit.ok) findings.push({ id: `safety.doorway.${actor.actorId ?? actor.id}`, actorId: actor.actorId ?? actor.id, doorwayId: door?.id, ...fit });
    }
  }
  return { ok: findings.length === 0, findings, geometry };
}
