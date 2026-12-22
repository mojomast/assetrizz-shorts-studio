# Room edits and native tools

`createRoomHub` in `server/rooms.mjs` owns the ordered edit queue. Route **every writer of an existing project** through the same hub instance. A direct `saveProject` call bypasses serialization. Each `commit` reloads the project inside the queue, checks its revision, evaluates the entire batch against a working document, saves once, then broadcasts one `ops` snapshot. The revision advances by the number of operations, preserving reducer semantics. `partial` never commits a prefix. Persistence failures reject the promise and leave the queue usable. Disk-level atomicity is the storage adapter's responsibility. Multiple server processes would need a shared transactional store.

```js
const result = await rooms.commit(projectId, {
  author: "Mira", peerId: "editor-7", requestId: "drag-18",
  baseRevision: 12, scope: { sceneId: "s1" },
  ops: [{ op: "update_actor", id: "a1", x: 200, y: 600 }],
});
// HTTP adapter: send(res, result.status ?? 200, result)
```

## Transport contract

- Connect to `/api/rooms/:id/ws` or subscribe to `/api/rooms/:id/events` and post messages to `/api/rooms/:id/message`. Both use `rooms.handle`. `welcome` includes `project`, `revision`, `peerId`, presence and the room's presentation state. Joining uses the same queue as commits so the first snapshot precedes later edit broadcasts. Presence, playhead, chat and comments do not advance the project revision.
- Send the example above as a message with `type: "ops"`. The hub takes the editor identity from the transport peer. The SSE message adapter uses `peerId` for routing. `requestId` is echoed for correlation, not a deduplication key. Use the latest **confirmed** revision. Older clients may omit `baseRevision` on ordinary edits, giving ordered but unchecked writes.
- Success broadcasts `{type:"ops", ops, assigned, project, revision, baseRevision, peerId, author, requestId}` including the sender. Install the snapshot once. Do not reapply operations or echo a save. Ignore older snapshots. A failed message sends `op_error` to its origin only. `commit` returns `{ok:false,status,code,error,errors,revision,project}`; `revision_conflict` (409) includes the current document. Review and rebase the intent before retrying. Never resend a stale full project with a fresh revision.
- Send `{type:"undo",baseRevision:13}` or `redo` with the current revision. History moves only the requesting editor's entry at the top of the matching stack. A different editor at the tip, absent history, or an external revision change gives `history_conflict` (409). Undo and redo each commit a fresh revision, with `history` on the broadcast. A regular edit clears redo. History holds up to 32 batches per room in memory and expires after five idle minutes without peers or on restart. Use a stable `peerId`; author is the fallback for direct callers. These identifiers are collaboration labels, not authenticated identities.

## Tool invocation

`lib/capabilities.mjs` exports `capabilities`, an array describing the reducer operations by name, group, description, native availability and JSON Schema parameters. `nativeTools()` emits Chat Completions function descriptors. Project reset, replacement and raw patch are excluded from native discovery. For other transports adapt the descriptors' `name`, `description` and `parameters` fields to their native envelope.

```js
// Collect complete calls, including all streamed argument fragments, first.
const ops = calls.map(toolCallToOp);
const result = await rooms.commit(projectId, {
  ops, baseRevision: revisionAtPrompt, scope: { sceneId, beatId }, author, peerId,
});
```

`toolCallToOp` accepts `{function:{name,arguments}}`, `{name,arguments}` or `{name,input}`. It throws for malformed JSON, unknown or restricted tools, missing required fields and invalid or extra top-level arguments. Treat a parse failure as failure of the whole batch. Return a result for **each** original call ID. Never derive `scope`, editor identity or the expected revision from generated arguments.

`applyValidatedOps(project, ops, {scope})` previews a batch without saving. IDs are resolved in order, so later operations can reference earlier additions. The hub repeats validation at commit. Batches contain 1–128 edits. Scope defaults to `"project"`; use `{sceneId}` or `{sceneId, beatId}` to restrict writes. Validation compares the document outside the selected subtree after every reducer step, including implicit changes. For example, setting stage color through `set_background` exceeds scene scope. Scope is a write constraint; adapters must supply trusted policy and authenticate peers if needed.

Design references: [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling) (application-executed calls and correlated results) and [ProseMirror collaboration](https://prosemirror.net/docs/guide/#collab) (central version authority and stale submission handling). This protocol returns full snapshots and leaves conflict resolution to the editor.

Run `node --test tests/collab.test.mjs` for concurrency, reconnect, rollback, history, scope and tool argument checks.
