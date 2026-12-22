# Series API

In `server.mjs`, import `{ createSeries }` from `./server/series.mjs`;
initialize once beside `tv`: `const series = createSeries(DATA,{send,readBody,writeJson});`.
After viewer and TV-only bearer guards, before plugin routes:

```js
if (/^\/api\/series(\/|$)/.test(p)) return series(req,res,u);
```

GET `/api/series` returns `{revision,series:[{id,title,description,...}],episodes:[{episodeId,seriesId,seasonNumber,episodeNumber,description,...}]}`.
POST `/api/series` accepts `{revision, action:'create'|'update'|'assign', ...fields}` and returns the updated catalog. `create` takes title and optional description; `update` also takes id; `assign` takes episodeId and episode metadata (null seriesId for standalone). Stored separately in DATA/series.json, joined by network episode ID.

## Example: create a series, then assign an episode

```js
import { seriesCatalog, seriesMembers } from '/series.mjs';
const { revision } = await seriesCatalog();
const created = await seriesCatalog({ revision, action: 'create', title: 'Harbor Life' });
const seriesId = created.series.at(-1).id;
const saved = await seriesCatalog({ revision: created.revision, action: 'assign',
  episodeId: 'pier-launch', seriesId, seasonNumber: 1, episodeNumber: 1,
  description: 'Opening day at the pier.', tags: ['comedy'] });
console.log(seriesMembers(saved, seriesId)); // in season and episode order
```

Use an existing network episode ID. IDs are stable across title edits. Series titles are unique ignoring case and limited to 120 characters. Both descriptions allow 2,000 characters. Episode `tags` accepts up to 20 strings of up to 40 characters each. Season and episode numbers are integers from 1 through 9999, unique as a pair within a series. Assigning another series moves the episode; `seriesId: null` clears both numbers. Omitted tags and description are retained.

The catalog starts empty at revision 0. Use its own revision for each write, independent of TV revision. Invalid fields return 400; unknown episode/series references return 404. Stale writes, title collisions and duplicate episode positions return 409. Read the current catalog and review before retrying. The server serializes writes within one process and uses the server's atomic JSON replacement helper. Back up `series.json` alongside `network.json`.

Publish loads `series-editor.mjs` (imports `series.mjs`) and supplies context via `onPublishContext`. Catalog edits are immediate on their own save buttons and never schedule broadcasts or modify cut content. Creating a series selects it; save episode metadata to commit the assignment. Selecting standalone and saving detaches the episode. The selected series lists saved members with links back to Publish.
