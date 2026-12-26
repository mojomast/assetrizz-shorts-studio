# THE TECH GUY: HAPPY ANNIVERSARY

A 10-minute (600 s) four-part RizzTV Original comedy episode starring **Leo Lafenetre**, host of the live computer call-in show *The Tech Guy*.

- **Editorial mode:** `fiction` (original fictional characters and broadcast)
- **Format:** Four 150-second `defineFilm` modules (`lib/originals/films/happy-anniversary-p1.mjs` .. `p4.mjs`) sharing `lib/originals/films/happy-anniversary-art.mjs`
- **Audio:** Original procedural sequencer score + sound effects + timed subtitles (ready for external voice-over synthesis)

## Parts

1. `happy-anniversary-p1` (0:00–2:30): Cold open at the empty driveway, broadcast title sequence, Producer Bex's anniversary studio banner, Caller #1 Ethel (Caps Lock), Caller #2 Arthur (unplugged "wireless" laptop).
2. `happy-anniversary-p2` (2:30–5:00): Segment 2 bumper, Caller #3 Gord ("Where is the Any key?"), mid-show divorce texts from Brenda, Caller #4 Mrs. Petrakis (upside-down mouse).
3. `happy-anniversary-p3` (5:00–7:30): Roses delivery, Caller #5 Kevin (scrolled-down document / Ctrl+Z), studio confetti mishap & broken `#1 HUBBY` mug, Caller #6 Barb (printed YouTube video).
4. `happy-anniversary-p4` (7:30–10:00): Maximum pressure, Caller #7 Dave (anniversary cake + sunglasses + monitor turned off), Caller #8 Mr. Vellum, Esq. (divorce lawyer PDF attachment climax), studio move-out finale, credits & post-credits tag.

## Check, Preview, and Render Commands

```sh
# Validate each part
for p in 1 2 3 4; do
  node scripts/produce-film.mjs --film "happy-anniversary-p$p" --check
done

# Generate contact sheets (writes to gitignored data/originals/)
for p in 1 2 3 4; do
  node scripts/produce-film.mjs --film "happy-anniversary-p$p" --sheet --from 0 --to 150 --count 30 --tile 400
done

# Optional MP4 render (writes to gitignored data/originals/)
node scripts/produce-film.mjs --film happy-anniversary-p1 --render

# Run the episode test suite
node --test tests/happy-anniversary.test.mjs
```
