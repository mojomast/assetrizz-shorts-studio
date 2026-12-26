// Non-rig beings. Each `raw(k,opts)` draws in its source's own coordinates; characters-boxes.mjs
// holds its measured bounds so the exported draw puts the feet (lowest point) at the origin.
import {TAU,clamp} from '../originals/cine.mjs';
import * as S2 from '../substandard-art2.mjs';
import * as S3 from '../substandard-art3.mjs';
import * as CO from '../shows/carry-on/world.mjs';
import * as CO1 from '../shows/carry-on/ep1-art.mjs';
import * as CO2 from '../shows/carry-on/ep2-art.mjs';
import * as CO3 from '../shows/carry-on/ep3-art.mjs';
import * as CO4 from '../shows/carry-on/ep4-art.mjs';
import * as DW from '../shows/dead-weight/world.mjs';
import * as DW3 from '../shows/dead-weight/ep3-art.mjs';
import * as DW4 from '../shows/dead-weight/ep4-art.mjs';
import * as HL2 from '../shows/human-in-the-loop/ep4-art.mjs';
import * as HL3 from '../shows/human-in-the-loop/ep3-art.mjs';
import * as NA2 from '../shows/nobody-asked/ep2-art.mjs';
import * as HONK from '../originals/films/big-honk-art.mjs';
import * as NOON from '../originals/films/high-noon-rinse-art.mjs';
import * as BAGS from '../originals/films/wild-baggage-art.mjs';
import * as SOCK from '../originals/films/the-left-sock-art.mjs';
import * as TERMS from '../originals/films/i-agree-art.mjs';
import * as H from './characters-harvest.mjs';

const SS2='lib/substandard-art2.mjs',SS3='lib/substandard-art3.mjs',ADS='lib/commercials/ads/',FILMS='lib/originals/films/';
const memo=new Map();
// A vector-art export drawn about its own origin.
const vec=(key,make,o={})=>k=>{let d=memo.get(key);if(!d){d=make();memo.set(key,d)}k.art(d,0,0,o)};
export const creatures=[];
const add=(slug,name,source,tags,description,raw)=>creatures.push({slug,name,source,tags,description,raw});

// ---- geese and other birds ----
add('goose-hero','Big Honk Goose',FILMS+'big-honk-art.mjs',['goose','bird','poseable'],"The poseable goose, faces right. pose 'stand'|'walk'|'honk'|'sleep'|'shut'; mood 'cardboard' for the decoy; head:[dx,dy]; flip.",
  (k,{pose='stand',mood,head=[0,0],flip=false,open,lid}={})=>HONK.goose(k,{x:0,y:0,flip,head,card:mood==='cardboard',sleep:pose==='sleep',shut:pose==='shut',walk:pose==='walk'?k.t*2.2:null,open:open??(pose==='honk'?.8+.2*Math.sin(k.t*14):0),lid:lid??.35}));
add('goose-pool','Pool Goose',SS2,['goose','bird','swimming'],'Sub-standard goose afloat.',vec('gpool',()=>S2.gooseSwim()));
add('goose-captain','Captain Goose',SS3,['goose','bird','cap'],'Goose in a peaked cap. headset:true adds the sonar headset.',(k,{headset=false}={})=>vec('gcap'+headset,()=>headset?S3.hatGoose():S3.smallGoose(true))(k));
add('goose-neck','Periscoping Goose Neck',SS2,['goose','neck','tube'],'Head and neck reaching out of a hatch. mood "calm" or "startled" (default). stretch scales the neck.',(k,{mood='startled',stretch=1}={})=>k.layer({sy:stretch},()=>vec('gneck'+mood,()=>mood==='calm'?S2.gooseCalm():S2.gooseNeck())(k)));
add('goose-shadow','Goose Shadow',SS2,['goose','underwater','silhouette'],'Ominous goose silhouette under water.',vec('gshadow',()=>S2.gooseShadow()));
add('goose-detective','Suspect Goose',FILMS+'goose-noir.mjs',['goose','noir','fedora'],'Noir suspect. honk 0..1 opens the beak; fedora (default true); flip.',(k,{honk=0,fedora=true,flip=false}={})=>H.gooseNoir.bird(k,0,0,1,{honk,fedora,flip}));
add('goose-parchment','Parchment Goose',ADS+'fort-nox.mjs',['goose','medieval','shocked'],'Illuminated-manuscript goose. shock 0..1 stretches the neck.',(k,{shock=0}={})=>H.fortNox.goose(k,0,0,1,shock));
add('goose-waddle','Waddling Goose',ADS+'hallucinex.mjs',['goose','walking'],'Small storybook goose that waddles in place. phase offsets the gait.',(k,{phase=0}={})=>H.hallucinex.goose(k,0,0,1,phase));
add('goose-overhead','Overhead Chorus Goose',FILMS+'i-agree-art.mjs',['goose','top-down','dance'],'Goose seen from above, flapping in time. rot radians; kind goose|robot|tin|alien|frog switches dancer.',(k,{rot=0,kind='goose',beat}={})=>TERMS.topDancer(k,kind,0,0,rot,1,beat??k.t*2));
add('swan','Unimpressed Swan',ADS.replace(ADS,'lib/shows/carry-on/ep2-art.mjs'),['swan','bird'],'A swan neck and head with strong opinions.',vec('swan',()=>CO2.swan()));
// ---- gnomes ----
add('gnome-clement','Clement the Gnome',FILMS+'high-noon-rinse-art.mjs',['gnome','western','serape'],'Gunslinger gnome. mood "squint" or "wide"; talk; arms 0..1; hat (default true); look -1..1.',(k,{mood,talk=false,arms=0,hat=true,look=0,rot=0}={})=>NOON.gnome(k,0,0,1,{squint:mood==='squint'?1:0,talk,arms,hat,look,rot}));
add('gnome-alan','Alan the Gnome','lib/shows/carry-on/world.mjs',['gnome','garden'],'The original garden gnome.',vec('gnome',()=>CO.gnome()));
add('gnome-holiday','Holiday Gnome','lib/shows/carry-on/ep3-art.mjs',['gnome','sunglasses','holiday'],'Alan, on holiday in shades.',vec('gnomeh',()=>CO3.gnomeOnHoliday()));
add('gnome-mob','Gnome Mob','lib/originals/films/high-noon-rinse-art.mjs',['gnome','crowd','army'],'count gnomes bobbing in formation. mood "squint".',(k,{count=5,mood}={})=>{for(let i=0;i<count;i++)NOON.gnome(k,(i-(count-1)/2)*56,-Math.abs(Math.sin(k.t*6+i*1.3))*14,1,{squint:mood==='squint'?1:0,arms:(i%3)/3})});
// ---- living luggage ----
add('suitcase-wild','Wild Suitcase',FILMS+'wild-baggage-art.mjs',['suitcase','luggage','alive','eyes'],'Living suitcase. mood "calm"|"angry"|"asleep"|"startled"; color; handle 0..1.6; look -1..1; lash; tag text; flip.',(k,{mood='calm',color,handle=0,look=0,lash=false,tag,flip=false}={})=>BAGS.bag(k,0,0,1,{color,handle,look,lash,tag,flip,shadow:false,angry:mood==='angry'?1:0,lid:mood==='asleep'?0:mood==='startled'?1.2:undefined}));
add('suitcase-keith','Keith, a Suitcase in a Hat','lib/shows/carry-on/ep3-art.mjs',['suitcase','luggage','keith','hat'],'Keith. name and color change the label and shell.',(k,{name='KEITH',color='#2f7fc0'}={})=>vec('keith'+name+color,()=>CO3.hatted(name,color))(k));
add('suitcase-herd','Suitcase Herd',FILMS+'wild-baggage-art.mjs',['suitcase','herd','stampede'],'count wild suitcases hopping together. mood "angry".',(k,{count=5,mood}={})=>{for(let i=0;i<count;i++)BAGS.bag(k,(i-(count-1)/2)*120,-Math.abs(Math.sin(k.t*7+i*1.9))*30-(i%2)*26,.8+(i%3)*.14,{color:BAGS.COLORS[i%8],angry:mood==='angry'?1:0,blink:i*.17,handle:(i%3)*.3,shadow:false})});
add('eyeshine','Eyes in the Dark',FILMS+'wild-baggage-art.mjs',['eyes','dark','predator'],'Two glowing eyes. color; blink (default true).',(k,{color,blink=true}={})=>{if(!blink||(k.t%3.3)>.14)BAGS.eyeshine(k,0,0,2,{color})});
// ---- predators, sentries, watchers ----
add('mop-predator','The Mop Bucket (it hunts)',FILMS+'wild-baggage.mjs',['mop','bucket','predator','monster'],'Apex predator. chomp 0..1 (mood "hunting" animates it); eyes; rot; flip.',(k,{mood,chomp,eyes=true,rot=0,flip=false}={})=>H.wild.bucket(k,0,0,1,{rot,eyes,flip,chomp:chomp??(mood==='hunting'?Math.abs(Math.sin(k.t*8)):0)}));
add('camera-eye','Watching Device Eye',ADS+'please-cover.mjs',['eye','surveillance','sentry','camera'],'The little light on everything, opening to look at you. look:[x,y]; open false shuts it.',(k,{look,open=true}={})=>H.cover.eye(k,0,0,80,0,look??[Math.sin(k.t*1.3)*300,80],open?99:0));
add('giant-eye','Enormous Eye',SS2,['eye','monster','giant'],'A vast orange eye at the porthole.',vec('bigeye',()=>S2.bigEye()));
add('giant-foot','Enormous Webbed Foot',SS2,['foot','monster','giant','goose'],'Goose foot of unreasonable size.',vec('bigfoot',()=>S2.bigFoot()));
// ---- socks and laundry ----
add('sock-captain','The Left Sock',FILMS+'the-left-sock-art.mjs',['sock','kyle','space','feelings'],"Heroic knitted sock. mood 'theirs' for the alien sock; turn -1..1; glow 0..1; wave; rot.",(k,{mood,turn=1,glow=0,wave=.04,rot=0,tag=true}={})=>SOCK.sock(k,0,0,1,{colors:mood==='theirs'?SOCK.THEIRS:SOCK.KYLE,turn,glow,wave,rot,tag}));
add('sock-feelings','Sock with Feelings',FILMS+'high-noon-rinse-art.mjs',['sock','feelings','laundry'],"A small sock with a face. mood 'happy'|'sad'|'shocked'.",(k,{mood='happy'}={})=>{const s=1+.03*Math.sin(k.t*4);k.layer({sy:s},()=>{NOON.sock(k,0,0,2,0);
  for(const x of [-14,18]){k.circle(x,-30,9,'#fff',{stroke:'#1b2229',width:3});k.circle(x+2,-29,mood==='shocked'?2.5:4.5,'#1b2229')}
  if(mood==='shocked')k.ellipse(2,-4,7,10,'#5a2a22');else k.arc(2,mood==='sad'?8:-12,11,mood==='sad'?-55:125,mood==='sad'?55:235,{stroke:'#1b2229',width:4});
  if(mood==='sad')k.ellipse(24,-16+(k.t*14)%16,3,5,'#6fc3f0')})});
add('sock-damp','Damp Sock','lib/shows/nobody-asked/ep2-art.mjs',['sock','wet','laundry'],'A dripping orange sock.',vec('damp',()=>NA2.dampSock()));
// ---- tiny folk and odd creatures ----
add('tiny-crew','Two Tiny Spacewalkers','lib/shows/dead-weight/ep3-art.mjs',['tiny','spacesuit','tether'],'Two little suits on a tether. sucky adds the hand vacuum.',(k,{sucky=true}={})=>vec('tiny'+sucky,()=>DW3.tinyMen({sucky}))(k));
add('tiny-suit','Empty Little Spacesuit','lib/shows/dead-weight/ep3-art.mjs',['spacesuit','tiny'],'A small suit, nobody in particular.',vec('tsuit',()=>DW3.tinySuit()));
add('barbara','Barbara, Tomato Astronaut','lib/shows/dead-weight/ep3-art.mjs',['tomato','spacesuit','barbara','crew'],'A tomato in a spacesuit. A valued colleague.',vec('barb',()=>DW3.barbara()));
add('float-blob','Floating Water Blob','lib/shows/dead-weight/world.mjs',['blob','water','space'],'Wobbling weightless blob. color; mood "alive" adds eyes.',(k,{color='#5eb7e6',mood}={})=>{k.layer({scale:3},()=>vec('blob'+color,()=>DW.blob(color))(k));if(mood==='alive')for(const x of [-18,18]){k.circle(x,-4,11,'#fff',{stroke:'#1b2229',width:3});k.circle(x+Math.sin(k.t*2)*4,-3,5,'#1b2229')}});
add('bee','Office Bee','lib/shows/human-in-the-loop/ep4-art.mjs',['bee','insect','flying'],'A buzzing bee.',k=>k.layer({scale:2,y:Math.sin(k.t*9)*4},()=>vec('bee',()=>HL2.bee())(k)));
add('bug','Software Bug',ADS+'vibe-a-code.mjs',['bug','beetle','code','swarm'],'Scuttling beetle. variant 0..3 changes colour; count makes a swarm.',(k,{variant=0,count=1}={})=>{for(let i=0;i<count;i++)H.gadget.bug(k,(i%5-(Math.min(count,5)-1)/2)*110+Math.sin(k.t*5+i)*12,-Math.floor(i/5)*100+Math.cos(k.t*4+i*2)*8,1,Math.sin(k.t*3+i)*12,variant+i)});
add('snail','Marginalia Snail',ADS+'fort-nox.mjs',['snail','medieval'],'A manuscript snail. flip.',(k,{flip=false}={})=>H.fortNox.snail(k,0,0,1,{flip}));
add('sheep','Counting Sheep',ADS+'cloud-ten.mjs',['sheep','sleep','dream'],'Fluffy night sheep. run phase (mood "running" animates); blink; rot.',(k,{mood,blink,rot=0}={})=>H.cloudTen.sheep(k,0,0,1.6,{rot,run:mood==='running'?k.t*2.5:0,blink:blink??(k.t%3<.15)}));
add('dog-baggage','Sniffer Dog','lib/shows/carry-on/world.mjs',['dog','pet'],'The airport dog, tail going.',vec('dogco',()=>CO.dog()));
add('dog-sitting','Sitting Dog','lib/shows/carry-on/ep2-art.mjs',['dog','sit','good'],'The same dog, sitting.',vec('sitdog',()=>CO2.sitDog()));
add('dog-office','Office Puppy','lib/shows/human-in-the-loop/ep4-art.mjs',['dog','puppy'],'The office puppy.',vec('pup',()=>HL2.dog()));
add('dog-toy','Toy Dog',ADS+'my-first-startup.mjs',['dog','toy','plastic','wheels'],'Moulded-plastic pull-along dog. mood "sad"; wag animates.',(k,{mood}={})=>H.toyShow.dog(k,{wag:mood==='sad'?0:Math.sin(k.t*9),sad:mood==='sad'?1:0}));
add('plane-toy','Toy Plane with a Face',ADS+'my-first-startup.mjs',['plane','toy','face'],'Plastic plane. mood "soot" after the incident.',(k,{mood}={})=>H.toyShow.plane(k,{soot:mood==='soot'?1:0}));
add('founder-toy','Founder Action Figure',ADS+'my-first-startup.mjs',['toy','figure','founder'],'Plastic founder on a PUSH base. turn radians; armL/armR degrees; face "grin"|"flat"; base.',(k,{turn=0,armL,armR,face='grin',base=true}={})=>H.toyShow.founder(k,{turn,face,base,armL:armL??20+Math.sin(k.t*6)*12,armR:armR??-20-Math.sin(k.t*6)*12}));
add('investor-toy','Investor Squeeze Toy',ADS+'my-first-startup.mjs',['toy','investor','money'],'Squeezable investor. squeeze 0..1.',(k,{squeeze=0}={})=>H.toyShow.investor(k,{sq:squeeze}));
add('frost-robot','Robot in a Bobble Hat',ADS+'singularity-calendar.mjs',['robot','winter','scarf','hat'],'Cosy robot bust. mood "sad" or "happy"; snow 0..1; scarf 0..1 grows it.',(k,{mood='happy',snow=0,scarf=0,look=[0,0]}={})=>H.calendar.robot(k,0,0,1,{mood:mood==='sad'?0:1,snow,scarf,look}));
add('expert-beard','The Ageing Expert',ADS+'singularity-calendar.mjs',['expert','beard','old','bust'],'Waist-up expert. age 0..1 recedes the hair and grows the beard.',(k,{age=.5}={})=>H.calendar.expert(k,0,0,1,age));
add('phil-cabinet','Phil, a Filing Cabinet',ADS+'context-crunch.mjs',['phil','cabinet','mascot','rubberhose'],"Rubber-hose filing cabinet. mouth 0..1; mood 'happy'|'dizzy'|'worried'; name; files 0..3; poseL/poseR 'open'|'fist'.",(k,{mood='happy',mouth,name='PHIL',files=3,poseL='open',poseR='open',look=[0,0]}={})=>H.crunch.phil(k,0,0,1,{mouth:mouth??(mood==='happy'?.5:0),dizzy:mood==='dizzy'?1:0,brow:mood==='worried'?1:0,name,files,poseL,poseR,look}));
add('bag-adrift','Drifting Plastic Bag',ADS+'nobody.mjs',['bag','plastic','drifting'],'A carrier bag with a life of its own.',k=>H.lonely.bag(k,0,0,3));
add('knight-password','Manuscript Knight',ADS+'fort-nox.mjs',['knight','medieval','armour'],'Storybook knight. age 0..1; walk; sit; mood "sad"; flip.',(k,{age=0,walk=0,sit=false,mood,flip=false}={})=>H.fortNox.knight(k,0,0,1,{age,walk,sit,sad:mood==='sad'?1:0,flip}));
add('castle-guard','Castle Guard',ADS+'fort-nox.mjs',['guard','sentry','medieval','halberd'],'Halberdier sentry. mood "shouting"; halberd; look.',(k,{mood,halberd=true,look=0}={})=>H.fortNox.guard(k,0,0,1,{shout:mood==='shouting'?1:0,halberd,look}));
add('raider','Tiny Raider',ADS+'fort-nox.mjs',['raider','medieval','walking'],'A small marching raider.',k=>H.fortNox.raider(k,0,0,1,1));
add('horse','Manuscript Horse',ADS+'fort-nox.mjs',['horse','medieval','trojan'],'Painted horse. variant 0..5 changes coat/kind.',(k,{variant=0}={})=>H.fortNox.horse(k,variant,0,0,1));
