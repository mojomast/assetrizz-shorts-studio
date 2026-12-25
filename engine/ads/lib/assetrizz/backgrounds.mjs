// AssetRizz scene-background catalog and composition planner.
// Pure and browser-safe: no filesystem, no Node APIs. Callers supply manifest
// records from assets/manifest.jsonl (pinned AssetRizz snapshot). Stage space
// matches public/core/tv-stage.mjs: 1280×720, camera centred on (x, y).

export const STAGE = Object.freeze({ width: 1280, height: 720 });
export const ASSETRIZZ_COMMIT = 'c003e669d2322719620bd8e6c7e1aa1258bf4904';
export const ASSETRIZZ_REPO = 'https://github.com/mojomast/assetrizz';

export const FIT_MODES = Object.freeze(['cover', 'contain', 'crop']);
export const LIGHTING_MODES = Object.freeze(['day', 'dusk', 'night']);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

// Subject-level art direction for the 30 complete scene plates. Counts were
// verified against assets/manifest.jsonl at ASSETRIZZ_COMMIT: 230 scene
// backgrounds (30 subjects × available style packs). Visual notes for
// tavern_interior and sci_fi_corridor come from inspecting the cozy_cartoon
// 1280×720 plates: both have baked-in furniture and are not empty floors.
const SUBJECTS = Object.freeze({
  balloon_harbor: outdoor('adventure', 'day', 'harbor', 'Warm daylight over water and docks.', 0.62),
  bamboo_grove: outdoor('fantasy', 'day', 'grove', 'Filtered daylight through bamboo.', 0.64),
  castle_hall: indoor('fantasy', 'day', 'hall', 'High windows, cool stone bounce.', 0.58, true),
  cave_interior: indoor('adventure', 'night', 'cave', 'Low ambient with local practicals.', 0.60, true),
  clockwork_foundry: indoor('steampunk', 'dusk', 'foundry', 'Warm furnace key, cool fill.', 0.58, true),
  cozy_cottage: outdoor('cozy', 'day', 'cottage', 'Inspected cozy_cartoon plate is an exterior cottage with garden, path and sky, not an interior room.', 0.62, { plateView: 'exterior' }),
  desert_dunes: outdoor('adventure', 'day', 'desert', 'Hard sun, long shadows.', 0.66),
  desert_observatory: indoor('scifi', 'night', 'observatory', 'Dome interior, starlight spill.', 0.58, true),
  dungeon_hall: indoor('fantasy', 'night', 'dungeon', 'Torch practicals, deep shade.', 0.60, true),
  forest_clearing: outdoor('nature', 'day', 'forest', 'Dappled canopy light.', 0.64),
  glacier_cave: indoor('adventure', 'day', 'ice-cave', 'Cool bounce from ice walls.', 0.60, true),
  lantern_festival_street: outdoor('festival', 'night', 'street', 'Lantern practicals, night sky.', 0.62),
  lichen_canyon: outdoor('nature', 'day', 'canyon', 'Open sky, rock bounce.', 0.66),
  misty_swamp: outdoor('mystery', 'dusk', 'swamp', 'Low contrast fog.', 0.64),
  mountain_valley: outdoor('nature', 'day', 'valley', 'High sun, distant haze.', 0.62),
  night_camp: outdoor('adventure', 'night', 'camp', 'Campfire key, cool night fill.', 0.64),
  ocean_coast: outdoor('nature', 'day', 'coast', 'Bright sky, water bounce.', 0.62),
  orchard_at_dusk: outdoor('cozy', 'dusk', 'orchard', 'Golden-hour rim light.', 0.64),
  rooftop_garden: outdoor('urban', 'day', 'rooftop', 'Open sky, city bounce.', 0.60),
  salt_mine: indoor('adventure', 'dusk', 'mine', 'Lamp practicals in a dark shaft.', 0.60, true),
  sci_fi_corridor: indoor('scifi', 'day', 'observation-lounge',
    'Inspected cozy_cartoon plate is an observation lounge, not an empty hallway: sofa left, plants, shelves right, bright window centre.',
    0.58, true, {
      foregroundOcclusionRegions: [
        { id: 'sofa-left', x: 40, y: 430, w: 340, h: 250, reason: 'baked-in sofa and planter' },
        { id: 'shelves-right', x: 980, y: 360, w: 280, h: 320, reason: 'baked-in shelving and pots' },
        { id: 'window-sill', x: 430, y: 430, w: 430, h: 90, reason: 'window ledge and flowers' },
      ],
      safeStagingBounds: {
        floorY: [500, 690],
        polygon: [[360, 510], [920, 510], [980, 690], [300, 690]],
        actorMarks: [{ id: 'center', x: 640, y: 620 }, { id: 'left-of-window', x: 470, y: 640 }, { id: 'right-of-window', x: 820, y: 640 }],
      },
    }),
  snowy_peaks: outdoor('nature', 'day', 'mountains', 'High-key snow bounce.', 0.62),
  star_field: outdoor('scifi', 'night', 'space', 'Starfield, no ground plane.', 0.50),
  sunken_colonnade: outdoor('fantasy', 'day', 'ruins', 'Underwater or ruin daylight.', 0.62),
  tavern_interior: indoor('cozy', 'dusk', 'tavern',
    'Inspected cozy_cartoon plate: white rounded border, baked bar, stools, fireplace chair, foreground table bottom-left and armchair bottom-right.',
    0.56, true, {
      borderInset: { top: 16, right: 18, bottom: 16, left: 18 },
      foregroundOcclusionRegions: [
        { id: 'foreground-table', x: 0, y: 500, w: 340, h: 220, reason: 'baked-in round table and chairs' },
        { id: 'foreground-armchair', x: 980, y: 500, w: 300, h: 220, reason: 'baked-in armchair' },
        { id: 'bar-counter', x: 300, y: 340, w: 520, h: 200, reason: 'baked-in bar and stools' },
        { id: 'window-bench', x: 40, y: 300, w: 260, h: 220, reason: 'baked-in window bench' },
        { id: 'hearth-chair', x: 900, y: 360, w: 220, h: 180, reason: 'baked-in hearth seating' },
      ],
      safeStagingBounds: {
        floorY: [520, 690],
        polygon: [[380, 530], [900, 530], [940, 690], [340, 690]],
        actorMarks: [{ id: 'rug-left', x: 500, y: 620 }, { id: 'rug-center', x: 640, y: 640 }, { id: 'rug-right', x: 780, y: 620 }],
      },
    }),
  tea_house: indoor('cozy', 'day', 'tea-house', 'Soft interior daylight.', 0.58, true),
  tide_pool: outdoor('nature', 'day', 'shore', 'Bright coastal daylight.', 0.64),
  village_street: outdoor('town', 'day', 'street', 'Open street daylight.', 0.62),
  volcanic_plain: outdoor('adventure', 'dusk', 'volcanic', 'Warm lava bounce, dark sky.', 0.66),
  winter_market: outdoor('festival', 'day', 'market', 'Cool daylight, stall shade.', 0.62),
});

function indoor(genre, timeOfDay, environmentType, lighting, horizon, bakedFurniture = false, extra = {}) {
  return Object.freeze({
    indoor: true, outdoor: false, genre, timeOfDay, environmentType, lighting, horizon, bakedFurniture, ...extra,
  });
}
function outdoor(genre, timeOfDay, environmentType, lighting, horizon, extra = {}) {
  return Object.freeze({
    indoor: false, outdoor: true, genre, timeOfDay, environmentType, lighting, horizon, bakedFurniture: false, ...extra,
  });
}

export const SCENE_SUBJECTS = Object.freeze(Object.keys(SUBJECTS));

export function sceneSetting(subject) {
  return SUBJECTS[subject] ? { subject, ...SUBJECTS[subject] } : null;
}

export function parseManifestJsonl(text) {
  const entries = [];
  for (const line of String(text ?? '').split(/\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    entries.push(JSON.parse(trimmed));
  }
  return entries;
}

export function isSceneBackground(entry) {
  return entry?.category === 'backgrounds' && entry?.subcategory === 'scene';
}

export function isParallaxLayer(entry) {
  return entry?.category === 'backgrounds' && entry?.subcategory === 'parallax';
}

function defaultStaging(subjectMeta) {
  const horizon = subjectMeta.horizon ?? 0.62;
  const floorTop = Math.round(STAGE.height * horizon);
  return {
    floorY: [floorTop, 700],
    polygon: [[180, floorTop], [1100, floorTop], [1180, 700], [100, 700]],
    actorMarks: [
      { id: 'left', x: 360, y: Math.min(640, floorTop + 80) },
      { id: 'center', x: 640, y: Math.min(660, floorTop + 100) },
      { id: 'right', x: 920, y: Math.min(640, floorTop + 80) },
    ],
  };
}

function defaultOcclusion(subjectMeta) {
  if (!subjectMeta.bakedFurniture) return [];
  return [{ id: 'perimeter-furniture', x: 0, y: 480, w: 1280, h: 80, reason: 'typical baked furniture band; inspect plate before tight blocking' }];
}

export function describeBackground(entry) {
  if (!entry || !isSceneBackground(entry)) {
    return { ok: false, reason: 'not-a-scene-background', entry: entry ?? null };
  }
  const subject = SUBJECTS[entry.subject] ?? {
    indoor: /interior|hall|cottage|house|tavern|dungeon|cave|mine|foundry|corridor|observatory/.test(entry.subject),
    outdoor: !/interior|hall|cottage|house|tavern|dungeon|cave|mine|foundry|corridor|observatory/.test(entry.subject),
    genre: 'general',
    timeOfDay: /night|dusk/.test(entry.subject) ? 'night' : 'day',
    environmentType: entry.subject,
    lighting: 'See plate; subject is not in the inspected template set.',
    horizon: 0.62,
    bakedFurniture: false,
  };
  const width = entry.width || STAGE.width;
  const height = entry.height || STAGE.height;
  const pixelPlate = width < 800;
  const safeStagingBounds = subject.safeStagingBounds ?? defaultStaging(subject);
  const foregroundOcclusionRegions = subject.foregroundOcclusionRegions ?? defaultOcclusion(subject);
  return {
    ok: true,
    slug: entry.slug,
    path: entry.path,
    subject: entry.subject,
    stylePack: entry.style_pack,
    width,
    height,
    pixelPlate,
    indoor: !!subject.indoor,
    outdoor: !!subject.outdoor,
    genre: subject.genre,
    timeOfDay: subject.timeOfDay,
    environmentType: subject.environmentType,
    lighting: subject.lighting,
    cameraSuitability: {
      wide: true,
      twoShot: true,
      closeUp: !pixelPlate,
      pan: width >= STAGE.width || pixelPlate,
      notes: pixelPlate
        ? 'Pixel plate is smaller than the 1280×720 stage; scale with nearest-neighbour cover, never stretch.'
        : 'Full 16:9 plate. Preserve aspect; watch decorative borders before edge-to-edge cover.',
    },
    availableFloorSpace: safeStagingBounds,
    importantVisualFeatures: subject.lighting,
    suitableActorPlacements: safeStagingBounds.actorMarks,
    recommendedCameraFraming: {
      shot: 'wide',
      x: 640,
      y: 360,
      zoom: 1,
      safeFraming: subject.borderInset ?? { top: 0, right: 0, bottom: 0, left: 0 },
    },
    foregroundOcclusionPotential: foregroundOcclusionRegions.length ? 'high' : 'low',
    foregroundOcclusionRegions,
    safeStagingBounds,
    borderInset: subject.borderInset ?? (pixelPlate ? { top: 0, right: 0, bottom: 2, left: 0 } : { top: 0, right: 0, bottom: 0, left: 0 }),
    pivot: entry.pivot ?? { x: 0.5, y: 0.5 },
    license: entry.license ?? null,
    sha256: entry.sha256 ?? null,
    palette: entry.palette ?? [],
    source: { repo: ASSETRIZZ_REPO, commit: ASSETRIZZ_COMMIT, path: entry.path },
    visualNotes: subject.lighting,
  };
}

export function buildBackgroundCatalog(entries = []) {
  const scenes = [];
  const bySubject = new Map();
  const byStyle = new Map();
  const bySlug = new Map();
  for (const entry of entries) {
    if (!isSceneBackground(entry)) continue;
    const meta = describeBackground(entry);
    scenes.push(meta);
    bySlug.set(meta.slug, meta);
    if (!bySubject.has(meta.subject)) bySubject.set(meta.subject, []);
    bySubject.get(meta.subject).push(meta);
    if (!byStyle.has(meta.stylePack)) byStyle.set(meta.stylePack, []);
    byStyle.get(meta.stylePack).push(meta);
  }
  return {
    commit: ASSETRIZZ_COMMIT,
    sceneCount: scenes.length,
    subjects: [...bySubject.keys()].sort(),
    styles: [...byStyle.keys()].sort(),
    scenes,
    get: slug => bySlug.get(slug) ?? null,
    find({ subject, stylePack, indoor, genre } = {}) {
      return scenes.filter(item =>
        (subject == null || item.subject === subject) &&
        (stylePack == null || item.stylePack === stylePack) &&
        (indoor == null || item.indoor === indoor) &&
        (genre == null || item.genre === genre));
    },
  };
}

// Aspect-preserving destination rect. Never stretches: cover/contain/crop all
// use a uniform scale. `position` is 0–1 (0.5 = centre). `zoom` ≥ 1 crops in.
export function computePlacement({
  srcW, srcH, destW = STAGE.width, destH = STAGE.height,
  fit = 'cover', position = { x: 0.5, y: 0.5 }, zoom = 1, pan = { x: 0, y: 0 },
  crop = null, overscan = null,
} = {}) {
  const sw = Math.max(1, srcW), sh = Math.max(1, srcH);
  const dw = Math.max(1, destW), dh = Math.max(1, destH);
  const mode = FIT_MODES.includes(fit) ? fit : 'cover';
  let sx = 0, sy = 0, sWidth = sw, sHeight = sh;
  if (crop && crop.w > 0 && crop.h > 0) {
    sx = clamp(crop.x ?? 0, 0, sw - 1);
    sy = clamp(crop.y ?? 0, 0, sh - 1);
    sWidth = clamp(crop.w, 1, sw - sx);
    sHeight = clamp(crop.h, 1, sh - sy);
  }
  const scaleFit = mode === 'contain'
    ? Math.min(dw / sWidth, dh / sHeight)
    : Math.max(dw / sWidth, dh / sHeight);
  const safeOverscan = Number.isFinite(overscan) ? Math.max(1, overscan) : (mode === 'cover' ? 1.08 : 1);
  const scale = scaleFit * Math.max(0.01, zoom) * safeOverscan;
  const drawW = sWidth * scale;
  const drawH = sHeight * scale;
  const px = clamp(position.x ?? 0.5, 0, 1);
  const py = clamp(position.y ?? 0.5, 0, 1);
  const dx = (dw - drawW) * px + (pan.x ?? 0);
  const dy = (dh - drawH) * py + (pan.y ?? 0);
  return {
    fit: mode,
    sx, sy, sWidth, sHeight,
    dx, dy, dw: drawW, dh: drawH,
    scale,
    stretched: false,
    letterbox: mode === 'contain' && (drawW < dw - 0.5 || drawH < dh - 0.5),
  };
}

export function lightingGrade(lighting = 'day', ambientTint = null) {
  const mode = LIGHTING_MODES.includes(lighting) ? lighting : 'day';
  const grades = {
    day: { brightness: 1, contrast: 1, tint: null, overlay: null },
    dusk: { brightness: 0.92, contrast: 1.05, tint: '#c4783a', overlay: 'rgba(196,120,58,0.18)' },
    night: { brightness: 0.62, contrast: 1.12, tint: '#1a2744', overlay: 'rgba(10,16,40,0.42)' },
  };
  const grade = { ...grades[mode], lighting: mode };
  if (ambientTint) grade.tint = ambientTint;
  return grade;
}

export function planBackgroundComposition({
  entry, fit = 'cover', position, zoom = 1, pan, crop, lighting = 'day',
  ambientTint = null, camera = { x: 640, y: 360, zoom: 1 },
} = {}) {
  const meta = entry?.ok ? entry : describeBackground(entry);
  if (!meta?.ok) return { ok: false, reason: meta?.reason ?? 'missing-background', diagnostics: ['Background catalog entry is missing.'] };
  const placement = computePlacement({
    srcW: meta.width, srcH: meta.height, fit, position, zoom, pan, crop,
  });
  return {
    ok: true,
    meta,
    placement,
    grade: lightingGrade(lighting, ambientTint),
    camera: {
      x: num(camera.x, 640),
      y: num(camera.y, 360),
      zoom: num(camera.zoom, 1),
    },
    preserveAspect: true,
    source: meta.source,
  };
}

export function actorPlacementSafe(meta, x, y) {
  const bounds = meta?.safeStagingBounds;
  if (!bounds) return { ok: false, reason: 'no-staging-metadata' };
  const [y0, y1] = bounds.floorY ?? [0, STAGE.height];
  if (y < y0 || y > y1) return { ok: false, reason: 'outside-floor-range', floorY: bounds.floorY };
  for (const region of meta.foregroundOcclusionRegions ?? []) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) {
      return { ok: false, reason: 'foreground-occlusion', region };
    }
  }
  return { ok: true };
}

// Pixel inspection for borders, letterboxing and a coarse floor band.
// `imageData` is { data, width, height } from Canvas getImageData.
export function inspectBackgroundPixels(imageData) {
  const { data, width, height } = imageData ?? {};
  if (!data || !width || !height) return { ok: false, reason: 'missing-pixels' };
  const px = (x, y) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };
  const similar = (a, b, tol = 18) => Math.abs(a[0] - b[0]) <= tol && Math.abs(a[1] - b[1]) <= tol && Math.abs(a[2] - b[2]) <= tol;
  const corner = px(0, 0);
  let top = 0, bottom = 0, left = 0, right = 0;
  const rowBorder = y => {
    let hits = 0;
    for (let x = 0; x < width; x += 4) if (similar(px(x, y), corner) || px(x, y)[3] < 16) hits++;
    return hits / Math.ceil(width / 4) > 0.92;
  };
  const colBorder = x => {
    let hits = 0;
    for (let y = 0; y < height; y += 4) if (similar(px(x, y), corner) || px(x, y)[3] < 16) hits++;
    return hits / Math.ceil(height / 4) > 0.92;
  };
  while (top < height / 4 && rowBorder(top)) top++;
  while (bottom < height / 4 && rowBorder(height - 1 - bottom)) bottom++;
  while (left < width / 4 && colBorder(left)) left++;
  while (right < width / 4 && colBorder(width - 1 - right)) right++;
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 16) transparent++;
  return {
    ok: true,
    width, height,
    borderInset: { top, right, bottom, left },
    hasDecorativeBorder: top + bottom + left + right > 4,
    transparentRatio: transparent / (width * height),
    usableEdgeToEdge: top + bottom + left + right <= 4 && transparent / (width * height) < 0.01,
  };
}
