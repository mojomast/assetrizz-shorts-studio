# Offline MP4, SRT and PNG export

Install Node 20+, run `npm ci` with optional dependencies enabled, and put `ffmpeg` (with `libx264`) and `ffprobe` on PATH. Install a system font covering the script. After setup, export needs no browser, credentials or network.

Save this as `input.json`:

```json
{
  "station": {"id":"local","name":"Local","logo":"L","number":8,"accent":"#44aaff"},
  "episode": {
    "id":"demo", "title":"On Air", "kind":"talk", "cast":["Ari","Sam"],
    "lines":[
      {"speaker":0,"text":"Are we live?","duration":2,"shot":"wide"},
      {"speaker":1,"text":"Since breakfast.","duration":2,"shot":"wide"}
    ]
  }
}
```

```sh
mkdir -p data/tmp
export TMPDIR="$PWD/data/tmp"
npm run render -- input.json output.mp4 captions.srt storyboard.png
```

Request any one or more outputs by extension. The CLI prints each absolute output path and exits nonzero on failure. SRT is a separate UTF-8 file with one speaker-labelled cue per line. PNG is a chronological contact sheet, sampling the midpoint of each line at 320×180 per panel. SRT needs only Node; PNG also requires canvas.

## Presets, ranges and single frames

```sh
npm run render -- input.json clip.mp4 clip.srt --preset vertical --fps 30 --start 0.5 --end 3.5 --manifest clip.json
npm run render -- input.json still.png --frame 2.25 --preset square
```

`--preset` accepts `720p` (1280×720, default), `1080p` (1920×1080), `vertical` (1080×1920) or `square` (1080×1080). Square and portrait layouts fit the full TV composition between a title and cast panel, keeping captions and station graphics in view. `--fps` accepts 24 (default), 25 or 30. The input JSON may include an `options` object with `preset`, `fps`, `start` and `end`; flags override it.

Times are absolute episode seconds. `start` is inclusive and `end` exclusive, defaulting to the entire episode (maximum one hour). Video rounds up to a whole frame. Audio and SRT cues are trimmed to the selection and start at clip time zero. The storyboard samples only the selected portion of each line. `--frame` changes PNG output to a single full-resolution still at the specified episode time inside the selection.

Before replacing the MP4, ffprobe checks H.264, dimensions, fps, frame count and AAC when requested. The CLI reports percentage progress and the MP4 SHA-256 digest on stderr. `--manifest file.json` saves metadata for a single MP4. Use `sha256sum clip.mp4` to compare the file with the manifest's `sha256` field.

## Optional dialogue audio

Without audio, MP4 exports are video-only. To include a recording, set `episode.lines[i].audio` to a `data:audio/wav;base64,...` URI containing a WAV of at most 1 MiB decoded. For example, in Node:

```js
episode.lines[0].audio = 'data:audio/wav;base64,' + readFileSync('ari.wav').toString('base64');
```

FFmpeg converts the recordings to mono 48 kHz AAC. Each starts at its line's start time. Longer clips are trimmed; shorter clips and lines without recordings leave silence. The renderer removes temporary WAVs after each attempt. Queue snapshots retain the imported recordings with the episode.

## Server queue

Use **one** `createRenderer(dataDir)` instance from `server/render.mjs` per data directory. Keep `dataDir/renders` on persistent local disk. Each job stores a snapshot and metadata in atomically replaced JSON. One job runs at a time. A restart resumes queued work and retries interrupted attempts. Failed attempts retry after one and two seconds, up to three attempts total.

- `submit(episode, station, options = {})` returns a queued job with `id`, normalized `options`, `width`, `height`, `frames` and `progress`.
- `list()` returns newest-first summaries including `status` (`queued`, `running`, `done`, `failed`, `cancelled`), `attempts` and any `error`. Poll `progress` (0–1) for the current attempt. It reaches 1 after verification and hashing.
- `manifest(id)` returns `null` until completion, then the persisted `job.manifest` with `episodeId`, `stationId`, `preset`, `fps`, `start`, `end`, `width`, `height`, `frames`, encoded video `duration` in seconds, `video` and `audio` codecs, byte `size` and hex `sha256` (also `job.sha256`).
- `cancel(id)` returns true when it cancels pending or running work.
- `file(id)` returns the absolute verified MP4 path or `null`, including if the file was removed, replaced with a symlink, or its size or modification time changed.
- `await renderer.frame(episode, station, t, options)` returns a PNG `Buffer` at episode time `t`. Omit `options` for 720p.
- `await renderer.storyboard(episode, station, options)` returns a contact sheet PNG `Buffer` for `image/png`.
- `subtitles(episode, options)` is a named export from `server/render.mjs` returning SRT text for `application/x-subrip; charset=utf-8`. PNG and SRT exports are generated on demand without an MP4 job.

Job records and completed videos are retained. Remove unwanted matching JSON/MP4 pairs while the server is stopped. Run `node --test tests/render.test.mjs` to check the queue and local encoder.
