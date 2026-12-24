// Local copy of a live production. /live snapshots are the truth; SSE events are
// folded on top so the page moves between fetches; edits you just made sit on top
// of both until the server answers. Pure functions, no DOM: used by the page,
// the build replay and the tests.

export const LAYERS = ['script', 'blocking', 'animation', 'camera', 'sound', 'graphics'];
export const LAYER_LABELS = { script: 'Script', blocking: 'Blocking', animation: 'Animation', camera: 'Camera', sound: 'Sound', graphics: 'Graphics' };
export const DEPARTMENTS = [
  { id: 'direction', label: 'Direction' }, { id: 'writing', label: 'Writing' }, { id: 'art', label: 'Art and cast' },
  { id: 'animation', label: 'Animation' }, { id: 'camera', label: 'Camera' }, { id: 'sound', label: 'Sound' },
  { id: 'graphics', label: 'Graphics' }, { id: 'review', label: 'Cut and review' },
];
const BY_ROLE = {
  executive_director: 'direction', showrunner: 'direction', blocking_director: 'direction',
  head_writer: 'writing', script_editor: 'writing', comedy_writer: 'writing', dialogue_editor: 'writing', story_editor: 'writing', pacing_editor: 'writing', genre_specialist: 'writing',
  casting_director: 'art', art_director: 'art', asset_director: 'art', set_designer: 'art', prop_artist: 'art',
  animator: 'animation', cinematographer: 'camera', sound_designer: 'sound', graphics_designer: 'graphics',
};
const BY_DEPARTMENT = { direction: 'direction', executive: 'direction', writing: 'writing', art: 'art', cast: 'art', animation: 'animation', camera: 'camera', audio: 'sound', sound: 'sound', graphics: 'graphics' };
const LAYER_BY_ROLE = { head_writer: 'script', blocking_director: 'blocking', animator: 'animation', cinematographer: 'camera', sound_designer: 'sound', graphics_designer: 'graphics' };

export const departmentOf = task => BY_ROLE[task?.role] || BY_DEPARTMENT[String(task?.department || '').toLowerCase()] || 'review';
export const layerOf = task => task?.layer || (task?.sceneId ? LAYER_BY_ROLE[task?.role] : null) || null;
export const roleLabel = role => {
  const text = String(role || 'specialist').replace(/_/g, ' ');
  return text === 'human' ? 'You' : text[0].toUpperCase() + text.slice(1);
};
export const eventTime = event => Date.parse(event?.ts || event?.timestamp || event?.at || '') || 0;
const DONE = new Set(['completed', 'done']);
export const isDone = task => DONE.has(task?.status);
export const isActive = status => ['running', 'revising'].includes(status);
export const isOver = status => ['completed', 'cancelled', 'failed'].includes(status);

export function createModel() {
  return { live: null, events: [], seqs: new Set(), maxSeq: 0, offset: null, optimistic: new Map(), nextLocal: 1, landed: new Map() };
}

// Events the snapshot has not seen yet are folded back over it, so a slow /live
// response never makes the page step backwards.
export function setLive(model, live) {
  if (!live) return;
  const held = model.live;
  // A response that left the server before your last edit must not undo it on screen.
  if (held?.productionId === live.productionId && (live.rev || 0) < (held.rev || 0) && (live.cursor || 0) < (held.cursor || 0)) return;
  const next = structuredClone(live);
  const from = Number(live.cursor) || 0;
  if (from) for (const event of model.events) if (event.seq > from) foldEvent(next, event);
  model.live = next;
  showLanded(next, model.landed);
}

// Which layers have been on screen at least once. A layer that is being redone
// reads as "working", and without this its scene would look unmade again.
function noteLanded(landed, events, tasks = []) {
  for (const event of events) {
    if (event.type !== 'scene.updated' && event.type !== 'task.completed') continue;
    const m = event.metrics || {}, task = tasks.find(t => t.taskId === event.taskId), sceneId = m.sceneId || event.sceneId || task?.sceneId, layer = m.layer || layerOf(task);
    if (!sceneId || !layer) continue;
    if (!landed.has(sceneId)) landed.set(sceneId, new Set());
    landed.get(sceneId).add(layer);
  }
  return landed;
}
function showLanded(live, landed) { for (const scene of live.scenes || []) scene.landed = [...landed.get(scene.sceneId) || []]; }

export function addEvents(model, events) {
  const fresh = [];
  for (const event of events) {
    const seq = Number(event?.seq) || 0;
    if (!seq || model.seqs.has(seq)) continue;
    model.seqs.add(seq);
    fresh.push(event);
  }
  if (!fresh.length) return fresh;
  const inOrder = fresh[0].seq > model.maxSeq && fresh.every((e, i) => !i || e.seq > fresh[i - 1].seq);
  model.events.push(...fresh);
  if (!inOrder) model.events.sort((a, b) => a.seq - b.seq);
  model.maxSeq = Math.max(model.maxSeq, ...fresh.map(e => e.seq));
  noteLanded(model.landed, fresh, model.live?.tasks);
  if (model.live) {
    showLanded(model.live, model.landed);
    const seen = Number(model.live.cursor) || 0;
    for (const event of fresh) if (event.seq > seen) foldEvent(model.live, event);
  }
  return fresh;
}

export function foldEvent(live, event) {
  const m = event.metrics || {}, at = event.ts || event.timestamp || null;
  const sceneId = event.sceneId || m.sceneId || null;
  const taskId = event.taskId || m.taskId;
  const task = taskId ? live.tasks?.find(t => t.taskId === taskId) : null;
  const scene = live.scenes?.find(s => s.sceneId === (sceneId || task?.sceneId));
  const layer = m.layer || layerOf(task);
  const setLayer = value => { if (scene?.layers && layer && scene.layers[layer] !== 'locked') scene.layers[layer] = value; };
  switch (event.type) {
    case 'task.started':
      if (task) { Object.assign(task, { status: 'running', startedAt: at, endedAt: null, durationMs: null, error: null }); setLayer('working'); }
      break;
    case 'task.progress': if (task && m.excerpt) task.excerpt = m.excerpt; break;
    case 'task.completed':
      if (task) {
        Object.assign(task, { status: 'completed', endedAt: at, durationMs: event.durationMs ?? (Date.parse(at) - Date.parse(task.startedAt) || null) });
        if (m.excerpt) task.excerpt = m.excerpt;
        setLayer('done');
      }
      break;
    case 'task.failed': if (task) Object.assign(task, { status: 'failed', endedAt: at, error: event.summary || 'failed' }); break;
    case 'task.retrying': if (task) task.status = 'retrying'; break;
    case 'task.cancelled': if (task) Object.assign(task, { status: 'cancelled', endedAt: at }); break;
    case 'task.invalidated':
      if (task) { task.status = 'pending'; if (scene?.layers?.[layer] === 'done' || scene?.layers?.[layer] === 'working') setLayer('stale'); }
      break;
    case 'scene.updated':
      if (scene) {
        scene.rev = Math.max(scene.rev || 0, Number(m.rev) || 0);
        if (scene.layers?.[layer] === 'none' || scene.layers?.[layer] === 'working') setLayer('done');
        if (scene.status === 'empty') scene.status = 'building';
      }
      break;
    case 'scene.preview_ready': if (scene && scene.status !== 'approved') scene.status = 'preview'; break;
    case 'scene.approved': if (scene) scene.status = 'approved'; break;
    case 'episode.updated': live.episodeRev = Math.max(live.episodeRev || 0, Number(m.rev) || 0); live.episodeReady = true; break;
    case 'production.started': case 'production.resumed': live.status = 'running'; break;
    case 'production.paused': live.status = 'paused'; break;
    case 'production.completed': live.status = 'completed'; live.progress = 1; break;
    case 'production.cancelled': live.status = 'cancelled'; break;
    case 'production.failed': live.status = 'failed'; break;
    case 'edit.applied': case 'edit.failed': {
      const edit = live.edits?.find(e => e.editId === m.editId);
      if (edit) edit.status = event.type === 'edit.failed' ? 'failed' : edit.status === 'queued' ? 'applying' : edit.status;
      break;
    }
    default:
  }
  if (/^task\./.test(event.type) && live.tasks?.length) {
    if (live.concurrency) live.concurrency.running = live.tasks.filter(t => t.status === 'running').length;
  }
  live.cursor = Math.max(live.cursor || 0, event.seq || 0);
  return live;
}

/* ------------------------------------------------------------- optimistic edits */
export function applyEdit(scenes, body, cast = []) {
  const scene = scenes.find(s => s.sceneId === body.sceneId);
  if (!scene) return scenes;
  const lines = scene.lines, at = lines.findIndex(l => l.lineId === body.lineId), line = lines[at];
  const named = id => cast.find(c => c.id === id)?.name || '';
  switch (body.action) {
    case 'edit_line':
      if (!line) break;
      if (body.text !== undefined) line.text = body.text;
      if (body.duration !== undefined) line.duration = body.duration;
      if (body.actorId !== undefined) { line.actorId = body.actorId; line.speaker = named(body.actorId) || line.speaker; }
      line.pending = true;
      break;
    case 'add_line': {
      const after = body.afterLineId ? lines.findIndex(l => l.lineId === body.afterLineId) : lines.length - 1;
      lines.splice(after + 1, 0, { lineId: body.localId || 'new-line', actorId: body.actorId ?? null, speaker: named(body.actorId), text: body.text || '', duration: body.duration || 3, silent: false, pending: true });
      break;
    }
    case 'delete_line': if (line) line.removing = line.pending = true; break;
    case 'move_line': if (line) { lines.splice(at, 1); lines.splice(body.to, 0, line); line.pending = true; } break;
    case 'rewrite_line': if (line) line.pending = line.rewriting = true; break;
    case 'lock_scene': scene.locked = scene.pendingLock = true; break;
    case 'unlock_scene': scene.locked = false; scene.pendingLock = true; break;
    case 'lock_layer': scene.layers[body.layer] = 'locked'; break;
    case 'unlock_layer': scene.layers[body.layer] = 'done'; break;
    case 'redo_layer': scene.layers[body.layer] = 'stale'; break;
    case 'set_cue': if (Number.isInteger(body.cueIndex)) scene.cues[body.cueIndex] = { ...body.cue, pending: true }; else scene.cues.push({ ...body.cue, pending: true }); break;
    case 'remove_cue': if (scene.cues[body.cueIndex]) scene.cues[body.cueIndex] = { ...scene.cues[body.cueIndex], pending: true, removing: true }; break;
    default:
  }
  return scenes;
}
export function beginEdit(model, body) {
  const id = `local-${model.nextLocal++}`;
  model.optimistic.set(id, body.action === 'add_line' ? { ...body, localId: id } : body);
  return id;
}
export const endEdit = (model, id) => model.optimistic.delete(id);
export function viewOf(model) {
  if (!model.live) return null;
  if (!model.optimistic.size) return model.live;
  const scenes = structuredClone(model.live.scenes || []);
  for (const body of model.optimistic.values()) applyEdit(scenes, body, model.live.cast);
  return { ...model.live, scenes };
}

/* ------------------------------------------------------------- what a scene looks like */
// empty -> sketch (script only) -> staged (blocked) -> finished (moving, shot and cut)
export function pictureState(scene) {
  if (!scene?.lines?.length) return 'empty';
  const landed = l => ['done', 'stale', 'locked'].includes(scene.layers?.[l]) || scene.landed?.includes(l);
  if (['preview', 'approved'].includes(scene.status) || landed('animation') && landed('camera')) return 'finished';
  if (landed('blocking') || landed('animation') || landed('camera') || scene.status === 'stale') return 'staged';
  return 'sketch';
}

/* ------------------------------------------------------------- replay */
// Rebuilds the state of the floor after the first `count` journal events. Lines
// and pictures come from the finished production: the journal records when work
// landed, not every past draft.
export function replayAt(live, events, count) {
  const state = structuredClone(live);
  state.status = 'running'; state.cursor = 0; state.edits = []; state.progress = 0;
  for (const task of state.tasks) Object.assign(task, { status: 'pending', startedAt: null, endedAt: null, durationMs: null, error: null });
  const words = new Map();
  for (const scene of state.scenes) {
    words.set(scene.sceneId, scene.lines);
    Object.assign(scene, { status: 'empty', rev: 0, locked: false, canUndo: false, lines: [], layers: Object.fromEntries(LAYERS.map(l => [l, 'none'])) });
  }
  const perScene = state.tasks.some(t => t.sceneId && layerOf(t) === 'script');
  const used = events.slice(0, count);
  for (const event of used) {
    foldEvent(state, event);
    const m = event.metrics || {};
    const wrote = event.type === 'task.completed' && event.role === 'head_writer' && !perScene;
    for (const scene of state.scenes) if (wrote || scene.layers.script === 'done') {
      scene.layers.script = 'done'; if (scene.status === 'empty') scene.status = 'building';
      scene.lines = words.get(scene.sceneId);
    }
  }
  showLanded(state, noteLanded(new Map(), used, state.tasks));
  const work = state.tasks.filter(t => t.status !== 'cancelled');
  state.progress = work.length ? work.filter(isDone).length / work.length : 0;
  return state;
}
