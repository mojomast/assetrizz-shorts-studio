import {defineAd,rig} from '../kit.mjs';
// BENCHMAXX: extreme supplements for models with an exam coming up. 140 bpm.
const B=60/140,b=n=>n*B;
const T={tub:b(4),chart:b(8),zoom:b(11),land:b(13),reps:b(15),door:b(22),end:b(28)};
const G='#c4ff0e',D='#8fc400',K='#090b07',K2='#14180e',K3='#1f2615',W='#f6f8ee',HOT='#ff5a1f';
const F='Anton',S='Liberation Sans Narrow',LEAN=-.2;
const TUBS=[b(29.5),b(30.5)],NUDGE=[b(32),b(33),b(34)];
const shove=(k,list,soft=8)=>list.reduce((v,q)=>v+(k.t>=q?Math.exp(-(k.t-q)*soft):0),0),windup=(k,list)=>list.reduce((v,q)=>v+k.keys([[q-.2,0],[q-.06,1],[q,0]]),0);
const PUSH=[T.door+.42,T.door+.95,T.door+1.48];
const hit=(k,at,rate=9)=>k.t<at?0:Math.exp(-(k.t-at)*rate);

function slashes(k,{speed=1,tone=K2,tone2=K3,acid=.0}={}){
  k.bg(K);const step=230,off=(k.t*190*speed)%step;
  for(let i=-3;i<9;i++){const x=i*step+off,w=60+70*k.rnd((i-Math.floor(k.t*190*speed/step)+90),1);k.poly([[x,740],[x+300,-20],[x+300+w,-20],[x+w,740]],i%2?tone:tone2)}
  if(acid)for(const [x,w,v] of [[-40,16,1],[1130,34,.6],[1184,10,.6]])k.poly([[x+20*k.wave(.5,v),740],[x+300,-20],[x+300+w,-20],[x+w,740]],G,{alpha:acid});
}
// Distress: chips and scratches knocked out of whatever was printed.
function grit(k,x,y,w,h,color,seed=0,n=46){
  for(let i=0;i<n;i++){const q=i+seed*91,X=x+k.rnd(q)*w,Y=y+k.rnd(q,1)*h,l=6+k.rnd(q,2)**3*64,z=.8+k.rnd(q,3)*2.6;k.poly([[X,Y],[X+l*.5,Y-l*.28-z],[X+l,Y-l*.52],[X+l*.46,Y-l*.2+z]],color)}
}
// Leaning, chipped headline that arrives like a dropped weight. Left aligned.
function slam(k,str,x,y,size,at,{fill=W,bg,ink=K,seed=1,max=900,to=99}={}){
  if(k.t<at||k.t>=to)return;const u=k.p(at,at+.16,'expoIn'),kick=hit(k,at+.16,11),w=Math.min(max,k.measure(str,{size,font:F,weight:400,tracking:1}));
  k.layer({x:x+w/2,y:y-size*.42,skew:LEAN,scale:k.mix(2.5,1,u)*(1+.05*kick*Math.sin(k.t*60)),alpha:Math.min(1,u*5+.1),rot:-3*(1-u)},()=>{
    if(bg)k.rect(-w/2-26,-size*.6,w+52,size*1.2,bg);
    k.text(str,0,size*.42,{size,font:F,weight:400,tracking:1,fill:bg?ink:fill,max});
    grit(k,-w/2-20,-size*.46,w+20,size*1.02,bg?bg:K,seed,bg?24:40);
  });
}
function bolt(k,x1,y1,x2,y2,seed,{width=9,color=G}={}){
  const f=Math.floor(k.t*7),p=[],n=9;for(let i=0;i<=n;i++){const u=i/n,j=(i&&i<n)?(k.rnd(i+seed*17,f%5)-.5)*110:0;p.push([k.mix(x1,x2,u)+j,k.mix(y1,y2,u)+j*.25])}
  k.line(p,color,width*2.4,{alpha:.18});k.line(p,color,width,{join:'miter'});k.line(p,W,width*.36,{join:'miter'});
  k.line([p[4],[p[4][0]+(seed%2?90:-90),p[4][1]+70],[p[4][0]+(seed%2?84:-84),p[4][1]+130]],color,width*.5,{join:'miter'});
}
// The tub. (x,y) is the middle of its base; R its radius.
function tub(k,x,y,R,{spin=0,rot=0,sx=1,sy=1,flavour,label=G,accent=K}={}){
  const ry=R*.13,hb=R*1.72,hl=R*.42,rl=R*.94,c=k.ctx;
  const cyl=(r,y0,y1,e=ry)=>{c.beginPath();c.moveTo(-r,y0);c.lineTo(-r,y1);c.ellipse(0,y1,r,e,0,Math.PI,0,true);c.lineTo(r,y0);c.ellipse(0,y0,r,e,0,0,Math.PI,false);c.closePath()};
  const wrap=(str,yy,size,o={})=>{const s={size,font:F,weight:400},chars=[...str],ws=chars.map(q=>k.measure(q,s)+(o.tracking??0));let tot=ws.reduce((a,v)=>a+v,0),f=o.max&&tot>o.max?o.max/tot:1,q=-tot*f/2;
    chars.forEach((ch,i)=>{const a=(q+ws[i]*f/2)/R+spin;q+=ws[i]*f;const co=Math.cos(a);if(co<.12)return;k.layer({x:R*Math.sin(a),y:yy+ry*co,sx:co,rot:-Math.sin(a)*7,skew:LEAN},()=>k.text(ch,0,0,{...s,size:size*f,fill:o.fill??K,quiet:true}))})};
  k.layer({x,y,rot,sx,sy},()=>{
    k.ellipse(0,6,R*1.12,ry*1.25,'#00000090');
    cyl(R,-hb,-ry*.4);k.ink(k.lin(-R,0,R,0,[0,'#050604'],[.16,'#3b4133'],[.3,'#15180f'],[.7,'#0c0e08'],[.9,'#30362a'],[1,'#040503']));
    // label
    const l0=-hb*.89,l1=-hb*.1;cyl(R,l0,l1);k.ink(label);
    c.save();cyl(R,l0,l1);c.clip();
    for(const v of [-1.5,-1.22,.98,1.26,3,3.4,3.8]){const a=v+spin,co=Math.cos(a);if(co>.05)k.poly([[R*Math.sin(a),l1+ry*2],[R*Math.sin(a+.3),l1-hb*.24],[R*Math.sin(a+.44),l1-hb*.24],[R*Math.sin(a+.2),l1+ry*2]],accent)}
    c.restore();
    cyl(R*1.001,l0+hb*.27,l0+hb*.565);k.ink(accent);
    wrap('BENCHMAXX',l0+hb*.505,R*.5,{fill:label,max:R*1.72});
    wrap('PASS THE TEST',l0+hb*.185,R*.2,{fill:accent,max:R*1.5,tracking:R*.012});
    if(flavour)wrap(flavour,l1-hb*.045,R*.19,{fill:accent,max:R*1.9});else wrap('5 KG OF ANSWERS',l1-hb*.055,R*.18,{fill:accent,max:R*1.6});
    c.save();cyl(R,l0,l1);c.clip();for(let i=0;i<26;i++){const X=(k.rnd(i,5)*2-1)*R,Y=k.mix(l0,l1,k.rnd(i,6));k.poly([[X,Y],[X+R*.09,Y-R*.03],[X+R*.05,Y+R*.012]],i%3?accent:label,{alpha:.8})}c.restore();
    // sheen over everything
    cyl(R,-hb,-ry*.4);k.ink(k.lin(-R,0,R,0,[0,'#000000b8'],[.13,'#00000030'],[.2,'#ffffff66'],[.27,'#ffffff10'],[.62,'#00000000'],[.86,'#00000060'],[.93,'#ffffff20'],[1,'#000000c0']));
    // neck and ridged lid
    cyl(R*.9,-hb-R*.07,-hb+ry*.1);k.ink('#050604');
    const y1=-hb-R*.07,y0=y1-hl;cyl(rl,y0,y1);k.ink('#0c0e09');
    const N=44;for(let i=0;i<N;i++){const a=(i/N)*6.2832+spin*1.0,co=Math.cos(a),si=Math.sin(a);if(co<=.03)continue;const w=rl*6.2832/N*.56*co,X=rl*si,l=Math.round(k.clamp(34+70*co*(.6+.4*Math.sin(a*1+2.4))+(Math.abs(si+.62)<.09?80:0),10,190));k.rr(X-w/2,y0+ry*co+R*.05,w,hl-R*.09,w*.4,`rgb(${l},${l+6},${l-8})`)}
    cyl(rl*1.012,y1-R*.05,y1+R*.01);k.ink(k.lin(-R,0,R,0,D,G,'#eaffa0',G,'#5c7f00'));
    k.ellipse(0,y0,rl,ry,k.lin(-R,y0,R,y0,'#23281b','#4a5140','#1a1e13'),{stroke:'#6b7560',width:R*.012});
    k.ellipse(0,y0,rl*.8,ry*.78,'#171b11',{stroke:'#39402e',width:R*.014});
    k.layer({y:y0,sy:.15},()=>k.poly([[-R*.1,-R*.42],[R*.3,-R*.42],[R*.06,-R*.06],[R*.32,-R*.06],[-R*.2,R*.5],[-R*.04,R*.08],[-R*.3,R*.08]],G));
  });
}
// A plate for the bar: a small, very impressive chart.
function plate(k,x,y,s,u,seed=0){
  k.layer({x,y,scale:s},()=>{k.rr(-70,-84,140,168,14,'#2a3120',{stroke:'#4d5840',width:5});k.rr(-58,-72,116,144,6,K);
    for(let i=0;i<4;i++){const h=(26+i*25+10*Math.sin(k.t*14+i+seed))*u;k.rect(-48+i*25,64-h,19,h,i===3?G:W)}k.line([[-54,66],[54,66]],'#77836a',4)});
}
function barbell(k,x,y,s,u,tilt=0){k.layer({x,y,scale:s,rot:tilt},()=>{k.line([[-372,0],[372,0]],'#59634c',17);k.line([[-372,-3],[372,-3]],'#cfd8c0',5);for(const d of [-1,1]){plate(k,d*342,0,.86,u,d);plate(k,d*266,0,1.14,u,d+3);k.rr(d*196-9,-24,18,48,5,G)}})}

function weak(k){
  slashes(k,{speed:.25,tone:'#1b1e18',tone2:'#25291f'});
  const sh=2.2*k.wave(13);
  k.layer({alpha:.9},()=>k.ellipse(950,668,330,26,'#00000070'));
  k.actor('bot',950+sh,672,1.35,{motion:'strain',emotion:'nervous',rot:1.4*k.wave(6)});
  barbell(k,950+sh,414+4*k.wave(3.3),.74,.22,3*k.wave(3.3));
  for(let i=0;i<4;i++){const u=(k.t*1.6+i/4)%1,d=i%2?1:-1;k.layer({x:950+d*(110+90*u),y:190-60*Math.sin(u*3)+90*u*u,rot:d*30,alpha:1-u},()=>{k.circle(0,0,8,'#9fd8ff');k.poly([[-7,-3],[0,-22],[7,-3]],'#9fd8ff')})}
  slam(k,'WEAK',90,300,220,0,{seed:2});slam(k,'SCORES?',80,520,190,b(1),{seed:3,fill:G,max:500});
}
function hero(k){
  const a=T.tub,u=k.p(a,a+.2,'in'),kick=hit(k,a+.2,8);
  slashes(k,{speed:2.4,acid:1});
  k.cam({shake:16*kick,zoom:k.tween(a+.2,T.chart,1,1.07,'linear'),x:640,y:380},()=>{
    if(u>=1){bolt(k,250,-30,420,560,1);bolt(k,1120,-30,930,470,2,{width:7});bolt(k,640,-60,700,190,3,{width:5})}
    k.poly([[60,690],[180,640],[1130,640],[1240,690]],K3);k.poly([[60,690],[1240,690],[1240,800],[60,800]],G);
    for(let i=0;i<14;i++){const o=k.p(a+.2,a+.75),d=i<7?-1:1;k.poly([[640+d*(250+o*(120+i%7*52)),655-o*(40+60*k.rnd(i))],[640+d*(262+o*(120+i%7*52)),640-o*(40+60*k.rnd(i))],[640+d*(276+o*(120+i%7*52)),660-o*(40+60*k.rnd(i))]],G,{alpha:1-o})}
    const sq=kick*.12*Math.cos((k.t-a)*40);
    tub(k,640,k.mix(-60,658,u),232,{spin:k.tween(a,a+.95,-1.6,0,'out'),rot:(1-u)*14,sx:1+sq,sy:1-sq});
  });
  k.layer({x:1052,y:300,rot:-9,scale:k.p(a+.5,a+.75,'back')},()=>{k.star(0,0,158,HOT,{points:16,inner:.84,rot:k.t*20});k.text('100%',0,-18,{size:78,font:F,weight:400,fill:W});k.text('PURE ANSWERS',0,36,{size:35,font:F,weight:400,fill:K})});
}
function chart(k){
  const z=k.keys([[T.zoom-.12,0],[T.zoom,-.004,'out'],[T.zoom+.62,1,'expoOut']]),base=616,top=130,H=base-top;
  // The scale travels from 0-100 to 99.1-99.42. Everything honest falls off the bottom.
  const zz=k.clamp(z),lo=99.1*(1-(1-zz)**3),hi=k.mix(100,99.46,zz),Y=v=>base-(v-lo)/(hi-lo)*H,shake=9*hit(k,T.zoom,5)+16*hit(k,T.land,9);
  slashes(k,{speed:.6});
  k.cam({shake,zoom:1+.02*zz},()=>{
    for(let i=0;i<=10;i++){const y=Y(i*10);if(y<base+2&&y>-20)k.line([[214,y],[1190,y]],'#3a4430',2)}
    for(let i=1;i<=4;i++){const y=Y(99.1+i*.08);if(zz>.3)k.line([[214,y],[1190,y]],'#3a4430',2,{alpha:zz})}
    const y100=Y(100),up=k.t<T.zoom?(.5-.5*Math.cos((k.t-T.chart)/B*Math.PI)):0;
    const col=(x,w,v,fill,name,num)=>{const y=Y(v),h=base-y;k.poly([[x+w,y],[x+w+34,y-20],[x+w+34,base-20],[x+w,base]],fill===G?'#5c7f00':'#747c69');k.poly([[x,y],[x+34,y-20],[x+w+34,y-20],[x+w,y]],fill===G?'#e6ff8f':'#ffffff');k.rect(x,y,w,h,fill);
      if(fill===G){k.layer({clip:[x,y,w,h]},()=>{for(let i=0;i<9;i++)k.poly([[x-60+i*60,base],[x+60+i*60,base-230*Math.max(.2,zz)],[x+76+i*60,base-230*Math.max(.2,zz)],[x-34+i*60,base]],D,{alpha:.55});grit(k,x,y,w,h,K,5,26)})}
      k.text(num,x+w/2,fill===G||zz<.5?y+62:y-34,{size:46,font:F,weight:400,fill:fill===G||zz<.5?K:W});
      k.text(name,x+w/2,base+52,{size:40,font:F,weight:400,fill:fill===G?G:W});return y};
    col(330,190,99.12,W,'BEFORE','99.12');const ya=col(810,250,99.3,G,'AFTER','99.30');
    k.line([[214,40],[214,base],[1200,base]],W,8,{cap:'butt',join:'miter'});
    if(y100>-60){k.line([[240,y100],[1190,y100]],'#59634c',20);k.line([[240,y100-4],[1190,y100-4]],'#dbe4cb',6)}
    // Pull-ups on the hundred line, then the line leaves.
    if(k.t<T.land-.32)k.actor('bot',650,y100+k.mix(348,296,up),1.05,{motion:'hang',from:T.chart,shadow:false,rot:3*k.wave(1.1)*(1-up)});
    else{const f=k.p(T.land-.32,T.land,'in'),sq=.2*hit(k,T.land,10)*Math.cos((k.t-T.land)*30)*(k.t>=T.land);k.actor('bot',952,k.mix(-60,ya-8,f),.66,{motion:'flex',from:T.land,emotion:'triumphant',shadow:false,sy:1-sq,sx:1+sq})}
    if(k.t>=T.land)k.burst(952,ya,T.land,{color:G,r0:120,r1:260,count:16,width:9});
  });
  // the axis label is the joke, so it gets a circle
  const n=lo<.05?'0':lo.toFixed(1),pop=k.p(T.zoom+.5,T.zoom+.75,'back');
  k.text(n,176,632,{size:k.mix(46,66,zz),font:F,weight:400,align:'right',fill:zz>.5?G:W,quiet:true});
  if(pop>0)k.layer({x:112,y:610,scale:pop,rot:-6},()=>k.ellipse(0,0,98,58,null,{stroke:HOT,width:8}));
  slam(k,'+0.18%',262,300,170,T.land,{fill:W,seed:7,max:520});slam(k,'GAINS',262,450,120,T.land+.12,{bg:G,seed:8});
}
function reps(k){
  const a=T.reps,q=(k.t-a)/(2*B),up=.5-.5*Math.cos(q*6.2832),th=[a,b(17),b(19)];
  slashes(k,{speed:1.6,acid:.9});
  const sh=th.reduce((v,x)=>v+13*hit(k,x+.16,10),0);
  k.cam({shake:sh},()=>{
    k.poly([[660,720],[730,650],[1300,650],[1300,720]],G);
    k.actor('bot',960,684,1.4,{motion:'press',from:a,emotion:'triumphant',shadow:false});
    barbell(k,960,684-1.4*k.mix(200,328,Math.sqrt(up)),.78,.75+.35*k.p(a,T.door),1.2*k.wave(1.17));
  });
  slam(k,'MATHS 104%',70,230,150,th[0],{seed:11,max:520});
  slam(k,'LAW 99.9',70,410,150,th[1],{seed:12,fill:G,max:590});
  slam(k,'REASONING: YES',84,592,112,th[2],{seed:13,bg:G,max:560});
}
function door(k){
  const push=PUSH.reduce((v,x)=>v+(k.t>=x?Math.exp(-(k.t-x)*8):0),0),wind=PUSH.reduce((v,x)=>v+k.keys([[x-.26,0],[x-.08,1],[x,0]]),0),jig=3*push*Math.sin(k.t*70),give=k.p(PUSH[2]+.35,PUSH[2]+.6);
  k.bg('#d9d6cb');k.rect(-40,560,1360,200,'#a9a698');k.rect(-40,548,1360,14,'#8f8c7e');
  k.rect(0,0,1280,58,'#c9c6ba');k.rr(420,26,440,18,6,'#f7f6ef');
  k.layer({x:jig},()=>{ // one ordinary door
    k.rr(618,112,374,520,6,'#6e7268');k.rect(636,130,338,490,'#8fa3a4');k.rect(636,130,338,490,k.lin(636,130,974,620,'#c4d3d2','#8fa3a4','#a9babb'));k.poly([[690,130],[770,130],[650,420],[636,420],[636,290]],'#ffffff40');
    k.rr(916,330,20,150,10,'#3c4038');k.rr(913,326,26,18,6,'#2a2d27');k.rr(913,466,26,18,6,'#2a2d27');
    k.rr(796,226,150,74,8,'#23261f');k.text('PULL',871,281,{size:52,font:'Inter',weight:800,fill:'#ffffff'});
  });
  k.actor('bot',652+34*push-40*wind,668,1.12,{motion:give>0?'defeat':'push',from:give>0?PUSH[2]+.35:T.door,emotion:give>0?'exhausted':'confident',rot:7*push-6*wind-3*give});
  PUSH.forEach(x=>k.burst(806,390,x,{color:'#23261f',r0:26,r1:80,count:8,width:5,dur:.3}));
  k.text('Real-world use:',84,176,{size:45,font:'Inter',weight:500,fill:'#23261f',align:'left',alpha:k.p(T.door+.08,T.door+.25)});
  k.text('not recommended',84,230,{size:45,font:'Inter',weight:800,fill:'#23261f',align:'left',alpha:k.p(T.door+.3,T.door+.45)});
  k.layer({x:1010,y:180,scale:k.p(PUSH[1],PUSH[1]+.2,'back')},()=>{k.rr(20,0,216,104,8,K);k.text('CONFIDENCE',128,34,{size:24,font:S,weight:700,fill:W});k.text('99.9%',128,86,{size:48,font:F,weight:400,fill:G})});
}
function endCard(k){
  const a=T.end;slashes(k,{speed:.9,acid:0});
  k.cam({shake:15*hit(k,a+.16,9)+8*hit(k,TUBS[0]+.14,10)+8*hit(k,TUBS[1]+.14,10)},()=>{
    k.poly([[-60,408],[1340,312],[1340,800],[-60,800]],G);k.poly([[-60,392],[1340,296],[1340,304],[-60,400]],W);
    grit(k,0,440,1280,250,D,21,50);
    slam(k,'BENCHMAXX',74,290,250,a,{seed:22,max:900});
    k.layer({x:92,y:462,skew:LEAN},()=>{k.kinetic('Pass the test.',0,0,{start:a+.26,stagger:.05,dur:.22,style:'slide',size:58,font:F,weight:400,fill:K,align:'left'});k.kinetic('Only the test.',0,70,{start:a+.42,stagger:.05,dur:.22,style:'slide',size:58,font:F,weight:400,fill:K,align:'left'})});
    // Still going.
    const nd=shove(k,NUDGE)-windup(k,NUDGE);
    if(k.t>b(31))k.actor('bot',528+22*nd,k.tween(b(31),b(31)+.35,1060,690,'back'),.72,{motion:'push',from:b(31),emotion:'confident',shadow:false,rot:6*nd});
    [[TUBS[0],730,'Training Data','#ffffff'],[TUBS[1],1085,'Also Training Data',HOT]].forEach(([at,x,name,label],i)=>{
      if(k.t<at)return;const u=k.p(at,at+.16,'in'),sq=.16*hit(k,at+.16,9)*Math.cos((k.t-at)*34);
      const nud=i?0:shove(k,NUDGE);
      tub(k,x+12*nud,k.mix(-80,604,u),128,{rot:4*nud,spin:.12*k.wave(.3,i*.4),label,sx:1+sq,sy:1-sq,flavour:'FLAVOUR '+(i+1)});
      k.layer({x,y:656,skew:LEAN,scale:k.p(at+.14,at+.32,'back')},()=>{k.rect(-160,-30,320,56,K);k.text(name,0,13,{size:36,font:F,weight:400,fill:W,max:296})});
    });
  });
  k.legal('Not evaluated on anything outside the tub. May cause overfitting.',{fill:'#090b07d8',y:707,size:17,weight:700});
}
const loop=(id,duration,p,q)=>({id,name:id,duration,loop:true,keys:[{at:0,...p},{at:.5,...q},{at:1,...p}]}),pose=(l,r,h=0)=>({left_wrist:l,right_wrist:r,head_angle:h});
export default defineAd({
  id:'benchmaxx',title:'BenchMaxx',tagline:'Pass the test. Only the test.',seconds:15,
  cast:{bot:{name:'Unit',rig:rig('2073_plussize_robot_cassette_futurism')}},
  motions:[loop('strain',.3,pose([-60,-40],[60,-52],-4),pose([-60,-52],[60,-40],4)),loop('hang',2*B,pose([-120,-640],[120,-640],-3),pose([-120,-430],[120,-430],3)),
    loop('press',2*B,pose([-70,-90],[70,-90],-2),pose([-80,-440],[80,-440],2)),loop('flex',B*2,pose([-140,-560],[140,-560],-5),pose([-150,-600],[150,-600],5)),
    loop('push',1,pose([330,-420],[90,-420],6),pose([330,-420],[90,-420],6)),loop('defeat',2,pose([30,40],[-10,40],14),pose([30,46],[-10,46],17))],
  draw(k){
    if(k.t<T.tub)weak(k);else if(k.t<T.chart)hero(k);else if(k.t<T.reps)chart(k);else if(k.t<T.door)reps(k);else if(k.t<T.end)door(k);else endCard(k);
    // Diagonal slash cuts, on the bar.
    for(const at of [T.tub,T.chart,T.reps]){const u=(k.t-at)/.3+.5;if(u<=0||u>=1)continue;const h=k.ease.inOut(k.clamp(u*2)),g=k.ease.inOut(k.clamp(u*2-1));[[0,G],[1,W],[2,K]].forEach(([i,c])=>{const L=-360+1700*g+i*0,Rr=-360+1700*h-i*70*(1-g);if(Rr>L)k.poly([[L,730],[L+330,-10],[Rr+330,-10],[Rr,730]],c)})}
  },
  sound(s){
    const riff={bpm:140,chords:'E5 E5 G5 D5',parts:[{voice:'saw',pattern:'x.xx.xx.x.xx.x.x',mode:'root',octave:2,gain:.6},{voice:'acid',pattern:'x.xx.xx.x.xx.x.x',mode:'root',octave:1,gain:.5},{voice:'saw',pattern:'x.....x.........',mode:'chord',octave:3,gain:.3,length:3}],drums:{kick:'X...X...X...X.x.',snare:'....X.......X...',hat:'x.xxx.xxx.xxx.xx'}};
    s.music({bpm:140,chords:'E5',parts:[{voice:'saw',pattern:'x.xx.xx.x.xx.x.x',mode:'root',octave:2,gain:.6}],drums:{kick:'X...X...X...X...',tom:'............xxxx'}},{from:0,to:T.tub,gain:.45});
    s.music(riff,{from:T.tub,to:T.door,gain:.58,fadeOut:.01});
    s.music({bpm:140,chords:'E5',beatsPerChord:32,parts:[{voice:'saw',pattern:'x.xx.xx.x.xx.x.x',mode:'root',octave:2,gain:.6,to:b(4)-.01}],drums:{kick:'X...X...X...X...',snare:'....X.......X...',hat:'x.xx'},drumTo:b(4)-.01,melody:[{voice:'saw',notes:'E3+B3+E4:11',at:b(4),gain:.5},{voice:'sub',notes:'E1:11',at:b(4),gain:.6}]},{from:T.end,to:15,gain:.58,fadeOut:.35});
    s.q('impact_boom',T.tub+.18,{gain:.5});s.q('thunder_roll',T.tub+.3,{gain:.3,to:T.chart});s.q('impact_metal_clang',T.chart+.05,{gain:.25});
    s.q('riser_short',T.zoom-.1,{gain:.35,to:T.land-.05});s.q('impact_crash',T.land,{gain:.35});
    [T.reps,b(17),b(19)].forEach(t=>s.q('impact_metal_clang',t+.14,{gain:.4,rate:.8}));
    s.bed('amb_office',T.door,T.end,.16,{fadeIn:.02,fadeOut:.02});PUSH.forEach((t,i)=>{s.q('impact_thud',t,{gain:.5});s.q('door_locked_rattle',t+.03,{gain:.3,to:t+.4})});
    NUDGE.forEach(t=>s.q('impact_thud',t,{gain:.3,rate:1.3}));s.q('impact_boom',T.end+.14,{gain:.4});TUBS.forEach(t=>s.q('impact_thud',t+.14,{gain:.5}));
  }
});
