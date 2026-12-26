// Props copied from lib/commercials/ads/cash-4-compute.mjs (harvest: do not edit the original).

const F='Archivo Black',N='Liberation Sans Narrow',RED='#f0142f',DEEP='#7d0618',GOLD='#ffc928',BLACK='#0d0707',CREAM='#fff4c9';
function coin(k,x,y,r,turn=0,rot=0){
  const c=Math.cos(turn),sx=Math.max(.08,Math.abs(c));
  k.layer({x,y,rot},()=>{k.ellipse(r*.13*Math.sign(c||1),0,r*sx,r,'#9a5a06');k.layer({sx},()=>{k.circle(0,0,r,k.lin(-r,-r,r,r,'#fff3a8','#ffc21f','#d98308'));k.circle(0,0,r*.78,null,{stroke:'#b86f07',width:r*.08});
    k.rr(-r*.34,-r*.34,r*.68,r*.68,r*.08,'#b86f07');for(const i of [-1,0,1])for(const s of [-1,1]){k.rect(i*r*.22-r*.05,s*r*.46-r*.1,r*.1,r*.2,'#b86f07');k.rect(s*r*.46-r*.1,i*r*.22-r*.05,r*.2,r*.1,'#b86f07')}k.rr(-r*.18,-r*.18,r*.36,r*.36,r*.05,'#ffe06a')})});
}
function ribbon(k,str,x,y,w,{h=66,size=44,fill=RED,ink='#fff',rot=0,scale=1,flip=false}={}){if(scale<=0)return;k.layer({x,y,rot,scale},()=>{const g=w/2;for(const s of [-1,1])k.poly([[s*(g-24),-h/2+14],[s*(g+44),-h/2+14],[s*(g+20),14],[s*(g+44),h/2+14],[s*(g-24),h/2+14]],DEEP);k.rect(-g,-h/2,w,h,fill);k.rect(-g,-h/2+5,w,3,flip?RED:GOLD);k.rect(-g,h/2-8,w,3,flip?RED:GOLD);k.text(str,0,size*.35,{size,font:N,weight:700,fill:ink,max:w-36})})}
function gpu(k,{spin=6,x=0,y=0,scale=1,rot=0,bail=false}={}){                                // 400x176, centred
  k.layer({x,y,scale,rot},()=>{
    if(bail){k.circle(0,-104,20,null,{stroke:'#8b5205',width:15});k.circle(0,-104,20,null,{stroke:'#ffd552',width:8})}
    k.rr(-196,-78,404,176,16,'#050507');                                                // thickness
    k.rect(-120,84,176,20,'#143d27');for(let i=0;i<18;i++)k.rect(-116+i*9.4+(i>4?8:0),88,6,18,k.lin(0,88,0,106,'#fff0a0','#d18f10'));
    for(let i=0;i<40;i++)k.rect(-178+i*9.2,-92,5,12,i%2?'#dfe4ea':'#98a1ab');              // fins
    k.rr(-200,-86,400,174,16,k.lin(0,-86,0,88,'#4c505c','#23252e','#15161c'),{stroke:'#08080b',width:5});
    k.poly([[-200,-46],[-150,-86],[-92,-86],[-200,18]],GOLD);k.poly([[200,46],[150,88],[92,88],[200,-18]],GOLD);k.poly([[-200,34],[-76,-86],[-64,-86],[-200,48]],RED);k.poly([[200,-34],[76,88],[64,88],[200,-48]],RED);
    k.rr(-192,-81,384,4,2,'#ffffff70');
    for(let f=-1;f<=1;f++){const cx=f*124;
      k.circle(cx,2,63,'#08080b');k.circle(cx,2,60,null,{stroke:'#ffcf3d',width:5});k.circle(cx,2,55,k.rad(cx,2,56,'#2b2e38','#101116'));
      k.layer({x:cx,y:2,rot:k.t*spin*(f?360:-360)%360},()=>{for(let i=0;i<9;i++)k.layer({rot:i*40},()=>{k.ctx.beginPath();k.ctx.moveTo(-5,-14);k.ctx.bezierCurveTo(-18,-30,-14,-48,2,-52);k.ctx.bezierCurveTo(16,-52,20,-48,18,-46);k.ctx.bezierCurveTo(6,-36,6,-24,8,-13);k.ctx.closePath();k.ink(k.lin(-14,-50,18,-14,'#8c93a5','#3b3f4d'))})});
      k.circle(cx,2,17,'#1a1b22',{stroke:'#ffcf3d',width:3});k.circle(cx-5,-3,4,'#ffffff80');
      for(const s of [-1,1])k.circle(cx+s*62,s*70,5,'#c8ced8',{stroke:'#33363f',width:2});
    }
    k.rr(-222,-100,20,208,3,k.lin(-222,0,-202,0,'#f1f4f7','#a3abb5'),{stroke:'#3a3f48',width:3});for(const y of [-66,-30,6,42])k.rr(-217,y,10,24,3,'#2b2f38');k.rect(-230,-104,30,8,'#cfd5dc',{stroke:'#3a3f48',width:2});
  });
}
function cushion(k,x,y,s){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,92,330,28,'#00000090');
  k.ctx.beginPath();k.ctx.moveTo(-300,-20);k.ctx.bezierCurveTo(-200,-66,200,-66,300,-20);k.ctx.bezierCurveTo(318,20,318,50,304,86);k.ctx.bezierCurveTo(200,104,-200,104,-304,86);k.ctx.bezierCurveTo(-318,50,-318,20,-300,-20);k.ink(k.lin(0,-60,0,100,'#ff4057','#c40a27','#5e0413'));
  k.ctx.beginPath();k.ctx.ellipse(0,-20,232,26,0,0,7);k.ink('#7d0618',{alpha:.65});
  for(const a of [-1,1]){k.line([[a*300,-18],[a*240,-14]],'#ffffff30',7);k.line([[a*250,60],[a*150,30]],'#4e0310',5,{alpha:.6})}
  k.ctx.beginPath();k.ctx.moveTo(-304,84);k.ctx.bezierCurveTo(-200,104,200,104,304,84);k.ink(null,{stroke:GOLD,width:9,dash:[10,7],cap:'butt'});
  for(const [a,b] of [[-302,-18],[302,-18],[-304,84],[304,84]]){k.circle(a,b,14,k.rad(a-4,b-5,18,'#fff2a0','#d98a0c'));for(let i=-3;i<=3;i++)k.line([[a+i*2,b+12],[a+i*4.5+k.wave(1,i)*2,b+48]],i%2?'#ffc928':'#c77c08',4)}
})}
function house(k,s=1){k.layer({scale:s},()=>{
  k.rect(-80,-96,160,96,k.lin(-80,0,80,0,'#fff2d6','#e2c796'),{stroke:'#3b1a10',width:5});k.rect(38,-172,22,50,'#a3432d',{stroke:'#3b1a10',width:5});
  k.poly([[-102,-92],[0,-172],[102,-92]],k.lin(0,-172,0,-92,'#ff5a4a','#b01227'),{stroke:'#3b1a10',width:6});
  k.rr(-16,-58,32,58,3,'#8a4b23',{stroke:'#3b1a10',width:4});k.circle(8,-28,3,GOLD);for(const a of [-54,54]){k.rect(a-17,-70,34,30,'#8fd8ff',{stroke:'#3b1a10',width:4});k.line([[a,-70],[a,-40]],'#3b1a10',3)}
  k.ellipse(-86,-8,22,18,'#4f9e3c',{stroke:'#3b1a10',width:4});k.ellipse(88,-6,18,15,'#4f9e3c',{stroke:'#3b1a10',width:4})})}
export {coin,gpu,cushion,house,ribbon};
