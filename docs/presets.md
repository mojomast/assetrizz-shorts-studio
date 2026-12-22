# TV preset library

Open `/control.html#presets`. Select a saved episode and station. Choose the first and last lines (inclusive), pick a capture type, enter a name and click **Save preset**. **Add starter pack** adds one editable example per type. Neither action changes the broadcast.

Select a different target to redraw the thumbnails. Each card uses `drawFrame` on the proposed result. **Apply** describes the change and, after confirmation, sends one `episode.save` or `station.save` operation to `/api/tv`. Use **Refresh** after changes in another editor or a revision conflict. Reload other editors before continuing there.

| Type | Capture and apply |
| --- | --- |
| Episode | Replace the target script, title, genre, backdrop, cast and cues, keeping the target ID and playlist references. This removes previous recordings and reviews. |
| Line sequence | Capture the selected range. Insert after the first selected target line using the target cast by speaker index. Cue times stay fixed. The result must fit in 500 lines. |
| Acting | Copy the first line’s action, reaction and intensity across the target range. Unset acting means automatic. |
| Camera | Copy the first line’s scripted shot and optional path across the range. A scripted-only shot removes previous paths. |
| Graphics | Replace all target cues with the captured list at the original episode-relative times. Capture requires at least one cue. |
| Branding | Copy logo and accent to the selected station. The station keeps its name, number, schedule and clock. |

Recipes exclude recorded audio, claims and approvals. Replacing a factual episode or inserting lines into one resets review; factual source material also makes the result a factual draft. The normal network checks block unreviewed drafts on enabled playlists. Remove the affected episode from those playlists before applying, then review it before scheduling again.

## Variants and exchange

Use the star to mark a favorite. Search by name, type or favorites. **Variant** opens a copy of the recipe data as JSON. For example, change an acting recipe’s `intensity` to `0.5` and save under a new name. Variants are independent snapshots; deleting the original leaves them usable.

**Export** downloads one recipe; **Export all** includes the entire library regardless of filters. **Import JSON** validates the bundle, assigns fresh IDs and remaps variant links within the file. Importing a variant alone makes it independent. Repeated imports add copies. Example file:

```json
{
  "format": "tv-presets",
  "version": 1,
  "items": [
    {
      "version": 1,
      "id": "welcome",
      "name": "Warm welcome",
      "kind": "acting",
      "favorite": true,
      "data": { "action": "wave", "reaction": "nod", "intensity": 0.8 }
    }
  ]
}
```

`GET /api/tv/presets` returns `{revision, items}`. `POST /api/tv/presets` replaces the complete list using its current revision and returns the updated pair. This revision is independent of `/api/tv`. `normalizePresets(items)` validates and canonicalizes up to 100 entries and 2,000,000 UTF-8 bytes of compact JSON. Names are 1–80 characters. IDs and optional `variantOf` values use 1–96 ASCII letters, digits, underscores or hyphens. IDs must be unique. Supported v1 kinds: `episode`, `lines`, `acting`, `camera`, `graphics`, `branding`.

Run `TMPDIR=$PWD/data/tmp node --test tests/presets.test.mjs` from the repository root.
