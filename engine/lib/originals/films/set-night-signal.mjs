// Neon vectors with real perspective projection: late-night transmissions from nowhere.
import {anthology,prog} from '../anthology.mjs';
import {mix,rnd,TAU} from '../cine.mjs';
const C='#43f3ff',M='#ff4fd8',Y='#ffe65c',G='#6dffa0',MONO='Courier 10 Pitch';
const glow=(k,pts,c,w=3,a=1)=>{k.line(pts,c,w*4,{alpha:.14*a});k.line(pts,c,w*2,{alpha:.25*a});k.line(pts,c,w,{alpha:a})};
const stars=(k,u,n=130)=>{for(let i=0;i<n;i++)k.circle(rnd(i)*1280,rnd(i,1)*520,1+rnd(i,2)*1.6,'#cfe6ff',{alpha:.3+.4*Math.abs(Math.sin(u*(.5+rnd(i,3))+i))})};
const proj=([x,y,z],cam=600,cx=640,cy=310)=>{const s=cam/(cam+z);return [cx+x*s,cy+y*s]};
const rotate=([x,y,z],a,b)=>{const x1=x*Math.cos(a)-z*Math.sin(a),z1=x*Math.sin(a)+z*Math.cos(a);return [x1,y*Math.cos(b)-z1*Math.sin(b),y*Math.sin(b)+z1*Math.cos(b)]};
const wire=(k,verts,edges,a,b,off,c,w=3)=>{for(const [i,j] of edges){const p=rotate(verts[i],a,b),q=rotate(verts[j],a,b);glow(k,[proj([p[0]+off[0],p[1]+off[1],p[2]+off[2]]),proj([q[0]+off[0],q[1]+off[1],q[2]+off[2]])],c,w)}};
const BOX=(w,h,d)=>[[-w,-h,-d],[w,-h,-d],[w,h,-d],[-w,h,-d],[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]];
const BE=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const term=(k,u,a,text,y=110,c=G)=>{if(u>a)k.typed(text,70,y,{start:k.t-u+a,cps:24,size:28,font:MONO,fill:c})};

const satellite={title:'Satellite 9, Still Broadcasting',
  lines:[[3.5,8,'Satellite Nine was told to report weather.'],[9.5,14,'Its planet moved away some time ago.'],[16,20.5,'It still reports. Today: no weather.'],[23.5,29,'Something has finally replied: “Thanks.”']],
  draw(k,u){k.bg('#05061a');stars(k,u);const a=u*.35,b=.45+Math.sin(u*.2)*.15,off=[mix(500,0,prog(u,1,6,'out')),Math.sin(u*.8)*14,60];
    wire(k,BOX(70,70,70),BE,a,b,off,C);for(const s of [-1,1])for(let i=0;i<3;i++)wire(k,BOX(55,46,2).map(([x,y,z])=>[x+s*(150+i*118),y,z]),BE.slice(0,4),a,b,off,M,2);
    for(const s of [-1,1])wire(k,[[s*70,0,0],[s*430,0,0]],[[0,1]],a,b,off,C,2);wire(k,[[0,-70,0],[0,-180,0]],[[0,1]],a,b,off,Y);
    const tip=rotate([0,-180,0],a,b),[tx,ty]=proj([tip[0]+off[0],tip[1]+off[1],tip[2]+off[2]]);for(let i=0;i<4;i++){const r=((u*.8+i/4)%1);k.circle(tx,ty,r*260,null,{stroke:Y,width:2,alpha:(1-r)*.6})}
    term(k,u,4,'SAT-9 > WEATHER REPORT, DAY 40,112');term(k,u,15,'SAT-9 > NO WEATHER. STAY SAFE.',150);if(u>22.5)term(k,u,22.6,'UNKNOWN > thanks',200,Y);
    if(u>25){const h=prog(u,25,28,'inOut');for(const [x,y] of [[tx,ty]])glow(k,[[x+40,y+10],[x+52,y-4],[x+64,y+10],[x+52,y+28],[x+40,y+10]],M,3,h)}},
  sound(s,t){s.music({bpm:70,chords:'Am F C G',parts:[{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.5},{voice:'chip',pattern:'x..x..x..x..',mode:'arp',octave:5,gain:.1}]},{from:t,to:t+30,fadeIn:1,fadeOut:1.5});for(let a=3;a<22;a+=3.2)s.q('sonar_ping',t+a,{gain:.2});s.q('radio_squelch',t+22.6,{gain:.4});s.q('commercial_sparkle',t+25,{gain:.3})}};

const station={title:'The Last Filling Station',
  lines:[[3.5,8,'Drive far enough and the road gives up.'],[9.5,14,'There is one station. It is open.'],[16,20.5,'The attendant has waited for a customer.'],[23.5,29,'You only wanted to ask for directions.']],
  draw(k,u){k.bg('#0b0420');stars(k,u,70);const horizon=300;
    for(let r=150;r>0;r-=2)if(r%14>4){const dx=Math.sqrt(150*150-r*r);k.line([[640-dx,horizon-r],[640+dx,horizon-r]],r>80?Y:M,2.5)}
    k.rect(0,horizon,1280,420,'#0b0420');glow(k,[[0,horizon],[1280,horizon]],M,3);
    const speed=u<15?1:Math.max(0,1-(u-15)/3),dist=u<15?u*2.6:39+(1-speed*speed)*3.9;
    for(let i=-9;i<=9;i++)k.line([[640+i*16,horizon],[640+i*230,720]],M,1.6,{alpha:.6});for(let i=0;i<14;i++){const z=((i-dist)%14+14)%14,y=horizon+420/(1+z*.9);k.line([[0,y],[1280,y]],M,1.6,{alpha:.55})}
    const n=prog(u,3,17,'in'),s=.04+n*.96,x=mix(660,900,n),y=mix(horizon+6,540,n);
    k.layer({x,y,scale:s},()=>{glow(k,[[-260,-250],[260,-250],[260,-210],[-260,-210],[-260,-250]],C,4);glow(k,[[-200,-210],[-200,0]],C,4);glow(k,[[200,-210],[200,0]],C,4);glow(k,[[-40,0],[-40,-130],[40,-130],[40,0],[-40,0]],Y,4);glow(k,[[-24,-110],[24,-110],[24,-70],[-24,-70],[-24,-110]],Y,3)});
    if(u>12){k.text('OPEN',x,y-270*s,{size:52,font:MONO,fill:G,alpha:(Math.sin(u*2)>-.8?1:.35)*prog(u,12,13)})}
    if(u>17){const a=prog(u,17,18,'back');k.layer({x:560,y:540,scale:a},()=>{k.circle(0,-160,34,null,{stroke:G,width:5});glow(k,[[0,-126],[0,-50],[-30,0]],G,4);glow(k,[[0,-50],[30,0]],G,4);glow(k,[[-48,-84],[0,-106],[46,-150+Math.sin(u*6)*14]],G,4)})}
    if(u>25)term(k,u,25,'ATTENDANT > ...fill her up anyway?',110,G)},
  sound(s,t){s.music({bpm:100,chords:'Fm Db Ab Eb',drums:{kick:'x.......x.......',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},parts:[{voice:'saw',pattern:'x.x.x.x.',mode:'root',octave:2,gain:.3},{voice:'pad',pattern:'x...............',length:16,octave:4,gain:.3}],melody:[{voice:'saw',notes:'C5:12 Ab4:4 F4:16 Eb5:12 C5:4 Bb4:16',gain:.2,loop:true}]},{from:t,to:t+17,fadeOut:1});s.bed('wind_breeze',t+17,t+30,.25);s.q('station_signoff',t+25,{gain:.25})}};

const whale={title:'A Whale on the Oscilloscope',
  lines:[[3.5,8,'At 3 a.m. the scope picked up a song.'],[9.5,14,'The waveform had fins.'],[16,20.5,'We played it some light jazz back.'],[23.5,29,'It did not care for it, and left politely.']],
  draw(k,u){k.bg('#031208');k.grid({gap:80,color:'#6dffa01c',width:2});k.line([[0,320],[1280,320]],'#6dffa044',2);
    const form=prog(u,7,12,'inOut'),leave=prog(u,24,29,'in'),cx=640+leave*900,cy=320-leave*60;
    const flat=Array.from({length:161},(_,i)=>{const x=i*8,env=Math.exp(-(((x-640)/300)**2));return [x,320+Math.sin(x*.045+u*7)*env*(40+60*Math.abs(Math.sin(u*1.3)))+Math.sin(x*.17-u*11)*env*14]});
    const body=[];for(let i=0;i<=160;i++){const a=i/160*TAU,c=Math.cos(a),s=Math.sin(a);let x=c*300,y=s*(110+c*40);if(c<-.85){const q=(-c-.85)/.15;x-=q*90;y=s*220*q+s*30}body.push([cx+x+Math.sin(u*9+i)*3,cy+y+Math.sin(u*2+i*.06)*10])}
    glow(k,flat.map((p,i)=>[mix(p[0],body[i][0],form),mix(p[1],body[i][1],form)]),G,4);
    if(form>.9){const bl=(u%4)<.2;bl?glow(k,[[cx+170,cy-20],[cx+200,cy-20]],G,4):k.circle(cx+186,cy-20,11,G);glow(k,[[cx+120,cy+48],[cx+230,cy+36]],G,3);glow(k,[[cx+20,cy+70],[cx-30,cy+160],[cx+80,cy+100]],G,3)}
    if(u>16&&u<23)for(let i=0;i<9;i++){const a=(u*.35+i/9)%1;k.text(i%2?'♪':'♫',80+a*380,480-Math.sin(a*Math.PI)*220+Math.sin(i)*30,{size:48,fill:Y,alpha:(1-a)*.9,small:true})}
    if(u>12&&u<24)term(k,u,12,'SIGNAL: LARGE, POLITE',110);k.scanlines(.25)},
  sound(s,t){s.music({bpm:46,chords:'Dm Bb',parts:[{voice:'choir',pattern:'x...............',length:16,octave:3,gain:.6}],melody:[{voice:'sub',notes:'D3:12 A3:8 -:4 F3:16 -:8',gain:.5,loop:true}]},{from:t,to:t+16,fadeOut:.5});
    s.music({bpm:116,swing:.33,chords:'Dm7 G7 Cmaj7 A7',drums:{shaker:'x.xx',snap:'....x...'},parts:[{voice:'bass',pattern:'x...x...x...x...',mode:'arp',octave:2,gain:.5},{voice:'piano',pattern:'..x...x.',octave:4,gain:.35}]},{from:t+16,to:t+23,fadeOut:.2});s.music({bpm:50,chords:'D',parts:[{voice:'choir',pattern:'x...............',length:16,octave:3,gain:.6}]},{from:t+23.5,to:t+30,fadeOut:2});s.bed('station_offair_hum',t,t+30,.08)}};

export default anthology({id:'set-night-signal',title:'NIGHT SIGNAL',tagline:'Transmissions received after closedown.',segments:[satellite,station,whale],
  captionStyle:{fill:'#eafcff',bg:'#05061af0',accent:C,size:30},
  card(k,title,i,u){const a=1-prog(u,2.3,2.8,'in');k.layer({alpha:a},()=>{k.bg('#02030c');const w=prog(u,0,.4,'expoOut');glow(k,[[640-w*520,300],[640+w*520,300]],C,4);k.text('TRANSMISSION '+(i+1),640,260,{size:30,font:MONO,fill:M});k.text(title,640,380,{size:52,font:MONO,fill:C,max:1100,stroke:'#02030c',width:8})})},
  finish(k){k.vignette(.5)}});
