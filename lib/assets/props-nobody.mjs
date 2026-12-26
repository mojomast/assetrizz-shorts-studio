// Props copied from lib/commercials/ads/nobody.mjs (harvest: do not edit the original).

const F={font:'Montserrat',weight:200},ICE='#e6eeff',RED='#ff2f45',INK='#070b18',TAU=Math.PI*2;
const bodyPath=c=>{c.moveTo(-398,-62);c.bezierCurveTo(-414,-96,-414,-134,-402,-164);c.bezierCurveTo(-392,-172,-360,-172,-340,-176);c.bezierCurveTo(-250,-226,-160,-246,-60,-246);c.bezierCurveTo(60,-246,128,-206,204,-164);c.bezierCurveTo(290,-154,364,-140,400,-108);c.bezierCurveTo(414,-90,410,-62,398,-44);c.bezierCurveTo(388,-34,360,-34,346,-36);c.lineTo(-344,-36);c.bezierCurveTo(-372,-36,-390,-44,-398,-62);c.closePath()};
const glassPath=c=>{c.moveTo(-300,-172);c.bezierCurveTo(-222,-214,-150,-232,-60,-232);c.bezierCurveTo(44,-232,104,-198,162,-160);c.lineTo(-286,-160);c.bezierCurveTo(-300,-161,-306,-167,-300,-172);c.closePath()};
function wheel(k,x,rot){const c=k.ctx;k.layer({x,y:-68},()=>{
  k.circle(0,0,79,'#04060d');k.circle(0,0,68,k.rad(-14,-22,80,'#23283a','#05070e'));k.circle(0,0,55,'#0a0d18',{stroke:'#a9b6d8',width:2.2});
  k.layer({rot},()=>{for(let i=0;i<9;i++)k.layer({rot:i*40},()=>{c.beginPath();c.moveTo(-3,-12);c.lineTo(-9,-51);c.lineTo(5,-53);c.lineTo(5,-12);c.closePath();k.ink(k.lin(-9,-50,6,-14,'#d9e2f7','#3c4766'))})});
  k.circle(0,0,55,k.rad(0,0,55,[0,'#ffffff00'],[.7,'#ffffff00'],[1,'#c6d2f03a']));k.circle(0,0,13,'#11162a',{stroke:'#aeb9d8',width:2});k.circle(0,0,3,RED);
})}
function side(k,x,y,s,{rot=0,dawn=0,brake=0,rider={},plain=false,pitch=0}={}){const c=k.ctx;k.layer({x,y,scale:s},()=>{
  if(!plain)k.ellipse(0,2,430,17,k.rad(0,2,430,'#000000d8','#00000000'));
  k.layer({rot:pitch},()=>{
    // the roof blade: this is, legally, a taxi
    k.rr(-106,-262,112,18,[9,9,2,2],k.lin(0,-262,0,-244,'#fff3d2','#e5b36c'),{stroke:'#141a30',width:2});k.text('TAXI',-50,-248,{size:14,font:'Montserrat',weight:700,tracking:7,fill:'#1a2140',quiet:true});
    c.beginPath();bodyPath(c);k.ink(k.lin(0,-246,0,-36,[0,dawn?'#e9b9b5':'#aeb4e4'],[.1,'#56659c'],[.36,'#2c3a68'],[.46,dawn?'#c79bb0':'#8895cd'],[.53,'#34426f'],[.78,'#111a38'],[.93,dawn?'#6f5e88':'#3f4a7c'],[1,'#0a1024']));
    k.layer({clip:bodyPath},()=>{
      // light runs along the flank
      for(let i=0;i<4;i++){const px=520-((k.t*760+i*330)%1320);k.layer({skew:-.8,blend:'screen'},()=>k.rect(px-150,-170,130,150,k.lin(px-150,0,px-20,0,'#9db2ff00','#b9c6ff66','#9db2ff00')))}
      c.beginPath();c.moveTo(-404,-140);c.bezierCurveTo(-200,-158,140,-150,404,-104);c.lineTo(404,-98);c.bezierCurveTo(140,-138,-200,-146,-404,-128);c.closePath();k.ink(k.lin(-400,0,400,0,[0,'#ffffff22'],[.4,'#ffffffb0'],[1,'#ffffff30']));
      c.beginPath();c.moveTo(-170,-60);c.bezierCurveTo(-60,-92,60,-90,176,-56);c.lineTo(176,-36);c.lineTo(-170,-36);c.closePath();k.ink('#050917aa');
      k.rect(-420,-42,840,10,'#04060d');
    });
    // cabin
    c.beginPath();glassPath(c);k.ink(k.lin(0,-232,0,-160,'#16204a','#3b3a63'));
    k.layer({clip:glassPath},()=>{
      k.rr(-232,-206,60,70,16,'#10162e');k.rr(12,-212,46,30,12,'#141b36');k.rr(6,-186,58,50,12,'#10162e');k.line([[52,-186],[20,-150]],'#53608f',4);     // rear bench, vacant driver's seat with its belt on
      k.circle(-120,-170,120,k.rad(-120,-170,120,'#ffcf9a66','#ffcf9a00'));
      if(!plain)k.actor('p',-128,84,.8,{motion:'auto',emotion:'warm',shadow:false,...rider});
      k.line([[104,-186],[92,-160]],'#0a0f22',9);
      k.layer({skew:-.7},()=>k.rect(-150-((k.t*500)%900)+180,-240,70,90,'#ffffff18'));
    });
    c.beginPath();glassPath(c);k.ink(null,{stroke:'#0a0f22',width:4});c.beginPath();c.moveTo(-304,-174);c.bezierCurveTo(-222,-217,-150,-236,-60,-236);c.bezierCurveTo(46,-236,108,-201,168,-161);k.ink(null,{stroke:dawn?'#ffe3d2':'#dfe6ff',width:2.4});
    k.rect(-26,-233,8,74,'#0a0f22');k.line([[-22,-158],[-26,-52]],'#060a18',2.2);k.line([[-206,-158],[-178,-104]],'#060a18',2);k.rr(-70,-138,34,4,2,'#c8d3f5');k.rr(52,-134,34,4,2,'#c8d3f5');
    c.beginPath();c.moveTo(122,-172);c.bezierCurveTo(126,-188,152,-186,158,-170);c.closePath();k.ink('#1a2448',{stroke:'#8b98cc',width:1.5});
    // lamps
    c.beginPath();c.moveTo(-406,-152);c.bezierCurveTo(-380,-158,-340,-158,-306,-156);k.ink(null,{stroke:RED,width:6+brake*3});k.circle(-398,-152,110+60*brake,k.rad(-398,-152,110+60*brake,RED+'88',RED+'00'));
    c.beginPath();c.moveTo(402,-106);c.bezierCurveTo(380,-122,350,-130,322,-134);k.ink(null,{stroke:'#f6f9ff',width:5});k.circle(392,-110,120,k.rad(392,-110,120,'#dfe9ffaa','#dfe9ff00'));
  });
  [-250,252].forEach(q=>wheel(k,q,rot));
})}
function topCar(k,x,y,rot,night){k.layer({x,y,rot,scale:1.12},()=>{                 // nose along -y
  k.rr(-20,-41,44,90,18,'#00000066');
  k.rr(-21,-46,42,92,17,k.lin(-21,0,21,0,'#8f9ad0','#46548c','#aab4e4'),{stroke:'#0a0f22',width:2});
  k.poly([[-16,-18],[16,-18],[13,-4],[-13,-4]],'#0c122a');k.rr(-14,-3,28,28,6,'#2c386a');k.poly([[-13,27],[13,27],[15,36],[-15,36]],'#0c122a');k.rr(-11,6,22,7,3,'#ffe2a8');
  k.rect(-17,-45,10,4,'#fff');k.rect(7,-45,10,4,'#fff');k.rect(-17,42,34,4,RED);
  k.layer({blend:'screen',alpha:night},()=>{k.poly([[-14,-44],[-78,-250],[78,-250],[14,-44]],k.lin(0,-44,0,-250,'#eaf0ffcc','#9fb4ff00'));k.circle(0,46,54,k.rad(0,46,54,RED+'cc',RED+'00'))});
})}
function bag(k,x,y,s){const w=Math.sin(k.t*3.1),c=k.ctx;k.layer({x:x+w*5,y:y+Math.cos(k.t*2.3)*4,rot:w*14,scale:s},()=>{
  k.ellipse(8,12,26,20,'#00000040');c.beginPath();c.moveTo(-20,-12);c.bezierCurveTo(-30,4,-26,24+w*3,-6,24);c.bezierCurveTo(14,28,30,16,24,-4);c.bezierCurveTo(22,-14,18,-15,14,-12);c.lineTo(12,-27);c.bezierCurveTo(8,-34,3,-28,4,-13);c.lineTo(-6,-14);c.bezierCurveTo(-6,-30,-14,-34,-16,-26);c.closePath();k.ink(k.lin(-24,-20,24,24,'#ffffff','#c9d3f2'),{stroke:'#8c98c8',width:1.8});
  k.line([[-14,-4],[-8,8],[-13,18]],'#a9b4da',1.6);k.line([[6,-4],[2,10],[10,18]],'#a9b4da',1.6)})}
export {side,topCar,bag};
