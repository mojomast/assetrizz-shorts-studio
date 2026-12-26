# Release the unpublished RizzTV titles, with voices

Handoff for an agent that has a GPU (Google Colab) and push access.
As of 2026-12-26, the live site lacks 79 film files and 5 series pilots on `main`, plus 36 new series pilots (PR #95).
This branch already contains those 36, so one checkout of it has everything.

## Voice model
- **Chatterbox-Turbo** (Resemble AI, `ResembleAI/chatterbox-turbo`, `chatterbox-tts==0.1.7`).
- **Kokoro** (`kokoro==0.9.4`) generates a synthetic reference clip per character for Chatterbox to copy.
  No real person's voice is used.
- Casting is in `voice.py`. For the 36 new pilots the women are listed in `female-voices.json` (matched to the
  on-screen model and the script) and each show is cast separately. Everything else is guessed from character
  names: review it before a full run.
- Recurring characters will not match already-published episodes. If the original reference clips are
  available, use those instead.

## Status
| Step | State |
| --- | --- |
| `lines.json`: 5,633 spoken lines | generated |
| `voice.py` / `rizztv-voices.ipynb` | **never run on a GPU** |
| `assemble-voices.mjs` | tested with placeholder tones only |
| `build-pages-films.mjs`, `add-series.mjs` | **not yet verified end to end or in a browser** |
| Die Hard 2-4 | not covered: chapter files were lost, only MP4s remain with the owner |

## Steps
1. **Voice (Colab, T4 GPU).** Open `rizztv-voices.ipynb` and Run all; or run
   `python voice.py lines.json <outDir>`. It is resumable. About twice the speech of the first handoff (roughly 5 hours).
   To check the voices first, run it on a copy of `lines.json` cut to one title.
2. **Get a Pages checkout.** `git fetch origin gh-pages && git worktree add -b release ../pages origin/gh-pages`
3. **Package films** (from the repo root, about 1 hour on 2 cores):
   `node scripts/release/build-pages-films.mjs ../pages`
4. **Package series pilots** (about 10 minutes on 2 cores for the 36 new ones):
   ```
   SERIES="night-rate good-bones hench maple-court high-water $(node -p "Object.keys(require('./scripts/release/female-voices.json')).join(' ')")"
   RIZZTV_MEDIA_DIR=/tmp/series-media node scripts/build-show-chapters.mjs $SERIES
   node scripts/release/add-series.mjs ../pages /tmp/series-media
   ```
   The build does not normalise loudness; the voice mix in step 5 does.
5. **Mix voices:** `node scripts/release/assemble-voices.mjs ../pages <outDir>/lines`
   Check the "missing" and "still too long" lists. `THREE SILENT REELS` has no spoken lines by design.
6. **Verify** in a browser (serve `../pages` locally): each new title loads, draws, plays audio,
   shows no console errors. Watch for missing rig art and `film rig errors` warnings.
7. **Publish** only when the owner says so: commit in `../pages` and push to `gh-pages`
   (it may have moved; rebase first).

`collect-lines.mjs` regenerates `lines.json` from whatever the live site is missing. Do not regenerate it
after publishing unvoiced titles, or they will be skipped. After editing lines or `voice.py`, run
`python3 scripts/release/make-notebook.py`.
