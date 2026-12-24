// Exercises the production engine and the real provider adapter over a scripted
// HTTP model. The mock writer skips the writers' room and the adapter's response
// shape, so failures there are invisible to mock-provider tests. No network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCreativeDirector, builtinMockTask } from '../server/conversation-engine.mjs';
import { mockCreativeTask } from '../lib/conv-writing.mjs';
import { blockingForScene } from '../lib/conv-scene.mjs';
import { inspectionTimes } from '../lib/creative-runtime.mjs';

const base = 'http://fake.local/v1';
const model = { id: 'fakecc:fake', modelId: 'fake', name: 'Fake', provider: 'fakecc', providerName: 'Fake', api: 'cc', base, price: '$0.15 in / $0.60 out per 1M', temp: true, configured: true };
const catalog = {
  providers: [{ id: 'fakecc', name: 'Fake', wire: 'cc', configured: true, keyRequired: true, keyHint: '...1', keySource: 'settings', baseUrl: base }],
  models: [model], customEndpoints: [], pluginProviders: [{ id: 'fakecc', name: 'Fake', wire: 'cc', envKeys: [], extraHeaders: {} }],
};
const REVISED = 'The geyser owes me rent and it knows it.';
const picture = ep => JSON.stringify([ep.stage.scenes, ep.lines.map(l => [l.zoom, l.focus, l.shot])]);

async function produce(t, brief, { headWriter, shot = 'close' } = {}) {
  const dataDir = await mkdtemp(join(tmpdir(), 'live-path-'));
  t.after(() => rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const calls = [], inspections = [];
  let project;
  const fetcher = async (_url, init) => {
    const body = JSON.parse(init.body);
    const system = body.messages.find(m => m.role === 'system').content, user = body.messages.at(-1).content;
    const task = /Task: ([a-z.]+[a-z])/.exec(system)?.[1];
    let kind, value, input;
    if (/Head Writer/.test(system)) {
      kind = 'head_writer'; input = JSON.parse(user);
      value = headWriter ? headWriter(input) : (() => {
        // Echo only the fields a writer would think about: no duration, no acting.
        const scenes = input.screenplay.scenes.map(s => ({ id: s.id, lines: s.lines.map(({ turnId, speaker, text, silent, action }) => ({ turnId, speaker, text, silent, action })) }));
        const cited = input.acceptedFindings[0].artifactRef.turnId;
        for (const s of scenes) for (const l of s.lines) if (l.turnId === cited) l.text = REVISED;
        return { screenplay: { scenes } };
      })();
    } else if (/reviewFindings/.test(system)) {
      kind = 'reviewer'; input = JSON.parse(user);
      const scene = input.screenplay.scenes[0], line = scene.lines.find(l => !l.silent && l.text);
      value = { reviewFindings: [{ findingId: `f${calls.length}`, artifactRef: { sceneId: scene.id, turnId: line.turnId }, problem: 'The opening line explains the premise instead of playing it.', audienceImpact: 'The viewer hears the joke before it happens.', proposedCorrection: 'Open on the character already mid-problem.', severity: 'major', confidence: 0.9 }] };
    } else {
      kind = task; input = JSON.parse(user.slice(user.indexOf('INPUT (JSON):\n') + 14).split('\n\n---\n')[0]);
      value = ['concept', 'visual', 'brief.interpret'].includes(task) ? builtinMockTask(task, input, project)
        : await mockCreativeTask(task, input, { project, mock: true, deterministic: true });
      if (task === 'scene.write') (value.scene || value).lines.find(l => !l.silent && l.text).prop = 'cup';
      if (task === 'scene.direction') value = { ...value, camera: { shots: [{ line: 1, shot }] } };
    }
    calls.push({ kind, input, user, body });
    const tool = body.tools?.[0]?.function?.name, text = JSON.stringify(value);
    return new Response(JSON.stringify({
      choices: [{ index: 0, finish_reason: tool ? 'tool_calls' : 'stop', message: tool ? { role: 'assistant', content: null, tool_calls: [{ id: 'c', type: 'function', function: { name: tool, arguments: text } }] } : { role: 'assistant', content: text } }],
      usage: { prompt_tokens: 1000, completion_tokens: 500 },
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const dir = createCreativeDirector({
    dataDir, env: {}, fetcher, getSettings: async () => ({ model: model.id }), getCatalog: async () => catalog,
    renderer: { frame: async (ep, _station, at) => Buffer.from(`PNG${picture(ep)}@${at}`) },
    visionInspector: async ({ episode, frames }) => {
      inspections.push({ times: frames.map(f => f.t), fresh: frames.every(f => f.bytes.includes(picture(episode))) });
      const scene = episode.stage.scenes[0], prop = scene.props[0], needsFix = prop && (prop.scale ?? 1) !== 1.4;
      return { evidence: frames.map((f, i) => ({
        imageHash: createHash('sha256').update(f.bytes).digest('hex'), model: 'v', provider: 'p', reviewVersion: 'v1', reviewPurpose: 'qa', frameTimestamp: f.t, requestHadImage: true, structuredResponse: true,
        structuredFindings: i === 0 && needsFix ? [{ defectType: 'incorrect_relative_scale', severity: 'error', summary: 'prop too large', sceneId: scene.id, propId: prop.id }] : [{ kind: 'inspection', summary: 'ok', severity: 'info' }],
      })) };
    },
  });
  project = await dir.createProject({ mode: 'quick', provider: { kind: 'model', model: model.id }, brief });
  const done = await dir.whenIdle(project.id, 60000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  return { done, calls, inspections, of: kind => calls.filter(c => c.kind === kind) };
}

const SANDWICH = 'Create a 60-second comedy about a lighthouse keeper and a plumber who argue about a missing sandwich.';

test('live writers room findings survive the adapter and reach the finished episode', { timeout: 60000 }, async t => {
  const { done, calls, of } = await produce(t, SANDWICH);
  assert.equal(of('reviewer').length, 7);
  assert.equal(done.creative.writersRoom.findings.length, 7);
  assert.equal(of('head_writer').length, 1);
  const line = done.episode.lines.find(l => l.text === REVISED);
  assert.ok(line, 'the head writer revision never reached the episode');
  assert.ok(Number.isFinite(line.duration) && line.duration >= 1);
  assert.equal(done.creative.screenplay.scenes[0].lines.find(l => l.text === REVISED).prop, 'cup', 'omitted fields must be kept');
  assert.equal(done.usage.calls, calls.length, 'every provider request must be counted against the budget');
});

test('an unusable head writer revision keeps the approved draft instead of failing the production', { timeout: 60000 }, async t => {
  const { done } = await produce(t, SANDWICH, { headWriter: input => ({ screenplay: { scenes: input.screenplay.scenes.slice(0, 1) } }) });
  assert.equal(done.episode.stage.scenes.length, done.creative.outline.scenes.length);
  assert.ok(done.activity.some(a => a.stage === 'script.review' && /Kept the original draft/.test(a.message)));
});

test('scene writers receive a story bible built from the finished concept and cast', { timeout: 60000 }, async t => {
  const { done, of } = await produce(t, SANDWICH);
  for (const call of of('scene.write')) {
    assert.ok(call.input.storyBible.centralQuestion);
    assert.equal(call.input.storyBible.title, done.creative.concept.title);
    assert.equal(call.input.storyBible.characterObjectives.length, done.creative.characters.length);
  }
  assert.match(of('scene.write')[0].user, /emotion is one of .*deadpan/);
});

test('vision review covers the whole episode and re-inspects frames rendered after a repair', { timeout: 60000 }, async t => {
  const { done, inspections } = await produce(t, SANDWICH);
  const total = done.episode.lines.reduce((n, l) => n + l.duration, 0);
  assert.ok(Math.max(...inspections[0].times) > total * 0.8, `last inspected frame ${Math.max(...inspections[0].times)}s of ${total}s`);
  assert.ok(inspections.length >= 2);
  assert.ok(inspections.every(i => i.fresh), 'a repair was judged on frames from before the repair');
  assert.ok(inspections.reduce((n, i) => n + i.times.length, 0) <= 8);
  assert.ok(done.creative.qa.review.visual.appliedRepairs.length);
  assert.equal(inspectionTimes(done.episode, 1).length, 1);
});

test('an authored shot reaches the built episode', { timeout: 60000 }, async t => {
  const second = ({ done }) => done.episode.lines.filter(l => l.sceneId === done.episode.stage.scenes[0].id)[1];
  const wide = second(await produce(t, SANDWICH, { shot: 'wide' }));
  const close = second(await produce(t, SANDWICH, { shot: 'close' }));
  assert.equal(wide.shot, 'wide');
  assert.ok(close.zoom > wide.zoom);
});

test('a prop named in the brief is staged by QA instead of failing the production', { timeout: 60000 }, async t => {
  const { done } = await produce(t, 'Create a 60-second comedy about a lighthouse keeper and a plumber who find a golden wedding cake. End with a dramatic zoom on the wedding cake.');
  assert.ok(done.episode.stage.scenes.some(s => s.props.some(p => /wedding ?cake/i.test(`${p.id} ${p.label}`))));
});

test('a prop named on a line refers to the staged one instead of adding a copy', () => {
  const stage = (lines, props) => blockingForScene({ id: 's1', location: 'banquet', lines, props }, ['a'], { actors: [{ id: 'a', name: 'A' }] }).props.filter(p => p.kind === 'cake');
  const line = { actorId: 'a', text: 'Mind the cake.', duration: 3, prop: 'cake' };
  assert.equal(stage([line]).length, 1);
  assert.equal(stage([line], [{ kind: 'cake', x: 400, y: 560 }]).length, 1);
});
