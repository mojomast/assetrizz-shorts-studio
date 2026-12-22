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
const nav=el('cr-tabs'), jump=el('cr-jump');
const tabs=[...nav.querySelectorAll('a[href^="#"]')];
let pollTimer,jobRequest=0;
jump.onchange=()=>{location.hash=jump.value;};
nav.setAttribute('role','tablist');
nav.setAttribute('aria-label','Control room sections');
for(const link of tabs){
  jump.add(new Option(link.textContent,link.hash));
  const id=link.hash.slice(1),panel=el(id);
  link.id=link.id||('tab-'+id);
  link.setAttribute('role','tab');
  link.setAttribute('aria-controls',id);
  link.setAttribute('aria-selected','false');
  link.tabIndex=-1;
  if(panel){
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',link.id);
    panel.tabIndex=0;
  }
}
function show(){
  const active=tabs.find(a=>a.hash===location.hash)||tabs[0];
  jump.value=active.hash;
  for(const link of tabs){
    const selected=link===active;
    link.toggleAttribute('aria-current',selected);
    link.setAttribute('aria-selected',String(selected));
    link.tabIndex=selected?0:-1;
    const panel=el(link.hash.slice(1));
    if(panel) panel.hidden=!selected;
  }
  updatePolling();
}
nav.addEventListener('keydown',event=>{
  const current=tabs.indexOf(document.activeElement);
  if(current<0) return;
  let next=null;
  if(event.key==='ArrowRight'||event.key==='ArrowDown') next=tabs[(current+1)%tabs.length];
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp') next=tabs[(current-1+tabs.length)%tabs.length];
  else if(event.key==='Home') next=tabs[0];
  else if(event.key==='End') next=tabs[tabs.length-1];
  else if(event.key===' '){event.preventDefault();tabs[current].click();return;}
  else return;
  event.preventDefault();
  next.focus();
  // Update the hash without fragment navigation so keyboard focus stays on the tab.
  if(location.hash!==next.hash) history.pushState(null,'',next.hash);
  show();
});
window.addEventListener('hashchange',show);
let network;
async function api(path='',body){
  const res=await fetch('/api/tv'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await res.json();
  if(!res.ok) throw new Error(data.error);
  return data;
}
function status(message,error=false){
  el('status').textContent=message;
  el('status').classList.toggle('is-error',error);
}
function report(error){status(error.message,true);}
async function refresh(){
  network=await api();
  const wantedProgram=rzPref('episodeId'),wantedStation=rzPref('stationId');
  for(const [key,list] of [['channel',network.stations],['program',network.episodes]]){
    const select=el(key),prev=select.value;
    const requested=key==='program'?wantedProgram:wantedStation;
    select.replaceChildren(...list.map(item=>new Option(item.title||item.name,item.id,false,
      item.id===(prev || requested))));
  }
  status(`Revision ${network.revision} · ${network.stations.length} stations · ${network.episodes.length} programs`);
  downloads(); directorLink();
  if(el('cr-history').open) loadHistory().catch(report);
}
async function loadHistory(){
  el('history').replaceChildren(...(await api('/history')).map(change=>{
    const row=document.createElement('p');
    row.textContent=`#${change.revision} · ${new Date(change.at).toLocaleString()} · ${change.actor} · ${change.operations.map(o=>o.type+' '+o.id).join(', ')}`;
    return row;
  }));
}
el('cr-history').ontoggle=()=>{if(el('cr-history').open)loadHistory().catch(report);};
function updatePolling(){
  clearTimeout(pollTimer);
  if(!document.hidden&&!el('output').hidden)jobs().catch(report);
}
function filterJobs(){
  const filter=el('cr-filter').value;
  const rows=el('jobs').querySelectorAll('.job');
  let visible=0;
  for(const row of rows){
    row.hidden=filter!=='all'&&row.dataset.group!==filter;
    if(!row.hidden)visible++;
  }
  el('cr-empty').hidden=visible>0;
  el('cr-empty').textContent=rows.length?'No matching jobs.':'No renders yet.';
}
el('cr-filter').onchange=filterJobs;
async function jobs(){
  const request=++jobRequest;
  clearTimeout(pollTimer);
  let list;
  try{list=await api('/jobs');}
  finally{
    if(request===jobRequest&&!document.hidden&&!el('output').hidden){
      const active=list?.some(job=>/queue|render|running|pending/i.test(job.status||job.state));
      pollTimer=setTimeout(updatePolling,active?3000:30000);
    }
  }
  if(request!==jobRequest)return;
  const container=el('jobs');
  const previous=new Map([...container.children].map(row=>[row.dataset.id,row]));
  for(const [index,job] of list.entries()){
    const state=job.status||job.state;
    const progress=state==='running'&&Number.isFinite(job.progress)?` ${Math.round(job.progress*100)}%`:'';
    const row=previous.get(job.id)||document.createElement('div');
    previous.delete(job.id);
    if(container.children[index]!==row)container.insertBefore(row,container.children[index]||null);
    if(row.dataset.state===state){
      row.querySelector('span').textContent=state+progress+(job.error?` · ${job.error}`:'');
      continue;
    }
    row.className='job';row.dataset.id=job.id;row.dataset.state=state;
    const title=document.createElement('strong'),badge=document.createElement('span');
    title.textContent=job.title||job.episodeId||job.id;
    badge.textContent=state+progress+(job.error?` · ${job.error}`:'');
    row.replaceChildren(title,badge);
    row.dataset.group='other';
    if(/ready|complete|done/i.test(state)){
      row.dataset.group='done';
      const link=document.createElement('a');link.href='/api/tv/media/'+encodeURIComponent(job.id);link.textContent='Download MP4';row.append(link);
      if(job.manifest){
        const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
        summary.textContent='Manifest';details.ontoggle=()=>{if(details.open&&!pre.textContent)pre.textContent=JSON.stringify(job.manifest,null,2);};details.append(summary,pre);row.append(details);
      }
    }else if(/queue|render|running|pending/i.test(state)){
      row.dataset.group='active';
      const button=document.createElement('button');button.textContent='Cancel';button.onclick=()=>run(button,async()=>{await api('/jobs',{cancel:job.id});await jobs();});row.append(button);
    }
  }
  for(const row of previous.values())row.remove();
  filterJobs();
}
const selection=()=>({episodeId:el('program').value,stationId:el('channel').value});
function downloads(){
  const ready=Boolean(network&&el('channel').value&&el('program').value);
  for(const id of ['take','export'])el(id).disabled=!ready||el(id).hasAttribute('aria-busy');
  const start=el('rangeFrom'),end=el('rangeTo');
  end.setCustomValidity(end.value&&+end.value<=+start.value?'End must be after the start.':'');
  const valid=start.validity.valid&&end.validity.valid;
  el('cr-format').textContent=`${el('exportSize').selectedOptions[0].text} · ${el('exportFps').value} fps · ${valid?`${start.value||0}s → ${end.value?end.value+'s':'end'}`:'Invalid range'}`;
  if(!ready||!valid){
    for(const id of ['storyboard','frame','captions'])el(id).removeAttribute('href');
    if(ready)el('storyboard').href='/api/tv/storyboard.png?'+new URLSearchParams(selection());
    return;
  }
  const query=new URLSearchParams(selection());
  el('storyboard').href='/api/tv/storyboard.png?'+query;
  query.set('start',el('rangeFrom').value||'0');
  if(el('rangeTo').value)query.set('end',el('rangeTo').value);
  el('captions').href='/api/tv/captions.srt?'+query;
  query.set('preset',el('exportSize').value);
  query.set('t',el('rangeFrom').value||'0');
  el('frame').href='/api/tv/frame.png?'+query;
}
function directorLink(){
  const link=el('directorLink'), program=el('program').value;
  if(link && program) link.href='/director.html?episodeId='+encodeURIComponent(program);
}
el('rangeFrom').oninput=el('rangeTo').oninput=el('exportSize').onchange=el('exportFps').onchange=downloads;
el('program').onchange=()=>{downloads();directorLink();rzSet({episodeId:el('program').value});};
el('channel').onchange=()=>{downloads();rzSet({stationId:el('channel').value});};
window.addEventListener('rz:urlchange',event=>{
  const ctx=event.detail?.context||{};
  for(const [key,wanted] of [['program',ctx.episodeId],['channel',ctx.stationId]]){
    const select=el(key);
    if(wanted&&[...select.options].some(option=>option.value===wanted)&&select.value!==wanted) select.value=wanted;
  }
  downloads();directorLink();
});
async function run(button,action){
  button.disabled=true;
  button.setAttribute('aria-busy','true');
  try{await action();}catch(error){report(error);}
  finally{button.removeAttribute('aria-busy');button.disabled=false;downloads();}
}
el('refresh').onclick=()=>run(el('refresh'),()=>Promise.all([refresh(),jobs()]));
el('take').onclick=()=>run(el('take'),async()=>{
  await api('',{revision:network.revision,operations:[{type:'station.take',...selection()}]});
  await refresh();
});
el('export').onclick=()=>run(el('export'),async()=>{
  const invalid=el('cr-settings').querySelector(':invalid');
  if(invalid){el('cr-settings').open=true;invalid.reportValidity();return;}
  const options={preset:el('exportSize').value,fps:+el('exportFps').value,start:+el('rangeFrom').value};
  if(el('rangeTo').value) options.end=+el('rangeTo').value;
  await api('/jobs',{...selection(),options});
  el('cr-filter').value='all';
  status('Render submitted. Check the render queue for progress.');
  await jobs();
});
document.addEventListener('visibilitychange',updatePolling);
show();
run(el('refresh'),refresh);
