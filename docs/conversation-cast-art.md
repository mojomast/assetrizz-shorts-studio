# Conversational Director — casting, procedural art and creative resources

Status: implemented on branch `studio/conv-cast-art` (owner: casting/art/resources).
Scope: automatic casting, procedural vector backdrops/props and creative resource resolution (creative library + Asset Forge) for the conversational Director release. See `docs/conversational-release.md` for the shared contract and `docs/asset-forge.md` / `docs/library-api.md` for the underlying services.

Files delivered:

| File | Purpose |
| --- | --- |
| `lib/conv-cast.mjs` | Automatic casting from locally available rig metadata; appearance descriptors; character library item shape. |
| `lib/conv-art.mjs` | Procedural vector backdrops (`createBackdrop`, `backdropForScene`), scene prop suggestions (`suggestSceneProps`) and original vector prop art (`createPropArt`). |
| `server/conv-resources.mjs` | `resolveResources` (published-library reuse → Asset Forge submit/run/approve → pin verification → deterministic inline fallback) and `saveReusable` (characters/scenes/assets → library `import`). |
| `tests/conv-cast-art.test.mjs` | Fast in-process tests (no network, no slow renders). |

All three modules are additive; no existing file was modified. Everything is pure/synchronous except `resolveResources` and `saveReusable` (async wrappers around synchronous library/Forge calls). No network or paid calls are made.

---

## 1. Casting — `lib/conv-cast.mjs`

### Exports

```js
selectCastRig(character, catalog, opts?) -> rig | null
resolveCast(characters, {catalog, existingCharacters, seed}?) -> characters[]
characterLibraryItem(character, {id?, version?, projectId?}?) -> library item (type "character")
// extras: normalizeCatalog, catalogCharacter, castSearchText, detectCues, slugifyCast, hasPhrase
```

`catalog` is the object from `createAssetService(...).catalogWithAvailability()` (`{characters, clothing, accessories}`), or just an array of character rigs, or `null`/`{characters: []}`.

### Catalog availability behaviour

- `catalogWithAvailability()` flags every entry with `available: true|false` based on local files (`assets/characters/<id>/rig.json`, clothing/accessory `.webp` files, all under `ASSETRIZZ_ROOT`).
- Casting only uses entries where `available !== false`. A plain catalog without the `available` field is treated as available (remote/legacy mode).
- Unavailable rigs are never assigned, including a rig explicitly requested by a model/character (`character.rig.base`): it is replaced by an available rig (or `rig: null`).
- When no rig is available (`catalog` empty/missing or every rig unavailable), `resolveCast` keeps every character field and sets `rig: null`; `appearanceNotes`/`card.summary` state that the standard stage fallback actor is used. `selectCastRig` returns `null`.
- Wardrobe (`clothing`) layers are only applied when the catalog item's `body_type` matches the rig's `body_type`; accessories are applied when listed as available. Layers are never taken from unavailable entries.

### Selection behaviour

- **Distinctness.** `resolveCast` tracks used rig bases, clothing ids and accessory ids across the cast. With locally available human rigs (3 in the sample `real-rigs` snapshot: `workwear`, `tailored`, `academic`), the first pass gives each human character a different base; larger casts reuse human bases with different wardrobe/accessory/scale/flip layers. Non-human rigs (`robot`, `monster`, `alien`) are cast only when the brief expresses robot/alien/monster/witch/fantasy cues; regular characters stay on human rigs.
- **Appearance descriptors** are generic keyword cues (no prompt-specific rules), matched against rig `name/full_name/group/body_type/theme/tags`:
  - `older` (older/elder/elderly/senior/veteran/professor/…, explicit age ≥ 50 in text): prefers older-tagged rigs (e.g. the 63-year-old academic rig); `young` prefers younger rigs.
  - `intimidating` (intimidating/menacing/villain/towering/stern/authoritative/…): prefers tall/stocky/athletic/tailored/service rigs and matching wardrobe.
  - `formal` (formal/suit/elegant/tailored/butler/official/judge/…): prefers tailored/formal/butler/academic rigs and formal-ish clothing.
  - `retro` (retro/vintage/1970s/70s/classic/disco/…), `casual`, `athletic`, `academic`, `sciFi`, `fantasy`, `artistic`, `service`, `traveler` plus colour words (`red`, `black`, `mustard`, `amber`, …).
- **Accessories** come from explicit intent only: phone/coffee/cap/visor/necklace/backpack cues (e.g. "phone" → Retro Brick Phone, "coffee" → Takeaway Coffee, "hud/cyber" → Amber Hud Visor, "backpack/hiker" → Canvas Backpack). Requested colours not present in the local catalog are reported honestly in `appearanceNotes` ("Not available in the local catalog: …").
- **Identity preservation.** `resolveCast(characters, {existingCharacters})` matches existing characters by `id`, then `actorId`, then normalised `name`. Existing `id`, `actorId` and `name` are preserved; unchanged appearance (signature over descriptive fields) and a still-valid rig keep the rig byte-for-byte, regardless of `seed`. All original character fields (`personality`, `role`, custom keys) are carried through.
- **Appearance changes.** When appearance-affecting fields change (e.g. revision "older, more intimidating, formal outfit") the rig is re-selected against the new description while `id`, `actorId`, `name` and other fields stay; `appearanceNotes` records "Appearance updated: re-cast for the new description while keeping identity, actorId and name." and the new rig. Preserving personality is automatic because personality fields are not identity/casting inputs.
- `selectCastRig` accepts `{usedBase, usedClothing, usedAccessories, seed, index, varyFlip}` for callers that cast incrementally.
- No gender/race/age stereotypes beyond catalog tags and plain explicit cues; rig choice is deterministic for a given `(seed, character, catalog)`.

### Output shape

Each returned character is `{...allOriginalFields, id, actorId, name, role, rig, appearanceNotes, card}`:

- `rig`: normalised by `lib/motions.mjs#normalizeRig`; `{base, fullBody: true, scale?, flip?, clothing?: {slot: id}, accessories?: {slot: {id}}}` or `null`.
- `appearanceNotes`: `string[]` — e.g. `Rig: 63-year-old Central European androgynous person [academic] — rigchar_003_plussize_academic (matched: older, academic)`, `Wardrobe: Black Cargo (bottom)`, `Accessory: …`, unavailable-cue notes, or the fallback note.
- `card`: object summary `{id, actorId, name, role, rigBase, rigName, rigTheme, wardrobe: string[], accessories: string[], appearanceNotes: string[], summary: string}`. `summary` is a one-line card label, e.g. `Maya Chen — Host · 23-year-old East African woman (indie game developer) · Canvas Overalls · Takeaway Coffee`. (Object, not a string — UI can render `card.summary` or the structured fields.)

`characterLibraryItem(character, opts)` produces a `type:"character"` library item whose `data` is normalised through `normalizeStage` (the same validator `server/library.mjs` uses): `{id, name, rig|null, role?}`; id is `conv-character-<slug>` (or `opts.id`), version defaults `1.0.0`, tags/provenance/license included.

---

## 2. Procedural vector art — `lib/conv-art.mjs`

### Exports

```js
createBackdrop({description, location, lighting, palette, era, seed, width=1280, height=720}) -> vectorArt
backdropForScene(scene, {visual, seed}?) -> vectorArt
suggestSceneProps(scene, visual?) -> propSpec[]
createPropArt(kind, {label}?) -> vectorArt          // console | coffee-machine | bookshelf (anything else → console-style art)
// extras: detectBackdropSet, detectEra, parseLighting, finishVectorArt, drawVectorBackdrop, BACKDROP_WIDTH, BACKDROP_HEIGHT
```

### Sets and detection

Generic keyword heuristics on `description + location` classify a backdrop into one of nine builders (`detectBackdropSet` returns `{set, variant}`):

| Set | Example triggers | Composition |
| --- | --- | --- |
| `spaceship` | spaceship/starship/cockpit/flight deck/mission control/ship's bridge | Viewscreen with stars, planet and scanlines, side consoles with blinking buttons, centre console with live readouts, pulsing floor lights |
| `moon` | moon/lunar/mars/planet surface/crater/outer space/space station | Starfield, Earth-like planet, small moon, layered regolith, craters, rocks, dome habitat with lit windows, antenna beacon, solar array, flag |
| `courtroom` | courtroom/courthouse/trial/tribunal/jury/judge's bench | Pilasters, seal, flags, judge chair and bench with "COURT IN SESSION", witness stand, jury box, carpet runner, flickering sconces |
| `press` | press conference/press room/press briefing/briefing room | Drapes, emblem backdrop panel, "PRESS BRIEFING" banner, side screens/flags, spotlight, podium + microphone with blinking tally, press silhouettes, camera flashes |
| `library` | library/reading room/bookshop/bookstore/archive/rare books/stacks | Arched night window with moon and curtains, "PUBLIC LIBRARY" sign, two bookcases of procedurally-coloured books, rolling ladder, reading table with books and banker lamp, pendant glow, rug |
| `restaurant` | restaurant/diner/bistro/cafe/coffee shop/tavern/pub/bakery | Wall/wainscot, framed window with sunset, bar shelves with bottles, counter, three pendant lamps, "BISTRO" neon, round tables with place settings, chairs, plant |
| `street` | street/sidewalk/downtown/city/storefront/avenue/market/plaza; variant `park` for park/garden/forest/campus | Sky/sun or moon + stars at night, drifting clouds, skyline, three storefronts with awnings and sign labels (derived from description, e.g. CAFE/BOOKS/MARKET), street trees, road with lane dashes, sidewalk, flickering street lamps. `park` variant: grass, path, trees, bench, flowers |
| `office` | real estate/realtor/realty/office/boardroom/open house/headquarters | "OPEN HOUSE" listing board with cards and "FOR SALE" tag, wall clock, city-view window with blinds, desk with monitor showing listing bars, phone, cup, chair, rug, pendant light, plant |
| `interior` | everything else; variants `kitchen`, `cafe`, `classroom`, `studio`, `apartment`, `banquet`, `generic` | Base room + variant: kitchen cabinets/hood/oven/fridge/counter/steam; cafe chalkboard menu/bar/espresso machine/pendant lamps; classroom chalkboard/desks/window; broadcast studio "ON AIR" screen and camera on tripod; apartment sofa/window/frames/floor lamp; banquet tables/chairs/chandeliers; generic table/chairs/frames/window/plant |

Priority: courtroom → press → library → restaurant → spaceship → office → moon → street → interior. A café/bookshop inside a street scene resolves to `street` (street words win unless the description names a library/restaurant explicitly). `location` values outside the stage vocabulary are fine here; creates only use them as text hints.

### Era, lighting and palettes

- **Lighting**: `day`, `dusk`, `night` (aliases: evening/sunset/twilight → dusk; dark/midnight/dim → night). Night darkens walls/floors/furniture toward deep blue and makes windows/lamps glow; dusk warms sky and architecture. Animated emissives (`pulse`, `flicker`, `blink`, `sway`, `float`, `steam`) are declarative vector animations.
- **Eras**: `retro70s` (retro/vintage/1970s/70s/disco/classic era), `eighties` (1980s/80s/synthwave/neon), `futuristic` (futuristic/cyberpunk/year 2xxx), `historic` (victorian/medieval/1930s–1950s/noir), or `modern`. Eras remap accent, accent-2, glow and screen colours — e.g. a 1970s sci-fi bridge gets harvest-orange/amber panels and amber CRT readouts. Era comes from `era` and/or the description.
- **Palette overrides**: `palette` may be an array `[accent, accent2, glow, screenText, wall, skyTop, floor, trim]` or an object keyed by role (`accent`, `accent2`, `glow`, `wall`, `skyTop`, `skyBot`, `floor`, `trim`, `screen`, `screenText`, plus aliases `primary`, `secondary`, `background`). Invalid values are ignored; unknown object keys are ignored.
- `seed` drives star positions, book spines, flash timing, etc. Same inputs + seed → byte-identical art; different seeds vary decorations.

### Safety and validation

- Art is composed only from `lib/vector-art.mjs` items (`rect`, `roundRect`, `circle`, `ellipse`, `polygon`, `polyline`, safe `path`, `text`, `group`), gradients and declarative `anim` (`blink`, `flicker`, `pulse`, `float`, `sway`, `steam`, `shine`). No eval, no SVG DOM, no URLs, no image loading, no script execution, one fixed text string per set sign label (from a fixed vocabulary, ≤ 60 chars).
- `finishVectorArt` runs `normalizeVectorArt` → `repairVectorArt` (declarative text contrast repair) → `inspectVectorArt`; if anything fails it falls back to a small guaranteed-valid generic backdrop. Byte/text layout stays inside the vector limits (`maxItems 160`, `maxColors 48`, `maxGradients 24`, `maxText 80`).
- `width`/`height` are clamped to 16–2048 and implemented by wrapping the 1280×720 composition in one scaled group (the root still validates).

### `backdropForScene(scene, {visual, seed})`

- If `scene.backdrop` is already valid it is normalised/repaired and returned.
- Otherwise derives description from `scene.description/setting/backdropDescription/title` + `visual.artDirection/style/look/description`, `lighting` from `scene.lighting || scene.timeOfDay || visual.lighting`, `palette` from `scene.palette || visual.palette`, era from `scene.era + visual.era`, and calls `createBackdrop` with a per-scene seed (`scene.id || title || location`).

### `suggestSceneProps(scene, visual)`

Returns 2–6 prop specs `{id, kind, x, y, scale, z, color?, label?, art?}` where `kind` is a standard `propKinds` entry or `vector` with original art. All are valid stage props (verified through `normalizeStage`).

- Keyword rules over description/title/actions/lines/visual props add storytelling props: coffee machine (vector), console (vector), bookshelf (vector), mic, podium, cake, balloons, bouquet, cup, phone, clipboard, sign, box, tray, bowl, pot, ladle, fridge, dishwasher, plant, lamp, table/desk, chair, bench, counter.
- Set defaults fill the remaining slots: spaceship (2 consoles, chair, clipboard), moon (sign "LUNAR BASE", box, lamp, clipboard), courtroom (podium, mic, sign "EXHIBIT A", clipboard, phone), press (podium "PRESS", mic, phone, clipboard), library (2 bookshelves, lamp, cup, clipboard), restaurant (table, chair, cup, plant, tray), street (bench, sign "MAIN ST", plant, box), office (table, chair, coffee machine, phone, sign "OPEN HOUSE", plant), interior variants (kitchen: counter/pot/ladle/bowl/fridge; cafe: counter/cup/MENU sign/plant; classroom: table/chair/clipboard/NOTICE sign; studio: lamp/chair/ON AIR sign/clipboard; apartment: lamp/plant/cup/table/phone; banquet: table/chair/cake/balloons/bouquet/tray; generic: plant/lamp/table/chair/cup/studio sign).
- Positions use edge/front anchors (`x≈90–320` or `960–1190`, `y≈470–624`) so centre stage stays open for actors; vector props carry `art` (220–300 px art, bottom-centre anchored by the renderer). Output is deterministic for a given scene.

`createPropArt('console' | 'coffee-machine' | 'bookshelf')` returns valid inspected art (console: 260×220 dark panel with "NAV CONSOLE" screen and blinking buttons; coffee-machine: 220×280 with screen, spout, carafe and animated steam; bookshelf: 220×300 with procedurally coloured spines).

---

## 3. Creative resources — `server/conv-resources.mjs`

### `resolveResources({project, needs, library, forge, assets, env})`

`needs`: `[{kind: "prop"|"vector"|"scene"|"motion"|"graphics"|"character"|"camera", description?, sceneId?, spec?, name?, tags?, priority?, idempotencyKey?, lighting?, character?, reuse?}]`.

`library` is the function from `createLibrary(dir)` (`library(URLSearchParams, body?, scopes?)`); `forge` is the object from `createForge(library, options)`; `assets` is optional (`catalogWithAvailability`/`loadCatalog`); `env` is optional options/env bag.

Flow per need:

1. **Published library search.** Query `library(new URLSearchParams({status:'published', type, q, limit:16}))` with the two most specific tokens (spec name/label/preset/kind first, then description words), then the first token as a fallback query. Candidates are scored against the need: type must match; `vector` needs require a vector prop; specified prop `kind`, scene `location`, char `actorId` and `preset` must match; at least half (and ≥2 for >2 tokens) of the tokens must appear in item metadata, or an exact spec name/label/preset must appear. Accepted items are reused without touching Forge (`status:"reused"`, `source:"library"`, `matchedBy:"library-search"`). Each attempt is recorded in `queries`.
2. **Asset Forge.** The need spec is sanitised to Forge's whitelisted declarative fields (`forgeSpecForNeed`), vector art is normalised, open `kind`/`preset`/`location`/`lighting`/`name`/`gesture`/cue fields are derived from generic description heuristics, and oversized specs (> 6144 bytes) drop `art` once (or are rejected into fallback). Request input: `{type, description (≤4000 chars), spec, reviewPolicy, idempotencyKey, priority}`. `forge.submit(input, {scopes:['edit'], actor, autoRun})` is called with a deterministic idempotency key `conv-<project>-<label>-<10 hex>` (or `need.idempotencyKey` when valid). Then:
   - `submit` runs immediately by default (`autoRun:true`); if a request is left `open`/`generating` (or `autoRun:false`), `forge.run(id, {scopes, actor})` is called unless `autoRun` is disabled.
   - **Review policy.** Default `reviewPolicy` is `"autoPublish"`, so a `review`-policy Forge (`defaultReviewPolicy:'review'`) still publishes inside `run` without human review. Set `env.reviewPolicy:"review"` (or `autoPublish:false`) to submit with review policy `review`: the request stays `review`, the item is returned with `status:"review"`, `applied:false`, `review` counter increments and a warning says it awaits review. Passing `env.approveReview:true` explicitly approves such review drafts via `forge.approve(id, {scopes, actor})` (also lets a later call approve an existing review request through the idempotent duplicate replay). `forge.approve(..., {autoPublish:true})` is never used on `review`-policy requests.
   - **Duplicate handling.** Replaying the same need hits the idempotency key (or Forge's own reuse tiers); a fulfilled duplicate/reuse is reported as `reused` (`matchedBy` from Forge evidence, e.g. `hash`/`tag`/`id`), a duplicate that was still open and is now generated counts as `created`.
3. **Pin verification.** For a fulfilled request the returned pin (`resource`/`request.resource`) is read back with `library({status:'all', id, version})`; it must exist and be `published`. A missing/unpublished pin triggers the fallback with a warning (never a dangling pin).
4. **Deterministic inline fallback.** If Forge is unavailable, lacks `edit` scope, throws, ends `failed`/`cancelled`, returns no verified pin, or the library/forge are absent: an inline item is synthesised so production continues (`status:"fallback"`, `source:"inline"`, `fallback:true`, `applied:true`):
   - `prop`/`vector` → stage-valid prop spec with a standard `kind` or `kind:"vector"` plus generated art (`createPropArt`, or the matching `vector-recipes` preset art when a preset was requested), placed at a safe anchor.
   - `scene` → stage-valid scene `{location, lighting, placements:[], props:[]}` **with a generated backdrop** from `createBackdrop` (era/palette/lighting from the need/spec/project visual).
   - `character` → stage-valid actor (rig validated or `null`); `motion` → valid gesture clip; `camera` → `{shot, zoom, focus}`; `graphics` → one valid `lower-third`-style cue.
   - Unknown kinds and unrecoverable shapes are reported as `status:"failed"` with a warning instead of throwing.

Return shape:

```js
{
  items: [{needIndex, kind, type, sceneId, description, status: "created|reused|review|queued|fallback|failed",
           source: "library|forge|inline|none", item, data, id, version, pin, applied, reused, created,
           fallback, matchedBy?, requestId?, idempotencyKey?, warning?, reason?}],
  applied: [{sceneId, needIndex, kind, type, id, version, pin, item, data, source, status, fallback}],
  appliedByScene: { [sceneId|"global"]: applied[] },
  created, reused, failed,   // counts (numbers); failed counts fallback + failed needs
  review,                    // count of items left awaiting human review
  warnings: string[],        // honest, de-duplicated messages
  queries: [{needIndex, sceneId, kind, type, query, hits, error?}],
  forgeRequests: [{needIndex, sceneId, kind, type, idempotencyKey, requestId, policy, steps, status}]
}
```

`applied` only contains resources production can use now (published pins, reuse, and inline fallbacks). Review/queued/failed entries are in `items` but not `applied`. For Forge-created scenes, `item.data` is the published library scene (Forge scene specs have no custom backdrop field); the core can merge a backdrop with `backdropForScene`/`createBackdrop` when constructing episodes. Forge-created vector props already include `data.kind === "vector"` and `data.art`.

`env` options — read from the passed `env` object under either the short key or its `CONV_RESOURCE_*` alias (pass `process.env` to honour environment variables): `actor`/`CONV_RESOURCE_ACTOR` (default `conversational-director`), `scopes`/`CONV_RESOURCE_SCOPES`, `autoRun`/`CONV_RESOURCE_AUTORUN` (default `true`), `reviewPolicy`/`CONV_RESOURCE_REVIEW_POLICY` (`autoPublish` by default), `autoPublish`/`CONV_RESOURCE_AUTOPUBLISH` (default `true`), `approveReview`/`CONV_RESOURCE_APPROVE_REVIEW` (default true in auto mode). Values may be booleans or `'true'/'false'/'1'/'0'` strings.

### `saveReusable({kind, character|scene|asset, library, scopes, project?, publish=true, version?})`

Saves a reusable item via the library `import` action (preview first with rollback, then commit); never writes directly to SQLite.

- `kind:"character"` — uses `characterLibraryItem` (type `character`, stage-valid actor data).
- `kind:"scene"` — builds a stage-valid scene template: `location` coerced to the allowed vocabulary, `lighting` `day|dusk|night`, `placements: []` (actor placements dropped for reusability), sanitised `props` (standard kinds or `vector` with valid art; ≤ 16), and a generated `backdrop` when absent. Id `conv-scene-<slug>`.
- `kind:"asset"` — `asset = {type: "prop"|"motion"|"graphics"|"camera"|"scene"|"character", id?, version?, name?, description?, tags?, data}`. `prop` data is sanitised and validated by `normalizeStage` (vector props require valid art); `motion` via `normalizeMotion` (strict: invalid keys are rejected); `graphics` via `normalizeCues`; `camera` shape passed through; `character`/`scene` delegate to the above. `type` may be omitted when `kind` is set (e.g. `kind:"vector"` → prop). Id = `asset.id` if a valid identifier, else `conv-<type>-<slug>`.
- Items carry `id`, `version`, `type`, `name`, `description`, `tags`, `data`, `dependencies: []`, `provenance` (`generator:"conversational-director"`, optional `projectId`) and `license`, matching `server/library.mjs` normalization.
- **Versioning / immutability.** Existing rows for the id are read (`status=all&id=…`). Identical content hash (`sha256(canonical({type,data}))`):
  - already `published` → returned as-is (`reused:true`, `status:"published"`; a draft request returns the published row);
  - `draft`/`review` and `publish:true` → promoted with a previewed+committed `publish` action (no duplicate row);
  - `deprecated` → a new patch version is imported.
  - Different content → next free patch version under the same major.minor (e.g. `1.0.0` → `1.0.1`), imported with the desired status (`published` or `draft` when `publish:false`). A 409 conflict retries with a freshly bumped version (max 4 attempts).
- Returns `{ok, saved, status, reused?, publishedFrom?, item, pin:{id,version}, revision, warnings}` on success and `{ok:false, saved:false, error, code?, warnings}` without throwing when the library is missing, scopes lack `edit` (403), kind/asset data is invalid (400), or the library rejects the write.

---

## 4. Integration notes for the core

```js
import {resolveCast, characterLibraryItem} from '../lib/conv-cast.mjs';
import {createBackdrop, backdropForScene, suggestSceneProps} from '../lib/conv-art.mjs';
import {resolveResources, saveReusable} from '../server/conv-resources.mjs';
```

1. **Cast stage:** `const catalog = await assets.catalogWithAvailability(); const cast = resolveCast(creative.characters, {catalog, existingCharacters: project.creative.characters, seed: project.id});` — persist `cast` back to `project.creative.characters` so later scenes/revisions reuse the same identities and rigs. `character.rig` is directly accepted by stage actors. `card` is an object (`card.summary` string).
2. **Visual/storyboard stage:** `backdropForScene(scene, {visual: creative.visual, seed: project.id})` for each scene; `suggestSceneProps(scene, creative.visual)` for prop specs (standard kinds or `vector` with `art`). Both are fast (single-digit ms per call). `scene.propKinds` are validated against the shared vocabulary.
3. **Resources stage:** build `needs` from scene breakdowns (`kind:'prop'|'vector'|'scene'|...`, `sceneId`, `description`, `spec`), call `await resolveResources({project, needs, library, forge, assets, env})`. Use `result.appliedByScene[sceneId]` to attach prop specs/art and scene backdrops; use `result.items[i].pin` for library provenance if desired; surface `result.warnings` in activity notes when `failed > 0` or `review > 0`. `library` and `forge` may be omitted (unit tests/offline) — inline fallbacks still make production renderable.
4. **Save to library:** `await saveReusable({kind:'character', character: cast[i], library, scopes:['edit'], project})` (or `kind:'scene'`, `kind:'asset'`); check `ok` and report `error`/`warnings`.
5. **Forge/library instances:** pass the server's existing `library` function from `createLibrary(dir)` and the `forge` from `createForge(...)`; nothing here opens files or the network. `env` may be `process.env` or `{}`.

---

## 5. Tests and evidence

Command (from the worktree root):

```
node --test tests/conv-cast-art.test.mjs
```

Result at commit: **6 tests, 6 pass, 0 fail**, ~1.3 s total (no network, no MP4 render, in-process SQLite library + Forge, optional `@napi-rs/canvas` drawing at 320×180 for 10 backdrops, < 0.5 s for that test). Tests use temporary directories under `TMPDIR` when set (else the OS temp dir) and clean them up.

Coverage:

- **Casting with real-rigs metadata** (`ASSETRIZZ_ROOT=data/real-rigs`): availability flags honoured, 4 distinct rigs for 4 descriptor-rich characters, older → academic/63-year-old rig, alien → cyclops rig, robot butler → service-butler robot, regular crowd stays on human rigs and stays distinct for the whole human pool, identity/rigs preserved with `existingCharacters`, empty/all-unavailable/null catalogs → `rig:null` fallback with card/notes, explicitly requested missing rig rejected.
- **Appearance revision:** "older, more intimidating, formal outfit" re-casts to an older rig, keeps `id`/`actorId`/`name`/personality, and `characterLibraryItem` shape is valid.
- **Backdrops:** 10 scene descriptions → all 9 sets, each across 3 lightings × 4 eras; every result passes `normalizeVectorArt` idempotence and `inspectVectorArt` (contrast, item/colour/gradient budgets), distinct sets are non-trivial, palette overrides/invalid palette are safe, determinism and seed variation, 640×360 size, `backdropForScene` generation/keep-existing/broken-art replacement, and real canvas rendering with non-flat luma for all 10 sets.
- **Props:** press / bridge / library / kitchen / party / court scenes → valid unique prop specs validated through `normalizeStage`, vector art inspected, expected storytelling props present (mic, console, bookshelf), deterministic output, `createPropArt` valid for all kinds.
- **Resources:** in-process library + Forge with `defaultReviewPolicy:'review'` → 4 needs created & published via `autoPublish` request policy (pins verified in library, row count +4, queries/forgeRequests recorded); second call reuses all 4 from library with same pins and no new rows; `reviewPolicy:'review'` leaves an item in review (not applied, warning) and `approveReview:true` approves+publishes it; failing Forge on a fresh library → 4 inline fallbacks (prop, vector art, scene with valid backdrop, graphics cue) with honest warnings and stage-valid data; no library/forge at all → inline fallbacks + warnings; unsupported kind reported; spec whitelist/byte-cap shaping and deterministic idempotency keys.
- **saveReusable:** character published (1.0.0), identical re-save reused, changed content → 1.0.1, draft save then promotion to published without duplication; scene with generated backdrop and standard+vector props; prop, vector-prop and motion-draft assets; every returned shape passes a fresh library `import` preview (revision unchanged); missing library, missing scopes (403), invalid motion and vector-without-art are graceful failures.

Test-environment notes:

- `data/` is git-ignored, so a fresh worktree does not contain `data/real-rigs` or `node_modules`. The test resolves the local snapshot from `ASSETRIZZ_ROOT` (contract: `data/real-rigs`), then `<worktree>/data/real-rigs`, then the sibling checkout `assetrizz-shorts-studio/data/real-rigs`; the casting tests skip cleanly (with a diagnostic) if none exists.
- `@napi-rs/canvas` is an optional dependency; if it is not installed the render assertions are skipped while all validation/inspection tests still run.
- `server/library.mjs` requires Node with `node:sqlite` (tested on Node v26.8.1).

---

## 6. Limits and gaps

- Descriptor matching is keyword/tag based, not semantic embeddings. With the local sample snapshot only 6 rigs (3 human, robot, monster, alien) and 6 clothing/6 accessory layers are available; e.g. a "formal suit" is approximated by tailored/butler/academic rigs plus whatever formal-ish layer exists, and colours/outfits not present locally are reported as unavailable rather than invented. Larger/full AssetRizz snapshots use the same tag matching.
- Wardrobe layers are only applied for matching body types (`average`, `athletic`, `plus-size` in the sample); non-human rigs keep their built-in look.
- Accessories are added only when an intent cue is present (phone/coffee/cap/visor/necklace/backpack); characters without such cues get none.
- Backdrops are stylised flat-vector sets with fixed 1280×720 logical layouts (scaled via a group for other sizes); text is limited to short set/sign labels, not free-form scene titles. They are deterministic procedurally generated originals, not hand-illustrated art.
- Library reuse is conservative (token overlap + type/kind/preset/location checks); ambiguous needs fall through to Forge (which has its own hash/tag/name reuse) or inline fallback rather than risking a wrong asset.
- Forge-created `scene` items carry no custom backdrop (Forge's scene spec does not accept arbitrary vector art); the core should merge `backdropForScene`/inline fallback backdrop when building the episode. Inline scene fallbacks already include a generated backdrop.
- `saveReusable` rejects `type:"other"` and `episode` assets, and drops actor placements from reusable scenes (templates are actor-agnostic). The library's own `import` remains authoritative for validation.
- No UI/HTTP endpoints are added here (owned by core); no changes were made to `server.mjs`, `server/network.mjs`, the library/Forge services or existing tests.
