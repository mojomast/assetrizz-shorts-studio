# RizzTV asset library

Reusable material harvested from the shows, commercials and Originals, for any future production.
One module per category, each `export default [ ...assets ]`; `index.mjs` joins them.

## Start here

The [episode directory](../../docs/EPISODE-ASSETS.md) links to released chapters, alternate routes, covers and backdrops at their published commits. [Asset IDs](../../docs/ASSETS.md) are ready to import. Each episode can also have material beyond its registered assets.

![Night Mail and Last Fry visual assets with their IDs](../../docs/episode-packs.webp)

After `npm ci`, run from the repository root:

```sh
npm run assets -- sky whale
npm run assets -- --episode last-fry
node scripts/episode-assets.mjs --episode night-mail --chapter ep01/night-mail-low --parts --kind prop whales
node scripts/episode-assets.mjs --episode night-mail --get motion/hello
node scripts/episode-assets.mjs --episode night-mail --get prop/launch/express
node scripts/episode-assets.mjs --file your-editable-episode.json --parts
```

Use `node scripts/episode-assets.mjs` directly for clean JSON. `--json` lists matching records; `--get` emits just the selected value. Keys are scoped to a title and chapter; the default is the first chapter. `--parts` reports exact keys for `character`, `set`, `prop`, `location`, `item`, `walk`, `path`, `motion`, `camera`, `graphic`, `transition` and `sound`. Rebase absolute times and replace references to owners and targets. In JS, `stageAsset(episode, 'motion/hello')` from `lib/assets/stage-assets.mjs` returns an independent copy.

Search works offline. `--parts` and `--get` read staged JSON from source or Git objects. On a shallow clone add `--fetch` for a missing episode JSON. This never executes downloaded code or downloads audio tracks. For a code-based film or ad the finder gives its module, imports and known library references. Voice cards store Kokoro reference presets; rigs need the original AssetRizz artwork to render. Check rights before using source-specific material.

## Example: an aerial crossover

```js
import {asset,find,place} from '../../assets/index.mjs'; // from lib/originals/films/
// In draw(k):
place(k,'set.night-mail-sky',640,720,{mode:'aurora'});
place(k,'prop.night-mail-train',680,420,{scale:.8});
place(k,'creature.last-fry-kyle',920,610,{flip:true,pose:'guard',to:'kick',progress:.85});
asset('shot.last-fry-burst').run(k,{x:710,y:340,at:2.4});
// In sound(s): asset('sound.last-fry-hit').cue(s,2.4,{index:4});
// In a staged scene: prop('mail',asset('prop.night-mail-letter').make({open:true}),640,365,700)
```

`asset('creature.last-fry-matthew').poseNames` lists the cel poses. Cel fighters are procedural `creature` painters; normal `character` records supply `rig` and `emotion`. `find('',{episode:'night-mail'})` restricts results to a curated pack. `place` bottom-aligns painters; raw `fx()` props keep the original local origin.

## Poster source and handoff

The episode directory supplies ready-to-use WebPs. `scripts/cover-art/` preserves 155 designs with fixed historical numbering. `node scripts/episode-poster.mjs dry-gulch` lists required fonts; supply `--fonts <TTF-directory>` to render into `data/posters/`. Font files are identified by hashes in `scripts/cover-art/fonts.json` and are not bundled. The two newest poster programs are `scripts/last-fry-posters.mjs` and `lib/shows/night-mail/press.mjs`.

For each new production:

1. Export the painters or vector constructors in its source directory. Use a `packs/<slug>.mjs` adapter like the two examples. Give each item an `episode`, stable ID, source, description, tags and documented default options. Packs import leaf art modules, never films that import this library. Add the pack to `episode-packs.mjs`. Record verified preset names by role in `voice-cards.json`.
2. Check `node scripts/asset-catalog.mjs --only episode-packs --without-rigs` and inspect the sheets under `data/assets/`. Run `node --test tests/episode-assets.test.mjs`. Run `node scripts/publish-assets.mjs --index` to update `docs/ASSETS.md`. Commit the source and indexes. `node scripts/publish-assets.mjs` separately lists registered items in Studio's creative Library.
3. After a release, fetch the current `gh-pages` and `rizztv-media` branches with their history. Run `node scripts/index-episodes.mjs --pages origin/gh-pages` (or pass a commit). It reads Git objects offline, including the commits named by versioned chapter URLs. Commit `episodes.json` and `docs/EPISODE-ASSETS.md` before cleaning up release staging files.

## Asset record
`{id:'<kind>.<slug>', kind, name, description, tags:[...], source:'path it came from', ...payload}`

| kind | file | payload |
|---|---|---|
| set | sets.mjs | `make(opts)` -> vector art document 1280x720, or `draw(k,opts)`. Both are anchored bottom centre: always show one with `place(k,id)` |
| prop | props.mjs | `make(opts)` -> vector art, or `draw(k,opts)` around the origin = bottom centre; `size:[w,h]` |
| creature | characters.mjs | `draw(k,opts)` origin = feet centre; `size:[w,h]`; non-rig beings, costumes, hats |
| character | characters.mjs | `name`, `rig` (a studio rig, as `rig(id)` returns), put it straight into a film's `cast` |
| shot | shots.mjs | `run(k,opts)`; camera moves, transitions, title cards, overlays, effects. Document opts in `description`; every opt has a default |
| music | music.mjs | `tune` for `lib/commercials/music.mjs` sequence(); `mood`, `bpm` |
| sound | music.mjs | `cue(s,at,opts)` scheduling recipes on a film's `s` |

`k` is the film kit (`lib/originals/cine.mjs`, which includes `lib/commercials/kit.mjs`). Drawing is a pure function of `k.t` and opts: no randomness, clocks, files or network. Draw-functions must balance save/restore and not assume any film's cast or lines.

## Use
```js
import {asset,place,find} from '../../assets/index.mjs';
place(k,'prop.office-ham',640,600,{scale:1.2});      // make or draw
asset('shot.iris-title').run(k,{title:'THE END'});
cast:{g:asset('character.clerk')}                     // {name,rig}
s.music(asset('music.noir-walk').tune,{from:0,to:20})
```
Harvesting **copies or re-exports**; it never edits the production it came from. Prefer re-exporting an existing exported function; copy (and tidy) only what is private inside a film or ad.

Check: `node scripts/asset-catalog.mjs --only <file-stem>` draws your assets to `data/assets/<stem>-N.png` and reports failures. Look at the sheets.
