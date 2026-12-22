const $ = id => document.getElementById(id);

function guidance(row) {
  if (['length','max_tokens','max_output_tokens'].includes(row.finish)) return 'Provider reported an output limit. Compare the requested limit with your provider’s maximum.';
  if (row.http === 401 || row.http === 403) return 'Check your API key and model access in Settings.';
  if (row.http === 429) return 'Rate or quota limit. Check provider usage before retrying.';
  if (row.http >= 500) return 'Provider service error. Retry after the service recovers.';
  if (row.status === 'network error') return 'Check the provider connection and endpoint.';
  if (row.status === 'invalid JSON') return 'The model returned incomplete or malformed JSON. No output cutoff was confirmed.';
  if (row.status === 'validation failed') return 'The result did not match the required structure.';
  return '';
}

export function describeAttempt(row) {
  const title = `${row.task}${row.scene ? ` · Scene ${row.scene}` : ''} · ${row.status}`;
  const lines = [
    `${new Date(row.at).toLocaleString()} · Attempt ${row.attempt}/${row.maxAttempts}${row.elapsedMs != null ? ` · ${(row.elapsedMs/1000).toFixed(2)} s` : ''}`,
    `${row.model} · ${row.wire} · ${row.mode} · Max output ${row.maxTokens} tokens · Temperature ${row.temperature ?? 'provider default'}`,
    [row.http && `HTTP ${row.http}`,row.finish && `Stop reason: ${row.finish}`,row.actualFormat].filter(Boolean).join(' · '),
    row.outputTokens != null && `Tokens: ${row.estimated ? '~' : ''}${row.inputTokens} in / ${row.estimated ? '~' : ''}${row.outputTokens} out · ${row.outputChars} response characters`,
    row.parseError && `${row.parseError}${row.position != null ? ` at character ${row.position}` : ''}`,
    guidance(row),row.retry && `Next: ${row.retry}`,
  ];
  return {title,detail:lines.filter(Boolean).join('\n')};
}

function report(project) {
  const rows = (project?.modelTrace || []).slice().reverse();
  const failure = project?.lastError;
  const issue = row => !['accepted','waiting'].includes(row.status);
  const summary = project ? [project.status, failure?.stage || project.job?.stage, failure?.code, `${rows.length} recent requests`,`${rows.filter(issue).length} problems`].filter(Boolean).join(' · ') : 'Open a project to inspect model requests.';
  const filtered = $('debugIssues').checked ? rows.filter(issue) : rows;
  const entries = filtered.map(row=>({...describeAttempt(row),issue:issue(row)}));
  const empty = rows.length ? 'No problems in the recent requests.' : project?.provider?.kind === 'mock' ? 'Demo writer: no external model calls.' : 'No request details recorded yet. Older projects collect details on their next model call.';
  return {summary,entries,empty};
}

export function renderDebug(project) {
  const {summary,entries,empty}=report(project);
  $('debugSummary').textContent=summary;
  const list=$('debugList');
  if (!entries.length) {list.textContent=empty;return;}
  list.replaceChildren(...entries.map(({title,detail,issue})=>{
    const item=document.createElement('article');
    item.dataset.issue=String(issue);
    const heading=document.createElement('strong'); heading.textContent=title;
    const text=document.createElement('p'); text.textContent=detail;
    item.append(heading,text);return item;
  }));
}

export function bindDebug(getProject) {
  const dialog=$('debugDialog');
  $('debugBtn').onclick=$('errorDebugBtn').onclick=()=>{
    $('debugNotice').textContent=''; $('debugIssues').checked=false;
    renderDebug(getProject()); dialog.showModal(); $('debugList').scrollTop=0;
  };
  $('debugClose').onclick=()=>dialog.close();
  $('debugIssues').onchange=()=>renderDebug(getProject());
  $('debugCopy').onclick=async()=>{
    const {summary,entries,empty}=report(getProject());
    const text=summary+'\n\n'+(entries.map(r=>`${r.title}\n${r.detail}`).join('\n\n') || empty);
    try {await navigator.clipboard.writeText(text); $('debugNotice').textContent='Copied';}
    catch {const range=document.createRange(); range.selectNodeContents($('debugList')); const s=window.getSelection();s.removeAllRanges();s.addRange(range);$('debugNotice').textContent='Selected details. Copy with Ctrl/Cmd+C.';}
  };
}
