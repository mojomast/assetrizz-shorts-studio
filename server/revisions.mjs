import { isDeepStrictEqual as equal } from 'node:util';
import { randomUUID } from 'node:crypto';

const kinds=['episode','station'];
export const tracks=['dialogue','camera','acting','sound','graphics','cast','timing','set','all'];
function requireValue(ok,message,status=400){if(!ok) throw Object.assign(new Error(message),{status});}
function object(network,kind,id){
  requireValue(kinds.includes(kind),'Invalid object type');
  const item=network[kind+'s'].find(e=>e.id===id);
  requireValue(item,'Unknown object');
  return item;
}
function trackValue(item,key){
  switch(key){
    case 'cast':return [item.cast,item.rigs,item.stage?.actors];
    case 'dialogue':return item.lines.map(l=>[l.text,l.speaker,l.actorId,l.silent]);
    case 'camera':return item.lines.map(l=>[l.shot,l.camera,l.focus,l.zoom]);
    case 'acting':return [item.motions,item.lines.map(l=>[l.acting,l.clips,l.performances]),item.stage?.scenes.map(s=>s.placements)];
    case 'sound':return [item.lines.map(l=>l.audio),item.soundCues,item.sound];
    case 'graphics':return item.cues;
    case 'timing':return item.lines.map(l=>l.duration);
    case 'set':return [item.kind,item.set,item.stage?.scenes,item.lines.map(l=>l.sceneId)];
    default:return item;
  }
}
export function enforceLocks(state,next){
  for(const lock of state.locks||[]){
    const old=object(state.network,lock.kind,lock.id), updated=next[lock.kind+'s'].find(e=>e.id===lock.id);
    requireValue(updated&&equal(trackValue(old,lock.track),trackValue(updated,lock.track)),`${old.title||old.name}: ${lock.track} locked`,409);
  }
}
// Snapshots are of one object. Branches and restores are regular, validated saves.
export function revise(state,body,scopes,actor){
  const {kind,id,action,track,revision}=body;
  requireValue(revision===state.network.revision,'Refresh before changing revisions',409);
  const value=object(state.network,kind,id);
  requireValue(scopes.includes(kind==='episode'?'edit':'schedule'),'Insufficient permission',403);
  const next={...state,network:{...state.network,revision:revision+1}};
  if(action==='lock'||action==='unlock'){
    requireValue(actor==='operator'||scopes.includes('protect'),'Requires protect permission',403);
    requireValue(tracks.includes(track)&&(kind==='episode'||track==='all'),'Invalid protection');
    next.locks=(state.locks||[]).filter(l=>l.kind!==kind||l.id!==id||l.track!==track);
    if(action==='lock') next.locks.push({kind,id,track,actor});
  }else if(action==='snapshot'){
    const name=body.name?.trim();
    requireValue(name&&name.length<=80,'Name the snapshot (maximum 80 characters)');
    next.snapshots=[{key:randomUUID(),kind,id,name,actor,at:Date.now(),value},...state.snapshots||[]];
    requireValue(next.snapshots.length<=100 && Buffer.byteLength(JSON.stringify(next.snapshots))<=64*1024*1024,'Snapshot library full. Remove an old snapshot.');
  }else{
    requireValue(action==='remove' && actor==='operator','Only operators may remove snapshots',403);
    next.snapshots=(state.snapshots||[]).filter(s=>s.key!==body.key||s.kind!==kind||s.id!==id);
  }
  const op={type:`${kind}.${action}`,id};
  next.history=[{revision:revision+1,at:Date.now(),actor,operations:[op]},...state.history].slice(0,200);
  return next;
}
export function revisionIndex(state){
  return {revision:state.network.revision,locks:state.locks||[],tracks,snapshots:(state.snapshots||[]).map(({value,...meta})=>meta)};
}
