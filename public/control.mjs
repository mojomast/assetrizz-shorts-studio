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
const nav=document.querySelector('nav');
const tabs=[...document.querySelectorAll('nav a[href^="#"]')];
nav.setAttribute('role','tablist');
nav.setAttribute('aria-label','Control room sections');
for(const link of tabs){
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
  for(const link of tabs){
    const selected=link===active;
    link.toggleAttribute('aria-current',selected);
    link.setAttribute('aria-selected',String(selected));
    link.tabIndex=selected?0:-1;
    const panel=el(link.hash.slice(1));
    if(panel) panel.hidden=!selected;
  }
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
window.addEventListener('hashchange',show);show();
let network;
async function api(path='',body){
  const res=await fetch('/api/tv'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await res.json();
  if(!res.ok) throw new Error(data.error);
  return data;
}
function report(error){el('status').textContent=error.message}
async function refresh(){
  network=await api();
  const wantedProgram=rzPref('episodeId'),wantedStation=rzPref('stationId');
  for(const [key,list] of [['channel',network.stations],['program',network.episodes]]){
    const select=el(key),prev=select.value;
    const requested=key==='program'?wantedProgram:wantedStation;
    select.replaceChildren(...list.map(item=>new Option(item.title||item.name,item.id,false,
      item.id===(prev || requested))));
  }
  el('status').textContent=`Revision ${network.revision} · ${network.episodes.length} programs`;
  downloads(); directorLink();
  el('history').replaceChildren(...(await api('/history')).map(change=>{
    const row=document.createElement('p');
    row.textContent=`#${change.revision} · ${new Date(change.at).toLocaleString()} · ${change.actor} · ${change.operations.map(o=>o.type+' '+o.id).join(', ')}`;
    return row;
  }));
}
async function jobs(){
  const list=await api('/jobs');
  el('jobs').replaceChildren(...list.map(job=>{
    const row=document.createElement('div');row.className='job';
    const state=job.status||job.state;
    const progress=state==='running'&&Number.isFinite(job.progress)?` ${Math.round(job.progress*100)}%`:'';
    row.textContent=`${job.title||job.episodeId||job.id} · ${state}${progress} ${job.error||''}`;
    if(/ready|complete|done/i.test(state)){
      const link=document.createElement('a');link.href='/api/tv/media/'+encodeURIComponent(job.id);link.textContent='Download MP4';row.append(link);
      if(job.manifest){
        const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
        summary.textContent='Manifest';pre.textContent=JSON.stringify(job.manifest,null,2);details.append(summary,pre);row.append(details);
      }
    }else if(/queue|render|running|pending/i.test(state)){
      const button=document.createElement('button');button.textContent='Cancel';button.onclick=()=>api('/jobs',{cancel:job.id}).then(jobs).catch(report);row.append(button);
    }
    return row;
  }));
}
const selection=()=>({episodeId:el('program').value,stationId:el('channel').value});
function downloads(){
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
el('rangeFrom').oninput=el('rangeTo').oninput=el('exportSize').onchange=downloads;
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
el('refresh').onclick=()=>refresh().catch(report);
el('take').onclick=()=>api('',{revision:network.revision,operations:[{type:'station.take',...selection()}]}).then(refresh).catch(report);
el('export').onclick=()=>{
  const options={preset:el('exportSize').value,fps:+el('exportFps').value,start:+el('rangeFrom').value};
  if(el('rangeTo').value) options.end=+el('rangeTo').value;
  api('/jobs',{...selection(),options}).then(jobs).catch(report);
};
refresh().catch(report);jobs().catch(report);
setInterval(()=>{if(!document.hidden&&!el('output').hidden) jobs().catch(report)},3000);
