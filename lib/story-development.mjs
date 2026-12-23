// Story development contracts grounded in DOC (detailed outline control) and
// Re3 (plan, draft, revise with narrative state). Pure helpers: no I/O, no
// canned stories, and no universal dramatic formula imposed across genres.

export const DRAFTING_STRATEGIES = Object.freeze([
  'single_head_writer_full_context',
  'hierarchical_sequence_handoff',
]);

export const SHORT_SCENE_LIMIT = 4;
export const SHORT_DURATION_LIMIT_SECONDS = 120;

const AND_THEN = /\band then\b/i;
const CAUSAL_CONNECTIVE = /\b(therefore|but)\b/i;

function isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function slugify(value, fallback = 'character') {
  const slug = String(value || '').toLowerCase().normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return slug || fallback;
}

function clone(value) {
  return value == null ? value : structuredClone(value);
}

function issue(code, message, extra = {}) {
  return { code, message, ...extra };
}

function requireText(issues, value, field, min = 1) {
  const clean = text(value);
  if (clean.length < min) issues.push(issue('missing_field', `${field} is required`, { field }));
  return clean;
}

// ---------------------------------------------------------------------------
// StoryBible
// ---------------------------------------------------------------------------
export function createStoryBible(input = {}) {
  const source = isObj(input) ? input : {};
  const characters = Array.isArray(source.characters) ? source.characters : [];
  const objectives = Array.isArray(source.characterObjectives)
    ? source.characterObjectives
    : characters.map((character, index) => {
      const name = text(character.name) || text(character.characterId) || `character-${index + 1}`;
      return {
        characterId: text(character.characterId) || slugify(name, `character-${index + 1}`),
        name,
        objective: text(character.objective) || text(character.want) || text(character.goal),
        opposingPressure: text(character.opposingPressure) || text(character.flaw) || text(source.conflict),
      };
    });

  const relationships = Array.isArray(source.relationships)
    ? source.relationships.map((rel, index) => ({
      id: text(rel.id) || `rel-${index + 1}`,
      from: text(rel.from) || text(rel.a),
      to: text(rel.to) || text(rel.b),
      relationship: text(rel.relationship) || text(rel.label) || text(rel.kind),
      history: text(rel.history) || text(rel.relevantHistory) || '',
    }))
    : [];

  return {
    kind: 'StoryBible',
    centralQuestion: text(source.centralQuestion) || text(source.conflict) || text(source.logline),
    audienceHook: text(source.audienceHook) || text(source.logline) || text(source.premise),
    specificPremiseElement: text(source.specificPremiseElement) || text(source.premise) || text(source.setting),
    characterObjectives: objectives.map((entry, index) => ({
      characterId: text(entry.characterId) || slugify(entry.name, `character-${index + 1}`),
      name: text(entry.name) || text(entry.characterId),
      objective: text(entry.objective) || text(entry.want),
      opposingPressure: text(entry.opposingPressure) || text(entry.pressure) || text(entry.obstacle),
    })),
    relationships,
    stakes: text(source.stakes) || text(source.conflict),
    intendedEmotion: text(source.intendedEmotion) || text(source.tone) || text(source.emotion),
    endingOrDiscovery: text(source.endingOrDiscovery) || text(source.resolution) || text(source.ending),
    whatChanges: text(source.whatChanges) || text(source.resolution) || text(source.twist),
    genre: text(source.genre) || text(source.kind) || '',
    title: text(source.title) || '',
  };
}

export function validateStoryBible(bible) {
  const issues = [];
  if (!isObj(bible)) {
    return { ok: false, issues: [issue('invalid_bible', 'StoryBible must be an object')] };
  }
  requireText(issues, bible.centralQuestion, 'centralQuestion', 8);
  requireText(issues, bible.audienceHook, 'audienceHook', 8);
  requireText(issues, bible.specificPremiseElement, 'specificPremiseElement', 8);
  requireText(issues, bible.stakes, 'stakes', 4);
  requireText(issues, bible.intendedEmotion, 'intendedEmotion', 3);
  requireText(issues, bible.endingOrDiscovery, 'endingOrDiscovery', 4);
  requireText(issues, bible.whatChanges, 'whatChanges', 4);

  if (!Array.isArray(bible.characterObjectives) || bible.characterObjectives.length === 0) {
    issues.push(issue('missing_objectives', 'characterObjectives must list at least one character', { field: 'characterObjectives' }));
  } else {
    bible.characterObjectives.forEach((entry, index) => {
      if (!isObj(entry)) {
        issues.push(issue('invalid_objective', `characterObjectives[${index}] must be an object`));
        return;
      }
      requireText(issues, entry.characterId, `characterObjectives[${index}].characterId`);
      requireText(issues, entry.objective, `characterObjectives[${index}].objective`, 3);
      requireText(issues, entry.opposingPressure, `characterObjectives[${index}].opposingPressure`, 3);
    });
  }

  if (!Array.isArray(bible.relationships)) {
    issues.push(issue('missing_relationships', 'relationships must be an array', { field: 'relationships' }));
  } else {
    bible.relationships.forEach((rel, index) => {
      if (!isObj(rel)) {
        issues.push(issue('invalid_relationship', `relationships[${index}] must be an object`));
        return;
      }
      requireText(issues, rel.from, `relationships[${index}].from`);
      requireText(issues, rel.to, `relationships[${index}].to`);
      requireText(issues, rel.relationship, `relationships[${index}].relationship`, 3);
    });
  }

  return { ok: issues.length === 0, issues };
}

export function storyBibleFromShowrunner({ brief, briefArtifact, premise, research } = {}) {
  const characters = Array.isArray(premise?.characters) ? premise.characters : [];
  const researchRels = Array.isArray(research?.universe?.relationships) ? research.universe.relationships : [];
  const relationships = researchRels.length
    ? researchRels.map(rel => ({
      from: rel.from, to: rel.to, relationship: rel.label, history: rel.history || '',
    }))
    : characters.slice(0, -1).map((character, index) => ({
      from: character.name,
      to: characters[index + 1].name,
      relationship: `${character.role || 'lead'} and ${characters[index + 1].role || 'counterweight'} share the central pressure`,
      history: text(research?.universe?.characters?.find(row => row.name === character.name)?.history),
    }));

  if (!relationships.length && characters.length === 1) {
    relationships.push({
      from: characters[0].name,
      to: characters[0].name,
      relationship: 'the character contends with their own opposing pressure',
      history: '',
    });
  }

  return createStoryBible({
    title: premise?.title || briefArtifact?.title,
    genre: briefArtifact?.format?.kind,
    logline: premise?.logline || briefArtifact?.logline,
    premise: premise?.premise,
    setting: premise?.setting,
    conflict: premise?.conflict,
    resolution: premise?.resolution,
    twist: premise?.twist,
    tone: briefArtifact?.format?.tone,
    centralQuestion: premise?.conflict
      ? `Whether ${premise.conflict.charAt(0).toLowerCase()}${premise.conflict.slice(1)}`
      : premise?.logline,
    audienceHook: premise?.logline || briefArtifact?.logline || brief,
    specificPremiseElement: premise?.premise,
    characters,
    relationships,
    stakes: premise?.conflict,
    intendedEmotion: briefArtifact?.format?.tone || 'engaged',
    endingOrDiscovery: premise?.resolution,
    whatChanges: premise?.twist || premise?.resolution,
  });
}

// ---------------------------------------------------------------------------
// CausalOutline
// ---------------------------------------------------------------------------
function normalizeParticipant(entry, index) {
  if (typeof entry === 'string') {
    return { characterId: slugify(entry, `character-${index + 1}`), name: entry, wants: '', obstacle: '' };
  }
  const name = text(entry?.name) || text(entry?.characterId);
  return {
    characterId: text(entry?.characterId) || slugify(name, `character-${index + 1}`),
    name,
    wants: text(entry?.wants) || text(entry?.want) || text(entry?.objective),
    obstacle: text(entry?.obstacle) || text(entry?.opposingPressure) || text(entry?.pressure),
  };
}

function normalizeCausalScene(scene, index, previous) {
  const sceneId = text(scene?.sceneId) || text(scene?.id) || `scene-${index + 1}`;
  const participants = Array.isArray(scene?.participants)
    ? scene.participants.map(normalizeParticipant)
    : (Array.isArray(scene?.cast) ? scene.cast.map(normalizeParticipant) : []);
  const beats = Array.isArray(scene?.beats) ? scene.beats.map(text).filter(Boolean) : [];
  const purpose = text(scene?.purpose) || text(scene?.summary) || text(scene?.title);
  return {
    sceneId,
    title: text(scene?.title) || sceneId,
    immediateBefore: text(scene?.immediateBefore)
      || (previous
        ? `After ${previous.sceneId}: ${previous.sceneTurn || previous.purpose || previous.title}`
        : 'The episode is about to begin from the established premise.'),
    participants,
    sceneTurn: text(scene?.sceneTurn) || beats.at(-1) || purpose,
    causalLinkToNext: text(scene?.causalLinkToNext),
    purpose,
    beats,
  };
}

export function createCausalOutline(input = {}) {
  const source = isObj(input) ? input : {};
  const rawScenes = Array.isArray(source.scenes) ? source.scenes : [];
  const scenes = [];
  rawScenes.forEach((scene, index) => {
    scenes.push(normalizeCausalScene(scene, index, scenes[index - 1]));
  });
  scenes.forEach((scene, index) => {
    if (scene.causalLinkToNext) return;
    const next = scenes[index + 1];
    if (!next) {
      scene.causalLinkToNext = '';
      return;
    }
    const connective = index === 0 ? 'therefore' : 'but';
    scene.causalLinkToNext = `${connective} ${next.purpose || next.sceneTurn || next.title} follows from ${scene.sceneTurn || scene.purpose}`;
  });
  return {
    kind: 'CausalOutline',
    scenes,
    genre: text(source.genre) || '',
  };
}

function linkIsDisconnected(link) {
  const value = text(link);
  if (!value) return true;
  if (AND_THEN.test(value) && !CAUSAL_CONNECTIVE.test(value)) return true;
  if (!CAUSAL_CONNECTIVE.test(value)) return true;
  return false;
}

export function validateCausalOutline(outline) {
  const issues = [];
  if (!isObj(outline) || !Array.isArray(outline.scenes) || outline.scenes.length === 0) {
    return { ok: false, issues: [issue('missing_scenes', 'CausalOutline needs at least one scene')] };
  }

  outline.scenes.forEach((scene, index) => {
    const sceneId = text(scene?.sceneId) || `scene-${index + 1}`;
    if (!text(scene?.sceneId)) issues.push(issue('missing_scene_id', `scenes[${index}] needs sceneId`, { sceneId }));
    if (!text(scene?.immediateBefore)) {
      issues.push(issue('missing_immediate_before', `${sceneId} needs immediateBefore`, { sceneId }));
    }
    if (!text(scene?.sceneTurn)) {
      issues.push(issue('missing_scene_turn', `${sceneId} is missing a sceneTurn`, { sceneId }));
    }
    if (!Array.isArray(scene?.participants) || scene.participants.length === 0) {
      issues.push(issue('missing_participants', `${sceneId} needs participants`, { sceneId }));
    } else {
      scene.participants.forEach((person, pIndex) => {
        if (!text(person?.characterId)) {
          issues.push(issue('missing_character', `${sceneId} participant ${pIndex + 1} needs characterId`, { sceneId }));
        }
        if (!text(person?.wants)) {
          issues.push(issue('missing_want', `${sceneId} participant ${person?.characterId || pIndex + 1} needs wants`, { sceneId }));
        }
        if (!text(person?.obstacle)) {
          issues.push(issue('missing_obstacle', `${sceneId} participant ${person?.characterId || pIndex + 1} needs obstacle`, { sceneId }));
        }
      });
    }

    const isLast = index === outline.scenes.length - 1;
    const link = text(scene?.causalLinkToNext);
    if (!isLast && linkIsDisconnected(link)) {
      const code = AND_THEN.test(link) ? 'and_then_gap' : 'disconnected_causal_link';
      issues.push(issue(code, `${sceneId} causalLinkToNext must use therefore/but progression, not a disconnected sequence`, {
        sceneId, causalLinkToNext: link,
      }));
    }
    if (AND_THEN.test(text(scene?.purpose)) || AND_THEN.test(text(scene?.sceneTurn))) {
      issues.push(issue('and_then_gap', `${sceneId} uses an "and then" sequence instead of a causal turn`, { sceneId }));
    }
    if (index > 0) {
      const previous = outline.scenes[index - 1];
      const before = text(scene?.immediateBefore).toLowerCase();
      const prevTurn = text(previous?.sceneTurn).toLowerCase();
      const prevId = text(previous?.sceneId).toLowerCase();
      if (before && prevTurn && !before.includes(prevId) && !before.includes(prevTurn.slice(0, Math.min(24, prevTurn.length)))) {
        issues.push(issue('broken_immediate_before', `${sceneId} immediateBefore does not follow ${previous.sceneId}`, { sceneId }));
      }
    }
  });

  return { ok: issues.length === 0, issues };
}

export function causalOutlineFromShowrunner({ outline, premise, storyBible } = {}) {
  const objectives = new Map((storyBible?.characterObjectives || []).map(entry => [entry.name || entry.characterId, entry]));
  const premiseByName = new Map((premise?.characters || []).map(character => [character.name, character]));
  const scenes = (outline?.scenes || []).map((scene, index, all) => {
    const participants = (scene.cast || []).map(name => {
      const objective = objectives.get(name);
      const character = premiseByName.get(name);
      return {
        characterId: objective?.characterId || slugify(name),
        name,
        wants: objective?.objective || character?.want || premise?.conflict || 'pursue the scene objective',
        obstacle: objective?.opposingPressure || character?.flaw || premise?.conflict || 'the opposing pressure in the scene',
      };
    });
    const next = all[index + 1];
    const turn = (scene.beats && scene.beats.at(-1)) || scene.purpose;
    return {
      sceneId: scene.id,
      title: scene.title,
      immediateBefore: index === 0
        ? `The premise is in place: ${storyBible?.specificPremiseElement || premise?.premise || 'the opening situation'}`
        : `After ${all[index - 1].id}: ${(all[index - 1].beats && all[index - 1].beats.at(-1)) || all[index - 1].purpose}`,
      participants,
      sceneTurn: turn,
      causalLinkToNext: next
        ? `${index === 0 ? 'therefore' : 'but'} ${next.purpose} because ${turn}`
        : '',
      purpose: scene.purpose,
      beats: scene.beats,
    };
  });
  return createCausalOutline({ scenes, genre: storyBible?.genre });
}

// ---------------------------------------------------------------------------
// Continuity & dependency tracker
// ---------------------------------------------------------------------------
function factKey(value) {
  return text(typeof value === 'string' ? value : value?.fact || value?.id || value?.description).toLowerCase();
}

function knowledgeMap(initial) {
  const map = new Map();
  if (initial instanceof Map) {
    for (const [key, value] of initial.entries()) {
      map.set(String(key), new Set([...(value instanceof Set ? value : value || [])].map(factKey).filter(Boolean)));
    }
  } else if (isObj(initial)) {
    for (const [key, value] of Object.entries(initial)) {
      map.set(String(key), new Set((Array.isArray(value) ? value : []).map(factKey).filter(Boolean)));
    }
  }
  return map;
}

export function createNarrativeTracker(options = {}) {
  return {
    kind: 'NarrativeTracker',
    setupsAndPayoffs: Array.isArray(options.setupsAndPayoffs) ? clone(options.setupsAndPayoffs) : [],
    audienceKnowledge: Array.isArray(options.audienceKnowledge) ? clone(options.audienceKnowledge) : [],
    characterKnowledge: knowledgeMap(options.characterKnowledge),
    unresolvedQuestions: Array.isArray(options.unresolvedQuestions) ? clone(options.unresolvedQuestions) : [],
    promises: Array.isArray(options.promises) ? clone(options.promises) : [],
    contradictions: Array.isArray(options.contradictions) ? clone(options.contradictions) : [],
    consequentialActions: Array.isArray(options.consequentialActions) ? clone(options.consequentialActions) : [],
    knowledgeLeaks: Array.isArray(options.knowledgeLeaks) ? clone(options.knowledgeLeaks) : [],
  };
}

export function recordSetup(tracker, setup = {}) {
  const entry = {
    id: text(setup.id) || `setup-${tracker.setupsAndPayoffs.length + 1}`,
    description: text(setup.description) || text(setup.setup),
    sceneId: text(setup.sceneId),
    promisedPayoff: text(setup.promisedPayoff) || text(setup.payoff),
    status: 'open',
    payoff: null,
  };
  tracker.setupsAndPayoffs.push(entry);
  if (entry.promisedPayoff) {
    tracker.promises.push({ id: `promise-${entry.id}`, setupId: entry.id, description: entry.promisedPayoff, status: 'open' });
  }
  return entry;
}

export function recordPayoff(tracker, payoff = {}) {
  const setupId = text(payoff.setupId) || text(payoff.id);
  const setup = tracker.setupsAndPayoffs.find(entry => entry.id === setupId);
  const record = {
    setupId,
    sceneId: text(payoff.sceneId),
    description: text(payoff.description) || text(payoff.payoff),
  };
  if (!setup) {
    tracker.contradictions.push({
      code: 'orphan_payoff',
      message: `Payoff references unknown setup ${setupId || '(missing id)'}`,
      payoff: record,
    });
    return record;
  }
  setup.status = 'paid';
  setup.payoff = record;
  for (const promise of tracker.promises) {
    if (promise.setupId === setup.id) promise.status = 'kept';
  }
  return record;
}

export function recordAudienceKnowledge(tracker, item) {
  const fact = factKey(item);
  if (fact && !tracker.audienceKnowledge.includes(fact)) tracker.audienceKnowledge.push(fact);
  return fact;
}

export function recordCharacterKnowledge(tracker, characterId, item) {
  const id = String(characterId);
  if (!tracker.characterKnowledge.has(id)) tracker.characterKnowledge.set(id, new Set());
  const fact = factKey(item);
  if (fact) tracker.characterKnowledge.get(id).add(fact);
  return fact;
}

export function recordCharacterAssertion(tracker, assertion = {}) {
  const characterId = String(assertion.characterId || '');
  const fact = factKey(assertion.fact || assertion.knowledge);
  const known = tracker.characterKnowledge.get(characterId);
  if (!characterId || !fact) return null;
  if (!known || !known.has(fact)) {
    const leak = {
      code: 'knowledge_leak',
      characterId,
      fact,
      sceneId: text(assertion.sceneId),
      message: `${characterId} asserted knowledge they have not witnessed: ${fact}`,
    };
    tracker.knowledgeLeaks.push(leak);
    return leak;
  }
  return null;
}

export function recordUnresolvedQuestion(tracker, question) {
  const entry = typeof question === 'string'
    ? { id: `q-${tracker.unresolvedQuestions.length + 1}`, question: text(question), status: 'open' }
    : { id: text(question.id) || `q-${tracker.unresolvedQuestions.length + 1}`, question: text(question.question), status: question.status || 'open' };
  tracker.unresolvedQuestions.push(entry);
  return entry;
}

export function recordConsequentialAction(tracker, action = {}) {
  const entry = {
    id: text(action.id) || `action-${tracker.consequentialActions.length + 1}`,
    characterId: text(action.characterId),
    sceneId: text(action.sceneId),
    description: text(action.description),
  };
  tracker.consequentialActions.push(entry);
  return entry;
}

export function serializeNarrativeTracker(tracker) {
  return {
    ...tracker,
    characterKnowledge: Object.fromEntries(
      [...tracker.characterKnowledge.entries()].map(([id, facts]) => [id, [...facts]]),
    ),
  };
}

export function auditNarrativeDependencies(tracker) {
  const unresolvedSetups = tracker.setupsAndPayoffs.filter(entry => entry.status !== 'paid');
  const unresolvedPromises = tracker.promises.filter(entry => entry.status !== 'kept');
  const unresolvedQuestions = tracker.unresolvedQuestions.filter(entry => entry.status !== 'resolved');
  const knowledgeLeaks = [...tracker.knowledgeLeaks];
  const contradictions = [...tracker.contradictions];
  const issues = [
    ...unresolvedSetups.map(entry => issue('unresolved_setup', `Setup ${entry.id} has no payoff`, { setupId: entry.id })),
    ...unresolvedPromises.map(entry => issue('unresolved_promise', `Promise ${entry.id} is still open`, { promiseId: entry.id })),
    ...knowledgeLeaks.map(leak => issue('knowledge_leak', leak.message, { characterId: leak.characterId, fact: leak.fact })),
    ...contradictions.map(entry => issue(entry.code || 'contradiction', entry.message)),
  ];
  return {
    ok: issues.length === 0,
    unresolvedSetups,
    unresolvedPromises,
    unresolvedQuestions,
    knowledgeLeaks,
    contradictions,
    issues,
  };
}

export function trackScreenplayDependencies({ storyBible, causalOutline, screenplay } = {}) {
  const tracker = createNarrativeTracker();
  const lines = Array.isArray(screenplay?.lines) ? screenplay.lines : [];
  const scenes = causalOutline?.scenes || [];
  if (storyBible?.centralQuestion) recordUnresolvedQuestion(tracker, storyBible.centralQuestion);
  scenes.forEach((scene, index) => {
    if (index === 0 && scene.sceneTurn) {
      recordSetup(tracker, {
        id: `setup-${scene.sceneId}`,
        description: scene.sceneTurn,
        sceneId: scene.sceneId,
        promisedPayoff: storyBible?.endingOrDiscovery || scene.causalLinkToNext,
      });
    }
    for (const person of scene.participants || []) {
      recordCharacterKnowledge(tracker, person.characterId, `present:${scene.sceneId}`);
    }
  });
  const lastScene = scenes.at(-1);
  if (lastScene) {
    recordPayoff(tracker, {
      setupId: `setup-${scenes[0].sceneId}`,
      sceneId: lastScene.sceneId,
      description: lastScene.sceneTurn || storyBible?.whatChanges,
    });
    const question = tracker.unresolvedQuestions[0];
    if (question) question.status = 'resolved';
  }

  const nameToId = new Map();
  for (const scene of scenes) {
    for (const person of scene.participants || []) {
      if (person.name) nameToId.set(person.name, person.characterId);
      nameToId.set(person.characterId, person.characterId);
    }
  }

  for (const line of lines) {
    const speaker = line.speaker;
    if (!speaker) continue;
    const characterId = nameToId.get(speaker) || slugify(speaker);
    recordCharacterKnowledge(tracker, characterId, `present:${line.sceneId}`);
    recordAudienceKnowledge(tracker, line.text || line.action || '');
    if (text(line.action)) {
      recordConsequentialAction(tracker, {
        characterId, sceneId: line.sceneId, description: line.action,
      });
    }
  }
  return tracker;
}

// ---------------------------------------------------------------------------
// Context-rich drafting strategy (DOC plan + Re3 narrative state)
// ---------------------------------------------------------------------------
export function selectDraftingStrategy({ sceneCount, durationSeconds, fitsContextWindow } = {}) {
  const scenes = Number(sceneCount) || 0;
  const duration = Number(durationSeconds) || 0;
  const shortByScenes = scenes > 0 && scenes <= SHORT_SCENE_LIMIT;
  const shortByDuration = duration > 0 && duration <= SHORT_DURATION_LIMIT_SECONDS;
  const comfortable = fitsContextWindow === true
    || (fitsContextWindow !== false && (
      (shortByScenes && (duration === 0 || shortByDuration))
      || (scenes === 0 && shortByDuration)
    ));
  const strategy = comfortable ? 'single_head_writer_full_context' : 'hierarchical_sequence_handoff';
  return {
    strategy,
    sceneCount: scenes,
    durationSeconds: duration,
    fitsContextWindow: comfortable,
    reason: comfortable
      ? 'Episode fits a single head-writer pass with the full StoryBible and CausalOutline in context.'
      : 'Episode exceeds the short-production context window; draft by sequence and hand off actual preceding dialogue.',
  };
}

function normalizeTurn(turn, index) {
  if (typeof turn === 'string') {
    return { index, speaker: null, text: turn, action: '', sceneId: '' };
  }
  return {
    index: Number.isInteger(turn?.index) ? turn.index : index,
    sceneId: text(turn?.sceneId),
    speaker: turn?.speaker ?? null,
    text: text(turn?.text),
    action: text(turn?.action),
    duration: Number.isFinite(turn?.duration) ? turn.duration : undefined,
  };
}

export function buildSequenceContextHandoff({
  sequenceIndex = 0,
  storyBible = null,
  causalOutline = null,
  precedingDialogueTurns = [],
  characterKnowledge = null,
  emotionalState = {},
  activeSetups = [],
  activePayoffs = [],
  unresolvedPromises = [],
  tracker = null,
} = {}) {
  const turns = (Array.isArray(precedingDialogueTurns) ? precedingDialogueTurns : []).map(normalizeTurn);
  const serializedKnowledge = characterKnowledge instanceof Map
    ? Object.fromEntries([...characterKnowledge.entries()].map(([id, facts]) => [id, [...(facts instanceof Set ? facts : facts || [])]]))
    : (tracker?.characterKnowledge instanceof Map
      ? serializeNarrativeTracker(tracker).characterKnowledge
      : (characterKnowledge || {}));
  const setups = activeSetups.length
    ? clone(activeSetups)
    : (tracker?.setupsAndPayoffs || []).filter(entry => entry.status !== 'paid');
  const payoffs = activePayoffs.length
    ? clone(activePayoffs)
    : (tracker?.setupsAndPayoffs || []).filter(entry => entry.status === 'paid').map(entry => entry.payoff);
  const promises = unresolvedPromises.length
    ? clone(unresolvedPromises)
    : (tracker?.promises || []).filter(entry => entry.status !== 'kept');

  return {
    kind: 'NarrativeStateHandoff',
    sequenceIndex,
    storyBible: storyBible ? clone(storyBible) : null,
    causalOutline: causalOutline ? clone(causalOutline) : null,
    precedingDialogueTurns: turns,
    precedingDialogueText: turns.map(turn => {
      const who = turn.speaker || 'ACTION';
      const body = turn.text || turn.action;
      return `${who}: ${body}`.trim();
    }),
    characterKnowledge: serializedKnowledge,
    emotionalState: clone(emotionalState) || {},
    activeSetups: setups,
    activePayoffs: payoffs,
    unresolvedPromises: promises,
  };
}

export function developShowrunnerStory({ brief, briefArtifact, premise, outline, research, screenplay } = {}) {
  const storyBible = storyBibleFromShowrunner({ brief, briefArtifact, premise, research });
  const bibleValidation = validateStoryBible(storyBible);
  const causalOutline = outline ? causalOutlineFromShowrunner({ outline, premise, storyBible }) : null;
  const outlineValidation = causalOutline ? validateCausalOutline(causalOutline) : { ok: false, issues: [issue('missing_outline', 'Causal outline has not been built yet')] };
  const durationSeconds = briefArtifact?.format?.durationSeconds ?? 0;
  const sceneCount = causalOutline?.scenes?.length || outline?.scenes?.length || 0;
  const drafting = selectDraftingStrategy({ sceneCount, durationSeconds });
  const tracker = screenplay
    ? trackScreenplayDependencies({ storyBible, causalOutline, screenplay })
    : createNarrativeTracker();
  const audit = screenplay ? auditNarrativeDependencies(tracker) : null;
  const handoff = drafting.strategy === 'hierarchical_sequence_handoff'
    ? buildSequenceContextHandoff({
      sequenceIndex: 0,
      storyBible,
      causalOutline,
      precedingDialogueTurns: screenplay?.lines || [],
      tracker,
      emotionalState: { intendedEmotion: storyBible.intendedEmotion },
    })
    : null;
  return {
    storyBible,
    bibleValidation,
    causalOutline,
    outlineValidation,
    drafting,
    tracker: serializeNarrativeTracker(tracker),
    audit,
    handoff,
  };
}
