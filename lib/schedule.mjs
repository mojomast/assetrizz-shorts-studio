import { branchEpisode } from './branching.mjs';

const minute = 60000, day = 1440 * minute, week = 7 * day;
function check(ok, message) { if (!ok) throw new Error(message); }
const record = value => value && typeof value === 'object' && !Array.isArray(value);
function clock(timeZone) {
  return new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'longOffset' });
}
function localStart(slot) {
  return slot.day * day + (Number(slot.start.slice(0, 2)) * 60 + Number(slot.start.slice(3))) * minute;
}

export function normalizeProgramming(value) {
  if (value === undefined) return undefined;
  check(record(value), 'Invalid programming');
  const { timeZone, slots = [], overrides = [] } = value;
  check(typeof timeZone === 'string' && /^[A-Za-z][A-Za-z0-9_+./-]{0,79}$/.test(timeZone), 'Expected IANA time zone');
  clock(timeZone); // Reject unknown zones before persisting the station.
  function normalize(list, weekly) {
    check(Array.isArray(list) && list.length <= 200, 'Expected up to 200 programming entries per list');
    const rows = Array.from(list, row => {
      check(record(row), 'Invalid programming entry');
      const { day, start, minutes, episodeId, locked = false } = row;
      const pin = {};
      if (row.cutId !== undefined) {
        check(typeof row.cutId === 'string' && /^[a-f0-9-]{36}$/.test(row.cutId), 'Invalid scheduled cut');
        pin.cutId = row.cutId;
      }
      check(typeof episodeId === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(episodeId), 'Invalid scheduled episode id');
      check(Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440, 'Duration must be 1–1440 minutes');
      if (!weekly) {
        check(Number.isSafeInteger(start) && start >= 0 && start + minutes * minute <= 8640000000000000, 'Invalid override start');
        return { start, minutes, episodeId, ...pin };
      }
      check(Number.isInteger(day) && day >= 0 && day <= 6, 'Day must be 0–6');
      check(typeof start === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(start), 'Expected local time HH:MM');
      check(typeof locked === 'boolean', 'Invalid programming lock');
      return { day, start, minutes, episodeId, locked, ...pin };
    });
    const at = weekly ? localStart : row => row.start;
    rows.sort((a, b) => at(a) - at(b));
    rows.forEach((row, i) => {
      const next = rows[i+1] ? at(rows[i+1]) : weekly ? at(rows[0]) + week : Infinity;
      check(at(row) + row.minutes * minute <= next, weekly ? 'Weekly slots overlap' : 'Overrides overlap');
    });
    return rows;
  }
  return { timeZone, slots: normalize(slots, true), overrides: normalize(overrides, false) };
}

export function scheduledIds(station) {
  const p = station?.programming;
  return p ? [...new Set([...(p.slots ?? []), ...(p.overrides ?? [])].map(row => row.episodeId))] : [];
}

// Split the UTC window at offset changes. Within each piece, wall time is
// linear: nonexistent minutes never match, repeated minutes match twice.
function* offsets(format, from, to) {
  function offset(ms) {
    const zone = format.formatToParts(ms).find(part => part.type === 'timeZoneName').value;
    if (zone === 'GMT') return 0;
    const [h, m, s = 0] = zone.slice(4).split(':').map(Number);
    return (zone[3] === '-' ? -1 : 1) * ((h * 60 + m) * minute + s * 1000);
  }
  let start = from, shift = offset(from);
  for (let cursor = from; cursor < to;) {
    let lo = cursor, hi = cursor = Math.min(to, cursor + day / 2);
    const next = offset(hi);
    if (next === shift) continue;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (offset(mid) === shift) lo = mid;
      else hi = mid;
    }
    yield { start, end: hi, shift };
    start = hi;
    shift = next;
  }
  yield { start, end: to, shift };
}

function timeline(programming, format, base, takeUntil) {
  const events = [];
  function add(row, rank, start, end) {
    if (start < end) events.push({ time: start, rank, row }, { time: end, rank, row: null });
  }
  if (format) {
    // Include the previous occurrence even if last week's slot was skipped.
    const horizon = Math.min(8640000000000000, base + 10 * day);
    for (const {start, end, shift} of offsets(format, base - 17 * day, horizon)) {
      const sunday = start + shift - ((start + shift + 4 * day) % week + week) % week;
      for (let w = sunday - week; w < end + shift; w += week) {
        for (const row of programming.slots) {
          const time = w + localStart(row) - shift;
          add(row, row.locked ? 2 : 0, Math.max(start, time), Math.min(end, time + row.minutes * minute));
        }
      }
    }
  }
  for (const row of programming.overrides ?? []) add(row, 1, row.start, row.start + row.minutes * minute);
  events.sort((a,b) => a.time - b.time || Number(!!a.row) - Number(!!b.row));
  const active = [], spans = [];
  for (let i = 0; i < events.length;) {
    const time = events[i].time;
    do {
      const { rank, row } = events[i++];
      active[rank] = row;
    } while (events[i]?.time === time);
    const row = active[2] || active[1] || active[0];
    const start = Math.max(time, takeUntil), end = events[i]?.time ?? Infinity;
    if (!row || start >= end) continue;
    const prev = spans.at(-1);
    if (prev?.row === row && prev.end === start) prev.end = end;
    else spans.push({ start, end, row });
  }
  return spans;
}

function loop(episodes, ids) {
  const entries = [];
  let cycle = 0;
  for (const id of ids) {
    const episode = episodes.get(id);
    if (!episode?.lines?.length || !episode.lines.every(line => Number.isFinite(line.duration) && line.duration > 0)) continue;
    const length = Math.round(episode.lines.reduce((sum, line) => sum + line.duration, 0) * 1000);
    if (!length || !Number.isSafeInteger(cycle + length)) continue;
    entries.push({ episode, offset: cycle, length });
    cycle += length;
  }
  return (now, anchor) => {
    if (!cycle || !Number.isFinite(now) || now < anchor) return null;
    const position = (now - anchor) % cycle;
    const entry = entries.findLast(item => item.offset <= position);
    const start = now - position + entry.offset;
    return { episode: entry.episode, start, end: start + entry.length };
  };
}

// Compile once for repeated lookups against an immutable network snapshot.
// Committed branch windows overlay the parent schedule for their wall-clock window.
// Pass {overlay:false} (or use at.parent) to read only the parent schedule.
export function schedule(network, station, options = {}) {
  if (!station?.enabled || !Number.isSafeInteger(station.start)) return () => null;
  const episodes = new Map(network.episodes.map(ep => [ep.id, ep]));
  const fallback = loop(episodes, station.playlist);
  const { start, programming, takeUntil = start } = station;
  const ids = scheduledIds(station);
  let parent, nextBoundary;
  if (!ids.length) {
    parent = now => {
      if (!Number.isFinite(now) || now < start || now >= 8640000000000000) return null;
      return fallback(now, start);
    };
  } else {
    const programs = new Map(ids.map(id => [id, loop(episodes, [id])]));
    const pins = new Map();
    for (const row of [...(programming.slots ?? []), ...(programming.overrides ?? [])]) {
      if (!row.cutId) continue;
      const episode = network.scheduledCuts?.[row.cutId];
      // Never substitute a newer version or working draft for a missing pin.
      pins.set(row, episode?.id === row.episodeId ? loop(new Map([[episode.id, episode]]), [episode.id]) : () => null);
    }
    const format = programming.slots?.length ? clock(programming.timeZone) : null;
    let base, spans, cached;
    function segment(now) {
      if (!spans || (format && (now < base || now >= base + week))) {
        base = Math.floor(now / day) * day;
        spans = timeline(programming, format, base, Math.max(start, takeUntil));
      } else if (cached && now >= cached.start && now < cached.end) return cached;
      const index = spans.findLastIndex(span => span.start <= now);
      const prev = spans[index];
      if (prev && now < prev.end) return cached = prev;
      return cached = { start: prev?.end ?? start, end: spans[index+1]?.start ?? Infinity };
    }
    parent = now => {
      if (!Number.isFinite(now) || now < start || now >= 8640000000000000) return null;
      const span = segment(now);
      const play = span.row ? pins.get(span.row) ?? programs.get(span.row.episodeId) : fallback;
      const result = play(now, span.start);
      if (result && span.row?.cutId) result.cutId = span.row.cutId;
      if (result) result.end = Math.min(result.end, span.end);
      return result;
    };
    nextBoundary = now => format ? Math.min(segment(now).end, base + week) : segment(now).end;
  }
  // A missing, unplayable or unreviewed branch episode never airs: it falls back to the parent.
  const branches = (options.overlay === false ? [] : network.branches || [])
    .filter(branch => branch?.stationId === station.id && Number.isFinite(branch.start) && Number.isFinite(branch.end) && branch.end > branch.start)
    .map(branch => ({ branch, play: branchEpisode(episodes, branch) }))
    .filter(item => item.play);
  function activeAt(now) {
    let best = null;
    for (const item of branches) {
      if (now < item.branch.start || now >= item.branch.end) continue;
      if (!best || item.branch.start >= best.branch.start) best = item;
    }
    return best;
  }
  function nextStart(now) {
    let next = Infinity;
    for (const item of branches) if (item.branch.start > now && item.branch.start < next) next = item.branch.start;
    return next;
  }
  function at(now) {
    if (!Number.isFinite(now) || now < start || now >= 8640000000000000) return null;
    const hit = activeAt(now);
    if (hit) {
      const { branch, play } = hit;
      return {
        // Shift start back by the local offset so viewers/HLS compute branch
        // episode time from the divergence point while the window still begins at branch.start.
        episode: play.episode, start: branch.start - play.offsetMs, end: Math.min(branch.end, branch.start + play.length),
        branch: { pollId: branch.pollId, decisionId: branch.decisionId, optionId: branch.optionId, label: branch.label ?? null, parentEpisodeId: branch.parentEpisodeId }
      };
    }
    const result = parent(now);
    if (result) {
      // End the parent slot where the next branch interrupts it so guides and "up next" see the cut.
      const upcoming = nextStart(now);
      if (upcoming < result.end) result.end = upcoming;
    }
    return result;
  }
  at.parent = parent;
  if (nextBoundary) at.nextBoundary = nextBoundary;
  return at;
}

export function current(network, station, nowMs) {
  return schedule(network, station)(nowMs);
}

const escape = value => String(value).replace(/[^\x09\x0a\x0d\x20-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
const stamp = ms => new Date(Math.round(ms / 1000) * 1000).toISOString().slice(0, 19).replace(/\D/g, '') + ' +0000';

export function xmltv(network, startMs, endMs) {
  const stations = network.stations.filter(station => station.enabled);
  const rows = ['<?xml version="1.0" encoding="UTF-8"?>', '<tv generator-info-name="RizzTV">'];
  for (const station of stations) {
    rows.push(`  <channel id="${escape(station.id)}"><display-name>${escape(station.name)}</display-name><display-name>${escape(station.number)}</display-name></channel>`);
  }
  if (Number.isFinite(startMs) && Number.isFinite(endMs) && startMs < endMs) {
    for (const station of stations) {
      const at = schedule(network, station);
      let cursor = Math.max(startMs, station.start), last = -Infinity;
      while (cursor < endMs) {
        const slot = at(cursor);
        if (!slot && at.nextBoundary) {
          cursor = at.nextBoundary(cursor);
          continue;
        }
        if (!slot || slot.end <= cursor) break;
        cursor = slot.end;
        // Keep the first programme's full boundary, but never overlap a resumed parent with a branch.
        const begin = Math.max(slot.start, last);
        last = slot.end;
        const start = stamp(begin), stop = stamp(slot.end);
        if (start === stop) continue; // XMLTV cannot express subsecond intervals.
        rows.push(`  <programme start="${start}" stop="${stop}" channel="${escape(station.id)}"><title>${escape(slot.episode.title)}</title><category>${escape(slot.episode.kind)}</category></programme>`);
      }
    }
  }
  return [...rows, '</tv>'].join('\n');
}
