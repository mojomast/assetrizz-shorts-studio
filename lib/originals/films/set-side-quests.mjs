// Chunky pixels: everyday chores played as a 16-bit role-playing game.
import {anthology,prog} from '../anthology.mjs';
import {mix,rnd} from '../cine.mjs';
const P=8,F='Courier 10 Pitch';
const px=(k,x,y,w,h,c)=>k.rect(Math.round(x/P)*P,Math.round(y/P)*P,Math.round(w/P)*P,Math.round(h/P)*P,c);
const sprite=(k,rows,x,y,s,pal)=>rows.forEach((r,j)=>[...r].forEach((ch,i)=>{if(pal[ch])k.rect(x+i*s,y+j*s,s+.5,s+.5,pal[ch])}));
const HERO=['...hhhh...','..hhhhhh..','..ssssss..','..sesses..','..ssssss..','...ssss...','.tttttttt.','t.tttttt.t','s.tttttt.s','..tttttt..','..pp..pp..','..pp..pp..','.bbb..bbb.'];
const hero=(k,x,y,u,moving=true,s=9)=>sprite(k,HERO.map((r,j)=>j>9&&moving&&Math.floor(u*8)%2?' '+r.slice(0,-1):r),x,y-13*s,s,{h:'#6b3a1f',s:'#f0b98a',e:'#1a1020',t:'#2f7fd1',p:'#3a3550',b:'#4a2a18'});
const boxUI=(k,x,y,w,h)=>{px(k,x,y,w,h,'#f4f0ff');px(k,x+P,y+P,w-2*P,h-2*P,'#1b1446')};
const hud=(k,quest,hp,u)=>{boxUI(k,40,56,560,96);k.text('QUEST: '+quest,64,96,{size:24,font:F,align:'left',fill:'#ffd84a',max:510});k.text('NERVE',64,132,{size:22,font:F,align:'left',small:true});for(let i=0;i<10;i++)px(k,168+i*36,112,28,24,i<hp?'#ff5470':'#3a3066')};
const say=(k,u,a,b,text,x=640,y=240)=>{if(u<a||u>b)return;const w=Math.max(320,text.length*16+64);boxUI(k,x-w/2,y-48,w,80);k.text(text,x,y,{size:26,font:F,fill:'#ffffff'})};
const world=(k,sky,ground,dark)=>{k.bg(sky);for(let i=0;i<40;i++)px(k,(i*337)%1280,170+(i*151)%190,P,P,'#ffffff55');px(k,0,480,1280,240,ground);for(let i=0;i<120;i++)px(k,(i*211)%1280,488+(i*97)%200,16,P,dark)};
const win=(k,u,a,text)=>{if(u<a)return;boxUI(k,340,200,600,200);k.text('QUEST COMPLETE',640,270,{size:48,font:F,fill:'#ffd84a'});k.text(text,640,344,{size:26,font:F});for(let i=0;i<40;i++){const v=(u-a)*(.4+rnd(i)*.6);px(k,rnd(i,1)*1280,(v*300+rnd(i,2)*200)%620,P*2,P*2,['#ff5470','#ffd84a','#4ae3b5'][i%3])}};
const blip=(s,t,notes,gain=.3)=>s.music({bpm:150,melody:[{voice:'chip',notes,gain:1}]},{from:t,to:t+1.4,gain});
const tune=(s,t,chords,lead,bpm)=>{s.music({bpm,chords,drums:{kick:'x...x...x...x...',hat:'..x...x...x...x.'},parts:[{voice:'chip',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.22},{voice:'bass',pattern:'x.x.x.x.',mode:'root',octave:2,gain:.4}],melody:[{voice:'chip',notes:lead,gain:.3,loop:true}]},{from:t,to:t+30,gain:.4,fadeOut:.6});
  blip(s,t+25,'C5:2 E5:2 G5:2 C6:6 G5:2 C6:10',.55)};

const library={title:'Return the Overdue Book',
  lines:[[3.2,7,'The book is nine years overdue.'],[8.5,12,'The path is guarded by memories.'],[14,18,'At the desk waits the Librarian.'],[19.5,23,'She has been expecting you. Personally.']],
  draw(k,u){world(k,'#24306e','#3f8f4f','#2f6f3c');for(let i=0;i<7;i++){const x=(i*240-u*(u<13?60:0)+2400)%1680-200;px(k,x+40,400,24,80,'#6b4226');px(k,x,320,104,96,'#1f5c38');px(k,x+24,288,56,32,'#1f5c38')}
    const hx=mix(120,520,prog(u,13,15,'inOut'));hero(k,hx,480,u,u<15);px(k,hx+76,392,40,48,'#c0392b');px(k,hx+84,400,8,32,'#f4f0ff');
    if(u>13){const d=mix(1400,800,prog(u,13,15,'out'));px(k,d,360,360,120,'#8a5a33');px(k,d,344,360,24,'#b07a47');
      sprite(k,['..gggg..','.gggggg.','.gssssg.','.gxssxg.','..ssss..','.vvvvvv.','vvvvvvvv'],d+120,240,15,{g:'#c9c9d6',s:'#e8b58c',x:'#1a1020',v:'#7a3f8f'});}
    hud(k,'RETURN BOOK',u<9?10:u<20?6:2,u);
    say(k,u,9,12,'You said "next week".',640,240);say(k,u,19,22,'Hello, Jonathan.',820,200);say(k,u,22.2,25,'The fine is: one apology.',820,200);
    win(k,u,25,'You may never borrow again.')},
  sound(s,t){tune(s,t,'Am F G Em','A4:4 C5:4 E5:4 D5:4 C5:8 -:8',128);[9,19,22.2].forEach(a=>blip(s,t+a,'E4:1 G4:1 E4:1'));s.q('impact_thud',t+15,{gain:.4})}};

const duvet={title:'The Duvet Cover',
  lines:[[3.2,7,'One duvet. One cover. Four corners.'],[8.5,12,'You enter the cover to find the corner.'],[14,18,'Inside it is dark. Time passes oddly.'],[19.5,23.8,'You emerge. It is on sideways.']],
  draw(k,u){const inside=u>9&&u<19;world(k,inside?'#140f2a':'#8a6fc4',inside?'#241c48':'#b98a5a',inside?'#1c1538':'#a2764a');
    if(!inside){px(k,200,416,760,64,'#d8d8e8');px(k,200,480,24,64,'#6b4226');px(k,936,480,24,64,'#6b4226')}
    if(u<9){const x=mix(120,760,prog(u,6,9,'inOut'));px(k,720,360,280,56,'#6fc3d9');hero(k,x,416,u,u>6&&u<9)}
    else if(inside){const wob=Math.sin(u*1.7)*24;for(let i=0;i<30;i++){px(k,(i*89+wob)%1280,180+(i*131)%280,P,P*5,'#4a3f7a')}const hx=640+Math.sin(u*.9)*340;hero(k,hx,460,u,true);k.bg(k.rad(hx+44,380,300,[0,'#00000000'],[.45,'#00000000'],[1,'#0a0618f8']));
      say(k,u,11,14,'Is this a corner?',640,240);say(k,u,15,18.5,'DAY 3.',640,240)}
    else{const jump=Math.sin(prog(u,19,20)*Math.PI)*80;px(k,440,296,200,184,'#6fc3d9');px(k,440,296,200,24,'#8fd8ea');px(k,760,360,120,56,'#6fc3d9');hero(k,1000,480-jump,u,false)}
    hud(k,'BED LINEN',u<9?10:u<19?4:1,u);win(k,u,25,'Sleep under it anyway.')},
  sound(s,t){tune(s,t,'C G Am F','E5:2 G5:2 C5:4 D5:8 -:4 B4:4',140);[7,9,19].forEach(a=>s.q('fabric_rustle',t+a,{gain:.5}));blip(s,t+11,'G3:4 C3:8');s.bed('wind_breeze',t+9,t+19,.25)}};

const dentist={title:'Phone the Dentist',
  lines:[[3.2,7,'Final boss: making one phone call.'],[8,12,'It is ringing. There is no turning back.'],[18,22,'You have forgotten your own birthday.'],[22.5,24.8,'Critical hit.']],
  draw(k,u){world(k,'#5c1f3a','#3b2450','#2c1a3e');hero(k,200,480,u,false);px(k,290,392,32,64,'#1b1b22');
    const shake=(u>8&&u<12)?Math.sin(u*60)*8:0,bx=900+shake;
    sprite(k,['.wwwwwwww.','wwwwwwwwww','wxwwwwwwxw','wwxwwwwxww','wwwwwwwwww','wwwxxxxwww','.wwwwwwww.','.www..www.','.ww....ww.','..w....w..'],bx-150,200,30,{w:'#f4f0ff',x:'#5c1f3a'});
    hud(k,'BOOK CLEANING',u<12?8:u<18?5:u<22?3:1,u);
    const menu=(a,b,sel)=>{if(u<a||u>b)return;boxUI(k,330,392,420,160);['SPEAK','HANG UP','PRETEND TUNNEL'].forEach((o,i)=>k.text((i===sel?'▶ ':'  ')+o,370,436+i*40,{size:26,font:F,align:'left',fill:i===sel?'#ffd84a':'#ffffff'}))};
    menu(12,15,1);menu(15,17.8,0);say(k,u,12.2,17.6,'"Hello? Smile Room?"',760,190);say(k,u,18.4,22,'"Date of birth?"',760,190);
    win(k,u,25,'Appointment: 7 a.m. Next year.')},
  sound(s,t){tune(s,t,'Dm Bb C A','D5:2 F5:2 A5:2 D5:2 C#5:8',158);[8,9.6,11.2].forEach(a=>s.q('phone_ring_office',t+a,{gain:.25,to:t+a+1.2}));s.q('impact_punch',t+22.5,{gain:.5});blip(s,t+22.6,'C6:1 A5:1 F5:1 C5:4')}};

export default anthology({id:'set-side-quests',title:'SIDE QUESTS',tagline:'Small chores. Enormous stakes.',segments:[library,duvet,dentist],
  captionStyle:{fill:'#ffffff',bg:'#1b1446f5',accent:'#ffd84a',size:30},
  card(k,title,i,u){if(u>2.6)return;k.bg('#0d0926');for(let j=0;j<60;j++)px(k,rnd(j)*1280,(rnd(j,1)*720+u*120*(1+j%3))%720,P,P,'#8f86d8');k.text('SIDE QUEST '+(i+1),640,270,{size:40,font:F,fill:'#ff5470'});k.text(title.toUpperCase(),640,370,{size:56,font:F,fill:'#ffd84a',max:1100});if(Math.floor(u*2)%2===0)k.text('PRESS START',640,470,{size:28,font:F,small:true})}});
