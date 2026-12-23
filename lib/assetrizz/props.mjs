// AssetRizz prop, furniture and hand-accessory placement.
// Pure and browser-safe. Stage transforms match public/core/tv-stage.mjs and
// public/core/rig-animation.mjs. Hand sockets follow AssetRizz rig convention:
// left_hand_prop / right_hand_prop sit on the animated wrists; gallery
// accessories are drawn centred on that socket (see public/core/rig.mjs).

export const STAGE = Object.freeze({ width: 1280, height: 720 });
export const HAND_SLOTS = Object.freeze({
  left: 'left_hand_prop',
  right: 'right_hand_prop',
});
export const HOLD_STATES = Object.freeze([
  'world_space',
  'attached_right_hand',
  'attached_left_hand',
  'released',
  'transferred_between_characters',
]);

// Verified gallery/data/catalog.json at 7450b582938bf871902fa9e8e73acd597b3296a7:
// 88 right_hand_prop, 76 left_hand_prop. Accessories have w/h/path/slot, no pivot.
export const HAND_PROP_COUNTS = Object.freeze({ right: 88, left: 76 });

const ICON_HERO_MAX = 96;
const HERO_MIN = 140;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const CATEGORY_FORMAT = Object.freeze({
  props: { role: 'hero', pivot: { x: 0.5, y: 1 }, grounded: true },
  furniture: { role: 'hero', pivot: { x: 0.5, y: 1 }, grounded: true },
  vehicles: { role: 'hero', pivot: { x: 0.5, y: 1 }, grounded: true },
  buildings: { role: 'establishing', pivot: { x: 0.5, y: 1 }, grounded: true },
  foliage: { role: 'dressing', pivot: { x: 0.5, y: 1 }, grounded: true },
  decals: { role: 'surface', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  ui: { role: 'display', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  vfx: { role: 'effect', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  creatures: { role: 'dressing', pivot: { x: 0.5, y: 1 }, grounded: true },
  portraits: { role: 'graphic', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  icons: { role: 'icon', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  weapons: { role: 'hero', pivot: { x: 0.5, y: 1 }, grounded: true },
  terrain: { role: 'environment', pivot: { x: 0.5, y: 1 }, grounded: true },
  characters: { role: 'sprite', pivot: { x: 0.5, y: 1 }, grounded: true },
  enemies: { role: 'sprite', pivot: { x: 0.5, y: 1 }, grounded: true },
  markers: { role: 'icon', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  tiles: { role: 'tile', pivot: { x: 0.5, y: 0.5 }, grounded: false },
  backgrounds: { role: 'plate', pivot: { x: 0.5, y: 0.5 }, grounded: false },
});

export function categoryFormat(category) {
  return CATEGORY_FORMAT[category] ?? { role: 'hero', pivot: { x: 0.5, y: 1 }, grounded: true };
}

export function resolvePivot(entry, override = null) {
  if (override && Number.isFinite(override.x) && Number.isFinite(override.y)) {
    return { x: override.x, y: override.y, source: 'override' };
  }
  if (entry?.pivot && Number.isFinite(entry.pivot.x) && Number.isFinite(entry.pivot.y)) {
    return { x: entry.pivot.x, y: entry.pivot.y, source: 'manifest' };
  }
  const fallback = categoryFormat(entry?.category).pivot;
  return { ...fallback, source: 'category-default' };
}

// AssetRizz ingest already slices sheets into per-cell PNGs. frame_info still
// records the source grid. Only slice when the loaded image is the unsliced
// sheet (substantially larger than the manifest cell size).
export function interpretFrameInfo(entry, imageSize = null) {
  const info = entry?.frame_info ?? { kind: 'single', cell_index: 0, grid: [1, 1] };
  const grid = Array.isArray(info.grid) ? info.grid : [1, 1];
  const cols = Math.max(1, grid[0] | 0);
  const rows = Math.max(1, grid[1] | 0);
  const declaredW = entry?.width || imageSize?.width || 0;
  const declaredH = entry?.height || imageSize?.height || 0;
  const imgW = imageSize?.width ?? declaredW;
  const imgH = imageSize?.height ?? declaredH;
  const unsliced = (cols > 1 || rows > 1) && declaredW > 0 && declaredH > 0
    && (imgW >= declaredW * cols * 0.85 || imgH >= declaredH * rows * 0.85)
    && (imgW > declaredW * 1.4 || imgH > declaredH * 1.4);
  if (!unsliced) {
    return {
      sliced: false,
      sheet: cols > 1 || rows > 1,
      kind: info.kind ?? 'single',
      cellIndex: info.cell_index ?? 0,
      grid: [cols, rows],
      sx: 0, sy: 0, sWidth: imgW, sHeight: imgH,
      reason: cols > 1 || rows > 1
        ? 'Manifest cell is already sliced; draw the PNG as one object.'
        : 'Single frame.',
    };
  }
  const cellW = imgW / cols;
  const cellH = imgH / rows;
  const index = clamp(info.cell_index ?? 0, 0, cols * rows - 1);
  const col = index % cols;
  const row = Math.floor(index / cols);
  return {
    sliced: true,
    sheet: true,
    kind: info.kind ?? 'sheet',
    cellIndex: index,
    grid: [cols, rows],
    sx: col * cellW,
    sy: row * cellH,
    sWidth: cellW,
    sHeight: cellH,
    reason: 'Loaded image matches an unsliced sheet; drawing one cell.',
  };
}

export function alphaBoundingBox(imageData, threshold = 16) {
  const { data, width, height } = imageData ?? {};
  if (!data || !width || !height) return null;
  let minX = width, minY = height, maxX = -1, maxY = -1, opaque = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > threshold) {
        opaque++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { empty: true, x: 0, y: 0, w: 0, h: 0, opaque: 0 };
  return { empty: false, x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, opaque, maxX, maxY };
}

export function guardHeroScale(entry, requestedScale = 1, displayHint = null) {
  const format = categoryFormat(entry?.category);
  const src = Math.max(entry?.width || 0, entry?.height || 0, displayHint || 0);
  const scale = Number.isFinite(requestedScale) ? requestedScale : 1;
  const drawn = src * scale;
  if (format.role === 'icon' || format.role === 'display') {
    if (drawn > ICON_HERO_MAX) {
      const capped = ICON_HERO_MAX / Math.max(1, src);
      return {
        scale: Math.min(scale, capped),
        clamped: true,
        reason: 'tiny-icon-hero-guard',
        diagnostic: `Refusing to enlarge ${entry?.category} ${entry?.slug ?? ''} to hero size (${drawn.toFixed(1)}px).`,
      };
    }
  }
  if ((format.role === 'hero' || format.role === 'establishing') && drawn > 0 && drawn < 24) {
    return { scale, clamped: false, reason: 'hero-too-small', diagnostic: 'Hero artwork is unusually small at this scale.' };
  }
  return { scale, clamped: false, reason: null, diagnostic: null };
}

export function itemToWorld(item, x, y) {
  const a = ((item.rotation ?? 0) * Math.PI) / 180;
  if (item.flip) x = -x;
  const s = item.scale ?? 1;
  return {
    x: item.x + s * (x * Math.cos(a) - y * Math.sin(a)),
    y: item.y + s * (x * Math.sin(a) + y * Math.cos(a)),
  };
}

export function planPropDraw(entry, placement = {}, imageSize = null) {
  const format = categoryFormat(entry?.category);
  const pivot = resolvePivot(entry, placement.pivot);
  const frame = interpretFrameInfo(entry, imageSize);
  const guarded = guardHeroScale(entry, placement.scale ?? 1);
  const width = frame.sWidth || entry?.width || imageSize?.width || 0;
  const height = frame.sHeight || entry?.height || imageSize?.height || 0;
  return {
    id: placement.id ?? entry?.slug,
    entry,
    format,
    pivot,
    frame,
    x: placement.x ?? 640,
    y: placement.y ?? 560,
    z: placement.z ?? placement.y ?? 560,
    scale: guarded.scale,
    rotation: placement.rotation ?? 0,
    flip: !!placement.flip,
    opacity: placement.opacity ?? 1,
    start: placement.start ?? 0,
    end: placement.end ?? Infinity,
    path: placement.path ?? null,
    shadow: placement.shadow ?? format.grounded,
    width,
    height,
    diagnostics: [guarded.diagnostic, frame.sliced ? frame.reason : null].filter(Boolean),
    heroGuard: guarded,
  };
}

export function visibleAt(plan, t) {
  if (!plan) return false;
  if (t < (plan.start ?? 0) || t >= (plan.end ?? Infinity)) return false;
  return true;
}

export function poseAt(plan, t) {
  if (!visibleAt(plan, t)) return null;
  if (!plan.path?.length) return plan;
  let { x, y, scale = plan.scale, start: at = plan.start ?? 0 } = plan;
  for (const key of plan.path) {
    if (t < key.at) {
      const u = (t - at) / Math.max(1e-6, key.at - at);
      return {
        ...plan,
        x: x + (key.x - x) * u,
        y: y + (key.y - y) * u,
        scale: scale + ((key.scale ?? scale) - scale) * u,
      };
    }
    ({ x, y, at, scale = scale } = key);
  }
  return { ...plan, x, y, scale };
}

export function contactShadowEllipse(plan, bbox = null) {
  const scale = plan.scale ?? 1;
  const w = (bbox?.w ?? plan.width ?? 80) * scale;
  return {
    x: plan.x,
    y: plan.y,
    rx: Math.max(10, w * 0.38),
    ry: Math.max(4, w * 0.08),
  };
}

export function composeObjects(parts = [], origin = { x: 640, y: 560 }) {
  return {
    kind: 'composite',
    x: origin.x,
    y: origin.y,
    parts: parts.map((part, i) => ({
      ...part,
      localX: part.localX ?? 0,
      localY: part.localY ?? 0,
      z: part.z ?? i,
    })),
  };
}

// ---- hand props -------------------------------------------------------------

export function accessorySlot(accessory) {
  return accessory?.slot ?? null;
}

export function isHandAccessory(accessory) {
  return accessory?.slot === HAND_SLOTS.left || accessory?.slot === HAND_SLOTS.right;
}

export function handSideForSlot(slot) {
  if (slot === HAND_SLOTS.left) return 'left';
  if (slot === HAND_SLOTS.right) return 'right';
  return null;
}

// Convert a rig-space wrist into stage world using the same chain as
// rigToWorld: item transform after geometry placement inside the actor.
export function socketWorldFromRig(actorItem, geometry, rigW, rigH, wrist) {
  if (!actorItem || !geometry || !wrist) return null;
  const gs = geometry.scale;
  const lx = geometry.x - (rigW * gs) / 2 + wrist[0] * gs;
  const ly = geometry.y - rigH * gs + wrist[1] * gs;
  return itemToWorld(actorItem, lx, ly);
}

export function attachHandProp({
  accessory, actor, side, geometry, wrists, rigW = 887, rigH = 1774, scale = 1,
} = {}) {
  const requestedSide = side === 'left' || side === 'right' ? side : handSideForSlot(accessory?.slot) ?? 'right';
  const slot = HAND_SLOTS[requestedSide];
  const resolvedSide = requestedSide;
  if (accessory?.slot && accessory.slot !== slot) {
    return { ok: false, reason: 'socket-mismatch', diagnostic: `${accessory.id} is ${accessory.slot}, not ${slot}` };
  }
  const wrist = wrists?.[resolvedSide] ?? actor?.wrists?.[resolvedSide];
  if (!wrist) return { ok: false, reason: 'missing-wrist', diagnostic: `No ${resolvedSide} wrist socket on the actor.` };
  const world = geometry
    ? socketWorldFromRig(actor, geometry, rigW, rigH, wrist)
    : { x: (actor?.x ?? 0) + wrist[0], y: (actor?.y ?? 0) + wrist[1] };
  const accScale = (accessory?.scale ?? 1) * (actor?.scale ?? 1) * scale;
  return {
    ok: true,
    state: resolvedSide === 'left' ? 'attached_left_hand' : 'attached_right_hand',
    side: resolvedSide,
    slot,
    x: world.x,
    y: world.y,
    scale: accScale,
    rotation: actor?.rotation ?? 0,
    flip: !!actor?.flip !== (resolvedSide === 'left'),
    accessory,
    grip: 'socket-center',
  };
}

export function transitionHold(current, nextState, target = {}) {
  if (!HOLD_STATES.includes(nextState)) {
    return { ok: false, reason: 'unknown-hold-state', state: current?.state ?? 'world_space' };
  }
  const from = current?.state ?? 'world_space';
  const allowed = {
    world_space: ['attached_right_hand', 'attached_left_hand', 'world_space'],
    attached_right_hand: ['released', 'transferred_between_characters', 'world_space', 'attached_left_hand'],
    attached_left_hand: ['released', 'transferred_between_characters', 'world_space', 'attached_right_hand'],
    released: ['world_space', 'attached_right_hand', 'attached_left_hand'],
    transferred_between_characters: ['attached_right_hand', 'attached_left_hand', 'released', 'world_space'],
  };
  if (!allowed[from].includes(nextState)) {
    return { ok: false, reason: 'illegal-transition', from, to: nextState };
  }
  const next = {
    ...current,
    state: nextState,
    from,
    x: target.x ?? current?.x,
    y: target.y ?? current?.y,
    ownerId: target.ownerId ?? (nextState.startsWith('attached') ? current?.ownerId : null),
    side: nextState === 'attached_left_hand' ? 'left' : nextState === 'attached_right_hand' ? 'right' : current?.side,
  };
  if (nextState === 'released' || nextState === 'world_space') {
    next.ownerId = null;
    next.side = null;
  }
  return { ok: true, ...next };
}

export function sampleHoldPath(keys, t) {
  if (!keys?.length) return null;
  if (t <= keys[0].at) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].at) {
      const a = keys[i - 1], b = keys[i];
      const u = (t - a.at) / Math.max(1e-6, b.at - a.at);
      return {
        at: t,
        state: u < 1 ? a.state : b.state,
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        ownerId: u < 0.5 ? a.ownerId : b.ownerId,
      };
    }
  }
  return keys.at(-1);
}

export function indexHandAccessories(catalog) {
  const accessories = catalog?.accessories ?? [];
  const left = accessories.filter(item => item.slot === HAND_SLOTS.left);
  const right = accessories.filter(item => item.slot === HAND_SLOTS.right);
  return {
    left,
    right,
    leftCount: left.length,
    rightCount: right.length,
    countsMatchSnapshot: left.length === HAND_PROP_COUNTS.left && right.length === HAND_PROP_COUNTS.right,
  };
}
