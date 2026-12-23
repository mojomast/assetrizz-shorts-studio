// Unified human asset browser for AssetRizz static artwork and the local
// creative library. Mountable ES module; filter/query helpers are pure so
// Node tests can exercise the contract without a DOM.

export const SEARCH_ENDPOINT = '/api/assetrizz/search';
export const AVAILABILITY_ENDPOINT = '/api/assetrizz/availability';

export const FILTER_KEYS = Object.freeze([
  'category',
  'subject',
  'stylePack',
  'resolution',
  'transparency',
  'backgroundType',
  'compatibility',
  'source',
  'availability',
  'favorites',
  'recentlyUsed',
]);

export const BACKGROUND_TYPES = Object.freeze(['complete_scene', 'parallax', 'any']);
export const SOURCE_FILTERS = Object.freeze(['assetrizz', 'creative_library', 'any']);

const FAVORITES_KEY = 'rizztv.assetBrowser.favorites';
const RECENT_KEY = 'rizztv.assetBrowser.recent';

const isObj = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function text(value) {
  return String(value ?? '').trim();
}

function lower(value) {
  return text(value).toLowerCase();
}

function readStore(key, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or quota */
  }
}

export function normalizeFilters(input = {}) {
  const src = isObj(input) ? input : {};
  return {
    q: text(src.q || src.query || ''),
    category: text(src.category || ''),
    subject: text(src.subject || ''),
    stylePack: text(src.stylePack || src.style_pack || src.style || ''),
    resolution: text(src.resolution || ''),
    transparency: text(src.transparency || ''),
    backgroundType: text(src.backgroundType || src.background_type || ''),
    compatibility: text(src.compatibility || ''),
    source: text(src.source || ''),
    availability: text(src.availability || ''),
    favorites: src.favorites === true || src.favorites === 'true' || src.favorites === '1',
    recentlyUsed: src.recentlyUsed === true || src.recentlyUsed === 'true' || src.recentlyUsed === '1',
    limit: Number.isFinite(Number(src.limit)) ? Math.max(1, Math.min(200, Number(src.limit))) : 48,
    offset: Number.isFinite(Number(src.offset)) ? Math.max(0, Number(src.offset)) : 0,
  };
}

export function buildSearchQuery(input = {}) {
  const filters = normalizeFilters(input);
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value === true) params.set(key, '1');
    else if (value) params.set(key, String(value));
  }
  params.set('limit', String(filters.limit));
  params.set('offset', String(filters.offset));
  return {
    endpoint: SEARCH_ENDPOINT,
    availabilityEndpoint: AVAILABILITY_ENDPOINT,
    filters,
    params,
    url: `${SEARCH_ENDPOINT}?${params.toString()}`,
  };
}

function assetId(asset) {
  return text(asset?.slug || asset?.id || asset?.path || asset?.name);
}

function assetHaystack(asset) {
  return lower([
    asset?.slug, asset?.id, asset?.name, asset?.subject, asset?.category,
    asset?.subcategory, asset?.style_pack, asset?.stylePack, asset?.description,
    ...(asArray(asset?.tags)),
  ].filter(Boolean).join(' '));
}

function resolutionBucket(asset) {
  const width = Number(asset?.width) || 0;
  const height = Number(asset?.height) || 0;
  const max = Math.max(width, height);
  if (!max) return '';
  if (max <= 64) return 'icon';
  if (max <= 256) return 'small';
  if (max <= 768) return 'medium';
  if (max <= 1280) return 'hd';
  return 'large';
}

function backgroundTypeOf(asset) {
  const category = lower(asset?.category);
  const subcategory = lower(asset?.subcategory);
  const path = lower(asset?.path || asset?.slug);
  if (category !== 'backgrounds' && !path.includes('/backgrounds/')) return '';
  if (subcategory.includes('parallax') || path.includes('/parallax') || asset?.layer || asset?.parallax) return 'parallax';
  return 'complete_scene';
}

function isTransparent(asset) {
  if (asset?.transparent === true || asset?.transparency === true) return true;
  if (asset?.transparent === false || asset?.transparency === false) return false;
  const category = lower(asset?.category);
  return !['backgrounds', 'tiles'].includes(category);
}

export function matchesFilters(asset, input = {}, state = {}) {
  if (!asset) return false;
  const filters = normalizeFilters(input);
  const hay = assetHaystack(asset);
  if (filters.q && !filters.q.toLowerCase().split(/\s+/).every(token => hay.includes(token))) return false;
  if (filters.category && lower(asset.category) !== lower(filters.category)) return false;
  if (filters.subject && !hay.includes(lower(filters.subject).replace(/[_-]+/g, ' '))) return false;
  if (filters.stylePack && lower(asset.style_pack || asset.stylePack) !== lower(filters.stylePack)) return false;
  if (filters.resolution && resolutionBucket(asset) !== lower(filters.resolution) && String(asset.width) !== filters.resolution) return false;
  if (filters.transparency === 'transparent' && !isTransparent(asset)) return false;
  if (filters.transparency === 'opaque' && isTransparent(asset)) return false;
  if (filters.backgroundType && filters.backgroundType !== 'any') {
    if (backgroundTypeOf(asset) !== filters.backgroundType) return false;
  }
  if (filters.compatibility && lower(asset.compatibility || asset.style_pack || asset.stylePack) !== lower(filters.compatibility)
    && !hay.includes(lower(filters.compatibility))) return false;
  if (filters.source && filters.source !== 'any' && lower(asset.source || 'assetrizz') !== lower(filters.source)) return false;
  if (filters.availability === 'local' && asset.localAvailable === false) return false;
  if (filters.availability === 'missing' && asset.localAvailable !== false && asset.available !== false) return false;
  if (filters.availability === 'remote' && asset.remoteAvailable === false) return false;
  const id = assetId(asset);
  if (filters.favorites && !asArray(state.favorites).includes(id)) return false;
  if (filters.recentlyUsed && !asArray(state.recentlyUsed).includes(id)) return false;
  return true;
}

export function filterAssets(items, input = {}, state = {}) {
  return asArray(items).filter(asset => matchesFilters(asset, input, state));
}

export function thumbnailUrl(asset, availability = {}) {
  if (asset?.thumb) return asset.thumb;
  if (asset?.thumbnail) return asset.thumbnail;
  const slug = assetId(asset);
  if (availability?.thumbnailBase && slug) return `${availability.thumbnailBase.replace(/\/$/, '')}/${encodeURIComponent(slug)}`;
  if (asset?.path) return `/api/assetrizz/file?path=${encodeURIComponent(asset.path)}`;
  return '';
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'className') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  for (const child of children.flat()) {
    if (child === undefined || child === null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function optionList(select, values, current, anyLabel = 'Any') {
  select.replaceChildren(new Option(anyLabel, ''));
  for (const value of values) select.add(new Option(String(value), String(value)));
  select.value = current || '';
}

export function mountAssetBrowser(root, options = {}) {
  if (!root) throw new Error('mountAssetBrowser requires a root element');
  if (typeof document === 'undefined') throw new Error('mountAssetBrowser requires a document');

  const callbacks = {
    onApplyBackground: options.onApplyBackground || options.onDragBackground || null,
    onAddProp: options.onAddProp || options.onDragProp || null,
    onAttachHandProp: options.onAttachHandProp || null,
    onReplaceProp: options.onReplaceProp || null,
    onSwapStyle: options.onSwapStyle || null,
    onLockResource: options.onLockResource || null,
    onSaveSet: options.onSaveSet || null,
    onUndoBoundary: options.onUndoBoundary || null,
    onSelect: options.onSelect || null,
  };

  const state = {
    filters: normalizeFilters(options.filters || {}),
    items: [],
    selected: null,
    availability: null,
    favorites: readStore(FAVORITES_KEY, []),
    recentlyUsed: readStore(RECENT_KEY, []),
    undoStack: [],
    loading: false,
    error: '',
  };

  const searchInput = el('input', { className: 'rz-input rz-ab-search', type: 'search', placeholder: 'Search AssetRizz and the creative library', 'aria-label': 'Search assets' });
  const categorySelect = el('select', { className: 'rz-input', 'aria-label': 'Category' });
  const subjectInput = el('input', { className: 'rz-input', type: 'text', placeholder: 'Subject', 'aria-label': 'Subject' });
  const styleSelect = el('select', { className: 'rz-input', 'aria-label': 'Style pack' });
  const resolutionSelect = el('select', { className: 'rz-input', 'aria-label': 'Resolution' });
  const transparencySelect = el('select', { className: 'rz-input', 'aria-label': 'Transparency' });
  const backgroundSelect = el('select', { className: 'rz-input', 'aria-label': 'Background type' });
  const compatibilityInput = el('input', { className: 'rz-input', type: 'text', placeholder: 'Compatibility', 'aria-label': 'Compatibility' });
  const sourceSelect = el('select', { className: 'rz-input', 'aria-label': 'Source' });
  const availabilitySelect = el('select', { className: 'rz-input', 'aria-label': 'Availability' });
  const favoritesToggle = el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', 'aria-pressed': 'false' }, 'Favorites');
  const recentToggle = el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', 'aria-pressed': 'false' }, 'Recently used');
  const status = el('p', { className: 'rz-ab-status', role: 'status' });
  const grid = el('div', { className: 'rz-ab-grid', role: 'list' });
  const preview = el('aside', { className: 'rz-ab-preview', hidden: true });
  const undoBtn = el('button', { className: 'rz-btn rz-btn-ghost rz-btn-sm', type: 'button' }, 'Undo');

  optionList(categorySelect, options.categories || ['backgrounds', 'props', 'furniture', 'icons', 'visual_effects', 'vehicles', 'buildings', 'foliage', 'decals'], '');
  optionList(styleSelect, options.stylePacks || [], '');
  optionList(resolutionSelect, ['icon', 'small', 'medium', 'hd', 'large'], '');
  optionList(transparencySelect, ['transparent', 'opaque'], '');
  optionList(backgroundSelect, ['complete_scene', 'parallax'], '');
  optionList(sourceSelect, ['assetrizz', 'creative_library'], '');
  optionList(availabilitySelect, ['local', 'remote', 'missing'], '');

  const shell = el('section', { className: 'rz-ab', 'aria-label': 'Asset browser' },
    el('header', { className: 'rz-ab-head' },
      el('div', {},
        el('p', { className: 'rz-eyebrow', text: 'RizzTV Studio · Creative resources' }),
        el('h2', { className: 'rz-ab-title', text: 'Asset browser' }),
        el('p', { className: 'rz-ab-sub', text: 'Search AssetRizz artwork and the local creative library. Procedural fallbacks stay disclosed.' }),
      ),
      el('div', { className: 'rz-ab-head-actions' }, undoBtn),
    ),
    el('div', { className: 'rz-toolbar rz-ab-toolbar' },
      searchInput, categorySelect, subjectInput, styleSelect, resolutionSelect,
      transparencySelect, backgroundSelect, compatibilityInput, sourceSelect,
      availabilitySelect, favoritesToggle, recentToggle,
    ),
    status,
    el('div', { className: 'rz-ab-body' }, grid, preview),
  );

  root.replaceChildren(shell);

  const observer = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const img = entry.target;
        if (img.dataset.src && !img.getAttribute('src')) {
          img.setAttribute('src', img.dataset.src);
        }
        observer.unobserve(img);
      }
    }, { root: grid, rootMargin: '120px' })
    : null;

  function currentFilters() {
    return normalizeFilters({
      q: searchInput.value,
      category: categorySelect.value,
      subject: subjectInput.value,
      stylePack: styleSelect.value,
      resolution: resolutionSelect.value,
      transparency: transparencySelect.value,
      backgroundType: backgroundSelect.value,
      background_type: backgroundSelect.value,
      compatibility: compatibilityInput.value,
      source: sourceSelect.value,
      availability: availabilitySelect.value,
      favorites: favoritesToggle.getAttribute('aria-pressed') === 'true',
      recentlyUsed: recentToggle.getAttribute('aria-pressed') === 'true',
      limit: options.limit || 48,
    });
  }

  function rememberRecent(asset) {
    const id = assetId(asset);
    state.recentlyUsed = [id, ...state.recentlyUsed.filter(item => item !== id)].slice(0, 40);
    writeStore(RECENT_KEY, state.recentlyUsed);
  }

  function pushUndo(label, snapshot) {
    state.undoStack.push({ label, snapshot, at: Date.now() });
    if (typeof callbacks.onUndoBoundary === 'function') {
      callbacks.onUndoBoundary({ label, snapshot });
    }
  }

  function emitAction(name, asset, extra = {}) {
    rememberRecent(asset);
    const payload = { asset, action: name, ...extra };
    const handler = callbacks[name];
    if (typeof handler === 'function') handler(payload);
    root.dispatchEvent(new CustomEvent(`assetrizz:${name}`, { detail: payload, bubbles: true }));
    return payload;
  }

  function renderPreview(asset) {
    state.selected = asset;
    if (!asset) {
      preview.hidden = true;
      preview.replaceChildren();
      return;
    }
    preview.hidden = false;
    const img = el('img', {
      className: 'rz-ab-preview-image',
      alt: asset.subject || asset.name || assetId(asset),
      src: thumbnailUrl(asset, state.availability || {}),
    });
    const rationale = asset.rationale || asset.reason || `${asset.source || 'assetrizz'} · ${asset.style_pack || asset.stylePack || 'unspecified style'}`;
    preview.replaceChildren(
      img,
      el('h3', { text: asset.subject || asset.name || assetId(asset) }),
      el('p', { className: 'rz-ab-meta', text: `${asset.category || 'asset'} · ${asset.style_pack || asset.stylePack || 'style n/a'} · ${asset.width || '?'}×${asset.height || '?'}` }),
      el('p', { className: 'rz-badge', dataset: { tone: asset.priority === 'procedural_svg' ? 'warning' : 'info' }, text: rationale }),
      el('div', { className: 'rz-ab-actions' },
        el('button', { className: 'rz-btn rz-btn-primary rz-btn-sm', type: 'button', onClick: () => { pushUndo('apply-background', asset); emitAction('onApplyBackground', asset); } }, 'Use as background'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => { pushUndo('add-prop', asset); emitAction('onAddProp', asset); } }, 'Add prop'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => { pushUndo('attach-hand-prop', asset); emitAction('onAttachHandProp', asset, { characterId: options.characterId || null }); } }, 'Attach to hand'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => { pushUndo('replace-prop', asset); emitAction('onReplaceProp', asset); } }, 'Replace selected'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => { pushUndo('swap-style', asset); emitAction('onSwapStyle', asset, { stylePack: asset.style_pack || asset.stylePack }); } }, 'Swap style'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => emitAction('onLockResource', asset) }, 'Lock resource'),
        el('button', { className: 'rz-btn rz-btn-secondary rz-btn-sm', type: 'button', onClick: () => emitAction('onSaveSet', asset, { composition: options.composition || null }) }, 'Save as set'),
      ),
    );
    if (typeof callbacks.onSelect === 'function') callbacks.onSelect(asset);
  }

  function renderGrid(items) {
    grid.replaceChildren();
    if (!items.length) {
      grid.append(el('p', { className: 'rz-ab-empty', text: state.error || 'No assets match the current filters.' }));
      return;
    }
    for (const asset of items) {
      const id = assetId(asset);
      const card = el('article', {
        className: 'rz-asset-card rz-ab-card',
        role: 'listitem',
        draggable: 'true',
        dataset: { id, category: asset.category || '', source: asset.source || 'assetrizz' },
      });
      const thumbWrap = el('div', { className: 'rz-asset-thumb' });
      const src = thumbnailUrl(asset, state.availability || {});
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
      if (src) {
        img.dataset.src = src;
        if (observer) observer.observe(img);
        else img.src = src;
      }
      thumbWrap.append(img);
      if (asset.rationale || asset.priority) {
        thumbWrap.append(el('span', { className: 'rz-badge', dataset: { tone: 'accent' }, text: asset.priority || asset.source || 'match' }));
      }
      const fav = el('button', {
        className: 'rz-btn rz-btn-ghost rz-btn-sm rz-ab-fav',
        type: 'button',
        'aria-label': state.favorites.includes(id) ? 'Remove favorite' : 'Add favorite',
        onClick: event => {
          event.stopPropagation();
          state.favorites = state.favorites.includes(id)
            ? state.favorites.filter(item => item !== id)
            : [...state.favorites, id];
          writeStore(FAVORITES_KEY, state.favorites);
          renderGrid(filterAssets(state.items, currentFilters(), state));
        },
      }, state.favorites.includes(id) ? '★' : '☆');
      card.append(
        thumbWrap,
        el('div', { className: 'rz-asset-body' },
          el('h3', { className: 'rz-asset-title', text: asset.subject || asset.name || id }),
          el('p', { className: 'rz-asset-meta', text: `${asset.category || 'asset'} · ${asset.style_pack || asset.stylePack || '—'} · ${asset.source || 'assetrizz'}` }),
        ),
        fav,
      );
      card.addEventListener('click', () => renderPreview(asset));
      card.addEventListener('dragstart', event => {
        event.dataTransfer?.setData('application/json', JSON.stringify(asset));
        event.dataTransfer?.setData('text/plain', id);
        const kind = lower(asset.category) === 'backgrounds' ? 'background' : 'prop';
        event.dataTransfer?.setData('application/x-rizztv-asset', kind);
      });
      card.addEventListener('dblclick', () => {
        if (lower(asset.category) === 'backgrounds') emitAction('onApplyBackground', asset);
        else emitAction('onAddProp', asset);
      });
      grid.append(card);
    }
  }

  async function refreshAvailability() {
    try {
      const res = await fetch(AVAILABILITY_ENDPOINT, { credentials: 'same-origin' });
      state.availability = await res.json().catch(() => ({}));
      if (!res.ok) {
        status.textContent = state.availability?.error || `Availability HTTP ${res.status}`;
        return;
      }
      const count = state.availability.manifestEntryCount ?? state.availability.entryCount;
      const local = state.availability.locallyAvailableFiles ?? state.availability.localFiles;
      const catalog = state.availability.catalogStatus || state.availability.status || (state.availability.catalogInstalled === false ? 'catalog not installed' : 'ready');
      status.textContent = `Catalog ${catalog}${count != null ? ` · ${count} entries` : ''}${local != null ? ` · ${local} local files` : ''}`;
    } catch (error) {
      status.textContent = `Availability unavailable: ${error.message}`;
    }
  }

  async function search() {
    state.loading = true;
    state.error = '';
    state.filters = currentFilters();
    const query = buildSearchQuery(state.filters);
    status.textContent = 'Searching…';
    try {
      const res = await fetch(query.url, { credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const remoteItems = asArray(data.results || data.items || data.assets || data.candidates);
      const libraryItems = asArray(options.libraryItems);
      state.items = [...remoteItems, ...libraryItems];
      const visible = filterAssets(state.items, state.filters, state);
      renderGrid(visible);
      status.textContent = `${visible.length} shown · ${state.items.length} loaded`;
    } catch (error) {
      state.error = error.message;
      const fallback = filterAssets(asArray(options.libraryItems), state.filters, state);
      state.items = fallback;
      renderGrid(fallback);
      status.textContent = `Search unavailable (${error.message}). Showing local matches only.`;
    } finally {
      state.loading = false;
    }
  }

  function bindFilters() {
    const rerun = () => { search(); };
    searchInput.addEventListener('input', () => {
      clearTimeout(searchInput._timer);
      searchInput._timer = setTimeout(rerun, 180);
    });
    for (const node of [categorySelect, styleSelect, resolutionSelect, transparencySelect, backgroundSelect, sourceSelect, availabilitySelect]) {
      node.addEventListener('change', rerun);
    }
    subjectInput.addEventListener('change', rerun);
    compatibilityInput.addEventListener('change', rerun);
    favoritesToggle.addEventListener('click', () => {
      const next = favoritesToggle.getAttribute('aria-pressed') !== 'true';
      favoritesToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
      rerun();
    });
    recentToggle.addEventListener('click', () => {
      const next = recentToggle.getAttribute('aria-pressed') !== 'true';
      recentToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
      rerun();
    });
    undoBtn.addEventListener('click', () => {
      const last = state.undoStack.pop();
      if (!last) return;
      if (typeof callbacks.onUndoBoundary === 'function') callbacks.onUndoBoundary({ undo: true, ...last });
      root.dispatchEvent(new CustomEvent('assetrizz:undo', { detail: last, bubbles: true }));
    });
  }

  bindFilters();
  refreshAvailability();
  search();

  return {
    refresh: search,
    getState: () => ({ ...state, filters: currentFilters() }),
    destroy() {
      observer?.disconnect();
      root.replaceChildren();
    },
    applyBackground: asset => emitAction('onApplyBackground', asset),
    addProp: asset => emitAction('onAddProp', asset),
  };
}

export default mountAssetBrowser;
