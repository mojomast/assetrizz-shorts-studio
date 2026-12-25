# Production Swarm

Runtime multi-agent orchestration for RizzTV Studio. A human still talks to one
Director. Behind that conversation, deterministic software schedules specialist
assignments, isolates artifacts, and records a durable event journal.

This directory is the Swarm Core contract. Specialists, observatory UI, and
Director integration should import these modules rather than inventing a second
scheduler.

## Modules

| File | Role |
| --- | --- |
| `lib/swarm/schema.mjs` | Production, Task, Artifact, Production Bible, `validateArtifact`, `createProductionBibleSlice` |
| `lib/swarm/scheduler.mjs` | DAG readiness, cycle detection, asset deduplication, revision invalidation, artifact merge |
| `lib/swarm/budgets.mjs` | Execution profiles, concurrency gates, 429 backoff, budget exhaustion |
| `lib/swarm/journal.mjs` | SQLite + JSONL event journal, cursor replay, SSE fan-out, sanitised reports, OTEL spans |
| `lib/swarm/store.mjs` | Atomic persistence under `data/swarm/` and restart recovery |
| `lib/swarm/plan.mjs` | Episode plan, per-scene dependencies, critical-path ranking, profiles |
| `lib/swarm/runner.mjs` | The pump, runs that can be superseded, landing results, reviews, edits |
| `lib/swarm/limiter.mjs` | Adaptive concurrency with recovery |
| `lib/swarm/edits.mjs`, `scene-doc.mjs` | Granular edits, undo, merges that protect human lines |
| `lib/swarm/live.mjs` | The `/live` snapshot and the current playable cut |
| `lib/swarm/demo-content.mjs` | Scripted stories for the demo provider |

Saves are batched (about every 120 ms while work runs) and written at once for
human edits, pauses, stops and shutdown. A crash can lose a fraction of a second
of machine work, which runs again; it does not lose an edit.

See [live-contract.md](live-contract.md) for the HTTP contract and
[benchmark.md](benchmark.md) for simulated before/after numbers.

## Safety defaults

- Speech synthesis stays disabled (`speechSynthesis: false`, `voice: "disabled"`).
- The language model is never the scheduler.
- Concurrency `1` is a fully supported sequential fallback.
- Approved artifacts survive budget stops and process restarts.

## Tests

```bash
node --test tests/swarm-live-engine.test.mjs tests/swarm-live-http.test.mjs
node --test test/swarm-scheduler.test.mjs test/swarm-recovery-budgets.test.mjs
npm test
```

Acceptance coverage in this core drop: B, C, D, E, F, G, H, K, N.

See [architecture.md](architecture.md), [baseline.md](baseline.md) and [ledger.md](ledger.md).
