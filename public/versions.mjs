import {drawFrame} from './core/tv-frame.mjs';
const el=id=>document.getElementById(id);
function rzPref(key){
  let explicit='';
  try{explicit=new URLSearchParams(location.search).get(key)||'';}catch{}
  if(explicit) return explicit;
  try{return window.RizzShell?.getContext?.()?.[key]||'';}catch{return '';}
}
function rzSet(patch){
  try{window.RizzShell?.setContext?.(patch);}catch{}
}
let network,index;
function node(tag,copy){const n=document.createElement(tag);n.textContent=copy;return n}
function report(err){el('versionStatus').textContent=err.message}
async function api(path,body){
  const res=await fetch('/api/tv'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await res.json();if(!res.ok) throw new Error(data.error);return data;
}
async function load(){
  const [n,i]=await Promise.all([api(''),api('/revisions')]);
  if(n.revision!==i.revision) throw new Error('Changes received during load. Reload versions.');
  network=n;index=i;
  const select=el('versionObject'), prev=select.value;
  select.replaceChildren(...['episode','station'].flatMap(kind=>n[kind+'s'].map(v=>new Option(`${kind} · ${v.title||v.name}`,`${kind}:${v.id}`))));
  const requested=[rzPref('episodeId'),rzPref('stationId')].filter(Boolean).flatMap(id=>[`episode:${id}`,`station:${id}`]);
  const wanted=[prev,...requested].find(value=>[...select.options].some(o=>o.value===value));
  if(wanted) select.value=wanted;
  render();
}
function button(label,handler){const b=node('button',label);b.onclick=()=>handler().catch(report);return b}
function render(){
  const [kind,id]=el('versionObject').value.split(':'),current=network[kind+'s'].find(v=>v.id===id);
  const matches=v=>v.id===id&&v.kind===kind;
  el('versionStatus').textContent=`Revision ${index.revision}`;
  el('compare').replaceChildren();
  async function act(action,options){
    await api('/revisions',{kind,id,revision:index.revision,action,...options});await load();
  }
  el('locks').replaceChildren(...(kind==='station'?['all']:index.tracks).map(track=>{
    const locked=index.locks.some(v=>matches(v)&&v.track===track);
    const action=locked?'unlock':'lock';
    const b=button(`${locked?'Unlock':'Lock'} ${track}`,()=>act(action,{track}));
    b.setAttribute('aria-pressed',String(locked));return b;
  }));
  el('snapshot').onclick=()=>act('snapshot',{name:el('snapshotName').value}).then(()=>el('snapshotName').value='').catch(report);
  el('snapshots').replaceChildren(...index.snapshots.filter(matches).map(s=>{
    const row=node('div',`${s.name} · ${new Date(s.at).toLocaleString()} · ${s.actor}`);row.className='job';
    row.append(button('Compare',async()=>{
      const {value}=await api('/revisions?key='+s.key);
      const area=el('compare');area.replaceChildren();
      const displays=node('div','');displays.className='controls';area.append(displays);
      for(const [title,v] of [['Current',current],[s.name,value]]){
        const pane=node('div','');pane.style.flex='1 1 300px';pane.style.minWidth='0';
        const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;canvas.style.width='100%';
        drawFrame(canvas.getContext('2d'),kind==='episode'?v:network.episodes.find(e=>e.id===v.playlist[0])||network.episodes[0],kind==='station'?v:network.stations[0],.6);
        pane.append(node('h3',title),canvas,node('pre',JSON.stringify(v,(k,x)=>k==='audio'?`WAV (${x.length} characters)`:x,2)));displays.append(pane);
      }
      for(const branch of [false,true]){
        area.prepend(button(branch?'Open as new branch':'Restore this object',async()=>{
          const item=structuredClone(value);
          if(branch){item.id='branch-'+crypto.randomUUID();if(kind==='station'){item.number=String(Math.max(...network.stations.map(s=>Number(s.number)||0))+1);item.enabled=false;}else item.title=item.title.slice(0,110)+' (branch)';}
          const request={revision:index.revision,operations:[{type:kind+'.save',[kind]:item}]};
          await api('',{...request,preview:true});await api('',request);await load();
          el('versionStatus').textContent=branch?'Branch saved to inventory':'Saved version restored';
        }));
      }
    }),button('Delete',async()=>{if(confirm(`Delete version ${s.name}?`)) await act('remove',{key:s.key})}));return row;
  }));
}
function reportObject(){
  const [kind,id]=el('versionObject').value.split(':');
  if(!id) return;
  if(kind==='episode') rzSet({episodeId:id});
  else if(kind==='station') rzSet({stationId:id});
}
el('versionObject').onchange=()=>{reportObject();render();};
window.addEventListener('rz:urlchange',event=>{
  const ctx=event.detail?.context||{},select=el('versionObject');
  if(!select.options.length) return;
  const wanted=[ctx.episodeId&&`episode:${ctx.episodeId}`,ctx.stationId&&`station:${ctx.stationId}`]
    .find(value=>value&&[...select.options].some(o=>o.value===value));
  if(wanted&&select.value!==wanted){select.value=wanted;render();}
});
el('reloadVersions').onclick=()=>load().catch(report);
window.addEventListener('hashchange',()=>{if(location.hash==='#versions') load().catch(report)});
if(location.hash==='#versions') load().catch(report);
