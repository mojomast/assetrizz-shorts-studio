# Routes and navigation registry

## Primary navigation (operator authoring shell)

| Label | Route | Notes |
| --- | --- | --- |
| Home | `/home.html` | Unified landing; create/continue/templates/exports/activity |
| Create | `/create.html` | Conversational Director workspace + workspace rail |
| Library | `/library.html` | Existing creative library (characters, wardrobe, props, sets, backgrounds, poses, motions, interactions, cameras, sound, graphics, recipes, collections, favorites, Forge/requests) |
| Universe | `/universe.html` | Worlds, characters, relationships, canon, proposals, continuity |
| Network | `/network.html` | Unified RizzTV operations hub |
| Settings | `/settings.html` | Providers/models, Director/audio/storage/export/appearance/shortcuts/advanced |
| Watch | `/watch.html` | Viewer experience; no admin shell; separate viewer listener at `/` when `VIEWER_PORT` is set |

`/` remains Shorts Studio (`index.html`) for compatibility. `/produce.html`,
`/stage.html`, `/motion.html`, `/choreography.html`, `/coverage.html`,
`/timeline.html`, `/director.html`, `/control.html`, `/ops.html` remain live
legacy/deep-tool pages and keep their existing controls.

## Deep-link query parameters

`project` (creative project id), `episodeId` (network episode id), `stationId`,
`world`, `sceneId`, `workspace`, `tool`, `return` (same-origin return path),
`rangeStart`, `rangeEnd`, `t`. Existing `episodeId` deep links are preserved.

## Workspace rail (creative context)

Story: `/create.html?project=...` (conversational) or `/produce.html?episodeId=...`
Stage: `/stage.html?episodeId=...`
Animate: `/motion.html?episodeId=...`
Choreography: `/choreography.html?episodeId=...`
Camera: `/coverage.html?episodeId=...` (plus Camera tools in `/control.html#camera`)
Sound: `/control.html?episodeId=...#sound` (plus Producer sound panel)
Graphics: `/control.html?episodeId=...#cues`
Timeline: `/timeline.html?episodeId=...`
Preview/Export: `/create.html?project=...` export panel or `/control.html?episodeId=...#output`
Publish: `/publish.html?project=...&episodeId=...`

## Network workspace areas

Overview, Stations, Programming (guide/schedule/inventory/playlists/seasons),
Production (factory/jobs/renders/review/recovery), Live Control (preview/take/
fallback/stream health), Audience (chat/moderation/polls/branching/decisions),
Operations (monitoring/storage/HLS/recovery/diagnostics). Deep links to
`/control.html#...` preserve advanced operations; `/ops.html` remains available.

## Viewer restriction

Viewer-only listener allowlist must remain unchanged: no `unification-shell.mjs`,
`unification.css`, admin pages or `/api/creative/*` on the viewer port.
