import { SLOTS } from '/core/rig.mjs';
import { drawFrame } from '/core/tv-frame.mjs';
import { prepareCast } from '/core/tv-rigs.mjs';
import { absorbStage } from '/lib/stage.mjs';
import { customLooksDefault, hasMods, selectBase, stockRig } from './manual-looks.mjs';

const slots = {
  parts: SLOTS,
  clothing: ['outfit', 'top', 'bottom', 'shoes'],
  accessories: ['head_top', 'eyes', 'neck_acc', 'back', 'left_hand_prop', 'right_hand_prop']
};
const pageSize = 8;
const validId = id => typeof id === 'string' && /^[\w-][\w.-]{0,159}$/.test(id) && !id.includes('..');
const label = slot => slot.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase());

function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function thumbnail(item, character) {
  const path = character ? `assets/characters/${item.id}/thumb.webp` : item.thumb || item.path;
  if (typeof path !== 'string' || !path.split('/').every(validId)) return null;
  const img = new Image();
  img.alt = '';
  img.loading = 'lazy';
  img.onerror = () => img.remove();
  img.src = '/assets/rizz/' + path;
  return img;
}

export async function castDialog(episode, station, onApply, episodes = []) {
  if (!episode.cast.length) throw Error('Open Stage to add an actor before casting.');
  if (!document.querySelector('link[href="/casting.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/casting.css';
    document.head.append(link);
  }
  const customDefault = await customLooksDefault();
  const rigs = episode.cast.map((_, i) => structuredClone(episode.rigs?.[i] ?? null));
  const dialog = document.createElement('dialog');
  dialog.className = 'casting';
  dialog.setAttribute('aria-labelledby', 'casting-title');
  dialog.innerHTML = `
    <div class="row"><h2 id="casting-title">Casting</h2><span class="title"></span></div>
    <div class="seats" role="group" aria-label="Edit seat"></div>
    <div class="workspace">
      <div class="studio">
        <canvas width="960" height="540" aria-label="Episode preview"></canvas>
        <div class="row"><span class="tag">Preview</span><input type="range" class="time" min="0" step="0.1" aria-label="Preview time"><output></output></div>
        <div class="notice" role="status"></div>
        <select class="reuse" aria-label="Reuse cast from another episode" hidden></select>
        <div class="row"><strong class="base"></strong><button class="clear">Clear seat</button></div>
        <div class="row"><label class="row">Flip<input type="checkbox" class="flip"></label>
          <label class="row">Standing<input type="checkbox" class="standing"></label>
          <label class="row grow">Scale<input class="scale" type="range" min="0.5" max="1.5" step="0.01"><span></span></label></div>
        <div class="row mods" hidden><small>Custom look applied</small><button class="stock">Clear mods</button></div>
        <div class="extras"></div>
      </div>
      <div class="library">
        <label class="row"><input class="custom" type="checkbox">Advanced custom looks</label>
        <small class="hint"></small>
        <div class="row">
          <select class="group" aria-label="Asset type"><option value="base">Character</option><option value="clothing">Clothing</option><option value="accessories">Accessories</option><option value="parts">Body parts</option></select>
          <select class="slot" aria-label="Slot"></select>
          <label class="row"><input type="checkbox" class="thumbs">Thumbnails</label>
        </div>
        <input type="search" class="query" aria-label="Search catalog" placeholder="Search by name, group or tag">
        <div class="results"></div>
        <div class="row"><span class="count" role="status"></span><button class="prev" aria-label="Previous page">←</button><button class="next" aria-label="Next page">→</button></div>
        <form class="row"><input class="manual" required maxlength="160" aria-label="Manual asset ID"><button>Use ID</button></form>
      </div>
    </div>
    <div class="row actions"><span role="alert"></span><button class="cancel">Cancel</button><button class="primary">Apply cast</button></div>`;
  const $ = selector => dialog.querySelector(selector);
  const custom = $('.custom');
  custom.checked = customDefault;
  custom.onchange = () => { group.value = 'base'; render(true); };
  const group = $('.group'), slot = $('.slot'), query = $('.query'), manual = $('.manual');
  const time = $('.time'), scale = $('.scale'), flip = $('.flip'), notice = $('.notice');
  const ctx = $('canvas').getContext('2d');
  const controller = new AbortController();
  let seat = 0, page = 0, catalog, catalogStatus = 'Loading catalog…', preview, scaleTimer;
  const reuse=$('.reuse'), looks=[];
  reuse.add(new Option('Reuse a cast member…',''));
  const seen=new Set();
  for(const source of episodes){
    if(source.id===episode.id)continue;
    source.rigs?.forEach((rig,i)=>{
      const key=JSON.stringify([source.cast[i],rig]);
      if(!rig||seen.has(key))return;
      seen.add(key);
      reuse.add(new Option(`${source.cast[i]} · ${source.title} · ${rig.base}`,String(looks.length)));
      looks.push(rig);
    });
  }
  reuse.hidden=!looks.length;
  reuse.onchange=()=>{
    if(!reuse.value)return;
    const look = structuredClone(looks[Number(reuse.value)]);
    rigs[seat] = custom.checked ? look : stockRig(look);
    reuse.value='';
    group.value='base';
    render(true);
  };
  $('.title').textContent = episode.title;
  time.max = episode.lines.reduce((sum, line) => sum + Number(line.duration), 0) || 1;
  time.value = Math.min(1, Number(time.max) / 2);

  function draw() {
    $('output').textContent = `${Number(time.value).toFixed(1)}s`;
    drawFrame(ctx, preview, station, Number(time.value));
  }
  time.oninput = draw;
  async function refreshPreview() {
    clearTimeout(scaleTimer);
    const draft = preview = structuredClone({ ...episode, rigs });
    if (draft.stage) absorbStage(draft);
    notice.textContent = 'Preparing preview…';
    try {
      const { errors } = await prepareCast(draft);
      if (draft !== preview || !dialog.open) return;
      draw();
      notice.textContent = errors.join(' · ');
    } catch (error) {
      if (draft === preview) notice.textContent = `Preview unavailable: ${error.message}`;
    }
  }

  function choose(id) {
    const rig = rigs[seat];
    if (group.value === 'base') rigs[seat] = selectBase(rig, id, custom.checked);
    else if (custom.checked && rig) (rig[group.value] ??= {})[slot.value] = id;
    render();
  }

  function results() {
    const key = group.value;
    const character = key === 'base' || key === 'parts';
    const words = query.value.toLowerCase().trim().split(/\s+/);
    const source = catalog?.[character ? 'characters' : key];
    const matches = (Array.isArray(source) ? source : []).filter(item => {
      if (!validId(item?.id)) return false;
      if (!character && item.slot !== slot.value) return false;
      const hay = [item.id, item.name, item.full_name, item.group, item.category, item.body_type, item.theme, item.tags].join(' ').toLowerCase();
      return words.every(word => hay.includes(word));
    });
    const start = page * pageSize;
    const grid = $('.results');
    grid.replaceChildren();
    const active = key === 'base' ? rigs[seat]?.base : rigs[seat]?.[key]?.[slot.value];
    for (const item of matches.slice(start, start + pageSize)) {
      const button = node('button', '');
      button.title = item.id;
      button.setAttribute('aria-pressed', String(item.id === active));
      const img = $('.thumbs').checked && thumbnail(item, character);
      if (img) button.append(img);
      const caption = node('span', item.name || item.full_name || item.id);
      caption.append(node('small', item.group || item.category || item.id));
      button.append(caption);
      button.onclick = () => choose(item.id);
      grid.append(button);
    }
    $('.count').textContent = matches.length ? `${start + 1}–${Math.min(start + pageSize, matches.length)} of ${matches.length}` : catalogStatus || 'No matches';
    $('.prev').disabled = !page;
    $('.next').disabled = start + pageSize >= matches.length;
  }

  function resetPage() {
    page = 0;
    results();
  }
  function changeGroup() {
    slot.hidden = group.value === 'base';
    slot.replaceChildren(...(slots[group.value] || []).map(s => new Option(label(s), s)));
    manual.placeholder = slot.hidden || group.value === 'parts' ? 'Character ID · rigchar_…' : 'Asset ID';
    manual.value = query.value = '';
    manual.setCustomValidity('');
    resetPage();
  }
  group.onchange = changeGroup;
  slot.onchange = () => { manual.value = ''; manual.setCustomValidity(''); resetPage(); };
  query.oninput = resetPage;
  $('.thumbs').onchange = results;
  $('.prev').onclick = () => { page--; results(); };
  $('.next').onclick = () => { page++; results(); };
  manual.oninput = () => manual.setCustomValidity('');
  $('form').onsubmit = event => {
    event.preventDefault();
    const id = manual.value.trim();
    if (!validId(id)) {
      manual.setCustomValidity('Use letters, digits, underscores, hyphens or single non-leading dots.');
      return manual.reportValidity();
    }
    choose(id);
    manual.value = '';
  };

  episode.cast.forEach((name, i) => {
    const button = node('button', `${i + 1} · ${name}`);
    button.dataset.side = i;
    button.onclick = () => {
      seat = i;
      group.value = 'base';
      render(true);
    };
    $('.seats').append(button);
  });
  function render(reset = false) {
    const rig = rigs[seat];
    dialog.querySelectorAll('.seats button').forEach((button, i) => button.setAttribute('aria-pressed', String(seat === i)));
    $('.base').textContent = rig?.base || 'Default presenter';
    $('.clear').disabled = scale.disabled = flip.disabled = !rig;
    $('.hint').textContent = custom.checked ? 'Keep mods when switching characters.' : 'Switching or reusing characters selects their stock look.';
    $('.mods').hidden = !hasMods(rig);
    group.hidden = !custom.checked;
    for (const option of group.options) option.disabled = (!custom.checked || !rig) && option.value !== 'base';
    flip.checked = !!rig?.flip;
    $('.standing').checked=!!rig?.fullBody;
    $('.standing').disabled=!rig;
    scale.value = rig?.scale ?? 1;
    scale.nextElementSibling.textContent = `${Math.round(scale.value * 100)}%`;
    $('.extras').replaceChildren();
    if (custom.checked) for (const [key, names] of Object.entries(slots)) {
      for (const name of names) {
        const value = rig?.[key]?.[name];
        const id = value?.id || value;
        if (!id) continue;
        const remove = node('button', `${label(name)} · ${id} ×`);
        remove.title = `Remove ${label(name)}: ${id}`;
        remove.onclick = () => {
          delete rig[key][name];
          if (!Object.keys(rig[key]).length) delete rig[key];
          render();
        };
        $('.extras').append(remove);
      }
    }
    if (reset) changeGroup();
    else results();
    refreshPreview();
  }
  $('.stock').onclick = () => { rigs[seat] = stockRig(rigs[seat]); render(); };
  $('.clear').onclick = () => {
    rigs[seat] = null;
    group.value = 'base';
    render(true);
  };
  flip.onchange = () => { rigs[seat].flip = flip.checked; refreshPreview(); };
  $('.standing').onchange=()=>{rigs[seat].fullBody=$('.standing').checked;refreshPreview();};
  scale.oninput = () => {
    rigs[seat].scale = Number(scale.value);
    scale.nextElementSibling.textContent = `${Math.round(scale.value * 100)}%`;
    clearTimeout(scaleTimer);
    scaleTimer = setTimeout(refreshPreview, 150);
  };
  $('.cancel').onclick = () => dialog.close();
  $('.primary').onclick = async () => {
    $('.primary').disabled = true;
    try {
      await onApply(structuredClone(rigs));
      dialog.close();
    } catch (error) {
      $('.actions span').textContent = error.message;
      $('.primary').disabled = false;
    }
  };
  dialog.onclose = () => { clearTimeout(scaleTimer); controller.abort(); dialog.remove(); };
  document.body.append(dialog);
  dialog.showModal();
  render(true);
  try {
    const response = await fetch('/api/tv/catalog', { signal: controller.signal });
    if (!response.ok) throw new Error();
    catalog = await response.json();
    catalogStatus = '';
  } catch {
    catalogStatus = 'Catalog unavailable · enter an ID';
  }
  if (dialog.open) resetPage();
}
