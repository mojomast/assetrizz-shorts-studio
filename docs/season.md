# Build a season

Open `/control.html#season`, select a saved script and choose a new ID prefix. Try **Use sample opening** with the starter rows, then preview. Expand each result to read the dialogue, shot list, timing and warnings. Edit the shared lines to match the topics before saving. A save adds the entire batch to the library; schedule it separately. Draft inputs live in the tab.

Paste a spreadsheet with headers (tab-separated), or use `|` between columns. Each nonblank row makes one episode. Fields cannot contain the separator or a newline. Use `{{topic}}` for a column, `{{number}}` for the three-digit row number, or `{{Hello|Welcome}}` for a seeded choice. Variables are substituted once. To change just the second episode, enter this under **Individual overrides**:

```json
{"2":{"cast":["Jo","Sam"],"lines":{"1":{"speaker":1,"text":"Today: {{topic}}.","duration":4,"shot":"wide"}}}}
```

## Agent API

`expandSeason(template, plan, inventory)` in `lib/season.mjs` is synchronous and pure. Pass the entire saved episode inventory for collision, capacity and reuse checks. Example from the repository root in Node ESM, with `TV_URL` pointing to the editor's `/api/tv`:

```js
import {expandSeason} from './lib/season.mjs';
const url = process.env.TV_URL;
const response = await fetch(url);
if (!response.ok) throw new Error(await response.text());
const {revision, episodes} = await response.json();
const plan = {
  prefix: 'sky-s1', seed: 42, autoTiming: true, varyShots: true,
  shared: {
    title: 'Sky notes {{number}}: {{topic}}',
    lines: {1: {text: '{{Today|Coming up}}: {{topic}}. {{fact}}'}}
  },
  rows: [
    {vars: {topic: 'Auroras', fact: 'Charged particles make the sky glow.'}},
    {vars: {topic: 'Eclipses', fact: 'The Moon can hide the Sun.'},
     overrides: {lines: {1: {shot: 'wide'}}}}
  ]
};
const {qa, operations} = expandSeason(episodes[0], plan, episodes);
console.log(qa);
if (process.env.SAVE === 'yes') {
  const result = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({revision, operations})});
  if (!result.ok) throw new Error(await result.text());
}
```

- Returns `{episodes, qa, operations}` in input order. One transaction uses `edit` scope and 1–100 `episode.save` operations. On HTTP 409 reload and expand against the new snapshot. IDs are `prefix-001` onward. Existing IDs block expansion.
- `shared` and `overrides` accept `title`, `kind` (news, talk, comedy, game, documentary), `cast` (two names) and sparse `lines` keyed from **1**. Each line accepts `speaker` (**0** or **1**), `text`, `duration` (1–30 seconds), `shot` (auto, wide, left, right). Row fields win over shared fields. `vars` accepts strings, finite numbers and booleans. Column names use ASCII letters, digits and underscores, cannot start with a digit, and reserve `number`.
- Automatic timing and shot variation default on. Timing estimates use word and character counts plus punctuation, bounded to 1–30 seconds. Explicit patch durations win. Only automatic shots vary. Choices depend on seed, generated ID and field location.
- Invalid inputs throw before saving. QA warnings are advisory: short timing, single-speaker scripts, repeated lines, titles or dialogue, and at least half the lines reused. Comparisons normalize case, punctuation and whitespace against the template, library and earlier rows. Dialogue checks ignore cast, shots and timing.
