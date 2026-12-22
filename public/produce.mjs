import { drawFrame, shotPlan } from '/core/tv-frame.mjs';
import { syncAudio } from '/core/tv-audio.mjs';
import { actingPresets,normalizeActing } from '/lib/acting.mjs';
import { sets } from '/lib/sets.mjs';
import { castDialog } from '/casting.mjs';
import { stockClips } from '/lib/motions.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const ctx = document.querySelector('canvas').getContext('2d');
const dirty = new Set();
for (const [field, limit] of Object.entries({ title:120, left:48, right:48, name:64, number:12, logo:16 })) {
  $(field).maxLength = limit;
}
let network, recipes, episode, station;
let time = 0, total = 0, starts = [], plan = [], frame, active = -1;
const clock = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':');
const uid = prefix => prefix + '-' + crypto.getRandomValues(new Uint32Array(2)).join('');
const lookup = (items, id) => items.find(item => item.id === id);
const duration = ep => ep.lines.reduce((sum, line) => sum + line.duration, 0);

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
  dirty.add(item);
  $('save').disabled = false;
  status('Unsaved changes');
}

async function request(url, init) {
  const response = await fetch(url, init);
  const data = await response.json();
  if (response.status === 409) throw Error('Network changed elsewhere. Copy edits before reloading.');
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
  syncAudio(episode,t,frame!=null);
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
  cancelAnimationFrame(frame);
  frame = null;
  $('play').textContent = '▶';
  $('play').setAttribute('aria-label', 'Play preview');
}

function seek(t) {
  pause();
  time = t;
  paint();
}

$('seek').oninput = () => seek(+$('seek').value);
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
    const shot = button(String(i + 1).padStart(2, '0'), `Line ${i + 1} · ${episode.cast[line.speaker]} · ${line.duration}s`, () => seek(starts[i]));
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
  options(speaker, episode.cast.map((name, index) => [index, name]), line.speaker);
  options(shot, [['auto','Auto'], ['wide','Wide'], ['left','Left'], ['right','Right']], line.shot);
  const seconds = node('input', null, `Seconds for ${label}`);
  Object.assign(seconds, { type:'number', min:1, max:30, step:.1, value:line.duration });
  const dialogue = node('textarea', null, `Dialogue for ${label}`);
  Object.assign(dialogue, { rows:2, maxLength:240, value:line.text, placeholder:'Write dialogue…' });
  card.dataset.side = line.speaker;
  function edit() {
    change(episode);
    line.speaker = +speaker.value;
    line.shot = shot.value;
    line.text = dialogue.value;
    line.duration = Math.max(1, Math.min(30, Math.round(+seconds.value * 10) / 10));
    card.dataset.side = line.speaker;
    timeline();
    seek(starts[i]);
  }
  speaker.onchange = shot.onchange = dialogue.oninput = seconds.oninput = edit;
  seconds.onblur = () => { seconds.value = line.duration; };
  dialogue.onfocus = () => seek(starts[i]);
  row.append(button('', `Preview ${label}`, () => seek(starts[i])), speaker, shot, seconds, node('span', 's'),
    ...orderControls(episode.lines, i, label, editOrder));
  const acting=node('details');
  acting.append(node('summary', 'Performance'+(line.camera?' · Custom camera':'')));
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
  if(episode.rigs?.some(Boolean)){
    const clips=node('div');clips.className='row';
    episode.rigs.forEach((rig,seat)=>{
      if(!rig)return;
      const picker=node('select',null,`${seat?'Right':'Left'} clip for ${label}`);
      options(picker,[...stockClips.map(id=>[id,id]),...(episode.motions||[]).map(m=>[m.id,m.name])],line.clips?.[seat]||'auto');
      picker.onchange=()=>{
        line.clips??=['auto','auto'];line.clips[seat]=picker.value;
        change(episode);seek(starts[i]);
      };
      const field=node('label',episode.cast[seat]+' · clip ');field.append(picker);clips.append(field);
    });
    acting.append(clips);
  }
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
  episode.lines.push({ speaker:1 - episode.lines.at(-1).speaker, text:'', duration:4, shot:'auto' });
  editOrder(episode.lines.length - 1);
};

function selectors() {
  const shows = network.episodes.map(ep => [ep.id, ep.title]);
  const channels = network.stations.map(st => [st.id, `${st.number} · ${st.name}`]);
  for (const id of ['episode', 'pick']) options($(id), shows, episode.id);
  for (const id of ['station', 'target']) options($(id), channels, station.id);
}

function openEpisode(ep, t = 0) {
  episode = ep;
  $('motionLink').href='/motion.html?episodeId='+encodeURIComponent(ep.id);
  $('castStatus').hidden=!ep.rigs?.some(Boolean);
  $('castStatus').textContent=(ep.rigs||[]).map((r,i)=>`${ep.cast[i]}: ${r?.base||'Studio'}`).join(' · ');
  selectors();
  $('title').value = ep.title;
  $('kind').value = ep.kind;
  options($('backdrop'),[['','Format default'],...sets.map(s=>[s.id,s.title])],ep.set||'');
  $('left').value = ep.cast[0];
  $('right').value = ep.cast[1];
  script();
  seek(t);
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
$('motionLink').onclick=event=>{
  if(dirty.size){event.preventDefault();status('Save your changes before opening the motion editor.',true);}
};
$('backdrop').onchange=()=>{
  if($('backdrop').value) episode.set=$('backdrop').value;else delete episode.set;
  change(episode);paint();
};
for (const key of ['title','kind','left','right']) {
  $(key).oninput = () => {
    change(episode);
    episode.title = $('title').value;
    episode.kind = $('kind').value;
    episode.cast = [$('left').value, $('right').value];
    selectors();
    script();
    paint();
  };
}

function createEpisode({ title, kind, cast, lines, cues, editorial, set, markers, rigs, motions }) {
  const ep = structuredClone({ id:uid('ep'), title, kind, cast, lines, cues, editorial, set, markers, rigs, motions });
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
  [network, recipes] = await Promise.all([request('/api/tv'), request('/api/recipes')]);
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
