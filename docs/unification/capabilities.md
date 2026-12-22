# Capability preservation matrix (living)

Detailed source audits: `audit-creative.md`, `audit-network.md`,
`audit-context.md`, `audit-tests.md`. This file records the integration rule for
each capability: preserve the real implementation, expose it through the shared
shell/context, and never replace advanced controls with incomplete copies.

| Domain | Existing implementation (source of truth) | Unified entry | Status |
| --- | --- | --- | --- |
| Conversational creation | `create.html/.mjs`, `/api/creative/projects/*` | Create | Preserved + shell/context integration |
| Shorts Studio stage/editor | `index.html/.mjs`, `/api/projects/*` | Home > Start manually; Create workspace link | Preserved; shell appended |
| TV Producer screenplay/acting/preview/cast/sound | `produce.html/.mjs`, `/api/tv` | Create > Story; Home recent | Preserved; deep-link `episodeId` |
| Stage blocking/props/entrances | `stage.html/.mjs` | Create > Stage | Preserved; deep-link `episodeId` |
| Motion/pose editor | `motion.html/.mjs`, `/api/tv/motion` | Create > Animate | Preserved; deep-link `episodeId` |
| Choreography/interactions | `choreography.html/.mjs`, `/api/tv/choreograph` | Create > Animate/Choreography | Preserved; deep-link `episodeId` |
| Camera/coverage | `coverage.html/.mjs`, `camera.mjs`, `/api/tv/coverage` | Create > Camera | Preserved; deep-link `episodeId` |
| Timeline | `timeline.html`, `timeline-editor.mjs` | Create > Timeline | Preserved; deep-link `episodeId` |
| Creative library / Forge / requests | `library.html/.mjs`, `/api/tv/library`, `/api/tv/forge*` | Library; contextual return links | Preserved; shell/context enhanced |
| Guided Director | `director.html/.mjs`, `/api/director/*` | Create > Director (persistent drawer), guided page linked | Preserved; persistent per-project drawer added |
| Network stations/playlists/take/export | `control.html/.mjs`, `/api/tv`, `/api/tv/jobs` | Network > Overview/Stations/Live Control | Preserved; hub + deep links |
| Programming/schedules/guide XML | `programming.mjs`, `guide.mjs`, `/api/tv/guide.xml` | Network > Programming; Publish; Watch guide | Preserved; publish workflow added |
| Factory/automation/autopilot | `factory.mjs`, `autopilot.mjs`, `/api/factory/*`, `/api/autopilot/*` | Network > Production | Preserved; deep links |
| Audience/chat/moderation/polls/branching | `audience.mjs`, `/api/audience/*` | Network > Audience; Watch | Preserved; viewer polish |
| Universe/canon/continuity | `universe.mjs`, `/api/universe/*` | Universe | Existing module reused in dedicated workspace |
| Ops/HLS/recovery | `ops.html`, `hls.mjs`, `/api/ops/*`, `/api/hls/*` | Network > Operations | Preserved; deep links |
| Viewer | `watch.html/.mjs`, viewer listener allowlist | Watch | Preserved; no admin shell |

Rule: deleting a page is forbidden unless its controls have first been migrated
and independently verified. No legacy pages are deleted in this release.
