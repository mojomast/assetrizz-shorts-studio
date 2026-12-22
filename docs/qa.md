# Local RizzTV review

Run from the repository root with Node 20+ and the optional `@napi-rs/canvas` dependency installed. This uses local fonts and the same set, cast, camera and graphics code as the viewer. No server, provider, media download or encoder is needed.

```sh
node scripts/review.mjs
node scripts/review.mjs --input data/network.json --episode YOUR_ID --out cache/candidate --strict
```

The default reviews `recipes` from `lib/shows.mjs`, **not live edits**. `--input` accepts an episode, an array of episodes, a network object or the persisted `{network, history}` wrapper. Use `-` for stdin. The review uses the first station listing the episode, or the first seeded station for its genre. It does not change the inventory.

## Reproducible smoke check

```sh
node scripts/review.mjs --input - --out cache/qa-demo <<'JSON'
{"id":"harbor","kind":"news","title":"Harbor report","cast":["Lee","Sky"],"lines":[
  {"speaker":0,"text":"Is the ferry on time?","duration":3},
  {"speaker":1,"text":"It's leaving the dock right now.","duration":3},
  {"speaker":0,"text":"Is the ferry on time!","duration":1,"shot":"left"}
]}
JSON
```

Open `cache/qa-demo/harbor-1.png`. Expect wide, right and left shots at 1.50, 4.50 and 6.50 seconds. The last line should have `pace`, `repeat` and `caption` warnings. Changing `left` to `roof` should fail validation on line 3.

## Reading results

`cache/review` (or `--out`) contains `report.json` with duration, cuts, frame times, sheet filenames and one-based findings for each episode. Each PNG contains up to 12 actual 480×270 renders in reading order, one at each line midpoint. Use a fresh directory for each candidate; old pages are not removed. Exit codes: **0** completed without errors, **1** picture/camera error or any warning under `--strict`, **2** invalid input or failed run. Only use the report from a completed run.

| Finding | Trigger and review action |
| --- | --- |
| `pace` | Over 210 whitespace-delimited words/min, or under 60 for at least five seconds. Read aloud against the allotted time. |
| `repeat` | Same line within an episode after normalizing case, spacing and punctuation. Check for deliberate callbacks. |
| `camera`, `hold`, `reaction` | Invalid directives fail the network contract before rendering. An unresolved `shotPlan` result is an error. Check unchanged shots over 20 seconds and listener singles over two seconds for intent. |
| `blank` | Luminance standard deviation below 3 on a 0–255 scale in the central picture band, excluding overlays. Inspect for missing art. |
| `caption` | Over 20 Unicode code points/s or measured text wider than two 1104px rows at bold 29px. Check paging and reading time at playback size. |

Midpoint checks can miss transient glitches and other caption pages. Word wrapping, font substitution and language affect estimates. Play flagged passages through the cuts and check framing, caption changes and timing in the target browser. These checks do not assess audio or encoded output.
