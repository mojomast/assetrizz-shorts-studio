# Build a season

Open `/control.html#season`, select a saved script and choose a new ID prefix. Try **Use sample opening** with the starter rows, then preview. Expand each result to read the dialogue, shot list, timing and warnings. Edit the shared lines to match the topics before saving. A save adds the entire batch to the library; schedule it separately. Draft inputs live in the tab.

Paste a spreadsheet with headers (tab-separated), or use `|` between columns. Each nonblank row makes one episode. Fields cannot contain the separator or a newline. Use `{{topic}}` for a column, `{{number}}` for the three-digit row number, or `{{Hello|Welcome}}` for a seeded choice. Variables are substituted once. To change just the second episode, enter this under **Individual overrides**:

```json
{"2":{"lines":{"1":{"text":"Today: {{topic}}.","duration":4,"shot":"wide"}}}}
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
- `shared` and `overrides` accept `title`, `kind` (news, talk, comedy, game, documentary), `cast` (one name per existing actor, in order, including `[]` for an empty stage) and sparse `lines` keyed from **1**. Each line accepts `speaker` (zero-based index or `-1` for none), `silent`, `text`, `duration` (1–30 seconds) and `shot` (auto, wide, left, right). Row fields win over shared fields. `vars` accepts strings, finite numbers and booleans. Column names use ASCII letters, digits and underscores, cannot start with a digit, and reserve `number`.
- Automatic timing and shot variation default on. Timing estimates use word and character counts plus punctuation, bounded to 1–30 seconds. Explicit patch durations win. Silent and recorded lines keep their timing. Only automatic shots without camera, focus or zoom settings vary. Staged shots vary between wide and automatic framing.
- Invalid inputs throw before saving. QA warnings are advisory: short timing, single-speaker scripts, repeated lines, titles or dialogue, and at least half the lines reused. Comparisons normalize case, punctuation and whitespace against the template, library and earlier rows. Dialogue checks ignore cast, shots and timing.

## Procedural recipe: a recurring handoff

Use a saved stage with actors `host`, `guest`, `band` in that order, a `cafe` scene containing prop `cup`, and two or more lines. Paste a `guest` column alongside `topic` in the input table. This override for episode 2 changes the guest's name, frames their reaction and ends the exchange with a silent beat:

```json
{"2":{"cast":["Jo","{{guest}}","The Trio"],"lines":{
  "1":{"actorId":"guest","sceneId":"cafe","text":"{{Cheers|Thank you}}, Jo!","focus":["guest","cup"],"zoom":1.5},
  "2":{"actorId":null,"sceneId":"cafe","silent":true,"text":"","duration":3,"performances":{"band":"wave"}}
}}}
```

Use `actorId` or `speaker` per patch. A row assignment supersedes either form in `shared`. `performances` replaces the line's clip map; omitted actors use `auto`. Omit the field to retain the template's clips. Focus IDs refer to actors or props in the selected scene. Zoom ranges from 0.5 to 5. Renaming actors preserves IDs, rigs and blocking. Scenes, paths, props, markers, graphics and resource versions travel with the template. Absolute times stay fixed, so disable timing estimates for choreography tied to specific beats.

Recipe design follows two ideas from inkle's [Writing with ink](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md): variable text alternatives and reproducible choices with `SEED_RANDOM`. Here each choice uses the seed, generated episode ID, field and token position. Editing another line won't advance a shared random stream. Alternatives can repeat across rows. For continuity, supply recurring details such as guest names once per row and reuse the same variable instead of repeating a choice. Keep the prefix, seed, template and row order together to reproduce a preview.

## Reusing staged presets

An **Episode** preset replaces the complete stage and script while keeping the destination episode ID. A **Line sequence** keeps the destination stage and inserts after the selected line. Staged sequences resolve actors, performances, scenes and focus targets by ID. For example, moving `guest` from index 1 to 0 moves their speech and clips with them. Missing IDs block application; display names do not resolve mismatches. Additional destination actors use `auto`. Legacy sequences use cast order. Sequences carry referenced custom motions and merge resource pins by ID and version. Conflicting motion definitions block insertion. Camera presets include focus and zoom; preview validates targets across the selected range.

Run `TMPDIR=$PWD/data/tmp node --test tests/season.test.mjs tests/presets.test.mjs` to check JSON exchange and saved transactions.
