# Create → downloaded MP4: workstation check

**Both downloads passed full audio/video decode.** This was a deterministic **mock writer** run against the integrated working tree (base `413ba65`, with concurrent edits), not an inference test.

## Run and evidence

Used `server.mjs` on `127.0.0.1:0` (assigned 36049), a fresh temporary `DATA_DIR`, `ASSETRIZZ_ROOT=data/real-rigs` resolved absolutely, Playwright Core from `data/verify/node_modules`, and Chromium headless shell 1259. No provider credentials, external requests or speech synthesis. Browser requests were limited to the server origin, with voice/TTS routes blocked.

In `/create.html` selected **Try demo writer (mock)**, then sent this original Quick Create brief:

> Create a comedy about a lighthouse keeper and a baker arguing over the foghorn that whistles whenever bread is ready. 15 seconds. Use captions and sound effects only, no speech.

Project creation returned 201, message submission 202/running. Browser project polling was briefly held to photograph the initial running state at five sizes; no responses were fabricated. After release, `cp-mxz3q3m0b4a9712f` completed with `mock:builtin-demo`: **Lighthouse Dilemma**, two scenes, six lines. Played and paused the canvas at 2.52 s. Downloaded the automatic preview, selected 720p/12 fps, clicked **Render MP4** (202), waited for done and downloaded the export. Alt+P carried the active project and episode into Publish. Inspected Network overview and clicked Live Control; did not publish or take anything live.

Local JPEGs: `cache/workstation-media/{generation,completed,publish,network,live}-WIDTHxHEIGHT.jpg`, each at 1366×768, 1920×1080, 2560×1440, 1024×768 and 390×844. Document scroll width equaled viewport width in all 25 captures. At 390 px Create prioritizes chat; the completed preview only starts at the bottom of the first screen. These are resized viewport checks, not touch-device tests.

## Download checks

`ffprobe` showed H.264 1280×720 at 12 fps and AAC stereo 48 kHz with matching stream durations. FFmpeg full decode (`-xerror -af ebur128=peak=true -f null -`) and video `-an -f framemd5` yielded:

| MP4 | Bytes | Seconds | Distinct decoded frames / total | Integrated | True peak |
|---|---:|---:|---:|---:|---:|
| Preview | 673,416 | 8 | 96/96 | −11.4 LUFS | −1.1 dBTP |
| Export | 1,328,979 | 16 | 192/192 | −13.8 LUFS | −1.1 dBTP |

Both manifests reported eight cues, zero line clips, voice disabled. Decoded audio was non-silent and matched manifest measured loudness. Both exceeded the −16 LUFS target, especially preview (+4.6 LU). No listening test.

Viewed decoded `preview.jpg` (frames 0, 95) and `decoded.jpg` (export 0, 37, 95, 96, 134, 191) in the same cache. The opening and preview endpoint correspond. The export cuts from a close café view to a wide one at 95→96; captions change and the final frame carries an end banner. The casts' poses look very similar across samples; unique hashes do not prove expressive animation. **Brief mismatch:** 16 rather than 15 seconds, with generic café dialogue and no clear foghorn/bread payoff in sampled frames.

Earlier harness attempts assumed a wrapped project GET and hit a 12 s Playwright post-click navigation timeout after HTTP 202. The successful fresh run read the project directly and waited for render status instead. Temporary server data and MP4s were removed; JPEGs remain local.
