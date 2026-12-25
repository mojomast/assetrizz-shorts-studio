// Check, preview or render one RizzTV Original (lib/originals/films/<id>.mjs).
//   node scripts/produce-film.mjs --film <id> --check
//   node scripts/produce-film.mjs --film <id> --sheet [--from 0 --to 40 --count 30 --tile 400]
//   node scripts/produce-film.mjs --film <id> --at 1,2.4 --tile 640
//   node scripts/produce-film.mjs --film <id> --render        (1920x1080, 24 fps)
import {writeFileSync,mkdirSync,unlinkSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {spawn} from 'node:child_process';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd,chip as _chip,W,H} from '../lib/commercials/kit.mjs';
import {makeCine,makeKit,defineFilm,rig} from '../lib/originals/cine.mjs';
import {encodeWav} from '../lib/sound-library.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
const {values:v}=parseArgs({options:{film:{type:'string'},check:{type:'boolean'},sheet:{type:'boolean'},count:{type:'string'},from:{type:'string'},to:{type:'string'},at:{type:'string'},tile:{type:'string'},name:{type:'string'},render:{type:'boolean'},out:{type:'string',default:'data/originals'}}});
const dir=resolve(v.out);mkdirSync(dir,{recursive:true});
if(!/^[a-z0-9-]+$/.test(v.film??''))throw Error('Use --film <id>');
const film=(await import(`../lib/originals/films/${v.film}.mjs`)).default;if(film.id!==v.film)throw Error(`The file is ${v.film} but the film calls itself ${film.id}`);
const episode=castEpisode(film);await prepareRenderCast(episode);
const ads={};
for(const id of film.ads){
  const ad=(await import(`../lib/commercials/ads/${id}.mjs`)).default,ep=castEpisode(ad);await prepareRenderCast(ep);
  ads[id]={ad,kit:makeKit(createCanvas(2,2).getContext('2d'),ad,ep)};
}
const base=join(dir,film.id);
function painter(scale,log){
  const canvas=createCanvas(Math.round(W*scale),Math.round(H*scale)),ctx=Object.assign(canvas.getContext('2d'),{imageSmoothingEnabled:true,imageSmoothingQuality:'high'}),k=makeCine(ctx,film,episode,{log,ads});
  return {canvas,ctx,paint(t){ctx.setTransform(scale,0,0,scale,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();
    k.text('RizzTV ORIGINAL',24,30,{size:15,weight:800,align:'left',fill:'#ffffff',alpha:.6,stroke:'#000',width:3,quiet:true});return canvas}};
}
async function sheet(times,tile,name){
  const w=tile,h=Math.round(w*9/16),cols=Math.max(1,Math.min(times.length,Math.floor(2000/w))),out=createCanvas(cols*w,Math.ceil(times.length/cols)*(h+18)),x=out.getContext('2d'),p=painter(Math.max(1,w/W));
  for(const [i,t] of times.entries()){await new Promise(setImmediate);const X=i%cols*w,Y=Math.floor(i/cols)*(h+18);x.drawImage(p.paint(t),X,Y,w,h);x.fillStyle='#fff';x.font='13px sans-serif';x.fillText(`${t.toFixed(2)}s`,X+4,Y+h+14)}
  const path=join(dir,`${film.id}-${name}.png`);writeFileSync(path,out.toBuffer('image/png'));console.log('Wrote',path);
}
if(v.sheet){const a=+(v.from??0),b=+(v.to??film.seconds),n=+(v.count??30);await sheet(Array.from({length:n},(_,i)=>a+(i+.5)*(b-a)/n),+(v.tile??400),v.name??'sheet')}
if(v.at)await sheet(v.at.split(',').map(t=>Math.min(film.seconds-.05,+t)),+(v.tile??640),v.name??'frames');
if(v.check){
  const problems=[],seen=new Map();let now=0;const step=.2;
  const t0=Date.now(),p=painter(1,e=>{
    if(e.alpha<.55||e.y<0||e.y>H+20||e.x2<0||e.x1>W)return;
    let s=seen.get(e.text);if(!s)seen.set(e.text,s={time:0,last:-1,first:now,size:0,edge:0,small:e.small});
    if(s.last!==now){s.time+=step;s.last=now}s.size=Math.max(s.size,e.size);if(e.x1<24||e.x2>W-24||e.y>H-8)s.edge+=step;
  });
  for(now=0;now<film.seconds;now+=step){p.paint(now);await new Promise(setImmediate)}   // lets scratch canvases be freed
  for(const l of film.lines){const need=.6+l.text.length/20;if(l.to-l.from<need-.05)problems.push(`Line "${l.text}" lasts ${(l.to-l.from).toFixed(1)}s but needs ${need.toFixed(1)}s`)}
  film.lines.forEach((l,i)=>{const n=film.lines[i+1];if(n&&n.from<l.to-.001)problems.push(`Lines overlap or are out of order at ${n.from}s`)});
  for(const [text,s] of seen){
    if(s.small||/^[\d\s.,:%$×x+-]*$/.test(text))continue;
    const need=Math.min(.35+text.length/22,6);
    if(s.time+.05<need)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) is readable for ${s.time.toFixed(1)}s but needs about ${need.toFixed(1)}s`);
    if(s.size<19)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) is only ${s.size.toFixed(0)}px: make it bigger, or mark it small:true if it is scenery`);
    if(s.edge>=s.time*.8&&s.edge>.3)problems.push(`"${text}" (from ${s.first.toFixed(1)}s) sits outside the safe area`);
  }
  const m=mixAd(film);console.log(`${film.id}: ${film.seconds}s, ${seen.size} pieces of text; sound per second (dB): ${m.levels.join(' ')}`);
  m.levels.forEach((d,i)=>{if(d<-48&&i<m.levels.length-1)problems.push(`Silence at ${i}s (fine if it is the joke)`)});
  console.log(`average frame ${((Date.now()-t0)/(film.seconds/step)).toFixed(0)} ms`);
  console.log(problems.length?`PROBLEMS (${problems.length})\n- ${problems.join('\n- ')}`:'No problems found');
}
if(v.render){
  const fps=24,scale=1.5,frames=film.seconds*fps,wav=base+'.wav',m=mixAd(film);writeFileSync(wav,encodeWav(m.left,m.right));
  const p=painter(scale),ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W*scale}x${H*scale}`,'-r',fps,'-i','-','-i',wav,'-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-t',film.seconds,'-movflags','+faststart',base+'.mp4'].map(String),{stdio:['pipe','inherit','inherit']});
  const done=new Promise((ok,no)=>{ff.on('close',c=>c?no(Error('ffmpeg failed '+c)):ok());ff.stdin.on('error',no)});
  for(let i=0;i<frames;i++){await new Promise(setImmediate);p.paint(i/fps);const b=p.canvas.data();if(!ff.stdin.write(Buffer.from(b)))await new Promise(r=>ff.stdin.once('drain',r))}
  ff.stdin.end();await done;unlinkSync(wav);console.log('Rendered',base+'.mp4');
}
