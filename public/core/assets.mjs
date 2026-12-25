const imgCache = new Map();
const jsonCache = new Map();

export function rizzUrl(rel) {
  if (!rel) return "";
  if (/^(https?:|data:|blob:|\/)/.test(rel)) return rel;
  const clean = rel.replace(/^\/+/, "");
  if (typeof document !== "undefined" && document.baseURI) {
    return new URL("assets/rizz/" + clean, document.baseURI).href;
  }
  return "/assets/rizz/" + clean;
}

export function loadImage(url) {
  const src = rizzUrl(url);
  if (!src) return Promise.resolve(null);
  if (imgCache.has(src)) return imgCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imgCache.set(src, p);
  return p;
}

export async function loadJson(url) {
  const src = rizzUrl(url);
  if (jsonCache.has(src)) return jsonCache.get(src);
  const p = fetch(src).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  jsonCache.set(src, p);
  return p;
}

export async function loadCatalog() {
  const src = "/api/assets/catalog";
  if (jsonCache.has(src)) return jsonCache.get(src);
  const p = fetch(src).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((cat) => cat || loadJson("data/catalog.json"));
  jsonCache.set(src, p);
  return p;
}
