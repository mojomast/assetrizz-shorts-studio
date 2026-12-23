export const cueTypes = ['lower-third', 'scoreboard', 'bumper', 'explainer', 'ticker', 'credits', 'standby',
  'clock', 'chart', 'coming-up', 'location', 'weather', 'countdown'];

export const cueMetrics = {
  chart: { key: 'percent', label: 'Percentage', min: 0, max: 100, initial: 68 },
  weather: { key: 'celsius', label: 'Temperature (°C)', min: -100, max: 100, initial: 18 },
};

// A reusable three-card opening built from ordinary editable cues.
export function openingSequence(episode, at = 0) {
  const title = String(episode.title || 'Tonight').trim().slice(0, 48);
  const cast = (episode.cast || []).filter(Boolean).slice(0, 3).join(' • ').slice(0, 80);
  return normalizeCues([
    {type:'bumper',start:at,duration:5,title:title.slice(0,48),detail:'Original local programming'},
    {type:'explainer',start:at+5,duration:4,title:'TONIGHT',detail:(cast || 'A new episode').slice(0,80)},
    {type:'lower-third',start:at+9,duration:4,title:title.slice(0,48),detail:'A fictional presentation'}
  ]);
}

export function lowerThirdCue({title, detail = '', start = 0, duration = 4} = {}) {
  return normalizeCues([{
    type: 'lower-third', start, duration,
    title: String(title || 'GUEST').trim().slice(0, 48) || 'GUEST',
    detail: String(detail).trim().slice(0, 80),
  }])[0];
}

export function debateNameplate(name, role = 'Panelist', start = 0) {
  return normalizeCues([{
    type: 'lower-third', start, duration: 4,
    title: String(name || 'PANELIST').trim().slice(0, 48) || 'PANELIST',
    detail: String(role || 'Panelist').trim().slice(0, 80),
  }])[0];
}

export function documentaryMapCue({title = 'THE TOWN', detail = 'Fictional reconstruction', start = 0} = {}) {
  return normalizeCues([{
    type: 'location', start, duration: 5,
    title: String(title).trim().slice(0, 48) || 'THE TOWN',
    detail: String(detail).trim().slice(0, 80),
  }])[0];
}

export function interviewLowerThird(name, role = 'Former resident', start = 0) {
  return normalizeCues([{
    type: 'lower-third', start, duration: 5,
    title: String(name || 'RESIDENT').trim().slice(0, 48) || 'RESIDENT',
    detail: String(role).trim().slice(0, 80),
  }])[0];
}

export function defaultCue(type = 'lower-third', start = 0, title = 'NEW GRAPHIC') {
  if (!cueTypes.includes(type)) throw new Error('Unknown template');
  const board = type === 'scoreboard';
  const cue = {type,start:Math.max(0,Math.min(14999.9,Number(start)||0)),duration:board?8:4,
    title:String(title || (board ? 'HOME AWAY' : 'NEW GRAPHIC')).trim().slice(0,board?12:48) || (board?'HOME AWAY':'NEW GRAPHIC'),
    detail:board?'0 - 0':'Edit in the timeline inspector'};
  if (type === 'scoreboard') Object.assign(cue,{scoreA:0,scoreB:0});
  if (cueMetrics[type]) cue[cueMetrics[type].key] = cueMetrics[type].initial;
  return normalizeCues([cue])[0];
}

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
