// Shared operator application shell for RizzTV Studio.
// Additive multi-page integration: prepends one consistent bar and a persistent
// Director drawer without replacing existing page controls or IDs.

import {
  NAV_REGISTRY, WORKSPACE_RAIL, navItemForPath, readContextFromUrl,
  normalizeContext, createContextStore, browserStorage, readStoredContext, restoreCursor,
  readLayoutPreference, writeLayoutPreference, buildContextUrl, buildContextQuery,
  workspaceTarget, resolveProjectForContext, resolveWorkspaceTarget, STORAGE_KEY,
} from './unification-context.mjs';
import { iconSvg } from './unification-icons.mjs';

const SHELL_VERSION = 1;
const EPISODE_TOOLS = new Set(['/produce.html', '/stage.html', '/motion.html', '/choreography.html', '/coverage.html', '/timeline.html', '/library.html', '/director.html', '/control.html', '/network.html', '/publish.html', '/ops.html']);
const SKIP_SHELL = typeof document === 'undefined' || typeof window === 'undefined';

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function pageInfo(pathname = typeof location !== 'undefined' ? location.pathname : '/') {
  const clean = pathname === '/' ? '/index.html' : pathname;
  const nav = navItemForPath(clean);
  const page = nav ? nav.id : clean.replace(/^\//, '').replace(/\.html$/, '');
  return { path: clean, page, nav };
}

function defaultWorkspace(pathname) {
  if (pathname === '/create.html') return 'story';
  if (pathname === '/stage.html') return 'stage';
  if (pathname === '/motion.html' || pathname === '/choreography.html') return 'animate';
  if (pathname === '/coverage.html' || pathname === '/control.html') return 'camera';
  if (pathname === '/timeline.html') return 'timeline';
  if (pathname === '/publish.html') return 'publish';
  return '';
}

function extraQueryParams(search = '') {
  const reserved = new Set(['project', 'episodeId', 'stationId', 'world', 'sceneId', 'workspace', 'rangeStart', 'rangeEnd', 't', 'return']);
  const out = {};
  const params = new URLSearchParams(search);
  for (const [key, value] of params) if (!reserved.has(key)) out[key] = value;
  return out;
}

async function fetchJson(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
      signal: options.signal || controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = new Error(data.error || `HTTP ${res.status}`);
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  } finally { clearTimeout(timer); }
}

function unwrapProject(data) {
  return data?.project || data;
}

function initShell() {
  if (SKIP_SHELL || window.__RZ_SHELL__) return window.__RZ_SHELL__;
  const info = pageInfo(location.pathname);
  if (document.body?.dataset?.rzNoShell === 'true' || info.path === '/watch.html') return null;

  // Ensure the single design-system stylesheet is present even if a page only
  // opted into the shell script.
  if (!document.querySelector('link[rel="stylesheet"][href="/unification.css"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/unification.css';
    document.head.prepend(link);
  }

  const storage = browserStorage();
  const urlContext = readContextFromUrl(location.search);
  const hasExplicitIdentity = urlContext.explicit.some(k => ['creativeProjectId', 'episodeId', 'stationId', 'universeWorld'].includes(k));
  const stored = hasExplicitIdentity ? {} : readStoredContext(storage);
  const initial = normalizeContext({
    ...stored, ...restoreCursor(storage, { ...stored, ...urlContext.patch }), ...urlContext.patch,
    page: info.page,
    workspace: defaultWorkspace(location.pathname) || urlContext.patch.workspace || stored.workspace,
  });
  const layout = readLayoutPreference(storage, { directorWidth: 420 });

  let data = { projects: [], episodes: [], stations: [], status: null, jobs: [], loadedAt: 0 };
  let jobsLoading = false;
  let saveState = { state: 'saved', label: 'All changes saved' };
  let shellContextEls = {};
  let menuOpen = false;
  let jobsOpen = false;
  let director = { open: false, project: null, projectId: '', loading: false, sending: false, error: '', polling: 0, loadedAt: 0 };

  const store = createContextStore({
    initial,
    explicit: urlContext.explicit,
    storage,
    persist: true,
    onChange: (ctx, detail) => {
      updateShellContext();
      if (detail?.source !== 'init') syncUrl(ctx, detail);
      if (detail?.source === 'url') window.dispatchEvent(new CustomEvent('rz:urlchange', { detail: { context: ctx } }));
      window.dispatchEvent(new CustomEvent('rz:contextchange', { detail: { context: ctx, changed: detail?.changed || [] } }));
      if (director.open && !director.sending) refreshDirectorHeader();
    },
  });

  // ---------------------------------------------------------------- markup
  const header = document.createElement('header');
  header.id = 'rz-shell';
  header.className = 'rz-shell';
  header.setAttribute('role', 'banner');
  const primaryNav = NAV_REGISTRY.filter(item => item.primary);
  header.innerHTML = `
    <a class="rz-skip" href="#rz-main-target">Skip to workspace</a>
    <div class="rz-shell-inner">
      <a class="rz-brand" href="/home.html" aria-label="RizzTV Studio home">
        <span class="rz-brand-mark" aria-hidden="true">RZ</span>
        <span class="rz-brand-text">RizzTV <b>Studio</b></span>
      </a>
      <button type="button" class="rz-icon-btn rz-nav-toggle" id="rz-nav-toggle" aria-label="Open navigation" aria-expanded="false" aria-controls="rz-primary-nav">${iconSvg('menu')}</button>
      <nav class="rz-primary-nav" id="rz-primary-nav" aria-label="Primary navigation">
        ${primaryNav.map(item => `<a class="rz-nav-link" data-nav="${item.id}" href="${item.path}" title="${safeText(item.description)}">${iconSvg(item.icon)}<span>${safeText(item.label)}</span></a>`).join('')}
      </nav>
      <div class="rz-shell-right">
        <button type="button" class="rz-project-btn" id="rz-project-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="rz-project-menu" title="Switch project or episode">
          <span class="rz-project-eyebrow" id="rz-project-eyebrow">Workspace</span>
          <span class="rz-project-name" id="rz-project-name">RizzTV Studio</span>
          ${iconSvg('chevron-down', { size: 14 })}
        </button>
        <span class="rz-save-status" id="rz-save-status" data-state="saved" role="status" aria-live="polite"><span class="rz-status-dot" aria-hidden="true"></span><span id="rz-save-label">All changes saved</span></span>
        <button type="button" class="rz-icon-btn rz-jobs-btn" id="rz-jobs-btn" aria-label="Background jobs" aria-haspopup="true" aria-expanded="false" title="Background jobs">${iconSvg('activity')}<span class="rz-badge" id="rz-jobs-badge" hidden>0</span></button>
        <button type="button" class="rz-btn rz-btn-primary rz-director-btn" id="rz-director-btn" title="Open the persistent Director">${iconSvg('spark', { size: 16 })}<span>Director</span></button>
        <a class="rz-btn rz-btn-secondary rz-watch-link" id="rz-watch-link" href="/watch.html">${iconSvg('play', { size: 15 })}<span>Watch</span></a>
        <button type="button" class="rz-icon-btn rz-help-btn" id="rz-help-btn" aria-label="Help and keyboard shortcuts" title="Help and keyboard shortcuts">${iconSvg('help')}</button>
      </div>
    </div>
    <div class="rz-popover rz-project-menu" id="rz-project-menu" role="menu" aria-label="Switch project or episode" hidden></div>
    <div class="rz-popover rz-jobs-menu" id="rz-jobs-menu" role="status" aria-live="polite" hidden></div>
  `;
  document.body.insertAdjacentElement('afterbegin', header);
  document.body.classList.add('rz-has-shell');
  document.body.dataset.rzPage = info.page;

  // Skip-link target: do not rename an existing main id.
  const main = document.querySelector('main, [role="main"], .workspace, .app') || document.body.firstElementChild;
  if (main && !document.getElementById('rz-main-target')) {
    const target = document.getElementById('rz-main') || main.querySelector?.('main') || main;
    if (target && !target.id) target.id = 'rz-main-target';
  }

  // Active primary nav + workspace links.
  const activeNav = info.nav?.id || '';
  header.querySelectorAll('.rz-nav-link').forEach(link => {
    if (link.dataset.nav === activeNav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    link.addEventListener('click', event => {
      // Let the store regenerate stable context-aware hrefs immediately before navigation.
      link.href = store.link(link.getAttribute('href'));
      if (link.dataset.nav === activeNav && location.pathname === link.pathname) {
        event.preventDefault();
        chatFocusOrRefresh();
      }
    });
  });

  // Global surfaces appended to body.
  const scrim = document.createElement('div');
  scrim.className = 'rz-scrim'; scrim.id = 'rz-scrim'; scrim.hidden = true;
  document.body.append(scrim);

  const drawer = document.createElement('aside');
  drawer.className = 'rz-drawer'; drawer.id = 'rz-director-drawer';
  drawer.setAttribute('aria-label', 'Director conversation'); drawer.hidden = true;
  drawer.innerHTML = `
    <header class="rz-drawer-head">
      <div>
        <div class="rz-eyebrow">Persistent Director</div>
        <h2 class="rz-drawer-title" id="rz-director-title">Director</h2>
      </div>
      <div class="rz-toolbar-group">
        <button type="button" class="rz-icon-btn" id="rz-director-close" aria-label="Close Director" title="Close">${iconSvg('x')}</button>
      </div>
    </header>
    <div class="rz-context-banner" id="rz-director-context"></div>
    <div class="rz-drawer-body">
      <div class="rz-drawer-messages" id="rz-director-messages" role="log" aria-live="polite" aria-label="Conversation with Director"></div>
    </div>
    <form class="rz-drawer-composer" id="rz-director-form">
      <label class="rz-sr-only" for="rz-director-input">Message to Director</label>
      <textarea class="rz-textarea" id="rz-director-input" rows="3" maxlength="4000" placeholder="Ask for a change to this production…"></textarea>
      <div class="rz-drawer-composer-row">
        <span class="rz-muted" id="rz-director-hint">Uses the same conversation as Create with Director.</span>
        <button type="submit" class="rz-btn rz-btn-primary" id="rz-director-send">Send</button>
      </div>
    </form>
  `;
  document.body.append(drawer);

  const toasts = document.createElement('div');
  toasts.className = 'rz-toasts'; toasts.id = 'rz-toasts'; toasts.setAttribute('role', 'status'); toasts.setAttribute('aria-live', 'polite');
  document.body.append(toasts);

  const helpDialog = document.createElement('dialog');
  helpDialog.className = 'rz-dialog'; helpDialog.id = 'rz-shortcuts-dialog';
  helpDialog.setAttribute('aria-labelledby', 'rz-shortcuts-title');
  helpDialog.innerHTML = `
    <div class="rz-dialog-head">
      <h2 id="rz-shortcuts-title">Help &amp; keyboard shortcuts</h2>
      <button type="button" class="rz-icon-btn" data-rz-close-dialog aria-label="Close help">${iconSvg('x')}</button>
    </div>
    <div class="rz-dialog-body rz-command-list">
      <p><strong>RizzTV Studio</strong> keeps your project, episode and conversation available while you move between Story, Stage, Animate, Camera, Sound, Graphics, Timeline, Publish and the Network.</p>
      <table class="rz-table"><thead><tr><th>Shortcut</th><th>Action</th></tr></thead><tbody>
        <tr><td><kbd>Alt</kbd> + <kbd>1</kbd>…<kbd>8</kbd></td><td>Go to Home, Create, Library, Universe, Network, Settings, Live, Graphics</td></tr>
        <tr><td><kbd>Alt</kbd> + <kbd>D</kbd></td><td>Focus the persistent Director (opens drawer on supporting pages)</td></tr>
        <tr><td><kbd>Alt</kbd> + <kbd>P</kbd></td><td>Open Publish for the active production</td></tr>
        <tr><td><kbd>?</kbd></td><td>Open this help dialog</td></tr>
        <tr><td><kbd>Esc</kbd></td><td>Close menus, drawers and dialogs</td></tr>
      </tbody></table>
      <p class="rz-muted">Voice synthesis stays disabled. Rendering/export requires FFmpeg and the optional canvas package. Configure a model or use the labelled built-in demo writer in Settings or Create.</p>
      <div class="rz-toolbar"><a class="rz-btn rz-btn-secondary" href="/component-reference.html">Design system reference</a><a class="rz-btn rz-btn-secondary" href="/docs/network.md" target="_blank" rel="noopener">Operator guide</a></div>
    </div>
    <div class="rz-dialog-foot"><button type="button" class="rz-btn rz-btn-primary" data-rz-close-dialog>Close</button></div>
  `;
  document.body.append(helpDialog);
  helpDialog.addEventListener('click', event => {
    if (event.target === helpDialog || event.target.closest('[data-rz-close-dialog]')) helpDialog.close();
  });

  // ------------------------------------------------------------ shell state
  shellContextEls = {
    projectBtn: document.getElementById('rz-project-btn'),
    projectMenu: document.getElementById('rz-project-menu'),
    projectEyebrow: document.getElementById('rz-project-eyebrow'),
    projectName: document.getElementById('rz-project-name'),
    saveStatus: document.getElementById('rz-save-status'),
    saveLabel: document.getElementById('rz-save-label'),
    jobsBtn: document.getElementById('rz-jobs-btn'),
    jobsBadge: document.getElementById('rz-jobs-badge'),
    jobsMenu: document.getElementById('rz-jobs-menu'),
    navToggle: document.getElementById('rz-nav-toggle'),
    directorBtn: document.getElementById('rz-director-btn'),
    directorInput: document.getElementById('rz-director-input'),
    directorForm: document.getElementById('rz-director-form'),
    directorMessages: document.getElementById('rz-director-messages'),
    directorContext: document.getElementById('rz-director-context'),
    directorTitle: document.getElementById('rz-director-title'),
    directorSend: document.getElementById('rz-director-send'),
    directorHint: document.getElementById('rz-director-hint'),
    helpBtn: document.getElementById('rz-help-btn'),
    watchLink: document.getElementById('rz-watch-link'),
  };

  function renderContextLinks() {
    const ctx = store.get();
    const current = info.path;
    const here = `${location.pathname}${location.search}`;
    header.querySelectorAll('.rz-nav-link').forEach(link => {
      const item = primaryNav.find(n => n.id === link.dataset.nav);
      if (!item) return;
      let opts;
      if (item.id === 'create' && ctx.returnTo) opts = { extra: { return: ctx.returnTo } };
      else if (item.id === 'library' && info.page !== 'library' && (ctx.creativeProjectId || ctx.episodeId)) opts = { extra: { return: here } };
      link.href = store.link(item.path, opts);
    });
    const watch = shellContextEls.watchLink;
    if (watch) {
      const target = ctx.stationId ? store.link('/watch.html') : '/watch.html';
      watch.href = target;
    }
    // Keep workspace return context on pages that expose back-links.
    let returnLink = document.getElementById('rz-return-link');
    if (ctx.returnTo && ctx.returnTo !== current && current !== '/home.html' && current !== '/create.html') {
      if (!returnLink) {
        returnLink = document.createElement('a');
        returnLink.id = 'rz-return-link';
        returnLink.className = 'rz-return-link';
        returnLink.innerHTML = `${iconSvg('arrow-left', { size: 14 })}<span>Back to previous workspace</span>`;
        header.querySelector('.rz-shell-inner')?.insertBefore(returnLink, header.querySelector('.rz-primary-nav'));
      }
      try {
        const ret = new URL(ctx.returnTo, location.origin);
        if (ret.origin === location.origin) {
          returnLink.href = store.link(ret.pathname, { extra: Object.fromEntries(ret.searchParams) });
          returnLink.hidden = false;
        } else returnLink.hidden = true;
      } catch { returnLink.hidden = true; }
    } else if (returnLink) returnLink.hidden = true;
  }

  function updateShellContext() {
    const ctx = store.get();
    const project = data.projects.find(p => p.id === ctx.creativeProjectId);
    const episode = data.episodes.find(e => e.id === ctx.episodeId)
      || (project && project.episodeId && project.episodeId === ctx.episodeId
        ? { id: ctx.episodeId, title: project.episodeTitle || project.title } : null);
    const station = data.stations.find(s => s.id === ctx.stationId);
    let eyebrow = info.nav?.label || 'Workspace';
    let title = info.nav?.label || 'RizzTV Studio';
    if (episode) {
      eyebrow = ctx.creativeProjectId ? 'Episode' : 'Network episode';
      title = episode.title || episode.id;
    } else if (project) {
      eyebrow = 'Creative project';
      title = project.title || 'Untitled production';
    } else if (ctx.creativeProjectId) {
      eyebrow = 'Creative project'; title = ctx.creativeProjectId;
    } else if (ctx.episodeId) {
      eyebrow = 'Network episode'; title = ctx.episodeId;
    } else if (ctx.stationId && station) {
      eyebrow = 'Station'; title = station.name || station.id;
    } else if (ctx.universeWorld) {
      eyebrow = 'World'; title = ctx.universeWorld;
    }
    if (shellContextEls.projectEyebrow) shellContextEls.projectEyebrow.textContent = eyebrow;
    if (shellContextEls.projectName) {
      shellContextEls.projectName.textContent = title;
      shellContextEls.projectBtn.title = `${eyebrow}: ${title} — switch project or episode`;
    }
    // Reflect the workspace rail state when the shell is used on a creative tool.
    renderContextLinks();
    if (director.open) refreshDirectorHeader();
  }

  function updateSaveState(next = saveState) {
    saveState = { state: ['saved', 'saving', 'dirty', 'error'].includes(next.state) ? next.state : 'saved', label: String(next.label || next.message || '') };
    if (!saveState.label) saveState.label = ({ saved: 'All changes saved', saving: 'Saving…', dirty: 'Unsaved changes', error: 'Save failed' })[saveState.state];
    const el = shellContextEls.saveStatus;
    if (!el) return;
    el.dataset.state = saveState.state;
    shellContextEls.saveLabel.textContent = saveState.label;
    el.title = saveState.label;
  }

  function syncUrl(ctx, detail) {
    if (!detail || detail.source === 'init') return;
    try {
      const url = new URL(location.href);
      const existing = new URLSearchParams(url.search);
      for (const key of ['project', 'episodeId', 'stationId', 'world', 'sceneId', 'workspace', 'rangeStart', 'rangeEnd', 't', 'return']) existing.delete(key);
      const generated = new URLSearchParams(buildContextQuery(ctx, { include: ['creativeProjectId', 'episodeId', 'stationId', 'universeWorld', 'sceneId', 'workspace', 'timeRange', 'playhead', 'returnTo'] }));
      for (const [key, value] of generated) existing.set(key, value);
      url.search = existing.toString();
      history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
    } catch { /* URL sync is convenience; state remains authoritative */ }
  }

  // ------------------------------------------------------------- data load
  async function refreshData() {
    const requests = [
      fetchJson('/api/creative/projects').catch(() => null),
      fetchJson('/api/tv').catch(() => null),
      fetchJson('/api/creative/status').catch(() => null),
    ];
    const [creative, tv, status] = await Promise.all(requests);
    if (creative) data.projects = Array.isArray(creative.projects) ? creative.projects : (Array.isArray(creative) ? creative : []);
    if (tv && Array.isArray(tv.episodes)) {
      data.episodes = tv.episodes;
      data.stations = Array.isArray(tv.stations) ? tv.stations : [];
      data.networkRevision = tv.revision;
    }
    if (status) data.status = status;
    data.loadedAt = Date.now();
    updateShellContext();
    return data;
  }

  async function refreshJobs() {
    if (jobsLoading) return;
    jobsLoading = true;
    try {
      const [creative, tvJobs] = await Promise.all([
        fetchJson('/api/creative/projects').catch(() => null),
        fetchJson('/api/tv/jobs').catch(() => null),
      ]);
      if (creative) {
        data.projects = Array.isArray(creative.projects) ? creative.projects : data.projects;
        // Creative jobs/renders are summarized in each project record.
      }
      const jobs = [];
      for (const p of data.projects) {
        const active = ['queued', 'running', 'awaiting_checkpoint'].includes(p.status) || ['queued', 'running', 'awaiting_input'].includes(p.job?.status);
        if (active) jobs.push({ id: p.id, kind: 'Director', label: p.title || p.id, status: p.job?.status || p.status, href: `/create.html?project=${encodeURIComponent(p.id)}` });
        const renders = Array.isArray(p.renders) ? p.renders : [];
        for (const r of renders) if (['queued', 'running'].includes(r.status)) jobs.push({ id: `${p.id}:${r.id}`, kind: 'Export', label: `${p.title || p.id} · ${r.kind || 'render'}`, status: r.status, href: `/create.html?project=${encodeURIComponent(p.id)}` });
      }
      const tvList = Array.isArray(tvJobs) ? tvJobs : (tvJobs?.jobs || []);
      for (const j of tvList) if (['queued', 'running'].includes(j.status)) jobs.push({ id: j.id, kind: 'TV render', label: j.episodeTitle || j.id, status: j.status, href: '/network.html#production' });
      data.jobs = jobs;
      updateShellContext();
      renderJobs();
    } finally { jobsLoading = false; }
  }

  function renderJobs() {
    const count = data.jobs.length;
    const badge = shellContextEls.jobsBadge;
    if (badge) { badge.hidden = count === 0; badge.textContent = String(Math.min(count, 99)); }
    const btn = shellContextEls.jobsBtn;
    if (btn) btn.setAttribute('aria-label', count ? `Background jobs: ${count} active` : 'Background jobs: none active');
    if (jobsOpen) renderJobsMenu();
  }

  function renderJobsMenu() {
    const menu = shellContextEls.jobsMenu;
    if (!menu) return;
    if (!data.jobs.length) {
      menu.innerHTML = `<div class="rz-popover-head">Background jobs</div><div class="rz-empty-state rz-popover-empty"><strong>No active jobs</strong><span class="rz-muted">Director productions, renders and TV exports will appear here.</span></div>`;
      return;
    }
    menu.innerHTML = `<div class="rz-popover-head">Background jobs <span class="rz-status-pill" data-tone="accent">${data.jobs.length} active</span></div>
      <div class="rz-list">${data.jobs.map(job => `<a class="rz-list-item" href="${safeText(job.href)}"><span><strong>${safeText(job.label)}</strong><span class="rz-muted">${safeText(job.kind)}</span></span><span class="rz-status-pill" data-tone="${job.status === 'running' ? 'accent' : 'warning'}">${safeText(job.status)}</span></a>`).join('')}</div>`;
  }

  // --------------------------------------------------------- project menu
  function closeMenus() {
    menuOpen = false; jobsOpen = false;
    if (shellContextEls.projectMenu) shellContextEls.projectMenu.hidden = true;
    if (shellContextEls.jobsMenu) shellContextEls.jobsMenu.hidden = true;
    shellContextEls.projectBtn?.setAttribute('aria-expanded', 'false');
    shellContextEls.jobsBtn?.setAttribute('aria-expanded', 'false');
  }

  function navigateTo(path) {
    closeMenus();
    location.assign(path);
  }

  function currentExtra() { return extraQueryParams(location.search); }

  async function renderProjectMenu() {
    const menu = shellContextEls.projectMenu;
    if (!menu) return;
    menu.innerHTML = `<div class="rz-popover-head"><span>Switch project</span><span class="rz-muted">${data.projects.length} creative · ${data.episodes.length} network</span></div>
      <div class="rz-menu-search"><label class="rz-sr-only" for="rz-project-search">Search projects and episodes</label><input class="rz-input rz-search" id="rz-project-search" type="search" placeholder="Search projects and episodes…"></div>
      <div class="rz-project-menu-scroll" id="rz-project-menu-list"><div class="rz-loading">Loading projects…</div></div>
      <div class="rz-popover-foot"><a class="rz-btn rz-btn-secondary rz-btn-sm" href="${store.link('/create.html')}">${iconSvg('plus', { size: 14 })} New with Director</a><a class="rz-btn rz-btn-ghost rz-btn-sm" href="${store.link('/home.html')}">Home</a><a class="rz-btn rz-btn-ghost rz-btn-sm" href="/produce.html">TV Producer</a></div>`;
    if (!data.loadedAt) await refreshData();
    const list = menu.querySelector('#rz-project-menu-list');
    const search = menu.querySelector('#rz-project-search');
    const render = (query = '') => {
      const q = query.trim().toLowerCase();
      const ctx = store.get();
      const matches = (text) => !q || String(text || '').toLowerCase().includes(q);
      const projects = data.projects.filter(p => matches(p.title) || matches(p.id) || matches(p.brief || ''));
      const episodes = data.episodes.filter(e => matches(e.title) || matches(e.id) || matches((e.cast || []).join(' '))).slice(0, 60);
      const parts = [];
      if (projects.length) {
        parts.push(`<div class="rz-menu-label">Creative projects</div>`);
        for (const p of projects.slice(0, 30)) {
          const active = p.id === ctx.creativeProjectId;
          parts.push(`<button type="button" class="rz-menu-item ${active ? 'active' : ''}" role="menuitem" data-project-id="${safeText(p.id)}" data-episode-id="${safeText(p.episodeId || '')}">
            <span class="rz-menu-item-main">${iconSvg('spark', { size: 15 })}<span><strong>${safeText(p.title || 'Untitled production')}</strong><small>${safeText(p.status || 'draft')}${p.episodeId ? ' · has episode' : ''} · ${safeText(p.id)}</small></span></span>
            ${active ? `<span class="rz-status-pill" data-tone="accent">Current</span>` : ''}
          </button>`);
        }
      }
      if (episodes.length) {
        parts.push(`<div class="rz-menu-label">Network episodes</div>`);
        for (const e of episodes) {
          const active = e.id === ctx.episodeId;
          const linked = data.projects.find(p => p.episodeId === e.id);
          parts.push(`<button type="button" class="rz-menu-item ${active ? 'active' : ''}" role="menuitem" data-network-episode="${safeText(e.id)}">
            <span class="rz-menu-item-main">${iconSvg('film', { size: 15 })}<span><strong>${safeText(e.title || e.id)}</strong><small>${safeText((e.kind || 'episode') + (e.cast?.length ? ` · ${e.cast.slice(0, 3).join(', ')}` : '') + (linked ? ' · Director project' : ''))}</small></span></span>
            ${active ? `<span class="rz-status-pill" data-tone="accent">Current</span>` : ''}
          </button>`);
        }
      }
      if (!parts.length) parts.push(`<div class="rz-empty-state rz-popover-empty"><strong>No matching work</strong><span class="rz-muted">Start a project with the Director or open Home templates.</span></div>`);
      list.innerHTML = parts.join('');
    };
    render();
    search?.addEventListener('input', () => render(search.value));
    list.addEventListener('click', event => {
      const projectBtn = event.target.closest('[data-project-id]');
      if (projectBtn) {
        const id = projectBtn.dataset.projectId;
        const p = data.projects.find(x => x.id === id);
        store.setFromPage({ creativeProjectId: id, episodeId: p?.episodeId || '', stationId: '' });
        if (location.pathname === '/create.html') location.assign(store.link('/create.html'));
        else navigateTo(store.link('/create.html'));
        return;
      }
      const episodeBtn = event.target.closest('[data-network-episode]');
      if (episodeBtn) {
        const id = episodeBtn.dataset.networkEpisode;
        store.setFromPage({ episodeId: id, sceneId: '', creativeProjectId: data.projects.find(p => p.episodeId === id)?.id || '' });
        if (EPISODE_TOOLS.has(location.pathname)) navigateTo(store.link(location.pathname, { extra: currentExtra(), hash: location.hash }));
        else navigateTo(store.link('/produce.html'));
      }
    });
  }

  async function toggleProjectMenu() {
    if (menuOpen) { closeMenus(); return; }
    closeMenus();
    menuOpen = true;
    shellContextEls.projectMenu.hidden = false;
    shellContextEls.projectBtn.setAttribute('aria-expanded', 'true');
    await renderProjectMenu();
    shellContextEls.projectMenu.querySelector('#rz-project-search')?.focus();
  }

  async function toggleJobsMenu() {
    if (jobsOpen) { closeMenus(); return; }
    closeMenus();
    jobsOpen = true;
    shellContextEls.jobsMenu.hidden = false;
    shellContextEls.jobsBtn.setAttribute('aria-expanded', 'true');
    renderJobsMenu();
    await refreshJobs();
    renderJobsMenu();
  }

  // ----------------------------------------------------------- Director UI
  function directorSelection() {
    const ctx = store.get();
    const out = {};
    // Structured targeting keys understood by the revision planner, plus the
    // UI context arrays used by Create's chips and transcript metadata.
    if (ctx.selectedActors?.length) {
      out.characterId = ctx.selectedActors[0];
      out.characters = [...ctx.selectedActors];
    }
    if (ctx.sceneId) { out.sceneId = ctx.sceneId; out.scenes = [ctx.sceneId]; }
    if (ctx.selectedProps?.length) out.assets = [...ctx.selectedProps];
    if (ctx.motionId) out.motionId = ctx.motionId;
    if (ctx.selectedTracks?.length) out.tracks = [...ctx.selectedTracks];
    if (ctx.timeRange) { out.start = ctx.timeRange.start; out.end = ctx.timeRange.end; }
    return out;
  }

  function persistLayout() {
    if (!director.open) return;
    const drawerWidth = drawer.getBoundingClientRect().width;
    writeLayoutPreference(storage, { ...readLayoutPreference(storage, {}), directorWidth: Math.round(drawerWidth) });
  }

  function refreshDirectorHeader() {
    const ctx = store.get();
    const project = director.project || data.projects.find(p => p.id === (director.projectId || ctx.creativeProjectId));
    shellContextEls.directorTitle.textContent = project?.title || (ctx.episodeId ? 'Director · ' + ctx.episodeId : 'Director');
    const bits = [];
    if (ctx.page) bits.push(`Workspace: ${info.nav?.label || ctx.page}`);
    if (ctx.episodeId) bits.push(`Episode: ${data.episodes.find(e => e.id === ctx.episodeId)?.title || ctx.episodeId}`);
    if (ctx.sceneId) bits.push(`Scene: ${ctx.sceneId}`);
    if (ctx.selectedActors?.length) bits.push(`Selected actors: ${ctx.selectedActors.join(', ')}`);
    if (ctx.selectedProps?.length) bits.push(`Selected props: ${ctx.selectedProps.join(', ')}`);
    if (ctx.selectedTracks?.length) bits.push(`Tracks: ${ctx.selectedTracks.join(', ')}`);
    if (ctx.timeRange) bits.push(`Range: ${ctx.timeRange.start.toFixed(1)}–${ctx.timeRange.end.toFixed(1)}s`);
    shellContextEls.directorContext.textContent = bits.length ? bits.join(' · ') : 'No extra target selected. Describe what you want changed in the episode.';
  }

  function renderDirectorMessages() {
    const box = shellContextEls.directorMessages;
    if (!box) return;
    const project = director.project;
    if (director.loading && !project) {
      box.innerHTML = `<div class="rz-loading">Connecting to the Director…</div>`;
      return;
    }
    if (director.error && !project) {
      box.innerHTML = `<div class="rz-error-state"><strong>Director unavailable</strong><p>${safeText(director.error)}</p><div class="rz-toolbar"><a class="rz-btn rz-btn-primary" href="${store.link('/create.html')}">Open Create with Director</a><button type="button" class="rz-btn rz-btn-secondary" data-rz-director-retry>Retry</button></div></div>`;
      box.querySelector('[data-rz-director-retry]')?.addEventListener('click', () => resolveDirectorProject(true));
      return;
    }
    const msgs = Array.isArray(project?.messages) ? project.messages : [];
    if (!msgs.length) {
      box.innerHTML = `<div class="rz-empty-state"><strong>Start the conversation</strong><p class="rz-muted">Ask the Director to write, revise or improve the active production. The conversation is shared with Create with Director.</p><div class="rz-toolbar"><button type="button" class="rz-btn rz-btn-secondary rz-btn-sm" data-rz-suggest="Make the dialogue sharper and funnier.">Sharpen dialogue</button><button type="button" class="rz-btn rz-btn-secondary rz-btn-sm" data-rz-suggest="Suggest three concrete improvements for the current episode.">Suggest improvements</button></div></div>`;
      box.querySelectorAll('[data-rz-suggest]').forEach(btn => btn.addEventListener('click', () => { shellContextEls.directorInput.value = btn.dataset.rzSuggest; shellContextEls.directorInput.focus(); }));
    } else {
      box.innerHTML = msgs.slice(-60).map(m => {
        const role = ['user', 'assistant', 'system'].includes(m.role) ? m.role : 'assistant';
        const sel = m.selection && typeof m.selection === 'object'
          ? Object.entries(m.selection).filter(([, v]) => Array.isArray(v) && v.length).map(([k, v]) => `${k}: ${v.join(', ')}`).join(' · ')
          : '';
        return `<article class="rz-message ${role}"><div class="rz-message-meta"><strong>${role === 'user' ? 'You' : role === 'system' ? 'System' : 'Director'}</strong>${m.meta?.model ? `<span>${safeText(m.meta.model)}</span>` : ''}</div><div class="rz-message-text">${safeText(m.text || m.content || '')}</div>${sel ? `<div class="rz-context-chip">Context: ${safeText(sel)}</div>` : ''}</article>`;
      }).join('');
    }
    if (director.sending) box.insertAdjacentHTML('beforeend', `<div class="rz-message assistant thinking"><div class="rz-message-meta"><strong>Director</strong><span>working…</span></div><div class="rz-message-text">Director is working on your request…</div></div>`);
    box.scrollTop = box.scrollHeight;
  }

  async function loadDirectorProject(projectId) {
    director.projectId = projectId;
    director.loading = true; director.error = '';
    renderDirectorMessages();
    try {
      const project = unwrapProject(await fetchJson(`/api/creative/projects/${encodeURIComponent(projectId)}`));
      if (director.projectId !== projectId) return;
      director.project = project;
      director.loadedAt = Date.now();
      if (!data.projects.some(p => p.id === project.id)) data.projects.push({ id: project.id, title: project.title, status: project.status, episodeId: project.episodeId, updatedAt: project.updatedAt, brief: project.brief?.raw });
      if (project.id !== store.get().conversationId) store.update({ conversationId: project.id, creativeProjectId: store.lockedKeys().includes('creativeProjectId') ? store.get().creativeProjectId : project.id }, { force: !store.lockedKeys().includes('creativeProjectId') });
      shellContextEls.directorSend.disabled = false;
      shellContextEls.directorInput.disabled = false;
      shellContextEls.directorHint.textContent = 'Uses the same conversation as Create with Director.';
      refreshDirectorHeader();
      renderDirectorMessages();
      const active = ['queued', 'running'].includes(project.job?.status) || ['queued', 'running'].includes(project.status);
      if (active) pollDirector(projectId);
    } catch (error) {
      director.loading = false; director.error = error.message || 'Could not load the Director conversation.';
      renderDirectorMessages();
    } finally { director.loading = false; }
  }

  async function resolveDirectorProject(force = false) {
    const ctx = store.get();
    if (!force && director.project && director.project.id === (ctx.creativeProjectId || director.projectId)) {
      refreshDirectorHeader(); renderDirectorMessages(); return;
    }
    director.project = null; director.projectId = '';
    director.loading = true; director.error = '';
    shellContextEls.directorSend.disabled = true; shellContextEls.directorInput.disabled = true;
    renderDirectorMessages(); refreshDirectorHeader();
    if (!data.loadedAt) await refreshData();
    const resolved = resolveProjectForContext(data.projects, ctx);
    let project = resolved.project;
    if (!project && ctx.creativeProjectId) {
      // A specific project was requested; verify it instead of silently opening an unrelated one.
      try { project = unwrapProject(await fetchJson(`/api/creative/projects/${encodeURIComponent(ctx.creativeProjectId)}`)); }
      catch (error) { director.loading = false; director.error = `Project “${ctx.creativeProjectId}” was not found. ${error.message || ''}`; renderDirectorMessages(); return; }
    }
    if (!project && ctx.episodeId) {
      // Refresh once in case a project was created in another tab.
      await refreshData();
      project = resolveProjectForContext(data.projects, ctx).project;
    }
    if (!project) {
      director.loading = false;
      const message = ctx.episodeId
        ? `This episode is not linked to a Director project yet. You can open it in TV Producer, or start a new Director project.`
        : `No creative project is selected. Start or open a production with the Director.`;
      shellContextEls.directorMessages.innerHTML = `<div class="rz-empty-state"><strong>No Director conversation here yet</strong><p class="rz-muted">${safeText(message)}</p><div class="rz-toolbar"><a class="rz-btn rz-btn-primary" href="${store.link('/create.html')}">Open Create with Director</a>${ctx.episodeId ? `<a class="rz-btn rz-btn-secondary" href="${store.link('/produce.html')}">Open TV Producer</a>` : ''}</div></div>`;
      return;
    }
    await loadDirectorProject(project.id);
  }

  function pollDirector(projectId) {
    clearTimeout(director.polling);
    const tick = async () => {
      if (!director.open || !director.projectId) return;
      try {
        const project = unwrapProject(await fetchJson(`/api/creative/projects/${encodeURIComponent(projectId)}`));
        if (director.projectId !== projectId) return;
        director.project = project;
        renderDirectorMessages();
        const active = ['queued', 'running'].includes(project.job?.status) || ['queued', 'running'].includes(project.status);
        if (active) {
          director.polling = setTimeout(tick, 650);
        } else {
          director.sending = false;
          shellContextEls.directorSend.disabled = false;
          shellContextEls.directorInput.disabled = false;
          shellContextEls.directorHint.textContent = 'Uses the same conversation as Create with Director.';
          renderDirectorMessages();
          window.dispatchEvent(new CustomEvent('rz:director-updated', { detail: { project } }));
          if (data.projects.some(p => p.id === project.id)) {
            const idx = data.projects.findIndex(p => p.id === project.id);
            if (idx >= 0) data.projects[idx] = { ...data.projects[idx], ...project };
          }
          refreshData().catch(() => {});
        }
      } catch (error) {
        director.error = error.message || 'Connection problem while checking the Director.';
        director.sending = false;
        shellContextEls.directorSend.disabled = false;
        shellContextEls.directorInput.disabled = false;
        renderDirectorMessages();
      }
    };
    director.polling = setTimeout(tick, 500);
  }

  async function sendDirectorMessage(event) {
    event?.preventDefault?.();
    const input = shellContextEls.directorInput;
    const text = String(input?.value || '').trim();
    if (!text || director.sending) return;
    if (!director.project) { toast('Open a Director project first.', 'warning'); return; }
    if (director.project.provider?.kind !== 'mock') {
      const status = data.status?.provider;
      if (status && status.configured === false) {
        toast('No AI model is configured. Configure one in Settings, or choose the demo writer in Create. Nothing was sent.', 'warning', 6000);
        return;
      }
    }
    director.sending = true;
    shellContextEls.directorSend.disabled = true;
    shellContextEls.directorHint.textContent = 'Director is working… you can leave this page and return to the conversation.';
    // Optimistic local message.
    const optimisticId = `optimistic-${Date.now()}`;
    director.project = { ...director.project, messages: [...(director.project.messages || []), { role: 'user', text, at: Date.now(), id: optimisticId, selection: Object.keys(directorSelection()).length ? directorSelection() : undefined }] };
    input.value = '';
    renderDirectorMessages();
    try {
      const body = { text, requestId: (crypto.randomUUID ? crypto.randomUUID() : `r-${Date.now()}-${Math.random().toString(36).slice(2)}`) };
      const selection = directorSelection();
      if (Object.keys(selection).length) body.selection = selection;
      const res = await fetchJson(`/api/creative/projects/${encodeURIComponent(director.project.id)}/messages`, { method: 'POST', body: JSON.stringify(body) });
      const project = unwrapProject(res);
      director.project = project;
      renderDirectorMessages();
      pollDirector(project.id);
    } catch (error) {
      director.sending = false;
      shellContextEls.directorSend.disabled = false;
      shellContextEls.directorInput.disabled = false;
      shellContextEls.directorHint.textContent = 'Uses the same conversation as Create with Director.';
      director.project = { ...director.project, messages: (director.project.messages || []).filter(m => m.id !== optimisticId) };
      renderDirectorMessages();
      toast(`Director request failed: ${error.message}`, 'error', 6500);
    }
  }

  async function openDirector() {
    if (location.pathname === '/create.html' && document.getElementById('composerInput')) {
      const composer = document.getElementById('composerInput');
      document.getElementById('chatPanel')?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      composer.focus();
      return;
    }
    director.open = true;
    drawer.hidden = false;
    scrim.hidden = false;
    document.body.classList.add('rz-drawer-open');
    requestAnimationFrame(() => {
      drawer.classList.add('open');
      try { const w = Math.min(560, Math.max(360, Number(layout.directorWidth) || 420)); drawer.style.width = `min(${w}px, 100vw)`; } catch { /* default CSS width */ }
    });
    await resolveDirectorProject();
    // Focus after resolution: when no project exists the composer is disabled and
    // focus moves to the primary empty-state action (or the close button).
    requestAnimationFrame(() => {
      const input = shellContextEls.directorInput;
      if (input && !input.disabled) { try { input.focus(); } catch { /* optional */ } return; }
      const fallback = drawer.querySelector('.rz-empty-state .rz-btn-primary, .rz-error-state .rz-btn-primary, #rz-director-close');
      if (fallback && typeof fallback.focus === 'function') { try { fallback.focus(); } catch { /* optional */ } }
    });
  }

  function closeDirector() {
    director.open = false;
    clearTimeout(director.polling);
    persistLayout();
    drawer.classList.remove('open');
    drawer.hidden = true; scrim.hidden = true;
    document.body.classList.remove('rz-drawer-open');
  }

  function chatFocusOrRefresh() {
    // Clicking Create while on Create focuses the existing persistent conversation.
    const composer = document.getElementById('composerInput');
    if (composer) { composer.focus(); toast('You are already in the Director workspace.', 'info', 2200); }
  }

  // ------------------------------------------------------------- toasts
  function toast(message, kind = 'info', ms = 4200) {
    if (!toasts) return;
    const node = document.createElement('div');
    node.className = 'rz-toast'; node.dataset.kind = kind;
    node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    node.innerHTML = `${iconSvg(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : kind === 'warning' ? 'alert' : 'info', { size: 16 })}<span>${safeText(message)}</span>`;
    toasts.append(node);
    setTimeout(() => { node.classList.add('leaving'); setTimeout(() => node.remove(), 220); }, ms);
    return node;
  }

  // ------------------------------------------------------------- events
  shellContextEls.projectBtn?.addEventListener('click', toggleProjectMenu);
  shellContextEls.jobsBtn?.addEventListener('click', toggleJobsMenu);
  shellContextEls.helpBtn?.addEventListener('click', () => { if (typeof helpDialog.showModal === 'function') helpDialog.showModal(); else helpDialog.setAttribute('open', ''); });
  shellContextEls.directorBtn?.addEventListener('click', openDirector);
  document.getElementById('rz-director-close')?.addEventListener('click', closeDirector);
  scrim?.addEventListener('click', closeDirector);
  shellContextEls.directorForm?.addEventListener('submit', sendDirectorMessage);
  shellContextEls.directorInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); shellContextEls.directorForm.requestSubmit(); }
  });
  shellContextEls.navToggle?.addEventListener('click', () => {
    const open = header.classList.toggle('rz-nav-open');
    shellContextEls.navToggle.setAttribute('aria-expanded', String(open));
    shellContextEls.navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  header.querySelectorAll('.rz-primary-nav a').forEach(a => a.addEventListener('click', () => header.classList.remove('rz-nav-open')));

  document.addEventListener('pointerdown', event => {
    if (!menuOpen && !jobsOpen) return;
    if (event.target.closest('#rz-project-menu, #rz-project-btn, #rz-jobs-menu, #rz-jobs-btn')) return;
    closeMenus();
  });
  document.addEventListener('keydown', event => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || event.target?.isContentEditable;
    if (event.key === 'Escape') {
      if (shellContextEls.projectMenu?.hidden === false || shellContextEls.jobsMenu?.hidden === false) closeMenus();
      else if (director.open) closeDirector();
      else if (header.classList.contains('rz-nav-open')) { header.classList.remove('rz-nav-open'); shellContextEls.navToggle?.setAttribute('aria-expanded', 'false'); }
      return;
    }
    if (typing) return;
    if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (typeof helpDialog.showModal === 'function') { if (!helpDialog.open) helpDialog.showModal(); } else helpDialog.setAttribute('open', '');
      return;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey) {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < primaryNav.length) { event.preventDefault(); location.assign(store.link(primaryNav[index].path)); return; }
      if (String(event.key).toLowerCase() === 'd') { event.preventDefault(); openDirector(); return; }
      if (String(event.key).toLowerCase() === 'p') { event.preventDefault(); location.assign(store.link(workspaceTarget('publish', store.get(), { from: location.pathname }))); return; }
    }
  });

  window.addEventListener('resize', () => { if (shellContextEls.projectMenu?.hidden === false) closeMenus(); });
  window.addEventListener('rz:save-state', event => updateSaveState(event.detail || {}));
  window.addEventListener('rz:notify', event => { const d = event.detail || {}; toast(d.message || d.text || String(d), d.kind || 'info', d.ms || 4200); });
  window.addEventListener('rz:refresh-shell', () => { refreshData().then(refreshJobs).catch(() => {}); });
  window.addEventListener('rz:open-director', () => openDirector());
  window.addEventListener('popstate', async () => {
    const parsed = readContextFromUrl(location.search);
    store.setUrl({
      ...restoreCursor(storage, parsed.patch), ...parsed.patch,
      creativeProjectId: parsed.patch.creativeProjectId || '', episodeId: parsed.patch.episodeId || '',
      stationId: parsed.patch.stationId || '', universeWorld: parsed.patch.universeWorld || '',
      workspace: parsed.patch.workspace || '',
      returnTo: parsed.patch.returnTo || '',
    });
    updateShellContext();
  });

  // ---------------------------------------------------------- public API
  const api = {
    version: SHELL_VERSION,
    context: store,
    getContext: () => store.get(),
    setContext: (patch = {}) => store.setFromPage(patch),
    setPageContext: (patch = {}) => store.setPage(patch),
    onContext: (fn) => store.subscribe(fn),
    onUrlChange: (fn) => { const h = e => fn(e.detail?.context || store.get()); window.addEventListener('rz:urlchange', h); return () => window.removeEventListener('rz:urlchange', h); },
    onDirectorUpdate: (fn) => { const h = e => fn(e.detail?.project); window.addEventListener('rz:director-updated', h); return () => window.removeEventListener('rz:director-updated', h); },
    link: (path, options) => store.link(path, options),
    workspaceTarget: (id, options) => workspaceTarget(id, store.get(), options),
    navigate: (path) => navigateTo(path),
    toast, notify: toast,
    setSaveState: (state, label) => updateSaveState({ state, label }),
    getSelection: directorSelection,
    getProjectData: () => data,
    registerProject: (project) => {
      if (!project?.id) return;
      const entry = { ...project, updatedAt: project.updatedAt || new Date().toISOString() };
      const idx = data.projects.findIndex(p => p.id === entry.id);
      if (idx >= 0) data.projects[idx] = { ...data.projects[idx], ...entry };
      else data.projects.unshift(entry);
      updateShellContext();
    },
    refresh: async () => { await refreshData(); await refreshJobs(); return data; },
    openDirector, closeDirector,
    resolveDirectorProject,
    openHelp: () => { if (typeof helpDialog.showModal === 'function') helpDialog.showModal(); else helpDialog.setAttribute('open', ''); },
    navRegistry: NAV_REGISTRY,
    workspaceRail: WORKSPACE_RAIL,
    buildContextUrl, resolveWorkspaceTarget,
  };
  window.RizzShell = api;
  window.__RZ_SHELL__ = api;

  // Initial paint + async data.
  updateShellContext();
  updateSaveState(saveState);
  renderJobs();
  // First fetch after paint so page startup is never blocked by the shell.
  setTimeout(() => { refreshData().then(() => refreshJobs()).catch(() => {}); }, 0);
  setInterval(() => { if (!document.hidden) refreshJobs().catch(() => {}); }, 20000);
  window.dispatchEvent(new CustomEvent('rz:shell-ready', { detail: { shell: api, context: store.get() } }));
  return api;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initShell(), { once: true });
  else initShell();
}

export { initShell };
