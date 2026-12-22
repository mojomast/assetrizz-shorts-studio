# RizzTV • two-shot staging

Original ink-and-cel characters, painted directly in Canvas 2D. The repeated arch travels from the window bays to the stage lights, brows and microphone grilles. Cool distant scenery and warm skin separate the cast; reserve the lower 24% for captions. News uses a daylight skyline, talk a moonlit one, comedy velvet folds, game a chasing marquee and documentary a forest overlook.

Staging references (principles only): [Animation Mentor on guiding focus](https://animationmentor.com/blog/tutorial-use-character-staging-to-guide-viewer-focus/) informed the speaker's larger silhouette and gesture in negative space. [Animation Mentor on the animation principles](https://animationmentor.com/blog/tutorial-12-principles-of-animation/) informed the delayed head tilt, small listening nods and secondary action. Motion is sampled from seconds, not accumulated between frames; mouth movement indicates a turn, not phoneme alignment.

## Directing a line

Pass `drawCast(ctx, kind, speaker, t, cast, line, progress)` with program seconds `t` and line-relative `progress` from 0 to 1. For a still preview, omitted progress defaults to 0.5. Names in `cast` determine the performers' appearance across shows and seat changes.

For example, `line.acting = {action: 'point', reaction: 'skeptical', intensity: 0.8}` directs the speaker to point and the listener to lean back with one brow raised. Either role can use any ID in `actingPresets` from `lib/acting.mjs`: `auto`, `present`, `point`, `wave`, `nod`, `skeptical`, `surprised`, `laugh`, `think`, `concerned`, `cheer`, `deadpan`.

`normalizeActing(line.acting)` returns `undefined` for an absent cue. Omitted roles use `auto`; intensity is a finite number from 0 (ordinary performance) to 1 (full pose, the default). The speaker eases in over 21% of the line. The listener starts 14% later. Both return to ordinary motion over the final 19%. Repeating wrist waves and shoulder movements use program seconds so longer lines retain their rhythm.
