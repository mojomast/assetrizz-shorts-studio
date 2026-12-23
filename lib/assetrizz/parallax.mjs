// Compatible AssetRizz parallax grouping and camera-linked composition.
// Verified against assets/manifest.jsonl at commit 7450b582938bf871902fa9e8e73acd597b3296a7:
// 295 parallax layers, subcategory "parallax", filenames `{biome}_{layer}_{layer}.png`,
// subjects `{biome}_{layer}` with layer ∈ {sky, far, mid, near}. Groups are often
// incomplete (many biomes miss one or more layers). Inspected cozy_cartoon coast
// plates are opaque 1280×720 paintings, not transparent cut-outs; nearer plates
// already include sky and ground. Composition therefore never mixes styles or
// biomes, draws farthest-to-nearest, and uses depth-weighted coverage so a
// nearer opaque plate does not erase the whole stack.

export const PARALLAX_COMMIT = '7450b582938bf871902fa9e8e73acd597b3296a7';

export const LAYER_ORDER = Object.freeze(['sky', 'distant', 'far', 'midground', 'near', 'foreground']);

export const DEFAULT_DEPTH = Object.freeze({
  sky: 0.12,
  distant: 0.28,
  far: 0.42,
  mid: 0.68,
  midground: 0.68,
  near: 0.92,
  foreground: 1.18,
});

// Map upstream tags/suffixes onto the six production layers. AssetRizz ships
// sky/far/mid/near; distant/midground/foreground are aliases for planning.
const LAYER_ALIASES = Object.freeze({
  sky: 'sky',
  distant: 'distant',
  far: 'far',
  mid: 'midground',
  midground: 'midground',
  near: 'near',
  foreground: 'foreground',
  fore: 'foreground',
});

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function layerFromEntry(entry) {
  if (!entry) return null;
  const tags = entry.tags ?? [];
  for (const tag of tags) {
    if (LAYER_ALIASES[tag]) return LAYER_ALIASES[tag];
  }
  const subject = String(entry.subject ?? '');
  const slug = String(entry.slug ?? entry.path ?? '');
  for (const [alias, layer] of Object.entries(LAYER_ALIASES)) {
    if (subject.endsWith('_' + alias) || slug.endsWith('_' + alias) || slug.endsWith('_' + alias + '_' + alias)) {
      return layer;
    }
  }
  return null;
}

export function biomeFromEntry(entry) {
  const subject = String(entry?.subject ?? '');
  const layer = layerFromEntry(entry);
  if (layer) {
    const alias = Object.entries(LAYER_ALIASES).find(([, mapped]) => mapped === layer)?.[0];
    if (alias && subject.endsWith('_' + alias)) return subject.slice(0, -(alias.length + 1));
    if (subject.endsWith('_mid')) return subject.slice(0, -4);
    if (subject.endsWith('_far')) return subject.slice(0, -4);
    if (subject.endsWith('_sky')) return subject.slice(0, -4);
    if (subject.endsWith('_near')) return subject.slice(0, -5);
  }
  return subject.replace(/_(sky|distant|far|mid|midground|near|foreground|fore)$/,'') || subject;
}

export function isParallaxEntry(entry) {
  return entry?.category === 'backgrounds' && entry?.subcategory === 'parallax';
}

export function groupParallaxLayers(entries = []) {
  const groups = new Map();
  const rejected = [];
  for (const entry of entries) {
    if (!isParallaxEntry(entry)) continue;
    const layer = layerFromEntry(entry);
    const biome = biomeFromEntry(entry);
    const stylePack = entry.style_pack;
    if (!layer || !biome || !stylePack) {
      rejected.push({ entry, reason: 'unclassified-parallax-layer' });
      continue;
    }
    const id = `${stylePack}::${biome}`;
    if (!groups.has(id)) {
      groups.set(id, {
        id,
        stylePack,
        biome,
        layers: {},
        members: [],
        missing: [],
        complete: false,
      });
    }
    const group = groups.get(id);
    if (group.layers[layer] && group.layers[layer].slug !== entry.slug) {
      rejected.push({ entry, reason: 'duplicate-layer-in-group', kept: group.layers[layer].slug });
      continue;
    }
    group.layers[layer] = entry;
    group.members.push(entry);
  }
  for (const group of groups.values()) {
    group.missing = LAYER_ORDER.filter(layer => !group.layers[layer] && ['sky', 'far', 'midground', 'near'].includes(layer));
    group.complete = group.missing.length === 0;
    group.layerCount = Object.keys(group.layers).length;
  }
  return { groups: [...groups.values()], rejected };
}

export function compatibleGroup(groups, { stylePack, biome } = {}) {
  return (groups ?? []).find(group => group.stylePack === stylePack && group.biome === biome) ?? null;
}

export function assertCompatible(entries = []) {
  const styles = new Set(entries.map(e => e.style_pack).filter(Boolean));
  const biomes = new Set(entries.map(biomeFromEntry).filter(Boolean));
  if (styles.size > 1) return { ok: false, reason: 'mixed-styles', styles: [...styles] };
  if (biomes.size > 1) return { ok: false, reason: 'mixed-environments', biomes: [...biomes] };
  return { ok: true, stylePack: [...styles][0] ?? null, biome: [...biomes][0] ?? null };
}

export function defaultTravelBounds(group) {
  const widest = Math.max(1280, ...Object.values(group?.layers ?? {}).map(layer => layer.width || 1280));
  const extra = Math.max(80, Math.round((widest - 1280) / 2) + 160);
  return { minX: 640 - extra, maxX: 640 + extra, minY: 300, maxY: 420 };
}

export function layerDisplacement(layer, camera = {}, options = {}) {
  const depth = options.depthFactors?.[layer] ?? DEFAULT_DEPTH[layer] ?? 0.5;
  const locked = !!options.locked?.[layer];
  const camX = camera.x ?? 640;
  const camY = camera.y ?? 360;
  const travel = options.travelBounds ?? { minX: 400, maxX: 880, minY: 300, maxY: 420 };
  const x = clamp(camX, travel.minX, travel.maxX);
  const y = clamp(camY, travel.minY, travel.maxY);
  if (locked) return { x: 0, y: 0, depth, locked: true };
  // Camera looks right → nearer layers slide left more than distant ones.
  return {
    x: -(x - 640) * depth,
    y: -(y - 360) * depth * 0.35,
    depth,
    locked: false,
  };
}

export const PARALLAX_BAND_OVERLAP = 48;
export const PARALLAX_BAND_FEATHER = 42;
export const PARALLAX_EDGE_CROP = 16;
export const PARALLAX_EDGE_BLEED = 18;

// Coverage band for opaque plates: sky fills the frame; nearer layers occupy
// progressively more of the lower frame so depth remains visible. Bands overlap
// so horizontal seams do not open between plates.
export function coverageBand(layer, stageH = 720) {
  const overlap = PARALLAX_BAND_OVERLAP;
  const bands = {
    sky: { y0: 0, y1: stageH },
    distant: { y0: Math.max(0, Math.round(stageH * 0.08) - overlap), y1: stageH },
    far: { y0: Math.max(0, Math.round(stageH * 0.16) - overlap), y1: stageH },
    midground: { y0: Math.max(0, Math.round(stageH * 0.38) - overlap), y1: stageH },
    near: { y0: Math.max(0, Math.round(stageH * 0.58) - overlap), y1: stageH },
    foreground: { y0: Math.max(0, Math.round(stageH * 0.72) - overlap), y1: stageH },
  };
  return bands[layer] ?? { y0: 0, y1: stageH };
}

export function planParallaxComposition({
  entries = [], group = null, camera = { x: 640, y: 360, zoom: 1 },
  depthFactors = DEFAULT_DEPTH, locked = {}, visible = {},
  travelBounds = null, atmosphere = null,
} = {}) {
  const resolved = group ?? (() => {
    const built = groupParallaxLayers(entries);
    return built.groups[0] ?? null;
  })();
  if (!resolved) {
    return { ok: false, reason: 'no-parallax-group', diagnostics: ['No compatible parallax group was supplied.'] };
  }
  const members = Object.values(resolved.layers);
  const compat = assertCompatible(members);
  if (!compat.ok) return { ok: false, ...compat, diagnostics: ['Refusing to mix incompatible parallax plates.'] };

  const bounds = travelBounds ?? defaultTravelBounds(resolved);
  const layers = [];
  for (const name of LAYER_ORDER) {
    const entry = resolved.layers[name];
    if (!entry) continue;
    if (visible[name] === false) continue;
    const displacement = layerDisplacement(name, camera, { depthFactors, locked, travelBounds: bounds });
    layers.push({
      layer: name,
      entry,
      displacement,
      coverage: coverageBand(name),
      depth: displacement.depth,
    });
  }
  if (!layers.length) {
    return { ok: false, reason: 'no-visible-layers', diagnostics: ['Every layer in the group is hidden or missing.'] };
  }
  return {
    ok: true,
    group: resolved,
    incomplete: !resolved.complete,
    missing: resolved.missing,
    layers,
    camera: { x: camera.x ?? 640, y: camera.y ?? 360, zoom: camera.zoom ?? 1 },
    travelBounds: bounds,
    atmosphere: atmosphere ?? { fog: 0, tint: null },
    diagnostics: resolved.complete ? [] : [`Incomplete group ${resolved.id}; missing ${resolved.missing.join(', ') || 'none'}.`],
  };
}

export function editLayerRelationship(plan, layer, patch = {}) {
  if (!plan?.ok) return plan;
  const next = {
    ...plan,
    layers: plan.layers.map(item => item.layer === layer ? { ...item, ...patch, layer } : item),
  };
  return next;
}
