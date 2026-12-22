// One authority per project for SSE, WebSocket, HTTP and agent transactions.
import { applyValidatedOps } from "../lib/capabilities.mjs";

export function createRoomHub({ loadProject, saveProject, applyOps }) {
  const rooms = new Map();

  function get(id) {
    if (!rooms.has(id)) {
      rooms.set(id, {
        id,
        peers: new Map(),
        comments: [],
        chat: [],
        director: null,
        playhead: { time: 0, playing: false, beat: null },
        revision: 0,
        undo: [], redo: [], pending: 0,
        queue: Promise.resolve(),
      });
    }
    return rooms.get(id);
  }

  function presence(room) {
    return [...room.peers.values()].map((p) => ({
      id: p.id, name: p.name, color: p.color, cursor: p.cursor, selection: p.selection, follow: !!p.follow,
    }));
  }

  function broadcast(room, msg, except) {
    const payload = JSON.stringify(msg);
    for (const p of room.peers.values()) {
      if (except && p.id === except) continue;
      try { p.send(payload); } catch {}
    }
  }

  async function join(roomId, peer) {
    const room = get(roomId);
    return enqueue(room, () => welcome(room, peer));
  }

  async function welcome(room, peer) {
    const project = await loadProject(room.id);
    if (room.revision !== project?.meta?.revision) room.undo.length = room.redo.length = 0;
    room.revision = project?.meta?.revision || 0;
    room.peers.set(peer.id, peer);
    peer.send(JSON.stringify({
      type: "welcome",
      peerId: peer.id,
      project,
      revision: room.revision,
      comments: room.comments,
      chat: room.chat.slice(-80),
      presence: presence(room),
      playhead: room.playhead,
      director: room.director,
    }));
    broadcast(room, { type: "presence", presence: presence(room) });
    return room;
  }

  function leave(roomId, peerId) {
    const room = rooms.get(roomId);
    if (!room) return;
    room.peers.delete(peerId);
    if (room.director === peerId) room.director = null;
    broadcast(room, { type: "presence", presence: presence(room), director: room.director });
    expire(room);
  }

  function expire(room) {
    clearTimeout(room.expiry);
    if (room.peers.size || room.pending) return;
    // Allow brief reconnects and HTTP-only history, without splitting a live queue.
    room.expiry = setTimeout(() => rooms.delete(room.id), 300000);
    room.expiry.unref();
  }

  function enqueue(room, fn) {
    clearTimeout(room.expiry);
    room.pending++;
    const run = room.queue.then(fn, fn).finally(() => { room.pending--; expire(room); });
    room.queue = run.catch(() => {});
    return run;
  }

  function commit(roomId, message) {
    const room = get(roomId);
    const { type = "ops", ops, baseRevision, peerId, author = "user", scope, requestId } = structuredClone(message);
    return enqueue(room, async () => {
      const project = await loadProject(roomId);
      const revision = project?.meta?.revision || 0;
      const fail = (status, code, error) => ({ ok: false, status, code, error, errors: [error],
        project, revision, requestId, applied: [], assigned: [], warnings: [] });
      if (!project) return fail(404, "not_found", "no such project");
      if (typeof author !== "string" || (peerId != null && typeof peerId !== "string") ||
          (requestId != null && typeof requestId !== "string" && !Number.isSafeInteger(requestId))) {
        return fail(400, "invalid_metadata", "invalid author, peerId or requestId");
      }
      const history = type === "undo" || type === "redo";
      if (!history && type !== "ops") return fail(400, "invalid_type", "unknown edit type");
      if ((history || baseRevision !== undefined) && (!Number.isSafeInteger(baseRevision) || baseRevision < 0)) {
        return fail(400, "invalid_revision", "expected integer baseRevision");
      }
      if (baseRevision !== undefined && baseRevision !== revision) {
        return fail(409, "revision_conflict", "project changed; refresh before editing");
      }
      const owner = peerId ? `peer:${peerId}` : `author:${author}`;
      const entry = history && room[type].at(-1);
      if (history && (!entry || entry.owner !== owner || revision !== room.revision)) {
        return fail(409, "history_conflict", "no matching edit at the current revision");
      }
      const edits = history ? [{ op: "replace_project", project: entry.snapshot }] : ops;
      const result = applyValidatedOps(project, edits, { scope, reducer: applyOps });
      if (!result.ok) return fail(400, "invalid_ops", result.error);
      const nextRevision = revision + result.applied.length;
      if (!Number.isSafeInteger(nextRevision)) return fail(400, "invalid_revision", "invalid project revision");
      result.project.meta.revision = nextRevision;
      await saveProject(roomId, result.project, { author, peerId, requestId, ops: result.applied, type });

      // Move the history cursor only after persistence. External writes invalidate
      // both stacks, even when the next edit used the legacy unchecked protocol.
      if (revision !== room.revision) room.undo.length = room.redo.length = 0;
      if (history) room[type].pop();
      else room.redo.length = 0;
      const stack = type === "undo" ? room.redo : room.undo;
      stack.push({ owner, snapshot: structuredClone(project) });
      if (stack.length > 32) stack.shift();
      room.revision = nextRevision;
      const meta = { author, peerId, requestId, baseRevision: revision, revision: nextRevision, history: history ? type : undefined };
      broadcast(room, { type: "ops", ...meta, ops: result.applied, project: result.project, assigned: result.assigned });
      return { ...result, ...meta };
    });
  }

  async function handle(roomId, peer, msg) {
    const room = get(roomId);
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "hello") {
      peer.name = String(msg.name || peer.name || "Guest").slice(0, 32);
      peer.color = msg.color || peer.color;
      broadcast(room, { type: "presence", presence: presence(room) });
      return;
    }
    if (msg.type === "cursor") {
      peer.cursor = msg.cursor || null;
      peer.selection = msg.selection || peer.selection;
      broadcast(room, { type: "cursor", peerId: peer.id, cursor: peer.cursor, selection: peer.selection }, peer.id);
      return;
    }
    if (["ops", "undo", "redo"].includes(msg.type)) {
      const result = await commit(roomId, { ...msg, author: peer.name, peerId: peer.id });
      if (!result.ok) peer.send(JSON.stringify({ ...result, type: "op_error" }));
      return result;
    }
    if (msg.type === "comment") {
      const c = {
        id: "c_" + Date.now().toString(36),
        author: peer.name,
        color: peer.color,
        text: String(msg.text || "").slice(0, 500),
        sceneId: msg.sceneId, beatId: msg.beatId, x: msg.x, y: msg.y,
        created: new Date().toISOString(), resolved: false, replies: [],
      };
      room.comments.push(c);
      broadcast(room, { type: "comment", comment: c });
      return;
    }
    if (msg.type === "resolve_comment") {
      const c = room.comments.find((x) => x.id === msg.id);
      if (c) c.resolved = true;
      broadcast(room, { type: "comments", comments: room.comments });
      return;
    }
    if (msg.type === "chat") {
      const line = { id: "m_" + Date.now().toString(36), author: peer.name, color: peer.color, text: String(msg.text || "").slice(0, 2000), at: new Date().toISOString() };
      room.chat.push(line);
      broadcast(room, { type: "chat", message: line });
      return;
    }
    if (msg.type === "playhead") {
      if (msg.director) room.director = peer.id;
      room.playhead = { time: msg.time || 0, playing: !!msg.playing, beat: msg.beat || null, peerId: peer.id };
      broadcast(room, { type: "playhead", playhead: room.playhead, director: room.director }, peer.id);
      return;
    }
    if (msg.type === "follow") {
      peer.follow = !!msg.follow;
      broadcast(room, { type: "presence", presence: presence(room), director: room.director });
    }
  }

  return { get, join, leave, handle, presence, broadcast, commit };
}
