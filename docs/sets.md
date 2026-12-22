# Desk backdrops

`sets` in `lib/sets.mjs` lists the extra `{ id, title }` choices. Save the ID; the title is for display. Show kind still determines the desk, cast treatment and default stage.

| ID | Scene and motion |
| --- | --- |
| `kitchen` | Mint cabinets, enamel pot, curling steam and swinging utensils |
| `classroom` | Chalk geometry and a working wall clock |
| `laboratory` | Bubbling glass flasks and an orbiting atom model |
| `park` | Tree-lined path, drifting clouds and petals |
| `library` | Book stacks, reading lamps and dust in the light |
| `courtroom` | Oak panels, scales of justice and softly lit columns |
| `retro` | Striped sunset over a moving neon highway |
| `aquarium` | Swimming fish, coral, bubbles and swaying kelp |
| `orbital` | Ringed planet and drifting clouds over a blue horizon |
| `beach` | Swaying palms, a bobbing sailboat and sparkling water |
| `canyon` | Red mesas, cacti and circling birds |
| `music` | Spinning vinyl, pulsing speakers and level meters |

`drawBackdrop(ctx, id, t)` in `public/core/tv-sets.mjs` paints a 1280 × 720 background using the current camera transform and returns `true`. Unknown or absent IDs return `false` without drawing. Call it inside the camera transform before `drawCast`:

```js
if (!drawBackdrop(ctx, id, current.t)) drawSet(ctx, episode.kind, current.t);
```

Time is absolute program time in seconds. All artwork uses Canvas 2D and the same global `Path2D` as the cast renderer. No image loads, fonts or animation loops are needed. For new scenes, leave room around the faces at (420, 295) and (860, 295); the desk covers y ≥ 527. Check the full two-shot and each close-up.
