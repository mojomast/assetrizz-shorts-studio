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
