import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expandSeason } from '../lib/season.mjs';
import { broadcastable } from '../lib/editorial.mjs';

const digest = episode => createHash('sha256').update(JSON.stringify(episode)).digest('hex');
const active = job => ['rendering', 'publishing'].includes(job?.status);
const pending = item => !['done', 'failed', 'cancelled'].includes(item.status);
function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), {status});
}
function integer(n, min, max, label) {
  check(Number.isSafeInteger(n) && n >= min && n <= max, `${label}: expected ${min}–${max}`);
  return n;
}

export function createAutopilot(dataDir, getNetwork, change, queue, status, cancel) {
  const file = join(dataDir, 'autopilot.json');
  let run = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  let timer;
  const busy = () => ['saving', 'running'].includes(run?.status);

  function save(next) {
    next = {...next, updatedAt: Date.now()};
    writeFileSync(file + '.tmp', JSON.stringify(next), {mode: 0o600, flush: true});
    renameSync(file + '.tmp', file);
    run = next;
  }

  function prepare({templateId, stationId, plan, maxSeconds = 600, retries = 1, maxAttempts, revision}) {
    const network = getNetwork();
    check(revision === undefined || revision === network.revision, 'Network changed. Preview again.', 409);
    const template = network.episodes.find(e => e.id === templateId);
    const station = network.stations.find(s => s.id === stationId && s.enabled);
    check(template && station, 'Choose a saved script and enabled station');
    integer(maxSeconds, 1, 3600, 'Season seconds');
    integer(retries, 0, 3, 'Retries per episode');
    check(Array.isArray(plan?.rows), 'Supply a season plan with rows');
    const count = plan.rows.length;
    maxAttempts = integer(maxAttempts === undefined ? count * (1 + retries) : maxAttempts, count, 400, 'Factory attempts');
    const reserved = status().filter(j => active(j) && j.stationId === stationId).length;
    check(station.playlist.length + reserved + count <= 500, 'Not enough station loop capacity');
    check(Buffer.byteLength(JSON.stringify(template)) * count <= 8 * 1024 ** 2, 'Template copies exceed 8 MiB');
    const batch = expandSeason(template, plan, network.episodes);
    let seconds = 0;
    const items = batch.episodes.map((e, i) => {
      check(broadcastable(e), `${e.id}: editorial review required`);
      const duration = e.lines.reduce((n, l) => n + l.duration, 0);
      seconds += duration;
      return {...batch.qa[i], title: e.title, digest: digest(e), status: 'waiting', attempts: 0};
    });
    check(seconds <= maxSeconds + 1e-9, `Season exceeds ${maxSeconds}s budget`);
    check(Buffer.byteLength(JSON.stringify(batch.episodes)) <= 8 * 1024 ** 2, 'Season exceeds 8 MiB');
    return {batch, draft: {templateId, stationId, plan, maxSeconds, retries, maxAttempts,
      seconds: +seconds.toFixed(3), revision: network.revision, items}};
  }

  // Intent is durable before the single network transaction. Replay only at the
  // original revision; otherwise require an exact match for every saved script.
  function commit(batch) {
    try {
      let network = getNetwork();
      if (network.revision === run.revision) {
        if (!batch) {
          batch = prepare(run).batch;
          check(batch.episodes.every((e, i) => digest(e) === run.items[i].digest), 'Expansion changed');
        }
        network = change({revision: run.revision, operations: batch.operations});
      }
      for (const item of run.items) {
        const episode = network.episodes.find(e => e.id === item.id);
        check(episode && digest(episode) === item.digest, `${item.id}: saved script missing or changed`);
      }
    } catch (error) {
      save({...run, status: 'failed', error: error.message,
        items: run.items.map(item => ({...item, status: 'failed'}))});
      throw error;
    }
    save({...run, status: 'running'});
  }

  function update(item, patch) {
    const items = run.items.map(i => i === item ? {...i, ...patch} : i);
    const state = items.some(pending) ? 'running' : items.every(i => i.status === 'done') ? 'done' : 'failed';
    save({...run, items, status: state});
  }

  // Factory persists newest first. A crash between enqueue and recording its
  // ID leaves a dispatch intent. Ignore jobs from earlier attempts on replay.
  function findJob(item) {
    return status().find(j => j.stationId === run.stationId && j.episodeId === item.id &&
      (item.jobId ? j.id === item.jobId : item.status === 'dispatching' && !item.previous.includes(j.id)));
  }

  // Recover a stop persisted just before a process exit, before Factory's
  // asynchronous publication loop gets another chance to append.
  function finishCancellation() {
    if (run?.status !== 'cancelled' || !cancel) return;
    for (const item of run.items) {
      if (item.status === 'cancelled' && item.jobId && active(findJob(item))) cancel(item.jobId);
    }
  }
  finishCancellation();

  function retry(item, error) {
    const again = item.attempts <= run.retries && run.used < run.maxAttempts;
    update(item, {status: again ? 'retry' : 'failed', error,
      retryAt: again ? Date.now() + 1000 * 2 ** (item.attempts - 1) : null});
  }

  function tick() {
    if (run.status === 'saving') commit();
    const item = run.items.find(pending);
    const network = getNetwork();
    const episode = network.episodes.find(e => e.id === item.id);
    const station = network.stations.find(s => s.id === run.stationId);
    const fail = error => update(item, {status: 'failed', error});
    const job = ['dispatching', 'queued'].includes(item.status) ? findJob(item) : null;
    if (active(job)) {
      if (!item.jobId) update(item, {jobId: job.id, status: 'queued'});
      return;
    }
    if (!episode || digest(episode) !== item.digest || !broadcastable(episode)) return fail('Saved episode changed');
    if (station?.playlist.includes(item.id)) return update(item, {status: 'done', error: null});
    if (!station?.enabled) return fail('Station unavailable');
    if (item.status === 'dispatching' || item.status === 'queued') {
      if (job?.status === 'cancelled') return update(item, {status: 'cancelled', error: 'Factory job cancelled'});
      if (job?.status === 'done') return fail('Published episode removed from loop');
      return retry(item, job?.error || 'Factory job missing or interrupted');
    }
    if (item.retryAt > Date.now()) return;
    if (run.used >= run.maxAttempts) return fail('Factory attempt budget exhausted');
    const previous = status().filter(j => j.stationId === run.stationId && j.episodeId === item.id).map(j => j.id);
    const intent = {...item, status: 'dispatching', previous, attempts: item.attempts + 1,
      jobId: null, retryAt: null, error: null};
    save({...run, used: run.used + 1, items: run.items.map(i => i === item ? intent : i)});
    let submitted;
    try { submitted = queue(run.stationId, item.id); }
    catch (error) { return retry(intent, error.message); }
    update(intent, {status: 'queued', jobId: submitted.id});
  }

  function schedule() {
    if (timer || !busy()) return;
    timer = setTimeout(() => {
      timer = null;
      try { if (busy()) tick(); }
      catch (error) { console.error('Autopilot:', error); }
      finally { schedule(); }
    }, 1000);
    timer.unref();
  }
  schedule();

  function report() {
    if (!run) return null;
    const network = getNetwork();
    const loop = network.stations.find(s => s.id === run.stationId)?.playlist || [];
    const jobs = status();
    const items = run.items.map(({previous, digest, ...item}) => ({...item,
      saved: network.episodes.some(e => e.id === item.id), scheduled: loop.includes(item.id),
      factory: jobs.find(j => j.id === item.jobId)?.status}));
    return {...run, items, saved: items.filter(i => i.saved).length, scheduled: items.filter(i => i.scheduled).length};
  }

  return async function route(req, res, url, body) {
    function reply(code, data) {
      res.writeHead(code, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
      res.end(JSON.stringify(data));
    }
    try {
      switch (`${req.method} ${url.pathname}`) {
        case 'GET /api/autopilot/status': return reply(200, report());
        case 'POST /api/autopilot/preview': {
          const {batch, draft} = prepare(body);
          return reply(200, {...draft, episodes: batch.episodes});
        }
        case 'POST /api/autopilot/start': {
          check(!busy(), 'Season already running', 409);
          check(Number.isSafeInteger(body?.revision), 'Preview first and supply revision');
          const {batch, draft} = prepare(body);
          save({...draft, id: randomUUID(), status: 'saving', used: 0, createdAt: Date.now()});
          commit(batch);
          return reply(202, report());
        }
        case 'POST /api/autopilot/cancel': {
          check(busy() && body?.id === run.id, 'Season is not active', 409);
          const item = run.items.find(pending);
          const job = findJob(item);
          save({...run, status: 'cancelled', items: run.items.map(i => pending(i) ? {...i, status: 'cancelled',
            jobId: i === item ? job?.id || i.jobId : i.jobId, retryAt: null} : i)});
          finishCancellation();
          return reply(200, report());
        }
        default: return reply(404, {error: 'Unknown autopilot route'});
      }
    } catch (error) { return reply(error.status || 400, {error: error.message}); }
    finally { schedule(); }
  };
}
