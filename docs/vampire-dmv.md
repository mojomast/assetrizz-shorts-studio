# NIGHT SHIFT AT THE DMV (`vampire-dmv`)

- **Format:** RizzTV Original (`defineFilm`)
- **Genre:** Gothic bureaucracy comedy
- **Duration:** 165 seconds
- **Editorial disclosure:** `FICTION · SYNTHETIC` (100% original fictional characters, agencies, and props)

## Synopsis

At 3:47 AM — ninety-one minutes before sunrise — centuries-old vampire **Count Vladislav** arrives at the only 24-hour DMV in the tri-state area to renew his expired driver's license. Unimpressed Window 4 clerk **Sharon** rejects his calfskin 1792 parchment birth certificate for lacking a state barcode, demands two utility bills proving residency at *Castle Dread* (which runs on 3,000 beeswax candles and an unmetered haunted moat), fails his vision test after he transforms into a bat to echolocate Line 4 (`B A T S`), and refuses to print his license photo until he appears in the calibration mirror behind the lens. With nine minutes to dawn, waiting-room bystanders **Matthew** and **Kyle** tape a crayon portrait of Vladislav to the mirror — satisfying Policy 44-B so the Count speeds away in his gothic hearse with a freshly laminated Real ID.

## Files

- `lib/originals/films/vampire-dmv-art.mjs` — reusable gothic-bureaucracy art helpers (24-HR DMV neon sign, sunrise countdown HUD, NOW SERVING board, vampire collar, title card, 1792 birth certificate insert, Castle Dread utility audit, Snellen eye chart, animated vampire bat, crayon portrait, calibration mirror, laminated Real ID card, gothic hearse, clay tablet, and credits card)
- `lib/originals/films/vampire-dmv.mjs` — 165 s `defineFilm` module with procedural music, SFX, and timed non-overlapping subtitles
- `tests/vampire-dmv.test.mjs` — offline test suite verifying metadata, duration, subtitle timing/non-overlap, browser-safe pure-time modules, deterministic rendering, and continuous audio

## Commands

```sh
# 1. Validate timing, text legibility, frame speed, and audio continuity
node scripts/produce-film.mjs --film vampire-dmv --check

# 2. Generate a visual contact sheet (writes to gitignored data/originals/)
node scripts/produce-film.mjs --film vampire-dmv --sheet

# 3. Run the offline test suite
node --test tests/vampire-dmv.test.mjs

# 4. Render 1920x1080 24 fps MP4 (gitignored output; requires FFmpeg)
node scripts/produce-film.mjs --film vampire-dmv --render
```
