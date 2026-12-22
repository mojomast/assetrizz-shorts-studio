import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,transact} from '../lib/network.mjs';

const sample={id:'pilot',title:'Night train',kind:'talk',cast:['A','B'],lines:[{speaker:1,text:'Tickets?',duration:2}]};
const save=episode=>({type:'episode.save',episode});
const take={type:'station.take',stationId:'ch1',episodeId:'next'};
test('an agent can preview a batch without committing and stale work cannot overwrite a human revision',()=>{
  const network=seed([sample],0);
  const batch={revision:0,operations:[save({...sample,id:'next'}),take]};
  const preview=transact(network,batch,['edit','schedule'],345);
  assert.equal(preview.stations[0].start,345);
  assert.deepEqual(preview.stations[0].playlist,['next','pilot']);
  assert.equal(network.episodes.length,1);
  const human=transact(network,{revision:0,operations:[save({...sample,title:'Day train'})]},['edit']);
  assert.throws(()=>transact(human,batch,['edit','schedule']),{status:409});
  assert.equal(human.episodes[0].title,'Day train');
});
test('permissions and final references apply to the entire transaction',()=>{
  const n=seed([sample],0);
  const apply=operations=>transact(n,{revision:0,operations},['schedule']);
  assert.throws(()=>apply([take,save(sample)]),{status:403});
  assert.throws(()=>apply([take]),/missing episode/);
  assert.deepEqual(n.stations[0].playlist,['pilot']);
});
