import { drawFrame, shotPlan } from '/core/tv-frame.mjs';
import { syncAudio, syncSoundCues } from '/core/tv-audio.mjs';
import { actingPresets,normalizeActing } from '/lib/acting.mjs';
import { sets } from '/lib/sets.mjs';
import { castDialog } from '/casting.mjs';
import { stockClips } from '/lib/motions.mjs';
import { syncStage, absorbStage } from '/lib/stage.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const ctx = document.querySelector('canvas').getContext('2d');
const dirty = new Set();
for (const [field, limit] of Object.entries({ title:120, name:64, number:12, logo:16 })) {
  $(field).maxLength = limit;
}
let network, recipes, soundRecipes = [], episode, station;
let time = 0, total = 0, starts = [], plan = [], frame, active = -1, soundOn = false;
const clock = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':');
const uid = prefix => prefix + '-' + crypto.getRandomValues(new Uint32Array(2)).join('');
const lookup = (items, id) => items.find(item => item.id === id);
const duration = ep => ep.lines.reduce((sum, line) => sum + line.duration, 0);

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
function reportLineSpeaker(line) {
  const name = line && line.speaker >= 0 ? episode?.cast?.[line.speaker] : '';
  reportContext({ selectedActors: name ? [name] : [] }, true);
}
function reportLinePlayhead(i) {
  const line = episode?.lines?.[i];
  if (!line) return;
  const name = line.speaker >= 0 ? episode?.cast?.[line.speaker] : '';
  reportContext({ playhead: Math.max(0, Number(starts[i]) || 0), selectedActors: name ? [name] : [] }, true);
}

function node(tag, text, label) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (label) {
    el.title = label;
    el.setAttribute('aria-label', label);
  }
  return el;
}

function button(text, label, action, disabled = false) {
  const el = node('button', text, label);
  el.onclick = action;
  el.disabled = disabled;
  return el;
}

function options(el, choices, selected) {
  el.replaceChildren(...choices.map(([value, text]) => new Option(text, value)));
  el.value = selected;
}

function status(text, error = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', error);
}

function change(item) {
  if (item.stage) absorbStage(item);
  dirty.add(item);
  $('save').disabled = false;
  status('Unsaved changes');
}

async function request(url, init) {
  const response = await fetch(url, init);
  const data = await response.json();
  if (response.status === 409) throw Error(data.error || 'Network changed elsewhere. Copy edits before reloading.');
  if (!response.ok || data.error) throw Error(data.error || response.statusText);
  return data;
}

$('save').onclick = async () => {
  if (!dirty.size) return;
  const operations = [
    ...network.episodes.filter(ep => dirty.has(ep)).map(episode => ({ type: 'episode.save', episode })),
    ...network.stations.filter(st => dirty.has(st)).map(station => ({ type: 'station.save', station }))
  ];
  pause();
  main.inert = true;
  $('save').disabled = true;
  status('Saving…');
  try {
    network = await request('/api/tv', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ revision: network.revision, operations })
    });
    dirty.clear();
    station = lookup(network.stations, station.id) || network.stations[0];
    openEpisode(lookup(network.episodes, episode.id) || network.episodes[0], time);
    status('Saved');
  } catch (err) {
    status(err.message, true);
  } finally {
    main.inert = false;
    $('save').disabled = !dirty.size;
  }
};
window.addEventListener('beforeunload', event => {
  if (dirty.size) {
    event.preventDefault();
    event.returnValue = true;
  }
});

function paint() {
  time = Math.min(total, time);
  const t = Math.min(time, total - .001);
  drawFrame(ctx, episode, station, t);
  syncAudio(episode,t,soundOn && frame!=null);
  syncSoundCues(episode,t,soundOn && frame!=null,{station});
  $('seek').value = time;
  $('elapsed').textContent = clock(time);
  $('seek').setAttribute('aria-valuetext', `${clock(time)} of ${clock(total)}`);
  const i = starts.findLastIndex(start => start <= t);
  if (active === i) return;
  for (const list of [$('lines'), $('shots')]) {
    list.children[active]?.classList.remove('active');
    list.children[i]?.classList.add('active');
  }
  active = i;
  $('shotInfo').textContent = `Line ${i + 1} · ${plan[i]} · ${episode.lines[i].duration}s`;
}

function pause() {
  syncAudio(episode,time,false);
  if (episode) syncSoundCues(episode,time,false);
  cancelAnimationFrame(frame);
  frame = null;
  $('play').textContent = '▶';
  $('play').setAttribute('aria-label', 'Play preview');
}

function setSound(on) {
  soundOn = Boolean(on);
  $('soundToggle').setAttribute('aria-pressed', String(soundOn));
  $('soundToggle').textContent = soundOn ? 'Sound on' : 'Sound off';
}

function renderSound(error = '') {
  if (!episode) return;
  const cues = Array.isArray(episode.soundCues) ? episode.soundCues : [];
  $('soundCount').textContent = `${cues.length} cue${cues.length === 1 ? '' : 's'}`;
  $('soundStatus').textContent = error ? error
    : cues.length ? `${cues.length} sound cue${cues.length === 1 ? '' : 's'} · renders into WAV/MP4 · voice disabled`
    : 'No sound cues yet. Apply a cue recipe or auto-suggest cues; voice synthesis stays off.';
  $('soundStatus').classList.toggle('error', Boolean(error));
  $('soundCues').replaceChildren(...cues.map((cue, i) => {
    const row = node('div');
    row.className = 'row';
    const title = cue.label || cue.recipe || `Cue ${i + 1}`;
    const meta = `${cue.kind || 'sfx'} · ${(+cue.start || 0).toFixed(2)}s–${((+cue.start || 0) + (+cue.duration || 0)).toFixed(2)}s${cue.recipe ? ` · ${cue.recipe}` : ''}`;
    row.append(node('span', `${i + 1}. ${title}`, title), node('span', meta, meta));
    row.lastChild.className = 'cueMeta cueText';
    row.append(button('Remove', `Remove cue ${i + 1} · ${title}`, () => {
      const next = cues.filter((_, j) => j !== i);
      if (next.length) episode.soundCues = next; else delete episode.soundCues;
      change(episode); renderSound(); paint();
    }));
    return row;
  }));
}

async function editSound(route, body) {
  try {
    const data = await request('/api/sound/' + route, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ episode, schema: 'timeline', ...body }),
    });
    if (Array.isArray(data.soundCues)) {
      if (data.soundCues.length) episode.soundCues = data.soundCues; else delete episode.soundCues;
    }
    change(episode);
    renderSound();
    $('soundStatus').textContent = `Added ${data.added} cue${data.added === 1 ? '' : 's'} · ${data.soundCues.length} total · voice disabled`;
    seek(time);
  } catch (err) { renderSound(err.message); status(err.message, true); }
}

$('soundToggle').onclick = () => { setSound(!soundOn); if (episode) paint(); };
$('soundApply').onclick = () => {
  const recipe = $('soundRecipe').value;
  if (!recipe) { renderSound('Pick a cue recipe preset first.'); return; }
  editSound('apply', { recipe, options: { duration: Math.max(8, Math.min(300, Math.ceil(total || 8))) } });
};
$('soundDerive').onclick = () => editSound('derive', { options: { limit: 80 } });
$('soundClear').onclick = () => {
  if (!episode?.soundCues?.length) { renderSound(); return; }
  delete episode.soundCues;
  change(episode); renderSound(); $('soundStatus').textContent = 'Sound cues cleared'; paint();
};

function seek(t) {
  pause();
  time = t;
  paint();
}

$('seek').oninput = () => seek(+$('seek').value);
$('seek').onchange = () => reportContext({ playhead: Math.max(0, Number(time) || 0) }, true);
$('play').onclick = () => {
  if (frame != null) return pause();
  if (time >= total) time = 0;
  const origin = performance.now() - time * 1000;
  $('play').textContent = 'Ⅱ';
  $('play').setAttribute('aria-label', 'Pause preview');
  function tick(now) {
    time = Math.max(0, (now - origin) / 1000);
    paint();
    if (time >= total) pause();
    else frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);
};

function timeline() {
  $('lines').children[active]?.classList.remove('active');
  active = -1;
  total = 0;
  plan = shotPlan(episode);
  starts = episode.lines.map((line, i) => {
    const start = total;
    total += line.duration;
    $('lines').children[i].querySelector('button').textContent = clock(start);
    return start;
  });
  $('total').textContent = clock(total);
  $('seek').max = total;
  $('shots').replaceChildren(...episode.lines.map((line, i) => {
    const shot = button(String(i + 1).padStart(2, '0'), `Line ${i + 1} · ${episode.cast[line.speaker] ?? 'No speaker'} · ${line.duration}s`, () => { seek(starts[i]); reportLinePlayhead(i); });
    shot.dataset.side = line.speaker;
    shot.style.flex = line.duration;
    return shot;
  }));
}

// The same keyboard-accessible controls order both the script and the broadcast loop.
function orderControls(list, i, label, update) {
  function move(delta) {
    const [entry] = list.splice(i, 1);
    if (delta) list.splice(i + delta, 0, entry);
    update(Math.min(i + delta, list.length - 1));
  }
  return [
    button('↑', `Move ${label} up`, () => move(-1), !i),
    button('↓', `Move ${label} down`, () => move(1), i === list.length - 1),
    button('×', `Remove ${label}`, () => move(0), list === episode.lines && list.length === 1)
  ];
}

function lineCard(line, i) {
  const card = node('article');
  const row = node('div');
  row.className = 'row';
  const label = `line ${i + 1}`;
  const speaker = node('select', null, `Speaker for ${label}`);
  const shot = node('select', null, `Shot for ${label}`);
  options(speaker, [...episode.cast.map((name, index) => [index, name]), [-1,'No speaker']], line.speaker);
  options(shot, [['auto','Auto'], ['wide','Wide'], ['left','Left'], ['right','Right']], line.shot);
  const seconds = node('input', null, `Seconds for ${label}`);
  Object.assign(seconds, { type:'number', min:1, max:30, step:.1, value:line.duration });
  const dialogue = node('textarea', null, line.silent ? `Silent action for ${label}` : `Dialogue for ${label}`);
  Object.assign(dialogue, { rows:2, maxLength:240, value:line.silent ? (line.action || '') : line.text, placeholder: line.silent ? 'Stage or camera direction…' : 'Write dialogue…' });
  if (line.silent) dialogue.dataset.kind = 'action';
  card.dataset.side = line.speaker;
  function edit() {
    line.speaker = +speaker.value;
    line.shot = shot.value;
    if (line.silent) { line.action = dialogue.value; line.text = ''; }
    else line.text = dialogue.value;
    line.duration = Math.max(1, Math.min(30, Math.round(+seconds.value * 10) / 10));
    change(episode);
    card.dataset.side = line.speaker;
    timeline();
    seek(starts[i]);
  }
  speaker.onchange = () => { edit(); reportLineSpeaker(line); };
  shot.onchange = dialogue.oninput = seconds.oninput = edit;
  seconds.onblur = () => { seconds.value = line.duration; };
  dialogue.onfocus = () => seek(starts[i]);
  row.append(button('', `Preview ${label}`, () => { seek(starts[i]); reportLinePlayhead(i); }), speaker, shot, seconds, node('span', 's'),
    ...orderControls(episode.lines, i, label, editOrder));
  const acting=node('details');
  const performance=node('summary', 'Performance'+(line.camera?' · Custom camera':''));
  performance.setAttribute('aria-label', `Performance options for ${label}`+(line.camera?' (custom camera)':''));
  acting.append(performance);
  const choices=node('div');choices.className='row';
  const params=normalizeActing(line.acting||{});
  function previewAction(){
    line.acting={...params};change(episode);seek(starts[i]+line.duration*.45);
  }
  for(const [field,title] of [['action','Speaker'],['reaction','Listener']]){
    const picker=node('select',null,`${title} action for ${label}`);
    options(picker,actingPresets.map(key=>[key,title+': '+key]),params[field]);
    picker.onchange=()=>{params[field]=picker.value;previewAction()};
    choices.append(picker);
  }
  const intensity=node('input',null,`Acting intensity for ${label}`);
  Object.assign(intensity,{type:'range',min:0,max:1,step:.05,value:params.intensity});
  intensity.oninput=()=>{params.intensity=+intensity.value;previewAction()};
  choices.append('Intensity ',intensity);acting.append(choices);
  const silent = node('input', null, `Hide captions for ${label}`);
  Object.assign(silent, {type:'checkbox', checked:!!line.silent});
  silent.onchange = () => {
    if (silent.checked) line.silent = true;
    else delete line.silent;
    change(episode);
    seek(starts[i]);
  };
  const caption = node('label', 'Hide captions');
  caption.className = 'row';
  caption.prepend(silent);
  acting.append(caption);
  // Build per-actor motion menus only for expanded lines in large casts.
  function clipMenus(){
    const clips=node('div');clips.className='row';
    episode.cast.forEach((name,seat)=>{
      if(!episode.stage&&!episode.rigs?.[seat])return;
      const target=episode.cast.length===2 ? (seat?'Right':'Left') : `Actor ${seat+1} · ${episode.cast[seat]}`;
      const picker=node('select',null,`${target} clip for ${label}`);
      options(picker,[...stockClips.map(id=>[id,id]),...(episode.motions||[]).map(m=>[m.id,m.name])],line.clips?.[seat]||'auto');
      picker.onchange=()=>{
        line.clips??=episode.cast.map(()=>'auto');line.clips[seat]=picker.value;
        change(episode);seek(starts[i]);
      };
      const field=node('label',name+' · clip ');field.append(picker);clips.append(field);
    });
    acting.append(clips);
  }
  if (episode.cast.length > 2) acting.addEventListener('toggle',clipMenus,{once:true});
  else if (episode.stage || episode.rigs?.some(Boolean)) clipMenus();
  card.append(row, dialogue,acting);
  return card;
}

function script() {
  $('add').disabled = episode.lines.length >= 500;
  $('count').textContent = `${episode.lines.length} lines`;
  $('lines').replaceChildren(...episode.lines.map(lineCard));
  timeline();
}

function editOrder(i) {
  change(episode);
  script();
  $('lines').children[i].querySelector('textarea').focus();
}

$('add').onclick = () => {
  const previous = episode.lines.at(-1);
  const speaker = episode.cast.length ? (previous.speaker + 1) % episode.cast.length : -1;
  const line = { speaker, text:'', duration:4, shot:'auto' };
  if (previous.sceneId) line.sceneId = previous.sceneId;
  episode.lines.push(line);
  editOrder(episode.lines.length - 1);
};

function selectors() {
  const shows = network.episodes.map(ep => [ep.id, ep.title]);
  const channels = network.stations.map(st => [st.id, `${st.number} · ${st.name}`]);
  for (const id of ['episode', 'pick']) options($(id), shows, episode.id);
  for (const id of ['station', 'target']) options($(id), channels, station.id);
}

function castStatus(ep) {
  $('castStatus').hidden=!ep.rigs?.some(Boolean);
  $('castStatus').textContent=(ep.rigs||[]).map((r,i)=>`${ep.cast[i]}: ${r?.base||'Studio'}`).join(' · ');
}

function openEpisode(ep, t = 0) {
  const previous = episode;
  episode = ep;
  if (ep.stage) syncStage(ep);
  for (const page of ['motion','timeline','stage','library']) {
    $(page+'Link').href=`/${page}.html?episodeId=${encodeURIComponent(ep.id)}`;
  }
  $('directorLink').href=`/director.html?episodeId=${encodeURIComponent(ep.id)}`;
  $('scheduleLink').href=`/control.html?episodeId=${encodeURIComponent(ep.id)}#programming`;
  $('renderLink').href=`/control.html?episodeId=${encodeURIComponent(ep.id)}#output`;
  $('soundLink').href=`/control.html?episodeId=${encodeURIComponent(ep.id)}#sound`;
  setSound(false);
  $('castingBtn').disabled = !ep.cast.length;
  castStatus(ep);
  selectors();
  $('title').value = ep.title;
  $('kind').value = ep.kind;
  options($('backdrop'),[['','Format default'],...sets.map(s=>[s.id,s.title])],ep.set||'');
  $('backdrop').parentElement.hidden = !!ep.stage;
  $('actors').replaceChildren(...ep.cast.map((name,i) => {
    const pair = ep.cast.length === 2 && !ep.stage;
    const label = node('label', pair ? (i ? 'Right speaker' : 'Left speaker') : `Actor ${i+1}`);
    label.dataset.side = i;
    const input = node('input');
    Object.assign(input,{id:['left','right'][i] ?? `actor-${i}`, required:true, maxLength:48, value:name});
    input.oninput = () => {
      ep.cast[i] = input.value;
      change(ep);
      castStatus(ep);
      script();
      paint();
    };
    label.append(input);
    return label;
  }));
  if (!ep.cast.length) $('actors').append(node('small','No actors. Open Stage to add cast members.'));
  script();
  renderSound();
  seek(t);
  if (previous && previous !== ep) reportContext({ selectedActors: [] });
}

$('episode').onchange = () => openEpisode(lookup(network.episodes, $('episode').value));
ctx.canvas.addEventListener('rigerror',event=>{
  $('castStatus').hidden=false;
  $('castStatus').textContent='Using fallback artwork — '+event.detail.join('; ');
});
$('castingBtn').onclick=()=>{
  pause();
  castDialog(episode,station,rigs=>{episode.rigs=rigs;change(episode);openEpisode(episode,time)},network.episodes).catch(e=>status(e.message,true));
};
for (const page of ['motion','timeline','stage','library','director']) $(page+'Link').onclick=event=>{
  if(dirty.size){event.preventDefault();status(`Save changes before opening ${page}.`,true);}
};
$('backdrop').onchange=()=>{
  if($('backdrop').value) episode.set=$('backdrop').value;else delete episode.set;
  change(episode);paint();
};
for (const key of ['title','kind']) {
  $(key).oninput = () => {
    episode.title = $('title').value;
    episode.kind = $('kind').value;
    change(episode);
    selectors();
    script();
    paint();
  };
}

function createEpisode({ title, kind, cast, lines, cues, editorial, set, markers, rigs, motions, stage, resources, soundCues, sound }) {
  const ep = structuredClone({ id:uid('ep'), title, kind, cast, lines, cues, editorial, set, markers, rigs, motions, stage, resources, soundCues, sound });
  if (ep.stage) syncStage(ep);
  network.episodes.push(ep);
  change(ep);
  openEpisode(ep);
  $('title').select();
}

$('duplicate').onclick = () => createEpisode({ ...episode, title:`${episode.title.slice(0,113)} (copy)` });
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.onclick = () => btn.closest('dialog').close();
});
$('new').onclick = () => {
  pause();
  $('recipes').showModal();
};
$('recipe').onchange = () => {
  const recipe = recipes[$('recipe').value];
  $('guidance').textContent = recipe.guidance;
  $('beats').replaceChildren(...recipe.beats.map(beat => node('li', beat)));
};
$('create').onclick = () => {
  $('recipes').close();
  createEpisode(recipes[$('recipe').value]);
};

function playlist() {
  const list = station.playlist;
  $('enqueue').disabled = list.length >= 500;
  let length = 0;
  $('playlist').replaceChildren(...list.map((id, i) => {
    const ep = lookup(network.episodes, id);
    const row = node('div');
    row.className = 'row';
    length += duration(ep);
    row.append(node('span', `${i + 1}. ${ep.title}`), node('small', clock(duration(ep))),
      ...orderControls(list, i, `playlist item ${i + 1}`, () => {
        change(station);
        playlist();
      }));
    return row;
  }));
  $('loop').textContent = `${clock(length)} loop`;
}

const branding = ['name','number','logo','accent'];
function stationEditor() {
  selectors();
  for (const key of branding) $(key).value = station[key];
  $('enabled').checked = station.enabled;
  playlist();
  paint();
}

for (const key of [...branding,'enabled']) {
  $(key).oninput = () => {
    station[key] = key === 'enabled' ? $(key).checked : $(key).value;
    change(station);
    if (key === 'name' || key === 'number') selectors();
    paint();
  };
}
$('station').onchange = $('target').onchange = e => {
  station = lookup(network.stations, e.target.value);
  stationEditor();
};
$('manage').onclick = () => {
  pause();
  stationEditor();
  $('stations').showModal();
};
$('newStation').onclick = () => {
  let number = 1;
  while (network.stations.some(st => Number(st.number) === number)) number++;
  station = { id:uid('st'), name:'New station', number:String(number).padStart(2, '0'),
    logo:'TV', accent:'#ffca54', enabled:true, start:Date.now(), playlist:[episode.id] };
  network.stations.push(station);
  change(station);
  stationEditor();
  $('name').select();
};
$('enqueue').onclick = () => {
  station.playlist.push($('pick').value);
  change(station);
  playlist();
};

try {
  const [networkData, recipeData, soundData] = await Promise.all([
    request('/api/tv'), request('/api/recipes'), request('/api/sound/recipes').catch(() => ({ recipes: [] })),
  ]);
  network = networkData; recipes = recipeData; soundRecipes = soundData.recipes ?? [];
  options($('soundRecipe'), soundRecipes.map(r => [r.id, `${r.title} (~${r.defaultDuration}s)`]), soundRecipes[0]?.id ?? '');
  station = network.stations[0];
  const requested=new URLSearchParams(location.search).get('episodeId');
  openEpisode(lookup(network.episodes,requested)||lookup(network.episodes, station.playlist[0]) || network.episodes[0]);
  options($('recipe'), recipes.map((r, i) => [i, `${r.kind} · ${r.title}`]), 0);
  $('recipe').onchange();
  main.hidden = false;
  status('Saved');
} catch (err) {
  status(`Cannot load editor: ${err.message}`, true);
}
