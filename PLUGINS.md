# Writing AssetRizz Shorts plugins

Plugins are trusted local code. Drop a folder into `plugins/`, enable it in `plugins.enabled.json`, and restart the server. Core files stay untouched.

## Layout

```
plugins/my-plugin/
  plugin.json      # required manifest
  client.mjs       # browser registerPlugin(api)
  server.mjs       # optional Node registerPlugin(api)
  assets/          # optional static files, served at /plugins/my-plugin/assets/...
```

`plugin.json`:

```json
{
  "id": "my-plugin",
  "name": "My plugin",
  "version": "1.0.0",
  "apiVersion": 1,
  "client": "client.mjs",
  "server": "server.mjs",
  "depends": ["bubbles-classic"],
  "description": "What this adds"
}
```

Enable it:

```json
{
  "plugins": ["bubbles-classic", "my-plugin"],
  "config": { "my-plugin": { "glow": true } }
}
```

The server topologically sorts by `depends`, imports `server.mjs`, and serves `client.mjs`. The browser fetches `GET /api/plugins` and loads the same set.

## `registerPlugin(api)`

```js
export default function registerPlugin(api) {
  api.manifest;   // parsed plugin.json
  api.config;     // per-plugin config
  api.extras;     // server: { assets, applyOp, loadProject, saveProject }

  api.registerAssetSource({ id, kinds, search, resolve, thumbnail });
  api.registerBubbleStyle({ id, label, draw, measure, promptSnippet });
  api.registerTextAnimator({ id, apply });
  api.registerTransition({ id, label, durationDefault, render });
  api.registerCameraMove({ id, evaluate });
  api.registerScreenFX({ id, phase, render });
  api.registerMotion({ id, kind, evaluate });
  api.registerAgentAction({ name, description, schema, examples, apply, promptSnippet });
  api.registerExporter({ id, label, ext, mime, available, export });
  api.registerPanel({ id, title, mount, location });
  api.registerTransport({ id, connect });
  api.registerProvider({ id, name, wire, envKeys, defaultBaseUrl, models }); // server only
  api.registerRoute("GET", "/api/x/...", handler); // server only
  api.registerTag("my_block");
  api.on("onAfterOp", (op, project) => {});
}
```

Lifecycle hooks: `onBoot`, `onProjectLoad`, `onBeforeOp`, `onAfterOp`, `onEvaluate`, `onBeforeRenderFrame`, `onAfterRenderFrame`, `onPromptBuild`, `onAgentBlock`, `onExportStart`, `onExportProgress`, `onExportEnd`, `onRoomJoin`.

## LLM providers

Server plugins can add a provider without changing core files:

```js
api.registerProvider({
  id: "acme",
  name: "Acme",
  wire: "cc",
  keyEnv: "ACME_API_KEY",
  defaultBaseUrl: "https://llm.acme.example/v1",
  models: [{ id: "acme-director", name: "Acme Director", temp: true }],
});
```

`wire` is `cc` (Chat Completions), `resp` (Responses), or `msg` (Anthropic Messages). The picker groups the new models under the provider name and shows whether the key is configured. Keys are never sent back to the browser.

## Agent actions become prompt text

Every `registerAgentAction` is compiled into the director system prompt. Adding a plugin automatically teaches the model the new verb. Actions should address entities by stable id and go through the same reducer as UI edits.

## Example: neon bubble + action

See `plugins/example-neon/`. It registers:

- bubble style `neon`
- transition `sparkle_flash`
- agent action `neon_line`

After enabling it, Inspect prompt lists `neon_line` under Stage actions. A reply can say:

```xml
<stage_action>{"op":"neon_line","beat":"nb4","speaker":"a_bot","text":"Glow up."}</stage_action>
```

## Built-in plugins

| Id | Role |
|---|---|
| `assetrizz-rigs` | Characters, accessories, clothing |
| `assetrizz-static` | 14,641 sprites / backgrounds |
| `uploads` | Project image/audio uploads |
| `bubbles-classic` | Speech, thought, shout, whisper, narration, JRPG |
| `kinetic-text` | Typewriter, wave, shake, emphasis |
| `transitions-core` | Cut, fade, wipe, iris, whip, comic panel |
| `camera-core` | Pan, zoom, dolly, follow, shake, Dutch tilt |
| `screen-fx` | Vignette, spotlight, speed lines, letterbox |
| `motions-core` | Idle/walk/wave/speaking/typing plus hop/bounce |
| `actions-core` | v1 stage action catalog |
| `export-webcodecs` | Mediabunny MP4/WebM + MediaRecorder fallback |
| `export-portable` | JSON, HTML player, storyboard PNG |
| `collab-relay` | WebSocket/SSE room transport (Yjs can replace it) |
| `example-neon` | Drop-in authoring sample |
| `studio-authoring` | Templates, placement/edit verbs, live stage snapshot notes |
