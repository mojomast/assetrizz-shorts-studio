# Interactive audience branching

RizzTV can pause a parent show mid-episode for a timed audience decision and then air one prepared branch episode before rejoining the normal station schedule. Decisions are editable episode data; the server owns timing, the poll lifecycle, winner resolution, playout windows and canon publication. Manual whole-episode [audience picks](audience.md) continue to work unchanged.

## Episode schema

Add an optional `decisions` array to any saved episode (`episode.save`, `/api/tv`). Schema validation runs in `episode()`; branch episode existence and editorial review are checked by `transact()` against the final network.

```js
{
  id: "parent",
  title: "Crossroads",
  kind: "talk",
  cast: ["May", "Jo"],
  lines: [ /* ... */ ],
  decisions: [{
    id: "bridge",
    title: "Cross the bridge?",
    detail: "The audience chooses the next scene.",
    at: { line: 1, offset: 0.5 },
    openSeconds: 20,
    options: [
      { id: "cross", label: "Cross the bridge", episodeId: "path-bridge" },
      { id: "stay", label: "Stay ashore", episodeId: "path-shore" }
    ],
    default: "stay"
  }]
}
```

| Field | Rules |
| --- | --- |
| `decisions` | Omit or send `[]` for none. Otherwise 1–8 entries with unique `id`s (`[A-Za-z0-9_-]{1,64}`). |
| `title` | Optional text, trimmed, up to 120 characters. Empty text is omitted. Defaults to “Audience decision” in the poll. |
| `detail` | Optional text, trimmed, up to 280 characters. Empty text is omitted. |
| `at.line` | 0-based line index within this episode's `lines`. |
| `at.offset` | Optional seconds into that line, `0 <= offset < line.duration`. `0` is omitted in the normalized form. |
| `openSeconds` | Integer 1–86400. Voting closes at the earlier of `openSeconds` after activation or the end of that parent play. |
| `options` | 2–4 entries with unique option `id`s and unique `episodeId`s. `label` is trimmed text 1–80. Each `episodeId` names another saved episode (not the parent itself). Optional `offset` (seconds ≥ 0, omitted when zero) starts playback partway into the branch episode, so a branch that repeats a shared prefix can begin at its divergence point. `offset` must leave at least 1 ms of playable episode at resolution time or that option is unavailable. |
| `default` | Optional option `id`. Used when there are no votes, or as fallback when the chosen branch is unavailable. |

`decisions` stays on the normalized episode object, is preserved by season expansion and stage/library helpers, and is included in previews, revisions and the viewer snapshot for playing episodes. `transact()` rejects any decision option that references a missing episode (case-sensitive). If the parent episode is listed in an enabled station's playlist or programming, every branch episode must also pass editorial review; an unreviewed factual draft branch fails the same way an unreviewed parent does.

`/api/tv/commands` returns the same shape under `branching` with `branching.example` and endpoint names.

## Decision lifecycle

All timing is logical wall-clock time computed from the station's parent schedule. Branch overlays never move the parent clock.

1. **Activation**: while an enabled station's parent schedule is airing a parent episode, decision `d` becomes due at `slot.start + offsetMs(d)`, where `offsetMs` is the rounded sum of complete lines before `at.line` plus `at.offset`. The server opens a decision poll with `openedAt = activateAt` and `expiresAt = min(activateAt + openSeconds * 1000, slot.end)`. The parent play's `slot.end` is the next playlist loop, programming span or override boundary, so a decision never votes into the next program.
2. **Occurrence dedupe**: each parent play is identified by `episodeId:slotStart:decisionId`. A decision fires at most once per play, including across restarts. The next loop of the same episode is a new play and can fire again.
3. **Auto-close**: when the poll expires the server selects the outcome (below), stores it, commits the branch and publishes canon. A late timer tick still uses `expiresAt` as the logical close time, so the branch window starts at expiry, not when a stalled event loop resumed.
4. **Early close / cancel**: operators and agents with `moderate` scope can `close` an open decision poll (or retry a failed commit) or `cancel` it. Closing early uses the request time as the close time; cancelling discards the outcome, airs no branch and publishes nothing.
5. **Busy station**: the station has one current poll (`open` or `failed`). If a poll is active at a decision's activation instant, or a branch window is airing then, the occurrence is recorded as `skipped` with reason `poll-active` or `branch-active`. Decisions inside a branch episode's own `decisions` field never activate while it airs as a branch.
6. **Manual whole-episode polls**: unchanged (`POST /api/audience/poll`). They cannot open while a decision poll is active, and an open manual poll blocks a scheduled decision for that play (`poll-active`).

### Arming

Scheduled decisions arm automatically. `POST /api/audience/arm` is the explicit, out-of-band form: it opens the named decision's poll immediately for `openSeconds` (or an optional integer `seconds` 1–86400 override) on the station, even if the parent episode is not currently airing. It uses the same ballot, voting, closing, branch playout, fallback and canon rules. Arming is refused while a poll or branch is active on that station. A manual arm does not consume the scheduled occurrence for the current play; that occurrence is skipped as `poll-active`/`branch-active` if it falls inside the manual poll or branch window, or runs normally later if the station is free.

### Durable state, restarts and downtime

- `DATA_DIR/audience.json` stores rooms with `messages`, the current `poll`, recent `occurrences` and the last 20 `armed` entries. Poll fields for a decision include `kind: "decision"`, `decisionId`, `parentEpisodeId`, `parentTitle`, `slotStart`, `armedBy`, `title`, `detail`, `default`, `options` (`{id, label, episodeId, title, count}`), `openedAt`, `expiresAt`, `votes`, `winner`, `effective`, `basis`, `outcome`, `branch`, `committed`, `closedAt` and `status`.
- On startup the server reconciles with wall-clock time: open polls past expiry close at their logged `expiresAt` using persisted votes; a decision whose voting window is still open is opened with its original deadline; a decision whose whole window elapsed while the server was offline is recorded as `skipped` with reason `missed` and is not replayed. Already-closed polls and occurrences are never re-executed.
- A commit failure leaves the decision poll `failed` (voting closed, `Retry branch` / `close` or `cancel` allowed), mirroring manual polls. On startup failed decision polls with a recorded outcome are retried automatically because the commit is idempotent by poll ID.

## Winner, tie, default and fallback

Resolution is deterministic (`resolveDecisionOutcome` in `lib/branching.mjs`):

| Situation | Result | `basis` |
| --- | --- | --- |
| One option has the most votes | That option wins | `votes` |
| Tie for most votes | The earliest tied option in ballot (`options`) order wins | `tie` |
| Zero votes, `default` set | The default option is chosen | `default` |
| Zero votes, no `default` | No branch; parent schedule continues unchanged; nothing publishes | `none` |
| Chosen option's branch episode exists, is playable and passes editorial review | It airs and its canon publishes | `votes` / `tie` / `default` |
| Chosen option's branch episode is missing, unplayable or not broadcastable, and a different available `default` exists | The default option is the effective winner; it airs and its canon publishes | `fallback` |
| Chosen branch unavailable and no available fallback | No branch; parent schedule continues unchanged; nothing publishes | `unavailable` |

`winner` records the option that won by votes (or `null` with zero votes); `effective` records the option actually applied (or `null`). `outcome.fallbackFrom` names the unavailable option on fallback. “Unavailable” covers a missing episode object, an episode with no positive finite line durations, and an episode failing `broadcastable()` (an unreviewed factual draft). A fallback default is documented as the effective winner: it airs for its own duration and only its proposed continuity events publish.

### Canon publication

Only the effective winning branch episode's proposed universe events publish, through `universe.publish(episodeId, pollId)` using the decision poll ID as the receipt. Losing options' proposals remain `proposed`, their relationships are not applied, and their episodes never air. A zero-branch outcome publishes nothing. Receipts live in `universe.json`; the network snapshot keeps winners in `network.json` (`winners`) and replays unpublished winners on startup. Repeating the commit for the same poll ID is a no-op: no duplicate branch window, revision bump, published event or relationship.

## Branch playout

When an outcome has an effective branch episode, the server writes a wall-clock window to `network.branches` and increments the network revision in the same persisted snapshot:

```js
{
  stationId: "ch1", pollId: "…", decisionId: "bridge", parentEpisodeId: "parent",
  optionId: "stay", label: "Stay ashore", episodeId: "path-shore",
  start: 1797939325561, end: 1797939329561
}
```

- `end - start` is the branch episode's remaining playable duration after any option `offset` (rounded sum of line durations, matching the playlist loop rule; the stored window carries `offsetMs` when non-zero). The branch airs once; it never loops. At most the 20 most recent windows per station are retained.
- **Aligned branches:** when an option sets `offset: 60`, the overlay begins on the wall clock at the poll close (usually entry time 1:00) and plays the winning branch from local episode time 1:00 through its end. `schedule()` returns `start = branch.start - offsetMs` only so viewers, guides and HLS compute local time from the divergence point; the actual overlay window is still `[branch.start, branch.end)`. Flagship Production E uses three `offset: 60` options (hold/open/nana) so all 3:00 variants share Act 1 and a 2:00 overlay finishes exactly when the parent loop advances to the next programme.
- `schedule(network, station)` in `lib/schedule.mjs` overlays the branch slot `{episode, start: branch.start, end: branch.end, branch: {pollId, decisionId, optionId, label, parentEpisodeId}}` for `start <= now < end`. The half-open window matters: at `now = end` the parent schedule is already on air again.
- **Parent resume**: branch windows overlay the parent schedule without changing `station.start`, `playlist`, programming or `takeUntil`. When the window ends, lookup returns whatever the parent station would be airing at that wall-clock instant, at its normal elapsed position. No time is swallowed and late reconnects join live. Parent slots that will be interrupted are truncated at the next branch start so guides, progress and “Up next” show the cut.
- **Invalid branch**: if the branch episode is missing, unplayable or fails editorial review at lookup time, the overlay is ignored and the parent schedule airs as if no branch existed. `GET /api/audience/state` reports `branch: null` in that case. A disabled station is off air.
- **Viewer snapshot**: `GET /api/tv` on the viewer listener includes branch windows for enabled stations and adds their branch episodes to the returned `episodes` (and rig allowlist) even when the branch episode is not on a station playlist. Branch commits bump `revision`, so clients refetch; window ends need no revision change because windows are absolute.
- **Guide exports and HLS**: `xmltv()` lists the branch window and the resumed parent remainder without overlapping programmes. `current()` (used by `/api/tv/guide.xml`, the viewer and loopback HLS) includes overlays. `schedule(network, station, { overlay: false })` and `at.parent(now)` expose the pure parent schedule for server reconciliation.

## APIs

All routes are relative to `/api/audience/`. POST bodies are JSON and include `stationId`. Operator access means the trusted operator listener or an agent token whose scopes include `moderate`. Viewer access is the loopback viewer listener with its host-issued signed `tv_viewer` cookie.

| Route | Access | Parameters / result |
| --- | --- | --- |
| GET `state` | Public viewer/operator | `?stationId=…`. Adds `branch` (live branch view `{…window, episodeTitle, remainingMs, offsetMs}` or `null`) to the existing approved messages and poll ballot. Decision ballots include `kind`, `title`, `detail`, `options[].label/episodeId/offset/title/count`, `winner`, `effective`, `basis`, `branch`, and the viewer's `choice`; other viewers' `votes` are never exposed. |
| GET `status` | Operator / `moderate` | `?stationId=…`. Returns `{stationId, now, poll, branch, nextActivation, armed, occurrences}`. `nextActivation` is the next future scheduled decision on the parent schedule; `armed` maps explicit arms to their live/outcome state; `occurrences` is recent activation history including `skipped` reasons. |
| POST `arm` | Operator / `moderate` | `{stationId, decisionId, episodeId?, seconds?}`. `episodeId` disambiguates or may be omitted when the decision ID is unique. `seconds` overrides `openSeconds`. Returns 201 `{poll}`; 404 unknown station/episode/decision; 409 station disabled, poll active or branch airing. |
| POST `vote` | Viewer signature + cookie | `{stationId, pollId, optionId}` for decision polls (or `episodeId` matching the option's branch episode); manual polls keep `{pollId, episodeId}`. One vote per viewer cookie per poll, 409 for duplicates, late or closed polls, 400 for an option not on the ballot, 403 for missing/invalid cookies. |
| POST `close` | Operator / `moderate` | `{stationId, pollId}`. Ends voting early at the request time and commits the outcome; retries a `failed` commit with the original poll ID and logical window. 409 if not active or if the commit fails again. |
| POST `cancel` | Operator / `moderate` | `{stationId, pollId}`. Cancels an open or failed poll; no branch, no canon. |
| GET `control` | Operator / `moderate` | Existing control catalog (stations, episodes) plus `decisions`: every saved decision with `episodeId`, `episodeTitle`, `decisionId`, `title`, `detail`, `openSeconds` and options. |
| POST `poll`, `chat`, `moderate` | Unchanged | Manual whole-episode polls, moderated chat and moderation keep their existing rules. |

The host router only passes `moderate`-scoped agents (or the operator) into operator actions; the viewer listener never receives operator access. Viewer identity remains a signed browser-profile cookie, not authenticated identity.

## Viewer UI

- `public/audience.mjs` (mounted at `#audience` on Watch and `#moderator` on Control) renders decision polls with title, detail, option labels and branch titles, live vote totals, own vote, countdown, and outcome text (`Winner: Stay ashore → Path: Shore`, `Tie · Ballot order`, `No votes · Default`, fallback and unavailable messages). Viewers can vote until they vote, the poll closes, or it is cancelled. A `[data-branch]` box shows “Now airing: …” with remaining seconds while a branch window is live. Control adds an **Arm a decision now** form (decision picker and optional seconds) and uses `Close & air branch` / `Retry branch`.
- The module dispatches a window `audience` event with each state refresh and continues to listen for the watch page's `tune` event. It polls every two seconds and recovers after disconnects or restarts from persisted state.
- `public/watch.mjs` keeps the existing aesthetic, channel guide, arrow-key stepping and fullscreen behavior. When the current slot has a `branch`, it shows a station-bar `Audience branch` tag and a non-interactive `Audience branch·label · title` pill over the canvas; the title, progress, dialogue, canvas and guide all follow the branch slot, then automatically resume the parent when the window ends. An `audience` event reporting a branch that the current snapshot lacks schedules an immediate `/api/tv` refresh instead of waiting for the 1.5 s poll. Losing branches are never in the snapshot, so they never appear.

## Verification and limits

`tests/branching.test.mjs` covers schema validation, transaction reference/editorial checks, season preservation, outcome rules (majority, tie, default, fallback, unavailable), schedule overlay and XMLTV, activation/open/close timing with mocked timers, early close/cancel, arm, overlapping skips, restart/downtime recovery, failed-commit retry and idempotent startup healing, in-process network+audience+universe integration, and a real HTTP server run including the viewer static allowlist. Run `node --test tests/branching.test.mjs`, `node --test tests/audience.test.mjs`, `node --test tests/network-api.test.mjs`, or the full `npm test`.

Known limits:

- A decision only opens while the server is running or during its still-open voting window at startup; windows missed entirely while offline are skipped, not back-filled with zero-vote defaults.
- Branch episodes air once for a fixed window equal to their own duration; there is no configurable hold length, no branch episode looping and no nested branch decisions.
- `at` is episode-relative and uses the parent play's `slot.start`; a parent play truncated before `at.line + offset` never activates that decision.
- Stations resolve independently; no cross-station polls or multi-winner decisions exist. Manual `station.take` while a decision poll is open leaves the poll open until it closes or is cancelled, after which the branch still overlays the new schedule for its window.
- Loopback HLS inherits `current()` branch overlays if a branch window exists, but renders a branch episode only when that episode already has a matching completed render/export for the station; otherwise the existing fallback slate/encoder behavior applies.
- The viewer cookie is the only per-viewer vote limit; there is no additional per-IP throttling beyond existing chat queue limits.
