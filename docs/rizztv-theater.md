# RizzTV Netflix-style theater

The Netflix-style RizzTV browse home and theater player live in this repository as first-class source. GitHub Pages can be built from `main`; the published `gh-pages` branch is an output, not the source of truth.

## What you get

- Browse home with hero billboard, category rows, title cards, search, Holiday / Movies / Series filters and Surprise Me
- Full-bleed dark player with auto-hiding gradient controls, Netflix-red scrubber and amber ad-break markers
- ±10s seek, subtitles, fullscreen, keyboard and touch controls
- Episodes / Chapters / Commercials slide-over drawer
- Random mid-roll commercials with Skip Ad and a persistent Ads On/Off toggle
- Direct ad preview with `?ad=<id>` or `?ad=random`
- The commercials reel title, which plays all 26 spots back-to-back with no mid-roll breaks

The live picture is drawn by the same Canvas2D `tv-stage` engine the studio uses. Chapter JSON, covers and the commercials kit are in git. Voiced audio, cast sheets and the large AssetRizz artwork bundle stay optional so `main` does not carry hundreds of megabytes of rendered media.

## Run locally

```sh
npm ci
npm start
```

Open [http://127.0.0.1:8795/rizztv.html](http://127.0.0.1:8795/rizztv.html). The studio home, Watch live TV and the operator tools stay on their existing routes.

The browse UI and chapter data work from a clean checkout. Voiced playback needs the optional media bundle:

```sh
npm run fetch:rizztv-media
```

That command copies audio, cast sheets and published artwork from `origin/gh-pages` into `data/rizztv-media/` (gitignored). You can also set `RIZZTV_MEDIA_DIR` to another folder with the same layout:

```
movies/<title>/audio/*.m4a
ads/<id>/ad.m4a
assets/<title>-cast-sheet.png
assets/rizz/...
assets/assetrizz/...
```

If AssetRizz artwork is already available through `ASSETRIZZ_ROOT`, the studio server can serve those files through `/api/assetrizz/file/...`. The theater falls back to published `assets/assetrizz/` files when that API is absent, which is how the static Pages build works.

## Build GitHub Pages from main

```sh
npm run fetch:rizztv-media   # optional locally; required for a fully playable public site
npm run build:rizztv-pages
```

The static site is written to `dist/rizztv-pages/`:

- `index.html` is the Netflix-style theater
- `rizztv/` holds the browse/player UI, fonts and commercials browser entry
- `engine/public/core/` and `engine/lib/` are copied from this repository’s current engine, nested so `../../lib` imports stay inside a project Pages URL
- `movies/` and `ads/` are assembled from `content/rizztv` plus any local media bundle

Publish that directory to GitHub Pages. Do not edit the theater only on `gh-pages`.

## Pilots made with the show kit

NIGHT RATE, GOOD BONES, HENCH, MAPLE COURT and HIGH WATER live in `lib/shows/<slug>/` (script, sets and a series bible). After editing one, rebuild its theater files:

```sh
node scripts/produce-show.mjs --show <slug> --episode 1 --check
node scripts/produce-show.mjs --show <slug> --episode 1 --render   # optional MP4 under data/shows/
node scripts/build-show-chapters.mjs night-rate good-bones hench maple-court high-water
```

The last command writes chapter JSON, covers and the manifest entry into `content/rizztv/`, and the episode audio (music and effects, no voices) and character art into the gitignored `data/rizztv-media/`. Run it after `npm run fetch:rizztv-media` and before `npm run build:rizztv-pages`, or these pilots will have no sound or character art on the built site.

## Catalog and commercials

| Path | Role |
| --- | --- |
| `content/rizztv/movies/manifest.json` | Title catalog, rows metadata, chapter lists |
| `content/rizztv/movies/<id>/chapters/*.json` | Playable episode/chapter data |
| `content/rizztv/movies/<id>/cover.webp` | Title cards |
| `content/rizztv/ads/manifest.json` | Mid-roll commercial deck and caption timings |
| `lib/commercials/` | Motion-graphics kit and the 26 ads |
| `lib/rizztv-catalog.mjs` | Manifest builder and media resolver |
| `public/rizztv.html` | Theater document |
| `public/rizztv/` | Browse/player UI |

`GET /movies/manifest.json` and `GET /api/rizztv/catalog` report whether optional audio and artwork are present.

## Tests

```sh
npm test
```

`tests/rizztv-theater.test.mjs` covers catalog wiring, browse filters, hash routes, the ad deck, mid-roll rules, the commercials reel exception and the AD-pill layout fix. `tests/commercials.test.mjs` draws every commercial.

For a browser pass against a running server:

```sh
BASE=http://127.0.0.1:8795 node scripts/accept-rizztv-theater.mjs
```
