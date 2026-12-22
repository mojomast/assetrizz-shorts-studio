import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { makeRigLibrary } from './fixtures/rig.mjs';
import {generateMotion} from '../lib/motions.mjs';
import {execFileSync} from 'node:child_process';

// Track the fixture's pink glove, so camera drift or moving captions cannot pass as a wave.
async function glove(png) {
  const { createCanvas, loadImage } = await import('@napi-rs/canvas');
  const image = await loadImage(png);
  const ctx = createCanvas(image.width, image.height).getContext('2d');
  ctx.drawImage(image, 0, 0);
  const { data, width } = ctx.getImageData(0, 0, image.width / 2, image.height);
  let count = 0, sumY = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] > 240 && data[i + 1] < 40 && data[i + 2] > 200) {
      count++;
      sumY += Math.floor(i / 4 / width);
    }
  }
  return { count, y: sumY / count };
}

test('headless PNG renders the local rig and animates its baked wave', async t => {
  try { await import('@napi-rs/canvas'); } catch { return t.skip('optional canvas unavailable'); }
  const dir = await mkdtemp(join(tmpdir(), 'rig-media-'));
  const previous = process.env.ASSETRIZZ_ROOT;
  t.after(async () => {
    if (previous === undefined) delete process.env.ASSETRIZZ_ROOT;
    else process.env.ASSETRIZZ_ROOT = previous;
    await rm(dir, { recursive: true, force: true });
  });
  await makeRigLibrary(dir);
  process.env.ASSETRIZZ_ROOT = dir;
  const { frame } = await import('../server/render.mjs');
  const station = { id: 'local', name: 'Local', number: 8, logo: 'L', accent: '#44aaff' };
  const line = { speaker: 0, text: 'Hello!', duration: 2, shot: 'wide', clips: ['wave', 'auto'] };
  const episode = { id: 'test', title: 'Test', kind: 'talk', cast: ['Dial', 'Sam'],
    rigs: [{ base: 'fixture' }, null], lines: [line] };
  const start = await glove(await frame(episode, station, 0));
  const peak = await glove(await frame(episode, station, 0.5));
  const fallback = await glove(await frame({ ...episode, rigs: [null, null] }, station, 0.5));
  assert.ok(start.count > 200 && peak.count > 200, 'both frames should show the fixture glove');
  assert.ok(fallback.count < 20, 'the procedural cast should lack the glove');
  assert.ok(start.y - peak.y > 20, `expected a raised glove, got ${start.y} → ${peak.y}`);
  const custom=generateMotion({id:'custom',name:'Cheer',gesture:'celebrate',duration:2});
  episode.motions=[custom];
  line.clips[0]=custom.id;
  // Sample mid-lift: the glove is hidden behind the desk at rest.
  const rest=await glove(await frame(episode,station,.5));
  const raised=await glove(await frame(episode,station,.72));
  assert.ok(rest.count>100&&raised.count>100&&rest.y-raised.y>30,'generated motion raises a real articulated glove');
  if(process.env.TV_VERIFY_EXPORT==='1'){
    const {renderMp4}=await import('../server/render.mjs');
    const file=join(dir,'custom.mp4');
    await renderMp4(episode,station,file,undefined,{end:1});
    const extract=t=>glove(execFileSync('ffmpeg',['-loglevel','error','-ss',String(t),'-i',file,'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1'],{maxBuffer:5000000}));
    const a=await extract(.5),b=await extract(.72);
    assert.ok(a.count>100&&b.count>100&&a.y-b.y>30,JSON.stringify({a,b,rest,raised}));
  }
  await assert.rejects(frame({...episode,rigs:[{base:'absent'},null]},station,0),/preflight/);
});
