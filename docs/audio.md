# Operator voice preview

Open `/control.html#sound`, select an episode and line, then choose a source. Audio starts **Off**. Preparing a clip never starts playback; press Play in the audio controls. With the source Off, the player shows any already saved clip.

- **Mock tones**: one quiet pulse per word. Speakers A and B use different pitch ranges. No provider or model is needed.
- **Local recording**: choose a browser-playable file (try WAV or MP3), then Prepare clip. The browser creates a temporary playback URL. The file stays local until explicitly saved. MP3 is preview-only.
- **OpenRouter**: only appears when explicitly configured. Review the line and model before confirming each request. A cache miss sends the text to an external provider and may incur charges. Check pricing, data handling and voice rights first.

For offline speech, record the lines yourself or prepare WAV files separately with [Piper](https://github.com/OHF-Voice/piper1-gpl). Its [CLI](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/CLI.md) supports one WAV per input line; loading a voice per invocation can add latency. Check the engine and individual voice licenses. The studio neither installs an engine nor downloads voices. Local files use the same estimated cues as mock tones.

## Saving and playing dialogue

After preparing an imported WAV or mock tone, choose **Save WAV to line**. This publishes the recording with the episode, including to viewers who can access it. Save uses `POST /api/tv` with the current `revision` and one `episode.save` operation. If the network changed, reload and reselect the line. The optional `episode.lines[i].audio` field is a `data:audio/wav;base64,...` URI. Limits apply to decoded bytes: 1 MiB per line and 4 MiB per episode. Replacing a clip frees its previous allowance.

Clips lasting 1–30 seconds set the script line's duration to the browser-reported clip length. Otherwise the script duration is preserved: short clips leave silence and long ones stop at the next line. **Clear saved audio** removes the recording and restores the pre-save timing if saved during this page session. After reload, clear keeps the persisted duration.

Import `syncAudio` from `/core/tv-audio.mjs` and call `syncAudio(episode, tSeconds, playing)` on each playback tick, seek and pause. Use episode-relative seconds; `false` scrubs silently. The helper keeps one media element per page, seeks to the line-local offset and corrects drift over 120 ms during playback. Call `syncAudio(null, 0, false)` to release the clip when leaving the player. Browsers may require a user gesture to play.

## Optional OpenRouter adapter

The server requires **all** of the following environment settings at startup: `VOICE_ALLOW_PAID=1`, a dedicated `VOICE_OPENROUTER_KEY`, `VOICE_MODEL` (author/slug), and two model-specific voice IDs `VOICE_A` and `VOICE_B`. Keep the key server-side. A chat key alone never enables speech. Remove the opt-in and restart to disable. Keep the operator listener private; the confirmation is a spending prompt, not an authentication mechanism or a budget cap.

The [official speech guide](https://openrouter.ai/docs/guides/overview/multimodal/tts) documents `POST https://openrouter.ai/api/v1/audio/speech` with bearer authorization, `model`, `input`, `voice` and `response_format`. Check [speech model capabilities](https://openrouter.ai/api/v1/audio/speech/models) for **MP3** and both voice IDs. The adapter expects raw `audio/mpeg` bytes, not JSON; PCM-only models and models that reject explicit voices are incompatible. It never requests voice cloning, signed URLs or provider timestamps. There is a 30-second timeout, 4 MiB response limit, no redirects and no automatic retries. A failed response or cache write does not guarantee a free request.

## API and storage

The operator router gates `/api/voice/*` before dispatch. `GET /api/voice/status` returns the default mode, mock availability, OpenRouter availability and, when enabled, model ID. `POST /api/voice/render` takes JSON, for example:

```json
{"mode":"mock","line":{"text":"On air in five.","duration":2,"speaker":0}}
```

Limits: 1–500 characters, 0.1–60 seconds, speaker 0 or 1. Paid requests require `mode: "openrouter"`, the current `model` and `confirmPaid: true`. The response includes `id`, `cached`, `mime`, base64 `audio`, and `timing`. Word intervals (`start`, `end`) and mouth changes (`at`, `shape`) use script seconds. These are **estimates** based on text positions and spelling, not measured phonemes. The player scales them to the decoded clip length and follows seeks.

Each generated clip and its timing are stored together under `voice-cache/` in the network data directory. The versioned cache key covers mode, trimmed text, duration, speaker and provider parameters. Identical concurrent requests share a render within one process. Editing a duration or changing a voice can cause a new billable request. Files contain audio and script words; protect this directory. There is no automatic eviction. Stop the server and remove cache files to reclaim space.

Verify locally with `node --test tests/audio.test.mjs`. The provider tests use an injected in-memory response and temporary storage.
