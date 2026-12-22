# Conversational Director release ledger

Contract: [`docs/conversational-release.md`](conversational-release.md) (v1, commit `d476aa9`).

## Status — 2026-12-22 (wave 1 dispatched)

- **Integration branch:** `studio/conversational-release` at `d476aa9` (from merged `main` `d259214`).
- **24-hour soak:** continues independently on isolated ports 18960/18961 (`data/soak-24h-2`, PIDs 77972/78392); not disturbed.
- **No real paid model calls made in wave 1 agents**; all provider work uses mock or local fake endpoints. Existing env keys are untouched/never exposed.
- **Voice:** disabled by design.

### Active owners (wave 1)

| Owner | Branch / worktree | Scope | Status |
| --- | --- | --- | --- |
| core | `studio/conv-core` · `worktrees/conv-core` | Engine, durable store, `/api/creative/*`, async production/chat/revision/undo/render/export, network wiring, fallbacks | running |
| provider | `studio/conv-provider` · `worktrees/conv-provider` | Real model adapter, structured tools/JSON fallback, feature discovery, usage/cost, provider catalog payload | running |
| writing | `studio/conv-writing` · `worktrees/conv-writing` | Creative mock tasks, screenplay review/repair, prompt guidance | running |
| cast/art/resources | `studio/conv-cast-art` · `worktrees/conv-cast-art` | Rig casting, procedural vector backdrops/props, library + Asset Forge resource resolution | running |
| scene | `studio/conv-scene` · `worktrees/conv-scene` | `buildEpisode`: staging, props, performance, camera, graphics/transitions, procedural sound | running |
| QA/revision | `studio/conv-qa-revise` · `worktrees/conv-qa-revise` | Deterministic QA/repair + revision plan/apply (targeted edits, protected material) | running |
| workspace UX | `studio/conv-ui` · `worktrees/conv-ui` | `/create.html` conversational workspace, preview, progress, setup modal, exports, entry links, mocked-API browser test | running |

### Planned wave 2 (after vertical slice integrates)

- Independent black-box acceptance agent: Test A–H where feasible, mocked/local provider labelled, no production code changes during acceptance.
- Independent artistic quality review (storyboard/frame/static-hold review).
- Coordinator integration, targeted/full regression only when needed, real provider smoke only if explicitly authorized/available, final docs/PR.

### User journeys targeted

1. Configure model through UI → open **Create with Director** → enter original brief → watch progress → preview.
2. Request revisions through chat → observe updated preview → undo/rollback.
3. Continue manual editing in Producer/Stage → resume chat without overwriting protected edits.
4. Export verified MP4/captions/package → close/reopen → continue same project.
5. Quick / Collaborative / Full Control modes and optional checkpoints.
6. Failure/cancel/restart recovery from last successful stage/scene.

### Known constraints / open items

- Real-provider acceptance remains unverified until an authorized configured model is exercised and recorded honestly; mocked/local fake-server tests are not real inference.
- Final episode duration target up to 5 minutes (300 s); render times can be long, so verification uses short previews and targeted tests unless an explicit final export is required.
- 24-hour soak completion is tracked separately from this release; no 24h claim yet.

## Update � wave 1 integrated (2026-12-22)

Integration branch `studio/conversational-release` now contains all seven wave-1 owners plus coordinator reconciliation (`0233e16`, `b8bbcb9`, plus follow-up polish):

- All modules integrated: provider (`server/conversation-llm.mjs`), core engine/store/API (`server/conversation-engine.mjs`, `server/conversation-store.mjs`, `lib/conversation-contract.mjs`), writing (`lib/conv-writing.mjs`), casting/art/resources (`lib/conv-cast.mjs`, `lib/conv-art.mjs`, `server/conv-resources.mjs`), scene/performance/sound (`lib/conv-scene.mjs`, `lib/conv-performance.mjs`, `lib/conv-sound.mjs`), QA/revision (`lib/conv-qa.mjs`, `lib/conv-revise.mjs`), workspace UI (`public/create.*`, entry links, mocked browser test).
- Reconciliation fixes: mock writer output adapters to stage schemas; procedural vector backdrops + suggested props injected into every scene; revision plan uses the strict `conv-revise` schema; mock/offline deterministic planner; per-scene rewrite for `needsWriting`/tone/improve; readable revision summaries; lock-track reporting includes the specific track; owner-prop geometry (rig-local vs absolute) handled by QA; scene replacement titles; villain/suspect/antagonist role matching in deterministic planning; library save returns a draft item; chat "sequel/continuation" creates a new project with the same cast identities and previous-story continuity.
- Targeted tests on combined branch: `conversation-engine` 4/4, `conv-qa-revise` 30/30, `conv-writing` 14/14, `conv-cast-art` 6/6, `conv-scene` 8/8, `conversation-llm` 16/16. Real-server API smoke (mock writer, 45 s mystery): production + art/rigs/props/cues/sound/storyboard/preview + Test D-style revision (ending preserved, music removed) + library draft save + frame PNG passed.
- Real browser smoke (Playwright, `/` ? "Create with Director" ? setup mock ? prompt ? progress ? storyboard/cast/stages ? chat revision ? reload persistence ? preview renders) passed with 0 page/console errors and 0 failed responses.
- No real paid model calls were made; voice remains disabled.

### Wave 2 � independent owners (running)

| Owner | Branch / worktree | Scope |
| --- | --- | --- |
| acceptance | `studio/conv-acceptance` � `worktrees/conv-acceptance` | Independent black-box Tests A�H + UI journey through real product (mock writer labelled; no source edits) |
| model e2e | `studio/conv-model-e2e` � `worktrees/conv-model-e2e` | Local fake OpenAI-compatible endpoint through real settings/model adapter/engine (no paid calls; not real inference) |
| quality | `studio/conv-quality` � `worktrees/conv-quality` | Independent artistic/visual review of generated stories, frames, backdrops, blocking, camera, sound, revision |

### Remaining release gates

- Real configured-provider acceptance (beyond local fake endpoint) has not been run; no paid calls authorized in this environment yet.
- Full 5-minute playable MP4 export evidence planned/being measured; preview exports are verified.
- Independent acceptance and artistic review findings pending; coordinator will fix blocking defects and update docs/checklist before push/PR.
