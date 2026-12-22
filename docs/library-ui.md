# Creative library

Open `/library.html?episodeId=…` to choose a capture source and application target. Stage and Motion links carry the selection. Search matches all words across names, IDs, tags, descriptions, source, license, content hash and dependency pins. Combine type, state and favorite filters. Previews animate on visible cards; **Previews** pauses them and reduced-motion users start paused. Motion cards show sampled joints, prop cards fit the object to the frame, and scene and camera previews use the selected episode as context.

## Working with versions

1. **Capture** reads the saved episode. Choose a character, scene, prop, custom motion, line framing, graphics cues or the whole episode. Camera captures store shot, focus and zoom. A missing source needs to be created and saved in its editor first.
2. Edit the preview controls or the advanced data JSON. Give the draft a searchable name, tags, source and usage terms. Source and license accept text or a JSON object. Save and inspect the draft before publishing. **New variant** suggests the next free patch version and records the parent pin in provenance. The version selector opens other members of the family.
3. **Apply to episode** shows the target and effect before saving. Desk conversion and whole-episode application default to **New stage copy**. This preserves the original episode and its playlists. Choose **Overwrite original** explicitly to replace it wherever scheduled. Other applications to staged episodes update the selected episode directly. Content and exact `{id,version}` pin are saved together in one revision-checked `episode.save`. Graphics replace cues; camera replaces line framing. Scene placements, owners and focus references only carry over for matching IDs. Check placement and framing in Stage.
4. **Deprecate** retires a publication from new applications. Inspect the pinned episode list before retiring a version. Existing episodes keep copied data and pins; publishing a variant does not upgrade them.
5. **Requests** records a brief by asset type and tracks its status. **Export pack** includes all filtered versions, even beyond the visible cards, and their available transitive dependencies. An individual record can also be exported. **Import pack** asks the server to validate the JSON in preview mode before committing it. Conflicting versions must be resolved before import. Packs contain records and references; rig files are supplied by the destination installation.

## Shared application contract

`lib/apply-item.mjs` exports `applyItem(item, target, options = {})`. It takes a normalized published library record, copies the target with `toStage`, and returns an episode synchronized with `syncStage` without saving or mutating either input. A whole-episode record supplies the content instead of the target, retaining the target ID. Callers choose the final save ID. The library UI uses `stageCopyId(target, network.episodes)` to choose an unused ID for a copy.

- `lineIndex` is zero-based and defaults to 0. `sceneId` selects the destination for a character or prop and defaults to the selected line’s scene.
- For motions, `actorId` defaults to the selected line’s speaker. Pass `null` or an empty string to add the clip without assignment. A line without a speaker defaults to clip only.
- Invalid line indices, unknown destination scenes or performers, unsupported types and unpublished records are rejected. Local ID collisions use the first free numeric suffix (`-2`, `-3`, …), reserving room within schema length limits. Existing instances and their references stay intact. Repeated applications share one pin per exact version.

## Digital asset management rationale

Adobe's [metadata guidance](https://experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/assets/manage/manage-metadata) distinguishes descriptive search fields from administrative information such as ownership, origin and usage terms. Preserve structured rights and source objects through variants and exchange. Missing terms are shown as unrecorded; metadata alone does not grant permission. The [asset versioning guidance](https://experienceleague.adobe.com/en/docs/experience-manager-cloud-service/content/assets/manage/manage-digital-assets) describes preserving content and its metadata as snapshots. Here, versioned records carry those fields together; mutable favorites and request progress are separate from episode identity. Searchable lineage, dependency pins and reverse episode links help editors assess the impact of retirement.

## Browser handoff

Check a narrow viewport and desktop grid, pause previews, inspect a starter prop, save a variant and publish it. Apply it to a disposable desk episode with the default copy destination, verify the original remains a desk episode, and check the pin and placement in the new Stage copy. Export the version, preview a re-import and cancel. Check that request updates persist and that status filtering finds deprecated versions.
