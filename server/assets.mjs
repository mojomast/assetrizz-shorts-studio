import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { galleryPathCandidates } from "../lib/assetrizz/catalog-sync.mjs";

const PAGES = "https://mojomast.github.io/assetrizz/";
const RAW = "https://raw.githubusercontent.com/mojomast/assetrizz/main/";

const PAGE_PREFIXES = [
  "data/",
  "assets/characters/",
  "assets/accessories/",
  "assets/clothing/",
  "assets/shared/",
  "gallery/",
];

export function createAssetService({ cacheDir, pinSha, root=process.env.ASSETRIZZ_RIGS_ROOT || process.env.ASSETRIZZ_RIG_ROOT || process.env.ASSETRIZZ_ROOT, staticRoot=process.env.ASSETRIZZ_STATIC_ROOT } = {}) {
  let catalog = null;
  let manifest = null;
  let manifestReason = null;
  let indexReady = null;
  let localPromise = null;

  // Local snapshot availability, cached once per service. Remote mode returns
  // null so callers keep their upstream thumbnails and catalog filtering.
  function localAvailability() {
    if (!root) return Promise.resolve(null);
    if (!localPromise) localPromise = (async () => {
      const characters = new Set(), thumbs = new Set(), files = new Set();
      let base;
      try { base = await fsp.realpath(root); } catch { return { characters, thumbs, files }; }
      const list = async (rel) => {
        try { return await fsp.readdir(path.join(base, rel), { withFileTypes: true }); } catch { return []; }
      };
      const isFile = (file) => fsp.stat(file).then(s => s.isFile()).catch(() => false);
      for (const prefix of ["assets/characters", "gallery/assets/characters"]) {
        for (const entry of await list(prefix)) {
          if (!entry.isDirectory()) continue;
          const dir = path.join(base, prefix, entry.name);
          if (!(await isFile(path.join(dir, "rig.json")))) continue;
          characters.add(entry.name);
          if (await isFile(path.join(dir, "thumb.webp"))) thumbs.add(entry.name);
        }
      }
      for (const rel of ["assets/accessories", "assets/clothing", "gallery/assets/accessories", "gallery/assets/clothing"]) {
        for (const entry of await list(rel)) if (entry.isFile()) files.add(rel.replace(/^gallery\//, "") + "/" + entry.name);
      }
      return { characters, thumbs, files };
    })();
    return localPromise;
  }

  function safeRel(rel) {
    const cleaned = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
    if (!cleaned || cleaned.includes("..") || cleaned.includes("\0")) return null;
    return cleaned;
  }

  function upstreamUrl(rel) {
    const pin = pinSha ? String(pinSha) : "";
    // Pinned libraries must not accidentally fetch moving Pages versions of
    // the catalogue, wardrobe or character layers.
    if (pin) return "https://raw.githubusercontent.com/mojomast/assetrizz/" + encodeURIComponent(pin) + "/" + rel;
    if (PAGE_PREFIXES.some((p) => rel === p.slice(0, -1) || rel.startsWith(p))) {
      return PAGES + rel;
    }
    return RAW + rel;
  }

  function cachePath(rel) {
    const hash = crypto.createHash("sha1").update(pinSha ? upstreamUrl(rel) : rel).digest("hex").slice(0, 10);
    return path.join(cacheDir, hash + "-" + rel.replace(/[^\w./-]+/g, "_"));
  }

  async function fetchCached(rel) {
    const safe = safeRel(rel);
    if (!safe) throw new Error("bad asset path");
    const localRoots = [root, staticRoot].filter(Boolean);
    const localRels = galleryPathCandidates(safe);
    for (const localRoot of localRoots) {
      let base;
      try { base = await fsp.realpath(localRoot); } catch { continue; }
      for (const localRel of localRels) {
        try {
          const candidate = path.resolve(base, localRel);
          const file = await fsp.realpath(candidate);
          const relative = path.relative(base, file);
          if (relative.startsWith('..') || path.isAbsolute(relative)) throw new Error('Invalid library path');
          if ((await fsp.stat(file)).isFile()) return { file, rel: safe, cached: true };
        } catch (error) {
          if (String(error.message || error) === 'Invalid library path') throw error;
        }
      }
    }
    const dest = cachePath(safe);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      return { file: dest, rel: safe, cached: true };
    }
    let lastStatus = 404;
    for (const remoteRel of localRels) {
      const url = upstreamUrl(remoteRel);
      const res = await fetch(url, { signal:AbortSignal.timeout(20000),headers: { "User-Agent": "assetrizz-shorts/1.0" } });
      if (!res.ok) {
        lastStatus = res.status;
        if (res.status !== 404) throw new Error("upstream " + res.status + " for " + remoteRel);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      const tmp = dest + ".tmp-" + crypto.randomBytes(3).toString("hex");
      await fsp.mkdir(path.dirname(dest), { recursive: true });
      await fsp.writeFile(tmp, buf);
      await fsp.rename(tmp, dest);
      return { file: dest, rel: safe, cached: false, bytes: buf.length, remoteRel };
    }
    throw new Error("upstream " + lastStatus + " for " + safe);
  }

  async function loadCatalog() {
    if (catalog) return catalog;
    const { file } = await fetchCached("data/catalog.json");
    catalog = JSON.parse(await fsp.readFile(file, "utf8"));
    return catalog;
  }

  async function loadManifest() {
    if (manifest) return manifest;
    let text;
    try {
      const { file } = await fetchCached("assets/manifest.jsonl");
      text = await fsp.readFile(file, "utf8");
    } catch (error) {
      // A missing static manifest is diagnosed, never treated as "no artwork".
      // Callers that need sprites receive an empty list plus manifestStatus().
      manifest = [];
      manifestReason = root || staticRoot ? 'catalog_not_installed' : (error.reason || 'catalog_unavailable');
      return manifest;
    }
    manifest = [];
    manifestReason = null;
    for (const line of text.split("\n")) {
      const s = line.trim();
      if (!s) continue;
      try { manifest.push(JSON.parse(s)); } catch {}
    }
    if (!manifest.length) manifestReason = 'catalog_unavailable';
    return manifest;
  }

  function score(hay, tokens) {
    const h = hay.toLowerCase();
    let s = 0;
    for (const t of tokens) {
      if (!t) continue;
      if (h === t) s += 8;
      else if (h.includes(t)) s += 3;
    }
    return s;
  }

  function expandSearchTokens(query) {
    const raw = String(query || "").toLowerCase().replace(/[_-]+/g, " ");
    const tokens = raw.split(/[^a-z0-9]+/).filter(Boolean);
    const extra = [];
    const joined = tokens.join(" ");
    const synonyms = [
      [/\b(wizard|mage|sorcerer|witch|lich)\b/, ["wizard", "mage", "sorcerer", "witch", "lich"]],
      [/\b(espresso|coffee|cafe|barista|latte)\b/, ["espresso", "coffee", "cafe", "barista"]],
    ];
    for (const [re, words] of synonyms) if (re.test(joined) || tokens.some(t => re.test(t))) extra.push(...words);
    return [...new Set([...tokens, ...extra])];
  }

  async function ensureIndex() {
    if (!indexReady) indexReady = Promise.all([loadCatalog(), loadManifest()]);
    await indexReady;
  }

  async function catalogWithAvailability() {
    const cat = await loadCatalog();
    const local = await localAvailability();
    if (!local) return cat;
    return {
      ...cat,
      characters: (cat.characters || []).map(c => ({
        ...c,
        available: local.characters.has(c.id),
        thumb: local.thumbs.has(c.id) ? "assets/characters/" + c.id + "/thumb.webp" : null,
      })),
      accessories: (cat.accessories || []).map(a => ({ ...a, available: !a.path || local.files.has(a.path) })),
      clothing: (cat.clothing || []).map(c => ({ ...c, available: !c.path || local.files.has(c.path) })),
    };
  }

  async function searchCharacters(query, filters = {}) {
    await loadCatalog();
    const local = await localAvailability();
    const tokens = expandSearchTokens(query);
    const out = [];
    for (const c of catalog.characters) {
      if (local && !local.characters.has(c.id)) continue;
      if (filters.group && c.group !== filters.group) continue;
      if (filters.body_type && c.body_type !== filters.body_type) continue;
      if (filters.theme && c.theme !== filters.theme) continue;
      const hay = [c.id, c.name, c.full_name, c.group, c.body_type, c.theme, ...(c.tags || [])].join(" ");
      const s = tokens.length ? score(hay, tokens) : 1;
      if (s > 0) out.push({ ...c, score: s, kind: "character", source: "assetrizz-rigs", thumb: "assets/characters/" + c.id + "/thumb.webp" });
    }
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, Math.min(200, Number(filters.limit) || 40));
  }

  async function searchAccessories(query, filters = {}) {
    await ensureIndex();
    const local = await localAvailability();
    const tokens = String(query || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    return catalog.accessories
      .filter((a) => !filters.slot || a.slot === filters.slot)
      .filter((a) => !local || !a.path || local.files.has(a.path))
      .map((a) => ({ ...a, score: tokens.length ? score([a.id, a.name, a.slot, ...(a.tags || [])].join(" "), tokens) : 1, kind: "accessory", source: "assetrizz-rigs" }))
      .filter((a) => a.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(200, Number(filters.limit) || 40));
  }

  async function searchClothing(query, filters = {}) {
    await ensureIndex();
    const local = await localAvailability();
    const tokens = String(query || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    return catalog.clothing
      .filter((c) => (!filters.slot || c.slot === filters.slot) && (!filters.body_type || c.body_type === filters.body_type))
      .filter((c) => !local || !c.path || local.files.has(c.path))
      .map((c) => ({ ...c, score: tokens.length ? score([c.id, c.name, c.slot, c.body_type, ...(c.tags || [])].join(" "), tokens) : 1, kind: "clothing", source: "assetrizz-rigs" }))
      .filter((c) => c.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.min(200, Number(filters.limit) || 40));
  }

  async function searchSprites(query, filters = {}) {
    await ensureIndex();
    const tokens = expandSearchTokens(query);
    const out = [];
    for (const row of manifest) {
      if (filters.category && row.category !== filters.category) continue;
      if (filters.style_pack && row.style_pack !== filters.style_pack) continue;
      if (filters.subcategory && row.subcategory !== filters.subcategory) continue;
      const hay = [row.slug, row.category, row.subcategory, row.subject, row.style_pack, row.description, ...(row.tags || [])].join(" ");
      const s = tokens.length ? score(hay, tokens) : 1;
      if (s > 0) out.push({ ...row, score: s, kind: "sprite", source: "assetrizz-static" });
    }
    out.sort((a, b) => b.score - a.score);
    return out.slice(0, Math.min(200, Number(filters.limit) || 40));
  }

  async function searchAssets(query, filters = {}) {
    const kind = filters.kind || filters.category;
    if (kind === "characters" || filters.source === "assetrizz-rigs") return searchCharacters(query, filters);
    if (kind === "accessories") return searchAccessories(query, filters);
    if (kind === "clothing") return searchClothing(query, filters);
    const sprites = await searchSprites(query, filters);
    if (filters.category) return sprites;
    const chars = await searchCharacters(query, { ...filters, limit: 12 });
    return [...chars, ...sprites].slice(0, filters.limit || 40);
  }

  return {
    hasRoot: !!root,
    fetchCached, loadCatalog, loadManifest, searchCharacters, searchSprites,
    searchAccessories, searchClothing, searchAssets, catalogWithAvailability, safeRel, upstreamUrl, expandSearchTokens,
    manifestStatus: async () => {
      await loadManifest();
      return {
        installed: Array.isArray(manifest) && manifest.length > 0,
        reason: manifestReason || (manifest.length ? null : 'catalog_not_installed'),
        entryCount: manifest.length,
      };
    },
    stats: async () => {
      await ensureIndex();
      return {
        characters: catalog.characters.length,
        accessories: catalog.accessories.length,
        clothing: catalog.clothing.length,
        sprites: manifest.length,
        manifestReason,
      };
    },
  };
}
