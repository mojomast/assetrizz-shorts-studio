# Forge vector and SVG artwork

Asset Forge now generates original declarative vector props and scene backdrops without external image
generation or paid providers. Vector documents are plain JSON validated by `lib/vector-art.mjs`; the same
module renders them on canvas in Node and the browser.

## Safety model

`normalizeVectorArt()` accepts only `rect`, `roundRect`, `circle`, `ellipse`, `polygon`, `polyline`, `path`
(absolute/relative M/L/H/V/C/Q/Z subset), `text` and nested `group` items with bounded counts, sizes, path
commands, points, colors and gradients. It rejects unknown/unsafe keys (`__proto__`, `prototype`,
`constructor`), external URLs, script/event attributes and malformed paths. `importSvgToVectorArt()` is a
safe static SVG subset importer: it rejects `<script>`, `<foreignObject>`, `<image>`, event handlers,
`javascript:` and external `href`/`url(...)` references, and bounds bytes/items. `exportVectorSvg()` emits
escaped static SVG from a validated document. There is no DOM/eval/network access in the module.

## Recipes and rendering

`lib/vector-recipes.mjs` provides 8 original vector prop recipes (commercial dishwasher, broken fridge,
wedding cake, office chair, cash register, bank sign, hands with plate, dishpit composite) and a snowy
Canadian street backdrop recipe. Recipes are deterministic pure functions of color, palette, enabled parts,
variant and label. `drawVectorArt()` supports declarative animations (`steam`, `snow`, `sway`, `shine`,
`pulse`, `float`, `flicker`, `spin`, `blink`) as pure functions of time. `inspectVectorArt()` checks text
contrast against the nearest backing fill; `repairVectorArt()` recolors unreadable text without mutating
its input.

Stage integration: `propKinds` includes `vector`; `lib/stage.mjs` validates `prop.art` and optional
`scene.backdrop`; `public/core/scenery.mjs` draws vector props with bottom-center anchoring and shadow;
`public/core/tv-stage.mjs` draws scene backdrops and includes vector art dimensions in camera framing.

## Asset Forge integration

`lib/asset-forge.mjs` (v1.1.0) accepts vector prop specs by preset (`{type:'prop', preset:'vector-dishwasher'}`),
custom art (`{kind:'vector', art}`) or safe SVG (`{kind:'vector', svg}`), plus scene specs with
`backdropPreset` or `backdrop`. Generated items flow through the existing Forge lifecycle (request → review
draft → approve/publish → fulfilled pin → production use) and library validation. Existing legacy prop
presets and specs remain unchanged.

## Tests and limits

`tests/vector-art.test.mjs` covers normalization/limits, malicious SVG rejection, recipe validity and
distinctness, contrast inspection/repair, canvas rendering/animation/backdrop, and Forge generation for
vector props and snowy scenes (6 tests). `tests/asset-forge.test.mjs` and `tests/forge-http.test.mjs` remain
green (15 tests). Limits: SVG import is a static subset (no filters, masks, CSS, embedded fonts or images);
vector art is 2D canvas drawing, not a full SVG renderer; recipes are a small curated starter set.
