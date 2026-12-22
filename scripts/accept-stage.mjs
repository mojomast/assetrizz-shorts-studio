import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { dizzy } from '../lib/dizzy.mjs';
import { loadPlaywright } from './playwright-module.mjs';

const { chromium } = await loadPlaywright();
const root = resolve(process.env.ASSETRIZZ_ROOT || 'data/real-rigs');
const ids = JSON.parse(await readFile(join(root,'selection.json'),'utf8'));
const episodes = dizzy(ids);
const host = '127.0.0.1';
async function port() {
  const probe = createServer().listen(0,host);
  await once(probe,'listening');
  const number = probe.address().port;
  probe.close();
  await once(probe,'close');
  return number;
}
const [PORT,VIEWER_PORT] = await Promise.all([port(),port()]);
const editor = `http://${host}:${PORT}`, viewer = `http://${host}:${VIEWER_PORT}`;
const dir = await mkdtemp(join(tmpdir(),'accept-stage-'));
let server, stopped, browser, page;
try {
  server = spawn(process.execPath,['server.mjs'],{
    env:{DATA_DIR:dir,ASSETRIZZ_ROOT:root,ASSETRIZZ_SHA:'',PORT,VIEWER_PORT,HOSTS:host,TV_AGENT_PORT:''},
    stdio:['ignore','pipe','inherit']
  });
  stopped = once(server,'exit');
  process.on('exit',()=>server.kill());
  let ready = false;
  server.stdout.on('data',chunk=>{ if(String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for(let i=0; !ready && server.exitCode===null && i<600; i++) await delay(50);
  assert(ready,'Disposable server failed to start');
  browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--disable-dev-shm-usage','--no-sandbox'],timeout:30000});
  page = await browser.newPage({viewport:{width:1500,height:990},serviceWorkers:'block',acceptDownloads:false});
  page.setDefaultTimeout(30000);
  page.on('crash',()=>console.error('Renderer crashed'));
  const issues = [];
  function issue(message) { issues.push(message); console.error(message); }
  page.on('pageerror',err=>issue(err.stack));
  page.on('response',res=>{ if(res.status()>=400) issue(`${res.status()} ${res.url()}`); });
  await page.route('**/*',route=>{
    const req = route.request(), {origin,pathname} = new URL(req.url());
    const read = req.method()==='GET' && !pathname.startsWith('/api/voice');
    const save = origin===editor && ['/api/tv','/api/tv/library','/api/tv/harvest'].includes(pathname) && req.method()==='POST';
    if([editor,viewer].includes(origin) && (read || save)) return route.continue();
    issue(`Blocked ${req.method()} ${req.url()}`);
    return route.abort();
  });
  // Count actual body draws on visible canvases, excluding texture preparation.
  await page.addInitScript(()=>{
    window.bodies = {};
    const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
    proto.drawImage = function(image,...args) {
      const result = draw.call(this,image,...args);
      if(this.canvas.isConnected && image.src) {
        const id = image.src.match(/characters\/(rigchar_[^/]+)\/body\.webp$/)?.[1];
        if(id) bodies[id] = (bodies[id] || 0)+1;
      }
      return result;
    };
  });
  const $ = selector=>page.locator(selector);
  const click = selector=>$(selector).click();
  const button = name=>page.getByRole('button',{name,exact:true}).click();
  const fill = async (selector,value)=>{ await $(selector).fill(value); await $(selector).blur(); };
  const screenshot = name=>page.screenshot({path:`docs/screenshots/${name}.jpg`,quality:92});
  const network = async ()=> (await page.request.get(editor+'/api/tv')).json();
  const title = 'Lantern Bay • Cast rehearsal';
  await page.goto(editor+'/stage.html');
  await $('main:not([inert])').waitFor();
  page.once('dialog',dialog=>dialog.accept(title));
  await click('#create');
  const cast = $('#cast button');
  for(const [i,id] of ids.entries()) {
    console.log('Casting',id);
    if(i>=2) await click('#addActor');
    await cast.nth(i).click();
    await fill('#name',episodes[0].cast[i]);
    await fill('#rig',id);
    await fill('#x',String(115+210*i));
  }
  await $('#clip').selectOption('wave');
  await $('#location').selectOption('restaurant');
  await $('#kind').selectOption('lamp');
  await click('#addProp');
  await fill('#name','Harbor light');
  await click('#undo');
  assert.notEqual(await $('#name').inputValue(),'Harbor light');
  await click('#redo');
  await cast.last().click();
  await click('#addLine');
  await fill('#text','Everyone ready for lunch?');
  await click('#key');
  await fill('#x','1100');
  await click('#newScene');
  await click('#save');
  await $('#status').filter({hasText:'Stage saved'}).waitFor();
  await page.reload();
  await cast.nth(5).waitFor();
  const draft = (await network()).episodes.find(e=>e.title===title);
  assert.deepEqual(draft.stage.actors.map(a=>a.rig.base),ids);
  assert.equal(draft.stage.scenes.length,2);
  assert.equal(draft.stage.scenes[0].placements[5].path[0].x,1100);
  assert.equal(draft.lines[1].actorId,draft.stage.actors[5].id);
  assert.equal(draft.lines[0].performances[draft.stage.actors[5].id],'wave');
  console.log('Stage round trip passed');

  await click('#library');
  await $('#cards .card').first().waitFor();
  for(const type of ['character','scene','camera','episode','prop']) {
    await click('#capture');
    await $('#panel select').first().selectOption(type);
    await button('Create draft');
    await page.getByLabel('Tags · comma separated').fill(`rehearsal, ${type==='prop'?'pier':'cast'}`);
    await button('Save draft');
    await button('Publish');
    await $('#panel').getByText('Apply to episode').waitFor();
    await click('#close');
  }
  // "harbor light" disambiguates the captured prop from the starter "Pier festival at dusk" pack.
  await $('#search').fill('pier harbor light');
  assert.equal(await $('.card').count(),1);
  await click('article [aria-label^="Favorite"]');
  await $('article .gold').waitFor();
  await click('#stars');
  await click('.card');
  await button('Apply to episode');
  await $('#panel select').selectOption({index:1});
  await button('Apply & save episode');
  await $('#notice').filter({hasText:'Saved'}).waitFor();
  await page.reload();
  await click('article:has(.gold) .card');
  await $('#panel').getByText(`Pinned in: ${title}`).waitFor();
  await click('#close');
  const state = await network(), saved = state.episodes.find(e=>e.id===draft.id);
  assert.equal(saved.stage.scenes[1].props[0].label,'Harbor light');
  assert.equal(saved.resources[0].version,'1.0.0');
  await page.waitForFunction(ids=>ids.every(id=>bodies[id]),ids);
  await screenshot('library');
  await click('#harvest');
  await $('#panel').getByText('Episode harvest').waitFor();
  await click('#close');
  console.log('Library round trip passed');

  const station = {id:'lantern',name:'Lantern Bay',number:'92',logo:'LB',accent:'#72f2cc',enabled:true,start:Date.now(),playlist:episodes.map(e=>e.id)};
  const response = await page.request.post(editor+'/api/tv',{data:{revision:state.revision,operations:[
    ...episodes.map(episode=>({type:'episode.save',episode})),{type:'station.save',station}
  ]}});
  if(!response.ok()) throw Error(await response.text());
  await page.goto(editor+'/stage.html?episodeId='+episodes[0].id);
  await $('#lines button').filter({hasText:'Doors open!'}).click();
  await click('#play');
  await page.waitForFunction(ids=>ids.every(id=>bodies[id]>=2),ids.slice(0,5));
  await click('#play');
  await $('#lines button').filter({hasText:'One lifetime.'}).click();
  await $('#props button').filter({hasText:'Cup'}).click();
  await screenshot('stage');
  console.log('Dizzy stage draws',await page.evaluate(()=>bodies));
  await page.goto(viewer+'/');
  const tune = $('.tune').filter({hasText:`${station.number} · ${station.name}`});
  await tune.click();
  await $('#title').filter({hasText:episodes[0].title}).waitFor();
  await click('#gridGuide summary');
  await $('.eg-cell[aria-current="true"]').filter({hasText:episodes[0].title}).first().waitFor();
  await click('.eg-forward');
  await click('.eg-forward');
  await $('.eg-cell').filter({hasText:episodes[1].title}).first().click();
  await $('#eg-title').filter({hasText:episodes[1].title}).waitFor();
  await page.waitForFunction(ids=>ids.some(id=>bodies[id]>=5),ids);
  console.log('Guide and live playback passed',await page.evaluate(()=>bodies));
  assert.deepEqual(issues,[]);
} catch(error) {
  if(page) console.error(await page.evaluate(()=>[location.pathname,window.bodies,...Array.from(document.querySelectorAll('#status,#notice,#error'),el=>el.textContent)]).catch(e=>e.message));
  throw error;
} finally {
  server?.kill();
  await stopped;
  await browser?.close();
  await rm(dir,{recursive:true,force:true});
}
