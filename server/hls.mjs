import {execFile} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {isDeepStrictEqual, promisify} from 'node:util';
import {renderSnapshotMatches} from '../lib/render-source.mjs';
import {current} from '../lib/schedule.mjs';
import {broadcastable} from '../lib/editorial.mjs';
import {drawFrame} from '../public/core/tv-frame.mjs';
import {sanitizeStationForFrame} from './render.mjs';
import {validatePlaylist} from '../lib/hls-validate.mjs';

export {parsePlaylist, validatePlaylist, playlistTransition} from '../lib/hls-validate.mjs';

const run = promisify(execFile);
const TARGET_DURATION = 2;
const STALE_MS = 3000; // 1.5 × target duration (RFC 8216 §6.2.1)
const slate = {title:'RizzTV • Station break', kind:'talk', cast:['RizzTV','Studio'],
  lines:[{speaker:0, text:'Stay tuned. More programming coming up.', shot:'wide', duration:4}]};

function envInt(name, fallback, min, max) {
  const raw = Number(process.env[name]);
  return Number.isInteger(raw) && raw >= min && raw <= max ? raw : fallback;
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

async function fallback(station) {
  const {createCanvas, Path2D} = await import('@napi-rs/canvas');
  globalThis.Path2D ??= Path2D;
  const canvas = createCanvas(640,360);
  drawFrame(canvas.getContext('2d'), slate, sanitizeStationForFrame(station), 1);
  return canvas.encode('png');
}

// Verify both the renderer-owned file and the snapshot: IDs survive script edits.
async function inventory(dir, renderer, station, episode) {
  if (!broadcastable(episode)) return null;
  for (const job of renderer.list()) {
    if (job.status !== 'done' || job.episodeId !== episode.id || job.stationId !== station.id ||
        !/^[a-f0-9-]{36}$/.test(job.id)) continue;
    const base = resolve(dir, 'renders', job.id);
    try {
      const saved = JSON.parse(await readFile(base+'.json', 'utf8'));
      const manifest = job.manifest;
      if (!manifest || manifest.episodeId !== episode.id || manifest.stationId !== station.id ||
          !isDeepStrictEqual(saved.manifest,manifest) || !renderSnapshotMatches(saved,station,episode)) continue;
      const file = renderer.file(job.id);
      if (file === base+'.mp4') return {id:job.id, file, audio:manifest.audio === 'aac'};
    } catch { /* Missing or unreadable inventory: try an older matching export. */ }
  }
  return null;
}

// A finite encoder per segment avoids long-lived processes on server exit. Only
// fixed demuxers, local render paths and pipes; no caller-provided FFmpeg options.
async function encode(signal, file, png, offset, seconds, audio) {
  signal.throwIfAborted();
  const input = file ? ['-protocol_whitelist','file','-ss',String(offset),'-f','mov','-i',file]
    : ['-protocol_whitelist','pipe','-f','image2pipe','-framerate','24','-c:v','png','-i','pipe:0'];
  if (!audio) input.push('-f','lavfi','-i','anullsrc=r=48000:cl=mono');
  const task = run('ffmpeg',['-nostdin','-v','error','-xerror','-threads','2',...input,
    '-map','0:v:0','-map',audio?'0:a:0':'1:a:0','-t',String(seconds),'-filter_threads','1',
    '-vf','scale=640:360,tpad=stop_mode=clone:stop_duration=2','-r','24','-pix_fmt','yuv420p',
    '-c:v','libx264','-threads','2','-preset','veryfast','-maxrate','2M','-bufsize','2M',
    '-af','apad','-c:a','aac','-ar','48000','-ac','1','-f','mpegts','pipe:1'],
    {signal, timeout:8000, killSignal:'SIGKILL', maxBuffer:1024*1024, encoding:'buffer'});
  task.child.stdin.on('error',()=>{}).end(png);
  const {stdout} = await task;
  if (stdout.length < 188 || stdout.length % 188 || stdout[0] !== 0x47 || stdout[stdout.length - 188] !== 0x47) {
    throw new Error('Incomplete segment');
  }
  return stdout;
}

export function playlist(segments) {
  // RFC 8216 §6.2.2: a live playlist must expose at least 3× target duration
  // (6 s here). Normally keep the latest 8 segments, extending back toward the
  // retained segments when short boundary segments would leave a sub-6 s window.
  let start = Math.max(0, segments.length - 8);
  let live = segments.slice(start);
  let total = live.reduce((sum, s) => sum + s.seconds, 0);
  while (start > 0 && total < 6) {
    start--;
    live = segments.slice(start);
    total += segments[start].seconds;
  }
  const first = live[0].seq;
  return ['#EXTM3U','#EXT-X-VERSION:3',`#EXT-X-TARGETDURATION:${TARGET_DURATION}`,`#EXT-X-MEDIA-SEQUENCE:${first}`,
    `#EXT-X-DISCONTINUITY-SEQUENCE:${first}`, '#EXT-X-INDEPENDENT-SEGMENTS',
    live.map(s => `#EXT-X-PROGRAM-DATE-TIME:${new Date(s.at).toISOString()}\n#EXTINF:${s.seconds.toFixed(3)},\n${s.seq}.ts`)
      .join('\n#EXT-X-DISCONTINUITY\n'),''].join('\n');
}

export function createHls(dataDir,getNetwork,renderer) {
  const active = new Map();
  const MAX_ENCODERS = 2;
  const STALL_MS = 12000;
  // Bounded in-memory retention: segment count and total bytes per station.
  const RETAIN_SEGMENTS = envInt('HLS_RETAIN_SEGMENTS', 18, 3, 120);
  const MAX_RETAIN_BYTES = envInt('HLS_MAX_RETAIN_BYTES', 48 * 1024 * 1024, 1024 * 1024, 512 * 1024 * 1024);
  const stationFor = id => getNetwork().stations.find(s => s.id === id && s.enabled);
  // Durable operator intent: explicitly started stations are resumed after a
  // process restart. Playback media stays in memory and each segment re-verifies
  // renderer inventory against the live station clock.
  const intentFile = join(dataDir, 'hls.json');
  let intent = {version:1, stations:[]};
  try {
    const saved = JSON.parse(readFileSync(intentFile,'utf8'));
    if (saved?.version===1 && Array.isArray(saved.stations) && saved.stations.every(id=>typeof id==='string')) {
      intent = {version:1, stations:[...new Set(saved.stations)]};
    }
  } catch { /* No prior playout intent, or unreadable optional state. */ }
  function persistIntent() {
    try {
      mkdirSync(dataDir,{recursive:true});
      for (let attempt = 0; attempt < 6; attempt++) {
        try {
          writeFileSync(intentFile+'.tmp',JSON.stringify(intent),{mode:0o600,flush:true});
          renameSync(intentFile+'.tmp',intentFile);
          return;
        } catch (error) {
          // Windows can transiently refuse a rename while a reader holds the file.
          if (!['EPERM','EBUSY','EACCES'].includes(error.code) || attempt === 5) return;
          sleepSync(5 * 2 ** attempt);
        }
      }
    } catch { /* Intent persistence is best effort; an unwritable DATA_DIR is reported elsewhere. */ }
  }
  function remember(id,on) {
    const has = intent.stations.includes(id);
    if (on===has) return;
    intent = {version:1, stations:on?[...intent.stations,id]:intent.stations.filter(key=>key!==id)};
    persistIntent();
  }
  function stop(id, forget=true) {
    const state = active.get(id);
    if (forget) remember(id,false);
    if (!state) return;
    active.delete(id);
    clearTimeout(state.timer);
    state.timer = null;
    state.controller.abort();
  }
  function startInternal(id) {
    if (active.has(id) || !stationFor(id) || active.size>=MAX_ENCODERS) return false;
    const state = {segments:[],seq:Date.now(),next:Date.now(),restarts:0,controller:new AbortController(),
      timer:null,working:false,timerStarted:Date.now(),heartbeat:Date.now(),run:0,
      consecutiveFailures:0,stallCount:0,encoderStalled:false,continuityErrors:0,continuityError:null,
      timestampAnomalies:0,lastAt:null,lastPublishedAt:null,lastValidation:null,lastErrorAt:null,
      retainedBytes:0,evictedSegments:0,startedAt:Date.now()};
    active.set(id,state);
    void tick(id,state);
    return true;
  }

  async function tick(id,state) {
    if (active.get(id)!==state || state.working) return;
    const token = ++state.run;
    state.working = true;
    state.heartbeat = Date.now();
    const {signal} = state.controller;
    let delay;
    try {
      const network = getNetwork();
      const station = structuredClone(network.stations.find(s => s.id === id && s.enabled));
      if (!station) { stop(id,false); return; }
      const now = Date.now();
      const at = Math.abs(now-state.next) < 500 ? state.next : now;
      if (state.lastAt != null && at <= state.lastAt) state.timestampAnomalies++;
      const slot = structuredClone(current(network,station,at));
      const seconds = Math.min(2, Math.max(.125, ((slot?.end ?? at+2000)-at)/1000));
      let master;
      try { master = await inventory(dataDir, renderer, station, slot?.episode); }
      catch { state.restarts++; state.consecutiveFailures++; } // Inventory failure must not interrupt the station break.
      if (signal.aborted) return;
      let bytes;
      if (master) {
        try {
          bytes = await encode(signal,master.file,null,(at-slot.start)/1000,seconds,master.audio);
        } catch {
          if (signal.aborted) return;
          state.restarts++;
          state.consecutiveFailures++;
        }
      }
      const source = bytes ? 'render' : 'fallback';
      if (!bytes) bytes = await encode(signal,null,await fallback(station),0,seconds,false);
      if (signal.aborted || active.get(id)!==state || token!==state.run) return;
      // Resolve the same program timestamp after the async inventory/encode.
      // A take, repin or source edit may have invalidated the in-flight bytes.
      const latest = getNetwork();
      const enabled = latest.stations.find(s => s.id === id && s.enabled);
      if (!enabled) { stop(id,false); return; }
      if (!isDeepStrictEqual(station,enabled) || !isDeepStrictEqual(slot,current(latest,enabled,at)) ||
          (source==='render' && renderer.file(master.id)!==master.file)) {
        delay = 50;
        return;
      }
      const segment = {seq:state.seq++, at, seconds, bytes, source,
        episodeId:source==='render' ? slot.episode.id : null, publishedAt:Date.now()};
      state.segments.push(segment);
      state.retainedBytes += bytes.length;
      while (state.segments.length > RETAIN_SEGMENTS ||
             (state.segments.length > 3 && state.retainedBytes > MAX_RETAIN_BYTES)) {
        const evicted = state.segments.shift();
        state.retainedBytes -= evicted.bytes.length;
        state.evictedSegments++;
      }
      state.published = performance.now();
      state.lastPublishedAt = segment.publishedAt;
      state.lastAt = at;
      state.consecutiveFailures = 0;
      state.encoderStalled = false;
      state.error = null;
      // Validate sequence, discontinuity, target duration, live window and PDT
      // continuity of the newly published window after every segment. A live
      // window cannot be 3x target duration until enough segment duration has
      // been published, so a slow start or encoder restart must not be flagged.
      const retainedSeconds = state.segments.reduce((sum, segment) => sum + segment.seconds, 0);
      const check = validatePlaylist(playlist(state.segments), state.lastValidation,
        {ignoreWindow: retainedSeconds + 1e-6 < 3 * TARGET_DURATION || Date.now() - state.startedAt < 8000});
      if (!check.ok) {
        state.continuityErrors++;
        state.continuityError = check.errors[0];
      } else {
        state.continuityError = null;
      }
      state.lastValidation = check;
      state.next = at + seconds*1000;
      delay = Math.max(50,state.next-Date.now());
    } catch {
      if (signal.aborted || active.get(id)!==state) return;
      state.error = 'Encoder unavailable. Check FFmpeg and canvas. Retrying…';
      state.restarts++;
      state.consecutiveFailures++;
      state.lastErrorAt = Date.now();
      delay = 3000;
    } finally {
      if (active.get(id)===state && state.run===token) {
        state.working = false;
        state.heartbeat = Date.now();
        if (!signal.aborted) {
          state.timer = setTimeout(()=>{ state.timer = null; void tick(id,state); }, delay ?? 3000);
          state.timer.unref?.();
          state.timerStarted = Date.now();
        }
      }
    }
  }

  // Supervisor: recover a dead timer, abort a hung encoder, and resume flagged
  // enabled stations after boot or after a slot frees up.
  function supervise() {
    try {
      for (const [id,state] of active) {
        if (!stationFor(id)) { stop(id,false); continue; }
        if (state.working) {
          if (Date.now()-state.heartbeat > STALL_MS) {
            state.restarts++;
            state.stallCount++;
            state.encoderStalled = true;
            state.lastErrorAt = Date.now();
            state.controller.abort();
            state.controller = new AbortController();
            // Invalidate the aborted tick before starting its replacement so its
            // finally block cannot clear the new tick's working flag or timer.
            state.run++;
            state.working = false;
            state.heartbeat = Date.now();
            state.error = 'Encoder stalled. Restarting…';
            void tick(id,state);
          }
        } else if (!state.timer) {
          state.restarts++;
          void tick(id,state);
        }
      }
      for (const id of intent.stations) {
        if (active.size>=MAX_ENCODERS) break;
        if (!active.has(id) && stationFor(id)) startInternal(id);
      }
    } catch { /* Keep the supervisor interval alive; retry on the next tick. */ }
  }
  const supervisor = setInterval(supervise,1000);
  supervisor.unref?.();
  for (const id of intent.stations) if (active.size<MAX_ENCODERS && stationFor(id)) startInternal(id);

  function stationRow(station) {
    const state = active.get(station.id), last = state?.segments.at(-1);
    const publicationAgeMs = last && state?.published != null ? Math.max(0, Math.floor(performance.now()-state.published)) : null;
    const stale = publicationAgeMs != null && publicationAgeMs > STALE_MS;
    const windowSeconds = state ? state.segments.reduce((sum, s) => sum + s.seconds, 0) : 0;
    const first = state?.segments[0];
    return {
      stationId:station.id,name:station.name,enabled:true,running:!!state,
      source:last?.source,episodeId:last?.episodeId,publicationAgeMs,stale,
      restarts:state?.restarts ?? 0,autoStart:intent.stations.includes(station.id),supervisor:true,
      error:state?.error || (stale ? 'Playlist update overdue. Check encoder load.' : state?.error ?? null),
      sequence:last?.seq,segmentAt:last?.at,
      // Health and continuity metrics.
      lastSegmentAt:last?.at ?? null,lastPublishedAt:state?.lastPublishedAt ?? null,
      lastSegmentBytes:last?.bytes.length ?? null,lastSegmentDuration:last?.seconds ?? null,
      lastSegmentSource:last?.source ?? null,lastSegmentEpisodeId:last?.episodeId ?? null,
      consecutiveFailures:state?.consecutiveFailures ?? 0,stallCount:state?.stallCount ?? 0,
      encoderStalled:!!state?.encoderStalled,
      continuityErrors:state?.continuityErrors ?? 0,continuityError:state?.continuityError ?? null,
      continuityOk:state?.lastValidation ? state.lastValidation.ok : null,
      timestampAnomalies:state?.timestampAnomalies ?? 0,
      discontinuitySequence:first?.seq ?? null,
      segmentsRetained:state?.segments.length ?? 0,retainedBytes:state?.retainedBytes ?? 0,
      evictedSegments:state?.evictedSegments ?? 0,windowSeconds:Number(windowSeconds.toFixed(3)),
      targetDuration:TARGET_DURATION,lastErrorAt:state?.lastErrorAt ?? null,startedAt:state?.startedAt ?? null,
      playlist:last ? `/api/hls/${station.id}/index.m3u8` : null,
    };
  }

  function status() {
    const network = getNetwork();
    const stations = network.stations.filter(s=>s.enabled).map(stationRow);
    const disabledStations = network.stations.filter(s=>!s.enabled).map(({id,name}) => ({
      stationId:id,name,enabled:false,running:false,autoStart:intent.stations.includes(id),supervisor:true,
    }));
    const activeRows = stations.filter(row=>row.running);
    return {
      stations,
      disabledStations,
      summary: {
        enabledStations:stations.length,disabledStations:disabledStations.length,
        runningStations:activeRows.length,maxEncoders:MAX_ENCODERS,
        availableEncoders:Math.max(0,MAX_ENCODERS-activeRows.length),activeEncoders:active.size,
        retainedSegments:activeRows.reduce((sum,row)=>sum+row.segmentsRetained,0),
        retainedBytes:activeRows.reduce((sum,row)=>sum+row.retainedBytes,0),
        staleStations:activeRows.filter(row=>row.stale).length,
        stalledStations:activeRows.filter(row=>row.encoderStalled).length,
        totalRestarts:activeRows.reduce((sum,row)=>sum+row.restarts,0),
        continuityErrors:activeRows.reduce((sum,row)=>sum+row.continuityErrors,0),
      },
      limits:{maxEncoders:MAX_ENCODERS,retainSegments:RETAIN_SEGMENTS,maxRetainBytes:MAX_RETAIN_BYTES,
        targetDuration:TARGET_DURATION,staleMs:STALE_MS,stallMs:STALL_MS},
      timestamp:Date.now(),
    };
  }

  const handler = async (req,res,url,body,operator)=>{
    const path = url.pathname;
    if (!path.startsWith('/api/hls/')) return false;
    function send(code,data,type='application/json') {
      res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(type==='application/json'?JSON.stringify(data):data);
      return true;
    }
    if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress) ||
        req.headers?.forwarded || req.headers?.['x-forwarded-for']) return send(403,{error:'Loopback only'});
    if (req.method==='POST' && ['/api/hls/start','/api/hls/stop'].includes(path)) {
      if (!operator) return send(403,{error:'Operator required'});
      const id = body?.stationId;
      if (typeof id!=='string' || Object.keys(body).length!==1 || url.search) return send(400,{error:'Expected stationId only'});
      if (path.endsWith('/stop')) stop(id);
      else if (!stationFor(id)) return send(404,{error:'Unknown or disabled station'});
      else {
        if (!active.has(id) && !startInternal(id)) return send(409,{error:'Stop a station first (two encoder limit)'});
        remember(id,true);
      }
      return send(200,status());
    }
    if (req.method!=='GET') return send(405,{error:'Method not allowed'});
    if (path==='/api/hls/status') return send(200,status());
    if (path==='/api/hls/health') {
      const snapshot = status();
      const {summary} = snapshot;
      const ok = summary.staleStations===0 && summary.stalledStations===0 && summary.continuityErrors===0;
      return send(200,{ok,...snapshot});
    }
    const match = /^\/api\/hls\/([a-zA-Z0-9_-]{1,96})\/(index\.m3u8|\d+\.ts)$/.exec(path);
    const segments = match && stationFor(match[1]) && active.get(match[1])?.segments;
    if (segments?.length) {
      if (match[2]==='index.m3u8') return send(200,playlist(segments),'application/vnd.apple.mpegurl');
      const segment = segments.find(s=>`${s.seq}.ts`===match[2]);
      if (segment) return send(200,segment.bytes,'video/mp2t');
    }
    return send(404,{error:'HLS media unavailable'});
  };
  // Close clears timers/encoders without forgetting saved start intent.
  handler.close = () => {
    clearInterval(supervisor);
    for (const id of [...active.keys()]) stop(id,false);
  };
  return handler;
}
