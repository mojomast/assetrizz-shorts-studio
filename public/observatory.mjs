// The Observatory: watch a swarm build an episode and change any piece of it
// while the rest of the crew keeps working. Contract: docs/production-swarm/live-contract.md
import { $, attr, glyph, h, keyed, reducedMotion, show, text, typing } from './observatory/dom.mjs';
import { addEvents, beginEdit, createModel, endEdit, departmentOf, eventTime, isActive, isDone, isOver, LAYER_LABELS, layerOf, pictureState, replayAt, roleLabel, setLive, viewOf } from './observatory/model.mjs';
import { buildRuns, peakParallel, workMs } from './observatory/timeline.mjs';
import { chooseCut, clock, spell } from './observatory/playback.mjs';
import { createStage } from './observatory/stage.mjs';
import { createStrip } from './observatory/strip.mjs';
import { createLanes } from './observatory/lanes.mjs';
import { createEditor } from './observatory/editor.mjs';
import { createAdvanced } from './observatory/advanced.mjs';

const EVENTS = ['production.created', 'production.started', 'production.paused', 'production.resumed', 'production.cancelled', 'production.completed', 'production.failed', 'plan.created', 'plan.revised',
  'task.created', 'task.ready', 'task.assigned', 'task.started', 'task.progress', 'task.waiting', 'task.completed', 'task.failed', 'task.retrying', 'task.cancelled', 'task.invalidated',
  'model.requested', 'model.completed', 'model.failed', 'asset.requested', 'asset.discovered', 'asset.generated', 'asset.validated', 'asset.published', 'artifact.submitted', 'artifact.accepted', 'artifact.rejected',
  'scene.updated', 'scene.preview_ready', 'scene.approved', 'episode.updated', 'edit.queued', 'edit.applied', 'edit.failed',
  'review.started', 'review.finding', 'review.completed', 'repair.started', 'repair.completed', 'render.started', 'render.progress', 'render.completed'];

let model = createModel(), id = null, source = null, streamOk = false, retryIn = 1000, retryTimer = 0, session = 0;
let episodeRev = -1, sceneRevs = {}, follow = true, lastCut = 0, landings = [], feed = [], receipts = [], replay = null, target = { sceneId: null, layer: null, lineId: null };
let inbox = [], inboxTimer = 0, dirty = false, finished = false, premiere = false, runCache = { size: -1, tasks: null, runs: [] }, saved = null, afterEdit = 0, starting = false;
const phone = matchMedia('(max-width: 860px)');

/* ------------------------------------------------------------------ server */
async function api(path, options = {}) {
  let response;
  try { response = await fetch(path, { credentials: 'same-origin', ...options, headers: options.body ? { 'Content-Type': 'application/json' } : {} }); }
  catch { throw Object.assign(new Error('The server could not be reached. Nothing was changed.'), { status: 0 }); }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.message || data.error || `The server answered ${response.status}.`), { status: response.status });
  return data;
}
const base = () => `/api/swarm/productions/${encodeURIComponent(id)}`;
// One request at a time, at most every `gap` ms, always one more after the last ask.
function throttled(work, gap) {
  let busy = false, again = false, last = 0, timer = 0;
  return function ask() {
    if (busy) { again = true; return; }
    if (timer) return;
    timer = setTimeout(async () => { timer = 0; busy = true; last = Date.now(); try { await work(); } catch { /* the next ask tries again */ } busy = false; if (again) { again = false; ask(); } }, Math.max(0, gap - (Date.now() - last)));
  };
}
const askLive = throttled(async () => {
  if (!id) return;
  const mine = session, asked = performance.now(), { live } = await api(`${base()}/live`);
  if (mine !== session) return;
  if (asked < afterEdit) { askLive(); return; }
  setLive(model, live); changed();
}, 450);
const onAir = station => ({ name: 'RizzTV', number: '1', logo: 'RIZZ', accent: '#f5b942', ...Object.fromEntries(Object.entries(station || {}).filter(([, v]) => v != null)) });
const askEpisode = throttled(async () => {
  if (!id || !model.live?.episodeReady) return;
  const mine = session;
  let data; try { data = await api(`${base()}/episode`); } catch (error) { if (error.status === 404) return; throw error; }
  if (mine !== session || data.rev === episodeRev) return;
  episodeRev = data.rev; sceneRevs = data.sceneRevs || {};
  const opening = await stage.load(data.episode, onAir(data.station));
  if (mine !== session) return;
  strip.setEpisode(data.episode, stage.station, sceneRevs); drawScrub(); show($('obsSlate'), false); editor.repreview();
  if (opening && (follow || replay)) stage.play();
  changed();
}, 700);

function connect() {
  source?.close(); clearTimeout(retryTimer);
  if (!id) return;
  const mine = session, stream = source = new EventSource(`${base()}/events?cursor=${model.maxSeq}`);
  const take = event => {
    if (mine !== session) return;
    try { inbox.push(JSON.parse(event.data)); } catch { return; }
    inboxTimer ||= setTimeout(readInbox, 60);
  };
  stream.onopen = () => { streamOk = true; retryIn = 1000; askLive(); changed(); };
  stream.onmessage = take;
  for (const type of EVENTS) stream.addEventListener(type, take);
  // Reconnect ourselves: the browser would reuse the first cursor and replay everything.
  stream.onerror = () => { stream.close(); if (mine !== session) return; streamOk = false; retryTimer = setTimeout(connect, retryIn); retryIn = Math.min(8000, retryIn * 1.7); changed(); };
}
function readInbox() {
  inboxTimer = 0;
  const events = addEvents(model, inbox.splice(0)); if (!events.length) return;
  const now = Date.now();
  const recent = events.filter(e => eventTime(e)).at(-1); if (recent) { const gap = eventTime(recent) - now; model.offset = model.offset === null ? gap : Math.max(model.offset, gap); }
  let needsEpisode = false;
  for (const event of events) {
    const fresh = now + (model.offset || 0) - eventTime(event) < 6000, m = event.metrics || {};
    if (event.type === 'scene.updated' && m.sceneId && m.layer) { landings.push({ sceneId: m.sceneId, layer: m.layer, at: fresh ? now : 0 }); if (fresh) land(event); }
    if (event.type === 'episode.updated' && Number(m.rev) !== episodeRev) needsEpisode = true;
    noteFeed(event, fresh);
  }
  landings = landings.slice(-40);
  if (needsEpisode) askEpisode();
  askLive(); changed();
}
function noteFeed(event, fresh) {
  const m = event.metrics || {}, task = model.live?.tasks?.find(t => t.taskId === event.taskId);
  if (event.type === 'task.completed') {
    const said = m.excerpt || task?.excerpt || (event.summary && event.summary !== 'task.completed' ? event.summary : ''); if (!said || said === task?.title) return;
    feed.push({ key: event.seq, seq: event.seq, who: roleLabel(event.role || task?.role), sceneId: m.sceneId || task?.sceneId || null, layer: m.layer || layerOf(task), dept: task ? departmentOf(task) : 'review', said, fresh });
  } else if (event.type === 'edit.applied' && event.summary) feed.push({ key: event.seq, seq: event.seq, who: 'You', sceneId: m.sceneId || null, said: event.summary, mine: true });
  feed = feed.slice(-1500);
}
let landTimer = 0;
function land(event) {
  if (replay) return;
  const m = event.metrics, i = model.live?.scenes.findIndex(s => s.sceneId === m.sceneId); if (!(i >= 0)) return;
  const node = $('obsLanded'), who = event.role ? roleLabel(event.role) : model.live.tasks.filter(t => t.sceneId === m.sceneId && layerOf(t) === m.layer).map(t => roleLabel(t.role))[0] || 'The crew';
  // Only say it over the picture it changed.
  setTimeout(() => {
    if (stage.sceneId !== m.sceneId || !stage.episode) return;
    node.dataset.layer = m.layer || ''; text(node, who === 'Human' || who === 'You' ? `Your change is in scene ${i + 1}` : `${LAYER_LABELS[m.layer] || 'New work'} just landed, by the ${who.toLowerCase()}`);
    show(node, true); const screen = $('obsScreen'); screen.dataset.layer = m.layer || ''; screen.classList.remove('is-landing'); if (!reducedMotion.matches) { void screen.offsetWidth; screen.classList.add('is-landing'); }
    clearTimeout(landTimer); landTimer = setTimeout(() => show(node, false), 2800);
  }, 900);
}

/* ------------------------------------------------------------------- parts */
const stage = createStage($('obsCanvas'), {
  onframe({ t, duration }) { const s = $('obsScrub'); if (document.activeElement !== s || stage.playing) s.value = String(t); text($('obsClock'), `${clock(t)} / ${clock(duration)}`); },
  onplaying(on) { const b = $('obsPlayPause'); b.replaceChildren(glyph(on ? 'pause' : 'play', 18)); b.setAttribute('aria-label', on ? 'Pause' : 'Play'); },
  onscene() { changed(); },
});
const strip = createStrip($('obsSceneStrip'), { onpick: sceneId => openScene(sceneId) });
const lanes = createLanes($('obsLaneBody'), { onpick: (sceneId, layer) => openScene(sceneId, { layer }) });
const editor = createEditor($('obsEditor'), {
  send, seekLine: (sceneId, local) => { leaveFollow(); stage.pause(); stage.seekScene(sceneId, local); }, target: setTarget,
  previewCue: (sceneId, cue, index) => { show($('obsPreviewTag'), !!cue); if (cue) leaveFollow(); stage.previewCue(sceneId, cue, index); },
});
const advanced = createAdvanced({ api, base, control, model: () => model });

stage.onend = () => {
  if (premiere) { premiere = false; return; }
  if (follow && current() && !isOver(current().status)) { stage.seek(0); stage.play(); }
};
const current = () => replay ? replay.view : viewOf(model);
const serverNow = () => replay ? replay.now : isOver(model.live?.status) && !model.live.tasks.some(t => t.status === 'running') ? Math.max(0, ...model.live.tasks.map(t => Date.parse(t.endedAt) || 0)) : Date.now() + (model.offset || 0);
function runs() {
  if (replay) return replay.runs;
  const size = model.events.length + (model.live?.rev || 0) * 1e6;
  if (runCache.size !== size || runCache.tasks !== model.live?.tasks) runCache = { size, tasks: model.live?.tasks, runs: buildRuns(model.events, model.live?.tasks || []) };
  return runCache.runs;
}

/* ------------------------------------------------------------------- edits */
// Shows the edit at once, then lets the server confirm it or explain why not.
async function send(body, { ok, failed } = {}) {
  if (!id || replay) return false;
  const mine = session, local = beginEdit(model, body), before = new Set(model.live.tasks.filter(t => t.status === 'running').map(t => t.taskId)), begun = new Set(model.live.tasks.filter(t => t.startedAt).map(t => t.taskId));
  changed();
  const receipt = { local, body, state: 'sending', ids: [], again: [], kept: 0, message: '' }; receipts.push(receipt); receipts = receipts.slice(-6);
  try {
    const answer = await api(`${base()}/control`, { method: 'POST', body: JSON.stringify(body) });
    if (mine !== session) return false;
    afterEdit = performance.now(); endEdit(model, local);
    if (answer.live) setLive(model, answer.live); else askLive();
    receipt.ids = answer.edit?.affectedTasks || []; receipt.editId = answer.edit?.editId; receipt.state = 'saved';
    receipt.again = receipt.ids.filter(t => begun.has(t)); // work that had not started is not a rerun
    receipt.kept = [...before].filter(t => !receipt.ids.includes(t)).length;
    if (finished && receipt.ids.length) finished = false;
    askEpisode(); askLive(); ok?.(answer); return true;
  } catch (error) {
    if (mine !== session) return false;
    endEdit(model, local); receipt.state = 'failed'; receipt.message = error.message; failed?.(error.message); askLive(); return false;
  } finally { changed(); }
}
async function control(body) {
  try { const answer = await api(`${base()}/control`, { method: 'POST', body: JSON.stringify(body) }); afterEdit = performance.now(); if (answer.live) setLive(model, answer.live); askLive(); changed(); return true; }
  catch (error) { say(error.message); return false; }
}
let sayTimer = 0;
function say(message) { text($('obsBanner'), message); show($('obsBanner'), true); clearTimeout(sayTimer); sayTimer = setTimeout(() => { sayTimer = 0; show($('obsBanner'), false); changed(); }, 7000); }

const VERBS = { edit_line: 'Line saved', add_line: 'Line added', delete_line: 'Line deleted', move_line: 'Line moved', rewrite_line: 'Rewrite requested', note_scene: 'Note sent', redo_layer: 'Redo requested', lock_layer: 'Layer locked', unlock_layer: 'Layer unlocked', lock_scene: 'Scene locked', unlock_scene: 'Scene unlocked', set_cue: 'Overlay saved', remove_cue: 'Overlay removed', undo: 'Change undone', prioritize_scene: 'Scene moved to the front', intervene: 'Note sent to the whole crew' };
function drawReceipt(view) {
  const box = $('obsReceipt'), r = replay ? null : receipts.at(-1); show(box, !!r); if (!r) return;
  attr(box, 'data-state', r.state);
  if (!box.__p) { const line = h('p'), tasks = h('ul'), close = h('button', { type: 'button', class: 'obs-icon', 'aria-label': 'Dismiss', onclick: () => { receipts = []; changed(); } }, glyph('x', 14)); box.append(line, tasks, close); box.__p = { line, tasks }; }
  const i = view.scenes.findIndex(s => s.sceneId === r.body.sceneId), where = i >= 0 ? ` in scene ${i + 1}` : '', edit = view.edits?.find(e => e.editId === r.editId);
  const failed = r.state === 'failed' || edit?.status === 'failed';
  if (failed) attr(box, 'data-state', 'failed');
  const mine = r.ids.map(t => view.tasks.find(k => k.taskId === t)).filter(Boolean), done = mine.filter(isDone).length;
  const again = mine.filter(t => r.again.includes(t.taskId)), ahead = mine.length - again.length, redone = again.filter(isDone).length;
  const later = ahead ? ` ${ahead} ${ahead === 1 ? 'task' : 'tasks'} not started yet will use it.` : '';
  const quiet = /lock_|prioritize/.test(r.body.action);
  const kept = r.kept ? ` ${r.kept} other ${r.kept === 1 ? 'task kept' : 'tasks kept'} going.` : '';
  // A finished receipt has said its piece; a failed one waits to be read.
  if (r.state === 'saved' && !failed && done === mine.length && !r.clearing) { r.clearing = true; setTimeout(() => { if (receipts.at(-1) === r) { receipts = receipts.filter(x => x !== r); changed(); } }, 12000); }
  text(box.__p.line, r.state === 'sending' ? `Saving${where}…` : r.state === 'failed' ? `Not saved. ${r.message}` : failed ? `${VERBS[r.body.action] || 'Saved'}${where}, but it did not finish. ${edit.error || 'The crew could not complete it.'}`
    : `${VERBS[r.body.action] || 'Saved'}${where}.${quiet ? '' : ` ${!again.length ? 'Nothing had to be redone.' : `${again.length} of ${view.tasks.length} tasks ${redone === again.length ? 'ran again, all done.' : `run again, ${redone} done.`}`}${done < mine.length ? later : ''}${kept}`}`);
  const listed = failed || quiet ? [] : mine.length > 8 ? [...mine.slice(0, 7), { more: mine.length - 7 }] : mine;
  keyed(box.__p.tasks, listed, t => t.taskId || 'more', () => h('li'), (li, t) => {
    if (t.more) { text(li, `and ${t.more} more`); return; }
    text(li, t.title || roleLabel(t.role)); attr(li, 'data-state', isDone(t) ? 'done' : t.status === 'running' ? 'running' : 'waiting'); attr(li, 'title', isDone(t) ? 'Done' : t.status === 'running' ? 'Working' : 'Waiting its turn'); });
}

/* ------------------------------------------------------------ note command bar */
function setTarget(next) {
  target = next;
  const pick = $('obsCommandTarget'), typed = $('obsCommandInput').value.trim(), was = pick.value; fillTargets();
  if (typed) { if ([...pick.options].some(o => o.value === was)) pick.value = was; }
  else pick.value = next.lineId ? `line:${next.sceneId}:${next.lineId}` : next.layer ? `layer:${next.sceneId}:${next.layer}` : next.sceneId ? `scene:${next.sceneId}` : 'episode';
  hint();
}
function fillTargets() {
  const view = current(), pick = $('obsCommandTarget'); if (!view) return;
  const options = [['episode', 'Whole episode'], ...view.scenes.map((s, i) => [`scene:${s.sceneId}`, `Scene ${i + 1}`])], i = view.scenes.findIndex(s => s.sceneId === target.sceneId), scene = view.scenes[i];
  if (scene) {
    const at = options.findIndex(o => o[0] === `scene:${scene.sceneId}`) + 1, more = Object.keys(LAYER_LABELS).map(l => [`layer:${scene.sceneId}:${l}`, `Scene ${i + 1}, ${LAYER_LABELS[l].toLowerCase()}`]);
    const line = scene.lines.findIndex(l => l.lineId === target.lineId); if (line >= 0) more.unshift([`line:${scene.sceneId}:${target.lineId}`, `Scene ${i + 1}, line ${line + 1}`]);
    options.splice(at, 0, ...more);
  }
  const sign = JSON.stringify(options); if (pick.__sign === sign || document.activeElement === pick) return;
  const was = pick.value; pick.__sign = sign; pick.replaceChildren(...options.map(([value, name]) => h('option', { value }, name))); if (options.some(o => o[0] === was)) pick.value = was;
}
function hint() { const kind = $('obsCommandTarget').value.split(':')[0]; $('obsCommandInput').placeholder = { episode: 'Make the ending warmer', scene: 'Slow this scene down', layer: 'Try it from further away', line: 'Say it with less certainty' }[kind] || ''; }
$('obsCommandTarget').addEventListener('change', hint);
$('obsInterveneForm').addEventListener('submit', async event => {
  event.preventDefault();
  const input = $('obsCommandInput'), instruction = input.value.trim(); if (!instruction) { input.focus(); return; }
  const [kind, sceneId, rest] = $('obsCommandTarget').value.split(':');
  const body = kind === 'line' ? { action: 'rewrite_line', sceneId, lineId: rest, instruction } : kind === 'layer' ? { action: 'note_scene', sceneId, layer: rest, instruction } : kind === 'scene' ? { action: 'note_scene', sceneId, instruction } : { action: 'intervene', instruction };
  input.value = '';
  send(body, { failed: () => { if (!input.value) input.value = instruction; } });
});
$('obsCommandInput').addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); event.target.blur(); } });

/* ----------------------------------------------------------- follow and select */
function leaveFollow() { if (!follow) return; follow = false; changed(); }
function startFollow() { follow = true; lastCut = 0; closeSheet(); tab('floor'); stage.play(); changed(); }
function tab(name) {
  const scene = name === 'scene'; if ($('obsEditor').hidden === scene) document.querySelector('.obs-side-body').scrollTop = 0;
  show($('obsTabScene'), !!editor.sceneId || scene);
  attr($('obsTabFloor'), 'aria-selected', String(!scene)); attr($('obsTabScene'), 'aria-selected', String(scene));
  $('obsTabFloor').tabIndex = scene ? -1 : 0; $('obsTabScene').tabIndex = scene ? 0 : -1;
  show($('obsFloorPanel'), !scene); show($('obsEditor'), scene); $('obsSide').classList.toggle('is-sheet', scene && phone.matches);
}
function closeSheet() { $('obsSide').classList.remove('is-sheet'); if (phone.matches) tab('floor'); }
function openScene(sceneId, { layer = null, seek = true } = {}) {
  const view = current(); if (!view?.scenes.some(s => s.sceneId === sceneId)) return;
  leaveFollow();
  if (seek && stage.sceneId !== sceneId) stage.seekScene(sceneId);
  strip.reveal(sceneId);
  if (!replay) { editor.open(view, sceneId, { layer }); tab('scene'); }
  changed();
}
function stepScene(by) { const view = current(); if (!view) return; const at = view.scenes.findIndex(s => s.sceneId === (editor.sceneId || stage.sceneId)); const next = view.scenes[Math.max(0, Math.min(view.scenes.length - 1, at + by))]; if (next) openScene(next.sceneId); }
function directCut() {
  const view = current(); if (!follow || !view || !stage.episode || premiere || isOver(view.status)) return;
  const playable = new Set(stage.index.scenes.map(s => s.sceneId)), load = new Map();
  for (const task of view.tasks) if (task.status === 'running' && task.sceneId) load.set(task.sceneId, (load.get(task.sceneId) || 0) + 1);
  const busiest = [...load].sort((a, b) => b[1] - a[1])[0]?.[0], now = Date.now();
  const cut = chooseCut({ landings, current: stage.sceneId, lastCutAt: lastCut, now, playable, busiest });
  if (cut) { lastCut = now; stage.seekScene(cut); strip.reveal(cut); if (!stage.playing) stage.play(); }
}

/* ------------------------------------------------------------------ drawing */
function changed() { if (dirty) return; dirty = true; requestAnimationFrame(render); }
const TONES = { running: 'accent', revising: 'accent', completed: 'success', failed: 'error', cancelled: 'error', paused: 'warning' };
const STATUS = { running: 'Building', revising: 'Revising', completed: 'Finished', failed: 'Failed', cancelled: 'Stopped', paused: 'Paused', created: 'Starting', queued: 'Starting' };
function drawScrub() {
  const { duration, scenes } = stage.index; $('obsScrub').max = String(duration || 1);
  $('obsScrubScenes').replaceChildren(...scenes.map(s => { const i = h('i'); i.style.width = `${(s.end - s.start) / duration * 100}%`; return i; }));
}
function drawClocks(view) {
  const done = view.tasks.filter(isDone).length, working = view.tasks.filter(t => t.status === 'running').length;
  const all = runs(), started = all[0]?.start, over = isOver(view.status);
  const elapsed = replay ? replay.now - started : over || !started ? view.elapsedMs : Math.max(view.elapsedMs || 0, serverNow() - started);
  const parts = [`${done} of ${view.tasks.filter(t => t.status !== 'cancelled' || view.status === 'cancelled').length} tasks done`];
  if (!over) parts.push(`${working} working`); parts.push(`${spell(elapsed)}${over ? ' in all' : ' so far'}`);
  if (!over && view.etaMs && !replay) parts.push(`about ${spell(view.etaMs)} left`);
  text($('obsActivity'), parts.join(', '));
  const percent = Math.round((view.progress || 0) * 100), bar = $('obsProgress'); attr(bar, 'aria-valuenow', percent); bar.firstElementChild.style.width = `${percent}%`;
  for (const node of $('obsWorking').__keyed?.values() || []) if (node.__start) text(node.__time, spell(serverNow() - node.__start));
}
function render() {
  dirty = false;
  const view = current(), main = $('rz-main-target'), idle = !view;
  attr(main, 'data-mode', starting || idle ? 'start' : replay ? 'replay' : isOver(view.status) ? 'done' : 'live');
  show($('obsStart'), starting || idle); show($('obsDesk'), !starting && !idle); show($('obsInterveneForm'), !starting && !idle && !replay); show($('obsStartCancel'), starting && !idle);
  if (idle || starting) { for (const key of ['obsCrewSize', 'obsPauseBtn', 'obsResumeBtn', 'obsCancelBtn', 'obsProvider', 'obsFallback', 'obsNewBtn']) show($(key), false); show($('obsProgress'), false); text($('obsEpisodeTitle'), 'Observatory'); show($('obsLivePill'), false); text($('obsActivity'), 'Watch a crew build an episode, and change any piece while they work.'); return; }
  const working = view.tasks.filter(t => t.status === 'running'), over = isOver(view.status);
  show($('obsNewBtn'), true); show($('obsProgress'), true); show($('obsLivePill'), true);
  text($('obsEpisodeTitle'), view.title || 'Untitled episode');
  attr($('obsLivePill'), 'data-tone', replay ? 'info' : TONES[view.status] || 'neutral'); text($('obsLivePill'), replay ? 'Replay' : STATUS[view.status] || view.status);
  const option = [...$('obsProductionPick').options].find(o => o.value === id); if (option && !replay) text(option, `${view.title || id}, ${(STATUS[view.status] || view.status).toLowerCase()}`);
  const demo = view.provider?.kind !== 'live', provider = $('obsProvider'); show(provider, !!view.provider); attr(provider, 'data-kind', demo ? 'demo' : 'live'); text(provider, demo ? 'Demo, no model' : `Live model${view.provider?.model ? `: ${view.provider.model}` : ''}`);
  const why = view.provider?.fallbackReason; show($('obsFallback'), !!why); if (why) text($('obsFallbackText'), `This is a demo build. ${why}`);
  if (!sayTimer) { const lost = !streamOk && !replay && model.maxSeq > 0; show($('obsBanner'), lost); if (lost) text($('obsBanner'), 'Lost the live feed. Reconnecting. Your edits still save.'); }
  show($('obsPauseBtn'), !replay && isActive(view.status)); show($('obsResumeBtn'), !replay && view.status === 'paused'); show($('obsCancelBtn'), !replay && !over);
  show($('obsCrewSize'), !replay && !over); text($('obsCrewLimit'), view.concurrency?.limit ?? '');
  const limit = view.concurrency?.limit || 1; $('obsCrewLess').disabled = limit <= 1; $('obsCrewMore').disabled = limit >= 12;
  // `max` is the ceiling the server is climbing back to after a rate limit.
  attr($('obsCrewSize'), 'title', limit < (view.concurrency?.max || 0) ? `Slowed down for now. The server is working back up to ${view.concurrency.max}.` : 'How many specialists work at once');
  const scene = view.scenes.find(s => s.sceneId === stage.sceneId), at = view.scenes.indexOf(scene), words = { sketch: 'rough: script only', staged: ['done', 'locked', 'stale'].includes(scene?.layers?.animation) || scene?.landed?.includes('animation') ? 'rough: no camera work yet' : 'rough: not animated yet', finished: '' };
  text($('obsNowScene'), replay && scene ? `Scene ${at + 1}, picture from the finished episode` : scene && stage.episode ? `Scene ${at + 1}${words[pictureState(scene)] ? `, ${words[pictureState(scene)]}` : ''}` : '');
  const f = $('obsFollowBtn'); show(f, !over && !replay); attr(f, 'aria-pressed', String(follow)); text(f, follow ? 'Following the crew' : 'Return to the live action');
  const slate = !stage.episode || replay && !view.scenes.some(s => s.lines.length); show($('obsSlate'), slate);
  if (slate) { const writing = working.some(t => t.role === 'head_writer'); text($('obsSlateTitle'), over ? 'No picture was made' : writing ? 'The script is being written' : 'No picture yet'); text($('obsSlateText'), over ? 'The build stopped before there was a script.' : 'The first picture appears as soon as there is a script.'); }
  const busy = new Set(working.map(t => t.sceneId).filter(Boolean));
  strip.render(view, { current: stage.episode ? stage.sceneId : null, selected: editor.sceneId, working: busy });
  if (editor.sceneId && !replay) { editor.update(view); const n = view.scenes.findIndex(s => s.sceneId === editor.sceneId); text($('obsTabScene'), `Scene ${n + 1}`); }
  drawFloor(view, working); drawReceipt(view); fillTargets(); drawLanes(view); drawClocks(view); advanced.render(view);
  $('obsPlayBtn').disabled = !model.events.length || !over; $('obsPlayBtn').title = over ? '' : 'Available when the build is over'; show($('obsPlayBtn'), !replay); show($('obsReplayTools'), !!replay);
  if (over && !finished && !replay && view.status === 'completed') finish();
  drawFinish(view);
}
function drawFloor(view, working) {
  const n = s => view.scenes.findIndex(x => x.sceneId === s) + 1;
  text($('obsTabFloor'), working.length ? `On the floor: ${working.length} working` : 'On the floor');
  text($('obsWorkingTitle'), working.length ? `Working now: ${working.length}` : 'Working now');
  keyed($('obsWorking'), working.length ? working : [{ taskId: 'none' }], t => t.taskId, task => {
    if (task.taskId === 'none') return h('li', { class: 'obs-quiet' });
    const who = h('b'), what = h('span'), said = h('q'), time = h('time', { class: 'rz-num' });
    const node = h('li', {}, h('button', { type: 'button', onclick: () => node.__scene && openScene(node.__scene, { layer: node.__layer }) }, h('i', { data: { dept: layerOf(task) || departmentOf(task) } }), h('span', {}, who, what, said), time));
    return Object.assign(node, { __who: who, __what: what, __said: said, __time: time });
  }, (node, task) => {
    if (task.taskId === 'none') { text(node, view.status === 'paused' ? `Paused. ${model.events.filter(e => e.type === 'production.paused').at(-1)?.summary || 'Nothing new starts until you resume.'}` : isOver(view.status) ? 'The floor is quiet. Edit anything and only the work it touches runs again.' : 'Waiting for the next task.'); return; }
    node.__scene = task.sceneId; node.__layer = layerOf(task); node.__start = Date.parse(task.startedAt) || 0;
    text(node.__who, roleLabel(task.role)); text(node.__what, task.title || ''); text(node.__said, task.excerpt || ''); show(node.__said, !!task.excerpt); text(node.__time, spell(serverNow() - node.__start));
  });
  const items = (replay ? feed.filter(f => f.seq <= replay.seq) : feed).slice(-14).reverse();
  keyed($('obsFeed'), items.length ? items : [{ key: 'none' }], f => f.key, f => f.key === 'none' ? h('li', { class: 'obs-quiet' }, 'Finished pieces show up here with a line of what was made.')
    : settle(h('li', { class: f.fresh && !replay ? 'is-new' : null, data: { dept: f.mine ? 'mine' : f.layer || f.dept || 'review' } }, h('button', { type: 'button', onclick: () => f.sceneId && openScene(f.sceneId, { layer: f.layer }) }, h('b', {}, `${f.who}${f.sceneId ? `, scene ${n(f.sceneId)}` : ''}`), h('span', {}, f.said)))));
}
function settle(node) { setTimeout(() => node.classList.remove('is-new'), 1700); return node; }
function drawLanes(view) {
  if ($('obsLaneBody').hidden) return;
  const r = receipts.at(-1), affected = new Set(r?.state === 'saved' ? r.ids : []);
  lanes.render({ runs: runs(), now: serverNow(), scenes: view.scenes, affected });
}

/* ------------------------------------------------------------------- finish */
function finish() {
  const watching = follow && !editor.dirty; finished = true; if (!$('obsFloorPanel').hidden) document.querySelector('.obs-side-body').scrollTop = 0;
  if (watching && stage.episode && landings.some(l => Date.now() - l.at < 60000)) { premiere = true; stage.loop(null); stage.seek(0); stage.play(); tab('floor'); }
}
function drawFinish(view) {
  const box = $('obsFinish'), on = view.status === 'completed' && !replay; show(box, on); if (!on) return;
  const all = runs(), again = all.filter(r => r.attempt > 1).length, seconds = view.scenes.reduce((sum, s) => sum + (s.durationSeconds || 0), 0), words = view.scenes.reduce((sum, s) => sum + s.lines.length, 0);
  const stats = [`${view.scenes.length} scenes, ${words} lines, ${spell(seconds * 1000)} of television.`, `${spell(workMs(all))} of specialist work, up to ${peakParallel(all)} tasks at once.`, again ? `${again} ${again === 1 ? 'task' : 'tasks'} ran again after changes.` : 'No task had to run twice.',
    view.provider?.kind === 'live' ? `${view.usage?.requests || 0} model requests${view.usage?.costUsd ? `, $${Number(view.usage.costUsd).toFixed(2)}` : ''}.` : 'Demo build: no model was called.'];
  if (!box.__p) {
    const list = h('ul'), after = h('p', { class: 'obs-quiet', role: 'status' });
    const keep = h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', id: 'obsSaveEpisode', onclick: saveEpisode }, 'Save to the episode library');
    const links = h('span', { class: 'obs-row' });
    box.append(h('h2', {}, 'That’s the episode'), list, h('div', { class: 'obs-row' }, h('button', { type: 'button', class: 'rz-btn rz-btn-primary rz-btn-sm', onclick: () => { premiere = true; stage.seek(0); stage.play(); } }, 'Play from the top'), h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', onclick: () => enterReplay() }, 'Replay the build'), keep), links, after);
    box.__p = { list, keep, links, after };
  }
  const p = box.__p; keyed(p.list, stats, (s, i) => i, () => h('li'), (li, s) => text(li, s));
  const state = saved?.id === id ? saved : null, stale = state?.rev !== undefined && state.rev !== episodeRev;
  p.keep.disabled = state?.busy || state?.episodeId && !stale; text(p.keep, state?.busy ? 'Saving…' : state?.episodeId ? stale ? 'Save the new version' : 'Saved' : 'Save to the episode library'); text(p.after, state?.message || '');
  if (state?.episodeId && !p.links.children.length) { const q = encodeURIComponent(state.episodeId); p.links.append(h('a', { class: 'rz-btn rz-btn-secondary rz-btn-sm', href: `/produce.html?episodeId=${q}` }, 'Open in TV Producer'), h('a', { class: 'rz-btn rz-btn-secondary rz-btn-sm', href: `/publish.html?episodeId=${q}` }, 'Publish it')); }
  if (!state?.episodeId) p.links.replaceChildren();
}
const EPISODE_FIELDS = ['id', 'title', 'kind', 'cast', 'rigs', 'motions', 'stage', 'studio', 'set', 'markers', 'resources', 'artDirection', 'transitions', 'soundCues', 'sound', 'cues', 'lines'];
async function saveEpisode() {
  const mine = id, rev = episodeRev; saved = { ...(saved?.id === id ? saved : {}), id, busy: true, message: '' }; changed();
  try {
    const episode = Object.fromEntries(EPISODE_FIELDS.filter(k => stage.episode[k] !== undefined && stage.episode[k] !== null).map(k => [k, stage.episode[k]]));
    const network = await api('/api/tv');
    await api('/api/tv', { method: 'POST', body: JSON.stringify({ revision: network.revision, operations: [{ type: 'episode.save', episode }] }) });
    saved = { id: mine, rev, episodeId: episode.id, message: 'Saved. You can edit it by hand or put it on air.' };
  } catch (error) { saved = { ...saved, busy: false, message: `Not saved. ${error.message}` }; }
  changed();
}

/* ------------------------------------------------------------------- replay */
function enterReplay() {
  if (!model.events.length || !model.live) return;
  editor.close(); tab('floor'); follow = false; stage.pause(); premiere = false;
  let at = 0; const marks = model.events.map((e, i) => { if (i) at += Math.min(1500, Math.max(0, eventTime(e) - eventTime(model.events[i - 1]))); return at; });
  replay = { marks, total: Math.max(1, at), at: 0, playing: true, count: -1, view: model.live, runs: [], now: 0, seq: 0, last: performance.now() };
  moveReplay(0); say('Replay: the timing is from the journal. Pictures and words are from the finished episode, shown when each scene landed.');
}
function moveReplay(at) {
  replay.at = Math.max(0, Math.min(replay.total, at));
  let count = 0; while (count < replay.marks.length && replay.marks[count] <= replay.at) count++;
  $('obsPlayhead').value = String(Math.round(replay.at / replay.total * 1000)); text($('obsPlayheadLabel'), `${spell(replay.at)} of ${spell(replay.total)}`);
  if (count !== replay.count) {
    const from = replay.count, events = model.events.slice(0, count); replay.count = count; replay.seq = events.at(-1)?.seq || 0;
    replay.view = replayAt(model.live, model.events, count); replay.runs = buildRuns(events, replay.view.tasks);
    const landed = from >= 0 && model.events.slice(from, count).filter(e => e.type === 'scene.updated').at(-1);
    if (landed && Date.now() - lastCut > 2500) { lastCut = Date.now(); stage.seekScene(landed.metrics.sceneId); }
    changed();
  }
  const last = eventTime(model.events[Math.max(0, count - 1)]); replay.now = last + Math.min(1500, replay.at - (replay.marks[count - 1] || 0));
}
function leaveReplay() { replay = null; for (const n of $('obsSceneStrip').__keyed?.values() || []) n.__mark = null; changed(); }
$('obsPlayBtn').onclick = enterReplay; $('obsReplayExit').onclick = leaveReplay;
$('obsPlayPauseBtn').onclick = () => { if (!replay) return; if (!replay.playing && replay.at >= replay.total) moveReplay(0); replay.playing = !replay.playing; replay.last = performance.now(); text($('obsPlayPauseBtn'), replay.playing ? 'Pause replay' : 'Resume replay'); };
$('obsPlayhead').oninput = event => { replay.playing = false; text($('obsPlayPauseBtn'), 'Resume replay'); moveReplay(Number(event.target.value) / 1000 * replay.total); };

/* -------------------------------------------------------------- choose, start */
async function refreshList() {
  const { productions = [] } = await api('/api/swarm/productions'), pick = $('obsProductionPick');
  pick.replaceChildren(h('option', { value: '' }, productions.length ? 'Choose a build' : 'No builds yet'), ...productions.map(p => h('option', { value: p.productionId }, `${p.title || p.productionId}, ${(STATUS[p.status] || p.status || '').toLowerCase()}`)));
  if (id) pick.value = id; show(pick.parentElement, productions.length > 0);
  const recent = productions.slice(0, 6); show($('obsRecentBox'), recent.length > 0);
  $('obsRecent').replaceChildren(...recent.map(p => h('li', {}, h('button', { type: 'button', onclick: () => select(p.productionId) }, h('b', {}, p.title || p.productionId), h('span', { class: 'obs-quiet' }, STATUS[p.status] || p.status || '')))));
  return productions;
}
async function select(next) {
  session++; source?.close(); clearTimeout(retryTimer); id = next || null; starting = false; replay = null;
  model = createModel(); feed = []; landings = []; receipts = []; inbox = []; episodeRev = -1; sceneRevs = {}; finished = premiere = false; follow = true; lastCut = 0; streamOk = true; runCache = { size: -1, tasks: null, runs: [] };
  editor.close(); stage.clear(); strip.clear(); tab('floor'); closeSheet(); $('obsProductionPick').value = id || '';
  const url = new URL(location.href); if (id) url.searchParams.set('productionId', id); else url.searchParams.delete('productionId'); history.replaceState(history.state, '', url);
  if (!id) { changed(); return; }
  const mine = session;
  try { const { live } = await api(`${base()}/live`); if (mine !== session) return; setLive(model, live); finished = isOver(live.status); follow = !isOver(live.status); }
  catch (error) { id = null; say(error.status === 404 ? 'That build is no longer on this server.' : error.message); changed(); return; }
  connect(); if (model.live.episodeReady) askEpisode(); setTarget({ sceneId: null }); changed();
}
$('obsStartForm').addEventListener('submit', async event => {
  event.preventDefault();
  const brief = $('obsBriefInput').value.trim(), error = $('obsStartError'), button = $('obsStartBtn'); show(error, false);
  if (!brief) { show(error, true); text(error, 'Say what the episode is about first.'); $('obsBriefInput').focus(); return; }
  const live = document.querySelector('[name=obsProviderChoice]:checked').value === 'live', n = Number($('obsStartCrew').value);
  button.disabled = true; text(button, 'Starting…');
  try {
    const { production } = await api('/api/swarm/productions', { method: 'POST', body: JSON.stringify({ brief, profile: $('obsProfilePick').value, live, pace: 'watch', concurrency: n }) });
    await refreshList().catch(() => {}); await select(production.productionId);
    if (model.live?.concurrency && model.live.concurrency.limit !== n) await control({ action: 'set_concurrency', n });
    $('rz-main-target').focus({ preventScroll: true }); scrollTo({ top: 0 });
  } catch (problem) { show(error, true); text(error, problem.message); }
  finally { button.disabled = false; text(button, 'Start the build'); }
});
$('obsStartCrew').oninput = event => text($('obsStartCrewOut'), event.target.value);
$('obsBriefInput').addEventListener('keydown', event => { if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) $('obsStartForm').requestSubmit(); });
$('obsNewBtn').onclick = () => { starting = true; stage.pause(); changed(); requestAnimationFrame(() => $('obsBriefInput').focus()); };
$('obsStartCancel').onclick = () => { starting = false; changed(); };
$('obsProductionPick').onchange = event => select(event.target.value);
$('obsPauseBtn').onclick = () => control({ action: 'pause' }); $('obsResumeBtn').onclick = () => control({ action: 'resume' });
$('obsCancelBtn').onclick = () => { if (confirm('Stop this build? Finished scenes are kept.')) control({ action: 'cancel' }); };
const crew = by => control({ action: 'set_concurrency', n: Math.max(1, Math.min(12, (model.live.concurrency.limit || 1) + by)) });
$('obsCrewLess').onclick = () => crew(-1); $('obsCrewMore').onclick = () => crew(1);

/* ------------------------------------------------------------ transport, keys */
$('obsPlayPause').onclick = () => { leaveFollow(); premiere = false; stage.toggle(); };
$('obsScrub').oninput = event => { leaveFollow(); premiere = false; stage.seek(Number(event.target.value)); };
$('obsFollowBtn').onclick = () => follow ? leaveFollow() : startFollow();
$('obsSound').onclick = event => { const on = event.currentTarget.getAttribute('aria-pressed') !== 'true'; attr(event.currentTarget, 'aria-pressed', String(on)); stage.setSound(on); };
$('obsCanvas').onclick = () => { if (stage.sceneId) openScene(stage.sceneId, { seek: false }); };
$('obsTabFloor').onclick = () => tab('floor'); $('obsTabScene').onclick = () => tab('scene');
document.querySelector('.obs-tabs').addEventListener('keydown', event => { if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || $('obsTabScene').hidden) return; event.preventDefault(); event.stopPropagation(); const name = $('obsTabFloor').getAttribute('aria-selected') === 'true' ? 'scene' : 'floor'; tab(name); $(name === 'scene' ? 'obsTabScene' : 'obsTabFloor').focus(); });
$('obsSheetClose').onclick = closeSheet; $('obsSheetClose').append(glyph('x')); $('obsSound').append(glyph('volume', 18)); $('obsHelpClose').append(glyph('x')); $('obsPlayPause').append(glyph('play', 18));
$('obsHelpClose').onclick = () => $('obsHelp').close();
const COMPACT = 'rizztv.observatory.compact';
function compact(on) { show($('obsLaneBody'), !on); attr($('obsCompactBtn'), 'aria-pressed', String(on)); text($('obsCompactBtn'), on ? 'Show lanes' : 'Hide lanes'); try { localStorage.setItem(COMPACT, on ? '1' : '0'); } catch { /* private browsing */ } changed(); }
$('obsCompactBtn').onclick = () => compact(!$('obsLaneBody').hidden);
let stored = null; try { stored = localStorage.getItem(COMPACT); } catch { /* private browsing */ }
phone.addEventListener('change', () => { $('obsSide').classList.remove('is-sheet'); tab(editor.sceneId && !phone.matches ? 'scene' : 'floor'); });

window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  const view = current(); if (!view || starting || document.querySelector('dialog[open], .rz-cc-drawer:not([hidden])')) return;
  const el = event.target, take = () => { event.preventDefault(); event.stopPropagation(); };
  if (event.key === 'Escape') { if (!typing(el) && $('obsSide').classList.contains('is-sheet')) { take(); closeSheet(); } return; }
  if (typing(el) || el.closest?.('.rz-shell, .rz-drawer')) return;
  const onButton = /^(BUTTON|A|SUMMARY)$/.test(el.tagName);
  switch (event.key.toLowerCase()) {
    case ' ': if (onButton) return; take(); leaveFollow(); premiere = false; stage.toggle(); break;
    case 'arrowleft': take(); stepScene(-1); break;
    case 'arrowright': take(); stepScene(1); break;
    case 'arrowdown': case 'arrowup': if (!editor.sceneId || $('obsEditor').hidden) return; take(); editor.step(event.key === 'ArrowDown' ? 1 : -1); break;
    case 'e': if (replay) return; take(); if (!editor.sceneId || $('obsEditor').hidden) openScene(editor.sceneId || stage.sceneId || view.scenes[0].sceneId, { seek: false }); editor.editCurrent(); break;
    case 'l': if (replay) return; take(); if (!editor.sceneId) openScene(stage.sceneId || view.scenes[0].sceneId, { seek: false }); editor.toggleLock(); break;
    case 'u': if (replay) return; take(); if (editor.sceneId) editor.undoScene(); break;
    case 'f': if (isOver(view.status) || replay) return; take(); startFollow(); break;
    case '/': if (replay) return; take(); $('obsCommandInput').focus(); break;
    case '?': take(); $('obsHelp').showModal(); break;
    default:
  }
}, true);

/* -------------------------------------------------------------------- clock */
setInterval(() => {
  const view = current(); if (!view || document.hidden || starting) return;
  if (replay) { const now = performance.now(); if (replay.playing) { moveReplay(replay.at + (now - replay.last) * Number($('obsReplaySpeed').value)); if (replay.at >= replay.total) { replay.playing = false; text($('obsPlayPauseBtn'), 'Play again'); } } replay.last = now; drawLanes(current()); drawClocks(current()); return; }
  directCut();
  if (isActive(view.status)) { drawClocks(view); drawLanes(view); }
}, 250);
// A quiet safety net in case the stream is down or an event was missed.
setInterval(() => { if (!id || document.hidden || !model.live) return; if (!streamOk || !isOver(model.live.status)) askLive(); if (model.live.episodeReady && model.live.episodeRev !== episodeRev) askEpisode(); }, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { askLive(); changed(); } });
addEventListener('resize', changed);
addEventListener('beforeunload', event => { if (editor.dirty) event.preventDefault(); });

// Read-only view of the page for browser tests.
window.__observatory = { get state() { return { id, follow, replay: !!replay, episodeRev, time: stage.time, playing: stage.playing, sceneId: stage.sceneId, frames: stage.frames, problem: stage.problem, painted: strip.painted, streamOk, receipts: receipts.map(({ state, message, ids, again, kept }) => ({ state, message, ids, again, kept })) }; }, get live() { return model.live; }, dropStream() { source?.dispatchEvent(new Event('error')); } };

try {
  compact(stored === '1');
  const productions = await refreshList(), asked = new URLSearchParams(location.search).get('productionId');
  await select(asked || productions.find(p => isActive(p.status) || p.status === 'paused')?.productionId || null);
} catch (error) { say(`The production service did not answer. ${error.message}`); changed(); }
