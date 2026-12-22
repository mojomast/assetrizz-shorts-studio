# Q06 · Stage integration audit

Working tree over `c739e1a`, dependencies in flight. Source review and in-memory Node checks; browser and media output unverified.

## P1 · Before release

1. **Prevent accidental desk replacement.** `server/network.mjs` returns the original ID from `/api/tv/stage`; `lib/network.mjs:transact` replaces a matching ID, including on live playlists. Give the first conversion a fresh ID by default and require explicit replacement. Test that preview leaves revision/history unchanged and saving a copy preserves the original desk and playlist after restart.
2. **Avoid false agent lock conflicts.** Reproduced: with three actors and `performances: {"actor-3":"auto"}`, `lib/stage.mjs:absorbStage` expands the sparse map even without edits. `server/revisions.mjs:enforceLocks` then returns 409 under an acting lock. `public/produce.mjs:change` runs this on unrelated edits and reports every 409 as stale. Preserve unchanged mappings or compare normalized ID→clip values; surface the server reason. Test that title edits pass, real clip edits fail in preview and commit, and an edit-only agent cannot unlock.
3. **Resolve resource pins at save.** Node confirmed `episode()` accepts `missing@latest`. `resourcePins` checks identifiers only; `server/library.mjs` requires numeric triples and published dependencies, but network saves bypass that check. Share pin validation and verify new references against SQLite before preview/commit. Retain immutable deprecated versions for existing saves and restores. Test missing/draft rejection without a network revision bump.
4. **Match export companions to the cut.** `public/control.mjs:downloads` sends only IDs for SRT and only adds `t` for PNG. `server/network.mjs` calls `subtitles(episode)` despite range support in `server/render.mjs`. Forward and validate start/end for SRT and preset for PNG; refresh links on option changes. Test a vertical cut starting mid-line: first subtitle at zero, silent lines absent, PNG dimensions match MP4. Label full-episode storyboard separately.

## P2 · Contract consistency

- **Watch captions:** `public/watch.mjs` unconditionally prefixes `cast[speaker]`. Clear dialogue on `silent` and omit the prefix for `-1`, matching SRT. Check a zero-actor scene after spoken dialogue.
- **Stage validation:** `normalizeStage` accepts arbitrary location, lighting and prop tokens. Share the supported vocabulary with scenery and agent commands. Reject keys before `start` or document pre-roll: Node sampled x=50 at start=5 despite base x=0 and keys (2,20), (8,80). Preserve absolute episode time across line cuts and half-open visibility `[start,end)`.
- **Agent discovery:** `lib/network.mjs:commands` omits `silent`, `zoom`, `resources` and ID precedence. Include a sparse staged example and distinguish migration preview from `/api/tv` with `preview:true`: only the latter exercises transaction revision, playlist and lock checks. Recheck lock and snapshot persistence after restart.
