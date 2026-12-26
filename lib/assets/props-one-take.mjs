// Props copied from lib/originals/films/one-take.mjs (harvest: do not edit the original).

function parcel(k,x,y,s=1,rot=0){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-78,-52,156,104,9,k.lin(0,-52,0,52,'#d9ae74','#b4844c'),{stroke:'#1b2229',width:4});
    k.rect(-13,-52,26,104,'#ecd6a2');k.rect(-78,-7,156,14,'#ecd6a2');
    k.rr(-62,-40,124,44,4,'#fffaf0',{stroke:'#1b2229',width:2});
    k.text('TO: THE EDITOR',0,-22,{size:13.5,weight:800,fill:'#1b2229',quiet:true});k.text('DO NOT CUT',0,-5,{size:15,weight:900,fill:'#a3241d',quiet:true});
  });
}
function scissors(k,x,y,s,open,rot=0){
  k.layer({x,y,scale:s,rot},()=>{
    for(const d of [1,-1])k.layer({rot:d*(4+open*26)},()=>{
      k.poly([[-250,-4*d],[-20,-24*d],[20,-6*d],[10,12*d],[-60,10*d]],k.lin(0,-24*d,0,12*d,'#fff0b8','#b8862f'),{stroke:'#3b2a0c',width:4});
      k.line([[0,0],[86,24*d]],'#c99a3c',22);k.ellipse(120,42*d,48,34,null,{stroke:'#3b2a0c',width:28});k.ellipse(120,42*d,48,34,null,{stroke:'#d9a94a',width:20});
    });
    k.circle(0,0,13,'#5c4316',{stroke:'#fff0b8',width:4});
  });
}
export {parcel,scissors};
