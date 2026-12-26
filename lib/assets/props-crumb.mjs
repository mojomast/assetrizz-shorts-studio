// Props copied from lib/commercials/ads/crumb.mjs (harvest: do not edit the original).

const CREAM='#f5ead6',INK='#3a2c1c',BUTTER='#f2c75c',UI='#1f5bff',F='DM Sans';
function breadPath(c){c.beginPath();c.moveTo(-104,0);c.lineTo(-104,-128);c.bezierCurveTo(-150,-150,-140,-232,-72,-234);c.lineTo(72,-234);c.bezierCurveTo(140,-232,150,-150,104,-128);c.lineTo(104,0);c.closePath()}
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
function padlock(k,x,y,s,shut){
  k.layer({x,y,scale:s,shadow:[0,8,14,'#00000055']},()=>{const up=(1-shut)*30;
    k.ctx.beginPath();k.ctx.moveTo(-32,6-up*.2);k.ctx.lineTo(-32,-34-up);k.ctx.arc(0,-34-up,32,Math.PI,0);k.ctx.lineTo(32,(shut>.9?6:-30-up));k.ink(null,{stroke:'#7f8aa3',width:15,cap:'butt'});
  });
  k.layer({x,y,scale:s},()=>{k.rr(-56,0,112,88,16,k.lin(0,0,0,88,'#4d7dff',UI));k.rr(-56,0,112,88,16,null,{stroke:'#143fb8',width:3});k.circle(0,36,11,'#fff');k.rect(-4.5,38,9,26,'#fff')});
}
export {toast,toaster,padlock};
