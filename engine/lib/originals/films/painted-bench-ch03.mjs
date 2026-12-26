// COURT OF THE PAINTED BENCH, part 3 of 5: a completely ordinary cross-examination.
import {defineFilm,clamp,mix,TAU} from '../cine.mjs';
import {CAST,INK,PAPER,GOLD,NAVY,CRIMSON,COURT_BED,courtRoomBg,judgeActor,courtBench,gavelBlock,gavel,lawnmowerExhibit,tvOverlay,gavelSlam} from './painted-bench-art.mjs';

const SKIN='#d9a07c',WOOD='#7b4520',DARKWOOD='#3c1f0d',GRASS='#8fbf6a';
const GAVELS=[111.3,119.2],CLUNKS=[52,52.55,53.1];

const SCRIPT=[
  [.6,'jm','Cross-examination. Mr. Vellum, keep it short.'],
  [4.1,'vance',"I'm always brief, Your Honor. It's in my nineteen-page bio."],
  [8.3,'vance','Mr. Halvorsen. Is it true your lawn contained an unmarked subsurface decorative boulder?'],
  [13.9,'gord',"It's a birdbath base."],
  [16.4,'vance','A rock-like mass. Lurking in the grass.'],
  [19.7,'gord',"It's three feet off the grass. It has a bird on it."],
  [23.6,'vance','Above the grass, yes. But what lies beneath it?'],
  [27.3,'gord','More lawn.'],
  [29.4,'jk','Counselor, did you just find out about the ground?'],
  [33.1,'vance','Nothing further.'],
  [35.3,'vance','The defense calls Mr. Sterling Voss.'],
  [38.7,'bailiff',"Watch your step, sir. It's above ground."],
  [42,'vance','Describe the MulchMaster 3000, in your own words.'],
  [45.8,'voss','It was already making a rhythmic clunking noise.'],
  [49.6,'jk','Do the noise.'],
  [51.8,'voss','Clunk. Clunk. Clunk.'],
  [54.2,'jm','Before the birdbath, or during?'],
  [57.2,'voss','...There was some overlap.'],
  [60.6,'vance','And how has this affected you, Mr. Voss?'],
  [63.9,'voss',"I'm a victim, Your Honors. A victim of faulty neighborhood equipment."],
  [68.7,'gord','I gave it a tune-up in April.'],
  [71.5,'jm',"Mr. Halvorsen, you'll get your turn."],
  [75.2,'vance',"Exhibit C. A property-line map, at my client's expense."],
  [79.3,'vance',"Here is Mr. Voss's yard. Here is Mr. Halvorsen's yard."],
  [83.5,'vance',"And here is the so-called birdbath. I've labeled it \"rock.\""],
  [87.7,'linda','Objection! Relevance \u2014 he mowed over a birdbath, Your Honors!'],
  [92.2,'jk','Sustained.'],
  [94.1,'vance','On what grounds?'],
  [96.3,'jk','The grounds with the birdbath on them.'],
  [99.6,'vance','I withdraw the map.'],
  [102.2,'voss','Your Honors, if I could just explain what the mower was\u2014'],
  [105.9,'jm',"I'm speaking, Mr. Voss. When I speak, you don't."],
  [109.4,'voss','I only wanted to\u2014'],
  [111.9,'jm','Closing arguments. Both sides. Brief.'],
  [114.9,'jm','If I hear "subsurface" again, it comes out of your fee.']
];
const lines=SCRIPT.map(([from,who,text])=>({from,to:+(from+.85+text.length/20).toFixed(2),who,text}));
const talking=(k,who)=>lines.some(l=>l.who===who&&k.on(l.from,l.to));
const drift=(k,a,b,from=1,to=1.06)=>mix(from,to,k.p(a,b,'linear'));
const finish=k=>{k.grade('golden',.3);k.vignette(.3);tvOverlay(k)};
// Soft-focus set crop, clamped so the edge of the set never enters frame.
const room=(k,x,y,zoom,blur=5)=>{
  const hw=670/zoom,hh=385/zoom;
  k.plate(()=>courtRoomBg(k,{x:clamp(x,hw,1280-hw),y:clamp(y,hh,720-hh),zoom,warm:0}),{blur});
};

// Place an actor by face centre instead of feet.
const face=(k,who,x,y,s,o={})=>k.actor(who,x,y+344*s,s,{motion:'idle',emotion:'deadpan',shadow:false,...o});
function judge(k,who,x,y,s){
  const speaks=talking(k,who),bob=speaks?Math.sin(k.t*7)*1.6*s:0;
  judgeActor(k,who,x,y+344*s+bob,s,{shadow:false});
  if(speaks)k.ellipse(x,y+13.5*s+bob,7.5*s,(1+3.6*Math.abs(Math.sin(k.t*10)))*s,'#8d1427');
}
function rail(k,y,label,x=640,w=1400){
  k.rect(x-w/2,y,w,400,k.lin(0,y,0,y+190,WOOD,DARKWOOD),{stroke:INK,width:5});
  k.rr(x-w/2-14,y-20,w+28,28,6,'#995a2b',{stroke:INK,width:5});
  if(label){k.rr(x-105,y+16,210,36,5,GOLD,{stroke:INK,width:3});k.text(label,x,y+42,{size:22,font:'Cardo',fill:INK,quiet:true,small:true})}
}
function mic(k,x,y,s=1){k.layer({x,y,scale:s},()=>{
  k.line([[0,0],[-6,-60],[-34,-92]],'#24262e',7);k.layer({x:-40,y:-98,rot:-45},()=>{k.rr(-11,-26,22,44,11,'#3a3e49',{stroke:INK,width:3});for(const q of [-14,-5,4])k.line([[-9,q],[9,q]],'#8b93a2',2)});
  k.ellipse(0,2,26,7,'#24262e');
})}
function birdbath(k,x,y,s=1){k.layer({x,y,scale:s},()=>{
  k.poly([[-58,0],[-44,-26],[44,-26],[58,0]],'#b9b4a6',{stroke:INK,width:4});
  k.poly([[-26,-26],[-17,-160],[17,-160],[26,-26]],'#d0cbbd',{stroke:INK,width:4});
  k.line([[-7,-150],[-11,-36]],'#a29d8f',4);k.line([[8,-150],[12,-36]],'#a29d8f',4);
  k.poly([[-96,-196],[96,-196],[58,-160],[-58,-160]],'#c5c0b2',{stroke:INK,width:4});
  k.ellipse(0,-196,96,17,'#d9d4c6',{stroke:INK,width:4});k.ellipse(0,-195,78,10,'#6fb7d4');
  const hop=Math.max(0,Math.sin(k.t*3))*5;
  k.layer({x:44,y:-203-hop},()=>{k.line([[-4,0],[-4,14]],INK,2.5);k.line([[5,0],[5,14]],INK,2.5);k.poly([[-20,-14],[-46,-26],[-38,-8]],'#8c4f2c',{stroke:INK,width:2.5});k.ellipse(0,-13,24,15,'#b5653a',{stroke:INK,width:3});k.circle(20,-28,12,'#b5653a',{stroke:INK,width:3});k.poly([[30,-31],[43,-26],[30,-23]],GOLD,{stroke:INK,width:2});k.circle(23,-31,2.4,INK)});
})}

// ---- the property-line map, drawn 1000 x 500 with its top-left corner at 0,0 ----
function map(k,u={sheet:1,yards:1,line:1,path:1,rock:1}){
  k.rr(0,0,1000,500,8,PAPER,{stroke:INK,width:5});
  k.rect(18,18,964,464,null,{stroke:NAVY,width:2.5});
  k.rect(18,18,964,58,NAVY);
  k.text('EXHIBIT C \u00b7 PROPERTY LINES',500,59,{size:34,font:'Anton',weight:400,fill:PAPER,tracking:1,quiet:u.quiet});
  const yard=(x,name,roof,p)=>k.layer({alpha:p},()=>{
    k.rect(x,94,452,370,GRASS,{stroke:NAVY,width:3});
    for(let i=1;i<9;i++)k.line([[x+i*50,96],[x+i*50,462]],'#a2cd7e',12,{alpha:.55,cap:'butt'});
    k.rect(x+26,162,150,100,roof,{stroke:INK,width:4});k.line([[x+26,162],[x+76,212],[x+126,212],[x+176,162]],INK,3);k.line([[x+26,262],[x+76,212]],INK,3);k.line([[x+176,262],[x+126,212]],INK,3);
    k.rr(x+116,104,220,42,5,PAPER,{stroke:NAVY,width:2.5});k.text(name,x+226,135,{size:26,font:'Anton',weight:400,fill:NAVY,max:204,quiet:u.quiet});
  });
  yard(36,'VOSS YARD','#a8b4c4',u.yards);yard(512,'HALVORSEN YARD','#c58c68',clamp(u.yards2??1));
  k.line([[500,94],[500,mix(94,464,u.line)]],CRIMSON,7,{dash:[18,14]});
  if(u.path>0){const p=k.trace([[150,410],[330,410],[430,330],[560,330],[726,356]],u.path,'#4d7d38',26,{alpha:.75});
    k.layer({x:p[0],y:p[1]},()=>{k.rr(-30,-19,52,38,8,'#2b8a4e',{stroke:INK,width:4});k.circle(-4,0,10,'#2c303a',{stroke:INK,width:3});k.line([[-30,-12],[-58,-12],[-58,12],[-30,12]],INK,4)})}
  if(u.rock>0)k.layer({x:800,y:350,scale:u.rock},()=>{
    k.circle(0,0,46,'#c5c0b2',{stroke:INK,width:4});k.circle(0,0,33,'#6fb7d4',{stroke:INK,width:2.5});k.circle(13,-8,7,'#b5653a',{stroke:INK,width:2});
    k.circle(0,0,62+3*Math.sin(k.t*5),null,{stroke:CRIMSON,width:5});
  });
  if(u.label>0)k.layer({x:800,y:248,scale:u.label},()=>{k.rr(-88,-30,176,54,5,PAPER,{stroke:CRIMSON,width:4});k.text('"ROCK"',0,13,{size:38,font:'Anton',weight:400,fill:CRIMSON,quiet:u.quiet})});
}
function easel(k,x,y,s){
  k.line([[x+500*s,y-30],[x+120*s,y+760*s]],'#5c381c',14);k.line([[x+500*s,y-30],[x+880*s,y+760*s]],'#5c381c',14);
  k.layer({x,y,scale:s},()=>map(k,{yards:1,line:1,path:1,rock:1,label:k.t>90?1:0,quiet:true}));
}

// ---- shots ----
// One master layout, so everyone keeps the same seat all chapter: stand left, bench centre, plaintiff right.
function wide(k,a,b,witness){
  const u=k.p(a,b,'linear');
  k.cam({zoom:mix(1,1.07,u),y:mix(360,350,u)},()=>{
    courtRoomBg(k,{warm:0});
    judge(k,'jm',540,330,.68);judge(k,'jk',740,330,.68);courtBench(k,390,420,500,142);
    if(witness)face(k,witness,175,330,.72);
    rail(k,455,'WITNESS',175,250);mic(k,236,436,.55);
    k.actor('bailiff',945,625,.78,{motion:'arms-folded',emotion:'deadpan'});
    if(k.t>35)k.actor('gord',1190,692,.88,{motion:'idle',emotion:'deadpan'});
    k.actor('linda',1070,698,.88,{motion:'idle',emotion:'deadpan'});
    if(k.t<40)k.actor('voss',mix(1000,540,k.p(36.6,40,'linear')),mix(706,780,k.p(36.4,37.2,'inOut')),.88,{motion:k.t>36.6?'walk':'idle',emotion:'confident',flip:true});
    k.actor('vance',345,712,.92,{motion:'idle',emotion:'confident',from:a});
    rail(k,640,null,1130,310);
  });
  finish(k);
}
// Witness at the stand; the room behind stays soft.
function witness(who,{s=1.9,x=640,y=300,emotion='deadpan',motion='idle',z=[1,1.06],card}={}){return (k,a,b)=>{
  k.cam({zoom:drift(k,a,b,...z),y:340},()=>{room(k,280,300,2.4);face(k,who,x,y,s,{emotion,motion,from:a});rail(k,560,'WITNESS');mic(k,x+235,545,1.25)});
  finish(k);if(card)k.nameCard(card[0],card[1],a+.3,b-.05,{y:470,x:60});
}}
function counsel(who,{s=1.8,x=640,y=290,emotion='confident',motion='idle',z=[1,1.06],bx=1000,flip=false,card,extra}={}){return (k,a,b)=>{
  k.cam({zoom:drift(k,a,b,...z),y:340},()=>{room(k,bx,300,2.4);extra?.(k);face(k,who,x,y,s,{emotion,motion,flip,from:a})});
  finish(k);if(card)k.nameCard(card[0],card[1],a+.3,b-.1,{y:470,x:60});
}}
function bench(k,a,b){
  k.cam({zoom:drift(k,a,b,1,1.05),y:340},()=>{room(k,640,250,1.35,3);judge(k,'jm',430,285,1.6);judge(k,'jk',850,285,1.6);
    courtBench(k,130,485,1020,300);gavelBlock(k,640,456,.6);gavel(k,640,450,.6,1)});
  finish(k);
}
const judgeClose=(who,s=2.5,z=[1,1.07])=>(k,a,b)=>{
  k.cam({zoom:drift(k,a,b,...z),y:340},()=>{room(k,who==='jm'?560:720,240,1.9);judge(k,who,640,300,s);courtBench(k,-120,565,1520,300,null)});finish(k);
};
// Diagonal split-screen: whoever is talking gets the wider half.
const versus=(left,right,o={})=>(k,a,b)=>{
  const lean=mix(talking(k,right)?-50:50,talking(k,right)?-70:70,k.p(a,b)),m=640+lean,z=drift(k,a,b,1,1.05);
  const half=(who,cx,bx,opt)=>k.cam({zoom:z,y:340},()=>{
    room(k,bx,300,2.4);
    if(who[0]==='j'){judge(k,who,cx,290,2);courtBench(k,-100,570,1500,260,null)}
    else{face(k,who,cx,290,1.8,{from:a,...opt});if(opt?.stand)rail(k,560)}
  });
  k.split([{pts:[[-10,-10],[m+50,-10],[m-50,730],[-10,730]],draw:()=>half(left,325,left==='voss'?280:1000,o.left)},{pts:[[m+50,-10],[1290,-10],[1290,730],[m-50,730]],draw:()=>half(right,965,right[0]==='j'?640:right==='vance'?1000:280,o.right)}],{gap:9,color:GOLD});
  finish(k);
};
function birdbathPhoto(k,a,b){
  k.bg('#2a1a12');k.rect(0,0,1280,720,k.rad(640,300,760,'#74502f','#24150d'));
  k.cam({zoom:drift(k,a,b,1,1.07),y:340,rot:-1.5},()=>{
    k.layer({shadow:[0,10,18,'#0008']},()=>k.rect(250,56,780,500,'#f7f3e8'));
    k.layer({clip:[274,80,732,410]},()=>{
      k.rect(274,80,732,410,k.lin(0,80,0,360,'#9ed0e8','#e4f1ec'));
      for(let i=0;i<13;i++)k.rr(268+i*60,280,50,130,6,'#f5efe0',{stroke:'#b8ab92',width:3});
      k.rect(274,390,732,110,'#6fa34d');for(let i=0;i<48;i++){const x=280+i*15.5;k.line([[x,404+i%4*22],[x+4,392+i%4*22]],'#4f8236',3)}
      birdbath(k,600,450,1.42);
      const u=k.p(a+.5,a+1.2,'expoOut');k.line([[790,450],[790,mix(450,172,u)]],CRIMSON,7);
      for(const y of [450,mix(450,172,u)])k.line([[768,y],[812,y]],CRIMSON,7);
      k.layer({x:884,y:318,scale:k.p(a+1,a+1.35,'back')},()=>{k.rr(-68,-42,136,72,8,PAPER,{stroke:CRIMSON,width:5});k.text('3 FEET',0,12,{size:42,font:'Anton',weight:400,fill:CRIMSON})});
    });
    k.text('EXHIBIT B: BEFORE',640,534,{size:30,font:'Cardo',fill:INK});
  });
  k.vignette(.4);
}
function bailiffShot(k,a,b){
  k.cam({zoom:1.02,y:340},()=>{room(k,280,300,2.4);face(k,'bailiff',760,280,1.75,{motion:'idle'});
    const u=k.p(a,b-.4,'linear');face(k,'voss',mix(1450,250,u),440+Math.abs(Math.sin(u*TAU*2.5))*-9,1.95,{motion:'idle',emotion:'confident',flip:true})});
  finish(k);
}
function plaintiffs(k,a,b){
  k.cam({zoom:drift(k,a,b,1,1.05),y:340},()=>{room(k,1000,300,2.4);face(k,'linda',400,275,1.65,{emotion:k.t<60.5?'impatient':'deadpan',motion:'idle'});face(k,'gord',800,275,1.65,{motion:talking(k,'gord')?'shrug':'idle',from:a});
    rail(k,530);lawnmowerExhibit(k,1120,566,.95)});
  finish(k);
}
function mapInsert(k,a){
  k.bg(k.lin(0,0,0,720,'#59361f','#24150d'));
  const z=k.p(83.5,84.5,'inOut');
  k.cam({zoom:mix(1,1.2,z),x:mix(640,730,z),y:mix(360,345,z)},()=>{
    k.rect(146,58,1000,500,'#00000055');
    k.layer({x:140,y:46},()=>map(k,{yards:k.p(79.4,79.9),yards2:k.p(81.3,81.8),line:k.p(82.1,82.8,'inOut'),path:k.p(82.9,84.6,'inOut'),rock:k.p(83.6,84,'back'),label:k.p(85.1,85.4,'back')}));
    // Vance's pointer
    const [x,y]=k.keys([[79.3,[330,600]],[80,[400,390]],[81.2,[400,390]],[81.9,[790,330]],[83.4,[790,330]],[84.2,[905,445]]]);
    k.line([[x+14,y+18],[x+190,y+330]],INK,13);k.line([[x+14,y+18],[x+190,y+330]],'#c9a46a',7);k.circle(x+12,y+14,7,CRIMSON,{stroke:INK,width:2});
  });
  k.vignette(.35);
}
const mapShot=(motion,emotion)=>(k,a,b)=>{
  k.cam({zoom:drift(k,a,b,1,1.05),y:340},()=>{room(k,1000,300,2.4);easel(k,520,115,.66);face(k,'vance',310,285,1.75,{motion,emotion,from:a})});finish(k);
};
function ruling(k,a,b){
  const hit=GAVELS.find(g=>k.t>=g-.35&&k.t<g+.5),swing=hit?(k.t<hit-.08?1-k.p(hit-.35,hit-.08):k.p(hit-.08,hit,'in')):1;
  const jolt=GAVELS.some(g=>k.on(g,g+.25))?7:0;
  k.cam({zoom:drift(k,a,b,1,1.08),y:340,shake:jolt},()=>{
    room(k,600,240,1.7);judge(k,'jm',560,290,2.1);courtBench(k,-120,520,1520,320,null);
    gavelBlock(k,775,492,.8);
    const arm=[[650,455],[765,556],[886,500]];k.line(arm,'#09090d',64);k.line(arm,'#1f212c',56);k.line([[890,498],[901,492]],PAPER,42,{cap:'butt'});
    gavel(k,775,484,.85,swing);k.circle(908,480,23,SKIN,{stroke:INK,width:4});for(const q of [-12,-2,8])k.line([[907+q,464],[905+q,479]],INK,2.5);
    for(const g of GAVELS)k.burst(775,480,g,{color:PAPER,r0:70,r1:150,count:10});
  });
  finish(k);
}

const SHOTS=[
  [0,(k,a,b)=>{wide(k,a,b,'gord');k.nameCard('PART 3','Cross-Examination',.3,3.8,{x:40,y:130})}],
  [3.9,counsel('vance',{motion:'present',card:['VANCE VELLUM','For the defense']})],
  [8.1,versus('vance','gord',{left:{motion:'point-left',emotion:'confident',flip:true},right:{stand:true}})],
  [13.6,witness('gord',{card:['GORD HALVORSEN','Owned a birdbath']})],
  [16.3,counsel('vance',{s:3,y:310,emotion:'suspicious',z:[1,1.1]})],
  [19.5,birdbathPhoto],
  [23.4,versus('vance','gord',{left:{motion:'think',emotion:'suspicious'},right:{stand:true}})],
  [27.1,witness('gord',{s:3.1,y:320})],
  [29.2,bench],
  [32.9,counsel('vance',{s:2.1,emotion:'triumphant'})],
  [35,(k,a,b)=>wide(k,a,b,null)],
  [38.5,bailiffShot],
  [41.8,versus('vance','voss',{left:{motion:'present',emotion:'confident'},right:{stand:true,emotion:'confident'}})],
  [45.6,witness('voss',{emotion:'nervous',card:['STERLING VOSS','Heard a clunk']})],
  [49.4,judgeClose('jk')],
  [51.4,(k,a,b)=>{const hit=CLUNKS.some(c=>k.on(c,c+.18));witness('voss',{s:2.7,y:310+(hit?12:0),emotion:'deadpan'})(k,a,b)}],
  [54,judgeClose('jm')],
  [57,witness('voss',{s:2.2,emotion:'nervous',z:[1,1.12]})],
  [59.4,plaintiffs],
  [60.5,counsel('vance',{motion:'present',s:1.7,flip:true})],
  [63.7,witness('voss',{s:1.7,motion:'concerned',emotion:'exhausted',z:[1,1.16]})],
  [68.5,plaintiffs],
  [71.3,bench],
  [75,mapShot('present','triumphant')],
  [79.1,mapInsert],
  [87.5,counsel('linda',{s:1.85,motion:'argue',emotion:'impatient',card:['LINDA PARK','For the birdbath']})],
  [92,judgeClose('jk',2.7)],
  [93.9,mapShot('shrug','nervous')],
  [96.1,bench],
  [99.4,versus('linda','vance',{left:{emotion:'triumphant',motion:'arms-folded'},right:{emotion:'exhausted'}})],
  [102,witness('voss',{motion:'argue',emotion:'nervous'})],
  [105.7,judgeClose('jm',2.8,[1,1.12])],
  [109.2,versus('voss','jm',{left:{stand:true,emotion:'nervous'}})],
  [111,ruling],
  [114.7,(k,a,b)=>k.t<117?wide(k,a,b,'voss'):ruling(k,117,120)]
];

export default defineFilm({
  id:'painted-bench-ch03',title:'COURT OF THE PAINTED BENCH \u2014 PART 3: CROSS-EXAMINATION',tagline:'Subsurface boulders. Property lines. Zero patience.',seconds:120,
  cast:CAST,lines,
  draw(k){
    k.captionStyle={y:660,size:31,accent:GOLD};
    let i=0;while(i<SHOTS.length-1&&k.t>=SHOTS[i+1][0])i++;
    SHOTS[i][1](k,SHOTS[i][0],SHOTS[i+1]?.[0]??120);
    k.fade(119.55,119.95,{out:true});
  },
  sound(s){
    s.bed('amb_banquet_hall',0,120,.16);s.bed('amb_office',0,120,.3);
    for(const [from,to,gain] of [[0,51.3,.3],[54,74.8,.3],[75,105.6,.34],[111.4,120,.36]])s.music(COURT_BED,{from,to,gain});
    s.q('paper_rustle',4,{gain:.4});s.q('camera_click',19.5,{gain:.45});s.q('commercial_pop',20.5,{gain:.25});
    s.q('crowd_laugh',32,{gain:.16});s.q('chair_scrape',35.2,{gain:.35,pan:-.4});
    for(let t=36.7;t<41.6;t+=.48)s.q('footstep_wood',t,{gain:.32,pan:mix(.5,-.5,(t-36.7)/4.9)});
    s.q('chair_scrape',41.3,{gain:.3,pan:-.4});
    for(const c of CLUNKS)s.q('impact_thud',c,{gain:.32,rate:1.5});
    s.q('crowd_groan',58.9,{gain:.4});s.q('crowd_groan',67.8,{gain:.28});
    s.q('paper_rustle',74.9,{gain:.5});s.q('chair_scrape',75.6,{gain:.25,pan:.3});s.q('paper_rustle',79.1,{gain:.35});
    s.q('door_knock',83.9,{gain:.18});s.q('book_drop',85.15,{gain:.28,rate:1.3});
    s.q('chair_scrape',87.4,{gain:.45,pan:.4});s.q('crowd_laugh',98.9,{gain:.18});s.q('paper_rustle',100.2,{gain:.5});
    s.q('chair_scrape',102,{gain:.25,pan:-.4});s.q('crowd_oooh',109,{gain:.2});
    gavelSlam(s,GAVELS[0],{gain:.6});s.q('paper_rustle',113.9,{gain:.35});gavelSlam(s,GAVELS[1],{gain:.6});
  }
});
