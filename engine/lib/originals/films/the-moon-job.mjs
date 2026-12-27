// THE MOON JOB. A heist in three colours: cold surveillance, red pursuit, honey light.
import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {brush,clamp,ease,mix,rand} from './last-fry-art.mjs';
import {moon,nest,chick,saturn,glint,glitter,logo,rad} from './the-moon-job-art.mjs';
import {lines,soundtrack,cuts} from './the-moon-job-clock.mjs';
const ink='#0a1027',mint='#64ffe2',gold='#ffc44c',cream='#fff7db',hot='#ff5045';
// Cache fx() and vector documents rather than rebuilding hundreds of paths per frame.
const art=new Map();
function picture(k,id,x,y,scale=1,opts={}){
 const key=id+JSON.stringify(opts);
 if(!art.has(key))art.set(key,asset(id).make(opts));
 k.art(art.get(key),x,y,{scale});
}
const background=(k,id,opts={})=>asset(id).make?picture(k,id,640,720,1,opts):place(k,id,640,720,opts);
const small=(k,t)=>k.text(t,640,557,{font:'monospace',size:26,weight:800,fill:cream,stroke:ink,width:6});
function shot(k){
 const {ctx:c,t}=k,b=brush(c),{rect:R,poly:P,line:L,oval:E,layer:A,glow,type:T}=b;
 const p=(a,b)=>clamp((t-a)/(b-a)),u=(a,b)=>ease(p(a,b));
 const active=lines.find(l=>l.from<=t&&t<l.to);
 const speech=active&&active.to-t>.14?.25+.73*Math.abs(Math.sin(Math.floor(t*17)*2.34)):0;
 const pip=(x,y,s=1)=>{
  const Y=y+9*Math.sin(t*3.1);picture(k,'creature.night-mail-pip',x,Y,s);
  if(active?.who==='p')for(let i=-3;i<=3;i++){const h=4+speech*(7+5*Math.sin(t*24+i*3));R(x+(i*6-1.5)*s,Y+(64-h/2)*s,3*s,h*s,mint)}
 };
 const crew=(id,x,y,s=1,pose='rest',opts={})=>place(k,id==='m'?'creature.last-fry-matthew':'creature.last-fry-kyle',x,y,{scale:s,flip:id==='k',pose,talk:active?.who===id?speech:0,headTilt:.035*Math.sin(3.4*t),...opts});
 const goose=(x,y,s,pose,opts={})=>place(k,'creature.goose-hero',x,y,{scale:s,pose,head:[10*Math.cos(t*3),13*Math.sin(t*2.8)],...opts});
 const space=()=>background(k,'set.nebula-space',{tint:'#101435'});
 const cabin=(mode=t<104?'aurora':'night')=>picture(k,'set.night-mail-cab',640,720,1,{mode});
 const desk=()=>picture(k,'prop.night-mail-console',640,722,1.04);
 const pastry=(x,y,s,bite=false)=>place(k,'prop.glowing-muffin',x,y,{scale:s,bite});
 const frame=(a,b,x,y,zoom,fn)=>{const v=u(a,b);k.cam({x:mix(640,x,v),y:mix(360,y,v),zoom:mix(1,zoom,v)},fn)};
 const alert=(title,x,y,w=260,col=hot)=>{k.rr(x-w*.5,y-27,w,54,6,ink,{stroke:col,width:3});k.text(title,x,y+10,{size:28,font:'monospace',weight:800,fill:col,max:w-20})};
 const tug=(x,y,s,facing=1,r=0)=>A(x,y,r,s*facing,()=>{
   picture(k,'prop.night-mail-trail',-244,22);picture(k,'prop.night-mail-train',0,0);
 },s);
 const dock=(sleep=true)=>{
  background(k,'set.laser-vault',{lasers:false});R(0,0,1280,720,'#111b4b66');
  for(let i=0;i<3;i++){
    const h=185+i*142+37*Math.sin(2.2*t+i);
    L([0,h,1280,h+(i-1)*130],'#ed295a42',15);L([0,h,1280,h+(i-1)*130],'#ff6781',3);
  }
  if(sleep)goose(207,608,.76,'sleep');
 };
 const lineTrain=(x,y,size,rot=0)=>{
   tug(x,y,size,1,rot);
   L([x-118*size,y+53*size,x-147*size,y+153*size],'#f0ae63',5);
   moon(b,x-147*size,y+182*size,56*size,{spin:Math.sin(t*4)*.14});
 };
 c.save();c.lineJoin='round';c.lineCap='round';
 if(t<3.9){
  background(k,'set.neon-city-night',{moon:false,dx:t*6,hor:608});
  if(t<2.48)moon(b,666,222-690*u(2.08,2.72),128+6*t);
  if(t>=2.2){const fade=u(2.2,2.57);R(0,0,1280,720,`rgba(2,4,22,${.71*fade})`);
   c.setLineDash([11,13]);E(666,222,139,139,null,cream,3);c.setLineDash([]);alert('MISSING',666,227,228);}
 }else if(t<7.32){
  frame(3.9,7.3,590,311,1.24,()=>{
   cabin();pip(340,308,2.08);desk();R(548,126,536,338,ink);R(557,135,518,320,'#17264e');
   k.layer({clip:[557,135,518,320]},()=>{goose(808,638,.81,'stand',{lid:.62});R(557,160+(t*163)%278,518,3,mint);for(let i=0;i<25;i++)R(557,132+13*i,518,1,'#62f0ff33')});
   alert('SUSPECT  /  01',812,463,324,mint);
  });
 }else if(t<11.08){
  frame(7.33,10.96,505,323,1.27,()=>{cabin();crew('m',380,842,1.84,'rest',{face:'shock',headTilt:-.18});pip(786,295,1.42);desk();place(k,'prop.steaming-mug',913,557,{scale:1.8})});
 }else if(t<14.5){
  dock();moon(b,640,315,100);glitter(b,t,639,305,292,246,12);
  asset('shot.cctv-overlay').run(k,{start:11.08,name:'CAM 07   /   ORBITAL VAULT',night:false});
  if(t>13.22)for(let i=0;i<3;i++)T('Z',353+38*i,380-i*44-(t-13.22)*30,19+4*i,24+4*i,cream);
 }else if(t<18){
  background(k,'set.heist-sunburst',{colors:['#215861','#133a4e'],band:false});
  A(645,333,t*.12,1,()=>moon(b,0,0,298));
  const sc=.64+.43*ease((t-14.5)*3.2);logo(b,640,297,sc);
  if(t>=16.08){tug(70+u(16.08,17.97)*1554,536-(t-16)*35,.75,1,-.11);glitter(b,t,665,362,1090,560,21)}
 }else if(t<22.1){
  cabin();pip(636,287,1.59);crew('m',193,745,1.57,'guard');crew('k',1090,758,1.58,'rest',{face:'smile'});desk();
  const seconds=120-Math.floor(t);alert('LOW TIDE  '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'),641,488,337,gold);
 }else if(t<24.42){
  cabin();crew('k',706,1044,2.42,'guard',{face:'shock',headTilt:-.13+u(22,24.4)*.2});desk();
 }else if(t<27){
  picture(k,'set.night-mail-sky',640,720,1,{mode:'dawn'});
  for(let j=0;j<4;j++){const y=334+j*100;P([0,y+33,340,y-12,832,y+20,1280,y-20,1280,720,0,720],['#73ac7b','#73934a','#cc9137','#f2c957'][j]);for(let i=0;i<60;i++)L([i*23,y+43,i*23-8,y+19],'#fff09985',4)}
  picture(k,'creature.night-mail-whale',540,282+13*Math.sin(t*2),1.18);
  R(942,402,14,238,'#3c3550');R(1127,402,14,238,'#3c3550');k.rr(883,324,319,127,10,'#0c6b62',{stroke:cream,width:6});T('WELCOME TO',1040,368,182,23,cream,null,0);T('KANSAS',1040,426,252,44,cream,null,0);
 }else if(t<31.8){
  background(k,'set.blueprint-floor-plan');R(138,66,1003,529,'#0b214235');
  const v=u(29,31.15);moon(b,342+v*608,304,92,{spin:rad*v});
  if(t>29.1){const q=ease((t-29.13)*5);glint(b,333,291,181*q,gold);T('?',330,352,66*q,112*q,ink,cream)}
  for(let i=0;i<12;i++)if(t>=27.5+i*.14)R(457+i*32,388,17,7,cream);
  P([837,370,872,392,837,412],cream);alert('THE SWAP',637,119,252,mint);
 }else if(t<35){
  background(k,'set.noir-window-light');crew('m',402,733,1.49,'guard',{headTilt:.17});crew('k',916,745,1.53,'rest',{face:'smile'});
  picture(k,'prop.night-mail-counter',640,731,1.12);place(k,'prop.briefcase',672,546,{scale:1.65,rot:-12*u(33.85,35)});
 }else if(t<38){
  background(k,'set.heist-sunburst',{colors:['#8c1944','#c1323e'],band:false});
  pastry(640,525,1.47+1.57*u(35,35.53));glitter(b,t,640,349,682,446);small(k,'EXHIBIT B');
 }else if(t<41){
  dock();moon(b,640,315,100);const y=-340+508*u(38,40.74);
  L([999,-24,982,y+11],ink,8);crew('k',976,y+12,1.01,'kneel',{rot:170,face:'shock'});pastry(858,y+215,.93);
 }else if(t<44){
  frame(41,44,694,305,1.42,()=>{dock();moon(b,640,315,100);pip(1041-139*u(41,44),217,.96);pastry(916-114*u(41,44),422,.98)});
 }else if(t<48){
  dock();const v=u(44.8,46.2);const arc=Math.sin(Math.PI*v);const x=640+355*v,y=315-182*arc;
  P([x-41,0,x+41,0,x+103,y,x-103,y],'#68f8f038');L([x-41,0,x-97,y],mint,3);L([x+41,0,x+97,y],mint,3);
  moon(b,x,y-490*u(46.3,47.8),100,{spin:v});pastry(987-347*v,426-32*arc,1.15);if(t>46.2)glitter(b,t,640,339,204,146,10);
 }else if(t<50.5){
  cabin();crew('k',754,986,2.22,'rest',{face:'smile'});moon(b,333,390,123);desk();
 }else if(t<52.2){
  frame(50.5,52,548,386,1.6,()=>{dock();pastry(640,427,1.15,true);for(let i=0;i<17;i++)E(617+117*rand(i),352+246*p(50.5,52)**2*rand(i+31),5,5,gold)});
 }else if(t<54.65){
  frame(52.2,53.61,614,267,1.52,()=>{dock(false);pastry(639,422,1.19,true);goose(514,798,1.02,'honk',{lid:1});
   asset('shot.last-fry-speed').run(k,{x:670,y:253,opacity:.49})});alert('ALARM',638,503,247);
 }else if(t<57){
  cabin('storm');crew('m',414,789,1.82,'wind',{to:'cross',progress:u(55.17,55.44)});desk();place(k,'prop.big-red-button',780,544+12*u(55.2,55.4),{scale:1.59});pip(993,257,1.35);asset('shot.last-fry-burst').run(k,{at:55.4,x:774,y:359,size:.55});
 }else if(t<61){
  space();const v=p(57,61);asset('shot.last-fry-speed').run(k,{direction:1,opacity:.38});
  goose(114+295*v,654+44*Math.cos(6*t),.85,'honk',{rot:12,head:[55,28]});lineTrain(523+530*v,259+Math.sin(5*v)*83,.86+.37*v,-.18);
 }else if(t<65){
  k.cam({zoom:1.1,rot:Math.sin(t*4)*2,shake:3},()=>{cabin('storm');crew('m',277,776,1.64,'block');pip(637,296,1.73);crew('k',916,734,1.46,'evade',{face:'shock'});desk()});
 }else if(t<68){
  background(k,'set.planet-orbit',{cx:788,cy:1093,r:777});const v=p(65,68);goose(490+v*704,758,.99,'honk',{rot:19});lineTrain(42+1517*v,182+154*v,.76+Math.sin(v*3.14)*.65,.16);asset('shot.spark-shower').run(k,{start:66.45,dur:.58,x:673,y:415,power:530});
 }else if(t<71.5){
  cabin();crew('k',894,743,1.56,'guard',{face:'shock',headTilt:.2});desk();moon(b,447,362+5*Math.sin(t*5),141,{spin:.09*Math.sin(t*9)});
 }else if(t<74){cabin();crew('m',515,974,2.23,'rest',{face:'shock'});desk()}
 else if(t<79){
  cabin();R(0,0,1280,720,'#090723b5');const v=u(74,79),a=u(76.85,78.42);
  moon(b,640,329+7*a*Math.sin(t*31),152+v*114,{fracture:a,spin:.04*Math.cos(t*8)});
  if(a>.7)glow(639,316,298*(a-.7),'#ffffd9d0');
 }else if(t<83.1){
  cabin();crew('m',377,818,1.82,'rest',{face:'shock',headTilt:.12});pip(920,314,1.46);desk();moon(b,661,442,91,{fracture:1});
 }else if(t<85.6){cabin();crew('k',743,837,1.94,'wind',{to:'jab',progress:u(83.28,83.68),face:'angry'});desk()}
 else if(t<88.45){
  space();const v=p(85.6,88.45);const a=-Math.PI*v;
  for(let i=0;i<23;i++){const q=Math.min(v,i/23);glint(b,348+441*Math.sin(q*Math.PI),361+182*Math.cos(q*Math.PI),rand(i)*12+4)}
  tug(358+450*Math.sin(v*Math.PI),366+185*Math.cos(v*Math.PI),.62+.2*Math.sin(v*Math.PI),1,a);
  moon(b,335+446*Math.sin(v*Math.PI),365+248*Math.cos(v*Math.PI),52,{spin:a,fracture:1});
 }else if(t<95){
  const v=u(88.5,91.9);background(k,'set.planet-orbit',{cx:565,cy:1154,r:792});
  goose(305,617,.87,t<90?'honk':'stand',{head:[39,183*v],lid:.43});tug(1244-v*206,223+v*63,.57,-1);
  nest(b,703,495,.89);moon(b,1023-v*332,298+v*42,104,{fracture:1});
  if(t>91)glitter(b,t,693,339,312,216,11);
 }else if(t<101.3){
  space();const v=u(98.28,99.09);nest(b,645,539,1.24);glow(646,311,290,'#ffc86f7c');
  if(v>0)chick(b,t,645,388-v*85,.97*v,{open:t>100.48?.94:.1});
  moon(b,640,328,168,{fracture:1,open:v,spin:(1-v)*.06*Math.cos(t*18)});
  if(t>98.35){glitter(b,t,640,317,931,513,52);asset('shot.last-fry-burst').run(k,{at:98.35,x:640,y:295,size:1.28,side:1})}
 }else if(t<104.2){
  background(k,'set.neon-city-night',{moon:false,dx:t*3,hor:615});glow(711,246,335,'#ffe1928f');
  goose(470,459,.48,'stand',{head:[8,72]});moon(b,725,302,105,{open:1});chick(b,t,729,282,.68,{eyes:false});glitter(b,t,723,258,605,385);
 }else if(t<108){
  cabin('aurora');crew('m',286,744,1.57,'rest',{face:'smile'});crew('k',887,816,1.81,'rest',{face:'smile'});pip(627,304,1.14);desk();
 }else if(t<113.3){
  frame(108,113,715,328,1.2,()=>{cabin();crew('m',329,738,1.49,'rest',{face:'shock'});pip(876,319,1.72);desk();
   alert('INCOMING   /   SATURN',670,486+Math.cos(t*10)*2,408,t<109.7?gold:mint)});
 }else if(t<117.2){
  space();const v=u(113.3,116.85);saturn(b,t,643,329,204-v*67);
  for(let i=0;i<14;i++){const a=i*rad/14+.08*t;const s=ease((t-113.44-i*.16)/.42);if(s)chick(b,t+i,642+493*Math.cos(a),342+256*Math.sin(a),s*(.27+.13*rand(i)),{open:.7})}
 }else{
  space();logo(b,642,303,.96);glitter(b,t,640,307,1105,526);small(k,'A   R I Z Z T V   O R I G I N A L');
  R(0,0,1280,720,`rgba(3,6,15,${u(119.52,120)})`);
 }
 // Soft optical vignette. Use the same absolute clock for scrubbing and playback.
 const vignette=c.createRadialGradient(640,326,290,640,326,814);vignette.addColorStop(0,'#0a011000');vignette.addColorStop(1,'#09041e88');R(0,0,1280,720,vignette);
 c.restore();k.captionStyle={bg:'#101024d9',accent:gold,fill:cream,y:657,size:32};
}

export default defineFilm({id:'the-moon-job',title:'THE MOON JOB',tagline:'One missing moon. One goose. One very bad decoy.',seconds:120,
 editorial:{mode:'fiction'},cast:{m:{name:'Matthew'},k:{name:'Kyle'},p:{name:'Pip'}},lines,cuts,
 draw:shot,sound:s=>soundtrack(s,asset)});
