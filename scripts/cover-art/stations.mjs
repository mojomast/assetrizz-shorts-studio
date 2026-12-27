import {createCanvas,GlobalFonts,Path2D} from '@napi-rs/canvas';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
fs.mkdirSync('stations',{recursive:true});
const titles=JSON.parse(fs.readFileSync('titles.json'));
for(const name of fs.readdirSync('fonts'))GlobalFonts.registerFromPath('fonts/'+name,name.split('-')[0]+(name.includes('SemiBold')?'2':''));
const pi=Math.PI,tau=pi*2,N=2,cream='#fff1c9',dark='#10152b',gold='#ffa428';
let canvas,c,seed=741;
const rnd=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rnd()*a.length)],r=(a,b)=>a+(b-a)*rnd();
function grad(g,C){C.forEach((v,i)=>g.addColorStop(i/(C.length-1),v));return g}
function V(y,h,...C){return grad(c.createLinearGradient(0,y,0,y+h),C)}
function H(x,w,...C){return grad(c.createLinearGradient(x,0,x+w,0),C)}
function paint(f,s,w=1,p){if(f){c.fillStyle=f;p?c.fill(p):c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;p?c.stroke(p):c.stroke()}}
function R(x,y,w,h,f,rad=0,s,l){c.beginPath();c.roundRect(x,y,w,h,rad);paint(f,s,l)}
function E(x,y,a,b,f,s,w){c.beginPath();c.ellipse(x,y,a,b,0,0,tau);paint(f,s,w)}
function D(d,f,s,w){paint(f,s,w,new Path2D(d))}
function P(xy,f,s,w){c.beginPath();for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.closePath();paint(f,s,w)}
function L(x,y,X,Y,s,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);paint(null,s,w)}
function at(x,y,a,fn,scale=1){c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);fn();c.restore()}
function clip(path,fn){c.save();c.clip(new Path2D(path));fn();c.restore()}
function glow(x,y,s,col){E(x,y,s,s,grad(c.createRadialGradient(x,y,0,x,y,s),[col,col.slice(0,7)+'00']))}
function shine(x,y,s,col=cream){at(x,y,0,()=>D('M0 -1 Q.04 -.03 .73 0 Q.04 .03 0 1 Q-.04 .03 -.73 0 Q-.04 -.03 0 -1',col),s)}
function txt(t,font,x,y,w,h,f,outline,l=0,track=0){
 c.save();c.font=`100px "${font}"`;c.letterSpacing=track+'px';c.textAlign='left';c.textBaseline='alphabetic';const m=c.measureText(t);const W=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
 c.translate(x-w/2,y);c.scale(w/W,h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));let a=m.actualBoundingBoxLeft,b=m.actualBoundingBoxAscent;
 if(outline){c.lineWidth=l;c.strokeStyle=outline;c.strokeText(t,a,b)}if(f){c.fillStyle=f;c.fillText(t,a,b)}c.restore();
}
function cap(t,x,y,w,h,f=cream){txt(t,'BarlowCondensed2',x,y,w,h,f,null,0,15)}
function start(...cols){canvas=createCanvas(600*N,900*N);c=canvas.getContext('2d');c.scale(N,N);c.lineJoin='round';c.lineCap='round';R(0,0,600,900,V(0,900,...cols))}
function finish(i){
 const out=createCanvas(600,900),q=out.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(canvas,0,0,600,900);
 const im=q.getImageData(0,0,600,900),px=im.data;
 for(let y=0;y<900;y++)for(let x=0;x<600;x++){
   const j=4*(600*y+x),v=1-.12*((x-300)**2/90000+(y-450)**2/202500)**1.7;const g=(rnd()+rnd()+rnd()-1.5)*10+ (rnd()>.998?42:0);
   for(let k=0;k<3;k++)px[j+k]=px[j+k]*v+g;
 }
 q.putImageData(im,0,0);fs.writeFileSync(`stations/${titles[i].id}.webp`,out.toBuffer('image/webp',81));
}
function rays(x,y,n,co){for(let i=0;i<n;i++)at(x,y,i*tau/n,()=>P([0,0,1300,-1400/n,1300,1400/n],co))}
function stars(n,y=0,h=900){for(let i=0;i<n;i++){let x=r(0,600),Y=r(y,y+h);if(i%16===0)shine(x,Y,r(6,22));else E(x,Y,1.3,1.3,'#fff1b885')}}
function trees(y,max,col){for(let i=-30;i<640;i+=r(5,18)){const h=r(max*.16,max);L(i,y-h,i,y,col,3);for(let j=0;j<6;j++){let Y=y-h+j*h*.123,w=h*(.04+j*.023);P([i,Y,i-w,Y+h*.29,i,Y+h*.23,i+w,Y+h*.29],col)}}}
function wire(x,y,h,w,col){let x1=x-w/2,x2=x+w/2;P([x,y,x1,y+h,x1+6,y+h,x,y+37,x2-6,y+h,x2,y+h],col);for(let j=0;j<10;j++){let X=w*j/20,Y=y+h*j/10;L(x-X,Y,x+X,Y,col,3);L(x-X,Y,x+X+w/20,Y+h/10,col,3);L(x+X,Y,x-X-w/20,Y+h/10,col,3)}L(x,y+25,x,y-32,col,5);glow(x,y-32,38,'#ff3714');E(x,y-32,5,5,'#fffdd0')}
function bands(x,y,n,a,col){for(let j=0;j<n;j++){let s=45+28*j;c.beginPath();c.arc(x,y,s,a-.68,a+.68);paint(null,col,6)}}
function village(y,col){for(let x=-20;x<600;){let w=r(19,55),h=r(12,50);R(x,y-h,w,h,col);P([x-3,y-h,x+w*.48,y-h-w*.4,x+w+3,y-h],col);for(let a=x+4;a<x+w-4;a+=10)for(let b=y-8;b>y-h+3;b-=10)if(rnd()>.6)R(a,b,5,6,pick(['#febc56','#ff7727',cream]));x+=w+r(0,5)}}
function clouds(n,y,h,color){for(let i=0;i<n;i++){const x=r(-150,650),Y=r(y,y+h),s=r(25,220);P([x,Y,x+s*.3,Y-r(3,9),x+s,Y-1,x+s*.75,Y+3],color)}}
function gull(x,y,s,col){at(x,y,r(-.25,.25),()=>D('M-1 -.2 Q-.5 -.4 0 0 Q.44 -.42 1 -.32 Q.37 -.24 0 .26 Q-.47 -.18 -1 -.2',col),s)}

// The beacon above Lantern Bay, at the last instant of daylight.
start('#091f45','#1e5981','#f77645','#f93b1f');
E(288,516,216,216,V(300,415,'#ffe893','#ff6a35'));clouds(26,305,300,'#ffbd6859');
P([331,387,-20,520,-20,345],H(-15,355,'#ffe8a316','#fffbc0ee'));P([342,388,615,356,615,454],H(340,270,'#ffffb7cc','#fdfec800'));
for(let i=0;i<6;i++)gull(r(60,235),r(399,524),r(12,31),dark);
R(0,637,600,275,V(637,240,'#357091','#0d2844','#06142a'));for(let i=0;i<500;i++){let x=r(0,600),y=r(641,910);L(x,y,x+r(5,95),y,pick(['#5bdbc845','#050e2699','#f3b46777']),r(1,5))}
const tower='M307 416L363 416L399 671L273 671Z';D(tower,'#ffe9c0');clip(tower,()=>{for(let i=0;i<3;i++)P([254,450+i*93,410,420+i*93,410,465+i*93,254,495+i*93],'#de311e');P([339,410,460,410,460,687,353,687],'#07183196');for(let i=0;i<3;i++)R(319,452+i*75,10,22,dark,4)});
R(291,365,88,50,dark);R(299,371,72,30,'#ffd240');P([279,368,335,330,393,368],dark);L(335,355,335,312,dark,5);R(277,408,116,10,dark);for(let x=277;x<=393;x+=14)L(x,391,x,411,dark,3);L(277,391,393,391,dark,3);glow(335,385,81,'#ffeb72');shine(335,385,57,'white');
P([80,735,188,680,200,655,324,622,423,635,495,615,630,574,630,917,270,916],dark);village(663,'#14213a');trees(659,60,'#102039');P([102,725,310,652,615,650,615,913,160,900],'#07192d');
cap('L A N T E R N   B A Y',300,43,295,18);txt('SIGNAL','BarlowCondensed',300,86,508,108,'#fff4d3');txt('NEWS','BarlowCondensed',300,207,503,94,'#ffae4e');
txt('at Seven','Yesteryear',328,727,433,118,'#ffcd64',dark,5);finish(131);

// A runaway kitchen appliance, cast as the villain of a wedding comedy.
start('#fd4d2f','#fb903c','#fff3a5','#29acbb');rays(313,462,30,'#fffaa436');
function bubble(x,y,s){E(x,y,s,s,V(y-s,2*s,'#e7ffff','#a7ebf6','#3099be'),'#eafff8',s*.04);E(x-s*.28,y-s*.48,s*.38,s*.17,'#ffffffce');E(x+s*.48,y+s*.32,s*.1,s*.1,cream)}
for(let i=0;i<44;i++)bubble(r(-15,645),r(310,870),r(3,35));
at(302,530,-.19,()=>{
 R(-168,-207,371,409,'#163a56',14,'#142b49',7);P([160,-201,206,-173,206,203,160,180],'#287690');R(-171,-210,342,404,V(-210,400,'#fff8df','#82bed3','#edfcff'),12,'#192f4b',6);R(-153,-193,306,52,dark,7);R(-134,-181,117,25,'#008fa3',4);txt('04:00','Righteous',-76,-177,73,16,'white');for(let x=66;x<150;x+=27)E(x,-167,9,9,x>110?'#ff5037':cream);
 R(-87,-128,174,15,'#1c5070',7);R(-152,-100,304,274,dark,14);for(let i=0;i<9;i++){E(-118+28*i,10,22,77,'#fce5b2','#386787',4)}
 P([-153,88,148,88,217,242,-218,242],'#4988a0','#143650',6);R(-215,237,428,16,'#d0fdf4',6);
});
for(let i=0;i<65;i++){let x=r(-10,610);bubble(x,r(535+Math.abs(300-x)*.56,880),r(16,74))}
at(451,520,.38,()=>{R(-57,-77,117,168,cream,0,dark,4);R(-57,24,117,67,'#e84422');P([-56,-78,-13,-128,54,-128,60,-78],'#ff8662',dark,4);R(-16,-137,72,15,cream,0,dark,4);txt('MILK','AlfaSlabOne',1,-52,102,43,dark);E(0,34,27,27,cream);D('M0 12 Q35 55 0 53 Q-29 55 0 12','#50a6bc')});
for(let i=0;i<12;i++)shine(r(10,590),r(300,870),r(8,31),'white');
at(300,115,-.069,()=>{txt('THE','AlfaSlabOne',0,-75,120,32,cream,dark,10);for(const [t,y,w] of [['DISHWASHER',-27,544],['INCIDENT',78,481]]){txt(t,'Anton',0,y+10,w,93,dark,dark,12);txt(t,'Anton',0,y,w,93,cream,dark,11)}});finish(132);

// Through a swinging service door: one unseen witness.
start('#111728','#195362','#030e19');
for(let i=0;i<2;i++){let x=i*318-12;R(x,0,306,900,H(x,306,'#041b27','#185564','#0b3442','#071826'),0,'#050e18',6);R(x+16,-10,274,930,null,8,'#61808456',3);for(let j=0;j<50;j++)L(x+r(3,286),0,x+r(3,286),900,'#8cd0b007',2)}
R(295,0,11,900,'#ffcd6f');P([295,582,305,581,528,900,13,900],'#ffd5876a');
for(const x of [151,450]){E(x,280,128,128,H(x-130,260,'#102b38','#7a9aa2','#081924'),'#031320',5);E(x,280,109,109,V(170,220,'#da411c','#ffe998'),'#091a2c',7);for(let j=0;j<12;j++)E(x+Math.cos(j*pi/6)*119,280+Math.sin(j*pi/6)*119,3,3,'#071521');
 c.save();c.beginPath();c.arc(x,280,108,0,tau);c.clip();for(let i=-2;i<3;i++)L(x-120,290+43*i,x+120,290+43*i,'#872f1c77',2);L(x,150,x,192,dark,6);D(`M${x-55} 227q55 -84 110 0Z`,dark);P([x-49,227,x+49,227,x+121,365,x-121,365],'#fff9b378');R(x-124,347,250,84,'#171727');
 if(x<300){P([117,347,117,288,131,268,167,268,179,288,179,347],dark);R(130,261,38,9,dark);L(146,267,124,246,dark,6);txt('MILK','Anton',147,301,48,18,'#ffa02b')}else{for(let i=0;i<7;i++)R(x-51,338-i*7,98,5,dark,3);L(416,290,427,250,dark,7);D('M421 275 Q495 254 479 300L398 299Z',dark)}c.restore()}
glow(300,391,106,'#fda84572');R(0,454,600,446,V(454,380,'#02101900','#04131cbe','#030a12'));
cap('FIELD NOTES',300,56,240,23,'#ffb84a');cap('BEHIND THE',300,519,356,45);txt('KITCHEN','BebasNeue',300,592,511,120,cream);txt('DOOR','BebasNeue',300,724,374,122,'#ffae44');finish(133);

function mic(x,y,a,s,hi,mid,low){at(x,y,a,()=>{
 const metal=H(-104,208,low,mid,hi,mid,low,mid,low);
 R(-17,105,34,520,metal,10,dark,6);R(-47,160,94,43,metal,14,dark,6);
 D('M-129 26V80 Q-129 166 0 166 Q129 166 129 80 V26H108V79Q108 142 0 142Q-108 142 -108 79 V26Z',metal,dark,6);
 R(-100,-169,200,288,metal,79,dark,7);R(-91,-158,182,266,null,70,hi,3);
 for(let j=0;j<11;j++)for(let k of [-1,1]){let w=74-Math.max(0,Math.abs(5-j)-3)**2*7;R(k<0?-w-10:10,-140+23*j,w,14,'#150b27',6)}
 for(let k of [-1,1]){R(119*k-20,13,40,31,metal,6,dark,6);R(146*k-7,17,14,23,hi,5)}
 E(0,36,26,26,low,dark,6);shine(0,36,22,hi);shine(-66,-140,35,'#ffffe3');
 },s)}
// Jazz club marquee in plum, brass and pink neon.
start('#100a32','#5e1648','#1a0932');rays(304,492,30,'#ed308827');
for(let i=0;i<9;i++){let x=19+i*8;R(x,x,600-2*x,900-2*x,null,68,i===4?'#ffc474':'#ee6a9f79',i===4?4:1)}
E(300,552,222,223,V(353,450,'#fb4283','#ff9738','#fb4283'),'#ffbe78',6);stars(41,85,680);
for(let i=0;i<17;i++){let x=i*32+23,h=r(22,145);R(x,714-h,32,h,'#1e1237');for(let j=0;j<h-12;j+=17)for(let k=0;k<2;k++)if(rnd()>.53)R(x+4+13*k,702-j,8,9,'#ffa748')}
mic(305,501,.21,1.02,cream,'#f7934e','#922858');R(51,703,498,121,'#200d2d',13,'#ff627e',5);cap('AT THE',300,721,124,20);txt('GILDED SPOON','DMSerifDisplay',300,755,447,46,'#ffc45b');
at(300,214,-.13,()=>{for(const [s,w,y] of [['After',286,-135],['Hours',421,-28]]){c.shadowColor='#ff117e';c.shadowBlur=27;txt(s,'Yesteryear',0,y,w,125,'#ffbede','#ff1e7e',9);c.shadowBlur=0;txt(s,'Yesteryear',0,y,w,125,'#fff8c9','#280520',1)}});finish(134);

// Booth three, sixteen years of coffee.
start('#004e5c','#49b6a9','#ffcb79');
for(let i=0;i<8;i++)L(0,20+45*i,600,20+45*i,'#adffec2e',4);
E(344,372,174,174,'#ffe6a0');clouds(22,200,230,'#fff4cb63');trees(444,108,'#23606a');trees(466,74,'#11304a');
for(let i=0;i<6;i++){let x=i*109-20;R(x,413,109,195,V(413,185,'#8e1b28','#f35130','#85162b'),36,'#ffcb8a',5);E(x+54,467,9,11,'#8a1e2d')}
R(0,571,600,331,V(571,325,'#ffe9bb','#e79b53','#e16e31'));for(let i=0;i<4;i++)L(0,800+i*14,600,800+i*14,'#8e2028',6);
E(375,726,290,49,'#aa372ba6');E(286,690,247,68,'#2b7181',dark,7);E(286,675,245,69,'#fff7d2',dark,5);E(290,673,196,51,'#cc7d48','#309295',6);
D('M405 523C610 445 563 675 399 643',null,dark,48);D('M405 523C610 445 563 675 399 643',null,cream,34);
D('M104 472 Q125 700 224 699Q265 717 362 693Q444 667 450 472Z',H(109,347,'#ffe9b1','#fffddb','#ffedbf','#69b5ad','#27748b'),dark,7);
E(277,472,173,58,cream,dark,6);E(277,476,154,42,'#301426','#b45931',6);E(274,478,146,37,null,cream,3);E(249,478,119,23,null,'#f076254d',3);for(let i=0;i<9;i++)E(r(184,372),r(465,471),r(3,9),3,'#d8803a');
for(let k of [0,1,2])at(233+k*46,454,.09*k,()=>D('M0 0 C35 -63 -65 -83 7 -160 C-21 -88 56 -72 0 0','#fff7d9a6'));
txt('3','Rye',275,548,82,115,'#c2282c');
at(300,169,-.082,()=>{for(const [t,y,w] of [['Hard',-126,331],['Water',3,474]]){txt(t,'Lobster',0,y+10,w,119,'#a62326','#70152a',11);txt(t,'Lobster',0,y,w,119,'#fff6ce','#b81824',8)}});finish(135);

// Mine headframe, a cut-paper silhouette at the edge of the pit.
start('#370f21','#e74515','#ffac48','#120c18');clouds(42,36,438,'#f96d302f');
E(268,381,202,202,V(171,403,'#ffefb1','#ffc55d'));clouds(18,324,142,'#ff7b3857');
const ink='#170e1b';
for(let i=0;i<5;i++){let y=418+i*33;P([0,y,146,y+r(-60,38),258,y+24,348,y,600,y-r(30,132),600,677,0,677],['#bd4820','#a12a21','#732127','#371121',ink][i])}
trees(610,134,ink);
for(let x of [207,328]){L(x,147,x-71,601,ink,19);L(x,147,x+41,601,ink,11)}
for(let j=0;j<6;j++){let x=214-j*12,y=180+j*71;L(x,y,x+117,y+72,ink,8);L(x-10,y+72,x+118,y,ink,8);L(x-14,y,x+151,y,ink,9)}
L(339,166,556,571,ink,21);L(220,154,471,581,ink,10);R(174,119,193,54,ink);P([158,119,199,88,333,88,377,119],ink);
for(let j=0;j<9;j++)R(187+j*19,131,13,18,j===4?cream:'#b1321d');for(let j=0;j<4;j++)L(0,247+j*19,223,133+j*8,ink,3);
R(0,589,600,327,ink);for(let j=0;j<9;j++){let x=72+j*57;E(x,535,11,11,ink);R(x-14,546,28,56,ink,10);glow(x,534,20,'#ff9820');E(x,534,4,4,'#fffbbc')}
cap('UNDER THE',300,619,326,38,'#e65434');txt('HEADFRAME','Anton',300,677,529,118,cream);cap('NINE MEN CAME OUT.',300,842,304,19);finish(136);

// Weather front over Moose Crossing.
start('#04203a','#2d8bac','#ff934a','#113651');stars(68,0,345);
E(322,467,188,188,'#ffb44e');for(let x=-1;x<2;x++)bands(318,337,6,-pi/2+x*2,'#b7f6ff74');
clouds(32,392,250,'#ffeaba5b');P([0,471,94,433,180,493,290,442,414,466,606,424,606,640,0,640],'#1b637b');trees(602,105,'#15435a');wire(318,378,278,125,'#082339');glow(318,345,55,'#ff7732');shine(318,345,33);
for(const x of [195,459])L(318,387,x,608,dark,2);village(626,'#071d35');R(0,625,600,325,V(625,236,'#09253d','#05172d'));
txt('CKMC','BarlowCondensed',300,50,494,106,cream);txt('NEWS','BarlowCondensed',300,166,499,98,'#99f7ff');
P([2,671,602,614,602,762,0,819],'#f34329');at(300,715,-.094,()=>txt('AT SIX','BarlowCondensed',0,-50,432,98,'#fff9e9'));cap('MOOSE CROSSING',300,838,256,18,'#66d7fa');finish(137);

// Two podiums colliding: a torn-paper political cartoon.
start('#ffac57','#f44728','#c32332');rays(300,440,25,'#ffd08745');
const rip='M363 -5 L239 301L325 263L241 460L315 435L215 737L261 722L170 915H610V-5Z';
clip(rip,()=>{R(0,0,600,900,V(0,900,'#114591','#00a6be'));rays(263,455,21,'#267ab677')});D(rip,null,cream,12);
mic(79,451,.69,1.05,cream,'#ff983c','#b21324');mic(518,464,-.69,1.05,cream,'#1fc0d7','#133778');
for(let i=0;i<6;i++){let a=i*pi/3;L(298+35*Math.cos(a),401+35*Math.sin(a),298+73*Math.cos(a),401+73*Math.sin(a),cream,8)}
at(300,151,-.086,()=>{R(-264,-58,528,165,dark);R(-249,-103,120,64,cream);txt('THE','Anton',-189,-94,89,41,dark);txt('CROSSING','BarlowCondensed',0,-35,485,119,cream)});
at(300,708,.05,()=>{R(-199,-105,398,218,dark);txt('LINE','BarlowCondensed',0,-80,342,161,cream)});finish(138);

// Night radio: two eyes on the line.
start('#050720','#421058','#7b2b68','#080b1d');stars(165,0,622);
E(300,351,245,245,V(91,477,'#fc3469','#ff9253','#fff2a7'));for(let y=387;y<585;y+=23)R(0,y,600,6,'#6312567a');
const owl='#10092a';D('M105 123 L203 199 Q298 134 394 199 L494 123 L468 288 Q540 452 300 535 Q60 452 132 288Z',owl);
for(let i=0;i<2;i++)at(300,305,0,()=>{c.scale(i===0?1:-1,1);D('M5 19Q-22 -30 -158 -62 Q-122 104 -25 56Z','#7d2467');E(-83,13,55,55,'#ff5548');E(-83,13,39,39,'#ffd957');E(-83,13,24,24,owl);E(-73,2,7,7,cream);D('M8 21Q-30 -2 -127 -44L-158 -92L14 -46Z',owl);for(let j=0;j<5;j++)D(`M${-34-j*21} 91l10 25 6 -18Z`,'#651b54')});P([283,358,317,358,300,406],'#ffa738');
trees(603,207,'#281140');trees(655,170,'#0b0a24');R(0,639,600,270,'#0b0a24');wire(300,487,151,74,'#09091c');bands(300,457,3,0,'#ff9547');bands(300,457,3,pi,'#ff9547');
cap('T H E',300,48,131,22,'#fe9c55');txt('MIDNIGHT','BebasNeue',300,637,510,101,cream);txt('SIGNAL','BebasNeue',300,748,502,108,'#ff5f55',null,0,8);finish(139);

// Piped icing and a glaring absence.
start('#961440','#f0475c','#ff9474');rays(300,397,29,'#ffc9991c');stars(77,60,666);
function rose(x,y,s){at(x,y,r(-pi,pi),()=>{for(let k=0;k<6;k++)at(0,0,k*pi/3,()=>E(0,13,12,13,'#ff3447','#ab1835',2));E(0,0,16,16,'#ff8890');D('M12 7Q15 -19 -6 -12Q-23 1 -5 10Q5 13 6 3Q7 -6 -4 -1',null,'#b21933',4)},s)}
E(300,806,268,39,'#8a1737');E(300,785,278,45,cream,'#f2ba52',7);
for(let i=0;i<3;i++){
 const y=681-i*116,w=234-i*57;E(300,y+99,w,31,'#ffcac0');R(300-w,y,2*w,98,H(300-w,2*w,'#ee938a','#ffe3b6','#fff2cb','#f49482','#db4957'));
 for(let j=-w;j<=w;j+=6)R(300+j,y,2,99,'#fffad33a');E(300,y,w,29,'#fffadc','#ffd39d',6);
 for(let j=-w+7;j<w;j+=16){let h=Math.sqrt(1-(j/w)**2);E(300+j,y+h*29+5,11,13+rnd()*12,cream);E(300+j,y+99+27*h,9,8,'#fffbca','#ffc693',1)}
 for(let k=-1;k<=1;k+=2)for(let j=0;j<3;j++)rose(300+k*(w-22)+r(-13,13),y+7+j*17,r(.55,.95));
}
E(300,446,68,13,'#9b2b40');c.setLineDash([11,9]);E(300,446,63,10,null,cream,3);c.setLineDash([]);txt('?','AbrilFatface',301,293,98,137,cream,'#ac1348',3);
txt('The','Lobster',300,35,114,41,cream);txt('Missing','AbrilFatface',300,87,428,92,cream);txt('Topper','AbrilFatface',300,185,399,96,cream);cap('YOU CHOOSE THE ENDING',300,848,347,17,cream);finish(140);

// House edge. Vintage screenprint on billiard felt.
start('#071822','#005746','#122220');
for(let i=0;i<600;i+=33)for(let y=0;y<900;y+=48)P([i,y-17,i-11,y,i,y+17,i+11,y],'#f8ce650d');
function chip(x,y,a,s){at(x,y,a,()=>{E(0,0,72,72,'#bd1128','#ff753f',4);for(let k=0;k<10;k++)at(0,0,k*tau/10,()=>R(-8,-71,16,24,cream));E(0,0,46,46,'#be1029',cream,3);txt('$25','AlfaSlabOne',0,-15,70,31,cream)},s)}
for(let i=0;i<12;i++)chip(i%2?r(485,620):r(-10,120),r(346,715),r(-1,1),r(.33,.85));
for(let i=0;i<3;i++)R(33+8*i,34+8*i,534-16*i,832-16*i,null,25,i===1?'#ffc25b':'#f8a83388',i===1?4:1);
for(let x=79;x<536;x+=26){E(x,57,4,4,cream);E(x,843,4,4,cream)}
for(let i=-1;i<=1;i++)at(300,648,i*.41,()=>{
 const col=i===0?dark:'#d71e34';R(-106,-325,214,303,'#051725',13);R(-110,-334,216,302,cream,11,'#da9e54',3);R(-100,-324,196,282,null,9,col,2);txt('A','DMSerifDisplay',-74,-311,34,37,col);
 at(0,-179,i?pi:0,()=>{D('M0 -85 C-24 -49 -72 -25 -72 13C-72 70 -15 65 0 33 C15 65 72 70 72 13C72 -25 24 -49 0 -85',col);if(!i)P([0,1,-27,82,27,82],col)})
 });
chip(130,542,-.42,1);chip(456,544,.25,1.07);chip(502,433,.84,.61);stars(21,50,750);
for(const [t,y,w,h] of [['CASINO',95,491,108],['NIGHT',216,386,78]]){txt(t,'Rye',300,y+7,w,h,'#c13428',dark,12);txt(t,'Rye',300,y,w,h,'#ffcd63',dark,5)}
R(59,629,482,134,'#bd1936',14,'#ffce62',6);cap('AT THE',300,643,137,24);txt('LEGION','AlfaSlabOne',300,678,394,67,cream);cap('CASH OUT OR LET IT RIDE?',300,791,364,20,'#ffdb72');finish(141);
