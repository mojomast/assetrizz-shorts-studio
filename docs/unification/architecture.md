# Architecture

## Decision

Keep the existing zero-dependency Node server and multi-page vanilla ES-module
frontend. A new single-page framework is not justified and would put working
Studio/TV features at risk. Unification is achieved with shared client modules,
shared CSS, consistent navigation, deep-link context and new workspaces that call
the existing HTTP APIs directly.

## Server boundary

`server.mjs` keeps its static allowlist and routes `/api/creative/*`, `/api/tv*`,
`/api/universe/*`, `/api/audience/*`, `/api/sound*`, `/api/library` through
`server/network.mjs`. No new privileged endpoint is exposed on the viewer-only
listener. New pages are static files under `public/` and work on the trusted
operator listener.

## Shared client modules (coordinator-owned)

| Module | Responsibility |
| --- | --- |
| `public/unification.css` | Single design-system token and component stylesheet; namespaced `.rz-*`; shell layout adjustments. |
| `public/unification-context.mjs` | Authoritative client context contract, URL/deep-link resolution, local preference keys, API lookup, context events and stable URL builders. |
| `public/unification-shell.mjs` | Navigation registry, shared application shell, project switcher, workspace links, job/notification indicators, persistent Director drawer, keyboard shortcuts. |
| `public/unification-icons.mjs` | Local inline SVG icon set (no external icon CDN or font). |

Legacy pages opt in by loading `unification.css` and `unification-shell.mjs`.
The shell prepends one bar above existing page content and leaves existing
controls intact. Context adapters listen to each page's real selectors and update
the shared context; the context module never opens an unrelated last-used item
when a specific URL parameter was requested.

## Context model

Identities are distinct and mapped explicitly:

- `creativeProjectId`: conversational/creative project id under
  `/api/creative/projects/:id` (also Shorts Studio project id when on Studio).
- `episodeId`: network episode id used by TV Producer/Stage/Motion/Library/
  Timeline/Coverage/Choreography/Director/Control.
- `stationId`: RizzTV station id.
- `universeWorld`: world tag in the universe store.
- `series`: station/series grouping value where supported (derived from episode metadata/labels; no invented server field).
- `sceneId`, selections, playhead and workspace are recoverable client state plus
  URL parameters where shareable.

A creative project's `episodeId` links it to the saved network episode. The
server remains authoritative for projects, episodes, schedules and revisions;
localStorage stores only last-selection convenience and layout preferences.

## New workspaces

- `/home.html` - unified landing, continue/recent, templates, exports, activity.
- `/create.html` - existing conversational workspace + shell + workspace rail +
  persistent Director integration.
- `/network.html` - grouped network workspace (real API overview, stations,
  programming, production, live control, audience, operations; deep links to
  existing advanced Control room tabs for every preserved capability).
- `/publish.html` - completed production -> RizzTV publish/schedule workflow.
- `/universe.html` - fictional worlds/canon workspace using existing universe APIs.
- `/settings.html` - provider/model/Director/audio/storage/export/appearance prefs.
- `/library.html` - existing library under the shared shell.
- `/watch.html` - audience viewer; never loads the operator shell.
- `/component-reference.html` - visual fixture for design-system components.

## Error/loading/recovery

Shared shell and new pages use explicit loading, empty and error states. Existing
pages retain their own status/undo/locks/save logic. New pages re-read authoritative
state after mutations and never report success before the API confirms it.
