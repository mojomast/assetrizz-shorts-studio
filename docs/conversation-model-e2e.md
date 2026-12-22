# Conversational Director — model-path end-to-end acceptance

Owner: `studio/conv-model-e2e` (verification only; no production source changed).
Script: `scripts/accept-conversation-model.mjs` (reproducible, ~8 s, offline).
Evidence: `docs/evidence/conversation-model-e2e/evidence.json` (machine-readable summary written by the script).

> **Fake local provider = NOT real inference.** The script starts a local fake
> OpenAI-compatible HTTP server on `127.0.0.1:<ephemeral>` that synthesizes every
> structured payload deterministically. No real provider, API key, paid call, or
> external network host is used. The label appears in the endpoint name, the
> assistant reply, and the project logline marker (`LOCAL_FAKE_MODEL`).

## How to reproduce

```sh
cd worktrees/conv-model-e2e
node scripts/accept-conversation-model.mjs
```

Expected final line: `PASS in ~8s — total fake HTTP requests: 50 ...`.
The script:

1. Creates a temp directory under the OS temp dir and a temp `DATA_DIR`; picks
   ephemeral `127.0.0.1` ports (asserted not `8795`, `18960`, `18961`).
2. Starts the **real** `server.mjs` child process with a clean env (17 vars:
   `PATH`, Windows shell vars, temp paths, `DATA_DIR`, `HOSTS`, `PORT`,
   `VIEWER_PORT`, `NODE_ENV=test`). It asserts no `OPENAI_*`, `ANTHROPIC_*`,
   `OPENROUTER_*`, `GEMINI_*`, `XAI_*`, `OPENCODE_*`, `CUSTOM_OPENAI_*`,
   `OLLAMA_*`, `TV_SHOWRUNNER_*` variable is present. The worktree has no `.env`
   (server.mjs would otherwise load one).
3. Configures the fake endpoint **through the real API**:
   `PUT /api/settings` with `model: "custom-lab:fake-creative"` and
   `customEndpoints: [{ id:"lab", baseUrl:"http://127.0.0.1:<port>/v1",
   models:["fake-creative"], apiKey:"sk-local-fake-secret-…7890",
   headers:{"X-Fake-Auth":"local-header-secret-…3210"} }]`.
   Verifies `GET /api/settings`, `GET /api/creative/providers`, `GET /api/models`,
   `GET /api/creative/status` and that keys are masked (`...7890`, `...3210`) and
   never returned in clear text.
4. Runs the scenarios below. Every outgoing model request is logged by the fake
   server (task, tool vs JSON mode, headers, status, repair hint); the fake server
   answers with schema-valid payloads or the injected fault.
5. Cleans up the child process, fake server, and temp directory.

## What the fake server observes and returns

- Route: `POST /v1/chat/completions` only (`stream:false`), model id
  `fake-creative` (custom endpoint) or `gpt-6-luna` (built-in `openai:*` override).
- Request shape inspected per call: `tools`/`tool_choice` present + tool name
  `emit_<task>`; otherwise system prompt embeds the JSON schema and user prompt
  contains `Task: <task>.` + input JSON + `INPUT (JSON):` block. The fake server
  records `hasTaskInPrompt`, `hasInputJson`, `hasSchemaInSystem`,
  `schemaRootObject`, `toolMode`, `jsonMode`, `repairHint`, auth/header presence.
- Structured responses:
  - **Native tool mode** (`tools` + `tool_choice` supplied): `choices[0].message.tool_calls[0].function.arguments = JSON.stringify(value)`, `finish_reason:"tool_calls"`.
  - **JSON-content fallback**: `choices[0].message.content = JSON.stringify(value)`, `finish_reason:"stop"`.
  - `usage` reports `prompt_tokens`/`completion_tokens` computed from the actual
    prompt/response sizes (reported, not estimated, in these runs).
- Schema-valid payloads are synthesized for all tasks: `brief.interpret`,
  `concept`, `cast`, `visual`, `outline`, `scene.write`, `scene.direction`,
  `revision.plan`, `assistant.reply`. The concept title is
  `The Local Fake Signal`, the logline starts with `LOCAL_FAKE_MODEL:`, character
  names are `Mara Quill`/`Theo Vale`, scene dialogue is
  `Fake local signal, take one.` / `It is getting closer now.` (revision:
  `Fake local signal, now with extra jokes.` / `It is getting closer and sillier.`).

## Results (last run)

`PASS in ~8 s` (7.5–8.2 s across runs), **50** fake HTTP requests, all `POST /v1/chat/completions`, all
recognized tasks (token counts vary by a few tokens run-to-run because dynamic
state is embedded in later-stage prompts; counts below are from the last run):
`assistant.reply, brief.interpret, cast, concept, outline, revision.plan, scene.direction, scene.write, visual`.
Request modes across all scenarios: `tools/tool_calls` 26,
`json_content_fallback` 17, `json_content+response_format` 7.

### 1. Custom endpoint (JSON-content fallback), full production

- Settings: `providers.selected = custom-lab:fake-creative`,
  `features = {structured:false, tools:false, jsonMode:false, wire:"cc", …}`,
  `recommended:true`, provider `custom-lab` configured with masked hint `...7890`.
  Built-in providers (`openai`, `anthropic`, `openrouter`, `opencode-go`) all
  `configured:false` from the clean env.
- Project: `POST /api/creative/projects`
  `{mode:"quick", provider:{kind:"model", model:"custom-lab:fake-creative"},
  brief:"A 10-second mystery with two scenes and two characters in a late-night radio studio."}`
  → `201`, `provider.kind:"model"`, `provider.model:"custom-lab:fake-creative"`.
- Production completed; all 20 stages `succeeded`/`skipped`; episode saved to the
  network (`episode.id === episodeId`) and validates with `lib/network.mjs`
  `episode()`. 2 scenes, 2 cast, 10.0 s, 4 lines. Episode title
  `The Local Fake Signal`; concept logline contains `LOCAL_FAKE_MODEL`; episode
  lines contain `Fake local signal…`; characters include `Mara Quill`.
- Model requests (9 HTTP): `brief.interpret` 1, `concept` 1, `cast` 1, `visual` 1,
  `outline` 1, `scene.write` 2, `scene.direction` 2. Every request:
  `toolMode:false` (custom endpoint deliberate prompt-JSON fallback, no
  `response_format`), status 200, `Authorization: Bearer <fake custom key>`,
  `X-Fake-Auth` header present, `hasTaskInPrompt && hasInputJson &&
  hasSchemaInSystem && schemaRootObject`.
- Usage: `calls:9`, `inputTokens:16945`, `outputTokens:695`, `costUsd:0`,
  `model:"custom-lab:fake-creative"`. `byStage` keyed by stage ids
  (`screenplay.write` 2, `scenes.direction` 2).

### 2. Revision and assistant question through the model path

- `POST .../messages {text:"make it funnier"}` → job `revise`, completed.
  Versions 1 → 2 (`Revision: Tone set to funnier for 2 scene(s)…`). Episode
  re-validates; dialogue changed to `Fake local signal, now with extra jokes.` /
  `It is getting closer and sillier.` Revision plan from the fake model:
  `{version:1, intent:"funnier", operations:[{op:"tone", tone:"funnier", …}]}`;
  assistant message `meta.kind:"revision"`.
  Requests: `revision.plan` 1, `scene.write` 2 (both with
  `input.scene.mode === "revision"`), `scene.direction` 2 — all JSON fallback.
  `usage.byStage`: `revision.plan` 1 call, `revision.apply` 2 calls.
- `POST .../messages {text:"What is the story about?"}` → job `chat`, completed;
  fake server saw `assistant.reply` (JSON fallback), project recorded
  `usage.byStage["assistant.reply"].calls = 1`; reply contains
  `Local fake director here: "The Local Fake Signal"…` and `meta.kind:"chat"`.
- Final project usage (production + revision + chat): `calls:13`,
  `inputTokens:27026`, `outputTokens:939`, `costUsd:0`,
  `model:"custom-lab:fake-creative"`.

### 3. Built-in provider override → native tools/tool_calls + malformed repair

- Configured via `PUT /api/settings {model:"openai:gpt-6-luna",
  providerBaseUrls:{openai:"http://127.0.0.1:<port>/v1"},
  providerKeys:{openai:"sk-local-openai-fake-…4321"}}`. Catalog shows
  `features {wire:"cc", tools:true, structured:true, jsonMode:true}`, selected
  `openai:gpt-6-luna`; custom endpoint from step 1 is preserved.
- Project brief: 8 s comedy, 1 scene, 1 character (cafe). Fault injected:
  first `concept` reply is malformed tool arguments
  (`{"title": "Broken malformed output", "logline":`).
- Result: project completed; episode valid; **8 HTTP requests, 7 native
  `tool_calls`, 1 malformed**; concept attempted twice — first
  `malformed-tool-args`, second `repairHint:true` and valid `tool_calls`. Every
  request carried `tools` + `tool_choice` with `emit_<task>`, no
  `response_format`, `Authorization: Bearer <fake openai key>`, and **no**
  custom-endpoint header (headers are scoped to the custom provider).
- Project usage: `calls:7`, `inputTokens:8731`, `outputTokens:485`, `costUsd:0`.
  `byStage.concept.calls = 1` (the engine counts one `complete()` per stage; the
  repair attempt is folded into the adapter call — see gaps).

### 4. Fault / repair and resume (persistent 500 with secret-echo test)

- Injected fault: `visual` returns HTTP 500 with body message
  `Fake Local provider failure (test). Leaked key=sk-local-fake-secret-…7890 header=local-header-secret-…3210`.
- Project failed as expected:
  `lastError = {stage:"visual", code:"provider_error", retryable:true,
  message:"OpenAI is temporarily unavailable (HTTP 500). Provider said: … Leaked key=[redacted] header=[redacted]"}`.
  Both fake secrets are redacted in `lastError`; they are absent from the full
  project JSON, messages and activity (checked by substring across the whole
  document).
- 4 HTTP 500 requests hit `visual` (adapter 2 attempts × stage budget
  `maxStageAttempts:2`). Completed stages preserved:
  `brief.interpret`, `concept`, `cast` = `succeeded`; `visual` = `failed`; rest
  `pending`. Error activity/assistant message: `Production paused at Art
  direction (visual): … Completed work is kept — retry or resume when ready.`
- `POST .../resume` after clearing the fault → completed. Resume requests:
  `visual` 1, `outline` 1, `scene.write` 1, `scene.direction` 1 (all native
  `tool_calls`); **zero** re-calls to `brief.interpret`/`concept`/`cast`. Episode
  valid; final `usage.calls:7`, `inputTokens:8261`, `outputTokens:473`.
- Adapter-level probes against the same local fake endpoint (script imports
  `createConversationProvider` directly, same HTTP wire):
  - malformed JSON-content once → `repaired:true`, `attempts:2`,
    `usage.calls:2`, `usage.costKnown:false`, `usage.estimated:true`,
    `usage.reported:true`, `usage.costUsd:0`.
  - endpoint pointed at a closed local port → `provider_error`,
    `retryable:true`, `attempts:2`, message `Could not reach Dead local: fetch failed`.

### 5. Tool rejection (HTTP 400) → bounded prompt-JSON fallback

- On `openai:gpt-6-luna` (tools advertised), the fake server rejects any request
  with `tools` using HTTP 400 `tools are not supported by this endpoint`.
- Result: project completed; 14 HTTP requests = 7 rejected tool requests + 7
  JSON-content fallbacks with `response_format:{type:"json_object"}` (the openai
  `cc` model has `jsonMode:true`). `usage.calls:7`,
  `inputTokens:8858`, `outputTokens:473`, `costUsd:0`; `byStage.concept.calls:1`.
  This exercises `conversation-llm.mjs`'s `toolUnsupported` fallback within the
  bounded attempt budget.

### 6. Secrets and isolation checks

- Checked for raw key/header values: `PUT /api/settings`, `GET /api/settings`,
  `GET /api/creative/providers`, `GET /api/models`, `GET /api/creative/status`,
  full project JSON before/after revision/chat/resume, failure `lastError` and
  messages, and the child process stdout/stderr. None contained a raw secret.
- All 50 model requests observed by the fake server; no built-in provider has a
  key in the child env/settings, and the only configured base URLs are the local
  fake endpoint. `voice` remains `disabled`; no speech or audio provider is called.

## Production issues / gaps found (not fixed here)

1. **Engine drops provider usage metadata and attempt counts.**
   `server/conversation-engine.mjs` `recordUsage()` copies only
   `inputTokens/outputTokens/costUsd` and increments `project.usage.calls` once per
   `complete()` call. It ignores `resp.usage.calls`, `resp.attempts`,
   `resp.repaired`, `resp.usage.costKnown`, `resp.usage.estimated`,
   `resp.usage.reported`. Consequences observed:
   - an unknown-price custom endpoint records `usage.costUsd: 0` with no
     `costKnown:false`/`estimated:true` marker in project JSON;
   - the tools-mode project made 8 HTTP requests (1 repair) but records
     `usage.calls: 7`, and no `repaired`/`attempts` field exists on the stage or
     usage bucket;
   - the tool-rejection project made 14 HTTP requests but records 7 calls.
   Provider-level values are correct (`costKnown:false`, `estimated:true`,
   `repaired:true`, `attempts:2`, `usage.calls:2` verified by the adapter probe).
   Repro: run the script and compare `checks.toolsMode.modelRequests.total` (8)
   with `checks.toolsMode.usage.calls` (7), or inspect the project JSON for
   `costKnown`/`repaired`.

2. **`PUT /api/settings` silently drops `modelFeatures` overrides.**
   `lib/providers.mjs` `applySettingsPatch()` has no branch for
   `body.modelFeatures` (it only preserves existing keys via spread). Repro:
   `PUT /api/settings {model:"custom-lab:fake-creative", customEndpoints:[…],
   modelFeatures:{"custom-lab:fake-creative":{tools:true,structured:true}}}` →
   response has no `modelFeatures`, and `GET /api/creative/providers` still shows
   `features.tools:false` (probe recorded in
   `checks.modelFeaturesOverrideViaApi`). This contradicts
   `docs/conversation-providers.md`, which documents `modelFeatures` in
   `settings.json`. Writing `settings.json` directly would work (server
   `getSettings` spreads the file), but the API/UI cannot set it, so a custom
   endpoint cannot opt into tool mode through the documented settings surface.
   This is why the script tests tool mode via the built-in `openai:*` provider
   override rather than a custom-endpoint feature flag.

3. **Fallback prompt for `assistant.reply` carries no task name.**
   `runChatJob` passes `prompt: "Question: … Episode summary: …"` instead of the
   `promptForTask()` text; in JSON fallback mode the adapter's system prompt
   embeds the schema but never the string `assistant.reply`. The call still works
   (the fake server identifies it from the input/schema), but it reduces task
   observability for real prompt-JSON gateways and logs. Tool mode carries the
   name via `emit_assistant_reply`.

4. **Project `provider.features` disagrees with the provider catalog for
   custom endpoints.** `createProject` stores `modelReadiness().features` from
   the engine's local `modelFallbackFeatures()` heuristic, which returns
   `structured:true, contextTokens:128000, jsonMode:false, tools:false` for
   `custom-lab:fake-creative`; `GET /api/creative/providers` (from
   `conversation-llm.mjs` `modelFeatures`) reports `structured:false,
   contextTokens:32000, jsonMode:false, tools:false, wire:"cc"`. The adapter
   uses its own catalog features to choose the protocol (custom endpoint used
   JSON fallback with no `tools`, as verified), so behavior is correct but the
   persisted project metadata is inconsistent. Repro: compare
   `project.provider.features` in `/api/creative/projects/:id` with the model
   entry in `/api/creative/providers`.

5. **Truthful limit, not a model-path bug: preview MP4 render fails in this
   worktree.** Optional dependency `@napi-rs/canvas` is not installed here
   (`node_modules` absent), so the engine's auto `render.preview` records
   `status:"failed"`, `error:"Cannot find package '@napi-rs/canvas' imported from
   server/render.mjs"`. Production still completed and `render.preview` stage
   succeeded (best-effort queue). The model path itself is unaffected; preview
   MP4 rendering was not verified here (the core engine test covers a real
   preview when the dependency is present).

## Limits / not covered

- **No real inference:** wire compatibility is verified only against the local
  fake OpenAI-compatible server. Real gateways may differ in tool-choice,
  `response_format`, or prompt-JSON quirks.
- **Browser setup modal not automated.** The script exercises the same
  `PUT /api/settings` payload the modal's `saveCustomEndpoint()` sends
  (`public/create.mjs`: `{customEndpoints:[{id,name,baseUrl,models,apiKey,headers}]}`)
  and then verifies `GET /api/creative/providers` marks the model configured and
  selected. A Playwright click-through of `/create.html` setup → start project
  was not run (kept fast/offline); noted as a gap.
- **`/retry` alias not separately exercised** (used `/resume`); `/retry` is a
  thin alias in the engine route table.
- **No OS-level network capture.** "No external network calls" is evidenced by:
  clean env without provider secrets, catalog showing no built-in provider
  configured, all configured base URLs local, and every model request accounted
  for in the fake server log. The server also probes local Ollama discovery on
  `127.0.0.1:11434` at startup (existing behavior, loopback only).
- **Cost fields:** unknown-price custom endpoint gives `costUsd:0`; `costKnown`
  and `estimated` are verified only at the provider adapter level because the
  engine does not persist them (issue 1).
- **Reported tokens:** the fake server reports `usage` for normal responses, so
  token counts are reported (not estimated) in the app scenarios; the estimated
  path is covered by `tests/conversation-llm.test.mjs`.
- No full test suite, no soak ports/data (`18960/18961`, `data/soak-24h-2`), no
  paid or speech calls.
