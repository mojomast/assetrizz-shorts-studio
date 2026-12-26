// Plasticine: lumpy shaded shapes that boil and move on twos, on a kitchen table.
import {anthology,prog,shape} from '../anthology.mjs';
import {mix,rnd,TAU} from '../cine.mjs';
const two=u=>Math.floor(u*12)/12;
// A lump of clay: wobbling outline, soft side light, a few thumbprints.
const lump=(k,u,x,y,rx,ry,colour,dark,seed=1,rot=0)=>k.layer({x,y,rot,shadow:[6,10,8,'#3a221a66']},()=>{const f=Math.floor(two(u)*12)%3;
  shape(k,c=>{for(let i=0;i<=28;i++){const a=i/28*TAU,w=1+(rnd(i%28,seed+f*9)-.5)*.07;const p=[Math.cos(a)*rx*w,Math.sin(a)*ry*w];i?c.lineTo(...p):c.moveTo(...p)}},k.rad(-rx*.3,-ry*.4,Math.max(rx,ry)*1.5,colour,dark));
  for(let i=0;i<3;i++){const px=(rnd(i,seed+2)-.5)*rx,py=(rnd(i,seed+3)-.3)*ry;k.arc(px,py,9,20,160,{stroke:'#00000022',width:2});k.arc(px,py,15,30,140,{stroke:'#00000018',width:2})}});
const eyes=(k,x,y,s=1,shut=false,lx=0)=>{for(const d of [-20,20]){if(shut){k.line([[x+d*s-11*s,y],[x+d*s+11*s,y]],'#2b1a14',5*s)}else{k.circle(x+d*s,y,15*s,'#fffaf2');k.circle(x+d*s+lx*6,y+2*s,7*s,'#2b1a14')}}};
const mouth=(k,x,y,open,s=1)=>open?k.ellipse(x,y,14*s,12*s,'#5a2018'):k.arc(x,y-8*s,16*s,130,230,{stroke:'#5a2018',width:5*s});
const table=(k,wall)=>{k.bg(wall);for(let x=60;x<1280;x+=150)for(let y=40;y<360;y+=150)k.circle(x,y,18,'#ffffff2e');k.rect(0,430,1280,290,k.lin(0,430,0,720,'#c98f56','#8d5a30'));for(let i=0;i<9;i++)k.line([[0,450+i*32],[1280,456+i*32]],'#7a4a2422',3)};

const firstDay={title:"Dough's First Day",
  lines:[[3.2,7,'Dough has just been made. Hello, Dough.'],[8,12,'He was told he could be anything.'],[13.5,17.5,'A swan. A bridge. A small horse.'],[19,23,'He chose “slightly bigger lump”.'],[24.5,29,'He is extremely happy with it.']],
  draw(k,u0){const u=two(u0);table(k,'#9fd3c7');const born=prog(u,3,4.5,'back');let rx=150,ry=115,y=470;
    const phase=u<13?0:u<15?1:u<17?2:u<19?3:4;
    if(phase===1){lump(k,u,640,470,130,80,'#f6dfae','#c99c5e',3);lump(k,u,720,380,30,110,'#f6dfae','#c99c5e',4,18);lump(k,u,750,268,52,44,'#f6dfae','#c99c5e',5);k.poly([[794,264],[846,278],[792,290]],'#e8912d');eyes(k,752,258,.7)}
    else if(phase===2){for(const x of [420,860])lump(k,u,x,480,56,100,'#f6dfae','#c99c5e',6);lump(k,u,640,390,290,48,'#f6dfae','#c99c5e',7);eyes(k,640,380,1);mouth(k,640,420,false)}
    else if(phase===3){[540,610,690,760].forEach((x,i)=>lump(k,u,x,520,22,60,'#f6dfae','#c99c5e',8+i));lump(k,u,640,440,150,70,'#f6dfae','#c99c5e',12);lump(k,u,790,360,54,62,'#f6dfae','#c99c5e',13,24);eyes(k,794,346,.7)}
    else{if(u>19){rx=mix(150,185,prog(u,19,21,'back'));ry=mix(115,138,prog(u,19,21,'back'))}const hop=u>24?Math.abs(Math.sin(u*5))*46:0;lump(k,u,640,y-hop,rx*born,ry*born*(1+Math.sin(u*4)*.02),'#f6dfae','#c99c5e',2);if(born>.6){eyes(k,640,y-30-hop,1.2,u>25&&Math.sin(u*2)>.6);mouth(k,640,y+28-hop,u>24,1.3)}}},
  sound(s,t){s.music({bpm:108,chords:'C F C G',parts:[{voice:'marimba',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.45},{voice:'bass',pattern:'x...x...',mode:'fifth',octave:2,gain:.4}],melody:[{voice:'whistle',notes:'E5:4 G5:4 C6:6 -:2 A5:4 F5:4 G5:8',gain:.25,loop:true}]},{from:t,to:t+30,fadeOut:.6});[3.2,13,15,17,19].forEach(a=>s.q('water_splash',t+a,{gain:.15,rate:1.8}));[24.6,25.2,25.9,26.5,27.1].forEach(a=>s.q('carton_thump',t+a,{gain:.25,rate:1.3}))}};

const ball=(k,u,x,y,squash,rot=0,shut=false,seed=20)=>{lump(k,u,x,y,82*(1+squash*.3),78*(1-squash*.35),'#b86a44','#6e3320',seed,rot);for(let i=0;i<7;i++)k.circle(x-50+rnd(i,seed)*100,y-30+rnd(i,seed+1)*70,5,'#3f7a35');eyes(k,x,y-18+squash*20,.9,shut);mouth(k,x,y+24+squash*10,false)};
const yoga={title:'Meatball Yoga',
  lines:[[3.2,7,'Welcome to yoga for the fully round.'],[8,12,'First pose: the Ball.'],[13.5,17.5,'Second pose: also the Ball.'],[19,23,'Gerald is pushing too hard. Gerald.'],[24.5,29,'Gerald is now the pose: the Burger.']],
  draw(k,u0){const u=two(u0);table(k,'#e9b7c9');for(const x of [280,640,1000])k.rr(x-140,548,280,30,14,x===640?'#5b7fc4':'#6ab187');
    const breathe=Math.sin(u*1.8)*.12;ball(k,u,280,474-Math.max(0,breathe)*60,breathe,0,u>8,21);ball(k,u,1000,474,-breathe,u>13&&u<19?Math.sin(u*2)*20:0,u>8,31);
    const push=prog(u,19,23,'in'),flat=prog(u,23,23.5,'bounce');
    if(u<23)ball(k,u,640+(push>0?Math.sin(u*40)*push*8:0),474+push*20,push*.8,0,u>8&&u<19,41);
    else{lump(k,u,640,mix(474,528,flat),mix(100,170,flat),mix(80,34,flat),'#b86a44','#6e3320',44);eyes(k,640,518,.9);mouth(k,640,546,true,.6);
      if(u>25){const d=prog(u,25,26,'bounce');lump(k,u,640,mix(-80,468,d),168,44,'#f0c277','#b9772f',45);for(let i=0;i<9;i++)k.ellipse(560+i*20,mix(-100,448,d)+Math.sin(i*2)*12,6,3,'#fff1c8')}}},
  sound(s,t){s.music({bpm:60,chords:'Dmaj7 Gmaj7',parts:[{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.55},{voice:'bell',pattern:'x.......x.......',mode:'arp',octave:5,gain:.25}]},{from:t,to:t+22.8,fadeIn:.5,fadeOut:.05});s.q('impact_slap',t+23,{gain:.45,rate:.6});s.q('impact_thud',t+25.6,{gain:.4});s.q('music_comedy_punctuation',t+26.4,{gain:.45});s.music({bpm:60,chords:'Dmaj7',parts:[{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.5}]},{from:t+26.5,to:t+30,fadeOut:1})}};

const pea={title:'The Pea Who Would Not',
  lines:[[3.2,7,'Forty peas are served. One has plans.'],[8,12,'He tunnels under the mashed potato.'],[13.5,17.5,'He disguises himself as a button.'],[19,23,'He crosses the table by night.'],[24.5,29.3,'He is eaten by the dog. Still, what a run.']],
  draw(k,u0){const u=two(u0),night=u>18&&u<24;table(k,night?'#2e3a66':'#f3d37a');
    k.layer({shadow:[0,8,10,'#00000044']},()=>{k.ellipse(440,520,330,80,'#eef3f7');k.ellipse(440,514,270,58,'#dfe8ef')});
    lump(k,u,480,492,150,56,'#fdf3c8','#d9c283',51);
    for(let i=0;i<14;i++)lump(k,u,210+(i%7)*30+(i%2)*9,500+Math.floor(i/7)*30,15,15,'#8fd15a','#3f7a25',60+i);
    const peaAt=(x,y,s=1)=>{lump(k,u,x,y,34*s,34*s,'#9ee066','#3f7a25',80);eyes(k,x,y-6*s,.5*s,false,1)};
    if(u<8)peaAt(330,470-prog(u,5,6,'back')*40);
    else if(u<13){const d=prog(u,8,9,'in');if(d<1)peaAt(mix(330,420,d),mix(430,490,d));const x=mix(400,590,prog(u,9,12.5,'linear'));if(d>=1)lump(k,u,x,452,44,24,'#fdf3c8','#d9c283',81)}
    else if(u<18){k.layer({shadow:[5,8,8,'#00000044']},()=>k.circle(820,520,52,'#4a6fd1'));for(const [a,b] of [[-14,-14],[14,-14],[-14,14],[14,14]])k.circle(820+a,520+b,8,'#24365f');peaAt(820,516,.95)}
    else if(u<24){const x=mix(760,1080,prog(u,18,23.6,'linear'));peaAt(x,540-Math.abs(Math.sin(u*7))*40)}
    if(u>=18){const rise=prog(u,22.5,24,'out'),chew=u>24.6&&u<28&&Math.floor(u*6)%2;k.layer({x:1110,y:mix(900,520,rise)},()=>{lump(k,u,-88,-40,42,96,'#8a5a34','#4f2f18',91,24);lump(k,u,88,-40,42,96,'#8a5a34','#4f2f18',92,-24);lump(k,u,0,0,120,110,'#c68a55','#7d4f2a',90);eyes(k,0,-34,1.1,u>26);lump(k,u,0,24,58,42,'#e6bd8d','#b08355',93);k.ellipse(0,8,22,14,'#2b1a14');mouth(k,0,46,u>24&&u<28&&!chew)})}
    if(night)k.bg('#0a12402e')},
  sound(s,t){s.music({bpm:120,chords:'Am Am E7 Am',parts:[{voice:'pluck',pattern:'x...x...x...x...',mode:'root',octave:3,gain:.55},{voice:'bass',pattern:'..x...x.',mode:'fifth',octave:2,gain:.35}],drums:{snap:'....x.......x...'}},{from:t,to:t+24,fadeOut:.3});s.q('impact_slap',t+24.2,{gain:.4,rate:.7});[24.8,25.4,26,26.6].forEach(a=>s.q('footstep_gravel',t+a,{gain:.4}));s.music({bpm:96,chords:'F G C C',parts:[{voice:'strings',pattern:'x...............',length:16,octave:4,gain:.4},{voice:'marimba',pattern:'x.x.',mode:'arp',octave:5,gain:.3}]},{from:t+25,to:t+30,fadeOut:1})}};

export default anthology({id:'set-dough-club',title:'DOUGH CLUB',tagline:'Life on the kitchen table, moulded by hand.',segments:[firstDay,yoga,pea],
  captionStyle:{fill:'#3a2016',bg:'#fff4e2f2',accent:'#c9513f',size:30},
  card(k,title,i,u){const a=1-prog(u,2.3,2.8,'in');k.layer({y:(1-a)*-760},()=>{k.bg(['#c9513f','#5b7fc4','#3f8f5a'][i]);lump(k,u,640,330,520*prog(u,0,.5,'back'),170*prog(u,0,.5,'back'),'#f6dfae','#c99c5e',95+i);k.text(title,640,352,{size:58,font:'Anton',weight:400,fill:'#3a2016',alpha:prog(u,.3,.5),max:900})})},
  finish(k){k.grain(.08);k.vignette(.35)}});
