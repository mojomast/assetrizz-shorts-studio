# Observatory

`/observatory.html` is the live control room for a swarm build. It is a client
of [live-contract.md](live-contract.md) and holds no server logic.

## What is on the page

- **Stage**: a canvas that plays the current partial episode with the shared
  renderer. A new cut is loaded in the background, then swapped under the same
  line, so the playhead stays where it was. A coloured sweep and a short note
  name the layer that landed and who made it.
- **Film strip**: one thumbnail per scene, drawn from the real episode. Blank
  means no script, pencil means script only, grey means staged, colour means
  animated and shot. Six ticks show each layer.
- **On the floor**: who is working now, and a line from each finished piece.
- **Scene editor**: lines, layers, overlays, lock, undo. Each edit shows at
  once, then the receipt says which tasks reran and how many kept going. If the
  server refuses, the page rolls back, gives the reason and keeps typed words.
- **Who worked when**: every attempt in the journal, on a real time axis. Curves
  are task dependencies. The amber chain is measured, not planned.
- **Note bar**: free text to the whole episode, a scene, a layer or a line.
- **Replay**: plays the journal again. Timing is real. The journal has no old
  drafts, so words and pictures come from the finished episode; the page says so.
- **Advanced**: journal, tasks, usage, repairs, report, creative controls.

Follow mode cuts to the newest landing. Touching the picture, the strip or a line
leaves it; "Return to the live action" goes back.

## Files

`public/observatory.mjs` wires the page. In `public/observatory/`:
`model.mjs` (event folding, optimistic edits, replay), `timeline.mjs` (runs,
lanes, slowest chain) and `playback.mjs` (playhead, follow) are pure and tested
in `tests/observatory-model.test.mjs`. `stage`, `strip`, `lanes`, `editor`,
`cues` and `advanced` own one part of the page each.

## Working on it

```
PORT=8903 node tests/fixtures/swarm-live-mock.mjs      # mock swarm, real shell and renderer
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROMIUM_PATH=/usr/bin/google-chrome \
  node scripts/accept-observatory.mjs                  # browser acceptance
```

Set `OBSERVATORY_URL` to run the same acceptance against a real studio server.
