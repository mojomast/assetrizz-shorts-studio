# Verification log (commit-tied)

## Baseline (main `fcdfeb5`, branch `studio/unification-release`)

- `git status`: clean main synced with origin/main; PR #3 merged at `e7e5129`.
- `npm test` with `TMPDIR=data/tmp`, `ASSETRIZZ_ROOT=data/real-rigs`,
  `TV_VERIFY_EXPORT=1`: **415 tests, 415 pass, 0 fail, 0 skipped** (19.5 s).
- Baseline visual screenshots (`fcdfeb5`, pre-unification): 16 PNGs in
  `docs/unification/baseline/` at 1366 and 1024/390 for Home/Create; zero console
  errors/overflow on the baseline capture. Independent test inventory:
  `docs/unification/audit-tests.md`.

## Foundations and worker verification

| Area | Evidence | Result |
| --- | --- | --- |
| Context contract unit tests `tests/unification-context.test.mjs` | URL parsing/locking, project resolution, workspace targets, URL extras override ambient context, persistence/layout | **8/8 pass** |
| Shell/static contract `tests/unification-shell.test.mjs` | nav routes exist/icons, authoring pages load one shell/CSS, viewer isolation allowlist, workspace rail, real APIs, no direct provider calls | **5/5 pass** |
| Design system (`1b38621`) | CSS balanced/ASCII/no gradients; Chrome probe at 20 widths 320–1440 (shell/overlays/popovers); all 16 shell pages checked at 1440/390; component reference static fixture | Worker verified; coordinator smoke clean at 1366 |
| Legacy shell/context adapters (`03d5325`) | 11 HTML pages + `unification-adapters.mjs`; Playwright checks for deep links, missing episode notice, status reflection, click-time context links | Worker verified; all routes HTTP 200 |
| Contextual selection reporting (`eb18d9c`) | stage/produce/timeline/motion/coverage/choreography/library report selection; syntax + `unification-context`, `stage-context`, `choreography`, `coverage`, `tv-timeline` | **30/30 pass** |
| Control tab context (`3b39580`) | 13 modules honor `episodeId`/`stationId`; explicit > shell context > default; 13 tabs deep links + user reporting + popstate/lazy hash + missing id | **68/68 browser checks** |
| Home (`51363c3`) | real projects/templates/exports/activity; populated/empty/partial-failure/retry states at 1366/1024/768/390/1920; real template retry; export URLs | **75/75 fixture assertions + browser** |
| Network (`3859025`) | real overview/stations/playlist/programming/export/take/audience summary/operations; 409 recovery; keyboard tabs; 28 responsive combinations | **97/97 browser checks**, 0 overflow |
| Publish (`caad45b`) | 6-step source/station/metadata/readiness/scheduling/confirm; override/recurring/playlist/take/replace/conflict/409/unsaved network episode/editorial gate | **187/187 checks** |
| Settings + Universe (`d748d2b`) | provider key/config lifecycle without echo, model selection, prefs, 403/storage, shortcuts; universe world scope/character/relationship/proposal/undo/409; 1366/390; legacy control mount | **89/89 checks**, universe unit tests 12/12 |
| Viewer polish (`6385a07`) | error/retry/reconnect, off-air/empty, keyboard/help, guide dialogs/search, poll/chat, viewer-port allowlist denials, responsive 390/1024/1366/1920 | Worker Playwright: 0 issues; audience/network/schedule 8/8 |
| Coordinator shell smoke | 15 authoring pages at 1366: shell present, no console/page errors, no failed requests, no document overflow; create compact brand + mobile banner/rail fixes verified | Pass |
| Coordinator deep-link fixes | missing `?project=` shows neutral "Select a project…" + "No episode yet" (no unrelated project); Stage `?sceneId=` selects requested scene and preserves project/episode/return; Library/Stage/Motion URL rewrites preserve query; Watch `?stationId=&guide=1` deep links | Pass (manual Playwright + context tests) |
| Revision robustness fixes (`7cfbe43`) | UI selection payloads sanitized; stale/unresolvable target hint falls back safely; manual line/speaker/motion/coverage overlay captured and reapplied across repeated revisions; undo/redo restore snapshots | Targeted `conv-qa-revise` + `conversation-engine` 35/35; W3 Journey B 16/16 after fix |

## Independent unified acceptance (W3-01)

Run on real `server.mjs` child processes with disposable `DATA_DIR`, real
Playwright Chromium, explicit `provider.kind="mock"` (no paid/network calls),
viewer-only listener enabled for boundary checks. Full final results, journey
pass/fail/partial, screenshots and defects are recorded in
`docs/unification/acceptance-report.md` and `docs/unification/verification-w3.json`
(plus screenshots in `docs/unification/screenshots/`).

Coordinator-fixed defects found during iterative acceptance (all re-tested):

1. **B — drawer revision failed when selected actor hint did not resolve**
   (`7cfbe43`): UI chip arrays were outside strict revision-selection keys, and
   failing hints blocked the deterministic planner. Now sanitized + retry with
   no hint. Re-test: drawer revision completed, opening line changed, shared
   history persisted.
2. **B — manual edits lost after repeated AI revisions** (`7cfbe43`): capture a
   manual network diff overlay (line text/speaker, performance/motion/camera/
   coverage fields, reusable motions, staging/props) in
   `project.decisions.manualOverlay`; reapply only while values still match latest
   network state, respecting targeted animation/visual/replaced scenes. Re-test:
   B 16/16 incl. two revisions, undo to prior revision, undo to Manual edits
   version, redo both.
3. **NAV — missing explicit project showed first unrelated project in picker**
   (`2a8e6f1`): neutral placeholder when no active project.
4. **NAV — forward/reload Library lost `project` context** (`2a8e6f1`): library,
   stage and motion preserve existing query params on selection updates.
5. **NAV — Stage ignored requested scene** (`2a8e6f1`): jumps to requested scene's
   first line and preserves URL context/return.
6. **D — guide link expectation changed after station-deep-link Watch**: Publish
   now opens `/watch.html?stationId=<station>&guide=1` (tuned station + expanded
   guide grid); acceptance check updated to verify that real placement.

## W3-01 final full acceptance result (`scripts/accept-unification.mjs`)

Final full run on the integrated branch (real operator + viewer servers,
disposable DATA_DIR, explicit mock provider, real Playwright Chromium, all 28
screenshots regenerated):

| Area | Result |
| --- | --- |
| REF (reference pages, responsive overflow, focus, keyboard, loading/empty/error states) | **90 pass, 0 fail** |
| A — Home → Create chat → progress → revision → 30 s MP4 → reload | **9 pass, 0 fail** |
| F — two projects, switcher, rail traversal, back/forward, reload, no crossover | **13 pass, 0 fail** |
| NAV — shell/nav/active states, Watch isolation, switcher, deep links, context | **14 pass, 0 fail, 1 info** |
| B — manual edit/motion/coverage + Director drawer + revision/undo/redo/shared history | **16 pass, 0 fail** |
| C — Library search/inspect/apply A/apply B/Asset Forge requests | **9 pass, 0 fail, 1 partial, 1 info** |
| D — Publish timeline/station/override/readback/guide/drift/rotation/conflict | **9 pass, 0 fail, 1 info** |
| E — Network new station/tabs/programming/take now/watch guide/poll/vote/chat | **11 pass, 0 fail** |
| G — 300 s production navigate/reload, cancel/resume, stale 409 | **6 pass, 0 fail** |
| SEC — viewer listener denials, no paid providers/external calls, fresh data | **18 pass, 0 fail** |
| SHOTS — 28 viewport PNGs validated, zero console/network errors | **2 pass, 0 fail** |
| **TOTAL** | **197 pass, 0 fail, 1 partial, 3 info in 443.3 s** |

The single partial is the intentionally vague Asset Forge prop brief ("brass
acceptance trophy") which the Forge honestly rejects with a clear message while
saving the request; a second recognizable prop brief ("chocolate wedding cake
…") completes Forge generation and is covered by a separate check. Full defects,
journey details and screenshot index are in `docs/unification/acceptance-report.md`
and `docs/unification/verification-w3.json`.

The initial full run found two real UI issues that were fixed before the final
pass: Ops table horizontal overflow on narrow screens (`4b554c5`) and Alt+D on
Home with no project leaving focus outside the Director drawer (`4b554c5`).
The final full run above is green with those fixes included.

## Independent visual review

`docs/unification/visual-review.md` (screenshot-only, independent) found **no P0**
and five P1 areas: Create preview overlay collision/mobile priority, project
switcher truncation, Publish confirm-rail formatting/blocked-state signalling,
link/accent inconsistency on legacy seams, and Create 390 secondary-header wrap.
Post-review coordinator polish (verified by smoke at 1366/390/1024/1920 with
worst-case long titles):
- Create overlay badges now use one token-coloured row; disabled primaries use a
  neutral surface; mobile layout places preview before chat; 390 subbar link
  wrapping fixed; rail scroll-snap/overflow hint added.
- Shell project anchor widened across breakpoints (up to 210px desktop, 168px
  at 1366, 138px at 1024, 94px at 390) with zero overflow verified at
  390/640/1024/1366/1920 using a long-title stress check.
Remaining visual-review P1/P2 items (legacy Library/Producer/Stage skins and
duplicate nav/save chrome, Publish rail typography/blocked-state hierarchy,
link colour unification, Create mock-summary concatenation, low-priority polish)
are recorded in `docs/unification/visual-review.md` and
`docs/unification/remaining-work.md` as follow-up rather than claimed complete.

## Final automated regression

`npm test` on the final integrated branch with `TMPDIR=data/tmp`,
`ASSETRIZZ_ROOT=data/real-rigs`, `TV_VERIFY_EXPORT=1`:

- **429 tests, 429 pass, 0 fail, 0 cancelled, 0 skipped** (~21.0 s).
- Includes all 415 baseline tests, 8 context tests, 5 shell/static tests and the
  new stale/array selection regression test; no existing tests were weakened or
  removed.

## Commit-tied summary

- Integration branch `studio/unification-release`; baseline `fcdfeb5`.
- Key integration commits: `454a706` (context/shell/Create), `03d5325` (legacy
  adapters), `eb18d9c` (selection reporting), `6385a07` (viewer),
  `1b38621`/`87bbed7` (design system/reference), `51363c3` (Home), `3859025`
  (Network), `caad45b` (Publish), `d748d2b` (Settings/Universe), `3b39580`
  (Control context), `27a725b` (Watch station/guide deep links), `7cfbe43`
  (revision selection/manual-edit overlay), `2a8e6f1` (deep-link fixes),
  `4b554c5` (Ops/Alt+D), plus final docs/visual-polish commit.
- Real paid-model inference was **not** run; all UI/revision evidence uses the
  explicit deterministic mock writer, with the model adapter verified only
  against a local fake endpoint earlier. Voice synthesis remains disabled.
- **Merge record:** PR #4 merged into `main` at
  `69ba65d3f6bb064d6c7b71c5e727f9fb85fae7b6` (2026-12-22); local `main` synced
  and clean. The independent 24-hour soak on ports 18960/18961 was untouched.
