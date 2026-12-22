# Unification audit — network, broadcast, viewer interfaces

Branch `studio/unification-release` (base `fcdfeb5`). Read-only inspection of `public/control.*`, `watch.*`, `guide.*`, `programming.mjs`, `audience.mjs`, `autopilot.mjs`, `factory.mjs`, `season.mjs`, `universe.mjs`, `ops.*`, `hls.mjs`, `bridge.mjs`, `editorial.mjs`, `versions.mjs`, `produce.*`; `server/network.mjs`, `server.mjs`, `server/{audience,universe,factory,autopilot,inventory,hls,revisions}.mjs`; `lib/{network,editorial,schedule}.mjs`; `docs/{network,programming,universe,audience,factory,ops,library-api,hls}.md`. No `docs/vision*.md` exists in the repo.

## 1. Surfaces, identity, persistence

| Surface | Entry | Listener / access | Persistence |
|---|---|---|---|
| Studio | `/` | Operator port, unauthenticated (same-origin only) | Studio project store (`/api/projects`), SQLite library |
| Producer + Station dialog | `/produce.html` | Operator port | `season.json`-style recipes + `network.json` |
| Control room | `/control.html#<tab>` | Operator port (all 6 scopes) | `network.json` + per-subsystem files |
| Planner | `/director.html` | Operator or `edit`-scoped agent | `network.json`, conversation store, library |
| Watch (preview) | `/watch.html` (operator port) | Operator view of the **viewer** payload | none (client state only) |
| Watch (viewer) | `/` on `VIEWER_PORT` (8796) | Viewer allowlist, loopback only, no auth | `tv_viewer` signed cookie |
| Ops | `/ops.html` | Loopback operator only | read-only + prune |
| Agent | `TV_AGENT_PORT` (8797) | Exact Bearer token, loopback, env scopes | same files as operator |

Identity model:
- **Studio project**: `/api/projects` id + meta.revision; reducer ops; not addressable by TV APIs.
- **TV episode**: `network.episodes[].id` (slug) inside single `network.json` v1; project vs episode are separate namespaces, linked only by an explicit bridge copy (`meta.studio` opaque carry-over).
- **Station**: `network.stations[].id`; unique `number`; `start` (epoch ms clock anchor), `playlist` (ordered IDs, ≤500), `enabled`, branding, optional `artDirection`/`sound`/`takeUntil`; ≤100 stations. No station-delete operation exists, only `enabled:false`.
- **Station schedule**: `station.programming {timeZone, slots[], overrides[]}` (weekly local HH:MM by IANA zone; overrides epoch ms UTC, ≥5-min granularity in UI) compiled by `schedule(network, station)`; `takeUntil` epoch ms.
- **Branch overlay**: `network.branches[] {stationId,pollId,episodeId,parentEpisodeId,optionId,label,offsetMs?,start,end}`, derived from winning decision polls; never mutates the parent station clock.
- **Library item**: `library.sqlite` keyed `id@version` (semver), status `draft|review|published|deprecated`; published rows immutable; its own revision counter.
- **Subsystem files**: `audience.json` (per-station rooms, signing key, polls, votes, arms, occurrences), `universe.json` + `universe-history.json` (revisioned), `factory.json`, `autopilot` run state, `hls.json` (start intent), `renders/`. All require whole-`DATA_DIR` backup and one server per directory.
- **Global conflict model**: one `network.revision` CAS for every write; `station.take` moves episode first and sets `start=now`; saves are full objects, never patches.

## 2. Capability matrix

| Capability | UI location | API | Notes / gaps |
|---|---|---|---|
| Station create/edit/brand/enable, playlist add/reorder/remove | **Producer** `/produce.html` → "Stations & playlists" dialog (not in control room) | `POST /api/tv {station.save}` via Save changes batch | Control room only selects a station. No delete/archive, no clone, no schedule fields in this dialog. |
| Weekly schedule / overrides / timezone | Control `#programming` | `GET /api/tv`, `POST /api/tv {station.save}` | Preview shows 10 airings. Switching stations discards edits. Override/preview inputs are UTC; guide/watch display browser-local time, not station zone. |
| Guide (grid) | Watch `#gridGuide` on both pages (`guide.mjs`, `watch.mjs`) | `GET /api/tv` | 2-minute rolling window on shared scheduler; favorites + reminders in `localStorage`; stops at off-air gap; no station-zone label. |
| Guide (XMLTV) | Control header link + `/api/tv/guide.xml` | `GET /api/tv/guide.xml` | Next hour only; UTC seconds; skips too-short airings/gaps; viewer-accessible. |
| Take now (live control) | Control `#output` | `POST /api/tv {station.take}` | Moves to front, resets clock; with programming sets `takeUntil` to episode end (beats locked slots). No scheduled-take, no countdown, no undo except snapshot restore/take again. |
| Export MP4 / review | Control `#output` | `POST/GET /api/tv/jobs`, `GET /api/tv/media/:id`, `storyboard.png`, `frame.png`, `captions.srt` | Render scope. Exports are independent of air; edits require re-export. Job list polled every 3 s only while tab visible. |
| Season builder | Control `#season` | `POST /api/tv/season` (preview) then `POST /api/tv` batch `episode.save` | All-or-nothing at one revision; no partial save; not linked from Produce. |
| Automation (render+append) | Control `#factory` | `POST /api/factory/queue`, `GET /status`, `POST /cancel` | Operator or agent `render`+`schedule`. Verifies local MP4 then appends episode to loop end. Cannot add episodes already in loop; no scheduling; completion order can differ. |
| Season autopilot | Control `#autopilot` | `POST /api/autopilot/{preview,start,cancel}`, `GET /status` | Operator or agent `edit`+`render`+`schedule`. Saves batch then queues factory jobs; one run at a time; cancel leaves saved episodes in loop. |
| Audience chat + polls | Control `#moderator` (nav label "Audience"); Watch `#audience` | `/api/audience/{state,chat,vote}` (viewer); `control,status,poll,close,cancel,moderate,arm` (operator/`moderate`) | Poll win = `station.take`; failures need retry/cancel; one current poll per station; status extras (`armed`, `nextActivation`, `occurrences`) returned but not rendered. |
| Branch decisions | Same panels (`#moderator`, `#audience`) | `POST /api/audience/arm`, `close`, `cancel` | Auto-open while parent airs; branch overlays schedule in `network.branches`; winner's canon published by `pollId` receipt. No control-room list of upcoming decisions. |
| Story universe / canon | Control `#universe` | `/api/universe/{state,characters,relationships,events,knowledge,performance,history,analysis,context,undo}` | Scope `continuity`. No HTTP publish; only poll winners publish. API supports `?world=` / `world` tagging but `universe.mjs` never sends or filters it. |
| Editorial review | Control `#editorial` | `POST /api/tv {episode.save}` | Only `news`/`documentary` can be `factual`; all lines need citation + review. Gate is invisible in pickers; failures only on save. |
| Versions, locks, snapshots | Control `#versions` | `GET/POST /api/tv/revisions` | Tracks `dialogue, camera, …` or station `all`; locks apply to edits, not to take/poll scheduling; snapshots restore by new full save. |
| Local HLS playout | Control `#hls` | `POST /api/hls/{start,stop}`, `GET /api/hls/status|health`, `GET /api/hls/:stationId/index.m3u8` | Loopback operator; ≤2 encoders; in-memory segments; uses matching export or station card; not linked from Watch. |
| Inventory / retention / cleanup | **Standalone** `/ops.html` (no nav link anywhere) | `GET /api/ops/inventory`, `POST /api/ops/inventory/prune`, `GET /api/ops/library`, `POST /api/ops/library/cleanup`, `GET /api/ops/guide/validate`, `/commands` | Loopback operator only; dry-run then apply; no automatic retention. |
| Shorts bridge | Control `#bridge` | `GET /api/projects`, `GET /api/tv`, `POST /api/tv` or `POST /api/projects` | One-way snapshot copy; no sync after save. |

## 3. How an episode gets "published" today

There is no Publish action. An episode is on air iff (a) its `id` is in an enabled station's `playlist`, `programming.slots`, `programming.overrides`, or a scheduled parent's `decisions[].options`, and (b) `broadcastable(episode)` holds when the network save commits.

1. Create/save the episode (`episode.save` from Producer, Stage, Director, bridge, library, season, autopilot).
2. Optional: queue Factory to render + append; or skip and rely on browser playout.
3. Add to a station loop: Producer's Save changes batch (episode + station ops), or programming slot/override in Control `#programming`, or API `station.save`/`station.take`, or Factory/Autopilot append.
4. Watch re-fetches `/api/tv?since=revision` every ~1.5 s and airs episodes **live from script JSON**; exports/HLS are optional.

What is missing for a clear "Publish to RizzTV" workflow:
- **No single entry point or verb.** Publication is scattered across Producer's Save changes, Control → Schedules, Control → Automation, Autopilot, and raw `station.save`; Control `#output` offers Take + Render but not Add to channel.
- **No draft vs published episode state.** Saving is editing; editing an episode in a loop changes what airs on the next poll. "Published" already means three other things (library immutability, universe canon, Producer's "Save changes to publish all edits").
- **Version instability.** Playlist/slots hold bare episode IDs, so a live episode is pinned to `head`, not to a cut; no immutable published version, no render↔revision pin, no "what changed since export" indicator (only HLS/Factory silently fall back to station card after edits).
- **Conflicts.** Every edit anywhere bumps the single `network.revision`, so unrelated work fails with 409; Programming discards its draft on reload, Producer blocks save and asks to copy edits. No per-object ETag, no merge, no conflict diff.
- **Timezones.** Weekly slots use station IANA zone, overrides/previews use UTC, Watch/Guide render browser-local, XMLTV emits UTC; no operator-facing zone label or local-time override entry, no post-save "next airing" confirmation or DST preview.
- **Gating visibility.** Broadcastability and lock state are not shown in episode pickers; an unreviewed factual draft can be selected and only fails at commit.
- **Unpublish/retire.** No remove-from-all-stations, no station delete/archive, no "unpublish" for a live episode beyond manual playlist edits.

## 4. Viewer security boundaries

- **Operator port** (`PORT` 8795, `HOSTS`, default `127.0.0.1`): zero authentication; full Studio + TV APIs with all permissions (`edit, schedule, render, editorial, moderate, continuity`); watches `/watch.html` are operator views. `/api/ops/*` and `/api/hls/start|stop` add loopback + reject `Forwarded`/`X-Forwarded-For`. Docs correctly forbid exposing/proxying it.
- **Viewer port** (`VIEWER_PORT` 8796, hard-bound loopback, `handle(req,res,true)`): GET-only allowlist of static files (`watch.*`, `guide.*`, `audience.mjs`, `core/*`, `lib/*`), `/api/tv` (enabled stations only; episodes limited to playlist/schedule/branch IDs and broadcastable; editorial reduced to `{mode}`), `/api/tv/guide.xml`, filtered `/api/tv/catalog` + `/assets/rizz/*`, and audience `state|chat|vote`. Everything else 403/404. `tv_viewer` cookie is a signed random browser-profile ID — no identity proof; rate limits rely on it.
- **Agent port** (`TV_AGENT_PORT` + `TV_AGENT_TOKEN`): exact Bearer token, loopback only, `TV_AGENT_SCOPES` from env (default read-only). Route gates: autopilot needs `edit`+`render`+`schedule`; factory `render`+`schedule`; universe `continuity`; creative `edit`; ops and HLS start/stop always require `operator`; sound/voice denied to viewers/agents.
- **Boundary nuances to harden:** viewer isolation is enforced by ordering in `server.mjs`/`network.mjs` (the `if(viewer) return denied()` cut plus per-route `!viewer` checks), not by a single gate; `/api/showrunner/` is reachable with an `edit`-scoped token even on the viewer port (needs token + loopback), and agent scopes are not bound to the agent port. `/watch.html` assets are served from the operator port too, so "which port" matters more than "which file". Cookie-less clients get 403 on chat/vote but can still read `state`.

## 5. Top 10 unification opportunities

1. **One Publish-to-RizzTV action** on an episode (Producer + Control): choose station(s), loop vs weekly slot vs one-time, preview next airings in station zone, then commit `episode.save`+`station.save` atomically.
2. **Immutable published cut / playlist pin** (episode id + revision or snapshot hash) so edits become drafts until explicitly re-published; surface "live version vs working copy".
3. **Put station management, Programming, and Automation under one "Broadcast" hub** (single nav, shared station selector, unsaved-change guard); add Ops and HLS links to that nav.
4. **Decompose network revision conflicts**: per-episode/per-station revisions (or ETags) with 3-way merge, or at minimum preserve drafts and show a diff before 409 retry.
5. **One scheduling/airing view**: unify Guide (2-min grid), Programming preview, XMLTV, and "Up next" on a shared station-timezone formatter with a visible zone label and local-time override entry.
6. **Unify audience + branching control**: merge chat moderation, manual polls, decision catalog, armed/next-activation, and recent occurrences into one station-scoped room view; render status fields already returned by the API.
7. **Draft/publish vocabulary cleanup**: reserve "published" for one concept across Studio, library, universe, and station publication; rename Producer's "Save changes to publish all edits" and library actions accordingly, and label on-air episodes "On air" vs "In library".
8. **Editorial + lock preflight in pickers**: annotate episodes with broadcastability, lock state, and "needs render" before save; offer inline "Review & publish" for blocked factual items.
9. **Consistent write-time validation and discovery**: one capability/commands index covering TV, ops, HLS, audience, universe, autopilot/factory (and Studio `/api/capabilities`), used by UI to disable unsupported actions; expose `world` tagging/filtering in Universe UI.
10. **Unified retention/publish lifecycle**: link Factory jobs, HLS playout, and episode revisions so publishing knows whether a verified matching render exists; optional auto-prune policy with operator approval instead of manual `/ops.html`.

## 6. Regression risks

- **Watch is a live JSON renderer**: pinning or splitting revisions must keep `/api/tv?since=` polling, viewer payload filtering, and branch overlay fields (`branches`, `episodeId`, `offsetMs`, `start`, `end`) intact or existing clients break silently.
- **Viewer filtering regressions**: any new endpoint or field added to `/api/tv` must be re-checked against viewer allowlist; adding `editorial` details, drafts, or non-enabled stations to the shared network shape would leak to viewers.
- **Take semantics**: `station.take` resets `start` and sets `takeUntil` only when `programming` exists; poll wins, retries, and branch decisions depend on that exact behavior and on idempotent `pollId` receipts. Changing clock handling risks duplicate timers/branches after restart.
- **Revision coupling**: tests and clients assume a single integer `network.revision`, `state.history` (last 200), `winners`, and `preview:true` no-persist; splitting revisions or adding server-side drafts must keep old 409 messages and snapshot/restore paths working.
- **Persistence compatibility**: `network.json` v1 is rejected on any other version; new fields must stay optional and normalize on load, and backup/single-writer assumptions must not be broken by concurrent file access.
- **Time/DST math**: weekly slot wrap, spring-forward gaps, fall-back repeats, cross-midnight blocks and `scheduledIds` are shared by Guide, Watch, XMLTV, HLS, Factory, and editorial checks; a unified scheduler must be tested against `docs/programming.md` rules.
- **Editorial gate**: moving or pre-annotating the `broadcastable` check must not let unreviewed factual episodes into enabled playlists, scheduled slots, decision options, Factory, or HLS fallbacks.
- **Lock and snapshot enforcement**: locks are enforced in `change()` for every writer (HTTP, factory, autopilot, showrunner, polls); bypassing `change()` for a new publish path would defeat them.
- **Audience cookie and moderation invariants**: per-station single poll, 50 approved / 100 pending / 3-per-viewer limits, 409 on duplicate/stale actions, and branch-window reconciliation on startup are relied on by tests and viewers.
- **Ops/HLS loopback guards**: keep `Forwarded`/`X-Forwarded-For` rejection and operator checks if these routes move into a unified nav or get proxied accidentally.
