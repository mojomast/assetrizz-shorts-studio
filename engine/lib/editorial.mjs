// Shared by the control room, scheduler and renderer. Citations are inert text.
function check(ok, message) {
  if (!ok) throw new Error(`Editorial: ${message}`);
}

function field(value, limit, name) {
  check(typeof value === 'string' && value.length <= limit, `${name} must be text up to ${limit} characters`);
  return value.trim();
}

export function editorial(value) {
  if (value === undefined) return undefined;
  const mode = value?.mode;
  check(!Array.isArray(value) && ['fiction', 'satire', 'factual'].includes(mode), 'choose fiction, satire or factual');
  if (mode !== 'factual') return {mode};

  const {title = '', claims = []} = value;
  check(Array.isArray(claims) && claims.length <= 500, 'expected up to 500 claims');
  return {mode, title: field(title, 120, 'Title'), claims: Array.from(claims, (claim, i) => {
    check(claim && typeof claim === 'object' && !Array.isArray(claim), `invalid claim ${i+1}`);
    const {reviewed = false, source = ''} = claim;
    const text = field(claim.text, 240, 'Claim');
    const speaker = field(claim.speaker, 48, 'Speaker');
    check(text && speaker && typeof reviewed === 'boolean', `invalid claim ${i+1}`);
    return {speaker, text, source: field(source, 500, 'Source'), reviewed};
  })};
}

export function broadcastable(episode) {
  if (!episode) return false;
  let record;
  try { record = editorial(episode.editorial); } catch { return false; }
  if (record?.mode !== 'factual') return true;
  const {kind, title, lines, cast} = episode;
  return ['news', 'documentary'].includes(kind) && !!title && title === record.title &&
    Array.isArray(lines) && Array.isArray(cast) && lines.length > 0 && lines.length === record.claims.length &&
    record.claims.every((claim, i) => {
      const line = lines[i];
      return claim.reviewed && !!claim.source && claim.text === line?.text && claim.speaker === cast[line.speaker];
    });
}

export function disclosure(episode) {
  switch (episode?.editorial?.mode) {
    case 'factual': return 'FACTUAL · SYNTHETIC';
    case 'satire': return 'SATIRE · SYNTHETIC';
    default: return 'FICTION · SYNTHETIC';
  }
}

export function documentaryDisclosure(episode) {
  const mode = episode?.editorial?.mode;
  if (mode === 'factual') return disclosure(episode);
  if (episode?.kind === 'documentary' || mode === 'fiction') {
    return 'FICTIONAL DOCUMENTARY · SYNTHETIC';
  }
  return disclosure(episode);
}

export function coverageNotesForDocumentary() {
  return Object.freeze({
    maps: 'Hold map and archival inserts long enough to read labels.',
    interviews: 'Talking-head singles keep lower-thirds below the chin and inside the graphics safe area.',
    reconstructions: 'Historical reconstructions open wide, then cut to evidence inserts.',
  });
}
