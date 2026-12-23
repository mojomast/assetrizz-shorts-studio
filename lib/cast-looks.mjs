// Distinct fallback looks when a local AssetRizz catalog is unavailable.
import { resolveCast } from './conv-cast.mjs';
import { normalizeRig } from './motions.mjs';

const FALLBACK_BASES = Object.freeze(['host', 'bot', 'woman_dresses', 'man_suit', 'workwear_barista', 'human_barista_elder']);

export function distinctFallbackRig(index, character = {}) {
  const base = FALLBACK_BASES[index % FALLBACK_BASES.length];
  const scale = Number((0.9 + (index % 5) * 0.04).toFixed(2));
  const rig = { base, fullBody: true, scale, flip: index % 2 === 1 };
  try { return normalizeRig(rig); } catch { return normalizeRig({ base: 'host', fullBody: true, scale, flip: index % 2 === 1 }); }
}

export function assignDistinctLooks(characters, { catalog, seed = 'cast' } = {}) {
  const list = Array.isArray(characters) ? characters : [];
  const resolved = resolveCast(list, { catalog, seed, allowCustomLooks: Boolean(catalog) });
  return resolved.map((character, index) => {
    if (character?.rig?.base) return character;
    return { ...character, rig: distinctFallbackRig(index, character) };
  });
}

export function spreadCastPlacements(actorIds, { y = 560 } = {}) {
  const ids = Array.isArray(actorIds) ? actorIds : [];
  const n = ids.length;
  if (!n) return [];
  return ids.map((actorId, i) => ({
    actorId,
    x: n === 1 ? 640 : Math.round(180 + (920 * i) / Math.max(1, n - 1)),
    y: y + (i % 2 === 0 ? 0 : -12),
    scale: n > 4 ? 0.74 : n > 2 ? 0.82 : 0.9,
    flip: i > 0 && i < n - 1 ? i % 2 === 1 : i >= n / 2,
  }));
}
