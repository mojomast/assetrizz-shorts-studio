// Props copied from lib/commercials/ads/benchmaxx.mjs (harvest: do not edit the original).

const G='#c4ff0e',D='#8fc400',K='#090b07',K2='#14180e',K3='#1f2615',W='#f6f8ee',HOT='#ff5a1f';
const F='Anton',S='Liberation Sans Narrow',LEAN=-.2;
function tub(k,x,y,R,{spin=0,rot=0,sx=1,sy=1,flavour,label=G,accent=K}={}){
  const ry=R*.13,hb=R*1.72,hl=R*.42,rl=R*.94,c=k.ctx;
  const cyl=(r,y0,y1,e=ry)=>{c.beginPath();c.moveTo(-r,y0);c.lineTo(-r,y1);c.ellipse(0,y1,r,e,0,Math.PI,0,true);c.lineTo(r,y0);c.ellipse(0,y0,r,e,0,0,Math.PI,false);c.closePath()};
  const wrap=(str,yy,size,o={})=>{const s={size,font:F,weight:400},chars=[...str],ws=chars.map(q=>k.measure(q,s)+(o.tracking??0));let tot=ws.reduce((a,v)=>a+v,0),f=o.max&&tot>o.max?o.max/tot:1,q=-tot*f/2;
    chars.forEach((ch,i)=>{const a=(q+ws[i]*f/2)/R+spin;q+=ws[i]*f;const co=Math.cos(a);if(co<.12)return;k.layer({x:R*Math.sin(a),y:yy+ry*co,sx:co,rot:-Math.sin(a)*7,skew:LEAN},()=>k.text(ch,0,0,{...s,size:size*f,fill:o.fill??K,quiet:true}))})};
  k.layer({x,y,rot,sx,sy},()=>{
    k.ellipse(0,6,R*1.12,ry*1.25,'#00000090');
    cyl(R,-hb,-ry*.4);k.ink(k.lin(-R,0,R,0,[0,'#050604'],[.16,'#3b4133'],[.3,'#15180f'],[.7,'#0c0e08'],[.9,'#30362a'],[1,'#040503']));
    // label
    const l0=-hb*.89,l1=-hb*.1;cyl(R,l0,l1);k.ink(label);
    c.save();cyl(R,l0,l1);c.clip();
    for(const v of [-1.5,-1.22,.98,1.26,3,3.4,3.8]){const a=v+spin,co=Math.cos(a);if(co>.05)k.poly([[R*Math.sin(a),l1+ry*2],[R*Math.sin(a+.3),l1-hb*.24],[R*Math.sin(a+.44),l1-hb*.24],[R*Math.sin(a+.2),l1+ry*2]],accent)}
    c.restore();
    cyl(R*1.001,l0+hb*.27,l0+hb*.565);k.ink(accent);
    wrap('BENCHMAXX',l0+hb*.505,R*.5,{fill:label,max:R*1.72});
    wrap('PASS THE TEST',l0+hb*.185,R*.2,{fill:accent,max:R*1.5,tracking:R*.012});
    if(flavour)wrap(flavour,l1-hb*.045,R*.19,{fill:accent,max:R*1.9});else wrap('5 KG OF ANSWERS',l1-hb*.055,R*.18,{fill:accent,max:R*1.6});
    c.save();cyl(R,l0,l1);c.clip();for(let i=0;i<26;i++){const X=(k.rnd(i,5)*2-1)*R,Y=k.mix(l0,l1,k.rnd(i,6));k.poly([[X,Y],[X+R*.09,Y-R*.03],[X+R*.05,Y+R*.012]],i%3?accent:label,{alpha:.8})}c.restore();
    // sheen over everything
    cyl(R,-hb,-ry*.4);k.ink(k.lin(-R,0,R,0,[0,'#000000b8'],[.13,'#00000030'],[.2,'#ffffff66'],[.27,'#ffffff10'],[.62,'#00000000'],[.86,'#00000060'],[.93,'#ffffff20'],[1,'#000000c0']));
    // neck and ridged lid
    cyl(R*.9,-hb-R*.07,-hb+ry*.1);k.ink('#050604');
    const y1=-hb-R*.07,y0=y1-hl;cyl(rl,y0,y1);k.ink('#0c0e09');
    const N=44;for(let i=0;i<N;i++){const a=(i/N)*6.2832+spin*1.0,co=Math.cos(a),si=Math.sin(a);if(co<=.03)continue;const w=rl*6.2832/N*.56*co,X=rl*si,l=Math.round(k.clamp(34+70*co*(.6+.4*Math.sin(a*1+2.4))+(Math.abs(si+.62)<.09?80:0),10,190));k.rr(X-w/2,y0+ry*co+R*.05,w,hl-R*.09,w*.4,`rgb(${l},${l+6},${l-8})`)}
    cyl(rl*1.012,y1-R*.05,y1+R*.01);k.ink(k.lin(-R,0,R,0,D,G,'#eaffa0',G,'#5c7f00'));
    k.ellipse(0,y0,rl,ry,k.lin(-R,y0,R,y0,'#23281b','#4a5140','#1a1e13'),{stroke:'#6b7560',width:R*.012});
    k.ellipse(0,y0,rl*.8,ry*.78,'#171b11',{stroke:'#39402e',width:R*.014});
    k.layer({y:y0,sy:.15},()=>k.poly([[-R*.1,-R*.42],[R*.3,-R*.42],[R*.06,-R*.06],[R*.32,-R*.06],[-R*.2,R*.5],[-R*.04,R*.08],[-R*.3,R*.08]],G));
  });
}
function plate(k,x,y,s,u,seed=0){
  k.layer({x,y,scale:s},()=>{k.rr(-70,-84,140,168,14,'#2a3120',{stroke:'#4d5840',width:5});k.rr(-58,-72,116,144,6,K);
    for(let i=0;i<4;i++){const h=(26+i*25+10*Math.sin(k.t*14+i+seed))*u;k.rect(-48+i*25,64-h,19,h,i===3?G:W)}k.line([[-54,66],[54,66]],'#77836a',4)});
}
function barbell(k,x,y,s,u,tilt=0){k.layer({x,y,scale:s,rot:tilt},()=>{k.line([[-372,0],[372,0]],'#59634c',17);k.line([[-372,-3],[372,-3]],'#cfd8c0',5);for(const d of [-1,1]){plate(k,d*342,0,.86,u,d);plate(k,d*266,0,1.14,u,d+3);k.rr(d*196-9,-24,18,48,5,G)}})}
export {tub,barbell,plate};
