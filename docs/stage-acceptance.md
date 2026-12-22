# Stage, Creative Library and TV acceptance

Passed in headless Chromium at 1500 × 990. The run uses one page, a disposable editor and viewer on loopback, and six local AssetRizz rigs. It checks actual `body.webp` draws on attached canvases, not just successful downloads. Page exceptions, HTTP error responses and blocked browser requests fail the run.

## Reproduce

From the repository root, with the local rig snapshot, its six-ID `selection.json`, Playwright Core, Chromium and a writable `data/tmp` already present:

```sh
TMPDIR="$PWD/data/tmp" \
ASSETRIZZ_ROOT="$PWD/data/real-rigs" \
PLAYWRIGHT_MODULE="$PWD/data/verify/node_modules/playwright-core/index.mjs" \
CHROMIUM_PATH="$HOME/.cache/wi-browser/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell" \
node scripts/accept-stage.mjs
```

The script replaces the two screenshots below and removes its temporary network state. Browser actions have a 30-second timeout. No provider credentials are passed to the server.

## Browser checks

1. **Stage:** Create a rehearsal in the UI, edit the two initial actors and add four more. Name, rig and position all six. Set a wave, add a lamp, undo and redo its label, add dialogue, key a movement and create another scene. Save, reload and check the persisted cast, speaker, clip, scenes and movement key.
2. **Library:** Capture and publish character, scene, camera, episode and prop drafts. Search by tag and name, favorite the lamp, filter favorites and apply the lamp to the second scene. Reload and verify both the usage listing and the saved prop and version pin. All six rigs rendered in the collection previews.
3. **Broadcast:** Install both `lib/dizzy.mjs` episodes and their playlist through `/api/tv`. Play the restaurant relay in Stage. Tune to channel 92 in the viewer, verify live rig draws and the current guide listing, advance two guide windows and open the details for *Field Notes: The Traveling Cup*.

## Visual review

*The Dizzy Clam Grand Reopening* at the red cup relay. Five actors are on camera; the sixth, Lachlan Crumb, is listed off scene. The selected cup, counter and motion keys are visible.

![Stage showing the red cup relay](screenshots/stage.jpg)

The collection shows the published lamp, six-person rehearsal, framing and scene previews, character and stock motions. The plus sign before **Capture** appeared as a missing glyph in this headless font environment; the button worked.

![Creative Library with the captured assets](screenshots/library.jpg)
