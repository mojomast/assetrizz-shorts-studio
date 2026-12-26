# APPRAISAL NIGHTMARE (`antique-roadshow-scam`)

- **Format:** RizzTV Original (`defineFilm`)
- **Duration:** 165 seconds (2:45)
- **Genre / Editorial Mode:** Live daytime TV antiques-appraisal satire (`SATIRE · SYNTHETIC`, original fiction)
- **Tagline:** *Treasures in Your Attic. Live. Regrettably.*

## Premise

On the live daytime broadcast of *Treasures in Your Attic* from Millbrook Hall, pretentious chief appraiser **Barnaby Finch** expects 14th-century Ming porcelain and heirloom royal blades. Instead, earnest local townsfolk queue up with four escalating disasters:

1. **Mabel Pottle** — a stained 1994 *BurpSeal* plastic food tub ("definitely Ming Dynasty").
2. **Greg Bunting** — a slightly chewed rubber chicken signed in marker by "Dave" from the bowling alley (authenticated by Greg's terrier Biscuit).
3. **Nora Kettle** — an unplugged chrome toaster that still pops up scorched, disapproving portraits of Barnaby's former museum curator **Reginald Crump**.
4. **Arthur Crumble** — a "priceless chondrite meteorite" valued live at $1,200,000 before cross-section inspection reveals fossilized garden peas from a 2014 Thanksgiving meatloaf.

When Barnaby snaps on live television, Floor Director **Wen** reveals ratings have tripled — renewing the show for next week's *haunted lawn chairs*.

## Files

- `lib/originals/films/antique-roadshow-scam.mjs` — 165 s film module (22 shots, 39 non-overlapping timed subtitle lines, continuous procedural music and SFX score).
- `lib/originals/films/antique-roadshow-scam-art.mjs` — Reusable broadcast bug, mahogany appraisal desk, valuation banners, cue cards, magnifying loupe, Ming daydream, and four custom artifact props.
- `tests/antique-roadshow-scam.test.mjs` — Offline validation test covering metadata, cast, subtitle timing/non-overlap, deterministic rendering, and continuous audio through `165.0s`.

## Commands

Validate timing, text safe areas, frame speed, and audio continuity:

```sh
node scripts/produce-film.mjs --film antique-roadshow-scam --check
```

Generate a 30-panel contact sheet under `data/originals/` (gitignored):

```sh
node scripts/produce-film.mjs --film antique-roadshow-scam --sheet
```

Run the offline unit test:

```sh
node --test tests/antique-roadshow-scam.test.mjs
```

Render full 1920x1080 MP4 locally (requires FFmpeg; output stays in gitignored `data/originals/`):

```sh
node scripts/produce-film.mjs --film antique-roadshow-scam --render
```
