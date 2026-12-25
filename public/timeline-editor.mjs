import {drawFrame} from './core/tv-frame.mjs';
import {syncAudio} from './core/tv-audio.mjs';
import {clamp, cuts, editTimeline, round, snap, addCues} from '/lib/tv-timeline.mjs';
import {openingSequence, defaultCue, normalizeCues, cueCatalog, cueTextLimits} from '/lib/graphics.mjs';
import {resolveArtDirection} from './core/tv-art.mjs';
import {laneNames, mountCueFields, pickCue} from './cue-editor.mjs';
import {createPlayer, stillTime} from './graphics-preview.mjs';
import {syncStage, absorbStage} from '/lib/stage.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const ctx = document.querySelector('canvas').getContext('2d');
const labels = {lines:'Line', cues:'Graphic', markers:'Marker'};
const locked = {}, past = [], future = [], waves = new Map();
let network, draft, saved, times, total, scale, extent, gesture;
let time = 0, playing = false, animation, track = 'lines', index = 0;
const message = text => $('status').textContent = text;
const selected = () => draft[track][index];
// Graphics animate in, so inspect them once they have settled.
const viewAt = (key,i) => key === 'cues' ? stillTime(draft.cues[i]) : at(key,i);
// Selecting a graphic parks the playhead inside it; new graphics still start at its in point.
const insertTime = () => track === 'cues' && draft.cues?.[index] && Math.abs(time - viewAt('cues',index)) < 1e-6 ? at('cues',index) : time;
const at = (key,i) => key === 'lines' ? times[i] : key === 'markers' ? draft.markers[i].time : draft.cues[i].start;
const keyFor = (key,i) => `${key}:${i}`;
const snapshot = () => ({draft,track,index,time});
const options = () => ({locked,ripple:$('ripple').checked});
const changesLocked = state => Object.keys(labels).some(k => locked[k] && state.draft[k] !== draft[k]);
function stamp(seconds) {
  const ticks = Math.round(seconds*100);
  return `${Math.floor(ticks/6000)}:${((ticks%6000)/100).toFixed(2).padStart(5,'0')}`;
}

// Additive shell context reporting (no-op when the shell is absent).
let pendingShellContext = null;
function reportContext(patch, force = false) {
  try {
    if (!window.RizzShell) { pendingShellContext = { patch, force }; return; }
    pendingShellContext = null;
    if (force) window.RizzShell.setContext?.(patch);
    else window.RizzShell.setPageContext?.(patch);
  } catch { /* shell may still be booting */ }
}
addEventListener('rz:shell-ready', () => {
  const pending = pendingShellContext;
  pendingShellContext = null;
  if (!pending) return;
  try {
    if (pending.force) window.RizzShell?.setContext?.(pending.patch);
    else window.RizzShell?.setPageContext?.(pending.patch);
  } catch { /* non-blocking */ }
}, { once: true });
function timelineContext() {
  const patch = { selectedTracks: [track], playhead: Math.max(0, Number(time) || 0) };
  let item = null;
  try {
    item = track === 'lines' ? draft?.lines?.[index] : draft?.[track]?.[index];
  } catch { item = null; }
  if (track === 'lines' && item) {
    if (item.sceneId) patch.sceneId = item.sceneId;
  } else {
    patch.sceneId = '';
  }
  if (item && track !== 'markers') {
    const start = Number(track === 'lines' ? times?.[index] : (item.start ?? item.time));
    const duration = Number(item.duration);
    patch.timeRange = Number.isFinite(start) && start >= 0 && Number.isFinite(duration) && duration > 0
      ? { start, end: start + duration } : null;
  } else {
    patch.timeRange = null;
  }
  return patch;
}
function reportTimeline(force = false) {
  if (!draft) return;
  reportContext(timelineContext(), force);
}

function reveal(seconds) {
  const x = seconds * scale, scroller = $('scroll');
  if (x < scroller.scrollLeft || x > scroller.scrollLeft + scroller.clientWidth - 8)
    scroller.scrollLeft = x - scroller.clientWidth / 4;
}

function preview(t = time, follow = false, episode = draft) {
  const boundaries = episode === draft ? times : cuts(episode);
  const length = boundaries.at(-1);
  time = clamp(t,0,length);
  $('seek').max = length;
  $('seek').value = time;
  $('clock').textContent = `${stamp(time)} / ${stamp(length)}`;
  $('head').style.left = `${time * scale}px`;
  if (follow) reveal(time);
  const frame = Math.min(time,length - .00001);
  drawFrame(ctx,episode,network.stations[$('station').selectedIndex],frame);
  syncAudio(episode,time,playing && $('sound').checked);
  const line = episode.lines[boundaries.findIndex(t => t > frame) - 1];
  $('caption').textContent = line.silent ? `Silent action: ${line.action || 'stage beat'}` : `${episode.cast[line.speaker] ?? 'No speaker'}: ${line.text}`;
}

function pause() {
  cancelAnimationFrame(animation);
  playing = false;
  $('play').textContent = 'Play';
  syncAudio(draft,time,false);
}
$('play').onclick = () => {
  if (playing) return pause();
  playing = true;
  $('play').textContent = 'Pause';
  const origin = performance.now() - (time >= total ? 0 : time * 1000);
  function tick() {
    preview((performance.now()-origin)/1000,true);
    if (time >= total) pause();
    else animation = requestAnimationFrame(tick);
  }
  tick();
};
$('seek').oninput = () => { pause(); preview($('seek').valueAsNumber,true); };
$('seek').onchange = () => reportTimeline(true);
$('home').onclick = () => { pause(); preview(0,true); reportTimeline(true); };
$('station').onchange = $('sound').onchange = () => preview();
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });

// Decode once per recording. Cache peak envelopes rather than decoded buffers.
async function decode(audio) {
  const bytes = Uint8Array.from(atob(audio.split(',')[1]), c => c.charCodeAt(0));
  const decoder = new OfflineAudioContext(1,1,16000);
  const buffer = await decoder.decodeAudioData(bytes.buffer);
  const peaks = new Float32Array(Math.ceil(Math.min(30,buffer.duration)*200));
  for (let c=0; c<buffer.numberOfChannels; c++) {
    const samples = buffer.getChannelData(c);
    for (let i=0; i<Math.min(samples.length,peaks.length*80); i++) {
      const n = Math.floor(i/80);
      peaks[n] = Math.max(peaks[n],Math.abs(samples[i]));
    }
  }
  return peaks;
}

function place(el,start,width) {
  el.style.left = `${start*scale}px`;
  el.style.width = `${Math.max(2,width)}px`;
}

async function waveform(line,start) {
  const el = document.createElement(line.audio ? 'canvas' : 'span');
  const width = line.duration * scale;
  place(el,start,width-1);
  $('audio').append(el);
  if (!line.audio) { el.textContent = 'No WAV'; return; }
  el.setAttribute('aria-label','Linked WAV waveform');
  if (!waves.has(line.audio)) waves.set(line.audio,decode(line.audio).catch(() => null));
  const peaks = await waves.get(line.audio);
  if (!el.isConnected) return;
  if (!peaks) {
    const warning = document.createElement('span');
    warning.textContent = 'Unreadable WAV';
    place(warning,start,width-1);
    el.replaceWith(warning);
    return;
  }
  el.width = Math.ceil(width);
  el.height = 40;
  const g = el.getContext('2d');
  g.fillStyle = '#68ebc9';
  const step = line.duration * 200 / el.width;
  for (let x=0; x<el.width && x*step<peaks.length; x++) {
    let peak = 0;
    for (let i=Math.floor(x*step); i<(x+1)*step && i<peaks.length; i++) peak = Math.max(peak,peaks[i]);
    const height = Math.max(1,Math.sqrt(peak)*38);
    g.fillRect(x,20-height/2,1,height);
  }
}

function inspect() {
  const item = selected(), line = track === 'lines', marker = track === 'markers';
  $('clip').value = keyFor(track,index);
  $('description').textContent = line ? `${draft.cast[item.speaker] ?? 'No speaker'} · ${item.shot} · ${item.text}` :
    marker ? 'Production note · hidden from broadcast' : `${item.type} · ${item.title} ${item.detail ?? ''}`;
  $('positionLabel').hidden = !line;
  $('speakerLabel').hidden = !line;
  $('speaker').disabled = !line || !!locked.lines || !draft.cast.length;
  if (line) $('speaker').value = item.speaker;
  $('position').max = draft.lines.length;
  $('position').value = index+1;
  $('start').value = round(at(track,index));
  $('start').disabled = line || !!locked[track];
  $('durationLabel').hidden = marker;
  $('duration').value = marker ? '' : round(item.duration);
  $('duration').min = line ? 1 : .1;
  $('duration').max = line ? 30 : 15000;
  $('nameLabel').hidden = !marker;
  $('name').value = item.label ?? '';
  $('cueTitleLabel').hidden = track !== 'cues';
  $('cueDetailLabel').hidden = track !== 'cues';
  $('cueDesk').hidden = track !== 'cues';
  if (track === 'cues') {
    const {copy, label, purpose, lane, minDuration} = cueCatalog[item.type], limits = cueTextLimits(item.type);
    $('cueTitle').maxLength = limits.title;
    $('cueDetail').maxLength = limits.detail;
    $('cueTitle').value = item.title ?? '';
    $('cueDetail').value = item.detail ?? '';
    $('cueTitleLabel').firstElementChild.textContent = copy.title;
    $('cueDetailLabel').firstElementChild.textContent = copy.detail;
    $('description').textContent = `${label} · ${laneNames[lane].toLowerCase()}`;
    $('cueNote').textContent = `${purpose}.${item.duration < minDuration ? ` Reads best at ${minDuration} seconds or longer.` : ''}`;
    $('cueType').disabled = !!locked.cues;
    cueFields.set(item,{locked:!!locked.cues,...cueLook()});
    cuePlayer.refresh();
  }
  for (const id of ['name','cueTitle','cueDetail','duration','position','duplicate','remove']) $(id).disabled = !!locked[track];
  if (line && draft.lines.length === 1) $('remove').disabled = true;
  $('add').disabled = !!locked.markers;
  $('addCue').disabled = $('browseCues').disabled = $('opening').disabled = !!locked.cues;
  $('undo').disabled = !past.length || changesLocked(past.at(-1));
  $('redo').disabled = !future.length || changesLocked(future.at(-1));
  $('revision').textContent = `Revision ${network.revision} · ${draft === saved ? 'Saved' : 'Unsaved'}`;
  $('save').disabled = draft === saved;
  for (const button of $('board').querySelectorAll('button')) {
    button.setAttribute('aria-pressed',button.dataset.key === $('clip').value);
    button.setAttribute('aria-disabled',!!locked[button.parentNode.id]);
  }
}

function ruler() {
  const step = [0.25,.5,1,2,5,10,20,30,60,120,300,600,1200,3000,7500,15000].find(n => n*scale >= 54) ?? 15000;
  $('board').style.setProperty('--step',`${scale*step}px`);
  $('ruler').replaceChildren();
  const width = $('board').clientWidth || $('scroll').clientWidth || 1;
  const first = Math.max(0, Math.floor($('scroll').scrollLeft/(scale*step)));
  const last = Math.ceil(extent/step) + 1;
  for (let i=first; i<=last; i++) {
    const t = i*step, left = t*scale;
    if (t > extent + 1e-6) break;
    // Keep the last label inside the board instead of sticking past the scroller.
    if (left + 34 > width && i > 0) break;
    const tick = document.createElement('span');
    tick.style.left = `${left}px`;
    tick.textContent = `${+t.toFixed(3)}s`;
    $('ruler').append(tick);
  }
}
$('scroll').onscroll = ruler;

function render() {
  times = cuts(draft);
  total = times.at(-1);
  extent = Math.max(total,...(draft.markers ?? []).map(m => m.time),...(draft.cues ?? []).map(c => c.start+c.duration));
  const factor = $('zoom').valueAsNumber;
  scale = factor === 0 ? Math.min(240,Math.max(1,$('scroll').clientWidth-20)/extent) : 2**(factor/12-0.4);
  $('board').style.width = `${Math.max($('scroll').clientWidth,Math.ceil(extent*scale)+20)}px`;
  ruler();
  $('clip').replaceChildren();
  $('audio').replaceChildren();
  const rows = [], cueRows = [];
  // Lay out in time order without changing the broadcast stacking order.
  (draft.cues ?? []).map((c,i) => ({...c,i})).sort((a,b) => a.start-b.start).forEach(c => {
    let row = rows.findIndex(t => t<=c.start);
    if (row<0) row = rows.length;
    rows[row] = c.start+c.duration;
    cueRows[c.i] = row;
  });
  for (const key of Object.keys(labels)) {
    $(key).replaceChildren();
    const items = draft[key] ?? [];
    if (!items.length) $(key).textContent = key === 'markers' ? '  Add a marker at the playhead' : '  No timed graphics';
    items.forEach((item,i) => {
      const button = document.createElement('button');
      const start = at(key,i), id = keyFor(key,i);
      const title = item.text ?? item.title ?? item.label;
      const option = `${labels[key]} ${i+1} · ${round(start)}s · ${title}`;
      $('clip').add(new Option(option,id));
      button.dataset.key = id;
      button.title = option;
      button.setAttribute('aria-label',option);
      button.textContent = title;
      place(button,start,key === 'markers' ? 110 : item.duration*scale-1);
      if (key === 'lines') {
        button.dataset.speaker = item.speaker;
        button.textContent = `${i+1} · ${draft.cast[item.speaker] ?? 'No speaker'} · ${round(item.duration)}s`;
        const copy = document.createElement('small');
        copy.textContent = title;
        button.append(copy);
        waveform(item,start);
      } else if (key === 'cues') {
        button.style.top = `${cueRows[i]*48+4}px`;
      }
      for (const edge of key === 'lines' ? ['end'] : key === 'cues' ? ['start','end'] : []) {
        const handle = document.createElement('i');
        handle.dataset.edge = edge;
        handle.title = `Trim ${edge}`;
        button.append(handle);
      }
      $(key).append(button);
    });
  }
  document.querySelector('.grid').style.setProperty('--graphics',`${Math.max(1,rows.length)*48}px`);
  inspect();
  preview();
}

function choose(id) {
  pause();
  const [key,i] = id.split(':');
  track = key;
  index = Number(i);
  inspect();
  preview(viewAt(track,index));
  reveal(at(track,index));
  reportTimeline(true);
}
$('clip').onchange = () => choose($('clip').value);
$('jump').onclick = () => { choose($('clip').value); preview(at(track,index)); };
$('board').onclick = e => {
  const button = e.target.closest('button');
  if (button && !e.detail) choose(button.dataset.key);
};

function commit(type,value,key = track) {
  pause();
  const before = snapshot();
  try {
    if (type === 'speaker') {
      if (key !== 'lines' || locked.lines) return;
      // Keep canonical mutations out of shared undo snapshots and other tracks.
      const next = {...draft, lines:draft.lines.map(line => ({...line})), stage:structuredClone(draft.stage)};
      next.lines[index].speaker = value;
      draft = absorbStage(next);
    } else {
      draft = editTimeline(draft,{track:key,index,type,value},options());
    }
  } catch (error) {
    inspect();
    message(error.message);
    return;
  }
  past.push(before);
  if (past.length > 80) past.shift();
  future.length = 0;
  track = key;
  if (type === 'add') index = draft.markers.length-1;
  if (type === 'duplicate') index++;
  if (type === 'move' && track === 'lines') index = value;
  if (!draft[track]?.length) { track = 'lines'; index = 0; }
  index = Math.min(index,draft[track].length-1);
  render();
  const start = at(track,index);
  const target = type === 'end' ? start+selected().duration : type === 'title' || type === 'detail' ? viewAt(track,index) : start;
  preview(target);
  reveal(target);
  message(`${labels[key]} edited · local draft`);
  reportTimeline(true);
}

function historyStep(from,to) {
  if (!from.length || changesLocked(from.at(-1))) return;
  pause();
  to.push(snapshot());
  ({draft,track,index,time} = from.pop());
  render();
  reveal(time);
  message(from === past ? 'Edit undone' : 'Edit restored');
  reportTimeline(true);
}
$('undo').onclick = () => historyStep(past,future);
$('redo').onclick = () => historyStep(future,past);
$('duplicate').onclick = () => commit('duplicate');
$('remove').onclick = () => commit('delete');
$('duration').onchange = () => commit('end',at(track,index)+$('duration').valueAsNumber);
$('position').onchange = () => commit('move',$('position').valueAsNumber-1);
$('speaker').onchange = () => commit('speaker',+$('speaker').value);
$('start').onchange = () => commit('move',$('start').valueAsNumber);
$('name').onchange = () => commit('label',$('name').value);
$('cueTitle').onchange = () => commit('title',$('cueTitle').value,'cues');
$('cueDetail').onchange = () => commit('detail',$('cueDetail').value,'cues');
$('add').onclick = () => {
  commit('add',{time:round(time),label:`Note ${(draft.markers?.length ?? 0)+1}`},'markers');
  if (track === 'markers') $('name').select();
};
function addGraphicCues(cues, messageText) {
  pause();
  const before = snapshot();
  try {
    const previous = draft.cues?.length ?? 0;
    draft = addCues(draft, cues, options());
    past.push(before);
    if (past.length > 80) past.shift();
    future.length = 0;
    track = 'cues';
    index = previous + cues.length - 1;
    render();
    preview(viewAt('cues', previous));
    reveal(at('cues', previous));
    message(messageText);
    reportTimeline(true);
  } catch (error) { message(error.message); }
}
$('addCue').onclick = () => addGraphicCues([defaultCue('lower-third', round(insertTime()))], 'Graphic added · edit title and detail in the inspector');
// The preview station and the look this episode would air with.
const cueLook = () => { const station = network.stations[$('station').selectedIndex]; return {station,look:resolveArtDirection(draft.artDirection,station?.artDirection)?.id}; };
function replaceCue(cue, text) {
  if (track !== 'cues' || locked.cues) return;
  pause();
  const before = snapshot(), i = index;
  try { draft = {...draft,cues:normalizeCues(draft.cues.map((old,k) => k === i ? cue : old))}; }
  catch (error) { inspect(); message(error.message); return; }
  past.push(before);
  if (past.length > 80) past.shift();
  future.length = 0;
  render();
  preview(viewAt('cues',i));
  message(text ?? 'Graphic edited · local draft');
  reportTimeline(true);
}
const cueFields = mountCueFields($('cueFields'),{onChange:cue => replaceCue(cue)});
const cuePlayer = createPlayer();
cuePlayer.add($('cuePreview'),() => track === 'cues' && draft?.cues?.[index] ? {...selected(),start:0,duration:Math.min(selected().duration,12)} : null,{options:cueLook});
$('cueLoop').textContent = cuePlayer.playing ? 'Pause preview' : 'Play preview';
$('cueLoop').onclick = () => { cuePlayer.playing = !cuePlayer.playing; $('cueLoop').textContent = cuePlayer.playing ? 'Pause preview' : 'Play preview'; };
$('cueType').onclick = async () => {
  const before = selected(), sample = await pickCue({...cueLook(),title:'Change graphic',start:before.start});
  if (!sample || track !== 'cues' || selected() !== before || sample.type === before.type) return;
  // Keep the author's words and timing where the new template can hold them.
  const limits = cueTextLimits(sample.type), keep = {duration:sample.type === 'stinger' ? sample.duration : before.duration};
  if (before.title.length <= limits.title) keep.title = before.title;
  if (before.detail && before.detail.length <= limits.detail) keep.detail = before.detail;
  for (const key of ['kicker','icon']) if (before[key]) keep[key] = before[key];
  if (before.items && cueCatalog[sample.type].items) keep.items = before.items;
  replaceCue({...sample,...keep},`Changed to ${cueCatalog[sample.type].label.toLowerCase()} · local draft`);
};
$('browseCues').onclick = async () => {
  const cue = await pickCue({...cueLook(),start:round(Math.min(insertTime(),14999))});
  if (cue) addGraphicCues([cue],`${cueCatalog[cue.type].label} added · edit it below the preview`);
};
$('opening').onclick = () => addGraphicCues(openingSequence(draft, 0), 'Opening sequence added · bumper, tonight card and title lower-third');
for (const box of document.querySelectorAll('[data-lock]')) box.onchange = () => {
  locked[box.dataset.lock] = box.checked;
  inspect();
  message(box.checked ? 'Track locked · related history paused' : 'Track unlocked');
};

function snapPoints() {
  return [...times,...(draft.markers ?? []).map(m => m.time),...(draft.cues ?? []).flatMap(c => [c.start,c.start+c.duration])];
}
const pointerTime = e => (e.clientX-$('board').getBoundingClientRect().left)/scale;
function drag(e) {
  if (gesture?.id !== e.pointerId) return;
  const {button,points,origin,start,end,type} = gesture;
  const pointer = pointerTime(e);
  const align = t => $('snap').checked && !e.altKey ? snap(t,points,scale) : round(t);
  if (!button) return preview(align(pointer));
  if (locked[track] || Math.abs(pointer-origin)*scale < 3 && !gesture.moved) return;
  gesture.moved = true;
  let value = align((type === 'end' ? end : start) + pointer-origin);
  if (track === 'lines' && type === 'move') {
    value = times.findLastIndex(t => t<=pointer);
    value = clamp(value,0,draft.lines.length-1);
  }
  try {
    const next = editTimeline(draft,{track,index,type,value},options());
    const item = next[track][track === 'lines' && type === 'move' ? value : index];
    const pos = track === 'lines' ? cuts(next)[type === 'move' ? value : index] : item.time ?? item.start;
    const edge = type === 'end' ? pos+item.duration : pos;
    place(button,pos,track === 'markers' ? 110 : item.duration*scale-1);
    gesture.value = value;
    preview(edge,false,next);
    message(`${labels[track]} · ${round(pos)}s${item.duration ? ` · length ${round(item.duration)}s` : ''}`);
  } catch (error) { message(error.message); gesture.value = undefined; }
}
$('board').onpointerdown = e => {
  if (e.button !== 0 || gesture) return;
  pause();
  const button = e.target.closest('button');
  if (button) choose(button.dataset.key);
  const start = at(track,index);
  gesture = {id:e.pointerId,button,origin:pointerTime(e),start,end:start+selected().duration,
    points:snapPoints(),type:e.target.dataset.edge ?? 'move'};
  $('board').setPointerCapture(e.pointerId);
  drag(e);
};
$('board').onpointermove = drag;
$('board').onpointerup = $('board').onpointercancel = $('board').onlostpointercapture = e => {
  if (e.pointerId !== gesture?.id) return;
  const {type,value,moved} = gesture;
  gesture = null;
  if (!moved) { if (e.type === 'pointerup') reportTimeline(true); return; }
  if (e.type === 'pointerup' && value !== undefined) commit(type,value);
  else { render(); reportTimeline(true); }
};

function zoom() {
  render();
  reveal(time);
}
$('zoom').oninput = zoom;
$('fit').onclick = () => { $('zoom').value = 0; zoom(); };
window.addEventListener('resize',() => { if (draft) zoom(); });
window.addEventListener('keydown',e => {
  if (!draft || main.inert || gesture || e.target.matches('input,select,textarea') || e.altKey) return;
  const key = e.key.toLowerCase();
  let action;
  if (e.ctrlKey || e.metaKey) {
    if (key === 'z') action = e.shiftKey ? 'redo' : 'undo';
    if (key === 'y') action = 'redo';
    if (key === 's') action = 'save';
  } else if (key === ' ' && !e.target.matches('button')) action = 'play';
  else if (key === 'm') action = 'add';
  if (action) { e.preventDefault(); if (!e.repeat) $(action).click(); }
});

function openEpisode() {
  pause();
  saved = draft = network.episodes[$('episode').selectedIndex];
  syncStage(draft);
  const query = '?' + new URLSearchParams({episodeId:draft.id});
  $('stageLink').href = '/stage.html' + query;
  $('libraryLink').href = '/library.html' + query;
  $('directorLink').href = '/director.html' + query;
  $('scheduleLink').href = '/control.html' + query + '#programming';
  $('speaker').replaceChildren(...draft.cast.map((name,i) => new Option(name,i)), new Option('No speaker',-1));
  $('station').selectedIndex = Math.max(0,network.stations.findIndex(s => s.playlist.includes(draft.id)));
  waves.clear();
  past.length = future.length = 0;
  track = 'lines';
  index = time = 0;
  const cursor = window.RizzShell?.getContext?.();
  if (cursor?.episodeId === draft.id) {
    times = cuts(draft);
    track = cursor.selectedTracks.find(k=>Object.hasOwn(labels,k) && draft[k]?.length) || 'lines';
    time = Math.min(cursor.playhead, times.at(-1));
    for (let i=0; i<draft[track].length; i++) if (at(track,i)<=time) index=i;
  }
  $('scroll').scrollLeft = 0;
  zoom();
  message('Ready');
  reportTimeline(false);
}
$('episode').onchange = () => {
  if (draft !== saved && !confirm('Discard unsaved timeline edits?')) $('episode').value = draft.id;
  else openEpisode();
};
window.addEventListener('beforeunload',e => {
  if (draft !== saved) { e.preventDefault(); e.returnValue = true; }
});
async function request(options) {
  const response = await fetch('/api/tv',{cache:'no-store',...options});
  const result = await response.json();
  if (!response.ok) throw Error(result.error ?? `Request failed (${response.status})`);
  return result;
}
$('save').onclick = async () => {
  pause();
  main.inert = true;
  message('Saving…');
  try {
    const result = await request({method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision:network.revision,operations:[{type:'episode.save',episode:draft}]})});
    const updated = result.episodes.find(e => e.id === draft.id);
    if (draft.markers?.length && !updated.markers) throw Error('Server did not retain markers. Reload after updating the server.');
    network = result;
    saved = draft;
    inspect();
    message('Episode saved');
  } catch (error) { message(`Draft retained · ${error.message}`); }
  finally { main.inert = false; }
};

try {
  network = await request();
  for (const e of network.episodes) $('episode').add(new Option(e.title,e.id));
  for (const s of network.stations) $('station').add(new Option(s.name,s.id));
  const id = new URLSearchParams(location.search).get('episodeId');
  if (network.episodes.some(e => e.id === id)) $('episode').value = id;
  openEpisode();
  main.inert = false;
} catch (error) { message(`Cannot load timeline · ${error.message}`); }
