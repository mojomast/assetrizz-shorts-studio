# Station programming

Open **Control room → Programming** (`/control.html#programming`). Pick a station, choose its time zone, and add weekly slots. Use **Override** for a one-time broadcast; enter its timestamp in **UTC**, regardless of the weekly time zone. Set **Preview from** near a planned transition to inspect the next ten airings before saving. Clearing both lists and saving restores the ordinary playlist loop.

Saving uses `GET /api/tv` followed by `POST /api/tv` with `{revision, operations: [{type: 'station.save', station}]}`. Send the full station from the current snapshot, including its clock, with an optional `programming` object like this (replace the IDs with saved episodes):

```json
{
  "timeZone": "America/New_York",
  "slots": [
    { "day": 1, "start": "18:00", "minutes": 30, "episodeId": "evening", "locked": true },
    { "day": 1, "start": "18:30", "minutes": 60, "episodeId": "magazine" }
  ],
  "overrides": [
    { "start": 1770074400000, "minutes": 60, "episodeId": "special" }
  ]
}
```

If another operator changes the network, reload inventory and reapply your changes before saving. Switching stations or reloading discards local edits.

## Timing rules

- Weekly slots use an IANA zone and local `HH:MM`, with Sunday = 0 through Saturday = 6. A slot may cross midnight or wrap into Sunday. Missing spring-forward minutes never air; repeated fall-back minutes match both times. A continuous block across an offset change keeps playing.
- Overrides use Unix epoch milliseconds and elapsed minutes. Each list accepts at most 200 entries of 1–1440 whole minutes. Adjacent entries are fine; overlaps within a list are rejected. Times include the start and exclude the end.
- Priority, highest first: **Take now** (from `station.start` until `station.takeUntil` in epoch milliseconds), **locked weekly slot**, **override**, **ordinary weekly slot**, **playlist**. `locked` defaults to false. A blocked override can still play outside the lock. Disabled stations and times before station start are off air.
- Each winning block starts its episode at the beginning and repeats it as needed. Changes cut immediately, even mid-episode. An interrupted block starts again if it regains priority. In gaps the ordinary playlist starts from its first item; an empty playlist means off air. Keep a playlist for continuous viewing. Without programming, the original loop stays anchored to `station.start`.
- Watch, the guide, and XMLTV use the same scheduler. XMLTV rounds timestamps to UTC seconds and skips airings too short to represent. XMLTV can skip off-air gaps; the browser guide stops at the first off-air gap.

`normalizeProgramming(undefined)` returns `undefined`; otherwise the function validates and sorts both lists. `scheduledIds(station)` returns unique episode references from both lists for inventory and editorial checks. Compile `schedule(network, station)` once per snapshot and station, then query the returned function with epoch milliseconds. Recompile when the snapshot changes.
