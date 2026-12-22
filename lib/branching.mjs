// Interactive audience branching: shared schema, timing, outcome and overlay helpers.
// Pure module: imported by the server, the network validator and viewer-side schedule code.
import { broadcastable } from './editorial.mjs';

const idPattern = /^[a-zA-Z0-9_-]{1,64}$/;
const episodeIdPattern = /^[a-zA-Z0-9_-]{1,96}$/;
export const limits = { decisions: 8, options: 4, label: 80, title: 120, detail: 280, openSeconds: 86400 };

function check(ok, message) { if (!ok) throw new Error(message); }
function record(value) { return Boolean(value) && typeof value === 'object' && !Array.isArray(value); }

// Shape-only validation. Cross-episode existence and editorial status are checked
// by transact() once the whole network is known.
export function normalizeDecisions(value, lines, parentId) {
  if (value === undefined) return undefined;
  check(Array.isArray(value), 'Expected decisions array');
  if (!value.length) return undefined;
  check(value.length <= limits.decisions, `Expected up to ${limits.decisions} decisions`);
  const ids = new Set();
  return value.map((raw, index) => {
    check(record(raw), `Decision ${index + 1}: expected an object`);
    check(typeof raw.id === 'string' && idPattern.test(raw.id), `Decision ${index + 1}: invalid id`);
    check(!ids.has(raw.id), `Decision ${index + 1}: duplicate id ${raw.id}`);
    ids.add(raw.id);
    const where = `Decision ${raw.id}`;
    const out = { id: raw.id };
    for (const [key, max] of [['title', limits.title], ['detail', limits.detail]]) {
      if (raw[key] === undefined) continue;
      check(typeof raw[key] === 'string', `${where}: ${key} must be text`);
      const text = raw[key].trim();
      check(text.length <= max, `${where}: ${key} must be at most ${max} characters`);
      if (text) out[key] = text;
    }
    const at = raw.at;
    check(record(at), `${where}: expected at`);
    check(Number.isInteger(at.line) && at.line >= 0 && at.line < lines.length, `${where}: line must be within the episode`);
    check(at.offset === undefined || (Number.isFinite(at.offset) && at.offset >= 0), `${where}: offset must be a non-negative number of seconds`);
    if (at.offset !== undefined) check(at.offset < lines[at.line].duration, `${where}: offset must be inside line ${at.line + 1}`);
    out.at = { line: at.line, ...(at.offset ? { offset: at.offset } : {}) };
    check(Number.isInteger(raw.openSeconds) && raw.openSeconds >= 1 && raw.openSeconds <= limits.openSeconds,
      `${where}: openSeconds must be an integer from 1 to ${limits.openSeconds}`);
    out.openSeconds = raw.openSeconds;
    check(Array.isArray(raw.options) && raw.options.length >= 2 && raw.options.length <= limits.options,
      `${where}: expected 2–${limits.options} options`);
    const optionIds = new Set(), branchIds = new Set();
    out.options = raw.options.map((option, i) => {
      const label = `${where} option ${i + 1}`;
      check(record(option), `${label}: expected an object`);
      check(typeof option.id === 'string' && idPattern.test(option.id), `${label}: invalid id`);
      check(!optionIds.has(option.id), `${label}: duplicate id ${option.id}`);
      optionIds.add(option.id);
      check(typeof option.label === 'string' && option.label.trim() && option.label.trim().length <= limits.label,
        `${label}: label must be 1–${limits.label} characters`);
      check(typeof option.episodeId === 'string' && episodeIdPattern.test(option.episodeId), `${label}: invalid branch episode id`);
      check(option.episodeId !== parentId, `${label}: branch episode must differ from this episode`);
      check(!branchIds.has(option.episodeId), `${label}: duplicate branch episode ${option.episodeId}`);
      branchIds.add(option.episodeId);
      // Optional local start offset: a branch episode may share a prefix with the
      // parent and begin airing at its divergence point when the poll closes.
      check(option.offset === undefined || (Number.isFinite(option.offset) && option.offset >= 0),
        `${label}: offset must be a non-negative number of seconds`);
      return { id: option.id, label: option.label.trim(), episodeId: option.episodeId,
        ...(option.offset ? { offset: option.offset } : {}) };
    });
    if (raw.default !== undefined) {
      check(typeof raw.default === 'string' && optionIds.has(raw.default), `${where}: default must name one of its options`);
      out.default = raw.default;
    }
    return out;
  });
}

// Zero for missing, malformed or unplayable episodes, matching the loop rules in schedule.mjs.
export function episodeDurationMs(episode) {
  const lines = episode?.lines;
  if (!Array.isArray(lines) || !lines.length) return 0;
  let seconds = 0;
  for (const line of lines) {
    if (!Number.isFinite(line?.duration) || line.duration <= 0) return 0;
    seconds += line.duration;
  }
  const length = Math.round(seconds * 1000);
  return Number.isSafeInteger(length) && length > 0 ? length : 0;
}

// Episode-relative activation offset of a decision: complete lines before at.line plus at.offset.
export function decisionOffsetMs(episode, decision) {
  const index = decision?.at?.line;
  const lines = episode?.lines ?? [];
  if (!Number.isInteger(index) || index < 0 || index >= lines.length) return NaN;
  let seconds = decision.at.offset ?? 0;
  for (let i = 0; i < index; i++) {
    const duration = lines[i]?.duration;
    if (!Number.isFinite(duration)) return NaN;
    seconds += duration;
  }
  return Math.round(seconds * 1000);
}

export function findEpisode(episodes, id) {
  if (episodes instanceof Map) return episodes.get(id);
  return (episodes || []).find(episode => episode?.id === id);
}

// A branch can air only if its episode exists, is playable and passes editorial review.
// offsetMs trims a shared prefix locally; length is the remaining airtime.
export function branchEpisode(episodes, branch) {
  const episode = findEpisode(episodes, branch?.episodeId);
  if (!episode) return null;
  const length = episodeDurationMs(episode);
  if (!length || !broadcastable(episode)) return null;
  const offsetMs = branch?.offsetMs ?? 0;
  if (!Number.isFinite(offsetMs) || offsetMs < 0 || offsetMs >= length) return null;
  return { episode, length: length - offsetMs, offsetMs };
}

// Branch windows are server-managed wall-clock overlays stored on the network snapshot.
export function activeBranch(network, stationId, now) {
  const branches = network?.branches;
  if (!Array.isArray(branches) || !Number.isFinite(now)) return null;
  let best = null;
  for (const branch of branches) {
    if (branch?.stationId !== stationId || !Number.isFinite(branch.start) || !Number.isFinite(branch.end)) continue;
    if (now < branch.start || now >= branch.end) continue;
    if (!best || branch.start >= best.start) best = branch;
  }
  return best;
}

// Deterministic decision result.
// - Most votes wins; ties go to the earliest tied option in ballot order.
// - Zero votes uses the decision's default option when present.
// - If the chosen branch episode is unavailable, the default option is used when it is
//   available and different; otherwise no branch airs and the parent schedule continues.
export function resolveDecisionOutcome(poll, episodes) {
  const options = Array.isArray(poll?.options) ? poll.options : [];
  const count = option => Number.isFinite(option?.count) ? option.count : 0;
  const top = Math.max(0, ...options.map(count));
  let winner = null, basis = 'none';
  if (top > 0) {
    const tied = options.filter(option => count(option) === top);
    winner = tied[0].id;
    basis = tied.length > 1 ? 'tie' : 'votes';
  }
  const fallback = poll?.default ? options.find(option => option.id === poll.default) : null;
  const candidate = winner ? options.find(option => option.id === winner) : fallback;
  const available = option => Boolean(option) && Boolean(branchEpisode(episodes,
    { episodeId: option.episodeId, offsetMs: Math.round((option.offset ?? 0) * 1000) }));
  if (!candidate) return { winner: null, effective: null, episodeId: null, basis: 'none', fallbackFrom: null };
  if (available(candidate)) {
    return { winner, effective: candidate.id, episodeId: candidate.episodeId, basis: winner ? basis : 'default', fallbackFrom: null };
  }
  if (fallback && fallback.id !== candidate.id && available(fallback)) {
    return { winner, effective: fallback.id, episodeId: fallback.episodeId, basis: 'fallback', fallbackFrom: candidate.id };
  }
  return { winner, effective: null, episodeId: null, basis: 'unavailable', fallbackFrom: candidate.id };
}

// Compact description used by /api/tv/commands and docs.
export const decisionExample = {
  id: 'bridge',
  title: 'Cross the bridge?',
  detail: 'The audience chooses which path the story takes.',
  at: { line: 1, offset: 0.5 },
  openSeconds: 20,
  default: 'stay',
  options: [
    { id: 'cross', label: 'Cross the bridge', episodeId: 'pilot-bridge' },
    { id: 'stay', label: 'Stay on the shore', episodeId: 'pilot-shore' }
  ],
  // Optional option.offset (seconds) starts a branch at its divergence point when
  // the branch episode repeats a shared prefix from local time 0.
};
