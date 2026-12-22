# Station chat and audience picks

Open **Control room → Audience** and select a station. Approve a queued message to make it public, reject it to discard it, or remove a previously approved message. Watchers see the latest 50 approvals for the station they tuned to. Messages are plain text (240 characters; optional display name up to 32). Each station holds at most 100 pending messages, three per viewer.

Choose 2–8 saved episodes and set a duration of 1–86400 seconds. Each station has one current poll. Viewers on the Watch page see totals and can vote once. The server closes the poll at expiry, even without a connected browser. **Close & schedule** finishes early; **Cancel poll** discards the outcome. The most votes wins; ties go to the first tied episode in ballot order. No votes means no schedule change.

If scheduling fails, voting stays closed. Correct the scheduling issue and retry, or cancel to allow a new poll. Retries use the original poll ID. Cancelling does not undo a schedule change that has already been applied.

## Integration

Load `/audience.mjs` as a module on both pages. It mounts in `#audience` on Watch and `#moderator` on Control. Watch dispatches a window `tune` event with `detail: { station, episode }`; the station can be an object with `id` or an ID. The UI refreshes every two seconds.

All routes below are relative to `/api/audience/`. POST requests use JSON and include `stationId`. Operator permissions come from the host server, never the viewer cookie.

| Route | Access | Parameters |
| --- | --- | --- |
| GET `state` | Public | `?stationId=…` (defaults to first); establishes viewer cookie, returns approved messages, poll totals and own choice |
| POST `chat` | Viewer | `text`, optional `name`; returns 202 pending review |
| POST `vote` | Viewer | `pollId`, `episodeId` |
| GET `control` | Operator | `?stationId=…`; includes pending messages and station/episode catalog |
| POST `moderate` | Operator | `messageId`, `decision` (`approve` or `remove`) |
| POST `poll` | Operator | Ordered `episodeIds` array, integer `seconds` |
| POST `close` | Operator | `pollId`; also retries a failed scheduling attempt |
| POST `cancel` | Operator | `pollId` |

Clients must retain the signed `tv_viewer` cookie from `state` for chat and voting. It identifies a browser profile, not a person: clearing cookies or using a different profile creates a new identity. Duplicate votes and stale poll actions return 409.

Run one `createAudience(dataDir, getNetwork, commitWinner)` instance per data directory. Keep `audience.json` private; it stores the signing key, messages, current polls and vote records. Timers resume from saved deadlines on startup. `commitWinner(stationId, episodeId, pollId)` must be synchronous, throw on failure and deduplicate by poll ID so retry after an interrupted write is safe.

Run `node --test tests/audience.test.mjs` to verify moderation, voting, expiry and recovery.
