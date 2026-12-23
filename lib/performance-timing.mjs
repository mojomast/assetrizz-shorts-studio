// Natural performance timing, camera-cut discipline, BBC/Netflix-style subtitle
// segmentation, and editorial runtime-fit advice. Pure and deterministic: every
// exported function clones or reads its inputs and never mutates authored
// dialogue. Speech synthesis is optional — estimates work with voiceEnabled:false
// and keep audioAlignmentSlot / actualAudioDurationMs hooks for later alignment.

const own = (object, key) => Object.prototype.hasOwnProperty.call(object ?? {}, key);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, digits = 3) => Math.round(v * 10 ** digits) / 10 ** digits;
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

export const DEFAULT_MAX_CHARS_PER_LINE = 42;
export const DEFAULT_MAX_LINES = 2;
export const DEFAULT_MAX_CPS_ADULT = 20;
export const DEFAULT_MAX_CPS_CHILDREN = 17;
export const DEFAULT_MIN_CUE_SEC = 0.833; // Netflix 5/6 second
export const DEFAULT_MAX_CUE_SEC = 7.0;
export const SYLLABLES_PER_WORD = 1.45;

const PACE_FIELDS = ['baseWpm', 'pauseScale', 'reactionBeatSeconds', 'sceneTransitionSeconds', 'comedicHoldSeconds'];

export const PACE_PROFILES = Object.freeze({
  snappy_comedy: Object.freeze({
    id: 'snappy_comedy',
    label: 'Snappy comedy',
    baseWpm: 178,
    pauseScale: 0.72,
    reactionBeatSeconds: 0.42,
    sceneTransitionSeconds: 0.75,
    comedicHoldSeconds: 0.68,
  }),
  natural_conversation: Object.freeze({
    id: 'natural_conversation',
    label: 'Natural conversation',
    baseWpm: 148,
    pauseScale: 1.0,
    reactionBeatSeconds: 0.58,
    sceneTransitionSeconds: 1.15,
    comedicHoldSeconds: 0.92,
  }),
  measured_drama: Object.freeze({
    id: 'measured_drama',
    label: 'Measured drama',
    baseWpm: 122,
    pauseScale: 1.28,
    reactionBeatSeconds: 0.88,
    sceneTransitionSeconds: 1.65,
    comedicHoldSeconds: 1.15,
  }),
  observational_doc: Object.freeze({
    id: 'observational_doc',
    label: 'Observational documentary',
    baseWpm: 132,
    pauseScale: 1.18,
    reactionBeatSeconds: 0.78,
    sceneTransitionSeconds: 1.85,
    comedicHoldSeconds: 1.0,
  }),
  silent_physical_comedy: Object.freeze({
    id: 'silent_physical_comedy',
    label: 'Silent physical comedy',
    baseWpm: 138,
    pauseScale: 1.12,
    reactionBeatSeconds: 0.95,
    sceneTransitionSeconds: 1.05,
    comedicHoldSeconds: 1.45,
  }),
  fast_banter: Object.freeze({
    id: 'fast_banter',
    label: 'Fast banter',
    baseWpm: 192,
    pauseScale: 0.58,
    reactionBeatSeconds: 0.32,
    sceneTransitionSeconds: 0.55,
    comedicHoldSeconds: 0.48,
  }),
});

export const PACE_PROFILE_IDS = Object.freeze(Object.keys(PACE_PROFILES));

function numeric(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function freezeProfile(profile) {
  return Object.freeze({ ...profile });
}

// Build an editable pace profile from a preset id, a partial profile, or both.
export function createPaceProfile(idOrOverrides = 'natural_conversation', maybeOverrides = {}) {
  let base = PACE_PROFILES.natural_conversation;
  let overrides = {};
  if (typeof idOrOverrides === 'string') {
    base = PACE_PROFILES[idOrOverrides] ?? PACE_PROFILES.natural_conversation;
    overrides = isObj(maybeOverrides) ? maybeOverrides : {};
  } else if (isObj(idOrOverrides)) {
    const id = typeof idOrOverrides.id === 'string' ? idOrOverrides.id : 'custom';
    base = PACE_PROFILES[id] ?? PACE_PROFILES.natural_conversation;
    overrides = idOrOverrides;
  }
  const profile = {
    id: typeof overrides.id === 'string' && overrides.id.trim() ? overrides.id.trim() : (base.id ?? 'custom'),
    label: typeof overrides.label === 'string' && overrides.label.trim() ? overrides.label.trim() : (base.label ?? 'Custom pace'),
    baseWpm: clamp(numeric(overrides.baseWpm, base.baseWpm), 70, 260),
    pauseScale: clamp(numeric(overrides.pauseScale, base.pauseScale), 0.25, 2.5),
    reactionBeatSeconds: clamp(numeric(overrides.reactionBeatSeconds, base.reactionBeatSeconds), 0.15, 3),
    sceneTransitionSeconds: clamp(numeric(overrides.sceneTransitionSeconds, base.sceneTransitionSeconds), 0.25, 4),
    comedicHoldSeconds: clamp(numeric(overrides.comedicHoldSeconds, base.comedicHoldSeconds), 0.2, 3.5),
  };
  for (const key of PACE_FIELDS) {
    if (own(overrides, key) && Number.isFinite(Number(overrides[key]))) profile[key] = profile[key];
  }
  return freezeProfile(profile);
}

function resolvePace(options = {}, turn = {}) {
  if (isObj(options.paceProfile)) return createPaceProfile(options.paceProfile);
  if (typeof options.pace === 'string' || isObj(options.pace)) return createPaceProfile(options.pace, options.paceOverrides);
  if (typeof turn.pace === 'string' || isObj(turn.pace)) return createPaceProfile(turn.pace);
  if (typeof options.paceProfile === 'string') return createPaceProfile(options.paceProfile);
  return createPaceProfile('natural_conversation');
}

// ---- text analysis ---------------------------------------------------------

const SYLLABLE_EXCEPTIONS = Object.freeze({
  queue: 1, quinoa: 3, recipe: 3, poem: 2, poet: 2, idea: 3, real: 1, every: 2,
  evening: 2, business: 2, chocolate: 2, favorite: 2, different: 2, family: 2,
  camera: 2, wednesday: 2, colonel: 2, aisle: 1, choir: 1, hour: 1, honest: 2,
});

export function countSyllablesInWord(raw = '') {
  const original = String(raw).toLowerCase().replace(/[^a-z']/g, '');
  const word = original.replace(/'/g, '');
  if (!word) return 0;
  if (SYLLABLE_EXCEPTIONS[word] != null) return SYLLABLE_EXCEPTIONS[word];
  if (word.length <= 3) return 1;
  let stem = word;
  if (/(?:[^laeiouy]es|ed|[^laeiouy]e)$/.test(stem)) {
    if (/[td]ed$/.test(word) || /[sxz]es$|[cs]hes$|[gj]es$/.test(word)) {
      // Keep the extra syllable in wanted / boxes / watches.
    } else {
      stem = stem.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    }
  }
  stem = stem.replace(/^y/, '');
  const groups = stem.match(/[aeiouy]{1,2}/g);
  let count = groups ? groups.length : 1;
  if (/[^aeiouy]le$/.test(word) && !/[aeiouy]le$/.test(word)) count += 1;
  if (/[^aeiou]ion$/.test(word)) count += 0; // already counted by vowel groups
  if (/ia$|io$|eo$/.test(word) && count > 1) count += 0;
  return Math.max(1, count);
}

export function tokenizeWords(text = '') {
  return String(text).match(/[A-Za-z0-9]+(?:'[A-Za-z]+)?/g) ?? [];
}

export function analyzeDialogueText(text = '') {
  const source = String(text ?? '');
  const words = tokenizeWords(source);
  const syllables = words.reduce((sum, word) => sum + countSyllablesInWord(word), 0);
  const punctuation = {
    comma: (source.match(/,/g) ?? []).length,
    semicolon: (source.match(/;/g) ?? []).length,
    dash: (source.match(/—|–|--/g) ?? []).length,
    ellipsis: (source.match(/\.\.\.|…/g) ?? []).length,
    period: (source.match(/(?<!\.)\.(?!\.)/g) ?? []).length,
    question: (source.match(/\?/g) ?? []).length,
    exclaim: (source.match(/!/g) ?? []).length,
  };
  return {
    text: source,
    words,
    wordCount: words.length,
    syllableCount: syllables,
    charCount: source.length,
    punctuation,
  };
}

const RHYTHM = Object.freeze({
  fast: { wpm: 1.16, pause: 0.78, hold: 0.85 },
  measured: { wpm: 0.88, pause: 1.22, hold: 1.15 },
  halting: { wpm: 0.74, pause: 1.48, hold: 1.28 },
  conversational: { wpm: 1.0, pause: 1.0, hold: 1.0 },
});

const EMOTION_PACE = Object.freeze({
  anxious: { wpm: 1.14, pause: 0.92, extraPause: 0.08 },
  nervous: { wpm: 1.1, pause: 0.95, extraPause: 0.1 },
  angry: { wpm: 1.18, pause: 0.7, extraPause: 0.02 },
  hesitant: { wpm: 0.76, pause: 1.42, extraPause: 0.22 },
  deadpan: { wpm: 0.9, pause: 1.12, extraPause: 0.06 },
  reflective: { wpm: 0.8, pause: 1.35, extraPause: 0.16 },
  exhausted: { wpm: 0.82, pause: 1.25, extraPause: 0.12 },
  excited: { wpm: 1.15, pause: 0.8, extraPause: 0.03 },
  warm: { wpm: 1.0, pause: 1.0, extraPause: 0.04 },
  sad: { wpm: 0.84, pause: 1.3, extraPause: 0.14 },
  surprised: { wpm: 1.08, pause: 0.9, extraPause: 0.05 },
  neutral: { wpm: 1.0, pause: 1.0, extraPause: 0.0 },
});

function rhythmOf(turn = {}) {
  const raw = String(turn.conversationalRhythm ?? turn.rhythm ?? turn.speakingStyle ?? 'conversational').toLowerCase();
  if (raw === 'fast' || raw === 'quick' || raw === 'clipped') return RHYTHM.fast;
  if (raw === 'measured' || raw === 'deliberate' || raw === 'slow') return RHYTHM.measured;
  if (raw === 'halting' || raw === 'stammering' || raw === 'broken') return RHYTHM.halting;
  return RHYTHM.conversational;
}

function emotionPaceOf(turn = {}) {
  const raw = String(turn.emotion ?? turn.mood ?? 'neutral').toLowerCase();
  return EMOTION_PACE[raw] ?? EMOTION_PACE.neutral;
}

function punctuationPauseSeconds(analysis, pauseScale) {
  const p = analysis.punctuation;
  const raw =
    p.comma * 0.16 +
    p.semicolon * 0.26 +
    p.dash * 0.3 +
    p.ellipsis * 0.48 +
    p.period * 0.32 +
    p.question * 0.36 +
    p.exclaim * 0.28;
  return raw * pauseScale;
}

function explicitPauseSeconds(turn = {}) {
  const pauses = Array.isArray(turn.pauses) ? turn.pauses : [];
  let total = 0;
  for (const pause of pauses) {
    if (Number.isFinite(pause)) total += Math.max(0, pause);
    else if (isObj(pause)) total += Math.max(0, numeric(pause.durationSec ?? pause.seconds ?? pause.duration, 0));
  }
  if (Number.isFinite(turn.pauseSec)) total += Math.max(0, turn.pauseSec);
  if (Number.isFinite(turn.pauseSeconds)) total += Math.max(0, turn.pauseSeconds);
  return total;
}

function emphasisHoldSeconds(turn = {}, analysis, pauseScale) {
  let hold = 0;
  if (turn.emphasis === true || turn.intentionalEmphasis === true) hold += 0.18;
  if (typeof turn.emphasis === 'string' && turn.emphasis.trim()) hold += 0.16;
  if (Array.isArray(turn.emphasis)) hold += 0.08 * turn.emphasis.length;
  if (/\b[A-Z]{3,}\b/.test(analysis.text)) hold += 0.1;
  return hold * pauseScale;
}

function turnKind(turn = {}) {
  const kind = String(turn.kind ?? turn.type ?? '').toLowerCase();
  if (kind) return kind;
  if (turn.silent === true && !(turn.text && String(turn.text).trim())) {
    if (turn.physical_action || turn.action) return 'physical_action';
    return 'physical_action';
  }
  if (turn.listening_reaction) return 'listening_reaction';
  if (turn.physical_action && !(turn.text && String(turn.text).trim())) return 'physical_action';
  if (turn.comedic_beat) return 'comedic_beat';
  if (turn.scene_transition) return 'scene_transition';
  if (turn.intentional_pause) return 'intentional_pause';
  return 'dialogue';
}

function turnIdOf(turn = {}, index = 0) {
  if (turn.turnId != null && String(turn.turnId).trim()) return String(turn.turnId);
  if (turn.id != null && String(turn.id).trim()) return String(turn.id);
  return `turn-${index + 1}`;
}

function storyBeatReason(turn = {}, kind) {
  if (turn.establishingBeat) return 'establishing_beat';
  if (kind === 'scene_transition' || turn.scene_transition) return 'scene_transition';
  if (kind === 'comedic_beat' || turn.comedic_beat) return 'comedic_beat';
  if (Number.isFinite(turn.visualPunchlineHoldSec) && turn.visualPunchlineHoldSec > 0) return 'visual_punchline';
  if (kind === 'physical_action' || turn.physical_action) return 'physical_action';
  if (kind === 'intentional_pause' || turn.kind === 'intentional_pause') return 'intentional_pause';
  if (kind === 'listening_reaction' || turn.listening_reaction) return 'listening_reaction';
  if (Number.isFinite(turn.heldExpressionSec) && turn.heldExpressionSec >= 0.6) return 'held_expression';
  if (turn.cameraCut === true || turn.storyBeat === true) return 'story_beat';
  return null;
}

function cloneJson(value) {
  return value == null ? value : structuredClone(value);
}

function audioSlotFor(turn, turnId, durationSec) {
  const authored = isObj(turn.audioAlignmentSlot) ? cloneJson(turn.audioAlignmentSlot) : {};
  const actual = Number.isFinite(turn.actualAudioDurationMs)
    ? turn.actualAudioDurationMs
    : (Number.isFinite(authored.actualAudioDurationMs) ? authored.actualAudioDurationMs : null);
  return {
    slotId: authored.slotId ?? turn.audioAlignmentSlotId ?? turnId,
    estimatedDurationMs: Math.round(durationSec * 1000),
    actualAudioDurationMs: actual,
    aligned: Number.isFinite(actual),
    ...authored,
    actualAudioDurationMs: actual,
  };
}

function speechSeconds(analysis, pace, turn) {
  if (!analysis.wordCount) return 0;
  const rhythm = rhythmOf(turn);
  const emotion = emotionPaceOf(turn);
  const wpm = clamp(pace.baseWpm * rhythm.wpm * emotion.wpm, 70, 280);
  const wordSec = (analysis.wordCount / wpm) * 60;
  const sylPerSec = (wpm * SYLLABLES_PER_WORD) / 60;
  const sylSec = analysis.syllableCount / Math.max(1.5, sylPerSec);
  // Blend lexical and syllable clocks so long Latinate words slow the line
  // without ignoring conversational word rate.
  let speech = wordSec * 0.52 + sylSec * 0.48;
  if (rhythm === RHYTHM.halting) speech *= 1.08;
  return { speechSec: speech, wpm };
}

function beatDuration(kind, pace, turn) {
  if (Number.isFinite(turn.durationSec)) return Math.max(0.12, turn.durationSec);
  if (Number.isFinite(turn.duration)) return Math.max(0.12, turn.duration);
  if (kind === 'listening_reaction') {
    const delay = Math.max(0, numeric(turn.reactionDelaySec, 0));
    return delay + pace.reactionBeatSeconds;
  }
  if (kind === 'physical_action') {
    const action = String(turn.action ?? turn.physical_action ?? turn.text ?? '');
    const words = tokenizeWords(action).length;
    return clamp(1.15 + words * 0.12, 1.05, 4.2) * (pace.pauseScale * 0.35 + 0.65);
  }
  if (kind === 'comedic_beat') return pace.comedicHoldSeconds;
  if (kind === 'scene_transition') return pace.sceneTransitionSeconds;
  if (kind === 'intentional_pause') {
    return Math.max(0.2, numeric(turn.silenceSec ?? turn.holdSec, pace.comedicHoldSeconds));
  }
  return pace.reactionBeatSeconds;
}

// Estimate a single turn's natural duration from text, performance, and pace.
// Never requires audio. If actualAudioDurationMs is present it overrides speech
// length while leaving pause / hold / reaction structure intact.
export function estimateTurnTiming(turn = {}, options = {}) {
  const source = isObj(turn) ? turn : { text: String(turn ?? '') };
  const pace = resolvePace(options, source);
  const kind = turnKind(source);
  const turnId = turnIdOf(source, options.index ?? 0);
  const analysis = analyzeDialogueText(source.text ?? '');
  const rhythm = rhythmOf(source);
  const emotion = emotionPaceOf(source);
  const voiceEnabled = options.voiceEnabled === true || source.voiceEnabled === true;

  let speechSec = 0;
  let wpm = pace.baseWpm;
  if (kind === 'dialogue' || analysis.wordCount) {
    const spoken = speechSeconds(analysis, pace, source);
    speechSec = spoken.speechSec;
    wpm = spoken.wpm;
  }

  const punctPause = punctuationPauseSeconds(analysis, pace.pauseScale * rhythm.pause * emotion.pause);
  const authoredPause = explicitPauseSeconds(source);
  const hesitantExtra = emotion.extraPause * Math.max(1, analysis.punctuation.ellipsis + analysis.punctuation.comma) * pace.pauseScale;
  const emphasisHold = emphasisHoldSeconds(source, analysis, pace.pauseScale);
  let pauseSec = punctPause + authoredPause + hesitantExtra;
  let holdSec = emphasisHold;

  if (Number.isFinite(source.heldExpressionSec)) holdSec += Math.max(0, source.heldExpressionSec);
  if (Number.isFinite(source.visualPunchlineHoldSec)) holdSec += Math.max(0, source.visualPunchlineHoldSec);
  if (Number.isFinite(source.reactionDelaySec) && kind === 'dialogue') {
    // Delay belongs to the listener; keep a tiny settle on the speaker.
    holdSec += Math.min(0.12, Math.max(0, source.reactionDelaySec) * 0.15);
  }
  if (source.establishingBeat) {
    holdSec += Math.max(pace.sceneTransitionSeconds * 0.65, numeric(source.establishingBeatSec, 0.9));
  }
  if (source.concurrentAction) {
    const actionDur = numeric(source.concurrentAction.durationSec ?? source.concurrentAction.duration, 0.45);
    holdSec += Math.max(0, actionDur) * 0.35;
  }

  let durationSec;
  if (kind !== 'dialogue' && !analysis.wordCount) {
    durationSec = beatDuration(kind, pace, source);
    speechSec = 0;
    pauseSec = kind === 'intentional_pause' ? durationSec : pauseSec;
  } else {
    const leadIn = kind === 'dialogue' ? 0.08 * pace.pauseScale : 0;
    const tail = kind === 'dialogue' ? 0.1 * pace.pauseScale * rhythm.hold : 0;
    durationSec = speechSec + pauseSec + holdSec + leadIn + tail;
    if (kind === 'listening_reaction') durationSec = Math.max(durationSec, beatDuration(kind, pace, source));
    if (kind === 'comedic_beat') durationSec += pace.comedicHoldSeconds * 0.35;
    if (kind === 'physical_action' && analysis.wordCount) durationSec += beatDuration('physical_action', pace, source) * 0.4;
  }

  const actualMs = Number.isFinite(source.actualAudioDurationMs)
    ? source.actualAudioDurationMs
    : (isObj(source.audioAlignmentSlot) && Number.isFinite(source.audioAlignmentSlot.actualAudioDurationMs)
      ? source.audioAlignmentSlot.actualAudioDurationMs
      : null);
  let usedAudioOverride = false;
  if (Number.isFinite(actualMs) && actualMs >= 0 && analysis.wordCount) {
    const audioSpeech = actualMs / 1000;
    durationSec = durationSec - speechSec + audioSpeech;
    speechSec = audioSpeech;
    usedAudioOverride = true;
  }

  durationSec = clamp(durationSec, analysis.wordCount ? 0.28 : 0.18, 30);

  const interruption = source.interruption === true || isObj(source.interruption) || source.interrupts != null;
  const overlapSec = Math.max(0, numeric(
    source.overlapSec ?? (isObj(source.interruption) ? source.interruption.overlapSec : undefined),
    interruption ? 0.22 : 0,
  ));

  const concurrentReactions = (Array.isArray(source.concurrentReactions) ? source.concurrentReactions : [])
    .filter(Boolean)
    .map((reaction, i) => ({
      actorId: reaction.actorId ?? reaction.speaker ?? reaction.characterId ?? null,
      reaction: reaction.reaction ?? reaction.kind ?? reaction.emotion ?? 'listen',
      startOffsetSec: Math.max(0, numeric(reaction.startOffsetSec ?? reaction.offsetSec, 0.18 + i * 0.12)),
      durationSec: Math.max(0.18, numeric(reaction.durationSec ?? reaction.duration, pace.reactionBeatSeconds)),
      heldExpressionSec: Number.isFinite(reaction.heldExpressionSec) ? reaction.heldExpressionSec : undefined,
    }));

  const reason = storyBeatReason(source, kind);
  const cameraCutHint = reason ? Object.freeze({ cut: true, reason, turnId }) : undefined;

  const timing = {
    turnId,
    kind,
    text: analysis.text,
    speaker: source.speaker ?? source.actorId ?? source.characterId ?? null,
    durationSec: round(durationSec),
    speechSec: round(speechSec),
    pauseSec: round(pauseSec),
    holdSec: round(holdSec),
    wordCount: analysis.wordCount,
    syllableCount: analysis.syllableCount,
    charCount: analysis.charCount,
    wpm: round(wpm, 2),
    paceId: pace.id,
    emotion: source.emotion ?? null,
    conversationalRhythm: source.conversationalRhythm ?? source.rhythm ?? null,
    offScreen: source.offScreen === true,
    interruption,
    overlapSec: round(overlapSec),
    concurrentAction: source.concurrentAction ? cloneJson(source.concurrentAction) : null,
    concurrentReactions,
    establishingBeat: source.establishingBeat === true || isObj(source.establishingBeat),
    heldExpressionSec: Number.isFinite(source.heldExpressionSec) ? source.heldExpressionSec : 0,
    reactionDelaySec: Number.isFinite(source.reactionDelaySec) ? source.reactionDelaySec : 0,
    visualPunchlineHoldSec: Number.isFinite(source.visualPunchlineHoldSec) ? source.visualPunchlineHoldSec : 0,
    voiceEnabled,
    usedAudioOverride,
    cameraCutHint,
    audioAlignmentSlot: audioSlotFor(source, turnId, durationSec),
    actualAudioDurationMs: Number.isFinite(actualMs) ? actualMs : null,
  };
  timing.audioAlignmentSlot.estimatedDurationMs = Math.round(timing.durationSec * 1000);
  return timing;
}

function sceneTurns(scene = {}) {
  if (Array.isArray(scene.turns)) return scene.turns;
  if (Array.isArray(scene.lines)) return scene.lines;
  if (Array.isArray(scene)) return scene;
  return [];
}

function interruptionOverlap(turn, timing) {
  if (Number.isFinite(turn.overlapSec)) return Math.max(0, turn.overlapSec);
  if (isObj(turn.interruption) && Number.isFinite(turn.interruption.overlapSec)) return Math.max(0, turn.interruption.overlapSec);
  if (timing.interruption) return Math.max(0.12, timing.overlapSec || 0.22);
  return 0;
}

function trimInterruptedDuration(previousTiming, nextTurn) {
  const trimRatio = isObj(nextTurn.interruption) && Number.isFinite(nextTurn.interruption.trimRatio)
    ? clamp(nextTurn.interruption.trimRatio, 0.05, 0.6)
    : 0.18;
  const minKeep = Math.max(0.28, previousTiming.speechSec * 0.55 + previousTiming.pauseSec * 0.3);
  const trimmed = Math.max(minKeep, previousTiming.durationSec * (1 - trimRatio));
  return round(Math.min(previousTiming.durationSec, trimmed));
}

// Lay out a scene as a performance timeline. Speaker changes do not by
// themselves emit camera cuts; only story/performance beats do.
export function buildSceneTimeline(scene = {}, options = {}) {
  const source = Array.isArray(scene) ? { turns: scene } : (isObj(scene) ? scene : {});
  const turns = sceneTurns(source);
  const pace = resolvePace(options, source);
  const voiceEnabled = options.voiceEnabled === true || source.voiceEnabled === true;
  const events = [];
  let cursor = Math.max(0, numeric(options.startSec ?? source.startSec, 0));
  let previous = null;

  turns.forEach((rawTurn, index) => {
    const turn = isObj(rawTurn) ? rawTurn : { text: String(rawTurn ?? '') };
    const timing = estimateTurnTiming(turn, { ...options, paceProfile: pace, index, voiceEnabled });
    const interrupts = timing.interruption || turn.interrupts != null;
    let startSec = cursor;
    let durationSec = timing.durationSec;

    if (previous && interrupts) {
      const trimmed = trimInterruptedDuration(previous.timing, turn);
      const cut = previous.timing.durationSec - trimmed;
      previous.durationSec = trimmed;
      previous.endSec = round(previous.startSec + trimmed);
      previous.timing = { ...previous.timing, durationSec: trimmed, trimmedByInterruption: true, trimmedSec: round(cut) };
      previous.endSec = previous.startSec + trimmed;
      const overlap = interruptionOverlap(turn, timing);
      startSec = Math.max(previous.startSec + 0.12, previous.endSec - overlap);
      previous.interrupted = true;
    } else if (previous && Number.isFinite(turn.overlapSec) && turn.overlapSec > 0) {
      startSec = Math.max(previous.startSec + 0.08, cursor - turn.overlapSec);
    }

    const endSec = startSec + durationSec;
    const event = {
      turnId: timing.turnId,
      index,
      kind: timing.kind,
      speaker: timing.speaker,
      text: timing.text,
      startSec: round(startSec),
      endSec: round(endSec),
      durationSec: round(durationSec),
      offScreen: timing.offScreen,
      concurrentAction: timing.concurrentAction,
      concurrentReactions: timing.concurrentReactions.map(reaction => ({
        ...reaction,
        startSec: round(startSec + reaction.startOffsetSec + (timing.reactionDelaySec || 0)),
        endSec: round(startSec + reaction.startOffsetSec + (timing.reactionDelaySec || 0) + reaction.durationSec),
      })),
      establishingBeat: timing.establishingBeat,
      heldExpressionSec: timing.heldExpressionSec,
      reactionDelaySec: timing.reactionDelaySec,
      visualPunchlineHoldSec: timing.visualPunchlineHoldSec,
      overlapSec: round(Math.max(0, cursor - startSec)),
      interruption: interrupts,
      cameraCutHint: timing.cameraCutHint,
      audioAlignmentSlot: timing.audioAlignmentSlot,
      actualAudioDurationMs: timing.actualAudioDurationMs,
      usedAudioOverride: timing.usedAudioOverride,
      timing,
    };
    events.push(event);
    previous = event;
    cursor = Math.max(cursor, endSec);
  });

  const durationSec = events.length ? round(Math.max(...events.map(e => e.endSec)) - Math.max(0, numeric(options.startSec ?? source.startSec, 0))) : 0;
  return {
    sceneId: source.sceneId ?? source.id ?? null,
    paceId: pace.id,
    voiceEnabled,
    startSec: round(numeric(options.startSec ?? source.startSec, 0)),
    durationSec,
    events,
    turns: events,
  };
}

// ---- subtitle segmentation -------------------------------------------------

const ARTICLES = new Set(['a', 'an', 'the']);
const PREPOSITIONS = new Set([
  'about', 'above', 'across', 'after', 'against', 'along', 'among', 'around', 'at',
  'before', 'behind', 'below', 'beneath', 'beside', 'between', 'beyond', 'by',
  'despite', 'down', 'during', 'except', 'for', 'from', 'in', 'inside', 'into',
  'like', 'near', 'of', 'off', 'on', 'onto', 'out', 'outside', 'over', 'past',
  'through', 'throughout', 'to', 'toward', 'towards', 'under', 'underneath',
  'until', 'unto', 'up', 'upon', 'with', 'within', 'without',
]);
const CONJUNCTIONS = new Set([
  'and', 'but', 'or', 'nor', 'so', 'yet', 'for', 'because', 'although', 'though',
  'unless', 'until', 'while', 'whereas', 'if', 'when', 'whenever', 'where',
  'wherever', 'after', 'before', 'since', 'as', 'than', 'that', 'which', 'who',
  'whom', 'whose',
]);
const PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them']);
const AUXILIARIES = new Set([
  'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did',
  'will', 'would', 'shall', 'should', 'can', 'could', 'may', 'might', 'must',
]);

function subtitleOptions(options = {}) {
  const audience = String(options.audience ?? options.profile ?? 'adult').toLowerCase();
  const children = audience === 'children' || audience === 'child' || audience === 'accessible' || options.accessible === true;
  return {
    maxCharsPerLine: clamp(Math.round(numeric(options.maxCharsPerLine, DEFAULT_MAX_CHARS_PER_LINE)), 16, 60),
    maxLines: clamp(Math.round(numeric(options.maxLines, DEFAULT_MAX_LINES)), 1, 3),
    maxCps: clamp(numeric(options.maxCps, children ? DEFAULT_MAX_CPS_CHILDREN : DEFAULT_MAX_CPS_ADULT), 8, 30),
    minCueSec: clamp(numeric(options.minCueSec, DEFAULT_MIN_CUE_SEC), 0.5, 2),
    maxCueSec: clamp(numeric(options.maxCueSec, DEFAULT_MAX_CUE_SEC), 2, 12),
    audience: children ? 'children' : 'adult',
  };
}

function isWordChar(ch) {
  return /[A-Za-z0-9']/.test(ch);
}

function wordAt(text, index) {
  let start = index;
  while (start > 0 && isWordChar(text[start - 1])) start--;
  let end = index;
  while (end < text.length && isWordChar(text[end])) end++;
  return text.slice(start, end).toLowerCase();
}

function previousWord(text, index) {
  let i = index - 1;
  while (i >= 0 && !isWordChar(text[i])) i--;
  if (i < 0) return '';
  return wordAt(text, i);
}

function nextWord(text, index) {
  let i = index;
  while (i < text.length && !isWordChar(text[i])) i++;
  if (i >= text.length) return '';
  return wordAt(text, i);
}

function breakScore(text, index) {
  if (index <= 0 || index >= text.length) return -1;
  if (isWordChar(text[index - 1]) && isWordChar(text[index])) return -1; // never mid-word
  const before = text.slice(0, index);
  const prev = previousWord(text, index);
  const next = nextWord(text, index);
  const trimmed = before.trimEnd();
  const last = trimmed.at(-1) ?? '';
  if (/[.!?]/.test(last) && !/\d\.\d$/.test(trimmed)) return 100;
  if (last === ',' || last === ';' || last === ':' || last === '—' || last === '–') return 86;
  if (trimmed.endsWith('...') || trimmed.endsWith('…')) return 90;
  if (CONJUNCTIONS.has(next)) return 72;
  if (PREPOSITIONS.has(next)) return 64;
  if (ARTICLES.has(next)) return 28; // weak: better not to leave an article hanging if we can avoid starting after it
  if (ARTICLES.has(prev)) return 8; // BBC: avoid article + noun split
  if (PREPOSITIONS.has(prev)) return 10;
  if (CONJUNCTIONS.has(prev)) return 12;
  if (PRONOUNS.has(prev) && AUXILIARIES.has(next)) return 14;
  if (AUXILIARIES.has(prev)) return 16;
  if (/\s/.test(text[index - 1] ?? '') || /\s/.test(text[index] ?? '')) return 36;
  return 20;
}

function candidateBreaks(text, from, to) {
  const out = [];
  const start = Math.max(from + 1, 1);
  const end = Math.min(to, text.length);
  for (let i = start; i <= end; i++) {
    const score = breakScore(text, i);
    if (score >= 0) out.push({ index: i, score });
  }
  return out;
}

function visibleLength(slice) {
  return slice.replace(/^\s+/, '').replace(/\s+$/, '').length;
}

function wrapCueLines(text, maxCharsPerLine, maxLines) {
  const slice = String(text);
  const display = slice.replace(/^\s+/, '').replace(/\s+$/, '');
  if (!display) return [''];
  if (display.length <= maxCharsPerLine || maxLines === 1) return [display];

  let best = null;
  const windowEnd = Math.min(display.length - 1, maxCharsPerLine + 8);
  for (const candidate of candidateBreaks(display, Math.max(8, Math.floor(maxCharsPerLine * 0.35)), windowEnd)) {
    const left = display.slice(0, candidate.index).trimEnd();
    const right = display.slice(candidate.index).trimStart();
    if (!left || !right) continue;
    if (left.length > maxCharsPerLine || right.length > maxCharsPerLine) continue;
    const balance = Math.abs(left.length - right.length);
    const score = candidate.score * 10 - balance;
    if (!best || score > best.score) best = { left, right, score };
  }
  if (best) return [best.left, best.right];

  // Fallback: last whitespace at or before the limit, still never mid-word.
  let split = -1;
  for (let i = Math.min(maxCharsPerLine, display.length - 1); i >= 1; i--) {
    if (!isWordChar(display[i - 1]) || !isWordChar(display[i])) {
      if (display.slice(0, i).trim() && display.slice(i).trim()) { split = i; break; }
    }
  }
  if (split < 0) return [display];
  const left = display.slice(0, split).trimEnd();
  const right = display.slice(split).trimStart();
  if (right.length > maxCharsPerLine && maxLines > 2) return [left, ...wrapCueLines(right, maxCharsPerLine, maxLines - 1)];
  return right ? [left, right] : [left];
}

function cueCharCount(text) {
  return String(text).replace(/\s+/g, ' ').trim().length;
}

function readingDuration(text, opts) {
  const chars = Math.max(1, cueCharCount(text));
  const words = tokenizeWords(text).length;
  const byCps = chars / opts.maxCps;
  const byBbc = words * 0.3; // BBC ~0.3 s/word target minimum
  return clamp(Math.max(opts.minCueSec, byCps, byBbc), opts.minCueSec, opts.maxCueSec);
}

function fitsCue(text, opts) {
  const display = text.replace(/^\s+/, '').replace(/\s+$/, '');
  if (!display) return true;
  const lines = wrapCueLines(display, opts.maxCharsPerLine, opts.maxLines);
  if (lines.length > opts.maxLines) return false;
  if (lines.some(line => line.length > opts.maxCharsPerLine && tokenizeWords(line).length > 1)) return false;
  const chars = cueCharCount(display);
  if (chars > opts.maxCharsPerLine * opts.maxLines) return false;
  if (chars / opts.maxCueSec > opts.maxCps + 1e-9) return false;
  return true;
}

function chooseCueEnd(text, start, opts) {
  const maxChars = opts.maxCharsPerLine * opts.maxLines;
  const hardEnd = Math.min(text.length, start + maxChars + 12);
  if (fitsCue(text.slice(start), opts) && text.length - start <= maxChars) return text.length;

  let best = null;
  const minTake = Math.min(12, Math.max(4, text.length - start));
  for (const candidate of candidateBreaks(text, start + minTake, hardEnd)) {
    const slice = text.slice(start, candidate.index);
    if (!fitsCue(slice, opts)) continue;
    const remaining = text.length - candidate.index;
    const leftoverPenalty = remaining > 0 && remaining < 8 ? 18 : 0;
    const fill = visibleLength(slice) / maxChars;
    const score = candidate.score * 8 + fill * 12 - leftoverPenalty;
    if (!best || score > best.score) best = { index: candidate.index, score };
  }
  if (best) return best.index;

  // Last resort: consume as much as fits on word boundaries.
  let end = Math.min(text.length, start + maxChars);
  while (end > start + 1 && !fitsCue(text.slice(start, end), opts)) end--;
  while (end < text.length && end > start && isWordChar(text[end - 1]) && isWordChar(text[end])) end--;
  if (end <= start) {
    end = start + 1;
    while (end < text.length && isWordChar(text[end - 1]) && isWordChar(text[end])) end++;
  }
  return end;
}

function allocateCueTimes(slices, turn, opts, startSec) {
  const turnDuration = Number.isFinite(turn.durationSec) ? turn.durationSec
    : (Number.isFinite(turn.duration) ? turn.duration : null);
  const reading = slices.map(slice => readingDuration(slice, opts));
  let durations = reading.slice();

  if (Number.isFinite(turnDuration) && turnDuration > 0 && slices.length) {
    const minTotal = opts.minCueSec * slices.length;
    const target = Math.max(turnDuration, Math.min(minTotal, opts.maxCueSec * slices.length));
    const readingTotal = reading.reduce((a, b) => a + b, 0) || 1;
    durations = reading.map(value => value / readingTotal * target);
    durations = durations.map(value => clamp(value, opts.minCueSec, opts.maxCueSec));
    // If clamping broke the sum, stretch/shrink interior cues that still have room.
    let sum = durations.reduce((a, b) => a + b, 0);
    let guard = 0;
    while (Math.abs(sum - target) > 0.01 && guard++ < 40) {
      const delta = target - sum;
      let moved = false;
      for (let i = 0; i < durations.length; i++) {
        if (delta > 0 && durations[i] < opts.maxCueSec) {
          const take = Math.min(delta, opts.maxCueSec - durations[i], 0.25);
          durations[i] += take; moved = true;
        } else if (delta < 0 && durations[i] > opts.minCueSec) {
          const take = Math.min(-delta, durations[i] - opts.minCueSec, 0.25);
          durations[i] -= take; moved = true;
        }
        sum = durations.reduce((a, b) => a + b, 0);
        if (Math.abs(sum - target) <= 0.01) break;
      }
      if (!moved) break;
    }
  }

  // Enforce CPS by lengthening a cue up to maxCueSec; never drop text.
  durations = durations.map((duration, i) => {
    const chars = Math.max(1, cueCharCount(slices[i]));
    const needed = chars / opts.maxCps;
    return clamp(Math.max(duration, needed, opts.minCueSec), opts.minCueSec, opts.maxCueSec);
  });

  const cues = [];
  let t = startSec;
  for (let i = 0; i < slices.length; i++) {
    const durationSec = round(durations[i]);
    const endSec = round(t + durationSec);
    const chars = cueCharCount(slices[i]);
    cues.push({
      startSec: round(t),
      endSec,
      durationSec,
      cps: round(chars / Math.max(durationSec, 0.001), 2),
    });
    t = endSec;
  }
  return cues;
}

// Segment one authored turn into independently timed subtitle cues. The
// concatenation of cue.text values is exactly the authored dialogue.
export function segmentTurnIntoSubtitleCues(turn = {}, options = {}) {
  const source = isObj(turn) ? turn : { text: String(turn ?? '') };
  const opts = subtitleOptions(options);
  const turnId = turnIdOf(source, options.index ?? 0);
  const text = String(source.text ?? '');
  if (!text) return { turnId, cues: [] };

  const slices = [];
  let cursor = 0;
  let guard = 0;
  while (cursor < text.length && guard++ < 500) {
    const end = chooseCueEnd(text, cursor, opts);
    const slice = text.slice(cursor, Math.max(cursor + 1, end));
    slices.push(slice);
    cursor += slice.length;
  }
  if (!slices.length) slices.push(text);

  // Merge a tiny trailing remainder into the previous cue when it still fits.
  if (slices.length >= 2) {
    const last = slices.at(-1);
    const prev = slices.at(-2);
    if (visibleLength(last) > 0 && visibleLength(last) < 8 && fitsCue(prev + last, opts)) {
      slices.splice(-2, 2, prev + last);
    }
  }

  const startSec = numeric(source.startSec ?? options.startSec, 0);
  const timing = (!Number.isFinite(source.durationSec) && !Number.isFinite(source.duration))
    ? estimateTurnTiming(source, options)
    : null;
  const timedTurn = {
    ...source,
    durationSec: Number.isFinite(source.durationSec) ? source.durationSec
      : (Number.isFinite(source.duration) ? source.duration : timing?.durationSec),
  };
  const times = allocateCueTimes(slices, timedTurn, opts, startSec);

  const cues = slices.map((slice, index) => {
    const lines = wrapCueLines(slice, opts.maxCharsPerLine, opts.maxLines);
    return {
      cueId: `${turnId}-cue-${index + 1}`,
      turnId,
      index,
      lines,
      text: slice,
      startSec: times[index].startSec,
      endSec: times[index].endSec,
      durationSec: times[index].durationSec,
      cps: times[index].cps,
    };
  });

  return { turnId, cues };
}

// ---- editorial runtime fit -------------------------------------------------

function collectScenes(input) {
  if (!input) return [];
  if (Array.isArray(input)) {
    if (input.every(item => item && (item.events || item.turns || item.lines || item.sceneId || item.id))) {
      return input.map((scene, i) => normalizeScene(scene, i));
    }
    return [normalizeScene({ id: 'scene-1', turns: input }, 0)];
  }
  if (Array.isArray(input.scenes)) return input.scenes.map((scene, i) => normalizeScene(scene, i));
  if (Array.isArray(input.events) || Array.isArray(input.turns) || Array.isArray(input.lines)) {
    return [normalizeScene(input, 0)];
  }
  return [];
}

function normalizeScene(scene, index) {
  if (scene?.events && Array.isArray(scene.events)) {
    return {
      sceneId: scene.sceneId ?? scene.id ?? `scene-${index + 1}`,
      events: scene.events,
      turns: scene.events,
      durationSec: Number.isFinite(scene.durationSec) ? scene.durationSec : scene.events.reduce((sum, e) => sum + (e.durationSec ?? 0), 0),
      source: scene,
    };
  }
  const timeline = buildSceneTimeline(scene, { voiceEnabled: false });
  return {
    sceneId: timeline.sceneId ?? `scene-${index + 1}`,
    events: timeline.events,
    turns: timeline.events,
    durationSec: timeline.durationSec,
    source: scene,
  };
}

function sceneDiagnostics(scene) {
  const events = scene.events ?? [];
  const spoken = events.filter(e => (e.text && String(e.text).trim()) || e.kind === 'dialogue');
  const silent = events.filter(e => e.kind === 'physical_action' || e.kind === 'intentional_pause' || e.kind === 'comedic_beat');
  const reactions = events.filter(e => e.kind === 'listening_reaction' || (e.concurrentReactions ?? []).length);
  const speakers = new Set(spoken.map(e => e.speaker).filter(v => v != null && v !== ''));
  const substanceNotes = [];
  if (spoken.length < 3) substanceNotes.push('too few spoken turns to carry a dramatic exchange');
  if (speakers.size < 2 && spoken.length >= 2) substanceNotes.push('one voice dominates; the scene lacks a counter-speaker');
  if (!silent.length) substanceNotes.push('no physical, comedic, or silent story beat');
  if (!reactions.length) substanceNotes.push('no listening reaction to register the other character');
  if ((scene.durationSec ?? 0) < 8) substanceNotes.push('scene runtime is thin relative to a developed beat');
  return {
    sceneId: scene.sceneId,
    turnCount: events.length,
    spokenTurns: spoken.length,
    silentTurns: silent.length,
    speakerCount: speakers.size,
    estimatedSeconds: round(scene.durationSec ?? 0),
    diagnosis: substanceNotes.length
      ? `Scene ${scene.sceneId} is short on story substance: ${substanceNotes.join('; ')}.`
      : `Scene ${scene.sceneId} has playable substance but the episode still undershoots the target.`,
    enrichWith: [
      'Give a character a concrete objective or obstacle already implied by the scene.',
      'Add a physical or reaction beat that changes the situation.',
      'Deepen an existing exchange so a turn reveals new information.',
    ],
    avoid: 'Do not pad runtime with generic filler, repeated agreement, or empty pauses.',
  };
}

// Advise how to fit estimated runtime to a target without mutating dialogue.
export function evaluateRuntimeFit(input = {}, options = {}) {
  const snapshot = cloneJson(input);
  const scenes = collectScenes(input);
  const estimatedSeconds = round(scenes.reduce((sum, scene) => sum + (scene.durationSec ?? 0), 0));
  const targetSeconds = numeric(options.targetSeconds ?? options.targetDuration ?? input.targetSeconds ?? input.targetDuration, estimatedSeconds);
  const tolerance = clamp(numeric(options.tolerance, 0.12), 0.02, 0.4);
  const deltaSeconds = round(estimatedSeconds - targetSeconds);
  const band = Math.max(2, targetSeconds * tolerance);

  const ranked = [...scenes].sort((a, b) => (a.events?.length ?? 0) - (b.events?.length ?? 0) || (a.durationSec ?? 0) - (b.durationSec ?? 0));
  const lowestTurnScenes = ranked.map(scene => ({
    sceneId: scene.sceneId,
    turnCount: scene.events?.length ?? 0,
    estimatedSeconds: round(scene.durationSec ?? 0),
  }));

  let status = 'fit';
  let recommendation = 'hold_runtime';
  let diagnostics = [];
  if (estimatedSeconds + 1e-9 < targetSeconds - band) {
    status = 'short';
    recommendation = 'enrich_scene_substance';
    diagnostics = ranked.slice(0, Math.max(1, Math.min(3, ranked.length))).map(sceneDiagnostics);
  } else if (estimatedSeconds > targetSeconds + band) {
    status = 'long';
    recommendation = 'editorial_story_trim';
    diagnostics = ranked.slice(0, Math.max(1, Math.min(3, ranked.length))).map(scene => ({
      sceneId: scene.sceneId,
      turnCount: scene.events?.length ?? 0,
      estimatedSeconds: round(scene.durationSec ?? 0),
      diagnosis: `Scene ${scene.sceneId} has ${scene.events?.length ?? 0} turns and is a candidate for editorial story trim.`,
      trimAdvice: 'Remove or compress the weakest story turns in this scene. Do not mechanically speed every line or truncate sentences.',
    }));
  }

  const result = {
    status,
    recommendation,
    estimatedSeconds,
    targetSeconds: round(targetSeconds),
    deltaSeconds,
    tolerance,
    lowestTurnScenes,
    diagnostics,
    dialogueMutated: false,
    voiceEnabled: options.voiceEnabled === true,
  };

  // Guard: advisor is read-only.
  if (JSON.stringify(snapshot) !== JSON.stringify(input)) {
    result.dialogueMutated = true;
  }
  return result;
}

export function planScenePerformance(scene = {}, options = {}) {
  const timeline = buildSceneTimeline(scene, options);
  const subtitles = timeline.events.map((event, index) =>
    segmentTurnIntoSubtitleCues({
      ...((sceneTurns(scene)[index] && isObj(sceneTurns(scene)[index])) ? sceneTurns(scene)[index] : {}),
      turnId: event.turnId,
      text: event.text,
      startSec: event.startSec,
      durationSec: event.durationSec,
    }, options));
  const runtime = options.targetSeconds != null || options.targetDuration != null
    ? evaluateRuntimeFit(timeline, options)
    : null;
  return { timeline, subtitles, runtime, voiceEnabled: options.voiceEnabled === true };
}
