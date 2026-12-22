# Conversational Director — model providers & structured output

Owner: provider module (`server/conversation-llm.mjs`, `tests/conversation-llm.test.mjs`).
Core engine imports this module; it does not edit shared server files.

## What the module exports

```js
import {
  createConversationProvider,   // (project, deps) -> { kind, label, model, features, complete, describe }
  providerCatalogPayload,       // ({ getSettings, getCatalog, env }) -> public catalog/status
  modelFeatures,                // (model, provider, overrides) -> { structured, tools, vision, contextTokens, jsonMode, wire }
  // helpers also exported for tests/core:
  extractJson, parsePrice, estimateCostUsd, normalizeUsage, conversationProviderError,
} from "./server/conversation-llm.mjs";
```

### `createConversationProvider(project, deps)`

`project` is a conversational project (`project.provider = { kind: "mock" | "model", model?, routing?, budgets? }`).

`deps`:

| key | meaning |
| --- | --- |
| `dataDir` | fallback source of `settings.json` when `getSettings` is not supplied |
| `getSettings()` | async/sync; the same settings object used by `server.mjs` (`providerKeys`, `providerBaseUrls`, `customEndpoints`, `model`, `temperature`, `maxTokens`, optional `modelFeatures`) |
| `getCatalog(settings)` | async/sync; should be the server's `currentCatalog(settings)` so plugin providers and discovered Ollama models are included. Falls back to `buildCatalog({ env, settings })` |
| `env` | environment object (defaults to `process.env`); used for provider env keys and custom endpoint env config |
| `fetcher(url, init)` | defaults to `globalThis.fetch`; tests inject or use a local 127.0.0.1 server |
| `mockComplete(args)` | required for `kind:"mock"`; receives `{ task, role, input, prompt, schema, project, repair, attempt }` and returns the creative object (or a JSON string) |
| `allowReal` | default `true`. `false` makes every `kind:"model"` call fail with `provider_not_configured` (no network). `TV_SHOWRUNNER_ALLOW_REAL` is **not** required: the explicit project/UI selection of a configured model is the authorization |
| `maxRepairAttempts` | default `1`, hard-capped at `2` (initial call + one bounded repair) |
| `settings`, `catalog` | optional synchronous shortcuts used for provisional feature discovery |

Returns an adapter object:

```js
{
  kind: "mock" | "model",
  label: "Mock · deterministic demo writer (no AI model, no network, zero cost)" | "Model provider · <provider:model> (<provider name>)",
  model: "mock" | "<provider:model-id>",
  features: { structured, tools, vision, contextTokens, jsonMode, wire },
  complete({ task, role, system, prompt, input, schema, validate, signal, maxTokens, temperature, model }),
  describe() // async; resolves settings/catalog and returns accurate { kind, label, model, features, configured }
}
```

`features`/`model`/`label` are computed provisionally (synchronously) at creation from the model id and
`lib/providers.mjs` heuristics, then refreshed from the real catalog on the first `complete()` / `describe()`.
`describe()` is the reliable way for the engine to read the final model/features.

`complete()` resolves to:

```js
{
  value,                 // validated object/array
  raw,                   // final raw model text (or tool-arguments JSON)
  model,                 // "provider:model-id" or "mock"
  provider, kind, wire, task, role,
  usage: {
    inputTokens, outputTokens, costUsd,
    costKnown,           // false when the catalog has no price for the model (costUsd is 0 then)
    estimated,           // true when tokens were estimated and/or price is unknown
    reported,            // true only when the provider reported both token counts
    calls                // completed provider calls included in usage (excludes rejected HTTP attempts)
  },
  attempts,              // HTTP/completion attempts made by this complete() call
  repaired,              // true when attempts > 1 and a later attempt succeeded
  native,                // true when the value came from a native tool/function call
  mock: true             // mock provider only
}
```

Model selection order for `kind:"model"`:

1. `project.provider.routing[role]` (string or `{ model }`), role e.g. `planning`, `writing`, `asset`, `scene`, `vision`, `review`
2. explicit `complete({ model })` argument
3. `project.provider.routing.default`
4. `project.provider.model`
5. `settings.model` (resolved through `lib/providers.mjs`), else `defaultModelId(catalog, settings)`

A missing/unknown model, missing provider key, missing base URL, or `allowReal:false` throws
`provider_not_configured`. **There is never a silent fallback to the mock writer.**

### Mock provider (`project.provider.kind = "mock"`)

- Never performs network calls, never reads keys, zero token/cost usage (`costUsd: 0`).
- Calls `deps.mockComplete({ task, role, input, prompt, schema, project, repair, attempt })`; an object return is used
  as-is, a string return is parsed as JSON. Output is checked against the basic schema checks and the caller's
  `validate`; the first failure triggers one repair call with `repair:true, attempt:2`.
- Label always identifies it as a deterministic mock/demo writer (`label` contains `Mock` and `no AI model`).
- An always-invalid mock result throws `invalid_output` (with `usage.calls = attempts`); a throwing mock throws
  `provider_error` (`retryable:false`).

## Configuration

### Through existing settings API / UI

The setup modal (UI owner) saves through the existing `PUT /api/settings` route in `server.mjs`; there is no
creative-specific settings endpoint.

Single model (built-in provider key):

```http
PUT /api/settings
Content-Type: application/json

{
  "model": "openai:gpt-6-luna",
  "providerKeys": { "openai": "sk-..." }
}
```

- `model` is the catalog id `provider:model-id`; an unknown id falls back to `defaultModelId` on the server.
- Keys can also come from environment variables (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `XAI_API_KEY`,
  `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENCODE_GO_NEW_KEY`/`OPENCODE_GO_API_KEY`/`OPENCODE_API_KEY`,
  `CUSTOM_OPENAI_API_KEY`, plugin `envKeys`). Settings keys take precedence over env.
- To keep an existing key while re-saving the form, send `null`, `""`, `"[redacted]"`, or omit `apiKey` (the patch
  helper keeps the previous secret). `clearProviderKeys: ["openai"]` or `providerKeys: { openai: null }` removes one.
- Base URL override: `providerBaseUrls: { openai: "http://127.0.0.1:8080/v1" }`.
- Temperature: `temperature` (0–2, default 0.7). Models with `temp:false` in the catalog never receive a
  `temperature` field, mirroring `buildRequest`.

Custom OpenAI-compatible endpoint (no built-in provider entry needed):

```http
PUT /api/settings
Content-Type: application/json

{
  "model": "custom-lab:my-model",
  "customEndpoints": [
    {
      "id": "lab",
      "name": "Lab gateway",
      "baseUrl": "http://127.0.0.1:8080/v1",
      "models": ["my-model"],
      "apiKey": "optional-bearer-token",
      "headers": { "X-Title": "Studio" }
    }
  ]
}
```

The endpoint becomes provider `custom-lab` with model id `custom-lab:my-model` (if `models` is empty the catalog
exposes `custom-lab:default`). `baseUrl` must be `http(s)://…`; `/chat/completions` is appended unless the URL
already ends with it. The same endpoint can be configured from env with `CUSTOM_OPENAI_BASE_URL`,
`CUSTOM_OPENAI_MODELS`, `CUSTOM_OPENAI_API_KEY` (provider id `custom-env`).

Custom endpoint `apiKey`/headers are stored server-side only; `GET /api/settings` returns masked `...last4` hints.
Ollama (`ollama:*`) works when `providerBaseUrls.ollama` / `OLLAMA_BASE_URL` is set or the server discovers models
via `/api/tags`; it needs no key.

### Optional per-role routing (advanced)

Single-model configuration is the default. A project may optionally store:

```jsonc
"provider": {
  "kind": "model",
  "model": "opencode-go:deepseek-v4.1-flash",
  "routing": {
    "planning": "anthropic:claude-sonnet-5-6",
    "writing": "opencode-go:deepseek-v4.1-flash",
    "review": { "model": "openai:gpt-6-luna" }
  }
}
```

Roles without an entry fall back to `routing.default`, then `project.provider.model`, then settings. Role routing
is never required and has no UI requirement beyond the advanced panel.

## Public catalog & capability discovery

`providerCatalogPayload({ getSettings, getCatalog, env })` is what `GET /api/creative/providers` and the provider
portion of `GET /api/creative/status` should return:

```jsonc
{
  "ok": true,
  "voice": "disabled",
  "configured": true,               // any model in the catalog is ready
  "models": [{
    "id": "openai:gpt-6-luna", "modelId": "gpt-6-luna", "name": "GPT-6 Luna",
    "provider": "openai", "providerName": "OpenAI", "api": "cc", "group": "...",
    "price": "$0.20 in / $1.20 out per 1M", "free": false,
    "configured": true, "temp": false, "custom": false,
    "features": { "structured": true, "tools": true, "vision": true, "contextTokens": 128000, "jsonMode": true, "wire": "cc" },
    "recommended": true
  }],
  "providers": [{ "id": "openai", "name": "OpenAI", "configured": true, "keyRequired": true,
                  "hint": "...last4", "keySource": "settings", "baseUrl": "...", "local": false, "custom": false, "plugin": false }],
  "default": "openai:gpt-6-luna",
  "selected": "openai:gpt-6-luna",
  "features": { /* features of the selected model */ },
  "status": {
    "configured": true, "kind": "model", "model": "openai:gpt-6-luna",
    "selected": "openai:gpt-6-luna", "default": "openai:gpt-6-luna",
    "features": { /* … */ }, "voice": "disabled"
  }
}
```

- `providers` comes from `lib/providers.mjs` `publicProviders()`: masked hint only, never keys, custom API keys, or
  custom header values.
- `default` is `defaultModelId(catalog, settings)`; `selected` is `settings.model` resolved to a catalog id, else
  `default`.
- `recommended` marks exactly one model: the selected/configured model when something is configured, otherwise a
  free (`$0`) catalog model when nothing is configured.
- `voice` is always `"disabled"`; this module never calls speech providers.
- `status.kind` is reported as `"model"` for the catalog view. The core `/api/creative/status` and project routes
  should set `provider.kind` from the project (`"mock"` when the user explicitly chose the demo writer).

### `modelFeatures(model, provider, overrides)` heuristics (pure, no network)

| field | rule |
| --- | --- |
| `wire` | `model.api` from the catalog (`cc` OpenAI chat/completions, `msg` Anthropic messages, `resp` OpenAI responses), else `provider.wire` (`mixed` ignored), else `cc`; unknown values → `unknown` |
| `tools` / `structured` / `jsonMode` | `cc` (built-in/plugin, not custom/ollama): all `true`. `msg`: `tools:true, structured:true, jsonMode:false`. `resp`: `structured:true, tools:false, jsonMode:false`. `custom-*` and `ollama`/local: all `false` (unknown gateway → safe prompt-JSON fallback) |
| `vision` | `openai`, `anthropic`, `gemini`, `opencode-go` → `true` (provider-level heuristic). `openrouter`/`xai` → model-name match (`gpt-*`, `claude`, `gemini`, `grok`, `vision`, …). `ollama`/custom → local vision-name match (`llava`, `qwen-vl`, `pixtral`, `gemma3`, `moondream`, …) |
| `contextTokens` | parse `"4M context"` / `"128k context"` from price/name/group first; else defaults: openai 128k, anthropic 200k, gemini 1M, opencode-go 128k, openrouter 128k, xai 131072, ollama 8192, custom/other 32k |

Overrides are merged in order provider.features → model.features → explicit third argument, e.g.:

```json
{ "modelFeatures": { "custom-lab:my-model": { "tools": true, "structured": true, "contextTokens": 64000 } } }
```

in `settings.json`, keyed by model id or provider id (`custom-lab`). The same key works in
`providerCatalogPayload` and `createConversationProvider`. Invalid values are ignored; `contextTokens` must be a
positive number.

## Structured output modes

1. **Native structured output (preferred when `features.tools`/`structured` are true)**
   - `cc`: `tools:[{type:"function",function:{name:"emit_<task>",parameters:<schema>}}]` +
     `tool_choice:{type:"function",...}`; the `tool_calls[0].function.arguments` JSON is parsed. A legacy
     `function_call` is also accepted. If the gateway answers with plain content instead, it is parsed as JSON.
   - `msg`: `tools:[{name:"emit_<task>",input_schema:<schema>}]` + `tool_choice:{type:"tool",name}`; the
     `tool_use` block's `input` is used directly.
   - `resp`: `text.format = { type:"json_schema", name:"emit_<task>", strict:false, schema:<schema> }`; output text
     is parsed (`output_text` or `output[].content[].output_text`; `function_call` items also accepted).
   - Tool mode is only used when the caller supplies an object schema; schemas with a non-object root use JSON
     mode.
   - If a gateway rejects native tools with HTTP 400/404/422 mentioning tools/functions/schema, the next bounded
     attempt automatically falls back to prompt JSON (no extra attempts beyond the repair budget).
2. **Prompt JSON fallback (models without tools, `custom-*`, `ollama`, `resp` without json_schema support)**
   - Crisp system prompt: structured creative engine + caller `system` + task JSON schema embedded as text.
   - `cc` non-custom models with `jsonMode:true` additionally receive `response_format:{type:"json_object"}`;
     custom/ollama gateways do not (many reject it).
   - Response text is extracted from plain JSON, fenced ```` ```json ```` blocks, or prose around a balanced JSON
     object/array; BOM and surrounding prose are tolerated.
3. **Validation** — every value (native or text) is checked by a lightweight JSON-schema sanity pass (top-level and
   nested `type`, `required`, `enum`, `properties`, `items`, `additionalProperties:false`; `anyOf`/`oneOf`/`allOf`
   roots are left to the caller) and then by the caller's `validate(value)`. `validate` may be sync/async, may
   throw (message is shown to the model), return `false`, or return `{ ok:false, error | errors | message }`.
4. **One bounded repair** — on invalid JSON, tool-argument parse errors, or validation failure, the next request
   includes the previous raw response (truncated to 3000 chars) and the validation problems (up to 8), and asks for
   the complete corrected result. Total attempts = `1 + maxRepairAttempts` (default 2, hard max 3). Transient
   provider errors (network, 408/425/429/5xx) consume the same bounded repair slot; non-retryable statuses
   (400/401/403/404/422) are not retried unless they are a tool-unsupported fallback.

## Errors, abort & budgets

All failures are `ConversationProviderError` (`name`, `code`, `retryable`, `status`, plus context fields). Messages
are redacted with `collectSecrets(catalog, settings, env)` + `redactSecrets`; raw keys never appear in messages or
returned objects.

| `code` | when | `retryable` | HTTP-like `status` |
| --- | --- | --- | --- |
| `provider_not_configured` | unknown model, missing key, missing/invalid base URL, `allowReal:false` | `false` | 503 |
| `provider_error` | network failure, non-2xx provider response, malformed provider body | `true` for network/408/425/429/5xx, `false` for 400/401/403/404/422 | provider status or 502 |
| `invalid_output` | still malformed JSON / schema-invalid / `validate`-rejected after all attempts | `true` (stage may retry) | 422 |
| `aborted` | `AbortSignal` already aborted or aborted in flight | `false` | 499 |

- `AbortSignal` is passed to `fetch` and checked before every attempt and before `mockComplete`; an abort stops
  further retries immediately.
- Failures after at least one completed call carry `.usage` (aggregated across completed calls), `.attempts`, and
  for `invalid_output` `.problems` (array of strings) and `.preview` (redacted, 1000 chars). `provider_error` also
  carries `.providerStatus` and `.model`.
- **Budgets**: the provider enforces per-call token cap (`maxTokens` arg → `settings.maxTokens` → 32000) and the
  bounded repair count only. `project.provider.budgets` (`maxProviderCalls`, `maxCostUsd`, `maxRepairCycles`,
  `maxStageAttempts`) are **not** enforced here — the core engine must check them before calling `complete()` and
  accumulate `project.usage` from the returned `usage` (including `usage.calls` and `usage` on thrown errors).
- Cost is an estimate from the catalog price string (`$X in / $Y out per 1M`, `$0 · …` = free); unknown price
  yields `costUsd: 0, costKnown: false, estimated: true`. Missing token usage is estimated at ~4 chars/token and
  flagged `estimated: true, reported: false`.

## Integration notes for the core engine

```js
import { createConversationProvider, providerCatalogPayload } from "./conversation-llm.mjs";

// GET /api/creative/providers and provider part of GET /api/creative/status
const payload = await providerCatalogPayload({ getSettings, getCatalog: currentCatalog, env: process.env });

// stage execution
const provider = createConversationProvider(project, {
  dataDir, getSettings, getCatalog: currentCatalog, env: process.env, mockComplete,
  // allowReal defaults to true; pass false only if the server operator wants to forbid real calls
});
const { value, usage, attempts, repaired, model } = await provider.complete({
  task: "scene.write", role: "writing", system: "…", prompt: "…", input: { brief, sceneIndex },
  schema, validate: (v) => { /* throw or return false on invalid */ }, signal: abortController.signal,
  maxTokens: 32000,
});
// account usage.calls/inputTokens/outputTokens/costUsd into project.usage, persist, record model
```

- Pass `getCatalog: currentCatalog` (server.mjs) so plugin providers and discovered Ollama models resolve; without
  it the module builds a catalog from env + settings (built-ins, custom endpoints, env Ollama base only).
- `complete()` lazily resolves settings/catalog on every call, so model/key changes saved through `/api/settings`
  take effect on the next call without recreating the adapter. `project.provider.routing` changes also apply
  immediately (the project object is read live).
- Catch errors by `error.code`; show `error.message` (already user-friendly and redacted) in activity/assistant
  messages. For `provider_not_configured`, show setup guidance and offer the explicit demo-writer option; do not
  auto-switch the project to mock.
- The adapter is stateless across calls apart from its cached `model`/`label`/`features`; concurrent `complete()`
  calls are safe (per-call totals).

## Test evidence

`node --test tests/conversation-llm.test.mjs` — 16 tests, 0 failures, ~0.4 s, fully offline (in-process fake HTTP
server on `127.0.0.1` + injected fetchers; no real keys or env vars needed; no paid calls). Repeated 5× with
identical results.

Covered: catalog payload/models/features/recommended/secret redaction; pure feature heuristics incl. overrides,
price parsing, JSON extraction; mock delegation/validation/repair/abort/no-network; cc tool-call structured output
with cost accounting; Anthropic messages tool use + headers; Responses `text.format` json_schema; custom endpoint
JSON fallback with fenced/prose extraction, invalid-then-repair, validate-failure repair; malformed tool arguments
and non-JSON text → `invalid_output`; schema mismatch/wrong type + repair prompt contents; tool-rejected 400 →
bounded JSON fallback; `provider_not_configured` (missing key, unknown model, `allowReal:false`, default-model
resolution, no mock fallback); role routing + explicit override; pre-aborted and in-flight abort; 401/500/429 and
network error classification/redaction/bounded retry; estimated usage vs reported usage; free-model zero cost.

## Honest limits

- No live paid/provider API calls were made in this worktree; wire compatibility is verified only against fake
  local servers that mimic the documented OpenAI chat/completions, Anthropic messages, and OpenAI responses shapes.
  Real gateways may differ (e.g., provider-specific tool-choice restrictions, `response_format` quirks, Gemini
  OpenAI-compat differences). The tool-rejected fallback and JSON repair loop mitigate this but are not a guarantee.
- Only non-streaming requests are sent (`stream:false`). Streaming deltas are not exposed by this module.
- The built-in schema check is intentionally partial (a pragmatic subset of JSON Schema). Complex keywords
  (`anyOf`, `$ref`, `pattern`, `minimum`, `minItems`, custom formats) are left to the caller's `validate`.
- Vision/tools/context heuristics are name/provider-based guesses, not live capability probes; use `modelFeatures`
  overrides in settings when a gateway disagrees. `custom-*` endpoints default to the safe JSON-fallback path.
- Cost estimates rely on catalog price strings; custom/plugin models without a price report `costKnown:false` and
  `costUsd:0`. Token estimates (~4 chars/token) are approximate and flagged.
- `project.provider.budgets` are not enforced here (see above); the core engine owns call/cost budgets and retry
  policy across stages.
- `providerCatalogPayload` swallows settings/catalog loader errors and falls back to a fresh catalog; if a custom
  plugin/ollama probe fails, those models may be missing from the payload for that request.
- Audio/voice is never touched; `voice` is always `"disabled"`.
