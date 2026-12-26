// Props copied from lib/commercials/ads/wingbot.mjs (harvest: do not edit the original).

const C={wine:'#4a1230',deep:'#6d1a41',rasp:'#b8285a',pink:'#e8628a',blush:'#f7a08f',peach:'#ffc79f',cream:'#fff2e3',gold:'#ffb454',amber:'#e98a3c',teal:'#2f8f8d'};
const heartPath=(c,x,y,r)=>{c.moveTo(x,y-r*.42);c.bezierCurveTo(x+r*.3,y-r*1.12,x+r*1.32,y-r*.82,x+r*1.02,y-r*.02);c.bezierCurveTo(x+r*.84,y+r*.42,x+r*.26,y+r*.72,x,y+r*1.02);c.bezierCurveTo(x-r*.26,y+r*.72,x-r*.84,y+r*.42,x-r*1.02,y-r*.02);c.bezierCurveTo(x-r*1.32,y-r*.82,x-r*.3,y-r*1.12,x,y-r*.42);c.closePath()};
function heart(k,x,y,r,fill,o){if(r<=0)return;k.ctx.beginPath();heartPath(k.ctx,x,y,r);k.ink(fill,o)}
function ring(k,x,y,s,a,b,front){k.layer({x,y,scale:s,clip:front?[-200,0,400,120]:[-200,-120,400,121]},()=>{k.ellipse(0,0,128,40,null,{stroke:C.wine,width:52});k.ellipse(0,0,128,40,null,{stroke:a,width:44});k.ellipse(0,0,128,40,null,{stroke:b,width:44,dash:[46,46],cap:'butt'})})}
export {heart,ring};
