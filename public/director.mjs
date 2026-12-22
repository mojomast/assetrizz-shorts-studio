// Director workspace: explicit modes, scoped context, intent box, proposal/diff
// preview, checked apply/undo, teach-me guide panel and session proposals.
import { guides as staticGuides, getGuide, stepHref } from '/lib/director-guides.mjs';
import { guideProgress, setGuideProgress, markStep, restartGuide, dismissGuide, goToStep } from './guide-progress.mjs';

const $ = id => document.getElementById(id);
const PAGE_LABELS = { produce: 'Producer', control: 'Control room', stage: 'Stage', timeline: 'Timeline', coverage: 'Coverage', library: 'Library', director: 'Director' };
const TRACK_LABELS = { dialogue: 'Dialogue', camera: 'Camera', acting: 'Acting', sound: 'Sound', graphics: 'Graphics', cast: 'Cast', timing: 'Timing', set: 'Set' };
const EXAMPLE_SHORT = { teach: 'Guided steps', suggest: 'Read-only review', preview: 'Proposal + preview', assist: 'Requested action', 'co-direct': 'Permitted areas', autopilot: 'Handoff' };
const PLACEHOLDERS = {
  teach: 'Optional: pick a topic like camera, render, graphics or reuse',
  suggest: "Leave blank to analyze the episode, or name a focus like 'camera' or 'acting'",
  preview: 'Example: Improve the camera work without changing the script',
  assist: 'Example: Make this character look more impatient',
  'co-direct': 'Example: Make this scene more dramatic',
  autopilot: 'Example: Hand off to the showrunner to make a new episode about a lost pie, or start a 3-episode season',
};
const PLAN_LABELS = { teach: 'Show guide', suggest: 'Suggest', preview: 'Preview plan', assist: 'Plan assist', 'co-direct': 'Plan co-direct', autopilot: 'Plan handoff' };

const state = {
  modes: null, network: null, revisions: null, episodeId: null, mode: 'teach', guideId: 'format',
  current: null, session: [], lastUndo: null, serverProposals: null, busy: false, stale: false,
};

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'on') { for (const [ev, fn] of Object.entries(v)) node.addEventListener(ev, fn); }
    else if (k === 'dataset') { for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = String(dv); }
    else if (['value', 'checked', 'disabled', 'selected', 'hidden', 'open', 'tabIndex'].includes(k)) node[k] = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}
function setStatus(text, tone = '') {
  const node = $('director-status');
  node.textContent = text;
  if (tone) node.dataset.tone = tone; else delete node.dataset.tone;
}
async function must(path, body, method) {
  const init = body !== undefined
    ? { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' }
    : { cache: 'no-store' };
  const res = await fetch('/api' + path, init);
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    const error = new Error(data?.error || `Request failed (${res.status})`);
    error.status = res.status; error.code = data?.code || null; error.data = data;
    throw error;
  }
  return data;
}
const currentEpisode = () => state.network?.episodes?.find(e => e.id === state.episodeId) || null;
const pretty = v => {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  try { return JSON.stringify(v); } catch { return String(v); }
};
const formatSeconds = n => `${Number(n).toFixed(1)}s`;

// ---------------------------------------------------------------------------
// URL + loading
// ---------------------------------------------------------------------------
function updateUrl() {
  const url = new URL(location.href);
  url.searchParams.set('episodeId', state.episodeId || '');
  url.searchParams.set('mode', state.mode);
  url.searchParams.set('guide', state.guideId);
  history.replaceState(null, '', url.pathname + url.search + url.hash);
}
function updatePageLinks() {
  const ep = state.episodeId ? `?episodeId=${encodeURIComponent(state.episodeId)}` : '';
  for (const [id, page] of [['nav-produce', '/produce.html'], ['nav-stage', '/stage.html'], ['nav-timeline', '/timeline.html'], ['nav-coverage', '/coverage.html'], ['nav-library', '/library.html'], ['nav-control', '/control.html']]) {
    $(id).href = page + ep;
  }
}

async function init() {
  try {
    const url = new URL(location.href);
    const [payload, network, revisions] = await Promise.all([must('/director/modes'), must('/tv'), must('/tv/revisions')]);
    state.modes = payload; state.network = network; state.revisions = revisions;
    const requestedEpisode = url.searchParams.get('episodeId');
    state.episodeId = network.episodes.some(e => e.id === requestedEpisode) ? requestedEpisode
      : (network.stations.find(s => network.episodes.some(e => e.id === s.playlist?.[0]))?.playlist?.[0] || network.episodes[0]?.id || null);
    const requestedMode = url.searchParams.get('mode');
    const validMode = payload.modes.some(m => m.id === requestedMode || m.short.toLowerCase() === String(requestedMode || '').toLowerCase());
    state.mode = validMode ? (payload.modes.find(m => m.id === requestedMode || m.short.toLowerCase() === String(requestedMode).toLowerCase()).id) : 'teach';
    const requestedGuide = url.searchParams.get('guide');
    state.guideId = getGuide(requestedGuide) ? requestedGuide : (url.searchParams.get('coach') ? String(url.searchParams.get('coach')).split(':')[0] : 'format');
    if (!getGuide(state.guideId)) state.guideId = 'format';
    buildStaticControls(payload);
    fillEpisodes(state.episodeId);
    buildTracks();
    updateContextOptions();
    $('director-episode').value = state.episodeId || '';
    $('director-scope').value = 'episode';
    syncModeRadios();
    onScopeChange();
    updateUrl(); updatePageLinks();
    renderAll();
    refreshServerProposals();
    if (state.mode === 'teach') await runPlan({ modeOverride: 'teach', textOverride: '', guideOverride: state.guideId });
    setStatus('Ready. Teach me, Suggest and Preview never write until you review a proposal and press Apply.', '');
    const wantPlan = url.searchParams.get('plan');
    if (wantPlan === 'analysis') await runPlan({ modeOverride: 'suggest', textOverride: '' });
  } catch (error) {
    setStatus(`Cannot load Director: ${error.message}`, 'error');
  }
}

function buildStaticControls(payload) {
  const grid = $('mode-options');
  grid.replaceChildren(...payload.modes.map(m => h('label', { class: 'mode-card', dataset: { mode: m.id, tone: m.tone } },
    h('input', { type: 'radio', name: 'director-mode', id: `mode-${m.id}`, value: m.id, 'aria-describedby': 'mode-help', on: { change: () => setMode(m.id) } }),
    h('span', {}, h('strong', { text: m.short || m.label }), h('small', { text: EXAMPLE_SHORT[m.id] || '' }))
  )));
  const scope = $('director-scope');
  scope.replaceChildren(...payload.scopes.map(s => new Option(s.label, s.kind)));
  const guides = payload.guides || staticGuides;
  $('guide-select').replaceChildren(...guides.map((g, i) => new Option(`${g.title} · ${g.stepCount} steps`, g.id, false, g.id === state.guideId)));
  $('guide-select').value = state.guideId;
  const examples = $('examples');
  examples.replaceChildren(...payload.examples.map(ex => h('button', {
    type: 'button', class: 'example', dataset: { intent: ex.intentId, text: ex.text }, 'aria-pressed': 'false',
    on: { click: () => pickExample(ex.text) },
  }, ex.text)));
  $('director-episode').addEventListener('change', () => {
    if (state.current) { setStatus('Episode changed — pending proposal cleared. Nothing was saved.', ''); state.current = null; }
    state.episodeId = $('director-episode').value;
    updateContextOptions(); updatePageLinks(); updateUrl(); renderAll();
  });
  $('director-scope').addEventListener('change', onScopeChange);
  $('director-scene').addEventListener('change', renderContext);
  $('director-actor').addEventListener('change', renderContext);
  $('director-lines').addEventListener('input', renderContext);
  $('director-intent').addEventListener('input', syncExamplePressed);
  $('director-intent').addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); runPlan(); }
  });
  $('director-plan').addEventListener('click', () => runPlan());
  $('director-analyze').addEventListener('click', () => runPlan({ modeOverride: 'suggest', textOverride: '' }));
  $('director-refresh').addEventListener('click', () => reloadNetwork());
  $('director-undo').addEventListener('click', () => undoLast());
  $('guide-select').addEventListener('change', () => {
    state.guideId = $('guide-select').value; updateUrl(); renderGuide();
    if (state.mode === 'teach') runPlan({ modeOverride: 'teach', textOverride: '', guideOverride: state.guideId });
  });
  $('guide-prev').addEventListener('click', () => {
    const guide = getGuide(state.guideId); const prog = guideProgress(guide.id, guide);
    goToStep(guide.id, Math.max(0, prog.step - 1)); renderGuide(); renderResult();
  });
  $('guide-next').addEventListener('click', () => {
    const guide = getGuide(state.guideId); const prog = guideProgress(guide.id, guide);
    markStep(guide.id, prog.step);
    if (prog.step < guide.steps.length - 1) { setGuideProgress(guide.id, { step: prog.step + 1, dismissed: false }); setStatus(`Step ${prog.step + 1} of ${guide.steps.length} done — ${guide.title}.`, 'ok'); }
    else setStatus(`Guide complete: ${guide.title} (${guide.steps.length}/${guide.steps.length} steps reviewed). No edits were made.`, 'ok');
    renderGuide(); renderResult();
  });
  $('guide-dismiss').addEventListener('click', () => {
    const guide = getGuide(state.guideId); const prog = guideProgress(guide.id, guide);
    dismissGuide(guide.id, prog.step); renderGuide(); renderResult(); setStatus('Guide dismissed. Use Restart guide to begin again.', '');
  });
  $('guide-restart').addEventListener('click', () => {
    const guide = getGuide(state.guideId);
    restartGuide(guide.id); renderGuide(); renderResult(); setStatus(`Guide restarted: ${guide.title}, step 1 of ${guide.steps.length}.`, '');
  });
  window.addEventListener('pageshow', () => { renderGuide(); renderResult(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { renderGuide(); renderResult(); } });
  window.addEventListener('storage', event => { if (event.key === 'rizz.director.guides.v1') { renderGuide(); renderResult(); } });
}

function fillEpisodes(wanted) {
  const net = state.network;
  $('director-episode').replaceChildren(...net.episodes.map(e => new Option(`${e.title} · ${e.id}`, e.id)));
  if (wanted && net.episodes.some(e => e.id === wanted)) $('director-episode').value = wanted;
  state.episodeId = $('director-episode').value || null;
}
function buildTracks() {
  $('tracks-options').replaceChildren(...state.modes.tracks.map(track => h('label', {},
    h('input', { type: 'checkbox', value: track, checked: true, on: { change: renderContext } }), TRACK_LABELS[track] || track)));
}
function updateContextOptions() {
  const ep = currentEpisode();
  const scenes = ep?.stage?.scenes || [];
  const prevScene = $('director-scene').value;
  $('director-scene').replaceChildren(...(scenes.length ? scenes.map(s => new Option(`${s.name} · ${s.id}`, s.id)) : [new Option('Presenter layout (single scene)', '')]));
  if (scenes.some(s => s.id === prevScene)) $('director-scene').value = prevScene;
  const actors = ep?.stage?.actors?.length ? ep.stage.actors.map(a => ({ id: a.id, name: a.name })) : (ep?.cast || []).map((name, i) => ({ id: `actor-${i + 1}`, name }));
  const prevActor = $('director-actor').value;
  $('director-actor').replaceChildren(...(actors.length ? actors.map(a => new Option(a.name, a.id)) : [new Option('No cast', '')]));
  if (actors.some(a => a.id === prevActor)) $('director-actor').value = prevActor;
}
function onScopeChange() {
  const kind = $('director-scope').value;
  $('scene-field').hidden = kind !== 'scene';
  $('actor-field').hidden = kind !== 'actor';
  $('lines-field').hidden = kind !== 'lines';
  $('lines-hint').hidden = kind !== 'lines';
  $('tracks-field').hidden = kind !== 'tracks';
  renderContext();
}
function parseLineInput(raw, count) {
  const text = String(raw || '').trim();
  if (!text) return null;
  const out = [];
  for (const part of text.split(/[,\s]+/).filter(Boolean)) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
    if (!m) throw new Error('Line numbers must look like 1,3-4.');
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < a || (count && b > count)) throw new Error(`Line range ${part} is outside this episode (1–${count}).`);
    for (let n = a; n <= b && out.length < 500; n++) out.push(n - 1);
  }
  return out.length ? [...new Set(out)].sort((x, y) => x - y) : null;
}
function getScope() {
  const kind = $('director-scope').value;
  const scope = { kind };
  const ep = currentEpisode();
  if (kind === 'scene' && ep?.stage) scope.id = $('director-scene').value || undefined;
  if (kind === 'actor') { const id = $('director-actor').value; if (!id) throw new Error('Select an actor first.'); scope.id = id; }
  if (kind === 'lines') { const idx = parseLineInput($('director-lines').value, ep?.lines?.length || 0); if (idx) scope.lineIndexes = idx; }
  if (kind === 'tracks') {
    const tracks = [...document.querySelectorAll('#tracks-options input:checked')].map(i => i.value);
    if (!tracks.length) throw new Error('Choose at least one track for the tracks scope.');
    scope.tracks = tracks;
  }
  if (kind === 'scene' && !scope.id) delete scope.id;
  return scope;
}

// ---------------------------------------------------------------------------
// Mode / examples / context / guide
// ---------------------------------------------------------------------------
function modeInfo() { return state.modes.modes.find(m => m.id === state.mode) || state.modes.modes[0]; }
function syncModeRadios() {
  for (const input of document.querySelectorAll('input[name="director-mode"]')) input.checked = input.value === state.mode;
}
function setMode(mode, { silent = false } = {}) {
  if (!state.modes.modes.some(m => m.id === mode)) return;
  state.mode = mode; syncModeRadios();
  if (state.current && state.current.plan.mode !== mode) state.current = null;
  updateUrl(); renderModeHelp(); renderContext(); renderResult(); renderGuide();
  if (!silent) setStatus(`Mode: ${modeInfo().label}. ${modeInfo().summary}`, '');
}
function renderModeHelp() {
  const m = modeInfo();
  const writeBadge = m.id === 'teach' ? 'No edits' : m.id === 'suggest' ? 'Read-only' : m.id === 'autopilot' ? 'Handoff — nothing runs until confirmed' : 'Writes only when you press Apply';
  $('mode-help').replaceChildren(
    h('strong', { text: `${m.label} — ${writeBadge}. ` }), document.createTextNode(m.summary + ' '),
    h('span', { class: 'hint', text: m.guardrails })
  );
  const intent = $('director-intent');
  intent.placeholder = PLACEHOLDERS[m.id] || '';
  $('director-plan').textContent = PLAN_LABELS[m.id] || 'Plan';
  $('director-analyze').hidden = m.id !== 'suggest';
}
function pickExample(text) {
  $('director-intent').value = text;
  syncExamplePressed();
  $('director-intent').focus();
}
function syncExamplePressed() {
  const value = $('director-intent').value.trim();
  for (const chip of document.querySelectorAll('.example')) chip.setAttribute('aria-pressed', String(chip.dataset.text === value));
}
function renderContext() {
  const ep = currentEpisode();
  if (!ep) { $('context-facts').textContent = 'No episodes on this network yet.'; $('context-locks').hidden = true; return; }
  const dur = ep.lines.reduce((n, l) => n + l.duration, 0);
  const kind = $('director-scope').value;
  let scopeLine = '';
  try {
    const scope = getScope();
    if (scope.kind === 'scene' && ep.stage) scopeLine = ` · scope: scene “${ep.stage.scenes.find(s => s.id === scope.id)?.name || 'first scene'}”`;
    else if (scope.kind === 'actor') scopeLine = ` · scope: actor ${$('director-actor').selectedOptions[0]?.textContent || scope.id}`;
    else if (scope.kind === 'lines') scopeLine = scope.lineIndexes ? ` · scope: ${scope.lineIndexes.length} selected line(s)` : ' · scope: all lines';
    else if (scope.kind === 'tracks') scopeLine = ` · scope: tracks ${scope.tracks.map(t => TRACK_LABELS[t] || t).join(', ')}`;
    else if (scope.kind === 'scene') scopeLine = ' · scope: scene (presenter layout)';
  } catch (error) { scopeLine = ` · ${error.message}`; }
  $('context-facts').textContent = `${ep.title} · ${ep.kind} · ${ep.lines.length} line${ep.lines.length === 1 ? '' : 's'} · ${formatSeconds(dur)} · ${ep.cast.length} cast · ${ep.stage ? `${ep.stage.scenes.length} staged scene${ep.stage.scenes.length === 1 ? '' : 's'}` : 'presenter layout'}${scopeLine}`;
  const locked = (state.revisions?.locks || []).filter(l => l.kind === 'episode' && l.id === ep.id).map(l => l.track);
  const node = $('context-locks');
  if (locked.length) {
    node.hidden = false;
    node.replaceChildren(h('span', { text: 'Locked tracks (never overwritten):' }), ...locked.map(t => h('span', { class: 'pill warn', text: t === 'all' ? 'all locked' : `${t} locked` })));
  } else { node.hidden = true; node.replaceChildren(); }
}

function renderGuide() {
  const guide = getGuide(state.guideId) || staticGuides[0];
  state.guideId = guide.id;
  $('guide-select').value = guide.id;
  const prog = guideProgress(guide.id, guide);
  $('guide-progress').max = guide.steps.length;
  $('guide-progress').value = prog.done.length;
  $('guide-progress-label').textContent = `${prog.done.length}/${guide.steps.length}${prog.dismissed ? ' · dismissed' : prog.completed ? ' · complete' : ''}`;
  $('guide-progress-label').className = 'pill ' + (prog.completed ? 'ok' : prog.dismissed ? 'warn' : 'plain');
  $('guide-dismissed').hidden = !prog.dismissed;
  const box = $('guide-step');
  box.replaceChildren();
  const step = guide.steps[prog.step];
  box.dataset.guide = guide.id; box.dataset.step = String(prog.step);
  if (!prog.dismissed) {
    box.append(
      h('div', { class: 'gs-kicker', text: `Step ${prog.step + 1} of ${guide.steps.length} · ~${guide.estimatedMinutes} min · ${PAGE_LABELS[step.page] || step.page}` }),
      h('h3', { text: step.title }),
      h('p', { text: step.text }),
      ...(step.tip ? [h('p', { class: 'gs-tip', text: `Tip: ${step.tip}` })] : []),
      h('p', { class: 'gs-target' }, 'Real control: ', h('code', { text: step.selector }), ` on ${PAGE_LABELS[step.page] || step.page}`),
      ...(prog.done.includes(prog.step) ? [h('p', { class: 'hint', text: '✓ This step is marked done in this browser.' })] : [])
    );
  }
  $('guide-prev').disabled = prog.dismissed || prog.step <= 0;
  $('guide-next').hidden = prog.dismissed;
  $('guide-next').textContent = prog.step >= guide.steps.length - 1 ? 'Finish guide' : 'Next step';
  const open = $('guide-open');
  open.hidden = prog.dismissed;
  open.href = stepHref(guide.id, prog.step, state.episodeId) || '#';
  open.textContent = `Show on ${PAGE_LABELS[step.page] || step.page} ↗`;
  $('guide-dismiss').hidden = prog.dismissed;
  $('guide-docs').replaceChildren(...guide.docs.map(d => h('a', { href: d.href, target: '_blank', rel: 'noopener', text: d.label })));
  // Keep the teach plan step list checkmarks in sync.
  for (const li of document.querySelectorAll('.teach-steps li')) li.classList.toggle('done', prog.done.includes(Number(li.dataset.stepIndex)));
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------
function setBusy(busy) {
  state.busy = busy;
  for (const id of ['director-plan', 'director-analyze', 'director-refresh']) $(id).disabled = busy;
  renderUndo();
  const apply = $('director-apply');
  if (apply) apply.disabled = busy || apply.dataset.enabled !== 'true';
}

async function runPlan({ frames, modeOverride, textOverride, guideOverride, scopeOverride, bodyOverride } = {}) {
  if (state.busy || !state.modes) return;
  const mode = modeOverride || state.mode;
  let body;
  try {
    if (bodyOverride) body = { ...bodyOverride };
    else {
      const scope = scopeOverride || getScope();
      const text = textOverride ?? $('director-intent').value.trim();
      if (!text && !['suggest', 'teach', 'autopilot'].includes(mode)) {
        setStatus('Describe a direction request or pick one of the six examples first.', 'error');
        $('director-intent').focus();
        return;
      }
      if (!state.episodeId && !['teach', 'autopilot'].includes(mode)) { setStatus('Select an episode first.', 'error'); return; }
      body = { mode, text, episodeId: state.episodeId, scope, guide: guideOverride || state.guideId, selection: { episodeId: state.episodeId } };
      body.frames = frames === true;
      if (frames === undefined && ['preview', 'assist', 'co-direct'].includes(mode)) body.frames = true;
    }
  } catch (error) {
    setStatus(error.message, 'error'); return;
  }
  setBusy(true);
  setStatus(mode === 'teach' ? 'Loading guided steps — no edits…' : 'Planning — nothing is being written…');
  try {
    const plan = await must('/director/plan', body);
    // Teach plans carry their guide id; keep the picker in sync.
    if (plan.mode === 'teach' && plan.guide?.id && plan.guide.id !== state.guideId) {
      state.guideId = plan.guide.id; updateUrl();
    }
    let entry = state.session.find(e => e.plan.id === plan.id && e.status !== 'applied' && e.status !== 'undone');
    if (entry && entry.status === 'planned') { entry.plan = plan; entry.request = body; }
    else {
      entry = { plan, request: body, status: 'planned', appliedRevision: null, undoToken: null, message: null };
      state.session.unshift(entry);
      state.session = state.session.slice(0, 20);
    }
    state.current = entry; state.stale = false;
    renderAll(); refreshServerProposals();
    if (plan.mode === 'teach') {
      setStatus(`Guide “${plan.guide.title}” ready — ${plan.steps.length} steps on ${new Set(plan.steps.map(s => s.page)).size} screen(s). No edits, no saves.`, '');
      $('plan-panel').focus({ preventScroll: true });
    } else if (plan.intent.id === 'suggest.analysis') {
      setStatus(`Analysis ready — ${plan.suggestions.length} suggestion${plan.suggestions.length === 1 ? '' : 's'} derived from this episode. Nothing was saved.`, '');
      $('plan-panel').focus({ preventScroll: true });
    } else if (!plan.validation.ok) {
      setStatus(`Proposal needs attention: ${plan.validation.errors[0] || 'validation failed'} Nothing can be applied.`, 'warn');
      $('plan-panel').focus({ preventScroll: true });
    } else {
      setStatus(plan.applyAllowed
        ? `Proposal ${plan.id} ready at revision ${plan.revision}: ${plan.diff.summary}. Review the diff, then choose Apply, Discard or Undo later.`
        : `Proposal ${plan.id} ready at revision ${plan.revision}. ${plan.authorization.reason || 'Not applyable in this mode.'}`, '');
      $('plan-panel').focus({ preventScroll: true });
    }
  } catch (error) {
    setStatus(error.message + (error.code ? ` (${error.code})` : ''), 'error');
  } finally {
    setBusy(false);
    if (state.current) renderResult();
  }
}

async function refreshServerProposals() {
  try { state.serverProposals = await must('/director/proposals'); renderServerProposals(); } catch { /* non-fatal */ }
}
function renderServerProposals() {
  const box = $('server-proposals');
  if (!box) return;
  const data = state.serverProposals;
  if (!data) { box.replaceChildren(h('p', { class: 'empty', text: 'Unavailable.' })); return; }
  const rows = data.proposals.slice(0, 8);
  box.replaceChildren(...(rows.length ? rows.map(p => h('div', { class: 'sp-row' },
    `${p.intentLabel || p.intent} · ${p.mode} · rev ${p.revision} · ${p.status}${p.appliedRevision != null ? ` → rev ${p.appliedRevision}` : ''} · ${p.changes} change(s)`
  )) : [h('p', { class: 'empty', text: 'No proposals stored yet.' })]));
}

// ---------------------------------------------------------------------------
// Result rendering
// ---------------------------------------------------------------------------
function badge(text, kind = 'plain', extra = {}) { return h('span', { class: `pill ${kind}`, text, ...extra }); }
function trackChip(track) { return h('span', { class: 'track', dataset: { track }, text: track }); }
function valText(v) { return typeof v === 'string' ? v : pretty(v); }

function targetText(plan) {
  const t = plan.target || {};
  const parts = [];
  if (t.episodeTitle) parts.push(`episode “${t.episodeTitle}”`);
  if (t.sceneName) parts.push(`scene “${t.sceneName}”`);
  if (t.actorName) parts.push(`actor ${t.actorName}`);
  if (t.formatName) parts.push(`format ${t.formatName}`);
  if (t.query) parts.push(`query “${t.query}”`);
  if (t.guideTitle) parts.push(`guide “${t.guideTitle}”`);
  if (t.engine) parts.push(`engine ${t.engine}`);
  if (t.location) parts.push(`location ${t.location}`);
  if (t.newEpisodeId) parts.push(`new episode ${t.newEpisodeId}`);
  if (Array.isArray(t.lineIndexes) && t.lineIndexes.length && t.lineIndexes.length <= 12) parts.push(`lines ${t.lineIndexes.map(i => i + 1).join(', ')}`);
  if (t.tracks?.length) parts.push(`tracks ${t.tracks.join(', ')}`);
  return parts.join(' · ') || t.kind || 'selection';
}

function storyboardSection(storyboard, label = 'Storyboard · before → after framing') {
  if (!storyboard?.length) return null;
  const cards = storyboard.slice(0, 24).map(s => h('article', { class: 'sb-card', dataset: { line: s.line } },
    h('div', { class: 'sb-line' }, h('span', { text: `LINE ${s.line}` }), h('span', { text: `${s.start}s · ${s.duration}s` })),
    h('div', { class: 'sb-text', text: `${s.speaker || 'No speaker'}: ${s.text || '(no dialogue)'}` }),
    s.before ? h('div', { class: 'sb-framing sb-before', text: `Before: ${s.before.shot}${s.before.focus?.length ? ` · focus ${s.before.focus.join('+')}` : ''}${s.before.zoom != null ? ` · ${s.before.zoom}×` : ''}${s.before.camera ? ' · camera move' : ''}` }) : h('div', { class: 'sb-framing sb-before', text: 'Before: (new)' }),
    h('div', { class: 'sb-framing sb-after', text: `After: ${s.after.shot}${s.after.shotType ? ` · ${s.after.shotType}` : ''}${s.after.focus?.length ? ` · focus ${s.after.focus.join('+')}` : ''}${s.after.zoom != null ? ` · ${s.after.zoom}×` : ''}${s.after.templateName ? ` · ${s.after.templateName}` : ''}` }),
    s.after.reasons?.length ? h('div', { class: 'hint', text: s.after.reasons.join('; ') }) : null,
    s.after.acting?.emotion ? h('div', { class: 'hint', text: `Acting: ${s.after.acting.emotion}${s.after.acting.tempo ? ` · tempo ${s.after.acting.tempo}×` : ''}${s.after.acting.amplitude ? ` · amp ${s.after.acting.amplitude}×` : ''}` }) : null
  ));
  return h('div', { class: 'block', dataset: { testid: 'storyboard' } },
    h('h4', { text: `${label} (${storyboard.length})` }),
    h('div', { class: 'storyboard', role: 'list', 'aria-label': 'Storyboard framing cards' }, ...cards),
    storyboard.length > 24 ? h('p', { class: 'hint', text: `+${storyboard.length - 24} more lines not shown.` }) : null
  );
}
function framesSection(plan) {
  const frames = plan.preview?.frames || [];
  const err = plan.preview?.frameError;
  if (!frames.length && !err) return null;
  const fig = frames.map(f => h('figure', { class: 'frame-card', dataset: { testid: 'frame-preview' } },
    h('figcaption', { text: `FRAME PREVIEW · ${f.label}${f.afterAt != null ? ` · t=${f.afterAt}s` : ''}` }),
    h('div', { class: 'frame-pair' },
      f.before ? h('figure', {}, h('img', { src: f.before, alt: `Before frame at line ${f.line}`, loading: 'lazy' }), h('figcaption', { text: 'Before' })) : null,
      h('figure', {}, h('img', { src: f.after, alt: `${f.before ? 'After' : 'Proposed'} frame at line ${f.line}`, loading: 'lazy' }), h('figcaption', { text: f.before ? 'After (proposed, not saved)' : 'Proposed (not saved)' }))
    )
  ));
  return h('div', { class: 'block' }, h('h4', { text: 'Frame preview (PNG, no write)' }), fig.length ? h('div', { class: 'frames' }, ...fig) : null, err ? h('p', { class: 'hint', text: err }) : null);
}
function diffSection(plan) {
  const diff = plan.diff || { changes: [], summary: 'No changes', counts: {} };
  const changes = diff.changes || [];
  return h('div', { class: 'block', dataset: { testid: 'diff' } },
    h('h4', { text: 'Diff summary' }),
    h('div', { class: 'diff-summary', dataset: { testid: 'diff-summary' } }, h('strong', { text: diff.summary || 'No changes' }),
      ...Object.entries(diff.counts || {}).map(([t, n]) => badge(`${t}: ${n}`, 'plain')),
      diff.scriptChanged ? badge('script text changes', 'warn') : null,
      diff.timingChanged ? badge('timing changes', 'warn') : null),
    changes.length
      ? h('ol', { class: 'diff-list' }, ...changes.map(c => h('li', { class: 'diff-change', dataset: { testid: 'diff-change', track: c.track } },
          h('div', { class: 'dc-head' }, trackChip(c.track), h('span', { class: 'dc-summary', text: c.summary }), h('code', { class: 'dc-path', text: c.path })),
          h('div', { class: 'diff-values' },
            h('div', {}, h('span', { text: 'Before' }), h('code', { text: valText(c.before) })),
            h('div', {}, h('span', { text: 'After' }), h('code', { text: valText(c.after) })))
        )))
      : h('p', { class: 'hint', text: 'No field changes in this plan.' })
  );
}

function renderResult() {
  const box = $('plan-result');
  const badgeBox = $('plan-mode-badge');
  const entry = state.current;
  box.replaceChildren();
  if (!entry) {
    badgeBox.textContent = ''; badgeBox.className = 'pill';
    box.append(h('p', { class: 'empty', text: 'Choose a mode and scope, then describe a direction request or pick one of the examples. Nothing is written until you review a proposal and press Apply.' }));
    return;
  }
  const plan = entry.plan;
  const mode = state.modes.modes.find(m => m.id === plan.mode) || { label: plan.mode, tone: 'plain' };
  badgeBox.textContent = plan.modeLabel || mode.label;
  badgeBox.className = 'pill ' + (plan.mode === 'autopilot' ? 'warn' : plan.mode === 'teach' || plan.mode === 'suggest' ? 'info' : 'ok');
  const wrap = h('div', { class: 'plan', dataset: { planId: plan.id, intent: plan.intent.id, mode: plan.mode } });

  // ---- summary header ----
  const statusBadges = [];
  if (!plan.validation.ok) statusBadges.push(badge('Needs attention', 'bad', { dataset: { testid: 'plan-status' } }));
  else if (plan.applyAllowed) statusBadges.push(badge(entry.status === 'applied' ? 'Applied' : 'Ready to apply', 'ok', { dataset: { testid: 'plan-status' } }));
  else if (plan.mode === 'teach') statusBadges.push(badge('Read-only guide', 'info', { dataset: { testid: 'plan-status' } }));
  else if (plan.mode === 'suggest') statusBadges.push(badge('Suggestion only — read-only', 'info', { dataset: { testid: 'plan-status' } }));
  else if (plan.intent.id === 'library.find-carry' && !plan.operations.length) statusBadges.push(badge('Recommendation only', 'info', { dataset: { testid: 'plan-status' } }));
  else statusBadges.push(badge('Not applyable', 'warn', { dataset: { testid: 'plan-status' } }));
  if (entry.status === 'applied') statusBadges.push(badge('Applied', 'ok'));
  if (entry.status === 'undone') statusBadges.push(badge('Undone', 'warn'));
  if (entry.status === 'discarded') statusBadges.push(badge('Discarded', 'plain'));
  statusBadges.push(badge(`Rev ${plan.revision}`, 'plain'));
  if (plan.libraryRevision != null && plan.operations?.some(o => o.type === 'library.import')) statusBadges.push(badge(`Library rev ${plan.libraryRevision}`, 'plain'));
  statusBadges.push(badge(plan.reversible?.undo ? `Undo: ${plan.reversible.strategy}` : 'Not reversible', plan.reversible?.undo ? 'plain' : 'plain'));
  if (state.stale && entry.status === 'planned') statusBadges.push(badge('Stale — reload and re-plan', 'bad'));
  wrap.append(h('div', { class: 'summary-card', dataset: { testid: 'plan-summary' } },
    h('div', { class: 'summary-title' }, h('h3', { text: plan.intent.label }), ...statusBadges),
    h('p', { class: 'summary-line', text: plan.summary }),
    h('p', { class: 'hint', text: `Intent: ${plan.intent.id} · target: ${targetText(plan)}${plan.intent.confidence != null ? ` · confidence ${Math.round(plan.intent.confidence * 100)}%` : ''}` })
  ));

  if (plan.intent.id === 'teach.walkthrough') renderTeach(wrap, plan, entry);
  else if (plan.intent.id === 'suggest.analysis') renderSuggestAnalysis(wrap, plan, entry);
  else renderIntentPlan(wrap, plan, entry);

  // ---- validation ----
  const errors = plan.validation?.errors || [], warnings = plan.validation?.warnings || [];
  if (errors.length) wrap.append(h('div', { class: 'block validation-errors', dataset: { testid: 'validation-errors' }, role: 'alert' }, h('strong', { text: 'Cannot apply' }), h('ul', {}, ...errors.map(e => h('li', { text: e })))));
  if (warnings.length) wrap.append(h('div', { class: 'block validation-warnings', dataset: { testid: 'validation-warnings' } }, h('strong', { text: 'Warnings' }), h('ul', {}, ...warnings.map(w => h('li', { text: w })))));
  if (!errors.length && !warnings.length) wrap.append(h('p', { class: 'hint', dataset: { testid: 'validation-ok' }, text: 'Validation passed: episode contract, scope, locks and revision checks are clean.' }));
  wrap.append(metaSection(plan));

  // ---- apply row ----
  if (plan.mode !== 'teach' && plan.intent.id !== 'teach.walkthrough' && plan.intent.id !== 'suggest.analysis') wrap.append(applyRow(plan, entry));
  box.append(wrap);
}

function renderTeach(wrap, plan, entry) {
  const guide = plan.guide || { id: plan.intent.params.guide, title: plan.intent.params.guideTitle, docs: [] };
  const progress = guideProgress(guide.id, getGuide(guide.id));
  wrap.append(
    h('p', { class: 'summary-line', text: 'This is a read-only walkthrough. Each step highlights a real control on its page; the guide never edits or saves anything.' }),
    h('div', { class: 'block' },
      h('h4', { text: 'Guided steps' }),
      h('ol', { class: 'teach-steps', dataset: { testid: 'teach-steps' } }, ...plan.steps.map((s, i) => h('li', { class: progress.done.includes(i) ? 'done' : '', dataset: { stepIndex: i, testid: 'teach-step', page: s.page } },
        h('div', { class: 'step-title', text: `${s.number}. ${s.title}` }),
        h('div', { class: 'step-text', text: s.text }),
        s.tip ? h('div', { class: 'hint', text: `Tip: ${s.tip}` }) : null,
        h('div', { class: 'step-meta' },
          badge(PAGE_LABELS[s.page] || s.page, 'plain'),
          h('code', { text: s.selector }),
          h('a', { class: 'link-button small', href: stepHref(guide.id, i, state.episodeId) || '#', dataset: { testid: 'teach-open' } }, `Show on ${PAGE_LABELS[s.page] || s.page} ↗`)
        )
      )))
    ),
    h('div', { class: 'block' }, h('h4', { text: 'Context' }), h('ul', { class: 'rationale' }, ...(plan.rationale || []).map(r => h('li', { text: r }))),
      guide.docs?.length ? h('p', { class: 'hint' }, 'Docs: ', ...guide.docs.flatMap((d, i) => [i ? ' · ' : '', h('a', { href: d.href, target: '_blank', rel: 'noopener', text: d.label })])) : null),
    h('p', { class: 'hint', text: `Progress for this guide: ${guideProgress(guide.id, getGuide(guide.id)).done.length}/${plan.steps.length} steps marked done in this browser. Use the Teach-me guide panel to continue, dismiss or restart.` })
  );
}

function renderSuggestAnalysis(wrap, plan, entry) {
  const stats = plan.preview.stats || {};
  wrap.append(
    h('div', { class: 'block' }, h('h4', { text: 'Episode measurements' }),
      h('div', { class: 'kv' },
        h('div', {}, h('span', { text: 'Lines' }), String(stats.lines)), h('div', {}, h('span', { text: 'Duration' }), formatSeconds(stats.duration || 0)),
        h('div', {}, h('span', { text: 'Average line' }), formatSeconds(stats.averageLineSeconds || 0)), h('div', {}, h('span', { text: 'Layout' }), stats.stage ? 'stage' : 'presenter'),
        h('div', {}, h('span', { text: 'Scenes' }), String(stats.scenes)), h('div', {}, h('span', { text: 'Graphics cues' }), String(stats.cues)),
        h('div', {}, h('span', { text: 'Camera format' }), stats.cameraFormat || '—'), h('div', {}, h('span', { text: 'Framing changes' }), stats.cameraChangedLines == null ? '—' : String(stats.cameraChangedLines)),
        ...(stats.cameraDiagnostics ? [h('div', {}, h('span', { text: 'Director cuts' }), String(stats.cameraDiagnostics.cuts)), h('div', {}, h('span', { text: 'Avg shot length' }), `${stats.cameraDiagnostics.averageShotLength}s`)] : []),
        ...(stats.lockedTracks?.length ? [h('div', {}, h('span', { text: 'Locked tracks' }), stats.lockedTracks.join(', '))] : [])
      )
    ),
    h('div', { class: 'block' }, h('h4', { text: `Suggestions (${plan.suggestions?.length || 0}) — read-only` }),
      h('div', { class: 'suggestions', dataset: { testid: 'suggestions' } }, ...(plan.suggestions || []).map(s => h('article', { class: 'suggestion', dataset: { testid: 'suggestion', suggestion: s.id, priority: s.priority } },
        h('div', { class: 'sg-head' }, h('strong', { text: s.title }), badge(s.priority, s.priority === 'high' ? 'ok' : s.priority === 'medium' ? 'info' : 'plain'),
          ...(s.lockedTracks?.length ? [badge(`locked: ${s.lockedTracks.join(', ')}`, 'warn')] : []), s.newer ? badge('state-derived', 'plain') : null),
        h('p', { text: s.reason }),
        h('div', { class: 'evidence' }, ...(s.evidence || []).map(e => h('code', { text: e }))),
        h('div', { class: 'actions' },
          s.intentId && s.available !== false && s.intentText ? h('button', { type: 'button', class: 'primary', dataset: { testid: 'preview-suggestion' }, on: { click: () => previewSuggestion(s) } }, 'Preview this ↗') : null,
          s.intentId && s.intentText ? h('code', { text: s.intentText }) : null,
          s.guide ? h('button', { type: 'button', dataset: { testid: 'open-guide' }, on: { click: () => { state.guideId = s.guide; updateUrl(); renderGuide(); $('guide-panel').scrollIntoView({ block: 'nearest' }); $('guide-next').focus(); } } }, `Open ${getGuide(s.guide)?.title || 'guide'} guide`) : null
        )
      )))
    ),
    h('div', { class: 'block' }, h('h4', { text: 'Why these suggestions' }), h('ul', { class: 'rationale' }, ...(plan.rationale || []).map(r => h('li', { text: r }))))
  );
}

async function previewSuggestion(s) {
  setMode('preview', { silent: true });
  $('director-intent').value = s.intentText || '';
  syncExamplePressed();
  await runPlan({ modeOverride: 'preview', textOverride: s.intentText });
}

function renderIntentPlan(wrap, plan, entry) {
  // Rationale
  if (plan.rationale?.length) wrap.append(h('div', { class: 'block' }, h('h4', { text: 'Why' }), h('ul', { class: 'rationale', dataset: { testid: 'rationale' } }, ...plan.rationale.map(r => h('li', { text: r })))));
  if (plan.mode === 'suggest') {
    wrap.append(h('p', { class: 'hint', text: 'Suggest mode is read-only: the operations, diff and preview below are what Preview would propose. Use Open in Preview to review and apply.' }));
  }
  // Camera diagnostics
  const d = plan.preview?.diagnostics;
  if (d) wrap.append(h('div', { class: 'block' }, h('h4', { text: 'Camera director diagnostics' }),
    h('div', { class: 'kv' },
      h('div', {}, h('span', { text: 'Format' }), `${d.formatName} (${d.format})`),
      h('div', {}, h('span', { text: 'Cuts / planned' }), `${d.cuts} / ${d.plannedLines ?? d.lines}`),
      h('div', {}, h('span', { text: 'Avg shot length' }), `${d.averageShotLength}s`),
      h('div', {}, h('span', { text: 'Close / reaction' }), `${d.coverage?.closeUps ?? 0} / ${d.coverage?.reactionCloseUps ?? 0}`),
      h('div', {}, h('span', { text: 'Safe-area pass' }), `${d.composition?.safeAreaPass ?? 0}/${d.plannedLines ?? d.lines}`),
      h('div', {}, h('span', { text: 'Issues' }), String(d.issues?.length ?? 0))
    )));
  // Handoff (autopilot)
  if (plan.handoff) wrap.append(handoffSection(plan.handoff));
  // New episode (restaurant)
  if (plan.preview?.newEpisode) {
    const ne = plan.preview.newEpisode;
    wrap.append(h('div', { class: 'block', dataset: { testid: 'new-episode' } }, h('h4', { text: 'New episode preview (not saved)' }),
      h('div', { class: 'kv' },
        h('div', {}, h('span', { text: 'New episode' }), `${ne.title} · ${ne.id}`),
        h('div', {}, h('span', { text: 'Kind / cast' }), `${ne.kind} · ${ne.cast.join(', ')}`),
        h('div', {}, h('span', { text: 'Scene' }), `${ne.scene.name} · ${ne.scene.location} · ${ne.scene.lighting || 'day'} lighting`),
        h('div', {}, h('span', { text: 'Props / lines' }), `${ne.scene.props.length} props · ${ne.lineCount} lines · ${ne.duration}s`),
        ...(plan.preview.libraryRecipe ? [h('div', {}, h('span', { text: 'Library recipe' }), `${plan.preview.libraryRecipe.id}@${plan.preview.libraryRecipe.version} · score ${plan.preview.libraryRecipe.score}`)] : [h('div', {}, h('span', { text: 'Visual style' }), 'Copied from the source scene')])
      )));
  }
  // Library recommendations
  if (plan.preview?.recommendations?.length) {
    const recs = plan.preview.recommendations;
    wrap.append(h('div', { class: 'block', dataset: { testid: 'recommendations' } },
      h('h4', { text: `Library recommendations (${recs.length})` }),
      h('ol', { class: 'recs' }, ...recs.map((r, i) => h('li', { class: 'rec top', dataset: { testid: 'recommendation', item: r.id } },
        h('div', { class: 'rec-head' }, h('strong', { text: `${i + 1}. ${r.name}` }), badge(`${r.type} · ${r.id}@${r.version}`, 'plain'), badge(`score ${r.score}`, i === 0 ? 'ok' : 'plain'), badge(r.status, r.status === 'published' ? 'ok' : 'warn')),
        r.description ? h('p', { class: 'hint', text: r.description }) : null,
        h('ul', {}, ...r.rationale.map(line => h('li', { text: line }))),
        ...(r.warnings || []).map(w => h('div', { class: 'warn', text: `Caveat: ${w}` }))
      ))),
      plan.preview.applied ? h('p', { class: 'hint', text: `Proposed apply: ${plan.preview.applied.itemId}@${plan.preview.applied.version} → line ${plan.preview.applied.line}, ${plan.preview.applied.actorName} (clip “${plan.preview.applied.clipId}”).` }) : null
    ));
  }
  // Template capture
  if (plan.preview?.capture) {
    const cap = plan.preview.capture;
    wrap.append(h('div', { class: 'block', dataset: { testid: 'capture' } }, h('h4', { text: `Library capture — ${cap.total} draft item${cap.total === 1 ? '' : 's'} (library revision ${cap.libraryRevision})` }),
      h('div', { class: 'badge-row' }, ...Object.entries(cap.counts || {}).map(([t, n]) => badge(`${t}: ${n}`, 'plain'))),
      h('ul', { class: 'rationale' }, ...cap.items.map(i => h('li', {}, h('strong', { text: `${i.type} · ${i.name} ` }), h('code', { text: `${i.id}@${i.version}` }), ' ', badge(i.status, 'warn'))))
    ));
  }
  // Performance preview
  if (plan.preview?.performance?.length) {
    wrap.append(h('div', { class: 'block', dataset: { testid: 'performance' } }, h('h4', { text: `Performance preview (${plan.preview.performance.length} line${plan.preview.performance.length === 1 ? '' : 's'})` }),
      h('ul', { class: 'rationale' }, ...plan.preview.performance.slice(0, 16).map(p => h('li', { text: `Line ${p.line} · ${p.role} · before ${pretty(p.before)} → after ${pretty(p.after)}` })),
        plan.preview.performance.length > 16 ? h('li', { text: `+${plan.preview.performance.length - 16} more lines` }) : null)));
  }
  // Storyboard + frames + diff
  const sb = storyboardSection(plan.preview?.storyboard, plan.preview?.newEpisode ? 'Storyboard · new episode framing' : 'Storyboard · before → after framing');
  if (sb) wrap.append(sb);
  const frames = framesSection(plan);
  if (frames) wrap.append(frames);
  wrap.append(diffSection(plan));
}

function handoffSection(handoff) {
  const budgetRows = Object.entries(handoff.budgets || {}).filter(([, v]) => v != null);
  return h('div', { class: 'block' }, h('h4', { text: 'Autopilot handoff' }),
    h('div', { class: 'handoff', dataset: { testid: 'handoff', engine: handoff.engine } },
      h('div', { class: 'h-label', text: `${handoff.label} · NOT STARTED` }),
      h('p', {}, h('strong', { text: `${handoff.engineLabel} ` }), `· ${handoff.provider}`),
      h('p', { class: 'hint', text: handoff.note }),
      h('div', { class: 'kv' }, ...budgetRows.map(([k, v]) => h('div', {}, h('span', { text: k }), String(v)))),
      h('div', { class: 'badge-row' }, h('span', { class: 'hint', text: 'Required permissions:' }), ...(handoff.requiredScopes || []).map(s => badge(s, 'warn'))),
      handoff.brief ? h('p', {}, h('strong', { text: 'Brief: ' }), handoff.brief) : null,
      handoff.effects ? h('ul', {}, ...handoff.effects.map(e => h('li', { text: e }))) : null
    ));
}

function metaSection(plan) {
  const locks = plan.locks || {};
  const auth = plan.authorization || {};
  const rev = plan.validation || {};
  const details = h('details', { class: 'meta-details', dataset: { testid: 'meta' } },
    h('summary', { text: `Locks (${(locks.active || []).length} active, ${(locks.blocked || []).length} blocked, ${(locks.skipped || []).length} skipped) · Permissions (${(auth.requiredScopes || []).join(', ') || 'read-only'}) · Revision ${plan.revision}` }),
    h('div', { class: 'kv' },
      h('div', { dataset: { testid: 'locks-info' } }, h('span', { text: 'Locks' }),
        `active: ${(locks.active || []).join(', ') || 'none'} · blocked: ${(locks.blocked || []).map(b => `${b.track} (${b.count})`).join(', ') || 'none'} · skipped: ${(locks.skipped || []).map(b => `${b.track} (${b.count})`).join(', ') || 'none'}`),
      h('div', { dataset: { testid: 'auth-info' } }, h('span', { text: 'Authorization' }),
        `required: ${(auth.requiredScopes || []).join(', ') || 'none'} · granted: ${(auth.granted || []).join(', ') || 'none'} · apply: ${auth.applyAllowed ? 'allowed' : 'blocked'}${auth.reason ? ` — ${auth.reason}` : ''}`),
      h('div', { dataset: { testid: 'revision-info' } }, h('span', { text: 'Revision & undo' }),
        `revision ${plan.revision}${plan.libraryRevision != null ? ` · library ${plan.libraryRevision}` : ''} · undo: ${plan.reversible?.undo ? plan.reversible.strategy : (plan.reversible?.reason || 'not available')} · token: ${entryToken(plan)}`)
    ),
    (locks.blocked || []).map(b => h('p', { class: 'hint', text: `Locked ${b.track}: ${b.summary}${b.count > 1 ? ` (+${b.count - 1} more)` : ''} — skipped` })),
    (locks.skipped || []).map(b => h('p', { class: 'hint', text: `Outside scope (${b.track}): ${b.summary}${b.count > 1 ? ` (+${b.count - 1} more)` : ''} — skipped` }))
  );
  return details;
}
function entryToken(plan) {
  const entry = state.session.find(e => e.plan.id === plan.id);
  return entry?.undoToken || 'issued by apply';
}

function applyRow(plan, entry) {
  const ops = plan.operations || [];
  const hasEpisodeSave = ops.some(o => o.type === 'episode.save');
  const isLibrary = ops.length > 0 && ops.every(o => o.type === 'library.import');
  const applied = entry.status === 'applied';
  const canApply = plan.applyAllowed && entry.status === 'planned' && !state.stale;
  const applyLabel = plan.mode === 'autopilot' ? 'Start handoff'
    : isLibrary ? 'Save drafts to library' : 'Apply changes';
  const row = h('div', { class: 'apply-row' });
  if (plan.mode === 'suggest') {
    row.append(
      h('button', { type: 'button', class: 'primary', dataset: { testid: 'open-preview' }, on: { click: () => { setMode('preview', { silent: true }); $('director-intent').value = $('director-intent').value || plan.intent.example; syncExamplePressed(); runPlan({ modeOverride: 'preview' }); } } }, 'Open in Preview'),
      h('span', { class: 'apply-note', text: 'Suggest is read-only. Open in Preview builds the same proposal again so you can review and apply it.' })
    );
    return row;
  }
  const applyBtn = h('button', {
    type: 'button', class: 'primary', id: 'director-apply', dataset: { testid: 'apply', enabled: String(canApply) },
    disabled: !canApply || state.busy, on: { click: () => applyCurrent() },
  }, applied ? 'Applied' : applyLabel);
  row.append(applyBtn);
  if (entry.status === 'planned' || entry.status === 'applied' || entry.status === 'undone') {
    row.append(h('button', { type: 'button', id: 'director-discard', class: 'danger', dataset: { testid: 'discard' }, disabled: state.busy, on: { click: () => discardCurrent() } }, entry.status === 'planned' ? 'Discard proposal' : 'Clear from view'));
  }
  if (hasEpisodeSave && ['preview', 'assist', 'co-direct'].includes(plan.mode) && entry.status === 'planned' && !state.stale) {
    row.append(h('button', { type: 'button', dataset: { testid: 'frame-preview' }, disabled: state.busy, on: { click: () => runPlan({ bodyOverride: { ...entry.request, frames: true } }) } }, 'Render frame preview'));
  }
  let note;
  if (state.stale && entry.status === 'planned') note = 'This proposal is stale: the network changed or was reloaded. Press Reload network, then plan again.';
  else if (applied) note = entry.message || 'Applied. Use Undo last apply to reverse it.';
  else if (entry.status === 'undone') note = 'This proposal was undone. Plan again to apply it afresh.';
  else if (entry.status === 'discarded') note = 'Discarded from view; nothing was saved. Plan again to re-apply.';
  else if (!plan.validation.ok) note = `Not applyable: ${plan.validation.errors[0] || 'validation failed'}`;
  else if (!plan.applyAllowed) note = plan.authorization?.reason || 'Not applyable.';
  else if (plan.mode === 'autopilot') note = `Nothing runs until you press Start handoff. Required permissions: ${(plan.authorization?.requiredScopes || []).join(', ')}. Revision must stay ${plan.revision}.`;
  else note = `Checked apply uses expected revision ${plan.revision}${isLibrary ? ` and library revision ${plan.libraryRevision}` : ''}. Nothing is written until you press ${applyLabel}.`;
  row.append(h('span', { class: 'apply-note', dataset: { testid: 'apply-note' }, text: note }));
  if (applied) {
    return h('div', { class: 'apply-wrap' }, row, h('div', { class: 'applied-box', dataset: { testid: 'applied-box' } },
      h('strong', { text: 'Applied. ' }), document.createTextNode(entry.message || ''),
      h('br'), 'Undo token: ', h('code', { text: entry.undoToken || '—' }), ` · revision ${entry.appliedRevision}${entry.libraryRevision != null ? ` · library ${entry.libraryRevision}` : ''}`
    ));
  }
  return row;
}

function renderProposals() {
  const box = $('proposal-list');
  if (!state.session.length) { box.replaceChildren(h('p', { class: 'empty', text: 'No proposals in this session yet.' })); return; }
  box.replaceChildren(...state.session.map(entry => {
    const plan = entry.plan;
    const current = state.current === entry;
    const status = badge(entry.status, entry.status === 'applied' ? 'ok' : entry.status === 'planned' ? 'info' : entry.status === 'undone' ? 'warn' : 'plain');
    return h('div', { class: 'proposal-item' + (current ? ' current' : ''), dataset: { testid: 'proposal-item', planId: plan.id, status: entry.status } },
      h('div', { class: 'pi-main' }, h('div', { class: 'pi-title', text: plan.intent.label }), h('div', { class: 'pi-sub', text: `${plan.modeLabel} · rev ${plan.revision} · ${plan.changes.length} change(s)` })),
      status,
      h('button', { type: 'button', dataset: { testid: 'view-proposal' }, on: { click: () => viewProposal(entry) } }, current ? 'Viewing' : 'View')
    );
  }));
}
function viewProposal(entry) {
  state.current = entry;
  state.stale = entry.status === 'planned' && entry.plan.revision !== state.network?.revision;
  renderResult(); renderProposals(); renderUndo();
  $('plan-panel').focus({ preventScroll: true });
  setStatus(`Viewing proposal ${entry.plan.id} (${entry.status}).`, '');
}
function discardCurrent() {
  if (!state.current) return;
  const entry = state.current;
  if (entry.status === 'planned') entry.status = 'discarded';
  state.current = null; state.stale = false;
  renderResult(); renderProposals(); renderUndo();
  setStatus('Proposal discarded. Nothing was saved.', '');
}
function renderUndo() {
  const btn = $('director-undo'); const hint = $('undo-hint'); const u = state.lastUndo;
  if (!u) { btn.disabled = true; btn.textContent = 'Undo last apply'; hint.textContent = 'Apply a proposal to enable Undo.'; return; }
  const fresh = state.network && state.network.revision === u.revision;
  const undoable = u.undoable !== false;
  btn.disabled = state.busy || !fresh || !undoable;
  btn.textContent = undoable ? 'Undo last apply' : 'Undo unavailable (handoff)';
  hint.textContent = !undoable ? 'The last handoff is asynchronous — cancel it in the Control room.'
    : !fresh ? `Last apply was at revision ${u.revision}; the network is now at ${state.network?.revision}. Undo is locked until revisions match (reload/reconcile).`
    : `Last apply at revision ${u.revision}${u.libraryRevision != null ? ` · library ${u.libraryRevision}` : ''} — Undo restores it as a new revision.`;
}

function renderAll() {
  renderModeHelp(); renderContext(); renderGuide(); renderResult(); renderProposals(); renderUndo();
  $('revision-pill').textContent = state.network ? `Revision ${state.network.revision}${state.revisions ? ` · ${(state.revisions.locks || []).length} lock(s)` : ''}` : 'Revision –';
  if (state.modes) $('revision-pill').title = `Network revision ${state.network?.revision ?? '?'} · ${state.network?.episodes?.length ?? 0} episodes`;
}

// ---------------------------------------------------------------------------
// Apply / undo / reload
// ---------------------------------------------------------------------------
async function reloadNetwork() {
  if (state.busy) return;
  try {
    const [network, revisions] = await Promise.all([must('/tv'), must('/tv/revisions')]);
    state.network = network; state.revisions = revisions;
    fillEpisodes(state.episodeId);
    updateContextOptions(); updatePageLinks(); updateUrl();
    if (state.current && state.current.status === 'planned' && state.current.plan.revision !== network.revision) state.stale = true;
    renderAll();
    setStatus(`Reloaded network at revision ${network.revision}. ${state.stale ? 'Pending proposal is stale — plan again.' : ''}`, state.stale ? 'warn' : '');
  } catch (error) { setStatus(`Reload failed: ${error.message}`, 'error'); }
}
async function applyCurrent() {
  const entry = state.current;
  if (!entry || !entry.plan.applyAllowed || entry.status !== 'planned' || state.busy || state.stale) return;
  const plan = entry.plan;
  setBusy(true);
  setStatus(plan.mode === 'autopilot' ? 'Starting checked handoff…' : 'Applying checked proposal…');
  try {
    const data = await must('/director/apply', {
      proposalId: plan.id, expectedRevision: state.network.revision,
      allowedScopes: ['edit', 'render', 'schedule', 'editorial'],
      ...(plan.operations.some(o => o.type === 'library.import') ? { expectedLibraryRevision: plan.libraryRevision } : {}),
    });
    entry.status = 'applied'; entry.appliedRevision = data.revision; entry.libraryRevision = data.libraryRevision ?? null;
    entry.undoToken = data.undoToken; entry.message = data.message; entry.result = data.result;
    state.lastUndo = { undoToken: data.undoToken, revision: data.revision, libraryRevision: data.libraryRevision ?? null, planId: plan.id, undoable: data.undo?.available !== false };
    state.stale = false;
    await loadAfterApply();
    setStatus(data.message, 'ok');
    const undoBtn = $('director-undo');
    if (undoBtn && !undoBtn.disabled) undoBtn.focus({ preventScroll: true });
  } catch (error) {
    handleActionError(error);
  } finally {
    setBusy(false); renderAll(); refreshServerProposals();
  }
}
async function undoLast() {
  const u = state.lastUndo;
  if (!u || state.busy) return;
  setBusy(true); setStatus('Undoing the last apply…');
  try {
    const body = { undoToken: u.undoToken, revision: u.revision };
    if (u.libraryRevision != null) body.libraryRevision = u.libraryRevision;
    const data = await must('/director/undo', body);
    const entry = state.session.find(e => e.plan.id === u.planId);
    if (entry) { entry.status = 'undone'; entry.message = data.message; entry.undoneMessage = data.message; }
    state.lastUndo = null; state.stale = false;
    await loadAfterApply();
    setStatus(data.message, 'ok');
  } catch (error) {
    handleActionError(error);
  } finally {
    setBusy(false); renderAll(); refreshServerProposals();
  }
}
async function loadAfterApply() {
  const [network, revisions] = await Promise.all([must('/tv'), must('/tv/revisions')]);
  state.network = network; state.revisions = revisions;
  fillEpisodes(state.episodeId);
  updateContextOptions(); updatePageLinks(); updateUrl();
}
function handleActionError(error) {
  if (error.code === 'stale_revision' || error.code === 'stale_library_revision' || error.code === 'already_applied') {
    state.stale = true;
    setStatus(`${error.message} Press “Reload network”, then plan again.`, 'error');
  } else {
    setStatus(`${error.message}${error.code ? ` (${error.code})` : ''}`, 'error');
  }
  renderResult(); renderUndo();
}

init();
