// Distinct fallback looks when a local AssetRizz catalog is unavailable.
// Swarm and conversational casting resolve real rigchar IDs so render
// preflight can load body, head and skeleton.
import { resolveCast } from './conv-cast.mjs';
import { normalizeRig } from './motions.mjs';
import { loadLocalRigCatalog, localRigIds, SNAPSHOT_RIG_IDS } from './rig-catalog.mjs';
import { gazeFacingCoherence } from './spatial-blocking.mjs';

const FALLBACK_BASES = SNAPSHOT_RIG_IDS;

export function distinctFallbackRig(index, character = {}) {
  const bases = localRigIds();
  const base = (bases.length ? bases : FALLBACK_BASES)[index % (bases.length || FALLBACK_BASES.length)];
  const scale = Number((0.9 + (index % 5) * 0.04).toFixed(2));
  const rig = { base, fullBody: true, scale, flip: index % 2 === 1 };
  try { return normalizeRig(rig); } catch { return normalizeRig({ base: FALLBACK_BASES[0], fullBody: true, scale, flip: index % 2 === 1 }); }
}

export function assignDistinctLooks(characters, { catalog, seed = 'cast' } = {}) {
  const list = Array.isArray(characters) ? characters : [];
  const resolvedCatalog = catalog || loadLocalRigCatalog();
  const resolved = resolveCast(list, { catalog: resolvedCatalog, seed, allowCustomLooks: false });
  return resolved.map((character, index) => {
    const base = character?.rig?.base;
    if (base && /^rigchar_/.test(base)) return character;
    if (base && !['host', 'bot', 'woman_dresses', 'man_suit', 'workwear_barista', 'human_barista_elder'].includes(base)) return character;
    return { ...character, rig: distinctFallbackRig(index, character) };
  });
}

export function spreadCastPlacements(actorIds, { y = 560 } = {}) {
  const ids = Array.isArray(actorIds) ? actorIds : [];
  const n = ids.length;
  if (!n) return [];
  const placements = ids.map((actorId, i) => ({
    actorId,
    x: n === 1 ? 640 : Math.round(180 + (920 * i) / Math.max(1, n - 1)),
    y: y + (i % 2 === 0 ? 0 : -12),
    scale: n > 4 ? 0.74 : n > 2 ? 0.82 : 0.9,
    flip: i > 0 && i < n - 1 ? i % 2 === 1 : i >= n / 2,
  }));
  return applyGazeFacingCoherence(placements);
}

export function applyGazeFacingCoherence(placements, options = {}) {
  const list = Array.isArray(placements) ? placements.map(item => ({ ...item })) : [];
  if (!list.length) return [];
  const withAddressees = list.map((actor, i) => {
    if (actor.locked) return actor;
    if (actor.addressing || actor.gazeTarget) return actor;
    const partner = list[i === 0 ? Math.min(1, list.length - 1) : i - 1];
    return {
      ...actor,
      addressing: list.length === 1 ? 'audience' : (partner?.actorId ?? partner?.id ?? 'audience'),
    };
  });
  return gazeFacingCoherence(withAddressees, { lookAtCenter: list.length === 1, ...options });
}
