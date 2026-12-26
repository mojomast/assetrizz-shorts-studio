# THE 2 A.M. DRIVE-THRU OF DOOM (`midnight-drive-thru`)

- **Format:** RizzTV Original (`defineFilm`)
- **Runtime:** 165 seconds (2 min 45 s)
- **Genre:** Late-night fast-food cosmic comedy
- **Disclosure:** `FICTION · SYNTHETIC` (all characters, businesses, and products are original fiction)

## Premise

At 2:03 a.m. at *Burger Barn #419*, exhausted night-shift cashier **Toby** just wants seven quiet minutes to mop the floor and go home. Instead, an escalating cosmic queue pulls up to the crackly speaker box:

1. **Barnaby**, a sleep-deprived archmage ordering one Combo #4 with extra prophecy on the side.
2. **Mr. Trashford**, a remarkably polite raccoon in a trench coat paying in twelve shiny bottle caps.
3. **Devon (1998)**, a time traveler insisting the discontinued limited-edition BarnRib is still on the menu.
4. **Pres. Aldridge**, a formal Oakridge HOA president wielding a lumen meter and laminated bylaws against the 400-lumen menu board.

Meanwhile, a stray arcane spark awakens the **SWIRL-9000** soft-serve machine, which declares itself Regional Manager, refuses to serve dairy to anyone, dims the menu board to "tasteful dusk," and ascends into the night sky.

## Source Files

- `lib/originals/films/midnight-drive-thru-art.mjs` — reusable Burger Barn #419 exterior, drive-thru window, backlit menu board, speaker post, SWIRL-9000 machine, Mr. Trashford, bottle cap stacks, POS screen, 1998 BarnRib coupon, lumen meter, and LED clock HUD
- `lib/originals/films/midnight-drive-thru.mjs` — 165-second `defineFilm` module with procedural music, SFX, and timed non-overlapping subtitles
- `tests/midnight-drive-thru.test.mjs` — offline validation for duration, subtitle timing/non-overlap, deterministic rendering, and continuous unclipped audio

## Commands

Validate timing, text readability, and audio levels:

```sh
node scripts/produce-film.mjs --film midnight-drive-thru --check
```

Generate a 30-frame contact sheet under `data/originals/`:

```sh
node scripts/produce-film.mjs --film midnight-drive-thru --sheet
```

Spot-check individual timestamps:

```sh
node scripts/produce-film.mjs --film midnight-drive-thru --at 24.75,85.25,129.25 --tile 640
```

Render full 1920×1080 24 fps MP4 (gitignored under `data/originals/`):

```sh
node scripts/produce-film.mjs --film midnight-drive-thru --render
```

Run the offline unit test:

```sh
node --test tests/midnight-drive-thru.test.mjs
```
