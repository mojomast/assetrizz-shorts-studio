# ORBITAL HOA: VIOLATION #402 (`hoa-space-station`)

- **Format:** RizzTV Original (`defineFilm`)
- **Genre:** Sci-fi bureaucracy sitcom
- **Duration:** 165 seconds
- **Editorial disclosure:** `FICTION · SYNTHETIC` (100% original fictional characters, station, and bylaws)

## Synopsis

Aboard *Suburbia Station Alpha* in low Earth orbit, overzealous homeowners-association inspector **Patricia Vance** floats from airlock to airlock with a clipboard and laser tape measure. She cites residents **Matthew** and **Kyle** for painting their solar wing unapproved *Tangerine Sunrise* instead of *Beige Vacuum #4*, boots their escape pod for parking 14.2 cm onto the communal moon-lawn, and chases their rogue zero-gravity lawn flamingo **Gerald** across Deck 4. When a forty-ton asteroid threatens the cul-de-sac, Patricia floats out in an EVA helmet and slaps **Form 12-B (DENIED)** directly onto its nose — forcing the asteroid to blink its reverse lights and politely detour around the station.

## Files

- `lib/originals/films/hoa-space-station-art.mjs` — reusable orbital station, clipboard, laser tape measure, citation slip, zero-G flamingo, escape pod, moon-lawn, solar array, asteroid, HUD, and Form 12-B art helpers
- `lib/originals/films/hoa-space-station.mjs` — 165 s `defineFilm` module with procedural music, SFX, and timed non-overlapping subtitles
- `tests/hoa-space-station.test.mjs` — offline test suite verifying duration, subtitle timing/non-overlap, deterministic rendering, continuous audio, and art helpers

## Commands

```sh
# 1. Validate timing, text legibility, frame speed, and audio continuity
node scripts/produce-film.mjs --film hoa-space-station --check

# 2. Generate a visual contact sheet (writes to gitignored data/originals/)
node scripts/produce-film.mjs --film hoa-space-station --sheet

# 3. Run the offline test suite
node --test tests/hoa-space-station.test.mjs

# 4. Render 1920x1080 24 fps MP4 (gitignored output; requires FFmpeg)
node scripts/produce-film.mjs --film hoa-space-station --render
```
