# Conversational Director core engine

Owner: `studio/conv-core`. Contract: [docs/conversational-release.md](conversational-release.md) (v1).
This document covers the core engine implementation, its owned files, every
integration call site into the other modules, and known gaps.

## Owned files

| File | Purpose |
| --- | --- |
| `lib/conversation-contract.mjs` | Pure constants, defaults, normalizers, brief heuristics, activity/message mutators, fallback revision intent/plan heuristics. No I/O. |
| `server/conversation-store.mjs` | Atomic durable per-project storage under `<DATA_DIR>/creative/projects`, artifact dirs, restart reconcile. |
| `server/conversation-engine.mjs` | `createCreativeDirector(deps)` HTTP handler: project lifecycle, async jobs, chat routing, checkpoints, steering, cancel/resume/retry, revisions, versions/undo/redo, duplicate/variation, renders/media, frames/storyboard/captions/package, library save, schedule, activity, budgets/usage. Also the built-in standalone fallbacks. |
| `server/network.mjs` (minimal edit) | Instantiates the creative director with network deps and mounts `/api/creative/*` for operator or edit-scoped agent (viewers denied). |
| `server.mjs` (minimal edit) | Adds `creative` to the `/api/*` route regex so viewer/isolation routing applies, and passes `settings:{getSettings,getCatalog}` to `createNetwork`. Static `/create.html` is served by the existing `public/` fallback once the UI branch supplies `public/create.html`. |
| `tests/conversation-engine.test.mjs` | Fast targeted tests (temp data dirs, mock provider, stub renderer where possible, one real preview + one 1.5 s render). |
| `docs/conversational-engine.md` | This file. |

## Storage and restart behaviour

- Root: `<DATA_DIR>/creative`; projects: `<DATA_DIR>/creative/projects/<id>.json` (atomic temp-file + rename, mode `0600`, retry on Windows sharing violations); artifacts: `<DATA_DIR>/creative/projects/<id>/` (e.g. `storyboard.png`). Renders live in the existing renderer queue at `<DATA_DIR>/renders`.
- Every project JSON write happens synchronously through `store.save()`; in-process only one job runs per project.
- `createConversationStore(dataDir)` loads all projects on startup and reconciles: a project that was `running`/`awaiting_checkpoint` with an active job becomes `status:"interrupted"`, `job.status:"interrupted"`, its `running` stage goes back to `pending` with a note, and an activity event is appended (seq remains monotonic). A project with `autoResume:true` is auto-resumed once after startup.
- Renders are reconciled lazily from `renderer.list()` on every `GET /api/creative/projects`, `GET /api/creative/projects/:id`, list and media request (`syncRenders`). Finished renders get `url:/api/creative/projects/:id/media/<renderId>`; preview status/url is mirrored into `project.preview`.
- Additive persisted fields (beyond the contract shape; all optional and normalised on load):
  - project: `controlSeq`, `activitySeq`, `steering[]`, `requests{}` (requestId idempotency), `autoResume`, `protectedReport` (`{tracks, at}` last lock/protected skip report).
  - creative: `needs[]`, `review` (script review), `library`, `animation`, `concept.endNote`.
  - storyboard: `episodeId`, `revision`; versions: `creative` (full creative snapshot so undo can restore creative state, not only the episode); job: `request`, `options`; render: `error`; usage `byStage[stageId]` rows.
  - outline scene: `{id,title,location,lighting,summary,cast}`; screenplay scene: same plus `lines`; line: `{speaker,text,duration,silent?,emotion?,action?,gesture?}` where `speaker` is a character id.

## HTTP API (all under `/api/creative/`, JSON, `Cache-Control: no-store`)

Implemented exactly as in the contract table: `GET status`, `GET providers`, `GET/POST projects`, `GET/PATCH/DELETE projects/:id`, `POST projects/:id/messages`, `cancel`, `resume`, `retry`, `checkpoint`, `undo`, `redo`, `GET/POST versions`, `duplicate`, `render`, `GET media/:renderId`, `captions.srt`, `frame.png`, `storyboard.png`, `package`, `POST library/save`, `schedule`.

Conventions that may not be obvious from the contract:

- `GET /projects/:id` returns the full project object. With `?sinceActivity=N` it returns `{project, activity, sinceActivity}` where `project.activity` is emptied and `activity` contains events with `seq > N`.
- `POST /messages` is idempotent on `requestId` (stored in the project file). Response `202 {project, job, message, turnId}` plus `steering:true` when it steered an active job, `kind` when routed, `duplicate:true` for an idempotent replay.
- `POST /projects` with `provider.kind` omitted/`"model"` requires a configured model (`resolveModel` + `providerReady` against `getCatalog`). Otherwise `400 {error, code:"provider_not_configured", guidance}` — never silently mock. `provider.kind:"mock"` is the explicit offline/demo choice. Unknown kinds → `400 code:"invalid_provider"`.
- `PATCH` accepts `{mode,title,checkpoints,provider,protected,autoResume}`. Switching to `quick` approves pending checkpoints, clears `checkpoints.enabled`, and releases a waiting checkpoint. Switching from `quick` to `collaborative`/`full_control` enables that mode's defaults; newly enabled checkpoints whose stage already succeeded are marked `approved` so past stages are not re-paused.
- `checkpoint` `action:"change"`: state becomes `"changes"`, feedback is queued as steering + user message, and the job continues immediately.
- `render`: `kind` defaults to `preview` for auto previews and `final` for explicit requests. `preview` defaults to the first scene when that scene is ≤ 15 s, otherwise the first 12 s; `final`/`export` default to the whole episode; all default to `720p`, `12 fps`. Explicit invalid `kind`/`preset`/`fps`/range → 400. Renders cannot be queued while a production job is active (409).
- `media/:renderId`: 404 until the render is done; streams MP4 with `Accept-Ranges`, supports single-range `Range` requests (206).
- `frame.png`: `t` (seconds) or `sceneId` (scene midpoint) is required; returns the preset-size PNG via `renderer.frame(episode, station, t, {preset,start:0,end:total})`.
- `package`: `{version, project, brief, concept, outline, characters, screenplay, visual, sceneDirections, sound, graphics, qa, episode, usage, versions, renders, manifests, exportedAt}`.
- `library/save`: uses `saveReusable` when available; otherwise saves a draft (`character`/`scene`/`other` asset) through `library(query, {revision, action:"save", item}, ["edit"])`.
- `schedule`: body `{stationId?, action:"add"|"remove" (default add), slot?}`. Ensures the episode is saved, then `change({revision, operations:[{type:"station.save", station}]}, ["schedule"], "creative-director")`. Uses the first enabled station when `stationId` is omitted.
- Network saves (`episode.save`) pass scopes `["edit","editorial"]` and actor `"creative-director"` because episodes carry `editorial:{mode:"fiction"}` (the network rejects editorial changes without the editorial scope). Retries a 409 revision conflict twice only while the network episode is unchanged; a changed episode yields `409 code:"episode_conflict"`.
- Locked/protected tracks (`getLocks()` entries for this episode plus `project.protected.episodeTracks`) are restored field-by-field from the network's latest episode before saving (tracks: dialogue, camera, acting, sound, graphics, cast, timing, set, all). If a restore cannot produce a valid episode, the whole latest episode is kept and `all` is reported. Skipped tracks are returned in `protectedReport.tracks` and explained to the user; if nothing would change, the revision completes with `status:"completed"` and an explanatory assistant message without writing a version. `undo`/`redo` return 409 (`stale_edits`) when the network episode no longer equals `project.episode`.
- `DELETE` returns 409 while a job is active unless `?cancel=1`.

## Production pipeline, checkpoints, durability

Stages (exact ids, in order): `brief.interpret`, `concept`, `cast`, `visual`, `outline`, `screenplay.write`, `script.review`, `breakdown`, `resources.resolve`, `resources.create`, `scenes.direction`, `scenes.construct`, `graphics`, `sound`, `storyboard.preview`, `qa.review`, `qa.repair`, `save.episode`, `render.preview`, `present`.

- Each stage is persisted before/after running. `screenplay.write` and `scenes.direction` additionally persist after every scene and skip already-written scenes / existing `sceneDirections[sceneId]` on resume. `stages.attempts` counts tries; transient stage errors retry up to `provider.budgets.maxStageAttempts` within a run; explicit retry/resume resets attempts for unfinished stages.
- `script.review` uses deterministic review/repair (module or built-in), bounded by `maxRepairCycles` (default 2). `qa.review` uses `runQA`/built-in; blocking issues trigger `qa.repair` (module or built-in) up to `maxRepairCycles`, then rebuild + re-review; if still failing the job fails with `code:"qa_failed"` and an actionable message (completed earlier stages retained).
- Checkpoint → stage mapping: `concept`→`concept`, `characters`→`cast`, `visual_direction`→`visual`, `screenplay`→`script.review`, `storyboard`→`storyboard.preview`, `final`→`save.episode`. A pause sets `project.status:"awaiting_checkpoint"`, `job.status:"awaiting_checkpoint"`, `job.stage:"checkpoint:<id>"`. Approval/change/skip releases the in-process waiter; if the process restarted, approval starts a resume job.
- Chat routing: pending checkpoint replies (`looks good/approve/continue/...`, `skip`, `change ...`) resolve it; active job + message → steering note applied at the next stage/scene boundary (`Incorporated instruction: ...`) and `controlSeq` is advanced — completed work is never restarted; no episode yet → produce (or resume with steering if partial work exists); episode + question → `chat` job (assistant reply, never writes); episode + anything else → `revise` job; `undo`/`redo` phrases → version restore; "save ... library" → library save. A message arriving as a job completes is picked up after completion and starts a follow-up revision.
- Cancel: aborts the job controller, resolves a pending checkpoint waiter with cancel, marks the running stage `cancelled`, keeps completed stages/scenes, cancels queued/running renders for the project, sets status `cancelled`. If an in-flight provider call ignores the signal, the job context is detached after 1.5 s (`stale`) and later results for it are discarded.
- Budgets: each provider call increments `usage.calls/inputTokens/outputTokens/costUsd/byStage[stageId]`; exceeding `maxProviderCalls` or `maxCostUsd` fails with `code:"budget_exhausted"` (non-retryable).
- `render.preview` queues a short preview and does not block completion; `present` writes the final assistant summary.
- `undo/redo/versions`: versions are a linear timeline with `versionIndex`; `undoStack`/`redoStack` mirror ids on either side. New versions clear `redoStack`. `POST versions` snapshots the current episode/creative. Undo/redo save the restored episode to the network after the stale check.

## Provider resolution

`ensureProvider(project, ctx)` (per job, lazily on first call):

1. `deps.createProvider(project, providerDeps)` when injected (tests).
2. `server/conversation-llm.mjs` `createConversationProvider(project, providerDeps)` when present.
3. Otherwise a built-in fallback: `kind:"mock"` runs `mockComplete`; `kind:"model"` re-checks `modelReadiness` and throws `provider_not_configured` (400) if no configured model, else `provider_unavailable` (503) because the model client module is missing.

`providerDeps = { dataDir, getSettings, getCatalog, env, fetcher, mockComplete, allowReal: true }` matches the contract. `mockComplete` prefers `deps.mockComplete` (tests), then `lib/conv-writing.mjs` `mockCreativeTask`, then the engine's built-in deterministic writer. `mockCreativeTask` exceptions are swallowed and fall back to the built-in writer for that task.

Call arguments passed to `provider.complete`:
`{task, role, system, prompt, input, schema, validate, signal, maxTokens, temperature, model}`.
`validate(value)` **throws** `Error` on invalid output and returns `true` when valid (it is only passed on some tasks). Successful responses must be `{value, raw?, model?, usage:{inputTokens,outputTokens,costUsd}, repaired?, attempts?}`. Errors with `code:"provider_not_configured"|"provider_unavailable"|"budget_exhausted"` and `status` are honoured; abort (`signal` or `code:"cancelled"`/`AbortError`) marks the job cancelled.

`GET /api/creative/providers` and `GET /api/creative/status` use `providerCatalogPayload({getSettings,getCatalog,env})` when present, merged over the public `lib/providers.mjs` catalog fallback; models always end up with `features:{structured,tools,vision,contextTokens,...}`. Secrets are never included; error messages are redacted with `collectSecrets`/`redactSecrets`.

## Integration call sites (modules owned by other agents)

All imports are dynamic and optional; each falls back to a functional built-in so this branch runs standalone.

### `server/conversation-llm.mjs`

| Export | Core call | Notes |
| --- | --- | --- |
| `createConversationProvider(project, deps)` | `ensureProvider` → `.complete(args)` | See “Provider resolution”. `project` is the live project (provider config, episodeId, etc.). |
| `providerCatalogPayload({getSettings,getCatalog,env})` | `catalogPayload()` | Result merged over fallback; must include `models[]`, optionally `providers[]`, `default`, `selected`, `configured`/`status.configured`. |
| `modelFeatures(model, provider)` | not called directly | Core uses `features` returned by the catalog payload; fallback uses its own heuristic. |

### `lib/conv-writing.mjs`

| Export | Core call site | Input → expected output |
| --- | --- | --- |
| `mockCreativeTask(task, input, ctx)` | `mockComplete` (ctx `{project, repair, attempt, mock:true, deterministic:true}`) | Called for tasks `brief.interpret`, `concept`, `cast`, `visual`, `outline`, `scene.write`, `scene.direction`, `revision.plan`, `assistant.reply` (via `provider.complete` → mock provider). Output may be wrapped (`{concept}`, `{characters}`/`{cast}`, `{outline:{scenes}}`, `{scene}`, `{plan}`) — core unwraps and normalizes. Missing/unsupported tasks fall back to `builtinMockTask`. |
| `reviewScreenplay({scenes, characters, targetDuration, concept, outline})` | `script.review` | `{verdict:"accept"|"revise", issues:[{code,severity,sceneId?,line?,message}], stats}`. `issues` with severity other than `"warning"` remaining after `maxRepairCycles` fail the stage (`script_review_failed`). |
| `repairScreenplay({scenes, characters, targetDuration, concept, outline, issues, brief, project})` | `script.review` repair loop | `{scenes, repairs}`; each returned scene is re-normalized through core's scene normalizer (speakers resolved to character ids, durations clamped 1–30, text ≤240). |

Model task inputs sent to `provider.complete` / `mockCreativeTask`:

- `brief.interpret`: `{brief, hints, mode}` → any object of brief fields (genre, tone, audience, durationSeconds, aspectRatio, artDirection, constraints, themes, autonomy).
- `concept`: `{brief, structured, mode, variationSeed}` → `{title, logline, premise, genre, tone, themes, setting, conflict, resolution, tagline}` (title/logline/premise required by validation).
- `cast`: `{brief, structured, concept, count, existingCharacters?, keepExisting?}` → `{characters:[{id?,name,role,description,personality,appearance?,emotion?,rig?}]}`.
- `visual`: `{brief, structured, concept, artDirection}` → `{palette[], style, lighting, era, mood, notes}`.
- `outline`: `{brief, structured, concept, characters, count, visual}` → `{scenes:[{id,title,location,lighting?,summary,cast}]}`; `cast` entries may be character ids or names; count is enforced by core.
- `scene.write`: `{brief, structured, concept, characters, outline, scene:{id,title,location,lighting,summary,cast,index}, sceneIndex, sceneCount, targetSeconds}` → `{scene:{id,title?,location?,lighting?,cast?,lines:[{speaker,text,duration,prop?,emotion?,action?,gesture?,silent?}]}}` (or the scene object / `{lines}`). Core normalizes and replaces missing/empty output with the built-in writer for that scene.
- `scene.direction`: `{scene, sceneIndex, sceneCount, characters, visual, concept, brief, variationSeed}` → direction object stored as `creative.sceneDirections[sceneId]` (e.g. `{lighting, backdropHint, placements, props, soundEvents, ...}`; opaque to core except the fallback builder reads `props` and `backdrop`). The returned object gets `sceneId` forced to the scene id.
- `revision.plan`: `{text, request, project:{title, brief, protected, episodeId}, summary, ...latestPlanList}` where `latestPlanList` = `{title, logline, characters, scenes:[{index,id,title,location,summary,lines,durationSeconds,preview}], totalDurationSeconds, sound, visual}`. Expected output: `{intent?, summary, operations:[{type, ...}]}` or `{plan:{...}}`. On a failed/empty plan in the mock path core substitutes `buildBuiltinPlan(text, project)`; for model plans one repair call is attempted if `normalizeRevisionPlan` rejects the plan.
- `assistant.reply`: `{question, questionText, text}` → `{text}` or string; used by `chat` jobs (model provider); mock/fallback replies are deterministic.

Tasks in `CREATIVE_TASKS` that core does **not** send through the provider: `script.review` (deterministic helper instead), `scene.revise` (deterministic `repairScreenplay`), `scene.breakdown` (deterministic needs list in `breakdown`), `qa.review` (deterministic QA module). Their fallback implementations exist in `builtinMockTask` for completeness.

### `lib/conv-cast.mjs`

- `resolveCast(characters, {catalog, existingCharacters, seed})` called in `cast` after characters are generated. `catalog` comes from `assets.catalogWithAvailability()` when available. The return value is treated as an array parallel to `characters` (same order/length); each item is merged over the generated character by index. Throwing is non-fatal (warning activity, generated characters kept).

### `lib/conv-art.mjs`

- `backdropForScene(scene, {visual, seed})` is imported by the engine and used only when the built-in fallback episode builder is in use (conv-scene absent/failed). A returned vector-art object is stored as `creative.sceneDirections[sceneId].backdrop` and passed to the stage scene as `backdrop`; any failure is dropped and the builder retries without backdrops. `createBackdrop`/`suggestSceneProps` are consumed by conv-scene, not directly by core.

### `server/conv-resources.mjs`

- `resolveResources({project, needs, library, forge, assets, env})` called in `resources.resolve` only when `deps.library`, `deps.forge` and needs exist. `project` is a deep clone. `needs` = up to 24 items: `{kind:"scene", sceneId, description:"<title> — <location> (<lighting>)", spec:{location, lighting}}` and `{kind:"prop", sceneId, description, spec:{kind}}` (only allowed prop kinds, deduped per scene from screenplay line `prop` hints and `sceneDirections[sceneId].props`). The returned object is stored verbatim under `creative.resources` (with `resolved:true`); core reads `items[]`, `reused`, `created`, `failed[]`, `warnings[]`, `queries[]` for activity only. Failures are caught and become a zero-result `resources` object with a warning.
- `saveReusable({kind, library, scopes:["edit"], project, character?, characters?, scene?, asset?})` called by `POST library/save` and the chat “save … library” phrase. `kind` is `"character"|"scene"|"asset"`; `character` is selected by id/name (else first), `scene` by id (else first), `asset` is the id string or `"prop"`. Return value, when an object, is returned as `saved`. Exceptions or a missing export fall back to a draft `library` save (`type:"character"` / `"scene"` / `"other"`).

### `lib/conv-scene.mjs`

- `script.review` (live providers): the seven reviewers read the draft and `preflightRequirements` compares it with the brief. Serious notes and clearly missing requirements go to the head writer in one call. Only the reviewers whose notes were acted on look again, once, if enough calls and money remain (`mayReviewAgain`); the better draft continues. `creative.requirementReport` lists what is confirmed, missing or not confirmed.
- `scene.write` input is built by `sceneWriteInput` (`lib/creative-runtime.mjs`): each piece of context appears once.
- `buildEpisode(project, {})` called in `scenes.construct` (and on revision rebuild). `project.creative` contains `characters[]` (`{id,name,role,description,personality,appearance,emotion?,rig?}`), `screenplay.scenes[]` (`{id,title,location,lighting,summary,cast:[characterId],lines:[{speaker:characterId|characterName,text,duration,...}]}`), `sceneDirections[sceneId]`, `visual`, `graphics`, `sound`, `resources`, `concept`, `brief` and `project.brief.structured/raw`, `project.episodeId`. Accepts either `{episode, report}` or an episode object. Output is re-validated with `lib/network.mjs` `episode()` after forcing `episode.id = project.episodeId || "ce-<project>"`; any throw, invalid output, or missing export falls back to `builtinBuildEpisode(project)` (activity/warning recorded).
- `applyGraphicsAndTransitions(episodeClone, project)` called in `graphics` (and after revision rebuilds) with a deep clone; a returned episode object is validated and used, otherwise the input episode is kept. Throws are warnings only.
- `applySound(episodeClone, project)` then `planSound(episodeClone, project)` called in `sound` (and after revision rebuilds) with a deep clone; accepts a returned episode, or an object with `soundCues[]` (merged onto the episode), otherwise the episode is unchanged. Throws are warnings only.

### `lib/conv-qa.mjs`

- `runQA(episodeClone, project, {})` → `{ok, checks[], issues[], summary}` (any result with a `checks` array is used, `ok !== false`). Exceptions fall back to `builtinRunQA`.
- `repairCreative(projectClone, episodeClone, qa)` → `{creative, repairs, remaining}`. Its `creative` replaces `project.creative`, then the episode is rebuilt through `buildEpisode` + graphics + sound and QA is re-run, bounded by `maxRepairCycles` (default 2). Exceptions fall back to `builtinRepairCreative` (which patches durations/duplicates and syncs lines back into `creative.screenplay.scenes`).

### `lib/conv-revise.mjs`

- `normalizeRevisionPlan(rawPlan, projectClone)` → plan. If it throws on a model plan, one repair call is made to `revision.plan` with `{repair, previous}`; if it still fails (or for mock plans) the built-in plan from `buildBuiltinPlan` is normalized instead.
- `applyRevisionPlan(projectClone, plan, {latestEpisode, locks, protected})` → `{creative, changed, preserved, affectedScenes, requiresRebuild, warnings, summary}`. `locks` are the network lock records for this episode. `affectedScenes` ids are removed from `creative.sceneDirections`, re-directed via `scene.direction`, and rebuilt; unaffected scenes keep their state. `applyToEpisode(episodeClone, plan, projectClone)` is tried when `requiresRebuild === false`; its result is validated and used if possible, otherwise the episode is rebuilt. `changed/preserved/warnings/summary` feed the assistant reply and activity.
- Fallback plan operations understood by the engine's built-in `builtinApplyRevision`: `scene.rewrite`, `scene.replace`, `scene.shorten`, `scene.remove`, `scene.add`, `character.update`, `character.add`, `character.remove` (protected ids are never mutated), `ending.preserve`, `ending.rewrite`, `tone`, `style.update` (`visual`, `lighting`, `location`, `hint`), `sound.update` (`removeMusic`, `removeAll`, `music`, `sfx`), `pacing` (`factor`), `animation`, `genre`, `audience`. The model-facing raw plan shape core requests is `{intent, summary, operations:[{type, ...}]}` — coordinator should reconcile `normalizeRevisionPlan` with this or document the module's accepted shape.

## Built-in fallbacks (standalone mode)

- `builtinMockTask(task, input, project)`: deterministic, brief-driven, genre-keyed (comedy, mystery, sci-fi, drama, documentary, news, talk, game, commercial, educational, general) dialogue banks; supports 8–300 s, 1–8 scenes, 1–8 cast, unique names/ids, target durations per scene, revision re-writes keyed by previous lines (so repeated “make it funnier” keeps changing), direction hints with placements/props/sound events.
- `builtinBuildEpisode(project)`: constructs a staged episode (`stage.version 1`, actors with unique ids `a1..`, scenes `s1..` mapped onto the stage location vocabulary, placements, allowed props, lines with actorId/speaker/sceneId/shot/focus/zoom, bumper/lower-third/credits cues, `editorial:{mode:"fiction"}`), then validates through `lib/network.mjs` `episode()`. It is intentionally silent (no `soundCues`) so previews render quickly.
- Brief heuristics (`parseBriefHints`) understand digits and number words for durations (seconds/minutes), scene counts, cast counts, genre, tone, audience, aspect ratio and vertical/square formats. Editorial mode always defaults to `fiction`.
- `builtinReviewScreenplay`/`builtinRepairScreenplay`/`builtinRunQA`/`builtinRepairCreative`: deterministic duration (±max(5 s, 10%)), duplicate, empty, speaker, reading-speed and voice checks/repairs.

## Tests

```
node --test tests/conversation-engine.test.mjs
```

Covers (all mock, no paid calls; ~8–9 s total):

1. HTTP vertical slice against a real `server.mjs` child process: viewer 403, status/providers without secrets, `provider_not_configured`, mock project creation → async production with `sinceActivity` polling and monotonic seq, meaningful progress, network save, real preview render + MP4 streaming + range, captions/frame/storyboard/package, explicit 1.5 s render, versions, chat revision + idempotent `requestId`, undo/redo (network-synced), locked `dialogue` track preserved and reported, library save, schedule add/remove, duplicate, server restart reload, simulated crash → interrupted → single-stage resume, delete.
2. In-process with an injected slow mock provider: collaborative checkpoints (`looks good`, `skip`, feedback `change`), steering while producing, Quick Create mode switch releasing a pending checkpoint, `duplicate {variation:true}` keeping the cast.
3. 8–300 s / 1–8 scenes / 1–8 cast extremes, “make it shorter” retargeting duration, protected scene preservation.
4. Cancel keeps completed stages/scenes + resume continues; budgets (`maxProviderCalls`) fail cleanly with guidance; required question routing (`chat`) does not write; storage reconcile on restart + engine restart resume; missing projects.

Regression checks run on this branch: `tests/network.test.mjs`, `tests/network-api.test.mjs`, `tests/providers.test.mjs`, `tests/api-masking.test.mjs` (all pass).

## Known gaps / notes for the coordinator

- Plan schema for `revision.plan` is the largest integration point: core requests/fallback-produces `{intent, summary, operations[]}`; `conv-revise.normalizeRevisionPlan` must accept that (or `conv-writing.mockCreativeTask('revision.plan')` / the model prompt must emit whatever `conv-revise` expects, since core passes the raw plan to `normalizeRevisionPlan` first).
- `scene.breakdown`, `script.review`, `qa.review` are deterministic core stages rather than provider tasks (documented above). `scene.direction` and `assistant.reply` do go through the provider.
- Timeline models/graphics/transitions/captions overlap checks in QA are delegated to `conv-qa`; the built-in QA is intentionally lightweight (validation, duration, cast/scene consistency, duplicates, reading speed, voice absence, cue bounds).
- `modelFeatures` from `conversation-llm.mjs` is not called directly; feature flags come from `providerCatalogPayload`/fallback heuristics.
- `package` and `GET project` return data synchronously; no ZIP archive is produced.
- UI files (`public/create.html`, links) are owned by `studio/conv-ui`; the server serves `/create.html` through the existing static handler once that file exists.
