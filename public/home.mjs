// RizzTV Studio unified Home workspace (operator-only).
// Every section reads from existing same-origin Studio / RizzTV APIs:
//   GET /api/creative/projects, GET /api/creative/projects/:id
//   GET /api/tv, GET /api/tv/jobs, GET /api/tv/history, GET /api/recipes
// No data is invented: when a source fails, the section says so and offers Retry.

import { iconSvg } from './unification-icons.mjs';

const POLL_MS = 15000;
const RECENT_LIMIT = 8;
const UNFINISHED_LIMIT = 6;
const TEMPLATE_LIMIT = 6;
const EXPORT_LIMIT = 8;
const HISTORY_LIMIT = 6;
const DETAIL_CAP = 14;

const UNFINISHED_STATUSES = new Set(['queued', 'running', 'awaiting_checkpoint', 'awaiting_input', 'interrupted', 'failed', 'draft', 'incomplete', 'idle']);
const ACTIVE_JOB_STATUSES = new Set(['queued', 'running']);
const PAUSED_JOB_STATUSES = new Set(['queued', 'running', 'awaiting_checkpoint', 'interrupted']);
const STAGE_DONE = new Set(['succeeded', 'recovered', 'skipped']);

const MODE_LABELS = Object.freeze({ quick: 'Quick Create', collaborative: 'Collaborative', full_control: 'Full Control' });
const STATUS_META = Object.freeze({
  queued: { label: 'Queued', tone: 'info' },
  running: { label: 'Running', tone: 'accent' },
  awaiting_checkpoint: { label: 'Awaiting approval', tone: 'warning' },
  awaiting_input: { label: 'Needs input', tone: 'warning' },
  interrupted: { label: 'Interrupted', tone: 'warning' },
  failed: { label: 'Failed', tone: 'error' },
  draft: { label: 'Draft', tone: 'neutral' },
  incomplete: { label: 'Incomplete', tone: 'warning' },
  idle: { label: 'Draft', tone: 'neutral' },
  completed: { label: 'Completed', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
});
const JOB_STATUS_META = Object.freeze({
  queued: { label: 'Queued', tone: 'info' },
  running: { label: 'Rendering', tone: 'accent' },
  done: { label: 'Done', tone: 'success' },
  failed: { label: 'Failed', tone: 'error' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
});
// Mirrors the server contract in lib/conversation-contract.mjs.
const CHECKPOINT_LABELS = Object.freeze({ concept: 'Premise', characters: 'Characters', visual_direction: 'Visual direction', screenplay: 'Screenplay', storyboard: 'Storyboard', final: 'Final review' });
const CHECKPOINT_STAGES = Object.freeze({ concept: 'concept', characters: 'cast', visual_direction: 'visual', screenplay: 'script.review', storyboard: 'storyboard.preview', final: 'save.episode' });
const ACTOR_LABELS = Object.freeze({ operator: 'Operator', agent: 'Agent', 'creative-director': 'Creative Director', audience: 'Audience', factory: 'Factory', showrunner: 'Showrunner', autopilot: 'Autopilot' });

function blankSource(extra = {}) {
  return { status: 'loading', loaded: false, inFlight: false, refreshing: false, error: '', updatedAt: 0, ...extra };
}

const sources = {
  projects: blankSource({ items: [], details: new Map(), detailFailures: 0 }),
  jobs: blankSource({ items: [] }),
  recipes: blankSource({ items: [] }),
  tv: blankSource({ data: null }),
  history: blankSource({ items: [] }),
};

const seq = { projects: 0, jobs: 0, recipes: 0, network: 0 };
const state = { lastUpdated: 0, started: false };
let pollTimer = 0;
let directorTimer = 0;
let announceTimer = 0;

// ---------------------------------------------------------------- primitives

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ESCAPES[ch]); }
function str(value) { return typeof value === 'string' ? value.trim() : (typeof value === 'number' && Number.isFinite(value) ? String(value) : ''); }
function isObj(value) { return !!value && typeof value === 'object' && !Array.isArray(value); }
function arr(value) { return Array.isArray(value) ? value : []; }
function num(value) { const n = Number(value); return Number.isFinite(n) ? n : 0; }
function $id(id) { return document.getElementById(id); }
function clip(text, max = 160) { const s = String(text || '').replace(/\s+/g, ' ').trim(); return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s; }
function humanize(value) {
  const text = String(value || '').replace(/[._-]+/g, ' ').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}
function modeLabel(mode) { const key = str(mode).toLowerCase(); return MODE_LABELS[key] || humanize(key); }
function renderKindLabel(kind) {
  const key = str(kind).toLowerCase();
  if (key === 'preview') return 'Preview';
  if (key === 'final') return 'Final render';
  if (key === 'export') return 'Export';
  return humanize(key) || 'Render';
}
function statusMeta(status) {
  const key = str(status).toLowerCase();
  return STATUS_META[key] || { label: humanize(key) || 'Unknown', tone: 'neutral' };
}
function jobStatusMeta(status) {
  const key = str(status).toLowerCase();
  return JOB_STATUS_META[key] || { label: humanize(key) || 'Unknown', tone: 'neutral' };
}

function friendlyError(error) {
  const raw = String(error?.message || error || '').trim();
  if (!raw) return 'The request failed.';
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(raw)) return 'Could not reach the Studio server. Check that it is running and try again.';
  return clip(raw, 300);
}

async function fetchJson(url, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }, signal: controller.signal });
    let data = null;
    let badJson = false;
    try { data = await res.json(); } catch { badJson = true; }
    if (!res.ok) {
      const message = isObj(data) && typeof data.error === 'string' ? data.error : `Request failed (HTTP ${res.status}).`;
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    if (badJson) throw new Error('The server sent an unreadable response.');
    return data;
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('The request timed out. The Studio server may be busy.');
    throw error;
  } finally { clearTimeout(timer); }
}

// ------------------------------------------------------------------ links
// Uses the shared shell URL builder when it is available, with an explicit
// context per card so a remembered last-used project on Home never leaks into
// or overrides the link target. Plain links work before the shell is ready.

function linkFor(path, { project = '', episodeId = '', extra = null } = {}) {
  const shell = typeof window !== 'undefined' ? window.RizzShell : null;
  if (shell && typeof shell.buildContextUrl === 'function') {
    try {
      const options = { keepReturn: false };
      if (extra) options.extra = extra;
      return shell.buildContextUrl(path, { creativeProjectId: project || '', episodeId: episodeId || '' }, options);
    } catch { /* fall through to the plain builder */ }
  }
  const params = new URLSearchParams();
  if (project) params.set('project', project);
  if (episodeId) params.set('episodeId', episodeId);
  if (extra) for (const [key, value] of Object.entries(extra)) { if (value !== undefined && value !== null && value !== '') params.set(key, value); }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

function safeApiUrl(value, fallback) {
  const raw = str(value);
  if (raw.startsWith('/api/') && !raw.startsWith('//') && !raw.includes('\\')) return raw;
  return fallback;
}

// ------------------------------------------------------------------ time

let dtfFull = null, dtfDate = null, dtfDateYear = null, rtf = null;
try { dtfFull = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch { dtfFull = null; }
try { dtfDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }); } catch { dtfDate = null; }
try { dtfDateYear = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); } catch { dtfDateYear = null; }
try { rtf = typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function' ? new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'short' }) : null; } catch { rtf = null; }

function toMs(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : 0;
  if (typeof value === 'string' && value.trim()) {
    const asNumber = Number(value);
    if (Number.isFinite(asNumber) && asNumber > 0) return asNumber;
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 0;
}

function fullTime(ms) {
  const t = toMs(ms);
  if (!t) return '';
  try { return dtfFull ? dtfFull.format(new Date(t)) : new Date(t).toISOString(); } catch { return new Date(t).toISOString(); }
}

function relativeTime(ms, now = Date.now()) {
  const t = toMs(ms);
  if (!t) return '';
  const diff = t - now;
  const abs = Math.abs(diff);
  if (abs < 45000) return 'just now';
  if (rtf) {
    if (abs < 3600000) return rtf.format(Math.round(diff / 60000), 'minute');
    if (abs < 86400000) return rtf.format(Math.round(diff / 3600000), 'hour');
    if (abs < 7 * 86400000) return rtf.format(Math.round(diff / 86400000), 'day');
  }
  const date = new Date(t);
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  try {
    if (sameYear && dtfDate) return dtfDate.format(date);
    if (dtfDateYear) return dtfDateYear.format(date);
  } catch { /* fall through */ }
  return date.toISOString().slice(0, 10);
}

function timeHtml(ms) {
  const t = toMs(ms);
  if (!t) return '';
  const iso = new Date(t).toISOString();
  return `<time datetime="${esc(iso)}" title="${esc(fullTime(t))}">${esc(relativeTime(t))}</time>`;
}

function formatDuration(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (s <= 0) return '';
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem ? `${m}m ${String(rem).padStart(2, '0')}s` : `${m}m`;
}

function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024) return `${Math.round(n)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = n / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(digits)} ${units[unit]}`;
}

// -------------------------------------------------------------- shared markup

function loadingHtml(label) {
  return `<div class="rz-loading rz-home-loading" role="status"><span>${esc(label)}</span></div>`;
}

const RETRY_LABELS = Object.freeze({
  creative: 'loading creative projects',
  recipes: 'loading templates',
  jobs: 'loading render jobs',
  network: 'loading network activity',
  continue: 'loading productions',
  exports: 'loading exports',
  all: 'loading Home',
});

function retryButtonHtml(kind, sectionId, variant = 'rz-btn-secondary') {
  const label = RETRY_LABELS[kind] || 'loading';
  return `<button type="button" class="rz-btn ${variant} rz-btn-sm" data-retry="${esc(kind)}" data-section="${esc(sectionId || '')}" aria-label="Retry ${esc(label)}">Retry</button>`;
}

function errorHtml(title, message, retry, sectionId) {
  return `<div class="rz-error-state rz-home-error" role="alert">
    <strong>${esc(title)}</strong>
    <p>${esc(message || 'The request failed.')}</p>
    <div class="rz-toolbar rz-home-error-actions">${retryButtonHtml(retry, sectionId)}</div>
  </div>`;
}

function warningHtml(message, retry, sectionId) {
  return `<div class="rz-home-warn" role="status">
    <p>${esc(message)}</p>
    ${retryButtonHtml(retry, sectionId, 'rz-btn-ghost')}
  </div>`;
}

function pillHtml(meta) {
  return `<span class="rz-status-pill" data-tone="${esc(meta.tone)}">${esc(meta.label)}</span>`;
}

function progressHtml(progress, label) {
  const total = num(progress?.total);
  const done = Math.max(0, Math.min(total || 100, num(progress?.done)));
  const pct = Math.max(0, Math.min(100, Math.round(num(progress?.pct))));
  const now = total > 0 ? done : pct;
  const max = total > 0 ? total : 100;
  const text = total > 0 ? `${pct}% · ${done} of ${total} stages` : `${pct}% complete`;
  return `<div class="rz-home-progress-wrap">
    <div class="rz-progress rz-home-progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${now}" aria-valuetext="${esc(text)}"><span style="width:${pct}%"></span></div>
    <span class="rz-home-progress-label rz-muted" aria-hidden="true">${esc(text)}</span>
  </div>`;
}

// -------------------------------------------------------------- data shaping

function normalizeSummary(raw) {
  return {
    id: str(raw?.id),
    title: str(raw?.title) || 'Untitled production',
    status: str(raw?.status).toLowerCase(),
    mode: str(raw?.mode),
    updatedAt: toMs(raw?.updatedAt),
    createdAt: toMs(raw?.createdAt),
    episodeId: str(raw?.episodeId),
    statusTag: str(raw?.statusTag),
  };
}

function unwrapDetail(raw) {
  if (!isObj(raw)) return null;
  if (isObj(raw.project) && str(raw.project.id)) return raw.project;
  if (str(raw.id)) return raw;
  return null;
}

function tvJobList() { return sources.jobs.items; }
function activeTvJobs() { return tvJobList().filter(job => ACTIVE_JOB_STATUSES.has(str(job.status).toLowerCase())); }

function stationMap() {
  const map = new Map();
  for (const station of arr(sources.tv.data?.stations)) {
    if (!isObj(station) || !str(station.id)) continue;
    map.set(str(station.id), { id: str(station.id), name: str(station.name) || str(station.id) });
  }
  return map;
}

function episodeMap() {
  const map = new Map();
  for (const episode of arr(sources.tv.data?.episodes)) {
    if (!isObj(episode) || !str(episode.id)) continue;
    map.set(str(episode.id), { id: str(episode.id), title: str(episode.title) || str(episode.id), kind: str(episode.kind) });
  }
  return map;
}

function episodeDuration(detail) {
  const lines = arr(detail?.episode?.lines);
  if (!lines.length) return 0;
  const total = lines.reduce((sum, line) => sum + (Number.isFinite(Number(line?.duration)) ? Number(line.duration) : 0), 0);
  return total > 0 ? Math.round(total * 10) / 10 : 0;
}

function allViews() {
  return sources.projects.items.map(summary => {
    const detail = sources.projects.details.get(summary.id) || null;
    const status = (str(detail?.status) || summary.status || '').toLowerCase();
    return {
      id: summary.id,
      summary,
      detail,
      title: str(detail?.title) || str(detail?.creative?.concept?.title) || summary.title || 'Untitled production',
      status,
      mode: str(detail?.mode) || summary.mode || '',
      demo: (str(detail?.provider?.kind) || summary.statusTag) === 'mock',
      episodeId: str(detail?.episodeId) || str(detail?.episode?.id) || summary.episodeId || '',
      updatedAt: toMs(detail?.updatedAt) || summary.updatedAt,
      durationSeconds: episodeDuration(detail),
    };
  }).sort((a, b) => b.updatedAt - a.updatedAt);
}

function projectByEpisodeMap() {
  const map = new Map();
  for (const view of allViews()) if (view.episodeId && !map.has(view.episodeId)) map.set(view.episodeId, view);
  return map;
}

function isUnfinished(view) {
  if (!view) return false;
  const jobStatus = str(view.detail?.job?.status).toLowerCase();
  if (PAUSED_JOB_STATUSES.has(jobStatus)) return true;
  if (view.status === 'completed' || view.status === 'cancelled') return false;
  return UNFINISHED_STATUSES.has(view.status);
}

function pickDetailIds(items) {
  const sorted = [...items].sort((a, b) => b.updatedAt - a.updatedAt);
  const already = new Set(sorted.filter(p => UNFINISHED_STATUSES.has(p.status)).slice(0, UNFINISHED_LIMIT + 2).map(p => p.id));
  const recent = sorted.slice(0, RECENT_LIMIT);
  const ids = [];
  for (const item of recent) if (item.id && !ids.includes(item.id)) ids.push(item.id);
  for (const item of sorted) { if (ids.length >= DETAIL_CAP) break; if (already.has(item.id) && !ids.includes(item.id)) ids.push(item.id); }
  return ids.slice(0, DETAIL_CAP);
}

function stageTitle(id, stages) {
  const raw = str(id);
  if (!raw) return '';
  if (raw.startsWith('checkpoint:')) {
    const key = raw.slice('checkpoint:'.length);
    return `checkpoint · ${CHECKPOINT_LABELS[key] || humanize(key)}`;
  }
  const found = arr(stages).find(stage => isObj(stage) && stage.id === raw);
  const title = str(found?.title);
  return title || humanize(raw);
}

function awaitingCheckpoint(detail, job) {
  const jobStage = str(job?.stage);
  if (jobStage.startsWith('checkpoint:')) {
    const id = jobStage.slice('checkpoint:'.length);
    if (id) return id;
  }
  const checkpoints = detail?.checkpoints;
  const enabled = arr(checkpoints?.enabled);
  const cpState = isObj(checkpoints?.state) ? checkpoints.state : {};
  const stages = arr(detail?.stages);
  const stageDone = (id) => {
    const stage = stages.find(item => isObj(item) && item.id === CHECKPOINT_STAGES[id]);
    return stage ? STAGE_DONE.has(str(stage.status).toLowerCase()) : false;
  };
  const pending = enabled.filter(id => (cpState[id] || 'pending') === 'pending');
  return pending.find(stageDone) || pending[0] || '';
}

function stageHint(view) {
  const detail = view.detail;
  const status = view.status;
  const job = isObj(detail?.job) ? detail.job : null;
  const jobStatus = str(job?.status).toLowerCase();
  const jobKind = str(job?.kind).toLowerCase();
  const stages = arr(detail?.stages).filter(isObj);
  const total = stages.length;
  const done = stages.filter(stage => STAGE_DONE.has(str(stage.status).toLowerCase())).length;
  const progress = total > 0 ? { done, total, pct: Math.round((done / total) * 100) } : null;
  const validJobStage = job && str(job.stage) && !str(job.stage).startsWith('checkpoint:') ? str(job.stage) : '';
  const runningStage = stages.find(stage => str(stage.status).toLowerCase() === 'running')?.id || '';
  const waitingStage = stages.find(stage => str(stage.status).toLowerCase() === 'awaiting_input')?.id || '';
  const out = { text: '', title: '', progress: null, extra: '' };

  const activeRender = arr(detail?.renders).filter(isObj).find(render => ['running', 'queued'].includes(str(render.status).toLowerCase()));
  if (activeRender) {
    const renderStatus = str(activeRender.status).toLowerCase();
    const pct = Math.round(Math.max(0, Math.min(1, Number(activeRender.progress) || 0)) * 100);
    out.extra = `${renderKindLabel(activeRender.kind)} render ${renderStatus === 'running' ? `${pct}%` : 'queued'}`;
  }

  switch (status) {
    case 'running': {
      const stageId = validJobStage || runningStage;
      const verb = jobKind === 'revise' ? 'Revising' : jobKind === 'duplicate' ? 'Duplicating' : 'Producing';
      if (jobStatus === 'queued') out.text = `${verb} — queued to start`;
      else if (stageId) out.text = `${verb} · ${stageTitle(stageId, stages)}`;
      else out.text = `${verb}…`;
      out.progress = progress;
      break;
    }
    case 'awaiting_checkpoint': {
      const checkpoint = awaitingCheckpoint(detail, job);
      const label = CHECKPOINT_LABELS[checkpoint] || humanize(checkpoint);
      out.text = label ? `Waiting for your approval: ${label}` : 'Waiting for your approval to continue';
      out.progress = progress;
      break;
    }
    case 'awaiting_input': {
      const stageId = waitingStage || validJobStage;
      out.text = `Needs your input to continue${stageId ? ` · ${stageTitle(stageId, stages)}` : ''}`;
      out.progress = progress;
      break;
    }
    case 'interrupted': {
      const stageId = validJobStage || runningStage || waitingStage;
      out.text = stageId ? `Interrupted at ${stageTitle(stageId, stages)} — reopen to resume` : 'Interrupted — reopen to resume';
      out.progress = progress;
      break;
    }
    case 'failed': {
      const lastError = isObj(detail?.lastError) ? detail.lastError : null;
      const stageId = str(lastError?.stage) || (validJobStage && validJobStage !== 'present' ? validJobStage : '');
      const message = str(lastError?.message) || str(job?.error);
      const prefix = stageId ? `${stageTitle(stageId, stages)} failed` : 'The last run failed';
      out.text = message ? `${prefix}: ${clip(message, 150)}` : `${prefix} — reopen to retry`;
      out.title = message;
      out.progress = done > 0 ? progress : null;
      break;
    }
    case 'idle':
    case 'draft':
    case 'incomplete': {
      if (!detail) {
        out.text = status === 'idle' ? 'Draft — open to check its progress' : 'Unfinished — open to continue';
      } else {
        const messages = arr(detail.messages).length;
        if (messages > 0) out.text = `Draft — ${messages} message${messages === 1 ? '' : 's'} in the Director conversation`;
        else out.text = 'Draft — production has not started yet';
      }
      out.progress = done > 0 ? progress : null;
      break;
    }
    default: {
      out.text = status ? `Status: ${status.replace(/[_-]+/g, ' ')}` : 'Open to continue';
      out.progress = done > 0 ? progress : null;
    }
  }
  return out;
}

// ------------------------------------------------------------------ Continue

const DEMO_CHIP = '<span class="rz-chip" title="Written by the built-in demo writer, not an AI model">Demo writer</span>';

function continueCardHtml(view, index) {
  const createHref = linkFor('/create.html', { project: view.id });
  const meta = statusMeta(view.status);
  const hint = stageHint(view);
  const mode = modeLabel(view.mode);
  const safeTitle = esc(view.title);
  return `<li>
    <article class="rz-card rz-home-continue-card" aria-labelledby="continueTitle-${index}">
      <div class="rz-card-head rz-home-card-head">
        <div class="rz-home-card-heading">
          <p class="rz-eyebrow">Director production</p>
          <h3 class="rz-card-title rz-home-card-title" id="continueTitle-${index}"><a class="rz-home-title-link" href="${esc(createHref)}">${safeTitle}</a></h3>
        </div>
        ${pillHtml(meta)}
      </div>
      <div class="rz-card-body rz-home-card-body">
        ${hint.text ? `<p class="rz-home-hint"${hint.title ? ` title="${esc(hint.title)}"` : ''}>${esc(hint.text)}</p>` : ''}
        ${hint.progress ? progressHtml(hint.progress, `Production progress for ${view.title}`) : ''}
        ${hint.extra ? `<p class="rz-home-hint rz-home-hint-sub">${esc(hint.extra)}</p>` : ''}
        <p class="rz-home-meta">
          ${mode ? `<span class="rz-chip">${esc(mode)}</span>` : ''}
          ${view.demo ? DEMO_CHIP : ''}
          ${view.durationSeconds ? `<span class="rz-chip">${esc(formatDuration(view.durationSeconds))} episode</span>` : ''}
          <span class="rz-muted">Updated ${timeHtml(view.updatedAt)}</span>
        </p>
        <div class="rz-toolbar-group rz-home-card-actions">
          <a class="rz-btn rz-btn-primary rz-btn-sm" href="${esc(createHref)}" aria-label="Continue ${safeTitle} in Create with Director">Continue in Create ${iconSvg('arrow-right', { size: 14 })}</a>
        </div>
      </div>
    </article>
  </li>`;
}

function continueJobCardHtml(job, index) {
  const station = stationMap().get(str(job.stationId)) || null;
  const matched = station ? null : projectByEpisodeMap().get(str(job.episodeId)) || null;
  const title = str(job.title) || matched?.title || str(job.episodeId) || 'Untitled render';
  const jobStatus = str(job.status).toLowerCase();
  const meta = jobStatusMeta(jobStatus);
  const preset = str(job.preset) || str(job.options?.preset);
  const pct = Math.round(Math.max(0, Math.min(1, Number(job.progress) || 0)) * 100);
  const hint = jobStatus === 'running' ? `Rendering ${pct}%` : 'Waiting in the render queue';
  const kindLabel = station ? 'TV render' : 'Director preview render';
  const href = station || !matched ? '/network.html#production' : linkFor('/create.html', { project: matched.id });
  const actionLabel = station || !matched ? 'Open Network production' : 'Open in Create';
  const startedAt = toMs(job.updatedAt) || toMs(job.createdAt);
  const safeTitle = esc(title);
  return `<li>
    <article class="rz-card rz-home-continue-card" aria-labelledby="continueJobTitle-${index}">
      <div class="rz-card-head rz-home-card-head">
        <div class="rz-home-card-heading">
          <p class="rz-eyebrow">${esc(kindLabel)}</p>
          <h3 class="rz-card-title rz-home-card-title" id="continueJobTitle-${index}">${safeTitle}</h3>
        </div>
        ${pillHtml(meta)}
      </div>
      <div class="rz-card-body rz-home-card-body">
        <p class="rz-home-hint">${esc(hint)}</p>
        ${progressHtml({ pct, total: 0 }, `Render progress for ${title}`)}
        <p class="rz-home-meta">
          ${preset ? `<span class="rz-chip">${esc(preset)}</span>` : ''}
          ${startedAt ? `<span class="rz-muted">Started ${timeHtml(startedAt)}</span>` : ''}
        </p>
        <div class="rz-toolbar-group rz-home-card-actions">
          <a class="rz-btn rz-btn-secondary rz-btn-sm" href="${esc(href)}" aria-label="${esc(actionLabel)}: ${safeTitle}">${esc(actionLabel)}</a>
        </div>
      </div>
    </article>
  </li>`;
}

function renderContinue() {
  const host = $id('continueBody');
  if (!host) return;
  const p = sources.projects, j = sources.jobs;
  host.setAttribute('aria-busy', String(p.status === 'loading'));

  if (p.status === 'loading') { host.innerHTML = loadingHtml('Loading unfinished productions…'); return; }
  if (p.status === 'error' && !p.loaded) {
    host.innerHTML = errorHtml('Unfinished productions unavailable', p.error, 'continue', 'continueSection');
    return;
  }

  const warnings = [];
  if (p.status === 'error') warnings.push(warningHtml('Creative projects could not be refreshed. Showing the last loaded data.', 'creative', 'continueSection'));
  if (p.detailFailures > 0) warnings.push(warningHtml(`${p.detailFailures} project detail${p.detailFailures === 1 ? '' : 's'} could not be loaded, so some stage hints and progress bars may be missing.`, 'creative', 'continueSection'));
  if (j.status === 'error') warnings.push(warningHtml(j.loaded ? 'Active network jobs could not be refreshed. Showing the last loaded jobs.' : 'Active network jobs could not be loaded.', 'jobs', 'continueSection'));

  const views = allViews();
  const unfinished = views.filter(isUnfinished);
  const shown = unfinished.slice(0, UNFINISHED_LIMIT);

  const coveredJobIds = new Set();
  for (const view of shown) for (const render of arr(view.detail?.renders)) if (isObj(render) && str(render.rendererJobId)) coveredJobIds.add(str(render.rendererJobId));
  const activeJobs = activeTvJobs().filter(job => !coveredJobIds.has(str(job.id)));

  if (!shown.length && !activeJobs.length && !j.loaded && j.status === 'loading') {
    host.innerHTML = warnings.join('') + loadingHtml('Checking active jobs…');
    return;
  }

  if (!shown.length && !activeJobs.length) {
    host.innerHTML = `${warnings.join('')}<div class="rz-empty-state rz-home-empty">
      <strong>Nothing is in production right now</strong>
      <p class="rz-muted">Start a new episode with the Director, or pick up a draft from your recent projects below.</p>
      <div class="rz-toolbar rz-home-empty-actions">
        <a class="rz-btn rz-btn-primary" href="/create.html">Create with Director</a>
        <a class="rz-btn rz-btn-secondary" href="/produce.html">Open TV Producer</a>
      </div>
    </div>`;
    return;
  }

  const parts = [];
  if (shown.length) parts.push(shown.map((view, index) => continueCardHtml(view, index)).join(''));
  if (activeJobs.length) parts.push(activeJobs.map((job, index) => continueJobCardHtml(job, index)).join(''));
  const overflow = unfinished.length > shown.length
    ? `<p class="rz-home-more rz-muted">Showing the ${shown.length} most recent of ${unfinished.length} unfinished productions. The rest are in <a href="#recentSection">recent creative projects</a>.</p>`
    : '';
  host.innerHTML = `${warnings.join('')}<ul class="rz-grid rz-grid-2 rz-home-continue-grid" role="list">${parts.join('')}</ul>${overflow}`;
}

// -------------------------------------------------------------------- Recent

function recentRowHtml(view) {
  const createHref = linkFor('/create.html', { project: view.id });
  const meta = statusMeta(view.status);
  const mode = modeLabel(view.mode);
  const chips = [];
  if (mode) chips.push(`<span class="rz-chip">${esc(mode)}</span>`);
  if (view.demo) chips.push(DEMO_CHIP);
  if (view.durationSeconds) chips.push(`<span class="rz-chip" title="Episode duration">${esc(formatDuration(view.durationSeconds))}</span>`);
  const safeTitle = esc(view.title);
  const actions = [`<a class="rz-btn rz-btn-secondary rz-btn-sm" href="${esc(createHref)}" aria-label="Open ${safeTitle} in Create with Director">Open in Create</a>`];
  if (view.episodeId) {
    actions.push(`<a class="rz-btn rz-btn-ghost rz-btn-sm" href="${esc(linkFor('/publish.html', { project: view.id, episodeId: view.episodeId }))}" aria-label="Publish ${safeTitle} to RizzTV">Publish</a>`);
    actions.push(`<a class="rz-btn rz-btn-ghost rz-btn-sm" href="${esc(linkFor('/produce.html', { episodeId: view.episodeId }))}" aria-label="Open ${safeTitle} in the TV Producer advanced editor" title="Open this episode in TV Producer">Advanced editor</a>`);
  }
  return `<li class="rz-list-item rz-home-row">
    <div class="rz-home-row-main">
      <div class="rz-home-row-titleline">
        <h3 class="rz-home-row-title"><a class="rz-home-title-link" href="${esc(createHref)}">${safeTitle}</a></h3>
        ${pillHtml(meta)}
      </div>
      <p class="rz-home-row-meta">${chips.join('')}<span class="rz-muted">Updated ${timeHtml(view.updatedAt)}</span></p>
    </div>
    <div class="rz-toolbar-group rz-home-row-actions">${actions.join('')}</div>
  </li>`;
}

function renderRecent() {
  const host = $id('recentBody');
  if (!host) return;
  const src = sources.projects;
  host.setAttribute('aria-busy', String(src.status === 'loading'));
  if (src.status === 'loading') { host.innerHTML = loadingHtml('Loading recent projects…'); return; }
  if (src.status === 'error' && !src.loaded) { host.innerHTML = errorHtml('Recent projects unavailable', src.error, 'creative', 'recentSection'); return; }

  const warnings = [];
  if (src.status === 'error') warnings.push(warningHtml('Recent projects could not be refreshed. Showing the last loaded list.', 'creative', 'recentSection'));
  if (src.detailFailures > 0) warnings.push(warningHtml('Some project details could not be loaded, so episode durations may be missing.', 'creative', 'recentSection'));

  const all = allViews();
  const views = all.slice(0, RECENT_LIMIT);
  if (!views.length) {
    host.innerHTML = `${warnings.join('')}<div class="rz-empty-state rz-home-empty">
      <strong>No creative projects yet</strong>
      <p class="rz-muted">Start your first production with the Director. Drafts and finished episodes will appear here.</p>
      <div class="rz-toolbar rz-home-empty-actions">
        <a class="rz-btn rz-btn-primary" href="/create.html">Create with Director</a>
        <a class="rz-btn rz-btn-secondary" href="/produce.html">Open TV Producer</a>
      </div>
    </div>`;
    return;
  }
  host.innerHTML = `${warnings.join('')}
    <div class="rz-card rz-home-list-card"><ul class="rz-list rz-home-recent-list" role="list">${views.map(recentRowHtml).join('')}</ul></div>
    ${all.length > views.length ? `<p class="rz-home-more rz-muted">Showing the latest ${views.length} of ${all.length} projects.</p>` : ''}`;
}

// ----------------------------------------------------------------- Templates

function pickRecipes(list) {
  const valid = list.filter(recipe => isObj(recipe) && (str(recipe.id) || str(recipe.title)));
  const picked = [];
  const kinds = new Set();
  for (const recipe of valid) {
    if (picked.length >= TEMPLATE_LIMIT) break;
    const kind = str(recipe.kind).toLowerCase() || 'other';
    if (!kinds.has(kind)) { kinds.add(kind); picked.push(recipe); }
  }
  for (const recipe of valid) {
    if (picked.length >= TEMPLATE_LIMIT) break;
    if (!picked.includes(recipe)) picked.push(recipe);
  }
  return picked;
}

function recipeCardHtml(recipe, index) {
  const title = str(recipe?.title) || 'Untitled recipe';
  const kind = humanize(str(recipe?.kind) || 'recipe');
  const guidance = str(recipe?.guidance);
  const beats = arr(recipe?.beats).filter(beat => typeof beat === 'string' && beat.trim());
  const cast = arr(recipe?.cast).filter(name => typeof name === 'string' && name.trim());
  const lineCount = arr(recipe?.lines).length;
  const stats = [`${beats.length} beat${beats.length === 1 ? '' : 's'}`];
  if (cast.length) stats.push(`${cast.length} cast`);
  if (lineCount) stats.push(`${lineCount} line${lineCount === 1 ? '' : 's'}`);
  const safeTitle = esc(title);
  const beatsLine = beats.length
    ? `<p class="rz-home-beats rz-muted" title="${esc(beats.join(' · '))}">Beats: ${esc(beats.slice(0, 4).join(' · '))}${beats.length > 4 ? ` +${beats.length - 4} more` : ''}</p>`
    : '';
  return `<li>
    <article class="rz-card rz-home-template-card" aria-labelledby="templateTitle-${index}">
      <div class="rz-card-head rz-home-card-head">
        <div class="rz-home-card-heading">
          <p class="rz-eyebrow">TV recipe</p>
          <h3 class="rz-card-title rz-home-card-title" id="templateTitle-${index}">${safeTitle}</h3>
        </div>
        <span class="rz-chip rz-home-template-kind">${esc(kind)}</span>
      </div>
      <div class="rz-card-body rz-home-card-body">
        <p class="rz-home-template-premise"${guidance ? ` title="${esc(guidance)}"` : ''}>${esc(guidance || 'Open TV Producer to shape this recipe into an episode.')}</p>
        <p class="rz-home-row-meta rz-muted">${esc(stats.join(' · '))}</p>
        ${beatsLine}
        <div class="rz-toolbar-group rz-home-card-actions rz-home-template-actions">
          <a class="rz-btn rz-btn-secondary rz-btn-sm" href="/produce.html" aria-label="Open TV Producer to create an episode from the ${safeTitle} recipe">Open TV Producer ${iconSvg('arrow-right', { size: 14 })}</a>
        </div>
      </div>
    </article>
  </li>`;
}

function renderTemplates() {
  const host = $id('templatesBody');
  if (!host) return;
  const src = sources.recipes;
  host.setAttribute('aria-busy', String(src.status === 'loading'));
  if (src.status === 'loading') { host.innerHTML = loadingHtml('Loading templates…'); return; }
  if (src.status === 'error' && !src.loaded) { host.innerHTML = errorHtml('Templates unavailable', src.error, 'recipes', 'templatesSection'); return; }

  const warnings = src.status === 'error' ? warningHtml('Templates could not be refreshed. Showing the last loaded recipes.', 'recipes', 'templatesSection') : '';
  const all = arr(src.items);
  const picked = pickRecipes(all).slice(0, TEMPLATE_LIMIT);
  if (!picked.length) {
    host.innerHTML = `${warnings}<div class="rz-empty-state rz-home-empty">
      <strong>No templates available</strong>
      <p class="rz-muted">TV Producer can still write an episode from a blank brief.</p>
      <div class="rz-toolbar rz-home-empty-actions"><a class="rz-btn rz-btn-primary" href="/produce.html">Open TV Producer</a></div>
    </div>`;
    return;
  }
  host.innerHTML = `${warnings}
    <ul class="rz-grid rz-grid-3 rz-home-template-grid" role="list">${picked.map(recipeCardHtml).join('')}</ul>
    <p class="rz-home-more rz-muted">Showing ${picked.length} of ${all.length} recipes. Open <a href="/produce.html">TV Producer</a> to create an episode from any recipe, or read the <a href="/docs/network.md" target="_blank" rel="noopener">operator guide</a>.</p>`;
}

// ------------------------------------------------------------------- Exports

function creativeExports() {
  const out = [];
  const seen = new Set();
  for (const view of allViews()) {
    for (const render of arr(view.detail?.renders)) {
      if (!isObj(render) || str(render.status).toLowerCase() !== 'done') continue;
      const renderId = str(render.id);
      if (!renderId || seen.has(`${view.id}:${renderId}`)) continue;
      seen.add(`${view.id}:${renderId}`);
      const fallback = `/api/creative/projects/${encodeURIComponent(view.id)}/media/${encodeURIComponent(renderId)}`;
      const href = safeApiUrl(render.url, fallback);
      const manifest = isObj(render.manifest) ? render.manifest : {};
      const options = isObj(render.options) ? render.options : {};
      const duration = num(manifest.duration) || (num(options.end) - num(options.start));
      out.push({
        source: 'creative',
        key: `${view.id}:${renderId}`,
        title: view.title,
        kindLabel: renderKindLabel(render.kind),
        preset: str(options.preset) || str(manifest.preset),
        duration: duration > 0 ? duration : 0,
        size: num(manifest.size),
        at: toMs(render.finishedAt) || toMs(render.createdAt),
        href,
        projectId: view.id,
      });
    }
  }
  return out;
}

function tvExports() {
  const out = [];
  const creativeJobIds = new Set();
  for (const view of allViews()) for (const render of arr(view.detail?.renders)) if (isObj(render) && str(render.rendererJobId)) creativeJobIds.add(str(render.rendererJobId));
  const stations = stationMap();
  const byEpisode = projectByEpisodeMap();
  for (const job of tvJobList()) {
    if (str(job.status).toLowerCase() !== 'done') continue;
    const id = str(job.id);
    if (!id || creativeJobIds.has(id)) continue;
    const station = stations.get(str(job.stationId)) || null;
    const matched = station ? null : byEpisode.get(str(job.episodeId)) || null;
    const title = str(job.title) || matched?.title || (str(job.episodeId) ? `Episode ${job.episodeId}` : 'Untitled render');
    const options = isObj(job.options) ? job.options : {};
    const manifest = isObj(job.manifest) ? job.manifest : {};
    const duration = (num(job.end) - num(job.start)) || num(manifest.duration);
    out.push({
      source: 'tv',
      key: `tv:${id}`,
      title,
      kindLabel: station ? 'TV export' : 'Preview render',
      preset: str(job.preset) || str(options.preset),
      duration: duration > 0 ? duration : 0,
      size: num(job.size) || num(manifest.size),
      at: toMs(job.updatedAt) || toMs(job.createdAt),
      href: `/api/tv/media/${encodeURIComponent(id)}`,
      projectId: matched?.id || '',
    });
  }
  return out;
}

function exportRowHtml(item) {
  const chips = [`<span class="rz-chip">${esc(item.kindLabel)}</span>`];
  if (item.preset) chips.push(`<span class="rz-chip">${esc(item.preset)}</span>`);
  if (item.duration) chips.push(`<span class="rz-chip">${esc(formatDuration(item.duration))}</span>`);
  if (item.size) chips.push(`<span class="rz-chip">${esc(formatBytes(item.size))}</span>`);
  const safeTitle = esc(item.title);
  const titleHtml = item.source === 'creative' && item.projectId
    ? `<a class="rz-home-title-link" href="${esc(linkFor('/create.html', { project: item.projectId }))}">${safeTitle}</a>`
    : safeTitle;
  return `<li class="rz-list-item rz-home-row rz-home-export-row">
    <div class="rz-home-row-main">
      <h3 class="rz-home-row-title">${titleHtml}</h3>
      <p class="rz-home-row-meta">${chips.join('')}${item.at ? `<span class="rz-muted">${timeHtml(item.at)}</span>` : ''}</p>
    </div>
    <div class="rz-toolbar-group rz-home-row-actions">
      <a class="rz-btn rz-btn-secondary rz-btn-sm" href="${esc(item.href)}" download aria-label="Download ${esc(item.kindLabel)} MP4: ${safeTitle}">${iconSvg('download', { size: 14 })} Download MP4</a>
    </div>
  </li>`;
}

function renderExports() {
  const host = $id('exportsBody');
  if (!host) return;
  const p = sources.projects, j = sources.jobs;
  host.setAttribute('aria-busy', String(p.status === 'loading' || (!j.loaded && j.status === 'loading')));
  if (p.status === 'loading') { host.innerHTML = loadingHtml('Loading recent exports…'); return; }
  if (p.status === 'error' && !p.loaded && j.status === 'error' && !j.loaded) {
    host.innerHTML = errorHtml('Recent exports unavailable', p.error || j.error, 'exports', 'exportsSection');
    return;
  }

  const warnings = [];
  if (p.status === 'error' && !p.loaded) warnings.push(warningHtml('Creative projects could not be loaded, so Director exports are missing.', 'creative', 'exportsSection'));
  else {
    if (p.status === 'error') warnings.push(warningHtml('Creative projects could not be refreshed. Showing the last loaded exports.', 'creative', 'exportsSection'));
    if (p.detailFailures > 0) warnings.push(warningHtml('Some project details could not be loaded, so their exports may be missing.', 'creative', 'exportsSection'));
  }
  if (j.status === 'error' && !j.loaded) warnings.push(warningHtml('TV render jobs could not be loaded, so TV exports are missing.', 'jobs', 'exportsSection'));
  else if (j.status === 'error') warnings.push(warningHtml('TV render jobs could not be refreshed. Showing the last loaded exports.', 'jobs', 'exportsSection'));

  const all = [...creativeExports(), ...tvExports()].sort((a, b) => b.at - a.at);
  if (!all.length) {
    if (j.status === 'loading' && !j.loaded) { host.innerHTML = loadingHtml('Loading recent exports…'); return; }
    host.innerHTML = `${warnings.join('')}<div class="rz-empty-state rz-home-empty">
      <strong>No finished exports yet</strong>
      <p class="rz-muted">Finished previews and exports from Create with Director and TV Producer will appear here with a download link.</p>
      <div class="rz-toolbar rz-home-empty-actions">
        <a class="rz-btn rz-btn-primary" href="/create.html">Create with Director</a>
        <a class="rz-btn rz-btn-secondary" href="/produce.html">Open TV Producer</a>
      </div>
    </div>`;
    return;
  }
  const shown = all.slice(0, EXPORT_LIMIT);
  host.innerHTML = `${warnings.join('')}
    <div class="rz-card rz-home-list-card"><ul class="rz-list rz-home-export-list" role="list">${shown.map(exportRowHtml).join('')}</ul></div>
    ${all.length > shown.length ? `<p class="rz-home-more rz-muted">Showing the latest ${shown.length} of ${all.length} finished exports.</p>` : ''}`;
}

// ------------------------------------------------------------------ Activity

function actorLabel(actor) {
  const key = str(actor);
  if (!key) return '';
  return ACTOR_LABELS[key] || humanize(key);
}

function describeOperation(op) {
  const type = str(op?.type);
  const id = str(op?.id);
  switch (type) {
    case 'episode.save': {
      const episode = episodeMap().get(id);
      return { kind: 'episode', text: `Saved episode “${episode?.title || id || 'unknown'}”` };
    }
    case 'station.save': {
      const station = stationMap().get(id);
      return { kind: 'station', text: `Saved station “${station?.name || id || 'unknown'}”` };
    }
    case 'station.take': {
      const episode = episodeMap().get(id);
      return { kind: 'station', text: episode ? `Took playout — “${episode.title}”` : `Took playout${id ? ` — ${id}` : ''}` };
    }
    case 'episode.remove':
      return { kind: 'episode', text: id ? `Removed episode “${id}”` : 'Removed an episode' };
    case 'branch.aired': {
      const station = stationMap().get(id);
      return { kind: 'branch', text: `Audience branch aired${station ? ` on “${station.name}”` : id ? ` on ${id}` : ''}` };
    }
    default:
      return { kind: 'other', text: `${humanize(type || 'network change')}${id ? ` · ${id}` : ''}` };
  }
}

function historyItemHtml(record) {
  const ops = arr(record?.operations).filter(isObj);
  const described = ops.map(describeOperation);
  const primary = described.slice(0, 2).map(item => item.text).join(' · ');
  const extra = described.length > 2 ? ` +${described.length - 2} more` : '';
  const full = described.map(item => item.text).join('; ');
  const kind = described[0]?.kind || 'other';
  const actor = actorLabel(record?.actor);
  const at = toMs(record?.at);
  const revision = record?.revision;
  const meta = [];
  if (actor) meta.push(`<span>${esc(actor)}</span>`);
  if (at) meta.push(timeHtml(at));
  if (revision !== undefined && revision !== null && revision !== '') meta.push(`<span class="rz-mono">rev ${esc(String(revision))}</span>`);
  return `<li class="rz-activity-item rz-home-history-item"${full ? ` title="${esc(full)}"` : ''}>
    <span class="rz-home-activity-dot" data-kind="${esc(kind)}" aria-hidden="true"></span>
    <div class="rz-home-activity-main">
      <strong class="rz-home-activity-text">${esc(primary || 'Network update')}${extra}</strong>
      <p class="rz-home-activity-meta rz-muted">${meta.length ? meta.join('<span aria-hidden="true"> · </span>') : 'Time not recorded'}</p>
    </div>
  </li>`;
}

function activeJobRowHtml(job) {
  const station = stationMap().get(str(job.stationId)) || null;
  const matched = station ? null : projectByEpisodeMap().get(str(job.episodeId)) || null;
  const title = str(job.title) || matched?.title || str(job.episodeId) || 'Untitled render';
  const status = str(job.status).toLowerCase();
  const meta = jobStatusMeta(status);
  const preset = str(job.preset) || str(job.options?.preset);
  const pct = Math.round(Math.max(0, Math.min(1, Number(job.progress) || 0)) * 100);
  const href = station || !matched ? '/network.html#production' : linkFor('/create.html', { project: matched.id });
  const actionLabel = station || !matched ? 'Open production' : 'Open project';
  const safeTitle = esc(title);
  return `<li class="rz-list-item rz-home-row rz-home-job-row">
    <div class="rz-home-row-main">
      <div class="rz-home-row-titleline">
        <h4 class="rz-home-row-title rz-home-job-title">${safeTitle}</h4>
        ${pillHtml(meta)}
      </div>
      <p class="rz-home-row-meta">
        <span class="rz-chip">${esc(station ? 'TV render' : 'Preview render')}</span>
        ${preset ? `<span class="rz-chip">${esc(preset)}</span>` : ''}
        <span class="rz-muted">${esc(status === 'running' ? `Rendering ${pct}%` : 'Waiting in queue')}</span>
      </p>
      ${progressHtml({ pct, total: 0 }, `Render progress for ${title}`)}
    </div>
    <div class="rz-toolbar-group rz-home-row-actions">
      <a class="rz-btn rz-btn-ghost rz-btn-sm" href="${esc(href)}" aria-label="${esc(actionLabel)}: ${safeTitle}">${esc(actionLabel)}</a>
    </div>
  </li>`;
}

function snapshotCardHtml() {
  const tv = sources.tv, jobs = sources.jobs;
  let body = '';
  if (tv.status === 'error' && !tv.loaded) {
    body = errorHtml('Network summary unavailable', tv.error, 'network', 'activitySection');
  } else if (tv.status === 'loading' || !tv.loaded) {
    body = loadingHtml('Loading network summary…');
  } else {
    const data = isObj(tv.data) ? tv.data : {};
    const stations = arr(data.stations).filter(isObj);
    const episodes = arr(data.episodes).filter(isObj);
    const enabled = stations.filter(station => station.enabled !== false).length;
    const kinds = new Map();
    for (const episode of episodes) {
      const kind = str(episode.kind) || 'other';
      kinds.set(kind, (kinds.get(kind) || 0) + 1);
    }
    const kindText = [...kinds.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([kind, count]) => `${kind} ${count}`).join(' · ');
    const active = activeTvJobs();
    const rows = [
      `<dt>Stations</dt><dd>${stations.length}<span class="rz-muted"> · ${enabled} enabled</span></dd>`,
      `<dt>Episodes</dt><dd>${episodes.length}${kinds.size ? `<span class="rz-muted"> · ${kinds.size} kind${kinds.size === 1 ? '' : 's'}${kindText ? `: ${esc(kindText)}` : ''}</span>` : ''}</dd>`,
    ];
    if (data.revision !== undefined && data.revision !== null) rows.push(`<dt>Network revision</dt><dd class="rz-mono">${esc(String(data.revision))}</dd>`);
    const branches = arr(data.branches).length;
    if (branches) rows.push(`<dt>Branch overlays</dt><dd>${branches}</dd>`);

    let jobsBlock = '';
    if (jobs.status === 'loading' && !jobs.loaded) {
      jobsBlock = '<p class="rz-muted rz-home-note">Checking active network jobs…</p>';
    } else if (jobs.status === 'error' && !jobs.loaded) {
      jobsBlock = warningHtml('Active jobs could not be loaded.', 'jobs', 'activitySection');
    } else if (active.length) {
      jobsBlock = `<div class="rz-home-subhead"><h4>Active jobs</h4><span class="rz-status-pill" data-tone="accent">${active.length} active</span></div><ul class="rz-list rz-home-jobs-list" role="list">${active.map(activeJobRowHtml).join('')}</ul>`;
    } else {
      jobsBlock = '<p class="rz-muted rz-home-note">No active network jobs right now.</p>';
    }
    const jobsNote = jobs.status === 'error' && jobs.loaded ? warningHtml('Active jobs could not be refreshed. Showing the last loaded jobs.', 'jobs', 'activitySection') : '';
    const tvWarning = tv.status === 'error' ? warningHtml('Network summary could not be refreshed. Showing the last loaded data.', 'network', 'activitySection') : '';
    body = `${tvWarning}<dl class="rz-kv rz-home-stats">${rows.join('')}</dl>${jobsBlock}${jobsNote}<p class="rz-muted rz-home-note">Stations air from their playlists and programming. Open Network for stations, production, live control, audience and operations.</p>`;
  }
  return `<div class="rz-card rz-home-activity-card">
    <div class="rz-card-head rz-home-card-head">
      <h3 class="rz-card-title">RizzTV network</h3>
      <div class="rz-toolbar-group rz-home-card-head-actions">
        <a class="rz-btn rz-btn-secondary rz-btn-sm" href="/network.html">Open Network</a>
        <a class="rz-btn rz-btn-ghost rz-btn-sm" href="/watch.html">Watch</a>
      </div>
    </div>
    <div class="rz-card-body rz-home-card-body">${body}</div>
  </div>`;
}

function historyCardHtml() {
  const hist = sources.history;
  let body = '';
  let metaText = '';
  if (hist.status === 'loading' && !hist.loaded) {
    body = loadingHtml('Loading activity history…');
  } else if (hist.status === 'error' && !hist.loaded) {
    body = errorHtml('Activity history unavailable', hist.error, 'network', 'activitySection');
  } else {
    const all = arr(hist.items).filter(isObj);
    const items = all.slice(0, HISTORY_LIMIT);
    const warning = hist.status === 'error' ? warningHtml('Activity history could not be refreshed. Showing the last loaded entries.', 'network', 'activitySection') : '';
    metaText = all.length ? `Latest ${items.length} of ${all.length}` : 'No changes yet';
    const list = items.length
      ? `<ol class="rz-activity-list rz-home-history" role="list">${items.map(historyItemHtml).join('')}</ol>`
      : `<div class="rz-empty-state rz-home-empty rz-home-empty-sm"><strong>No network changes recorded yet</strong><p class="rz-muted">Saves from Producer, Stage, Director, the Network workspace and audience decisions will appear here.</p></div>`;
    body = `${warning}${list}${all.length > items.length ? `<p class="rz-home-more rz-muted">Showing the latest ${items.length} of ${all.length} recorded changes.</p>` : ''}`;
  }
  return `<div class="rz-card rz-home-activity-card">
    <div class="rz-card-head rz-home-card-head">
      <h3 class="rz-card-title">Recent studio &amp; network activity</h3>
      ${metaText ? `<span class="rz-muted rz-home-card-meta">${esc(metaText)}</span>` : ''}
    </div>
    <div class="rz-card-body rz-home-card-body">${body}</div>
  </div>`;
}

function renderActivity() {
  const host = $id('activityBody');
  if (!host) return;
  const tv = sources.tv, hist = sources.history;
  host.setAttribute('aria-busy', String(tv.status === 'loading' || hist.status === 'loading'));
  if (tv.status === 'loading' && hist.status === 'loading') { host.innerHTML = loadingHtml('Loading network activity…'); return; }
  if (tv.status === 'error' && !tv.loaded && hist.status === 'error' && !hist.loaded) {
    host.innerHTML = errorHtml('Network activity unavailable', tv.error || hist.error, 'network', 'activitySection');
    return;
  }
  host.innerHTML = `<div class="rz-home-stack">${snapshotCardHtml()}${historyCardHtml()}</div>`;
}

// ------------------------------------------------------------- updated label

function renderUpdated() {
  const el = $id('homeUpdated');
  if (!el) return;
  const all = [sources.projects, sources.recipes, sources.tv, sources.history, sources.jobs];
  const stamps = all.map(src => src.updatedAt).filter(Boolean);
  const latest = stamps.length ? Math.max(...stamps) : 0;
  const busy = all.some(src => src.status === 'loading' || src.refreshing);
  const failed = all.some(src => src.status === 'error');
  let text = 'Loading…';
  if (busy) text = latest ? 'Refreshing…' : 'Loading…';
  else if (latest) text = `Updated ${relativeTime(latest)}`;
  else text = 'Not updated';
  el.textContent = text;
  el.dataset.errors = failed ? 'true' : 'false';
  el.title = latest
    ? `${failed ? 'Some sections could not be refreshed. ' : ''}Last successful update: ${fullTime(latest)}`
    : '';
}

function renderAll() {
  renderContinue();
  renderRecent();
  renderTemplates();
  renderExports();
  renderActivity();
  renderUpdated();
}

function renderCreativeSections() {
  renderContinue();
  renderRecent();
  renderExports();
  renderUpdated();
}

// ------------------------------------------------------------------- loaders

async function reloadProjects({ background = false } = {}) {
  const src = sources.projects;
  if (background && src.inFlight) return;
  const my = ++seq.projects;
  src.inFlight = true;
  if (!src.loaded) { src.status = 'loading'; src.error = ''; renderCreativeSections(); }
  else src.refreshing = true;
  try {
    const data = await fetchJson('/api/creative/projects');
    if (my !== seq.projects) return;
    const rawList = Array.isArray(data) ? data : (Array.isArray(data?.projects) ? data.projects : []);
    const items = rawList.filter(isObj).map(normalizeSummary).filter(item => item.id).sort((a, b) => b.updatedAt - a.updatedAt);
    const ids = pickDetailIds(items);
    let failures = 0;
    const results = await Promise.all(ids.map(async (id) => {
      try { return { id, raw: await fetchJson(`/api/creative/projects/${encodeURIComponent(id)}`) }; }
      catch { return { id, raw: null }; }
    }));
    if (my !== seq.projects) return;
    for (const result of results) {
      const detail = unwrapDetail(result.raw);
      if (detail) src.details.set(result.id, detail);
      else { failures += 1; if (!src.details.has(result.id)) src.details.set(result.id, null); }
    }
    const keep = new Set(items.map(item => item.id));
    for (const key of [...src.details.keys()]) if (!keep.has(key)) src.details.delete(key);
    src.items = items;
    src.detailFailures = failures;
    src.status = 'ok';
    src.loaded = true;
    src.error = '';
    src.updatedAt = Date.now();
  } catch (error) {
    if (my !== seq.projects) return;
    src.status = 'error';
    src.error = friendlyError(error);
  } finally {
    if (my === seq.projects) {
      src.inFlight = false;
      src.refreshing = false;
      renderCreativeSections();
      schedulePoll();
    }
  }
}

async function reloadJobs({ background = false } = {}) {
  const src = sources.jobs;
  if (background && src.inFlight) return;
  const my = ++seq.jobs;
  src.inFlight = true;
  if (!src.loaded) { src.status = 'loading'; src.error = ''; renderContinue(); renderExports(); renderActivity(); renderUpdated(); }
  else src.refreshing = true;
  try {
    const data = await fetchJson('/api/tv/jobs');
    if (my !== seq.jobs) return;
    const list = Array.isArray(data) ? data : (Array.isArray(data?.jobs) ? data.jobs : []);
    src.items = list.filter(isObj);
    src.status = 'ok';
    src.loaded = true;
    src.error = '';
    src.updatedAt = Date.now();
  } catch (error) {
    if (my !== seq.jobs) return;
    src.status = 'error';
    src.error = friendlyError(error);
  } finally {
    if (my === seq.jobs) {
      src.inFlight = false;
      src.refreshing = false;
      renderContinue();
      renderExports();
      renderActivity();
      renderUpdated();
      schedulePoll();
    }
  }
}

async function reloadRecipes({ background = false } = {}) {
  const src = sources.recipes;
  if (background && src.inFlight) return;
  const my = ++seq.recipes;
  src.inFlight = true;
  if (!src.loaded) { src.status = 'loading'; src.error = ''; renderTemplates(); renderUpdated(); }
  else src.refreshing = true;
  try {
    const data = await fetchJson('/api/recipes');
    if (my !== seq.recipes) return;
    const list = Array.isArray(data) ? data : (Array.isArray(data?.recipes) ? data.recipes : []);
    src.items = list.filter(isObj);
    src.status = 'ok';
    src.loaded = true;
    src.error = '';
    src.updatedAt = Date.now();
  } catch (error) {
    if (my !== seq.recipes) return;
    src.status = 'error';
    src.error = friendlyError(error);
  } finally {
    if (my === seq.recipes) {
      src.inFlight = false;
      src.refreshing = false;
      renderTemplates();
      renderUpdated();
    }
  }
}

async function reloadNetwork({ background = false } = {}) {
  const tv = sources.tv, hist = sources.history;
  if (background && (tv.inFlight || hist.inFlight)) return;
  const my = ++seq.network;
  tv.inFlight = true;
  hist.inFlight = true;
  if (!tv.loaded) { tv.status = 'loading'; tv.error = ''; }
  if (!hist.loaded) { hist.status = 'loading'; hist.error = ''; }
  if (!tv.loaded || !hist.loaded) renderActivity(); else { tv.refreshing = true; hist.refreshing = true; renderUpdated(); }
  try {
    const [tvRes, histRes] = await Promise.allSettled([fetchJson('/api/tv'), fetchJson('/api/tv/history')]);
    if (my !== seq.network) return;
    if (tvRes.status === 'fulfilled' && isObj(tvRes.value)) {
      tv.data = tvRes.value;
      tv.status = 'ok';
      tv.loaded = true;
      tv.error = '';
      tv.updatedAt = Date.now();
    } else {
      tv.status = 'error';
      tv.error = friendlyError(tvRes.status === 'rejected' ? tvRes.reason : new Error('The network response was not readable.'));
    }
    if (histRes.status === 'fulfilled') {
      const list = Array.isArray(histRes.value) ? histRes.value : (Array.isArray(histRes.value?.history) ? histRes.value.history : null);
      if (list) {
        hist.items = list.filter(isObj);
        hist.status = 'ok';
        hist.loaded = true;
        hist.error = '';
        hist.updatedAt = Date.now();
      } else {
        hist.status = 'error';
        hist.error = 'The activity history response was not readable.';
      }
    } else {
      hist.status = 'error';
      hist.error = friendlyError(histRes.reason);
    }
  } finally {
    if (my === seq.network) {
      tv.inFlight = false;
      hist.inFlight = false;
      tv.refreshing = false;
      hist.refreshing = false;
      renderActivity();
      renderUpdated();
      schedulePoll();
    }
  }
}

async function loadAll({ background = false } = {}) {
  state.started = true;
  await Promise.allSettled([
    reloadProjects({ background }),
    reloadRecipes({ background }),
    reloadNetwork({ background }),
    reloadJobs({ background }),
  ]);
  state.lastUpdated = Date.now();
  renderUpdated();
  schedulePoll();
}

// -------------------------------------------------------------- polling / ui

function hasActiveWork() {
  if (sources.jobs.items.some(job => ACTIVE_JOB_STATUSES.has(str(job.status).toLowerCase()))) return true;
  if (sources.projects.loaded) {
    for (const item of sources.projects.items) {
      if (str(item.status).toLowerCase() === 'running') return true;
      const detail = sources.projects.details.get(item.id);
      if (!detail) continue;
      if (ACTIVE_JOB_STATUSES.has(str(detail.job?.status).toLowerCase())) return true;
      if (arr(detail.renders).some(render => isObj(render) && ACTIVE_JOB_STATUSES.has(str(render.status).toLowerCase()))) return true;
    }
  }
  return false;
}

function schedulePoll() {
  clearTimeout(pollTimer);
  pollTimer = 0;
  if (!hasActiveWork() || document.hidden) return;
  pollTimer = setTimeout(async () => {
    pollTimer = 0;
    if (document.hidden) return;
    await Promise.allSettled([
      reloadProjects({ background: true }),
      reloadJobs({ background: true }),
      reloadNetwork({ background: true }),
    ]);
  }, POLL_MS);
}

function announce(message) {
  const el = $id('homeAnnouncer');
  if (!el) return;
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => {
    el.textContent = '';
    el.textContent = message;
  }, 60);
}

const RETRIES = {
  creative: () => reloadProjects(),
  recipes: () => reloadRecipes(),
  jobs: () => reloadJobs(),
  network: () => reloadNetwork(),
  continue: () => Promise.allSettled([reloadProjects(), reloadJobs()]),
  exports: () => Promise.allSettled([reloadProjects(), reloadJobs()]),
  all: () => loadAll(),
};

async function onRetryClick(event) {
  const target = event.target instanceof Element ? event.target.closest('[data-retry]') : null;
  if (!target) return;
  event.preventDefault();
  const kind = target.dataset.retry || '';
  const run = RETRIES[kind];
  if (!run) return;
  const sectionId = target.dataset.section || '';
  target.disabled = true;
  target.setAttribute('aria-busy', 'true');
  try { await run(); } catch { /* individual sections render their own errors */ }
  const section = sectionId ? document.getElementById(sectionId) : null;
  const heading = section ? section.querySelector('h2') : null;
  if (heading) {
    try { heading.focus({ preventScroll: false }); } catch { heading.focus(); }
  }
  announce('Reload finished.');
}

async function manualRefresh() {
  const btn = $id('homeRefresh');
  if (!btn || btn.dataset.busy === 'true') return;
  const main = document.querySelector('main');
  // aria-disabled keeps keyboard focus on the button while the refresh runs.
  btn.dataset.busy = 'true';
  btn.setAttribute('aria-disabled', 'true');
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'Refreshing…';
  main?.setAttribute('aria-busy', 'true');
  try {
    await loadAll();
    announce('Home refreshed.');
  } finally {
    delete btn.dataset.busy;
    btn.removeAttribute('aria-disabled');
    btn.removeAttribute('aria-busy');
    btn.textContent = 'Refresh';
    main?.removeAttribute('aria-busy');
  }
}

function onVisibilityChange() {
  if (document.hidden) { clearTimeout(pollTimer); pollTimer = 0; return; }
  if (!state.lastUpdated || Date.now() - state.lastUpdated > 20000) loadAll({ background: true }).catch(() => {});
  else schedulePoll();
}

function init() {
  renderAll();
  $id('homeRefresh')?.addEventListener('click', manualRefresh);
  document.addEventListener('click', onRetryClick);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('rz:shell-ready', () => { renderAll(); });
  window.addEventListener('rz:director-updated', () => {
    clearTimeout(directorTimer);
    directorTimer = setTimeout(() => { loadAll({ background: true }).catch(() => {}); }, 400);
  });
  window.addEventListener('online', () => { loadAll({ background: true }).catch(() => {}); });
  setInterval(() => { if (!document.hidden) renderUpdated(); }, 30000);
  loadAll().then(() => { announce('Home data loaded.'); }).catch(() => {});
}

init();
