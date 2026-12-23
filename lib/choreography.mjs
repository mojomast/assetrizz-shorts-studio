import { position, syncStage, toStage } from './stage.mjs';
import { generateMotion, normalizeMotion } from './motions.mjs';

export const recipes = ['walk-to-table','pass-cup','greeting','celebration','missed-handshake','handshake','high-five','hug','sit-down','stand-up','pickup-prop','drop-prop','enter-scene','exit-scene'];
const paired = new Set(['pass-cup','missed-handshake','handshake','high-five','hug']);
const check = (ok, why) => { if (!ok) throw Error(`Choreography: ${why}`); };
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo,x));
const spans = (item, start, end) => (item.start ?? 0) <= start && (item.end ?? Infinity) >= end;
const point = (at,{x,y,scale=1}) => ({at,x,y,scale});
const facing = ({actor,item,sign}) => (item.flip ?? actor.rig?.flip) ? -sign : sign;

// Owned props live in the performer's local frame. Align the two local grips
// to one world-space point even when a rig is mirrored, scaled or tilted.
function gripOffset({actor,from,sign},{x,y}) {
  const angle=(from.rotation??0)*Math.PI/180;
  const scale=(from.scale??1)*(actor.rig?.scale??1);
  return {x:scale*(sign*x*Math.cos(angle)-y*Math.sin(angle)),
    y:scale*(sign*x*Math.sin(angle)+y*Math.cos(angle))};
}

function gripMarks(member) {
  // The built-in presenter uses a bent right arm and a straight left arm;
  // full-body rigs retarget both wrists from a symmetric rest skeleton.
  if (member.actor.rig) return [{x:122,y:-213},{x:155,y:-238}];
  return facing(member)>0 ? [{x:132,y:-142},{x:145,y:-142}] :
    [{x:102,y:-115},{x:141,y:-132}];
}

// Keep incoming interpolation and later authored destinations. Hold the new mark
// until line end so that a later waypoint doesn't pull actors out of contact.
function block({item,from},start,end,marks) {
  const path = item.path || [];
  item.path = path.filter(p => p.at < start);
  if (start > (item.start ?? 0)) item.path.push(point(start,from));
  else Object.assign(item,{x:from.x,y:from.y,scale:from.scale ?? 1});
  item.path.push(...marks,point(end,marks.at(-1)),...path.filter(p => p.at > end));
}

// Delay, compress and concatenate stock gesture keys into a single editable
// line-local clip. Each gesture begins and ends at rest.
function phrase(spec,gesture,begin,end) {
  return generateMotion({...spec,gesture}).keys.map(k => ({...k,at:begin+(end-begin)*k.at}));
}

function perform(spec,recipe,beat,i,count,sign) {
  const delay = count===1 ? 0 : i/(count-1);
  switch (recipe) {
    case 'walk-to-table': {
      const begin = beat*.18*delay;
      const steps = clamp(Math.round((beat-begin)*spec.duration/.65),1,18);
      return Array.from({length:steps},(_,j) => phrase(spec,'step',begin+(beat-begin)*j/steps,
        begin+(beat-begin)*(j+1)/steps).slice(j?1:0)).flat();
    }
    case 'greeting': return phrase(spec,i?'nod':'wave',i?beat*delay:0,i?1:beat+.35*(1-beat));
    case 'celebration': return phrase(spec,'celebrate',beat*.4*delay,beat+(1-beat)*(.8+.2*delay));
    case 'missed-handshake': return i ? phrase(spec,'point',beat,1) :
      [...phrase(spec,'point',0,beat),...phrase(spec,'shrug',beat,1).slice(1)];
    case 'pass-cup': {
      const pose = (at,x,y,tilt) => ({at,head_angle:tilt*spec.intensity*sign,
        [spec.side+'_wrist']:[x*sign,y]});
      const rest = at => pose(at,0,0,0), hold = at => pose(at,50,-150,0);
      return [i?rest(0):hold(0), i?rest(beat*.6):hold(beat*.6),pose(beat,300,-245,8),
        i?hold(beat+.4*(1-beat)):rest(beat+.4*(1-beat)),i?hold(1):rest(1)];
    }
    case 'handshake': {
      // Both offer the facing hand at the beat, pump twice, then withdraw together.
      const pose = (at,x,y,tilt) => ({at,head_angle:tilt*spec.intensity*sign,
        [spec.side+'_wrist']:[x*sign,y]});
      const rest = at => pose(at,0,0,0), offer = at => pose(at,156,-232,3);
      const left=1-beat;
      return [rest(0),pose(beat*.45,106,-168,-3),offer(beat),pose(beat+.12*left,164,-206,-4),
        offer(beat+.24*left),pose(beat+.36*left,158,-228,4),offer(beat+.48*left),
        pose(beat+.66*left,78,-122,2),rest(1)];
    }
    case 'high-five': {
      // Wind up low and behind, slap high at the beat, follow through and shake out.
      const pose = (at,x,y,tilt) => ({at,head_angle:tilt*spec.intensity*sign,
        [spec.side+'_wrist']:[x*sign,y],...(!i?{}:{[spec.side+'_ankle']:[18,-10]})});
      const rest = at => pose(at,0,0,0), left=1-beat;
      return [rest(0),pose(beat*.45,42,-160,5),pose(beat,238,-356,-5),pose(beat+.08*left,262,-334,2),
        pose(beat+.26*left,212,-286,0),pose(beat+.52*left,86,-150,-4),rest(1)];
    }
    case 'hug': {
      // Open both arms, close the distance at the beat, pat twice and release.
      const arms = (at,r,l,tilt) => ({at,head_angle:tilt*spec.intensity*sign,
        right_wrist:[r[0],r[1]],left_wrist:[l[0],l[1]]});
      // Participant 1 leads the pat slightly after contact so the pair is not mechanically synced.
      const h=1-beat, q=i?.04:0;
      return [arms(0,[0,0],[0,0],0),arms(beat*.45,[-66,-146],[-72,-150],3),
        arms(beat,[-154,-206],[-148,-214],6),arms(beat+(q+.12*h),[-178,-188],[-166,-196],4),
        arms(beat+(q+.24*h),[-154,-206],[-148,-214],6),arms(beat+(q+.36*h),[-178,-188],[-166,-196],4),
        arms(beat+(q+.5*h),[-82,-136],[-78,-142],2),arms(1,[0,0],[0,0],0)];
    }
    case 'sit-down': return phrase(spec,'sit',0,1);
    case 'stand-up': return phrase(spec,'stand',0,1);
    case 'pickup-prop': return phrase(spec,'pickup',0,1);
    case 'drop-prop': return phrase(spec,'drop',0,1);
    case 'enter-scene': return phrase(spec,'enter',0,1);
    case 'exit-scene': return phrase(spec,'exit',0,1);
  }
}

export function choreograph(episode,options={}) {
  const {recipe,lineIndex=0,actorIds,propId,intensity=1,beat=.5} = options;
  check(recipes.includes(recipe),'unknown recipe');
  check(Number.isInteger(lineIndex) && episode.lines[lineIndex],'choose a line');
  check(Number.isFinite(beat) && beat>=.2 && beat<=.8,'beat must be 0.2–0.8');
  check(Number.isFinite(intensity) && intensity>=0 && intensity<=1,'intensity must be 0–1');
  const result = toStage(episode);
  const {stage,lines} = result;
  const line = lines[lineIndex];
  const scene = stage.scenes.find(s => s.id===(line.sceneId ?? stage.scenes[0].id));
  check(scene,'unknown scene');
  const start = lines.slice(0,lineIndex).reduce((t,l)=>t+l.duration,0);
  const end = start+line.duration, hit = start+line.duration*beat;
  const pair = paired.has(recipe);
  const visible = stage.actors.filter(a => !a.hidden && scene.placements.some(p => p.actorId===a.id && spans(p,start,end)));
  const ids = actorIds===undefined ? visible.slice(0,pair?2:visible.length).map(a=>a.id) : actorIds;
  check(Array.isArray(ids) && ids.length && new Set(ids).size===ids.length,'choose distinct performers');
  check(!pair || ids.length===2,'choose exactly two performers');
  result.motions ??= [];
  check(result.motions.length+ids.length<=64,'episode motion limit reached');
  const cast = ids.map(id => {
    const actor = visible.find(a=>a.id===id);
    check(actor,'each performer must be present for the entire line');
    const item = scene.placements.find(p => p.actorId===id && spans(p,start,end));
    return {actor,item,from:position(item,start)};
  });

  const used = new Set([...stage.actors,...stage.scenes,...stage.scenes.flatMap(s=>s.props),...result.motions].map(m=>m.id));
  function unique(base) {
    let id=base, n=1;
    while (used.has(id)) id=`${base}-${++n}`;
    used.add(id);
    return id;
  }
  const kind = recipe==='walk-to-table'?'table':recipe==='pass-cup'?'cup':(recipe==='pickup-prop'||recipe==='drop-prop')?'cup':null;
  check(kind || propId===undefined,'this recipe takes no prop');
  let prop = scene.props.find(p => p.kind===kind && spans(p,start,end) && (propId===undefined || p.id===propId));
  check(propId===undefined || prop,`choose a ${kind} present for the whole line`);
  if (kind && !prop) {
    prop = {id:unique(`dance-${kind}`),kind,start,x:640,y:610};
    scene.props.push(prop);
  }

  if (kind==='table') {
    const table = position(prop,hit);
    const gap = Math.min(210,1060/Math.max(1,cast.length-1));
    const width = gap*(cast.length-1);
    const left = clamp(table.x-width/2,110,1170-width);
    cast.slice().sort((a,b)=>a.from.x-b.from.x).forEach((member,i) => {
      const {from} = member, x=left+i*gap;
      const dest = {x,y:clamp(table.y-55,395,610)};
      const delay = cast.indexOf(member)/Math.max(1,cast.length-1)*.18;
      const t0 = start+(hit-start)*delay;
      const tAnticipate = Math.min(hit-0.04, t0 + Math.max(0.06, (hit-t0)*0.18));
      const back = {x:from.x - Math.sign(x-from.x || 1)*10, y:from.y};
      const marks = [];
      if (delay) marks.push(point(t0, from));
      if (tAnticipate > (marks.at(-1)?.at ?? start) + 1e-4) marks.push(point(tAnticipate, back));
      marks.push(point(hit, dest));
      const settle = Math.min(end-0.04, hit+0.2*(end-hit));
      if (settle > hit + 1e-4) marks.push(point(settle, dest));
      block(member,start,end,marks);
      member.sign = x>=from.x?1:-1;
    });
  }
  if (pair) {
    const [a,b] = cast.map(m=>m.from);
    const x = clamp((a.x+b.x)/2,300,980), y = clamp((a.y+b.y)/2,420,600);
    cast[0].sign = a.x<=b.x?1:-1;
    cast[1].sign = -cast[0].sign;
    const height = kind==='cup' ? cast.reduce((sum,m)=>sum+gripMarks(m)[1].y/2,0) : -180;
    cast.forEach(member => {
      const scale = member.from.scale ?? 1;
      // Hugs close to a much tighter interval than a handshake or a cup pass.
      const contact = kind==='cup'?gripMarks(member)[1]:recipe==='hug'?{x:72,y:-196}:recipe==='handshake'?{x:80,y:-220}:{x:150,y:-180};
      const grip = gripOffset(member,contact);
      const mark = {x:x-grip.x,y:y+height-grip.y,scale};
      block(member,start,end,[point(start+.8*(hit-start),mark)]);
    });
    if (kind==='cup') {
      // Preserve any earlier appearance; only one segment is active at a time.
      const original = {...prop};
      if ((prop.start ?? 0)<start) {
        prop.end=start;
        prop.path=(prop.path||[]).filter(k=>k.at<start);
        prop.path.push(point(start,position(original,start)));
        prop={...original,id:unique('dance-give')};
        scene.props.push(prop);
      }
      const receive = {...original,id:unique('dance-take')};
      scene.props.push(receive);
      cast[0].cupId=prop.id; cast[1].cupId=receive.id;
      for (const [i,cup] of [prop,receive].entries()) {
        const {actor,from,item}=cast[i];
        const sign = facing(cast[i]);
        const flip = item.flip ?? actor.rig?.flip ?? false;
        // Counter the new parent's transform so the handle, size and upright
        // orientation don't pop on the exact frame where the owner changes.
        cup.flip=!!original.flip!==flip;
        cup.rotation=((original.rotation??0)-(from.rotation??0))*(flip?-1:1);
        cup.scale=clamp((original.scale??1)/((from.scale??1)*(actor.rig?.scale??1)),.01,20);
        const [hold,contact]=gripMarks(cast[i]).map(({x,y})=>({x:x*sign,y}));
        Object.assign(cup,{ownerId:ids[i],start:i?hit:start,...(i?contact:hold),
          path:i?[point(hit+.4*(end-hit),{...hold,scale:cup.scale})]:[
            point(start+.6*(hit-start),{...hold,scale:cup.scale}),point(hit,{...contact,scale:cup.scale})]});
        if (!i) cup.end=hit;
      }
    }
  }

  line.performances ??= {};
  // Optional, backwards-compatible direction metadata: clips and per-actor cues
  // carry emotion, gaze, listening, footPlant and contact targets. Older
  // compilers/validators simply ignore these extra fields.
  const directions={};
  cast.forEach((member,i) => {
    const {actor,from} = member;
    member.sign ??= from.x<=640?1:-1;
    const dir = facing(member);
    const side = dir>0?'right':'left';
    const partner = pair ? cast[1-i].actor.id : (cast.length>1 ? cast[1-i===0?1:0].actor.id : null);
    const spec = {id:unique(`dance-${lineIndex+1}-${i+1}`),name:`${recipe} · ${actor.name}`.slice(0,80),
      loop:false,duration:line.duration,side, intensity};
    let clipCue={footPlant:true}, dirCue={footPlant:true};
    switch (recipe) {
      case 'walk-to-table':
        clipCue={footPlant:true,blend:.3};
        dirCue={emotion:i?'warm':'neutral',gaze:'auto',listening:'attentive',footPlant:true,blend:.3};
        break;
      case 'greeting': {
        const target=i===0&&!partner?'audience':partner;
        if(i===0){clipCue={emotion:'warm',gaze:target,footPlant:true,blend:.25};
          dirCue={emotion:'warm',gaze:target,listening:'attentive',footPlant:true,blend:.25};}
        else{clipCue={emotion:'warm',gaze:partner,listening:'nod',footPlant:true,blend:.25};
          dirCue={emotion:'warm',gaze:partner,listening:'nod',footPlant:true,blend:.25};}
        break; }
      case 'celebration':
        clipCue={emotion:'triumphant',footPlant:true,blend:.25};
        dirCue={emotion:'triumphant',gaze:'audience',listening:'smile',footPlant:true,blend:.25};
        break;
      case 'missed-handshake':
        if(i===0){clipCue={emotion:'suspicious',gaze:partner,footPlant:true,blend:.2};
          dirCue={emotion:'suspicious',gaze:partner,listening:'skeptical',footPlant:true,blend:.2};}
        else{clipCue={emotion:'impatient',gaze:partner,footPlant:true,blend:.2};
          dirCue={emotion:'impatient',gaze:partner,listening:'attentive',footPlant:true,blend:.2};}
        break;
      case 'pass-cup': {
        const handTarget={prop:member.cupId,hand:side,window:[0,1]};
        clipCue={handTarget,gaze:member.cupId,footPlant:true,blend:.3};
        dirCue={handTarget,gaze:member.cupId,listening:'attentive',emotion:'warm',footPlant:true,blend:.3};
        break; }
      case 'handshake': {
        const handTarget={actor:partner,hand:side,mutual:true,anchor:[80,-220],offset:[0,-6],
          window:[clamp(beat-.22,.02,.9),clamp(beat+.42,.05,.98)]};
        clipCue={handTarget,emotion:'warm',gaze:partner,footPlant:true,blend:.22};
        dirCue={handTarget,emotion:'warm',gaze:partner,listening:'smile',footPlant:true,blend:.22};
        break; }
      case 'high-five': {
        const handTarget={actor:partner,hand:side,mutual:true,anchor:[150,-180],offset:[0,-22],
          window:[clamp(beat-.1,.02,.9),clamp(beat+.14,.05,.98)]};
        clipCue={handTarget,emotion:'triumphant',gaze:partner,footPlant:true,blend:.2};
        dirCue={handTarget,emotion:'triumphant',gaze:partner,listening:'smile',footPlant:true,blend:.2};
        break; }
      case 'hug': {
        const handTarget={actor:partner,hand:'both',mutual:true,anchor:[72,-196],offset:[0,0],
          window:[clamp(beat-.08,.02,.9),clamp(beat+.5,.05,.98)]};
        clipCue={handTarget,emotion:'warm',gaze:partner,footPlant:true,blend:.25};
        dirCue={handTarget,emotion:'warm',gaze:partner,listening:'smile',footPlant:true,blend:.25};
        break; }
    }
    if (recipe==='sit-down' || recipe==='stand-up' || recipe==='enter-scene' || recipe==='exit-scene') {
      clipCue={footPlant:true,blend:.28,mask:['upper','lower']};
      dirCue={emotion:recipe.startsWith('sit')?'exhausted':'neutral',gaze:partner??'audience',listening:'attentive',footPlant:true,blend:.28};
      const from = member.from;
      if (recipe==='enter-scene') {
        const dest = {x:clamp(from.x + (from.x<640?90:-90),140,1140), y:from.y};
        block(member,start,end,[point(start+.18*(end-start),{x:from.x-Math.sign(dest.x-from.x)*12,y:from.y}), point(hit, dest)]);
      } else if (recipe==='exit-scene') {
        const dest = {x:clamp(from.x + (from.x<640?-160:160),80,1200), y:from.y};
        block(member,start,end,[point(hit, dest)]);
      } else if (recipe==='sit-down') {
        block(member,start,end,[point(hit,{x:from.x,y:clamp(from.y+18,420,620),scale:(from.scale??1)*0.96})]);
      } else {
        block(member,start,end,[point(hit,{x:from.x,y:clamp(from.y-12,395,610),scale:from.scale??1})]);
      }
    }
    if (recipe==='pickup-prop' || recipe==='drop-prop') {
      const held = scene.props.find(p => p.ownerId===actor.id && spans(p,start,end)) ?? prop;
      const handTarget={prop:held.id,hand:side,window:recipe==='pickup-prop'?[.2,.95]:[0,.55]};
      clipCue={handTarget,gaze:held.id,footPlant:true,blend:.24,mask:['arms','face']};
      dirCue={handTarget,gaze:held.id,listening:'attentive',emotion:'warm',footPlant:true,blend:.24,mask:['arms','face']};
    }
    Object.assign(spec,clipCue);
    const keys = perform(spec,recipe,beat,i,cast.length,dir);
    result.motions.push(normalizeMotion({...spec,keys}));
    line.performances[actor.id]=spec.id;
    directions[actor.id]=dirCue;
  });
  line.direction=directions;
  line.shot='wide';
  delete line.focus;
  delete line.zoom;
  return syncStage(result);
}
