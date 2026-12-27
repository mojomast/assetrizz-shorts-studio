# AssetRizz Studio & RizzTV

**Describe an episode, direct the cast, and run a local television station.** AssetRizz Studio is a collaborative 2D animation editor. Its conversational **Create with Director** workspace turns an ordinary-language brief into an original, editable, playable animated episode — cast, sets, screenplay, blocking, camera, graphics, sound, previews and MP4 export. RizzTV adds repeatable show formats, scheduled channels and a separate viewer with audience voting. You can make and play an entire show without an AI account, a voice model or a streaming service.

[Quick start](#quick-start) · [Live control room](#watch-the-crew-build-it-live) · [Graphics](#broadcast-graphics) · [First broadcast](#your-first-broadcast) · [Studio tour](#studio-tour) · [Casting and animation](#cast-and-animate-an-assetrizz-character) · [Automation](#automation-and-agents) · [Export](#export-and-playout) · [Operator guide](docs/network.md)

![RizzTV playing a fictional Lantern Bay bulletin alongside the channel guide](docs/viewer.jpg)

*The viewer follows each station’s clock. Change channels, open the guide or vote on the next episode while the show plays.*

## Quick start

Use **Node.js 22.13+** and npm for the full application, including the built-in SQLite creative library. Install [FFmpeg](https://ffmpeg.org/download.html) and `ffprobe` on your `PATH` for MP4 export and local HLS. Browser editing and playback work without them.

```sh
git clone https://github.com/mojomast/assetrizz-shorts-studio.git
cd assetrizz-shorts-studio
npm ci
npm start
```

Open **[Create with Director](http://127.0.0.1:8795/create.html)** to make an episode by chatting, **[Live](http://127.0.0.1:8795/observatory.html)** to watch a crew build one in front of you, **[TV Producer](http://127.0.0.1:8795/produce.html)** to edit a show visually, **[RizzTV Theater](http://127.0.0.1:8795/rizztv.html)** for the Netflix-style movie and series browse/player, or **[Watch](http://127.0.0.1:8795/watch.html)** to see the sample network. The default address is `127.0.0.1:8795`. No `.env` file is needed for the built-in demo writer or the existing network.

The Netflix-style theater lives in this repository. Browse titles at `/rizztv.html`. Voiced playback needs the optional media bundle (`npm run fetch:rizztv-media`). Build a GitHub Pages site from `main` with `npm run build:rizztv-pages`. Details: [RizzTV theater](docs/rizztv-theater.md).

## Contribute a show, short, or commercial

New programmes ship as source in this repository so anyone can review and re-render them. Follow the content skill at [`skills/create-rizztv-content/SKILL.md`](skills/create-rizztv-content/SKILL.md) (also discovered from `.cursor/skills/`, `.claude/skills/`, and `.agents/skills/`). It covers format choice, story and captions, casting, graphics, sound, preview, git hygiene, `npm test`, and the pull request checklist. Human-oriented steps are in [`CONTRIBUTING.md`](CONTRIBUTING.md).

Commit scripts, manifests, tests, and lightweight assets. Leave rendered `.mp4` / `.wav` / `.mkv` files and secrets out of git.

## One studio, one shell

Open **[Home](http://127.0.0.1:8795/home.html)** to start in the unified RizzTV Studio. Every authoring page now shares one operator bar: **Home · Create · Library · Universe · Network · Settings · Live · Graphics**, plus a project/episode switcher, save status, background-job indicator, a persistent **Director** drawer and a **Watch** action.

- **Create** (`/create.html`) keeps the conversational Director, live preview, storyboard, timeline and exports, and adds a creative workspace rail for **Story · Stage · Animate · Camera · Sound · Graphics · Timeline · Preview · Publish** that preserves the active project and episode. Panels can be collapsed, resized and reset; layout choices are saved locally.
- **Publish** (`/publish.html` or the `Publish to RizzTV` link in Create) checks readiness and version facts, then adds an episode to a station playlist/rotation, plays it next, or schedules a timed one-time override or recurring weekly slot using the real network APIs and authoritative readback.
- **Network** (`/network.html`) groups stations, programming, production jobs, live control, audience summaries and operations into one workspace while preserving every advanced tool in the Control room and Ops console.
- **Universe** (`/universe.html`) exposes world-scoped characters, relationships, proposals, canon, knowledge and continuity; **Settings** (`/settings.html`) covers model/provider setup, model selection, Director preferences, audio/storage status, shortcuts and advanced links. Voice synthesis stays disabled.
- **Live** (`/observatory.html`) is the control room where a crew of specialists builds an episode while you watch and edit. Create links to it from the progress panel. [More below](#watch-the-crew-build-it-live)
- **Graphics** (`/graphics.html`) is a gallery of every on-screen graphic, playing over a real scene. [More below](#broadcast-graphics)
- **Library** keeps its full published/draft collection, capture, harvest, apply and Asset Forge requests under the shared shell and preserves the return path to the production you came from.
- **Watch** remains the separate audience experience and never loads the operator shell; the optional viewer-only listener still exposes only viewer files and audience APIs.

The shared context contract, design system, route registry and verification ledger live in [`docs/unification/`](docs/unification/README.md). Existing Studio, Producer, Stage, Motion, Timeline, Library and Control room deep links continue to work; the shared context is documented in [`docs/unification/routes.md`](docs/unification/routes.md).

## Create an episode by chatting with the Director

The primary product path is one screen: a conversation, a live production preview, and export.

1. Start the app (`npm start`), open [http://127.0.0.1:8795/](http://127.0.0.1:8795/) and click **Create with Director** (also linked from TV Producer and the Control room), or open `/create.html` directly.
2. Click **Configure model** and either:
   - choose a supported model/provider (OpenAI, Anthropic, OpenRouter, Google Gemini, xAI, OpenCode Go, local Ollama or a custom OpenAI-compatible endpoint), paste the provider key/server URL in the setup dialog and click **Save & use this model**. Keys stay on the server and are never echoed back; real model requests are billed by your provider and start only when you send a brief; or
   - click **Try with built-in demo writer (no AI model)** to explore offline with the deterministic mock writer. It is labelled **mock** or **Demo writer** in Create, Home and Publish and is not a language model.
3. Type an original brief, for example *"Make a five-minute animated comedy about two incompetent astronauts who accidentally sell Earth's moon to an intergalactic real estate agent. Give it a retro science-fiction aesthetic and dry humor."* Choose **Quick Create**, **Collaborative** (optional checkpoints) or **Full Control**, then send it. The Director asks no questionnaire by default; say "surprise me" or "you decide" for low-friction autonomy.
4. Watch meaningful progress — cast cards, scenes, storyboard thumbnails, assets and stage statuses appear as they are created. The episode preview plays in the browser as soon as the first scenes are built. Use **Stop** to cancel and **Resume/Retry** to continue from the last successful stage.
5. Keep talking: revise the episode ("make it funnier", "replace the second scene with a press conference", "make the villain more intimidating", "remove the background music", "preserve the original ending"), add or remove on-screen graphics ("add a breaking news banner in scene 2", "remove the ticker"), ask questions, say "undo that", or use **Undo/Redo**, named versions, **Duplicate**, and **Variation** (same cast/universe) or ask for a sequel.
6. Click a character or scene card to attach it as context for the next message. To edit manually, choose **Open in advanced editor** (Producer) or Stage/Timeline; edits are saved to the network and the next conversational revision preserves unaffected work and locked/protected tracks. Return to **Create with Director** to continue chatting.
7. Use **Preview clip** for a short MP4, **Render MP4** / Export for the full episode (720p default, 12 fps default), and download **Captions (SRT)** or the **Project package**. Scheduling to a station is optional. Close and reopen the browser or restart the server; the conversation, project, versions and renders are stored under `DATA_DIR/creative/projects`.

**What the Director checks.** Before it builds, it compares the script with your brief and sends anything missing to the head writer along with the writers' room notes. If something still could not be met, the final message says so. It also chooses on-screen graphics from what is in the script, such as a name strap when a character first appears.

**Optional better-looking cast:** Chat episodes work without the upstream artwork snapshot (built-in stage presenters and original procedural vector backdrops/props render). For AssetRizz rigs/wardrobe, run `node scripts/snapshot-rigs.mjs` (or point `ASSETRIZZ_ROOT` at a local snapshot) and restart with `ASSETRIZZ_ROOT=data/real-rigs`. Backdrops, sets, props and sound cues are generated automatically; voice synthesis stays disabled and sound is non-speech only.

## Watch the crew build it live

Open **[Live](http://127.0.0.1:8795/observatory.html)**, describe an episode and choose **Start the build**. Writers, animators, camera, sound and graphics work in parallel, and the unfinished episode plays while they do.

![The live control room partway through a build: the episode playing, five scenes at different stages, and six specialists at work](docs/screenshots/live-control-room.jpg)

*A demo build at 36 seconds. Scenes go from pencil to grey to color as their layers land.*

**Who does the work**

- **Demo crew** is the default. It uses scripted specialists at a pace you can watch, calls no model and costs nothing. A five-scene build takes about a minute. Its stories are templates, so similar briefs share jokes.
- **Your model** uses the model chosen in Settings and may cost money. If it is not available, the build falls back to the demo crew, and the page says so and why.

**Change anything while it runs.** Click a scene, then:

- edit, add, delete, reorder or retime its lines, or ask for one to be rewritten
- redo or lock one layer: script, blocking, animation, camera, sound or graphics
- add or change an on-screen graphic
- lock the scene, move it up the queue, or undo your last change

Only the work that depends on your change runs again. Your own wording is kept unless you ask for a rewrite. Use the note bar for broader direction ("make the ending warmer"), and keep editing after the build finishes.

When it is done, play it from the top, replay the build, or choose **Save to the episode library** to open it in the other editors. Replay uses the real timing but shows the finished pictures, because drafts are not stored.

| Key | Action | Key | Action |
| --- | --- | --- | --- |
| `Space` | Play or pause | `L` | Lock or unlock the scene |
| `←` `→` | Previous or next scene | `U` | Undo the last change |
| `↑` `↓` | Previous or next line | `F` | Follow the crew |
| `E` | Edit the selected line | `/` | Write a note |

The swarm has been tested with the demo crew and simulated model calls, not yet with a real model, so start with one short build. Live builds currently report a cost of $0; check your provider for actual charges.

[Control room guide](docs/production-swarm/observatory.md) · [HTTP contract for reads, events and edits](docs/production-swarm/live-contract.md) · [Simulated speed benchmark](docs/production-swarm/benchmark.md) · [How the swarm works](docs/production-swarm/README.md)

## Broadcast graphics

There are 29 graphics, each with two to four styles, and every one is redrawn to suit the episode's look: 12 art directions plus a house style.

![Nine graphics in nine looks, including a name strap, noir title card, poll, breaking news banner, chat message and versus card](docs/screenshots/overlays.jpg)

| Place on screen | Graphics |
| --- | --- |
| Strip above the captions | Lower third, bumper, explainer, ticker, credits, standby, clock, chart, coming up, location, weather, countdown, breaking, alert |
| Side panel | Quote, fact, stat, list, poll, leaderboard, message |
| Corner | Call-in, now playing, rating, scoreboard |
| Full screen | Title card, chapter, versus, stinger |

Preview them all in the **[Graphics gallery](http://127.0.0.1:8795/graphics.html)**. Add them from the Timeline, the Control room or the Live scene editor, or ask the Director in chat. Graphics never cover the captions, but side panels and corner cards can cover an actor, so check the shot. [Fields, limits and JSON examples](docs/graphics.md)

## AssetRizz Audio (SFX & Music)

Director exports, Control room jobs and `npm run render` can mux an original underscore and timed sound effects into the MP4. Speech synthesis stays **`voiceEnabled: false`** by default: no paid voice, no automatic dialogue synthesis.

The bridge in `lib/assetrizz-audio.mjs` looks for the MIT `sfx-skill` and `music-skill` trees from [assetrizz-hermes](https://github.com/mojomast/assetrizz-hermes) (`skills/sound-effects`, `skills/music-production`) via:

- `ASSETRIZZ_AUDIO_ROOT` or `ASSETRIZZ_HERMES_ROOT`
- `/workspace/assetrizz-hermes`
- sibling `../assetrizz-hermes`
- `~/.hermes/plugins/assetrizz-hermes`

Music uses FluidSynth and a General MIDI SoundFont. Detection order: `RIZZTV_SOUNDFONT_PATH`, `SOUND_FONT`, then `FluidR3_GM.sf2` / `/usr/share/sounds/sf2/*.sf2`. Scores stay on warm acoustic, jazz, orchestral and broadcast instruments (upright bass, Rhodes, piano, cello, nylon guitar, pizzicato, marimba, pads) with `clock.tail_seconds >= 4`. Underscore is mastered around −18 LUFS; SFX cues around −12 to −14 LUFS; music ducks under dialogue beats.

```sh
sudo apt install fluidsynth fluid-soundfont-gm ffmpeg
git clone https://github.com/mojomast/assetrizz-hermes.git ../assetrizz-hermes
export ASSETRIZZ_HERMES_ROOT="$PWD/../assetrizz-hermes"
export RIZZTV_SOUNDFONT_PATH=/usr/share/sounds/sf2/FluidR3_GM.sf2
npm start
```

`GET /api/audio/capabilities` reports `sfxAvailable`, `musicAvailable`, `fluidsynthAvailable`, `soundfontPath` and `ffmpegAvailable`. Studio export and Creative Controls expose **SFX** and **Music** toggles (human and agent renders share the same flags). Defaults: `sfxEnabled` / `musicEnabled` on when the matching tools exist, `musicVolume` 0.35, `sfxVolume` 0.75, `voiceEnabled` false.

If the skills, FluidSynth or the SoundFont are missing, renders fall back to the built-in procedural library or skip the new mix. Existing silent exports keep working.

**Conversational release docs:** [contract](docs/conversational-release.md) · [ledger](docs/conversational-ledger.md) · [engine/API](docs/conversational-engine.md) · [providers](docs/conversation-providers.md) · [writing](docs/conversation-writing.md) · [casting/art/resources](docs/conversation-cast-art.md) · [scene/performance/sound](docs/conversation-scene.md) · [QA/revision](docs/conversation-revision.md) · [workspace](docs/conversation-workspace.md) · [acceptance](docs/conversation-acceptance.md) · [model-path end-to-end](docs/conversation-model-e2e.md) · [quality review](docs/conversation-quality-review.md).

> Real-provider acceptance requires your own configured model/key and is not run by the automated test suite. Automated provider tests use a local fake endpoint and the engine tests use the explicit mock writer; neither is represented as real inference.

| I want to… | Open locally | What happens there |
| --- | --- | --- |
| Create an episode by chatting | [Create with Director](http://127.0.0.1:8795/create.html) | Conversation + live preview + progress + revisions + export, with optional checkpoints and manual hand-off. |
| Watch an episode being built | [Live](http://127.0.0.1:8795/observatory.html) | Follow the crew, play the unfinished episode and edit any line or layer while they work. |
| Browse on-screen graphics | [Graphics](http://127.0.0.1:8795/graphics.html) | Play every graphic and style over a real scene in any look. |
| Build a short from scratch | [Shorts Studio](http://127.0.0.1:8795/) | Stage actors and props, edit beats, collaborate in a room, optionally ask the Director. |
| Make an episode | [TV Producer](http://127.0.0.1:8795/produce.html) | Start from a recipe, edit dialogue, preview shots and manage playlists. |
| Block an ensemble | [Stage](http://127.0.0.1:8795/stage.html) | Drag performers and props, set entrances, keyframe movement and change locations. |
| Reuse a production asset | [Creative library](http://127.0.0.1:8795/library.html) | Search published versions, capture an item, edit a draft, publish a variation or request something missing. |
| Coordinate a scene | [Interactions](http://127.0.0.1:8795/choreography.html) · [Coverage](http://127.0.0.1:8795/coverage.html) | Direct a group, rehearse a handoff and plan camera cuts. |
| Animate a rig | [Motion editor](http://127.0.0.1:8795/motion.html) | Generate a gesture or pose joints by hand, scrub the keyframes and assign a clip to a performer. |
| Refine timing | [Timeline](http://127.0.0.1:8795/timeline.html) | Inspect episode tracks, trim lines, place markers and scrub the output. [Editing guide](docs/timeline.md) |
| Run the network | [Control room](http://127.0.0.1:8795/control.html) | Direct cameras and graphics, schedule programs, export media, review canon and moderate polls. |
| Check what’s on | [Watch](http://127.0.0.1:8795/watch.html) | Browse the time grid, search stations, mark favorites and switch channels. |
| Browse movies and series | [RizzTV Theater](http://127.0.0.1:8795/rizztv.html) | Netflix-style billboard, rows, theater player, mid-roll ads and the commercials reel. [Theater guide](docs/rizztv-theater.md) |

> **Private by default.** The Studio port trusts its users and includes administrative controls. Use the [viewer-only listener](#run-a-viewer-only-listener) for audiences. Nothing publishes to a public streaming destination on startup.

## Your first broadcast

The sample network is set in **Lantern Bay**, where a chowder geyser on Pier 9 becomes a news story, a comedy and a mystery. A fresh data directory starts with ten editable stations, 30 show recipes and five shorter pilots. Try this small production before making a whole season:

1. **Create a bulletin.** In TV Producer, choose **+ New episode**. Select *Chowder Geyser Erupts on Lantern Bay Pier*, read its beats and choose **Create from recipe**. Give your edition a new title.
2. **Stage a reaction.** Edit the first line, select a speaker, then open **Performance**. Try *point* for the speaker and *surprised* for the listener. Select **Wide** to see both. Play the preview or click a shot to jump to it.
3. **Give it a channel.** Open **Stations & playlists → + New station**. Set the name, channel number, logo text and accent. The new loop starts with your current episode. Add another episode and use the arrows to change the order.
4. **Save changes.** Close the station dialog and save in Producer. In **Control room → Playout & export**, select the station and the saved episode. **Take now** puts it first and restarts the station clock.
5. **Watch it.** Search for the channel in Watch. Check the station logo, caption timing and **Up next** listing. Open the guide to see how the loop repeats. No render job is needed for browser playout.

![TV Producer with a two-speaker screenplay, performance controls, live preview and editable shot plan](docs/producer.jpg)

*TV Producer uses the same drawing code as the viewer and headless renderer. Save before switching workspaces; refresh inventory if another tab made changes.*

## Studio tour

### Choose the right editor

**Shorts Studio** supports free staging, rigged characters, scene and beat editing, direct canvas manipulation, an inspector and a multitrack timeline. Start with **+ New Short** or open *The Last Pastry* or *Night Shift Lantern*. Studio can fetch and cache [AssetRizz](https://github.com/mojomast/assetrizz) catalog entries and artwork on demand. The repository does not bundle that upstream collection.

**TV Producer** keeps the original desk format for existing shows. **Stage** adds scenes with zero, one or many performers, including offstage speakers. **Control room → Shorts bridge** transfers rigs, wardrobe, dialogue and motion clips as an independent editable copy. Review the diagnostics for staging and camera differences. [Bridge guide](docs/bridge.md) · [Shorts Studio reference](docs/shorts.md)

### Block a scene and build a reusable library

1. Open **Stage → New episode**. Choose a location, add actors and drag them into place. Select a performer and enter a rig ID or use a built-in character. Keep actors offstage until their entrance. Add props and scrub to set path keys. [Blocking guide](docs/blocking.md)
2. Save, then open **Interactions**. Select the line and performers in role order. Rehearse a cup handoff or a group walk. **Coverage** creates editable shot plans. [Choreography](docs/choreography.md) · [Coverage](docs/coverage.md)
3. Open **Library** to capture a motion, appearance, prop, camera, scene or episode. Edit a draft and preview before publishing. Apply an exact version to another production. A fresh library starts with 159 publications: 71 motions, 23 props, 25 camera presets, 12 characters, 12 scenes and 16 graphics items. Existing libraries receive missing starter items in an additive upgrade without overwriting user rows. [Library guide](docs/library-ui.md) · [Agent API](docs/library-api.md)
4. Choose **Harvest episode** to review a batch of reusable assets from a saved stage episode. Import the batch as drafts, review individual items, then publish the ones you want available to other productions. The Dizzy Clam build also writes `library-drafts.json` containing both programs’ deduplicated designs. [Integration and verification ledger](docs/expansion.md)

![Ensemble blocking on the Dizzy Clam stage](docs/screenshots/stage.jpg)

![Search and preview in the creative library](docs/screenshots/library.jpg)

### Reproduce The Dizzy Clam

The five-minute sitcom and 83-second *Field Notes: The Traveling Cup* use six real characters from a [pinned AssetRizz sample](docs/real-rigs.md). The sample is downloaded separately. [Artwork license](docs/AssetRizz-LICENSE.txt) · [Script, vote and canon runbook](docs/dizzy.md)

```sh
mkdir -p data/tmp
export TMPDIR="$PWD/data/tmp" ASSETRIZZ_ROOT="$PWD/data/real-rigs"
node scripts/snapshot-rigs.mjs
node scripts/produce-dizzy.mjs --render --fps 12
DATA_DIR="$PWD/data/clam-network" npm start
```

Open `data/dizzy/` for the silent MP4s, subtitles, storyboards and editable operations. In another terminal at the repository root, run `node scripts/produce-dizzy.mjs --install http://127.0.0.1:8795` to install both shows on **81 · Lantern Bay Local**. The installer refuses to overwrite an existing show or station. Open Watch and select channel 81. The sample library resolves the six selected rigs; other catalog entries need their own files.

### Reproduce the five Lantern Bay flagships

`lib/flagships.mjs` builds five silent, editable programmes set around The Gilded Spoon on channel 82 — *The Dishwasher Incident*, *Behind the Kitchen Door*, *After Hours at the Gilded Spoon*, *Signal News at Seven* and the interactive *The Missing Topper*. The offline producer writes scripts, storyboards, library drafts, channel operations and (with `--render`) MP4s; the installer refuses to overwrite existing shows or channel 82. [Flagship guide](docs/flagships.md) · [Cross-production reuse proof](docs/reuse-demo.md) · [Program ledger](docs/program-ledger.md)

```sh
export TMPDIR="$PWD/data/tmp" ASSETRIZZ_ROOT="$PWD/data/real-rigs"
node scripts/produce-flagships.mjs --out data/flagships --render --fps 12
node scripts/produce-flagships.mjs --install http://127.0.0.1:8795 --out data/flagships
node scripts/accept-flagships-install.mjs
node scripts/demo-flagship-interactive.mjs
```

### Cast and animate an AssetRizz character

Studio loads the catalog and selected assets on demand. To use an existing local library instead, start with `ASSETRIZZ_ROOT=/path/to/gallery npm start`. Point it at the directory containing `data/catalog.json` and `assets/`. See [library setup](docs/rigs.md#library) for the expected layout.

1. Open **TV Producer → AssetRizz cast**. Select a seat and search the catalog, enter a character ID, or copy a look from another episode. Adjust clothing, accessories, body parts and scale. Choose **Standing** to show footwork above the desk. **Apply cast** and save.
2. Open a line's acting controls. Choose a clip per rig: `auto` follows the dialogue and acting cues, or choose `idle`, `speaking`, `typing`, `walk`, `wave` or `apose` (rest pose).
3. For a new move, open **Motion editor**. Start blank or generate a gesture. Scrub, drag wrists and ankles, adjust head tilt and set easing. Select the line and seat, apply the motion and save. Explicit clips restart at each line; give the line enough time to finish the move.
4. Reuse a motion by exporting and importing its JSON, or use the saved episode as a season template. These moves use joint offsets so they can play on different rigs. [Offline setup and agent example](docs/rigs.md)

The robot in the two screenshots below is an original offline test rig.

![Casting preview with an offline test character](docs/screenshots/casting.jpg)

![Motion editor with a generated celebration and editable keyframes](docs/screenshots/motion.jpg)

### Direct the performance

| Workspace | Try it | Reference |
| --- | --- | --- |
| Screenplay | Set speaker actions, listener reactions and intensity. Change the backdrop without rewriting a line. | [Acting](docs/art.md) · [Sets](docs/sets.md) |
| Camera | Choose speaker, listener or two-shot framing. Add a push, pull or pan, or aim individual keyframes. | [Camera editor](docs/camera.md) |
| Graphics | Choose from 29 animated graphics, pick a style and icon, and time them against the line. | [Cues](docs/cues.md) · [Branding](docs/graphics.md) |
| Sound | Leave speech off, import a WAV, or test the timing with a mock tone. Imported clips can follow the line clock into MP4. | [Audio and optional speech](docs/audio.md) |
| Versions | Name a snapshot, compare it with the current object, restore it or fork a branch. Lock dialogue while editing camera work. | [Versions and permissions](docs/network.md) |
| Presets | Capture a line range, acting choice, camera setup, graphic or station identity. Save variants and exchange JSON. | [Preset library](docs/presets.md) |

### Inside the control room

| [Timeline](docs/screenshots/timeline.jpg) | [Camera paths](docs/screenshots/camera.jpg) |
| --- | --- |
| ![Timeline with a dialogue edit, a graphic track and a production marker](docs/screenshots/timeline.jpg) | ![Camera editor with a two-shot stage on the left and a framed close-up on the right](docs/screenshots/camera.jpg) |
| Line up dialogue, graphics and markers against the same playhead. | Aim a keyframe on the stage and inspect the shot before saving. |
| **[Graphics gallery](docs/screenshots/graphics.jpg)** | **[Program guide](docs/screenshots/guide.jpg)** |
| ![The graphics gallery playing a title card, with style buttons and a look switcher](docs/screenshots/graphics.jpg) | ![The ten-channel schedule with time blocks and a current-time indicator](docs/screenshots/guide.jpg) |
| Try a graphic in any look, then copy it into an episode. | See where shows overlap and select a program for details. |

### Build a recurring world

In **Continuity**, edit a character’s biography and directional relationships. Propose an event on an episode and choose its witnesses. In **Audience**, assign two prepared episodes to a station poll. Vote from Watch, then close the ballot and refresh Continuity. Only the winning episode’s proposed events enter canon. Check **Who knows what?** to see the difference between a witness and a cast member who missed the event.

Viewer chat waits for moderation. Votes are limited by browser cookie. A tie uses ballot order; zero votes leave the schedule unchanged. Sample news is fictional. Factual news and documentaries require a source and review for each line before scheduling on an enabled station.

[Story bible and all 30 formats](docs/writing.md) · [Continuity](docs/universe.md) · [Audience rules](docs/audience.md) · [Editorial review](docs/editorial.md)

## Automation and agents

**Seasons** expands a saved template using episode inputs, seeded alternatives and optional automatic timing. Review duplicate warnings and dialogue before saving. **Automation** renders a saved episode and appends it to a station only after verification. **Autopilot** runs a bounded season plan through that queue. All three use deterministic local operations.

The optional **Director** in Shorts Studio supports hosted providers, Ollama and compatible endpoints. See the [provider configuration and tagged action protocol](docs/shorts.md#providers). Speech is a separate, disabled-by-default feature. Real speech synthesis has not been tested here.

For external agents, enable the separate `TV_AGENT_PORT` and set a private `TV_AGENT_TOKEN`. Grant only the needed `TV_AGENT_SCOPES`. Start with `GET /api/tv/commands` and `GET /api/tv`; use `preview: true` to inspect a batch before committing it with the current revision. A `409` means the project changed: reload and reconcile edits. The [API walkthrough](docs/network.md#agent-walkthrough) includes runnable JavaScript.

[Season builder](docs/season.md) · [Render queue](docs/factory.md) · [Autopilot](docs/autopilot.md) · [Collaboration](docs/collab.md) · [Plugin authoring](PLUGINS.md)

## Export and playout

Choose an episode and station in **Playout & export**. Inspect the start frame, open a storyboard, download SRT captions or queue an MP4. Export settings include 720p, 1080p, square and vertical at 12, 24, 25 or 30 fps, with optional start and end times. The worker runs while the editor is closed. Finished jobs include a manifest and checksum.

```sh
# input.json contains { "episode": ..., "station": ... } — see the renderer guide
npm run render -- input.json episode.mp4 --preset 1080p --fps 24 --manifest episode.json
```

| Delivery | Source | Behavior |
| --- | --- | --- |
| Browser TV | Saved scripts and station clock | Draws the tuned channel locally. Keeps the last available schedule during a temporary server outage. |
| Local HLS | Matching, verified MP4 inventory | Start explicitly in **Local HLS**. Missing media gets a branded station break. Up to two local encoders; restart them after a server restart. |
| XMLTV | The same station schedules | [Download the next hour](http://127.0.0.1:8795/api/tv/guide.xml) for an external guide. |

**Schedules** supports weekly blocks in a station time zone, one-time overrides, program locks and a fallback playlist. The experimental HLS path is loopback-only. Extended browser trials have shown sampling gaps; continuous 24-hour reliability is unverified. [Measured results](docs/soak.md)

[Renderer and input example](docs/render.md) · [Weekly scheduling](docs/programming.md) · [Guide and reminders](docs/playout.md) · [HLS operation](docs/hls.md)

### Run a viewer-only listener

Stop the server, add this to `.env` in the project root, then run `npm start` again:

```dotenv
HOSTS=127.0.0.1
PORT=8795
VIEWER_PORT=8796
```

Use [127.0.0.1:8796](http://127.0.0.1:8796/) for viewing and voting. The separate listener serves the viewer, enabled schedules and audience operations. Keep the operator port private. Store `.env` and backups outside source control.

## Maintenance and verification

`DATA_DIR` defaults to `./data`. Use **one server process per data directory**. To back up, stop the server and copy the whole directory, including project files, network state, jobs, recordings and settings. Restore the directory together. A new recipe pack does not overwrite saved work. For Linux service installation see [deployment](docs/shorts.md#deploy).

| Symptom | First check |
| --- | --- |
| Watch shows an old version | Save in Producer, confirm the station is enabled and the episode is in its playlist, then use **Take now**. |
| A save conflicts or a track is locked | Keep a copy of your edit. Refresh inventory, inspect **Versions**, and reconcile the newer changes. |
| A built-in presenter appears instead of a rig | Open **AssetRizz cast** and check the preview diagnostics. Verify the character ID and library path. A missing head, body or selected wardrobe image blocks export. |
| Live says the live model was not used | Choose a model and save its key in **Settings**, then start a new build with **Your model** selected. The notice gives the exact reason. |
| Browser playback works but MP4 fails | Check `ffmpeg -version`, `ffprobe -version`, and `npm ls @napi-rs/canvas`. Install optional dependencies with `npm ci --include=optional`. |
| HLS shows a station break | Render the current episode for that station again after changing the script or branding. Check the [HLS inventory rules](docs/hls.md). |
| No voices are audible | Silent playback is the default. Save a WAV to a line and enable sound in Watch to check playback without a speech provider. |

```sh
npm test
npm run fetch:rizztv-media
npm run build:rizztv-pages
node scripts/review.mjs --out cache/review --strict
# With FFmpeg installed, verify rig movement in decoded MP4 frames:
TV_VERIFY_EXPORT=1 node --test tests/rig-media.test.mjs
# Against a running server: every page at 1440px and 390px, with screenshots.
# Needs Playwright (PLAYWRIGHT_MODULE, CHROME_PATH override the defaults).
BASE=http://127.0.0.1:8795 node scripts/sweep-ui.mjs /tmp/rizz-sweep
# The live control room, start to finish, in a browser (CHROMIUM_PATH overrides the default):
OBSERVATORY_URL=http://127.0.0.1:8795 node scripts/accept-observatory.mjs
```

The test suite covers Studio editing, network transactions, scheduling, audio fixtures, rendering, automation and audience decisions. The review command generates contact sheets and a JSON report for the show pack. See [visual QA](docs/qa.md), [browser acceptance and screenshots](docs/visual-review.md) and the [engineering ledger](docs/program.md).

## License

Studio code is distributed under the [MIT License](LICENSE). Check the applicable terms for external artwork, fonts, recordings, model providers and other media you bring into a production.

## RizzTV asset library

**Starting a new episode?** Search with `npm run assets -- train` or `npm run assets -- --episode last-fry`. Browse [source files and art by episode](docs/EPISODE-ASSETS.md) and the [illustrated packs](docs/episode-packs.webp). See the [reuse guide](lib/assets/README.md) for extracting JSON and saving the next episode’s designs.

Reusable sets, props, characters, creatures, camera shots, themes and sounds from the RizzTV productions: [how to use them](lib/assets/README.md), [full index](docs/ASSETS.md). `node scripts/publish-assets.mjs` lists them in a studio's creative Library.
