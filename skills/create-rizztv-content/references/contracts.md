# Content contracts and quality bars

Use these shapes when you author files. Validators live in the listed modules.

## Network episode (`lib/network.mjs`)

`episode(input)` is the shared contract for Producer, Watch, render, and packs.

Required core:

- `id`: `/^[a-zA-Z0-9_-]{1,96}$/`
- `title`: 1–120 characters
- `kind`: `news` | `talk` | `comedy` | `game` | `documentary`
- `cast`: array of performer names
- `lines`: 1–500 items

Each line:

- `speaker`: integer index into `cast`, or `-1` when the stage contract allows an off-cast speaker
- `text`: spoken caption, up to 240 characters after trim (recipes in `lib/shows.mjs` stay within 90)
- `duration`: 1–30 seconds
- `shot`: `auto` | `wide` | `left` | `right` (default `auto`)
- optional `silent`, `sceneId`, `performances`, `focus`, `camera`, `clips`, `acting`, `audio`

Optional episode fields used by staged shows: `stage`, `cues`, `markers`, `rigs`, `motions`, `resources`, `artDirection`, `soundCues`, `sound`, `editorial`, `set`.

Two-performer recipes also carry authoring-only `guidance` and `beats`. `episode()` strips those on save.

## Two-performer recipe (`lib/shows.mjs`, `docs/writing.md`)

```json
{
  "id": "kebab-id",
  "title": "Episode title",
  "kind": "comedy",
  "guidance": "Authoring specification.",
  "beats": ["Cold open", "Turn", "Payoff"],
  "cast": ["Name A", "Name B"],
  "lines": [
    {"speaker": 0, "text": "Spoken caption only.", "duration": 5, "shot": "auto"}
  ]
}
```

Recipe `text` is 1–90 characters, one line, no stage directions. Recipe `duration` in the seeded pack is 3–8 seconds.

## Shorts Studio project (`lib/schema.mjs`)

- `schema`: `assetrizz-short/1`
- `stage.aspect`: `16:9` | `9:16` | `1:1` | `4:5`
- `cast`, `scenes[]` with `actors`, `props`, `beats[]`
- Validate with `validateProject(project)`

Demos: `public/demos/coffee-heist.json` (16:9), `public/demos/last-lantern.json` (9:16).

## Content pack (`content/moose-crossing/`)

A pack is declarative JSON plus a compiler. Episodes compile to the network contract. Commercials in that pack are 60-second fiction spots with `editorial: "fiction"` and a `padTo` beat that hits the target duration. Check with `node scripts/moose-crossing.mjs --check`.

## Editorial (`lib/editorial.mjs`)

- Default label: `FICTION · SYNTHETIC`
- Satire label: `SATIRE · SYNTHETIC`
- Factual label: `FACTUAL · SYNTHETIC` and only with per-line sources and review

## Graphics (`docs/graphics.md`)

Cue needs `type`, `start`, `duration`, and `title`. Copy limits: title 48, detail 80 (higher for some types). Cues use episode seconds. Keep captions clear.

## Sound and loudness

- Library: `catalog()` in `lib/sound-library.mjs`
- Cue sheet: `episode.soundCues`, max 200 cues (`lib/sound-cues.mjs`)
- Mix defaults: `targetLufs: -16`, `ceilingDb: -1` (`docs/sound-design.md`)
- Clip check: `verifyExportAudio()` in `lib/audio.mjs`
- Captions: `subtitles()` in `server/render.mjs` uses the same line start/end times as playback

Contributor quality bar for a scored export:

| Check | Target |
| --- | --- |
| Integrated loudness | −16.0 LUFS |
| Clipped samples | 0 |
| Overlapping speech lines | 0 on the default sequential clock |
| Subtitle drift | 0.0 s versus the line clock |
| Reading speed | about 15 characters/second for staged dialogue; recipes stay within 90 characters |

Voice stays disabled unless a human explicitly imports line WAVs. Do not commit those WAVs.
