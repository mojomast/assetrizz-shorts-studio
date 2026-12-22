# Inventory, retention and library cleanup

`lib/inventory.mjs` computes station readiness and render/factory inventory from the network snapshot,
renderer job list and verified render files. Retention is dry-run by default and protects active jobs,
pinned renders/episodes/stations, referenced episodes and the latest N renders per episode/station.
Latest-N protection applies to non-hard-protected candidates; count/byte caps evict the oldest soft-kept
renders first. Only UUID-named render files inside `DATA_DIR/renders` are eligible; path escapes are
rejected. Expired temp files matching the renderer's temp naming patterns are removed separately.

Library cleanup only deletes `draft` rows from `library.sqlite`; published and deprecated rows are
immutable and rejected with 409. Cleanup is idempotent and supports `dryRun` (default), explicit draft
keys or `allDrafts:true`. SQLite connections are closed before usage is re-read so Windows file handles
do not block cleanup.

`DATA_DIR/ops-retention.json` can pin renders/episodes/stations and set age/count/byte policy; request
body policy overrides the file. See `docs/ops.md` for routes and `tests/ops-reliability.test.mjs` for
coverage. No destructive cleanup runs automatically on startup.
