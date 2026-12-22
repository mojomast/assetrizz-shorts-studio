import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { activeBranch, branchEpisode, decisionOffsetMs, resolveDecisionOutcome } from "../lib/branching.mjs";
import { schedule as compileSchedule } from "../lib/schedule.mjs";

const prefix = "/api/audience/";
const readActions = new Set(["state", "control", "status"]);
const actions = new Set(["state", "control", "chat", "moderate", "poll", "vote", "close", "cancel", "arm", "status"]);
const active = poll => poll?.status === "open" || poll?.status === "failed";

function ballot(poll, viewer) {
  if (!poll) return null;
  const { votes, ...result } = poll;
  return { ...result, choice: votes[viewer] ?? null };
}

function newDecisionPoll({ episode, decision, episodes, openedAt, expiresAt, slotStart, armedBy }) {
  return {
    id: randomUUID(),
    kind: "decision",
    decisionId: decision.id,
    parentEpisodeId: episode.id,
    parentTitle: episode.title,
    slotStart: slotStart ?? null,
    armedBy,
    title: decision.title || "Audience decision",
    detail: decision.detail || "",
    default: decision.default ?? null,
    options: decision.options.map(option => ({
      id: option.id,
      label: option.label,
      episodeId: option.episodeId,
      offset: option.offset ?? 0,
      title: episodes.find(e => e.id === option.episodeId)?.title ?? option.episodeId,
      count: 0
    })),
    status: "open",
    openedAt,
    expiresAt,
    votes: {},
    winner: null,
    effective: null,
    basis: null,
    outcome: null,
    branch: null,
    committed: false,
    closedAt: null
  };
}

export function createAudience(dataDir, getNetwork, commitWinner, options = {}) {
  const commitDecision = options.commitDecision ?? (() => null);
  mkdirSync(dataDir, { recursive: true });
  const file = join(dataDir, "audience.json");
  let state = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {
    key: randomBytes(32).toString("hex"), rooms: []
  };
  // Older snapshots have neither occurrence history nor an explicit arm log.
  state = {
    ...state,
    rooms: (state.rooms || []).map(room => ({
      messages: [], poll: null, ...room, occurrences: room.occurrences || [], armed: room.armed || []
    }))
  };
  function save(next) {
    writeFileSync(file + ".tmp", JSON.stringify(next), { mode: 0o600 });
    renameSync(file + ".tmp", file);
    state = next;
  }
  if (!existsSync(file)) save(state);

  function viewerId(req, res) {
    const sign = id => createHmac("sha256", state.key).update(id).digest("hex");
    const match = req.headers.cookie?.match(/(?:^|;\s*)tv_viewer=([a-f0-9]{32})\.([a-f0-9]{64})(?:;|$)/);
    if (match && match[2] === sign(match[1])) return match[1];
    const id = randomBytes(16).toString("hex");
    res.setHeader("Set-Cookie", `tv_viewer=${id}.${sign(id)}; Path=/api/audience/; HttpOnly; SameSite=Strict; Max-Age=31536000${req.socket?.encrypted ? "; Secure" : ""}`);
    return null;
  }

  function roomFor(stationId) {
    return state.rooms.find(r => r.stationId === stationId) ?? { stationId, messages: [], poll: null, occurrences: [], armed: [] };
  }
  function withOccurrence(room, occurrence) {
    const occurrences = [...(room.occurrences || []).filter(o => o.key !== occurrence.key), occurrence];
    return { ...room, occurrences: occurrences.slice(-80) };
  }
  function withOccurrenceUpdate(room, pollId, patch) {
    return { ...room, occurrences: (room.occurrences || []).map(o => o.pollId === pollId ? { ...o, ...patch } : o) };
  }
  function hasOccurrence(room, key) {
    return (room.occurrences || []).some(o => o.key === key);
  }

  // Manual whole-episode polls: unchanged contract. A failed schedule leaves the
  // ballot closed until an operator retries the same poll ID or cancels it.
  function finishManual(room, closeAt) {
    const poll = room.poll;
    const best = poll.options.reduce((a, b) => b.count > a.count ? b : a);
    const closed = { ...poll, winner: best.count ? best.id : null, status: best.count ? "failed" : "closed", closedAt: poll.closedAt ?? closeAt };
    let next = { ...room, poll: closed };
    put(next);
    if (!best.count) return next;
    try {
      commitWinner(room.stationId, best.id, poll.id);
    } catch {
      return next;
    }
    next = { ...next, poll: { ...closed, status: "closed" } };
    put(next);
    return next;
  }

  // Decision polls resolve a winner, optionally fall back to the default branch when
  // the chosen episode is unavailable, then commit the branch window and canon receipt.
  // The commit callback is idempotent by poll ID, so a retry (or startup replay) is safe.
  function finishDecision(room, closeAt) {
    const poll = room.poll;
    let outcome;
    if (poll.status === "failed" && poll.outcome) {
      outcome = poll.outcome;
    } else {
      const network = getNetwork();
      const episodes = network.episodes || [];
      const resolved = resolveDecisionOutcome(poll, episodes);
      const option = resolved.effective ? poll.options.find(o => o.id === resolved.effective) : null;
      const offsetMs = Math.round((option?.offset ?? 0) * 1000);
      const play = resolved.episodeId ? branchEpisode(episodes, { episodeId: resolved.episodeId, offsetMs }) : null;
      outcome = {
        winner: resolved.winner ?? null,
        effective: play ? resolved.effective : null,
        basis: resolved.basis,
        fallbackFrom: resolved.fallbackFrom ?? null,
        optionId: play ? resolved.effective : null,
        episodeId: play ? resolved.episodeId : null,
        episodeTitle: play ? play.episode.title : null,
        label: play ? option?.label ?? null : null,
        branchOffsetMs: play ? play.offsetMs : null,
        branchStart: play ? closeAt : null,
        branchEnd: play ? closeAt + play.length : null
      };
    }
    const hasBranch = Boolean(outcome.episodeId);
    const closing = {
      ...poll,
      status: hasBranch ? "failed" : "closed",
      closedAt: poll.closedAt ?? closeAt,
      winner: outcome.winner,
      effective: outcome.effective ?? null,
      basis: outcome.basis,
      outcome,
      committed: !hasBranch
    };
    let next = withOccurrenceUpdate({ ...room, poll: closing }, poll.id, {
      status: hasBranch ? "failed" : "closed", closedAt: closing.closedAt, winner: outcome.winner,
      effective: outcome.effective ?? null, basis: outcome.basis, episodeId: outcome.episodeId ?? null,
      branchStart: outcome.branchStart, branchEnd: outcome.branchEnd
    });
    put(next);
    if (!hasBranch) return next;
    try {
      const result = commitDecision({
        stationId: room.stationId, pollId: poll.id, decisionId: poll.decisionId,
        parentEpisodeId: poll.parentEpisodeId, optionId: outcome.optionId, label: outcome.label,
        episodeId: outcome.episodeId,
        ...(outcome.branchOffsetMs ? { offsetMs: outcome.branchOffsetMs } : {}),
        start: outcome.branchStart, end: outcome.branchEnd
      });
      const branchOffsetMs = result?.offsetMs ?? outcome.branchOffsetMs ?? 0;
      const branch = {
        episodeId: result?.episodeId ?? outcome.episodeId,
        ...(branchOffsetMs ? { offsetMs: branchOffsetMs } : {}),
        start: result?.start ?? outcome.branchStart,
        end: result?.end ?? outcome.branchEnd
      };
      next = withOccurrenceUpdate({ ...next, poll: { ...closing, status: "closed", committed: true, branch } }, poll.id, { status: "closed", branch });
      put(next);
      return next;
    } catch {
      return next;
    }
  }

  function finish(room, closeAt = Date.now()) {
    if (!room.poll) return room;
    return room.poll.kind === "decision" ? finishDecision(room, closeAt) : finishManual(room, closeAt);
  }

  function retryFailedDecisions() {
    for (const snapshot of [...state.rooms]) {
      if (snapshot.poll?.kind !== "decision" || snapshot.poll.status !== "failed" || !snapshot.poll.outcome?.episodeId) continue;
      const room = state.rooms.find(r => r.stationId === snapshot.stationId);
      if (room) finishDecision(room, room.poll.closedAt ?? Date.now());
    }
  }

  function expire(now) {
    for (const snapshot of [...state.rooms]) {
      const room = state.rooms.find(r => r.stationId === snapshot.stationId);
      if (room?.poll?.status === "open" && room.poll.expiresAt <= now) finish(room, room.poll.expiresAt);
    }
  }

  // Was the station already busy with this poll at the logical activation instant?
  function pollBlocksAt(poll, at) {
    if (!poll) return false;
    if (at < (poll.openedAt ?? -Infinity)) return false;
    if (poll.status === "open" || poll.status === "failed") return true;
    return at < (poll.closedAt ?? poll.expiresAt ?? -Infinity);
  }

  // Activate decisions whose parent play is on air at `now`. Logical timestamps are used
  // throughout: a late timer tick still opens at activateAt and, if the whole window was
  // skipped in one step, closes at its own expiry so the outcome stays deterministic.
  function activateDue(now, { startup = false } = {}) {
    const network = getNetwork();
    for (const station of (network.stations || []).filter(s => s.enabled)) {
      const at = compileSchedule(network, station, { overlay: false });
      const slot = at(now);
      if (!slot?.episode?.decisions?.length) continue;
      const episode = slot.episode;
      const decisions = episode.decisions
        .map((decision, index) => ({ decision, index, offset: decisionOffsetMs(episode, decision) }))
        .filter(entry => Number.isFinite(entry.offset))
        .sort((a, b) => a.offset - b.offset || a.index - b.index);
      for (const { decision, offset } of decisions) {
        const activateAt = slot.start + offset;
        if (activateAt >= slot.end) continue; // This airing is truncated before the decision point.
        const expiresAt = Math.min(activateAt + decision.openSeconds * 1000, slot.end);
        const key = `${episode.id}:${slot.start}:${decision.id}`;
        if (hasOccurrence(roomFor(station.id), key)) continue;
        if (activateAt > now) continue;
        let room = roomFor(station.id);
        if (startup && expiresAt <= now) {
          put(withOccurrence(room, { key, episodeId: episode.id, decisionId: decision.id, slotStart: slot.start, status: "skipped", reason: "missed", openedAt: activateAt, expiresAt, armedBy: "scheduled" }));
          continue;
        }
        const fresh = getNetwork();
        // Blocked if a branch or poll occupied the logical activation instant, or if a
        // poll/branch is active right now (a stalled loop must never replace a live poll).
        const branch = activeBranch(fresh, station.id, activateAt) ?? activeBranch(fresh, station.id, now);
        const poll = pollBlocksAt(room.poll, activateAt) || active(room.poll);
        if (branch || poll) {
          put(withOccurrence(room, { key, episodeId: episode.id, decisionId: decision.id, slotStart: slot.start, status: "skipped", reason: branch ? "branch-active" : "poll-active", openedAt: activateAt, expiresAt, armedBy: "scheduled" }));
          continue;
        }
        const next = newDecisionPoll({ episode, decision, episodes: fresh.episodes || [], openedAt: activateAt, expiresAt, slotStart: slot.start, armedBy: "scheduled" });
        room = withOccurrence(room, { key, episodeId: episode.id, decisionId: decision.id, slotStart: slot.start, status: "open", pollId: next.id, openedAt: activateAt, expiresAt, armedBy: "scheduled" });
        room = { ...room, poll: next };
        put(room);
        if (expiresAt <= now) finish(room, expiresAt);
      }
    }
  }

  // Earliest future decision activation for a station, scanning parent plays only.
  function nextActivationFor(network, station, now) {
    if (!station?.enabled || !Number.isSafeInteger(station.start)) return null;
    if (!(network.episodes || []).some(episode => episode.decisions?.length)) return null;
    let at;
    try { at = compileSchedule(network, station, { overlay: false }); } catch { return null; }
    const room = roomFor(station.id);
    const limit = now + 86400000;
    let cursor = now;
    let slot = at(cursor);
    for (let guard = 0; guard < 1000 && cursor <= limit; guard++) {
      if (!slot) {
        if (typeof at.nextBoundary !== "function") return null;
        const boundary = at.nextBoundary(cursor);
        if (!Number.isFinite(boundary) || boundary <= cursor) return null;
        cursor = boundary;
        slot = at(cursor);
        continue;
      }
      let best = null;
      for (const decision of slot.episode.decisions || []) {
        const offset = decisionOffsetMs(slot.episode, decision);
        if (!Number.isFinite(offset)) continue;
        const activateAt = slot.start + offset;
        if (activateAt >= slot.end || activateAt <= now) continue;
        if (hasOccurrence(room, `${slot.episode.id}:${slot.start}:${decision.id}`)) continue;
        if (!best || activateAt < best.activateAt) best = {
          activateAt, expiresAt: Math.min(activateAt + decision.openSeconds * 1000, slot.end),
          episodeId: slot.episode.id, decisionId: decision.id, slotStart: slot.start
        };
      }
      if (best) return best;
      if (!Number.isFinite(slot.end) || slot.end <= cursor) return null;
      cursor = slot.end;
      if (cursor > limit) return null;
      slot = at(cursor);
    }
    return null;
  }

  let timer;
  function reschedule(now = Date.now()) {
    clearTimeout(timer);
    const network = getNetwork();
    const times = [];
    for (const room of state.rooms) if (room.poll?.status === "open") times.push(room.poll.expiresAt);
    for (const station of network.stations || []) {
      if (!station.enabled) continue;
      const next = nextActivationFor(network, station, now);
      if (next) times.push(next.activateAt);
    }
    if (!times.length) return;
    const next = Math.min(...times);
    timer = setTimeout(() => {
      try { reconcile(Date.now()); } catch (err) { console.error("Audience expiry:", err); }
      reschedule();
    }, Math.max(1, next - now)).unref();
  }

  function put(room) {
    save({ ...state, rooms: [...state.rooms.filter(r => r.stationId !== room.stationId), room] });
    reschedule();
  }

  function reconcile(now = Date.now(), { startup = false } = {}) {
    if (startup) retryFailedDecisions();
    expire(now);
    activateDue(now, { startup });
    reschedule(now);
  }

  function branchView(network, stationId, now) {
    const branch = activeBranch(network, stationId, now);
    if (!branch) return null;
    const play = branchEpisode(network.episodes || [], branch);
    if (!play) return null;
    return { ...branch, episodeTitle: play.episode.title, remainingMs: Math.max(0, Math.min(branch.end, branch.start + play.length) - now) };
  }

  reconcile(Date.now(), { startup: true });

  const handler = async (req, res, url, body, operator) => {
    if (!url.pathname.startsWith(prefix)) return false;
    const action = url.pathname.slice(prefix.length);
    const send = (code, payload) => {
      res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(payload));
      return true;
    };
    const error = (code, message) => send(code, { error: message });
    const read = readActions.has(action);
    if (!actions.has(action)) return error(404, "Unknown action.");
    if (req.method !== (read ? "GET" : "POST")) return error(405, "Wrong method.");
    if (!["state", "chat", "vote"].includes(action) && !operator) return error(403, "Operator access required.");
    if (!read && (!body || typeof body !== "object" || Array.isArray(body))) return error(400, "Expected a JSON object.");

    try {
      const now = Date.now();
      reconcile(now);
      const network = getNetwork();
      const { stations, episodes } = network;
      const control = action === "control";
      const stationId = read ? url.searchParams.get("stationId") ?? stations[0]?.id : body.stationId;
      const catalog = control ? {
        stations: stations.map(({ id, name }) => ({ id, name })),
        episodes: episodes.map(({ id, title }) => ({ id, title })),
        decisions: episodes.flatMap(episode => (episode.decisions || []).map(decision => ({
          episodeId: episode.id, episodeTitle: episode.title, decisionId: decision.id,
          title: decision.title || "Audience decision", detail: decision.detail || "",
          openSeconds: decision.openSeconds,
          options: decision.options.map(({ id, label, episodeId }) => ({ id, label, episodeId }))
        })))
      } : {};
      if (control && !stations.length) return send(200, catalog);
      if (!stations.some(s => s.id === stationId)) return error(404, "Unknown station.");
      const room = roomFor(stationId);
      const { messages, poll } = room;
      const viewer = ["state", "chat", "vote"].includes(action) ? viewerId(req, res) : null;
      if (action === "status") {
        return send(200, {
          stationId, now, poll: ballot(room.poll, null), branch: branchView(network, stationId, now),
          nextActivation: nextActivationFor(network, stations.find(s => s.id === stationId), now),
          armed: (room.armed || []).map(entry => {
            const occurrence = (room.occurrences || []).find(o => o.pollId === entry.pollId);
            return {
              ...entry, pollActive: room.poll?.id === entry.pollId,
              outcome: occurrence ? {
                status: occurrence.status, winner: occurrence.winner ?? null, effective: occurrence.effective ?? null,
                episodeId: occurrence.episodeId ?? null, branchStart: occurrence.branchStart ?? null,
                branchEnd: occurrence.branchEnd ?? null, reason: occurrence.reason ?? null
              } : null
            };
          }),
          occurrences: room.occurrences || []
        });
      }
      if (read) {
        return send(200, {
          ...catalog, stationId, now, poll: ballot(poll, viewer), branch: branchView(network, stationId, now),
          messages: messages.filter(m => control || m.approved).map(({ viewer, ...message }) => message)
        });
      }
      if ((action === "chat" || action === "vote") && !viewer) return error(403, "Enable cookies and refresh the station.");
      if (action === "chat") {
        const text = typeof body.text === "string" && body.text.trim();
        const name = typeof body.name === "string" && body.name.trim() || "Guest";
        if (!text || text.length > 240 || name.length > 32) return error(400, "Use 1–240 characters and a name of at most 32 characters.");
        const queue = messages.filter(m => !m.approved);
        if (queue.length >= 100 || queue.filter(m => m.viewer === viewer).length >= 3) return error(429, "Please wait for moderation.");
        const message = { id: randomUUID(), name, text, viewer, approved: false, createdAt: Date.now() };
        put({ ...room, messages: [...messages, message] });
        return send(202, { id: message.id, pending: true });
      }
      if (action === "moderate") {
        const message = messages.find(m => m.id === body.messageId);
        if (!message) return error(404, "Message not found.");
        if (!["approve", "remove"].includes(body.decision)) return error(400, "Choose approve or remove.");
        const keep = messages.filter(m => m !== message);
        if (body.decision === "approve") {
          if (message.approved) return error(409, "Already approved.");
          const first = keep.findIndex(m => m.approved);
          if (keep.filter(m => m.approved).length >= 50) keep.splice(first, 1);
          keep.push({ ...message, approved: true });
        }
        put({ ...room, messages: keep });
        return send(200, { ok: true });
      }
      if (action === "poll") {
        if (active(poll)) return error(409, "Finish or cancel the current poll first.");
        const { episodeIds, seconds } = body;
        if (!Number.isInteger(seconds) || seconds < 1 || seconds > 86400) return error(400, "Use a duration of 1–86400 seconds.");
        if (!Array.isArray(episodeIds) || episodeIds.length < 2 || episodeIds.length > 8 || new Set(episodeIds).size !== episodeIds.length) return error(400, "Choose 2–8 different episodes.");
        const choices = episodeIds.map(id => episodes.find(e => e.id === id));
        if (choices.includes(undefined)) return error(400, "Unknown episode.");
        const options = choices.map(({ id, title }) => ({ id, title, count: 0 }));
        const next = { id: randomUUID(), kind: "manual", options, status: "open", openedAt: now, expiresAt: now + seconds * 1000, votes: {} };
        put({ ...room, poll: next });
        return send(201, { poll: ballot(next, null) });
      }
      if (action === "arm") {
        const station = stations.find(s => s.id === stationId);
        if (!station?.enabled) return error(409, "Station unavailable.");
        const { episodeId, decisionId, seconds } = body;
        if (typeof decisionId !== "string" || !decisionId) return error(400, "Choose a decisionId.");
        let episode, decision;
        if (episodeId !== undefined) {
          episode = episodes.find(e => e.id === episodeId);
          if (!episode) return error(404, "Unknown episode.");
          decision = episode.decisions?.find(d => d.id === decisionId);
          if (!decision) return error(404, "Decision not found on this episode.");
        } else {
          const matches = episodes.flatMap(e => (e.decisions || []).filter(d => d.id === decisionId).map(d => ({ episode: e, decision: d })));
          if (!matches.length) return error(404, "Decision not found.");
          if (matches.length > 1) return error(400, "Specify episodeId for this decision.");
          ({ episode, decision } = matches[0]);
        }
        if (active(poll)) return error(409, "Finish or cancel the current poll first.");
        if (activeBranch(network, stationId, now)) return error(409, "A branch is already airing on this station.");
        const duration = seconds ?? decision.openSeconds;
        if (!Number.isInteger(duration) || duration < 1 || duration > 86400) return error(400, "Use a duration of 1–86400 seconds.");
        const next = newDecisionPoll({ episode, decision, episodes, openedAt: now, expiresAt: now + duration * 1000, slotStart: null, armedBy: "manual" });
        const armed = { pollId: next.id, episodeId: episode.id, decisionId: decision.id, armedAt: now };
        const occurrence = { key: `arm:${next.id}`, episodeId: episode.id, decisionId: decision.id, slotStart: null, status: "open", pollId: next.id, openedAt: now, expiresAt: next.expiresAt, armedBy: "manual" };
        put({ ...room, poll: next, armed: [...(room.armed || []), armed].slice(-20), occurrences: [...(room.occurrences || []), occurrence].slice(-80) });
        return send(201, { poll: ballot(next, null) });
      }
      if (!active(poll) || poll.id !== body.pollId) return error(409, "Poll is no longer active.");
      if (action === "vote") {
        if (poll.status !== "open" || poll.expiresAt <= now) return error(409, "Voting has ended.");
        if (Object.hasOwn(poll.votes, viewer)) return error(409, "You already voted.");
        const option = body.optionId !== undefined
          ? poll.options.find(o => o.id === body.optionId)
          : poll.options.find(o => (o.episodeId ?? o.id) === body.episodeId);
        if (!option) return error(400, poll.kind === "decision" ? "Choose an option on the ballot." : "Choose an episode on the ballot.");
        const next = structuredClone(room);
        next.poll.options.find(o => o.id === option.id).count++;
        next.poll.votes[viewer] = option.id;
        put(next);
        return send(200, { ok: true });
      }
      if (action === "cancel") {
        const cancelled = { ...poll, status: "cancelled", closedAt: now, winner: null, effective: null, branch: null };
        put(withOccurrenceUpdate({ ...room, poll: cancelled }, poll.id, { status: "cancelled", closedAt: now }));
        return send(200, { ok: true });
      }
      const finished = finish(room, now);
      if (finished.poll.status === "failed") return error(409, "Scheduling failed. Retry or cancel.");
      return send(200, { ok: true, poll: ballot(finished.poll, null) });
    } catch (err) {
      console.error("Audience request:", err);
      return error(500, "Audience service unavailable.");
    }
  };
  handler.close = () => clearTimeout(timer);
  return handler;
}
