# Season autopilot

Open **Control room → Autopilot**, choose a saved script and an enabled station, then edit the JSON plan. Each row creates one episode. Use a fresh ID prefix, set the duration and submission limits, and choose **Preview season**. Expand the titles to check dialogue, timing and repetition warnings. **Save & start production** saves the entire batch immediately, then submits episodes to the local Factory in row order. Keep the server running; the browser can close.

The progress bar counts episodes currently in the destination loop. The list shows attempts, Factory state and errors. **Cancel season** stops future submissions and requests cancellation of the current Factory job. Saved scripts and releases already in the loop remain. Cancelling just one job in Factory skips that episode without retrying it. After the run, use **Reuse plan** and change its prefix for another season. For individual failures, inspect the saved script and submit it manually in Factory.

## Local JSON API

Use the operator session or an authorized agent with edit, render and schedule permissions. POST with `Content-Type: application/json`.

1. `POST /api/autopilot/preview` with the example below, substituting IDs from `GET /api/tv`. Returns the network `revision`, expanded `episodes`, QA `items`, duration and budgets without saving anything.
2. `POST /api/autopilot/start` with the same fields plus the returned `revision`. Returns 202 with the run. Preview again on a revision conflict. Only one season can run at a time.
3. `GET /api/autopilot/status` returns `null` before first use, otherwise the current or most recent run including `id`, `plan`, `status`, `saved`, `scheduled`, `used` and `items`. Terminal states are `done`, `failed` (including partial completion) and `cancelled`.
4. `POST /api/autopilot/cancel` with `{"id":"<run id>"}`. A stale ID cannot stop a later run.

```json
{
  "templateId": "pilot",
  "stationId": "ch1",
  "maxSeconds": 300,
  "maxAttempts": 4,
  "retries": 1,
  "plan": {
    "prefix": "night-shift",
    "seed": "studio",
    "shared": {
      "title": "Night Shift {{number}} · {{topic}}",
      "lines": {"1": {"text": "{{Next|Tonight}}: {{topic}}."}}
    },
    "rows": [
      {"vars": {"topic": "The lost ticket"}},
      {"vars": {"topic": "The last train"}, "overrides": {"lines": {"1": {"shot": "wide"}}}}
    ]
  }
}
```

`plan` uses `expandSeason`: 1–100 rows, one-based line overrides, seeded choices, optional `autoTiming` and `varyShots`. Unpatched fields, including recorded audio, come from the template. Use a script without old recordings when replacing spoken text. Factual content must pass editorial review; normal network save permissions still apply.

## Limits and recovery

- `maxSeconds` caps the sum of script durations (integer 1–3600, default 600). Template copies and expanded scripts each have an 8 MiB limit. Preview checks library capacity and available loop slots, including pending Factory jobs. Slots are not reserved against other operators.
- `retries` allows 0–3 extra submissions per episode (default 1). `maxAttempts` limits submissions across the season (episode count through 400, default count × (1 + retries)). Each dispatch consumes budget before submission, including rejected or interrupted attempts. Early retries can exhaust the budget before later episodes. Backoff is 1, 2, then 4 seconds. Factory and renderer internal retries are separate. These budgets do not cap wall time or disk usage.
- A single server process atomically replaces `autopilot.json` in its data directory. Startup reconciles interrupted saves against the original revision and episode fingerprints, then checks Factory jobs and playlist membership before retrying. Edited scripts are never silently overwritten. A persisted season cancellation is applied again if the Factory job is still active after restart. Back up the network, autopilot, Factory and render data together with the server stopped.
