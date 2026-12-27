import {createCanvas} from '@napi-rs/canvas';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {brush,fighter,head,ink,cream,red,blue,rand} from '../lib/originals/films/last-fry-art.mjs';
import {sky,speed,aura,fry,burst} from '../lib/originals/films/last-fry-world.mjs';
import {logo} from '../lib/originals/films/last-fry.mjs';
const out=process.argv[2]||'data/last-fry';mkdirSync(out,{recursive:true});
for(const wide of [false,true]){
 const w=wide?1600:600,h=900,cv=createCanvas(2*w,2*h),c=cv.getContext('2d');c.scale(2,2);c.lineJoin='round';c.lineCap='round';const b=brush(c);
 sky(b,40,1);speed(b,6,w*.55,446,.64);
 if(wide){
  for(const k of [0,1]){const x=k?1370:720;const y=k?532:462;aura(b,x,y,1.7,1.53,k,.85);fighter(b,k,2,x,y,1.65,k?-1:1,k?'kick':'cross',{power:1,face:'angry',talk:.7})}
  burst(b,1054,317,.031,1,1.04);fry(b,1091,649,-.23,1.28);
 }else{
  for(let k=0;k<2;k++){
   const x=k?430:170;b.layer(x,220,k?.15:-.15,k?-2.47:2.47,()=>{b.poly([-94,127,-77,43,-33,28,40,44,80,130],k?'#d4401a':'#183b7b',ink,5);b.poly([-97,27,-21,34,12,57,42,39,24,74,-50,57,-86,76],k?red:blue,ink,4);head(b,k,1,'angry',.54,1)},2.47);
  }
  b.poly([0,446,600,307,600,850,0,900],b.grad(340,530,'#170f2c','#8d2346','#ed4d22'),ink,9);speed(b,14,312,548,.57);
  fighter(b,0,2,112,579,.94,1,'cross',{power:.8});fighter(b,1,2,488,572,.94,-1,'kick',{power:.8});burst(b,302,468,.022,0,.58);
  fry(b,302,342,-.24,1.13);logo(b,300,753,.58);b.type('R I Z Z T V    O R I G I N A L',300,868,297,16,cream,ink,0);
 }
 const final=createCanvas(w,h),ctx=final.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(cv,0,0,w,h);
 writeFileSync(join(out,(wide?'backdrop':'cover')+'.webp'),final.toBuffer('image/webp',87));
}
