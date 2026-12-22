# Creative library inventory (Wave 2)

Measured with `node scripts/library-inventory.mjs --json` on 2026-12-22 from a fresh temporary data directory
(seed + creative pack applied through the real library API). This is an inventory of the **seeded** library,
not a claim that every item has been used in a production.

| Metric | Before Wave 2 | After Wave 2 |
| --- | ---: | ---: |
| Published records | 99 | **197** |
| New records created | — | **98** |
| Motions | 47 | **71** (+24) |
| Props | 23 | **23** (0 new; existing 23 prop kinds unchanged) |
| Cameras | 13 | **25** (+12) |
| Characters | 8 | **12** (+4) |
| Scenes | 4 | **12** (+8) |
| Graphics packages | 4 | **16** (+12) |
| Other declarative records | 0 | **38** |

The 38 `other` records are 12 interaction recipes, 8 coverage strategies, 12 show formats, 2 ensembles and
4 station identities. They are published as `other` items with `data.kind` set and validated by
`validateCreativeRecord()`; they compile into ordinary validated episodes/stations through
`lib/creative-pack.mjs` rather than bypassing the engine.

## How to reproduce

```powershell
node scripts/library-inventory.mjs --json
node scripts/expand-library.mjs <data-dir> --pack all
node scripts/library-inventory.mjs --data <data-dir> --sheets docs/inventory
```

`applyLibraryPack()` is additive and idempotent: exact existing versions are skipped, preview performs no
writes, and the library import transaction rolls back the whole pack on conflict. The starter upgrade in
`createLibrary()` appends the 60 new starter records after the original 99 so existing IDs, versions and
payloads are unchanged.

## Visual review sheets

Contact sheets rendered through the real canvas renderer are in `docs/inventory/` and catalogued in
`docs/inventory/sheets.json`: motions (3 sheets), scenes, graphics (3), cameras, coverage (2), interactions (2),
show formats (2), ensembles/stations. The inventory script reports `reviewManifest.reviewed = 0` for a fresh
temp directory because the manifest is read from the target data directory; the committed sheets are the
reviewed artifacts for this wave.

## Honest gaps against long-term targets

- Props did not grow in this wave (23 kinds remain); dedicated prop/object expansion is still needed.
- VFX has no dedicated library items; effects are represented by graphics cues and motions.
- Interaction recipes are declarative multi-actor choreography compiled into episodes; they are not yet
  exposed as one-click Stage UI interactions.
- Coverage strategies are planner presets; the camera-director workstream adds richer automatic shot planning.
- Library counts are seeded records, not proof of production reuse; reuse is measured separately in
  `docs/reuse-demo.md` and flagship manifests.
