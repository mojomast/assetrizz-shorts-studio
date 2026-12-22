# Unified Studio acceptance report (W3-01)

Independent black-box browser acceptance for the RizzTV Studio unification
release. Harness: `scripts/accept-unification.mjs`. Raw results:
`docs/unification/verification-w3.json`; full log in gitignored
`cache/unification-acceptance/run-final.log`.

## Environment and command

- Branch `studio/unification-release`; baseline `fcdfeb5`; final full run on
  the integrated commit chain immediately before final docs (see
  `verification.md`).
- Real child `server.mjs` with fresh disposable `DATA_DIR` under `data/tmp`,
  loopback operator port + separate viewer-only port; `TMPDIR=data/tmp`,
  `ASSETRIZZ_ROOT=data/real-rigs`; provider API keys stripped from the server
  child env; all production/chat/revision use the explicit built-in **mock**
  writer (`provider.kind = "mock"`, labelled mock, zero cost/network model
  calls). No paid provider or real inference was used.
- Real Playwright Chromium via `scripts/playwright-module.mjs` and the local
  `data/verify`/`data/browsers` toolchain; external (non-loopback) requests are
  blocked and counted.

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
$env:ASSETRIZZ_ROOT=(Join-Path (Get-Location) 'data\real-rigs')
$env:PLAYWRIGHT_MODULE=(Resolve-Path 'data\verify\node_modules\playwright-core\index.mjs').Path
$env:CHROMIUM_PATH=(Resolve-Path 'data\browsers\chromium_headless_shell-1260\chrome-headless-shell-win64\chrome-headless-shell.exe').Path
node scripts/accept-unification.mjs
```

Final full run: **197 pass, 0 fail, 1 partial, 3 info in 443.3 s**.

| Area | Result | Coverage |
| --- | --- | --- |
| REF | **90 pass, 0 fail** | New/reference pages load with shell/nav, ARIA current, keyboard focus/tab behaviour, help/shortcut dialogs, loading/empty/error/retry states (Home/Network/Publish/Library), horizontal overflow at 1366/1024/1920/390, Alt+2/Alt+D/Alt+P/? shortcuts |
| A | **9 pass, 0 fail** | Home → Create with Director → explicit demo writer → 30 s prompt → visible progress → preview/storyboard/cast → chat revision → Render MP4 (30 s H.264 1280×720@12 + AAC, verified media/ffprobe) → reload persistence; 0 console/network errors |
| F | **13 pass, 0 fail** | Two Director projects; shell project menu; switch A/B; all workspace rail tools retain `project`/`episodeId` and return to Create with correct project; browser Back/Forward/Reload; no data loss/crossover |
| NAV | **14 pass, 0 fail, 1 info** | One shell across primary nav; active aria-current; Watch has no shell/admin links; project/episode switcher; Library forward/reload keeps project context; explicit missing project shows neutral placeholder + not-found (no unrelated project); Stage deep link selects requested episode + scene (`sceneId=s2` visible in editor), context/return preserved |
| B | **16 pass, 0 fail** | Producer manual dialogue/speaker save; Motion generate Shrug/apply/save; Coverage strategy/save; Director drawer on Producer shows shared history + selected actor; drawer "Make the opening line funnier" (stale/mismatched actor hint tolerated) completes; manual line/speaker/motion/coverage survive; repeated Create chat revision preserves them; Undo restores previous revision then Manual edits version; Redo reapplies; non-destructive drawer question shares history back in Create |
| C | **9 pass, 0 fail, 1 partial, 1 info** | Library from Create keeps episode/project + shell title; search "wave"; inspect motion; apply to episode A (network saved); switch to project B via project switcher; apply different library motion to B; episode A unchanged by B; Asset Forge: vague "brass acceptance trophy" request is saved but honestly rejected with HTTP 400 + clear unavailable notice (**partial**, expected Forge vocabulary limit); recognized "chocolate wedding cake …" request succeeds through Forge (`9 pass` includes this) |
| D | **9 pass, 0 fail, 1 info** | Six-step Publish page from Create; station ch2 "Signal News"; one-time override date/time in station zone → atomic `station.save`, readback checks/next airings; "Open program guide at this placement" → `/watch.html?stationId=ch2&guide=1` tuned to Signal News with guide grid open; "View channel in Watch" tuned; editing draft title after publish leaves ch2 override intact and Publish shows source differs/live title honesty; rename + playlist/rotation publish to ch4 verified; overlapping override blocks publish until explicit confirmation then replaces; 0 errors |
| E | **11 pass, 0 fail** | Network Stations → New station created via UI (unique number/name/logo/accent/enabled) and API readback; all 7 areas via click + keyboard Arrow/Home/End/Enter; Programming station summary/inventory/airings; Live Control Take now with confirmation + authoritative on-air readback; Overview Refresh shows new station and revision; Watch stationId deep link tuned + guide grid `G`; audience poll opened, vote cast via viewer UI (API totals verified), moderated chat submitted via viewer UI (pending in API); operator Watch has no shell/admin links |
| G | **6 pass, 0 fail** | 300 s mock production started through UI, navigated Home→Network→Create, Home Continue card showed active production/stage progress, completed; reload persistence (8 scenes/4 cast); cancel via Stop then Resume completes; stale-revision 409 in Producer keeps draft/does not overwrite + direct API 409 |
| SEC | **18 pass, 0 fail** | Viewer listener serves `/` and `/watch.html`; denies shell CSS/JS, Home/Network/Control/Create (404), creative/tv-commands/library/audience-control APIs (403), filtered `/api/tv`; operator pages work; viewer browser has no shell/RizzShell/admin links/admin vocabulary/errors; all projects mock; zero external requests; fresh data status no model configured |
| SHOTS | **2 pass, 0 fail** | 28 populated PNGs validated at expected dimensions; zero console/network errors during capture |

## Defects found during acceptance and resolution

| Severity | Defect | Resolution / status |
| --- | --- | --- |
| P1 | B: Director drawer revision failed ("operations[0].op undefined") when UI selection chip arrays / mismatched actor hint were sent | Fixed in engine (`7cfbe43`): sanitize UI selection to planner contract, retry without target hint if it cannot resolve; added regression test. Re-run: drawer revision completes, opening line changes |
| P1 | B: manual network edits (line/speaker, generated motion/clips, coverage, staging) lost after repeated AI tone revisions | Fixed (`7cfbe43`): persistent `manualOverlay` captures actual manual diffs, reapplies only while values still match latest network and respects targeted animation/visual/replaced scenes; undo/redo versions work. Re-run B 16/16 |
| P1 | NAV: explicit missing `?project=` showed first unrelated project in Create picker | Fixed (`2a8e6f1`): neutral "Select a project…" placeholder + "No episode yet"; no unrelated content |
| P1 | NAV: Library forward/reload lost `project` context (raw `?episodeId=` rewrite) | Fixed (`2a8e6f1`): Library/Stage/Motion preserve all existing query params; context/back/forward/reload pass |
| P1 | NAV: Stage deep link `sceneId` not applied to editor | Fixed (`2a8e6f1`): jumps to requested scene's first line, preserves query/return; shell scene selection matches |
| P1 | REF: Ops page table overflowed at 1024/390 | Fixed (`4b554c5`): contained scrollable table content, body overflow hidden; verified 1024/390 document width exact |
| P1 | REF: Alt+D on Home with no project left focus on body and drawer composer disabled | Fixed (`4b554c5`): focus moves to primary empty-state action/close after project resolution; verified active element inside drawer |
| P2 | D: guide link originally expected Control room when product now opens tuned Watch guide | Harness updated to verify `/watch.html?stationId=ch2&guide=1`, tuned station text and open guide grid; behavior stronger and passes |
| P2 | SEC: harness read `provider.kind` from list summaries (absent); Forge console error from unsupported brief | Harness now reads project details (all mock) and treats the vague-brief 400 as expected partial while testing a recognized Forge brief separately |
| P2 | SHOTS: first harness run aborted navigating home | Harness fixture/route handling fixed; final SHOTS captures 28 PNGs with zero errors |
| P2 (open) | Visual review P1/P2 items: legacy Library/Producer/Stage skin & duplicate header/save chrome, Publish confirm rail typography/blocked-state hierarchy, link colour consistency, Create mock chat summary concatenation, misc polish | Create overlay/mobile priority and shell project-anchor width were fixed after review; remaining items recorded in `visual-review.md` and `remaining-work.md` |

## Screenshots (`docs/unification/screenshots/`)

28 populated viewport PNGs (~6.4 MB):

- Home: `home-1366.png`, `home-1024.png`, `home-390.png`, `home-1920.png`, `home-2560.png`
- Create: `create-setup-mock-1366.png`, `create-populated-1366.png`, `create-populated-390.png`, `create-populated-1920.png`, `create-populated-2560.png`, `create-export-done-1366.png`
- Network: `network-overview-1366.png`, `network-overview-390.png`, `network-overview-1920.png`, `network-overview-2560.png`
- Publish: `publish-populated-1366.png`, `publish-populated-390.png`, `publish-ready-override-1366.png`, `publish-result-readback-1366.png`
- Other: `settings-1366.png`, `universe-1366.png`, `library-1366.png`, `library-motion-inspector-1366.png`, `producer-editor-1366.png`, `stage-1366.png`, `watch-1366.png`, `watch-390.png`, `component-reference-1366.png`

Post-review visual polish regenerated the four `create-populated-*` captures and
widened shell project anchors; the independent screenshot review is in
`docs/unification/visual-review.md` (no P0; P1/P2 follow-ups recorded).

## Honest limitations

- All UI journeys used the deterministic mock writer. Real configured-provider
  inference was not run (paid/network model calls were deliberately not made);
  the provider adapter path was previously verified only against a local fake
  endpoint (`docs/conversation-model-e2e.md`).
- Visual review is screenshot-only, sampled states/viewports and not
  screen-reader/interaction testing; legacy advanced editors keep their own
  skins under the shared shell.
- Series and episode description lack network schema fields; Publish/Universe
  explain this honestly. Scheduling targets live episode ids (no immutable
  publish pin).
- Asset Forge intentionally rejects unrecognized prop briefs; the request is
  still saved for review. Recognized recipes/candidates generate normally.
- One partial (vague Forge brief) and 3 informational checks are intentional;
  no functional failure remains in the final run.
