# Studio / RizzTV integration ledger

2026-12-22 · branch `studio/network-integration` · baseline `45d3a5b` (merged scene builder `4e68061`; no open PRs/issues returned by gh; 33 tests green). Repository instructions: README, PLUGINS; no AGENTS.md. No upstream art checkout. Catalog counts and rig information are from Studio README and `public/core/rig.mjs`, not a fresh catalog audit.

Goal: let a human or an authorized process take editable writing through local animated programming and station playback, with neither an AI nor a speech dependency. Never let a missing renderer take the guide off air.

## Ownership and data flow

- Coordinator owns server entry, TV routes, versioned network schema, operations, control room, integration and acceptance. Specialist paths below are disjoint. Shared branch, no migrations of existing shorts.
- Story specialist: `lib/shows.mjs` → `lib/network.mjs` seeds a new network only. UX: `produce.*` → POST `/api/tv` checked against revision. Existing shorts remain on their original reducer; collaboration specialist owns room safety and registry.
- Animation: `tv-art.mjs` → camera/graphics: `tv-frame.mjs` → editor, viewer and render worker. No AssetRizz requests required here. Headless specialist owns FFmpeg queue and CLI. Sound specialist owns voice adapters and auditions.
- Network: station playlists and epoch → `lib/schedule.mjs` → `watch.*` and XMLTV. Viewer draws locally from saved inventory instead of paying for continuous encoders. This is clocked simulation, not a transport stream.
- Participation: audience module → winner transaction → continuity specialist's universe store. Winner handoff recorded before publication to support idempotent replay. Control room mounts specialist browser modules. Viewer port uses an allowlist instead of exposing the editing server.
- Single writer per DATA_DIR. Network JSON uses atomic rename, version 1, bounded provenance list; JSON chosen to preserve Node-only local startup. Back up the whole directory while stopped. Keep legacy Studio private; loopback access is trusted operator access.

## Resume

Inspect `git status`, `git log -3`, run `npm test`, start with a disposable DATA_DIR, exercise `/produce.html`, `/control.html`, `/watch.html`. Review specialist research and test evidence under docs and tests. Do not treat the initial local loop as full acceptance. Next dependencies: bridge the two authoring models, comprehensive parity and protected edits, scheduled inventory and production orchestration, richer art and audio mixing, transport, multi-user authorization and deployment hardening. A real 24 h soak, provider testing and full A–O signoff remain separate evidence gates.
