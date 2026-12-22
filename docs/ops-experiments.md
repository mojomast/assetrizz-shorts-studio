# Ops recovery experiments — measured results (2026-12-22)

`scripts/ops-experiments.mjs` boots disposable RizzTV servers (fresh `DATA_DIR` under
`cache/ops-experiments/<run>/<experiment>/data`, OS-assigned loopback ports), drives real HTTP/browser
playout, and records every check and its evidence in `report.json` / `report.md`. It never touches the
main checkout's soak ports (18960/18961) or data. No provider keys are configured and voice stays
disabled.

## Exact command

PowerShell from the worktree root (replace the run directory to keep a new report):

```powershell
npm ci --include=optional
New-Item -ItemType Directory -Force data\tmp | Out-Null
$env:TMPDIR = (Resolve-Path data\tmp).Path
$env:TMP = $env:TMPDIR; $env:TEMP = $env:TMPDIR
$env:ASSETRIZZ_ROOT = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\real-rigs'
$env:PLAYWRIGHT_MODULE = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify\node_modules\playwright-core\index.mjs'
$env:CHROMIUM_PATH = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\browsers\chromium-1260\chrome-win64\chrome.exe'
node scripts/ops-experiments.mjs --out cache\ops-experiments\final-2026-12-22c
```

`--only name[,name]` runs a subset. Report artifacts are under `cache/ops-experiments/final-2026-12-22c/`
(gitignored).

## Outcome — 9/9 experiments passed, 116/116 checks

Generated 2026-12-22T14:32:49Z · Node v26.8.1 · win32 · Chromium 161.0.8219.4. Total elapsed
~60 s on a host also running detached soaks.

| Experiment | Status | Time | Checks | Measured evidence |
| --- | --- | ---: | ---: | --- |
| `hls-server-restart` | pass | 6.9 s | 11/11 | Server stopped and restarted on the same ports during playout. Viewer showed `Playing the last available schedule. Reconnecting…` during the outage (3 expected connection-refused polls) and recovered live without reload. HLS auto-resumed without POST (`autoStart: true`), sequence `1797949912045 → 1797949916099`, valid 47,188-byte MPEG-TS segments before and after; `stop` cleared auto-resume intent. |
| `encoder-kill` | pass | 11.3 s | 6/6 | Killed two live ffmpeg children of the server (`58796`, `33152`). Supervisor restarted the station (`restarts 0 → 2`, `stallCount 0`), sequence `…918842 → …918844`, valid 47,188-byte segment, `continuityErrors: 0`, `continuityOk: true`, `/api/hls/health` `ok: true`, `/api/tv` responsive. |
| `schedule-change` | pass | 4.1 s | 11/11 | Mid-slot programming override saved (`revision 0 → 1`, episode `pier-launch` “The night the pier rang”). Viewer switched title mid-slot without reload (tune event fired) and returned to the playlist episode after restore. HLS kept publishing (`…930643 → …930644`). Guide XML validated (515 programmes) and `/api/ops/guide/validate` accepted it. No page/HTTP errors. |
| `missing-render` | pass | 5.0 s | 17/17 | Fresh station inventory: `readyToAir 0`, fallback card counted. Browser played episode data without a render. HLS used the station-break fallback, then promoted a verified 137,074-byte MP4 render (`readyToAir 1`; schedule health `29 → 52`; referenced render kept by retention). Tampering with the MP4 reverted HLS to fallback and dropped inventory to `readyToAir 0` / health `13`. Ops inventory read over real HTTP. |
| `fallback-disabled` | pass | 6.5 s | 15/15 | HLS ran the fallback card with empty render inventory. Disabling the station mid-playout stopped its encoder, reported it in `disabledStations` with `autoStart: true`, returned 404 for media/start and omitted it from the viewer snapshot. Re-enabling auto-resumed without POST. Emptying the playlist kept HLS on the break card while the browser showed `Off air`; restoring the playlist recovered live playout. |
| `interrupted-render` | pass | 12.0 s | 6/6 | 6-second 1080p30 render job observed `running`, then the server was killed and restarted on the same `DATA_DIR`. Job came back as `running` with `attempts: 2`, completed in 10,386 ms, produced a downloadable 1,033,846-byte `ftyp` MP4, attempts within the 3-attempt budget, `error: null`. |
| `ai-unavailable` | pass | 3.1 s | 7/7 | No provider keys (`keyConfigured: false`). `/api/chat` returned SSE `200` with `event: error` / `No API key configured for OpenAI…` (261 bytes), no 500, no secret-shaped token, `/api/health` still `ok`. HLS kept publishing (`…957961 → …957962`) and served a valid segment. |
| `station-switch` | pass | 3.1 s | 11/11 | Two concurrent viewers live; first viewer switched `01 · Harbor One → 02 · Signal News → 03 · Field Notes` while the second stayed on its station. Two-encoder capacity enforced (third station `409`), stopping freed a slot, `ch3` started and served a valid 47,000-byte segment (`…962869`). Final status: 2 running, 0 stale, 0 continuity errors. |
| `inventory-retention` | pass | 5.1 s | 32/32 | All ops routes exercised over real HTTP (see below): commands/inventory/prune dry-run+apply+idempotency, library draft cleanup dry-run/apply/immutable 409, guide validation and served `guide.xml`. |

### Ops HTTP evidence (`inventory-retention`)

- Guard rejections (real sockets): viewer port on `/api/ops/inventory`, `/api/ops/commands`,
  `/api/ops/inventory/prune` → **403**; `X-Forwarded-For` and `Forwarded` on the operator port → **403**;
  invalid bearer token → **403**. `GET /api/ops/commands` returns 8 command entries.
- `POST /api/ops/inventory/prune` unknown body field → **400**. Dry-run selected only the unreferenced
  render (`ops-drop`, job `f6fd5285-0636-40ff-95c5-61a8029367fc`), left files on disk, and apply deleted
  only that render (`.mp4` + `.json`, 138,304 bytes freed). Referenced `ops-keep` render
  (`529f52cb-8601-4fd4-b274-372fe5ad14b9`) stayed (`readyToAir 1`, score 52); repeat apply deleted 0.
- Library: 159 published rows / 335,872 bytes. Created draft `ops-draft@0.1.0` via `POST /api/tv/library`;
  cleanup dry-run returned 1 candidate, 0 deleted, `usage.drafts: 1`; apply deleted 1 and moved revision
  to 2 (`drafts: 0`); repeat deleted 0; `allDrafts` dry-run then returned 0 candidates; attempting to
  delete published `apartment-night-game-night@1.0.0` returned **409**.
- Guide validation (6 h window): 10 channels, 24,352 programmes, 3,600,196 XML bytes; inverted window and
  32-day window both **400**. Served `/api/tv/guide.xml` validated with 10 channels / 4,063 programmes.

## Failures found and fixed

1. **Experiments could not run at all** — every experiment called `checks.check(...)`, but the runner
   exposes `check(...)` and an array `checks`. Fixed to callable `check` (`41420da`).
2. **Retention experiment policy was under-specified** — with default `keepLatestPerEpisode`/`Station: 1`
   the newest unreferenced render is soft-kept as “latest”, so `maxAgeDays: 0` alone correctly selected
   nothing. The experiment now sets both latest-N values to 0 explicitly so it tests age expiration of an
   unreferenced render (`41420da`).
3. **Viewer animation modules 404'd at base `49ede05`** — `server.mjs`'s viewer allowlist omitted
   `/lib/performance.mjs`, `/lib/vector-art.mjs` and `/core/rig-animation.mjs`; `drawFrame` threw, the
   watch page fell back to static accessible text, `#dialogue.sr` was never set, and every browser
   experiment/soak timed out. Added the modules to the allowlist (`0969676`); verified with the live
   viewer-module test.
4. **False HLS continuity error after slow start / encoder kill** — `server/hls.mjs` only ignored the
   live-window check for 8 s after start. With fewer than 3 target durations published (e.g. two encoder
   kills delay segment 2 past 8 s), validation reported `Live window 4.000s is shorter than 3× target
   duration (6s)` and `continuityOk: false` even though the playlist was valid. The check is now skipped
   while retained segments total less than 3× target duration (and during the 8 s grace), fixing
   `encoder-kill` (`continuityErrors: 1 → 0`) and covered by a regression test (`0969676`, `737df68`).
5. **Harness reliability bugs**:
   - Restart experiment chose new random ports, so the existing browser page could never reconnect; it
     now reuses the original ports, and only connection-refused failures inside the deliberate outage
     window are exempted from the “no HTTP failures” check (`0969676`).
   - Windows WMI process snapshots took ~1 s, missing ffmpeg children that live a few hundred ms; replaced
     with a single persistent PowerShell process using a Toolhelp32 snapshot + kill (`0969676`).
   - Ops checks used the in-process handler; they now call real HTTP routes on the disposable server, and
     the experiment title reflects that (`737df68`).
   - One earlier full run hit a transient keep-alive `fetch failed` under host load; idempotent GETs now
     retry once on socket-reset errors and report the underlying cause (`737df68`).

Observed progression across runs (gitignored): `run-1` 3 pass / 6 fail (script bug + viewer 404 + kill
polling), `run-2` 7/2 (port reuse + HLS window), `run-3` 8/1 (expected outage failures). After adding real
HTTP coverage, `final-2026-12-22b` passed 9/9, while an intermediate run `final-2026-12-22` hit one
transient keep-alive `fetch failed` (8/9). After the GET retry hardening, `final-2026-12-22c` passed 9/9
(116/116 checks).

## Limits

- Windows-specific process-kill helper uses PowerShell + Toolhelp32; POSIX falls back to `pgrep -P`.
- Browser experiments require Playwright/Chromium (`PLAYWRIGHT_MODULE`, `CHROMIUM_PATH`); if Playwright
  cannot launch, browser checks are omitted and the script reports `browserAvailable: false` rather than
  claiming browser coverage. HLS/render experiments need ffmpeg/ffprobe/canvas (optional dependency).
- The provider scenario only verifies the no-key failure path; no paid provider calls are made.
- Experiments use disposable loopback servers and do not prove 24-hour durability, multi-host failover,
  disk-full recovery, or operator UI behaviour (`public/ops.html` is not exercised here).
- Guide validation is structural XMLTV checking, not a full DTD/XSD validator.
