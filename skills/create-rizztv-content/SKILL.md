---
name: create-rizztv-content
description: Create original RizzTV shows, shorts, episodic series, features, and commercials for AssetRizz Shorts Studio and open a clean content pull request. Use when adding or revising scripts, recipes, universe packs, staged episodes, captions, casting, graphics, or sound, or when a contributor (human or coding agent) asks how to ship new content into this repository.
license: MIT
compatibility: Requires Node.js 20+ (22.13+ recommended), npm, and a checkout of assetrizz-shorts-studio. FFmpeg and ffprobe are required for MP4 export. Optional AssetRizz rig snapshot for real character artwork.
metadata:
  author: mojomast
  version: "1.0"
---

# Create RizzTV shows, shorts, and commercials

Follow this skill to author original content that other people can review, render, and merge. Commit scripts, manifests, source modules, tests, and lightweight assets. Keep bulky renders and secrets out of git.

Read the helper files in this folder when you need a map, a schema, or a template:

- [Repository map and commands](references/repo-map.md)
- [Episode, short, pack, and quality contracts](references/contracts.md)
- [Story bible template](templates/story-bible.md)
- [Two-performer recipe template](templates/recipe.json)
- [Shorts Studio project template](templates/short-project.json)
- [Content pull request checklist](templates/pr-checklist.md)

Work from the repository root. Use Node 20 or newer. Install with `npm ci`.

## When to use this skill

Use it when the task is to add or revise RizzTV or Shorts Studio **content**: a standalone short, a two-performer recipe, a staged feature, an episodic series, a universe pack, or a commercial. Use it for the matching tests, docs, and pull request.

Studio engine work (renderer, network, UI) is a different change. Keep content pull requests focused on the new programme and the smallest wiring it needs.

## Choose a format

Pick one format first. The format decides the schema, the files, and the preview commands.

| Format | Typical length | Authoring shape on this checkout | Start from |
| --- | --- | --- | --- |
| Standalone short | 15 s–3 min | Shorts Studio project, schema `assetrizz-short/1` | `public/demos/coffee-heist.json`, `public/demos/last-lantern.json`, `lib/schema.mjs` |
| Two-performer show | about 1–2 min | Recipe `{id, title, kind, guidance, beats, cast, lines}` | `lib/shows.mjs`, `lib/pilots.mjs`, `docs/writing.md` |
| Staged feature | about 1–7 min | Network episode with `stage`, `cues`, optional `soundCues` | `lib/flagships.mjs`, `lib/dizzy.mjs`, `docs/flagships.md`, `docs/dizzy.md` |
| Episodic series | several episodes in one world | Content pack or a set of staged modules that share a bible and cast | `content/moose-crossing/`, `docs/moose-crossing.md` |
| Commercial | 15 s, 30 s, or 60 s | Fiction spot as a staged episode or pack recipe | `content/moose-crossing/commercials/`, flagship `spot` scene in `docs/flagships.md` |

`kind` for network episodes is one of `news`, `talk`, `comedy`, `game`, `documentary`.

If this checkout also contains a dedicated series kit or commercial kit, prefer that kit for new work of the same kind. See [Upcoming series and commercial kits](#upcoming-series-and-commercial-kits). Confirm the files exist before you run those commands.

## Where files belong

Put new original work in a new folder or module. Leave unrelated shows alone.

**Standalone short.** Add a project JSON next to the built-in demos only when the short is meant to ship as a Studio demo (`public/demos/<slug>.json`). Otherwise keep the project under `content/<slug>/` with a short README that says how to open it.

**Two-performer recipe.** Add a complete recipe object. Seeded network recipes live in `lib/shows.mjs`; starter pilots live in `lib/pilots.mjs`. A new pack can keep recipes as JSON under `content/<slug>/shows/` and compile them, following `content/moose-crossing/`.

**Staged feature or series.** Either:

1. Add a content pack at `content/<slug>/` with `README.md`, a bible, world files, show recipes, and a check/compile command, modelled on `content/moose-crossing/`; or
2. Add a source module under `lib/` plus a producer script under `scripts/`, modelled on `lib/flagships.mjs` and `scripts/produce-flagships.mjs`.

**Commercial.** On this checkout, commercials are fiction episodes: pack recipes such as `content/moose-crossing/commercials/quills-hardware.json`, or an in-episode spot. Give the product, business, and claims invented names.

**Always add:**

- A reusable source handoff for new artwork, motions, timing and effects. Export original helpers, register reusable IDs in `lib/assets/episode-packs.mjs`, and add known synthetic voice preset names to `lib/assets/voice-cards.json`. Refresh the episode index after release.
- A test under `tests/` that validates the new content offline
- A short doc or pack README with the exact check, preview, and render commands
- Disclosure metadata (`editorial.mode`)

**Never add to git:** rendered `.mp4` / `.wav` / `.mkv`, `data/`, `cache/`, `.env`, API keys, or the upstream AssetRizz artwork tree. Those paths are gitignored. Write renders under `data/` or `cache/`.

See [references/repo-map.md](references/repo-map.md) for the full layout.

## Write the story

Before drawing, search `npm run assets -- <words>` or `npm run assets -- --episode <slug>`. See `docs/EPISODE-ASSETS.md` for the source and artwork of individual chapters and alternate routes. The handoff, extraction and asset-pack conventions are in `lib/assets/README.md`.

1. Copy [templates/story-bible.md](templates/story-bible.md). Fill logline, tone, world, cast, locations, episode list, and continuity rules before writing dialogue.
2. Keep every person, place, product, station, and news event original fiction unless the programme is a reviewed factual piece. Sample news on this network is fiction.
3. Write captions that can be read while the picture plays. Two-performer recipes keep each `lines[i].text` to 1–90 characters, one line, spoken words only. Staged and pack dialogue used in Dizzy Clam and flagship checks budgets about **15 characters per second**. Network validation allows up to 240 characters and 1–30 seconds per line; stay well under the caption ceiling.
4. Give each line enough time. Recipe lines in `lib/shows.mjs` use 3–8 seconds. Silent visual beats use `silent: true` and empty or unused caption text.
5. One idea per line. Set-ups need a beat after them. Pay off what you plant. Prefer specific understatement to shouting.
6. Captions are generated from the line clock by `subtitles()` in `server/render.mjs`. Do not hand-author a separate SRT that can drift. Target **0.0 s subtitle drift**: cue start and end must match the cumulative `duration` values.
7. Keep spoken lines sequential on the default clock. Target **0 overlapping speech lines**. `parallel` overlaps exist for staged episodes; use them only when two captions are meant to share time, and check the result in preview.
8. For a series, write the bible once, then one episode file or recipe per episode. Reuse character ids and names exactly so the universe roster does not split.

Pacing checks already in the repo:

- `node scripts/review.mjs --input <episode-or-network.json> --out cache/review --strict` flags pace, repeats, blank frames, and caption overflow. See `docs/qa.md`.
- Dizzy and flagship tests treat 15 characters/second as the reading-speed bar.

## Disclosure labels

Every synthetic programme needs an editorial mode. `lib/editorial.mjs` draws the masthead label:

| `editorial.mode` | On-screen label | When to use |
| --- | --- | --- |
| omitted or `fiction` | `FICTION · SYNTHETIC` | Default for stories, fake news, fake documentaries, fake ads |
| `satire` | `SATIRE · SYNTHETIC` | Satire of institutions or industries |
| `factual` | `FACTUAL · SYNTHETIC` | Real-world news or documentary only after every line has a public source and `reviewed: true` |

Fiction is the default. Keep Lantern Bay and Moose Crossing news fictional. Factual mode without line-by-line review cannot enter an enabled station playlist. Details: `docs/editorial.md`.

Commercials must read as fake ads for invented products. Put that in the copy, the bumper, or the credits (`Fiction`).

## Cast, sets, props, and graphics

**Rigs.** Built-in presenters work with no extra download. For AssetRizz artwork:

```sh
mkdir -p data/tmp
export TMPDIR="$PWD/data/tmp" ASSETRIZZ_ROOT="$PWD/data/real-rigs"
node scripts/snapshot-rigs.mjs
```

Point `ASSETRIZZ_ROOT` at a directory with `data/catalog.json` and `assets/`. Episodes store rig ids, not images. A missing head, body, or selected wardrobe image blocks headless export. See `docs/rigs.md` and `docs/real-rigs.md`.

**Stage.** Coordinates are 1280 × 720; y grows downward. Place feet, set `z` so nearer objects draw in front, and keep faces out of the caption band. Blocking guide: `docs/blocking.md`. Desk backdrops: `docs/sets.md` and `lib/sets.mjs`.

**Props and backgrounds.** Reuse published library items when you can (`docs/library-ui.md`). New vector props belong in the episode or pack, with stable ids. After casting, list every rig id, clothing id, accessory id, prop id, and backdrop id and confirm each one resolves. A built-in presenter appearing in place of a rig means the id or library path is wrong.

**Graphics.** Timed overlays live in `episode.cues`. Types, lanes, and copy limits are in `docs/graphics.md` and `docs/cues.md`. Preview them at `/graphics.html` after `npm start`. Graphics must leave the caption area clear. Side panels and corner cards can cover an actor, so check the shot.

**Check missing assets** before you open the pull request: run the pack `--check` command if you have one, `prepareRenderCast` via a producer or review script, and a storyboard or contact sheet. Fix every missing path.

## Audio, captions, and quality bars

Voice synthesis stays **off** (`voiceEnabled: false`). Dialogue is carried by captions and performance. Optional line WAVs are documented in `docs/audio.md` and `docs/render.md`; do not commit those WAV files.

Non-speech sound uses the procedural library in `lib/sound-library.mjs` and `episode.soundCues`. List recipes with:

```sh
node --input-type=module -e "import {catalog} from './lib/sound-library.mjs'; for (const r of catalog()) console.log(r.id, r.category, r.loop ? 'loop' : '')"
```

Mixer defaults in `lib/sound-mix.mjs` and `docs/sound-design.md`:

- Integrated loudness target **−16.0 LUFS** (`targetLufs: -16`)
- Peak ceiling **−1 dBTP**
- **0 clipped samples** (`inspectWav` / `verifyExportAudio` in `lib/audio.mjs`)
- Music and ambience duck under speech beats
- Leave a bed under the programme; do not let one loud hit flatten the mix

After a local render, read the manifest `loudness` / `sound` fields (`docs/sound-integration.md`) and, when FFmpeg is available:

```sh
ffmpeg -i data/<out>/episode.mp4 -af ebur128=peak=true -f null -
```

Quality bar for a scored export: about **−16.0 LUFS**, **0 clipped samples**, **0 overlapping speech lines**, **0.0 s subtitle drift**. Silent captioned exports are valid; say so in the pull request.

## Preview and visual check

1. Validate the document (`episode()` from `lib/network.mjs`, or `validateProject()` from `lib/schema.mjs`).
2. Run the pack or producer check for your format (see [references/repo-map.md](references/repo-map.md)).
3. Write a storyboard or contact sheet into `data/` or `cache/`. Open the image and look at every panel: covered faces, floating props, wrong eyelines, empty hands, unreadable type, missing disclosure.
4. Spot-check exact seconds around cuts, entrances, and punchlines.
5. Play the episode in the browser (`npm start`, then Producer, Stage, or Watch) when the change is meant to air on a station.
6. Render an MP4 only into a gitignored directory when you need motion or loudness proof:

```sh
npm run render -- input.json data/preview/episode.mp4 data/preview/episode.srt data/preview/storyboard.png
```

`input.json` is `{ "episode": ..., "station": ... }` as in `docs/render.md`.

Two look-and-fix passes are normal. Fix framing and reading-speed problems before you render a full-length file.

## Git hygiene

- Branch from current `main`.
- Commit source: `.mjs`, `.json`, `.md`, tests, and small original artwork you have the right to ship.
- Do not commit `data/`, `cache/`, `.env`, credentials, `node_modules/`, or rendered `.mp4` / `.wav` / `.mkv`.
- Do not commit the downloaded AssetRizz snapshot under `data/real-rigs/`.
- Keep the diff reviewable: one show, series, or pack per pull request when you can.
- Do not rewrite unrelated recipes, flagships, or Moose Crossing files.

## Tests and pull request

From the repository root:

```sh
npm test
```

Add or extend a test that loads your content, runs the network or project validator, and checks ids, durations, disclosure, and any content-specific rule (reading speed, required scenes, fake-ad labelling). Follow `tests/flagships.test.mjs`, `tests/dizzy.test.mjs`, and `tests/moose-crossing.test.mjs`.

Then open a pull request against `main` that includes:

- What you added (format, titles, duration, fiction/satire)
- Exact commands to check, preview, and render
- Confirmation that `npm test` passed
- Confirmation that renders and secrets are not in the diff
- The checklist in [templates/pr-checklist.md](templates/pr-checklist.md)

Human contributors can start from [CONTRIBUTING.md](../../CONTRIBUTING.md). Agents should follow this skill end to end and leave the pull request unmerged unless a maintainer asks for a merge.

## Upcoming series and commercial kits

This skill is written against the content paths that exist on `main`. Two later kits may appear on other branches or after those branches merge. Use them only when the files are present in **your** checkout.

**Series kit.** If `lib/shows/GUIDE.md` and `scripts/produce-show.mjs` exist, read that guide before writing a multi-episode captioned series. Typical layout is one folder per series with a bible, a world module, and one module per episode. Check with `node scripts/produce-show.mjs --show <slug> --episode <N> --check`, then write contact sheets under `data/`. Keep the `FICTION · SYNTHETIC` or `SATIRE · SYNTHETIC` label on screen.

**Commercial kit.** If `lib/commercials/GUIDE.md` and `scripts/produce-ad.mjs` exist, read that guide before writing a motion-graphics spot. Typical layout is one module per ad. Check with `node scripts/produce-ad.mjs --ad <id> --check`, then a contact sheet under `data/commercials/`. Fake ads keep a full-length fake-ad label and invented products.

Until those files exist, author series and commercials with the pack, recipe, staged-episode, and in-episode spot paths above. Do not import or document missing kit files as if they were already on `main`.
