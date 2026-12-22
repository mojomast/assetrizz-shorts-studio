# RizzTV frame direction

`public/core/tv-frame.mjs` exports `drawFrame(ctx, episode, station, t)` and `shotPlan(episode)`. Use the same episode for the rundown and the picture. Time is in seconds from the start of the episode; an exact cut belongs to the following line. Seeking past the final line holds the end frame. Use a 16:9 canvas: the 1280 × 720 design scales independently to both canvas dimensions.

## Calling shots

| Script beat | Automatic coverage |
| --- | --- |
| Opening | Wide two-shot to establish speaker positions. |
| Sustained turn | Cut to the speaker, left for cast member 0 and right for 1. Keep both eyelines at the same height. |
| Quick reply | Stay on the listener for a reaction rather than cutting twice in rapid succession. |
| Handoff after ten seconds of singles | Return to the two-shot. Longer comedy scripts also favor a shared closing reaction. |

Explicit `wide`, `left` and `right` cues always win, including deliberate reactions. Successive cues for the same camera share one eased push. A game show can change angles after 0.9 seconds; a documentary holds for 2.6 seconds. These are editorial defaults. Camera motion, cast animation, the speaker pulse and the cue-duration rule all derive from episode time. The pulse is illustrative, not an audio meter.

## Graphics and copy

The station accent connects the genre flag, angled channel mark and current speaker. The overprint switches between black and white by relative luminance. The graphics-safe rectangle runs from (64, 36) to (1216, 684). The speaker plate begins at y=546, just above the dark dialogue strip. Camera transforms apply only to set and cast.

Use a short logo and concise episode title. Dialogue wraps by measured width, down to 29 design pixels, with two rows per page. Extra pages share the line's duration equally. Split dense speeches into longer cues if the pages turn too quickly. Unbroken strings split by grapheme where `Intl.Segmenter` is available. Use the same renderer and installed fonts for consistent wrapping across preview and export.

## Primary references

- [Herb A. Lightman interviews Alfred Hitchcock, *American Cinematographer*](https://theasc.com/articles/flashback-hitchcock-talks-about-lights-camera-action), May 1967; republished June 12, 2017. The answers on pre-cutting, image size and the moving camera inform the duration-aware holds, distinct changes of scale and restrained movement during a turn.
- [EBU R 95, *Safe Areas for 16:9 Television Production*, v1.1](https://tech.ebu.ch/docs/r/r095.pdf), June 2017, note 5. The 5% graphics inset applies at each edge; it is distinct from the 3.5% action inset.
