import { RigInstance } from './rig.mjs';
import { buildVisemeTrack,visemeAt,idleBlinkAt } from '../../lib/visemes.mjs';
import { sampleMotion,generateMotion,normalizeRig } from '../../lib/motions.mjs';

const prepared=new WeakMap(),visemes=new WeakMap();
const browserRigs=new Map();
let catalog;
function loadBrowserRig(spec){
  const key=JSON.stringify(spec);
  const previous=browserRigs.get(key);
  if(previous) return previous;
  if(browserRigs.size>=12)browserRigs.delete(browserRigs.keys().next().value);
  const promise=(async()=>{
    const url=rel=>'/assets/rizz/'+rel;
    const io={
      createCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;},
      async loadJson(rel){const res=await fetch(url(rel),{signal:AbortSignal.timeout(15000)});return res.ok?res.json():null;},
      async loadImage(rel){
        const img=new Image();img.src=url(rel);
        try{await img.decode();return img;}catch{return null;}
      }
    };
    if(spec.accessories||spec.clothing) catalog??=fetch('/api/tv/catalog').then(r=>{
      if(!r.ok) throw new Error('Catalog unavailable');return r.json();
    }).catch(e=>{catalog=null;throw e});
    return load(spec,io,await catalog);
  })().catch(error=>{browserRigs.delete(key);throw error});
  browserRigs.set(key,promise);return promise;
}
async function load(spec,io,catalog){
  const actor=new RigInstance(spec,catalog,io);
  await actor.load();
  const head=actor.headFrame();
  if(!actor.resources?.slotImgs?.body||!actor.resources.slotImgs.head||!(head?.height>0))throw new Error('Missing body, head or skeleton');
  for(const [field,imgs] of [['clothing','clImgs'],['accessories','accImgs']]){
    for(const slot of Object.keys(spec[field]||{})) if(!actor.resources[imgs]?.[slot])throw new Error(`Missing ${field}: ${slot}`);
  }
  return {actor,head};
}

// The episode JSON never holds image objects. Exports inject a private loader;
// browsers share decoded casts across previews of the same character.
export function prepareCast(episode,io){
  if(!episode.rigs?.some(Boolean))return Promise.resolve({errors:[]});
  const key=JSON.stringify(episode.rigs),existing=prepared.get(episode);
  if(existing?.key===key&&existing.io===io&&(!existing.retry||Date.now()<existing.retry))return existing.promise;
  const record={key,io,seats:[],errors:[]};
  prepared.set(episode,record);
  record.promise=Promise.all(episode.rigs.map(async(spec,i)=>{
    if(!spec)return;
    try{
      const clean=normalizeRig(spec);
      record.seats[i]=io?await load(clean,io,io.catalog):await loadBrowserRig(clean);
    }catch(error){record.errors.push(`${spec.base}: ${error.message}`);record.retry=Date.now()+30000;}
  })).then(()=>{record.done=true;return {errors:record.errors};});
  return record.promise;
}

const pending=new WeakMap();
export function ensureCast(ctx,episode,redraw){
  if(typeof document==='undefined')return;
  const canvas=ctx.canvas;
  if(!episode.rigs?.some(Boolean)){pending.delete(canvas);return;}
  const current=prepared.get(episode);
  if(current?.key===JSON.stringify(episode.rigs)&&current.done&&(!current.retry||Date.now()<current.retry)){
    pending.delete(canvas);return;
  }
  const promise=prepareCast(episode);
  const token=pending.get(canvas);
  if(token?.promise===promise){token.redraw=redraw;return;}
  const next={promise,redraw};pending.set(canvas,next);
  promise.then(({errors})=>{
    if(pending.get(canvas)!==next)return;
    pending.delete(canvas);
    if(errors.length)canvas.dispatchEvent(new CustomEvent('rigerror',{detail:errors}));
    if(!errors.length||prepared.get(episode)?.seats.some(Boolean))next.redraw();
  });
}

const gestures={present:'point',point:'point',wave:'wave',nod:'nod',skeptical:'shrug',surprised:'shrug',laugh:'nod',think:'bow',concerned:'bow',cheer:'celebrate'};
const gesturesByLine=new WeakMap();
function automatic(line,action,seat,seconds){
  const gesture=gestures[action];if(!gesture)return;
  const intensity=(line.acting?.intensity??1)*(action==='present'?.6:1);
  const key=[gesture,intensity,seat,line.duration].join(':');
  let cache=gesturesByLine.get(line);
  if(!cache)gesturesByLine.set(line,cache=new Map());
  if(!cache.has(key))cache.set(key,generateMotion({id:'acting',name:action,gesture,intensity,side:seat?'left':'right',duration:Math.min(3,line.duration)}));
  return sampleMotion(cache.get(key),seconds);
}
export function drawRigSeat(ctx,episode,seat,line,progress,t){
  const spec=episode?.rigs?.[seat];
  if(!spec||!line)return false;
  const ready=prepared.get(episode)?.seats[seat];
  if(!ready)return false;
  const {actor,head}=ready;
  const talking=seat===line.speaker,seconds=progress*line.duration;
  const selected=line.clips?.[seat]||'auto';
  const custom=episode.motions?.find(m=>m.id===selected);
  const action=talking?line.acting?.action:line.acting?.reaction;
  const clip=custom?'apose':selected!=='auto'?selected:action==='deadpan'?'apose':talking?'speaking':'idle';
  const poseDelta=custom?sampleMotion(custom,seconds):selected==='auto'?automatic(line,action,seat,seconds):undefined;
  let viseme;
  if(talking){
    let cached=visemes.get(line);
    if(!cached||cached.text!==line.text||cached.duration!==line.duration){
      cached={text:line.text,duration:line.duration,track:buildVisemeTrack(line.text,line.duration,episode.id+':'+seat)};
      visemes.set(line,cached);
    }
    viseme=visemeAt(cached.track,seconds);
  }else if(idleBlinkAt(t,spec.base+seat)==='blink')viseme='blink';
  const standing=spec.fullBody;
  const scale=(standing?385/(head.height/2-head.y):Math.min(1,218/head.height))*(spec.scale??1),flip=!!spec.flip;
  actor.draw(ctx,{x:(seat?860:420)-(flip?-1:1)*head.x*scale,y:standing?525:295-head.y*scale,scale,flip,
    time:selected==='auto'?t+seat*.37:seconds,clip,poseDelta,viseme,talking});
  return true;
}
