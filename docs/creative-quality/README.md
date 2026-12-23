# Creative quality program

This ledger tracks the RizzTV creative-production release that starts from `main` after PR #9 (`fd4aa636f0569d82085111ee6c005446a36c64c1`).

The goal is conversational television: a person describes an original episode, collaborates with the Director, and receives an editable animated production. Passing unit tests is necessary and not sufficient.

## Contents

| File | Purpose |
| --- | --- |
| [baseline.md](baseline.md) | Post-PR #9 repository baseline |
| [tasks.json](tasks.json) | Machine-readable task queue for Teams A–G |
| [research.md](research.md) | Applied screenwriting, animation, camera, model, visual and audio notes |
| [model-telemetry.md](model-telemetry.md) | Token budgets, telemetry fields and fallback rules |
| [defects.md](defects.md) | Known defects and remaining limitations |
| [resume.md](resume.md) | How to continue the program |

## Team A ownership

Team A owns Director intelligence:

- `lib/creative-intent.mjs`
- `lib/director.mjs`, `lib/director-guides.mjs`, `lib/providers.mjs`
- `lib/conversation-contract.mjs`, `lib/conv-writing.mjs`, `lib/conv-revise.mjs`, `lib/creative-pack.mjs`
- `docs/creative-quality/`
- `test/creative-intent.test.mjs`, `test/director-writing-quality.test.mjs`, `test/director-revision-intelligence.test.mjs`

Wave 2 integration (`cursor/wave2-integration-verification-f1d4`) wires these libraries into `server/conversation-engine.mjs`: creative-intent extraction and requirement traceability, task-specific `maxTokensForTask` when model/settings are supplied (harness callers still receive 32000), writing-quality polish, Team B emotion presets and AssetRizz casting, Team C+D cinematography/sets/props through the scene builder, and Team E visual QA plus bounded repair. Production Swarm conversation execution stays opt-in (`conversationSwarmEnabled: false`). Speech synthesis stays disabled.

## Wave 2 integration status

| Item | Result |
| --- | --- |
| `npm test` | 588 pass, 0 fail, 0 skipped |
| Swarm acceptance A–L and N | 13/13 pass against the live wired server |
| Live Wave 2 follow-up | Test M and Flagships D / E / B v2 / Holdout ran; Wave 3 renderer and Swarm repairs are on this branch |
| Wave 1 live DeepSeek sequential baseline | Prod A: 281.7s gen / 236.6s render / $0.035; Prod B: 646.9s gen / 244.9s render / $0.042; Prod C: 343.6s gen / 177.4s render / $0.034 |

Coding subagents (Teams A–E and swarm workstreams) are not runtime production specialist roles. Runtime roles are the 17 scheduled swarm specialists listed in `docs/production-swarm/ledger.md`.

## Rules

- Do not enable paid voice generation.
- Do not publish external streams without authorization.
- Do not commit secrets or large binary exports.
- Do not replace authored dialogue with stock filler.
- Ordinary CI must not require paid inference.
