# SHUSH & LIFT (`gym-bro-librarian`)

- **Format:** RizzTV Original (`defineFilm`)
- **Genre:** Whisper-volume fitness comedy
- **Duration:** 165 seconds
- **Editorial disclosure:** `FICTION · SYNTHETIC` (100% original fictional characters, library, and routines)

## Synopsis

When Oakhollow Public Library accidentally hires championship personal trainer **Coach Brick** as head librarian after misreading his degree, he enforces strict 35-decibel silence while aggressively spotting patrons on heavy encyclopedias, yelling motivational mantras in a terrified whisper (*"FEEL THAT DEWEY DECIMAL BURN!"*), timing tiptoe book-return sprints on a stopwatch, and spotting 80-year-old patron **Ethel** deadlifting the complete 32-volume *Unabridged Encyclopaedia* (48 kg) at **34.9 dB** without breaking library silence.

## Files

- `lib/originals/films/gym-bro-librarian-art.mjs` — reusable decibel HUD, mahogany-and-tape shush sign, silent chalk cloud, leather-bound encyclopedia stacks, 32-volume flexing encyclopedia barbell, digital stopwatch overlay, trembling whisper bubble, Dewey Decimal squat rack, PR library card badge, and hiring resume insert
- `lib/originals/films/gym-bro-librarian.mjs` — 165 s `defineFilm` module with procedural music, SFX, and timed non-overlapping subtitles
- `tests/gym-bro-librarian.test.mjs` — offline test suite verifying duration, subtitle timing/non-overlap, deterministic rendering, continuous audio, and art helpers

## Commands

```sh
# 1. Validate timing, text legibility, frame speed, and audio continuity
node scripts/produce-film.mjs --film gym-bro-librarian --check

# 2. Generate a visual contact sheet (writes to gitignored data/originals/)
node scripts/produce-film.mjs --film gym-bro-librarian --sheet

# 3. Run the offline test suite
node --test tests/gym-bro-librarian.test.mjs

# 4. Render 1920x1080 24 fps MP4 (gitignored output; requires FFmpeg)
node scripts/produce-film.mjs --film gym-bro-librarian --render
```
