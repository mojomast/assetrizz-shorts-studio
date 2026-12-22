# Editor convergence: timeline tracks, parallel dialogue and TV extension

This workstream extends the TV episode/timeline data model and Studio schema preservation. It is a
data/timeline foundation; full bridge UI round-trip and renderer/playback support for every new field remain
follow-up work.

## New episode fields (validated by `lib/network.mjs`)

- `soundCues`: independent audio lanes `{id, kind: music|sfx|ambience|voice, label, start, duration, gain,
  audio?, recipe?, params?, seed?, loop?, bus?, pan?, fadeIn?, fadeOut?, priority?, region?}` (up to 100,
  bounded times/gain, existing audio validation). They may overlap dialogue and each other. Lanes without
  `recipe` map to a representative procedural recipe per kind; library cue sheets `{recipe, at|line, ...}`
  are also accepted on episode save and canonicalized to timeline lanes. The renderer mixes cues into
  MP4/AAC and browser preview schedules them; see `docs/sound-integration.md`. Voice and embedded cue
  `audio` clips are not synthesized/mixed.
- `transitions`: per-scene `{sceneId, type, duration}` with types cut/fade/fade_from_black/fade_from_white/
  iris/wipe/wipe_left/crossfade/whip/whip_pan; scene IDs must exist and be unique.
- `lines[].parallel`: optional `{after, at}` overlap anchored to an earlier non-parallel line; parallel
  lines do not advance program time. Stage episodes only; anchor must be non-parallel.
- `studio`: optional version-1 opaque Studio extension preserved on TV episodes.

## Timeline operations (`lib/tv-timeline.mjs`)

Tracks: markers, cues, decisions, lines, audio, performances, camera, transitions, placements, props.
`editTimeline()` supports line add/duplicate/delete/move/end/text/speaker/parallel, cue/marker/audio/
transition edits, camera/performance/path-key edits, ripple with locked tracks, and preserves legacy
behavior. Batch helpers: `applyTimeline()`, `copyItems()`, `pasteItems()`, `deleteSelection()`,
`moveSelection()`, `trackSlice()`, `restoreTrack()`, `changedTracks()`, `timelineCapabilities`.

## Studio schema preservation (`lib/schema.mjs`)

`repairProject()` preserves an optional version-1 `tv` extension and optional TV path keys (`actor.tvPath`,
`prop.path`, `prop.start/end`) so a TV→Studio→TV round trip does not lose them; Studio rendering ignores
these fields. Invalid `tv` values are dropped with a warning; `validateProject()` rejects non-version-1
extensions.

## Tests and honest limits

`tests/convergence.test.mjs` covers schema validation of sound cues/transitions/parallel lines, timeline
edits, selection copy/paste/batch/selective restore and Studio TV-extension preservation (4 tests).
Existing `tests/tv-timeline.test.mjs` (6 tests) remains green after preserving legacy cue/decision output.
Limits: `lib/bridge.mjs` and the public timeline UI were not updated in this branch; the renderer does not
yet draw transitions; parallel dialogue is validated/edited but playback/render timing for overlapping
lines is not implemented yet. `soundCues` rendering, API and browser playback were added later in
`docs/sound-integration.md` (voice and embedded cue audio remain disabled/not mixed). These are documented
gaps, not claimed complete.
