// Multimodal vision infrastructure: per-role routing, live capability probes,
// verifiable review evidence, honest fallback status, and a content-addressed cache.
//
// Vision support is never inferred from a provider name or model-name regex.
// A successful inspection requires an image-bearing request plus a structured
// response whose image hash matches the raw frame bytes.

import { createHash, randomBytes } from "node:crypto";
import { deflateSync } from "node:zlib";
import {
  capabilityRecordForModel,
  collectSecrets,
  encodeContentForWire,
  encodeImageContentBlock,
  IMAGE_MEDIA_TYPES,
  redactSecrets,
  requestBodyHasImage,
  STRUCTURED_OUTPUT_MODES,
  VISION_STATUSES,
} from "./providers.mjs";

export {
  capabilityRecordForModel,
  encodeContentForWire,
  encodeImageContentBlock,
  requestBodyHasImage,
};

export const VISION_ROLES = Object.freeze([
  "writing",
  "creative_review",
  "asset_selection",
  "visual_direction",
  "final_multimodal_inspection",
]);

export const TEXT_ROLES = Object.freeze(["writing"]);
export const VISION_CAPABLE_ROLES = Object.freeze([
  "creative_review",
  "asset_selection",
  "visual_direction",
  "final_multimodal_inspection",
]);

export const VISION_MODES = Object.freeze([
  "disabled",
  "automatic",
  "required",
  "review_only",
  "review_and_repair",
]);

export const VISION_REVIEW_STATUSES = Object.freeze([
  "multimodal_verified",
  "geometry_only_reviewed",
  "awaiting_visual_review",
  "vision_required_unavailable",
]);

export const DEFAULT_VISION_CONFIG = Object.freeze({
  mode: "automatic",
  maxInspectionsPerEpisode: 8,
  timeoutMs: 20000,
  maxBudgetUsd: 1,
  fallbackPolicy: "geometry_only",
  probeTtlMs: 60 * 60 * 1000,
  reviewVersion: "v1",
});

export const REVIEW_VERSION = "v1";

// Repairs address props and actors by id, so the model must be told the ids.
function inspectionInstruction(frame, episode) {
  const scenes = Array.isArray(episode?.stage?.scenes) ? episode.stage.scenes : [];
  const scene = scenes.find((item) => item.id === frame?.sceneId) || null;
  const base = "Inspect this rendered frame for visible defects a viewer would notice. Return JSON {\"findings\":[{\"defectType\":\"...\",\"summary\":\"...\",\"severity\":\"warning|error\",\"propId\":null,\"actorId\":null,\"bounds\":null}]}. Return an empty findings list when the frame is clean.";
  if (!scene) return base;
  const names = new Map((episode.stage.actors || []).map((actor) => [actor.id, actor.name]));
  const context = {
    defectTypes: ["head_clipping", "character_outside_frame", "floating_object", "incorrect_relative_scale", "object_penetrating_actor", "incorrect_layering", "conflicting_background_object", "unreadable_text", "missing_prop"],
    actors: (scene.placements || []).map((p) => ({ actorId: p.actorId, name: names.get(p.actorId) || p.actorId, x: p.x, y: p.y })),
    props: (scene.props || []).map((p) => ({ propId: p.id, what: p.label || p.kind, x: p.x, y: p.y })),
  };
  return base + " Use only these defect types and ids; coordinates are on a 1280x720 stage before the camera crop: " + JSON.stringify(context);
}

const COT_KEYS = new Set([
  "reasoning",
  "reasoning_content",
  "reasoningContent",
  "thinking",
  "chainOfThought",
  "chain_of_thought",
  "cot",
  "hiddenReasoning",
  "hidden_reasoning",
  "internalThoughts",
  "scratchpad",
]);

const SECRET_KEYS = new Set([
  "apiKey",
  "api_key",
  "authorization",
  "Authorization",
  "x-api-key",
  "accessToken",
  "access_token",
  "secret",
  "password",
  "providerKeys",
]);

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export const VISION_PROBE_MAX_TOKENS = 4096;
export const VISION_INSPECT_MAX_TOKENS = 6000;
export const PROBE_PNG_SIZE = 64;

export function tinyProbePngBytes() {
  const width = PROBE_PNG_SIZE;
  const height = PROBE_PNG_SIZE;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3);
    for (let x = 0; x < width; x++) {
      const left = x < width / 2;
      row[1 + x * 3] = left ? 255 : 0;
      row[2 + x * 3] = left ? 0 : 255;
      row[3 + x * 3] = 0;
    }
    rows.push(row);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(Buffer.concat(rows))),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function tinyProbeImageBlock() {
  const bytes = tinyProbePngBytes();
  return {
    type: "image",
    mediaType: "image/png",
    base64: bytes.toString("base64"),
    detail: "high",
    label: "vision-capability-probe",
    bytes,
  };
}

export function hashImageBytes(image) {
  const bytes = toImageBytes(image);
  if (!bytes || !bytes.length) return "";
  return sha256Hex(bytes);
}

export function toImageBytes(image) {
  if (!image) return null;
  if (Buffer.isBuffer(image)) return image;
  if (image instanceof Uint8Array) return Buffer.from(image);
  if (typeof image === "string") {
    try {
      return Buffer.from(image, "base64");
    } catch {
      return null;
    }
  }
  if (isPlainObject(image)) {
    if (image.bytes) return toImageBytes(image.bytes);
    if (typeof image.base64 === "string") return toImageBytes(image.base64);
    if (typeof image.data === "string") return toImageBytes(image.data);
  }
  return null;
}

function routeValue(value) {
  if (typeof value === "string") return value.trim();
  if (isPlainObject(value) && typeof value.model === "string") return value.model.trim();
  return "";
}

export function resolveModelForRole(role, config = {}) {
  const cfg = isPlainObject(config) ? config : {};
  const routing = isPlainObject(cfg.routing) ? cfg.routing : isPlainObject(cfg.visionRouting) ? cfg.visionRouting : {};
  const roleKey = String(role || "").trim();
  const routed = routeValue(routing[roleKey]);
  if (routed) return routed;

  const textModel = routeValue(cfg.textModel) || routeValue(cfg.model) || routeValue(cfg.defaultModel) || "";
  if (!roleKey || TEXT_ROLES.includes(roleKey) || !VISION_CAPABLE_ROLES.includes(roleKey)) {
    return textModel;
  }
  const explicit = routeValue(cfg.visionModel) || routeValue(routing.vision);
  if (explicit) return explicit;
  return preferredVisionModelId(cfg.catalog, cfg) || textModel;
}

export function preferredVisionModelId(catalog, config = {}) {
  const models = Array.isArray(catalog?.models) ? catalog.models : Array.isArray(config.models) ? config.models : [];
  const preferred = ["claude-haiku-5-5", "qwen3.8-flash"];
  for (const name of preferred) {
    const hit = models.find((model) => {
      const id = String(model?.id || "");
      const modelId = String(model?.modelId || "");
      return (id.includes(name) || modelId === name) && model?.configured !== false;
    });
    if (hit) return hit.id || hit.modelId;
  }
  return "";
}

export function normalizeVisionConfig(raw = {}) {
  const src = isPlainObject(raw) ? raw : {};
  const nested = isPlainObject(src.vision) ? src.vision : src;
  const rawMode = String(nested.mode || nested.visionMode || "").trim().toLowerCase();
  const mode = rawMode === "auto" ? "automatic" : (VISION_MODES.includes(rawMode) ? rawMode : DEFAULT_VISION_CONFIG.mode);
  const maxInspections = Number(nested.maxInspectionsPerEpisode);
  const timeoutMs = Number(nested.timeoutMs);
  const maxBudgetUsd = Number(nested.maxBudgetUsd);
  const probeTtlMs = Number(nested.probeTtlMs);
  const fallbackPolicy = ["geometry_only", "await_review", "fail"].includes(nested.fallbackPolicy)
    ? nested.fallbackPolicy
    : DEFAULT_VISION_CONFIG.fallbackPolicy;
  return {
    mode,
    maxInspectionsPerEpisode: Number.isFinite(maxInspections) && maxInspections >= 0
      ? Math.min(64, Math.round(maxInspections))
      : DEFAULT_VISION_CONFIG.maxInspectionsPerEpisode,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs >= 250
      ? Math.min(120000, Math.round(timeoutMs))
      : DEFAULT_VISION_CONFIG.timeoutMs,
    maxBudgetUsd: Number.isFinite(maxBudgetUsd) && maxBudgetUsd >= 0
      ? maxBudgetUsd
      : DEFAULT_VISION_CONFIG.maxBudgetUsd,
    fallbackPolicy,
    probeTtlMs: Number.isFinite(probeTtlMs) && probeTtlMs >= 0
      ? Math.round(probeTtlMs)
      : DEFAULT_VISION_CONFIG.probeTtlMs,
    reviewVersion: typeof nested.reviewVersion === "string" && nested.reviewVersion.trim()
      ? nested.reviewVersion.trim().slice(0, 40)
      : DEFAULT_VISION_CONFIG.reviewVersion,
    routing: isPlainObject(nested.routing) ? { ...nested.routing } : isPlainObject(src.routing) ? { ...src.routing } : {},
    textModel: routeValue(nested.textModel) || routeValue(src.model) || routeValue(src.textModel) || "",
    visionModel: routeValue(nested.visionModel) || routeValue(src.visionModel) || "",
  };
}

export function visionModeAllowsInspection(mode) {
  return mode === "automatic" || mode === "required" || mode === "review_only" || mode === "review_and_repair";
}

export function visionModeAllowsRepair(mode) {
  return mode === "review_and_repair" || mode === "automatic";
}

export function enforceVisionMode(config, { inspectionsUsed = 0, spentUsd = 0 } = {}) {
  const cfg = normalizeVisionConfig(config);
  if (cfg.mode === "disabled") {
    return { allowed: false, reason: "disabled", config: cfg, repair: false };
  }
  if (!visionModeAllowsInspection(cfg.mode)) {
    return { allowed: false, reason: "disabled", config: cfg, repair: false };
  }
  if (inspectionsUsed >= cfg.maxInspectionsPerEpisode) {
    return { allowed: false, reason: "inspection_budget", config: cfg, repair: false };
  }
  if (spentUsd > cfg.maxBudgetUsd) {
    return { allowed: false, reason: "cost_budget", config: cfg, repair: false };
  }
  return {
    allowed: true,
    reason: "",
    config: cfg,
    repair: visionModeAllowsRepair(cfg.mode),
  };
}

function redactValue(value, secrets, depth = 0) {
  if (depth > 8) return "[truncated]";
  if (typeof value === "string") return redactSecrets(value, secrets);
  if (Array.isArray(value)) return value.map((item) => redactValue(item, secrets, depth + 1));
  if (!isPlainObject(value)) return value;
  const out = {};
  for (const [key, item] of Object.entries(value)) {
    if (COT_KEYS.has(key) || SECRET_KEYS.has(key)) {
      out[key] = "[redacted]";
      continue;
    }
    out[key] = redactValue(item, secrets, depth + 1);
  }
  return out;
}

export function redactEvidenceRecord(record, secrets = []) {
  return redactValue(record, secrets);
}

function structuredFindingsOf(value) {
  const list = Array.isArray(value)
    ? value
    : Array.isArray(value?.findings) ? value.findings
    : Array.isArray(value?.defects) ? value.defects
    : Array.isArray(value?.structuredFindings) ? value.structuredFindings
    : null;
  if (!list) return null;
  const findings = [];
  for (const item of list) {
    if (!isPlainObject(item)) return null;
    const kind = typeof item.kind === "string" ? item.kind.trim()
      : typeof item.type === "string" ? item.type.trim()
      : typeof item.defectType === "string" ? item.defectType.trim()
      : "";
    const summary = typeof item.summary === "string" ? item.summary.trim() : typeof item.message === "string" ? item.message.trim() : "";
    if (!kind && !summary) return null;
    findings.push({
      kind: kind || "finding",
      summary: summary || kind,
      severity: typeof item.severity === "string" ? item.severity : "info",
      ...(typeof item.region === "string" ? { region: item.region } : {}),
      ...(typeof item.defectType === "string" ? { defectType: item.defectType } : {}),
      ...(item.propId != null ? { propId: item.propId } : {}),
      ...(item.actorId != null ? { actorId: item.actorId } : {}),
      ...(item.sceneId != null ? { sceneId: item.sceneId } : {}),
      ...(item.bounds != null ? { bounds: item.bounds } : {}),
    });
  }
  return findings;
}

function isSha256Hex(value) {
  return typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
}

export function createVisionReviewEvidence(input = {}, { secrets = [] } = {}) {
  const src = isPlainObject(input) ? input : {};
  const bytes = toImageBytes(src.imageBytesRaw || src.image || src.bytes || src.base64);
  const imageHash = bytes && bytes.length ? sha256Hex(bytes) : String(src.imageHash || "").toLowerCase();
  const findings = structuredFindingsOf(src.structuredFindings) || [];
  const evidence = {
    evidenceId: typeof src.evidenceId === "string" && src.evidenceId.trim()
      ? src.evidenceId.trim()
      : "ve_" + randomBytes(8).toString("hex"),
    productionId: String(src.productionId || ""),
    sceneId: String(src.sceneId || ""),
    revision: Number.isFinite(Number(src.revision)) ? Number(src.revision) : 0,
    frameTimestamp: src.frameTimestamp ?? null,
    imageHash,
    imageBytes: bytes && bytes.length ? bytes.length : Number(src.imageBytes) || 0,
    model: String(src.model || ""),
    provider: String(src.provider || ""),
    wire: ["cc", "resp", "msg"].includes(src.wire) ? src.wire : String(src.wire || ""),
    reviewPurpose: String(src.reviewPurpose || ""),
    structuredFindings: findings,
    latencyMs: Number.isFinite(Number(src.latencyMs)) ? Number(src.latencyMs) : 0,
    usage: isPlainObject(src.usage) ? {
      inputTokens: Number(src.usage.inputTokens) || 0,
      outputTokens: Number(src.usage.outputTokens) || 0,
      costUsd: Number.isFinite(Number(src.usage.costUsd)) ? Number(src.usage.costUsd) : null,
    } : { inputTokens: 0, outputTokens: 0, costUsd: null },
    proposedChanges: Array.isArray(src.proposedChanges) ? src.proposedChanges : [],
    appliedChanges: Array.isArray(src.appliedChanges) ? src.appliedChanges : [],
    verificationResult: isPlainObject(src.verificationResult) ? src.verificationResult : { ok: false, reason: "unverified" },
    createdAt: typeof src.createdAt === "string" && src.createdAt ? src.createdAt : new Date().toISOString(),
    requestHadImage: src.requestHadImage === true,
    structuredResponse: src.structuredResponse === true || findings.length > 0,
  };
  return redactEvidenceRecord(evidence, secrets);
}

export function verifyVisionEvidence(ev, { imageBytes } = {}) {
  const errors = [];
  if (!isPlainObject(ev)) return { ok: false, errors: ["evidence must be an object"] };
  if (ev === true || ev.verified === true && !ev.imageHash) {
    errors.push("boolean-only evidence is not accepted");
  }
  if (typeof ev.evidenceId !== "string" || !ev.evidenceId.trim()) errors.push("evidenceId is required");
  if (!isSha256Hex(ev.imageHash)) errors.push("imageHash must be a 64-hex SHA-256 of the raw image bytes");
  if (!ev.model) errors.push("model is required");
  if (!ev.provider) errors.push("provider is required");
  if (!ev.reviewPurpose) errors.push("reviewPurpose is required");
  const findings = structuredFindingsOf(ev.structuredFindings);
  if (!findings) errors.push("structuredFindings must be an array of structured objects");
  if (ev.structuredResponse !== true && !(findings && findings.length)) {
    errors.push("valid structured response is required");
  }
  if (ev.requestHadImage !== true) errors.push("evidence requires an image-bearing inference request");
  if (imageBytes) {
    const actual = hashImageBytes(imageBytes);
    if (actual && actual !== String(ev.imageHash).toLowerCase()) errors.push("imageHash does not match raw image bytes");
  }
  if (ev.verificationResult && ev.verificationResult.ok === true && errors.length) {
    errors.push("verificationResult cannot claim success without cryptographic evidence");
  }
  return { ok: errors.length === 0, errors };
}

export function resolveVisionReviewStatus({
  mode = "automatic",
  evidence = null,
  geometryReviewed = false,
  imageBytes,
} = {}) {
  const verified = evidence && verifyVisionEvidence(evidence, { imageBytes }).ok;
  if (verified) return "multimodal_verified";
  if (mode === "required") return "vision_required_unavailable";
  if (geometryReviewed) return "geometry_only_reviewed";
  return "awaiting_visual_review";
}

function cacheKey({ imageHash, reviewPurpose, contextHash, model, reviewVersion }) {
  return [imageHash, reviewPurpose, contextHash, model, reviewVersion || REVIEW_VERSION].join("|");
}

export class VisionReviewCache {
  constructor() {
    this.entries = new Map();
    this.revisions = new Map();
  }

  get(parts) {
    const key = cacheKey(parts || {});
    return this.entries.get(key) || null;
  }

  set(parts, value) {
    const key = cacheKey(parts || {});
    this.entries.set(key, value);
    if (parts?.sceneId) {
      this.revisions.set(String(parts.sceneId), {
        revision: parts.revision ?? null,
        assetRevision: parts.assetRevision ?? null,
      });
    }
    return value;
  }

  invalidate({ sceneId, revision, assetRevision } = {}) {
    if (!sceneId && revision == null && assetRevision == null) {
      this.entries.clear();
      this.revisions.clear();
      return;
    }
    for (const [key, value] of this.entries) {
      const sameScene = !sceneId || value?.sceneId === sceneId || key.includes(String(sceneId));
      const revisionChanged = revision != null && value?.revision !== revision;
      const assetChanged = assetRevision != null && value?.assetRevision !== assetRevision;
      if (sameScene && (revisionChanged || assetChanged || (sceneId && revision == null && assetRevision == null))) {
        this.entries.delete(key);
      }
    }
    if (sceneId) this.revisions.delete(String(sceneId));
  }
}

export class VisionCapabilityCache {
  constructor({ ttlMs = DEFAULT_VISION_CONFIG.probeTtlMs, now = () => Date.now() } = {}) {
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = new Map();
  }

  key(provider, model, wire) {
    return [provider || "", model || "", wire || ""].join("|");
  }

  get(provider, model, wire) {
    const row = this.entries.get(this.key(provider, model, wire));
    if (!row) return null;
    if (this.ttlMs >= 0 && this.now() > row.expiresAt) {
      this.entries.delete(this.key(provider, model, wire));
      return null;
    }
    return row.value;
  }

  set(provider, model, wire, value) {
    this.entries.set(this.key(provider, model, wire), {
      value,
      expiresAt: this.ttlMs >= 0 ? this.now() + this.ttlMs : Number.POSITIVE_INFINITY,
    });
    return value;
  }

  invalidate(provider, model, wire) {
    if (!provider && !model && !wire) {
      this.entries.clear();
      return;
    }
    this.entries.delete(this.key(provider, model, wire));
  }
}

function probeLooksUnsupported(status, detail) {
  if (status === 400 || status === 404 || status === 415 || status === 422) {
    return /(image|vision|multimodal|image_url|input_image|unsupported|unknown field|invalid content)/i.test(String(detail || ""));
  }
  return false;
}

function parseJsonObject(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === "object") return value;
  } catch {}
  const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(raw);
  if (fence) {
    try {
      const value = JSON.parse(fence[1]);
      if (value && typeof value === "object") return value;
    } catch {}
  }
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      const value = JSON.parse(raw.slice(start, end + 1));
      if (value && typeof value === "object") return value;
    } catch {}
  }
  return null;
}

function respOutputText(json) {
  if (typeof json?.output_text === "string" && json.output_text.trim()) return json.output_text;
  const parts = [];
  for (const item of Array.isArray(json?.output) ? json.output : []) {
    if (typeof item?.output_text === "string") parts.push(item.output_text);
    if (typeof item?.text === "string") parts.push(item.text);
    for (const block of Array.isArray(item?.content) ? item.content : []) {
      if (typeof block?.text === "string") parts.push(block.text);
      if (typeof block?.output_text === "string") parts.push(block.output_text);
    }
  }
  return parts.join("");
}

function structuredProbeResponse(json, wire) {
  if (!json || typeof json !== "object") return { ok: false, value: null, raw: "" };
  if (wire === "cc") {
    const message = json.choices?.[0]?.message || {};
    const raw = typeof message.content === "string"
      ? message.content
      : Array.isArray(message.content)
        ? message.content.map((part) => part?.text || "").join("")
        : "";
    const tool = message.tool_calls?.[0]?.function?.arguments;
    const text = typeof tool === "string" ? tool : raw;
    const value = parseJsonObject(text);
    return value ? { ok: true, value, raw: text } : { ok: false, value: null, raw: text };
  }
  if (wire === "msg") {
    const blocks = Array.isArray(json.content) ? json.content : [];
    const tool = blocks.find((block) => block?.type === "tool_use");
    if (tool && tool.input && typeof tool.input === "object") {
      return { ok: true, value: tool.input, raw: JSON.stringify(tool.input) };
    }
    const raw = blocks.filter((block) => block?.type === "text").map((block) => block.text).join("");
    const value = parseJsonObject(raw);
    return value ? { ok: true, value, raw } : { ok: false, value: null, raw };
  }
  const raw = respOutputText(json);
  const value = parseJsonObject(raw);
  return value ? { ok: true, value, raw } : { ok: false, value: null, raw };
}

export const PROBE_CORNER_COLORS = Object.freeze({
  topLeft: "red",
  topRight: "green",
  bottomLeft: "red",
  bottomRight: "green",
});

function colorName(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (!raw) return "";
  if (/\bred\b/.test(raw) || raw === "#dc2020" || raw.includes("220")) return "red";
  if (/\b(green|teal)\b/.test(raw) || raw.includes("180")) return "green";
  return raw;
}

function probeSawPattern(value) {
  if (!value || typeof value !== "object") return false;
  const topLeft = colorName(value.topLeft ?? value.top_left ?? value["top-left"]);
  const bottomRight = colorName(value.bottomRight ?? value.bottom_right ?? value["bottom-right"]);
  const topRight = colorName(value.topRight ?? value.top_right ?? value["top-right"]);
  if (topLeft === PROBE_CORNER_COLORS.topLeft && (bottomRight === PROBE_CORNER_COLORS.bottomRight || topRight === PROBE_CORNER_COLORS.topRight)) {
    return true;
  }
  return false;
}

export function buildVisionProbeRequest({ model, wire, auth = {}, imageBlock } = {}) {
  const image = imageBlock || tinyProbeImageBlock();
  const api = wire || model?.api || "cc";
  const userContent = encodeContentForWire(api, [
    { type: "text", text: "Vision capability probe. Inspect the attached 64x64 PNG. Name the color in the top-left corner and the bottom-right corner. Reply with JSON only: {\"topLeft\":\"red|green\",\"bottomRight\":\"red|green\"}." },
    image,
  ]);
  const headers = {
    "Content-Type": "application/json",
    ...(auth.extraHeaders || {}),
  };
  const providerId = String(model?.provider || auth.provider || "");
  if (providerId === "opencode-go" || String(model?.id || "").startsWith("opencode-go:")) {
    headers["x-opencode-session"] = headers["x-opencode-session"] || auth.extraHeaders?.["x-opencode-session"] || ("shorts-" + (auth.sessionId || "vision"));
  }
  if (auth.apiKey) {
    if (api === "msg") headers["x-api-key"] = auth.apiKey;
    else headers.Authorization = "Bearer " + auth.apiKey;
  }
  if (api === "resp") {
    return {
      url: String(model?.base || "").replace(/\/+$/, "") + "/responses",
      headers,
      body: {
        model: model?.modelId || model?.id,
        input: [{ role: "user", content: userContent }],
        max_output_tokens: VISION_PROBE_MAX_TOKENS,
        store: false,
      },
    };
  }
  if (api === "msg") {
    headers["anthropic-version"] = "2023-06-01";
    return {
      url: String(model?.base || "").replace(/\/+$/, "") + "/messages",
      headers,
      body: {
        model: model?.modelId || model?.id,
        max_tokens: VISION_PROBE_MAX_TOKENS,
        messages: [{ role: "user", content: userContent }],
      },
    };
  }
  const base = String(model?.base || "").replace(/\/+$/, "");
  const url = /\/chat\/completions$/i.test(base) ? base : base + "/chat/completions";
  return {
    url,
    headers,
    body: {
      model: model?.modelId || model?.id,
      messages: [{ role: "user", content: userContent }],
      max_tokens: VISION_PROBE_MAX_TOKENS,
    },
  };
}

function applyVisionMaxTokens(body, wire, tokens) {
  if (!body || typeof body !== "object") return body;
  if (wire === "resp") return { ...body, max_output_tokens: tokens };
  return { ...body, max_tokens: tokens };
}

export async function probeVisionCapability({
  model,
  provider,
  wire,
  fetcher = globalThis.fetch,
  auth = {},
  cache,
  ttlMs,
  timeoutMs = DEFAULT_VISION_CONFIG.timeoutMs,
  secrets = [],
  now = Date.now,
} = {}) {
  const resolvedWire = wire || model?.api || "cc";
  const providerId = provider?.id || model?.provider || provider || "";
  const modelId = model?.id || model?.modelId || model || "";
  const store = cache || new VisionCapabilityCache({ ttlMs: ttlMs ?? DEFAULT_VISION_CONFIG.probeTtlMs, now });
  const cached = store.get(providerId, modelId, resolvedWire);
  if (cached) return { ...cached, cached: true };

  const request = buildVisionProbeRequest({ model: typeof model === "object" ? model : { id: modelId, modelId, api: resolvedWire }, wire: resolvedWire, auth });
  if (!requestBodyHasImage(request.body, resolvedWire)) {
    const failed = {
      visionStatus: "unverified",
      provider: providerId,
      model: modelId,
      wire: resolvedWire,
      probed: false,
      reason: "probe request missing image content",
      cached: false,
    };
    return failed;
  }

  const started = now();
  const ac = typeof AbortController === "function" ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), timeoutMs) : null;
  let status = 0;
  let detail = "";
  let json = null;
  try {
    const res = await fetcher(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify(request.body),
      signal: ac?.signal,
    });
    status = Number(res?.status) || 0;
    const text = typeof res?.text === "function" ? await res.text() : "";
    detail = redactSecrets(String(text || "").slice(0, 400), secrets);
    try { json = text ? JSON.parse(text) : (typeof res?.json === "function" ? await res.json() : null); } catch { json = null; }
    if (!res?.ok) {
      const visionStatus = probeLooksUnsupported(status, detail) ? "unsupported" : "unverified";
      const result = {
        visionStatus,
        provider: providerId,
        model: modelId,
        wire: resolvedWire,
        probed: true,
        accepted: false,
        httpStatus: status,
        latencyMs: now() - started,
        reason: visionStatus === "unsupported" ? "provider rejected image-bearing request" : "probe failed",
        cached: false,
      };
      if (visionStatus === "unsupported") store.set(providerId, modelId, resolvedWire, result);
      return result;
    }
  } catch (error) {
    return {
      visionStatus: "unverified",
      provider: providerId,
      model: modelId,
      wire: resolvedWire,
      probed: true,
      accepted: false,
      latencyMs: now() - started,
      reason: redactSecrets(String(error?.message || error).slice(0, 200), secrets),
      cached: false,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }

  const parsed = structuredProbeResponse(json, resolvedWire);
  const accepted = parsed.ok && probeSawPattern(parsed.value);
  const result = {
    visionStatus: accepted ? "verified" : "unverified",
    provider: providerId,
    model: modelId,
    wire: resolvedWire,
    probed: true,
    accepted: !!accepted,
    httpStatus: status,
    latencyMs: now() - started,
    structured: parsed.ok,
    reason: accepted ? "image-bearing probe reported the actual corner colors" : "probe response did not verify visual perception of the probe PNG",
    cached: false,
  };
  if (accepted) store.set(providerId, modelId, resolvedWire, result);
  return result;
}

export function contactSheetDescriptor({ frames = [], columns = 4, thumbWidth = 160, thumbHeight = 90 } = {}) {
  const list = Array.isArray(frames) ? frames : [];
  const cols = Math.max(1, Math.round(columns) || 4);
  const rows = Math.max(1, Math.ceil(list.length / cols) || 1);
  return {
    kind: "contact_sheet",
    columns: cols,
    rows,
    thumbWidth,
    thumbHeight,
    width: cols * thumbWidth,
    height: rows * thumbHeight,
    frames: list.map((frame, index) => ({
      index,
      sceneId: frame?.sceneId || "",
      timestamp: frame?.timestamp ?? frame?.frameTimestamp ?? null,
      imageHash: frame?.imageHash || (frame ? hashImageBytes(frame) : ""),
    })),
  };
}

export function resizedPreviewDescriptor({ imageHash = "", sourceWidth = 0, sourceHeight = 0, maxEdge = 512 } = {}) {
  const width = Number(sourceWidth) || 0;
  const height = Number(sourceHeight) || 0;
  const edge = Math.max(16, Math.round(maxEdge) || 512);
  const scale = width && height ? Math.min(1, edge / Math.max(width, height)) : 1;
  return {
    kind: "resized_preview",
    imageHash,
    sourceWidth: width,
    sourceHeight: height,
    maxEdge: edge,
    width: width ? Math.max(1, Math.round(width * scale)) : edge,
    height: height ? Math.max(1, Math.round(height * scale)) : edge,
  };
}

export function cropRequestDescriptor({
  imageHash = "",
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  reason = "small_object",
  label = "",
} = {}) {
  const allowed = new Set(["small_object", "text", "interaction"]);
  return {
    kind: "full_resolution_crop",
    imageHash,
    x: Math.max(0, Math.round(Number(x) || 0)),
    y: Math.max(0, Math.round(Number(y) || 0)),
    width: Math.max(1, Math.round(Number(width) || 1)),
    height: Math.max(1, Math.round(Number(height) || 1)),
    reason: allowed.has(reason) ? reason : "small_object",
    label: typeof label === "string" ? label.slice(0, 120) : "",
    detail: "high",
  };
}

export function inspectionBudgetState({ used = 0, spentUsd = 0, config } = {}) {
  const cfg = normalizeVisionConfig(config);
  return {
    remainingInspections: Math.max(0, cfg.maxInspectionsPerEpisode - used),
    remainingBudgetUsd: Math.max(0, cfg.maxBudgetUsd - spentUsd),
    exhausted: used >= cfg.maxInspectionsPerEpisode || spentUsd >= cfg.maxBudgetUsd,
  };
}

export function secretsFromCatalog(catalog, settings, env) {
  return collectSecrets(catalog, settings, env);
}

function frameBytes(frame) {
  return toImageBytes(frame?.bytes || frame?.image || frame?.png || frame?.base64 || frame);
}

export function createLiveVisionInspector({
  catalog,
  settings = {},
  env = process.env,
  fetcher = globalThis.fetch,
  sessionId = "vision",
  visionConfig = {},
} = {}) {
  return async ({ frames = [], purpose = "multimodal-visual-review", episode = null } = {}) => {
    const config = normalizeVisionConfig(visionConfig);
    if (config.mode === "disabled") return { evidence: [], visionModelUsed: false, reviewKind: "geometry-only" };
    const wanted = config.visionModel || preferredVisionModelId(catalog, { catalog, ...config });
    const models = Array.isArray(catalog?.models) ? catalog.models : [];
    const model = models.find((item) => item.id === wanted || item.modelId === wanted) || null;
    if (!model || typeof fetcher !== "function") {
      return { evidence: [], visionModelUsed: false, reviewKind: "geometry-only", reason: "no verified vision model" };
    }
    const { authForModel, providerReady } = await import("./providers.mjs");
    if (!providerReady(catalog, model)) {
      return { evidence: [], visionModelUsed: false, reviewKind: "geometry-only", reason: "vision provider is not configured" };
    }
    const auth = authForModel(catalog, model, { ...settings, sessionId }, env);
    auth.sessionId = sessionId;
    auth.provider = model.provider;
    const evidence = [];
    const failures = [];
    for (const frame of Array.isArray(frames) ? frames : []) {
      const bytes = frameBytes(frame);
      if (!bytes?.length) {
        failures.push({ reason: "frame missing image bytes" });
        continue;
      }
      const started = Date.now();
      const instruction = inspectionInstruction(frame, episode);
      try {
        const imageBlock = {
          type: "image",
          mediaType: "image/png",
          base64: Buffer.from(bytes).toString("base64"),
          detail: "low",
          label: "inspection-frame",
          bytes,
        };
        const request = buildVisionProbeRequest({ model, wire: model.api, auth, imageBlock });
        request.body = applyVisionMaxTokens({
          ...request.body,
          ...(model.api === "resp"
            ? { input: [{ role: "user", content: encodeContentForWire("resp", [
              { type: "text", text: instruction },
              imageBlock,
            ]) }] }
            : model.api === "msg"
              ? { messages: [{ role: "user", content: encodeContentForWire("msg", [
                { type: "text", text: instruction },
                imageBlock,
              ]) }] }
              : { messages: [{ role: "user", content: encodeContentForWire("cc", [
                { type: "text", text: instruction },
                imageBlock,
              ]) }] }),
        }, model.api || "cc", VISION_INSPECT_MAX_TOKENS);
        const res = await fetcher(request.url, {
          method: "POST",
          headers: request.headers,
          body: JSON.stringify(request.body),
        });
        const text = typeof res?.text === "function" ? await res.text() : "";
        if (!res?.ok) {
          failures.push({ reason: `HTTP ${res?.status || 0}`, detail: String(text).slice(0, 200) });
          continue;
        }
        let json = null;
        try { json = text ? JSON.parse(text) : null; } catch { json = null; }
        const parsed = structuredProbeResponse(json, model.api || "cc");
        if (!parsed.ok || !parsed.value) {
          failures.push({ reason: "unparseable vision output" });
          continue;
        }
        const findings = structuredFindingsOf(parsed.value.findings || parsed.value.defects || parsed.value.structuredFindings || parsed.value) || [];
        evidence.push(createVisionReviewEvidence({
          imageBytesRaw: bytes,
          model: model.id,
          provider: model.provider,
          wire: model.api,
          reviewPurpose: purpose,
          frameTimestamp: Number(frame?.t ?? frame?.time ?? frame?.frameTimestamp ?? 0),
          sceneId: frame?.sceneId || "",
          structuredFindings: findings.length ? findings.map((item) => ({ ...item, sceneId: item.sceneId ?? frame?.sceneId ?? null })) : [{ kind: "inspection", summary: "frame inspected", severity: "info" }],
          latencyMs: Date.now() - started,
          requestHadImage: true,
          structuredResponse: true,
        }));
      } catch (error) {
        failures.push({ reason: String(error?.message || error).slice(0, 200) });
      }
    }
    return {
      evidence,
      failures,
      visionModelUsed: evidence.length > 0,
      reviewKind: evidence.length > 0 ? "vision-model" : "geometry-only",
    };
  };
}

export { IMAGE_MEDIA_TYPES, STRUCTURED_OUTPUT_MODES, VISION_STATUSES };
