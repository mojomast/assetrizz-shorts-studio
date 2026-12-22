// Long-run, checkpointed RizzTV playout soak harness.
// Backwards-compatible sibling of scripts/soak.mjs: soak.mjs still performs the
// original 3-station acceptance check; this script adds JSONL checkpoints,
// resume/append mode, summary-only mode, multiple viewers, resource/disk
// sampling, optional HLS monitoring and fault injection hooks.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
  appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statfsSync, statSync, writeFileSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { setTimeout as sleep } from 'node:timers/promises';
import { validatePlaylist } from '../lib/hls-validate.mjs';
import { loadPlaywright } from './playwright-module.mjs';

const execFileAsync = promisify(execFile);
const DAY_MS = 86400000;
const MB = 1024 * 1024;

function parseArgs(argv) {
  const options = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { options._.push(arg); continue; }
    const eq = arg.indexOf('=');
    const key = (eq > 0 ? arg.slice(2, eq) : arg.slice(2)).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    if (eq > 0) { options[key] = arg.slice(eq + 1); continue; }
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { options[key] = next; i++; }
    else options[key] = true;
  }
  return options;
}

export function parseDuration(value) {
  if (typeof value === 'number') return value;
  const text = String(value ?? '').trim();
  const match = /^(\d+(?:\.\d+)?)\s*(s|m|h)?$/i.exec(text);
  if (!match) throw new Error(`Invalid duration: ${value}`);
  const amount = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  return unit === 'h' ? amount * 3600 : unit === 'm' ? amount * 60 : amount;
}

export function dirUsage(path) {
  if (!path) return { bytes: 0, files: 0, dirs: 0 };
  let bytes = 0, files = 0, dirs = 0;
  const stack = [resolve(path)];
  while (stack.length) {
    const current = stack.pop();
    let entries;
    try { entries = readdirSync(current, { withFileTypes: true }); }
    catch { continue; }
    for (const entry of entries) {
      const full = join(current, entry.name);
      try {
        if (entry.isDirectory()) { dirs++; stack.push(full); }
        else if (entry.isFile()) { bytes += statSync(full).size; files++; }
      } catch { /* File removed during scan. */ }
    }
  }
  return { bytes, files, dirs };
}

function diskFreeBytes(path) {
  try {
    const stat = statfsSync(path);
    return stat.bavail * stat.bsize;
  } catch { return null; }
}

// Cross-platform optional server process sampler. Uses PowerShell on Windows
// (one short-lived process per checkpoint) and /proc on Linux.
export function createProcessSampler(pid) {
  if (!pid) return null;
  let lastCpuSeconds = null, lastAt = null;
  return async () => {
    try {
      let rssBytes = null, cpuSeconds = null;
      if (process.platform === 'win32') {
        const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
          `$p = Get-Process -Id ${Number(pid)} -ErrorAction Stop; "$($p.WorkingSet64) $($p.CPU)"`], { timeout: 4000 });
        const [rss, cpu] = stdout.trim().split(/\s+/).map(Number);
        if (Number.isFinite(rss)) rssBytes = rss;
        if (Number.isFinite(cpu)) cpuSeconds = cpu;
      } else {
        const status = readFileSync(`/proc/${pid}/status`, 'utf8');
        const rss = /VmRSS:\s+(\d+)\s+kB/.exec(status);
        if (rss) rssBytes = Number(rss[1]) * 1024;
        const stat = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ').at(-1).split(' ');
        cpuSeconds = (Number(stat[11]) + Number(stat[12])) / 100;
      }
      const now = Date.now();
      const cpuPercent = cpuSeconds !== null && lastCpuSeconds !== null && now > lastAt
        ? Number((((cpuSeconds - lastCpuSeconds) / ((now - lastAt) / 1000)) * 100).toFixed(2)) : null;
      if (cpuSeconds !== null) { lastCpuSeconds = cpuSeconds; lastAt = now; }
      return { rssBytes, cpuSeconds, cpuPercent };
    } catch { return null; }
  };
}

export function createHlsMonitor(baseUrl, stationId) {
  let previous = null;
  let startedAt = null;
  const stats = {
    stationId, polls: 0, running: false, source: null, episodeId: null, sequence: null,
    firstSequence: null, lastSequence: null, segmentsObserved: 0, httpErrors: 0,
    continuityFailures: 0, staleSamples: 0, errorSamples: 0, restarts: 0, restartsStart: null,
    stallCount: 0, stalledSamples: 0, maxPublicationAgeMs: null, lastSegmentBytes: null,
    minWindowSeconds: null, continuityErrors: [], errorMessages: [], lastError: null,
    finalStale: false, continuityOk: true, windowOk: true, lastCheckedAt: null,
    lastSegmentDuration: null, lastPublicationAt: null, retainedBytes: null, lastFetchedSequence: null,
  };
  async function get(path, timeout = 5000) {
    const res = await fetch(new URL(path, baseUrl), { signal: AbortSignal.timeout(timeout), cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} ${path}`);
    return res;
  }
  async function poll(requestedStation) {
    const id = requestedStation || stationId;
    if (!id) return { enabled: false, stats };
    stats.polls++;
    stats.lastCheckedAt = Date.now();
    let status;
    try {
      status = await (await get('/api/hls/status')).json();
      stats.httpErrors = Math.max(0, stats.httpErrors); // status fetch succeeded
    } catch (error) {
      stats.httpErrors++;
      stats.lastError = `status: ${error.message}`;
      return { enabled: true, stationId: id, running: false, error: stats.lastError, stats };
    }
    const row = (status.stations ?? []).find(item => item.stationId === id);
    const disabled = (status.disabledStations ?? []).find(item => item.stationId === id);
    if (!row) {
      stats.running = false;
      stats.lastError = disabled ? 'Station disabled' : 'Station not reported';
      stats.finalStale = false;
      return { enabled: true, stationId: id, running: false, disabled: Boolean(disabled), autoStart: disabled?.autoStart ?? false, stats };
    }
    stats.running = Boolean(row.running);
    stats.source = row.source ?? null;
    stats.episodeId = row.episodeId ?? null;
    stats.sequence = row.sequence ?? null;
    stats.stale = Boolean(row.stale);
    stats.finalStale = Boolean(row.stale);
    stats.restarts = row.restarts ?? 0;
    if (stats.restartsStart === null) stats.restartsStart = stats.restarts;
    stats.stallCount = row.stallCount ?? 0;
    if (row.encoderStalled) stats.stalledSamples++;
    if (row.stale) stats.staleSamples++;
    if (row.error) {
      stats.errorSamples++;
      stats.lastError = row.error;
      if (!stats.errorMessages.includes(row.error)) stats.errorMessages.push(row.error);
    } else stats.lastError = null;
    if (typeof row.publicationAgeMs === 'number') {
      stats.maxPublicationAgeMs = Math.max(stats.maxPublicationAgeMs ?? 0, row.publicationAgeMs);
    }
    if (typeof row.lastSegmentBytes === 'number') stats.lastSegmentBytes = row.lastSegmentBytes;
    stats.lastSegmentDuration = row.lastSegmentDuration ?? null;
    stats.lastPublicationAt = row.lastPublishedAt ?? null;
    stats.retainedBytes = row.retainedBytes ?? null;
    if (typeof row.continuityErrors === 'number' && row.continuityErrors > 0 && row.continuityError && !stats.continuityErrors.includes(row.continuityError)) {
      stats.continuityErrors.push(row.continuityError);
    }
    if (!row.running || !row.playlist) return { enabled: true, ...row, stats };
    if (startedAt === null) startedAt = Date.now();
    try {
      const indexRes = await get(row.playlist);
      const text = await indexRes.text();
      const check = validatePlaylist(text, previous, { ignoreWindow: Date.now() - startedAt < 10000 });
      if (check.mediaSequence != null) {
        statisticsMergeSequence(stats, check);
      }
      if (!check.ok) {
        stats.continuityOk = false;
        stats.continuityFailures++;
        for (const error of check.errors) if (!stats.continuityErrors.includes(error)) stats.continuityErrors.push(error);
      } else if (previous && previous.ok === false) {
        // A repaired playlist does not erase earlier continuity failures.
      }
      stats.windowOk = check.windowOk;
      stats.minWindowSeconds = stats.minWindowSeconds === null ? check.totalDuration : Math.min(stats.minWindowSeconds, check.totalDuration);
      previous = check;
      const last = check.segments.at(-1);
      if (last && check.lastSequence !== stats.lastFetchedSequence) {
        stats.lastFetchedSequence = check.lastSequence;
        const segRes = await get(`/api/hls/${encodeURIComponent(id)}/${last.uri}`);
        const bytes = Buffer.from(await segRes.arrayBuffer());
        stats.lastSegmentBytes = bytes.length;
        stats.lastSegmentDuration = last.duration;
        stats.segmentsObserved++;
        if (!bytes.length || bytes.length % 188 !== 0 || bytes[0] !== 0x47 || bytes[bytes.length - 188] !== 0x47) {
          stats.continuityOk = false;
          stats.continuityFailures++;
          const error = `Invalid TS segment ${last.uri} (${bytes.length} bytes)`;
          if (!stats.continuityErrors.includes(error)) stats.continuityErrors.push(error);
        }
      }
    } catch (error) {
      stats.httpErrors++;
      stats.lastError = `media: ${error.message}`;
    }
    return { enabled: true, ...row, continuity: previous, stats };
  }
  return { poll, stats };
}

function statisticsMergeSequence(stats, check) {
  if (stats.firstSequence === null) stats.firstSequence = check.mediaSequence;
  if (check.lastSequence != null) {
    if (stats.lastSequence === null || check.lastSequence > stats.lastSequence) stats.lastSequence = check.lastSequence;
  }
}

// Pure summary builder over the JSONL records so it can be unit tested and used
// by `--summarize` without launching a browser.
export function summarizeRunLog(records, { generatedAt = Date.now() } = {}) {
  const runs = new Map();
  for (const record of records) {
    if (!record || typeof record !== 'object' || !record.runId) continue;
    if (!runs.has(record.runId)) runs.set(record.runId, { runId: record.runId, start: null, end: null, checkpoints: [] });
    const run = runs.get(record.runId);
    if (record.type === 'run_start') run.start = record;
    else if (record.type === 'run_end') run.end = record;
    else if (record.type === 'checkpoint') run.checkpoints.push(record);
  }
  const runSummaries = [];
  let latestHls = null, latestHlsRun = null;
  for (const run of runs.values()) {
    if (!run.start && !run.checkpoints.length) continue;
    const start = run.start ?? { startedAt: run.checkpoints[0]?.ts, requestedSeconds: null, options: {} };
    const checkpoints = run.checkpoints.slice().sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
    const last = checkpoints.at(-1) ?? null;
    const first = checkpoints[0] ?? null;
    const measuredMs = run.end?.elapsedMs ?? (last?.elapsedMs ?? 0);
    const requestedSeconds = start.requestedSeconds ?? null;
    const maxGapMs = start.options?.maxGapMs ?? 2000;
    const completed = Boolean(run.end?.completed && requestedSeconds !== null && measuredMs >= requestedSeconds * 1000 - 1);
    const finalViewers = run.end?.viewers ?? last?.viewers ?? [];
    const viewers = finalViewers.map(viewer => ({ ...viewer }));
    let unexpectedErrors = 0, duringFaultErrors = 0;
    const errorSamples = [];
    let maxGap = 0, maxPageGap = 0, maxReadback = 0;
    let maxCpu = 0, maxRss = 0;
    const faultEvents = [];
    for (const cp of checkpoints) {
      unexpectedErrors += cp.errors?.unexpectedDelta ?? 0;
      duringFaultErrors += cp.errors?.duringFaultDelta ?? 0;
      for (const sample of cp.errors?.samples ?? []) {
        if (errorSamples.length < 200) errorSamples.push(sample);
      }
      maxGap = Math.max(maxGap, cp.sampling?.maxGapMs ?? 0);
      maxPageGap = Math.max(maxPageGap, cp.sampling?.maxPageGapMs ?? 0);
      maxReadback = Math.max(maxReadback, cp.sampling?.maxReadbackMs ?? 0);
      maxCpu = Math.max(maxCpu, cp.process?.cpuPercent ?? 0);
      maxRss = Math.max(maxRss, cp.process?.rssBytes ?? 0);
      for (const fault of cp.faults ?? []) faultEvents.push(fault);
      if (cp.hls?.enabled) { latestHls = cp.hls; latestHlsRun = run.runId; }
    }
    const draws = viewers.reduce((sum, v) => sum + (v.draws ?? 0), 0);
    const maxDrawGapMs = viewers.reduce((max, v) => Math.max(max, v.maxDrawGapMs ?? 0), 0);
    const maxRafGapMs = viewers.reduce((max, v) => Math.max(max, v.maxRafGapMs ?? 0), 0);
    const hidden = viewers.reduce((sum, v) => sum + (v.hidden ?? 0), 0);
    const contextLosses = viewers.reduce((sum, v) => sum + (v.contextLosses ?? 0), 0);
    const pixelChanges = viewers.reduce((sum, v) => sum + (v.pixelChanges ?? 0), 0);
    const dialogueChanges = viewers.reduce((sum, v) => sum + (v.dialogueChanges ?? 0), 0);
    const stationSwitches = viewers.reduce((sum, v) => sum + (v.stationSwitches ?? 0), 0);
    const programTransitions = viewers.reduce((sum, v) => sum + (v.programTransitions ?? 0), 0);
    const firstDisk = first?.disk ?? null, lastDisk = last?.disk ?? null;
    const samplingOK = maxGap <= maxGapMs && maxPageGap <= maxGapMs;
    const drawingOK = draws > 0 && maxDrawGapMs <= 2000 && contextLosses === 0;
    const contentOK = viewers.length > 0 && viewers.every(v => (v.pixelChanges ?? 0) > 0 &&
      (v.maxStaticMs ?? 0) <= (v.liveSamples > 0 ? 5000 : 0) && (v.liveOk !== false));
    const failures = [];
    if (!completed) failures.push(run.end ? (run.end.completed ? 'measured duration shorter than requested' : `run ended early (${run.end.reason ?? 'interrupted'})`) : 'run has no run_end record (interrupted)');
    if (!samplingOK) failures.push(`sampling gap exceeds ${maxGapMs} ms (node ${maxGap} ms, page ${maxPageGap} ms)`);
    if (!drawingOK) failures.push('canvas draw continuity failed');
    if (unexpectedErrors > 0) failures.push(`${unexpectedErrors} unexpected page/HTTP error(s)`);
    if (!contentOK) failures.push('playback content continuity failed');
    if (viewers.length && !dialogueChanges) failures.push('no dialogue changes observed');
    const hls = last?.hls ?? null;
    const hlsEnabled = Boolean(hls?.enabled);
    const hlsOK = !hlsEnabled || Boolean(hls && hls.continuityOk && hls.httpErrors === 0 && !hls.finalStale && !hls.errorSamples && hls.continuityFailures === 0);
    if (!hlsOK) failures.push('HLS health/continuity check failed');
    runSummaries.push({
      runId: run.runId, startedAt: start.startedAt ?? null, endedAt: run.end?.endedAt ?? null,
      requestedSeconds, measuredSeconds: Number((measuredMs / 1000).toFixed(3)),
      checkpointSpanSeconds: first && last ? Number(((last.ts - first.ts) / 1000).toFixed(3)) : 0,
      checkpoints: checkpoints.length, completed, interrupted: !run.end || run.end.completed === false,
      endReason: run.end?.reason ?? (run.end ? null : 'missing run_end'),
      verdict: { ok: failures.length === 0, failures },
      sampling: { maxGapMs: maxGap, maxPageGapMs: maxPageGap, maxReadbackMs: maxReadback, samplingOK },
      drawing: { draws, maxDrawGapMs, maxRafGapMs, hidden, contextLosses, drawingOK },
      playback: { pixelChanges, dialogueChanges, stationSwitches, programTransitions },
      viewers, errors: { unexpected: unexpectedErrors, duringFault: duringFaultErrors, samples: errorSamples },
      process: { maxCpuPercent: maxCpu, maxRssBytes: maxRss },
      disk: { first: firstDisk, last: lastDisk },
      faults: faultEvents, hls, hlsEnabled, hlsOK,
    });
  }
  const totalMeasuredSeconds = Number(runSummaries.reduce((sum, r) => sum + r.measuredSeconds, 0).toFixed(3));
  const longestContinuousSeconds = runSummaries.reduce((max, r) => Math.max(max, r.measuredSeconds), 0);
  const firstStart = runSummaries.map(r => r.startedAt).filter(Number.isFinite).sort((a, b) => a - b)[0] ?? null;
  const lastEnd = runSummaries.map(r => r.endedAt).filter(Number.isFinite).sort((a, b) => b - a)[0]
    ?? runSummaries.at(-1)?.endedAt ?? null;
  const finalRun = runSummaries.at(-1) ?? null;
  const hls = latestHls ?? finalRun?.hls ?? null;
  const diskFirst = runSummaries[0]?.disk?.first ?? null;
  const diskLast = finalRun?.disk?.last ?? null;
  return {
    generatedAt, runs: runSummaries,
    requestedSeconds: finalRun?.requestedSeconds ?? null,
    measuredSeconds: finalRun?.measuredSeconds ?? 0,
    totalMeasuredSeconds, longestContinuousSeconds,
    wallSpanSeconds: firstStart && lastEnd ? Number(((lastEnd - firstStart) / 1000).toFixed(3)) : null,
    interrupted: runSummaries.some(r => r.interrupted),
    completed: runSummaries.length > 0 && runSummaries.every(r => r.completed),
    verdict: {
      ok: runSummaries.length > 0 && runSummaries.every(r => r.verdict.ok),
      failures: runSummaries.flatMap(r => r.verdict.failures.map(failure => `${r.runId}: ${failure}`)),
    },
    sampling: finalRun?.sampling ?? null,
    drawing: finalRun?.drawing ?? null,
    playback: finalRun?.playback ?? null,
    viewers: finalRun?.viewers ?? [],
    errors: { unexpected: runSummaries.reduce((s, r) => s + r.errors.unexpected, 0),
      duringFault: runSummaries.reduce((s, r) => s + r.errors.duringFault, 0),
      samples: runSummaries.flatMap(r => r.errors.samples) },
    process: {
      maxCpuPercent: Math.max(0, ...runSummaries.map(r => r.process.maxCpuPercent)),
      maxRssBytes: Math.max(0, ...runSummaries.map(r => r.process.maxRssBytes)),
    },
    disk: {
      dataDirBytesFirst: diskFirst?.dataDirBytes ?? null, dataDirBytesLast: diskLast?.dataDirBytes ?? null,
      dataDirGrowthBytes: diskFirst && diskLast ? diskLast.dataDirBytes - diskFirst.dataDirBytes : null,
      assetCacheBytesFirst: diskFirst?.assetCacheBytes ?? null, assetCacheBytesLast: diskLast?.assetCacheBytes ?? null,
      assetCacheGrowthBytes: diskFirst && diskLast ? diskLast.assetCacheBytes - diskFirst.assetCacheBytes : null,
      assetCacheFilesGrowth: diskFirst && diskLast ? diskLast.assetCacheFiles - diskFirst.assetCacheFiles : null,
      rendersBytesLast: diskLast?.rendersBytes ?? null, diskFreeBytesLast: diskLast?.diskFreeBytes ?? null,
    },
    hls: hls ? { ...hls, enabled: Boolean(hls.enabled) } : { enabled: false },
  };
}

// ---- Browser harness ----

const PROBE_SOURCE = () => {
  const tile = document.createElement('canvas');
  tile.width = 160; tile.height = 58;
  window.sampleContext = tile.getContext('2d', { willReadFrequently: true });
  const canvas = document.querySelector('#screen canvas');
  canvas.dataset.soak = '';
  const start = performance.now();
  const stats = { draws: 0, hidden: Number(document.hidden), contextLosses: 0 };
  let draw = start, raf = start, drawGap = 0, rafGap = 0;
  canvas.addEventListener('tvdraw', () => {
    const now = performance.now();
    drawGap = Math.max(drawGap, now - draw);
    draw = now;
    stats.draws++;
  });
  canvas.addEventListener('contextlost', () => stats.contextLosses++);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stats.hidden++; });
  requestAnimationFrame(function pulse() {
    const now = performance.now();
    rafGap = Math.max(rafGap, now - raf);
    raf = now;
    requestAnimationFrame(pulse);
  });
  window.drawStats = () => {
    const now = performance.now();
    return { ...stats, maxDrawGapMs: Math.ceil(Math.max(drawGap, now - draw)),
      maxRafGapMs: Math.ceil(Math.max(rafGap, now - raf)) };
  };
  window.__soakTunes = [];
  window.addEventListener('tune', event => {
    const detail = event.detail || {};
    window.__soakTunes.push({ at: Date.now(), station: detail.station?.id ?? null,
      stationName: detail.station?.name ?? null, episodeId: detail.episode?.id ?? null,
      title: detail.episode?.title ?? null });
    if (window.__soakTunes.length > 500) window.__soakTunes.shift();
  });
};

async function createViewer(browser, url, index, errors) {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  const viewer = {
    index, context, page, errors, httpFailures: [], pageErrors: [], requestFailed: 0,
    last: null, segments: [], cumulative: {
      samples: 0, liveSamples: 0, pixelChanges: 0, dialogueChanges: 0, progressWraps: 0,
      stationSwitches: 0, programTransitions: 0, maxStaticMs: 0, liveOk: true,
      draws: 0, maxDrawGapMs: 0, maxRafGapMs: 0, hidden: 0, contextLosses: 0,
      station: null, title: null, dialogue: null, pageHeapBytes: null,
    },
    lastDraws: 0, lastDrawGapMs: 0, lastRafGapMs: 0, lastHidden: 0, lastContextLosses: 0,
    lastStation: null, lastTitle: null, lastDialogue: null, events: [], cdp: null,
  };
  page.on('pageerror', error => {
    viewer.pageErrors.push(error.message);
    errors.record(`pageerror viewer ${index}: ${error.message}`);
  });
  page.on('response', response => {
    if (response.status() >= 400) {
      const text = `${response.status()} ${new URL(response.url()).pathname}`;
      viewer.httpFailures.push(text);
      errors.record(`http viewer ${index}: ${text}`);
    }
  });
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText ?? 'requestfailed';
    viewer.requestFailed++;
    if (!/ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED|net::ERR_ABORTED|NS_ERROR_ABORT/i.test(failure)) {
      errors.record(`requestfailed viewer ${index}: ${failure} ${new URL(request.url()).pathname}`);
    }
  });
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#info:not([hidden]) #live:not([hidden])', { timeout: 20000 });
  await page.waitForFunction(() => document.querySelector('#dialogue.sr')?.textContent, null, { timeout: 20000 });
  await page.evaluate(PROBE_SOURCE);
  try {
    viewer.cdp = await context.newCDPSession(page);
    await viewer.cdp.send('Performance.enable');
  } catch { viewer.cdp = null; }
  return viewer;
}

async function sampleViewer(viewer, switching) {
  const sample = await viewer.page.evaluate(() => {
    const pageMs = performance.now();
    const $ = id => document.getElementById(id);
    const canvas = document.querySelector('#screen canvas');
    const ctx = window.sampleContext;
    if (!ctx || !canvas) return { pageMs, error: 'missing probe' };
    ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height * .65, 0, 0, 160, 58);
    let hash = 2166136261;
    for (const byte of ctx.getImageData(0, 0, 160, 58).data) hash = Math.imul(hash ^ byte, 16777619);
    return {
      pageMs, readbackMs: Math.ceil(performance.now() - pageMs), stats: window.drawStats(),
      hash, station: $('station').textContent, title: $('title').textContent,
      dialogue: $('dialogue').textContent, progress: $('progress').value,
      live: $('standby').hidden && !$('live').hidden && $('dialogue').classList.contains('sr') &&
        !$('connection').textContent && canvas.checkVisibility(),
      connection: $('connection').textContent || '',
      tunes: (window.__soakTunes || []).length,
    };
  });
  return sample;
}

async function pageHeap(viewer) {
  if (!viewer.cdp) return null;
  try {
    const { metrics } = await viewer.cdp.send('Performance.getMetrics');
    const map = Object.fromEntries(metrics.map(item => [item.name, item.value]));
    return {
      jsHeapUsedBytes: Math.round(map.JSHeapUsedSize ?? 0),
      jsHeapTotalBytes: Math.round(map.JSHeapTotalSize ?? 0),
      documents: Math.round(map.Documents ?? 0),
      nodes: Math.round(map.Nodes ?? 0),
      listeners: Math.round(map.JSEventListeners ?? 0),
    };
  } catch { return null; }
}
function createErrorTracker() {
  let recent = [], unexpected = 0, duringFault = 0, faultCheck = () => false;
  return {
    record(message) {
      const inFault = faultCheck();
      if (inFault) duringFault++; else unexpected++;
      if (recent.length < 500) recent.push({ at: Date.now(), inFault, message });
    },
    setFaultCheck(check) { faultCheck = check; },
    faultActive() { return faultCheck(); },
    drain() {
      const samples = recent;
      const result = { unexpectedDelta: unexpected, duringFaultDelta: duringFault, samples };
      recent = []; unexpected = 0; duringFault = 0;
      return result;
    },
  };
}

export function parseFaults(options) {
  let raw = options.faults;
  if (options.faultFile) raw = readFileSync(resolve(String(options.faultFile)), 'utf8');
  if (!raw) return [];
  const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!Array.isArray(list)) throw new Error('Faults must be a JSON array');
  return list.map((fault, i) => {
    const atSeconds = Number(fault.atSeconds ?? fault.at);
    if (!Number.isFinite(atSeconds) || atSeconds < 0) throw new Error(`Fault ${i}: atSeconds must be >= 0`);
    const action = fault.action;
    if (!['reload', 'next', 'offline'].includes(action)) throw new Error(`Fault ${i}: unknown action ${action}`);
    const seconds = action === 'offline' ? Number(fault.seconds ?? 3) : 0;
    if (action === 'offline' && (!Number.isFinite(seconds) || seconds <= 0)) throw new Error(`Fault ${i}: offline seconds must be > 0`);
    return { atSeconds, action, seconds, viewer: Number.isInteger(fault.viewer) ? fault.viewer : 0 };
  }).sort((a, b) => a.atSeconds - b.atSeconds);
}

function formatBytes(bytes) {
  if (bytes == null) return 'n/a';
  const abs = Math.abs(bytes);
  if (abs >= MB) return `${(bytes / MB).toFixed(1)} MB`;
  if (abs >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${bytes} B`;
}

export function summaryMarkdown(summary) {
  const lines = [];
  lines.push('# RizzTV long-run soak summary', '');
  lines.push(`Generated: ${new Date(summary.generatedAt).toISOString()}`, '');
  lines.push(`- Verdict: **${summary.verdict.ok ? 'PASS' : 'FAIL'}**${summary.verdict.ok ? '' : ` — ${summary.verdict.failures.join('; ')}`}`);
  lines.push(`- Requested / measured: ${summary.requestedSeconds} s requested; ${summary.measuredSeconds} s measured in final run; ${summary.totalMeasuredSeconds} s total measured across ${summary.runs.length} run(s); longest continuous ${summary.longestContinuousSeconds} s; wall span ${summary.wallSpanSeconds ?? 'n/a'} s`);
  lines.push(`- Interrupted / completed: interrupted=${summary.interrupted}, completed=${summary.completed}`);
  for (const run of summary.runs) {
    lines.push(`  - Run ${run.runId}: requested ${run.requestedSeconds} s, measured ${run.measuredSeconds} s, checkpoints ${run.checkpoints}, completed=${run.completed}, end=${run.endReason ?? 'ok'}, verdict=${run.verdict.ok ? 'pass' : 'fail'}`);
  }
  if (summary.sampling) lines.push(`- Sampling: max Node gap ${summary.sampling.maxGapMs} ms, max page gap ${summary.sampling.maxPageGapMs} ms, max readback ${summary.sampling.maxReadbackMs} ms (samplingOK=${summary.sampling.samplingOK})`);
  if (summary.drawing) lines.push(`- Drawing: ${summary.drawing.draws} draws, max draw gap ${summary.drawing.maxDrawGapMs} ms, max rAF gap ${summary.drawing.maxRafGapMs} ms, hidden ${summary.drawing.hidden}, context losses ${summary.drawing.contextLosses} (drawingOK=${summary.drawing.drawingOK})`);
  if (summary.playback) lines.push(`- Playback: pixel changes ${summary.playback.pixelChanges}, dialogue changes ${summary.playback.dialogueChanges}, station switches ${summary.playback.stationSwitches}, program transitions ${summary.playback.programTransitions}`);
  for (const viewer of summary.viewers) {
    lines.push(`  - Viewer ${viewer.index}: station ${viewer.stationName ?? viewer.station ?? 'n/a'}, draws ${viewer.draws}, pixel changes ${viewer.pixelChanges}, dialogue changes ${viewer.dialogueChanges}, progress wraps ${viewer.progressWraps}, station switches ${viewer.stationSwitches}, program transitions ${viewer.programTransitions}, max static ${viewer.maxStaticMs} ms, page heap ${formatBytes(viewer.pageHeap?.jsHeapUsedBytes)}`);
  }
  lines.push(`- Errors: unexpected ${summary.errors.unexpected}, during injected faults ${summary.errors.duringFault}`);
  for (const sample of summary.errors.samples.slice(0, 10)) lines.push(`  - ${new Date(sample.at ?? 0).toISOString()}: ${sample.message}`);
  lines.push(`- Harness process: max CPU ${summary.process.maxCpuPercent}%, max RSS ${formatBytes(summary.process.maxRssBytes)}`);
  const disk = summary.disk;
  lines.push(`- Disk: DATA_DIR ${formatBytes(disk.dataDirBytesFirst)} → ${formatBytes(disk.dataDirBytesLast)} (${formatBytes(disk.dataDirGrowthBytes)} growth); asset cache ${formatBytes(disk.assetCacheBytesFirst)} → ${formatBytes(disk.assetCacheBytesLast)} (${formatBytes(disk.assetCacheGrowthBytes)} growth, ${disk.assetCacheFilesGrowth ?? 'n/a'} files); renders ${formatBytes(disk.rendersBytesLast)}; free ${formatBytes(disk.diskFreeBytesLast)}`);
  if (summary.hls?.enabled) {
    const h = summary.hls;
    lines.push(`- HLS ${h.stationId}: polls ${h.polls}, running=${h.running}, source=${h.source}, sequence ${h.firstSequence} → ${h.lastSequence}, segments observed ${h.segmentsObserved}, restarts ${h.restartsStart} → ${h.restarts}, stall count ${h.stallCount}, max publication age ${h.maxPublicationAgeMs} ms, min window ${h.minWindowSeconds} s, stale samples ${h.staleSamples}, http errors ${h.httpErrors}, continuity failures ${h.continuityFailures}, continuityOk=${h.continuityOk}`);
    for (const error of (h.continuityErrors ?? []).slice(0, 5)) lines.push(`  - continuity: ${error}`);
    for (const error of (h.errorMessages ?? []).slice(0, 5)) lines.push(`  - error: ${error}`);
  } else lines.push('- HLS: not monitored');
  if (summary.runs.some(r => r.faults?.length)) lines.push(`- Injected faults: ${summary.runs.flatMap(r => r.faults).map(f => `${f.action}@${f.atSeconds}s(v${f.viewer})`).join(', ')}`);
  return lines.join('\n') + '\n';
}
// ---- CLI and run loop ----

function readRecords(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(line => {
    try { return JSON.parse(line); } catch { return null; }
  }).filter(Boolean);
}

function writeSummary(outDir, records) {
  const summary = summarizeRunLog(records);
  writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));
  writeFileSync(join(outDir, 'summary.md'), summaryMarkdown(summary));
  return summary;
}

function resolveOptions(options) {
  const resumeDir = options.resume ? resolve(String(options.resume)) : options.summarize ? resolve(String(options.summarize)) : null;
  const saved = resumeDir && existsSync(join(resumeDir, 'run.json')) ? JSON.parse(readFileSync(join(resumeDir, 'run.json'), 'utf8')) : null;
  const urlText = options._[0] || options.url || saved?.url;
  const durationValue = options.duration ?? (options.hours !== undefined ? `${options.hours}h` : saved?.requestedSeconds ?? 120);
  const duration = parseDuration(durationValue);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('Duration must be a positive number of seconds');
  const viewers = Math.max(1, Math.min(8, Number(options.viewers ?? saved?.options?.viewers ?? 1)));
  if (!Number.isInteger(viewers)) throw new Error('viewers must be an integer 1–8');
  const sampleMs = Math.max(100, Number(options.sampleMs ?? saved?.options?.sampleMs ?? 500));
  const checkpointMs = Math.max(500, Number(options.checkpointMs ?? saved?.options?.checkpointMs ?? 5000));
  const rotateDefault = Math.max(15, Math.min(300, Math.floor(duration / 3)));
  const rotateSeconds = options.rotateSeconds !== undefined ? Number(options.rotateSeconds) : (saved?.options?.rotateSeconds ?? rotateDefault);
  if (!Number.isFinite(rotateSeconds) || rotateSeconds < 0) throw new Error('rotate-seconds must be >= 0 (0 disables rotation)');
  const maxGapMs = Number(options.maxGapMs ?? saved?.options?.maxGapMs ?? 2000);
  const dataDir = options.dataDir || saved?.options?.dataDir || null;
  const assetCache = options.assetCache || saved?.options?.assetCache || (dataDir ? join(resolve(dataDir), 'asset-cache') : null);
  const hlsStation = options.hlsStation ?? saved?.options?.hlsStation ?? null;
  const serverPid = options.serverPid ? Number(options.serverPid) : null;
  const faults = parseFaults(options);
  return {
    urlText, url: urlText ? new URL(urlText) : null, duration, viewers, sampleMs, checkpointMs, rotateSeconds,
    maxGapMs, dataDir: dataDir ? resolve(dataDir) : null, assetCache: assetCache ? resolve(assetCache) : null,
    cacheDir: options.cacheDir ? resolve(String(options.cacheDir)) : null,
    hlsStation: hlsStation === true ? 'auto' : hlsStation, serverPid, faults,
    outDir: options.out ? resolve(String(options.out)) : null, resumeDir, saved,
    summarizeDir: options.summarize ? resolve(String(options.summarize)) : null,
  };
}
export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  const cfg = resolveOptions(options);
  if (cfg.summarizeDir) {
    const summary = writeSummary(cfg.summarizeDir, readRecords(join(cfg.summarizeDir, 'checkpoints.jsonl')));
    console.log(summaryMarkdown(summary));
    return summary.verdict.ok ? 0 : 1;
  }
  assert(cfg.url, 'Usage: node scripts/soak-long.mjs <viewer-url> [--duration 120] [options]');
  let outDir = cfg.resumeDir || cfg.outDir;
  if (!outDir) {
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    outDir = resolve('cache', 'soak-long', stamp);
  }
  const checkpointFile = join(outDir, 'checkpoints.jsonl');
  if (!cfg.resumeDir) {
    if (existsSync(checkpointFile)) throw new Error(`Run directory already has checkpoints; use --resume ${outDir} to append`);
    mkdirSync(outDir, { recursive: true });
  } else {
    mkdirSync(outDir, { recursive: true });
  }
  const runId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const records = cfg.resumeDir ? readRecords(checkpointFile) : [];
  const append = record => {
    records.push(record);
    appendFileSync(checkpointFile, JSON.stringify(record) + '\n');
  };
  const faults = cfg.faults;
  append({
    type: 'run_start', runId, startedAt: Date.now(), url: cfg.url.href, requestedSeconds: cfg.duration,
    options: { sampleMs: cfg.sampleMs, checkpointMs: cfg.checkpointMs, rotateSeconds: cfg.rotateSeconds,
      viewers: cfg.viewers, maxGapMs: cfg.maxGapMs, dataDir: cfg.dataDir, assetCache: cfg.assetCache,
      cacheDir: cfg.cacheDir, hlsStation: cfg.hlsStation, serverPid: cfg.serverPid },
    faults: faults.map(f => ({ atSeconds: f.atSeconds, action: f.action, seconds: f.seconds, viewer: f.viewer })),
  });
  writeFileSync(join(outDir, 'run.json'), JSON.stringify({
    url: cfg.url.href, requestedSeconds: cfg.duration, updatedAt: Date.now(),
    options: { sampleMs: cfg.sampleMs, checkpointMs: cfg.checkpointMs, rotateSeconds: cfg.rotateSeconds,
      viewers: cfg.viewers, maxGapMs: cfg.maxGapMs, dataDir: cfg.dataDir, assetCache: cfg.assetCache,
      cacheDir: cfg.cacheDir, hlsStation: cfg.hlsStation, serverPid: cfg.serverPid },
  }, null, 2));

  const errors = createErrorTracker();
  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  let stopping = false, stopReason = null;
  const onSignal = signal => { stopping = true; stopReason = signal; };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  let checkpointSeq = 0, measuredMs = 0, completed = false, runError = null;
  const viewers = [];
  let monitor = null, hlsStation = cfg.hlsStation;
  let injected = [];
  let lastCpu = process.cpuUsage(), lastCpuAt = performance.now();
  let maxGapMs = 0, maxPageGapMs = 0, maxReadbackMs = 0;
  let lastCheckpointElapsed = 0;
  const eventBuffer = [], faultBuffer = [];
  const offlineWindows = [];
  let faultBusy = 0, faultIndex = 0, faultGraceUntilAt = 0;
  errors.setFaultCheck(() => faultBusy > 0 || offlineWindows.length > 0 || Date.now() < faultGraceUntilAt);
  const serverSampler = createProcessSampler(cfg.serverPid);
  const diskSample = () => {
    const data = cfg.dataDir ? dirUsage(cfg.dataDir) : { bytes: 0, files: 0 };
    const renders = cfg.dataDir ? dirUsage(join(cfg.dataDir, 'renders')) : { bytes: 0, files: 0 };
    const cache = cfg.assetCache ? dirUsage(cfg.assetCache) : { bytes: 0, files: 0 };
    const extra = cfg.cacheDir ? dirUsage(cfg.cacheDir) : { bytes: 0, files: 0 };
    return {
      dataDirBytes: data.bytes, dataDirFiles: data.files, rendersBytes: renders.bytes, rendersFiles: renders.files,
      assetCacheBytes: cache.bytes, assetCacheFiles: cache.files, cacheDirBytes: extra.bytes,
      diskFreeBytes: diskFreeBytes(cfg.dataDir || process.cwd()),
    };
  };
  const viewerSnapshot = viewer => ({
    index: viewer.index, ...viewer.cumulative,
    pageHeap: viewer.lastPageHeap ?? null,
    lastSample: viewer.last ? { ms: viewer.last.ms, station: viewer.last.station, title: viewer.last.title } : null,
    segments: viewer.segments.map(segment => ({ ...segment })),
    pageErrors: viewer.pageErrors.slice(0, 20), httpFailures: viewer.httpFailures.slice(0, 20),
    requestFailed: viewer.requestFailed,
  });
  async function writeCheckpoint(elapsed) {
    const nowPerf = performance.now();
    const cpuDelta = process.cpuUsage(lastCpu);
    const wall = Math.max(1, nowPerf - lastCpuAt);
    const cpuPercent = Number((((cpuDelta.user + cpuDelta.system) / 1000) / wall * 100).toFixed(2));
    lastCpu = process.cpuUsage();
    lastCpuAt = nowPerf;
    const memory = process.memoryUsage();
    for (const viewer of viewers) viewer.lastPageHeap = await pageHeap(viewer);
    let server = null;
    if (serverSampler) server = await serverSampler();
    let hls = { enabled: false };
    if (monitor) {
      try { await monitor.poll(hlsStation); } catch { /* poll records its own errors */ }
      hls = { enabled: true, ...monitor.stats };
    }
    const record = {
      type: 'checkpoint', runId, seq: checkpointSeq++, ts: Date.now(), elapsedMs: Math.round(elapsed),
      requestedSeconds: cfg.duration, viewers: viewers.map(viewerSnapshot),
      events: eventBuffer.splice(0), errors: errors.drain(),
      sampling: { maxGapMs, maxPageGapMs, maxReadbackMs },
      process: { cpuPercent, rssBytes: memory.rss, heapUsedBytes: memory.heapUsed, heapTotalBytes: memory.heapTotal,
        externalBytes: memory.external, arrayBuffersBytes: memory.arrayBuffers,
        userCpuMs: Math.round(cpuDelta.user / 1000), systemCpuMs: Math.round(cpuDelta.system / 1000) },
      server, disk: diskSample(), hls, faults: faultBuffer.splice(0),
    };
    append(record);
    lastCheckpointElapsed = elapsed;
    return record;
  }
  for (let i = 0; i < cfg.viewers; i++) viewers.push(await createViewer(browser, cfg.url, i, errors));
  if (hlsStation === 'auto') {
    try {
      const status = await (await fetch(new URL('/api/hls/status', cfg.url), { signal: AbortSignal.timeout(5000) })).json();
      const running = (status.stations ?? []).find(row => row.running);
      hlsStation = running?.stationId ?? status.stations?.[0]?.stationId ?? null;
    } catch (error) { errors.record(`HLS station discovery failed: ${error.message}`); hlsStation = null; }
  }
  if (hlsStation) {
    monitor = createHlsMonitor(cfg.url, hlsStation);
    try { await monitor.poll(hlsStation); } catch { /* poll tracks its own errors */ }
  }

  function pushEvent(event) {
    eventBuffer.push(event);
    if (eventBuffer.length > 500) eventBuffer.splice(0, eventBuffer.length - 500);
  }

  function updateSample(viewer, sample, ms) {
    if (sample.error) { errors.record(`Probe error viewer ${viewer.index}: ${sample.error}`); return; }
    const inFault = errors.faultActive();
    viewer.cumulative.samples++;
    if (sample.live) viewer.cumulative.liveSamples++;
    else if (!inFault) {
      viewer.cumulative.liveOk = false;
      errors.record(`No live animation at ${ms} ms (viewer ${viewer.index}, station ${sample.station})`);
    }
    const stats = sample.stats;
    const deltaDraws = Math.max(0, (stats?.draws ?? 0) - viewer.lastDraws);
    viewer.cumulative.draws += deltaDraws;
    viewer.cumulative.maxDrawGapMs = Math.max(viewer.cumulative.maxDrawGapMs, stats?.maxDrawGapMs ?? 0);
    viewer.cumulative.maxRafGapMs = Math.max(viewer.cumulative.maxRafGapMs, stats?.maxRafGapMs ?? 0);
    viewer.cumulative.hidden += Math.max(0, (stats?.hidden ?? 0) - viewer.lastHidden);
    viewer.cumulative.contextLosses += Math.max(0, (stats?.contextLosses ?? 0) - viewer.lastContextLosses);
    viewer.lastDraws = stats?.draws ?? 0;
    viewer.lastHidden = stats?.hidden ?? 0;
    viewer.lastContextLosses = stats?.contextLosses ?? 0;
    maxReadbackMs = Math.max(maxReadbackMs, sample.readbackMs ?? 0);
    const last = viewer.last;
    if (last) {
      const nodeGap = ms - last.ms;
      const pageGap = Math.max(0, Math.ceil(sample.pageMs - last.pageMs));
      maxGapMs = Math.max(maxGapMs, nodeGap);
      maxPageGapMs = Math.max(maxPageGapMs, pageGap);
      if (nodeGap > cfg.maxGapMs || pageGap > cfg.maxGapMs) {
        errors.record(`Sampling gap ${nodeGap}/${pageGap} ms exceeds ${cfg.maxGapMs} ms (viewer ${viewer.index})`);
      }
      const stationChanged = sample.station !== last.station;
      const expected = Boolean(viewer.pendingSwitch);
      if (stationChanged !== expected) {
        errors.record(`Unexpected tuning result at ${ms} ms (viewer ${viewer.index}: station ${stationChanged ? 'changed' : 'did not change'})`);
      }
      if (expected && stationChanged) {
        viewer.pendingSwitch = false;
        viewer.cumulative.stationSwitches++;
        pushEvent({ at: ms, type: 'station-switch', viewer: viewer.index, from: last.station, to: sample.station });
      }
      if (!stationChanged) {
        if (sample.title !== last.title) {
          viewer.cumulative.programTransitions++;
          pushEvent({ at: ms, type: 'program-transition', viewer: viewer.index, station: sample.station, from: last.title, to: sample.title });
        }
        if (last.hash !== sample.hash) viewer.cumulative.pixelChanges++;
        if (last.dialogue !== sample.dialogue) viewer.cumulative.dialogueChanges++;
        if (last.progress > sample.progress) viewer.cumulative.progressWraps++;
      }
    }
    if (!last || sample.station !== last.station) {
      viewer.segments.push({ startMs: ms, station: sample.station, initialTitle: sample.title, samples: 0,
        pixelChanges: 0, dialogueChanges: 0, progressWraps: 0, maxStaticMs: 0, changedAt: ms });
      const segment = viewer.segments.at(-1);
      segment.samples = 1;
      viewer.cumulative.maxStaticMs = Math.max(viewer.cumulative.maxStaticMs, segment.maxStaticMs);
    } else {
      const segment = viewer.segments.at(-1);
      segment.samples++;
      if (last.hash !== sample.hash) segment.pixelChanges++;
      if (last.dialogue !== sample.dialogue) segment.dialogueChanges++;
      if (last.progress > sample.progress) segment.progressWraps++;
      segment.maxStaticMs = Math.max(segment.maxStaticMs, ms - segment.changedAt);
      if (last.hash !== sample.hash || last.title !== sample.title) segment.changedAt = ms;
      viewer.cumulative.maxStaticMs = Math.max(viewer.cumulative.maxStaticMs, segment.maxStaticMs);
    }
    viewer.cumulative.station = sample.station;
    viewer.cumulative.stationName = sample.station;
    viewer.cumulative.title = sample.title;
    viewer.cumulative.dialogue = sample.dialogue;
    viewer.last = { ms, pageMs: sample.pageMs, hash: sample.hash, station: sample.station,
      title: sample.title, dialogue: sample.dialogue, progress: sample.progress };
  }
  async function handleFault(fault, elapsed) {
    const viewer = viewers[Math.min(fault.viewer, viewers.length - 1)];
    const base = { action: fault.action, viewer: viewer.index, atSeconds: fault.atSeconds, atMs: Math.round(elapsed) };
    faultBusy++;
    try {
      if (fault.action === 'next') {
        await viewer.page.click('#next', { timeout: 5000 });
        viewer.pendingSwitch = true;
        faultBuffer.push({ ...base, status: 'applied' });
      } else if (fault.action === 'reload') {
        await viewer.page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 });
        await viewer.page.waitForSelector('#info:not([hidden]) #live:not([hidden])', { timeout: 20000 });
        await viewer.page.waitForFunction(() => document.querySelector('#dialogue.sr')?.textContent, null, { timeout: 20000 });
        await viewer.page.evaluate(PROBE_SOURCE);
        viewer.last = null; viewer.pendingSwitch = false;
        viewer.lastDraws = 0; viewer.lastHidden = 0; viewer.lastContextLosses = 0;
        maxGapMs = Math.max(maxGapMs, 0);
        faultBuffer.push({ ...base, status: 'applied' });
      } else if (fault.action === 'offline') {
        await viewer.context.setOffline(true);
        offlineWindows.push({ viewer, endsAt: elapsed + fault.seconds * 1000, fault });
        faultBuffer.push({ ...base, seconds: fault.seconds, status: 'started' });
      }
    } catch (error) {
      errors.record(`Fault ${fault.action} failed to apply: ${error.message}`);
      faultBuffer.push({ ...base, status: 'failed', error: error.message });
    } finally { faultBusy--; }
  }

  const started = performance.now();
  const loop = {
    started, get completed() { return completed; }, get measuredMs() { return measuredMs; },
  };
  for (const viewer of viewers) {
    viewer.pendingSwitch = false;
    viewer.nextRotateAt = cfg.rotateSeconds > 0 ? started + cfg.rotateSeconds * 1000 + viewer.index * 250 : Infinity;
    viewer.lastPageHeap = null;
  }
  lastCpu = process.cpuUsage();
  lastCpuAt = started;
  let due = started;
  try {
    for (;;) {
      await sleep(Math.max(0, due - performance.now()));
      const wake = performance.now();
      const elapsed = wake - started;
      if (stopping) break;
      for (let i = offlineWindows.length - 1; i >= 0; i--) {
        const window = offlineWindows[i];
        if (elapsed >= window.endsAt) {
          offlineWindows.splice(i, 1);
          try { await window.viewer.context.setOffline(false); } catch { /* Context may be closing. */ }
          faultGraceUntilAt = Date.now() + 5000;
          faultBuffer.push({ action: 'offline-restore', viewer: window.viewer.index, atSeconds: window.fault.atSeconds,
            atMs: Math.round(elapsed), status: 'restored' });
        }
      }
      if (cfg.rotateSeconds > 0 && !offlineWindows.length && !faultBusy) {
        for (const viewer of viewers) {
          if (viewer.pendingSwitch || elapsed < viewer.nextRotateAt) continue;
          try {
            await viewer.page.click('#next', { timeout: 5000 });
            viewer.pendingSwitch = true;
          } catch (error) { errors.record(`Station rotation click failed: ${error.message}`); }
          viewer.nextRotateAt += cfg.rotateSeconds * 1000;
        }
      }
      while (faultIndex < faults.length && elapsed >= faults[faultIndex].atSeconds * 1000) {
        await handleFault(faults[faultIndex++], elapsed);
      }
      const requested = performance.now();
      const samples = await Promise.all(viewers.map(viewer => sampleViewer(viewer)));
      const received = performance.now();
      const ms = Math.round(received - started);
      viewers.forEach((viewer, index) => updateSample(viewer, samples[index], ms));
      due = Math.max(wake + cfg.sampleMs, received);
      if (ms - lastCheckpointElapsed >= cfg.checkpointMs) await writeCheckpoint(ms);
      if (stopping) break;
      if (ms >= cfg.duration * 1000) { completed = true; break; }
    }
  } catch (error) {
    runError = error;
    errors.record(`Harness error: ${error.message}`);
  } finally {
    measuredMs = Math.round(performance.now() - started);
    if (runError || stopping) completed = false;
    if (!runError && !stopping && measuredMs < cfg.duration * 1000) completed = false;
  }
  try {
    if (checkpointSeq === 0 || measuredMs - lastCheckpointElapsed >= 1) await writeCheckpoint(measuredMs);
    const reason = runError ? 'error' : stopping ? (stopReason ?? 'signal') : completed ? 'completed' : 'incomplete';
    append({
      type: 'run_end', runId, endedAt: Date.now(), elapsedMs: measuredMs, completed, reason,
      viewers: viewers.map(viewerSnapshot), hls: monitor ? { enabled: true, ...monitor.stats } : { enabled: false },
    });
    const summary = writeSummary(outDir, records);
    console.log(summaryMarkdown(summary));
    if (runError) console.error('Soak harness error:', runError.stack || runError.message);
    return summary.verdict.ok && !runError ? 0 : 1;
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
    await browser.close().catch(() => {});
  }
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().then(code => { process.exitCode = code; })
    .catch(error => { console.error(error?.stack || error?.message || String(error)); process.exitCode = 1; });
}
