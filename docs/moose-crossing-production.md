# Moose Crossing — production evidence (Wave 3)

**Branch:** `studio/moose-production` (worktree `worktrees/moose-prod`, base `49ede05`).
**Status:** production pack authored, compiled, installed through real APIs on a disposable local server, interactive
Casino Night decision and winner-aware follow-up exercised, all 31 compiled episode documents rendered with the real
rig renderer + FFmpeg and verified. Everything below is reproducible from the committed declarative JSON; `data/`
and `cache/` are gitignored. All content is fiction (`editorial.mode: "fiction"`); no paid provider calls were made;
voice is disabled and every MP4 is silent captioned video.

| Commit | Content |
| --- | --- |
| `eb22e7f` | Authored all missing pack inputs (7 show files, 3 commercials, schedule, interactive, fallback, library, forge), reconciled manifest/universe-seed IDs, fixed compiler rerun/gesture validation and two bible strings over API limits |
| `f4953d9` | Added `scripts/moose-crossing.mjs` (`--check`, `--compile`, `--install`, `--verify`, `--render`, `--verify-media`) |
| `de8b6d3` | Fixed schedule engine day convention (Sunday = 0 … Saturday = 6), interactive Friday slot day, install receipts |
| final commits | Retry/aggregate render summary, updated tests, README, this document and `docs/moose-crossing.md` |

## 1. Declarative pack inputs authored

- **Shows (7 files, 26 recipes + 5 encore copies):**
  - `shows/hard-water.json` → `mc-a-hard-water` (comedy, 7:00, 65 lines, 4 scenes, 7 cast, 6 cues, 3 scene pins) + `mc-a-hard-water-encore`.
  - `shows/under-the-headframe.json` → `mc-b-under-the-headframe` (documentary, 5:00, 46 lines, 4 scenes, 4 cast, 6 cues, 2 pins) + encore.
  - `shows/ckmc-news-at-six.json` → `mc-c-news-at-six` (news, 6:00, 51 lines, 4 scenes, 6 cast, 8 cues, 1 pin) + encore.
  - `shows/crossing-line.json` → `mc-d-crossing-line` (talk/debate, 6:00, 52 lines, 3 scenes, 8 cast, 6 cues, 1 pin) + encore.
  - `shows/midnight-signal.json` → `mc-f-midnight-signal` (talk, 5:00, 43 lines, 3 scenes, 4 cast, 6 cues, 2 pins) + encore.
  - `shows/casino-night.json` → `mc-g-casino-night` (game, 5:00, 44 lines, 1 scene pinned, 5 cues, decision `house-edge`) + shared declarative block `casino-prefix` (50 s) reused by three 5:00 branches `mc-g-casino-branch-cash|ride|fold` (2 scenes each, 45–46 lines) + three 3:00 follow-ups `mc-g-morning-cash|ride|fold` (1 scene, 26–29 lines, cast Fern/Jojo/Sabine, plus Marcel in fold).
  - `shows/interstitials.json` → 11 × 1:00: `mc-ident-signon`, `mc-ident-ckmc9`, `mc-promo-casino-night`, `mc-promo-news-six`, `mc-promo-debate`, `mc-promo-hard-water`, `mc-promo-morning-after`, `mc-promo-midnight`, `mc-standby-technical`, `mc-signoff-ckmc9`, `mc-fallback-storm`.
- **Commercials (3 files):** `mc-e-ad-prospectors-rest`, `mc-e-ad-quills-hardware`, `mc-e-ad-northern-pines` — three 1:00 fictional ads.
- **`schedule.json`:** 15 parts, 7 days, 189 weekly slots, 435 scheduled minutes, `America/Toronto`, recurring weekly template for 28 Feb–6 Mar 1994.
- **`interactive.json`:** decision `house-edge` (opens 50 s, 12 s window, closes 62 s, default `cash`), 3 options with 62 s branch offsets, follow-up mapping, Friday 21:05 America/Toronto slot (engine day 5), 4-voter evidence ballot (`ride, ride, cash, fold`) and expected canon statuses.
- **`fallback.json`:** sign-on/sign-off/standby/storm-card references, default loop = schedule playlist excluding all interactive episodes.
- **`library/resources.json`:** 8 items (`mc-gfx-decision-week-promo`, `mc-gfx-signoff-standby`, `mc-cam-diner-booth-two-shot`, `mc-cam-legion-wide`, `mc-motion-pie-dome-tap`, `mc-motion-bell-ring`, `mc-ref-decision-week-glossary`, `mc-ref-broadcast-day`).
- **`library/forge-requests.json`:** 6 forge requests (`mc-forge-001`…`006`, types prop×2, motion, camera, graphics, scene; all `reviewPolicy: "review"`).
- **Reconciliations / fixes:**
  - `manifest.json` G `branchEpisodeIds` now `mc-g-casino-branch-cash|ride|fold` (matches recipes, `storylines.json` and `universe-seed.json`).
  - `world/universe-seed.json`: shortened `canon-hard-water-tab` relationship label to 118 chars (server limit 128).
  - `station/graphics.json`: shortened `mc-gfx-midnight` explainer title to 38 chars (cue limit 48) so the graphics package imports into the library.
  - `tools/compiler.mjs`: encore copies now resolve to their compiled episode documents in the whole-minute loop (previously rerun metadata objects were spread into `episodes`, crashing any pack with reruns); universe gesture validation now uses `lib/motions.mjs` `gestures` (same list as `server/universe.mjs`, which accepts Chandler's `present`).
- **`content/moose-crossing/README.md`** added (was referenced by the manifest entry points but missing).

### Compile summary (`node scripts/moose-crossing.mjs --check`, exit 0)

```
compiledEpisodes 26, encoreReruns 5, totalEpisodes 31
scheduleSlots 189, slotMinutes 435
byKind: fallback 14, ident 37, encore 42, ad 55, promo 30, premiere 6, program 5
libraryItems 37 (scene 20, graphics 11, camera 2, motion 2, other 2) — SQLite preview import OK
forgeRequests 6 — all normalize through lib/asset-forge.mjs normalizeSpec
universe: profiles 20, relationships 56, proposedEvents 13 (all status proposed)
station: ckmc-9 / number 9 / "CKMC 9 Moose Crossing" / logo "CKMC 9" / accent #e8752a / America/Toronto
rigs: checked true, characters 20, issues 0 (catalog clothing 359, accessories 580, characters 1932)
```

## 2. Episode table (compiled documents at 720p/24 fps render)

Every episode is editorial `fiction`, whole-minute, and pins only published library versions. Durations in seconds.

| ID | Title | Kind | Dur | Lines / spoken | Scenes | Cast | Cues | Pins | Decisions |
| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| `mc-a-hard-water` | Hard Water | comedy | 420 | 65 / 57 | 4 | 7 | 6 | 3 | — |
| `mc-a-hard-water-encore` | Hard Water (Encore) | comedy | 420 | 65 / 57 | 4 | 7 | 6 | 3 | — |
| `mc-b-under-the-headframe` | Under the Headframe: The Sealed Report | documentary | 300 | 46 / 41 | 4 | 4 | 6 | 2 | — |
| `mc-b-under-the-headframe-encore` | Under the Headframe: The Sealed Report (Encore) | documentary | 300 | 46 / 41 | 4 | 4 | 6 | 2 | — |
| `mc-c-news-at-six` | CKMC News at Six: The Level Seven Report | news | 360 | 51 / 47 | 4 | 6 | 8 | 1 | — |
| `mc-c-news-at-six-encore` | CKMC News at Six: The Level Seven Report (Encore) | news | 360 | 51 / 47 | 4 | 6 | 8 | 1 | — |
| `mc-d-crossing-line` | The Crossing Line: The Casino Question | talk | 360 | 52 / 48 | 3 | 8 | 6 | 1 | — |
| `mc-d-crossing-line-encore` | The Crossing Line: The Casino Question (Encore) | talk | 360 | 52 / 48 | 3 | 8 | 6 | 1 | — |
| `mc-e-ad-prospectors-rest` | Prospector's Rest Diner: The Accord Booth | comedy | 60 | 9 / 7 | 1 | 2 | 3 | 1 | — |
| `mc-e-ad-quills-hardware` | Quill's Hardware & Feed: If It's Not on the Shelf | comedy | 60 | 10 / 9 | 1 | 3 | 3 | 1 | — |
| `mc-e-ad-northern-pines` | Northern Pines Credit Union: Let's Look at the Numbers | comedy | 60 | 9 / 7 | 1 | 2 | 3 | 1 | — |
| `mc-f-midnight-signal` | The Midnight Signal: The Phantom Whistle | talk | 300 | 43 / 38 | 3 | 4 | 6 | 2 | — |
| `mc-f-midnight-signal-encore` | The Midnight Signal: The Phantom Whistle (Encore) | talk | 300 | 43 / 38 | 3 | 4 | 6 | 2 | — |
| `mc-g-casino-night` | Casino Night at the Legion: The Odds Have It | game | 300 | 44 / 40 | 1 | 6 | 5 | 1 | `house-edge` |
| `mc-g-casino-branch-cash` | Casino Night at the Legion: Cash Out | game | 300 | 46 / 42 | 2 | 6 | 5 | 1 | — |
| `mc-g-casino-branch-ride` | Casino Night at the Legion: Let It Ride | game | 300 | 45 / 41 | 2 | 6 | 5 | 1 | — |
| `mc-g-casino-branch-fold` | Casino Night at the Legion: Fold the Table | game | 300 | 46 / 40 | 2 | 6 | 5 | 1 | — |
| `mc-g-morning-cash` | The Morning After: Cash Out | talk | 180 | 29 / 27 | 1 | 3 | 2 | 1 | — |
| `mc-g-morning-ride` | The Morning After: Let It Ride | talk | 180 | 26 / 24 | 1 | 3 | 2 | 1 | — |
| `mc-g-morning-fold` | The Morning After: Fold the Table | talk | 180 | 29 / 27 | 1 | 4 | 2 | 1 | — |
| `mc-ident-signon` | CKMC 9 Sign-On: Good Morning, Moose Crossing | talk | 60 | 8 / 6 | 1 | 2 | 2 | 1 | — |
| `mc-ident-ckmc9` | CKMC 9 Station Ident: The Little Signal That Could | talk | 60 | 6 / 4 | 1 | 1 | 3 | 1 | — |
| `mc-promo-casino-night` | Coming Up: Casino Night at the Legion | talk | 60 | 7 / 5 | 1 | 2 | 2 | 1 | — |
| `mc-promo-news-six` | Coming Up: CKMC News at Six | talk | 60 | 7 / 5 | 1 | 2 | 2 | 1 | — |
| `mc-promo-debate` | Coming Up: The Crossing Line | talk | 60 | 7 / 5 | 1 | 2 | 2 | 1 | — |
| `mc-promo-hard-water` | Coming Up: Hard Water | talk | 60 | 7 / 5 | 1 | 2 | 2 | 1 | — |
| `mc-promo-morning-after` | Coming Up: The Morning After | talk | 60 | 7 / 5 | 1 | 2 | 2 | 1 | — |
| `mc-promo-midnight` | Coming Up: The Midnight Signal | talk | 60 | 6 / 4 | 1 | 1 | 2 | 1 | — |
| `mc-standby-technical` | Technical Difficulties: Please Stand By | talk | 60 | 7 / 5 | 1 | 1 | 3 | 1 | — |
| `mc-signoff-ckmc9` | CKMC 9 Sign-Off: Good Night, Moose Crossing | talk | 60 | 7 / 5 | 1 | 2 | 3 | 1 | — |
| `mc-fallback-storm` | Storm Card: Highway 9 Warning | talk | 60 | 6 / 4 | 1 | 1 | 3 | 1 | — |

Compiled artifacts: `data/moose-crossing/` (`episodes/*.json` 31 files, `captions/*.srt` 31 files, `operations.json` 32 ops,
`station.json`, `schedule.json`, `universe.json`, `library.json`, `forge.json`, `interactive.json`, `fallback.json`,
`summary.json`). `node scripts/moose-crossing.mjs --verify --out data/moose-crossing` re-checks all 31 episode docs,
31 caption cue counts, 32 operations and 189 slots.

## 3. Seven-day broadcast week (CKMC 9, 1994 Decision Week, America/Toronto)

- Engine day convention: **0 = Sunday, 1 = Monday, 2 = Tuesday, 3 = Wednesday, 4 = Thursday, 5 = Friday, 6 = Saturday** (verified against `docs/programming.md` and `lib/schedule.mjs`; the first authoring pass used Monday = 0 and was corrected in `de8b6d3` before final evidence).
- 189 slots total (limit 200), 435 scheduled minutes, zero overlaps, every slot length equals its episode's whole-minute duration.
- Per day: Sunday 27 slots / 65 min; Monday 25 / 58; Tuesday 25 / 57; Wednesday 25 / 58; Thursday 24 / 56; Friday 35 / 76; Saturday 28 / 65.
- Kinds: fallback 14 (sign-off 00:05 + standby 00:06 every day), ident 37 (daily 06:00 sign-on + idents), encore 42, ad 55, promo 30, premiere 6, program 5.
- Premieres: Monday (day 1) `mc-c-news-at-six` 18:00 + `mc-a-hard-water` 18:09; Tuesday (day 2) `mc-b-under-the-headframe` 18:00; Wednesday (day 3) `mc-d-crossing-line` 18:00; Friday (day 5) `mc-g-casino-night` 20:00 (locked, decision window 20:00:50–20:01:02) + `mc-f-midnight-signal` 22:00. Saturday (day 6) repeats Casino Night at 21:08.
- Friday 21:00–21:10 is reserved and empty in the weekly template for the winner-aware follow-up override. Follow-ups and branches never appear in the weekly template or the default playlist loop.
- **Live audit on the installed server** (independent `schedule()` evaluation, next Monday 00:00 Toronto = 2026-12-28 00:00 America/Toronto): 189/189 slots matched (episode ID, start, end), 0 mismatches; 2,016 five-minute samples over 7 days with 0 nulls, 1,946 default-loop (unscheduled-gap) samples, 17 distinct episodes observed.
- **XMLTV:** `/api/tv/guide.xml` HTTP 200 (90,477 bytes, channel `ckmc-9`, "CKMC 9 Moose Crossing", 526 programmes in the endpoint's next hour). Full-week XMLTV generated from the live snapshot (CKMC only, 2026-12-28 → 2027-01-04): **2,758 programmes** = 189 scheduled slots + 2,569 playlist-loop gap fillers; 11 key titles verified (all A–F + 3 ads + sign-on/sign-off); 507,608 bytes.
- Station identity verified live via `/api/tv` and the viewer port: `id ckmc-9`, `number "9"`, `name "CKMC 9 Moose Crossing"`, `logo "CKMC 9"`, `accent "#e8752a"`, enabled, playlist 9 episodes, programming 189 slots + 0 overrides before the decision, timeZone `America/Toronto`; viewer sees 11 stations including CKMC 9 and 23 broadcastable episodes.

## 4. API installation receipts (disposable local server)

Harness: fresh `DATA_DIR=data/tmp/moose-live-data`, `node server.mjs` on random localhost operator + viewer ports, no agent token (operator localhost access; `TV_AGENT_TOKEN` is supported by the CLI when present). Full receipt: `cache/moose-crossing/install-receipt.json`; server snapshot: `cache/moose-crossing/server-data/` (`network.json`, `universe.json`, `audience.json`, `library.sqlite`); live verify report: `cache/moose-crossing/verify.json`; run log: `cache/moose-crossing/install-run.log`.

| Step | API | Result |
| --- | --- | --- |
| Library import | `POST /api/tv/library` `{action:"import", preview:true}` then commit | 37 items imported/published; revision 0→1; published total 196 (incl. 159 starter items) |
| Forge 001 prop chip tray | `POST /api/tv/forge` → `/api/tv/forge/run` → `/api/tv/forge/approve` | `forge-prop-bd7340eb0d@1.0.0` (open → review → fulfilled) |
| Forge 002 prop Your Call sign | same | `forge-prop-262369265f@1.0.0` |
| Forge 003 motion Pie dome tap | same | `forge-motion-ac0e6d955e@1.0.0` |
| Forge 004 camera Diner booth two-shot | submit → run | reused existing publication `mc-cam-diner-booth-two-shot@1.0.0` (hash match, fulfilled, no duplicate draft) |
| Forge 005 graphics Casino Night vote card | submit → run → approve | `forge-graphics-73444e1dde@1.0.0` |
| Forge 006 scene Legion casino floor | submit → run → approve | `forge-scene-c040ba1408@1.0.0` |
| Network transaction | `POST /api/tv` preview then commit, 32 ops (`episode.save` ×31 + `station.save`) | revision 0→1; 31 episodes + station `ckmc-9`; preview did not persist |
| Universe profiles | `POST /api/universe/characters` ×20 | all saved (server roster shows 34 characters because seeded pilot casts share the roster) |
| Universe relationships | `POST /api/universe/relationships` ×56 | 56 saved |
| Universe events | `POST /api/universe/events` ×13 | all created `proposed`; universe revision 0→89 |
| Station identity | `GET /api/tv`, viewer `GET /api/tv` | CKMC 9 identity, playlist, 189 slots, timeZone all match |
| Guide | `GET /api/tv/guide.xml` | 200, XMLTV channel `ckmc-9` present |
| Follow-up override | `POST /api/tv` (1 op) | revision 2→3; override `{start:1798250700000, minutes:3, episodeId:"mc-g-morning-ride"}` |

**Universe event ID map (proposed unless noted):**

- `canon-baseline-diner-accord` `242ca8e1-edab-48f8-ace3-1865ea2d1deb` — proposed
- `canon-hard-water-tab` `05314b0a-896a-4ad5-ad2c-fc03adc9c802` — proposed
- `canon-report-documented` `c2aee081-9520-4428-b102-cd6d6efddd68` — proposed
- `canon-news-review` `98c8d1a5-7ccb-4f68-b3e6-46a6882c7bc0` — proposed
- `canon-debate-conditions` `5d419736-81ff-4b9e-b62b-9b31fc715d8c` — proposed
- `canon-midnight-tape` `b1db7a7f-9f51-42a6-819a-72620a655ad9` — proposed
- `canon-ckmc-pledge` `d75ef38a-b7e2-4648-a18f-6b11c4618c5a` — proposed
- `canon-casino-cash` `bf636010-d4a1-4c24-92f8-dc69b1a0934d` — **proposed**
- `canon-casino-ride` `ebbfa61b-9f8c-4003-92f5-3706499ba834` — **PUBLISHED by decision poll `e426235f-d97f-4156-8342-34675b2f75ad`**
- `canon-casino-fold` `5ea98d95-2f9d-48b3-9a77-07d074ec1c20` — **proposed**
- `canon-morning-cash` `174bbcf7-8cb8-4c50-bace-6197acc1020f` — proposed
- `canon-morning-ride` `5bb001ce-96cc-4b1c-bea1-9eff6106907c` — proposed
- `canon-morning-fold` `7f694614-03c5-41a7-bdc3-e58b059e4ae6` — proposed

### Real audience decision (Casino Night `house-edge`)

- Arm: `POST /api/audience/arm {stationId:"ckmc-9", episodeId:"mc-g-casino-night", decisionId:"house-edge", seconds:8}` → 201, decision poll `e426235f-d97f-4156-8342-34675b2f75ad`, status open, 3 options (`cash` → `mc-g-casino-branch-cash`, `ride` → `mc-g-casino-branch-ride`, `fold` → `mc-g-casino-branch-fold`), all offsets 62 s.
- Voters: four independent cookies from `GET /api/audience/state?stationId=ckmc-9` on the viewer port; votes `ride`, `ride`, `cash`, `fold` via `POST /api/audience/vote` (all 200 `{ok:true}`); a duplicate vote from viewer 1 was rejected with HTTP 409.
- Poll auto-closed on its timer (opened 1797951573228, expired/closed 1797951581228): winner `ride`, effective `ride`, basis `votes`, counts `{cash:1, ride:2, fold:1}`; ballot did not leak `votes`.
- Branch window persisted on the network: `stationId ckmc-9`, `pollId e426235f-…`, `episodeId mc-g-casino-branch-ride`, `offsetMs 62000`, `start 1797951581228`, `end 1797951819228`, duration **238,000 ms** (300 s branch minus 62 s shared prefix).
- Schedule with overlay: at `branch.start + 1 s` airing `mc-g-casino-branch-ride` with viewer-local start `branch.start − 62 s` (63 s at +1 s); still the branch at `branch.end − 1 s`; parent schedule without overlay at that time was `mc-c-news-at-six` (playlist loop, not the branch); after `branch.end + 1 s` the parent resumed with `mc-c-news-at-six`.
- Canon after close: only `canon-casino-ride` is published (poll ID recorded); `canon-casino-cash`, `canon-casino-fold`, all three `canon-morning-*` and the seven baseline proposals remain `proposed` (1 published / 12 proposed). Odette Brennan-Larocque's knowledge contains only the winning event ID; no losing/unpublished ID appears in her knowledge. Published relationship canon applied: Odette → Chandler Voss label "Mayor who signed North Star's letter of intent on a diner napkin after the charity casino night."
- Follow-up selection: effective winner `ride` → `mc-g-morning-ride` ("The Morning After: Let It Ride", 180 s). A one-off station programming override places it at the next **Friday 21:05 America/Toronto** after the decision (2026-12-25 21:05, start `1798250700000`, minutes 3). Verified: schedule at start + 1 s airs `mc-g-morning-ride`; XMLTV for the 3-minute window contains "The Morning After: Let It Ride"; losing follow-ups `mc-g-morning-cash` and `mc-g-morning-fold` are not scheduled anywhere, not in the guide window and still proposed canon.
- Branch frame captured from the live server's renderer API: `GET /api/tv/frame.png?episodeId=mc-g-casino-branch-ride&stationId=ckmc-9&t=100` → `cache/moose-crossing/branch-ride-frame.png` (940,922 bytes PNG).

## 5. Renders and FFprobe / decode verification

All **31 compiled episodes** were rendered at 1280×720, 24 fps, H.264 (libx264 `yuv420p`, `+faststart`), no audio
stream, with the real `server/render.mjs` renderer, FFmpeg and real AssetRizz rigs (20 bible characters with their
wardrobe rigs). Output: `cache/moose-crossing/render/<id>.mp4` + `.manifest.json` + `.srt` + `-frame.png`, plus
`render-summary.json` and `media-verify.json`.

- Render environment: `DATA_DIR=<worktree>/data/moose-crossing` (no `ASSETRIZZ_ROOT`) so the asset service cached the
  public rig catalogue, character rigs and the 97 wardrobe files absent from the pinned local real-rigs snapshot into
  `data/moose-crossing/asset-cache` (298 files). `--check`/install rig validation used the pinned
  `ASSETRIZZ_ROOT` snapshot and reported 0 catalogue/eligibility issues.
- Parallelisation note: first full pass with `--jobs 8` completed 19/31 and failed 12 long episodes with FFmpeg
  `Cannot allocate memory` / x264 thread errors under 8 concurrent renderer+FFmpeg workers; the 12 were re-rendered
  with `--jobs 3` and all succeeded. `render-summary.json` aggregates all manifests: **31 rendered, 0 failed**.
- `node scripts/moose-crossing.mjs --verify-media cache/moose-crossing/render` checks for every file: size and
  SHA-256 against its manifest, `ffprobe` codec h264, 1280×720, exact frame count and `24/1` frame rate, no audio
  stream, probe duration within 0.15 s of frames/fps and whole-minute, three decoded raw frames (15 %, 50 %, 85 %)
  with luma std > 8 (non-blank), SRT cue count equal to spoken lines and last caption ending within the episode.
- **Totals: 31 files, 145,440 frames, 6,060 s (101 min), 718,250,623 bytes (718.3 MB), 779 caption cues, minimum
  decoded-frame luma std 47.5, 0 audio streams.**

| Episode ID | Duration (s) | Frames | Size (MB) | Min luma std | SRT cues | SHA-256 (12) |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| mc-a-hard-water | 420 | 10080 | 61.0 | 63.3 | 57 | 30cf4965424f |
| mc-a-hard-water-encore | 420 | 10080 | 60.8 | 63.6 | 57 | e44fb4b2c11e |
| mc-b-under-the-headframe | 300 | 7200 | 28.2 | 62.5 | 41 | 104d99e56c9b |
| mc-b-under-the-headframe-encore | 300 | 7200 | 28.2 | 62.9 | 41 | a45f66ba8c48 |
| mc-c-news-at-six | 360 | 8640 | 36.6 | 56.0 | 47 | 604e344189c4 |
| mc-c-news-at-six-encore | 360 | 8640 | 36.8 | 55.5 | 47 | 89097d5c6e6e |
| mc-d-crossing-line | 360 | 8640 | 45.9 | 59.2 | 48 | 53038a5bf81d |
| mc-d-crossing-line-encore | 360 | 8640 | 46.3 | 59.3 | 48 | be97dea83c51 |
| mc-e-ad-prospectors-rest | 60 | 1440 | 4.1 | 64.1 | 7 | 307ea29c2a4b |
| mc-e-ad-quills-hardware | 60 | 1440 | 4.0 | 70.9 | 9 | 6afc38299792 |
| mc-e-ad-northern-pines | 60 | 1440 | 4.2 | 63.5 | 7 | f45dee2b0a0b |
| mc-f-midnight-signal | 300 | 7200 | 22.8 | 57.8 | 38 | f952f6e9b2e2 |
| mc-f-midnight-signal-encore | 300 | 7200 | 22.7 | 57.7 | 38 | 8483ec37577b |
| mc-g-casino-night | 300 | 7200 | 45.0 | 62.5 | 40 | 1364ee1ed17f |
| mc-g-casino-branch-cash | 300 | 7200 | 45.4 | 58.9 | 42 | 21224b4673ed |
| mc-g-casino-branch-ride | 300 | 7200 | 44.9 | 59.6 | 41 | d37d20ba216f |
| mc-g-casino-branch-fold | 300 | 7200 | 45.2 | 57.9 | 40 | f36b431af748 |
| mc-g-morning-cash | 180 | 4320 | 20.2 | 68.0 | 27 | 9cffc79292e4 |
| mc-g-morning-ride | 180 | 4320 | 19.3 | 68.2 | 24 | fe70d481018b |
| mc-g-morning-fold | 180 | 4320 | 25.4 | 64.9 | 27 | b6ee9c81edc7 |
| mc-ident-signon | 60 | 1440 | 3.9 | 61.0 | 6 | 00604dc945ae |
| mc-ident-ckmc9 | 60 | 1440 | 3.1 | 58.0 | 4 | aa7cd4f203ec |
| mc-promo-casino-night | 60 | 1440 | 4.0 | 47.5 | 5 | 09119e7555e6 |
| mc-promo-news-six | 60 | 1440 | 3.4 | 57.9 | 5 | 17b4b904ae81 |
| mc-promo-debate | 60 | 1440 | 3.3 | 60.0 | 5 | 8ba6534c3fd3 |
| mc-promo-hard-water | 60 | 1440 | 3.8 | 65.0 | 5 | d1c44686a2b1 |
| mc-promo-morning-after | 60 | 1440 | 3.8 | 63.2 | 5 | 9c7ac56e3615 |
| mc-promo-midnight | 60 | 1440 | 3.1 | 47.6 | 4 | e836a559e4c0 |
| mc-standby-technical | 60 | 1440 | 2.8 | 47.6 | 5 | c84e2945821d |
| mc-signoff-ckmc9 | 60 | 1440 | 3.6 | 57.8 | 5 | 397830f256a2 |
| mc-fallback-storm | 60 | 1440 | 3.0 | 50.0 | 4 | 38e0ff1a09e6 |

Full manifests/SRTs/frames and `media-verify.json` live under `cache/moose-crossing/render/` (gitignored; 739 MB).
Sampled frames inspected during production: `mc-e-ad-prospectors-rest-frame.png` (Fern in diner rig with paper
soda-jerk hat, neckerchief, lower third, two-line caption), `mc-g-casino-night-frame.png` (podium, casino sign,
six rigged characters, caption and station title bar), `mc-c-news-at-six-frame.png` (studio news desk with Roxie,
Percy and guests, CKMC 9 bug text).

## 6. Tests

- `node --test tests/moose-crossing.test.mjs` → **7/7 pass** (bible requirements; compiler pipeline + `loadPack`
  succeeds; counts 26 compiled / 5 encores / 31 total / 189 slots; Casino Night 62 s alignment, branch prefixes,
  follow-ups and evidence ballot; universe seed references and proposed-only; 7-day schedule validity, day
  convention, anchors, reserved 21:05 window; station identity, 37 library items by type, 6 forge specs).
- `npm test` with `TMPDIR=<worktree>/data/tmp` and `ASSETRIZZ_ROOT=<main repo>/data/real-rigs`:
  **tests 299, pass 299, fail 0, duration ≈ 12 s** (log copied to `cache/moose-crossing/npm-test.log`).
  Note: an earlier full run while 8 render workers were saturating the machine showed a single file-level failure
  for `tests/render.test.mjs` (13.3 s); it passed standalone (6/6, 5.8 s) and the final clean full run passed 299/299.
- `node scripts/moose-crossing.mjs --check` → exit 0 (summary in section 1).
- `node scripts/moose-crossing.mjs --verify --out data/moose-crossing` → 31 episodes, 31 captions, 32 operations,
  189 slots, station ckmc-9 verified.
- `node scripts/moose-crossing.mjs --verify --base <live> --receipt cache/moose-crossing/install-receipt.json` →
  passed during install: 31 episodes deep-equal, 37 pack library items published, 6 forge fulfilled, universe
  20 profiles / 34 roster / 56 relationships (55 baseline + 1 canon) / 12 proposed + 1 published, 189/189 live slots
  verified, 1 persisted branch, live overlay active during window, follow-up override playable
  (`cache/moose-crossing/verify.json`).

## 7. Evidence files (gitignored, under `cache/moose-crossing/`)

- `install-receipt.json` — full API receipt (library, forge, network, universe, schedule audit, guide, viewer, interactive decision, canon, follow-up, API log).
- `verify.json` — `--verify` report against the live disposable server.
- `install-run.log` — harness + CLI output of the final install/verify run.
- `branch-ride-frame.png` — winning branch frame captured from `/api/tv/frame.png` during the overlay window.
- `server-data/` — snapshot of the disposable server data dir (`network.json`, `universe.json`, `audience.json`, `library.sqlite`, `universe-history.json`).
- `render/` — 31 MP4s, 31 `.manifest.json`, 31 `.srt`, 31 `-frame.png`, `render-summary.json`, `media-verify.json`.
- `npm-test.log` — full test run output.

## 8. Honest gaps and limitations

- **Not a 24-hour continuous original-programming schedule.** 189 weekly slots cover 435 of 10,080 weekly minutes;
  outside scheduled dayparts the engine plays the station playlist default loop (which is why the full-week XMLTV has
  2,569 loop-filler programmes). Sign-on 06:00, sign-off 00:05 and overnight standby 00:06 are explicit slots.
- **Follow-up placement is a one-off override, not a conditional slot.** The base engine has no conditional
  schedule slot; the installer adds the winner-matching follow-up at the next Friday 21:05 America/Toronto after the
  decision closes. It does not recur weekly and no automatic "next Friday" re-placement exists for later weeks.
  The Saturday 21:08 repeat of Casino Night in the weekly template will auto-arm a fresh decision poll whenever
  station ckmc-9 is live at that time (engine behaviour); only the effective branch's proposals publish, and already
  published canon is not rolled back.
- **Interactive evidence used `/api/audience/arm` with an 8-second window** (Tuesday 2026-12-22 local), not the
  scheduled Friday 20:00 airing with its 12-second window. The scheduled auto-arm code path and the zero-vote
  default (`cash`) / tie-break rules were not exercised live; the winning-branch overlay, canon publication and
  parent resume were.
- **Follow-up canon not published.** `canon-morning-ride` (and the other follow-up proposals) remain `proposed`
  because no audience poll was run on the follow-up airing; baseline events other than the winning branch likewise
  remain proposed by design.
- **1994 week vs. 2026 test clock.** The pack describes 28 Feb–6 Mar 1994, but the engine is weekly recurring and the
  install ran on 2026-12-22; the 7-day audit and XMLTV week cover 2026-12-28 → 2027-01-04 (same local slot pattern;
  no DST transition inside that week). DST safety comes from the IANA zone + local HH:MM representation, not from a
  live offset-change test. No 1994 system clock was simulated.
- **Rendering needed wardrobe assets beyond the pinned local snapshot.** The pinned `real-rigs` root passed catalogue
  validation but lacks 97 referenced wardrobe/accessory files; renders were produced with the same real rigs after
  the asset service cached those files from the public AssetRizz upstream into `data/moose-crossing/asset-cache`
  (298 files). Renders are silent (no audio track, voice off); non-speech sound cues were not implemented (showrunner
  brief `mc-sr-005`).
- **Backdrops are recontextualised engine sets.** Native Moose Crossing backdrops do not exist in the engine
  (brief `mc-sr-006`): Legion/arena use the banquet set (whose artwork still carries "The Gilded Spoon" lettering
  from the engine's shared scenery), the studio uses the studio/news set, the diner uses restaurant/cafe/kitchen
  sets, Quill's uses the apartment set. Character visuals are the real rig bases from the bible wardrobe, which
  includes non-human rigs (Percy robot, stocky bog-witch base for Fern/Hank/T-Bone/Marcel, alien cyclops for
  Lorraine/Simran) — consistent with the bible's tone rule that they are ordinary residents, though visually
  stylised. Station bug is text-only (`station.logo` in cues), no logo image/bug overlay token.
- **No independent visual/static-hold QA** of the 31 Moose MP4s (only sampled frame inspection and automated
  luma-variance/non-blank checks). The Wave 2 QA P1 concerns (static holds, crowded framing) were not re-measured
  for these renders; 8-way render concurrency produced transient FFmpeg memory failures and was reduced to 3.
- **Showrunner briefs remain future work** (`manifest.json` mc-sr-001…006): winner-aware scheduling is performed
  by the installer override, not an engine feature; Week 2 generation, winner-specific promo variation, the second
  "Double or Nothing" vote, non-speech sound design and native sets are not implemented.
- **Universe/library totals include seeded content.** A fresh server seeds pilot episodes and starter library
  items, so `/api/universe/state` lists 34 roster characters (20 Moose Crossing profiles were saved + seeded pilot
  casts) and the published library total is 196 after pack import (201 after forge). The pack's own contribution is
  37 library items, 20 profiles, 56 relationships, 13 proposed events and 6 forge requests.
- **CLI auth scope.** `--install` reads `TV_AGENT_TOKEN` for `/api/tv` calls, but audience operator actions
  (`/arm`, `/poll`, `/close`, `/cancel`) require operator (non-agent) access in `server/network.mjs`; install was
  run against an unauthenticated localhost operator port, not through an agent token.
