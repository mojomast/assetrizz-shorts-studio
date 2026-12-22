# Directing a line

Open `/control.html#camera` and pick an episode and line. The left canvas shows the full set; the right shows the program frame. Select **Framing** and **Motion**, then **Apply preset**. Use **Play** or scrub through the line to check the composition.

To customize a move, scrub to a time, increase zoom above 1× and drag on the stage to aim. Zoom and drag automatically set a key, converting a preset to editable keys. **Add keyframe** captures the current view without moving it. Click a percentage marker to revisit, adjust or delete that key. Applying another preset replaces the path. **Restore scripted shot** removes the override, as does deleting the last key.

Edit multiple lines in the same episode before clicking **Save episode cameras**. This sends one `episode.save` operation with the loaded revision to `POST /api/tv`. A revision conflict leaves the draft on screen; note your changes before reloading and reapplying them to the updated episode.

## Screenplay contract

Omit `line.camera` to use the existing `shot` and genre logic. A camera overrides that line only. Choose one of these two formats:

```json
{"framing":"speaker","motion":"push","easing":"smooth"}
```

- `framing`: `wide` (default), `two-shot`, `left`, `right`, `speaker`, `listener`, `close-up` (on the speaker).
- `motion`: `static` (default), `push`, `pull`, `pan-left`, `pan-right`, `rise`, `pulse` (push then return). Pans and rises zoom in enough to travel within the set.
- `easing` in either format: `smooth` (default, ease both ends of each segment), `linear` or `hold` (cut on the next key).

```json
{
  "easing": "linear",
  "keyframes": [
    {"at":0, "x":640, "y":360, "zoom":1},
    {"at":0.5, "x":430, "y":310, "zoom":2},
    {"at":1, "x":850, "y":310, "zoom":2}
  ]
}
```

Use 1–32 keys with strictly increasing `at` values from 0 to 1, relative to the line duration. The first and last views hold outside the keyed interval. `x` (0–1280) and `y` (0–720) specify the desired center in logical pixels measured from the top left. `zoom` is 1–4. The sampled center is constrained to keep the frame inside the stage. Screen overlays remain fixed. Sampling uses line progress alone, so seeking and retiming do not depend on previous frames.
