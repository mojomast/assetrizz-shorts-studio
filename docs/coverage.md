# Coverage planner

Open `/coverage.html?episodeId=coffee` with an existing episode ID. Each card shows the program frame halfway through a line, including captions. Change the strategy, hold time, return-to-master interval or single zoom to audition a new cut. Blank numbers use the episode genre. Select a shot, actor or prop on a card, or type a zoom, to pin the line. A blank card zoom fits the target. **Reset** releases the pin. Changing episodes discards the preview.

**Save to episode** sends `episode.save` with the revision read from `/api/tv`. A conflict leaves the preview visible and requires reloading. Saving a legacy desk preview converts it to a stage using `toStage`, including its default placement and backdrop. Pins are editing-session state: saved shots are ordinary episode data. Select **Keep existing shots** when replanning to retain authored framing. A line with a camera preset or keyframes is always protected unless explicitly overridden.

## Coordinator interface

```js
import { planCoverage } from './lib/coverage.mjs';

const preview = planCoverage(episode, {
  strategy: 'reaction', minHold: 2, masterInterval: 12, zoom: 2.1,
  preserve: false,
  overrides: { 0: { shot: 'wide' }, 2: { focus: ['actor-1'], zoom: 2.5 } }
});
```

Pass a valid episode. The synchronous result is a new stage episode, ready for normal network validation. No I/O, clock or randomness. Options are optional. `minHold` is 0–30 seconds, `masterInterval` 1–120 seconds and `zoom` 1–4× before adjusting for actor scale. `preserve` defaults to false and retains existing non-auto shots, focus targets and zooms when true. Overrides are keyed by **zero-based** line index and replace the entire framing, including `camera`. Supply `shot` (`auto` by default, `wide`, `left`, `right`), `focus` (actor IDs or current scene prop IDs), and/or `zoom` (0.5–5). Focus takes precedence over side selection in the stage renderer.

| Strategy | Selection |
| --- | --- |
| `balanced` (default) | Establish groups wide, follow dialogue, finish a comedy exchange wide. |
| `dialogue` | Start with the speaker; cut between speakers. |
| `ensemble` | Establish the group, then fit the speaker and previous visible speaker, falling back to the nearest partner. |
| `reaction` | Establish the group, then favor the listener on speaker changes. |

The planner cuts only at line boundaries. Scene changes reset shot history. Silent lines, missing speakers, entrances, exits, and actor travel over 115 stage units favor a master. Placement paths are evaluated in episode seconds, including interior keys. Holds and periodic returns to wide are editorial heuristics, not exact time constraints. The planner uses blocking, not pose analysis or occlusion detection. Review unusual rigs, foreground objects and overlapping actors in playback.

## Basis and checks

[Russell Sharman, *Moving Pictures*, Editing](https://pressbooks.ccconline.org/ppcc1/chapter/editing/) describes establishing geography with a master, isolating dialogue, cutting to reactions and returning to the master. [WSU Vancouver, Continuity Editing & Camera Coverage](https://dtc-wsuv.org/wluers/dtc208/week3.html) explains spatial and movement continuity. The stage approximates these choices with crops on one fixed axis; timings and zoom thresholds are local design choices.

Run `TMPDIR=$PWD/data/tmp node --test tests/coverage.test.mjs`. Headless review used `drawFrame` with `@napi-rs/canvas` and its `Path2D` global: three 3-second alternating lines, sampled at 1.5, 4.5 and 7.5 seconds for each strategy. Both faces stayed visible in the ensemble frames; the reaction singles showed the listener with the current speaker's caption. The default legacy conversion used the studio news backdrop even for the talk example; choose the location in Stage before saving if needed.
