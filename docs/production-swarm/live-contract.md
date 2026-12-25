# Live swarm contract

Shared by the swarm engine, the Observatory UI, the overlay renderer and the
graphics planner. Additive: existing routes, events and fields keep working.

## Reads

`GET /api/swarm/productions/:id/live` is a small snapshot (no payload dumps):

```json
{ "live": {
  "productionId": "", "title": "", "brief": "", "status": "running", "rev": 12, "cursor": 381,
  "provider": { "kind": "live|demo", "model": null, "fallbackReason": null },
  "progress": 0.42, "elapsedMs": 0, "etaMs": null,
  "concurrency": { "running": 5, "limit": 6, "max": 8 },
  "usage": { "requests": 0, "inputTokens": 0, "outputTokens": 0, "costUsd": 0 },
  "episodeRev": 7, "episodeReady": false,
  "tasks": [{ "taskId": "", "role": "", "department": "", "title": "", "sceneId": null, "layer": null,
    "status": "", "attempts": 1, "dependsOn": [], "critical": false, "startedAt": null, "endedAt": null,
    "durationMs": null, "excerpt": "short human readable result", "error": null }],
  "scenes": [{ "sceneId": "scene-01", "index": 0, "title": "", "location": "", "locked": false, "rev": 3,
    "durationSeconds": 0, "status": "empty|building|preview|approved|stale", "canUndo": false,
    "layers": { "script": "none|working|done|stale|locked", "blocking": "", "animation": "", "camera": "", "sound": "", "graphics": "" },
    "lines": [{ "lineId": "", "actorId": null, "speaker": "", "text": "", "duration": 3, "silent": false }],
    "cues": [] }],
  "cast": [{ "id": "", "name": "", "role": "" }],
  "assets": [{ "id": "", "kind": "", "label": "", "source": "", "status": "" }],
  "findings": [{ "id": "", "sceneId": null, "severity": "", "summary": "" }],
  "edits": [{ "editId": "", "action": "", "sceneId": null, "summary": "", "status": "queued|applying|done|failed", "affectedTasks": [], "at": "" }]
} }
```

`GET /api/swarm/productions/:id/episode?scene=<sceneId>` returns
`{ rev, episode, station, sceneRevs }`: the best current **valid, playable**
episode, buildable from the moment a screenplay exists. Unfinished layers use
sensible defaults. The browser plays it with the shared renderer in
`public/core`. `scene` limits it to one scene. 404 `not_ready` before then.

## Events (SSE, existing `/events` stream)

New types: `scene.updated` `{ sceneId, layer, rev }`, `episode.updated` `{ rev }`,
`edit.queued|edit.applied|edit.failed` `{ editId, sceneId, action }`,
`task.progress` `{ taskId, excerpt }`. Extra fields sit in `metrics`.
Clients fold events locally and refetch `/live` at most a few times a second.

## Edits (`POST /control`, body `{ action, ... }`)

Edits never pause unrelated work. Only tasks that depend on the change rerun;
work in flight for a superseded scene revision is discarded, everything else
continues. They also work after completion.

| action | fields |
|---|---|
| `edit_line` | sceneId, lineId, text?, duration?, actorId? (exact human text, no model call) |
| `add_line` / `delete_line` / `move_line` | sceneId, lineId?, afterLineId?, text?, actorId?, to? |
| `rewrite_line` | sceneId, lineId, instruction |
| `note_scene` | sceneId, instruction, layer? |
| `redo_layer` | sceneId, layer |
| `lock_layer` / `unlock_layer` | sceneId, layer |
| `lock_scene` / `unlock_scene` | sceneId |
| `set_cue` / `remove_cue` | sceneId, cue, cueIndex? (start is relative to the scene) |
| `undo` | sceneId |
| `prioritize_scene` | sceneId |
| `set_concurrency` | n (1-12) |

The response is `{ live, edit: { editId, affectedTasks }, production }`.
Invalid input is 400 with a specific `error`; editing a locked scene is 409.

## Start options (`POST /api/swarm/productions`)

`pace: "instant" | "watch"`. `watch` slows only the demo provider to a
watchable, varied speed; live providers ignore it. `live: true` asks for the
configured model. A fallback to demo must always be reported in `provider`.

## Overlay cues

Existing 13 types stay valid and old episodes keep loading. New types:

`title-card`, `chapter`, `breaking`, `alert`, `quote`, `fact`, `stat`, `list`,
`poll`, `leaderboard`, `versus`, `message`, `call-in`, `now-playing`, `rating`, `stinger`

New optional fields on every cue: `variant` (string from the type's variants),
`kicker` (up to 24 characters), `icon` (from a published icon list), `items`
(up to 6 of `{ label (32), value? (number), detail? (40) }`). `lib/graphics.mjs`
exports `cueTypes`, `cueCatalog` (type to `{ label, lane, purpose, variants,
fields, minDuration, sample }`), `cueIcons` and `normalizeCues`.
Lanes: `strap`, `scoreboard`, `corner`, `side`, `full`. One cue per lane at once.

## Engine notes

Extensions and readings; nothing above changes.

- `episodeReady` is true as soon as `/episode` answers 200, not when the show is finished. Use `status` for that.
- Timestamps in `/live` are ISO strings. `POST /productions` also returns `live`.
- Episode lines carry the `lineId` they came from. A long line can span several caption lines with one `lineId`.
- Lines a person wrote have `human: true`. Silent beats may have `action`.
- `edit` is null for actions that are not edits (pause, resume, cancel, and a note that changed the whole plan). `set_concurrency`, locks and `prioritize_scene` are edits with no affected tasks, or only the tasks they stopped or restarted.
- `edit.applied` is sent when the change is in the script or the new layer has landed. An edit is `done` when the layers it reruns are done; checks and assembly may still follow. A failed edit has `error` in `/live` and in the event's `metrics`.
- `add_line` needs `text`. `move_line` takes `to` (index) or `afterLineId`; `afterLineId: null` means the top.
- `edit_line` with new text and no `duration` retimes the line unless its duration was set by hand.
- `lock_layer` needs a layer that exists, and `lock_scene` a scene that has lines. A locked layer refuses edits with 409.
- Model work never replaces a human line. Only `rewrite_line` on that line does, and a newer human edit still wins.
- `usage` is zero for the demo provider: no model was called.
- `production.failed` is a new event. `resume` tries failed tasks again.
