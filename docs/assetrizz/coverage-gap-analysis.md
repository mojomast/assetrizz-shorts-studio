# AssetRizz coverage gap analysis

Pinned upstream snapshot: [`mojomast/assetrizz@7450b582938bf871902fa9e8e73acd597b3296a7`](https://github.com/mojomast/assetrizz/commit/7450b582938bf871902fa9e8e73acd597b3296a7)
Inspected: 2026-12-23, from `assets/manifest.jsonl` and `gallery/data/catalog.json` at that commit.
Studio integration workstream: catalog, availability, search, style matrix, resolution policy.

This report maps the **verified** upstream inventory against television production needs. Style variants are not counted as distinct subjects. Upstream AssetRizz files were not modified.

## Verified inventory

| Collection | Count | Notes |
| --- | ---: | --- |
| Static accepted assets | **14,641** | Unique slugs, paths and SHA-256 values |
| Style packs | **23** | See style matrix in `lib/assetrizz/style-matrix.mjs` |
| Static categories | **18** | |
| Complete scene backgrounds | **230** | `category=backgrounds`, `subcategory=scene` |
| Parallax layers | **295** | `subcategory=parallax`; 88 style/group combinations, many incomplete |
| Distinct background subjects | **70** | 30 scene subjects + 40 parallax layer subjects |
| Props | **550** | 55 distinct subjects |
| Furniture | **669** | 43 distinct subjects |
| Props + furniture | **1,219** | **98** distinct subject labels |
| Riggable characters | **1,932** | `gallery/data/catalog.json` |
| Accessories | **580** | `right_hand_prop` **88**, `left_hand_prop` **76** |
| Clothing packs | **359** | |

### Static categories

| Category | Count |
| --- | ---: |
| icons | 3,548 |
| markers | 1,142 |
| characters | 1,097 |
| vfx | 1,022 |
| tiles | 1,004 |
| decals | 979 |
| enemies | 931 |
| ui | 673 |
| foliage | 672 |
| furniture | 669 |
| creatures | 636 |
| props | 550 |
| backgrounds | 525 |
| portraits | 444 |
| weapons | 247 |
| vehicles | 241 |
| buildings | 131 |
| terrain | 130 |

### Style packs

`art_deco_poster` 411, `blueprint_line` 411, `cel_shaded_anime` 677, `chalk_crayon` 548, `claymation` 647, `cozy_cartoon` 854, `cyberpunk_neon` 372, `dark_scifi` 883, `flat_vector_ui` 937, `gothic_woodcut` 608, `hand_painted_fantasy` 849, `ink_watercolor` 613, `isometric_voxel` 568, `lowpoly_render` 868, `monochrome_1bit` 487, `paper_cutout` 500, `pixel_16bit` 882, `pixel_32` 872, `retro_8bit` 518, `stained_glass` 591, `storybook_gouache` 489, `ukiyo_e_inspired` 420, `vaporwave_synth` 636.

### Complete scene backgrounds (30 subjects, 230 plates)

Indoor / built: `tavern_interior`, `castle_hall`, `cave_interior`, `cozy_cottage`, `dungeon_hall`, `sci_fi_corridor`, `tea_house`.
Outdoor: `village_street`, `forest_clearing`, `mountain_valley`, `ocean_coast`, `desert_dunes`, `snowy_peaks`, `night_camp`, `misty_swamp`, `volcanic_plain`, `star_field`, `bamboo_grove`, `tide_pool`, `balloon_harbor`, `clockwork_foundry`, `desert_observatory`, `glacier_cave`, `lantern_festival_street`, `lichen_canyon`, `orchard_at_dusk`, `rooftop_garden`, `salt_mine`, `sunken_colonnade`, `winter_market`.

`tavern_interior` and `sci_fi_corridor` exist in 7 packs each, including `cozy_cartoon` and `dark_scifi`, typically as 1280×720 `*_wide.png` plates. Pixel packs also ship smaller background sizes (256×144, 384×216).

### Parallax

Layer tokens actually present: `sky`, `far`, `mid`, `near`. Groups include `bamboo_hills`, `coast`, `desert`, `forest`, `lantern_harbor`, `mountains`, `night_town`, `rooftop_city`, `salt_flats`, `tide_marsh`. Only 53 of 88 style/group combinations contain all four layers. Compositions must tolerate missing layers and must not mix styles or biomes.

### Furniture and prop subjects (98)

Furniture: armchair, boot jack/tray, broom set, candle sconce, chaise lounge, coat pegs/rack, dining table, fire irons, floor cushion, folding screen, footstool, four-poster bed, hanging planter, hat stand, incense shelf, jewelry casket, key hooks, kitchen hutch, laundry basket, letter rack, longcase clock, nightstand, oil lamp stand, quilt rack, rocking chair, rug roll, sewing basket, sideboard, soap dish, spice shelf, stone hearth, tall bookshelf, tall wardrobe, tea tray, towel rail, umbrella stand, wall clock, wall mirror, washbasin, window box, writing slope.

Props: anvil, barrel, birdcage, bookshelf, boulder, campfire, candle, canvas tent, cauldron, chest, clay oven, clay vase, cooking pot, crate, crystal formation, fish drying rack, gong, gravestone, hand cart, hanging lantern, incense burner, kite, lamp post, loom, mailbox, millstone, mushroom cluster, music stand, notice board, oak/pine/willow trees, observatory dome, pagoda gate, pulley crane, reef arch, round bush, scarecrow, signpost, simple bed, small fountain/rock, spice rack, spinning wheel, stacked scrolls, stone altar/well, sundial, tea set, water trough, wheelbarrow, wind chime stand, wooden chair/table/throne.

These are reusable television set dressings. They are **not** a modern kitchen, newsroom or appliance catalog.

## Television production needs versus inventory

Studio locations currently include street, restaurant, studio, cafe, park, apartment, kitchen, banquet, classroom, library, dining-room, railway, mining-town, archive, town-hall, spacecraft, orbit, detective-office and submarine. Hero props include cup, table, chair, sign, mic, plant, counter, box, bench, lamp, cake, dishwasher, fridge, carton, tray, bouquet, balloons, podium, clipboard, pot, ladle, bowl, phone, clock, map, notebook, plate, book, console, viewport, planet and espresso.

| Production need | Upstream coverage | Near matches | Gap class |
| --- | --- | --- | --- |
| Tavern / inn interiors | **Covered** as `tavern_interior` (7 styles) plus inn exterior `roadside_inn` | tea_house, castle_hall | usable |
| Sci-fi corridor / station hallway | **Partial**: `sci_fi_corridor` (7 styles) | star_field, dark_scifi pack | usable with lighting treatment |
| Cafe / restaurant dining | **Partial**: tables, chairs, tea set, tavern plate | dining_table, wooden_chair, tavern_interior | missing dedicated cafe/restaurant plate |
| Library | **Partial**: bookshelf, tall_bookshelf | castle_hall | missing library interior plate |
| Cottage / apartment-like room | **Partial**: `cozy_cottage` | furniture set | cottage is not a modern apartment |
| Outdoor village / street | **Covered** as `village_street` | winter_market, lantern_festival_street | usable; not a railway station |
| Wooden furniture, barrels, cooking pot, cauldron | **Covered** | crate, chest, clay oven | usable |
| Hand-held character props | **Covered** by 88 right-hand and 76 left-hand accessories | static weapons/icons | usable if socket-aligned accessories are preferred |
| Food | **Icons only**: 18 food icon subjects (bread, apple, stew bowl, etc.) | cooking_pot, tea_set | icons must not be enlarged to hero size |
| Modern kitchen | **Missing** | kitchen_hutch, spice_shelf, clay_oven, cooking_pot | high |
| Restaurant interior | **Missing** | tavern_interior | high |
| Office interior | **Missing** | writing_slope, letter_rack | high |
| Television studio | **Missing** | none | critical for a TV product |
| Newsroom | **Missing** | none | critical |
| Apartment interior | **Missing** | cozy_cottage, furniture | high |
| Hospital | **Missing** | washbasin | high |
| Railway station | **Missing** | clockwork_locomotive (vehicle, not a station) | high |
| Spaceship interior beyond corridor | **Partial** | sci_fi_corridor | medium |
| Modern appliances (fridge, dishwasher, espresso machine, stove) | **Missing** | clay_oven, cooking_pot, cauldron | high; espresso ≠ cooking pot |
| Telephones | **Missing** as static art; one rig accessory `retro_brick_phone_left_hand_prop` exists in the character snapshot extras | wall_clock is **not** a substitute | high |
| Computers / monitors | **Missing** | ui panels, blueprint_line | high |
| Microphones | **Missing** | none | critical for broadcast scenes |
| Handheld modern objects | **Sparse** accessories (briefcase, coffee cup, umbrella, pocket watch, pen) | icons | medium |
| Modern vehicles | **Missing** | scooter_cycle, steam_tricycle, travel_wagon | medium |
| Professional gear (cameras, clipboards, studio lights) | **Missing** | oil_lamp_stand, hanging_lantern | high |

## Gap classification

Frequency is estimated from current Studio location/prop vocabulary and flagship briefs (Opening Night, Eleven Forty-Seven, The Town That Disappeared), not from a live request log.

| Gap | Request frequency | Likely fallback today | Narrative importance | Reusability | Generation complexity | Near matches | Missing style variants |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Television studio / newsroom plates | high | procedural SVG sets | critical | high | high | none | all 23 |
| Microphone hero prop | high | procedural `mic` | critical | high | medium | none | all 23 |
| Modern kitchen + appliances | high | procedural fridge/dishwasher/espresso | high | high | high | clay_oven, cooking_pot | all 23 |
| Restaurant / cafe interior | high | tavern_interior or procedural restaurant | high | high | high | tavern_interior | most packs |
| Telephone / desk phone | medium | procedural phone | high | high | medium | brick-phone accessory only | all static packs |
| Computer / monitor | medium | procedural console | high | high | medium | ui/window_header | all 23 |
| Apartment / office interiors | medium | cozy_cottage or procedural rooms | high | high | high | furniture set | all 23 |
| Railway station | medium | village_street would be a **false** match | high | medium | high | locomotive vehicle | all 23 |
| Hospital | low–medium | procedural | medium | medium | high | washbasin | all 23 |
| Modern vehicles | low–medium | procedural | medium | medium | high | scooter_cycle | all 23 |
| Professional camera / clipboard | medium | procedural clipboard | medium | high | medium | none | all 23 |
| Hero-scale food plates | medium | food icons (unsuitable if enlarged) | medium | high | low | 18 food icons | pixel packs already tiny |

## Prioritized original-asset backlog

Keep these as **upstream AssetRizz** additions. Do not pad Studio with duplicate binaries. Do not inflate counts with recolors of the same subject.

1. **Broadcast interiors** — television studio, newsroom, control gallery; 16:9 scene plates plus a small furniture kit (desk, camera pedestal, monitor wall). Highest product leverage.
2. **Microphone and desk-phone hero props** — transparent PNG, multiple styles, not icons. Immediate reduction of procedural stand-ins.
3. **Modern kitchen kit** — room plate, fridge, stove, sink, espresso machine, dishwasher. Espresso machine must be a distinct subject from `cooking_pot`.
4. **Cafe / restaurant dining room** — distinct from `tavern_interior`; include counter, pastry case, and contemporary tables.
5. **Apartment and office interiors** — living room, bedroom, open office; reuse existing chairs/tables where style-compatible.
6. **Railway station plate** — platform, clock, tracks. Must not reuse `village_street`.
7. **Computer / monitor / laptop props** — readable at hero size, with optional blank screens for fictional UI overlays.
8. **Clipboard, camera, headphones** — professional handhelds compatible with character sockets where possible.
9. **Hospital corridor / ward** — lower frequency, high recognition cost when missing.
10. **Contemporary car / van / bus** — establishing shots; existing vehicles are historical, animal or fantasy craft.
11. **Complete parallax groups** — fill missing `sky/far/mid/near` layers for styles that currently ship partial groups, without mixing biomes.
12. **Safe-area metadata** for the 230 scene plates — floor bands, baked-in furniture, transparent margins. This is metadata, not new drawings, and should land before more backgrounds are commissioned.

## What Studio should do with the current library

- Prefer `tavern_interior`, `sci_fi_corridor`, wooden tables/chairs, barrels, cooking pots, cauldrons, bookshelves, kitchen hutches and longcase clocks when the brief actually asks for those subjects.
- Search furniture and props before icons. Never enlarge 32×32 icons into hero objects. Never treat a 4×4 sheet or character turnaround as one object.
- Use socket-aligned left/right hand accessories for held items.
- Fall back to original SVG only for genuine gaps (studio, newsroom, microphone, espresso machine, telephone, modern kitchen). Record the fallback reason.
- If the static manifest is absent, report `catalog_not_installed`. Do not report `no_semantic_match`.

## Reproduction

```bash
# Metadata only; do not copy the PNG library into the Studio git tree.
curl -fsSL -o /tmp/manifest.jsonl \
  https://raw.githubusercontent.com/mojomast/assetrizz/7450b582938bf871902fa9e8e73acd597b3296a7/assets/manifest.jsonl
curl -fsSL -o /tmp/catalog.json \
  https://raw.githubusercontent.com/mojomast/assetrizz/7450b582938bf871902fa9e8e73acd597b3296a7/gallery/data/catalog.json
```

Counts in this document were produced by parsing every JSONL row and the gallery catalog at the pinned commit.
