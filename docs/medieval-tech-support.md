# Ye Olde Helpdesk (`medieval-tech-support`)

A 165-second historical fantasy workplace comedy for RizzTV Originals (`FICTION · SYNTHETIC`).

Set at the **Royal Castle Helpdesk** in 1348, overworked wizard-intern **Aldous** staffs a parchment ticket queue for clueless knights and nobles:
- **Ticket #001:** **Sir Reginald** believes his royal scroll is cursed by dark sorcery — until Aldous unties the obvious red silk ribbon around his turnip grocery list.
- **Ticket #002:** **Lady Isolde** breaks six wax seals on suspicious carrier-pigeon phishing scrolls (*"YOU HAVE WON 10,000 GOLD FLORINS FROM A FARAWAY DUKE"*), unleashing a pigeon popup storm until Aldous installs an iron window "fire-wall".
- **Ticket #003:** **King Roderick IV** locks himself out of the drawbridge password (`sword123` fails the new royal rune policy) while **Barnaby**, an extraordinarily polite spectacles-wearing dragon, waits in the moat with chamomile tea and Ticket `#004`.

All animation, artwork, procedural score, and SFX are pure functions of time with timed non-overlapping subtitles and no external media.

## Commands

From the repository root:

```sh
npm ci
node scripts/produce-film.mjs --film medieval-tech-support --check
node scripts/produce-film.mjs --film medieval-tech-support --sheet
node --test tests/medieval-tech-support.test.mjs
```

Contact sheets render into the gitignored `data/originals/` directory. For an MP4 export (do not commit renders):

```sh
node scripts/produce-film.mjs --film medieval-tech-support --render
```
