// Provider-agnostic LLM catalog, key resolution, request building, and secret masking.
// Server-stored keys never leave this module in plaintext.

export const DEFAULT_TEMPERATURE = 0.7;
export const ANTHROPIC_VERSION = "2023-06-01";
export const DEFAULT_MAX_TOKENS = 32000;
export const MIN_MAX_TOKENS = 16;
export const MAX_MAX_TOKENS = 64000;

export const VISION_STATUSES = Object.freeze(["unverified", "verified", "unsupported"]);
export const STRUCTURED_OUTPUT_MODES = Object.freeze(["json_schema", "json_object", "prompt_json"]);
export const IMAGE_MEDIA_TYPES = Object.freeze(["image/png", "image/jpeg", "image/webp"]);
export const IMAGE_DETAILS = Object.freeze(["low", "high", "auto"]);

// Complex creative stages keep the 32k reasoning-model budget. Tiny classification
// steps may use a tighter cap, but never so tight that structured JSON truncates.
export const TASK_TOKEN_BUDGETS = Object.freeze({
  "intent.extract": 8000,
  "brief.interpret": 8000,
  "assistant.reply": 8000,
  "qa.review": 12000,
  "script.review": 12000,
  concept: 16000,
  cast: 16000,
  visual: 16000,
  outline: 16000,
  "scene.breakdown": 16000,
  "revision.plan": 16000,
  "scene.write": 32000,
  "scene.revise": 32000,
  "scene.direction": 32000,
  "screenplay.write": 32000,
});

const COMPLEX_CREATIVE_TASKS = new Set([
  "scene.write", "scene.revise", "scene.direction", "screenplay.write", "outline", "concept",
]);

const GO_CC = "https://opencode.ai/inference/go/openai/v1";
const GO_MSG = "https://opencode.ai/inference/go/anthropic/v1";

export const OPENCODE_MODELS = [
  { id: "iceman-contributor-free", name: "Iceman Contributor Free", group: "Free (Go)", api: "cc", base: GO_CC, price: "$0 · contributor (may train on data)", temp: false },
  { id: "beam-contributor", name: "Beam Contributor", group: "Free (Go)", api: "cc", base: GO_CC, price: "$0 · contributor (may train on data)", temp: true },
  { id: "subq-savant-1.4-free", name: "SubQ Savant 1.4 Free", group: "Free (Go)", api: "resp", base: GO_CC, price: "$0 · 4M context", temp: false },
  { id: "hy4-flash", name: "Hy4 Flash", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.07 in / $0.28 out per 1M", temp: true },
  { id: "muse-ember-1.1", name: "Muse Ember 1.1", group: "Inexpensive (Go subscription)", api: "resp", base: GO_CC, price: "$0.07 in / $0.35 out per 1M", temp: true },
  { id: "gpt-6-luna", name: "GPT-6 Luna", group: "Inexpensive (Go subscription)", api: "resp", base: GO_CC, price: "$0.10 in / $0.50 out per 1M", temp: false },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", group: "Inexpensive (Go subscription)", api: "msg", base: GO_MSG, price: "$0.10 in / $0.50 out per 1M", temp: false },
  { id: "mimo-v2.6-flash", name: "MiMo V2.6 Flash", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.14 in / $0.28 out per 1M", temp: true },
  { id: "deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash 1214", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.15 in / $0.60 out per 1M", temp: true },
  { id: "glm-5.3-flash", name: "GLM-5.3 Flash", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.15 in / $0.50 out per 1M", temp: true },
  { id: "qwen3.8-flash", name: "Qwen3.8 Flash", group: "Inexpensive (Go subscription)", api: "msg", base: GO_MSG, price: "$0.15 in / $0.47 out per 1M", temp: true },
  { id: "minimax-m3.1-flash", name: "MiniMax M3.1 Flash", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.15 in / $0.60 out per 1M", temp: true },
  { id: "gpt-5.6-luna", name: "GPT-5.6 Luna", group: "Inexpensive (Go subscription)", api: "resp", base: GO_CC, price: "$0.20 in / $1.20 out per 1M", temp: false },
  { id: "longcat-2.5", name: "LongCat 2.5", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.30 in / $1.20 out per 1M", temp: false },
  { id: "deepseek-v4.1-flash-fast", name: "DeepSeek V4.1 Flash 1214 Fast", group: "Inexpensive (Go subscription)", api: "cc", base: GO_CC, price: "$0.30 in / $1.20 out per 1M (speed tier)", temp: true },
  { id: "minimax-m3", name: "MiniMax M3", group: "Inexpensive (Go subscription)", api: "msg", base: GO_MSG, price: "$0.30 in / $1.20 out per 1M", temp: true },
];

export const BUILTIN_PROVIDERS = [
  {
    id: "openai",
    name: "OpenAI",
    wire: "cc",
    keyRequired: true,
    envKeys: ["OPENAI_API_KEY"],
    baseUrlEnv: "OPENAI_BASE_URL",
    defaultBaseUrl: "https://api.openai.com/v1",
    models: [
      { id: "gpt-6.3-astra", name: "GPT-6.3 Astra", temp: false },
      { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", temp: false },
      { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", temp: false },
      { id: "gpt-6-luna", name: "GPT-6 Luna", temp: false },
      { id: "gpt-5.6-luna", name: "GPT-5.6 Luna", temp: false },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    wire: "msg",
    keyRequired: true,
    envKeys: ["ANTHROPIC_API_KEY"],
    defaultBaseUrl: "https://api.anthropic.com/v1",
    models: [
      { id: "claude-sonnet-5-6", name: "Claude Sonnet 5.6", temp: true },
      { id: "claude-opus-5-6", name: "Claude Opus 5.6", temp: true },
      { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", temp: true },
      { id: "claude-fable-5-2", name: "Claude Fable 5.2", temp: true },
    ],
  },
  {
    id: "xai",
    name: "xAI / Grok",
    wire: "cc",
    keyRequired: true,
    envKeys: ["XAI_API_KEY"],
    defaultBaseUrl: "https://api.x.ai/v1",
    models: [
      { id: "grok-4.7", name: "Grok 4.7", temp: true },
      { id: "grok-4.6", name: "Grok 4.6", temp: true },
      { id: "grok-4.5", name: "Grok 4.5", temp: true },
    ],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    wire: "cc",
    keyRequired: true,
    envKeys: ["OPENROUTER_API_KEY"],
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    extraHeaders: { "HTTP-Referer": "https://github.com/assetrizz-shorts", "X-Title": "AssetRizz Shorts Studio" },
    models: [
      { id: "openai/gpt-6-luna", name: "GPT-6 Luna", temp: false },
      { id: "anthropic/claude-sonnet-5.6", name: "Claude Sonnet 5.6", temp: true },
      { id: "deepseek/deepseek-v4.1-flash", name: "DeepSeek V4.1 Flash", temp: true },
      { id: "google/gemini-helium", name: "Gemini Helium", temp: true },
      { id: "x-ai/grok-4.7", name: "Grok 4.7", temp: true },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    wire: "cc",
    keyRequired: true,
    envKeys: ["GEMINI_API_KEY"],
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    models: [
      { id: "gemini-helium", name: "Gemini Helium", temp: true },
      { id: "gemini-4-neon", name: "Gemini 4 Neon", temp: true },
      { id: "gemini-3.8-flash", name: "Gemini 3.8 Flash", temp: true },
      { id: "gemini-3.5-flash-lite", name: "Gemini 3.5 Flash-Lite", temp: true },
    ],
  },
  {
    id: "ollama",
    name: "Ollama / Local",
    wire: "cc",
    keyRequired: false,
    envKeys: [],
    baseUrlEnv: "OLLAMA_BASE_URL",
    defaultBaseUrl: "http://127.0.0.1:11434/v1",
    local: true,
    models: [
      { id: "llama3.2", name: "Llama 3.2", temp: true },
      { id: "qwen2.5", name: "Qwen 2.5", temp: true },
      { id: "mistral", name: "Mistral", temp: true },
    ],
  },
  {
    id: "opencode-go",
    name: "OpenCode Go",
    wire: "mixed",
    keyRequired: true,
    envKeys: ["OPENCODE_GO_NEW_KEY", "OPENCODE_GO_API_KEY", "OPENCODE_API_KEY"],
    defaultBaseUrl: GO_CC,
    models: OPENCODE_MODELS,
  },
  {
    id: "custom",
    name: "Custom OpenAI-compatible",
    wire: "cc",
    keyRequired: false,
    envKeys: ["CUSTOM_OPENAI_API_KEY"],
    baseUrlEnv: "CUSTOM_OPENAI_BASE_URL",
    defaultBaseUrl: "",
    models: [],
  },
];

export function maskSecret(value) {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) return { configured: false, hint: "" };
  const tail = s.length <= 4 ? s : s.slice(-4);
  return { configured: true, hint: "..." + tail };
}

export function normalizeTemperature(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_TEMPERATURE;
  return value;
}

export function resolveTemperature(model, requested) {
  if (!model || model.temp === false) return undefined;
  if (typeof requested === "number" && Number.isFinite(requested)) return requested;
  return DEFAULT_TEMPERATURE;
}

export function joinUrl(base, suffix) {
  const b = String(base || "").replace(/\/+$/, "");
  const s = String(suffix || "");
  if (!b) return s;
  if (b.endsWith(s)) return b;
  return b + s;
}

export function chatCompletionsUrl(base) {
  const b = String(base || "").replace(/\/+$/, "");
  if (/\/chat\/completions$/i.test(b)) return b;
  return joinUrl(b, "/chat/completions");
}

function firstEnv(env, keys) {
  for (const k of keys || []) {
    const v = env?.[k];
    if (typeof v === "string" && v.trim()) return { value: v.trim(), source: "env", env: k };
  }
  return null;
}

function cleanId(id) {
  return typeof id === "string" && /^[A-Za-z0-9._:-]{1,80}$/.test(id) ? id : "";
}

function cleanHeaders(headers) {
  const out = {};
  if (!headers || typeof headers !== "object" || Array.isArray(headers)) return out;
  for (const [k, v] of Object.entries(headers)) {
    if (!/^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(k)) continue;
    if (typeof v !== "string") continue;
    out[k] = v.slice(0, 800);
  }
  return out;
}

function splitModels(value) {
  if (Array.isArray(value)) return value.map((x) => String(x).trim()).filter(Boolean);
  if (typeof value !== "string") return [];
  return value.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
}

export function normalizeCustomEndpoint(raw, fallbackId) {
  const id = cleanId(raw?.id) || fallbackId;
  const models = splitModels(raw?.models ?? raw?.model);
  return {
    id,
    name: String(raw?.name || "Custom endpoint").slice(0, 80),
    baseUrl: String(raw?.baseUrl || "").trim().replace(/\/+$/, ""),
    models,
    apiKey: typeof raw?.apiKey === "string" ? raw.apiKey : "",
    headers: cleanHeaders(raw?.headers),
  };
}

function envCustomEndpoint(env) {
  const baseUrl = String(env?.CUSTOM_OPENAI_BASE_URL || "").trim().replace(/\/+$/, "");
  const models = splitModels(env?.CUSTOM_OPENAI_MODELS || env?.CUSTOM_OPENAI_MODEL || "");
  if (!baseUrl && !models.length) return null;
  return normalizeCustomEndpoint({
    id: "env",
    name: "Custom (environment)",
    baseUrl,
    models: models.length ? models : ["custom-model"],
    apiKey: env?.CUSTOM_OPENAI_API_KEY || "",
    headers: {},
  }, "env");
}

function providerKey(provider, env, settings) {
  const stored = settings?.providerKeys?.[provider.id];
  if (typeof stored === "string" && stored.trim()) return { value: stored.trim(), source: "settings" };
  return firstEnv(env, provider.envKeys);
}

function providerBase(provider, env, settings) {
  const stored = settings?.providerBaseUrls?.[provider.id];
  if (typeof stored === "string" && stored.trim()) return stored.trim().replace(/\/+$/, "");
  if (provider.baseUrlEnv && env?.[provider.baseUrlEnv]) return String(env[provider.baseUrlEnv]).trim().replace(/\/+$/, "");
  return provider.defaultBaseUrl || "";
}

function qualify(providerId, modelId) {
  return providerId + ":" + modelId;
}

function pluginProvider(def) {
  const id = cleanId(def?.id);
  if (!id) throw new Error("provider requires an id");
  return {
    id,
    name: String(def.name || id),
    wire: def.wire || def.api || "cc",
    keyRequired: def.keyRequired !== false && !def.local,
    envKeys: def.envKeys || (def.keyEnv ? [def.keyEnv] : []),
    baseUrlEnv: def.baseUrlEnv || "",
    defaultBaseUrl: def.defaultBaseUrl || def.baseUrl || "",
    extraHeaders: cleanHeaders(def.headers || def.extraHeaders),
    models: Array.isArray(def.models) ? def.models : [],
    plugin: true,
    local: !!def.local,
  };
}

export function buildCatalog({ env = {}, settings = {}, pluginProviders = [], ollamaModels = [] } = {}) {
  const providers = [];
  const models = [];

  const defs = [
    ...BUILTIN_PROVIDERS,
    ...pluginProviders.map(pluginProvider),
  ];

  for (const def of defs) {
    if (def.id === "custom") continue;
    const key = providerKey(def, env, settings);
    const baseUrl = providerBase(def, env, settings);
    const configured = def.id === "ollama"
      ? !!(ollamaModels.length || (def.baseUrlEnv && env?.[def.baseUrlEnv]) || settings?.providerBaseUrls?.ollama)
      : def.keyRequired ? !!key : !!(baseUrl || def.local);
    const list = def.id === "ollama" && ollamaModels.length ? ollamaModels : def.models;
    providers.push({
      id: def.id,
      name: def.name,
      wire: def.wire,
      keyRequired: !!def.keyRequired,
      configured,
      keySource: key?.source || (def.keyRequired ? "" : "none"),
      keyHint: key ? maskSecret(key.value).hint : "",
      baseUrl,
      envKeys: def.envKeys,
      local: !!def.local,
      plugin: !!def.plugin,
    });
    for (const m of list) {
      const modelId = m.id || m;
      models.push({
        id: qualify(def.id, modelId),
        modelId,
        name: m.name || modelId,
        group: def.name + (m.group ? " · " + m.group : ""),
        provider: def.id,
        providerName: def.name,
        api: m.api || (def.wire === "mixed" ? "cc" : def.wire) || "cc",
        base: m.base || baseUrl,
        price: m.price || "",
        temp: m.temp !== false,
        configured,
        visionStatus: "unverified",
        structuredOutputMode: structuredOutputModeForModel({ ...m, provider: def.id, custom: false }, def),
      });
    }
  }

  const customDefs = [];
  const envCustom = envCustomEndpoint(env);
  if (envCustom) customDefs.push({ ...envCustom, source: "env" });
  for (const raw of settings.customEndpoints || []) {
    const ep = normalizeCustomEndpoint(raw, "");
    if (!ep.id || !ep.baseUrl) continue;
    customDefs.push({ ...ep, source: "settings" });
  }

  for (const ep of customDefs) {
    const providerId = "custom-" + ep.id;
    const configured = !!ep.baseUrl;
    providers.push({
      id: providerId,
      name: ep.name,
      wire: "cc",
      keyRequired: false,
      configured,
      keySource: ep.apiKey ? ep.source : "none",
      keyHint: ep.apiKey ? maskSecret(ep.apiKey).hint : "",
      baseUrl: ep.baseUrl,
      custom: true,
      endpointId: ep.id,
    });
    const modelIds = ep.models.length ? ep.models : ["default"];
    for (const modelId of modelIds) {
      models.push({
        id: qualify(providerId, modelId),
        modelId,
        name: modelId,
        group: ep.name,
        provider: providerId,
        providerName: ep.name,
        api: "cc",
        base: ep.baseUrl,
        price: "",
        temp: true,
        configured,
        custom: true,
        visionStatus: "unverified",
        structuredOutputMode: "prompt_json",
      });
    }
  }

  return { providers, models, customEndpoints: customDefs, pluginProviders: defs.filter((d) => d.plugin) };
}

export function resolveModel(catalog, requested, fallback) {
  const models = catalog?.models || [];
  const want = String(requested || fallback || "").trim();
  if (!want) return models.find((m) => m.configured) || models[0] || null;
  const exact = models.find((m) => m.id === want);
  if (exact) return exact;
  const bare = models.filter((m) => m.modelId === want);
  if (bare.length === 1) return bare[0];
  const opencode = bare.find((m) => m.provider === "opencode-go");
  if (opencode) return opencode;
  return bare[0] || null;
}

export function defaultModelId(catalog, settings) {
  const resolved = resolveModel(catalog, settings?.model, "");
  if (resolved) return resolved.id;
  const ready = (catalog.models || []).find((m) => m.configured);
  return ready?.id || "opencode-go:deepseek-v4.1-flash";
}

function secretFor(catalog, model, settings, env) {
  if (!model) return "";
  if (model.provider?.startsWith("custom-")) {
    const ep = (catalog.customEndpoints || []).find((e) => "custom-" + e.id === model.provider);
    return ep?.apiKey || "";
  }
  const def = [...BUILTIN_PROVIDERS, ...(catalog.pluginProviders || [])].find((p) => p.id === model.provider);
  if (!def) return "";
  return providerKey(def, env, settings)?.value || "";
}

export function collectSecrets(catalog, settings, env) {
  const secrets = new Set();
  const add = (v) => { if (typeof v === "string" && v.trim().length >= 4) secrets.add(v.trim()); };
  for (const p of BUILTIN_PROVIDERS) {
    const key = providerKey(p, env, settings);
    if (key) add(key.value);
  }
  for (const p of catalog?.pluginProviders || []) {
    const key = providerKey(p, env, settings);
    if (key) add(key.value);
  }
  for (const ep of catalog?.customEndpoints || []) {
    add(ep.apiKey);
    for (const v of Object.values(ep.headers || {})) add(v);
  }
  for (const v of Object.values(settings?.providerKeys || {})) add(v);
  return [...secrets];
}

export function redactSecrets(text, secrets) {
  let out = String(text ?? "");
  for (const s of secrets || []) {
    if (!s) continue;
    out = out.split(s).join("[redacted]");
  }
  return out;
}

export function isReasoningModel(model) {
  const id = String(model?.id || model?.modelId || model || "").toLowerCase();
  return /deepseek|reasoner|thinking|flash/.test(id);
}

export function maxTokensForTask(task, { model, settings, requested } = {}) {
  if (Number.isFinite(Number(requested)) && Number(requested) > 0) {
    return Math.round(Math.min(MAX_MAX_TOKENS, Math.max(MIN_MAX_TOKENS, Number(requested))));
  }
  const taskKey = String(task || "");
  const override = settings?.taskMaxTokens?.[taskKey];
  if (Number.isFinite(Number(override)) && Number(override) > 0) {
    return Math.round(Math.min(MAX_MAX_TOKENS, Math.max(MIN_MAX_TOKENS, Number(override))));
  }
  const budget = TASK_TOKEN_BUDGETS[taskKey];
  const fallback = Number.isFinite(Number(settings?.maxTokens)) && Number(settings.maxTokens) > 0
    ? Math.round(Number(settings.maxTokens))
    : DEFAULT_MAX_TOKENS;
  if (!budget) return fallback;
  // Reasoning models spend completion budget on hidden chain-of-thought.
  // Never drop complex creative stages below 32k, and never starve classification.
  if (isReasoningModel(model) && COMPLEX_CREATIVE_TASKS.has(taskKey)) return Math.max(budget, DEFAULT_MAX_TOKENS);
  if (isReasoningModel(model) && budget < 8000) return 8000;
  return budget;
}

export function normalizeProviderAttempt(raw = {}) {
  const usage = raw.usage && typeof raw.usage === "object" ? raw.usage : {};
  const reasoning = usage.reasoningTokens
    ?? usage.reasoning_tokens
    ?? usage.completion_tokens_details?.reasoning_tokens
    ?? usage.output_tokens_details?.reasoning_tokens
    ?? raw.reasoningTokens
    ?? null;
  const fallback = raw.fallback && typeof raw.fallback === "object" ? raw.fallback : null;
  return {
    provider: raw.provider || raw.model?.provider || null,
    model: raw.modelId || raw.model?.id || raw.model || null,
    task: raw.task || null,
    maxTokens: Number.isFinite(Number(raw.maxTokens)) ? Number(raw.maxTokens) : null,
    inputTokens: Number.isFinite(Number(usage.inputTokens ?? usage.prompt_tokens ?? raw.inputTokens))
      ? Number(usage.inputTokens ?? usage.prompt_tokens ?? raw.inputTokens) : null,
    outputTokens: Number.isFinite(Number(usage.outputTokens ?? usage.completion_tokens ?? raw.outputTokens))
      ? Number(usage.outputTokens ?? usage.completion_tokens ?? raw.outputTokens) : null,
    reasoningTokens: Number.isFinite(Number(reasoning)) ? Number(reasoning) : null,
    finishReason: raw.finishReason ?? raw.finish_reason ?? raw.finish ?? null,
    durationMs: Number.isFinite(Number(raw.durationMs ?? raw.elapsedMs)) ? Number(raw.durationMs ?? raw.elapsedMs) : null,
    retries: Number.isFinite(Number(raw.retries)) ? Number(raw.retries) : 0,
    validationFailures: Number.isFinite(Number(raw.validationFailures)) ? Number(raw.validationFailures) : 0,
    repairAttempts: Number.isFinite(Number(raw.repairAttempts)) ? Number(raw.repairAttempts) : 0,
    fallback: fallback ? {
      used: true,
      reason: fallback.reason || raw.fallbackReason || "unspecified",
      stage: fallback.stage || raw.task || null,
      kind: fallback.kind || "deterministic",
      lostCreativeInfo: fallback.lostCreativeInfo || fallback.lost || [],
      requiresReview: fallback.requiresReview !== false,
    } : (raw.fallbackReason ? {
      used: true,
      reason: raw.fallbackReason,
      stage: raw.task || null,
      kind: "deterministic",
      lostCreativeInfo: raw.lostCreativeInfo || [],
      requiresReview: true,
    } : { used: false }),
    authoredBy: raw.authoredBy || (fallback || raw.fallbackReason ? "deterministic-fallback" : "model"),
    accepted: raw.accepted === true,
  };
}

export function recordProviderAttempt(log, attempt) {
  const row = normalizeProviderAttempt(attempt);
  if (Array.isArray(log)) log.push(row);
  return row;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function cleanBase64(value) {
  const raw = String(value || "").replace(/\s+/g, "");
  if (!raw || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) return "";
  return raw;
}

export function isImageContentBlock(block) {
  if (!isPlainObject(block)) return false;
  if (block.type === "image") return true;
  if (block.type === "image_url" || block.type === "input_image") return true;
  return false;
}

export function normalizeImageContentBlock(block) {
  if (!isPlainObject(block)) return null;
  let mediaType = String(block.mediaType || block.media_type || block.mimeType || "").toLowerCase();
  let base64 = cleanBase64(block.base64 || block.data || "");
  const detail = IMAGE_DETAILS.includes(block.detail) ? block.detail : undefined;
  const label = typeof block.label === "string" && block.label.trim() ? block.label.trim().slice(0, 120) : undefined;

  if ((!mediaType || !base64) && typeof block.image_url === "string") {
    const parsed = parseDataUrl(block.image_url);
    if (parsed) {
      mediaType = mediaType || parsed.mediaType;
      base64 = base64 || parsed.base64;
    }
  } else if ((!mediaType || !base64) && isPlainObject(block.image_url) && typeof block.image_url.url === "string") {
    const parsed = parseDataUrl(block.image_url.url);
    if (parsed) {
      mediaType = mediaType || parsed.mediaType;
      base64 = base64 || parsed.base64;
    }
  } else if ((!mediaType || !base64) && isPlainObject(block.source)) {
    mediaType = mediaType || String(block.source.media_type || block.source.mediaType || "").toLowerCase();
    base64 = base64 || cleanBase64(block.source.data || "");
  }

  if (!IMAGE_MEDIA_TYPES.includes(mediaType) || !base64) return null;
  const out = { type: "image", mediaType, base64 };
  if (detail) out.detail = detail;
  if (label) out.label = label;
  return out;
}

function parseDataUrl(url) {
  const match = String(url || "").match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const mediaType = match[1].toLowerCase();
  const base64 = cleanBase64(match[2]);
  if (!IMAGE_MEDIA_TYPES.includes(mediaType) || !base64) return null;
  return { mediaType, base64 };
}

function textFromPart(part) {
  if (typeof part === "string") return part;
  if (!isPlainObject(part)) return "";
  if (typeof part.text === "string") return part.text;
  if (typeof part.content === "string") return part.content;
  return "";
}

function alreadyEncodedImage(part, api) {
  if (!isPlainObject(part)) return false;
  if (api === "cc") return part.type === "image_url" && isPlainObject(part.image_url) && typeof part.image_url.url === "string";
  if (api === "resp") return part.type === "input_image" && typeof part.image_url === "string";
  return part.type === "image" && isPlainObject(part.source) && part.source.type === "base64" && typeof part.source.data === "string";
}

export function encodeImageContentBlock(block, api = "cc") {
  if (alreadyEncodedImage(block, api)) return block;
  const image = normalizeImageContentBlock(block);
  if (!image) return null;
  const dataUrl = "data:" + image.mediaType + ";base64," + image.base64;
  if (api === "resp") {
    const part = { type: "input_image", image_url: dataUrl };
    if (image.detail) part.detail = image.detail;
    return part;
  }
  if (api === "msg") {
    return {
      type: "image",
      source: { type: "base64", media_type: image.mediaType, data: image.base64 },
    };
  }
  const imageUrl = { url: dataUrl };
  if (image.detail) imageUrl.detail = image.detail;
  return { type: "image_url", image_url: imageUrl };
}

export function encodeContentForWire(api, content) {
  if (content == null || typeof content === "string") return content;
  if (!Array.isArray(content)) return content;
  const wire = api === "resp" || api === "msg" ? api : "cc";
  const encoded = [];
  for (const part of content) {
    if (typeof part === "string") {
      if (wire === "resp") encoded.push({ type: "input_text", text: part });
      else encoded.push({ type: "text", text: part });
      continue;
    }
    if (alreadyEncodedImage(part, wire) || (wire === "cc" && part?.type === "text") || (wire === "resp" && part?.type === "input_text") || (wire === "msg" && part?.type === "text" && !part.source)) {
      encoded.push(part);
      continue;
    }
    if (isImageContentBlock(part) || part?.type === "image") {
      const image = encodeImageContentBlock(part, wire);
      if (image) encoded.push(image);
      continue;
    }
    const text = textFromPart(part);
    if (text) {
      if (wire === "resp") encoded.push({ type: "input_text", text });
      else encoded.push({ type: "text", text });
    }
  }
  if (!encoded.length) return "";
  return encoded;
}

export function encodeMessagesForWire(api, messages) {
  return (Array.isArray(messages) ? messages : []).map((message) => {
    if (!message || typeof message !== "object") return message;
    if (typeof message.content === "string" || message.content == null) return message;
    return { ...message, content: encodeContentForWire(api, message.content) };
  });
}

export function contentHasImage(content) {
  if (!Array.isArray(content)) return false;
  return content.some((part) => isImageContentBlock(part) || alreadyEncodedImage(part, "cc") || alreadyEncodedImage(part, "resp") || alreadyEncodedImage(part, "msg"));
}

export function requestBodyHasImage(body, api = "cc") {
  if (!body || typeof body !== "object") return false;
  if (api === "resp") {
    const input = Array.isArray(body.input) ? body.input : [];
    return input.some((item) => contentHasImage(item?.content) || (Array.isArray(item?.content) && item.content.some((part) => part?.type === "input_image")));
  }
  const messages = Array.isArray(body.messages) ? body.messages : [];
  return messages.some((message) => contentHasImage(message?.content));
}

function wireForModel(model, provider) {
  const raw = String(model?.api || (provider?.wire && provider.wire !== "mixed" ? provider.wire : "") || "cc").toLowerCase();
  return ["cc", "msg", "resp"].includes(raw) ? raw : "cc";
}

export function structuredOutputModeForModel(model, provider) {
  const custom = !!(model?.custom || provider?.custom || String(model?.provider || provider?.id || "").startsWith("custom-"));
  const local = !!(provider?.local || model?.provider === "ollama" || provider?.id === "ollama");
  if (custom || local) return "prompt_json";
  const wire = wireForModel(model, provider);
  if (wire === "resp" || wire === "msg") return "json_schema";
  if (wire === "cc") return "json_object";
  return "prompt_json";
}

export function normalizeVisionStatus(value) {
  return VISION_STATUSES.includes(value) ? value : "unverified";
}

export function capabilityRecordForModel(model, provider, overrides) {
  const m = model && typeof model === "object" ? model : { id: String(model || "") };
  const p = provider && typeof provider === "object" ? provider : {};
  const fullId = String(m.id || "");
  const modelId = String(m.modelId || fullId.split(":").slice(1).join(":") || fullId);
  const providerId = String(m.provider || p.id || fullId.split(":")[0] || "");
  const wire = wireForModel(m, p);
  let visionStatus = "unverified";
  for (const source of [p.features, m.features, m, overrides]) {
    if (source && VISION_STATUSES.includes(source.visionStatus)) visionStatus = source.visionStatus;
  }
  let structuredOutputMode = structuredOutputModeForModel(m, p);
  for (const source of [p.features, m.features, m, overrides]) {
    if (source && STRUCTURED_OUTPUT_MODES.includes(source.structuredOutputMode)) structuredOutputMode = source.structuredOutputMode;
  }
  return {
    id: fullId || (providerId && modelId ? providerId + ":" + modelId : modelId),
    modelId,
    provider: providerId,
    wire,
    visionStatus: normalizeVisionStatus(visionStatus),
    structuredOutputMode,
  };
}

export function buildRequest(model, system, messages, opts, auth) {
  const key = auth?.apiKey || "";
  const headers = {
    "Content-Type": "application/json",
    "User-Agent": auth?.userAgent || "assetrizz-shorts/1.0",
    ...(auth?.extraHeaders || {}),
  };
  const temperature = resolveTemperature(model, opts?.temperature);
  const maxTokens = opts?.maxTokens || (opts?.task ? maxTokensForTask(opts.task, { model, settings: opts.settings }) : DEFAULT_MAX_TOKENS);
  const api = model.api || "cc";
  const encodedMessages = encodeMessagesForWire(api, messages);

  if (api === "cc") {
    if (key) headers.Authorization = "Bearer " + key;
    const body = {
      model: model.modelId,
      messages: [...(system ? [{ role: "system", content: system }] : []), ...encodedMessages],
      stream: true,
      max_tokens: maxTokens,
    };
    if (temperature !== undefined) body.temperature = temperature;
    return { url: chatCompletionsUrl(model.base), headers, body };
  }

  if (api === "resp") {
    if (key) headers.Authorization = "Bearer " + key;
    const body = {
      model: model.modelId,
      input: encodedMessages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
      max_output_tokens: maxTokens,
      store: false,
    };
    if (system) body.instructions = system;
    if (temperature !== undefined) body.temperature = temperature;
    return { url: joinUrl(model.base, "/responses"), headers, body };
  }

  if (key) {
    headers["x-api-key"] = key;
    if (model.provider === "opencode-go") headers.Authorization = "Bearer " + key;
  }
  headers["anthropic-version"] = ANTHROPIC_VERSION;
  const body = { model: model.modelId, messages: encodedMessages, stream: true, max_tokens: maxTokens };
  if (system) body.system = system;
  if (temperature !== undefined) body.temperature = temperature;
  return { url: joinUrl(model.base, "/messages"), headers, body };
}

export function authForModel(catalog, model, settings, env) {
  const apiKey = secretFor(catalog, model, settings, env);
  let extraHeaders = {};
  if (model?.provider === "openrouter") {
    extraHeaders = { "HTTP-Referer": "http://127.0.0.1", "X-Title": "AssetRizz Shorts Studio" };
  }
  if (model?.provider === "opencode-go") {
    extraHeaders = { "x-opencode-session": "shorts-" + (settings?.sessionId || "none") };
  }
  if (model?.custom) {
    const ep = (catalog.customEndpoints || []).find((e) => "custom-" + e.id === model.provider);
    extraHeaders = { ...(ep?.headers || {}) };
  }
  const plugin = (catalog.pluginProviders || []).find((p) => p.id === model?.provider);
  if (plugin?.extraHeaders) extraHeaders = { ...plugin.extraHeaders, ...extraHeaders };
  return { apiKey, extraHeaders };
}

export function publicProviders(catalog) {
  return (catalog.providers || []).map((p) => ({
    id: p.id,
    name: p.name,
    configured: !!p.configured,
    keyRequired: !!p.keyRequired,
    hint: p.keyHint || "",
    keySource: p.keySource || "",
    baseUrl: p.baseUrl || "",
    local: !!p.local,
    custom: !!p.custom,
    plugin: !!p.plugin,
  }));
}

export function publicModels(catalog) {
  return (catalog.models || []).map((m) => ({
    id: m.id,
    modelId: m.modelId,
    name: m.name,
    group: m.group,
    provider: m.provider,
    providerName: m.providerName,
    api: m.api,
    price: m.price || "",
    temp: m.temp !== false,
    configured: !!m.configured,
    visionStatus: normalizeVisionStatus(m.visionStatus),
    structuredOutputMode: STRUCTURED_OUTPUT_MODES.includes(m.structuredOutputMode) ? m.structuredOutputMode : structuredOutputModeForModel(m),
  }));
}

export function publicCustomEndpoints(catalog) {
  return (catalog.customEndpoints || []).map((ep) => ({
    id: ep.id,
    name: ep.name,
    baseUrl: ep.baseUrl,
    models: ep.models,
    source: ep.source,
    apiKey: maskSecret(ep.apiKey),
    headers: Object.fromEntries(Object.entries(ep.headers || {}).map(([k, v]) => [k, maskSecret(v)])),
  }));
}

export function publicSettings(settings, catalog) {
  const { providerKeys, customEndpoints, ...rest } = settings || {};
  return {
    ...rest,
    temperature: normalizeTemperature(rest.temperature),
    model: defaultModelId(catalog, settings),
    providers: publicProviders(catalog),
    customEndpoints: publicCustomEndpoints(catalog).filter((ep) => ep.source === "settings"),
  };
}

function keepOrReplaceSecret(incoming, previous) {
  if (incoming == null) return previous || "";
  if (typeof incoming !== "string") return previous || "";
  const v = incoming.trim();
  if (!v) return previous || "";
  if (v === "[redacted]" || /^\.\.\./.test(v) || /^•+$/.test(v)) return previous || "";
  return v;
}

export function applySettingsPatch(current, body) {
  const next = { ...current, include: { ...(current.include || {}) }, providerKeys: { ...(current.providerKeys || {}) }, providerBaseUrls: { ...(current.providerBaseUrls || {}) } };
  if (body.include && typeof body.include === "object") {
    for (const [k, v] of Object.entries(body.include)) if (typeof v === "boolean") next.include[k] = v;
  }
  if (typeof body.memoryWrite === "boolean") next.memoryWrite = body.memoryWrite;
  if (typeof body.model === "string" && body.model.trim()) next.model = body.model.trim();
  if (typeof body.temperature === "number" && body.temperature >= 0 && body.temperature <= 2) next.temperature = body.temperature;
  if (typeof body.maxTokens === "number" && body.maxTokens >= 16 && body.maxTokens <= 64000) next.maxTokens = Math.round(body.maxTokens);
  if (body.taskMaxTokens && typeof body.taskMaxTokens === "object" && !Array.isArray(body.taskMaxTokens)) {
    const map = { ...(current.taskMaxTokens || {}) };
    for (const [task, value] of Object.entries(body.taskMaxTokens)) {
      if (!task || task.length > 80) continue;
      if (value == null) { delete map[task]; continue; }
      const n = Number(value);
      if (Number.isFinite(n) && n >= 16 && n <= 64000) map[task] = Math.round(n);
    }
    next.taskMaxTokens = map;
  }
  if (typeof body.allowCustomLooks === 'boolean') next.allowCustomLooks = body.allowCustomLooks;
  if (typeof body.productionSwarmEnabled === 'boolean') next.productionSwarmEnabled = body.productionSwarmEnabled;
  if (typeof body.conversationSwarmEnabled === 'boolean') next.conversationSwarmEnabled = body.conversationSwarmEnabled;
  if (typeof body.productionSwarmLive === 'boolean') next.productionSwarmLive = body.productionSwarmLive;
  if (body.productionSwarmConcurrency === 'adaptive' || body.productionSwarmConcurrency === 1 || (typeof body.productionSwarmConcurrency === 'number' && body.productionSwarmConcurrency >= 1 && body.productionSwarmConcurrency <= 12)) {
    next.productionSwarmConcurrency = body.productionSwarmConcurrency;
  }
  next.voiceEnabled = false;
  if (body.modelFeatures && typeof body.modelFeatures === "object" && !Array.isArray(body.modelFeatures)) {
    const map = { ...(current.modelFeatures || {}) };
    for (const [key, raw] of Object.entries(body.modelFeatures)) {
      if (!key || key.length > 160) continue;
      if (raw === null) { delete map[key]; continue; }
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
      const clean = {};
      for (const f of ["structured", "tools", "vision", "jsonMode"]) if (typeof raw[f] === "boolean") clean[f] = raw[f];
      const ctx = Number(raw.contextTokens);
      if (Number.isFinite(ctx) && ctx >= 1024 && ctx <= 10000000) clean.contextTokens = Math.round(ctx);
      if (typeof raw.wire === "string" && ["cc", "msg", "resp"].includes(raw.wire)) clean.wire = raw.wire;
      if (VISION_STATUSES.includes(raw.visionStatus)) clean.visionStatus = raw.visionStatus;
      if (STRUCTURED_OUTPUT_MODES.includes(raw.structuredOutputMode)) clean.structuredOutputMode = raw.structuredOutputMode;
      if (Object.keys(clean).length) map[key] = clean; else delete map[key];
    }
    next.modelFeatures = map;
  }

  if (body.providerKeys && typeof body.providerKeys === "object") {
    for (const [id, value] of Object.entries(body.providerKeys)) {
      if (!cleanId(id)) continue;
      if (value === null || body.clearProviderKeys?.includes?.(id)) {
        delete next.providerKeys[id];
        continue;
      }
      const kept = keepOrReplaceSecret(value, next.providerKeys[id]);
      if (kept) next.providerKeys[id] = kept;
    }
  }
  if (Array.isArray(body.clearProviderKeys)) {
    for (const id of body.clearProviderKeys) delete next.providerKeys[id];
  }
  if (body.providerBaseUrls && typeof body.providerBaseUrls === "object") {
    for (const [id, value] of Object.entries(body.providerBaseUrls)) {
      if (!cleanId(id) || typeof value !== "string") continue;
      const url = value.trim().replace(/\/+$/, "");
      if (!url) delete next.providerBaseUrls[id];
      else next.providerBaseUrls[id] = url;
    }
  }
  if (Array.isArray(body.customEndpoints)) {
    const prev = new Map((current.customEndpoints || []).map((ep) => [ep.id, ep]));
    next.customEndpoints = [];
    for (const raw of body.customEndpoints) {
      const id = cleanId(raw?.id) || ("ep_" + Math.random().toString(36).slice(2, 10));
      const before = prev.get(id) || {};
      const ep = normalizeCustomEndpoint({ ...raw, id }, id);
      if (!ep.baseUrl) continue;
      if (!/^https?:\/\//i.test(ep.baseUrl)) continue;
      ep.apiKey = raw?.clearApiKey ? "" : keepOrReplaceSecret(raw?.apiKey, before.apiKey);
      const headers = {};
      const incomingHeaders = raw?.headers && typeof raw.headers === "object" ? raw.headers : before.headers || {};
      for (const [k, v] of Object.entries(cleanHeaders(incomingHeaders))) {
        headers[k] = keepOrReplaceSecret(v, before.headers?.[k]);
      }
      ep.headers = headers;
      next.customEndpoints.push(ep);
    }
  }
  return next;
}

export function providerReady(catalog, model) {
  if (!model) return false;
  const provider = (catalog.providers || []).find((p) => p.id === model.provider);
  if (!provider) return false;
  if (!provider.keyRequired) return !!provider.configured;
  return !!provider.configured;
}

export function missingKeyMessage(catalog, model) {
  const provider = (catalog.providers || []).find((p) => p.id === model?.provider);
  const name = provider?.name || model?.providerName || "the selected provider";
  const envKeys = BUILTIN_PROVIDERS.find((p) => p.id === model?.provider)?.envKeys || [];
  const hint = envKeys.length ? " Set " + envKeys.join(" or ") + ", or add a key in Settings." : " Add a key in Settings.";
  return "No API key configured for " + name + "." + hint;
}
