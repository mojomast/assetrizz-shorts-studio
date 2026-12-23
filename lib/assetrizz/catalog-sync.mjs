// Pinned lazy retrieval and optional full-library synchronization.
// Never copies upstream binaries into the Studio git tree; files land in a
// cache or an independently configured snapshot/static root.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  PINNED_ASSETRIZZ_COMMIT,
  ASSETRIZZ_SOURCE_REPO,
  resolveAssetRoots,
  detectLayout,
} from './availability.mjs';

export { PINNED_ASSETRIZZ_COMMIT, ASSETRIZZ_SOURCE_REPO };

const USER_AGENT = 'assetrizz-shorts-studio/1.0';

export function pinnedRawUrl(rel, commit = PINNED_ASSETRIZZ_COMMIT) {
  const cleaned = String(rel || '').replace(/^\/+/, '');
  return `https://raw.githubusercontent.com/mojomast/assetrizz/${commit}/${cleaned}`;
}

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function safeRel(rel) {
  const cleaned = String(rel || '').replace(/^\/+/, '').replace(/\\/g, '/');
  if (!cleaned || cleaned.includes('..') || cleaned.includes('\0')) return null;
  return cleaned;
}

function cacheFileFor(cacheDir, commit, rel) {
  const hash = crypto.createHash('sha1').update(`${commit}:${rel}`).digest('hex').slice(0, 12);
  return path.join(cacheDir, commit.slice(0, 12), hash + '-' + rel.replace(/[^\w./-]+/g, '_'));
}

async function writeAtomic(dest, buf) {
  await fsp.mkdir(path.dirname(dest), { recursive: true });
  const tmp = dest + '.tmp-' + crypto.randomBytes(3).toString('hex');
  await fsp.writeFile(tmp, buf);
  await fsp.rename(tmp, dest);
}

async function writeSyncState(cacheDir, patch) {
  await fsp.mkdir(cacheDir, { recursive: true });
  const file = path.join(cacheDir, 'sync-state.json');
  let current = {};
  try { current = JSON.parse(await fsp.readFile(file, 'utf8')); } catch { /* first sync */ }
  const next = { ...current, ...patch, lastSyncAt: new Date().toISOString() };
  await writeAtomic(file, Buffer.from(JSON.stringify(next, null, 2)));
  return next;
}

export function galleryPathCandidates(rel) {
  const cleaned = safeRel(rel);
  if (!cleaned) return [];
  const out = [cleaned];
  if (cleaned === 'data/catalog.json') out.push('gallery/data/catalog.json');
  if (cleaned === 'gallery/data/catalog.json') out.push('data/catalog.json');
  if (/^assets\/(characters|accessories|clothing|shared)\//.test(cleaned)) out.push('gallery/' + cleaned);
  if (/^gallery\/assets\/(characters|accessories|clothing|shared)\//.test(cleaned)) out.push(cleaned.slice('gallery/'.length));
  return [...new Set(out)];
}

export function upstreamPathForLocal(rel, layoutKind) {
  const cleaned = safeRel(rel);
  if (!cleaned) return null;
  if (layoutKind === 'character_snapshot' || layoutKind === 'studio_snapshot' || !layoutKind || layoutKind === 'missing') {
    if (cleaned === 'data/catalog.json') return 'gallery/data/catalog.json';
    if (cleaned.startsWith('assets/characters/')
      || cleaned.startsWith('assets/accessories/')
      || cleaned.startsWith('assets/clothing/')
      || cleaned.startsWith('assets/shared/')) {
      return 'gallery/' + cleaned;
    }
  }
  return cleaned;
}

export function localCandidates(roots, rel) {
  const cleaned = safeRel(rel);
  if (!cleaned) return [];
  const out = [];
  const push = (root, mapped) => {
    if (root) out.push(path.join(root, mapped));
  };
  const layouts = [
    [roots.staticRoot, roots.layouts?.static],
    [roots.snapshotRoot, roots.layouts?.snapshot],
    [roots.characterRigRoot, roots.layouts?.character],
    [roots.compatRoot, roots.compatRoot ? detectLayout(roots.compatRoot) : null],
  ];
  for (const [root, layout] of layouts) {
    if (!root) continue;
    for (const mapped of galleryPathCandidates(cleaned)) push(root, mapped);
    if (layout?.kind === 'upstream_repo') {
      if (cleaned === 'data/catalog.json') push(root, 'gallery/data/catalog.json');
      if (cleaned.startsWith('assets/characters/')
        || cleaned.startsWith('assets/accessories/')
        || cleaned.startsWith('assets/clothing/')) {
        push(root, 'gallery/' + cleaned);
      }
    }
    if (layout?.kind === 'character_snapshot' || layout?.kind === 'studio_snapshot') {
      if (cleaned === 'gallery/data/catalog.json') push(root, 'data/catalog.json');
      if (cleaned.startsWith('gallery/assets/')) push(root, cleaned.slice('gallery/'.length));
    }
  }
  return [...new Set(out)];
}

async function readLocal(roots, rel) {
  for (const file of localCandidates(roots, rel)) {
    try {
      const stat = await fsp.stat(file);
      if (stat.isFile()) return { file, bytes: await fsp.readFile(file), local: true };
    } catch { /* next candidate */ }
  }
  return null;
}

export async function fetchPinned(rel, options = {}) {
  const roots = resolveAssetRoots(options);
  const commit = options.pinnedCommit || roots.pinnedCommit || PINNED_ASSETRIZZ_COMMIT;
  const cleaned = safeRel(rel);
  if (!cleaned) throw Object.assign(new Error('bad asset path'), { reason: 'resource_validation_failed' });
  const expectedSha = options.sha256 || null;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const allowRemote = options.allowRemote !== false;

  const local = await readLocal(roots, cleaned);
  if (local) {
    const digest = sha256(local.bytes);
    if (expectedSha && digest !== expectedSha) {
      throw Object.assign(new Error(`SHA-256 mismatch for local ${cleaned}`), {
        reason: 'resource_validation_failed', digest, expectedSha,
      });
    }
    return { file: local.file, rel: cleaned, cached: true, local: true, sha256: digest, bytes: local.bytes.length };
  }

  const cachePath = cacheFileFor(roots.cacheDir, commit, cleaned);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 0) {
    const bytes = await fsp.readFile(cachePath);
    const digest = sha256(bytes);
    if (expectedSha && digest !== expectedSha) {
      await fsp.unlink(cachePath).catch(() => {});
    } else {
      return { file: cachePath, rel: cleaned, cached: true, local: false, sha256: digest, bytes: bytes.length };
    }
  }

  if (!allowRemote) {
    throw Object.assign(new Error(`Resource unavailable locally: ${cleaned}`), {
      reason: 'matching_resource_unavailable_locally',
    });
  }

  const layoutKind = roots.layouts.snapshot?.kind || roots.layouts.character?.kind;
  const preferred = upstreamPathForLocal(cleaned, layoutKind) || cleaned;
  const remoteCandidates = [...new Set([preferred, ...galleryPathCandidates(cleaned), cleaned])];
  let res = null;
  let remoteRel = preferred;
  let url = pinnedRawUrl(preferred, commit);
  for (const candidate of remoteCandidates) {
    remoteRel = candidate;
    url = pinnedRawUrl(candidate, commit);
    res = await fetchImpl(url, {
      signal: AbortSignal.timeout(options.timeoutMs || 30000),
      headers: { 'User-Agent': USER_AGENT },
    });
    if (res.ok) break;
    if (res.status !== 404) break;
  }
  if (!res?.ok) {
    throw Object.assign(new Error(`upstream ${res?.status || 404} for ${remoteRel}`), {
      reason: res?.status === 404 ? 'catalog_installed_resource_missing' : 'catalog_unavailable',
      status: res?.status || 404,
    });
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const digest = sha256(buf);
  if (expectedSha && digest !== expectedSha) {
    throw Object.assign(new Error(`SHA-256 mismatch for ${remoteRel}`), {
      reason: 'resource_validation_failed', digest, expectedSha,
    });
  }
  await writeAtomic(cachePath, buf);
  return { file: cachePath, rel: cleaned, cached: false, local: false, sha256: digest, bytes: buf.length, url };
}

export async function ensurePinnedManifest(options = {}) {
  const roots = resolveAssetRoots(options);
  const localManifest = [
    roots.staticRoot && path.join(roots.staticRoot, 'assets', 'manifest.jsonl'),
    roots.snapshotRoot && path.join(roots.snapshotRoot, 'assets', 'manifest.jsonl'),
  ].find((file) => file && fs.existsSync(file));
  if (localManifest) {
    return { file: localManifest, rel: 'assets/manifest.jsonl', cached: true, local: true };
  }
  return fetchPinned('assets/manifest.jsonl', options);
}

export async function ensurePinnedCatalog(options = {}) {
  const roots = resolveAssetRoots(options);
  const candidates = [
    roots.characterRigRoot && path.join(roots.characterRigRoot, 'gallery', 'data', 'catalog.json'),
    roots.characterRigRoot && path.join(roots.characterRigRoot, 'data', 'catalog.json'),
    roots.snapshotRoot && path.join(roots.snapshotRoot, 'gallery', 'data', 'catalog.json'),
    roots.snapshotRoot && path.join(roots.snapshotRoot, 'data', 'catalog.json'),
  ].filter(Boolean);
  for (const file of candidates) {
    if (fs.existsSync(file)) return { file, rel: 'gallery/data/catalog.json', cached: true, local: true };
  }
  return fetchPinned('gallery/data/catalog.json', options);
}

export async function retrieveAsset(record, options = {}) {
  if (!record?.path) {
    throw Object.assign(new Error('Asset record is missing a path'), { reason: 'resource_validation_failed' });
  }
  return fetchPinned(record.path, { ...options, sha256: record.sha256 || options.sha256 });
}

export async function syncCatalogMetadata(options = {}) {
  const roots = resolveAssetRoots(options);
  const manifest = await ensurePinnedManifest(options);
  const catalog = await ensurePinnedCatalog(options);
  const state = await writeSyncState(roots.cacheDir, {
    pinnedCommit: roots.pinnedCommit,
    sourceRepo: ASSETRIZZ_SOURCE_REPO,
    manifestPath: manifest.file,
    catalogPath: catalog.file,
    mode: 'metadata',
  });
  return { manifest, catalog, state, roots };
}

export async function syncFullLibrary(options = {}) {
  const roots = resolveAssetRoots(options);
  const destRoot = options.destRoot || roots.staticRoot || path.join(roots.cacheDir, 'library', roots.pinnedCommit);
  if (path.resolve(destRoot).startsWith(path.resolve('.')) && !options.allowRepoDest) {
    const studioRoot = path.resolve('.');
    const resolved = path.resolve(destRoot);
    if (resolved === studioRoot || resolved.startsWith(studioRoot + path.sep)) {
      const rel = path.relative(studioRoot, resolved);
      if (rel && !rel.startsWith('data') && !rel.startsWith('cache') && !rel.startsWith('..')) {
        throw new Error('Refusing to write the upstream artwork library into the Studio git tree');
      }
    }
  }
  const manifestInfo = await ensurePinnedManifest(options);
  const text = await fsp.readFile(manifestInfo.file, 'utf8');
  const rows = [];
  for (const line of text.split('\n')) {
    const s = line.trim();
    if (!s) continue;
    rows.push(JSON.parse(s));
  }
  await fsp.mkdir(destRoot, { recursive: true });
  const manifestDest = path.join(destRoot, 'assets', 'manifest.jsonl');
  await fsp.mkdir(path.dirname(manifestDest), { recursive: true });
  await fsp.copyFile(manifestInfo.file, manifestDest);

  const concurrency = Math.max(1, Math.min(8, Number(options.concurrency) || 4));
  const limit = options.limit == null ? rows.length : Math.max(0, Number(options.limit));
  const slice = rows.slice(0, limit);
  let downloaded = 0;
  let skipped = 0;
  const errors = [];

  async function worker(queue) {
    while (queue.length) {
      const row = queue.shift();
      const dest = path.join(destRoot, row.path);
      try {
        if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
          if (row.sha256) {
            const digest = sha256(await fsp.readFile(dest));
            if (digest === row.sha256) { skipped += 1; continue; }
          } else {
            skipped += 1;
            continue;
          }
        }
        const got = await retrieveAsset(row, { ...options, allowRemote: true });
        await fsp.mkdir(path.dirname(dest), { recursive: true });
        await fsp.copyFile(got.file, dest);
        downloaded += 1;
      } catch (error) {
        errors.push({ path: row.path, error: error.message, reason: error.reason || 'resource_validation_failed' });
      }
    }
  }

  const queue = [...slice];
  await Promise.all(Array.from({ length: concurrency }, () => worker(queue)));
  const state = await writeSyncState(roots.cacheDir, {
    pinnedCommit: roots.pinnedCommit,
    sourceRepo: ASSETRIZZ_SOURCE_REPO,
    mode: 'full',
    destRoot,
    downloaded,
    skipped,
    errors: errors.length,
    manifestEntryCount: rows.length,
  });
  return { destRoot, downloaded, skipped, errors, total: slice.length, state };
}

export { writeSyncState };
