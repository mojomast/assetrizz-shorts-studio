# Decisions

## D-001 Keep vanilla multi-page frontend
No framework rewrite. Shared CSS/modules + incremental migration preserve all 415
baseline tests and legacy advanced controls. Reversible, low risk.

## D-002 Distinct identities resolved by one context module
`project`/creativeProjectId and `episodeId` are not interchangeable. The context
module resolves explicit URL query first, then page-specific adapter state,
then recoverable local preference, and never substitutes an unrelated item when
an explicit id was requested. Missing/deleted ids surface a clear message.

## D-003 Shell is additive above legacy pages
Existing page headers and controls are preserved; the shared operator bar is
prepended and legacy page CSS is untouched except deterministic layout offsets.
No nested iframes.

## D-004 Viewer remains separate
`watch.html` does not load the admin shell or privileged APIs. On the dedicated
viewer listener only allowlisted viewer files are served.

## D-005 Persistent Director uses the existing creative API
Shared shell Director drawer uses `/api/creative/projects/:id/messages` and the
same per-project transcript as `/create.html`. It is hidden on pages without a
resolvable creative project and offers a direct link to Create instead. No second
chat store is created. Target context is sent through the existing selection
field and/or added as visible context in the prompt; consequential actions still
go through the existing validated revision/API paths.

## D-006 Network workspace reuses real APIs and deep tools
`network.html` presents grouped overview and quick real operations using
`/api/tv`, `/api/tv/jobs`, `/api/tv/revisions`, `/api/audience/*`, `/api/factory/*`,
`/api/autopilot/*`, `/api/hls/*`, `/api/ops/*`; advanced editors open
`control.html?episodeId=...#section` or `ops.html`. No fake buttons.

## D-007 Publish workflow records explicit station schedule/inventory action
Publish uses existing `station.save`, `station.take`, schedule/programming
metadata and network revisions. It distinguishes playlist membership from timed
broadcast slots, preserves the selected episode snapshot/version, and reads back
authoritative state before confirming success. Series uses existing station/
programming fields or episode label metadata without inventing conflicting server
schema; UI wording makes that clear.

## D-008 Design tokens prefixed `--rz-`
Avoid colliding with legacy `--accent/--gold` variables while providing one
approved token system for shell and new surfaces.

## D-009 Local icons and no external runtime dependencies
Inline SVG icon set; no CDN fonts/icons; works offline/private.
