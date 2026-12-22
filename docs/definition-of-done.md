# Definition of Done ? live checklist (Wave 2)

Last updated 2026-12-22 ? integration base `77f842b` (Wave 1 PR #2 head `139374a`) ? verification is commit-tied; Wave 2 items are in active worktrees until integrated and re-run.

States: `[x]` evidenced, `[~]` partial/implemented but not fully verified, `[ ]` missing/unverified. Never mark complete because foundational code exists.

| # | Criterion | State | Evidence / next gate |
| ---: | --- | --- | --- |
| 1 | Human-only production without AI | [x] | `scripts/accept-studio.mjs`, `accept-ui.mjs` passed at 139374a (Wave 1), no provider keys |
| 2 | Agent-only production from an original creative brief | [~] | HTTP creative API/forge/branching tests + controller-demo; AI showrunner worktree W2-A must produce a genuine brief?editable episode with mock-verified pipeline and real-provider wiring |
| 3 | Human-agent collaborative production | [x] | Studio conflict rebase browser check + locks/revisions tests (Wave 1) |
| 4 | Protected human edits and selective undo | [~] | Locks/revision tests + universe revision/undo (`77f842b`); network selective undo still limited; W2-I proposals must respect locks |
| 5 | Arbitrary multi-character scene composition | [x] | 0?32 actors benchmark, stage/bridge tests, 8-character flagships |
| 6 | Professional character performance | [ ] | W2-B IK/layers/gaze/listening; W2-QA motion review; must verify improved decoded sequences |
| 7 | Coordinated multi-character interactions | [~] | 8 recipes + tests; visual realism not yet verified at professional quality |
| 8 | Believable locomotion and object handling | [ ] | W2-B foot planting/locomotion/contact constraints + visual evidence |
| 9 | Sophisticated automatic cinematography | [~] | 4 coverage strategies + shot pins; W2-H professional director/composition scoring pending |
| 10 | Customizable professional television graphics | [~] | 13 cue types, 4 packages, opening/credits; W2-H contrast/safe areas + W2-D/W2-F station identity packages pending |
| 11 | Comprehensive reusable creative library | [~] | 99 starter items published; W2-D expansion in progress toward long-term targets |
| 12 | Autonomous missing asset fulfillment | [~] | Forge 14 tests + HTTP + reuse demo; W2-E vector/SVG + preview/repair pending |
| 13 | Independent cross-production asset retrieval | [x] | `scripts/demo-reuse.mjs` fresh process: same IDs/versions/hashes, 0 Phase-B generation |
| 14 | Persistent character development | [~] | Universe rich bible, witness reactions, canon + revision/undo (`77f842b`); richer visual editor/timeline in progress; Moose 16+ cast pending |
| 15 | Multiple fictional universes | [~] | Separate network/data directories per world documented; in-store multi-world partitioning not built; Moose Crossing independent station/universe pending |
| 16 | Distinct original television formats | [x] | 30 recipes + 5 Lantern Bay flagships; Moose Crossing 7 new formats pending |
| 17 | Mixed non-speech audio | [ ] | W2-C procedural sound library, mixing/loudness, MP4 mux; voice disabled |
| 18 | Voice-disabled operation | [x] | Default off, mock/provider tests, all acceptance runs with no voice keys |
| 19 | Complete editable production workflows | [~] | Stage/Producer/Timeline/Library/Studio; W2-I guided Director, bridge/overlap gaps remain |
| 20 | Reliable headless rendering | [x] | FFmpeg tests, 9 flagship MP4s verified; renderer failure retries; W2-C audio mux to re-verify |
| 21 | Multiple independently configurable stations | [~] | 10 seeded + channel 82 install; richer station policies/tokens W2-F/W2-G pending |
| 22 | Polished electronic program guide | [~] | Guide/XMLTV tests + browser; W2-G XMLTV validation, Moose 1994 guide styling pending |
| 23 | Automated programming schedules | [~] | Weekly slots, overrides, DST tests, schedule shortcut; W2-G/W2-F 7-day Moose schedule pending |
| 24 | Dynamic viewer participation | [x] | Audience tests + real-server flagship E vote; staged prompts in A/C still not auto-armed |
| 25 | Mid-episode branching | [x] | 17 branching tests + live-server 3-way vote, aligned overlay, parent resume; later E decisions pending |
| 26 | Persistent audience consequences | [x] | Winner-only canon receipts in tests + live flagship E; losers stay proposed |
| 27 | Renderer and provider failure recovery | [~] | HLS/factory/provider retry tests; W2-G disruptive experiments + W2-A provider failover |
| 28 | Restart recovery | [x] | Network/creative/factory/branching/HLS restart tests; W2-A showrunner checkpoint restart pending |
| 29 | Extended operational reliability | [~] | 300.22 s browser soak passed (Wave 1); one-hour detached soak running from 07:33; 24 h not yet run |
| 30 | Verified long-duration broadcast | [ ] | Requires genuine measured long run (target 24 h) with continuity/memory/CPU/disk evidence |
| 31 | Reproducible deployment | [~] | README, local setup, snapshot, scripts; W2-G ops docs/deployment checks pending |
| 32 | Independent visual and technical review | [~] | Wave 1 visual reviews; W2-QA independent decoded-video/browser review in progress |
| 33 | Complete integrated regression testing | [x] | 241 pass/0 fail at 139374a; must re-run after every Wave 2 integration; universe 11 pass at 77f842b |

## Active Wave 2 evidence commands (update as commits land)

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
$env:ASSETRIZZ_ROOT=(Join-Path (Get-Location) 'data\real-rigs')
$env:TV_VERIFY_EXPORT='1'
npm test
```

Wave 2 owner branches, detached soak details and acceptance details are in [`docs/wave2-ledger.md`](wave2-ledger.md) and the historical Wave 1 ledger [`docs/program-ledger.md`](program-ledger.md). Do not weaken criteria to obtain passing results; report failures and remaining limitations in the ledger.
