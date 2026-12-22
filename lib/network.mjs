// One versioned, JSON-only production contract for browsers, agents and workers.
import { validateEpisodeAudio } from './audio.mjs';
import { editorial, broadcastable } from './editorial.mjs';
import { normalizeActing } from './acting.mjs';
import { normalizeCamera } from './camera.mjs';
import { normalizeCues } from './graphics.mjs';
import { normalizeProgramming,scheduledIds } from './schedule.mjs';
import { sets } from './sets.mjs';
import { normalizeMarkers } from './tv-timeline.mjs';
import { normalizePerformers,stockClips } from './motions.mjs';
import {normalizeStage,syncStage,toStage,stageFields,resourcePins} from './stage.mjs';
const kinds = ['news','talk','comedy','game','documentary'];
const shots = ['auto','wide','left','right'];
function check(ok, message) { if (!ok) throw new Error(message); }
function text(s, max=120) {
  check(typeof s === 'string' && s.trim() && s.length <= max, `Expected 1–${max} characters`);
  return s.trim();
}
function id(s) {
  check(typeof s === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(s), 'Invalid identifier');
  return s;
}
export function episode(input) {
  check(Array.isArray(input.lines) && input.lines.length && input.lines.length <= 500, 'Expected 1–500 lines');
  if(input.stage!==undefined){
    input=syncStage({...input,stage:normalizeStage(input.stage),lines:input.lines.map(l=>({...l}))});
  }else if(Array.isArray(input.cast)&&input.cast.length!==2){
    if(input.rigs!==undefined)check(input.rigs?.length===input.cast.length,'Rig count must match cast');
    input=toStage(input);
    input.stage=normalizeStage(input.stage);
  }
  const {id:key,title,kind,cast,lines,editorial:policy,cues,set,markers,rigs,motions,stage,resources}=input;
  check(kinds.includes(kind), 'Unknown set');
  check(Array.isArray(cast),'Expected cast array');
  if(rigs!==undefined)check(rigs?.length===cast.length,'Rig count must match cast');
  validateEpisodeAudio(lines);
  const meta=normalizePerformers({rigs,motions});
  if(stage)meta.stage=stage;
  if(resources!==undefined)meta.resources=resourcePins(resources);
  const clipIds=new Set([...stockClips,...(meta.motions||[]).map(m=>m.id)]);
  if(policy!==undefined) meta.editorial=editorial(policy);
  if(cues!==undefined) meta.cues=normalizeCues(cues);
  if(markers!==undefined) meta.markers=normalizeMarkers(markers);
  if(set!==undefined){check(sets.some(s=>s.id===set),'Unknown backdrop');meta.set=set;}
  return {id:id(key),title:text(title),kind,...meta,cast:cast.map(n=>text(n,48)),lines:lines.map(({speaker,text:copy,duration,shot='auto',audio,acting,camera,clips},i)=>{
    check(Number.isInteger(speaker)&&speaker>=-1&&speaker<cast.length && shots.includes(shot) && Number.isFinite(duration) && duration>=1 && duration<=30, `Check speaker, shot and duration on line ${i+1}`);
    const line={speaker,text:lines[i].silent&&!copy?'':text(copy,240),duration,shot,...(audio ? {audio} : {}),...stageFields(lines[i],stage)};
    if(acting!==undefined) line.acting=normalizeActing(acting);
    if(clips!==undefined){
      check(Array.isArray(clips)&&clips.length===cast.length&&Array.from(clips).every(c=>clipIds.has(c)),`Unknown animation on line ${i+1}`);
      line.clips=[...clips];
    }
    if(camera!==undefined) line.camera=normalizeCamera(camera);
    return line;
  })};
}
function station({id:key,name,number,logo,accent,enabled,start,playlist,programming,takeUntil}) {
  check(typeof accent==='string' && /^#[\da-f]{6}$/i.test(accent), 'Use a six-digit hex accent');
  check(typeof enabled==='boolean' && Number.isSafeInteger(start) && start>=0 && start<8640000000000000, 'Invalid station clock');
  check(Array.isArray(playlist) && playlist.length<=500, 'Invalid playlist');
  const result={id:id(key),name:text(name,64),number:text(number,12),logo:text(logo,16),accent,enabled,start,playlist:playlist.map(id)};
  if(programming!==undefined) result.programming=normalizeProgramming(programming);
  if(takeUntil!==undefined){check(Number.isSafeInteger(takeUntil)&&takeUntil>=0,'Invalid override end');result.takeUntil=takeUntil;}
  return result;
}
const brands = [
  ['Harbor One','H1','#36dbc4','talk'],['Signal News','SN','#ff5548','news'],
  ['Field Notes','FN','#eabe72','documentary'],['Punchline','HA','#ff86b9','comedy'],
  ['Playhouse','GO','#b7eb52','game'],['Day School','DS','#74bfff','documentary'],
  ['Orbit','OR','#bc99ff','comedy'],['Quickfire','QF','#ffc042','game'],
  ['After Hours','AH','#ff9155','talk'],['Test Pattern','TP','#e9e6f1','news']
];
export function seed(recipes,now=Date.now()) {
  const episodes=recipes.map(episode);
  const stations=brands.map(([name,logo,accent,kind],i)=>{
    const list=episodes.filter(e=>e.kind===kind).map(e=>e.id);
    if (i>=5) list.reverse();
    return station({id:`ch${i+1}`,name,number:String(i+1).padStart(2,'0'),logo,accent,enabled:true,start:now,playlist:list});
  });
  return {version:1,revision:0,stations,episodes};
}
export const commands = [
  {type:'episode.save',scope:'edit',title:'Save screenplay',fields:{episode:{id:'slug',title:'string',kind:kinds,cast:'name[]',stage:{version:1,actors:'{id,name,rig?}[]',scenes:'{id,name,location,placements,props}[]'},lines:[{speaker:'cast index or -1',actorId:'actor id or null',sceneId:'scene id',performances:'actor id → clip',focus:'target ids',text:'string',duration:'1–30 seconds',shot:shots}]}}},
  {type:'station.save',scope:'schedule',title:'Save station and clock',fields:{station:{id:'slug',name:'string',number:'string',logo:'string',accent:'#rrggbb',enabled:'boolean',start:'epoch ms',playlist:['episode id']}}},
  {type:'station.take',scope:'schedule',title:'Play now',fields:{stationId:'slug',episodeId:'slug'}}
];
export function transact(network,{revision,operations},scopes,now=Date.now()) {
  if (network.revision!==revision) throw Object.assign(new Error('Network changed. Reload before applying your edits.'),{status:409});
  check(Array.isArray(operations) && operations.length && operations.length<=100,'Expected 1–100 operations');
  const next=structuredClone(network);
  for (const op of operations) {
    const cmd=commands.find(c=>c.type===op.type);
    check(cmd,'Unknown operation');
    if (!scopes.includes(cmd.scope)) throw Object.assign(new Error(`Requires ${cmd.scope}`),{status:403});
    if(op.type==='station.take') {
      const channel=next.stations.find(s=>s.id===op.stationId);
      check(channel?.enabled,'Station unavailable');
      const playlist=[id(op.episodeId),...channel.playlist.filter(key=>key!==op.episodeId)];
      check(playlist.length<=500,'Station loop full');
      channel.playlist=playlist;
      channel.start=now;
      continue;
    }
    const isEpisode=op.type==='episode.save';
    const item=isEpisode?episode(op.episode):station(op.station);
    const list=isEpisode?next.episodes:next.stations;
    const i=list.findIndex(x=>x.id===item.id);
    if(i<0) list.push(item); else list[i]=item;
  }
  const ids=new Map(next.episodes.map(e=>[e.id,e]));
  for(const station of next.stations) for(const key of [...station.playlist,...scheduledIds(station)]){
    check(ids.has(key),'Playlist references missing episode');
    check(!station.enabled||broadcastable(ids.get(key)),'Remove this program from enabled playlists before saving an unreviewed factual draft');
  }
  for(const channel of next.stations) if(channel.programming && operations.some(op=>op.type==='station.take'&&op.stationId===channel.id)){
    const first=ids.get(channel.playlist[0]);
    if(first) channel.takeUntil=channel.start+Math.round(first.lines.reduce((s,l)=>s+l.duration,0)*1000);
  }
  check(new Set(next.stations.map(s=>s.number)).size===next.stations.length,'Channel number already used');
  check(next.stations.length<=100 && next.episodes.length<=1000,'Local inventory limit reached');
  next.revision++;
  return next;
}
