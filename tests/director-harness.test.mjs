// Focused Director harness tests for the audit fixes. No model calls, no .env.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { maxTokensForTask, promptForDirectorTask, normalizeWrittenScene } from '../server/conversation-engine.mjs';
import { repairScreenplay, reviewScreenplay, analyzeCreativeBrief, isStockDialogue } from '../lib/conv-writing.mjs';
import { detectRevisionIntent, planRevisionDeterministic, applyRevisionPlan, applyAnimatedCameraZoom, wantsAnimatedZoom, normalizeRevisionPlan } from '../lib/conv-revise.mjs';
import { propKindFor, resolvePropKind, buildEpisode } from '../lib/conv-scene.mjs';
import { createCreativeDirector, builtinMockTask } from '../server/conversation-engine.mjs';
import { createConversationStore } from '../server/conversation-store.mjs';
import { selectCastRig, resolveCast } from '../lib/conv-cast.mjs';
import { parseBriefHints } from '../lib/conversation-contract.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';
import { createAssetService } from '../server/assets.mjs';
import { applyOps } from '../lib/reducer.mjs';
import { repairProject } from '../lib/schema.mjs';

const TASKS = ['brief.interpret', 'concept', 'cast', 'visual', 'outline', 'scene.write', 'scene.direction', 'revision.plan', 'assistant.reply'];

test('maxTokensForTask returns 32000 for every Director task', () => {
  for (const task of TASKS) assert.equal(maxTokensForTask(task), 32000, task);
  assert.equal(maxTokensForTask('unknown.task'), 32000);
});

test('Director prompts are task-specific and do not embed a second JSON payload', () => {
  for (const task of TASKS) {
    const prompt = promptForDirectorTask(task);
    assert.match(prompt, new RegExp(`Task: ${task.replace('.', '\\.')}`));
    assert.doesNotMatch(prompt, /"durationSeconds":/);
    assert.doesNotMatch(prompt, /INPUT \(JSON\):\n\{/);
  }
  assert.match(promptForDirectorTask('scene.write'), /silent:true/);
  assert.match(promptForDirectorTask('revision.plan'), /character\.replace/);
});

test('repairScreenplay fits a 15s draft without gutting authored dialogue or inserting SHORT_REPAIR_LINES', () => {
  const chars = [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }];
  const authored = Array.from({ length: 13 }, (_, i) => ({
    speaker: i % 2 ? 'Theo' : 'Mara',
    text: `Authored cafe line ${i + 1} keeps the espresso gag alive.`,
    duration: Number((16 / 13).toFixed(2)),
  }));
  const scenes = [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'], lines: authored }];
  const repaired = repairScreenplay({ scenes, characters: chars, targetDuration: 15 });
  const spoken = repaired.scenes[0].lines.filter(l => l.speaker != null && String(l.text || '').trim());
  assert.ok(spoken.length > 4, `expected authored dialogue to survive, got ${spoken.length} spoken lines`);
  for (const line of spoken) {
    assert.equal(isStockDialogue(line.text), false, line.text);
    assert.match(line.text, /^Authored cafe line /);
    assert.doesNotMatch(line.text, /clipboard is sitting in the middle of the cafe/i);
  }
  const review = reviewScreenplay({ scenes: repaired.scenes, characters: chars, targetDuration: 15 });
  assert.equal(review.issues.some(i => i.code === 'stock_dialogue'), false);
});

test('reviewScreenplay flags stock dialogue, lost payoff and too few spoken lines', () => {
  const chars = [{ id: 'mara', name: 'Mara' }];
  const review = reviewScreenplay({
    characters: chars,
    targetDuration: 12,
    scenes: [{
      id: 'scene-1', title: 'End', location: 'cafe', lighting: 'day', cast: ['Mara'],
      lines: [{ speaker: 'Mara', text: 'It can wait.', duration: 3 }],
    }],
  });
  assert.ok(review.issues.some(i => i.code === 'stock_dialogue'));
  assert.ok(review.issues.some(i => i.code === 'too_few_scene_lines' || i.code === 'lost_payoff' || i.code === 'too_few_lines'));
});

test('character swap and recast requests are detected and re-resolve the rig', () => {
  for (const text of ['swap Dex for a wizard', 'replace Dex with a wizard', 'recast the second character as a wizard', 'replace the second character']) {
    const intent = detectRevisionIntent(text);
    assert.equal(intent.revision, true, text);
    assert.ok(intent.intents.some(i => i.type === 'replace_character'), `${text} => ${JSON.stringify(intent.intents)}`);
    assert.notEqual(intent.primary, 'tone');
  }
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'lead', description: 'barista', rig: { base: 'woman_dresses' } },
        { id: 'char-b', name: 'Dex', role: 'sidekick', description: 'deadpan regular', rig: { base: 'man_suit' } },
      ],
      screenplay: { scenes: [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Dex'], lines: [
        { speaker: 'Mara', text: 'The machine is hissing again.', duration: 3 },
        { speaker: 'Dex', text: 'Then stop feeding it beans.', duration: 3 },
        { speaker: 'Mara', text: 'That is the whole business model.', duration: 3 },
      ] }] },
    },
  };
  const planned = planRevisionDeterministic('swap Dex for a wizard', project);
  assert.equal(planned.revision, true, planned.reply);
  assert.ok(planned.plan.operations.some(op => op.op === 'character.replace' && op.characterId === 'char-b'));
  const applied = applyRevisionPlan(project, planned.plan);
  const dex = applied.creative.characters.find(c => c.id === 'char-b');
  assert.equal(dex.rig, undefined);
  assert.match(String(dex.description || dex.appearance || ''), /wizard/i);
  const catalog = {
    characters: [
      { id: 'man_suit', name: 'Man Suit', group: 'human', tags: ['man', 'suit'] },
      { id: 'wizard_robe', name: 'Wizard Robe', group: 'human', tags: ['wizard', 'robe', 'mage'] },
    ],
    clothing: [], accessories: [],
  };
  const rig = selectCastRig({ ...dex, rig: null }, catalog, { varyFlip: false, seed: 'swap' });
  assert.equal(rig.base, 'wizard_robe');
});

test('normalizeRevisionPlan accepts a character.replace operation that includes a name field', () => {
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'barista', description: 'trainee barista' },
        { id: 'char-b', name: 'Dex', role: 'barista', description: 'deadpan barista' },
      ],
      screenplay: { scenes: [{ id: 'scene-1', lines: [{ speaker: 'Mara', text: 'Hi.', duration: 2 }] }] },
    },
  };
  const plan = normalizeRevisionPlan({
    summary: 'Swap the second character',
    intent: 'swap the second character for a wizard',
    operations: [{ op: 'character.replace', characterId: 'char-b', name: 'Wizard', role: 'wizard', description: 'a dramatic wizard', archetype: 'wizard' }],
  }, project);
  assert.equal(plan.operations[0].op, 'character.replace');
  assert.equal(plan.operations[0].character.name, 'Wizard');
  assert.equal(plan.operations[0].character.role, 'wizard');
  assert.match(plan.operations[0].character.description, /wizard/i);
});

test('normalizeRevisionPlan ignores an unknown sceneIndex field on an operation', () => {
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'barista', description: 'trainee barista' },
        { id: 'char-b', name: 'Dex', role: 'barista', description: 'deadpan barista' },
      ],
      screenplay: { scenes: [
        { id: 'scene-1', title: 'Cafe', lines: [{ speaker: 'Mara', text: 'Hi.', duration: 2 }] },
        { id: 'scene-2', title: 'Ending', lines: [{ speaker: 'Dex', text: 'Bye.', duration: 2 }] },
      ] },
    },
  };
  const plan = normalizeRevisionPlan({
    summary: 'Punch up the ending',
    operations: [
      { op: 'character.replace', characterId: 'char-b', character: { name: 'Wizard', role: 'wizard', description: 'a dramatic wizard' } },
      { op: 'ending.rewrite', instruction: 'Punch up the last line.', sceneIndex: 1 },
    ],
  }, project);
  assert.equal(plan.operations[1].op, 'ending.rewrite');
  assert.equal(plan.operations[1].instruction, 'Punch up the last line.');
  assert.equal(plan.operations[1].sceneIndex, undefined);

  const mapped = normalizeRevisionPlan({
    operations: [{ op: 'scene.rewrite', sceneIndex: 1, instruction: 'Make the ending punchier.' }],
  }, project);
  assert.equal(mapped.operations[0].sceneId, 'scene-2');
});

test('PATCH /api/sessions/:id keeps truncate expectedUpdated in sync', { timeout: 30000 }, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'session-truncate-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), VIEWER_PORT: '', HOSTS: '127.0.0.1', TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(async () => {
    if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });
  let ready = false;
  child.stdout.on('data', (chunk) => { if (String(chunk).includes('listening on 127.0.0.1')) ready = true; });
  for (let i = 0; !ready && child.exitCode === null && i < 240; i++) await delay(50);
  assert.equal(ready, true, 'server did not start');

  const created = await fetch(base + '/api/sessions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'clear-chat', projectId: 'demo_coffee' }),
  });
  assert.equal(created.status, 200);
  let session = await created.json();
  const originalUpdated = session.updated;

  const same = await fetch(base + '/api/sessions/' + session.id, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 'demo_coffee' }),
  });
  assert.equal(same.status, 200);
  session = await same.json();
  assert.equal(session.updated, originalUpdated, 'noop PATCH must not bump updated');

  await delay(5);
  const switched = await fetch(base + '/api/sessions/' + session.id, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 'demo_lantern' }),
  });
  assert.equal(switched.status, 200);
  const patched = await switched.json();
  assert.equal(patched.projectId, 'demo_lantern');
  assert.notEqual(patched.updated, originalUpdated);

  const stale = await fetch(base + '/api/sessions/' + session.id + '/truncate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keep: 0, expectedUpdated: originalUpdated }),
  });
  assert.equal(stale.status, 409);

  const cleared = await fetch(base + '/api/sessions/' + session.id + '/truncate', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keep: 0, expectedUpdated: patched.updated }),
  });
  assert.equal(cleared.status, 200, await cleared.clone().text());
  const after = await cleared.json();
  assert.equal(after.messages.length, 0);
});

test('normalizeRevisionPlan clamps character.role longer than 60 characters', () => {
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'barista', description: 'trainee barista' },
        { id: 'char-b', name: 'Dex', role: 'barista', description: 'deadpan barista' },
      ],
      screenplay: { scenes: [{ id: 'scene-1', lines: [{ speaker: 'Mara', text: 'Hi.', duration: 2 }] }] },
    },
  };
  const role = 'wizard barista with a very long ceremonial title that keeps going past the sixty character role limit';
  assert.ok(role.length > 60);
  const plan = normalizeRevisionPlan({
    summary: 'Swap the second character for a wizard and keep the rest of the cafe story intact '.repeat(4),
    operations: [{
      op: 'character.replace',
      characterId: 'char-b',
      character: { name: 'Wizard McLongname Who Also Exceeds Forty Eight Characters Easily', role, description: 'a dramatic wizard' },
    }],
  }, project);
  assert.ok(plan.summary.length <= 240);
  assert.ok(plan.operations[0].character.role.length <= 60);
  assert.ok(plan.operations[0].character.name.length <= 48);
  assert.match(plan.operations[0].character.role, /^wizard barista/);
});

test('deterministic fallback handles a compound wizard swap, last-line punch-up, and ending zoom-in', () => {
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'barista', description: 'trainee barista, workwear', rig: { base: 'workwear_barista' } },
        { id: 'char-b', name: 'Dex', role: 'barista', description: 'deadpan barista, workwear', rig: { base: 'workwear_barista' } },
      ],
      screenplay: { scenes: [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Dex'], lines: [
        { speaker: 'Mara', text: 'The machine is hissing again.', duration: 3 },
        { speaker: 'Dex', text: 'Then stop feeding it beans.', duration: 3 },
        { speaker: 'Mara', text: 'That is the whole business model.', duration: 3 },
      ] }] },
    },
  };
  const prompt = 'Swap the second character for a wizard, punch up the last line, and make the ending more dramatic with a zoom-in.';
  const intent = detectRevisionIntent(prompt);
  assert.ok(intent.intents.some(i => i.type === 'replace_character'), JSON.stringify(intent.intents));
  assert.ok(intent.intents.some(i => i.type === 'camera_zoom'), JSON.stringify(intent.intents));
  assert.ok(intent.intents.some(i => i.type === 'rewrite_ending' || i.type === 'improve'), JSON.stringify(intent.intents));
  const planned = planRevisionDeterministic(prompt, project);
  assert.equal(planned.revision, true, planned.reply);
  const swap = planned.plan.operations.find(op => op.op === 'character.replace' && op.characterId === 'char-b');
  assert.ok(swap, JSON.stringify(planned.plan.operations));
  assert.match(String(swap.character.role || swap.character.description || ''), /wizard/i);
  assert.ok(planned.plan.operations.some(op => op.op === 'animation' && /zoom/i.test(op.instruction || '')), JSON.stringify(planned.plan.operations));
  assert.ok(planned.plan.operations.some(op => op.op === 'ending.rewrite' || op.op === 'improve' || op.op === 'tone'), JSON.stringify(planned.plan.operations));
  const applied = applyRevisionPlan(project, planned.plan);
  const dex = applied.creative.characters.find(c => c.id === 'char-b');
  assert.match(String(dex.role || ''), /wizard/i);
  assert.match(String(dex.description || dex.appearance || ''), /wizard/i);
  const catalog = {
    characters: [
      { id: 'workwear_barista', name: 'Workwear Barista', group: 'human', tags: ['human', 'workwear', 'barista'] },
      { id: 'witch_lich_robe', name: 'Witch Lich', group: 'human', tags: ['witch', 'lich', 'sorcerer', 'robe', 'fantasy'] },
    ],
    clothing: [], accessories: [],
  };
  const [resolved] = resolveCast([{ ...dex, rig: null }], { catalog, seed: 'compound-wizard' });
  assert.equal(resolved.rig.base, 'witch_lich_robe');
});

test('character.replace swaps a barista to a wizard and selects a fantasy rig', () => {
  const project = {
    creative: {
      characters: [
        { id: 'char-a', name: 'Mara', role: 'barista', description: 'trainee barista, workwear', rig: { base: 'workwear_barista' } },
        { id: 'char-b', name: 'Dex', role: 'barista', description: 'deadpan barista, workwear', rig: { base: 'workwear_barista' } },
      ],
      screenplay: { scenes: [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['Mara', 'Dex'], lines: [
        { speaker: 'Mara', text: 'The machine is hissing again.', duration: 3 },
        { speaker: 'Dex', text: 'Then stop feeding it beans.', duration: 3 },
      ] }] },
    },
  };
  const planned = planRevisionDeterministic('Swap the second character for a wizard', project);
  assert.equal(planned.revision, true, planned.reply);
  const applied = applyRevisionPlan(project, planned.plan);
  const dex = applied.creative.characters.find(c => c.id === 'char-b');
  assert.match(String(dex.role || ''), /wizard/i);
  assert.match(String(dex.description || dex.appearance || ''), /wizard/i);
  const catalog = {
    characters: [
      { id: 'workwear_barista', name: 'Workwear Barista', group: 'human', tags: ['human', 'workwear', 'barista', '82-year-old'] },
      { id: 'witch_lich_robe', name: 'Witch Lich', group: 'human', tags: ['witch', 'lich', 'sorcerer', 'robe', 'fantasy'] },
    ],
    clothing: [], accessories: [],
  };
  const [resolved] = resolveCast([{ ...dex, rig: null }], { catalog, seed: 'wizard-swap' });
  assert.equal(resolved.rig.base, 'witch_lich_robe');
  assert.doesNotMatch(resolved.rig.base, /workwear/i);
});

test('zoom-in requests produce animated camera zoom keyframes', () => {
  assert.equal(wantsAnimatedZoom('add a dramatic zoom-in on the espresso machine'), true);
  const intent = detectRevisionIntent('add a dramatic zoom-in on the espresso machine');
  assert.ok(intent.intents.some(i => i.type === 'camera_zoom'));
  const episode = validateEpisode({
    id: 'ep-zoom', title: 'Zoom', kind: 'comedy', cast: ['Mara', 'Dex'],
    lines: [
      { speaker: 0, text: 'Watch the machine.', duration: 2 },
      { speaker: 1, text: 'I am watching.', duration: 2 },
    ],
  });
  const zoomed = applyAnimatedCameraZoom(episode, { dramatic: true });
  const keys = zoomed.lines[0].camera.keyframes;
  assert.ok(keys.length >= 2);
  assert.notEqual(keys[0].zoom, keys[keys.length - 1].zoom);
  assert.ok(keys[keys.length - 1].zoom > keys[0].zoom);
});

test('ending zoom-in revision keeps animated camera keyframes in the built episode', { timeout: 30000 }, async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'revision-zoom-'));
  t.after(() => rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const dir = createCreativeDirector({
    dataDir,
    getSettings: async () => ({}),
    getCatalog: async () => ({ models: [], providers: [] }),
  });
  const created = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'mock' },
    brief: 'A 16-second comedy with two scenes and two characters at a cafe.',
  });
  const done = await dir.whenIdle(created.id, 20000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  await dir.handleMessage(done, { text: 'make the ending more dramatic with a zoom-in' });
  const revised = await dir.whenIdle(created.id, 20000);
  assert.equal(revised.status, 'completed', JSON.stringify(revised.lastError));
  const finalSceneId = revised.episode.stage.scenes.at(-1).id;
  const endingLines = revised.episode.lines.filter(line => line.sceneId === finalSceneId);
  assert.ok(endingLines.length > 0);
  assert.ok(endingLines.some(line => {
    const keys = line.camera?.keyframes;
    return Array.isArray(keys) && keys.length >= 2 && Number(keys[keys.length - 1].zoom) > Number(keys[0].zoom);
  }), JSON.stringify(endingLines.map(line => line.camera)));
});

test('silent stage directions stay out of spoken dialogue text', () => {
  const project = { brief: { raw: 'cafe comedy' }, creative: { characters: [{ id: 'mara', name: 'Mara' }, { id: 'theo', name: 'Theo' }] } };
  const scene = normalizeWrittenScene({
    scene: {
      id: 'scene-1',
      lines: [
        { speaker: 'Mara', text: 'The espresso machine is plotting.', duration: 3 },
        { speaker: null, text: 'Push in on the espresso machine as steam curls up.', duration: 2, silent: true },
        { speaker: 'Theo', text: 'Push in on the espresso machine.', duration: 2 },
      ],
    },
  }, { id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['mara', 'theo'] }, project, 12);
  const silent = scene.lines.filter(l => l.silent);
  assert.ok(silent.length >= 2);
  for (const line of silent) {
    assert.equal(line.text, '');
    assert.match(line.action, /espresso machine/i);
  }
  assert.equal(scene.lines[0].text, 'The espresso machine is plotting.');
  const review = reviewScreenplay({
    characters: project.creative.characters,
    scenes: [{ id: 'scene-1', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'], lines: [
      { speaker: 'Theo', text: 'Push in on the espresso machine.', duration: 3 },
      { speaker: 'Mara', text: 'It blinked first.', duration: 3 },
      { speaker: 'Theo', text: 'Then we unplug destiny.', duration: 3 },
    ] }],
  });
  assert.ok(review.issues.some(i => i.code === 'stage_direction_dialogue'));
});

test('underscored prop names map to catalog kinds', () => {
  assert.equal(propKindFor('espresso_machine'), 'coffee-machine');
  assert.equal(propKindFor('espresso-machine'), 'coffee-machine');
  assert.equal(propKindFor('prop_espresso_machine'), 'coffee-machine');
  assert.equal(propKindFor('steam wand'), 'counter');
});

test('espresso machine kinds and labels resolve to coffee-machine', () => {
  assert.equal(resolvePropKind({ kind: 'espresso_machine', label: 'hovering espresso machine' }), 'coffee-machine');
  assert.equal(resolvePropKind({ kind: 'prop_espresso_machine', label: 'hovering espresso machine' }), 'coffee-machine');
  const built = buildEpisode({
    id: 'cp-espresso-prop',
    title: 'Espresso',
    brief: { raw: 'A 12-second cafe comedy.', structured: { genre: 'comedy', durationSeconds: 12 } },
    creative: {
      characters: [{ id: 'pip', name: 'Pip', actorId: 'pip' }, { id: 'dex', name: 'Dex', actorId: 'dex' }],
      screenplay: { scenes: [{ id: 'scene-1', title: 'Cafe', location: 'cafe', lighting: 'day', cast: ['pip', 'dex'], lines: [
        { speaker: 'pip', text: 'The machine is hovering.', duration: 3 },
        { speaker: 'dex', text: 'Then catch it.', duration: 3 },
        { speaker: 'pip', text: 'It already landed.', duration: 3 },
      ] }] },
      sceneDirections: { 'scene-1': { props: [
        { kind: 'espresso_machine', label: 'hovering espresso machine', x: 1040, y: 590 },
        { kind: 'prop_espresso_machine', label: 'hovering espresso machine', x: 180, y: 590 },
      ] } },
    },
  });
  const props = built.episode.stage.scenes[0].props;
  const machines = props.filter(p => /espresso/i.test(p.label || '') || p.id.includes('vector'));
  assert.ok(machines.length >= 1, JSON.stringify(props));
  assert.ok(machines.every(p => p.kind === 'vector' && p.art), JSON.stringify(machines));
  assert.ok(machines.some(p => /BREW|coffee|espresso/i.test(JSON.stringify(p.art))), JSON.stringify(machines.map(p => p.id)));
  assert.equal(props.some(p => p.kind === 'box' || p.kind === 'counter'), false, JSON.stringify(props));
});

test('human barista descriptions do not select robot rigs when human rigs exist', () => {
  const catalog = {
    characters: [
      { id: 'rigchar_2049_average_robot_medical', name: 'Medical Assistant Robot', group: 'robot', tags: ['robot', 'medical', 'average', 'assistant'] },
      { id: 'casual_barista', name: 'Casual Barista', group: 'human', tags: ['human', 'barista', 'casual', 'apron'] },
    ],
    clothing: [], accessories: [],
  };
  const pip = { id: 'pip', name: 'Pip', role: 'trainee barista', description: 'trainee barista, early 20s, curly hair, bandana' };
  const rig = selectCastRig(pip, catalog, { varyFlip: false, seed: 'pip' });
  assert.equal(rig.base, 'casual_barista');
  assert.doesNotMatch(rig.base, /robot/i);
  const [resolved] = resolveCast([pip], { catalog, seed: 'pip' });
  assert.equal(resolved.rig.base, 'casual_barista');
});

test('gender-aware cast rig selection avoids dress rigs for male descriptions', () => {
  const catalog = {
    characters: [
      { id: 'casual_dresses', name: 'Casual Dresses', group: 'human', tags: ['woman', 'dress', 'skirt'] },
      { id: 'casual_man', name: 'Casual Man', group: 'human', tags: ['man', 'male', 'suit'] },
    ],
    clothing: [], accessories: [],
  };
  const male = { id: 'dex', name: 'Dex', description: 'a tall man, he keeps his sleeves rolled', appearance: 'male barista' };
  const rig = selectCastRig(male, catalog, { varyFlip: false, seed: 'gender' });
  assert.equal(rig.base, 'casual_man');
  const [resolved] = resolveCast([male], { catalog, seed: 'gender' });
  assert.equal(resolved.rig.base, 'casual_man');
});

test('character search synonyms expand wizard to sorcerer', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wizard-search-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'data'), { recursive: true });
  await mkdir(join(root, 'assets', 'characters', 'sorcerer_mage'), { recursive: true });
  await writeFile(join(root, 'assets', 'characters', 'sorcerer_mage', 'rig.json'), '{}');
  await writeFile(join(root, 'data', 'catalog.json'), JSON.stringify({
    characters: [{ id: 'sorcerer_mage', name: 'Sorcerer', group: 'human', tags: ['sorcerer', 'mage'] }],
    clothing: [], accessories: [],
  }));
  const assets = createAssetService({ cacheDir: join(root, 'cache'), root });
  assert.ok(assets.expandSearchTokens('wizard').includes('sorcerer'));
  const hits = await assets.searchCharacters('wizard');
  assert.ok(hits.some(hit => hit.id === 'sorcerer_mage'), JSON.stringify(hits));
});

test('"short" does not force a 9:16 aspect ratio', () => {
  assert.equal(analyzeCreativeBrief('A 30-second comedy short about a cafe').aspectRatio, '16:9');
  assert.equal(parseBriefHints('Make a short about two bakers').aspectRatio, '16:9');
  assert.equal(analyzeCreativeBrief('A vertical 30-second short for TikTok').aspectRatio, '9:16');
  assert.equal(parseBriefHints('A portrait reel about a night baker').aspectRatio, '9:16');
});

test('silent episode lines keep action text through network validation', () => {
  const ep = validateEpisode({
    id: 'ep-silent', title: 'Silent', kind: 'comedy', cast: ['Mara', 'Dex'],
    lines: [
      { speaker: 0, text: 'Watch this.', duration: 2 },
      { speaker: -1, text: '', duration: 2, silent: true, action: 'Push in on the espresso machine.' },
    ],
  });
  assert.equal(ep.lines[1].silent, true);
  assert.equal(ep.lines[1].text, '');
  assert.equal(ep.lines[1].action, 'Push in on the espresso machine.');
});

test('unknown beat errors include valid beat IDs', () => {
  const project = repairProject({ title: 'IDs', scenes: [{ id: 's1', beats: [{ id: 'b_open', duration: 2, actions: [] }] }] }).project;
  const result = applyOps(project, [{ op: 'update_beat', id: 'missing', duration: 3 }]);
  assert.equal(result.ok, false);
  assert.match(String(result.error || result.errors?.[0] || ''), /valid beat IDs: .*b_open/);
});

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const value = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return value;
}

async function readSseStart(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const match = buf.match(/event: start\ndata: ({.*})\n/);
    if (match) {
      reader.cancel().catch(() => {});
      return JSON.parse(match[1]);
    }
  }
  throw new Error('no SSE start event: ' + buf.slice(0, 400));
}

test('/api/chat empty model falls back to the session model, and /favicon.ico is served', { timeout: 30000 }, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'chat-fallback-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.mjs'], {
    env: { ...process.env, DATA_DIR: dir, PORT: String(port), VIEWER_PORT: '', HOSTS: '127.0.0.1', TV_AGENT_PORT: '', ASSETRIZZ_SHA: '' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(async () => {
    if (child.exitCode === null) { child.kill(); await once(child, 'exit'); }
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });
  let ready = false;
  child.stdout.on('data', (chunk) => { if (String(chunk).includes('listening on 127.0.0.1')) ready = true; });
  for (let i = 0; !ready && child.exitCode === null && i < 240; i++) await delay(50);
  assert.equal(ready, true, 'server did not start');

  const fav = await fetch(base + '/favicon.ico');
  assert.equal(fav.status, 200);
  assert.match(fav.headers.get('content-type') || '', /svg/);
  assert.match(await fav.text(), /<svg/);

  const created = await fetch(base + '/api/sessions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'fallback', model: 'opencode-go:hy4-flash' }),
  });
  assert.equal(created.status, 200);
  const sess = await created.json();
  assert.equal(sess.model, 'opencode-go:hy4-flash');

  const chat = await fetch(base + '/api/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: sess.id, message: 'hello', model: '' }),
  });
  assert.equal(chat.status, 200);
  const start = await readSseStart(chat);
  assert.equal(start.model, 'opencode-go:hy4-flash');
  assert.notEqual(start.model, 'opencode-go:iceman-contributor-free');
});

test('revision falls back to deterministic planning when a repaired model plan is still invalid', { timeout: 30000 }, async (t) => {
  const dataDir = await mkdtemp(join(tmpdir(), 'revision-fallback-'));
  t.after(() => rm(dataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  let revisionCalls = 0;
  const catalog = {
    models: [{ id: 'test:flash', modelId: 'flash', provider: 'test', configured: true, name: 'Flash' }],
    providers: [{ id: 'test', name: 'Test', configured: true, keyRequired: false }],
  };
  const dir = createCreativeDirector({
    dataDir,
    getSettings: async () => ({ model: 'test:flash' }),
    getCatalog: async () => catalog,
    createProvider: async () => ({
      async complete({ task, input }) {
        if (task !== 'revision.plan') return { value: builtinMockTask(task, input, input?.project), model: 'test:flash' };
        revisionCalls += 1;
        return {
          value: {
            summary: 'broken plan',
            intent: 'make the opening line funnier and keep the original cafe ending intact',
            operations: [{ op: 'not-a-real-op' }],
          },
          model: 'test:flash',
        };
      },
    }),
  });
  const created = await dir.createProject({
    mode: 'quick',
    provider: { kind: 'mock' },
    brief: 'A 12-second comedy with two characters at a cafe.',
  });
  const done = await dir.whenIdle(created.id, 20000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  const live = dir.getProject(created.id);
  live.provider.kind = 'model';
  live.provider.model = 'test:flash';
  createConversationStore(dataDir).save(live);
  const before = live.episode.lines.map(l => l.text);
  await dir.handleMessage(live, { text: 'Make the opening line funnier' });
  const revised = await dir.whenIdle(created.id, 20000);
  assert.equal(revised.status, 'completed', JSON.stringify(revised.lastError));
  assert.notEqual(revised.job?.status, 'failed');
  assert.ok(revisionCalls >= 1, 'model revision planning should have been attempted');
  assert.ok(revised.activity.some(a => /deterministic revision planning/i.test(a.message || '')), JSON.stringify(revised.activity.slice(-8)));
  assert.notDeepEqual(revised.episode.lines.map(l => l.text), before);
});
