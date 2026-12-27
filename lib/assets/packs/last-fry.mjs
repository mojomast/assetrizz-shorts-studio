// Last Fry, PR #97. Fighter poses are joint arrays, not stock rig clips.
import {brush,fighter,head,poses,interp} from '../../originals/films/last-fry-art.mjs';
import {sky,roof,aura,burst,speed,smoke,fry,tray,gull} from '../../originals/films/last-fry-world.mjs';
import {combos,cues} from '../../originals/films/last-fry-clock.mjs';

const episode='last-fry';
function record(kind,slug,name,file,description,payload){
  return {id:`${kind}.${episode}-${slug}`,kind,name,episode,description,
    source:`lib/originals/films/last-fry-${file}.mjs`,tags:[episode,'last fry','anime',...slug.split('-')],...payload};
}
function set(slug,name,description,paint){
  return record('set',slug,name,'world',description,{draw(k,opts={}){
    k.layer({x:-640,y:-720},()=>paint(brush(k.ctx),k.t,opts));
  }});
}
function shot(slug,name,description,paint){
  return record('shot',slug,name,'world',description,{preview:.14,run(k,{x=640,y=360,at=0,...opts}={}){
    k.layer({x,y},()=>paint(brush(k.ctx),k.t-at,opts));
  }});
}
function pose(id){
  if(!Object.hasOwn(poses,id))throw Error(`Unknown Last Fry pose: ${id}`);
  return poses[id];
}
export default [
  set('city','Rooftop diner','Sunset skyline, neon sign and arena. broken:true after impact.',(b,t,{broken=false})=>{sky(b,t);roof(b,t,broken)}),
  set('clouds','Aerial battleground','Clouds and sunset. travel: horizontal distance.',(b,t,{travel=0})=>sky(b,t,1,travel)),
  ...['Matthew','Kyle'].flatMap((name,i)=>[
    record('creature',name.toLowerCase(),name+' · cel fighter','art','Hand-drawn fighter. pose, to, progress (0–1), power, face, talk. Faces right; flip to reverse.',{
      size:[420,450],poseNames:Object.keys(poses),
      draw(k,{pose:from='guard',to=from,progress=0,...opts}={}){
        const p=interp(pose(from),pose(to),Math.min(1,Math.max(0,progress)));
        fighter(brush(k.ctx),i,k.t,0,-Math.max(p[13],p[17])-20,1,1,p,opts);
      }
    }),
    record('creature',name.toLowerCase()+'-head',name+' · close-up','art','Cel portrait. face: angry, shock, hurt or smile; talk and power: 0–1.',{
      size:[132,130],draw(k,{face='angry',talk=0,power=0}={}){k.layer({y:-55},()=>head(brush(k.ctx),i,k.t,face,talk,power))}
    })
  ]),
  record('prop','fry','The last fry','world','Golden chip. split: distance between halves.',{size:[190,44],draw(k,{split=0}={}){fry(brush(k.ctx),0,-18-split,0,1,split)}}),
  record('prop','tray','Diner tray','world','Red cardboard food tray.',{size:[450,145],draw(k){tray(brush(k.ctx),0,-32,1)}}),
  record('creature','gull','Snack thief','world','Flying seagull carrying a fry.',{size:[420,330],draw(k){gull(brush(k.ctx),0,-65,1,k.t)}}),
  shot('aura','Power aura','Animated energy and lightning. side: 0 cyan, 1 orange. size, power.',(b,t,{side=0,size=1,power=1})=>aura(b,0,0,size,t,side,power)),
  shot('burst','Impact burst','Sparks and shock ring. Set at to the hit time, side: 0 or 1, size.',(b,t,{side=0,size=1})=>burst(b,0,0,t,side,size)),
  shot('smoke','Debris plume','Dust and falling rocks. at: landing time, size, count.',(b,t,{size=1,count=17})=>smoke(b,t,0,0,count,size)),
  shot('speed','Speed lines','Manga speed lines. direction: 0 radial or ±1 horizontal. opacity.',(b,t,{opacity=.6,direction=0})=>{
    b.layer(-640,-360,0,1,()=>speed(b,t,640,360,opacity,direction));
  }),
  record('sound','hit','Combat impact','clock','Whoosh and synchronized hit. at is contact. index selects a choreographed strike; gain, pan.',{
    cue(s,at,{index=0,gain=1,pan}={}){
      const [hit]=combos[index]??[];
      if(hit===undefined)throw Error('Unknown hit index');
      const offset=cues.findIndex(([t,fx])=>t===hit&&fx.startsWith('impact'));
      for(const [time,name,level,duration,balance] of cues.slice(offset-1,offset+1)){
        const start=at+(time-hit);
        if(start>=0)s.q(name,start,{gain:level*gain,pan:pan??balance,to:start+duration});
      }
    }
  })
];
