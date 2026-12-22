# Unified browser acceptance report — W3-01

Branch `studio/unification-release`, final full run at HEAD **`4b554c5`** ("Fix Ops narrow-screen table overflow and focused Director drawer empty state; add selection regression test"), **2026-12-22 13:41:31–13:48:54 local** (443.3 s), Node `v26.8.1`, Windows.

Harness: [`scripts/accept-unification.mjs`](../../scripts/accept-unification.mjs) — real `server.mjs` child process on ephemeral loopback ports (operator + viewer), disposable `DATA_DIR` under `data/tmp` (removed afterwards), real Chromium (Playwright via `scripts/playwright-module.mjs`, `data/verify/node_modules/playwright-core`, `data/browsers/chromium_headless_shell-1260`), real product UI and HTTP APIs only.

**Verdict: PASS with one deliberate PARTIAL — 197 pass, 0 fail, 1 partial, 3 info (201 checks). Exit code 0.**

- The only partial is an **honest negative finding**: an Asset Forge request submitted through Library → Requests with a vague free-text prop brief is saved as an `open` request, but `POST /api/tv/forge` returns HTTP 400 and the UI notice reads "Asset Forge is unavailable: Forge: Prop spec requires kind, preset or a recognizable brief". A second request with a recognisable brief (chocolate wedding cake) completes end-to-end through the same UI (`review` → **Approve & publish** → `fulfilled`, pin `forge-prop-…@1.0.0`).
- **No paid inference was run.** Every Director production used the explicit built-in demo writer (`provider.kind="mock"`). Provider API keys present in the agent environment (`OPENAI_API_KEY`, `ANTHROPIC_*`, …) are stripped from the child environment; the fresh `DATA_DIR` reports `provider.kind=none, configured=false` before work starts. All non-loopback browser requests are aborted and counted — **0 attempted**.
- The tree was being actively fixed by other workstreams while this harness was built. Several defects below were found by early runs of this harness and fixed in-flight (`7cfbe43`, `2a8e6f1`, `4b554c5`); the final run above passes against those fixes. The canonical evidence is `cache/unification-acceptance/run-final.log` + `docs/unification/verification-w3.json`.

---

## 1. Command and environment

```powershell
# from C:\Users\kyle\projects\studio\assetrizz-shorts-studio
node scripts/accept-unification.mjs                 # all areas + screenshots (~7.5 min), writes:
#   docs/unification/verification-w3.json           (machine-readable results)
#   docs/unification/screenshots/*.png              (28 viewport PNGs)
#   cache/unification-acceptance/journey-a-export.mp4 (scratch copy of the MP4 fetched over HTTP)
# useful subsets:
node scripts/accept-unification.mjs --only=REF,SEC  # reference sweep + security boundary (~90 s)
node scripts/accept-unification.mjs --only=B        # prerequisites A + B
node scripts/accept-unification.mjs --keep          # keep DATA_DIR for debugging
node scripts/accept-unification.mjs --no-shots      # skip final screenshot pass
```

What the harness sets up (all self-contained, nothing outside `data/tmp` and `cache/unification-acceptance`):

- Free ephemeral ports for `PORT` and `VIEWER_PORT` (never 18960/18961 — the running soak is only observed; reserved ports are refused).
- `DATA_DIR = data/tmp/unification-accept-<random>`, `TMPDIR = data/tmp`, `ASSETRIZZ_ROOT = data/real-rigs`, `HOSTS=127.0.0.1`, `TV_AGENT_PORT=""`, `ASSETRIZZ_SHA=""`.
- Child environment is an allowlist of OS variables only — no `*_API_KEY`, `*_TOKEN`, `*_BASE_URL` from the caller environment.
- One persistent `main` browser context (1366×768, shared `localStorage` across pages like a real operator), separate short-lived contexts for the reference sweep/keyboard/states, the viewer-port browser check and popup pages. Every page registers console/page-error/HTTP≥400 listeners and the context route guard aborts any non-127.0.0.1 request.
- Server and browser are always closed; `DATA_DIR` is removed unless `--keep`.

The harness exits non-zero if any check is `fail` or the harness itself throws. An exception inside one area is recorded as `area_exception` and the remaining areas still run.

### Run provenance

| Item | Value |
| --- | --- |
| Canonical log | `cache/unification-acceptance/run-final.log` (13:41:31–13:48:54 local) |
| Result JSON | `docs/unification/verification-w3.json` — `finishedAt 2026-12-22T18:48:54.297Z`, `durationMs 443264`, `tree.head 4b554c5` |
| Dirty files at finalize | other workstream docs (`capabilities.md`, `remaining-work.md`, `verification.md`, `visual-review.md`) + this task's `docs/unification/screenshots/`, `docs/unification/verification-w3.json`, `scripts/accept-unification.mjs` |
| Screenshots on disk | 28 PNGs, 6.48 MB, all re-read and verified as PNGs with the listed viewport dimensions (file mtimes 14:16:15 local, re-captured after the run; dimensions match the run list) |
| Earlier development logs (scratch) | `run-afnav.log`, `run-b.log`, `run-d.log`, `run-e.log`, `run-g.log`, `run-shots.log`, `run-final2.log` under `cache/unification-acceptance/` |

A second full confirmation run was started after two harness-only refinements (G waits for the reopened project before reading state; `publish-result-readback-1366.png` scrolls to the result heading). It reproduced identical passes through Journey E and wrote refreshed screenshots, but did not finish inside the wrapper timeout; the canonical results and counts in this report are those of `run-final.log` / `verification-w3.json`. No production source, test, existing doc or commit was created or modified by W3-01.

---

## 2. Results

| Area | Checks | Pass | Fail | Partial | Info | Result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| REF — reference pages, responsive, focus, keyboard, empty/error states | 90 | 90 | 0 | 0 | 0 | PASS |
| NAV — shell, primary nav, aria-current, Watch, switcher, deep links, rail context | 15 | 14 | 0 | 0 | 1 | PASS |
| A — Home → Create (mock writer) → 30 s production → revision → Render MP4 → reload | 9 | 9 | 0 | 0 | 0 | PASS |
| B — manual edits (Producer / Motion / Coverage) + Director drawer revision, survival, undo, shared history | 16 | 16 | 0 | 0 | 0 | PASS |
| C — Library reuse across two productions + Asset Forge | 11 | 9 | 0 | 1 | 1 | PASS with 1 open partial (Forge vague brief) |
| D — Publish: six steps, override, readback, drift, metadata + rotation, conflict | 10 | 9 | 0 | 0 | 1 | PASS |
| E — Network: new station, tabs/AX keys, programming, Take now, Watch/guide, audience poll + chat | 11 | 11 | 0 | 0 | 0 | PASS |
| F — two Director projects, switcher, rail traversal for both, back/forward, reload, no data loss | 13 | 13 | 0 | 0 | 0 | PASS |
| G — recovery: 300 s mock production, navigate away/back, cancel/resume, stale 409 | 6 | 6 | 0 | 0 | 0 | PASS |
| SEC — viewer listener boundary, no external requests, mock provider only | 18 | 18 | 0 | 0 | 0 | PASS |
| SHOTS — populated screenshots valid + size budget | 2 | 2 | 0 | 0 | 0 | PASS |
| **Total** | **201** | **197** | **0** | **1** | **3** | **PASS** |

Non-passing checks in the final run:

- `[PARTIAL] C/asset_forge_request` — vague prop brief: record created (`status=open`) but `POST /api/tv/forge` → HTTP 400 `Forge: Prop spec requires kind, preset or a recognizable brief`; notice "Request saved, but Asset Forge is unavailable: …". See defect D-08.

Info-only notes (not failures): `NAV/deep_link_scene_ui` (Stage's editor shows the requested scene `s2` "The Reveal" for line 1 and shell context keeps `sceneId=s2`), `D/publish_readback_text`, `C/library_apply_b_detail`.

---

## 3. Coverage detail

### REF — reference pages (90 checks, 90 pass)

19 pages at **1366×768**: `home.html`, `create.html`, `library.html`, `universe.html`, `network.html`, `publish.html`, `settings.html`, `watch.html`, `component-reference.html`, `produce.html`, `stage.html`, `motion.html`, `coverage.html`, `timeline.html`, `control.html`, `director.html`, `choreography.html`, `ops.html`, `/` (Shorts Studio). For each page: load (title, visible `h1`, zero console errors, zero page errors, zero HTTP≥400, zero external requests, broken images), shell presence and active `aria-current`, visible focus on the first 10 Tab stops (outline or box-shadow on every sampled stop), horizontal containment at 1024×768, 1920×1080 and 390×844, plus **2560×1440** for Home/Create/Network. All 90 pass in the final run: 0 console/page errors, 0 failed responses, 0 overflow, 0 focus-indicator gaps, 0 broken images.

Keyboard (real key presses):

- `?` opens the shell Help & keyboard shortcuts dialog; `Esc` closes it.
- `Alt+D` on Home opens the persistent Director drawer (and moves focus into it); `Esc` closes. `Alt+D` on Create focuses `#composerInput` without opening a second drawer.
- `Alt+2` navigates to `/create.html`; `Alt+P` (after blurring the composer) navigates to `/publish.html` and renders the chooser.
- Network tabs: click all seven areas; from Overview, `ArrowDown` → Stations (focused + selected + panel), `ArrowRight` → Programming, `Enter` → hash `#programming`.
- Watch: `?` opens and `Esc` closes the shortcuts dialog; `ArrowRight`/`ArrowLeft` move channel 01 → 02 → 01.

States:

- Home with `/api/creative/projects` returning 503 → `#continueBody .rz-error-state` "Unfinished productions unavailable" + Retry; after unroute + Retry recovers.
- Network with `/api/tv` returning 503 → `#nw-overview-error` "Network state could not be refreshed"; pill "Network unavailable"; **Refresh network** recovers to "Revision 0" with 10 station cards.
- Publish with `?project=does-not-exist-acceptance` → chooser with "Production not found – Creative project “does-not-exist-acceptance” was not found." and workflow hidden.
- Library search with no match → "No matches. Change filters or capture a new asset.", 0 cards.

### NAV — shared shell, navigation, context (14 pass, 1 info)

- Shell bar renders brand, six primary links (Home, Create, Library, Universe, Network, Settings) with correct hrefs, Watch link `/watch.html`, Help and Director buttons.
- Clicking each primary link loads the page, keeps one shell, and sets exactly one `aria-current="page"` matching the page.
- Watch link → `/watch.html` without `#rz-shell`, `window.RizzShell === undefined`, no drawer, no admin-page links, 10 channels.
- Project switcher on Home: "SWITCH PROJECT 2 CREATIVE · 37 NETWORK", labels "Creative projects"/"Network episodes", both projects and 37 network episodes listed. Selecting project B opens `/create.html?project=cpB…` with B's pick/title and no A content; selecting network episode `pier-guest` opens Producer with `#episode=pier-guest`, `#title="After the last ferry"`.
- Back/forward/reload: Create A → nav Library (`/library.html?project=cpA&episodeId=epA&workspace=story…`, `#episode=epA`, shell "Trapeze Mix-Up") → Back → Create `#projectPick=cpA` → Forward → Library `#episode=epA` with context project preserved → Reload → still A/epA.
- Missing project: `/create.html?project=does-not-exist-w301` → toast `Project "does-not-exist-w301" was not found.`, blank workspace ("No episode yet", Idle, 0 scenes/versions), `#projectPick` empty ("Select a project…"), shell project button "Create"; no project A/B content shown.
- Deep link `/stage.html?project=cpA&episodeId=epA&sceneId=s2` → `#episode=epA` ("Trapeze Mix-Up", not the default), shell project "Trapeze Mix-Up", context `{creativeProjectId: cpA, episodeId: epA, sceneId: s2}`, URL retains all three; the Stage editor selects scene `s2` "The Reveal".
- Rail context persistence: from Create A, clicking each rail tool → Stage, Animate/Motion, Camera/Coverage, Sound (`control.html#sound`), Graphics (`control.html#cues`), Timeline, Publish: every URL kept `project` + `episodeId` + hash, shell context matched, the page's real select (`#episode`, `#program`) or Publish workflow reflected episode A; returning via the shell **Create** link restored project A and episode context each time.

### Journey A — Home → Create → mock production → revision → Render MP4 → reload (9 pass)

- Home quick-start card "Create with Director" → `/create.html?workspace=story` inside the shell.
- Real setup UI: clicked `#bannerMockBtn` "Try with built-in demo writer (no AI model)" → `#modelSummary` "Writer: built-in demo writer (mock, no AI model)", `#mockBadge` "DEMO WRITER · MOCK".
- Prompt "Make a 30-second animated comedy about a trapeze artist who quits the circus to become a small-town baker." via `#composerInput`/`#sendBtn` → **COMPLETED in 3.0 s** (2.2 s in the canonical run), project "Trapeze Mix-Up" (`cp-mxz1wuk82e0a5b08`), episode `ce-mxz1wuk82e0a5b08`, `provider.kind=mock`, `model=mock:builtin-demo`.
- Live progress observed by DOM polling (55 polls): 5 distinct progress messages and 22 stage states ("Project created… → Understanding your brief… → Rendering the storyboard… → Episode ready…").
- Preview canvas 1280×720 non-blank (luma 23–255), 3 storyboard cards with loaded thumbnails, 2 cast cards (Juno, Felix), 3 timeline scenes, automatic preview clip done.
- Revision "Make it funnier." via Create chat → versions 2 (Original draft → Revision: Tone set to funnier…), UI 2 version items, updated preview renders.
- Export controls: preset `720p`, fps `12`, `#renderFinalBtn` → MP4 export **DONE in 13.5 s**; render `rr-mxz1x6r4d43ee1e9`, manifest 30 s / 360 frames / 2,067,734 bytes. `GET /api/creative/projects/:id/media/:renderId` → HTTP 200 `video/mp4`, 2,067,734 bytes, `ftyp` signature, sha256 prefix `a7301d2c770cf925`; `ffprobe`: 30 s, h264 1280×720 @ 12/1, AAC audio. UI shows "MP4 Export DONE … Download MP4 · Show live preview · ✓ duration 30.0s · audio aac".
- Reload: project pick, status Completed, 3 scene cards, cast, 2 versions, 3 done renders, chat containing "Make it funnier", mock label — all persisted. Zero console/page/HTTP errors.

### Journey F — two projects, switcher, rail traversal, back/forward, reload (13 pass)

- Project B "Lighthouse Cat" (`cp-mxz1xisz10decbc5`, episode `ce-mxz1xisz10decbc5`) created through the real API with `provider.kind="mock"` (explicitly noted: A is UI-created, B is API-created to keep runtime short).
- Switcher on Home and Create lists both creative projects and network episodes, marks the current one, switching B → A and A → B opens the right `projectPick`, preview title and chat with no crossover.
- Rail traversal for **both** projects (Stage, Animate, Camera, Sound, Graphics, Timeline, Publish): every tool selected the right episode (URL + adapter select or Publish workflow with the project's title), retained `project` in the URL, and shell **Create** returned to the right project.
- Back/forward/reload Create A → Stage → Back → Create → Forward → Stage → Reload preserved project + episode and adapter selection; both projects and episodes intact afterwards (A 2 versions, B 1 version, same episode IDs).

### Journey B — manual + AI collaboration (16 pass)

All through real UI controls on project A (`cp-mxz1wuk82e0a5b08` / `ce-mxz1wuk82e0a5b08`):

1. Create `#advancedEditorLink` → Producer (`#episode=epA`, `#title="Trapeze Mix-Up"`, 9 lines).
2. Manual edit in Producer: line 9 dialogue → "ACCEPTANCE MANUAL LINE: The baker flips the pancake and catches it on a rolling pin.", speaker 0 → 1 (Felix); status "Unsaved changes" → **Save changes** → "Saved"; API episode line matches, network revision 2 → 3.
3. Clicked `#shots` button 1 → shell context `selectedActors: ["Juno"]`.
4. Motion editor (rail Animate): `#create` → Shrug starter motion "Acceptance Shrug es3h", 2 s → dialog closed, **Apply to line** ("Applied · Save changes to publish") → **Save changes** → "Saved"; episode now carries the motion and `lines[0].clips = [motion-…, "idle"]` (network revision → 4).
5. Coverage (rail Camera): 9 storyboard cards, strategy `balanced` → `dialogue`, preview compiled, **Save to episode** → "Saved · revision 5"; camera/shot/coverage fields on the network episode changed (revision 4 → 5).
6. Director drawer on Producer (actor Juno selected): banner "Workspace: TV Producer · Episode: Trapeze Mix-Up · Selected actors: Juno"; history shows the Create conversation ("Make it funnier." + latest reply); input enabled. Request "Make the opening line funnier" → `POST /api/creative/projects/cp…/messages` **HTTP 202**, body `selection={"characterId":"Juno","characters":["Juno"]}`. Project completed, versions 2 → 4 (`Manual edits` [manual-sync] adopted, then `Revision: Tone set to funnier for 3 scene(s)`), opening line "We can fix this. Maybe." → "That is not what I meant.".
7. Manual edits **survived** the AI revision: manual line text, edited speaker, generated motion, coverage plan all still present on the network episode.
8. Second revision "Make the opening line funnier" through Create chat with no context chips (versions 4 → 5, opening line changed back to "We can fix this. Maybe.").
9. **Undo** (Create) → versionIndex 4 → 3, opening line restored to the previous version's line; **Undo again** → versionIndex 3 → 2 ("Manual edits" [manual-sync]) with manual line, speaker, motion and coverage plan back on the network episode; **Redo ×2** → versionIndex 4 and latest revised opening line.
10. Drawer on Producer without selection: shared history includes both revision requests; non-destructive question "In one sentence, what happens in the opening scene?" → HTTP 202, mock answer, versions unchanged; reloaded Create chat contains the drawer question and answer (shared history).

### Journey C — Library reuse + Asset Forge (9 pass, 1 partial, 1 info)

- Create A → shell **Library** keeps episode context (`#episode=epA`, shell "Trapeze Mix-Up", URL kept `project` + `episodeId`).
- Search "wave" → 1 motion card; inspector dialog "Seated greeting wave" (Apply to episode, Deprecate, New variant, Export; description/tags/provenance/dependencies).
- **Apply to episode** dialog (Line 0, Actor junio) → **Apply & save episode** → notice "Saved Trapeze Mix-Up (ce…) with Seated greeting wave v1.0.0."; `/api/tv` lines[0].clips = `["seated-wave","idle"]`, episode motions include `seated-wave@1.0.0`, network revision 12 → 13. Stage's Inspector later shows "Animation on this line: Seated greeting wave" in `stage-1366.png`.
- Shell project switcher → network episode B (`ce-mxz1xisz10decbc5`) on Library → `#episode=epB`, shell "Lighthouse Cat", context project B. Search "shrug" → first motion card "Gracious loss" → apply to line 0 / actor `sable` → saved, episode B clips include `gracious-loss`, motions include it. Episode A snapshot identical before/after B's work (revisions 13 → 14; episode B changed only).
- Asset Forge request via Library → **Requests** sheet:
  - Partial: vague prop brief "A brass acceptance trophy with a tiny star on top" → request `request-1757546174-1504260235` created (requests 4 → 5) but `POST /api/tv/forge` → **HTTP 400** `Forge: Prop spec requires kind, preset or a recognizable brief`; request stays `open`; notice "Request saved, but Asset Forge is unavailable: …".
  - Pass: recognisable brief "A chocolate wedding cake with a tiny star for the midnight bakery counter" → `POST /api/tv/forge` ok, request `request-3137663442-2615584093` → `review`, approved via the sheet's **Approve & publish** button → `fulfilled`, pin `forge-prop-350f611c75@1.0.0`, attempts 1.

### Journey D — Publish / schedule (9 pass, 1 info)

- Create rail **Publish** → workflow with six visible sections and six stepper entries: 1 Source & version, 2 Station & series, 3 Metadata & branding, 4 Readiness preflight, 5 Scheduling action, 6 Confirm & publish.
- Station `ch2` (02 · Signal News), action **Schedule at a date & time (one-time override)**, date 2026-12-23 (tomorrow in browser local time), time 04:17, 2 min → UI computed "Air time: Wed 23 Dec 2026, 04:17–04:19 America/Toronto · 2026-12-23 09:17 UTC", start epoch `1798017420000`, conflicts "No existing override overlaps this time", pill "Ready to publish".
- Publish → result heading "✓ Published to RizzTV", 5/5 readback checks ✓ ("Network revision advanced from 14 to 15", "One-time overrides match the plan (0 → 1)…", "Override verified: starts Wed 23 Dec 2026, 04:17 America/Toronto (epoch 1798017420000 ms) for 2 min", "Existing weekly slots and the station time zone were preserved", "Station identity, enabled flag, clock and playlist preserved"). Authoritative `/api/tv`: `ch2.programming.overrides` contains `{start: 1798017420000, minutes: 2, episodeId: epA}`, revision 15.
- Result links: "Open program guide at this placement" → `/watch.html?stationId=ch2&guide=1` (HTTP 200; opened page tuned to "02 · Signal News" with the Program schedule grid open); "View channel in Watch" → `/watch.html?stationId=ch2` (tuned to Signal News, now playing, guide lists the station).
- Drift: Producer title → "Trapeze Mix-Up (Drift Cut)", saved (revision 15 → 16); `ch2` override still present with the same `episodeId` and `start`. Reloaded Publish: Source pill "Project copy differs", Readiness pill "Ready with warnings", Source text "Project copy differs from the live network episode.", live title and "Project draft title" fact shown.
- Metadata + rotation: `#metaTitle` "Trapeze Mix-Up — Final Cut", station `ch4` (04 · Punchline), action **Add to rotation (playlist member)** → "✓ Published to RizzTV", 7/7 readback checks ✓ (revision 16 → 17). `/api/tv`: `ch4.playlist` now includes the episode (position 8/8), `ch4` has 0 overrides for it, `ch2` override intact, live episode title "Trapeze Mix-Up — Final Cut".
- Conflict/blocker: re-entering the same `ch2` slot → pill "Blocked · 1", Publish disabled, `#ovConflicts` "Overlaps existing override Wed 23 Dec 2026, 04:17–04:19 America/Toronto (2 min, “Trapeze Mix-Up — Final Cut”). It will be replaced only if you tick the confirmation below.", acknowledgement checkbox shown with "Confirm replacing the overlapping scheduled item…"; ticking it turns the plan "Ready to publish" and enables Publish (nothing was published; page reloaded away).

### Journey E — Network workspace (11 pass)

- Network → **Stations** → **New station**: id `acceptance-ch`, number `77`, name "Acceptance Channel", logo `AC`, accent `#3fa7ff`, enabled → status "Saved “Acceptance Channel” (channel 77) at revision 18 · enabled · 0 playlist item(s)"; `/api/tv` station matches, revision 17 → 18.
- Tabs by click (overview, stations, programming, production, live, audience, operations) all select, show the matching panel and hash; keyboard from Overview: ArrowDown → Stations, ArrowRight → Programming, Enter → `#programming`.
- **Programming**: `#nw-prog-station=acceptance-ch` → "Showing 37 of 37 episode(s) · 36 referenced by a station", summary "AC 77 · Acceptance Channel … Enabled · Zone: America/Toronto · PLAYLIST LOOP 0 item(s) · empty · TAKE OVERRIDE None · WEEKLY PROGRAMMING None…", airings "No airings are scheduled. Add episodes to the playlist or a weekly slot."
- **Live Control**: new station + episode `epA` → confirm dialog "Take now — interrupt live output? Put “Trapeze Mix-Up — Final Cut” on air on 77 Acceptance Channel immediately?" → Confirm → status "Authoritative readback (revision 19): on air now “Trapeze Mix-Up — Final Cut” on 77 Acceptance Channel…"; `/api/tv` station playlist `[epA]` and `start` set at take time.
- **Overview** after Refresh network: pill "Revision 19" (matches API), sync "Synced 01:47:23 PM · revision 19", 11 station cards including "Acceptance Channel", stats "ENABLED STATIONS 11 / 11 · 11 airing a program now · EPISODES 37 …".
- **Watch operator** `/watch.html?stationId=acceptance-ch`: tuned to "77 · Acceptance Channel", now playing "Trapeze Mix-Up — Final Cut", up next, channel guide lists the station; pressing `G` opens the Program schedule grid; no `#rz-shell`, no admin links, no admin vocabulary.
- **Audience**: poll opened via real API `POST /api/audience/poll {stationId:"acceptance-ch", episodeIds:[epA, epB], seconds:180}` → HTTP 201; the viewer UI poll appeared, clicking the first option recorded "… · 1 · Your vote" and `/api/audience/control` shows 1 vote for "Trapeze Mix-Up — Final Cut", 0 for "Lighthouse Cat". Chat form in the viewer sent "Hello from the acceptance audience" → "Sent for review."; `/api/audience/control` lists the message pending (`approved=false`) from "Acceptance Guest".

### Journey G — recovery (6 pass)

- New project via `#newProjectBtn`, 300 s prompt "Make a five-minute animated comedy about a lighthouse cat who opens a midnight bakery for insomniac seagulls and a very grumpy pelican health inspector." → Running visible; navigated Home → Network → Create.
  - Home `#continueBody` while active: "DIRECTOR PRODUCTION The Lighthouse Plot · Running · Producing · Storyboard 70% · 14 of 20 stages · Quick Create · 5m 04s episode · Continue in Create" with links to the project.
  - Network overview production section loaded without errors (active production card / jobs summary).
  - Create reopened the same project id from the URL and resumed polling; production completed in 5.1 s (canonical run; 3.5 s in the earlier isolated G run); API `status=completed`, `provider.kind=mock`.
- Reload → `#projectPick` same, title "The Lighthouse Plot", status Completed, 8 scene cards, 4 cast, 1 version.
- Cancel/resume: new project, 300 s prompt → Running with `#stopBtn` enabled → click Stop → pill "CANCELLED" (UI and API `status=cancelled`) → `#resumeBtn` visible → click → completed in 3.7 s; final API status `completed`, episode present with 70 lines, no `lastError`.
- Stale revision / 409: on seeded `pier-tide`, Producer opened at revision 21, line 1 edited; another writer bumped the network (`station.save`, revision 21 → 22); **Save changes** → `#status.error=true` "Network changed. Reload before applying your edits.", draft retained in the textarea, save re-enabled; network episode and line 1 not overwritten; a direct `POST /api/tv` with the old revision → HTTP 409 with the same message.

### SEC — viewer boundary, provider, external calls (18 pass)

- Viewer port HTTP: `/` → 200 (watch.html, contains `id="player"`/`watch.mjs`), `/watch.html` → 200, `/unification-shell.mjs` → 404, `/unification.css` → 404, `/home.html`, `/network.html`, `/control.html`, `/create.html` → 404, `/api/creative/projects`, `/api/tv/commands`, `/api/tv/library`, `/api/audience/control` → 403. `/api/tv` on viewer → 200 with 11 enabled stations and no `commands`. Operator port: `/home.html` 200, `/api/creative/projects` 200, `/unification-shell.mjs` 200.
- Real browser on viewer `/` (viewer-only origin allowlist): title "Harbor One · RizzTV Live", `h1` "Rizz TV", **no `#rz-shell`**, `window.RizzShell === undefined`, 11 channels, live program playing, 0 admin links, 0 console/page errors/failed responses.
- Provider: all four projects created during the run are `provider.kind="mock"` (verified on project details: "Lighthouse & Cat", "The Lighthouse Plot", "Trapeze Mix-Up", "Lighthouse Cat").
- External requests attempted across every browser session: **0**.
- Fresh `DATA_DIR` before work: `/api/creative/status` → `provider.kind=none, configured=false` (provider env keys stripped).

---

## 4. Defects found and resolution status

| ID | Severity | Area | Defect (repro) | Owning file(s) | Status at final run |
| --- | --- | --- | --- | --- | --- |
| D-01 | High | B (Director drawer / Create chips) | Any revision request sent with a selected actor failed after HTTP 202: project `status=failed`, `lastError {stage:"revision.apply", code:"invalid_revision_plan", message:"Could not understand that revision: Revision plan: operations[0].op \"undefined\" is not supported"}`. Repro: produce a mock project, click `#shots` button 1 (context `selectedActors=["Juno"]`), open Director drawer, send "Make the opening line funnier" (shell sends `selection:{characterId, characters:["Juno"]}`). Without selection the same text succeeded. Root cause: the shell's array keys (`characters`/`scenes`/`assets`) exceeded the strict revision selection contract in `normalizeSelection`, the deterministic planner threw, and the builtin fallback plan used `{type:'op'}` instead of `{op}`. | `public/unification-shell.mjs` (payload), `server/conversation-engine.mjs`, `lib/conv-revise.mjs`, `lib/conversation-contract.mjs` | **Resolved in-flight** (`7cfbe43` "Tolerate UI selection payloads and preserve manual edits across repeated revisions"); final run passes drawer revision with selection and manual edits survive. Evidence: `cache/unification-acceptance/run-b.log` (failure) vs `run-final.log` (pass). |
| D-02 | High | B (AI revision overlay) | Early revision runs overwrote unrelated manual work (edited line/speaker, applied motion clip, coverage plan) because the tone rewrite rebuilt all three scenes from model-generated defaults; a second revision dropped even the generated cast motions. | `server/conversation-engine.mjs` / revision apply path | **Resolved in-flight** by `7cfbe43`; final run verifies manual line, speaker, motion and coverage survive the drawer revision, and are recoverable via Undo to the `Manual edits` version. |
| D-03 | Medium | NAV (Create missing project) | `?project=does-not-exist-w301` showed the blank not-found workspace + toast, but `#projectPick` still displayed the previously used unrelated project (e.g. "Lighthouse Cat · Completed"). | `public/create.mjs` | **Resolved in-flight** (`2a8e6f1`); final run: `#projectPick=""` ("Select a project…"), shell button "Create". |
| D-04 | Medium | NAV (Library / Stage context) | Clicking Library from Create replaced the URL with only `?episodeId=…` (via `library.mjs chooseEpisode()` `history.replaceState`), dropping `project` and other params; browser Forward and reload then lost `creativeProjectId` (shell showed episode title only). Stage did not apply the requested `sceneId` on deep links. | `public/library.mjs`, `public/stage.mjs` | **Resolved in-flight** (`2a8e6f1`); final run verifies Library URL keeps `project`/`workspace`, Forward/reload preserve context, Stage selects scene `s2` "The Reveal" and keeps `sceneId`. |
| D-05 | Medium | REF (narrow viewports) | `ops.html` document horizontal overflow: scrollWidth 1267 vs 1024 at 1024×768 and 1267 vs 390 at 390×844 (wide table). | `public/ops.html` / `public/unification.css` | **Resolved in-flight** (`4b554c5` "Fix Ops narrow-screen table overflow…"); final run all viewports contained. |
| D-06 | Medium (a11y) | REF (keyboard / Director drawer) | `Alt+D` on Home opened the drawer but keyboard focus stayed on `<body>` (or the trigger button), and `#rz-director-input` stayed `disabled=true` when no project was resolved: `openDirector()` focused in a rAF after `resolveDirectorProject()` disabled the field. | `public/unification-shell.mjs` | **Resolved in-flight** (`4b554c5` "…focused Director drawer empty state"); final run: focus moves into the opened drawer and Esc closes it. |
| D-07 | Low | REF (Create fresh install, 390×844) | Setup banner row (`#bannerMockBtn` + Configure model) caused document horizontal overflow at 390×844 (scrollWidth 463 vs 390). Observed in the first REF run on the pre-fix tree; not reproducible in the final run. | `public/create.css` / `public/unification.css` | **Resolved in-flight** by later CSS changes; final run passes all Create viewports (390 included). |
| D-08 | Low (open, PARTIAL) | C (Asset Forge request UI) | Library → Requests → type `prop`, vague brief "A brass acceptance trophy with a tiny star on top" (and "…golden lamp…"), "Generate & validate now" checked → request record is saved as `open`, but `POST /api/tv/forge` → HTTP 400 `Forge: Prop spec requires kind, preset or a recognizable brief`; the UI notice says "Request saved, but Asset Forge is unavailable: …" (misleading — the server is available and rejected the brief), and a console 400 is logged. A recognisable brief ("A chocolate wedding cake with a tiny star…") succeeds end-to-end including `review` → **Approve & publish** → `fulfilled` with pin `forge-prop-…@1.0.0`. | `public/library.mjs` (notice wording / brief guidance), `lib/asset-forge.mjs` (`propHint`) | **Open — reported, not fixed.** Final run records `C/asset_forge_request` PARTIAL and `C/asset_forge_generate` PASS. Suggest: distinguish "brief not recognised" from "unavailable" in the notice, or let the Create request form capture a prop kind/preset. |
| D-09 | Low | D (Publish result link wording) | "Open program guide at this placement" in the Publish result now links to `/watch.html?stationId=<id>&guide=1` (opens Watch with the Program schedule grid), while its `title` tooltip still says "Opens Control room → Schedules for this episode; station picker applies when the episode is in the station playlist." | `public/publish.mjs` | **Open (cosmetic)** — behaviour verified good in final run (`publish_guide_link`), tooltip is stale. |
| D-10 | Info (harness) | SEC | First full run reported `SEC/no_paid_provider` failing because the harness read `provider` from `/api/creative/projects` summaries, which legitimately do not include `provider`. Fixed in the harness to read each project detail (`/api/creative/projects/:id`); production behaviour unchanged. | `scripts/accept-unification.mjs` | **Harness fixed**; final run 4/4 projects `mock`. |
| D-11 | Info (harness) | SHOTS / C / D / G | Harness-only fixes during bring-up: accept `beforeunload` prompts so navigation can leave a dirty Producer after the 409 test; expect the deliberate Forge 400 only inside Journey C's error accounting; accept both Watch-guide and Control links for the Publish guide action; wait for the reopened project pick before reading Journey G state; scroll to `#resultBox` heading for the readback screenshot. | `scripts/accept-unification.mjs` | **Harness fixed.** |

Minor observations not gated as failures (visual pass, §5): duplicate chrome on legacy pages under the shell, `Configure model` button persisting while the demo writer is active, raw JSON provenance in the Library inspector, Home content constrained to ~990 px at 2560, duplicated "✓ ✓" in Publish readback list items, long episode titles truncated in the shell project button.

---

## 5. Screenshots

All captures are **viewport** PNGs (not full-page), saved under `docs/unification/screenshots/`, captured on populated state at the end of the run (project A/B, library applies, forge resource, published override + rotation, new station on air, watch tuned to it). Total **28 files, 6.48 MB** (budget < 25 MB). Dimensions and PNG signature re-validated by the harness.

| File | Viewport | Size | Notes |
| --- | --- | ---: | --- |
| `home-1366.png` | 1366×768 | 105 KB | Home, populated: quick start, "Continue production" empty state, shell station context |
| `home-1024.png` | 1024×768 | 96 KB | Home tablet width; shell wraps to two rows cleanly |
| `home-390.png` | 390×844 | 58 KB | Home mobile; icon-only shell actions, single-column cards |
| `home-1920.png` | 1920×1080 | 146 KB | Home wide |
| `home-2560.png` | 2560×1440 | 204 KB | Home 1440p: recent projects + templates visible, centered ~990 px column |
| `create-setup-mock-1366.png` | 1366×768 | 325 KB | Create before any project: explicit demo-writer banner + "Demo writer selected (mock, no AI model)" toast |
| `create-populated-1366.png` | 1366×768 | 330 KB | Create with completed "Trapeze Mix-Up": chat, MP4-export preview frame, progress checklist, storyboard |
| `create-populated-1920.png` | 1920×1080 | 692 KB | Same at 1080p |
| `create-populated-2560.png` | 2560×1440 | 1152 KB | Same at 1440p; chat, preview, progress + export panel all visible |
| `create-populated-390.png` | 390×844 | 126 KB | Create mobile: header + banner + Director chat visible first; preview below the fold |
| `create-export-done-1366.png` | 1366×768 | 356 KB | After Render MP4 (720p/12 fps): export list + download |
| `network-overview-1366.png` | 1366×768 | 105 KB | Network overview at revision 19 with 11 enabled stations, stat grid, grouped tabs |
| `network-overview-1920.png` | 1920×1080 | 159 KB | Network overview at 1080p |
| `network-overview-2560.png` | 2560×1440 | 219 KB | Network overview at 1440p |
| `network-overview-390.png` | 390×844 | 58 KB | Network mobile: wrapping tab grid, 2-column stats |
| `publish-populated-1366.png` | 1366×768 | 163 KB | Publish workflow: six-step stepper, Step 1 (project copy differs from live), Step 6 confirm for override 02 Signal News |
| `publish-populated-390.png` | 390×844 | 57 KB | Publish mobile: vertical stepper, Step 1 readable |
| `publish-ready-override-1366.png` | 1366×768 | 169 KB | Publish with chosen station/override ready to publish |
| `publish-result-readback-1366.png` | 1366×768 | 236 KB | Publish result / next airings on 04 Punchline (readback region) |
| `settings-1366.png` | 1366×768 | 100 KB | Settings: default model "needs key", 0 of 7 providers ready, demo writer, "No paid requests from Settings." |
| `universe-1366.png` | 1366×768 | 109 KB | Universe workspace: 18 characters in view, world workspace, propose event, canon panels |
| `library-1366.png` | 1366×768 | 343 KB | Library in shell for "Trapeze Mix-Up — Final Cut": 163 versions, requests 6, type chips, animated cards |
| `library-motion-inspector-1366.png` | 1366×768 | 179 KB | "Seated greeting wave" inspector dialog with Apply to episode |
| `producer-editor-1366.png` | 1366×768 | 240 KB | Producer editor: screenplay, cast, live preview, shot plan, shell Saved state |
| `stage-1366.png` | 1366×768 | 381 KB | Stage editor for the same episode: scene/cast/props, canvas, inspector with "Seated greeting wave" applied |
| `watch-1366.png` | 1366×768 | 331 KB | Operator Watch tuned to 77 Acceptance Channel playing "Trapeze Mix-Up — Final Cut"; no shell |
| `watch-390.png` | 390×844 | 99 KB | Watch mobile: player, station, now/next, audience poll + chat |
| `component-reference-1366.png` | 1366×768 | 96 KB | Design-system fixture: palette tokens, section tabs, shell above |

### Visual review (spot-checked with image reads)

- **Home 1366 / 1024 / 390 / 2560** — clear hierarchy (eyebrow, H1, lede, section heads); amber accent reserved for primary actions and active nav underline; cards have consistent padding and legible secondary text; no clipping. At 2560 the content stays in a ~990 px column, leaving wide empty side margins (not a failure, a density choice). At 390 the shell reduces to icons with a truncated project name and the page scrolls normally.
- **Create 1366 / 2560 / 390** — content-first layout: preview stage dominates the centre column, amber "MP4 EXPORT" badge and purple "DEMO WRITER · MOCK" badge make the mock state unmistakable; progress checklist and export card are dense but scannable. Observations: legacy sub-bar links (`Studio / Producer / Watch`) duplicate shell navigation; the project picker still shows "Configure model" with a purple dot while the demo writer is active (mildly contradictory); shell project button truncates "Trapeze Mix-Up — …"; at 390 only the chat panel is above the fold (preview/storyboard/export require scrolling).
- **Network 1366 / 2560 / 390** — strongest new workspace: grouped left rail/tab grid, revision pill + sync line, five-across stat cards with primary numbers and supporting text, station cards with accent colour; mobile tab grid wraps cleanly into 2 columns.
- **Publish 1366 / 390** — stepper chips with amber/green/red state dots give clear progress and sync status; Step 1 and Step 6 visible together at 1366; raw IDs wrap mid-token in the Episode line of the confirm card (minor); at 390 the stepper stacks cleanly.
- **Settings 1366** — clear status strip (default model, providers ready, demo writer, voice), blue "No paid requests from Settings." callout, left section rail; strong contrast.
- **Universe 1366** — populated with 18 characters from episode casts; six stat tiles (relationships/canon counts are 0 on fresh data, honest); three-column workspace; tabs for Propose an event / Canon & continuity.
- **Library 1366 / inspector** — duplicate chrome (legacy "Creative library" header + nav under the shell bar); episode select at right, action row, count chips, 4-column animated cards with crisp art; truncated card metadata as before. Inspector dialog is well composed; provenance/license are shown as raw JSON strings (polish nit).
- **Producer 1366 / Stage 1366** — shell bar plus the legacy 10–11 link header makes Producer the most crowded header (duplicate destinations and naming); episode title, format, cast, screenplay cards and live preview are clean and well contrasted. Stage shows the applied library motion in the Inspector and a polished 2D stage; header similarly duplicated.
- **Watch 1366 / 390** — distinct viewer theme, no operator chrome at all; clear player → station badge (cyan AC 77, LIVE) → title → times/progress → Up next → audience pick/chat; guide is legible, mobile layout stacks player and guide correctly.
- **Component reference 1366** — tidy fixture with notice explaining it is static; palette swatches render with labels and token names.
- **Publish result readback** — the scrolled readback shot shows the metadata/branding step and "Up next on 04 Punchline" with the published title; the top-of-result heading is above the captured region (viewport shot).

---

## 6. Honest limitations

- **Mock writer only.** All productions and revisions use the explicit built-in demo writer (`provider.kind="mock"`, `model=mock:builtin-demo`). No real or paid model inference was exercised; the model path is covered by separate harnesses/tests, not this run. Mock tone revisions alternate dialogue variants deterministically (e.g. opening line flips between two canned lines), which is why the second "funnier" request changes text back.
- **Screenshot timing.** Captures are time-dependent (watch clock/schedule, live render badges) and are viewport-only; they are evidence for review, not pixel-diff baselines. `universe-1366.png` shows fresh-data canon counts of 0 (characters populated, no canon events yet).
- **API-assisted sub-steps (explicit):**
  - Journey F: project B was created via the real `POST /api/creative/projects` API (`provider.kind:"mock"`); project A was created through the UI. Both were then driven through the UI.
  - Journey D: the Producer title edit ("Drift Cut") was made through the real Producer UI; verification used `/api/tv`.
  - Journey E: the audience poll was opened with the real `POST /api/audience/poll` API (the Network audience area links to the full moderation UI), then the vote and chat message were cast through the real Watch viewer UI.
  - Journey G: stale-revision conflict was produced by a real `POST /api/tv {station.save}` from the harness while Producer held an older revision, then the Producer **Save changes** button surfaced the 409 — the same sequence two operators/tabs would produce; a direct stale POST was also checked for HTTP 409.
- **Seeded vs produced data.** Fresh `DATA_DIR` seeds 35 network episodes, 10 stations and 159 library versions; all assertions on "changed" values compare before/after API snapshots rather than absolute counts.
- **Harness scope.** This script is not part of `npm test`. It is stateful (one disposable `DATA_DIR` for the whole run) and ordered (A → F → NAV → B → C → D → E → G → SEC → SHOTS); `--only=` runs prerequisites but not unrelated earlier areas.
- **Concurrent edits.** Production files were being changed by other workstreams during this task (commits `7cfbe43`, `2a8e6f1`, `4b554c5`, plus docs). Results in §2–§3 are bound to `4b554c5`; a later confirmation run reproduced identical passes through Journey E but did not complete inside the wrapper timeout, so any subsequent tree changes are unverified here.
- **Manual-service limitation.** Nothing outside the owned files (`scripts/accept-unification.mjs`, `docs/unification/screenshots/*.png`, `docs/unification/verification-w3.json`, this report) was modified; defects D-08/D-09 remain for the owning workstreams.

---

## 7. Artifacts

| Path | What |
| --- | --- |
| `scripts/accept-unification.mjs` | Unified browser acceptance harness (areas REF, NAV, A–G, SEC, SHOTS; `--only=`, `--keep`, `--no-shots`). |
| `docs/unification/verification-w3.json` | Machine-readable final run: 201 checks, summary, artifacts (project IDs, export render ID/hash/ffprobe, publish epoch, station ID, screenshots with dimensions), dirty tree, external-request count 0. |
| `docs/unification/screenshots/*.png` | 28 populated viewport PNGs, 6.48 MB. |
| `cache/unification-acceptance/run-final.log` + `run-*.log` | Console logs of the canonical run and development iterations (scratch, gitignored). |
| `cache/unification-acceptance/journey-a-export.mp4` | Scratch copy of the MP4 fetched from the media endpoint (30 s, 1280×720, h264/aac, ~2.07 MB). |
