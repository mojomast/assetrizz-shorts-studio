// Compact 7-day weekly programming generator. It expands weekday dayparts,
// rerun rotations and short bumpers into station programming entries and
// delegates every validation/ordering/overlap rule to normalizeProgramming()
// in lib/schedule.mjs so there is one scheduler semantics.
import { normalizeProgramming } from './schedule.mjs';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function normDays(value, label) {
  if (value === undefined) return ALL_DAYS;
  if (!Array.isArray(value) || !value.length || value.length > 7 || !value.every(day => Number.isInteger(day) && day >= 0 && day <= 6)) {
    throw new Error(`${label}: expected 1–7 weekdays (Sunday=0)`);
  }
  return [...new Set(value)].sort((a, b) => a - b);
}

export function generateWeeklyProgramming(spec = {}) {
  if (!record(spec)) throw new Error('Expected weekly programming spec');
  const { timeZone, dayparts = [], reruns = [], bumpers = [], overrides = [] } = spec;
  const unknown = Object.keys(spec).filter(key => !['timeZone', 'days', 'dayparts', 'reruns', 'bumpers', 'overrides'].includes(key));
  if (unknown.length) throw new Error(`Unknown programming spec field: ${unknown[0]}`);
  for (const [key, value] of [['dayparts', dayparts], ['reruns', reruns], ['bumpers', bumpers], ['overrides', overrides]]) {
    if (!Array.isArray(value)) throw new Error(`${key} must be an array`);
  }
  const defaultDays = normDays(spec.days, 'days');
  const slots = [];
  function expand(entry, kind) {
    if (!record(entry)) throw new Error(`Invalid ${kind} entry`);
    const allowed = ['start', 'minutes', 'episodeId', 'episodes', 'locked', 'days'];
    const extra = Object.keys(entry).filter(key => !allowed.includes(key));
    if (extra.length) throw new Error(`Unknown ${kind} field: ${extra[0]}`);
    if (typeof entry.start !== 'string' || !TIME.test(entry.start)) throw new Error(`${kind}: expected local start HH:MM`);
    if (!Number.isInteger(entry.minutes) || entry.minutes < 1 || entry.minutes > 1440) throw new Error(`${kind}: minutes must be 1–1440`);
    if (entry.locked !== undefined && typeof entry.locked !== 'boolean') throw new Error(`${kind}: invalid locked flag`);
    const days = normDays(entry.days ?? defaultDays, `${kind}.days`);
    const episodes = entry.episodes;
    if (entry.episodeId !== undefined && episodes !== undefined) throw new Error(`${kind}: use episodeId or episodes, not both`);
    if (episodes !== undefined) {
      if (!Array.isArray(episodes) || !episodes.length || episodes.length > 50 ||
          !episodes.every(id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(id))) {
        throw new Error(`${kind}: episodes must contain 1–50 episode ids`);
      }
    } else if (typeof entry.episodeId !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(entry.episodeId)) {
      throw new Error(`${kind}: expected episodeId or episodes`);
    }
    for (const day of days) {
      const episodeId = episodes ? episodes[day % episodes.length] : entry.episodeId;
      slots.push({
        day, start: entry.start, minutes: entry.minutes, episodeId,
        locked: kind === 'bumper' ? false : Boolean(entry.locked),
      });
    }
  }
  for (const entry of dayparts) expand(entry, 'daypart');
  for (const entry of reruns) expand(entry, 'rerun');
  for (const entry of bumpers) expand(entry, 'bumper');
  if (slots.length > 200) throw new Error('Generated weekly programming exceeds 200 slots');
  return normalizeProgramming({ timeZone, slots, overrides });
}
