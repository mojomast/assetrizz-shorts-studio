// Props copied from lib/commercials/ads/stand-in.mjs (harvest: do not edit the original).

const CREAM='#f8f3e8',SAND='#ebe1cd',TEAL='#12897f',DEEP='#0c4a4c',MINT='#bfe3da',CORAL='#ff6b57',PEACH='#ffd0c2',W='#ffffff';
function hand(k,x,y,s=1,rot=0){                                    // raised-hand badge
  k.layer({x,y,scale:s},()=>{k.circle(0,0,25,CORAL,{stroke:W,width:4});k.layer({rot},()=>{for(const [a,b,c] of [[-8,-11,4],[-2.7,-15,4],[2.7,-14,4],[8,-10,4]])k.line([[a,6],[a,b]],W,4.6);k.rr(-10.5,-3,21,17,7,W);k.line([[9,8],[15,1]],W,5)})});
}
function mic(k,x,y,off=true,s=1){k.layer({x,y,scale:s},()=>{k.circle(0,0,15,off?CORAL:TEAL);k.rr(-4,-9,8,13,4,W);k.arc(0,0,7.5,90,270,{stroke:W,width:2});if(off)k.line([[-8,-8],[8,8]],W,2.6)})}
export {mic,hand};
