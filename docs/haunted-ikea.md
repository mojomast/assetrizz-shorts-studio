# FLAT-PACK PHANTOM (`haunted-ikea`)

- **Format:** RizzTV Original (`defineFilm`)
- **Runtime:** 165 s (1280x720 stage, 1920x1080 / 24 fps export)
- **Genre:** Supernatural DIY furniture-assembly comedy
- **Editorial disclosure:** `FICTION · SYNTHETIC` (100% original fictional characters, store, and product)

## Premise

DIY optimist **Derek** buys a suspiciously cheap Scandinavian birch bookcase (**SKRÄPBLÖK**, $14.99, final sale) from **BJÖRNMARK** warehouse lane 13. Following the wordless stick-figure manual, his first Allen-key turn summons **Sir Barnaby Hethersby**, an overly helpful Victorian Spectral Joinery Inspector who critiques Derek's dowel alignment, phases through the single remaining cam-lock screw so it falls into the Astral Plane of Lost Hardware, and argues over whether the bookcase is upside down — until the finished shelf opens a direct portal to the Björnmark meatball cafeteria.

## Cast

| Id | Name | Role | Asset Rig |
| --- | --- | --- | --- |
| `d` | Derek | DIY optimist | `character.matthew-hoodie` |
| `g` | Sir Barnaby | Victorian Spectral Joinery Inspector | `character.old-salt` + `creature.top-hat` + `creature.bow-tie` |
| `c` | Sven | Deadpan Björnmark clerk & meatball server | `character.gord` |

## Files

- `lib/originals/films/haunted-ikea-art.mjs` — Reusable Björnmark banner, flat-pack carton, wordless stick-figure manual cards, Allen key, dowel, cam-lock screw, ghost aura, SKRÄPBLÖK bookshelf/portal, meatball plate, and astral void.
- `lib/originals/films/haunted-ikea.mjs` — 165 s `defineFilm` module with procedural score, SFX cues, and timed non-overlapping subtitles.
- `tests/haunted-ikea.test.mjs` — Offline test verifying duration, subtitle timing/non-overlap, deterministic rendering across all acts, and continuous audio through `165.0s`.

## Commands

```sh
# Validate timing, text readability, safe areas, and continuous audio
node scripts/produce-film.mjs --film haunted-ikea --check

# Generate a 30-panel contact sheet under data/originals/ (gitignored)
node scripts/produce-film.mjs --film haunted-ikea --sheet --count 30

# Render a 1080p MP4 under data/originals/ (gitignored)
node scripts/produce-film.mjs --film haunted-ikea --render

# Run offline tests
node --test tests/haunted-ikea.test.mjs
```
