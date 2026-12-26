// Props copied from lib/commercials/ads/hallucinex.mjs (harvest: do not edit the original).

const PAPER='#fffaf1',INK='#3d4a5c',CORAL='#ef8a72',SERIF='Cardo',SANS='DM Sans';
function pill(k,x,y,rot,word,s=1){k.layer({x,y,rot,scale:s},()=>{
  k.ellipse(3,20,44,8,'#7a5a4a22');k.layer({clip:[-46,-20,92,40,20]},()=>{k.rect(-46,-20,46,40,'#ffffff');k.rect(0,-20,46,40,'#f6a08b');k.rect(-46,8,92,14,'#8a4a4a1c')});
  k.rr(-46,-20,92,40,20,null,{stroke:'#b9695a',width:2.2});k.rr(-34,-14,64,6,3,'#ffffffb0');if(word)k.text(word,-22,7,{size:19,font:SANS,weight:700,fill:INK,small:true})})}
function bottle(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{   // base at 0,0; about 430 tall
  k.ellipse(12,0,150,17,'#8a5a4a30');
  k.rr(-122,-338,244,338,34,k.lin(-122,0,122,0,'#ea8560','#ffc39a','#f8a67e','#df7352'),{stroke:'#b85f46',width:3});
  k.layer({clip:[-116,-332,232,326,30]},()=>{for(let i=0;i<16;i++)k.layer({x:-94+(i*61)%190,y:-22-Math.floor(i/4)*24-(i%3)*6,rot:i*47,alpha:.6},()=>{k.rr(-30,-13,60,26,13,i%2?'#fff4ec':'#f6907a');k.rr(-20,-9,38,4,2,'#ffffffa0')})});
  k.rr(-122,-272,244,196,0,PAPER);k.rect(-122,-272,244,9,'#9fc9b5');k.rect(-122,-85,244,9,'#9fc9b5');
  k.layer({clip:[-122,-263,244,178]},()=>{k.circle(0,-206,30,'#ffc27a');for(let i=0;i<7;i++){const a=(180+i*30)*Math.PI/180;k.line([[Math.cos(a)*37,-206+Math.sin(a)*37],[Math.cos(a)*46,-206+Math.sin(a)*46]],'#f0a55e',4)}k.rect(-122,-206,244,130,PAPER);k.line([[-62,-204],[62,-204]],'#9fc9b5',3)});
  k.text('HALLUCINEX',0,-164,{size:33,font:SERIF,weight:700,fill:INK,small:true,max:214});k.text('(confidensitol)',0,-139,{size:20,font:SERIF,weight:400,italic:true,fill:CORAL,small:true});
  k.text('THE ONCE-DAILY MAYBE',0,-108,{size:13,font:SANS,weight:700,fill:'#6b8f80',tracking:1.2,small:true});
  k.rect(-122,-272,36,196,k.lin(-122,0,-86,0,'#a0604a40','#a0604a00'));k.rect(82,-272,40,196,k.lin(82,0,122,0,'#a0604a00','#a0604a55'));
  k.rr(-98,-318,14,300,7,'#ffffff70');
  k.rr(-134,-418,268,86,16,k.lin(-134,0,134,0,'#dfe6e8','#ffffff','#f4f7f7','#c9d4d8'),{stroke:'#9fb0b8',width:3});for(let i=0;i<19;i++)k.line([[-117+i*13,-402],[-117+i*13,-348]],'#a9b9c055',3);k.rr(-120,-411,236,8,4,'#ffffff');
})}
function speech(k,text,x,y,{scale=1,size=36,tip=1,fill='#ffffff',font=SERIF}={}){   // x,y is the tail tip; tip<0 puts the body to the left
  if(scale<=0)return;const w=k.measure(text,{size,font,weight:700})+56,h=size*1.9;
  k.layer({x,y,scale},()=>{const l=tip<0?-w+46:-46;k.poly([[0,0],[tip*10-14,-32],[tip*10+22,-32]],fill,{stroke:'#8fa0b4',width:2.5});k.rr(l,-28-h,w,h,h/2,fill,{stroke:'#8fa0b4',width:2.5});k.poly([[1,-5],[tip*10-11,-34],[tip*10+19,-34]],fill);k.text(text,l+w/2,-28-h/2+size*.33,{size,font,fill:INK})})}
function certainty(k,x,y,value,color,scale=1){k.layer({x,y,scale},()=>{
  k.rr(-104,-26,208,52,26,PAPER,{stroke:'#a9b6c2',width:2});k.text('CERTAINTY',-86,6,{size:16,font:SANS,weight:700,fill:'#6d7b8c',align:'left',tracking:.8,small:true});k.text(Math.round(value)+'%',88,9,{size:26,font:SANS,weight:800,fill:color,align:'right',small:true})})}
function lampshade(k,x,y,s){k.layer({x,y,scale:s},()=>{k.poly([[-40,0],[40,0],[230,560],[-230,560]],k.lin(0,0,0,420,'#fff0b050','#fff0b000'));k.poly([[-52,-78],[52,-78],[86,14],[-86,14]],'#f6c98a',{stroke:'#b98a52',width:3});for(let i=-3;i<=3;i++)k.line([[i*14,-76],[i*23,12]],'#d9a45e66',3);k.rect(-88,10,176,8,'#ef8a72')})}
export {pill,bottle,speech,certainty,lampshade};
