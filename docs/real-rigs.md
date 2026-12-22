# Real rig sample · Studio c739e1a

From the Studio root with project dependencies installed:

```sh
mkdir -p data/tmp
export TMPDIR="$PWD/data/tmp"
export ASSETRIZZ_ROOT="$PWD/data/real-rigs"
node scripts/snapshot-rigs.mjs
node scripts/snapshot-rigs.mjs --offline
```

The script fills missing files under `data/real-rigs/`, verifies the pinned digest, then renders `contact.png` with `RigInstance` and Node canvas. Offline mode fails on missing files. Use the exported root for Studio or CLI review. The unmodified catalog lists many unavailable IDs; use `selection.json` and the script's `extras` list. A local root has no remote fallback.

## Provenance

`gh api repos/mojomast/assetrizz/commits/HEAD --jq .sha` resolved to `7450b582938bf871902fa9e8e73acd597b3296a7` at acquisition. The script uses that literal revision on raw.githubusercontent.com, taking only selected files below `gallery/` plus the root `LICENSE`. The [upstream README](https://github.com/mojomast/assetrizz/blob/7450b582938bf871902fa9e8e73acd597b3296a7/README.md#license-and-originality) explicitly includes artwork under MIT, copyright (c) 2026 Kyle Durepos. Retain the included notice with copies.

207 source files, 3,358,824 bytes. SHA-256 fingerprints:

- Original catalog: `8a60d0bc1978afc1167ea4990278f715e4422bd0a33e7f76f500f0f9789623e8`
- Sorted `SHA256SUMS` (individual source digests, including license): `97938c099405a7618f8b4b79d3be5361f6a6fbd501b7fae1fab8bffe91987a5b`
- Baseline contact PNG (`before.png`, retained locally): `ae0bd0d4bdd986ac5250e3fccb71a0e1d362ce9af85c27161ee1eecd5f03ebdb`.
- After fitting (`contact.png`): `6f1a2297386f40699971b7c64823f0d31c463ba02db60e4190b212c632da1c46`. PNG hashes are renderer/platform dependent.

## Structural audit

Catalog v1: 1,932 characters (1,931 `rigchar_`), 580 accessories, 359 garments. All six sampled rigs have 887×1774 canvases, 16 parts including neutral head, two separate sleeve textures, 13 joints, 14 sockets and 12 local head patches (blink and 11 talk variants). Part dimensions match bounds, patch dimensions match boxes inside the neutral head, and joint/socket coordinates lie inside the canvas. All five looping clips have sampled states at 20 fps: idle 60, speaking 64, typing 48, walk 32, wave 64. Shared keyboard and typing hand load. Six garments covering four slots and six accessories covering six sockets decode at catalog dimensions.

## Visual review

Contact columns, in `selection.json` order:

1. `rigchar_001_average_workwear`
2. `rigchar_002_athletic_tailored`
3. `rigchar_003_plussize_academic` (metadata body type `plus-size`)
4. `rigchar_2001_tall_robot_service_butler`
5. `rigchar_2103_stocky_monster_bog_witch`
6. `rigchar_2202_petite_alien_cyclops`

Top: idle at zero. The baseline has pointed shoulders and sliced sleeve edges. Tapering the sleeve into the shoulder patch reduces those seams, though a small gap remains on the green jacket. The first catalog description does not match the visible bearded portrait. Middle: clips in catalog order, repeating idle at right, at 0.42 s with `talk_a`. Keyboard, open mouths and bent limbs appear; the witch's wave folds across the chest. These stills don't establish motion quality.

Bottom: idle with default gear and body-type matched garments where available. In the baseline, the jeans extend above the head (catalog bbox `[129,49,757,1726]`), the apron floats high and the cargo trousers dwarf the wearer. The visor has a magenta rectangle, the cap hides the face and the necklace surrounds the robot's head.

After fitting, trousers start near the waist, the apron sits on the torso, the cap clears the eyes, and the necklace sits around the neck. The visor backdrop and residual pink in the cap opening are gone. These are still flat garment overlays: original sleeves remain visible, and some apron edges and a stray fragment beside the coffee cup are visible. Explicit `x`, `y` or `scale` (including zero offsets) keeps authored placement instead of automatic fitting. Run `node --test tests/wardrobe.test.mjs` to check pixel placement, cap rotation, overrides and chroma removal without the snapshot.
