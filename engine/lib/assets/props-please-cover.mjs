// Props copied from lib/commercials/ads/please-cover.mjs (harvest: do not edit the original).

const N={ink:'#0f1d3a',deep:'#182b52',mid:'#24406f',soft:'#3f6096',pale:'#9fb4cc',cream:'#fbf3e2',sand:'#eedcbd',red:'#dd4335'};
const SOFT='Bitter',TXT='DM Sans',QUOTE='do it again but GOOD this time';
const paper=(k,o,fn)=>k.layer({shadow:[2,7,9,'#0a142b80'],...o},fn);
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
export {clipboard,heart,mark};
