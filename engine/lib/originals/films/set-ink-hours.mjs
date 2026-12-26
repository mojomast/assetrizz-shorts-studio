// Ink wash on rice paper: slow, quiet, mostly empty. Strokes bleed in.
import {anthology,prog,shape} from '../anthology.mjs';
import {mix,rnd,TAU} from '../cine.mjs';
const I='#1c1a18';
const paper=(k)=>{k.bg('#efe8da');for(let i=0;i<260;i++)k.line([[rnd(i)*1280,rnd(i,1)*720],[rnd(i)*1280+rnd(i,2)*30-15,rnd(i,1)*720+rnd(i,3)*6]],'#8d7c5c22',1)};
// A wet brush stroke: many soft dabs along a curve, growing with v.
const stroke=(k,pts,width,v,alpha=.8,seed=1)=>{const n=90,[a,b,c,d]=pts,at=t=>[0,1].map(j=>(1-t)**3*a[j]+3*(1-t)**2*t*b[j]+3*(1-t)*t*t*c[j]+t**3*d[j]);for(let i=0;i<n*v;i++){const t=i/n,[x,y]=at(t),w=width*(.35+Math.sin(t*Math.PI)*.75)*(.85+rnd(i,seed)*.3);k.circle(x+(rnd(i,seed+3)-.5)*w*.3,y+(rnd(i,seed+4)-.5)*w*.3,w/2,I,{alpha:alpha*.34});k.circle(x,y,w/3.4,I,{alpha:alpha*.5})}};
const blot=(k,x,y,r,alpha=.5)=>k.circle(x,y,r,k.rad(x,y,r,[0,`rgba(28,26,24,${alpha})`],[.7,`rgba(28,26,24,${alpha*.6})`],[1,'rgba(28,26,24,0)']));
const seal=(k,text,u)=>{if(u<4)return;k.rr(1110,100,76,150,6,'#b03a2e',{alpha:prog(u,4,5)});[...text].forEach((c,i)=>k.text(c,1148,142+i*40,{size:32,font:'Lora',fill:'#f6ead6',alpha:prog(u,4.3,5.3),small:true}))};

const snail={title:'A Snail Crosses the Bridge',
  lines:[[3.5,8,'The bridge is nine paces long.'],[10,14.5,'For the snail, it is a whole season.'],[17,21,'Halfway, she stops to admire the middle.'],[24,29,'No one was waiting. She arrives on time.']],
  draw(k,u){paper(k);stroke(k,[[90,500],[420,300],[860,300],[1190,500]],34,prog(u,.2,4,'inOut'),.85,2);stroke(k,[[110,560],[430,390],[850,390],[1170,560]],14,prog(u,1,4.5,'inOut'),.5,3);
    for(let i=0;i<9;i++)blot(k,160+i*40,600+Math.sin(i)*8,26,.12);
    const t=prog(u,4,29,'linear'),x=mix(150,1130,t),y=500-Math.sin(t*Math.PI)*150-18,pause=u>16&&u<22;
    const stretch=pause?0:Math.sin(u*2.4)*6;k.layer({x,y,rot:(t-.5)*56},()=>{stroke(k,[[-40,10],[-10,16],[20,14],[52+stretch,2]],17,1,1,5);blot(k,-8,-20,34,.75);for(const [r,o] of [[24,0],[15,3],[7,6]])k.arc(-8+o,-20,r,0,300,{stroke:'#efe8da',width:4});stroke(k,[[-10,-20],[14,-36],[18,-4],[-12,-8]],8,1,1,7);k.line([[46+stretch,0],[58+stretch,-24]],I,3);k.line([[40+stretch,-2],[42+stretch,-28]],I,3)});
    for(let i=0;i<14;i++){const px=(rnd(i)*1500-u*26*(1+rnd(i,1)))%1400,py=90+(rnd(i,2)*500+u*22)%520;k.ellipse((px+1400)%1400,py,9,5,'#c2566a',{alpha:prog(u,9,12)*.75})}
    seal(k,'蝸牛',u)},
  sound(s,t){s.music({bpm:56,chords:'Dm Am',parts:[{voice:'pluck',pattern:'x.....x...x.....',mode:'arp',octave:4,gain:.5},{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.3}]},{from:t,to:t+30,fadeIn:1,fadeOut:2});s.bed('water_slosh',t,t+30,.12);[1,16,25].forEach(a=>s.q('commercial_sparkle',t+a,{gain:.12,rate:.6}))}};

const heron={title:'The Heron Waits',
  lines:[[3.5,8,'The heron has not moved since morning.'],[10.5,14.5,'A fish considers him, and leaves.'],[17,21.5,'Now. The whole pond holds its breath.'],[24,29,'He has caught a leaf. He keeps his dignity.']],
  draw(k,u){paper(k);const strike=prog(u,19.5,19.9,'out')*(1-prog(u,21.5,23,'inOut'));
    for(let i=0;i<7;i++)stroke(k,[[120+i*26,560],[130+i*30,440],[150+i*24,330],[180+i*34,200+i%3*60]],9,prog(u,.3+i*.2,2.5+i*.2),.6,11+i);
    for(let i=0;i<3;i++)k.ellipse(640,540,(u*40+i*90)%270,((u*40+i*90)%270)*.18,null,{stroke:I,width:2,alpha:1-((u*40+i*90)%270)/270});
    const v=prog(u,1,4,'inOut');k.layer({x:760,y:360,alpha:v},()=>{blot(k,20,0,86,.3);stroke(k,[[-70,20],[0,-60],[70,-20],[130,50]],62,v,.8,21);
      const hx=mix(-92,-190,strike),hy=mix(-150,110,strike);stroke(k,[[-40,0],[-120,-40],[-20,-110],[hx,hy]],20,v,.9,23);blot(k,hx,hy,24,.95);k.poly([[hx-10,hy-6],[hx-118,hy+mix(16,60,strike)],[hx-6,hy+12]],I);
      k.line([[10,40],[0,110],[16,178]],I,6);k.line([[50,36],[62,110],[46,178]],I,6)});
    const fx=mix(1400,-200,prog(u,9,15,'linear'));if(u>9&&u<15)k.layer({x:fx,y:580+Math.sin(u*4)*8},()=>{stroke(k,[[0,0],[30,-18],[70,-10],[100,0]],22,1,.45,31);k.poly([[96,0],[130,-18],[130,18]],'#1c1a1877')});
    if(u>21.5){const b=prog(u,21.5,23,'inOut');k.ellipse(760+mix(-190,-92,1-b)-112,360+mix(110,-150,b)+30,34,13,'#5b7c3a')}
    seal(k,'蒼鷺',u)},
  sound(s,t){s.music({bpm:50,chords:'Am Em',parts:[{voice:'whistle',pattern:'x...............',length:14,octave:5,mode:'arp',gain:.25},{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.35}]},{from:t,to:t+17,fadeOut:.5});s.bed('wind_breeze',t,t+17,.2);s.bed('wind_breeze',t+17,t+30,.12);s.q('water_splash',t+19.8,{gain:.45});s.music({bpm:56,chords:'C',parts:[{voice:'pluck',pattern:'x...x...........',mode:'arp',octave:4,gain:.5}]},{from:t+22,to:t+30,fadeOut:2})}};

const rain={title:'Rain Comes to Visit',
  lines:[[3.5,8,'The rain arrives without calling ahead.'],[10,14.5,'The old man had hung out one shirt.'],[17,21,'He and the rain regard each other.'],[24,29,'They agree the shirt needed another wash.']],
  draw(k,u){paper(k);for(let i=0;i<4;i++)blot(k,200+i*330,140+Math.sin(i*3)*30,240,.2*prog(u,1,6));
    stroke(k,[[-40,380],[260,150],[420,330],[640,420]],40,prog(u,0,3),.45,41);stroke(k,[[520,430],[800,200],[1000,260],[1320,430]],34,prog(u,.6,3.6),.3,42);
    stroke(k,[[300,560],[560,540],[760,570],[980,550]],14,prog(u,1,3),.8,43);
    k.line([[560,370],[900,350]],I,3);k.line([[560,360],[560,550]],I,8);k.line([[900,340],[900,550]],I,8);
    const sway=Math.sin(u*1.8)*(u>4?8:2);shape(k,c=>{c.moveTo(690,362);c.lineTo(790,358);c.lineTo(830+sway,400);c.lineTo(798+sway,416);c.lineTo(784+sway,400);c.lineTo(786+sway,478);c.lineTo(694+sway,482);c.lineTo(692+sway,402);c.lineTo(674+sway,418);c.lineTo(648+sway,398);c.closePath()},`rgba(60,86,120,${mix(.45,.85,prog(u,6,14))})`);
    const m=prog(u,9,11);k.layer({x:350,y:550,alpha:m},()=>{stroke(k,[[0,0],[-20,-50],[-6,-110],[4,-130]],58,1,.85,51);blot(k,8,-160,30,.8);k.poly([[-54,-168],[8,-214],[70,-168]],I);k.line([[10,-100],[70,-70],[90,-10]],I,7)});
    const r=prog(u,4,8)*(1-.55*prog(u,23,28));for(let i=0;i<190*r;i++){const x=(rnd(i,61)*1500+u*90)%1500-80,y=(rnd(i,62)*700+u*(420+rnd(i,63)*200))%700;k.line([[x,y],[x+7,y+30]],'#1c1a1855',2)}
    seal(k,'驟雨',u)},
  sound(s,t){s.bed('rain_light',t+4,t+30,.5,{fadeIn:3});s.q('thunder_roll',t+4,{gain:.3});s.music({bpm:60,chords:'F C Dm Am',parts:[{voice:'marimba',pattern:'x.....x.........',mode:'arp',octave:4,gain:.4},{voice:'strings',pattern:'x...............',length:16,octave:3,gain:.25}]},{from:t,to:t+30,fadeIn:1,fadeOut:2})}};

export default anthology({id:'set-ink-hours',title:'THE QUIET HOURS',tagline:'Three small things, painted slowly.',segments:[snail,heron,rain],
  captionStyle:{fill:I,bg:'#efe8daee',accent:'#b03a2e',size:30},
  card(k,title,i,u){const a=1-prog(u,2,2.8,'inOut');k.layer({alpha:a},()=>{paper(k);blot(k,640,330,300,.14);stroke(k,[[300,430],[500,400],[780,460],[990,420]],16,prog(u,0,1.6),.8,71+i);k.text(title,640,366,{size:56,font:'Lora',italic:true,weight:400,fill:I,alpha:prog(u,0,.5),max:1000})})},
  finish(k){k.grain(.1);k.vignette(.3,'90,70,40')}});
