# Making a RizzTV commercial

An ad is one file, `lib/commercials/ads/<id>.mjs`, exporting `defineAd({...})`. Fake products, real craft: it should look like an agency spent far too much money on a terrible idea.
Create only your own ad files. The kit, scripts, engine and other ads are shared: do not edit them (report a kit bug instead; you can always draw with `k.ctx` directly).

## What makes these work
- **One joke, escalated.** Hook in the first 1.5 s, turn or escalation every 2-3 s, and the best gag lands at or after the logo. The ad itself always believes in the product completely.
- **Nobody speaks.** Kinetic type, pictures, characters and sound carry everything. 15 s holds about 25-35 on-screen words, 30 s about 60-70. Allow 0.35 s plus 1 s per 22 characters for each phrase, and leave the punchline up a little longer.
- **Motion graphics are the point.** Something should always be moving with intent: overshoot, anticipation, staggers, match cuts, camera pushes, parallax, shape transitions, numbers rolling, UI that behaves. Ease everything; nothing slides in linearly. Settle, hold for reading, then leave on purpose. Cut on the music: at 120 bpm a beat is .5 s and a bar is 2 s.
- **A distinct look for every ad.** Two or three colours plus neutrals, one display font and one text font, and a layout idea of its own. Do not reach for the default (dark purple gradient, glowing blobs, centred white text). Build real compositions: big scale contrast, off-centre type, cropping, foreground and background.
- Draw the product properly. It is the star: shading, highlights, an outline or a consistent flat style, a proper label.
- End card: product name lock-up (designed, not just typed), tagline, and one last joke. Fine print is a second joke for people who pause.

## Rules
Everything invented. No real companies, products, logos, people, songs, slogans or film quotes, and no close parodies of a recognisable real ad or mascot. "AI", "chatbot", "GPU", "startup" and so on are fine as plain words. Satirise the industry, not groups of people. No swearing. No fast full-screen flashing (nothing large above 2 Hz). A small "FAKE AD" chip is added at the top left (x 16-308, y 12-40): keep that corner clear.
Avoid the character `0487_petite_sports` (a real team's shirt).

## File
```js
import {defineAd,rig,draw,art} from '../kit.mjs';
export default defineAd({
  id:'my-ad', title:'Product Name', tagline:'The tagline.', seconds:15,        // 15 or 30
  cast:{h:{name:'Host',rig:rig('0997_athletic_retro_computing')}},              // optional; rig(body, otherCharactersHead) mixes two
  draw(k){                                                                      // called for every frame, must depend only on k.t
    if(k.on(0,3)) opening(k); else if(k.on(3,9)) demo(k); else endCard(k);
    k.wipe(3,{type:'bars',colors:['#ffcc33','#ff3366']});                      // covers the cut at 3 s
  },
  sound(s){
    s.music({bpm:120,chords:'C Am F G',drums:{kick:'x...x...',clap:'....x...',hat:'..x.'},
      parts:[{voice:'uke',pattern:'x.xx.xx.'},{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.'}],
      melody:[{voice:'whistle',notes:'G5:4 E5:2 C5:2 D5:8',loop:true}]},{from:0,to:12,gain:.5});
    s.q('commercial_sparkle',9,{gain:.5});
  }
});
```
The canvas is 1280x720 (rendered at 1920x1080, 30 fps). No randomness or clocks: use `k.rnd(i,channel)`.

## Kit (all on `k`; read `lib/commercials/kit.mjs` for exact options, it is short)
- Time: `k.t`, `on(from,to)`, `p(from,to,ease)` 0-1, `tween(from,to,a,b,ease)`, `keys([[t,v],...])`, `inOut(from,to)`, `wave(speed,phase)`, `clamp mix rnd`. Eases: linear in out inOut expoOut expoIn back backIn elastic bounce.
- Space: `layer({x,y,scale,sx,sy,rot,alpha,blend,shadow:[dx,dy,blur,color],blur,clip:[x,y,w,h,r]},fn)`, `cam({x,y,zoom,rot,shake},fn)`.
- Paint: `bg rect rr circle ellipse arc poly line trace star lin rad`; path work with `k.ctx` directly then `k.ink(fill,{stroke,width})`. Blur is slow: use it on small things only.
- Type: `text(str,x,y,{size,font,weight,italic,fill,align,tracking,max,stroke,width,alpha,rot,scale,shadow})` (y is the baseline; `max` shrinks to fit), `block` (wrapped), `kinetic(str,x,y,{start,stagger,dur,by:'word'|'char',style,end,maxWidth,colors,...text})` with styles pop slam rise drop slide blur spin type fade, `typed`, `count`, `legal` (fine print at the bottom), `measure`.
- Characters: `actor(id,x,y,scale,{motion,from,emotion,say:[from,to,'words'],gaze,flip,rot})`. Feet at x,y; 390 px tall at scale 1, face at y-345*scale; scale 2.2 with y about 1050 gives a chest-up close-up. Motions: auto idle walk typing bow shrug point point-left present think surprised laugh concerned skeptical impatient celebrate nod nervous argue hold-low flail haul lean-mic carry hands-up arms-folded salute dance big-wave step deadpan warm triumphant suspicious shy pickup drop float float-flail sit-perch. `from` is when the motion starts. Emotions: neutral warm impatient nervous deadpan triumphant suspicious shy confident exhausted angry excited. Animate x, y, scale and rot yourself for entrances. Look at `data/commercials/cast-preview.png` and `cast-robots.png` for faces; `node scripts/produce-ad.mjs --cast id,id --name mine-x` previews others from `ls data/submarine-rigs/assets/characters`.
- Effects: `rays burst ring confetti grid halftone vignette scanlines wipe(at,{type:'bars'|'circle'|'slide'|'flash'|'iris'})`.
- Interface: `phone window button toggle bar bubble cursor`.
- Fonts installed: Anton, Archivo Black, Inter, Inter Display, Poppins, Montserrat, DM Sans, Roboto, Open Sans, Fira Sans, Source Sans 3, Bitter, Lora, Crimson Text, Cardo, GFS Baskerville, Gelasio, Bitstream Charter, Utopia, Liberation Sans Narrow, Comic Relief, Courier 10 Pitch, DejaVu Sans Mono, Unifont (pixel), Noto Color Emoji (avoid emoji; draw it). Weights: Inter, DM Sans, Poppins, Montserrat 100-900; Anton and Archivo Black only 400.

## Sound
`s.music(tune,{from,to,gain,fadeIn,fadeOut})` plays a tune from the built-in sequencer; read the comment above `sequence` in `lib/commercials/music.mjs`. Voices: piano pluck uke marimba bell whistle organ strings pad choir brass saw chip bass acid sub. Drums: kick boom snare clap hat open shaker snap tom wood cow tamb crash. Write an original little tune that suits the genre, with a proper ending on the logo (a held chord or a three-to-five note mnemonic), not just a loop that stops. Dropping the music out for a punchline is the cheapest laugh there is.
`s.q(recipe,time,{gain,pan,rate,to})` effects, on the motion they belong to; `s.bed(recipe,from,to,gain)` loops. Recipe names are listed under "Sound" in `lib/shows/GUIDE.md`. `rate:.7` lowers pitch.

## Check your work (from the repository root)
1. `node scripts/produce-ad.mjs --ad <id> --check`: reading time, text size, safe area, silence. Fix problems or be sure they are deliberate.
2. `node scripts/produce-ad.mjs --ad <id> --sheet` writes a contact sheet to `data/commercials/<id>-sheet.png`: **Read it and look properly.** Then `--at 3.1,3.2,3.3,9.5 --tile 640` for details and for the middle of movements and transitions.
Judge it as an art director: is there one clear thing to look at in every frame, does type collide with anything, is the product well drawn, is any corner empty, is it actually funny, would you know it from the other ads at a glance? Expect two or three rounds; the first draft is never good enough.
Do not render MP4s, use git, start servers or run the test suite. The machine has two cores: one command at a time. Delete stray files you made.

Report in under 120 words per ad: what happens, the best gag, anything unfinished.

## Looks and jokes already used
Do not repeat these: pastel pharma meadow (hallucinex), white-and-orange software launch (agent-dave), teal thriller trailer (select-all-squares), blue-and-yellow detergent (dash-off), cream luxury toaster (crumb), bevelled 1990s cable (prompt-and-sons), moulded plastic toys (my-first-startup), black-and-white perfume (tokens), gold-and-red cash ad (cash-4-compute), green storybook property (server-farm-estates), acid neo-brutalism (pivotly), teal-and-coral video call (stand-in), navy paper-cut (please-cover), black-and-lime supplement (benchmaxx). Skim two of them for how they use the kit, especially their transitions and end cards. Avoid "Great point", em-dash and "leather" gags.
