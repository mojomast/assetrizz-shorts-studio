// Production kit for the Matthew and Kyle series. A series supplies a world (cast,
// sets, props); an episode supplies its script, staging and sound; this assembles
// them into ordinary, editable episode data. See GUIDE.md.
import {motions as baseMotions,mixer,pinPaths,timing,round} from '../substandard-kit.mjs';
import {generateMotion} from '../motions.mjs';
export {cam,prop,put,rig,shake,timing,round} from '../substandard-kit.mjs';
export {draw,art,fx} from '../substandard-art.mjs';

const key=(at,left,right,head=0)=>({at,left_wrist:left,right_wrist:right,head_angle:head});
const own=[
  {id:'float',name:'Weightless',duration:5,loop:true,keys:[key(0,[-40,-250],[60,-210],-3),key(.5,[-70,-210],[40,-260],3),key(1,[-40,-250],[60,-210],-3)]},
  {id:'float-flail',name:'Weightless panic',duration:1.1,loop:true,keys:[key(0,[-170,-480],[130,-250],-10),key(.5,[-110,-240],[190,-500],10),key(1,[-170,-480],[130,-250],-10)]},
  {id:'lean-mic',name:'Leaning into a microphone',duration:4,loop:true,keys:[key(0,[150,-190],[-150,-190],3),key(.5,[156,-200],[-140,-196],-2),key(1,[150,-190],[-150,-190],3)]},
  {id:'carry',name:'Both hands on a load',duration:3,loop:true,keys:[key(0,[120,-170],[-120,-170]),key(.5,[120,-178],[-120,-176],2),key(1,[120,-170],[-120,-170])]},
  {id:'hands-up',name:'Hands up',duration:2.4,loop:true,keys:[key(0,[-110,-560],[110,-560],-2),key(.5,[-116,-570],[104,-552],2),key(1,[-110,-560],[110,-560],-2)]},
  {id:'arms-folded',name:'Arms folded',duration:4,loop:true,keys:[key(0,[250,-300],[-250,-270]),key(.5,[250,-306],[-250,-274],2),key(1,[250,-300],[-250,-270])]},
  {id:'salute',name:'Salute',duration:2,loop:false,keys:[key(0,[0,0],[0,0]),key(.25,[0,0],[-60,-540],-3),key(.75,[0,0],[-60,-540],-3),key(1,[0,0],[0,0])]},
  {id:'dance',name:'Terrible dancing',duration:1.2,loop:true,keys:[key(0,[-120,-430],[60,-160],-8),key(.5,[-40,-160],[130,-430],8),key(1,[-120,-430],[60,-160],-8)]},
  ...['wave','step','deadpan','warm','triumphant','suspicious','shy','pickup','drop'].map(g=>generateMotion({id:g==='wave'?'big-wave':g,name:g,gesture:g,duration:2.4,loop:false}))
];
const ids=new Set(baseMotions.map(m=>m.id));
export const motions=[...baseMotions,...own.filter(m=>!ids.has(m.id))];

export const day={location:'studio',lighting:'day'},dusk={location:'studio',lighting:'dusk'},night={location:'studio',lighting:'night'};
// Hand helpers for `dir` and `looks`: {handTarget: grip('mug')} or {handTarget: reach(640,300)}.
export const grip=(prop,hand='right',offset=[0,22])=>({prop,hand,offset});
export const reach=(x,y,hand='right')=>({x,y,hand});
// Gentle drift for weightless things, as a path over [from,to].
export function drift(x,y,from,to,{amp=9,period=5,phase=0,dx=0,dy=0}={}){
  const n=Math.max(2,Math.ceil((to-from)/(period/4))),at=i=>from+(to-from)*i/n;
  return {x:x+Math.round(amp*.5*Math.cos(phase)),y:y+Math.round(amp*Math.sin(phase)),path:Array.from({length:n+1},(_,i)=>{
    const a=phase+(at(i)-from)/period*Math.PI*2;
    return {at:Math.round((at(i)+(i?0:.001))*1000)/1000,x:Math.round(x+dx*i/n+amp*.5*Math.cos(a)),y:Math.round(y+dy*i/n+amp*Math.sin(a))};
  })};
}

export function defineShow({slug,title,mode='fiction',cast,weightless=false,headTurn=.3,accent='#f3d27a'}){
  function build({number,name,brief,acts,scenes:makeScenes,looks={},stance={},overlays=()=>[],sound,guests={},extraMotions=[]}){
    const actors={...cast,...guests},{at,lines}=timing(acts),{cues,q,bed}=mixer();
    const raw=makeScenes(at),floaty=new Set();
    const spanOf=id=>{const l=lines.filter(l=>l.row[0]===id);if(!l.length)throw Error(`Scene "${id}" is never used by a line`);return [l[0].start,l.at(-1).start+l.at(-1).duration]};
    const missing=[...new Set(lines.map(l=>l.row[0]))].filter(id=>!raw.some(s=>s.id===id));
    if(missing.length)throw Error(`Lines use undefined scenes: ${missing.join(', ')}`);
    const scenes=pinPaths(raw.map(scene=>{
      const {weightless:free=weightless,...rest}=scene;
      if(!free)return {...rest,placements:rest.placements??[],props:rest.props??[]};
      floaty.add(rest.id);
      const [from,to]=spanOf(rest.id);
      return {...rest,props:rest.props??[],placements:(rest.placements??[]).map((p,i)=>p.path||p.still?(({still,...q})=>q)(p):{...p,...drift(p.x,p.y,from,to,{amp:8+i%3*2,period:5+i%3,phase:i*1.9})})};
    }),lines);
    sound?.(at,{q,bed});
    const byId=new Map(scenes.map(s=>[s.id,s]));
    return {
      id:`${slug}-${100+number}`,title,kind:'comedy',artDirection:undefined,editorial:{mode},
      studio:{version:1,masthead:'compact',headTurn,brief:brief??name,...(weightless?{groundShadows:false}:{})},
      sound:{duckOn:'none',targetLufs:-16,ceilingDb:-1},
      stage:{version:1,actors:Object.entries(actors).map(([id,a])=>({id,name:a.name,emotion:a.emotion??'neutral',rig:a.rig})),scenes},
      motions:[...motions,...extraMotions],cues:overlays(at),soundCues:cues,
      lines:lines.map(({row:[sceneId,actorId,,text,camera,o={}],duration})=>{
        const here=byId.get(sceneId).placements.map(p=>p.actorId),direction={},performances={};
        if(actorId&&!here.includes(actorId)&&!o.offscreen)throw Error(`${actorId} speaks in "${sceneId}" without being placed there: "${text}"`);
        for(const a of here){
          const d={...(floaty.has(sceneId)?{footPlant:false}:{}),...(looks[sceneId]?.[a]??{}),...(o.dir?.[a]??{})};
          if(Object.keys(d).length)direction[a]=d;
          const p=o.perf?.[a]??stance[sceneId]?.[a]??(floaty.has(sceneId)?'float':undefined);
          if(p)performances[a]=p;
        }
        return {sceneId,actorId,text,duration,shot:'auto',camera,...(actorId?{}:{silent:true}),direction,performances};
      })
    };
  }
  return {slug,title,accent,cast,build};
}
