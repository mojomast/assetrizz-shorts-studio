# OPEN WIDE & EXPLAIN YOUR TAXES (`dentist-small-talk`)

A 165-second RizzTV Original medical-chair comedy (`FICTION · SYNTHETIC`).

## Synopsis

Enthusiastic dental hygienist **Dr. Nadine Crump** asks polite, trapped patient **Milo** increasingly deep financial, philosophical, and geopolitical questions ("How would you restructure the municipal bond market?" "Is free will merely a polite illusion?" "How do we stabilize global supply chains?") exclusively while her gloved hands, a bubbling suction hose, and three gleaming dental mirrors are inside his mouth.

With automated stenographer **CHOMP-7** and neighboring periodontist **Dr. Halvorsen** taking fervent notes, Nadine interprets every muffled vowel (`"AAAH-GUUH-MMMF!"`) as a generational TED Talk—complete with live whiteboard diagrams, a split-screen keynote fantasy, a 2.39 vertigo dolly-zoom climax, and a glowing 100/100 dental-chart score—until the tools finally come out and Milo explains his left foot merely fell asleep.

## Files

- `lib/originals/films/dentist-small-talk.mjs` — 165 s `defineFilm` module, timed non-overlapping subtitles, multi-act procedural score and SFX
- `lib/originals/films/dentist-small-talk-art.mjs` — reusable vector art (dental suite, hydraulic reclining chair, surgical lamp beam, mouth-tools overlay, whiteboard diagrams, glowing dental-chart scoreboard, rinse-cup station)
- `tests/dentist-small-talk.test.mjs` — offline unit tests for metadata, asset resolution, subtitle timing/non-overlap, browser-safe imports, deterministic rendering, and continuous audio

## Commands

Run from the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film dentist-small-talk --check
node scripts/produce-film.mjs --film dentist-small-talk --sheet
node scripts/produce-film.mjs --film dentist-small-talk --at 24,37.5,67,102,122,150,162 --tile 640 --name spot
node --test tests/dentist-small-talk.test.mjs
```

Preview contact sheets are written to the gitignored `data/originals/` directory. For a local MP4 render (requires FFmpeg):

```sh
node scripts/produce-film.mjs --film dentist-small-talk --render
```
