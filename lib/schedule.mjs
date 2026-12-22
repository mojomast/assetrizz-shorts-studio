// Compile once for repeated lookups against an immutable network snapshot.
export function schedule(network, station) {
  const entries = [];
  let cycle = 0;
  const anchor = station?.start;
  if (station?.enabled && Number.isSafeInteger(anchor)) {
    const episodes = new Map(network.episodes.map(ep => [ep.id, ep]));
    for (const id of station.playlist) {
      const episode = episodes.get(id);
      if (!episode?.lines?.length || !episode.lines.every(line => Number.isFinite(line.duration) && line.duration > 0)) continue;
      const length = Math.round(episode.lines.reduce((sum, line) => sum + line.duration, 0) * 1000);
      if (!length || !Number.isSafeInteger(cycle + length)) continue;
      entries.push({ episode, offset: cycle, length });
      cycle += length;
    }
  }
  return now => {
    if (!cycle || !Number.isFinite(now) || now < anchor) return null;
    const position = (now - anchor) % cycle;
    const entry = entries.findLast(item => item.offset <= position);
    const start = now - position + entry.offset;
    return { episode: entry.episode, start, end: start + entry.length };
  };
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
      let cursor = Math.max(startMs, station.start);
      while (cursor < endMs) {
        const slot = at(cursor);
        if (!slot || slot.end <= cursor) break;
        cursor = slot.end;
        const start = stamp(slot.start), stop = stamp(slot.end);
        if (start === stop) continue; // XMLTV cannot express subsecond intervals.
        rows.push(`  <programme start="${start}" stop="${stop}" channel="${escape(station.id)}"><title>${escape(slot.episode.title)}</title><category>${escape(slot.episode.kind)}</category></programme>`);
      }
    }
  }
  return [...rows, '</tv>'].join('\n');
}
