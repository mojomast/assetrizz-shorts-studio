import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { broadcastable } from '../lib/editorial.mjs';

const fingerprint = episode => createHash('sha256').update(JSON.stringify(episode)).digest('hex');
const stationDigest = ({id,name,logo,number,accent,artDirection,sound}) =>
  fingerprint({id,name,logo,number,accent,artDirection,sound});
const active = job => ['rendering', 'publishing'].includes(job.status);
const limit = 3;

export function createFactory(dataDir, getNetwork, renderer, append, publishedId = () => null) {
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
    if (!station || (job.stationDigest && job.stationDigest !== stationDigest(station)) ||
        (renderer.matches && !renderer.matches(job.id, station, episode))) {
      return finish('failed', 'Station branding, sound or render source changed');
    }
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

  function status(){
    const renders = new Map(renderer.list().map(r => [r.id, r]));
    return jobs.map(job => ({ ...job, render: renders.get(job.id) }));
  }
  function cancel(id){
    const job=jobs.find(j=>j.id===id);
    if(!job||!active(job)) return null;
    const cancelled=save(job,{status:'cancelled',retryAt:null,error:null});
    renderer.cancel(id);
    return cancelled;
  }
  async function route(req, res, url, body) {
    function reply(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    }
    const action = `${req.method} ${url.pathname}`;
    if (action === 'GET /api/factory/status') {
      return reply(200, status());
    }
    if (action === 'POST /api/factory/cancel') {
      const cancelled=cancel(body?.id);
      return cancelled?reply(200,cancelled):reply(409,{error:'Job is not active'});
    }
    if (action !== 'POST /api/factory/queue') return reply(404, { error: 'Unknown factory route' });
    try { return reply(202, queue(body?.stationId,body?.episodeId)); }
    catch(error){ if(!error.status) throw error;return reply(error.status,{error:error.message}); }
  }
  function queue(stationId, episodeId) {
    function fail(status,message){throw Object.assign(new Error(message),{status})}
    const { stations, episodes } = getNetwork();
    const station = stations.find(s => s.id === stationId && s.enabled);
    const episode = episodes.find(e => e.id === episodeId);
    if (!station || !episode) fail(400,'Select an enabled station and saved episode');
    if (!broadcastable(episode)) fail(400,'Editorial review required');
    const pending = jobs.filter(j => active(j) && j.stationId === station.id);
    if (station.playlist.includes(episode.id) || pending.some(j => j.episodeId === episode.id)) {
      fail(409,'Episode already queued or in loop');
    }
    if (station.playlist.length + pending.length >= 500 || jobs.filter(active).length >= 100) {
      fail(409,'Loop or queue full');
    }
    const cutId = publishedId(episode.id) ?? null;
    const render = renderer.submit(episode, station, undefined, cutId);
    let job;
    try {
      job = save({ id: render.id, stationId: station.id, episodeId: episode.id, title: episode.title,
        cutId, episodeHash: render.episodeHash, stationDigest: stationDigest(station),
        digest: fingerprint(episode), attempts: 0, createdAt: Date.now() }, { status: 'rendering' });
    } catch (err) {
      renderer.cancel(render.id);
      throw err;
    }
    schedule();
    return job;
  }
  return Object.assign(route,{queue,status,cancel});
}
