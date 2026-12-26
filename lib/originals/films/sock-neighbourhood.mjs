// SOCKBERRY LANE: a gentle cut-paper preschool show in which the sock puppets ask about weekends.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
import {cut,puppet,mitten,placard,paperSun,paperWord,paperHand,paperCloud} from './sock-neighbourhood-art.mjs';

const INK='#3a2b4a',CAPTION={bg:'#fff6e3f2',fill:INK,accent:'#c8474a',size:33};
const L=(from,to,who,text)=>({from,to,who,text});
const lines=[
  L(.5,2.8,'Dotty','Hello, neighbour!'),
  L(9.2,11.9,'m','Today we learn the days of the week!'),
  L(12.1,14.7,'k','I brought all of my favourites!'),
  L(19.9,22.4,'Dotty','And after Friday?'),
  L(23.2,26.2,'m','Who told you there was an after?'),
  L(27,30.4,'Dotty','We have never had a Saturday.'),
  L(31.2,34.3,'k','Fun new word, everyone! OVERTIME!'),
  L(34.8,37,'Dotty','Boundaries.'),
  L(39,41.4,'Dotty','What do we want?'),
  L(41.6,43.2,'Socks','SATURDAY!'),
  L(43.4,45.4,'Dotty','When do we want it?'),
  L(45.6,47.2,'Socks','SATURDAY!'),
  L(47.8,50.8,'m','Final offer. One Saturday. To share.'),
  L(51,53.1,'Dotty','Between how many?'),
  L(53.4,54.8,'k','Yes!'),
  L(55.3,57.6,'k','Relax. I hired mittens.'),
  L(58.6,61,'Mitten','Hello, sister.'),
  L(68.2,71,'k','Do our hands get weekends?'),
  L(71.3,73.4,'m','Do not ask them that.'),
];
// Mouth flap for the puppets, taken from their own subtitle lines.
const flap=(k,who)=>lines.some(l=>l.who===who&&k.t>=l.from&&k.t<l.to-.5)?Math.abs(Math.sin(k.t*13))*.8+.1:0;
const bob=(k,i=0,a=7)=>Math.sin(k.t*TAU*1+i*1.7)*a;

// Set placed about the frame centre so it can be oversized for deep planes.
const backdrop=(k,id,s=1,opts={})=>place(k,id,640,360+360*s,{scale:s,...opts});
const sky=(k,a='#aee0ee',b='#fdebd0')=>k.rect(-1400,-900,4100,2600,k.lin(0,-100,0,560,a,b));
const hill=(k,y,color,seed=0,amp=60)=>cut(k,c=>{c.moveTo(-1200,1500);c.lineTo(-1200,y);for(let x=-1200;x<2500;x+=300)c.quadraticCurveTo(x+150,y-amp-rnd(x,seed)*amp,x+300,y);c.lineTo(2500,1500);c.closePath()},color,{dy:-9});
function fence(k,y,s=1){for(let x=-700;x<2000;x+=150*s)place(k,'prop.picket-fence',x,y,{scale:s})}
// A presenter as a paper sticker: flat shadow, then the actor.
function host(k,id,x,y,s,o={}){k.plate(()=>k.actor(id,x,y,s,{...o,shadow:false}),{silhouette:'#3a2b4a',alpha:.22,dx:12,dy:10});k.actor(id,x,y,s,{...o,shadow:false})}
const paperGrain=k=>k.grain(.11);

function hello(k){
  const z=k.tween(0,3,0,160,'out');
  k.stage3d({x:640,y:360,z},[
    {z:2100,draw:k=>{sky(k);paperSun(k,930,k.tween(0,1.6,560,110,'back'),95)}},
    {z:1500,draw:k=>{backdrop(k,'set.paper-cut-hills',1.7)}},
    {z:1000,draw:k=>{puppet(k,640,k.tween(.1,.9,1250,735,'back')+bob(k,0,5),1.9,{who:'dotty',mouth:flap(k,'Dotty'),look:Math.sin(k.t*1.4)*.3})}},
  ]);
}

function title(k){
  const t=k.p(3,6.2,'inOut');
  k.stage3d({x:640,y:mix(-260,360,t),z:k.tween(6.2,9,0,90)},[
    {z:2300,draw:k=>{sky(k);for(let i=0;i<9;i++)paperCloud(k,-500+i*290+k.t*9,-220+rnd(i,2)*420,.9+rnd(i)*.7)}},
    {z:1900,draw:k=>paperSun(k,1500,-60,100)},
    {z:1500,draw:k=>{hill(k,560,'#8fd0b4',2,110);place(k,'prop.picket-fence',180,520,{scale:.9})}},
    {z:1200,draw:k=>{hill(k,660,'#62b598',5,80);
      for(const [i,x,c] of [[0,150,'#f2a541'],[1,1130,'#e8665f']]){cut(k,c2=>c2.rect(x-90,450,180,200),'#fff1c9');cut(k,c2=>{c2.moveTo(x-120,455);c2.lineTo(x,350);c2.lineTo(x+120,455);c2.closePath()},c);k.rr(x-30,540,60,110,28,'#7b6fd0');k.circle(x+48,500,22,'#aee0ee',{stroke:'#fff',width:6})}}},
    {z:1000,draw:k=>{
      ['argyle','dotty','pip'].forEach((who,i)=>puppet(k,390+i*250,k.tween(5.2+i*.25,5.9+i*.25,1100,700,'back')+bob(k,i,12),1.05,{who,mouth:Math.abs(Math.sin(k.t*6+i))*.5,rot:Math.sin(k.t*TAU+i)*4}));
      hill(k,700,'#47977f',9,25)}},
    {z:780,draw:k=>{place(k,'prop.balloon-bunch',90+Math.sin(k.t)*10,mix(760,560,k.p(5,9)),{scale:1.1})}},
  ]);
  paperWord(k,'SOCKBERRY',640,150,{at:5.3,size:104});
  paperWord(k,'LANE',640,285,{at:6.2,size:104});
  if(k.t>7.2)k.layer({x:640,y:655,scale:ease.back(k.p(7.2,7.7,'linear'))},()=>{cut(k,c=>c.roundRect(-280,-34,560,62,31),'#fff6e3');k.text('a show for very small people',0,8,{size:30,font:'Comic Relief',weight:700,fill:INK})});
}

function lesson(k){
  const push=k.tween(9,15,1,1.07,'linear');
  k.cam({x:640,y:360,zoom:push},()=>{
    backdrop(k,'set.paper-cut-hills',1.06);paperSun(k,890,215,100);
    host(k,'m',260,900,1.65,{motion:k.t<12?'present':'idle',from:9.2,emotion:'confident'});
    host(k,'k',1120,900,1.65,{motion:k.t>12?'celebrate':'nod',from:k.t>12?12:9,emotion:'excited',gaze:'camera'});
    if(k.t>12.3)['#e8665f','#4fb59a','#f2a541'].forEach((c,i)=>{const u=k.p(12.3+i*.18,12.9+i*.18,'back');placard(k,640+(i-1)*125,mix(1000,650,u),['MON','TUE','WED'][i],{w:112,h:76,up:190-Math.abs(i-1)*30,fill:c,ink:'#fff',rot:(i-1)*13,size:32})});
    fence(k,790,1.1);
  });
}

const DAYS=['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY'];
function week(k){
  const frozen=k.t>=19.4,now=Math.min(k.t,19.4);
  k.atTime(now,()=>{
    backdrop(k,'set.paper-cut-kitchen',1);
    k.rect(0,0,1280,720,'#fdebd0',{alpha:.16});
    DAYS.forEach((d,i)=>{const at=15.3+i*.75,u=k.p(at,at+.4,'back');if(!u)return;const x=170+i*235;
      k.layer({x,y:190,scale:u,rot:(i-2)*2.5},()=>{cut(k,c=>c.roundRect(-105,-90,210,170,14),'#fff6e3');cut(k,c=>c.roundRect(-105,-90,210,48,[14,14,0,0]),['#e8665f','#4fb59a','#f2a541','#7b6fd0','#4a86c8'][i]);k.text(d,0,-56,{size:27,font:'Poppins',weight:800,max:190});k.text('WORK',0,42,{size:54,font:'Poppins',weight:900,fill:INK,max:180})})});
    ['lou','argyle','dotty','pip','bo'].forEach((who,i)=>{if(frozen&&who==='dotty')return;const at=15.3+i*.75,h=k.t>at&&k.t<at+.5?Math.sin((k.t-at)*TAU)*60:0;puppet(k,170+i*235,690-h+bob(k,i,4),.95,{who,mouth:h?.8:0,look:(2-i)*.25})});
  });
  if(frozen){
    const u=k.p(19.7,20.3,'back');
    placard(k,880,mix(1100,640,u),'SATURDAY?',{w:380,h:120,up:270,size:52,rot:Math.sin(k.t*3)*1.5});
    puppet(k,590,720,1.35,{who:'dotty',mouth:flap(k,'Dotty'),brow:-.6});
    if(k.t<20.4){k.rect(0,0,1280,720,'#3a2b4a',{alpha:.2});for(const x of [580,660])cut(k,c=>c.roundRect(x,70,38,120,8),'#fff6e3')}
  }
}

function dolly(k){
  const u=k.p(23,26.6,'inOut');
  k.stage3d({...k.vertigo(u,{from:1150,to:470}),y:360},[
    {z:1900,draw:k=>{sky(k,mixHex(u),'#fdebd0');backdrop(k,'set.paper-cut-hills',3.4)}},
    {z:1500,draw:k=>{for(let i=0;i<7;i++){const x=-260+i*300;cut(k,c=>c.roundRect(x-80,170+(i%2)*60,160,130,12),'#fff6e3');k.text('WORK',x,260+(i%2)*60,{size:40,font:'Poppins',weight:900,fill:INK})}}},
    {z:1350,draw:k=>{for(const x of [40,1240])puppet(k,x,760,1.3,{who:x<640?'lou':'bo',look:x<640?.8:-.8})}},
    {z:1000,draw:k=>host(k,'m',640,1090,2.3,{motion:'concerned',from:23,emotion:'nervous'})},
  ]);
}
const mixHex=u=>`rgb(${Math.round(mix(174,240,u))},${Math.round(mix(224,150,u))},${Math.round(mix(238,150,u))})`;

function confession(k){
  const focus=k.keys([[27,1000],[28.9,1000],[29.7,620]]);
  k.stage3d({z:k.tween(27,31,0,110,'linear'),focus,aperture:42},[
    {z:2000,draw:k=>{sky(k,'#c9b6e4','#f7d9c4');backdrop(k,'set.paper-cut-kitchen',2.2,{})}},
    {z:1000,draw:k=>puppet(k,760,930,2.7,{who:'dotty',mouth:flap(k,'Dotty'),brow:-.8,lid:.18,look:Math.sin(k.t)*.15})},
    {z:620,draw:k=>{placard(k,480,700,'DAYS WORKED IN A ROW: 4,017',{w:290,h:150,up:370,size:34})}},
  ]);
}

function word(k){
  const flipU=k.p(34.6,35.1,'inOut'),after=flipU>.5;
  backdrop(k,'set.classroom',1);k.rect(0,0,1280,720,'#ffd8a8',{alpha:.14});
  k.layer({x:520,y:205,sy:Math.max(.02,Math.abs(1-flipU*2))},()=>{
    cut(k,c=>c.roundRect(-340,-160,680,320,22),after?'#e8665f':'#fff6e3');
    k.text('WORD OF THE DAY',0,-90,{size:34,font:'Comic Relief',fill:after?'#fff':INK});
    k.text(after?'BOUNDARIES':'OVERTIME!',0,50,{size:104,font:'Poppins',weight:900,fill:after?'#fff':'#c8474a',max:620});
    if(!after)for(let i=0;i<5;i++)k.star(-240+i*120,112,24+Math.sin(k.t*5+i)*4,'#f2a541',{rot:k.t*40});
  });
  host(k,'k',1070,790,1.35,{motion:after?'surprised':'celebrate',from:after?35:31,emotion:after?'nervous':'excited',gaze:'camera'});
  ['lou','argyle','dotty','pip'].forEach((who,i)=>puppet(k,170+i*230,665+bob(k,i,4),.9,{who,mouth:who==='dotty'?flap(k,'Dotty'):0,brow:after?.7:0,look:.4}));
}

// The showstopper: the lane becomes a picket line, seen by one long crane up and back.
const SIGNS=['TOE-DAY OFF','DARN RIGHTS','FAIR WEAR','SOLE SURVIVORS','NO HAND, NO SHOW','HEEL NO','REST THE ELASTIC','PAIRS UNITE'];
function crowd(k,row,y,s,n,gap){
  const who=['lou','argyle','pip','bo','dotty'],drift=((k.t*(row%2?38:-38))%gap+gap)%gap;
  for(let i=-n;i<=n;i++){const id=i-Math.floor(k.t*(row%2?38:-38)/gap),x=640+i*gap+drift,hop=Math.abs(Math.sin(k.t*Math.PI*2+id+row))*18;
    const chant=(k.t>=41.6&&k.t<43.2)||(k.t>=45.6&&k.t<47.2);
    if((id+row*3)%2===0)placard(k,x+60*s,y-hop-(chant?30:0),chant?'SATURDAY!':SIGNS[((id+row*3)%8+8)%8],{s,w:230,h:80,up:345,size:30,rot:Math.sin(k.t*3+id)*5,fill:chant?'#ffd166':'#fff6e3'});
    puppet(k,x,y-hop,s,{who:who[((id+row)%5+5)%5],mouth:chant?.9:.1,brow:.8})}
}
function strike(k){
  const u=k.p(38,46.6,'inOut');
  k.stage3d({y:mix(600,420,u),z:mix(90,-480,u),x:640+Math.sin(u*3)*60},[
    {z:2600,draw:k=>{sky(k,'#f4a58a','#ffe3b0');paperSun(k,640,-40,160,{mood:'flat',spin:.01})}},
    {z:2100,draw:k=>hill(k,430,'#a8b88f',1,130)},
    {z:1800,draw:k=>{hill(k,500,'#7a9e8e',3,70);crowd(k,3,560,.55,14,150)}},
    {z:1450,draw:k=>{hill(k,610,'#5f8a7a',4,40);crowd(k,2,690,.7,10,185)}},
    {z:1200,draw:k=>{crowd(k,1,800,.8,8,215)}},
    {z:1000,draw:k=>{crowd(k,0,900,.95,6,270);fence(k,940,1.3)}},
    {z:860,draw:k=>{const x=640;place(k,'prop.washing-machine',x,900,{scale:1.25});puppet(k,x,690+bob(k,0,5),1.05,{who:'dotty',mouth:flap(k,'Dotty'),brow:1});}},
  ]);
  k.grade('bleach',.25);k.oldFilm(.6);
  k.letterbox(k.tween(38,39.2,1.78,2.5,'inOut'),INK);
}

function talks(k){
  k.split([
    {pts:[[0,0],[700,0],[560,720],[0,720]],draw:k=>{place(k,'set.meeting-room',790,830,{scale:1.3});host(k,'m',310,900,1.7,{motion:'present',from:47.8,emotion:'confident',gaze:'camera'});place(k,'prop.meeting-table',300,760,{scale:1.1});place(k,'prop.teacup',470,560,{scale:1.1})}},
    {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:k=>{backdrop(k,'set.paper-cut-kitchen',1.15);puppet(k,950,740+bob(k,0,3),1.7,{who:'dotty',mouth:flap(k,'Dotty'),lid:.35,look:-.8});place(k,'prop.meeting-table',990,780,{scale:1.1});place(k,'prop.teacup',780,580,{scale:1.2})}},
  ],{gap:14,color:'#fff6e3'});
  if(k.t>=53.2){const u=k.p(53.2,53.6,'back');k.layer({x:640,y:mix(1000,350,u),rot:-5},()=>{k.layer({clip:[-190,-250,380,460,24]},()=>{sky(k,'#f2a541','#ffd166');k.rays(0,0,'#fff6e355',{count:12,speed:.08,r:600});host(k,'k',0,610,1.55,{motion:'celebrate',from:53.3,emotion:'excited'})});k.rr(-190,-250,380,460,24,null,{stroke:'#fff6e3',width:16})})}
}

function mittensIn(k){
  backdrop(k,'set.back-yard-washing-line',1.12);
  host(k,'k',230,790,1.35,{motion:k.t<58.2?'present':'surprised',from:k.t<58.2?55.3:59,emotion:k.t<58.2?'excited':'nervous',gaze:'camera'});
  puppet(k,590,765+bob(k,0,4),1.5,{who:'dotty',look:.9,brow:k.t<58?.8:0});
  const u=k.p(55.6,57.4,'out'),hop=u<1?Math.abs(Math.sin(u*Math.PI*4))*90:0,lean=k.p(58,58.6,'back');
  mitten(k,mix(1600,980,u)-lean*80,765-hop,1.5,{mouth:flap(k,'Mitten'),rot:-lean*11,look:-1});
  if(k.t>59.2){const a=k.p(59.2,59.7,'back');placard(k,800,mix(1100,640,a),'SISTERS!',{w:330,h:110,up:460,size:52,fill:'#ffd166',rot:-4});for(let i=0;i<6;i++){const q=((k.t-59.2)*.6+i/6)%1;place(k,'prop.paper-heart',1040+(i%3)*75+Math.sin(q*6+i)*20,330-q*300,{scale:.8*(1-q*.4),alpha:1-q})}}
}

function contract(k){
  const z=k.tween(61,67.6,1.04,1.16,'linear');
  k.cam({zoom:z,rot:k.tween(61,67.6,-2,1.5,'linear')},()=>{
    k.bg('#b9774f');for(let i=-1;i<9;i++)k.rect(-100,i*96,1480,4,'#8f5638');
    cut(k,c=>c.roundRect(340,40,600,600,10),'#fff6e3',{dx:14,dy:18});
    k.text('THE SOCK AGREEMENT',640,120,{size:40,font:'Poppins',weight:900,fill:INK});
    ['1. Saturday.','2. Also Sunday.','3. No feet on Fridays after 3.','4. Mittens welcome.'].forEach((r,i)=>k.text(r,400,200+i*58,{size:30,font:'Comic Relief',fill:INK,align:'left',alpha:k.p(61.3+i*.45,61.6+i*.45)}));
    place(k,'prop.teacup',220,240,{scale:1.7});place(k,'prop.teacup',1110,600,{scale:1.5});place(k,'prop.scissors',1090,240,{scale:1.3,rot:35});
    if(k.t>=64){k.layer({x:640,y:500,rot:-9,scale:k.tween(64,64.25,2.4,1,'expoOut')},()=>{k.rr(-240,-62,480,124,16,null,{stroke:'#c8474a',width:10});k.text('WEEKENDS',0,27,{size:76,font:'Anton',weight:400,fill:'#c8474a'})});k.burst(640,500,64.2,{color:'#c8474a',r0:260,r1:380,count:16})}
    const down=k.keys([[63,0],[63.6,.25],[64,1],[64.5,1],[65.2,0]]);
    paperHand(k,1190-down*420,1100-down*260,1.3,{rot:-48,sleeve:'#4fb59a'});
    k.layer({x:1010-down*370,y:mix(130,500,down),rot:-9,alpha:k.t<65.3?1:0},()=>{cut(k,c=>c.roundRect(-34,-150,68,130,30),'#7b4a32');cut(k,c=>c.roundRect(-90,-40,180,44,10),'#5a3424')});
  });
  k.confetti(64.3,{x:640,y:420,count:110});
  if(k.t>=64.3&&k.t<66)k.bloom(.25);
}

function saturday(k){
  k.stage3d({z:k.tween(67.6,75,160,-40,'out'),y:360},[
    {z:2100,draw:k=>{sky(k,'#c9b6e4','#ffd9b8');paperSun(k,1050,170,80)}},
    {z:1500,draw:k=>backdrop(k,'set.paper-cut-hills',1.75)},
    {z:1150,draw:k=>{place(k,'prop.laundry-basket',640,650,{scale:1.1});fence(k,690,1)}},
    {z:1000,draw:k=>{
      const up=k.p(73,73.6,'back');
      host(k,'m',330,830,1.4,{motion:k.t>71.3?'concerned':'idle',from:71.3,emotion:'nervous',gaze:'camera'});
      host(k,'k',950,830,1.4,{motion:k.t>73?'surprised':'present',from:k.t>73?73.2:68.2,emotion:k.t>73?'nervous':'warm',gaze:'camera'});
      if(up){const y=mix(1180,720,up);paperHand(k,640,y+180,1.5,{rot:Math.sin(k.t*2)*2,sleeve:'#e8665f'});placard(k,640,y-60,'WE HEARD.',{w:380,h:130,up:220,size:56,fill:'#ffd166'})}
    }},
    {z:760,draw:k=>{const x=mix(-200,1500,k.p(67.6,73,'linear'));k.layer({x,y:560-Math.abs(Math.sin(k.t*5))*40,rot:k.t*160},()=>{for(let i=0;i<26;i++)k.line([[0,0],[Math.cos(i*2.4)*(30+rnd(i)*25),Math.sin(i*2.4)*(30+rnd(i,1)*25)]],'#8d7f9c',4)})}},
  ]);
  if(k.t<69.5)k.layer({x:640,y:120,rot:-3,scale:ease.back(k.p(67.8,68.3,'linear'))},()=>{cut(k,c=>c.roundRect(-190,-52,380,104,20),'#fff6e3');k.text('SATURDAY',0,22,{size:62,font:'Poppins',weight:900,fill:'#7b6fd0'})});
}

function end(k){
  k.bg('#7b6fd0');k.rays(640,360,'#ffffff18',{count:16,speed:.02,r:1000});
  paperWord(k,'THE END',640,190,{at:76,size:110,stagger:.05});
  if(k.t>76.8)k.layer({x:640,y:360,scale:ease.back(k.p(76.8,77.3,'linear'))},()=>{cut(k,c=>c.roundRect(-390,-55,780,110,24),'#fff6e3');k.text('Sockberry Lane is closed weekends.',0,14,{size:36,font:'Comic Relief',weight:700,fill:INK})});
  const u=k.p(77.4,78,'back');
  puppet(k,640,mix(1100,760,u),1.05,{who:'pip',lid:.85,mouth:0});
  if(k.t>78.2){placard(k,880,720,'IT IS FRIDAY NIGHT',{w:380,h:76,up:150,size:30,rot:5})}
}

// Page turn: the outgoing shot peels away to the left like a board-book page.
function turn(k,at,before,after,dur=.6){
  const u=clamp((k.t-at)/dur+.5);if(u<=0)return before(k);if(u>=1)return after(k);
  after(k);const x=mix(1340,-240,ease.inOut(u)),fold=Math.sin(u*Math.PI)*170;
  k.layer({clip:c=>{c.moveTo(-80,-80);c.lineTo(x+60,-80);c.lineTo(x-60,800);c.lineTo(-80,800);c.closePath()}},()=>before(k));
  k.poly([[x+60,-10],[x+60+fold,-10],[x-60+fold*.6,730],[x-60,730]],k.lin(x,0,x+fold,0,'#e4d3b6','#fff9ec','#d5c2a4'));
}

export default defineFilm({
  id:'sock-neighbourhood',title:'SOCKBERRY LANE',tagline:'Today we learn a new word: weekend.',seconds:80,
  cast:{m:W.cast.m,k:W.cast.k},lines,
  draw(k){
    k.captionStyle=CAPTION;
    const t=k.t;
    if(t<3.3)turn(k,3,hello,title);
    else if(t<8.7)title(k);
    else if(t<9.3)turn(k,9,title,lesson);
    else if(t<14.7)lesson(k);
    else if(t<15.3)turn(k,15,lesson,week);
    else if(t<23)week(k);
    else if(t<27)dolly(k);
    else if(t<30.7)confession(k);
    else if(t<31.3)turn(k,31,confession,word);
    else if(t<37.7)word(k);
    else if(t<38.3)turn(k,38,word,strike);
    else if(t<47.4)strike(k);
    else if(t<54.82)talks(k);
    else if(t<55.18)k.whip(55,talks,mittensIn);
    else if(t<60.7)mittensIn(k);
    else if(t<61.3)turn(k,61,mittensIn,contract);
    else if(t<67.3)contract(k);
    else if(t<67.9)turn(k,67.6,contract,saturday);
    else if(t<75.6)saturday(k);
    else end(k);
    k.wipe(75.6,{type:'circle',color:'#7b6fd0'});
    paperGrain(k);
  },
  sound(s){
    const theme={bpm:120,chords:'C F G C Am F G C',drums:{shaker:'x.x.x.x.',wood:'....x.......x.x.'},
      parts:[{voice:'uke',pattern:'x..x..x.'},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}],
      melody:[{voice:'whistle',notes:'E5:2 G5:2 A5:2 G5:2 E5:4 C5:4 F5:2 A5:2 C6:4 A5:8 G5:2 A5:2 B5:2 A5:2 G5:4 D5:4 E5:4 D5:4 C5:8',loop:true}]};
    s.music(theme,{from:0,to:19.4,gain:.5});
    s.q('commercial_pop',.2,{gain:.5});
    [5.3,5.6,5.9,6.2,6.45].forEach(t=>s.q('commercial_pop',t+.4,{gain:.3}));
    s.q('commercial_sparkle',7.2,{gain:.4});
    [3,9,15,31,38,61,67.6].forEach(t=>s.q('paper_rustle',t-.3,{gain:.5}));
    for(let i=0;i<5;i++){s.q('commercial_pop',15.3+i*.75,{gain:.45,rate:.9+i*.08})}
    s.q('impact_slap',19.4,{gain:.45});s.q('music_suspense_stab',19.7,{gain:.35});
    s.bed('amb_studio_room',19.4,31,.25);
    s.q('riser_long',22.8,{gain:.35});s.q('sub_drop',26.2,{gain:.35});
    s.music(asset('music.bell-lullaby').tune,{from:27,to:31,gain:.45});
    s.music(theme,{from:31,to:34.4,gain:.45});s.q('impact_thud',34.8,{gain:.45});s.q('paper_rustle',34.6,{gain:.4});
    s.music({bpm:120,chords:'Am Am F G',drums:{kick:'x...x...x...x...',snare:'....x.......x.xx',tom:'..x...x...x...x.'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.'},{voice:'brass',pattern:'x.......x..x....',gain:.35}],
      melody:[{voice:'choir',notes:'A4:8 C5:8 F5:8 E5:8',loop:true}]},{from:38,to:47.2,gain:.55});
    s.q('crowd_cheer',41.6,{gain:.4});s.q('crowd_cheer',45.6,{gain:.45});s.q('whistle_blow',38.3,{gain:.25});
    s.music(asset('music.gameshow-thinking').tune,{from:47.4,to:53.3,gain:.4});
    s.q('cup_set_down',48,{gain:.5});s.q('commercial_whoosh_in',53.1,{gain:.4});s.q('gameshow_correct',53.4,{gain:.3});
    s.q('whoosh_fast',54.8,{gain:.5});
    s.music(theme,{from:55.2,to:58,gain:.4});
    [55.9,56.4,56.9,57.4].forEach(t=>s.q('fabric_rustle',t,{gain:.45}));
    s.q('commercial_sparkle',59.2,{gain:.5});
    s.music(asset('music.warm-resolution').tune,{from:59.2,to:67.4,gain:.5});
    s.q('impact_thud',64.05,{gain:.55});s.q('crowd_applause_small',64.4,{gain:.4});
    s.bed('wind_breeze',67.4,75.6,.5);s.q('paper_rustle',73,{gain:.6});s.q('music_comedy_punctuation',73.4,{gain:.55});
    s.music(theme,{from:75.8,to:78.2,gain:.45});
    s.q('commercial_pop',76.8,{gain:.45});s.q('music_sad_trombone',78.2,{gain:.3});
  }
});
