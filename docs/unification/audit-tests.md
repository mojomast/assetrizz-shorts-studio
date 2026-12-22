# Test, acceptance, browser infrastructure and visual baseline audit (W0-04 / W0-05)

Branch `studio/unification-release`, base `fcdfeb5`. Audit and captures done **2026-12-22 12:14–12:26 local**.
Owned outputs: this file and `docs/unification/baseline/*.png` only. No production source, tests or
evidence images were modified; nothing was committed.

**Provenance caveat.** The screenshots were captured 12:18:32–12:19:46 local while the working tree was
clean at `fcdfeb5`. While this audit was being written, another workstream committed `454a706`
(12:23:44, unified shell/context + Create integration, `tests/unification-context.test.mjs`) and later
working-tree edits appeared in `public/` and `docs/unification/`. Those post-date the PNGs: the
baseline is **pre-unification `fcdfeb5`**, and this inventory describes the 70 test files present at that
base. Re-run the capture after integration if a post-unification baseline is wanted.

---

## 1. How to launch a disposable server and browser quickly

Observed good pattern: a fresh `DATA_DIR` under the gitignored `data/tmp`, loopback only, no provider
calls, explicit mock for Create, and the server killed + data removed afterwards. Ports **18960/18961**
are the running 24-hour soak (`server.mjs` PID 77972 / `soak.mjs` PID 78392) — never use, restart or
delete their data.

```powershell
# from the repository root
$root = (Get-Location).Path
$data = Join-Path $root 'data\tmp\unification-baseline'
$env:TMPDIR         = (Resolve-Path 'data\tmp').Path
$env:ASSETRIZZ_ROOT = Join-Path $root 'data\real-rigs'      # local rig snapshot (selection.json + assets)
$env:DATA_DIR       = $data
$env:PORT           = '18830'        # editor + all studio pages
$env:VIEWER_PORT    = '18831'        # optional: viewer-only port ('/' = watch.html)
$env:HOSTS          = '127.0.0.1'
$env:TV_AGENT_PORT  = ''             # no agent port/token
$env:ASSETRIZZ_SHA  = ''
node server.mjs                     # prints: assetrizz-shorts listening on 127.0.0.1:18830
```

Playwright is **not** a package dependency. The repo only ships a 12-line resolver
`scripts/playwright-module.mjs` (`loadPlaywright()` turns `PLAYWRIGHT_MODULE` into a file URL), and the
binaries live in gitignored directories:

```powershell
$env:PLAYWRIGHT_MODULE = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify\node_modules\playwright-core\index.mjs'
$env:CHROMIUM_PATH     = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\browsers\chromium_headless_shell-1260\chrome-headless-shell-win64\chrome-headless-shell.exe'

@'
import { loadPlaywright } from './scripts/playwright-module.mjs';
const { chromium } = await loadPlaywright();
const base = 'http://127.0.0.1:18830';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
const errors = [], failed = [], external = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('response', r => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
await page.route('**/*', route => {                 // hermetic: only the local origin, no paid calls
  const u = new URL(route.request().url());
  if (u.origin === base || ['data:', 'blob:'].includes(u.protocol)) return route.continue();
  external.push(u.href); return route.abort();
});
await page.goto(base + '/produce.html', { waitUntil: 'load' });
await page.waitForFunction(() => /Saved/.test(document.getElementById('status')?.textContent || ''));
await page.screenshot({ path: 'cache/check/produce.png' });
console.log({ errors, failed, external });
await browser.close();
'@ | Set-Content cache\check.mjs   # run: node cache\check.mjs
```

What a fresh data directory already contains (no seeding work needed):

- `/api/tv` lazily seeds on first access: **35 episodes, 10 stations**, revision 0; the Creative Library
  starts at **159 versions / 0 requests**. Producers, Stage, Motion, Timeline, Library, Director,
  Control and Watch are all populated immediately.
- Studio `/` already has two projects seeded from `public/demos` (`demo_coffee` "The Last Pastry" 16:9,
  `demo_lantern` "Night Shift Lantern" 9:16). A first-run modal covers the workspace until dismissed.
- `/create.html` has **no projects and no model** on a fresh directory. Clicking
  `#bannerMockBtn` ("Try with built-in demo writer (no AI model)") and sending one prompt produced
  "Robot Vector" in **2.6 s** with `provider.kind="mock"`, labelled mock everywhere, zero paid calls.
- Browsers/pages reach `127.0.0.1:<PORT>`; `watch.html` is served on both ports (on `VIEWER_PORT`,
  `/` is the viewer). `/api/health` reports 1,932 local characters / 580 accessories / 359 clothing.

---

## 2. Test inventory

### 2.1 `node:test` unit/integration suite (`tests/`)

Runner: `npm test` → `node --test tests/*.test.mjs` (only automated gate in `package.json`; no CI
workflow files exist in the repo). **70 `*.test.mjs` files** at `fcdfeb5`, plus one helper
`tests/fixtures/rig.mjs` (draws a tiny PNG rig library with `@napi-rs/canvas`). Regex count of
`test()`/`it()` call sites: **≈411** (includes table/conditional calls; not executed in this audit —
`docs/definition-of-done.md` reports 336 passing on the combined Wave 2 branch).

| Area | Files (cases ≈) | What is covered |
| --- | --- | --- |
| Studio editor, schema, collaboration | 6 (~26): `reducer`(5), `visual-edit`(4), `stage-context`(3), `templates`(2), `shorts-usability`(5), `collab`(7) | op reducer, visual edit ops, stage context/summary, templates, timeline UX, rooms/revisions/capabilities, prompt-visible Stage actions |
| TV network, programming, playout & operations | 19 (~99): `network`(2), `network-api`(1), `schedule`(3), `programming`(5), `season`(6), `convergence`(4), `branching`(17), `audience`(3), `hls`(5), `ops-reliability`(12), `factory`(5), `autopilot`(5), `autopilot-pins`(1), `editorial`(3), `universe`(12), `showrunner`(6), `presets`(5), `sets`(2), `dizzy`(2) | network transaction/ops, weekly schedule & DST, season/autopilot/factory, HLS/ops recovery, audience voting, branching, universe canon, showrunner, presets/sets, Dizzy network serialization |
| Render, camera, rigs, stage & animation | 17 (~72): `render`(6), `perf-render`(3), `stage-render`(4), `animation-quality`(6), `rig-runtime`(3), `rig-media`(1), `visemes`(5), `wardrobe`(4), `camera`(4), `camera-director`(3), `coverage`(6), `choreography`(7), `acting`(3), `motions`(4), `graphics`(3), `cues`(4), `tv-timeline`(6) | MP4 pipeline, frame rendering, rig runtime/media, animation metrics, visemes, wardrobe, camera planning, coverage, choreography, acting presets, motions, graphics/cues, timeline model |
| Audio & procedural sound | 3 (~21): `audio`(6), `sound-design`(4), `sound-integration`(11) | voice-off audio, cue recipes/mix, render mux, `/api/sound` |
| Creative library & Asset Forge | 7 (~42): `library`(4), `library-expansion`(4), `starter`(4), `asset-forge`(14), `apply-item`(6), `expansion-foundation`(4), `vector-art`(6) | SQLite library, records/packs, starter inventory, forge generators, apply-to-episode, vector recipes/art |
| Conversational Director / Create | 10 (~106): `conversation-engine`(5), `conversation-llm`(16), `conv-writing`(14), `conv-scene`(8), `conv-cast-art`(6), `conv-qa-revise`(30), `providers`(6), `creative-api`(1), `director`(16), `tag-filter`(4) | engine/store, LLM adapter (mock/stub), writing/QA/revise, scene/cast/sound, providers, creative HTTP API, guided Director modes/intents, streaming tag filter |
| HTTP/API boundary (subprocess servers) | 3 (~5): `api-masking`(1), `forge-http`(1), `plugin-registry`(3) | secret masking, real server forge route, plugin registry |
| Content packs, flagships, bridge, art direction | 5 (~40): `flagships`(12), `flagships-wave2`(8), `moose-crossing`(7), `art-direction`(4), `bridge`(9) | flagship packs/wave 2, Moose Crossing pack, art-direction guards, conversion bridge |

Environment-sensitive tests: **11 files** read `ASSETRIZZ_ROOT` (real-rig snapshot), **10** read
`TMPDIR`, **11** spawn a child `server.mjs` (`api-masking`, `autopilot-pins`, `branching`,
`conversation-engine`, `creative-api`, `director`, `forge-http`, `network-api`, `ops-reliability`,
`render`, `sound-integration`); ffmpeg/canvas-dependent tests rely on `PATH` (20 references),
`TV_VERIFY_EXPORT`, and optional `@napi-rs/canvas`. No Playwright is used in the `node:test` suite —
all browser coverage lives in `scripts/`.

### 2.2 Browser / acceptance scripts (`scripts/accept-*.mjs`, 13 files)

All are standalone `node scripts/accept-*.mjs` programs that print check results and fail (assertion
or non-zero exit) on error. None is wired into `npm test`. "PW" = launches Chromium through
`loadPlaywright()`.

| Script | Lines | Server / browser | Coverage | Writes |
| --- | ---: | --- | --- | --- |
| `accept-ui.mjs` | 147 | real `server.mjs` (clean env, temp DATA_DIR, free editor+viewer ports) + PW | Producer recipe→edit→save→reload→play preview; viewer Watch tune/next/prev, guide advance, program dialog; 9 Control tabs; 1920×1080 & 390×844 overflow sweep | **overwrites tracked `docs/producer.jpg`, `docs/viewer.jpg`** |
| `accept-ux-fixes.mjs` | 522 | real server + PW | Broad UX regression at 390/1024/1366: Studio demo rooms, image loads, overflowers/small/unnamed audits; timeline fit/zoom; Producer links/acting presets; Control 15 tabs + keyboard; Watch guide/search/dialog/now/sound; Library search/show-more/inspector; Stage smoke | `cache/ux-fixes/` (26 PNGs + `accept-results.json`) |
| `accept-studio.mjs` | 606 | real server + PW | Studio: welcome/dialog semantics, create/rename project, 3 characters/beats/acting, camera move/easing, reload/deep link/share URL, project switcher, conflict rebase, tabs/focus ring, keyboard canvas selection, prompt/settings modals, layout at 1366/1024/390 | `cache/studio-ux/` screenshots |
| `accept-rigs.mjs` | 161 | real server + PW | Rig/casting UI with local snapshot: cast, wardrobe, motion preview, save | **overwrites tracked `docs/screenshots/casting.jpg`, `motion.jpg`** |
| `accept-stage.mjs` | 188 | real server + PW, local rigs | Stage 6-actor rehearsal round trip; Library capture/publish/apply; Dizzy channel 92 live viewer + guide; checks actual `body.webp` canvas draws | **overwrites tracked `docs/screenshots/stage.jpg`, `library.jpg`** |
| `accept-timeline.mjs` | 76 | real server + PW | Timeline opening sequence, graphic title/detail, cue add, schedule shortcut | none |
| `accept-director.mjs` | 362 | real server + PW | Guided Director: Producer edit/save, all six modes by click+keyboard, Teach-me + coach overlay, lock protection, Preview→Apply→Undo camera/acting, Suggest, restaurant copy + undo, Control overlay; 1366×768 & 1024×768 | `cache/experience/` |
| `accept-create-ui.mjs` | 937 | **in-process stub HTTP server** (mocks `/api/creative/*`, `/api/settings`, `/api/models`, `/api/tv`; serves real static UI) + PW | Create workspace UI: setup modal, mock selection, live progress, preview/storyboard/cast, revision/versions, undo/redo, manual-edit sync, export, reload, overflow | `cache/create-ui/` (`report.json`, PNGs) |
| `accept-conversational.mjs` | 1127 | real server + PW (black box) | 5-minute sci-fi comedy + 3-minute mystery with explicit `provider.kind:"mock"` through real `/api/creative/*` and real `/create.html`; long-run UI flow (send, revision, undo/redo, manual edit, export, reload, overflow, console/network errors) | `cache/conversation-acceptance/` |
| `accept-conversation-model.mjs` | 1031 | real server, no PW | E2E for the Director **model** path with a canned local OpenAI-compatible mock server (no secrets/paid calls) | **overwrites `docs/evidence/conversation-model-e2e/evidence.json`** |
| `accept-animation.mjs` | 650 | no server, no PW | Rig performance visual+numeric harness: contact sheets from `data/real-rigs`, pixel/motion metrics, IK/grounding/gaze/contact checks (`--mode both --out`) | **writes `docs/evidence/animation/`** |
| `accept-hls.mjs` | 70 | real server child, no PW | Local HLS restart/supervisor resume (needs FFmpeg + canvas) | none |
| `accept-flagships-install.mjs` | 45 | real server child, no PW | Installs flagship pack on fresh channel 82 | none |

### 2.3 Review, verification, soak and other scripts (`scripts/*.mjs`, 39 total incl. the 13 accept)

| Script | Kind | Purpose / outputs |
| --- | --- | --- |
| `review.mjs` | frame renderer (`@napi-rs/canvas`), no browser | Draws 480×270 midpoint frames for every line of seeded recipes or `--input` JSON; writes contact sheets + `report.json` (`--out`, default `cache/review`, `--strict`); flags `pace/repeat/camera/hold/reaction/blank/caption`. See §3.5. |
| `review-conversational.mjs` | real server (mock provider), no PW | Black-box story/visual review: 300 s sci-fi comedy + 180 s mystery through `/api/creative/*`; frames across scenes; writes report + evidence | **writes `docs/evidence/conversation-quality/`** and `cache/conversation-quality/repro` |
| `gallery.mjs` | real server + PW | Captures README guide/camera/graphics/timeline views at 1280 wide | **overwrites tracked `docs/screenshots/*.jpg`** (guide, camera, graphics, timeline) |
| `verify-sound-browser.mjs` | real server + PW | Real-browser sound cue gating + UI controls | temp only |
| `soak.mjs`, `soak-long.mjs` | PW against an already-running URL | 1-hour / long checkpointed playout soak (draw cadence, errors, fallback loop oracle) | caller-chosen log |
| `ops-experiments.mjs` | real servers + PW | Disruptive recovery experiments (HLS restart, encoder kill, interrupted render, station switch, AI unavailable, retention) | temp |
| `bench-library.mjs`, `bench-stage.mjs`, `library-inventory.mjs`, `perf-parity.mjs`, `measure-static-holds.mjs`, `expand-library.mjs`, `snapshot-rigs.mjs` | pure Node / canvas | Benchmarks, inventory accounting, pixel parity, static-hold measurement, pack install, rig snapshot | cache/data dirs |
| `demo-flagship-interactive.mjs`, `demo-reuse.mjs`, `reuse-second-agent.mjs`, `moose-crossing.mjs`, `produce-dizzy.mjs`, `produce-flagships.mjs`, `render-flagships-parallel.mjs`, `render-sound-demo.mjs`, `render.mjs`, `verify-flagships.mjs` | production CLIs / demos | Flagship & Dizzy production, reuse demo, MP4 render/verify, Moose Crossing pack CLI | `data/`, `cache/` |

### 2.4 Playwright patterns and helpers (what exists, what doesn't)

- **One shared helper only:** `scripts/playwright-module.mjs` exports `playwrightUrl()` / `loadPlaywright()`.
  14 scripts import Playwright (`accept-conversational`, `accept-create-ui`, `accept-director`,
  `accept-rigs`, `accept-stage`, `accept-studio`, `accept-timeline`, `accept-ui`, `accept-ux-fixes`,
  `gallery`, `ops-experiments`, `soak`, `soak-long`, `verify-sound-browser`); everything else is
  in-file boilerplate repeated in most of them:
  1. `port()` = `createServer().listen(0, '127.0.0.1')` → read port → close (two free ports for editor+viewer).
  2. `mkdtemp(join(tmpdir(), 'name-'))` for `DATA_DIR`, `spawn(process.execPath, ['server.mjs'], { env: { DATA_DIR, PORT, VIEWER_PORT, HOSTS: host, TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' }, stdio: ['ignore','pipe','inherit'] })`.
  3. Wait for `server.stdout` to contain `listening on 127.0.0.1:<PORT>` (polling `delay(50)` up to ~10 s).
  4. `chromium.launch({ executablePath: process.env.CHROMIUM_PATH })`; `newPage({ viewport, serviceWorkers: 'block', acceptDownloads: false })`; `setDefaultTimeout(20000–30000)`.
  5. `page.route('**/*', …)` allow only the local origin + `data:`/`blob:` (some also allow only GETs plus `/api/tv` POST), record and abort everything else; collect `pageerror`, console `error`, and responses ≥ 400 into an `issues` array; assert it is empty at the end.
  6. `finally { server.kill(); await stopped; await rm(DATA_DIR, { recursive: true, force: true }); await browser.close(); }`.
- `accept-create-ui.mjs` is the one stub-server harness (no real `server.mjs`), useful for fast Create UI iteration.
- `accept-ux-fixes.mjs` contains the most reusable in-page **audit** function: visible unlabeled controls, unnamed clickables, missing `alt`, overflowers beyond `innerWidth`, targets `<24 px`, document `scrollWidth - innerWidth`, broken images — with `checkAudit(label, …)` assertions. It is cut-pasted into no shared module.
- There is **no** shared page-object layer, no screenshot helper/visual diff, no fixture seeding helper for browser tests (each drives the UI or calls `/api/tv`), no `--headed`/`--update` flags except `accept-hls`/`accept-animation` options, no single `npm run accept` aggregator, and no CI.

---

## 3. Docs relevant to visual review / UX

| Doc | Role and current caveats |
| --- | --- |
| `docs/visual-review.md` | Producer/viewer/Control browser acceptance narrative + `docs/producer.jpg`, `docs/viewer.jpg`. Says the "15-panel pass is still outstanding", which `docs/ux-fixes.md` later supersedes (accept-ui passed with 15 tabs). |
| `docs/qa.md` | How to run `scripts/review.mjs`; contact-sheet output, findings table (`pace`, `repeat`, `camera`, `hold`, `reaction`, `blank`, `caption`), exit codes. Frame-only, midpoint-only; does not test browser UI. |
| `docs/qa-wave2-review.md` | Independent QA baseline at `77f842b`: prioritized P0–P2 defects (Studio 404s, static holds, timeline overflow, Producer/Control/Watch gaps) + resolution status. Historical baseline; defects listed are fixed at base. |
| `docs/ux-fixes.md` | Before/after evidence table at 390/1024/1366 for Studio, Timeline, Producer, Control, Watch, Library, Stage; env/commands; links `accept-ux-fixes.mjs`. The best current reference for cross-page UX assertions. |
| `docs/stage-acceptance.md` | Stage/Library/viewer acceptance (1500×990, actual rig draws) + `docs/screenshots/stage.jpg`, `library.jpg`. |
| `docs/library-ui.md` | Library capture/version/apply/deprecate/pack UX contract and browser handoff checklist. |
| `docs/timeline.md` | Timeline controls (zoom/Fit, tracks, ripple, markers, save/recover). |
| `docs/conversation-workspace.md` | Create workspace layout map (header, banner, 3 columns, side panel) and mode UX; `/create.html` API contract. |
| `docs/director.md` | Six guided Director modes, intents, reversible proposal contract, `/api/director/*`. |
| `docs/definition-of-done.md` | 33-criterion live checklist (last updated at `77f842b`) mapping criteria to acceptance evidence and remaining gaps. |
| `docs/flagship-review.md` | Picture-only review of Dizzy Clam storyboards (cup/shadow/staging/sign contradictions) — example of manual frame review. |
| `docs/screenshots/*.jpg`, `docs/producer.jpg`, `docs/viewer.jpg`, `docs/evidence/*` | Tracked evidence images, several overwritten by the scripts flagged in §2.2. |

---

## 4. Baseline captures (fresh, isolated, disposable)

### 4.1 Method

- Server: `node server.mjs` with env in §1 (`DATA_DIR` = `data\tmp\unification-baseline`, `PORT=18830`,
  `VIEWER_PORT=18831`, `HOSTS=127.0.0.1`), started 12:15 local from clean `fcdfeb5`; logs written outside
  the repo. No `.env` exists in the repo; env/keys were not passed intentionally. Stopped by PID after
  capture; `data\tmp\unification-baseline` deleted; ports 18830/18831 confirmed free. Soak ports
  18960/18961 were only observed (still listening, PID 77972) and never touched.
- Browser: `playwright-core` from `data\verify`, Chromium headless shell from `data\browsers`, fresh
  `browser.newContext({ viewport, serviceWorkers: 'block' })` per page. A route guard allowed only
  `http://127.0.0.1:18830`, `data:` and `blob:` and blocked `/api/chat`, non-status `/api/voice*`.
  **Blocked external requests: 0; console/page errors: 0; HTTP ≥ 400: 0** on all 16 captures.
- Waits: `load` + page-specific settle (`#status` "Saved"/"Ready"/not "Loading", loaded images,
  visible canvas), 2.3–4.2 s after settle for canvases/rigs/thumbnails. Viewport screenshots
  (`fullPage: false`), mouse moved to (0,0), scroll reset to top. No post-processing; every PNG is
  exactly its viewport size.
- Capture order matters because of shared state: `/` captures first; then Create (explicit mock);
  then the other eight pages. Create's mock run had real side effects (see §4.3).
- Helper script and raw diagnostics existed only in the OS temp dir (not in the repo) because of the
  owned-files boundary; the reproducible recipe is §1 + the states in §4.2.

### 4.2 Screenshot index (`docs/unification/baseline/`)

| File | Route | Viewport | State captured |
| --- | --- | --- | --- |
| `home-welcome-1366.png` | `/` | 1366×768 | First-run welcome dialog over dimmed demo workspace (extra) |
| `home-1366.png` | `/` | 1366×768 | Studio workspace after "Explore a demo" (demo_coffee, "The Last Pastry") |
| `home-1024.png` | `/` | 1024×768 | Same project, 1024 layout (side panes collapsed) |
| `home-390.png` | `/` | 390×844 | Same project, phone layout |
| `create-empty-1366.png` | `/create.html` | 1366×768 | Fresh install: no projects, no model configured (extra) |
| `create-1366.png` | `/create.html` | 1366×768 | Mock project "Robot Vector · Completed" produced through the UI (44 s, 4 scenes) |
| `create-1024.png` | `/create.html` | 1024×768 | Same page resized to 1024 |
| `create-390.png` | `/create.html` | 390×844 | Same page resized to 390 |
| `produce-1366.png` | `/produce.html` | 1366×768 | Default seeded episode "After the last ferry" (pier-guest), station 01 Harbor One, Saved |
| `stage-1366.png` | `/stage.html` | 1366×768 | Default "The night the pier rang" (pier-launch), Signal News, legacy preview notice |
| `motion-1366.png` | `/motion.html` | 1366×768 | Default pier-launch, "Wave" starter motion |
| `timeline-1366.png` | `/timeline.html` | 1366×768 | Default pier-launch, Signal News, line 1 of 4, Fit zoom |
| `library-1366.png` | `/library.html` | 1366×768 | Default episode pier-launch; 163 versions / 4 requests (post-mock state, see §4.3) |
| `director-1366.png` | `/director.html` | 1366×768 | Default "After the last ferry · pier-guest", Teach-me mode active |
| `control-1366.png` | `/control.html` | 1366×768 | Playout & export tab, Harbor One / "The night the pier rang", revision 1 · 36 programs, one finished render |
| `watch-1366.png` | `/watch.html` | 1366×768 | Live viewer on Harbor One with channel guide; schedule clock 12:19:45 PM (time-dependent) |

Total 16 PNGs (13 required route/viewport combinations + 3 extra state captures: home welcome,
create empty).

### 4.3 Data state and side effects observed

- Before Create: `/api/tv` revision 0, **35 episodes, 10 stations**; library **159 versions / 0
  requests**.
- Create flow (`#bannerMockBtn` → prompt "Make a 45-second cartoon about a nervous robot who learns
  to dance at a wedding." → `#sendBtn`): completed in **2576 ms**, status `Completed`, 4 storyboard
  cards, preview render `done`; project `cp-mxyyx3mn66e11b05`, episode `ce-mxyyx3mn66e11b05`,
  `provider.kind = mock`, banner "Demo writer (mock) is active … No AI model is being called."
- The mock run's "Resolve resources" stage auto-forged and auto-published **4 banquet scenes** into
  the library (`forge-scene-*`, requestedBy `conversational-director`, policy `autoPublish`) and
  added its episode + preview render to the network → **library 159→163 versions, requests 0→4;
  network 35→36 episodes, revision 0→1**. `library-1366.png`, `control-1366.png`, `watch-1366.png`
  therefore show the post-mock state (e.g. Control lists "Robot Vector · done Download MP4", Library
  shows the four banquet cards first). `/` captures predate this.

---

## 5. Findings

### 5.1 Automated diagnostics (per capture)

| Capture | Doc height (vs 768/844) | Doc h-overflow | Visible images broken | Unnamed clickables | Targets <24 px | Console/page errors | Failed/blocked requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `home-welcome-1366` | 768 | 0 | 0/80 | 0 | 0 | 0 | 0/0 |
| `home-1366` | 768 | 0 | 0/80 | 0 | 0 | 0 | 0/0 |
| `home-1024` | 768 | 0 | 0/80 | 0 | 0 | 0 | 0/0 |
| `home-390` | 844 | 0 | 0/80 | 0 | 0 | 0 | 0/0 |
| `create-empty-1366` | 768 | 0 | 0 visible (1 hidden placeholder) | 3 | 4 | 0 | 0/0 |
| `create-1366` | **1441** | 0 | 0 visible (1 hidden placeholder) | 3 | 4 | 0 | 0/0 |
| `create-1024` | **2909** | 0 | 0 visible | 3 | 4 | 0 | 0/0 |
| `create-390` | **4889** | 0 | 0 visible | 3 | 2 | 0 | 0/0 |
| `produce-1366` | **1661** | 0 | 0 | 0 | 0 | 0 | 0/0 |
| `stage-1366` | **1141** | 0 | 0 | 0 | 0 | 0 | 0/0 |
| `motion-1366` | **867** | 0 | 0 | 0 | 8 | 0 | 0/0 |
| `timeline-1366` | **910** | 0 | 0 | 0 | 0 | 0 | 0/0 |
| `library-1366` | **2029** | 0 | 0 (`<canvas>` cards) | 0 | 0 | 0 | 0/0 |
| `director-1366` | **1688** | 0 | 0 | 0 | 1 | 0 | 0/0 |
| `control-1366` | **789** | 0 | 0 | 0 | 0 | 0 | 0/0 |
| `watch-1366` | **1063** | 0 | 0 | 0 | 0 | 0 | 0/0 |

Notes: the "broken image" in Create is the hidden `img#frameFallback` (empty `src`, `hidden`), not
visible broken art — an audit false positive to filter. Create's unnamed controls are two empty-text
`<summary>` elements and `a#advEpisodeLink` (only an "↗" glyph, 16 px high); its 22 px-high summaries
are "Activity feed · 54 events" and "Advanced". Motion's 8 small targets are 20×20 transport/key
buttons; Director's is a 316×19 `<summary>`. At 390 Create's storyboard cards extend to x≈644 inside
`.storyboard { overflow-x: auto }` (client 340 / scroll 623) — contained intentional scroller, not
document overflow. All pages pass document-level horizontal containment at their captured widths,
no missing `alt`, no unlabeled form controls.

### 5.2 Cross-cutting navigation and information-architecture inconsistencies

Every page is its own app shell; there is no shared header, no active-page indicator visible on most
pages, and no single way back to Studio. Link sets observed at 1366×768 (visible header/nav links):

| Route | Visible nav links (text → destination) | Missing common destinations |
| --- | --- | --- |
| `/` Studio | `TV Studio ↗` → `/produce.html`; `Create with Director` → `/create.html` | Stage, Motion, Timeline, Library, Director, Control, Watch |
| `/create.html` | Subbar only: `Studio` → `/`; `Producer` → `/produce.html`; `Watch` → `/watch.html` (plus body link "Open in advanced editor ↗" → `/produce.html`) | Stage, Motion, Timeline, Library, Director, Control |
| `/produce.html` | `Create with Director`, `Studio`, `Stage`, `Library`, `Timeline`, `Schedule`, `Director`, `Watch`, `Control room`, `Render MP4`, `Sound & audio` (11; the last four all point to `control.html` variants) | Motion only via toolbar "Motion editor"; Control appears 4× under different names |
| `/stage.html` | `Control`, `Director`, `Interactions`, `Coverage`, `Library ↗`, `Schedule` (6, relative hrefs) | Producer, Timeline, Studio, Motion, Watch, Create |
| `/motion.html` | `TV Producer`, `Stage`, `Library`, `Studio`, `Watch` (5) | Director, Timeline, Control, Create |
| `/timeline.html` | `‹ Control room`, `Stage`, `Library`, `Director`, `Schedule` (5) | Producer, Studio, Motion, Watch, Create |
| `/library.html` | `Control`, `Director`, `Stage`, `Motion` (4) | Producer, Studio, Timeline, Watch, Create |
| `/director.html` | `Producer`, `Stage`, `Timeline`, `Coverage`, `Library`, `Control room`, `Watch` (7) | Studio, Motion, Create |
| `/control.html` | Header: `Production` → `/produce.html`, `Create with Director`, `Director`, `Watch`, `XMLTV`; plus 15 in-page tabs (`#output`…`#bridge`) | Studio, Stage, Motion, Timeline, Library |
| `/watch.html` | **none** (viewer has no link back to any studio surface) | everything |

- **Naming drift for the same destinations:** `/produce.html` is "TV Studio ↗" on `/`, "Producer" on
  Create/Director, "TV Producer" in Motion, "Production" in Control, "Studio" nowhere consistently;
  `/` is "Studio" in Create/Motion but absent elsewhere. Page titles mix suffixes:
  `· AssetRizz Studio`, `· AssetRizz RizzTV`, `· AssetRizz`, `· TV Studio`, `· AssetRizz TV`,
  `· Studio`, `· RizzTV`, `· Live TV`; the home document title is the project name ("The Last Pastry ·
  AssetRizz Studio"), not the app name. Watch brands "Rizz TV" (with space) while everything else
  says "RizzTV".
- **CTA treatment differs:** "Create with Director" is an inline-styled filled gold button on `/` and
  Producer, a plain underlined header link in Control, and the page title on Create. "Save" is
  "Save changes" (Producer, Motion), "Save episode" (Timeline), "Convert & save" + amber legacy notice
  (Stage), or the top-right gold "Save changes" (Motion). Palette per page (CSS vars/body bg):

  | Route | Primary accent observed | Notes |
  | --- | --- | --- |
  | `/` | `#f0b429` gold, bg `#0c0e13` | Amber/gold; most controls flat dark |
  | `/create.html` | `#f7b93e` gold + `#5fe3c0` mint, bg `#080a10` | Amber banner, mint badges |
  | `/produce.html` | `#ffca54` gold | Inline gold CTA |
  | `/stage.html` | `#72f2cc` mint | Mint buttons; amber notice text |
  | `/motion.html` | `#ffca54` gold | Gold "Save changes" |
  | `/timeline.html` | `#68ebc9` mint, bg `#0c111b` | Mint Play/Save |
  | `/library.html` | `#ffca54` gold | Gold Capture, teal-ish previews toggle |
  | `/director.html` | `#aaf4dd` mint + `#ffca54` gold, bg `#0e1117` | Mint chips/buttons |
  | `/control.html` | teal/mint (hard-coded), bg `#101318` | `control.css` defines no CSS custom properties; serif-ish header wordmark, underlined links, different spacing density |
  | `/watch.html` | `#cbfe61` lime | Lime brand/logo; largest type hierarchy |

- **Three disconnected project/episode contexts and three default selections:**
  1. Studio `/` has its own `Project` selector (`demo_coffee` / `demo_lantern`) from `/api/projects`.
  2. Create has its own `Project` selector (`cp-…`, here "Robot Vector · Completed") from
     `/api/creative/projects`; only becomes a TV episode after production.
  3. TV pages select a network `Episode` (`pier-guest`, `pier-launch`, `ce-…`). Defaults disagree:
     Producer and Director open **"After the last ferry" (`pier-guest`)**; Stage, Motion, Timeline,
     Library and Control's program picker open **"The night the pier rang" (`pier-launch`)**; Producer
     previews on station **Harbor One** while Stage/Timeline preview **Signal News**. Selecting an
     episode on one page does not carry to another unless the user follows that page's `?episodeId=`
     link (and Control's `Director` link hard-codes `?episodeId=pier-launch`, while Watch has no episode
     context at all). Internal slugs/IDs leak into UI ("After the last ferry · pier-guest", "episode
     ce-mxyyx3mn66e11b05 · rev 1").
- **Responsive shell is per page.** Studio and Create collapse into very tall stacked headers on
  phones; other pages have no shared breakpoint behavior.

### 5.3 Page-by-page visual observations (1366×768 unless noted)

- **`/` Studio.** First load: modal "Make an animated short" is centred over an already-loaded demo
  project (dimmed stage behind shows the two rigs) — the workspace loads before the user chooses, and
  the modal is the only H1. After "Explore a demo": topbar wraps to 2 rows (≈116 px) with 15+ controls;
  "Model" select text is clipped ("DeepSeek V4.1 Flash 1214 · no ke…"); chat header says "OpenAI,
  Anthropic ready" while the selected model is marked "no key" — readiness messaging is ambiguous.
  Three-column layout: Director chat (prompt chips + composer), centre stage 531×299 over a dark
  green flat backdrop (no visible set/background at t=0; actors appear small and far apart in the
  frame), right pane Cast with "80 shown · 1,932 characters" and very tall cards; each card shows an
  inline placeholder disc with a number because local thumbnails are absent. Timeline at the bottom
  is cut off at the viewport edge; clip labels are truncated mid-word ("Mara · wi", "Dex · wave"),
  "New Scene"/"Add Beat" wrap to two lines, and there is no clear visual hierarchy between stage
  tools, scene chips and timeline tools (many similar bordered pills).
- **`/` at 1024×768.** Side panes collapse behind three topbar toggles ("Director chat", "Cast &
  Props", "Inspector & Director"), now a 3-row ≈147 px header. Stage grows to 596×335; the timeline
  shows Beats/Camera/Characters/Dialogue/Props rows but the last row is clipped at the bottom.
- **`/` at 390×844.** Header consumes ≈290 px (8 rows: brand, Create CTA wrapping onto its own line,
  Project select + title, pane toggles, New Short/Open demo/Play, Undo/Redo, Model/Temp, Share/Export/
  Settings/Inspect) before the stage begins. Stage canvas shrinks to 297×167; only the Beats row and
  part of the camera row of the timeline are visible below the fold; the brand link is clipped
  ("AssetRizz TV Studio ↗" runs into the CTA). Usable but top-heavy.
- **`/create.html` fresh.** Amber setup banner with two CTAs ("Configure model", "Try with built-in
  demo writer"), red-dot "Configure model" chip, project selector text clipped ("No projects yet —
  describe an e…"). Empty state otherwise clear: chat welcome + chips, blank preview stage, IDLE
  progress, export card, versions.
- **`/create.html` after mock run.** Clear "DEMO WRITER · MOCK" badge and honest banner; rich completed
  state (live preview with captions, 4 storyboard cards, 17-stage checklist scrolling below the fold,
  export/versions further down). At 768 px only the top of the storyboard is visible (page 1441 px);
  episode meta exposes the raw ID; the leftover "Configure model" purple-dot button sits in the header
  while mock is active; right column checklist is long and pushes Export/Versions below the fold.
- **`/create.html` at 1024×768.** Header wraps to two rows (brand, mode switch on row 2, project bar on
  the right); the 3-column grid collapses so only chat + stage are visible side by side and the
  right-hand Production progress/Export column drops below the fold (page 2909 px). Storyboard cut at
  the bottom.
- **`/create.html` at 390×844.** Single column, page 4889 px tall. Header block + banner + mode help
  take ≈424 px; the first screen contains only brand/controls, the help subbar (links wrap: "Studio"
  right-aligned on one line, "Producer Watch" on the next), the mock banner and the Director chat
  panel. The preview stage, storyboard and export controls are all below the fold — users see no
  episode on first screen. Storyboard is a horizontal scroller (by design).
- **`/produce.html`.** Dense 11-link nav mixed with the brand and a gold inline-styled CTA; no
  visible active state for the current tool. Editor (Screenplay card) and monitor (Preview + shot plan)
  are side by side; only 2 of 6 lines are visible before the fold (page 1661 px), sound cues and later
  lines need scrolling. The page heading is only "TV Producer" — the selected episode title lives in
  a select showing "After the last ferry" at top-right of the page body. Preview at t=0 is attractive
  and fully branded. Good field grouping; many bordered cards compete for attention.
- **`/stage.html`.** Mint accent; top bar crowded with episode select, 6 links, Undo/Redo, revision
  pill and "Convert & save". A full-width amber "Legacy preview · Convert & save switches this episode
  to the stage format." notice sits between header and editor. Three-pane editor (Scene/Cast/Props,
  canvas 786×442, Inspector) looks coherent, but the inspector's lower half and "Line 1 / 4" strip are
  below the fold at 768 (page 1141 px). "Props" shows "No props" while a backdrop is loaded. "Library ↗"
  and "Interactions"/"Coverage" are only reachable from here.
- **`/motion.html`.** Gold accent, 3 columns + bottom transport; page 867 px so the transport bar is
  cut at the bottom. The centre "Pose rig" is a generic flat placeholder robot rather than the selected
  rig, while the right "TV preview" shows the actual production frame — conceptually different from the
  rest of the app. Motion name "Wave" and TV preview dialogue are truncated with ellipses in selects.
- **`/timeline.html`.** Mint accent, header uses a back link "‹ Control room" plus inline title/links
  (structurally different from Producer/Stage/Motion). Second row holds Episode/Preview station selects
  and "Revision 1 · Saved" + "Save episode". Preview canvas 770×300 + Inspector (wide, sparse form) look
  good; the editing timeline starts at ≈548 px and the dialogue track is cut off at the bottom of a
  768 viewport (page 910 px). Clip labels are ellipsised, which is reasonable; three separate "0s"
  markers at the top-left of the ruler/track are busy.
- **`/library.html`.** Gold accent, header nav (Control/Director/Stage/Motion) + Episode select on the
  right, big "Collection" heading, actions row (`Requests · 4`, `Import pack`, `Export pack`,
  `+ Capture` gold, `Harvest episode`), search/filters, then count chips (`All 163`, `Motion 71`,
  `Prop 23`, `Character 12`, `Scene 16`, `Episode 0`, `Camera 25`, `Graphics 16`, `Other 0`). Cards are
  large (4-column grid, animated canvases) so only ~1.5 rows show at 768 px (page 2029 px); long names
  and metadata are aggressively truncated ("One Last Thing — banquet (…", "v1.1.0 · Published · forge ·
  forge:scene · forge-…"). The first four cards are near-identical auto-forged banquet scenes, which
  dominates the first impression. Density is high but the card hierarchy is clear.
- **`/director.html`.** Coherent single-column layout but text-heavy: header with 7 links, status
  banner, 6 large mode radio cards with an explanatory box, episode/scope selects, request textarea,
  6 suggestion chips, Show guide + disabled Undo + note, then the "Proposal" card and a "Teach-me guide"
  side panel that both begin at ≈615 px and are cut at the fold (page 1688 px). Small 11–12 px
  metadata lines ("Intent: teach.walkthrough · target: episode … · confidence 100%") are hard to read;
  "Undo last apply" disabled button beside "Show guide" competes for attention. Default state already
  renders a proposal card for a read-only Teach-me walkthrough, which reads as if something is pending.
- **`/control.html`.** Visually the most "separate" page: centred 1128 px column on `#101318`, serif-ish
  bold "RizzTV / Control room" wordmark with underlined green header links, 15 pill/underline tabs
  wrapping onto 2 rows (11 + 4), then a large "Program output" card (Station/Program selects, Export
  settings disclosure, Take now/Render MP4/Refresh inventory, storyboard/captions links, revision text,
  recent renders list, Recent network changes). Lots of unused space right/below at 1366; page 789 px
  slightly exceeds viewport; the visible H1 is the panel heading "Program output" while the brand is
  not an H1; no link to Studio/Stage/Timeline/Library; "Production" label for Producer.
- **`/watch.html`.** Distinct lime-green viewer theme, largest and most legible type hierarchy:
  brand + "Live TV" + "Sound off" + clock; 826×465 live canvas with captions; channel identity, show
  title, time window, progress bar and "Up next" below; right-hand "Channel guide" card with search,
  Favorites and 6 visible channel rows (of 10) before the fold — page 1063 px, rows 7–10 need scrolling.
  No navigation to the studio/control surfaces; "Rizz TV" spacing differs from "RizzTV"; the guide is
  the only route to other channels (fine for viewers). The "★ Favorites" button and per-row star icons
  are visually similar but different affordances.

### 5.4 Working well (keep in unification)

- No runtime breakage at base: 0 console/page errors, 0 failed HTTP requests, 0 blocked external
  requests, 0 broken visible images across all 16 captures.
- No document-level horizontal overflow at 1366, 1024 or 390 on any captured page; 390 Studio/Create
  layouts are usable, if tall.
- Accessibility baseline from `accept-ux-fixes` holds on these captures: 0 unlabeled form controls,
  0 missing `alt`, only Create/Motion/Director show minor unnamed or <24 px targets.
- Create's mock/demo-writer labelling is explicit and honest in banner, badge and chat; the completed
  state is informative (live preview, storyboard, checklist, export).
- Live canvas previews render real branded frames on Producer, Stage, Motion, Timeline, Watch, Create;
  Library cards animate real mini-previews; end-to-end mock production → network → Control render
  list works without a paid model.

---

## 6. Gaps and risks

1. **No unified browser harness.** The 14 Playwright scripts each re-implement port probing, server spawn, env
   sanitising, route guards, issue collection and cleanup; only `playwright-module.mjs` and the
   cut-paste `audit()` in `accept-ux-fixes.mjs` are reusable. Drift is likely (e.g. different
   viewports, timeouts, allow-lists, selectors).
2. **Browser checks are not part of `npm test` or CI.** No `.github` workflows or other CI config
   exist; `accept-*.mjs` only run when invoked manually, and there is no aggregator script.
3. **Several acceptance/review scripts overwrite tracked evidence** (`accept-ui` → `docs/producer.jpg`,
   `docs/viewer.jpg`; `accept-rigs` → `docs/screenshots/casting.jpg`, `motion.jpg`; `accept-stage` →
   `docs/screenshots/stage.jpg`, `library.jpg`; `gallery` → `docs/screenshots/*.jpg`;
   `accept-animation` → `docs/evidence/animation/`; `accept-conversation-model` →
   `docs/evidence/conversation-model-e2e/evidence.json`; `review-conversational` →
   `docs/evidence/conversation-quality/`). Running them casually dirties the tree.
4. **External, gitignored toolchain.** Playwright Core and Chromium come from
   `data/verify/node_modules` and `data/browsers/...` (not in `package.json`/lockfile), and local rigs
   from `data/real-rigs`; a fresh clone cannot run browser checks until those are supplied. Tests
   needing `ASSETRIZZ_ROOT`/`TMPDIR`/FFmpeg/canvas are not explicitly skipped when missing.
5. **No visual regression or systematic review.** Baselines are viewport-only, manual, and there is no
   screenshot diff or reference-image set per route. `review.mjs` only renders seeded recipe midpoint
   frames (no browser chrome, no interactions). Docs describe sampled manual review.
6. **Coverage holes in browser tests.** No automated test asserts the cross-page navigation set or
   naming, no responsive checks for Motion/Library/Director/Stage beyond `accept-ux-fixes` Stage
   smoke, no baseline for empty/loading/error states of TV pages, and no captures for
   `choreography.html`, `coverage.html`, `ops.html` or the viewer-only `/` on `VIEWER_PORT` (out of
   this task's requested list).
7. **Stateful baselines are fragile.** Watch depends on the wall clock and live schedule; Create's
   mock run mutates the library (4 auto-published forge scenes) and network (episode + preview render),
   and timelines/canvases animate. Deterministic visual baselines need a pinned clock/schedule and
   explicit capture-order or fresh-data-per-route rules.
8. **Documentation drift.** `visual-review.md` still claims the 15-panel pass is outstanding;
   `qa-wave2-review.md` describes already-fixed defects; `definition-of-done.md` is dated to `77f842b`
   while base is `fcdfeb5` (the branch moved again to `454a706` during this audit); README mentions only
   `npm test` and `review.mjs`, not the acceptance scripts.
9. **Minor accessibility nits found here:** Create's `a#advEpisodeLink` has no accessible name and is
   16 px tall; empty-text `<summary>` elements; 22 px summaries; Motion's 20×20 buttons; Director's
   19 px summary. (May be fixed by the in-flight shell work; re-measure after integration.)

---

## 7. Recommended next steps for the unification work

- Introduce a shared shell/header contract (single `Studio / Create / Produce / Stage / Motion /
  Timeline / Library / Director / Control / Watch` set, consistent destination labels, visible active
  state, one accent token set, one Save vocabulary) and add a browser test asserting the header on all
  ten routes plus Watch/Studio escape links.
- Carry one workspace context (`projectId`/`episodeId`/`stationId`) through links and URLs so every
  page opens the same episode by default; expose the Create project ↔ episode link; stop showing raw
  slugs/IDs in selectors.
- Extract a single `scripts/browser-harness.mjs` (free ports or explicit port, temp `DATA_DIR`, env
  sanitiser, route guard, issue collector, `audit()` with hidden-image filtering, shot helper) and a
  `scripts/accept-all.mjs`; add `--out`/`--no-tracked-writes` so evidence writes are opt-in.
- Add deterministic screenshot baselines per route with fresh data per route, frozen clock/schedule
  for Watch, settled animations, and full-page captures for the seven pages taller than 768 px; add
  nav/layout smoke checks at 390/1024/1366 for every route.
- Re-run this capture after `454a706` and the remaining unification work land, and update
  `visual-review.md` / `definition-of-done.md` so they stop contradicting later evidence.
