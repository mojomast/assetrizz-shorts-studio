import test from 'node:test';
import assert from 'node:assert/strict';
import { planCoverage, strategies } from '../lib/coverage.mjs';
import { episode, transact } from '../lib/network.mjs';
import { toStage } from '../lib/stage.mjs';
import { stageAt, stageCamera } from '../public/core/tv-stage.mjs';

function desk() {
  return episode({ id:'coffee', kind:'talk', title:'Coffee break', cast:['Anna','Bo'],
    lines:[0,1,0,1].map(speaker => ({ speaker, text:'Coffee?', duration:3 })) });
}

test('strategies produce independent, reproducible, saveable stage episodes', () => {
  const source = desk();
  for (const strategy of strategies) {
    const result = planCoverage(source,{ strategy });
    assert.deepEqual(result,planCoverage(source,{ strategy }));
    assert.deepEqual(episode(result).lines,result.lines);
    result.lines[0].text = 'Edited';
    result.cast.reverse();
    assert.deepEqual(source,desk());
  }
});

test('sampled camera alternates singles, holds both or shows the listener without changing dialogue', () => {
  function sample(strategy,i) {
    const plan = planCoverage(desk(),{ strategy });
    const line = plan.lines[i];
    const { items, speaker } = stageAt(plan,line,3*i+1.5);
    assert.equal(speaker.name,plan.cast[i%2]);
    const { x, zoom } = stageCamera(items,line,.5);
    return items.filter(item => Math.abs(item.x-x)*zoom < 640).map(item => item.actor.name);
  }
  assert.deepEqual(sample('balanced',0),['Anna','Bo']);
  assert.deepEqual(sample('dialogue',0),['Anna']);
  assert.deepEqual(sample('dialogue',1),['Bo']);
  assert.deepEqual(sample('ensemble',1),['Anna','Bo']);
  assert.deepEqual(sample('reaction',1),['Anna']);
});

test('movement uses episode time, including out-and-back action, entrances and scene cuts', () => {
  const source = toStage(desk());
  const scene = source.stage.scenes[0];
  const [a,b] = scene.placements;
  a.path = [{ at:3,x:a.x,y:a.y },{ at:4,x:950,y:a.y },{ at:5,x:a.x,y:a.y }];
  source.lines[1].actorId = a.actorId;
  b.start = 7;
  source.stage.scenes.push({ ...scene, id:'next' });
  source.lines[3].sceneId = 'next';
  const plan = planCoverage(source);
  assert.deepEqual(plan.lines.map(l => l.shot),['auto','wide','wide','wide']);
  source.stage.actors[1].hidden = true;
  source.lines[2].silent = true;
  assert.deepEqual(planCoverage(source,{ strategy:'dialogue' }).lines.slice(2).map(l => l.focus),[[],[]]);
});

test('genre pacing, short beats, and elapsed time determine cuts', () => {
  const source = desk();
  source.lines[0].duration = 1;
  assert.equal(planCoverage(source).lines[1].shot,'wide');
  source.kind = 'game';
  assert.deepEqual(planCoverage(source).lines[1].focus,['actor-2']);
  assert.equal(planCoverage(source,{ masterInterval:3 }).lines[2].shot,'wide');
  source.kind = 'comedy';
  assert.equal(planCoverage(source).lines.at(-1).shot,'wide');
});

test('manual overrides replace camera moves only on requested lines and survive a revisioned save', () => {
  const source = toStage(desk());
  source.stage.scenes[0].props.push({ id:'tea', kind:'cup', x:540, y:430 });
  source.lines[1].camera = { framing:'wide', motion:'static', easing:'smooth' };
  source.lines[2].shot = 'right';
  assert.deepEqual(planCoverage(source).lines[1].camera,source.lines[1].camera);
  const result = planCoverage(source,{ preserve:true, overrides:{ 1:{ focus:['tea'], zoom:3 } } });
  assert.equal(result.lines[1].camera,undefined);
  assert.equal(result.lines[2].shot,'right');
  const network = { revision:7, stations:[], episodes:[source] };
  const body = { revision:7, operations:[{ type:'episode.save', episode:result }] };
  const saved = transact(network,body,['edit']);
  assert.deepEqual(saved.episodes[0].lines[1].focus,['tea']);
  assert.equal(saved.episodes[0].lines[1].zoom,3);
  assert.throws(() => transact(saved,body,['edit']),{ status:409 });
});

test('invalid planning controls and stale target references fail before saving', () => {
  for (const options of [{ strategy:'unknown' }, { minHold:-1 }, { zoom:Infinity },
    { overrides:{ 4:{ shot:'wide' } } }, { overrides:{ 2:{ focus:['deleted'] } } },
    { overrides:{ 1:{ zoom:6 } } }, { overrides:{ 0:{ shot:'close' } } }]) {
    assert.throws(() => planCoverage(desk(),options),/Invalid coverage/);
  }
});
