# Procedural non-speech sound design and mixing

This workstream adds an original procedural sound library, cue-sheet schema, named cue packs, automatic
cue derivation and a deterministic stereo mixer. Voice synthesis remains disabled; no paid providers or
external audio assets are used.

## Library and cue schema

- `lib/sound-library.mjs` — 118 original procedural recipes across ambience, SFX, music and UI/broadcast
  categories, rendered deterministically from parameters/seeds at 48 kHz stereo. Exports `catalog()`,
  `searchCatalog()`, `getRecipe()`, `resolveRecipeParams()`, `renderRecipe()`, `renderRecipeWav()` and
  `encodeWav()` (16-bit PCM with deterministic TPDF dither).
- `lib/sound-cues.mjs` — bounded `episode.soundCues` schema (`normalizeSoundCues`), absolute/line-relative
  resolution (`resolveSoundCues`), 8 named cue packs (`sitcom_kitchen_scene`, `news_broadcast`, etc. via
  `cueRecipeList()` / `applyCueRecipe()`), automatic suggestions (`deriveSoundCues()`), speech-keyed
  ducking intervals/envelopes (`soundKeyIntervals()`, `duckEnvelope()`, `sampleCurve()`), bus defaults and
  limits (200 cues, 15,000 s timeline, bounded gain/pan/fades/params).
- `lib/sound-mix.mjs` — `mixEpisode(episode, options)` / `mixEpisodeWav()`: renders cues, applies region/
  loop/truncation, bus faders, equal-power pan, fades, speech-keyed ducking for music/ambience, loudness
  target (-16 LUFS default) and hard peak ceiling (-1 dBTP default), returning 48 kHz 16-bit stereo WAV
  bytes plus measured peak/LUFS/bus energy/warnings. Output is deterministic for the same episode/options.

## Usage

```js
import { applyCueRecipe, mixEpisode } from './lib/sound-mix.mjs';
const scored = applyCueRecipe('sitcom_kitchen_scene', episode, { duration: 12 });
const mix = mixEpisode(scored, { targetLufs: -16, ceilingDb: -1 });
// mix.wav is a Uint8Array; mix.peakDb, mix.lufs, mix.buses, mix.warnings
```

## Tests and honest limits

`tests/sound-design.test.mjs` covers catalog/search, cue packs, deterministic WAV output/header/ceiling,
ducking on/off, distinct recipe audio, invalid cue rejection and cue derivation (4 tests). Integration into
`server/render.mjs` MP4/AAC muxing, the `/api/sound` HTTP API, browser playback and episode/station schema
validation is documented in `docs/sound-integration.md`, with tests in `tests/sound-integration.test.mjs`.
Cue packs are declarative scene templates, not a full DAW; the mixer's `lufs` field is an RMS-based
approximation, not certified BS.1770 measurement (renders also record FFmpeg `ebur128` measurements).
Voice synthesis remains disabled; embedded cue `audio` clips are not mixed.
