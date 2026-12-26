# TOWER CONTROL: PIGEON ONE (`pigeon-air-traffic`)

- **Format:** RizzTV Original (`defineFilm`)
- **Genre:** Aviation thriller parody
- **Duration:** 165 seconds (2 m 45 s)
- **Editorial disclosure:** `FICTION · SYNTHETIC` (all characters, callsigns, and events are original fiction)

## Premise
High atop a park-bench air-traffic-control tower equipped with binoculars and a salted-pretzel radar screen, hyper-serious controller **Commander Clive** directs a frantic rush hour of city pigeons competing for a single dropped french fry on Runway 27-Bench. Alongside Radar Officer **Matthew** (who accidentally eats Northeast off the pretzel radar), Ground Marshaller **Kyle** (waving neon breadstick wands), and deadpan sanitation supervisor **Warden Marchetti**, Clive juggles holding patterns above a toddler's stroller, a 28-knot fountain crosswind emergency, a rogue coastal seagull violating Class-B airspace, and a heroic 2.39 bullet-time zero-visibility touchdown inches ahead of Street Sweeper Nine.

## Files
- `lib/originals/films/pigeon-air-traffic-art.mjs` — deterministic vector art (bench ATC tower, pretzel radar scope, city pigeons, rogue seagull, stroller holding pattern, park fountain & windsock, street sweeper, french fry, binoculars overlay, title card)
- `lib/originals/films/pigeon-air-traffic.mjs` — 165 s `defineFilm` module with timed non-overlapping subtitles, procedural music + SFX, and verified `lib/assets/` integration
- `tests/pigeon-air-traffic.test.mjs` — offline validation for metadata, asset resolution, subtitle pacing/non-overlap, browser-safe determinism, frame rendering, and continuous 165 s audio

## Commands
Check pacing, text readability, safe areas, and continuous audio:
```sh
node scripts/produce-film.mjs --film pigeon-air-traffic --check
```

Generate a contact sheet under `data/originals/`:
```sh
node scripts/produce-film.mjs --film pigeon-air-traffic --sheet
```

Spot-check specific timestamps:
```sh
node scripts/produce-film.mjs --film pigeon-air-traffic --at 6,12.8,25,52,92,130.5,152,161.5 --tile 640
```

Run the offline test suite:
```sh
node --test tests/pigeon-air-traffic.test.mjs
```

Render a local MP4 (gitignored under `data/originals/`):
```sh
node scripts/produce-film.mjs --film pigeon-air-traffic --render
```
