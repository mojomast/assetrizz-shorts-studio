# The Dizzy Clam • two silent programs

`dizzy(ids)` in `lib/dizzy.mjs` takes six distinct installed rig **base IDs**, in order: Marnie Bell, Milo Calloway, Verity Vane, Nana Saffron, Gideon Gull, Lachlan Crumb. Both independent cuts carry their own stage, cast, motions and cues. Both are fiction, including Signal News, Level Best and the documentary. The story follows the reinspection in `lib/shows.mjs`; it leaves Barnaby's disappearance open.

Check the installed selection from the repository root:

```sh
TMPDIR=$PWD/data/tmp ASSETRIZZ_ROOT=$PWD/data/real-rigs node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {dizzy} from './lib/dizzy.mjs';
import {episode} from './lib/network.mjs';
const ids=JSON.parse(readFileSync(process.env.ASSETRIZZ_ROOT+'/selection.json'));
for(const cut of dizzy(ids).map(episode)) console.log(cut.id,cut.markers);
JS
```

Save each through `episode.save` using the current network revision. Open `/stage.html?episodeId=dizzy-reopening` or `/stage.html?episodeId=dizzy-field-notes` after saving. For source edits, `cut` adds a marker, `beat` adds a caption, `mute` stores action notes without displaying them. Path key offsets are seconds from the call to `place` or `cup`. Compilation converts them to episode time. When retiming already saved data, check absolute path keys, placement windows, markers and graphics against the new cuts.

## Timing and frame checks

The [DCMP Captioning Key](https://dcmp.org/learn/captioningkey) informed the reading-time pass. This production budgets at most 15 characters per second for dialogue so readers can also watch the actors. The cold open plants a warm chair before the title. Hold on Marnie before her apology and give the visual punchlines their own caption-free beats. The interruption at the apparent equipment failure sells a fictional fix **before** the real motive comes out.

| Sitcom time | Check |
|---|---|
| 0:00 / 0:13 | Empty chair / title |
| 0:18 / 0:40 | News desk / Verity enters from street right |
| 1:12 / 1:54 | Red cup rule / five-person wide |
| 2:01–2:12 | Cup travels left to right then reverses four times; check its base against the counter lip |
| 2:41 / 3:03 | Level Best spot / Nana explains the chair |
| 3:55 / 4:06 | Prize beside Nana as Milo clocks off / Nana slides him the prize along the counter |
| 4:26 / 4:39 | Dusk exit and chair callback / ballot followed by credits to 5:00 |

**Field Notes: The Traveling Cup** runs 1:23. Contrast the untouched cup at 0:21–0:26 with the witnesses' reconstruction at 0:53–0:58. Match Nana's two nods and the four returns to the sitcom at 2:08. Both shots end on Gideon's side. The reporter separates what the test shows tonight from what the witnesses remember. Check that the correction and credit survive the cut to the studio at 1:07.

## Audience and continuity runbook

1. In Control room → Universe, propose **“Milo accepted the red cup on his break”** for `dizzy-reopening` with witnesses Marnie Bell, Milo Calloway and Nana Saffron. For `dizzy-field-notes` propose **“The cup stayed put during the after-hours test”** with Verity Vane and Lachlan Crumb. Keep the latter off Nana's knowledge sheet.
2. On the airing station open [Audience](audience.md) around 4:30. Offer **Field Notes** versus a **Grand Reopening** encore for 30 seconds; the on-screen invitation starts at 4:39. The graphic alone does not open a poll. Vote once on Watch. Let expiry schedule the winner; avoid an early close over the credits.
3. Refresh [Universe](universe.md) and check the winning proposal under published canon and each witness under **Who knows what?** Losing proposals remain pending. With no votes there is no winner. For the next script, only let Verity cite the test if published; on the encore branch, let Nana describe handing over the cup. Neither branch proves why it moved.
