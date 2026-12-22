# Inventory, retention and library cleanup

`lib/inventory.mjs` computes station readiness and render/factory inventory from the network snapshot,
renderer job list and verified render files. Retention is dry-run by default and protects active jobs,
pinned renders/episodes/stations, referenced episodes and the latest N renders per episode/station.
Latest-N protection applies to non-hard-protected candidates; count/byte caps evict the oldest soft-kept
renders first. Only UUID-named render files inside `DATA_DIR/renders` are eligible; path escapes are
rejected. Expired temp files matching the renderer's temp naming patterns
(`<uuid>.json.tmp`, `<uuid>.(mp4|json).<uuid>.part.mp4`, `<uuid>.mp4.part.mp4`) are removed separately on
apply once older than `tempMaxAgeHours` (default 1 hour).

Library cleanup only deletes `draft` rows from `library.sqlite`; published and deprecated rows are
immutable and rejected with 409. Cleanup is idempotent and supports `dryRun` (default), explicit draft
keys or `allDrafts:true`. SQLite connections are closed before usage is re-read so Windows file handles
do not block cleanup and so a concurrent reader sees the committed revision.

`DATA_DIR/ops-retention.json` can pin renders/episodes/stations and set age/count/byte policy; request
body policy overrides the file. See `docs/ops.md` for routes, `docs/ops-experiments.md` for the recovery
experiments and `tests/ops-reliability.test.mjs` for coverage. No destructive cleanup runs automatically
on startup.

## Verified evidence (2026-12-22)

Measured over real HTTP on a disposable server by `scripts/ops-experiments.mjs`
(`inventory-retention`, 32/32 checks; report `cache/ops-experiments/final-2026-12-22c/report.md`,
gitignored) and covered by `tests/ops-reliability.test.mjs`. The experiment used policy
`{maxAgeDays: 0, keepReferenced: true, keepPinned: true, keepLatestPerEpisode: 0, keepLatestPerStation: 0}`.

- **Prune dry-run/apply**: dry-run selected only the unreferenced render `ops-drop`
  (`f6fd5285-0636-40ff-95c5-61a8029367fc`) and left its `.mp4`/`.json` on disk; the referenced `ops-keep`
  render (`529f52cb-8601-4fd4-b274-372fe5ad14b9`) stayed in `kept` with reason `referenced`. Apply deleted
  only `ops-drop` (both files, 138,304 bytes freed, 0 failures); a repeat apply deleted 0 and planned 0
  actions. `GET /api/ops/inventory` afterwards reported `readyToAir: 1` and schedule-health score 52 for
  `ch1`. Unknown prune body fields returned 400.
- **Latest-N semantics observed**: with the default `keepLatestPerEpisode: 1` / `keepLatestPerStation: 1`
  and only `maxAgeDays: 0`, a single unreferenced render is soft-kept as `latest-episode`/
  `latest-station` and is **not** eligible until count/byte caps evict it oldest-first or latest-N is set
  to 0. This matches the policy description above and is intentional (prevents pruning the only copy).
- **Library usage and draft cleanup**: a fresh server creates `library.sqlite` lazily on first use; the
  seeded starter pack had 159 published rows (335,872 bytes). A draft `ops-draft@0.1.0` was created with
  `POST /api/tv/library`; `POST /api/ops/library/cleanup` dry-run returned 1 candidate, 0 deleted and
  `usage.drafts: 1`; apply returned `deletedCount: 1`, revision 2 and `usage.drafts: 0`; repeat apply
  returned 0; an `allDrafts` dry-run then returned 0 candidates. Deleting published
  `apartment-night-game-night@1.0.0` returned **409** (`Immutable publication cannot be deleted`).
- **Temp files** (unit-tested, not exercised by the HTTP experiment): an expired `<uuid>.json.tmp` is
  removed on apply while fresh temp files are kept; `listRenderTempFiles` only matches the renderer's temp
  naming patterns.
- **Guards**: real-socket requests from the viewer port, with `X-Forwarded-For`/`Forwarded`, or with an
  invalid agent bearer token all returned 403; see `docs/ops.md`.

## Limits and remaining gaps

- Cleanup targets `draft` rows only; `review` rows (mutable in the library UI) are rejected by ops cleanup
  with 409, as are published/deprecated rows.
- SQLite is not compacted (`VACUUM` is not run), so file bytes on disk may not shrink after draft rows are
  deleted. Cleanup never touches `requests`, `library_packs` or published rows.
- Apply is permanent: there is no trash, backup or restore path for pruned renders or deleted drafts, and
  nothing runs automatically on a schedule or on startup.
- Only UUID-named render artifacts and known renderer temp patterns inside `DATA_DIR/renders` are touched.
  Missing/tampered renders are reported as `missing-file`/unverified and skipped, not repaired. Factory job
  history is not pruned by this tool (active `rendering`/`publishing` jobs protect their render/episode).
- Prune and library cleanup results are reported as JSON evidence; no audit log is persisted outside the
  request response/report, and the ops UI (`public/ops.html`) was not browser-tested here.
