import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { audioLine, estimateTiming, mockWav } from "../lib/audio.mjs";

async function speech(fetcher, key, request) {
  const response = await fetcher("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
  if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "audio/mpeg") {
    await response.body?.cancel();
    throw new Error("Speech unavailable");
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 4 * 1024 * 1024) throw new Error("Clip too large");
    chunks.push(chunk);
  }
  if (!size) throw new Error("Empty clip");
  return Buffer.concat(chunks);
}

// Mount behind the operator gate. Neither browsing episodes nor reading status renders audio.
export function createVoice(dataDir, { env = process.env, fetcher = globalThis.fetch } = {}) {
  const dir = join(dataDir, "voice-cache");
  const model = env.VOICE_MODEL;
  const voices = [env.VOICE_A, env.VOICE_B];
  const key = env.VOICE_OPENROUTER_KEY;
  const enabled = env.VOICE_ALLOW_PAID === "1" && [key, model, ...voices].every(v => v?.trim());
  const pending = new Map();

  async function render(id, line, request) {
    const path = join(dir, `${id}.json`);
    try {
      return { ...JSON.parse(await readFile(path, "utf8")), cached: true };
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const bytes = request ? await speech(fetcher, key, request) : Buffer.from(mockWav(line));
    const clip = { id, mime: request ? "audio/mpeg" : "audio/wav",
      audio: bytes.toString("base64"), timing: estimateTiming(line) };
    const tmp = `${path}.${randomUUID()}`;
    try {
      await writeFile(tmp, JSON.stringify(clip), { mode: 0o600 });
      await rename(tmp, path);
    } finally {
      await rm(tmp, { force: true });
    }
    return { ...clip, cached: false };
  }

  return async (req, res, url, body) => {
    function send(status, payload) {
      res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify(payload));
    }
    if (req.method === "GET" && url.pathname === "/api/voice/status") {
      return send(200, { mode: "disabled", mock: true, openrouter: enabled, model: enabled ? model : null });
    }
    if (req.method !== "POST" || url.pathname !== "/api/voice/render") return send(404, { error: "Unknown voice route" });
    const mode = body?.mode;
    if (mode !== "mock" && mode !== "openrouter") return send(400, { error: "Choose an audio mode" });
    if (mode === "openrouter" && (!enabled || body.confirmPaid !== true || body.model !== model ||
        !/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? ""))) {
      return send(403, { error: "Paid speech disabled or unconfirmed" });
    }
    let line;
    try { line = audioLine(body.line); }
    catch (err) { return send(400, { error: err.message }); }
    const request = mode === "mock" ? null : {
      model, voice: voices[line.speaker], input: line.text, response_format: "mp3",
    };
    const id = createHash("sha256").update(JSON.stringify([1, mode, line, request])).digest("hex");
    if (!pending.has(id)) {
      pending.set(id, render(id, line, request).finally(() => pending.delete(id)));
    }
    try { return send(200, await pending.get(id)); }
    catch { return send(502, { error: "Audio unavailable. Check provider or cache before retrying." }); }
  };
}
