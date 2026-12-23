// Deterministic spatial blocking for RizzTV scenes.
// Exact placement (ground contact, seating, grip, surfaces, perspective, paths)
// is solved with geometry. Semantic plausibility can be re-checked through an
// injectable inspect callback after a rough composite render.
//
// Public contract:
//   solveSceneBlocking(scene, options) -> solved scene
//   validateSpatialPlausibility(scene, options) -> { ok, score, findings }
//   runBlockingRepairLoop(scene, options) -> { scene, report, passes, rolledBack }

import { setDesignFor } from './sets.mjs';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const ACTOR_WIDTH = 180;
export const ACTOR_HEIGHT = 300;
export const DEFAULT_HORIZON_Y = 438;
export const DEFAULT_FLOOR_FAR_Y = 500;
export const DEFAULT_FLOOR_NEAR_Y = 680;
export const DEFAULT_SCALE_NEAR = 1;
export const DEFAULT_SCALE_FAR = 0.58;
export const DEFAULT_DOOR_WIDTH = 220;
export const DEFAULT_DOOR_HEIGHT = 360;
export const PERSONAL_SPACE = 96;
export const REACH_RADIUS = 168;
export const SURFACE_GAP_EPS = 0.51;

const HANDHELD = new Set(['cup', 'mug', 'glass', 'phone', 'lantern', 'mic', 'clipboard', 'bowl', 'ladle', 'notebook', 'book']);
const TABLETOP = new Set(['plate', 'cup', 'mug', 'book', 'notebook', 'bowl', 'cake', 'tray']);
const FURNITURE = new Set(['table', 'counter', 'chair', 'bench', 'podium', 'fridge', 'dishwasher']);

export const PROP_CLASS_BOUNDS = Object.freeze({
  handheld: Object.freeze({ min: 0.18, max: 0.52, ratioMin: 0.08, ratioMax: 0.28 }),
  tabletop: Object.freeze({ min: 0.22, max: 0.78, ratioMin: 0.1, ratioMax: 0.42 }),
  furniture: Object.freeze({ min: 0.55, max: 1.35, ratioMin: 0.4, ratioMax: 1.2 }),
  default: Object.freeze({ min: 0.2, max: 0.9, ratioMin: 0.1, ratioMax: 0.5 }),
});

export const CARTOON_PROP_CLASS_BOUNDS = Object.freeze({
  handheld: Object.freeze({ min: 0.18, max: 1.35, ratioMin: 0.08, ratioMax: 0.62 }),
  tabletop: Object.freeze({ min: 0.22, max: 1.35, ratioMin: 0.1, ratioMax: 0.8 }),
  furniture: Object.freeze({ min: 0.55, max: 1.8, ratioMin: 0.4, ratioMax: 1.6 }),
  default: Object.freeze({ min: 0.2, max: 1.4, ratioMin: 0.1, ratioMax: 0.9 }),
});

const HAND_OFFSET = Object.freeze({ x: 62, y: -150 });
const REPAIR_OPS = new Set([
  'resize_prop', 'snap_to_surface', 'attach_to_hand', 'seat_actor', 'adjust_facing', 'separate_overlap',
]);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round3 = v => Math.round(v * 1000) / 1000;
const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);

function clone(value) {
  return structuredClone(value);
}

function token(value) {
  return String(value ?? '').trim().toLowerCase();
}

export function propClassOf(prop = {}) {
  const kind = token(prop.kind || prop.class || prop.label || prop.id);
  if (prop.propClass) return token(prop.propClass);
  if (FURNITURE.has(kind) || /\b(table|counter|chair|bench|shelf)\b/.test(kind)) return 'furniture';
  if (HANDHELD.has(kind) || /\b(mug|cup|glass|phone|lantern|mic)\b/.test(kind)) return 'handheld';
  if (TABLETOP.has(kind) || /\b(plate|book|tray)\b/.test(kind)) return 'tabletop';
  if (prop.ownerId || prop.held) return 'handheld';
  if (prop.surfaceId || prop.onSurface) return 'tabletop';
  return 'default';
}

export function styleAllowsExaggeration(scene = {}, options = {}) {
  const style = token(options.artStyle ?? scene.artStyle ?? scene.style ?? scene.visualStyle);
  const flag = options.cartoonExaggeration ?? scene.cartoonExaggeration ?? scene.exaggeratedStaging;
  if (flag === true) return true;
  if (isObj(flag) && (flag.allowOversizedProps || flag.allowCrowdOverlap || flag.enabled)) return true;
  return /cartoon|exaggerat|toon|comic|puppet/.test(style);
}

function exaggerationFlags(scene = {}, options = {}) {
  const raw = options.cartoonExaggeration ?? scene.cartoonExaggeration ?? scene.exaggeratedStaging;
  const allowed = styleAllowsExaggeration(scene, options);
  if (!allowed) return { allowed: false, oversizedProps: false, crowdOverlap: false, hugOverlap: true };
  if (isObj(raw)) {
    return {
      allowed: true,
      oversizedProps: raw.allowOversizedProps !== false,
      crowdOverlap: raw.allowCrowdOverlap !== false,
      hugOverlap: raw.allowHugOverlap !== false,
    };
  }
  return { allowed: true, oversizedProps: true, crowdOverlap: true, hugOverlap: true };
}

function boundsFor(prop, scene, options) {
  const klass = propClassOf(prop);
  const table = exaggerationFlags(scene, options).oversizedProps ? CARTOON_PROP_CLASS_BOUNDS : PROP_CLASS_BOUNDS;
  return table[klass] ?? table.default;
}

export function propScaleRatio(prop, actor) {
  const actorScale = finite(actor?.scale, 1);
  const propScale = finite(prop?.scale, 1);
  const actorH = ACTOR_HEIGHT * actorScale;
  const klass = propClassOf(prop);
  const native = klass === 'handheld' ? 72 : klass === 'tabletop' ? 56 : 180;
  return actorH > 0 ? (native * propScale) / actorH : propScale;
}

function defaultFloorPolygon(horizonY, nearY) {
  return [
    { x: 80, y: horizonY + 42 },
    { x: STAGE_WIDTH - 80, y: horizonY + 42 },
    { x: STAGE_WIDTH - 24, y: nearY },
    { x: 24, y: nearY },
  ];
}

export function sceneGeometry(scene = {}) {
  const src = isObj(scene.geometry) ? { ...scene, ...scene.geometry } : scene;
  let design = null;
  try { design = scene.location ? setDesignFor(scene.location) : null; } catch { design = null; }
  const horizonY = finite(src.horizonY ?? src.floor?.horizon ?? design?.floor?.horizon, DEFAULT_HORIZON_Y);
  const floorFarY = finite(src.floorFarY ?? src.floor?.y ?? design?.floor?.y, DEFAULT_FLOOR_FAR_Y);
  const floorNearY = finite(src.floorNearY, DEFAULT_FLOOR_NEAR_Y);
  const scaleNear = finite(src.scaleNear, DEFAULT_SCALE_NEAR);
  const scaleFar = finite(src.scaleFar, DEFAULT_SCALE_FAR);
  const floorPolygon = Array.isArray(src.floorPolygon) && src.floorPolygon.length >= 3
    ? src.floorPolygon.map(p => ({ x: finite(p.x), y: finite(p.y) }))
    : defaultFloorPolygon(horizonY, floorNearY);
  const walkableRegions = Array.isArray(src.walkableRegions) && src.walkableRegions.length
    ? src.walkableRegions.map((region, i) => ({
      id: region.id ?? `walk-${i + 1}`,
      polygon: (region.polygon ?? region.points ?? []).map(p => ({ x: finite(p.x), y: finite(p.y) })),
    })).filter(region => region.polygon.length >= 3)
    : [{ id: 'floor', polygon: floorPolygon }];
  const seating = (src.seating ?? []).map((seat, i) => ({
    id: seat.id ?? `seat-${i + 1}`,
    x: finite(seat.x, 640),
    y: finite(seat.y ?? seat.seatY, 600),
    seatY: finite(seat.seatY ?? seat.y, 600),
    facing: seat.facing ?? (seat.flip ? 'left' : 'right'),
    flip: Boolean(seat.flip ?? token(seat.facing) === 'left'),
    chairId: seat.chairId ?? seat.propId ?? null,
  }));
  const tablesAndSurfaces = (src.tablesAndSurfaces ?? src.surfaces ?? []).map((surface, i) => ({
    id: surface.id ?? `surface-${i + 1}`,
    x: finite(surface.x, 640),
    y: finite(surface.y ?? surface.surfaceY, 520),
    surfaceY: finite(surface.surfaceY ?? surface.y, 520),
    width: finite(surface.width ?? surface.w, 220),
    height: finite(surface.height ?? surface.h, 40),
  }));
  const doorsFromSet = (design?.entrances ?? []).map((door, i) => ({
    id: door.id ?? `door-${door.side ?? i + 1}`,
    x: finite(door.x, door.side === 'right' ? STAGE_WIDTH - 80 : 80),
    y: finite(door.y, floorFarY + 70),
    width: finite(door.width ?? door.w, DEFAULT_DOOR_WIDTH),
    height: finite(door.height ?? door.h, DEFAULT_DOOR_HEIGHT),
    side: door.side ?? null,
  }));
  const doorsAndEntrances = (src.doorsAndEntrances ?? src.entrances ?? doorsFromSet).map((door, i) => ({
    id: door.id ?? `door-${i + 1}`,
    x: finite(door.x, 80),
    y: finite(door.y, 590),
    width: finite(door.width ?? door.w, DEFAULT_DOOR_WIDTH),
    height: finite(door.height ?? door.h, DEFAULT_DOOR_HEIGHT),
    side: door.side ?? null,
  }));
  return {
    horizonY, floorFarY, floorNearY, scaleNear, scaleFar,
    floorPolygon, walkableRegions, seating, tablesAndSurfaces, doorsAndEntrances,
  };
}

export function pointInPolygon(point, polygon) {
  if (!point || !Array.isArray(polygon) || polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    const intersect = ((yi > point.y) !== (yj > point.y))
      && (point.x < ((xj - xi) * (point.y - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function closestPointOnSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1e-9;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / len2, 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
}

function closestPointOnPolygon(point, polygon) {
  let best = polygon[0], bestD = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const candidate = closestPointOnSegment(point, polygon[i], polygon[(i + 1) % polygon.length]);
    const d = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (d < bestD) { bestD = d; best = candidate; }
  }
  return best;
}

function walkablePolygons(geometry) {
  return geometry.walkableRegions.map(region => region.polygon).filter(poly => poly.length >= 3);
}

export function isWalkable(point, geometry) {
  return walkablePolygons(geometry).some(poly => pointInPolygon(point, poly));
}

export function snapToWalkable(point, geometry) {
  if (isWalkable(point, geometry)) return { x: point.x, y: point.y, snapped: false };
  let best = null, bestD = Infinity;
  for (const poly of walkablePolygons(geometry)) {
    const edge = closestPointOnPolygon(point, poly);
    const inward = {
      x: edge.x + Math.sign((poly.reduce((s, p) => s + p.x, 0) / poly.length) - edge.x) * 1.5,
      y: edge.y + Math.sign((poly.reduce((s, p) => s + p.y, 0) / poly.length) - edge.y) * 1.5,
    };
    const chosen = isWalkable(inward, geometry) ? inward : edge;
    const d = Math.hypot(chosen.x - point.x, chosen.y - point.y);
    if (d < bestD) { bestD = d; best = chosen; }
  }
  return best ? { x: best.x, y: best.y, snapped: true } : { x: point.x, y: point.y, snapped: false };
}

export function perspectiveScale(y, geometry) {
  const span = Math.max(1, geometry.floorNearY - geometry.horizonY);
  const t = clamp((finite(y, geometry.floorFarY) - geometry.horizonY) / span, 0, 1);
  return round3(geometry.scaleFar + (geometry.scaleNear - geometry.scaleFar) * t);
}

export function actorHeight(actor = {}) {
  return ACTOR_HEIGHT * finite(actor.scale, 1);
}

export function actorWidth(actor = {}) {
  return ACTOR_WIDTH * finite(actor.scale, 1);
}

export function actorBox(actor = {}) {
  const scale = finite(actor.scale, 1);
  const w = ACTOR_WIDTH * scale, h = ACTOR_HEIGHT * scale;
  const x = finite(actor.x, 640), y = finite(actor.y, 560);
  return { left: x - w / 2, right: x + w / 2, top: y - h, bottom: y, width: w, height: h, x, y, scale };
}

export function layerForDepth(y, geometry) {
  if (y <= geometry.floorFarY + 24) return 'background';
  if (y >= geometry.floorNearY - 40) return 'foreground';
  return 'midground';
}

export function facingToward(from, to) {
  if (!from || !to) return { facing: 'right', flip: false };
  const dx = finite(to.x, 640) - finite(from.x, 640);
  if (Math.abs(dx) < 1) return { facing: from.facing ?? (from.flip ? 'left' : 'right'), flip: Boolean(from.flip) };
  return dx < 0 ? { facing: 'left', flip: true } : { facing: 'right', flip: false };
}

export function handAnchor(actor = {}) {
  const scale = finite(actor.scale, 1);
  const flip = Boolean(actor.flip ?? token(actor.facing) === 'left');
  const sign = flip ? -1 : 1;
  return {
    x: finite(actor.x, 640) + HAND_OFFSET.x * scale * sign,
    y: finite(actor.y, 560) + HAND_OFFSET.y * scale,
    localX: HAND_OFFSET.x * sign,
    localY: HAND_OFFSET.y,
    scale,
    flip,
  };
}

export function actorFitsDoorway(actor, doorway) {
  if (!actor || !doorway) return { ok: false, reason: 'missing-actor-or-door' };
  const width = actorWidth(actor);
  const height = actorHeight(actor);
  const doorW = finite(doorway.width ?? doorway.w, DEFAULT_DOOR_WIDTH);
  const doorH = finite(doorway.height ?? doorway.h, DEFAULT_DOOR_HEIGHT);
  const fits = width <= doorW + 1e-6 && height <= doorH + 1e-6;
  return {
    ok: fits,
    actorWidth: round3(width),
    actorHeight: round3(height),
    doorWidth: doorW,
    doorHeight: doorH,
    reason: fits ? null : (width > doorW ? 'too-wide' : 'too-tall'),
  };
}

function placementsOf(scene) {
  return Array.isArray(scene?.placements) ? scene.placements : (Array.isArray(scene?.actors) ? scene.actors : []);
}

function propsOf(scene) {
  return Array.isArray(scene?.props) ? scene.props : [];
}

function actorKey(actor) {
  return actor?.actorId ?? actor?.id;
}

function isLocked(entity) {
  return entity?.locked === true;
}

function isSeated(actor) {
  const pose = token(actor?.pose ?? actor?.stance ?? actor?.performance);
  return pose === 'seated' || pose === 'sit' || pose === 'sitting' || actor?.seated === true || Boolean(actor?.seatedOn);
}

function isHeldProp(prop) {
  return Boolean(prop?.ownerId || prop?.held || prop?.attachToHand);
}

function isTabletopProp(prop, geometry) {
  if (isHeldProp(prop)) return false;
  if (prop?.surfaceId || prop?.onSurface) return true;
  const klass = propClassOf(prop);
  if (klass === 'furniture') return false;
  if (klass === 'tabletop') return true;
  if (!geometry.tablesAndSurfaces.length) return false;
  return TABLETOP.has(token(prop.kind)) || /\b(plate|cup|mug|book)\b/.test(token(prop.label || prop.id));
}

function nearestSurface(prop, geometry) {
  const surfaces = geometry.tablesAndSurfaces;
  if (!surfaces.length) return null;
  if (prop.surfaceId) return surfaces.find(s => s.id === prop.surfaceId) ?? surfaces[0];
  let best = surfaces[0], bestD = Infinity;
  for (const surface of surfaces) {
    const d = Math.hypot(finite(prop.x, surface.x) - surface.x, finite(prop.y, surface.surfaceY) - surface.surfaceY);
    if (d < bestD) { bestD = d; best = surface; }
  }
  return best;
}

function nearestSeat(actor, geometry) {
  const seats = geometry.seating;
  if (!seats.length) return null;
  if (actor.seatedOn) return seats.find(s => s.id === actor.seatedOn || s.chairId === actor.seatedOn) ?? seats[0];
  let best = seats[0], bestD = Infinity;
  for (const seat of seats) {
    const d = Math.hypot(finite(actor.x, seat.x) - seat.x, finite(actor.y, seat.seatY) - seat.seatY);
    if (d < bestD) { bestD = d; best = seat; }
  }
  return best;
}

function addresseeOf(actor, scene) {
  const targetId = actor.addressing ?? actor.gazeTarget ?? actor.lookAt ?? actor.talkingTo;
  if (!targetId || targetId === 'audience' || targetId === 'camera') return null;
  const other = placementsOf(scene).find(p => actorKey(p) === targetId);
  if (other) return { id: actorKey(other), x: other.x, y: other.y, kind: 'actor' };
  const prop = propsOf(scene).find(p => p.id === targetId);
  if (prop) return { id: prop.id, x: prop.x, y: prop.y, kind: 'prop' };
  return null;
}

function interactionIntent(actor) {
  return token(actor?.interaction ?? actor?.intent ?? actor?.action);
}

function allowsOverlap(a, b, scene, options) {
  const flags = exaggerationFlags(scene, options);
  const intent = `${interactionIntent(a)} ${interactionIntent(b)} ${token(a.group)} ${token(b.group)}`;
  if (flags.hugOverlap && /\b(hug|embrace|kiss|crowd|grouped)\b/.test(intent)) return true;
  if (flags.crowdOverlap && (a.crowd || b.crowd || /\bcrowd\b/.test(intent))) return true;
  if (a.hugWith === actorKey(b) || b.hugWith === actorKey(a)) return true;
  return false;
}

function overlapRatio(a, b) {
  const A = actorBox(a), B = actorBox(b);
  const ix = Math.max(0, Math.min(A.right, B.right) - Math.max(A.left, B.left));
  const iy = Math.max(0, Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top));
  const area = ix * iy;
  if (area <= 0) return 0;
  return area / Math.min(A.width * A.height, B.width * B.height);
}

function finding(id, severity, message, evidence = {}) {
  return { id, ok: false, severity, message, evidence, reviewKind: evidence.reviewKind ?? 'deterministic-geometry' };
}

function applyPerspective(actor, geometry) {
  if (isLocked(actor) || actor.scaleLocked) return;
  actor.scale = perspectiveScale(actor.y, geometry);
}

function applyLayering(actor, geometry) {
  actor.zIndex = Math.round(finite(actor.y, 0));
  actor.z = actor.zIndex;
  actor.layer = layerForDepth(finite(actor.y, geometry.floorFarY), geometry);
}

function snapStandingActor(actor, geometry) {
  if (isLocked(actor) || isSeated(actor)) return;
  const snapped = snapToWalkable({ x: finite(actor.x, 640), y: finite(actor.y, 580) }, geometry);
  actor.x = round3(snapped.x);
  actor.y = round3(snapped.y);
  actor.groundContact = true;
  actor.anchor = 'feet';
}

function seatActorOnChair(actor, geometry) {
  if (isLocked(actor) || !isSeated(actor)) return;
  const seat = nearestSeat(actor, geometry);
  if (!seat) return;
  actor.x = round3(seat.x);
  actor.y = round3(seat.seatY);
  actor.seatedOn = seat.id;
  actor.facing = seat.facing;
  actor.flip = Boolean(seat.flip);
  actor.anchor = 'seat';
  actor.groundContact = true;
}

function attachHeldProp(prop, actor, scene, options) {
  if (!prop || !actor || isLocked(prop)) return;
  const bounds = boundsFor(prop, scene, options);
  const hand = handAnchor(actor);
  prop.ownerId = actorKey(actor);
  prop.held = true;
  prop.x = hand.localX;
  prop.y = hand.localY;
  const current = finite(prop.scale, bounds.min);
  prop.scale = round3(clamp(current, bounds.min, bounds.max));
  const ratio = propScaleRatio(prop, actor);
  if (ratio > bounds.ratioMax) {
    const native = propClassOf(prop) === 'handheld' ? 72 : 56;
    prop.scale = round3(clamp((bounds.ratioMax * actorHeight(actor)) / native, bounds.min, bounds.max));
  }
  prop.grip = 'hand';
  prop.surfaceId = undefined;
}

function snapPropToTable(prop, geometry, scene, options) {
  if (isLocked(prop)) return;
  const surface = nearestSurface(prop, geometry);
  if (!surface) return;
  const half = surface.width / 2;
  prop.x = round3(clamp(finite(prop.x, surface.x), surface.x - half + 8, surface.x + half - 8));
  prop.y = surface.surfaceY;
  prop.surfaceId = surface.id;
  prop.onSurface = true;
  const bounds = boundsFor(prop, scene, options);
  prop.scale = round3(clamp(finite(prop.scale, 0.5), bounds.min, bounds.max));
  delete prop.ownerId;
  prop.held = false;
}

function applyGaze(actor, scene) {
  if (isLocked(actor) || actor.facingLocked) return;
  const target = addresseeOf(actor, scene);
  if (!target) {
    if (!actor.gazeTarget) actor.gazeTarget = 'audience';
    if (!actor.facing) actor.facing = actor.flip ? 'left' : 'right';
    return;
  }
  const face = facingToward(actor, target);
  actor.facing = face.facing;
  actor.flip = face.flip;
  actor.gazeTarget = target.id;
}

function separateActors(scene, options) {
  const actors = placementsOf(scene);
  const flags = exaggerationFlags(scene, options);
  const minGap = flags.crowdOverlap ? PERSONAL_SPACE * 0.45 : PERSONAL_SPACE;
  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      const a = actors[i], b = actors[j];
      if (allowsOverlap(a, b, scene, options)) continue;
      const dx = finite(b.x) - finite(a.x);
      const overlap = overlapRatio(a, b);
      const gap = Math.abs(dx);
      if (overlap < 0.18 && gap >= minGap) continue;
      const push = Math.max(minGap - gap, overlap > 0 ? 24 : 0) / 2 + 4;
      const dir = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
      if (!isLocked(a) && !isSeated(a)) a.x = round3(clamp(finite(a.x) - dir * push, 70, STAGE_WIDTH - 70));
      if (!isLocked(b) && !isSeated(b)) b.x = round3(clamp(finite(b.x) + dir * push, 70, STAGE_WIDTH - 70));
    }
  }
}

function doorwayForActor(actor, geometry) {
  if (actor.doorwayId) return geometry.doorsAndEntrances.find(d => d.id === actor.doorwayId) ?? geometry.doorsAndEntrances[0];
  if (!geometry.doorsAndEntrances.length) return null;
  let best = geometry.doorsAndEntrances[0], bestD = Infinity;
  for (const door of geometry.doorsAndEntrances) {
    const d = Math.hypot(finite(actor.x) - door.x, finite(actor.y) - door.y);
    if (d < bestD) { bestD = d; best = door; }
  }
  return best;
}

function ensureDoorwayFit(actor, geometry) {
  if (isLocked(actor)) return;
  if (!(actor.entering || actor.exiting || actor.doorwayId || Array.isArray(actor.path))) return;
  const door = doorwayForActor(actor, geometry);
  if (!door) return;
  const fit = actorFitsDoorway(actor, door);
  if (!fit.ok && !actor.scaleLocked) {
    const scaleForWidth = door.width / ACTOR_WIDTH;
    const scaleForHeight = door.height / ACTOR_HEIGHT;
    actor.scale = round3(Math.min(finite(actor.scale, 1), scaleForWidth, scaleForHeight));
  }
  if (Array.isArray(actor.path) && actor.path.length) {
    const through = actor.path.some(pt => Math.abs(finite(pt.x) - door.x) <= door.width / 2 + 12);
    if (!through && !isLocked(actor)) {
      actor.path = [
        { at: finite(actor.path[0]?.at, 0), x: door.x, y: door.y, scale: actor.scale },
        ...actor.path,
      ];
    }
  }
}

export function solveSceneBlocking(sceneInput = {}, options = {}) {
  const scene = clone(isObj(sceneInput) ? sceneInput : {});
  const geometry = sceneGeometry(scene);
  scene.horizonY = geometry.horizonY;
  scene.scaleNear = geometry.scaleNear;
  scene.scaleFar = geometry.scaleFar;
  if (!Array.isArray(scene.placements) && Array.isArray(scene.actors)) scene.placements = scene.actors;
  if (!Array.isArray(scene.placements)) scene.placements = [];
  if (!Array.isArray(scene.props)) scene.props = [];

  for (const actor of scene.placements) {
    if (!actor || isLocked(actor)) {
      if (actor && isLocked(actor)) applyLayering(actor, geometry);
      continue;
    }
    if (isSeated(actor)) seatActorOnChair(actor, geometry);
    else snapStandingActor(actor, geometry);
    applyPerspective(actor, geometry);
    if (isSeated(actor)) seatActorOnChair(actor, geometry);
    ensureDoorwayFit(actor, geometry);
    applyLayering(actor, geometry);
  }

  separateActors(scene, options);

  for (const actor of scene.placements) {
    if (!actor || isLocked(actor)) continue;
    if (!isSeated(actor)) snapStandingActor(actor, geometry);
    applyPerspective(actor, geometry);
    applyLayering(actor, geometry);
    applyGaze(actor, scene);
  }

  const byId = new Map(scene.placements.map(actor => [actorKey(actor), actor]));
  for (const prop of scene.props) {
    if (!prop || isLocked(prop)) continue;
    if (isHeldProp(prop) || HANDHELD.has(token(prop.kind)) && prop.ownerId) {
      const owner = byId.get(prop.ownerId) ?? scene.placements[0];
      if (owner) attachHeldProp(prop, owner, scene, options);
      continue;
    }
    if (isTabletopProp(prop, geometry)) snapPropToTable(prop, geometry, scene, options);
  }

  scene.blocking = {
    solved: true,
    horizonY: geometry.horizonY,
    scaleNear: geometry.scaleNear,
    scaleFar: geometry.scaleFar,
  };
  return scene;
}

export function validateSpatialPlausibility(sceneInput = {}, options = {}) {
  const scene = isObj(sceneInput) ? sceneInput : {};
  const geometry = sceneGeometry(scene);
  const flags = exaggerationFlags(scene, options);
  const findings = [];
  const actors = placementsOf(scene);
  const props = propsOf(scene);
  const byId = new Map(actors.map(actor => [actorKey(actor), actor]));

  for (const actor of actors) {
    const id = actorKey(actor);
    if (!Number.isFinite(actor.x) || !Number.isFinite(actor.y)) {
      findings.push(finding(`spatial.transform.${id}`, 'error', `Actor "${id}" has an invalid transform`, { actorId: id }));
      continue;
    }
    if (!isSeated(actor) && !isWalkable({ x: actor.x, y: actor.y }, geometry) && !actor.entering && !actor.exiting) {
      findings.push(finding(`spatial.ground.${id}`, 'error', `Actor "${id}" feet are off the walkable floor`, {
        actorId: id, x: actor.x, y: actor.y,
      }));
    }
    if (isSeated(actor)) {
      const seat = nearestSeat(actor, geometry);
      if (seat && (Math.abs(actor.y - seat.seatY) > 1.5 || Math.abs(actor.x - seat.x) > 8)) {
        findings.push(finding(`spatial.seat.${id}`, 'error', `Seated actor "${id}" is not aligned to chair "${seat.id}"`, {
          actorId: id, seatId: seat.id, seatY: seat.seatY, y: actor.y,
        }));
      }
    }
    const expected = perspectiveScale(actor.y, geometry);
    if (!actor.scaleLocked && Number.isFinite(actor.scale) && Math.abs(actor.scale - expected) > 0.18 && !flags.allowed) {
      findings.push(finding(`spatial.perspective.${id}`, 'warning', `Actor "${id}" scale ${actor.scale} disagrees with depth scale ${expected}`, {
        actorId: id, scale: actor.scale, expected,
      }));
    }
    const target = addresseeOf(actor, scene);
    if (target) {
      const face = facingToward(actor, target);
      const facing = actor.facing ?? (actor.flip ? 'left' : 'right');
      if (facing !== face.facing) {
        findings.push(finding(`spatial.gaze.${id}`, 'error', `Actor "${id}" is not facing addressee "${target.id}"`, {
          actorId: id, gazeTarget: actor.gazeTarget ?? null, expectedFacing: face.facing, facing,
        }));
      }
      if (actor.gazeTarget && actor.gazeTarget !== target.id && actor.gazeTarget !== 'audience') {
        findings.push(finding(`spatial.gazeTarget.${id}`, 'warning', `Actor "${id}" gazeTarget "${actor.gazeTarget}" does not match addressee "${target.id}"`, {
          actorId: id, gazeTarget: actor.gazeTarget, addressee: target.id,
        }));
      }
    }
    if (actor.entering || actor.exiting || actor.doorwayId) {
      const door = doorwayForActor(actor, geometry);
      const fit = actorFitsDoorway(actor, door);
      if (!fit.ok) {
        findings.push(finding(`spatial.doorway.${id}`, 'error', `Actor "${id}" does not fit through doorway "${door?.id}"`, {
          actorId: id, doorwayId: door?.id, ...fit,
        }));
      }
    }
    const headTop = actorBox(actor).top;
    if (headTop < 8) {
      findings.push(finding(`spatial.headroom.${id}`, 'warning', `Actor "${id}" headroom is tight (headTop=${round3(headTop)})`, {
        actorId: id, headTop: round3(headTop),
      }));
    }
  }

  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      const a = actors[i], b = actors[j];
      if (allowsOverlap(a, b, scene, options)) continue;
      const ratio = overlapRatio(a, b);
      const gap = Math.abs(finite(a.x) - finite(b.x));
      const minGap = flags.crowdOverlap ? PERSONAL_SPACE * 0.4 : PERSONAL_SPACE * 0.7;
      if (ratio >= 0.22 || gap < minGap) {
        const [left, right] = [actorKey(a), actorKey(b)].sort();
        findings.push(finding(`spatial.overlap.${left}|${right}`, 'error', `Actors "${left}" and "${right}" violate personal space`, {
          actorIds: [left, right], ratio: round3(ratio), gap: round3(gap),
        }));
      }
    }
  }

  for (const prop of props) {
    const klass = propClassOf(prop);
    const bounds = boundsFor(prop, scene, options);
    const scale = finite(prop.scale, 1);
    if (isHeldProp(prop)) {
      const owner = byId.get(prop.ownerId);
      if (!owner) {
        findings.push(finding(`spatial.grip.${prop.id}`, 'error', `Held prop "${prop.id}" has no placed owner`, {
          propId: prop.id, ownerId: prop.ownerId ?? null,
        }));
        continue;
      }
      const ratio = propScaleRatio(prop, owner);
      if (scale > bounds.max + 1e-6 || ratio > bounds.ratioMax + 1e-6) {
        findings.push(finding(`spatial.propscale.${prop.id}`, 'error', `Held prop "${prop.id}" is oversized for a hand (scale=${scale}, ratio=${round3(ratio)})`, {
          propId: prop.id, actorId: actorKey(owner), scale, ratio: round3(ratio), max: bounds.max,
        }));
      }
      const local = Math.abs(finite(prop.x)) <= 240 && Math.abs(finite(prop.y)) <= 400;
      if (local) {
        const hand = handAnchor(owner);
        if (Math.abs(finite(prop.x) - hand.localX) > 28 || Math.abs(finite(prop.y) - hand.localY) > 36) {
          findings.push(finding(`spatial.attach.${prop.id}`, 'error', `Held prop "${prop.id}" is not attached to "${actorKey(owner)}" hand`, {
            propId: prop.id, actorId: actorKey(owner), x: prop.x, y: prop.y,
          }));
        }
      } else {
        const hand = handAnchor(owner);
        const dist = Math.hypot(finite(prop.x) - hand.x, finite(prop.y) - hand.y);
        if (dist > 48) {
          findings.push(finding(`spatial.attach.${prop.id}`, 'error', `Held prop "${prop.id}" floats away from "${actorKey(owner)}" hand`, {
            propId: prop.id, actorId: actorKey(owner), dist: round3(dist),
          }));
        }
      }
      const reach = Math.hypot(finite(owner.x) - (local ? owner.x : prop.x), 0);
      if (!local && reach > REACH_RADIUS * finite(owner.scale, 1) + 40) {
        findings.push(finding(`spatial.reach.${prop.id}`, 'error', `Actor "${actorKey(owner)}" cannot reach prop "${prop.id}"`, {
          propId: prop.id, actorId: actorKey(owner),
        }));
      }
    } else if (isTabletopProp(prop, geometry) || klass === 'tabletop') {
      const surface = nearestSurface(prop, geometry);
      if (surface) {
        const gap = finite(prop.y) - surface.surfaceY;
        if (Math.abs(gap) > SURFACE_GAP_EPS) {
          findings.push(finding(`spatial.surface.${prop.id}`, 'error', `Tabletop prop "${prop.id}" is not resting on "${surface.id}" (gap=${round3(gap)})`, {
            propId: prop.id, surfaceId: surface.id, y: prop.y, surfaceY: surface.surfaceY, gap: round3(gap),
          }));
        }
        if (finite(prop.y) > surface.surfaceY + SURFACE_GAP_EPS) {
          findings.push(finding(`spatial.penetrate.${prop.id}`, 'error', `Tabletop prop "${prop.id}" penetrates surface "${surface.id}"`, {
            propId: prop.id, surfaceId: surface.id,
          }));
        }
      } else if (Number.isFinite(prop.y) && prop.y < geometry.floorFarY - 20) {
        findings.push(finding(`spatial.float.${prop.id}`, 'error', `Prop "${prop.id}" is floating with no support surface`, {
          propId: prop.id, y: prop.y,
        }));
      }
    }
    if (!flags.oversizedProps && scale > bounds.max + 0.2 && klass === 'handheld') {
      findings.push(finding(`spatial.handfit.${prop.id}`, 'error', `Prop "${prop.id}" is too large to be handheld`, {
        propId: prop.id, scale, max: bounds.max,
      }));
    }
  }

  const visionFindings = Array.isArray(options.visionFindings) ? options.visionFindings : [];
  for (const item of visionFindings) {
    if (!item) continue;
    findings.push({
      id: item.id ?? `spatial.vision.${item.actorId ?? item.propId ?? findings.length}`,
      ok: false,
      severity: item.severity ?? 'warning',
      message: item.message ?? 'Vision inspection flagged a spatial issue',
      evidence: {
        actorId: item.actorId ?? item.evidence?.actorId ?? null,
        propId: item.propId ?? item.evidence?.propId ?? null,
        ...(item.evidence ?? {}),
        reviewKind: 'vision-inspect',
      },
      reviewKind: 'vision-inspect',
      op: item.op ?? item.operation ?? null,
    });
  }

  const errors = findings.filter(f => f.severity === 'error');
  const warnings = findings.filter(f => f.severity === 'warning');
  const score = clamp(100 - errors.length * 12 - warnings.length * 4, 0, 100);
  return {
    ok: errors.length === 0,
    score,
    findings,
    issues: findings,
    stats: { findings: findings.length, errors: errors.length, warnings: warnings.length, actors: actors.length, props: props.length },
    cartoonExaggeration: flags.allowed,
  };
}

function entityByIds(scene, op) {
  const actor = op.actorId ? placementsOf(scene).find(a => actorKey(a) === op.actorId) : null;
  const prop = op.propId ? propsOf(scene).find(p => p.id === op.propId) : null;
  return { actor, prop };
}

export function applyBlockingOperation(sceneInput, operation = {}, options = {}) {
  const scene = clone(isObj(sceneInput) ? sceneInput : {});
  const geometry = sceneGeometry(scene);
  const op = typeof operation === 'string' ? { type: operation } : { ...operation };
  const type = token(op.type ?? op.op);
  if (!REPAIR_OPS.has(type)) return { scene, applied: false, reason: 'unknown-operation' };
  const { actor, prop } = entityByIds(scene, op);
  if ((actor && isLocked(actor)) || (prop && isLocked(prop))) {
    return { scene, applied: false, reason: 'locked', skipped: true };
  }

  if (type === 'resize_prop') {
    if (!prop || isLocked(prop)) return { scene, applied: false, reason: prop ? 'locked' : 'missing-prop' };
    const bounds = boundsFor(prop, scene, options);
    const next = Number.isFinite(op.scale) ? op.scale : bounds.max;
    prop.scale = round3(clamp(next, bounds.min, bounds.max));
    return { scene, applied: true, type };
  }
  if (type === 'snap_to_surface') {
    if (!prop || isLocked(prop)) return { scene, applied: false, reason: prop ? 'locked' : 'missing-prop' };
    snapPropToTable(prop, geometry, scene, options);
    return { scene, applied: true, type };
  }
  if (type === 'attach_to_hand') {
    if (!prop || isLocked(prop)) return { scene, applied: false, reason: prop ? 'locked' : 'missing-prop' };
    const owner = placementsOf(scene).find(a => actorKey(a) === (op.actorId ?? prop.ownerId)) ?? placementsOf(scene)[0];
    if (!owner) return { scene, applied: false, reason: 'missing-actor' };
    if (isLocked(prop)) return { scene, applied: false, reason: 'locked' };
    attachHeldProp(prop, owner, scene, options);
    return { scene, applied: true, type };
  }
  if (type === 'seat_actor') {
    if (!actor || isLocked(actor)) return { scene, applied: false, reason: actor ? 'locked' : 'missing-actor' };
    actor.pose = 'seated';
    actor.seated = true;
    if (op.seatId) actor.seatedOn = op.seatId;
    seatActorOnChair(actor, geometry);
    applyPerspective(actor, geometry);
    applyLayering(actor, geometry);
    return { scene, applied: true, type };
  }
  if (type === 'adjust_facing') {
    if (!actor || isLocked(actor)) return { scene, applied: false, reason: actor ? 'locked' : 'missing-actor' };
    if (op.facing) {
      actor.facing = op.facing;
      actor.flip = token(op.facing) === 'left';
      actor.facingLocked = op.facingLocked !== false;
    } else {
      applyGaze(actor, scene);
    }
    if (op.gazeTarget) actor.gazeTarget = op.gazeTarget;
    return { scene, applied: true, type };
  }
  if (type === 'separate_overlap') {
    if (!actor || isLocked(actor)) return { scene, applied: false, reason: actor ? 'locked' : 'missing-actor' };
    const other = placementsOf(scene).find(a => actorKey(a) === op.otherActorId);
    const dir = other ? Math.sign(finite(actor.x) - finite(other.x)) || 1 : 1;
    actor.x = round3(clamp(finite(actor.x) + dir * finite(op.distance, 48), 70, STAGE_WIDTH - 70));
    const snapped = snapToWalkable({ x: actor.x, y: actor.y }, geometry);
    actor.x = round3(snapped.x);
    actor.y = round3(snapped.y);
    return { scene, applied: true, type };
  }
  return { scene, applied: false, reason: 'unhandled' };
}

function operationsFromFindings(scene, findings) {
  const ops = [];
  for (const item of findings ?? []) {
    if (item.op && REPAIR_OPS.has(token(item.op.type ?? item.op))) {
      ops.push(typeof item.op === 'string' ? { type: item.op, actorId: item.evidence?.actorId, propId: item.evidence?.propId } : item.op);
      continue;
    }
    const id = String(item.id ?? '');
    const actorId = item.evidence?.actorId ?? item.actorId;
    const propId = item.evidence?.propId ?? item.propId;
    if (id.startsWith('spatial.propscale.') || id.startsWith('spatial.handfit.')) ops.push({ type: 'resize_prop', propId });
    else if (id.startsWith('spatial.surface.') || id.startsWith('spatial.float.') || id.startsWith('spatial.penetrate.')) ops.push({ type: 'snap_to_surface', propId });
    else if (id.startsWith('spatial.attach.') || id.startsWith('spatial.grip.') || id.startsWith('spatial.reach.')) ops.push({ type: 'attach_to_hand', propId, actorId });
    else if (id.startsWith('spatial.seat.')) ops.push({ type: 'seat_actor', actorId });
    else if (id.startsWith('spatial.gaze.') || id.startsWith('spatial.gazeTarget.')) ops.push({ type: 'adjust_facing', actorId });
    else if (id.startsWith('spatial.overlap.')) {
      const ids = item.evidence?.actorIds ?? [];
      ops.push({ type: 'separate_overlap', actorId: ids[1] ?? actorId, otherActorId: ids[0] });
    } else if (id.startsWith('spatial.ground.') || id.startsWith('spatial.doorway.')) {
      ops.push({ type: 'separate_overlap', actorId, distance: 0 });
    }
  }
  return ops;
}

async function maybeAwait(value) {
  return value && typeof value.then === 'function' ? await value : value;
}

export async function runBlockingRepairLoop(sceneInput = {}, options = {}) {
  const maxPasses = Math.max(1, Math.min(4, Number(options.maxPasses) || 3));
  const renderComposite = typeof options.renderComposite === 'function' ? options.renderComposite : null;
  const inspect = typeof options.inspect === 'function' ? options.inspect : null;
  let current = solveSceneBlocking(sceneInput, options);
  let report = validateSpatialPlausibility(current, options);
  const passes = [];
  let rolledBack = false;

  for (let pass = 1; pass <= maxPasses; pass++) {
    const composite = renderComposite ? await maybeAwait(renderComposite(current, { pass })) : { scene: current, pass };
    let vision = { findings: [], operations: [] };
    if (inspect) {
      const inspected = await maybeAwait(inspect(composite, current, { pass, report }));
      if (Array.isArray(inspected)) vision = { findings: inspected, operations: [] };
      else if (isObj(inspected)) {
        vision = {
          findings: Array.isArray(inspected.findings) ? inspected.findings : [],
          operations: Array.isArray(inspected.operations) ? inspected.operations : [],
        };
      }
    }
    report = validateSpatialPlausibility(current, { ...options, visionFindings: vision.findings });
    const proposed = [
      ...vision.operations,
      ...operationsFromFindings(current, [...report.findings, ...vision.findings]),
    ];
    if (!proposed.length && report.ok) {
      passes.push({ pass, repairs: [], score: report.score, rolledBack: false });
      break;
    }

    const previous = clone(current);
    const previousScore = report.score;
    const repairs = [];
    let next = clone(current);
    for (const op of proposed) {
      const result = applyBlockingOperation(next, op, options);
      next = result.scene;
      repairs.push({ ...op, applied: result.applied, reason: result.reason ?? null, skipped: Boolean(result.skipped) });
    }
    const restoreLocked = (target) => {
      for (const actor of placementsOf(previous)) {
        if (!isLocked(actor)) continue;
        const live = placementsOf(target).find(a => actorKey(a) === actorKey(actor));
        if (live) Object.assign(live, clone(actor));
      }
      for (const prop of propsOf(previous)) {
        if (!isLocked(prop)) continue;
        const live = propsOf(target).find(p => p.id === prop.id);
        if (live) Object.assign(live, clone(prop));
      }
    };
    restoreLocked(next);
    // Score the bounded repair before a full re-solve so a worsening edit can roll back.
    let nextReport = validateSpatialPlausibility(next, options);
    if (nextReport.score < previousScore) {
      current = previous;
      report = validateSpatialPlausibility(current, options);
      rolledBack = true;
      passes.push({ pass, repairs, score: previousScore, nextScore: nextReport.score, rolledBack: true });
      break;
    }
    const resolved = solveSceneBlocking(next, options);
    restoreLocked(resolved);
    const resolvedReport = validateSpatialPlausibility(resolved, options);
    if (resolvedReport.score < nextReport.score) {
      current = next;
      report = nextReport;
    } else {
      current = resolved;
      report = resolvedReport;
    }
    passes.push({ pass, repairs, score: report.score, rolledBack: false });
    if (report.ok) break;
  }

  return {
    scene: current,
    report,
    passes,
    rolledBack,
    score: report.score,
    ok: report.ok,
  };
}

export function gazeFacingCoherence(placements = [], options = {}) {
  const list = Array.isArray(placements) ? placements.map(p => ({ ...p })) : [];
  for (const actor of list) {
    if (isLocked(actor)) continue;
    const targetId = actor.addressing ?? actor.gazeTarget ?? options.defaultGaze;
    const target = list.find(other => actorKey(other) === targetId)
      ?? (options.lookAtCenter ? { x: STAGE_WIDTH / 2, y: actor.y } : null)
      ?? list.find(other => actorKey(other) !== actorKey(actor));
    if (!target) {
      actor.facing = actor.facing ?? (actor.flip ? 'left' : 'right');
      actor.gazeTarget = actor.gazeTarget ?? 'audience';
      continue;
    }
    const face = facingToward(actor, target);
    actor.facing = face.facing;
    actor.flip = face.flip;
    actor.gazeTarget = actorKey(target) ?? targetId ?? 'audience';
  }
  return list;
}
