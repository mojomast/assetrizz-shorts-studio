# Sequential production baseline

Inspected on `main` at `fd4aa63` (merge of PR #9) before swarm scheduling landed.
These measurements describe the current sequential engines. They are not a
claim of real-model speedup.

## Existing pipelines

### Conversational Director (`server/conversation-engine.mjs`)

Human-facing path. Stages run in order:

`brief.interpret` → `concept` → `cast` → `visual` → `outline` →
`screenplay.write` → `script.review` → `breakdown` → `resources.resolve` →
`resources.create` → `scenes.direction` → `scenes.construct` → `graphics` →
`sound` → `storyboard.preview` → `qa.review` → `qa.repair` → `save.episode` →
`render.preview` → `present`.

`screenplay.write` and `scenes.direction` already persist per scene, but the
loops are sequential (`for` + `await callCreative`). One in-process job runs per
project. Restart marks the project `interrupted` and retries from the last
completed stage/scene.

Voice is disabled. Activity events are durable on the project record and can be
polled with `sinceActivity`.

### 17-stage Showrunner (`lib/showrunner.mjs`, `server/showrunner-engine.mjs`)

`brief.interpret` → `research.retrieve` → `premise` → `outline` → `screenplay` →
`script.review` → `breakdown` → `assets.fulfill` → `staging` →
`cinematography` → `storyboard` → `qa.review` → `render` → `editorial.review` →
`publish.schedule` → `continuity.publish` → `harvest.import`.

The engine `await`s each stage before starting the next. Checkpoints live in
`DATA_DIR/showrunner/<id>.json`. Default provider is the deterministic mock.
Real calls require `TV_SHOWRUNNER_ALLOW_REAL=1`.

### Other infrastructure

- Model adapters and secret masking: `lib/providers.mjs`, `server/llm.mjs`, `server/conversation-llm.mjs`
- Asset Forge: `lib/asset-forge.mjs`, `server/asset-forge.mjs`
- Creative library: `server/library.mjs` (`library.sqlite`, `node:sqlite`)
- Renders: `server/render.mjs`
- Collaboration SSE: `server.mjs` `/api/rooms/:id/events`
- Persistence pattern: atomic temp-file + rename (`server/conversation-store.mjs`)

## Measured mock baseline

Command: mock showrunner, schedule/continuity/harvest off, brief
"A warm comedy at the Lantern Bay diner…".

| Metric | Value |
| --- | --- |
| Wall time | 23 ms |
| Provider calls | 11 |
| Cost | $0 (mock) |
| Stage execution | strictly sequential |
| Scene-level parallelism | none |
| Time to first scene preview | after full staging + cinematography + storyboard stage |

Mock timings are CPU-local and do not represent DeepSeek latency. They do show
that the current critical path is the sum of stage latencies, not the max of
independent work.

## Bottlenecks the swarm is meant to remove

1. **Global stage barriers.** Screenplay, staging, camera and review wait for the previous named stage even when scenes are independent.
2. **No shared missing-asset coalescing in the Director loop.** Repeated props can be requested per scene.
3. **One job per project.** Concurrent specialist assignments are not represented as durable tasks.
4. **Coarse invalidation.** Steering applies at the next stage boundary; there is no key-revision invalidation of only affected scene work.
5. **Observability is activity text**, not a cursor-replayable task journal with model timings.

## Independent stages available for parallel work

After brief/concept:

- cast, visual/art direction, sound palette, outline/showrunner plan

After outline:

- per-scene writing
- missing asset generation (deduped by key)

After a scene is written and blocked:

- animation, camera, scene sound, graphics for that scene

After a scene assemble:

- preview, visual review, technical review for that scene only

## What this core drop does not yet measure

Live DeepSeek concurrency, token cost and wall-clock speedup require the
authorized provider path and Director integration owned by later workstreams.
Do not treat mock fixture runs as real-model benchmarks.
