export default function registerPlugin(api) {
  api.registerTransport({
    id: "ws-relay",
    connect(room, handlers) {
      const peer = room.peer;
      const proto = location.protocol === "https:" ? "wss" : "ws";
      const url = proto + "://" + location.host + "/api/rooms/" + encodeURIComponent(room.id) + "/ws?peer=" + encodeURIComponent(peer.id) + "&name=" + encodeURIComponent(peer.name) + "&color=" + encodeURIComponent(peer.color);
      let ws;
      let sse;
      const send = (msg) => {
        if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg));
        else fetch("/api/rooms/" + encodeURIComponent(room.id) + "/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...msg, peerId: peer.id, name: peer.name, color: peer.color }) });
      };
      try {
        ws = new WebSocket(url);
        ws.onmessage = (e) => handlers.onMessage?.(JSON.parse(e.data));
        ws.onopen = () => handlers.onStatus?.("ws");
        ws.onerror = () => {};
        ws.onclose = () => handlers.onStatus?.("closed");
      } catch {
        ws = null;
      }
      if (!ws) {
        sse = new EventSource("/api/rooms/" + encodeURIComponent(room.id) + "/events?peer=" + encodeURIComponent(peer.id) + "&name=" + encodeURIComponent(peer.name));
        sse.onmessage = (e) => handlers.onMessage?.(JSON.parse(e.data));
      }
      return {
        send,
        close() { ws?.close(); sse?.close(); },
      };
    },
  });

  api.registerTransport({
    id: "local",
    connect(_room, handlers) {
      handlers.onStatus?.("local");
      return { send() {}, close() {} };
    },
  });
}
