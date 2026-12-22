# Staging Lantern Bay

`public/core/scenery.mjs` exports `locations`, `propKinds` (arrays of IDs), `drawLocation(ctx, location, lighting, t)` and `drawProp(ctx, prop, t)`. Both drawing functions preserve the caller’s Canvas 2D state. Pass absolute episode seconds for `t`; seeking to a time samples the same motion. In Node, install `@napi-rs/canvas`’s `Path2D` on `globalThis` as in the server renderer.

## Blocking a scene

Draw the location once inside the camera transform. It fills the 1280 × 720 stage and clips at its edges. Lighting is `day` (default), `dusk` or `night`. An unknown location falls back to `street`. For a full-height two-shot, try feet at (400, 615) and (880, 615). This leaves the center clear for the kitchen pass, news title or fountain.

| Location | Landmark and staging cue |
| --- | --- |
| `street` | Pier 9 storefront. Enter through the red door at x ≈ 200; the right side opens onto the harbor. |
| `restaurant` | The Dizzy Clam. Old Bessie steams at (640, 290) between portholes. The booths are part of the backdrop. |
| `studio` | Lantern Bay News. The LED wall and orbiting light frame the central title. Add a `counter` for a seated-style desk shot. |
| `cafe` | Ferry House Coffee. Stage a conversation between the arched window and espresso bar. |
| `park` | Waterfront path, fountain and circling gulls. Walk across the path near y = 570. |
| `apartment` | Bookshelves, sofa and a harbor view. The rug centers the acting area at (690, 601). |

## Portable props

`drawProp` takes a resolved `{kind, x, y, scale?, color?, label?}`. The origin is bottom center; scale defaults to 1. Supply a Canvas color to change the main finish. `cup`, `sign`, `counter` and `box` support short labels. Unknown kinds draw nothing. The stage renderer resolves paths, visibility and draw order; when it has already applied position and scale, it passes `(0, 0)` and `scale: 1`.

At unit scale the `table` surface is 155 px above its base and the `counter` top is 174 px above its base. For a tabletop `cup` or `mic`, set its `z` above the furniture even though its `y` is smaller. The other portable pieces are `chair`, `plant`, `bench` and `lamp`.

```js
import { drawLocation, drawProp } from '/core/scenery.mjs'

drawLocation(ctx, 'restaurant', 'dusk', t)
drawProp(ctx, { kind: 'table', x: 640, y: 650 }, t)
drawProp(ctx, { kind: 'cup', x: 595, y: 495, color: '#ffcf72' }, t)
```

## Design sources

The [Lantern Bay story bible](writing.md#3-universe-bible-lantern-bay-and-the-dizzy-clam) supplies Pier 9, the 1962 founding date and the copper stockpot. The spiral-eyed shell badge repeats inside and outside to connect cuts. The portholes, arch, lamps and studio rings carry the [cast art direction](art.md) into the sets. The harbor beacon and skiff recur across views to establish geography. All shapes, lighting and motion are drawn procedurally with Canvas 2D; lettering uses generic serif and sans-serif fonts.
