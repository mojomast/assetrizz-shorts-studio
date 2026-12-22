# Studio ↔ RizzTV

Open **Shorts bridge** (`/control.html#bridge`). Pick a saved project and scene, or switch direction and pick a TV episode. **Stage** takes all actors or a selection (including none). **Legacy** uses two different actors in left/right order and is preselected for ordinary two-actor Studio scenes. Set the new title and preview. Check the timed transcript, diagnostics and expandable JSON before saving. Changing inputs clears the preview. Refresh sources to pick up other editors’ changes.

Each save creates an independent editable copy. TV copies go to the library without scheduling; reload the control room to edit them. The reverse direction returns a link to a new Studio room. Later changes don’t sync. The bridge reads documents only; it doesn’t load or render referenced assets.

## Agent use

The conversion functions are synchronous and don’t write to storage. Pass full saved documents, not project summaries. Both return a `diagnostics` array of strings and throw on blocking errors.

```js
import { studioToEpisode, episodeToStudio } from './lib/bridge.mjs';
import { shotPlan } from './public/core/tv-frame.mjs';

// project from GET /api/projects/:id; network from GET /api/tv
const tv = studioToEpisode(project, {
  sceneId: 's_clearing', stage: true, actorIds: ['a_mara','a_dex'],
  id: 'pastry_take_1', kind: 'talk', title: 'The Last Pastry'
});
if (network.episodes.some(e => e.id === tv.episode.id)) throw Error('Choose a fresh ID');
const tvBody = { revision: network.revision,
  operations: [{ type: 'episode.save', episode: tv.episode }] };
const short = episodeToStudio(tv.episode, { shotPlan, title: 'Pastry rehearsal' });
const studioBody = { project: short.project };
```

Review diagnostics before POSTing `tvBody` to `/api/tv` (edit scope) or `studioBody` to `/api/projects`. TV save is an upsert: check IDs against the same revision you submit. On conflict refresh and preview again. Omit the top-level Studio ID so the server allocates a fresh project ID. The nested preview ID defaults to `short_tv` and can be set with `episodeToStudio`’s `id` option.

Omit `actorIds` to convert the whole scene to a stage. Supply an ordered array of scene actor IDs (not cast keys) to choose a subset. For compatibility, exactly two explicit IDs default to legacy seats unless the scene came from a TV stage. Pass `stage:true` to keep placement or `stage:false` to require legacy seats.

## Conversion limits

- **Studio → TV:** One scene. Selected dialogue is ordered by beat and start time. Stage mode keeps speakerless narration and turns beats without selected dialogue into silent holds. Legacy mode requires speech. Blank dialogue and unrelated speakers are skipped. Studio markup is stripped. Each speech or hold retains its own duration clamped to 1–30 seconds; gaps disappear and overlaps play sequentially. Split lines over 240 characters in Studio. TV accepts 1–500 lines, actor names up to 48 characters, titles up to 120, and episode IDs of 1–96 letters, digits, hyphens or underscores. Format defaults to `talk`.
- Stage mode maps feet coordinates proportionally to 1280×720, scales height relative to the frame and keeps depth and facing. Camera targets become actor focus; other moves become simple shots. Legacy mode uses fixed seats. Camera paths, scenery artwork, props, effects and audio aren’t transferred.
- **TV → Studio:** Each consecutive run of lines in one TV scene becomes a 1280×720 Studio scene with one duration-locked beat per line. Silent lines become holds without dialogue bubbles. Legacy episodes use the two seat positions. Stage actors use static initial placement; paths, timed entrances and exits are omitted. Rotation is stored but not rendered. Actors absent from a scene or hidden are parked above the frame. Studio IDs must be unique throughout the project; `tvActorId` keeps the original identity when IDs collide or actors recur across scenes.
- Camera presets and keyframes convert to approximate moves with 1 ms cuts. Pass the renderer’s `shotPlan` as above for automatic shots; otherwise auto frames the speaker. Sets, props, graphics, audio and editorial metadata don’t transfer. Review factual material anew before broadcast.

## Rigs and animation

- `episode.rigs` and `line.clips` follow cast order (left, right for legacy). Stage speakers and performances use stable actor IDs even when names coincide or cast order changes. AssetRizz base and part IDs, accessories and clothing (including offsets and scale), and effective flip transfer with each actor. Stage scale 1 is 390 px high before rig scaling. Legacy seat scale is relative to Studio’s 0.255 seat scale.
- A missing or `null` rig gets a Studio stand-in. It converts back to a TV presenter unless you change the base or equip parts or wardrobe. Sprites and invalid rig specifications also fall back to presenters, with diagnostics.
- `episode.motions` travels with the Studio scene as `scene.motions`. Motion actions reference these definitions or stock `idle`, `speaking`, `typing`, `walk`, `wave` and `apose` by `clip` ID. Imported actions use `localClip: true` to start at time zero and end with the action. Custom poses use their own duration and loop setting. Explicit clips override acting; `auto` allows wave acting to transfer as an on/off clip. Other acting is omitted.
- When exporting dialogue, the last supported overlapping clip by start time in that beat wins for each actor. It restarts at the beginning of the TV line and runs for the whole line. Unknown clips are skipped with diagnostics. Legacy wave also maps to action or reaction for presenter playback.

Run `TMPDIR=$PWD/data/tmp node --test tests/bridge.test.mjs` from the repository root.
