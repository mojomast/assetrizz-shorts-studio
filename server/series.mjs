import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

class CatalogError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function text(value, label, limit) {
  if (typeof value !== 'string' || value.length > limit || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value)) {
    throw new CatalogError(`${label} must be text up to ${limit} characters.`);
  }
  return value.trim();
}

function number(value, label) {
  if (!Number.isInteger(value) || value < 1 || value > 9999) {
    throw new CatalogError(`${label} must be a whole number between 1 and 9999.`);
  }
  return value;
}

function editSeries({ series }, input) {
  const current = input.action === 'update' && series.find(s => s.id === input.id);
  if (input.action === 'update' && !current) throw new CatalogError('Unknown series.', 404);
  const title = text(input.title, 'Title', 120);
  if (!title) throw new CatalogError('Series title is required.');
  if (series.some(s => s !== current && s.title.toLowerCase() === title.toLowerCase())) {
    throw new CatalogError('That series title is already in use.', 409);
  }
  const row = current || { id: `series_${randomUUID()}`, createdAt: Date.now() };
  const { description = row.description ?? '' } = input;
  Object.assign(row, { title, description: text(description, 'Description', 2000), updatedAt: Date.now() });
  if (!current) series.push(row);
}

function assign({ series, episodes }, input, network) {
  const { episodeId, seriesId } = input;
  if (!network.episodes.some(e => e.id === episodeId)) throw new CatalogError('Unknown network episode.', 404);
  const existing = episodes.find(e => e.episodeId === episodeId);
  const { description = existing?.description ?? '', tags = existing?.tags ?? [] } = input;
  if (!Array.isArray(tags) || tags.length > 20) throw new CatalogError('Use at most 20 tags.');
  const row = {
    episodeId, seriesId, seasonNumber: null, episodeNumber: null,
    description: text(description, 'Description', 2000),
    tags: [...new Set(tags.map(tag => text(tag, 'Tag', 40)).filter(Boolean))], updatedAt: Date.now(),
  };
  if (seriesId !== null) {
    if (!series.some(s => s.id === seriesId)) throw new CatalogError('Unknown series.', 404);
    row.seasonNumber = number(input.seasonNumber, 'Season');
    row.episodeNumber = number(input.episodeNumber, 'Episode');
    const conflict = episodes.find(e => e !== existing && e.seriesId === seriesId &&
      e.seasonNumber === row.seasonNumber && e.episodeNumber === row.episodeNumber);
    if (conflict) throw new CatalogError(`That number is already assigned to ${conflict.episodeId}.`, 409);
  }
  if (existing) Object.assign(existing, row);
  else episodes.push(row);
}

export function createSeries(dir, { send, readBody, writeJson }) {
  const file = path.join(dir, 'series.json');
  async function read() {
    try {
      const data = JSON.parse(await readFile(file, 'utf8'));
      if (data.version !== 1 || !Number.isSafeInteger(data.revision) ||
          !Array.isArray(data.series) || !Array.isArray(data.episodes)) throw new Error('Invalid catalog');
      return data;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      return { version: 1, revision: 0, series: [], episodes: [] };
    }
  }

  async function change(input) {
    if (!Number.isSafeInteger(input?.revision)) throw new CatalogError('Catalog revision required.');
    const data = await read();
    if (data.revision !== input.revision) throw new CatalogError('Catalog changed. Reload before saving.', 409);
    switch (input.action) {
      case 'create': case 'update': editSeries(data, input); break;
      case 'assign': {
        const { network } = JSON.parse(await readFile(path.join(dir, 'network.json'), 'utf8'));
        assign(data, input, network);
        break;
      }
      default: throw new CatalogError('Unknown catalog action.');
    }
    data.revision++;
    await writeJson(file, data);
    return data;
  }

  // Serialize the entire read/check/rename, including writes from different tabs.
  let pending = Promise.resolve();
  return async function series(req, res, url) {
    try {
      if (url.pathname !== '/api/series') return send(res, 404, { error: 'Unknown catalog route.' });
      if (req.method === 'GET') return send(res, 200, await read());
      if (req.method !== 'POST') return send(res, 405, { error: 'Use GET or POST.' });
      const input = await readBody(req).catch(() => { throw new CatalogError('Invalid request body.'); });
      const changeResult = pending.then(() => change(input));
      pending = changeResult.catch(() => {});
      return send(res, 200, await changeResult);
    } catch (error) {
      if (error instanceof CatalogError) return send(res, error.status, { error: error.message });
      return send(res, 500, { error: 'Unable to access the series catalog.' });
    }
  };
}
