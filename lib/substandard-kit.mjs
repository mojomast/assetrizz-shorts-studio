// Shared production kit for SUB-STANDARD: cast, performances, camera and timing.
// An episode supplies its acts, scenes, eyelines and sound; the kit assembles them.
import {generateMotion} from './motions.mjs';

const id=s=>'rigchar_'+s;
export const rig=(base,head,extra={})=>({base:id(base),fullBody:true,...(head?{parts:{head:id(head)}}:{}),...extra});
export const castRigs={
  m:rig('1271_average_postal','0564_athletic_mechanic'),
  k:rig('1271_average_postal','068_plussize_bohemian'),
  t:rig('1963_tall_tailored','176_petite_tailored'),
  cap:rig('0316_petite_aviation',null,{accessories:{head_top:'exp2_pilot_peaked_cap_head_top'}}),
  chief:rig('0276_broad_workwear','1292_broad_maritime'),
  to:rig('1759_broad_aviation'),
  o1:rig('0878_slim_aviation'),
  o2:rig('0594_broad_aviation'),
  s1:rig('0247_tall_maritime')
};
export const names={m:['Matthew','confident'],k:['Kyle','excited'],t:['Tanaka-san','neutral'],cap:['The Captain','warm'],
  chief:['Chief Engineer','angry'],to:['Torpedo Officer','suspicious'],o1:['Lt. Vance','deadpan'],o2:['Lt. Cmdr. Holt','deadpan'],s1:['Seaman Osei','deadpan']};

const key=(at,left,right,head=0)=>({at,left_wrist:left,right_wrist:right,head_angle:head});
const motion=(id,name,duration,loop,keys)=>({id,name,duration,loop,keys});
export const motions=[
  ...['bow','shrug','point','present','think','surprised','laugh','concerned','skeptical','impatient','celebrate','nod','nervous']
    .map(g=>generateMotion({id:g,name:g,gesture:g,duration:g==='bow'?3.2:2.4,loop:['impatient','nervous'].includes(g)})),
  generateMotion({id:'point-left',name:'Point left',gesture:'point',side:'left',duration:2.4}),
  motion('argue','Argue with both hands',1.5,true,[key(0,[-60,-190],[40,-150]),key(.25,[-150,-330],[60,-190],6),key(.5,[-40,-200],[150,-340],-5),key(.75,[-120,-260],[110,-290],4),key(1,[-60,-190],[40,-150])]),
  motion('sit-perch','Sitting politely',4,true,[key(0,[95,-60],[0,0]),key(.5,[95,-66],[0,-4],2),key(1,[95,-60],[0,0])]),
  motion('sit-bow','Seated bow',3,false,[key(0,[95,-60],[0,0]),key(.3,[110,-40],[-20,-10],24),key(.7,[110,-40],[-20,-10],22),key(1,[95,-60],[0,0])]),
  motion('sit-watch','Checks his watch',3,false,[key(0,[95,-60],[0,0]),key(.2,[231,-270],[0,0],13),key(.75,[231,-276],[0,0],15),key(1,[95,-60],[0,0])]),
  motion('sit-umbrella','Seated under the umbrella',4,true,[key(0,[150,-240],[0,0]),key(.5,[150,-246],[0,0],2),key(1,[150,-240],[0,0])]),
  motion('umbrella-bow','Bow under the umbrella',3.4,false,[key(0,[150,-240],[0,0]),key(.35,[152,-232],[-20,-10],24),key(.7,[152,-232],[-20,-10],22),key(1,[150,-240],[0,0])]),
  motion('flail','Airborne',.7,true,[key(0,[-190,-520],[170,-300],-14),key(.5,[-150,-250],[200,-540],14),key(1,[-190,-520],[170,-300],-14)]),
  motion('haul','Hauling the wheel',1.1,true,[key(0,[120,-300],[90,-330],-6),key(.5,[40,-250],[170,-290],8),key(1,[120,-300],[90,-330],-6)]),
  motion('breaststroke','Stiff breaststroke',2.4,true,[key(0,[90,-430],[-90,-430],-3),key(.3,[30,-470],[-30,-470],4),key(.6,[-220,-450],[220,-450],0),key(.85,[-60,-360],[60,-360],-2),key(1,[90,-430],[-90,-430],-3)]),
  motion('tread','Treading water',1.5,true,[key(0,[-170,-430],[60,-560],-4),key(.5,[-60,-560],[170,-430],4),key(1,[-170,-430],[60,-560],-4)]),
  motion('wade','Wading in with arms wide',2.2,true,[key(0,[-190,-330],[150,-360],-4),key(.5,[-150,-370],[190,-320],4),key(1,[-190,-330],[150,-360],-4)]),
  motion('hold-low','Hands busy',3,true,[key(0,[60,-80],[-60,-80]),key(.5,[66,-90],[-66,-84],2),key(1,[60,-80],[-60,-80])])
];

// Camera: cam(x,y,zoom) holds, cam(x,y,zoom,x2,y2,zoom2) travels over the line.
export const cam=(x,y,zoom,x2,y2,zoom2)=>({easing:x2===undefined?'hold':'smooth',keyframes:[{at:0,x,y,zoom},...(x2===undefined?[]:[{at:1,x:x2,y:y2,zoom:zoom2}])]});
export const prop=(id,art,x,y,z,o={})=>({id,kind:'vector',art,x,y,z,...o});
export const put=(actorId,x,y,scale=1,o={})=>({actorId,x,y,scale,...o});

// Rows are [scene, speaker, seconds, text, camera, {label, perf, dir}]. Each act is
// scaled to land exactly on its beat; labels become named times for props and sound.
export const round=n=>Math.round(n*100)/100;
export function timing(acts){
  const at={},lines=[];let clock=0,edge=0;
  for(const [rows,seconds] of acts){
    edge+=seconds;
    const k=seconds/rows.reduce((s,r)=>s+r[2],0);
    rows.forEach((r,i)=>{
      const duration=i===rows.length-1?round(edge-clock):Math.max(1,round(r[2]*k));
      const label=r[5]?.label;if(label)at[label]=clock;
      lines.push({row:r,start:clock,duration});clock=round(clock+duration);
      if(label)at[label+'End']??=clock;
    });
  }
  at.end=clock;
  return {at,lines};
}

// Paths interpolate from time zero unless told otherwise: pin each one to the
// moment its scene first appears, so entrances happen on camera.
export function pinPaths(list,lines){
  for(const scene of list){
    const from=lines.find(l=>l.row[0]===scene.id).start;
    for(const item of [...scene.placements,...scene.props]){
      if(!item.path||item.start!==undefined||item.path[0].at<=from)continue;
      item.path.unshift({at:from,x:item.x,y:item.y,scale:item.scale??1});
    }
  }
  return list;
}
export function mixer(){
  const cues=[],q=(recipe,start,o={})=>{
    const {gain=1,kind='sfx',duration,loop,label=recipe.replaceAll('_',' '),...rest}=o;
    cues.push({id:`cue-${cues.length+1}`,kind,label,recipe,start:round(start),duration:round(duration??3),gain,...(loop?{loop:true}:{}),...rest});
  };
  const bed=(recipe,from,to,gain,kind='ambience',o={})=>q(recipe,from,{kind,gain,duration:to-from,loop:true,fadeIn:.4,fadeOut:.6,...o});
  return {cues,q,bed};
}
export function assemble({id,brief,lines,scenes,looks,stance,canScenes,overlays,soundCues,transitions,guests={}}){
  const rigs={...castRigs,...Object.fromEntries(Object.entries(guests).map(([k,g])=>[k,g.rig]))},title=k=>names[k]??guests[k].as;
  const byId=new Map(scenes.map(s=>[s.id,s]));
  return {
    id,title:'SUB-STANDARD',kind:'comedy',artDirection:undefined,
    editorial:{mode:'fiction'},
    studio:{version:1,masthead:'compact',headTurn:.3,brief},
    sound:{duckOn:'none',targetLufs:-16,ceilingDb:-1},
    stage:{version:1,actors:Object.entries(rigs).map(([id,rig])=>({id,name:title(id)[0],emotion:title(id)[1],rig})),scenes},
    motions,cues:overlays,transitions,soundCues,
    lines:lines.map(({row:[sceneId,actorId,,text,camera,o={}],duration})=>{
      const scene=byId.get(sceneId),here=scene.placements.map(p=>p.actorId),direction={};
      for(const a of here){
        const d={...(looks[sceneId]?.[a]??{}),...(o.dir?.[a]??{})};
        if(a==='t'&&canScenes[sceneId])d.handTarget??={prop:canScenes[sceneId],hand:'right',offset:[0,22]};
        if(Object.keys(d).length)direction[a]=d;
      }
      const performances={...(stance[sceneId]??{}),...(o.perf??{})};
      for(const a of Object.keys(performances))if(!here.includes(a))delete performances[a];
      return {sceneId,actorId,text,duration,shot:'auto',camera,...(actorId?{}:{silent:true}),direction,performances};
    })
  };
}

const milli=n=>Math.round(n*1000)/1000;
export const shake=(x,y,z,n=5)=>({easing:'linear',keyframes:Array.from({length:12},(_,i)=>({at:milli(i/11),x:x+(i<11?(i%2?n:-n)*(1-i/11):0),y:y+(i<11?(i%3-1)*n*(1-i/11):0),zoom:z}))});
