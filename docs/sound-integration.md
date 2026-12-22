# Sound integration — rendering, HTTP API and browser playback

This workstream wires the procedural non-speech sound library, cue packs and
deterministic mixer (`lib/sound-library.mjs`, `lib/sound-cues.mjs`,
`lib/sound-mix.mjs`, `docs/sound-design.md`) into real MP4 rendering, the
HTTP/agent API and browser preview. Voice synthesis remains disabled; there
are no paid providers, external audio assets or speech synthesis calls.

## 1. What was wired

- **Renderer (`server/render.mjs`)** — when an episode resolves to an audible
  soundtrack, `mixEpisodeSoundtrack()` renders a 48 kHz stereo WAV for the
  export range and FFmpeg muxes it as AAC (`-b:a 192k`). With no cues/settings
  the render stays byte-for-byte silent (`-an`); existing line-audio WAV
  handling is unchanged, and line audio + soundtrack are combined with
  `amix` so both are present. The render manifest now records
  `audioStream`, `sound` and `loudness` metadata (mixer RMS estimate +
  FFmpeg `ebur128` measurement of the encoded audio).
- **Shared adapter (`lib/sound-episode.mjs`)** — resolves episode cues,
  `episode.sound`, `station.sound` and the per-render `soundMix` option;
  converts timeline-schema lanes (`{id,kind,label,start,duration,gain,recipe?}`)
  to library cues and back; plans browser playback; validates settings.
- **Schema (`lib/network.mjs`, `lib/tv-timeline.mjs`, `server/revisions.mjs`)** —
  `episode.soundCues` accepts both the timeline lane schema (up to 100 lanes,
  now with optional `recipe`, `params`, `seed`, `loop`, `bus`, `pan`, `fadeIn`,
  `fadeOut`, `priority`, `region`) and the sound-library cue sheet schema
  (`{recipe, at|line, ...}`). Library cue sheets are validated by the sound
  schema and canonicalized to timeline lanes on save so timeline editing and
  rendering share one representation. Optional `episode.sound` and
  `station.sound` settings are validated additively. The revision `sound`
  lock track now covers line audio, `soundCues` and `sound` settings.
- **HTTP/agent API (`server/sound.mjs`, wired in `server/network.mjs` and
  `server.mjs` under `/api/sound/`)**.
- **Browser playback (`public/core/tv-audio.mjs`)** — clock-driven WebAudio
  playback of non-speech cues in Watch, Stage preview and Producer preview.
- **UI** — Producer has a Sound cues panel (toggle, cue recipe presets,
  apply, auto-suggest, clear, per-cue remove, links to docs and Control-room
  render); Stage has a Sound toggle; Control room's Sound tab shows library
  status and recipe WAV previews alongside the existing (voice-off) preview.

### Resolution precedence (render, API mix and browser)

1. `soundMix: false` mutes procedural cues (line audio still renders). `soundMix`
   may be `true`, a cue recipe id, or `{ enabled?, recipe?, derive?, cues?,
   intensity?, duration?, targetLufs?, ceilingDb?, duck?, duckOn?, busGains?,
   normalize? }`.
2. `episode.soundCues` (library sheet or timeline lanes with optional `recipe`).
   A timeline lane without `recipe` maps to a representative recipe for its
   kind: `ambience → amb_studio_room`, `music → music_warm_pad`,
   `sfx → impact_thud`; gain is linear 0–2 and converted to dB.
3. Explicit `soundMix.cues`.
4. Named cue recipe (pack) from `soundMix.recipe` / `episode.sound.recipe` /
   `station.sound.recipe`, applied for the episode duration (8–300 s).
5. `derive` (soundMix / sound / station) → `deriveSoundCues()`.
6. Otherwise silent (no audio stream added).

Mixer options merge in order: defaults (`targetLufs -16`, `ceilingDb -1`,
`duck true`, `duckOn all`) < `station.sound` < `episode.sound` < `soundMix`.

### Line audio, ranges and duration

- Line audio uses the existing path: WAV data URIs (≤1 MiB/line) are decoded
  to temp WAVs, concatenated to exact sample counts and trimmed to the export
  range. Soundtrack-only renders use the mixed WAV directly.
- When both exist, the line stream is upmixed to stereo and summed with the
  soundtrack (`amix=inputs=2:duration=first:normalize=0`), then trimmed to the
  exact export sample count. No limiter is applied to the sum of dialogue +
  soundtrack; the manifest's `ebur128` measurement reports the real output.
- Export ranges mix only the requested segment (`from`/`to`), normalized on
  that segment, so ranges can differ slightly in loudness from the full mix.
- Video requires the normal canvas/ffmpeg stack; audio adds one WAV input and
  no extra video steps.

### Manifest additions

```json
{
  "video": "h264",
  "audio": "aac",
  "audioStream": { "codec": "aac", "sampleRate": 48000, "channels": 2, "channelLayout": "stereo", "duration": 12, "bitRate": 200061 },
  "sound": {
    "mode": "soundtrack", "lineClips": 0, "cues": 10, "source": "episode", "voice": "disabled",
    "sampleRate": 48000, "channels": 2, "duration": 12, "range": { "start": 0, "end": 12 },
    "lufs": -20.6, "peakDb": -1, "targetLufs": -16, "ceilingDb": -1, "masterGain": 1.6032,
    "buses": { "ambience": { "cues": 1, "energy": 137.59 }, "sfx": { "cues": 8, "energy": 4380.32 }, "music": { "cues": 1, "energy": 12.39 } },
    "warnings": []
  },
  "loudness": {
    "mixer": { "estimatedLufs": -20.6, "peakDb": -1, "targetLufs": -16, "ceilingDb": -1, "method": "mixer-rms-approx" },
    "measured": { "integratedLufs": -16.8, "truePeakDb": -1, "method": "ffmpeg-ebur128" }
  }
}
```

`audio` remains `null`, `sound.mode` is `"none"` and `loudness` is `null` for
silent renders. Modes: `none`, `line`, `soundtrack`, `mixed`.

## 2. Measured demo evidence

`node scripts/render-sound-demo.mjs` renders a 12 s kitchen-comedy episode
(3 lines) scored with the `sitcom_kitchen_scene` pack converted to 10 timeline
lanes (`recipe` references), validates it through `lib/network.mjs`, writes the
WAV, renders the MP4 through `renderMp4()`, and verifies both with
`ffprobe`/`ffmpeg`. Artifacts are gitignored under `cache/sound-demo/`:

| Artifact | Detail |
| --- | --- |
| `soundtrack.wav` | 2,304,044 bytes · `pcm_s16le` 48 kHz stereo · 12.000 s · 10 cues |
| `episode.mp4` | 1,344,585 bytes · sha256 `e8827a517bff805bbeb4b83446116bc656d6cc5ee9554363f9cb6f6df96eda1c` |
| video stream | `h264` 1280×720 · 24/1 fps · 288 frames · 12.000 s |
| audio stream | `aac` 48 kHz stereo · 12.000 s · ~200 kb/s |
| `waveform.png` | 1200×260 waveform of decoded MP4 audio (inspected: activity across all 12 s, gaps at footstep/punctuation beats, no clipping visual) |
| `manifest.json`, `report.json` | full manifest + verification report |

Loudness / peak measurements:

| Measurement | Value |
| --- | --- |
| EBU R128 integrated, MP4 audio | **−16.8 LUFS** (threshold −28.2 LUFS, LRA 9.2 LU) |
| EBU R128 true peak, MP4 audio | **−1.0 dBFS** |
| EBU R128 integrated / true peak, source WAV | −16.9 LUFS / −1.0 dBFS |
| `volumedetect` MP4 audio | mean −19.9 dB, max −1.0 dB |
| Decoded MP4 audio (s16le 48 kHz stereo) | 12.000 s · peak −1.02 dBFS · avg per-second RMS −23.42 dB · 0 silent seconds |
| Mixer estimate (RMS-based) | −20.6 LUFS, peak −1.00 dBFS, master gain 1.6032 |
| Checks | AAC audio ✓ · 48 kHz stereo ✓ · A/V durations match ✓ · mixer ceiling ✓ · audible ✓ · voice disabled ✓ |

Per-second decoded MP4 levels (peak / RMS dBFS):

```
0: -17.52/-35.10   1: -4.94/-20.70   2: -9.55/-23.58   3: -4.75/-20.08
4: -14.20/-29.82   5: -4.89/-16.78   6: -1.90/-15.55   7: -1.02/-16.04
8: -8.62/-30.68    9: -8.08/-31.64  10: -5.23/-23.74  11: -2.88/-17.34
```

Honest note: the mixer's `lufs` field is an RMS-based approximation, not
BS.1770 — here it reports −20.6 while real EBU R128 measures −16.9 on the WAV
and −16.8 on AAC. The manifest records both (`loudness.mixer` and
`loudness.measured`). The peak ceiling is enforced on the pre-encode WAV;
AAC encoding with `ebur128=peak=true` measured −1.0 dBFS true peak on this
demo, but tiny inter-sample overshoot on other material is possible.

## 3. HTTP / agent API

Mounted under `/api/sound/` (also reachable from the private agent port with
the bearer token). `GET` endpoints need an operator session or any valid agent
token; `POST /api/sound/mix` requires `render`; `POST /api/sound/apply` and
`/api/sound/derive` require `edit`. Viewer sessions are always denied (403).
Agent requests use `TV_AGENT_SCOPES` (default none, so no mix/edit).

| Method & path | Purpose |
| --- | --- |
| `GET /api/sound/status` | engine info, counts, limits, defaults, endpoint list; `voice: "disabled"` |
| `GET /api/sound/schema` | `soundSchema` (fields, limits, example, cue pack ids) |
| `GET /api/sound/catalog?q=&category=&tag=&bus=&loop=&limit=&offset=` | searchable 118-recipe catalog (`total`, `items`, facets) |
| `GET /api/sound/recipes` (alias `/cue-recipes`) | 8 named cue packs |
| `GET /api/sound/preview/{id}.wav?seed=&params=&<param>=…` | deterministic preview WAV for a library recipe (`?id=` form also accepted) or a named cue pack (`?duration=8–300&at=&intensity=`), mixed to 48 kHz stereo |
| `POST /api/sound/mix` | mix episode cues/settings to WAV (or `?format=json` for metadata + data URI) |
| `POST /api/sound/apply` | append a cue recipe pack or single cue; returns updated episode preview; `save:true` + `revision` commits through `episode.save` |
| `POST /api/sound/derive` | auto-suggest cues from kind/scenes/markers/graphics/acting; preview or `save:true` |

Examples:

```bash
curl -s http://127.0.0.1:4310/api/sound/catalog?q=footstep&limit=3
curl -s -o kick.wav http://127.0.0.1:4310/api/sound/preview/door_close.wav
curl -s -X POST http://127.0.0.1:4310/api/sound/mix \
  -H 'Content-Type: application/json' \
  -d '{"episodeId":"ep-1","soundMix":{"recipe":"commercial_break","duration":8},"options":{"from":0,"to":4}}' -o mix.wav
# agent (render scope) mixing an inline episode with cues:
curl -s -H "Authorization: Bearer $TV_AGENT_TOKEN" -X POST http://127.0.0.1:4310/api/sound/mix \
  -H 'Content-Type: application/json' \
  -d '{"episode":{...},"soundMix":{"cues":[{"recipe":"cork_pop","at":0.5}]}}' -o mix.wav
```

`POST /api/sound/mix` body: `episode` or `episodeId` (404 if unknown),
optional `station` or `stationId`, optional `cues` array (overrides episode
cues), optional `soundMix`, optional `options` with `targetLufs`, `ceilingDb`,
`duck`, `duckOn`, `busGains`, `normalize`, `from`, `to` (0–15000 s). Mixing a
silent episode returns 400 (`No sound cues or soundtrack settings to mix`)
rather than an empty WAV. WAV responses include `X-Sound-Cues`,
`X-Sound-Lufs`, `X-Sound-Peak-Db`, `X-Sound-Source`, `X-Sound-Duration`,
`X-Sound-Voice: disabled`.

`POST /api/sound/apply` body: `episode|episodeId`, `recipe` (cue pack id) or
`cue` (one library or timeline cue), optional `options` (`duration` 8–300,
`at` 0–15000, `intensity` 0.5–1.5 for packs), optional `schema`
(`timeline|library`), optional `save:true` with integer `revision`. Network
episodes / `save:true` use timeline lanes. `POST /api/sound/derive` accepts
`options: {at?, limit?}`.

`GET /api/tv/commands` now includes a `sound` section pointing at these
endpoints. `server.mjs` also serves read-only `docs/*.md` files at
`/docs/<name>.md` for the UI links.

## 4. Browser playback

`public/core/tv-audio.mjs` exports:

- `syncAudio(episode, t, playing)` — unchanged line-audio playback via one
  `Audio` element (existing tests still cover it).
- `syncSoundCues(episode, t, enabled, { station })` — singleton cue player.
- `createCuePlayer({ createContext?, renderRecipe? })` — testable player.
- `cueStartsBetween(plan, fromT, toT)` / `cuesResumeAt(plan, t)` — pure,
  deterministic look-ahead schedules keyed to the episode clock.
- `stopSoundCues()`, `cuePlayerState()`.

Behavior:

- **No autoplay before a user gesture.** Watch starts with `Sound off`;
  Stage and Producer add a `Sound off` toggle, reset to off when an episode
  opens. A `AudioContext` is only constructed after the toggle/play gesture
  enables audio. In Node tests / environments without WebAudio, only the plan
  is returned and no context is created.
- **Episode clock is authoritative.** Watch calls `syncSoundCues(episode,
  elapsed, audible, {station})` each render tick. Stage and Producer pass the
  playhead and enabled only while their preview is playing. Jumps (seek,
  mode switch, tab resume) stop voices and resume active cues at their
  offset; normal ticks start cues whose `start` falls in the window exactly
  once; cues are released at their end.
- **Rendering:** recipes are rendered in-page with the pure library
  `renderRecipe()` and cached per `recipe|params|seed` as WebAudio buffers.
  Cue gain, bus defaults, pan, fades, looping/regions and speech-keyed
  music/ambience ducking (smoothed bus gain) are applied. Voice-only timeline
  lanes and voice synthesis are skipped (`voiceSynthesis: false`).
- **Preview-only fidelity:** browser playback is not loudness-normalized and
  has no master limiter (a 0.65 linear trim leaves headroom); cue gain is
  applied per voice and ducking is a smoothed two-state envelope rather than
  the mixer's exact control-rate curve. Use WAV/MP4 export for the mastered
  mix.
- **Watch** (`public/watch.mjs`): plays cues for the live slot alongside line
  audio when the user enables Sound; slot changes/off-air stop cues.
- **Stage** (`public/stage.mjs`): adds `#soundToggle`; plays non-speech cues
  on the episode clock while playing in blocking or camera mode. Line audio
  is not played in Stage (it was not before).
- **Producer** (`public/produce.mjs`): Sound cues panel with cue pack preset
  select (`GET /api/sound/recipes`), `+ Apply cue recipe`
  (`POST /api/sound/apply`, `schema: "timeline"`), `Auto-suggest cues`
  (`POST /api/sound/derive`), `Clear cues`, per-cue remove, cue count/status,
  `Sound off/on` preview toggle, links to `/docs/sound-integration.md`,
  `/docs/sound-design.md` and Control-room render. Edited cues are saved with
  the normal `episode.save` transaction and must parse as timeline lanes.
- **Control room → Sound** (`public/sound.mjs`): keeps the existing voice
  preview controls (source remains `disabled` by default) and adds procedural
  library status plus a cue-pack selector with mixed WAV preview
  (`/api/sound/preview/{cuePack}.wav`).

Real-browser verification: `scripts/verify-sound-browser.mjs` (disposable
server + Chromium, requires `PLAYWRIGHT_MODULE`/`CHROMIUM_PATH`) drives
Producer, Watch, Stage and Control room with an instrumented `AudioContext`.
Measured result: `created: 0` before any user gesture on Producer, Watch and
Stage; Producer preview with Sound off and Stage Play with Sound off leave
`created: 0`; enabling Sound while playing/after pressing Play creates exactly
one context and starts cue voices (Producer 6 sources, Watch 6, Stage 8 in the
recorded run); pausing calls `stop` on active voices; applying
`commercial_break` in Producer adds 10 cues (14 total), saves and survives a
reload; Control room reports `118 procedural recipes · 8 cue packs · 48 kHz
stereo · voice disabled` and its cue-pack preview URL returns a 200 WAV; zero
page errors or HTTP ≥400 responses.

## 5. Limits and known gaps

- Voice synthesis is disabled and no TTS is called anywhere. Timeline
  `kind: "voice"` lanes are skipped with a warning unless an explicit
  procedural `recipe` is attached; imported voice WAVs on **lines** still
  render and play as before.
- Embedded WAV clips on cues (`soundCues[].audio`) are validated and kept in
  episode data but **not mixed or played**; the mixer/browser emit a warning.
  Use `lines[].audio` for dialogue and procedural recipes for cues.
- `soundCues` through `/api/tv` is limited to 100 lanes (timeline schema);
  library cue sheets are limited to 200 cues by the sound schema before
  canonicalization to ≤100 lanes. Direct `mixEpisode()`/`/api/sound/mix` cue
  sheets keep the 200-cue/300-s-per-cue limits.
- A looping timeline cue longer than 300 s is rejected at mix/render time
  (300 s per cue limit); non-looping lanes longer than a recipe play their
  natural length. Split long beds into multiple lanes.
- Range renders normalize loudness per segment; the pre-encode ceiling does
  not include line audio summed afterward, and AAC true peak can differ
  slightly from the mixer's peak. Manifest records the measured EBU R128
  values when ffmpeg is available (`measured: null` otherwise).
- Stage/Producer/Watch preview playback is an approximation (see above); it
  renders recipes synchronously on the main thread the first time a cue is
  needed, which can cause a short hitch for long ambience/music recipes.
- `station.sound` only supplies a fallback cue recipe/derive and mixer
  settings; it does not auto-overlay on episodes that already have cues.
- No full BS.1770 loudness meter is implemented in JS; the mixer estimate is
  RMS-based and FFmpeg `ebur128` is used for verification/evidence.

## 6. Tests and verification

- `tests/sound-integration.test.mjs` (11 tests): schema validation and
  canonicalization, cue pack → timeline lane conversion, silent default and
  precedence, range mix determinism, render-queue validation, MP4 mux with
  AAC/duration/loudness metadata, line audio + cue mix and silent/station
  fallback/mute renders, direct API auth/scopes/errors, mounted server routes
  with viewer denial + agent token/scopes + save round-trip, and deterministic
  browser cue player behavior (no context before gesture, seek resume, release,
  voice-free).
- Existing suites remain green: `tests/sound-design.test.mjs` (4),
  `tests/audio.test.mjs` (7), `tests/render.test.mjs` (6),
  `tests/convergence.test.mjs`, `tests/network-api.test.mjs`, etc.
- Acceptance: `scripts/accept-ui.mjs` and `scripts/accept-stage.mjs` pass.
  Two pre-existing integration blockers surfaced while running them and were
  fixed additively: `server.mjs` now serves `/public/*` (needed by
  `lib/art-direction.mjs` loaded via `/lib/network.mjs` in Control room) and
  includes transitive Watch modules (`performance`, `vector-art`,
  `rig-animation`) in the viewer allowlist; `scripts/accept-stage.mjs` searches
  `'pier harbor light'` because the seeded starter catalog now contains a
  "Pier festival at dusk" entry that also matches `'pier harbor'`.
- Demo command:

  ```powershell
  $env:TMPDIR="$PWD\data\tmp"; $env:TEMP=$env:TMPDIR; $env:TMP=$env:TMPDIR
  node scripts/render-sound-demo.mjs
  ```

  writes `cache/sound-demo/{soundtrack.wav,episode.mp4,waveform.png,manifest.json,report.json}`.
