// Pure HLS media-playlist parser and continuity validator for local RizzTV playout.
// It checks the RFC 8216 live-playlist invariants the encoder relies on:
// sequence numbering, discontinuities, target duration, live window length and
// PROGRAM-DATE-TIME ordering. No I/O and no FFmpeg dependency.

const INTEGER = /^\d+$/;

function intTag(line) {
  const value = line.slice(line.indexOf(':') + 1).trim();
  return INTEGER.test(value) ? Number(value) : null;
}

export function parsePlaylist(text) {
  const errors = [];
  const segments = [];
  const info = {
    version: null, targetDuration: null, mediaSequence: null, discontinuitySequence: null,
    independentSegments: false, ended: false, unknownTags: [],
  };
  if (typeof text !== 'string' || !text.trim()) {
    return { info, segments, errors: ['Playlist is empty'] };
  }
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines[0] !== '#EXTM3U') errors.push('Playlist must start with #EXTM3U');
  let pendingDuration = null, pendingPdt = null, pendingDiscontinuity = false, pendingUri = false;
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith('#')) {
      if (pendingUri) {
        errors.push(`Missing segment URI before ${line.slice(0, 40)}`);
        pendingUri = false;
      }
      if (line.startsWith('#EXT-X-VERSION:')) {
        const value = intTag(line);
        if (value === null) errors.push(`Invalid EXT-X-VERSION: ${line}`);
        else info.version = value;
      } else if (line.startsWith('#EXT-X-TARGETDURATION:')) {
        const value = intTag(line);
        if (value === null || value <= 0) errors.push(`Invalid EXT-X-TARGETDURATION: ${line}`);
        else if (info.targetDuration !== null) errors.push('Duplicate EXT-X-TARGETDURATION');
        else info.targetDuration = value;
      } else if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) {
        const value = intTag(line);
        if (value === null) errors.push(`Invalid EXT-X-MEDIA-SEQUENCE: ${line}`);
        else if (info.mediaSequence !== null) errors.push('Duplicate EXT-X-MEDIA-SEQUENCE');
        else info.mediaSequence = value;
      } else if (line.startsWith('#EXT-X-DISCONTINUITY-SEQUENCE:')) {
        const value = intTag(line);
        if (value === null) errors.push(`Invalid EXT-X-DISCONTINUITY-SEQUENCE: ${line}`);
        else if (info.discontinuitySequence !== null) errors.push('Duplicate EXT-X-DISCONTINUITY-SEQUENCE');
        else info.discontinuitySequence = value;
      } else if (line === '#EXT-X-INDEPENDENT-SEGMENTS') {
        info.independentSegments = true;
      } else if (line === '#EXT-X-ENDLIST') {
        info.ended = true;
      } else if (line === '#EXT-X-DISCONTINUITY') {
        if (pendingDuration !== null) errors.push('EXT-X-DISCONTINUITY inside EXTINF block');
        pendingDiscontinuity = true;
      } else if (line.startsWith('#EXT-X-PROGRAM-DATE-TIME:')) {
        const raw = line.slice('#EXT-X-PROGRAM-DATE-TIME:'.length).trim();
        const ms = Date.parse(raw);
        if (!Number.isFinite(ms)) errors.push(`Invalid EXT-X-PROGRAM-DATE-TIME: ${raw}`);
        else pendingPdt = { raw, ms };
      } else if (line.startsWith('#EXTINF:')) {
        if (pendingDuration !== null) errors.push('Duplicate EXTINF before segment URI');
        const value = line.slice('#EXTINF:'.length).split(',')[0].trim();
        const duration = Number(value);
        if (!Number.isFinite(duration) || duration <= 0) errors.push(`Invalid EXTINF duration: ${line}`);
        else pendingDuration = duration;
        pendingUri = true;
      } else {
        info.unknownTags.push(line.split(':')[0]);
      }
      continue;
    }
    // A URI line.
    if (!pendingUri) {
      errors.push(`Unexpected URI without EXTINF: ${line}`);
      continue;
    }
    const duration = pendingDuration;
    segments.push({
      uri: line, duration, programDateTime: pendingPdt?.raw ?? null, programDateTimeMs: pendingPdt?.ms ?? null,
      discontinuityBefore: pendingDiscontinuity,
    });
    pendingDuration = pendingPdt = pendingUri = null;
    pendingDiscontinuity = false;
  }
  if (pendingUri) errors.push('EXTINF without a segment URI');
  if (pendingDiscontinuity) errors.push('Dangling EXT-X-DISCONTINUITY at end of playlist');
  return { info, segments, errors };
}

export function validatePlaylist(text, previous = null, options = {}) {
  const parsed = parsePlaylist(text);
  const errors = [...parsed.errors];
  const { info, segments } = parsed;
  if (info.targetDuration === null) errors.push('Missing EXT-X-TARGETDURATION');
  if (info.mediaSequence === null) errors.push('Missing EXT-X-MEDIA-SEQUENCE');
  if (info.discontinuitySequence === null) errors.push('Missing EXT-X-DISCONTINUITY-SEQUENCE');
  if (!segments.length) errors.push('Playlist has no media segments');
  const mediaSequence = info.mediaSequence ?? 0;
  const discontinuitySequence = info.discontinuitySequence ?? 0;
  const targetDuration = info.targetDuration ?? 0;
  if (segments.length && targetDuration > 0) {
    let total = 0;
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i];
      total += segment.duration;
      if (segment.duration > targetDuration + 0.0005 || Math.round(segment.duration) > targetDuration) {
        errors.push(`Segment ${segment.uri} duration ${segment.duration}s exceeds target duration ${targetDuration}s`);
      }
      const match = /^(\d+)\.ts$/.exec(segment.uri);
      if (!match) errors.push(`Unexpected segment URI: ${segment.uri}`);
      else if (Number(match[1]) !== mediaSequence + i) {
        errors.push(`Segment URI ${segment.uri} breaks sequence continuity (expected ${mediaSequence + i}.ts)`);
      }
      if (!segment.programDateTimeMs) errors.push(`Segment ${segment.uri} has no valid EXT-X-PROGRAM-DATE-TIME`);
      if (i > 0 && !segment.discontinuityBefore) errors.push(`Segment ${segment.uri} is missing EXT-X-DISCONTINUITY`);
      if (i === 0 && segment.discontinuityBefore) errors.push(`Unexpected leading EXT-X-DISCONTINUITY before ${segment.uri}`);
      if (i > 0) {
        const prev = segments[i - 1];
        if (segment.programDateTimeMs && prev.programDateTimeMs) {
          if (segment.programDateTimeMs <= prev.programDateTimeMs) {
            errors.push(`PROGRAM-DATE-TIME is not increasing at ${segment.uri}`);
          } else if (segment.programDateTimeMs - prev.programDateTimeMs + 50 < prev.duration * 1000) {
            errors.push(`PROGRAM-DATE-TIME overlaps previous segment at ${segment.uri}`);
          }
        }
      }
    }
    if (!options.ignoreWindow && total + 1e-6 < 3 * targetDuration) {
      errors.push(`Live window ${total.toFixed(3)}s is shorter than 3× target duration (${3 * targetDuration}s)`);
    }
    if (discontinuitySequence > mediaSequence) {
      errors.push(`Discontinuity sequence ${discontinuitySequence} is ahead of media sequence ${mediaSequence}`);
    }
  }
  if (previous) {
    const prevMedia = previous.mediaSequence ?? 0;
    const prevDiscontinuity = previous.discontinuitySequence ?? 0;
    const prevLast = previous.lastSequence ?? null;
    if (mediaSequence < prevMedia) errors.push(`Media sequence regressed from ${prevMedia} to ${mediaSequence}`);
    if (discontinuitySequence < prevDiscontinuity) {
      errors.push(`Discontinuity sequence regressed from ${prevDiscontinuity} to ${discontinuitySequence}`);
    }
    if (mediaSequence === prevMedia) {
      if (discontinuitySequence !== prevDiscontinuity) {
        errors.push('Discontinuity sequence changed without a media sequence advance');
      }
    } else if (mediaSequence > prevMedia) {
      const removed = mediaSequence - prevMedia;
      const advanced = discontinuitySequence - prevDiscontinuity;
      // Every adjacent pair in this playlist is a discontinuity, so removing
      // one leading segment advances the discontinuity sequence by one.
      if (advanced !== removed) {
        errors.push(`Discontinuity sequence advanced by ${advanced} for ${removed} removed segments`);
      }
    }
    if (previous.targetDuration != null && info.targetDuration != null && info.targetDuration !== previous.targetDuration) {
      errors.push(`Target duration changed from ${previous.targetDuration} to ${info.targetDuration}`);
    }
    const lastSequence = segments.length ? mediaSequence + segments.length - 1 : null;
    if (prevLast != null && lastSequence != null && lastSequence < prevLast) {
      errors.push(`Last media sequence regressed from ${prevLast} to ${lastSequence}`);
    }
  }
  const lastSequence = segments.length ? mediaSequence + segments.length - 1 : null;
  const totalDuration = segments.reduce((sum, segment) => sum + segment.duration, 0);
  const pdt = segments.map(segment => segment.programDateTimeMs).filter(Number.isFinite);
  return {
    ok: errors.length === 0, errors, version: info.version, targetDuration, mediaSequence,
    discontinuitySequence, lastSequence, firstSequence: segments.length ? mediaSequence : null,
    segments: segments.map(segment => ({
      uri: segment.uri, duration: segment.duration, programDateTime: segment.programDateTime,
      discontinuityBefore: segment.discontinuityBefore,
    })),
    totalDuration, windowSeconds: totalDuration, windowOk: totalDuration + 1e-6 >= 3 * targetDuration,
    programDateTimeFirst: pdt.length ? pdt[0] : null, programDateTimeLast: pdt.length ? pdt.at(-1) : null,
    independentSegments: info.independentSegments,
  };
}

// Convenience helper for callers that keep the previous playlist text.
export function playlistTransition(previousText, nextText) {
  const previous = previousText ? validatePlaylist(previousText) : null;
  return validatePlaylist(nextText, previous);
}
