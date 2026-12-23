// Asset availability diagnostics for independent AssetRizz roots.
// Distinguishes a missing catalog from a genuine semantic miss so a
// character-only snapshot is never reported as "no matching artwork".

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const PINNED_ASSETRIZZ_COMMIT = 'c003e669d2322719620bd8e6c7e1aa1258bf4904';
export const ASSETRIZZ_SOURCE_REPO = 'https://github.com/mojomast/assetrizz';

export const AVAILABILITY_REASONS = Object.freeze({
  catalog_not_installed: 'catalog_not_installed',
  catalog_unavailable: 'catalog_unavailable',
  catalog_installed_resource_missing: 'catalog_installed_resource_missing',
  matching_resource_unavailable_locally: 'matching_resource_unavailable_locally',
  matching_artwork_unsuitable: 'matching_artwork_unsuitable',
  no_semantic_match: 'no_semantic_match',
  resource_validation_failed: 'resource_validation_failed',
});

const REASON_SET = new Set(Object.values(AVAILABILITY_REASONS));

function readLiveAssetRizzHead(root) {
  if (!root || !isDir(root)) return null;
  try {
    const sha = execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^[0-9a-f]{40}$/i.test(sha) ? sha.toLowerCase() : null;
  } catch {
    return null;
  }
}

function envPath(name) {
  const value = process.env[name];
  return value && String(value).trim() ? path.resolve(String(value).trim()) : null;
}

function exists(file) {
  try { return fs.existsSync(file); } catch { return false; }
}

function isFile(file) {
  try { return fs.statSync(file).isFile(); } catch { return false; }
}

function isDir(file) {
  try { return fs.statSync(file).isDirectory(); } catch { return false; }
}

function readJsonSafe(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { return { __error: error.message }; }
}

function countJsonl(file) {
  if (!isFile(file)) return { count: 0, errors: [`Manifest is not a readable file: ${file}`] };
  const text = fs.readFileSync(file, 'utf8');
  let count = 0;
  const errors = [];
  let lineNo = 0;
  for (const line of text.split('\n')) {
    lineNo += 1;
    const s = line.trim();
    if (!s) continue;
    try { JSON.parse(s); count += 1; }
    catch { errors.push(`Invalid JSONL at line ${lineNo}`); }
  }
  return { count, errors };
}

export function detectLayout(root) {
  if (!root || !isDir(root)) return { kind: 'missing', root: root || null };
  const galleryCatalog = path.join(root, 'gallery', 'data', 'catalog.json');
  const galleryChars = path.join(root, 'gallery', 'assets', 'characters');
  const snapCatalog = path.join(root, 'data', 'catalog.json');
  const snapChars = path.join(root, 'assets', 'characters');
  const manifest = path.join(root, 'assets', 'manifest.jsonl');
  const staticPack = path.join(root, 'assets');
  const hasManifest = isFile(manifest);
  const hasRepoGallery = isFile(galleryCatalog);
  const hasSnapCatalog = isFile(snapCatalog);
  const hasRepoStatic = hasManifest && isDir(staticPack);
  if (hasRepoGallery || (hasManifest && isDir(path.join(root, 'gallery')))) {
    return {
      kind: 'upstream_repo',
      root,
      catalogPath: hasRepoGallery ? galleryCatalog : null,
      characterDir: isDir(galleryChars) ? galleryChars : null,
      accessoryDir: isDir(path.join(root, 'gallery', 'assets', 'accessories'))
        ? path.join(root, 'gallery', 'assets', 'accessories') : null,
      clothingDir: isDir(path.join(root, 'gallery', 'assets', 'clothing'))
        ? path.join(root, 'gallery', 'assets', 'clothing') : null,
      manifestPath: hasManifest ? manifest : null,
      staticAssetRoot: hasRepoStatic ? root : null,
    };
  }
  if (hasSnapCatalog || isDir(snapChars) || hasManifest) {
    return {
      kind: hasManifest ? 'studio_snapshot' : 'character_snapshot',
      root,
      catalogPath: hasSnapCatalog ? snapCatalog : null,
      characterDir: isDir(snapChars) ? snapChars : null,
      accessoryDir: isDir(path.join(root, 'assets', 'accessories'))
        ? path.join(root, 'assets', 'accessories') : null,
      clothingDir: isDir(path.join(root, 'assets', 'clothing'))
        ? path.join(root, 'assets', 'clothing') : null,
      manifestPath: hasManifest ? manifest : null,
      staticAssetRoot: hasManifest ? root : null,
    };
  }
  return { kind: 'unrecognized', root };
}

function defaultSnapshotRoot() {
  const candidate = path.resolve('data/real-rigs');
  if (isDir(candidate) && (isFile(path.join(candidate, 'data', 'catalog.json')) || isDir(path.join(candidate, 'assets', 'characters')))) {
    return candidate;
  }
  return null;
}

export function resolveAssetRoots(options = {}) {
  const compatRoot = options.assetrizzRoot
    || envPath('ASSETRIZZ_ROOT')
    || null;
  const snapshotRoot = options.snapshotRoot
    || envPath('ASSETRIZZ_SNAPSHOT_ROOT')
    || compatRoot
    || defaultSnapshotRoot();
  const characterRigRoot = options.characterRigRoot
    || envPath('ASSETRIZZ_RIGS_ROOT')
    || envPath('ASSETRIZZ_RIG_ROOT')
    || snapshotRoot
    || compatRoot;
  const staticRoot = options.staticRoot
    || envPath('ASSETRIZZ_STATIC_ROOT')
    || snapshotRoot
    || compatRoot;
  const creativeLibraryRoot = options.creativeLibraryRoot
    || envPath('RIZZTV_LIBRARY_ROOT')
    || envPath('ASSETRIZZ_LIBRARY_ROOT')
    || envPath('DATA_DIR')
    || path.resolve('data');
  const cacheDir = options.cacheDir
    || envPath('ASSETRIZZ_CACHE_DIR')
    || (process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR, 'assetrizz-cache') : path.resolve('cache', 'assetrizz'));
  const liveHead = readLiveAssetRizzHead(compatRoot || snapshotRoot || staticRoot);
  const pinnedCommit = options.pinnedCommit
    || process.env.ASSETRIZZ_SHA
    || liveHead
    || PINNED_ASSETRIZZ_COMMIT;
  return {
    compatRoot,
    snapshotRoot,
    characterRigRoot,
    staticRoot,
    creativeLibraryRoot,
    cacheDir,
    pinnedCommit,
    layouts: {
      snapshot: detectLayout(snapshotRoot),
      character: detectLayout(characterRigRoot),
      static: detectLayout(staticRoot),
    },
  };
}

function catalogSummary(layout) {
  if (!layout?.catalogPath) {
    return { present: false, version: null, characters: 0, accessories: 0, clothing: 0, error: null };
  }
  const data = readJsonSafe(layout.catalogPath);
  if (data.__error) {
    return { present: true, version: null, characters: 0, accessories: 0, clothing: 0, error: data.__error };
  }
  return {
    present: true,
    version: data.version ?? null,
    characters: Array.isArray(data.characters) ? data.characters.length : 0,
    accessories: Array.isArray(data.accessories) ? data.accessories.length : 0,
    clothing: Array.isArray(data.clothing) ? data.clothing.length : 0,
    accessorySlots: Array.isArray(data.accessories)
      ? data.accessories.reduce((acc, item) => {
        const slot = item?.slot || 'unknown';
        acc[slot] = (acc[slot] || 0) + 1;
        return acc;
      }, {})
      : {},
    error: null,
  };
}

function countLocalCharacters(layout) {
  if (!layout?.characterDir || !isDir(layout.characterDir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(layout.characterDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (isFile(path.join(layout.characterDir, entry.name, 'rig.json'))) count += 1;
  }
  return count;
}

function readSyncStamp(cacheDir) {
  const stamp = path.join(cacheDir, 'sync-state.json');
  if (!isFile(stamp)) return null;
  const data = readJsonSafe(stamp);
  return data.__error ? null : data;
}

function listCachedFiles(cacheDir) {
  if (!isDir(cacheDir)) return [];
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name !== 'sync-state.json' && !entry.name.endsWith('.sqlite')) {
        out.push(path.relative(cacheDir, full));
      }
    }
  };
  try { walk(cacheDir); } catch { /* cache may be unreadable */ }
  return out;
}

function resolveLocalStaticFile(layout, relPath) {
  if (!layout?.root || !relPath) return null;
  const cleaned = String(relPath).replace(/^\/+/, '');
  const candidates = [
    path.join(layout.root, cleaned),
    path.join(layout.root, cleaned.replace(/^assets\//, 'assets/')),
  ];
  if (layout.kind === 'upstream_repo' && cleaned.startsWith('assets/')) {
    candidates.push(path.join(layout.root, cleaned));
  }
  for (const file of candidates) {
    if (isFile(file)) return file;
  }
  return null;
}

export function localStaticPath(roots, relPath) {
  const layout = roots.layouts?.static || detectLayout(roots.staticRoot);
  return resolveLocalStaticFile(layout, relPath);
}

export function classifyAvailability(input = {}) {
  const {
    catalogInstalled = false,
    catalogReadable = false,
    catalogPresent = false,
    resourceListed = false,
    localFilePresent = false,
    remoteAvailable = false,
    suitable = true,
    validationOk = true,
    semanticMatch = false,
  } = input;

  if (!catalogPresent && !catalogInstalled) {
    return AVAILABILITY_REASONS.catalog_not_installed;
  }
  if (catalogPresent && !catalogReadable) {
    return AVAILABILITY_REASONS.catalog_unavailable;
  }
  if (!catalogInstalled) {
    return AVAILABILITY_REASONS.catalog_not_installed;
  }
  if (!validationOk) {
    return AVAILABILITY_REASONS.resource_validation_failed;
  }
  if (!semanticMatch) {
    return AVAILABILITY_REASONS.no_semantic_match;
  }
  if (!suitable) {
    return AVAILABILITY_REASONS.matching_artwork_unsuitable;
  }
  if (resourceListed && !localFilePresent && remoteAvailable) {
    return AVAILABILITY_REASONS.matching_resource_unavailable_locally;
  }
  if (resourceListed && !localFilePresent) {
    return AVAILABILITY_REASONS.catalog_installed_resource_missing;
  }
  return null;
}

export function assertAvailabilityReason(reason) {
  if (reason == null) return null;
  if (!REASON_SET.has(reason)) {
    throw new Error(`Unknown availability reason: ${reason}`);
  }
  return reason;
}

export async function diagnoseAvailability(options = {}) {
  const roots = resolveAssetRoots(options);
  const validationErrors = [];
  const characterLayout = roots.layouts.character;
  const staticLayout = roots.layouts.static;
  const snapshotLayout = roots.layouts.snapshot;

  const characterCatalog = catalogSummary(
    characterLayout.catalogPath ? characterLayout
      : snapshotLayout.catalogPath ? snapshotLayout
        : characterLayout,
  );
  if (characterCatalog.error) validationErrors.push(`Character catalog: ${characterCatalog.error}`);

  const staticManifestPath = staticLayout.manifestPath
    || snapshotLayout.manifestPath
    || (roots.staticRoot ? path.join(roots.staticRoot, 'assets', 'manifest.jsonl') : null);
  const manifestPresent = !!(staticManifestPath && isFile(staticManifestPath));
  let manifestEntryCount = 0;
  if (manifestPresent) {
    const parsed = countJsonl(staticManifestPath);
    manifestEntryCount = parsed.count;
    validationErrors.push(...parsed.errors);
  }

  const localCharacters = countLocalCharacters(
    characterLayout.characterDir ? characterLayout
      : snapshotLayout.characterDir ? snapshotLayout
        : characterLayout,
  );

  let localFilesAvailable = 0;
  let missingFiles = [];
  let listedPaths = [];
  if (manifestPresent) {
    const text = fs.readFileSync(staticManifestPath, 'utf8');
    for (const line of text.split('\n')) {
      const s = line.trim();
      if (!s) continue;
      let row;
      try { row = JSON.parse(s); } catch { continue; }
      if (!row?.path) continue;
      listedPaths.push(row.path);
      const local = resolveLocalStaticFile(staticLayout.manifestPath ? staticLayout : snapshotLayout, row.path);
      if (local) localFilesAvailable += 1;
      else missingFiles.push(row.path);
    }
  }

  const cacheDir = roots.cacheDir;
  const cached = listCachedFiles(cacheDir);
  const sync = readSyncStamp(cacheDir);
  const remoteAvailable = options.remoteAvailable ?? true;

  const characterInstalled = characterCatalog.present && !characterCatalog.error;
  const staticInstalled = manifestPresent && manifestEntryCount > 0;

  let staticStatus;
  if (!roots.staticRoot && !roots.snapshotRoot && !manifestPresent) {
    staticStatus = AVAILABILITY_REASONS.catalog_not_installed;
  } else if (roots.staticRoot && !exists(roots.staticRoot) && !manifestPresent) {
    staticStatus = AVAILABILITY_REASONS.catalog_unavailable;
  } else if (!manifestPresent) {
    // Character-only snapshots keep a rig catalog without the static manifest.
    // That is "not installed", never evidence that a requested subject is absent.
    staticStatus = AVAILABILITY_REASONS.catalog_not_installed;
  } else if (manifestEntryCount === 0) {
    staticStatus = AVAILABILITY_REASONS.catalog_unavailable;
  } else if (missingFiles.length && localFilesAvailable === 0 && !remoteAvailable) {
    staticStatus = AVAILABILITY_REASONS.catalog_installed_resource_missing;
  } else {
    staticStatus = 'available';
  }

  let characterStatus;
  if (!characterCatalog.present) characterStatus = AVAILABILITY_REASONS.catalog_not_installed;
  else if (characterCatalog.error) characterStatus = AVAILABILITY_REASONS.catalog_unavailable;
  else characterStatus = 'available';

  return {
    catalogVersion: characterCatalog.version,
    pinnedCommit: roots.pinnedCommit,
    manifestEntryCount,
    localFilesAvailable,
    missingFiles: manifestPresent ? missingFiles : null,
    missingFileCount: manifestPresent ? missingFiles.length : null,
    remoteAvailable,
    cachedFiles: cached.length,
    cachedFileList: cached.slice(0, 50),
    characterAvailability: {
      status: characterStatus,
      catalogPresent: characterCatalog.present,
      catalogPath: characterLayout.catalogPath || snapshotLayout.catalogPath || null,
      catalogVersion: characterCatalog.version,
      catalogCharacters: characterCatalog.characters,
      catalogAccessories: characterCatalog.accessories,
      catalogClothing: characterCatalog.clothing,
      accessorySlots: characterCatalog.accessorySlots || {},
      localRigs: localCharacters,
      layout: characterLayout.kind,
      root: roots.characterRigRoot,
    },
    staticLibraryAvailability: {
      status: staticStatus,
      manifestPresent,
      manifestPath: manifestPresent ? staticManifestPath : null,
      manifestEntryCount,
      localFilesAvailable,
      missingFileCount: manifestPresent ? missingFiles.length : null,
      layout: staticLayout.kind,
      root: roots.staticRoot,
      reasonIfMissing: staticInstalled ? null : staticStatus,
    },
    lastSyncAt: sync?.lastSyncAt || null,
    lastSync: sync,
    validationErrors,
    roots: {
      compatRoot: roots.compatRoot,
      snapshotRoot: roots.snapshotRoot,
      characterRigRoot: roots.characterRigRoot,
      staticRoot: roots.staticRoot,
      creativeLibraryRoot: roots.creativeLibraryRoot,
      cacheDir: roots.cacheDir,
    },
    layouts: roots.layouts,
    listedPathCount: listedPaths.length,
  };
}

export async function probeRemoteCatalog(options = {}) {
  const commit = options.pinnedCommit || process.env.ASSETRIZZ_SHA || PINNED_ASSETRIZZ_COMMIT;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const url = `https://raw.githubusercontent.com/mojomast/assetrizz/${commit}/assets/manifest.jsonl`;
  try {
    const res = await fetchImpl(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(options.timeoutMs || 15000),
      headers: { 'User-Agent': 'assetrizz-shorts-studio/1.0' },
    });
    return { remoteAvailable: res.ok, status: res.status, url, pinnedCommit: commit };
  } catch (error) {
    return { remoteAvailable: false, status: 0, url, pinnedCommit: commit, error: error.message };
  }
}

export { readSyncStamp, resolveLocalStaticFile };
