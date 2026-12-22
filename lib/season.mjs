import {episode} from './network.mjs';
import {syncStage} from './stage.mjs';

function check(ok,message) { if(!ok) throw new Error(message); }
function record(value,keys) {
  check(value && typeof value==='object' && !Array.isArray(value),'Expected an object');
  if(keys) for(const key of Object.keys(value)) check(keys.includes(key),`Unknown field: ${key}`);
}
function choose(key,options) {
  let hash=2166136261;
  for(let i=0;i<key.length;i++) hash=Math.imul(hash^key.charCodeAt(i),16777619);
  return options[(hash>>>8)%options.length];
}
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu,' ').trim();
function estimate(text) {
  const words=text.trim().split(/\s+/).length;
  return Math.ceil(10*(0.5+Math.max(words/2.5,[...text].length/15)+(text.match(/[,;:!?。]/g)||[]).length*0.15))/10;
}

// Line overrides are sparse, one-based patches. Resolve fields only after merging.
function validatePatch(patch,base) {
  record(patch,['title','kind','cast','lines']);
  if('lines' in patch) {
    record(patch.lines);
    for(const [n,line] of Object.entries(patch.lines)) {
      check(/^[1-9]\d*$/.test(n) && Number(n)<=base.lines.length,`Unknown line: ${n}`);
      record(line,['text','duration','speaker','shot','actorId','sceneId','focus','zoom','silent','performances']);
      if('speaker' in line) check(!('actorId' in line) && Number.isInteger(line.speaker) && line.speaker>=-1 && line.speaker<base.cast.length,`Check speaker on line ${n}`);
      if('actorId' in line) check(base.stage && (line.actorId===null || base.stage.actors.some(a=>a.id===line.actorId)),`Unknown actor on line ${n}`);
      if(!base.stage) check(!['sceneId','focus','zoom','performances'].some(k=>k in line),'Choose a staged episode');
      if('duration' in line) check(Number.isFinite(line.duration),'Duration must be numeric');
    }
  }
  if('cast' in patch) check(Array.isArray(patch.cast) && patch.cast.length===base.cast.length,`Expected ${base.cast.length} names`);
}

export function expandSeason(template,plan,inventory=[]) {
  const base=episode(template);
  record(plan,['prefix','seed','rows','shared','autoTiming','varyShots']);
  const {prefix,seed='1',rows,shared={},autoTiming=true,varyShots=true}=plan;
  check(typeof prefix==='string' && /^[a-zA-Z0-9_-]{1,92}$/.test(prefix),'Use 1–92 letters, digits, underscores or dashes for the prefix');
  check(typeof seed==='string' || Number.isSafeInteger(seed),'Use a string or integer seed');
  check(typeof autoTiming==='boolean' && typeof varyShots==='boolean','Expected boolean options');
  check(Array.isArray(rows) && rows.length>=1 && rows.length<=100,'Supply 1–100 episode rows');
  validatePatch(shared,base);
  const ids=new Set([base.id,...inventory.map(e=>e.id)]);
  check(ids.size+rows.length<=1000,'Network capacity exceeded');
  const scripts=new Map(),titles=new Map(),seenLines=new Map();
  function index(e) {
    titles.set(normalize(e.title),e.id);
    const lines=e.lines.map(l=>normalize(l.text));
    scripts.set(lines.join('\n'),e.id);
    for(const line of lines) seenLines.set(line,e.id);
  }
  inventory.forEach(index);
  index(base);
  const qa=[];
  const episodes=Array.from(rows,(row,i)=>{
    const number=String(i+1).padStart(3,'0'),id=`${prefix}-${number}`;
    try {
      check(!ids.has(id),`${id} already exists. Change the prefix.`);
      record(row,['vars','overrides']);
      const {vars={},overrides={}}=row;
      record(vars);
      for(const [key,value] of Object.entries(vars)) {
        check(/^[a-zA-Z_]\w*$/.test(key) && key!=='number',`Invalid input name: ${key}`);
        check(typeof value==='string' || Number.isFinite(value) || typeof value==='boolean',`Invalid value for ${key}`);
      }
      validatePatch(overrides,base);
      const inputs={...vars,number};
      function fill(text,field) {
        check(typeof text==='string',`${field} must be text`);
        const result=text.replace(/\{\{([^{}]+)\}\}/g,(_,token,offset)=>{
          const choices=token.split('|').map(s=>s.trim());
          if(choices.length>1) {
            check(choices.every(Boolean),`Empty choice in ${field}`);
            return choose(`${seed}:${id}:${field}:${offset}`,choices);
          }
          const key=choices[0];
          check(Object.hasOwn(inputs,key) && String(inputs[key]).trim(),`Missing ${key} in ${field}`);
          return String(inputs[key]).trim();
        });
        check(!/\{\{|\}\}/.test(result),`Check placeholders in ${field}`);
        return result;
      }
      const warnings=[],draft={...base,...shared,...overrides,id};
      draft.title=fill(draft.title,'title');
      draft.cast=draft.cast.map((name,j)=>fill(name,`performer ${j+1}`));
      if(base.stage) {
        draft.stage=structuredClone(base.stage);
        draft.stage.actors.forEach((actor,j)=>{actor.name=draft.cast[j];});
      }
      draft.lines=base.lines.map((source,j)=>{
        const n=j+1,rowLine=overrides.lines?.[n]??{},patch={...shared.lines?.[n],...rowLine};
        const line={...source,...patch};
        if(draft.stage) {
          const assignment='actorId' in rowLine || 'speaker' in rowLine ? rowLine : patch;
          if('speaker' in assignment) line.actorId=draft.stage.actors[assignment.speaker]?.id??null;
          if('performances' in patch) delete line.clips;
        }
        line.text=fill(line.text,`line ${n}`);
        const seconds=estimate(line.text);
        if(autoTiming && !line.silent && !line.audio && !('duration' in patch)) line.duration=Math.max(1,Math.min(30,seconds));
        if(!line.silent && (seconds>line.duration*1.15 || seconds>30)) warnings.push(`Line ${n}: allow about ${seconds}s`);
        if(varyShots && line.shot==='auto' && !line.camera && !line.focus && line.zoom===undefined) {
          const close=draft.stage || line.speaker<0 ? 'auto' : line.speaker===0?'left':'right';
          line.shot=choose(`${seed}:${id}:shot:${n}`,['wide',close]);
        }
        return line;
      });
      if(draft.stage) syncStage(draft);
      const result=episode(draft),lines=result.lines.map(l=>normalize(l.text));
      const same=scripts.get(lines.join('\n')),sameTitle=titles.get(normalize(result.title));
      if(sameTitle) warnings.push(`Title repeats ${sameTitle}`);
      if(same) warnings.push(`Dialogue repeats ${same}`);
      const reused=lines.filter(s=>seenLines.has(s)).length;
      if(!same && reused>=lines.length/2) warnings.push(`${reused}/${lines.length} lines reused`);
      if(new Set(lines).size<lines.length) warnings.push('Repeated dialogue within episode');
      if(result.cast.length>1 && new Set(result.lines.filter(l=>!l.silent && l.speaker>=0).map(l=>l.speaker)).size===1) warnings.push('Only one performer speaks');
      qa.push({id,seconds:+result.lines.reduce((sum,l)=>sum+l.duration,0).toFixed(3),reused,warnings});
      index(result);
      return result;
    } catch(error) { throw new Error(`Episode ${i+1}: ${error.message}`); }
  });
  return {episodes,qa,operations:episodes.map(episode=>({type:'episode.save',episode}))};
}
