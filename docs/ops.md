# Broadcast operations and reliability

This workstream adds operator-facing inventory, safe retention, XMLTV validation, weekly programming
generation, HLS health/validation and long-soak instrumentation. All routes are loopback/operator-only.

## API wiring

`server/inventory.mjs` exports `createOps(dataDir, getNetwork, renderer, factory)` and `OPS_COMMANDS`.
Wire it from `server/network.mjs` before the generic TV routes:

```js
import { createOps } from './inventory.mjs';
const ops = createOps(dir, () => network, renderer, factory);
// inside the TV request handler, after operator/auth resolution:
if (url.pathname.startsWith('/api/ops/')) return await ops(req, res, url, body, operator);
```

Also allow `/api/ops/` through the TV route regex in `server.mjs`. The handler rejects non-loopback
requests, forwarded headers and non-operator callers with 403.

Routes:

- `GET /api/ops/commands` — command discovery.
- `GET /api/ops/inventory` — station readiness, render/factory inventory, retention dry-run and library usage.
- `POST /api/ops/inventory/prune` — dry-run by default; `{dryRun:false, policy?}` applies safe retention.
- `GET /api/ops/library` — SQLite library usage.
- `POST /api/ops/library/cleanup` — draft-only cleanup; immutable published/deprecated rows are rejected.
- `GET /api/ops/guide/validate?from=&to=` — XMLTV structural validation (window limited to 31 days).

## HLS and schedule hardening

`server/hls.mjs` and `public/hls.mjs` expose playlist validation, multi-station health and auto-resume
intent; `lib/hls-validate.mjs` checks media/discontinuity sequence, target duration, window size and
timestamp continuity. `lib/programming-plan.mjs` expands 7-day dayparts, rerun rotations and bumpers into
`normalizeProgramming()` slots, including DST-safe local times. `lib/xmltv.mjs` validates generated guides
structurally (root/channels/programmes, date formats, ordering, overlap) with linear-time parsing.

## Tests and limits

`tests/ops-reliability.test.mjs` covers inventory/retention, library cleanup, ops API guards, XMLTV,
weekly programming/DST, HLS validation/health and soak summaries (10 tests). The ops UI (`public/ops.html`)
is a read-only operator view; it is not yet linked from the main navigation. Disruptive recovery
experiments are scripted in `scripts/ops-experiments.mjs` and must run on disposable data directories.
