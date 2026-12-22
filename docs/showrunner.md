# Autonomous AI showrunner

The showrunner turns a natural-language brief into a validated, editable episode through a bounded staged
pipeline. It is durable (checkpoint after every stage), budgeted, and safe by default: the deterministic
mock provider is used unless a real provider is explicitly authorized.

## Pipeline

`lib/showrunner.mjs` defines 17 typed stages and contracts:
brief.interpret → research.retrieve → premise → outline → screenplay → script.review (critique + bounded
revision) → breakdown → assets.fulfill → staging → cinematography → storyboard → qa.review (objective checks
+ bounded repair) → render → editorial.review → publish.schedule → continuity.publish → harvest.import.

`server/showrunner-engine.mjs` orchestrates the stages, validates each model artifact against its JSON
contract, retries invalid JSON/schema within `policy.budgets.maxStageAttempts`, enforces provider-call and
cost budgets, assembles the episode with `assembleEpisode()` and validates it through `lib/network.mjs`.
Checkpoints are stored in `DATA_DIR/showrunner/<productionId>.json`; a fresh process can read them.

## Providers and safety

- **Mock (default):** `createMockAdapter()` calls the deterministic `mockCreative()` tasks. It genuinely
  critiques and revises the first draft, runs QA checks and produces a different episode per brief. It
  makes no network calls and costs $0.
- **Model:** `createModelAdapter()` reuses `lib/providers.mjs` + `server/llm.mjs` with role-based model
  selection and failover. It refuses to run unless `TV_SHOWRUNNER_ALLOW_REAL=1` is set; real calls are
  billed by the provider. No provider keys are required for tests or mock runs.
- **Editorial:** fiction/satire auto-approve when broadcastable; factual mode and `editorialReview:'human'`
  stop with HTTP 409 `approval_required` and never publish automatically.
- **Continuity:** proposals are generated but canon publication is never automatic; `continuity:'publish'`
  requires human approval. Voice remains disabled; the sound plan is captions-only.

## HTTP API

Wire `createShowrunner(dir, getNetwork, change)` from `server/network.mjs` and allow `/api/showrunner/`
through `server.mjs`'s TV route regex. Routes (operator or `edit` scope):

- `GET /api/showrunner/contracts` — stage definitions, contracts, budgets, provider kinds.
- `GET /api/showrunner/productions` — production summaries.
- `GET /api/showrunner/productions/:id` — full checkpointed production.
- `POST /api/showrunner/productions` — `{brief, policy}`; returns 201 with production.
- `POST /api/showrunner/productions/:id/cancel` — cancel a non-terminal production.

Policy fields include `title`, `episodeId`, `format`, `provider`, `stationId`, `schedule`, `renderMode`,
`assetReview`, `editorialReview`, `scheduleApproval`, `continuity`, `continuityApproval`, `harvest`,
`budgets` and `mock` fault injection. `publish.schedule` saves the episode and appends it to the target
station playlist through the checked network transaction when `schedule:true` and `stationId` is set.

## Tests and honest limits

`tests/showrunner.test.mjs` covers the full mock pipeline, real episode validation/scheduling, restart
persistence, invalid-JSON retry/exhaustion, provider-call budgets, real-provider authorization, factual
approval gating and HTTP routes (6 tests). Current limits: the engine's default tool hooks skip actual
Asset Forge fulfillment, storyboard rendering, render submission, continuity persistence and library
harvest unless host callbacks (`fulfillAssets`, `storyboard`, `render`, `proposeContinuity`, `harvest`)
are supplied; real-provider execution is wired but not exercised in tests because no paid calls are
allowed. The mock provider is deterministic and not a language model.
