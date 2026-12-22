import { planCoverage, strategies } from '/lib/coverage.mjs';
import { drawFrame } from '/core/tv-frame.mjs';

const $ = id => document.getElementById(id);
const main = document.querySelector('main');
const hints = {
  balanced: 'Establish each group, then follow the conversation.',
  dialogue: 'Start on the speaker and alternate singles.',
  ensemble: 'Frame the speaker and their conversation partner together.',
  reaction: 'On a change of speaker, watch the previous speaker listen.'
};
let network, source, station, preview, overrides, conflict = false;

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
function reportCoverage(i = 0, force = false) {
  try {
    const ep = preview;
    const line = ep?.lines?.[i];
    if (!line) return;
    const start = ep.lines.slice(0, i).reduce((sum, l) => sum + Number(l.duration || 0), 0);
    const actorIds = new Set((ep.stage?.actors || []).map(a => a.id));
    const focus = Array.isArray(line.focus) ? line.focus : [];
    let actors = focus.filter(id => actorIds.has(id));
    if (!actors.length && !focus.length) {
      if (line.actorId && actorIds.has(line.actorId)) actors = [line.actorId];
      else if (Number.isInteger(line.speaker) && line.speaker >= 0 && ep.cast?.[line.speaker]) actors = [ep.cast[line.speaker]];
    }
    reportContext({
      sceneId: line.sceneId || '',
      selectedActors: actors,
      selectedTracks: ['camera'],
      playhead: Math.max(0, start),
    }, force);
  } catch { /* non-blocking */ }
}

function status(message, error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

async function request(init) {
  const response = await fetch('/api/tv', init);
  if (response.status === 409) {
    conflict = true;
    throw Error('Network changed. Reload before saving.');
  }
  const data = await response.json();
  if (!response.ok || data.error) throw Error(data.error || response.statusText);
  return data;
}

const thumbnails = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || !target.isConnected || !preview) continue;
    thumbnails.unobserve(target);
    drawFrame(target.getContext('2d'), preview, station, +target.dataset.time);
  }
}, { rootMargin: '320px' });

function card(line, i, start) {
  const article = $('card').content.firstElementChild.cloneNode(true);
  const canvas = article.querySelector('canvas');
  const shot = article.querySelector('select');
  const zoom = article.querySelector('input');
  const reset = article.querySelector('button');
  const scene = preview.stage.scenes.find(s => s.id === line.sceneId);
  const pinned = Object.hasOwn(overrides,i);
  article.classList.toggle('pinned',pinned);
  article.querySelector('h3').textContent = `${i+1} · ${start.toFixed(1)}s + ${line.duration}s · ${scene.name}${pinned ? ' · Pinned' : ''}`;
  article.querySelector('p').textContent = line.silent ? 'Silent' : `${preview.cast[line.speaker] ?? 'Narration'}: ${line.text}`;
  canvas.dataset.time = start + line.duration / 2;
  thumbnails.observe(canvas);

  const names = new Map(preview.stage.actors.map(a => [a.id,a.name]));
  const choices = ['wide','auto','left','right'].map(shot => ({ shot, focus: [], label: shot }));
  for (const p of scene.placements) choices.push({ shot:'auto', focus:[p.actorId], label:names.get(p.actorId) });
  for (const p of scene.props) choices.push({ shot:'auto', focus:[p.id], label:`Prop · ${p.label || p.id}` });
  const focus = line.focus ?? [];
  let selected = choices.findIndex(c => c.shot === line.shot && JSON.stringify(c.focus) === JSON.stringify(focus));
  if (line.camera || selected < 0) {
    selected = choices.push({ shot:line.shot, focus, label:line.camera ? 'Camera move' : focus.map(id => names.get(id) ?? id).join(' + ') }) - 1;
  }
  shot.replaceChildren(...choices.map((c,index) => new Option(c.label,index)));
  shot.selectedIndex = selected;
  zoom.value = line.zoom ?? '';
  zoom.disabled = !!line.camera;
  reset.disabled = !pinned;
  function edit() {
    if (!zoom.reportValidity()) { $('save').disabled = true; return; }
    const { shot: value, focus } = choices[shot.selectedIndex];
    overrides[i] = { shot:value, focus, zoom:zoom.value === '' ? undefined : zoom.valueAsNumber };
    compile();
    reportCoverage(i, true);
  }
  shot.onchange = () => { zoom.value = ''; edit(); };
  zoom.onchange = edit;
  reset.onclick = () => { delete overrides[i]; compile(); reportCoverage(i, true); };
  return article;
}

function storyboard() {
  let start = 0;
  thumbnails.disconnect();
  $('board').replaceChildren(...preview.lines.map((line,i) => {
    const node = card(line,i,start);
    start += line.duration;
    return node;
  }));
  $('count').textContent = `· ${preview.lines.length} lines · ${start.toFixed(1)}s · ${Object.keys(overrides).length} pinned`;
}

function compile() {
  $('save').disabled = true;
  const strategy = $('strategy').value;
  const options = { strategy, overrides, preserve:$('preserve').checked };
  $('hint').textContent = `${source.kind} · ${hints[strategy]} Movement and entrances favor a wide shot.`;
  for (const input of $('controls').querySelectorAll('input[type=number]')) {
    if (!input.reportValidity()) return;
    if (input.value !== '') options[input.id] = input.valueAsNumber;
  }
  try {
    preview = planCoverage(source, options);
    storyboard();
    if (!conflict) {
      $('save').disabled = false;
      status(source.stage ? 'Preview only · Save to apply coverage.' : 'Preview only · Saving converts this desk episode to a stage.');
    }
  } catch (error) { status(error.message,true); }
}

function openEpisode(id) {
  source = network.episodes.find(e => e.id === id) ?? network.episodes[0];
  station = network.stations.find(s => s.playlist.includes(source.id)) ?? network.stations[0] ??
    { name:'Preview', logo:'TV', number:0 };
  $('episode').value = source.id;
  for (const link of document.querySelectorAll('nav a')) link.search = new URLSearchParams({ episodeId:source.id });
  overrides = {};
  compile();
  reportCoverage(0, false);
}

$('controls').onchange = event => event.target === $('episode') ? openEpisode(event.target.value) : compile();
$('save').onclick = async () => {
  $('save').disabled = true;
  main.inert = true;
  status('Saving…');
  try {
    network = await request({ method:'POST', headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ revision:network.revision, operations:[{ type:'episode.save', episode:preview }] }) });
    source = network.episodes.find(e => e.id === preview.id);
    status(`Saved · revision ${network.revision}`);
  } catch (error) {
    status(error.message,true);
    $('save').disabled = conflict;
  } finally { main.inert = false; }
};

try {
  network = await request();
  if (!network.episodes.length) throw Error('Create an episode in Producer first.');
  $('episode').replaceChildren(...network.episodes.map(e => new Option(e.title,e.id)));
  $('strategy').replaceChildren(...strategies.map(s => new Option(s[0].toUpperCase()+s.slice(1),s)));
  main.hidden = false;
  openEpisode(new URLSearchParams(location.search).get('episodeId'));
} catch (error) { status(error.message,true); }
