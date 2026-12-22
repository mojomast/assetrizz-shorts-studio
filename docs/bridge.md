# Studio ↔ RizzTV

Open **Shorts bridge** (`/control.html#bridge`). Pick a saved project, scene and two different scene actors in left/right order, or switch direction and pick a TV episode. Set the new title and preview. Check the timed transcript, diagnostics and expandable JSON before saving. Changing inputs clears the preview. Refresh sources to pick up other editors’ changes.

Each save creates an independent editable copy. TV copies go to the library without scheduling; reload the control room to edit them. The reverse direction returns a link to a new Studio room. Later changes don’t sync. The bridge reads documents only; it doesn’t load or render referenced assets.

## Agent use

The conversion functions are synchronous and don’t write to storage. Pass full saved documents, not project summaries. Both return a `diagnostics` array of strings and throw on blocking errors.

```js
import { studioToEpisode, episodeToStudio } from './lib/bridge.mjs';
import { shotPlan } from './public/core/tv-frame.mjs';

// project from GET /api/projects/:id; network from GET /api/tv
const tv = studioToEpisode(project, {
  sceneId: 's_clearing', actorIds: ['a_mara','a_dex'],
  id: 'pastry_take_1', kind: 'talk', title: 'The Last Pastry'
});
if (network.episodes.some(e => e.id === tv.episode.id)) throw Error('Choose a fresh ID');
const tvBody = { revision: network.revision,
  operations: [{ type: 'episode.save', episode: tv.episode }] };
const short = episodeToStudio(tv.episode, { shotPlan, title: 'Pastry rehearsal' });
const studioBody = { project: short.project };
```

Review diagnostics before POSTing `tvBody` to `/api/tv` (edit scope) or `studioBody` to `/api/projects`. TV save is an upsert: check IDs against the same revision you submit. On conflict refresh and preview again. Omit the top-level Studio ID so the server allocates a fresh project ID. The nested preview ID defaults to `short_tv` and can be set with `episodeToStudio`’s `id` option.

## Conversion limits

- **Studio → TV:** One scene, two actor IDs (not cast keys). Selected dialogue is ordered by beat and start time. Blank and unrelated lines are skipped. Studio markup is stripped. Each speech retains its own duration clamped to 1–30 seconds; gaps disappear and overlaps play sequentially. Split lines over 240 characters in Studio. TV accepts 1–500 lines, names up to 48 characters, titles up to 120, and IDs of 1–96 letters, digits, hyphens or underscores. Format defaults to `talk`.
- The most recent camera at speech start maps to a seat by target or nearest actor, wide for centered framing, otherwise auto. Camera paths, scenery, props, blocking, effects and audio aren’t transferred.
- **TV → Studio:** One 1280×720 scene, movable rigs at the two TV seat positions, one duration-locked beat per line with editable dialogue and camera actions. Camera presets and keyframes convert to approximate moves with 1 ms cuts. Pass the renderer’s `shotPlan` as above for automatic shots; otherwise auto frames the speaker. Sets, graphics, audio and editorial metadata don’t transfer. Review factual material anew before broadcast.

## Rigs and animation

- `episode.rigs` and `line.clips` use **left, right** order regardless of who speaks. AssetRizz base and part IDs, accessories and clothing (including offsets and scale), and effective flip transfer with each actor. TV seat scale is relative to Studio’s 0.255 seat scale. Native Studio blocking and size don’t set TV framing.
- A missing or `null` rig gets a Studio stand-in. It converts back to a TV presenter unless you change the base or equip parts or wardrobe. Sprites and invalid rig specifications also fall back to presenters, with diagnostics.
- `episode.motions` travels with the Studio scene as `scene.motions`. Motion actions reference these definitions or stock `idle`, `speaking`, `typing`, `walk`, `wave` and `apose` by `clip` ID. Imported actions use `localClip: true` to start at time zero and end with the action. Custom poses use their own duration and loop setting. Explicit clips override acting; `auto` allows wave acting to transfer as an on/off clip. Other acting is omitted.
- When exporting dialogue, the last supported overlapping clip by start time in that beat wins for each seat. It restarts at the beginning of the TV line and runs for the whole line. Unknown clips are skipped with diagnostics. Wave also maps to action or reaction for presenter playback.

Run `TMPDIR=$PWD/data/tmp node --test tests/bridge.test.mjs` from the repository root.
