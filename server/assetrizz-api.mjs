// HTTP surface for AssetRizz availability, search, resolution, lazy files,
// and opt-in offline synchronization.
import fs from 'node:fs';
import path from 'node:path';
import {
  diagnoseRuntime,
  searchRuntime,
  resolveRuntime,
  listBackgrounds,
  listParallax,
  retrieveRuntimeFile,
  syncRuntime,
} from '../lib/assetrizz/runtime.mjs';
import { publicAvailabilityReason } from '../lib/assetrizz/public-reasons.mjs';
import { safeRel } from '../lib/assetrizz/catalog-sync.mjs';

const MIME = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.jsonl': 'application/x-ndjson; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function statusCodeFor(reason) {
  if (reason === 'catalog_not_installed' || reason === 'resource_missing_locally') return 404;
  if (reason === 'catalog_unavailable') return 503;
  if (reason === 'validation_failed') return 422;
  if (reason === 'unsuitable' || reason === 'no_semantic_match') return 200;
  return 500;
}

export function createAssetRizzApi({ send, readBody, serveFile } = {}) {
  return async function handleAssetRizz(req, res, url) {
    const p = url.pathname;
    const method = req.method;
    if (!p.startsWith('/api/assetrizz/')) return false;

    try {
      if ((p === '/api/assetrizz/status' || p === '/api/assetrizz/availability') && method === 'GET') {
        const diagnostic = await diagnoseRuntime();
        send(res, 200, diagnostic);
        return true;
      }

      if (p === '/api/assetrizz/search' && method === 'GET') {
        const filters = Object.fromEntries(url.searchParams.entries());
        const result = await searchRuntime(filters.q || filters.query || '', {
          ...filters,
          style_pack: filters.style_pack || filters.stylePack,
          limit: Number(filters.limit) || 24,
        });
        const code = result.catalogInstalled === false ? 200 : 200;
        send(res, code, result);
        return true;
      }

      if (p === '/api/assetrizz/resolve' && (method === 'GET' || method === 'POST')) {
        const body = method === 'POST' ? await readBody(req) : Object.fromEntries(url.searchParams.entries());
        const result = await resolveRuntime(body);
        send(res, 200, result);
        return true;
      }

      if (p === '/api/assetrizz/backgrounds' && method === 'GET') {
        send(res, 200, await listBackgrounds());
        return true;
      }

      if (p === '/api/assetrizz/parallax' && method === 'GET') {
        send(res, 200, await listParallax());
        return true;
      }

      if (p === '/api/assetrizz/sync' && method === 'POST') {
        const body = await readBody(req);
        try {
          const result = await syncRuntime(body);
          send(res, 200, { ok: true, ...result });
        } catch (error) {
          send(res, error.code === 'sync_opt_in_required' ? 400 : 500, {
            ok: false,
            error: String(error.message || error),
            code: error.code || 'sync_failed',
          });
        }
        return true;
      }

      if ((p.startsWith('/api/assetrizz/file/') || p === '/api/assetrizz/file') && method === 'GET') {
        const rel = safeRel(
          p === '/api/assetrizz/file'
            ? (url.searchParams.get('path') || '')
            : decodeURIComponent(p.slice('/api/assetrizz/file/'.length)),
        );
        if (!rel) {
          send(res, 400, { error: 'bad path', reason: 'validation_failed' });
          return true;
        }
        try {
          const hit = await retrieveRuntimeFile(rel);
          const ext = path.extname(hit.file).toLowerCase();
          if (typeof serveFile === 'function') {
            const served = serveFile(res, hit.file, 'public, max-age=86400');
            if (served !== false) return true;
          }
          const bytes = fs.readFileSync(hit.file);
          res.writeHead(200, {
            'Content-Type': MIME[ext] || 'application/octet-stream',
            'Cache-Control': 'public, max-age=86400',
            'X-AssetRizz-SHA256': hit.sha256 || '',
          });
          res.end(bytes);
        } catch (error) {
          const reason = publicAvailabilityReason(error.reason) || 'resource_missing_locally';
          send(res, statusCodeFor(reason), {
            error: String(error.message || error),
            reason,
            moduleReason: error.reason || null,
            path: rel,
          });
        }
        return true;
      }

      send(res, 404, { error: 'unknown assetrizz route' });
      return true;
    } catch (error) {
      send(res, 500, { error: String(error.message || error), reason: publicAvailabilityReason(error.reason) });
      return true;
    }
  };
}
