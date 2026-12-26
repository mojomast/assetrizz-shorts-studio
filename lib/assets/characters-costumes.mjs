// Wearables. Head/body pieces are drawn in actor space: place at the actor's own x,y,scale and
// they sit on an average rig. opts.dy nudges for taller/shorter heads; opts.loose draws the piece
// by itself, sitting on the origin.
import * as S2 from '../substandard-art2.mjs';
import * as S3 from '../substandard-art3.mjs';
import * as CO from '../shows/carry-on/world.mjs';
import * as CO1 from '../shows/carry-on/ep1-art.mjs';
import * as CO4 from '../shows/carry-on/ep4-art.mjs';
import * as DW from '../shows/dead-weight/world.mjs';
import * as DW4 from '../shows/dead-weight/ep4-art.mjs';
import * as HL3 from '../shows/human-in-the-loop/ep3-art.mjs';
import * as NA2 from '../shows/nobody-asked/ep2-art.mjs';
import * as HONK from '../originals/films/big-honk-art.mjs';
import * as SOCK from '../originals/films/the-left-sock-art.mjs';
import * as TERMS from '../originals/films/i-agree-art.mjs';
import * as BAGS from '../originals/films/wild-baggage-art.mjs';
import * as H from './characters-harvest.mjs';
import {BOXES} from './characters-boxes.mjs';

const ADS='lib/commercials/ads/',FILMS='lib/originals/films/';
const memo=new Map();
const art=(k,key,make,x,y,scale=1)=>{let d=memo.get(key);if(!d){d=make();memo.set(key,d)}k.art(d,x,y,{scale})};
export const costumes=[];
// at = where the piece's source origin goes on a wearer whose feet are at 0,0; lift raises it when loose.
function wear(slug,name,source,tags,description,at,paint){
  costumes.push({slug,paint,id:'creature.'+slug,kind:'creature',name,source,tags:['costume','wearable',...tags],
    description:description+' Wearable: place at the actor x,y,scale (opts dy nudges; loose:true draws it alone).',size:[200,430],
    draw(k,{loose=false,dy=0,...o}={}){const [x0,,x1,y1]=BOXES['loose:'+slug]??[0,0,0,0];
      k.layer({x:loose?-(x0+x1):at[0],y:(loose?-2*y1:at[1])+dy,scale:loose?2:1},()=>paint(k,o))}});
}
wear('fedora','Detective Fedora',FILMS+'goose-noir.mjs',['hat','noir'],'Trench-coat era hat. tilt degrees.',[0,-375],(k,{tilt=-6})=>H.gooseNoir.hat(k,0,375,1,tilt));
wear('top-hat','Top Hat',FILMS+'i-agree-art.mjs',['hat','formal','showbiz'],'Showbiz top hat with red band.',[0,-386],k=>TERMS.topHat(k,0,0,.62));
wear('army-helmet','Army Helmet',FILMS+'big-honk-art.mjs',['hat','army','helmet'],'War-room helmet with a star.',[0,-388],k=>HONK.helmet(k,0,0,1));
wear('space-helmet','Glass Space Helmet',FILMS+'the-left-sock-art.mjs',['helmet','space','bubble'],'Fishbowl helmet with glints.',[0,-362],k=>SOCK.helmet(k,0,0,54));
wear('dive-helmet','Station Helmet','lib/shows/dead-weight/world.mjs',['helmet','space'],'Dead Weight bubble helmet.',[0,-362],k=>art(k,'dwh',()=>DW.helmet(),0,0,1.3));
wear('party-hat','Party Hat','lib/shows/dead-weight/ep4-art.mjs',['hat','party'],'Purple cone with a bobble.',[0,-400],k=>art(k,'party',()=>DW4.partyHat(),0,0,1.2));
wear('hard-hat','Hard Hat','lib/shows/nobody-asked/ep2-art.mjs',['hat','work'],'Yellow hard hat. logo (default true).',[0,-382],(k,{logo=true})=>art(k,'hard'+logo,()=>NA2.hat(logo),0,0,.82));
wear('gnome-hats','Stack of Gnomes','lib/shows/carry-on/ep1-art.mjs',['hat','gnome'],'Four tiny gnomes to balance on a head.',[0,-372],k=>art(k,'ghats',()=>CO1.hats(),0,0,1));
wear('pointed-hat','Gnome Hat',FILMS+'high-noon-rinse-art.mjs',['hat','gnome','red'],'Red pointed gnome hat.',[0,-376],k=>{k.ctx.beginPath();k.ctx.moveTo(0,-112);k.ctx.bezierCurveTo(10,-90,32,-50,42,0);k.ctx.lineTo(-42,0);k.ctx.bezierCurveTo(-30,-55,-12,-90,0,-112);k.ink('#c23b33',{stroke:'#1b2229',width:3});k.ellipse(0,0,50,9,'#8e2b26',{stroke:'#1b2229',width:3});k.rect(-33,-27,66,8,'#e8b63f')});
wear('lobster-hood','Lobster Hood','lib/shows/human-in-the-loop/ep3-art.mjs',['hat','lobster','hood','costume'],'The lobster costume hood with eye stalks. asleep:true.',[0,-372],(k,{asleep=false})=>art(k,'hood'+asleep,()=>asleep?HL3.hood(true):HL3.hood(),0,0,1));
wear('lobster-suit','Lobster Costume Body','lib/shows/human-in-the-loop/ep3-art.mjs',['lobster','costume','shell'],'Shell and legs for the torso. claws (default true).',[0,-235],(k,{claws=true})=>{art(k,'shell',()=>HL3.shell(),0,0,1.1);if(claws)for(const s of [-1,1])k.layer({x:s*88,y:40,sx:s,rot:s*(12+Math.sin(k.t*3)*8)},()=>art(k,'claw',()=>HL3.claw(),0,0,.8))});
wear('red-cape','Red Cape','lib/shows/human-in-the-loop/ep3-art.mjs',['cape','hero'],'Scalloped red cape from the shoulders (draw before the actor).',[0,-290],k=>art(k,'cape',()=>HL3.cape(),0,0,1));
wear('listening-mask','LISTENING Mask','lib/shows/human-in-the-loop/ep3-art.mjs',['mask','face'],'A mint sleep mask reading LISTENING.',[0,-362],k=>art(k,'mask',()=>HL3.mask(),0,0,1));
wear('sleep-mask','Sleep Mask',ADS+'cloud-ten.mjs',['mask','sleep'],'Lavender sleep mask with closed lashes.',[0,0],k=>{k.line([[-27,-361],[27,-361]],'#6c63b8',3);k.rr(-23,-370,46,18,8,'#7a72bd',{stroke:'#4b4386',width:1.2});for(const q of [-11,11])k.arc(q,-364,6,115,245,{stroke:'#ffe8a0',width:1.8})});
wear('shades','Black Bar Shades','lib/shows/carry-on/ep4-art.mjs',['eyes','glasses','disguise'],'A googly-eyed visor, stick it on anything.',[0,-364],k=>art(k,'eyes',()=>CO4.eyes(),0,0,.8));
wear('corporate-tie','Striped Tie',ADS+'stand-in.mjs',['tie','office','robot'],'Swinging tie. color.',[0,0],(k,{color='#ff6b57'})=>H.standIn.tie(k,1,color));
wear('bow-tie','Bow Tie',ADS+'wingbot.mjs',['bowtie','formal','wedding'],'Raspberry bow tie.',[0,0],k=>H.wing.bowTie(k,0,0,1));
wear('wedding-veil','Wedding Veil',ADS+'wingbot.mjs',['veil','wedding'],'Long veil, draw before the actor.',[0,0],k=>H.wing.veilBack(k,0,0,1));
wear('flower-crown','Flower Crown',ADS+'wingbot.mjs',['flowers','crown','wedding'],'A row of blooms for the hair.',[0,0],k=>H.wing.flowers(k,0,0,1));
wear('whistle','Lifeguard Whistle','lib/substandard-art2.mjs',['whistle','neck','pool'],'Whistle on a red cord.',[0,-240],k=>art(k,'whistle',()=>S2.whistle(),0,0,1));
wear('apron','Boiled Ham Apron','lib/substandard-art2.mjs',['apron','chef'],'Galley apron with slogan.',[0,-200],k=>art(k,'apron',()=>S2.apron(),0,0,1.1));
wear('swim-ring','Duck Swim Ring','lib/substandard-art2.mjs',['swim','ring','pool'],'Inflatable ring for the waist.',[0,-190],k=>art(k,'ring',()=>S2.swimRing(),0,0,1));
wear('pool-towel','Shoulder Towel','lib/substandard-art2.mjs',['towel','pool'],'A towel round the neck.',[0,-292],k=>art(k,'towel',()=>S2.towel(),0,0,1.1));
wear('headset','Call Centre Headset','lib/substandard-art3.mjs',['headset','office'],'Headset with boom mic.',[0,-362],k=>art(k,'headset',()=>S3.headset(),0,0,1.05));
wear('neck-scarf','Very Long Scarf','lib/shows/carry-on/ep3-art.mjs',['scarf','knitting'],'Knitted stripes. length in px.',[0,-290],(k,{length=150})=>{const c=['#ffb03a','#2f7fc0','#c23b33'];k.rr(-40,-6,80,24,11,c[0],{stroke:'#1b2229',width:3});for(let i=0;i*18<length;i++)k.rect(10,14+i*18,34,18,c[i%3],{stroke:'#1b2229',width:2})});
wear('bag-disguise','Suitcase Disguise',FILMS+'wild-baggage.mjs',['disguise','suitcase','costume'],'Matthew as BAG: a suitcase worn on the torso. label.',[0,0],(k,{label='BAG'})=>{art(k,'dis',()=>CO.suitcase('#7a5a2a'),0,-92,1.42);k.rr(-52,-205,104,46,4,'#fffaf0',{stroke:'#1b2229',width:3});k.text(label,0,-171,{size:34,fill:'#a3241d',quiet:true,max:96});k.line([[-62,-150],[-30,-132],[-52,-118]],'#4fa35c',5);k.ellipse(-48,-140,20,7,'#4fa35c')});
wear('film-lens','Wildlife Camera Lens',FILMS+'wild-baggage-art.mjs',['camera','lens','crew'],'A very long lens held at chest height. flip.',[-12,-188],(k,{flip=false})=>BAGS.lens(k,0,0,.62,{flip}));
