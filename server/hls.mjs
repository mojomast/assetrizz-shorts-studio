import {execFile} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {isDeepStrictEqual, promisify} from 'node:util';
import {current} from '../lib/schedule.mjs';
import {broadcastable} from '../lib/editorial.mjs';
import {drawFrame} from '../public/core/tv-frame.mjs';

const run = promisify(execFile);
const slate = {title:'RizzTV • Station break', kind:'talk', cast:['RizzTV','Studio'],
  lines:[{speaker:0, text:'Stay tuned. More programming coming up.', shot:'wide', duration:4}]};

async function fallback(station) {
  const {createCanvas, Path2D} = await import('@napi-rs/canvas');
  globalThis.Path2D ??= Path2D;
  const canvas = createCanvas(640,360);
  drawFrame(canvas.getContext('2d'), slate, station, 1);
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
      if (renderer.file(job.id) !== base+'.mp4') continue;
      const saved = JSON.parse(await readFile(base+'.json', 'utf8'));
      if (isDeepStrictEqual(saved.episode,episode) && ['id','name','logo','number','accent'].every(k => saved.station[k] === station[k])) {
        return renderer.file(job.id) === base+'.mp4' ? base+'.mp4' : null;
      }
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
  if (!stdout.length || stdout.length % 188) throw new Error('Incomplete segment');
  return stdout;
}

export function playlist(segments) {
  // RFC 8216 §6.2.2: a live playlist must expose at least 3× target duration
  // (6 s here). Normally keep the latest 8 segments, extending back toward the
  // retained 18 when short boundary segments would leave a sub-6 s window.
  let start = Math.max(0, segments.length - 8);
  let live = segments.slice(start);
  let total = live.reduce((sum, s) => sum + s.seconds, 0);
  while (start > 0 && total < 6) {
    start--;
    live = segments.slice(start);
    total += segments[start].seconds;
  }
  const first = live[0].seq;
  return ['#EXTM3U','#EXT-X-VERSION:3','#EXT-X-TARGETDURATION:2',`#EXT-X-MEDIA-SEQUENCE:${first}`,
    `#EXT-X-DISCONTINUITY-SEQUENCE:${first}`, '#EXT-X-INDEPENDENT-SEGMENTS',
    live.map(s => `#EXT-X-PROGRAM-DATE-TIME:${new Date(s.at).toISOString()}\n#EXTINF:${s.seconds.toFixed(3)},\n${s.seq}.ts`)
      .join('\n#EXT-X-DISCONTINUITY\n'),''].join('\n');
}

export function createHls(dataDir,getNetwork,renderer) {
  const active = new Map();
  const MAX_ENCODERS = 2;
  const STALL_MS = 12000;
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
      writeFileSync(intentFile+'.tmp',JSON.stringify(intent),{mode:0o600,flush:true});
      renameSync(intentFile+'.tmp',intentFile);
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
      timer:null,working:false,timerStarted:Date.now(),heartbeat:Date.now()};
    active.set(id,state);
    void tick(id,state);
    return true;
  }

  async function tick(id,state) {
    if (active.get(id)!==state || state.working) return;
    state.working = true;
    state.heartbeat = Date.now();
    const {signal} = state.controller;
    let delay;
    try {
      const station = stationFor(id);
      if (!station) { stop(id,false); return; }
      const now = Date.now();
      const at = Math.abs(now-state.next) < 500 ? state.next : now;
      const slot = current(getNetwork(),station,at);
      const seconds = Math.min(2, Math.max(.125, ((slot?.end ?? at+2000)-at)/1000));
      let file;
      try { file = await inventory(dataDir, renderer, station, slot?.episode); }
      catch { state.restarts++; } // Inventory failure must not interrupt the station break.
      if (signal.aborted) return;
      let bytes;
      if (file) {
        try {
          bytes = await encode(signal,file,null,(at-slot.start)/1000,seconds,slot.episode.lines.some(l=>l.audio));
        } catch {
          if (signal.aborted) return;
          state.restarts++;
        }
      }
      const source = bytes ? 'render' : 'fallback';
      if (!bytes) bytes = await encode(signal,null,await fallback(station),0,seconds,false);
      if (signal.aborted) return;
      if (!stationFor(id)) { stop(id,false); return; }
      state.segments.push({seq:state.seq++, at, seconds, bytes, source, episodeId:file && source==='render' ? slot.episode.id : null});
      if (state.segments.length > 18) state.segments.shift();
      state.published = performance.now();
      state.error = null;
      state.next = at + seconds*1000;
      delay = Math.max(50,state.next-Date.now());
    } catch {
      if (signal.aborted || active.get(id)!==state) return;
      state.error = 'Encoder unavailable. Check FFmpeg and canvas. Retrying…';
      state.restarts++;
      delay = 3000;
    } finally {
      if (active.get(id)===state) {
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
    for (const [id,state] of active) {
      if (!stationFor(id)) { stop(id,false); continue; }
      if (state.working) {
        if (Date.now()-state.heartbeat > STALL_MS) {
          state.restarts++;
          state.controller.abort();
          state.controller = new AbortController();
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
  }
  const supervisor = setInterval(supervise,1000);
  supervisor.unref?.();
  for (const id of intent.stations) if (active.size<MAX_ENCODERS && stationFor(id)) startInternal(id);

  function status() {
    return {stations:getNetwork().stations.filter(s=>s.enabled).map(({id,name})=>{
      const state = active.get(id), last = state?.segments.at(-1);
      const publicationAgeMs = last && Math.floor(performance.now()-state.published);
      const stale = publicationAgeMs > 3000; // 1.5 × target duration (RFC 8216 §6.2.1)
      return {stationId:id,name,running:!!state,source:last?.source,episodeId:last?.episodeId,
        publicationAgeMs, stale, restarts:state?.restarts,
        autoStart:intent.stations.includes(id), supervisor:true,
        error:state?.error || (stale ? 'Playlist update overdue. Check encoder load.' : state?.error),
        sequence:last?.seq, segmentAt:last?.at,
        playlist:last ? `/api/hls/${id}/index.m3u8` : null};
    })};
  }

  return async (req,res,url,body,operator)=>{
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
    const match = /^\/api\/hls\/([a-zA-Z0-9_-]{1,96})\/(index\.m3u8|\d+\.ts)$/.exec(path);
    const segments = match && stationFor(match[1]) && active.get(match[1])?.segments;
    if (segments?.length) {
      if (match[2]==='index.m3u8') return send(200,playlist(segments),'application/vnd.apple.mpegurl');
      const segment = segments.find(s=>`${s.seq}.ts`===match[2]);
      if (segment) return send(200,segment.bytes,'video/mp2t');
    }
    return send(404,{error:'HLS media unavailable'});
  };
}
