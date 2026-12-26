# Making an episode

You write one file: `lib/shows/<slug>/ep<N>.mjs` (plus an optional `lib/shows/<slug>/ep<N>-art.mjs` for your own artwork).
Never edit anything else: other people are writing the other episodes at the same moment, and the kit, worlds, engine and tests are shared.
Working examples worth copying from: `lib/substandard-104.mjs` and `lib/substandard-103.mjs` (same row format; older assembly call).

## Format
A 5:00 (300 s) captioned sitcom episode. There are no voices: jokes must land as short captions plus staging. Aim for 85-105 rows.
Shape: cold open ending on a hard turn, title card (about 4 s) near 0:50-1:00, three acts, then a 20-28 s wordless or near-wordless tag with a hook, then 2 s of black.
Tone: dry, specific, warm. Matthew is the confident one with a terrible plan; Kyle is the delighted one with a worse one; they bicker like brothers and are never cruel. Everyone else plays it completely straight. Prefer understatement to shouting. One idea per line; 20-70 characters is ideal, 110 is the ceiling. Set-ups get a beat of silence after them. Give each scene a reason to exist and pay off what you plant.
Include one or two "documentary cutaways" (a deadpan crew member alone, straight to camera, then a silent stare) with a lower third.
Keep everything original: no real people, brands, logos, songs, film quotes or characters (the company named in HUMAN IN THE LOOP's brief is the one exception, as plain words in dialogue only).

## Row format
`[sceneId, speakerId | null, seconds, text, camera, options]`. `null` speaker + `''` = a silent shot. options: `{label, perf:{actor:motionId}, dir:{actor:{gaze, emotion, handTarget, amplitude}}}`.
Acts are `[[rows, seconds], ...]` totalling 300; rows are scaled to fill their act, so keep each act's row total within about 15% of its length. `label:'x'` gives you `at.x` (row start) and `at.xEnd` in scenes, overlays and sound. Labels must be unique.
Every scene id used by a row must exist, and every scene must be used.

```js
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as A from '../../substandard-art.mjs';   // extra art: black(), sparks(), smoke(), can()...
import {cam,prop,put,shake,day,dusk,night,grip,reach,drift,draw,art,fx} from '../kit.mjs';

const cold=[
  ['studio','m',2.4,'We are recording.',cam(640,360,1,640,364,1.1),{label:'open'}],
  ['studio','k',1.8,'We are not.',cam(760,385,1.7)],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const acts=[[cold,55],[act1,65],[act2,80],[act3,74],[tag,26]];
const make=()=>show.build({
  number:1, name:'Pilot', brief:'One-line summary.', acts,
  scenes:at=>[
    {id:'studio',name:'Back room',...dusk,backdrop:W.studio(),
      placements:[put('m',520,690,1.05,{z:500}),put('k',760,694,1.05,{z:501})],
      props:[prop('desk',W.desk(),640,704,800),prop('mug',W.mug(),70,-190,810,{ownerId:'m'})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Pilot'),placements:[],props:[]}
  ],
  looks:{studio:{m:{gaze:'k'},k:{gaze:'m'}}},            // default gaze/emotion/hands per scene and actor
  stance:{studio:{m:'lean-mic'}},                         // default motion per scene and actor
  overlays:at=>[{type:'lower-third',start:at.open+.4,duration:3,title:'The Back Room',detail:'Rent: overdue'}],
  sound:(at,{q,bed})=>{ bed('amb_studio_room',0,at.title,.8); bed('music_mystery_pizzicato',.3,at.title,.85,'music'); q('light_switch',at.open+1,{gain:.6}); }
});
export default make;
```

## Stage rules (1280 x 720; y grows downward)
- An actor at scale 1 is 390 px tall with feet at (x,y): head top y-390, face y-345, waist y-200, shoulders about 105 wide. Stand people at y 650-710, at least 125 px apart. `put(actor,x,y,scale,{z,rotation,flip,path,start,end})`. Larger z is in front. An actor appears once per scene; make another scene for another blocking.
- **The caption covers screen y 548-684.** Frame faces between screen y 150 and 420. `cam(x,y,zoom)` holds; `cam(x,y,zoom,x2,y2,zoom2)` moves over the row; `shake(x,y,zoom,amount)` jolts. Screen y of a point = 360+(Y-y)*zoom. For someone standing at y 700 (face y 355): wide `cam(640,360,1)`, two-shot `cam(x,384,1.5)`, single `cam(x,384,1.75)`. **The engine never zooms people past about 1.8** and widens to keep heads in frame. For a true close-up make a separate scene with only that actor at scale 2.4, y about 1130, x 640, camera `cam(640,330,1.25,640,326,1.36)`. For object inserts make a scene with no actors: use `W.card([[text,size,color],...])` or draw one.
- Vary shots: wide to establish, singles for jokes, inserts for objects and notes, slow pushes for sincerity. Do not leave the same framing for more than three rows.
- `prop(id,art,x,y,z,{scale,rotation,flip,start,end,path,ownerId})`: art from `art()` anchors at its bottom centre; art from `fx()` anchors at its own 0,0. Free props are clamped to x 24-1256, y 140-704. With `ownerId` the x,y are relative to the owner's feet at scale 1 (mouth 0,-330; chest 0,-260; right hand rest about 85,-185; screen-left hand about -85,-185) and follow the owner; keep x,y the same for a held thing and point the hand at it with `grip('propId','right')` (the grip point is 28 px above the prop's anchor; pass a third argument `[dx,dy]` to move it: default `[0,22]`, use about `[0,40]` for small fx() props so the hand meets them). Avoid the words table, desk, chair, seat, bench, stool, counter in ids of anything except real furniture.
- `path:[{at,x,y,scale?}]` moves things in straight lines between absolute episode times. Paths start when their scene first appears. A walking actor animates by itself. Use `start`/`end` to swap props mid-scene.
- Weightless series: actors drift and bob on their own. `rotation` is free (try 12, -20, even 180 for a throwaway). `still:true` on a placement stops the bob; `weightless:false` on a scene gives gravity (ground control). Use `drift(x,y,at.a,at.b,{amp,period,phase,dx,dy})` spread into a free prop to float it.
- `gaze`: another actor's id, a prop id in the scene, 'camera' or 'none'. Set it for every scene; people should look at who is talking to them. `emotion`: neutral warm impatient nervous deadpan triumphant suspicious shy confident exhausted angry excited.
- Motions for `perf`/`stance`: bow shrug point point-left present think surprised laugh concerned skeptical impatient celebrate nod nervous argue hold-low flail haul breaststroke tread wade float float-flail lean-mic carry hands-up arms-folded salute dance big-wave step deadpan warm triumphant suspicious shy pickup drop typing sit-perch sit-bow (sit-* seats them about 40 px lower with knees out). A motion runs from the start of its row.
- Lower thirds: only over rows where they do not repeat the speaker's name; title under 32 characters, detail under 60.
- Drawing your own art: `draw` has R rect, RR rounded, C circle, E ellipse, P polygon, D path (M L H V C Q Z only, under 1200 characters), T text, G group, V linear gradient, O radial gradient, line(color,width). `art(w,h,items)`, `fx(items)`. Up to 160 items, 24 gradients. `anim:{type:'float'|'sway'|'steam'|'snow'|'flicker'|'blink'|'pulse'|'shine'|'spin',speed,amplitude,phase}`. Animate around a point with `transform:{x,y}` and local coordinates. Keep the house look: dark #1b2229 outlines about 3 px, soft gradients. No fast full-screen flashing (nothing large above 2 Hz).
- Vector props already sit in `world.mjs`; also usable: `lib/substandard-art.mjs`, `-art2.mjs`, `-art3.mjs` (phone, headset, puff, sparkle, stamped, teleNote, burst...). No characters or references from SUB-STANDARD, please.

## Sound (at most 100 cues, no voices)
`bed(recipe,from,to,gain,kind,{fadeIn,fadeOut})` loops; kind 'ambience' (default), 'music' or 'sfx'. `q(recipe,time,{gain,duration,pan,kind,params,loop,fadeOut})` plays once. Never leave more than a second or two without a bed. Music beds about .8-1, room tone .6-.9, effects .3-.6, big impacts .4-.5 (one loud hit makes the whole episode quieter). Drop music out just before a punchline. Recipes (* loops well): footstep_wood 0.42s, footstep_tile 0.42s, footstep_carpet 0.42s, footstep_concrete 0.42s, footstep_gravel 0.42s, footstep_grass 0.42s, footstep_metal 0.42s, footstep_stairs 0.42s, footsteps_walk 3.17s, door_open_creak 1.4s, door_close 0.8s, door_slam 1s, door_knock 1.19s, door_locked_rattle 0.92s, drawer_open 0.7s, drawer_close 0.55s, drawer_metal 0.8s, dishwasher_hum* 8s, dishwasher_steam 2.6s, pot_clatter 1.8s, fridge_groan 3.2s, fridge_door 0.9s, plate_clink 0.7s, plate_stack 1.2s, pouring_water 3s, faucet_run* 5s, sizzle_pan* 5s, kettle_whistle 4s, microwave_ding 1.8s, oven_timer_beep 0.65s, kitchen_crash 2.4s, amb_restaurant* 12s, amb_office* 12s, amb_outdoor_street* 12s, amb_outdoor_park* 12s, amb_arena_crowd* 12s, amb_kitchen_room* 10s, amb_studio_room* 10s, amb_newsroom* 12s, amb_banquet_hall* 12s, rain_light* 10s, rain_heavy* 10s, wind_breeze* 10s, wind_storm* 10s, thunder_roll 5.5s, crowd_applause_small 3.8s, crowd_applause_large 5.4s, crowd_cheer 3.3s, crowd_laugh 2.8s, crowd_gasp 1.45s, crowd_groan 1.9s, crowd_oooh 1.8s, impact_thud 0.7s, impact_punch 0.45s, impact_slap 0.3s, impact_glass_break 1.6s, impact_crash 1.8s, impact_metal_clang 1.8s, impact_boom 2.4s, paper_rustle 1.4s, paper_tear 0.7s, book_drop 0.8s, clipboard_clack 0.5s, chair_scrape 1.15s, cup_set_down 0.6s, glass_clink 0.8s, tray_drop 1.3s, light_switch 0.25s, camera_click 0.25s, keyboard_typing 2.2s, carton_thump 0.55s, cork_pop 0.45s, fabric_rustle 0.9s, phone_ring_classic 3.3s, phone_ring_office 3.3s, phone_mobile_buzz 1.79s, phone_dial_tone 2s, phone_hangup 0.8s, gameshow_buzzer 0.8s, gameshow_correct 1.4s, gameshow_wrong 0.9s, gameshow_timer 0.68s, gameshow_time_up 1.6s, gameshow_jackpot 2.6s, gameshow_reveal 1.8s, gameshow_wheel_tick 1.2s, gameshow_round_intro 3.2s, gameshow_door_open 1.6s, station_ident 4s, station_news_stinger 3.4s, station_comedy_bumper 2.4s, station_game_show_stinger 2.6s, station_signoff 4.5s, station_offair_hum* 6s, station_channel_switch 0.6s, commercial_whoosh_in 0.8s, commercial_whoosh_out 0.8s, commercial_jingle_sting 2.2s, commercial_sparkle 1s, commercial_pop 0.35s, commercial_bumper 1.8s, music_comedy_punctuation 1.2s, music_suspense_stab 2.4s, music_suspense_pulse* 11.43s, music_warm_pad* 10s, music_news_bed* 8.57s, music_rock_1994_theme* 7.68s, music_jazz_sting 2.6s, music_sad_trombone 2.6s, music_fanfare_short 2.2s, music_romantic_swell 5s, music_mystery_pizzicato* 9.23s, riser_short 1.6s, riser_long 4s, reverse_swell 1.5s, whoosh_fast 0.6s, whoosh_slow 1.5s, sub_drop 1.8s, sub_hull_hum* 8s, sonar_ping 3s, klaxon_alarm* 2.4s, sparkler_fizzle 3.6s, fuse_burn* 3s, water_blast 4s, water_slosh* 8s, water_splash 1.6s, radio_squelch 0.9s, hold_music* 9.6s, truck_rev 3.2s, firework_burst 2.8s, goose_honk 1.5s, whistle_blow 1.8s, hull_groan 3.4s

## Check your work
Run every command from the repository root with a 600000 ms timeout, because jobs queue for a turn.
1. `node scripts/produce-show.mjs --show <slug> --episode <N> --check` finds timing, framing, reading-speed, missing-prop and sound problems. Fix every PROBLEM.
2. `... --sheet 0-34` writes a contact sheet of rows 0-33 to `data/shows/<slug>/`; **Read the image and look at it properly**: covered faces, floating props, wrong eyelines, empty hands, people standing on each other, unreadable text. Do the whole episode (about 35 rows a sheet).
3. `... --at 12.5,80,81 --tile 640 --name detail` for larger frames at exact seconds, including the middle of any movement.
Two passes of look-and-fix is normal. Do not render the MP4 (that happens centrally), do not use git, do not start servers, do not run the test suite, and do not leave extra files behind. The machine is shared and small: one command at a time, and expect short waits.

## Report back (under 200 words)
Episode title, a two-sentence synopsis, any line you are proudest of, anything that did not come out as you wanted, and anything the other episodes should know.
