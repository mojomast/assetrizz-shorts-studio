# RizzTV workstation integration — draft PR #5

Base `dd0914b`, branch `studio/workstation-integration`. This ledger supersedes the old unification report for this branch. Review before merging.

| Owner | Integrated work | Evidence and outstanding checks |
| --- | --- | --- |
| Architecture | `d92d987` scoped selection history; `413ba65` bridge | unification tests, `bridge-roundtrip.test.mjs`; unsupported transfers must still be inspected for diagnostics. |
| Design / editors | `6739b68`, `9516901`, `c6cad5d`, `fb419ed` panel presets, fullscreen, layout recovery | [Research](workstation-research.md), [visual findings](workstation-visual-review.md); `cache/workstation-review`, `cache/workstation-media` on host. Full visual signoff pending. |
| Director | `ff1b488`, `5c1ff7b` local recommendations, opt-in acceptance | [Owner procedure](create-live.md). Local Ollama unavailable. Mock/fake provider checks do not establish real inference or creative quality. |
| Broadcast | `52609fc`, `2de15c5`, `2a2c71b`, `1e4c1d8` cuts, schedule pins, HLS verification | `tests/cuts.test.mjs`: atomic publish, stale revision, restart, independent cuts, explicit replacement. [Migration](cut-migration.md). External assets and renderer environment still require preservation. |
| Operations | `403df97`, `62324ef`, `6468eea`, `209aa96`, `3367ea7` control room, guide, series and publishing | targeted browser checks, series tests; deeper series integration and automatic render continuation outstanding. |

## Host evidence

Node 22.19, native canvas, FFmpeg/FFprobe, SQLite, local Playwright and Chromium, existing `data/real-rigs` artwork. Separate detached worktree `/tmp/opencode/rizz-base-dd0914b` for baseline (429/429 npm tests). AssetRizz cloned with blob filtering and no checkout for disk constraints. No paid calls or speech synthesis. No soak claim.

Initial integrated parallel run: 448 passes, one 60-second timeout in conversation-engine HTTP test while browser/media suites were active. Serial rerun log `cache/workstation-serial.log`. Create UI fixture passed all checks in 30.8 seconds. Browser run logs `base-browser.log` (baseline worktree) and `cache/integrated.log` (integration). Use `RIZZ_ACCEPT_DIR=$PWD/cache/integrated` for `scripts/accept-unification.mjs` to avoid overwriting historical reports. Supply `CHROMIUM_PATH` and `PLAYWRIGHT_MODULE` for the host.

## Remaining release gates

Real-model brief and revision acceptance, comprehensive transfer/undo and manual-edit protection journeys, complete visual/keyboard pass, immutable external dependency packaging, and sustained broadcast verification remain open. Review the results after any changes to cut resolution, source hashes, or timing.
