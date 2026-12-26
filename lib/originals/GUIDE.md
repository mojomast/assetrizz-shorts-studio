# Making a RizzTV Original

A short film in one file, `lib/originals/films/<id>.mjs` (optional extra art in `<id>-art.mjs` beside it), 90-120 seconds, absurd and funny, **shot like someone with a film degree and no supervision**.
Create only your own files. The kits, engine, assets and other films are shared: do not edit them (report a kit bug; you can always draw with `k.ctx` yourself).

## Read first
`lib/originals/cine.mjs` (the film kit, short) and `lib/commercials/GUIDE.md` (the base kit it extends: time, layers, cam, paint, type, actors, vector art, effects, sound). Then **look at** `data/originals/assets-sets-*.png` and `assets-props-*.png`: every set and prop made for earlier shows. Names are MODULE.export: SS/S2/S3 = `lib/substandard-art[2|3].mjs`, CO/DW/HL/NA = `lib/shows/<carry-on|dead-weight|human-in-the-loop|nobody-asked>/world.mjs`, CO1..NA4 = `.../ep<N>-art.mjs`. Reuse them heavily; combine them in ways they were never meant for. Character faces: `data/commercials/cast-preview.png`, `cast-robots.png`. `lib/commercials/ads/*.mjs` are 26 finished ads you can read for technique, show on an in-world screen (`ads:['fort-nox']`, `k.tv(...)`), or borrow products from in spirit.

## The asset library (use it first)
`lib/assets/` holds 800 sets, props, characters, creatures, camera/effect shots, themes and sound cues from every earlier production. Read `lib/assets/README.md`; search `docs/ASSETS.md` or `find('goose',{kind:'creature'})`; **look at** the sheets in `data/assets/*.png`. Build from these, combine them in new ways, and draw new things only when the story needs them. Put new, reusable things in your `<id>-art.mjs` as exported functions with a one-line comment, so they can be harvested later.

## The stars
Matthew and Kyle star in every Original (import a show's `cast.m` / `cast.k` from its world.mjs; dead-weight also has spacesuit versions). Matthew: confident, terrible plan. Kyle: delighted, worse plan. They bicker like brothers, never cruel. Everyone else plays it completely straight. Supporting characters from the worlds' casts, robots, aliens and monsters are all welcome. Avoid `0487_petite_sports`.

## File
```js
import {defineFilm,rig,draw,art,fx,ease} from '../cine.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
export default defineFilm({
  id:'my-film', title:'THE TITLE', tagline:'One line.', seconds:104,
  cast:{m:W.cast.m,k:W.cast.k,c:{name:'Clerk',rig:rig('2001_tall_robot_service_butler')}},
  ads:[],                                    // commercial ids, only if one appears on a screen
  lines:[{from:4,to:6.5,who:'m',text:'I have a plan.'}],   // subtitles; no overlaps; 0.6s + 1s per 20 chars minimum. The speaker's mouth moves by itself. who:null = narrator
  draw(k){ /* everything, as a pure function of k.t */ },
  sound(s){ /* same as ads: s.music(tune,{from,to,gain}), s.q(recipe,time,{gain,pan,rate}), s.bed(recipe,from,to,gain) */ }
});
```
1280x720, rendered 1920x1080 at 24 fps. No voices: jokes land as short subtitles, title cards, signs and staging. No randomness or clocks (`k.rnd`). The bottom 130 px belong to subtitles; keep faces above. A small "RizzTV ORIGINAL" bug is added top left. Write `draw` as a list of shot functions picked by time; a shot every 2-6 s.

## Camera and effects (all on `k`, details in cine.mjs)
- `stage3d({x,y,z,lens,focus,aperture,roll,shake},[{z,draw,blur}])`: real multiplane depth. z=1000 is 1:1; bigger z is farther. Animate the camera for dolly, crane, truck, parallax, rack focus (move `focus`, aperture 20-60). `vertigo(u)` is the dolly zoom: spread it into stage3d and make the background oversize (scale 3+ at z 1800) or edges show. Far planes always need to be oversize.
- `split`, `whip`, `kaleido`, `droste`, `atTime` (replay, freeze frame, bullet time: freeze the actors while the camera moves), `ghosts`, `plate` (blur / silhouette / tint a layer), `castShadow`, `reflection`, `rim`, `cam` (roll = Dutch angle), `wipe` (iris, circle, bars).
- Stock and light, called after the picture: `grade(noir|tealOrange|golden|cold|bleach|sepia|technicolor|nightVision|night|horror|dream)`, `bloom`, `aberration`, `grain`, `oldFilm`, `vhs`, `flare`, `leak`, `spot`, `blinds`, `godrays`, `letterbox(ratio)` (animate it), `fade`.
- Story: `slate`, `nameCard`, `credits`, `tv`, `k.captionStyle={y,size,fill,accent,bg}` (set in draw to restyle subtitles).
`bloom`, `aberration` and `kaleido` are the slowest; use them on moments, not the whole film. Keep the average frame under about 90 ms (`--check` prints it).

## What makes it great
- An absurd premise played with total seriousness, escalating every 10-15 s, with a real ending and a last gag during or after the credits. Cold open hooks in 3 s; a designed title sequence by about 0:15.
- One strong visual identity that belongs to its genre (aspect ratio, grade, lens habits, subtitle style, title design, music), and at least six clearly different techniques, each used because it serves a joke. One showstopper sequence people would rewind.
- Vary shot size: extreme close-up (actor scale 4, y about 1650), close, two-shot, wide, overhead, insert. Foreground objects. Cut on the music.
- Original score via the sequencer: a theme, a variation at the turn, a proper ending. Drop it out before punchlines. Effects on every visible impact.
- Everything invented. No real people, brands, songs, film quotes or recognisable film parodies of a particular shot or character. No swearing, no gore. No fast full-screen flashing (nothing large above 2 Hz).

## Check your work (repository root, one command at a time: two cores, ten people)
1. `node scripts/produce-film.mjs --film <id> --check` (run with a 600000 ms timeout)
2. `... --sheet --from 0 --to 40 --count 30` (then the other thirds, `--name b`, `--name c`) and **Read each image and look properly**. `--at 12,12.2,12.4 --tile 640` for movements and transitions.
Fix what an art director would: unclear focus, covered faces, floating or empty-handed actors, gaps at plane edges, dead stretches, jokes that do not read. Two or three passes.
Do not render the MP4, use git, start servers or run the test suite. Delete stray files you made.
Report in under 150 words: synopsis, the showstopper, anything unfinished, any kit bug.
