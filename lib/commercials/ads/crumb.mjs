import {defineAd} from '../kit.mjs';

const CREAM='#f5ead6',INK='#3a2c1c',BUTTER='#f2c75c',UI='#1f5bff',F='DM Sans';
const T={rise:2.4,lock:4.9,consent:7.4,firm:10,end:12.2};
const thin=(size,o={})=>({size,font:F,weight:200,tracking:-size*.045,fill:INK,align:'left',...o});

function breadPath(c){c.beginPath();c.moveTo(-104,0);c.lineTo(-104,-128);c.bezierCurveTo(-150,-150,-140,-232,-72,-234);c.lineTo(72,-234);c.bezierCurveTo(140,-232,150,-150,104,-128);c.lineTo(104,0);c.closePath()}
// Toast hangs from its bottom centre. side: 1 toasted, 2 pale and locked. burn: words scorched in.
function toast(k,x,y,s,{side=1,sx=1,burn,rot=0}={}){
  k.layer({x,y,scale:s,sx,rot},()=>{const c=k.ctx;
    k.layer({x:9,y:3},()=>{breadPath(c);k.ink('#7a441a')});
    breadPath(c);k.ink(side===1?k.lin(-130,0,130,0,'#a8622a','#cf8a42','#9b5722'):k.lin(-130,0,130,0,'#c79a5c','#e0b878','#b88a4c'));
    k.layer({y:-9,sx:.9,sy:.905},()=>{breadPath(c);k.ink(side===1?k.rad(-20,-140,190,'#f2c176','#e2a04e',[1,'#b96f2b']):k.rad(-20,-140,190,'#fff6df','#f8e6bf',[1,'#ebcf98']))});
    k.layer({clip:q=>{q.moveTo(-90,-12);q.lineTo(-90,-124);q.bezierCurveTo(-128,-144,-122,-218,-64,-219);q.lineTo(64,-219);q.bezierCurveTo(122,-218,128,-144,90,-124);q.lineTo(90,-12);q.closePath()}},()=>{
      for(let i=0;i<150;i++)k.ellipse(-118+k.rnd(i)*236,-14-k.rnd(i,1)*204,1+k.rnd(i,2)*3.4,1+k.rnd(i,3)*2,side===1?(i%3?'#9a55204d':'#ffe3ad66'):(i%3?'#d9b87a59':'#ffffff88'));
      if(burn)burn(k);
    });
  });
}

// Origin: centre of the base. turn slides every reflection, so the camera seems to orbit.
function toaster(k,x,y,s,{turn=0,slice,lever=0,dial}={}){
  k.layer({x,y,scale:s},()=>{const c=k.ctx,d=turn*46;
    k.layer({y:10,sy:.09},()=>k.circle(0,0,370,k.rad(0,0,370,'#5a3d1c99',[.6,'#5a3d1c55'],[1,'#5a3d1c00'])));
    [-210,210].forEach(q=>k.rr(q-34,-10,68,20,8,'#2f261b'));
    // lever
    const ly=-228+lever*118;k.rr(286+d*.1,-252,12,176,6,'#3a3022');k.rr(286,ly,58,30,14,k.lin(0,ly,0,ly+30,'#fff0b8',BUTTER,'#b9892b'),{stroke:'#8f6a22',width:1.5});
    // top deck and slot
    k.ellipse(0,-318,236,30,k.lin(-236,0,236,0,'#8d816c','#fffaf0',[.5,'#cfc4ae'],[.7,'#ffffff'],'#8d816c'));
    k.ellipse(0,-321,186,16,'#1e150c');k.ellipse(0,-317,176,10,k.rad(0,-317,176,'#ff8a2b','#7a2f0a',[1,'#1e150c']),{alpha:.35+.65*lever});
    if(slice)k.layer({clip:[-400,-900,800,584]},()=>slice(k));
    // body
    const body=()=>{c.beginPath();c.moveTo(-296,-26);c.bezierCurveTo(-310,-180,-300,-306,-222,-314);c.bezierCurveTo(-120,-296,120,-296,222,-314);c.bezierCurveTo(300,-306,310,-180,296,-26);c.quadraticCurveTo(294,0,266,0);c.lineTo(-266,0);c.quadraticCurveTo(-294,0,-296,-26);c.closePath()};
    body();k.ink(k.lin(0,-318,0,0,'#fffdf7',[.26,'#efe6d3'],[.44,'#cabda5'],[.5,'#6d6150'],[.56,'#8f826c'],[.74,'#eadfc8'],[.9,'#fff8e8'],[1,'#8a7c64']));
    k.layer({clip:()=>{body()}},()=>{
      // curved horizon, side falloff, travelling softbox
      c.beginPath();c.moveTo(-320,-160);c.quadraticCurveTo(d,-196,320,-160);c.lineTo(320,-150);c.quadraticCurveTo(d,-128,-320,-150);c.closePath();k.ink('#4c4132',{alpha:.55});
      k.rect(-320,-330,640,340,k.lin(-300,0,300,0,'#3b2d1acc',[.16,'#3b2d1a22'],[.5,'#3b2d1a00'],[.84,'#3b2d1a22'],[1,'#3b2d1acc']));
      k.poly([[-206+d*2,-330],[-150+d*2,-330],[-164+d*2,10],[-214+d*2,10]],k.lin(0,-330,0,0,'#ffffffee','#ffffff66','#ffffff11'));
      k.poly([[168+d*2,-330],[184+d*2,-330],[176+d*2,10],[162+d*2,10]],'#ffffff66');
      // butter enamel ends
      [[-1,-320],[1,320]].forEach(([q])=>{c.beginPath();c.moveTo(q*320,-330);c.lineTo(q*(232-q*d*.5),-330);c.quadraticCurveTo(q*(258-q*d*.5),-160,q*(240-q*d*.5),10);c.lineTo(q*320,10);c.closePath();k.ink(k.lin(q*232,0,q*306,0,'#fff1bf',[.35,BUTTER],[1,'#a87420']));k.ctx.beginPath();c.moveTo(q*(232-q*d*.5),-330);c.quadraticCurveTo(q*(258-q*d*.5),-160,q*(240-q*d*.5),10);k.ink(null,{stroke:'#7d5c22',width:2})});
      k.rect(-320,-20,640,20,'#3b2d1a33');
    });
    c.beginPath();c.moveTo(-222,-313);c.bezierCurveTo(-120,-295,120,-295,222,-313);k.ink(null,{stroke:'#ffffff',width:3.5});
    // dial
    k.circle(0,-150,78,k.lin(0,-228,0,-72,'#fff3c6',BUTTER,'#a87420'));k.circle(0,-150,66,'#17120c');k.circle(0,-150,64,k.rad(-20,-180,90,'#3a3026','#17120c'));
    if(dial)dial(k);else{k.arc(0,-150,50,-130,130,{stroke:'#4d4232',width:6});k.arc(0,-150,50,-130,-130+260*(.4+.6*lever),{stroke:BUTTER,width:6});k.circle(0,-150,7,BUTTER)}
    k.ellipse(-22,-186,30,12,'#ffffff1c');
    k.text('CRUMB',0,-40,{size:20,font:F,weight:500,tracking:9,fill:'#5b4c36',small:true,quiet:true});
  });
}
function studio(k,glow=0){
  k.bg(k.lin(0,0,0,720,'#fbf3e4',[.78,CREAM],[.86,'#ead9ba'],[1,'#f3e5cb']));
  k.bg(k.rad(760,300,620,'#fffdf5ee','#fffdf500'));
  if(glow>0){k.rays(640,300,'#ffe6a0',{count:18,speed:.012,r:1100,alpha:.42*glow});k.bg(k.rad(640,280,480,'#fff8dcff','#fff8dc00'))}
}
function padlock(k,x,y,s,shut){
  k.layer({x,y,scale:s,shadow:[0,8,14,'#00000055']},()=>{const up=(1-shut)*30;
    k.ctx.beginPath();k.ctx.moveTo(-32,6-up*.2);k.ctx.lineTo(-32,-34-up);k.ctx.arc(0,-34-up,32,Math.PI,0);k.ctx.lineTo(32,(shut>.9?6:-30-up));k.ink(null,{stroke:'#7f8aa3',width:15,cap:'butt'});
  });
  k.layer({x,y,scale:s},()=>{k.rr(-56,0,112,88,16,k.lin(0,0,0,88,'#4d7dff',UI));k.rr(-56,0,112,88,16,null,{stroke:'#143fb8',width:3});k.circle(0,36,11,'#fff');k.rect(-4.5,38,9,26,'#fff')});
}

function reveal(k){                                                  // 0 - 4.9 and on into the lock
  const t=k.t,glow=k.p(T.rise,T.rise+1.2,'inOut')*(1-k.p(T.lock-.1,T.lock+.05));
  studio(k,glow);
  const x=k.keys([[0,925],[T.rise-.4,905],[T.rise+.7,640],[T.lock-.1,640],[T.lock+.55,345,'inOut']]),z=k.keys([[0,.98],[T.rise-.4,1.04],[T.rise+.7,1]]);
  const up=k.keys([[T.rise+.15,-250],[T.rise+.3,-266],[T.rise+1.7,0,'out']]),flip=k.p(T.rise+1.65,T.rise+2.3,'inOut'),a=Math.cos(flip*Math.PI),side=flip>.5?2:1;
  const hit=T.lock,jolt=k.on(hit,hit+.3)?10*Math.sin((t-hit)*50)*(1-(t-hit)/.3):0,bob=3*k.wave(.35);
  const turn=k.keys([[0,-1.5],[T.rise,.3],[T.lock,1],[T.consent,.5]],'linear');
  const ty=-312+(-up)+bob*(t>T.rise+1.7);
  toaster(k,x+jolt,650,z,{turn,lever:1-k.p(T.rise,T.rise+.25,'back'),slice:()=>toast(k,0,ty,1.02,{side,sx:Math.max(.06,Math.abs(a))})});
  // lens sparkle along the crust
  if(k.on(T.rise+1.1,T.rise+1.8)){const u=k.inOut(T.rise+1.1,T.rise+1.8);k.star(x+112,650-312-222,34*u,'#ffffff',{points:4,inner:.16,rot:t*60})}
  if(t>=hit-.22){const u=k.p(hit-.22,hit,'in');padlock(k,x+jolt,k.mix(-160,212,u),1.12,k.p(hit,hit+.08));k.burst(x,250,hit,{color:UI,r0:80,r1:170,width:7})}
  if(t<T.rise+.3)k.kinetic('We reimagined bread.',74,250,{...thin(116),start:.1,stagger:.22,dur:.8,style:'blur',maxWidth:560,leading:1.02,end:T.rise+.25,out:.35});
  if(t>T.lock){
    const b=T.lock+.3;
    k.layer({x:955,y:350,scale:k.p(b,b+.35,'back')},()=>{
      k.layer({shadow:[0,20,44,'#3a2c1c44']},()=>k.rr(-265,-215,530,430,30,'#ffffff'));
      k.block('Upgrade to\nCrumb Pro to\nunlock Side Two.',-222,-122,{...thin(58,{weight:300}),maxWidth:450,leading:1.12});
      k.button(0,140,444,86,'Unlock $6.99 / month',{fill:UI,size:31,radius:43,font:F});
    });
  }
}

function consent(k){
  const t=k.t,a=T.consent;studio(k);
  k.layer({alpha:1},()=>{toaster(k,345,650,1,{turn:.5,lever:0,slice:()=>toast(k,0,-312,1.02,{side:2})});padlock(k,345,212,1.12,1)});
  k.rect(0,0,1280,720,'#2a1d0f',{alpha:.5*k.p(a,a+.2)});
  const swap=a+1.62,hit=a+2.05;
  k.layer({x:640,y:k.tween(a+.02,a+.42,1000,372,'back')},()=>{
    k.rr(-440,-220,880,440,30,'#ffffff');
    k.text('This toaster uses crumbs.',-388,-122,{size:62,font:F,weight:500,tracking:-2,fill:INK,align:'left',max:776});
    k.text('We and 1,482 partners would like to know about your breakfast.',-386,-62,{size:25,font:F,weight:400,fill:'#7b6b56',align:'left',small:true});
    [['Butter',0],['Jam',1],['What you did to that bagel',2]].forEach(([s,i])=>{const X=[-386,-210,-66][i];k.toggle(X+27,2,1,{w:54,h:30,color:UI});k.text(s,X+64,10,{size:23,font:F,weight:500,fill:INK,align:'left',small:true})});
    k.button(-190,130,390,92,'Accept all',{fill:UI,size:36,radius:20,font:F});
    // Reject becomes Accept just as you reach it
    const f=k.p(swap,swap+.22,'inOut');k.layer({x:218,y:130,sy:Math.max(.05,Math.abs(Math.cos(f*Math.PI)))},()=>{f<.5?k.rr(-195,-46,390,92,20,'#e9e3d8'):0;k.button(0,0,390,92,f<.5?'Reject':'Accept all',{fill:f<.5?'#e9e3d8':UI,ink:f<.5?INK:'#ffffff',size:36,radius:20,font:F})});
    k.ring(230,140,hit,{color:UI,r:180,width:9});
  });
  const [cx,cy]=k.keys([[a+.7,[1130,690]],[swap,[860,512],'inOut'],[hit,[870,514]]]);k.cursor(cx,cy,{press:hit,scale:1.7});
}

function firmware(k){
  const a=T.firm,z=k.tween(a,a+.7,1,2.5,'inOut');
  k.cam({x:k.tween(a,a+.7,640,820,'inOut'),y:k.tween(a,a+.7,360,500,'inOut'),zoom:z},()=>{
    studio(k);
    toaster(k,640+k.tween(a,a+.7,0,0),650,1,{turn:k.mix(-.4,.1,k.p(a,T.end,'linear')),lever:1,dial:()=>{
      k.arc(0,-150,54,0,360,{stroke:'#3d3428',width:7});k.arc(0,-150,54,0,14.4,{stroke:'#6f9bff',width:7});
      const r=k.t*300;k.arc(0,-150,43,r,r+70,{stroke:'#ffffff44',width:2.5});
      k.text('4%',1,-137,{size:38,font:F,weight:300,tracking:-1,fill:'#fff'});
    }});
  });
  k.layer({x:k.tween(a+.35,a+.75,1400,944,'back'),y:330},()=>{
    k.layer({shadow:[0,20,44,'#3a2c1c55']},()=>k.rr(-272,-130,544,260,30,'#ffffff'));
    k.text('Updating toaster',-228,-48,{size:52,font:F,weight:300,tracking:-2,fill:INK,align:'left'});
    k.bar(-228,-12,456,18,.04,{back:'#e9e3d8',fill:UI});
    k.text('Do not remove bread.',-228,72,{size:41,font:F,weight:600,tracking:-1,fill:UI,align:'left'});
  });
}

function endCard(k){
  const a=T.end,t=k.t;studio(k);
  const pop=a+.75,h=k.keys([[pop,-262],[pop+.22,40,'out'],[pop+.42,-6,'inOut'],[pop+.55,0]]);
  const burn=()=>{const o={font:'Archivo Black',weight:400,fill:'#4a210a'};k.layer({y:-124,rot:-4},()=>{k.rr(-88,-68,176,116,8,null,{stroke:'#4a210a',width:5,alpha:.85});k.text('HUGE',0,-36,{...o,size:25,quiet:true});k.text('MATTRESS',0,-4,{...o,size:27,max:158,quiet:true});k.text('SALE',0,38,{...o,size:42,quiet:true})})};
  toaster(k,900,662,.98,{turn:k.mix(-1,1,k.p(a,15,'linear')),lever:1-k.p(pop,pop+.12),slice:()=>toast(k,0,-308-h,1.2,{burn,rot:0})});
  for(let i=0;i<3;i++)if(t>pop){const c=k.ctx,u=(t-pop)*.7+i,x=840+i*60;c.beginPath();c.moveTo(x,60);c.bezierCurveTo(x-14+9*Math.sin(u*3),44,x+14+9*Math.sin(u*3+1),24,x+9*Math.sin(u*3+2),4);k.ink(null,{stroke:'#7a5a3a55',width:6})}
  k.kinetic('crumb',62,300,{...thin(208),start:a+.05,stagger:.06,dur:.6,by:'char',style:'blur'});
  k.circle(k.measure('crumb',thin(208))+84,290,11*k.p(a+.5,a+.8,'back'),BUTTER,{stroke:'#c4932f',width:2});
  k.kinetic('Toast, as a service.',76,372,{...thin(50,{weight:400,tracking:-1.5}),start:a+.4,stagger:.07,style:'rise',maxWidth:560});
  k.layer({x:78,y:470,alpha:k.p(pop+.35,pop+.5)},()=>{k.rr(0,-39,430,60,30,UI);k.text('Free plan contains adverts',215,1,{size:29,font:F,weight:600,fill:'#fff'})});
  k.legal('Side Two sold separately. Crusts are a premium feature. Cancel any time by moving house.',{y:700,size:19,fill:'#6b5638'});
}

export default defineAd({
  id:'crumb',title:'CRUMB',tagline:'Toast, as a service.',seconds:15,
  draw(k){
    const t=k.t;
    if(t<T.consent)reveal(k);else if(t<T.firm)consent(k);else if(t<T.end)firmware(k);else endCard(k);
    k.wipe(T.firm,{type:'flash',color:CREAM,dur:.3});k.wipe(T.end,{type:'flash',color:CREAM,dur:.5});
  },
  sound(s){
    s.music({bpm:60,chords:'Dmaj7 Gmaj7',parts:[{voice:'pad',octave:3,pattern:'x...............',length:16,gain:.35}],
      melody:[{voice:'piano',notes:'F#4:2 A4:2 D5:4 E5:4',gain:.6},{voice:'choir',notes:'D4+A4+D5:7',at:2.6,gain:.4}]},{from:0,to:T.lock-.1,gain:.5,fadeOut:.04});
    s.music({bpm:60,chords:'Bm7',parts:[{voice:'pad',octave:3,pattern:'x...............',length:10,gain:.35}],melody:[{voice:'piano',notes:'B3:3 D4:3 F#4:4',gain:.6}]},{from:T.lock+.4,to:T.consent,gain:.32,fadeOut:.05});
    s.music({bpm:60,chords:'Gmaj7',parts:[{voice:'pad',octave:3,pattern:'x...............',length:9,gain:.35}],melody:[{voice:'piano',notes:'D4:3 B3:3 A3:3',gain:.6}]},{from:T.firm,to:T.end,gain:.36});
    s.music({bpm:60,chords:'D',melody:[{voice:'piano',notes:'F#4:1 A4:1 D5:8',gain:.6},{voice:'pad',notes:'D3+A3+F#4:10',gain:.4},{voice:'piano',notes:'D2+A2:8',at:.5,gain:.35}]},{from:T.end+.05,to:15,gain:.5,fadeOut:.5});
    s.bed('amb_studio_room',0,15,.2);
    s.q('reverse_swell',T.rise-1.2,{gain:.25});s.q('light_switch',T.rise,{gain:.4});s.q('commercial_sparkle',T.rise+1.1,{gain:.35});
    s.q('impact_metal_clang',T.lock,{gain:.5,to:T.lock+.7,fadeOut:.4});s.q('gameshow_wrong',T.lock+.3,{gain:.25,rate:1.4});
    s.q('commercial_pop',T.consent+.1,{gain:.6});s.q('commercial_pop',T.consent+1.62,{gain:.5,rate:1.5});s.q('camera_click',T.consent+2.05,{gain:.6});s.q('gameshow_correct',T.consent+2.08,{gain:.3,to:T.firm+.1,fadeOut:.2});
    s.q('oven_timer_beep',T.firm+.4,{gain:.3});s.q('oven_timer_beep',T.firm+1.4,{gain:.3,rate:.8});
    s.q('light_switch',T.end+.75,{gain:.5});s.q('microwave_ding',T.end+.78,{gain:.45});s.q('sizzle_pan',T.end+.95,{gain:.25,to:T.end+1.7,fadeOut:.3});
  }
});
