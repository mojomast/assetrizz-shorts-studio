import { sampleMotion, generateMotion, normalizeMotion } from '/lib/motions.mjs';
import { drawFrame } from '/core/tv-frame.mjs';
import { prepareCast } from '/core/tv-rigs.mjs';
import { syncStage, absorbStage } from '/lib/stage.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const context = document.querySelector('canvas').getContext('2d');
const uid = () => 'motion-' + crypto.getRandomValues(new Uint32Array(2)).join('-');
const clamp = (n, max) => Math.max(-max, Math.min(max, n));
const currentLine = () => episode.lines[+$('line').value];
const currentKey = () => clip.keys.find(k => k.at === phase);
const time = () => phase * clip.duration;
const pose = () => currentKey() || sampleMotion(clip, time());
let network, episode, audition, station, clip, phase = 0, animation, dirty = false, castErrors = [];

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
function motionContext() {
  const patch = { selectedActors: [], selectedTracks: ['motion'], playhead: 0 };
  try {
    const seat = Number($('seat').value);
    const actorId = Number.isInteger(seat) && seat >= 0
      ? (episode?.stage?.actors?.[seat]?.id || episode?.cast?.[seat] || '') : '';
    patch.selectedActors = actorId ? [actorId] : [];
    patch.motionId = clip?.id || '';
    const lineIndex = +$('line').value;
    const line = episode?.lines?.[lineIndex];
    const start = episode ? episode.lines.slice(0, lineIndex).reduce((sum, l) => sum + Number(l.duration || 0), 0) : 0;
    const offset = Math.min(time(), line?.duration ?? 0);
    patch.playhead = Math.max(0, start + (Number.isFinite(offset) ? offset : 0));
  } catch { /* partial state while loading */ }
  return patch;
}
function reportMotion(force = false) {
  if (!episode) return;
  reportContext(motionContext(), force);
}

function status(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

function changed() {
  if (!episode.motions.includes(clip)) episode.motions.push(clip);
  dirty = true;
  $('save').disabled = false;
  status('Unsaved changes');
}

async function request(init) {
  const response = await fetch('/api/tv', init);
  if (response.status === 409) throw Error('Network changed. Export your motion before reloading.');
  const data = await response.json();
  if (!response.ok || data.error) throw Error(data.error || response.statusText);
  return data;
}

$('save').onclick = async () => {
  pause();
  main.inert = true;
  $('save').disabled = true;
  status('Saving…');
  try {
    network = await request({
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision:network.revision, operations:[{type:'episode.save', episode}]})
    });
    dirty = false;
    status('Saved');
  } catch (error) {
    status(error.message, true);
  } finally {
    main.inert = false;
    $('save').disabled = !dirty;
  }
};
window.addEventListener('beforeunload', event => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = true;
  }
});

// The actor's rest positions are in canonical rig pixels, not viewport pixels.
const limbs = {
  left_wrist:  {rest:[234,895], root:[265,513]},
  right_wrist: {rest:[652,895], root:[625,513]},
  left_ankle:  {rest:[354,1590], root:[354,930]},
  right_ankle: {rest:[535,1590], root:[535,930]}
};
function svg(parent, type, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  $(parent).append(el);
  return el;
}
for (const [joint, limb] of Object.entries(limbs)) {
  const left = joint.startsWith('left');
  const color = left ? '#70d4ff' : '#d6a3ff';
  const leg = joint.endsWith('ankle');
  limb.limit = leg ? 300 : 650;
  limb.path = svg(leg ? 'legs' : 'arms', 'path', {
    fill:'none', stroke:color, 'stroke-opacity':'.7', 'stroke-width':leg ? 86 : 70, 'stroke-linecap':'round', 'stroke-linejoin':'round'
  });
  limb.handle = svg('handles', 'circle', {r:52, fill:'#131b29', stroke:color, 'stroke-width':23, 'data-joint':joint});
  const label = document.createElement('label');
  label.textContent = (left ? 'L ' : 'R ') + (leg ? 'ankle' : 'wrist');
  label.style.color = color;
  $('offsets').append(label);
  limb.fields = ['X','Y'].map((axis, i) => {
    const input = document.createElement('input');
    Object.assign(input, {id:joint + axis, type:'number', min:-limb.limit, max:limb.limit, step:'any'});
    input.setAttribute('aria-label', joint.replace('_',' ') + ' ' + axis);
    if (!i) label.htmlFor = input.id;
    input.onfocus = pause;
    input.onchange = () => edit(key => { key[joint][i] = clamp(+input.value, limb.limit); });
    $('offsets').append(input);
    return input;
  });
}

function renderRig(p) {
  $('head').setAttribute('transform', `rotate(${p.head_angle} 445 414)`);
  $('angle').value = p.head_angle;
  $('degrees').textContent = `${Math.round(p.head_angle)}°`;
  for (const [joint, limb] of Object.entries(limbs)) {
    const [x,y] = limb.rest.map((v,i) => v + p[joint][i]);
    const [sx,sy] = limb.root;
    const bend = joint.startsWith('left') ? -1 : 1;
    const flex = joint.endsWith('ankle') ? 25 : 68;
    limb.path.setAttribute('d', `M${sx} ${sy} L${(sx+x)/2+bend*flex} ${(sy+y)/2+flex} L${x} ${y}`);
    limb.handle.setAttribute('cx', x);
    limb.handle.setAttribute('cy', y);
    limb.fields.forEach((input,i) => { input.value = +p[joint][i].toFixed(2); });
  }
}

let drag;
function point(event) {
  return new DOMPoint(event.clientX,event.clientY).matrixTransform($('rig').getScreenCTM().inverse());
}
$('rig').onpointerdown = event => {
  const joint = event.target.closest('[data-joint]')?.dataset.joint;
  if (!joint || event.button || drag) return;
  pause();
  drag = {joint, origin:point(event), value:pose()[joint], pointer:event.pointerId};
  $('rig').setPointerCapture(event.pointerId);
};
$('rig').onlostpointercapture = () => { drag = null; };
$('rig').onpointermove = event => {
  if (event.pointerId !== drag?.pointer) return;
  const {joint, origin, value} = drag;
  const {x,y} = point(event);
  edit(key => {
    if (joint === 'head_angle') key.head_angle = clamp(Math.round(value + (x-origin.x)/4), 60);
    else key[joint] = [x-origin.x,y-origin.y].map((delta,i) => clamp(Math.round(value[i]+delta), limbs[joint].limit));
  });
};

function target() {
  const seat = +$('seat').value;
  const line = currentLine();
  audition.motions = episode.motions.includes(clip) ? episode.motions : [...episode.motions, clip];
  if (!episode.cast.length) {
    $('castStatus').textContent = 'Add an actor on Stage to audition this motion.';
    $('assigned').textContent = 'No actor';
    $('apply').disabled = true;
    return;
  }
  const id = line.clips?.[seat] || 'auto';
  const rig = episode.rigs?.[seat];
  const cutoff = line.duration < clip.duration ? ` · Line ends at ${line.duration}s` : '';
  $('castStatus').textContent = castErrors.join(' ') || (rig || episode.stage ? `Previewing on ${rig?.base ?? episode.cast[seat]}${cutoff}` : 'Cast a rig in TV Producer to see this motion on air.');
  $('assigned').textContent = `Assigned: ${episode.motions.find(m => m.id === id)?.name || id}`;
  $('apply').disabled = id === clip.id;
  // Audition the selected seat without changing the actual line until Apply.
  audition.lines = episode.lines.map(item => ({...item}));
  const targetLine = audition.lines[+$('line').value];
  targetLine.clips = episode.cast.map((_,i) => line.clips?.[i] ?? 'auto');
  targetLine.clips[seat] = clip.id;
  if (audition.stage) absorbStage(audition);
}

function preview() {
  const start = episode.lines.slice(0,+$('line').value).reduce((sum,l) => sum+l.duration,0);
  drawFrame(context, audition, station, start + Math.min(time(),currentLine().duration-.00001));
}
$('seat').onchange = $('line').onchange = () => { target(); preview(); reportMotion(true); };
$('apply').onclick = () => {
  const line = currentLine();
  line.clips ??= episode.cast.map(() => 'auto');
  line.clips[+$('seat').value] = clip.id;
  if (episode.stage) absorbStage(episode);
  changed();
  target();
  status('Applied · Save changes to publish');
  reportMotion(true);
};

function markers() {
  $('markers').replaceChildren(...clip.keys.map((key,i) => {
    const button = document.createElement('button');
    button.style.left = `${key.at*100}%`;
    button.title = `Key ${i+1} · ${(key.at*clip.duration).toFixed(3)} s`;
    button.setAttribute('aria-label', button.title);
    button.onclick = () => { seek(key.at); reportMotion(true); };
    return button;
  }));
}
function paint() {
  const key = currentKey();
  const index = clip.keys.indexOf(key);
  $('keyLabel').textContent = key ? `Key ${index+1} / ${clip.keys.length}` : 'Between keys';
  $('remove').disabled = !key || clip.keys.length === 1;
  $('add').disabled = !!key || clip.keys.length >= 100;
  $('ease').value = key?.ease || 'smooth';
  $('time').textContent = `${time().toFixed(2)} / ${clip.duration.toFixed(2)} s`;
  $('cursor').style.left = `${phase*100}%`;
  $('seek').value = phase;
  $('markers').querySelector('.active')?.classList.remove('active');
  $('markers').children[index]?.classList.add('active');
  renderRig(pose());
  preview();
}
function edit(update) {
  pause();
  let key = currentKey();
  if (!key) {
    if (clip.keys.length >= 100) {
      status('100 keys maximum. Select or remove a key.', true);
      return paint();
    }
    key = {...sampleMotion({...clip, loop:false},time()), at:phase, ease:'smooth'};
    clip.keys.push(key);
    clip.keys.sort((a,b) => a.at-b.at);
    markers();
  }
  update(key);
  changed();
  paint();
}
$('angle').oninput = () => edit(key => { key.head_angle = +$('angle').value; });
$('ease').onchange = () => edit(key => { key.ease = $('ease').value; });
$('reset').onclick = () => edit(key => {
  key.head_angle = 0;
  for (const joint in limbs) key[joint] = [0,0];
});
$('add').onclick = () => edit(() => {});
$('remove').onclick = () => {
  pause();
  const index = clip.keys.indexOf(currentKey());
  clip.keys.splice(index,1);
  markers();
  changed();
  seek((clip.keys[index] || clip.keys.at(-1)).at);
};

function pause() {
  cancelAnimationFrame(animation);
  animation = null;
  $('play').textContent = '▶ Play';
}
function seek(at) {
  pause();
  phase = at;
  paint();
}
$('prev').onclick = () => { seek(clip.keys.findLast(k => k.at < phase)?.at ?? 0); reportMotion(true); };
$('next').onclick = () => { seek(clip.keys.find(k => k.at > phase)?.at ?? 1); reportMotion(true); };
$('seek').oninput = () => seek(+$('seek').value);
$('seek').onchange = () => reportMotion(true);
$('track').onclick = event => {
  if (event.target !== $('track')) return;
  seek(Math.min(1,Math.max(0,event.offsetX/$('track').clientWidth)));
  reportMotion(true);
};
$('play').onclick = () => {
  if (animation != null) return pause();
  const origin = performance.now() - (phase === 1 ? 0 : time()*1000);
  $('play').textContent = 'Ⅱ Pause';
  function tick(now) {
    const progress = Math.max(0,(now-origin)/(clip.duration*1000));
    phase = clip.loop ? progress%1 : Math.min(1,progress);
    paint();
    if (phase === 1) pause();
    else animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
};

function selectClip(item, create = false) {
  clip = item;
  if (create) changed();
  const clips = episode.motions.length ? episode.motions : [clip];
  $('library').replaceChildren(...clips.map(m => new Option(m.name,m.id)));
  $('library').value = clip.id;
  $('name').value = clip.name;
  $('duration').value = clip.duration;
  $('loop').checked = clip.loop;
  $('create').disabled = $('import').disabled = clips.length >= 64;
  target();
  markers();
  seek(clip.keys[0].at);
  reportMotion();
}
$('library').onchange = () => {
  selectClip(episode.motions.find(m => m.id === $('library').value));
  reportMotion(true);
};
$('name').onchange = () => {
  clip.name = $('name').value.trim() || clip.name;
  $('name').value = clip.name;
  $('library').selectedOptions[0].textContent = clip.name;
  changed();
  target();
};
$('duration').onchange = () => {
  pause();
  clip.duration = Math.max(.2,Math.min(30,+$('duration').value));
  $('duration').value = clip.duration;
  changed();
  target();
  markers();
  paint();
};
$('loop').onchange = () => {
  clip.loop = $('loop').checked;
  changed();
  paint();
};
$('create').onclick = () => {
  pause();
  $('generate').reset();
  $('gesture').onchange();
  $('generator').showModal();
};
$('gesture').onchange = () => {
  $('newName').placeholder = $('gesture').value;
  $('intensity').disabled = $('side').disabled = $('gesture').value === 'Blank';
};
$('cancel').onclick = () => $('generator').close();
$('generate').onsubmit = event => {
  event.preventDefault();
  const gesture = $('gesture').value.toLowerCase();
  const options = {
    id:uid(), name:$('newName').value.trim() || $('gesture').value,
    duration:+$('length').value, loop:$('repeat').checked
  };
  const item = gesture === 'blank' ? normalizeMotion({...options, keys:[{at:0}]}) :
    generateMotion({...options, gesture, side:$('side').value.toLowerCase(), intensity:+$('intensity').value});
  $('generator').close();
  selectClip(item, true);
};
$('import').onclick = () => { pause(); $('file').click(); };
$('file').onchange = async () => {
  const file = $('file').files[0];
  if (!file) return;
  $('file').value = '';
  main.inert = true;
  try {
    if (file.size > 512*1024) throw Error('Choose a motion JSON file under 512 KB.');
    const input = JSON.parse(await file.text());
    selectClip(normalizeMotion({...input, id:uid()}), true);
  } catch (error) {
    status(error.message, true);
  } finally {
    main.inert = false;
  }
};
$('export').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(clip,null,2)], {type:'application/json'}));
  link.download = `${clip.id}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

async function openEpisode(id) {
  pause();
  main.inert = true;
  $('save').disabled = true;
  dirty = false;
  status('Loading cast…');
  const source = network.episodes.find(e => e.id === id) || network.episodes[0];
  episode = structuredClone(source);
  if (episode.stage) syncStage(episode);
  episode.motions ??= [];
  station = network.stations.find(st => st.playlist.includes(episode.id)) || network.stations[0];
  $('episode').value = episode.id;
  const params = new URLSearchParams(location.search);
  params.set('episodeId', episode.id);
  const query = '?' + params.toString();
  history.replaceState(null,'',query + location.hash);
  $('casting').href = $('producer').href = '/produce.html' + query;
  $('stageLink').href = '/stage.html' + query;
  $('libraryLink').href = '/library.html' + query;
  $('line').replaceChildren(...episode.lines.map((l,i) => new Option(`${i+1} · ${episode.cast[l.speaker] ?? 'No speaker'}: ${l.text} (${l.duration}s)`,i)));
  const pair = episode.cast.length === 2 && !episode.stage;
  $('seat').replaceChildren(...episode.cast.map((name,i) => new Option(`${pair ? (i ? 'Right' : 'Left') : i+1} · ${name}`,i)));
  $('seat').disabled = !episode.cast.length;
  if (!episode.cast.length) $('seat').add(new Option('No actor', '-1'));
  else $('seat').value = Math.max(0, episode.rigs?.findIndex(Boolean) ?? 0);
  const ctx = window.RizzShell?.getContext?.();
  const cursor = ctx?.episodeId === episode.id ? ctx : null;
  if (cursor) {
    const seat = episode.cast.findIndex((name,i) => cursor.selectedActors.includes(episode.stage?.actors?.[i]?.id || name));
    if (seat >= 0) $('seat').value = seat;
    let end = 0;
    const targetLine = episode.lines.findIndex(l => (end += Number(l.duration)) > cursor.playhead);
    if (targetLine >= 0) $('line').value = targetLine;
  }
  try {
    // The cast cache is keyed by the exact episode object passed to drawFrame.
    audition = structuredClone(episode);
    castErrors = (await prepareCast(audition)).errors;
    selectClip(episode.motions.find(m=>m.id===cursor?.motionId) || episode.motions[0] || generateMotion({id:uid(), name:'Wave', gesture:'wave', loop:true}));
    status(episode.motions.length ? 'Saved' : 'Starter motion · Edit or apply to keep');
    main.hidden = false;
  } catch (error) {
    status(error.message,true);
  } finally {
    main.inert = false;
  }
}
$('episode').onchange = () => {
  if (dirty && !confirm('Discard unsaved motions and line assignments?')) {
    $('episode').value = episode.id;
    return;
  }
  openEpisode($('episode').value);
};
try {
  network = await request();
  $('episode').replaceChildren(...network.episodes.map(e => new Option(e.title,e.id)));
  await openEpisode(new URLSearchParams(location.search).get('episodeId'));
} catch (error) {
  status(error.message,true);
}
