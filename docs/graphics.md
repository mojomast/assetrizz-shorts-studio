# Broadcast graphics cues

In **Graphics cues**, choose an episode and **New cue**, pick a template, set start and duration in seconds, then scrub or play the preview. **Take cue** saves it for every play of that episode. Select a saved cue to update or remove it. Preview station changes branding only.

The scoreboard has its own layer. All other cues share one strip above captions, including the original lower third, bumper, explainer, ticker, credits and standby. In each layer the last active list entry wins. At its end time it disappears and any earlier active cue resumes at the current episode time.

| Template ID | Copy and behavior |
| --- | --- |
| `clock` | Elapsed episode minutes and seconds, plus a sweep across each minute. Seeking to 72 seconds shows `01:12` regardless of cue start. |
| `chart` | Measure and context, with required integer `percent` (0–100) shown as a segmented bar and number. |
| `coming-up` | Program and airtime with animated arrows. The text is editorial; publishing it does not schedule a program. |
| `location` | Place and optional area beside a map pin. |
| `weather` | Place and conditions with required integer `celsius` (−100–100). Enter the temperature manually. |
| `countdown` | Remaining cue time rounded up to whole seconds, with a shrinking bar. To count down to the episode boundary, set duration to episode length minus start. |

Each new cue needs `type`, `start`, `duration` and a nonblank `title` (up to 48 characters); `detail` is optional (up to 80). Keep copy short for the compact designs. For example:

```json
{"type":"chart","start":2,"duration":5,"title":"Audience poll","detail":"Votes in favour","percent":68}
```

## Safe areas

[EBU Recommendation R 95, Safe areas for 16:9 television production](https://tech.ebu.ch/publications/r095) specifies **5% per edge** for graphics and 3.5% for action ([recommendation PDF](https://tech.ebu.ch/docs/r/r095.pdf)). At 1280 × 720 the graphics inset is 64 pixels horizontally and 36 vertically. The studio further restricts cue pixels to the following rectangles, with right and bottom edges excluded:

| Layer | x | y |
| --- | --- | --- |
| Scoreboard | 688–940 | 36–116 |
| Caption-clear strip | 64–1216 | 438–540 |

Run `node --test tests/cues.test.mjs tests/graphics.test.mjs` to check cue behavior. Pixel checks use the optional `@napi-rs/canvas` package.
