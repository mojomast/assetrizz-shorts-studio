# Broadcast graphics

29 graphics in five places on screen, each with two to four styles, drawn in one of 13 packages: a house style, plus one for every art direction. See them all playing at `/graphics.html`.

## Where they go

One graphic shows per place at a time. The last active cue in the list wins; when it ends, an earlier cue that is still active comes back.

| Lane | Rectangle (1280 × 720) | Types |
| --- | --- | --- |
| `strap` | 64–1216 × 438–540 | `lower-third` `bumper` `explainer` `ticker` `credits` `standby` `clock` `chart` `coming-up` `location` `weather` `countdown` `breaking` `alert` |
| `scoreboard` | 688–940 × 36–116 | `scoreboard` |
| `side` | 64–450 × 130–430 | `quote` `fact` `stat` `list` `poll` `leaderboard` `message` |
| `corner` | 860–1216 × 130–290 | `call-in` `now-playing` `rating` |
| `full` | copy 64–1216 × 36–536, artwork to the frame edge | `title-card` `chapter` `versus` `stinger` |

Nothing enters the caption area. Captions are drawn last, so a line can be spoken over a full screen graphic. A full screen graphic fades the other lanes out while it is up; a `stinger` wipes over them. Side panels and corner cards can cover part of a scene, so check them against where the actors stand.

`stinger` hides the whole frame from about 35% to 65% of its duration. Put a scene change at its midpoint.

## Cue fields

`type`, `start`, `duration` and `title` are required. `detail` is optional except on `scoreboard`. The old fields and rules still apply: `percent` on `chart`, `celsius` on `weather`, `scoreA` and `scoreB` on `scoreboard`. Any cue may also have:

- `variant`: one of the type's styles. Without it, the first style is used.
- `kicker`: a small label, up to 24 characters.
- `icon`: one of 56 names in `cueIcons`.
- `items`: up to 6 rows of `{ label (32), value? (number), detail? (40) }`. Unknown fields and out-of-range values are errors.

Copy limits: 48 for `title`, 80 for `detail`; 160 for the `detail` of `quote`, `fact` and `message`; 240 for `ticker`; 12 for team names. Text wraps and then shrinks until it fits. It is never cut off, but copy at the limit is small. Keep it short.

How the types with rows read them:

| Type | Fields |
| --- | --- |
| `quote` | `title` is who said it, `detail` is the quote |
| `message` | `title` is the sender, `detail` the first message, `items` the replies (`label` sender, `detail` text) |
| `stat` | `items[0].value` is the figure and its `label` the unit. Without items, a number in the title is used. `trend` plots every item; `ring` is out of `items[1].value` or 100 |
| `poll` | `items[].value` are votes; shares are worked out |
| `leaderboard` | sorted by `value` |
| `versus` | the first two items are the sides. Without items, `title` against `detail`, or "A vs B" in the title |
| `rating` | `stars` reads `items[0].value` out of 5. `stamp` prints a short first word of the title as the mark |
| `ticker` | separate headlines in `detail` with `\|` |
| `coming-up` `next`, `credits` `crawl`, `weather` `outlook`, `chapter` `index` | rows for the running order, names, days and chapters |

```json
{"type":"poll","start":4,"duration":6,"title":"Who rang the bell?","kicker":"Live vote","variant":"columns",
 "items":[{"label":"The keeper","value":48},{"label":"The gull","value":31}]}
```

## For code

`lib/graphics.mjs` exports `cueTypes`, `cueCatalog` (label, lane, purpose, variants, fields, limits, minimum duration, `sample`), `cueIcons`, `cueLimits`, `sampleCue(type, variant, start)` and `normalizeCues`. Every `sample` is a valid cue.

Drawing lives in `public/core/overlays/`:

- `kits.mjs`: the 13 packages. Each sets colours, type, shape, tags, backdrop and movement.
- `strap.mjs`, `panels.mjs`, `full.mjs`: the compositions. They ask the package for surfaces and never pick a look themselves.
- `stage.mjs`: the clock for one cue. Entrances take about 1.4 seconds and speed up for short cues.
- `text.mjs`: fitting, with cached layouts. `icons.mjs`: the icon paths.

A frame depends only on the cue and the time. Every ink is checked at 4.5:1 or better against the surface it is painted on.

To add a type: add it to the catalogue in `lib/graphics.mjs`, give it a lane in `CUE_LANES` in `public/core/tv-art.mjs`, and write its compositions. `node --test tests/overlays.test.mjs` then draws it in every look, at every phase, with maximum-length copy.

## Safe areas

[EBU R 95](https://tech.ebu.ch/publications/r095) sets a graphics safe area of 5% per edge, which is 64 × 36 pixels here. All copy stays inside it.
