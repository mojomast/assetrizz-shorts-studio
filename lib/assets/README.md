# RizzTV asset library

Reusable material harvested from the shows, commercials and Originals, for any future production.
One module per category, each `export default [ ...assets ]`; `index.mjs` joins them.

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
