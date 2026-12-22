# AssetRizz casting and motion

The Producer, motion editor, viewer, storyboard and video encoder use the same rig evaluator. No speech or AI provider is needed. Mouth shapes follow a deterministic dialogue track; they are not inferred from a recording.

## Library

By default, opening casting requests [catalog metadata](https://mojomast.github.io/assetrizz/data/catalog.json). Thumbnails are opt-in. Selecting a character or playing a rigged episode requests its parts, head variants, shared animations, typing props and selected wardrobe through the Studio cache. The [gallery layout](https://github.com/mojomast/assetrizz/tree/main/gallery) is the path reference. The catalog checked during development contained 1,932 entries and five shared animation names. The live catalog may change.

For a local-only library, point `ASSETRIZZ_ROOT` at a dedicated directory containing `data/catalog.json`, `assets/characters/<id>/rig.json`, the referenced parts, `assets/shared/`, `assets/clothing/` and `assets/accessories/`. For example, `ASSETRIZZ_ROOT=/srv/art/gallery node server.mjs`. Use only a library you have permission to serve. The asset service reads from this directory without remote fallback. Keep the same library snapshot for repeatable exports: episodes store IDs, not images. Use the same environment for CLI review.

If a required rig, head, body or selected wardrobe image is missing, browser playback can show a built-in presenter. Check the casting preview for diagnostics. Headless preflight rejects the export. Missing optional shared clips can use simpler built-in movement. Reopen the page after repairing a library. Standing mode widens automatic shots; explicit camera moves may still crop the performer.

## Agent workflow

Use the [local agent listener](../README.md#automation-and-agents) with `edit` scope. Read `GET /api/tv/commands`, `/api/tv/catalog` and `/api/tv`. Generate an editable clip with `POST /api/tv/motion` (JSON, no write):

```json
{"id":"victory","name":"Victory salute","gesture":"celebrate","duration":2,"loop":false,"side":"right","intensity":0.85}
```

Choose `wave`, `point`, `bow`, `shrug`, `celebrate`, `step` or `nod`, or author your own clip. Example using the returned `motion`, a selected `character` catalog entry and a network snapshot:

```js
const episode = structuredClone(network.episodes[0]);
episode.rigs ??= [null, null];
episode.rigs[0] = {base: character.id, fullBody: true};
episode.motions ??= [];
if (episode.motions.some(m => m.id === motion.id)) throw Error('Choose another motion ID');
episode.motions.push(motion);
episode.lines[0].clips ??= ['auto', 'auto'];
episode.lines[0].clips[0] = motion.id;
const request = {revision: network.revision, preview: true,
  operations: [{type: 'episode.save', episode}]};
```

POST `request` to `/api/tv`. Inspect the preview, then send with `preview:false` at the same revision. Reload and reconcile on 409. Seat bindings are independent snapshots; changing one episode does not recast other episodes. Optional binding fields: `flip`, `scale` (0.5–1.5), `fullBody`, and `parts`, `clothing`, `accessories` maps from slot to catalog ID.

Use up to 64 uniquely named clip IDs per episode. Each clip has `id`, `name`, `duration` (0.2–30 seconds), `loop` and 1–100 `keys` in strictly increasing `at` order (normalized 0–1). Each key accepts `left_wrist`, `right_wrist` (±650), `left_ankle`, `right_ankle` (±300) as `[dx, dy]` in canonical rig pixels, `head_angle` (±60 degrees), and outgoing `ease` (`linear`, `smooth`, `hold`). Positive Y is down. Missing offsets default to zero. Inverse kinematics limits reach. For a seamless loop, match the first and last poses.

`scripts/accept-rigs.mjs` uses an original generated rig, a disposable server and Chromium. `TV_VERIFY_EXPORT=1 node --test tests/rig-media.test.mjs` checks glove movement in PNGs and decoded MP4 frames. These tests verify the format and pipeline, not the appearance of upstream artwork.
