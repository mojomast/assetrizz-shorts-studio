# Repository map for content pull requests

Paths below exist on `main` unless a heading says otherwise. Rendered media belongs under `data/` or `cache/`, which git ignores.

## Formats and source files

| What | Path |
| --- | --- |
| Two-performer recipes (30 formats) | `lib/shows.mjs` |
| Starter pilots | `lib/pilots.mjs` |
| Recipe contract and Lantern Bay bible | `docs/writing.md` |
| Dizzy Clam staged programmes | `lib/dizzy.mjs`, `scripts/produce-dizzy.mjs`, `docs/dizzy.md` |
| Gilded Spoon flagships | `lib/flagships.mjs`, `lib/flagship-branches.mjs`, `lib/flagships-wave2.mjs`, `scripts/produce-flagships.mjs`, `docs/flagships.md` |
| Moose Crossing universe pack | `content/moose-crossing/`, `scripts/moose-crossing.mjs`, `docs/moose-crossing.md` |
| Moose Crossing commercials | `content/moose-crossing/commercials/` |
| Shorts Studio demos | `public/demos/coffee-heist.json`, `public/demos/last-lantern.json` |
| Shorts project schema | `lib/schema.mjs` |
| Network episode validator | `lib/network.mjs` (`episode()`) |
| Editorial labels | `lib/editorial.mjs`, `docs/editorial.md` |
| Broadcast graphics | `lib/graphics.mjs`, `docs/graphics.md`, `docs/cues.md` |
| Sound library and mixer | `lib/sound-library.mjs`, `lib/sound-cues.mjs`, `lib/sound-mix.mjs`, `docs/sound-design.md` |
| Offline MP4 / SRT / PNG | `scripts/render.mjs`, `docs/render.md` |
| Visual review | `scripts/review.mjs`, `docs/qa.md` |
| Rig snapshot | `scripts/snapshot-rigs.mjs`, `docs/rigs.md`, `docs/real-rigs.md` |

## Commands that work on this checkout

```sh
npm ci
npm test
npm start
node scripts/review.mjs --out cache/review --strict
node scripts/moose-crossing.mjs --check
node scripts/produce-flagships.mjs --out data/flagships
node scripts/produce-dizzy.mjs
npm run render -- input.json data/preview/episode.mp4
```

Flagship and Dizzy producers need the rig snapshot (`ASSETRIZZ_ROOT=data/real-rigs`) before `--render`. Browser editing works without FFmpeg; MP4 export does not.

## Where new work usually goes

```
content/<slug>/
  README.md
  manifest.json          # optional pack manifest
  world/                 # bible, characters, locations
  shows/                 # episode recipes
  commercials/           # optional fake ads
  tools/compiler.mjs     # optional, if you follow Moose Crossing
scripts/produce-flagships.mjs
tests/<slug>.test.mjs
docs/<slug>.md
```

A smaller change can be a single recipe in `lib/shows.mjs` or a single demo in `public/demos/`, plus a test.

## Gitignored outputs

`.gitignore` ignores `data/`, `cache/`, `.env`, and rendered `*.mp4`, `*.wav`, `*.mkv`, `*.webm`. Contact sheets used only for local review stay in those directories. Do not force-add them.
