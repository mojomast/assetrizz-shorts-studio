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

The MP4 is replaced only after ffprobe confirms H.264, 1280×720, the expected frame count and AAC when requested. The shared TV canvas draws at 24 fps for the sum of the line durations (positive seconds, maximum one hour total), rounded up to a whole frame.

## Optional dialogue audio

Without audio, MP4 exports are video-only. To include a recording, set `episode.lines[i].audio` to a `data:audio/wav;base64,...` URI containing a WAV of at most 1 MiB decoded. For example, in Node:

```js
episode.lines[0].audio = 'data:audio/wav;base64,' + readFileSync('ari.wav').toString('base64');
```

FFmpeg converts the recordings to mono 48 kHz AAC. Each starts at its line's start time. Longer clips are trimmed; shorter clips and lines without recordings leave silence. The renderer removes temporary WAVs after each attempt. Queue snapshots retain the imported recordings with the episode.

## Server queue

Use **one** `createRenderer(dataDir)` instance from `server/render.mjs` per data directory. Keep `dataDir/renders` on persistent local disk. Each job stores a snapshot and metadata in atomically replaced JSON. One job runs at a time. A restart resumes queued work and retries interrupted attempts. Failed attempts retry after one and two seconds, up to three attempts total.

- `submit(episode, station)` returns a queued job with `id`.
- `list()` returns newest-first summaries including `status` (`queued`, `running`, `done`, `failed`, `cancelled`), `attempts` and any `error`.
- `cancel(id)` returns true when it cancels pending or running work.
- `file(id)` returns the absolute verified MP4 path or `null`, including if the file was removed, replaced with a symlink, or its size or modification time changed.
- `await renderer.storyboard(episode, station)` returns a PNG `Buffer` for `image/png`.
- `subtitles(episode)` is a named export from `server/render.mjs` returning SRT text for `application/x-subrip; charset=utf-8`. Both sidecar formats are generated on demand without an MP4 job.

Job records and completed videos are retained. Remove unwanted matching JSON/MP4 pairs while the server is stopped. Run `node --test tests/render.test.mjs` to check the queue and local encoder.
