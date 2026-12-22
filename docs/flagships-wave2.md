# Lantern Bay flagships — Wave 2 re-render, verification and before/after quality

**Branch:** `studio/flagships-wave2` (base `49ede05`).
**Implementation commit:** `819ee14` (opt-in Wave 2 profile, QA tooling, tests).
**Evidence/doc commit:** `a250a0d` (this document, `docs/evidence/flagships-wave2/` contact sheets and `metrics.json`, `docs/flagships.md` pointer; final tiny doc-SHA follow-up).
**Date:** 2026-12-22. **No paid provider calls; voice disabled; all exports silent.**

This work re-rendered and independently verified all nine Lantern Bay flagship episodes (Productions A–E, including
the interactive open/Nana branches, Gideon ending and Nana stinger) with the integrated Wave 2 animation layer,
camera director, art-direction profiles and Forge/vector support, and measured the same 4 fps static-hold analysis
used by the independent QA baseline (`cache/qa-wave2/static-holds.json`, `docs/qa-wave2-review.md`).

## Summary

- **9/9 episodes rendered** at 12 fps, 1280×720 H.264, real rigs, via the real renderer/FFmpeg (`server/render.mjs`),
  and **9/9 independently verified** by `scripts/verify-flagships.mjs` (ffprobe streams/duration/frame count, SHA-256,
  three decoded non-blank frames per episode, SRT cue per spoken line, storyboard PNG).
- **Static holds eliminated** in the new MP4s (before → after, same analysis):
  overall static share **19.1% → 0.0%**, runs ≥ 1.5 s **84 → 0**, longest run **4.25 s → none**.
  Every flagship now measures 0 static samples; mean frame difference rose everywhere (e.g. A 7.12 → 10.84,
  B 4.22 → 6.99, C 5.13 → 8.57, D 4.00 → 6.10, E 5.05 → 7.67, E-open 4.62 → 7.30).
- **Ablation (honest attribution):** the animation layer alone already removes most static samples. Re-rendering B and D
  with the legacy profile on the current code gives B 13.0% static / 8 runs ≥ 1.5 s (from 41.0% / 22) and
  D 7.8% / 2 runs (from 35.5% / 17). The Wave 2 profile (per-line direction + gentle camera push + director framing)
  removes the remainder to 0% / 0 on both.
- **Visual quality improved** in inspected decoded frames: four distinct broadcast looks with contrast-checked cue
  styling, director-selected speaker singles/mediums and B-roll prop inserts in B/D, a Forge vector anniversary cake in E,
  character listening/emotion baselines, and gentle push-ins instead of frozen locked shots.
- **Backwards compatible:** the Wave 2 profile is opt-in (`flagships(ids, {profile:'wave2'})`, `flagshipsWave2(ids)`,
  `produce-flagships.mjs --profile wave2`). Legacy `flagships(ids)` output, IDs, dialogue, durations, cast, wardrobe,
  pins, cues and tests are unchanged. Full `npm test` passes **302/302** (including the 12 existing flagship tests and
  8 new Wave 2 tests); `scripts/verify-flagships.mjs data/flagships-wave2` passes all 9.

## What the Wave 2 profile does

New module `lib/flagships-wave2.mjs` (pure, deterministic; re-exported from `lib/flagships.mjs`):

| Production | Look (`artDirection`) | Camera format | Director-planned / authored-override lines | Notes |
| --- | --- | --- | ---: | --- |
| A `flagships-dishwasher-incident` | `illustrated-sitcom` | `sitcom` | 29 / 79 of 108 | warm storybook grade, serif titles, navy ribbon captions |
| B `flagships-behind-kitchen-door` | `documentary` | `documentary` | 36 / 10 of 46 | muted available-light grade, grain, paper cards, 7 B-roll inserts |
| C `flagships-after-hours` | `stylized-sitcom` | `late-night` | 10 / 37 of 47 | bold magenta/teal talk-show look, slab captions |
| D `flagships-signal-news` | `minimal-vector` | `news` | 30 / 2 of 32 | clean flat news look, white cards, locked singles + 2 milk inserts |
| E `flagships-interactive` | `illustrated-sitcom` | `sitcom` | 10 / 37 of 47 | Forge vector `wedding-cake` prop, label `1 YEAR`, 4 vector cake props |
| E `…-open` | `illustrated-sitcom` | `sitcom` | 11 / 35 of 46 | 4 vector cake props |
| E `…-nana` | `illustrated-sitcom` | `sitcom` | 9 / 38 of 47 | 4 vector cake props |
| E `…-ending-gideon` | `illustrated-sitcom` | `sitcom` | 4 / 11 of 15 | 2 vector cake props |
| E `…-stinger-nana` | `illustrated-sitcom` | `sitcom` | 0 / 4 of 4 | 1 vector cake prop |

1. **Art-direction profiles:** each episode carries its `artDirection` (validated by `episode()`); the station document
   (`flagshipStation`) is unchanged and still has no look. `drawFrame`/`drawCues` consume the look for grading,
   environment overlay, masthead, caption plate and cue styling. `auditGraphics` on every Wave 2 episode passes all
   text/background contrast pairs (≥ 4.5:1) and puts every cue lane inside the graphics safe area.
2. **Camera director coverage (`lib/camera-director.mjs`):** the production format is planned with `directEpisode()`.
   The director's pick is kept where it improves the show: speaker-visible singles/mediums/two-shots/OTS on spoken
   lines, prop B-roll inserts (B: 7, D: 2), and establishing/wide masters on lines the legacy show already framed wide.
   Iterative authored-framing overrides are applied where the planner's reaction-biased grammar would hurt this silent,
   caption-led product: cuts to a listener while the speaker talks (e.g. 40 lines in A), a master/group shot replacing an
   authored single, a clipped target/caption-zone diagnostic, and silent staged beats or prop inserts with authored
   framing (handshake/hug, carton catch, suds tableau, `MARGUERITE`/`NO SOAP` label beats). Overrides are ordinary
   `directEpisode` overrides, so the final documents contain only validated line `shot`/`focus`/`zoom`/`camera` fields.
   All nine camera plans finish with 0 diagnostics issues. The shared interactive bridge window (1:48–2:00) keeps
   authored framing in every branch variant so aligned shared windows remain byte-identical.
3. **Gentle camera motion:** every locked shot of ≥ 1.5 s outside the shared interactive window receives a subtle 4%
   push-in (`line.camera` keyframes; 3% for wide framing), applied after planning for both director and authored lines.
   This removes frozen prop inserts, establishing beats and news reads without changing shot selection. Existing moving
   cameras and the shared bridge window are untouched.
4. **Layered performance direction:** stage actors get baseline emotions (Marnie/Milo/Nana/Priya `warm`, Verity `neutral`,
   Gull `shy`, Crumb `suspicious`, Theo `nervous`), and lines get deterministic `line.direction` cues derived from
   authored clips: speaker emotion/gaze (wide direct address looks to the audience), listener `listening`/emotion
   (e.g. `skeptic` → `skeptical`/`suspicious`, `hand-on-heart` → `nod`/`warm`). Existing cues — notably the offline
   choreography pass-cup `handTarget`/gaze anchors — are preserved field-for-field.
5. **Forge/vector support:** in the five interactive episodes, the episode-local `cake` props (never pinned) are replaced
   with normalized vector art built from `lib/vector-recipes.mjs` `wedding-cake` (`label:'1 YEAR'`, 320×420, scale ×0.66,
   matching the legacy cake's footprint). Pinned starter props in all productions stay untouched, so every resource pin
   remains truthful.
6. **Legacy default unchanged:** `flagships(ids)` / `--profile legacy` builds the same documents as base `49ede05`
   (no `artDirection`, no actor emotions, no Wave 2 direction, no vector props). All existing flagship tests pass
   unmodified.

## Exact commands (worktree root, PowerShell)

```powershell
$env:ASSETRIZZ_ROOT = 'C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\real-rigs'
$env:TMPDIR = (Resolve-Path data\tmp).Path
New-Item -ItemType Directory -Force -Path data\tmp | Out-Null
npm ci --include=optional

# tests
node --test tests/flagships.test.mjs tests/flagships-wave2.test.mjs
npm test

# produce Wave 2 review pack (operations.json, flagships.json, SRT, storyboards, stills)
node scripts/produce-flagships.mjs --out data/flagships-wave2 --profile wave2

# render all 9 episodes at 12 fps 720p (real renderer/FFmpeg; concurrency 2 recommended, see cost notes)
node scripts/render-flagships-parallel.mjs --fps 12 --concurrency 2 --out data/flagships-wave2

# independent verification (ffprobe, hashes, non-blank decoded frames, SRT cues, storyboards)
node scripts/verify-flagships.mjs data/flagships-wave2 cache/flagships-wave2/media-verify.json

# same 4 fps frame-difference/static-hold analysis as cache/qa-wave2/static-holds.json
node scripts/measure-static-holds.mjs data/flagships-wave2 --out cache/flagships-wave2/static-holds-after.json

# optional ablation: legacy profile with current code (B and D only)
node scripts/produce-flagships.mjs --out data/flagships-control --profile legacy
node scripts/render-flagships-parallel.mjs --fps 12 --concurrency 2 --out data/flagships-control --only flagships-behind-kitchen-door,flagships-signal-news
node scripts/measure-static-holds.mjs data/flagships-control --out cache/flagships-wave2/static-holds-legacy-control-bd.json
```

`scripts/measure-static-holds.mjs` mirrors the QA script exactly: FFmpeg decodes at `fps=4,scale=320:180` to JPEG
(`-q:v 2`), luma uses Pillow's fixed-point ITU-R 601-2 formula, the action region is rows 46–118 / cols 10–310 of the
180p sample, diff < 0.6 counts as static, and rounding mirrors Python's half-to-even `round()`. Running it on the QA
baseline MP4s reproduces `cache/qa-wave2/static-holds.json` **exactly** (same JSON values for all nine episodes).

## Exported media and verification (12 fps, 720p, real rigs)

Media/manifests/SRTs/storyboards are under git-ignored `data/flagships-wave2/` (produced `…<id>.mp4`,
`…<id>.manifest.json`, `…<id>.srt`, `…<id>.png` storyboard, `…<id>-frame.png` still). Render wall time was **626.1 s**
with `--concurrency 2` (B 121.1 s, C 139.7 s, A 284.2 s, D 80.5 s, E 170.7 s, E-open 173.3 s, E-nana 171.2 s,
Gideon 60.6 s, stinger 18.3 s). An earlier `--concurrency 4` attempt hit two FFmpeg `Cannot allocate memory` failures
on E-nana/Gideon; concurrency 2 completed all nine cleanly.

| Episode | Planned s | Container s | Frames | fps | Streams | MP4 size | SHA-256 | Luma std (42% / min of 3) | SRT cues | Storyboard |
| --- | ---: | ---: | ---: | ---: | --- | ---: | --- | --- | ---: | ---: |
| `flagships-dishwasher-incident` | 386.0 | 386.000 | 4632 | 12 | video:h264 1280×720 | 59.6 MB | `006f30f0459da6851e7668b3e40be269aa4f10798aa54fa9af40871de95c7389` | 62.5 / 62.5 | 87 | 7215 KB |
| `flagships-behind-kitchen-door` | 187.0 | 187.000 | 2244 | 12 | video:h264 1280×720 | 17.0 MB | `597e0f62afdc71cf5229dcab03ae80bc77296a23d6c3107a999962804bc192dd` | 66.0 / 66.0 | 32 | 2435 KB |
| `flagships-after-hours` | 183.9 | 183.917 | 2207 | 12 | video:h264 1280×720 | 30.4 MB | `1ae1c0621c16b701b4dfff230a4e1f24c95b73425dd8caa5147861373dc3c966` | 61.6 / 61.6 | 38 | 3643 KB |
| `flagships-signal-news` | 141.1 | 141.166 | 1694 | 12 | video:h264 1280×720 | 11.9 MB | `9b7a271f7fc0ed79d78e8ff5d83235c21fd598bf0069c7198e25cc0fef4f72dc` | 79.8 / 79.8 | 28 | 1642 KB |
| `flagships-interactive` | 180.0 | 180.000 | 2160 | 12 | video:h264 1280×720 | 25.7 MB | `5ec050eae823132d418568029ba728172f1514167afb6b86dd5f1d506da9ff57` | 54.0 / 54.0 | 36 | 3425 KB |
| `flagships-interactive-open` | 180.0 | 180.000 | 2160 | 12 | video:h264 1280×720 | 25.5 MB | `93012e35bb2afac63ea9ada0b0d6f67897f26f8f2ca570dc86c311b90c271b18` | 52.0 / 52.0 | 35 | 3399 KB |
| `flagships-interactive-nana` | 180.0 | 180.000 | 2160 | 12 | video:h264 1280×720 | 25.7 MB | `4b7ad22e44d4d1a27f8ad7d89d4f2f035ddf498101a10c282150d653b793b35f` | 58.9 / 58.4 | 36 | 3379 KB |
| `flagships-interactive-ending-gideon` | 60.0 | 60.000 | 720 | 12 | video:h264 1280×720 | 9.2 MB | `8b633c8e10181ac86d8f361b894622ebfcbcfbaacbe34492e400f468f7a5b011` | 60.1 / 58.6 | 11 | 1097 KB |
| `flagships-interactive-stinger-nana` | 20.0 | 20.000 | 240 | 12 | video:h264 1280×720 | 2.3 MB | `23ac74104e9ea0dda4d241576bf26f24b751500d6167f27220e47169fd695c96` | 61.3 / 61.0 | 2 | 285 KB |

All nine: single video stream, **no audio stream** (silent by design), exact planned/decoded frame count, 12/1 fps,
container duration within 0.01 s of `frames/12`, non-blank luma std > 50 at 15% / 42% / 80%, SRT cue count equal to
spoken lines, storyboard PNG present and non-trivial. Full report: `cache/flagships-wave2/media-verify.json`
(also embedded in `docs/evidence/flagships-wave2/metrics.json`).

## Before/after static-hold metrics

Before = independent QA baseline `cache/qa-wave2/static-holds.json` (recorded on the pre-Wave-2 baseline MP4s; the
baseline MP4s currently in the main repo `data/flagships` reproduce those exact values). After = the new
`data/flagships-wave2` MP4s measured with `scripts/measure-static-holds.mjs`.

| Episode | Static before | Static after | Runs ≥1.5 s before | Runs ≥1.5 s after | Longest before | Longest after | Mean diff before | Mean diff after | Median diff before | Median diff after |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `flagships-dishwasher-incident` | 21.2% | **0.0%** | 22 | **0** | 3.75 s | none | 7.12 | **10.84** | 1.72 | **6.18** |
| `flagships-behind-kitchen-door` | 41.0% | **0.0%** | 22 | **0** | 4.00 s | none | 4.22 | **6.99** | 0.81 | **3.71** |
| `flagships-after-hours` | 8.4% | **0.0%** | 5 | **0** | 3.75 s | none | 5.13 | **8.57** | 1.76 | **5.19** |
| `flagships-signal-news` | 35.5% | **0.0%** | 17 | **0** | 3.75 s | none | 4.00 | **6.10** | 0.99 | **3.15** |
| `flagships-interactive` | 8.9% | **0.0%** | 5 | **0** | 2.75 s | none | 5.05 | **7.67** | 1.39 | **4.53** |
| `flagships-interactive-open` | 15.6% | **0.0%** | 7 | **0** | 2.75 s | none | 4.62 | **7.30** | 1.31 | **4.49** |
| `flagships-interactive-nana` | 10.8% | **0.0%** | 5 | **0** | 4.25 s | none | 5.05 | **7.59** | 1.34 | **4.51** |
| `flagships-interactive-ending-gideon` | 4.2% | **0.0%** | 1 | **0** | 1.75 s | none | 5.03 | **7.87** | 1.79 | **5.16** |
| `flagships-interactive-stinger-nana` | 0.0% | **0.0%** | 0 | **0** | none | none | 4.25 | **6.15** | 2.42 | **4.93** |
| **All nine** | **19.1%** (1,160 / 6,073 samples) | **0.0%** | **84** | **0** | 4.25 s | none | — | — | — | — |

Ablation (legacy profile, current code with animation layer on, same renderer/measurement):

| Episode | Baseline (QA) | Legacy profile, current code | Wave 2 profile |
| --- | --- | --- | --- |
| `flagships-behind-kitchen-door` | 41.0% static, 22 runs, 4.0 s | 13.0% static, 8 runs, 3.25 s | 0.0%, 0 runs |
| `flagships-signal-news` | 35.5% static, 17 runs, 3.75 s | 7.8% static, 2 runs, 1.5 s | 0.0%, 0 runs |

## Frame and contact-sheet review

Inspected decoded frames come from the **final Wave 2 MP4s** (FFmpeg `-ss <t> -frames:v 1`), not from in-memory
renders. Durable, small contact sheets are committed under `docs/evidence/flagships-wave2/`; full 1280×720 frames are
in git-ignored `cache/flagships-wave2/frames/` with a frame manifest at `cache/flagships-wave2/review-frames.json`.

| Contact sheet (committed) | Full decoded frames (git-ignored) | Sample times inspected |
| --- | --- | --- |
| `docs/evidence/flagships-wave2/contact-a-dishwasher-incident.jpg` | `cache/flagships-wave2/frames/flagships-dishwasher-incident__*.jpg` | 2.5, 12, 17, 60.5, 130.5, 190.5, 200, 254.8, 291.5, 325.5, 340, 355.5, 372, 379.5 s |
| `docs/evidence/flagships-wave2/contact-b-behind-kitchen-door.jpg` | `cache/flagships-wave2/frames/flagships-behind-kitchen-door__*.jpg` | 2.5, 8, 12, 16.5, 40, 52.5, 68, 73, 100, 127, 140, 170, 184.5 s |
| `docs/evidence/flagships-wave2/contact-c-after-hours.jpg` | `cache/flagships-wave2/frames/flagships-after-hours__*.jpg` | 2.5, 20, 31, 43.5, 60, 67.5, 72, 105.5, 115, 145, 151, 157, 172 s |
| `docs/evidence/flagships-wave2/contact-d-signal-news.jpg` | `cache/flagships-wave2/frames/flagships-signal-news__*.jpg` | 2, 8, 22, 34, 47.5, 52.5, 65, 78, 102.5, 110, 124, 138 s |
| `docs/evidence/flagships-wave2/contact-e-missing-topper.jpg` | `cache/flagships-wave2/frames/flagships-interactive__*.jpg` | 2.5, 5, 12, 16.5, 22, 30, 49, 70, 87, 95, 110, 125, 131, 142, 153, 158 s |
| `docs/evidence/flagships-wave2/contact-e-branches.jpg` | `cache/flagships-wave2/frames/flagships-interactive-{open,nana,ending-gideon,stinger-nana}__*.jpg` | open 70.5/85.5, nana 79.5/87, gideon 8/28, stinger 5/15 s |

Additional full-size spot checks: `cache/flagships-wave2/frames/walk-A-enter-48.{25,50,67,75,83}` (Marnie's entrance
walk stop), `E-cake-{5.0,12.0,16.0,153.0}.jpg` (vector cake), `A/B/C/D-credits.jpg` (credits/bumpers).

### Verified strengths (concrete)

- **Distinct, legible looks:** A/E warm `illustrated-sitcom` with serif titles and navy ribbon captions; B muted
  `documentary` with paper cards and window light; C bold magenta `stylized-sitcom` with slab captions; D crisp flat
  `minimal-vector` with white cards. All inspected captions, lower thirds, tickers, charts (94%, 68%), countdowns
  (`YOUR CALL` 11/10/6 s), weather, explainers, credits and channel bumpers render legibly without clipping.
- **Director coverage that improves the shows:** B uses 7 prop B-roll inserts (`milkB` at 12 s, `milkM` at 40 s,
  `clipF` at 100 s, `milkC` at 170 s, etc.) and push-in establishing moves plus medium/close speaker coverage
  (8/12/36 lines); D follows the news format for 30/32 lines (15 close-ups, 11 mediums, 2 milk-carton evidence inserts
  at 47.5 s and 102.5 s, establishing/master beats); A gets clean speaker mediums/close-ups (e.g. Marnie at 60.5 s
  now centered instead of legacy's left-edge framing); A/B/C/D all keep the authored story beats (carton catch 254.8 s,
  handshake 291.5 s, cup pass 325.5 s, `NO SOAP` 355.5 s, `MARGUERITE` 16.5 s).
- **Forge vector cake in E:** the 4-tier vector cake with roses and `1 YEAR` plaque is crisp and readable at 5 s, 12 s,
  16.5 s and 153 s, and in every branch/stinger, with no pin-provenance changes.
- **Animation layer:** visible listening/gaze behavior (listeners turn toward the speaker, cast members breathe/sway
  and blink, wide speakers address the audience), smooth speaker emphasis, and the cup-pass contact still reads
  clearly at 325.5 s.
- **Motion:** no inspected interval looks frozen; gentle push-ins are subtle (e.g. B label beat 15→18.6 s, D inserts
  100.8→104.4 s still keep the labelled prop clear of captions).

### Concrete defects and remaining issues (not hidden)

1. **Walk-stop ankle pop is not fixed by this work.** `docs/animation-quality.md` records a 12.73 px stop ankle pop
   (linear placement paths stop while the closing step finishes) and 0.76 px planted-foot slide. Flagships still use
   linear paths for entrances/exits (e.g. Marnie's kitchen entrance arriving 48.6 s, Nana's showtime entrance at
   173.4 s, Nana/Gideon exits in D around 58.4–60.5 s). Sampled 12 fps frames around 48.25–49.0 s show no gross jump,
   but the documented residual pop is still present; a decelerating path or post-stop settle blend is needed in the
   core animation layer.
2. **Camera-director reaction bias limits its use in A/C/E.** The director frequently prefers a listener reaction or
   cutaway over the current speaker (40 of 108 lines in A, 22 of 47 in C) and never picked a master for staged silent
   beats. Because the flagships are silent and captions name the speaker, those picks were overridden with authored
   framing. Director-planned share is therefore 29/108 (A), 10/47 (C), 10–11/47 (E entry/open/nana), 4/15 (Gideon),
   0/4 (stinger), versus 36/46 (B) and 30/32 (D). The director also framed edge/front-row actors off-centre or wide
   (e.g. Nana at 190.5 s sits in the left third with the cake dominating); true OTS depth/blur is not modelled by the
   2D stage.
3. **Dense group overlap and caption occlusion remain in authored wides.** In eight-actor frames (A suds tableau
   200 s, A street cheer 340 s, E vote/curtain-call wides, C good-night 172 s) foreground and back-row bodies/arms
   overlap, mixed realistic rig textures sit beside flat vector props, and the caption plate hides lower legs/prop
   bases; Marguerite's `NO SOAP` label near the floor is partly overlapped by the `MARGUERITE` lower third at 16.5 s
   (still legible) and hidden behind captions in wide group shots.
4. **Graphics audit without real font metrics flags long credits details.** `auditGraphics()` with its built-in
   width estimate reports credits detail overflow (975–1,256 px vs 668 px) for every show; decoded credits frames
   (`cache/flagships-wave2/frames/{A,B,C,D}-credits.jpg`) show the styled cues fitting inside their plate/panel, so
   this is an estimate/audit limitation rather than observed clipping — re-run the audit with a real canvas `measure`
   if a strict fit gate is needed.
5. **Interactive shared bridge window (1:48–2:00)** keeps authored framing and no gentle push in E entry/open/nana so
   the three overlapping lines remain byte-identical across branches. It measured 0 static samples, but it is the one
   intentional hole in the gentle-motion pass.
6. **File size and render cost increased.** Gentle motion + art-direction grading/filters + vector cake raise H.264
   bitrate substantially: A 21.5 → 59.6 MB, B 6.5 → 17.0 MB, C 10.7 → 30.4 MB, D 4.9 → 11.9 MB, E 9.2 → 25.7 MB
   (all nine ≈ 75 MB baseline → 207 MB Wave 2, still small for 720p). Render wall time was 626 s at concurrency 2 vs
   124 s for the baseline at concurrency 4, and concurrency 4 hit memory failures on E variants. Recommend
   `--concurrency 2` for Wave 2.
7. **Not re-verified here:** browser/Watch playback of installed Wave 2 episodes, server `/api/tv` install with the
   new fields (the save path already validates `artDirection`, camera keyframes and vector props), real-time playback
   smoothness, and audio/voice (silent by design, voice disabled). Frame review is sampled decoded frames plus
   contact sheets, not a full real-time viewing.

## Tests and verification summary

- `node --test tests/flagships.test.mjs` — 12/12 pass (legacy documents, reading speed, pins, interactive manifest,
  real-rig export preflight).
- `node --test tests/flagships-wave2.test.mjs` — 8/8 pass: opt-in legacy invariance and unknown-profile rejection;
  IDs/durations/dialogue/cast/pins fixed points with looks and actor emotions; direction cues + choreography contact
  preservation; Forge vector cake replacement and untouched pins elsewhere; camera formats, planning thresholds,
  zero issues, override preservation, speaker-visible framing, gentle-motion keyframes on every locked line ≥ 1.5 s;
  interactive shared-window byte equality + manifest; graphics audit contrast/safe areas; real-rig renders for all
  nine episodes non-blank and materially different from legacy.
- `npm test` (with `TMPDIR`/`ASSETRIZZ_ROOT`) — **302 tests, 302 pass, 0 fail**.
- `node scripts/verify-flagships.mjs data/flagships-wave2 cache/flagships-wave2/media-verify.json` — all 9 verified.
- Evidence files: `docs/evidence/flagships-wave2/metrics.json` (verification, before/after static holds, ablation,
  camera plans) and six contact sheets (~2.3 MB total); git-ignored media under `data/flagships-wave2/` and
  `data/flagships-control/`, measurements under `cache/flagships-wave2/`.
