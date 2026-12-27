import sets from './sets.mjs';
import props from './props.mjs';
import characters from './characters.mjs';
import shots from './shots.mjs';
import music from './music.mjs';
import packs from './episode-packs.mjs';

export const assets=[...sets,...props,...characters,...shots,...music,...packs];
const byId=new Map(assets.map(a=>[a.id,a]));
export function asset(id){const a=byId.get(id);if(!a)throw Error(`Unknown asset "${id}"`);return a}
export function find(query='',{kind,episode}={}){
  const words=String(query).toLowerCase().split(/\s+/).filter(Boolean);
  return assets.filter(a=>(!kind||a.kind===kind)&&(!episode||a.episode===episode)&&
    words.every(w=>`${a.id} ${a.name} ${a.description} ${a.tags.join(' ')} ${a.source}`.toLowerCase().includes(w)));
}
// Draw a set, prop or creature with its origin at x,y.
export function place(k,id,x=640,y=720,{scale=1,flip=false,rot=0,alpha=1,...opts}={}){
  const a=typeof id==='string'?asset(id):id;
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale,rot,alpha},()=>a.draw?a.draw(k,opts):k.art(a.make(opts),0,0));
}
