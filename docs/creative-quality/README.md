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

The conversational engine still calls these libraries from `server/conversation-engine.mjs`. Engine wiring for live productions is a later integration step.

## Rules

- Do not enable paid voice generation.
- Do not publish external streams without authorization.
- Do not commit secrets or large binary exports.
- Do not replace authored dialogue with stock filler.
- Ordinary CI must not require paid inference.
