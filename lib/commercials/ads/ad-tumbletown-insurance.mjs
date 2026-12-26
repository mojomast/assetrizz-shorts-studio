import {defineAd,rig} from '../kit.mjs';
// An accident-report pamphlet come to life: mustard paper, heavy ink, one rubber stamp.
const PAPER='#f4b928',INK='#1d1a2b',RED='#e8412c',CREAM='#fff4d6',BLUE='#2f6f8f',F='Archivo Black',B='Bitter';
const CUT={drive:4,sofa:8,cheese:12,balloon:15.5,boring:19,logo:22,sign:25.4};
const head=(o={})=>({font:F,weight:400,fill:INK,align:'left',...o});

function paper(k,n,fill=PAPER){
  k.bg(fill);
  for(let x=0;x<1300;x+=40)k.rect(x,0,1.5,720,'#1d1a2b14');for(let y=0;y<740;y+=40)k.rect(0,y,1280,1.5,'#1d1a2b14');
  k.rect(-80,612,1440,200,INK);for(let x=-80;x<1360;x+=70)k.poly([[x,612],[x+34,612],[x+8,638],[x-26,638]],fill);
  if(n){k.rr(1046,20,210,42,6,INK);k.text(n,1151,48,{size:21,font:F,weight:400,fill:CREAM})}
}
function headline(k,rows,at,{size=64,x=60,y=118,end,fill=INK}={}){
  rows.forEach((r,i)=>k.kinetic(r,x,y+i*size*1.1,{...head({size,fill}),start:at+i*.22,stagger:.07,dur:.3,style:'pop',maxWidth:1200,end}));
}
function stamp(k,at,x,y,label,{color=RED,size=86,rot=-9}={}){
  if(k.t<at)return;const u=k.p(at,at+.16,'in'),w=k.measure(label,{size,font:F,weight:400})+64;
  k.layer({x,y,rot,scale:k.mix(2.4,1,u),alpha:u},()=>{
    k.rr(-w/2,-size*.78,w,size*1.5,14,CREAM,{stroke:color,width:10});k.rr(-w/2+13,-size*.78+13,w-26,size*1.5-26,8,null,{stroke:color,width:3});
    k.text(label,0,size*.33,{size,font:F,weight:400,fill:color});
    for(let i=0;i<50;i++)k.circle(-w/2+k.rnd(i)*w,-size*.7+k.rnd(i,1)*size*1.35,1+k.rnd(i,2)*2.6,CREAM);
  });
  k.burst(x,y,at+.14,{color:INK,r0:w*.52,r1:w*.72,count:16,width:8});
}
function banana(k,x,y,s,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{const c=k.ctx;
    c.beginPath();c.moveTo(-190,-150);c.quadraticCurveTo(0,40,196,-128);c.quadraticCurveTo(160,70,-20,52);c.quadraticCurveTo(-170,30,-214,-132);c.closePath();k.ink('#ffe14d',{stroke:INK,width:8});
    k.rr(-226,-168,40,34,7,'#6b4a1e',{stroke:INK,width:6});k.circle(192,-118,13,INK);
    c.beginPath();c.moveTo(-180,-90);c.quadraticCurveTo(-20,52,160,-60);k.ink(null,{stroke:'#c99a12',width:6});
    [-105,100].forEach(q=>{k.circle(q,48,42,INK);k.circle(q,48,18,CREAM);k.line([[q-18*Math.cos(x/30),48-18*Math.sin(x/30)],[q+18*Math.cos(x/30),48+18*Math.sin(x/30)]],INK,5)});
    k.circle(78,-28,24,CREAM,{stroke:INK,width:6});k.circle(87,-28,9,INK);
  });
}
function peel(k,x,y){
  k.layer({x,y},()=>{const c=k.ctx;
    for(const [ex,ey,w] of [[-92,-4,26],[96,-6,26],[20,2,34]]){c.beginPath();c.moveTo(-18,-34);c.quadraticCurveTo(ex*.55,-44+w*.2,ex,ey);c.quadraticCurveTo(ex*.35,-ey*.2,14,-22);c.closePath();k.ink('#ffe14d',{stroke:INK,width:5})}
    k.ellipse(0,-34,22,17,'#fff1a8',{stroke:INK,width:5});k.rr(-7,-64,14,18,4,'#6b4a1e',{stroke:INK,width:4});
  });
}
function lines(k,x,y,n=4,len=130){for(let i=0;i<n;i++){const o=(k.t*400+i*53)%60;k.line([[x-o,y+i*34],[x-o-len+i%2*40,y+i*34]],INK,7)}}

function normal(k){                                                   // 0 - 4: the ordinary banana
  const t=k.t,slip=1.15;paper(k,'CLAIM 0001');
  const u=k.p(slip,slip+.45,'in'),x=t<slip?k.tween(0,slip,230,560,'linear'):k.mix(560,700,u),rot=-92*u,lift=Math.sin(Math.PI*u)*190;
  peel(k,k.mix(580,330,k.p(slip,slip+.6)),612);
  k.actor('v',x,612-lift-u*40,1,{motion:t<slip?'walk':'flail',rot});
  k.burst(690,580,slip+.45,{color:INK,r0:90,r1:220,width:9});
  headline(k,['Slipped on a banana?'],.1,{size:72});
  stamp(k,2.05,968,330,'NOT COVERED',{size:64});
  if(t>2.6)k.kinetic('Way too normal.',968,480,{...head({size:46,align:'center'}),start:2.6,stagger:.08,style:'rise'});
}
function driving(k){                                                  // 4 - 8
  const t=k.t,a=CUT.drive,hit=a+1.5;paper(k,'CLAIM 0002');
  const bx=k.keys([[a,-300],[hit,540,'in'],[a+4,1500,'linear']]),u=k.p(hit,hit+1.3,'linear');
  if(t<hit)k.actor('v',820,612,1,{motion:'surprised',from:a+.7});
  else k.actor('v',k.mix(820,1080,u),612-Math.sin(u*Math.PI*.82)*190,1,{motion:'float-flail',rot:u*360,shadow:false});
  lines(k,bx-220,430);banana(k,bx,522,1.05,{rot:Math.sin(t*22)*1.5});
  k.burst(800,470,hit,{color:RED,r0:60,r1:240,width:12,count:18});
  headline(k,['Slipped on a banana','that was driving?'],a+.1,{size:64});
  stamp(k,a+2.5,990,300,'COVERED',{color:'#17784a'});
}
function sofa(k){                                                     // 8 - 12
  const t=k.t,a=CUT.sofa,snap=a+1.5;paper(k,'CLAIM 0003','#f08a4b');
  const fold=k.p(snap,snap+.22,'in'),chew=t>snap+.25?Math.abs(Math.sin((t-snap)*9))*16*(1-k.p(a+3,a+3.5)):0;
  k.layer({x:640,y:612},()=>{
    k.rr(-300,-250,600,190,40,'#245c78',{stroke:INK,width:8});
    [-270,230].forEach(q=>k.rr(q,-60,40,62,6,'#6b4a1e',{stroke:INK,width:6}));
  });
  k.layer({clip:[0,0,1280,k.mix(720,500,fold)]},()=>k.actor('s',640,k.mix(590,690,k.p(snap,snap+.2,'in')),1,{motion:t<snap?'idle':'flail',shadow:false}));
  k.layer({x:640,y:612},()=>{
    k.rr(-310,-112-chew*.3,620,84,26,BLUE,{stroke:INK,width:8});k.line([[0,-106],[0,-36]],INK,6);
    [-340,265].forEach(q=>k.rr(q,-200,76,190,34,BLUE,{stroke:INK,width:8}));
    // the mattress swings up like a jaw
    if(fold>0){k.layer({y:-112,sy:fold},()=>{k.rr(-262,-176-chew,524,176,[60,60,8,8],CREAM,{stroke:INK,width:8});for(let i=-3;i<=3;i++){k.line([[i*70,-168-chew],[i*70,-10]],BLUE,8)}
      for(let i=0;i<9;i++)k.poly([[-240+i*55,-4],[-213+i*55,30],[-186+i*55,-4]],'#ffffff',{stroke:INK,width:4})})}
  });
  if(fold>.9){[-70,70].forEach(q=>{k.circle(640+q,366-chew,30,CREAM,{stroke:INK,width:7});k.circle(640+q+6,370-chew,12,INK)});
    k.layer({x:965,y:550,rot:Math.sin(t*5)*8},()=>{k.ellipse(0,0,42,22,'#6b4a1e',{stroke:INK,width:5});k.ellipse(-6,-6,20,8,'#8d6a3a')})}
  k.ring(640,450,snap+.2,{color:INK,r:420,width:16});
  headline(k,['Eaten by your own','sofa bed?'],a+.1,{size:64});
  stamp(k,a+2.3,1010,270,'COVERED',{color:'#17784a'});
}
function wheel(k,x,y,r){
  k.layer({x,y},()=>{
    k.layer({rot:x*.55},()=>{k.circle(0,0,r,'#ffd45c',{stroke:INK,width:9});k.circle(0,0,r*.82,'#ffe58c',{stroke:'#c99a12',width:5});
      [[-.45,-.3,.17],[.35,.4,.13],[.1,-.55,.09],[-.3,.45,.1]].forEach(([a,b,c])=>k.circle(a*r,b*r,c*r,'#d9a425'))});
    // hat and briefcase stay level: this cheese has a meeting
    k.rr(-60,-r-70,120,70,10,INK);k.rr(-92,-r-10,184,18,9,INK);k.rect(-60,-r-30,120,14,RED);
    k.line([[r*.7,10],[r+34,52]],INK,9);k.rr(r+2,50,88,62,8,'#7a4a24',{stroke:INK,width:6});k.rr(r+28,36,34,18,6,null,{stroke:INK,width:6});
    [-28,28].forEach(q=>{k.circle(q,-14,19,'#fff',{stroke:INK,width:5});k.circle(q+7,-14,8,INK)});k.line([[-18,30],[22,30]],INK,7);
  });
}
function cheese(k){                                                   // 12 - 15.5
  const t=k.t,a=CUT.cheese,hit=a+1.45;paper(k,'CLAIM 0004');
  const x=k.keys([[a,-260],[hit,540,'linear'],[a+3.5,1420,'linear']]),u=k.p(hit,hit+.3,'in');
  k.layer({x:820,y:612,sy:k.mix(1,.16,u),sx:k.mix(1,1.5,u)},()=>k.actor('w',0,0,1,{motion:t<hit-.5?'idle':'surprised',from:hit-.5}));
  lines(k,x-175,400,5);wheel(k,x,612-150,150);
  k.burst(820,590,hit+.15,{color:INK,r0:90,r1:230,width:10});
  headline(k,['Run over by a cheese','running late for work?'],a+.1,{size:62});
  stamp(k,a+2.3,330,400,'COVERED',{color:'#17784a'});
}
function balloon(k){                                                  // 15.5 - 19
  const t=k.t,a=CUT.balloon,land=a+1.4;paper(k,'CLAIM 0005','#7cc4c9');
  const y=k.keys([[a,40],[land,424,'in'],[land+.18,398],[land+.4,424]]),sway=t<land?Math.sin(t*3)*30:0;
  k.rr(710,520,420,26,8,'#7a4a24',{stroke:INK,width:7});[740,1090].forEach(q=>k.rect(q,544,18,68,INK));
  k.actor('s',520,612,1,{motion:t<land?'idle':'concerned',from:land});
  k.ellipse(920,506,100,20,CREAM,{stroke:INK,width:7});
  k.layer({x:920+sway,y,scale:.78},()=>{
    k.line([[-60,-90],[-42,20]],INK,6);k.line([[60,-90],[42,20]],INK,6);
    k.ellipse(0,-245,170,180,RED,{stroke:INK,width:9});k.ellipse(0,-245,92,180,CREAM,{stroke:INK,width:6});k.ellipse(0,-245,30,180,RED,{stroke:INK,width:6});
    k.rr(-70,0,140,84,12,'#b5763a',{stroke:INK,width:8});for(let i=0;i<3;i++)k.line([[-62,22+i*22],[62,22+i*22]],'#7a4a24',5);
    k.circle(0,-34,27,'#e8b48a',{stroke:INK,width:5});k.rr(-32,-70,64,20,8,INK);[-9,9].forEach(q=>k.circle(q,-36,4,INK));
  });
  if(t>land)for(let i=0;i<16;i++){const q=t-land,dir=i%2?1:-1,px=920+dir*(70+k.rnd(i)*330*q),py=500-(260+k.rnd(i,1)*260)*q+520*q*q;if(py<610)k.circle(px,py,8+k.rnd(i,2)*11,'#e56a2b',{stroke:INK,width:4})}
  headline(k,['A balloon parked','in your soup?'],a+.1,{size:64});
  stamp(k,a+2.2,270,350,'COVERED',{color:'#17784a',size:70});
}
function boring(k){                                                   // 19 - 22
  const t=k.t,a=CUT.boring;paper(k,null,'#d9d4c7');
  [['FIRE',220],['FLOOD',640],['THEFT',1060]].forEach(([s,x],i)=>{const at=a+.15+i*.35;
    k.layer({x,y:330,scale:k.p(at,at+.25,'back'),rot:[-3,2,-2][i]},()=>{
      k.rr(-175,-200,350,380,18,CREAM,{stroke:INK,width:8});k.text(s,0,128,{size:60,font:F,weight:400,fill:INK});
      if(i===0){k.poly([[0,-160],[55,-75],[74,-5],[40,45],[-40,45],[-74,-10],[-34,-80],[-22,-30]],'#8d8a82',{stroke:INK,width:7})}
      if(i===1)for(let j=0;j<3;j++)k.line(Array.from({length:9},(_,n)=>[-110+n*27.5,-110+j*55+(n%2?18:-4)]),'#8d8a82',17);
      if(i===2){k.rr(-90,-90,180,70,35,'#8d8a82',{stroke:INK,width:7});[-42,42].forEach(q=>k.circle(q,-55,19,CREAM,{stroke:INK,width:5}));k.rr(-60,0,120,40,8,'#8d8a82',{stroke:INK,width:7})}
    });
    stamp(k,a+1.25+i*.18,x,296,'NO',{size:100,rot:[-12,8,-6][i]});
  });
  if(t>a+1.75){k.rr(360,540,560,92,12,INK);k.kinetic('Be serious.',640,607,{...head({size:60,fill:CREAM,align:'center'}),start:a+1.75,stagger:.1,style:'pop'})}
}
// The shield: a tumbling stick person in a roundel.
function mark(k,x,y,s,spin){
  k.layer({x,y,scale:s},()=>{k.circle(0,0,100,RED,{stroke:INK,width:11});k.circle(0,0,80,null,{stroke:CREAM,width:5});
    k.layer({rot:spin},()=>{k.circle(0,-44,17,CREAM);k.line([[0,-26],[0,18]],CREAM,14);k.line([[-42,-34],[0,-12],[44,-2]],CREAM,12);k.line([[-30,54],[0,18],[46,36]],CREAM,12)})});
}
function logo(k){                                                     // 22 - 30
  const t=k.t,a=CUT.logo,fall=CUT.sign,hit=fall+.6;paper(k);
  const u=k.p(fall,hit,'in'),shake=k.on(hit,hit+.35)?14*(1-(t-hit)/.35):0;
  k.cam({shake},()=>{
    mark(k,185,205,k.p(a+.1,a+.55,'back')*1.15,k.tween(a+.1,a+1.3,-720,0));
    k.kinetic('TUMBLETOWN',330,192,{...head({size:102}),start:a+.35,stagger:.04,dur:.35,by:'char',style:'drop'});
    // the second half of the sign is only held up by one nail
    const creak=k.on(a+2.4,fall)?Math.sin(t*26)*1.4*k.p(a+2.4,fall,'linear'):0;
    k.layer({x:k.mix(334,660,u),y:k.mix(215,262,u),rot:creak+u*6},()=>{
      k.layer({scale:k.p(a+.8,a+1.15,'back')},()=>{k.rr(0,0,590,96,10,INK);k.text('INSURANCE',295,71,{size:66,font:F,weight:400,fill:CREAM,tracking:5,max:552});[22,568].forEach(q=>k.circle(q,18,7,PAPER))});
    });
    k.actor('a',1110,612,.9,{motion:t<hit?'present':'idle',from:t<hit?a+1:hit,alpha:t<hit?1:0,emotion:'warm'});
    if(t>=hit){k.layer({x:1110,y:612,sy:.56,sx:1.2},()=>k.actor('a',0,0,.9,{motion:'surprised',from:hit}));
      k.layer({x:660,y:262,rot:6},()=>{k.rr(0,0,590,96,10,INK);k.text('INSURANCE',295,71,{size:66,font:F,weight:400,fill:CREAM,tracking:5,max:552,quiet:true})});
      for(let i=0;i<5;i++){const q=t*4+i*1.26;k.star(1105+Math.cos(q)*110,232+Math.sin(q)*22,17,CREAM,{stroke:INK,width:4})}}
  });
  k.burst(1110,440,hit,{color:INK,r0:110,r1:300,width:12,count:18});
  if(t<fall+.2)k.block('If it makes sense,\nyou\u2019re on your own.',80,465,{...head({size:56,font:B,weight:800,alpha:k.p(a+1.3,a+1.7)}),maxWidth:900});
  if(t>hit+.5){stamp(k,hit+.5,355,420,'NOT COVERED',{size:62,rot:-7});
    k.kinetic('Signs fall all the time.',80,562,{...head({size:48,font:B,weight:800}),start:hit+1,stagger:.08,style:'rise'})}
  k.legal('Tumbletown covers accidents no sensible person could foresee. If you foresaw this sentence, your policy is void.',{y:696,size:20,fill:CREAM});
}

export default defineAd({
  id:'ad-tumbletown-insurance',title:'Tumbletown Insurance',tagline:'If it makes sense, you\u2019re on your own.',seconds:30,
  cast:{
    v:{name:'Claimant',rig:rig('0698_average_knitwear')},
    s:{name:'Sleeper',rig:rig('0404_stocky_loungewear')},
    w:{name:'Walker',rig:rig('0553_stocky_vintage50s')},
    a:{name:'Agent',rig:rig('0264_slim_tailored')}
  },
  draw(k){
    const t=k.t;
    if(t<CUT.drive)normal(k);else if(t<CUT.sofa)driving(k);else if(t<CUT.cheese)sofa(k);else if(t<CUT.balloon)cheese(k);else if(t<CUT.boring)balloon(k);else if(t<CUT.logo)boring(k);else logo(k);
    k.wipe(CUT.drive,{type:'bars',colors:[RED,INK],dur:.5});k.wipe(CUT.sofa,{type:'slide',color:INK,dur:.45});k.wipe(CUT.cheese,{type:'bars',colors:[INK,BLUE],dur:.45});
    k.wipe(CUT.balloon,{type:'slide',color:RED,dur:.45});k.wipe(CUT.logo,{type:'circle',color:RED,dur:.6});
  },
  sound(s){
    const polka={bpm:120,chords:'F C7 F Bb',drums:{kick:'x.......x.......',snap:'....x.......x...',wood:'..x...x...x...x-'},
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...x...x...',length:3,gain:.5},{voice:'uke',pattern:'..x...x...x...x.',gain:.35}],
      melody:[{voice:'whistle',notes:'C5:2 F5:2 A5:2 F5:2 G5:4 E5:4 F5:2 A5:2 C6:2 A5:2 D6:4 Bb5:4',loop:true,gain:.35}]};
    s.music(polka,{from:0,to:CUT.boring,gain:.45,fadeOut:.04});
    s.music({bpm:60,chords:'Dm',parts:[{voice:'organ',pattern:'x...............',length:12,gain:.25,octave:3}]},{from:CUT.boring,to:CUT.logo,gain:.3});
    s.music({...polka,chords:'F C7'},{from:CUT.logo,to:CUT.sign-.1,gain:.45,fadeOut:.05});
    s.music({bpm:120,chords:'F',melody:[{voice:'whistle',notes:'C5:2 A4:2 F4:2 C5:2 F5:8',gain:.45},{voice:'brass',notes:'F3+A3+C4:2 -:6 F3+A3+C4+F4:8',gain:.3}]},{from:28,to:30,gain:.55,fadeOut:.4});
    s.bed('amb_outdoor_park',0,30,.2);
    s.q('whoosh_fast',1.15,{gain:.4});s.q('impact_thud',1.6,{gain:.6});s.q('impact_slap',2.2,{gain:.55});
    s.q('truck_rev',CUT.drive+.1,{gain:.25,rate:1.5,to:CUT.drive+1.6,fadeOut:.2});s.q('impact_punch',CUT.drive+1.5,{gain:.6});s.q('goose_honk',CUT.drive+1.3,{gain:.4});
    s.q('door_slam',CUT.sofa+1.6,{gain:.5});s.q('fabric_rustle',CUT.sofa+2,{gain:.5,rate:.8});
    s.bed('footsteps_walk',CUT.cheese,CUT.cheese+1.4,.3);s.q('impact_thud',CUT.cheese+1.6,{gain:.6,rate:.7});
    s.q('water_splash',CUT.balloon+1.4,{gain:.5});
    for(const c of [CUT.drive+2.5,CUT.sofa+2.3,CUT.cheese+2.3,CUT.balloon+2.2]){s.q('impact_thud',c+.14,{gain:.4,rate:1.5});s.q('gameshow_correct',c+.18,{gain:.22,to:c+1,fadeOut:.2})}
    for(let i=0;i<3;i++){s.q('commercial_pop',CUT.boring+.15+i*.35,{gain:.5,rate:.8});s.q('impact_thud',CUT.boring+1.39+i*.18,{gain:.45,rate:1.3})}
    s.q('commercial_sparkle',CUT.logo+.4,{gain:.35});s.q('door_open_creak',CUT.sign-1,{gain:.45,to:CUT.sign,fadeOut:.1});
    s.q('impact_crash',CUT.sign+.6,{gain:.55});s.q('impact_thud',CUT.sign+1.25,{gain:.4,rate:1.5});s.q('music_sad_trombone',CUT.sign+1.6,{gain:.3,to:28,fadeOut:.3});
  }
});
