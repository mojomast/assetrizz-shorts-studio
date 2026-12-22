# Local RizzTV HLS playout

Use the control room on the server computer via `127.0.0.1` or `::1`. Install the optional `@napi-rs/canvas` dependency and put FFmpeg (libx264, AAC, lavfi) and ffprobe on the local PATH. Start with an enabled station, schedule an episode and render its MP4 for that station. In **Local HLS playout**, select the station and click **Start**. Copy the **Local playlist** link into a local HLS player. The first segment takes a moment; players normally buffer several segments behind the clock.

Playout starts off. Closing the control room leaves it running. **Stop** aborts encoding, clears that station's media and removes its saved start intent. A started station is remembered in `DATA_DIR/hls.json`, so after a server restart the supervisor resumes it automatically and republishes segments from the live clock without another POST. Media segments themselves remain in memory. At most two stations run concurrently. A one-second supervisor recovers a missing encoder timer, aborts an encoder stalled beyond 12 seconds, increments `restarts`, and resumes flagged stations when capacity is available. The API rejects non-loopback connections and forwarded requests with `Forwarded` or `X-Forwarded-For`; keep `/api/hls/` out of reverse proxies. There is no destination setting or outbound stream.

## API

- `POST /api/hls/start` or `/api/hls/stop` (operator only): JSON `{"stationId":"ch1"}`. Repeated requests are idempotent.
- `GET /api/hls/status`: like both controls, returns `{stations: [...]}` for enabled stations. Each entry includes `stationId`, `name`, `running`, `autoStart` (saved start intent), `supervisor: true` and `playlist` (null until ready). Active rows include `restarts`, and after encoding, `sequence`, `segmentAt` (epoch ms), `source` (`render` or `fallback`) and `episodeId` (null on station breaks). Check `error` if the playlist stalls. Set `DATA_DIR` to a writable directory.
- `GET /api/hls/ch1/index.m3u8` and its relative numeric `.ts` URLs: read-only, no-store, 404 before readiness or after stop. Media lives in memory; the latest eight segments are advertised and up to eighteen retained per station, extending the advertised window backward when short boundary segments would otherwise total less than three target durations (6 s, RFC 8216 §6.2.2).

## How it follows the schedule

Every segment uses the shared station clock, including overrides and takes. Playout seeks to the current offset, cutting at the next episode boundary or two seconds, whichever comes first (minimum 125 ms). Changes apply on subsequent segments. Only completed renderer files with matching size/mtime, episode snapshot, station branding and editorial eligibility are used. Re-render after editing. Missing or unusable inventory gets a silent station card drawn by the shared `drawFrame`. Future segments recheck inventory automatically.

FFmpeg runs directly with fixed arguments, local MP4 or piped PNG input and bounded MPEG-TS output (640×360 H.264, mono AAC, silence when unvoiced). Each segment starts independently with a timestamp discontinuity between segments. The watchdog kills a stuck encoder after eight seconds. Failed render encoding switches to the card; if encoding still fails, playout retries after three seconds against the current clock. Check local dependencies and CPU capacity if restarts accumulate.

Run `TMPDIR=$PWD/data/tmp node --test tests/hls.test.mjs` with that directory present. The media test requires local FFmpeg, ffprobe and canvas.

## Restart evidence ? 2026-12-22

`node scripts/accept-hls.mjs` on the integration branch starts a real server with a disposable
`DATA_DIR`, starts channel 1 through `POST /api/hls/start`, waits for a valid playlist and
segment, kills the process, then boots a fresh process against the same directory **without any
POST**. The new process reports `running: true`, `autoStart: true`, a newer media sequence,
serves a valid 188-byte-aligned MPEG-TS segment (47,188 bytes in this run) and stops cleanly with
`autoStart: false`. The run used the fallback station card because no matching export existed;
it verifies restart supervision and media serving, not a 24-hour transport soak.
