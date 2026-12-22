// Shared builders for additive expansion packs. Existing starter records stay
// untouched in lib/starter.mjs; pack records always use fresh IDs at 1.0.0.
export const PACK_PROVENANCE = Object.freeze({
  source: 'Studio original expansion collection',
  pack: 'library-expansion-2'
});

export function packItem(type, id, name, description, tags, data) {
  const clean = (Array.isArray(tags) ? tags : String(tags).trim().split(/\s+/)).filter(Boolean);
  return {
    id, version: '1.0.0', type, name, description,
    tags: [...new Set(clean)], data,
    provenance: { ...PACK_PROVENANCE },
    license: { name: 'MIT' },
    status: 'published'
  };
}

// Beat tuples: [beat, headAngle, rightWrist, leftWrist, rightAnkle, leftAnkle, ease]
export function motionKeys(beats) {
  return beats.map(([beat, head_angle = 0, right_wrist = [0, 0], left_wrist = [0, 0],
    right_ankle = [0, 0], left_ankle = [0, 0], ease = 'smooth']) => ({
    at: beat / 100, head_angle, right_wrist, left_wrist, right_ankle, left_ankle, ease
  }));
}
