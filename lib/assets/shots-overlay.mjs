// Screen furniture: tickers, HUDs, plans, bubbles, windows.
import {shot,demo,TAU,clamp,mix,rnd,ease} from './shots-base.mjs';
const MONO='Courier 10 Pitch';

export default [
  shot('news-ticker','Breaking-news lower third and crawl','LIVE bug, headline strap and endless crawl. opts: start, headline, kicker, items=[..], speed, color.',['news','ticker','lower third','broadcast'],'new, after lib/originals/films/big-honk.mjs newsreel and welcome-back',
    (k,{start=0,headline='LOCAL MAN HAS PLAN',kicker='BREAKING',items=['Experts advise against it','Plan now has a second part','Weather: yes'],speed=150,color='#d8232a'}={})=>{
      if(k.t<start)return;const u=k.p(start,start+.4,'expoOut');
      k.layer({y:(1-u)*260},()=>{
        const kw=k.measure(kicker,{size:28,font:'Anton',weight:400})+40;k.rect(60,532,kw,48,color);k.text(kicker,60+kw/2,567,{size:28,font:'Anton',weight:400});
        k.rect(60,580,1160,70,'#ffffff');k.text(headline,82,630,{size:46,font:'Anton',weight:400,fill:'#14161c',align:'left',max:1120});
        k.rect(0,662,1280,44,'#14161c');const line=items.join('   ◆   ')+'   ◆   ',w=Math.max(200,k.measure(line,{size:24})),off=((k.t-start)*speed)%w;
        for(let x=170-off;x<1280;x+=w)k.text(line,x,692,{size:24,align:'left',quiet:true,small:true});
        k.rect(0,662,160,44,color);k.text('RTV NEWS',80,692,{size:22,font:'Anton',weight:400,quiet:true});});
      k.rr(1130,26,110,40,6,color);if(Math.floor(k.t*1.5)%2===0)k.circle(1152,46,8,'#fff');k.text('LIVE',1196,55,{size:24,font:'Anton',weight:400,quiet:true});
    }),
  shot('value-ticker','Runaway counter ticker','Split-flap money strip whose value leaps through steps, with a stair chart. opts: start, label, prefix, steps=[[t,value]] relative, y.',['ticker','counter','money','odometer'],'lib/commercials/ads/pivotly.mjs',
    (k,{start=0,label='VALUATION',prefix='$',steps=[[0,11],[1,2400],[2,96000],[3,42000000]],y=560}={})=>{
      if(k.t<start)return;const t=k.t-start;let i=0;while(i+1<steps.length&&t>=steps[i+1][0])i++;const [at,v1]=steps[i],v0=i?steps[i-1][1]:0,u=ease.out(clamp((t-at)/.6)),value=Math.round(mix(v0,v1,u));
      const s=prefix+String(value).replace(/\B(?=(\d{3})+$)/g,','),hit=Math.exp(-(t-at)*7);
      k.rect(0,y,1280,96,'#111111');k.text(label,40,y+60,{size:29,font:'Anton',weight:400,fill:'#ffd23f',align:'left'});
      let x=262;for(const c of s){const w=c===','?18:44;if(c!==',')k.rect(x,y+14,w-3,66,'#2a2a2a');k.text(c,x+(w-3)/2,y+70,{size:58,font:'Anton',weight:400,quiet:true,scale:1+hit*.12});if(c!==',')k.rect(x,y+46,w-3,2.5,'#111');x+=w}
      for(let j=0;j<9;j++){const h=8+j*7.4;k.rect(950+j*33,y+84-h,27,h,j<=(i+u)/steps.length*9-.5?(j===8?'#ff3d6e':'#ffd23f'):'#333333')}
    },2.4),
  shot('loop-counter','Rolling odometer badge','Corner counter whose digits roll to each new number (loops, attempts, days). opts: label, steps=[[t,n]], x, y, color.',['counter','time loop','overlay','odometer'],'lib/originals/films/welcome-back.mjs',
    (k,{label='LOOP',steps=[[0,1],[1.8,2],[3,47],[4.2,4113]],x=1036,y=20,color='#ffb52e'}={})=>{
      let i=0;while(i+1<steps.length&&k.t>=steps[i+1][0])i++;const [since,n]=steps[i],u=clamp((k.t-since)/.35),prev=i?steps[i-1][1]:n,pad=v=>String(v).padStart(4,'0'),dy=(1-ease.out(u))*54;
      k.rr(x,y,222,84,10,'#07060ae6',{stroke:color,width:2});k.text(label,x+16,y+52,{size:22,weight:800,align:'left',quiet:true});
      k.layer({clip:[x+86,y+8,126,66]},()=>{const o={size:40,font:MONO,fill:color,quiet:true};if(u<1&&prev!==n)k.text(pad(prev),x+149,y+dy,{...o});k.text(pad(n),x+149,y+54+(prev!==n?dy:0),o)});
    },2),
  shot('camcorder-hud','Consumer camcorder overlay','Viewfinder corners, blinking REC, date stamp, battery that drains, optional night mode and warning. Call after the picture. opts: start, date, time, night, warn, battery=[start,drainSeconds].',['camcorder','found footage','hud','overlay'],'lib/originals/films/tape-four.mjs',
    (k,{start=0,date='JUN 14 2009',time='PM 7:42',night=false,warn,battery=[0,60]}={})=>{
      if(k.t<start)return;const fill=night?'#c8ffd0':'#ffffff',o={size:30,font:MONO,fill,quiet:true,stroke:'#000000',width:4};
      for(const [x,y,dx,dy] of [[60,50,1,1],[1220,50,-1,1],[60,670,1,-1],[1220,670,-1,-1]])k.line([[x,y+dy*60],[x,y],[x+dx*60,y]],fill,5);
      if(Math.floor(k.t*1.4)%2===0)k.circle(100,90,11,'#ff4438');k.text('REC',122,101,{...o,align:'left'});k.text(night?'0LUX NIGHTSHOT':'SP ▶',1180,101,{...o,align:'right'});
      k.text(date,96,590,{...o,align:'left'});k.text(time,96,630,{...o,align:'left'});
      const lv=1-clamp((k.t-battery[0])/battery[1]);k.rr(1100,600,70,30,3,null,{stroke:fill,width:3});k.rect(1171,608,6,14,fill);k.rect(1106,606,58*lv,18,lv>.25?fill:'#ff4438');
      k.line([[610,360],[670,360]],fill,2,{alpha:.6});k.line([[640,330],[640,390]],fill,2,{alpha:.6});
      if(warn)k.text(warn,640,150,{...o,size:26,fill:'#ffd23f'});
    }),
  shot('cctv-overlay','Security-camera treatment','Green night grade, scanlines, grain, 4:3 pillarbox, camera name and running clock. Call after the picture. opts: start, name, night=true.',['security','cctv','surveillance','overlay'],'lib/originals/films/tape-four.mjs',
    (k,{start=0,name='CAM 3  LOADING DOCK',night=true}={})=>{
      if(k.t<start)return;if(night)k.grade('nightVision',.6);k.scanlines(.28);k.grain(.2);k.letterbox(4/3);
      const s=Math.floor(k.t)+1372,p=n=>String(n).padStart(2,'0');k.text(name,190,56,{size:28,font:MONO,fill:'#e8fff0',align:'left',stroke:'#000',width:5});
      k.text(`02:${p(Math.floor(s/60)%60)}:${p(s%60)}:${p(Math.floor(k.t*24)%24)}`,1090,56,{size:28,font:MONO,fill:'#e8fff0',align:'right',stroke:'#000',width:5,quiet:true});
    }),
  shot('blueprint-plan','Blueprint heist plan','Grid paper, walls drawing themselves, rooms labelled and dashed routes with lettered counters. opts: start, title, walls=[[pts]], rooms=[[text,x,y]], routes=[[pts,label,color,at,dur]].',['blueprint','plan','heist','diagram'],'lib/originals/films/the-ham-job.mjs',
    (k,{start=0,title='THE PLAN',walls=[[[180,130],[1100,130],[1100,580],[180,580],[180,130]],[[480,130],[480,320]],[[480,420],[480,580]],[[820,130],[820,290]],[[820,400],[820,580]]],rooms=[['DOOR',330,180],['THE ITEM',650,180],['GOOSE',960,180]],routes=[[[[90,360],[480,370],[640,330]],'M','#ffffff',.8,1.6],[[[90,500],[480,370],[900,250]],'K','#ffe066',1.8,1.6]]}={})=>{
      if(k.t<start)return;const t=k.t-start,ink='#cfe6ff';k.bg('#174173');k.grid({gap:40,color:'#ffffff14'});k.grid({gap:200,color:'#ffffff2a',width:2});
      walls.forEach((w,i)=>k.trace(w,k.p(start+i*.15,start+i*.15+1,'inOut'),ink,6));
      for(const [s,x,y] of rooms)k.text(s,x,y,{size:28,font:MONO,fill:ink,alpha:k.p(start+1,start+1.5)});
      for(const [pts,label,col,at,dur] of routes){if(t<at)continue;const [x,y]=k.trace(pts,k.p(start+at,start+at+dur,'inOut'),col,7,{dash:[18,12]});k.circle(x,y,27,col,{stroke:'#ffffff',width:4});k.text(label,x,y+11,{size:30,font:'Anton',weight:400,fill:'#10243f',quiet:true})}
      k.rr(40,34,330,62,6,'#0d2b50',{stroke:ink,width:3});k.text(title,205,78,{size:38,font:'Anton',weight:400,fill:ink,max:300});
    },3),
  shot('thought-bubble','Thought bubble with a picture','Cloud bubble with trailing puffs that shows a mini scene. opts: start, end, x, y (cloud centre), from=[x,y] (thinker head), inner(k) drawn around 0,0 in a 360x220 space, text.',['thought','bubble','dream','overlay'],'new, after comic staging in the Originals',
    (k,{start=0,end=1e9,x=780,y=240,from=[380,560],inner,text='...ham.'}={})=>{
      const u=k.inOut(start,end,.5,.25);if(u<=0)return;const o={stroke:'#1b2229',width:5};
      [.12,.34,.56].forEach((q,i)=>{if(k.t>start+i*.12)k.circle(mix(from[0],x,q),mix(from[1],y,q),12+i*10,'#ffffff',o)});
      k.layer({x,y:y+5*k.wave(.5),scale:u},()=>{
        for(const pass of [o,{}])for(let i=0;i<14;i++){const a=i/14*TAU;k.circle(Math.cos(a)*190,Math.sin(a)*110,64,'#ffffff',pass)}
        k.ellipse(0,0,210,130,'#ffffff');
        k.layer({clip:c=>c.ellipse(0,0,215,135,0,0,TAU)},()=>{if(inner)inner(k);else{k.ellipse(0,0,100,66,'#e8849a',{stroke:'#1b2229',width:6});k.circle(30,-10,26,'#fff2e0',{stroke:'#1b2229',width:5})}
          if(text)k.text(text,0,112,{size:38,font:'Lora',italic:true,fill:'#1b2229'})})});
    }),
  shot('comic-balloon','Comic speech / shout balloon','Hand-drawn speech balloon or jagged shout with a tail to the speaker. opts: start, end, text, x, y, tail=[x,y], shout, size, maxWidth.',['speech','bubble','comic','shout'],'new, companion to kit chat bubbles',
    (k,{start=0,end=1e9,text='I HAVE A PLAN!',x=640,y=250,tail=[520,520],shout=true,size=58,maxWidth=520}={})=>{
      const u=k.inOut(start,end,.3,.15);if(u<=0)return;const s={size,font:'Anton',weight:400},rows=k.wrap(text,maxWidth,s),w=Math.max(...rows.map(r=>k.measure(r,s))),rx=w/2+70,ry=rows.length*size*.62+55,o={stroke:'#1b2229',width:6};
      k.layer({x,y,scale:u,rot:shout?k.wave(6)*1.2:0},()=>{const tx=tail[0]-x,ty=tail[1]-y,a=Math.atan2(ty,tx);
        k.poly([[Math.cos(a-.5)*rx*.6,Math.sin(a-.5)*ry*.6],[tx,ty],[Math.cos(a+.5)*rx*.6,Math.sin(a+.5)*ry*.6]],'#ffffff',o);
        if(shout)k.poly(Array.from({length:36},(_,i)=>{const q=i/36*TAU,m=i%2?1:1.28+rnd(i,3)*.12;return [Math.cos(q)*rx*m,Math.sin(q)*ry*m]}),'#ffffff',o);else k.ellipse(0,0,rx*1.08,ry*1.1,'#ffffff',o);
        rows.forEach((r,i)=>k.text(r,0,(i-(rows.length-1)/2)*size*1.1+size*.35,{...s,fill:'#1b2229'}))});
    }),
  shot('popup-storm','Cascade of error windows','Desktop windows popping up faster and faster. opts: start, count, messages=[..], title, button, seed.',['ui','window','computer','error','escalation'],'new, built on kit window/button (see lib/commercials/ads)',
    (k,{start=0,count=14,messages=['Are you sure?','Plan.exe has a plan','Goose detected','Please stop'],title='NOTICE',button='OK',seed=1}={})=>{
      for(let i=0;i<count;i++){const at=start+2.4*(1-(1-i/count)**2);if(k.t<at)continue;const x=60+rnd(i,seed)*780,y=40+rnd(i,seed+1)*440;
        k.layer({x:x+190,y:y+100,scale:ease.back(clamp((k.t-at)/.25))},()=>k.window(-190,-100,380,200,title,()=>{k.circle(52,52,24,'#ffb52e');k.text('!',52,64,{size:34,font:'Anton',weight:400,quiet:true});
          k.text(messages[i%messages.length],226,62,{size:24,fill:'#14161c',max:270,quiet:i<count-1});k.button(190,120,120,42,button,{size:20})}))}
    },2.6),
  shot('sing-along','Bouncing-ball sing-along','Lyric bar with a ball landing on each syllable and words filling with colour. opts: syllables=[[t,text,joinNext]], end, y, color.',['lyrics','karaoke','musical','captions'],'lib/originals/films/i-agree.mjs',
    (k,{syllables=[[.5,'We'],[1,'did'],[1.5,'not'],[2,'read',false],[2.8,'the'],[3.3,'terms']],end=4.5,y=650,color='#ffd23f'}={})=>{
      const first=syllables[0][0];if(k.t<first-.5||k.t>end)return;const st={size:42,font:'Gelasio',weight:700,italic:true};let str='';
      const marks=syllables.map(([,text,join])=>{const a=str.length;str+=text;const b=str.length;if(!join)str+=' ';return [a,b]});str=str.trim();
      const w=k.measure(str,st),x0=640-w/2;k.rr(x0-36,y-48,w+72,70,35,'#12061fd8',{stroke:color,width:3});k.text(str,x0,y,{...st,align:'left'});
      let cur=-1;syllables.forEach((q,i)=>{if(k.t>=q[0])cur=i});
      if(cur>=0){k.layer({clip:[0,y-60,x0+k.measure(str.slice(0,marks[cur][1]),st)+2,90]},()=>k.text(str,x0,y,{...st,fill:color,align:'left',quiet:true}))}
      const cx=i=>x0+(k.measure(str.slice(0,marks[i][0]),st)+k.measure(str.slice(0,marks[i][1]),st))/2,nx=Math.min(cur+1,syllables.length-1),a=cur<0?first-.5:syllables[cur][0],b=cur<0?first:cur+1<syllables.length?syllables[cur+1][0]:end,u=clamp((k.t-a)/(b-a));
      const bx=cur<0?mix(x0-30,cx(0),u):mix(cx(cur),cx(nx),u);k.circle(bx,y-48-Math.sin(u*Math.PI)*Math.min(52,24+(b-a)*40),11,'#ff3d6e',{stroke:'#fff',width:2});
    },2.3)
];
