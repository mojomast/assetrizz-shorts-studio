// The scene editor. Every control sends one small edit; drafts live here, so no
// snapshot can overwrite words that are still being typed.
import { LAYERS, LAYER_LABELS, layerOf, roleLabel } from './model.mjs';
import { $, attr, glyph, h, iconButton, keyed, show, text } from './dom.mjs';
import { createCueEditor } from './cues.mjs';

const STATE_LABELS = { none: 'Not started', working: 'Working', done: 'Done', stale: 'Redoing', locked: 'Locked' };
const QUICK = [['Funnier', 'Make it funnier, same meaning.'], ['Shorter', 'Make it shorter.'], ['Warmer', 'Make it warmer.'], ['Tenser', 'Add tension.'], ['Plainer', 'Say it in plainer words.']];
export const secondsFor = words => Math.max(1.5, Math.min(30, Math.round((words.trim().split(/\s+/).length / 2.6 + .8) * 10) / 10));

export function createEditor(root, { send, seekLine, previewCue, target }) {
  const drafts = new Map(), problems = new Map();
  let scene = null, view = null, line = null, layer = null, adding = false, rewriting = null;

  const title = h('h2', { id: 'obsEditorTitle' }), meta = h('p', { class: 'obs-quiet' });
  const lock = h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', id: 'obsLockSceneBtn', onclick: () => toggleLock() }, glyph('lock'), h('span', {}, 'Lock scene'));
  const undo = h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', id: 'obsUndoBtn', onclick: () => undoScene() }, glyph('undo'), h('span', {}, 'Undo'));
  const first = h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => send({ action: 'prioritize_scene', sceneId: scene.sceneId }) }, 'Do this scene first');
  const layerRow = h('div', { class: 'obs-layers', role: 'group', 'aria-label': 'Scene layers' });
  const layerTools = h('div', { class: 'obs-layer-tools', hidden: true });
  const lines = h('ol', { class: 'obs-lines' });
  const addButton = h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', id: 'obsAddLineBtn', onclick: () => openAdd() }, glyph('plus'), h('span', {}, 'Add a line'));
  const addForm = makeAddForm();
  const cueBox = createCueEditor({ send, previewCue });
  const lockedNote = h('p', { class: 'obs-locked-note', hidden: true }, 'This scene is locked. The crew will not touch it and edits are off until you unlock it.');
  root.append(h('div', { class: 'obs-editor-head' }, h('div', {}, title, meta), h('div', { class: 'obs-row' }, lock, undo, first)), lockedNote, layerRow, layerTools,
    h('div', { class: 'obs-lines-head' }, h('h3', {}, 'Lines'), addButton), lines, addForm.node, cueBox.node);

  const cast = () => view?.cast || [];
  const key = id => `${scene?.sceneId}/${id}`;
  function speakerSelect(onchange) {
    return h('select', { class: 'obs-speaker', 'aria-label': 'Speaker', onchange });
  }
  function fillSpeakers(select, value) {
    const sign = cast().map(c => c.id + c.name).join() + (value ? '' : '-');
    if (select.__sign !== sign) { select.__sign = sign; select.replaceChildren(...(value ? [] : [h('option', { value: '' }, 'Narrator')]), ...cast().map(c => h('option', { value: c.id }, c.name))); }
    if (document.activeElement !== select) select.value = value || '';
  }
  function grow(area) { area.style.height = 'auto'; area.style.height = `${area.scrollHeight + 2}px`; }

  function makeLine(item) {
    const id = item.lineId;
    const words = h('button', { type: 'button', class: 'obs-line-text', onclick: () => { pick(id); if (!scene.locked) edit(id); } });
    const area = h('textarea', { class: 'obs-line-input', rows: 1, maxlength: 240, 'aria-label': 'Line text' });
    area.addEventListener('input', () => { drafts.set(key(id), area.value); grow(area); refresh(); });
    area.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); save(id); }
      else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(id); }
    });
    const who = speakerSelect(() => send({ action: 'edit_line', sceneId: scene.sceneId, lineId: id, actorId: who.value }, problem(id)));
    const time = h('input', { class: 'obs-seconds', type: 'number', min: 1, max: 30, step: .1, 'aria-label': 'Seconds on screen' });
    const saveTime = () => { const value = Number(time.value), now = scene.lines.find(l => l.lineId === id); if (now && Math.abs(value - now.duration) > .049) send({ action: 'edit_line', sceneId: scene.sceneId, lineId: id, duration: Math.round(value * 10) / 10 }, problem(id)); };
    time.addEventListener('change', saveTime);
    time.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); time.blur(); } });
    const nudge = by => { const now = scene.lines.find(l => l.lineId === id); const value = Math.max(1, Math.min(30, Math.round((now.duration + by) * 10) / 10)); if (value !== now.duration) send({ action: 'edit_line', sceneId: scene.sceneId, lineId: id, duration: value }, problem(id)); };
    const up = iconButton('chevron-down', 'Move line up', () => move(id, -1), { class: 'obs-icon obs-up' }), down = iconButton('chevron-down', 'Move line down', () => move(id, 1));
    const remove = iconButton('trash', 'Delete line', () => send({ action: 'delete_line', sceneId: scene.sceneId, lineId: id }, problem(id)));
    const ask = h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => { rewriting = rewriting === id ? null : id; refresh(); if (rewriting) free.focus(); } }, 'Rewrite this line…');
    const free = h('input', { class: 'rz-input', type: 'text', maxlength: 400, placeholder: 'Or say how it should change', 'aria-label': 'How should this line change?' });
    const rewrite = instruction => { if (!instruction.trim()) return; rewriting = null; free.value = ''; send({ action: 'rewrite_line', sceneId: scene.sceneId, lineId: id, instruction }, problem(id)); };
    free.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); rewrite(free.value); } else if (event.key === 'Escape') { event.stopPropagation(); rewriting = null; refresh(); words.focus(); } });
    const quick = h('div', { class: 'obs-quick', hidden: true }, QUICK.map(([label, instruction]) => h('button', { type: 'button', class: 'obs-chip', onclick: () => rewrite(instruction) }, label)), free);
    const actions = h('div', { class: 'obs-line-save', hidden: true }, h('button', { type: 'button', class: 'rz-btn rz-btn-primary rz-btn-sm', onclick: () => save(id) }, 'Save'), h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => cancel(id) }, 'Cancel'), h('span', { class: 'obs-quiet' }, 'Enter saves, Esc cancels'));
    const theirs = h('p', { class: 'obs-line-note', hidden: true }), error = h('p', { class: 'obs-line-error', role: 'alert', hidden: true });
    const name = h('span', { class: 'obs-line-name' }), length = h('span', { class: 'obs-line-length rz-num' });
    const tools = h('div', { class: 'obs-line-tools', hidden: true }, who,
      h('span', { class: 'obs-stepper' }, h('button', { type: 'button', 'aria-label': 'Half a second shorter', onclick: () => nudge(-.5) }, '−'), time, h('button', { type: 'button', 'aria-label': 'Half a second longer', onclick: () => nudge(.5) }, '+'), h('span', {}, 's')),
      up, down, remove, ask);
    const node = h('li', { class: 'obs-line', data: { lineId: id } }, h('div', { class: 'obs-line-main' }, name, h('div', { class: 'obs-line-words' }, words, area), length), actions, theirs, error, tools, quick);
    Object.assign(node, { __p: { words, area, who, time, up, down, remove, ask, quick, actions, theirs, error, name, length, tools, free } });
    return node;
  }
  function updateLine(node, item, i) {
    const p = node.__p, id = item.lineId, draft = drafts.get(key(id)), editing = draft !== undefined, chosen = line === id, off = scene.locked || !!item.removing || id.startsWith('local-');
    text(p.name, item.speaker || cast().find(c => c.id === item.actorId)?.name || 'Narrator'); text(p.length, `${Number(item.duration).toFixed(1)}s`);
    text(p.words, item.text || (item.silent ? 'Silent beat' : 'Empty line'));
    attr(p.words, 'aria-label', `${item.speaker || 'Narrator'}: ${item.text}. Edit`); p.words.disabled = off;
    show(p.words, !editing); show(p.area, editing); show(p.actions, editing);
    if (editing && p.area.value !== draft) p.area.value = draft;
    const before = node.__base;
    show(p.theirs, editing && before !== undefined && before !== item.text); if (!p.theirs.hidden) text(p.theirs, `The crew changed this line while you were typing: “${item.text}”. Saving keeps yours.`);
    const why = problems.get(key(id)); show(p.error, !!why); text(p.error, why || '');
    attr(node, 'data-selected', chosen ? 'yes' : null); attr(node, 'data-pending', item.rewriting ? 'rewriting' : item.removing ? 'removing' : item.pending ? 'saving' : null);
    show(p.tools, chosen && !scene.locked && !id.startsWith('local-')); show(p.quick, chosen && rewriting === id && !scene.locked); attr(p.ask, 'aria-expanded', String(rewriting === id));
    if (chosen) { fillSpeakers(p.who, item.actorId); if (document.activeElement !== p.time) p.time.value = Number(item.duration).toFixed(1); }
    p.up.disabled = i === 0; p.down.disabled = i === scene.lines.length - 1; p.remove.disabled = scene.lines.length < 2;
  }
  const problem = id => ({ failed: message => { problems.set(`${scene?.sceneId}/${id}`, message); refresh(); }, ok: () => problems.delete(`${scene?.sceneId}/${id}`) });

  function pick(id, { play = true } = {}) {
    line = id; if (rewriting && rewriting !== id) rewriting = null;
    const at = scene.lines.findIndex(l => l.lineId === id);
    if (play && at >= 0) seekLine(scene.sceneId, at);
    announce(); refresh();
  }
  function announce() { target({ sceneId: scene?.sceneId || null, layer, lineId: line }); }
  const nodeFor = id => lines.__keyed?.get(id);
  function edit(id = line) {
    const item = scene?.lines.find(l => l.lineId === id); if (!item || scene.locked) return;
    if (!drafts.has(key(id))) { drafts.set(key(id), item.text); nodeFor(id).__base = item.text; }
    problems.delete(key(id)); refresh();
    const area = nodeFor(id).__p.area; grow(area); area.focus(); area.setSelectionRange(area.value.length, area.value.length);
  }
  function cancel(id) { drafts.delete(key(id)); problems.delete(key(id)); refresh(); nodeFor(id)?.__p.words.focus(); }
  async function save(id) {
    const own = key(id), sceneId = scene.sceneId, words = (drafts.get(own) || '').replace(/\s+/g, ' ').trim(), item = scene.lines.find(l => l.lineId === id);
    if (!words) { problems.set(own, 'A line needs words. Use the bin to delete it.'); refresh(); return; }
    if (words === item?.text) { cancel(id); return; }
    drafts.delete(own); problems.delete(own);
    const sent = send({ action: 'edit_line', sceneId, lineId: id, text: words }, { failed: message => { drafts.set(own, words); problems.set(own, message); refresh(); } });
    refresh(); nodeFor(id)?.__p.words.focus();
    return sent;
  }
  function move(id, by) {
    const at = scene.lines.findIndex(l => l.lineId === id), to = at + by;
    if (at < 0 || to < 0 || to >= scene.lines.length) return;
    send({ action: 'move_line', sceneId: scene.sceneId, lineId: id, to }, problem(id));
  }
  function makeAddForm() {
    const who = speakerSelect(() => {}), words = h('textarea', { class: 'obs-line-input', rows: 1, maxlength: 240, id: 'obsNewLine', placeholder: 'What do they say?', 'aria-label': 'New line text' });
    const error = h('p', { class: 'obs-line-error', role: 'alert', hidden: true });
    const node = h('form', { class: 'obs-add-line', hidden: true }, h('div', { class: 'obs-row' }, who, h('span', { class: 'obs-quiet', id: 'obsAddWhere' })), words, error,
      h('div', { class: 'obs-row' }, h('button', { type: 'submit', class: 'rz-btn rz-btn-primary rz-btn-sm' }, 'Add line'), h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => close() }, 'Cancel')));
    const close = () => { adding = false; words.value = ''; show(error, false); refresh(); addButton.focus(); };
    words.addEventListener('input', () => grow(words));
    words.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); node.requestSubmit(); } else if (event.key === 'Escape') { event.stopPropagation(); close(); } });
    node.addEventListener('submit', async event => {
      event.preventDefault();
      const value = words.value.replace(/\s+/g, ' ').trim(); if (!value) { show(error, true); text(error, 'Write the line first.'); return; }
      const actorId = who.value || cast()[0]?.id;
      words.value = ''; adding = false;
      send({ action: 'add_line', sceneId: scene.sceneId, afterLineId: line || scene.lines.at(-1)?.lineId, text: value, actorId, duration: secondsFor(value) },
        { failed: message => { adding = true; words.value = value; show(error, true); text(error, message); refresh(); } });
      refresh(); addButton.focus();
    });
    return { node, who, words, error };
  }
  function openAdd() { adding = true; show(addForm.error, false); refresh(); addForm.words.focus(); }

  function updateLayers() {
    keyed(layerRow, LAYERS, l => l, l => {
      const state = h('span', { class: 'obs-layer-state' });
      const node = h('button', { type: 'button', class: 'obs-layer', data: { layer: l }, onclick: () => { layer = layer === l ? null : l; announce(); refresh(); } }, h('span', {}, LAYER_LABELS[l]), state);
      node.__state = state; return node;
    }, (node, l) => { const state = scene.layers?.[l] || 'none'; attr(node, 'data-state', state); attr(node, 'aria-pressed', String(layer === l)); text(node.__state, STATE_LABELS[state] || state); });
    show(layerTools, !!layer);
    if (!layer) return;
    const state = scene.layers?.[layer] || 'none', task = view.tasks.filter(t => t.sceneId === scene.sceneId && layerOf(t) === layer).at(-1) || (layer === 'script' ? view.tasks.find(t => layerOf(t) === 'script' || t.role === 'head_writer') : null);
    if (!layerTools.__built) {
      const said = h('p', {}), redo = h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', id: 'obsRedoLayerBtn', onclick: () => send({ action: 'redo_layer', sceneId: scene.sceneId, layer }) }, glyph('refresh'), h('span', {}, 'Redo'));
      const hold = h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', id: 'obsLockLayerBtn', onclick: () => send({ action: scene.layers[layer] === 'locked' ? 'unlock_layer' : 'lock_layer', sceneId: scene.sceneId, layer }) }, glyph('lock'), h('span', {}));
      const note = h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => $('obsCommandInput').focus() }, 'Write a note');
      layerTools.append(said, h('div', { class: 'obs-row' }, redo, hold, note)); layerTools.__built = { said, redo, hold, note };
    }
    const p = layerTools.__built;
    text(p.said, task?.excerpt ? `${roleLabel(task.role)}: ${task.excerpt}` : state === 'none' ? `${LAYER_LABELS[layer]} has not started for this scene.` : `${LAYER_LABELS[layer]}: ${STATE_LABELS[state].toLowerCase()}.`);
    text(p.redo.lastChild, `Redo ${layer}`); p.redo.disabled = scene.locked || state === 'locked' || state === 'none';
    text(p.hold.lastChild, `${state === 'locked' ? 'Unlock' : 'Lock'} ${layer}`); p.hold.disabled = scene.locked; p.note.disabled = scene.locked;
  }
  function refresh() {
    if (!scene || !view) return;
    const i = view.scenes.findIndex(s => s.sceneId === scene.sceneId);
    text(title, `${i + 1}. ${scene.title || 'Unwritten scene'}`);
    text(meta, scene.lines.length ? `${scene.location ? `${scene.location.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase())}, ` : ''}${scene.lines.length} ${scene.lines.length === 1 ? 'line' : 'lines'}, ${Number(scene.durationSeconds || 0).toFixed(1)} seconds` : 'The writer has not reached this scene yet.');
    text(lock.lastChild, scene.locked ? 'Unlock scene' : 'Lock scene'); attr(lock, 'aria-pressed', String(!!scene.locked)); undo.disabled = !scene.canUndo || scene.locked;
    first.disabled = scene.locked || ['completed', 'cancelled'].includes(view.status);
    show(lockedNote, scene.locked); updateLayers();
    if (line && !scene.lines.some(l => l.lineId === line)) line = null;
    keyed(lines, scene.lines, l => l.lineId, makeLine, updateLine);
    show(addForm.node, adding && !scene.locked); addButton.disabled = scene.locked || !scene.lines.length;
    if (adding) { const at = scene.lines.findIndex(l => l.lineId === line); text($('obsAddWhere'), at >= 0 ? `after line ${at + 1}` : 'at the end'); fillSpeakers(addForm.who, addForm.who.value || cast()[0]?.id); }
    cueBox.update(scene);
  }
  const toggleLock = () => scene && send({ action: scene.locked ? 'unlock_scene' : 'lock_scene', sceneId: scene.sceneId });
  const undoScene = () => scene?.canUndo && !scene.locked && send({ action: 'undo', sceneId: scene.sceneId });
  return {
    get sceneId() { return scene?.sceneId || null; }, get lineId() { return line; },
    get dirty() { return drafts.size > 0; },
    open(nextView, sceneId, { layer: nextLayer = null } = {}) {
      const changed = scene?.sceneId !== sceneId;
      view = nextView; scene = nextView.scenes.find(s => s.sceneId === sceneId) || null;
      if (changed) { line = null; rewriting = null; adding = false; layer = nextLayer; cueBox.close(); } else if (nextLayer) layer = nextLayer;
      announce(); refresh();
    },
    update(nextView) { if (!scene) return; view = nextView; scene = nextView.scenes.find(s => s.sceneId === scene.sceneId) || scene; refresh(); },
    close() { scene = null; line = null; layer = null; drafts.clear(); cueBox.close(); announce(); },
    step(by) { if (!scene?.lines.length) return; const at = scene.lines.findIndex(l => l.lineId === line); const next = scene.lines[Math.max(0, Math.min(scene.lines.length - 1, at < 0 ? (by > 0 ? 0 : scene.lines.length - 1) : at + by))]; pick(next.lineId); nodeFor(next.lineId)?.scrollIntoView({ block: 'nearest' }); nodeFor(next.lineId)?.__p.words.focus({ preventScroll: true }); },
    editCurrent() { const id = line || scene?.lines[0]?.lineId; if (id) { pick(id); edit(id); } },
    toggleLock, undoScene, repreview: () => cueBox.refresh(),
  };
}
