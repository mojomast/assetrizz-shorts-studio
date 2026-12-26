// Props copied from lib/commercials/ads/were-you-summarized.mjs (harvest: do not edit the original).

const SER='Gelasio',HAND='Lora',GOLD='#e3bd62',INK='#2a1810',PARCH='#f3e6c6',CREAM='#fff4d8',GREEN='#17402f';
const brassFill=(k,x,y,w,h)=>k.lin(x,y,x+w*.6,y+h,[0,'#8f6420'],[.18,'#f4d98c'],[.4,'#c4933a'],[.62,'#f9e6a8'],[.82,'#b9852f'],[1,'#7b5317']);
function plate(k,x,y,w,h,{screws=true,r=8,glint=.8}={}){                             // engraved brass, top left at x,y
  k.rr(x+5,y+9,w,h,r,'#00000066');k.rr(x,y,w,h,r,brassFill(k,x,y,w,h),{stroke:'#4d320c',width:3});k.rr(x+9,y+9,w-18,h-18,r*.6,null,{stroke:'#6b4814',width:1.8});k.rr(x+10,y+10,w-18,h-18,r*.6,null,{stroke:'#fff0be',width:1,alpha:.7});
  if(screws)[[20,20],[w-20,20],[20,h-20],[w-20,h-20]].forEach(([a,b],i)=>{k.circle(x+a,y+b,6,'#9d7226',{stroke:'#4d320c',width:1.4});k.line([[x+a-4,y+b-3+i],[x+a+4,y+b+3-i]],'#4d320c',1.6)});
  const g=(k.t*glint+x*.001)%2.2;if(g<1)k.layer({clip:[x,y,w,h,r]},()=>k.poly([[x-120+g*(w+240),y],[x-60+g*(w+240),y],[x-110+g*(w+240),y+h],[x-170+g*(w+240),y+h]],'#fffbe0',{alpha:.38}));
}
function column(k,x,top,bot,w){
  const h=bot-top;k.rect(x-w*.5,top+w*.26,w,h-w*.5,k.lin(x-w/2,0,x+w/2,0,[0,'#8d8574'],[.25,'#f6f0e0'],[.55,'#ddd4c0'],[1,'#756c5c']));
  for(let i=0;i<7;i++){const q=(i+.5)/7,px=x-w/2+w*q;k.rect(px-w*.035,top+w*.3,w*.05,h-w*.58,k.lin(px-w*.035,0,px+w*.02,0,'#6f675755','#ffffff66'))}
  k.rr(x-w*.66,top,w*1.32,w*.15,4,k.lin(0,top,0,top+w*.15,'#fffaf0','#b5ab96'));k.rr(x-w*.57,top+w*.15,w*1.14,w*.13,w*.06,k.lin(0,top,0,top+w*.3,'#efe7d6','#958b77'));
  k.rr(x-w*.57,bot-w*.27,w*1.14,w*.13,w*.06,k.lin(0,bot-w*.3,0,bot,'#f7f0e0','#948a76'));k.rr(x-w*.66,bot-w*.15,w*1.32,w*.16,3,k.lin(0,bot-w*.15,0,bot,'#f4ecda','#8f8571'));
}
const SPINE=['#5d1f1b','#17402f','#6b4a1e','#23314f','#7a2a22','#0f3024','#8a6a35','#3f1512'];
function books(k,{y0=-30,rows=5,rh=132}={}){
  k.rect(-80,-80,1440,900,'#170805');
  for(let r=0;r<rows;r++){let x=-60,i=0;const base=y0+(r+1)*rh;while(x<1340){const w=24+k.rnd(i,r+20)*26,h=rh-30-k.rnd(i,r+40)*24,col=SPINE[Math.floor(k.rnd(Math.floor(i/4),r+9)*8)];
      k.rr(x,base-h,w-2,h,[4,4,0,0],k.lin(x,0,x+w,0,[0,'#12060488'],[.3,col],[.6,col],[1,'#0c0402']));k.rect(x,base-h,w-2,h,col,{alpha:.42});
      k.rect(x+2,base-h+13,w-6,3,GOLD,{alpha:.75});k.rect(x+2,base-h+20,w-6,1.5,GOLD,{alpha:.6});k.rect(x+2,base-16,w-6,3,GOLD,{alpha:.7});if(i%3===0)k.rr(x+4,base-h+34,w-10,22,2,'#2b0e08',{stroke:GOLD,width:1,alpha:.9});x+=w;i++}
    k.rect(-80,base,1440,16,k.lin(0,base,0,base+16,'#8a4a2f','#3a160d'));k.rect(-80,base+16,1440,11,'#00000077')}
  [250,640,1030].forEach(x=>{k.rect(x-12,-80,24,900,k.lin(x-12,0,x+12,0,'#3a160d','#87452b','#2b0f08'))});
}
function pill(k,x,y,at,click,{scale=1}={}){
  if(k.t<at||k.t>click+.2)return;const u=k.p(at,at+.24,'back'),gone=k.p(click+.05,click+.2),pr=k.t>=click?.88:1;
  k.layer({x,y,scale:scale*u*pr*(1-gone*.6),alpha:1-gone},()=>{k.rr(-122,-27,250,66,33,'#0a1a4055');k.rr(-126,-33,252,66,33,k.t>=click?'#cfdcff':'#ffffff',{stroke:'#5b7cfa',width:4});
    [-13,0,13].forEach((d,i)=>{k.circle(-100,d,3.6,'#5b7cfa');k.rr(-91,d-2.5,[24,17,21][i],5,2.5,'#5b7cfa')});k.text('Summarize',29,11,{size:29,font:'Inter',weight:700,fill:'#2f47b8',tracking:-.6,quiet:true})});
}
export {plate,column,books,pill};
