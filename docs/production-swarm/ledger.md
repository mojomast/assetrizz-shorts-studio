# Production Swarm implementation ledger

Updated: 2026-12-23. Branch: `cursor/production-swarm-core-6f01`.
Base: `main` @ `fd4aa63` (PR #9).

This ledger separates **runtime production workers** (inside RizzTV) from
**development agents** (building the software). Counts below are not inflated.

## Runtime architecture

Swarm Core is a library, not yet wired into `server.mjs` or the Create UI.
Feature flag for later integration: `production.featureFlags.productionSwarm`.
Sequential fallback: `resolveProfile(..., { concurrency: 1 })`.

Implemented runtime pieces:

- Persistent Production / Task / Artifact / Bible contracts
- Deterministic DAG scheduler with cycle detection
- Single-request missing-asset deduplication
- Revision invalidation and stale-artifact rejection
- Execution profiles and adaptive 429 handling
- Durable SQLite/JSONL journal and restart recovery
- Speech synthesis remains disabled

## Development agents (this drop)

| Agent | Scope | Status |
| --- | --- | --- |
| Swarm Core | S01 schema, S02 scheduler, S04 budgets, S05 artifacts, S06 journal, S14 budgets/instrumentation contracts, S15 recovery | this PR |

Other workstreams (specialists runtime, observatory UI, Director integration,
benchmarks) are outside this file ownership and are not claimed here.

## Runtime specialist roles

Logical roles are named in the schema (`ROLES`). This core instantiates them as
task records only. It does not start a model process per role.

Roles present in `planSceneProduction`: executive director, showrunner, head
writer, casting director, art director, prop artist, blocking director,
animator, cinematographer, sound designer, continuity supervisor, visual
reviewer, editor, technical reviewer.

## Demonstrated concurrency

Fixture scheduler tests (no live model):

- TEST E starts `s1-animation` and `s2-animation` together (`snapshotConcurrency.count >= 2`).
- TEST B releases three blocking consumers after one asset publication.
- Scene `s1-preview` completes while `s2-assemble` is unfinished.

These are deterministic software demonstrations, not paid inference.

## Performance

See [baseline.md](baseline.md). Mock showrunner wall time: 23 ms, 11 sequential
calls. No real-model speedup is claimed.

## Failure recovery

- TEST C: late cast artifact rejected after human revision.
- TEST E: failed animator does not stop the sibling scene; independent retry succeeds.
- TEST F: repeated 429 reduces concurrency to 1 with bounded backoff.
- TEST G: token/cost exhaustion pauses and keeps approved artifacts.
- TEST H: restart marks interrupted tasks retrying and preserves approved work.

## Limitations

- Not yet mounted on HTTP/SSE routes or the Create workspace.
- No live observatory UI in this PR.
- No authorized DeepSeek episode run in this PR.
- Default `planSceneProduction` is a reference DAG for tests and later specialists.

## Next work

1. Specialist executors that submit artifacts against these contracts.
2. Observatory views over `readEventsSince` / `subscribe`.
3. Director integration behind a feature flag, sequential path preserved.
4. Authorized provider benchmark (Test M) after integration.
