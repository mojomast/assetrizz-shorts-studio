import { syncStage } from './stage.mjs';
import { MAX_CAST, errorWith, makeId } from './conversation-contract.mjs';
import { selectCastRig, auditionCast } from './conv-cast.mjs';

function check(ok, message) {
  if (!ok) throw errorWith(422, 'invalid_cast_edit', message);
}

// Work on copies: callers validate the resulting network episode before commit.
export function editSceneCast(project, {action, actorId, sceneId, name, base}, catalog) {
  const {episode, creative} = structuredClone({episode:project.episode, creative:project.creative});
  const scene = episode?.stage?.scenes.find(s => s.id === sceneId);
  check(scene, 'Select a saved scene first.');
  const actors = episode.stage.actors;
  const characters = creative.characters;
  const add = action === 'add';
  const membership = add || action === 'enter' || action === 'leave';
  check(membership || action === 'update' || action === 'recast', 'Unknown cast action.');
  let actor = actors.find(a => a.id === actorId);
  if (add) {
    check(actors.length < MAX_CAST, `This production already has ${MAX_CAST} characters.`);
    actor = {id:makeId('actor'), characterId:makeId('char')};
  }
  check(actor, 'This character is no longer in the cast.');
  let character = characters.find(c => c.actorId === actor.id || c.id === actor.characterId || c.id === actor.id);
  if (add) {
    character = {id:actor.characterId, actorId:actor.id, role:'Supporting'};
    actors.push(actor);
    characters.push(character);
  }
  check(character, 'Use Stage to edit this imported actor.');
  const protectedIds = project.protected?.characters || [];
  const lockedScenes = project.protected?.scenes || [];
  check(!protectedIds.includes(character.id) && !protectedIds.includes(actor.id), 'This character is protected.');
  check(!lockedScenes.includes(sceneId) && (membership || !episode.stage.scenes.some(s => lockedScenes.includes(s.id) && s.placements.some(p=>p.actorId===actor.id))), 'This would change a protected scene.');
  if (add || action === 'update') {
    check(typeof name === 'string' && name.trim() && name.trim().length <= 48, 'Enter a character name up to 48 characters.');
    check(!actors.some(a=>a!==actor && a.name.toLowerCase()===name.trim().toLowerCase()), 'Choose a distinct character name.');
    actor.name = character.name = name.trim();
    if (add || base !== undefined) {
      const stock = catalog?.characters?.find(c => c.available !== false && c.id === base);
      check(stock, 'Choose a stock character available in this library.');
      actor.rig = character.rig = {base:stock.id, fullBody:true};
      character.appearanceNotes = [`Stock character · ${stock.name || stock.id}`];
    }
    delete character.card;
  }
  if (action === 'recast') {
    const brief = {
      ...character,
      name: typeof name === 'string' && name.trim() ? name.trim() : character.name,
      description: typeof base === 'string' && !catalog?.characters?.some(c => c.id === base)
        ? base
        : (character.description ?? character.appearance ?? character.role ?? ''),
      appearance: typeof base === 'string' && !catalog?.characters?.some(c => c.id === base) ? base : character.appearance,
    };
    if (typeof name === 'string' && name.trim()) actor.name = character.name = name.trim();
    const stock = catalog?.characters?.find(c => c.available !== false && c.id === base);
    const rig = stock ? {base: stock.id, fullBody: true} : selectCastRig({...brief, rig: null}, catalog, {varyFlip: false, seed: character.id});
    check(rig?.base, 'No matching stock character is available for that recast.');
    actor.rig = character.rig = rig;
    const shortlist = auditionCast(brief, catalog, {limit: 4, seed: character.id});
    character.appearanceNotes = [`Recast · ${rig.base}`, ...shortlist.map(item => `Audition: ${item.name} (${item.base})`)];
    character.audition = shortlist;
    delete character.card;
  }
  if (membership) {
    const index = scene.placements.findIndex(p=>p.actorId===actor.id);
    if (action === 'leave') {
      check(index >= 0, 'This character is already off stage.');
      check(!episode.lines.some(l=>l.sceneId===scene.id && l.actorId===actor.id), 'This character speaks here. Reassign their lines in Stage first.');
      check(!scene.props.some(p=>p.ownerId===actor.id), 'Reassign the character’s props in Stage first.');
      check(!scene.placements[index].path?.length, 'This character has animated blocking. Edit their path in Stage first.');
      scene.placements.splice(index,1);
    } else {
      check(index < 0, 'This character is already on stage.');
      const xs = [640,220,1060,420,860,120,1160,530,750];
      const distance = x => Math.min(...scene.placements.map(p=>Math.abs(p.x-x)), 1000);
      xs.sort((a,b)=>distance(b)-distance(a));
      scene.placements.push({actorId:actor.id,x:xs[0],y:560,scale:scene.placements.length>=4 ? 0.72 : 0.86});
    }
    const cast = scene.placements.map(p=>characters.find(c=>c.actorId===p.actorId || c.id===p.actorId)?.id ?? p.actorId);
    for (const source of [creative.screenplay,creative.outline]) {
      const sc = source?.scenes?.find(s=>s.id===scene.id);
      if (sc) sc.cast = [...cast];
    }
    creative.sceneDirections ??= {};
    const direction = creative.sceneDirections[scene.id] ??= {};
    direction.placements = structuredClone(scene.placements);
  }
  return {episode:syncStage(episode),creative,actorId:actor.id,label:`${({add:'Cast',enter:'Added',leave:'Removed',update:'Updated',recast:'Recast'})[action]} ${actor.name}${membership ? ` · ${scene.name}` : ''}`};
}
