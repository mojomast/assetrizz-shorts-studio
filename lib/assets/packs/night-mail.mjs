// Original artwork from Night Mail, PR #96. Keep the episode's fx() document
// centred for stage users; only the film-kit painter needs a bottom anchor.
import { sky, island, cloud } from '../../shows/night-mail/sky.mjs';
import { depot, cockpit, lantern, counter, consoleDesk } from '../../shows/night-mail/sets.mjs';
import { train, bot, trail, letter } from '../../shows/night-mail/objects.mjs';
import { title } from '../../shows/night-mail/title.mjs';
import * as inserts from '../../shows/night-mail/inserts.mjs';
import { rig } from '../../shows/kit.mjs';

const episode='night-mail';
function record(kind,slug,name,file,description,payload){
  return {id:`${kind}.${episode}-${slug}`,kind,name,episode,description,
    source:`lib/shows/${episode}/${file}.mjs`,tags:['night mail',episode,...slug.split('-')],...payload};
}
const set=(slug,name,file,make,description)=>record('set',slug,name,file,description,{make});
function object(kind,slug,name,file,make,size,anchor,description){
  return record(kind,slug,name,file,description,{size,make,
    draw(k,opts={}){k.art(make(opts),...anchor)} });
}
export default [
  set('sky','Floating islands','sky',({mode}={})=>sky(mode),'Floating archipelago. mode: night, storm, aurora or dawn.'),
  set('depot','Sorting hall','sets',depot,'Brass pneumatic post office, mail slots and clock.'),
  set('cab','Train cockpit','sets',({mode}={})=>cockpit(mode),'Flying locomotive interior. mode: night, storm or aurora.'),
  set('lantern','Lighthouse lantern room','sets',({mode}={})=>lantern(mode),'Prisms and floating islands. mode: night, aurora or dawn.'),
  set('chute','The shredder','inserts',inserts.chute,'Undeliverable mail chute with animated status lights.'),
  set('chart','Navigation chart','inserts',({fork}={})=>inserts.chart(fork),'Route map. fork:true shows the storm decision.'),
  set('stationery','Correspondence','inserts',({kind='address'}={})=>inserts.stationery(kind),'Letter close-up. kind: address, note or stamp.'),
  set('title','Night Mail title','title',title,'Winged star title card for The Last Address.'),
  set('end','Night Mail credits','inserts',inserts.finish,'Starry Night Mail end titles.'),
  object('prop','train','Flying postal train','objects',train,[600,210],[0,-110],'Red streamliner with wheels, burners and headlamp. Faces right.'),
  object('prop','letter','Star-sealed envelope','objects',({open=false}={})=>letter(open),[204,210],[0,-70],'Magical airmail letter. open:true lifts the flap and releases stars.'),
  object('prop','trail','Golden slipstream','objects',trail,[530,160],[250,-80],'Animated glitter and smoke. Raw fx() extends left from the exhaust.'),
  object('prop','island','Needle Island','sky',({lit=true}={})=>island(lit),[520,420],[18,-190],'Floating lighthouse island with a waterfall. lit:false turns off the beacon.'),
  object('prop','cloud','Parallax cloud','sky',cloud,[570,130],[0,-65],'Layered foreground bank of clouds.'),
  object('prop','counter','Postal counter','sets',counter,[1300,184],[0,0],'Sorting office foreground furniture.'),
  object('prop','console','Brass instrument panel','sets',consoleDesk,[1300,184],[0,0],'Cockpit foreground controls and gauges.'),
  object('prop','seal','Fragile stamp','inserts',inserts.seal,[550,250],[0,-120],'Red diagonal parcel postmark.'),
  object('prop','meteor','Falling star','inserts',inserts.meteor,[270,255],[0,-128],'Guiding star with a glowing trail.'),
  object('prop','lightning','Lightning bolt','inserts',inserts.lightning,[340,735],[-30,-340],'Fork of electricity for storm scenes.'),
  object('creature','pip','Pip','objects',bot,[190,215],[0,-103],'Hovering postal robot with blinking eyes and a stamp.'),
  object('creature','whale','Sky whale','inserts',inserts.whale,[655,410],[52,-175],'Animated low-route whale with a luminous spout.'),
  ...[['mira','Mira','0878_slim_aviation',null,'confident','Night pilot'],
      ['ellis','Ellis','1326_stocky_knitwear',null,'warm','Lighthouse keeper'],
      ['blue-sleeves','Blue Sleeves','0878_slim_aviation','0247_tall_maritime','warm','Flashback pilot']]
    .map(([slug,name,base,head,emotion,description])=>record('character',slug,name,'ep1',description,{rig:rig(base,head),emotion})),
  record('sound','letter','Mail signature','score','Paper, two clicks and a pop. gain, pan.',{
    cue(s,at,{gain=1,pan=0}={}){
      for(const [name,dt,level] of [['paper_rustle',0,.43],['clipboard_clack',.72,.43],['clipboard_clack',1.05,.43],['commercial_pop',1.38,.38]])s.q(name,at+dt,{gain:level*gain,pan});
    }
  })
];
