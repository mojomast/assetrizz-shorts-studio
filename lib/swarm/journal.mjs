// Durable structured production event journal. SQLite is the cursor authority;
// JSONL is an append-only mirror. Subscribers receive live fan-out for SSE.
import { DatabaseSync } from 'node:sqlite';
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { EVENT_TYPES, sanitizeValue } from './schema.mjs';

const EVENT_SET = new Set(EVENT_TYPES);

function nowIso() {
  return new Date().toISOString();
}

function ensureSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS events (
      production_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      timestamp TEXT NOT NULL,
      type TEXT NOT NULL,
      payload TEXT NOT NULL,
      PRIMARY KEY (production_id, seq)
    );
    CREATE TABLE IF NOT EXISTS journal_meta (
      production_id TEXT PRIMARY KEY,
      next_seq INTEGER NOT NULL
    );
  `);
}

export function createJournal({ dir }) {
  if (!dir) throw new Error('journal requires a directory');
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, 'journal.sqlite'));
  ensureSchema(db);
  const subscribers = new Map();

  const nextSeqStmt = db.prepare('SELECT next_seq FROM journal_meta WHERE production_id = ?');
  const upsertMeta = db.prepare(`
    INSERT INTO journal_meta (production_id, next_seq) VALUES (?, ?)
    ON CONFLICT(production_id) DO UPDATE SET next_seq = excluded.next_seq
  `);
  const insertEvent = db.prepare(`
    INSERT INTO events (production_id, seq, timestamp, type, payload) VALUES (?, ?, ?, ?, ?)
  `);
  const readSince = db.prepare(`
    SELECT payload FROM events WHERE production_id = ? AND seq > ? ORDER BY seq ASC
  `);
  const readAll = db.prepare(`
    SELECT payload FROM events WHERE production_id = ? ORDER BY seq ASC
  `);

  function jsonlPath(productionId) {
    return join(dir, `${productionId}.jsonl`);
  }

  function normalizeEvent(input) {
    const type = String(input.type || '');
    if (!EVENT_SET.has(type)) {
      throw Object.assign(new Error(`Unknown event type ${type}`), { code: 'invalid_event' });
    }
    return {
      type,
      productionId: String(input.productionId || ''),
      taskId: input.taskId || null,
      parentTaskId: input.parentTaskId || null,
      role: input.role || null,
      status: input.status || null,
      durationMs: Number.isFinite(input.durationMs) ? input.durationMs : null,
      summary: String(input.summary || type).slice(0, 500),
      artifactRefs: Array.isArray(input.artifactRefs) ? input.artifactRefs : [],
      metrics: input.metrics && typeof input.metrics === 'object' ? input.metrics : {},
      traceId: input.traceId || `trace-${input.productionId || 'swarm'}`,
      timestamp: input.timestamp || nowIso(),
    };
  }

  function append(input) {
    const event = normalizeEvent(input);
    if (!event.productionId) throw new Error('event requires productionId');
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = nextSeqStmt.get(event.productionId);
      const seq = row ? row.next_seq : 1;
      event.seq = seq;
      insertEvent.run(event.productionId, seq, event.timestamp, event.type, JSON.stringify(event));
      upsertMeta.run(event.productionId, seq + 1);
      db.exec('COMMIT');
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch { /* ignore */ }
      throw error;
    }
    appendFileSync(jsonlPath(event.productionId), `${JSON.stringify(event)}\n`);
    const listeners = subscribers.get(event.productionId);
    if (listeners) {
      for (const listener of listeners) {
        try { listener(event); } catch { /* subscriber isolation */ }
      }
    }
    const global = subscribers.get('*');
    if (global) {
      for (const listener of global) {
        try { listener(event); } catch { /* subscriber isolation */ }
      }
    }
    return event;
  }

  function readEventsSince(productionId, cursor = 0) {
    const after = Number(cursor) || 0;
    return readSince.all(productionId, after).map(row => JSON.parse(row.payload));
  }

  function readAllEvents(productionId) {
    return readAll.all(productionId).map(row => JSON.parse(row.payload));
  }

  function subscribe(productionId, listener) {
    const key = productionId || '*';
    if (!subscribers.has(key)) subscribers.set(key, new Set());
    subscribers.get(key).add(listener);
    return () => subscribers.get(key)?.delete(listener);
  }

  function exportReport(productionId, production = null) {
    const events = readAllEvents(productionId).map(event => sanitizeValue(event));
    const report = sanitizeValue({
      productionId,
      exportedAt: nowIso(),
      cursor: events.length ? events[events.length - 1].seq : 0,
      production: production ? {
        productionId: production.productionId,
        status: production.status,
        revision: production.revision,
        title: production.title,
        brief: production.brief,
        approvedArtifacts: (production.approvedArtifacts || []).map(item => ({
          artifactId: item.artifactId, taskId: item.taskId, outputType: item.outputType, version: item.version,
        })),
        tasks: Object.values(production.tasks || {}).map(task => ({
          taskId: task.taskId, role: task.role, status: task.status, attempts: task.attempts,
        })),
        modelUsage: production.modelUsage,
        speechSynthesis: false,
      } : null,
      events,
    });
    return report;
  }

  function toOtelSpans(productionId) {
    const events = readAllEvents(productionId);
    const open = new Map();
    const spans = [];
    for (const event of events) {
      const spanKey = event.taskId || event.productionId;
      if (event.type.endsWith('.started') || event.type === 'task.started' || event.type === 'model.requested' || event.type === 'render.started') {
        open.set(spanKey, event);
      }
      if (event.type.endsWith('.completed') || event.type.endsWith('.failed') || event.type === 'task.completed' || event.type === 'model.completed') {
        const start = open.get(spanKey) || event;
        spans.push({
          traceId: event.traceId,
          spanId: `${event.productionId}-${event.seq}`,
          parentSpanId: event.parentTaskId ? `${event.productionId}-${event.parentTaskId}` : null,
          name: event.type,
          startTime: start.timestamp,
          endTime: event.timestamp,
          attributes: {
            'production.id': event.productionId,
            'task.id': event.taskId,
            'task.role': event.role,
            'event.seq': event.seq,
            'event.status': event.status,
          },
        });
        open.delete(spanKey);
      }
    }
    return spans;
  }

  function close() {
    db.close();
  }

  return {
    dir,
    append,
    readEventsSince,
    readAllEvents,
    subscribe,
    exportReport,
    toOtelSpans,
    close,
  };
}
