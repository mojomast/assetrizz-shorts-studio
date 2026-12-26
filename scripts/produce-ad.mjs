// Check, preview or render one RizzTV commercial (lib/commercials/ads/<id>.mjs).
//   node scripts/produce-ad.mjs --ad <id> --check
//   node scripts/produce-ad.mjs --ad <id> --sheet            (evenly spaced frames; --count 24 --tile 420)
//   node scripts/produce-ad.mjs --ad <id> --at 1,2.4 --tile 640
//   node scripts/produce-ad.mjs --ad <id> --render           (1920x1080, 30 fps)
//   node scripts/produce-ad.mjs --cast 0997_athletic_retro_computing,2097_stocky_robot_crt_head
import {writeFileSync,mkdirSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {spawn} from 'node:child_process';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeKit,mixAd,chip,defineAd,rig,W,H} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {encodeWav} from '../lib/sound-library.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);
const {values:v}=parseArgs({options:{ad:{type:'string'},cast:{type:'string'},check:{type:'boolean'},sheet:{type:'boolean'},count:{type:'string'},at:{type:'string'},tile:{type:'string'},name:{type:'string'},render:{type:'boolean'},out:{type:'string',default:'data/commercials'}}});
const dir=resolve(v.out);mkdirSync(dir,{recursive:true});
let ad;
if(v.cast){
  const ids=v.cast.split(',').map(s=>s.trim().replace(/^rigchar_/,''));
  ad=defineAd({id:'cast',title:'Cast',tagline:'-',seconds:15,cast:Object.fromEntries(ids.map((id,i)=>['a'+i,{rig:rig(id)}])),draw(k){k.bg('#cfd8dc');ids.forEach((id,i)=>{const c=Math.min(8,ids.length),r=Math.ceil(ids.length/c),w=W/c,h=H/r,s=Math.min((h-34)/400,w/230);k.actor('a'+i,(i%c+.5)*w,(Math.floor(i/c)+1)*h-26,s);k.text(id,(i%c+.5)*w,(Math.floor(i/c)+1)*h-8,{size:12,max:w-6,fill:'#111'})})}});
}else{
  if(!/^[a-z0-9-]+$/.test(v.ad??''))throw Error('Use --ad <id>');
  ad=(await import(`../lib/commercials/ads/${v.ad}.mjs`)).default;if(ad.id!==v.ad)throw Error(`The file is ${v.ad} but the ad calls itself ${ad.id}`);
}
const episode=castEpisode(ad);await prepareRenderCast(episode);
const base=join(dir,ad.id);
function painter(scale,log){
  const canvas=createCanvas(Math.round(W*scale),Math.round(H*scale)),ctx=Object.assign(canvas.getContext('2d'),{imageSmoothingEnabled:true,imageSmoothingQuality:'high'}),k=makeKit(ctx,ad,episode,{log});
  return {canvas,ctx,paint(t){ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();k.at(t);ad.draw(k);ctx.restore();if(!v.cast)chip(k);return canvas}};
}
function sheet(times,tile,name){
  const w=tile,h=Math.round(w*9/16),cols=Math.max(1,Math.min(times.length,Math.floor(2000/w))),out=createCanvas(cols*w,Math.ceil(times.length/cols)*(h+18)),x=out.getContext('2d'),p=painter(Math.max(1,w/W));
  times.forEach((t,i)=>{const X=i%cols*w,Y=Math.floor(i/cols)*(h+18);x.drawImage(p.paint(t),X,Y,w,h);x.fillStyle='#fff';x.font='13px sans-serif';x.fillText(`${t.toFixed(2)}s`,X+4,Y+h+14)});
  const path=join(dir,`${ad.id}-${name}.png`);writeFileSync(path,out.toBuffer('image/png'));console.log('Wrote',path);
}
if(v.cast)sheet([.5],1280,v.name??'preview');
if(v.sheet){const n=+(v.count??(ad.seconds===15?25:40));sheet(Array.from({length:n},(_,i)=>(i+.5)*ad.seconds/n),+(v.tile??400),v.name??'sheet')}
if(v.at)sheet(v.at.split(',').map(t=>Math.min(ad.seconds-.02,+t)),+(v.tile??640),v.name??'frames');
if(v.check){
  const problems=[],seen=new Map();let now=0;const step=.1;
  const p=painter(1,e=>{
    if(e.alpha<.55||e.y<0||e.y>H+20||e.x2<0||e.x1>W)return;
    let s=seen.get(e.text);if(!s)seen.set(e.text,s={time:0,last:-1,first:now,size:0,edge:0,small:e.small});
    if(s.last!==now){s.time+=step;s.last=now}s.size=Math.max(s.size,e.size);if(e.x1<24||e.x2>W-24||e.y>H-8)s.edge+=step;
  });
  for(now=0;now<ad.seconds;now+=step)p.paint(now);
  for(const [text,s] of seen){
    if(s.small||/^[\d\s.,:%$×x+-]*$/.test(text))continue;
    const need=Math.min(.35+text.length/22,6);
    if(s.time+.05<need)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) is readable for ${s.time.toFixed(1)}s but needs about ${need.toFixed(1)}s`);
    if(s.size<19)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) is only ${s.size.toFixed(0)}px: make it bigger, or mark it small:true if it is scenery`);
    if(s.edge>=s.time*.8&&s.edge>.3)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) sits outside the safe area`);
  }
  const m=mixAd(ad);console.log(`${ad.id}: ${ad.seconds}s, ${seen.size} pieces of text; sound per second (dB): ${m.levels.join(' ')}`);
  m.levels.forEach((d,i)=>{if(d<-48&&i<m.levels.length-1)problems.push(`Silence at ${i}s (fine if it is the joke)`)});
  console.log(problems.length?`PROBLEMS (${problems.length})\n- ${problems.join('\n- ')}`:'No problems found');
}
if(v.render){
  const fps=30,scale=1.5,frames=ad.seconds*fps,wav=base+'.wav',m=mixAd(ad);writeFileSync(wav,encodeWav(m.left,m.right));
  const p=painter(scale),ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W*scale}x${H*scale}`,'-r',fps,'-i','-','-i',wav,'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',ad.seconds,'-movflags','+faststart',base+'.mp4'].map(String),{stdio:['pipe','inherit','inherit']});
  const done=new Promise((ok,no)=>{ff.on('close',c=>c?no(Error('ffmpeg failed '+c)):ok());ff.stdin.on('error',no)});
  for(let i=0;i<frames;i++){p.paint(i/fps);const b=p.canvas.data();if(!ff.stdin.write(Buffer.from(b)))await new Promise(r=>ff.stdin.once('drain',r))}
  ff.stdin.end();await done;unlinkSync(wav);console.log('Rendered',base+'.mp4');
}
