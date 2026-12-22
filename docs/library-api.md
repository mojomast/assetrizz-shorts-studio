# Creative resource library

`createLibrary(dir)` in `server/library.mjs` opens `dir/library.sqlite` using built-in `node:sqlite` (Node 22.13+ without a flag; tested on 22.19). Call `library(URLSearchParams, bodyOrNull, scopes)` synchronously; `library.close()` releases the connection. The first open creates the tables and loads `starterItems` in one transaction at revision 0. Subsequent opens preserve the collection. To back up, stop writers and copy the closed database.

## Read and review

`GET /api/tv/library` returns `{revision,items,requests,total}`. By default it shows published versions. Use `status=draft`, `review`, `deprecated` or `all` for other views. `type`, `id` and `version` filter exactly. `q` matches all whitespace-separated terms as case-insensitive literal substrings of metadata (including tags, provenance, license, dependency pins and content hash). Example: `?status=all&type=motion&q=gesture&limit=24&offset=0`. Newest changed revision comes first, then ID and version. `total` counts matches before pagination. `limit` defaults to and is capped at 500. If the revision changes between pages, restart the read. Requests are returned independently of these filters, open first, newest created first within each group.

## Write

`POST /api/tv/harvest` with `{"episodeIds":["dizzy-reopening","dizzy-field-notes"]}` requires edit scope. It returns `{items,counts}` without writing. Motion signatures ignore local ID and title. Cast signatures retain names. Props retain design, label, scale and color, resetting episode-specific paths and positions. Graphics remain grouped per cue package. Review the pack, then pass `items` to `import` with `preview:true` before committing. A colliding local ID with different content requires a new ID or version.

`POST /api/tv/apply` with `{"episodeId":"dizzy-reopening","selections":[{"id":"follow-dialogue","version":"1.0.0","options":{"lineIndex":0}}]}` previews an ordered application of published resources. Motion options also accept `actorId`. The returned episode includes the resource pins; use `episode.save` with the reviewed network revision to commit. `/api/tv/coverage` and `/api/tv/choreograph` similarly return editable previews. Network writes and library writes have independent revision counters.

`POST /api/tv/library` requires the **edit** scope and the current **library** revision. Successful actions return the first `status=all` page and advance revision once, including accepted duplicate submissions. Set `preview:true` to validate, see the proposed snapshot with `preview:true` and the original revision, then roll back. To commit, resend without `preview`.

```json
{"revision":0,"action":"save","preview":true,"item":{
  "id":"interview-wide","version":"1.0.0","type":"camera","name":"Interview wide",
  "tags":["interview"],"data":{"shot":"wide","zoom":1,"focus":[]},
  "dependencies":[],"provenance":{"source":"Studio A"},"license":"In-house"
}}
```

Use the returned revision for each next action, for example `{"revision":1,"action":"publish","id":"interview-wide","version":"1.0.0"}` after saving the draft.

| Action | Fields and effect |
| --- | --- |
| `save` | `item` replaces a draft; set `item.status:"review"` for a review draft. Optional `review`, `license` and `provenance` accept strings or objects. |
| `publish` | `id,version` publishes the saved draft, or `item` publishes supplied content. Published content and metadata are immutable. Edit by saving a new version under the same ID and type. |
| `delete` | `id,version` removes a draft or review draft. |
| `deprecate` | `id,version` retires a publication from default discovery. Its existing pins still resolve using `status=all`. |
| `favorite` | `id,version` toggles a shared flag or sets it with `favorite:boolean`. |
| `use` | `id,version` increments `uses` and records `lastUsed` (Unix milliseconds) on a publication. Episode saves are separate. |
| `import` | `items` contains 1–500 versions, default draft. Include `status:"published"` for publications. Order is arbitrary. Exact existing normalized versions are skipped. Conflicts, duplicate pins within a pack, cycles or missing dependencies roll back the entire pack. |
| `request` | `request:{type,description,id?,priority?,...}`. Defaults: generated UUID, `open`, `normal`. Open duplicates by type and description (normalized case and whitespace) reuse the existing entry. |
| `update` | `request:{id,...}` merges fields such as status, assignee, review notes or `resource:{id,version}` identifying a publication. `done`, `fulfilled`, `closed`, `rejected`, `cancelled`, `completed` and `resolved` close the entry and permit a new request. `created` and `updated` are library revisions. |

Items require `id`, numeric `major.minor.patch` version, `name`, `type` and `data`. `motion`, `character`, `prop`, `scene`, `episode` and `graphics` use studio validators for clips, stage parts, episodes and `{cues}`. `camera` accepts `focus`, `zoom` (0.5–5) and `shot` (auto/wide/left/right). `other` accepts JSON. Normalized items are limited to 1 MiB, requests to 16 KiB. `hash` is SHA-256 of canonical JSON `{type,data}`; identical payloads can have different names or rights. Dependencies are exact `{id,version}` pins to published resources; episode `data.resources` pins are included automatically. A new dependency on a deprecated version is rejected.

Errors: `400` invalid data/action/query, `403` missing edit scope, `404` unknown target, `409` stale revision, conflicting version, invalid transition or unsatisfied dependency, `413` size limit. On stale revision fetch a fresh snapshot before retrying.

## Storage decisions and references

- [SQLite transactions](https://sqlite.org/lang_transaction.html): `BEGIN IMMEDIATE` reserves the write transaction before reading revision. Snapshot reads use one transaction for count, page and queue. Preview and error paths roll back. `synchronous=FULL` and SQLite triggers protect persisted publications against accidental content updates and deletion.
- [Blender asset libraries](https://docs.blender.org/manual/en/latest/files/asset_libraries/introduction.html): the distinction between reusable content and discovery metadata informed searchable descriptions, tags and attribution. The library stores native studio JSON. Rights and source information are supplied by contributors.
- [Node SQLite](https://nodejs.org/docs/latest-v22.x/api/sqlite.html): synchronous file-backed database and bound parameters. Run `TMPDIR=$PWD/data/tmp node --test tests/library.test.mjs` with the temporary directory present.
