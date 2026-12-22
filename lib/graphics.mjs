export const cueTypes = ['lower-third', 'scoreboard', 'bumper', 'explainer', 'ticker', 'credits', 'standby'];

export function normalizeCues(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 100) throw new Error('Expected up to 100 graphics cues');
  return Array.from(value, (cue, index) => {
    const fail = message => { throw new Error(`Cue ${index + 1}: ${message}`); };
    if (!cueTypes.includes(cue?.type)) fail('unknown template');
    const { type, start, duration } = cue;
    if (!Number.isFinite(start) || start < 0 || start >= 15000) fail('invalid start time');
    if (!Number.isFinite(duration) || duration < .1 || duration > 15000) fail('duration must be 0.1–15000 seconds');
    const board = type === 'scoreboard';
    const fields = ['type', 'start', 'duration', 'title', 'detail'];
    if (board) fields.push('scoreA', 'scoreB');
    if (Object.keys(cue).some(key => !fields.includes(key))) fail('unknown field');
    function text(key, max, required) {
      const raw = cue[key] === undefined && !required ? '' : cue[key];
      if (typeof raw !== 'string' || raw.length > max || (required && !raw.trim())) {
        fail(`${key} must be ${required ? 1 : 0}–${max} characters`);
      }
      return raw.trim().replace(/\s+/g, ' ');
    }
    const title = text('title', board ? 12 : 48, true);
    const detail = text('detail', board ? 12 : type === 'ticker' ? 240 : 80, board);
    const result = { type, start, duration, title, detail };
    if (board) {
      for (const key of ['scoreA', 'scoreB']) {
        if (!Number.isInteger(cue[key]) || cue[key] < 0 || cue[key] > 999) fail('scores must be integers from 0 to 999');
        result[key] = cue[key];
      }
    }
    return result;
  });
}
