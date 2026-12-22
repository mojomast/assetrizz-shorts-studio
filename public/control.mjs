const el=id=>document.getElementById(id);
function show(){
  const links=[...document.querySelectorAll('nav a')];
  const active=links.find(a=>a.hash===location.hash)||links[0];
  for(const link of links){
    link.toggleAttribute('aria-current',link===active);
    el(link.hash.slice(1)).hidden=link!==active;
  }
}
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
  for(const [key,list] of [['channel',network.stations],['program',network.episodes]]){
    const select=el(key),prev=select.value;
    select.replaceChildren(...list.map(item=>new Option(item.title||item.name,item.id,false,item.id===prev)));
  }
  el('status').textContent=`Revision ${network.revision} · ${network.episodes.length} programs`;
  downloads();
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
    row.textContent=`${job.title||job.episodeId||job.id} · ${state} ${job.error||''}`;
    if(/ready|complete|done/i.test(state)){
      const link=document.createElement('a');link.href='/api/tv/media/'+encodeURIComponent(job.id);link.textContent='Download MP4';row.append(link);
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
  el('captions').href='/api/tv/captions.srt?'+query;
}
el('program').onchange=el('channel').onchange=downloads;
el('refresh').onclick=()=>refresh().catch(report);
el('take').onclick=()=>api('',{revision:network.revision,operations:[{type:'station.take',...selection()}]}).then(refresh).catch(report);
el('export').onclick=()=>api('/jobs',selection()).then(jobs).catch(report);
refresh().catch(report);jobs().catch(report);
setInterval(()=>{if(!document.hidden&&!el('output').hidden) jobs().catch(report)},3000);
