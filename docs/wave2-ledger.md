# Wave 2 program ledger — autonomous showrunner, Moose Crossing and professional quality

Resumed 2026-12-22 from reviewed PR #2 head `139374a` on `studio/completion-program` (PR #2 open,
mergeable, not merged). Coordinator base after continuity work: `77f842b`; ledger/DoD commit `b32b81e`.
Wave 1 worktrees remain intact. Wave 2 coding owners work in isolated worktrees and commit without
pushing; coordinator reviews, cherry-picks, resolves shared-file conflicts, tests and pushes to the
integration branch.

## Live work queue

| ID | Owner area | Branch · worktree | State | Deliverable / acceptance |
| --- | --- | --- | --- | --- |
| W2-A | AI showrunner + creative planning | `studio/ai-showrunner` · `worktrees/showrunner` | IN PROGRESS | Staged brief→editable episode pipeline, durable checkpoints, budgets, mock + real provider adapter, Asset Forge/universe/schedule/canon/harvest integration, HTTP API, tests |
| W2-B | IK, foot planting, gaze, layered performance | `studio/animation-quality` · `worktrees/animation` | IN PROGRESS | Rig-aware IK/grounding/contacts, overlapping layers, listening/gaze/emotion/personality, sleeve limiting, visual review |
| W2-C | Procedural sound design + mixing | `studio/sound-design` · `worktrees/sound` | IN PROGRESS | Original non-speech sound library, cue recipes, mix/duck/limit/loudness, MP4 mux, browser playback, voice stays off |
| W2-D | Creative library scale | `studio/library-expansion-2` · `worktrees/library` | IN PROGRESS | Genuinely distinct motions, interactions, cameras, coverage, graphics, scene/show recipes, inventory reporting |
| W2-E | Forge vector/SVG assets | `studio/forge-svg` · `worktrees/forge` | IN PROGRESS | Safe declarative vector art, `vector` prop integration, Forge preview/repair/review/publish, demo + malicious-input tests |
| W2-F | Moose Crossing universe preproduction | `studio/moose-crossing` · `worktrees/moose` | IN PROGRESS | 1994 Canadian town bible, 16+ characters, 8 locations, 3 businesses, storylines, station identity, 7 formats + ads + interactive canon + 7-day schedule recipes |
| W2-G | Broadcast ops reliability | `studio/ops-reliability` · `worktrees/ops` | IN PROGRESS | Enhanced soak instrumentation, disruptive recovery experiments, inventory/retention, XMLTV validation, HLS health |
| W2-H | Camera intelligence + art direction | `studio/camera-director` · `worktrees/camera` | IN PROGRESS | Professional automatic director/coverage, composition scoring, art-direction profiles, WCAG cue contrast, visual evidence |
| W2-I | Guided Director / human-agent UX | `studio/guided-experience` · `worktrees/experience` | IN PROGRESS | Teach/Suggest/Preview/Assist/Co-direct/Autopilot modes, reversible intents, parity matrix, guide UI, tests |
| W2-QA | Independent visual/usability review | read-only · `docs/qa-wave2-review.md` | IN PROGRESS | Decoded flagship sequences + browser review with prioritized defects and artifact evidence |
| W2-U | Persistent character bible + revision/undo | integration branch commit `77f842b` | INTEGRATED / AUTOMATICALLY VERIFIED | Rich profile/reaction fields, optimistic revision 409s, bounded undo across restart, context/analysis APIs, relationship graph + analysis UI; 11 universe tests |

## Long-running verification (detached, isolated)

- **Browser playout soak:** started 07:33:53 local (2026-12-22) for **3,600 s** on detached processes:
  server PID 48448 (`DATA_DIR=data/soak-long-3`, PORT 18950, VIEWER_PORT 18951), soak client PID 80280.
  Logs: `cache/soak-long-3-3600.log` (JSON summary on completion), `cache/soak-long-3-3600.err`,
  `cache/soak-long-3-server.out/.err`. Accelerated schedule sweep passed at start: 10 stations,
  85,109 slots, 35 mixed episodes / 8,490 slots. This is a one-hour target, not a 24-hour claim.
  Disruptive experiments must use separate disposable instances.
- Earlier attempts on ports 18930/18931/18940/18941 were interrupted by harness restarts; their log
  files may remain for audit. PID 56712 was stopped. No evidence from interrupted clients is used.

## Decisions

- D101: Use detached local processes for long soak so OpenCode/harness restarts do not kill the
  measurement; keep all soak data under gitignored `data/` and logs under `cache/`.
- D102: Universe rich fields are bounded strings and remain baseline direction; reactions publish
  only on winning episodes to explicit witnesses. Revisions are monotonic; stale POSTs return 409;
  undo restores a prior snapshot as a new revision (last 20 kept in `universe-history.json`).
- D103: Independent QA must inspect decoded video frames and browser surfaces, not source/tests only.
- D104: Moose Crossing must use real APIs/reusable declarative recipes and report missing general
  capabilities for engineering rather than becoming a bespoke hardcoded episode module.

## Resume instructions for Wave 2

1. Read this file, `docs/program-ledger.md` (Wave 1 history), and `docs/definition-of-done.md`.
2. Check integration branch `git status -sb` and `git log --oneline -5`; Wave 2 branches are listed in
   the table above plus `git worktree list`.
3. Check detached soak PIDs/log files before assuming it is still running. `cache/soak-long-3-3600.log`
   contains the final JSON when completed; `.err` and `cache/soak-long-3-server.*` hold diagnostics.
4. As each specialist reports, review the commit diff, run its targeted tests plus the full suite
   (`TMPDIR=data/tmp`, `ASSETRIZZ_ROOT=data/real-rigs`, `TV_VERIFY_EXPORT=1`), cherry-pick onto
   `studio/completion-program` (prefer `-x`), resolve conflicts conservatively and rerun affected
   acceptance scripts. Then re-dispatch follow-up work; do not stop at the first integrated branch.
5. After Wave 2 integration: build Moose Crossing episodes through the showrunner/APIs, render and
   verify them, run independent QA re-review, restart/extend the soak as needed, update DoD/ledger,
   commit and push `studio/completion-program` (PR #2) without merging unreviewed work.

---

## Wave 2 integration status � 2026-12-22 (coordinator)

Integration branch `studio/completion-program` now contains the verified Wave 2 workstreams below. Full suite
at `28ec1de`/`49ede05`: **294 passed, 0 failed, 0 skipped** (with `TMPDIR=data/tmp`,
`ASSETRIZZ_ROOT=data/real-rigs`, `TV_VERIFY_EXPORT=1`). Re-run after every further merge.

| Workstream | Integrated commit(s) | State / evidence |
| --- | --- | --- |
| Universe rich bible, revisions/undo, context/analysis, world tags | `77f842b`, `71760ae` | 12 universe tests; UI relationship graph/analysis; world filter |
| Creative library expansion | `e10d8c1`, `0143402` | 197 seeded records (98 new), 4 tests, `docs/inventory.md`, contact sheets |
| Camera director + art direction | `5830f56` | 14 formats, 19 templates, 12 looks, WCAG audit, 7 tests, docs |
| Animation IK/gaze/layers | `2f556fd` | 6 unit tests; real-rig acceptance 40/42 (2 walk-stop failures documented), evidence under `docs/evidence/animation` |
| Ops reliability/inventory/XMLTV/HLS | `feec83d`, `1786ea5` | 10 ops tests, routes wired, docs; retention/XMLTV parser bugs fixed |
| AI showrunner | `4dde74b`, `61c694f` | 17-stage mock pipeline, durable checkpoints, budgets/retries/approval gates, HTTP API, 6 tests, docs; real provider guarded/not exercised |
| Forge vector/SVG | `7a29879` | 8 vector prop recipes, snowy backdrop, safe SVG import/export, contrast repair, 6 vector tests + 15 Forge tests, docs |
| Procedural sound | `d07973a` | 118 recipes, 8 cue packs, deterministic mixer WAV/ducking/loudness/ceiling, 4 tests, docs; MP4/API/UI integration delegated |
| Timeline/schema convergence | `28ec1de` | soundCues/transitions/parallel lines, copy/paste/selective restore, TV extension; 4 tests + existing timeline tests; bridge UI/renderer support pending |
| Moose Crossing preproduction | `680ae5d`, `a70824c` | 20 characters, 8 locations, 13 businesses, 9 storylines, 1994 CKMC station, 7 flagship specs, compiler; production pack inputs missing (see `docs/moose-crossing.md`) |
| QA review | `49ede05` | `docs/qa-wave2-review.md` with browser audit/flows, 729 frames, static-hold analysis; P0/P1/P2 defects |
| One-hour soak | `49ede05` | 3,600,337 ms, 72,012 draws, 0 errors, max draw gap 75 ms, max static 521 ms (`docs/soak-long.md`) |
| Viewer allowlist fix | `a541e80` | Added `performance`, `rig-animation`, `vector-art` to viewer allowlist after 24h soak startup exposed module 404s; 12 s soak verified viewer works |

### Active Wave 2 continuation workstreams (subagents, isolated worktrees from `49ede05`)

| Owner | Branch � worktree | Goal |
| --- | --- | --- |
| Moose production | `studio/moose-production` � `worktrees/moose-prod` | Author missing shows/commercials/schedule/interactive/library recipes, compile/install/render/verify Moose Crossing |
| Guided Director UX | `studio/guided-experience-2` � `worktrees/experience2` | Six Director modes, reversible intents, parity API, guide UI, tests |
| QA/UX fixes | `studio/ux-fixes` � `worktrees/ux-fixes` | Studio demo 404s, timeline overflow, Producer render/sound/acting, Control tabs, Watch guide/search, a11y |
| Sound integration | `studio/sound-integration` � `worktrees/sound-int` | MP4 AAC mux, HTTP sound API, browser playback, Producer sound UI, demo/evidence |
| Flagship re-render | `studio/flagships-wave2` � `worktrees/flagships-wave2` | Re-render 9 flagships with Wave 2 animation/camera/art direction; before/after static-hold metrics |
| Ops experiments | `studio/ops-experiments` � `worktrees/ops-exp` | Run recovery experiments + short enhanced soak/resume, fix bugs, evidence |

### 24-hour soak (in progress, detached)

Started 09:01 local from candidate `49ede05`/`a541e80` on isolated `DATA_DIR=data/soak-24h-2`, operator port
18960, viewer port 18961. Server PID 77972, soak client PID 78392, duration 86,400 s, log
`cache/soak-24h-2.log` (gitignored), errors `cache/soak-24h-2.err`. A 12 s preflight soak passed with 0
errors after the viewer allowlist fix. Earlier `data/soak-24h-1` attempt failed at startup due to missing
viewer modules and is not evidence. Do not claim 24h completion until the client finishes and the log is
inspected; do not disturb ports 18960/18961.

### Integration update (09:48 local)

- **Ops experiments integrated** (`52dd0e0..7125975`): 9/9 recovery experiments, 116/116 checks, 180 s enhanced soak + interrupt/resume evidence, 12/12 ops tests, docs/ops-experiments.md.
- **UX fixes integrated** (`7a978d3..3be06b5`): Studio demo artwork 0 broken images/404s, timeline/mobile containment, Producer render/sound links + all 12 acting presets, Control 15 tab semantics/keyboard, Watch guide/search/channel accessibility, Library scoped inspector; `scripts/accept-ux-fixes.mjs` passes all checks; docs/ux-fixes.md.
- **Full suite after these merges:** 296 passed, 0 failed, 0 skipped.
- **24h soak:** still running on ports 18960/18961 (PIDs 77972/78392), no errors reported.

### Integration update (09:56 local)

- **Flagship Wave 2 re-render integrated** (`2b9fe5b..54210c7`): opt-in `flagships(ids,{profile:'wave2'})`, 9/9 episodes verified (12 fps, 1280x720, exact frames, no audio stream), static holds **19.1% ? 0.0%** (84 runs =1.5 s ? 0), contact sheets/metrics in `docs/evidence/flagships-wave2/`, report `docs/flagships-wave2.md`; 8 new tests. Remaining gaps documented: walk-stop pop, camera reaction-bias adoption, dense wides, render cost/concurrency 2.

### Integration update (10:00 local)

- **Guided Director UX integrated** (`60d3725`, `14f8fc1`): six modes, six deterministic intents, reversible apply/undo, capability matrix, `/api/director/*`, `/director.html`, 12-guide coach overlay, 16 tests, `scripts/accept-director.mjs` passed; docs/director.md. Full suite **320 passed, 0 failed**.

### Final Wave 2 integration (10:05 local)

All six continuation workstreams are integrated on `studio/completion-program`:

- **Moose Crossing production** (`fc9b251..4b73647`): 26 recipes + 5 encores = 31 episodes, 37 library items, 6 forge requests, 20 profiles/56 relationships/13 proposed-only canon events, 189 schedule slots; real-API install receipt, 31/31 rendered/media-verified (145,440 frames, 101 min), live 3-option audience decision winner `ride` + follow-up override verified, `--verify` passed; 7 tests; docs/moose-crossing-production.md.
- **Sound integration** (`a1589db..461aabb`): episode sound adapter, range-aware mixer, MP4/AAC mux with EBU R128/loudness metadata, `/api/sound` scoped API, browser cue playback (Watch/Stage/Producer), Producer/Control sound UI; demo MP4 12.000 s AAC 48 kHz stereo, **-16.8 LUFS integrated, -1.0 dBFS true peak**, 0 silent seconds; 11 integration tests; docs/sound-integration.md.
- **Guided Director UX** (`60d3725`, `14f8fc1`): six modes, six deterministic intents, reversible apply/undo, capability matrix, `/api/director/*`, `/director.html`, coach overlay, 16 tests, `accept-director.mjs` passed; docs/director.md.
- **Flagship Wave 2** (`2b9fe5b..54210c7`): 9/9 re-rendered/verified, static holds 19.1% ? 0.0%, 84 runs =1.5 s ? 0; docs/flagships-wave2.md + evidence.
- **Ops experiments** (`52dd0e0..7125975`): 9/9 experiments, 116/116 checks, 180 s enhanced soak + interrupt/resume, 12 ops tests; docs/ops-experiments.md.
- **UX fixes** (`7a978d3..3be06b5`): Studio demo 0 broken images/404s, timeline/mobile containment, Producer render/sound links + 12 acting presets, Control 15 tab semantics, Watch guide/search/channels, Library scoped inspector; `accept-ux-fixes.mjs` passed; docs/ux-fixes.md.
- **Coordinator fixes:** viewer allowlist (`performance`, `rig-animation`, `vector-art`), `/public/*` module serving, docs serving, duplicate `renderLink` id fix (`c5f2f81`).

**Verification on combined branch:** full `npm test` **336 passed, 0 failed, 0 skipped**; `accept-ui.mjs`, `accept-ux-fixes.mjs`, `accept-director.mjs` passed; `render-sound-demo.mjs` and `verify-sound-browser.mjs` passed. **24-hour soak** still running from ~09:03 on ports 18960/18961 (PIDs 77972/78392), no errors so far; not yet complete and not claimed as 24h evidence.

### Final merge-ready state (2026-12-22)

- Combined branch `studio/completion-program` at `8cd2d2c` (plus QA resolution note commit) is clean and pushed to `origin`; PR #2 is open, mergeable and clean against `main`.
- Combined verification: **336 tests passed, 0 failed, 0 skipped**; `accept-ui.mjs`, `accept-ux-fixes.mjs`, `accept-director.mjs`, `render-sound-demo.mjs`, `verify-sound-browser.mjs` passed.
- 24-hour soak remains running in the background on isolated ports 18960/18961 (PIDs 77972/78392, `cache/soak-24h-2.log`); it is not yet complete and is not claimed as 24h evidence.
- Remaining gaps are tracked in `docs/definition-of-done.md`; QA baseline resolution status is in `docs/qa-wave2-review.md`.
- **Merged:** PR #2 merged into `main` at merge commit `14931d8` on 2026-12-22; local `main` synced to `origin/main`. The 24-hour soak continues independently on isolated ports 18960/18961.
