import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const fingerprint = episode => createHash('sha256').update(JSON.stringify(episode)).digest('hex');
const active = job => ['rendering', 'publishing'].includes(job.status);
const limit = 3;

export function createFactory(dataDir, getNetwork, renderer, append) {
  const path = join(dataDir, 'factory.json');
  let jobs = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
  let timer;

  function save(job, patch) {
    const next = { ...job, ...patch, updatedAt: Date.now() };
    const list = jobs.includes(job) ? jobs.map(j => j === job ? next : j) : [next, ...jobs];
    let completed = 0;
    const retained = list.filter(j => active(j) || ++completed <= 100);
    writeFileSync(path + '.tmp', JSON.stringify(retained), { mode: 0o600, flush: true });
    renameSync(path + '.tmp', path);
    jobs = retained;
    return next;
  }

  function reconcile(job, render) {
    const finish = (status, error = null) => save(job, { status, error, retryAt: null });
    if (!render || render.stationId !== job.stationId || render.episodeId !== job.episodeId) {
      return finish('failed', 'Render missing or mismatched');
    }
    if (render.status === 'cancelled') return finish('cancelled');
    if (['queued', 'running'].includes(render.status)) return;
    if (render.status !== 'done') return finish('failed', render.error || 'Render failed');
    let file;
    try { file = renderer.file(job.id); }
    catch (err) { return finish('failed', err.message); }
    if (!file) return finish('failed', 'MP4 missing or changed');

    const { stations, episodes } = getNetwork();
    const station = stations.find(s => s.id === job.stationId);
    const episode = episodes.find(e => e.id === job.episodeId);
    if (!episode || fingerprint(episode) !== job.digest) return finish('failed', 'Saved episode changed');
    // A crash after network commit but before factory commit must not append twice.
    if (station?.playlist.includes(job.episodeId)) return finish('done');
    if (!station?.enabled) return finish('failed', 'Station unavailable');
    if (station.playlist.length >= 500) return finish('failed', 'Station loop full');
    if (job.attempts >= limit) return finish('failed', 'Append attempts exhausted');
    if (job.retryAt > Date.now()) return;

    job = save(job, { status: 'publishing', attempts: job.attempts + 1, retryAt: null });
    try {
      append(job.stationId, job.episodeId);
    } catch (err) {
      if (job.attempts >= limit) return finish('failed', err.message);
      return save(job, { error: err.message, retryAt: Date.now() + 1000 * 2 ** (job.attempts - 1) });
    }
    finish('done');
  }

  function schedule() {
    if (timer || !jobs.some(active)) return;
    timer = setTimeout(() => {
      timer = null;
      try {
        const renders = new Map(renderer.list().map(r => [r.id, r]));
        for (const job of jobs.filter(active).reverse()) {
          try { reconcile(job, renders.get(job.id)); }
          catch (err) { console.error('Factory job:', job.id, err); }
        }
      } catch (err) { console.error('Factory queue:', err); }
      finally { schedule(); }
    }, 1000);
    timer.unref();
  }
  schedule();

  return async function route(req, res, url, body) {
    function reply(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
    const action = `${req.method} ${url.pathname}`;
    if (action === 'GET /api/factory/status') {
      const renders = new Map(renderer.list().map(r => [r.id, r]));
      return reply(200, jobs.map(job => ({ ...job, render: renders.get(job.id) })));
    }
    if (action === 'POST /api/factory/cancel') {
      const job = jobs.find(j => j.id === body?.id);
      if (!job || !active(job)) return reply(409, { error: 'Job is not active' });
      // Persist the publication veto even if the render already completed.
      const cancelled = save(job, { status: 'cancelled', retryAt: null, error: null });
      renderer.cancel(job.id);
      return reply(200, cancelled);
    }
    if (action !== 'POST /api/factory/queue') return reply(404, { error: 'Unknown factory route' });
    const { stations, episodes } = getNetwork();
    const station = stations.find(s => s.id === body?.stationId && s.enabled);
    const episode = episodes.find(e => e.id === body?.episodeId);
    if (!station || !episode) return reply(400, { error: 'Select an enabled station and saved episode' });
    const pending = jobs.filter(j => active(j) && j.stationId === station.id);
    if (station.playlist.includes(episode.id) || pending.some(j => j.episodeId === episode.id)) {
      return reply(409, { error: 'Episode already queued or in loop' });
    }
    if (station.playlist.length + pending.length >= 500 || jobs.filter(active).length >= 100) {
      return reply(409, { error: 'Loop or queue full' });
    }
    const render = renderer.submit(episode, station);
    let job;
    try {
      job = save({ id: render.id, stationId: station.id, episodeId: episode.id, title: episode.title,
        digest: fingerprint(episode), attempts: 0, createdAt: Date.now() }, { status: 'rendering' });
    } catch (err) {
      renderer.cancel(render.id);
      throw err;
    }
    schedule();
    reply(202, job);
  };
}
