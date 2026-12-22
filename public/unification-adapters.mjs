// Legacy page adapters for the RizzTV Studio unification shell.
// Browser ES module, no build step. Bridges each legacy page's real controls
// (episode/station selects, save status, internal nav anchors) to window.RizzShell
// without modifying page controllers.

const SHELL_READY_TIMEOUT_MS = 8000;
const OPTIONS_TIMEOUT_MS = 8000;
const OPTIONS_SETTLE_MS = 80;
const OPTIONS_POLL_MS = 100;
const SAVE_DEBOUNCE_MS = 140;

// Same set of episode-capable destinations the shell uses for deep links.
const EPISODE_TOOLS = new Set([
  '/produce.html', '/stage.html', '/motion.html', '/choreography.html',
  '/coverage.html', '/timeline.html', '/library.html', '/director.html',
  '/control.html', '/network.html', '/publish.html', '/ops.html',
]);

const SAVE_PAGES = new Set(['produce', 'stage', 'motion', 'choreography', 'coverage', 'timeline', 'library']);

// Per-page selectors. The real selects are read-only integration points; the
// page controllers remain authoritative for their own behavior.
const PAGE_CONFIG = Object.freeze({
  produce: { episode: '#episode', station: '#station', stationFallback: '#stationPick', save: true },
  stage: { episode: '#episode', save: true, extraStatus: ['#revision'] },
  motion: { episode: '#episode', save: true },
  choreography: { episode: '#episode', save: true },
  coverage: { episode: '#episode', save: true },
  timeline: { episode: '#episode', station: '#station', stationFallback: '#stationPick', save: true },
  library: { episode: '#episode', save: true },
  director: { episode: '#director-episode' },
  control: { episode: '#program', station: '#channel', stationFallback: '#stationPick' },
  ops: {},
  // Studio projects are a separate identity from network creativeProjectId;
  // index deliberately maps no select to context.
  index: {},
});

const ERROR_TEXT_RE = /\b(error|errors|fail|failed|failure|cannot|can't|conflict|draft retained|unable|invalid|missing|unavailable|outside|exceed(?:s|ed)?|maximum|too many|not allowed)\b/i;
const DIRTY_TEXT_RE = /\b(unsaved|preview only|local draft|new draft|starter motion|apply to keep|applied|save changes to publish|save to apply|save before|convert & save|convert &amp; save|graphic added|opening sequence added)\b/i;
const BUSY_TEXT_RE = /\b(saving|loading|preparing|connecting|working)\b/i;
const SAVED_TEXT_RE = /\b(saved|ready|complete|completed)\b/i;

function normalizePage(pathname = '') {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/index.html') return 'index';
  const match = clean.match(/^\/([a-z0-9-]+)\.html$/i);
  return match ? match[1].toLowerCase() : '';
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function truncate(value, max = 140) {
  const text = cleanText(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function getShell() {
  return window.RizzShell || window.__RZ_SHELL__ || null;
}

function waitForShell(timeout = SHELL_READY_TIMEOUT_MS) {
  const existing = getShell();
  if (existing) return Promise.resolve(existing);
  return new Promise(resolve => {
    let done = false;
    let timer = 0;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      window.removeEventListener('rz:shell-ready', onReady);
      resolve(getShell());
    };
    const onReady = () => {
      if (getShell()) finish();
    };
    window.addEventListener('rz:shell-ready', onReady);
    timer = setTimeout(finish, timeout);
  });
}

function hasOption(select, value) {
  if (!select || !select.options) return false;
  if (value === undefined || value === null) return false;
  const wanted = String(value);
  if (!wanted) return false;
  for (const option of Array.from(select.options)) {
    if (String(option.value) === wanted) return true;
  }
  return false;
}

function selectFor(selector, fallbackSelector) {
  for (const query of [selector, fallbackSelector]) {
    if (!query) continue;
    const node = document.querySelector(query);
    if (node && node.tagName === 'SELECT') return node;
  }
  return null;
}

/**
 * Bind a real page <select> to the shared shell context.
 * Programmatic applies from this adapter are flagged so their synthetic change
 * event is not mistaken for a user update. Any other change is user-driven and
 * calls setContext (force-updating locked URL fields); page-load/default
 * selections are adopted separately via setPageContext only when the context
 * has no explicit request. This flag-based detection matches the requirement
 * and also works for automation-driven select changes.
 *
 * @param {HTMLSelectElement} select
 * @param {{ field: string, userEvent?: Function|string, onChange?: Function, shell?: object }} options
 */
export function bindSelect(select, { field, userEvent, onChange, shell: shellOverride } = {}) {
  if (!select || !field) return null;
  const resolveShell = () => shellOverride || getShell();
  let applying = 0;

  const handleChange = event => {
    if (applying > 0) return;
    const value = select.value || '';
    const shell = resolveShell();
    if (typeof userEvent === 'function') userEvent(value, event, select);
    else if (shell && typeof shell.setContext === 'function') shell.setContext({ [field]: value });
    if (typeof onChange === 'function') onChange(value, { user: true, trusted: Boolean(event && event.isTrusted), event, select });
  };

  select.addEventListener('change', handleChange);

  const binding = {
    select,
    field,
    hasOption(value) { return hasOption(select, value); },
    isApplying() { return applying > 0; },
    /** Set the select to value and dispatch change only when it differs. */
    apply(value, { dispatch = true } = {}) {
      if (value === undefined || value === null || value === '') return false;
      if (!binding.hasOption(value)) return false;
      if (select.value === value) return true;
      applying += 1;
      try {
        select.value = value;
        // A user-driven page change is the only case that force-updates the
        // locked URL fields; our programmatic replay is ignored above.
        if (dispatch) select.dispatchEvent(new Event('change', { bubbles: true }));
      } finally {
        applying -= 1;
      }
      return true;
    },
    destroy() { select.removeEventListener('change', handleChange); },
  };
  return binding;
}

/**
 * Invoke callback once the select is populated (options mutate in async).
 * Bounded by timeout so a failed /api/tv load never leaves a live observer.
 */
function whenOptionsReady(select, callback, timeout = OPTIONS_TIMEOUT_MS) {
  if (!select) return () => {};
  let finished = false;
  let timer = 0;
  let settleTimer = 0;
  let poll = 0;
  let observer = null;

  const cleanup = () => {
    if (timer) clearTimeout(timer);
    if (settleTimer) clearTimeout(settleTimer);
    if (poll) clearInterval(poll);
    timer = settleTimer = poll = 0;
    if (observer) { try { observer.disconnect(); } catch { /* ignore */ } observer = null; }
  };
  const finish = reason => {
    if (finished) return;
    finished = true;
    cleanup();
    callback(reason);
  };
  const check = () => {
    if (finished) return;
    if (!select.options || select.options.length === 0) return;
    if (settleTimer) return;
    // Let the controller finish its synchronous option + selection setup.
    settleTimer = setTimeout(() => finish('ready'), OPTIONS_SETTLE_MS);
  };

  try {
    observer = new MutationObserver(check);
    observer.observe(select, { childList: true, subtree: true });
  } catch { observer = null; }
  poll = setInterval(check, OPTIONS_POLL_MS);
  timer = setTimeout(() => finish('timeout'), timeout);
  check();
  return () => { finished = true; cleanup(); };
}

function statusElementFor(page) {
  if (page === 'library') {
    // Library's #status is a publication-state filter select; #notice is its
    // human-readable status line.
    return document.getElementById('notice');
  }
  const el = document.getElementById('status');
  if (!el) return null;
  if (/^(SELECT|INPUT|TEXTAREA|OPTION)$/.test(el.tagName)) return null;
  return el;
}

function deriveSaveState(page) {
  const config = PAGE_CONFIG[page] || {};
  const statusEl = statusElementFor(page);
  const saveEl = document.getElementById('save') || document.getElementById('saveBtn');
  const extras = (config.extraStatus || []).map(id => document.getElementById(id)).filter(Boolean);
  const statusText = cleanText(statusEl?.textContent);
  const extraText = cleanText(extras.map(el => el.textContent).join(' '));
  const errorClass = Boolean(statusEl?.classList?.contains('error')) || statusEl?.dataset?.tone === 'error';

  const concise = (text, fallback, max = 42) => {
    const clean = cleanText(text);
    if (!clean) return fallback;
    return clean.length <= max ? clean : fallback;
  };
  if (errorClass || ERROR_TEXT_RE.test(statusText) || ERROR_TEXT_RE.test(extraText)) {
    return { state: 'error', label: concise(statusText || extraText, 'Save failed') };
  }
  // Stage owns a revision marker; explanatory conversion copy isn't an edit.
  if (page === 'stage' && /\bSaved\b/i.test(extraText) && !BUSY_TEXT_RE.test(statusText)) {
    return { state: 'saved', label: 'Episode saved' };
  }
  // Dirty status text wins over words like "Saving converts this desk episode…".
  if (DIRTY_TEXT_RE.test(statusText)) {
    return { state: 'dirty', label: concise(statusText, 'Draft changes') };
  }
  // A "Saving…" status can coexist with an "Unsaved" revision marker.
  if (BUSY_TEXT_RE.test(statusText)) {
    return { state: 'saving', label: concise(statusText, 'Saving…') };
  }
  if (DIRTY_TEXT_RE.test(extraText)) {
    return { state: 'dirty', label: 'Unsaved changes' };
  }
  if (SAVED_TEXT_RE.test(statusText) || SAVED_TEXT_RE.test(extraText)) {
    const useStatus = statusText && statusText.length <= 42 && SAVED_TEXT_RE.test(statusText);
    return { state: 'saved', label: useStatus ? statusText : 'All changes saved' };
  }
  if (saveEl) {
    if (!saveEl.disabled) return { state: 'dirty', label: concise(statusText, 'Unsaved changes') };
    return { state: 'saved', label: 'All changes saved' };
  }
  return { state: 'saved', label: 'All changes saved' };
}

function setupSaveState(shell, page) {
  if (!SAVE_PAGES.has(page)) return;
  const config = PAGE_CONFIG[page] || {};
  const statusEl = statusElementFor(page);
  const saveEl = document.getElementById('save') || document.getElementById('saveBtn');
  const extras = (config.extraStatus || []).map(id => document.getElementById(id)).filter(Boolean);
  const watched = [statusEl, saveEl, ...extras].filter(Boolean);
  if (!watched.length) return;

  let lastState = '';
  let lastLabel = '';
  let timer = 0;

  const push = () => {
    timer = 0;
    const next = deriveSaveState(page);
    if (next.state === lastState && next.label === lastLabel) return;
    lastState = next.state;
    lastLabel = next.label;
    try { shell.setSaveState?.(next.state, next.label); } catch { /* shell remains usable */ }
  };
  const schedule = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(push, SAVE_DEBOUNCE_MS);
  };

  const observer = new MutationObserver(schedule);
  for (const el of watched) {
    observer.observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'class', 'data-state', 'hidden'],
    });
  }

  // If some surface emits the shell's existing save-state event, keep our
  // duplicate-suppression cache in sync instead of overwriting it later.
  window.addEventListener('rz:save-state', event => {
    const detail = event?.detail || {};
    if (!detail.state) return;
    lastState = String(detail.state);
    lastLabel = String(detail.label || detail.message || '');
  });

  // Reflect the initial page status immediately; later updates are debounced.
  push();
  schedule();
}

function setupContextLinks(shell) {
  // Capture-phase click interception only rewrites the anchor destination for
  // this activation. It never mutates controller-managed hrefs at rest.
  document.addEventListener('click', event => {
    const anchor = event.target?.closest?.('a[href]');
    if (!anchor) return;
    if (anchor.hasAttribute('download')) return;
    const target = (anchor.getAttribute('target') || '').trim().toLowerCase();
    if (target && target !== '_self') return;
    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#')) return;
    if (/^(mailto|tel|javascript|data|blob):/i.test(rawHref)) return;

    const ctx = shell.getContext?.() || {};
    const episodeId = cleanText(ctx.episodeId);
    if (!episodeId) return;

    let url;
    try { url = new URL(rawHref, location.href); } catch { return; }
    if (url.origin !== location.origin) return;
    if (!EPISODE_TOOLS.has(url.pathname)) return;

    const existing = url.searchParams.get('episodeId') || '';
    const lacksEpisode = !url.searchParams.has('episodeId') || !existing;
    // Never replace an explicit different episode on a controller-built link.
    if (!lacksEpisode && existing !== episodeId) return;
    const lacksProject = Boolean(ctx.creativeProjectId) && !url.searchParams.has('project');
    if (!lacksEpisode && !lacksProject) return;

    let next;
    try { next = shell.link(url.pathname + url.search + url.hash); } catch { return; }
    if (!next) return;
    anchor.setAttribute('href', next);
  }, true);
}

function setupContextAdapters(shell, page, config, entryUrl) {
  const episodeSelect = selectFor(config.episode);
  const stationSelect = selectFor(config.station, config.stationFallback);
  const bindings = {};
  if (episodeSelect) bindings.episode = bindSelect(episodeSelect, { field: 'episodeId', shell });
  if (stationSelect) bindings.station = bindSelect(stationSelect, { field: 'stationId', shell });

  const missingToasted = new Set();

  const lockedInitial = (() => {
    try { return Boolean(shell.context?.lockedKeys?.().includes('episodeId')); } catch { return false; }
  })();
  const entryEpisode = entryUrl?.searchParams?.get('episodeId') || '';

  const isExplicitEpisode = id => {
    if (!id) return false;
    if (lockedInitial && entryEpisode === String(id)) return true;
    if (entryUrl?.searchParams?.has('episodeId') && entryEpisode === String(id)) return true;
    try {
      const locked = shell.context?.lockedKeys?.() || [];
      return locked.includes('episodeId') && String(shell.getContext?.()?.episodeId || '') === String(id);
    } catch { return false; }
  };

  function notifyMissingEpisode(id) {
    const key = String(id || '').trim();
    if (!key || missingToasted.has(key)) return;
    missingToasted.add(key);
    try { shell.toast?.(`Requested episode ${key} not found`, 'warning', 5000); } catch { /* non-blocking */ }
  }

  function syncStationFromContext(ctx) {
    if (!bindings.station) return false;
    const wanted = cleanText(ctx?.stationId);
    if (!wanted) return false;
    if (!bindings.station.hasOption(wanted)) return false;
    return bindings.station.apply(wanted);
  }

  let syncing = false;
  function syncEpisodeFromContext(ctx, { initial = false, urlChange = false } = {}) {
    if (!bindings.episode || syncing) return false;
    const wanted = cleanText(ctx?.episodeId);
    if (!wanted) {
      if (initial) {
        // Reflect the page's own default selection into the shell context.
        const fallback = bindings.episode.select.value || '';
        if (fallback) {
          syncing = true;
          try { shell.setPageContext?.({ episodeId: fallback }); } finally { syncing = false; }
        }
      }
      return false;
    }
    if (!bindings.episode.hasOption(wanted)) {
      if (initial && !isExplicitEpisode(wanted)) {
        // A stale stored id (not an explicit URL request): adopt the page's
        // real default instead of showing a mismatch in the shell.
        const fallback = bindings.episode.select.value || '';
        if (fallback) {
          syncing = true;
          try { shell.setPageContext?.({ episodeId: fallback }); } finally { syncing = false; }
        }
        return false;
      }
      if ((initial || urlChange) && isExplicitEpisode(wanted)) notifyMissingEpisode(wanted);
      return false;
    }
    syncing = true;
    let applied = false;
    try {
      applied = bindings.episode.apply(wanted);
      // Some controllers repopulate/re-select the station select while opening
      // an episode; restore the requested station context if one was present.
      if (applied) syncStationFromContext(shell.getContext?.() || ctx);
    } finally {
      syncing = false;
    }
    return applied;
  }

  // Initial population happens asynchronously from /api/tv. Wait boundedly for
  // each select once, then apply the current context.
  if (episodeSelect) {
    whenOptionsReady(episodeSelect, reason => {
      if (reason !== 'ready') return;
      syncEpisodeFromContext(shell.getContext?.() || {}, { initial: true });
    });
  }
  if (stationSelect) {
    whenOptionsReady(stationSelect, reason => {
      if (reason !== 'ready') return;
      syncStationFromContext(shell.getContext?.() || {});
    });
  }

  // Later shell-driven context changes (project switcher, popstate, etc.)
  // apply only when the page select actually contains that episode option.
  const unsubscribe = typeof shell.onContext === 'function'
    ? shell.onContext(ctx => {
      if (!ctx || !bindings.episode || syncing) return;
      const wanted = cleanText(ctx.episodeId);
      if (!wanted) return;
      if (bindings.episode.select.value === wanted) return;
      if (!bindings.episode.hasOption(wanted)) return;
      syncing = true;
      try { bindings.episode.apply(wanted); } finally { syncing = false; }
    })
    : null;

  window.addEventListener('rz:urlchange', event => {
    const ctx = event?.detail?.context || shell.getContext?.() || {};
    const wanted = cleanText(ctx.episodeId);
    if (!wanted) return;
    if (bindings.episode && bindings.episode.hasOption(wanted)) {
      syncEpisodeFromContext(ctx, { urlChange: true });
    } else if (bindings.episode && (isExplicitEpisode(wanted) || new URLSearchParams(location.search).get('episodeId') === wanted)) {
      // Leave page content intact; notify once about the missing request.
      notifyMissingEpisode(wanted);
    }
  });

  return {
    bindings,
    destroy() {
      if (typeof unsubscribe === 'function') unsubscribe();
      bindings.episode?.destroy();
      bindings.station?.destroy();
    },
  };
}

async function boot() {
  if (window.__RZ_UNIFICATION_ADAPTERS__) return window.__RZ_UNIFICATION_ADAPTERS__;
  const state = { version: 1, ready: false };
  window.__RZ_UNIFICATION_ADAPTERS__ = state;

  const entryUrl = (() => { try { return new URL(location.href); } catch { return null; } })();
  const shell = await waitForShell();
  if (!shell || typeof shell.getContext !== 'function') return state;

  const page = normalizePage(location.pathname);
  const config = PAGE_CONFIG[page] || {};

  try { setupContextAdapters(shell, page, config, entryUrl); } catch (error) { console.error('[unification-adapters] context setup failed', error); }
  try { setupSaveState(shell, page); } catch (error) { console.error('[unification-adapters] save state setup failed', error); }
  try { setupContextLinks(shell); } catch (error) { console.error('[unification-adapters] link setup failed', error); }

  state.ready = true;
  state.page = page;
  return state;
}

export function initUnificationAdapters() {
  return boot();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { boot(); }, { once: true });
  else boot();
}
