// Disposable stock casting + chat workflow. Requires a local AssetRizz snapshot.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {mkdtemp,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {loadPlaywright} from './playwright-module.mjs';

const {chromium}=await loadPlaywright(process.env.PLAYWRIGHT_MODULE || resolve('data/verify/node_modules/playwright-core/index.mjs'));
const dir=await mkdtemp(join(tmpdir(),'cast-review-'));
const listener=createServer().listen(0,'127.0.0.1');
await once(listener,'listening');
const port=listener.address().port;
await new Promise(done=>listener.close(done));
const base=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,PORT:String(port),DATA_DIR:dir,ASSETRIZZ_ROOT:resolve(process.env.ASSETRIZZ_ROOT || 'data/real-rigs')},stdio:'ignore'});
let browser;
try {
  for (let i=0;i<100;i++) {
    if (await fetch(base+'/api/creative/status').then(r=>r.ok).catch(()=>false)) break;
    await delay(100);
  }
  const request=async (path,body,code)=>{
    const res=await fetch(base+path,body ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}:{});
    const data=await res.json();
    assert.equal(res.status,code??200,data.error);
    return data;
  };
  const created=await request('/api/creative/projects',{mode:'quick',provider:{kind:'mock'},brief:'A 12 second mystery with two scenes and two characters wearing hats and glasses in a library.'},201);
  const path='/api/creative/projects/'+created.id;
  let p;
  for(let i=0;i<120;i++) {
    p=await request(path);
    if(p.status==='completed')break;
    await delay(250);
  }
  assert.equal(p.status,'completed');
  assert.ok(p.episode.rigs.some(Boolean));
  assert.ok(p.episode.rigs.every(r=>!r?.parts&&!r?.accessories&&!r?.clothing));
  const speaking = p.episode.lines.find(l=>l.actorId);
  const denied = await request(path+'/scene-cast',{action:'leave',actorId:speaking.actorId,sceneId:speaking.sceneId,episodeRevision:p.episodeRevision},422);
  assert.match(denied.error,/speaks/);
  await request(path+'/messages/clear',{lastMessageId:'older-message'},409);
  assert.deepEqual((await request(path)).messages,p.messages);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await page.goto(base+'/create.html?project='+p.id);
  await page.click('#sceneCastBtn');
  await page.waitForSelector('.stockChoices button');
  await page.waitForFunction(()=>document.querySelector('.stockChoices img')?.naturalWidth>0,null,{timeout:8000});
  if(process.env.CAST_SCREENSHOT) await page.screenshot({path:process.env.CAST_SCREENSHOT});
  await page.click('[data-add]');
  await page.fill('[name=actorName]','June');
  await page.locator('.stockChoices button').first().click();
  async function save(button) {
    const response=page.waitForResponse(r=>r.url().endsWith('/scene-cast'),{timeout:8000});
    await button.click();
    const data=await (await response).json();
    assert.ok(data.project,data.error);
    return data;
  }
  const submit=page.locator('.sceneCast [type=submit]');
  const result=await save(submit);
  const saved=result.project;
  const scene=saved.episode.stage.scenes[0];
  assert.ok(scene.placements.some(a=>a.actorId===result.actorId));
  assert.deepEqual(saved.episode.stage.scenes.slice(1),p.episode.stage.scenes.slice(1));
  await request(path+'/scene-cast',{action:'leave',actorId:result.actorId,sceneId:scene.id,episodeRevision:p.episodeRevision},409);
  await page.fill('[name=actorName]','Robin');
  await page.locator('.stockChoices button').nth(1).click();
  const changed=await save(submit);
  assert.equal(changed.project.episode.cast.at(-1),'Robin');
  assert.notEqual(changed.project.episode.rigs.at(-1).base,saved.episode.rigs.at(-1).base);
  const removed=await save(page.getByRole('button',{name:'Remove Robin from this scene'}));
  assert.ok(!removed.project.episode.stage.scenes[0].placements.some(a=>a.actorId===result.actorId));
  await save(page.getByRole('button',{name:'Add Robin to this scene'}));
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.locator('dialog.sceneCast').evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  await page.click('[data-done]');
  assert.ok(await page.isVisible('#sceneCastBtn'));
  const before=await request(path);
  await page.fill('#composerInput','An unsent thought');
  await page.click('#clearDirectorChat');
  await page.waitForFunction(()=>!document.getElementById('composerInput').value);
  const cleared=await request(path);
  assert.deepEqual(cleared.messages,[]);
  assert.deepEqual(cleared.episode,before.episode);
  assert.deepEqual(cleared.versions,before.versions);
  const undo=await request(path+'/undo',{});
  assert.deepEqual(undo.project.episode,removed.project.episode);
  assert.deepEqual(errors,[]);
  console.log('PASS stock-only production, scene membership, rename, recast, stale rejection, mobile layout, clear chat and undo');
} finally {
  await browser?.close();
  if(server.exitCode===null){server.kill();await once(server,'exit');}
  await rm(dir,{recursive:true,force:true});
}
