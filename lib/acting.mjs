import { normalizeDirection } from './performance.mjs';

// Shared by the screenplay validator and the acting selectors.
export const actingPresets = Object.freeze([
  'auto', 'present', 'point', 'wave', 'nod', 'skeptical', 'surprised',
  'laugh', 'think', 'concerned', 'cheer', 'deadpan'
]);

// Optional direction fields (emotion, gaze, listening, footPlant, handTarget,
// blend, mask, amplitude, tempo) extend a cue without changing legacy shapes:
// they are only present on the normalized result when supplied.
const directionFields = ['emotion', 'gaze', 'listening', 'footPlant', 'handTarget', 'blend', 'mask', 'amplitude', 'tempo'];
export const personalityProfiles = Object.freeze(['nervous', 'confident', 'exhausted', 'angry', 'excited', 'suspicious', 'deadpan']);

export function normalizeActing(value) {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Acting: expected an object');
  }
  const { action = 'auto', reaction = 'auto', intensity = 1 } = value;
  if (!actingPresets.includes(action)) throw new Error('Acting: unknown action');
  if (!actingPresets.includes(reaction)) throw new Error('Acting: unknown reaction');
  if (!Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
    throw new Error('Acting: intensity must be between 0 and 1');
  }
  const extra = {};
  for (const key of directionFields) if (value[key] !== undefined) extra[key] = value[key];
  let direction;
  try {
    direction = normalizeDirection(extra) ?? {};
  } catch (error) {
    throw new Error('Acting: ' + error.message.replace(/^Performance:\s*/, ''));
  }
  return { action, reaction, intensity, ...direction };
}
