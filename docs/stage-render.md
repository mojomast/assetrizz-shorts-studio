# Stage playback and camera

Call `drawFrame(ctx, episode, station, seconds)` as before. `episode.stage` selects the stage renderer; desk episodes still use the two-seat shot planner. `stageAt(episode, line, seconds)` returns `{scene, speaker, items}` with active world transforms in paint order. `stageCamera(items, line, progress)` returns `{x, y, zoom}` in the same 1280×720 space. Progress is line-local, from zero to one.

## Blocking and performance

- `position()` samples the placement or prop at episode time, including its `[start,end)` window. Higher `z` paints later; default depth is the current bottom Y. Ties preserve source order, actors before props. A hidden, absent or inactive actor and all their owned props disappear together. They can still speak off camera. The lower third shows name and optional role, or **Narration** for no actor. Silent lines hide the lower third and suppress automatic talking while retaining gestures.
- The origin is the feet. Placement scale multiplies rig scale; placement flip overrides rig flip. Rotation is clockwise in degrees. A cup with `ownerId: 'chef', x: 65, y: -155` sits 65 local units right and 155 up from the chef's feet. Paths on the cup animate that offset. It inherits depth unless given its own `z`. This is a root attachment; choreograph wrist contact with a prop path, or use a rig hand accessory for bone following.
- `performances[actorId]` overrides the indexed clip. Automatic movement uses the walking cycle while X or Y changes, plus the line's action or listener reaction. Explicit clips run on line time. Rigs use native animation, sampled offsets, blinks and visemes. Procedural presenters approximate joint offsets with a simpler articulated silhouette. Rig load errors in preview fall back to a presenter.
- Prepare server frames with `prepareCast(episode, io)` before drawing and check its returned errors. Call `syncStage` after edits so export preflight sees projected rigs. Decoded rigs with identical parts and wardrobe share one load within a cast; geometry uses `headFrame()` and aligned foot bounds once per load. Browser previews also share a bounded decoded-rig cache. Scene positions and depth are evaluated afresh for deterministic seeks.

## Framing precedence

1. `line.camera` uses the existing camera sampler, including explicit keys.
2. Nonempty `focus` tracks visible actor and prop IDs. Otherwise `left` and `right` select the corresponding screen extreme, `wide` holds the stage, and `auto` tracks the visible speaker. Missing targets fall back to a centered wide.
3. Groups fit rotated head-and-torso and prop bounds along both axes, reserving space for program graphics. A supplied `zoom` is absolute and can deliberately crop the group. High magnification biases a single toward the face. At zoom ≥ 1 the viewport stays inside the set; below 1 the set is centered on the frame matte.

## Design references

- Unity's [Cinemachine Group Framing](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineGroupFraming.html) describes bounding-box occupancy, center offset and horizontal/vertical fit. We use the tighter fit, an offset for captions and absolute-time targets rather than history-dependent damping. Scrubbing and exporting the same frame therefore agree.
- Esoteric Software's [Spine Runtime Skeletons](https://esotericsoftware.com/spine-runtime-skeletons) describes parent-to-child transforms, setup pose, draw order and procedural adjustments after animation. We compose owner transforms before projecting props and keep rest-pose framing separate from animated hands and head tilt. The existing rig solver applies gesture offsets to the sampled pose before drawing.

## Integration and checks

Serve `/core/tv-stage.mjs`, `/core/scenery.mjs` and `/lib/stage.mjs` alongside the existing frame, art, camera, rig and motion modules. The renderer uses Canvas 2D and `Path2D`. The optional local snapshot test expects `rigchar_001_average_workwear` in the shared selection.

```sh
TMPDIR=$PWD/data/tmp ASSETRIZZ_ROOT=$PWD/data/real-rigs node --test tests/stage-render.test.mjs tests/bridge.test.mjs tests/cues.test.mjs
```
