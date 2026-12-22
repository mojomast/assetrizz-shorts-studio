// Build an editable review pack, not an automatic publication. Identity of a
// motion/appearance is independent of its local ID and the episode using it.
function stable(v){
  if(Array.isArray(v))return v.map(stable);
  if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])]));
  return v;
}
export function harvest(episodes){
  const records=new Map();
  function add(show,type,data,name){
    const {id,name:label,...content}=data;
    const signature=JSON.stringify(stable([type,content,type==='character'?label:null]));
    if(!records.has(signature))records.set(signature,{type,name,data:structuredClone(data),
      version:'1.0.0',status:'draft',tags:['production',type],provenance:{episodes:[]}});
    const refs=records.get(signature).provenance.episodes;
    if(!refs.includes(show.id))refs.push(show.id);
  }
  for(const show of episodes){
    if(!show.stage)continue;
    const used=new Set(show.lines.flatMap(line=>Object.values(line.performances??{})));
    for(const actor of show.stage.actors)add(show,'character',actor,actor.name);
    for(const clip of show.motions??[])if(used.has(clip.id))add(show,'motion',clip,clip.name);
    for(const scene of show.stage.scenes){
      for(const prop of scene.props){
        // Capture the design at a portable default anchor, without production blocking.
        const {kind,color,label,scale}=prop;
        const data={id:kind,kind,x:640,y:570};
        if(color)data.color=color;
        if(label)data.label=label;
        if(scale)data.scale=scale;
        add(show,'prop',data,label?`${kind} · ${label}`:kind);
      }
    }
    if(show.cues?.length)add(show,'graphics',{cues:show.cues},show.title+' · graphics');
  }
  const items=[...records.values()];
  const ids=new Set();
  for(const item of items){
    const base=`${item.type}.${item.data.id??item.provenance.episodes[0]}`.slice(0,110);
    let id=base;
    for(let i=2;ids.has(id);i++)id=base+'-'+i;
    ids.add(id);item.id=id;
  }
  const counts=Object.fromEntries([...new Set(items.map(i=>i.type))].map(type=>{
    const group=items.filter(i=>i.type===type);
    return [type,{unique:group.length,shared:group.filter(i=>i.provenance.episodes.length>1).length}];
  }));
  return {items,counts};
}
