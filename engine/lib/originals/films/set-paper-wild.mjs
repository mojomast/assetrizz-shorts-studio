// Cut paper with hard drop shadows: a nature documentary about things that are not nature.
import {anthology,prog,shape} from '../anthology.mjs';
import {mix,rnd} from '../cine.mjs';
const SH=[7,9,4,'#3b2a1a55'];
const paper=(k,fn,o={})=>k.layer({shadow:SH,...o},fn);
const sky=(k,top,hill,hill2)=>{k.bg(top);
  paper(k,()=>shape(k,c=>{c.moveTo(-40,470);c.bezierCurveTo(260,340,520,520,800,420);c.bezierCurveTo(1010,350,1200,430,1330,390);c.lineTo(1330,760);c.lineTo(-40,760)},hill));
  paper(k,()=>shape(k,c=>{c.moveTo(-40,560);c.bezierCurveTo(300,480,600,620,900,540);c.bezierCurveTo(1100,490,1230,560,1330,540);c.lineTo(1330,760);c.lineTo(-40,760)},hill2))};
const eye=(k,x,y)=>{k.circle(x,y,9,'#fffaf0');k.circle(x+2,y+1,4.5,'#2a2118')};

const umbrella=(k,x,y,s,colour,flap)=>paper(k,()=>{
  k.line([[0,0],[0,70],[14,80]],'#4a3426',7);
  shape(k,c=>{const w=80+flap*14,h=56-flap*18;c.moveTo(-w,6);c.bezierCurveTo(-w,-h,w,-h,w,6);for(let i=3;i>-3;i--)c.quadraticCurveTo(w*(i-.5)/3,-12,w*(i-1)/3,6)},colour);
  eye(k,-16,-16);eye(k,14,-16)},{x,y,scale:s});
const chair=(k,x,y,s,recline)=>paper(k,()=>{
  k.line([[0,0],[0,52]],'#55606b',14);k.line([[-62,78],[0,52],[62,78]],'#55606b',12);[-62,0,62].forEach(a=>k.circle(a,a?82:66,11,'#2f343a'));
  k.rr(-70,-14,140,30,12,'#c4553d');k.layer({x:-58,y:-10,rot:-recline*55},()=>{k.rr(-22,-132,44,128,20,'#d9684d');eye(k,-6,-96);eye(k,14,-96)})},{x,y,scale:s});
const cone=(k,x,y,s,tilt,bow)=>paper(k,()=>{
  k.layer({rot:tilt},()=>{k.poly([[-52,0],[52,0],[14,-156],[-14,-156]],'#ee7a24');k.poly([[-37,-44],[37,-44],[29,-76],[-29,-76]],'#fff3df');eye(k,-9,-112);eye(k,12,-112);if(bow)k.poly([[-24,-168],[0,-152],[24,-168],[24,-138],[0,-152],[-24,-138]],'#d43d6b')});
  k.rr(-70,-6,140,18,6,'#b85a16')},{x,y,scale:s});

const migration={title:'The Umbrella Migration',
  lines:[[3.2,7,'Every autumn, the umbrellas leave.'],[7.6,12,'Nobody has ever seen one buy a ticket.'],[13,17,'The oldest goes first. She has a bent rib.'],[18,22,'They lose one in four on café chairs.'],[23.5,29,'In spring they return. Never to their owner.']],
  draw(k,u){const dusk=prog(u,18,30,'inOut');sky(k,dusk>.5?'#e9a46a':'#9fcbd9','#d59a4e','#8f6a3f');
    paper(k,()=>k.circle(1040,150,70,'#ffe08a'));
    for(let i=0;i<6;i++)paper(k,()=>{[-50,0,50].forEach((a,j)=>k.circle(a,j===1?-18:0,44,'#fbf4e6'))},{x:((i*260+u*22*(1+i%3*.3))%1600)-160,y:90+i%3*70,scale:.8+i%2*.3});
    const cols=['#c9404a','#2f6f8f','#e2b23a','#6c4a8a','#3d8a5e','#d9684d','#30425a'];
    cols.forEach((c,i)=>{const lost=i===5&&u>18,x=-200+u*66-i*105+(i?0:40),y=230+i%3*80+Math.sin(u*2.2+i)*22;
      if(lost){const f=prog(u,18,22,'in');umbrella(k,-200+18*66-525,y+f*250,.85,c,0)}else umbrella(k,x,y,i?.85:1.15,c,Math.sin(u*7+i*2)*.5+.5)});
    if(u>17){paper(k,()=>{k.rr(-60,-10,120,16,6,'#7a5232');k.line([[-48,4],[-54,90]],'#4a3426',9);k.line([[48,4],[54,90]],'#4a3426',9);k.line([[-52,-6],[-66,-110]],'#4a3426',9);k.rr(-92,-120,54,62,8,'#7a5232')},{x:330+prog(u,17,18.5)*0,y:505,alpha:prog(u,17,18)})}},
  sound(s,t){s.music({bpm:92,chords:'F Dm Bb C',parts:[{voice:'marimba',pattern:'x.x.x.x.x.x.x.x.',mode:'arp',octave:4,gain:.35},{voice:'strings',pattern:'x...............',length:16,octave:3,gain:.3}],melody:[{voice:'whistle',notes:'A5:6 C6:2 F5:8 -:4 D5:4 F5:4 Bb5:12 -:8',gain:.3,loop:true}]},{from:t,to:t+30,fadeOut:1});
    s.bed('wind_breeze',t,t+30,.2);[5,9,15,25].forEach(a=>s.q('fabric_rustle',t+a,{gain:.4}));s.q('cup_set_down',t+19,{gain:.5})}};

const hibernation={title:'The Office Chair in Winter',
  lines:[[3.2,7.5,'When the heating goes off, the chair prepares.'],[8.5,12.5,'It gathers crumbs. It lowers itself.'],[14,18,'Its heart slows to one squeak a minute.'],[20,24,'Do not sit. You will not be forgiven.'],[25.5,29.3,'In March it wakes, one notch too low.']],
  draw(k,u){const night=prog(u,8,13,'inOut'),spring=prog(u,24,26);sky(k,spring>.5?'#b9dcc8':night>.5?'#35466b':'#c7b7d6',spring>.5?'#86b15f':'#dfe6ee',spring>.5?'#5d8f4a':'#f4f7fa');
    paper(k,()=>k.circle(200,140,56,spring>.5?'#ffe08a':'#e8eefc'));
    const sink=prog(u,9,13,'inOut')*34-prog(u,26,27,'back')*14;
    for(let i=0;i<9;i++){const a=prog(u,8+i*.35,9+i*.35,'bounce');if(u>8+i*.35&&spring<.5)paper(k,()=>k.poly([[-8,0],[6,-9],[11,6],[-2,11]],'#d8a75c'),{x:520+i*30,y:mix(150,600+i%3*8,a)})}
    chair(k,640,470+sink,1.5,prog(u,12,15,'inOut')-prog(u,26,27));
    if(spring<.5)for(let i=0;i<70;i++)k.circle((rnd(i)*1280+Math.sin(u+i)*30)%1280,(rnd(i,1)*760+u*(30+rnd(i,2)*40))%760-20,3+rnd(i,3)*4,'#fffdf8',{alpha:night});
    if(u>15&&u<24)['z','z','z'].forEach((z,i)=>k.text(z,720+i*44,240-i*40+Math.sin(u*2+i)*8,{size:40+i*14,fill:'#fff6e0',font:'Lora',small:true}));
    if(spring>.5)for(let i=0;i<14;i++)paper(k,()=>{for(let j=0;j<5;j++)k.circle(Math.cos(j*1.26)*12,Math.sin(j*1.26)*12,9,i%2?'#f2a7bd':'#fff1c2');k.circle(0,0,7,'#e2942d')},{x:60+i*92,y:590+i%3*24,scale:prog(u,25+i*.1,25.6+i*.1,'back')})},
  sound(s,t){s.music({bpm:64,chords:'Am F C G',parts:[{voice:'bell',pattern:'x.......x.......',mode:'arp',octave:5,gain:.3},{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.45}]},{from:t,to:t+25,fadeOut:1.5});
    s.music({bpm:112,chords:'C F G C',parts:[{voice:'pluck',pattern:'x.x.x.x.',mode:'arp',octave:5,gain:.5},{voice:'bass',pattern:'x...x...',mode:'root',octave:2,gain:.4}]},{from:t+25,to:t+30,fadeOut:.5});
    s.bed('wind_storm',t+8,t+24,.12);[10,11.5].forEach(a=>s.q('chair_scrape',t+a,{gain:.4}));[16,19.5,23].forEach(a=>s.q('door_open_creak',t+a,{gain:.25,rate:1.6}))}};

const cones={title:'Cones in Love',
  lines:[[3.2,7,'The male cone has one move: standing there.'],[8,12,'He has been standing there since July.'],[13,17,'A rival arrives. He is slightly taller.'],[18.5,23,'The female chooses whoever is nearest a hole.'],[24.5,29.2,'By morning, there are eleven small cones.']],
  draw(k,u){sky(k,u>23?'#f5c9a0':'#aee0e6','#6f7682','#545a66');
    for(let i=0;i<8;i++)paper(k,()=>k.rect(-46,-7,92,14,'#f2d44b'),{x:((i*190-u*0)%1500),y:640});
    paper(k,()=>k.ellipse(0,0,86,22,'#23262c'),{x:770,y:575});
    const lean=prog(u,19,20,'back');
    cone(k,330,560,1.3,Math.sin(u*1.2)*1.5,false);
    cone(k,mix(590,690,lean),560,1.15,-Math.sin(u*2)*3+lean*7,true);
    if(u>13)cone(k,mix(1420,940,prog(u,13,15.5,'out')),560,1.5,u<15.5?Math.sin(u*18)*9:0,false);
    if(u>19.5&&u<23.5)for(let i=0;i<4;i++){const a=(u*.5+i/4)%1;paper(k,()=>shape(k,c=>{c.moveTo(0,8);c.bezierCurveTo(-26,-12,-6,-30,0,-12);c.bezierCurveTo(6,-30,26,-12,0,8)},'#d43d6b'),{x:830+Math.sin(a*7+i)*30,y:380-a*180,alpha:1-a})}
    if(u>24)for(let i=0;i<11;i++)cone(k,160+i*96,592+i%2*18,.34*prog(u,24.3+i*.18,24.8+i*.18,'back'),Math.sin(u*6+i)*6,false)},
  sound(s,t){s.music({bpm:104,swing:.25,chords:'G Em C D',drums:{snap:'....x.......x...'},parts:[{voice:'bass',pattern:'x..x..x...x.x...',mode:'arp',octave:2,gain:.45},{voice:'uke',pattern:'..x...x...x...x.',octave:4,gain:.35}],melody:[{voice:'piano',notes:'B4:4 D5:4 G5:6 F#5:2 E5:8 -:8 C5:4 E5:4 A4:8 -:16',gain:.4,loop:true}]},{from:t,to:t+30,fadeOut:.8});
    s.q('impact_thud',t+15.5,{gain:.45});s.q('music_romantic_swell',t+19,{gain:.4});for(let i=0;i<11;i++)s.q('commercial_pop',t+24.3+i*.18,{gain:.3,rate:1+i*.05})}};

export default anthology({id:'set-paper-wild',title:'PAPER WILD',tagline:'Nature, cut out of card.',segments:[migration,hibernation,cones],
  captionStyle:{fill:'#2a2118',bg:'#f8ecd4f2',accent:'#a5432e',size:30},
  card(k,title,i,u){const a=1-prog(u,2.3,2.8,'in');paper(k,()=>{k.poly([[-420,-90],[410,-104],[428,84],[-408,96]],'#f8ecd4');k.text('PAPER WILD',0,-34,{size:24,weight:800,tracking:8,fill:'#a5432e',small:true});k.text(title,0,44,{size:54,font:'Lora',fill:'#2a2118',max:780})},{x:640-(1-a)*900,y:300,rot:-2})}});
