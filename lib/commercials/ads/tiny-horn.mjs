import {defineAd,rig} from '../kit.mjs';
// Polite Horn: an etiquette-card world in powder blue, tomato and brass.
const SKY='#bfe0e6',MIST='#dff0f1',NAVY='#1d2b4f',TOMATO='#e4572e',CREAM='#fff6e4',BRASS='#e2a93b',SAGE='#7fa88a',ROAD='#56607a';
const S='Gelasio',F='Poppins';
const CUT={meet:3,mash:6,queue:9,end:11.7};
const PRESSES=[6.45,7.05,7.55,7.95,8.25,8.45,8.65];

const serif=(size,o={})=>({size,font:S,weight:700,italic:true,fill:NAVY,...o});
const sans=(size,o={})=>({size,font:F,weight:700,fill:NAVY,...o});

// The product. Origin: middle of the unit; the bell opens to the right.
function horn(k,x,y,s,{puff=0,rot=0}={}){
  k.layer({x,y,scale:s,rot,sx:1+puff*.05,sy:1-puff*.04,shadow:[0,12,18,'#1d2b4f40']},()=>{const c=k.ctx;
    const gold=()=>k.lin(0,-150,0,150,'#fff0bd',[.28,BRASS],[.55,'#f7d27a'],[1,'#96661a']);
    k.rr(-70,54,34,108,8,NAVY);k.rr(-112,148,118,30,10,NAVY);k.circle(-88,163,6,CREAM);k.circle(-18,163,6,CREAM);
    k.circle(-105,0,88,gold(),{stroke:'#7d5516',width:4});k.circle(-105,0,64,null,{stroke:'#fff0bd',width:5});
    c.beginPath();c.moveTo(-60,-46);c.bezierCurveTo(30,-40,100,-70,178,-150);c.lineTo(178,150);c.bezierCurveTo(100,70,30,40,-60,46);c.closePath();k.ink(gold(),{stroke:'#7d5516',width:4});
    c.beginPath();c.moveTo(-40,-27);c.bezierCurveTo(40,-28,100,-48,160,-104);k.ink(null,{stroke:'#ffffffcc',width:9,cap:'round'});
    k.ellipse(178,0,44,154,gold(),{stroke:'#7d5516',width:4});k.ellipse(182,0,30,130,k.lin(150,0,214,0,'#3b2708','#a8761f'));
    // bow tie and name plate: it dresses for the occasion
    k.layer({x:-22,y:0},()=>{k.poly([[0,0],[-42,-58],[42,-58]],TOMATO,{stroke:'#9c3317',width:3});k.poly([[0,0],[-42,58],[42,58]],TOMATO,{stroke:'#9c3317',width:3});k.circle(0,0,17,'#c4431f')});
    k.rr(-160,-24,100,48,24,CREAM,{stroke:'#7d5516',width:3});k.text('PH',-110,11,{...serif(30),quiet:true,small:true});
  });
}
// A car seen from behind. Origin: where the tyres meet the road.
function rearCar(k,x,y,s,paint,{plate='',texting=false,brake=false}={}){
  k.layer({x,y,scale:s},()=>{const c=k.ctx;
    k.ellipse(0,4,230,22,'#1d2b4f55');
    for(const q of [-168,112])k.rr(q,-62,56,66,14,NAVY);
    c.beginPath();c.moveTo(-150,-200);c.quadraticCurveTo(-130,-322,-84,-328);c.lineTo(84,-328);c.quadraticCurveTo(130,-322,150,-200);c.closePath();k.ink(paint,{stroke:NAVY,width:6});
    c.beginPath();c.moveTo(-124,-206);c.quadraticCurveTo(-110,-300,-74,-304);c.lineTo(74,-304);c.quadraticCurveTo(110,-300,124,-206);c.closePath();k.ink(MIST,{stroke:NAVY,width:5});
    if(texting){k.layer({clip:[-120,-302,240,96]},()=>{const nod=k.wave(1.2)*3;k.circle(-18,-238+nod,38,NAVY);k.rr(-84,-214+nod,132,60,30,NAVY);k.circle(44,-222,38,'#ffffff99');k.rr(32,-240,24,38,5,CREAM,{stroke:TOMATO,width:3})})}
    k.rr(-194,-210,388,170,52,paint,{stroke:NAVY,width:6});k.rr(-170,-196,340,22,11,'#ffffff55');
    for(const q of [-168,108]){k.rr(q,-160,60,36,14,brake?'#ff3b30':'#a63a2e',{stroke:NAVY,width:4})}
    k.rr(-84,-124,168,48,8,CREAM,{stroke:NAVY,width:4});if(plate)k.text(plate,0,-90,{...sans(27),max:150,quiet:true,small:true});
    k.rr(-200,-62,400,30,15,'#e8e4da',{stroke:NAVY,width:5});
  });
}
function light(k,x,y,green){
  k.rect(x-9,y,18,330,NAVY);k.rr(x-52,y-190,104,224,30,NAVY);
  k.circle(x,y-130,32,green?'#4a2530':'#ff4b3e');k.circle(x,y-52,32,green?'#3ee07c':'#23503e');
  if(green)k.circle(x,y-52,90,k.rad(x,y-52,90,'#3ee07c88','#3ee07c00'));
}
// A flute note with its little apology.
function note(k,x,y,at,{color=NAVY,s=1,dur=.9}={}){
  const u=(k.t-at)/dur;if(u<0||u>1)return;
  k.layer({x:x+u*40+Math.sin(u*9)*12,y:y-u*130,scale:s*k.ease.back(k.clamp(u*4)),alpha:k.clamp((1-u)*3),rot:Math.sin(u*7)*12},()=>{
    k.ellipse(0,0,17,12,color);k.rect(12,-58,7,58,color);k.line([[16,-56],[36,-42],[38,-22]],color,8);
  });
}
function press(k){return PRESSES.filter(p=>k.t>=p).length}
function finger(k,x,y,down){
  k.layer({x,y:y+down,rot:-18},()=>{k.rr(-34,-6,68,210,34,'#e3a57c',{stroke:NAVY,width:5});k.ellipse(0,22,19,24,'#f3c9a8');k.rr(-52,168,104,170,24,TOMATO,{stroke:NAVY,width:5})});
}

function lights(k){
  const green=k.t>.45,hit=2.55;
  k.cam({x:640,y:360,zoom:k.tween(0,3,1,1.06,'linear'),shake:0},()=>{
    k.bg(SKY);k.circle(1090,150,70,CREAM);
    for(let i=0;i<9;i++)k.rr(i*170-60,330-k.rnd(i)*120,140,240,[70,70,0,0],i%2?'#9fc7cf':'#8fb9c6');
    k.rect(-40,470,1360,290,ROAD);for(const x of [200,1080])k.line([[640+(x-640)*.45,470],[x,760]],CREAM,12);
    light(k,1085,270,green);k.ring(1085,218,.45,{color:'#3ee07c',r:150});
    rearCar(k,640,560,1.02,SAGE,{plate:'BRB 2 SEC',texting:true,brake:true});
  });
  k.kinetic('Green light.',70,150,{start:.05,stagger:.12,style:'slam',align:'left',...serif(96)});
  k.kinetic('He is texting.',76,226,{start:1.05,stagger:.09,style:'rise',align:'left',...sans(46,{fill:'#a83212'})});
  // our bonnet and the horn button
  k.ctx.beginPath();k.ctx.moveTo(-20,720);k.ctx.lineTo(-20,640);k.ctx.quadraticCurveTo(640,540,1300,640);k.ctx.lineTo(1300,720);k.ctx.closePath();k.ink(TOMATO,{stroke:NAVY,width:7});
  const down=k.p(hit-.12,hit,'in');
  k.ellipse(640,668,120,46,NAVY);k.ellipse(640,658+down*8,96,34,BRASS,{stroke:CREAM,width:5});
  finger(k,k.keys([[1.3,1010],[2.2,650,'out']]),k.keys([[1.3,760],[2.2,560,'out']]),down*70);
  k.ring(640,660,hit,{color:CREAM,r:240,width:18});
}
function meet(k){
  const t=k.t,a=CUT.meet,ahem=a+1.35;
  k.bg(CREAM);k.rays(850,400,'#f9e7c4',{count:20,speed:.015,r:1200});
  k.rr(44,60,1192,632,30,null,{stroke:NAVY,width:4});k.rr(56,72,1168,608,22,null,{stroke:NAVY,width:1.5});
  k.kinetic('Meet the',96,230,{start:a+.1,stagger:.08,style:'rise',align:'left',...sans(46)});
  k.kinetic('Polite',90,360,{start:a+.28,style:'slide',align:'left',...serif(142,{fill:TOMATO})});
  k.kinetic('Horn.',150,490,{start:a+.42,style:'slide',align:'left',...serif(142,{fill:TOMATO})});
  const puff=t>ahem?Math.max(0,Math.sin((t-ahem)*22))*Math.exp(-(t-ahem)*4):0,inn=k.p(a,a+.55,'back');
  k.ellipse(790,640,210,22,'#1d2b4f26');
  horn(k,k.mix(1500,800,inn),455,1.15,{puff,rot:k.wave(.4)*1.5-puff*4});
  for(let i=0;i<3;i++)k.ring(1010,455,ahem+i*.16,{color:BRASS,r:200,dur:.7,width:12});
  const u=k.p(ahem,ahem+.3,'back');
  k.layer({x:985,y:190,scale:u,rot:-6},()=>{k.rr(-170,-82,340,150,75,'#ffffff',{stroke:NAVY,width:5});k.poly([[-30,66],[24,66],[2,128]],'#ffffff',{stroke:NAVY,width:5});k.rect(-34,56,66,11,'#ffffff');if(u>0)k.text('ahem.',0,22,serif(82))});
  note(k,1100,400,ahem+.25,{color:TOMATO,s:1.2,dur:1.2});
  k.kinetic('Replaces your car horn.',96,610,{start:a+.8,stagger:.06,style:'fade',align:'left',...sans(34)});
}
function mash(k){
  const t=k.t,n=press(k),last=n?PRESSES[n-1]:0,bang=n?Math.exp(-(t-last)*12):0;
  k.bg(TOMATO);k.halftone('#c94521',{gap:34,r:11,angle:1.9});
  // windscreen with one furious motorist
  k.cam({x:640,y:360,zoom:1+bang*.025,shake:bang*7},()=>{
    k.rr(64,188,640,450,[120,120,28,28],MIST,{stroke:NAVY,width:12});
    k.layer({clip:[70,194,628,438,[114,114,22,22]]},()=>{
      k.poly([[150,194],[260,194],[130,632],[70,632],[70,450]],'#ffffff66');
      k.actor('driver',384,1235,2.6,{motion:n<3?'impatient':'argue',from:CUT.mash,emotion:'angry',shadow:false});
    });
    k.ctx.beginPath();k.ctx.ellipse(384,720,300,150,0,Math.PI,0);k.ink(null,{stroke:NAVY,width:42});
    k.ellipse(384,648,92,34,NAVY);k.ellipse(384,640+bang*10,72,24,BRASS,{stroke:CREAM,width:4});
    finger(k,400,540,bang*66-20);
  });
  k.kinetic('Lean on it.',990,148,{start:CUT.mash+.05,stagger:.09,style:'slam',...serif(84,{fill:CREAM})});
  const sorry=['so sorry!','my mistake!','after you!','no, after you!','take your time!','lovely car!','is this a bad time?'];
  const spots=[[880,260,-7],[1070,335,6],[895,410,-3],[1045,485,-8],[900,560,5],[1085,620,-5],[950,335,3]];
  sorry.forEach((w,i)=>{const at=PRESSES[i];if(t<at||i===6)return;const [x,y,r]=spots[i];
    k.layer({x,y,rot:r,scale:k.p(at,at+.2,'back')},()=>{const wide=k.measure(w,serif(38))+54;k.rr(-wide/2,-40,wide,62,31,CREAM,{stroke:NAVY,width:4});k.text(w,0,3,{...serif(38),small:true})});
    note(k,x+90,y-30,at,{color:CREAM,s:.8});
  });
  k.kinetic('It only gets sorrier.',384,148,{start:7.25,stagger:.07,style:'pop',...sans(46,{fill:CREAM})});
}
function topCar(k,x,y,paint,s=1){
  k.layer({x,y,scale:s},()=>{for(const [a,b] of [[-62,-42],[34,-42],[-62,28],[34,28]])k.rr(a,b,30,16,6,NAVY);k.rr(-82,-36,164,72,26,paint,{stroke:NAVY,width:4});k.rr(-36,-28,76,56,14,'#ffffff55',{stroke:NAVY,width:3});k.rr(18,-25,18,50,7,MIST);k.circle(76,-20,6,CREAM);k.circle(76,20,6,CREAM)});
}
function queue(k){
  const t=k.t,a=CUT.queue,u=k.p(a,CUT.end,'inOut');
  const night=Math.max(0,Math.sin(u*Math.PI*5))*.42;
  k.bg(SAGE);
  for(let i=0;i<40;i++){const x=k.rnd(i)*1280,y=i%2?190+k.rnd(i,1)*50:640+k.rnd(i,2)*80;k.circle(x,y,18+k.rnd(i,3)*20,'#5f8a6d');k.circle(x-5,y-7,11,'#6f9b7c')}
  k.cam({x:640,y:360,zoom:k.tween(a,CUT.end,1.2,1,'out')},()=>{
    k.rect(-200,270,1680,330,ROAD);for(let x=-40;x<1320;x+=110)k.rect(x,431,60,9,CREAM);
    const paints=[TOMATO,BRASS,SKY,CREAM,'#c98bb0','#8d9ce0'];
    for(let i=0;i<14;i++){const lane=i%2,x=70+Math.floor(i/2)*190+lane*46,y=lane?518:354;topCar(k,x,y,paints[(i*5)%6],1);
      const at=a+.2+k.rnd(i,5)*.5,beat=((t-at)%1.1)/1.1;
      if(t>=at&&beat<.7)k.layer({x:x+14,y:y-52,scale:k.ease.back(k.clamp(beat*6)),alpha:k.clamp((.7-beat)*8),rot:k.rnd(i,6)*16-8},()=>{k.rr(-55,-30,110,50,25,'#ffffff',{stroke:NAVY,width:3});k.text('ahem',0,5,{...serif(32),small:true})});
    }
  });
  k.rect(0,0,1280,720,'#0e1640',{alpha:night});
  k.rr(322,48,636,90,45,CREAM,{stroke:NAVY,width:5});k.kinetic('Now in every car.',640,110,{start:a+.1,stagger:.07,style:'drop',...serif(52)});
  const c=k.p(a+.65,a+.9,'back');
  k.layer({x:640,y:655,scale:c,rot:-1.5},()=>{k.rr(-470,-48,940,96,18,NAVY);if(c>0)k.text('No one has moved since Tuesday.',0,16,sans(46,{fill:CREAM,max:890}))});
}
function endCard(k){
  const t=k.t,a=CUT.end,again=13.75;
  k.bg(SKY);k.circle(1000,330,300,MIST);
  k.rr(44,60,1192,590,30,null,{stroke:NAVY,width:4});k.rr(56,72,1168,566,22,null,{stroke:NAVY,width:1.5});
  const puff=t>again?Math.max(0,Math.sin((t-again)*22))*Math.exp(-(t-again)*4):0;
  horn(k,985,335,k.p(a,a+.45,'back'),{puff,rot:-8+k.wave(.4)*2});
  k.kinetic('Polite Horn',100,275,{start:a+.08,stagger:.1,style:'rise',align:'left',...serif(128)});
  k.bar(106,310,600,10,k.p(a+.35,a+.8),{back:'#00000000',fill:TOMATO});
  k.kinetic('All the horn. None of the honk.',106,385,{start:a+.4,stagger:.05,style:'fade',align:'left',...sans(36)});
  const u=k.p(a+1.05,a+1.35,'back');
  k.layer({x:420,y:510,scale:u,rot:-2},()=>{k.rr(-320,-54,640,108,54,TOMATO,{stroke:NAVY,width:4});if(u>0)k.text('Sorry to end on an advert.',0,13,serif(42,{fill:CREAM,max:570}))});
  note(k,1150,260,again,{color:TOMATO,s:1.3,dur:1.1});
  k.layer({x:1000,y:555,scale:k.p(again,again+.25,'back')},()=>{k.text('ahem.',0,0,serif(56,{fill:TOMATO}))});
  k.legal('Emergency honk sold separately, though we would rather you did not. Geese will not take the hint.',{y:694,size:18,fill:NAVY});
}

export default defineAd({
  id:'tiny-horn',title:'Polite Horn',tagline:'All the horn. None of the honk.',seconds:15,
  cast:{driver:{name:'Motorist',rig:rig('0662_average_loungewear')}},
  draw(k){
    const t=k.t;
    if(t<CUT.meet)lights(k);else if(t<CUT.mash)meet(k);else if(t<CUT.queue)mash(k);else if(t<CUT.end)queue(k);else endCard(k);
    k.wipe(CUT.meet,{type:'circle',color:BRASS,dur:.4});
    k.wipe(CUT.mash,{type:'slide',color:NAVY,dur:.4});
    k.wipe(CUT.queue,{type:'bars',colors:[NAVY,TOMATO,BRASS],dur:.5});
    k.wipe(CUT.end,{type:'iris',color:NAVY,dur:.5});
  },
  sound(s){
    const flute=(notes,from,to,gain=.5)=>s.music({bpm:120,melody:[{voice:'whistle',notes}]},{from,to,gain});
    const ahem=(at,gain=.6)=>s.music({bpm:120,melody:[{voice:'choir',notes:'A3:1 -:1 F3:4'}]},{from:at,to:at+1.1,gain});
    s.bed('amb_outdoor_street',0,3,.35);
    s.music({bpm:120,chords:'C G',parts:[{voice:'pluck',pattern:'x...x...x...x...',mode:'arp',gain:.35}]},{from:0,to:2.4,gain:.35});
    s.q('commercial_pop',.45,{gain:.5,rate:1.4});s.q('commercial_whoosh_in',2.1,{gain:.25});
    flute('E5:2 D#5:6',2.6,3.7,.6);
    s.music({bpm:120,chords:'F C G C',drums:{wood:'x...x...x...x...',shaker:'..x...x...x...x.'},parts:[{voice:'marimba',pattern:'x..x..x.x..x..x.',mode:'arp'},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}]},{from:3.05,to:4.3,gain:.35});
    ahem(4.35);s.q('commercial_sparkle',4.9,{gain:.25});
    s.music({bpm:120,chords:'C G',parts:[{voice:'marimba',pattern:'x..x..x.x..x..x.',mode:'arp'}]},{from:5,to:6,gain:.3});
    s.music({bpm:150,chords:'Am E',drums:{kick:'x...x...',hat:'x.x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.'}]},{from:6,to:8.7,gain:.28,fadeOut:.05});
    const sighs=['G5:1 E5:3','A5:1 F5:3','B5:1 G5:3','C6:1 A5:2','D6:1 B5:2','E6:1 C6:2','F6:1 E6:6'];
    PRESSES.forEach((at,i)=>{s.q('light_switch',at,{gain:.45});flute(sighs[i],at+.02,at+(i===6?.6:.45),.55)});
    s.bed('amb_outdoor_street',8.9,11.7,.3);
    s.music({bpm:90,chords:'Am F',parts:[{voice:'pad',octave:3,pattern:'x...............',length:14}]},{from:9,to:11.7,gain:.25});
    for(const [at,rate] of [[9.25,1],[9.6,1.25],[10,.85],[10.4,1.12]])s.music({bpm:120,melody:[{voice:'choir',notes:rate>1?'C4:1 -:1 A3:2':'F3:1 -:1 D3:2',gain:.4}]},{from:at,to:at+.7,gain:.35});
    s.q('commercial_pop',9.65,{gain:.4});
    s.music({bpm:120,melody:[{voice:'whistle',notes:'G5:2 C6:2 E6:2 D6:2 C6:8'},{voice:'marimba',notes:'C4+E4+G4:4 G3+B3+D4:4 C4+E4+G4+C5:8'}]},{from:11.75,to:13.7,gain:.5,fadeOut:.3});
    s.music({bpm:120,melody:[{voice:'pad',notes:'C3+G3+E4:6'}]},{from:13,to:15,gain:.2,fadeOut:.5});
    ahem(13.75,.55);
  }
});
