# Studio / RizzTV integration ledger

2026-12-22 · branch `studio/network-integration` · baseline `45d3a5b` (merged scene builder `4e68061`; no open PRs/issues returned by gh; 33 tests green). Repository instructions: README, PLUGINS; no AGENTS.md. No upstream art checkout. Catalog counts and rig information are from Studio README and `public/core/rig.mjs`, not a fresh catalog audit.

Goal: let a human or an authorized process take editable writing through local animated programming and station playback, with neither an AI nor a speech dependency. Never let a missing renderer take the guide off air.

## Ownership and data flow

- Coordinator owns server entry, TV routes, versioned network schema, operations, control room, integration and acceptance. Specialist paths below are disjoint. Shared branch, no migrations of existing shorts.
- Story specialist: `lib/shows.mjs` → `lib/network.mjs` seeds a new network only. UX: `produce.*` → POST `/api/tv` checked against revision. Existing shorts remain on their original reducer; collaboration specialist owns room safety and registry.
- Animation: `tv-art.mjs` and `tv-rigs.mjs` → camera/graphics: `tv-frame.mjs` → editor, viewer and render worker. Unbound seats use built-in art. [Rig integration](rigs.md) adds optional library resolution, editable joint motion, the Shorts bridge and offline fixture verification. Upstream metadata was inspected; upstream artwork was not downloaded or visually verified.
- Network: station playlists and epoch → `lib/schedule.mjs` → `watch.*` and XMLTV. Viewer draws locally from saved inventory instead of paying for continuous encoders. This is clocked simulation, not a transport stream.
- Participation: audience module → winner transaction → continuity specialist's universe store. Winner handoff recorded before publication to support idempotent replay. Control room mounts specialist browser modules. Viewer port uses an allowlist instead of exposing the editing server.
- Single writer per DATA_DIR. Network JSON uses atomic rename, version 1, bounded provenance list; JSON chosen to preserve Node-only local startup. Back up the whole directory while stopped. Keep legacy Studio private; loopback access is trusted operator access.

## Resume

Inspect `git status`, `git log -3`, run `npm test`, start with a disposable DATA_DIR, exercise `/produce.html`, `/timeline.html`, `/control.html`, `/watch.html`. Review specialist research and test evidence under docs and tests. `9dabcea` integrated the first working loop; `3af9303` added the format pack, scheduled inventory, version protection and automated production. Subsequent changes include the [conversion bridge](bridge.md), [timeline](timeline.md), [local HLS](hls.md) and range renders. See the [README](../README.md) for workflows and actual captures. Verify at least one fresh directory because existing network inventories intentionally do not reseed on startup.

### Evidence and outstanding work

- `TV_VERIFY_EXPORT=1 node --test --test-concurrency=2 tests/*.test.mjs` exercised 114 tests before the five timeline tests were added. The five timeline tests passed separately. `tests/network-api.test.mjs` covers agent preview/commit, human conflicts, media downloads, isolation, vote publication, restart and snapshot protection.
- `node scripts/review.mjs --out cache/review --strict` checked the staged pack of 30 episodes with zero errors or warnings. Subjective story quality remains a human decision. [Browser evidence](visual-review.md) includes the actual edits performed and later failures. [Soak results](soak.md) are **not** a continuity pass.
- Next: repeat the full UI script and browser soak on an uncongested runner, correlate browser and external sampling timestamps, and verify transport over longer runtimes. Other open areas include selective undo through unrelated collaborator changes, full operator/agent parity and identity roles, richer audio mixing, further rig support, more visual packages and deployment hardening. A real 24 h soak, optional provider testing and full A–O signoff remain separate evidence gates.
