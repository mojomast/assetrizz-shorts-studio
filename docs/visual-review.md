# Visual review

Run `node scripts/accept-ui.mjs` from the repository root with `PLAYWRIGHT_MODULE` pointing to Playwright Core and `CHROMIUM_PATH` pointing to the Chromium headless shell. The script replaces the two captures below. It starts a temporary server with separate loopback editor and viewer ports, then stops it and deletes its data. All edits go through the browser UI.

## Acceptance results

- **Producer:** Created a news episode from a recipe, edited the first line and set a nine-second wide shot. Set the speaker to point and the listener to surprised, adjusted intensity, and created channel 42, Harbor Live. After saving and reloading, the dialogue, timing, shot, acting settings, station name, number, logo and accent persisted. Preview advanced and paused with all four shot buttons visible.
- **Viewer:** Tuned to Harbor Live from the guide, switched away and back, advanced the schedule by two minutes, opened the episode details and selected Watch channel live. Six listings, captions and Up next fit in the desktop capture. The single-episode playlist repeats the same title.
- **Control room:** All nine tabs displayed the saved episode or station in their selectors: Playout & export, Seasons, Camera, Graphics, Editorial, Automation, Audience, Continuity and Sound. This was a loading check only. Sound remained disabled.
- **Layout:** No document-level horizontal overflow at 1366 × 768, 1920 × 1080 or 390 × 844 CSS pixels across Producer, Viewer with the schedule open and all nine control panels. No uncaught browser exceptions or HTTP error responses were observed.

**Visual issue:** In the viewer masthead, “Live TV” runs directly into “Sound off”. Add spacing before the sound control and make its button boundary clearer.

## 1366 × 768 captures

![Producer screenplay, preview and shot plan](producer.jpg)

![Live player, captions and channel guide](viewer.jpg)
