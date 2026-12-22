import {studioToEpisode,episodeToStudio} from '/lib/bridge.mjs';
import {shotPlan} from '/core/tv-frame.mjs';

function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

async function api(path,body) {
  const response = await fetch(path,body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {});
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || response.statusText);
  return data;
}

const panel = document.querySelector('#bridge');
if (panel) mount(panel);

function mount(root) {
  root.innerHTML = `<style>
  #bridge fieldset{border:0;padding:0;margin:0;min-width:0}#bridge label{min-width:0;max-width:100%}
  #bridge select,#bridge input{max-width:100%}#bridge pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:23rem;overflow:auto}
  #bridge button:disabled{opacity:.5}#bridge [hidden]{display:none}</style>
  <h1>Studio ↔ RizzTV</h1><p>Copy a saved scene or screenplay into a new editable draft. Review dialogue and timing before saving.</p>
  <fieldset><div class="controls"><label>Direction<select data-mode><option value="tv">Studio → RizzTV</option><option value="short">RizzTV → Shorts</option></select></label>
  <button data-load>Refresh sources</button></div>
  <div class="controls" data-fromstudio><label>Project<select data-project></select></label><label>Scene<select data-scene></select></label>
  <label>Blocking<select data-blocking><option value="stage">Stage · all actors</option><option value="subset">Stage · choose actors</option><option value="seats">Legacy · two seats</option></select></label>
  <label data-actors-label hidden>Actors (select any number)<select multiple size="5" data-actors></select></label>
  <label data-left-label hidden>Left seat<select data-left></select></label><label data-right-label hidden>Right seat<select data-right></select></label>
  <label>TV format<select data-kind><option>talk</option><option>news</option><option>comedy</option><option>game</option><option>documentary</option></select></label></div>
  <label data-fromtv hidden>Episode<select data-episode></select></label>
  <div class="controls"><label>New title<input data-title maxlength="120"></label><button data-preview>Preview conversion</button><button data-save disabled>Save new episode</button></div></fieldset>
  <output role="status"></output><pre data-report></pre><details hidden><summary>Editable document · JSON preview</summary><pre data-json></pre></details>`;
  const get = name => root.querySelector(`[data-${name}]`);
  const fields = root.querySelector('fieldset'), status = root.querySelector('output');
  const toTV = () => get('mode').value === 'tv';
  let network,project,draft;
  const episode = () => network?.episodes.find(e => e.id === get('episode').value);
  const scene = () => project?.scenes.find(s => s.id === get('scene').value);

  function reset() {
    draft = null;
    get('save').disabled = true;
    status.textContent = get('report').textContent = get('json').textContent = '';
    root.querySelector('details').hidden = true;
  }
  async function run(task) {
    fields.disabled = true;
    try { await task(); }
    catch (error) { reset(); status.textContent = error.message; }
    finally { fields.disabled = false; }
  }
  function blocking() {
    const mode = get('blocking').value;
    get('actors-label').hidden = mode !== 'subset';
    get('left-label').hidden = get('right-label').hidden = mode !== 'seats';
  }
  function seats() {
    const actors = [...(scene()?.actors || [])].sort((a,b) => a.x-b.x);
    for (const seat of ['left','right','actors']) get(seat).replaceChildren(...actors.map(a =>
      new Option(`${project.cast[a.cast]?.label || a.cast} · ${a.id}`,a.id)));
    get('right').selectedIndex = actors.length>1 ? 1 : -1;
    get('blocking').value = actors.length === 2 && !scene().tvSceneId ? 'seats' : 'stage';
    blocking();
  }
  function direction() {
    get('fromstudio').hidden = !toTV();
    get('fromtv').hidden = toTV();
    get('title').value = (toTV() ? project : episode())?.title || '';
    get('save').textContent = toTV() ? 'Save new episode' : 'Create Studio project';
  }
  async function loadProject() {
    project = null;
    get('scene').replaceChildren();
    seats();
    if (get('project').value) project = await api('/api/projects/'+encodeURIComponent(get('project').value));
    get('scene').replaceChildren(...(project?.scenes || []).map(s => new Option(s.name,s.id)));
    seats();
    direction();
    status.textContent = 'Ready to preview.';
  }
  function load() {
    reset();
    run(async () => {
      status.textContent = 'Loading saved sources…';
      const [projects,tv] = await Promise.all([api('/api/projects'),api('/api/tv')]);
      network = tv;
      for (const [key,list] of [['project',projects],['episode',tv.episodes]]) {
        const old = get(key).value;
        get(key).replaceChildren(...list.map(p => new Option(`${p.title} · ${p.id}`,p.id,false,p.id===old)));
      }
      await loadProject();
    });
  }
  fields.oninput = reset;
  fields.onchange = event => {
    reset();
    if (event.target === get('title')) return;
    if (event.target === get('project')) run(loadProject);
    if (event.target === get('scene')) seats();
    if (event.target === get('blocking')) blocking();
    if (event.target === get('episode')) rzSet({episodeId:get('episode').value});
    if ([get('mode'),get('episode')].includes(event.target)) direction();
  };
  get('load').onclick = load;
  load();
  get('preview').onclick = () => run(() => {
    reset();
    const title = get('title').value.trim();
    if (!title) throw new Error('Enter a draft title.');
    if (toTV()) {
      const id = 'studio_'+Array.from(crypto.getRandomValues(new Uint32Array(4))).join('_');
      if (network.episodes.some(e => e.id === id)) throw new Error('ID in use. Preview again.');
      const mode = get('blocking').value;
      const actorIds = mode === 'seats' ? [get('left').value,get('right').value] :
        mode === 'subset' ? Array.from(get('actors').selectedOptions,o=>o.value) : undefined;
      draft = studioToEpisode(project,{id,title,kind:get('kind').value,sceneId:get('scene').value,
        actorIds,stage:mode !== 'seats'});
    } else {
      if (!episode()) throw new Error('Choose an episode.');
      draft = episodeToStudio(episode(),{title,shotPlan});
    }
    const source = draft.episode || episode();
    const shots = shotPlan(source);
    let time = 0;
    const rows = source.lines.map((line,i) => {
      const start = time;
      time += line.duration;
      const who = line.silent ? 'Silent hold' : `${source.cast[line.speaker] ?? 'Narration'}: ${line.text}`;
      const clips = Object.entries(line.performances || {}).filter(([,clip])=>clip !== 'auto').map(([id,clip])=>`${id}: ${clip}`);
      return [`${start.toFixed(2)}s`,`${line.duration}s`,line.sceneId,line.camera?'camera path':shots[i],who,...clips].filter(Boolean).join(' · ');
    });
    get('report').textContent = [...draft.diagnostics,'',...rows].join('\n');
    get('json').textContent = JSON.stringify(draft.episode || draft.project,null,2);
    root.querySelector('details').hidden = false;
    status.textContent = `${title} · ${source.cast.length} actors · ${rows.length} lines · ${time.toFixed(2)} seconds`;
    get('save').disabled = false;
  });
  get('save').onclick = () => run(async () => {
    if (!draft) return;
    const {episode:copy,project:short} = draft;
    reset();
    status.textContent = 'Saving…';
    if (copy) {
      await api('/api/tv',{revision:network.revision,operations:[{type:'episode.save',episode:copy}]});
      network = await api('/api/tv');
      get('episode').replaceChildren(...network.episodes.map(e => new Option(`${e.title} · ${e.id}`,e.id,false,e.id===copy.id)));
      status.textContent = `Saved ${copy.title} (${copy.id}). Reload the control room to edit it. `;
    } else {
      const saved = await api('/api/projects',{project:short});
      const link = document.createElement('a');
      link.href = '/?room='+encodeURIComponent(saved.id);
      link.textContent = 'Open in Studio';
      status.textContent = `Created ${saved.title}. `;
      status.append(link);
    }
  });
}
