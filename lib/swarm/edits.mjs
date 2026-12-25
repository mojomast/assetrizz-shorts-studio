// Granular human edits. planEdit checks a command and says exactly what it
// changes and what has to run again; it does not schedule anything itself.
import * as graphics from '../graphics.mjs';
import { lineSeconds } from './demo-content.mjs';
import { LAYERS, MAX_CONCURRENCY } from './plan.mjs';
import {
  MAX_LINE_CHARS, copy, hasLayer, isLocked, linesOf, newLineId, pinShots, readLayer, revertLines, sceneSeconds, sceneState, setLines, speakerOf, writeLayer,
} from './scene-doc.mjs';

export const EDIT_ACTIONS = Object.freeze([
  'edit_line', 'add_line', 'delete_line', 'move_line', 'rewrite_line', 'note_scene', 'redo_layer', 'lock_layer', 'unlock_layer',
  'lock_scene', 'unlock_scene', 'set_cue', 'remove_cue', 'undo', 'prioritize_scene', 'set_concurrency',
]);

const refuse = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const clean = (value, max = 1000) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const names = { script: 'script', blocking: 'blocking', animation: 'animation', camera: 'camera', sound: 'sound', graphics: 'graphics' };
const VISUAL = new Set(['blocking', 'animation', 'camera', 'graphics']);

/** Layers built on top of a layer, in order. */
export const BUILT_ON = Object.freeze({
  script: ['animation', 'camera', 'graphics'], blocking: ['animation', 'camera'], animation: [], camera: [], sound: [], graphics: [],
});

export function layerFromNote(text) {
  const low = String(text).toLowerCase();
  if (/\b(camera|zoom|shot|angle|close-?up|wide|framing|pan)\b/.test(low)) return 'camera';
  if (/\b(music|sound|ambien\w*|noise|quiet(er)? background|sfx|score)\b/.test(low)) return 'sound';
  if (/\b(lower third|title card|caption|overlay|graphic\w*|ticker|chyron|credits?)\b/.test(low)) return 'graphics';
  if (/\b(stand|sit|move (him|her|them|the actors)|closer together|further apart|block\w*|stage (left|right)|swap places)\b/.test(low)) return 'blocking';
  if (/\b(gesture\w*|wave|posture|animat\w*|body language|reaction shots?)\b/.test(low)) return 'animation';
  return 'script';
}

export function planEdit(production, command = {}) {
  const action = String(command.action || '');
  const characters = production.bible?.characters || [];
  if (action === 'set_concurrency') {
    const n = Number(command.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_CONCURRENCY) refuse(`n must be a whole number from 1 to ${MAX_CONCURRENCY}`);
    return { action, sceneId: null, summary: `Up to ${n} at once`, concurrency: n };
  }

  const sceneId = String(command.sceneId || '');
  if (!sceneId) refuse('sceneId is required');
  if (!Object.hasOwn(production.sceneRevisions || {}, sceneId)) refuse(`There is no scene ${clean(sceneId, 40)}`);
  const number = Number(sceneId.replace(/\D/g, '')) || sceneId;
  const scene = sceneState(production, sceneId);
  const lines = linesOf(production, sceneId);
  const base = { action, sceneId, layers: [], reviews: false };
  const written = () => { if (!lines.length) refuse(`Scene ${number} has not been written yet`); };
  const layerOf = () => {
    if (!LAYERS.includes(command.layer)) refuse(`layer must be one of ${LAYERS.join(', ')}`);
    return command.layer;
  };
  const open = layer => {
    if (isLocked(production, sceneId)) refuse(`Scene ${number} is locked. Unlock it to make changes.`, 409);
    if (layer && isLocked(production, sceneId, layer)) refuse(`The ${names[layer]} of scene ${number} is locked. Unlock it to make changes.`, 409);
  };
  const instruction = () => {
    const text = clean(command.instruction, 1000);
    if (!text) refuse('instruction is required');
    return text;
  };

  if (action === 'prioritize_scene') return { ...base, summary: `Scene ${number} goes first`, prioritize: true };
  if (action === 'unlock_scene') return { ...base, summary: `Unlocked scene ${number}`, unlock: LAYERS };
  if (action === 'lock_scene') { written(); return { ...base, summary: `Locked scene ${number}`, lock: LAYERS }; }

  if (action === 'lock_layer' || action === 'unlock_layer') {
    const layer = layerOf();
    if (isLocked(production, sceneId)) refuse(`Scene ${number} is locked. Unlock it to make changes.`, 409);
    if (action === 'unlock_layer') return { ...base, layer, summary: `Unlocked the ${names[layer]} of scene ${number}`, unlock: [layer] };
    if (!hasLayer(production, sceneId, layer)) refuse(`The ${names[layer]} of scene ${number} is not made yet, so there is nothing to lock`);
    return { ...base, layer, summary: `Locked the ${names[layer]} of scene ${number}`, lock: [layer] };
  }

  if (action === 'undo') {
    open();
    if (!scene.undo.length) refuse(`There is nothing to undo in scene ${number}`);
    const last = scene.undo[scene.undo.length - 1];
    for (const layer of Object.keys(last.layers)) open(layer);
    return { ...base, summary: `Undid: ${last.summary}`, undo: last, reviews: Object.keys(last.layers).some(layer => VISUAL.has(layer)) };
  }

  if (action === 'redo_layer' || action === 'note_scene') {
    const note = action === 'note_scene' ? instruction() : null;
    const layer = action === 'redo_layer' || command.layer != null ? layerOf() : layerFromNote(note);
    open(layer);
    written();
    return {
      ...base, layer, note, redo: layer, layers: BUILT_ON[layer].filter(item => !isLocked(production, sceneId, item)),
      reviews: layer !== 'sound', summary: note ? `Note on scene ${number}: ${clean(note, 90)}` : `Redo the ${names[layer]} of scene ${number}`,
    };
  }

  if (/_line$/.test(action)) {
    open('script');
    written();
    const at = lines.findIndex(line => line.turnId === command.lineId);
    const line = lines[at];
    if (action !== 'add_line' && !line) refuse(command.lineId ? 'That line is no longer in the scene' : 'lineId is required');
    const speaker = () => {
      if (command.actorId === undefined) return undefined;
      if (command.actorId === null) return null;
      const who = characters.find(c => c.id === command.actorId);
      if (!who) refuse(`${clean(command.actorId, 40) || 'That person'} is not in the cast`);
      return who.id;
    };
    const wording = () => {
      const text = String(command.text ?? '').replace(/\s+/g, ' ').trim();
      if (!text) refuse('text is required. To remove a line, delete it.');
      if (text.length > MAX_LINE_CHARS) refuse(`A line can be up to ${MAX_LINE_CHARS} characters. This one has ${text.length}.`);
      return text;
    };
    const seconds = () => {
      const n = Number(command.duration);
      if (command.duration === null || !Number.isFinite(n) || n < 1 || n > 30) refuse('duration must be from 1 to 30 seconds');
      return Math.round(n * 100) / 100;
    };
    const mark = { human: true, protected: true, authorProvenance: 'human' };

    if (action === 'edit_line') {
      const actorId = speaker();
      const change = {};
      if (command.text !== undefined) change.text = wording();
      if (command.duration !== undefined) Object.assign(change, { duration: seconds(), timed: true });
      else if (change.text && !line.timed) change.duration = lineSeconds(change.text);
      if (actorId !== undefined) change.speaker = actorId;
      if (!Object.keys(change).length) refuse('Nothing to change: send text, duration or actorId');
      return {
        ...base, exact: true, summary: `Changed line ${at + 1} of scene ${number}`, touches: actorId === undefined ? ['script'] : ['script', 'camera'],
        apply() {
          const next = { ...line, ...change, ...mark };
          if (change.text) { delete next.silent; delete next.kind; }
          if (actorId !== undefined) {
            pinShots(production, sceneId);
            const shot = scene.cameraPlan?.shots?.find(item => item.lineId === line.turnId);
            if (shot?.focus?.length) shot.focus = actorId ? [actorId] : [];
          }
          setLines(production, sceneId, lines.map(item => (item === line ? next : item)));
        },
      };
    }
    if (action === 'add_line') {
      const actorId = speaker();
      const text = wording();
      const duration = command.duration === undefined ? lineSeconds(text) : seconds();
      let after = lines.length - 1;
      if (command.afterLineId) {
        after = lines.findIndex(item => item.turnId === command.afterLineId);
        if (after < 0) refuse('The line to add after is no longer in the scene');
      } else if (command.afterLineId === null) after = -1;
      const lineId = newLineId([...lines, ...(scene.retired || []).map(turnId => ({ turnId }))], sceneId);
      const who = actorId === undefined ? speakerOf(lines[after]?.speaker, characters)?.id ?? characters[0]?.id ?? null : actorId;
      return {
        ...base, exact: true, lineId, layers: ['animation', 'camera'].filter(item => !isLocked(production, sceneId, item)), reviews: true, touches: ['script'],
        summary: `Added a line to scene ${number}`,
        apply() {
          pinShots(production, sceneId);
          const next = [...lines];
          next.splice(after + 1, 0, { turnId: lineId, speaker: who, text, duration, timed: command.duration !== undefined, ...mark });
          setLines(production, sceneId, next);
        },
      };
    }
    if (action === 'delete_line') {
      if (lines.length < 2) refuse('A scene needs at least one line');
      return {
        ...base, exact: true, touches: ['script'], summary: `Removed line ${at + 1} of scene ${number}`,
        apply() {
          pinShots(production, sceneId);
          scene.retired = [...(scene.retired || []), line.turnId].slice(-60);
          setLines(production, sceneId, lines.filter(item => item !== line));
        },
      };
    }
    if (action === 'move_line') {
      const rest = lines.filter(item => item !== line);
      let to = Number(command.to);
      if (command.to === undefined || command.to === null) {
        if (command.afterLineId === undefined) refuse('Say where to move the line: to or afterLineId');
        to = command.afterLineId === null ? 0 : rest.findIndex(item => item.turnId === command.afterLineId) + 1;
        if (command.afterLineId !== null && !to) refuse('The line to move after is no longer in the scene');
      }
      if (!Number.isInteger(to) || to < 0 || to >= lines.length) refuse(`to must be a whole number from 0 to ${lines.length - 1}`);
      return {
        ...base, exact: true, touches: ['script'], summary: `Moved line ${at + 1} of scene ${number}`,
        apply() {
          pinShots(production, sceneId);
          rest.splice(to, 0, { ...line, placed: true });
          setLines(production, sceneId, rest);
        },
      };
    }
    if (action === 'rewrite_line') {
      const note = instruction();
      if (line.silent && !line.text) refuse('A silent beat has no words to rewrite');
      return {
        ...base, lineId: line.turnId, note, touches: ['script'], summary: `Rewrite line ${at + 1} of scene ${number}: ${clean(note, 80)}`,
        rewrite: { lineId: line.turnId, line: { turnId: line.turnId, speaker: line.speaker, text: line.text, duration: line.duration }, instruction: note },
      };
    }
  }

  if (action === 'set_cue' || action === 'remove_cue') {
    open('graphics');
    written();
    const cues = scene.graphics?.cues || [];
    const index = command.cueIndex;
    const chosen = index !== undefined && index !== null;
    if ((chosen || action === 'remove_cue') && (!Number.isInteger(index) || !cues[index])) refuse(chosen ? 'That overlay is no longer in the scene' : 'cueIndex is required');
    let cue = null;
    if (action === 'set_cue') {
      if (!command.cue || typeof command.cue !== 'object' || Array.isArray(command.cue)) refuse('cue is required');
      try { cue = graphics.normalizeCues([command.cue])[0]; } catch (error) { refuse(String(error.message || error).replace(/^Cue 1: /, 'Overlay: ')); }
      const length = sceneSeconds(lines);
      if (cue.start >= length) refuse(`Overlay: start must be before the scene ends at ${length} seconds`);
    }
    return {
      ...base, exact: true, touches: ['graphics'],
      summary: cue ? `${chosen ? 'Changed' : 'Added'} the ${cue.type} overlay in scene ${number}` : `Removed the ${cues[index].type} overlay from scene ${number}`,
      apply() {
        const next = [...cues];
        const previous = chosen ? cues[index] : null;
        if (cue) next.splice(chosen ? index : next.length, chosen ? 1 : 0, { ...cue, human: true });
        else next.splice(index, 1);
        scene.graphics = {
          ...(scene.graphics || {}), cues: next,
          ...(previous && !previous.human ? { removed: [...(scene.graphics?.removed || []), `${previous.type}|${previous.title}`].slice(-40) } : {}),
        };
        scene.done.graphics = true;
      },
    };
  }
  refuse(`Unknown action ${clean(action, 40)}`);
}

/** Model overlays, minus anything a person removed, plus everything a person placed. */
export function mergeCues(existing = {}, incoming = []) {
  const human = (existing.cues || []).filter(cue => cue.human);
  const gone = new Set(existing.removed || []);
  const fresh = incoming.filter(cue => cue && !gone.has(`${cue.type}|${cue.title}`)
    && !human.some(mine => mine.type === cue.type && mine.start < cue.start + cue.duration && cue.start < mine.start + mine.duration));
  return [...human, ...fresh].sort((a, b) => a.start - b.start);
}

export function rememberForUndo(production, plan, editId) {
  const layers = {};
  const kept = new Set([...(plan.touches || []), ...(plan.redo ? [plan.redo] : []), ...(plan.layers || [])]);
  const scene = sceneState(production, plan.sceneId);
  for (const layer of kept) {
    layers[layer] = {
      before: readLayer(production, plan.sceneId, layer),
      had: hasLayer(production, plan.sceneId, layer),
      stale: scene.stale.includes(layer),
    };
  }
  const entry = { editId, action: plan.action, summary: plan.summary, layers };
  scene.undo = [...scene.undo, entry].slice(-20);
  return entry;
}

/** Record what an edit produced, so undo can tell its own changes from later ones. */
export function noteOutcome(production, sceneId, editId, layer) {
  const entry = production.scenes[sceneId]?.undo?.find(item => item.editId === editId);
  if (entry?.layers[layer]) entry.layers[layer].after = readLayer(production, sceneId, layer);
}

/** Put a scene back as it was before one edit. Returns the layers to build again. */
export function applyUndo(production, sceneId, entry) {
  const scene = sceneState(production, sceneId);
  scene.undo = scene.undo.filter(item => item !== entry);
  const rebuild = [];
  for (const [layer, saved] of Object.entries(entry.layers)) {
    if (layer === 'script') {
      if (saved.after) setLines(production, sceneId, revertLines(linesOf(production, sceneId), saved.before, saved.after));
      continue;
    }
    if (layer === 'graphics' && saved.after && entry.action.endsWith('_cue')) {
      const key = cue => JSON.stringify(cue);
      const was = saved.before.graphics?.cues || [];
      const mine = new Set((saved.after.graphics?.cues || []).map(key));
      const old = new Set(was.map(key));
      const now = scene.graphics?.cues || [];
      scene.graphics = {
        ...(scene.graphics || {}), removed: saved.before.graphics?.removed || [],
        cues: [...now.filter(cue => old.has(key(cue)) || !mine.has(key(cue))), ...was.filter(cue => !now.some(row => key(row) === key(cue)))].sort((a, b) => a.start - b.start),
      };
      continue;
    }
    if (saved.had) writeLayer(production, sceneId, layer, saved.before);
    if (saved.had && !saved.stale) scene.stale = scene.stale.filter(item => item !== layer);
    else rebuild.push(layer);
  }
  return rebuild;
}

export { copy };
