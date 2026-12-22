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

## Wave 2 completed + coordinator resolution (2026-12-22 ~12:20 local)

- **Model-path E2E** (`7daf0cc`, re-verified on combined branch in ~18.9 s): local fake OpenAI-compatible endpoint, 50 local HTTP requests, custom JSON fallback, native tool calls with malformed-args repair, revision, assistant reply, fault/resume, secret redaction, preview render done. Provider accounting/settings-feature issues fixed in `64c3342`; report updated in `docs/conversation-model-e2e.md`. **Not real inference; no paid calls.**
- **Independent artistic quality review** (`e110e2f`): 4 contact sheets + report in `docs/conversation-quality-review.md` / `docs/evidence/conversation-quality/`; baseline captured on `a9ce3bd`. P0 silent-action schema fixed; revision visibility/backdrop fixes in `b853a13`; remaining visual limitations documented. Preview clips measured 0% static, no runs >=1.5 s, H.264+AAC.
- **Independent black-box acceptance** (`78e486c`): `scripts/accept-conversational.mjs`, full report `docs/conversation-acceptance.md`, evidence in `docs/evidence/conversation-acceptance/`. Baseline full run on `a9ce3bd` was not a clean pass; blocker fixes and focused re-runs recorded in the report's resolution section:
  - A (5-min): **16/16 pass**, full 304 s verified MP4 export (21.2 MB, H.264+AAC, 105.8 s).
  - D (revision): **10/10 pass** (press-conference script/backdrop, villain update, music fully removed incl. opening sting, ending preserved, updated preview + verified 120 s export, undo/redo).
  - E (manual edit/locks/improve): **9/9 pass** (manual actor name/valid rig/wardrobe and line survive; reported; manual-sync; chat picks up manual edits).
  - F (variation/sequel): **6 pass / 0 fail / 1 partial** (logline now matches preserved cast; sequel same characters/rigs; mock writer ignores beach detail + continuity pointer not typed).
  - UI journey: **13/13 pass** (real `/create.html`, mock writer, live progress, canvas/storyboard/cast, revision, undo/redo, manual edit + chat sync, verified 44 s MP4 export, reload persistence, no errors/overflow).
  - B/C/G passed baseline (B hook absent and H off-topic content are deterministic mock-writer prose limits, not real-model results).
- Coordinator code fixes after quality/acceptance: `8797521` (5-min sound loops, disable music opener, manual-edit foundation, project-aware chat), `782e04e` (manual actor preservation with non-skipped targets, variation/sequel cast-consistent concept/outline, press-conference replacement script), `7c3222d`/`b853a13`/`e110e2f` docs/evidence, `71d4b00` acceptance resolution.

### Release quality gates (status)

| Gate | Status | Evidence / remaining gap |
| --- | --- | --- |
| Obvious Create with Director entry | Automatically + visually verified | Studio/Producer/Control links; UI journey 13/13 |
| Working supported model configuration | Implemented + fake-endpoint verified; real provider unverified | Setup modal/API settings + local fake provider E2E; no paid real inference run |
| Original brief ? original screenplay | Verified with mock + local fake model; real provider unverified | A/B/C/H mock runs; fake-model custom content reaches episode; mock prose limitations documented |
| Automatic character creation/casting | Verified | A: 3 role-aware cast with distinct rigs; quality review cast-pool limits documented |
| Automatic location selection/creation | Verified | A: 8 backdrops/4 locations; B: distinct noir sets; location precedence fixed `b853a13` |
| Automatic missing asset fulfillment | Implemented + unit verified in production path | Library reuse/Forge resolution in pipeline; cast-art tests 6/6; A 8 items reused |
| Editable multi-scene production | Verified | Network save + Producer/Stage/Timeline; E manual edit; UI 13/13 |
| Character performance direction | Verified | Scene tests + E/D acting/direction changes |
| Camera coverage | Integrated; visual QA partial | Camera director coverage + keyframed lines; known framing/prop-shot inconsistencies |
| Graphics and captions | Verified | Cues/graphics/SRT in A/B/C/D; visual QA typography mostly good |
| Non-speech audio | Verified | MP4 AAC 304 s/44 s/120 s; music/ambience/sfx buses; longest cue <=300 s; voice off |
| Voice-disabled operation | Verified | No voice cues/providers; all runs voice disabled |
| Progressive previews | Verified | A preview 4.5 s, frames/storyboard during production; UI live canvas |
| Meaningful progress | Verified | Activity stages/notes; UI captured 5 distinct progress messages/21 statuses |
| Conversational revisions | Verified (mock) | D 10/10; revision planner + targeted apply/undo |
| Selective regeneration | Verified | D preserves 7/8 scenes + ending while rewriting scene 2 |
| Human manual editing | Verified via API + existing visual tools | E/UI manual `episode.save`; Producer/Stage editor links |
| Protected human edits | Verified | E 9/9 (dialogue lock + protected characters + manual actor edit) |
| Undo / rollback | Verified | D/E/UI versions, undo/redo restored network+creative |
| Persistent conversation | Verified | UI reload restored project, transcript, versions, renders |
| Restart recovery | Verified | G 5/5 SIGKILL ? interrupted ? resume; core storage tests |
| Cancellation | Verified | Core cancel/resume tests; UI Stop button |
| Complete playable MP4 export | Verified | A 304 s (21.2 MB), B 184 s, C 60 s, D revised 120 s, UI 44 s; ffprobe/SHA checks |
| Independent original brief acceptance | Partial | A/B/C/G passed; H mock prose off-topic; real-provider acceptance not run |
| Independent revision acceptance | Verified | D 10/10 |
| Real-provider acceptance where authorized | Blocked / not run | No paid calls; local fake endpoint path passed; owner must configure a live model/key |
| Browser usability verification | Verified | UI journey 13/13 + quality contact sheets; overflow/console/network checks clean |
| Visual quality review | Completed with documented gaps | `docs/conversation-quality-review.md`; static 0%, vector sets good; framing/prop/rig-pool limits remain |
| Complete integrated regression suite | Verified on final branch | See full-suite result below |
| Reproducible installation | Verified instructions | README quick start / `npm ci` / FFmpeg / optional rigs snapshot; `@napi-rs/canvas` required for rendering |

### Honest remaining gaps

- Real configured-model inference through the UI is implemented and fake-endpoint verified but **not run against a paid provider**; deterministic mock prose is generic/occasionally off-prompt and is labelled mock.
- Mock sequel ignores "beach" detail; continuity pointer stored in raw brief/summary rather than a typed parent link.
- Camera metadata/QA vs decoded framing, prop label mirroring/clipping, and limited local human rigs (3) remain visual limitations; some QA checks are warnings.
- 24-hour soak continues independently; no 24 h completion claim.

### Final integrated regression (2026-12-22)

- `npm test` with `TMPDIR=data/tmp`, `ASSETRIZZ_ROOT=data/real-rigs`, `TV_VERIFY_EXPORT=1` on `studio/conversational-release`: **415 tests passed, 0 failed, 0 skipped** in ~21.8 s (includes all existing Studio/TV/render/network/flagship tests plus new conversational provider, writing, cast/art, scene, QA/revision, engine and model-path tests).
- Focused independent acceptance re-runs on the final branch: Test A **16/16** (304 s verified MP4 export), Test D **10/10**, Test E **9/9**, Test F **6 pass / 1 partial** (mock beach detail), UI **13/13**; Test C and G passed baseline; Test B one partial (mock hook), Test H one fail (mock prose off-topic).
- 24-hour soak remains independent on ports 18960/18961; no 24 h claim.

## Merged (2026-12-22)

- **PR #3 merged into `main`** at merge commit `e7e5129` (17:05 UTC). Local `main` synced to `origin/main`.
- Final branch head before merge: `8504fb5`; full integrated suite 415 passed / 0 failed; focused independent acceptance A 16/16, D 10/10, E 9/9, F 6 pass/1 partial, UI 13/13; model-path fake-endpoint E2E PASS.
- 24-hour soak continues independently on isolated ports 18960/18961; not yet complete.
