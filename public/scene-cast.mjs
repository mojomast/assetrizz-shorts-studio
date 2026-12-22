// One save at a time, using Create's authoritative episode revision and undo history.
export async function openSceneCast({project,sceneId,api,onSelect,onSave}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sceneCast';
  dialog.setAttribute('aria-labelledby','sceneCastTitle');
  dialog.innerHTML = `
    <header><h2 id="sceneCastTitle">Scene cast</h2><button type="button" data-done>Done</button></header>
    <select aria-label="Scene" data-scenes></select>
    <div class="castLayout">
      <div><div data-roster></div><button type="button" data-add>+ New character</button></div>
      <form>
        <label>Character name<input required maxlength="48" name="actorName" autocomplete="off"></label>
        <p class="muted small" data-scope></p>
        <label>Stock character<input type="search" name="search" placeholder="Search stock characters"></label>
        <div class="stockChoices" data-grid></div>
        <p data-choice class="small"></p>
        <button class="primary" type="submit">Save character</button>
      </form>
    </div>
    <output role="status"></output>`;
  document.body.append(dialog);
  const find = sel => dialog.querySelector(sel);
  const form = find('form'), {actorName,search} = form.elements;
  const scenePick = find('[data-scenes]'), status = find('output');
  const roster = find('[data-roster]'), grid = find('[data-grid]');
  const stage = () => project.episode.stage;
  let selected, base, stock = [], loading = true, busy = false;
  function element(tag,text) {
    const el = document.createElement(tag); el.textContent = text; return el;
  }
  function action(text, handler) {
    const btn = element('button',text); btn.type = 'button'; btn.onclick = handler; return btn;
  }
  for (const [i,s] of stage().scenes.entries()) scenePick.add(new Option(`${i+1} · ${s.name}`,s.id,false,s.id===sceneId));
  function drawGrid() {
    const query = search.value.trim().toLowerCase();
    const choices = stock.filter(c => `${c.name} ${c.group} ${c.id} ${c.tags || ''}`.toLowerCase().includes(query));
    grid.replaceChildren();
    if (!choices.length) grid.textContent = loading ? 'Loading characters…' : stock.length ? 'No matching characters.' : 'No stock characters available. Check your asset library.';
    let shown = 0;
    function more() {
      for (const item of choices.slice(shown,shown+36)) {
        const btn = action(item.name || item.id, () => {
          base = item.id;
          if (!selected && !actorName.value.trim()) actorName.value = (item.name || '').slice(0,48);
          for (const el of grid.querySelectorAll('[aria-pressed]')) el.setAttribute('aria-pressed',String(btn===el));
          find('[data-choice]').textContent = `Stock · ${item.name || item.id}`;
        });
        btn.setAttribute('aria-pressed',String(item.id === (base ?? selected?.rig?.base)));
        if (/^[\w.-]+$/.test(item.id)) {
          const image = new Image(); image.alt = ''; image.loading = 'lazy'; image.onerror = () => image.remove();
          image.src = `/assets/rizz/assets/characters/${item.id}/${item.thumb === null ? 'heads/neutral.webp' : 'thumb.webp'}`;
          btn.prepend(image);
        }
        grid.append(btn); shown++;
      }
      if (shown < choices.length) grid.append(action('Show more',e=>{e.currentTarget.remove(); more();}));
    }
    more();
  }
  function render(actorId) {
    const scene = stage().scenes.find(s=>s.id===scenePick.value);
    const here = new Set(scene.placements.map(p=>p.actorId));
    selected = stage().actors.find(a=>a.id===(actorId ?? scene.placements[0]?.actorId));
    roster.replaceChildren();
    for (const present of [true,false]) {
      const actors = stage().actors.filter(a=>here.has(a.id)===present);
      if (!actors.length && !present) continue;
      roster.append(element('h3',`${present ? 'In this scene' : 'Other characters'} · ${actors.length}`));
      for (const actor of actors) {
        const row = element('div',''); row.className='rosterRow';
        const edit = action(actor.name,()=>{status.textContent='';render(actor.id);});
        edit.setAttribute('aria-pressed',String(selected===actor));
        const toggle = action(present ? 'Remove' : 'Add here',()=>save({action:present?'leave':'enter',actorId:actor.id}));
        toggle.setAttribute('aria-label',`${present?'Remove':'Add'} ${actor.name} ${present?'from':'to'} this scene`);
        row.append(edit,toggle); roster.append(row);
      }
    }
    actorName.value = selected?.name || ''; base = undefined; search.value='';
    find('[data-scope]').textContent = selected ? 'Name and look apply throughout this episode. Choosing a stock look replaces any custom layers.' : 'Adds a new character to this scene and the episode cast.';
    find('[data-choice]').textContent = selected ? `Current · ${stock.find(c=>c.id===selected.rig?.base)?.name || selected.rig?.base || 'Presenter'}` : 'Choose a stock character below.';
    find('[type=submit]').textContent = selected ? 'Save character' : 'Add to scene';
    drawGrid();
  }
  async function save(edit) {
    if (busy) return;
    busy=true; find('.castLayout').inert=true; scenePick.disabled=true; find('[data-done]').disabled=true;
    status.textContent='Saving…';
    try {
      const result = await api(`/api/creative/projects/${encodeURIComponent(project.id)}/scene-cast`,{
        method:'POST',body:{...edit,sceneId:scenePick.value,episodeRevision:project.episodeRevision}
      });
      project = result.project; onSave(result,scenePick.value);
      render(result.actorId); status.textContent=`${result.message} · Saved. Undo in Create.`;
    } catch (error) {status.textContent=error.message;}
    finally {busy=false; find('.castLayout').inert=false; scenePick.disabled=false; find('[data-done]').disabled=false;}
  }
  scenePick.onchange = ()=>{status.textContent='';onSelect(scenePick.value);render();};
  search.oninput = drawGrid;
  form.onsubmit = e=>{
    e.preventDefault();
    if (!selected && !base) {status.textContent='Select a stock character first.';return;}
    save({action:selected?'update':'add',actorId:selected?.id,name:actorName.value,base});
  };
  find('[data-add]').onclick=()=>{status.textContent='';render('');actorName.focus();};
  find('[data-done]').onclick=()=>dialog.close();
  dialog.oncancel=e=>{if (busy) e.preventDefault();};
  dialog.onclose=()=>dialog.remove();
  dialog.showModal(); render();
  try {
    const data=await api('/api/assets/catalog');
    stock=(data.characters || []).filter(c=>c.available!==false);
  } catch (error) {status.textContent=error.message;}
  loading=false; drawGrid();
  const current = stock.find(c=>c.id===selected?.rig?.base);
  if (current && !base) find('[data-choice]').textContent = `Current · ${current.name || current.id}`;
}
