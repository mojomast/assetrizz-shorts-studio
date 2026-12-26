// Particles and weather. All deterministic in k.t.
import {shot,TAU,clamp,mix,rnd,ease} from './shots-base.mjs';
const SRC='new, generalised from particle passes in lib/originals/films';
// Puff a cloud of overlapping circles with an outline behind them.
const cloud=(k,x,y,r,fill,line,seed)=>{const pts=Array.from({length:9},(_,i)=>{const a=i/9*TAU,d=i?r*.7:0;return [x+Math.cos(a)*d,y+Math.sin(a)*d*.8,r*(.45+rnd(i,seed)*.25)]});if(line)for(const [px,py,q] of pts)k.circle(px,py,q+6,line);for(const [px,py,q] of pts)k.circle(px,py,q,fill)};

export default [
  shot('rain','Slanting rain with splashes','opts: start, count, alpha, wind (px/s), color, floor (y of splashes).',['weather','rain','noir','particles'],'lib/originals/films/goose-noir.mjs',
    (k,{start=0,count=170,alpha=.55,wind=-260,color='#d8e6ff',floor=650}={})=>{
      const t=k.t-start;if(t<0)return;
      for(let i=0;i<count;i++){const sp=900+rnd(i,3)*400,x=((rnd(i,1)*1600+t*wind)%1600+1600)%1600-160,y=(rnd(i,2)*820+t*sp)%820-60,len=24+rnd(i,4)*34;k.line([[x,y],[x+wind/sp*len,y+len]],color,1.5+rnd(i,5),{alpha})}
      for(let i=0;i<count/5;i++){const u=(t*2.2+rnd(i,7))%1,x=rnd(i,8+Math.floor(t*2.2+rnd(i,7)))*1280,y=floor+rnd(i,9)*65;k.ellipse(x,y,4+u*20,1+u*5,null,{stroke:color,width:2,alpha:alpha*(1-u)})}
    }),
  shot('snowfall','Drifting snow in three depths','opts: start, count, wind, color.',['weather','snow','winter','particles'],SRC,
    (k,{start=0,count=220,wind=30,color='#ffffff'}={})=>{const t=k.t-start;if(t<0)return;
      for(let i=0;i<count;i++){const d=rnd(i,1),r=2+d*d*9,x=((rnd(i,2)*1360+t*wind*(.4+d)+Math.sin(t*(.6+d)+i)*24)%1360+1360)%1360-40,y=(rnd(i,3)*760+t*(40+d*110))%760-20;k.circle(x,y,r,color,{alpha:.45+d*.5})}}),
  shot('smoke-plume','Rising smoke or steam','Soft puffs rising and swelling from a point. opts: start, x, y, color, rise, spread, count, alpha.',['smoke','steam','particles','fire'],'lib/commercials/ads/real-human.mjs',
    (k,{start=0,x=640,y=640,color='#3c3a44',rise=520,spread=150,count=26,alpha=.75}={})=>{const t=k.t-start;if(t<0)return;
      for(let i=0;i<count;i++){const age=t*.32-i/count;if(age<0)continue;const u=age%1,px=x+Math.sin(u*5+i)*30*u+(rnd(i,1)-.5)*spread*u+spread*.5*u*u,py=y-u*rise,r=18+u*(70+rnd(i,2)*40);k.circle(px,py,r,k.rad(px,py,r,color,color+'00'),{alpha:alpha*(1-u)*Math.min(1,u*8)})}},3.5),
  shot('spark-shower','Electrical spark shower','Bursts of hot streaks with gravity and a flash. opts: start, x, y, rate (bursts/s), dur, color, power.',['sparks','electric','particles','malfunction'],SRC,
    (k,{start=0,x=640,y=240,rate=2,dur=1e9,color='#ffd23f',power=520}={})=>{const t=k.t-start;if(t<0||t>dur)return;
      for(let b=Math.max(0,Math.floor(t*rate)-2);b<=Math.floor(t*rate);b++){const u=t-b/rate;if(u<0||u>.9)continue;
        if(u<.15)k.circle(x,y,160,k.rad(x,y,160,'#ffffff',color+'00'),{alpha:1-u/.15});
        for(let i=0;i<34;i++){const a=rnd(i,b)*TAU,v=power*(.3+rnd(i,b+1)*.7),at=q=>[x+Math.cos(a)*v*q,y+Math.sin(a)*v*q*.7+700*q*q];k.line([at(Math.max(0,u-.05)),at(u)],i%3?color:'#ffffff',4*(1-u),{alpha:clamp((.9-u)*3)})}}},1.6),
  shot('cartoon-boom','Cartoon explosion','Flash, spiky star, ball of puffs, shock ring, flying bits and a sound word. No gore. opts: start, x, y, size, word, bits (colour list).',['explosion','boom','impact','particles'],SRC,
    (k,{start=1,x=640,y=350,size=1,word='KABLOOIE',bits=['#3a2012','#e8b63f','#8a8f9c']}={})=>{const u=k.t-start;if(u<0||u>2.2)return;const g=ease.out(clamp(u/.45)),fade=1-clamp((u-1.2)/1);
      k.layer({x,y,scale:size},()=>{
        if(u<.2)k.circle(0,0,900,'#fff6c8',{alpha:1-u/.2});
        k.layer({alpha:fade},()=>{k.star(0,0,330*g,'#ff6a2a',{points:13,inner:.66,rot:u*14});k.star(0,0,250*g,'#ffd23f',{points:11,inner:.62,rot:-u*20});
          cloud(k,0,-u*50,170*g,'#f4ece0','#3a2a30',4)});
        k.ring(0,0,start,{color:'#ffffff',r:600,dur:.7,width:30});
        for(let i=0;i<30;i++){const a=rnd(i,1)*TAU,v=300+rnd(i,2)*600;k.layer({x:Math.cos(a)*v*u,y:Math.sin(a)*v*u*.7+600*u*u,rot:u*600*(rnd(i,3)-.5),alpha:fade},()=>k.rect(-14,-6,28,12,bits[i%bits.length]))}
        if(word&&u>.12)k.text(word,0,30-u*30,{size:120,font:'Anton',weight:400,fill:'#e8322a',stroke:'#ffffff',width:16,scale:ease.back(clamp((u-.12)/.3)),rot:-7,alpha:fade,max:560})});},1.5),
  shot('fireworks','Fireworks display','Rockets rise and burst on a loop. opts: start, count, every (s), colors, sky (fill, null to overlay).',['fireworks','celebration','particles','finale'],SRC,
    (k,{start=0,count=12,every=.55,colors=['#ff5d8a','#ffd23f','#5df2c8','#6aa8ff','#c77dff'],sky='#0b0f2a'}={})=>{const t=k.t-start;if(t<0)return;if(sky)k.bg(sky);
      for(let i=0;i<count;i++){const u=t-i*every;if(u<0||u>2.4)continue;const x=200+rnd(i,1)*880,y=120+rnd(i,2)*220,col=colors[i%colors.length];
        if(u<.6){const q=ease.out(u/.6);k.line([[x,mix(740,y,Math.max(0,q-.1))],[x,mix(740,y,q)]],col,5);continue}
        const v=u-.6,r=230*(1-Math.exp(-v*4));for(let j=0;j<40;j++){const a=j/40*TAU,m=j%2?1:.6,px=x+Math.cos(a)*r*m,py=y+Math.sin(a)*r*m+80*v*v;k.line([[x+Math.cos(a)*r*m*.82,y+Math.sin(a)*r*m*.82+70*v*v],[px,py]],col,4,{alpha:clamp(1.6-v)})}
        if(v<.2)k.circle(x,y,120,k.rad(x,y,120,'#ffffff',col+'00'),{alpha:1-v*5})}},2.6),
  shot('speed-lines','Manga speed lines','Flickering radial or sideways lines for charges and reveals. Draw your shot first. opts: start, end, x, y, mode=radial|side, color, count.',['speed','action','anime','overlay'],SRC,
    (k,{start=0,end=1e9,x=640,y=360,mode='radial',color='#ffffff',count=80}={})=>{if(k.t<start||k.t>end)return;const f=Math.floor(k.t*12);
      for(let i=0;i<count;i++){if(mode==='side'){const yy=rnd(i,f%7)*720,xx=(rnd(i,9)*1800-k.t*2600)%1800;k.rect(((xx+1800)%1800)-300,yy,140+rnd(i,2)*320,1.5+rnd(i,3)*4,color,{alpha:.7})}
        else{const a=rnd(i,f%5+1)*TAU,r=300+rnd(i,f%3+4)*220,w=.004+rnd(i,7)*.012;k.poly([[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a-w)*1100,y+Math.sin(a-w)*1100],[x+Math.cos(a+w)*1100,y+Math.sin(a+w)*1100]],color,{alpha:.8})}}}),
  shot('confetti-rain','Continuous confetti and streamers','Endless falling confetti (the kit only does one burst). opts: start, count, colors.',['confetti','celebration','particles','finale'],SRC,
    (k,{start=0,count=150,colors=['#ff5d5d','#ffd23f','#3ddc97','#4aa3ff','#c77dff']}={})=>{const t=k.t-start;if(t<0)return;
      for(let i=0;i<count;i++){const y=t*(160+rnd(i,2)*220)-rnd(i,1)*400;if(y<-30)continue;const yy=(y+30)%780-30;
        k.layer({x:rnd(i,3)*1280+Math.sin(t*2+i)*30,y:yy,rot:i*47+t*200*(rnd(i,4)-.5),sy:Math.cos(t*7+i)},()=>k.rect(-8,-5,16,i%9?10:46,colors[i%colors.length]))}}),
  shot('lint-motes','Floating dust motes and light','Slow glinting motes for museums, vaults and solemn moments. opts: start, count, color, drift.',['dust','atmosphere','particles','light'],SRC,
    (k,{start=0,count=90,color='#ffe9b0',drift=14}={})=>{const t=k.t-start;if(t<0)return;
      for(let i=0;i<count;i++){const x=((rnd(i,1)*1340+t*drift*(rnd(i,4)-.3)+Math.sin(t*.7+i)*20)%1340+1340)%1340-30,y=((rnd(i,2)*760-t*drift*rnd(i,5))%760+760)%760-20,r=3+rnd(i,3)*9;k.circle(x,y,r,k.rad(x,y,r,color,color+'00'),{alpha:.45+.45*Math.sin(t*2+i)**2})}})
];
