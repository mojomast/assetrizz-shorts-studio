// Fast local SQLite/FTS5 index of assets/manifest.jsonl.
// Repeated searches query the index instead of reparsing 14,641 JSONL rows.

import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PINNED_ASSETRIZZ_COMMIT } from './availability.mjs';

export const INDEX_SCHEMA_VERSION = 1;

function parseManifestText(text) {
  const rows = [];
  const errors = [];
  let lineNo = 0;
  for (const line of String(text || '').split('\n')) {
    lineNo += 1;
    const s = line.trim();
    if (!s) continue;
    try { rows.push(JSON.parse(s)); }
    catch { errors.push(`Invalid JSONL at line ${lineNo}`); }
  }
  return { rows, errors };
}

export function readManifestFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  return parseManifestText(text);
}

function tokenizeForIndex(row) {
  const tags = Array.isArray(row.tags) ? row.tags.join(' ') : '';
  return [
    row.slug, row.path, row.category, row.subcategory, row.subject, row.style_pack,
    row.description, tags,
    String(row.subject || '').replace(/_/g, ' '),
    String(row.slug || '').replace(/[_/]+/g, ' '),
  ].filter(Boolean).join(' ');
}

function ensureSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS assets (
      id INTEGER PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      path TEXT NOT NULL,
      category TEXT,
      subcategory TEXT,
      subject TEXT,
      style_pack TEXT,
      description TEXT,
      tags TEXT,
      width INTEGER,
      height INTEGER,
      pivot_x REAL,
      pivot_y REAL,
      tileable INTEGER,
      frame_kind TEXT,
      frame_grid TEXT,
      license TEXT,
      sha256 TEXT,
      palette TEXT,
      search_text TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_assets_subject ON assets(subject);
    CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category);
    CREATE INDEX IF NOT EXISTS idx_assets_style ON assets(style_pack);
    CREATE INDEX IF NOT EXISTS idx_assets_sha ON assets(sha256);
    CREATE VIRTUAL TABLE IF NOT EXISTS assets_fts USING fts5(
      slug, subject, category, subcategory, style_pack, description, tags, search_text,
      tokenize = 'porter unicode61'
    );
  `);
}

function metaGet(db, key) {
  const row = db.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function metaSet(db, key, value) {
  db.prepare('INSERT INTO meta(key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

export function fingerprintManifest(file) {
  const stat = fs.statSync(file);
  return `${stat.size}:${stat.mtimeMs}:${PINNED_ASSETRIZZ_COMMIT}`;
}

export function openAssetIndex(options = {}) {
  const dbPath = options.dbPath || ':memory:';
  if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  ensureSchema(db);

  const api = {
    db,
    dbPath,
    parseCount: 0,
    buildCount: 0,

    close() { db.close(); },

    stats() {
      const count = db.prepare('SELECT COUNT(*) AS n FROM assets').get().n;
      return {
        entryCount: count,
        schemaVersion: Number(metaGet(db, 'schemaVersion') || 0),
        manifestPath: metaGet(db, 'manifestPath'),
        fingerprint: metaGet(db, 'fingerprint'),
        builtAt: metaGet(db, 'builtAt'),
        pinnedCommit: metaGet(db, 'pinnedCommit'),
        parseCount: api.parseCount,
        buildCount: api.buildCount,
      };
    },

    needsRebuild(manifestPath) {
      if (!manifestPath || !fs.existsSync(manifestPath)) return true;
      const count = db.prepare('SELECT COUNT(*) AS n FROM assets').get().n;
      if (!count) return true;
      return metaGet(db, 'fingerprint') !== fingerprintManifest(manifestPath)
        || metaGet(db, 'schemaVersion') !== String(INDEX_SCHEMA_VERSION);
    },

    buildFromRows(rows, meta = {}) {
      api.buildCount += 1;
      db.exec('BEGIN IMMEDIATE');
      try {
        db.exec('DELETE FROM assets; DELETE FROM assets_fts;');
        const insert = db.prepare(`
          INSERT INTO assets (
            slug, path, category, subcategory, subject, style_pack, description, tags,
            width, height, pivot_x, pivot_y, tileable, frame_kind, frame_grid,
            license, sha256, palette, search_text
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        const insertFts = db.prepare(`
          INSERT INTO assets_fts (rowid, slug, subject, category, subcategory, style_pack, description, tags, search_text)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        for (const row of rows) {
          if (!row?.slug || !row?.path) continue;
          const tags = JSON.stringify(row.tags || []);
          const search = tokenizeForIndex(row);
          const info = insert.run(
            row.slug, row.path, row.category || null, row.subcategory || null, row.subject || null,
            row.style_pack || null, row.description || null, tags,
            Number(row.width) || null, Number(row.height) || null,
            row.pivot?.x ?? null, row.pivot?.y ?? null, row.tileable ? 1 : 0,
            row.frame_info?.kind || null, JSON.stringify(row.frame_info?.grid || null),
            row.license || null, row.sha256 || null, JSON.stringify(row.palette || []),
            search,
          );
          const id = Number(info.lastInsertRowid);
          insertFts.run(
            id, row.slug, row.subject || '', row.category || '', row.subcategory || '',
            row.style_pack || '', row.description || '', tags, search,
          );
        }
        metaSet(db, 'schemaVersion', INDEX_SCHEMA_VERSION);
        metaSet(db, 'builtAt', new Date().toISOString());
        metaSet(db, 'pinnedCommit', meta.pinnedCommit || PINNED_ASSETRIZZ_COMMIT);
        if (meta.manifestPath) metaSet(db, 'manifestPath', meta.manifestPath);
        if (meta.fingerprint) metaSet(db, 'fingerprint', meta.fingerprint);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return api.stats();
    },

    buildFromManifest(manifestPath, options = {}) {
      api.parseCount += 1;
      const { rows, errors } = readManifestFile(manifestPath);
      const stats = api.buildFromRows(rows, {
        manifestPath,
        fingerprint: fingerprintManifest(manifestPath),
        pinnedCommit: options.pinnedCommit || PINNED_ASSETRIZZ_COMMIT,
      });
      return { ...stats, parseErrors: errors, parsedRows: rows.length };
    },

    ensureBuilt(manifestPath, options = {}) {
      if (!api.needsRebuild(manifestPath) && !options.force) return api.stats();
      return api.buildFromManifest(manifestPath, options);
    },

    getBySlug(slug) {
      const row = db.prepare('SELECT * FROM assets WHERE slug = ?').get(slug);
      return row ? hydrate(row) : null;
    },

    getBySubject(subject, filters = {}) {
      let sql = 'SELECT * FROM assets WHERE subject = ?';
      const params = [subject];
      if (filters.category) { sql += ' AND category = ?'; params.push(filters.category); }
      if (filters.style_pack) { sql += ' AND style_pack = ?'; params.push(filters.style_pack); }
      sql += ' ORDER BY style_pack, slug';
      return db.prepare(sql).all(...params).map(hydrate);
    },

    ftsSearch(match, filters = {}, limit = 80) {
      const clauses = ['assets_fts MATCH ?'];
      const params = [match];
      if (filters.category) { clauses.push('a.category = ?'); params.push(filters.category); }
      if (filters.subcategory) { clauses.push('a.subcategory = ?'); params.push(filters.subcategory); }
      if (filters.style_pack) { clauses.push('a.style_pack = ?'); params.push(filters.style_pack); }
      if (filters.minWidth) { clauses.push('a.width >= ?'); params.push(Number(filters.minWidth)); }
      if (filters.minHeight) { clauses.push('a.height >= ?'); params.push(Number(filters.minHeight)); }
      const sql = `
        SELECT a.*, bm25(assets_fts) AS fts_rank
          FROM assets_fts
          JOIN assets a ON a.id = assets_fts.rowid
         WHERE ${clauses.join(' AND ')}
         ORDER BY fts_rank
         LIMIT ?
      `;
      params.push(Math.max(1, Math.min(400, Number(limit) || 80)));
      try {
        return db.prepare(sql).all(...params).map(hydrate);
      } catch {
        return [];
      }
    },

    filterScan(filters = {}, limit = 200) {
      const clauses = [];
      const params = [];
      if (filters.category) { clauses.push('category = ?'); params.push(filters.category); }
      if (filters.subcategory) { clauses.push('subcategory = ?'); params.push(filters.subcategory); }
      if (filters.style_pack) { clauses.push('style_pack = ?'); params.push(filters.style_pack); }
      if (filters.subject) { clauses.push('subject = ?'); params.push(filters.subject); }
      const where = clauses.length ? 'WHERE ' + clauses.join(' AND ') : '';
      params.push(Math.max(1, Math.min(1000, Number(limit) || 200)));
      return db.prepare(`SELECT * FROM assets ${where} ORDER BY slug LIMIT ?`).all(...params).map(hydrate);
    },

    subjects(category) {
      if (category) {
        return db.prepare('SELECT DISTINCT subject FROM assets WHERE category = ? ORDER BY subject').all(category)
          .map((r) => r.subject);
      }
      return db.prepare('SELECT DISTINCT subject FROM assets ORDER BY subject').all().map((r) => r.subject);
    },

    inventory() {
      const byCategory = Object.fromEntries(
        db.prepare('SELECT category, COUNT(*) AS n FROM assets GROUP BY category').all().map((r) => [r.category, r.n]),
      );
      const byStyle = Object.fromEntries(
        db.prepare('SELECT style_pack, COUNT(*) AS n FROM assets GROUP BY style_pack').all().map((r) => [r.style_pack, r.n]),
      );
      return { entryCount: api.stats().entryCount, byCategory, byStyle };
    },
  };

  if (options.manifestPath) api.ensureBuilt(options.manifestPath, options);
  else if (options.rows) api.buildFromRows(options.rows, options);
  return api;
}

function hydrate(row) {
  return {
    slug: row.slug,
    path: row.path,
    category: row.category,
    subcategory: row.subcategory,
    subject: row.subject,
    style_pack: row.style_pack,
    description: row.description,
    tags: safeJson(row.tags, []),
    width: row.width,
    height: row.height,
    pivot: { x: row.pivot_x, y: row.pivot_y },
    tileable: !!row.tileable,
    frame_info: { kind: row.frame_kind, grid: safeJson(row.frame_grid, null) },
    license: row.license,
    sha256: row.sha256,
    palette: safeJson(row.palette, []),
    fts_rank: row.fts_rank,
  };
}

function safeJson(text, fallback) {
  try { return JSON.parse(text); } catch { return fallback; }
}

export { parseManifestText };
