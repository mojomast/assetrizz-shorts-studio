# Conversational Director release — shared contract (v1)

Status: **in progress** (started 2026-12-22 from `main` at `d259214`, release branch `studio/conversational-release`).
This is the primary product objective: an ordinary human opens the application, clicks **Create with Director**, describes an original episode in chat, watches progress, previews/revises it, edits it manually if desired, resumes chat, and exports a verified playable MP4. No bespoke per-prompt code, no manual JSON/CLI steps, no paid speech synthesis, no unauthorized paid requests.

## Non-negotiable constraints

- Preserve existing Studio / TV / Director / Showrunner behavior and existing data. Changes are additive.
- Voice synthesis stays optional and disabled. Never call speech providers.
- Do not use `TV_SHOWRUNNER_ALLOW_REAL`, paid speech, or external publishing. Text-model calls only through the user's configured provider in `data/settings.json` (or the explicit `mock` provider used for offline tests/demo, always labelled `mock`).
- Never expose secrets; reuse `lib/providers.mjs` masking/catalog helpers.
- Do not touch live soak ports **18960/18961**, `data/soak-24h-2`, or running soak PIDs. Do not stop them.
- Prefer targeted tests. Do not launch long full-suite or long MP4 renders unless explicitly assigned; local fake LLM HTTP server and tiny episodes are preferred.
- No hardcoded recognition of acceptance prompts (astronauts/moon, librarian/books, etc.). Mock/deterministic writers may use general keyword heuristics, but the primary generation path is the configured language model.
- Every agent works in its own worktree/branch, commits early and reports commit SHA + exact files + tests. Do not edit another owner's files.

## Product surfaces

### Entry point

- `/create.html` — **Create with Director**, linked prominently from Studio `/` and TV Producer`/control `/produce.html` nav as `Create with Director`.
- Existing `/director.html` remains the deterministic Guided Director (keep working; no conflict).

### Workspace layout (required)

One primary screen, attractive/responsive (verified 1366×768 and 1024×768, mobile stacks):

- Conversation panel: streaming/assistant messages, original example prompt chips, composer, selected-context chips (character/scene/asset), mode selector **Quick Create / Collaborative / Full Control**, model/config summary, stop/cancel, undo/redo, checkpoint approve/change/skip controls, save/export buttons.
- Large live production preview: real rendered episode drawn on canvas using existing browser renderer modules (`/public/core/tv-frame.mjs`, etc.) or server frame/video when available; play/pause, scrub, time, mute/sound-off default; scene navigation.
- Progress feed with meaningful creative stage statuses and notes (`Developing the premise`, `Created 3 characters`, `Writing scene 4 of 7`, ...), actionable errors, resume/retry controls.
- Storyboard scene strip (thumbnails via `/api/creative/projects/:id/frame.png`), character cards, selected scene details, simple timeline, version history with undo/redo, export panel (`Render MP4`, captions SRT, project package, Open in advanced editor `/produce.html?episodeId=…`), optional schedule action.
- Empty state and setup modal: select a supported model, paste provider key or add custom OpenAI-compatible endpoint, test readiness, save through existing `/api/settings` (vault on server, never display keys). If no model is configured, show setup banner and offer explicit **Try with built-in demo writer (no AI model)** (`provider.kind = "mock"`), never silently mock a configured model.
- Advanced panel hides provider/routing/budgets/stage JSON/technical details.

## Three creation modes

`project.mode`: `quick` | `collaborative` | `full_control`; switchable at any time via `PATCH /api/creative/projects/:id` (or chat).

- **quick**: zero checkpoints; autonomous production.
- **collaborative**: optional checkpoints (default enabled: `concept`, `characters`, `screenplay`, `storyboard`; optional `visual_direction`, `final`). Checkpoint pauses with `status:"awaiting_checkpoint"`; human approves/changes/skips via `POST .../checkpoint` or chat.
- **full_control**: all checkpoints enabled by default; Director explains/plans and performs explicitly requested edits/assets; switching to quick approves/continues any pending checkpoint.

Switching mode must not change project format. Clarifying questions are rare; default to sensible creative decisions, especially for "surprise me", "you decide", "just make it".

## Project state (durable JSON, version 1)

Stored at `DATA_DIR/creative/projects/<id>.json` (atomic write, `mode 0600`); artifacts/renders under `DATA_DIR/creative/projects/<id>/`. All writes synchronous/atomic (single server process owns a data dir).

```jsonc
{
  "version": 1,
  "id": "cp-...",
  "title": "…",
  "mode": "quick",
  "status": "idle|running|awaiting_checkpoint|awaiting_input|interrupted|failed|completed|cancelled",
  "createdAt": 0, "updatedAt": 0,
  "brief": { "raw": "user prompt", "structured": { "genre":"", "tone":"", "audience":"general", "durationSeconds":60, "aspectRatio":"16:9", "artDirection":"", "constraints":[], "themes":[], "autonomy":"high", "editorialMode":"fiction" } },
  "provider": { "kind": "model|mock", "model": "provider:model-id", "routing": {}, "features": {}, "budgets": { "maxProviderCalls": 60, "maxCostUsd": 1.0, "maxRepairCycles": 2, "maxStageAttempts": 2 } },
  "checkpoints": { "enabled": ["concept","characters","screenplay","storyboard"], "state": { "concept": "pending|approved|skipped|changes" } },
  "messages": [ { "id":"m-...", "role":"user|assistant|system", "text":"…", "at":0, "selection":{}, "meta":{} } ],
  "activity": [ { "seq":1, "at":0, "type":"stage|progress|message|artifact|checkpoint|error|render|project", "stage":"concept", "status":"…", "message":"…", "data":{} } ],
  "conversationSummary": "compact durable summary",
  "decisions": {},
  "stages": [ { "id":"brief.interpret", "title":"…", "status":"pending|running|succeeded|failed|skipped|awaiting_input|recovered|cancelled", "startedAt":0, "finishedAt":0, "attempts":0, "error":null, "note":"" } ],
  "creative": {
    "brief": {}, "concept": {}, "outline": { "scenes": [] }, "characters": [],
    "visual": {}, "screenplay": { "scenes": [] }, "sceneDirections": {}, "resources": {},
    "graphics": {}, "sound": {}, "qa": {}, "revisionPlan": null
  },
  "episode": null, "episodeId": null, "episodeRevision": null,
  "storyboard": { "file": null, "frames": [], "updatedAt": 0 },
  "preview": { "renderId": null, "status": null, "url": null },
  "renders": [ { "id":"rr-...", "rendererJobId":"…", "kind":"preview|final|export", "status":"queued|running|done|failed|cancelled", "progress":0, "options":{}, "manifest":null, "url":null, "createdAt":0, "finishedAt":null } ],
  "versions": [ { "id":"v-...", "label":"Original draft", "at":0, "episode": {}, "creativeSummary": {}, "reason":"production|revision|manual-sync" } ],
  "versionIndex": 0,
  "undoStack": [], "redoStack": [],
  "protected": { "characters": [], "scenes": [], "episodeTracks": [] },
  "job": null, "lastError": null,
  "usage": { "calls":0, "inputTokens":0, "outputTokens":0, "costUsd":0, "byStage":{}, "model":null }
}
```

`job` while active: `{ id, kind:"produce|revise|chat|duplicate", runId, status:"queued|running|awaiting_checkpoint|interrupted|completed|failed|cancelled", stage, controlSeq, startedAt, updatedAt, error:null }`.
Every new user message increments `project.controlSeq`. Jobs capture `controlSeq`; pending steering instructions from newer messages are applied at stage/scene boundaries and never overwritten by an older job. Only one job runs at a time per project.

## HTTP API (all under `/api/creative/`, operator or agent token; viewers 403)

POST bodies JSON. Responses JSON `Cache-Control: no-store`. Errors `{error, code?}` with meaningful status (400/403/404/409/422/503). Existing `GET /api/settings`, `PUT /api/settings`, `GET /api/models` remain the provider configuration source.

| Method & path | Purpose |
| --- | --- |
| `GET /api/creative/status` | Feature/summary: `{ok, version, voice:"disabled", provider:{configured,selected,kind,model,features,models?}, projects: count, endpoints}`. Must never leak keys. |
| `GET /api/creative/providers` | Public provider/model catalog + capability discovery for the setup modal (`models[]` with `id,name,provider,configured,price,features:{structured,tools,vision,contextTokens},recommended`, `providers[]`, `default`, `selected`). Implemented by provider module and exposed by core route. |
| `GET /api/creative/projects` | List summaries `{projects:[{id,title,status,mode,updatedAt,episodeId,previewUrl,thumbnail?}]}` newest first. |
| `POST /api/creative/projects` | Body `{mode?, provider?, title?, brief?}`. Creates empty project; if `brief` non-empty, also queues the first message like `POST .../messages`. Returns 201 full project. |
| `GET /api/creative/projects/:id` | Full project (`?sinceActivity=N` may also return only newer activity to reduce payload: `{project, activity}` — default full project). |
| `PATCH /api/creative/projects/:id` | Update allowed fields `{mode?, title?, checkpoints?, provider?, protected?, autoResume?}`. Mode switch auto-approves/continues pending checkpoint if moving to `quick`; returns full project. |
| `DELETE /api/creative/projects/:id` | Delete project files (409 if running unless `?cancel=1`). |
| `POST /api/creative/projects/:id/messages` | Body `{text, selection?, requestId?}`. Appends user message, interprets request (new production / steer / revision / undo / checkpoint reply / chat), starts or queues job. Returns 202 `{project, job, message, turnId}` quickly (do not block on production). Idempotent on `requestId`. |
| `POST /api/creative/projects/:id/cancel` | Cancels active job/render and aborts in-flight model call; keeps completed work; status `cancelled`; returns project. |
| `POST /api/creative/projects/:id/resume` | Resumes interrupted/failed/cancelled job from last successful stage/scene; body `{stage?}` retries one stage. Returns 202 project. |
| `POST /api/creative/projects/:id/retry` | Alias for retry single failed stage/scene `{stage?}`. |
| `POST /api/creative/projects/:id/checkpoint` | Body `{id:"concept|characters|visual_direction|screenplay|storyboard|final", action:"approve|change|skip", feedback?}`. Resolves checkpoint and continues/cancels pending work; returns project. Chat messages like "looks good" / "skip" also resolve pending checkpoint. |
| `POST /api/creative/projects/:id/undo` | Restores previous version (and saves the restored episode to the network via checked change); returns `{project, restored, message}`. 409 if stale external edits would be overwritten. |
| `POST /api/creative/projects/:id/redo` | Re-applies next version (checked save). |
| `POST /api/creative/projects/:id/versions` | Body `{label}` snapshots current episode as a named version; `GET .../versions` (or project.versions) lists. |
| `POST /api/creative/projects/:id/duplicate` | Body `{variation?:boolean}` clones project/episode with new id; if variation, queues a new production variation using existing characters/universe. |
| `POST /api/creative/projects/:id/render` | Body `{kind:"preview|final|export", preset?: "720p|1080p|vertical|square", fps?: 12|24|25|30, start?, end?, soundMix?}`. Submits through `server/render.mjs` renderer queue (durable, restart-safe), persists render record, returns 202 `{project, render}`. `preview` defaults to first 12 s (or first scene <= 15 s), fps 12, 720p. `final/export` defaults full episode, 720p, fps 12 unless specified. |
| `GET /api/creative/projects/:id/media/:renderId` | Streams verified MP4 when render done (`renderer.file(jobId)`), 404 until ready. |
| `GET /api/creative/projects/:id/captions.srt` | SRT for current episode (`subtitles()` from render.mjs), `application/x-subrip`. |
| `GET /api/creative/projects/:id/frame.png?t=SECONDS[&preset=720p]` | PNG frame of current saved episode via `renderer.frame` (or rendered episode), `image/png`, `Cache-Control: no-store`. Optional `sceneId` resolves scene midpoint. |
| `GET /api/creative/projects/:id/storyboard.png` | Storyboard contact sheet via `renderer.storyboard`. |
| `GET /api/creative/projects/:id/package` | Downloadable project package JSON: `{version, project summary, brief, concept, outline, characters, screenplay, episode, usage, render manifests, exportedAt}`. |
| `POST /api/creative/projects/:id/library/save` | Body `{kind:"character|scene|asset", id?}`. Saves reusable character/scene/asset via creative library (published or draft as appropriate); returns `{project, saved}`. Chat phrase "save this character to the library" also works. |
| `POST /api/creative/projects/:id/schedule` | Optional body `{stationId?, action:"add|remove", slot?}` body `{stationId}`; adds episode to station playlist via checked `station.save` using latest network revision. Never automatic. |

Ordering/freshness:
- Production runs asynchronously in-process; progress is written to durable `activity` (monotonic `seq`). UI polls `GET .../projects/:id?sinceActivity=N` or full project.
- Saving episode to network uses `change({revision: current.revision, operations:[{type:"episode.save", episode}]}, scopes, "creative-director")`. On existing episode when locks or manual edits exist: re-read network episode; apply only intended changes; if locked track would change, skip/report `protected` instead of overwriting. Never clobber a newer manual edit with a stale snapshot.
- Revision jobs always load latest network episode and latest creative state; preserve human edits not targeted by request.

## Provider module contract (`server/conversation-llm.mjs`)

Owned by provider owner; core imports it. No shared server edits by provider owner.

```js
export function createConversationProvider(project, deps) // deps: {dataDir, getSettings, getCatalog, env, fetcher, mockComplete, allowReal=true}
// returns {
//   kind, label, model, features: {structured, tools, vision, contextTokens, jsonMode, wire},
//   async complete({task, role, system, prompt, input, schema, validate, signal, maxTokens, temperature, model}):
//     -> {value, raw, model, usage:{inputTokens,outputTokens,costUsd}, repaired?, attempts}
// }
export function providerCatalogPayload({getSettings, getCatalog, env}) // -> public models/providers/status/features for GET /api/creative/providers + status
export function modelFeatures(model, provider) // pure, heuristics: OpenAI-compatible cc -> tools:true, structured:true; Anthropic msg -> tools:true, structured:true; resp -> structured:true,tools:false; ollama/custom -> tools:false/true unknown => fallback safe; vision true for common multimodal model names/providers (heuristic, documented); contextTokens defaults.
```

Requirements:
- Single-model configuration is default: `project.provider.model` or `settings.model`/`defaultModelId(catalog, settings)`; optional per-role routing (`planning`, `writing`, `asset`, `scene`, `vision`, `review`) only for advanced config. Never require multiple models.
- Structured output: prefer native tool/function calling where available; robust fallback prompt with JSON schema + extraction + one bounded repair call including validation errors. Handle text fenced JSON / prose around JSON. Malformed output must throw typed error after attempts, never crash server.
- Validate with caller's `validate(value)` when supplied; repair loop max 1 default (budget bounded). Respect `signal` abort; throw stage errors with `retryable` flags. Track usage/token/cost per call from provider response or estimate (marked estimated). Never log/return keys; redact errors with `collectSecrets`/`redactSecrets`.
- `kind:"mock"`: never network; call `deps.mockComplete({task, role, input, schema, project, repair, attempt})` and validate; label clearly deterministic mock; usage cost 0.
- `kind:"model"`: if no configured/ready model throw 400/503 typed error `provider_not_configured` with user-friendly message; no silent fallback to mock. Do not require env `TV_SHOWRUNNER_ALLOW_REAL`; explicit UI selection/config is the authorization, and project records model. Use existing provider keys (env or settings) through `lib/providers.mjs`; never print them. Tests use a local fake OpenAI-compatible HTTP server or injected fetcher.

## Creative module contracts (pure/isolated helpers; core integrates)

### `lib/conv-writing.mjs` — writing, prompts, deterministic mock writer, review

Exports:
- `CREATIVE_TASKS` / task names used by core: `brief.interpret`, `concept`, `outline`, `cast`, `visual`, `scene.write`, `script.review`, `scene.revise`, `scene.breakdown`, `scene.direction`, `qa.review`, `revision.plan`, `assistant.reply`.
- `mockCreativeTask(task, input, ctx)` -> valid deterministic object for each task above, generic and brief-driven, labelled mock. Must support 8–300 s durations, 1–8 scenes, 1–8 cast, genres beyond comedy (mystery, sci-fi, documentary, news, drama, talk, educational, commercial), non-two-presenter staging. For scene.write produce enough lines/durations to hit requested scene/target runtime (each line 1–30 s, text <=240 chars, preferably 2–6 s, readable <=20 cps).
- `reviewScreenplay({scenes, characters, targetDuration, concept, outline})` -> `{verdict:"accept|revise", issues:[{code,severity,sceneId,line,message}], stats:{durationSeconds, lines, spokenLines, scenes, avgCps}}` deterministic; checks empty/repeat/pacing/unknown speaker/missing scene/duration tolerance ±15% (or ±max(5s,10%)).
- `repairScreenplay({scenes, characters, targetDuration, concept, outline, issues})` -> `{scenes, repairs:[]}` deterministic targeted repair (pacing/duration/duplicates/empty).
- `screenplayStats(scenes)` helper.
- `validateCreativeState(part)` helpers if useful.

### `lib/conv-cast.mjs` + `lib/conv-art.mjs` + `server/conv-resources.mjs` — casting, locations/art, assets/Forge

Exports:
- `lib/conv-cast.mjs`: `selectCastRig(character, catalog)` / `resolveCast(characters, {catalog, existingCharacters, seed})` -> characters with distinct available rigs where possible; uses `assets.catalogWithAvailability()`/search or local rig metadata; if no rigs available keep `rig:null` and renderable fallback, never missing-file rig. Preserve identity across scenes. Support appearance changes (older, intimidating, formal outfit, keep personality) via rig/wardrobe hints when catalog supports; no paid calls.
- `lib/conv-art.mjs`: `createBackdrop({description, location, lighting, palette, era, seed, width=1280, height=720})` -> safe valid vectorArt (`lib/vector-art.mjs`) procedurally composed from declarative shapes/gradients/text (sci-fi ship bridge, courtroom, press room, moon/space, library, restaurant, generic). `backdropForScene(scene, {visual, seed})`; must pass `normalizeVectorArt`/`inspectVectorArt`. `suggestSceneProps(scene, visual)` -> declarative prop specs with allowed `propKinds`/vector art when helpful. No arbitrary code/eval/SVG DOM.
- `server/conv-resources.mjs`: async `resolveResources({project, needs, library, forge, assets, env})` where `needs` = `[{kind:"prop|scene|vector|motion|graphics|character|camera", description, sceneId?, spec?}]`; searches published library (via `library(URLSearchParams, body, scopes)`), reuses or submits/runs/approves Asset Forge requests (`server/asset-forge.mjs` methods: submit/run/approve with `{scopes:['edit'], autoRun:false/true}`), verifies published pins, returns `{items, applied, created, reused, failed, warnings, queries}`. Also export `saveReusable({kind, characters/scene/asset, library, scopes})` for project "save to library". Must not require human review for auto mode; respect 16 KiB forge request limit; deterministic fallback if Forge fails (inline procedural art/prop) so production continues and warning recorded.

### `lib/conv-scene.mjs` + `lib/conv-performance.mjs` + `lib/conv-sound.mjs` — episode construction bundle

Primary export `buildEpisode(project, options={})` -> `{episode, report}` (validated via `lib/network.mjs` `episode()`), using `project.creative`:
- `characters[]` with `id,name,role,rig,emotion?`, `screenplay.scenes[]` with `{id,title,location,lighting,cast[],lines:[{speaker,text,duration,action?,emotion?,gesture?,prop?,silent?}]}`, optional `sceneDirections[sceneId]` from model (placements/props/backdrop/lighting/camera hints/soundEvents), `visual`, `graphics`, `sound`, `resources`.
- Build stage actors (`{id,name,rig,role,emotion?}`), scenes with allowed `location` vocabulary, `lighting`, optional `backdrop` vector art (from `sceneDirections`/`conv-art`), placements (x/y within stage, scale, flip, optional path for entrances/movement; no accidental overlaps), props (standard kinds or vector with art; ownerId valid), lines with actorId/sceneId/text/duration/shot/focus/zoom/acting/performances/direction, selecting shots via `camera-director.mjs` (`directEpisode`/strategies) where hints missing, ensuring visible speaker framing and shot variety; `artDirection` from visual; `cues` opening bumper/lower-third/closing credits (+ any scene graphics); `transitions` (valid per `lib/network.mjs`); `markers`; `soundCues` (procedural non-speech timeline lanes, voice disabled; derived from scene events/ambience/music + visual sound settings; avoid constant clutter; never include `kind:"voice"`); `editorial:{mode:"fiction"}` (factual docs/news require sourced claims; for generated fictional briefs use fiction unless user explicitly requests documentary/news, then use editorial mode fiction-style? If `factual`, engine must note human review; safest default fiction).
- All lines must be valid: speaker names/indices map, 1–500 lines, durations 1–30, text <=240; total duration matches target within reasonable tolerance where possible.
- `report`: `{actors, scenes, props, backdropCount, duration, shotCounts, cues, soundCues, warnings}`.
- Separate pure helpers exported: `blockingForScene(scene, castIds, existingPlot)`, `applyPerformance(episode, project)` (acting presets via `lib/performance.mjs`, gaze/listening/footPlant/handTone, varied motions from `lib/motions.mjs`/Forge items), `applyCamera(episode, project)`, `planSound(episode, project)` / `applySound(episode, project)` (use `lib/sound-library.mjs` recipe ids/cue packs; timeline lane schema accepted by `episode.soundCues`; ambient bed + event sfx; optional music; no voice), `applyGraphicsAndTransitions(episode, project)`.
- Tests should build at least two distinct mini episodes (one 3-scene sci-fi, one library mystery) and assert validation, scene variety, non-empty props/cues/soundCues, camera shots, duration, no voice; render one frame via `renderer.frame` if quick.

### `lib/conv-qa.mjs` + `lib/conv-revise.mjs` — QA/repair + revision planning/application

Exports:
- `lib/conv-qa.mjs`: `runQA(episode, project, {rendererFrames?})` -> `{ok, checks:[{id,ok,severity,message,evidence}], issues, summary}` deterministic: schema validated, duration target tolerance, reading speed/duplicates/empty, scene/cast consistency, actor overlap (projected bounding boxes per scene at start/mid/end; warn/error thresholds), actor/prop unreachable/out of bounds, floating props, camera framing/safe area (use camera-director diagnostics or geometry approximation), graphics/caption overlap & cue timing, sound cue timing/recipes/existence, voice absent, blank/frozen check when frames supplied (luma variance), props exist, backdrop valid. `repairCreative(project, episode, qa)` -> `{creative, repairs:[{issueId, action}], remaining:[...]}` bounded deterministic repairs (move overlapping actors, clamp positions, fix cues, remove duplicate lines, adjust durations, replace missing backdrop/prop); no endless loops. Optionally call vision hook only if supplied by engine; never require vision model.
- `lib/conv-revise.mjs`: `normalizeRevisionPlan(rawPlan, project)` validator/normalizer; `detectRevisionIntent(text)` generic keyword/intent classifier for offline/mock path (funnier, ending, shorter, remove/add character, rename, replace scene, background/location, lighting, remove/add music/sfx, pacing/speed, animation only, genre change, audience, commercial, undo/rollback, preserve ending, general improve); `applyRevisionPlan(project, plan, {latestEpisode, locks, protected})` -> `{creative, changed, preserved, affectedScenes, requiresRebuild, warnings, summary}` targeted modifications to `project.creative`:
  - scene rewrite/replace/shorten/remove/add/reorder, ending rewrite/restore
  - character rename/appearance/personality/remove/add/replace (preserve identity/rig unless appearance requested), running joke additions
  - style/backdrop/location/lighting/era changes, audience/genre adjustments
  - sound updates (remove music, louder sfx, add cue/ambience, jingle)
  - timing changes (scene/line speed factor, shorten first scene, range twice as fast via episode line durations)
  - animation-only (keep lines/dialogue, alter performance/camera)
  - preserve original ending / preserve specified scenes untouched; protected characters/scenes never mutated.
  - For episode-level changes that don't require scene regeneration, optionally export `applyToEpisode(episode, plan, project)` -> patched validated episode. For rebuilds, core calls `buildEpisode` with modified creative. `summary` explains changes; `preserved` lists unaffected material evidence.
- Unit tests with small mock creative fixtures; include Test D-like plan (`replace second scene with press conference, make villain more intimidating, remove background music, preserve ending`) asserting ending unchanged, second scene replaced, no music cues, villain changed, reversible via supplied undo? (core handles versions).

## Stage plan (engine; dynamic per scene)

Top-level stages (exact IDs for progress/activity):
`brief.interpret`, `concept`, `cast`, `visual`, `outline`, `screenplay.write` (per scene progress), `script.review`, `breakdown`, `resources.resolve`, `resources.create`, `scenes.direction` (per scene staging/performance/camera), `scenes.construct`, `graphics`, `sound`, `storyboard.preview`, `qa.review`, `qa.repair`, `save.episode`, `render.preview`, `present`.
Durability: persist after every stage and every per-scene sub-step; `script.review` revision loop bounded (`maxRepairCycles`, default 2); `qa.repair` bounded; resume skips succeeded stages and completed scene artifacts; retry retries only failed stage. Activity events meaningful creative messages (e.g. `Created 3 characters: …`, `Writing scene 2 of 6`, `Found/reused prop…`, `Rendering preview…`). `render.preview` auto produces a short first-scene preview via renderer (fps 12, 720p, <=8 s) after first construct/storyboard; final export is explicit.

Chat routing:
- New project / brief request → start production job (`kind:"produce"`).
- Active production + steering message → store steering note, apply at next boundary (style/character/prop/ending/cancel narrator etc.), update brief as appropriate, event `Incorporated instruction: …`; do not restart completed work unless change requires regeneration; a stale job must not overwrite newer control.
- Completed/awaiting production + message: detect revision intent (model `revision.plan` or mock `detectRevisionIntent`); plan + apply targeted revision + rebuild affected scenes/assets + QA + save new version; assistant reply summarizes diff/preserved; undo phrases invoke undo; checkpoint replies resolve checkpoint; questions/explanation → assistant reply (model or deterministic guidance), never write.
- Model failure: record error activity with actionable message; leave completed stages; status failed/interrupted with retry/resume available; no infinite retry. Provider not configured: assistant/setup guidance, no fake production unless mock explicitly selected.

## Ownership (wave 1)

| Branch/worktree | Owner | Files (exclusive unless noted) |
| --- | --- | --- |
| `studio/conv-core` / `worktrees/conv-core` | core engine | `lib/conversation-contract.mjs`, `server/conversation-engine.mjs`, `server/conversation-store.mjs`, edits `server/network.mjs` + `server.mjs` routing only, `tests/conversation-engine.test.mjs`, docs/conversational-engine.md |
| `studio/conv-provider` / `worktrees/conv-provider` | model provider | `server/conversation-llm.mjs`, `tests/conversation-llm.test.mjs`, `docs/conversation-providers.md` |
| `studio/conv-writing` / `worktrees/conv-writing` | writing/creative | `lib/conv-writing.mjs`, `tests/conv-writing.test.mjs`, `docs/conversation-writing.md` |
| `studio/conv-cast-art` / `worktrees/conv-cast-art` | casting/art/resources | `lib/conv-cast.mjs`, `lib/conv-art.mjs`, `server/conv-resources.mjs`, `tests/conv-cast-art.test.mjs`, `docs/conversation-cast-art.md` |
| `studio/conv-scene` / `worktrees/conv-scene` | scene/perf/sound | `lib/conv-scene.mjs`, `lib/conv-performance.mjs`, `lib/conv-sound.mjs`, `tests/conv-scene.test.mjs`, `docs/conversation-scene.md` |
| `studio/conv-qa-revise` / `worktrees/conv-qa-revise` | QA/revision | `lib/conv-qa.mjs`, `lib/conv-revise.mjs`, `tests/conv-qa-revise.test.mjs`, `docs/conversation-revision.md` |
| `studio/conv-ui` / `worktrees/conv-ui` | workspace UX | `public/create.html`, `public/create.mjs`, `public/create.css`, minimal links in `public/index.html` + `public/produce.html`, `scripts/accept-create-ui.mjs` (stub/mock backend allowed), `docs/conversation-workspace.md` |

Core owner may add safe fallbacks for unavailable builder modules; coordinator integrates all commits onto `studio/conversational-release` and reconciles signatures. Raise questions in final report with exact API mismatches. Do not push or merge.

## Test / verification policy

- Use `TMPDIR=data/tmp` and `ASSETRIZZ_ROOT=<repo>/data/real-rigs` when needed.
- Targeted `node --test tests/<file>.test.mjs` only; no full suite in agent branches unless quick (<30 s). No 5-minute renders; 2–12 s renders at 12 fps only when necessary.
- No real paid model calls in agents. Use `provider.kind="mock"` or a local in-process fake OpenAI-compatible HTTP server for provider tests.
- Browser checks use existing Playwright under `data/verify` / `data/browsers`; avoid 10-minute runs.
