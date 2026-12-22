# AssetRizz Shorts Studio

A modular, plugin-extensible, collaborative 2D animated-shorts playground. It stages stories with [mojomast/assetrizz](https://github.com/mojomast/assetrizz): 1,932 riggable characters, 580 accessories, 359 clothing packs, and 14,641 static 2D assets.

The studio listens on port **8795** and stores runtime state in its own `DATA_DIR`.

## RizzTV — local television production

Use Node 22, run `npm ci` for headless graphics, then `npm start`. FFmpeg and FFprobe on PATH enable MP4 export. The editor, viewer and silent programming need no AI accounts, speech models or AssetRizz checkout.

1. Open [TV Producer](http://127.0.0.1:8795/produce.html). Select **New episode**, choose a recipe, edit the cast and dialogue, expand Performance, and scrub the shot plan. Save before switching workspaces.
2. Use **Stations & playlists** to select a station or create one. Choose a logo, name and color; add saved shows, order the loop and save. Enabled stations run on the local clock.
3. Open the [Control room](http://127.0.0.1:8795/control.html). Choose an episode and station to export a storyboard, SRT or MP4. **Take now** restarts that station with the selected episode first. Camera, Graphics, Sound and Editorial edit saved programs. Refresh inventory after working in another tab.
4. [Watch locally](http://127.0.0.1:8795/watch.html). For a separate viewer-only listener start with `VIEWER_PORT=8796 npm start`, then open `http://127.0.0.1:8796/`. The original operator port is a trusted private workspace; never forward it to viewers. No public output starts.
5. Under **Continuity**, propose events for two different episodes. In **Audience** open a poll with those episodes. Vote from Watch. Close the poll and refresh Continuity to see the winning events.

The TV producer uses an original, two-performer canvas format; the original [Shorts Studio](http://127.0.0.1:8795/) remains available for free staging and AssetRizz rigs. See [operator and agent API](docs/network.md), [program ledger](docs/program.md), [visual checks](docs/visual-review.md), [soak results](docs/soak.md), [production automation](docs/factory.md), [season templates](docs/season.md), [audio](docs/audio.md) and [rendering](docs/render.md).

![TV Producer editing an episode](docs/producer.jpg)

## Quickstart

Requires Node 20+ (developed on Node 22). The core server has no mandatory npm dependencies.

```bash
git clone <repo-url> assetrizz-shorts
cd assetrizz-shorts
cp .env.example .env
# optional: configure a provider for the Director
PORT=8795 HOSTS=127.0.0.1 node server.mjs
```

Open http://127.0.0.1:8795

Click **+ New Short** to start from a template (*Blank Stage*, *2-Character Dialogue*, *Solo Monologue*, *Action Beat*, *9:16 Vertical Short*), or open a built-in demo. Drag characters from the Cast browser onto the canvas, then ask the Director to write, animate, and revise.

Two built-in shorts play immediately, even with no API key:

- **16:9** `The Last Pastry` — forest comedy with walk-ins, push-in, shout bubble, iris transition
- **9:16** `Night Shift Lantern` — vertical night-town short with follow camera, JRPG box, neon bubble

The model picker groups models by provider and marks which providers are ready. Keys can come from the environment, `.env`, or the Settings modal. The server never returns a stored key in plaintext.

Default temperature is **0.7**. Models marked `temp: false` never receive a temperature field.

## Providers

Set any of these in the environment or `.env`. You can also paste a key in **Settings**; that value is stored in `DATA_DIR/settings.json` and is returned only as `{ configured, hint }`.

| Provider | Variables | Endpoint |
|---|---|---|
| OpenAI | `OPENAI_API_KEY`, optional `OPENAI_BASE_URL` (default `https://api.openai.com/v1`) | Chat Completions |
| Anthropic | `ANTHROPIC_API_KEY` | Messages API, `anthropic-version: 2023-06-01` |
| xAI / Grok | `XAI_API_KEY` | `https://api.x.ai/v1/chat/completions` |
| OpenRouter | `OPENROUTER_API_KEY` | `https://openrouter.ai/api/v1/chat/completions` |
| Google Gemini | `GEMINI_API_KEY` | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| Ollama / Local | `OLLAMA_BASE_URL` (default `http://127.0.0.1:11434/v1`) | OpenAI-compatible Chat Completions, no key required |
| OpenCode Go | `OPENCODE_GO_NEW_KEY` or `OPENCODE_GO_API_KEY` or `OPENCODE_API_KEY` | 16 models across Chat Completions, Responses, and Messages |
| Custom OpenAI-compatible | `CUSTOM_OPENAI_BASE_URL`, optional `CUSTOM_OPENAI_API_KEY`, `CUSTOM_OPENAI_MODEL` or `CUSTOM_OPENAI_MODELS` | `{base}/chat/completions` |

### OpenAI

```bash
OPENAI_API_KEY=your-key
# OPENAI_BASE_URL=https://api.openai.com/v1
```

### Anthropic

```bash
ANTHROPIC_API_KEY=your-key
```

### xAI / Grok

```bash
XAI_API_KEY=your-key
```

### OpenRouter

```bash
OPENROUTER_API_KEY=your-key
```

### Google Gemini

```bash
GEMINI_API_KEY=your-key
```

### Ollama

Install Ollama, pull a model, and leave the studio pointed at the local server:

```bash
ollama pull llama3.2
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1 node server.mjs
```

If Ollama is running, the picker lists the models reported by `/api/tags`.

### OpenCode Go

```bash
OPENCODE_GO_NEW_KEY=your-key
```

The 16 live-tested models keep their original wire formats (`cc`, `resp`, `msg`) and `temp: false` guards.

### Custom OpenAI-compatible API

Environment:

```bash
CUSTOM_OPENAI_BASE_URL=https://llm.example/v1
CUSTOM_OPENAI_API_KEY=optional-key
CUSTOM_OPENAI_MODEL=my-model
# or CUSTOM_OPENAI_MODELS=my-model,other-model
```

Or open **Settings** and add an endpoint with a base URL, one or more model IDs, an optional API key, and optional custom headers.

Plugins can add more providers with `api.registerProvider(...)`. See [PLUGINS.md](PLUGINS.md).

## Useful endpoints

| Path | Purpose |
|---|---|
| `GET /api/health` | Liveness, masked provider status, plugin count, asset stats |
| `GET /api/models` | Models grouped by provider, with configured flags and no secrets |
| `GET /api/settings` | Studio settings with masked keys only |
| `GET /api/plugins` | Enabled plugin manifests + compiled registry |
| `GET /api/templates` | Starter short templates |
| `GET /api/assets/characters` | Riggable catalog or `?q=` search |
| `GET /api/assets/sprites?q=` | Static 2D asset search |
| `GET /assets/rizz/<path>` | Same-origin asset proxy with disk cache |
| `GET /api/rooms/:id` | Collaboration room snapshot |
| `GET /api/rooms/:id/events` | SSE room stream |
| `WS /api/rooms/:id/ws` | WebSocket room relay |

Asset proxy sources:

- GitHub Pages `https://mojomast.github.io/assetrizz/` for catalog, rigs, accessories, clothing, shared animations
- `https://raw.githubusercontent.com/mojomast/assetrizz/main/` for the 14,641 static files (jsDelivr 403s on this repo)

Optional pin: `ASSETRIZZ_SHA=<commit>` for reproducible static exports.

## Directing the stage

Every configured model drives the canvas through tagged blocks (no native tool-calling required):

```xml
<stage_action>{"op":"set_dialogue","id":"d_mara1","text":"Wait!"}</stage_action>
<stage_query>{"op":"search_assets","q":"forest night","category":"backgrounds"}</stage_query>
<stage_script mode="replace">{ ...project JSON... }</stage_script>
<memory_update mode="append">- recurring cast note</memory_update>
```

Blocks are hidden from chat, applied live, grouped into one undo step, and repaired once if validation fails.

## Tests

```bash
npm test
```

Covers the scene reducer, starter templates, live Director stage snapshots, multi-tag SSE parser, plugin registry, viseme mapper, provider resolution, custom endpoints, key masking, and `temp: false` guards.

## Deploy

Copy this folder to a host, for example `/home/your-user/assetrizz-shorts`, then install the user unit in `deploy/assetrizz-shorts.service`:

```bash
mkdir -p ~/.config/systemd/user
cp deploy/assetrizz-shorts.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now assetrizz-shorts.service
```

The unit listens on **8795**, writes to `DATA_DIR`, and reads provider keys from the environment. Keep `.env` and `data/` off the public repo.

To reach the studio over Tailscale, bind the host's Tailscale address as well as localhost:

```bash
HOSTS=127.0.0.1,<your-tailscale-ip> PORT=8795 node server.mjs
```

Replace `<your-tailscale-ip>` with the address shown by `tailscale ip -4`. Do not commit real addresses or keys.

## Plugins

Built-in features ship as plugins under `plugins/` and use the same `registerPlugin(api)` surface as third-party ones. See [PLUGINS.md](PLUGINS.md). The drop-in example is `plugins/example-neon/`.

## License

MIT. See [LICENSE](LICENSE).
