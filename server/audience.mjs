import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const prefix = "/api/audience/";
const active = poll => poll?.status === "open" || poll?.status === "failed";

function ballot(poll, viewer) {
  if (!poll) return null;
  const { votes, ...result } = poll;
  return { ...result, choice: votes[viewer] ?? null };
}

export function createAudience(dataDir, getNetwork, commitWinner) {
  mkdirSync(dataDir, { recursive: true });
  const file = join(dataDir, "audience.json");
  let state = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {
    key: randomBytes(32).toString("hex"), rooms: []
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

  // Store the closed ballot before crossing the scheduler boundary. On failure
  // an operator can retry the same poll ID, but no more votes can arrive.
  function finish(room) {
    const poll = room.poll;
    const best = poll.options.reduce((a, b) => b.count > a.count ? b : a);
    poll.winner = best.count ? best.id : null;
    poll.status = best.count ? "failed" : "closed";
    poll.closedAt ??= Date.now();
    put(room);
    if (!best.count) return;
    try {
      commitWinner(room.stationId, best.id, poll.id);
    } catch {
      return;
    }
    put({ ...room, poll: { ...poll, status: "closed" } });
  }

  let timer;
  function schedule() {
    clearTimeout(timer);
    const deadlines = state.rooms.filter(r => r.poll?.status === "open").map(r => r.poll.expiresAt);
    if (!deadlines.length) return;
    timer = setTimeout(() => {
      try { expire(); } catch (err) { console.error("Audience expiry:", err); }
      schedule();
    }, Math.max(50, Math.min(...deadlines) - Date.now())).unref();
  }
  function put(room) {
    save({ ...state, rooms: [...state.rooms.filter(r => r.stationId !== room.stationId), room] });
    schedule();
  }
  function expire() {
    for (const room of state.rooms) {
      if (room.poll?.status === "open" && room.poll.expiresAt <= Date.now()) finish(structuredClone(room));
    }
  }
  schedule();

  return async (req, res, url, body, operator) => {
    if (!url.pathname.startsWith(prefix)) return false;
    const action = url.pathname.slice(prefix.length);
    const send = (code, payload) => {
      res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(payload));
      return true;
    };
    const error = (code, message) => send(code, { error: message });
    const read = action === "state" || action === "control";
    if (!["state", "control", "chat", "moderate", "poll", "vote", "close", "cancel"].includes(action)) return error(404, "Unknown action.");
    if (req.method !== (read ? "GET" : "POST")) return error(405, "Wrong method.");
    if (!["state", "chat", "vote"].includes(action) && !operator) return error(403, "Operator access required.");
    if (!read && (!body || typeof body !== "object" || Array.isArray(body))) return error(400, "Expected a JSON object.");

    try {
      expire();
      const { stations, episodes } = getNetwork();
      const control = action === "control";
      const stationId = read ? url.searchParams.get("stationId") ?? stations[0]?.id : body.stationId;
      const catalog = control ? {
        stations: stations.map(({ id, name }) => ({ id, name })),
        episodes: episodes.map(({ id, title }) => ({ id, title }))
      } : {};
      if (control && !stations.length) return send(200, catalog);
      if (!stations.some(s => s.id === stationId)) return error(404, "Unknown station.");
      const room = state.rooms.find(r => r.stationId === stationId) ?? { stationId, messages: [], poll: null };
      const { messages, poll } = room;
      const viewer = ["state", "chat", "vote"].includes(action) ? viewerId(req, res) : null;
      if (read) {
        return send(200, {
          ...catalog, stationId, now: Date.now(), poll: ballot(poll, viewer),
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
        const next = { id: randomUUID(), options, status: "open", expiresAt: Date.now() + seconds * 1000, votes: {} };
        put({ ...room, poll: next });
        return send(201, { poll: ballot(next, null) });
      }
      if (!active(poll) || poll.id !== body.pollId) return error(409, "Poll is no longer active.");
      const next = structuredClone(room);
      if (action === "vote") {
        if (poll.status !== "open" || poll.expiresAt <= Date.now()) return error(409, "Voting has ended.");
        if (Object.hasOwn(poll.votes, viewer)) return error(409, "You already voted.");
        const option = next.poll.options.find(o => o.id === body.episodeId);
        if (!option) return error(400, "Choose an episode on the ballot.");
        option.count++;
        next.poll.votes[viewer] = option.id;
        put(next);
      } else if (action === "cancel") {
        next.poll.status = "cancelled";
        next.poll.closedAt = Date.now();
        next.poll.winner = null;
        put(next);
      } else {
        finish(next);
        if (state.rooms.find(r => r.stationId === stationId).poll.status === "failed") return error(409, "Scheduling failed. Retry or cancel.");
      }
      return send(200, { ok: true });
    } catch (err) {
      console.error("Audience request:", err);
      return error(500, "Audience service unavailable.");
    }
  };
}
