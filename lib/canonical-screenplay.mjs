// Canonical screenplay representation and lossless compilation for RizzTV.
// Authored turns stay intact; presentation cues, camera, and renderer limits
// are derived separately and never rewrite the source dialogue.

export const SCREENPLAY_VERSION = 1;

export const TURN_KINDS = Object.freeze([
  'dialogue',
  'silent_action',
  'reaction',
  'interruption',
  'intentional_pause',
  'visual_event',
]);

export const FACTUALITY_TAGS = Object.freeze([
  'verified_fact',
  'attributed_quote',
  'dramatization',
  'fiction',
]);

export const AUTHOR_PROVENANCE = Object.freeze([
  'human',
  'head_writer',
  'revision_pass',
  'script_editor',
  'migration',
  'legacy',
  'showrunner',
  'continuity_supervisor',
]);

export const PRESENTATION_LIMITS = Object.freeze({
  charsPerLine: 42,
  maxLines: 2,
  maxCueChars: 84,
  maxCueSeconds: 7,
  episodeLineChars: 240,
  minDuration: 1,
  maxDuration: 30,
  speechCharsPerSecond: 14,
});

const SILENT_KINDS = new Set(['silent_action', 'intentional_pause', 'visual_event']);
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/;

function isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function slugId(value, fallback = 'id') {
  const raw = String(value ?? '').trim();
  if (ID_RE.test(raw)) return raw;
  const slug = raw.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 96);
  if (ID_RE.test(slug)) return slug;
  const safe = `${fallback}-${slug || 'id'}`.replace(/[^A-Za-z0-9._:-]+/g, '-').slice(0, 96);
  return ID_RE.test(safe) ? safe : fallback;
}

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

function authoredText(value) {
  if (value == null) return '';
  return String(value);
}

function spokenText(value) {
  return authoredText(value).replace(/\s+/g, ' ').trim();
}

function clampDuration(value, { min = PRESENTATION_LIMITS.minDuration, max = PRESENTATION_LIMITS.maxDuration } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return min;
  return Math.max(min, Math.min(max, n));
}

function estimateSpeechSeconds(text) {
  const chars = spokenText(text).length;
  if (!chars) return PRESENTATION_LIMITS.minDuration;
  return Math.max(PRESENTATION_LIMITS.minDuration, chars / PRESENTATION_LIMITS.speechCharsPerSecond);
}

function normalizeFactuality(tag) {
  if (tag == null || tag === '') return null;
  return FACTUALITY_TAGS.includes(tag) ? tag : null;
}

function normalizeProvenance(value, fallback = 'head_writer') {
  const raw = String(value || fallback);
  return AUTHOR_PROVENANCE.includes(raw) ? raw : raw;
}

function normalizePerformance(raw) {
  const src = isObj(raw) ? raw : {};
  const performance = {};
  if (src.emotion != null && src.emotion !== '') performance.emotion = String(src.emotion);
  if (src.tactic != null && src.tactic !== '') performance.tactic = String(src.tactic);
  if (src.delivery != null && src.delivery !== '') performance.delivery = String(src.delivery);
  if (src.emphasis != null) performance.emphasis = Array.isArray(src.emphasis) ? src.emphasis.map(String) : [String(src.emphasis)];
  if (src.overlapsPrevious != null) performance.overlapsPrevious = Boolean(src.overlapsPrevious);
  return performance;
}

function normalizeCharacterState(raw) {
  const src = isObj(raw) ? raw : {};
  const state = {};
  if (src.knowledge != null) state.knowledge = Array.isArray(src.knowledge) ? src.knowledge.map(String) : [String(src.knowledge)];
  if (src.emotionalState != null && src.emotionalState !== '') state.emotionalState = String(src.emotionalState);
  if (src.characterId) state.characterId = slugId(src.characterId, 'character');
  return state;
}

function normalizeRevision(raw, index = 0) {
  const src = isObj(raw) ? raw : { note: raw };
  return {
    revisionId: slugId(src.revisionId || src.id || `rev-${index + 1}`, 'rev'),
    authorProvenance: normalizeProvenance(src.authorProvenance || src.author || src.provenance, 'revision_pass'),
    note: src.note != null ? String(src.note) : '',
    at: src.at || null,
    previousText: src.previousText != null ? authoredText(src.previousText) : undefined,
    nextText: src.nextText != null ? authoredText(src.nextText) : undefined,
  };
}

export function sceneTurnRows(scene = {}) {
  for (const rows of [scene?.turns, scene?.spokenTurns, scene?.lines, scene?.dialogue]) {
    if (Array.isArray(rows) && rows.length) return rows;
  }
  return asArray(scene?.turns || scene?.spokenTurns || scene?.lines || scene?.dialogue);
}

export function coerceScreenplayTurns(input = {}) {
  const src = Array.isArray(input) ? { scenes: input } : (isObj(input) ? { ...input } : { scenes: [] });
  const topLevel = sceneTurnRows({
    turns: src.turns,
    spokenTurns: src.spokenTurns,
    lines: src.lines,
    dialogue: src.dialogue,
  });
  let scenes = asArray(src.scenes).map(scene => {
    const row = isObj(scene) ? { ...scene } : { lines: [] };
    const turns = sceneTurnRows(row);
    return { ...row, turns, lines: turns, spokenTurns: turns, dialogue: turns };
  });
  if (!scenes.length && topLevel.length) {
    scenes = [{ id: 'scene-1', title: src.title || 'Scene 1', turns: topLevel, lines: topLevel, spokenTurns: topLevel, dialogue: topLevel }];
  } else if (topLevel.length && scenes.every(scene => !sceneTurnRows(scene).length)) {
    scenes = scenes.map((scene, index) => index === 0
      ? { ...scene, turns: topLevel, lines: topLevel, spokenTurns: topLevel, dialogue: topLevel }
      : scene);
  }
  return { ...src, scenes };
}

function inferKind(raw) {
  const explicit = String(raw?.kind || raw?.type || '').trim();
  if (TURN_KINDS.includes(explicit)) return explicit;
  if (raw?.silent === true) return 'silent_action';
  if (raw?.pause === true || raw?.intentionalPause === true) return 'intentional_pause';
  if (raw?.interruption === true) return 'interruption';
  if (raw?.reaction === true) return 'reaction';
  if (raw?.visualEvent || raw?.visual === true) return 'visual_event';
  const text = spokenText(raw?.text || raw?.line || raw?.dialogue || '');
  if (!text && (raw?.action || raw?.silent)) return 'silent_action';
  return 'dialogue';
}

function isSilentTurn(turn) {
  return turn?.silent === true || SILENT_KINDS.has(turn?.kind);
}

function collectCharacters(input, scenes) {
  const found = [];
  const seen = new Set();
  const push = (raw, index) => {
    const src = isObj(raw) ? raw : { id: raw, name: raw };
    const characterId = slugId(src.characterId || src.id || src.name || `character-${index + 1}`, 'character');
    if (seen.has(characterId)) return;
    seen.add(characterId);
    found.push({
      characterId,
      id: characterId,
      name: String(src.name || characterId),
      ...(src.role ? { role: String(src.role) } : {}),
    });
  };
  asArray(input?.characters || input?.cast).forEach(push);
  for (const scene of scenes) {
    asArray(scene.characters || scene.cast).forEach(push);
    for (const turn of sceneTurnRows(scene)) {
      const speaker = speakerLabelOf(turn);
      if (speaker && !seen.has(slugId(speaker, 'character'))) push({ id: speaker, name: speaker }, found.length);
    }
  }
  return found;
}

function speakerLabelOf(raw) {
  if (raw == null) return null;
  if (typeof raw === 'string' || typeof raw === 'number') {
    const text = String(raw).trim();
    return text && text !== '-1' ? text : null;
  }
  if (!isObj(raw)) return null;
  const nested = raw.characterId ?? raw.speakerId ?? raw.characterName ?? raw.speaker ?? raw.actorId ?? raw.character ?? raw.originalSpeaker ?? raw.name;
  if (nested && typeof nested === 'object') return speakerLabelOf(nested);
  if (nested == null || nested === '') return null;
  const text = String(nested).trim();
  return text && text !== '-1' ? text : null;
}

function normalizeTurn(raw, { sceneId, sceneIndex, turnIndex, beatId }) {
  const src = isObj(raw) ? raw : { text: raw };
  const kind = inferKind(src);
  const silent = src.silent === true || SILENT_KINDS.has(kind);
  const turnId = slugId(src.turnId || src.id || `turn-${pad(sceneIndex + 1)}-${pad(turnIndex + 1)}`, 'turn');
  const characterId = speakerLabelOf(src);
  const originalSpeaker = characterId == null || characterId === '' ? null : String(characterId);
  const text = silent && kind !== 'dialogue' && kind !== 'interruption' && kind !== 'reaction'
    ? authoredText(src.text || '')
    : authoredText(src.text ?? src.line ?? src.dialogue ?? '');
  const action = src.action != null ? authoredText(src.action) : (silent ? authoredText(src.text || src.action || '') : '');
  return {
    turnId,
    beatId: slugId(src.beatId || beatId || `beat-${pad(sceneIndex + 1)}-${pad(turnIndex + 1)}`, 'beat'),
    sceneId,
    kind,
    characterId: originalSpeaker ? slugId(originalSpeaker, 'character') : null,
    originalSpeaker,
    text: silent && !spokenText(text) ? '' : text,
    action,
    silent,
    protected: src.protected === true,
    factualityTag: normalizeFactuality(src.factualityTag ?? src.factuality ?? null),
    sourceRefs: asArray(src.sourceRefs).map(ref => (isObj(ref) ? clone(ref) : { id: String(ref) })),
    performance: normalizePerformance(src.performance || src.acting || src),
    characterState: normalizeCharacterState(src.characterState),
    propInteractions: asArray(src.propInteractions).map(clone),
    visualEvents: asArray(src.visualEvents).map(clone),
    revisions: asArray(src.revisions).map(normalizeRevision),
    duration: Number.isFinite(Number(src.duration)) ? Number(src.duration) : null,
    authorProvenance: normalizeProvenance(src.authorProvenance || src.provenance, 'head_writer'),
  };
}

function normalizeScene(raw, sceneIndex) {
  const src = isObj(raw) ? raw : { lines: [] };
  const sceneId = slugId(src.sceneId || src.id || `scene-${pad(sceneIndex + 1)}`, 'scene');
  const beatId = slugId(src.beatId || `beat-${pad(sceneIndex + 1)}`, 'beat');
  const rows = sceneTurnRows(src);
  const turns = rows.map((row, turnIndex) => normalizeTurn(row, { sceneId, sceneIndex, turnIndex, beatId }));
  const characterState = {};
  const rawState = src.characterState;
  if (isObj(rawState)) {
    for (const [key, value] of Object.entries(rawState)) {
      characterState[slugId(key, 'character')] = normalizeCharacterState({ characterId: key, ...(isObj(value) ? value : { emotionalState: value }) });
    }
  }
  return {
    sceneId,
    id: sceneId,
    title: String(src.title || src.name || `Scene ${sceneIndex + 1}`),
    location: src.location || src.background || src.set || null,
    lighting: src.lighting || null,
    sceneObjective: src.sceneObjective || src.objective || null,
    characterState,
    propInteractions: asArray(src.propInteractions).map(clone),
    visualEvents: asArray(src.visualEvents).map(clone),
    props: asArray(src.props).map(clone),
    characters: asArray(src.characters || src.cast).map(item => slugId(isObj(item) ? (item.characterId || item.id || item.name) : item, 'character')),
    turns,
    revisions: asArray(src.revisions).map(normalizeRevision),
  };
}

export function migrateLegacyScreenplay(legacy = {}) {
  const src = coerceScreenplayTurns(Array.isArray(legacy) ? { scenes: legacy } : (isObj(legacy) ? legacy : {}));
  const scenesIn = Array.isArray(src.scenes) ? src.scenes : (Array.isArray(src) ? src : []);
  const migrated = {
    version: SCREENPLAY_VERSION,
    title: src.title || src.name || '',
    migratedFrom: 'legacy',
    characters: asArray(src.characters || src.cast),
    scenes: scenesIn.map((scene, sceneIndex) => {
      const row = isObj(scene) ? scene : { lines: [] };
      const lines = sceneTurnRows(row).map(line => {
        if (!isObj(line)) return { text: authoredText(line), kind: 'dialogue', authorProvenance: 'migration' };
        return {
          ...line,
          text: authoredText(line.text ?? line.line ?? line.dialogue ?? ''),
          speaker: speakerLabelOf(line),
          kind: inferKind(line),
          silent: line.silent === true || SILENT_KINDS.has(inferKind(line)),
          protected: line.protected === true,
          authorProvenance: line.authorProvenance || 'migration',
        };
      });
      return {
        ...row,
        id: row.id || row.sceneId,
        title: row.title || row.name,
        lines,
        turns: lines,
      };
    }),
    revisions: asArray(src.revisions),
  };
  return normalizeCanonicalScreenplay(migrated);
}

export function normalizeCanonicalScreenplay(input = {}) {
  input = coerceScreenplayTurns(input);
  if (input && input.version === SCREENPLAY_VERSION && Array.isArray(input.scenes) && input.scenes.every(scene => Array.isArray(scene?.turns))) {
    const scenes = input.scenes.map((scene, index) => normalizeScene({ ...scene, turns: scene.turns }, index));
    return {
      version: SCREENPLAY_VERSION,
      title: String(input.title || ''),
      characters: collectCharacters(input, scenes),
      scenes,
      revisions: asArray(input.revisions).map(normalizeRevision),
      migratedFrom: input.migratedFrom || null,
    };
  }
  const looksLegacy = !input?.version && (Array.isArray(input) || Array.isArray(input?.scenes));
  if (looksLegacy && !(Array.isArray(input?.scenes) && input.scenes.some(scene => Array.isArray(scene?.turns)))) {
    return migrateLegacyScreenplay(input);
  }
  const src = Array.isArray(input) ? { scenes: input } : (isObj(input) ? input : {});
  const scenes = asArray(src.scenes).map(normalizeScene);
  return {
    version: SCREENPLAY_VERSION,
    title: String(src.title || ''),
    characters: collectCharacters(src, scenes),
    scenes,
    revisions: asArray(src.revisions).map(normalizeRevision),
    migratedFrom: src.migratedFrom || null,
  };
}

export function validateCanonicalScreenplay(input = {}) {
  const errors = [];
  const warnings = [];
  let screenplay;
  try {
    screenplay = normalizeCanonicalScreenplay(input);
  } catch (error) {
    return { ok: false, errors: [error.message], warnings, screenplay: null };
  }
  const sceneIds = new Set();
  const turnIds = new Set();
  const beatIds = new Set();
  const characterIds = new Set(screenplay.characters.map(c => c.characterId));
  if (!screenplay.scenes.length) errors.push('Screenplay requires at least one scene');
  for (const scene of screenplay.scenes) {
    if (!scene.sceneId) errors.push('Scene is missing sceneId');
    if (sceneIds.has(scene.sceneId)) errors.push(`Duplicate sceneId ${scene.sceneId}`);
    sceneIds.add(scene.sceneId);
    if (!scene.turns.length) warnings.push(`Scene ${scene.sceneId} has no turns`);
    for (const turn of scene.turns) {
      if (!turn.turnId) errors.push(`Scene ${scene.sceneId} has a turn without turnId`);
      if (turnIds.has(turn.turnId)) errors.push(`Duplicate turnId ${turn.turnId}`);
      turnIds.add(turn.turnId);
      if (turn.beatId) {
        if (beatIds.has(turn.beatId) && scene.turns.filter(t => t.beatId === turn.beatId).length > 1) {
          // beats may group multiple turns; uniqueness is per beat+turn, not global
        }
        beatIds.add(turn.beatId);
      }
      if (!TURN_KINDS.includes(turn.kind)) errors.push(`Turn ${turn.turnId} has unknown kind ${turn.kind}`);
      if (turn.factualityTag != null && !FACTUALITY_TAGS.includes(turn.factualityTag)) {
        errors.push(`Turn ${turn.turnId} has invalid factualityTag`);
      }
      if (turn.kind === 'dialogue' && !turn.silent && !spokenText(turn.text)) {
        errors.push(`Dialogue turn ${turn.turnId} is missing authored text`);
      }
      if (turn.characterId && characterIds.size && !characterIds.has(turn.characterId) && !characterIds.has(turn.originalSpeaker)) {
        warnings.push(`Turn ${turn.turnId} speaker ${turn.originalSpeaker || turn.characterId} is not in the character list`);
      }
      if (turn.protected && turn.kind === 'dialogue' && !authoredText(turn.text)) {
        errors.push(`Protected turn ${turn.turnId} is missing verbatim text`);
      }
    }
  }
  return { ok: errors.length === 0, errors, warnings, screenplay };
}

export function createCanonicalScreenplay(input = {}) {
  const screenplay = normalizeCanonicalScreenplay(input);
  const report = validateCanonicalScreenplay(screenplay);
  if (!report.ok) {
    const error = new Error(`Invalid canonical screenplay: ${report.errors.join('; ')}`);
    error.code = 'invalid_screenplay';
    error.errors = report.errors;
    throw error;
  }
  return screenplay;
}

function wrapSubtitleLines(text, charsPerLine = PRESENTATION_LIMITS.charsPerLine, maxLines = PRESENTATION_LIMITS.maxLines) {
  const words = spokenText(text).split(' ').filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= charsPerLine) {
      current = next;
      continue;
    }
    if (current) lines.push(current);
    if (word.length <= charsPerLine) current = word;
    else {
      for (let i = 0; i < word.length; i += charsPerLine) lines.push(word.slice(i, i + charsPerLine));
      current = '';
    }
  }
  if (current) lines.push(current);
  const cues = [];
  for (let i = 0; i < lines.length; i += maxLines) cues.push(lines.slice(i, i + maxLines).join('\n'));
  return cues.length ? cues : [''];
}

function splitTextForPresentation(text, limits = PRESENTATION_LIMITS) {
  const source = spokenText(text);
  if (!source) return [''];
  const maxChars = Math.min(limits.maxCueChars, limits.episodeLineChars);
  if (source.length <= maxChars && source.length <= limits.charsPerLine * limits.maxLines) {
    const wrapped = wrapSubtitleLines(source, limits.charsPerLine, limits.maxLines);
    return wrapped.length === 1 ? [source] : wrapped.map(chunk => chunk.replace(/\n/g, ' '));
  }
  const chunks = [];
  const words = source.split(' ').filter(Boolean);
  let current = '';
  const pushCurrent = () => {
    if (current) chunks.push(current);
    current = '';
  };
  for (const word of words) {
    if (word.length > maxChars) {
      pushCurrent();
      for (let i = 0; i < word.length; i += maxChars) chunks.push(word.slice(i, i + maxChars));
      continue;
    }
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) current = next;
    else {
      pushCurrent();
      current = word;
    }
  }
  pushCurrent();
  return chunks.length ? chunks : [source];
}

function splitDurations(total, count, maxCueSeconds) {
  const safeCount = Math.max(1, count);
  const raw = Math.max(PRESENTATION_LIMITS.minDuration, total / safeCount);
  if (raw <= maxCueSeconds) return Array.from({ length: safeCount }, () => clampDuration(raw, { max: PRESENTATION_LIMITS.maxDuration }));
  return Array.from({ length: safeCount }, () => clampDuration(maxCueSeconds, { max: PRESENTATION_LIMITS.maxDuration }));
}

function speakerTokens(value) {
  return String(value || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function resolveSpeaker(turn, actors = []) {
  const labels = [turn.originalSpeaker, turn.characterName, turn.speaker, turn.characterId, speakerLabelOf(turn)]
    .map(value => (value == null ? '' : String(value).trim()))
    .filter(Boolean);
  if (!labels.length) {
    if (turn.silent) return { index: -1, actorId: null, unresolved: false, originalSpeaker: null };
    return { index: -1, actorId: null, unresolved: true, originalSpeaker: null, reason: 'missing_speaker' };
  }
  for (const key of labels) {
    const lowered = key.toLowerCase();
    const tokens = speakerTokens(key);
    const firstWord = tokens[0] || lowered;
    const asIndex = Number(key);
    if (Number.isInteger(asIndex) && asIndex >= 0 && asIndex < actors.length) {
      return { index: asIndex, actorId: actors[asIndex].id, unresolved: false, originalSpeaker: key };
    }
    for (let index = 0; index < actors.length; index++) {
      const actor = actors[index];
      const id = String(actor.id || '').toLowerCase();
      const name = String(actor.name || '').toLowerCase();
      const nameTokens = speakerTokens(name);
      const idTokens = speakerTokens(id);
      if (id === lowered || name === lowered || slugId(key, 'character').toLowerCase() === id) {
        return { index, actorId: actor.id, unresolved: false, originalSpeaker: key };
      }
      if (firstWord && (nameTokens[0] === firstWord || idTokens[0] === firstWord || id === firstWord || name === firstWord)) {
        return { index, actorId: actor.id, unresolved: false, originalSpeaker: key };
      }
    }
  }
  return { index: -1, actorId: null, unresolved: true, originalSpeaker: labels[0], reason: 'unresolvedSpeaker' };
}

export function compileScreenplayToEpisode(input = {}, options = {}) {
  const screenplay = input?.version === SCREENPLAY_VERSION && Array.isArray(input?.scenes)
    ? normalizeCanonicalScreenplay(input)
    : migrateLegacyScreenplay(input);
  const actors = asArray(options.actors);
  const limits = { ...PRESENTATION_LIMITS, ...(options.presentationLimits || {}) };
  const authoredTurns = [];
  const subtitleCues = [];
  const animationEvents = [];
  const cameraCuts = [];
  const audioCues = [];
  const lines = [];
  const turnToCues = {};
  const cueToTurn = {};
  const unresolvedSpeakers = [];
  const protectedTurnsPreserved = [];
  let cueIndex = 0;

  for (const scene of screenplay.scenes) {
    for (const turn of scene.turns) {
      authoredTurns.push(clone(turn));
      const speaker = resolveSpeaker(turn, actors);
      if (speaker.unresolved) {
        unresolvedSpeakers.push({
          turnId: turn.turnId,
          sceneId: scene.sceneId,
          originalSpeaker: speaker.originalSpeaker,
          reason: speaker.reason || 'unresolvedSpeaker',
        });
      }
      if (turn.protected) {
        protectedTurnsPreserved.push({ turnId: turn.turnId, text: turn.text, preserved: true });
      }

      const silent = isSilentTurn(turn);
      const authored = silent ? '' : authoredText(turn.text);
      const spoken = silent ? '' : spokenText(authored);
      const totalDuration = clampDuration(
        turn.duration || (silent ? (turn.kind === 'intentional_pause' ? 2 : 2) : estimateSpeechSeconds(spoken)),
        { max: PRESENTATION_LIMITS.maxDuration * 4 },
      );

      let chunks;
      if (silent) {
        chunks = [''];
      } else {
        chunks = splitTextForPresentation(spoken, limits);
        const neededForTime = Math.max(1, Math.ceil(totalDuration / limits.maxCueSeconds));
        if (neededForTime > chunks.length && spoken) {
          const even = [];
          const size = Math.ceil(spoken.length / neededForTime);
          for (let i = 0; i < spoken.length; i += size) even.push(spoken.slice(i, i + size).trim());
          chunks = even.filter(Boolean);
        }
      }

      const durations = splitDurations(Math.max(totalDuration, chunks.length), chunks.length, limits.maxCueSeconds);
      const cueIds = [];
      chunks.forEach((chunk, chunkIndex) => {
        const cueId = `cue-${turn.turnId}-${pad(chunkIndex + 1)}`;
        cueIds.push(cueId);
        cueToTurn[cueId] = turn.turnId;
        const duration = clampDuration(durations[chunkIndex] || 1, { max: limits.maxCueSeconds > 0 ? PRESENTATION_LIMITS.maxDuration : PRESENTATION_LIMITS.maxDuration });
        const cueDuration = Math.min(duration, Math.max(PRESENTATION_LIMITS.minDuration, limits.maxCueSeconds));
        const presentationText = silent ? '' : chunk;
        subtitleCues.push({
          cueId,
          turnId: turn.turnId,
          sceneId: scene.sceneId,
          text: presentationText,
          silent,
          duration: cueDuration,
        });
        animationEvents.push({
          cueId,
          turnId: turn.turnId,
          sceneId: scene.sceneId,
          kind: turn.kind,
          characterId: speaker.actorId,
          action: turn.action || null,
          performance: clone(turn.performance),
        });
        cameraCuts.push({
          cueId,
          turnId: turn.turnId,
          sceneId: scene.sceneId,
          focus: speaker.actorId ? [speaker.actorId] : [],
        });
        if (!silent) {
          audioCues.push({
            cueId,
            turnId: turn.turnId,
            kind: 'dialogue',
            characterId: speaker.actorId,
            voiceEnabled: false,
          });
        }
        lines.push({
          cueId,
          turnId: turn.turnId,
          sceneId: scene.sceneId,
          speaker: speaker.index,
          actorId: speaker.actorId,
          originalSpeaker: speaker.originalSpeaker,
          unresolvedSpeaker: speaker.unresolved,
          text: presentationText,
          authoredText: turn.text,
          silent,
          duration: Math.max(PRESENTATION_LIMITS.minDuration, cueDuration),
          kind: turn.kind,
          protected: turn.protected,
          action: turn.action || undefined,
          performance: clone(turn.performance),
        });
        cueIndex += 1;
      });
      turnToCues[turn.turnId] = cueIds;
    }
  }

  return {
    screenplay,
    authoredTurns,
    presentation: { subtitleCues, animationEvents, cameraCuts, audioCues },
    subtitleCues,
    animationEvents,
    cameraCuts,
    audioCues,
    lines,
    cueMap: { turnToCues, cueToTurn, turnIdToCueIds: turnToCues, cueIdToTurnId: cueToTurn },
    diagnostics: {
      unresolvedSpeakers,
      protectedTurnsPreserved,
      cueCount: cueIndex,
      authoredTurnCount: authoredTurns.length,
    },
  };
}

export function mapCompiledCuesToTurns(compiled = {}) {
  const cueMap = compiled.cueMap || compiled;
  const turnToCues = cueMap.turnToCues || cueMap.turnIdToCueIds || {};
  const cueToTurn = cueMap.cueToTurn || cueMap.cueIdToTurnId || {};
  return {
    turnToCues: clone(turnToCues),
    cueToTurn: clone(cueToTurn),
    turnsForCue(cueId) {
      return cueToTurn[cueId] || null;
    },
    cuesForTurn(turnId) {
      return [...(turnToCues[turnId] || [])];
    },
  };
}

function turnIndex(screenplay) {
  const map = new Map();
  for (const scene of screenplay.scenes) {
    for (const turn of scene.turns) map.set(turn.turnId, { sceneId: scene.sceneId, turn });
  }
  return map;
}

export function diffScreenplayRevisions(previous, next) {
  const before = normalizeCanonicalScreenplay(previous);
  const after = normalizeCanonicalScreenplay(next);
  const prevTurns = turnIndex(before);
  const nextTurns = turnIndex(after);
  const added = [];
  const removed = [];
  const changed = [];
  const protectedViolations = [];

  for (const [turnId, row] of nextTurns) {
    if (!prevTurns.has(turnId)) {
      added.push({ turnId, sceneId: row.sceneId, text: row.turn.text });
      continue;
    }
    const prev = prevTurns.get(turnId).turn;
    const curr = row.turn;
    const fields = [];
    if (prev.text !== curr.text) fields.push('text');
    if (prev.kind !== curr.kind) fields.push('kind');
    if (prev.characterId !== curr.characterId) fields.push('characterId');
    if (prev.silent !== curr.silent) fields.push('silent');
    if (prev.protected !== curr.protected) fields.push('protected');
    if (fields.length) {
      changed.push({ turnId, sceneId: row.sceneId, fields, previousText: prev.text, nextText: curr.text });
      if (prev.protected && prev.text !== curr.text) {
        protectedViolations.push({ turnId, previousText: prev.text, nextText: curr.text });
      }
    }
  }
  for (const [turnId, row] of prevTurns) {
    if (!nextTurns.has(turnId)) removed.push({ turnId, sceneId: row.sceneId, text: row.turn.text });
  }

  return {
    added,
    removed,
    changed,
    protectedViolations,
    unchanged: protectedViolations.length === 0 && added.length === 0 && removed.length === 0 && changed.length === 0,
  };
}

export function reviseCanonicalScreenplay(input, patch = {}) {
  const screenplay = normalizeCanonicalScreenplay(input);
  const updates = new Map();
  for (const row of asArray(patch.turns || patch.lines)) {
    const id = row.turnId || row.id;
    if (id) updates.set(id, row);
  }
  const next = {
    ...screenplay,
    title: patch.title != null ? String(patch.title) : screenplay.title,
    revisions: [
      ...screenplay.revisions,
      normalizeRevision({
        revisionId: patch.revisionId || `rev-${screenplay.revisions.length + 1}`,
        authorProvenance: patch.authorProvenance || 'revision_pass',
        note: patch.note || 'revision pass',
      }, screenplay.revisions.length),
    ],
    scenes: screenplay.scenes.map(scene => ({
      ...scene,
      turns: scene.turns.map(turn => {
        const update = updates.get(turn.turnId);
        if (!update) return turn;
        if (turn.protected) {
          return {
            ...turn,
            revisions: [
              ...turn.revisions,
              normalizeRevision({
                authorProvenance: patch.authorProvenance || 'revision_pass',
                note: 'protected turn preserved verbatim',
                previousText: turn.text,
                nextText: turn.text,
              }, turn.revisions.length),
            ],
          };
        }
        const revised = normalizeTurn({ ...turn, ...update, turnId: turn.turnId, text: update.text != null ? update.text : turn.text }, {
          sceneId: scene.sceneId,
          sceneIndex: 0,
          turnIndex: 0,
          beatId: turn.beatId,
        });
        revised.revisions = [
          ...turn.revisions,
          normalizeRevision({
            authorProvenance: patch.authorProvenance || 'revision_pass',
            note: update.note || 'revised',
            previousText: turn.text,
            nextText: revised.text,
          }, turn.revisions.length),
        ];
        revised.protected = turn.protected;
        return revised;
      }),
    })),
  };
  return normalizeCanonicalScreenplay(next);
}
