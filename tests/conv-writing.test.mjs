// Fast, deterministic tests for lib/conv-writing.mjs (no model calls, no network).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREATIVE_TASKS, TASK_GUIDANCE, QUALITY_RULES, LOCATION_VOCAB, GENRES, MOCK_SOURCE, MOCK_LABEL,
  MAX_LINE_CHARS, MAX_CPS, MAX_WPM, MIN_WPM, MAX_SCENES, MAX_CAST,
  mockCreativeTask, reviewScreenplay, repairScreenplay, screenplayStats,
  analyzeCreativeBrief, splitSceneDurations, generateScene, normalizeLineKey,
} from '../lib/conv-writing.mjs';

const SCIFI_PROMPT = 'A five-minute sci-fi comedy about a robot cafeteria on a moon base';
const MYSTERY_PROMPT = 'A three-minute mystery in a dusty library where a rare book vanishes during a storm';

function assertLabelled(result, task) {
  assert.equal(result.mock, true, `${task}: mock flag`);
  assert.equal(result.source, MOCK_SOURCE, `${task}: mock source`);
  assert.equal(result.task, task, `${task}: task echo`);
  assert.doesNotThrow(() => JSON.stringify(result), `${task}: JSON-serialisable`);
}

// Mirrors the engine flow: interpret -> concept -> cast -> visual -> outline -> scene.write x N -> review.
function buildEpisode(prompt, { passExistingScenes = true } = {}) {
  const brief = mockCreativeTask('brief.interpret', { brief: prompt });
  const concept = mockCreativeTask('concept', { brief });
  const cast = mockCreativeTask('cast', { brief, concept });
  const visual = mockCreativeTask('visual', { brief, concept, characters: cast.characters });
  const outline = mockCreativeTask('outline', { brief, concept, characters: cast.characters });
  const scenes = [];
  for (const scene of outline.scenes) {
    const input = { brief, concept, visual, outline, characters: cast.characters, scene };
    if (passExistingScenes) input.existingScenes = scenes;
    const written = mockCreativeTask('scene.write', input);
    // Engine-facing screenplay scene shape (no duplicate scene alias needed in the array).
    scenes.push({ id: written.id, index: written.index, title: written.title, location: written.location, lighting: written.lighting, set: written.set, cast: written.cast, targetSeconds: written.targetSeconds, lines: written.lines });
  }
  const screenplay = { scenes };
  const review = reviewScreenplay({ scenes, characters: cast.characters, targetDuration: brief.durationSeconds, concept, outline });
  return { brief, concept, cast, visual, outline, scenes, screenplay, review };
}

function assertValidLines(scenes, characters) {
  const roster = new Set(characters.flatMap(c => [c.name.toLowerCase(), c.id.toLowerCase()]));
  let spoken = 0; let silent = 0; const speakers = new Set(); const seen = new Set();
  for (const scene of scenes) {
    assert.ok(LOCATION_VOCAB.includes(scene.location), `allowed location: ${scene.location}`);
    for (const line of scene.lines) {
      assert.ok(Number.isFinite(line.duration) && line.duration >= 1 && line.duration <= 30, `duration bounds: ${line.duration}`);
      if (line.speaker == null) {
        silent++;
        assert.equal(line.text, '', 'silent line text is empty');
        assert.ok(String(line.action || '').trim().length > 0, 'action line has an action description');
        assert.equal(line.silent, true);
        continue;
      }
      spoken++;
      assert.ok(roster.has(String(line.speaker).toLowerCase()), `known speaker: ${line.speaker}`);
      assert.ok(line.text.trim().length > 0, 'spoken line has text');
      assert.ok(Array.from(line.text).length <= MAX_LINE_CHARS, 'line text <= 240 chars');
      const chars = Array.from(line.text).length;
      const words = line.text.trim().split(/\s+/).filter(Boolean).length;
      assert.ok(chars / line.duration <= MAX_CPS, `cps <= 20 (${chars / line.duration})`);
      assert.ok((words * 60) / line.duration <= MAX_WPM, `wpm <= 210 (${(words * 60) / line.duration})`);
      assert.ok(!(line.duration >= 5 && (words * 60) / line.duration < MIN_WPM), 'long lines are not too slow');
      const key = normalizeLineKey(line.text);
      assert.ok(!seen.has(key), `no duplicate line: ${line.text}`);
      seen.add(key);
      if (line.emotion) assert.ok(['neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy'].includes(line.emotion));
      speakers.add(line.speaker);
    }
  }
  assert.ok(spoken >= 3, 'at least three spoken lines');
  assert.ok(silent >= 1, 'at least one silent/action line');
  return { spoken, silent, speakers };
}

test('exports: task constants, guidance strings and limits', () => {
  assert.deepEqual(CREATIVE_TASKS, [
    'brief.interpret', 'concept', 'outline', 'cast', 'visual', 'scene.write', 'script.review', 'scene.revise',
    'scene.breakdown', 'scene.direction', 'qa.review', 'revision.plan', 'assistant.reply',
  ]);
  assert.equal(Object.keys(TASK_GUIDANCE).length, CREATIVE_TASKS.length);
  for (const task of CREATIVE_TASKS) {
    assert.equal(typeof TASK_GUIDANCE[task], 'string');
    assert.ok(TASK_GUIDANCE[task].length > 60, `${task} guidance is useful`);
  }
  assert.ok(QUALITY_RULES.length >= 6 && QUALITY_RULES.every(r => typeof r === 'string'));
  assert.deepEqual([...LOCATION_VOCAB].sort(), ['apartment', 'banquet', 'cafe', 'classroom', 'kitchen', 'library', 'park', 'restaurant', 'street', 'studio']);
  assert.deepEqual([...GENRES].sort(), ['comedy', 'commercial', 'documentary', 'drama', 'educational', 'mystery', 'news', 'sci-fi', 'talk']);
  assert.equal(MOCK_LABEL.toLowerCase().includes('mock'), true);
  assert.equal(MOCK_SOURCE, 'deterministic-mock');
  assert.throws(() => mockCreativeTask('unknown.task', {}), /Unknown creative task/);
});

test('every mock task returns a labelled, JSON-safe shape (including partial inputs)', () => {
  const briefText = 'A two-minute mystery in a library about a missing map';
  const brief = mockCreativeTask('brief.interpret', { brief: briefText });
  const concept = mockCreativeTask('concept', { brief });
  const cast = mockCreativeTask('cast', { brief, concept });
  const visual = mockCreativeTask('visual', { brief, concept, characters: cast.characters });
  const outline = mockCreativeTask('outline', { brief, concept, characters: cast.characters });
  const scene = mockCreativeTask('scene.write', { brief, concept, visual, outline, characters: cast.characters, scene: outline.scenes[0] });
  const scenes = [scene];
  const qaInput = { brief, concept, outline, characters: cast.characters, scenes, targetDuration: brief.durationSeconds };
  const inputs = {
    'brief.interpret': { brief: briefText },
    'concept': { brief, concept: undefined },
    'outline': { brief, concept, characters: cast.characters },
    'cast': { brief, concept },
    'visual': { brief, concept, characters: cast.characters },
    'scene.write': { brief, concept, outline, characters: cast.characters, scene: outline.scenes[0] },
    'script.review': qaInput,
    'scene.revise': { brief, outline, characters: cast.characters, scene: outline.scenes[0], note: 'make it funnier' },
    'scene.breakdown': { brief, concept, visual, characters: cast.characters, scenes },
    'scene.direction': { brief, concept, visual, characters: cast.characters, scene: outline.scenes[0] },
    'qa.review': qaInput,
    'revision.plan': { request: 'make it funnier', characters: cast.characters, outline },
    'assistant.reply': { message: 'hello', project: { title: concept.title, creative: { concept, characters: cast.characters, outline } } },
  };
  assert.deepEqual(Object.keys(inputs).sort(), [...CREATIVE_TASKS].sort());
  for (const task of CREATIVE_TASKS) {
    const result = mockCreativeTask(task, inputs[task]);
    assertLabelled(result, task);
  }
  // Shapes.
  assert.equal(brief.genre, 'mystery');
  assert.equal(brief.durationSeconds, 120);
  assert.equal(brief.title, brief.title.trim());
  assert.ok(brief.locations.includes('library'));
  for (const key of ['title', 'logline', 'premise', 'setting', 'locations', 'conflict', 'stakes', 'resolution', 'twist', 'hook', 'tagline', 'artDirection', 'palette', 'format', 'characters']) assert.ok(concept[key] !== undefined, `concept.${key}`);
  assert.equal(concept.format.durationSeconds, 120);
  assert.equal(concept.format.genre, 'mystery');
  assert.ok(['news', 'talk', 'comedy', 'game', 'documentary'].includes(concept.format.kind));
  assert.equal(cast.characters.length, brief.castSize);
  for (const ch of cast.characters) for (const key of ['id', 'name', 'role', 'archetype', 'personality', 'want', 'flaw', 'appearance', 'voice', 'color']) assert.ok(ch[key], `character.${key}`);
  for (const key of ['artDirection', 'style', 'medium', 'palette', 'colors', 'lighting', 'era', 'backdropStyle', 'camera', 'locationLooks', 'characterLooks', 'notes']) assert.ok(visual[key] !== undefined, `visual.${key}`);
  assert.ok(visual.colors.every(c => /^#[0-9a-f]{6}$/i.test(c)));
  assert.equal(outline.scenes.length, brief.sceneCount);
  assert.equal(outline.totalSeconds, brief.durationSeconds);
  assert.equal(outline.scenes.reduce((a, s) => a + s.targetSeconds, 0), brief.durationSeconds);
  for (const s of outline.scenes) {
    assert.ok(LOCATION_VOCAB.includes(s.location));
    assert.ok(['day', 'dusk', 'night'].includes(s.lighting));
    assert.ok(s.set.length > 20 && s.cast.length >= 1);
    assert.ok(Array.isArray(s.beats) && s.beats.length >= 2);
    assert.ok(s.cast.every(name => cast.characters.some(c => c.name === name)), 'outline cast names come from the cast list');
  }
  for (const key of ['id', 'index', 'title', 'location', 'lighting', 'set', 'cast', 'targetSeconds', 'summary', 'lines']) assert.ok(scene[key] !== undefined, `scene.${key}`);
  assert.deepEqual(scene.scene.lines, scene.lines);
  assert.ok(Array.isArray(scene.lines) && scene.lines.length >= 3);
  // script.review / qa.review shapes.
  const sr = inputs['script.review'];
  assert.ok(['accept', 'revise'].includes(mockCreativeTask('script.review', sr).verdict));
  const qaOut = mockCreativeTask('qa.review', qaInput);
  assert.equal(typeof qaOut.ok, 'boolean');
  assert.ok(Array.isArray(qaOut.checks) && qaOut.checks.every(c => typeof c.id === 'string' && typeof c.ok === 'boolean'));
  // scene.breakdown.
  const bd = mockCreativeTask('scene.breakdown', inputs['scene.breakdown']);
  assert.ok(Array.isArray(bd.scenes) && bd.scenes.length === 1);
  const allowedProps = ['cup', 'table', 'chair', 'sign', 'mic', 'plant', 'counter', 'box', 'bench', 'lamp', 'cake', 'dishwasher', 'fridge', 'carton', 'tray', 'bouquet', 'balloons', 'podium', 'clipboard', 'pot', 'ladle', 'bowl', 'phone', 'vector'];
  for (const s of bd.scenes) {
    assert.ok(s.props.length >= 1 && s.props.every(p => allowedProps.includes(p.kind)));
    assert.ok(s.resources.some(r => r.kind === 'scene'));
    assert.ok(s.cast.every(c => c.id && c.name));
    assert.equal(s.castIds.length, s.cast.length);
  }
  assert.ok(bd.resources.length >= bd.scenes.length);
  // scene.direction.
  const dir = mockCreativeTask('scene.direction', inputs['scene.direction']);
  assert.equal(dir.sceneId, outline.scenes[0].id);
  assert.ok(dir.placements.length >= 1 && dir.placements.length <= 4);
  for (const p of dir.placements) {
    assert.ok(p.actorId && p.characterId && p.name);
    assert.ok(p.x >= 160 && p.x <= 1120, 'actor inside stage x bounds');
    assert.ok(p.y >= 480 && p.y <= 620, 'actor inside stage y bounds');
    assert.equal(typeof p.flip, 'boolean');
  }
  const xs = dir.placements.map(p => p.x);
  assert.equal(new Set(xs).size, xs.length, 'no overlapping actor x positions');
  assert.ok(dir.backdrop && dir.backdrop.description.includes(outline.scenes[0].location) === false ? dir.backdrop.description.length > 20 : true);
  assert.ok(dir.camera.coverage.length >= 1 && dir.camera.openingShot === 'wide');
  assert.ok(Array.isArray(dir.soundEvents) && dir.soundEvents.some(e => e.kind === 'ambience'));
  assert.ok(dir.soundEvents.every(e => e.kind !== 'voice'), 'no voice cues');
  assert.ok(Object.keys(dir.performanceHints).length === dir.placements.length);
  // Partial / empty inputs never throw for any task.
  for (const task of CREATIVE_TASKS) {
    for (const partial of [{}, undefined, null, 'A tiny mystery in a library']) {
      const out = mockCreativeTask(task, partial);
      assertLabelled(out, task);
    }
  }
});

test('300s sci-fi comedy sample: duration, scenes, cast and location variety, valid lines, review accept', () => {
  const ep = buildEpisode(SCIFI_PROMPT);
  const { brief, concept, cast, outline, scenes, review } = ep;
  assert.equal(brief.genre, 'sci-fi');
  assert.ok(brief.blend.includes('comedy'));
  assert.equal(brief.durationSeconds, 300);
  assert.equal(brief.aspectRatio, '16:9');
  assert.equal(brief.title.length > 3, true);
  assert.equal(brief.keywords.includes('robot'), true);
  assert.equal(outline.scenes.length, 7, '300s scales to 7 scenes');
  assert.equal(concept.format.durationSeconds, 300);
  assert.equal(concept.artDirection, 'science-fiction');

  // Cast: 4 distinct characters with distinct facets.
  assert.equal(cast.characters.length, 4);
  assert.ok(cast.characters.length >= 1 && cast.characters.length <= MAX_CAST);
  for (const key of ['name', 'personality', 'want', 'flaw', 'appearance', 'role', 'voice']) {
    assert.equal(new Set(cast.characters.map(c => c[key])).size, cast.characters.length, `distinct ${key}`);
  }

  // Locations/sets: several original sets from the allowed vocabulary.
  const usedLocations = new Set(scenes.map(s => s.location));
  assert.ok(usedLocations.size >= 3, `at least 3 distinct locations, got ${[...usedLocations]}`);
  for (const s of scenes) {
    assert.ok(LOCATION_VOCAB.includes(s.location));
    assert.ok(s.set.length > 30, 'custom set description');
  }
  const uniqueSets = new Set(scenes.map(s => s.set));
  assert.ok(uniqueSets.size >= Math.min(scenes.length, 5), 'sets vary between scenes');
  // The primary location keyword in the brief (cafeteria) maps to the galley-style kitchen set.
  assert.equal(scenes[0].location, 'kitchen');
  assert.ok(/galley|fabricator|cafeteria|food/i.test(scenes[0].set), `sci-fi set is specific: ${scenes[0].set}`);

  // Lines: 60-80 total for 300s, exact duration, mixed spoken/silent, varied voices.
  const totalLines = scenes.reduce((a, s) => a + s.lines.length, 0);
  assert.ok(totalLines >= 60 && totalLines <= 80, `expected 60-80 lines, got ${totalLines}`);
  const shape = assertValidLines(scenes, cast.characters);
  assert.ok(shape.spoken >= 40 && shape.silent >= 8, `mix of spoken (${shape.spoken}) and silent (${shape.silent})`);
  assert.equal(shape.speakers.size, cast.characters.length, 'every cast member speaks');
  const stats = screenplayStats(scenes);
  assert.equal(stats.durationSeconds, 300);
  assert.equal(stats.lines, totalLines);
  assert.equal(stats.spokenLines, shape.spoken);
  assert.ok(stats.avgCps > 5 && stats.avgCps <= MAX_CPS);
  assert.ok(stats.avgLineSeconds >= 2.5 && stats.avgLineSeconds <= 7);
  for (const s of scenes) {
    const sum = s.lines.reduce((a, l) => a + l.duration, 0);
    assert.equal(sum, s.targetSeconds, `scene ${s.id} hits its target`);
  }
  assert.equal(scenes.reduce((a, s) => a + s.targetSeconds, 0), 300);
  // Review accepts it.
  assert.equal(review.verdict, 'accept', JSON.stringify(review.issues));
  assert.deepEqual(review.issues.filter(i => i.severity === 'error'), []);
  assert.equal(review.stats.scenes, 7);
  assert.equal(review.stats.durationSeconds, 300);
  // QA gate accepts too.
  const qaOut = mockCreativeTask('qa.review', { brief, concept, outline, characters: cast.characters, scenes, targetDuration: 300 });
  assert.equal(qaOut.ok, true);
  assert.equal(qaOut.verdict, 'accept');
  // Scene targets scale with duration.
  assert.equal(splitSceneDurations(300, 7).reduce((a, b) => a + b, 0), 300);
  assert.equal(splitSceneDurations(60, 2).length, 2);
  assert.equal(splitSceneDurations(8, 1)[0], 8);
});

test('180s mystery differs materially from the sci-fi sample and still validates', () => {
  const scifi = buildEpisode(SCIFI_PROMPT);
  const mystery = buildEpisode(MYSTERY_PROMPT);
  assert.equal(mystery.brief.genre, 'mystery');
  assert.equal(mystery.brief.durationSeconds, 180);
  assert.equal(mystery.brief.sceneCount, 4, '180s scales to 4 scenes');
  assert.equal(mystery.outline.scenes.length, 4);
  assert.equal(mystery.review.verdict, 'accept', JSON.stringify(mystery.review.issues));
  assert.equal(mystery.review.stats.durationSeconds, 180);
  assertValidLines(mystery.scenes, mystery.cast.characters);
  // Story.
  assert.notEqual(mystery.brief.title, scifi.brief.title);
  assert.notEqual(mystery.concept.premise, scifi.concept.premise);
  assert.notEqual(mystery.concept.logline, scifi.concept.logline);
  assert.ok(/library|book|storm|archiv/i.test(`${mystery.concept.logline} ${mystery.concept.premise} ${mystery.outline.scenes[0].set}`));
  assert.equal(mystery.concept.artDirection, 'noir');
  assert.equal(mystery.concept.format.lighting !== scifi.concept.format.lighting, true);
  // Characters.
  const sciNames = scifi.cast.characters.map(c => c.name);
  const mysNames = mystery.cast.characters.map(c => c.name);
  assert.notDeepEqual(mysNames, sciNames);
  assert.equal(new Set(mystery.cast.characters.map(c => c.role)).size, mystery.cast.characters.length);
  assert.ok(mystery.cast.characters.some(c => /detective|suspect|inspector|witness|archivist|culprit/.test(c.role)));
  // Locations.
  assert.equal(mystery.scenes[0].location, 'library');
  assert.notDeepEqual(mystery.scenes.map(s => s.location), scifi.scenes.map(s => s.location));
  assert.notEqual(mystery.scenes[0].set, scifi.scenes[0].set);
  // Dialogue text differs.
  const sciTexts = new Set(scifi.scenes.flatMap(s => s.lines.map(l => l.text)));
  const overlap = mystery.scenes.flatMap(s => s.lines.map(l => l.text)).filter(t => t && sciTexts.has(t));
  assert.ok(overlap.length <= 1, `scripts do not reuse each other's lines (overlap ${overlap.length})`);
  // Line counts follow duration: 180s has fewer scenes and fewer lines than 300s.
  const mysLines = mystery.scenes.reduce((a, s) => a + s.lines.length, 0);
  const sciLines = scifi.scenes.reduce((a, s) => a + s.lines.length, 0);
  assert.ok(mysLines < sciLines);
});

test('"funny cartoon surprise me" works and produces a kids-friendly animated comedy', () => {
  const brief = mockCreativeTask('brief.interpret', { brief: 'funny cartoon surprise me' });
  assert.equal(brief.genre, 'comedy');
  assert.equal(brief.animation, true);
  assert.equal(brief.artDirection, 'cartoon');
  assert.equal(brief.durationSeconds, 120);
  assert.equal(brief.aspectRatio, '16:9');
  assert.equal(brief.autonomy, 'high');
  assert.ok(brief.sceneCount >= 3 && brief.sceneCount <= 8);
  assert.ok(brief.keywords.length === 0, 'no leftover topic words from "funny cartoon surprise me"');
  const ep = buildEpisode('funny cartoon surprise me');
  assert.equal(ep.review.verdict, 'accept', JSON.stringify(ep.review.issues));
  assert.equal(ep.visual.artDirection, 'cartoon');
  assert.equal(ep.visual.medium, '2D cartoon animation');
  assert.equal(ep.cast.characters.length, 3);
  assertValidLines(ep.scenes, ep.cast.characters);
  assert.ok(ep.brief.constraints.includes('animated'));
  // "surprise me" still yields an original, non-empty story.
  assert.ok(ep.concept.title.length >= 6 && ep.concept.logline.length > 30 && ep.concept.premise.length > 80);
  assert.ok(ep.outline.scenes.every(s => s.set.length > 20));
});

test('duration, aspect, genre and cast detection', () => {
  const cases = [
    ['A one-minute news bulletin about a harbor vote', { genre: 'news', durationSeconds: 60 }],
    ['A three-minute mystery in a restaurant', { genre: 'mystery', durationSeconds: 180 }],
    ['A five-minute sci-fi comedy', { genre: 'sci-fi', durationSeconds: 300 }],
    ['A 30-second commercial for a laundry robot', { genre: 'commercial', durationSeconds: 30 }],
    ['A ninety-second documentary about a harbor', { genre: 'documentary', durationSeconds: 90 }],
    ['A two-minute talk show with a chef', { genre: 'talk', durationSeconds: 120 }],
    ['A one-minute educational explainer about volcanoes', { genre: 'educational', durationSeconds: 60 }],
    ['A two-minute drama about two siblings in a kitchen', { genre: 'drama', durationSeconds: 120 }],
    ['A vertical two-minute mystery in an apartment', { aspectRatio: '9:16', genre: 'mystery' }],
    ['A square 45-second comedy in a cafe', { aspectRatio: '1:1', durationSeconds: 45 }],
    ['A widescreen three-minute drama', { aspectRatio: '21:9', durationSeconds: 180 }],
    ['A five-minute factual news report', { genre: 'news', editorialMode: 'factual', durationSeconds: 300 }],
    ['A seven-minute sci-fi epic (too long, clamped)', { durationSeconds: 300 }],
    ['A 2-second comedy (too short, clamped)', { durationSeconds: 8 }],
  ];
  for (const [prompt, expected] of cases) {
    const brief = mockCreativeTask('brief.interpret', { brief: prompt });
    for (const [key, value] of Object.entries(expected)) assert.equal(brief[key], value, `${prompt} -> ${key}`);
  }
  // Sensible defaults by genre when no duration is given.
  assert.equal(mockCreativeTask('brief.interpret', { brief: 'A news bulletin about taxes' }).durationSeconds, 60);
  assert.equal(mockCreativeTask('brief.interpret', { brief: 'A commercial for soap' }).durationSeconds, 30);
  assert.equal(mockCreativeTask('brief.interpret', { brief: 'A talk show with a chef' }).durationSeconds, 180);
  // Cast counts 1..8 and explicit names.
  const one = buildEpisode('A one-minute comedy with one character in a cafe');
  assert.equal(one.cast.characters.length, 1);
  assert.equal(one.review.verdict, 'accept', JSON.stringify(one.review.issues));
  const eight = buildEpisode('A five-minute sci-fi comedy with eight characters');
  assert.equal(eight.cast.characters.length, 8);
  assert.equal(eight.review.verdict, 'accept');
  assert.equal(new Set(eight.cast.characters.map(c => c.name)).size, 8);
  assertValidLines(eight.scenes, eight.cast.characters);
  const named = buildEpisode('A one-minute drama starring Mara and Theo in a park');
  assert.deepEqual(named.cast.characters.slice(0, 2).map(c => c.name).sort(), ['Mara', 'Theo']);
  // 8 scenes are possible via the duration/scene constraints.
  const eightScenes = mockCreativeTask('outline', { brief: 'A five-minute sci-fi comedy', sceneCount: 8 });
  assert.equal(eightScenes.scenes.length, Math.min(MAX_SCENES, 8));
  assert.equal(eightScenes.scenes.length, 8);
  assert.equal(eightScenes.totalSeconds, 300);
  assert.ok(eightScenes.scenes.every(s => s.targetSeconds >= 1));
  // Aspect and animation-only detection.
  const anim = mockCreativeTask('brief.interpret', { brief: 'An animation-only sci-fi about a robot librarian' });
  assert.equal(anim.animation, true);
  assert.ok(anim.constraints.includes('animation-only'));
  const structured = mockCreativeTask('brief.interpret', { structured: { genre: 'mystery', durationSeconds: 45, aspectRatio: '9:16', audience: 'teens' } });
  assert.equal(structured.genre, 'mystery');
  assert.equal(structured.durationSeconds, 45);
  assert.equal(structured.aspectRatio, '9:16');
  assert.equal(structured.audience, 'teens');
  // All 9 genres produce a valid, accepting mini episode.
  const genrePrompts = {
    'sci-fi': 'A one-minute sci-fi comedy in a robot cafeteria',
    mystery: 'A one-minute mystery in a library',
    comedy: 'A one-minute comedy in a cafe',
    drama: 'A one-minute drama in a kitchen',
    documentary: 'A one-minute documentary about a harbor',
    news: 'A one-minute news bulletin about a budget vote',
    talk: 'A one-minute talk show with a chef guest',
    educational: 'A one-minute educational explainer about the water cycle',
    commercial: 'A one-minute commercial for fresh coffee at a cafe',
  };
  for (const [genre, prompt] of Object.entries(genrePrompts)) {
    const ep = buildEpisode(prompt);
    assert.equal(ep.brief.genre, genre, prompt);
    assert.equal(ep.review.verdict, 'accept', `${genre}: ${JSON.stringify(ep.review.issues)}`);
    assertValidLines(ep.scenes, ep.cast.characters);
  }
});

test('generateScene handles tight targets (8s) and odd targets while keeping pacing valid', () => {
  for (const target of [8, 10, 12, 15, 20, 24, 37, 61, 90, 180, 300]) {
    const out = generateScene({ genre: 'comedy', sceneIndex: 0, sceneCount: 1, sceneCast: ['Mara', 'Theo'], targetSeconds: target, topics: ['pancakes'], location: 'cafe', title: 'Pancake Day' });
    assert.equal(out.totalSeconds, Math.round(target), `target ${target}`);
    assert.ok(out.lines.length >= 1);
    for (const l of out.lines) {
      assert.ok(l.duration >= 1 && l.duration <= 30);
      if (l.speaker != null) {
        const chars = Array.from(l.text).length;
        const words = l.text.trim().split(/\s+/).filter(Boolean).length;
        assert.ok(chars / l.duration <= MAX_CPS, `target ${target}: cps ${chars / l.duration}`);
        assert.ok((words * 60) / l.duration <= MAX_WPM, `target ${target}: wpm high`);
        assert.ok(!(l.duration >= 5 && (words * 60) / l.duration < MIN_WPM), `target ${target}: wpm low ${(words * 60) / l.duration}`);
        assert.ok(Array.from(l.text).length <= MAX_LINE_CHARS);
      }
    }
    if (target >= 8) {
      const review = reviewScreenplay({ scenes: [{ id: 'scene-1', cast: ['Mara', 'Theo'], lines: out.lines }], characters: ['Mara', 'Theo'], targetDuration: target });
      assert.equal(review.verdict, 'accept', `target ${target}: ${JSON.stringify(review.issues)}`);
    }
  }
});

test('reviewScreenplay detects pacing, repeats, duration, speakers, empty lines, missing scenes and cast mismatches', () => {
  const chars = [{ id: 'mara', name: 'Mara', role: 'lead' }, { id: 'theo', name: 'Theo', role: 'sidekick' }, { id: 'juno', name: 'Juno', role: 'villain' }];
  const outline = { scenes: [{ id: 'scene-1', targetSeconds: 20 }, { id: 'scene-2', targetSeconds: 30 }, { id: 'scene-3', targetSeconds: 20 }] };
  const scenes = [
    { id: 'scene-1', title: 'One', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'], lines: [
      { speaker: 'Mara', text: 'This is a really long line that will definitely exceed the reading speed limit because it is far too rushed.', duration: 1 },
      { speaker: 'Theo', text: 'Hello there.', duration: 3 },
      { speaker: 'Theo', text: 'Hello there!', duration: 3 },
      { speaker: 'Ghost', text: 'I am not in the cast at all.', duration: 3 },
      { speaker: 'Mara', text: '', duration: 3 },
      { speaker: null, text: '', silent: true, duration: 2 },
      { speaker: 'Mara', text: 'Short.', duration: 9 },
      { speaker: 'Mara', text: 'x'.repeat(245), duration: 13 },
    ] },
    { id: 'scene-2', title: 'Two', location: 'park', lighting: 'dusk', cast: ['Mara'], lines: [
      { speaker: 'Juno', text: 'I speak here but the cast list does not include me.', duration: 5 },
      { speaker: 'Mara', text: 'This is a slow one with plenty of words but far too much time.', duration: 20 },
    ] },
  ];
  const review = reviewScreenplay({ scenes, characters: chars, targetDuration: 100, outline });
  assert.equal(review.verdict, 'revise');
  const codes = new Set(review.issues.map(i => i.code));
  for (const code of ['missing_scene', 'pacing', 'pace_wpm', 'repeat_line', 'unknown_speaker', 'empty_line', 'scene_cast_mismatch', 'duration_mismatch', 'line_too_long', 'scene_duration']) {
    assert.ok(codes.has(code), `review should detect ${code}; got ${[...codes].join(', ')}`);
  }
  // Every issue carries the documented fields.
  for (const issue of review.issues) {
    for (const key of ['code', 'severity', 'sceneId', 'line', 'message']) assert.ok(key in issue, `issue.${key}`);
    assert.ok(['error', 'warning'].includes(issue.severity));
    assert.equal(typeof issue.message, 'string');
  }
  const pace = review.issues.find(i => i.code === 'pacing');
  assert.equal(pace.line, 0);
  assert.equal(pace.severity, 'error');
  assert.equal(pace.sceneId, 'scene-1');
  const repeat = review.issues.find(i => i.code === 'repeat_line');
  assert.equal(repeat.line, 2);
  const castIssue = review.issues.find(i => i.code === 'scene_cast_mismatch');
  assert.equal(castIssue.sceneId, 'scene-2');
  const missing = review.issues.find(i => i.code === 'missing_scene');
  assert.equal(missing.sceneId, 'scene-3');
  const duration = review.issues.find(i => i.code === 'duration_mismatch');
  assert.equal(duration.severity, 'error');
  assert.ok(duration.message.includes('100s'));
  // Stats shape.
  for (const key of ['durationSeconds', 'lines', 'spokenLines', 'scenes', 'avgCps']) assert.ok(key in review.stats, `stats.${key}`);
  assert.equal(review.stats.scenes, 2);
  assert.equal(review.stats.lines, 10);
  assert.equal(review.stats.durationSeconds, 62);
  const statsOnly = screenplayStats(scenes);
  assert.equal(statsOnly.lines, 10);
  assert.equal(statsOnly.durationSeconds, 62);
  assert.equal(statsOnly.spokenLines, 9);
  // Empty / missing input.
  const empty = reviewScreenplay({ scenes: [], characters: chars, targetDuration: 30 });
  assert.equal(empty.verdict, 'revise');
  assert.ok(empty.issues.some(i => i.code === 'missing_scenes'));
  assert.ok(empty.issues.some(i => i.code === 'too_few_lines'));
  assert.ok(empty.issues.some(i => i.code === 'duration_mismatch'));
  // Clean screenplay is accepted with no error issues.
  const good = reviewScreenplay({ scenes: [{ id: 's1', cast: ['Mara', 'Theo'], lines: [
    { speaker: 'Mara', text: 'We should open the cafe before the crowd arrives.', duration: 3 },
    { speaker: null, text: '', silent: true, action: 'Theo flips the sign on the door.', duration: 2 },
    { speaker: 'Theo', text: 'Give me one minute to find the keys.', duration: 3 },
    { speaker: 'Mara', text: 'They are on the hook by the window.', duration: 3 },
  ] }], characters: ['Mara', 'Theo'], targetDuration: 11 });
  assert.equal(good.verdict, 'accept', JSON.stringify(good.issues));
  // Tolerance: 15% or at least 5 seconds.
  const tolIn = reviewScreenplay({ scenes: [{ id: 's1', cast: ['Mara', 'Theo'], lines: [
    { speaker: 'Mara', text: 'We should open the cafe before the crowd arrives.', duration: 3 },
    { speaker: 'Theo', text: 'Give me one minute to find the keys.', duration: 3 },
    { speaker: 'Mara', text: 'They are on the hook by the window.', duration: 3 },
  ] }], characters: ['Mara', 'Theo'], targetDuration: 10 });
  assert.equal(tolIn.verdict, 'accept', '9s against a 10s target is within the 5s floor');
  const tolOut = reviewScreenplay({ scenes: [{ id: 's1', cast: ['Mara', 'Theo'], lines: [
    { speaker: 'Mara', text: 'We should open the cafe before the crowd arrives.', duration: 3 },
    { speaker: 'Theo', text: 'Give me one minute to find the keys.', duration: 3 },
    { speaker: 'Mara', text: 'They are on the hook by the window.', duration: 3 },
  ] }], characters: ['Mara', 'Theo'], targetDuration: 30 });
  assert.ok(tolOut.issues.some(i => i.code === 'duration_mismatch'), '9s against a 30s target (tolerance 5s) is rejected');
  // QA review folds the same errors into checks.
  const qaFail = mockCreativeTask('qa.review', { scenes, characters: chars, targetDuration: 100, outline });
  assert.equal(qaFail.ok, false);
  assert.equal(qaFail.verdict, 'revise');
  assert.ok(qaFail.checks.some(c => c.id === 'script.pacing' && c.ok === false));
  assert.ok(qaFail.checks.some(c => c.id === 'script.duration' && c.ok === false));
  assert.equal(qaFail.mock, true);
});

test('repairScreenplay fixes pacing, repeats, duration, speakers, empty lines, long text and missing scenes', () => {
  const chars = [{ id: 'mara', name: 'Mara', role: 'lead' }, { id: 'theo', name: 'Theo', role: 'sidekick' }, { id: 'juno', name: 'Juno', role: 'villain' }];
  const outline = { scenes: [{ id: 'scene-1', targetSeconds: 30 }, { id: 'scene-2', targetSeconds: 30 }, { id: 'scene-3', targetSeconds: 20 }] };
  const scenes = [
    { id: 'scene-1', title: 'One', location: 'cafe', lighting: 'day', cast: ['Mara', 'Theo'], lines: [
      { speaker: 'Mara', text: 'This is a really long line that will definitely exceed the reading speed limit because it is far too rushed.', duration: 1 },
      { speaker: 'Theo', text: 'Hello there.', duration: 3 },
      { speaker: 'Theo', text: 'Hello there!', duration: 3 },
      { speaker: 'Ghost', text: 'I am not in the cast at all.', duration: 3 },
      { speaker: 'Mara', text: '', duration: 3 },
      { speaker: null, text: '', silent: true, duration: 2 },
      { speaker: 'Mara', text: 'This one is far too long for its duration and also a very long set of words to say quickly.', duration: 2 },
      { speaker: 'Mara', text: `A very long spoken line ${'that keeps going and going '.repeat(14)}until it is far beyond the limit.`, duration: 20 },
    ] },
    { id: 'scene-2', title: 'Two', location: 'park', lighting: 'dusk', cast: ['Mara'], lines: [
      { speaker: 'Mara', text: 'Short.', duration: 9 },
      { speaker: 'Juno', text: 'I speak here but the cast list does not include me.', duration: 5 },
    ] },
  ];
  const snapshot = JSON.stringify(scenes);
  const before = reviewScreenplay({ scenes, characters: chars, targetDuration: 60, outline });
  assert.equal(before.verdict, 'revise');
  const fixed = repairScreenplay({ scenes, characters: chars, targetDuration: 60, outline, issues: before.issues });
  assert.equal(JSON.stringify(scenes), snapshot, 'repair does not mutate its input');
  assert.ok(Array.isArray(fixed.repairs) && fixed.repairs.length > 0);
  const repairCodes = new Set(fixed.repairs.map(r => r.code));
  for (const code of ['pacing', 'repeat_line', 'unknown_speaker', 'empty_line', 'missing_scene', 'line_too_long', 'duration_pad', 'duration_trim', 'scene_cast_mismatch']) {
    assert.ok(repairCodes.has(code), `repair should report ${code}; got ${[...repairCodes].join(', ')}`);
  }
  for (const r of fixed.repairs) {
    for (const key of ['code', 'action', 'sceneId', 'line', 'message']) assert.ok(key in r, `repair.${key}`);
  }
  const after = reviewScreenplay({ scenes: fixed.scenes, characters: chars, targetDuration: 60, outline });
  assert.equal(after.verdict, 'accept', JSON.stringify(after.issues));
  assert.equal(after.issues.filter(i => i.severity === 'error').length, 0);
  assert.equal(after.stats.durationSeconds, 60);
  assert.equal(after.stats.scenes, 3);
  assert.ok(after.stats.spokenLines >= 3);
  // Structural guarantees after repair.
  const allLines = fixed.scenes.flatMap(s => s.lines);
  for (const l of allLines) {
    assert.ok(l.duration >= 1 && l.duration <= 30);
    if (l.speaker != null) assert.ok(Array.from(l.text).length <= MAX_LINE_CHARS);
    if (!l.silent) assert.ok(['Mara', 'Theo', 'Juno'].includes(l.speaker), `speaker fixed: ${l.speaker}`);
  }
  // Missing outline scene was created and padded.
  assert.ok(fixed.scenes.some(s => s.id === 'scene-3' && s.lines.length >= 1));
  // Idempotent: repairing an already valid screenplay changes nothing.
  const second = repairScreenplay({ scenes: fixed.scenes, characters: chars, targetDuration: 60, outline });
  assert.equal(second.repairs.length, 0, JSON.stringify(second.repairs));
  assert.deepEqual(second.scenes, fixed.scenes);
  const afterSecond = reviewScreenplay({ scenes: second.scenes, characters: chars, targetDuration: 60, outline });
  assert.equal(afterSecond.verdict, 'accept');

  // Pad a short valid scene up to target.
  const short = [{ id: 'scene-1', title: 'One', location: 'studio', lighting: 'day', cast: ['Mara', 'Theo'], lines: [
    { speaker: 'Mara', text: 'We are here to talk about the plan.', duration: 3 },
    { speaker: 'Theo', text: 'I have a feeling it will not go well.', duration: 3 },
    { speaker: 'Mara', text: 'Let us start anyway.', duration: 3 },
  ] }];
  const padded = repairScreenplay({ scenes: short, characters: chars, targetDuration: 60, outline: { scenes: [{ id: 'scene-1', targetSeconds: 60 }] } });
  const padReview = reviewScreenplay({ scenes: padded.scenes, characters: chars, targetDuration: 60, outline: { scenes: [{ id: 'scene-1', targetSeconds: 60 }] } });
  assert.equal(padReview.verdict, 'accept', JSON.stringify(padReview.issues));
  assert.equal(padReview.stats.durationSeconds, 60);
  assert.ok(padded.repairs.some(r => r.code === 'duration_pad'));
  assert.deepEqual(padded.scenes[0].lines.slice(0, 3).map(l => l.text), short[0].lines.map(l => l.text), 'original lines preserved when padding');

  // Trim a long valid scene down to target.
  const long = [{ id: 'scene-1', title: 'One', location: 'studio', lighting: 'day', cast: ['Mara', 'Theo'], lines: Array.from({ length: 20 }, (_, i) => ({
    speaker: i % 2 ? 'Theo' : 'Mara', text: `Line number ${i + 1} says something new about the ${['plan', 'map', 'box', 'cup', 'door', 'sign', 'lamp', 'chair', 'cake', 'phone'][i % 10]} today.`, duration: 5,
  })) }];
  const trimmed = repairScreenplay({ scenes: long, characters: chars, targetDuration: 30, outline: { scenes: [{ id: 'scene-1', targetSeconds: 30 }] } });
  const trimReview = reviewScreenplay({ scenes: trimmed.scenes, characters: chars, targetDuration: 30, outline: { scenes: [{ id: 'scene-1', targetSeconds: 30 }] } });
  assert.equal(trimReview.verdict, 'accept', JSON.stringify(trimReview.issues));
  assert.equal(trimReview.stats.durationSeconds, 30);
  assert.ok(trimmed.repairs.some(r => r.code === 'duration_trim'));
  assert.ok(trimReview.stats.lines < 20);
  assert.ok(trimReview.stats.spokenLines >= 3);

  // Tiny episode with only two spoken lines gets a third line.
  const sparse = [{ id: 'scene-1', title: 'One', location: 'cafe', lighting: 'day', cast: ['Mara'], lines: [
    { speaker: 'Mara', text: 'Only one line here.', duration: 3 },
    { speaker: 'Mara', text: 'And one more line here.', duration: 3 },
  ] }];
  const fixedSparse = repairScreenplay({ scenes: sparse, characters: chars, targetDuration: 8 });
  const sparseReview = reviewScreenplay({ scenes: fixedSparse.scenes, characters: chars, targetDuration: 8 });
  assert.equal(sparseReview.verdict, 'accept', JSON.stringify(sparseReview.issues));
  assert.ok(fixedSparse.repairs.some(r => r.code === 'too_few_lines'));
});

test('revision.plan detects every common revision category', () => {
  const characters = [
    { id: 'mara', name: 'Mara', role: 'lead', archetype: 'The Determined Planner' },
    { id: 'theo', name: 'Theo', role: 'sidekick', archetype: 'The Easygoing Improviser' },
    { id: 'juno', name: 'Juno', role: 'villain', archetype: 'The Sharp-Eyed Skeptic' },
  ];
  const outline = { scenes: [{ id: 'scene-1', title: 'One' }, { id: 'scene-2', title: 'Two' }, { id: 'scene-3', title: 'Three' }, { id: 'scene-4', title: 'Four' }] };
  const plan = (request) => mockCreativeTask('revision.plan', { request, characters, outline });
  const cases = [
    ['make it funnier', ['funnier'], 'dialogue.tone'],
    ['rewrite the ending so it is more hopeful', ['ending'], 'scene.rewrite'],
    ['shorten scene 2', ['shorten_scene'], 'scene.shorten'],
    ['trim scene 3 by 30%', ['shorten_scene'], 'scene.shorten'],
    ['make the whole episode shorter', ['shorten'], 'runtime.shorten'],
    ['remove Juno from the cast', ['remove_character'], 'character.remove'],
    ['cut the sidekick', ['remove_character'], 'character.remove'],
    ['add a sarcastic robot named Bolt', ['add_character'], 'character.add'],
    ['rename Mara to Captain Vega', ['rename'], 'character.rename'],
    ['replace the second scene with a press conference', ['replace_scene'], 'scene.replace'],
    ['swap scene 3 for a courtroom scene', ['replace_scene'], 'scene.replace'],
    ['turn scene 2 into a beach scene', ['replace_scene'], 'scene.replace'],
    ['make the villain more intimidating', ['character_intimidating'], 'character.appearance'],
    ['remove the background music', ['remove_music'], 'audio.remove_music'],
    ['add music and more sound effects', ['add_music', 'add_sfx'], 'audio.add_music'],
    ['add a jingle', ['add_music'], 'audio.add_music'],
    ['add some ambience', ['add_ambience'], 'audio.add_ambience'],
    ['change the location to a library', ['change_location'], 'scene.location'],
    ['change the background to a spaceship bridge', ['change_location'], 'scene.location'],
    ['set the lighting to golden hour', ['lighting'], 'lighting.change'],
    ['make the lighting darker', ['lighting'], 'lighting.change'],
    ['add a 15-second commercial in the middle', ['add_commercial'], 'commercial.insert'],
    ['make it for kids', ['kids_audience'], 'audience.change'],
    ['change the genre to mystery', ['change_genre'], 'genre.change'],
    ['animation only, keep the dialogue', ['animation_only'], 'animation.only'],
    ['preserve the ending', ['preserve_ending'], 'preserve'],
    ['keep the first scene exactly as it is', ['preserve_scene'], 'preserve'],
    ['make it better overall', ['improve'], 'script.improve'],
  ];
  for (const [request, categories, type] of cases) {
    const p = plan(request);
    assert.equal(p.mock, true);
    assert.equal(p.source, MOCK_SOURCE);
    assert.equal(p.task, 'revision.plan');
    assert.ok(p.categories.includes(categories[0]), `"${request}" should include ${categories[0]}, got ${p.categories}`);
    for (const c of categories) assert.ok(p.categories.includes(c), `"${request}" should include ${c}, got ${p.categories}`);
    assert.ok(p.edits.some(e => e.type === type), `"${request}" should produce a ${type} edit, got ${p.edits.map(e => e.type)}`);
    assert.ok(p.edits.every(e => e.type && e.category && e.target && e.params && typeof e.description === 'string'));
    assert.ok(p.assistantMessage.length > 20 && p.summary.length > 10);
    assert.ok(Array.isArray(p.requiresRebuild));
    assert.equal(p.recognized, true, `"${request}" should be recognised`);
  }
  // Specific parameter checks.
  const shorter2 = plan('shorten scene 2');
  assert.equal(shorter2.edits[0].params.sceneId, 'scene-2');
  assert.equal(shorter2.edits[0].params.sceneIndex, 1);
  assert.ok(shorter2.affectedScenes.includes('scene-2'));
  assert.ok(shorter2.requiresRebuild.includes('scene:scene-2'));
  const pct = plan('trim scene 3 by 30%');
  assert.equal(pct.edits[0].params.factor, 0.7);
  const renamed = plan('rename Mara to Captain Vega');
  assert.equal(renamed.edits[0].params.from, 'Mara');
  assert.equal(renamed.edits[0].params.to, 'Captain Vega');
  assert.equal(renamed.edits[0].params.characterId, 'mara');
  const replaced = plan('replace the second scene with a press conference');
  assert.equal(replaced.edits[0].params.sceneId, 'scene-2');
  assert.equal(replaced.edits[0].params.setting, 'press conference');
  assert.equal(replaced.edits[0].params.location, 'studio');
  assert.ok(/podium|microphone|reporter/i.test(replaced.edits[0].params.set));
  const courtroom = plan('swap scene 3 for a courtroom scene');
  assert.equal(courtroom.edits[0].params.sceneId, 'scene-3');
  assert.equal(courtroom.edits[0].params.setting, 'courtroom');
  assert.ok(/bench|witness|gallery/i.test(courtroom.edits[0].params.set));
  assert.deepEqual(courtroom.categories, ['replace_scene'], 'a courtroom drama scene is not a genre change');
  const vill = plan('make the villain more intimidating');
  assert.equal(vill.edits[0].params.characterId, 'juno');
  assert.equal(vill.edits[0].params.keepPersonality, true);
  assert.ok(vill.edits[0].params.traits.includes('more intimidating'));
  const noMusic = plan('remove the background music');
  assert.deepEqual(noMusic.categories, ['remove_music'], 'removing music must not also add music');
  assert.deepEqual(noMusic.requiresRebuild, ['sound']);
  assert.ok(/instrumental|jingle|music|ambien/i.test(noMusic.edits[0].description));
  const added = plan('add a sarcastic robot named Bolt');
  assert.equal(added.edits[0].params.name, 'Bolt');
  const comm = plan('add a 15-second commercial in the middle');
  assert.equal(comm.edits[0].params.placement, 'middle');
  assert.equal(comm.edits[0].params.durationSeconds, 15);
  const locPlan = plan('change the background to a spaceship bridge and set the lighting to golden hour');
  assert.ok(locPlan.categories.includes('change_location') && locPlan.categories.includes('lighting'));
  const locEdit = locPlan.edits.find(e => e.type === 'scene.location');
  const lightEdit = locPlan.edits.find(e => e.type === 'lighting.change');
  assert.equal(locEdit.params.location, 'studio');
  assert.ok(/starship|bridge/i.test(locEdit.params.set));
  assert.equal(lightEdit.params.lighting, 'dusk');
  const kids = plan('make it for kids');
  assert.equal(kids.edits[0].params.audience, 'kids');
  const genre = plan('change the genre to mystery');
  assert.equal(genre.edits[0].params.genre, 'mystery');
  const anim = plan('animation only, keep the dialogue');
  assert.equal(anim.edits[0].params.keepDialogue, true);
  assert.ok(anim.requiresRebuild.includes('performance') && anim.requiresRebuild.includes('camera'));
  // Ending rewrite vs preserve.
  assert.equal(plan('rewrite the ending').preserveEnding, false);
  assert.ok(plan('rewrite the ending').categories.includes('ending'));
  const preserve = plan('keep the ending exactly as it is');
  assert.equal(preserve.preserveEnding, true);
  assert.deepEqual(preserve.categories, ['preserve_ending']);
  assert.equal(preserve.preserved[0].sceneId, 'scene-4');
  assert.ok(preserve.edits[0].params.sceneId === 'scene-4');
  // Combined Test D-like request.
  const combo = plan('replace scene 2 with a press conference, make the villain more intimidating, remove background music, preserve the ending');
  assert.equal(combo.preserveEnding, true);
  assert.deepEqual([...combo.categories].sort(), ['character_intimidating', 'preserve_ending', 'remove_music', 'replace_scene'].sort());
  assert.equal(combo.edits.find(e => e.type === 'scene.replace').params.sceneId, 'scene-2');
  assert.equal(combo.edits.find(e => e.type === 'scene.replace').params.setting, 'press conference');
  assert.equal(combo.edits.find(e => e.type === 'character.appearance').params.characterId, 'juno');
  assert.equal(combo.edits.some(e => e.type === 'audio.add_music' || e.type === 'audio.add_sfx'), false, 'no music/sfx is added when music is removed');
  assert.equal(combo.edits.some(e => e.type === 'scene.rewrite' || e.category === 'ending'), false, 'ending is never rewritten when preserved');
  assert.ok(combo.preserved.some(p => p.target === 'ending' && p.sceneId === 'scene-4'));
  assert.ok(combo.affectedScenes.includes('scene-2') && combo.affectedScenes.includes('scene-4'));
  assert.ok(combo.requiresRebuild.includes('screenplay') && combo.requiresRebuild.includes('sound'));
  // No scene context: "last scene" stays a positional reference.
  const noScenes = plan('rewrite the ending and shorten the last scene');
  assert.equal(noScenes.edits.find(e => e.type === 'scene.rewrite').params.position, 'last');
  assert.equal(noScenes.edits.find(e => e.type === 'scene.shorten').params.position, 'last');
  // Unknown request falls back to a general improve plan.
  const odd = plan('do the thing with the stuff');
  assert.deepEqual(odd.categories, ['improve']);
  assert.equal(odd.recognized, false);
  // Different requests produce different plans.
  const a = plan('make it funnier');
  const b = plan('remove the background music');
  assert.notDeepEqual(a.edits, b.edits);
  assert.notDeepEqual(a.categories, b.categories);
});

test('scene.revise changes tone/length/action while preserving identity and staying valid', () => {
  const brief = mockCreativeTask('brief.interpret', { brief: MYSTERY_PROMPT });
  const cast = mockCreativeTask('cast', { brief });
  const outline = mockCreativeTask('outline', { brief, characters: cast.characters });
  const original = mockCreativeTask('scene.write', { brief, outline, characters: cast.characters, scene: outline.scenes[0] });
  const base = { brief, outline, characters: cast.characters, scene: original };

  const funny = mockCreativeTask('scene.revise', { ...base, note: 'make it funnier' });
  assertLabelled(funny, 'scene.revise');
  assert.equal(funny.id, original.id);
  assert.equal(funny.targetSeconds, original.targetSeconds);
  assert.notDeepEqual(funny.lines.map(l => l.text), original.lines.map(l => l.text));
  assert.ok(funny.revision.changes.some(c => /comedy/i.test(c)));
  assert.equal(reviewScreenplay({ scenes: [funny], characters: cast.characters, targetDuration: funny.targetSeconds }).verdict, 'accept');

  const shorter = mockCreativeTask('scene.revise', { ...base, note: 'shorten this scene' });
  assert.ok(shorter.targetSeconds < original.targetSeconds);
  assert.equal(shorter.lines.reduce((a, l) => a + l.duration, 0), shorter.targetSeconds);
  assert.ok(shorter.revision.changes.some(c => /Shortened/i.test(c)));
  assert.equal(reviewScreenplay({ scenes: [shorter], characters: cast.characters, targetDuration: shorter.targetSeconds }).verdict, 'accept');

  const longer = mockCreativeTask('scene.revise', { ...base, note: 'add more action and make it longer' });
  assert.ok(longer.targetSeconds > original.targetSeconds);
  assert.ok(longer.lines.filter(l => l.silent).length >= original.lines.filter(l => l.silent).length);
  assert.equal(longer.lines.reduce((a, l) => a + l.duration, 0), longer.targetSeconds);
  assert.equal(reviewScreenplay({ scenes: [longer], characters: cast.characters, targetDuration: longer.targetSeconds }).verdict, 'accept');
  // Explicit targetSeconds wins.
  const exact = mockCreativeTask('scene.revise', { ...base, note: 'punch it up', targetSeconds: 21 });
  assert.equal(exact.targetSeconds, 21);
  assert.equal(exact.lines.reduce((a, l) => a + l.duration, 0), 21);
  // Determinism.
  assert.deepEqual(mockCreativeTask('scene.revise', { ...base, note: 'make it funnier' }), funny);
  // Revising without a scene still works and is labelled.
  const bare = mockCreativeTask('scene.revise', { brief: 'A one-minute comedy in a cafe', note: 'make it shorter' });
  assertLabelled(bare, 'scene.revise');
  assert.ok(bare.lines.length >= 3);
});

test('assistant.reply answers greetings, help, explanations, revisions and empty input', () => {
  const characters = [{ id: 'mara', name: 'Mara', role: 'lead' }, { id: 'theo', name: 'Theo', role: 'sidekick' }];
  const project = { title: 'Robot Module', creative: { concept: { title: 'Robot Module', logline: 'A robot goes haywire in a moon cafeteria.' }, characters } };
  const hello = mockCreativeTask('assistant.reply', { message: 'hello' });
  assertLabelled(hello, 'assistant.reply');
  assert.equal(hello.intent, 'greeting');
  assert.ok(hello.text.length > 30 && Array.isArray(hello.suggestions) && hello.suggestions.length >= 3);
  assert.equal(hello.reply, hello.text);
  const help = mockCreativeTask('assistant.reply', { message: 'What can you do?' });
  assert.equal(help.intent, 'help');
  assert.ok(/concept|cast|outline|screenplay/i.test(help.text));
  const explain = mockCreativeTask('assistant.reply', { message: 'What is it about?', project });
  assert.equal(explain.intent, 'explain');
  assert.ok(explain.text.includes('Robot Module') && explain.text.includes('haywire') && explain.text.includes('Mara'));
  const revise = mockCreativeTask('assistant.reply', { message: 'Make it funnier and keep the ending', project });
  assert.equal(revise.intent, 'revision');
  assert.ok(revise.plan && revise.plan.categories.includes('funnier') && revise.plan.preserveEnding === true);
  assert.ok(/ending/i.test(revise.text));
  const empty = mockCreativeTask('assistant.reply', {});
  assert.equal(empty.intent, 'prompt');
  const status = mockCreativeTask('assistant.reply', { message: 'Where are we?', project });
  assert.equal(status.intent, 'status');
  assert.ok(status.text.includes('Robot Module'));
  // Replies never claim to be a language model.
  for (const r of [hello, help, explain, revise, empty, status]) assert.ok(!/\b(as an ai|language model|llm|chatgpt|gpt-)\b/i.test(r.text), `no LLM claims: ${r.text}`);
  // Deterministic.
  assert.deepEqual(mockCreativeTask('assistant.reply', { message: 'hello' }), hello);
});

test('brief-driven, not acceptance-prompt special-cased: different prompts produce different output; same prompt is deterministic', () => {
  // Two prompts in the same genre/length with different topics and places.
  const a = buildEpisode('A two-minute mystery in a library about a stolen map');
  const b = buildEpisode('A two-minute mystery in a restaurant about a missing recipe');
  assert.equal(a.brief.genre, b.brief.genre);
  assert.equal(a.brief.durationSeconds, b.brief.durationSeconds);
  assert.notEqual(a.brief.title, b.brief.title);
  assert.notEqual(a.concept.premise, b.concept.premise);
  assert.notEqual(a.concept.logline, b.concept.logline);
  assert.notDeepEqual(a.cast.characters.map(c => c.name), b.cast.characters.map(c => c.name));
  assert.notDeepEqual(a.scenes.map(s => s.location), b.scenes.map(s => s.location));
  assert.notEqual(a.scenes[0].set, b.scenes[0].set);
  assert.notDeepEqual(a.scenes.map(s => s.lines.map(l => l.text)), b.scenes.map(s => s.lines.map(l => l.text)));
  assert.ok(a.brief.keywords.includes('map') && !a.brief.keywords.includes('recipe'));
  assert.ok(b.brief.keywords.includes('recipe') && !b.brief.keywords.includes('map'));
  assert.ok(a.scenes.some(s => s.lines.some(l => /map/i.test(l.text))), 'topic words appear in dialogue');
  assert.ok(b.scenes.some(s => s.lines.some(l => /recipe/i.test(l.text))));
  // Unseen, arbitrary prompts still work and stay on topic.
  const c = buildEpisode('A one-minute comedy about a lost umbrella in a bakery');
  assert.equal(c.brief.genre, 'comedy');
  assert.equal(c.review.verdict, 'accept', JSON.stringify(c.review.issues));
  assert.ok(c.brief.keywords.includes('umbrella'));
  assert.ok(c.scenes.some(s => s.lines.some(l => /umbrella/i.test(l.text))));
  // A completely generic prompt works too.
  const d = buildEpisode('make something nice');
  assert.equal(d.review.verdict, 'accept', JSON.stringify(d.review.issues));
  assert.ok(d.concept.title.length > 3 && d.scenes.length >= 1);
  // Same prompt twice -> identical outputs at every stage (deterministic mock).
  const again = buildEpisode(SCIFI_PROMPT);
  const first = buildEpisode(SCIFI_PROMPT);
  assert.deepEqual(again.brief, first.brief);
  assert.deepEqual(again.concept, first.concept);
  assert.deepEqual(again.cast, first.cast);
  assert.deepEqual(again.outline, first.outline);
  assert.deepEqual(again.scenes, first.scenes);
  // Changing one word changes the output materially.
  const variant = buildEpisode('A five-minute western comedy about a robot cafeteria on a moon base');
  assert.notEqual(variant.brief.title, first.brief.title);
  assert.notDeepEqual(variant.scenes.map(s => s.lines.map(l => l.text)), first.scenes.map(s => s.lines.map(l => l.text)));
  // analyzeCreativeBrief is exported and pure.
  const parsed = analyzeCreativeBrief('A three-minute mystery in a library');
  assert.equal(parsed.genre, 'mystery');
  assert.equal(parsed.durationSeconds, 180);
  assert.equal(parsed.sceneCount, 4);
  assert.deepEqual(analyzeCreativeBrief('A three-minute mystery in a library'), parsed);
});

test('pacing and duration bands: script.review is consistent with reviewScreenplay and mock label', () => {
  const ep = buildEpisode(SCIFI_PROMPT);
  const sr = mockCreativeTask('script.review', { scenes: ep.scenes, characters: ep.cast.characters, targetDuration: 300, outline: ep.outline, concept: ep.concept });
  assertLabelled(sr, 'script.review');
  assert.equal(sr.verdict, ep.review.verdict);
  assert.deepEqual(sr.stats, ep.review.stats);
  assert.ok(/pass|warning|error|issue/i.test(sr.notes));
  // Break one line: reviewer notices, mock review says revise.
  const broken = JSON.parse(JSON.stringify(ep.scenes));
  const target = broken[2].lines.find(l => l.speaker != null);
  target.duration = 1;
  const bad = mockCreativeTask('script.review', { scenes: broken, characters: ep.cast.characters, targetDuration: 300, outline: ep.outline });
  assert.equal(bad.verdict, 'revise');
  assert.ok(bad.issues.some(i => i.code === 'pacing'));
  assert.ok(/error/i.test(bad.notes));
  // Episode-level QA adds voice and duration checks when an episode is supplied.
  const episode = { lines: ep.scenes.flatMap(s => s.lines), soundCues: [{ kind: 'voice', label: 'narrator' }] };
  const qaOut = mockCreativeTask('qa.review', { scenes: ep.scenes, characters: ep.cast.characters, targetDuration: 300, outline: ep.outline, episode });
  assert.ok(qaOut.checks.some(c => c.id === 'episode.voice_absent' && c.ok === false));
  assert.ok(qaOut.checks.some(c => c.id === 'episode.duration'));
  // Silent lines have no pacing rules; short scenes still count.
  const stats = screenplayStats([{ id: 'a', lines: [{ speaker: null, text: '', action: 'Wind blows.', duration: 3, silent: true }] }]);
  assert.equal(stats.lines, 1);
  assert.equal(stats.silentLines, 1);
  assert.equal(stats.spokenLines, 0);
  assert.equal(stats.avgCps, 0);
  assert.equal(stats.durationSeconds, 3);
});
