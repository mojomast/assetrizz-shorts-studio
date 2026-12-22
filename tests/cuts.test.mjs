import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createNetwork } from '../server/network.mjs';
import { current } from '../lib/schedule.mjs';
import { episodeHash, renderSnapshotMatches } from '../lib/render-source.mjs';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'tv-cuts-'));
  let route;
  function restart() {
    route?.close();
    route = createNetwork(dir, {
      send(res, status, data) { Object.assign(res, { status, data }); },
      readBody: async req => req.body,
    });
  }
  t.after(() => { route?.close(); rmSync(dir, { recursive: true, force: true }); });
  restart();
  async function request(path = '', body, expected = 200, viewer = false) {
    const res = {};
    await route({ method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body },
      res, new URL('/api/tv' + path, 'http://localhost'), viewer);
    assert.equal(res.status, expected, path + ': ' + (res.data?.error ?? res.status));
    return JSON.parse(JSON.stringify(res.data));
  }
  return { request, restart, file: join(dir, 'network.json') };
}

test('one-time and weekly slots can run independent versions after republish and restart', async t => {
  const {request, restart} = fixture(t);
  const initial = await request();
  const episodeId = 'two-cuts';
  const episode = {...initial.episodes[0],id:episodeId,title:'Opening night'};
  const start = Date.UTC(2030,0,6,12);
  const station = {...initial.stations[0],timeZone:undefined,enabled:true,start:start-1000,playlist:[episodeId],programming:{timeZone:'UTC',
    overrides:[{episodeId,start,minutes:5}], slots:[]}};
  const tx = {revision:initial.revision,publishEpisodeId:episodeId,pinSlot:{stationId:station.id,start},
    operations:[{type:'episode.save',episode},{type:'station.save',station}]};
  await request('', {...tx,pinSlot:{...tx.pinSlot,start:start+1}}, 409);
  const saved = await request('',tx);
  const liveStation = saved.stations.find(s=>s.id===station.id);
  const first = liveStation.programming.overrides[0].cutId;
  assert.ok(first);
  liveStation.programming.slots.push({day:0,start:'12:05',minutes:10,episodeId});
  const result = await request('',{revision:saved.revision,publishEpisodeId:episodeId,
    pinSlot:{stationId:station.id,day:0,start:'12:05'},operations:[{type:'episode.save',episode:{...episode,title:'Encore'}},{type:'station.save',station:liveStation}]});
  restart();
  const feed = await request('', null, 200, true);
  const channel = feed.stations.find(s=>s.id===station.id);
  assert.equal(current(feed,channel,start).episode.title,'Opening night');
  const encore = current(feed,channel,start+300000);
  assert.equal(encore.episode.title,'Encore');
  assert.notEqual(encore.cutId,first);
  const replacement = result.stations.find(s=>s.id===station.id);
  replacement.programming.overrides[0].cutId=encore.cutId;
  await request('',{revision:result.revision,operations:[{type:'station.save',station:replacement}]});
  const updated = await request('?playout=1');
  assert.equal(current(updated,replacement,start).episode.title,'Encore');
});

test('publish + schedule is atomic; draft never reaches viewer, guide, cut render or restart', async t => {
  const {request, restart, file} = fixture(t);
  const initial = await request();
  const episodeId = 'test-cut';
  const episode = {...initial.episodes[0], id:episodeId, title:'Broadcast version'};
  const station = {...initial.stations[0], enabled:true, playlist:[episodeId], programming:{timeZone:'UTC',
    overrides:[{episodeId, start:Date.now()-1000, minutes:30}]}};
  const index = '/cuts?episodeId=' + episodeId;
  const tx = {revision:initial.revision, publishEpisodeId:episodeId,
    operations:[{type:'episode.save', episode}, {type:'station.save', station}]};
  await request('', {...tx, preview:true});
  await request(index, null, 404);
  const saved = await request('', tx);
  assert.equal(saved.revision, initial.revision + 1);
  const {publishedCutId:cutId, cuts, dirty} = await request(index);
  assert.ok(cutId);
  assert.equal(dirty, false);
  assert.equal(cuts[0].revision, saved.revision);
  await request(index, null, 403, true);
  await request('/cuts', {revision:initial.revision, episodeId, action:'publish'}, 409);
  const draft = {...episode, title:'Private version', lines:episode.lines.map(line => ({...line,text:'Private line'}))};
  const edited = await request('', {revision:saved.revision, operations:[{type:'episode.save', episode:draft}]});
  assert.equal((await request(index)).dirty, true);
  restart();
  const live = await request('', null, 200, true);
  assert.doesNotMatch(JSON.stringify(live), /Private version|Private line|publishedCutId/);
  assert.equal(current(live,live.stations.find(s=>s.id===station.id),Date.now()).episode.title,episode.title);
  assert.equal((await request('?playout=1')).episodes.find(e=>e.id===episodeId).title,episode.title);
  assert.equal((await request()).episodes.find(e=>e.id===episodeId).title,draft.title);
  assert.match(await request('/guide.xml'), /Broadcast version/);
  const params = `?episodeId=${episodeId}&stationId=${station.id}&cutId=${cutId}`;
  assert.doesNotMatch(await request('/captions.srt'+params), /Private line/);
  await request('/jobs', {episodeId:episode.id, stationId:station.id, cutId:'bogus'}, 404);
  const job = await request('/jobs', {episodeId, stationId:station.id, cutId}, 202);
  assert.equal(job.episodeHash,cuts[0].hash);
  assert.equal(job.cutId,cutId);
  await request('/jobs',{cancel:job.id});
  const second = await request('/cuts', {revision:edited.revision, episodeId, action:'publish'});
  assert.notEqual(second.publishedCutId,cutId);
  const rolled = await request('/cuts', {revision:second.revision, episodeId, action:'rollback', cutId});
  assert.equal(rolled.publishedCutId,cutId);
  assert.equal(rolled.dirty,true);
  const restored = await request('/cuts', {revision:rolled.revision, episodeId, action:'restore', cutId});
  assert.equal(restored.dirty,false);
  assert.equal(restored.cuts.length,2);
  const stored = JSON.parse(readFileSync(file));
  stored.cuts[0].episode.title = 'damaged';
  writeFileSync(file,JSON.stringify(stored));
  assert.throws(restart,/Damaged episode cut/);
});

test('legacy playlists follow working until pinned; editorial gate, locks and CAS survive publication', async t => {
  const {request} = fixture(t);
  const n = await request();
  const episodeId = n.stations[0].playlist[0];
  const episode = n.episodes.find(e=>e.id===episodeId);
  const index = '/cuts?episodeId=' + episodeId;
  assert.equal((await request(index)).publishedCutId,null);
  const published = await request('/cuts',{episodeId, action:'publish', revision:n.revision});
  const cutId = published.publishedCutId;
  const factual = {...episode, editorial:{mode:'factual', claims:[]}};
  const edited = await request('', {revision:published.revision, operations:[{type:'episode.save',episode:factual}]});
  await request('/cuts',{episodeId, action:'publish', revision:edited.revision},400);
  await request('',{revision:edited.revision,operations:[{type:'episode.remove',episodeId}]},409);
  const locked = await request('/revisions',{revision:edited.revision,kind:'episode',id:episodeId,track:'all',action:'lock'});
  await request('/cuts',{episodeId, action:'restore', revision:locked.revision, cutId},409);
  assert.equal((await request(index)).revision,locked.revision);
});

test('only full broadcast masters for the same saved content and station look are eligible', () => {
  const station = {id:'s', name:'Station', sound:{enabled:true}};
  const episode = {id:'e',lines:[{text:'Line', duration:3}]};
  const saved = {episode, station, episodeHash:episodeHash(episode),options:{start:0,end:3,preset:'720p'}};
  assert.ok(renderSnapshotMatches(saved,station,episode));
  assert.equal(episodeHash({lines:episode.lines,id:episode.id}),saved.episodeHash);
  for(const options of [{end:1},{start:1},{preset:'vertical'},{soundMix:{}}]) {
    assert.ok(!renderSnapshotMatches({...saved,options},station,episode));
  }
  assert.ok(!renderSnapshotMatches(saved,{...station,sound:{enabled:false}},episode));
  assert.ok(!renderSnapshotMatches(saved,station,{...episode,title:'New title'}));
  assert.ok(!renderSnapshotMatches({...saved,episodeHash:'wrong'},station,episode));
});
