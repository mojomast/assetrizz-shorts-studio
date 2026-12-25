# Episode graphics

Open **Control room → Graphics** (`/control.html#cues`). Choose an episode and a preview station. The station supplies branding; the graphics follow the episode on every station. Select **New cue**, choose a template, and enter copy and timing. Scrub the preview and use **Set start here** to mark a cut. **Play preview** loops the episode with the draft included. The text below the preview lists the active graphics.

**Take cue** publishes the timed graphic. Select an existing cue to **Update cue** or **Remove cue**. These edits neither restart the station nor extend the program. Changing selections or reloading discards unsaved edits. After a revision conflict, use **Reload saved cues** and reapply the edit to the current version.

## Programming cues

GET `/api/tv`, then POST `{revision, operations: [{type: 'episode.save', episode}]}` with the current revision and the **whole episode** (edit scope). Preserve other episode fields. Example `episode.cues`:

```json
[
  {"type":"scoreboard","start":0,"duration":20,"title":"North","detail":"South","scoreA":3,"scoreB":2},
  {"type":"lower-third","start":1.5,"duration":4,"title":"Sam Vale","detail":"Team captain"},
  {"type":"ticker","start":6,"duration":12,"title":"Next","detail":"Final round after the break"}
]
```

- Optional array of up to 100 cues. `[]` clears the list. Seconds are relative to episode start: `0 ≤ start < 15000`, `0.1 ≤ duration ≤ 15000`. Each cue is visible from start inclusive to start + duration exclusive, clipped to the episode. Shortening a script can leave later cues outside playback.
- `title` is required (1–48 characters); `detail` is optional (up to 80). Text is trimmed and whitespace collapsed. `ticker` permits 240 characters of scrolling detail. Keep headlines brief and preview dense copy.
- `scoreboard` requires both team names (`title`, `detail`, each up to 12 characters) and integer `scoreA` and `scoreB` from 0 to 999. It occupies a separate header slot.
- Graphics share five places on screen: the strip above captions, the score slot, a side panel, a corner card and full screen. During overlaps the last active entry in array order wins per place, and an earlier active cue resumes once the replacement ends. [Broadcast graphics](graphics.md) lists all 29 types, their styles and optional fields.
