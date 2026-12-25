import {defineAd,rig} from '../kit.mjs';
// Daytime-television law: mahogany, brass, forest green and marble, haunted by one cheerful modern button.
const SER='Gelasio',HAND='Lora',GOLD='#e3bd62',INK='#2a1810',PARCH='#f3e6c6',CREAM='#fff4d8',GREEN='#17402f';
const CUT={a:2.5,b:4.5,c:6.5,scale:8.25,end:10.75};
const CLICK={a:3.12,b:5.3,c:7.2,wall:12.95,man:13.98};
const WALLUP=12.2;

// ---------- materials ----------
function wood(k,x,y,w,h,{tone=0,seed=1,vertical=false}={}){
  const c=k.ctx;k.rect(x,y,w,h,tone?k.lin(x,y,x,y+h,'#6d3220','#3b170e'):k.lin(x,y,x,y+h,'#54231a','#2b100b'));
  k.layer({clip:[x,y,w,h]},()=>{const n=Math.ceil((vertical?w:h)/9);for(let i=0;i<n;i++){const o=i*9+k.rnd(i,seed)*7,a=4+6*k.rnd(i,seed+1);c.beginPath();
    if(vertical){c.moveTo(x+o,y);c.bezierCurveTo(x+o+a,y+h*.3,x+o-a,y+h*.6,x+o+a*.5,y+h)}else{c.moveTo(x,y+o);c.bezierCurveTo(x+w*.3,y+o+a,x+w*.6,y+o-a,x+w,y+o+a*.5)}
    k.ink(null,{stroke:i%3?'#1c0804':'#9a5233',width:1+k.rnd(i,seed+2)*1.6,alpha:.28})}});
}
function panel(k,x,y,w,h,seed){                                                      // raised wainscot panel
  wood(k,x,y,w,h,{seed,vertical:true});k.rect(x+3,y+3,w-6,h-6,null,{stroke:'#1a0704',width:6,join:'miter'});k.line([[x+7,y+h-7],[x+7,y+7],[x+w-7,y+7]],'#a35c3a',2,{alpha:.7});
  wood(k,x+30,y+30,w-60,h-60,{tone:1,seed:seed+3,vertical:true});k.line([[x+30,y+h-30],[x+30,y+30],[x+w-30,y+30]],'#1a0704',5);k.line([[x+w-30,y+30],[x+w-30,y+h-30],[x+30,y+h-30]],'#b06a45',2.5,{alpha:.8});
}
const brassFill=(k,x,y,w,h)=>k.lin(x,y,x+w*.6,y+h,[0,'#8f6420'],[.18,'#f4d98c'],[.4,'#c4933a'],[.62,'#f9e6a8'],[.82,'#b9852f'],[1,'#7b5317']);
function plate(k,x,y,w,h,{screws=true,r=8,glint=.8}={}){                             // engraved brass, top left at x,y
  k.rr(x+5,y+9,w,h,r,'#00000066');k.rr(x,y,w,h,r,brassFill(k,x,y,w,h),{stroke:'#4d320c',width:3});k.rr(x+9,y+9,w-18,h-18,r*.6,null,{stroke:'#6b4814',width:1.8});k.rr(x+10,y+10,w-18,h-18,r*.6,null,{stroke:'#fff0be',width:1,alpha:.7});
  if(screws)[[20,20],[w-20,20],[20,h-20],[w-20,h-20]].forEach(([a,b],i)=>{k.circle(x+a,y+b,6,'#9d7226',{stroke:'#4d320c',width:1.4});k.line([[x+a-4,y+b-3+i],[x+a+4,y+b+3-i]],'#4d320c',1.6)});
  const g=(k.t*glint+x*.001)%2.2;if(g<1)k.layer({clip:[x,y,w,h,r]},()=>k.poly([[x-120+g*(w+240),y],[x-60+g*(w+240),y],[x-110+g*(w+240),y+h],[x-170+g*(w+240),y+h]],'#fffbe0',{alpha:.38}));
}
const NUM='Bitstream Charter';                                                        // Gelasio's old-style zeros read as letters
const engraved=(k,s,x,y,o)=>{k.text(s,x+1.3,y+1.6,{font:SER,...o,fill:'#fff3c4',alpha:.75,quiet:true});k.text(s,x,y,{font:SER,fill:'#3a220a',...o})};
function tag(k,letter,label,at){                                                      // EXHIBIT plate, top right
  const u=k.p(at,at+.32,'back'),s={size:40,weight:700,tracking:1,font:/\d/.test(label)?NUM:SER},w=k.measure(label,s)+88;
  k.layer({x:1226,y:88,rot:k.mix(7,0,u),scale:k.mix(1.35,1,u),alpha:k.clamp((k.t-at)*9)},()=>{plate(k,-w,-54,w,108);engraved(k,'EXHIBIT '+letter,-w/2,-19,{size:20,weight:700,tracking:5});engraved(k,label,-w/2,29,s)});
}
function column(k,x,top,bot,w){
  const h=bot-top;k.rect(x-w*.5,top+w*.26,w,h-w*.5,k.lin(x-w/2,0,x+w/2,0,[0,'#8d8574'],[.25,'#f6f0e0'],[.55,'#ddd4c0'],[1,'#756c5c']));
  for(let i=0;i<7;i++){const q=(i+.5)/7,px=x-w/2+w*q;k.rect(px-w*.035,top+w*.3,w*.05,h-w*.58,k.lin(px-w*.035,0,px+w*.02,0,'#6f675755','#ffffff66'))}
  k.rr(x-w*.66,top,w*1.32,w*.15,4,k.lin(0,top,0,top+w*.15,'#fffaf0','#b5ab96'));k.rr(x-w*.57,top+w*.15,w*1.14,w*.13,w*.06,k.lin(0,top,0,top+w*.3,'#efe7d6','#958b77'));
  k.rr(x-w*.57,bot-w*.27,w*1.14,w*.13,w*.06,k.lin(0,bot-w*.3,0,bot,'#f7f0e0','#948a76'));k.rr(x-w*.66,bot-w*.15,w*1.32,w*.16,3,k.lin(0,bot-w*.15,0,bot,'#f4ecda','#8f8571'));
}
function columnWipe(k,at){                                                            // one enormous marble column strides through the cut
  const u=(k.t-at)/.62+.5;if(u<=0||u>=1)return;const x=k.mix(2260,-980,k.ease.inOut(u)),w=1540;
  k.rect(x-w/2-60,-80,w+120,900,k.lin(x-w/2,0,x+w/2,0,[0,'#6c6454'],[.2,'#f8f3e6'],[.6,'#d9cfba'],[1,'#6c6454']));
  for(let i=0;i<9;i++){const px=x-w/2+w*(i+.5)/9;k.rect(px-52,-80,84,900,k.lin(px-52,0,px+32,0,[0,'#5f574766'],[.5,'#a79d8877'],[1,'#ffffff99']))}
}
const SPINE=['#5d1f1b','#17402f','#6b4a1e','#23314f','#7a2a22','#0f3024','#8a6a35','#3f1512'];
function books(k,{y0=-30,rows=5,rh=132}={}){
  k.rect(-80,-80,1440,900,'#170805');
  for(let r=0;r<rows;r++){let x=-60,i=0;const base=y0+(r+1)*rh;while(x<1340){const w=24+k.rnd(i,r+20)*26,h=rh-30-k.rnd(i,r+40)*24,col=SPINE[Math.floor(k.rnd(Math.floor(i/4),r+9)*8)];
      k.rr(x,base-h,w-2,h,[4,4,0,0],k.lin(x,0,x+w,0,[0,'#12060488'],[.3,col],[.6,col],[1,'#0c0402']));k.rect(x,base-h,w-2,h,col,{alpha:.42});
      k.rect(x+2,base-h+13,w-6,3,GOLD,{alpha:.75});k.rect(x+2,base-h+20,w-6,1.5,GOLD,{alpha:.6});k.rect(x+2,base-16,w-6,3,GOLD,{alpha:.7});if(i%3===0)k.rr(x+4,base-h+34,w-10,22,2,'#2b0e08',{stroke:GOLD,width:1,alpha:.9});x+=w;i++}
    k.rect(-80,base,1440,16,k.lin(0,base,0,base+16,'#8a4a2f','#3a160d'));k.rect(-80,base+16,1440,11,'#00000077')}
  [250,640,1030].forEach(x=>{k.rect(x-12,-80,24,900,k.lin(x-12,0,x+12,0,'#3a160d','#87452b','#2b0f08'))});
}
// ---------- the button that did this ----------
function pill(k,x,y,at,click,{scale=1}={}){
  if(k.t<at||k.t>click+.2)return;const u=k.p(at,at+.24,'back'),gone=k.p(click+.05,click+.2),pr=k.t>=click?.88:1;
  k.layer({x,y,scale:scale*u*pr*(1-gone*.6),alpha:1-gone},()=>{k.rr(-122,-27,250,66,33,'#0a1a4055');k.rr(-126,-33,252,66,33,k.t>=click?'#cfdcff':'#ffffff',{stroke:'#5b7cfa',width:4});
    [-13,0,13].forEach((d,i)=>{k.circle(-100,d,3.6,'#5b7cfa');k.rr(-91,d-2.5,[24,17,21][i],5,2.5,'#5b7cfa')});k.text('Summarize',29,11,{size:29,font:'Inter',weight:700,fill:'#2f47b8',tracking:-.6,quiet:true})});
  const [cx,cy]=k.keys([[at,[x+190,y+170]],[click-.06,[x+58,y+10]]],'inOut');k.layer({alpha:1-gone},()=>k.cursor(cx,cy,{press:click,scale:1.7}));
}
const squash=(k,click)=>k.p(click+.04,click+.24,'in');
const hit=(k,at,a=16)=>k.t<at?0:a*Math.exp(-(k.t-at)*11);

// ---------- pictures ----------
const LOVE=['My dearest, I began this letter in','the rain, and by the second page','I had told you about the orchard,','the lamp in your window, and how','even the kettle seems to know','the sound of your coming home.','I have never once been brief','where you are concerned. If I','were asked to choose a single','word I would refuse, and write'];
function page(k,w,h,{lines=11,size=24,start=0}={}){
  k.rect(-w/2,-h/2,w,h,k.lin(-w/2,-h/2,w/2,h/2,'#fdf4dc','#e4d0a2'),{stroke:'#9c7c48',width:1.6});
  for(let i=0;i<lines;i++)k.text(LOVE[(i+start)%LOVE.length],-w/2+26,-h/2+48+i*(h-74)/lines,{size,font:HAND,weight:500,italic:true,align:'left',fill:'#3b2a5c',max:w-50,quiet:true,small:true});
}
const slip=(k,x,y,w,h,at,rot,fn)=>{const u=k.p(at,at+.3,'back');if(k.t>=at)k.layer({x,y,scale:k.mix(.2,1,u),rot:k.mix(rot*4,rot,u)},()=>{k.rect(-w/2+8,-h/2+12,w,h,'#00000055');k.rect(-w/2,-h/2,w,h,k.lin(0,-h/2,0,h/2,'#fffaf0','#efdfb8'),{stroke:'#a98a50',width:2});fn(k)})};
function thumb(k,x,y,s,rot=0){const c=k.ctx;k.layer({x,y,scale:s,rot},()=>{                // a bronze of the least a person can say
  const g=k.lin(-120,-150,120,140,[0,'#fff0b4'],[.3,'#e2b04a'],[.6,'#b57a22'],[.8,'#f0c768'],[1,'#7a4c12']),o={stroke:'#442a08',width:6};
  k.rr(-176,-24,74,166,12,k.lin(-176,0,-102,0,'#224f3c','#0e2c20'),{stroke:'#07180f',width:6});k.rect(-102,-10,20,138,'#fff7e0',{stroke:'#442a08',width:5});
  c.beginPath();c.moveTo(-84,4);c.bezierCurveTo(-46,-12,-26,-62,-20,-122);c.bezierCurveTo(-16,-166,40,-160,42,-112);c.bezierCurveTo(44,-78,34,-52,28,-32);c.lineTo(104,-32);c.bezierCurveTo(140,-32,140,14,112,18);c.bezierCurveTo(136,24,132,60,104,62);c.bezierCurveTo(124,70,118,100,92,102);c.bezierCurveTo(106,114,96,138,70,138);c.lineTo(-30,138);c.bezierCurveTo(-52,138,-66,126,-84,124);c.closePath();k.ink(g,o);
  [[36,18,108],[34,62,100],[32,102,90]].forEach(([a,yy,b])=>k.line([[a,yy],[b,yy]],'#6b430f',5));k.line([[-6,-118],[-2,-136],[10,-140]],'#fffbe2',8);k.line([[34,-20],[92,-20]],'#fff6cc',5,{alpha:.8});
})}
// Six chapters of a life.
const LIFE=[k=>{k.poly([[-52,22],[52,22],[36,44],[-38,44]],'#5a3b20');k.line([[0,22],[0,-44]],'#5a3b20',4);k.poly([[4,-42],[44,12],[4,12]],'#f0dfb6');k.poly([[-4,-30],[-34,12],[-4,12]],'#d9c08c')},
  k=>{[-34,34].forEach(x=>{k.circle(x,24,19,null,{stroke:'#4a2f18',width:6});k.circle(x,24,4,'#4a2f18')});k.line([[-34,24],[-8,2],[18,2],[34,24]],'#7a2a22',8);k.line([[18,2],[24,-20],[38,-22]],'#4a2f18',5);k.line([[-28,-6],[-2,-6]],'#4a2f18',9);k.circle(0,-30,11,'#5a3b20');k.line([[0,-20],[-6,-4]],'#5a3b20',10)},
  k=>{k.poly([[0,-52],[16,-22],[16,20],[-16,20],[-16,-22]],'#efe0bb',{stroke:'#4a2f18',width:3});k.circle(0,-14,8,'#23314f');k.poly([[-16,2],[-32,26],[-16,20]],'#7a2a22');k.poly([[16,2],[32,26],[16,20]],'#7a2a22');k.poly([[-10,20],[10,20],[0,50]],'#c98a2e')},
  k=>{k.poly([[-26,-40],[26,-40],[18,2],[-18,2]],'#d19c36',{stroke:'#4a2f18',width:3});k.arc(-26,-24,14,180,360,{stroke:'#d19c36',width:6});k.arc(26,-24,14,0,180,{stroke:'#d19c36',width:6});k.rect(-5,2,10,20,'#a8781f');k.rect(-24,22,48,16,'#4a2f18')},
  k=>{k.ctx.beginPath();k.ctx.arc(0,-12,44,Math.PI,0);k.ctx.closePath();k.ink('#7a2a22',{stroke:'#4a2f18',width:3});[-44,-15,15,44].forEach(x=>k.line([[x,-12],[0,32]],'#4a2f18',2));k.circle(0,34,8,'#4a2f18');k.line([[-14,28],[0,44],[14,28]],'#4a2f18',5)},
  k=>{[-22,20].forEach((x,i)=>{k.circle(x,-24,13,'#b98455');k.poly([[x,-12],[x+26,46],[x-26,46]],i?'#fff6e0':'#2a1c14')});k.star(38,-40,9,'#d19c36',{points:4})}];
const SPOT=[[742,262,-4],[956,252,3],[1160,266,-2],[738,508,3],[950,522,-3],[1156,510,4]];

// ---------- scenes ----------
function opening(k){
  const s=hit(k,1.05,14);
  k.cam({zoom:1.02+k.t*.03,shake:s,y:352},()=>{
    books(k);k.rect(-80,-80,1440,900,k.rad(900,260,760,[0,'#ffcf7a30'],[.5,'#1b080433'],[1,'#0a0302d0']));
    k.actor('lawyer',958,985,2.12,{motion:k.t<1?'deadpan':'point',from:k.t<1?0:1,emotion:'confident',shadow:false,gaze:'camera'});
    wood(k,-80,574,1440,260,{tone:1,seed:5});k.rect(-80,560,1440,14,k.lin(0,560,0,574,'#c98058','#4a1d11'));
  });
  const S={font:SER,weight:700,size:62,align:'left',fill:CREAM,shadow:[0,4,10,'#000000cc'],tracking:1};
  k.kinetic('HAVE YOU OR',62,190,{...S,start:.08,stagger:.07,style:'rise',dur:.3});k.kinetic('A LOVED ONE BEEN',62,262,{...S,start:.3,stagger:.07,style:'rise',dur:.3});
  k.rect(62,292,k.tween(.45,.95,0,560,'expoOut'),4,GOLD);
  const u=k.p(1,1.14,'in');if(k.t>=1)k.layer({x:640+s*Math.sin(k.t*60)*.6,y:k.mix(200,0,u),scale:k.mix(2,1,u),alpha:k.clamp((k.t-1)*12)},()=>{const W={font:SER,weight:700,size:178,tracking:2,max:1150};
    k.text('SUMMARIZED?',9,672,{...W,fill:'#1d0805',quiet:true});k.text('SUMMARIZED?',0,662,{...W,stroke:'#3d1c08',width:18,fill:k.lin(0,532,0,670,[0,'#fff3c0'],[.45,'#dba83e'],[.52,'#a87420'],[1,'#ffe59a'])})});
}
function letter(k){
  const u=squash(k,CLICK.a),done=k.t>CLICK.a+.24;
  k.cam({zoom:1.03,shake:hit(k,CLICK.a+.26,12)},()=>{
    k.bg(k.rad(520,330,900,'#24604a','#0c271c'));for(let i=0;i<240;i++)k.circle(k.rnd(i,1)*1300,k.rnd(i,2)*720,1.5+k.rnd(i,3)*2,i%2?'#0a221899':'#3a7a6033');
    k.rect(34,34,1212,652,null,{stroke:GOLD,width:3,join:'miter',alpha:.8});k.rect(46,46,1188,628,null,{stroke:GOLD,width:1.4,join:'miter',alpha:.6});
    if(!done)k.layer({x:560,y:410,sx:1-u*.9,sy:1-u*.96,rot:u*-6},()=>{
      for(let i=0;i<20;i++){const at=2.36+i*.03,p=k.p(at,at+.34);if(k.t<at)continue;const a=k.rnd(i,5)*2-1;k.layer({x:k.mix(1100,(i-9.5)*25+a*14,p),y:k.mix(-500,a*46,p),rot:k.mix(60,a*13+(i-10)*.7,p)},()=>{k.rect(-160,-200,336,420,'#00000022');page(k,330,412,{start:i,size:19})})}
    });
    slip(k,620,420,900,290,CLICK.a+.22,-2,()=>{k.circle(-372,-44,15,'#7a2a22');k.text('Likes you.',-330,-12,{size:112,font:SER,weight:700,align:'left',fill:INK});k.text('Key takeaways: 3.',-330,82,{size:58,font:SER,weight:500,align:'left',fill:'#7a2a22'})});
  });
  tag(k,'A','A 40-PAGE LOVE LETTER',2.55);pill(k,560,400,2.74,CLICK.a,{scale:1.35});
}
function grandma(k){
  const u=squash(k,CLICK.b);
  k.cam({zoom:1.02,shake:hit(k,CLICK.b+.26,12)},()=>{
    [-60,300,660,1020].forEach((x,i)=>panel(k,x,-60,360,840,i*4+2));k.rect(-80,-80,1440,900,k.rad(640,360,800,[0,'#ffd58a33'],[1,'#0a0302b0']));
    SPOT.forEach(([x,y,r],i)=>{const p=k.p(4.36+i*.05,4.72+i*.05,'back');if(u>=1)return;k.layer({x:k.mix(x,920,u),y:k.mix(y,400,u),rot:r+k.wave(.35,i*.2)*1.2,scale:p*1.12*(1-u*.95)},()=>{k.rect(-86,-74,184,164,'#00000055');k.rr(-92,-82,184,164,4,brassFill(k,-92,-82,184,164),{stroke:'#4d320c',width:2});k.rect(-78,-68,156,136,k.lin(0,-68,0,68,'#ecd9ab','#c5a468'),{stroke:'#4d320c',width:2});LIFE[i](k)})});
    // the portrait
    k.ellipse(376,388,204,240,'#00000066');k.ellipse(370,376,204,240,brassFill(k,166,136,408,480),{stroke:'#4d320c',width:4});k.ellipse(370,376,178,214,'#4d320c');
    k.layer({clip:c=>c.ellipse(370,376,172,208,0,0,Math.PI*2)},()=>{k.rect(180,150,380,460,k.rad(370,310,260,'#8a9a72','#26382a'));k.actor('gran',370,1086,2.05,{motion:k.t<5.62?'warm':'skeptical',from:k.t<5.62?4:5.62,emotion:k.t<5.62?'warm':'deadpan',gaze:k.t<5.62?'camera':'down',shadow:false})});
    k.layer({clip:c=>c.ellipse(370,376,172,208,0,0,Math.PI*2)},()=>k.poly([[226,130],[306,130],[186,540],[126,520]],'#ffffff',{alpha:.12}));
    const at=CLICK.b+.22,q=k.p(at,at+.3,'back');if(k.t>=at)k.layer({x:920,y:400,scale:k.mix(1.6,1,q)},()=>{plate(k,-318,-84,636,168);engraved(k,'WOMAN, VARIOUS',0,19,{size:54,weight:700,tracking:1})});
  });
  tag(k,'B','GRANDMA’S LIFE STORY',4.62);pill(k,948,388,4.95,CLICK.b,{scale:1.35});
}
function hall(k,{cols=[90,430,860,1200]}={}){
  k.bg(k.lin(0,0,0,720,'#d8cdb6','#9b8f78'));k.rect(-80,60,1440,560,k.lin(0,60,0,620,'#3a5a4b','#17342a'));
  k.rect(-80,-80,1440,130,k.lin(0,0,0,50,'#efe6d2','#a99e87'));for(let i=0;i<34;i++)k.rect(-60+i*42,34,24,14,'#8d8370');
  k.rect(-80,600,1440,200,k.lin(0,600,0,720,'#e8dec8','#85795f'));for(let i=-9;i<10;i++)k.line([[640+i*70,600],[640+i*190,760]],'#6b604a55',2);k.line([[-80,640],[1360,640]],'#6b604a55',2);
  cols.forEach(x=>column(k,x,50,606,104));
}
function speech(k){
  const u=squash(k,CLICK.c),c=k.ctx,done=u>=1,roll=k.p(6.45,7.0,'inOut');
  k.cam({zoom:1.02,shake:hit(k,CLICK.c+.26,14)},()=>{
    hall(k,{cols:[60,470,1220]});
    for(let i=0;i<11;i++){const a=i*128-20,b=a+128;c.beginPath();c.moveTo(a,64);c.quadraticCurveTo((a+b)/2,148,b,64);k.ink(null,{stroke:'#f4e8cf',width:9});[.2,.5,.8].forEach((q,j)=>k.circle(a+128*q,64+84*2*q*(1-q)+2,11,j%2?'#c75f55':'#fff4e2'))}
    k.actor('best',262,690,1.42,{motion:done?'shy':'present',from:done?7.45:6.2,emotion:done?'nervous':'excited',gaze:'right'});
    if(!done)k.layer({x:760,y:520,sx:1-u*.93,sy:1-u*.93},()=>k.layer({x:-760,y:-520},()=>{
      const x0=352,len=850*roll,y=i=>i<140?250+i*2.1:540+Math.sin((i-140)*.012+k.t*2)*10;
      k.poly([[x0,226],[x0+232,226],[x0+262,560],[x0+40,560]],k.lin(0,236,0,560,'#fff8e4','#dcc692'),{stroke:'#9c7c48',width:2});
      for(let i=0;i<9;i++)k.text(['Friends, family,','I first met Dennis','in a canoe. Neither','of us had paid for','the canoe. What he','said next I have','carried with me','for nineteen years,','and it was this:'][i],x0+20+i*4,264+i*34,{size:21,max:200,font:HAND,italic:true,weight:600,align:'left',fill:'#3b2a5c',quiet:true,small:true});
      if(roll>.1){k.poly([[x0+40,556],[x0+262,556],[x0+60+len,602],[x0+60+len,668],[x0+10,640]],k.lin(0,556,0,668,'#cdb57e','#fdf3d8'),{stroke:'#9c7c48',width:2});for(let i=0;i<14;i++){const px=x0+100+i*58;if(px<x0+len-30)[0,1,2].forEach(j=>k.line([[px,592+j*17+i*1.4],[px+44,594+j*17+i*1.4]],'#3b2a5c',2.4,{alpha:.6}))}
        k.ellipse(x0+60+len,632,22,42,k.lin(x0+40+len,0,x0+84+len,0,'#fff6da','#b3975a'),{stroke:'#8a6a38',width:2.5});k.ellipse(x0+60+len,632,10,22,'#c9ad70',{stroke:'#8a6a38',width:2})}
    }));
    const at=CLICK.c+.22,q=k.p(at,at+.4,'elastic');if(k.t>=at){column(k,800,498,760,330);k.rays(800,320,'#ffe9a6',{r:330,alpha:.2,count:12});thumb(k,824,k.mix(120,362,k.p(at,at+.14,'in')),1.02*k.mix(.8,1,q),k.mix(-14,-4,q));k.burst(800,360,at+.12,{color:'#fff3c4',r0:190,r1:320,width:8})}
  });
  tag(k,'C','A WEDDING SPEECH',6.6);pill(k,790,470,6.82,CLICK.c,{scale:1.35});
}
const WORDS=['dearest','furthermore','moonlight','canoe','whereas','in 1961','trombone','and yet','Dennis','tenderly','eleven','besides','orchard','because','laughing','the sea','anyway','herself','always','nineteen'];
function scales(k){
  const t0=CUT.scale,u=k.t-t0,load=k.p(t0+.5,t0+1.9,'inOut'),ang=k.mix(-9,13,load)+Math.sin(u*7)*1.6*Math.exp(-Math.max(0,u-1.6)*2),cx=936,cy=196,L=198,r=ang*Math.PI/180;
  k.cam({zoom:1+u*.014},()=>{
    k.bg(k.rad(900,330,900,'#2a6a50','#0a2018'));k.rays(cx,330,'#ffe39a',{alpha:.07,count:16,r:760});panel(k,-60,-60,700,840,31);k.rect(-80,-80,722,900,'#0a0302',{alpha:.35});k.rect(636,-80,8,900,brassFill(k,636,-80,8,900));
    k.rr(cx-130,640,260,34,8,brassFill(k,cx-130,640,260,34),{stroke:'#4d320c',width:3});k.rr(cx-84,612,168,32,8,brassFill(k,cx-84,612,168,32),{stroke:'#4d320c',width:3});k.poly([[cx-11,cy],[cx+11,cy],[cx+20,614],[cx-20,614]],k.lin(cx-20,0,cx+20,0,'#7b5317','#f9e6a8','#a87420'),{stroke:'#4d320c',width:2.5});
    const ends=[-1,1].map(d=>[cx+d*L*Math.cos(r),cy+d*L*Math.sin(r)]);k.line([ends[0],[cx,cy-8],ends[1]],'#4d320c',22);k.line([ends[0],[cx,cy-8],ends[1]],'#e8c063',15);k.line([ends[0].map((v,i)=>v-(i?4:0)),[cx,cy-13],ends[1].map((v,i)=>v-(i?4:0))],'#fff2be',3);k.circle(cx,cy-8,22,brassFill(k,cx-22,cy-30,44,44),{stroke:'#4d320c',width:3});k.star(cx,cy-58,20,GOLD,{points:8,stroke:'#4d320c',width:2});
    ends.forEach(([x,y],d)=>{const py=y+196;[-92,0,92].forEach(o=>k.line([[x,y],[x+o,py]],'#d9ad50',2.5,{dash:[5,4],cap:'butt'}));
      if(!d){k.layer({x,y:py-20,rot:-4},()=>{k.rect(-62,-26,124,46,'#fff6df',{stroke:'#a98a50',width:2});k.text('Likes you.',0,6,{size:22,font:SER,weight:700,fill:INK,small:true})})}
      else for(let i=0;i<34;i++){const at=t0+.3+i*.055,p=k.p(at,at+.3,'in');if(k.t<at)continue;const row=Math.floor(i/3),ox=((i%3)-1)*62+(k.rnd(i,2)-.5)*30,ty=py-14-row*19;k.layer({x:x+ox*(1-row*.035),y:k.mix(-60,ty,p),rot:k.mix(k.rnd(i,3)*200-100,(k.rnd(i,4)-.5)*26,p)},()=>{const w=WORDS[i%WORDS.length],q=k.measure(w,{size:20,font:HAND,weight:700,italic:true})+20;k.rect(-q/2,-14,q,28,i%4?'#fff6df':'#ecd9ab',{stroke:'#a98a50',width:1.5});k.text(w,0,7,{size:20,font:HAND,weight:700,italic:true,fill:'#3b2a5c',quiet:true,small:true})})}
      k.ctx.beginPath();k.ctx.moveTo(x-112,py-4);k.ctx.bezierCurveTo(x-84,py+52,x+84,py+52,x+112,py-4);k.ctx.closePath();k.ink(brassFill(k,x-112,py-4,224,50),{stroke:'#4d320c',width:3})});
  });
  const S={font:SER,weight:700,align:'left',fill:CREAM,shadow:[0,4,8,'#000000aa']};
  k.kinetic('YOU MAY BE',58,142,{...S,size:56,start:t0+.08,stagger:.05,style:'rise',dur:.28});k.kinetic('ENTITLED TO A',58,206,{...S,size:56,start:t0+.2,stagger:.05,style:'rise',dur:.28});
  const g=k.p(t0+.45,t0+1.9,'inOut');if(k.t>t0+.4)k.layer({x:58,y:330,alpha:k.clamp((k.t-t0-.4)*8)},()=>{k.layer({sx:k.mix(.55,1.1,g)},()=>k.text('LONGER',0,0,{...S,size:108,fill:GOLD}));k.text('VERSION.',0,92,{...S,size:78,fill:GOLD})});
  const q=k.p(t0+.5,t0+.85,'back');k.layer({x:320,y:566,scale:q},()=>{plate(k,-262,-84,524,168);engraved(k,'SETTLEMENT TO DATE',0,-38,{size:23,weight:700,tracking:4,small:true});k.rr(-226,-24,452,80,8,'#1c0a05',{stroke:'#4d320c',width:3});const n=k.count(t0+.6,t0+2.0,2,48206,{e:'inOut'});k.text(n,4,37,{size:60,font:NUM,weight:700,align:'right',fill:'#ffe9a6'});k.text('WORDS',24,35,{size:42,font:SER,weight:700,align:'left',fill:GOLD})});
}
const FINE='This is not legal advice. This is barely an advertisement. Bullet, Poynt & Associates have never lost a case, although one was misplaced on a train in March and we would ask that you check under your seat. Past paragraphs do not guarantee future paragraphs. Longer versions may contain adjectives, weather, and an aunt. If your longer version lasts more than four hours, consider chapters. Settlements are paid in words, in instalments, and always in the order the words were originally in. Do not operate heavy sentences while tired. Clients who say “long story short” forfeit the story. Mr. Poynt is a real partner and not a typing error. Associates may be footnotes. Void where concise. The scales are for display and are used on Thursdays to weigh soup. By reading this far you have done more than most, and we would like to thank you personally, at length, in person, over a light lunch that will not be light. ';
function endCard(k){
  const t0=CUT.end,u=k.t-t0,wall=k.p(WALLUP,WALLUP+.42,'inOut'),sq=squash(k,CLICK.wall),mq=k.p(CLICK.man+.04,CLICK.man+.2,'in'),man=k.t>CLICK.man+.2;
  k.cam({zoom:1.0+Math.min(u,2)*.006,shake:hit(k,CLICK.wall+.26,10)+hit(k,CLICK.man+.22,14)},()=>{
    [-60,300,660,1020].forEach((x,i)=>panel(k,x,-60,360,840,i*4+2));k.rect(-80,-80,1440,900,k.rad(560,300,900,[0,'#ffd58a33'],[1,'#0a030299']));
    column(k,1196,-20,760,128);
    // the lawyer, until further notice
    const react=k.t<13.2?['confident','arms-folded',10.4,'camera']:k.t<13.62?['deadpan','concerned',13.2,'left']:['angry','argue',13.62,'camera'];
    if(!man)k.layer({x:1012,y:700,sx:1-mq*.9,sy:1-mq*.97},()=>k.actor('lawyer',0,330,2.1,{motion:react[1],from:react[2],emotion:react[0],gaze:react[3],shadow:false}));
    // the firm
    k.layer({x:470,y:262,scale:k.mix(1.25,1,k.p(t0,t0+.4,'back'))},()=>{plate(k,-418,-206,836,440,{r:12});
      const w=(s,y,o)=>engraved(k,s,0,y,{weight:700,...o});w('BULLET, POYNT',-78,{size:92,max:730,tracking:1});k.line([[-340,-26],[-206,-26]],'#4d320c',3);k.line([[206,-26],[340,-26]],'#4d320c',3);w('& ASSOCIATES',-11,{size:44,tracking:3});w('We read the whole thing.',68,{size:50,italic:true,weight:600});w('CALL 555-0178',182,{size:78,tracking:2,font:NUM})});
    // the desk, with the tools of the trade
    wood(k,-80,590,1440,240,{tone:1,seed:5});k.rect(-80,582,1440,14,k.lin(0,582,0,596,'#c98058','#4a1d11'));k.rect(-80,640,1440,3,'#1a0704',{alpha:.6});
    k.layer({x:176,y:582},()=>{[['#17402f',210,30],['#6b1f1b',188,26],['#8a6a35',160,24]].reduce((y,[c,w,h],i)=>{k.rr(-w/2+i*7,y-h,w,h,4,c,{stroke:'#170805',width:2.5});k.rect(-w/2+i*7+14,y-h+2,5,h-4,GOLD);k.rect(w/2+i*7-22,y-h+2,5,h-4,GOLD);return y-h},0)});
    k.layer({x:640,y:560,rot:-12+k.wave(.4)*1},()=>{k.rr(0,-9,210,16,8,k.lin(0,-9,0,7,'#b06a45','#3a160d'),{stroke:'#170805',width:2.5});k.rr(-34,-50,66,96,8,k.lin(-34,0,32,0,'#8a4a2f','#c98058','#3a160d'),{stroke:'#170805',width:3});[-38,24].forEach(y=>k.rect(-35,y,68,8,GOLD,{stroke:'#4d320c',width:1.5}))});
    // their own small print, at full length
    if(wall>0&&sq<1){k.layer({x:470,y:k.mix(1100,470,wall)+sq*140,sx:1-sq*.92,sy:1-sq*.95},()=>{k.rect(-440,-290,900,800,'#00000066');k.rect(-450,-300,900,800,k.lin(0,-300,0,300,'#fdf4dc','#e8d6aa'),{stroke:'#9c7c48',width:2});
      k.text('IMPORTANT INFORMATION',0,-254,{size:30,font:SER,weight:700,tracking:4,fill:INK,small:true});const s={size:15.5,font:'Liberation Sans Narrow',weight:400},rows=fine(k,s);for(let i=0;i<30;i++)k.text(rows[i%rows.length],-420,-222+i*18.5,{...s,align:'left',fill:'#3c2a1c',small:true,quiet:true})})}
    slip(k,470,606,690,146,CLICK.wall+.22,-1.5,()=>{k.circle(-292,0,12,'#7a2a22');k.text('Probably fine.',26,26,{size:80,font:SER,weight:700,fill:INK})});
    slip(k,1044,470,420,124,CLICK.man+.18,2.5,()=>{k.circle(-180,-1,10,'#7a2a22');k.text('Man objects.',18,17,{size:52,font:SER,weight:700,fill:INK})});
  });
  pill(k,470,430,12.58,CLICK.wall,{scale:1.35});pill(k,1012,480,13.66,CLICK.man,{scale:1.2});
}
let rowsMemo;const fine=(k,s)=>rowsMemo??=k.wrap(FINE,842,s);

export default defineAd({
  id:'were-you-summarized',title:'Bullet, Poynt & Associates',tagline:'We read the whole thing.',seconds:15,
  cast:{lawyer:{name:'Mr. Bullet',rig:rig('0936_petite_academic','0676_average_formal')},gran:{name:'Grandma',rig:rig('0402_broad_knitwear')},best:{name:'Best Man',rig:rig('119_broad_tailored')}},
  draw(k){
    if(k.t<CUT.a)opening(k);else if(k.t<CUT.scale){                                    // exhibits sit side by side; the camera strides between them
      const x=k.keys([[CUT.b-.16,0],[CUT.b+.16,1280],[CUT.c-.16,1280],[CUT.c+.16,2560]],'inOut');
      [letter,grandma,speech].forEach((f,i)=>{const dx=i*1280-x;if(Math.abs(dx)<1279)k.layer({x:dx,clip:[0,0,1280,720]},()=>f(k))});
    }else if(k.t<CUT.end)scales(k);else endCard(k);
    [CUT.a,CUT.scale,CUT.end].forEach(at=>columnWipe(k,at));
    k.vignette(.32,'20,6,2');
  },
  sound(s){
    const parts=[{voice:'strings',pattern:'x.......x.......',octave:3,length:8,gain:.5},{voice:'bass',mode:'fifth',pattern:'x...x...x...x...',octave:1,length:3,gain:.5}];
    s.music({bpm:120,chords:'Dm Bb Gm A Dm',drums:{tom:'X.....xxX.......',boom:'x...............'},parts,
      melody:[{voice:'brass',gain:.46,notes:'D4:3 D4:1 A4:4 F4:2 E4:2 D4:4 | Bb4:3 A4:1 G4:4 F4:4 D4:4 | G4:3 A4:1 Bb4:4 D5:4 C5:2 Bb4:2 | A4:6 G4:2 A4:8 | D5:8'},{voice:'brass',gain:.26,notes:'D3+A3:8 A3+D4:8 | Bb2+F3:16 | G3+D4:16 | A3+E4:16'}]},{from:0,to:8.25,gain:.6});
    s.music({bpm:120,chords:'Bb C D',beatsPerChord:2,drums:{tom:'x.x.x.x.xxxxxxxx',boom:'x.......'},parts,melody:[{voice:'brass',gain:.5,notes:'Bb4:4 D5:4 C5:4 E5:4 F#5:12'},{voice:'strings',gain:.4,notes:'F5:8 G5:8 A5:12'}]},{from:8.25,to:10.75,gain:.58});
    // Final cadence, then they are interrupted by their own small print.
    s.music({bpm:120,chords:'D',drums:{crash:'x...............................',boom:'x.......x.......'},parts:[{voice:'strings',pattern:'x...............',octave:3,length:12,gain:.6}],melody:[{voice:'brass',gain:.5,notes:'A4:2 A4:1 A4:1 D5:8'},{voice:'brass',gain:.3,notes:'D3+F#3+A3:12'}]},{from:10.75,to:12.95,gain:.6,fadeOut:.03});
    s.q('impact_boom',1.12,{gain:.32});s.q('impact_thud',1.12,{gain:.4});
    [CUT.a,CUT.scale,CUT.end].forEach(a=>s.q('whoosh_slow',a-.35,{gain:.24,rate:1.5}));[CUT.b,CUT.c].forEach(a=>s.q('whoosh_fast',a-.2,{gain:.22}));
    s.q('paper_rustle',2.5,{gain:.3,to:3.12});s.q('paper_rustle',6.5,{gain:.3,to:7.2});
    Object.values(CLICK).forEach(a=>{s.q('commercial_pop',a-.3,{gain:.2,rate:1.3});s.q('camera_click',a,{gain:.4});s.q('commercial_whoosh_in',a+.02,{gain:.2,rate:2.4,to:a+.24});s.q('impact_slap',a+.23,{gain:.32,rate:.8})});
    s.q('impact_metal_clang',7.44,{gain:.22,rate:.7});s.q('paper_rustle',8.8,{gain:.24});s.q('gameshow_wheel_tick',8.85,{gain:.2,rate:1.4});s.q('gameshow_wheel_tick',9.65,{gain:.2,rate:1.6,to:10.25});
    s.q('paper_rustle',12.2,{gain:.34,to:12.95});
    s.music({bpm:120,melody:[{voice:'strings',gain:.5,notes:'C#4+E4+G4:5'}]},{from:13.5,to:14,gain:.22,fadeOut:.01});
    s.music({bpm:120,melody:[{voice:'pluck',notes:'A3:1 D3:6',gain:.8}]},{from:14.4,to:15,gain:.3});
  }
});
