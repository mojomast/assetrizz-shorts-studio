# Broadcast operations and reliability

This workstream adds operator-facing inventory, safe retention, XMLTV validation, weekly programming
generation, HLS health/validation and long-soak instrumentation. All routes are loopback/operator-only.

## API wiring

`server/network.mjs` creates `createOps(dir, get, renderer, factory)` and forwards `/api/ops/*` after
body parsing and operator resolution; `server.mjs` routes `/api/ops/` through the TV handler
(`/^\/api\/(tv|recipes|voice|universe|audience|factory|autopilot|hls|ops|showrunner)(\/|$)/`). The
handler rejects non-loopback requests, `Forwarded`/`X-Forwarded-For` headers and non-operator callers
(viewer port or agent token) with 403.

Routes:

- `GET /api/ops/commands` — command discovery (8 entries).
- `GET /api/ops/inventory` — station readiness, render/factory inventory, retention dry-run and library
  usage.
- `POST /api/ops/inventory/prune` — dry-run by default; `{dryRun:false, policy?}` applies safe retention;
  unknown fields return 400.
- `GET /api/ops/library` — SQLite library usage.
- `POST /api/ops/library/cleanup` — draft-only cleanup; immutable published/deprecated rows are rejected
  with 409.
- `GET /api/ops/guide/validate?from=&to=` — XMLTV structural validation (window limited to 31 days;
  invalid/inverted windows return 400).

## Verified HTTP evidence (2026-12-22)

Exercised over real HTTP on a disposable server (`scripts/ops-experiments.mjs`, experiment
`inventory-retention`, 32/32 checks; report in gitignored `cache/ops-experiments/final-2026-12-22c/`):

- Guards: viewer-port inventory/commands/prune → 403; `X-Forwarded-For`, `Forwarded` and invalid agent
  bearer → 403. Commands route lists all 8 commands.
- Prune: dry-run selected only the unreferenced render and left both files on disk; apply deleted only
  that render (138,304 bytes freed); referenced render stayed (`readyToAir: 1`, score 52); repeat apply
  deleted 0.
- Library: 159 published rows / 335,872 bytes. Draft `ops-draft@0.1.0` created over HTTP; cleanup dry-run
  returned 1 candidate/0 deleted/drafts 1; apply deleted 1 and moved revision to 2; repeat deleted 0;
  deleting published `apartment-night-game-night@1.0.0` returned 409.
- Guide: `/api/ops/guide/validate` (6 h) returned `ok: true` with 10 channels and 24,352 programmes
  (3,600,196 XML bytes); inverted and 32-day windows returned 400; served `/api/tv/guide.xml` validated
  structurally with 10 channels / 4,063 programmes.
- Regression coverage: `tests/ops-reliability.test.mjs` includes a live disposable-server test for the
  same viewer-module and ops-route/guard surface.

`docs/ops-experiments.md` records the full recovery experiment suite: 9/9 experiments and 116/116 checks
(server restart, encoder kill, schedule change, missing render, fallback/disabled station, interrupted
render, provider unavailable, station switch, ops HTTP routes) with exact commands and limits.

## HLS, viewer and schedule hardening

- `server/hls.mjs` / `lib/hls-validate.mjs` expose playlist validation, multi-station health and
  auto-resume intent. `lib/hls-validate.mjs` checks media/discontinuity sequence, target duration,
  window size and timestamp continuity. `server/hls.mjs` ignores the live-window invariant while retained
  segments total less than 3× target duration (and during the 8 s start grace), so a slow start or encoder
  kill is not misreported as a continuity error. Verified by the `encoder-kill` experiment (2 ffmpeg
  children killed, restarts `0 → 2`, sequence continues with a valid 47,188-byte segment,
  `continuityErrors: 0`, `continuityOk: true`, `/api/hls/health` ok) and a dedicated regression test.
- Viewer allowlist: `server.mjs` now serves `/lib/performance.mjs`, `/lib/vector-art.mjs` and
  `/core/rig-animation.mjs` to the watch page. At base `49ede05` these 404'd, `drawFrame` threw and
  playout silently degraded to static accessible text; adding them restored animation and unblocked the
  browser experiments and soak.
- `lib/programming-plan.mjs` expands 7-day dayparts, rerun rotations and bumpers into
  `normalizeProgramming()` slots, including DST-safe local times (library-only; no HTTP route yet).
- `lib/xmltv.mjs` structurally validates generated guides (root/channels/programmes, date formats,
  ordering, overlap) with linear-time parsing. It is a structural checker, not a full XMLTV DTD/XSD
  validator.

## Tests and limits

`tests/ops-reliability.test.mjs` has 12 tests covering inventory/retention, library cleanup, ops API
guards, XMLTV, weekly programming/DST, HLS validation/health, soak summaries, live disposable-server
viewer modules + guarded ops HTTP routes, and the HLS startup live-window regression. Full `npm test`
with `TMPDIR=data/tmp` and `ASSETRIZZ_ROOT=<real-rigs>`: **296 tests, 296 pass, 0 fail** (17.5 s). One
earlier full parallel run under heavy external soak load showed transient failures in unrelated
`perf-render`/`flagships`/`rig-media` tests; each passed standalone and the final full run passed
completely.

Remaining gaps:

- `public/ops.html`/`public/ops.mjs` (read-only operator view with explicit apply confirmation) is not
  linked from the main navigation and was not browser-tested here.
- The 24-hour soak remains open; measured evidence covers a one-hour run and a 180-second enhanced run
  (`docs/soak-long.md`), not 24 hours.
- Ops authorization is loopback + operator-session scoping only (a same-origin check applies when an
  `Origin` header is present, and forwarded headers are rejected); there is no separate operator account
  or persistent audit trail for prune/cleanup calls beyond request responses/experiment reports.
- Destructive actions are explicit only; nothing runs automatically on startup and there is no
  trash/restore for deleted renders or library drafts.
- Weekly programming generation is available as a library helper only; there is no HTTP endpoint for it.
