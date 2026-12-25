// Settings workspace controller. Talks only to the documented operator HTTP APIs:
// /api/settings, /api/creative/providers, /api/models, /api/creative/status,
// /api/health, /api/ops/inventory and /api/sound/status. It never triggers inference.

import { readLayoutPreference, writeLayoutPreference, browserStorage } from '/unification-context.mjs';

const $ = id => document.getElementById(id);
const CREATE_MODES = ['quick', 'collaborative', 'full_control'];

const state = {
  settings: null,
  providersPayload: null,
  modelsApi: null,
  creativeStatus: null,
  health: null,
  inventory: null,
  sound: null,
  errors: {},
  loadedAt: 0,
};

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function friendlyError(error) {
  if (!error) return 'Unknown error';
  const message = String(error.message || error);
  if (/failed to fetch|networkerror|load failed/i.test(message)) return 'Could not reach the server. Check that Studio is running.';
  return message;
}

async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    const error = new Error(friendlyError(cause));
    error.status = 0;
    throw error;
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const error = new Error(data?.error || `${method} ${path} failed (HTTP ${res.status})`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

function notify(message, kind = 'success') {
  window.dispatchEvent(new CustomEvent('rz:notify', { detail: { message, kind } }));
}

function setShellSave(saveState, label) {
  window.dispatchEvent(new CustomEvent('rz:save-state', { detail: { state: saveState, label } }));
}

function setFeedback(id, message, tone = '') {
  const el = $(id);
  if (!el) return;
  el.textContent = message || '';
  el.dataset.tone = tone;
}

function fmtBytes(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 10 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

function fmtWhen(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

function yesNo(value) {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return '—';
}

function pill(label, tone = 'neutral') {
  return `<span class="st-status" data-tone="${esc(tone)}">${esc(label)}</span>`;
}

function kvRow(label, value) {
  return `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`;
}

/* ------------------------------------------------------------------ storage helpers */

function readCreateLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(`create.${key}`);
    return raw == null ? fallback : JSON.parse(raw);
  } catch { return fallback; }
}

function writeCreateLocal(key, value) {
  try { localStorage.setItem(`create.${key}`, JSON.stringify(value)); return true; }
  catch { return false; }
}

function clearCreateLocal(key) {
  try { localStorage.removeItem(`create.${key}`); return true; }
  catch { return false; }
}

/* ------------------------------------------------------------------ catalog helpers */

function catalogProviders() {
  const map = new Map();
  for (const p of [...(state.providersPayload?.providers || []), ...(state.settings?.providers || [])]) {
    if (!p?.id) continue;
    const prev = map.get(p.id) || {};
    map.set(p.id, { ...prev, ...p, configured: Boolean(prev.configured || p.configured) });
  }
  return map;
}

function catalogModels() {
  const raw = Array.isArray(state.providersPayload?.models) ? state.providersPayload.models : [];
  const pmap = catalogProviders();
  return raw.filter(Boolean).map(m => {
    const id = String(m.id || m.modelId || '');
    const provider = m.provider || id.split(':')[0];
    const configured = m.configured !== undefined ? (m.configured !== false && m.ready !== false) : Boolean(pmap.get(provider)?.configured);
    return {
      ...m,
      id,
      name: m.name || m.modelId || id,
      provider,
      providerName: m.providerName || pmap.get(provider)?.name || provider,
      price: m.price || '',
      configured: configured !== false,
      features: m.features && typeof m.features === 'object' ? m.features : null,
      recommended: Boolean(m.recommended),
    };
  }).filter(m => m.id);
}

function selectedModelId() {
  return String(state.settings?.model || state.providersPayload?.selected || state.providersPayload?.default || state.modelsApi?.default || '').trim();
}

function featureBits(features) {
  if (!features || typeof features !== 'object' || !Object.keys(features).length) return [];
  const bits = [];
  for (const [key, label] of [['structured', 'structured output'], ['tools', 'tool calls'], ['vision', 'vision'], ['jsonMode', 'JSON mode']]) {
    if (typeof features[key] === 'boolean') bits.push(`${label}: ${features[key] ? 'yes' : 'no'}`);
  }
  if (features.contextTokens) bits.push(`context: ${Math.round(Number(features.contextTokens) / 1000)}k tokens`);
  if (features.wire) bits.push(`wire: ${features.wire}`);
  return bits;
}

/* ------------------------------------------------------------------ data loading */

async function loadCore() {
  const [settingsR, providersR, modelsR, statusR] = await Promise.allSettled([
    api('/api/settings'),
    api('/api/creative/providers'),
    api('/api/models'),
    api('/api/creative/status'),
  ]);
  const errors = {};

  if (settingsR.status === 'fulfilled') state.settings = settingsR.value;
  else errors.settings = friendlyError(settingsR.reason);

  if (modelsR.status === 'fulfilled') state.modelsApi = modelsR.value;
  else state.modelsApi = null;

  let payload = null;
  if (providersR.status === 'fulfilled' && Array.isArray(providersR.value?.models)) payload = providersR.value;
  else if (state.modelsApi && Array.isArray(state.modelsApi.models)) {
    payload = {
      models: state.modelsApi.models,
      providers: state.modelsApi.providers || [],
      default: state.modelsApi.default || null,
      selected: state.settings?.model || state.modelsApi.default || null,
    };
  }
  if (payload && (!Array.isArray(payload.providers) || !payload.providers.length)) payload.providers = state.settings?.providers || [];
  if (payload) state.providersPayload = payload;
  else if (providersR.status === 'rejected') {
    errors.providers = friendlyError(providersR.reason);
    if (state.settings?.providers?.length) state.providersPayload = { models: state.providersPayload?.models || [], providers: state.settings.providers, default: null, selected: state.settings.model || null };
  }

  if (statusR.status === 'fulfilled') state.creativeStatus = statusR.value;
  else state.creativeStatus = null;

  state.errors = { ...state.errors, settings: errors.settings || '', providers: errors.providers || '' };
  state.loadedAt = Date.now();
}

async function loadHealth() {
  try { state.health = await api('/api/health'); state.errors.health = ''; }
  catch (error) { state.health = null; state.errors.health = friendlyError(error); }
}

async function loadInventory() {
  try { state.inventory = await api('/api/ops/inventory'); state.errors.inventory = ''; }
  catch (error) { state.inventory = null; state.errors.inventory = friendlyError(error); state.errors.inventoryStatus = error.status || 0; }
}

async function loadSound() {
  try { state.sound = await api('/api/sound/status'); state.errors.sound = ''; }
  catch (error) { state.sound = null; state.errors.sound = friendlyError(error); }
}

async function reloadCatalog() {
  await loadCore();
  renderAllCore();
}

async function reloadAll({ announce = false } = {}) {
  setShellSave('saving', 'Refreshing settings…');
  const button = $('stReloadAll');
  if (button) button.disabled = true;
  try {
    await Promise.all([loadCore(), loadHealth(), loadInventory(), loadSound()]);
    renderAllCore();
    renderStorage();
    renderAudio();
    if (announce) {
      setShellSave('saved', 'Settings refreshed');
      notify('Settings and status reloaded. No inference request was sent.', 'success');
    }
  } finally {
    if (button) button.disabled = false;
  }
}

/* ------------------------------------------------------------------ overview */

function renderOverview() {
  const models = catalogModels();
  const currentId = selectedModelId();
  const current = models.find(m => m.id === currentId) || null;
  const ovModel = $('ovModel');
  if (state.errors.providers && !models.length) {
    ovModel.textContent = 'Catalog unavailable';
  } else if (!current) {
    ovModel.textContent = currentId ? `${currentId} · not in catalog` : 'No model listed';
  } else {
    ovModel.innerHTML = `${esc(current.name)} ${pill(current.configured ? 'ready' : 'needs key', current.configured ? 'success' : 'warning')}`;
  }

  const providers = [...catalogProviders().values()];
  const ready = providers.filter(p => p.configured).length;
  const ovProviders = $('ovProviders');
  if (state.errors.providers && !providers.length) ovProviders.textContent = 'Unavailable';
  else ovProviders.textContent = `${ready} of ${providers.length} configured`;

  const ovMock = $('ovMock');
  const mockLabel = state.providersPayload?.mock?.label || 'Built-in demo writer (mock)';
  ovMock.textContent = mockLabel;

  const ovVoice = $('ovVoice');
  ovVoice.textContent = (state.creativeStatus?.voice || state.providersPayload?.voice || 'disabled') === 'disabled' ? 'Disabled' : String(state.creativeStatus?.voice || 'Disabled');
}

/* ------------------------------------------------------------------ providers */

function providerKeyLine(p) {
  if (p.custom) {
    if (p.keySource === 'settings') return `API key stored on the server${p.hint ? ` (${p.hint})` : ''} for this endpoint.`;
    if (p.keySource === 'env') return `API key from the server environment${p.hint ? ` (${p.hint})` : ''}.`;
    return 'No API key stored for this endpoint (optional for compatible gateways).';
  }
  if (p.keyRequired) {
    if (p.configured && p.keySource === 'env') return `Key configured from the server environment${p.hint ? ` (${p.hint})` : ''}. A key saved below is stored in settings and takes precedence.`;
    if (p.configured) return `Key stored server-side${p.hint ? ` (${p.hint})` : ''}. The stored key is never displayed; enter a new key only to replace it.`;
    return 'No key configured. Paste a key below, or set this provider’s environment variable on the server and restart.';
  }
  if (p.local) return p.configured ? 'Local provider — no key required.' : 'Local provider not detected yet — start the local server or save its base URL below.';
  return p.baseUrl ? 'No key required.' : 'No key required. Save a base URL below if this provider needs one.';
}

function providerStatus(p) {
  if (p.configured) {
    if (p.keyRequired && p.keySource === 'env') return pill('Configured · env key', 'success');
    if (p.keyRequired && p.keySource === 'settings') return pill('Configured · stored key', 'success');
    if (p.keyRequired) return pill('Configured', 'success');
    return pill(p.local ? 'Ready · local' : 'Configured', 'success');
  }
  return pill(p.keyRequired ? 'Needs API key' : (p.local ? 'Not detected' : 'Not configured'), 'warning');
}

function renderProviders(openIds = null) {
  const list = $('providerList');
  const summary = $('providersSummary');
  const providers = [...catalogProviders().values()];
  if (state.errors.providers && !providers.length) {
    summary.innerHTML = `<div class="st-callout st-callout-error"><strong>Provider catalog unavailable.</strong><span>${esc(state.errors.providers)}</span></div>`;
    list.innerHTML = '';
    return;
  }
  if (!providers.length) {
    summary.innerHTML = '<div class="st-callout"><strong>No providers reported.</strong><span>The server returned an empty provider catalog.</span></div>';
    list.innerHTML = '';
    return;
  }
  if (openIds === null) {
    openIds = new Set([...list.querySelectorAll('details[open][data-provider-edit]')].map(el => el.dataset.providerEdit));
  }
  const models = catalogModels();
  const ready = providers.filter(p => p.configured).length;
  const defaultId = selectedModelId();
  const defaultModel = models.find(m => m.id === defaultId);
  summary.innerHTML = `
    <dl class="st-kv st-kv-inline">
      ${kvRow('Providers configured', `${ready} of ${providers.length}`)}
      ${kvRow('Models in catalog', String(models.length))}
      ${kvRow('Models ready', String(models.filter(m => m.configured).length))}
      ${kvRow('Selected default', defaultModel ? `${esc(defaultModel.name)} · ${esc(defaultModel.providerName)} ${pill(defaultModel.configured ? 'ready' : 'needs key', defaultModel.configured ? 'success' : 'warning')}` : esc(defaultId || 'None'))}
    </dl>
    ${state.errors.settings ? `<p class="st-inline-warning">Could not read /api/settings: ${esc(state.errors.settings)}</p>` : ''}`;

  list.innerHTML = providers.map(p => {
    const modelCount = models.filter(m => m.provider === p.id).length;
    const status = providerStatus(p);
    const base = p.baseUrl
      ? `<span class="st-mono">${esc(p.baseUrl)}</span>`
      : '<span class="st-muted">Not set</span>';
    const meta = `<dl class="st-kv st-provider-meta">
        ${kvRow('Models listed', String(modelCount))}
        ${kvRow('Endpoint', base)}
        ${kvRow('Key status', esc(providerKeyLine(p)))}
      </dl>`;
    if (p.custom) {
      return `<article class="st-provider" data-provider="${esc(p.id)}">
        <div class="st-provider-head">
          <div class="st-provider-title"><h3>${esc(p.name)}</h3><code class="st-mono">${esc(p.id)}</code></div>
          <div class="st-provider-badges">${pill('Custom endpoint', 'info')}${status}</div>
        </div>
        ${meta}
        <p class="st-hint">${p.keySource === 'env' ? 'Defined by the server environment; edit the environment variables and restart the server to change it.' : 'Managed under Custom OpenAI-compatible endpoints below.'}</p>
      </article>`;
    }
    const open = openIds.has(p.id) ? ' open' : '';
    return `<article class="st-provider" data-provider="${esc(p.id)}">
      <div class="st-provider-head">
        <div class="st-provider-title"><h3>${esc(p.name)}</h3><code class="st-mono">${esc(p.id)}</code></div>
        <div class="st-provider-badges">${p.local ? pill('Local', 'info') : ''}${p.plugin ? pill('Plugin', 'info') : ''}${status}</div>
      </div>
      ${meta}
      <details class="st-provider-edit" data-provider-edit="${esc(p.id)}"${open}>
        <summary>Configure ${esc(p.name)}</summary>
        <form class="st-form st-provider-form" data-provider="${esc(p.id)}" novalidate>
          <div class="st-grid-2">
            <label class="st-field" for="pk-${esc(p.id)}">New API key
              <span class="st-hint">Leave blank to keep ${p.configured ? 'the existing key' : 'no key'}</span>
              <input class="st-input" id="pk-${esc(p.id)}" name="apiKey" type="password" autocomplete="new-password" spellcheck="false" placeholder="${p.configured ? 'Enter a new key only to replace the stored key' : 'Paste provider key — stored server-side, never displayed'}">
            </label>
            <label class="st-field" for="pb-${esc(p.id)}">Base URL override
              <span class="st-hint">Leave blank to keep ${p.baseUrl ? 'the current endpoint' : 'the provider default'}</span>
              <input class="st-input" id="pb-${esc(p.id)}" name="baseUrl" type="url" autocomplete="off" spellcheck="false" placeholder="${esc(p.baseUrl ? `Current: ${p.baseUrl}` : 'https://api.example.com/v1')}">
            </label>
          </div>
          <label class="st-check"><input type="checkbox" name="clearBase" value="1"><span>Remove saved base URL override (use provider default or environment value)</span></label>
          <div class="st-toolbar">
            <button type="submit" class="st-btn st-btn-primary st-btn-sm">Save provider</button>
            <button type="button" class="st-btn st-btn-secondary st-btn-sm" data-test-provider="${esc(p.id)}">Test readiness</button>
            ${p.keySource === 'settings' ? `<button type="button" class="st-btn st-btn-ghost st-btn-sm" data-clear-key="${esc(p.id)}">Clear stored key</button>` : ''}
          </div>
          <p class="st-hint">Saving only sends the fields you filled in. A blank key field is never sent, so the stored key is kept.</p>
        </form>
      </details>
    </article>`;
  }).join('');
}

function setProviderBusy(scope, busy) {
  scope?.querySelectorAll?.('button, input, select').forEach(el => { el.disabled = busy; });
}

async function handleProviderSave(form) {
  const providerId = form.dataset.provider;
  const pmap = catalogProviders();
  const provider = pmap.get(providerId);
  const name = provider?.name || providerId;
  const keyInput = form.elements.apiKey;
  const baseInput = form.elements.baseUrl;
  const clearBase = Boolean(form.elements.clearBase?.checked);
  const key = String(keyInput?.value || '').trim();
  const base = String(baseInput?.value || '').trim().replace(/\/+$/, '');

  const body = {};
  if (key) body.providerKeys = { [providerId]: key };
  if (base) {
    if (!/^https?:\/\//i.test(base)) {
      setFeedback('providersFeedback', 'Base URL must start with http:// or https://.', 'error');
      baseInput?.focus();
      return;
    }
    body.providerBaseUrls = { [providerId]: base };
  } else if (clearBase) {
    body.providerBaseUrls = { [providerId]: '' };
  }
  if (!Object.keys(body).length) {
    setFeedback('providersFeedback', `Nothing to save for ${name}: enter a new API key or a base URL first. Existing keys are never re-sent.`, 'warning');
    return;
  }

  setProviderBusy(form, true);
  setFeedback('providersFeedback', `Saving ${name}…`, '');
  setShellSave('saving', 'Saving provider…');
  try {
    await api('/api/settings', { method: 'PUT', body });
    if (keyInput) keyInput.value = '';
    if (baseInput) baseInput.value = '';
    await reloadCatalog();
    renderProviders(new Set([providerId]));
    const fresh = catalogProviders().get(providerId);
    if (fresh?.configured) {
      setFeedback('providersFeedback', `Saved ${name}. The key is not checked until you produce; no model request was sent.`, 'success');
      setShellSave('saved', 'Provider saved');
      notify(`Saved ${name}. The key is checked when you first produce.`, 'success');
    } else {
      setFeedback('providersFeedback', `Saved ${name}, but it is not ready yet — paste a valid API key and save again, or use the demo writer.`, 'warning');
      setShellSave('saved', 'Provider saved (not ready)');
    }
  } catch (error) {
    setFeedback('providersFeedback', `Could not save ${name}: ${friendlyError(error)}`, 'error');
    setShellSave('error', 'Save failed');
    setProviderBusy(form, false);
  }
}

async function handleClearProviderKey(button) {
  const providerId = button.dataset.clearKey;
  const name = catalogProviders().get(providerId)?.name || providerId;
  if (!window.confirm(`Remove the stored API key for ${name}? Other providers and base URLs are not changed.`)) return;
  setProviderBusy(button.closest('form') || button, true);
  setFeedback('providersFeedback', `Removing stored key for ${name}…`, '');
  try {
    await api('/api/settings', { method: 'PUT', body: { clearProviderKeys: [providerId] } });
    await reloadCatalog();
    renderProviders(new Set([providerId]));
    const fresh = catalogProviders().get(providerId);
    setFeedback('providersFeedback', fresh?.configured ? `Stored key removed. ${name} is still configured from its environment.` : `Stored key removed for ${name}.`, fresh?.configured ? 'warning' : 'success');
    setShellSave('saved', 'Stored key removed');
  } catch (error) {
    setFeedback('providersFeedback', `Could not clear the stored key for ${name}: ${friendlyError(error)}`, 'error');
    setProviderBusy(button.closest('form') || button, false);
  }
}

async function testReadiness(messageTarget = 'providersFeedback', providerId = '') {
  setFeedback(messageTarget, 'Checking provider readiness…', '');
  try {
    await reloadCatalog();
    const models = catalogModels();
    const providers = [...catalogProviders().values()];
    const ready = providers.filter(p => p.configured).length;
    if (providerId) {
      const provider = catalogProviders().get(providerId);
      const name = provider?.name || providerId;
      const providerModels = models.filter(m => m.provider === providerId);
      const readyModels = providerModels.filter(m => m.configured).length;
      if (!provider) setFeedback(messageTarget, `Readiness refreshed, but ${name} is not in the catalog.`, 'warning');
      else if (provider.configured) setFeedback(messageTarget, `${name} is configured and ready (${readyModels} of ${providerModels.length} listed models ready). No inference request was sent.`, 'success');
      else setFeedback(messageTarget, `${name} is not configured yet — paste an API key and save, or set its environment variable on the server. No model request was sent.`, 'warning');
    } else {
      const currentId = selectedModelId();
      const current = models.find(m => m.id === currentId);
      const stateText = current ? `${current.name} is ${current.configured ? 'configured and ready' : 'not ready yet (needs a key)'}` : (currentId || 'no model selected');
      setFeedback(messageTarget, `Readiness refreshed from the server: ${ready} of ${providers.length} providers configured; default model ${stateText}. No inference request was sent.`, current?.configured ? 'success' : 'warning');
    }
  } catch (error) {
    setFeedback(messageTarget, `Could not check readiness: ${friendlyError(error)}`, 'error');
  }
}

/* ------------------------------------------------------------------ custom endpoints */

function renderCustomEndpoints() {
  const box = $('customEndpointList');
  const endpoints = Array.isArray(state.settings?.customEndpoints) ? state.settings.customEndpoints : [];
  if (!endpoints.length) {
    box.innerHTML = '<p class="st-empty">No saved custom endpoints yet. Environment-defined endpoints, if any, appear in the provider list above.</p>';
    return;
  }
  box.innerHTML = endpoints.map(ep => {
    const models = Array.isArray(ep.models) ? ep.models : [];
    return `<article class="st-endpoint" data-endpoint="${esc(ep.id)}">
      <div class="st-endpoint-head">
        <div><strong>${esc(ep.name || ep.id)}</strong><code class="st-mono">custom-${esc(ep.id)}</code></div>
        ${pill('Saved endpoint', 'info')}
      </div>
      <dl class="st-kv st-provider-meta">
        ${kvRow('Base URL', `<span class="st-mono">${esc(ep.baseUrl || '—')}</span>`)}
        ${kvRow('Models', models.length ? models.map(m => `<code class="st-mono">${esc(m)}</code>`).join(', ') : '<span class="st-muted">None listed</span>')}
        ${kvRow('Stored key', ep.apiKey ? `Stored server-side ${esc(ep.apiKey)}` : 'None')}
        ${kvRow('Extra headers', Object.keys(ep.headers || {}).length ? `${Object.keys(ep.headers).length} configured` : 'None')}
      </dl>
      <div class="st-toolbar">
        <button type="button" class="st-btn st-btn-ghost st-btn-sm" data-remove-endpoint="${esc(ep.id)}">Remove endpoint</button>
      </div>
    </article>`;
  }).join('');
}

async function handleAddEndpoint(event) {
  event.preventDefault();
  const name = $('customName').value.trim();
  const baseUrl = $('customBaseUrl').value.trim().replace(/\/+$/, '');
  const models = $('customModels').value.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  const key = $('customKey').value.trim();
  if (!name) { setFeedback('customEndpointFeedback', 'Give the custom endpoint a name.', 'error'); $('customName').focus(); return; }
  if (!/^https?:\/\//i.test(baseUrl)) { setFeedback('customEndpointFeedback', 'Base URL must start with http:// or https://.', 'error'); $('customBaseUrl').focus(); return; }
  if (!models.length) { setFeedback('customEndpointFeedback', 'List at least one model ID served by the endpoint.', 'error'); $('customModels').focus(); return; }

  // Same payload semantics as the Create setup modal: existing masked keys are
  // sent back unchanged (the server keeps the previous secret for masked values).
  const id = 'ep_' + Math.random().toString(36).slice(2, 10);
  const existing = (state.settings?.customEndpoints || []).map(ep => ({
    id: ep.id, name: ep.name, baseUrl: ep.baseUrl, models: ep.models || [], apiKey: ep.apiKey || '', headers: ep.headers || {},
  }));
  const next = [...existing, { id, name, baseUrl, models, apiKey: key, headers: {} }];

  const button = $('customEndpointAdd');
  button.disabled = true;
  setFeedback('customEndpointFeedback', 'Adding endpoint…', '');
  setShellSave('saving', 'Adding endpoint…');
  try {
    await api('/api/settings', { method: 'PUT', body: { customEndpoints: next } });
    $('customKey').value = '';
    $('customName').value = '';
    $('customBaseUrl').value = '';
    $('customModels').value = '';
    await reloadCatalog();
    const target = catalogModels().find(m => m.provider === `custom-${id}`) || catalogModels().find(m => String(m.id).startsWith(`custom-${id}:`));
    if (target) {
      setFeedback('customEndpointFeedback', `Endpoint “${name}” added. It is now listed in the catalog — choose it under Model selection to make it the default.`, 'success');
      setShellSave('saved', 'Endpoint added');
      notify(`Custom endpoint “${name}” added.`, 'success');
    } else {
      setFeedback('customEndpointFeedback', `Endpoint “${name}” saved, but it did not appear in the model catalog yet. Press Refresh catalog or Test readiness.`, 'warning');
      setShellSave('saved', 'Endpoint saved');
    }
  } catch (error) {
    setFeedback('customEndpointFeedback', `Could not add the endpoint: ${friendlyError(error)}`, 'error');
    setShellSave('error', 'Add endpoint failed');
  } finally {
    button.disabled = false;
  }
}

async function handleRemoveEndpoint(button) {
  const id = button.dataset.removeEndpoint;
  const endpoints = Array.isArray(state.settings?.customEndpoints) ? state.settings.customEndpoints : [];
  const target = endpoints.find(ep => ep.id === id);
  if (!target) return;
  if (!window.confirm(`Remove custom endpoint “${target.name || id}”? Models served by it disappear from the catalog.`)) return;
  const next = endpoints.filter(ep => ep.id !== id).map(ep => ({
    id: ep.id, name: ep.name, baseUrl: ep.baseUrl, models: ep.models || [], apiKey: ep.apiKey || '', headers: ep.headers || {},
  }));
  setProviderBusy(button.closest('.st-endpoint') || button, true);
  setFeedback('customEndpointFeedback', `Removing “${target.name || id}”…`, '');
  try {
    await api('/api/settings', { method: 'PUT', body: { customEndpoints: next } });
    await reloadCatalog();
    renderCustomEndpoints();
    setFeedback('customEndpointFeedback', `Endpoint “${target.name || id}” removed.`, 'success');
    setShellSave('saved', 'Endpoint removed');
  } catch (error) {
    setFeedback('customEndpointFeedback', `Could not remove the endpoint: ${friendlyError(error)}`, 'error');
    renderCustomEndpoints();
  }
}

/* ------------------------------------------------------------------ model selection */

let modelSelection = '';
let modelFilter = 'all';

function providerOrder(providers, models) {
  const ids = [];
  for (const p of providers) if (!ids.includes(p.id)) ids.push(p.id);
  for (const m of models) if (!ids.includes(m.provider)) ids.push(m.provider);
  return ids;
}

function buildModelSelect(preferId) {
  const select = $('modelSelect');
  const models = catalogModels();
  const providers = [...catalogProviders().values()];
  const pmap = catalogProviders();
  const filtered = modelFilter === 'all' ? models : models.filter(m => m.provider === modelFilter);
  const groups = [];
  for (const pid of providerOrder(providers, filtered)) {
    const list = filtered.filter(m => m.provider === pid);
    if (list.length) groups.push({ pid, list });
  }
  const html = [];
  for (const { pid, list } of groups) {
    const name = pmap.get(pid)?.name || list[0].providerName || pid;
    html.push(`<optgroup label="${esc(name)}">`);
    for (const m of list) {
      const label = `${m.name}${m.recommended ? ' · recommended' : ''}${m.configured ? '' : ' · needs key'}`;
      html.push(`<option value="${esc(m.id)}">${esc(label)}</option>`);
    }
    html.push('</optgroup>');
  }
  if (!html.length) html.push('<option value="">No models listed</option>');
  select.innerHTML = html.join('');
  const values = [...select.options].map(o => o.value);
  let next = '';
  if (preferId && values.includes(preferId)) next = preferId;
  else if (modelSelection && values.includes(modelSelection)) next = modelSelection;
  else next = values.find(v => v) || '';
  select.value = next;
  modelSelection = next;
}

function renderModelDetail() {
  const models = catalogModels();
  const m = models.find(x => x.id === modelSelection) || null;
  const detail = $('modelDetail');
  if (!m) {
    detail.innerHTML = '<p class="st-muted">Select a model to see its provider, price, capabilities and readiness.</p>';
    return;
  }
  const bits = featureBits(m.features);
  const provider = catalogProviders().get(m.provider);
  detail.innerHTML = `
    <div class="st-model-detail-head">
      <div><strong>${esc(m.name)}</strong><code class="st-mono">${esc(m.id)}</code></div>
      <div class="st-provider-badges">${m.recommended ? pill('Recommended', 'accent') : ''}${pill(m.configured ? 'Configured and ready' : 'Needs an API key', m.configured ? 'success' : 'warning')}</div>
    </div>
    <dl class="st-kv st-kv-inline">
      ${kvRow('Provider', `${esc(m.providerName)} <code class="st-mono">${esc(m.provider)}</code>`)}
      ${kvRow('Price', esc(m.price || 'Price not listed'))}
      ${kvRow('Endpoint', provider?.baseUrl ? `<span class="st-mono">${esc(provider.baseUrl)}</span>` : '<span class="st-muted">Provider default</span>')}
      ${kvRow('Temperature', m.temp === false ? 'Not supported for this model' : 'Supported')}
      ${kvRow('Capabilities', bits.length ? esc(bits.join(' · ')) : 'Not reported for this model')}
    </dl>`;
}

function renderModelTable() {
  const body = $('modelTableBody');
  const models = catalogModels();
  const pmap = catalogProviders();
  if (state.errors.providers && !models.length) {
    body.innerHTML = `<tr><td colspan="6">Catalog unavailable: ${esc(state.errors.providers)}</td></tr>`;
    return;
  }
  if (!models.length) {
    body.innerHTML = '<tr><td colspan="6">No models are listed in the catalog. Add a custom endpoint or set a provider key.</td></tr>';
    return;
  }
  const saved = selectedModelId();
  const rows = models.map(m => {
    const bits = featureBits(m.features);
    return `<tr${m.id === modelSelection ? ' class="is-selected"' : ''}>
      <th scope="row"><span class="st-model-name">${esc(m.name)}</span><code class="st-mono">${esc(m.id)}</code>${m.recommended ? ' ' + pill('Recommended', 'accent') : ''}${m.id === saved ? ' ' + pill('Default', 'neutral') : ''}</th>
      <td>${esc(pmap.get(m.provider)?.name || m.providerName)}</td>
      <td>${esc(m.price || '—')}</td>
      <td>${bits.length ? esc(bits.join(' · ')) : '—'}</td>
      <td>${pill(m.configured ? 'Ready' : 'Needs key', m.configured ? 'success' : 'warning')}</td>
      <td><button type="button" class="st-btn st-btn-ghost st-btn-sm" data-choose-model="${esc(m.id)}">Choose</button></td>
    </tr>`;
  });
  body.innerHTML = rows.join('');
}

function renderModels() {
  const summary = $('modelSelectionSummary');
  const models = catalogModels();
  const pmap = catalogProviders();
  const savedId = selectedModelId();
  const saved = models.find(m => m.id === savedId);

  // Provider filter options
  const filter = $('modelProviderFilter');
  const prevFilter = filter.value || 'all';
  const providerIds = [];
  for (const m of models) if (!providerIds.includes(m.provider)) providerIds.push(m.provider);
  for (const p of pmap.values()) if (!providerIds.includes(p.id)) providerIds.push(p.id);
  filter.innerHTML = `<option value="all">All providers (${models.length} models)</option>` + providerIds.map(pid => {
    const count = models.filter(m => m.provider === pid).length;
    return `<option value="${esc(pid)}">${esc(pmap.get(pid)?.name || pid)} (${count})</option>`;
  }).join('');
  if (prevFilter !== 'all' && providerIds.includes(prevFilter)) {
    filter.value = prevFilter;
    modelFilter = prevFilter;
  } else {
    filter.value = 'all';
    if (prevFilter !== 'all') modelFilter = 'all';
  }

  // Keep the user's current selection if valid; otherwise start from the saved default.
  const validSelection = models.some(m => m.id === modelSelection);
  let prefer = validSelection ? modelSelection : (savedId || state.providersPayload?.default || '');
  if (modelFilter !== 'all' && !models.some(m => m.id === prefer && m.provider === modelFilter)) {
    prefer = models.find(m => m.provider === modelFilter)?.id || '';
  }
  buildModelSelect(prefer);
  renderModelDetail();
  renderModelTable();

  if (state.errors.providers && !models.length) {
    summary.innerHTML = `<div class="st-callout st-callout-error"><strong>Model catalog unavailable.</strong><span>${esc(state.errors.providers)}</span></div>`;
    return;
  }
  const ready = models.filter(m => m.configured).length;
  summary.innerHTML = `
    <dl class="st-kv st-kv-inline">
      ${kvRow('Saved default', saved ? `${esc(saved.name)} · ${esc(saved.providerName)} ${pill(saved.configured ? 'ready' : 'needs key', saved.configured ? 'success' : 'warning')}` : esc(savedId || 'None'))}
      ${kvRow('Catalog', `${models.length} models · ${ready} ready`)}
      ${kvRow('Selected in form', esc(models.find(m => m.id === modelSelection)?.name || 'None'))}
    </dl>`;
}

async function handleModelSave(event) {
  event.preventDefault();
  const modelId = $('modelSelect').value;
  const m = catalogModels().find(x => x.id === modelId);
  if (!m) { setFeedback('modelFeedback', 'Select a model from the catalog first.', 'warning'); return; }
  const button = $('saveModelBtn');
  button.disabled = true;
  setFeedback('modelFeedback', `Saving ${m.name} as the default model…`, '');
  setShellSave('saving', 'Saving default model…');
  try {
    await api('/api/settings', { method: 'PUT', body: { model: modelId } });
    await reloadCatalog();
    const fresh = catalogModels().find(x => x.id === modelId);
    const savedId = selectedModelId();
    modelSelection = fresh?.id || modelId;
    if (fresh && modelFilter !== 'all' && fresh.provider !== modelFilter) modelFilter = 'all';
    renderModels();
    if (savedId !== modelSelection) {
      setFeedback('modelFeedback', `Saved, but the server reports “${savedId || 'none'}” as the default model instead of ${m.name}.`, 'warning');
      setShellSave('saved', 'Default model saved');
    } else if (fresh?.configured) {
      setFeedback('modelFeedback', `Saved. The default model is now ${fresh.name} (${fresh.providerName}) and it is ready.`, 'success');
      setShellSave('saved', 'Default model saved');
      notify(`Default model saved: ${fresh.name}.`, 'success');
    } else {
      setFeedback('modelFeedback', `Saved. The default model is now ${m.name}, but ${m.providerName} is not ready yet — add its API key under Model providers.`, 'warning');
      setShellSave('saved', 'Default model saved (not ready)');
    }
  } catch (error) {
    setFeedback('modelFeedback', `Could not save the default model: ${friendlyError(error)}`, 'error');
    setShellSave('error', 'Save failed');
  } finally {
    button.disabled = false;
  }
}

/* ------------------------------------------------------------------ Director preferences */

function writerOptionsHtml() {
  const models = catalogModels();
  const pmap = catalogProviders();
  const html = [
    '<option value="auto">Automatic — server default model</option>',
    '<option value="mock">Built-in demo writer (mock) — no model calls</option>',
  ];
  const seen = new Set();
  for (const pid of providerOrder([...pmap.values()], models)) {
    for (const m of models.filter(x => x.provider === pid)) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      html.push(`<option value="model:${esc(m.id)}">Model — ${esc(m.name)} (${esc(m.providerName)})${m.configured ? '' : ' · not ready yet'}</option>`);
    }
  }
  return html.join('');
}

function readWriterPreference() {
  const choice = readCreateLocal('providerChoice', null);
  if (choice && typeof choice === 'object') {
    if (choice.kind === 'mock') return 'mock';
    if (choice.kind === 'model' && typeof choice.model === 'string' && choice.model) return `model:${choice.model}`;
  }
  return 'auto';
}

function renderCreatePrefs() {
  const mode = readCreateLocal('mode', 'quick');
  $('createMode').value = CREATE_MODES.includes(mode) ? mode : 'quick';

  const writer = $('createWriter');
  const current = readWriterPreference();
  writer.innerHTML = writerOptionsHtml();
  if (![...writer.options].some(o => o.value === current)) {
    const extra = document.createElement('option');
    const modelId = current.replace(/^model:/, '');
    extra.value = current;
    extra.textContent = `Model — ${modelId} (not in the current catalog)`;
    writer.append(extra);
  }
  writer.value = current;
}

async function handleCreatePrefsSave(event) {
  event.preventDefault();
  const mode = $('createMode').value;
  if (!CREATE_MODES.includes(mode)) { setFeedback('createPrefsFeedback', 'Choose a valid creation mode.', 'error'); return; }
  const raw = $('createWriter').value;
  let choice = null;
  if (raw === 'mock') choice = { kind: 'mock' };
  else if (raw.startsWith('model:')) choice = { kind: 'model', model: raw.slice(6) };
  else if (raw !== 'auto') { setFeedback('createPrefsFeedback', 'Choose a valid default writer.', 'error'); return; }

  const okMode = writeCreateLocal('mode', mode);
  const okChoice = choice ? writeCreateLocal('providerChoice', choice) : clearCreateLocal('providerChoice');
  if (!okMode || !okChoice) {
    setFeedback('createPrefsFeedback', 'This browser is blocking local storage, so Create defaults could not be saved.', 'error');
    return;
  }
  const chosenModel = choice?.kind === 'model' ? catalogModels().find(m => m.id === choice.model) : null;
  let message = 'Saved in this browser. Create reads these preferences when it loads, for new projects.';
  if (choice?.kind === 'mock') message += ' New projects will use the labelled built-in demo writer (no model calls).';
  else if (choice?.kind === 'model') message += chosenModel?.configured ? ` New projects will use ${chosenModel.name}.` : ' The chosen model is not ready yet (it needs a key), so Create will show it as not ready.';
  setFeedback('createPrefsFeedback', message, choice?.kind === 'model' && !chosenModel?.configured ? 'warning' : 'success');
  setShellSave('saved', 'Browser defaults saved');
}

function handleCreatePrefsReset() {
  const ok = clearCreateLocal('mode') && clearCreateLocal('providerChoice');
  renderCreatePrefs();
  setFeedback('createPrefsFeedback', ok ? 'Reset. Create will use its defaults: Quick Create and the automatic server model.' : 'This browser is blocking local storage, so preferences could not be reset.', ok ? 'success' : 'error');
  setShellSave('saved', 'Browser defaults reset');
}

function renderDirectorServer() {
  const s = state.settings || {};
  const temp = Number.isFinite(Number(s.temperature)) ? Number(s.temperature) : 0.7;
  const maxTokens = Number.isFinite(Number(s.maxTokens)) ? Number(s.maxTokens) : 32000;
  $('serverTemperature').value = String(temp);
  $('serverMaxTokens').value = String(maxTokens);
  $('allowCustomLooks').checked = s.allowCustomLooks === true;
}

async function handleDirectorServerSave(event) {
  event.preventDefault();
  const temperature = Number($('serverTemperature').value);
  const maxTokens = Number($('serverMaxTokens').value);
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2) {
    setFeedback('directorServerFeedback', 'Temperature must be a number between 0 and 2.', 'error');
    $('serverTemperature').focus();
    return;
  }
  if (!Number.isInteger(maxTokens) || maxTokens < 16 || maxTokens > 64000) {
    setFeedback('directorServerFeedback', 'Max tokens must be a whole number between 16 and 64000.', 'error');
    $('serverMaxTokens').focus();
    return;
  }
  const button = $('saveDirectorServerBtn');
  button.disabled = true;
  setFeedback('directorServerFeedback', 'Saving server parameters…', '');
  setShellSave('saving', 'Saving Director parameters…');
  try {
    await api('/api/settings', { method: 'PUT', body: { temperature, maxTokens, allowCustomLooks: $('allowCustomLooks').checked } });
    await reloadCatalog();
    renderDirectorServer();
    setFeedback('directorServerFeedback', `Saved. Server defaults are temperature ${state.settings?.temperature ?? temperature} and ${state.settings?.maxTokens ?? maxTokens} max tokens per call.`, 'success');
    setShellSave('saved', 'Director parameters saved');
    notify('Server Director parameters saved.', 'success');
  } catch (error) {
    setFeedback('directorServerFeedback', `Could not save Director parameters: ${friendlyError(error)}`, 'error');
    setShellSave('error', 'Save failed');
  } finally {
    button.disabled = false;
  }
}

/* ------------------------------------------------------------------ audio */

function renderAudio() {
  const box = $('audioStatus');
  if (state.errors.sound) {
    box.innerHTML = `<div class="st-callout st-callout-warn"><strong>Audio status unavailable.</strong><span>${esc(state.errors.sound)} The sound panel in the Control room remains the source of truth.</span></div>`;
    return;
  }
  const s = state.sound;
  if (!s) { box.innerHTML = '<p class="st-muted">Loading audio status…</p>'; return; }
  const d = s.defaults || {};
  box.innerHTML = `
    <dl class="st-kv st-kv-inline">
      ${kvRow('Engine', esc(s.engine || '—'))}
      ${kvRow('Voice synthesis', esc(s.voice || 'disabled') === 'disabled' ? 'Disabled (release policy)' : esc(s.voice))}
      ${kvRow('Paid audio providers', s.paidProviders ? 'Enabled' : 'None — procedural synthesis only')}
      ${kvRow('Sample rate / channels', `${Number.isFinite(Number(s.sampleRate)) ? Number(s.sampleRate).toLocaleString() + ' Hz' : '—'} · ${esc(s.channels ?? '—')} channels`)}
      ${kvRow('Sound recipes', `${esc(s.catalog ?? '—')} catalog · ${esc(s.cueRecipes ?? '—')} cue recipes`)}
      ${kvRow('Mix defaults', [d.targetLufs !== undefined ? `target ${esc(d.targetLufs)} LUFS` : '', d.ceilingDb !== undefined ? `ceiling ${esc(d.ceilingDb)} dB` : '', d.duck !== undefined ? `ducking ${d.duck ? 'on' : 'off'}${d.duckOn ? ` (${esc(d.duckOn)})` : ''}` : ''].filter(Boolean).join(' · ') || '—')}
    </dl>
    <ul class="st-note-list">
      <li>Playback starts <strong>Off</strong> in Create and Control previews; preparing a clip never starts playback, and nothing plays until you press Play.</li>
      <li>No persisted browser audio preference exists in this release, so this page does not offer sound-on or volume toggles that would not be honoured elsewhere.</li>
      <li>Use <a href="/control.html#sound">Control room · Sound</a> to choose mock tones, a local recording, or an operator-configured source per line.</li>
    </ul>`;
}

/* ------------------------------------------------------------------ storage */

function renderStorage() {
  const healthBox = $('storageHealth');
  if (state.errors.health) {
    healthBox.innerHTML = `<div class="st-callout st-callout-error"><strong>Server health unavailable.</strong><span>${esc(state.errors.health)}</span></div>`;
  } else if (!state.health) {
    healthBox.innerHTML = '<p class="st-muted">Loading server health…</p>';
  } else {
    const h = state.health;
    const a = h.assets && typeof h.assets === 'object' ? h.assets : null;
    const assetsLine = !a ? 'Not reported' : a.error ? `Error: ${esc(a.error)}` : `${esc(a.characters ?? '—')} characters · ${esc(a.accessories ?? '—')} accessories · ${esc(a.clothing ?? '—')} clothing · ${esc(a.sprites ?? '—')} sprites`;
    healthBox.innerHTML = `
      <h3>Server health</h3>
      <dl class="st-kv st-kv-inline">
        ${kvRow('Status', h.ok ? pill('OK', 'success') : pill('Unhealthy', 'error'))}
        ${kvRow('Operator listener port', esc(h.port ?? '—'))}
        ${kvRow('Any model provider configured', yesNo(h.keyConfigured))}
        ${kvRow('Catalog / plugins', `${esc(h.models ?? '—')} models · ${esc(h.plugins ?? '—')} plugins`)}
        ${kvRow('Asset library', assetsLine)}
      </dl>
      <p class="st-hint">Process memory counters are not exposed by /api/health; this page does not guess them.</p>`;
  }

  const invBox = $('storageInventory');
  if (state.errors.inventory) {
    const status = state.errors.inventoryStatus;
    const why = status === 403
      ? `Inventory is operator-only and loopback-only, so the server refused this request (HTTP 403: ${state.errors.inventory}). This happens when Studio is opened through a proxy or from another machine.`
      : state.errors.inventory;
    invBox.innerHTML = `<div class="st-callout st-callout-warn"><strong>Storage inventory unavailable.</strong><span>${esc(why)} Render counts and disk usage cannot be shown here. Open <a href="/ops.html">Operations</a> on the trusted operator listener for inventory, retention and recovery.</span></div>`;
    return;
  }
  if (!state.inventory) { invBox.innerHTML = '<p class="st-muted">Loading storage inventory…</p>'; return; }
  const inv = state.inventory;
  const totals = inv.inventory?.totals || {};
  const grades = totals.grades || {};
  const retention = inv.retention || {};
  const rt = retention.totals || {};
  const policy = retention.policy || {};
  const library = inv.library || {};
  const stations = Array.isArray(inv.inventory?.stations) ? inv.inventory.stations : [];
  const stationRows = stations.map(st => `<tr>
      <th scope="row">${esc(st.name || st.stationId)}</th>
      <td>${esc(st.scheduleHealth?.score ?? '—')} <span class="st-muted">${esc(st.scheduleHealth?.grade || '')}</span></td>
      <td>${esc(st.verifiedRenders ?? 0)}</td>
      <td>${esc(st.categories?.readyToAir?.actual ?? (Array.isArray(st.readyEpisodes) ? st.readyEpisodes.length : 0))}</td>
      <td>${esc(Array.isArray(st.gaps) ? st.gaps.length : '—')}</td>
    </tr>`).join('');

  invBox.innerHTML = `
    <h3>Storage &amp; inventory</h3>
    <dl class="st-kv st-kv-inline">
      ${kvRow('Generated', esc(fmtWhen(inv.generatedAt)))}
      ${kvRow('Network revision', esc(inv.revision ?? inv.inventory?.revision ?? '—'))}
      ${kvRow('Stations', `${esc(totals.enabledStations ?? '—')} enabled of ${esc(totals.stations ?? '—')}`)}
      ${kvRow('Verified renders', esc(totals.verifiedRenders ?? '—'))}
      ${kvRow('Average schedule score', totals.averageScore === null || totals.averageScore === undefined ? '—' : `${esc(totals.averageScore)} / 100`)}
      ${kvRow('Schedule grades', `${esc(grades.healthy ?? 0)} healthy · ${esc(grades.watch ?? 0)} watch · ${esc(grades['at-risk'] ?? 0)} at risk · ${esc(grades.disabled ?? 0)} disabled`)}
    </dl>
    <h4>Renders &amp; retention plan (read-only)</h4>
    <dl class="st-kv st-kv-inline">
      ${kvRow('Renders on disk', `${esc(rt.renders ?? 0)} · ${esc(fmtBytes(rt.totalBytes ?? 0))} total`)}
      ${kvRow('Kept by policy', `${esc(rt.keptRenders ?? 0)} · ${esc(fmtBytes(rt.keptBytes ?? 0))}`)}
      ${kvRow('Planned for removal', `${esc(rt.deletedRenders ?? 0)} renders · ${esc(fmtBytes(rt.deletedBytes ?? 0))} · ${esc(rt.tempFiles ?? 0)} temp files`)}
      ${kvRow('Retention limits', `max ${esc(policy.maxRenders ?? '—')} renders · ${esc(fmtBytes(policy.maxBytes ?? 0))} · ${esc(policy.maxAgeDays ?? '—')} days`)}
      ${kvRow('Pinned objects', `${(policy.pins?.renders || []).length} renders · ${(policy.pins?.episodes || []).length} episodes · ${(policy.pins?.stations || []).length} stations`)}
    </dl>
    ${Array.isArray(retention.warnings) && retention.warnings.length ? `<ul class="st-note-list st-note-warn">${retention.warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    <h4>Creative library database</h4>
    <dl class="st-kv st-kv-inline">
      ${kvRow('Database', library.exists ? `${esc(library.total ?? 0)} resources · ${esc(fmtBytes(library.bytes ?? 0))}` : 'Not created yet')}
      ${kvRow('Drafts / requests', `${esc(library.drafts ?? 0)} drafts · ${esc(library.requests ?? 0)} requests`)}
      ${kvRow('Unused published', esc(library.unusedPublished ?? 0))}
    </dl>
    ${stations.length ? `<h4>Stations</h4><div class="st-table-wrap" tabindex="0" role="region" aria-label="Station storage inventory">
      <table class="st-table"><thead><tr><th scope="col">Station</th><th scope="col">Score</th><th scope="col">Verified renders</th><th scope="col">Ready to air</th><th scope="col">Open gaps</th></tr></thead>
      <tbody>${stationRows}</tbody></table></div>` : ''}
    <p class="st-hint">This is the same retention plan shown on <a href="/ops.html">Operations</a>. Nothing is pruned or deleted from Settings.</p>`;
}

/* ------------------------------------------------------------------ appearance */

function applyDensity(density) {
  const value = density === 'compact' ? 'compact' : 'comfortable';
  const page = $('rz-main-target');
  if (page) page.dataset.density = value;
  document.querySelectorAll('input[name="stDensity"]').forEach(input => { input.checked = input.value === value; });
  return value;
}

function initAppearance() {
  const storage = browserStorage();
  const layout = readLayoutPreference(storage, {});
  applyDensity(layout.density);
  document.querySelectorAll('input[name="stDensity"]').forEach(input => {
    input.addEventListener('change', () => {
      if (!input.checked) return;
      const density = applyDensity(input.value);
      writeLayoutPreference(storage, { ...readLayoutPreference(storage, {}), density });
      setFeedback('densityFeedback', density === 'compact'
        ? 'Saved. Compact density is applied to this Settings workspace in this browser.'
        : 'Saved. Comfortable density is applied to this Settings workspace in this browser.', 'success');
      setShellSave('saved', 'Layout preference saved');
    });
  });

  const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const label = $('osReducedMotion');
  const updateMotion = () => {
    if (!label) return;
    label.textContent = mq?.matches ? 'On — animations are reduced automatically' : 'Off — standard motion';
  };
  updateMotion();
  if (mq) {
    if (typeof mq.addEventListener === 'function') mq.addEventListener('change', updateMotion);
    else if (typeof mq.addListener === 'function') mq.addListener(updateMotion);
  }
}

/* ------------------------------------------------------------------ render orchestration */

function renderAllCore() {
  renderOverview();
  renderProviders();
  renderCustomEndpoints();
  renderModels();
  renderCreatePrefs();
  renderDirectorServer();
}

function bindEvents() {
  // Providers
  $('providerList').addEventListener('submit', event => {
    const form = event.target.closest('form[data-provider]');
    if (!form) return;
    event.preventDefault();
    handleProviderSave(form);
  });
  $('providerList').addEventListener('click', event => {
    const testBtn = event.target.closest('[data-test-provider]');
    if (testBtn) { testReadiness('providersFeedback', testBtn.dataset.testProvider); return; }
    const clearBtn = event.target.closest('[data-clear-key]');
    if (clearBtn) handleClearProviderKey(clearBtn);
  });
  $('testReadinessBtn').addEventListener('click', () => testReadiness('providersFeedback'));

  // Custom endpoints
  $('customEndpointForm').addEventListener('submit', handleAddEndpoint);
  $('customEndpointList').addEventListener('click', event => {
    const btn = event.target.closest('[data-remove-endpoint]');
    if (btn) handleRemoveEndpoint(btn);
  });

  // Model selection
  $('modelForm').addEventListener('submit', handleModelSave);
  $('modelProviderFilter').addEventListener('change', event => {
    modelFilter = event.target.value || 'all';
    modelSelection = '';
    if (modelFilter !== 'all') {
      const inFilter = catalogModels().filter(m => m.provider === modelFilter);
      modelSelection = inFilter.find(m => m.id === selectedModelId())?.id || inFilter[0]?.id || '';
    }
    renderModels();
    setFeedback('modelFeedback', '', '');
  });
  $('modelSelect').addEventListener('change', event => {
    modelSelection = event.target.value;
    renderModelDetail();
    renderModelTable();
    renderModels();
    setFeedback('modelFeedback', '', '');
  });
  $('modelTableBody').addEventListener('click', event => {
    const btn = event.target.closest('[data-choose-model]');
    if (!btn) return;
    const id = btn.dataset.chooseModel;
    modelSelection = id;
    const m = catalogModels().find(x => x.id === id);
    if (m && modelFilter !== 'all' && m.provider !== modelFilter) modelFilter = 'all';
    renderModels();
    $('modelSelect').focus();
    setFeedback('modelFeedback', `Selected ${m?.name || id} in the form. Press “Save default model” to store it on the server.`, '');
  });
  $('refreshCatalogBtn').addEventListener('click', async () => {
    const btn = $('refreshCatalogBtn');
    btn.disabled = true;
    setFeedback('modelFeedback', 'Refreshing catalog…', '');
    try {
      await reloadCatalog();
      setFeedback('modelFeedback', 'Catalog refreshed from the server. No inference request was sent.', 'success');
    } catch (error) {
      setFeedback('modelFeedback', `Could not refresh the catalog: ${friendlyError(error)}`, 'error');
    } finally { btn.disabled = false; }
  });

  // Director preferences
  $('createPrefsForm').addEventListener('submit', handleCreatePrefsSave);
  $('resetCreatePrefsBtn').addEventListener('click', handleCreatePrefsReset);
  $('directorServerForm').addEventListener('submit', handleDirectorServerSave);

  // Audio
  $('refreshAudioBtn').addEventListener('click', async () => {
    const btn = $('refreshAudioBtn');
    btn.disabled = true;
    try {
      await loadSound();
      renderAudio();
    } finally { btn.disabled = false; }
  });

  // Storage
  $('refreshStorageBtn').addEventListener('click', async () => {
    const btn = $('refreshStorageBtn');
    btn.disabled = true;
    try {
      await Promise.all([loadHealth(), loadInventory()]);
      renderStorage();
    } finally { btn.disabled = false; }
  });

  // Shortcuts
  $('openShellHelp').addEventListener('click', () => {
    const shell = window.RizzShell;
    if (shell && typeof shell.openHelp === 'function') {
      shell.openHelp();
      setFeedback('shortcutsFeedback', 'Opened the shell help dialog.', '');
    } else {
      setFeedback('shortcutsFeedback', 'The shared shell is not loaded on this page yet. Reload the page to enable its shortcuts and help dialog.', 'warning');
    }
  });

  // Side navigation: reflect the section in view.
  const navLinks = [...document.querySelectorAll('#stNav a[href^="#"]')];
  if ('IntersectionObserver' in window && navLinks.length) {
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of navLinks) link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`);
      }
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
    sections.forEach(section => observer.observe(section));
  }

  // Reload everything.
  $('stReloadAll').addEventListener('click', () => reloadAll({ announce: true }).catch(error => {
    notify(`Could not reload settings: ${friendlyError(error)}`, 'error');
    setShellSave('error', 'Reload failed');
  }));
}

function init() {
  bindEvents();
  initAppearance();
  // Loading placeholders are already in the markup; fetch and render.
  setShellSave('saving', 'Loading settings…');
  reloadAll().then(() => {
    setShellSave('saved', 'All changes saved');
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    if (section) document.getElementById(section)?.scrollIntoView({ block: 'start' });
  }).catch(error => {
    setShellSave('error', 'Could not load settings');
    setFeedback('providersFeedback', `Could not load settings: ${friendlyError(error)}`, 'error');
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
