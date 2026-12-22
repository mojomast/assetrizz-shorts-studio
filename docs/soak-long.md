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
