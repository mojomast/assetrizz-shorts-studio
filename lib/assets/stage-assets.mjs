// Project an ordinary Studio episode into individually reusable JSON parts.
// Keys are local to an episode; repeated prop IDs in different sets are legal.
export function* stageAssets(episode){
  const ep=episode.episode??episode;
  if(!ep.stage?.scenes)throw Error('Expected a Studio stage episode');
  for(const a of ep.stage.actors)if(a.rig)yield {key:`character/${a.id}`,name:a.name,value:a};
  for(const scene of ep.stage.scenes){
    if(scene.backdrop)yield {key:`set/${scene.id}`,name:scene.name,value:scene.backdrop};
    else yield {key:`location/${scene.id}`,name:scene.name,value:{location:scene.location,lighting:scene.lighting}};
    for(const prop of scene.props??[]){
      const key=`${scene.id}/${prop.id}`;
      if(prop.art)yield {key:`prop/${key}`,name:prop.label||prop.id,value:prop.art};
      else yield {key:`item/${key}`,name:prop.label||prop.kind,value:prop};
      if(prop.path)yield {key:`path/${key}`,name:prop.id,value:prop.path};
    }
    for(const actor of scene.placements??[])if(actor.path)yield {key:`walk/${scene.id}/${actor.actorId}`,name:actor.actorId,value:actor.path};
  }
  for(const motion of ep.motions??[])yield {key:`motion/${motion.id}`,name:motion.name,value:motion};
  for(const [i,l] of ep.lines.entries())if(l.camera)yield {key:`camera/${i}`,name:l.sceneId,value:l.camera};
  for(const [i,cue] of (ep.soundCues??[]).entries())if(cue.recipe)yield {key:`sound/${i}`,name:cue.recipe,value:cue};
  for(const [i,cue] of (ep.cues??[]).entries())yield {key:`graphic/${i}`,name:cue.title||cue.type,value:cue};
  for(const tr of ep.transitions??[])yield {key:`transition/${tr.sceneId}`,name:tr.type,value:tr};
}

export function stageAsset(episode,key){
  for(const part of stageAssets(episode))if(part.key===key)return structuredClone(part.value);
  throw Error(`No stage asset ${key}`);
}
