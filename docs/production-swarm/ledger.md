# Production Swarm implementation ledger

Updated: 2026-12-23. Branch: `cursor/wave2-integration-verification-f1d4`.
Base: `main` @ `fd4aa636f0569d82085111ee6c005446a36c64c1` (PR #9).

This ledger separates **runtime production workers** (inside RizzTV) from
**development / coding agents** (building the software). Counts below are not
inflated. Fixture timings are not real-model measurements.

## Integrated Wave 1 + Wave 2 architecture

Wave 1 landed seven non-overlapping feature branches. Wave 2 merged them onto
this integration branch and wired the shared seams:

| Seam | Role |
| --- | --- |
| `server.mjs` | Durable swarm runtime under `DATA_DIR/swarm`, `/api/swarm/*`, health flags |
| `server/swarm-runtime.mjs` | Store, journal, scheduler, specialist runner, observatory API adapters |
| `server/conversation-engine.mjs` | Creative intent, casting, cinematography/sets/props via scene builder, visual QA, optional conversation swarm |
| `public/index.html`, `public/app.mjs` | Observatory link; Clear Chat 409 path preserved |
| `lib/swarm/*` | Schema, scheduler, store, journal, specialists, runner, observatory API |

Feature flags (defaults):

- `productionSwarmEnabled: true` — `/api/swarm/*` is live
- `conversationSwarmEnabled: false` — conversational produce/revise stays sequential unless opted in
- `productionSwarmConcurrency: 3` — `concurrency: 1` is the sequential fallback
- `productionSwarmLive: false` — fixture provider unless live inference is explicitly requested
- `voiceEnabled: false` — speech synthesis stays disabled

Live `/api/swarm/*` uses the real SQLite/JSON store, event journal, DAG
scheduler and specialist runner. It is not the in-memory demo adapter.
HTTP start runs in the background so the observatory can watch a production.
A mid-production pivot pauses, waits for the in-flight pump to drain, bumps
revision, requeues incomplete work at the new revision, and resumes.

## Development / coding agents (not runtime specialists)

These are software-building workstreams. They are not processes inside a
production.

| Agent | Wave 1 PR | Scope |
| --- | --- | --- |
| Team A | #10 | Director intelligence, creative intent, writing quality |
| Team B | #14 | Character performance, casting, real-rigs fixture |
| Team C+D | #12 | Cinematography, art direction, sets, procedural SVG props |
| Team E | #11 | Production audio, visual QA, benchmarks |
| Swarm Core | #15 | Store, DAG scheduler, bible, artifacts, journal |
| Swarm Specialists | #13 | 17 specialist roles, model router, adaptive concurrency, revision swarms |
| Observatory UI | #16 | Live observatory UI and SSE API |
| Wave 2 integration | this PR | Merge, seam wiring, acceptance A–L & N, fixture benchmarks |

## Runtime specialist roles

A live production instantiates these 17 logical roles as scheduled tasks.
They are not coding agents and they are not permanently running processes.

1. executive_director
2. showrunner
3. head_writer
4. script_editor
5. casting_director
6. art_director
7. set_designer
8. prop_artist
9. blocking_director
10. animator
11. cinematographer
12. graphics_designer
13. sound_designer
14. continuity_supervisor
15. visual_reviewer
16. editor
17. technical_reviewer

The language model is never the scheduler. Speech synthesis stays disabled.

## Verification (this integration)

| Suite | Result |
| --- | --- |
| `npm test` | **588 tests, 588 pass, 0 fail, 0 skipped** (includes Wave 3 renderer and Swarm regressions) |
| `test/swarm-integration-acceptance.test.mjs` | **13 tests, 13 pass, 0 fail, 0 skipped** (A–L and N) |
| Duplicate `test/` vs `tests/` files | `npm test` discovers `tests/*.test.mjs` only; `tests/` wrappers re-export `test/` so each case runs once |

### Swarm Acceptance Tests A–L and N

All of the following ran against the wired `server.mjs` + durable store +
journal + scheduler + specialist runner + SSE API, with `TV_SWARM_FIXTURE=1`.

| Test | Result | Evidence |
| --- | --- | --- |
| A Parallel multi-scene production | PASS | Overlapping task windows, `maxConcurrent >= 2`, playable episode, voice off |
| B Shared missing prop | PASS | Exactly one `asset-lantern` task; dependents released after publication |
| C Human interruption / pivot | PASS | Revision increments; unaffected completed work preserved; production continues |
| D Selective scene regeneration | PASS | Scene 3 rebuilt; other approved scenes preserved |
| E Failure isolation | PASS | Failed animator retries; sibling scene continues |
| F Provider 429 throttling | PASS | Rate-limit count recorded; adaptive concurrency stays bounded |
| G Budget exhaustion | PASS | Graceful stop; completed work retained |
| H Restart recovery | PASS | Durable completed tasks survive store reopen; resume does not duplicate |
| I Observatory SSE | PASS | Two clients, identical ordered events, cursor / Last-Event-ID replay, sanitized payloads |
| J Creative consistency | PASS | Stable character IDs, shared lantern asset, bible continuity |
| K Sequential fallback | PASS | `concurrency: 1` completes; `maxConcurrent` is 1 |
| L Compound revision | PASS | Independent changes run concurrently with one undo boundary |
| N No voice provider | PASS | Health, production, episode metadata and observatory work with speech synthesis disabled |

## Wave 1 live DeepSeek sequential baseline (pre-Swarm)

Recorded from live Flagship Productions A–C against `main` (`fd4aa63`) on
`moltussy-1:8795` using live `opencode-go:deepseek-v4.1-flash`. These are
real sequential generation / render / cost numbers, not fixture timings.
Zero truncations were observed. Cost stayed in the `$0.034–$0.042` band.

| Production | Title | Gen time | Render time | Cost |
| --- | --- | ---: | ---: | ---: |
| A | Opening Night | 281.7s | 236.6s | $0.035 |
| B | Eleven Forty-Seven | 646.9s | 244.9s | $0.042 |
| C | The Town That Disappeared | 343.6s | 177.4s | $0.034 |

These runs also exposed six systemic visual / production defects (hero props
collapsing to crates, camera head-cropping, a two-character cast cap, missing
domain sets, stiff A-poses, and speaker-chyron metadata leaks). The Wave 2
integration branch records the repairs and regression coverage for those
defects. Live Wave 2 inspection of Flagship D, Flagship E, Flagship B v2, the
6th Holdout, and Swarm Acceptance Test M then found canvas cream-card props,
street-set fallbacks, head-cropped cameras, overlap/clue QA gaps, chyron
mid-phrase cuts, thriller-as-comedy tags, telemetry over-counting, and Swarm
parser / empty-payload / assembly / DAG-size issues. Those Wave 3 repairs are
on this branch.

## Sequential vs parallel fixture benchmark

Command: `node scripts/swarm-benchmark.mjs`

These numbers are **fixture benchmarks** with controlled mock latency
(`delayMs: 10`). They measure scheduler overlap only. They are **not**
real-model measurements and do not claim DeepSeek or other live-provider
speedup. `encodeTimeMs` is 0 because this fixture path records generation
metadata and does not run FFmpeg encode.

Disclaimer from the report: *Deterministic fixture benchmark. Do not claim
real-model speed improvements from these mock delays.*

Matched brief: five-scene Lantern Bay diner comedy. Provider: fixture.
`claimRealModelSpeedup: false`. All modes produced a playable episode with
voice disabled.

| Mode | Wall time (ms) | Generation time (ms) | Encode time (ms) | Max concurrent | Playable |
| --- | ---: | ---: | ---: | ---: | --- |
| concurrency 1 | 847 | 590 | 0 | 1 | yes |
| concurrency 2 | 479 | 588 | 0 | 2 | yes |
| concurrency 4 | 332 | 671 | 0 | 4 | yes |
| concurrency 8 | 316 | 1263 | 0 | 8 | yes |
| adaptive | 333 | 680 | 0 | 4 | yes |

Wall time falls as concurrency rises from 1 → 4. Concurrency 8 does not beat
4 on this fixture DAG because the critical path and extra overlapping
generation work dominate. Adaptive settled at max concurrent 4.

Sequential showrunner mock baseline in the same report: 36 ms wall time on
the existing 17-stage mock pipeline. That baseline is also not a live-model
measurement.

## Failure recovery

- Pivot waits for the active pump to drain, then requeues incomplete work at
  the new revision so late submissions cannot deadlock dependents.
- Stale artifacts are rejected when `sourceRevision` lags the production or
  scene revision.
- Restart recovery preserves completed tasks and approved artifacts.
- Budget exhaustion pauses without discarding completed work.
- `concurrency: 1` remains a complete sequential path.

## Remaining live work

- **Acceptance Test M**: authorized live DeepSeek (or configured provider)
  production. Ordinary CI must not require paid inference.
  `TV_SWARM_ALLOW_REAL=1` / `productionSwarmLive` stay opt-in.
- **Flagship Productions D / E / Holdout**: not produced in this integration
  PR.
- Real-model sequential vs parallel timings, including encode wall time on
  rendered MP4s.
- Conversational duration contract remains 8–300 s.

## Safety

- Speech synthesis remains optional and disabled by default.
- PR #9 Clear Chat 409 handling, `maxTokens: 32000` harness default, revision
  clamping and compound wizard-swap fallback are preserved.
- Existing conversational, project, version, editing and broadcast routes stay
  available when swarm mode is on or when `concurrency = 1`.
