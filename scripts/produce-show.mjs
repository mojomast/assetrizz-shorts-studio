// Check, preview or render one episode of a Matthew and Kyle series.
//   node scripts/produce-show.mjs --show dead-weight --episode 1 --check
//   node scripts/produce-show.mjs --show dead-weight --episode 1 --sheet 0-40        (line numbers)
//   node scripts/produce-show.mjs --show dead-weight --episode 1 --at 12.5,80 --tile 640
//   node scripts/produce-show.mjs --show dead-weight --episode 1 --render
import {writeFileSync,mkdirSync,openSync,closeSync,unlinkSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {parseArgs} from 'node:util';
import {episode as validate} from '../lib/network.mjs';

const {values:v}=parseArgs({options:{show:{type:'string'},episode:{type:'string',default:'1'},check:{type:'boolean'},sheet:{type:'string'},at:{type:'string'},tile:{type:'string',default:'400'},cols:{type:'string'},phase:{type:'string',default:'.55'},name:{type:'string'},render:{type:'boolean'},out:{type:'string',default:'data/shows'}}});
if(!/^[a-z-]+$/.test(v.show??'')||!/^\d$/.test(v.episode))throw Error('Use --show <slug> --episode <1-9>');
const mod=await import(`../lib/shows/${v.show}/ep${v.episode}.mjs`);
const show=validate(mod.default()),dir=resolve(v.out,v.show),base=join(dir,show.id);
mkdirSync(dir,{recursive:true});
writeFileSync(base+'.json',JSON.stringify(show,null,1));
const station={id:'km-tv',number:'20',name:'Below Deck Television',logo:'BDT',accent:'#f3d27a',enabled:true,start:0,playlist:[show.id]};
const starts=[];let total=0;for(const l of show.lines){starts.push(total);total+=l.duration}
console.log(`${show.id}: ${show.lines.length} lines, ${total.toFixed(2)} seconds, ${show.soundCues?.length??0} sound cues`);

// Only a few heavy jobs at a time on a shared machine.
async function slot(limit,work){
  const root=resolve(v.out,'.slots');mkdirSync(root,{recursive:true});
  for(;;){
    for(let i=0;i<limit;i++){
      const path=join(root,`slot-${i}`);
      try{closeSync(openSync(path,'wx'))}catch{try{if(Date.now()-statSync(path).mtimeMs>15*60e3)unlinkSync(path)}catch{}continue}
      let held=true;const free=()=>{if(!held)return;held=false;try{unlinkSync(path)}catch{}};
      process.once('exit',free);for(const s of ['SIGINT','SIGTERM'])process.once(s,()=>process.exit(1));
      try{return await work()}finally{free()}
    }
    await new Promise(r=>setTimeout(r,700+Math.random()*600));
  }
}

if(v.check)await slot(3,async()=>{
  const problems=[],note=[],say=(list,text)=>list.push(text);
  if(Math.abs(total-300)>.05)say(problems,`Runs ${total.toFixed(2)}s, expected 300`);
  if((show.soundCues?.length??0)>100)say(problems,'More than 100 sound cues');
  const {stageAt,stageCamera}=await import('../public/core/tv-stage.mjs');
  const {constrainCameraToHeads}=await import('../lib/camera-safety.mjs');
  const {prepareRenderCast}=await import('../server/rig-assets.mjs');
  await prepareRenderCast(show);
  const scenes=new Map(show.stage.scenes.map(s=>[s.id,s])),known=new Set(['auto','audience','camera','speaker','listener','partner','none']);
  for(const [i,l] of show.lines.entries()){
    const scene=scenes.get(l.sceneId),label=`line ${i} (${l.sceneId}, ${starts[i].toFixed(1)}s)`,here=new Set(scene.placements.map(p=>p.actorId));
    if(l.text&&!l.silent){const cps=l.text.length/l.duration;if(cps>19)say(problems,`${label}: too fast to read, ${cps.toFixed(0)} characters/s: "${l.text}"`);if(l.text.length>118)say(note,`${label}: caption may page (${l.text.length} characters)`)}
    if(l.silent&&l.duration>9)say(note,`${label}: ${l.duration}s without a caption`);
    for(const [a,d] of Object.entries(l.direction??{})){
      if(d.gaze&&!known.has(d.gaze)&&!here.has(d.gaze)&&!scene.props.some(p=>p.id===d.gaze))say(problems,`${label}: ${a} looks at "${d.gaze}", which is not in the scene`);
      const h=d.handTarget;if(h?.prop&&!scene.props.some(p=>p.id===h.prop))say(problems,`${label}: ${a} reaches for missing prop "${h.prop}"`);
      if(h?.actor&&!here.has(h.actor))say(problems,`${label}: ${a} reaches for missing actor "${h.actor}"`);
    }
    let edge=0,cropped=null;
    for(let p=0;p<1;p+=.1){
      const {items}=stageAt(show,l,starts[i]+p*l.duration),actors=items.filter(x=>x.actor),active=actors.filter(x=>x.active);
      const c=constrainCameraToHeads(stageCamera(items,l,p),active.length?active:actors);
      edge=Math.max(edge,-(c.x-640/c.zoom),c.x+640/c.zoom-1280,-(c.y-360/c.zoom),c.y+360/c.zoom-720);
      const s=active[0];if(s&&!l.silent){const face=(s.geometry?.faceY??-303)*s.scale,sx=640+(s.x-c.x)*c.zoom,sy=360+(s.y+face-c.y)*c.zoom;
        if(Math.abs(s.rotation)<20){if(sx<60||sx>1220)cropped=`speaker is off the ${sx<60?'left':'right'} edge`;else if(sy>520)cropped='speaker\'s face is behind the caption';else if(sy<60)cropped='speaker\'s face is above the frame'}}
    }
    if(edge>1)say(problems,`${label}: the camera shows ${edge.toFixed(0)}px beyond the set`);
    if(cropped)say(problems,`${label}: ${cropped}`);
  }
  for(const s of show.stage.scenes)for(const p of s.props){
    if(p.ownerId)continue;
    for(const k of [p,...(p.path??[])])if(k.x<24||k.x>1256||k.y<140||k.y>704){say(note,`${s.id}/${p.id}: position ${k.x},${k.y} will be clamped to x 24-1256, y 140-704`);break}
  }
  for(const c of show.soundCues??[])if(c.start+.05>total)say(problems,`Sound ${c.recipe} starts after the end`);
  const {mixEpisode}=await import('../lib/sound-mix.mjs');
  const mix=mixEpisode(show,show.sound),pcm=new Int16Array(mix.wav.buffer.slice(mix.wav.byteOffset+44)),rate=mix.sampleRate*mix.channels,levels=[];
  for(let t=0;t<total;t+=5){let e=0,n=0;for(let i=Math.floor(t*rate);i<Math.min(pcm.length,(t+5)*rate);i+=3){e+=(pcm[i]/32768)**2;n++}levels.push(Math.round(10*Math.log10(e/Math.max(1,n)+1e-10)))}
  console.log(`Loudness ${mix.lufs.toFixed(1)} LUFS; 5-second levels (dB): ${levels.join(' ')}`);
  levels.forEach((d,i)=>{if(d<-42&&i<levels.length-1)say(problems,`Sound drops out around ${i*5}s (${d} dB)`)});
  const body=levels.slice(0,-1),mean=body.reduce((a,b)=>a+b,0)/body.length;if(mean<-29)say(problems,`Overall sound is quiet (average ${mean.toFixed(0)} dB): turn beds up or the loudest effects down`);
  console.log(problems.length?`\nPROBLEMS (${problems.length})\n- ${problems.join('\n- ')}`:'\nNo problems found');
  if(note.length)console.log(`\nNotes\n- ${note.join('\n- ')}`);
});

if(v.sheet||v.at)await slot(3,async()=>{
  const {frame}=await import('../server/render.mjs');const {createCanvas,loadImage}=await import('@napi-rs/canvas');
  let shots;
  if(v.at)shots=v.at.split(',').map(t=>[Math.min(total-.05,+t),`${t}s`]);
  else{const [a,b]=v.sheet.split('-').map(Number);shots=show.lines.map((l,i)=>[starts[i]+l.duration*+v.phase,`${i} ${l.sceneId} ${starts[i].toFixed(1)}s`]).slice(a,(b??a)+1)}
  const w=+v.tile,h=Math.round(w*9/16),cols=+(v.cols??Math.min(shots.length,Math.floor(2000/w))),sheet=createCanvas(cols*w,Math.ceil(shots.length/cols)*(h+18)),x=sheet.getContext('2d');
  for(const [i,[t,label]] of shots.entries()){const im=await loadImage(await frame(show,station,t)),X=i%cols*w,Y=Math.floor(i/cols)*(h+18);x.drawImage(im,X,Y,w,h);x.fillStyle='#fff';x.font='13px sans-serif';x.fillText(label,X+4,Y+h+14)}
  const path=join(dir,`${show.id}-${v.name??(v.at?'frames':'sheet-'+v.sheet)}.png`);writeFileSync(path,sheet.toBuffer('image/png'));console.log('Wrote',path);
});

if(v.render)await slot(2,async()=>{
  const {renderMp4,subtitles}=await import('../server/render.mjs');
  writeFileSync(base+'.srt',subtitles(show));
  await renderMp4(show,station,base+'.mp4',undefined,{preset:'720p',fps:24});console.log('Rendered',base+'.mp4');
});
