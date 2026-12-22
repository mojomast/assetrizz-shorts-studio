# RizzTV playout

Open `/watch.html` on the studio server or `/` on the optional viewer port. Pick a channel in the guide, use the previous/next buttons, or press Left/Right with the page or player focused. Search covers channel numbers, names, logos and the current and next titles. Stars and the last channel are saved in this browser when local storage is available. The fullscreen button expands the player within the page if native fullscreen is unavailable; Escape exits.

## Program schedule

Expand **Program schedule** to see two minutes of local airtime, marked every 15 seconds. The red line shows the current time. Scroll sideways to see later shows on narrow screens. **Earlier** and **Later** move by two minutes; **Now** returns to the live window. Select a channel name to tune in. Select a show for its full airtime, cast and category. Arrow keys move between program buttons. Escape closes the details. Watching always joins the channel live, even when viewing an earlier or future listing.

Choose **Remind me** on a future show, or reopen it to cancel. Keep the viewer open: reminders appear on the page, even with the schedule collapsed, and never switch channels automatically. They are stored in this browser when local storage is available. Rescheduling or removing a showing drops its reminder. A background tab may deliver a reminder late; ended shows are skipped.

## One clock for the player and guide

`GET /api/tv` supplies a network snapshot. The viewer checks for a changed revision every ten seconds and keeps the last working snapshot in memory during outages. Keep device clocks synchronized: the player uses the device's epoch time, while the XMLTV window uses server time.

`current(network, station, nowMs)` in `lib/schedule.mjs` returns `{episode, start, end}` in epoch milliseconds (start inclusive, end exclusive), or `null` before launch, when disabled or when no entry can play. `schedule(network, station)` returns a reusable lookup for that snapshot. Rebuild it on edits. Each episode's line durations in seconds are summed and rounded once to milliseconds. Missing or invalid entries are skipped; repeats are intentional. The playlist loops from `station.start`, so changing its order or durations can immediately change the program on air. Query the current slot's `end` to get the next one.

Committed audience branches are wall-clock overlays in `network.branches`. For `branch.start <= now < branch.end`, lookup returns the branch episode slot with `branch: {pollId, decisionId, optionId, label, parentEpisodeId}`; at `branch.end` the unchanged parent schedule is returned at its true wall-clock position, so a branch never shifts or loops the station clock. A missing, unplayable or unreviewed branch episode is ignored and the parent airs. `schedule(network, station, {overlay:false})` or `at.parent(now)` reads only the parent schedule. Parent slots are truncated at the next branch start so the guide, progress and “Up next” show the interruption. See [interactive branching](branching.md).

The 1280×720 canvas renders at `(Date.now() - slot.start) / 1000` seconds. Switching channels or returning from a background tab joins live rather than replaying missed frames. Reduced motion lowers frame frequency. If the canvas or renderer fails, timed speaker text continues. The viewer dispatches `tune` on `window` with `{station, episode}` in `detail`; the episode can be absent off air. Audience controls mount in `#audience`. While a branch slot airs, the player adds a non-interactive `Audience branch` tag and on-canvas label pill; an `audience` event from the panel triggers an immediate `/api/tv` refresh when a branch commit arrives between regular polls.

## Export and checks

`GET /api/tv/guide.xml` exports the next hour. `xmltv(network, startMs, endMs)` includes enabled channels and all programs overlapping the requested half-open interval. It preserves the complete first and last program boundaries, rounds timestamps to seconds and uses explicit UTC `+0000`. The onscreen guide uses local time.

Run `node --test tests/schedule.test.mjs`. For a browser check, open the same station in two tabs. Leave one hidden over a program boundary, then return and compare the title and time remaining. Disconnect after initial load to check continuity; reconnect and change the schedule to check revision refresh.

References: [XMLTV DTD](https://github.com/XMLTV/xmltv/blob/master/xmltv.dtd), MDN [animation frame timing](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) and [fullscreen activation](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).
