// Disruptive recovery experiments on disposable RizzTV server instances.
// Every experiment boots its own server with a fresh DATA_DIR and OS-assigned
// loopback ports, runs assertions, and records pass/fail evidence. The script
// never touches a running production/soak port or data directory.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { validatePlaylist } from '../lib/hls-validate.mjs';
import { validateXmltv } from '../lib/xmltv.mjs';
import { loadPlaywright } from './playwright-module.mjs';

const execFileAsync = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));

function parseArgs(argv) {
  const options = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) { options._.push(arg); continue; }
    const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { options[key] = next; i++; }
    else options[key] = true;
  }
  return options;
}

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return port;
}

function serverEnv() {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/_API_KEY$|^TV_AGENT_TOKEN$|^OPENAI_|^ANTHROPIC_|^GEMINI_|^OPENROUTER_|^OPENCODE_/i.test(key)) delete env[key];
    if (/^(TV_VERIFY_EXPORT|TV_AGENT_SCOPES|TV_FORGE_MAX_ATTEMPTS)$/i.test(key)) delete env[key];
  }
  return env;
}

async function bootServer(dataDir, tmpDir, reuse = null) {
  const port = reuse?.port ?? await freePort();
  let viewerPort = reuse?.viewerPort ?? await freePort();
  while (viewerPort === port) viewerPort = await freePort();
  const env = {
    ...serverEnv(), DATA_DIR: dataDir, PORT: String(port), VIEWER_PORT: String(viewerPort),
    HOSTS: '127.0.0.1', TV_AGENT_PORT: '', TV_AGENT_TOKEN: '', ASSETRIZZ_SHA: '', TMPDIR: tmpDir,
  };
  const child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => { stdout = (stdout + chunk).slice(-65536); });
  child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-65536); });
  const deadline = Date.now() + 25000;
  while (!stdout.includes(`listening on 127.0.0.1:${port}`) && child.exitCode === null && Date.now() < deadline) {
    await sleep(50);
  }
  if (!stdout.includes(`listening on 127.0.0.1:${port}`)) {
    if (child.exitCode === null) child.kill();
    throw new Error(`Server failed to start: ${stderr || stdout || 'timeout'}`);
  }
  const server = {
    child, port, viewerPort, pid: child.pid,
    base: `http://127.0.0.1:${port}`, viewerBase: `http://127.0.0.1:${viewerPort}`,
    dataDir, tmpDir, logs: () => ({ stdout, stderr }),
  };
  server.stop = async () => {
    if (child.exitCode !== null || child.signalCode) return;
    const exited = once(child, 'exit');
    child.kill();
    const timeout = sleep(3000).then(() => { if (child.exitCode === null) child.kill('SIGKILL'); });
    await Promise.race([exited, timeout]);
    await sleep(50);
  };
  return server;
}

async function api(base, path, { method = 'GET', body, headers = {}, timeout = 15000, raw = false } = {}) {
  const requestMethod = body !== undefined ? 'POST' : method;
  const attempts = requestMethod === 'GET' ? 2 : 1;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(base + path, {
        method: requestMethod,
        headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeout),
      });
      const text = await res.text();
      const type = res.headers.get('content-type') || '';
      let data = text;
      if (!raw && type.includes('application/json') && text) {
        try { data = JSON.parse(text); } catch { /* Keep text for diagnostics. */ }
      }
      return { status: res.status, ok: res.ok, data, text, headers: res.headers };
    } catch (error) {
      const cause = error?.cause?.code || error?.cause?.message || error?.message || String(error);
      // Retry an idempotent GET once when a pooled keep-alive socket is reset
      // under load; real outages surface as ECONNREFUSED and are not retried.
      const transient = /ECONNRESET|EPIPE|other side closed|UND_ERR_SOCKET/i.test(cause);
      if (attempt + 1 < attempts && transient) { await sleep(150); continue; }
      throw new Error(`${requestMethod} ${path} failed: ${cause}`);
    }
  }
}

async function waitFor(fn, label, timeout = 15000, interval = 100) {
  const deadline = Date.now() + timeout;
  let last;
  while (Date.now() < deadline) {
    try {
      const value = await fn();
      if (value) return value;
      last = value;
    } catch (error) { last = error.message; }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label}${last !== undefined ? ` (last: ${typeof last === 'string' ? last : JSON.stringify(last)})` : ''}`);
}

async function openViewer(browser, viewerBase, errors, httpFailures, { isExpectedRequestFailure = null } = {}) {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('response', response => {
    if (response.status() >= 400) httpFailures.push(`${response.status()} ${new URL(response.url()).pathname}`);
  });
  page.on('requestfailed', request => {
    const failure = request.failure()?.errorText ?? '';
    if (/ERR_ABORTED|ERR_INTERNET_DISCONNECTED/i.test(failure)) return;
    if (isExpectedRequestFailure?.(request, failure)) return;
    httpFailures.push(`requestfailed ${failure} ${new URL(request.url()).pathname}`);
  });
  await page.goto(viewerBase + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#info:not([hidden]) #live:not([hidden])', { timeout: 20000 });
  await page.waitForFunction(() => document.querySelector('#dialogue.sr')?.textContent, null, { timeout: 20000 });
  return { context, page };
}

async function currentViewer(page) {
  return page.evaluate(() => ({
    station: document.getElementById('station').textContent,
    title: document.getElementById('title').textContent,
    dialogue: document.getElementById('dialogue').textContent,
    live: document.getElementById('standby').hidden && !document.getElementById('live').hidden &&
      document.getElementById('dialogue').classList.contains('sr') && !document.getElementById('connection').textContent,
    connection: document.getElementById('connection').textContent,
    standby: document.getElementById('standby').textContent,
    standbyHidden: document.getElementById('standby').hidden,
  }));
}

async function fetchValidSegment(base, stationId) {
  const index = await api(base, `/api/hls/${stationId}/index.m3u8`, { raw: true });
  assert.equal(index.status, 200, 'playlist HTTP status');
  const parsed = validatePlaylist(index.text, null, { ignoreWindow: true });
  assert.equal(parsed.ok, true, `playlist validation: ${parsed.errors.join('; ')}`);
  const last = parsed.segments.at(-1);
  const seg = await fetch(`${base}/api/hls/${stationId}/${last.uri}`, { signal: AbortSignal.timeout(5000) });
  assert.equal(seg.status, 200, 'segment HTTP status');
  const bytes = Buffer.from(await seg.arrayBuffer());
  return { playlist: parsed, playlistText: index.text, uri: last.uri, bytes,
    validTs: bytes.length >= 188 && bytes.length % 188 === 0 && bytes[0] === 0x47 && bytes[bytes.length - 188] === 0x47 };
}

function hlsRow(status, stationId) {
  return (status.stations ?? []).find(row => row.stationId === stationId);
}

function childFfmpegPids(parentPid) {
  return (async () => {
    try {
      if (process.platform === 'win32') {
        const command = `Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq ${Number(parentPid)} -and $_.Name -like 'ffmpeg*' } | ForEach-Object { $_.ProcessId }`;
        const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { timeout: 6000 });
        return stdout.trim().split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite);
      }
      const { stdout } = await execFileAsync('pgrep', ['-P', String(parentPid), 'ffmpeg'], { timeout: 3000 });
      return stdout.trim().split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite);
    } catch { return []; }
  })();
}

// Toolhelp32 snapshot helper: WMI queries take ~1 s each, which misses an
// ffmpeg segment that only lives for a few hundred milliseconds.
const WIN_PROCESS_HELPER = `using System; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class RizzProcTree {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] struct PE { public uint dwSize; public uint cntUsage; public uint th32ProcessID; public IntPtr th32DefaultHeapID; public uint th32ModuleID; public uint cntThreads; public uint th32ParentProcessID; public int pcPriClassBase; public uint dwFlags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst=260)] public string szExeFile; }
  [DllImport("kernel32.dll", SetLastError=true)] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool Process32FirstW(IntPtr h, ref PE e);
  [DllImport("kernel32.dll", SetLastError=true, CharSet=CharSet.Unicode)] static extern bool Process32NextW(IntPtr h, ref PE e);
  [DllImport("kernel32.dll", SetLastError=true)] static extern bool CloseHandle(IntPtr h);
  public static int[] Children(uint parent, string prefix) {
    var list = new List<int>(); IntPtr snap = CreateToolhelp32Snapshot(0x2, 0);
    if (snap == (IntPtr)(-1)) return list.ToArray();
    try { var e = new PE(); e.dwSize = (uint)Marshal.SizeOf(typeof(PE));
      if (Process32FirstW(snap, ref e)) { do { if (e.th32ParentProcessID == parent && e.szExeFile != null && e.szExeFile.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) list.Add((int)e.th32ProcessID); } while (Process32NextW(snap, ref e)); }
    } finally { CloseHandle(snap); }
    return list.ToArray();
  }
}`;

async function killChildFfmpeg(parentPid, timeout = 8000) {
  if (process.platform === 'win32') {
    const script = `Add-Type -TypeDefinition @'\n${WIN_PROCESS_HELPER}\n'@\n$sw=[Diagnostics.Stopwatch]::StartNew(); $killed=@(); while ($sw.ElapsedMilliseconds -lt ${timeout}) { foreach ($procId in [RizzProcTree]::Children(${Number(parentPid)}, 'ffmpeg')) { try { [Diagnostics.Process]::GetProcessById($procId).Kill(); $killed += $procId } catch {} }; if ($killed.Count -gt 0) { break }; Start-Sleep -Milliseconds 20 }; if ($killed.Count -gt 0) { $killed -join ' ' }`;
    try {
      const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { timeout: timeout + 15000 });
      return stdout.trim().split(/\s+/).filter(Boolean).map(Number).filter(Number.isFinite);
    } catch { return []; }
  }
  const deadline = Date.now() + timeout;
  const killed = [];
  while (Date.now() < deadline) {
    for (const pid of await childFfmpegPids(parentPid)) {
      try { process.kill(pid); killed.push(pid); } catch { /* Already exited. */ }
    }
    if (killed.length) return killed;
    await sleep(50);
  }
  return killed;
}

async function createShortEpisode(base, sourceEpisodeId, id, title, duration = 1) {
  const network = (await api(base, '/api/tv')).data;
  const source = network.episodes.find(episode => episode.id === sourceEpisodeId);
  assert(source, `source episode ${sourceEpisodeId}`);
  const episode = {
    ...structuredClone(source), id, title,
    lines: [{ ...structuredClone(source.lines[0]), duration, silent: false, text: `Short test clip for ${title}.` }],
  };
  delete episode.decisions;
  const res = await api(base, '/api/tv', { body: { revision: network.revision, operations: [{ type: 'episode.save', episode }] } });
  assert.equal(res.status, 200, `save episode ${id}: ${res.text}`);
  return res.data;
}

async function waitRenderDone(base, jobId, timeout = 90000) {
  return waitFor(async () => {
    const jobs = (await api(base, '/api/tv/jobs')).data;
    const job = jobs.find(item => item.id === jobId);
    if (!job) return null;
    if (job.status === 'failed') throw new Error(`Render failed: ${job.error || 'unknown error'}`);
    return job.status === 'done' ? job : null;
  }, `render job ${jobId}`, timeout, 250);
}
async function experimentHlsRestart(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('hls-server-restart');
  let server = await bootServer(dataDir, env.tmpDir);
  let viewer = null;
  const pageErrors = [], httpFailures = [], outageFailures = [];
  let serverOutage = false;
  try {
    const tv = (await api(server.base, '/api/tv')).data;
    check('network seeded', tv.stations.length >= 10 && tv.episodes.length >= 35,
      { stations: tv.stations.length, episodes: tv.episodes.length });
    const start = await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    check('hls start accepted', start.status === 200 && hlsRow(start.data, 'ch1')?.running === true, start.data?.summary);
    const first = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.playlist && row.sequence !== undefined ? row : null;
    }, 'first ch1 playlist', 20000);
    const seg1 = await fetchValidSegment(server.base, 'ch1');
    check('first segment is valid MPEG-TS', seg1.validTs && seg1.bytes.length > 188,
      { bytes: seg1.bytes.length, sequence: first.sequence });
    const firstSeq = first.sequence;
    if (env.browser) {
      viewer = await openViewer(env.browser, server.viewerBase, pageErrors, httpFailures, {
        isExpectedRequestFailure: (request, failure) => {
          if (!serverOutage || !/ERR_CONNECTION_REFUSED/i.test(failure)) return false;
          outageFailures.push(`${failure} ${new URL(request.url()).pathname}`);
          return true;
        },
      });
      const before = await currentViewer(viewer.page);
      evidence.viewerBefore = before;
      check('viewer live before restart', before.live, before);
    }
    serverOutage = true;
    await server.stop();
    if (viewer) {
      const warned = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.connection ? value : null;
      }, 'viewer connection warning', 8000, 200).catch(() => null);
      check('viewer reports reconnect during outage', Boolean(warned), warned || 'no warning observed');
      evidence.viewerConnectionWarning = warned?.connection ?? null;
    }
    await sleep(600);
    // A real restart binds the same configured ports so existing viewers reconnect.
    server = await bootServer(dataDir, env.tmpDir, { port: server.port, viewerPort: server.viewerPort });
    serverOutage = false;
    const resumed = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.autoStart && row.playlist && row.sequence > firstSeq ? row : null;
    }, 'auto-resumed ch1 playlist', 20000);
    const seg2 = await fetchValidSegment(server.base, 'ch1');
    check('resumed after restart without POST', resumed.autoStart === true && resumed.running === true,
      { firstSequence: firstSeq, resumedSequence: resumed.sequence, restarts: resumed.restarts });
    check('resumed segment is valid MPEG-TS', seg2.validTs, { bytes: seg2.bytes.length, sequence: resumed.sequence });
    check('playlist sequence advanced across restart', seg2.playlist.lastSequence > firstSeq,
      { firstSeq, lastSeq: seg2.playlist.lastSequence });
    if (viewer) {
      const after = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.live && !value.connection ? value : null;
      }, 'viewer recovery', 12000, 250);
      evidence.viewerAfter = after;
      check('viewer recovers automatically', after.live && !after.connection, after);
      check('no viewer page errors or HTTP failures', pageErrors.length === 0 && httpFailures.length === 0,
        { pageErrors, httpFailures });
    }
    const stopped = await api(server.base, '/api/hls/stop', { body: { stationId: 'ch1' } });
    const stopRow = hlsRow(stopped.data, 'ch1');
    check('stop clears auto-resume intent', stopped.status === 200 && stopRow?.running === false && stopRow?.autoStart === false,
      { running: stopRow?.running, autoStart: stopRow?.autoStart });
    Object.assign(evidence, { firstSequence: firstSeq, resumedSequence: resumed.sequence, restarts: resumed.restarts,
      firstSegmentBytes: seg1.bytes.length, resumedSegmentBytes: seg2.bytes.length,
      expectedOutageFailures: outageFailures.length });
  } finally {
    if (viewer) await viewer.context.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}

async function experimentEncoderKill(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('encoder-kill');
  const server = await bootServer(dataDir, env.tmpDir);
  try {
    await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.playlist && row.sequence !== undefined ? row : null;
    }, 'first playlist before kill', 20000);
    await sleep(900);
    const before = hlsRow((await api(server.base, '/api/hls/status')).data, 'ch1');
    const killed = [];
    for (let round = 0; round < 2; round++) {
      const pids = await killChildFfmpeg(server.pid, 8000);
      killed.push(...pids);
      if (!pids.length) break;
      await sleep(300);
    }
    check('encoder child process was killed', killed.length > 0, { killed });
    const recovered = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row && row.running && row.error === null && !row.stale &&
        row.restarts > before.restarts && row.sequence > before.sequence ? row : null;
    }, 'encoder recovery', 30000, 250);
    const segment = await fetchValidSegment(server.base, 'ch1');
    check('restart count incremented after kill', recovered.restarts > before.restarts,
      { before: before.restarts, after: recovered.restarts });
    check('playlist continues with valid segment', segment.validTs && recovered.sequence > before.sequence,
      { beforeSeq: before.sequence, afterSeq: recovered.sequence, bytes: segment.bytes.length });
    check('health metrics recorded', typeof recovered.lastPublishedAt === 'number' &&
      typeof recovered.lastSegmentBytes === 'number' && recovered.lastSegmentBytes > 0 && recovered.continuityErrors === 0,
      { lastPublishedAt: recovered.lastPublishedAt, lastSegmentBytes: recovered.lastSegmentBytes,
        continuityErrors: recovered.continuityErrors, continuityOk: recovered.continuityOk });
    const health = await api(server.base, '/api/hls/health');
    check('HLS health endpoint reports ok', health.status === 200 && health.data.ok === true,
      { ok: health.data?.ok, summary: health.data?.summary });
    const alive = await api(server.base, '/api/tv');
    check('server stays responsive', alive.status === 200 && alive.data.stations.length >= 10,
      { revision: alive.data?.revision });
    Object.assign(evidence, { killedPids: killed, restartsBefore: before.restarts, restartsAfter: recovered.restarts,
      sequenceBefore: before.sequence, sequenceAfter: recovered.sequence, segmentBytes: segment.bytes.length,
      stallCount: recovered.stallCount });
  } finally {
    await server.stop().catch(() => {});
  }
}
async function experimentScheduleChange(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('schedule-change');
  const server = await bootServer(dataDir, env.tmpDir);
  const pageErrors = [], httpFailures = [];
  let viewer = null;
  try {
    const network = (await api(server.base, '/api/tv')).data;
    const station = network.stations.find(item => item.id === 'ch1');
    const original = network.episodes.find(episode => episode.id === station.playlist[0]);
    const target = network.episodes.find(episode => episode.id !== original.id);
    if (env.browser) {
      viewer = await openViewer(env.browser, server.viewerBase, pageErrors, httpFailures);
      await viewer.page.evaluate(() => {
        window.__tunes = [];
        window.addEventListener('tune', event => window.__tunes.push({ station: event.detail?.station?.id ?? null,
          episodeId: event.detail?.episode?.id ?? null, title: event.detail?.episode?.title ?? null }));
      });
      const before = await currentViewer(viewer.page);
      evidence.viewerBefore = before;
      check('viewer starts on original schedule', before.live && before.title === original.title,
        { expected: original.title, actual: before.title });
    }
    await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    const hlsBefore = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.playlist && row.sequence !== undefined ? row : null;
    }, 'HLS before schedule change', 20000);
    const now = Date.now();
    const programming = { timeZone: 'UTC', slots: [], overrides: [{ start: now, minutes: 1, episodeId: target.id }] };
    const saved = await api(server.base, '/api/tv', {
      body: { revision: network.revision, operations: [{ type: 'station.save', station: { ...station, programming } }] },
    });
    check('mid-slot programming override saved', saved.status === 200 && saved.data.revision > network.revision,
      { revisionBefore: network.revision, revisionAfter: saved.data?.revision ?? saved.status });
    const guide = await api(server.base, '/api/tv/guide.xml', { raw: true });
    const guideCheck = validateXmltv(guide.text);
    check('guide XML valid after schedule change', guide.status === 200 && guideCheck.ok, guideCheck.errors);
    check('guide lists override episode', guide.text.includes(`<title>${target.title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</title>`),
      { targetTitle: target.title });
    const guideOps = await api(server.base, '/api/ops/guide/validate');
    check('ops guide validator accepts guide', guideOps.status === 200 && guideOps.data.ok === true && guideOps.data.programmes > 0,
      { status: guideOps.status, programmes: guideOps.data.programmes, channels: guideOps.data.channels });
    const hlsAfter = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.error === null && !row.stale && row.sequence > hlsBefore.sequence ? row : null;
    }, 'HLS publishing through schedule change', 15000);
    const segment = await fetchValidSegment(server.base, 'ch1');
    check('HLS keeps publishing after schedule change', segment.validTs && hlsAfter.sequence > hlsBefore.sequence,
      { beforeSeq: hlsBefore.sequence, afterSeq: hlsAfter.sequence, bytes: segment.bytes.length });
    let during = null;
    if (viewer) {
      during = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.title === target.title ? value : null;
      }, 'viewer to adopt override', 6000, 200);
      check('viewer updates title mid-slot without reload', during.live && during.title === target.title,
        { expected: target.title, actual: during.title, live: during.live });
      const tunes = await viewer.page.evaluate(() => window.__tunes ?? []);
      check('tune event fired for schedule change', tunes.some(item => item.episodeId === target.id),
        { tunes: tunes.slice(-3) });
    }
    const current = (await api(server.base, '/api/tv')).data;
    const currentStation = current.stations.find(item => item.id === 'ch1');
    const { programming: _removed, ...restored } = currentStation;
    const restoredRes = await api(server.base, '/api/tv', {
      body: { revision: current.revision, operations: [{ type: 'station.save', station: restored }] },
    });
    check('programming cleared', restoredRes.status === 200, restoredRes.status);
    if (viewer) {
      const after = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.title === original.title ? value : null;
      }, 'viewer return to loop schedule', 6000, 200);
      check('viewer returns to playlist episode after restore', after.live && after.title === original.title,
        { expected: original.title, actual: after.title });
      check('no viewer page errors or HTTP failures', pageErrors.length === 0 && httpFailures.length === 0,
        { pageErrors, httpFailures });
      evidence.viewerDuring = during;
      evidence.viewerAfter = after;
    }
    Object.assign(evidence, { targetEpisodeId: target.id, targetTitle: target.title,
      revisionBefore: network.revision, revisionAfter: saved.data.revision,
      hlsSequenceBefore: hlsBefore.sequence, hlsSequenceAfter: hlsAfter.sequence,
      guideProgrammes: guideCheck.programmes });
  } finally {
    if (viewer) await viewer.context.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}

async function experimentMissingRender(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('missing-render');
  const server = await bootServer(dataDir, env.tmpDir);
  const pageErrors = [], httpFailures = [];
  let viewer = null;
  try {
    const initialRes = await api(server.base, '/api/ops/inventory');
    check('ops inventory route succeeds over HTTP', initialRes.status === 200, initialRes.status);
    const initial = initialRes.data;
    const ch1Initial = initial.inventory.stations.find(item => item.stationId === 'ch1');
    check('inventory reports empty ready-to-air for fresh station', ch1Initial.actual.readyToAir === 0 &&
      ch1Initial.categories.readyToAir.gap > 0, ch1Initial.categories.readyToAir);
    check('fallback card counted as evergreen fallback', ch1Initial.actual.evergreenFallback >= 1 &&
      ch1Initial.fallback.cardAvailable === true, ch1Initial.fallback);

    const networkBefore = (await api(server.base, '/api/tv')).data;
    const sourceEpisode = networkBefore.episodes.find(episode => episode.id === networkBefore.stations.find(s => s.id === 'ch1').playlist[0]);
    const saved = await createShortEpisode(server.base, sourceEpisode.id, 'ops-short', 'Ops Short', 1);
    const station = saved.stations.find(item => item.id === 'ch1');
    const updated = await api(server.base, '/api/tv', {
      body: { revision: saved.revision, operations: [{ type: 'station.save',
        station: { ...station, playlist: ['ops-short'], start: Date.now() } }] },
    });
    check('short single-episode station saved', updated.status === 200, updated.status);
    if (env.browser) {
      viewer = await openViewer(env.browser, server.viewerBase, pageErrors, httpFailures);
      const shown = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.live && value.title === 'Ops Short' ? value : null;
      }, 'viewer plays short episode without render', 8000, 200);
      check('browser playout works from episode data without a render', shown.live && shown.title === 'Ops Short', shown);
    }
    await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    const fallbackRow = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.source === 'fallback' && row.playlist && row.episodeId === null && row.error === null ? row : null;
    }, 'HLS fallback card', 20000);
    const fallbackSeg = await fetchValidSegment(server.base, 'ch1');
    check('missing render falls back to station break card', fallbackSeg.validTs, { bytes: fallbackSeg.bytes.length, sequence: fallbackRow.sequence });

    const queued = await api(server.base, '/api/tv/jobs', { body: { stationId: 'ch1', episodeId: 'ops-short' } });
    check('render job accepted', queued.status === 202 && queued.data?.id, { status: queued.status });
    const job = await waitRenderDone(server.base, queued.data.id, 90000);
    const media = await fetch(`${server.base}/api/tv/media/${job.id}`, { signal: AbortSignal.timeout(10000) });
    const mediaBytes = Buffer.from(await media.arrayBuffer());
    check('rendered MP4 is downloadable', media.status === 200 && mediaBytes.subarray(4, 8).toString() === 'ftyp',
      { status: media.status, bytes: mediaBytes.length });

    const renderRow = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.source === 'render' && row.episodeId === 'ops-short' && row.error === null ? row : null;
    }, 'HLS switches to rendered export', 25000, 250);
    const renderSeg = await fetchValidSegment(server.base, 'ch1');
    check('HLS promotes verified render inventory', renderSeg.validTs && renderRow.source === 'render',
      { bytes: renderSeg.bytes.length, sequence: renderRow.sequence, episodeId: renderRow.episodeId });
    const afterRenderRes = await api(server.base, '/api/ops/inventory');
    check('ops inventory route reports render over HTTP', afterRenderRes.status === 200, afterRenderRes.status);
    const afterRender = afterRenderRes.data;
    const ch1Render = afterRender.inventory.stations.find(item => item.stationId === 'ch1');
    check('inventory counts verified ready-to-air render', ch1Render.actual.readyToAir === 1 &&
      !ch1Render.missingEpisodes.includes('ops-short'),
      { readyToAir: ch1Render.actual.readyToAir, score: ch1Render.scheduleHealth.score });
    check('schedule health improves after render', ch1Render.scheduleHealth.score > ch1Initial.scheduleHealth.score,
      { before: ch1Initial.scheduleHealth.score, after: ch1Render.scheduleHealth.score });
    check('verified render appears in retention keep list', afterRender.retention.kept.some(item => item.id === job.id &&
      item.reasons?.includes('referenced')),
      afterRender.retention.kept.find(item => item.id === job.id)?.reasons ?? []);
    check('referenced render is not eligible for prune', !afterRender.retention.actions.some(action => action.id === job.id),
      afterRender.retention.actions.map(action => action.id));

    appendFileSync(join(dataDir, 'renders', `${job.id}.mp4`), 'tampered');
    const tampered = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.source === 'fallback' && row.episodeId === null && row.error === null ? row : null;
    }, 'HLS fallback after render tamper', 15000, 250);
    const tamperedSeg = await fetchValidSegment(server.base, 'ch1');
    check('tampered render reverts to fallback card', tamperedSeg.validTs && tampered.source === 'fallback',
      { bytes: tamperedSeg.bytes.length, sequence: tampered.sequence });
    const afterTamper = (await api(server.base, '/api/ops/inventory')).data;
    const ch1Tamper = afterTamper.inventory.stations.find(item => item.stationId === 'ch1');
    check('inventory drops tampered render', ch1Tamper.actual.readyToAir === 0 && ch1Tamper.missingEpisodes.includes('ops-short'),
      { readyToAir: ch1Tamper.actual.readyToAir, missing: ch1Tamper.missingEpisodes });
    if (viewer) check('no viewer page errors or HTTP failures', pageErrors.length === 0 && httpFailures.length === 0,
      { pageErrors, httpFailures });
    Object.assign(evidence, { renderJobId: job.id, renderBytes: job.size,
      fallbackSequence: fallbackRow.sequence, renderSequence: renderRow.sequence, tamperSequence: tampered.sequence,
      healthBefore: ch1Initial.scheduleHealth.score, healthAfterRender: ch1Render.scheduleHealth.score,
      healthAfterTamper: ch1Tamper.scheduleHealth.score, fallbackSegmentBytes: fallbackSeg.bytes.length });
  } finally {
    if (viewer) await viewer.context.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}
async function experimentFallbackAndDisabled(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('fallback-disabled');
  const server = await bootServer(dataDir, env.tmpDir);
  const pageErrors = [], httpFailures = [];
  let viewer = null;
  try {
    await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    const runningBefore = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.playlist && row.source === 'fallback' ? row : null;
    }, 'HLS fallback before disable', 20000);
    const playlistBefore = await fetchValidSegment(server.base, 'ch1');
    check('HLS station break runs with empty render inventory', playlistBefore.validTs,
      { bytes: playlistBefore.bytes.length, sequence: runningBefore.sequence });
    if (env.browser) {
      viewer = await openViewer(env.browser, server.viewerBase, pageErrors, httpFailures);
      const live = await currentViewer(viewer.page);
      check('viewer plays ch1 before disable', live.live, live);
    }
    const network = (await api(server.base, '/api/tv')).data;
    const ch1 = network.stations.find(item => item.id === 'ch1');
    const originalPlaylist = [...ch1.playlist];
    const disabled = await api(server.base, '/api/tv', {
      body: { revision: network.revision, operations: [{ type: 'station.save', station: { ...ch1, enabled: false } }] },
    });
    check('station disabled mid-playout', disabled.status === 200, disabled.status);
    const stopped = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const disabledRow = (status.disabledStations ?? []).find(row => row.stationId === 'ch1');
      return !hlsRow(status, 'ch1') && disabledRow && status.summary.activeEncoders === 0 ? status : null;
    }, 'disabled station stopped by supervisor', 8000, 150);
    const disabledRow = stopped.disabledStations.find(row => row.stationId === 'ch1');
    check('disabled station reported separately with pending auto-resume',
      disabledRow.enabled === false && disabledRow.running === false && disabledRow.autoStart === true,
      disabledRow);
    const media404 = await api(server.base, '/api/hls/ch1/index.m3u8', { raw: true });
    check('disabled station media returns 404', media404.status === 404, media404.status);
    const startDisabled = await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    check('starting a disabled station is rejected', startDisabled.status === 404, startDisabled.status);
    const viewerNetwork = (await api(server.viewerBase, '/api/tv')).data;
    check('viewer snapshot omits disabled station', !viewerNetwork.stations.some(item => item.id === 'ch1'),
      viewerNetwork.stations.map(item => item.id));

    const current = (await api(server.base, '/api/tv')).data;
    const ch1Again = current.stations.find(item => item.id === 'ch1');
    const enabled = await api(server.base, '/api/tv', {
      body: { revision: current.revision, operations: [{ type: 'station.save', station: { ...ch1Again, enabled: true } }] },
    });
    check('station re-enabled', enabled.status === 200, enabled.status);
    const resumed = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.autoStart && row.playlist ? row : null;
    }, 'disabled station auto-resumed on re-enable', 15000);
    const afterEnable = await fetchValidSegment(server.base, 'ch1');
    check('re-enabled station resumes auto-start without POST', resumed.autoStart === true && afterEnable.validTs,
      { sequence: resumed.sequence, bytes: afterEnable.bytes.length, restarts: resumed.restarts });

    // Empty playlist programming: viewer goes off air while HLS keeps a station break card.
    const latest = (await api(server.base, '/api/tv')).data;
    const stationNow = latest.stations.find(item => item.id === 'ch1');
    const emptied = await api(server.base, '/api/tv', {
      body: { revision: latest.revision, operations: [{ type: 'station.save',
        station: { ...stationNow, playlist: [], start: Date.now() } }] },
    });
    check('station playlist emptied', emptied.status === 200, emptied.status);
    const seqBefore = resumed.sequence;
    const fallbackContinued = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.source === 'fallback' && row.sequence > seqBefore && row.error === null ? row : null;
    }, 'HLS fallback continues when playlist empty', 15000);
    const emptySeg = await fetchValidSegment(server.base, 'ch1');
    check('HLS keeps encoding station break for off-air playlist', emptySeg.validTs && fallbackContinued.sequence > seqBefore,
      { before: seqBefore, after: fallbackContinued.sequence, bytes: emptySeg.bytes.length });
    let offAir = null;
    if (viewer) {
      offAir = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return !value.standbyHidden && /Off air|No channels|Starts at/.test(value.standby) ? value : null;
      }, 'viewer off-air state', 6000, 200).catch(() => null);
      check('browser viewer handles off-air station gracefully', Boolean(offAir) && offAir.title === 'Off air',
        offAir || await currentViewer(viewer.page));
    }
    const restoreNet = (await api(server.base, '/api/tv')).data;
    const emptyStation = restoreNet.stations.find(item => item.id === 'ch1');
    const restored = await api(server.base, '/api/tv', {
      body: { revision: restoreNet.revision, operations: [{ type: 'station.save',
        station: { ...emptyStation, playlist: originalPlaylist, start: Date.now() } }] },
    });
    check('playlist restored', restored.status === 200, restored.status);
    if (viewer) {
      const recovered = await waitFor(async () => {
        const value = await currentViewer(viewer.page);
        return value.live ? value : null;
      }, 'viewer resumes after playlist restore', 8000, 200);
      check('viewer returns live after playlist restore', recovered.live, recovered);
    }
    if (viewer) check('no viewer page errors or HTTP failures', pageErrors.length === 0 && httpFailures.length === 0,
      { pageErrors, httpFailures });
    Object.assign(evidence, { disabledStatus: disabledRow, resumedSequence: resumed.sequence,
      emptyPlaylistSequence: fallbackContinued.sequence, viewerOffAir: offAir });
  } finally {
    if (viewer) await viewer.context.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}

async function experimentInterruptedRender(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('interrupted-render');
  let server = await bootServer(dataDir, env.tmpDir);
  try {
    const network = (await api(server.base, '/api/tv')).data;
    const station = network.stations.find(item => item.id === 'ch1');
    const saved = await createShortEpisode(server.base, station.playlist[0], 'ops-interrupt', 'Ops Interrupt', 6);
    const submit = await api(server.base, '/api/tv/jobs', {
      body: { stationId: 'ch1', episodeId: 'ops-interrupt', options: { preset: '1080p', fps: 30 } },
    });
    check('render job accepted', submit.status === 202 && submit.data?.id, { status: submit.status });
    const jobId = submit.data.id;
    const running = await waitFor(async () => {
      const jobs = (await api(server.base, '/api/tv/jobs')).data;
      const job = jobs.find(item => item.id === jobId);
      return job?.status === 'running' ? job : null;
    }, 'render job running', 15000, 20).catch(() => null);
    check('render job observed running before interrupt', Boolean(running), running ? { attempts: running.attempts } : 'job finished too quickly or never started');
    const diskBefore = readFileSync(join(dataDir, 'renders', `${jobId}.json`), 'utf8');
    evidence.jobStateBeforeKill = JSON.parse(diskBefore).status;
    await server.stop();
    const killedAt = Date.now();
    server = await bootServer(dataDir, env.tmpDir);
    const restarted = await waitFor(async () => {
      const jobs = (await api(server.base, '/api/tv/jobs')).data;
      return jobs.find(item => item.id === jobId) ?? null;
    }, 'render job visible after restart', 5000, 50);
    evidence.jobOnRestart = { status: restarted.status, error: restarted.error ?? null, attempts: restarted.attempts };
    check('interrupted running job requeued after restart', restarted.attempts >= 1 && ['queued', 'running', 'done'].includes(restarted.status),
      { status: restarted.status, error: restarted.error, attempts: restarted.attempts });
    const done = await waitRenderDone(server.base, jobId, 120000);
    const recoveryMs = Date.now() - killedAt;
    check('interrupted render completes after restart', done.status === 'done' && done.size > 0,
      { status: done.status, size: done.size, attempts: done.attempts, error: done.error ?? null });
    const media = await fetch(`${server.base}/api/tv/media/${jobId}`, { signal: AbortSignal.timeout(10000) });
    const bytes = Buffer.from(await media.arrayBuffer());
    check('recovered MP4 is downloadable', media.status === 200 && bytes.subarray(4, 8).toString() === 'ftyp',
      { status: media.status, bytes: bytes.length });
    check('render attempts stayed within retry budget', done.attempts >= 1 && done.attempts <= 3, { attempts: done.attempts });
    Object.assign(evidence, { jobId, recoveryMs, size: done.size, attempts: done.attempts,
      residualError: done.error ?? null, downloadedBytes: bytes.length });
  } finally {
    await server.stop().catch(() => {});
  }
}
async function experimentAiUnavailable(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('ai-unavailable');
  const server = await bootServer(dataDir, env.tmpDir);
  try {
    const health = await api(server.base, '/api/health');
    check('provider keys are absent', health.status === 200 && health.data.keyConfigured === false,
      { keyConfigured: health.data?.keyConfigured });
    await api(server.base, '/api/hls/start', { body: { stationId: 'ch1' } });
    const hlsBefore = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.playlist && row.error === null ? row : null;
    }, 'HLS before provider failure', 20000);
    const created = await api(server.base, '/api/sessions', { body: { title: 'ops-ai' } });
    check('chat session created', created.status === 200 && created.data?.id, created.status);
    const chat = await api(server.base, '/api/chat', {
      body: { sessionId: created.data.id, message: 'hello' }, raw: true, timeout: 20000,
    });
    const text = chat.text;
    const sseError = chat.status === 200 && /event: error/.test(text);
    const jsonError = chat.status >= 400 && chat.status < 500 && /"error"/.test(text);
    check('unavailable provider fails gracefully (SSE error or 4xx)', sseError || jsonError,
      { status: chat.status, sample: text.slice(0, 240) });
    check('failure does not return 500 or crash', chat.status !== 500, chat.status);
    check('no secret-shaped token leaked in error', !/sk-[A-Za-z0-9]{8,}/.test(text), null);
    const healthAfter = await api(server.base, '/api/health');
    check('server healthy after provider failure', healthAfter.status === 200 && healthAfter.data.ok === true,
      healthAfter.status);
    const hlsAfter = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch1');
      return row?.running && row.error === null && row.sequence > hlsBefore.sequence ? row : null;
    }, 'HLS continuing after provider failure', 12000, 250);
    const segment = await fetchValidSegment(server.base, 'ch1');
    check('HLS keeps publishing during provider outage', segment.validTs, { bytes: segment.bytes.length });
    const errorLine = text.split(/\r?\n/).find(line => line.startsWith('data:') && /error/i.test(line));
    Object.assign(evidence, { sessionId: created.data.id, chatStatus: chat.status, sseBytes: text.length,
      errorLine: (errorLine ?? text).slice(0, 240), hlsSequenceBefore: hlsBefore.sequence, hlsSequenceAfter: hlsAfter.sequence });
  } finally {
    await server.stop().catch(() => {});
  }
}

async function experimentStationSwitch(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('station-switch');
  const server = await bootServer(dataDir, env.tmpDir);
  const errors1 = [], http1 = [], errors2 = [], http2 = [];
  let v1 = null, v2 = null;
  const seen = [];
  try {
    for (const stationId of ['ch1', 'ch2']) {
      await api(server.base, '/api/hls/start', { body: { stationId } });
    }
    const both = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const ch1 = hlsRow(status, 'ch1'), ch2 = hlsRow(status, 'ch2');
      return ch1?.playlist && ch2?.playlist && status.summary.runningStations === 2 && status.summary.maxEncoders === 2 ? status : null;
    }, 'two HLS stations', 25000, 250);
    check('multi-station status summary reports capacity', both.summary.runningStations === 2 &&
      both.summary.activeEncoders === 2 && both.summary.maxEncoders === 2, both.summary);
    check('both station rows expose health fields', ['ch1', 'ch2'].every(id => {
      const row = hlsRow(both, id);
      return row && row.continuityOk === true && typeof row.lastSegmentBytes === 'number' && row.lastSegmentBytes > 0;
    }), ['ch1', 'ch2'].map(id => ({ id, bytes: hlsRow(both, id)?.lastSegmentBytes, continuityOk: hlsRow(both, id)?.continuityOk })));
    if (env.browser) {
      [v1, v2] = await Promise.all([
        openViewer(env.browser, server.viewerBase, errors1, http1),
        openViewer(env.browser, server.viewerBase, errors2, http2),
      ]);
      const first = await currentViewer(v1.page);
      const second = await currentViewer(v2.page);
      check('two concurrent viewers are live', first.live && second.live,
        { viewer1: first.station, viewer2: second.station });
      seen.push(first.station);
      for (let round = 0; round < 2; round++) {
        const previous = await currentViewer(v1.page);
        await v1.page.click('#next');
        const next = await waitFor(async () => {
          const value = await currentViewer(v1.page);
          return value.station !== previous.station && value.live ? value : null;
        }, `station switch ${round + 1}`, 6000, 150);
        seen.push(next.station);
      }
      check('station switches change channel and stay live', new Set(seen).size >= 3, { seen });
      const secondAfter = await currentViewer(v2.page);
      check('second viewer unaffected by first viewer switch', secondAfter.live && secondAfter.station === second.station,
        { before: second.station, after: secondAfter.station });
      check('no viewer page errors or HTTP failures',
        errors1.length === 0 && http1.length === 0 && errors2.length === 0 && http2.length === 0,
        { errors1, http1, errors2, http2 });
    }
    const capacity = await api(server.base, '/api/hls/start', { body: { stationId: 'ch3' } });
    check('third encoder rejected at two-encoder capacity', capacity.status === 409, capacity.status);
    const stopped = await api(server.base, '/api/hls/stop', { body: { stationId: 'ch1' } });
    check('stop frees an encoder slot', stopped.status === 200 && hlsRow(stopped.data, 'ch1')?.running === false &&
      stopped.data.summary.availableEncoders === 1, stopped.data?.summary);
    const started = await api(server.base, '/api/hls/start', { body: { stationId: 'ch3' } });
    check('third station starts after slot freed', started.status === 200 && hlsRow(started.data, 'ch3')?.running === true,
      started.status);
    const ch3 = await waitFor(async () => {
      const status = (await api(server.base, '/api/hls/status')).data;
      const row = hlsRow(status, 'ch3');
      return row?.running && row.playlist && row.error === null ? row : null;
    }, 'ch3 playlist', 20000, 250);
    const segment = await fetchValidSegment(server.base, 'ch3');
    check('new station publishes valid segment', segment.validTs, { sequence: ch3.sequence, bytes: segment.bytes.length });
    const after = (await api(server.base, '/api/hls/status')).data;
    check('multi-station status remains healthy', after.summary.runningStations === 2 &&
      after.summary.staleStations === 0 && after.summary.continuityErrors === 0, after.summary);
    Object.assign(evidence, { seenStations: seen, summaryBefore: both.summary, summaryAfter: after.summary,
      ch3Sequence: ch3.sequence, ch3SegmentBytes: segment.bytes.length });
  } finally {
    if (v1) await v1.context.close().catch(() => {});
    if (v2) await v2.context.close().catch(() => {});
    await server.stop().catch(() => {});
  }
}

async function experimentInventoryRetention(ctx, env) {
  const { check, evidence } = ctx;
  const dataDir = env.dataDir('inventory-retention');
  const server = await bootServer(dataDir, env.tmpDir);
  try {
    // Real HTTP guard checks on both the operator port and the viewer port.
    const commandsRes = await api(server.base, '/api/ops/commands');
    check('ops commands route lists commands over HTTP', commandsRes.status === 200 &&
      typeof commandsRes.data.commands?.inventory === 'string' &&
      commandsRes.data.commands.pruneRenders.includes('/api/ops/inventory/prune') &&
      commandsRes.data.commands.cleanupLibrary.includes('/api/ops/library/cleanup'),
      { status: commandsRes.status, commands: Object.keys(commandsRes.data?.commands ?? {}) });
    const guardResults = {};
    for (const [label, base, path, options] of [
      ['viewer inventory', server.viewerBase, '/api/ops/inventory', {}],
      ['viewer commands', server.viewerBase, '/api/ops/commands', {}],
      ['viewer prune', server.viewerBase, '/api/ops/inventory/prune', { body: { dryRun: true } }],
      ['forwarded', server.base, '/api/ops/inventory', { headers: { 'x-forwarded-for': '203.0.113.9' } }],
      ['Forwarded', server.base, '/api/ops/inventory', { headers: { forwarded: 'for=203.0.113.9' } }],
      ['bad agent token', server.base, '/api/ops/inventory', { headers: { authorization: 'Bearer not-a-real-token' } }],
    ]) {
      const res = await api(base, path, options);
      guardResults[label] = res.status;
      check(`ops guard rejects ${label}`, res.status === 403, { status: res.status, error: res.data?.error });
    }

    const network = (await api(server.base, '/api/tv')).data;
    const ch1 = network.stations.find(item => item.id === 'ch1');
    const source = network.episodes.find(episode => episode.id === ch1.playlist[0]);
    await createShortEpisode(server.base, source.id, 'ops-keep', 'Ops Keep', 1);
    const current = await createShortEpisode(server.base, source.id, 'ops-drop', 'Ops Drop', 1);
    const station = current.stations.find(item => item.id === 'ch1');
    const saved = await api(server.base, '/api/tv', {
      body: { revision: current.revision, operations: [{ type: 'station.save',
        station: { ...station, playlist: ['ops-keep'], start: Date.now() } }] },
    });
    check('station references only keep episode', saved.status === 200, saved.status);
    const jobs = {};
    for (const episodeId of ['ops-keep', 'ops-drop']) {
      const queued = await api(server.base, '/api/tv/jobs', { body: { stationId: 'ch1', episodeId } });
      check(`render queued for ${episodeId}`, queued.status === 202 && queued.data?.id, queued.status);
      jobs[episodeId] = await waitRenderDone(server.base, queued.data.id, 90000);
    }
    const keepPath = join(dataDir, 'renders', `${jobs['ops-keep'].id}.mp4`);
    const dropPath = join(dataDir, 'renders', `${jobs['ops-drop'].id}.mp4`);
    const dropJson = join(dataDir, 'renders', `${jobs['ops-drop'].id}.json`);
    check('both rendered files exist', existsSync(keepPath) && existsSync(dropPath), { keepPath, dropPath });
    const policy = { maxAgeDays: 0, keepReferenced: true, keepPinned: true, keepLatestPerEpisode: 0, keepLatestPerStation: 0 };
    const malformed = await api(server.base, '/api/ops/inventory/prune', { body: { bogus: true } });
    check('ops prune rejects unknown body fields', malformed.status === 400, { status: malformed.status, error: malformed.data?.error });
    const previewRes = await api(server.base, '/api/ops/inventory/prune', { body: { dryRun: true, policy } });
    check('ops prune dry-run route succeeds', previewRes.status === 200 && previewRes.data.dryRun === true, previewRes.status);
    const preview = previewRes.data;
    const actionIds = preview.retention.actions.map(action => action.id);
    check('dry-run selects unreferenced expired render only',
      preview.retention.dryRun === true && actionIds.includes(jobs['ops-drop'].id) && !actionIds.includes(jobs['ops-keep'].id),
      { actionIds, reasons: preview.retention.kept.map(item => [item.id, item.reasons]) });
    check('dry-run leaves files untouched', existsSync(dropPath) && existsSync(keepPath) && existsSync(dropJson), null);
    const appliedRes = await api(server.base, '/api/ops/inventory/prune', { body: { dryRun: false, policy } });
    check('ops prune apply route succeeds', appliedRes.status === 200 && appliedRes.data.dryRun === false, appliedRes.status);
    const applied = appliedRes.data;
    check('apply deletes only unreferenced render files',
      applied.retention.deleted.some(action => action.id === jobs['ops-drop'].id) &&
      !applied.retention.deleted.some(action => action.id === jobs['ops-keep'].id) &&
      !existsSync(dropPath) && !existsSync(dropJson) && existsSync(keepPath),
      { deleted: applied.retention.deleted.map(action => action.id), failures: applied.retention.failures });
    const repeatRes = await api(server.base, '/api/ops/inventory/prune', { body: { dryRun: false, policy } });
    check('prune is idempotent on repeat apply', repeatRes.status === 200 &&
      repeatRes.data.retention.deleted.length === 0 && repeatRes.data.retention.actions.length === 0,
      { deleted: repeatRes.data.retention.deleted.length, actions: repeatRes.data.retention.actions.length });
    const statusRes = await api(server.base, '/api/ops/inventory');
    check('ops inventory route returns station readiness', statusRes.status === 200, statusRes.status);
    const status = statusRes.data;
    const ch1Row = status.inventory.stations.find(item => item.stationId === 'ch1');
    check('inventory status reports retained referenced render', ch1Row.actual.readyToAir === 1 &&
      status.retention.actions.length === 0, { readyToAir: ch1Row.actual.readyToAir, score: ch1Row.scheduleHealth.score });

    const libraryResponse = await api(server.base, '/api/tv/library?status=all&limit=1');
    check('library endpoint available', libraryResponse.status === 200 && libraryResponse.data.total >= 1,
      { total: libraryResponse.data?.total });
    const libraryRes = await api(server.base, '/api/ops/library');
    const library = libraryRes.data;
    check('ops library usage reports immutable rows', libraryRes.status === 200 && library.library.exists === true &&
      library.library.total >= 99 && Object.keys(library.library.byStatus).length > 0,
      { total: library.library.total, byStatus: library.library.byStatus, bytes: library.library.bytes });
    const draftItem = { id: 'ops-draft', version: '0.1.0', type: 'other', name: 'Ops cleanup draft',
      data: { note: 'disposable cleanup verification' } };
    const draftKey = `${draftItem.id}@${draftItem.version}`;
    const saveDraft = await api(server.base, '/api/tv/library', {
      body: { revision: libraryResponse.data.revision, action: 'save', item: draftItem },
    });
    check('draft library item created over HTTP', saveDraft.status === 200 &&
      saveDraft.data.items.some(item => item.id === draftItem.id && item.version === draftItem.version && item.status === 'draft'),
      { status: saveDraft.status, error: saveDraft.data?.error });
    const cleanupPreviewRes = await api(server.base, '/api/ops/library/cleanup', { body: { dryRun: true, ids: [draftKey] } });
    check('library draft cleanup dry-run is safe', cleanupPreviewRes.status === 200 && cleanupPreviewRes.data.dryRun === true &&
      cleanupPreviewRes.data.deletedCount === 0 && cleanupPreviewRes.data.candidates.length === 1 &&
      cleanupPreviewRes.data.usage.drafts === 1,
      { candidates: cleanupPreviewRes.data.candidates, drafts: cleanupPreviewRes.data.usage?.drafts });
    const cleanupApplyRes = await api(server.base, '/api/ops/library/cleanup', { body: { dryRun: false, ids: [draftKey] } });
    check('library cleanup apply deletes only the draft', cleanupApplyRes.status === 200 &&
      cleanupApplyRes.data.deletedCount === 1 && cleanupApplyRes.data.usage.drafts === 0,
      { deleted: cleanupApplyRes.data.deleted, drafts: cleanupApplyRes.data.usage?.drafts, revision: cleanupApplyRes.data.revision });
    const cleanupRepeat = await api(server.base, '/api/ops/library/cleanup', { body: { dryRun: false, ids: [draftKey] } });
    check('library cleanup is idempotent', cleanupRepeat.status === 200 && cleanupRepeat.data.deletedCount === 0,
      { deletedCount: cleanupRepeat.data.deletedCount });
    const allDrafts = await api(server.base, '/api/ops/library/cleanup', { body: { dryRun: true, allDrafts: true } });
    check('allDrafts dry-run reports zero drafts after cleanup', allDrafts.status === 200 &&
      allDrafts.data.deletedCount === 0 && allDrafts.data.candidates.length === 0,
      { candidates: allDrafts.data.candidates.length });
    const published = libraryResponse.data.items.find(item => item.status === 'published');
    const pubKey = `${published.id}@${published.version}`;
    const immutable = await api(server.base, '/api/ops/library/cleanup', { body: { dryRun: false, ids: [pubKey] } });
    check('library cleanup rejects immutable publication over HTTP', immutable.status === 409 &&
      /Immutable publication|Only drafts/.test(immutable.data.error ?? ''),
      { status: immutable.status, key: pubKey, error: immutable.data?.error });

    const guideNow = Date.now();
    const guideRes = await api(server.base, `/api/ops/guide/validate?from=${guideNow}&to=${guideNow + 6 * 3600000}`);
    check('XMLTV guide validation route passes', guideRes.status === 200 && guideRes.data.ok === true &&
      guideRes.data.programmes > 0 && guideRes.data.window.from === guideNow,
      { status: guideRes.status, channels: guideRes.data.channels, programmes: guideRes.data.programmes, bytes: guideRes.data.bytes });
    const guide = guideRes.data;
    const badWindow = await api(server.base, `/api/ops/guide/validate?from=${guideNow + 1000}&to=${guideNow}`);
    check('guide validation rejects inverted window', badWindow.status === 400, badWindow.status);
    const wideWindow = await api(server.base, '/api/ops/guide/validate?from=0&to=2764800000');
    check('guide validation caps window at 31 days', wideWindow.status === 400, wideWindow.status);
    const xmlRes = await api(server.base, '/api/tv/guide.xml', { raw: true });
    const xmlCheck = validateXmltv(xmlRes.text);
    check('served guide.xml validates structurally', xmlRes.status === 200 && xmlCheck.ok && xmlCheck.channels >= 10,
      { status: xmlRes.status, channels: xmlCheck.channels, programmes: xmlCheck.programmes, errors: xmlCheck.errors });
    Object.assign(evidence, { commands: Object.keys(commandsRes.data.commands), guardResults,
      keepJobId: jobs['ops-keep'].id, dropJobId: jobs['ops-drop'].id,
      actionIds, deletedIds: applied.retention.deleted.map(action => action.id), freedBytes: applied.retention.freedBytes,
      inventoryScore: ch1Row.scheduleHealth.score, library: { total: library.library.total, bytes: library.library.bytes,
        byStatus: library.library.byStatus }, draftCleanup: { key: draftKey, deletedCount: cleanupApplyRes.data.deletedCount,
        revision: cleanupApplyRes.data.revision, immutableKey: pubKey, immutableStatus: immutable.status },
      guide: { channels: guide.channels, programmes: guide.programmes, bytes: guide.bytes },
      guideXml: { channels: xmlCheck.channels, programmes: xmlCheck.programmes } });
  } finally {
    await server.stop().catch(() => {});
  }
}
const EXPERIMENTS = [
  ['hls-server-restart', 'Server restart mid-playout/HLS auto-resume', experimentHlsRestart],
  ['encoder-kill', 'Encoder process kill and supervisor recovery', experimentEncoderKill],
  ['schedule-change', 'Schedule change mid-slot (programming override)', experimentScheduleChange],
  ['missing-render', 'Missing render inventory, fallback card, render recovery and tamper', experimentMissingRender],
  ['fallback-disabled', 'Fallback programming, disabled station and re-enable auto-resume', experimentFallbackAndDisabled],
  ['interrupted-render', 'Server restart during render job', experimentInterruptedRender],
  ['ai-unavailable', 'AI provider unavailable during live playout', experimentAiUnavailable],
  ['station-switch', 'Station switch, two viewers and multi-station HLS capacity', experimentStationSwitch],
  ['inventory-retention', 'Ops HTTP routes (commands, inventory, prune, library cleanup, guide) and retention safety', experimentInventoryRetention],
];

function reportMarkdown(report) {
  const lines = ['# Ops recovery experiments', ''];
  lines.push(`Generated: ${new Date(report.generatedAt).toISOString()} Â· Node ${report.node} Â· ${report.platform} Â· browser ${report.browserVersion ?? `unavailable (${report.browserError})`}`, '');
  lines.push(`Summary: **${report.summary.passed} passed, ${report.summary.failed} failed, ${report.summary.skipped} skipped** (${report.summary.total} experiments)`, '');
  lines.push('| Experiment | Status | Duration | Checks | Notes |', '| --- | --- | ---: | ---: | --- |');
  for (const result of report.results) {
    lines.push(`| ${result.title} (\`${result.name}\`) | **${result.status}** | ${(result.durationMs / 1000).toFixed(1)}s | ${result.checks.filter(c => c.ok).length}/${result.checks.length} | ${result.error ? result.error.replaceAll('|', '/').slice(0, 180) : 'â€”'} |`);
  }
  for (const result of report.results) {
    lines.push('', `## ${result.title} â€” ${result.status}`, '');
    if (result.error) lines.push(`Error: ${result.error}`, '');
    for (const check of result.checks) lines.push(`- ${check.ok ? 'PASS' : 'FAIL'} ${check.name}`);
    lines.push('', 'Evidence:', '```json');
    lines.push(JSON.stringify(result.evidence, null, 2));
    lines.push('```');
  }
  return lines.join('\n') + '\n';
}

async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = options.out ? resolve(String(options.out)) : resolve('cache', 'ops-experiments', stamp);
  mkdirSync(outDir, { recursive: true });
  const tmpDir = join(outDir, 'tmp');
  mkdirSync(tmpDir, { recursive: true });
  let browser = null, browserError = null, browserVersion = null;
  try {
    const { chromium } = await loadPlaywright();
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    browserVersion = browser.version();
  } catch (error) {
    browserError = error.message;
    browser = null;
    console.error('Playwright/Chromium unavailable; browser checks will be omitted:', browserError);
  }
  const env = {
    browser, tmpDir,
    dataDir(name) {
      const dir = join(outDir, name, 'data');
      mkdirSync(dir, { recursive: true });
      return dir;
    },
  };
  const results = [];
  const run = async (name, title, fn) => {
    const startedAt = Date.now();
    const ctx = {
      evidence: {},
      checks: [],
      check(label, ok, detail) {
        ctx.checks.push({ name: label, ok: Boolean(ok), detail: detail === undefined ? null : detail });
        if (!ok) throw new Error(`Check failed: ${label}${detail !== undefined ? ` â€” ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`);
      },
    };
    let status = 'pass', error = null;
    try {
      await fn(ctx, env);
    } catch (caught) {
      status = caught?.skipped ? 'skipped' : 'fail';
      error = caught?.message ?? String(caught);
    }
    const result = { name, title, status, durationMs: Date.now() - startedAt, checks: ctx.checks, evidence: ctx.evidence, error };
    results.push(result);
    console.log(`${status.toUpperCase()} ${name} (${(result.durationMs / 1000).toFixed(1)}s)${error ? ` â€” ${error}` : ''}`);
    return result;
  };
  try {
    for (const [name, title, fn] of EXPERIMENTS) {
      if (options.only && !String(options.only).split(',').includes(name)) continue;
      await run(name, title, fn);
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
  const passed = results.filter(result => result.status === 'pass').length;
  const failed = results.filter(result => result.status === 'fail').length;
  const skipped = results.filter(result => result.status === 'skipped').length;
  const report = {
    generatedAt: Date.now(), node: process.version, platform: process.platform, outDir,
    browserAvailable: Boolean(browser), browserVersion, browserError, results,
    summary: { total: results.length, passed, failed, skipped },
  };
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  writeFileSync(join(outDir, 'report.md'), reportMarkdown(report));
  console.log(`\nReport: ${join(outDir, 'report.md')}`);
  console.log(`Result: ${passed} passed, ${failed} failed, ${skipped} skipped`);
  return failed > 0 ? 1 : 0;
}

const isMain = process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().then(code => { process.exitCode = code; })
    .catch(error => { console.error(error?.stack || error?.message || String(error)); process.exitCode = 1; });
}
