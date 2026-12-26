// Shadow puppets on a lit screen: jointed black card on rods, told as origin myths.
import {anthology,prog,shape} from '../anthology.mjs';
import {mix,rnd} from '../cine.mjs';
const S='#1d0f10';
const screen=(k,u,a='#ffd58a',b='#c2521f')=>{const f=1+Math.sin(u*11)*.02+Math.sin(u*7.3)*.015;k.bg('#170a08');k.rr(70,44,1140,540,14,k.rad(640,300,760*f,[0,a],[1,b]))};
const frame=k=>{k.rect(0,0,70,720,'#170a08');k.rect(1210,0,70,720,'#170a08');k.rect(0,584,1280,140,'#170a08');k.rect(0,0,1280,44,'#170a08');for(let x=60;x<1240;x+=80)k.circle(x,44,40,'#170a08')};
const rod=(k,x,y)=>k.line([[x,y],[x+22,600]],'#1d0f10aa',4);
const person=(k,x,y,arm=0,s=1)=>k.layer({x,y,scale:s},()=>{rod(k,0,-60);k.poly([[-46,0],[46,0],[18,-120],[-18,-120]],S);k.circle(0,-148,34,S);k.poly([[20,-152],[52,-142],[22,-134]],S);k.layer({x:14,y:-108,rot:-arm*120},()=>{k.rr(0,-9,86,18,9,S);k.circle(92,0,12,S)});k.circle(-8,-152,4,'#ffd58a')});
const cat=(k,x,y,paw=0,s=1)=>k.layer({x,y,scale:s},()=>{rod(k,0,-30);k.ellipse(0,-40,70,42,S);k.circle(62,-88,34,S);k.poly([[36,-108],[44,-146],[66,-118]],S);k.poly([[66,-118],[90,-144],[92,-104]],S);k.line([[-62,-48],[-110,-70],[-100,-130]],S,18);[-40,30].forEach(a=>k.rr(a,-12,18,30,8,S));k.layer({x:74,y:-52,rot:-paw*40},()=>k.rr(0,-9,62,18,9,S));k.circle(74,-92,6,'#ffd58a')});
const hills=k=>shape(k,c=>{c.moveTo(70,584);c.lineTo(70,500);c.bezierCurveTo(300,430,480,540,700,490);c.bezierCurveTo(900,450,1080,520,1210,470);c.lineTo(1210,584)},S);
const house=(k,x,y)=>{k.rect(x-60,y-80,120,80,S);k.poly([[x-80,y-80],[x,y-150],[x+80,y-80]],S);k.rect(x-14,y-52,28,30,'#ffd58a')};

const moon={title:'Why the Moon Has Holes',
  lines:[[3.2,7,'Long ago, the moon was perfectly smooth.'],[8,12,'It was also made of very good cheese.'],[13,17,'A woman called Ooma had a long ladder.'],[18.5,23,'“Only a taste,” said Ooma. Forty times.'],[24.5,29.3,'That is why it hides for part of the month.']],
  draw(k,u){screen(k,u,'#bfe0e8','#1f4d78');const bites=Math.floor(prog(u,18,23,'linear')*9),mx=920,my=mix(200,150,prog(u,24,27))+0;
    const away=prog(u,24,27,'inOut')*420;k.circle(mx+away,my,112,'#fff3c4');
    const H=[[-70,-20],[-20,50],[30,-55],[55,30],[-55,45],[5,0],[70,-30],[-30,-70],[20,75]];H.slice(0,bites).forEach(([a,b],i)=>k.circle(mx+away+a,my+b,14+i%3*6,'#5c8cab'));
    hills(k);house(k,240,506);const lad=prog(u,13,15,'back');k.layer({x:600,y:540,rot:35*lad},()=>{for(const a of [-26,26])k.line([[a,0],[a,-460*lad]],S,9);for(let i=1;i<11;i++)k.line([[-26,-i*40*lad],[26,-i*40*lad]],S,7)});
    if(u>13){const c=prog(u,15,18,'inOut');person(k,mix(560,790,c),mix(530,290,c),u>18&&u<23?.6+Math.sin(u*14)*.35:.2,.9)}},
  sound(s,t){s.music({bpm:76,chords:'Dm Am Bb C',parts:[{voice:'pluck',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.45},{voice:'choir',pattern:'x...............',length:16,octave:3,gain:.35}]},{from:t,to:t+30,fadeOut:1.2});[18.6,19.4,20.3,21,21.9,22.6].forEach(a=>s.q('impact_slap',t+a,{gain:.15,rate:1.8}));s.q('commercial_sparkle',t+25,{gain:.3})}};

const cups={title:'Why Cats Push Cups',
  lines:[[3.2,7,'The first cat was asked to guard the world.'],[8.5,13,'Her one task: check that gravity still works.'],[14.5,18,'People did not thank her. They shouted.'],[19.5,23.5,'Still she checks. Every cup. Every night.'],[25,29.3,'One day it will fail, and she will know.']],
  draw(k,u){screen(k,u);k.rect(330,424,560,22,S);k.rect(360,446,20,140,S);k.rect(840,446,20,140,S);
    const drops=[5.5,11,16.5,22],n=drops.filter(d=>u>d).length;
    drops.forEach((d,i)=>{const x=560+i*80;if(u<d+1.4){const f=prog(u,d,d+.9,'in'),x2=x+f*90;k.layer({x:x2+(i<n?0:0),y:404+f*170,rot:f*150},()=>{k.rr(-20,-24,40,44,8,S);k.arc(22,-2,13,20,160,{stroke:S,width:7})});if(u>d+.9)for(let j=0;j<8;j++)k.poly([[x2+(j-4)*22,576],[x2+(j-4)*22+14,560-j%3*12],[x2+(j-4)*22+24,578]],S)}});
    const next=drops.find(d=>u<d+.5)??29;cat(k,mix(380,780,prog(u,3,22,'inOut')),424,Math.max(0,Math.sin(prog(u,next-.8,next+.3,'linear')*Math.PI)),1.25);
    if(u>14&&u<19){const a=prog(u,14,15,'back');person(k,1100-a*60,584,1+Math.sin(u*16)*.1,1.5);k.text('!',1010,230,{size:110,font:'Anton',fill:S,small:true})}
    if(u>25){const f=prog(u,25,29,'inOut');k.layer({x:640,y:240-f*120,rot:f*30},()=>k.rr(-22,-24,44,48,8,S))}},
  sound(s,t){s.music({bpm:92,chords:'Em Am B7 Em',parts:[{voice:'pluck',pattern:'x..x..x.',mode:'arp',octave:4,gain:.45},{voice:'bass',pattern:'x.......',mode:'root',octave:2,gain:.4}]},{from:t,to:t+25,fadeOut:.4});[6.4,11.9,17.4,22.9].forEach(a=>s.q('impact_glass_break',t+a,{gain:.3}));s.music({bpm:60,chords:'Cmaj7',parts:[{voice:'choir',pattern:'x...............',length:16,octave:4,gain:.5}]},{from:t+25,to:t+30,fadeOut:1.5})}};

const monday={title:'Why There Are Mondays',
  lines:[[3.2,7,'At first, every day was Saturday.'],[8.5,12.5,'Nothing was ever due. Nobody minded.'],[14,18,'But a small man named Grubb liked forms.'],[19.5,23.5,'He built one day, to put them in.'],[25,29.3,'He was invited nowhere ever again.']],
  draw(k,u){const grey=prog(u,19,21,'inOut');screen(k,u,grey>.5?'#c9d0cf':'#ffd58a',grey>.5?'#3f4a52':'#c2521f');
    k.circle(250,170,64,grey>.5?'#e8eceb':'#fff1bd');hills(k);
    for(let i=0;i<4;i++){const x=300+i*150+Math.sin(u+i)*30;person(k,x+(u>25?prog(u,25,28,'in')*-900:0),500-(u<19?Math.abs(Math.sin(u*3+i*1.7))*46:0),u<19?.9+Math.sin(u*5+i)*.4:0,.75)}
    if(u>13.5){const x=mix(1300,990,prog(u,13.5,16,'out'));person(k,x,500,.1,.8);k.rect(x-106,372,70,86,S);for(let i=0;i<4;i++)k.rect(x-96,386+i*16,48,6,'#ffd58a')}
    if(u>19){const y=mix(-200,250,prog(u,19,20,'bounce'));k.rect(520,y-90,240,180,S);k.rect(536,y-40,208,114,grey>.5?'#c9d0cf':'#ffd58a');k.text('MONDAY',640,y-52,{size:36,font:'Anton',fill:'#fff1bd',weight:400});k.text('9:00',640,y+38,{size:52,font:'Anton',fill:S,weight:400,small:true})}},
  sound(s,t){s.music({bpm:126,chords:'G C D G',drums:{tamb:'x.x.x.x.',kick:'x.......x.......'},parts:[{voice:'uke',pattern:'x.xx.xx.',octave:4,gain:.45}],melody:[{voice:'whistle',notes:'B5:4 D6:4 G5:8 E6:4 D6:4 B5:8',gain:.3,loop:true}]},{from:t,to:t+19,fadeOut:.1});s.q('impact_boom',t+19.8,{gain:.5});
    s.music({bpm:70,chords:'Cm Fm G7 Cm',parts:[{voice:'organ',pattern:'x...............',length:16,octave:3,gain:.5}]},{from:t+21,to:t+30,fadeOut:1})}};

export default anthology({id:'set-lantern-tales',title:'LANTERN TALES',tagline:'How things got this way, according to shadows.',segments:[moon,cups,monday],
  captionStyle:{fill:'#ffe9b8',bg:'#170a08f0',accent:'#ffb347',size:30},
  card(k,title,i,u){const a=prog(u,2,2.8,'inOut');for(const [x,d] of [[0,-1],[640,1]]){k.layer({x:d*a*660},()=>{k.rect(x,0,640,720,'#7a1f1f');for(let j=0;j<8;j++)k.rect(x+j*84,0,30,720,'#631818')})}if(a<.4)k.text(title,640,370,{size:58,font:'Lora',italic:true,fill:'#ffe9b8',stroke:'#170a08',width:12,max:1000})},
  finish(k){frame(k);k.grain(.14);k.vignette(.45)}});
