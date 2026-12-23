// Persistent character voice profiles, motivated-dialogue guidance,
// anti-pattern diagnostics, and speaker-blind evaluation.
// Pure and deterministic: no I/O, clocks, or model calls.

const PROFILE_STRING_FIELDS = Object.freeze([
  'vocabularyAndRegister',
  'conversationalRhythm',
  'sentenceStructure',
  'backgroundAndExperience',
  'wants',
  'fears',
  'flaws',
  'contradictions',
  'humourStyle',
  'socialStatusAndConfidence',
  'defaultEmotionalStrategies',
  'behaviourUnderPressure',
  'arcOverTime',
]);

export const CHARACTER_VOICE_FIELDS = Object.freeze([
  'characterId',
  'name',
  ...PROFILE_STRING_FIELDS,
  'relationshipBehaviour',
  'knowledge',
  'evadedTopics',
]);

export const DIALOGUE_ANTI_PATTERNS = Object.freeze([
  'obvious_action_narration',
  'plot_summary_dialogue',
  'interchangeable_voice',
  'phantom_question_answer',
  'unmotivated_topic_shift',
  'generic_inspirational_ending',
  'repetitive_qa',
  'artificial_agreement',
  'uniform_sentence_length',
  'empty_urgency',
  'meaningless_exclamation',
  'knowledge_leak',
  'mechanical_round_robin',
  'filler_dialogue',
]);

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'if', 'to', 'of', 'in', 'on', 'at', 'for', 'with',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'it', 'this', 'that', 'these', 'those',
  'i', 'you', 'he', 'she', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your',
  'our', 'their', 'as', 'so', 'do', 'does', 'did', 'not', 'no', 'yes', 'just', 'then',
]);

const ACTION_NARRATION = [
  /\bi(?:'m| am) (walking|running|picking|opening|closing|sitting|standing|grabbing|holding|turning|reaching)\b/i,
  /\bi (pick|picked|open|opened|walk|walked|grab|grabbed|close|closed|sit|sat|stand|stood) (up )?(the|a|an|my|your)\b/i,
  /\bas you can see\b/i,
  /\b(look|see),? i(?:'m| am) \w+ing\b/i,
  /\bi am now \w+ing\b/i,
];

const PLOT_SUMMARY = [
  /\bas you know\b/i,
  /\blet me (explain|recap|summarize|summari[sz]e)\b/i,
  /\bso far we have\b/i,
  /\bthe (plan|story|plot) is\b/i,
  /\bto recap\b/i,
  /\bin this (episode|story|scene)\b/i,
  /\bwhat happened was\b/i,
  /\bour mission is to\b/i,
  /\bfor those who don'?t know\b/i,
];

const INSPIRATIONAL_ENDING = [
  /\bbelieve in (yourself|ourselves|each other)\b/i,
  /\btogether we can\b/i,
  /\bnever give up\b/i,
  /\bthe future is bright\b/i,
  /\banything is possible\b/i,
  /\bfollow your dreams\b/i,
  /\bwe learned that\b/i,
  /\band that is what friendship\b/i,
  /\bif we work together\b/i,
  /\btomorrow is a new day\b/i,
];

const FILLER_DIALOGUE = [
  /^(okay|ok|yeah|yes|right|sure|fine|alright|got it|i see|uh[- ]huh|um+|uh+)\.?$/i,
  /^(that'?s interesting|sounds good|makes sense|fair enough|anyway)\.?$/i,
  /^(so+|well+|anyway so yeah)\.?$/i,
];

const AGREEMENT = /^(yes|yeah|right|exactly|i agree|true|of course|absolutely|totally)\b/i;
const EMPTY_URGENCY = [
  /^(hurry|now|go|move|quick|quickly|faster)[!?.]*$/i,
  /^(we have to go|we need to go|we must go)( now| right now)?[!?.]*$/i,
  /^(there is no time|time is running out|we are running out of time)[!?.]*$/i,
];
const MEANINGLESS_EXCLAIM = /^(wow|oh|oh my god|omg|yikes|gosh|geez|whoa|aah+|ooh+)[!?.]*$/i;
const QUESTION = /\?\s*$/;
const CONNECTIVE = /\b(anyway|speaking of|wait|but|so|because|about that|regarding|listen|look)\b/i;
const SHORT_ANSWER = /^(yes|no|yeah|nope|maybe|because|it is|they are|on the|in the)\b/i;

function asArray(value) {
  if (Array.isArray(value)) return value.map(v => String(v ?? '').trim()).filter(Boolean);
  if (value == null || value === '') return [];
  return [String(value).trim()].filter(Boolean);
}

function asText(value, fallback = '') {
  if (value == null) return fallback;
  if (Array.isArray(value)) return value.map(v => String(v ?? '').trim()).filter(Boolean).join('; ');
  return String(value).trim();
}

function slugify(value, fallback = 'character') {
  const s = String(value ?? '').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s || fallback;
}

function cloneJson(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function speakerKey(value) {
  if (value == null) return '';
  if (typeof value === 'object') return String(value.name || value.id || '').trim().toLowerCase();
  return String(value).trim().toLowerCase();
}

function normalizeKey(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
}

function wordsOf(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean);
}

function wordCount(text) {
  return wordsOf(text).length;
}

function contentWords(text) {
  return normalizeKey(text).split(' ').filter(w => w && !STOPWORDS.has(w) && w.length > 2);
}

function isActionLine(line) {
  if (!line || typeof line !== 'object') return true;
  if (line.silent === true || line.kind === 'action') return true;
  return line.speaker == null || line.speaker === '' || line.speaker === -1;
}

function normalizeScenes(input) {
  let source = input;
  if (source && !Array.isArray(source) && typeof source === 'object') {
    source = Array.isArray(source.scenes) ? source.scenes : [];
  }
  if (!Array.isArray(source)) source = [];
  if (source.length && !source.some(s => s && Array.isArray(s.lines)) && source.some(s => s && typeof s === 'object' && 'text' in s)) {
    return [{ id: 'scene-1', lines: source.map(s => ({ ...s })) }];
  }
  return source.filter(s => s && typeof s === 'object').map((s, i) => ({
    ...s,
    id: s.id || `scene-${i + 1}`,
    lines: Array.isArray(s.lines) ? s.lines : [],
  }));
}

function spokenTurns(scenes) {
  const out = [];
  for (const scene of scenes) {
    for (const [index, line] of (scene.lines || []).entries()) {
      if (!line || isActionLine(line)) continue;
      const text = String(line.text ?? '').trim();
      if (!text) continue;
      out.push({
        sceneId: scene.id,
        line,
        text,
        index,
        speaker: speakerKey(line.speaker),
        speakerLabel: typeof line.speaker === 'object' ? (line.speaker.name || line.speaker.id || '') : String(line.speaker ?? ''),
        turnId: line.id || `${scene.id}:${index}`,
      });
    }
  }
  return out;
}

function exceptionSet(list) {
  return new Set(asArray(list).map(s => s.toLowerCase().replace(/[\s-]+/g, '_')));
}

function hasException(set, ...names) {
  return names.some(name => set.has(name));
}

function emptyKnowledge() {
  return { knows: [], secrets: [], misconceptions: [] };
}

function normalizeKnowledge(value) {
  const src = value && typeof value === 'object' ? value : {};
  return {
    knows: asArray(src.knows),
    secrets: asArray(src.secrets),
    misconceptions: asArray(src.misconceptions),
  };
}

function normalizeRelationships(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const [key, entry] of Object.entries(value)) {
    const id = String(key || '').trim();
    if (!id) continue;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      out[id] = {
        stance: asText(entry.stance || entry.behaviour || entry.behavior || ''),
        tactics: asText(entry.tactics || ''),
        notes: asText(entry.notes || entry.summary || ''),
      };
    } else {
      out[id] = { stance: asText(entry), tactics: '', notes: '' };
    }
  }
  return out;
}

function uniqueMerge(a, b) {
  const seen = new Set();
  const out = [];
  for (const item of [...asArray(a), ...asArray(b)]) {
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/**
 * Create a persistent, editable CharacterVoiceProfile.
 * Missing craft fields become empty strings/arrays so callers can fill them later.
 */
export function createCharacterVoiceProfile(input = {}) {
  const src = input && typeof input === 'object' ? input : { name: input };
  const name = asText(src.name || src.characterName || src.id || src.characterId, 'Unnamed');
  const characterId = asText(src.characterId || src.id, slugify(name));
  const profile = {
    characterId,
    name,
    relationshipBehaviour: normalizeRelationships(src.relationshipBehaviour || src.relationshipBehavior),
    knowledge: normalizeKnowledge(src.knowledge),
    evadedTopics: asArray(src.evadedTopics),
  };
  for (const field of PROFILE_STRING_FIELDS) profile[field] = asText(src[field]);
  return profile;
}

/**
 * Edit a profile without dropping unspecified fields.
 * Relationship keys merge; knowledge arrays union unless `replaceKnowledge` is set.
 */
export function mergeVoiceProfile(base, patch = {}) {
  const current = createCharacterVoiceProfile(base || {});
  const next = patch && typeof patch === 'object' ? patch : {};
  const merged = { ...current };
  if (next.characterId || next.id) merged.characterId = asText(next.characterId || next.id, current.characterId);
  if (next.name || next.characterName) merged.name = asText(next.name || next.characterName, current.name);
  for (const field of PROFILE_STRING_FIELDS) {
    if (next[field] != null) merged[field] = asText(next[field]);
  }
  if (next.evadedTopics != null) merged.evadedTopics = asArray(next.evadedTopics);
  if (next.relationshipBehaviour != null || next.relationshipBehavior != null) {
    merged.relationshipBehaviour = {
      ...current.relationshipBehaviour,
      ...normalizeRelationships(next.relationshipBehaviour || next.relationshipBehavior),
    };
  }
  if (next.knowledge != null) {
    const incoming = normalizeKnowledge(next.knowledge);
    merged.knowledge = next.replaceKnowledge ? incoming : {
      knows: uniqueMerge(current.knowledge.knows, incoming.knows),
      secrets: uniqueMerge(current.knowledge.secrets, incoming.secrets),
      misconceptions: uniqueMerge(current.knowledge.misconceptions, incoming.misconceptions),
    };
  }
  return merged;
}

function relationshipLines(profile) {
  return Object.entries(profile.relationshipBehaviour || {}).map(([otherId, rel]) => {
    const bits = [rel.stance, rel.tactics, rel.notes].filter(Boolean);
    return `  - toward ${otherId}: ${bits.join(' | ') || 'unspecified'}`;
  });
}

/**
 * Format a profile (or list of profiles) for inclusion in a writing prompt.
 */
export function formatVoiceProfileForPrompt(profileOrList, options = {}) {
  const list = Array.isArray(profileOrList) ? profileOrList : [profileOrList];
  const blocks = list.filter(Boolean).map(raw => {
    const p = createCharacterVoiceProfile(raw);
    const lines = [
      `Character ${p.name} (${p.characterId})`,
      p.vocabularyAndRegister && `Vocabulary/register: ${p.vocabularyAndRegister}`,
      p.conversationalRhythm && `Rhythm: ${p.conversationalRhythm}`,
      p.sentenceStructure && `Sentence structure: ${p.sentenceStructure}`,
      p.backgroundAndExperience && `Background: ${p.backgroundAndExperience}`,
      p.wants && `Wants: ${p.wants}`,
      p.fears && `Fears: ${p.fears}`,
      p.flaws && `Flaws: ${p.flaws}`,
      p.contradictions && `Contradictions: ${p.contradictions}`,
      p.humourStyle && `Humour: ${p.humourStyle}`,
      p.socialStatusAndConfidence && `Status/confidence: ${p.socialStatusAndConfidence}`,
      p.defaultEmotionalStrategies && `Default emotional strategies: ${p.defaultEmotionalStrategies}`,
      p.behaviourUnderPressure && `Under pressure: ${p.behaviourUnderPressure}`,
      p.arcOverTime && `Arc: ${p.arcOverTime}`,
      p.knowledge.knows.length && `Knows: ${p.knowledge.knows.join('; ')}`,
      p.knowledge.secrets.length && `Secrets: ${p.knowledge.secrets.join('; ')}`,
      p.knowledge.misconceptions.length && `Misconceptions: ${p.knowledge.misconceptions.join('; ')}`,
      p.evadedTopics.length && `Evades: ${p.evadedTopics.join('; ')}`,
    ].filter(Boolean);
    const rel = relationshipLines(p);
    if (rel.length) lines.push('Relationship behaviour:', ...rel);
    return lines.join('\n');
  });
  const header = options.heading || 'Character voice profiles';
  return `${header}:\n${blocks.join('\n\n')}`.trim();
}

function profilesFromInput(input = {}) {
  const raw = input.voiceProfiles || input.profiles || input.characters || [];
  const list = Array.isArray(raw) ? raw : [];
  return list.map(item => {
    if (item && typeof item === 'object' && (item.vocabularyAndRegister || item.wants || item.knowledge || item.characterId)) {
      return createCharacterVoiceProfile(item);
    }
    if (typeof item === 'string') return createCharacterVoiceProfile({ name: item });
    if (item && typeof item === 'object') return createCharacterVoiceProfile(item);
    return null;
  }).filter(Boolean);
}

function profileForSpeaker(profiles, speaker) {
  const key = speakerKey(speaker);
  return profiles.find(p => speakerKey(p.characterId) === key || speakerKey(p.name) === key) || null;
}

/**
 * Motivated dialogue craft guidance. Replaces generic "keep all lines short"
 * instructions with reasons a character would speak.
 */
export function buildDialogueWritingGuidance(input = {}) {
  const profiles = profilesFromInput(input);
  const exceptions = asArray(input.stylisticExceptions);
  const scene = input.scene || (Array.isArray(input.scenes) ? input.scenes[0] : null);
  const lines = [
    'Write dialogue because a character wants something, is trying to influence someone, is reacting to what just happened, or is concealing something.',
    'Give each speaker a distinct want, tactic, and verbal fingerprint drawn from their CharacterVoiceProfile.',
    'Allow longer natural explanations when a character is bargaining, confessing, teaching, or stalling.',
    'Allow short reactions, incomplete thoughts, corrections, qualifications, and interruptions when the beat calls for them.',
    'Use awkward silence, subtext, and indirect answers when saying the thing outright would cost the speaker.',
    'Permit disagreement, callbacks, and meaningful repetition when a line earns a return.',
    'Conversational tangents are welcome when they reveal character and then return to the story.',
    'Prefer physical action over dialogue that merely narrates what the audience can already see.',
    'Do not impose a universal sentence length, a fixed line quota, or a single comic formula.',
    'Do not add filler words, stutters, or verbal tics indiscriminately; use them only when they belong to a specific character under specific pressure.',
    'Keep production limits in view (readable pacing, playable durations) without flattening voice to satisfy them.',
    'Write natural human speech with varied cadence: contractions, interruptions, unfinished thoughts, and real conversational turns.',
    'Do not write robotic telegram lines or colon-note phrasing such as "Mug under the wand, half a count: the gauge tells me."',
    'Put spoken sentences in text/dialogue with a speaker. Never move a spoken line into action or mark it silent.',
  ];
  if (exceptions.length) {
    lines.push(`Honour these stylistic exceptions: ${exceptions.join(', ')}.`);
  }
  if (scene?.summary || scene?.purpose) {
    lines.push(`Scene pressure: ${scene.purpose || scene.summary}`);
  }
  const prompt = [
    'Motivated dialogue guidance',
    ...lines.map(line => `- ${line}`),
    profiles.length ? formatVoiceProfileForPrompt(profiles) : '',
  ].filter(Boolean).join('\n');
  return {
    guidance: lines,
    prompt,
    profiles,
    stylisticExceptions: exceptions,
  };
}

function addIssue(issues, code, severity, message, extra = {}) {
  issues.push({ code, severity, message, sceneId: extra.sceneId ?? null, line: extra.line ?? null, ...extra });
}

function jaccard(a, b) {
  const A = a instanceof Set ? a : new Set(a);
  const B = b instanceof Set ? b : new Set(b);
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  const union = new Set([...A, ...B]).size || 1;
  return inter / union;
}

function stdev(values) {
  if (values.length < 2) return 0;
  const mean = values.reduce((n, v) => n + v, 0) / values.length;
  const variance = values.reduce((n, v) => n + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function visibleCorpus(scenes, upToTurn) {
  const bits = [];
  let spokenSeen = 0;
  for (const scene of scenes) {
    for (const line of scene.lines || []) {
      if (!line) continue;
      if (isActionLine(line)) {
        bits.push(String(line.action || line.text || ''));
        continue;
      }
      const text = String(line.text ?? '').trim();
      if (!text) continue;
      if (spokenSeen >= upToTurn) return bits.join(' \n ').toLowerCase();
      bits.push(text);
      spokenSeen++;
    }
  }
  return bits.join(' \n ').toLowerCase();
}

function phraseIn(haystack, phrase) {
  const needle = String(phrase || '').trim().toLowerCase();
  if (!needle || needle.length < 3) return false;
  if (haystack.includes(needle)) return true;
  const words = contentWords(needle);
  if (words.length < 2) return false;
  const hits = words.filter(word => haystack.includes(word)).length;
  return hits / words.length >= 0.7;
}

/**
 * Detect dialogue anti-patterns. `stylisticExceptions` suppresses flags for
 * intentional callbacks, deadpan delivery, silent comedy, and similar choices.
 */
export function analyzeDialogueQuality(input = {}) {
  const scenes = normalizeScenes(input.scenes || input);
  const profiles = profilesFromInput(input);
  const exceptions = exceptionSet(input.stylisticExceptions);
  const issues = [];
  const spoken = spokenTurns(scenes);
  const silentComedy = hasException(exceptions, 'silent_comedy', 'silent', 'visual_comedy', 'physical_comedy');

  if (silentComedy && spoken.length === 0) {
    return { issues, spokenLines: 0, stylisticExceptions: [...exceptions], silent: true };
  }

  spoken.forEach((row, idx) => {
    const { text, sceneId } = row;
    if (!silentComedy && (FILLER_DIALOGUE.some(re => re.test(text)))) {
      addIssue(issues, 'filler_dialogue', 'warning', `Time-filling dialogue ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }
    if (ACTION_NARRATION.some(re => re.test(text))) {
      addIssue(issues, 'obvious_action_narration', 'warning', `Dialogue narrates a visible action ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }
    if (PLOT_SUMMARY.some(re => re.test(text)) || (wordCount(text) >= 28 && /\b(because|therefore|which means|the reason)\b/i.test(text))) {
      addIssue(issues, 'plot_summary_dialogue', 'warning', `Dialogue summarizes plot instead of participating ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }
    if (EMPTY_URGENCY.some(re => re.test(text))) {
      addIssue(issues, 'empty_urgency', 'warning', `Empty declaration of urgency ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }
    if (MEANINGLESS_EXCLAIM.test(text)) {
      addIssue(issues, 'meaningless_exclamation', 'warning', `Meaningless exclamation ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }

    const prev = spoken[idx - 1];
    if (prev) {
      if (AGREEMENT.test(text) && AGREEMENT.test(prev.text) && !hasException(exceptions, 'deadpan')) {
        addIssue(issues, 'artificial_agreement', 'warning', 'Characters agree without adding information or conflict.', { sceneId, line: idx, turnId: row.turnId });
      }
      const prevQ = QUESTION.test(prev.text);
      const thisQ = QUESTION.test(text);
      if (prevQ && !thisQ) {
        const overlap = contentWords(prev.text).filter(w => contentWords(text).includes(w));
        if (!overlap.length && !SHORT_ANSWER.test(text) && wordCount(text) >= 3) {
          addIssue(issues, 'phantom_question_answer', 'warning', `Question "${prev.text}" is left unanswered.`, { sceneId, line: idx, turnId: row.turnId });
        }
      }
      if (!prevQ && /^(yes|no|yeah|because)\b/i.test(text) && wordCount(text) >= 4 && !AGREEMENT.test(prev.text)) {
        addIssue(issues, 'phantom_question_answer', 'warning', `Line answers a question nobody asked ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
      }
      const prevWords = contentWords(prev.text);
      const nextWords = contentWords(text);
      if (prevWords.length >= 2 && nextWords.length >= 2 && jaccard(prevWords, nextWords) === 0 && !CONNECTIVE.test(text) && !prevQ && !thisQ) {
        addIssue(issues, 'unmotivated_topic_shift', 'warning', `Topic jumps from "${prev.text}" to "${text}" without a dramatic reason.`, { sceneId, line: idx, turnId: row.turnId });
      }
    } else if (/^(yes|no|yeah|because)\b/i.test(text) && wordCount(text) >= 5) {
      addIssue(issues, 'phantom_question_answer', 'warning', `Opening line answers an invented question ("${text}").`, { sceneId, line: idx, turnId: row.turnId });
    }

    if (profiles.length) {
      const speakerProfile = profileForSpeaker(profiles, row.speakerLabel || row.speaker);
      const visible = visibleCorpus(scenes, idx);
      for (const other of profiles) {
        if (speakerProfile && other.characterId === speakerProfile.characterId) continue;
        for (const secret of other.knowledge.secrets) {
          if (!phraseIn(text.toLowerCase(), secret)) continue;
          const speakerKnows = speakerProfile
            ? [...speakerProfile.knowledge.knows, ...speakerProfile.knowledge.secrets, ...speakerProfile.knowledge.misconceptions]
            : [];
          const known = speakerKnows.some(item => phraseIn(secret.toLowerCase(), item) || phraseIn(item.toLowerCase(), secret));
          const shown = phraseIn(visible, secret);
          if (!known && !shown) {
            addIssue(issues, 'knowledge_leak', 'warning', `${row.speakerLabel || row.speaker} refers to "${secret}", which they could not know.`, { sceneId, line: idx, turnId: row.turnId, characterId: speakerProfile?.characterId || row.speaker });
          }
        }
      }
      if (speakerProfile) {
        for (const fact of speakerProfile.knowledge.misconceptions) {
          // Misconceptions are allowed; they are not leaks.
          void fact;
        }
        const restricted = profiles.flatMap(p => p.knowledge.secrets);
        for (const fact of restricted) {
          if (!phraseIn(text.toLowerCase(), fact)) continue;
          const allowed = [...speakerProfile.knowledge.knows, ...speakerProfile.knowledge.secrets].some(item => phraseIn(item.toLowerCase(), fact) || phraseIn(fact.toLowerCase(), item));
          if (!allowed && !phraseIn(visible, fact) && !issues.some(i => i.code === 'knowledge_leak' && i.line === idx && i.message.includes(fact))) {
            addIssue(issues, 'knowledge_leak', 'warning', `${speakerProfile.name} states "${fact}" without having learned it.`, { sceneId, line: idx, turnId: row.turnId, characterId: speakerProfile.characterId });
          }
        }
      }
    }
  });

  if (!silentComedy && spoken.length >= 4) {
    const lengths = spoken.map(row => wordCount(row.text));
    const mean = lengths.reduce((n, v) => n + v, 0) / lengths.length;
    const deviation = stdev(lengths);
    if (!hasException(exceptions, 'deadpan', 'staccato') && deviation <= 0.75 && mean <= 6) {
      addIssue(issues, 'uniform_sentence_length', 'warning', `Spoken lines stay uniformly short (mean ${mean.toFixed(1)} words).`, { line: null });
    } else if (!hasException(exceptions, 'deadpan') && mean > 0 && deviation / mean < 0.12 && spoken.length >= 5) {
      addIssue(issues, 'uniform_sentence_length', 'warning', 'Spoken lines have excessively uniform length.', { line: null });
    }
  }

  if (!silentComedy && spoken.length >= 6) {
    const speakers = spoken.map(row => row.speaker).filter(Boolean);
    const unique = [...new Set(speakers)];
    if (unique.length >= 2 && !hasException(exceptions, 'round_robin', 'mechanical_round_robin')) {
      let matches = 0;
      for (let i = 0; i < speakers.length; i++) {
        if (speakers[i] === unique[i % unique.length]) matches++;
      }
      const cycle = unique.every((name, i) => speakers[i] === name) && speakers.length >= unique.length * 2;
      if (cycle && matches / speakers.length >= 0.9) {
        addIssue(issues, 'mechanical_round_robin', 'warning', `Speakers rotate in a fixed ${unique.join(' → ')} order.`, { line: null });
      }
    }
  }

  if (!silentComedy && spoken.length >= 6) {
    let pairs = 0;
    for (let i = 0; i < spoken.length - 1; i++) {
      if (QUESTION.test(spoken[i].text) && !QUESTION.test(spoken[i + 1].text)) pairs++;
    }
    if (pairs >= 3 && pairs >= Math.floor(spoken.length / 2) - 1) {
      addIssue(issues, 'repetitive_qa', 'warning', 'The exchange is repetitive question-and-answer ping-pong.', { line: null });
    }
  }

  if (spoken.length) {
    const lastScene = scenes[scenes.length - 1];
    const lastSpoken = spoken.filter(row => row.sceneId === lastScene?.id);
    const ending = lastSpoken.slice(-2).map(row => row.text).join(' ');
    if (INSPIRATIONAL_ENDING.some(re => re.test(ending))) {
      addIssue(issues, 'generic_inspirational_ending', 'warning', `Ending uses a generic inspirational beat ("${ending}").`, { sceneId: lastScene?.id, line: spoken.length - 1 });
    }
  }

  const bySpeaker = new Map();
  for (const row of spoken) {
    if (!row.speaker) continue;
    if (!bySpeaker.has(row.speaker)) bySpeaker.set(row.speaker, []);
    bySpeaker.get(row.speaker).push(row.text);
  }
  if (bySpeaker.size >= 2) {
    const signatures = [...bySpeaker.entries()].map(([speaker, lines]) => ({
      speaker,
      avg: lines.reduce((n, t) => n + wordCount(t), 0) / lines.length,
      vocab: new Set(lines.flatMap(t => contentWords(t))),
    }));
    for (let i = 0; i < signatures.length; i++) {
      for (let j = i + 1; j < signatures.length; j++) {
        const a = signatures[i];
        const b = signatures[j];
        if (Math.abs(a.avg - b.avg) < 0.8 && jaccard(a.vocab, b.vocab) > 0.7 && a.vocab.size >= 5) {
          addIssue(issues, 'interchangeable_voice', 'warning', `${a.speaker} and ${b.speaker} are interchangeable from voice alone.`, { line: null });
        }
      }
    }
  }

  const skip = new Set();
  if (hasException(exceptions, 'callback', 'intentional_callback', 'meaningful_repetition', 'repeat_line')) skip.add('filler_dialogue');
  if (silentComedy) {
    skip.add('filler_dialogue');
    skip.add('mechanical_round_robin');
    skip.add('repetitive_qa');
    skip.add('uniform_sentence_length');
  }
  const filtered = issues.filter(issue => !skip.has(issue.code));
  return {
    issues: filtered,
    spokenLines: spoken.length,
    stylisticExceptions: [...exceptions],
    silent: spoken.length === 0,
  };
}

function characterRoster(input, scenes) {
  const profiles = profilesFromInput(input);
  if (profiles.length) return profiles.map(p => ({ characterId: p.characterId, name: p.name }));
  const names = [];
  const seen = new Set();
  const push = (value) => {
    const name = typeof value === 'object' ? (value.name || value.id) : value;
    const key = speakerKey(name);
    if (!key || seen.has(key)) return;
    seen.add(key);
    names.push({ characterId: slugify(name), name: String(name) });
  };
  for (const c of Array.isArray(input.characters) ? input.characters : []) push(c);
  for (const scene of scenes) for (const entry of Array.isArray(scene.cast) ? scene.cast : []) push(entry);
  for (const row of spokenTurns(scenes)) push(row.speakerLabel);
  return names;
}

/**
 * Strip speaker labels while keeping stable turn IDs so a reviewer can guess
 * who spoke from voice alone.
 */
export function buildSpeakerBlindTest(input = {}) {
  const scenes = normalizeScenes(input.scenes || input);
  const characters = characterRoster(input, scenes);
  const spoken = spokenTurns(scenes);
  const answerKey = {};
  const turns = spoken.map(row => {
    const profile = profilesFromInput(input).find(p => speakerKey(p.characterId) === row.speaker || speakerKey(p.name) === row.speaker);
    const characterId = profile?.characterId || characters.find(c => speakerKey(c.name) === row.speaker || speakerKey(c.characterId) === row.speaker)?.characterId || slugify(row.speakerLabel || 'unknown');
    answerKey[row.turnId] = characterId;
    return {
      turnId: row.turnId,
      sceneId: row.sceneId,
      lineIndex: row.index,
      text: row.text,
    };
  });
  const publicBundle = {
    instructions: 'Guess which character spoke each line from voice alone. Use turnId values in your answers. Do not assume round-robin order.',
    characters,
    turns,
  };
  return {
    ...publicBundle,
    publicBundle,
    answerKey,
    turnCount: turns.length,
  };
}

function normalizeGuesses(guesses) {
  if (!guesses) return {};
  if (Array.isArray(guesses)) {
    const out = {};
    for (const row of guesses) {
      if (!row) continue;
      const id = row.turnId || row.id;
      const guess = row.guessedCharacterId || row.characterId || row.guess || row.speaker;
      if (id) out[id] = guess;
    }
    return out;
  }
  if (typeof guesses === 'object') {
    if (Array.isArray(guesses.guesses)) return normalizeGuesses(guesses.guesses);
    return { ...guesses };
  }
  return {};
}

function resolveCharacterId(value, characters) {
  const key = speakerKey(value);
  const hit = (characters || []).find(c => speakerKey(c.characterId) === key || speakerKey(c.name) === key);
  return hit ? hit.characterId : slugify(value || 'unknown');
}

/**
 * Score a speaker-blind evaluation: overall accuracy, per-character
 * discriminability, and a confusion matrix of actual → guessed.
 */
export function scoreSpeakerBlindEvaluation(bundle, guesses, maybeKey) {
  const test = bundle && bundle.answerKey ? bundle : { ...(bundle || {}), answerKey: maybeKey || bundle?.answerKey || {} };
  const characters = test.characters || test.publicBundle?.characters || [];
  const turns = test.turns || test.publicBundle?.turns || [];
  const answerKey = test.answerKey || maybeKey || {};
  const guessMap = normalizeGuesses(guesses);
  const ids = [...new Set([
    ...characters.map(c => c.characterId),
    ...Object.values(answerKey),
    ...Object.values(guessMap).map(v => resolveCharacterId(v, characters)),
  ].filter(Boolean))];
  const confusionMatrix = {};
  for (const actual of ids) {
    confusionMatrix[actual] = {};
    for (const guessed of ids) confusionMatrix[actual][guessed] = 0;
  }
  const perCharacter = {};
  for (const id of ids) perCharacter[id] = { total: 0, correct: 0, discriminability: 0 };
  let correct = 0;
  let total = 0;
  const details = [];
  for (const turn of turns) {
    const actual = answerKey[turn.turnId];
    if (!actual) continue;
    const guessedRaw = guessMap[turn.turnId];
    const guessed = guessedRaw == null || guessedRaw === '' ? '' : resolveCharacterId(guessedRaw, characters);
    total++;
    if (!perCharacter[actual]) perCharacter[actual] = { total: 0, correct: 0, discriminability: 0 };
    perCharacter[actual].total++;
    if (!confusionMatrix[actual]) confusionMatrix[actual] = {};
    if (guessed) confusionMatrix[actual][guessed] = (confusionMatrix[actual][guessed] || 0) + 1;
    const hit = guessed && guessed === actual;
    if (hit) {
      correct++;
      perCharacter[actual].correct++;
    }
    details.push({ turnId: turn.turnId, actual, guessed: guessed || null, correct: Boolean(hit) });
  }
  for (const id of Object.keys(perCharacter)) {
    const row = perCharacter[id];
    row.discriminability = row.total ? row.correct / row.total : 0;
  }
  return {
    accuracy: total ? correct / total : 0,
    correct,
    total,
    perCharacter,
    confusionMatrix,
    details,
  };
}
