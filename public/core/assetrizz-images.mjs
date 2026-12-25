// Shared AssetRizz image cache for browser Canvas2D and headless export.
// Draw paths stay synchronous: callers preload, then scenery/tv-stage read.

const images = new Map();
const pending = new Map();

export function assetImageKey(path) {
  return String(path || '').replace(/^\/+/, '');
}

export function setAssetImage(path, image) {
  const key = assetImageKey(path);
  if (!key) return null;
  if (image) images.set(key, image);
  else images.delete(key);
  return image || null;
}

export function getAssetImage(path) {
  return images.get(assetImageKey(path)) || null;
}

export function hasAssetImage(path) {
  return images.has(assetImageKey(path));
}

export function clearAssetImages() {
  images.clear();
  pending.clear();
}

export function collectEpisodeAssetPaths(episode) {
  const paths = new Set();
  const scenes = episode?.studio?.assetrizz?.scenes || {};
  for (const binding of Object.values(scenes)) {
    if (binding?.background?.path) paths.add(binding.background.path);
    for (const layer of binding?.parallax?.layers || []) {
      if (layer?.path) paths.add(layer.path);
    }
    for (const prop of Object.values(binding?.props || {})) {
      if (prop?.path) paths.add(prop.path);
    }
    for (const held of binding?.handProps || []) {
      if (held?.path) paths.add(held.path);
    }
  }
  return [...paths];
}

export async function preloadEpisodeAssetImages(episode, loader) {
  const paths = collectEpisodeAssetPaths(episode);
  await Promise.all(paths.map(async (path) => {
    if (images.has(path)) return images.get(path);
    if (pending.has(path)) return pending.get(path);
    const job = Promise.resolve()
      .then(() => (typeof loader === 'function' ? loader(path) : null))
      .then((image) => {
        if (image) images.set(path, image);
        pending.delete(path);
        return image || null;
      })
      .catch(() => {
        pending.delete(path);
        return null;
      });
    pending.set(path, job);
    return job;
  }));
  return paths;
}

export function ensureEpisodeAssetImages(episode, redraw) {
  if (typeof document === 'undefined') return;
  const paths = collectEpisodeAssetPaths(episode).filter((path) => !images.has(path) && !pending.has(path));
  if (!paths.length) return;
  Promise.all(paths.map((path) => {
    const job = new Promise((resolve) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        images.set(path, image);
        pending.delete(path);
        resolve(image);
      };
      const encoded = path.split('/').map(encodeURIComponent).join('/');
      const studioSrc = `/api/assetrizz/file/${encoded}`;
      const publishedSrc = typeof document !== 'undefined' && document.baseURI
        ? new URL(`assets/assetrizz/${encoded}`, document.baseURI).href
        : studioSrc;
      image.onerror = () => {
        if (image.src !== publishedSrc && publishedSrc !== studioSrc) {
          image.src = publishedSrc;
          return;
        }
        pending.delete(path);
        resolve(null);
      };
      image.src = studioSrc;
    });
    pending.set(path, job);
    return job;
  })).then(() => {
    if (typeof redraw === 'function') redraw();
  });
}
