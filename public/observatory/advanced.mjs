// Journal, tasks, usage and repairs. Nothing here is fetched or drawn until the
// Advanced section is open.
import { roleLabel, eventTime } from './model.mjs';
import { spell } from './playback.mjs';
import { $, attr, h, keyed, text } from './dom.mjs';

export function createAdvanced({ api, base, control, model }) {
  const box = $('obsAdvanced'); let full = null, asked = 0, drawn = '', view = null;
  const rows = (id, items, key, cells) => keyed($(id).tBodies[0], items, key, () => h('tr'), (tr, item) => { cells(item).forEach((value, i) => { const td = tr.cells[i] || tr.insertCell(); text(td, value ?? ''); }); });
  const list = (id, items, none) => keyed($(id), items.length ? items : [none], (x, i) => `${i}${x}`, () => h('li'), (li, x) => text(li, x));
  const facts = (id, pairs) => keyed($(id), pairs, p => p[0], ([name]) => h('div', {}, h('dt', {}, name), h('dd')), (node, [, value]) => text(node.lastChild, value ?? 'None'));
  function options(select, items) { const sign = JSON.stringify(items); if (select.__sign === sign || document.activeElement === select) return; const was = select.value; select.__sign = sign; select.replaceChildren(...items.map(([value, name]) => h('option', { value }, name))); if (items.some(i => i[0] === was)) select.value = was; }
  async function fetchFull() {
    if (Date.now() - asked < 2500) return; asked = Date.now();
    try { full = (await api(base())).production; draw(); } catch { /* the snapshot already covers the essentials */ }
  }
  async function decide(id, choice) { try { await api(`${base()}/corrections/${encodeURIComponent(id)}/${choice}`, { method: 'POST', body: '{}' }); } finally { asked = 0; fetchFull(); } }
  function draw() {
    if (!box.open || !view) return;
    const journal = model().events, filter = $('obsEventFilter').value.trim().toLowerCase(), sign = [journal.length, view.cursor, view.rev, filter, full?.updatedAt, view.productionId].join('|');
    if (sign === drawn) return; drawn = sign;
    attr($('obsReportBtn'), 'href', `${base()}/report?download=1`);
    options($('obsTaskPick'), view.tasks.map(t => [t.taskId, `${t.title || t.taskId}, ${t.status}`])); options($('obsCharacterInput'), (view.cast || []).map(c => [c.id, c.name]));
    rows('obsTaskTable', view.tasks, t => t.taskId, t => [t.title || t.taskId, roleLabel(t.role), t.error ? `${t.status}: ${t.error}` : t.status, t.attempts, t.durationMs ? spell(t.durationMs) : '', (t.dependsOn || []).join(', ')]);
    const events = (filter ? journal.filter(e => `${e.type} ${e.taskId} ${e.role} ${e.summary}`.toLowerCase().includes(filter)) : journal).slice(-200).reverse();
    rows('obsEventTable', events, e => e.seq, e => [e.seq, new Date(eventTime(e)).toLocaleTimeString(), e.type, e.taskId, e.summary]);
    const u = view.usage || {}; facts('obsTechUsage', [['Requests', u.requests || 0], ['Input tokens', u.inputTokens || 0], ['Output tokens', u.outputTokens || 0], ['Cost', `$${Number(u.costUsd || 0).toFixed(2)}`], ['Working now', `${view.concurrency?.running || 0} of ${view.concurrency?.limit || 0}`]]);
    facts('obsTechIds', [['Production', view.productionId], ['Provider', view.provider?.kind === 'live' ? view.provider.model || 'live' : 'demo'], ['Profile', full?.profile?.name || full?.profile], ['Revision', view.rev], ['Episode revision', view.episodeRev], ['Locked characters', (full?.locks?.characters || []).join(', ') || 'None']]);
    list('obsReviewFindings', (view.findings || []).map(f => `${f.severity ? `${f.severity}: ` : ''}${f.summary}`), 'No findings.');
    list('obsAssetStrip', (view.assets || []).map(a => `${a.label || a.id}${a.source ? `, ${a.source}` : ''}${a.status ? `, ${a.status}` : ''}`), 'No assets yet.');
    const repairs = full?.observatory?.visualRepairs || [];
    $('obsRepairPairs').replaceChildren(...(repairs.length ? repairs.map(r => h('div', { class: 'obs-row' }, h('span', {}, `${r.summary || r.correctionId}, ${r.status || 'proposed'}`),
      ...(r.status === 'proposed' ? [h('button', { type: 'button', class: 'rz-btn rz-btn-secondary rz-btn-sm', onclick: () => decide(r.correctionId, 'accept') }, 'Accept'), h('button', { type: 'button', class: 'rz-btn rz-btn-ghost rz-btn-sm', onclick: () => decide(r.correctionId, 'reject') }, 'Reject')] : []))) : [h('p', { class: 'obs-quiet' }, 'No repairs proposed.')]));
  }
  box.addEventListener('toggle', () => { drawn = ''; if (box.open) { asked = 0; fetchFull(); draw(); } });
  $('obsEventFilter').addEventListener('input', draw);
  $('obsRetryTaskBtn').onclick = () => control({ action: 'retry_task', taskId: $('obsTaskPick').value });
  $('obsCancelTaskBtn').onclick = () => control({ action: 'cancel_task', taskId: $('obsTaskPick').value });
  $('obsLockCharBtn').onclick = async () => { if (await control({ action: 'lock_character', characterId: $('obsCharacterInput').value })) { asked = 0; fetchFull(); } };
  return { render(next) { if (view?.productionId !== next.productionId) full = null; view = next; if (!box.open) return; draw(); fetchFull(); } };
}
