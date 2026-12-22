import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

// The persisted JSON representation, independent of property insertion order.
// Arrays (lines, tracks, cast, etc.) retain their editorial order.
export function episodeHash(episode) {
  const json = JSON.stringify(episode, (_, value) => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
  return createHash('sha256').update(json).digest('hex');
}

// Clips, alternate aspect ratios and custom mixes are valid downloads but cannot
// replace a full broadcast master. Legacy jobs include a source snapshot.
export function renderSnapshotMatches(saved, station, episode) {
  if (!saved?.episode || !station || !episode || !saved.station) return false;
  const duration = episode.lines.reduce((sum, line) => sum + line.duration, 0);
  const { start = 0, end = duration, preset, soundMix } = saved.options ?? saved;
  return start === 0 && end === duration && !['vertical', 'square'].includes(preset) && soundMix === undefined &&
    (!saved.episodeHash || saved.episodeHash === episodeHash(episode)) &&
    isDeepStrictEqual(saved.episode, episode) &&
    ['id', 'name', 'logo', 'number', 'accent', 'artDirection', 'sound'].every(key => isDeepStrictEqual(saved.station[key], station[key]));
}
