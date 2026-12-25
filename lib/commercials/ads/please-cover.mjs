import {defineAd,rig} from '../kit.mjs';
// PLEASECOVER: a paper-cut shadow-box insurance ad. Navy, cream and one red.
const N={ink:'#0f1d3a',deep:'#182b52',mid:'#24406f',soft:'#3f6096',pale:'#9fb4cc',cream:'#fbf3e2',sand:'#eedcbd',red:'#dd4335'};
const SOFT='Bitter',TXT='DM Sans',QUOTE='do it again but GOOD this time';
const CUT=[5,7.5,11.25];
const lights=[2.5,2.8125,3.125,3.4375,3.75,4.0625];
const paper=(k,o,fn)=>k.layer({shadow:[2,7,9,'#0a142b80'],...o},fn);

// A sheet with a soft cut edge along the top.
function sheet(k,y,color,{amp=26,len=560,ph=0,shade='#0a142b66'}={}){
  k.layer({shadow:[0,-7,13,shade]},()=>{const c=k.ctx;c.beginPath();c.moveTo(-60,900);
    for(let x=-60;x<=1340;x+=20)c.lineTo(x,y+amp*Math.sin(x/len*6.283+ph)+amp*.35*Math.sin(x/len*14.3+ph*2));c.lineTo(1340,900);c.closePath();k.ink(color)});
}
// Shadow-box rim: a frame of paper with a wavy hole.
function rim(k,inset,color,seed=0){
  k.layer({shadow:[0,6,14,'#050b1ca0']},()=>{const c=k.ctx;c.beginPath();c.rect(-90,-90,1460,900);
    const n=96;for(let i=0;i<=n;i++){const a=i/n*6.2832,p=x=>Math.sign(x)*Math.abs(x)**.23,w=inset+7*Math.sin(a*7+seed)+4*Math.sin(a*13+seed*2),X=640+(640-w)*p(Math.cos(a)),Y=360+(360-w)*p(Math.sin(a));i?c.lineTo(X,Y):c.moveTo(X,Y)}
    c.closePath();c.fillStyle=color;c.fill('evenodd')});
}
function fibres(k,color,n=150){for(let i=0;i<n;i++){const x=k.rnd(i)*1280,y=k.rnd(i,1)*720,a=k.rnd(i,2)*6.3;k.line([[x,y],[x+9*Math.cos(a),y+9*Math.sin(a)]],color,1)}}
// The little light on everything you own. Opens, then looks at you.
function eye(k,x,y,r,at,[tx,ty],shut=99){
  const open=Math.max(0,k.p(at,at+.22,'back')*(1-k.p(shut,shut+.2))),look=k.p(at+.24,at+.5,'back'),a=Math.atan2(ty-y,tx-x);
  k.circle(x,y,r*1.35,N.cream);k.circle(x,y,r*1.08,N.ink);
  if(open<=.02)return k.line([[x-r*.55,y],[x+r*.55,y]],N.soft,Math.max(2,r*.16));
  k.ellipse(x+Math.cos(a)*r*.42*look,y+Math.sin(a)*r*.42*look,r*.56,r*.56*Math.min(1.1,open),look>.5?N.red:N.sand);
  k.circle(x+Math.cos(a)*r*.42*look-r*.17,y+Math.sin(a)*r*.42*look-r*.17,r*.13,N.cream);
}
function beam(k,x,y,at,[tx,ty]){
  const u=k.p(at+.26,at+.55);if(u<=0)return;const a=Math.atan2(ty-y,tx-x),w=74,px=-Math.sin(a)*w,py=Math.cos(a)*w,X=k.mix(x,tx,u),Y=k.mix(y,ty,u);
  k.poly([[x,y],[X+px*u,Y+py*u],[X-px*u,Y-py*u]],k.lin(x,y,tx,ty,'#ff6a55b0','#ff6a5522'),{alpha:.75});
}
// Symbol: a hand being held by a gripper. Roughly 200 wide.
function mark(k,x,y,s,{u=1}={}){
  paper(k,{x,y,scale:s},()=>k.circle(0,0,104,N.red));
  k.layer({x,y,scale:s},()=>{
    const g=(1-u)*70,wide=(1-u)*26;
    k.layer({x:-g},()=>{k.rr(-88,-25,34,50,7,N.deep);k.rr(-58,-27,72,54,24,N.cream)});
    k.layer({x:g},()=>{k.rr(56,-21,34,42,6,N.deep);for(const d of [-1,1])k.line([[58,8*d],[48,(42+wide)*d],[10,(46+wide)*d],[-10,(30+wide)*d]],N.deep,15);k.circle(57,0,15,N.pale)});
    k.layer({x:-g},()=>{for(let i=0;i<3;i++)k.line([[2,-13+i*13],[27,-13+i*13]],N.cream,12.5);for(let i=0;i<2;i++)k.line([[4,-6.5+i*13],[26,-6.5+i*13]],'#d9c6a4',1.8);k.line([[-34,-14],[-14,-40],[2,-49]],N.cream,15)});
  });
}
function clipboard(k,x,y,s,{face='smile',sx=1,rot=0}={}){
  paper(k,{x,y,scale:s,sx,rot},()=>{k.rr(-92,-118,184,240,12,N.red);k.rr(-80,-98,160,208,5,N.cream);k.rr(-36,-130,72,30,8,N.pale);k.circle(0,-122,6,N.deep)});
  k.layer({x,y,scale:s,sx,rot},()=>{
    if(face==='smile'){k.circle(-30,-18,8,N.deep);k.circle(30,-18,8,N.deep);k.arc(0,12,38,112,248,{stroke:N.deep,width:8});k.circle(-52,14,9,'#f2b6a4');k.circle(52,14,9,'#f2b6a4')}
    else if(face==='quote'){k.text('YOU, TUESDAY, 23:41',0,-72,{size:12,font:TXT,weight:800,fill:N.red,small:true});['do it again','but GOOD','this time'].forEach((r,i)=>k.text(r,0,-30+i*34,{size:25,font:TXT,weight:800,fill:N.deep}));k.line([[-58,64],[58,64]],N.pale,3);k.line([[-58,80],[30,80]],N.pale,3)}
    else heart(k,0,8,1.05,N.red);
  });
}
function heart(k,x,y,s,color,half=0){k.layer({x,y,scale:s},()=>{const c=k.ctx;if(half>=0){c.beginPath();c.moveTo(0,-22);c.bezierCurveTo(18,-58,68,-40,54,-2);c.bezierCurveTo(46,20,14,38,0,54);if(half)c.lineTo(-9,30),c.lineTo(9,12),c.lineTo(-7,-6);c.closePath();k.ink(color)}if(half<=0){c.beginPath();c.moveTo(0,-22);c.bezierCurveTo(-18,-58,-68,-40,-54,-2);c.bezierCurveTo(-46,20,-14,38,0,54);if(half)c.lineTo(-9,30),c.lineTo(9,12),c.lineTo(-7,-6);c.closePath();k.ink(color)}})}

function kitchen(k){
  const target=[418,292],[a,b,c,d,e,f]=lights,look=at=>k.p(at+.24,at+.55,'back');
  k.cam({x:k.tween(2.3,5,640,622,'inOut'),y:k.tween(2.3,5,360,372,'inOut'),zoom:k.tween(0,5,1.0,1.045,'inOut')},()=>{
    k.bg(N.mid);fibres(k,'#ffffff12');
    // window and moon
    paper(k,{},()=>{k.rr(290,84,256,290,20,N.pale);k.rr(306,100,224,258,10,N.deep)});
    k.layer({clip:[306,100,224,258,10]},()=>{paper(k,{},()=>k.circle(480,152,27,N.cream));[[338,130],[372,176],[436,122],[330,226],[505,230]].forEach(([x,y],i)=>k.star(x,y,5+1.5*k.wave(.5,i*.3),N.cream,{points:4,inner:.3}));sheet(k,308,N.ink,{amp:12,len:190})});
    // fridge
    paper(k,{x:150,y:650,rot:2.2*look(a)},()=>{k.rr(-92,-500,184,500,22,N.pale);k.rr(-82,-490,164,166,14,'#b6c7da');k.rr(-82,-314,164,300,14,'#b6c7da');k.rr(56,-452,11,84,5,N.deep);k.rr(56,-290,11,120,5,N.deep);k.rr(-60,-270,52,62,3,N.cream,{});k.rr(-52,-250,36,5,2,N.red);k.rr(-52,-238,28,5,2,N.pale);eye(k,-6,-410,25,a,[target[0]-150,target[1]-650])});
    // counter
    paper(k,{},()=>{k.rect(650,472,720,200,N.deep);k.rect(632,452,740,26,N.sand)});
    paper(k,{x:1090,y:570},()=>{k.rr(-112,-82,224,180,10,N.soft);k.rr(-94,-34,188,112,8,N.ink);k.rr(-84,-22,168,8,4,N.pale);for(const x of [-84,-52,52,84])k.circle(x,-58,10,N.cream);eye(k,0,-58,15,e,[target[0]-1090,target[1]-570])});
    for(const x of [664,782,900])paper(k,{},()=>{k.rr(x,494,106,150,7,N.mid);k.rr(x+38,510,30,7,3,N.sand)});
    paper(k,{x:738,y:452,rot:-5*look(b)},()=>{k.rr(-42,-104,30,60,8,N.sand);k.rr(8,-112,30,60,8,N.sand);k.rr(-66,-82,132,82,20,N.cream);k.rr(58,-56,18,12,4,N.deep);k.rr(-58,-6,20,10,3,N.deep);k.rr(38,-6,20,10,3,N.deep);eye(k,-4,-40,18,b,[target[0]-738,target[1]-452])});
    paper(k,{x:898,y:452,rot:-6*look(c)},()=>{k.line([[36,-88],[74,-80],[66,-26],[44,-18]],N.cream,11);k.poly([[-44,0],[-34,-98],[34,-98],[46,0]],N.soft);k.poly([[-37,-76],[-66,-92],[-41,-46]],N.soft);k.rr(-28,-112,56,16,7,N.cream);k.circle(0,-117,8,N.red);eye(k,0,-44,17,c,[target[0]-898,target[1]-452])});
    paper(k,{x:1092,y:452,rot:-3*look(d)},()=>{k.rr(-116,-132,232,132,12,N.pale);k.rr(-102,-118,148,104,8,N.ink);k.rr(60,-34,44,18,5,N.cream);eye(k,82,-88,17,d,[target[0]-1092,target[1]-452])});
    sheet(k,640,N.ink,{amp:4,len:900});
    // him, his table, his laptop
    const scared=k.t>=2.85;
    k.actor('man',418,712,1.2,{motion:scared?'flinch':'type',from:scared?2.85:0,emotion:scared?'nervous':'confident',shadow:false,rot:scared?1.4*k.wave(5)*k.p(4,4.6):0});
    paper(k,{},()=>{k.rr(236,560,390,28,8,N.sand);k.rect(262,586,24,160,'#cdb68f');k.rect(576,586,24,160,'#cdb68f')});
    paper(k,{},()=>{k.poly([[336,470],[500,470],[512,560],[324,560]],N.soft);k.rr(316,554,204,11,5,N.pale)});
    mark(k,418,515,.16);
    // vacuum creeps in
    const vx=k.tween(f-.5,f+.2,1370,760,'out');
    paper(k,{x:vx,y:652},()=>{k.ellipse(0,0,88,27,N.pale);k.ellipse(0,-9,88,25,N.cream);k.ellipse(0,-11,62,16,N.pale);k.rr(-15,-52,30,40,8,N.soft);eye(k,0,-56,17,f,[target[0]-vx,target[1]-652])});
    [[144,240,a],[734,412,b],[898,408,c],[1174,364,d],[1090,512,e],[vx,596,f]].forEach(([x,y,at])=>beam(k,x,y,at,target));
  });
  // the message
  const sent=k.p(2.02,2.3,'back');
  k.layer({x:606,y:190,scale:k.p(0,.3,'back')*(1+.05*Math.sin(sent*Math.PI))},()=>{
    paper(k,{},()=>{k.rr(0,-104,612,k.mix(156,166,sent),30,sent>.4?N.red:N.cream);k.poly([[16,16],[-34,70],[76,50]],sent>.4?N.red:N.cream)});
    const col=sent>.4?N.cream:N.deep;const s={size:46,font:TXT,weight:800,fill:col};
    k.typed('do it again but',38,-38,{...s,start:.1,cps:19,cursor:k.t<.9?'|':''});k.typed('GOOD this time',38,18,{...s,start:.9,cps:17,cursor:k.t<2.02?'|':''});
    if(sent>0)k.text('Read by everyone',582,46,{size:19,font:TXT,weight:600,fill:N.cream,align:'right',alpha:k.p(2.6,2.8)});
  });
  if(k.t>3.55)k.layer({x:1218,y:248,scale:k.p(3.55,3.8,'back')},()=>{paper(k,{},()=>k.rr(-214,0,214,68,24,N.cream));k.typed('please?',-184,47,{size:42,font:TXT,weight:800,fill:N.deep,start:3.65,cps:24,cursor:'|'})});
  rim(k,30,N.deep,1);rim(k,12,N.ink,3);
}
// Sheets of paper that rise over one scene and settle as the hills of the next.
const HILLS=[[N.cream,-90,0,560],[N.sand,452,1.2,640],[N.pale,548,2.9,520],[N.soft,640,4.4,700]];
function rise(k,at){HILLS.forEach(([c,,ph,len],i)=>{const u=k.p(at-.5+i*.07,at-.12+i*.04,'inOut');if(u>0)sheet(k,k.mix(790,-90,u),c,{ph,len})})}
function hills(k,at,shift=0){
  HILLS.forEach(([c,y,ph,len],i)=>{
    if(i===1)paper(k,{shadow:[0,5,16,'#0a142b40']},()=>{const r=k.p(at+.1,at+.8,'back');k.circle(960,320+(1-r)*300,238,'#f7dcc0');k.circle(960,320+(1-r)*300,190,'#f3c3a4')});
    sheet(k,k.tween(at+(3-i)*.05,at+.5+(3-i)*.07,-90,y+(i?shift:0),'back')+4*k.wave(.18,i*.3),c,{ph:ph+k.t*.05,len,shade:'#0a142b3d'});
  });
}
function agent(k){
  const z=k.p(7.02,7.5,'expoIn'),bx=960,by=300;
  k.cam({x:k.mix(640,bx,Math.min(1,z*6)),y:k.mix(360,by-14,Math.min(1,z*6)),zoom:k.mix(1,11,z)},()=>{
    hills(k,5);
    k.actor('agent',960,k.tween(5.12,5.62,1240,770,'back'),1.3,{motion:'shield',from:0,shadow:false,rot:1.2*k.wave(.4)});
    const y=k.tween(5.12,5.62,770,by,'back');clipboard(k,bx+2*k.wave(.4),y,1.18,{rot:1.5*k.wave(.4)});
    sheet(k,k.tween(5.1,5.6,-90,668,'back'),N.mid,{amp:14,ph:1});
    k.kinetic('Didn’t say please?',84,232,{start:5.28,stagger:.12,style:'rise',size:92,font:SOFT,weight:700,fill:N.deep,maxWidth:560,align:'left',leading:1.06});
    k.kinetic('That’s okay.',86,448,{start:6.05,stagger:.1,style:'rise',size:50,font:SOFT,weight:700,fill:N.red,align:'left'});
  });
  if(z<.05){rim(k,28,N.sand,2);rim(k,10,N.cream,5)}
}
function covers(k){
  k.bg(N.cream);fibres(k,'#b99a6226');
  k.kinetic('How rude were you?',640,112,{start:7.42,stagger:.05,style:'rise',size:58,font:SOFT,weight:700,fill:N.deep});
  const hit=9.92,jolt=k.t>hit?Math.exp(-(k.t-hit)*7)*Math.sin((k.t-hit)*38):0;
  [[232,7.72,'Mild sarcasm',N.pale,N.deep,'Covered'],[640,8.2,'ALL CAPS',N.soft,N.cream,'Covered*'],[1048,8.72,'Called it “just autocomplete”',N.deep,N.cream,'']].forEach(([x,at,title,fill,ink,tag],i)=>{
    if(k.t<at)return;const u=k.p(at,at+.42,'back');
    k.layer({x,y:398+(1-u)*560-(i<2?Math.abs(jolt)*26:-jolt*10),rot:(1-u)*(i-1.2)*24+[-1.6,.9,1.4][i]+.5*k.wave(.3,i*.3)+(i<2?jolt*(i?4:-3):0)},()=>{
      paper(k,{shadow:[3,10,16,'#0a142b70']},()=>k.rr(-172,-232,344,474,26,fill));
      paper(k,{shadow:[0,4,8,'#0a142b50']},()=>k.rr(-148,-208,296,214,16,i===2?N.mid:N.cream));
      const v=k.p(at+.3,at+.65,'back');
      if(i===0){paper(k,{x:0,y:-108,scale:v},()=>{k.rr(-108,-54,216,96,28,N.red);k.poly([[-62,30],[-86,78],[-22,38]],N.red)});k.text('wow. thanks.',0,-108,{size:31,font:TXT,weight:800,italic:true,fill:N.cream,alpha:v,small:true})}
      if(i===1){const press=k.on(9.0,9.14)||k.on(9.36,9.5);paper(k,{x:0,y:-92},()=>k.rr(-78,-72,156,156,22,N.soft));paper(k,{x:0,y:-104+(press?12:0),scale:v},()=>k.rr(-72,-72,144,140,20,N.sand));k.text('A',0,-68+(press?12:0),{size:104,font:SOFT,weight:700,fill:N.deep,scale:v,small:true});k.circle(48,-150+(press?12:0),9,k.t>9?N.red:N.pale)}
      if(i===2){paper(k,{x:0,y:-98,scale:v},()=>{k.line([[0,-60],[0,-86]],N.pale,8);k.circle(0,-90,10,N.red);k.rr(-84,-62,168,128,30,N.cream);k.rr(-100,-22,18,46,7,N.pale);k.rr(82,-22,18,46,7,N.pale)});
        const w=k.t>10.2;k.layer({x:0,y:-98,scale:v},()=>{eye(k,-36,-12,19,w?10.2:7,w?[-816,60]:[-30,120],99);eye(k,36,-12,19,w?10.2:7,w?[-816,60]:[30,120],99);k.arc(0,60,20,-55,55,{stroke:N.deep,width:6});if(!w)k.layer({x:-46,y:14+((k.t*46)%44),alpha:.95},()=>{k.circle(0,0,7,N.soft);k.poly([[-6,-3],[0,-16],[6,-3]],N.soft)})})}
      k.block(title,0,i===2?64:76,{size:i===2?35:42,font:SOFT,weight:700,fill:ink,maxWidth:310,leading:1.14});
      if(tag){const p=k.p(at+.55,at+.85,'back');k.layer({x:0,y:168,scale:p},()=>{k.rr(-104,-31,208,62,31,N.cream);k.circle(-70,0,19,N.red);k.line([[-79,0],[-72,8],[-60,-8]],N.cream,5);k.text(tag,20,10,{size:28,font:TXT,weight:800,fill:N.deep})})}
      if(i===2&&k.t>=hit)k.layer({x:0,y:176,rot:-7,scale:k.tween(hit,hit+.12,1.08,1)},()=>{k.rr(-158,-42,316,84,10,N.cream,{stroke:N.red,width:7});k.rr(-147,-31,294,62,6,null,{stroke:N.red,width:2.5});k.text('NOT COVERED',0,15,{size:41,font:TXT,weight:900,fill:N.red})});
    });
  });
  // the gripper of doom
  const y=k.keys([[9.35,-420],[9.68,300,'out'],[9.8,250,'inOut'],[hit,592,'in'],[10.06,592],[10.45,-420,'backIn']]);
  if(k.on(9.35,10.5))k.layer({x:1048,y,rot:-7*k.p(9.8,hit)},()=>{paper(k,{shadow:[8,16,18,'#0a142b80']},()=>{k.rect(-24,-900,48,740,N.soft);k.rr(-40,-184,80,48,10,N.pale);k.circle(0,-160,14,N.deep);for(const d of [-1,1])k.line([[24*d,-146],[66*d,-112],[54*d,-66],[30*d,-54]],N.pale,20);k.rr(-25,-104,50,72,20,N.red);k.rr(-166,-44,332,46,10,N.red);k.rect(-160,0,320,12,N.ink)})});
  k.legal('*ALL CAPS cover lapses if you also used the word “literally”.',{fill:'#182b52c0',y:692});
}
function end(k){
  const rem=12.5,care=13.7,creepy=k.p(rem,rem+.25)*(1-k.p(care,care+.25));
  hills(k,CUT[2],74);
  // The hills have opinions.
  const spots=[[628,520],[738,470],[1222,470],[1240,560],[80,520],[676,612],[1190,640],[320,628],[560,650],[200,612],[470,640]];
  k.actor('agent',1000,k.tween(11.4,11.9,1500,1048,'back'),2.05,{motion:k.t<11.95?'shield':'hold',from:k.t<11.95?0:11.95,emotion:creepy>.5?'suspicious':'warm',shadow:false,rot:1*k.wave(.35)});
  const by=k.keys([[11.4,1010],[11.86,372,'back'],[12.02,372],[12.4,578,'back']]);
  const flips=[rem+.02,care],q=k.t<rem+.14?'smile':k.t<care+.12?'quote':'heart';let sx=1;for(const f of flips)if(k.on(f,f+.24))sx=Math.max(.04,Math.abs(Math.cos((k.t-f)/.24*Math.PI)));
  clipboard(k,1000,by,k.tween(12.02,12.4,1.5,1.28),{face:q,sx,rot:1.4*k.wave(.35)});
  sheet(k,k.tween(11.35,11.85,-90,680,'back'),N.mid,{amp:12,ph:1});
  if(creepy>0)k.layer({alpha:creepy},()=>k.bg(k.rad(980,330,900,[0,'#0f1d3a00'],[.3,'#0f1d3a40'],[1,'#0f1d3af0'])));
  if(k.t>rem)spots.forEach(([x,y],i)=>{const at=rem+.05+i*.045,o=k.p(at,at+.15,'back')*(1-k.p(care+.05,care+.25));k.layer({x,y,scale:o},()=>eye(k,0,0,13,at-.1,[1000-x,300-y]))});
  mark(k,136,150,.72*k.p(11.42,11.8,'back'),{u:k.p(11.7,12.05,'back')});
  const lit=creepy>.5?N.cream:N.deep;
  k.kinetic('PLEASE',76,318,{start:11.5,stagger:.03,by:'char',style:'rise',size:80,font:SOFT,weight:700,fill:lit,align:'left'});
  k.kinetic('COVER',76+k.measure('PLEASE',{size:80,font:SOFT,weight:700})+4,318,{start:11.66,stagger:.03,by:'char',style:'rise',size:80,font:SOFT,weight:700,fill:N.red,align:'left'});
  k.kinetic('For everyone who didn’t say please.',80,366,{start:11.8,stagger:.03,style:'fade',size:31,font:TXT,weight:600,fill:lit,align:'left'});
  if(k.t<care+.02)k.kinetic('We remember.',78,474,{start:rem,stagger:.1,dur:.25,style:'fade',size:64,font:SOFT,weight:700,italic:true,fill:N.cream,align:'left'});
  else k.kinetic('We mean: we care.',78,474,{start:care+.02,stagger:.03,dur:.2,style:'pop',size:58,font:SOFT,weight:700,fill:N.red,align:'left'});
  k.legal('Excludes anything said to a printer. Claims are assessed by your fridge.',{fill:'#fbf3e2d0',y:704,size:16});
}
export default defineAd({
  id:'please-cover',title:'PleaseCover',tagline:'For everyone who didn’t say please.',seconds:15,
  cast:{man:{name:'Customer',rig:rig('1936_petite_retrofuturist')},agent:{name:'Agent',rig:rig('0936_petite_academic','2049_average_robot_medical')}},
  motions:[
    {id:'type',name:'type',duration:.36,loop:true,keys:[{at:0,left_wrist:[178,-20],right_wrist:[-178,-52],head_angle:-3},{at:.5,left_wrist:[178,-52],right_wrist:[-178,-20],head_angle:2},{at:1,left_wrist:[178,-20],right_wrist:[-178,-52],head_angle:-3}]},
    {id:'flinch',name:'flinch',duration:.5,loop:true,keys:[{at:0,left_wrist:[130,-330],right_wrist:[-130,-330],head_angle:-6},{at:.5,left_wrist:[138,-338],right_wrist:[-124,-326],head_angle:-3},{at:1,left_wrist:[130,-330],right_wrist:[-130,-330],head_angle:-6}]},
    {id:'shield',name:'shield',duration:2,loop:true,keys:[{at:0,left_wrist:[70,-330],right_wrist:[-70,-330],head_angle:0},{at:.5,left_wrist:[70,-332],right_wrist:[-70,-332],head_angle:0},{at:1,left_wrist:[70,-330],right_wrist:[-70,-330],head_angle:0}]},
    {id:'hold',name:'hold',duration:2,loop:true,keys:[{at:0,left_wrist:[60,-250],right_wrist:[-60,-250],head_angle:-3},{at:.5,left_wrist:[60,-252],right_wrist:[-60,-252],head_angle:4},{at:1,left_wrist:[60,-250],right_wrist:[-60,-250],head_angle:-3}]}
  ],
  draw(k){
    if(k.on(0,CUT[0]))kitchen(k);else if(k.on(CUT[0],CUT[1]))agent(k);else if(k.on(CUT[1],CUT[2]))covers(k);else end(k);
    if(k.on(4.5,5))rise(k,5);if(k.on(10.75,11.25))rise(k,11.25);
  },
  sound(s){
    // C major lullaby at 96 bpm. One wrong note (F sharp) per light.
    s.music({bpm:96,chords:'C Am F G C F',parts:[{voice:'piano',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.34,length:3},{voice:'piano',pattern:'x.......x.......',mode:'root',octave:2,gain:.4,length:8}],
      melody:[{voice:'piano',notes:'E5:4 G5:4 E5:4 D5:4 C5:8',gain:.45},{voice:'piano',notes:'E5:6 G5:2 A5:8 F5:6 A5:2 G5:8',at:5,gain:.45}]},{from:0,to:9.9,gain:.5,fadeOut:.05});
    lights.forEach(t=>s.music({bpm:96,chords:'C',melody:[{voice:'piano',notes:'F#5:6',gain:.6}]},{from:t,to:t+1,gain:.42}));
    s.music({bpm:96,chords:'C',melody:[{voice:'piano',notes:'F#3+C4:8',gain:.6}]},{from:9.95,to:11.2,gain:.5});
    s.music({bpm:96,chords:'F G',parts:[{voice:'piano',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.34,length:3},{voice:'strings',pattern:'x...............',octave:3,gain:.25,length:16}],melody:[{voice:'piano',notes:'A5:4 G5:4',gain:.45}]},{from:11.25,to:12.5,gain:.5,fadeOut:.03});
    s.music({bpm:96,chords:'C',melody:[{voice:'piano',notes:'F#5:8',gain:.6}]},{from:12.5,to:13.68,gain:.45});
    s.music({bpm:96,chords:'C',melody:[{voice:'piano',notes:'G4+C5+E5:8',gain:.5},{voice:'piano',notes:'C3:8 -:1',gain:.4},{voice:'strings',notes:'C4+E4+G4:6',gain:.3},{voice:'bell',notes:'-:2 C6:6',gain:.18}]},{from:13.7,to:15,gain:.6,fadeOut:.25});
    s.bed('amb_kitchen_room',0,5,.12);s.q('keyboard_typing',.1,{gain:.4,to:1.95});s.q('commercial_pop',2.04,{gain:.35});
    lights.forEach((t,i)=>s.q('light_switch',t,{gain:.4,pan:i?.3:-.4}));s.q('keyboard_typing',3.65,{gain:.35,to:3.98});
    s.q('paper_rustle',4.6,{gain:.5});s.q('whoosh_slow',4.5,{gain:.2});s.q('paper_rustle',7.1,{gain:.3});
    [7.72,8.2,8.72].forEach((t,i)=>s.q('carton_thump',t+.1,{gain:.25,rate:1.2-i*.12}));
    s.q('impact_thud',9.92,{gain:.6});s.q('whoosh_fast',10.2,{gain:.2});s.q('paper_rustle',10.85,{gain:.5});
    s.q('clipboard_clack',12.4,{gain:.4});s.q('paper_rustle',12.52,{gain:.35});s.q('clipboard_clack',13.8,{gain:.35});
  }
});
