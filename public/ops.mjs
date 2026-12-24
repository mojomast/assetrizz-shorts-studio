const $ = id => document.getElementById(id);
const statusLine = $('status');
const content = $('content');
const output = $('output');
let busy = false;

function setStatus(message, kind = 'muted') {
  statusLine.textContent = message;
  statusLine.className = kind;
}
function showOutput(value) {
  output.textContent = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}
function el(tag, text, className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function gradeClass(grade) {
  return grade === 'healthy' ? 'ok' : grade === 'watch' ? 'warn' : grade === 'disabled' ? 'muted' : 'bad';
}
const readable = key => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/-/g, ' ').toLowerCase();
function render(data) {
  content.replaceChildren();
  const cards = document.createElement('div');
  cards.className = 'cards';
  const inventory = data.inventory;
  const card = (label, value, detail = '') => {
    const box = el('div', '', 'card');
    box.append(el('span', label), el('b', String(value)));
    if (detail) box.append(el('span', detail));
    cards.append(box);
  };
  card('Enabled stations', `${inventory.totals.enabledStations}/${inventory.totals.stations}`);
  card('Average schedule health', inventory.totals.averageScore ?? '—', Object.entries(inventory.totals.grades).filter(([, count]) => count).map(([grade, count]) => `${count} ${readable(grade)}`).join(' · '));
  card('Verified renders', inventory.totals.verifiedRenders);
  card('Retention actions (dry-run)', data.retention.actions.length, `${data.retention.totals.deletedBytes} bytes eligible`);
  card('Library rows', data.library.total ?? 0, data.library.exists ? `${data.library.bytes} bytes · ${data.library.drafts} drafts` : 'no database yet');
  content.append(cards);

  content.append(el('h2', 'Station coverage'));
  const table = el('table');
  const head = document.createElement('tr');
  for (const title of ['Station', 'Health', 'Ready', 'Locked', 'In production', 'Planned', 'Fallback', 'Airtime ready', 'Gaps']) head.append(el('th', title));
  table.append(head);
  for (const station of inventory.stations) {
    const row = document.createElement('tr');
    const name = el('td', `${station.number} · ${station.name}${station.enabled ? '' : ' (disabled)'}`);
    row.append(name);
    const health = el('td', `${station.scheduleHealth.score} ${station.scheduleHealth.grade}`, gradeClass(station.scheduleHealth.grade));
    row.append(health);
    for (const key of ['readyToAir', 'lockedUpcoming', 'inProduction', 'planned', 'evergreenFallback']) {
      const cell = station.categories[key];
      row.append(el('td', `${cell.actual}/${cell.target}`, cell.ok ? 'ok' : 'warn'));
    }
    const air = station.scheduleHealth.airtime;
    row.append(el('td', air.scheduledMs ? `${Math.round(100 * air.readyMs / air.scheduledMs)}%` : 'off air',
      air.scheduledMs && air.readyMs === air.scheduledMs ? 'ok' : 'warn'));
    row.append(el('td', station.gaps.map(gap => readable(gap.category)).join(', ') || 'none', station.gaps.length ? 'warn' : 'ok'));
    table.append(row);
  }
  content.append(table);

  content.append(el('h2', 'Retention plan (dry-run)'));
  const plan = data.retention;
  const summary = `${plan.actions.length} action(s), ${plan.totals.deletedRenders} render(s) / ${plan.totals.tempFiles} temp file(s), ${plan.totals.deletedBytes} bytes eligible; kept ${plan.totals.keptRenders} render(s).` +
    (plan.warnings.length ? ` Warnings: ${plan.warnings.join('; ')}` : '');
  content.append(el('p', summary));
  if (plan.actions.length) {
    const actions = el('pre', plan.actions.map(action =>
      `${action.kind} ${action.id ?? action.files.join(',')} · ${action.reasons.join(',')} · ${action.bytes} B`).join('\n'));
    content.append(actions);
  }
  const policy = el('details', '', 'muted');
  policy.append(el('summary', 'Retention policy'), el('pre', JSON.stringify(plan.policy, null, 2)));
  content.append(policy);
}

async function call(path, body) {
  const res = await fetch(path, body === undefined ? { cache: 'no-store' } : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: res.statusText }));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

async function run(label, action, handler) {
  if (busy) return;
  busy = true;
  for (const button of document.querySelectorAll('button')) button.disabled = true;
  setStatus(`${label}…`);
  try {
    const result = await handler();
    showOutput(result);
    setStatus(`${label} complete`, 'ok');
    if (action) await refresh();
  } catch (error) {
    setStatus(error.message, 'bad');
  } finally {
    busy = false;
    for (const button of document.querySelectorAll('button')) button.disabled = false;
  }
}

async function refresh() {
  const data = await call('/api/ops/inventory');
  render(data);
  return data;
}

$('refresh').onclick = () => run('Loading inventory', false, async () => {
  const data = await refresh();
  return { generatedAt: data.generatedAt, commands: data.commands };
});
$('prunePreview').onclick = () => run('Planning render prune (dry-run)', false, () =>
  call('/api/ops/inventory/prune', { dryRun: true }));
$('pruneApply').onclick = () => {
  if (!confirm('Delete the renders listed by the current dry-run retention plan? Active/referenced renders stay protected by policy.')) return;
  return run('Applying render prune', true, async () => {
    const preview = await call('/api/ops/inventory/prune', { dryRun: true });
    if (!preview.retention.actions.length) return { message: 'Nothing to prune', retention: preview.retention };
    return call('/api/ops/inventory/prune', { dryRun: false });
  });
};
$('library').onclick = () => run('Loading library usage', false, () => call('/api/ops/library'));
$('draftPreview').onclick = () => run('Planning draft cleanup (dry-run)', false, () =>
  call('/api/ops/library/cleanup', { dryRun: true, allDrafts: true }));
$('draftApply').onclick = () => {
  if (!confirm('Delete all draft library rows? Published/deprecated rows are immutable and never touched.')) return;
  return run('Applying draft cleanup', false, () => call('/api/ops/library/cleanup', { dryRun: false, allDrafts: true }));
};
$('validate').onclick = () => run('Validating next 24h XMLTV guide', false, () => call('/api/ops/guide/validate'));

run('Loading inventory', false, async () => {
  const data = await refresh();
  return { generatedAt: data.generatedAt, commands: data.commands };
});
