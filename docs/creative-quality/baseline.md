# Baseline after PR #9

Recorded 2026-12-23 from a clean checkout of `main`.

## Git

| Item | Value |
| --- | --- |
| Branch | `main` |
| Commit | `fd4aa636f0569d82085111ee6c005446a36c64c1` |
| Previous reviewed main | `4571521ae3bd227b35e343da3d671acd8edfb500` |
| Merged PR | [#9 Fix Director harness bugs and raise creative maxTokens to 32000](https://github.com/mojomast/assetrizz-shorts-studio/pull/9) |
| PR head before merge | `fe9290d5c67e15b774d07bd89973db0a555a1a0b` |
| Development branch | `cursor/director-harness-audit-701f` |

PR #9 landed the Director harness fixes: 32k creative `maxTokens`, non-destructive screenplay repair, character replacement, zoom persistence, silent stage directions, revision-plan clamping, espresso/wizard grounding, and Clear chat session sync.

## What PR #9 already fixed

- Output token default raised to 32000.
- `repairScreenplay` scales timing before touching dialogue and does not insert `SHORT_REPAIR_LINES`.
- Compound recasts, wizard synonyms, ending zoom keyframes.
- Revision `intent` clamped to 120 characters; unknown operation fields such as `sceneIndex` ignored.
- Classic `/api/chat` empty-model fallback uses the session/settings default.

## Remaining baseline gaps at the start of this release

- No first-class creative-intent object or requirement traceability report.
- `maxTokensForTask` in the conversation engine still returns 32000 for every task.
- Provider telemetry lives mainly in engine `modelTrace`; `lib/providers.mjs` had no structured attempt recorder.
- Screenplay review checked pacing and stock lines, not the broader originality detectors.
- Revision detection still missed several natural compound requests (`scene three`, `remove the narrator`, `keep the script exactly the same`).
- Production contract duration remains clamped to 8–300 seconds. A ten-minute request can be extracted, then later clamped by the current engine contract.
- Local `data/real-rigs` snapshots were absent in this environment at baseline.
- Voice generation remains optional and disabled.

## Wave 1 live DeepSeek sequential baseline (pre-Swarm)

Live Flagship Productions A (*Opening Night*), B (*Eleven Forty-Seven*), and C
(*The Town That Disappeared*) ran against `main` (`fd4aa63`) on
`moltussy-1:8795` with live `opencode-go:deepseek-v4.1-flash`. These numbers
are the pre-Swarm sequential baseline:

| Production | Gen time | Render time | Cost |
| --- | ---: | ---: | ---: |
| A Opening Night | 281.7s | 236.6s | $0.035 |
| B Eleven Forty-Seven | 646.9s | 244.9s | $0.042 |
| C The Town That Disappeared | 343.6s | 177.4s | $0.034 |

Observed cost band: `$0.034–$0.042` per episode. Truncations: 0.

## Test snapshot

PR #9 reported `npm test` as 481 tests, 476 pass, 0 fail, 5 skipped when `.env` was absent and real-rig skips were the only skips. This environment initially lacked `@napi-rs/canvas`, which caused extra HTTP/render failures until the optional dependency was installed.
