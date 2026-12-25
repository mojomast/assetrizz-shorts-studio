// Streaming client for every registered LLM provider. Keys stay on the server.
import {
  authForModel,
  buildRequest,
  collectSecrets,
  encodeMessagesForWire,
  missingKeyMessage,
  providerReady,
  redactSecrets,
  requestBodyHasImage,
} from "../lib/providers.mjs";

export { encodeContentForWire, encodeImageContentBlock, encodeMessagesForWire, requestBodyHasImage } from "../lib/providers.mjs";

async function* sseEvents(readable) {
  const dec = new TextDecoder();
  let buf = "";
  for await (const chunk of readable) {
    buf += dec.decode(chunk, { stream: true });
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).replace(/\r$/, "");
      buf = buf.slice(idx + 1);
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
  if (buf.startsWith("data:")) yield buf.slice(5).trim();
}

function deltaText(content) {
  if (!content) return "";
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part === "string" ? part : part?.text || "")).join("");
  }
  return "";
}

export async function discoverOllamaModels(baseUrl, timeoutMs = 600) {
  const root = String(baseUrl || "").replace(/\/v1\/?$/, "").replace(/\/+$/, "");
  if (!root) return [];
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(root + "/api/tags", { signal: ac.signal });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.models || []).map((m) => ({
      id: m.name || m.model,
      name: m.name || m.model,
      temp: true,
    })).filter((m) => m.id);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function streamModel({ catalog, model, system, messages, opts, settings, env, onDelta, signal }) {
  if (!providerReady(catalog, model)) throw new Error(missingKeyMessage(catalog, model));
  const auth = authForModel(catalog, model, settings, env);
  if (model.provider === "opencode-go") {
    auth.extraHeaders = { ...(auth.extraHeaders || {}), "x-opencode-session": "shorts-" + (opts.sessionId || "none") };
  }
  const secrets = collectSecrets(catalog, settings, env);
  const encodedMessages = encodeMessagesForWire(model.api || "cc", messages);
  const { url, headers, body } = buildRequest(model, system, encodedMessages, opts, auth);
  if (opts?.requireImage === true && !requestBodyHasImage(body, model.api || "cc")) {
    throw new Error("Vision request is missing an image-bearing content block.");
  }
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
  if (!res.ok) {
    const t = await res.text();
    let msg = t;
    try { const j = JSON.parse(t); msg = j.error?.message || j.message || t; } catch {}
    const wait = res.headers.get("retry-after"), seconds = Number(wait);
    const retryAfterMs = !wait ? null : Number.isFinite(seconds) ? seconds * 1000 : Math.max(0, Date.parse(wait) - Date.now()) || null;
    throw Object.assign(new Error(redactSecrets((model.providerName || "Provider") + " HTTP " + res.status + ": " + String(msg).slice(0, 400), secrets)), { status: res.status, retryAfterMs });
  }
  let usage = null, finish = null;
  let contentText = "";
  let reasoningText = "";
  for await (const d of sseEvents(res.body)) {
    if (!d || d === "[DONE]") continue;
    let j; try { j = JSON.parse(d); } catch { continue; }
    if (model.api === "cc") {
      const ch = j.choices?.[0];
      const text = deltaText(ch?.delta?.content);
      const reasoning = deltaText(ch?.delta?.reasoning) || deltaText(ch?.delta?.reasoning_content);
      if (text) { contentText += text; onDelta(text); }
      if (reasoning) reasoningText += reasoning;
      if (ch?.finish_reason) finish = ch.finish_reason;
      if (j.usage) usage = j.usage;
      if (j.error) throw new Error(redactSecrets((model.providerName || "Provider") + " stream error: " + (j.error.message || JSON.stringify(j.error)).slice(0, 300), secrets));
    } else if (model.api === "resp") {
      if (j.type === "response.output_text.delta" && j.delta) { contentText += j.delta; onDelta(j.delta); }
      if (j.type === "response.reasoning.delta" && j.delta) reasoningText += typeof j.delta === "string" ? j.delta : String(j.delta?.text || "");
      if (j.type === "response.completed") { usage = j.response?.usage || null; finish = j.response?.status || "completed"; }
      if (j.type === "response.incomplete") { usage = j.response?.usage || null; finish = "incomplete"; }
      if (j.type === "error" || j.type === "response.failed") {
        throw new Error(redactSecrets((model.providerName || "Provider") + " stream error: " + (j.message || j.response?.error?.message || JSON.stringify(j)).slice(0, 300), secrets));
      }
    } else {
      if (j.type === "content_block_delta" && j.delta?.type === "text_delta") { contentText += j.delta.text; onDelta(j.delta.text); }
      if (j.type === "content_block_delta" && (j.delta?.type === "thinking_delta" || j.delta?.type === "reasoning_delta")) {
        reasoningText += String(j.delta.thinking || j.delta.reasoning || j.delta.text || "");
      }
      if (j.type === "message_delta") { if (j.delta?.stop_reason) finish = j.delta.stop_reason; if (j.usage) usage = { ...(usage || {}), ...j.usage }; }
      if (j.type === "message_start" && j.message?.usage) usage = j.message.usage;
      if (j.type === "error") throw new Error(redactSecrets((model.providerName || "Provider") + " stream error: " + (j.error?.message || JSON.stringify(j)).slice(0, 300), secrets));
    }
  }
  if (!contentText && reasoningText) onDelta(reasoningText);
  return { usage, finish, text: contentText, reasoning: reasoningText };
}
