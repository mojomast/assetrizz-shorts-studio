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
