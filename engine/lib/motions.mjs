import { normalizeDirection } from './performance.mjs';

// Offsets use the same rest-pose pixel units as the AssetRizz clip retargeter.
export const stockClips=['auto','idle','speaking','typing','walk','wave','apose'];
export const gestures=['wave','point','bow','shrug','celebrate','step','nod',
  'present','skeptical','surprised','laugh','think','concerned','deadpan',
  'impatient','warm','nervous','triumphant','suspicious','shy',
  'sit','stand','pickup','drop','enter','exit'];
const joints=['left_wrist','right_wrist','left_ankle','right_ankle'];
// Optional clip-level direction metadata. Legacy clips omit every field.
const directionFields=['emotion','gaze','listening','footPlant','handTarget','blend','mask','amplitude','tempo'];
function clipDirection(source,label){
  const extra={};
  for(const key of directionFields) if(source[key]!==undefined) extra[key]=source[key];
  if(!Object.keys(extra).length) return undefined;
  try{ return normalizeDirection(extra); }
  catch(error){ throw new Error(`${label}: ${error.message.replace(/^Performance:\s*/,'')}`); }
}
function check(ok,message){if(!ok) throw new Error(`Motion: ${message}`)}
function number(n,min,max){check(Number.isFinite(n)&&n>=min&&n<=max,`expected ${min} to ${max}`);return n}
export function assetId(id){
  check(typeof id==='string'&&/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,159}$/.test(id)&&!id.includes('..'),'invalid asset ID');return id;
}
export function normalizeRig(input){
  if(input===null) return null;
  const rig={base:assetId(input?.base)};
  if(input.fullBody!==undefined){check(typeof input.fullBody==='boolean','invalid staging');rig.fullBody=input.fullBody;}
  if(input.flip!==undefined){check(typeof input.flip==='boolean','invalid flip');rig.flip=input.flip;}
  if(input.scale!==undefined) rig.scale=number(input.scale,.5,1.5);
  for(const field of ['parts','accessories','clothing']){
    const slots=input[field];if(slots===undefined) continue;
    check(slots&&typeof slots==='object'&&!Array.isArray(slots)&&Object.keys(slots).length<=32,'invalid wardrobe');
    rig[field]=Object.fromEntries(Object.entries(slots).map(([slot,item])=>{
      check(/^[a-zA-Z][\w-]{0,47}$/.test(slot)&&!Object.hasOwn(Object.prototype,slot),'invalid slot');
      if(field==='parts'||typeof item==='string')return [slot,assetId(item)];
      const gear={id:assetId(item?.id)};
      for(const key of ['x','y']) if(item[key]!==undefined) gear[key]=number(item[key],-2000,2000);
      if(item.scale!==undefined) gear.scale=number(item.scale,.01,10);
      return [slot,gear];
    }));
  }
  return rig;
}
export function normalizeMotion(clip){
  const id=assetId(clip?.id);
  check(!stockClips.includes(id),'reserved clip ID');
  check(typeof clip.name==='string'&&clip.name.trim()&&clip.name.length<=80,'name required (80 characters maximum)');
  check(typeof clip.loop==='boolean','choose loop or play once');
  check(Array.isArray(clip.keys)&&clip.keys.length>0&&clip.keys.length<=100,'expected 1–100 keys');
  let last=-1;
  const keys=Array.from(clip.keys,key=>{
    const at=number(key?.at,0,1),ease=key.ease??'smooth';
    check(at>last,'key times must increase');last=at;
    check(['smooth','linear','hold'].includes(ease),'unknown easing');
    const pose={at,ease,head_angle:number(key.head_angle??0,-60,60)};
    for(const joint of joints){
      const v=key[joint]??[0,0], limit=joint.endsWith('ankle')?300:650;
      check(Array.isArray(v)&&v.length===2,`invalid ${joint}`);
      pose[joint]=Array.from(v,n=>number(n,-limit,limit));
    }
    return pose;
  });
  const direction=clipDirection(clip,'Motion')??{};
  return {id,name:clip.name.trim(),duration:number(clip.duration,.2,30),loop:clip.loop,keys,...direction};
}
export function normalizePerformers({rigs,motions}){
  const result={};
  if(rigs!==undefined){check(Array.isArray(rigs),'expected rig array');result.rigs=Array.from(rigs,normalizeRig);}
  if(motions!==undefined){
    check(Array.isArray(motions)&&motions.length<=64,'maximum 64 motions per episode');
    result.motions=Array.from(motions,normalizeMotion);
    check(new Set(result.motions.map(m=>m.id)).size===motions.length,'duplicate clip ID');
  }
  return result;
}
export function sampleMotion(clip,seconds){
  const phase=Math.max(0,seconds)/clip.duration;
  const t=clip.loop?phase%1:Math.min(1,phase);
  const i=Math.max(0,clip.keys.findLastIndex(k=>k.at<=t));
  const a=clip.keys[i],b=clip.keys[i+1]||a;
  let u=a===b||a.ease==='hold'?0:Math.max(0,(t-a.at)/(b.at-a.at));
  if(a.ease==='smooth')u=u*u*(3-2*u);
  const mix=(x,y)=>x+(y-x)*u;
  const pose={head_angle:mix(a.head_angle,b.head_angle)};
  for(const joint of joints) pose[joint]=a[joint].map((v,j)=>mix(v,b[joint][j]));
  return pose;
}
export function generateMotion(input){
  const {id,name,gesture,side='right',intensity=1,duration=2,loop=false}=input;
  check(gestures.includes(gesture)&&['left','right'].includes(side),'invalid gesture or side');
  number(intensity,0,1);
  const sign=side==='right'?1:-1;
  const keys=[];
  // Dominant and trailing limbs are mirrored together, including their follow-through.
  function pose(at,angle=0,hand=[0,0],other=[0,0],foot=[0,0],back=[0,0]){
    const offset=([x,y])=>[x*intensity*sign,y*intensity];
    const opposite=side==='right'?'left':'right';
    keys.push({at,head_angle:angle*sign*intensity,[side+'_wrist']:offset(hand),[opposite+'_wrist']:offset(other),[side+'_ankle']:offset(foot),[opposite+'_ankle']:offset(back)});
  }
  pose(0);
  switch(gesture){
    case 'wave':
      pose(.12,-3,[-36,8]);
      for(let i=0;i<5;i++)pose(.27+i*.135,i%2?4:1,[i%2?105:240,-485]);
      break;
    case 'point':pose(.14,-4,[-80,-90]);pose(.32,7,[320,-330]);pose(.72,4,[298,-310]);pose(.87,0,[25,-80]);break;
    case 'bow':pose(.18,-6);pose(.5,27,[-176,-200],[75,-65]);pose(.72,22,[-156,-190],[64,-50]);break;
    case 'shrug':pose(.18,-4,[-15,-25],[15,-35]);pose(.42,11,[167,-312],[-167,-315]);pose(.66,8,[170,-289],[-170,-292]);break;
    case 'celebrate':pose(.16,9,[-50,-50],[50,-50]);pose(.36,-12,[160,-589],[-148,-564]);pose(.52,-3,[150,-447],[-122,-462]);pose(.7,8,[123,-577],[-182,-570]);break;
    case 'step':pose(.25,5,[-72,-115],[-115,-32],[100,-95]);pose(.5,0,[0,0],[0,0],[72,0],[-70,0]);pose(.75,-5,[115,-32],[72,-115],[0,0],[-85,-100]);break;
    case 'nod':pose(.18,-9);pose(.34,12);pose(.49,-4);pose(.65,9);pose(.81,-2);break;
    // Distinct acting-preset gestures: each reads differently on both built-in
    // presenters and retargeted rigs instead of collapsing to one generic shrug.
    case 'present':pose(.14,-4,[-40,-52],[10,-18]);pose(.34,-5,[154,-256],[66,-148]);pose(.58,-3,[162,-244],[72,-140]);pose(.74,-4,[150,-232],[64,-136]);break;
    case 'skeptical':pose(.16,10,[8,-16],[0,0]);pose(.38,14,[64,-224],[-22,-32]);pose(.56,12,[118,-192],[-26,-38]);pose(.76,10,[104,-168],[-22,-32]);break;
    case 'surprised':pose(.12,4,[28,-34],[24,-34]);pose(.26,-12,[128,-382],[-122,-372]);pose(.4,-9,[146,-352],[-138,-348]);pose(.62,-5,[108,-300],[-102,-296]);pose(.8,2,[44,-96],[-42,-88]);break;
    case 'laugh':pose(.16,-18,[40,-78],[-36,-72],[14,0],[-10,0]);pose(.28,-22,[58,-116],[-50,-106],[10,0],[-8,0]);pose(.4,-14,[34,-82],[-30,-76],[14,0],[-10,0]);pose(.52,-22,[58,-116],[-50,-106],[10,0],[-8,0]);pose(.64,-15,[36,-84],[-32,-78],[14,0],[-10,0]);pose(.78,-20,[52,-106],[-46,-98]);break;
    case 'think':pose(.16,11,[-72,-198],[22,-28]);pose(.34,15,[-154,-292],[30,-34]);pose(.52,13,[-168,-304],[30,-34]);pose(.72,16,[-162,-296],[28,-32]);pose(.88,8,[-112,-220],[18,-24]);break;
    case 'concerned':pose(.14,8,[-16,-28],[-12,-26]);pose(.32,13,[92,-152],[-88,-146]);pose(.52,10,[116,-178],[-108,-170]);pose(.72,12,[98,-160],[-94,-154]);break;
    case 'deadpan':pose(.2,0,[0,0],[0,0]);pose(.4,1,[6,-12],[-4,-10]);pose(.62,0,[2,-8],[0,0]);pose(.8,-1,[0,0],[0,0]);break;
    // Personality gestures: authored silhouettes for the performance presets.
    case 'impatient':
      pose(.12,-2,[10,-20]);pose(.25,3,[-30,-62],[0,0],[24,-22]);pose(.38,-2,[-12,-42]);
      pose(.5,2,[-36,-74],[8,-18],[0,-24]);pose(.62,-2,[-10,-38]);pose(.75,3,[-32,-66],[0,0],[24,-22]);pose(.88,0,[0,0]);break;
    case 'suspicious':
      pose(.15,6,[-24,-34],[18,-18]);pose(.3,12,[-56,-72],[32,-28],[0,0],[16,0]);
      pose(.55,10,[-62,-78],[36,-30],[0,0],[16,0]);pose(.72,13,[-48,-60],[26,-22]);pose(.86,4,[-16,-24],[8,-8]);break;
    case 'nervous':
      pose(.12,-2,[-30,-50],[30,-50]);pose(.22,3,[-42,-64],[20,-54]);pose(.32,-3,[-20,-52],[-42,-66]);
      pose(.42,2,[-44,-66],[-22,-54]);pose(.52,-2,[-22,-52],[-40,-64]);pose(.62,3,[-40,-62],[-24,-50]);pose(.75,-1,[-26,-44],[26,-44]);pose(.88,0,[0,0]);break;
    case 'triumphant':
      pose(.14,-5,[12,-30],[10,-30]);pose(.3,-10,[150,-560],[-150,-560],[0,-16],[0,-16]);
      pose(.45,-7,[130,-520],[-130,-520]);pose(.6,-11,[158,-575],[-158,-575],[0,-14],[0,-14]);pose(.74,-6,[140,-530],[-140,-530]);pose(.88,-2,[40,-120],[-40,-120]);break;
    case 'warm':
      pose(.16,-3,[-24,-46],[12,-20]);pose(.34,-6,[118,-170],[-62,-150]);pose(.55,-5,[128,-182],[-66,-156]);
      pose(.72,-4,[112,-160],[-56,-140]);pose(.86,0,[24,-30],[10,-12]);break;
    case 'shy':
      pose(.15,4,[-26,-40],[-18,-20]);pose(.3,7,[-46,-168],[22,-64]);pose(.45,5,[-58,-182],[24,-70]);
      pose(.58,6,[-42,-160],[20,-62]);pose(.72,8,[-54,-176],[24,-66]);pose(.86,2,[-18,-40],[6,-16]);break;
    case 'sit':
      pose(.18,4,[-20,-30],[16,-24]);pose(.42,10,[-36,-48],[28,-40],[18,36],[-12,28]);
      pose(.7,8,[-30,-40],[24,-34],[16,32],[-10,26]);pose(.88,3,[-10,-16],[8,-12],[8,14],[-6,12]);break;
    case 'stand':
      pose(.16,6,[-18,-24],[14,-20],[10,18],[-8,14]);pose(.4,-2,[-28,-70],[22,-58],[4,6],[-2,4]);
      pose(.68,0,[-16,-36],[12,-28]);pose(.86,0,[-6,-12],[4,-8]);break;
    case 'pickup':
      pose(.16,8,[-24,-20],[10,-12]);pose(.38,16,[-40,40],[18,28],[8,10]);
      pose(.62,10,[70,-150],[20,-20]);pose(.84,2,[36,-70],[8,-10]);break;
    case 'drop':
      pose(.14,-2,[40,-80],[8,-12]);pose(.36,8,[54,-20],[12,8]);
      pose(.58,12,[30,36],[10,16]);pose(.82,3,[8,-10],[0,0]);break;
    case 'enter':
      pose(.12,-3,[-18,-24],[14,-18],[40,-28],[-20,0]);pose(.38,2,[20,-40],[-16,-28],[10,-8],[-36,-40]);
      pose(.64,-1,[-12,-22],[10,-16],[-8,0],[18,-10]);pose(.86,0,[-4,-8],[4,-6]);break;
    case 'exit':
      pose(.14,2,[12,-18],[-10,-14],[24,-16],[-18,0]);pose(.4,-2,[-16,-28],[14,-20],[-12,0],[30,-22]);
      pose(.68,1,[10,-16],[-8,-12],[8,-6],[-22,-18]);pose(.88,0,[0,0],[0,0]);break;
  }
  pose(1);
  const direction=clipDirection(input,'Motion')??{};
  return normalizeMotion({id,name,keys,duration,loop,...direction});
}
