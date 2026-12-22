// Operator inventory, retention, library cleanup and guide validation routes.
// Wire from server/network.mjs:
//   import {createOps} from './inventory.mjs';
//   const ops = createOps(dir, get, renderer, factory);
//   ...
//   if (p.startsWith('/api/ops/')) return await ops(req, res, url, body, operator);
// and allow /api/ops/ through server.mjs's TV route regex (loopback operator only).
import {
  computeInventory, verifyRenders, planRenderRetention, applyRenderRetention, loadRetentionPolicy,
  listRenderTempFiles, libraryUsage, applyLibraryCleanup,
} from '../lib/inventory.mjs';
import { xmltv } from '../lib/schedule.mjs';
import { validateXmltv } from '../lib/xmltv.mjs';

export const OPS_COMMANDS = Object.freeze({
  inventory: 'GET /api/ops/inventory',
  pruneRenders: 'POST /api/ops/inventory/prune  {dryRun?:boolean, policy?:object}',
  library: 'GET /api/ops/library',
  cleanupLibrary: 'POST /api/ops/library/cleanup  {dryRun?:boolean, ids?:string[], allDrafts?:boolean}',
  validateGuide: 'GET /api/ops/guide/validate?from=epochMs&to=epochMs',
  commands: 'GET /api/ops/commands',
  retentionFile: 'DATA_DIR/ops-retention.json',
  docs: 'docs/inventory-management.md',
});

const LOOPBACK = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

export function createOps(dataDir, getNetwork, renderer, factory = null) {
  const rendererList = () => {
    try { return typeof renderer?.list === 'function' ? renderer.list() : []; }
    catch { return []; }
  };
  const fileCheck = id => {
    try { return Boolean(renderer?.file?.(id)); }
    catch { return false; }
  };
  const factoryJobs = () => {
    try { return typeof factory?.status === 'function' ? factory.status() : []; }
    catch { return []; }
  };

  function snapshot(policyOverride = null) {
    const network = getNetwork();
    const now = Date.now();
    const renders = rendererList();
    const verified = verifyRenders(dataDir, network, renders, fileCheck);
    const jobs = factoryJobs();
    const inventory = computeInventory({ network, renders, factoryJobs: jobs, verified, now });
    const annotated = renders.map(render => render.status === 'done' ? { ...render, fileOk: fileCheck(render.id) } : render);
    const policy = loadRetentionPolicy(dataDir, policyOverride);
    const retention = planRenderRetention({
      renders: annotated, network, factoryJobs: jobs, policy, now, tempFiles: listRenderTempFiles(dataDir),
    });
    return { network, now, renders: annotated, jobs, verified, inventory, retention, policy };
  }

  async function handler(req, res, url, body, operator) {
    const path = url.pathname;
    if (!path.startsWith('/api/ops/')) return false;
    function send(code, data) {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify(data));
      return true;
    }
    try {
      if (!LOOPBACK.includes(req.socket?.remoteAddress) || req.headers?.forwarded || req.headers?.['x-forwarded-for']) {
        return send(403, { error: 'Loopback only' });
      }
      if (!operator) return send(403, { error: 'Operator required' });
      const method = req.method;
      if (method === 'GET' && path === '/api/ops/commands') return send(200, { commands: OPS_COMMANDS });
      if (method === 'GET' && path === '/api/ops/inventory') {
        const state = snapshot();
        return send(200, {
          generatedAt: state.now, revision: state.network.revision ?? null,
          inventory: state.inventory, retention: state.retention, library: libraryUsage(dataDir),
          commands: OPS_COMMANDS,
        });
      }
      if (method === 'GET' && path === '/api/ops/library') {
        return send(200, { library: libraryUsage(dataDir), commands: OPS_COMMANDS });
      }
      if (method === 'POST' && path === '/api/ops/inventory/prune') {
        if (body === null || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: 'Expected JSON object' });
        const unknown = Object.keys(body).filter(key => !['dryRun', 'apply', 'policy'].includes(key));
        if (unknown.length) return send(400, { error: `Unknown field: ${unknown[0]}` });
        const dryRun = body.dryRun !== undefined ? body.dryRun !== false : body.apply !== true;
        if (body.policy !== undefined && (body.policy === null || typeof body.policy !== 'object' || Array.isArray(body.policy))) {
          return send(400, { error: 'policy must be an object' });
        }
        if (dryRun) {
          const state = snapshot(body.policy ?? null);
          return send(200, { dryRun: true, retention: state.retention, library: libraryUsage(dataDir), commands: OPS_COMMANDS });
        }
        const policy = loadRetentionPolicy(dataDir, body.policy ?? null);
        const network = getNetwork();
        const result = applyRenderRetention({
          dataDir, renders: rendererList(), network, factoryJobs: factoryJobs(), policy, now: Date.now(), fileCheck,
        });
        return send(200, { dryRun: false, retention: result, library: libraryUsage(dataDir), commands: OPS_COMMANDS });
      }
      if (method === 'POST' && path === '/api/ops/library/cleanup') {
        if (body === null || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: 'Expected JSON object' });
        const unknown = Object.keys(body).filter(key => !['dryRun', 'apply', 'ids', 'allDrafts'].includes(key));
        if (unknown.length) return send(400, { error: `Unknown field: ${unknown[0]}` });
        const dryRun = body.dryRun !== undefined ? body.dryRun !== false : body.apply !== true;
        if (body.allDrafts !== undefined && typeof body.allDrafts !== 'boolean') return send(400, { error: 'allDrafts must be boolean' });
        const result = applyLibraryCleanup(dataDir, body, { dryRun });
        return send(200, { ...result, library: libraryUsage(dataDir), commands: OPS_COMMANDS });
      }
      if (method === 'GET' && path === '/api/ops/guide/validate') {
        const now = Date.now();
        const from = url.searchParams.has('from') ? Number(url.searchParams.get('from')) : now;
        const to = url.searchParams.has('to') ? Number(url.searchParams.get('to')) : from + 86400000;
        if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from) {
          return send(400, { error: 'Expected 0 <= from < to epoch milliseconds' });
        }
        if (to - from > 31 * 86400000) return send(400, { error: 'Guide validation window is limited to 31 days' });
        const xml = xmltv(getNetwork(), from, to);
        const result = validateXmltv(xml);
        return send(200, {
          ok: result.ok, errors: result.errors, warnings: result.warnings,
          channels: result.channels, programmes: result.programmes,
          window: { from, to }, bytes: Buffer.byteLength(xml), commands: OPS_COMMANDS,
        });
      }
      if (method !== 'GET' && method !== 'POST') return send(405, { error: 'Method not allowed' });
      return send(404, { error: 'Unknown ops route' });
    } catch (error) {
      return send(error.status || 400, { error: error.message });
    }
  }
  handler.commands = OPS_COMMANDS;
  handler.snapshot = snapshot;
  return handler;
}
