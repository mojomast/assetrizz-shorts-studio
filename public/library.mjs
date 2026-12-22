import { toStage, syncStage } from '/lib/stage.mjs';
import { applyItem, stageCopyId } from '/lib/apply-item.mjs';
import { sampleMotion } from '/lib/motions.mjs';
import { drawFrame } from '/core/tv-frame.mjs';
import { drawProp, locations, propKinds } from '/core/scenery.mjs';

const $ = id => document.getElementById(id);
const types = ['motion','prop','character','scene','episode','camera','graphics','other'];
const forgeTypes = ['prop','motion','camera','scene','character','graphics'];
const title = text => text.charAt(0).toUpperCase() + text.slice(1);
const uid = prefix => prefix + '-' + crypto.getRandomValues(new Uint32Array(2)).join('-');
const pin = ({id,version}) => ({id,version});
const key = item => `${item.id}@${item.version}`;
const clone = value => structuredClone(value);
const metadata = value => typeof value === 'object' ? JSON.stringify(value) : value || '';
const readMetadata = box => box.value.trim().startsWith('{') ? JSON.parse(box.value) : box.value.trim();
const sheet = $('sheet'), panel = $('panel');
let network, episode, library, category = '', favorites = false, matches = [], limit = 24;
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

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
function reportLibraryItem(item) {
  const stable = Boolean(item?.id && library?.items?.some(entry => entry.id === item.id));
  reportContext(stable
    ? { selectedProps: [item.id], selectedTracks: ['library'] }
    : { selectedProps: [], selectedTracks: ['library'] });
}

function el(tag, ...children) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}
function row(...children) {
  const node = el('div', ...children);
  node.className = 'row';
  return node;
}
function button(text, click, style = '') {
  return Object.assign(el('button', text), {type:'button', onclick:click, className:style});
}
function field(label, input) { return el('label', label, input); }
function input(value = '', type = 'text') { return Object.assign(el('input'), {type, value}); }
function select(pairs, value) {
  const box = el('select');
  for (const pair of pairs) box.add(Array.isArray(pair) ? new Option(pair[1],pair[0]) : new Option(title(pair),pair));
  if (value != null) box.value = value;
  return box;
}
function open(heading, ...children) {
  $('heading').textContent = heading;
  $('error').textContent = '';
  panel.replaceChildren(...children);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
function notice(text, error = false) {
  $('notice').classList.toggle('error', error);
  $('notice').textContent = text;
}
async function run(task) {
  if (sheet.inert) return;
  const main = document.querySelector('main');
  sheet.inert = main.inert = $('episode').disabled = true;
  $('error').textContent = '';
  try { await task(); }
  catch (error) {
    if (sheet.open) $('error').textContent = error.message;
    else notice(error.message,true);
  } finally { sheet.inert = main.inert = $('episode').disabled = false; }
}
$('close').onclick = () => sheet.close();
sheet.oncancel = event => { if (sheet.inert) event.preventDefault(); };
sheet.onclose = () => { panel.replaceChildren(); reportContext({ selectedProps: [] }); };

async function api(url, body) {
  const response = await fetch(url, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {});
  const data = await response.json();
  if (response.status === 409) throw Error(`${data.error || 'Revision conflict'}. Reload before trying again.`);
  if (!response.ok || data.error) throw Error(data.error || response.statusText);
  return data;
}
const endpoint = '/api/tv/library';
async function load() {
  const items = [];
  let snapshot;
  do {
    const page = await api(`${endpoint}?status=all&limit=100&offset=${items.length}`);
    if (snapshot && page.revision !== snapshot.revision) throw Error('Collection changed while loading. Reload the page.');
    snapshot = page;
    items.push(...page.items);
    if (!page.items.length) break;
  } while (items.length < snapshot.total);
  library = {...snapshot,items};
}
async function change(action, patch) {
  library = await api(endpoint + '?status=all', {revision:library.revision, action, ...patch});
  if (library.total > library.items.length) await load();
  render();
}
function chooseEpisode() {
  episode = network.episodes.find(e => e.id === $('episode').value);
  // Preserve project, return path and other shared context parameters when the
  // selected episode changes; only episodeId belongs to this page's selection.
  const params = new URLSearchParams(location.search);
  if (episode) params.set('episodeId', episode.id); else params.delete('episodeId');
  const query = params.toString() ? '?' + params.toString() : '';
  history.replaceState(null,'',location.pathname + query + location.hash);
  for (const page of ['motion','stage','director']) $(page).href = `/${page}.html${query}`;
  $('capture').disabled = !episode;
  render();
  reportContext({ workspace: 'library' });
}

// Each preview has a stable episode identity for the renderer's cast cache.
function previewEpisode({type,data}) {
  if (type === 'episode') return data;
  const ep = episode ? toStage(episode) : {title:'Preview',kind:'talk',stage:{version:1,actors:[],scenes:[{id:'main',location:'studio',placements:[],props:[]}]}};
  const line = {actorId:null,text:'',silent:true,duration:8,shot:'wide'};
  if (type === 'character') {
    ep.stage.actors = [{...data,hidden:false}];
    ep.stage.scenes = [{id:'portrait',location:'studio',placements:[{actorId:data.id,x:640,y:645,scale:1.32}],props:[]}];
  } else if (type === 'scene') {
    ep.stage.scenes = [data];
    for (const {actorId} of data.placements || []) {
      if (!ep.stage.actors.some(a => a.id === actorId)) ep.stage.actors.push({id:actorId,name:actorId});
    }
  } else if (type === 'camera') Object.assign(line,data);
  ep.lines = [line];
  ep.cues = type === 'graphics' ? data.cues : [];
  return syncStage(ep);
}
function pose(ctx, clip, t) {
  const p = sampleMotion(clip,t % clip.duration);
  ctx.translate(640,360);
  ctx.scale(.36,.36);
  ctx.translate(-445,-830);
  ctx.lineCap = 'round';
  function stroke(x,y,u,v,w,color) {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
    ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke();
  }
  for (const side of ['left','right']) {
    const left = side === 'left';
    const [x,y] = p[side+'_ankle'], [u,v] = p[side+'_wrist'];
    const hip = left ? 354 : 535;
    const tint = left ? '#70dbff' : '#deb3ff';
    stroke(hip,930,hip+x,1590+y,102,tint);
    stroke(left?265:625,513,(left?234:652)+u,895+v,88,tint);
  }
  stroke(445,550,445,835,324,'#f4f7ff');
  ctx.translate(445,320); ctx.rotate(p.head_angle*Math.PI/180);
  stroke(0,-40,0,0,338,'#ffca54');
  for (const x of [-53,53]) stroke(x,-25,x,10,28,'#141e2b');
}
function preview(item) {
  const canvas = Object.assign(el('canvas'), {width:640,height:360});
  const ctx = canvas.getContext('2d');
  const {type,data} = item;
  let ep, failed = false;
  canvas.paint = t => {
    if (failed) return;
    ctx.save();
    ctx.scale(.5,.5); ctx.clearRect(0,0,1280,720);
    try {
      if (type === 'motion') pose(ctx,data,t);
      else if (type === 'prop') {
        const scale = ({cup:5.4,sign:2,box:3,plant:1.8,mic:3,lamp:1.4})[data.kind] || 1.6;
        drawProp(ctx,{...data,x:640,y:565+12*Math.sin(t*2),scale},t);
      } else if (['scene','character','episode','camera','graphics'].includes(type)) {
        ep ??= previewEpisode(item);
        const duration = ep.lines.reduce((sum,line) => sum+line.duration,0);
        drawFrame(ctx,ep,network.stations[0] || {name:'Studio'},t % (duration || 1));
      } else {
        ctx.font = 'bold 64px monospace'; ctx.fillStyle = '#bcd7ff'; ctx.textAlign = 'center';
        ctx.fillText(`{ ${type} }`,640,380);
      }
    } catch {
      failed = true;
      canvas.width = 640;
      ctx.font = '20px system-ui'; ctx.fillStyle = '#ccd5e8'; ctx.textAlign = 'center';
      ctx.fillText('Preview unavailable',320,180);
    } finally { ctx.restore(); }
  };
  return canvas;
}
function tick() {
  if (document.hidden) return;
  for (const canvas of (sheet.open ? panel : $('cards')).querySelectorAll('canvas')) {
    const rect = canvas.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight || (!playing && canvas.painted)) continue;
    canvas.paint(playing ? performance.now()/1000 : 0);
    canvas.painted = true;
  }
}
setInterval(tick,100);
$('play').setAttribute('aria-pressed',playing);
$('play').onclick = () => $('play').setAttribute('aria-pressed',playing = !playing);

function card(item, source = false) {
  const meta = source ? 'Capture from episode' : `v${item.version} · ${title(item.status)} · ${(item.tags || []).join(' · ')}`.replace(/ · $/,'');
  const view = button('',() => source ? edit(item) : inspect(item),'card');
  view.setAttribute('aria-haspopup','dialog');
  view.append(preview(item),el('b',item.type),el('strong',item.name),el('small',meta));
  const article = el('article',view);
  if (!source) article.dataset.itemId = item.id;
  article.dataset.version = item.version;
  if (!source) {
    const star = button(item.favorite ? '★' : '☆',() => run(() => change('favorite',pin(item))),item.favorite ? 'gold' : '');
    star.setAttribute('aria-label',`Favorite ${item.name}`);
    star.setAttribute('aria-pressed',!!item.favorite);
    article.append(star);
  }
  return article;
}
function render() {
  const query = $('search').value.toLowerCase().trim().split(/\s+/);
  const filtered = library.items.filter(item => {
    if (favorites && !item.favorite || $('status').value && item.status !== $('status').value) return false;
    const text = [key(item),item.name,item.description,item.type,metadata(item.license),metadata(item.provenance),item.hash,...item.dependencies.map(key),...item.tags].join(' ').toLowerCase();
    return query.every(term => text.includes(term));
  });
  $('types').replaceChildren(...['',...new Set([...types,...library.items.map(item=>item.type)])].map(type => {
    const count = filtered.filter(item => !type || item.type === type).length;
    const tab = button(`${title(type || 'all')}  ${count}`,() => {category = type; reset();});
    tab.setAttribute('aria-pressed',category === type);
    return tab;
  }));
  matches = filtered.filter(item => !category || item.type === category);
  $('stars').setAttribute('aria-pressed',favorites);
  $('requests').textContent = `Requests · ${library.requests.length}`;
  $('export').disabled = !matches.length;
  $('more').hidden = matches.length <= limit;
  $('cards').replaceChildren(...matches.slice(0,limit).map(item => card(item)));
  notice(matches.length ? `${Math.min(limit,matches.length)} of ${matches.length} versions · Select a card to inspect or apply` : 'No matches. Change filters or capture a new asset.');
  if (!library.items.length && episode) {
    notice('Your collection is empty. Select a preview to capture your first draft from this episode.');
    const sources = captures();
    $('cards').append(...sources.filter((item,i) => sources.findIndex(other => other.type === item.type) === i).map(item => card(item,true)));
  }
}
function reset() { limit = 24; render(); }
$('search').oninput = $('status').onchange = reset;
$('stars').onclick = () => {favorites = !favorites; reset();};
$('more').onclick = () => {limit += 24; render();};

function captures() {
  const ep = toStage(episode), result = [];
  function add(type,name,data) {
    result.push({id:uid(type),version:'1.0.0',name,type,data,provenance:`Episode ${ep.id} · revision ${network.revision}`,
      dependencies:type === 'episode' ? ep.resources || [] : []});
  }
  for (const actor of ep.stage.actors) add('character',actor.name,actor);
  for (const motion of ep.motions || []) add('motion',motion.name,motion);
  for (const scene of ep.stage.scenes) {
    add('scene',scene.name,scene);
    for (const prop of scene.props || []) add('prop',`${prop.label || prop.kind} · ${scene.name}`,prop);
  }
  add('episode',ep.title,ep);
  ep.lines.forEach(({focus=[],zoom=1,shot='auto'},i) => add('camera',`Line ${i+1} · ${shot} ×${zoom}`,{focus,zoom,shot}));
  if (ep.cues?.length) add('graphics',`${ep.title} · Graphics`,{cues:ep.cues});
  return result;
}
$('capture').onclick = () => {
  const records = captures(), type = select(types.slice(0,-1),category && category !== 'other' ? category : records[0].type);
  const source = el('select'), sample = el('div');
  const next = button('Create draft',() => edit(records[source.value]),'primary');
  source.onchange = () => {
    next.disabled = !source.value;
    sample.replaceChildren(next.disabled ? el('p',`No ${type.value} assets in this episode. Save one in the ${type.value === 'motion' ? 'Motion' : 'Stage'} editor first.`) : preview(records[source.value]));
  };
  type.onchange = () => {
    source.replaceChildren();
    records.forEach((entry,index) => { if (type.value === entry.type) source.add(new Option(entry.name,index)); });
    source.onchange();
  };
  type.onchange();
  open('Capture from episode',el('p',episode.title),row(field('Type',type),field('Source',source)),sample,next);
};

function edit(item) {
  reportLibraryItem(item);
  const name = input(item.name), version = input(item.version), tags = input(item.tags?.join(', '));
  const description = el('textarea',item.description || ''), license = input(metadata(item.license)), provenance = input(metadata(item.provenance));
  version.disabled = !!item.status;
  const json = el('textarea',JSON.stringify(item.data,null,2));
  json.className = 'code';
  const image = el('div',preview(item)), controls = row();
  const options = {
    motion:{duration:2},prop:{kind:propKinds,color:'#ffca54',label:'',scale:1},character:{name:''},
    scene:{location:locations,lighting:['day','dusk','night']},
    camera:{shot:['auto','wide','left','right'],zoom:1},episode:{title:''}
  };
  function refresh() {
    try {
      const data = JSON.parse(json.value);
      image.replaceChildren(preview({...item,data}));
      controls.replaceChildren();
      for (const [key,def] of Object.entries(options[item.type] || {})) {
        const box = Array.isArray(def) ? select(def,data[key] || def[0]) : input(data[key] ?? def,typeof def === 'number' ? 'number' : key === 'color' ? 'color' : 'text');
        box.step = 'any';
        box.oninput = () => {
          data[key] = typeof def === 'number' ? +box.value : box.value;
          json.value = JSON.stringify(data,null,2);
          image.replaceChildren(preview({...item,data}));
        };
        controls.append(field(title(key),box));
      }
      $('error').textContent = '';
    } catch (error) { $('error').textContent = error.message; controls.replaceChildren(); }
  }
  json.onchange = refresh;
  refresh();
  const save = button('Save draft',() => run(async () => {
    const draft = {...item,name:name.value.trim(),description:description.value.trim(),version:version.value.trim(),
      tags:tags.value.split(',').map(s => s.trim()).filter(Boolean),license:readMetadata(license),provenance:readMetadata(provenance),
      data:JSON.parse(json.value),status:'draft'};
    if (!item.status && library.items.some(i => key(i) === key(draft))) throw Error('Version already exists. Choose another version.');
    await change('save',{item:draft});
    inspect(library.items.find(i => key(i) === key(draft)));
  }),'primary');
  open(`${item.status ? 'Edit' : 'New'} ${item.type} draft`,image,controls,el('hr'),
    row(field('Library name',name),field('Version',version)),field('Tags · comma separated',tags),field('Description',description),
    row(field('Source / creator',provenance),field('License / usage terms',license)),
    el('details',el('summary','Advanced · asset JSON'),field('Data',json)),save);
}

function inspect(item) {
  reportLibraryItem(item);
  const {status,type} = item;
  const versions = library.items.filter(i => i.id === item.id);
  const version = select(versions.map(i => [i.version,`v${i.version} · ${i.status}`]),item.version);
  version.setAttribute('aria-label', `Version for ${item.name}`);
  version.onchange = () => inspect(versions.find(i => i.version === version.value));
  const actions = row();
  function action(text,command) {
    return button(text,() => run(async () => {
      await change(command,pin(item));
      if (command === 'delete') sheet.close();
      else inspect(library.items.find(i => key(i) === key(item)));
    }),command === 'publish' ? 'primary' : '');
  }
  if (status === 'draft' || status === 'review') actions.append(action('Publish','publish'),button('Edit draft',() => edit(item)),action('Delete draft','delete'));
  if (status === 'published') {
    if (episode && types.slice(0,-1).includes(type)) actions.append(button('Apply to episode',() => applyDialog(item),'primary'));
    actions.append(action('Deprecate','deprecate'));
  }
  actions.append(button('New variant',() => {
    const parts = item.version.split('.').map(Number);
    do { parts[2]++; } while (versions.some(i => i.version === parts.join('.')));
    edit({...clone(item),status:undefined,version:parts.join('.'),favorite:false,review:undefined,provenance:{source:item.provenance || '',derivedFrom:pin(item)}});
  }),button('Export',() => exportPack([item])));
  const used = network.episodes.filter(ep => ep.resources?.some(p => key(p) === key(item)));
  open(item.name,preview(item),row(el('strong',title(type)),version),actions,el('p',item.description || ''),
    el('p',(item.tags || []).map(tag => '#'+tag).join('  ')),el('hr'),el('p',key(item)),
    el('p',`Source: ${metadata(item.provenance) || 'Unrecorded'} · License: ${metadata(item.license) || 'Unrecorded'}`),
    el('p',`Dependencies: ${item.dependencies?.map(key).join(', ') || 'None'}`),
    el('p',`Pinned in: ${used.map(e => e.title).join(', ') || 'No episodes'}`));
}

function applyDialog(item) {
  const ep = toStage(episode);
  const scene = select(ep.stage.scenes.map(s => [s.id,s.name]),ep.lines[0].sceneId);
  const line = select(ep.lines.map((l,i) => [i,`${i+1} · ${l.text || 'Silent'}`]));
  const actor = select([['','Clip only'],...ep.stage.actors.map(a => [a.id,a.name])],ep.lines[0]?.actorId);
  line.onchange = () => { actor.value = ep.lines[line.value]?.actorId || ''; };
  const hints = {
    episode:'Use the entire library episode, including its title, script and cast.',
    graphics:'Replace the selected episode’s graphic cues.',
    scene:'Add a scene and switch the selected line to it. Only matching actor IDs keep their placements.',
    character:'Add a cast member at center stage.',prop:'Add the prop at its saved coordinates. Unmatched owners are removed.',
    camera:'Replace line framing. Only matching focus IDs are kept.',motion:'Add the clip and optionally assign it to an actor on this line.'
  };
  const fields = [];
  if (['character','prop'].includes(item.type)) fields.push(field('Scene',scene));
  if (['camera','motion','scene'].includes(item.type)) fields.push(field('Line',line));
  if (item.type === 'motion') fields.push(field('Actor',actor));
  const guard = !episode.stage || item.type === 'episode';
  const copyId = stageCopyId(episode,network.episodes);
  const destination = select([['copy',`New stage copy · ${copyId}`],['replace',`Overwrite original · ${episode.id}`]]);
  const save = button('Apply & save episode',() => run(async () => {
    const updated = applyItem(item,episode,{lineIndex:+line.value,sceneId:scene.value,actorId:actor.value});
    if (guard && destination.value !== 'replace') {
      updated.id = copyId;
      updated.title = updated.title.slice(0,112).trimEnd() + ' · Stage';
    }
    network = await api('/api/tv',{revision:network.revision,operations:[{type:'episode.save',episode:updated}]});
    sheet.close();
    populate(updated.id);
    notice(`Saved ${episode.title} (${updated.id}) with ${item.name} v${item.version}. Open Stage to review.`);
  }),'primary');
  if (guard) {
    const impact = el('p');
    destination.onchange = () => {
      const replace = destination.value === 'replace';
      impact.textContent = replace ? 'This replaces the original everywhere it is scheduled.' : 'The original and its playlists will stay unchanged.';
      save.textContent = replace ? 'Overwrite original episode' : 'Apply & save copy';
    };
    destination.onchange();
    fields.push(field(episode.stage ? 'Save as' : 'Converting from desk to stage changes framing. Save as',destination),impact);
  }
  open(`Apply ${item.name}`,el('strong',`Target: ${ep.title}`),el('p',hints[item.type]),...fields,
    el('p',`Saves a staged episode with pin ${key(item)}.`),row(button('Back',() => inspect(item)),save));
}

async function forgeAction(body) {
  const result = await api('/api/tv/forge',body);
  await load();
  render();
  return result;
}
function requests() {
  const type = select(types), description = el('textarea');
  const forgeNow = input(); forgeNow.type = 'checkbox'; forgeNow.checked = true;
  const create = button('Submit request',() => run(async () => {
    if (!description.value.trim()) throw Error('Describe the asset you need.');
    const id = uid('request'), brief = description.value.trim();
    await change('request',{request:{id,type:type.value,description:brief}});
    if (forgeNow.checked && forgeTypes.includes(type.value)) {
      const queued = library.requests.find(r => r.id === id) || library.requests.find(r => !['fulfilled','cancelled','failed'].includes(r.status) && r.type === type.value && r.description === brief);
      try {
        const result = await forgeAction({action:'run',id:queued?.id || id});
        requests();
        notice(`Forge request ${result.request.status}${result.resource ? ` · pinned ${key(result.resource)}` : result.evidence?.reuse ? ' · reused existing publication' : ''}.`);
        return;
      } catch (error) {
        requests();
        notice(`Request saved, but Asset Forge is unavailable: ${error.message}`,true);
        return;
      }
    }
    requests();
  }),'primary');
  open('Asset requests',field('Type',type),field('Brief',description),el('label',forgeNow,' Generate & validate now'),create);
  for (const request of library.requests) {
    const status = select([...new Set([request.status || 'open','open','in-progress','fulfilled','cancelled'])]);
    const update = button('Update',() => run(async () => {
      await change('update',{id:request.id,request:{...request,status:status.value}});
      requests();
    }));
    const controls = row(status,update);
    const act = (label,action,style='') => button(label,() => run(async () => {
      const result = await forgeAction({action,id:request.id});
      requests();
      notice(`Request ${result.request.id}: ${result.request.status}${result.resource ? ` · pinned ${key(result.resource)}` : ''}`);
    }),style);
    if (forgeTypes.includes(request.type)) {
      if (['open','generating',undefined,''].includes(request.status)) controls.append(act('Forge','run','primary'));
      if (request.status === 'review') controls.append(act('Approve & publish','approve','primary'));
      if (['open','generating','review',undefined,''].includes(request.status)) controls.append(act('Cancel','cancel'));
    }
    const meta = [];
    if (request.reviewPolicy) meta.push(`policy: ${request.reviewPolicy}`);
    if (request.attempts) meta.push(`attempts: ${request.attempts}`);
    if (request.candidate) meta.push(`candidate: ${key(request.candidate)}`);
    if (request.resource) meta.push(`pin: ${key(request.resource)}`);
    if (request.evidence?.reuse) meta.push(`reused: ${request.evidence.reuse.matchedBy}`);
    const last = request.diagnostics?.at(-1);
    if (last && ['failed','generating'].includes(request.status)) meta.push(last.message);
    panel.append(el('hr'),el('strong',title(request.type)),el('p',request.description),controls,...(meta.length ? [el('small',meta.join(' · '))] : []));
  }
}
$('requests').onclick = requests;

function exportPack(records) {
  const available = new Map(library.items.map(item => [key(item),item]));
  const packed = new Map(records.map(item => [key(item),item]));
  for (const item of packed.values()) {
    for (const dep of item.dependencies || []) if (available.has(key(dep))) packed.set(key(dep),available.get(key(dep)));
  }
  const data = JSON.stringify({items:[...packed.values()]},null,2);
  const url = URL.createObjectURL(new Blob([data],{type:'application/json'}));
  const link = Object.assign(el('a'),{href:url,download:'creative-library.json'});
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
$('export').onclick = () => exportPack(matches);
$('harvest').onclick = () => run(async()=>{
  const pack=await api('/api/tv/harvest',{episodeIds:[$('episode').value]});
  if(!pack.items.length)throw Error('No reusable stage assets found.');
  await reviewPack(pack.items,'Episode harvest');
});
$('import').onclick = () => $('file').click();
$('file').onchange = () => run(async () => {
  const file = $('file').files[0];
  if (!file) return;
  $('file').value = '';
  const pack = JSON.parse(await file.text()), items = Array.isArray(pack) ? pack : pack.items;
  if (!Array.isArray(items) || !items.length) throw Error('Select a JSON pack with a nonempty items array.');
  await reviewPack(items,file.name);
});
async function reviewPack(items,name){
  const revision = library.revision;
  const report = await api(endpoint,{action:'import',revision,items,preview:true});
  const apply = button(`Import ${items.length} versions`,() => run(async () => {
    await change('import',{items});
    sheet.close();
    notice(`Imported ${name}.`);
  }),'primary');
  open('Review pack',el('strong',name),el('p',items.slice(0,12).map(i => `${i.name} v${i.version}`).join(' · ')),
    el('p',items.length > 12 ? `And ${items.length-12} more` : ''),el('p',report.conflicts?.length ? JSON.stringify(report.conflicts) : ''),apply);
}

function populate(id) {
  $('episode').replaceChildren(...network.episodes.map(ep => new Option(ep.title,ep.id)));
  if (network.episodes.some(ep => ep.id === id)) $('episode').value = id;
  chooseEpisode();
}
$('episode').onchange = chooseEpisode;
run(async () => {
  [network] = await Promise.all([api('/api/tv'),load()]);
  populate(new URLSearchParams(location.search).get('episodeId'));
});
