# AssetRizz Studio & RizzTV

**Write a scene, direct the cast, and run a local television station.** AssetRizz Studio is a collaborative 2D animation editor. RizzTV adds a screenplay workspace, repeatable show formats, scheduled channels and a separate viewer with audience voting. You can make and play an entire show without an AI account, a voice model or a streaming service.

[Quick start](#quick-start) · [First broadcast](#your-first-broadcast) · [Studio tour](#studio-tour) · [Casting and animation](#cast-and-animate-an-assetrizz-character) · [Automation](#automation-and-agents) · [Export](#export-and-playout) · [Operator guide](docs/network.md)

![RizzTV playing a fictional Lantern Bay bulletin alongside the channel guide](docs/viewer.jpg)

*The viewer follows each station’s clock. Change channels, open the guide or vote on the next episode while the show plays.*

## Quick start

Use **Node.js 22** and npm. The package supports Node 20 or later. Install [FFmpeg](https://ffmpeg.org/download.html) and `ffprobe` on your `PATH` for MP4 export and local HLS. Browser editing and playback work without them.

```sh
git clone --branch studio/network-integration https://github.com/mojomast/assetrizz-shorts-studio.git
cd assetrizz-shorts-studio
npm ci
npm start
```

Open **[TV Producer](http://127.0.0.1:8795/produce.html)** to make a show or **[Watch](http://127.0.0.1:8795/watch.html)** to see the sample network. The default address is `127.0.0.1:8795`. No `.env` file is needed.

| I want to… | Open locally | What happens there |
| --- | --- | --- |
| Build a short from scratch | [Shorts Studio](http://127.0.0.1:8795/) | Stage actors and props, edit beats, collaborate in a room, optionally ask the Director. |
| Make an episode | [TV Producer](http://127.0.0.1:8795/produce.html) | Start from a recipe, choose two performers and a backdrop, edit dialogue, preview shots and manage playlists. |
| Animate a rig | [Motion editor](http://127.0.0.1:8795/motion.html) | Generate a gesture or pose joints by hand, scrub the keyframes and assign a clip to a performer. |
| Refine timing | [Timeline](http://127.0.0.1:8795/timeline.html) | Inspect episode tracks, trim lines, place markers and scrub the output. [Editing guide](docs/timeline.md) |
| Run the network | [Control room](http://127.0.0.1:8795/control.html) | Direct cameras and graphics, schedule programs, export media, review canon and moderate polls. |
| Check what’s on | [Watch](http://127.0.0.1:8795/watch.html) | Browse the time grid, search stations, mark favorites and switch channels. |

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

**TV Producer** supports two performers. Either seat can use an AssetRizz rig or a built-in presenter. Existing episodes keep their original cast until you change it. **Control room → Shorts bridge** transfers rigs, wardrobe, dialogue and motion clips as a new editable copy. Review the diagnostics for staging and camera differences. [Bridge guide](docs/bridge.md) · [Shorts Studio reference](docs/shorts.md)

### Cast and animate an AssetRizz character

Studio loads the catalog and selected assets on demand. To use an existing local library instead, start with `ASSETRIZZ_ROOT=/path/to/gallery npm start`. Point it at the directory containing `data/catalog.json` and `assets/`. See [library setup](docs/rigs.md#library) for the expected layout.

1. Open **TV Producer → AssetRizz cast**. Select a seat and search the catalog, enter a character ID, or copy a look from another episode. Adjust clothing, accessories, body parts and scale. Choose **Standing** to show footwork above the desk. **Apply cast** and save.
2. Open a line's acting controls. Choose a clip per rig: `auto` follows the dialogue and acting cues, or choose `idle`, `speaking`, `typing`, `walk`, `wave` or `apose` (rest pose).
3. For a new move, open **Motion editor**. Start blank or generate a gesture. Scrub, drag wrists and ankles, adjust head tilt and set easing. Select the line and seat, apply the motion and save. Explicit clips restart at each line; give the line enough time to finish the move.
4. Reuse a motion by exporting and importing its JSON, or use the saved episode as a season template. These moves use joint offsets so they can play on different rigs. [Offline setup and agent example](docs/rigs.md)

The robot in both screenshots is an original offline test rig. No AssetRizz artwork is included.

![Casting preview with an offline test character](docs/screenshots/casting.jpg)

![Motion editor with a generated celebration and editable keyframes](docs/screenshots/motion.jpg)

### Direct the performance

| Workspace | Try it | Reference |
| --- | --- | --- |
| Screenplay | Set speaker actions, listener reactions and intensity. Change the backdrop without rewriting a line. | [Acting](docs/art.md) · [Sets](docs/sets.md) |
| Camera | Choose speaker, listener or two-shot framing. Add a push, pull or pan, or aim individual keyframes. | [Camera editor](docs/camera.md) |
| Graphics | Preview and time a scoreboard, lower third, ticker, explainer, station bumper, credits or standby slate. | [Cues](docs/cues.md) · [Branding](docs/graphics.md) |
| Sound | Leave speech off, import a WAV, or test the timing with a mock tone. Imported clips can follow the line clock into MP4. | [Audio and optional speech](docs/audio.md) |
| Versions | Name a snapshot, compare it with the current object, restore it or fork a branch. Lock dialogue while editing camera work. | [Versions and permissions](docs/network.md) |
| Presets | Capture a line range, acting choice, camera setup, graphic or station identity. Save variants and exchange JSON. | [Preset library](docs/presets.md) |

### Inside the control room

| [Timeline](docs/screenshots/timeline.jpg) | [Camera paths](docs/screenshots/camera.jpg) |
| --- | --- |
| ![Timeline with a dialogue edit, a graphic track and a production marker](docs/screenshots/timeline.jpg) | ![Camera editor with a two-shot stage on the left and a framed close-up on the right](docs/screenshots/camera.jpg) |
| Line up dialogue, graphics and markers against the same playhead. | Aim a keyframe on the stage and inspect the shot before saving. |
| **[Graphics cues](docs/screenshots/graphics.jpg)** | **[Program guide](docs/screenshots/guide.jpg)** |
| ![A timed Lantern Bay lower third in the graphics editor](docs/screenshots/graphics.jpg) | ![The ten-channel schedule with time blocks and a current-time indicator](docs/screenshots/guide.jpg) |
| Preview the lower third, then take it on air for a chosen interval. | See where shows overlap and select a program for details. |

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

Choose an episode and station in **Playout & export**. Inspect the start frame, open a storyboard, download SRT captions or queue an MP4. Export settings include 720p, 1080p, square and vertical at 24, 25 or 30 fps, with optional start and end times. The worker runs while the editor is closed. Finished jobs include a manifest and checksum.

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
| Browser playback works but MP4 fails | Check `ffmpeg -version`, `ffprobe -version`, and `npm ls @napi-rs/canvas`. Install optional dependencies with `npm ci --include=optional`. |
| HLS shows a station break | Render the current episode for that station again after changing the script or branding. Check the [HLS inventory rules](docs/hls.md). |
| No voices are audible | Silent playback is the default. Save a WAV to a line and enable sound in Watch to check playback without a speech provider. |

```sh
npm test
node scripts/review.mjs --out cache/review --strict
# With FFmpeg installed, verify rig movement in decoded MP4 frames:
TV_VERIFY_EXPORT=1 node --test tests/rig-media.test.mjs
```

The test suite covers Studio editing, network transactions, scheduling, audio fixtures, rendering, automation and audience decisions. The review command generates contact sheets and a JSON report for the show pack. See [visual QA](docs/qa.md), [browser acceptance and screenshots](docs/visual-review.md) and the [engineering ledger](docs/program.md).

## License

Studio code is distributed under the [MIT License](LICENSE). Check the applicable terms for external artwork, fonts, recordings, model providers and other media you bring into a production.
