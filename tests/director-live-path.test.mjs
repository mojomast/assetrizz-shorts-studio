// Exercises the production engine and the real provider adapter over a scripted
// HTTP model. The mock writer skips the writers' room and the adapter's response
// shape, so failures there are invisible to mock-provider tests. No network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCreativeDirector, builtinMockTask, plainMessage } from '../server/conversation-engine.mjs';
import { mockCreativeTask } from '../lib/conv-writing.mjs';
import { blockingForScene } from '../lib/conv-scene.mjs';
import { inspectionTimes, sceneWriteContext, sceneWriteInput } from '../lib/creative-runtime.mjs';

const base = 'http://fake.local/v1';
const model = { id: 'fakecc:fake', modelId: 'fake', name: 'Fake', provider: 'fakecc', providerName: 'Fake', api: 'cc', base, price: '$0.15 in / $0.60 out per 1M', temp: true, configured: true };
const catalog = {
  providers: [{ id: 'fakecc', name: 'Fake', wire: 'cc', configured: true, keyRequired: true, keyHint: '...1', keySource: 'settings', baseUrl: base }],
  models: [model], customEndpoints: [], pluginProviders: [{ id: 'fakecc', name: 'Fake', wire: 'cc', envKeys: [], extraHeaders: {} }],
};
const REVISED = 'The geyser owes me rent and it knows it.';
const picture = ep => JSON.stringify([ep.stage.scenes, ep.lines.map(l => [l.zoom, l.focus, l.shot])]);

async function produce(t, brief, { headWriter, shot = 'close', review, budgets, graphics } = {}) {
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
      value = review ? { reviewFindings: review(input, calls.filter(c => c.kind === 'head_writer').length, scene, line) } : { reviewFindings: [{ findingId: `f${calls.length}`, artifactRef: { sceneId: scene.id, turnId: line.turnId }, problem: 'The opening line explains the premise instead of playing it.', audienceImpact: 'The viewer hears the joke before it happens.', proposedCorrection: 'Open on the character already mid-problem.', severity: 'major', confidence: 0.9 }] };
    } else {
      kind = task; input = JSON.parse(user.slice(user.indexOf('INPUT (JSON):\n') + 14).split('\n\n---\n')[0]);
      value = ['concept', 'visual', 'brief.interpret'].includes(task) ? builtinMockTask(task, input, project)
        : await mockCreativeTask(task, input, { project, mock: true, deterministic: true });
      if (task === 'scene.write') (value.scene || value).lines.find(l => !l.silent && l.text).prop = 'cup';
      if (task === 'scene.direction') value = { ...value, camera: { shots: [{ line: 1, shot }] }, ...(graphics ? { graphics: graphics(input) } : {}) };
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
  project = await dir.createProject({ mode: 'quick', provider: { kind: 'model', model: model.id, ...(budgets ? { budgets } : {}) }, brief });
  const done = await dir.whenIdle(project.id, 60000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  return { dir, done, calls, inspections, of: kind => calls.filter(c => c.kind === kind) };
}

const SANDWICH = 'Create a 60-second comedy about a lighthouse keeper and a plumber who argue about a missing sandwich.';

test('live writers room findings survive the adapter and reach the finished episode', { timeout: 60000 }, async t => {
  const { done, calls, of } = await produce(t, SANDWICH);
  // Seven reviews, then a second look by the seven whose notes were acted on.
  assert.equal(of('reviewer').length, 14);
  assert.equal(done.creative.writersRoom.reReview.kept, 'revision');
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

const note = (id, scene, line, severity = 'major') => ({ findingId: id, artifactRef: { sceneId: scene.id, turnId: line.turnId }, problem: 'The opening line explains the premise instead of playing it.', audienceImpact: 'The viewer hears the joke before it happens.', proposedCorrection: 'Open on the character already mid-problem.', severity, confidence: 0.9 });
const reviseCited = text => input => {
  const scenes = input.screenplay.scenes.map(s => ({ id: s.id, lines: s.lines.map(({ turnId, speaker, text: t, silent, action }) => ({ turnId, speaker, text: t, silent, action })) }));
  const cited = input.acceptedFindings.at(-1).artifactRef.turnId;
  for (const s of scenes) for (const l of s.lines) if (l.turnId === cited) { l.text = text; l.silent = false; l.speaker ??= s.lines.find(x => x.speaker).speaker; }
  return { screenplay: { scenes } };
};

test('only the reviewers whose notes were acted on look again, and a worse rewrite is dropped', { timeout: 60000 }, async t => {
  const review = worse => (input, revised, scene, line) => (input.role === 'dialogue_editor' ? [note('d1', scene, line, revised && worse ? 'critical' : 'major')] : input.role === 'pacing_editor' ? [note('p1', scene, line, 'minor')] : []);
  const kept = await produce(t, SANDWICH, { review: review(false) });
  assert.equal(kept.of('reviewer').length, 8);
  assert.equal(kept.of('reviewer').at(-1).input.role, 'dialogue_editor');
  assert.match(kept.of('reviewer').at(-1).user, new RegExp(REVISED), 'the second look must read the rewrite');
  assert.ok(kept.done.episode.lines.some(l => l.text === REVISED));
  const dropped = await produce(t, SANDWICH, { review: review(true) });
  assert.equal(dropped.of('head_writer').length, 1);
  assert.equal(dropped.done.creative.writersRoom.reReview.kept, 'original');
  assert.ok(!dropped.done.episode.lines.some(l => l.text === REVISED));
});

test('the second look is skipped when it would leave too few calls to finish', { timeout: 60000 }, async t => {
  const tight = await produce(t, SANDWICH, { budgets: { maxProviderCalls: 25 } });
  assert.equal(tight.of('reviewer').length, 7);
  assert.ok(tight.calls.length <= 25);
  assert.ok(tight.done.episode.lines.some(l => l.text === REVISED));
});

test('what the brief asked for joins the writers room notes in one head writer call', { timeout: 60000 }, async t => {
  const brief = `${SANDWICH} The keeper says "The gull was framed."`;
  const fixed = await produce(t, brief, { headWriter: reviseCited('The gull was framed.') });
  assert.equal(fixed.of('head_writer').length, 1);
  const sent = fixed.of('head_writer')[0].input.acceptedFindings.map(f => f.reviewerRole);
  assert.ok(sent.includes('brief_check') && sent.includes('story_editor'));
  assert.ok(fixed.done.episode.lines.some(l => l.text === 'The gull was framed.'));
  assert.equal(fixed.done.creative.requirementReport.ok, true);
  assert.deepEqual(fixed.done.creative.requirementReport.askedHeadWriter, ['line-1']);
  assert.ok(!('screenplay' in fixed.done.creative.requirementReport));
  const ignored = await produce(t, brief);
  assert.equal(ignored.of('head_writer').length, 1);
  assert.deepEqual(ignored.done.creative.requirementReport.lost, ['line-1']);
  assert.match(ignored.done.messages.at(-1).text, /Not in the episode yet.*The gull was framed/s);
  // A brief that was met costs nothing extra.
  assert.ok(!(await produce(t, SANDWICH, { review: () => [] })).calls.some(c => c.kind === 'head_writer'));
});

test('a scene writer reads each piece of context once and in under 14,000 characters', { timeout: 60000 }, async t => {
  const { done, of } = await produce(t, SANDWICH);
  const writes = of('scene.write'), last = writes.at(-1);
  assert.ok(writes.length >= 3);
  for (const w of writes) assert.ok(w.user.length < 14000, `${w.user.length} characters`);
  const once = (text, label) => assert.equal(last.user.split(JSON.stringify(text).slice(1, -1)).length - 1, 1, `${label}: ${text}`);
  // Other fields may mention the question; the field itself is given once.
  assert.equal(last.user.split(JSON.stringify(done.creative.storyBible.centralQuestion)).length - 1, 1);
  assert.equal(last.user.split('"centralQuestion"').length - 1, 1);
  once(done.creative.concept.premise, 'premise');
  for (const c of done.creative.characters) { once(c.personality, 'voice'); once(c.description, 'background'); }
  const earlier = writes.slice(0, -1).length;
  assert.ok(new Set(last.input.precedingDialogueTurns.map(turn => turn.sceneId)).size === earlier);
  for (const turn of last.input.precedingDialogueTurns) once(turn.text || turn.action, 'preceding turn');
  assert.equal(last.user.split('Motivated dialogue guidance').length - 1, 1);
  assert.doesNotMatch(last.user, /rigchar_|wardrobe|sequenceHandoff/);
  assert.doesNotMatch(of('scene.direction')[0].user, /Motivated dialogue guidance/);
});

test('protected dialogue reaches the scene writer once', () => {
  const line = 'The lamp stays lit, whatever happens to me.';
  const project = { title: 'Lamp', brief: { raw: 'A lamp story', structured: { genre: 'drama', durationSeconds: 60 } }, creative: { concept: { title: 'Lamp', premise: 'A lamp burns.' }, characters: [{ id: 'a', name: 'Ada', personality: 'dry' }], protected: { dialogue: [line] } } };
  const outline = [{ id: 's1', title: 'One', summary: 'Ada waits.' }, { id: 's2', title: 'Two', summary: 'Ada leaves.' }];
  project.creative.outline = { scenes: outline };
  const context = sceneWriteContext(project, { sceneIndex: 1, outline, writtenScenes: [{ id: 's1', lines: [{ speaker: 'a', text: 'I can wait.', duration: 2 }] }] });
  const input = sceneWriteInput(project, context, { sceneIndex: 1, outline, targetSeconds: 10 });
  assert.equal(JSON.stringify(input).split(line).length - 1, 1);
  assert.equal(JSON.stringify(input).split('I can wait.').length - 1, 1);
  assert.equal(input.outline.scenes[1].current, true);
});

test('suggested graphics are checked against the script before they are drawn', { timeout: 60000 }, async t => {
  const { done, of, calls } = await produce(t, SANDWICH, { graphics: input => [
    { type: 'explainer', line: 0, title: input.scene.lines.find(l => !l.silent).text.split(' ').slice(0, 4).join(' ') },
    { type: 'explainer', line: 0, title: 'Volcanoes of Portugal' }, { type: 'nonsense' },
  ] });
  assert.match(of('scene.direction')[0].user, /Use graphics like a broadcast producer/);
  assert.ok(of('scene.direction')[0].body.tools?.[0].function.parameters.properties.graphics || /graphics/.test(of('scene.direction')[0].body.messages[0].content));
  assert.doesNotMatch(JSON.stringify(done.episode.cues), /Volcanoes/);
  assert.equal(done.usage.calls, calls.length);
  assert.equal(of('scene.direction').length, done.creative.outline.scenes.length, 'a bad graphic must not cost a repair call');
  assert.ok(done.activity.some(a => /left out 2 suggested graphics/.test(a.message)));
  assert.ok(Object.values(done.creative.sceneDirections).every(d => d.graphics.length === 1));
  assert.ok(!done.creative.qa.review.issues.some(i => /^graphics/.test(i.id)));
});

test('a chat request for a banner edits only the graphics and says what it did', { timeout: 60000 }, async t => {
  const { dir, done } = await produce(t, SANDWICH);
  const before = structuredClone(done.episode);
  await dir.handleMessage(dir.getProject(done.id), { text: 'add a breaking news banner in scene 2' });
  const after = await dir.whenIdle(done.id, 30000);
  assert.equal(after.status, 'completed', JSON.stringify(after.lastError));
  assert.deepEqual(after.episode.lines, before.lines);
  const from = before.lines.filter(l => l.sceneId === before.stage.scenes[0].id).reduce((n, l) => n + l.duration, 0);
  assert.ok(after.episode.cues.some(c => /BREAKING/i.test(`${c.title} ${c.kicker} ${c.type}`) && c.start >= from));
  assert.match(after.messages.at(-1).text, /Added a breaking news banner/);
  assert.equal(after.creative.graphics.edits.length, 1);
});

test('a rewritten scene is never also reported as preserved', { timeout: 60000 }, async t => {
  const { dir, done } = await produce(t, SANDWICH);
  await dir.handleMessage(dir.getProject(done.id), { text: 'rewrite scene 2 so they whisper' });
  const after = await dir.whenIdle(done.id, 30000);
  assert.equal(after.status, 'completed', JSON.stringify(after.lastError));
  const meta = after.messages.at(-1).meta, second = done.creative.screenplay.scenes[1].id;
  assert.ok(!meta.preservedEvidence.some(p => p.sceneId === second), JSON.stringify(meta.preserved));
  assert.ok(!meta.preserved.includes('scene 2') && meta.preserved.includes('scene 1'));
});

test('messages about failures use plain words, not internal ids', () => {
  const text = plainMessage('The model did not return valid output for "brief.interpret" after 2 attempt(s): $.lines must be an array');
  assert.doesNotMatch(text, /brief\.interpret/);
  assert.match(text, /valid output for .+ after 2/);
  assert.equal(plainMessage('Could not reach api.example.com'), 'Could not reach api.example.com');
});
