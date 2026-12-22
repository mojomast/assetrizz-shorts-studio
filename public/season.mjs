import {expandSeason} from '/lib/season.mjs';

const root=document.querySelector('#season');
if(root) mount(root);

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}

async function api(body) {
  const response=await fetch('/api/tv',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error||response.statusText);
  return data;
}

function readRows(text,patches) {
  const [header,...data]=text.split(/\r?\n/).filter(s=>s.trim());
  if(!data.length) throw new Error('Include a heading and at least one episode.');
  const separator=header.includes('\t')?'\t':'|';
  const keys=header.split(separator).map(k=>k.trim());
  if(new Set(keys).size!==keys.length) throw new Error('Use distinct column names.');
  if(!patches || Array.isArray(patches) || typeof patches!=='object') throw new Error('Use a JSON object for overrides.');
  for(const key of Object.keys(patches)) {
    if(!/^[1-9]\d*$/.test(key) || Number(key)>data.length) throw new Error(`Unknown episode: ${key}`);
  }
  return data.map((line,i)=>{
    const values=line.split(separator).map(v=>v.trim());
    if(values.length!==keys.length) throw new Error(`Episode ${i+1}: expected ${keys.length} columns.`);
    return {vars:Object.fromEntries(keys.map((key,j)=>[key,values[j]])),overrides:patches[i+1]};
  });
}

function mount(root) {
  root.innerHTML=`<style>
  #season fieldset{border:0;margin:0;padding:0;min-width:0}#season textarea{width:100%;font:14px/1.6 monospace}
  #season .check{display:flex}#season button:disabled{opacity:.5;cursor:default}#season summary{overflow-wrap:anywhere}
  #season [data-save]:enabled{background:#aaf4dd;color:#0e2420}#season [data-lines]{max-height:350px;overflow:auto}
  #season [data-lines] label{margin-bottom:10px}#season input{min-width:0}</style>
  <h1>Season builder</h1><p>Turn a saved script into up to 100 new episodes. Preview the dialogue and timing before saving to the library.</p>
  <fieldset disabled><div class="controls">
    <label>Saved script<select data-base></select></label>
    <label>ID prefix<input data-prefix value="season-1" maxlength="92"></label>
    <label>Variation seed<input data-seed size="10" value="1"></label></div>
  <h3>1 · Episode inputs</h3><p>Edit one row per episode, or paste tab-separated spreadsheet cells including the header. Use simple names like topic and guest.</p>
  <label>Columns and rows<textarea data-rows rows="5" spellcheck="false">topic | detail
Northern lights | Charged particles make the sky glow.
Meteor showers | Dust burns up high above Earth.
Lunar eclipses | Earth casts its shadow on the Moon.</textarea></label>
  <h3>2 · Shared script</h3>
  <p>Insert a column as {{topic}}, an episode counter as {{number}}, or a seeded choice as {{Hello|Welcome}}. Edits here apply to all rows. Changing scripts resets these fields.</p>
  <label>Episode title<input data-title></label>
  <p><button data-example>Use sample opening</button> <button data-reset>Restore saved script</button></p>
  <div data-lines></div>
  <details><summary>Individual overrides · optional JSON</summary>
  <p>Number episodes and lines from 1. Staged lines accept actorId, sceneId, focus, zoom and performances by ID. Example: <code>{"2":{"lines":{"1":{"shot":"wide","duration":4}}}}</code></p>
  <p data-ids></p>
  <label>Overrides<textarea data-patches rows="3" spellcheck="false">{}</textarea></label></details>
  <div class="controls"><label class="check"><input type="checkbox" data-time checked> Estimate speaking time</label>
  <label class="check"><input type="checkbox" data-shots checked> Vary automatic shots</label></div>
  <h3>3 · Review & save</h3><div class="controls"><button data-preview>Preview season</button><button data-save disabled>Save season</button></div></fieldset>
  <output role="status">Loading saved scripts…</output><button data-refresh>Refresh library</button><div data-review></div>`;
  const get=name=>root.querySelector(`[data-${name}]`);
  const status=root.querySelector('output'),fields=root.querySelector('fieldset');
  const base=get('base'),review=get('review'),save=get('save'),refresh=get('refresh');
  let network,batch,lineInputs=[];
  const template=()=>network.episodes.find(e=>e.id===base.value);
  const performer=(e,l)=>[l.sceneId,l.silent?'Silent':e.cast[l.speaker]??'No actor',l.actorId].filter(Boolean).join(' · ');
  function invalidate() {
    batch=null;
    save.disabled=true;
    review.replaceChildren();
    status.textContent='Preview to check this draft.';
  }
  fields.oninput=invalidate;
  function reset() {
    invalidate();
    const source=template();
    get('ids').textContent=source.stage ? `Actors: ${source.stage.actors.map(a=>`${a.name} (${a.id})`).join(', ')||'none'} · Scenes: ${source.stage.scenes.map(s=>s.id).join(', ')}` : '';
    get('title').value=source.title+' · {{number}} · {{topic}}';
    get('lines').replaceChildren();
    lineInputs=source.lines.map((line,i)=>{
      const label=document.createElement('label'),input=document.createElement('input');
      label.textContent=`${i+1} · ${performer(source,line)} · ${line.shot} · ${line.duration}s`;
      input.value=line.text;
      label.append(input);
      get('lines').append(label);
      return input;
    });
  }
  base.onchange=reset;
  get('reset').onclick=reset;
  get('example').onclick=()=>{
    invalidate();
    lineInputs[0].value='{{On the show|Today}}: {{topic}}.'+(lineInputs.length===1?' {{detail}}':'');
    if(lineInputs[1]) lineInputs[1].value='{{detail}}';
  };
  async function load() {
    invalidate();
    fields.disabled=refresh.disabled=true;
    try {
      const old=network && template();
      network=await api();
      const wanted=old?.id || rzPref('episodeId');
      base.replaceChildren(...network.episodes.map(e=>new Option(`${e.title} · ${e.id}`,e.id,false,e.id===wanted)));
      if(!template()) throw new Error('Save a script in Production first.');
      if(JSON.stringify(old)!==JSON.stringify(template())) reset();
      fields.disabled=false;
      status.textContent=`Library revision ${network.revision} · Preview to check this draft.`;
    } catch(error) { status.textContent=error.message; }
    finally { refresh.disabled=false; }
  }
  refresh.onclick=load;
  get('preview').onclick=()=>{
    invalidate();
    try {
      const rows=readRows(get('rows').value,JSON.parse(get('patches').value||'{}'));
      const lines=Object.fromEntries(lineInputs.map((input,i)=>[i+1,{text:input.value}]));
      batch=expandSeason(template(),{prefix:get('prefix').value.trim(),seed:get('seed').value,
        autoTiming:get('time').checked,varyShots:get('shots').checked,rows,
        shared:{title:get('title').value,lines}},network.episodes);
      let seconds=0,issues=0;
      batch.episodes.forEach((e,i)=>{
        const report=batch.qa[i];
        seconds+=report.seconds;
        issues+=report.warnings.length;
        const card=document.createElement('details'),summary=document.createElement('summary'),copy=document.createElement('pre');
        summary.textContent=`${e.id} · ${e.title} · ${report.seconds}s · ${report.reused} reused lines`;
        if(report.warnings.length) {
          summary.style.color='#fed290';
          summary.textContent+=' — '+report.warnings.join(' · ');
        }
        copy.textContent=[e.kind,...e.lines.map(l=>`${l.duration}s · ${l.shot} · ${performer(e,l)}: ${l.text}`)].join('\n');
        card.append(summary,copy);
        review.append(card);
      });
      status.textContent=`${rows.length} episodes · ${seconds.toFixed(1)}s total · ${issues} warnings. Expand a title to review.`;
      save.disabled=false;
    } catch(error) { status.textContent=error.message; }
  };
  save.onclick=async()=>{
    fields.disabled=refresh.disabled=true;
    status.textContent='Saving season…';
    try {
      const count=batch.episodes.length;
      await api({revision:network.revision,operations:batch.operations});
      invalidate();
      status.textContent=`Saved ${count} episodes. Refresh the library before building another season.`;
    } catch(error) {
      invalidate();
      status.textContent=error.message+' Refresh the library and preview again.';
    } finally { refresh.disabled=false; }
  };
  load();
}
