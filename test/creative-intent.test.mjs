import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractCreativeIntent, verifyRequirements, planTargetedCorrections, correctLostRequirements, REQUIREMENT_STATUSES,
  preflightRequirements, requirementFindings,
} from '../lib/creative-intent.mjs';
import { validateReviewFinding } from '../lib/writers-room.mjs';
import { planDirector, extractCreativeIntent as directorExtract } from '../lib/director.mjs';
import { maxTokensForTask, normalizeProviderAttempt, recordProviderAttempt, buildRequest, buildCatalog, resolveModel } from '../lib/providers.mjs';

const ASTRONAUT_BRIEF = 'Create a five-minute comedy about two incompetent astronauts accidentally selling Earth\'s moon to an intergalactic real estate agent. Make the humor dry, give it a retro science-fiction aesthetic and end with a dramatic zoom on the alien.';

test('extractCreativeIntent captures genre, duration, cast, setting, humor, props and ending camera', () => {
  const intent = extractCreativeIntent(ASTRONAUT_BRIEF);
  assert.equal(intent.genre, 'comedy');
  assert.equal(intent.durationSeconds, 300);
  assert.equal(intent.requestedDurationSeconds, 300);
  assert.equal(intent.characters.filter(c => c.role === 'astronaut').length, 2);
  assert.ok(intent.characters.some(c => c.role === 'alien' || c.role === 'real estate agent'));
  assert.match(intent.setting + intent.aesthetic, /retro science fiction/);
  assert.equal(intent.humor, 'dry');
  assert.ok(intent.props.includes('moon'));
  assert.match(intent.ending, /dramatic zoom on the alien/);
  assert.equal(intent.cameraDirections[0].kind, 'zoom');
  assert.equal(intent.cameraDirections[0].dramatic, true);
  assert.ok(intent.requirements.length >= 8);
  assert.equal(directorExtract(ASTRONAUT_BRIEF).genre, 'comedy');
});

test('duration extraction covers 15s, 30s, 60s, 2m, 5m and 10m requests', () => {
  assert.equal(extractCreativeIntent('Make a 15 second comedy').requestedDurationSeconds, 15);
  assert.equal(extractCreativeIntent('Make a thirty-second mystery').requestedDurationSeconds, 30);
  assert.equal(extractCreativeIntent('Make a one-minute documentary').requestedDurationSeconds, 60);
  assert.equal(extractCreativeIntent('Make a two-minute debate').requestedDurationSeconds, 120);
  assert.equal(extractCreativeIntent('Make a five-minute sci-fi episode').requestedDurationSeconds, 300);
  assert.equal(extractCreativeIntent('Make a ten-minute episode').requestedDurationSeconds, 600);
});

test('verifyRequirements never marks success merely because production data exists', () => {
  const intent = extractCreativeIntent(ASTRONAUT_BRIEF);
  const empty = verifyRequirements(intent, {});
  assert.ok(empty.requirements.every(r => REQUIREMENT_STATUSES.includes(r.status)));
  assert.ok(empty.requirements.every(r => r.status === 'unable_to_verify'));
  assert.equal(empty.ok, true);

  const acceptedOnly = verifyRequirements(intent, { accepted: true, operations: [{ op: 'save' }] });
  assert.ok(acceptedOnly.requirements.some(r => r.status !== 'satisfied'));

  const contradicted = verifyRequirements(intent, {
    brief: { genre: 'documentary' },
    screenplay: { scenes: [{ id: 's1', lines: [{ speaker: 'A', text: 'Hello.', duration: 4 }] }] },
    characters: [{ name: 'Narrator', role: 'host' }],
  });
  const duration = contradicted.requirements.find(r => r.id === 'duration');
  assert.equal(duration.status, 'contradicted');
  const zoom = contradicted.requirements.find(r => r.kind === 'camera');
  assert.ok(['unresolved', 'partially_satisfied'].includes(zoom.status));
});

test('camera zoom is satisfied only when keyframes actually change framing', () => {
  const intent = extractCreativeIntent('End with a dramatic zoom on the alien.');
  const mentioned = verifyRequirements(intent, {
    screenplay: { scenes: [{ id: 's1', lines: [{ speaker: null, silent: true, action: 'dramatic zoom', duration: 3 }] }] },
  });
  const cam = mentioned.requirements.find(r => r.kind === 'camera');
  assert.equal(cam.status, 'partially_satisfied');

  const animated = verifyRequirements(intent, {
    screenplay: { scenes: [{ id: 's1', lines: [{ speaker: null, silent: true, action: 'Hold on the alien.', duration: 3, camera: { keyframes: [{ at: 0, zoom: 1 }, { at: 1, zoom: 1.65 }] } }] }] },
  });
  assert.equal(animated.requirements.find(r => r.kind === 'camera').status, 'satisfied');
});

test('lost requirements trigger bounded targeted correction without rewriting dialogue', () => {
  const intent = extractCreativeIntent(ASTRONAUT_BRIEF);
  const production = {
    characters: [{ id: 'a', name: 'Ada', role: 'astronaut' }],
    screenplay: { scenes: [{ id: 's1', lines: [{ speaker: 'Ada', text: 'We should not have listed the moon.', duration: 4 }] }] },
  };
  const report = verifyRequirements(intent, production);
  const plan = planTargetedCorrections(report);
  assert.ok(plan.corrections.length >= 1);
  assert.ok(plan.corrections.length <= 8);
  const corrected = correctLostRequirements(intent, production);
  assert.equal(corrected.production.screenplay.scenes[0].lines[0].text, 'We should not have listed the moon.');
  assert.ok(corrected.applied.length >= 1);
});

test('task-specific token budgets keep 32k for complex DeepSeek stages and tighten classification', () => {
  const model = { id: 'opencode-go:deepseek-v4.1-flash' };
  assert.equal(maxTokensForTask('scene.write', { model }), 32000);
  assert.equal(maxTokensForTask('scene.direction', { model }), 32000);
  assert.equal(maxTokensForTask('brief.interpret', { model }), 8000);
  assert.equal(maxTokensForTask('assistant.reply', { model }), 8000);
  assert.equal(maxTokensForTask('scene.write', { model, requested: 12000 }), 12000);
  assert.equal(maxTokensForTask('brief.interpret', { model, settings: { taskMaxTokens: { 'brief.interpret': 6000 } } }), 6000);
});

test('provider telemetry records tokens, finish reason, fallback loss and authorship', () => {
  const log = [];
  const row = recordProviderAttempt(log, {
    provider: 'opencode-go',
    model: 'opencode-go:deepseek-v4.1-flash',
    task: 'scene.write',
    maxTokens: 32000,
    durationMs: 812,
    finish_reason: 'length',
    retries: 1,
    validationFailures: 1,
    repairAttempts: 1,
    usage: { prompt_tokens: 900, completion_tokens: 32000, completion_tokens_details: { reasoning_tokens: 4100 } },
    fallbackReason: 'truncated_json',
    lostCreativeInfo: ['authored punchline'],
  });
  assert.equal(log.length, 1);
  assert.equal(row.inputTokens, 900);
  assert.equal(row.outputTokens, 32000);
  assert.equal(row.reasoningTokens, 4100);
  assert.equal(row.finishReason, 'length');
  assert.equal(row.fallback.used, true);
  assert.deepEqual(row.fallback.lostCreativeInfo, ['authored punchline']);
  assert.equal(row.authoredBy, 'deterministic-fallback');
  const accepted = normalizeProviderAttempt({ accepted: true, model: 'mock', finishReason: 'stop' });
  assert.equal(accepted.authoredBy, 'model');
  assert.equal(accepted.fallback.used, false);
});

test('buildRequest still defaults to 32000 and can take a task budget', () => {
  const catalog = buildCatalog({ env: { OPENCODE_GO_API_KEY: 'go-secret-key' } });
  const flash = resolveModel(catalog, 'opencode-go:deepseek-v4.1-flash');
  const def = buildRequest(flash, 'sys', [{ role: 'user', content: 'hi' }], {}, { apiKey: 'x' });
  assert.equal(def.body.max_tokens, 32000);
  const tasked = buildRequest(flash, 'sys', [{ role: 'user', content: 'hi' }], { task: 'brief.interpret' }, { apiKey: 'x' });
  assert.equal(tasked.body.max_tokens, 8000);
});

test('suggest-mode Director extracts a production brief instead of failing unrecognized intent', () => {
  const episode = {
    id: 'ep-intent', title: 'Intent', kind: 'comedy', cast: ['A', 'B'],
    lines: [{ speaker: 0, text: 'Hello there friends.', duration: 3, shot: 'auto' }],
  };
  const plan = planDirector({
    mode: 'suggest',
    text: ASTRONAUT_BRIEF,
    episodeId: episode.id,
    network: { revision: 1, episodes: [episode], stations: [], branches: [] },
  });
  assert.equal(plan.intent.id, 'creative.intent');
  assert.equal(plan.creativeIntent.durationSeconds, 300);
  assert.ok(plan.requirementReport.requirements.length >= 8);
});

// ---- brief preflight: a false alarm costs a model call ----------------------------

const scriptOf = (...scenes) => ({ scenes: scenes.map((lines, i) => ({ id: `s${i + 1}`, title: `Scene ${i + 1}`, lines: lines.map(l => (typeof l === 'string' ? { speaker: 'a', text: l } : { speaker: null, silent: true, text: '', ...l })) })) });

test('preflight accepts paraphrased scripts that do what the brief asked', () => {
  const SANDWICH = 'Create a 60-second comedy about a lighthouse keeper and a plumber who argue about a missing sandwich.';
  const cases = [
    [SANDWICH, [{ name: 'Kai', role: 'beacon warden' }, { name: 'Zara', role: 'pipe fitter' }], scriptOf(['My lunch was right here. Somebody took it.', 'I came for the leak, not your lunch.'], ['You have mustard on your wrench.', 'You always blame me.'])],
    ['A short mystery about a detective who finds a stolen clock. End with the detective and the thief becoming friends.', [{ name: 'Mo', role: 'inspector' }], scriptOf(['The watch was taken at noon.'], ['We could share a cab.', { action: 'They walk off side by side.' }])],
    ['Make a comedy about a chef and a food critic. End with a wedding on the moon.', [{ name: 'Al', role: 'head cook' }, { name: 'Di', role: 'restaurant reviewer' }], scriptOf(['Two stars? Two?'], ['I do.', { action: 'The bride throws a ladle across the lunar dust.' }])],
    ['Make a comedy about a robot who is over the moon with its new job, with no narrator and a host of problems.', [{ name: 'Bolt', role: 'android' }], scriptOf(['My first shift!'], ['I love filing.'])],
    ['Make a drama about two sisters who sell the family bakery. End with a birthday cake.', [{ name: 'Jo', role: 'older sister' }, { name: 'Em', role: 'younger sister' }], scriptOf(['We sign the papers today.'], [{ action: 'Em lights one candle on a lopsided dessert.' }])],
    ['Write a comedy where the captain says "Nobody panic!" to a crew named Pip.', [{ name: 'Rex', role: 'skipper' }, { name: 'Pip', role: 'deckhand' }], scriptOf(['Nobody panic.'], ['Too late.'])],
  ];
  for (const [brief, characters, screenplay] of cases) {
    const report = preflightRequirements(extractCreativeIntent(brief), { screenplay, characters, concept: { genre: 'comedy' } });
    assert.deepEqual(requirementFindings(report, screenplay), [], `${brief}\n${JSON.stringify(report.requirements.filter(r => r.status !== 'satisfied'))}`);
  }
});

test('preflight reports what is plainly missing, once, against a real turn', () => {
  const brief = 'Create a mystery about a detective named Odette Vane. She says "The kettle was the witness." Show a map. End with a parade of elephants crossing the frozen harbour.';
  const screenplay = scriptOf(['Good morning.', 'Is it?'], ['I suppose we are done.', 'I suppose so.']);
  const characters = [{ id: 'a', name: 'Lou', role: 'baker' }];
  const report = preflightRequirements(extractCreativeIntent(brief), { screenplay, characters });
  const findings = requirementFindings(report, screenplay);
  assert.deepEqual(findings.map(f => f.findingId.replace(/-\d+$/, '')).sort(), ['brief-character', 'brief-ending', 'brief-line', 'brief-name', 'brief-prop']);
  for (const f of findings) assert.equal(validateReviewFinding(f, screenplay).ok, true, JSON.stringify(validateReviewFinding(f, screenplay)));
  assert.equal(findings.find(f => f.findingId === 'brief-ending').artifactRef.turnId, 's2:turn-02');
  // The brief is never evidence for itself, and a style is not a script defect.
  assert.ok(!findings.some(f => /genre|tone|aesthetic|camera|duration/.test(f.findingId)));
  assert.equal(report.ok, false);
  const fixed = scriptOf(['Odette Vane, detective. Unroll that map.'], ['The kettle was the witness.', { action: 'Elephants cross the frozen harbour in a long parade.' }]);
  assert.deepEqual(preflightRequirements(extractCreativeIntent(brief), { screenplay: fixed, characters }).lost, []);
  assert.equal(preflightRequirements(extractCreativeIntent(brief), {}).lost.length, 0, 'nothing is missing before a script exists');
});
