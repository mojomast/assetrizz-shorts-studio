// Blueprint: everything is a white technical line that draws itself on, with dimensions.
import {anthology,prog,shape} from '../anthology.mjs';
import {TAU,mix} from '../cine.mjs';
const W='#e8f4ff',A='#ffd86b',MONO='Courier 10 Pitch';
const sheet=(k,fig)=>{k.bg('#123a6b');k.grid({gap:32,color:'#ffffff10'});k.grid({gap:160,color:'#ffffff26',width:2});
  k.rect(28,48,1224,520,null,{stroke:'#e8f4ff88',width:3});k.rect(920,500,332,68,'#123a6b',{stroke:W,width:2});k.text('BUREAU OF SMALL INVENTIONS',1086,528,{size:19,font:MONO,fill:W,small:true});k.text(fig,1086,554,{size:19,font:MONO,fill:A,small:true})};
const tr=(k,u,a,b,pts,c=W,w=4)=>{if(u>a)k.trace(pts,prog(u,a,b,'inOut'),c,w)};
const ring=(k,u,a,x,y,r,c=W)=>{if(u>a)k.arc(x,y,r,0,360*prog(u,a,a+.7),{stroke:c,width:4})};
const dim=(k,u,a,x1,y1,x2,y2,label)=>{if(u<a)return;const v=prog(u,a,a+.6);tr(k,u,a,a+.6,[[x1,y1],[x2,y2]],A,2);const n=Math.atan2(y2-y1,x2-x1);for(const [x,y,d] of [[x1,y1,0],[x2,y2,Math.PI]])k.line([[x+Math.cos(n+d+.4)*16,y+Math.sin(n+d+.4)*16],[x,y],[x+Math.cos(n+d-.4)*16,y+Math.sin(n+d-.4)*16]],A,2,{alpha:v});k.text(label,(x1+x2)/2,(y1+y2)/2-10,{size:22,font:MONO,fill:A,alpha:v,stroke:'#123a6b',width:8})};
const note=(k,u,a,b,text,x,y)=>{if(u<a||u>b)return;k.typed(text,x,y,{start:k.t-u+a,cps:30,size:26,font:MONO,fill:W})};
const man=(k,x,y,rot=0)=>k.layer({x,y,rot},()=>{k.circle(0,-118,20,null,{stroke:W,width:4});k.line([[0,-98],[0,-44],[-22,0]],W,4);k.line([[0,-44],[22,0]],W,4);k.line([[-30,-62],[0,-84],[30,-62]],W,4)});

const ladder={title:'A Ladder for Short Falls',
  lines:[[3.2,7,'Problem: ladders are too tall to fall off.'],[8,12,'Solution: a ladder that stops at one rung.'],[13.5,17.5,'Falls are now brief and affordable.'],[19,23,'Version two has no rungs at all.'],[24.5,29,'It is a plank. We are very proud of it.']],
  draw(k,u){sheet(k,'FIG. 1  SAFE LADDER');const v2=prog(u,19,20,'inOut');
    k.layer({alpha:1-v2},()=>{tr(k,u,3,5,[[330,540],[420,180]]);tr(k,u,3.4,5.4,[[540,540],[450,180]]);for(let i=0;i<6;i++){const y=490-i*58,x=343+i*14.5;tr(k,u,5+i*.2,5.6+i*.2,[[x,y],[870-x,y]])}
      dim(k,u,6.5,270,540,270,180,'3 m');
      if(u>9){const cut=prog(u,9,10.5,'in');tr(k,u,9,9.6,[[300,460],[580,460]],A,5);if(cut>0)k.rect(300,150,300,300*cut,'#123a6b');dim(k,u,11,610,540,610,460,'22 cm')}
      if(u>12.5){const f=prog(u,13.6,14.2,'bounce');man(k,mix(435,520,f),mix(490,540,f),f*88)}});
    k.layer({alpha:v2},()=>{tr(k,u,20,21.5,[[260,500],[900,500],[930,540],[230,540],[260,500]]);dim(k,u,22,230,556,930,556,'PLANK');if(u>24){man(k,580,500,Math.sin(u*3)*2);tr(k,u,25,26,[[700,330],[770,400],[900,240]],A,10)}})},
  sound(s,t){s.music({bpm:100,chords:'C Am Dm G',drums:{wood:'x.x.x.x.x.x.x.x.'},parts:[{voice:'chip',pattern:'x..x..x.',mode:'arp',octave:4,gain:.18},{voice:'bass',pattern:'x.......',mode:'root',octave:2,gain:.4}]},{from:t,to:t+30,fadeOut:.6});
    for(let i=0;i<6;i++)s.q('clipboard_clack',t+5+i*.2,{gain:.25});s.q('impact_crash',t+9.4,{gain:.3});s.q('impact_thud',t+14.1,{gain:.45});s.q('gameshow_correct',t+26,{gain:.4})}};

const argument={title:'The Self-Closing Argument',
  lines:[[3.2,7,'For households with one topic.'],[8,12,'A marble carries your point down the track.'],[13.5,17,'It rings a bell marked "Fair Enough".'],[18.5,22.5,'Then it returns to the start. Forever.'],[24,29,'Patent refused. We are appealing. Forever.']],
  draw(k,u){sheet(k,'FIG. 2  DISPUTE ENGINE');
    const track=[[180,170],[470,250],[470,290],[240,360],[240,400],[640,480],[900,480],[1060,420],[1060,200],[850,120],[180,120],[180,170]];
    tr(k,u,3,8,track.map(([x,y])=>[x,y+18]));
    ring(k,u,6,760,330,70);ring(k,u,6.4,760,330,18);if(u>6.4){const a=u*2.2;for(let i=0;i<8;i++){const b=a+i*TAU/8;k.line([[760+Math.cos(b)*70,330+Math.sin(b)*70],[760+Math.cos(b)*94,330+Math.sin(b)*94]],W,7)}}
    const hit=[14,23].some(h=>u>h&&u<h+.8);tr(k,u,7,8,[[880,370],[880,385],[920,385],[945,430],[855,430],[880,385]],hit?A:W);k.text('"FAIR ENOUGH"',900,465,{size:22,font:MONO,fill:hit?A:W,alpha:prog(u,8,8.6)});
    if(u>8){const len=track.slice(1).map((p,i)=>Math.hypot(p[0]-track[i][0],p[1]-track[i][1])),total=len.reduce((a,b)=>a+b,0);let d=((u-8)*total/9)%total,i=0;while(d>len[i]){d-=len[i];i++}const q=d/len[i];k.circle(mix(track[i][0],track[i+1][0],q),mix(track[i][1],track[i+1][1],q),17,A)}
    note(k,u,9,13,'"ALL I AM SAYING IS"',520,190);note(k,u,19,23,'"ALL I AM SAYING IS"',520,190);
    if(u>24){k.layer({x:600,y:300,rot:-12,scale:mix(3,1,prog(u,24,24.35,'expoOut'))},()=>{k.rr(-240,-62,480,124,10,null,{stroke:'#ff8a7a',width:8});k.text('REFUSED',0,30,{size:86,font:'Anton',fill:'#ff8a7a',weight:400})})}},
  sound(s,t){s.music({bpm:120,chords:'Em C G D',parts:[{voice:'marimba',pattern:'x.xx.x.x',mode:'arp',octave:4,gain:.3},{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.25}]},{from:t,to:t+30,fadeOut:.6});
    [14,23].forEach(a=>s.q('gameshow_correct',t+a,{gain:.35}));for(let a=9;a<24;a+=2.3)s.q('glass_clink',t+a,{gain:.2,rate:.7});s.q('impact_boom',t+24.2,{gain:.45})}};

const cat={title:'The Automatic Cat',
  lines:[[3.2,7,'All the benefits of a cat. None of the cat.'],[8,12,'It ignores you on a fifteen-minute timer.'],[13.5,17.5,'It sits on whatever you need next.'],[19,23,'The off switch is on its belly.'],[24.5,29.3,'Nobody has reached the off switch.']],
  draw(k,u){sheet(k,'FIG. 3  FELINE (SIM.)');const walk=prog(u,13,15,'inOut'),x=mix(470,760,walk),y=mix(420,370,walk);
    tr(k,u,13,14,[[650,520],[650,450],[900,450],[900,520]]);tr(k,u,14,15,[[690,450],[690,420],[860,420],[860,450]],A);
    if(u>14)k.text('TAXES',775,500,{size:24,font:MONO,fill:A});
    const flip=prog(u,19,20,'inOut');
    k.layer({x,y,sy:1-2*0,rot:flip*180},()=>{ring(k,u,3,0,0,92);ring(k,u,3.6,88,-70,54);tr(k,u,4.2,4.8,[[50,-108],[58,-158],[84,-122]]);tr(k,u,4.4,5,[[104,-122],[130,-156],[134,-102]]);
      tr(k,u,5,6,[[-86,30],[-150,10],[-166,-60+Math.sin(u*2)*20],[-130,-100+Math.sin(u*2)*30]]);
      if(u>5.6){const shut=u>8&&u<13;[[70,-76],[112,-76]].forEach(([a,b])=>shut?k.line([[a-10,b],[a+10,b]],W,4):k.circle(a,b,7,A));k.line([[78,-50],[92,-44],[106,-50]],W,3)}
      for(const s of [-1,1])for(let i=0;i<3;i++)tr(k,u,6+i*.2,6.5+i*.2,[[92+s*26,-56+i*8],[92+s*96,-68+i*18]],W,2);
      if(u>19){k.circle(0,40,16,'#ff8a7a');k.text('OFF',0,82,{size:22,font:MONO,fill:'#ff8a7a',rot:180,small:true})}});
    dim(k,u,8.4,300,540,640,540,'IGNORE ZONE');
    if(u>24){const hx=mix(1180,x+60,prog(u,24,25.5,'out'))+(u>25.6?prog(u,25.6,26,'out')*260:0);k.layer({x:hx,y:y-30},()=>{k.line([[0,0],[60,-10],[60,30],[0,20],[0,0]],W,4);k.line([[60,-10],[240,-50]],W,4);k.line([[60,30],[250,20]],W,4)});if(u>25.6)for(let i=0;i<3;i++)k.line([[x+30+i*26,y-90],[x+70+i*26,y+10]],'#ff8a7a',7)}},
  sound(s,t){s.music({bpm:84,swing:.3,chords:'Dm G7 Cmaj7 Am',parts:[{voice:'bass',pattern:'x...x...x...x...',mode:'arp',octave:2,gain:.45},{voice:'piano',pattern:'..x.....x.......',octave:4,gain:.35}],drums:{shaker:'x.x.x.x.'}},{from:t,to:t+30,fadeOut:.6});
    s.q('keyboard_typing',t+9,{gain:.2});s.q('book_drop',t+15,{gain:.4});s.q('whoosh_fast',t+25.6,{gain:.5});s.q('impact_slap',t+25.8,{gain:.45})}};

export default anthology({id:'set-patent-pending',title:'PATENT PENDING',tagline:'Inventions, explained in blue.',segments:[ladder,argument,cat],
  captionStyle:{fill:W,bg:'#08203ff0',accent:A,size:30},
  card(k,title,i,u){const a=1-prog(u,2.4,2.8,'in');k.layer({alpha:a},()=>{k.bg('#0d2c52');k.grid({gap:32,color:'#ffffff14'});k.trace([[200,220],[1080,220],[1080,440],[200,440],[200,220]],prog(u,0,1,'inOut'),W,4);k.text('APPLICATION No. '+(i+1),640,280,{size:30,font:MONO,fill:A});k.text(title,640,378,{size:58,font:MONO,fill:W,max:820})})}});
