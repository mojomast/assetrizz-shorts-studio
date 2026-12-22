# Definition of Done ? live checklist (Wave 2)

Last updated 2026-12-22 ? integration base `77f842b` (Wave 1 PR #2 head `139374a`) ? verification is commit-tied; Wave 2 items are in active worktrees until integrated and re-run.

States: `[x]` evidenced, `[~]` partial/implemented but not fully verified, `[ ]` missing/unverified. Never mark complete because foundational code exists.

| # | Criterion | State | Evidence / next gate |
| ---: | --- | --- | --- |
| 1 | Human-only production without AI | [x] | `scripts/accept-studio.mjs`, `accept-ui.mjs` passed at 139374a (Wave 1), no provider keys |
| 2 | Agent-only production from an original creative brief | [~] | Showrunner engine + HTTP API integrated (`61c694f`): 17 stages, mock pipeline produces validated/scheduled episode, 6 tests; real-provider adapter guarded and not exercised; Asset Forge/storyboard/render/continuity/harvest hooks default to skipped unless host callbacks supplied |
| 3 | Human-agent collaborative production | [x] | Studio conflict rebase browser check + locks/revisions tests (Wave 1) |
| 4 | Protected human edits and selective undo | [~] | Locks/revision tests + universe revision/undo (`77f842b`); network selective undo still limited; W2-I proposals must respect locks |
| 5 | Arbitrary multi-character scene composition | [x] | 0?32 actors benchmark, stage/bridge tests, 8-character flagships |
| 6 | Professional character performance | [~] | Animation layer integrated (`2f556fd`): IK, gaze, listening, layered performance, 6 unit tests; real-rig acceptance **40/42** (2 walk-stop grounding failures documented in `docs/animation-quality.md`); flagship MP4s not yet re-rendered |
| 7 | Coordinated multi-character interactions | [~] | 8 recipes + tests; visual realism not yet verified at professional quality |
| 8 | Believable locomotion and object handling | [~] | Aligned stepping, foot planting, cup handoff 0 px, handshake contact fixed; walk-stop slide 0.76 px (limit 0.5) and stop pop 12.73 px remain |
| 9 | Sophisticated automatic cinematography | [~] | Camera director integrated (`5830f56`): 14 formats, 19 templates, composition/safe-area diagnostics, 7 tests; visual re-render/QA pending |
| 10 | Customizable professional television graphics | [~] | 12 art-direction looks, WCAG contrast/safe-area audit, 16 graphics packages, Moose station graphics preproduction; visual re-render pending |
| 11 | Comprehensive reusable creative library | [~] | **197 seeded records** (98 new: 24 motions, 12 cameras, 4 characters, 8 scenes, 12 graphics, 38 declarative records); props unchanged at 23; 4 tests + contact sheets (`docs/inventory.md`) |
| 12 | Autonomous missing asset fulfillment | [~] | Forge v1.1 vector/SVG integrated (`a1a0c1e`): 8 vector prop recipes, snowy backdrop, safe SVG import/export, contrast repair, 6 vector tests + 15 Forge tests; visual review pending |
| 13 | Independent cross-production asset retrieval | [x] | `scripts/demo-reuse.mjs` fresh process: same IDs/versions/hashes, 0 Phase-B generation |
| 14 | Persistent character development | [~] | Universe rich bible, witness reactions, canon, revision/undo, world tags (`77f842b`, `71760ae`); Moose Crossing 20-character preproduction bible integrated but not compiled/produced |
| 15 | Multiple fictional universes | [~] | Optional `world` tagging/filtering in universe store (`71760ae`); Moose Crossing preproduction bible/station identity integrated (`680ae5d`), production pack/install pending |
| 16 | Distinct original television formats | [x] | 30 recipes + 5 Lantern Bay flagships; Moose Crossing 7 new formats pending |
| 17 | Mixed non-speech audio | [~] | 118 procedural recipes, 8 cue packs, deterministic 48 kHz stereo mixer with ducking/loudness/ceiling, 4 tests (`84e13ae`); not yet muxed into MP4, exposed via HTTP/UI or mixed by TV playout; voice disabled |
| 18 | Voice-disabled operation | [x] | Default off, mock/provider tests, all acceptance runs with no voice keys |
| 19 | Complete editable production workflows | [~] | Timeline data model expanded (sound cues, transitions, parallel lines, copy/paste/selective restore, TV extension; `28ec1de`); guided Director modes not delivered; bridge UI/renderer support for new fields pending |
| 20 | Reliable headless rendering | [x] | FFmpeg tests, 9 flagship MP4s verified; renderer failure retries; W2-C audio mux to re-verify |
| 21 | Multiple independently configurable stations | [~] | 10 seeded + channel 82 install; richer station policies/tokens W2-F/W2-G pending |
| 22 | Polished electronic program guide | [~] | Guide/XMLTV tests + browser; W2-G XMLTV validation, Moose 1994 guide styling pending |
| 23 | Automated programming schedules | [~] | Weekly slots, overrides, DST tests, schedule shortcut; W2-G/W2-F 7-day Moose schedule pending |
| 24 | Dynamic viewer participation | [x] | Audience tests + real-server flagship E vote; staged prompts in A/C still not auto-armed |
| 25 | Mid-episode branching | [x] | 17 branching tests + live-server 3-way vote, aligned overlay, parent resume; later E decisions pending |
| 26 | Persistent audience consequences | [x] | Winner-only canon receipts in tests + live flagship E; losers stay proposed |
| 27 | Renderer and provider failure recovery | [~] | Showrunner invalid-JSON retry/exhaustion, budget and approval-gate tests; ops recovery experiments scripted (`scripts/ops-experiments.mjs`) but not run; HLS/factory tests remain green |
| 28 | Restart recovery | [x] | Network/creative/factory/branching/HLS restart tests; W2-A showrunner checkpoint restart pending |
| 29 | Extended operational reliability | [~] | **One-hour detached browser soak passed**: 3,600,337 ms, 72,012 draws, 0 errors, max draw gap 75 ms, max static 521 ms (`docs/soak-long.md`); 24 h not yet run |
| 30 | Verified long-duration broadcast | [ ] | Requires genuine measured long run (target 24 h) with continuity/memory/CPU/disk evidence |
| 31 | Reproducible deployment | [~] | README/local setup/snapshot/scripts + ops docs (`docs/ops.md`, `docs/inventory-management.md`, `docs/soak-long.md`); ops route wired (`1786ea5`); deployment checks pending |
| 32 | Independent visual and technical review | [x] | `docs/qa-wave2-review.md` with 729 captured frames, browser audit/flows, static-hold analysis and prioritized defects; sampled, not full real-time 24 h viewing |
| 33 | Complete integrated regression testing | [x] | **292 pass / 0 fail** at `28ec1de` after library/camera/animation/ops/showrunner/forge/sound/convergence integration; final run after Moose/QA docs recorded in Wave 2 ledger |

## Active Wave 2 evidence commands (update as commits land)

```powershell
$env:TMPDIR=(Resolve-Path data\tmp).Path
$env:ASSETRIZZ_ROOT=(Join-Path (Get-Location) 'data\real-rigs')
$env:TV_VERIFY_EXPORT='1'
npm test
```

Wave 2 owner branches, detached soak details and acceptance details are in [`docs/wave2-ledger.md`](wave2-ledger.md) and the historical Wave 1 ledger [`docs/program-ledger.md`](program-ledger.md). Do not weaken criteria to obtain passing results; report failures and remaining limitations in the ledger.
