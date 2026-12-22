# Create with Director — conversational workspace UX

Status: implemented on branch `studio/conv-ui` (base `d476aa9`) for the conversational Director release.
Owner: workspace UX (`public/create.html`, `public/create.css`, `public/create.mjs`, minimal entry links, `scripts/accept-create-ui.mjs`, this doc).

`/create.html` is the single-screen conversational workspace branded **AssetRizz · RizzTV Studio** with the title **Create with Director**. It talks only to the HTTP API in `docs/conversational-release.md`; it never calls a model, speech provider, or the engine directly. Voice synthesis stays off.

## Files

| File | Purpose |
| --- | --- |
| `public/create.html` | Workspace markup: header, setup banner, chat panel, stage (preview, storyboard, timeline, scene details, cast), side panel (progress, export, versions, assets, advanced), setup dialog. |
| `public/create.css` | Dark RizzTV theme, grid layout, responsive breakpoints, focus rings, reduced-motion support. |
| `public/create.mjs` | Controller: API calls, polling, client-side canvas preview (`drawFrame`), storyboard/timeline, setup modal, export, versions. |
| `public/index.html` | Additive topbar link `#createLink` → `/create.html` (Studio). |
| `public/produce.html` | Additive first nav link `#createLink` → `/create.html` (TV Producer). No existing id/control changed. |
| `public/control.html` | Additive header link → `/create.html` (Control room). |
| `scripts/accept-create-ui.mjs` | Playwright acceptance against an in-process stub server that serves the real static UI and mocks every API route. |
| `cache/create-ui/` | Test output (gitignored): `report.json`, screenshots. |

## UX structure

```
┌ Header: brand "Create with Director" │ Quick Create / Collaborative / Full Control │ Project select · + New project · Configure model (dot) ┐
├ Subbar: mode explanation (aria-live)                                         Studio · Producer · Watch links ┤
├ Setup banner (only when no model is ready, or when the demo writer is active)                                  ┤
├──────────────────────────────┬──────────────────────────────────────────────┬───────────────────────────────────┤
│ Director chat (356 px)       │ Stage (1fr)                                  │ Side (340 px)                     │
│  model/config summary, pill  │  Live canvas preview (16:9) + MP4 <video>    │  Production progress: status pill,│
│  messages (aria-live log)    │  Transport: play, prev/next scene, time,     │   latest message, stage list,     │
│  welcome + example chips     │   scrub, Sound off/on, fullscreen            │   error box (Retry / Resume),     │
│  context chips (character/   │  Title + scene/runtime/revision meta         │   poll note, activity feed        │
│   scene/asset) with remove   │  Storyboard strip (frame.png thumbnails)     │  Export: preset, fps, Preview     │
│  checkpoint box (Approve /   │  Timeline of scenes with playhead + cue ticks│   clip, Render MP4, render list   │
│   Request changes / Skip)    │  Selected scene details (lines, tags)        │   with progress/download/verify,  │
│  composer + Enter hint       │  Character cards (name/role/description/rig) │   captions, package, advanced     │
│  Stop while running          │                                              │   editor link, optional schedule  │
│  Undo Redo Save version      │                                              │  Versions: label input, list,     │
│  Duplicate Variation         │                                              │   restore; Assets; usage line;    │
│                              │                                              │  Advanced (collapsed <details>)   │
└──────────────────────────────┴──────────────────────────────────────────────┴───────────────────────────────────┘
```

### Modes

- Segmented `role="radiogroup"` with roving tabindex and Arrow/Home/End keys. Each mode shows a one-line explanation in `#modeHelp`.
- Changing mode while a project is open calls `PATCH /api/creative/projects/:id {mode}`; the server response (including auto-approval of a pending checkpoint when switching to `quick`) is applied as-is.
- Mode for new projects follows the selector. `project.mode` from the server always wins when a project loads.

### Conversation panel

- Welcome empty state with five original example prompt chips: sci-fi comedy astronauts / Moon for sale & HOA fees, library mystery (self-returning book), pizza driver vs. turtle cartoon, "Surprise me — you decide", break-room fridge mockumentary. Clicking a chip sends it.
- Composer: `Enter` sends, `Ctrl+Enter` / `Cmd+Enter` also sends, `Shift+Enter` inserts a newline. Disabled only while a request is in flight. `#stopBtn` is visible while the project/job is queued or running and calls `POST .../cancel`.
- Context chips: clicking a storyboard card (attaches the scene and jumps the preview), a character card, or an asset card attaches it; chips are removed with their `×` button. Attached context is sent as `selection: {characters:[], scenes:[], assets:[]}` with the next message and cleared once the message is accepted.
- Checkpoint box appears when `project.status === 'awaiting_checkpoint'` (or `job.status` is). It names the pending checkpoint from `checkpoints.enabled/state`, explains what is being approved, and offers **Approve & continue**, **Request changes** (needs feedback text; keeps the checkpoint open with `action:"change"`), and **Skip**. All three post to `POST .../checkpoint`.
- Toolbar: Undo / Redo (`POST .../undo|redo`), Save version (`POST .../versions`), Duplicate and Variation (`POST .../duplicate {variation:false|true}`).

### Live preview

- The canvas (`#previewCanvas`, 1280×720 buffer) is drawn with `drawFrame(ctx, episode, station, t)` dynamically imported from `/core/tv-frame.mjs`, exactly like `watch.mjs`/`produce.mjs`. The station is a safe constant `{id:'create-studio', name:'RizzTV Create', number:'01', logo:'RZ', accent:'#f7b93e', enabled:true, start, playlist:[]}`. `ensureCast`/rig loading is whatever `drawFrame` already performs; episodes with `rig:null` fall back to the built-in presenter artwork (verified in the acceptance screenshot).
- Fallback: if the 2D context is unavailable, the module fails to load, or `drawFrame` throws, the canvas is replaced by `#frameFallback` (`GET .../frame.png?t=…&rev=…`), refreshed at most twice a second. The renderer import is asynchronous, so an episode that arrives before the module resolves is simply drawn when the module is ready instead of being marked failed.
- Transport: play/pause (`▶`/`⏸`, aria-label swaps), previous/next scene, `m:ss / m:ss` time, range scrub (0.01 s steps, disabled until an episode exists), fullscreen (`#screen.requestFullscreen()`), and a Sound toggle that is **off by default**. Turning sound on is a user gesture; only then is `/core/tv-audio.mjs` imported and `syncAudio` / `syncSoundCues(…, {station})` called for the episode while playing. Voice is never requested; the button title says voice synthesis stays off.
- When a finished `final`/`export` render exists (`project.renders` newest done), the newest one is shown automatically in `#renderVideo` (`src = r.url || /api/creative/projects/:id/media/:renderId`) with the preview badge switching to `MP4 EXPORT`; the Export list offers **Show live preview / Show MP4 in preview**. If the browser cannot load/decode the file, the UI returns to the live canvas and keeps the download link (the acceptance stub's MP4 is intentionally not a real video, so the fallback path is exercised).
- The playhead follows playback, scene highlight follows the current scene while playing, and `#dialogueLive` (`.srOnly`, `aria-live="off"`) mirrors the current spoken line for assistive tech.

### Storyboard, timeline, scene details, cast, assets

- Storyboard cards come from the episode's scene order/timing. Thumbnails use `GET /api/creative/projects/:id/frame.png?t=<scene midpoint>&sceneId=<id>&rev=<revision>`; a failed image is removed and a film-icon placeholder remains. Cards show index, duration, title, location and line count; the selected card is outlined and `aria-pressed="true"`.
- Timeline blocks are proportional to scene duration with start time and length; cue ticks come from `episode.cues` (`at`) and `episode.soundCues` (`start`). Clicking a block jumps the preview to the scene start and selects it without attaching context. `#timelinePlayhead` is positioned by `player.t / total`.
- Selected scene details merge episode timing/lines with `creative.screenplay.scenes` / `creative.outline.scenes` by id (or index when ids are absent): title, location, lighting, start–end, summary/description, speaker-labelled lines with durations, and cast tags.
- Character cards read `creative.characters` (fallbacks: `creative.cast`, `episode.stage.actors`) and show monogram or thumbnail (`thumbnail|portrait|image|avatar`), name, role, description and rig label (`rig.name|base|id`).
- Asset cards read `creative.resources` (array, map, or `{props:[…]}`), `creative.assets`, `creative.props` and show kind badge, optional preview image (`previewUrl|thumbnail|image|url`), name and description.

### Progress, errors, recovery, polling

- Stage list renders `project.stages` (title or a friendly name for the documented stage ids, status icon, note, attempt count when > 1; `role="listitem"`). The latest meaningful message is the last activity event with a message, falling back to a status sentence.
- Errors: when `project.status` is `failed`, `interrupted`, or `cancelled`, `#errorBox` (`role="alert"`) shows `lastError` / failed-stage error (or a status explanation) with **Retry <stage>** (`POST .../retry {stage}`) and **Resume** (`POST .../resume`). A recovered `interrupted` project gets the Resume button; completed stages are never discarded by the UI.
- Polling: while the job is queued/running or any render is queued/running, `GET /api/creative/projects/:id?sinceActivity=<lastSeq>` is polled (≈550 ms for jobs, ≈900 ms for renders). Responses may be `{project, activity}` or a plain project; both are handled. After the job stops being active, one full `GET` refreshes the project and the project list. Snapshots older than the one on screen (`updatedAt` older) are ignored so a slow in-flight poll cannot roll the UI back.
- On poll failure the note "Connection problem while checking progress…" appears with a **Refresh now** button and backoff retries (max 5 s). There is no permanent, unexplained spinner: every stage row resolves to a status or an error with actions.
- Reload persistence: the last opened project id is remembered in `localStorage` (`create.lastProject`); on load the project list is fetched and that project (or the newest) is opened. An interrupted/running project resumes polling and shows recovery controls.

### Export panel

- Preset select (`720p`, `1080p`, `vertical`, `square`) and FPS select (`12`, `24`, `30`).
- **Preview clip** → `POST .../render {kind:"preview", preset:"720p", fps:12}`; **Render MP4** → `POST .../render {kind:"export", preset, fps}`. Both require an episode and are disabled while a job runs (MP4 also while another render is active).
- Render list shows kind, status pill, options, progress bar (`role="progressbar"`, `progress` normalized whether 0–1 or 0–100), failure message, and for done renders: **Download MP4** (`r.url` or `/api/creative/projects/:id/media/:renderId` with `download`), **Open preview** (preview clips), **Show live preview / Show MP4 in preview**, and a verification summary derived tolerantly from `r.manifest` (`duration|durationSeconds`, `audio|hasAudio|audioCodec`, `sha256|sha|file.sha256`, `verified`).
- Links: Captions SRT (`/captions.srt`), Project package (`/package`), Open in advanced editor (`/produce.html?episodeId=<episodeId>`). Disabled links have `aria-disabled="true"`, `tabindex="-1"` and no navigation.
- Optional schedule: `GET /api/tv` supplies enabled stations; when any exist, a station select and **Add to schedule** (`POST .../schedule {stationId, action:"add"}`) are shown. The row is hidden when no stations are available or `/api/tv` fails.

### Versions, assets, usage, advanced

- Versions list ascending from `project.versions` with `versionIndex` marked **Current**. Other rows have **Restore**, which steps `POST .../undo` or `.../redo` until the chosen index is current (bounded to 40 calls). `#versionLabel` + **Save version** (also in the composer toolbar) posts `{label}`; the response may be a project, `{project}` or `{version}`.
- Usage line: model (or "Built-in demo writer (mock)"), provider call count, tokens in/out and estimated cost from `project.usage`.
- Advanced `<details>` is collapsed by default: provider routing JSON, budgets list, stage details JSON, last 20 activity events as JSON, and a raw `/api/tv` network JSON link.

## Setup flow and provider configuration

Data sources: `GET /api/creative/providers` (models with `configured`, `price`, `features`, `recommended`; providers; `default`; `selected`) with fallback to `GET /api/models`, plus `GET /api/settings`. If the creative payload omits provider `configured`, the matching `settings.providers` entry is used; if a model omits `configured`, its provider's status decides.

Effective writer resolution (in order):

1. `project.provider.kind === "mock"` → **Built-in demo writer (mock)** for this project.
2. No project provider kind yet and the saved choice (`localStorage create.providerChoice`) is `{kind:"mock"}` → mock.
3. Otherwise a model: `project.provider.model` (if kind `model`) → saved model choice → `settings.model` → `providers.selected` → `providers.default`. It is *ready* when the catalog lists it and it is configured.

Banner states (`#setupBanner`):

- **No model ready** (amber): "No AI model is configured yet. Pick a model and paste a key, or try the built-in demo writer — it is always labelled mock." Buttons: **Configure model**, **Try with built-in demo writer (no AI model)**.
- **Mock active** (violet `.mock`): "Demo writer (mock) is active — a deterministic offline writer, labelled mock everywhere. No AI model is being called." Button: **Configure model**. The preview badge `DEMO WRITER · MOCK`, chat summary and usage line repeat the label.
- Hidden when a real model is ready; the Configure button dot turns green (amber/red when not ready, violet for mock).

Sending while no writer is ready never falls back to mock: the composer opens the setup dialog with guidance. Choosing the demo writer is always an explicit click (`#bannerMockBtn` or `#useMockBtn`), which stores the choice, PATCHes the open project to `{provider:{kind:"mock"}}`, and re-renders. Saving a real model PATCHes the open project to `{provider:{kind:"model", model}}`.

Setup modal (`<dialog id="setupDialog">`, native showModal, Esc/backdrop/✕ close):

- **Status line** shows the current writer/model readiness.
- **Demo writer section** repeats the explicit "Try with built-in demo writer (no AI model)" option.
- **Use an AI model**: Provider select (models grouped by provider, configured marker), Model select (name, ★ recommended, price, "needs key" marker), live info line (Configured and ready / Needs an API key · provider · price · structured output ✓/–, tool calls ✓/–, vision ✓/–, context Nk tokens · Recommended), password API-key input (never pre-filled), optional Base URL override, **Test readiness** and **Save & use this model**.
  - Save → `PUT /api/settings {model, providerKeys:{<provider>:key}, providerBaseUrls:{<provider>:base}}` (only non-empty values), clears key fields, re-fetches catalog + settings. If the model is now configured it becomes the active model and the open project is PATCHed; otherwise the dialog explains what is still missing and stays open.
  - Test readiness re-fetches `/api/settings` + provider catalog and reports the configured state (it does not make a billable provider call). Keys are never displayed back.
- **Custom OpenAI-compatible endpoint**: name, base URL, comma-separated model IDs, optional key → `PUT /api/settings {customEndpoints:[…existing public entries, new {id:"ep_…", …}]}` (existing masked `apiKey`/`headers` values are sent back unchanged; `lib/providers.mjs` `keepOrReplaceSecret` keeps the stored secrets), then the first `custom-<id>:<model>` is selected as the active model. URL/name/model validation errors are shown inline.
- After saving, the key inputs are cleared and the modal's DOM/text is checked to never contain the pasted secret.

## API calls used

| UI action | Request |
| --- | --- |
| Load model catalog / settings | `GET /api/creative/providers` (fallback `GET /api/models`), `GET /api/settings` |
| Load stations for optional schedule | `GET /api/tv` |
| Project list / open | `GET /api/creative/projects`, `GET /api/creative/projects/:id` |
| Poll while running | `GET /api/creative/projects/:id?sinceActivity=N` |
| New project | `POST /api/creative/projects {mode, provider?}` |
| Send / revise / steer | `POST /api/creative/projects/:id/messages {text, requestId, selection?}` |
| Mode / provider / title change | `PATCH /api/creative/projects/:id {mode?, provider?}` |
| Cancel / resume / retry | `POST .../cancel`, `POST .../resume`, `POST .../retry {stage?}` |
| Checkpoint | `POST .../checkpoint {id, action, feedback?}` |
| Undo / redo / save version | `POST .../undo`, `POST .../redo`, `POST .../versions {label}` |
| Duplicate / variation | `POST .../duplicate {variation}` |
| Render | `POST .../render {kind, preset?, fps?}` |
| Thumbnails / fallback frame | `GET .../frame.png?t=…&sceneId=…&rev=…` |
| Schedule | `POST .../schedule {stationId, action:"add"}` |
| Save settings | `PUT /api/settings` |
| Links | `GET .../captions.srt`, `GET .../package`, `GET .../media/:renderId` (`<a>`/`<video>`) |

## Accessibility

- Landmarks: `header`, `main` (chat `section`, stage `section`, side `aside`), named `section`/`div` blocks via `aria-labelledby`/`aria-label`.
- Semantic native `<button>`s everywhere (including mode radios via `role="radio"` + `aria-checked` + roving tabindex and Arrow/Home/End handling); links are real `<a>`s; the modal is a native `<dialog>` with `aria-labelledby`.
- Labels: every select/input/textarea has a visible label or `.srOnly` `<label for>`; icon-only buttons carry `aria-label` + `title` (play/pause label swaps, prev/next scene, fullscreen, chip remove, setup close).
- Live regions: conversation log (`role="log" aria-live="polite"`), latest progress message, project/chat status pills, checkpoint box (`aria-live="assertive"`), toast (`role="status"`), setup status/messages, poll note. Progress bars expose `role="progressbar"` + values. Error box is `role="alert"`.
- Focus: `:focus-visible` 2px `--ring` outline with offset on all interactive elements including summary/tabindex; skip link to the composer; disabled links removed from tab order.
- Scene/cast/asset cards use `aria-pressed` to expose attachment state; stage rows include an `.srOnly` status suffix.
- `prefers-reduced-motion` disables the running-stage pulse and transitions; the canvas only animates while the user plays it (it does not autoplay).
- Color is never the only signal: stage rows pair colour with ✓ ● ✕ – ○ ↺ glyphs; checkpoints/badges carry text.

## Responsive evidence

- `> 1260px`: three columns (chat 356 px, stage `minmax(0,1fr)`, side 340 px); page fills the viewport, each column scrolls independently (`min-height:0`, `min-width:0`, `overflow-y:auto`).
- `901–1260px` (covers 1024×768): two columns (chat 300 px, stage) with the side panel below the stage in the right column; the chat column is sticky; the page scrolls vertically. Topbar wraps (project bar drops to a second row at 1024).
- `≤ 900px`: single column, stacked chat → stage → side; mode switch takes a full row; transport wraps; `≤ 520px` cast cards and scene/stage details go single-column.
- The acceptance script measures `document.documentElement.scrollWidth` and all unclipped element rectangles: no horizontal overflow at 1366×768, 1024×768, or 390×844, and confirms the stacked order on mobile.

## Acceptance test

Command (from the worktree root):

```powershell
node scripts/accept-create-ui.mjs
```

- Uses `scripts/playwright-module.mjs` with `PLAYWRIGHT_MODULE` / `CHROMIUM_PATH` if set, otherwise the existing Playwright install under `C:\Users\kyle\projects\studio\assetrizz-shorts-studio\data\verify` and `data\browsers\chromium_headless_shell-1260`.
- `scripts/accept-create-ui.mjs` starts a throwaway HTTP server on `127.0.0.1:0` that serves the real files (`public/`, `public/core/`, `lib/`) and mocks `/api/creative/*`, `/api/settings`, `/api/models`, `/api/tv`, `/api/health`. All other origins are blocked with `page.route`. No engine modules, server process, network, or paid calls are involved. The stub advances production/render ticks every 110 ms so stages and progress bars are observable.
- Output: `cache/create-ui/report.json` (gitignored) and screenshots.

Latest result: **all checks passed in ~17–18 s** (10 groups, no console errors, no page errors, no failed responses, no external requests).

Groups exercised:

1. Empty state: `<h1>Create with Director</h1>`, no projects, setup banner text, "Try with built-in demo writer (no AI model)" button, ≥ 4 original example chips (astronauts / library / pizza-turtle / surprise me).
2. Banner → explicit mock writer: banner gets the violet mock state, `#mockBadge` visible, chat model summary mentions mock.
3. Example prompt → NEW project with mock provider → running stage rows (`data-status="running"`), meaningful latest message, Stop button visible, user bubble → completed; Stop hides, error box hidden, assistant message present, mock labelling retained.
4. Canvas drawn by `/core/tv-frame.mjs` (sampled pixels contain many distinct colours, no fallback), title/meta, play advances the clock and pause stops it, sound toggles on/off only after a click (default off), scrub to 4 s moves the timeline playhead, 2 storyboard cards with `frame.png` thumbnails, scene selection → details + context chip, 3 character cards with roles/rig labels + attach, asset card + attach + chip remove, timeline click jumps the preview, usage line mentions mock, Advanced collapsed.
5. Revision "Make the ending funnier" → new episode revision, assistant summarises the change, 2 versions; save named version ("Director's cut") → 3 versions, input cleared; Undo → revision, Undo → original draft (Undo disabled, Redo enabled), Redo → revision, per-row Restore → newest version, scene 2 shows "(Funnier Cut)".
6. Export panel: links (`captions.srt`, `package`, `/produce.html?episodeId=ep-…`); Render MP4 with `1080p`/`24 fps` → render record reaches `done` with verification summary (duration, audio, sha256), Download link to `…/media/rr-N`, GET media returns 200 `video/mp4`; Preview clip render completes; schedule row from `/api/tv`, add to station → toast.
7. Reload: same project restored, 2 storyboard cards, 3 characters, 3 versions, renders, 2 user messages, mock banner/badge, canvas redrawn opaque (no video-fallback regression).
8. Mode switch: Collaborative via click (toast + help text), new project inherits it, "Surprise me" pauses at the Concept checkpoint (`awaiting_checkpoint`, checkpoint box), Request changes with feedback keeps the checkpoint and records the feedback, Approve continues, Stop → `cancelled` + error box Resume → completes; Full Control via click → new project pauses → keyboard ArrowLeft twice to Quick Create auto-approves and completes.
9. Setup modal: status shows mock state, provider/model selects, needs-key + capability text, Test readiness message, paste key + base URL → Save → `PUT /api/settings` → "Using GPT-6.3 Astra", model summary updates, banner hides, mock badge hides; reopening shows the key input empty, the dialog DOM and page text do not contain the pasted secret, model info/status show ready; custom endpoint form rejects a non-http URL; close.
10. Responsive: rich project (episode, characters, renders, versions) at 1366×768, 1024×768, 390×844 — no horizontal overflow; mobile stack order; final issue list empty.

### Screenshots (`cache/create-ui/`, gitignored)

| File | Shows |
| --- | --- |
| `01-running-1366.png` | Empty preview stage with "Lights, camera, action…" placeholder, running stage list, activity feed, Stop button, mock badge/banner while producing. |
| `02-workspace-1366.png` | Completed workspace at 1366×768: canvas preview with live presenters, transport, storyboard, chat with revision, progress + activity, mock banner. |
| `03-setup-modal.png` | Setup dialog: current mock status, demo-writer option, provider/model selects, needs-key + capability info, key/base URL fields, custom endpoint form. |
| `04-workspace-1024.png` | 1024×768 compact layout: chat left, stage right, topbar wrapped, no overflow. |
| `05-mobile-390.png` | 390×844 mobile stack (header, mode switch, banner, chat). |

## Limits and integration notes

- **Not run against the real engine endpoints in this worktree.** The base commit had no `server/conversation-*.mjs` routes; shapes are implemented from `docs/conversational-release.md`. The acceptance test proves the UI contract against the stub, not the engine.
- **Assumptions to reconcile with conv-core/conv-provider when integrating:**
  - `GET /api/creative/providers` is accepted as `{models, providers, default, selected}`; `providers[]` entries are assumed to look like `publicProviders` (`id,name,configured,keyRequired,hint,baseUrl,local,custom`). Missing provider data falls back to `settings.providers`.
  - Model ids are expected in `provider:model-id` form in `id`; `provider` may also be inferred from the id prefix.
  - `PATCH .../provider` with `{kind:"model", model}` for a configured model is expected to succeed; if the server returns 422 the UI toast explains that the model was saved for new projects only.
  - `POST .../versions` response may be the full project or `{project}`; `POST .../duplicate` may return the project directly or `{project}`.
  - `project.episode` is expected in the `lib/network.mjs` episode shape. Stage episodes (`episode.stage.scenes/actors`, `lines[].sceneId/actorId/speaker`) are the primary path; legacy non-stage episodes degrade to a single "Scene 1" timeline entry.
  - `frame.png` thumbnails request both `t` (computed scene midpoint) and `sceneId`; a 200 PNG is expected. Image failures degrade to a film icon; they are not surfaced as errors.
  - Render `progress` may be 0–1 or 0–100; `manifest` fields are read tolerantly (`duration|durationSeconds|episodeDuration`, `audio|hasAudio|audioCodec`, `sha256|sha|file.sha256|checksum`, `verified`).
  - The message `selection` payload is sent as `{characters:[…], scenes:[…], assets:[…]}`; the engine may ignore it or use it for scoping.
- **Demo writer:** never selected automatically. It is only activated by an explicit button click, is stored locally so reloads stay consistent, and the project records `provider.kind:"mock"` through the API. The banner, preview badge, chat summary and usage line all label it mock.
- **Sound:** only non-speech `syncAudio` / `syncSoundCues` are triggered, and only after the Sound button is pressed; there is no voice path or speech provider call.
- **Video vs canvas:** the `<video>` preview is shown for the newest done `final`/`export` render; if the file cannot be loaded in the browser the UI falls back to the canvas and keeps the download link. The acceptance stub serves placeholder MP4 bytes, so it exercises that fallback rather than real playback.
- **Not implemented (out of scope / not requested):** project rename/delete UI, render cancellation, schedule removal, library-save ("save to library") buttons, per-role routing/budget editing (shown read-only in Advanced), and drag-reordering. Schedule controls hide automatically when `/api/tv` has no stations.
- **Existing surfaces:** the only changes outside the new files are additive links (`#createLink` in Studio topbar and Producer nav, one header link in Control room). Existing ids, controls and acceptance selectors were not modified; the workspace does not load `server.mjs` helpers or touch any server/engine file.
