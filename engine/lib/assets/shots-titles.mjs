// Title sequences, cards and credits.
import {shot,demo,TAU,clamp,mix,rnd,ease} from './shots-base.mjs';
const HAM='lib/originals/films/the-ham-job.mjs';
const PAL=['#e8743b','#2f8f86','#e8b63f','#b5482f'];

export default [
  shot('strip-title','Sliding strips of trouble','Four vertical strips slam in from top and bottom, then leave. opts: start, dur=2.2, panels=[fn(k)...] (full-frame drawings, centre of each is shown), colors, bg.',['title','intro','split','caper'],HAM,
    (k,{start=0,dur=2.2,panels=[demo(20),demo(190),demo(45),demo(300)],colors=PAL,bg='#f4e4bc'}={})=>{
      const t=k.t-start;if(t<0||t>dur)return;k.bg(bg);const n=panels.length,w=1280/n;
      panels.forEach((draw,i)=>{const u=ease.expoOut(clamp((t-i*.22)/.6)),out=ease.in(clamp((t-dur+.35)/.35)),dir=i%2?1:-1,x=i*w+6;
        k.layer({y:(1-u)*dir*740-out*dir*740},()=>k.layer({clip:[x,20,w-12,680]},()=>{k.rect(x,20,w-12,680,colors[i%colors.length]);k.layer({x:x+(w-12)/2-640},()=>draw(k))}))});
    },1.4),
  shot('retro-title','Seventies stacked-shadow title','Sunburst, speed stripes and words with a five-colour extruded shadow that pop in. opts: start, small, big, sub, colors (5, dark to light), paper.',['title','retro','70s','caper'],HAM,
    (k,{start=0,small='THE',big='BIG JOB',sub='A RIZZTV ORIGINAL',colors=['#3a2012','#b5482f','#e8743b','#e8b63f','#2f8f86'],paper='#f4e4bc'}={})=>{
      if(k.t<start)return;k.bg(paper);k.rays(640,380,'#00000014',{speed:.015,count:18});
      for(const y of [650,-30])colors.slice(1).forEach((c,i)=>k.layer({x:640,y:y+i*24,rot:-7},()=>k.rect(-760,0,1520*k.p(start+.1+i*.06,start+.9+i*.06,'inOut'),20,c)));
      const word=(txt,y,size,at)=>{const q=ease.back(clamp((k.t-at)/.45));if(q<=0)return;
        for(let i=5;i>0;i--)k.text(txt,640+i*7,y+i*7,{size:size*q,font:'Anton',weight:400,fill:colors[i-1],max:1150,quiet:true});
        k.text(txt,640,y,{size:size*q,font:'Anton',weight:400,fill:paper,stroke:colors[0],width:8,max:1150})};
      word(small,220,96,start+.2);word(big,420,180,start+.45);
      k.text(sub,640,560,{size:34,fill:colors[0],tracking:4,alpha:k.p(start+1.2,start+1.6)});
    }),
  shot('monster-title','Rising extruded monster title','Words shoot up from below one by one in deep 3D lettering with a ground shake. opts: start, words=[..], x, back (fn), face, side.',['title','monster','3d','kaiju'],'lib/originals/films/big-honk.mjs',
    (k,{start=0,words=['THE','BIG','THING'],x=640,back=demo(265),face=['#fff3a0','#ffb52e'],side='#a8361f'}={})=>{
      if(k.t<start)return;const shake=words.reduce((a,_,i)=>{const d=k.t-start-.25-i*.4;return a+(d>=0&&d<.4?14*(1-d/.4):0)},0);
      k.cam({shake,zoom:1.02+(k.t-start)*.012},()=>{back(k);const n=words.length;
        words.forEach((w,i)=>{const at=start+i*.4;if(k.t<at)return;const u=ease.back(clamp((k.t-at)/.55)),size=Math.min(250,560/n)*(.6+.4*(i+1)/n),y=mix(1000,110+(i+1)*(520/n),u);
          for(let d=14;d>0;d-=2)k.text(w,x+d*.7,y+d,{size,font:'Anton',weight:400,fill:d>12?'#1b1020':side,max:1100,quiet:true});
          k.layer({x,y},()=>k.text(w,0,0,{size,font:'Anton',weight:400,fill:k.lin(0,-size,0,0,...face),stroke:'#1b1020',width:5,max:1100}))})});
    }),
  shot('rgb-title','Split-colour slam title','Letters slam in as red/cyan/white layers that converge. opts: start, title, sub, back (fn), y.',['title','glitch','thriller','scifi'],'lib/originals/films/welcome-back.mjs',
    (k,{start=0,title='ONCE AGAIN',sub='a RizzTV original',back=demo(250),y=420}={})=>{
      if(k.t<start)return;back(k);k.rect(0,0,1280,720,'#05030a',{alpha:.55});
      const drift=(1-k.p(start,start+1.8,'expoOut'))*90+3;
      for(const [dx,c] of [[-drift,'#ff3d6e'],[drift,'#35d6ff'],[0,'#ffffff']])k.kinetic(title,640+dx,y,{start:start+.1,stagger:.05,by:'char',style:'slam',size:170,font:'Anton',weight:400,fill:c,maxWidth:1180});
      k.text(sub,640,y+90,{size:34,font:'Lora',italic:true,weight:400,alpha:k.p(start+1.2,start+1.7)});
    }),
  shot('prestige-title','Prestige drama title','Small line with opening tracking, gold rules growing and a huge serif word rising letter by letter. opts: start, end, top, word, sub, dim, gold.',['title','elegant','drama','overlay'],'lib/originals/films/one-take.mjs',
    (k,{start=0,end=1e9,top='ONE ENTIRE',word='AFFAIR',sub='a film about consequences',dim=.55,gold='#d9a94a'}={})=>{
      if(k.t<start||k.t>end)return;const a=1-k.p(end-1,end,'inOut'),w=k.p(start+.2,start+4,'out'),sh=[0,4,14,'#000c'];
      k.rect(0,0,1280,720,'#0a0806',{alpha:dim*k.p(start,start+.8)*a});
      k.layer({alpha:a},()=>{
        k.text(top,640,200,{size:62,font:'Cardo',weight:400,fill:'#f4ecd8',tracking:6+w*14,alpha:k.p(start+.2,start+1),shadow:sh,max:1100});
        for(const y of [232,426])k.line([[640-430*w,y],[640+430*w,y]],gold,2);
        k.kinetic(word,640,385,{start:start+.9,stagger:.11,dur:.6,by:'char',style:'rise',size:160,font:'GFS Baskerville',weight:400,fill:gold,tracking:10,shadow:sh});
        k.text(sub,640,490,{size:32,font:'Lora',italic:true,weight:400,fill:'#f4ecd8',alpha:k.p(start+2,start+2.6)});});
    },3.5),
  shot('character-card','Freeze-frame intro card','Name and job-title card that slides in from the side, for crew introductions. Draw your shot first. opts: start, name, role, color, side=left|right, y.',['lower third','intro','heist','name'],HAM,
    (k,{start=0,name='SOMEBODY',role='Driver. Has never driven.',color='#e8743b',side='right',y=330}={})=>{
      if(k.t<start)return;const u=ease.expoOut(clamp((k.t-start)/.4)),dir=side==='right'?1:-1;
      k.layer({x:(side==='right'?830:110)+dir*(1-u)*700,y,rot:-4},()=>{
        k.rr(-24,-108,420,190,14,'#3a2012');k.rr(-32,-118,420,190,14,'#f4e4bc',{stroke:'#3a2012',width:5});
        k.text(name,178,-30,{size:66,font:'Anton',weight:400,fill:color,max:380,stroke:'#3a2012',width:3});
        k.rect(0,-8,356,6,color);k.text(role,178,38,{size:30,fill:'#3a2012',max:390});});
    }),
  shot('intermission','Intermission card','Old-cinema intermission panel with turning rays and two lines of apology. opts: start, title, lines=[..], extra(k) for a prop underneath, bg.',['card','intermission','retro','break'],'lib/originals/films/high-noon-rinse.mjs',
    (k,{start=0,title='INTERMISSION',lines=['Please do not move.','Nothing has changed.'],extra,bg='#3a0f14'}={})=>{
      if(k.t<start)return;k.bg(bg);k.rays(640,360,'#ffffff12',{count:20,speed:.01});
      k.layer({x:640,y:360,scale:ease.back(clamp((k.t-start)/.5))},()=>{k.rr(-390,-200,780,400,18,'#f0e0bc',{stroke:'#e8b63f',width:12});
        k.kinetic(title,0,-68,{start:start+.3,size:92,font:'Cardo',fill:'#8e2b26',style:'slam',by:'char',stagger:.03,maxWidth:760});
        lines.forEach((l,i)=>k.text(l,0,20+i*50,{size:34,font:'Cardo',fill:'#4a2416',max:720,alpha:k.p(start+1+i*.5,start+1.3+i*.5)}));});
      extra?.(k);k.grain(.14);
    }),
  shot('end-iris','The End with iris','Your last picture with an iris closing on a point, then THE END and a punchline on black. opts: start, scene (fn), x, y, title, sub, close=1.4.',['end card','iris','ending','noir'],'lib/originals/films/goose-noir.mjs',
    (k,{start=0,scene=demo(30),x=640,y=330,title='THE END',sub='Nothing was recovered.',close=1.4}={})=>{
      if(k.t<start)return;const t=k.t-start,c=k.ctx;
      if(t<close){scene(k);const r=mix(1400,0,k.p(start,start+close,'inOut'));c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(x,y,Math.max(.1,r),0,TAU,true);c.fillStyle='#000';c.fill();c.restore();return}
      k.bg('#000');k.text(title,640,340,{size:130,font:'Anton',weight:400,fill:'#f4ecd8',tracking:18,alpha:k.p(start+close,start+close+.5)});
      k.text(sub,640,430,{size:34,font:'Lora',italic:true,weight:400,fill:'#ff7ab0',alpha:k.p(start+close+.4,start+close+.9)});
    },2.8),
  shot('card-credits','One-at-a-time credits','Credits shown one card at a time, fading over the picture. opts: start, hold=1.7, rows=[..] (first row is the title), y, color.',['credits','overlay','ending'],'lib/originals/films/one-take.mjs',
    (k,{start=0,hold=1.7,rows=['THE TITLE','Director ........ someone','Editor ........ unemployed','No props were consulted'],y=130,color='#f4ecd8'}={})=>{
      const i=Math.floor((k.t-start)/hold);if(i<0||i>=rows.length)return;const at=start+i*hold,a=k.p(at,at+.25)*(1-k.p(at+hold-.25,at+hold,'in'));
      k.rr(240,y-50,800,74,8,'#000000b0',{alpha:a});k.text(rows[i],640,y,{size:40,font:'Cardo',weight:400,fill:i?color:'#d9a94a',alpha:a,max:760});
    },2),
  shot('parade-credits','Credits with a walk-across','Scrolling-free credits block while somebody hops across the bottom of the frame. opts: start, dur=5, rows, walker(k) drawn around origin=feet (default a little ghost).',['credits','walk','ending','gag'],'lib/originals/films/goose-noir.mjs',
    (k,{start=0,dur=5,rows=['THE TITLE','Lead ........ Matthew','Other Lead ........ Kyle','Suspect ........ still at large'],walker}={})=>{
      if(k.t<start||k.t>start+dur)return;k.bg('#000');
      rows.forEach((r,i)=>k.text(r,640,130+i*60,{size:i?32:52,font:i?'Lora':'Anton',weight:400,fill:i?'#f4ecd8':'#ff7ab0',alpha:k.p(start+i*.25,start+i*.25+.4),small:!!i}));
      k.layer({x:mix(-200,1480,k.p(start,start+dur,'linear')),y:660-Math.abs(Math.sin(k.t*8))*16},()=>{if(walker)return walker(k);
        k.rr(-55,-150,110,150,[55,55,10,10],'#e9e6dd');for(const x of [-6,30])k.circle(x,-100,9,'#1b2229')});
    },2.5),
  shot('film-countdown','Film leader countdown','Projector leader: sweeping radar hand and big numerals, one per beat. opts: start, from=3, beat=1.',['countdown','retro','leader','transition'],'new, after lib/originals cine oldFilm style',
    (k,{start=0,from=3,beat=1}={})=>{
      const t=k.t-start;if(t<0||t>=from*beat)return;const n=from-Math.floor(t/beat),u=(t%beat)/beat,c=k.ctx;
      k.bg('#b9b2a0');c.save();c.beginPath();c.moveTo(640,360);c.arc(640,360,900,-TAU/4,-TAU/4+u*TAU);c.closePath();c.fillStyle='#8d8676';c.fill();c.restore();
      k.line([[0,360],[1280,360]],'#1b1a18',3);k.line([[640,0],[640,720]],'#1b1a18',3);for(const r of [220,270])k.circle(640,360,r,null,{stroke:'#1b1a18',width:5});
      k.text(n,640,470,{size:320,font:'Anton',weight:400,fill:'#1b1a18'});k.oldFilm(1);
    },1.4),
  shot('starburst-sticker','Starburst sticker','Spiky price-sticker that pops on and throbs. opts: start, x, y, rows=[[text,dy,size]], fill, ink, r, rot.',['sticker','overlay','ad','badge'],'lib/commercials/ads/my-first-startup.mjs',
    (k,{start=0,x=640,y=360,rows=[['NOW WITH',-22,44],['MORE!',52,70]],fill='#ffd21f',ink='#1b2229',r=170,rot=-10}={})=>{
      const s=k.p(start,start+.3,'back');if(k.t<start)return;
      k.layer({x,y,scale:s*(1+.04*k.wave(2)),rot},()=>{k.star(5,8,r+5,ink,{points:16,inner:.84});k.star(0,0,r,fill,{points:16,inner:.84,stroke:ink,width:5});
        for(const [txt,dy,size] of rows)k.text(txt,0,dy,{size,font:'Anton',weight:400,fill:ink,max:r*1.5})});
    })
];
