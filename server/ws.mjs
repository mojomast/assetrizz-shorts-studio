// Minimal RFC6455 server helper (text frames only).
import crypto from "node:crypto";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export function acceptKey(key) {
  return crypto.createHash("sha1").update(key + GUID).digest("base64");
}

export function encodeTextFrame(str) {
  const payload = Buffer.from(String(str), "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeUInt32BE(0, 2);
    header.writeUInt32BE(len, 6);
  }
  return Buffer.concat([header, payload]);
}

export function decodeFrames(buffer) {
  const messages = [];
  let offset = 0;
  while (offset + 2 <= buffer.length) {
    const b0 = buffer[offset];
    const b1 = buffer[offset + 1];
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let hdr = 2;
    if (len === 126) {
      if (offset + 4 > buffer.length) break;
      len = buffer.readUInt16BE(offset + 2);
      hdr = 4;
    } else if (len === 127) {
      if (offset + 10 > buffer.length) break;
      len = Number(buffer.readUInt32BE(offset + 6));
      hdr = 10;
    }
    const maskLen = masked ? 4 : 0;
    if (offset + hdr + maskLen + len > buffer.length) break;
    let payload = buffer.subarray(offset + hdr + maskLen, offset + hdr + maskLen + len);
    if (masked) {
      const mask = buffer.subarray(offset + hdr, offset + hdr + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i % 4];
      payload = out;
    }
    offset += hdr + maskLen + len;
    if (opcode === 0x8) messages.push({ type: "close" });
    else if (opcode === 0x9) messages.push({ type: "ping", payload });
    else if (opcode === 0x1 || opcode === 0x2) messages.push({ type: "message", text: payload.toString("utf8") });
  }
  return { messages, rest: buffer.subarray(offset) };
}

export function handleUpgrade(req, socket, head, onConnection) {
  const key = req.headers["sec-websocket-key"];
  if (!key) {
    socket.destroy();
    return;
  }
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
    "Upgrade: websocket\r\n" +
    "Connection: Upgrade\r\n" +
    "Sec-WebSocket-Accept: " + acceptKey(key) + "\r\n\r\n"
  );
  const conn = {
    socket,
    buf: head && head.length ? Buffer.from(head) : Buffer.alloc(0),
    send(obj) {
      if (!socket.destroyed) socket.write(encodeTextFrame(typeof obj === "string" ? obj : JSON.stringify(obj)));
    },
    close() { try { socket.end(); } catch {} },
  };
  const pump = (chunk) => {
    conn.buf = Buffer.concat([conn.buf, chunk]);
    const { messages, rest } = decodeFrames(conn.buf);
    conn.buf = rest;
    for (const m of messages) {
      if (m.type === "close") conn.close();
      else if (m.type === "ping") socket.write(Buffer.from([0x8a, 0x00]));
      else if (m.type === "message") conn.onmessage?.(m.text);
    }
  };
  if (conn.buf.length) pump(Buffer.alloc(0));
  socket.on("data", pump);
  socket.on("error", () => {});
  onConnection(conn);
}
