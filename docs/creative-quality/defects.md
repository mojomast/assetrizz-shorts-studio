# Defects and limitations

## Corrected in this Team A change

| ID | Defect | Correction |
| --- | --- | --- |
| A-01 | No structured production brief beyond heuristic genre/duration | `extractCreativeIntent` records genre, duration, cast, setting, event, humor, props, ending and camera |
| A-02 | Success inferred from accepted operations | `verifyRequirements` classifies each requirement with evidence |
| A-03 | Lost ending zoom or cast could go unnoticed | `preflightRequirements` checks the script before construction; clearly missing items join the writers' room notes in one rewrite, and what remains is reported. `correctLostRequirements` is used by the classic Director helpers only |
| A-04 | Flat 32k budget for tiny classification | `maxTokensForTask` in `lib/providers.mjs` |
| A-05 | Incomplete per-attempt telemetry in the provider library | `normalizeProviderAttempt` |
| A-06 | Screenplay review missed originality defects | Writing-quality detectors as warnings |
| A-07 | Natural revisions such as `scene three`, narrator removal, keep-the-script | Expanded `detectRevisionIntent` |
| A-08 | Revision could report success with no observable change | `verifyRevisionOutcomes` and `success` |

## Still open

| ID | Limitation | Owner |
| --- | --- | --- |
| A-OPEN-01 | Resolved in Wave 2: harness `maxTokensForTask(task)` still returns 32000; live calls pass model/settings; `brief.interpret` persists `creativeIntent` and `requirementReport` | Closed on the integration branch |
| A-OPEN-02 | Conversational duration contract remains 8–300 s, so a 10-minute request is extracted then clamped by existing engine limits | Contract / engine follow-up |
| A-OPEN-03 | Requirement verification is deterministic text/geometry matching, not a visual reviewer | Team E / G |
| A-OPEN-04 | Live Flagships D / E / B v2 / Holdout and Swarm Test M ran after the Wave 2 repairs. Wave 3 fixes the canvas prop cards, domain backdrops, head clearance, overlap/clue QA, chyron wrap, thriller tags, telemetry, and Swarm assembly issues found in that inspection | Closed on the integration branch |
| A-OPEN-05 | Real AssetRizz rig snapshots (`data/real-rigs`) were missing in this environment | Environment / Team D |
| A-OPEN-06 | Character performance, camera grammar, sets, sound and QA repair are outside Team A files | Teams B–E |

## Honesty rule

A requirement is not satisfied because a plan was accepted. Camera zoom needs a visible framing change. Character replacement needs the new actor in the right scenes. Dialogue rewrites must survive later repair.
