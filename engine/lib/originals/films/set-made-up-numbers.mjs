// Clean motion infographics about completely invented data.
import {anthology,prog} from '../anthology.mjs';
import {mix,rnd,TAU} from '../cine.mjs';
const F='Inter',NAVY='#102a43',RED='#ef476f',TEAL='#06a77d',GOLD='#f4a300',BLUE='#2274d5';
const base=(k,title,u)=>{k.bg('#fbf9f4');k.rect(0,0,1280,12,RED);k.text(title,80,92,{size:40,weight:900,fill:NAVY,align:'left',max:860});k.rr(1000,58,200,44,22,NAVY);k.text('100% INVENTED',1100,87,{size:19,weight:800,fill:'#fff',small:true})};
const stat=(k,u,a,x,y,value,unit,label,color)=>{if(u<a)return;const v=prog(u,a,a+1.4,'out');k.text(Math.round(value*v)+unit,x,y,{size:96,weight:900,fill:color,align:'left',small:true});k.text(label,x,y+42,{size:24,weight:500,fill:NAVY,align:'left',alpha:prog(u,a+.3,a+.8)})};
const sock=(k,x,y,c,rot=0,s=1)=>k.layer({x,y,rot,scale:s},()=>{k.rr(-13,-34,26,44,6,c);k.rr(-13,-4,44,24,11,c);k.rect(-13,-34,26,8,'#ffffffaa')});
const donut=(k,u,a,parts,x,y,r)=>{let from=0;const v=prog(u,a,a+2,'inOut')*100;parts.forEach(([pc,c])=>{const end=Math.min(from+pc,v);if(end>from)k.arc(x,y,r,from*3.6,end*3.6,{stroke:c,width:62,cap:'butt'});from+=pc})};
const legend=(k,u,a,rows,x,y)=>rows.forEach(([text,c],i)=>{const v=prog(u,a+i*.7,a+i*.7+.5,'back');if(v<=0)return;k.circle(x,y+i*54,13*v,c);k.text(text,x+30,y+i*54+9,{size:26,weight:600,fill:NAVY,align:'left',alpha:Math.min(1,v)})});

const socks={title:'Where Left Socks Go',
  lines:[[3.2,7,'Each year a household loses fifteen socks.'],[8,12,'Ninety-one percent of them are left socks.'],[13,17,'We followed one. His name was Clive.'],[18.5,23,'The largest share simply become right socks.'],[24.5,29,'Clive is doing well. Do not contact him.']],
  draw(k,u){base(k,'Where do left socks go?',u);
    if(u<13){stat(k,u,3,90,260,15,'','socks lost per home, per year',BLUE);stat(k,u,8,90,440,91,'%','are left socks',RED);for(let i=0;i<15;i++){const v=prog(u,3+i*.12,3.8+i*.12,'bounce');if(u>3+i*.12)sock(k,620+(i%5)*120,mix(-60,200+Math.floor(i/5)*130,v),u>8&&i<14?RED:BLUE,0,1.3)}}
    else if(u<18){k.line([[140,420],[1140,420]],'#102a4333',8);const stops=['Drum','Seal','Pipe','Coast'];stops.forEach((s,i)=>{const x=160+i*320;k.circle(x,420,20,NAVY);k.text(s,x,480,{size:28,weight:700,fill:NAVY})});const d=prog(u,13,17.6,'linear')*960;sock(k,160+d,370-Math.abs(Math.sin(d/40))*24,GOLD,Math.sin(d/30)*12,1.8);k.text('CLIVE',160+d,290,{size:28,weight:900,fill:GOLD,small:true})}
    else{donut(k,u,18,[[46,TEAL],[29,GOLD],[18,BLUE],[7,RED]],360,330,150);legend(k,u,19,[['Became right socks  46%',TEAL],['Behind the radiator  29%',GOLD],['Moved in with a lid  18%',BLUE],['Seaside  7%',RED]],640,240);if(u>24){k.rr(620,460,500,80,14,'#fdeecb');sock(k,670,502,GOLD,Math.sin(u*3)*8);k.text('Clive: Seaside',720,510,{size:28,weight:700,fill:NAVY,align:'left'})}}},
  sound(s,t){s.music({bpm:112,chords:'C G Am F',drums:{kick:'x.......x.......',hat:'x.x.x.x.'},parts:[{voice:'marimba',pattern:'x.xx.x.x',mode:'arp',octave:4,gain:.4},{voice:'bass',pattern:'x...x...',mode:'root',octave:2,gain:.4}]},{from:t,to:t+30,fadeOut:.6});[3,8,18].forEach(a=>s.q('gameshow_reveal',t+a,{gain:.2}));[19,19.7,20.4,21.1].forEach(a=>s.q('commercial_pop',t+a,{gain:.3}))}};

const coffee={title:'"We Should Get Coffee"',
  lines:[[3.2,7,'It is said four billion times a year.'],[8,12,'Here is what happens to those coffees.'],[14,18,'Most never leave the sentence.'],[19.5,23.5,'Some are rescheduled into their nineties.'],[25,29.3,'Two were drunk. Both were tea.']],
  draw(k,u){base(k,'The life of “we should get coffee”',u);
    if(u<8){stat(k,u,3,390,380,4,' billion','times said, per year',BLUE)}
    else if(u<25){[['SAID',1,BLUE],['“Yes!”',.74,TEAL],['A date is named',.3,GOLD],['Rescheduled',.22,'#8a5cf6'],['Cup is touched',.012,RED]].forEach(([label,v,c],i)=>{const q=prog(u,8+i*1.4,9+i*1.4,'out'),y=140+i*84,w=Math.max(8,900*v*q);if(q<=0)return;k.rr(640-w/2,y,w,66,8,c);k.text(label,200,y+43,{size:28,weight:700,fill:NAVY,align:'left'})});
      if(u>19.5)k.text('next: 2071',1000,424,{size:36,weight:900,fill:'#8a5cf6'})}
    else{for(const [x,d] of [[470,0],[810,.6]]){const v=prog(u,25+d,25.8+d,'back');k.layer({x,y:380,scale:v},()=>{k.rr(-90,-90,180,150,[10,10,60,60],TEAL);k.arc(92,-24,42,10,170,{stroke:TEAL,width:20});k.line([[10,-90],[46,-150]],NAVY,4);k.rect(32,-172,44,40,GOLD)})}k.text('TEA',640,196,{size:80,weight:900,fill:TEAL,alpha:prog(u,26,26.6)})}},
  sound(s,t){s.music({bpm:98,swing:.2,chords:'Fmaj7 Em7 Dm7 Cmaj7',drums:{snap:'....x.......x...'},parts:[{voice:'piano',pattern:'x..x..x.',octave:4,gain:.35},{voice:'bass',pattern:'x.......x...x...',mode:'arp',octave:2,gain:.45}]},{from:t,to:t+30,fadeOut:.6});[8,9.4,10.8,12.2,13.6].forEach((a,i)=>s.q('commercial_pop',t+a,{gain:.3,rate:1.4-i*.15}));s.q('cup_set_down',t+25.4,{gain:.4});s.q('cup_set_down',t+26,{gain:.4})}};

const batteries={title:'The Drawer Battery Economy',
  lines:[[3.2,7,'Every home has a drawer of loose batteries.'],[8,12,'Nobody knows which ones are full.'],[13.5,17.5,'Confidence in any battery: record low.'],[19,23,'Traders now accept them as “probably fine”.'],[24.5,29,'The remote still does not work.']],
  draw(k,u){base(k,'Drawer Battery Index',u);
    if(u<13){k.rr(200,150,880,380,20,'#e6d3b3');k.rr(226,176,828,328,12,'#d0b98f');for(let i=0;i<34;i++){const x=280+rnd(i)*720,y=220+rnd(i,1)*240,v=prog(u,3+i*.05,3.6+i*.05,'back');k.layer({x,y,rot:rnd(i,2)*360,scale:v},()=>{k.rr(-44,-17,88,34,8,[NAVY,RED,TEAL][i%3]);k.rect(44,-7,9,14,'#999');if(u>8)k.text('?',0,10,{size:28,weight:900,fill:'#fff',small:true})})}}
    else if(u<24){const pts=Array.from({length:24},(_,i)=>[120+i*45,210+i*11+Math.sin(i*2.1)*40+(i>13?60:0)]);for(let i=0;i<5;i++)k.line([[110,180+i*80],[1170,180+i*80]],'#102a4318',2);k.trace(pts,prog(u,13,18,'linear'),RED,8);k.text('AA CONFIDENCE',130,160,{size:26,weight:800,fill:NAVY,align:'left'});
      if(u>19){k.layer({x:900,y:260,rot:-8,scale:prog(u,19,19.5,'back')},()=>{k.rr(-190,-54,380,108,12,null,{stroke:TEAL,width:8});k.text('PROBABLY FINE',0,17,{size:44,weight:900,fill:TEAL})})}}
    else{k.rr(540,140,200,400,70,NAVY);for(let i=0;i<9;i++)k.circle(590+(i%3)*50,270+Math.floor(i/3)*60,17,'#8ea2b8');const press=[25,26,26.8,27.3,27.7,28,28.3].some(a=>u>a&&u<a+.15);k.circle(640,200,28,press?'#ff8aa5':RED);[25,26,26.8,27.3,27.7,28,28.3].forEach(a=>k.ring(640,200,k.t-u+a,{color:RED,r:120}));k.text('nothing',900,330,{size:44,weight:700,italic:true,fill:'#627d98',alpha:prog(u,25.5,26)})}},
  sound(s,t){s.music({bpm:120,chords:'Am Dm E7 Am',drums:{kick:'x...x...x...x...',clap:'....x.......x...'},parts:[{voice:'acid',pattern:'x.x.xx.x',mode:'root',octave:2,gain:.3},{voice:'strings',pattern:'x...............',length:16,octave:4,gain:.2}]},{from:t,to:t+24,fadeOut:.3});s.bed('amb_office',t+24,t+30,.4);[25,26,26.8,27.3,27.7,28,28.3].forEach(a=>s.q('light_switch',t+a,{gain:.6}));s.q('gameshow_wrong',t+28.8,{gain:.35})}};

export default anthology({id:'set-made-up-numbers',title:'ENTIRELY MADE-UP NUMBERS',tagline:'Rigorous charts. No research whatsoever.',segments:[socks,coffee,batteries],
  captionStyle:{fill:'#ffffff',bg:'#102a43f2',accent:GOLD,size:30},
  card(k,title,i,u){const a=prog(u,2.3,2.8,'in');k.layer({y:-a*760},()=>{k.bg(NAVY);donut(k,u,.1,[[40,RED],[35,GOLD],[25,TEAL]],640,250,90);k.text('REPORT '+(i+1)+' · ENTIRELY INVENTED',640,430,{size:26,weight:800,fill:GOLD});k.text(title,640,500,{size:58,weight:900,fill:'#fff',max:1100})})}});
