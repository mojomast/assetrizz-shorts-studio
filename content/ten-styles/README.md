# Ten styles

Ten RizzTV Originals, each 90 seconds: three 30-second pieces that share one technique.
All stories, characters and figures are invented; the "statistics" in MADE-UP NUMBERS are jokes.

| Film id | Technique | Pieces |
| --- | --- | --- |
| `set-paper-wild` | Cut paper | Nature documentary about objects |
| `set-patent-pending` | Blueprint line drawing | Inventions |
| `set-side-quests` | 16-bit pixel RPG | Errands as quests |
| `set-silent-reels` | Silent film with intertitles | Slapstick |
| `set-lantern-tales` | Shadow puppets | How things came to be |
| `set-punctuation` | Kinetic typography | Punctuation marks' private lives |
| `set-made-up-numbers` | Motion infographics | Invented data |
| `set-ink-hours` | Ink wash | Quiet, gentle scenes |
| `set-night-signal` | Neon wireframe and 3D projection | Late-night transmissions |
| `set-dough-club` | Claymation on twos | Kitchen-table food |

The shared three-piece wrapper is `lib/originals/anthology.mjs`.

```sh
node scripts/produce-film.mjs --film set-ink-hours --check
node scripts/produce-film.mjs --film set-ink-hours --sheet --count 24 --tile 320
node scripts/produce-film.mjs --film set-ink-hours --render
```

Output goes to `data/originals/` (not committed). The RizzTV theater does not yet play Originals films.
