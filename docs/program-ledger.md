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
| R01 | Preserve existing functionality; no AI/voice requirement | INTEGRATED | 228 tests pass across legacy, TV, library, branching and performance; voice off by default; browser journeys pass with no provider keys |
| R02 | Canonical editable stage model for 0..N actors | IN PROGRESS | `lib/stage.mjs` v1 stage, 10 locations/23 prop kinds, branching decisions; legacy two-seat desk path remains; simultaneous dialogue tracks limited |
| R03 | Real AssetRizz rig art/animation compatibility | AUTOMATICALLY VERIFIED (pinned sample) | 6 rigs, 207 files, snapshot digest, real-rig export + browser journeys; whole-catalog wardrobe not calibrated |
| R04 | Professional character animation (breathing, gaze, IK, interactions) | IN PROGRESS | 8 choreography recipes (incl. handshake/high-five/hug), 14 distinct acting gestures, real-rig clip layers; no per-limb masks, foot IK or gaze targets |
| R05 | Persistent creative library (SQLite, versions, dependencies, packs, search) | INTEGRATED | 99 starter publications + additive upgrade; 20k benchmark search ~30-40 ms / last page ~53 ms; forge adds review-gated generation |
| R06 | Expanded reviewed creative inventory | IN PROGRESS | 99 starter publications, 10 locations, 23 prop kinds, 8 interactions, 13 cue types, 30 recipes, 5 pilots; flagship batches add more (see flagships doc) |
| R07 | Autonomous missing-asset request ? generation ? review ? publish | AUTOMATICALLY VERIFIED (controlled demo) | Asset Forge 14 tests + HTTP test + fresh-process reuse demo; deterministic declarative specs, no arbitrary code or paid service |
| R08 | Human editor without JSON for common workflows | IN PROGRESS | Studio project switcher/deep links/conflict rebase/drawers/acting/camera/a11y browser-verified; timeline graphics/opening/schedule shortcut verified; timeline trim still pointer-only |
| R09 | Agent API parity and collaboration safety | INTEGRATED (partial) | checked transactions, locks, preview, snapshots, forge/branching discovery, rebase-retry; full operation parity matrix still open |
| R10 | Persistent characters, relationships, knowledge, canon isolation | INTEGRATED (partial) | universe store + witness/knowledge tests + branch-winner-only canon receipts; deeper arcs/possessions/history missing |
| R11 | Autonomous episode/series production | IN PROGRESS | season/factory/autopilot + forge + flagship offline producer; no free-form LLM brief?script loop or automatic visual repair yet |
| R12 | Multiple stations, guide, schedules, XMLTV | INTEGRATED | seeded stations, branch-overlay schedule + guide tests, programming UI with draft slot shortcut |
| R13 | Audience participation and mid-episode branching | AUTOMATICALLY VERIFIED (tests + browser) | 16 branching tests incl. real HTTP/restart; poll activation at line offset, tie/zero/default/fallback, bounded branch playout, viewer/control flows |
| R14 | Reliable continuous playout / local HLS | IN PROGRESS | 300.22 s browser soak passed (6,007 draws, max draw gap 64 ms, 0 errors); HLS persisted intent + supervisor + real-process restart acceptance; 24h unverified |
| R15 | Flagship productions A?E | AUTOMATICALLY VERIFIED + VISUALLY VERIFIED (sampled video frames) | 9 validated episodes + channel 82; 9 MP4s exported and media-verified (18,217 frames total, 0 hash/ffprobe/decode failures); Production E key 3-way vote verified on live server; decoded frames inspected; full real-time motion review remains open |
| R16 | Cross-production asset reuse demonstration | AUTOMATICALLY VERIFIED (fresh process) | `scripts/demo-reuse.mjs`: 2 missing assets generated/published then reused by a separate agent process via library search with identical IDs/versions/hashes, 0 Phase-B forge calls, 0 new items |
| R17 | Performance benchmark and optimization | AUTOMATICALLY VERIFIED | Windows 0?32 actor baseline: 5.41?3.58 ms empty, 29.56?25.57 ms at 32; 354-frame parity 0 changes, 570 cache parity checks; rig drawing is residual bottleneck |
| R18 | Independent acceptance A?Z with visual/media evidence | IN PROGRESS | A?L, P, R?V, Y?Z have automated/browser/media evidence; H is partial visual review; M/N/O/X/W have flagship/browser evidence but extended operational/runtime gaps; see section 6 and `docs/flagships.md` |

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
| A | Human-only creation without AI | AUTOMATICALLY VERIFIED (browser) | `accept-studio` creates/edits/reopens 3-actor short with acting/camera; `accept-ui` Producer/Viewer; no provider keys |
| B | Agent-only creation via structured tools | IN PROGRESS | `creative-api`, forge HTTP, branching HTTP tests pass; flagship agent production script pending |
| C | Human-agent collaborative editing | AUTOMATICALLY VERIFIED | Studio conflict-rebase browser check (external edit + UI edit both kept); rooms/API tests |
| D | Protected human changes | AUTOMATICALLY VERIFIED (tests) | creative-api lock/unlock, snapshot restart checks; sparse acting lock fix tested |
| E | Voice-disabled operation | AUTOMATICALLY VERIFIED | default off, mock/provider tests, every browser acceptance run has no keys and voice disabled |
| F | Arbitrary character counts | AUTOMATICALLY VERIFIED | Windows 0?32 benchmark, 0/1/2/many stage + bridge tests |
| G | Real AssetRizz compatibility | AUTOMATICALLY VERIFIED (pinned sample) | 207-file snapshot digest, real-rig export tests, Stage/Library browser journey |
| H | Editable custom animation | IN PROGRESS | motion editor/unit tests, 14 generated gestures, 8 choreography recipes; sampled frames reviewed in flagships; full real-time animation quality review open |
| I | Multi-character interactions | AUTOMATICALLY VERIFIED (tests) + VISUALLY SAMPLED | 8 recipes + contact math tests; flagship handshake/hug/cup-pass motion frames inspected; sleeve deformation remains an art limitation |
| J | Reusable asset creation/retrieval | AUTOMATICALLY VERIFIED | library 14+ tests, forge 14 tests, HTTP tests, reuse demo; `docs/reuse-demo.md` |
| K | Cross-production reuse | AUTOMATICALLY VERIFIED | fresh-process demo: identical IDs/versions/hashes, 0 new items/forge calls in Phase B |
| L | Missing asset generation/repair | AUTOMATICALLY VERIFIED (controlled) | Asset Forge lifecycle: request?validate?review?publish?fulfill; invalid specs zero writes; bounded retries/cancel/recovery |
| M | Character development across episodes | AUTOMATICALLY VERIFIED (tests + flagships) | universe/witness/branch canon tests; flagship A?B?C?D?E continuity + Production E winner-only canon on real server |
| N | Professional camera coverage | AUTOMATICALLY VERIFIED (tests) + VISUALLY SAMPLED | 4 coverage strategies + pin editor; flagships use focus/zoom singles, two-shots, inserts, wides; decoded frames reviewed; no occlusion-aware planner |
| O | Broadcast graphic customization | AUTOMATICALLY VERIFIED (tests) + VISUALLY SAMPLED | 13 cue types, 4 packages, opening/default cue APIs; flagship lower thirds/ticker/chart/countdown/credits/bumpers seen in decoded MP4 frames |
| P | Complete media export | AUTOMATICALLY VERIFIED | FFmpeg tests + real-rig media + nine flagship MP4s verified by size/SHA-256/ffprobe/exact frame count/decoded RGB frames; silent exports by design |
| Q | Multiple stations | INTEGRATED | seeded stations, station creation via Producer, schedule/branch overlays |
| R | Television guide | AUTOMATICALLY VERIFIED (tests + browser) | accept-ui guide window/details; schedule/XMLTV branch tests; flagship guide listing pending |
| S | Audience participation | AUTOMATICALLY VERIFIED (live-server flagship poll) | 3 viewer cookies voted on channel 82, timed poll auto-closed, winner aired, loser proposal stayed proposed; chat moderation tests |
| T | Mid-episode branching | AUTOMATICALLY VERIFIED | episode `decisions` schema, timed activation, bounded window, parent resume, viewer/control UI, HTTP/restart tests |
| U | Canonical consequence isolation | AUTOMATICALLY VERIFIED | universe tests + branching integration: only effective winner publishes canon; losers never air/publish |
| V | Restart recovery | AUTOMATICALLY VERIFIED | network/creative/factory/branching restart tests; `accept-hls.mjs` real-process HLS auto-resume |
| W | Provider failure recovery | IN PROGRESS | HLS watchdog/retry, factory retry, provider mock failure tests; no adversarial long outage or real voice provider test (voice intentionally disabled) |
| X | Extended continuous playback | IN PROGRESS | passing 300.22 s browser soak (10 stations, 6,007 draws, max draw gap 64 ms, 0 errors) + real-process HLS restart; no 24 h run and no multi-hour HLS soak |
| Y | Existing project migration | AUTOMATICALLY VERIFIED (tests) | copy-on-migrate, pin validation, additive starter upgrade, legacy bridge tests |
| Z | Full integrated regression suite | AUTOMATICALLY VERIFIED (current) | `TV_VERIFY_EXPORT=1 npm test`: 228 pass / 0 fail / 0 skip at `996cfdc`; rerun final commit |

## 7. Measurements, evidence and artifacts

### Baseline tests
- `npm test` on `7b54258`: 178 pass, 0 fail, 1 skip, 8.2 s.
- Real-rig targeted run with `TV_VERIFY_EXPORT=1`: 9 pass, 0 skipped, 2.1 s.

### Final integrated verification (branch studio/completion-program)

- `TV_VERIFY_EXPORT=1 npm test` with `ASSETRIZZ_ROOT=data/real-rigs`: **241 pass, 0 fail, 0 skip** at
  commit `effffa0` (after fixing a random-port flake in `tests/creative-api.test.mjs`).
- `accept-ui.mjs`: Producer edit/save/reload/preview, live viewer switching/guide, all 15 control panels.
- `accept-stage.mjs`: six real rigs, Stage round trip, Library round trip, Dizzy draws, guide/live playback.
- `accept-studio.mjs`: project switcher/deep links, 3-actor acting/camera, conflict rebase, drawers at
  1366?768/1024?768/390?844, dialogs, focus, keyboard canvas (981 optional upstream image requests
  unavailable locally were recorded and ignored; no local API/page failures).
- `accept-timeline.mjs`: opening sequence, cue creation, title/detail edit, save, schedule shortcut.
- `accept-hls.mjs`: real process auto-resumed channel 1 without POST; valid 47,188-byte TS segment.
- `demo-reuse.mjs`: fresh-process asset generation/reuse proof (see `docs/reuse-demo.md`).
- `accept-flagships-install.mjs`: channel 82 install, viewer + guide visibility, repeat refusal.
- `demo-flagship-interactive.mjs`: scheduled 3-way poll, aligned 2:00 branch, parent resume, winner canon.
- `verify-flagships.mjs`: 9/9 MP4s verified (H.264 1280?720@12, 18,217 total frames, hashes, decoded frames).
- `scripts/review.mjs --strict`: 30 recipes, 0 errors, 0 warnings.
- Isolated browser playout soak: 300.22 s passed (6,007 draws; max draw gap 64 ms; 0 errors).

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

## 10. Remaining limitations and next priorities

State labels above distinguish tested code from operational proof. Known gaps after this program:

- **Runtime proof:** only 300.22 s of browser playout and a short real-process HLS restart were measured;
  no 24 h continuous run, multi-hour HLS soak, or multi-viewer capacity test exists yet. Start a 24 h
  isolated soak from this commit before making a 24/7 reliability claim.
- **Autonomy:** Asset Forge and the flagship producer are deterministic declarative workflows, not a
  general LLM brief?script?review?render?repair loop. Autopilot expands saved templates; research/editorial
  verification for factual programming is still manual.
- **Animation quality:** no IK, foot planting, gaze targets, per-limb masks or additive layers; upstream
  AssetRizz sleeves stretch on wide gestures; dense eight-person wides overlap and captions hide lower legs.
  Real-time motion review of full flagship episodes is still a human/QA task.
- **Interactive coverage:** Production E's key three-way `topper` decision is wired on the live server;
  the later `toast` and `last-slice` manifest decisions remain prepared but require sequential overlay
  chaining. Production C's and A's on-screen poll prompts are staged graphics, not auto-armed polls.
- **Editors and bridge:** Studio timeline trim/ruler drag is pointer-only; TV?Studio bridge still reports
  and drops some scenery, props, camera paths and audio; legacy two-seat desk episodes remain a separate
  rendering branch. Timeline editing does not yet expose every camera/blocking/audio track.
- **Library/content:** 99 starter publications and flagship harvested drafts are far below the long-term
  inventory targets; rights metadata is optional, search is substring scan (benchmarked to 20k rows), and
  `uses` counts require explicit `use` actions. No automatic expiry/retention policy for MP4 renders.
- **Operations/security:** trust boundary is loopback operator + signed viewer cookie + scoped agent token;
  no multi-tenant identity. Windows `writeJson` retries transient sharing violations. HLS remains loopback,
  in-memory segments, two encoders, fallback stubs until matching renders exist.
- **Research findings still open:** automated WCAG contrast checks for cue palettes, XMLTV DTD validation,
  loudness/true-peak normalization (exports are intentionally silent; no speech synthesis tested), durable
  room undo history, revision/undo protection for `universe.json`.
- **Test harness note:** `accept-studio.mjs` records but ignores unavailable optional upstream artwork
  requests when running against a local rig-only `ASSETRIZZ_ROOT`; local API, page and script failures
  still fail the run. `creative-api.test.mjs` now uses OS-assigned ports to remove a startup race.

## 11. Resume instructions

1. Read this ledger, `git status -sb`, `git log --oneline -5`, and `docs/expansion.md`.
2. Confirm env: `TMPDIR`, `ASSETRIZZ_ROOT`, `data/real-rigs/SHA256SUMS`; run `npm test`.
3. Inspect active subagent/workstream ownership in section 5; do not let two agents edit the same
   shared file without coordinator integration.
4. Continue from the lowest-numbered incomplete requirement in section 4 / gate in section 6,
   update state only with commit-tied evidence, and append integration history.
5. Before handoff: run full suite, real-rig export tests, browser acceptance, review script and a
   fresh-data server smoke test. Report failures honestly.
