// Offsets use the same rest-pose pixel units as the AssetRizz clip retargeter.
export const stockClips=['auto','idle','speaking','typing','walk','wave','apose'];
export const gestures=['wave','point','bow','shrug','celebrate','step','nod'];
const joints=['left_wrist','right_wrist','left_ankle','right_ankle'];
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
  return {id,name:clip.name.trim(),duration:number(clip.duration,.2,30),loop:clip.loop,keys};
}
export function normalizePerformers({rigs,motions}){
  const result={};
  if(rigs!==undefined){check(Array.isArray(rigs)&&rigs.length===2,'expected two rig seats');result.rigs=Array.from(rigs,normalizeRig);}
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
export function generateMotion({id,name,gesture,side='right',intensity=1,duration=2,loop=false}){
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
  }
  pose(1);
  return normalizeMotion({id,name,keys,duration,loop});
}
