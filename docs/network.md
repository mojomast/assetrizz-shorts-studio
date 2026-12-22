# TV operation and HTTP contract (v1)

Start on a trusted workstation with one Node process per `DATA_DIR`. Node 22, `npm ci` and FFmpeg/FFprobe on PATH support all local export paths. The browser can do the rest standalone against the server. The standalone Studio remains at `/`; TV does not require the AssetRizz repository. Use `/produce.html`, `/control.html` and `/watch.html` for the TV workflow. Starting a loop does not publish a stream. The server stores a playlist and its clock; the tuned client renders the active show. The clock advances even with all browsers closed. Ready exports are independent of that clock.

## Access boundaries

- `PORT` defaults to 8795 and grants **operator access without authentication**, including the legacy provider settings and arbitrary project edits. Bind `HOSTS=127.0.0.1`. Do not proxy this listener to untrusted clients. `/watch.html` here is an operator preview.
- `VIEWER_PORT=8796` enables a separate loopback viewer at `/`. Only allowlisted static files, enabled schedules, their programs, guide XML and audience requests are served. A viewer can inspect aired scripts. The viewer cookie supports one vote per browser profile, not identity verification.
- `TV_AGENT_PORT=8797` **and** `TV_AGENT_TOKEN` enable the loopback agent listener. Use a fresh private token in your environment. Send `Authorization: Bearer <token>`. The agent can read TV projects by default. `TV_AGENT_SCOPES=edit,render` additionally permits authoring and rendering. Optional scopes: `schedule`, `moderate`, `editorial`, `continuity`, `protect`. Render + schedule enable factory operations. Autopilot also needs edit. The token carries no provider credentials or voice access. Isolate agents from direct network access to the trusted operator port. These local listeners do not implement a multi-tenant identity system.

## Agent walkthrough

Get `/api/tv/commands`, `/api/recipes` and `/api/tv`. Inspect `version`, `revision`, `stations` and `episodes`. All writes below are JSON. Save sends the complete **object**, retaining any fields that must survive. Never blindly resubmit after HTTP 409; inspect the latest object and reconcile first. Example using `fetch` in a local Node script:

```js
const base='http://127.0.0.1:8797/api';
async function api(path,body){
  const res=await fetch(base+path,{headers:{authorization:'Bearer '+process.env.TV_AGENT_TOKEN,'content-type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)});
  if(!res.ok) throw new Error(await res.text());
  return res.json();
}
const {revision,stations}=await api('/tv');
const example=(await api('/recipes'))[0];
const episode={...example,id:'ep-'+crypto.randomUUID(),title:'Pilot edit'};
episode.lines[0].acting={action:'wave',reaction:'nod',intensity:.7};
const edit={revision,operations:[{type:'episode.save',episode}]};
const proposed=await api('/tv',{...edit,preview:true});
console.log(proposed.episodes.find(e=>e.id===episode.id));
await api('/tv',edit);
const request={episodeId:episode.id,stationId:stations[0].id};
console.log(await api('/tv/jobs',request));
```

`GET /api/tv/jobs` lists work. POST `{cancel:id}` to cancel. Fetch `/api/tv/media/{id}` when done. Use `/api/tv/storyboard.png?episodeId=…&stationId=…` for image review and `/api/tv/captions.srt` with the same query for timed text. The CLI and worker share the canvas scene code. See [renderer](render.md). A revised episode must be re-exported. GET `/api/tv/history` returns the latest 200 changes.

- `station.save` writes a complete `station` including `playlist` (ordered episode IDs), `start` (epoch ms), `enabled`, number (string), logo text, name and hex accent. Optional [weekly programming](programming.md) includes time zone, overrides and locked slots. `station.take` accepts `stationId` and `episodeId` to move an episode first and reset the clock. `GET /api/tv/guide.xml` exports the next hour. Unreviewed [factual programming](editorial.md) cannot be added to enabled channels.
- `GET /api/tv/revisions` lists locks, available tracks and snapshots. POST `{revision,kind:'episode',id,action:'snapshot',name}` or `{revision,kind:'episode',id,action:'lock',track:'dialogue'}`. Unlock via `action:'unlock'`. Use `kind:'station'` and `track:'all'` for a station. Snapshot keys retrieve one version at `?key=…`. Restore via regular checked saves; use a fresh ID to branch. Control room → Versions performs these steps. Locks constrain all writers, including automation.
- `POST /api/tv/season` with `{episodeId,plan}` returns expanded episodes for review. Commit via a checked operation batch. See [season plan](season.md), [factory](factory.md), [presets](presets.md), [audience](audience.md), [interactive branching](branching.md), [continuity](universe.md), [camera](camera.md), [graphics](cues.md) and [audio](audio.md). TV scripts and Shorts Studio projects are different versioned formats. Studio's reducer discovery endpoint is `/api/capabilities` on the trusted port.
- Episodes may include an editable `decisions` array for timed mid-episode audience choices; `GET /api/tv/commands` returns its schema under `branching`. The server overlays winning branch windows in `network.branches` and exposes `/api/audience/status` and `/api/audience/arm` for operators and `moderate`-scoped agents.

## Operation and recovery

Stop Node before copying `DATA_DIR` to a private backup (it can contain provider settings). Restore the entire directory together, including `network.json`, audience and universe snapshots and `renders/`. Keep at least one prior copy when upgrading. Changing a recipe pack does not overwrite saved episodes; create new ones from the recipe selector. No network version migration is performed on an unsupported version. Keep disk space available; this release has no unattended export retention policy. To test without touching a working installation use a fresh `DATA_DIR` and different ports. `TV_VERIFY_EXPORT=1 npm test` includes live HTTP MP4 and storyboard verification. See [browser checks](visual-review.md) and [soak](soak.md).
