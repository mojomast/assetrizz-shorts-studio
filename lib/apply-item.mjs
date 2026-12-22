import { resourcePins, syncStage, toStage } from './stage.mjs';

// Reserve suffix space even for identifiers at the schema length limit.
function availableId(base, used, max = 128) {
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = base.slice(0,max - suffix.length) + suffix;
    if (!used.has(candidate)) return candidate;
  }
}

export function stageCopyId(target, episodes) {
  const base = target.id.slice(0,90) + '-stage';
  return availableId(base,new Set(episodes.map(ep => ep.id)),96);
}

// Pure transformation of a normalized library record and episode. Callers
// decide whether to persist this result under the target ID or a fresh ID.
export function applyItem(item, target, {lineIndex = 0, sceneId, actorId} = {}) {
  if (item.status !== 'published') throw Error('Expected a published library version');
  const [pin] = resourcePins([item]);
  const ep = toStage(item.type === 'episode' ? {...item.data,id:target.id} : target);
  const {actors,scenes} = ep.stage;
  const actorIds = new Set(actors.map(a => a.id));
  const data = item.type === 'episode' ? null : structuredClone(item.data);
  if (!Number.isInteger(lineIndex) || !ep.lines[lineIndex]) throw Error('Invalid line index');
  const line = ep.lines[lineIndex];
  function getScene(id) {
    const scene = scenes.find(s => s.id === id);
    if (!scene) throw Error(`Unknown scene: ${id}`);
    return scene;
  }
  function localFocus(focus, scene) {
    const ids = new Set([...actorIds,...scene.props.map(p => p.id)]);
    return focus.filter(id => ids.has(id));
  }
  function resolveOwner(prop) {
    if (!actorIds.has(prop.ownerId)) delete prop.ownerId;
  }
  switch (item.type) {
    case 'motion': {
      const performer = actorId === undefined ? line.actorId : actorId;
      const assign = performer !== null && performer !== '';
      if (assign && !actorIds.has(performer)) throw Error(`Unknown actor: ${performer}`);
      ep.motions ??= [];
      data.id = availableId(data.id,new Set(ep.motions.map(m => m.id)),160);
      ep.motions.push(data);
      if (assign) (line.performances ??= {})[performer] = data.id;
      break;
    }
    case 'character': {
      const scene = getScene(sceneId ?? line.sceneId);
      const used = new Set(actorIds);
      for (const s of scenes) for (const prop of s.props) used.add(prop.id);
      data.id = availableId(data.id,used);
      actors.push(data);
      scene.placements.push({actorId:data.id,x:640,y:590});
      break;
    }
    case 'prop': {
      const scene = getScene(sceneId ?? line.sceneId);
      data.id = availableId(data.id,new Set([...actorIds,...scene.props.map(p => p.id)]));
      resolveOwner(data);
      scene.props.push(data);
      break;
    }
    case 'scene': {
      data.id = availableId(data.id,new Set(scenes.map(s => s.id)));
      data.placements = (data.placements || []).filter(p => actorIds.has(p.actorId));
      data.props ??= [];
      // Reserve *all* incoming prop IDs before renaming any actor collisions.
      const used = new Set([...actorIds,...data.props.map(p => p.id)]);
      for (const prop of data.props) {
        if (actorIds.has(prop.id)) {
          prop.id = availableId(prop.id,used);
          used.add(prop.id);
        }
        resolveOwner(prop);
      }
      scenes.push(data);
      line.sceneId = data.id;
      if (line.focus) line.focus = localFocus(line.focus,data);
      break;
    }
    case 'camera':
      delete line.camera;
      line.shot = data.shot || 'auto';
      line.zoom = data.zoom ?? 1;
      line.focus = localFocus(data.focus || [],getScene(line.sceneId));
      break;
    case 'graphics': ep.cues = data.cues; break;
    case 'episode': break;
    default: throw Error(`Unsupported library type: ${item.type}`);
  }
  ep.resources ??= [];
  if (!ep.resources.some(p => p.id === pin.id && p.version === pin.version)) ep.resources.push(pin);
  return syncStage(ep);
}
