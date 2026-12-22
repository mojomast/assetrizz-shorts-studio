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

## Implemented unification integration (final)

- **Shared shell & navigation:** `public/unification-shell.mjs` + `public/unification.css` are loaded by all authoring pages (`home`, `create`, `library`, `universe`, `network`, `settings`, legacy Studio/Producer/Stage/Motion/Choreography/Coverage/Timeline/Director/Control/Ops and component reference). Primary navigation is Home, Create, Library, Universe, Network, Settings plus Watch; active page uses `aria-current`; mobile collapses to a drawer. Viewer `watch.html` and the viewer-only listener never load shell/modules/admin pages.
- **Project/episode context:** `public/unification-context.mjs` resolves URL parameters > page adapter state > recoverable preferences; distinct Studio, creative project and network episode ids are preserved; explicit requested ids are locked against page defaults. Legacy tools report actor/prop/scene/track/playhead/time-range selection to the shell; all Control room tabs honor `episodeId`/`stationId`; Library/Stage/Motion preserve project/return context in URLs; Create supports `?project=`, scene deep links and missing-project handling; Watch supports `?stationId=&guide=1`.
- **Persistent Director:** shell drawer uses the real `/api/creative/projects/:id/messages` conversation and `/api/creative/projects/:id` polling; it resolves a creative project by `project` or linked `episodeId`, shows live context (workspace, episode, selected actor/prop/track/range), passes structured `selection` to revision planning, and shares history with Create. Create's built-in chat remains the primary Director surface.
- **Design system:** approved tokens and `.rz-*` components in `public/unification.css`; local SVG icons; component reference page. Home, Create (rail/layout controls), Network, Publish, Settings, Universe, Library shell and viewer refresh use the shared visual language; legacy advanced tools keep their own functional skins under the shared bar (incremental migration).
- **Home:** real quick-start links, Continue/Running states, recent creative projects, recipes/templates, recent exports (creative renders + TV jobs), network/studio activity, loading/empty/error/retry.
- **Network:** grouped Overview/Stations/Programming/Production/Live Control/Audience/Operations workspace. Real reads/writes for station create/edit/enable, playlist membership/order, export queue/cancel, take-now, revision conflict recovery, plus deep links into every existing advanced Control/Ops tool. Audience summaries read `/api/audience/*`; mutations remain in existing Control audience module.
- **Publish to RizzTV:** real source/version review, station choice/create, metadata title edit (schema permits title only; description has no server field), readiness/broadcastability gate, playlist/rotation, take-next, one-time override (station timezone), recurring weekly slot, explicit replace/conflict handling, atomic `POST /api/tv`, authoritative readback and next-airing/guide links. Series has no server entity: UI explains this and offers an explicit title-prefix helper without persisting a fake series id.
- **Library / Forge:** existing full library, harvest, apply, publish/deprecate/delete, Asset Forge and request features preserved under shell/context; return link is preserved when entered from a production. No separate contextual drawer picker was added beyond the shared shell link/return.
- **Universe:** dedicated world-scoped workspace reusing the full mount (characters, relationships/graph, proposals, canon, knowledge, performance suggestions, continuity, undo) plus `?world=` filtering/tagging.
- **Settings:** real provider/model configuration (masked keys never echoed), model selection, browser-local Create defaults, server temperature/maxTokens, voice-disabled status, audio read-only status, storage/health status, export documentation, appearance density, shortcuts, advanced links. Export default persistence and audio toggles are intentionally read-only because existing Create playback does not consume browser prefs.
- **Viewer:** refined playback/standby/error/retry, now/next/metadata, keyboard shortcuts + help dialog, fullscreen/sound/guide keys, station deep link, responsive guide/audience layout, focus/reduced-motion polish; still viewer-only and separate.
- **Regression safety:** no legacy page deleted; all existing test suites retained; new tests `tests/unification-context.test.mjs` and `tests/unification-shell.test.mjs`.

## Known legacy capability overlaps preserved (not hidden)

Camera/framing remains editable in Stage, Coverage and Control Camera; motion/acting remains in Motion, Stage, Choreography and Director; graphics remains in Timeline and Control Cues; sound remains in Producer/Control/Create; there are still separate Studio/creative/network stores and existing lock/version models. Unification improves navigation/context/design around these real controls rather than replacing them with simplified fakes; deeper consolidation is future work recorded in `remaining-work.md`.
