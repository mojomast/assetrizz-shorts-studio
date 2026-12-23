// Durable on-disk SwarmStore. Productions persist under data/swarm with atomic
// writes. Restart recovery marks interrupted running tasks resumable and keeps
// every approved artifact.
import {
  existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync, chmodSync,
} from 'node:fs';
import { join } from 'node:path';
import { createProduction, taskList } from './schema.mjs';
import { createJournal } from './journal.mjs';

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

function sleepSync(ms) {
  try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { /* best effort */ }
}

export function atomicWriteJson(file, value) {
  mkdirSync(join(file, '..'), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  try { chmodSync(tmp, 0o600); } catch { /* windows */ }
  for (let attempt = 0; ; attempt++) {
    try { renameSync(tmp, file); return; } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 6) throw error;
      sleepSync(10 * 2 ** attempt);
    }
  }
}

function validId(id) {
  return typeof id === 'string' && ID_RE.test(id);
}

export function createSwarmStore(dataDir) {
  if (!dataDir || typeof dataDir !== 'string') throw new Error('swarm store requires a data dir');
  const root = join(dataDir, 'swarm');
  const productionsDir = join(root, 'productions');
  mkdirSync(productionsDir, { recursive: true });
  const journal = createJournal({ dir: join(root, 'journal') });
  const cache = new Map();

  const fileOf = id => join(productionsDir, `${id}.json`);

  function saveProduction(production) {
    if (!validId(production.productionId)) throw new Error('Invalid production id');
    production.updatedAt = new Date().toISOString();
    atomicWriteJson(fileOf(production.productionId), production);
    cache.set(production.productionId, production);
    return production;
  }

  function loadProduction(productionId) {
    if (!validId(productionId)) return null;
    if (cache.has(productionId)) return cache.get(productionId);
    const file = fileOf(productionId);
    if (!existsSync(file)) return null;
    const production = JSON.parse(readFileSync(file, 'utf8'));
    cache.set(productionId, production);
    return production;
  }

  function listProductions() {
    if (!existsSync(productionsDir)) return [];
    return readdirSync(productionsDir).filter(name => name.endsWith('.json')).map(name => {
      try { return JSON.parse(readFileSync(join(productionsDir, name), 'utf8')); }
      catch { return null; }
    }).filter(Boolean);
  }

  function createAndSave(input) {
    const production = createProduction(input);
    saveProduction(production);
    journal.append({
      type: 'production.created',
      productionId: production.productionId,
      status: production.status,
      summary: `Created production ${production.title}`,
      traceId: `trace-${production.productionId}`,
    });
    return production;
  }

  function recoverProduction(production) {
    const interrupted = production.status === 'running'
      || taskList(production).some(task => ['running', 'assigned'].includes(task.status));
    if (!interrupted) return production;
    const resumableTaskIds = [];
    for (const task of taskList(production)) {
      if (['running', 'assigned'].includes(task.status)) {
        task.status = 'retrying';
        task.error = null;
        task.assignee = null;
        task.timings.startedAt = null;
        resumableTaskIds.push(task.taskId);
      }
    }
    production.recovery = {
      resumable: true,
      interruptedAt: new Date().toISOString(),
      resumableTaskIds,
      previousStatus: production.status,
      approvedPreserved: (production.approvedArtifacts || []).length,
    };
    production.status = 'paused';
    saveProduction(production);
    journal.append({
      type: 'production.paused',
      productionId: production.productionId,
      status: 'paused',
      summary: `Recovered ${resumableTaskIds.length} interrupted task(s) after restart`,
      metrics: { resumableTaskIds: resumableTaskIds.length, approved: production.approvedArtifacts.length },
    });
    return production;
  }

  function recoverOnStartup() {
    const recovered = [];
    for (const production of listProductions()) {
      cache.set(production.productionId, production);
      recovered.push(recoverProduction(production));
    }
    return recovered;
  }

  function close() {
    journal.close();
  }

  recoverOnStartup();

  return {
    root,
    productionsDir,
    journal,
    saveProduction,
    loadProduction,
    listProductions,
    createAndSave,
    recoverOnStartup,
    recoverProduction,
    close,
    readEventsSince: (productionId, cursor) => journal.readEventsSince(productionId, cursor),
    subscribe: (productionId, listener) => journal.subscribe(productionId, listener),
    exportReport: (productionId) => journal.exportReport(productionId, loadProduction(productionId)),
  };
}
