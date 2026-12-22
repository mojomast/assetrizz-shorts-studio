# Migrating to published episode cuts

Stop the single writer and back up the data directory, including `network.json`, the library database and render files. Test recovery on a separate copy. Keep room for an additional complete `network.json` during atomic writes. No conversion command is needed. Starting the new server with a version-1 network does not publish episodes or change the revision.

1. Read the [cuts API](cut-api.md) for each scheduled episode. `publishedCutId: null` means **follows working**. Existing loops, weekly slots, overrides and takes still contain episode IDs. Legacy automation continues to work.
2. Review the saved episode, editorial status and affected stations. Publish against the revision just read, or include `publishEpisodeId` in a schedule transaction. A `409` means reload and compare before retrying. Publication selects one snapshot for that episode across every station, including branch playback. The station clock is not reset by publication; a duration change can move the current position in a loop. A take explicitly resets the clock.
3. Verify `GET /api/tv?playout=1`, viewer output and the guide. Edit working and check that only `GET /api/tv` changes content. `rollback` selects an existing cut for distribution. `restore` is a validated working save and respects locks; it does not switch distribution. An episode with a publication cannot be removed, even when unscheduled.

## Storage and recovery

`cuts` and `publications` are optional siblings of `network` in `network.json`. The first contains immutable snapshots, IDs, SHA-256 hashes of canonical episode JSON and creation metadata. The second holds the selected cut IDs. Network state, history and publication are written in one replacement. Identical content reuses a cut. The store refuses new snapshots beyond 2,000 cuts or 128 MiB of cut JSON. It never evicts old cuts automatically. Missing pins or mismatched hashes fail startup; recover from a consistent backup. For a binary downgrade, restore the matching pre-upgrade backup: an old server would air working copies.

Episode JSON includes embedded content and versioned resource references. External assets, fonts, station branding, station sound settings and the rendering software are not archived by the cut. Preserve those separately for reproducible exports. Render jobs keep their own episode and station snapshots. Old source hashes are derived from saved job JSON on load; no historical cut ID is guessed. A changed source hash invalidates a job. Clips, custom mixes, alternate aspect ratios and mismatched sources or station looks are ineligible for HLS. If no matching full export exists, HLS uses the existing fallback card. Render retention is separate from cut storage; pin important files in the retention policy and back up masters.

Run `node --test tests/cuts.test.mjs` for a disposable migration, publish, edit, restart, rollback and corruption check.
