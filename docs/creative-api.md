# Creative API: stage a six-person cup handoff

Run the [end-to-end example](../tests/creative-api.test.mjs) from the repository root with Node 22 and the project dependencies installed:

```sh
mkdir -p data/tmp
TMPDIR="$PWD/data/tmp" node --test tests/creative-api.test.mjs
```

The test starts `server.mjs` on loopback with a disposable `DATA_DIR`, restarts it against the same directory, then removes the directory. It renders one still. No provider credentials or video export are needed.

## Connect and migrate

Use `http://127.0.0.1:<TV_AGENT_PORT>/api/tv` as the base URL. Send `Authorization: Bearer <TV_AGENT_TOKEN>` on every request and `Content-Type: application/json` on POSTs. Set `TV_AGENT_SCOPES=edit,render` for this workflow. `GET /commands` lists granted scopes and `stage.interactions`. The viewer port cannot access the library.

1. `GET` the base URL for the network `revision`, station IDs and episodes. Keep this revision with the source you edited.
2. `POST /stage` with `{"episodeId":"desk-demo"}` for a saved two-seat show, or supply `{"episode":...}` for inline JSON. The response contains `episode`, `revision` and a migration `report`. Check `report.from`, `report.to` and `report.warnings` before changing desk framing. This call writes nothing.
3. Give the returned episode a new ID, e.g. `tea-ensemble`. Append four `{id,name}` entries to `stage.actors`, including `eli` and `flo`. Give each actor a placement in `stage.scenes[0].placements`, e.g. `{actorId:actor.id,x:140+200*i,y:570,scale:0.8}` for zero-based index `i`. Coordinates mark the feet on a 1280×720 stage. Preserve the existing actor IDs: `line.actorId` and `line.performances` drive the legacy speaker and clip indices. See the [stage contract](expansion.md#shared-contract-coordinator-owns-schema-and-migration).

## Request, validate and reuse a prop

`GET /library` returns `{revision,items,requests,total}`. **The library has its own revision.** Include it in every `POST /library` and use the returned library revision for the next action. The following are successive JSON bodies, shown without the required `revision` field:

```json
{"action":"request","request":{"id":"tea-order","type":"prop","description":"A blue cup for the ensemble"}}
```

```json
{"action":"save","preview":true,"item":{"id":"ensemble-cup","version":"1.0.0","name":"Tea cup","type":"prop","data":{"id":"tea","kind":"cup","x":950,"y":510,"color":"#2299ee"}}}
```

`preview:true` validates the item and returns a proposed snapshot, then rolls back. An invalid prop kind returns 400. Repeat the save without `preview` to create the draft. Use `GET /library?status=all&id=ensemble-cup` to see it; default reads show publications only.

```json
{"action":"publish","id":"ensemble-cup","version":"1.0.0"}
```

```json
{"action":"update","request":{"id":"tea-order","status":"fulfilled","resource":{"id":"ensemble-cup","version":"1.0.0"}}}
```

```json
{"action":"use","id":"ensemble-cup","version":"1.0.0"}
```

`use` increments a usage counter. To place the cup, fetch `/library?id=ensemble-cup&version=1.0.0`, copy `items[0].data` into the scene's `props`, and append `{"id":"ensemble-cup","version":"1.0.0"}` to `episode.resources`. The scene refers to the local prop ID `tea`; the resource pin identifies the publication. Keep the copy and pin together when saving.

## Choreograph, save and inspect

`POST /choreograph` with the edited `episode` and this `options` object:

```json
{"recipe":"pass-cup","actorIds":["eli","flo"],"propId":"tea","lineIndex":0,"beat":0.5}
```

Both performers and the cup must be present throughout the line. For a four-second opening line, Eli's cup segment ends at second 2 and Flo's begins there. Inspect the returned `episode.stage.scenes[0].props` and `episode.lines[0].performances`. Like migration, choreography returns an editable copy without saving it.

POST to the **base URL** with `{revision,operations:[{type:'episode.save',episode}]}` using the source **network** revision and the choreographed episode. Serialize this object as JSON. A later preview of inline data cannot establish that your original source is still current.

For a preview of the saved copy, `GET /frame.png?stationId=<stationId>&episodeId=tea-ensemble&t=2` with `render` scope. Time is in seconds from episode start and must be less than the episode duration. The test decodes the PNG after restart and checks its dimensions and color variation.

## Resolve conflicts

| Response | Next step |
| --- | --- |
| 409 stale revision | Reload the affected network or library, compare edits and reapply them to the current state. |
| 409 immutable publication | Save changes under a new version. Existing episodes retain their original pins. |
| 409 using a draft | Publish the requested version before recording use. |
| 409 `set locked` | Preserve the protected scenes, including prop colors and placements. Dialogue can still be edited if unlocked. |
| 403 on unlock | The example agent lacks `protect`. An operator sets the lock through `/revisions`; the test verifies it survives restart. |
