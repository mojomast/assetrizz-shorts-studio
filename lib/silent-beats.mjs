// Helpers for silent / action beats. When a silent beat arrives without its own
// description, recover the scene's real payoff from the scene summary instead of
// repeating one generic filler sentence on every line.

const GENERIC_SILENT = /^(?:a silent beat(?: holds| passes)?\.?|a glance passes between the characters(?:, and the moment settles)?\.?|the room holds while someone shifts(?: their weight)?\.?|someone shifts their weight(?: and glances toward the door)?\.?|a practical object on the .+ set is nudged into clearer view\.?)$/i;

export const GENERIC_FILLER_ACTION = /^A practical object on the .+ set is nudged into clearer view\.?$/i;

export function isMissingOrGenericAction(text) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim();
  return !value || GENERIC_SILENT.test(value);
}

/** Split a scene summary into ordered, stageable beats. */
export function summaryBeats(summary, max = 12) {
  const text = String(summary ?? '').replace(/\s+/g, ' ').trim();
  if (!text) return [];
  const sentences = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/).map(s => s.trim()).filter(Boolean);
  const beats = [];
  for (const sentence of sentences) {
    const parts = sentence.length > 90
      ? sentence.split(/;\s+|,\s+/).map(s => s.trim()).filter(s => s.length > 8)
      : [sentence];
    for (const part of parts) beats.push(part.replace(/[,;:]$/, '').slice(0, 200));
  }
  return beats.slice(0, max);
}

/**
 * Pick the action text for a silent beat.
 * - keep the authored action when it is real;
 * - otherwise use the next unused summary beat (in order, cycling only when the
 *   summary runs out), so the payoff survives and lines are not identical;
 * - otherwise fall back to the supplied generic fallback.
 */
export function silentBeatAction(action, scene, index = 0, fallback = '') {
  if (!isMissingOrGenericAction(action)) return String(action).trim();
  const beats = summaryBeats(scene?.summary || scene?.sceneTurn || scene?.description || '');
  if (beats.length) return beats[Math.abs(index) % beats.length];
  return fallback;
}
