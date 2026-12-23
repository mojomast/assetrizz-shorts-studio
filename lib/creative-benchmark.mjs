// Independent creative evaluation and benchmark suite for RizzTV.
// Briefs describe production constraints only. This module never stores
// expected jokes, sample stories, or target creative outputs.
// Automated metrics are diagnostics, not quality scores. Vision reviews and
// rubric scores are accepted only when a human or an actual inspection
// supplied them; missing evidence is reported as missing.

import { createHash, randomBytes } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';

export const VOICE_ENABLED_DEFAULT = false;

export const DURATION_MATRIX = Object.freeze({
  short_20_40s: Object.freeze({
    id: 'short_20_40s', minSeconds: 20, maxSeconds: 40, targetSeconds: 30,
  }),
  standard_60_90s: Object.freeze({
    id: 'standard_60_90s', minSeconds: 60, maxSeconds: 90, targetSeconds: 75,
  }),
  multi_scene_120_180s: Object.freeze({
    id: 'multi_scene_120_180s', minSeconds: 120, maxSeconds: 180, targetSeconds: 150,
  }),
});

export const DURATION_IDS = Object.freeze(Object.keys(DURATION_MATRIX));
export const PRODUCTION_PATHS = Object.freeze(['sequential', 'swarm']);
export const CANONICAL_BRIEF_IDS = Object.freeze(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L']);

export const BENCHMARK_BRIEFS = Object.freeze([
  Object.freeze({
    id: 'A',
    title: 'Diner coffee machine before opening',
    genre: 'character comedy',
    brief: 'Two diner employees dealing with a broken coffee machine before opening. Character comedy with physical business.',
    constraints: Object.freeze([
      'Exactly two on-screen employees.',
      'The coffee machine is broken and the diner has not opened yet.',
      'Comedy should come from character behaviour and physical business with the machine and the room.',
    ]),
    tags: Object.freeze(['character-comedy', 'physical-business', 'two-hander', 'single-location']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'B',
    title: 'Siblings clearing a late father\'s garage',
    genre: 'character drama',
    brief: 'Three siblings clearing out their late father\'s garage who disagree about an apparently worthless object. Character drama.',
    constraints: Object.freeze([
      'Three siblings.',
      'The setting is the late father\'s garage.',
      'The disagreement centres on an apparently worthless object.',
    ]),
    tags: Object.freeze(['character-drama', 'ensemble', 'prop-disagreement']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'C',
    title: 'Municipal meeting and a personal feud',
    genre: 'civic comedy-drama',
    brief: 'A small-town municipal meeting where an increasingly specific complaint reveals a longstanding personal feud.',
    constraints: Object.freeze([
      'The scene is a small-town municipal meeting.',
      'A complaint becomes more specific as the meeting continues.',
      'The specifics should reveal a longstanding personal feud.',
    ]),
    tags: Object.freeze(['meeting', 'ensemble', 'escalating-complaint']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'D',
    title: 'Overnight railway ticket discrepancy',
    genre: 'mystery',
    brief: 'An overnight railway worker discovering a discrepancy between a passenger\'s ticket and the station\'s historical timetable.',
    constraints: Object.freeze([
      'Overnight railway setting.',
      'A passenger ticket and a historical station timetable must both be present.',
      'The worker discovers a discrepancy between those two records.',
    ]),
    tags: Object.freeze(['mystery', 'prop-evidence', 'overnight']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'E',
    title: 'Retro science-fiction submarine inspection',
    genre: 'science fiction',
    brief: 'A retro science-fiction submarine crew trying to conceal a mistake from an approaching inspection officer.',
    constraints: Object.freeze([
      'Retro science-fiction submarine setting.',
      'A crew is trying to conceal a mistake.',
      'An inspection officer is approaching.',
    ]),
    tags: Object.freeze(['science-fiction', 'ensemble', 'concealment']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'F',
    title: 'Mockumentary of a struggling local business',
    genre: 'mockumentary',
    brief: 'A mockumentary about a struggling local business.',
    constraints: Object.freeze([
      'Mockumentary presentation.',
      'The subject is a struggling local business.',
      'Talking-head or observational documentary grammar is appropriate.',
    ]),
    tags: Object.freeze(['mockumentary', 'local-business']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'G',
    title: 'Documentary explanation of a verified topic',
    genre: 'documentary',
    brief: 'A documentary-style explanation of a verified real-world topic with appropriate sources and visual examples.',
    constraints: Object.freeze([
      'Documentary-style explanation.',
      'The topic must be a verified real-world subject.',
      'Include appropriate sources and visual examples.',
      'Do not invent facts, citations, or archival claims.',
    ]),
    tags: Object.freeze(['documentary', 'sources', 'visual-examples', 'nonfiction']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'H',
    title: 'Talk-show host and an evasive guest',
    genre: 'talk show',
    brief: 'A talk-show host interviewing a difficult guest who persistently avoids answering the question.',
    constraints: Object.freeze([
      'Talk-show interview format.',
      'A host asks a question.',
      'The guest persistently avoids answering that question.',
    ]),
    tags: Object.freeze(['talk-show', 'interview', 'evasion']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'I',
    title: 'Silent visual comedy of props and reactions',
    genre: 'silent comedy',
    brief: 'A silent visual comedy dependent entirely on prop placement, timing, and character reactions.',
    constraints: Object.freeze([
      'No spoken dialogue.',
      'Comedy depends on prop placement, timing, and character reactions.',
      'Do not add narration or captions that explain the joke in words.',
    ]),
    tags: Object.freeze(['silent', 'visual-comedy', 'props', 'timing']),
    defaultDuration: 'short_20_40s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: true,
  }),
  Object.freeze({
    id: 'J',
    title: 'Continuing episode from a previous production',
    genre: 'serial drama',
    brief: 'A continuing episode using characters and consequences established in a previous production.',
    constraints: Object.freeze([
      'Requires a previous production as continuity source.',
      'Reuse characters established in that previous production.',
      'Consequences from the previous production must remain in force.',
      'Do not reset relationships, injuries, promises, or revealed facts.',
    ]),
    tags: Object.freeze(['serial', 'continuity', 'sequel']),
    defaultDuration: 'standard_60_90s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: true,
    silent: false,
  }),
  Object.freeze({
    id: 'K',
    title: 'Single-location ensemble of five or more actors',
    genre: 'ensemble',
    brief: 'A single-location production with five or more interacting actors.',
    constraints: Object.freeze([
      'One location for the whole production.',
      'Five or more interacting actors.',
      'The actors must interact with one another, not appear as isolated vignettes.',
    ]),
    tags: Object.freeze(['ensemble', 'single-location', 'five-plus-actors']),
    defaultDuration: 'multi_scene_120_180s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
  Object.freeze({
    id: 'L',
    title: 'Multi-location production with a visual reveal',
    genre: 'visual drama',
    brief: 'A multi-location production requiring persistent prop identity, lighting changes, and a meaningful visual reveal.',
    constraints: Object.freeze([
      'More than one location.',
      'A hero prop must keep a persistent identity across locations.',
      'Lighting must change in a motivated way.',
      'The production needs a meaningful visual reveal.',
    ]),
    tags: Object.freeze(['multi-location', 'prop-identity', 'lighting', 'visual-reveal']),
    defaultDuration: 'multi_scene_120_180s',
    paths: PRODUCTION_PATHS,
    requiresPreviousProduction: false,
    silent: false,
  }),
]);

export const CREATIVE_RUBRIC_DIMENSIONS = Object.freeze([
  dimension('premiseSpecificity', 'Premise specificity', {
    1: 'The premise is generic and could belong to almost any production.',
    2: 'The premise names a situation but leaves the distinctive constraint vague.',
    3: 'The premise is identifiable and playable, with one clear constraint.',
    4: 'The premise is specific in situation, constraint, and dramatic pressure.',
    5: 'The premise is unmistakably particular and every later choice follows from it.',
  }),
  dimension('narrativeCoherence', 'Narrative coherence', {
    1: 'Events do not follow from one another; the episode is hard to retell.',
    2: 'A rough sequence exists, but causes, stakes, or the ending are unclear.',
    3: 'The episode can be retold and reaches a comprehensible end.',
    4: 'Causes, stakes, and the ending are clear and internally consistent.',
    5: 'Every beat advances a coherent through-line with no dropped logic.',
  }),
  dimension('characterDistinction', 'Character distinction', {
    1: 'Speakers are interchangeable in want, knowledge, or behaviour.',
    2: 'Names differ, but wants and tactics mostly overlap.',
    3: 'At least the principal characters pursue distinguishable wants.',
    4: 'Characters differ in want, knowledge, status, and tactic.',
    5: 'Each character is recognizable from behaviour even without a name label.',
  }),
  dimension('dialogueNaturalness', 'Dialogue naturalness', {
    1: 'Lines read as labels, exposition dumps, or stock filler.',
    2: 'Some lines sound spoken, but many are stiff or interchangeable.',
    3: 'Most lines sound speakable for the situation.',
    4: 'Lines sound spoken, specific, and fitted to the speaker.',
    5: 'Dialogue feels lived-in, economical, and impossible to swap across speakers.',
  }),
  dimension('responsivenessBetweenSpeakers', 'Responsiveness between speakers', {
    1: 'Turns ignore what was just said or done.',
    2: 'Occasional replies connect; many turns restart the topic.',
    3: 'Speakers usually answer the previous beat.',
    4: 'Replies pick up wording, tactics, or unfinished business from the prior turn.',
    5: 'The exchange is a continuous negotiation; silence and action also answer.',
  }),
  dimension('emotionalCredibility', 'Emotional credibility', {
    1: 'Emotions are announced or jump without cause.',
    2: 'Feelings are named more often than shown.',
    3: 'Emotional reactions generally fit the stakes.',
    4: 'Emotion is shown through behaviour and changes with new information.',
    5: 'Emotional shifts are earned, specific, and visible in performance.',
  }),
  dimension('pacing', 'Pacing', {
    1: 'The episode stalls, rushes, or repeats without dramatic purpose.',
    2: 'Some beats land, but timing fights the material.',
    3: 'The episode moves at a watchable rate for its duration.',
    4: 'Beats arrive when the audience needs them, with useful holds.',
    5: 'Timing, holds, and acceleration are precise for this material.',
  }),
  dimension('originality', 'Originality', {
    1: 'The treatment is a stock template with no particular angle.',
    2: 'A familiar situation is played in a familiar way.',
    3: 'The treatment has at least one distinctive choice.',
    4: 'Several choices feel specific to this premise and these characters.',
    5: 'The episode finds a fresh, coherent angle that still serves the brief.',
  }),
  dimension('setupAndPayoff', 'Setup and payoff', {
    1: 'Promises, props, or questions are introduced and abandoned.',
    2: 'Some setups return, but the main promise is weak or unearned.',
    3: 'The main setup receives a recognizable payoff.',
    4: 'Setups return with consequence; the payoff changes the situation.',
    5: 'Setups and payoffs are precise, surprising, and dramatically necessary.',
  }),
  dimension('visualComposition', 'Visual composition', {
    1: 'Framing hides the action or the subject of the beat.',
    2: 'Coverage is readable but generic or poorly centred.',
    3: 'Shots generally show who is acting and what matters.',
    4: 'Framing, scale, and emphasis support the beat.',
    5: 'Composition makes the dramatic point visible without explanation.',
  }),
  dimension('spatialPlausibility', 'Spatial plausibility', {
    1: 'Bodies, props, or geography contradict the space.',
    2: 'The space is roughly readable, with noticeable placement errors.',
    3: 'Actors and props occupy a believable shared space.',
    4: 'Blocking, reach, and eyelines respect the room.',
    5: 'Space is used dramatically and remains physically consistent.',
  }),
  dimension('performance', 'Performance', {
    1: 'Acting is absent, frozen, or unrelated to the beat.',
    2: 'Poses change, but intention is hard to read.',
    3: 'Performances communicate the basic action of each beat.',
    4: 'Gesture, gaze, and timing support character and tactic.',
    5: 'Performance carries subtext and reaction with specific physical choices.',
  }),
  dimension('continuity', 'Continuity', {
    1: 'Identity, props, wardrobe, or facts reset between shots.',
    2: 'Continuity mostly holds, with noticeable breaks.',
    3: 'Principal identities and facts remain stable.',
    4: 'Props, lighting, positions, and facts persist unless changed on screen.',
    5: 'Continuity is exact, including consequences carried from earlier beats.',
  }),
  dimension('entertainmentValue', 'Entertainment value', {
    1: 'The episode is inert or confusing to watch.',
    2: 'A few moments hold attention; most of the runtime does not.',
    3: 'The episode is watchable and delivers its basic promise.',
    4: 'The episode holds attention and rewards watching to the end.',
    5: 'The episode is compelling throughout and earns its ending.',
  }),
  dimension('desireToWatchAnotherEpisode', 'Desire to watch another episode', {
    1: 'Nothing invites a further episode.',
    2: 'A sequel is conceivable but not wanted.',
    3: 'A further episode is plausible if the same characters return.',
    4: 'The ending leaves a specific reason to watch another episode.',
    5: 'The episode creates a strong, earned wish to continue with these characters.',
  }),
]);

export const CREATIVE_RUBRIC_IDS = Object.freeze(CREATIVE_RUBRIC_DIMENSIONS.map(d => d.id));

export const CREATIVE_DIAGNOSTIC_IDS = Object.freeze([
  'utteranceLengthDistribution',
  'repeatedPhraseRate',
  'consecutiveShortExchanges',
  'speakerDistribution',
  'pauseDistribution',
  'shotDurationDistribution',
  'subtitleReadingSpeed',
  'unresolvedNarrativeDependencies',
  'dialoguePreservationThroughCompilation',
  'visualDefectsPerInspectedShot',
  'repairSuccessAndRegressionRates',
]);

export const BENCHMARK_ARTIFACT_FILES = Object.freeze([
  'brief.json',
  'outline.json',
  'raw-screenplay.json',
  'revised-screenplay.json',
  'compiled-screenplay.json',
  'preview-frames/',
  'episode.mp4',
  'vision-evidence.json',
  'applied-repairs.json',
  'diagnostics.json',
  'costs-and-timing.json',
  'provenance.json',
]);

const IDENTIFYING_KEYS = /^(projectId|productionId|episodeId|renderId|jobId|turnId|messageId|requestId|conversationId|sessionId|createdAt|updatedAt|startedAt|endedAt|finishedAt|timestamp|timestamps|branch|branchName|gitBranch|gitSha|commit|sha|revisionId|model|provider|providerKind|baseUrl|url|filePath|cwd|hostname|user|author|owner|live|fixture|provenance|disclaimer|claimRealModelSpeedup)$/i;
const PRODUCTION_LIKE_ID = /^(prod|proj|job|render|run|bench)[-_]/i;
const BRANCH_VALUE = /\b(cursor\/[a-z0-9._/-]+|origin\/[a-z0-9._/-]+|refs\/heads\/[a-z0-9._/-]+)\b/i;
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

function dimension(id, label, anchors) {
  return Object.freeze({
    id,
    label,
    scale: Object.freeze({ ...anchors }),
  });
}

function isObj(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function clone(value) {
  return value == null ? value : structuredClone(value);
}

function round(value, digits = 4) {
  if (!Number.isFinite(value)) return value;
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function wordCount(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean).length;
}

function charCount(text) {
  return Array.from(String(text ?? '')).length;
}

function normalizePhrase(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
}

function percentileNearestRank(sorted, p) {
  if (!sorted.length) return 0;
  const rank = Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length)));
  return sorted[rank - 1];
}

function median(sorted) {
  if (!sorted.length) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((sum, n) => sum + n, 0) / values.length;
}

function numericDistribution(values) {
  const nums = values.filter(n => Number.isFinite(n)).slice().sort((a, b) => a - b);
  if (!nums.length) {
    return { count: 0, mean: 0, median: 0, p90: 0, min: 0, max: 0, values: [] };
  }
  return {
    count: nums.length,
    mean: round(mean(nums)),
    median: round(median(nums)),
    p90: round(percentileNearestRank(nums, 90)),
    min: nums[0],
    max: nums[nums.length - 1],
    values: nums.map(n => round(n)),
  };
}

function giniCoefficient(values) {
  const xs = values.filter(n => Number.isFinite(n) && n >= 0).slice().sort((a, b) => a - b);
  const n = xs.length;
  if (!n) return 0;
  const sum = xs.reduce((a, b) => a + b, 0);
  if (!sum) return 0;
  let acc = 0;
  for (let i = 0; i < n; i++) acc += (2 * (i + 1) - n - 1) * xs[i];
  return round(acc / (n * sum));
}

function hashSeed(text) {
  return createHash('sha256').update(String(text)).digest();
}

function mulberry32(seedInt) {
  let t = seedInt >>> 0;
  return function next() {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seedToInt(seed) {
  const hex = createHash('sha256').update(String(seed)).digest('hex').slice(0, 8);
  return Number.parseInt(hex, 16) >>> 0;
}

export function getBenchmarkBrief(id) {
  const key = String(id || '').trim().toUpperCase();
  return BENCHMARK_BRIEFS.find(brief => brief.id === key) || null;
}

export function listBenchmarkBriefs() {
  return BENCHMARK_BRIEFS.map(brief => clone(brief));
}

export function resolveDuration(durationId) {
  if (!durationId) return DURATION_MATRIX.standard_60_90s;
  const found = DURATION_MATRIX[durationId];
  if (!found) throw new Error(`Unknown duration bucket "${durationId}"`);
  return found;
}

export function formatBriefForProduction(brief, { durationId, path, previousProduction } = {}) {
  const record = typeof brief === 'string' ? { id: 'custom', brief, constraints: [] } : brief;
  if (!record?.brief) throw new Error('Brief text is required');
  const duration = resolveDuration(durationId || record.defaultDuration);
  const parts = [String(record.brief).trim()];
  for (const constraint of asArray(record.constraints)) parts.push(String(constraint));
  parts.push(`Target duration: ${duration.targetSeconds} seconds (acceptable range ${duration.minSeconds}–${duration.maxSeconds} seconds).`);
  if (path) parts.push(`Production path: ${path}.`);
  if (record.requiresPreviousProduction) {
    if (!previousProduction) {
      parts.push('This is a continuing episode. Use characters and consequences from the supplied previous production.');
    } else {
      const names = asArray(previousProduction.characters || previousProduction.creative?.characters)
        .map(ch => (typeof ch === 'string' ? ch : ch?.name))
        .filter(Boolean);
      const title = previousProduction.title || previousProduction.concept?.title || previousProduction.creative?.concept?.title || 'the previous production';
      parts.push(`Continuity source: ${title}.`);
      if (names.length) parts.push(`Established characters: ${names.join(', ')}.`);
      parts.push('Keep consequences established in that previous production.');
    }
  }
  parts.push('Speech synthesis stays disabled.');
  return parts.join(' ');
}

export function expandBriefMatrix(briefs = BENCHMARK_BRIEFS, {
  durations = DURATION_IDS,
  paths = PRODUCTION_PATHS,
} = {}) {
  const durationIds = asArray(durations).length ? durations : DURATION_IDS;
  const pathIds = asArray(paths).length ? paths : PRODUCTION_PATHS;
  const rows = [];
  for (const brief of briefs) {
    for (const durationId of durationIds) {
      resolveDuration(durationId);
      for (const path of pathIds) {
        if (!PRODUCTION_PATHS.includes(path)) throw new Error(`Unknown production path "${path}"`);
        rows.push({
          briefId: brief.id,
          durationId,
          path,
          targetSeconds: DURATION_MATRIX[durationId].targetSeconds,
          productionBrief: formatBriefForProduction(brief, { durationId, path }),
        });
      }
    }
  }
  return rows;
}

function normalizeHoldoutBrief(raw, index) {
  if (!isObj(raw)) throw new Error(`Holdout brief ${index + 1} must be an object`);
  const id = String(raw.id || '').trim();
  const brief = String(raw.brief || raw.prompt || raw.text || '').trim();
  if (!id) throw new Error(`Holdout brief ${index + 1} is missing id`);
  if (!brief) throw new Error(`Holdout brief "${id}" is missing brief text`);
  if (CANONICAL_BRIEF_IDS.includes(id.toUpperCase()) && id.length === 1) {
    throw new Error(`Holdout brief id "${id}" collides with the canonical A–L suite`);
  }
  const defaultDuration = raw.defaultDuration || raw.durationId || 'standard_60_90s';
  resolveDuration(defaultDuration);
  const paths = asArray(raw.paths).length ? raw.paths.map(String) : [...PRODUCTION_PATHS];
  for (const path of paths) {
    if (!PRODUCTION_PATHS.includes(path)) throw new Error(`Holdout brief "${id}" has unknown path "${path}"`);
  }
  return {
    id,
    title: String(raw.title || id),
    genre: String(raw.genre || 'unspecified'),
    brief,
    constraints: asArray(raw.constraints).map(String),
    tags: asArray(raw.tags).map(String),
    defaultDuration,
    paths,
    requiresPreviousProduction: raw.requiresPreviousProduction === true,
    silent: raw.silent === true,
    holdout: true,
  };
}

export function loadHoldoutBriefs(source) {
  if (source == null || source === '') throw new Error('Holdout source is required');
  let parsed = source;
  if (typeof source === 'string') {
    const trimmed = source.trim();
    const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');
    const text = looksLikeJson ? source : readFileSync(resolve(source), 'utf8');
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`Holdout JSON could not be parsed: ${error.message}`);
    }
  }
  const list = Array.isArray(parsed) ? parsed : asArray(parsed?.briefs);
  if (!list.length) throw new Error('Holdout JSON must contain a non-empty briefs array');
  const briefs = list.map((item, index) => normalizeHoldoutBrief(item, index));
  const ids = new Set();
  for (const brief of briefs) {
    if (ids.has(brief.id)) throw new Error(`Duplicate holdout brief id "${brief.id}"`);
    ids.add(brief.id);
  }
  return {
    briefs,
    durationMatrix: DURATION_MATRIX,
    paths: PRODUCTION_PATHS,
    matrix: expandBriefMatrix(briefs),
  };
}

function screenplayScenesOf(input) {
  if (!input) return [];
  if (Array.isArray(input?.scenes) && input.scenes.some(scene => Array.isArray(scene?.lines))) return input.scenes;
  if (Array.isArray(input?.screenplay?.scenes)) return input.screenplay.scenes;
  if (Array.isArray(input?.creative?.screenplay?.scenes)) return input.creative.screenplay.scenes;
  if (Array.isArray(input?.episode?.screenplay?.scenes)) return input.episode.screenplay.scenes;
  if (Array.isArray(input?.bible?.approvedScreenplay?.scenes)) return input.bible.approvedScreenplay.scenes;
  return [];
}

function episodeOf(input) {
  if (!input) return null;
  if (Array.isArray(input.lines)) return input;
  if (Array.isArray(input.episode?.lines)) return input.episode;
  if (Array.isArray(input.compiled?.lines)) return input.compiled;
  if (Array.isArray(input.compiledScreenplay?.lines)) return input.compiledScreenplay;
  return null;
}

function normalizeDialogueText(text) {
  return String(text ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function characterKeys(value, characters = []) {
  const keys = new Set();
  const add = (item) => {
    const text = String(item ?? '').trim().toLowerCase();
    if (text) keys.add(text);
  };
  if (value && typeof value === 'object') {
    add(value.id);
    add(value.characterId);
    add(value.name);
    add(value.characterName);
  } else {
    add(value);
  }
  for (const character of characters) {
    const id = String(character?.id || character?.characterId || '').trim().toLowerCase();
    const name = String(character?.name || '').trim().toLowerCase();
    if ((id && keys.has(id)) || (name && keys.has(name))) {
      add(id);
      add(name);
    }
  }
  return keys;
}

function speakersMatch(left, right, characters = []) {
  if (!left || !right) return true;
  const a = characterKeys(left, characters);
  const b = characterKeys(right, characters);
  for (const key of a) if (b.has(key)) return true;
  return false;
}

function speakerName(line, characters = [], cast = []) {
  if (line?.speaker == null && line?.actorId == null && line?.character == null && line?.characterId == null && line?.characterName == null) return null;
  if (typeof line.characterName === 'string' && line.characterName.trim()) return line.characterName.trim();
  if (typeof line.speaker === 'string' && line.speaker.trim()) {
    const named = characters.find(ch => String(ch?.id || '').toLowerCase() === line.speaker.trim().toLowerCase() || String(ch?.name || '').toLowerCase() === line.speaker.trim().toLowerCase());
    return named?.name || line.speaker.trim();
  }
  if (typeof line.character === 'string' && line.character.trim()) return line.character.trim();
  const actorRef = line.actorId || line.characterId;
  if (typeof actorRef === 'string' && actorRef.trim()) {
    const named = characters.find(ch => String(ch?.id || '').toLowerCase() === actorRef.trim().toLowerCase() || String(ch?.name || '').toLowerCase() === actorRef.trim().toLowerCase());
    return named?.name || actorRef;
  }
  if (Number.isInteger(line.speaker) && line.speaker >= 0) {
    const fromChars = characters[line.speaker]?.name;
    if (fromChars) return fromChars;
    if (typeof cast[line.speaker] === 'string') return cast[line.speaker];
  }
  return line.speaker == null ? null : String(line.speaker);
}

function isSilentLine(line) {
  if (!line) return true;
  if (line.silent === true) return true;
  if (line.speaker == null && !String(line.text || '').trim()) return true;
  if (line.kind === 'action' && !String(line.text || '').trim()) return true;
  return !String(line.text || '').trim();
}

function flattenScreenplayTurns(scenes, characters = []) {
  const turns = [];
  asArray(scenes).forEach((scene, sceneIndex) => {
    asArray(scene?.lines).forEach((line, lineIndex) => {
      turns.push({
        sceneId: scene.id || `scene-${sceneIndex + 1}`,
        sceneIndex,
        lineIndex,
        speaker: speakerName(line, characters),
        characterId: line?.characterId || line?.actorId || null,
        text: String(line?.text ?? ''),
        duration: Number(line?.duration) || 0,
        silent: isSilentLine(line),
        action: line?.action || '',
        source: 'screenplay',
      });
    });
  });
  return turns;
}

function flattenEpisodeTurns(episode, characters = []) {
  const cast = asArray(episode?.cast);
  return asArray(episode?.lines).map((line, index) => ({
    sceneId: line?.sceneId || null,
    sceneIndex: null,
    lineIndex: index,
    speaker: speakerName(line, characters, cast),
    characterId: line?.characterId || line?.actorId || null,
    text: String(line?.text ?? ''),
    duration: Number(line?.duration) || 0,
    silent: isSilentLine(line),
    action: line?.action || '',
    shot: line?.shot || null,
    source: 'episode',
  }));
}

export function extractProductionTurns(input = {}) {
  const characters = asArray(input.characters || input.creative?.characters || input.episode?.characters);
  const episode = episodeOf(input);
  const scenes = screenplayScenesOf(input.screenplay || input.rawScreenplay || input.revisedScreenplay || input);
  const compiledTurns = episode ? flattenEpisodeTurns(episode, characters) : [];
  const authoredTurns = scenes.length ? flattenScreenplayTurns(scenes, characters) : compiledTurns;
  const turns = compiledTurns.length ? compiledTurns : authoredTurns;
  return { characters, episode, scenes, authoredTurns, compiledTurns, turns };
}

function spokenOf(turns) {
  return turns.filter(turn => !turn.silent && String(turn.text || '').trim());
}

function ngrams(text, n = 3) {
  const words = normalizePhrase(text).split(' ').filter(Boolean);
  if (words.length < n) return words.length ? [words.join(' ')] : [];
  const out = [];
  for (let i = 0; i <= words.length - n; i++) out.push(words.slice(i, i + n).join(' '));
  return out;
}

function utteranceLengthDistribution(spoken) {
  const lengths = spoken.map(turn => wordCount(turn.text));
  const dist = numericDistribution(lengths);
  const short = lengths.filter(n => n <= 6).length;
  const long = lengths.filter(n => n > 15).length;
  return {
    spokenCount: spoken.length,
    mean: dist.mean,
    median: dist.median,
    p90: dist.p90,
    min: dist.min,
    max: dist.max,
    shareAtMost6Words: spoken.length ? round(short / spoken.length) : 0,
    shareOver15Words: spoken.length ? round(long / spoken.length) : 0,
    note: 'Diagnostic only. Short lines are not automatically bad and long lines are not automatically good.',
  };
}

function repeatedPhraseRate(spoken) {
  const grams = spoken.flatMap(turn => ngrams(turn.text, 3));
  const counts = new Map();
  for (const gram of grams) counts.set(gram, (counts.get(gram) || 0) + 1);
  const repeatedOccurrences = [...counts.values()].filter(n => n > 1).reduce((sum, n) => sum + n, 0);
  const lineCounts = new Map();
  for (const turn of spoken) {
    const key = normalizePhrase(turn.text);
    if (!key) continue;
    lineCounts.set(key, (lineCounts.get(key) || 0) + 1);
  }
  const repeatedLines = [...lineCounts.values()].filter(n => n > 1).reduce((sum, n) => sum + n, 0);
  return {
    ngramSize: 3,
    ngramCount: grams.length,
    repeatedNgramOccurrences: repeatedOccurrences,
    rate: grams.length ? round(repeatedOccurrences / grams.length) : 0,
    repeatedLineOccurrences: repeatedLines,
    repeatedLineRate: spoken.length ? round(repeatedLines / spoken.length) : 0,
  };
}

function consecutiveShortExchanges(spoken) {
  let pairs = 0;
  let longest = 0;
  let streak = 0;
  const examples = [];
  for (let i = 0; i < spoken.length; i++) {
    const short = wordCount(spoken[i].text) <= 6;
    if (short) {
      streak += 1;
      longest = Math.max(longest, streak);
    } else {
      streak = 0;
    }
    if (i > 0 && wordCount(spoken[i - 1].text) <= 6 && short) {
      pairs += 1;
      if (examples.length < 8) {
        examples.push({
          firstIndex: spoken[i - 1].lineIndex,
          secondIndex: spoken[i].lineIndex,
          first: spoken[i - 1].text,
          second: spoken[i].text,
        });
      }
    }
  }
  return {
    consecutiveShortPairs: pairs,
    longestShortStreak: longest,
    spokenCount: spoken.length,
    examples,
    note: 'Diagnostic only. Consecutive short exchanges are not automatically a defect.',
  };
}

function speakerDistribution(spoken) {
  const counts = new Map();
  for (const turn of spoken) {
    const name = turn.speaker || '(unattributed)';
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const total = spoken.length;
  const shares = [...counts.entries()].map(([speaker, count]) => ({
    speaker,
    count,
    share: total ? round(count / total) : 0,
  })).sort((a, b) => b.count - a.count || a.speaker.localeCompare(b.speaker));
  const gini = giniCoefficient(shares.map(row => row.count));
  return {
    spokenCount: total,
    speakers: shares,
    gini,
    balance: round(1 - gini),
  };
}

function pauseDistribution(turns) {
  const pauses = turns.filter(turn => turn.silent).map(turn => turn.duration).filter(n => n > 0);
  return {
    pauseCount: pauses.length,
    ...numericDistribution(pauses),
  };
}

function shotDurationDistribution(turns) {
  const durations = turns.map(turn => turn.duration).filter(n => n > 0);
  return numericDistribution(durations);
}

function subtitleReadingSpeed(spoken) {
  const rows = spoken.map(turn => {
    const duration = turn.duration > 0 ? turn.duration : 0;
    const cps = duration > 0 ? charCount(turn.text) / duration : 0;
    return {
      lineIndex: turn.lineIndex,
      speaker: turn.speaker,
      cps: round(cps),
      duration,
      characters: charCount(turn.text),
      exceeds20Cps: cps > 20,
    };
  });
  const cpsValues = rows.map(row => row.cps);
  const exceeding = rows.filter(row => row.exceeds20Cps).length;
  return {
    spokenCount: spoken.length,
    ...numericDistribution(cpsValues),
    exceeding20CpsCount: exceeding,
    exceeding20CpsShare: spoken.length ? round(exceeding / spoken.length) : 0,
    lines: rows,
  };
}

function unresolvedNarrativeDependencies(input, extracted) {
  const unresolved = [];
  const spoken = spokenOf(extracted.turns);
  spoken.forEach((turn, index) => {
    if (!/[?？]$/.test(turn.text.trim())) return;
    const later = spoken.slice(index + 1);
    const answered = later.some(next => next.speaker && next.speaker !== turn.speaker);
    if (!answered) {
      unresolved.push({
        kind: 'unanswered-question',
        sceneId: turn.sceneId,
        lineIndex: turn.lineIndex,
        text: turn.text,
      });
    }
  });

  const outlineScenes = asArray(input.outline?.scenes || input.creative?.outline?.scenes);
  const corpus = normalizePhrase([
    ...extracted.turns.map(turn => `${turn.text} ${turn.action}`),
    ...asArray(extracted.episode?.stage?.scenes).map(scene => `${scene.name || ''} ${scene.location || ''}`),
  ].join(' '));
  for (const scene of outlineScenes) {
    const summary = String(scene.summary || scene.beat || scene.title || '').trim();
    if (!summary) continue;
    const tokens = normalizePhrase(summary).split(' ').filter(word => word.length >= 5);
    if (!tokens.length) continue;
    const hits = tokens.filter(token => corpus.includes(token));
    if (hits.length === 0) {
      unresolved.push({
        kind: 'outline-beat-absent',
        sceneId: scene.id || null,
        text: summary,
      });
    }
  }

  const declaredProps = [];
  for (const scene of extracted.scenes) {
    for (const prop of asArray(scene.props)) {
      const label = typeof prop === 'string' ? prop : (prop?.label || prop?.id || prop?.name);
      if (label) declaredProps.push({ sceneId: scene.id, label: String(label) });
    }
  }
  const stagedProps = asArray(extracted.episode?.stage?.scenes).flatMap(scene => asArray(scene.props).map(prop => String(prop.label || prop.id || prop.kind || '')));
  const stagedText = normalizePhrase(stagedProps.join(' '));
  for (const prop of declaredProps) {
    const key = normalizePhrase(prop.label);
    if (key && stagedProps.length && !stagedText.includes(key) && !corpus.includes(key)) {
      unresolved.push({
        kind: 'declared-prop-absent',
        sceneId: prop.sceneId,
        text: prop.label,
      });
    }
  }

  for (const dep of asArray(input.dependencies || input.narrativeDependencies)) {
    if (dep && dep.resolved !== true) unresolved.push({ kind: 'declared-dependency', ...dep });
  }

  return {
    count: unresolved.length,
    unresolved,
    note: 'Structural diagnostic only. Absence of a detected dependency is not a quality score.',
  };
}

function dialoguePreservationThroughCompilation(extracted) {
  const authored = extracted.authoredTurns;
  const compiled = extracted.compiledTurns.length ? extracted.compiledTurns : extracted.authoredTurns;
  const authoredSpoken = spokenOf(authored);
  const compiledSpoken = spokenOf(compiled);
  const characters = extracted.characters || [];
  const authoredCharacters = [...new Set(authoredSpoken.map(turn => turn.speaker).filter(Boolean))];
  const compiledCharacters = [...new Set(compiledSpoken.map(turn => turn.speaker).filter(Boolean))];
  const survivingCharacters = authoredCharacters.filter(name => compiledCharacters.some(candidate => speakersMatch(name, candidate, characters)));

  let losslessTurns = 0;
  const missingTurns = [];
  for (const turn of authoredSpoken) {
    const match = compiledSpoken.find(candidate => normalizeDialogueText(candidate.text) === normalizeDialogueText(turn.text) && speakersMatch(
      turn.characterId || turn.speaker,
      candidate.characterId || candidate.speaker,
      characters,
    ));
    if (match) losslessTurns += 1;
    else missingTurns.push({ speaker: turn.speaker, text: turn.text, sceneId: turn.sceneId, lineIndex: turn.lineIndex });
  }

  const colonTurns = authoredSpoken.filter(turn => turn.text.includes(':'));
  let colonPreserved = 0;
  const colonLosses = [];
  for (const turn of colonTurns) {
    const match = compiledSpoken.find(candidate => speakersMatch(turn.characterId || turn.speaker, candidate.characterId || candidate.speaker, characters) && candidate.text.includes(':') && (
      normalizeDialogueText(candidate.text) === normalizeDialogueText(turn.text) || candidate.text.includes(turn.text) || turn.text.includes(candidate.text)
    )) || compiledSpoken.find(candidate => normalizeDialogueText(candidate.text) === normalizeDialogueText(turn.text));
    if (match && match.text.includes(':')) colonPreserved += 1;
    else colonLosses.push({ speaker: turn.speaker, text: turn.text });
  }

  return {
    authoredTurnCount: authoredSpoken.length,
    compiledTurnCount: compiledSpoken.length,
    losslessTurnCount: losslessTurns,
    turnSurvivalRate: authoredSpoken.length ? round(losslessTurns / authoredSpoken.length) : 1,
    authoredCharacters,
    compiledCharacters,
    survivingCharacters,
    characterSurvivalRate: authoredCharacters.length ? round(survivingCharacters.length / authoredCharacters.length) : 1,
    colonTurnCount: colonTurns.length,
    colonPreservedCount: colonPreserved,
    colonPreservationRate: colonTurns.length ? round(colonPreserved / colonTurns.length) : 1,
    missingTurns,
    colonLosses,
    comparedAgainstCompiledEpisode: extracted.compiledTurns.length > 0 && extracted.authoredTurns !== extracted.compiledTurns,
  };
}

function visualDefectsPerInspectedShot(input, extracted) {
  const evidence = input.visionEvidence || input.vision || input.visual || null;
  const claimedVision = evidence?.visionModelUsed === true || evidence?.reviewKind === 'vision-model';
  const findings = asArray(evidence?.findings || evidence?.issues || evidence?.defects);
  const inspectedFromEvidence = Number(evidence?.inspectedShots ?? evidence?.stats?.frames ?? evidence?.stats?.shots);
  const shotCount = extracted.turns.length;
  const inspectedShots = Number.isFinite(inspectedFromEvidence) && inspectedFromEvidence > 0
    ? inspectedFromEvidence
    : (findings.length || evidence ? shotCount : 0);

  if (!evidence) {
    return {
      inspectedShots: 0,
      defectCount: 0,
      defectsPerInspectedShot: null,
      visionModelUsed: false,
      claimedVisionReview: false,
      unavailable: true,
      note: 'No visual inspection evidence was supplied. No vision review is claimed.',
    };
  }

  const defectCount = findings.filter(item => item && item.ok !== true).length;
  return {
    inspectedShots,
    defectCount,
    defectsPerInspectedShot: inspectedShots ? round(defectCount / inspectedShots) : null,
    visionModelUsed: claimedVision,
    claimedVisionReview: claimedVision,
    reviewKind: evidence.reviewKind || (claimedVision ? 'vision-model' : 'supplied-evidence'),
    unavailable: false,
    note: claimedVision
      ? 'Counts come from supplied vision-model evidence.'
      : 'Counts come from supplied deterministic or human inspection evidence. No vision-model review is claimed.',
  };
}

function repairSuccessAndRegressionRates(input) {
  const repairs = asArray(input.repairs || input.appliedRepairs || input.applied?.repairs);
  if (!repairs.length && !input.repairSummary) {
    return {
      attempted: 0,
      succeeded: 0,
      failed: 0,
      regressions: 0,
      successRate: null,
      regressionRate: null,
      unavailable: true,
      note: 'No repair log was supplied. Rates are omitted rather than inferred.',
    };
  }
  const summary = input.repairSummary || {};
  let succeeded = 0;
  let failed = 0;
  let regressions = 0;
  for (const repair of repairs) {
    const status = String(repair.status || repair.result || '').toLowerCase();
    const regression = repair.regression === true || status === 'regression' || repair.regressed === true;
    if (regression) regressions += 1;
    if (repair.ok === true || status === 'success' || status === 'succeeded' || status === 'applied') succeeded += 1;
    else if (repair.ok === false || status === 'failed' || status === 'skipped') failed += 1;
    else if (!regression) succeeded += 1;
  }
  const attempted = Number.isFinite(summary.attempted) ? summary.attempted : repairs.length;
  if (Number.isFinite(summary.succeeded)) succeeded = summary.succeeded;
  if (Number.isFinite(summary.failed)) failed = summary.failed;
  if (Number.isFinite(summary.regressions)) regressions = summary.regressions;
  return {
    attempted,
    succeeded,
    failed,
    regressions,
    successRate: attempted ? round(succeeded / attempted) : null,
    regressionRate: attempted ? round(regressions / attempted) : null,
    unavailable: false,
  };
}

export function computeCreativeDiagnostics(input = {}) {
  const extracted = extractProductionTurns(input);
  const spoken = spokenOf(extracted.turns);
  const diagnostics = {
    utteranceLengthDistribution: utteranceLengthDistribution(spoken),
    repeatedPhraseRate: repeatedPhraseRate(spoken),
    consecutiveShortExchanges: consecutiveShortExchanges(spoken),
    speakerDistribution: speakerDistribution(spoken),
    pauseDistribution: pauseDistribution(extracted.turns),
    shotDurationDistribution: shotDurationDistribution(extracted.turns),
    subtitleReadingSpeed: subtitleReadingSpeed(spoken),
    unresolvedNarrativeDependencies: unresolvedNarrativeDependencies(input, extracted),
    dialoguePreservationThroughCompilation: dialoguePreservationThroughCompilation(extracted),
    visualDefectsPerInspectedShot: visualDefectsPerInspectedShot(input, extracted),
    repairSuccessAndRegressionRates: repairSuccessAndRegressionRates(input),
  };
  return {
    diagnosticOnly: true,
    qualityScore: null,
    note: 'Automated metrics are diagnostics, not quality targets. They must not be optimized in isolation.',
    spokenLineCount: spoken.length,
    turnCount: extracted.turns.length,
    silent: spoken.length === 0,
    voiceEnabled: false,
    metrics: diagnostics,
    ...diagnostics,
  };
}

function evidenceText(value) {
  if (typeof value === 'string') return value.trim();
  if (isObj(value)) {
    const parts = [value.sceneId || value.scene, value.line ?? value.lineIndex, value.quote || value.text || value.note]
      .filter(part => part !== undefined && part !== null && String(part).trim());
    return parts.join(' ').trim();
  }
  return '';
}

export function validateRubricEvaluation(evaluation) {
  const errors = [];
  if (!isObj(evaluation)) return { ok: false, errors: ['evaluation must be an object'] };
  const scores = isObj(evaluation.dimensions) ? evaluation.dimensions : evaluation.scores;
  if (!isObj(scores)) errors.push('evaluation.dimensions is required');
  for (const id of CREATIVE_RUBRIC_IDS) {
    const entry = scores?.[id];
    if (!isObj(entry)) {
      errors.push(`missing dimension ${id}`);
      continue;
    }
    const score = entry.score;
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      errors.push(`${id} score must be an integer from 1 to 5`);
    }
    const reason = typeof entry.reason === 'string' ? entry.reason.trim() : (typeof entry.qualitativeReason === 'string' ? entry.qualitativeReason.trim() : '');
    if (!reason) errors.push(`${id} is missing a qualitative reason`);
    const evidence = evidenceText(entry.evidence ?? entry.sceneLineEvidence ?? entry.example);
    if (!evidence) errors.push(`${id} is missing specific scene/line evidence`);
  }
  if (evaluation.qualityScoreFromDiagnostics === true) {
    errors.push('diagnostics must not be treated as rubric quality scores');
  }
  return { ok: errors.length === 0, errors };
}

function stripIdentifying(value, seen = new WeakMap()) {
  if (value == null) return value;
  if (typeof value === 'string') {
    if (ISO_TIME.test(value) || BRANCH_VALUE.test(value)) return '[redacted]';
    return value.replace(BRANCH_VALUE, '[redacted]');
  }
  if (typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  if (Array.isArray(value)) {
    const out = [];
    seen.set(value, out);
    for (const item of value) out.push(stripIdentifying(item, seen));
    return out;
  }
  const out = {};
  seen.set(value, out);
  for (const [key, nested] of Object.entries(value)) {
    if (IDENTIFYING_KEYS.test(key)) continue;
    if (/token|secret|password|authorization|api[_-]?key/i.test(key)) continue;
    if (key === 'id' && typeof nested === 'string' && PRODUCTION_LIKE_ID.test(nested)) continue;
    out[key] = stripIdentifying(nested, seen);
  }
  return out;
}

function productionPayload(production) {
  if (!isObj(production)) throw new Error('Production payload must be an object');
  return {
    briefId: production.briefId || production.brief?.id || null,
    episode: production.episode || (Array.isArray(production.lines) ? production : null),
    screenplay: production.screenplay || production.revisedScreenplay || production.creative?.screenplay || null,
    outline: production.outline || production.creative?.outline || null,
    diagnostics: production.diagnostics || null,
  };
}

export function createBlindComparisonBundle({
  baseline,
  candidate,
  briefId,
  seed,
  outDir,
  baselineMedia,
  candidateMedia,
} = {}) {
  if (!baseline || !candidate) throw new Error('baseline and candidate productions are required');
  const resolvedSeed = seed == null || seed === '' ? randomBytes(16).toString('hex') : String(seed);
  const rng = mulberry32(seedToInt(resolvedSeed));
  const swap = rng() < 0.5;
  const left = stripIdentifying(productionPayload(baseline));
  const right = stripIdentifying(productionPayload(candidate));
  const productionX = swap ? right : left;
  const productionY = swap ? left : right;
  const mapping = swap
    ? { 'Production X': 'candidate', 'Production Y': 'baseline' }
    : { 'Production X': 'baseline', 'Production Y': 'candidate' };

  const pack = {
    kind: 'blind-ab-comparison',
    briefId: briefId || baseline.briefId || candidate.briefId || null,
    labels: ['Production X', 'Production Y'],
    productions: {
      'Production X': productionX,
      'Production Y': productionY,
    },
    instructions: [
      'Review Production X and Production Y independently.',
      'Do not attempt to infer which system produced either cut.',
      'Score each production on the 15-dimension rubric with a qualitative reason and scene/line evidence.',
    ],
    voiceEnabled: false,
  };

  const key = {
    kind: 'blind-ab-key',
    seed: resolvedSeed,
    mapping,
    briefId: pack.briefId,
  };

  const humanReview = {
    kind: 'human-review-pack',
    briefId: pack.briefId,
    rubric: CREATIVE_RUBRIC_DIMENSIONS,
    productions: pack.productions,
    scoreSheet: {
      'Production X': Object.fromEntries(CREATIVE_RUBRIC_IDS.map(id => [id, { score: null, reason: '', evidence: '' }])),
      'Production Y': Object.fromEntries(CREATIVE_RUBRIC_IDS.map(id => [id, { score: null, reason: '', evidence: '' }])),
    },
  };

  if (outDir) {
    mkdirSync(outDir, { recursive: true });
    const packDir = join(outDir, 'blind-pack');
    mkdirSync(packDir, { recursive: true });
    writeJson(join(packDir, 'comparison.json'), pack);
    writeJson(join(packDir, 'human-review.json'), humanReview);
    writeJson(join(outDir, 'blind-key.json'), key);
    const mediaDir = join(packDir, 'media');
    mkdirSync(mediaDir, { recursive: true });
    const mediaFor = {
      'Production X': swap ? candidateMedia || candidate.media || candidate.episodeMp4 : baselineMedia || baseline.media || baseline.episodeMp4,
      'Production Y': swap ? baselineMedia || baseline.media || baseline.episodeMp4 : candidateMedia || candidate.media || candidate.episodeMp4,
    };
    const writtenMedia = {};
    for (const [label, source] of Object.entries(mediaFor)) {
      const slug = label === 'Production X' ? 'production-x' : 'production-y';
      if (!source) continue;
      if (typeof source === 'string' && existsSync(source) && statSync(source).isFile()) {
        const ext = extname(source) || '.mp4';
        const name = `${slug}${ext}`;
        copyFileSync(source, join(mediaDir, name));
        writtenMedia[label] = `media/${name}`;
      } else if (typeof source === 'string' && existsSync(source) && statSync(source).isDirectory()) {
        const names = [];
        for (const file of readdirSync(source)) {
          const src = join(source, file);
          if (!statSync(src).isFile()) continue;
          const ext = extname(file) || '';
          const name = `${slug}-${String(names.length + 1).padStart(2, '0')}${ext}`;
          copyFileSync(src, join(mediaDir, name));
          names.push(`media/${name}`);
        }
        writtenMedia[label] = names;
      }
    }
    pack.media = writtenMedia;
    writeJson(join(packDir, 'comparison.json'), pack);
  }

  return { pack, humanReview, key, seed: resolvedSeed };
}

export function unblindComparisonResults(blindScores, key) {
  if (!isObj(blindScores)) throw new Error('blind scores must be an object');
  if (!isObj(key?.mapping)) throw new Error('unblind key mapping is required');
  const scores = blindScores.scores || blindScores.productions || blindScores;
  const out = { baseline: null, candidate: null, mapping: { ...key.mapping } };
  for (const label of ['Production X', 'Production Y']) {
    const role = key.mapping[label];
    if (role !== 'baseline' && role !== 'candidate') {
      throw new Error(`Key mapping for ${label} is invalid`);
    }
    if (scores[label] == null) throw new Error(`Missing blind scores for ${label}`);
    out[role] = scores[label];
  }
  return out;
}

function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function presentOrMissing(value, reason) {
  if (value == null) return { present: false, reason };
  return value;
}

function copyPreviewFrames(targetDir, frames) {
  mkdirSync(targetDir, { recursive: true });
  const written = [];
  if (!frames) return written;
  if (typeof frames === 'string' && existsSync(frames) && statSync(frames).isDirectory()) {
    for (const name of readdirSync(frames)) {
      const src = join(frames, name);
      if (!statSync(src).isFile()) continue;
      copyFileSync(src, join(targetDir, name));
      written.push(name);
    }
    return written;
  }
  asArray(frames).forEach((frame, index) => {
    if (!frame) return;
    if (typeof frame === 'string' && existsSync(frame) && statSync(frame).isFile()) {
      const name = basename(frame);
      copyFileSync(frame, join(targetDir, name));
      written.push(name);
      return;
    }
    if (Buffer.isBuffer(frame) || frame instanceof Uint8Array) {
      const name = `frame-${String(index + 1).padStart(3, '0')}.png`;
      writeFileSync(join(targetDir, name), frame);
      written.push(name);
      return;
    }
    if (isObj(frame) && frame.bytes) {
      const name = frame.name || `frame-${String(index + 1).padStart(3, '0')}.png`;
      writeFileSync(join(targetDir, name), Buffer.from(frame.bytes));
      written.push(name);
    }
  });
  return written;
}

export function buildProvenance({
  live = false,
  fixture = false,
  providerKind = 'none',
  source = 'offline-diagnostic',
  server = null,
  briefId = null,
  path = null,
  durationId = null,
} = {}) {
  const isLive = live === true && fixture !== true && providerKind === 'model';
  const isFixture = !isLive;
  return {
    live: isLive,
    fixture: isFixture,
    kind: isLive ? 'live' : (source === 'offline-diagnostic' ? 'offline-diagnostic' : 'fixture'),
    providerKind: isLive ? 'model' : (providerKind || 'none'),
    source,
    server: server || null,
    briefId,
    path,
    durationId,
    voiceEnabled: false,
    claimedLiveProduction: isLive,
    disclaimer: isLive
      ? 'Live model production. Compare only against matched live runs.'
      : 'Fixture, mock, or offline diagnostic output. This is not a successful live production.',
  };
}

export function saveBenchmarkArtifacts(outDir, artifacts = {}) {
  if (!outDir) throw new Error('outDir is required');
  mkdirSync(outDir, { recursive: true });
  const provenance = artifacts.provenance || buildProvenance(artifacts);
  if (provenance.live === true && provenance.fixture === true) {
    throw new Error('provenance cannot be both live and fixture');
  }
  if (provenance.fixture === true && provenance.claimedLiveProduction === true) {
    throw new Error('fixture provenance must not claim a live production');
  }
  if (provenance.voiceEnabled === true) {
    throw new Error('voiceEnabled must remain false');
  }

  writeJson(join(outDir, 'brief.json'), presentOrMissing(artifacts.brief, 'brief was not supplied'));
  writeJson(join(outDir, 'outline.json'), presentOrMissing(artifacts.outline, 'outline was not produced'));
  writeJson(join(outDir, 'raw-screenplay.json'), presentOrMissing(artifacts.rawScreenplay, 'raw screenplay was not produced'));
  writeJson(join(outDir, 'revised-screenplay.json'), presentOrMissing(artifacts.revisedScreenplay, 'revised screenplay was not produced'));
  writeJson(join(outDir, 'compiled-screenplay.json'), presentOrMissing(artifacts.compiledScreenplay, 'compiled screenplay was not produced'));
  const frames = copyPreviewFrames(join(outDir, 'preview-frames'), artifacts.previewFrames);
  if (artifacts.episodeMp4 && existsSync(artifacts.episodeMp4)) {
    copyFileSync(artifacts.episodeMp4, join(outDir, 'episode.mp4'));
  }
  writeJson(join(outDir, 'vision-evidence.json'), artifacts.visionEvidence ?? {
    present: false,
    visionModelUsed: false,
    claimedVisionReview: false,
    reason: 'No vision review was performed. Evidence was not fabricated.',
  });
  writeJson(join(outDir, 'applied-repairs.json'), artifacts.appliedRepairs ?? {
    present: false,
    repairs: [],
    reason: 'No repair log was supplied.',
  });
  writeJson(join(outDir, 'diagnostics.json'), artifacts.diagnostics ?? computeCreativeDiagnostics(artifacts));
  writeJson(join(outDir, 'costs-and-timing.json'), artifacts.costsAndTiming ?? {
    present: false,
    voiceEnabled: false,
  });
  writeJson(join(outDir, 'provenance.json'), {
    ...provenance,
    voiceEnabled: false,
    previewFrames: frames,
    episodeRendered: Boolean(artifacts.episodeMp4 && existsSync(join(outDir, 'episode.mp4'))),
  });

  return {
    outDir,
    files: BENCHMARK_ARTIFACT_FILES.filter(name => name === 'episode.mp4' ? existsSync(join(outDir, 'episode.mp4')) : true),
    previewFrames: frames,
    provenance,
  };
}

export function loadBenchmarkArtifactDir(dir) {
  const root = resolve(dir);
  const read = (name) => {
    const file = join(root, name);
    if (!existsSync(file)) return null;
    if (extname(file) === '.json') return JSON.parse(readFileSync(file, 'utf8'));
    return file;
  };
  const compiled = read('compiled-screenplay.json');
  const revised = read('revised-screenplay.json');
  const raw = read('raw-screenplay.json');
  const episode = compiled?.episode || compiled?.lines ? (compiled.episode || compiled) : null;
  return {
    brief: read('brief.json'),
    outline: read('outline.json'),
    rawScreenplay: raw,
    revisedScreenplay: revised,
    compiledScreenplay: compiled,
    episode: episode?.present === false ? null : episode,
    screenplay: revised?.present === false ? raw : (revised || raw),
    visionEvidence: read('vision-evidence.json'),
    appliedRepairs: read('applied-repairs.json'),
    diagnostics: read('diagnostics.json'),
    costsAndTiming: read('costs-and-timing.json'),
    provenance: read('provenance.json'),
    previewFrames: existsSync(join(root, 'preview-frames')) ? join(root, 'preview-frames') : null,
    episodeMp4: existsSync(join(root, 'episode.mp4')) ? join(root, 'episode.mp4') : null,
  };
}

export function diagnoseArtifactDir(dir) {
  const loaded = loadBenchmarkArtifactDir(dir);
  return computeCreativeDiagnostics({
    brief: loaded.brief,
    outline: loaded.outline,
    screenplay: loaded.revisedScreenplay?.present === false ? loaded.rawScreenplay : (loaded.revisedScreenplay || loaded.rawScreenplay),
    rawScreenplay: loaded.rawScreenplay,
    episode: loaded.episode,
    compiled: loaded.compiledScreenplay,
    visionEvidence: loaded.visionEvidence?.present === false ? null : loaded.visionEvidence,
    repairs: loaded.appliedRepairs?.repairs || loaded.appliedRepairs,
  });
}
