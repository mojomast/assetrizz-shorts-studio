import { recipes, choreograph } from '/lib/choreography.mjs';
import { toStage } from '/lib/stage.mjs';
import { drawFrame } from '/core/tv-frame.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const ctx = document.querySelector('canvas').getContext('2d');
const hints = {
  'walk-to-table':'Walk in sequence and arrive behind the table at the beat.',
  'pass-cup':'Select the giver, then the receiver. They trade the cup on the beat.',
  greeting:'The first performer waves. The others nod in sequence.',
  celebration:'Raise both hands in a ripple across the group.',
  'missed-handshake':'Select two. The first gives up just as the second reaches out.',
  handshake:'Select two. They step in, pump twice on the beat and release together.',
  'high-five':'Select two. Wind up, slap on the beat and follow through.',
  hug:'Select two. Open arms, close in on the beat and share two gentle pats.'
};
let network,source,preview,station,selected,start,line,animation,restart;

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
function reportChoreography(force = false) {
  try {
    if (!source || !line) return;
    reportContext({
      sceneId: line.sceneId || '',
      selectedActors: Array.isArray(selected) ? [...selected] : [],
      selectedTracks: ['motion'],
      playhead: Math.max(0, Number(start) || 0),
    }, force);
  } catch { /* non-blocking */ }
}

function status(text,error=false) {
  $('status').textContent=text;
  $('status').classList.toggle('error',error);
}
async function request(init) {
  const response=await fetch('/api/tv',init);
  if (response.status===409) throw Error('Episode data changed. Reload before saving.');
  const data=await response.json();
  if (!response.ok || data.error) throw Error(data.error || response.statusText);
  return data;
}
function pause() {
  cancelAnimationFrame(animation);
  animation=null;
  $('play').textContent='Play';
}
function draw() {
  const seconds=+$('time').value;
  $('clock').value=`${seconds.toFixed(2)} / ${line.duration.toFixed(2)} s`;
  drawFrame(ctx,preview||source,station,start+Math.min(seconds,line.duration-.00001));
}
$('time').oninput=()=>{pause();restart=false;draw()};
$('play').onclick=()=>{
  if (animation) return pause();
  const time=+$('time').value;
  const origin=performance.now()-(restart || time>=line.duration?0:time*1000);
  restart=false;
  $('play').textContent='Pause';
  function tick(now) {
    const elapsed=(now-origin)/1000;
    $('time').value=elapsed;
    draw();
    if (elapsed>=line.duration) pause();
    else animation=requestAnimationFrame(tick);
  }
  animation=requestAnimationFrame(tick);
};

function compile() {
  pause();
  restart=true;
  const beat=+$('beat').value/100, intensity=+$('intensity').value/100;
  $('timing').value=`${(beat*line.duration).toFixed(2)} s`;
  $('strength').value=`${$('intensity').value}%`;
  $('time').value=beat*line.duration;
  for (const input of $('cast').querySelectorAll('input')) {
    input.nextElementSibling.textContent=input.checked?`#${selected.indexOf(input.value)+1}`:'';
  }
  try {
    preview=choreograph(source,{recipe:$('recipe').value,lineIndex:+$('line').value,actorIds:selected,
      propId:$('prop').value||undefined,intensity,beat});
    const count=preview.motions.length-(source.motions?.length||0);
    $('plan').textContent=`${count} new motion clips · Beat at ${(start+beat*line.duration).toFixed(2)} s in episode`;
    status('Preview only · Save to apply this recipe');
  } catch (error) {
    preview=null;
    $('plan').textContent='Original line · '+error.message;
    status(error.message,true);
  }
  $('save').disabled=!preview;
  draw();
}
function configure(force=false) {
  const index=+$('line').value, recipe=$('recipe').value;
  line=source.lines[index];
  start=source.lines.slice(0,index).reduce((sum,l)=>sum+l.duration,0);
  $('time').max=line.duration;
  $('hint').textContent=hints[recipe];
  const scene=source.stage.scenes.find(s=>s.id===line.sceneId);
  const available=p=>(p.start??0)<=start && (p.end??Infinity)>=start+line.duration;
  const kind=recipe==='walk-to-table'?'table':recipe==='pass-cup'?'cup':null;
  $('target').hidden=!kind;
  const props=scene.props.filter(p=>p.kind===kind && available(p));
  $('prop').replaceChildren(...(props.length?props.map(p=>new Option(p.label||p.id,p.id)):[new Option(`Create ${kind}`,'')]));
  selected=[];
  $('cast').replaceChildren();
  for (const actor of source.stage.actors) {
    if (actor.hidden || !scene.placements.some(p=>p.actorId===actor.id && available(p))) continue;
    const label=document.createElement('label'), field=document.createElement('input');
    field.type='checkbox';
    field.value=actor.id;
    field.checked=selected.length<2 || !['pass-cup','missed-handshake','handshake','high-five','hug'].includes(recipe);
    if (field.checked) selected.push(actor.id);
    field.onchange=()=>{
      if (field.checked) selected.push(actor.id);
      else selected=selected.filter(id=>id!==actor.id);
      compile();
      reportChoreography(true);
    };
    label.append(field,actor.name,document.createElement('span'));
    $('cast').append(label);
  }
  compile();
  reportChoreography(force);
}
function openEpisode(id,index=0) {
  source=toStage(network.episodes.find(e=>e.id===id)||network.episodes[0]);
  station=network.stations.find(s=>s.playlist.includes(source.id))||network.stations[0]||{name:'Preview',number:0,logo:'TV'};
  $('episode').value=source.id;
  for (const key of ['producer','stage','motion']) {
    $(key).search=new URLSearchParams({episodeId:source.id});
  }
  $('line').replaceChildren(...source.lines.map((l,i)=>new Option(`${i+1} · ${l.duration}s · ${l.text||'Silent'}`,i)));
  $('line').selectedIndex=index;
  configure();
}
$('episode').onchange=()=>openEpisode($('episode').value);
$('line').onchange = $('recipe').onchange = () => configure(true);
$('beat').oninput=$('intensity').oninput=$('prop').onchange=compile;
$('save').onclick=async()=>{
  pause();
  main.inert=true;
  $('save').disabled=true;
  status('Saving…');
  try {
    network=await request({method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision:network.revision,operations:[{type:'episode.save',episode:preview}]})});
    source=toStage(network.episodes.find(e=>e.id===source.id));
    preview=null;
    $('plan').textContent='Showing saved line. Change a control to preview another recipe.';
    status('Saved');
    draw();
  } catch (error) {
    status(error.message,true);
    $('save').disabled=!preview;
  } finally { main.inert=false; }
};
try {
  network=await request();
  if (!network.episodes.length) throw Error('Create an episode in Producer first.');
  $('episode').replaceChildren(...network.episodes.map(e=>new Option(e.title,e.id)));
  $('recipe').replaceChildren(...recipes.map(r=>new Option(r.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase()),r)));
  openEpisode(new URLSearchParams(location.search).get('episodeId'));
  main.hidden=false;
} catch (error) {status(error.message,true)}
