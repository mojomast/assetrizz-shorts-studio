# AssetRizz Studio / RizzTV completion program ledger

Last updated: 2026-12-22 · integration branch `studio/completion-program`

This is the durable, machine-independent handoff for the completion program. It records the
authoritative baseline, environment, ownership, decisions, evidence and remaining work.
Historical claims from earlier branches are treated as context until independently re-verified.

## 1. Authoritative baseline

| Item | Value |
| --- | --- |
| Studio repository | `https://github.com/mojomast/assetrizz-shorts-studio` |
| Studio baseline `main` | `7b5425844366d0e3789c625897eaa881867c2512` (matches GitHub `main` at clone time) |
| Baseline commit title | Harvest reusable production drafts and document verified real-rig workflows and playback |
| Other remote branches | `studio/network-integration` (same commit), `cursor/interactive-scene-builder-0de1` (merged `4e68061`) |
| Open PRs / issues at baseline | none |
| Upstream assets | `https://github.com/mojomast/assetrizz` (cloned under `../assetrizz`; read-only) |
| Pinned asset source used by snapshot | `7450b582938bf871902fa9e8e73acd597b3296a7` (`gallery/` + root `LICENSE`) |
| Integration branch | `studio/completion-program` from `7b54258` |

The previously reviewed commit named in the mission (`7b54258…`) is in fact the current `main`
tip on this machine; there were no post-review merges to reconcile. Existing `main` history is
preserved. No commits are made directly to `main`.

## 2. Machine and reproducible environment

| Component | Verified value |
| --- | --- |
| OS | Windows 11 (10.0.26300), PowerShell 5.1 |
| CPU / RAM | Intel i7-14650HX, 16 cores / 24 logical processors, 63.7 GB RAM |
| Disk at start | C: 57.2 GB free; D: 19.1 GB free |
| Node / npm | v26.8.1 / 11.19.0 (repo requires Node >=20; README recommends 22.13+) |
| FFmpeg / ffprobe | 9.0.2 full build (libx264, aac, etc.) |
| Python / SQLite | 3.13.7 / SQLite 3.51.0 |
| GitHub CLI | authenticated as `mojomast` (repo, workflow, gist, read:org scopes) |
| Workspace root | `C:\Users\kyle\projects\studio` |
| Studio checkout | `C:\Users\kyle\projects\studio\assetrizz-shorts-studio` |
| Upstream checkout | `C:\Users\kyle\projects\studio\assetrizz` (read-only dependency) |
| Real rig snapshot | `assetrizz-shorts-studio\data\real-rigs` (gitignored) |
| Browser tooling | `assetrizz-shorts-studio\data\verify` (Playwright 1.66.1), browsers in `data\browsers` |
| Temp / scratch | `assetrizz-shorts-studio\data\tmp`, `cache\` (gitignored) |

Bootstrap commands (PowerShell, run from the Studio root):

```powershell
npm ci --include=optional
New-Item -ItemType Directory -Force data\tmp | Out-Null
$env:TMPDIR=(Resolve-Path data\tmp).Path
$env:ASSETRIZZ_ROOT=(Join-Path (Get-Location) 'data\real-rigs')
node scripts/snapshot-rigs.mjs
node scripts/snapshot-rigs.mjs --offline
```

`data/verify` holds non-committed Playwright dependencies for browser acceptance scripts. Browser
acceptance scripts accept `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH`; on this machine use the module
under `data/verify/node_modules/playwright-core/index.mjs` and the executable under
`data/browsers/...`. No provider keys are set; voice generation remains disabled.

## 3. Baseline verification (commit `7b54258`, machine above)

| Check | Command | Result |
| --- | --- | --- |
| Automated suite | `npm test` | **178 passed, 0 failed, 1 skipped** (rig snapshot test skipped without `ASSETRIZZ_ROOT`) |
| Real-rig snapshot | `node scripts/snapshot-rigs.mjs` then `--offline` | 207 files, 3,358,824 bytes, pinned SHA-256 sums digest `97938c09…87a5b`, verified twice |
| Rig/media/render/wardrobe | `TV_VERIFY_EXPORT=1 node --test --test-concurrency=1 tests/rig-media.test.mjs tests/stage-render.test.mjs tests/wardrobe.test.mjs` | **9 passed, 0 skipped** with `ASSETRIZZ_ROOT` and FFmpeg |
| Browser acceptance | see section 7 | pending first run on this machine |
| Performance baseline | see section 7 | pending first Windows-compatible run |

The contact sheet hash from Node canvas on Windows is
`ea06787bb42138a912381b686d66b226f0de436bd7bded5bfbfbd8d25a12bc86` (docs note PNG hashes are
renderer/platform dependent; the pinned source digest matches).

## 4. Product requirements to implementation matrix

States: UNASSESSED · MISSING · DESIGNED · IN PROGRESS · IMPLEMENTED · INTEGRATED ·
AUTOMATICALLY VERIFIED · VISUALLY VERIFIED · OPERATIONALLY VERIFIED · BLOCKED.
Verification is tied to the commit recorded in section 8; baseline evidence above does not verify
later changes.

| ID | Requirement | Baseline state | Evidence / gap |
| --- | --- | --- | --- |
| R01 | Preserve existing functionality; no AI/voice requirement | INTEGRATED | 178 tests pass, voice off by default, optional providers |
| R02 | Canonical editable stage model for 0..N actors | IN PROGRESS | `lib/stage.mjs` v1 stage exists; legacy two-seat desk path remains; concurrent dialogue limited |
| R03 | Real AssetRizz rig art/animation compatibility | AUTOMATICALLY VERIFIED (pinned sample) | 6 rigs, 207 files, offline snapshot + export tests; whole-catalog wardrobe not calibrated |
| R04 | Professional character animation (breathing, gaze, IK, interactions) | IN PROGRESS | idle/walk/clips, 8 choreography recipes (handshake, high-five, hug added), 14 generated gestures mapped distinctly onto rigs; no per-limb masks/live IK constraints |
| R05 | Persistent creative library (SQLite, versions, dependencies, packs, search) | INTEGRATED | `server/library.mjs`, 99 starter publications (47 motions, 23 props, 13 cameras, 8 characters, 4 scenes, 4 graphics) + additive upgrade migration; 20k-item benchmark: search ~30-40 ms, last-page browse ~53 ms |
| R06 | Expanded reviewed creative inventory | IN PROGRESS | 99 starter publications; 10 locations, 23 prop kinds, 8 interaction recipes, 13 cue types, 30 recipes, 5 pilots; visual review of new props/sets done for kitchen/banquet/props sheet |
| R07 | Autonomous missing-asset request → generation → review → publish | IN PROGRESS | requests queue exists; generation/review automation incomplete |
| R08 | Human editor without JSON for common workflows | IN PROGRESS | Timeline now adds graphic cues + opening sequences and edits title/detail; Schedule shortcut preselects episode and drafts a weekly slot; Studio project switcher/drawers/acting being implemented in worktree `studio/shorts-usability` |
| R09 | Agent API parity and collaboration safety | INTEGRATED (partial) | checked transactions, locks, preview, snapshots; parity matrix incomplete |
| R10 | Persistent characters, relationships, knowledge, canon isolation | INTEGRATED (partial) | universe store + witness/knowledge tests; deeper arcs/possessions/history missing |
| R11 | Autonomous episode/series production | IN PROGRESS | season/factory/autopilot queue exists; asset generation + visual repair loop incomplete |
| R12 | Multiple stations, guide, schedules, XMLTV | INTEGRATED | 10 seeded stations, weekly schedule, guide tests; browser polish |
| R13 | Audience participation and mid-episode branching | IN PROGRESS | polls/ballots/canon tests; on-screen poll activation pending |
| R14 | Reliable continuous playout / local HLS | IN PROGRESS | HLS persisted start intent + supervisor (watchdog timer recovery, 12s stall abort, auto-resume on restart) tested; 5-minute browser soak started on isolated `data/soak-baseline`; 24h soak unverified |
| R15 | Flagship productions A–E | MISSING at baseline | only Dizzy Clam + Field Notes exist; must add new independent demonstrations |
| R16 | Cross-production asset reuse demonstration | MISSING as controlled evidence | shared-source designs exist; no fresh-context library retrieval demo |
| R17 | Performance benchmark and optimization | UNASSESSED on this machine | Linux baseline 71 ms/frame at 32 actors; script is Linux-only |
| R18 | Independent acceptance A–Z with visual/media evidence | IN PROGRESS | partial evidence in docs; see section 6 |

## 5. Ownership and workstreams

Coordinator owns shared contracts: `lib/stage.mjs` schema, `lib/network.mjs`, `server/library.mjs`
migrations, `server.mjs` routing, integration branch, ledger, final verification. Specialists own
disjoint files or work in isolated `git worktree` checkouts and report before integration.

| Workstream | Scope | State |
| --- | --- | --- |
| W0 Baseline | environment, clone, snapshot, tests, ledger | AUTOMATICALLY VERIFIED |
| W1 Engine & animation | stage/render convergence, animation, performance, real rigs | audit in progress |
| W2 Creative library | inventory expansion, asset factory, retrieval reuse | audit in progress |
| W3 Human editor | usability, direct manipulation, accessibility | audit in progress |
| W4 Autonomy & network | production factory, branches, playout, soak | audit in progress |
| W5 Flagships | Productions A–E, shared universe, renders | planned |
| W6 QA & release | independent browser/media/regression verification, docs | planned |

## 6. Acceptance gates (independent QA)

| Gate | Requirement | State | Evidence |
| --- | --- | --- | --- |
| A | Human-only creation without AI | UNASSESSED | pending browser journey |
| B | Agent-only creation via structured tools | UNASSESSED | pending HTTP/agent demo |
| C | Human-agent collaborative editing | UNASSESSED | tests exist; demo pending |
| D | Protected human changes | UNASSESSED | lock tests exist; independent demo pending |
| E | Voice-disabled operation | AUTOMATICALLY VERIFIED (baseline) | default off, tests; revisit after changes |
| F | Arbitrary character counts | AUTOMATICALLY VERIFIED (tests) | 0–32 bench/Linux, stage tests; Windows baseline pending |
| G | Real AssetRizz compatibility | AUTOMATICALLY VERIFIED (pinned sample) | snapshot + rig-media tests |
| H | Editable custom animation | IN PROGRESS | motion editor + tests; visual review pending |
| I | Multi-character interactions | IN PROGRESS | 5 recipes/tests; visual review pending |
| J | Reusable asset creation/retrieval | IN PROGRESS | library tests; autonomous demo pending |
| K | Cross-production reuse | MISSING evidence | to be proven with asset IDs/versions |
| L | Missing asset generation/repair | MISSING | asset factory to build |
| M | Character development across episodes | IN PROGRESS | universe tests; flagship demonstration pending |
| N | Professional camera coverage | IN PROGRESS | 4 strategies; visual review pending |
| O | Broadcast graphic customization | IN PROGRESS | cues/branding exist; inventory expansion pending |
| P | Complete media export | AUTOMATICALLY VERIFIED (baseline) | FFmpeg tests; flagship exports pending |
| Q | Multiple stations | INTEGRATED | 10 seeded stations, tests |
| R | Television guide | IN PROGRESS | guide tests; fresh browser pass pending |
| S | Audience participation | IN PROGRESS | tests; flagship live poll pending |
| T | Mid-episode branching | MISSING automation | pending design/implementation |
| U | Canonical consequence isolation | AUTOMATICALLY VERIFIED (tests) | universe tests; revisit with branching |
| V | Restart recovery | IN PROGRESS | network/creative/factory tests; playout restart pending |
| W | Provider failure recovery | IN PROGRESS | mock/failure tests; adversarial run pending |
| X | Extended continuous playback | BLOCKED on runtime | run progressively longer soak; 24h not yet |
| Y | Existing project migration | IN PROGRESS | copy-on-migrate/pin tests; audit fixes to verify |
| Z | Full integrated regression suite | AUTOMATICALLY VERIFIED (baseline) | 178 pass + 9 export; rerun at final commit |

## 7. Measurements, evidence and artifacts

### Baseline tests
- `npm test` on `7b54258`: 178 pass, 0 fail, 1 skip, 8.2 s.
- Real-rig targeted run with `TV_VERIFY_EXPORT=1`: 9 pass, 0 skipped, 2.1 s.

### Baseline renders/screenshots
- Existing tracked baseline screenshots: `docs/producer.jpg`, `docs/viewer.jpg`,
  `docs/screenshots/{stage,library,camera,casting,graphics,guide,motion,timeline}.jpg`.
- Fresh machine captures will be written under `cache/baseline/` (gitignored) and curated copies
  under `docs/evidence/` only when useful.

### Performance
- Pending Windows-compatible benchmark (the existing `scripts/bench-stage.mjs` reads
  `/proc/self/status` and only runs on Linux).

### Soak
- Not started. Must use an isolated server/data directory and be reported with actual duration,
  stations, sampling gaps, draw gaps, errors. No 24-hour claim unless measured.

## 8. Integration history and decisions

| Date | Commit | Change | Verification |
| --- | --- | --- | --- |
| 2026-12-22 | `7b54258` | Baseline `main` cloned, branch created | 178 pass/1 skip; snapshot digest |
| 2026-12-22 | `89be5f1` | 10 locations / 23 props / 99 published starter items, additive library seeding, shared vocabulary, pin/cold-start and command-discovery fixes | 182 pass; fresh browser accept-ui + accept-stage passed |
| 2026-12-22 | `275956c` | 3 new interaction recipes (8 total), 7 distinct acting gestures, durable HLS intent + supervisor, timeline graphic cue creation/opening sequence, schedule shortcut, library benchmark | 187 pass; accept-timeline passed; review 30 eps strict clean |
| 2026-12-22 | `b81ed68` | Cold-start autopilot pin regression test; Playwright path resolver for Windows acceptance scripts | targeted 5 pass |
| 2026-12-22 | `54d6912` | Viewer allowlist includes shared stage vocabulary (caught by browser journey and soak) | accept-ui passes 15 panels |
| 2026-12-22 | `b576864` | Library scale benchmark documented (20k rows) | `docs/library-bench.md` |
| 2026-12-22 | `b7b9f33` | Research brief with verified primary sources; RFC 8216 §6.2.1 citation fix; live HLS window extended to preserve ≥3× target duration | hls tests 5 pass |

Decisions:
- D001: Use `data/real-rigs` pinned snapshot for real-asset compatibility; keep upstream checkout
  read-only. Reason: reproducible digest and existing scripts.
- D002: Keep Playwright/Chromium workspace-local under `data/verify` and `data/browsers`; never
  commit dependencies or downloaded art.
- D003: Do not reset or rebase to historical `7b54258`; it is already `main`.
- D004: Speech remains disabled by default; no provider keys or paid calls in this program.

## 9. Research sources to consult (and decisions)

Mandatory best-practice research topics are covered in [`docs/research.md`](research.md): 8 topics, 30 verified primary links (skeletal animation/IK, broadcast graphics/WCAG, XMLTV/HLS, DAM, human-agent collaboration, declarative generation, persistent worlds/branching, continuous playout/loudness). Research already applied: corrected RFC 8216 ?6.2.1 deadline citation and extended the live HLS playlist window to meet the ?6.2.2 3? target-duration minimum; shared declarative stage/library contracts and optimistic concurrency. Open findings recorded in the brief: no automated WCAG contrast checks in cue rendering, no XMLTV DTD validation, no loudness/true-peak normalization, in-memory room undo history, and no revision/undo protection for `universe.json`.

## 10. Resume instructions

1. Read this ledger, `git status -sb`, `git log --oneline -5`, and `docs/expansion.md`.
2. Confirm env: `TMPDIR`, `ASSETRIZZ_ROOT`, `data/real-rigs/SHA256SUMS`; run `npm test`.
3. Inspect active subagent/workstream ownership in section 5; do not let two agents edit the same
   shared file without coordinator integration.
4. Continue from the lowest-numbered incomplete requirement in section 4 / gate in section 6,
   update state only with commit-tied evidence, and append integration history.
5. Before handoff: run full suite, real-rig export tests, browser acceptance, review script and a
   fresh-data server smoke test. Report failures honestly.
