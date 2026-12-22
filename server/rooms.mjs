// Server-authoritative collaboration rooms. Transports (SSE, WebSocket, later Yjs)
// all speak the same ordered op protocol.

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
    room.peers.set(peer.id, peer);
    const project = await loadProject(roomId);
    peer.send(JSON.stringify({
      type: "welcome",
      peerId: peer.id,
      project,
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
    if (!room.peers.size) rooms.delete(roomId);
  }

  function enqueue(room, fn) {
    const run = room.queue.then(fn, fn);
    room.queue = run.catch(() => {});
    return run;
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
    if (msg.type === "ops") {
      return enqueue(room, async () => {
        const project = await loadProject(roomId);
        const result = applyOps(project, msg.ops || [], { partial: !!msg.partial });
        if (!result.ok) {
          peer.send(JSON.stringify({ type: "op_error", error: result.error, errors: result.errors }));
          return result;
        }
        result.project.meta.revision = (project.meta?.revision || 1) + result.applied.length;
        await saveProject(roomId, result.project, { author: peer.name, ops: result.applied });
        room.revision = result.project.meta.revision;
        broadcast(room, {
          type: "ops",
          author: peer.name,
          peerId: peer.id,
          ops: result.applied,
          project: result.project,
          revision: result.project.meta.revision,
          assigned: result.assigned,
        });
        return result;
      });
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

  return { get, join, leave, handle, presence, broadcast };
}
