import test from 'node:test';
import assert from 'node:assert/strict';
import * as graphics from '../lib/graphics.mjs';
import {
  applyGraphicsEdits, detectGraphicsRequest, fitText, graphicsHintSchema, graphicsPromptGuide, parseNumber,
  planEpisodeGraphics, planSceneGraphics, validateGraphicsHints,
} from '../lib/graphics-director.mjs';
import { buildEpisode } from '../lib/conv-scene.mjs';
import { applyRevisionPlan, applyToEpisode, planRevisionDeterministic } from '../lib/conv-revise.mjs';
import { repairCreative, runQA } from '../lib/conv-qa.mjs';

// The shared contract's lanes, so new types are tested with or without the renderer.
const card = (lane, minDuration, variants = [], fields = ['title', 'detail', 'kicker', 'icon', 'items']) => ({ label: 'x', lane, purpose: 'A purpose', minDuration, variants, fields });
const catalog = {
  'lower-third': card('strap', 1.6, ['classic', 'minimal']), scoreboard: card('scoreboard', 3), bumper: card('strap', 1.2), explainer: card('strap', 2.4), ticker: card('strap', 4),
  credits: card('strap', 1.2), chart: card('strap', 2.4), 'coming-up': card('strap', 2), location: card('strap', 1.6), countdown: card('strap', 2), weather: card('strap', 2),
  'title-card': card('full', 2.5, ['center', 'poster', 'strip', 'split']), chapter: card('full', 2, ['numeral']), breaking: card('strap', 3, ['band', 'stack', 'flash']), alert: card('strap', 3),
  quote: card('side', 3), fact: card('side', 3), stat: card('side', 3, ['big', 'ring']), list: card('side', 4), poll: card('side', 4), versus: card('full', 2.5), message: card('side', 3), rating: card('corner', 2.5, ['stars']), 'call-in': card('corner', 3),
};
const cast = [{ id: 'ada', name: 'Ada Quill', role: 'Head librarian' }, { id: 'bo', name: 'Bo Park', role: 'lead', description: 'Bo is a rookie archivist who drops things.' }];
const say = (actorId, text, duration = 5, extra = {}) => ({ actorId, text, duration, ...extra });
const act = (action, duration = 3, extra = {}) => ({ actorId: null, silent: true, text: '', action, duration, ...extra });
const scene = (id, lines, extra = {}) => ({ scene: { id, title: `Scene ${id}`, location: 'studio', lighting: 'day', ...extra }, lines });
// One spoken line in the middle of a scene, away from the title and the ending.
const typesFor = (text, genre = 'news', extra = {}) => planSceneGraphics({ scene: { id: 's' }, lines: [say('ada', 'Good evening to everyone at home.', 5), say('ada', text, 6), say('bo', 'Thank you, Ada, and good night.', 5)], cast, genre, sceneIndex: 1, sceneCount: 3, catalog, introduced: new Set(['ada', 'bo']), ...extra });
const content = cues => cues.filter(c => !['title-card', 'bumper', 'credits', 'lower-third', 'location', 'chapter'].includes(c.type));

test('content graphics appear only when the dialogue contains the material', () => {
  const cases = [
    ['Breaking news: the ferry has slipped its moorings.', 'breaking', c => c.title === 'The ferry has slipped its moorings' && c.kicker === 'Breaking news'],
    ['Sixty-eight percent of residents saw it leave.', 'stat', c => c.items[0].value === 68 && c.title === 'Of residents saw it leave'],
    ['Four thousand people lived on this street.', 'stat', c => c.items[0].value === 4000],
    ['In 1931, the town had a brass band.', 'fact', c => /1931/.test(`${c.kicker} ${c.title}`)],
    ['My father used to say, "A town is just people who have not left."', 'quote', c => c.title === 'My father' && c.detail === 'A town is just people who have not left'],
    ['There are three rules: label it, lock it, never lick it.', 'list', c => c.items.map(i => i.label).join('|') === 'Label it|Lock it|Never lick it'],
    ['Phone lines are open, so vote now: tacos or pizza?', 'poll', c => c.items.length === 2 && c.items.every(i => i.value === undefined)],
    ['The score is Harbor 3, Rovers 2 with a minute left.', 'scoreboard', c => c.title === 'Harbor' && c.scoreA === 3 && c.scoreB === 2],
    ['Dana texted me: "Running late, start without me."', 'message', c => c.title === 'Dana' && /Running late/.test(c.detail)],
    ['Red alert! Something ate the computer.', 'alert', c => c.title === 'Red alert'],
    ['Coming up next: how to calm a nervous boat.', 'coming-up', c => c.title === 'How to calm a nervous boat'],
  ];
  for (const [text, type, check] of cases) {
    const cue = content(typesFor(text)).find(c => c.type === type);
    assert.ok(cue, `${type} missing for: ${text}`);
    assert.ok(check(cue), `${type}: ${JSON.stringify(cue)}`);
  }
});

test('idioms, denials and questions do not become graphics', () => {
  for (const [text, genre] of [
    ['I am one hundred and ten percent sure about this.', 'comedy'], ['I agree one hundred percent with you.', 'comedy'], ['We are breaking up, Bo.', 'drama'],
    ['There is no red alert, everyone sit down.', 'sci-fi'], ['This is not breaking news: he always does that.', 'comedy'], ['Is there a red alert today?', 'comedy'],
    ['She said nothing at all to me.', 'drama'], ['I have three brothers and a dog.', 'comedy'], ['He is the boss versus me.', 'comedy'], ['We can win this vote.', 'news'], ['Coffee or tea?', 'comedy'],
  ]) assert.deepEqual(content(typesFor(text, genre)), [], text);
});

test('one cue per lane, nothing beside a full-screen card, all inside the scene', () => {
  const lines = [say('ada', 'Breaking news: the harbor clock has stopped at noon.', 6), say('bo', 'Sixty-eight percent of residents heard it stop.', 6), say('ada', 'There are three suspects: the gull, the mayor, and the tide.', 6), say('bo', 'My uncle always said, "A clock is only a wheel with opinions."', 6), say('ada', 'Goodnight from all of us here.', 4)];
  for (const genre of ['news', 'documentary', 'comedy', 'drama', 'sci-fi']) for (const using of [catalog, undefined]) {
    const cues = planSceneGraphics({ scene: { id: 's1', location: 'studio' }, lines, cast, genre, title: 'Harbor Ten', catalog: using });
    const lane = c => (using ?? {})[c.type]?.lane ?? (c.type === 'scoreboard' ? 'scoreboard' : graphics.cueCatalog?.[c.type]?.lane ?? 'strap');
    for (const a of cues) {
      assert.ok(a.start >= 0 && a.start + a.duration <= 28.001, JSON.stringify(a));
      for (const b of cues) if (a !== b && a.start < b.start + b.duration - 1e-6 && b.start < a.start + a.duration - 1e-6) {
        assert.notEqual(lane(a), lane(b), `${genre}: ${a.type}/${b.type}`);
        assert.ok(lane(a) !== 'full' && lane(b) !== 'full');
      }
    }
    if (!using) assert.doesNotThrow(() => graphics.normalizeCues(cues));
  }
});

test('graphics stay off the punchline and off emotional close-ups', () => {
  const joke = planSceneGraphics({ scene: { id: 's' }, lines: [say('ada', 'Tell me what happened to the soup.', 5), say('bo', 'There are three suspects: you, me, and the spoon.', 5)], cast, genre: 'comedy', sceneIndex: 1, sceneCount: 3, catalog, introduced: new Set() });
  assert.ok(joke.every(c => c.start + c.duration <= 5.001), JSON.stringify(joke));
  const tears = typesFor('My mother used to say, "Leave the lamp on for them."', 'documentary', { lines: [say('bo', 'Please go on.', 4), say('ada', 'My mother used to say, "Leave the lamp on for them."', 6, { action: 'Tears fill her eyes.' }), say('bo', 'We did.', 4)] });
  assert.deepEqual(content(tears), []);
});

test('restraint: silent films and minimal looks carry fewer graphics', () => {
  const lines = [say('ada', 'There are three rules: label it, lock it, never lick it.', 6), say('bo', 'I only broke two of them.', 5), say('ada', 'Then go and mend the third.', 5)];
  const plan = look => planSceneGraphics({ scene: { id: 's' }, lines, cast, genre: 'sci-fi', look, title: 'Second Shift', catalog });
  assert.ok(plan('minimal-vector').length < plan('science-fiction').length);
  const silent = planEpisodeGraphics({ scenes: [scene('a', [act('Bo sets down one slice.'), act('Both reach.')]), scene('b', [act('They share it under a lamp.'), act('A dog takes it.')], { location: 'street' })], cast, genre: 'silent visual comedy', title: 'The Last Slice', catalog });
  assert.deepEqual(silent.cues.map(c => c.type).filter(t => !['title-card', 'location', 'credits'].includes(t)), []);
});

test('places are named only when the story moves, and names once', () => {
  const talk = (a, b) => [say('ada', a, 5), say('bo', b, 5), say('ada', 'Then we are agreed about that.', 5)];
  const { cues } = planEpisodeGraphics({ genre: 'mystery', cast, title: 'Stacks', catalog, scenes: [
    scene('a', talk('I would like to see the ledger.', 'It is not where I left it.'), { title: 'The Reading Room', location: 'library' }),
    scene('b', talk('Still no ledger on this shelf.', 'Keep looking along the wall.'), { title: 'More Trouble', location: 'library' }),
    scene('c', talk('The rain has not let up at all.', 'Nor has the caretaker, I see.'), { title: 'Outside the Library', location: 'street' }),
    scene('d', talk('Here we are again among the books.', 'And there is the ledger itself.'), { title: 'Back Inside', location: 'library' }),
    scene('e', talk('You kept it all this time then.', 'I read it every single evening.'), { title: 'Three Days Later', location: 'library' }),
  ] });
  const places = cues.filter(c => ['location', 'chapter'].includes(c.type));
  assert.deepEqual(places.map(c => Math.floor(c.start / 15)), [2, 4], JSON.stringify(places));
  assert.equal(places[0].title, 'Outside the Library');
  assert.match(`${places[1].title} ${places[1].detail}`, /Three days later/i);
  const straps = cues.filter(c => c.type === 'lower-third');
  assert.deepEqual(straps.map(c => c.title).sort(), ['Ada Quill', 'Bo Park']);
  assert.equal(straps.find(c => c.title === 'Bo Park').detail, 'Rookie archivist', 'an empty role falls back to the description');
});

test('copy comes from the script, whole, and never uses filler', () => {
  const { cues } = planEpisodeGraphics({ scenes: [scene('a', [act('Dust moves down the street.', 4), say('ada', 'Nobody has been here in years.', 5)])], cast, genre: 'documentary', title: 'The Town', tagline: 'What the mine left behind', catalog });
  assert.equal(cues[0].type, 'title-card');
  assert.equal(cues[0].detail, 'What the mine left behind');
  assert.equal(cues.at(-1).type, 'credits');
  assert.match(cues.at(-1).detail, /Ada Quill/);
  assert.doesNotMatch(JSON.stringify(cues), /inspector|fictional presentation|original (local|presentation)|THE END/i);
  assert.equal(fitText('A very long sentence that goes on without a single natural stopping place', 30), '');
  assert.equal(fitText('It was late, and nobody in the whole building had thought to check', 20), 'It was late');
  assert.equal(parseNumber('sixty-eight'), 68); assert.equal(parseNumber('1,200'), 1200); assert.equal(parseNumber('$3 million'), 3e6);
  // A full-screen title may not swallow a short first line.
  assert.equal(planSceneGraphics({ scene: { id: 'a' }, lines: [say('ada', 'Hello there everyone.', 3), say('bo', 'Hello to you.', 4)], cast, title: 'The Town', catalog })[0].type, 'bumper');
});

test('a hint must be well formed, grounded and never fails the episode', () => {
  const lines = [say('ada', 'The vote was 41 to 12 in favour of the lamp.', 5), say('bo', 'The lamp did not campaign.', 4)];
  const check = hints => validateGraphicsHints(hints, { scene: { id: 's' }, lines, cast, catalog });
  assert.equal(check([{ type: 'fact', line: 0, title: 'The vote was 41 to 12' }]).hints.length, 1);
  for (const [bad, why] of [[{ type: 'hologram', title: 'x' }, /unknown type/], [{ type: 'fact', title: 'Aliens built the pyramids' }, /not in the scene/], [{ type: 'credits', title: 'The lamp' }, /automatically/], [{ type: 'fact', title: '' }, /no usable title/],
    [{ type: 'poll', title: 'The vote' }, /items/], [{ type: 'poll', title: 'The vote', items: [{ label: 'Lamp', value: 90 }, { label: 'Vote', value: 10 }] }, /numbers/], ['nonsense', /object/], [null, /object/]]) {
    const out = check([bad]); assert.equal(out.hints.length, 0, JSON.stringify(bad)); assert.match(out.rejected[0].reason, why);
  }
  for (const junk of ['ticker', { a: 1 }, 7]) assert.equal(check(junk).hints.length, 0);
  assert.doesNotThrow(() => planSceneGraphics({ scene: { id: 's' }, lines, cast, hints: [null, { type: 'fact', line: 99, title: 'The lamp' }, 4], catalog }));
  const used = planSceneGraphics({ scene: { id: 's' }, lines: [say('ada', 'We should begin with the count.', 5), ...lines, say('ada', 'Good night.', 4)], cast, genre: 'news', sceneIndex: 1, sceneCount: 3, introduced: new Set(['ada', 'bo']), hints: [{ type: 'fact', line: 1, title: 'The vote was 41 to 12' }], catalog });
  assert.ok(used.some(c => c.type === 'fact' && c.start >= 5 && c.start < 10));
});

test('the prompt and schema follow the catalog', () => {
  assert.match(graphicsPromptGuide(catalog), /breaking \(A purpose\)/);
  assert.doesNotMatch(graphicsPromptGuide(catalog), /title-card \(/);
  assert.deepEqual(graphicsHintSchema(catalog).anyOf[0].items.properties.type.enum.filter(t => ['credits', 'title-card', 'lower-third'].includes(t)), []);
  assert.ok(graphicsHintSchema().anyOf[0].items.properties.type.enum.every(t => graphics.cueTypes.includes(t)));
});

test('requests about graphics are read apart from the story', () => {
  const read = text => detectGraphicsRequest(text).requests.map(r => [r.action, r.cueType]);
  assert.deepEqual(read('add a breaking news banner in scene 2'), [['add', 'breaking']]);
  assert.deepEqual(read('Remove the ticker.'), [['remove', 'ticker']]);
  assert.deepEqual(read('make the title card bigger'), [['update', 'title-card']]);
  assert.deepEqual(read('remove all the graphics'), [['remove', 'all']]);
  assert.deepEqual(read('add a quote card and remove the lower thirds'), [['add', 'quote'], ['remove', 'lower-third']]);
  assert.equal(detectGraphicsRequest('change the title card to say "Lights Out"').requests[0].title, 'Lights Out');
  for (const text of ['add a breaking news scene', 'replace scene 2 with a breaking news broadcast', 'make the ending warmer', "don't remove the credits", 'remove the music', 'make it look noir', 'What does the ticker say?']) assert.deepEqual(read(text), [], text);
  const mixed = detectGraphicsRequest('Make the title card noir and make it night in scene 1');
  assert.equal(mixed.requests.length, 1); assert.match(mixed.rest, /night in scene 1/); assert.doesNotMatch(mixed.rest, /noir/);
});

test('edits: added words come from the scene, numbers are never invented', () => {
  const spans = [{ id: 'a', start: 0, end: 12, scene: { id: 'a', title: 'Desk', summary: 'Ada opens the show.' }, lines: [say('ada', 'Good evening to everyone.', 6), say('bo', 'Good evening, Ada.', 6)] },
    { id: 'b', start: 12, end: 24, scene: { id: 'b', title: 'Dock', summary: 'A ferry drifts out to sea.' }, lines: [say('bo', 'The ferry is leaving without us.', 6), say('ada', 'Wave to it, Bo.', 6)] }];
  const base = [{ type: 'bumper', start: 0, duration: 2.4, title: 'Harbor Ten', detail: '' }, { type: 'location', start: 12.1, duration: 2.8, title: 'Dock', detail: '' }, { type: 'credits', start: 22, duration: 2, title: 'Harbor Ten', detail: '' }];
  const edit = (e, cues = base) => applyGraphicsEdits(cues, [e], { spans, cast, genre: 'news', title: 'Harbor Ten', catalog });
  const added = edit({ action: 'add', cueType: 'breaking', sceneId: 'b' }).cues.find(c => c.type === 'breaking');
  assert.equal(added.title, 'A ferry drifts out to sea'); assert.ok(added.start >= 12 && added.start + added.duration <= 24);
  const refused = edit({ action: 'add', cueType: 'stat' });
  assert.equal(refused.cues.length, 3); assert.match(refused.notes[0], /from you/);
  assert.deepEqual(edit({ action: 'add', cueType: 'stat', title: '340 people waved' }).cues.find(c => c.type === 'stat').items, [{ label: 'people', value: 340 }]);
  const bigger = edit({ action: 'update', cueType: 'title-card', size: 'bigger' });
  assert.equal(bigger.cues[0].type, 'title-card'); assert.ok(bigger.changed.length);
  assert.match(edit({ action: 'remove', cueType: 'ticker' }).notes[0], /no ticker/);
  assert.equal(edit({ action: 'remove', cueType: 'location', sceneId: 'a' }).cues.length, 3, 'a scene request leaves other scenes alone');
});

const project = () => ({
  id: 'cp-g', title: 'Harbor Ten', brief: { raw: 'news', structured: { genre: 'news' } },
  creative: {
    concept: { title: 'Harbor Ten', genre: 'news', tagline: 'The harbor, as it happens' }, characters: [{ id: 'ada', name: 'Ada Quill', role: 'Anchor' }, { id: 'bo', name: 'Bo Park', role: 'Reporter' }],
    screenplay: { scenes: [
      { id: 's1', title: 'The News Desk', location: 'studio', lighting: 'night', summary: 'Ada opens the show.', cast: ['ada'], lines: [{ speaker: 'ada', text: 'Good evening and welcome to the late edition.', duration: 5 }, { speaker: 'ada', text: 'We go live to the pier in a moment.', duration: 4 }] },
      { id: 's2', title: 'Pier Nine', location: 'street', lighting: 'night', summary: 'A ferry drifts out to sea.', cast: ['bo'], lines: [{ speaker: 'bo', text: 'Ada, the ferry is leaving without anybody on it.', duration: 5 }, { speaker: 'bo', text: 'It waved, and I waved back at it.', duration: 5 }] },
    ] },
  },
});

test('natural-language requests change the episode, survive a rebuild and pass QA', () => {
  const p = project(); p.episode = buildEpisode(p).episode;
  const run = (text, state) => {
    const { plan } = planRevisionDeterministic(text, state);
    const applied = applyRevisionPlan(state, plan);
    assert.equal(applied.requiresRebuild, false, `${text} should not rebuild the picture`);
    const patched = applyToEpisode(state.episode, plan, state);
    assert.deepEqual(patched.episode.lines, state.episode.lines);
    assert.deepEqual(patched.episode.stage, state.episode.stage);
    return { ...state, creative: applied.creative, episode: patched.episode };
  };
  const urgent = c => (c.type === 'breaking' && /ferry/.test(c.title)) || (c.type === 'ticker' && /ferry/.test(c.detail));
  let state = run('add a breaking news banner in scene 2', p);
  const start = state.episode.lines.filter(l => l.sceneId === 's1').reduce((n, l) => n + l.duration, 0);
  assert.ok(state.episode.cues.some(c => urgent(c) && c.start >= start));
  assert.ok(buildEpisode(state).episode.cues.some(c => urgent(c) && c.start >= start), 'a later rebuild must keep the banner');
  state = run('remove the credits', state);
  assert.ok(!state.episode.cues.some(c => c.type === 'credits'));
  assert.ok(!runQA(state.episode, state).issues.some(i => i.id === 'graphics.missingCredits'));
  const repaired = repairCreative(state, state.episode, runQA(state.episode, state));
  assert.ok(!repaired.episode.cues.some(c => c.type === 'credits'), 'QA must not put back what the user removed');
  state = run('put the credits back: add the credits', state);
  assert.ok(state.episode.cues.some(c => c.type === 'credits'));
});

test('built episodes pass graphics QA and an exit at a scene doorway still builds', () => {
  const p = project();
  p.creative.sceneDirections = { s1: { graphics: [{ type: 'hologram' }, { type: 'explainer', line: 1, title: 'Live to the pier' }], graphicsSource: 'model' } };
  const { episode, report } = buildEpisode(p);
  assert.ok(!runQA(episode, p).issues.some(i => i.id.startsWith('graphics.')), JSON.stringify(runQA(episode, p).issues));
  assert.ok(!report.warnings.some(w => /Validation repair/.test(w)));
  const exit = project();
  exit.creative.screenplay.scenes = [
    { id: 'a', title: 'A', location: 'library', cast: ['ada', 'bo'], lines: [{ speaker: 'ada', text: 'One moment, please.', duration: 4 }, { speaker: 'bo', text: 'Of course.', duration: 4 }] },
    { id: 'b', title: 'B', location: 'archive', cast: ['ada', 'bo'], lines: [{ speaker: 'ada', text: 'The door was locked.', duration: 3.5 }, { speaker: 'bo', text: 'It is open now.', duration: 4.5 }, { speaker: 'ada', text: 'So it is, Bo.', duration: 3 }] },
    { id: 'c', title: 'C', location: 'street', cast: ['ada'], lines: [{ speaker: 'ada', text: 'Good night, archive.', duration: 4 }] },
  ];
  assert.doesNotThrow(() => buildEpisode(exit));
});
