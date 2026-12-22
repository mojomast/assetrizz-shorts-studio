import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,appendFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {setTimeout as sleep} from 'node:timers/promises';
import {createRenderer} from '../server/render.mjs';
import {createHls, playlist} from '../server/hls.mjs';
import {seed} from '../lib/network.mjs';
import {pilots} from '../lib/pilots.mjs';

function client(handler) {
  return async (path,body,operator=false,remoteAddress='127.0.0.1')=>{
    const result = {};
    await handler({socket:{remoteAddress},method:body?'POST':'GET'}, {
      writeHead(code,headers){Object.assign(result,{code,headers});},
      end(data){result.data = result.headers['Content-Type']==='application/json'?JSON.parse(data):data;}
    }, new URL('/api/hls/'+path,'http://localhost'),body,operator);
    return result;
  };
}

const target = {stationId:'ch1'};
test('live playlist keeps at least three target durations when boundary segments are short',()=>{
  const segments = Array.from({length:14},(_,seq)=>({seq,at:1700000000000+seq*125,seconds:seq<4?2:.125}));
  const text = playlist(segments);
  const durations = [...text.matchAll(/#EXTINF:([\d.]+),/g)].map(m=>Number(m[1]));
  assert.ok(durations.length>8,'extends beyond the normal eight entries');
  assert.ok(durations.reduce((a,b)=>a+b,0)>=6,'at least 3× the 2 s target duration');
  const first = Number(text.match(/#EXT-X-MEDIA-SEQUENCE:(\d+)/)[1]);
  assert.equal(first,segments.length-durations.length);
  assert.match(text,new RegExp(`#EXT-X-MEDIA-SEQUENCE:${first}`));
  const normal = playlist(Array.from({length:12},(_,seq)=>({seq,at:1700000000000+seq*2000,seconds:2})));
  assert.equal([...normal.matchAll(/#EXTINF:/g)].length,8,'normal segments keep the concise eight-entry window');
});

test('local reads only; operator controls accept only an enabled station',async()=>{
  const network = seed(pilots);
  const call = client(createHls('.',()=>network,{}));
  assert.equal((await call('status',null,false,'192.0.2.2')).code,403);
  assert.equal((await call('status')).data.stations[0].running,false);
  for (const action of ['start','stop']) assert.equal((await call(action,target)).code,403);
  assert.equal((await call('start',{...target,destination:'https://example.invalid'},true)).code,400);
  assert.equal((await call('start',{stationId:'../renders'},true)).code,404);
  assert.equal((await call('ch1/1.ts',target,true)).code,405);
  assert.equal((await call('ch1/%2fnetwork.json')).code,404);
});

async function until(check) {
  const end = Date.now()+12000;
  while (Date.now()<end) {
    const result = await check();
    if (result) return result;
    await sleep(100);
  }
  assert.fail('Timed out waiting for media');
}

const available = ['ffmpeg','ffprobe'].every(bin=>spawnSync(bin,['-version'],{timeout:3000}).status===0)
  && await import('@napi-rs/canvas').then(()=>true,()=>false);
test('watchdog retries a failed encoder against the live clock', {timeout:18000,skip:!available}, async t=>{
  const dir = mkdtempSync(join(tmpdir(),'hls-watch-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const network = seed(pilots);
  const call = client(createHls(dir,()=>network,{list:()=>[]}));
  const status = async()=> (await call('status')).data.stations[0];
  t.after(()=>call('stop',target,true));
  const path = process.env.PATH;
  try {
    process.env.PATH = '/nonexistent';
    await call('start',target,true);
    await until(async()=> (await status()).error);
  } finally {
    process.env.PATH = path;
  }
  await until(async()=> (await status()).playlist);
  const recovered = await status();
  assert.equal(recovered.source,'fallback');
  assert.ok(recovered.restarts>=1);
  assert.equal(recovered.error,null);
  assert.equal(recovered.stale,false);
  const late = performance.now()+3100;
  const clock = t.mock.method(performance,'now',()=>late);
  const stalled = await status();
  assert.ok(stalled.publicationAgeMs>=3100);
  assert.equal(stalled.stale,true);
  assert.match(stalled.error,/overdue/);
  assert.equal((await call(`ch1/${stalled.sequence}.ts`)).code,200);
  clock.mock.restore();
  const next = await until(async()=>{
    const row = await status();
    return row.sequence>stalled.sequence && row;
  });
  assert.equal(next.stale,false);
  assert.equal(next.error,null);
});

test('real scheduled MP4 → fallback on verification failure → stop', {timeout:30000,skip:!available}, async t=>{
  const dir = mkdtempSync(join(tmpdir(),'hls-'));
  const network = seed(pilots);
  const station = network.stations[0];
  const episode = network.episodes.find(e=>e.id===station.playlist[0]);
  episode.lines = [{...episode.lines[0],duration:1}];
  const renderer = createRenderer(dir);
  const call = client(createHls(dir,()=>network,renderer));
  const job = renderer.submit(episode,station);
  t.after(async()=>{
    await call('stop',target,true);
    renderer.cancel(job.id);
    rmSync(dir,{recursive:true,force:true});
  });
  const file = await until(()=>renderer.file(job.id));
  station.start = Date.now();
  await call('start',target,true);
  async function segment(source) {
    const status = await until(async()=>{
      const row = (await call('status')).data.stations[0];
      assert.ifError(row.error);
      return row.source===source && row;
    });
    const index = await call('ch1/index.m3u8');
    assert.match(index.data,/^#EXTM3U/);
    assert.ok(index.data.includes(`${status.sequence}.ts`));
    const path = `ch1/${status.sequence}.ts`;
    const ts = await call(path);
    assert.equal(ts.headers['Content-Type'],'video/mp2t');
    const probe = spawnSync('ffprobe',['-v','error','-show_entries','stream=codec_name','-of','json','pipe:0'],
      {input:ts.data,timeout:3000});
    assert.equal(probe.status,0);
    assert.deepEqual(JSON.parse(probe.stdout).streams.map(s=>s.codec_name),['h264','aac']);
    return path;
  }
  const first = await segment('render');
  appendFileSync(file,'invalid');
  assert.notEqual(await segment('fallback'),first);
  assert.match((await call('ch1/index.m3u8')).data,/#EXT-X-DISCONTINUITY\n/);
  await call('stop',target,true);
  assert.equal((await call(first)).code,404);
  assert.equal((await call('ch1/index.m3u8')).code,404);
});

test('started playout intent survives a restart and stop clears it', {timeout:12000,skip:!available}, async t=>{
  const dir = mkdtempSync(join(tmpdir(),'hls-resume-'));
  const network = seed(pilots);
  const first = client(createHls(dir,()=>network,{list:()=>[]}));
  let secondCall;
  const path = process.env.PATH;
  t.after(async()=>{
    process.env.PATH = path;
    await first('stop',target,true);
    if (secondCall) await secondCall('stop',target,true);
    rmSync(dir,{recursive:true,force:true});
  });
  process.env.PATH = '/nonexistent';
  const started = await first('start',target,true);
  assert.equal(started.code,200);
  assert.equal(started.data.stations[0].autoStart,true);
  const saved = JSON.parse(readFileSync(join(dir,'hls.json'),'utf8'));
  assert.deepEqual(saved,{version:1,stations:['ch1']});
  // A fresh server process opens the same DATA_DIR and resumes without any POST.
  secondCall = client(createHls(dir,()=>network,{list:()=>[]}));
  const resumed = await until(async()=>{
    const row = (await secondCall('status')).data.stations[0];
    return row.restarts>=1 && row;
  });
  assert.equal(resumed.running,true);
  assert.equal(resumed.autoStart,true);
  assert.equal(resumed.supervisor,true);
  await secondCall('stop',target,true);
  assert.deepEqual(JSON.parse(readFileSync(join(dir,'hls.json'),'utf8')),{version:1,stations:[]});
  assert.equal((await secondCall('status')).data.stations[0].running,false);
});
