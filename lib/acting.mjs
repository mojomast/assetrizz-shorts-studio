// Shared by the screenplay validator and the acting selectors.
export const actingPresets = Object.freeze([
  'auto', 'present', 'point', 'wave', 'nod', 'skeptical', 'surprised',
  'laugh', 'think', 'concerned', 'cheer', 'deadpan'
]);

export function normalizeActing(value) {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Acting: expected an object');
  }
  const {action = 'auto', reaction = 'auto', intensity = 1} = value;
  if (!actingPresets.includes(action)) throw new Error('Acting: unknown action');
  if (!actingPresets.includes(reaction)) throw new Error('Acting: unknown reaction');
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
    throw new Error('Acting: intensity must be between 0 and 1');
  }
  return {action, reaction, intensity};
}
