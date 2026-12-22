export const cueTypes = ['lower-third', 'scoreboard', 'bumper', 'explainer', 'ticker', 'credits', 'standby',
  'clock', 'chart', 'coming-up', 'location', 'weather', 'countdown'];

export const cueMetrics = {
  chart: { key: 'percent', label: 'Percentage', min: 0, max: 100, initial: 68 },
  weather: { key: 'celsius', label: 'Temperature (°C)', min: -100, max: 100, initial: 18 },
};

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
    const metric = cueMetrics[type];
    if (metric) fields.push(metric.key);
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
    if (metric) {
      const { key, min, max } = metric;
      if (!Number.isInteger(cue[key]) || cue[key] < min || cue[key] > max) {
        fail(`${key} must be an integer from ${min} to ${max}`);
      }
      result[key] = cue[key];
    }
    if (board) {
      for (const key of ['scoreA', 'scoreB']) {
        if (!Number.isInteger(cue[key]) || cue[key] < 0 || cue[key] > 999) fail('scores must be integers from 0 to 999');
        result[key] = cue[key];
      }
    }
    return result;
  });
}
