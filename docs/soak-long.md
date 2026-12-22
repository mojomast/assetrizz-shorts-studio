# Long-running broadcast soak

`scripts/soak-long.mjs` extends the browser playout soak with measured duration, periodic JSON checkpoints,
resume totals, interruption/fault classification, station/segment continuity, draw/RAF gaps, hidden-page
and context-loss counts, CPU/RSS/disk sampling and multi-viewer support. `scripts/ops-experiments.mjs`
contains disposable-instance recovery experiments (server restart, encoder failure, schedule change,
missing render, interrupted job, provider unavailable, station switch).

## Measured one-hour browser soak (2026-12-22)

Isolated detached run on `DATA_DIR=data/soak-long-3`, ports 18950/18951, started 07:33:53 local for
3,600 s. Log: `cache/soak-long-3-3600.log` (gitignored). Result:

- elapsed **3,600,337 ms** (60.0 min), `samplingOK: true`, `drawingOK: true`, **errors: []**
- **72,012** canvas draws, 0 hidden, 0 context losses; max draw gap **75 ms**, max RAF gap **64 ms**
- 3 stations/segments (Harbor One, Signal News, Field Notes), each ~2,366–2,372 samples with
  2,365–2,371 pixel changes, 224–243 dialogue changes, 16–17 progress wraps, max static **521 ms**
- initial accelerated schedule sweep: 10 stations, 85,109 slots, 35 mixed episodes / 8,490 slots

This is a genuine one-hour browser soak, **not** a 24-hour run. The server process was stopped after the
client completed. A 24-hour soak remains an open acceptance item; use a detached process and isolated
data directory, and do not reuse interrupted logs as evidence.

## Short enhanced soak and checkpoint/resume verification (2026-12-22)

Isolated disposable instance in this worktree: `DATA_DIR=data/soak-short-1`, operator port 18970, viewer
port 18971 (not the 24h soak ports 18960/18961 or `data/soak-24h-1`). Provider keys were absent, voice
disabled, `TMPDIR=data/tmp`, `ASSETRIZZ_ROOT` outside the worktree. HLS `ch1` was started before the run
so the HLS monitor had a running station to observe.

```powershell
# detached server: DATA_DIR=...\data\soak-short-1, PORT=18970, VIEWER_PORT=18971, HOSTS=127.0.0.1
# then POST /api/hls/start {"stationId":"ch1"}
node scripts/soak-long.mjs http://127.0.0.1:18971/ --duration 180 --out cache\soak-ops-180 `
  --hls-station auto --data-dir data\soak-short-1 --server-pid 15016 --rotate-seconds 60 `
  --sample-ms 500 --checkpoint-ms 5000
```

Result: **PASS**, elapsed **180,038 ms** (180 s requested), 36 checkpoints (checkpoint span 174.553 s,
wall span 181.664 s), **0 unexpected errors**, 0 errors during injected faults. Artifacts are under
`cache/soak-ops-180/` (gitignored: `summary.json`, `summary.md`, `checkpoints.jsonl`, `run.json`).

- Sampling: max Node gap **1,101 ms**, max page gap **1,102 ms**, max readback **36 ms**
  (`samplingOK: true`)
- Drawing: **4,247 draws**, max draw gap **89 ms**, max rAF gap **86 ms**, hidden 0, context losses 0
  (`drawingOK: true`)
- Playback: 349 samples / 349 live, 346 pixel changes, 36 dialogue changes, 3 progress wraps, 2 station
  switches (`01 · Harbor One → 02 · Signal News → 03 · Field Notes`), 3 program transitions, max static
  **1,101 ms**, page heap 4.7 MB (403 nodes, 72 listeners, 1 document)
- Station segments: Harbor One 117 samples / 116 pixel changes / max static 1,074 ms; Signal News
  117 / 116 / 1,101 ms; Field Notes 115 / 114 / 890 ms
- Process/disk: harness max CPU 2.29%, max RSS 131.0 MB; server sampler 36 samples, RSS 113.6–121.6 MB,
  max CPU 3.56%; `DATA_DIR` 85.0 KiB → 85.0 KiB (16 files), renders 0 B, asset cache 0 B, 48,048 MiB free
  disk at the end
- HLS `ch1`: 37 polls, 36 segments observed, sequence `1797948936019 → 1797948936116`, restarts 0 → 0,
  stall count 0, max publication age 1,963 ms, min window 15.55 s, stale samples 0, HTTP errors 0,
  continuity failures 0, `continuityOk: true`, `windowOk: true`

### Interrupt and resume check

A separate output directory (`cache/soak-ops-resume`) on the same disposable server:

```powershell
# run 1 intended for 60 s; after 3 checkpoints the process tree was killed (taskkill /PID <pid> /T /F)
node scripts/soak-long.mjs http://127.0.0.1:18971/ --duration 60 --out cache\soak-ops-resume `
  --hls-station auto --data-dir data\soak-short-1 --rotate-seconds 0 --sample-ms 500 --checkpoint-ms 3000
node scripts/soak-long.mjs --summarize cache\soak-ops-resume          # exit 1
node scripts/soak-long.mjs --resume cache\soak-ops-resume --duration 20  # exit 1 aggregate; run 2 passes
```

- Run 1 (`mxysilyd-vbb0kb`): 1 `run_start`, 3 checkpoints (seq 0–2, 3,038 → 9,118 ms), **no `run_end`**.
  `--summarize` reported `interrupted: true`, `completed: false`, verdict **FAIL** — `run has no run_end
  record (interrupted)` — measured **9.118 s** (lower bound from the last checkpoint).
- Resume run 2 (`mxysj1p0-5owh74`) appended to the same `checkpoints.jsonl`, restoring URL/options from
  `run.json`: 7 checkpoints (seq 0–6, 3,063 → 20,296 ms), `run_end` `completed: true`, measured
  **20.296 s**, verdict **pass**; max Node/page gap 536/514 ms, max readback 47 ms, 478 draws, max draw
  gap 118 ms, max rAF gap 117 ms, 40 pixel changes, 4 dialogue changes, 1 progress wrap, 1 program
  transition, max static 536 ms, page heap 3.3 MB; HLS 8 polls / 8 segments, sequence
  `1797948936139 → 1797948936156`, min window 16 s, max publication age 1,489 ms, 0 continuity failures
  and 0 HTTP errors.
- Aggregate after resume: 2 runs, total measured **29.414 s**, longest continuous **20.296 s**, wall span
  42.511 s, `interrupted: true`, `completed: false`, overall verdict **FAIL** because run 1 has no
  `run_end`. This is intentional (interrupted runs are never silently counted as completed) and the log
  keeps both runs (`run1: run_start + 3 checkpoints`; `run2: run_start + 7 checkpoints + run_end`). The
  cumulative total is not a continuous 29.4 s run; `longestContinuousSeconds` is the honest figure.

### Limits and notes

- Neither measurement is a 24-hour soak or evidence for 24-hour acceptance; 24 h remains open.
- The host was shared with other detached soaks. The 1.1 s maximum sampling gap is below the 2 s failure
  threshold but higher than the earlier one-hour run's 570 ms.
- `--rotate-seconds 60` produced only ~60 s per station; this is a continuity smoke test, not a
  multi-hour per-station dwell test.
- Server CPU/RSS is sampled through PowerShell at each checkpoint (~5 s cadence; the first CPU% sample
  is null by construction); harness CPU/RSS is measured in-process. Free disk reflects host activity.
- No injected faults were used in these measured runs; `--faults` / `--fault-file` parsing and summary
  classification are covered by unit tests only.
- No `soak-long.mjs` code bug was found in these runs. The harness depends on the viewer allowlist fix in
  `server.mjs` (without `/lib/performance.mjs` and `/core/rig-animation.mjs`, `#dialogue.sr` never
  appears and startup times out).

