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

## Safety defaults

- Speech synthesis stays disabled (`speechSynthesis: false`, `voice: "disabled"`).
- The language model is never the scheduler.
- Concurrency `1` is a fully supported sequential fallback.
- Approved artifacts survive budget stops and process restarts.

## Tests

```bash
node --test test/swarm-scheduler.test.mjs test/swarm-recovery-budgets.test.mjs
npm test
```

Acceptance coverage in this core drop: B, C, D, E, F, G, H, K, N.

See [architecture.md](architecture.md), [baseline.md](baseline.md) and [ledger.md](ledger.md).
