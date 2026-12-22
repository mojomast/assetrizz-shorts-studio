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

## Follow-up verification

- Baseline unified Chromium run on `dd0914b`: 192 pass, 5 fail, 1 partial, 3 info in 772.4 seconds. Failures included Stage overflow, two rail return checks, missing-project feedback, and an out-of-scope variable in the test's browser callback (`NEW_ID`). Test callback and hydration handling fixed without dropping assertions. The trophy request was partial.
- Integrated serial rerun `node --test --test-concurrency=1 --test-force-exit tests/*.test.mjs`: **449 passed**, none skipped or cancelled, 176.96 s. This includes the HTTP vertical slice that timed out in the parallel run. The subsequent pinned-cache test also passed separately (`1a1b66b`).
- `771f90a` adds explicit programming cut selection. `92d50b9` duplicates historical cuts to new drafts. `e645f5a` consolidates desktop project controls and prioritizes the completed canvas on mobile.
- [Earlier Create](unification/screenshots/create-populated-1366.png) · [Updated desktop](workstation-captures/completed-1366x768.jpg) · [Updated phone](workstation-captures/completed-390x844.jpg) · [Network](workstation-captures/network-1366x768.jpg) · [Publish](workstation-captures/publish-1366x768.jpg). These are sampled captures from development, not pixel-identical fixtures across runs. The remaining 80 editor and 25 production captures are in the host caches above.
- [Mock export review](workstation-media.md) · [Decoded frame sheet](workstation-captures/decoded.jpg). 16 s, 192 distinct frames, stereo AAC; brief adherence, duration and loudness issues remain.

## Browser and automated regression updates

At `76d31e5`, the dedicated `scripts/accept-create-ui.mjs` Chromium fixture passed all ten sections in 25.6 s, including mandatory Stop → Resume and first-viewport mobile preview. No overflow at 1366, 1024 or 390 px; no console errors, page errors, failed responses or external requests. Host evidence: `cache/create-ui/report.json`. The fixture uses a simulated writer and server.

Latest full serial test run on `49ebc65`: **451/451** with no timeouts, skipped or cancelled tests (147.8 s, no force exit). `1f15270` adds original trophy geometry and Forge inference. `b2dc69e` integrates series and playout with Network. Intermediate browser run during development: 194 passed, 3 failed, 1 partial. Fixes include the station ID callback, cut ID readback, station label and trophy preset. Final Chromium rerun started separately at `cache/workstation-final.log`; check its completion before release. The completed Create project uses the on-canvas mock badge instead of a second setup banner.

The full rerun (`cache/workstation-final/verification-w3.json`) finished in 580.8 s with 197 passes, 1 failure, 0 partials and 3 informational results. All journeys A–G, including the trophy request and pinned broadcast readback, passed. The remaining `REF/create:load` check found no visible h1 at 1366×768: the compact toolbar hid the brand heading. The preview title now carries the page heading.

After `1c6492e`, the focused Chromium reference run (`cache/workstation-heading/verification-w3.json`) passed **90/90** in 70.2 s. `REF/create:load` found the visible heading “No episode yet”, no broken images and no browser or network errors. Together with the full run above, all 198 distinct checks have passed across the two runs.

## Remaining release gates

Real-model brief and revision acceptance, comprehensive transfer/undo and manual-edit protection journeys, complete visual/keyboard pass, immutable external dependency packaging, and sustained broadcast verification remain open. Review the results after any changes to cut resolution, source hashes, or timing.
