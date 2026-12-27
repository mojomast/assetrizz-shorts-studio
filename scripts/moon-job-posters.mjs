import {createCanvas,Path2D} from '@napi-rs/canvas';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {asset,place} from '../lib/assets/index.mjs';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/the-moon-job.mjs';
import {brush,rand} from '../lib/originals/films/last-fry-art.mjs';
import {moon,logo,glitter} from '../lib/originals/films/the-moon-job-art.mjs';
globalThis.Path2D??=Path2D;
const out=process.argv[2]||'data/the-moon-job';mkdirSync(out,{recursive:true});
for(const wide of [false,true]){
 const w=wide?1600:600,h=900,cv=createCanvas(w*2,h*2),c=cv.getContext('2d');c.scale(2,2);c.lineJoin='round';
 const b=brush(c),k=makeCine(c,film,castEpisode(film));k.at(4.13);
 place(k,'set.nebula-space',w/2,950,{scale:1.44,tint:'#162849'});
 b.rect(0,0,w,900,b.grad(0,900,'#17092588','#00000000','#5c155699'));
 const cx=wide?1080:307;
 moon(b,cx-41,wide?359:296,wide?297:243);
 place(k,'creature.goose-hero',cx+58,wide?693:616,{flip:true,scale:wide?.98:.82,lid:.71});
 glitter(b,k.t,w/2,411,w,808,57);
 b.layer(cx+18,wide?534:455,-.23,wide?1.36:.9,()=>{k.art(asset('prop.night-mail-trail').make(),-243,23);k.art(asset('prop.night-mail-train').make(),0,0)});
 if(wide){
  place(k,'creature.last-fry-matthew',723,1064,{scale:1.86,pose:'guard',face:'shock'});place(k,'creature.last-fry-kyle',1340,1055,{scale:1.85,pose:'guard',flip:true,face:'smile'});
  k.art(asset('creature.night-mail-pip').make(),1042,724,{scale:1.5});
 }else{
  place(k,'creature.last-fry-matthew-head',125,708,{scale:1.68,face:'angry'});place(k,'creature.last-fry-kyle-head',480,695,{scale:1.52,flip:true,face:'smile'});
  k.art(asset('creature.night-mail-pip').make(),310,572,{scale:1.04});
  logo(b,307,739,.61);b.type('A  R I Z Z T V  O R I G I N A L',300,865,294,16,'#ffdb80',null,0);
 }
 const final=createCanvas(w,h),ctx=final.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(cv,0,0,w,h);
 const pic=ctx.getImageData(0,0,w,h);for(let i=0;i<pic.data.length;i+=4){const n=(rand(i)-.5)*10;for(let j=0;j<3;j++)pic.data[i+j]+=n}ctx.putImageData(pic,0,0);
 writeFileSync(join(out,(wide?'backdrop':'cover')+'.webp'),final.toBuffer('image/webp',83));
}
