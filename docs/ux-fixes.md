# UX/accessibility fixes - Wave 2 follow-up

Branch: `studio/ux-fixes` (base `49ede05`). Scope: the concrete browser defects recorded in
`docs/qa-wave2-review.md` and `cache/qa-wave2/` (main-repo read-only reference). All work was done in the
isolated worktree `worktrees/ux-fixes`; no provider keys, voice features, or outside-repo edits were used.

## Before / after evidence

Before numbers are from a fresh local snapshot run of the QA capture logic on base `49ede05`
(`cache/ux-fixes/audit-before.json`, gitignored). After numbers are from `scripts/accept-ux-fixes.mjs`
(`cache/ux-fixes/accept-results.json`, gitignored). `TMPDIR=data/tmp`,
`ASSETRIZZ_ROOT=<main repo>/data/real-rigs`, Playwright/Chromium from the main repo `data/verify` and
`data/browsers`.

| Surface | Before (390 / 1024 / 1366) | After (390 / 1024 / 1366) |
| --- | --- | --- |
| Studio `/?room=demo_coffee` | 80/80 images broken; console error + failed `cozy_cartoon` parallax, `rigchar_004_petite_streetwear`, accessories and thumbnail requests | 80/80 images loaded, 0 broken, 0 console errors, 0 failed requests; rig + walk clip loaded 200; timeline contained |
| Studio `/?room=demo_lantern` | same broken artwork/404 class (`rigchar_2301_plussize_fantasy_fae`, `night_town` parallax, lantern prop) | 80/80 images loaded, 0 broken, 0 console errors, 0 failed requests |
| Studio overflowers | 10 / 10 / 10 (`.sceneChip` right=538 at 390; `.tlRuler` right=2078 at 1366) | 0 / 0 / 0 |
| Studio small targets (<24px) | 41 / 41 / 41 | 0 / 0 / 0 |
| Episode `timeline.html` overflowers | 10 / 2 / 1 (`#board` right=763 at 390; ruler ticks past viewport) | 0 / 0 / 0; board 251/819/1140 fits its `#scroll`; Fit restores fit after zoom |
| Producer small targets | 6 / 6 / 6 (`summary` height 20px) | 0 / 0 / 0 |
| Producer workflow | no render or sound control/mention; acting select showed 5 options at QA capture | `Render MP4` + `Sound & audio` links; sound note says voice generation stays off; all 12 acting presets (`auto,present,point,wave,nod,skeptical,surprised,laugh,think,concerned,cheer,deadpan`); deadpan/skeptical save + reload |
| Control room | 15 plain nav anchors (no tab semantics); `a#frame` unnamed; 404 `/public/core/tv-art.mjs` | 15 `role=tab` tabs in a labelled `tablist`, 15 `tabpanel`s; Arrow/Home/End/Space work and keep focus; `a#frame` named "Inspect start frame"; 0 errors/404 |
| Watch | 10 channel buttons but no per-channel accessible name; `.eg-now` unnamed; guide/search present but QA selectors missed them | 10 named channel buttons, 10 guide rows, `soup` narrows to 3 channels, no-match message, 25 guide cells, program dialog, sound toggle, next/prev, `Jump to now`; 0 unnamed/small/overflowers |
| Library inspector | QA flow mixed unrelated records; version select unlabelled | clicking `Commercial dishwasher` opens only `Commercial dishwasher` / `dishwasher@1.0.0` (no wedding-planner/technician text); version label present; 0 unnamed/unlabelled controls with sheet open; search 3 of 3, 1 of 1, no-match and show-more 24→48 retained |
| Stage | 4 overflowers at 390 (line strip right=605) | 0 overflowers / 0 small targets at all widths |

## What changed

### 1. Studio demo projects load cleanly with local assets
- `public/demos/coffee-heist.json`: cast now uses rigs available in the local snapshot
  (`rigchar_001_average_workwear`, `rigchar_002_athletic_tailored`, `rigchar_003_plussize_academic`) with
  available accessories (`backwards_cap_head_top`, `takeaway_coffee_right_hand_prop`,
  `amber_hud_visor_eyes`, `retro_brick_phone_left_hand_prop`, `beaded_wooden_necklace_neck_acc`,
  `canvas_backpack_back`). Missing `cozy_cartoon` parallax layers and the barrel prop were removed;
  scenes use the supported stage linear-gradient background (`linear:#1d3a33,#0a1411`).
- `public/demos/last-lantern.json`: cast uses `rigchar_2202_petite_alien_cyclops` + local accessories and
  `rigchar_2001_tall_robot_service_butler`; missing `night_town` parallax layers and lantern prop were
  removed; stage uses `linear:#151d40,#070914`. Dialogue, beat, camera and FX content is unchanged.
- `server/assets.mjs`: added cached local-availability scanning (`catalogWithAvailability`) and local
  filtering for character/accessory/clothing searches when `ASSETRIZZ_ROOT` is set. The catalog route
  `GET /api/assets/catalog` returns `available` and `thumb` flags; `public/core/assets.mjs` loads that.
- `public/core/authoring.mjs`: cast cards only request `thumb.webp` when the server reports one exists;
  otherwise they render an inline SVG placeholder avatar (still an `img` with `alt`), eliminating the 80
  missing-thumbnail requests on every Studio room. Real thumbnails still load lazily when available.
- Existing saved projects/rooms are untouched: `ensureDemoProjects()` still only seeds built-in demo
  rooms into an empty data directory.

### 2. Timeline, mobile scene strip, touch targets and accessible names
- `public/timeline.html`: zoom slider defaults to `0` (Fit), so the episode timeline opens contained at
  390/1024/1366. Manual zoom still intentionally scrolls inside `#scroll`; page width never grows.
- `public/timeline-editor.mjs`: ruler ticks are bounded by episode extent and board width, and the last
  tick is kept inside the board instead of protruding past the scroller.
- `public/core/timeline.mjs` / `public/app.mjs`: Studio timeline now computes pixels-per-second from its
  pane width (with a 10 px/s floor for very long projects, 72 px/s ceiling), adaptive tick density, and
  updates on resize; playhead/scrub/drag math uses the same metrics. Clips/beats have a 24px minimum width.
- `public/style.css`: scene tool buttons/names are >=26px, timeline tool buttons >=26px high, beats/clips
  are 24px high and hit area; at <=560px the scene strip wraps (with bounded vertical scroll) so scene
  chips stay inside the viewport instead of running to right=538.
- `public/produce.css`: `summary` padding gives performance disclosures a 28px target; performance
  selects use `flex: 1 1 140px` so Speaker and Listener selects are both readable at 390.
- `public/stage.css`: line strip wraps at <=740px; 390 fixes the Stage overflowers.
- `public/control.html`: `a#frame` has `aria-label="Inspect start frame"`.
- `public/guide.mjs` / `public/guide.css`: `button.eg-now` has `aria-label="Jump to now"`; closed guide
  details hide non-summary children so hidden controls are not focusable/measured.
- `public/watch.html` / `public/watch.mjs`: channel lineup is a labelled list (`role=list`/`listitem`,
  `data-station`) and each `.tune` button gets an explicit dynamic accessible name
  (`Watch channel 01 Harbor One live: <now playing>`).

### 3. Producer workflow
- `public/produce.html` / `public/produce.mjs`: added `Render MP4` (`#renderLink` →
  `/control.html?episodeId=<id>#output`) and `Sound & audio` (`#soundLink` →
  `/control.html?episodeId=<id>#sound`) links, updated per episode, plus a visible note that line WAVs
  and sound tools live in the Control room and voice generation stays off and that rendering opens from
  Render MP4. No voice controls are exposed and Producer makes no `/api/voice` calls.
- Acting selects already consumed `actingPresets` from `lib/acting.mjs`; acceptance now proves all 12
  presets are exposed in both Speaker and Listener selects, and that `deadpan`/`skeptical` persist in
  `episode.lines[0].acting` through Save and reload. Existing acting schema is unchanged.
- Performance `<summary>` gets an accessible name (`Performance options for line N`).

### 4. Library card selection inspector
- Verification found the inspector already scoped versions by `item.id` after the merged base; the QA
  capture's mixed text came from reading the whole `body` (background cards behind the modal) rather
  than the dialog. Acceptance now scopes assertions to `#panel`/`#heading`.
- `public/library.mjs`: cards expose `data-item-id`/`data-version` and `aria-haspopup="dialog"`, and the
  version `<select>` is labelled `Version for <item name>`. Search, counts, no-match message and
  show-more remain unchanged.

### 5. Control room tabs and 404s
- `public/control.mjs`: the 15 nav links (`Playout & export` + 14 feature tabs) become a labelled
  `role="tablist"` with `role="tab"`, `aria-controls`, `aria-selected`, roving `tabindex`, and their
  sections become `role="tabpanel"` + `aria-labelledby`. Arrow keys, Home/End and Space activate tabs;
  keyboard hash updates use `history.pushState` so focus stays on the tab; Enter/click still navigate
  hashes. Deep links (`?episodeId=...#sound`, `#programming`, etc.) still select the matching panel.
- `server.mjs`: `/public/core/<module>.mjs` now maps to `public/core/<module>.mjs` (generalising the
  previous `tv-camera.mjs` special case). This fixes Control room's 404 for `/public/core/tv-art.mjs`
  reached through `lib/art-direction.mjs`, so Shorts bridge loads cleanly.
- `server.mjs` viewer allowlist gained `/lib/performance.mjs`, `/lib/vector-art.mjs` and
  `/core/rig-animation.mjs`, fixing three viewer-only 404s found by `scripts/accept-ui.mjs`.

### 6. Watch guide/search verification
- The guide, channel lineup and search were already rendering after the merged base; the QA flow's
  selectors (`.eg-item`, `[data-station]`, `.channel`, a bullet regex) did not match them. Acceptance now
  verifies discoverability through real roles/text: 10 channel buttons with names, 10 guide rows,
  search `soup` → 3 matching channels, nonsense query → "No matching channels.", 10 guide channel
  buttons + 25 program cells, Later/Now window changes, program details dialog, sound toggle, and
  next/previous channel title changes.

## Tests and acceptance run

Environment used for all browser checks:

```powershell
$env:TMPDIR = (Resolve-Path data\tmp).Path
$env:ASSETRIZZ_ROOT = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\real-rigs'
$env:PLAYWRIGHT_MODULE = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify\node_modules\playwright-core\index.mjs'
$env:CHROMIUM_PATH = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\browsers\chromium_headless_shell-1260\chrome-headless-shell-win64\chrome-headless-shell.exe'
npm ci --include=optional
node scripts/accept-ux-fixes.mjs
node scripts/accept-ui.mjs
node scripts/accept-studio.mjs
node scripts/accept-timeline.mjs
npm test
```

- `scripts/accept-ux-fixes.mjs` (new): all checks passed at 390/1024/1366 - Studio `demo_coffee` and
  `demo_lantern` no 404s / 80 loaded images / contained timeline and scene strip, episode timeline
  fit/zoom/Fit, Producer links + sound note + full acting presets save/reload, Control 15 tabs roles and
  keyboard activation + frame label, Watch channels/search/guide/dialog/now/sound/channels, Library
  search/show-more/scoped inspector, Stage smoke. 26 screenshots and `accept-results.json` are written
  under `cache/ux-fixes/` (gitignored).
- `scripts/accept-ui.mjs`: passed (Producer, viewer Watch + schedule, 15 Control tabs); it also regenerated
  the tracked `docs/producer.jpg` and `docs/viewer.jpg` evidence captures.
- `scripts/accept-studio.mjs`: passed, including 1366/1024/390 layouts, tabs/focus rings, project
  switcher, conflict rebase and canvas keyboard selection. Its log still reports
  `Optional upstream asset requests unavailable (ignored): 3` because that pre-existing script searches
  and places `rigchar_004_petite_streetwear`, which is absent from the local `real-rigs` snapshot; its
  own allow-list ignores `/assets/rizz/` failures.
- `scripts/accept-timeline.mjs`: passed (opening sequence, graphic title/detail, cue add, schedule link).
- `npm test`: 294 tests, 294 passed, 0 failed, 0 skipped.

### Screenshots under `cache/ux-fixes/` (gitignored)

- Studio demos: `studio-demo_coffee-{390,1024,1366}.png`,
  `studio-demo_lantern-{390,1024,1366}.png`
- Timeline: `timeline-{390,1024,1366}.png`
- Producer: `produce-{390,1024,1366}.png` (390 shows both Speaker and Listener performance selects)
- Control: `control-{390,1024,1366}.png`
- Watch: `watch-{390,1024,1366}.png`, `watch-guide-1366.png`
- Library: `library-{390,1024,1366}.png`, `library-inspector-1366.png`
- Stage: `stage-{390,1024,1366}.png`

## Remaining gaps / notes

- Demo scenes now use stage gradient backgrounds instead of the removed `cozy_cartoon`/`night_town`
  parallax and prop plates, because the configured local snapshot has no static parallax/prop files.
  If a full `assetrizz` static library is provided later, those layers can be restored.
- `ensureDemoProjects()` does not overwrite an already-seeded `data/projects/demo_coffee/project.json`
  from an older run (to preserve edits to saved projects). Use a fresh `DATA_DIR` (or delete that stored
  demo room) to pick up the repaired demo files; no existing user project is migrated or deleted.
- In local snapshot mode the Studio cast browser still lists the full catalog (1,932 characters) with
  placeholder avatars, while only rigs present under `ASSETRIZZ_ROOT` can load; clicking an unavailable
  character behaves as before (missing rig falls back) and `accept-studio.mjs` relies on this to search
  `rigchar_004_petite_streetwear`. Demo room loads themselves make zero failing requests.
- Producer's `Sound & audio` link opens Control room's Sound tab (line WAV import/preview, voice source
  disabled). The procedural sound library/mixer (`lib/sound-library.mjs`, `lib/sound-cues.mjs`,
  `lib/sound-mix.mjs`) is still library/API-only with no in-browser mixer UI, so no mixer was invented
  here and voice remains off.
- Episode timeline intentionally scrolls inside `#scroll` after manual zooming; Studio timeline
  intentionally scrolls inside its pane only for projects longer than ~10px/s can fit (roughly >54s at
  1366, >85s at 1024, >20s at 390). Mobile Studio scene strip caps height at 176px and scrolls
  vertically when many scenes are added.
- Out of scope for this UX branch and unchanged: Moose Crossing production readiness, flagship static
  holds/group framing, Watch audience poll population (still "No poll yet." until opened server-side),
  and full 24-hour broadcast verification.
