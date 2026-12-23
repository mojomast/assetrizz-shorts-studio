// One versioned, JSON-only production contract for browsers, agents and workers.
import { validateEpisodeAudio } from './audio.mjs';
import { editorial, broadcastable } from './editorial.mjs';
import { normalizeActing } from './acting.mjs';
import { normalizeCamera } from './camera.mjs';
import { normalizeCues } from './graphics.mjs';
import { normalizeProgramming,scheduledIds } from './schedule.mjs';
import { sets } from './sets.mjs';
import { normalizeMarkers, normalizeSoundCues, normalizeTransitions } from './tv-timeline.mjs';
import { normalizeSoundSettings, validateEpisodeSoundCues, isTimelineSoundCue, normalizeMixerCues, libraryCuesToTimeline } from './sound-episode.mjs';
import { normalizePerformers,stockClips } from './motions.mjs';
import {normalizeStage,syncStage,toStage,stageFields,resourcePins} from './stage.mjs';
import {normalizeDecisions,decisionExample} from './branching.mjs';
import {normalizeArtDirection,artDirectionIds} from './art-direction.mjs';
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
  const {id:key,title,kind,cast,lines,editorial:policy,cues,set,markers,rigs,motions,stage,resources,artDirection,soundCues,transitions,studio,sound}=input;
  check(kinds.includes(kind), 'Unknown set');
  check(Array.isArray(cast),'Expected cast array');
  if(rigs!==undefined)check(rigs?.length===cast.length,'Rig count must match cast');
  validateEpisodeAudio(lines);
  const meta=normalizePerformers({rigs,motions});
  if(stage)meta.stage=stage;
  if(resources!==undefined)meta.resources=resourcePins(resources);
  const clipIds=new Set([...stockClips,...(meta.motions||[]).map(m=>m.id)]);
  if(policy!==undefined) meta.editorial=editorial(policy);
  if(artDirection!==undefined) meta.artDirection=normalizeArtDirection(artDirection);
  if(cues!==undefined) meta.cues=normalizeCues(cues);
  if(markers!==undefined) meta.markers=normalizeMarkers(markers);
  if(sound!==undefined) meta.sound=normalizeSoundSettings(sound,'episode.sound');
  if(transitions!==undefined) meta.transitions=normalizeTransitions(transitions,stage?.scenes);
  if(studio!==undefined){check(studio&&typeof studio==='object'&&!Array.isArray(studio)&&studio.version===1,'Expected studio extension version 1');meta.studio=structuredClone(studio);}
  if(set!==undefined){check(sets.some(s=>s.id===set),'Unknown backdrop');meta.set=set;}
  const keyId=id(key);
  const cleanLines=lines.map(({speaker,text:copy,duration,shot='auto',audio,acting,camera,clips,parallel},i)=>{
    check(Number.isInteger(speaker)&&speaker>=-1&&speaker<cast.length && shots.includes(shot) && Number.isFinite(duration) && duration>=1 && duration<=30, `Check speaker, shot and duration on line ${i+1}`);
    const line={speaker,text:lines[i].silent&&!copy?'':text(copy,240),duration,shot,...(audio ? {audio} : {}),...stageFields(lines[i],stage)};
    if(typeof lines[i].action==='string'&&lines[i].action.trim()) line.action=lines[i].action.trim().slice(0,200);
    if(parallel!==undefined){
      check(stage,'parallel dialogue requires a stage episode');
      check(parallel&&typeof parallel==='object'&&!Array.isArray(parallel)&&Number.isInteger(parallel.after)&&parallel.after>=0&&parallel.after<i&&Number.isFinite(parallel.at)&&parallel.at>=0&&parallel.at<=15000,`Check parallel overlap on line ${i+1}`);
      check(!lines[parallel.after]?.parallel,`Parallel line ${i+1} must overlap a non-parallel anchor line`);
      line.parallel={after:parallel.after,at:parallel.at};
    }
    if(acting!==undefined) line.acting=normalizeActing(acting);
    if(clips!==undefined){
      check(Array.isArray(clips)&&clips.length===cast.length&&Array.from(clips).every(c=>clipIds.has(c)),`Unknown animation on line ${i+1}`);
      line.clips=[...clips];
    }
    if(camera!==undefined) line.camera=normalizeCamera(camera);
    return line;
  });
  // Decisions stay editable episode data; branch episode existence is checked by transact().
  const decisions=normalizeDecisions(input.decisions,cleanLines,keyId);
  // soundCues: timeline lanes {id,kind,label,start,duration,gain,recipe?,...} are
  // validated directly; library cue sheets {recipe,at|line,...} are validated by
  // the procedural sound schema and canonicalized to timeline lanes so timeline
  // editing and rendering share one representation.
  let normalizedSoundCues;
  if(soundCues!==undefined){
    if(!Array.isArray(soundCues)) throw new Error('Expected soundCues array');
    const libraryShaped=soundCues.length>0&&soundCues.some(cue=>cue&&typeof cue==='object'&&!Array.isArray(cue)&&!isTimelineSoundCue(cue));
    if(libraryShaped){
      const libraryCues=normalizeMixerCues(soundCues,{lineCount:lines.length});
      normalizedSoundCues=normalizeSoundCues(libraryCuesToTimeline(libraryCues,{lines:cleanLines},{prefix:'cue'}));
      if(normalizedSoundCues.length>100) throw new Error('Expected up to 100 sound cues');
    }else{
      normalizedSoundCues=normalizeSoundCues(soundCues);
      validateEpisodeSoundCues(normalizedSoundCues,{lineCount:lines.length});
    }
  }
  return {id:keyId,title:text(title),kind,...meta,cast:cast.map(n=>text(n,48)),...(decisions?{decisions}:{}),...(normalizedSoundCues!==undefined?{soundCues:normalizedSoundCues}:{}),lines:cleanLines};
}
function station({id:key,name,number,logo,accent,enabled,start,playlist,programming,takeUntil,artDirection,sound}) {
  check(typeof accent==='string' && /^#[\da-f]{6}$/i.test(accent), 'Use a six-digit hex accent');
  check(typeof enabled==='boolean' && Number.isSafeInteger(start) && start>=0 && start<8640000000000000, 'Invalid station clock');
  check(Array.isArray(playlist) && playlist.length<=500, 'Invalid playlist');
  const result={id:id(key),name:text(name,64),number:text(number,12),logo:text(logo,16),accent,enabled,start,playlist:playlist.map(id)};
  if(artDirection!==undefined) result.artDirection=normalizeArtDirection(artDirection);
  if(programming!==undefined) result.programming=normalizeProgramming(programming);
  if(sound!==undefined) result.sound=normalizeSoundSettings(sound,'station.sound');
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
  return {version:1,revision:0,stations,episodes,branches:[]};
}
export const commands = [
  {type:'episode.save',scope:'edit',title:'Save screenplay',fields:{episode:{
    id:'slug',title:'string',kind:kinds,cast:'name[]',resources:'[{id,version}] optional published pins',
    artDirection:`optional look: default or ${artDirectionIds.join(', ')}`,
    stage:{version:1,actors:'{id,name,rig?,characterId?,hidden?}[]',scenes:'{id,name,location,lighting?,placements,props}[]'},
    lines:[{speaker:'cast index or -1',actorId:'actor ID or null (takes precedence over speaker)',sceneId:'scene id',
      performances:'sparse map {actorId:clipId}; merged only where provided, absent actors stay auto/idle',
      silent:'boolean; hides captions while keeping timed action',focus:'actor/prop target ids',zoom:'0.5–5',
      text:'string',duration:'1–30 seconds',shot:shots,
      parallel:'{after:earlier non-parallel line index, at:seconds from that anchor line start} optional overlapping dialogue/action; does not advance program time'}],
    soundCues:'[{recipe,at|line,offset?,duration?,loop?,region?,bus?,gain?,pan?,fadeIn?,fadeOut?,priority?,params?,seed?,label?}] procedural sound library cue sheet (0–200); OR timeline lanes [{id,kind:music|sfx|ambience|voice,label,start,duration,gain?,audio?,recipe?,params?,seed?,loop?,bus?,pan?,fadeIn?,fadeOut?,priority?,region?}] (0–100). Timeline cues without recipe map to a default recipe per kind; gain on timeline cues is linear 0–2, library cue gain is dB -48–12. Voice synthesis stays disabled.',
    sound:'{enabled?,recipe?,derive?,intensity?,duration?,targetLufs?,ceilingDb?,duck?,duckOn?,busGains?,normalize?} optional soundtrack settings; recipe is a named cue pack used only when the episode has no soundCues. Mixer defaults: targetLufs -16, ceilingDb -1, duck true.',
    transitions:'[{sceneId,type,duration}] optional scene-start transitions (cut,fade,fade_from_black,fade_from_white,iris,wipe,wipe_left,crossfade,whip,whip_pan); stage scene ids only',
    studio:'opaque version-1 Studio bridge carry-over; ignored by TV render/playout',
    decisions:'[{id,title?,detail?,at:{line:0-based index,offset?:seconds inside that line},openSeconds:1–86400,options:[{id,label,episodeId}] (2–4 unique branch episodes),default?:optionId}] optional; [] clears'
  }},notes:['actorId wins over speaker when both are present; speaker is then derived from the actor list.',
    'silent lines may have empty text for pure stage business.','New resource pins must resolve to published library versions.',
    'Decision option episodeIds must name saved episodes other than this one; branch episodes of enabled programs must pass editorial review.']},
  {type:'station.save',scope:'schedule',title:'Save station and clock',fields:{station:{id:'slug',name:'string',number:'string',logo:'string',accent:'#rrggbb',enabled:'boolean',start:'epoch ms',playlist:['episode id'],artDirection:'optional default station look',sound:'optional station soundtrack settings {enabled?,recipe?,derive?,intensity?,duration?,targetLufs?,ceilingDb?,duck?,duckOn?,busGains?,normalize?}'}}},
  {type:'station.take',scope:'schedule',title:'Play now',fields:{stationId:'slug',episodeId:'slug'}},
  {type:'episode.remove',scope:'edit',title:'Remove an unreferenced episode (used by Director undo)',fields:{episodeId:'slug'}}
];
export const branching = {
  schema: { path:'episode.decisions', decisions:'1–8 per episode', options:'2–4 per decision with unique ids and branch episodeIds',
    at:'{line: 0-based line index, offset?: seconds inside that line}', openSeconds:'integer 1–86400; closes at the earlier of this window or the end of the parent play',
    default:'optional option id' },
  example: decisionExample,
  lifecycle: 'Decisions arm automatically while the parent episode airs in the station schedule. The poll opens at at.line + offset and closes at expiry (or earlier with close).',
  winner: 'Most votes wins; ties follow ballot (option) order. Zero votes uses default when present, otherwise the parent schedule continues. If the chosen branch episode is missing, unplayable or not broadcastable, default is used when available; otherwise the parent schedule continues.',
  playout: 'The effective branch episode airs once for its full duration from the close time, then the parent station schedule resumes at the same wall-clock position. Decisions inside branch episodes do not activate while the branch airs.',
  canon: 'Only the effective branch episode\'s proposed universe events publish, keyed by the poll ID.',
  endpoints: { state:'GET /api/audience/state?stationId=', status:'GET /api/audience/status?stationId=', arm:'POST /api/audience/arm', close:'POST /api/audience/close', cancel:'POST /api/audience/cancel', vote:'POST /api/audience/vote' }
};
export const sparseStageExample = {
  id:'sparse-stage-example',title:'Sparse staged example',kind:'talk',cast:['Ari','Bea','Cal'],
  stage:{version:1,actors:[{id:'ari',name:'Ari'},{id:'bea',name:'Bea'},{id:'cal',name:'Cal'}],
    scenes:[{id:'scene-1',name:'Kitchen',location:'kitchen',lighting:'day',placements:[
      {actorId:'ari',x:360,y:560},{actorId:'bea',x:640,y:560},{actorId:'cal',x:920,y:560}],
      props:[{id:'pot',kind:'pot',x:640,y:620,label:'SOUP'}]}]},
  lines:[{duration:3,actorId:'ari',speaker:0,text:'Soup is ready.',sceneId:'scene-1',shot:'auto',focus:['ari'],zoom:1.5,
    performances:{ari:'seated-talk'}},
  {duration:2,actorId:null,speaker:-1,text:'',silent:true,sceneId:'scene-1',shot:'wide',performances:{bea:'nod'}}]
};
export function transact(network,{revision,operations},scopes,now=Date.now(),resolvePlayout=n=>n) {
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
    if(op.type==='episode.remove') {
      const key=id(op.episodeId);
      const index=next.episodes.findIndex(e=>e.id===key);
      check(index>=0,'Unknown episode');
      next.episodes.splice(index,1);
      continue;
    }
    const isEpisode=op.type==='episode.save';
    const item=isEpisode?episode(op.episode):station(op.station);
    const list=isEpisode?next.episodes:next.stations;
    const i=list.findIndex(x=>x.id===item.id);
    if(i<0) list.push(item); else list[i]=item;
  }
  const live=resolvePlayout(next);
  if(live!==next) validateDecisions(next);
  const ids=validatePlayout(live);
  for(const channel of next.stations) if(channel.programming && operations.some(op=>op.type==='station.take'&&op.stationId===channel.id)){
    const first=ids.get(channel.playlist[0]);
    if(first) channel.takeUntil=channel.start+Math.round(first.lines.reduce((s,l)=>s+l.duration,0)*1000);
  }
  check(new Set(next.stations.map(s=>s.number)).size===next.stations.length,'Channel number already used');
  check(next.stations.length<=100 && next.episodes.length<=1000,'Local inventory limit reached');
  next.revision++;
  return next;
}

function validateDecisions(next) {
  const ids=new Map(next.episodes.map(e=>[e.id,e]));
  for(const episode of next.episodes) for(const decision of episode.decisions??[]) for(const option of decision.options){
    check(ids.has(option.episodeId),`Decision ${decision.id} on ${episode.id} references missing episode`);
  }
  return ids;
}

export function validatePlayout(next) {
  const ids=validateDecisions(next);
  for(const branch of next.branches??[]) check(ids.has(branch.episodeId)&&(!branch.parentEpisodeId||ids.has(branch.parentEpisodeId)),'Episode is part of a scheduled branch');
  for(const station of next.stations) for(const key of [...station.playlist,...scheduledIds(station)]){
    check(ids.has(key),'Playlist references missing episode');
    check(!station.enabled||broadcastable(ids.get(key)),'Remove this program from enabled playlists before saving an unreviewed factual draft');
    if(station.enabled) for(const decision of ids.get(key).decisions??[]) for(const option of decision.options){
      check(broadcastable(ids.get(option.episodeId)),`Decision ${decision.id} on ${key}: branch ${option.episodeId} requires editorial review before airing`);
    }
  }
  return ids;
}
