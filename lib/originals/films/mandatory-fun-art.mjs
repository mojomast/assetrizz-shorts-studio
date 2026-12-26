// Reusable art for MANDATORY FUN: an office dug in like a war movie.
import {place} from '../../assets/index.mjs';

// A folded paper aeroplane, nose pointing right, centred on x,y.
export function paperPlane(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{k.poly([[46,0],[-40,-22],[-22,0]],'#fbf8ee',{stroke:'#1b2229',width:2.5});k.poly([[46,0],[-22,0],[-40,18]],'#d8d2bf',{stroke:'#1b2229',width:2.5});k.line([[-22,0],[46,0]],'#8d877a',2)})}
// A wall of sandbags made from stuffed interoffice envelopes; bottom left at x,y.
export function sandbags(k,x,y,{cols=5,rows=3,s=1}={}){k.layer({x,y,scale:s},()=>{for(let r=0;r<rows;r++)for(let c=0;c<cols-(r%2);c++){const px=c*104+(r%2)*52,py=-r*42;k.rr(px,py-46,108,48,22,'#a8925f',{stroke:'#2b2417',width:3});k.line([[px+14,py-24],[px+94,py-22]],'#6e5d38',2,{dash:[7,6]});if((c+r*3)%4===0){k.rr(px+34,py-38,40,18,3,'#efe6c8');k.text('MEMO',px+54,py-25,{size:11,fill:'#7a2a1c',quiet:true})}}})}
// A dented filing cabinet used as a barricade; bottom centre at x,y.
export function cabinet(k,x,y,{s=1,rot=0,label='Q3'}={}){k.layer({x,y,scale:s,rot},()=>{k.rr(-60,-220,120,220,6,'#6d7863',{stroke:'#1b2229',width:4});for(let i=0;i<3;i++){k.rr(-50,-208+i*70,100,60,4,'#7f8a73',{stroke:'#1b2229',width:2.5});k.rr(-20,-196+i*70,40,14,2,'#e9e1c4');k.rect(-16,-172+i*70,32,7,'#2b3027')}k.text(label,0,-185,{size:12,fill:'#1b2229',quiet:true})})}
// Slice of party cake on a plate, bottom centre at x,y.
export function cakeSlice(k,x,y,s=1){k.layer({x,y,scale:s},()=>{k.ellipse(0,0,70,13,'#e8eef0',{stroke:'#1b2229',width:3});k.poly([[-52,-6],[52,-6],[52,-58],[-52,-38]],'#f2c879',{stroke:'#1b2229',width:3});k.poly([[-52,-38],[52,-58],[36,-74],[-52,-38]],'#f48fb1',{stroke:'#1b2229',width:3});k.rect(-50,-28,100,8,'#c23b33');k.circle(26,-76,9,'#c23b33',{stroke:'#1b2229',width:2})})}
// Stencilled military lettering with a drop shadow and gaps cut through it.
export function stencil(k,str,x,y,size,{fill='#e9dfbd',rot=0,scale=1,alpha=1,max=1100}={}){k.layer({x,y,rot,scale,alpha},()=>{const w=k.text(str,0,0,{size,font:'Anton',weight:400,fill,tracking:8,max,shadow:[5,6,0,'#000c']});for(let i=0;i<w/54;i++)k.rect(-w/2+30+i*54,-size*.82,4,size*.9,'#1c1f16d0')})}
// Tear-off day calendar; centre at x,y, tear 0..1 flings the top page away.
export function calendar(k,x,y,day,next,tear=0,s=1){k.layer({x,y,scale:s},()=>{const page=(d)=>{k.rr(-110,-130,220,260,10,'#f4efe0',{stroke:'#1b2229',width:4});k.rect(-110,-130,220,62,'#a3241d');k.text('DECEMBER',0,-88,{size:28,fill:'#ffffff',quiet:true});k.text(d,0,70,{size:100,font:'Anton',weight:400,fill:'#1b2229',quiet:true})};page(next);if(tear<1)k.layer({x:tear*260,y:tear*tear*420,rot:tear*70,alpha:1-tear*.6},()=>page(day))})}
// Office battlefield backdrop: smoke sky through blown-out office windows. Spans -800..3600.
export function battleWall(k){k.rect(-900,-300,4700,900,k.lin(0,-100,0,600,'#4a4a36','#8a805a'));for(let i=-2;i<12;i++){const x=i*330;k.rect(x,80,240,300,k.lin(0,80,0,380,'#d9853a','#6b4a30'),{stroke:'#2c2b20',width:14});k.line([[x+120,80],[x+120,380]],'#2c2b20',8);for(let b=0;b<6;b++)k.line([[x+4,104+b*30+(i*b)%7],[x+236,100+b*34]],'#3a382a',6)}for(let i=0;i<26;i++){const x=(i*431)%4200-700+Math.sin(k.t*.4+i)*40,y=120+(i*97)%260-((k.t*14+i*30)%90);k.circle(x,y,60+i%4*22,'#2a281e',{alpha:.2})}}
// Muddy carpet-tile floor with scattered paper, from x0 to x1 below y.
export function carpet(k,y=560,x0=-900,x1=3800){k.rect(x0,y,x1-x0,500,k.lin(0,y,0,y+220,'#5c5a45','#2e2d22'));for(let x=x0;x<x1;x+=170)k.line([[x,y],[x-110,y+340]],'#00000035',3);for(let i=0;i<60;i++)k.layer({x:x0+(i*389)%(x1-x0),y:y+30+(i*53)%170,rot:(i*47)%90-45,sy:.45},()=>k.rect(-18,-24,36,48,'#ddd6bd',{alpha:.75}))}
// Office clutter for the middle distance, built from library props; bottom at y.
export function dugout(k,x,y){place(k,'prop.wheeled-office-chair',x-150,y,{scale:1.1,rot:-74});cabinet(k,x,y,{rot:-6});place(k,'prop.jungle-plant',x+120,y,{scale:1.2});sandbags(k,x-90,y+10,{cols:3,rows:2,s:.9})}
