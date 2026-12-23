import {position, syncStage, toStage} from '/lib/stage.mjs';
import {assetId, stockClips} from '/lib/motions.mjs';
import {cuts} from '/lib/tv-timeline.mjs';
import {drawFrame} from '/core/tv-frame.mjs';
import {syncSoundCues} from '/core/tv-audio.mjs';
import {stageAt} from '/core/tv-stage.mjs';
import {locations,propCatalog} from '/core/scenery.mjs';
import {customLooksDefault,hasMods,selectBase,stockRig} from './manual-looks.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const ctx = document.querySelector('canvas').getContext('2d');
const overlay = $('guides'), pen = overlay.getContext('2d');
const uid = prefix => prefix + '-' + crypto.getRandomValues(new Uint32Array(2)).join('-');
const title = s => s[0].toUpperCase() + s.slice(1);
const message = text => $('status').textContent = text;
const press = (el,on) => el.setAttribute('aria-pressed',on);
const past = [], future = [];
let network, episode, station, saved, version, blocking, serial = 0;
let time = 0, times, index, selection, camera = false, animation, drag, soundOn = false;
const actors = () => episode.stage.actors;
const scenes = () => episode.stage.scenes;
const line = () => episode.lines[index];
const scene = () => scenes().find(s => s.id === line().sceneId);
const actor = () => actors().find(a => a.id === selection);
const item = () => scene().placements.find(p => p.actorId === selection) || scene().props.find(p => p.id === selection);
const key = () => item()?.path?.find(k => Math.abs(k.at-time)<.00001);
const length = () => times.at(-1);
const dirty = () => version !== saved;
const frameTime = () => Math.min(time,length()-.000001);
const stamp = t => `${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;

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
function selectionContext() {
  const patch = { selectedActors: [], selectedProps: [] };
  try {
    if (!episode) return patch;
    if (selection && actors().some(a => a.id === selection)) patch.selectedActors = [selection];
    else if (selection && scene()?.props.some(p => p.id === selection)) patch.selectedProps = [selection];
    const id = scene()?.id;
    if (id) patch.sceneId = id;
  } catch { /* partial state while loading */ }
  return patch;
}
function reportSelection() {
  reportContext(selectionContext());
}

function options(id,values,current) {
  $(id).replaceChildren(...values.map(v => typeof v==='string' ? new Option(title(v),v) : new Option(v.name,v.id)));
  if (current!==undefined) $(id).value = current;
}
function button(parent,label,active,click) {
  const b = document.createElement('button');
  b.textContent = label;
  b.title = label;
  b.onclick = click;
  press(b,active);
  $(parent).append(b);
  return b;
}
options('location',locations);
options('kind',propCatalog.map(([id,name])=>({id,name})));
options('shot',['auto','wide','left','right']);

// History owns editable fields only. Large recordings, motion libraries and graphics are immutable here.
function snapshot() {
  const lines = episode.lines.map(l => ({...l,focus:l.focus?.slice(),performances:l.performances && {...l.performances}}));
  return {lines,stage:structuredClone(episode.stage),time,selection,version};
}
function restore(state) {
  episode.stage = state.stage;
  episode.lines = state.lines;
  ({time,selection,version} = state);
  syncStage(episode);
  render();
}
function commit(before) {
  syncStage(episode);
  past.push(before);
  if (past.length>60) past.shift();
  future.length = 0;
  version = ++serial;
  message('');
  render();
}
function edit(fn) {
  pause();
  const before = snapshot();
  try { fn(); commit(before); }
  catch (error) { restore(before); message(error.message); }
}
function travel(from,to) {
  if (!from.length || drag) return;
  pause();
  to.push(snapshot());
  restore(from.pop());
  message('');
}
$('undo').onclick = () => travel(past,future);
$('redo').onclick = () => travel(future,past);
addEventListener('keydown',e => {
  if (main.inert || /INPUT|SELECT/.test(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='z') {
    e.preventDefault();
    $(e.shiftKey?'redo':'undo').click();
  } else if (e.code==='Space' && e.target===document.body) {
    e.preventDefault(); $('play').click();
  }
});

function hits() {
  return stageAt(episode,line(),frameTime()).items.reverse().map(p=>{
    const [w,h] = p.actor ? [190,390] : ({cup:[80,90],table:[340,176],bench:[414,209],
      counter:[482,178],lamp:[180,332],plant:[240,255],mic:[86,142],chair:[185,242],sign:[248,242]})[p.prop.kind] || [156,154];
    return {...p,w:w*p.scale,h:h*p.scale};
  });
}
function guides() {
  pen.clearRect(0,0,1280,720);
  const p = item();
  if (p?.path?.length && !p.ownerId) {
    pen.strokeStyle = '#ffcf70'; pen.lineWidth = 4; pen.setLineDash([10,8]);
    pen.beginPath(); pen.moveTo(p.x,p.y);
    for (const k of p.path) pen.lineTo(k.x,k.y);
    pen.stroke(); pen.setLineDash([]);
    pen.fillStyle = '#ffcf70';
    for (const k of [p,...p.path]) pen.fillRect(k.x-7,k.y-7,14,14);
  }
  for (const b of hits()) {
    const active = b.id===selection;
    pen.lineWidth = 3;
    pen.strokeStyle = '#0e2429';
    pen.fillStyle = active?'#72f2cc':'#fff';
    if (active) {
      pen.strokeStyle = '#72f2cc';
      pen.strokeRect(b.x-b.w/2,b.y-b.h,b.w,b.h);
      pen.strokeStyle = '#0e2429';
    }
    pen.beginPath(); pen.arc(b.x,b.y,active?12:8,0,Math.PI*2); pen.fill(); pen.stroke();
  }
}
function syncCues() {
  if (episode) syncSoundCues(episode, frameTime(), soundOn && animation !== null && animation !== undefined, { station });
}
function setSound(on) {
  soundOn = Boolean(on);
  $('soundToggle').setAttribute('aria-pressed', String(soundOn));
  $('soundToggle').textContent = soundOn ? 'Sound on' : 'Sound off';
}
$('soundToggle').onclick = () => { setSound(!soundOn); syncCues(); };
function draw() {
  // Keep the editing plane aligned with stage pixels without changing the program camera.
  drawFrame(ctx,camera?episode:blocking,station,frameTime());
  if (!camera) guides();
  $('seek').value = time;
  $('clock').textContent = `${stamp(time)} / ${stamp(length())}`;
  syncCues();
}
function mode(program) {
  camera = program;
  press($('block'),!camera); press($('camera'),camera);
  overlay.hidden = camera;
  $('hint').textContent = camera?'Program preview':'Drag to place · 1280 × 720';
  draw();
}
$('block').onclick = () => mode(false);
$('camera').onclick = () => mode(true);

function inspect() {
  const a = actor(), p = item(), k = key();
  $('empty').hidden = !!(a||p);
  $('identity').hidden = $('danger').hidden = !(a||p);
  $('type').textContent = a?'Actor':p?title(p.kind):'';
  $('actor').hidden = $('angle').hidden = $('mirror').hidden = !a;
  $('tint').hidden = !!a;
  $('transform').hidden = !p;
  if (!a && !p) return;
  $('remove').textContent = a?'Remove actor from episode':'Remove prop';
  $('name').value = a?.name??p.label??'';
  if (a) {
    $('visible').checked = !a.hidden;
    $('rig').value = a.rig?.base??'';
    $('clearMods').hidden = !hasMods(a.rig);
    $('place').textContent = p?'Take off this scene':'Place in this scene';
    options('clip',[...stockClips,...episode.motions??[]],line().performances?.[a.id]??'auto');
  } else $('color').value = p.color??'#efb35b';
  if (!p) return;
  const current = p.path?.length && time>(p.start??0) && position(p,time);
  $('target').textContent = k?`◆ ${stamp(k.at)}`:current?'At playhead':'Start';
  for (const field of ['x','y','scale']) $(field).value = +((current||k||p)[field]??1).toFixed(3);
  for (const field of ['z','start','end','rotation']) $(field).value = p[field]??'';
  $('flip').checked = !!p.flip;
  $('key').disabled = !!k || time<=(p.start??0) || !position(p,time);
  $('drop').disabled = !k;
  $('path').replaceChildren();
  if (p.path?.length) {
    button('path','Start',!k,()=>seek(p.start??0));
    for (const point of p.path) button('path',stamp(point.at),k===point,()=>seek(point.at));
  }
}
function roster() {
  for (const id of ['cast','props','focus']) $(id).replaceChildren();
  const active = new Set(hits().map(b=>b.id));
  for (const obj of [...actors(),...scene().props]) {
    const {id} = obj;
    const name = obj.name || obj.label || title(obj.kind);
    const label = active.has(id)?name:`${name} · ${obj.hidden?'hidden':'off'}`;
    const b = button(obj.kind?'props':'cast',label,id===selection,()=>{
      pause(); selection=id; render();
    });
    b.classList.toggle('dim',!active.has(id));
    button('focus',name,!!line().focus?.includes(id),()=>edit(()=>{
      const targets = new Set(line().focus);
      if (!targets.delete(id)) targets.add(id);
      line().focus = [...targets];
      delete line().camera;
    }));
  }
  if (!actors().length) $('cast').textContent = 'No actors';
  if (!scene().props.length) $('props').textContent = 'No props';
}
function script() {
  $('lineCount').textContent = `Line ${index+1} / ${episode.lines.length}`;
  $('lines').replaceChildren();
  episode.lines.forEach((l,i)=>{
    const b = button('lines',`${i+1} · ${episode.cast[l.speaker]??'No speaker'}`,i===index,()=>seek(times[i]));
    const copy = document.createElement('small');
    copy.textContent = b.title = l.silent ? `Silent action: ${l.action || 'stage beat'}` : l.text;
    b.append(copy);
  });
  const strip = $('lines'), current = strip.children[index];
  const offset = current.getBoundingClientRect().left-strip.getBoundingClientRect().left;
  if (offset<0 || offset+current.offsetWidth>strip.clientWidth) strip.scrollLeft += offset;
  $('removeLine').disabled = episode.lines.length===1;
  $('addLine').disabled = episode.lines.length>=500;
  options('speaker',[{name:'No speaker',id:''},...actors()],line().actorId??'');
  for (const id of ['duration','zoom','shot']) $(id).value = line()[id]??'';
  const textLabel = $('text').closest('label');
  if (textLabel?.firstChild) textLabel.firstChild.textContent = line().silent ? 'Silent action' : 'Dialogue';
  $('text').value = line().silent ? (line().action || '') : (line().text ?? '');
  $('silent').checked = !!line().silent;
  $('override').hidden = !line().camera;
}
function render() {
  times = cuts(episode);
  time = Math.min(time,length());
  index = times.findIndex(t=>t>frameTime())-1;
  // Rig loading is keyed by episode identity. Reuse one preview across frames and seeks.
  Object.assign(blocking,episode,{lines:episode.lines.slice(),cues:[]});
  blocking.lines[index] = {...line(),camera:{framing:'wide'},shot:'wide',focus:[],zoom:1,silent:true};
  selection = actor()?.id??item()?.id??actors()[0]?.id??scene().props[0]?.id;
  $('revision').textContent = `Rev ${network.revision} · ${dirty()?'Unsaved':'Saved'}`;
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  const legacy = !network.episodes.find(e=>e.id===episode.id)?.stage && saved!==null;
  $('save').textContent = legacy?'Convert & save':'Save episode';
  $('save').disabled = !legacy && !dirty();
  $('seek').max = length();
  options('scene',scenes(),scene().id);
  $('sceneName').value = scene().name;
  $('location').value = scene().location;
  $('lighting').replaceChildren();
  for (const light of ['day','dusk','night']) button('lighting',title(light),(scene().lighting??'day')===light,()=>edit(()=>scene().lighting=light));
  script(); roster(); inspect(); draw();
  reportSelection();
}

function pause() {
  cancelAnimationFrame(animation);
  animation = null;
  $('play').textContent = '▶ Play';
  if (episode) syncSoundCues(episode, time, false);
}
function seek(t) {
  pause(); time = t; render();
  reportContext({ playhead: Math.max(0, Number(time) || 0) }, true);
}
$('seek').oninput = () => seek($('seek').valueAsNumber);
$('play').onclick = () => {
  if (animation) return seek(time);
  const origin = performance.now()-(time>=length()?0:time)*1000;
  $('play').textContent = 'Ⅱ Pause';
  function tick(now) {
    time = Math.max(0,(now-origin)/1000);
    if (time>=length()) return seek(length());
    if (time<times[index] || time>=times[index+1]) render();
    else draw();
    animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
};
document.addEventListener('visibilitychange',()=>{ if (document.hidden && animation) seek(time); });
main.addEventListener('pointerdown',e=>{
  if (animation && e.target!==$('play') && !e.target.closest?.('#soundToggle')) pause();
},true);

function point(e) {
  const r = overlay.getBoundingClientRect();
  return {x:(e.clientX-r.left)*1280/r.width,y:(e.clientY-r.top)*720/r.height};
}
overlay.onpointerdown = e => {
  if (drag || e.button!==0) return;
  const {x,y} = point(e), boxes = hits();
  const b = boxes.find(b=>Math.hypot(x-b.x,y-b.y)<25) ||
    boxes.find(b=>Math.abs(x-b.x)<=b.w/2 && y<=b.y && y>=b.y-b.h);
  if (!b) return;
  selection = b.id;
  const owner = boxes.find(box=>box.id===item().ownerId);
  drag = {id:e.pointerId,before:snapshot(),x,y,owner};
  overlay.setPointerCapture(e.pointerId);
  roster(); inspect(); guides();
  reportSelection();
};
overlay.onpointermove = e => {
  if (drag?.id!==e.pointerId) return;
  const {x,y} = point(e);
  let dx = Math.round(x-drag.x), dy = Math.round(y-drag.y);
  if (!drag.changed && !dx && !dy) return;
  if (drag.owner) {
    const {rotation,scale,flip} = drag.owner;
    const r = rotation*Math.PI/180;
    [dx,dy] = [(dx*Math.cos(r)+dy*Math.sin(r))*(flip?-1:1)/scale,(dy*Math.cos(r)-dx*Math.sin(r))/scale];
  }
  if (!drag.changed) {
    drag.target = transformTarget();
    drag.originX = drag.target.x;
    drag.originY = drag.target.y;
    drag.changed = true;
  }
  drag.target.x = Math.round(drag.originX+dx);
  drag.target.y = Math.round(drag.originY+dy);
  $('x').value = drag.target.x; $('y').value = drag.target.y;
  draw();
};
overlay.onlostpointercapture = e => {
  if (drag?.id!==e.pointerId) return;
  const {changed,before} = drag;
  drag = null;
  if (changed) commit(before);
};
overlay.onpointercancel = () => {
  if (drag) restore(drag.before);
  drag = null;
};

function change(id,fn) {
  const el = $(id);
  el.onchange = () => edit(()=>{
    const value = el.value.trim();
    if (el.validity.rangeOverflow || el.validity.rangeUnderflow || el.validity.badInput) throw Error(`Check ${id} value`);
    fn(el.type==='checkbox'?el.checked:el.type==='number'?(value===''?undefined:+value):value);
  });
}
const required = v => {
  if (v===undefined || v==='') throw Error('Enter a value first.');
  return v;
};
change('location',v=>scene().location=v);
change('sceneName',v=>scene().name=required(v));
function assignScene(id) {
  line().sceneId = id;
  if (line().focus) line().focus = line().focus.filter(id=>actors().some(a=>a.id===id));
  reportContext({ sceneId: id }, true);
}
change('scene',assignScene);
$('newScene').onclick = () => edit(()=>{
  const id = uid('scene');
  scenes().push({id,name:`Scene ${scenes().length+1}`,location:'park',lighting:'day',props:[],
    placements:scene().placements.map(({actorId,x,y,scale})=>({actorId,x,y,scale}))});
  assignScene(id);
});
change('name',v=>{ if (actor()) actor().name=required(v); else item().label=v; });
change('rig',v=>actor().rig=v?selectBase(actor().rig,assetId(v),$('customLooks').checked):null);
$('clearMods').onclick = () => edit(()=>{ actor().rig = stockRig(actor().rig); });
change('visible',v=>actor().hidden=!v);
change('color',v=>item().color=v);
change('clip',v=>(line().performances??={})[selection]=v);
change('speaker',v=>line().actorId=v||null);
change('text',v=>{ if (line().silent) { line().action = v; line().text = ''; } else line().text = required(v); });
change('duration',v=>{ line().duration=required(v); time=times[index]; });
change('silent',v=>line().silent=v);
for (const id of ['shot','zoom']) change(id,v=>{
  delete line().camera;
  line()[id]=v;
});
for (const id of ['x','y','scale']) change(id,v=>transformTarget()[id]=required(v));
for (const id of ['z','rotation','flip','start','end']) change(id,v=>{
  const p = item();
  p[id]=v;
  if ((p.start??0)>=(p.end??Infinity)) throw Error('Exit must follow entry.');
});
function transformTarget(insert=false) {
  const p = item();
  if (key()) return key();
  const sample = position(p,time);
  if (!sample || time<=(p.start??0) || (!insert && !p.path?.length)) return p;
  const {x,y,scale=1} = sample;
  const point = {at:time,x,y,scale};
  (p.path??=[]).push(point);
  p.path.sort((a,b)=>a.at-b.at);
  return point;
}
$('key').onclick = () => edit(()=>transformTarget(true));
$('drop').onclick = () => edit(()=>{
  const p = item(), k = key();
  p.path = p.path.filter(point=>point!==k);
});
function place() {
  const placements = scene().placements;
  const candidates = [640,200,1080,420,860,100,1180,310,970];
  const x = candidates.find(x=>placements.every(p=>Math.abs(p.x-x)>100))??(110+placements.length*143%1060);
  placements.push({actorId:selection,x,y:565,scale:1});
}
$('place').onclick = () => edit(()=>{
  if (item()) scene().placements = scene().placements.filter(p=>p.actorId!==selection);
  else place();
});
$('addActor').onclick = () => edit(()=>{
  selection = uid('actor');
  actors().push({id:selection,name:`Actor ${actors().length+1}`});
  place();
});
$('addProp').onclick = () => edit(()=>{
  selection = uid('prop');
  scene().props.push({id:selection,kind:$('kind').value,x:640+scene().props.length*110%520,y:625});
});
$('remove').onclick = () => edit(()=>{
  const castMember = actor();
  if (castMember) {
    episode.stage.actors = actors().filter(a=>a.id!==selection);
    for (const s of scenes()) {
      s.placements = s.placements.filter(p=>p.actorId!==selection);
      for (const p of s.props) if (p.ownerId===selection) delete p.ownerId;
    }
  } else scene().props = scene().props.filter(p=>p.id!==selection);
  for (const l of episode.lines) {
    if (!castMember && l.sceneId!==scene().id) continue;
    if (l.actorId===selection) l.actorId=null;
    if (l.focus) l.focus=l.focus.filter(id=>id!==selection);
    if (l.performances) delete l.performances[selection];
  }
  selection = undefined;
});
$('addLine').onclick = () => edit(()=>{
  episode.lines.splice(index+1,0,{sceneId:scene().id,actorId:actor()?.id??line().actorId,text:'New line',duration:4,shot:'auto'});
  time = times[index+1];
});
$('removeLine').onclick = () => edit(()=>{
  episode.lines.splice(index,1);
  time = times[Math.min(index,episode.lines.length-1)];
});

async function api(body) {
  const response = await fetch('/api/tv',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
  const result = await response.json();
  if (!response.ok) throw Error(result.error??`Network error ${response.status}`);
  return result;
}
function open(source,isNew=false) {
  pause();
  episode = toStage(source);
  blocking = {};
  station = network.stations.find(s=>s.playlist.includes(episode.id))??network.stations[0]??{name:'Studio',logo:'TV',accent:'#72f2cc'};
  version = ++serial;
  saved = isNew?null:version;
  past.length = future.length = 0;
  selection = undefined;
  time = 0;
  // Jump to a requested scene/line when arriving from Create or a shared deep link.
  try {
    const cursor = window.RizzShell?.getContext?.();
    const sameEpisode = cursor?.episodeId === episode.id;
    const requestedScene = sameEpisode ? cursor.sceneId : new URLSearchParams(location.search).get('sceneId');
    if (requestedScene && episode.stage?.scenes?.some(s=>s.id===requestedScene)) {
      const lineIdx = episode.lines.findIndex(l=>l.sceneId===requestedScene);
      if (lineIdx > 0) time = episode.lines.slice(0,lineIdx).reduce((sum,l)=>sum+(Number(l.duration)||0),0);
    }
    if (sameEpisode) {
      const duration = episode.lines.reduce((sum,l)=>sum+Number(l.duration),0);
      if (cursor.playhead >= time && cursor.playhead < duration) time = cursor.playhead;
      selection = cursor.selectedProps[0] || actors().find(a=>cursor.selectedActors.includes(a.id))?.id;
    }
  } catch { /* optional deep-link jump */ }
  setSound(false);
  options('episode',[...network.episodes,...(isNew?[episode]:[])].map(e=>({id:e.id,name:e.title})),episode.id);
  const params = new URLSearchParams(location.search);
  params.set('episodeId', episode.id);
  const query = '?' + params.toString();
  history.replaceState(null,'',query + location.hash);
  $('library').href = 'library.html'+query;
  $('choreography').href='choreography.html'+query;
  $('coverage').href='coverage.html'+query;
  $('directorLink').href='director.html'+query;
  $('scheduleLink').href='control.html'+query+'#programming';
  message(isNew?'New draft · save before opening the library.':source.stage?'':'Legacy preview · Convert & save switches this episode to the stage format.');
  render(); mode(false);
}
function create() {
  const name = prompt('Episode title','New episode')?.trim();
  if (!name) return;
  open({id:uid('episode'),title:name.slice(0,120),kind:'talk',cast:['Alex','Sam'],
    lines:[{text:'Welcome to the show!',duration:6,speaker:0,shot:'wide'}]},true);
}
const discard = () => !dirty() || confirm('Discard unsaved stage changes?');
$('create').onclick = () => { if (discard()) create(); };
$('episode').onchange = () => {
  if (discard()) open(network.episodes.find(e=>e.id===$('episode').value));
  else $('episode').value = episode.id;
};
addEventListener('beforeunload',e=>{ if (dirty()) { e.preventDefault(); e.returnValue=true; } });
$('save').onclick = async () => {
  const desk=network.episodes.find(e=>e.id===episode.id&&!e.stage);
  const copy=desk&&!confirm('Replace this episode’s desk composition, including on live playlists? Choose Cancel to save as a new staged copy.');
  pause(); main.inert = true; message('Saving…');
  try {
    const draft=syncStage(episode);
    const target=copy?{...draft,id:uid('stage'),title:(draft.title.slice(0,110)+' · Stage')}:draft;
    const result = await api({revision:network.revision,operations:[{type:'episode.save',episode:target}]});
    const stored=result.episodes.find(e=>e.id===target.id);
    if (!stored?.stage) throw Error('Stage missing in server response.');
    network = result;
    if(copy)open(stored);
    saved = version;
    render(); message('Stage saved · revision '+network.revision);
  } catch (error) { message(`Draft retained · ${error.message}`); }
  finally { main.inert = false; }
};
try {
  const [data,custom] = await Promise.all([api(),customLooksDefault()]);
  network = data;
  $('customLooks').checked = custom;
  const id = new URLSearchParams(location.search).get('episodeId');
  const source = network.episodes.find(e=>e.id===id)??network.episodes[0];
  if (source) open(source);
  else open({id:uid('episode'),title:'New episode',kind:'talk',cast:[],lines:[{speaker:-1,text:'Opening',duration:6,shot:'wide'}]},true);
  main.inert = false;
  fetch('/api/tv/catalog').then(r=>r.json()).then(({characters})=>{
    for (const c of characters??[]) $('rigs').append(new Option(c.name||c.id,c.id));
  }).catch(()=>{ $('rig').placeholder='Enter rig ID'; });
} catch (error) { message('Cannot load stage · '+error.message); }
