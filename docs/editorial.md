# Editorial review

All sets, including news and documentaries, default to **fiction**. Fiction, satire and factual programs each carry a synthetic production label.

In [Control room → Editorial](/control.html#editorial), select a saved news or documentary program and choose **Factual**. Save immediately to mark an incomplete draft as held. Until you save, the previous version still applies. Check the headline, then verify every line. Enter a traceable citation (publisher, date, page, timecode or URL) and tick the review box for that line. Changing the citation clears the check. Save again to apply the review. To withdraw approval, uncheck a line and save.

The system checks coverage, not truth. Sources are plain text, never retrieved or independently verified. Editors are responsible for checking them. Use public citations only; the review travels with the episode. Switching to fiction or satire and saving drops the review.

## API

Read `/api/tv`, then POST the current `revision` with `operations: [{type: 'episode.save', episode}]`. Send the **whole episode**, preserving `editorial` across script edits. Omission means fiction. If another editor saved first, reload and reconcile before retrying.

`episode.editorial` may be `{ "mode": "fiction" }`, `{ "mode": "satire" }`, a held draft `{ "mode": "factual" }`, or a record like this illustrative example:

```json
{
  "mode": "factual",
  "title": "Clock report",
  "claims": [
    {"speaker":"Jess", "text":"It struck noon.", "source":"Town log, 12 June, p. 3", "reviewed":true}
  ]
}
```

Broadcast eligibility requires the current title (120 characters maximum) and one claim per line in order (up to 500). Use the cast **name** (48 characters) and verbatim line (240 characters). Every claim needs a nonblank `source` (500 characters) and boolean `reviewed: true`. Omitted sources and reviews default to empty and false. API editors must clear review when changing evidence. Changing the title, attribution, line count or wording leaves the previous review stale. Timing and camera changes alone preserve eligibility.
