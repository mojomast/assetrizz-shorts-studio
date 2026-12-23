// Deterministic, brief-driven mock writer + objective screenplay review/repair for
// the conversational Director release. Everything in this module is pure and
// offline: no network, no model calls. Mock outputs are always labelled
// {mock:true, source:'deterministic-mock'} and never claim to be LLM output.
// See docs/conversation-writing.md for shapes, prompt guidance and limits.

import {
  analyzeDialogueQuality,
  buildDialogueWritingGuidance,
} from './character-voice.mjs';

export {
  analyzeDialogueQuality,
  buildDialogueWritingGuidance,
  createCharacterVoiceProfile,
  mergeVoiceProfile,
  formatVoiceProfileForPrompt,
  buildSpeakerBlindTest,
  scoreSpeakerBlindEvaluation,
  CHARACTER_VOICE_FIELDS,
  DIALOGUE_ANTI_PATTERNS,
} from './character-voice.mjs';

// ---------------------------------------------------------------------------
// Public constants
// ---------------------------------------------------------------------------
export const CREATIVE_TASKS = Object.freeze([
  'brief.interpret', 'concept', 'outline', 'cast', 'visual', 'scene.write',
  'script.review', 'scene.revise', 'scene.breakdown', 'scene.direction',
  'qa.review', 'revision.plan', 'assistant.reply',
]);

export const MOCK_SOURCE = 'deterministic-mock';
export const MOCK_LABEL = 'Deterministic demo writer (mock)';

export const LOCATION_VOCAB = Object.freeze([
  'street', 'restaurant', 'studio', 'cafe', 'park', 'apartment', 'kitchen', 'banquet', 'classroom', 'library',
]);

export const GENRES = Object.freeze([
  'sci-fi', 'mystery', 'comedy', 'drama', 'documentary', 'news', 'talk', 'educational', 'commercial',
]);

export const ASPECT_RATIOS = Object.freeze(['16:9', '9:16', '1:1', '4:3', '21:9']);
export const LIGHTING_VALUES = Object.freeze(['day', 'dusk', 'night']);
export const AUDIENCES = Object.freeze(['kids', 'family', 'general', 'teens']);
export const EDITORIAL_MODES = Object.freeze(['fiction', 'satire', 'factual']);

export const MAX_LINE_CHARS = 240;
export const MAX_CPS = 20;            // hard reading-speed limit (characters / second)
export const TARGET_CPS = 14;         // comfortable generation speed
export const MAX_WPM = 210;
export const MIN_WPM = 60;            // checked for lines of 5 s or longer
export const MIN_LINE_SECONDS = 1;
export const MAX_LINE_SECONDS = 30;
export const MIN_DURATION_SECONDS = 8;
export const MAX_DURATION_SECONDS = 300;
export const MAX_SCENES = 8;
export const MAX_CAST = 8;
export const DURATION_TOLERANCE_SECONDS = 5;
export const DURATION_TOLERANCE_RATIO = 0.15;

export const EMOTIONS = Object.freeze(['neutral', 'warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy']);

// ---------------------------------------------------------------------------
// Prompt guidance (used by the engine / provider for real models; useful docs)
// ---------------------------------------------------------------------------
export const QUALITY_RULES = Object.freeze([
  'Original story and characters; never reuse an existing show\'s names, catchphrases or plots.',
  'Every spoken line: 1-30 seconds, at most 240 characters, and at most 20 characters per second.',
  'Lines of 5 seconds or longer need at least 60 words per minute; all spoken lines stay at or below 210 words per minute.',
  'Mix spoken dialogue with silent/action lines. Give each character a distinct voice, want and flaw.',
  'Outline scene cast names must exist in the cast list; use only allowed stage locations.',
  'Total duration should land within 15% of the target (never less than +/-5 s) and scene targets should sum to the target.',
  'Front-load a clear promise in the first scene, escalate in the middle, and pay off the setup in the final scene.',
  'For news/documentary briefs keep claims generic and fictional unless the user explicitly supplies verified facts; mark factual mode for human review.',
  'Never include voice synthesis; sound design is procedural music/sfx/ambience only.',
  'Scale writing stages to runtime: short pieces stay brief; longer episodes develop premise, motives, arc, scene dialogue and a polish pass.',
  'Detect generic filler, exposition dumps, repeated jokes, echoed lines, identical voices, action-describing dialogue, explained jokes, stock endings and missing payoffs.',
  'Keep silent physical beats as action lines. Never replace authored dialogue with stock filler to satisfy duration.',
  'Characters speak because they want something, are trying to influence someone, are reacting to what just happened, or are concealing something. Do not flatten every line to the same short length, and do not add filler words or stutters indiscriminately.',
]);

export const TASK_GUIDANCE = Object.freeze({
  'brief.interpret': 'Parse the user request into a structured brief {title, genre, blend, tone, audience, durationSeconds, aspectRatio, animation, editorialMode, constraints, themes, keywords, castSize, sceneCount, location, locations, artDirection, logline?, characters, setting, centralEvent, humor, ending, cameraDirections, props}. Detect duration from phrases like "five-minute" (300 s), "ten-minute" (600 s requested), "fifteen-second" (15 s) or "one-minute" (60 s); default to a sensible length. Treat "short"/"shorts" as format, not as 9:16, unless the brief also says vertical, portrait, TikTok or Reels. Preserve explicit constraints, ending/camera directions and do not ask clarifying questions when a sensible default exists.',
  'concept': 'Create an original, producible concept for the brief: {title, logline, premise, genre, tone, audience, themes, setting, locations[{location,set,lighting}], conflict, stakes, resolution, twist?, hook, artDirection, palette, tagline, format{durationSeconds, aspectRatio, sceneCount, castSize, animation, editorialMode}}.',
  'outline': 'Build 1-8 scenes scaled to duration (about one scene per 45 s). Each scene: {id:"scene-N", index, title, location (allowed vocabulary), set (original custom description), lighting, cast (names from the cast list present in the scene), targetSeconds (integers summing to duration), targetLines, purpose, beats[], summary, props[]}. Escalate from setup to payoff.',
  'cast': 'Create distinct characters ({id, name, role, archetype, personality, want, flaw, appearance, voice, color, quirks}). No two characters may share a personality, want or flaw. Roles must fit the genre and format (anchor/reporter for news, host/guest for talk, etc.).',
  'visual': 'Define one coherent visual direction: {artDirection, style, medium, palette{...}, colors[hex], lighting, era, backdropStyle, texture, lineWeight, camera, locationLooks[{location, set, lighting, palette, era}], characterLooks[{characterId, name, outfit, colors}], notes}. Use a valid artDirection id.',
  'scene.write': 'Write one complete scene as {id, index, title, location, lighting, set, cast, targetSeconds, summary, lines[]}. Each line: {speaker (character name or null for action/silent), text (<=240 chars, empty for silent), duration (1-30 s, integers unless needed), action?, emotion?, gesture?, prop?, silent?}. Hit targetSeconds within a second; mix spoken and silent/action beats; keep each line within 20 chars/s and 60-210 wpm; vary speakers and pay off earlier setups. Put camera and stage directions in action with silent:true, never in spoken text. Characters speak because they want something, are trying to influence someone, are reacting to what just happened, or are concealing something. Allow longer natural explanations, short reactions, incomplete thoughts, corrections, interruptions, awkward silence, subtext, indirect answers, disagreement, callbacks, meaningful repetition, and tangents that return to the story. Prefer physical action over narrating visible business. Do not add filler words or stutters indiscriminately.',
  'script.review': 'Review the screenplay deterministically and return {verdict:"accept|revise", issues[{code, severity, sceneId, line, message}], stats{durationSeconds, lines, spokenLines, scenes, avgCps}}. Error issues force "revise". Check empty lines, duplicate lines, unknown speakers/scenes, pacing (cps and wpm), duration tolerance, line count and scene cast mismatches.',
  'scene.revise': 'Revise one scene (or the supplied scenes) according to the note while preserving unaffected material. Return the same shape as scene.write plus revision{note, changes[]}. Shortening/lengthening scales targetSeconds; tone notes change the line bank; action notes change the action ratio.',
  'scene.breakdown': 'Break scenes into production needs: {scenes[{sceneId, title, location, lighting, set, cast[{id,name,role}], castIds, props[{id, kind, label, ownerId?}], resources[]}], characters[], resources[]}. Props use the allowed kinds (cup, table, chair, sign, mic, plant, counter, box, bench, lamp, cake, dishwasher, fridge, carton, tray, bouquet, balloons, podium, clipboard, pot, ladle, bowl, phone, vector).',
  'scene.direction': 'Direct one scene on a 1280x720 stage: {sceneId, lighting, mood, backdrop{description, location, lighting, palette, era, seed}, placements[{actorId, characterId, name, x, y, scale, flip}], props[], camera{openingShot, defaultShot, coverage[], zoom, style}, cameraHints, soundEvents[{at, line, kind, label}], performanceHints{characterId:{emotion, gesture, notes}}, notes[]}. Keep actors inside x 160-1120, y 480-620 with no overlaps.',
  'qa.review': 'Run the deterministic QA gate and return {ok, verdict, issues[], checks[{id, ok, severity, message}], summary, stats}. ok is false only when an error-level check fails.',
  'revision.plan': 'Translate a revision request into a structured plan: {summary, preserveEnding, edits[{type, category, target, params, description}], categories[], affectedScenes[], requiresRebuild[], assistantMessage}. Emit one edit per requested change (funnier, ending, shorten, add/remove character, rename, replace/swap/recast a character, replace scene, character appearance, music/sfx, location/backdrop/lighting, commercial, audience, genre, animation-only, camera zoom, preserve ending, general improve). Character swaps must use character.replace and describe the new look so the rig can be re-resolved. Keep character.name <= 48 chars, character.role <= 60, character.description <= 300, summary <= 240, and intent <= 120.',
  'assistant.reply': 'Write a short, helpful in-app reply to the user message using the project context ({text, reply, intent, suggestions[]}). Explain what exists, what you will change, or how to get started. Never claim to have used a language model for mock replies and never promise actions that were not planned.',
});

// Allowed prop kinds (kept local so this module has no runtime imports).
const PROP_KINDS = Object.freeze([
  'cup', 'table', 'chair', 'sign', 'mic', 'plant', 'counter', 'box', 'bench', 'lamp',
  'cake', 'dishwasher', 'fridge', 'carton', 'tray', 'bouquet', 'balloons', 'podium', 'clipboard', 'pot', 'ladle', 'bowl', 'phone', 'vector',
]);

// ---------------------------------------------------------------------------
// Small deterministic helpers
// ---------------------------------------------------------------------------
export function hashString(text) {
  let h = 2166136261;
  const s = String(text ?? '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function mixSeed(a, b) {
  let h = (a ^ Math.imul((b | 0) + 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
  return h >>> 0;
}

function mulberry32(seed) {
  let a = (seed >>> 0) || 0x1234567;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round1 = v => Math.round(v * 10) / 10;
const round2 = v => Math.round(v * 100) / 100;
const cap = w => (w ? String(w)[0].toUpperCase() + String(w).slice(1) : w);
const charLen = s => Array.from(String(s ?? '')).length;
const wordsOf = s => String(s ?? '').trim().split(/\s+/).filter(Boolean);
const wordCount = s => wordsOf(s).length;
const slugify = (s, fallback = 'item') => {
  const slug = String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  return /^[a-z]/.test(slug) ? slug : `${fallback}-${slug || 'x'}`.slice(0, 32);
};
export function normalizeLineKey(text) {
  return String(text ?? '').normalize('NFKC').toLowerCase().replace(/[\p{P}\s]+/gu, ' ').trim();
}
function pickOne(list, n) { return list[((n % list.length) + list.length) % list.length]; }
function seededShuffle(list, seed) {
  const rng = mulberry32(seed);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function truncateAtWord(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (charLen(s) <= max) return s;
  const cut = Array.from(s).slice(0, max - 1).join('');
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.-]+$/, '')}…`;
}
function readString(...values) {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

// ---------------------------------------------------------------------------
// Brief analysis (shared by every mock task)
// ---------------------------------------------------------------------------
const NUM_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fortyfive: 45, fifty: 50, sixty: 60, ninety: 90,
};

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'on', 'with', 'for', 'about', 'that', 'this', 'these', 'those',
  'is', 'are', 'be', 'been', 'being', 'was', 'were', 'who', 'whom', 'when', 'where', 'while', 'after', 'before',
  'they', 'their', 'them', 'there', 'here', 'must', 'should', 'make', 'makes', 'made', 'create', 'creates', 'write',
  'writes', 'episode', 'short', 'show', 'series', 'please', 'new', 'original', 'into', 'from', 'at', 'by', 'as',
  'it', 'its', 'but', 'not', 'our', 'we', 'you', 'your', 'us', 'me', 'my', 'i', 'he', 'she', 'his', 'her', 'him',
  'will', 'can', 'could', 'would', 'shall', 'may', 'might', 'have', 'has', 'had', 'do', 'does', 'did', 'just',
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'first', 'second', 'third',
  'very', 'really', 'some', 'any', 'something', 'anything', 'everything', 'someone', 'anyone', 'everyone',
  'surprise', 'decide', 'whatever', 'anything', 'else', 'let', 'lets', 'get', 'gets', 'got', 'put', 'puts', 'set',
  'use', 'using', 'featuring', 'starring', 'cast', 'characters', 'character', 'episode', 'video', 'film', 'movie',
  'clip', 'watchable', 'funny', 'comedic', 'comedy', 'sci', 'fi', 'scifi', 'science', 'fiction', 'mystery',
  'drama', 'dramatic', 'documentary', 'news', 'talk', 'educational', 'commercial', 'cartoon', 'animated',
  'animation', 'minute', 'minutes', 'second', 'seconds', 'min', 'sec', 'short', 'long', 'second', 'mins',
  'minute', 'five', 'one', 'three', 'about', 'around', 'roughly', 'approximately', 'keep', 'preserve', 'add',
  'remove', 'change', 'replace', 'rewrite', 'make', 'more', 'less', 'without', 'includes', 'including',
  'called', 'named', 'titled', 'whose', 'which', 'what', 'why', 'how', 'then', 'than', 'also', 'too', 'only',
  'full', 'entire', 'whole', 'like', 'style', 'styled', 'vibe', 'feel', 'tonight', 'today', 'tomorrow',
  'sci', 'fi', 'toon', 'toons', 'animated', 'cartoon', 'cartoons', 'anime', 'minute', 'minutes', 'second', 'seconds',
  'sec', 'secs', 'min', 'mins', 'hr', 'hrs', 'about', 'set', 'setting', 'tone', 'mood', 'please', 'want', 'wanna',
]);

// Words that describe a location or a quality rather than a story subject. They stay usable as
// keywords internally but are skipped when choosing the story's topic noun.
const LOCATION_TOPIC_SKIP = new Set([
  'street', 'restaurant', 'studio', 'cafe', 'park', 'apartment', 'kitchen', 'banquet', 'classroom', 'library',
  'cafeteria', 'canteen', 'bakery', 'bakehouse', 'diner', 'bistro', 'eatery', 'newsroom', 'soundstage', 'harbor',
  'harbour', 'school', 'college', 'university', 'office', 'hospital', 'beach', 'garden', 'woods', 'forest', 'home',
  'house', 'flat', 'room', 'hall', 'ballroom', 'venue', 'downtown', 'alley', 'station', 'spaceship', 'starship',
]);
const ADJECTIVE_TOPIC_SKIP = new Set([
  'lost', 'stolen', 'missing', 'shy', 'funny', 'chaotic', 'rare', 'dusty', 'old', 'young', 'last', 'first', 'new',
  'big', 'small', 'good', 'bad', 'happy', 'sad', 'dark', 'bright', 'little', 'tiny', 'huge', 'crazy', 'silly', 'weird',
  'strange', 'secret', 'mysterious', 'haunted', 'magic', 'magical', 'final', 'hidden', 'forbidden', 'ancient', 'future',
  'futuristic', 'retired', 'late', 'night', 'silent', 'quiet', 'loud', 'angry', 'lonely', 'brave', 'clever', 'grumpy',
  'cheerful', 'nervous', 'ambitious', 'sarcastic', 'kind', 'mean', 'nice', 'sweet', 'short', 'long', 'elderly', 'former',
  'famous', 'fictional', 'original', 'second', 'third', 'next', 'whole', 'only', 'simple', 'smalltown', 'meeting', 'goes',
]);

const SHORT_WORD_NUM = (() => {
  const out = { ...NUM_WORDS };
  out['twentyfive'] = 25; out['thirtyfive'] = 35; out['fortyfive'] = 45;
  return out;
})();

const GENRE_RULES = [
  { genre: 'commercial', pattern: /\b(commercial|advert(?:isement|ising)?|ad|ads|promo(?:tion)?|product launch|brand film|jingle|sponsor(?:ed|ship)?|for sale|discount|limited time offer)\b/i },
  { genre: 'news', pattern: /\b(news(?:cast|room|desk|bulletin)?|anchors?|anchored|headlines?|breaking story|reporter|press (?:conference|briefing)|journalis[mt])\b/i },
  { genre: 'documentary', pattern: /\b(documentar(?:y|ies)|docu-?|true story|wildlife|nature film|field report|oral history)\b/i },
  { genre: 'educational', pattern: /\b(educational|explainer|lesson|tutorial|how[- ]to|teaching|teacher|learn about|science show|instructional|for (?:kids|students) to learn)\b/i },
  { genre: 'talk', pattern: /\b(talk show|chat show|late[- ]night|interview show|panel show|fireside chat|podcast|host|guest|interview)\b/i },
  { genre: 'mystery', pattern: /\b(mystery|mysteries|detective|whodunnit|who-dunnit|sleuth|missing (?:book|file|artifact|painting|jewel|key|letter|manuscript)|stolen|locked room|disappear(?:ed|ance)|clues?|private eye|investigat(?:or|ion|ing|es|e))\b/i },
  { genre: 'sci-fi', pattern: /\b(sci-?fi|science fiction|spaceship|space station|spacecraft|space|robot|android|aliens?|galaxy|galactic|planet|moon|mars|martian|astronauts?|interstellar|orbit(?:al)?|starship|time travel|futuristic|cyber|hologram|cosmic|rocket|starfighter)\b/i },
  { genre: 'comedy', pattern: /\b(comedy|comedic|sitcom|hilarious|jokes?|slapstick|parody|spoof|farce|rom-?com|screwball|cartoon|toon|muppets?)\b/i },
  { genre: 'drama', pattern: /\b(drama|dramatic|emotional|heartfelt|tearjerker|tragic|serious|family conflict|relationship|coming of age)\b/i },
];

const GENRE_TONE = {
  'sci-fi': 'playful-awe', mystery: 'suspenseful', comedy: 'witty', drama: 'earnest', documentary: 'reflective',
  news: 'urgent', talk: 'warm', educational: 'encouraging', commercial: 'upbeat',
};
const GENRE_DEFAULT_DURATION = {
  'sci-fi': 120, mystery: 120, comedy: 120, drama: 120, documentary: 180, news: 60, talk: 180, educational: 90, commercial: 30,
};
const GENRE_THEME = {
  'sci-fi': 'ingenuity', mystery: 'secrets', comedy: 'friendship', drama: 'second chances', documentary: 'memory',
  news: 'accountability', talk: 'ambition', educational: 'curiosity', commercial: 'delight',
};
const GENRE_ART = {
  'sci-fi': 'science-fiction', mystery: 'noir', comedy: 'illustrated-sitcom', drama: 'cinematic-drama',
  documentary: 'documentary', news: 'retro-1990s-tv', talk: 'retro-1990s-tv', educational: 'educational', commercial: 'minimal-vector',
};
const GENRE_PALETTE = {
  'sci-fi': { name: 'Neon Orbit', background: '#071226', primary: '#4ff3ff', accent: '#c084fc', secondary: '#1e3a5f', highlight: '#ffd166', ink: '#e8fbff' },
  mystery: { name: 'Lamplit Noir', background: '#12100f', primary: '#e0a458', accent: '#b23a48', secondary: '#2b2d42', highlight: '#f4e3c1', ink: '#f5efe6' },
  comedy: { name: 'Sunny Sitcom', background: '#fff3d6', primary: '#ff7a59', accent: '#2ec4b6', secondary: '#3d5a80', highlight: '#ffd23f', ink: '#1d2b36' },
  drama: { name: 'Dusk Cinema', background: '#1b1a2a', primary: '#e8a87c', accent: '#6b7fd7', secondary: '#3a3a5c', highlight: '#f7d9c4', ink: '#f3eef5' },
  documentary: { name: 'Field Paper', background: '#f3ecd9', primary: '#8a6d3b', accent: '#2d4a5a', secondary: '#c9b48a', highlight: '#8a2d2d', ink: '#1e1b16' },
  news: { name: 'Newsroom Red', background: '#0d1b2a', primary: '#e63946', accent: '#4cc9f0', secondary: '#1b3a5c', highlight: '#ffd166', ink: '#f1faee' },
  talk: { name: 'Late Night Plum', background: '#1a1026', primary: '#ffb703', accent: '#8ecae6', secondary: '#3c1a5b', highlight: '#fb8500', ink: '#fff7e6' },
  educational: { name: 'Bright Chalk', background: '#0f2a3d', primary: '#ffd166', accent: '#06d6a0', secondary: '#1d4e6b', highlight: '#ef476f', ink: '#f7fff7' },
  commercial: { name: 'Pop Promo', background: '#fff8f0', primary: '#ff5d8f', accent: '#00bbf9', secondary: '#3a86ff', highlight: '#fee440', ink: '#171738' },
};
const GENRE_EMBLEMS = {
  'sci-fi': ['Orbit', 'Protocol', 'Parallax', 'Signal', 'Module', 'Vector'],
  mystery: ['Alibi', 'Ledger', 'Cipher', 'Witness', 'Footprint', 'Keyhole'],
  comedy: ['Mix-Up', 'Dilemma', 'Detour', 'Plot Twist', 'Escapade', 'Muddle'],
  drama: ['Crossroads', 'Homecoming', 'Promise', 'Reckoning', 'Harbor', 'Threshold'],
  documentary: ['Field Notes', 'Record', 'Portrait', 'Chapter', 'Testimony', 'Archive'],
  news: ['Bulletin', 'Evening Report', 'Update', 'Headline', 'Briefing', 'Dispatch'],
  talk: ['Late Conversation', 'Open Chair', 'After Hours', 'Round Table', 'Fireside', 'Spotlight'],
  educational: ['Quick Lesson', 'Bright Idea', 'Explained', 'Lab Notes', 'Mini Class', 'Big Question'],
  commercial: ['Big Save', 'Fresh Idea', 'New Look', 'Weekend Deal', 'Spotlight', 'Launch'],
};
const GENRE_FALLBACK_TOPICS = {
  'sci-fi': ['gravity', 'the warp drive', 'the oxygen alarm', 'the captain\'s chair'],
  mystery: ['the missing key', 'the locked archive', 'the torn alibi', 'the last witness'],
  comedy: ['the surprise party', 'the wrong envelope', 'the borrowed van', 'the neighborhood watch'],
  drama: ['the family house', 'the unpaid bill', 'the second chance', 'the long apology'],
  documentary: ['the old harbor', 'the last workshop', 'the changing season', 'the river'],
  news: ['the city budget', 'the morning update', 'the latest figures', 'the weather front'],
  talk: ['the new project', 'the long career', 'the favorite mistake', 'the next big thing'],
  educational: ['photosynthesis', 'the water cycle', 'the printing press', 'fractions'],
  commercial: ['the new gadget', 'fresh coffee', 'the weekend sale', 'free delivery'],
};

const THEME_WORDS = [
  [/trust|honest|truth|promise|lie\b/i, 'trust'], [/friend|friendship|loyal/i, 'friendship'],
  [/family|sister|brother|mother|father|parent|sibling/i, 'family'], [/ambition|dream|career|work|win|prize|competition/i, 'ambition'],
  [/second chance|forgive|mistake|apolog/i, 'second chances'], [/secret|mystery|hidden|missing|stolen|clue/i, 'secrets'],
  [/community|neighbo|together|town|village|crowd/i, 'community'], [/courage|brave|fear|risk/i, 'courage'],
  [/learn|curious|question|discover|science|explain/i, 'curiosity'], [/home|belong|family|place/i, 'belonging'],
];

function parseDurationSeconds(text, genre) {
  const s = String(text ?? '');
  const tryNum = (raw) => {
    const cleaned = String(raw).toLowerCase().replace(/-/g, '');
    if (/^\d+(\.\d+)?$/.test(cleaned)) return Number(cleaned);
    return SHORT_WORD_NUM[cleaned] ?? null;
  };
  if (/\bhalf[- ](?:a\s+)?minute\b/i.test(s)) return 30;
  if (/\bquarter[- ](?:of a\s+|a\s+)?minute\b/i.test(s)) return 15;
  if (/\bhalf[- ](?:a\s+)?hour\b/i.test(s)) return 300;
  let m = s.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|forty-five|fifty|sixty|ninety)[\s-]*(minutes?|mins?|m)\b/i);
  if (m) { const n = tryNum(m[1]); if (n != null) return Math.round(n * 60); }
  m = s.match(/(\d+(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|forty-five|fifty|sixty|ninety)[\s-]*(seconds?|secs?|s)\b/i);
  if (m) { const n = tryNum(m[1]); if (n != null) return Math.round(n); }
  return null;
}

function detectAspect(text, explicit) {
  if (explicit && ASPECT_RATIOS.includes(explicit)) return explicit;
  const s = String(text ?? '');
  if (/\b(vertical|9:16|portrait|tiktok|reels?)\b/i.test(s)) return '9:16';
  if (/\b(square|1:1)\b/i.test(s)) return '1:1';
  if (/\b(4:3|classic tv)\b/i.test(s)) return '4:3';
  if (/\b(21:9|widescreen|cinemascope|anamorphic)\b/i.test(s)) return '21:9';
  return '16:9';
}

function detectGenre(text) {
  const s = String(text ?? '');
  const matched = [];
  for (const rule of GENRE_RULES) {
    const m = rule.pattern.exec(s);
    if (m) matched.push({ genre: rule.genre, at: m.index });
  }
  if (!matched.length) return { genre: '', blend: [] };
  // Primary follows the rule order (commercial, news, documentary, educational, talk, mystery, sci-fi, comedy, drama);
  // the blend preserves the order the user mentioned them.
  const byText = [...matched].sort((a, b) => a.at - b.at).map(x => x.genre);
  return { genre: matched[0].genre, blend: byText };
}

function normalizeGenreValue(raw) {
  const s = String(raw ?? '').toLowerCase().trim();
  if (!s) return '';
  if (/sci[\s-]?fi|science fiction/.test(s)) return 'sci-fi';
  if (/documentar|docu/.test(s)) return 'documentary';
  if (/educational|explainer|lesson/.test(s)) return 'educational';
  if (/commercial|advert|promo/.test(s)) return 'commercial';
  if (/talk|chat show|interview/.test(s)) return 'talk';
  if (/comedy|sitcom|funny/.test(s)) return 'comedy';
  if (/mystery|detective|whodunnit/.test(s)) return 'mystery';
  if (/news|bulletin|anchor/.test(s)) return 'news';
  if (/drama|dramatic/.test(s)) return 'drama';
  return '';
}

function detectAudience(text, explicit) {
  if (AUDIENCES.includes(explicit)) return explicit;
  const s = String(text ?? '');
  if (/\b(kids?|children|child|toddlers?|preschool|for (?:my |the )?(?:kids|children)|young audience|all ages|family friendly|family-friendly)\b/i.test(s)) {
    return /\bfamily\b/i.test(s) && !/\bkids?|children|toddlers?|preschool\b/i.test(s) ? 'family' : 'kids';
  }
  if (/\bteens?|teenagers?|young adults?|high school|middle school\b/i.test(s)) return 'teens';
  if (/\bfamily\b/i.test(s)) return 'family';
  return 'general';
}

function extractExplicitNames(text) {
  const names = [];
  const add = raw => {
    const name = cap(String(raw ?? '').trim());
    if (!/^[A-Z][a-z]{2,14}$/.test(name)) return;
    if (STOPWORDS.has(name.toLowerCase())) return;
    if (LOCATION_VOCAB.includes(name.toLowerCase())) return;
    if (!names.includes(name)) names.push(name);
  };
  const s = String(text ?? '');
  const lead = s.match(/\b(?:starring|featuring|hosted by|anchored by|narrated by|characters?|cast)\s*:?\s*([A-Z][a-z]{2,14}(?:\s*(?:,|and|&)\s*[A-Z][a-z]{2,14}){0,7})/);
  if (lead) for (const part of lead[1].split(/\s*(?:,|and|&)\s*/)) add(part);
  const named = /(?:named|called)\s+([A-Z][a-z]{2,14})/g;
  let m;
  while ((m = named.exec(s)) && names.length < 8) add(m[1]);
  return names;
}

function extractWords(text) {
  const out = [];
  const seen = new Set();
  const tokens = [];
  for (const raw of String(text ?? '').replace(/[’']/g, '').split(/[^A-Za-z0-9-]+/)) {
    const parts = raw.split('-').filter(Boolean);
    // Treat "five-minute" / "sci-fi" as separate words so duration and genre words never become topics.
    for (const part of parts) tokens.push(part);
  }
  for (const raw of tokens) {
    const w = raw.toLowerCase();
    if (w.length < 3 || /^\d+$/.test(w) || STOPWORDS.has(w) || NUM_WORDS[w]) continue;
    if (!/^[a-z][a-z]*$/.test(w)) continue;
    if (seen.has(w)) continue;
    seen.add(w); out.push(w);
    if (out.length >= 8) break;
  }
  return out;
}

function detectLocationMentions(text) {
  const s = String(text ?? '');
  const rules = [
    ['street', /\b(street|alley|sidewalk|downtown|avenue|crosswalk|city block)\b/i],
    ['restaurant', /\b(restaurant|diner|bistro|waiter|eatery|pizzeria|dining room)\b/i],
    ['kitchen', /\b(kitchen|chef|cook(?:ing)?|soup|stew|galley|cafeteria|canteen|mess hall)\b/i],
    ['cafe', /\b(caf[eé]|coffee shop|coffeehouse|barista|espresso|bakery|bakehouse)\b/i],
    ['library', /\b(library|archive|bookshelves?|librarian|museum|records room|study)\b/i],
    ['classroom', /\b(classroom|school|lesson|teacher|students?|lecture|university|college)\b/i],
    ['park', /\b(park|garden|pond|playground|woods|forest|outdoors?|harbor|beach)\b/i],
    ['apartment', /\b(apartment|roommate|flat|living room|bedroom|dorm|house|home|hospital|interrogation room)\b/i],
    ['banquet', /\b(banquet|wedding|gala|reception|ballroom|award ceremony|party hall)\b/i],
    ['studio', /\b(studio|broadcast|soundstage|television set|control room|spaceship|space station|starship|bridge|moon base|laboratory|lab\b|courtroom|press room)\b/i],
  ];
  const found = [];
  for (const [loc, re] of rules) {
    const m = re.exec(s);
    if (m) found.push({ loc, at: m.index });
  }
  return found.sort((a, b) => a.at - b.at).map(x => x.loc);
}

const GENRE_DEFAULT_LOCATIONS = {
  'sci-fi': ['studio', 'library', 'apartment', 'classroom'],
  mystery: ['library', 'street', 'apartment', 'restaurant'],
  comedy: ['cafe', 'apartment', 'street', 'park'],
  drama: ['apartment', 'kitchen', 'cafe', 'park'],
  documentary: ['park', 'library', 'street', 'classroom'],
  news: ['studio', 'street', 'classroom'],
  talk: ['studio', 'apartment'],
  educational: ['classroom', 'library', 'studio'],
  commercial: ['cafe', 'street', 'kitchen', 'restaurant'],
};

export function sceneCountForDuration(durationSeconds) {
  return clamp(Math.ceil(Number(durationSeconds || 0) / 45), 1, MAX_SCENES);
}

export function writingStagesForDuration(durationSeconds) {
  const seconds = Number(durationSeconds) || 60;
  const stages = ['brief.interpret'];
  if (seconds > 15) stages.push('concept');
  if (seconds > 30) stages.push('cast');
  if (seconds > 60) stages.push('outline');
  stages.push('scene.write');
  if (seconds > 30) stages.push('script.review');
  if (seconds >= 120) stages.push('polish');
  return {
    durationSeconds: seconds,
    stages,
    sceneCount: sceneCountForDuration(Math.min(seconds, MAX_DURATION_SECONDS)),
    polish: seconds >= 120,
    silentBeats: true,
  };
}

function defaultCastSize(genre, durationSeconds) {
  if (genre === 'commercial') return 3;
  if (genre === 'news') return 2;
  if (genre === 'documentary') return 2;
  if (genre === 'talk') return 3;
  if (genre === 'educational') return 2;
  if (durationSeconds >= 240) return 4;
  if (durationSeconds >= 150) return 3;
  if (durationSeconds >= 60) return 3;
  return 2;
}

function detectCount(text, explicit, key) {
  if (Number.isInteger(explicit)) return clamp(explicit, 1, key === 'cast' ? MAX_CAST : MAX_SCENES);
  const s = String(text ?? '');
  if (key === 'cast') {
    const m = s.match(/\b(one|two|three|four|five|six|seven|eight|\d)\s+(?:\w+\s+){0,2}(?:characters?|people|friends|presenters?|hosts?|guests?|detectives?|scientists?|astronauts?|robots?|students?|coworkers?|roommates?|siblings?|reporters?|experts?|panelists?|contestants?|customers?|siblings?|crew|pirates?|chefs?|doctors?|teachers?|lawyers?|wizards?|witches|monsters?|aliens?|soldiers?|officers?|pilots?|waiters?|waitresses?|librarians?|drivers?)\b/i);
    if (m) { const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM_WORDS[m[1].toLowerCase()]; if (n) return clamp(n, 1, MAX_CAST); }
  }
  return null;
}

// Generic story-role nouns used to build a cast that matches the brief (e.g.
// "two astronauts ... a real estate agent" -> three roles, not two).
function detectRoleHints(rawText) {
  const raw = String(rawText ?? '');
  const patterns = [
    [/\b(real estate agents?|estate agents?|realtors?)\b/i, 'real estate agent'],
    [/\b(pizza delivery (?:drivers?|persons?|guys?|girls?)|delivery drivers?|couriers?)\b/i, 'delivery driver'],
    [/\b(amateur detectives?|private (?:eyes?|investigators?)|detectives?|investigators?)\b/i, 'detective'],
    [/\b(librarians?|archivists?)\b/i, 'librarian'],
    [/\b(astronauts?|cosmonauts?|space travellers?)\b/i, 'astronaut'],
    [/\b(aliens?|extraterrestrials?|visitors? from space)\b/i, 'alien visitor'],
    [/\b(ship'?s? captains?|captains?|commanders?)\b/i, 'captain'],
    [/\b(robots?|androids?|droids?)\b/i, 'robot'],
    [/\b(doctors?|physicians?|surgeons?)\b/i, 'doctor'],
    [/\b(professors?|teachers?|tutors?)\b/i, 'teacher'],
    [/\b(chefs?|cooks?|bakers?)\b/i, 'chef'],
    [/\b(baristas?|waiters?|waitresses?|servers?)\b/i, 'server'],
    [/\b(taxi drivers?|bus drivers?|truck drivers?|drivers?|pilots?)\b/i, 'driver'],
    [/\b(wizards?|witches?|witch)\b/i, 'wizard'],
    [/\b(vampires?|werewolves?|werewolf|monsters?|ghosts?)\b/i, 'monster'],
    [/\b(agents?|salesmen?|salespersons?|brokers?|lobbyists?)\b/i, 'agent'],
    [/\b(narrators?|hosts?|anchors?|presenters?|announcers?)\b/i, 'host'],
  ];
  const out = [];
  for (const [re, role] of patterns) {
    const m = raw.match(re);
    if (!m) continue;
    // Do not double-count a generic word (agent/host/driver) inside a more specific phrase already captured.
    const hit = m[0].toLowerCase();
    if (out.some(existing => existing.includes(hit) || hit.includes(existing))) continue;
    if (!out.includes(role)) out.push(role);
  }
  return out;
}

/**
 * Analyze a free-text brief into the structured brief used by every mock task.
 * Deterministic for the same raw text + options.
 */
export function analyzeCreativeBrief(rawText, options = {}) {
  const raw = String(rawText ?? '').trim();
  const structured = options.structured && typeof options.structured === 'object' ? options.structured : {};
  const hash = hashString(raw || 'studio-empty-brief');
  const rng = mulberry32(hash);

  const detectedGenre = detectGenre(raw);
  const genre = normalizeGenreValue(structured.genre) || detectedGenre.genre || pickOne(['drama', 'comedy', 'mystery'], hash);
  const blend = detectedGenre.genre ? detectedGenre.blend : [genre];
  if (!blend.includes(genre)) blend.unshift(genre);

  const parsedDuration = parseDurationSeconds(raw, genre);
  const explicitDuration = Number(structured.durationSeconds);
  const durationSeconds = clamp(
    Number.isFinite(explicitDuration) && explicitDuration > 0 ? Math.round(explicitDuration)
      : parsedDuration != null ? parsedDuration : GENRE_DEFAULT_DURATION[genre] ?? 120,
    MIN_DURATION_SECONDS, MAX_DURATION_SECONDS,
  );
  const aspectRatio = detectAspect(raw, structured.aspectRatio);
  const audience = detectAudience(raw, structured.audience);
  const animationRequested = /\b(cartoon|animated|animation|toon|anime|puppet|muppet|drawing|illustrated)\b/i.test(raw) || structured.animation === true;
  const animationOnly = /\b(animation[- ]only|animated only|cartoon only|only (?:the )?animation|puppet only)\b/i.test(raw) || structured.animationOnly === true;
  const animation = animationRequested || animationOnly || audience === 'kids';

  const rawKeywords = extractWords(raw);
  const withoutPlacesOrQualities = rawKeywords.filter(w => !LOCATION_TOPIC_SKIP.has(w) && !ADJECTIVE_TOPIC_SKIP.has(w));
  const keywords = withoutPlacesOrQualities.length ? withoutPlacesOrQualities : (structured.keywords?.length ? structured.keywords : []);
  const explicitNames = extractExplicitNames(raw);
  const explicitCount = detectCount(raw, options.castSize ?? structured.castSize, 'cast');
  const roleHints = detectRoleHints(raw);
  const countMatch = raw.match(/\b(?:one|two|three|four|five|six|seven|eight|\d)\s+(?:\w+\s+){0,2}(characters?|people|friends|presenters?|hosts?|guests?|detectives?|scientists?|astronauts?|robots?|students?|coworkers?|roommates?|siblings?|reporters?|experts?|panelists?|contestants?|customers?|crew|pirates?|chefs?|doctors?|teachers?|lawyers?|wizards?|witches|monsters?|aliens?|soldiers?|officers?|pilots?|waiters?|waitresses?|librarians?|drivers?)\b/i);
  const countedNoun = countMatch ? countMatch[1].toLowerCase().replace(/s$/, '') : '';
  const genericCountNouns = new Set(['character', 'person', 'people', 'friend', 'presenter', 'host', 'guest', 'expert', 'panelist', 'contestant', 'customer', 'crew']);
  // When the brief names a role with its explicit count (e.g. "two astronauts")
  // plus additional distinct roles (e.g. "a real estate agent"), add the extras.
  let roleSlots = roleHints.length ? [...roleHints] : [];
  if (explicitCount != null && roleHints.length && countedNoun && !genericCountNouns.has(countedNoun)) {
    const countedRole = roleHints.find(role => role.split(' ').some(part => part.replace(/s$/, '').startsWith(countedNoun) || countedNoun.startsWith(part.replace(/s$/, '')))) || roleHints[0];
    const extras = roleHints.filter(role => role !== countedRole);
    roleSlots = [...Array(Math.max(1, explicitCount)).fill(countedRole), ...extras];
    if (roleSlots.length > MAX_CAST) roleSlots = roleSlots.slice(0, MAX_CAST);
  }
  const castSize = clamp(
    explicitCount != null
      ? (roleSlots.length > explicitCount ? roleSlots.length : explicitCount)
      : Math.max(explicitNames.length, defaultCastSize(genre, durationSeconds), roleSlots.length),
    1, MAX_CAST,
  );
  const sceneCount = detectCount(raw, options.sceneCount ?? structured.sceneCount, 'scene') || sceneCountForDuration(durationSeconds);

  const themes = [...new Set(THEME_WORDS.filter(([re]) => re.test(raw)).map(([, t]) => t))];
  for (const t of Array.isArray(structured.themes) ? structured.themes : []) if (typeof t === 'string' && t.trim() && !themes.includes(t.trim())) themes.push(t.trim());
  if (!themes.length) themes.push(GENRE_THEME[genre] || 'trust');

  const mentions = detectLocationMentions(raw);
  const defaults = GENRE_DEFAULT_LOCATIONS[genre] || ['studio', 'street', 'cafe'];
  const locations = [...new Set([...mentions, ...defaults])].slice(0, 6);
  const primary = locations[0] || 'studio';
  if (!locations.includes(primary)) locations.unshift(primary);
  // Guarantee at least two distinct locations when more than one scene is planned.
  if (sceneCount > 1 && locations.length < 2) locations.push(defaults.find(l => l !== primary) || (primary === 'studio' ? 'street' : 'studio'));

  const constraints = [];
  if (animationOnly) constraints.push('animation-only');
  else if (animationRequested) constraints.push('animated');
  if (/\b(silent|no dialogue|without dialogue|mime|pantomime)\b/i.test(raw)) constraints.push('no-dialogue');
  if (audience === 'kids') constraints.push('kid-friendly');
  if (/\b(no music|without music)\b/i.test(raw)) constraints.push('no-music');
  if (/\b(mockumentary|documentary style)\b/i.test(raw)) constraints.push('mockumentary');
  if (/\b(black and white|black-and-white|monochrome)\b/i.test(raw)) constraints.push('monochrome');
  for (const c of Array.isArray(structured.constraints) ? structured.constraints : []) if (typeof c === 'string' && c.trim() && !constraints.includes(c.trim())) constraints.push(c.trim());

  const editorialMode = EDITORIAL_MODES.includes(structured.editorialMode) ? structured.editorialMode
    : (/\b(factual|true report|real news|real events|verified sources)\b/i.test(raw) ? 'factual' : 'fiction');
  const autonomy = structured.autonomy || (/\b(surprise me|you decide|just make it|anything|whatever|your call|up to you)\b/i.test(raw) ? 'high' : 'high');

  const tone = typeof structured.tone === 'string' && structured.tone.trim() ? structured.tone.trim()
    : (blend.includes('comedy') && genre !== 'comedy' ? 'witty' : GENRE_TONE[genre] || 'warm');
  const artDirection = animation ? 'cartoon' : GENRE_ART[genre] || 'default';
  const topics = keywords.length ? keywords : GENRE_FALLBACK_TOPICS[genre].map(t => t.replace(/^the\s+/i, '').split(/\s+/).find(w => !ADJECTIVE_TOPIC_SKIP.has(w.toLowerCase())) || t.replace(/^the\s+/i, '').split(/\s+/)[0]);
  const emblem = pickOne(GENRE_EMBLEMS[genre] || GENRE_EMBLEMS.comedy, hash >>> 3);
  const titleRaw = (() => {
    const A = cap(keywords[0] || ''); const B = cap(keywords[1] || '');
    if (typeof structured.title === 'string' && structured.title.trim()) return structured.title.trim();
    if (typeof options.title === 'string' && options.title.trim()) return options.title.trim();
    const shortEmblem = emblem.split(' ')[0];
    if (keywords.length >= 2) return pickOne([`${A} ${B}`, `${A} ${shortEmblem}`, `The ${A} ${shortEmblem}`, `${A} & ${B}`], hash >>> 5);
    if (keywords.length === 1) return `${A} ${shortEmblem}`;
    return `The ${emblem} ${pickOne((GENRE_FALLBACK_TOPICS[genre] || ['story']).map(t => cap(t.replace(/^the\s+/i, '').split(/\s+/).pop())), hash >>> 5)}`;
  })();
  const title = truncateAtWord(titleRaw, 58);

  return {
    raw, hash, title, genre, blend, tone, audience, durationSeconds, aspectRatio, animation, animationOnly,
    roleHints, roleSlots,
    animationStyle: animation ? (audience === 'kids' ? 'bright storybook cartoon' : 'expressive 2D cartoon') : 'cut-out animated short',
    editorialMode, constraints, themes: themes.slice(0, 5), keywords, topics, castSize, sceneCount,
    primaryLocation: primary, locations, artDirection, explicitNames, emblem, autonomy,
    language: typeof structured.language === 'string' ? structured.language : 'en',
  };
}

// Accepts many shapes the engine may pass: string, {raw, structured}, structured brief, or the
// full mock brief.interpret output.
function briefInputText(input, ctx) {
  const sources = [input, ctx].filter(Boolean);
  for (const src of sources) {
    if (typeof src === 'string') return src;
    if (typeof src !== 'object') continue;
    const direct = readString(src.raw, src.prompt, src.message, src.text, src.request, src.instruction, src.note);
    if (direct) return direct;
    for (const key of ['brief', 'request', 'task', 'input']) {
      const v = src[key];
      if (typeof v === 'string' && v.trim()) return v.trim();
      if (v && typeof v === 'object') {
        const nested = readString(v.raw, v.prompt, v.message, v.text, v.request);
        if (nested) return nested;
      }
    }
  }
  return '';
}

function briefStructured(input, ctx) {
  for (const src of [input, ctx]) {
    if (!src || typeof src !== 'object') continue;
    for (const cand of [src.brief, src.structured, src.briefStructured]) {
      if (cand && typeof cand === 'object' && !Array.isArray(cand)) {
        const inner = cand.structured && typeof cand.structured === 'object' ? cand.structured : cand;
        if (['genre', 'tone', 'audience', 'durationSeconds', 'aspectRatio', 'editorialMode', 'constraints', 'themes', 'animation', 'castSize', 'sceneCount', 'title'].some(k => inner[k] !== undefined)) return inner;
      }
    }
  }
  return {};
}

// ---------------------------------------------------------------------------
// Locations / original set descriptions
// ---------------------------------------------------------------------------
const BASE_SETS = {
  default: {
    street: [
      'a rain-slick corner with a flickering streetlamp and a shuttered newsstand',
      'a narrow side street where every shop window holds a different reflection',
      'a busy crosswalk beside a crooked clock tower and a row of parked bicycles',
    ],
    restaurant: [
      'a corner bistro with checked tablecloths and a chalkboard menu by the door',
      'a long diner with red booths, a brass espresso machine and a slowly turning ceiling fan',
      'a quiet trattoria with candle stubs in bottles and a view of the pass',
    ],
    studio: [
      'a compact broadcast studio with a curved desk, two cameras and a glowing ON AIR sign',
      'a soundstage lined with cable coils, softboxes and a hand-painted city skyline flat',
      'a control room of blinking monitors and a wide glass window onto the set',
    ],
    cafe: [
      'a sunlit coffee shop with a copper counter, mismatched mugs and a chalk-drawn specials board',
      'a tiny corner cafe with window benches, a hissing steam wand and shelves of borrowed paperbacks',
      'a late-night cafe with amber lamps, a glass pastry case and rain tracing the window',
    ],
    park: [
      'a leafy park with a duck pond, a warped wooden bench and a path of cracked flagstones',
      'a neighbourhood green with an old bandstand, drifting blossom and a hot-dog cart',
      'a riverside park where joggers pass a noticeboard covered in faded flyers',
    ],
    apartment: [
      'a cramped apartment with a sagging couch, a wall of mismatched frames and takeaway boxes on the table',
      'a small walk-up living room with a rattling radiator, a long window and one heroic houseplant',
      'a student flat where a futon, a stack of books and a tangle of charging cables share the floor',
    ],
    kitchen: [
      'a steamy kitchen with hanging copper pans, a flour-dusted counter and a stockpot bubbling on the range',
      'a compact home kitchen with a yellow fridge, recipe cards on the cupboard doors and a wobbly stool',
      'a restaurant line kitchen with a blazing pass, tickets clipped in a row and steel counters polished bright',
    ],
    banquet: [
      'a banquet hall with round tables, a crooning string trio and a three-tier cake under a spotlight',
      'a hotel ballroom with swagged curtains, name cards and a dance floor waiting for its first song',
      'a garden reception with paper lanterns, long trestle tables and folding chairs set slightly crooked',
    ],
    classroom: [
      'a sunny classroom with a green chalkboard, pinned paintings and desks carved with initials',
      'a lecture hall with tiered seats, a humming projector and a clock that runs two minutes fast',
      'an after-school club room with science posters, a fish tank and a wonky bookshelf',
    ],
    library: [
      'a hushed library with towering shelves, brass reading lamps and a rolling ladder',
      'a dusty archive room of labelled boxes, a long oak table and one green banker\'s lamp',
      'a bookshop-library with a spiral staircase, a globe and a cat asleep on the returns pile',
    ],
  },
  'sci-fi': {
    studio: [
      'a starship bridge with a curved console, drifting star charts and a captain\'s chair lit from below',
      'a moon-base control room where Earth hangs in the viewport and holo-screens flicker mid-air',
      'a maintenance bay with a half-built service robot, cable bundles and a warning beacon',
    ],
    library: [
      'a starship archive where data-slates glow on floating shelves and a holographic index hovers by the door',
      'a memory vault on a research station with humming server columns and a single seed-bank cabinet',
    ],
    apartment: [
      'crew quarters aboard a deep-space hauler with a fold-down bunk, a porthole full of stars and a rattling tea dispenser',
      'a habitat pod where the furniture is bolted down and the wall screen loops a message from home',
    ],
    classroom: [
      'a zero-gravity training room with harnessed desks and a holographic instructor waiting on standby',
      'an orbital classroom whose window looks down on a slow-turning blue planet',
    ],
    kitchen: [
      'a starship galley with bolted steel counters, a glowing food-fabricator and a porthole over the plating station',
      'a hydroponics kitchen where hanging planters brush past the prep counter and the kettle floats',
    ],
    cafe: [
      'a spaceport cafe with a viewport full of shuttles, zero-drip cups and a jukebox playing static',
      'an asteroid coffee bar with a low steel ceiling, neon menu glyphs and a robotic arm pouring drinks',
    ],
    street: [
      'a neon transit street on a frontier station with holo-adverts, rain panels and a hover-cab queue',
      'a covered market street where every stall sells something the guidebook says does not exist',
    ],
    restaurant: [
      'an observation-deck restaurant with floating tables, a starfield panorama and a menu of rehydrated classics',
    ],
    park: [
      'a hydroponic dome garden with terraced vegetables, a humming misting rail and a bench facing the stars',
    ],
    banquet: [
      'a starlight gala deck with floating lanterns, a long glass table and a window full of passing comets',
    ],
  },
};

const GENRE_SET_FLAVOR = {
  'sci-fi': ['holo-signs hum over every doorway', 'a service drone hovers near the ceiling', 'a soft reactor hum vibrates through the floor', 'the viewport shows a slow-turning planet'],
  mystery: ['a single lamp cuts through the dust', 'every shadow seems one step ahead of the light', 'a torn notice is pinned crookedly to the wall', 'the clock on the wall has stopped two minutes early'],
  comedy: ['nothing here is level and nobody seems to mind', 'a hand-lettered sign promises more than it can deliver', 'something in the background is about to go wrong', 'a radio plays cheerful music slightly too loud'],
  drama: ['afternoon light falls in long quiet bars', 'the room holds the kind of silence that has been practised', 'a half-packed box waits by the door', 'rain taps a patient rhythm on the glass'],
  documentary: ['natural light drifts across worn surfaces', 'the place carries the quiet evidence of daily use', 'dust hangs in the window light', 'a hand-painted sign marks the entrance'],
  news: ['a live camera light blinks red in the corner', 'ticker screens wrap the walls in moving text', 'monitors show several angles of the same room', 'a wall clock counts down to the next update'],
  talk: ['warm spotlights pool on two angled chairs', 'a small band waits just out of frame', 'the backdrop glows with a stylised skyline', 'a mug waits on the arm of each chair with someone\'s name on it'],
  educational: ['bright diagrams cover every open surface', 'a wobbly model on the desk is labelled in careful handwriting', 'coloured notes line the wall in tidy rows', 'a large question mark is drawn on the board and underlined twice'],
  commercial: ['everything is arranged for the perfect camera angle', 'soft light makes even the worn corners look new', 'a display of the featured item sits centre frame', 'upbeat music is implied by the bounce of every surface'],
};

function buildLocations(analysis, sceneCount, rng) {
  const pool = [...analysis.locations];
  const base = GENERIC_SET_FLAVOR_FALLBACK;
  for (const def of GENRE_DEFAULT_LOCATIONS[analysis.genre] || []) if (!pool.includes(def)) pool.push(def);
  const out = [];
  const usedSets = new Set();
  for (let i = 0; i < Math.max(sceneCount, 2); i++) {
    // First scene keeps the brief's primary location; later scenes rotate through distinct locations.
    const loc = i === 0 ? analysis.primaryLocation : pool[i % pool.length];
    const setsFor = (BASE_SETS[analysis.genre] && BASE_SETS[analysis.genre][loc]) || BASE_SETS.default[loc] || BASE_SETS.default.studio;
    const flavorFor = GENRE_SET_FLAVOR[analysis.genre] || base;
    let text = '';
    for (let attempt = 0; attempt < 12; attempt++) {
      const b = pickOne(setsFor, rng() * setsFor.length | 0);
      const f = pickOne(flavorFor, (i + attempt + (rng() * flavorFor.length | 0)) % flavorFor.length);
      const topic = analysis.keywords.length ? pickOne(analysis.keywords, rng() * analysis.keywords.length | 0) : '';
      text = `${cap(b)}; ${f}${topic && attempt % 2 === 1 ? `, with a small detail that nods to the ${topic}` : ''}.`;
      if (!usedSets.has(text)) break;
    }
    usedSets.add(text);
    out.push({ location: loc, set: text });
  }
  return out;
}
const GENERIC_SET_FLAVOR_FALLBACK = ['a clock ticks somewhere just out of sight', 'the light shifts as the scene begins', 'every surface shows signs of use'];

// ---------------------------------------------------------------------------
// Cast pool: 20 distinct names, personalities, wants, flaws, appearances, voices
// ---------------------------------------------------------------------------
const CHARACTER_POOL = [
  { name: 'Mara', archetype: 'The Determined Planner', personality: 'brisk, exacting, secretly sentimental', want: 'to get the {topic} finished before anyone notices the shortcuts', flaw: 'cannot ask for help until it is far too late', appearance: 'tall, ink-dark braid, rolled sleeves and a stopwatch on one wrist', voice: 'clipped sentences and a dry, surprised laugh', color: '#f0b24a', open: 'Look,', close: ', obviously' },
  { name: 'Theo', archetype: 'The Easygoing Improviser', personality: 'warm, scattered, endlessly curious', want: 'to turn the {topic} into the best story anyone has heard all year', flaw: 'promises more than he can carry and jokes through the fallout', appearance: 'rumpled cardigan, round glasses and pockets full of loose notes', voice: 'rambling tangents that land on a surprisingly sharp point', color: '#5cc8ff', open: 'Okay, okay,', close: ', I think' },
  { name: 'Juno', archetype: 'The Sharp-Eyed Skeptic', personality: 'cool, observant, quietly competitive', want: 'to prove the {topic} is a mistake before anyone gets hurt', flaw: 'would rather be right than be close to anyone', appearance: 'silver-streaked bob, immaculate coat and a notebook she never opens', voice: 'flat, precise delivery with one raised eyebrow', color: '#ff7a9c', open: 'Let me be clear,', close: ', as usual' },
  { name: 'Inez', archetype: 'The Fierce Heart', personality: 'bold, loyal, impulsive', want: 'to protect the people who depend on the {topic}, whatever it costs', flaw: 'acts first and apologises in a letter three days later', appearance: 'bright headscarf, paint-stained overalls and a quick grin', voice: 'big laughing outbursts and sudden soft honesty', color: '#8de08a', open: 'Hey,', close: ', no question' },
  { name: 'Owen', archetype: 'The Anxious Perfectionist', personality: 'careful, kind, over-prepared', want: 'to finish the {topic} without a single person noticing his mistakes', flaw: 'rehearses conversations so often that he forgets to have them', appearance: 'neat shirt, three pens in the pocket and a permanent worried frown', voice: 'halting starts that tumble into fast, precise detail', color: '#c79bff', open: 'So, um,', close: ', probably' },
  { name: 'Priya', archetype: 'The Restless Visionary', personality: 'inventive, impatient, charming', want: 'to show everyone what the {topic} could become if they stopped saying no', flaw: 'starts five things and finishes only the one nobody asked for', appearance: 'cropped jacket, colourful sneakers and wild curly hair', voice: 'quick, bright patter that jumps ahead of the room', color: '#ff9f5a', open: 'Imagine this:', close: ', just trust me' },
  { name: 'Felix', archetype: 'The Deadpan Realist', personality: 'unflappable, sardonic, quietly decent', want: 'to keep the {topic} running while everyone else has a brilliant idea', flaw: 'uses sarcasm as a shield and silence as a door', appearance: 'long grey coat, tidy moustache and hands always in his pockets', voice: 'slow, flat one-liners dropped without warning', color: '#e9e6f1', open: 'Fine.', close: '. Naturally.' },
  { name: 'Noor', archetype: 'The Curious Newcomer', personality: 'open, sharp, relentlessly curious', want: 'to understand why the {topic} matters so much to everyone here', flaw: 'asks the one question everybody was avoiding', appearance: 'short dark curls, oversized satchel and a borrowed badge', voice: 'clear, eager questions that make people pause', color: '#74bfff', open: 'Wait,', close: ', right?' },
  { name: 'Dante', archetype: 'The Charming Rival', personality: 'smooth, competitive, secretly generous', want: 'to win the {topic} fair and square and be seen doing it', flaw: 'turns every favour into a scoreboard', appearance: 'sharp suit, bright pocket square and a practised smile', voice: 'silky confidence that cracks when he laughs', color: '#ffc042', open: 'Come on,', close: ', darling' },
  { name: 'Wren', archetype: 'The Quiet Expert', personality: 'patient, meticulous, dryly funny', want: 'to hand over the {topic} in better shape than she found it', flaw: 'hides behind facts when feelings show up', appearance: 'round spectacles, canvas apron and ink-stained fingers', voice: 'low, measured sentences with sudden wit', color: '#a5e6c8', open: 'Actually,', close: ', technically' },
  { name: 'Sable', archetype: 'The Glamorous Operator', personality: 'dramatic, strategic, big-hearted', want: 'to make the {topic} the talk of the town on her own terms', flaw: 'treats every conversation like a press event', appearance: 'vintage sunglasses, bold lipstick and a sweeping coat', voice: 'theatrical pronouncements followed by a wink', color: '#f28bc0', open: 'Listen,', close: ', and I mean this' },
  { name: 'Otis', archetype: 'The Stubborn Veteran', personality: 'gruff, dependable, sentimental', want: 'to see the {topic} done properly, the way it used to be', flaw: 'dismisses new ideas before secretly improving them', appearance: 'work jacket, grey beard and a clipboard under one arm', voice: 'gravelly grumbles that turn into advice', color: '#d9a066', open: 'In my day,', close: ', mark my words' },
  { name: 'Lena', archetype: 'The Bright Spark', personality: 'cheerful, fearless, a little reckless', want: 'to turn the {topic} into an adventure before the day ends', flaw: 'underestimates every risk and overestimates every shortcut', appearance: 'bright jacket, high ponytail and scuffed boots', voice: 'fast, sunny chatter that lifts the room', color: '#ffe066', open: 'Oh!', close: ', easy!' },
  { name: 'Rafael', archetype: 'The Reluctant Mediator', personality: 'diplomatic, tired, deeply fair', want: 'to get everyone through the {topic} without a public argument', flaw: 'avoids taking sides until forced, then tries to take both', appearance: 'soft sweater, reading glasses pushed up on his forehead and a stack of folders', voice: 'calm, even tones that sharpen into steel', color: '#7fd1ae', open: 'Alright, everyone,', close: ', if you would' },
  { name: 'Mina', archetype: 'The Ambitious Understudy', personality: 'earnest, watchful, hungry to prove herself', want: 'to earn a real place at the centre of the {topic}', flaw: 'mimics confidence when she is terrified', appearance: 'pressed blazer, notebook hugged to her chest and bright watchful eyes', voice: 'careful, polite sentences that gather force', color: '#b7a6ff', open: 'Sorry, but', close: ', if that is alright' },
  { name: 'Gus', archetype: 'The Conspiracy Optimist', personality: 'twitchy, inventive, oddly hopeful', want: 'to warn everyone about the {topic} before it is too late', flaw: 'sees patterns in everything, including lunch', appearance: 'dark hoodie, foil-wrapped sandwich and rolled maps under one arm', voice: 'whispered urgency rising to delighted excitement', color: '#8ad6f5', open: 'They do not want you to know this, but', close: ', and that is a fact' },
  { name: 'Tess', archetype: 'The Steady Anchor', personality: 'calm, dry, unshakeably fair', want: 'to get the truth about the {topic} on the record before the hour runs out', flaw: 'keeps her own feelings off the record too', appearance: 'tailored blazer, reading glasses on a chain and an earpiece curled behind one ear', voice: 'measured broadcast cadence with a flicker of mischief', color: '#f4a261', open: 'To be clear,', close: ', and we will stay with that' },
  { name: 'Hugo', archetype: 'The Enthusiastic Rookie', personality: 'eager, literal, big-hearted', want: 'to prove he belongs on the {topic} team before the day is over', flaw: 'takes every instruction one step too far', appearance: 'lanyard askew, sleeves too long and a backpack he never takes off', voice: 'bright, breathless run-on sentences', color: '#90e0ef', open: 'Right, so,', close: ', I think that is right' },
  { name: 'Ada', archetype: 'The Methodical Scientist', personality: 'curious, blunt, quietly mischievous', want: 'to find out what the {topic} is really doing before anyone touches it', flaw: 'treats people like experiments that have not finished running yet', appearance: 'white lab coat over a band T-shirt, safety goggles pushed up and chalk on one sleeve', voice: 'crisp hypotheses delivered with a sudden grin', color: '#72efdd', open: 'Hypothesis:', close: ', pending verification' },
  { name: 'Silas', archetype: 'The Wry Observer', personality: 'patient, sardonic, unexpectedly tender', want: 'to quietly fix the {topic} before anyone makes a speech about it', flaw: 'waits so long to speak that others fill the silence badly', appearance: 'faded waistcoat, spectacles on a cord and a pencil behind one ear', voice: 'dry asides and perfectly timed pauses', color: '#cdb4db', open: 'Not to intrude, but', close: ', or so it seems' },
];

const ROLE_BY_GENRE = {
  'sci-fi': ['chief engineer', 'enthusiastic cadet', 'systems officer', 'security chief', 'mission commander', 'visiting inspector', 'comic-relief technician', 'stowaway'],
  mystery: ['amateur detective', 'prime suspect', 'loyal archivist', 'skeptical inspector', 'helpful witness', 'rival investigator', 'night watchkeeper', 'surprise culprit'],
  comedy: ['long-suffering lead', 'chaotic best friend', 'neighbour with opinions', 'confused authority figure', 'eager newcomer', 'sarcastic bystander', 'wildcard relative', 'voice of reason'],
  drama: ['lead', 'estranged sibling', 'old friend', 'family matriarch', 'reluctant mediator', 'newcomer', 'rival', 'confidant'],
  news: ['anchor', 'field reporter', 'political analyst', 'weather presenter', 'sports correspondent', 'live guest', 'producer in the ear', 'street interviewer'],
  documentary: ['narrator', 'field historian', 'local witness', 'resident expert', 'archivist', 'community organiser', 'young apprentice', 'visiting researcher'],
  talk: ['host', 'lead guest', 'co-host', 'sidekick', 'second guest', 'bandleader', 'announcer', 'surprise caller'],
  educational: ['explainer', 'curious student', 'visiting expert', 'skeptical learner', 'lab assistant', 'quiz host', 'young tester', 'guest teacher'],
  commercial: ['enthusiastic customer', 'skeptical friend', 'announcer', 'shopkeeper', 'product expert', 'passerby', 'delighted regular', 'rival shopper'],
};

function buildCharacters(analysis, options = {}) {
  const count = clamp(options.count ?? analysis.castSize, 1, MAX_CAST);
  const rng = mulberry32(mixSeed(analysis.hash, 0x51ed270b));
  const order = seededShuffle(CHARACTER_POOL.map((_, i) => i), mixSeed(analysis.hash, 0x2545f491));
  const baseRoles = ROLE_BY_GENRE[analysis.genre] || ROLE_BY_GENRE.comedy;
  const hints = Array.isArray(analysis.roleSlots) ? analysis.roleSlots : (Array.isArray(analysis.roleHints) ? analysis.roleHints : []);
  const hintSet = new Set(hints);
  const roles = hints.length ? [...hints, ...baseRoles.filter(r => !hintSet.has(r))] : baseRoles;
  const topic = analysis.topics[0] || 'the plan';
  const mainTopic = `the ${topic}`;
  const names = [];
  const chars = [];
  const usedBases = new Set();
  for (let i = 0; i < count; i++) {
    // Keep each pool entry's name, personality, appearance and voice together; only explicit brief names override the name.
    let baseIdx = order.find(ix => !usedBases.has(ix) && !names.includes(CHARACTER_POOL[ix].name));
    if (baseIdx == null) baseIdx = order.find(ix => !usedBases.has(ix));
    if (baseIdx == null) baseIdx = order[i % order.length];
    usedBases.add(baseIdx);
    const base = CHARACTER_POOL[baseIdx];
    const name = analysis.explicitNames[i] && !names.includes(analysis.explicitNames[i]) ? analysis.explicitNames[i] : base.name;
    names.push(name);
    const idBase = slugify(name, 'char');
    let id = idBase; let n = 2;
    while (chars.some(c => c.id === id)) id = `${idBase}-${n++}`;
    const want = base.want.replace(/\{topic\}/g, mainTopic);
    chars.push({
      id, name, role: roles[i % roles.length], archetype: base.archetype,
      personality: base.personality, want, wants: want, flaw: base.flaw, appearance: base.appearance,
      voice: base.voice, color: base.color, tics: { open: base.open, close: base.close },
      quirks: [base.voice.split(' ').slice(0, 5).join(' '), base.appearance.split(',').slice(0, 2).join(', ')],
      index: i,
    });
  }
  return chars;
}

// ---------------------------------------------------------------------------
// Line banks. Placeholders: {A} speaker, {B}/{C} other cast, {topic}/{topic2},
// {place} location, {prop} featured prop, {theme}, {title}, {num}.
// ---------------------------------------------------------------------------
const LINE_BANK = {
  'sci-fi': {
    short: ['The alarm is real.', 'Nobody touch that lever.', 'It is looking at us.', "Power's down again.", "That's not a moon.", 'Hold my toolkit.', 'We have a problem.', 'Read the manual.'],
    setup: [
      'Welcome to the {place}, {B}, where the {topic} is supposed to behave on a Tuesday.',
      'I ran the numbers twice, and the {topic} still comes up short.',
      'Before anyone panics, remember the {title} protocol we rehearsed.',
      'The {prop} was working fine until the {topic} started humming.',
      'We have {num} hours before the inspector arrives, and nobody is ready.',
      'You said the {topic} was stable, {B}. Stable is doing a lot of work there.',
      'Every system in this {place} is green except the one everyone keeps asking about.',
      'First rule on this shift: trust the checklist, not the {topic}.',
    ],
    escalate: [
      'It was stable this morning, {B}. Now the whole {place} is flickering.',
      'If we tell the captain about the {topic}, we might as well hand over our badges.',
      'The {prop} just moved on its own, and I would very much like it to stop.',
      'We can fix the {topic} before the alarm, or explain it after. Pick one.',
      'I have a plan, but it involves the {topic} and a lot of running.',
      'That reading is impossible, unless the {place} has learned to lie.',
      'You keep calling it a minor glitch, {B}. Minor glitches do not lock doors.',
      'Give me one good reason the {topic} should trust either of us.',
    ],
    turn: [
      'Wait. The {topic} is not broken, {B}. It is following orders.',
      'I checked the log twice. The last command came from inside this {place}.',
      'The {prop} is not a spare part. It is the key, and somebody hid it here.',
      'We are not stuck in here because of the {topic}. We are stuck because of who set it.',
      'Hold on, the readings are not failing. They are spelling something out.',
      'You knew about the {topic} before we arrived, did you not, {B}?',
    ],
    reveal: [
      'The {topic} was never the experiment, {B}. We were.',
      'I found the missing file, and it has both our names on it.',
      'There is a second protocol under the {title}, and it is already running.',
      'The voice on the recording is mine, {B}. I just have not said it yet.',
      'This {place} was designed to keep the {topic} happy, not us.',
    ],
    confront: [
      'You had a way to fix this the whole time, and you chose to keep it from me.',
      'Say it plainly, {B}: did you switch off the {topic} on purpose?',
      'I am not leaving this {place} until you tell me what the {prop} really does.',
      'We can argue about who broke it, or we can fix the {topic} before the doors seal.',
      'You do not get to call it a mistake when you planned every step.',
    ],
    payoff: [
      'Then we do it together, on three, and we do not let go of the {prop}.',
      'The {topic} works, {B}. It just needed somebody to ask instead of order.',
      'Open the doors and let the whole {place} see what we found.',
      'If the {title} has to end tonight, let it end with everyone still standing.',
      'I am trading the old plan for the {topic}, and I am not negotiating.',
    ],
    button: [
      'Same time tomorrow, {B}, and this time we read the manual.',
      'Nobody tell the captain about the {prop}. Not yet.',
      'I think the {topic} just winked at us.',
      'Well, that is one way to end a shift.',
      'Clean up the {place}, {B}. We have visitors.',
    ],
    action: [
      '{A} taps the console while warning lights ripple across the {place}.',
      'A service drone zips past {B}, beeping in what sounds like disapproval.',
      '{A} lifts the {prop} slowly, and the whole {place} seems to hold its breath.',
      'Sparks pop from a panel; {B} jumps back and grabs the nearest rail.',
      'A hologram flickers to life between {A} and {B}, painting both faces blue.',
      'The doors slide shut. {A} and {B} turn to each other at the same moment.',
    ],
  },
  mystery: {
    short: ['Nobody leave this room.', 'The lock was never broken.', 'Check the second drawer.', 'That alibi is too neat.', 'You recognized the handwriting.', 'Something does not add up.'],
    setup: [
      'The {topic} vanished sometime between midnight and the morning bell, {B}.',
      'I came to the {place} for one quiet evening, and look what found me.',
      'Before we touch anything, {B}, tell me who had a key to the {prop}.',
      'Everyone in this {place} has a story, and every story has a loose thread.',
      'The {prop} was here at closing. I checked it myself, twice.',
      'You asked for my help with the {topic}, {B}. I charge by the question.',
      'A quiet room like this usually keeps its secrets. Tonight it misplaced one.',
    ],
    escalate: [
      'The witness says the lights flickered at nine, but the logbook says half past.',
      'I found a fresh scratch on the lock, and it was made from the inside.',
      'You keep looking at the {prop}, {B}. People only do that when it means something.',
      'Whoever took the {topic} knew this {place} well enough to avoid the cameras.',
      'The alibi holds together right up until you look at the second page.',
      'We have until the inspector arrives, so decide now what you are willing to say.',
      'Every answer you give me opens a door, {B}, and I do not like what is behind this one.',
    ],
    turn: [
      'Wait. The {prop} is not missing at all. It was hidden in plain sight.',
      'You told me you never came back to the {place}, {B}, so why is your name in the register?',
      'The handwriting on the note is a perfect match, except for one letter nobody would fake.',
      'This was never about the {topic}. It was about who would be blamed for losing it.',
      'The lock was not picked, {B}. Somebody had the key, and they wanted us to notice the window.',
    ],
    reveal: [
      'The {topic} was in the {prop} the whole time, and the thief knew we would look everywhere else.',
      'There were two keys all along, {B}, and only one of them was ever reported lost.',
      'You did not steal it. You moved it, because you knew who was coming for it.',
      'The person who called us here was not the victim, {B}. They were the witness who was tired of waiting.',
    ],
    confront: [
      'Say it to my face, {B}: you knew about the {topic} before you ever called me.',
      'You had every chance to tell the truth, and you chose a clever story instead.',
      'I can prove it with the {prop}, the register and one very patient witness.',
      'Give me one reason not to hand the whole {place} over to the inspector right now.',
    ],
    payoff: [
      'Then we put the {topic} back where everyone can see it, and let the truth do the rest.',
      'You are right, {B}. I moved the {prop}, and I will tell them why myself.',
      'Case closed is not the same as finished, {B}. Somebody still has to apologise.',
      'Open the doors. Everyone can stop pretending they do not know where the {topic} went.',
    ],
    button: [
      'One more thing, {B}. Who locked the archive after we left?',
      'I still have questions about the {prop}, but they can wait until morning.',
      'Next time, {B}, pick a mystery with fewer witnesses.',
      'Keep the {topic} close. I have a feeling it is not finished with us.',
    ],
    action: [
      '{A} runs a finger along the shelf, then holds up a dusty key.',
      'A floorboard creaks under {B}; both heads turn toward the shadowed doorway.',
      '{A} turns the {prop} over in the lamplight and finds a folded note taped to the bottom.',
      "The clock on the wall ticks loudly while {A} studies the mud on {B}'s shoes.",
      'A door swings shut at the back of the {place}, and {B} takes one slow step toward it.',
    ],
  },
  comedy: {
    short: ['That is not what I meant.', 'Do not touch the button.', 'We can fix this. Maybe.', 'I regret everything.', 'This is fine. Totally fine.', 'Act natural.'],
    setup: [
      'Welcome to the {place}, where the {topic} has gone wrong before breakfast.',
      'I have a very simple plan, {B}, and it involves the {prop} and no questions.',
      'Nobody panic, but the {topic} is due in twenty minutes and I have not started.',
      'You said this would be easy, {B}. You used the word easy, and I believed you.',
      'The {prop} was supposed to be a surprise, and now it is a crowd.',
      'All I need from you is one calm favour and absolutely no eye contact.',
      'Today we are going to be professional about the {topic}, starting right after this snack.',
    ],
    escalate: [
      'I had a plan, and then you arrived with the {prop} and a load of confidence.',
      'We are not lost, {B}. We are taking the scenic route through the worst day of my life.',
      'If the inspector sees the {topic}, she will not see the funny side. There is no funny side.',
      'I asked for one small favour and you have produced a goose, a crowd and a bill.',
      'The plan has changed. The new plan is the old plan, but faster and with more shouting.',
      'You cannot just tell people the {topic} is a performance art piece, {B}.',
      'Put the {prop} down slowly, smile at the nice people, and let me do the talking.',
    ],
    turn: [
      'Wait a minute. If the {prop} is here, then who is carrying the other one?',
      'I just realized the tapping is coming from inside the {topic}, {B}.',
      'You have not been helping me at all, have you? You have been having fun.',
      'Good news: the {topic} works. Bad news: it works exactly as advertised.',
      'Hold everything. The sign says the gala starts in this very room, tonight.',
    ],
    reveal: [
      'I read the instructions, {B}. They say, and I quote, do not combine the {topic} with enthusiasm.',
      'The good news is that nobody died. The better news is that everyone is too embarrassed to call the authorities.',
      'It turns out the {prop} was never broken. It just does not like being shouted at.',
      'You are not the inspector, are you? You are the person who delivers the cake.',
    ],
    confront: [
      'You had one job, {B}, and somehow you did it upside down and in front of guests.',
      'Admit it. You knew the {topic} would explode and you brought the balloons anyway.',
      'I am not angry. I am just very tired and the {prop} is on fire.',
      'We can blame each other, or we can fix this before anyone films it.',
    ],
    payoff: [
      'Fine. We do it your way, {B}, but if the {topic} ruins the evening, you are telling the story.',
      'Take the {prop}, smile at the guests, and let us pretend this was the plan all along.',
      'The {topic} is safe, the cake is mostly upright, and I have never been prouder of a disaster.',
      'You know what? It worked. I hate that it worked.',
    ],
    button: [
      'So, same time next week for the {topic}, or do we learn from this?',
      'Do not say a word about the {prop} until I have had a biscuit.',
      'Well, that is one way to make an entrance.',
      'I think the goose is following you home, {B}.',
    ],
    action: [
      '{A} slowly tries to hide the {prop} behind their back while {B} stares in disbelief.',
      'The cake wobbles, tilts, and settles. {A} exhales far too loudly.',
      '{B} walks into a closed door and turns it into a confident little bow.',
      'Something off-screen falls over with a crash; {A} and {B} both point at each other.',
      '{A} attempts a cool lean on the counter and misses it completely.',
    ],
  },
  drama: {
    short: ['I needed you there.', 'Not tonight, please.', 'Say it again.', 'It is not too late.', 'I am listening now.', 'Sit down, please.'],
    setup: [
      'You came back to the {place} after all this time, and you brought the {topic} with you.',
      'The {prop} has been sitting by the door for a week, {B}. Nobody wanted to move it.',
      'I thought we agreed to leave the past at the door and get through tonight quietly.',
      'Everyone in this {place} is being very polite about the {topic}, and I am tired of polite.',
      'You do not have to explain yourself to me, {B}. I just wanted to see your face.',
      'When the call came about the {topic}, I knew exactly which room you would be standing in.',
      'We used to talk all night in this {place}, {B}. Now we schedule it like a meeting.',
    ],
    escalate: [
      'You keep saying it is fine, {B}, and every time you say it, the room gets colder.',
      'I did not give up on the {topic}. I gave up on waiting for you to notice.',
      'The {prop} was never the problem. It was the thing we put between us so we would not have to talk.',
      'I am not asking you to fix the past. I am asking you to stay through this one evening.',
      'You think leaving was the brave thing, {B}. Staying was the hard part.',
      'Every time I try to tell you the truth, you turn it into a joke or a list of chores.',
    ],
    turn: [
      'Wait. You think I left because of the {topic}? I left because nobody asked me to stay.',
      'I found your letter in the {prop}, {B}. The one you never gave me.',
      'You have been carrying this alone for years, and you never once told me.',
      'The {topic} was not a failure, {B}. It was the last thing we built together.',
      'I am not here to win the argument. I am here because the {place} feels empty without you in it.',
    ],
    reveal: [
      'I was afraid that if I told you the truth about the {topic}, you would see me the way I see myself.',
      'You were right about the {prop}, {B}. I should have backed you when it mattered.',
      'I do not need the {topic} to work out. I need to know I can call you when it does not.',
      'The reason I came back is not the {place}. It is that I ran out of people who remember who I was.',
    ],
    confront: [
      'You do not get to walk in after all this time and decide what the {topic} means to me.',
      'I waited by the phone for weeks, {B}, and you were busy being brave somewhere else.',
      'Say what you actually came to say, {B}, or let me finish packing in peace.',
      'I cannot keep being the person who apologises first just so we can get through dinner.',
    ],
    payoff: [
      'Okay, {B}. Not everything is fixed, but I am not leaving this {place} until we finish the conversation.',
      'I am sorry about the {prop}, and about the years I made you carry it alone.',
      'Then we start with the truth about the {topic} and take the rest one step at a time.',
      'You do not have to forgive me tonight. Just let me stay and help clean up.',
    ],
    button: [
      'I will put the {prop} back where it belongs. You do not have to help.',
      'Same time next week, {B}? No speeches, just coffee.',
      'It is late. Let us leave the rest for morning.',
      'You came back, {B}. That is a start.',
    ],
    action: [
      '{A} sets the {prop} down between them and neither reaches for it.',
      '{B} starts to speak, stops, and looks out the window instead.',
      '{A} pulls out a chair, sits, and waits for {B} to join them.',
      '{B} straightens the {prop} on the table, then leaves a hand resting on it.',
      'A long silence passes in the {place}; {A} finally nods.',
    ],
  },
  news: {
    short: ['Stay with us.', 'More after the break.', 'Details are still limited.', 'That is the latest.', 'We are following this.', 'We will stay on it.'],
    setup: [
      'Good evening. We begin tonight in the {place} with the {topic} and what it means for you.',
      'Our top story: officials are looking into the {topic}, and reaction is already arriving.',
      'We are live at the {place}, where the {topic} is expected to dominate the evening.',
      'Thank you for joining us. I am {A}, and here is what we know about the {topic} so far.',
      'The {topic} has been building all day, and our team is tracking every confirmed update.',
      'First to the {place}, where {B} has been speaking to people about the {topic} all afternoon.',
      'A quick program note: tonight we are staying with the {topic} and its impact on the {place}.',
    ],
    escalate: [
      'I have just been handed a note, {B}, and it changes the timeline of the {topic}.',
      'People here at the {place} say the {topic} is only the start of a much longer story.',
      'We have two accounts of what happened, and both of them raise the same question about the {prop}.',
      'Analysts watching the {topic} say the next few hours will matter most.',
      'Our reporter on the ground confirms the {place} has now responded to the latest development.',
      'We should be careful here, {B}: officials have not yet confirmed the central detail.',
      'This is a developing story, and we will bring you every verified update as it arrives.',
    ],
    turn: [
      'Hold on, {B}. We are now hearing the {topic} was planned well before anyone told the public.',
      'That is new. Can you confirm the {prop} was involved in the announcement?',
      'I want to pause here, because the question everyone at the {place} is asking is simple: why now?',
      'We have just learned the timeline for the {topic} is shorter than officials first suggested.',
    ],
    reveal: [
      'The documents obtained by our team show the {topic} was under review for months.',
      'A spokesperson has just told us the {place} expects to release a full statement before the hour ends.',
      'We can now confirm the {prop} is at the centre of the review, though no firm conclusions have been drawn.',
    ],
    confront: [
      'You are saying the public was not told about the {topic} until today. Why wait?',
      'Critics argue the response to the {topic} came too late. What is the answer to that, {B}?',
      'Let me put the question plainly: if the {prop} was safe, why was the {place} closed?',
    ],
    payoff: [
      'The takeaway tonight is simple: the {topic} is no longer a local question, and the next update will be closely watched.',
      'We end where we began, in the {place}, where people are still waiting for clear answers about the {topic}.',
      'Our team will stay on the {topic} through the night and bring you the full report in the morning.',
    ],
    button: [
      'That is the latest for now. We will be right back after this short break.',
      'Thank you, {B}. We will return to the {topic} as soon as we know more.',
      'Stay with us. The next update is expected in just a few minutes.',
      'A developing story, and one we will keep following for you.',
    ],
    action: [
      '{A} shuffles a stack of papers and looks directly into the camera as the floor lights dim.',
      'The broadcast light blinks red; {B} presses a hand to an earpiece and nods sharply.',
      'A monitor behind {A} fills with a map of the {place} while the newsroom hums.',
      'The camera pulls back to reveal {B} standing outside the {place}, wind tugging at their coat.',
      'A producer signals a countdown; {A} smooths a jacket and turns to the lens.',
    ],
  },
  documentary: {
    short: ['It was always here.', 'Nobody remembers exactly.', 'The record is thin.', 'People still talk about it.', 'The place remembers.', 'This is where it began.'],
    setup: [
      'The {place} keeps its own time, and the story of the {topic} begins at first light.',
      'For years, people here have described the {topic} the same way: quietly, and with great care.',
      'Long before anyone called it a story, the {topic} was simply part of daily life in the {place}.',
      'The first thing you notice in the {place} is the {prop}, still exactly where it was left.',
      'What we know about the {topic} comes from a handful of voices and a great many silences.',
      'Every account begins in the same corner of the {place}, with the same small detail.',
      'To understand the {topic}, you have to slow down enough to notice the {prop}.',
    ],
    escalate: [
      'Like most things here, the {topic} changed slowly, then all at once.',
      'The people who lived through it rarely agree on the dates, but they agree on the feeling.',
      'There is no single record of the {topic}, only layers of memory pressed into one place.',
      'By the time anyone thought to write it down, the {topic} had already changed the {place}.',
      'What looks like a small detail in the {place} is, on closer inspection, the whole story.',
      'The witnesses describe the same moment differently, and each version tells us something new.',
    ],
    turn: [
      'But the official account leaves out one thing, and it happens to be the {prop}.',
      'It took a new generation in the {place} to ask why the {topic} had never been questioned.',
      'What surprised everyone was not the change itself, but how quickly the {place} adapted.',
      'The turning point was not a decision at all. It was a conversation nobody expected.',
    ],
    reveal: [
      'The truth about the {topic} is quieter than the legend: ordinary people, paying attention, one day at a time.',
      'Once the {place} began keeping its own record, the story of the {topic} finally had more than one voice.',
    ],
    confront: [
      'So why did it take so long for anyone to tell this part of the story?',
      'If we only remember the big moment, what do we lose about the {topic}?',
    ],
    payoff: [
      'What remains of the {topic} is not a monument, but a habit: somebody noticing, somebody remembering to tell it.',
      'The {place} does not stand still. It carries the story forward in the people who still show up.',
      'In the end, the {topic} belongs to the {place}, and the {place} belongs to the people who kept it going.',
    ],
    button: [
      'Some stories end with a date. This one ends with a place still in use.',
      'The {prop} is still there, if you know where to look.',
      'And that, like the {place} itself, is where the record rests for now.',
      'For now, the {place} keeps its story the way it always has: by telling it again.',
    ],
    action: [
      'A slow pan across the {place} settles on the {prop}, worn and waiting.',
      '{A} walks the length of the {place}, pausing to touch a familiar surface.',
      'Dust drifts through the window light while {B} looks out at the {place}.',
      'An old photograph rests beside the {prop}; {A} studies it without picking it up.',
      'The camera lingers on {B} listening as the ambient noise of the {place} rises.',
    ],
  },
  talk: {
    short: ['You have to tell them.', 'That is a great story.', 'Wait, really?', 'I have to ask.', 'We will be right back.', 'No way.'],
    setup: [
      'Welcome back to the show, {B}. Tonight we are getting into the {topic}, and I could not be happier.',
      'Our first question is simple, {B}: what does the {topic} look like from where you sit?',
      'I have been waiting all week to ask you about the {topic}, and the audience has too.',
      'Before we get to the {prop}, {B}, tell us how the {topic} actually started for you.',
      'You brought something with you tonight, {B}, and it has everything to do with the {topic}.',
      'The audience wrote in all week about the {topic}, so let us start right there.',
      'It is a pleasure to have you in the {place}, {B}. Make yourself comfortable and tell us everything.',
    ],
    escalate: [
      'That is a bold claim, {B}. Say more, because people at home are leaning forward.',
      'So what you are telling me is that the {topic} changed everything, and nobody saw it coming?',
      'I have to push back a little, {B}. Some people say the {topic} was a matter of luck.',
      'You mention the {prop} like it is a normal detail. It does not sound normal to me.',
      'Let us talk about the moment it went wrong, because I think that is where the story lives.',
      'The audience is already reacting, {B}, and they want to know what happened next.',
      'If someone at home is hearing about the {topic} for the first time, what should they understand first?',
    ],
    turn: [
      'Wait, hold on. You have never told that part of the {topic} story in public before, have you?',
      'You are telling me the {topic} started as a joke, and it turned into the whole {place}?',
      'I did not see that coming, and I read the notes twice.',
      'So the {prop} was not a prop at all. It was the real thing the whole time.',
    ],
    reveal: [
      'That is the answer I was hoping for, {B}. The {topic} makes a lot more sense now.',
      'Nobody in this room saw that twist coming, and you heard it here first.',
      'The truth is, {B}, I was terrified of the {topic} until the night it finally worked.',
    ],
    confront: [
      'Okay, but let us be honest, {B}: was the {topic} worth what it cost you?',
      'You cannot say the {prop} was easy and then describe a year of chaos, {B}.',
      'Some of the audience will not believe you. What do you say to them?',
    ],
    payoff: [
      'That is the kind of answer that stays with you, {B}. Thank you for telling it so honestly.',
      'So the lesson of the {topic} is simple: trust the people in the {place} who show up.',
      'We could talk about the {topic} all night, and honestly, we might.',
    ],
    button: [
      'We have to take a short break, but do not go anywhere.',
      'Stick around, everyone. When we come back, {B} has one more story.',
      'That is all the time we have for the {topic} tonight. Thank you for being here, {B}.',
      'Give it up for {B}, everybody. What a way to end the show.',
    ],
    action: [
      '{A} leans forward in the chair as the audience laughs and claps.',
      '{B} laughs, waves a hand, and settles back with a mug of tea.',
      'The camera drifts past the band to {A}, who is already smiling at {B}.',
      '{B} holds up the {prop}; the audience murmurs and {A} leans in for a closer look.',
      'A warm spotlight shifts from {A} to {B} as the music swells and fades.',
    ],
  },
  educational: {
    short: ['Watch this closely.', 'Why does it work?', 'That is the key idea.', 'Try it once.', 'Now we know.', 'Good question.'],
    setup: [
      'Today we are going to figure out the {topic}, and we only need the {place} and a little curiosity.',
      'Here is the question: what does the {topic} actually do, and why should anyone care?',
      'Have you ever looked at the {prop} and wondered how the {topic} really works?',
      'Before we try the experiment, let us name the three things we already know about the {topic}.',
      'The best way to learn about the {topic} is to watch it happen one step at a time.',
      'Imagine you had to explain the {topic} to someone who had never heard of it. Where would you start?',
      'We are going to test one simple idea about the {topic}, and you can try it along with us.',
    ],
    escalate: [
      'Let us add the next piece: if this part moves, then what has to happen to the {topic}?',
      'A good question, {B}. Why do you think the {prop} behaves differently here?',
      'Watch what happens when we change one thing and keep everything else exactly the same.',
      'Here is a clue: the {topic} is not magic. It follows a rule we can write down.',
      'Most people miss this step, because the {topic} looks finished before it actually is.',
      'Let us test that guess. What would we expect to see if the {topic} really worked that way?',
      'Pause and make a prediction before we go on. It is easier to remember when you have guessed first.',
    ],
    turn: [
      'Wait a second. Our prediction was wrong, and that is actually the most useful thing that can happen.',
      'Aha! Look at the {prop} again. The answer was in front of us the whole time.',
      'So if that is true for one case, does it still hold for the {topic} in the {place}?',
      'That is a great catch, {B}. Let us change the example and see if the rule survives.',
    ],
    reveal: [
      'So here is the big idea: the {topic} is really about patterns, and once you see one, you spot the next.',
      'That is why the {topic} matters outside the {place}: the same rule shows up almost everywhere.',
      'Now we can say it in one sentence: when the {prop} changes, the {topic} changes with it.',
    ],
    confront: [
      'But wait, {B}. What happens when the rule does not fit, or when the {prop} breaks?',
      'So how do we know this works for the {topic} and not just for the one example we tried?',
    ],
    payoff: [
      'Let us recap: we asked a question, made a guess, tested it, and now we understand the {topic}.',
      'Try explaining the {topic} to someone at home tonight, and see how much you remember.',
      'The real trick is not memorising the {topic}. It is asking the next question.',
    ],
    button: [
      'Next time, we will find out what happens when the {topic} goes even faster.',
      'Until then, keep asking questions, and keep testing your guesses.',
      'Now you know a little more about the {topic} than you did a minute ago.',
      'Remember: every expert started by wondering about something like the {prop}.',
    ],
    action: [
      '{A} holds up the {prop} and turns it slowly so the whole {place} can see.',
      '{B} sketches a quick diagram on the board and steps back to look at it.',
      'The {prop} tips over; {A} catches it, laughs, and turns the mistake into the next step.',
      '{A} points at the {prop}, then at {B}, who nods as the idea lands.',
      'A simple diagram on the board shows the {topic} moving from one stage to the next.',
    ],
  },
  commercial: {
    short: ['Try it today.', 'You will love it.', 'Simple as that.', 'See the difference.', 'No fuss, no mess.', 'Made for you.'],
    setup: [
      'Meet the {topic}: the small change that makes the whole {place} feel brand new.',
      'It is another ordinary morning in the {place}, until the {product} finally shows up.',
      'You know the feeling. The {prop} does not work, and the day is already half gone.',
      'Here is the problem everyone in the {place} knows: the old way takes too long and gives too little.',
      'What if one simple idea could make the {topic} easier for everyone at home?',
      'We asked real people in the {place} what they wanted from the {topic}, and they said the same thing.',
      'Some things are worth waiting for. The {topic} is not one of them.',
    ],
    escalate: [
      'Just look at the {prop} now. It does more, and it fits right into your hand.',
      'No forms, no fuss, no mysterious blinking lights. Just the {topic}, doing its job.',
      'With the {topic}, you get more time for the {place}, and more time for yourself.',
      'See how easy that was? One touch, and the {topic} takes care of the rest.',
      'The secret is the {prop}. It is designed for real life, in a real {place}.',
      'And the best part? It works every single day, without a manual or a lecture.',
    ],
    turn: [
      'But wait. It gets better. The {topic} now comes with the {prop} included.',
      'Here comes the part everyone at the {place} has been waiting for.',
      'You might think a better {topic} would cost more. That is where you are wrong.',
    ],
    reveal: [
      'Yes, the {topic} really is that simple, and it is available right now.',
      'That is the {topic}: made for the {place}, and made for you.',
    ],
    confront: [
      'Still not sure? Then try the {topic} today and see the difference for yourself.',
      'You have tried everything else. Give the {topic} one chance to prove it.',
    ],
    payoff: [
      'The {topic}. A better day starts with one small change.',
      'Bring the {topic} home today and let the {place} do the rest.',
      'Visit us in the {place} or ask at the counter for the {topic}.',
    ],
    button: [
      'The {topic}. Try it today and thank yourself tonight.',
      'Ask for the {topic} at the counter, and tell them we sent you.',
      'Hurry, because the {topic} will not wait forever.',
      'The {topic}. Made simple. Made for you.',
    ],
    action: [
      '{A} reveals the {prop} with a flourish as the lights brighten across the {place}.',
      '{B} tries the {topic} and breaks into a delighted grin as {A} nods.',
      'A slow-motion shot shows the {prop} spinning cleanly in warm light.',
      '{A} and {B} walk out of the {place} together, each carrying the {prop}.',
      'The screen fills with a sparkling close-up of the {topic} and a bold price tag.',
    ],
  },
};

// Generic lines used to pad a scene when the duration budget needs more material.
const FILLER_LINES = [
  'We still have time to fix the {topic}, {B}, but not much.',
  'Tell me again why the {prop} is sitting in the middle of the {place}.',
  'I did not come all this way to leave with nothing.',
  'If anyone asks, we followed the plan exactly.',
  'Let us take this one step at a time, starting with the {prop}.',
  'Nobody moves until we agree on what happens next.',
  'There is a simpler way to say this, and I am still looking for it.',
  'You are not the only one who noticed the {topic}, {B}.',
  'I have changed my mind twice since we started talking, and I am not done.',
  'Whatever happens next, we are in the {place} together.',
  'Give me one minute to think before you say the thing you are about to say.',
  'The {prop} is the least of our problems, and it knows it.',
];

const BEAT_SEQUENCE = {
  first: ['setup', 'setup', 'escalate', 'turn', 'setup', 'escalate', 'turn', 'button'],
  middle: ['escalate', 'turn', 'reveal', 'confront', 'escalate', 'turn', 'reveal', 'button'],
  last: ['confront', 'reveal', 'payoff', 'payoff', 'button', 'confront', 'payoff', 'button'],
  single: ['setup', 'escalate', 'turn', 'reveal', 'payoff', 'button', 'escalate', 'payoff'],
};
const SCENE_BEATS = {
  first: ['Routine is interrupted', 'The promise is named', 'A first complication appears'],
  middle: ['The plan meets resistance', 'A secret slips out', 'Stakes rise for everyone'],
  last: ['The cost lands', 'The promise is paid off', 'A quiet button'],
  single: ['The promise is set up', 'A complication twists it', 'The payoff lands'],
};
const SCENE_TITLES = {
  'sci-fi': ['Systems Check', 'Signal Drift', 'The Glitch', 'Override', 'Zero Hour', 'The Other Protocol', 'All Hands'],
  mystery: ['A Loose Thread', 'The Register', 'Small Print', 'The Second Key', 'Cold Trails', 'The Witness', 'Nothing Missing'],
  comedy: ['The Plan', 'Small Favour', 'Sideways', 'The Other One', 'Instructions', 'Damage Control', 'Mostly Fine'],
  drama: ['The Doorstep', 'Polite Company', 'What Was Left', 'The Letter', 'Unsaid', 'The Table', 'Not Leaving'],
  news: ['Top Story', 'Live Update', 'The Question', 'New Details', 'Response', 'The Record', 'Evening Wrap'],
  documentary: ['First Light', 'Daily Life', 'Layers', 'The Turning', 'Quiet Truth', 'Carrying Forward', 'Still Here'],
  talk: ['Welcome In', 'The First Question', 'Pushback', 'Never Told', 'The Answer', 'Honest Cost', 'One More Story'],
  educational: ['The Big Question', 'Step One', 'Watch Closely', 'A Wrong Guess', 'The Key Idea', 'When It Breaks', 'Recap'],
  commercial: ['Meet the Problem', 'The Reveal', 'One Touch', 'But Wait', 'The Offer', 'Try It Today', 'Made for You'],
};

// ---------------------------------------------------------------------------
// Scene line generation: plan -> draft -> balance to exact target seconds
// ---------------------------------------------------------------------------
function sceneRoleOf(index, count) {
  if (count <= 1) return 'single';
  if (index <= 0) return 'first';
  if (index >= count - 1) return 'last';
  return 'middle';
}

function fillTemplate(tpl, vars, rng) {
  return String(tpl).replace(/\{(\w+)\}/g, (_, key) => {
    if (key === 'num') return String(2 + Math.floor(rng() * 8));
    const v = vars[key];
    return v == null ? '' : String(v);
  }).replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

function finalizeLine(text) {
  let s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (charLen(s) > MAX_LINE_CHARS) s = truncateAtWord(s, MAX_LINE_CHARS);
  return s;
}

function chooseLineTemplate(bank, beat, planned, vars, rng, seen, offset) {
  const cats = planned <= 3 ? ['short', beat, 'escalate'] : [beat, 'short', 'escalate', 'turn', 'payoff'];
  let best = null;
  for (const cat of cats) {
    const list = bank[cat] || [];
    if (!list.length) continue;
    const start = ((offset % list.length) + list.length) % list.length;
    for (let k = 0; k < list.length; k++) {
      const tpl = list[(start + k) % list.length];
      const text = finalizeLine(fillTemplate(tpl, vars, rng));
      if (!text) continue;
      const key = normalizeLineKey(text);
      if (!key || seen.has(key)) continue;
      const b = lineBounds({ spoken: true, text });
      if (b.min <= Math.max(2, planned) && b.max >= Math.min(planned, 4)) { seen.add(key); return text; }
      if (!best || b.min < best.min) best = { text, key, min: b.min };
    }
  }
  if (best) { seen.add(best.key); return best.text; }
  // Last-resort unique line (should almost never trigger).
  for (let n = 1; n < 50; n++) {
    const text = finalizeLine(`We are not done with the ${vars.topic || 'plan'} yet, ${vars.B || 'friend'}, and you know it.`);
    const alt = n === 1 ? text : finalizeLine(`${text} Take ${n}.`);
    if (!seen.has(normalizeLineKey(alt))) { seen.add(normalizeLineKey(alt)); return alt; }
  }
  return 'Let us keep going.';
}

function chooseActionTemplate(bank, vars, rng, seen, offset) {
  const list = bank.action || [];
  for (let k = 0; k < list.length; k++) {
    const tpl = list[(offset + k) % list.length];
    const text = finalizeLine(fillTemplate(tpl, vars, rng));
    const key = normalizeLineKey(text);
    if (text && !seen.has(`action:${key}`)) { seen.add(`action:${key}`); return text; }
  }
  return finalizeLine(`Action unfolds across the ${vars.place}.`);
}

// Ordered list of every spoken template for a genre. Scenes walk this list as one
// continuous writer pass (setup -> ... -> button), so each scene lands on a
// different stretch of beats and template repetition across scenes is rare.
function flatBankEntries(bank) {
  const flat = [];
  for (const cat of ['setup', 'short', 'escalate', 'turn', 'reveal', 'confront', 'payoff', 'button']) {
    const list = bank[cat] || [];
    for (let i = 0; i < list.length; i++) flat.push({ cat, tpl: list[i] });
  }
  return flat;
}

const GENRE_TAGS = {
  'sci-fi': ['On this shift.', 'Before the alarm.', 'With the clock running.', 'As the console hums.', 'Before anyone checks the log.', 'With the doors sealed.', 'While the readings spike.', 'For now.', 'Under the red lights.', 'If the manual is right.', 'With two minutes to spare.'],
  mystery: ['For now.', 'In this room.', 'By morning.', 'With the lamp low.', 'Before the inspector arrives.', 'On the record.', 'As the clock ticks.', 'With the door shut.', 'For the second time.', 'In front of witnesses.', 'Under the dust.'],
  comedy: ['Naturally.', 'As one does.', 'For some reason.', 'In front of everyone.', 'Again.', 'Because of course.', 'With feeling.', 'On a Tuesday.', 'As a treat.', 'For the bit.', 'Somehow.'],
  drama: ['For now.', 'In the quiet.', 'After all this time.', 'Without looking away.', 'At last.', 'Before morning.', 'In this room.', 'With the door open.', 'For the first time.', 'Under the lamplight.', 'As the rain falls.'],
  documentary: ['For now.', 'In this place.', 'By all accounts.', 'As before.', 'On the record.', 'In the quiet hours.', 'Over time.', 'In memory.', 'For the next generation.', 'As neighbours remember it.', 'With care.'],
  news: ['For now.', 'At this hour.', 'As we reported.', 'More as it develops.', 'For the record.', 'In this update.', 'From the scene.', 'At last check.', 'For viewers at home.', 'Until we know more.', 'Stay with us.'],
  talk: ['For now.', 'In this room.', 'To be fair.', 'As you say.', 'On that note.', 'For the audience.', 'In all honesty.', 'After the break.', 'As always.', 'By your own account.', 'Between us.'],
  educational: ['For now.', 'In this example.', 'Step by step.', 'As we saw.', 'In other words.', 'On the board.', 'For the next try.', 'By the same rule.', 'In one sentence.', 'As predicted.', 'Now try it yourself.'],
  commercial: ['Every day.', 'Right now.', 'At home.', 'For less.', 'Starting today.', 'In seconds.', 'Made simple.', 'With no fuss.', 'Just like that.', 'For everyone.', 'Ask today.'],
};

function chooseFlatLine(flat, pos, vars, rng, seen, tagOpts = null) {
  const len = flat.length;
  if (!len) return chooseLineTemplate(LINE_BANK.comedy, 'escalate', 5, vars, rng, seen, pos);
  const block = tagOpts?.block || 0;
  const sceneIndex = tagOpts?.sceneIndex ?? 0;
  const tags = tagOpts?.tags || null;
  const tagAt = (p, idx) => {
    if (!tags || !tags.length || !block) return '';
    // Only the scene that owns position p in the first pass uses the plain template; every other
    // (scene, position) reuse gets a deterministic trailing beat so the same template never repeats verbatim.
    const clean = p < len && Math.floor(p / block) === sceneIndex;
    if (clean) return '';
    return tags[(((sceneIndex * 3 + p) % tags.length) + tags.length) % tags.length];
  };
  for (let k = 0; k < len * 2; k++) {
    const p = pos + k;
    const entry = flat[((p % len) + len) % len];
    let text = finalizeLine(fillTemplate(entry.tpl, vars, rng));
    if (!text) continue;
    const tag = tagAt(p, sceneIndex);
    if (tag && charLen(text) <= 200) text = finalizeLine(`${text.replace(/[.!?]+$/, '')}. ${tag}`);
    const key = normalizeLineKey(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    return { text, beat: entry.cat };
  }
  return chooseLineTemplate(LINE_BANK.comedy, 'escalate', 5, vars, rng, seen, pos);
}

function planSplit(total, weights) {
  const n = weights.length;
  if (n <= 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map(w => (total * w) / sum);
  const out = raw.map(v => Math.max(1, Math.floor(v)));
  let diff = total - out.reduce((a, b) => a + b, 0);
  if (diff > 0) {
    const order = raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let k = 0; diff > 0; k++) { out[order[k % n][1]]++; diff--; }
  } else if (diff < 0) {
    let guard = 0;
    while (diff < 0 && guard++ < 10000) {
      let idx = -1; let best = 1;
      for (let i = 0; i < n; i++) if (out[i] > best) { best = out[i]; idx = i; }
      if (idx < 0) break;
      out[idx]--; diff++;
    }
  }
  return out;
}

export function sceneWeights(sceneCount,durationHint) {
  const w = [];
  for (let i = 0; i < sceneCount; i++) {
    let v = 1;
    if (sceneCount > 1 && i === 0) v *= 0.9;
    if (sceneCount > 2 && i === sceneCount - 2) v *= 1.05;
    if (sceneCount > 1 && i === sceneCount - 1) v *= 1.15;
    w.push(v);
  }
  return w;
}

/** Integer scene targets (>=1 s each) summing exactly to durationSeconds. */
export function splitSceneDurations(durationSeconds, sceneCount) {
  const n = clamp(Math.round(Number(sceneCount) || 1), 1, MAX_SCENES);
  const total = Math.max(n, Math.round(Number(durationSeconds) || 0));
  return planSplit(total, sceneWeights(n));
}

function lineBounds(spec) {
  if (!spec.spoken) return { min: 1, max: 4 };
  const chars = charLen(spec.text);
  const words = Math.max(1, wordCount(spec.text));
  const min = Math.min(30, Math.max(2, Math.ceil(chars / 16), Math.ceil(words / 3.4)));
  const max = Math.min(30, Math.max(min, words));
  return { min, max };
}

function pacingMinSeconds(text) {
  const chars = charLen(text);
  const words = Math.max(1, wordCount(text));
  return Math.ceil(Math.min(30, Math.max(1, chars / MAX_CPS, (words * 60) / MAX_WPM)) * 10) / 10;
}

function maxReadableSeconds(text) {
  const words = Math.max(1, wordCount(text));
  const byWpm = (words * 60) / MIN_WPM;
  return Math.min(MAX_LINE_SECONDS, Math.max(pacingMinSeconds(text), byWpm));
}

function balanceLines(specs, T, makeFillerDialogue, makeFillerActionText) {
  // specs: [{spoken, text?, action?, ...}] -> same array with integer durations, sum === T
  const items = specs.slice();
  const sumBy = fn => items.reduce((a, s) => a + fn(s), 0);
  let guard = 0;
  while (items.length > 1 && sumBy(s => lineBounds(s).min) > T && guard++ < 1000) {
    // Never drop below three spoken lines while another line can be removed instead.
    const spokenCount = items.filter(s => s.spoken).length;
    let dropAt = items.length - 1;
    if (items[dropAt].spoken && spokenCount <= 3) {
      const alt = items.findIndex((s, i) => i < items.length - 1 && !s.spoken);
      if (alt < 0) break;
      dropAt = alt;
    }
    items.splice(dropAt, 1);
  }
  while (sumBy(s => lineBounds(s).max) < T && guard++ < 3000) {
    const spoken = items.filter(s => s.spoken).length;
    const wantSpoken = spoken < 3 || items.length % 2 === 1;
    if (wantSpoken) items.push(makeFillerDialogue(items.length, T - sumBy(s => lineBounds(s).max)));
    else items.push({ spoken: false, action: makeFillerActionText(items.length), filler: true });
  }
  const minList = items.map(s => lineBounds(s).min);
  const maxList = items.map(s => lineBounds(s).max);
  const sumMin = minList.reduce((a, b) => a + b, 0);
  const n = items.length;
  if (sumMin > T) {
    // Extremely tight target: distribute T seconds proportionally to each line's readable minimum (>= 1 s each).
    const spare = Math.max(0, T - n);
    const need = minList.reduce((a, m) => a + (m - 1), 0) || 1;
    let rem = spare;
    return items.map((s, i) => {
      const extra = i === n - 1 ? rem : Math.min(rem, Math.floor(((minList[i] - 1) * spare) / need));
      rem -= extra;
      return { ...s, duration: 1 + extra };
    });
  }
  const dur = minList.slice();
  let extra = T - sumMin;
  let cursor = 0; let added = true;
  while (extra > 0 && added) {
    added = false;
    for (let step = 0; step < n && extra > 0; step++) {
      const i = (cursor + step) % n;
      if (dur[i] < maxList[i]) { dur[i]++; extra--; added = true; }
    }
    cursor = (cursor + 1) % n;
  }
  // If capacity was still short (only when a single line is absurdly long), cap at 30 s.
  if (extra > 0) {
    for (let i = 0; i < n && extra > 0; i++) {
      const room = Math.max(0, MAX_LINE_SECONDS - dur[i]);
      const take = Math.min(room, extra);
      dur[i] += take; extra -= take;
    }
  }
  return items.map((s, i) => ({ ...s, duration: dur[i] }));
}

const GENERIC_ACTION_FILLER = /^(a silent beat\.?|a silent beat holds\.?|a silent beat passes\.?|a glance passes between the characters, and the moment settles\.?|the room holds while someone shifts their weight\.?|someone shifts their weight and glances toward the door\.?|someone shifts their weight\.?)$/i;
const SILENT_BEAT_FILLER = GENERIC_ACTION_FILLER;
const RIG_ID_RE = /\brigchar_[a-z0-9_]+\b/gi;

export function stripInternalRigIds(text) {
  return String(text ?? '').replace(RIG_ID_RE, '').replace(/\s{2,}/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
}

function isGenericFillerAction(text) {
  const value = stripInternalRigIds(text);
  return !value
    || GENERIC_ACTION_FILLER.test(value)
    || /the room holds while someone shifts/i.test(value)
    || /light settles across the .+ while the cast holds their marks/i.test(value);
}

import { silentBeatAction as summaryBeatAction } from './silent-beats.mjs';

function concreteVisualBusiness(scene, fallbackIndex = 0) {
  // Prefer the scene's own summary beats over generic filler so a silent
  // scene's payoff is not replaced by repeated "nudged into clearer view" lines.
  const fromSummary = summaryBeatAction('', scene, fallbackIndex, '');
  if (fromSummary) return fromSummary;
  const place = String(scene?.location || 'set').replace(/-/g, ' ');
  const options = [
    `A practical object on the ${place} set is nudged into clearer view.`,
    `One character turns toward the ${place} doorway, then faces back in.`,
    `The ${place} practicals flicker once and hold.`,
  ];
  return options[Math.abs(fallbackIndex) % options.length];
}

function concreteAction(text, fallbackIndex = 0, scene = null) {
  const value = stripInternalRigIds(text);
  if (!value || isGenericFillerAction(value) || SILENT_BEAT_FILLER.test(value)) return concreteVisualBusiness(scene, fallbackIndex);
  return value.slice(0, 200);
}

/**
 * Generate a full scene's lines for a given context. Exported for reuse by the
 * engine's deterministic demo path and by tests; scene.write is the task entry.
 */
export function generateScene(options = {}) {
  const genre = normalizeGenreValue(options.genre) || 'comedy';
  const bank = LINE_BANK[genre] || LINE_BANK.comedy;
  const sceneIndex = Math.max(0, Number(options.sceneIndex) || 0);
  const sceneCount = Math.max(1, Number(options.sceneCount) || sceneIndex + 1);
  const role = sceneRoleOf(sceneIndex, sceneCount);
  const beatSeq = BEAT_SEQUENCE[role];
  const targetSeconds = clamp(Math.round(Number(options.targetSeconds) || 30), 1, 3600);
  const cast = (options.sceneCast && options.sceneCast.length ? options.sceneCast : options.cast && options.cast.length ? options.cast : ['Alex']).map(c => (typeof c === 'string' ? c : c && (c.name || c.id)) || 'Alex');
  const castDetails = (options.castDetails || []).map(c => (typeof c === 'string' ? { name: c } : c));
  const seed = options.seed != null ? options.seed >>> 0 : hashString(`${genre}|${options.title || ''}|${sceneIndex}|${targetSeconds}`);
  const rng = mulberry32(mixSeed(seed, sceneIndex + 1));
  const seen = options.seen instanceof Set ? options.seen : new Set();
  const templateOffset = Number(options.templateOffset) || 0;
  const flatEntries = flatBankEntries(bank);
  const tagOpts = { block: 0, sceneIndex: 0, tags: GENRE_TAGS[genre] || null };
  const actionEvery = Math.max(0, Math.min(6, options.actionEvery ?? 4));
  const topicList = (options.topics && options.topics.length ? options.topics : GENRE_FALLBACK_TOPICS[genre].map(t => t.replace(/^the\s+/i, '').split(/\s+/)[0]));
  const topic = options.topic || topicList[0] || 'the plan';
  const topic2 = topicList[1] || topic;
  const prop = options.prop || 'clipboard';
  const place = options.location || 'studio';
  const title = options.title || 'Untitled';
  const theme = options.theme || GENRE_THEME[genre] || 'trust';
  const headline = (options.product || options.conceptTitle || title);
  const baseVars = {
    topic, topic2, place, prop, setShort: place, title, theme,
    product: headline, A: cast[0], B: cast[Math.min(1, cast.length - 1)], C: cast[Math.min(2, cast.length - 1)],
  };
  const shortT = targetSeconds < 12;
  const effectiveActionEvery = shortT ? 0 : actionEvery;
  const N = Math.max(shortT ? 3 : 3, Math.round(targetSeconds / 4.3));
  const count = Math.max(1, Math.min(N, targetSeconds));

  const actionFlags = new Array(count).fill(false);
  if (!shortT && effectiveActionEvery > 0 && count >= 3) {
    for (let j = 0; j < count; j++) {
      if (j === 0 || (j % effectiveActionEvery === effectiveActionEvery - 1 && j < count - 1)) actionFlags[j] = true;
    }
    let spoken = actionFlags.filter(f => !f).length;
    for (let j = count - 1; j >= 0 && spoken < Math.min(3, count); j--) {
      if (actionFlags[j]) { actionFlags[j] = false; spoken++; }
    }
  }

  // Tentative duration split to pick template length buckets.
  const weights = Array.from({ length: count }, (_, j) => (j === 0 ? 1.05 : j % 2 ? 0.92 : 1.06));
  const planned = planSplit(targetSeconds, weights);

  const hostGenres = new Set(['talk', 'news', 'documentary', 'educational']);
  const spokenTotal = actionFlags.filter(f => !f).length;
  const specs = [];
  let spokenIdx = 0;
  let speakerCursor = 0;
  for (let j = 0; j < count; j++) {
    const isAction = actionFlags[j];
    if (isAction) {
      const vars = { ...baseVars, A: cast[speakerCursor % cast.length], B: cast[(speakerCursor + 1) % cast.length] };
      const action = chooseActionTemplate(bank, vars, rng, seen, sceneIndex * 3 + j + (options.actionOffset || 0));
      specs.push({ spoken: false, action, planned: clamp(planned[j], 1, 4) });
      continue;
    }
    // Pick speaker.
    let speakerIdx;
    if (hostGenres.has(genre) && cast.length >= 2) {
      speakerIdx = spokenIdx % 2 === 0 ? 0 : 1 + ((spokenIdx >> 1) + sceneIndex) % (cast.length - 1);
    } else if (cast.length <= 2) {
      speakerIdx = (spokenIdx + sceneIndex) % cast.length;
    } else {
      speakerIdx = (spokenIdx + sceneIndex + speakerCursor) % cast.length;
      speakerCursor++;
    }
    const speaker = cast[speakerIdx];
    // Pick a different character for {B}.
    const otherIdx = cast.length > 1 ? (speakerIdx + 1 + ((spokenIdx + sceneIndex) % (cast.length - 1))) % cast.length : speakerIdx;
    const thirdIdx = cast.length > 2 ? (otherIdx + 1) % cast.length : otherIdx;
    const vars = { ...baseVars, A: speaker, B: cast[otherIdx], C: cast[thirdIdx] };
    const isFirstLine = spokenIdx === 0;
    const isLastSpoken = spokenIdx === spokenTotal - 1;
    const p = clamp(planned[j], 1, 12);
    // Global writer cursor: scenes with several beats walk the flat beat list in order;
    // a single-scene episode spreads its lines across the whole arc (setup -> button).
    const totalScenes = Math.max(sceneCount, sceneIndex + 1);
    const block = Math.max(1, Math.floor(flatEntries.length / totalScenes));
    const pos = templateOffset + sceneIndex * block + spokenIdx;
    let text; let beat;
    if (totalScenes === 1 || shortT) {
      // Single-scene episodes pick templates that fit each line's planned duration, walking the beat arc.
      beat = beatSeq[spokenIdx % beatSeq.length];
      text = chooseLineTemplate(bank, beat, planned[j], vars, rng, seen, templateOffset + spokenIdx * 3 + speakerIdx);
    } else {
      const picked = chooseFlatLine(flatEntries, pos, vars, rng, seen, { ...tagOpts, block, sceneIndex });
      text = picked.text; beat = picked.beat;
    }
    // Character voice tic, occasionally, without breaking length/pacing or uniqueness.
    const detail = castDetails.find(c => (c.name || c.id) === speaker);
    if (detail && detail.tics && p >= 4 && charLen(text) < 210 && rng() < 0.28) {
      const lowered = /^I\b/.test(text) ? text : `${text[0].toLowerCase()}${text.slice(1)}`;
      const withTic = rng() < 0.5 ? `${detail.tics.open} ${lowered}` : `${text.replace(/[.!?]+$/, '')}${detail.tics.close}${/[.!?]$/.test(text) ? text.slice(-1) : '.'}`;
      const cleanTic = finalizeLine(withTic);
      if (cleanTic && cleanTic.length <= MAX_LINE_CHARS && lineBounds({ spoken: true, text: cleanTic }).min <= Math.max(2, planned[j]) && !seen.has(normalizeLineKey(cleanTic))) { seen.add(normalizeLineKey(cleanTic)); text = cleanTic; }
    }
    const emotion = ({ first: 'warm', middle: pickOne(['neutral', 'suspicious', 'nervous', 'warm'], sceneIndex + spokenIdx), last: 'triumphant', single: 'warm' })[role];
    const gesture = pickOne(['present', 'point', 'nod', 'wave', 'think', 'auto'], spokenIdx + sceneIndex + speakerIdx);
    specs.push({ spoken: true, speaker, speakerIdx, text, emotion: isLastSpoken ? emotion : pickOne([emotion, 'neutral', 'warm'], spokenIdx + speakerIdx), gesture, ...(j === 1 || j === 5 ? { prop } : {}) });
    spokenIdx++;
  }

  // Filler factories used only if the planned scene is short on duration capacity.
  let actionFillCursor = 0;
  const makeFillerDialogue = (i) => {
    const speakerIdx = (i + sceneIndex) % cast.length;
    const speaker = cast[speakerIdx];
    const otherIdx = cast.length > 1 ? (speakerIdx + 1) % cast.length : speakerIdx;
    const vars = { ...baseVars, A: speaker, B: cast[otherIdx], C: cast[Math.min(2, cast.length - 1)] };
    let text = finalizeLine(fillTemplate(pickOne(FILLER_LINES, templateOffset + i), vars, rng));
    if (seen.has(normalizeLineKey(text))) text = chooseLineTemplate(bank, 'escalate', 5, vars, rng, seen, templateOffset + i);
    else seen.add(normalizeLineKey(text));
    return { spoken: true, speaker, speakerIdx, text, emotion: 'neutral', gesture: 'auto', filler: true };
  };
  const makeFillerActionText = (i) => concreteVisualBusiness({ location: options.location || options.sceneLocation || 'set' }, i + actionFillCursor++);

  const balanced = balanceLines(specs, targetSeconds, makeFillerDialogue, makeFillerActionText);
  const lines = balanced.map((spec, j) => {
    const id = `${options.sceneId || `scene-${sceneIndex + 1}`}-l${j + 1}`;
    if (!spec.spoken) return { id, sceneId: options.sceneId || `scene-${sceneIndex + 1}`, speaker: null, text: '', duration: spec.duration, action: spec.action, silent: true, kind: 'action' };
    return {
      id, sceneId: options.sceneId || `scene-${sceneIndex + 1}`, speaker: spec.speaker, text: spec.text, duration: spec.duration,
      ...(spec.action ? { action: spec.action } : {}), ...(spec.emotion ? { emotion: spec.emotion } : {}),
      ...(spec.gesture ? { gesture: spec.gesture } : {}), ...(spec.prop ? { prop: spec.prop } : {}), kind: 'dialogue',
    };
  });
  const speakersUsed = [...new Set(lines.filter(l => l.speaker != null).map(l => l.speaker))];
  return { lines, speakers: speakersUsed, targetSeconds, totalSeconds: lines.reduce((a, l) => a + l.duration, 0) };
}

const LOCATION_LABELS = {
  street: 'street', restaurant: 'restaurant', studio: 'studio', cafe: 'cafe', park: 'park',
  apartment: 'apartment', kitchen: 'kitchen', banquet: 'banquet', classroom: 'classroom', library: 'library',
};
const LOCATION_PROPS = {
  street: [['sign', 'CORNER NOTICE'], ['bench', ''], ['lamp', ''], ['phone', '']],
  restaurant: [['table', ''], ['chair', ''], ['cup', ''], ['tray', '']],
  studio: [['mic', ''], ['sign', 'ON AIR'], ['lamp', ''], ['chair', '']],
  cafe: [['cup', ''], ['counter', ''], ['table', ''], ['lamp', '']],
  park: [['bench', ''], ['plant', ''], ['balloons', ''], ['sign', 'PARK RULES']],
  apartment: [['chair', ''], ['lamp', ''], ['phone', ''], ['box', '']],
  kitchen: [['pot', ''], ['ladle', ''], ['bowl', ''], ['table', '']],
  banquet: [['cake', ''], ['balloons', ''], ['bouquet', ''], ['tray', '']],
  classroom: [['table', ''], ['chair', ''], ['clipboard', 'LESSON PLAN'], ['plant', '']],
  library: [['table', ''], ['lamp', ''], ['box', 'ARCHIVE'], ['sign', 'QUIET PLEASE']],
};

function propsForScene(location, topic, sceneIndex, rng) {
  const list = LOCATION_PROPS[location] || LOCATION_PROPS.studio;
  const picked = [];
  for (let k = 0; k < list.length && picked.length < 3; k++) {
    const [kind, label] = list[(k + sceneIndex + (rng() * list.length | 0)) % list.length];
    if (picked.some(p => p.kind === kind)) continue;
    const finalLabel = label || (kind === 'sign' || kind === 'clipboard' ? truncateAtWord(String(topic || 'NOTICE').toUpperCase().replace(/[^A-Z0-9 ]/g, ''), 18) || 'NOTICE' : '');
    picked.push({ id: `prop-${picked.length + 1}`, kind, x: 640, y: 610, label: finalLabel });
  }
  return picked;
}

// ---------------------------------------------------------------------------
// Screenplay statistics, objective review and deterministic repair
// ---------------------------------------------------------------------------
function toCharacterList(input) {
  const raw = Array.isArray(input) ? input
    : Array.isArray(input && input.characters) ? input.characters
    : Array.isArray(input && input.cast) ? input.cast
    : Array.isArray(input && input.cast && input.cast.characters) ? input.cast.characters
    : Array.isArray(input && input.castResult && input.castResult.characters) ? input.castResult.characters
    : Array.isArray(input && input.creative && input.creative.characters) ? input.creative.characters
    : [];
  const out = [];
  raw.forEach((c, i) => {
    if (typeof c === 'string') { out.push({ id: slugify(c, 'char'), name: c }); return; }
    if (!c || typeof c !== 'object') return;
    const name = readString(c.name, c.id) || `Character ${i + 1}`;
    out.push({ ...c, id: c.id || slugify(name, 'char'), name });
  });
  return out;
}

function speakerKey(value) {
  if (value == null) return '';
  if (typeof value === 'object') return String(value.name || value.id || '').trim().toLowerCase();
  return String(value).trim().toLowerCase();
}

function normalizeScenesInput(input, extra) {
  let source = input;
  if (source && !Array.isArray(source) && typeof source === 'object') {
    source = Array.isArray(source.scenes) ? source.scenes : Array.isArray(extra?.scenes) ? extra.scenes : Array.isArray(source.screenplay?.scenes) ? source.screenplay.scenes : [];
  }
  if (!Array.isArray(source)) source = [];
  // A flat list of lines is treated as one scene.
  if (source.length && !source.some(s => s && Array.isArray(s.lines)) && source.some(s => s && typeof s === 'object' && 'duration' in s && 'text' in s)) {
    return [{ id: 'scene-1', lines: source.map(s => ({ ...s })) }];
  }
  return source.filter(s => s && typeof s === 'object').map((s, i) => ({ ...s, id: s.id || `scene-${i + 1}`, lines: Array.isArray(s.lines) ? s.lines : [] }));
}

function spokenTextOf(line) {
  const direct = String(line?.text || line?.dialogue || line?.say || line?.line || '').trim();
  if (direct) return direct;
  const action = String(line?.action ?? '').trim();
  const speaker = line?.speaker;
  const hasSpeaker = speaker != null && speaker !== '' && speaker !== -1;
  if (hasSpeaker && action && !isStageDirectionText(action) && /[A-Za-z]/.test(action)) return action;
  return '';
}

function isActionLine(line) {
  if (!line || typeof line !== 'object') return true;
  const spoken = spokenTextOf(line);
  const hasSpeaker = line.speaker != null && line.speaker !== '' && line.speaker !== -1;
  if (hasSpeaker && spoken && !isStageDirectionText(spoken)) return false;
  if (line.silent === true || line.kind === 'action') return true;
  return line.speaker == null || line.speaker === '' || line.speaker === -1;
}

export function isStageDirectionText(text) {
  const s = String(text ?? '').trim();
  if (!s) return false;
  return /^(push in|pull back|pan |tilt |zoom |cut to|close[- ]?up|wide shot|the camera|camera |we see |dolly |track |insert on)\b/i.test(s)
    || /\b(push in on|camera (pans|pushes|zooms|cuts|holds)|stage direction|dramatic zoom)\b/i.test(s);
}

const STOCK_LINE_PATTERNS = [
  /^it can wait\.?$/i, /^not tonight\.?$/i, /^we should go\.?$/i, /^tell me plainly\.?$/i,
  /^i am listening\.?$/i, /^that is enough\.?$/i, /^let us try again\.?$/i, /^keep it steady\.?$/i,
  /^open the door\.?$/i, /^we have time\.?$/i, /^say it simpler\.?$/i, /^stay close\.?$/i,
  /tell me again why the .+ is sitting in the middle of the /i,
  /we still have time to fix the /i,
];

export function isStockDialogue(text) {
  const s = String(text ?? '').trim();
  if (!s) return false;
  return STOCK_LINE_PATTERNS.some(re => re.test(s));
}

const FILLER_DIALOGUE = [
  /^(okay|ok|yeah|yes|right|sure|fine|alright|got it|i see|uh[- ]huh)\.?$/i,
  /^(that'?s interesting|sounds good|makes sense|fair enough)\.?$/i,
];
const EXPOSITION_PATTERNS = [
  /\bas you know\b/i, /\blet me explain\b/i, /\bthe reason is\b/i, /\bfor those who don'?t know\b/i,
  /\bour mission is to\b/i, /\bwe have been\b.+\bfor \d+ years\b/i,
];
const ACTION_DIALOGUE = [
  /\bi(?:'m| am) (walking|running|picking|opening|closing|sitting|standing)\b/i,
  /\bi (pick|picked|open|opened|walk|walked|grab|grabbed) (up )?(the|a|an)\b/i,
];
const JOKE_EXPLAIN = [/\bget it\??$/i, /\bthat(?:'?s| is) funny because\b/i, /\bthe joke is\b/i, /\bin other words\b/i];
const STOCK_ENDINGS = [
  /\band that'?s (the|our) story\b/i, /\bthanks for watching\b/i, /\bthe end\.?$/i,
  /\band they lived happily ever after\b/i, /\bwhat a day\b/i,
];

function spokenLinesOf(scenes) {
  const out = [];
  for (const scene of scenes) {
    for (const [i, line] of (scene.lines || []).entries()) {
      if (!line || isActionLine(line) || isStageDirectionText(line.text)) continue;
      const text = String(line.text ?? '').trim();
      if (!text) continue;
      out.push({ sceneId: scene.id, line, text, index: i, speaker: speakerKey(line.speaker) });
    }
  }
  return out;
}

export function detectWritingQualityIssues(input = {}) {
  const scenes = normalizeScenesInput(input.scenes, input);
  const issues = [];
  const add = (code, severity, line, message, sceneId = null) => issues.push({ code, severity, sceneId, line, message });
  const spoken = spokenLinesOf(scenes);
  const jokeKeys = new Map();
  const voice = new Map();

  spoken.forEach((row, idx) => {
    const { text, sceneId } = row;
    if (isStockDialogue(text) || FILLER_DIALOGUE.some(re => re.test(text))) {
      add('generic_filler', 'warning', idx, `Line uses generic filler dialogue ("${truncateAtWord(text, 40)}").`, sceneId);
    }
    if (EXPOSITION_PATTERNS.some(re => re.test(text)) || (wordCount(text) >= 28 && /\b(because|therefore|history|mission)\b/i.test(text))) {
      add('excessive_exposition', 'warning', idx, `Line dumps exposition instead of dramatizing it ("${truncateAtWord(text, 40)}").`, sceneId);
    }
    if (ACTION_DIALOGUE.some(re => re.test(text))) {
      add('action_dialogue', 'warning', idx, `Dialogue describes a visible action that should be staged silently ("${truncateAtWord(text, 40)}").`, sceneId);
    }
    if (JOKE_EXPLAIN.some(re => re.test(text))) {
      add('explained_joke', 'warning', idx, `A joke is explained after the punchline ("${truncateAtWord(text, 40)}").`, sceneId);
    }
    if (STOCK_ENDINGS.some(re => re.test(text))) {
      add('stock_ending', 'warning', idx, `Stock concluding phrase ("${truncateAtWord(text, 40)}").`, sceneId);
    }
    const prev = spoken[idx - 1];
    if (prev) {
      const a = normalizeLineKey(prev.text);
      const b = normalizeLineKey(text);
      if (a && b && (a === b || (b.includes(a) && a.split(' ').length >= 3))) {
        add('echo_line', 'warning', idx, `Character repeats the previous line ("${truncateAtWord(text, 40)}").`, sceneId);
      }
      if (/^(yes|yeah|right|exactly|i agree|true|of course)\b/i.test(text) && /^(yes|yeah|right|exactly|i agree|true|of course)\b/i.test(prev.text)) {
        add('empty_agreement', 'warning', idx, 'Characters agree without adding information or conflict.', sceneId);
      }
    }
    const jokeKey = normalizeLineKey(text).replace(/\b(the|a|an)\b/g, '').trim();
    if (jokeKey.split(' ').length >= 4) {
      if (jokeKeys.has(jokeKey)) add('repetitive_joke', 'warning', idx, `Joke or beat repeats an earlier line.`, sceneId);
      else jokeKeys.set(jokeKey, idx);
    }
    if (row.speaker) {
      if (!voice.has(row.speaker)) voice.set(row.speaker, []);
      voice.get(row.speaker).push(text);
    }
  });

  if (voice.size >= 2) {
    const signatures = [...voice.entries()].map(([speaker, lines]) => ({
      speaker,
      avg: lines.reduce((n, t) => n + wordCount(t), 0) / lines.length,
      vocab: new Set(lines.flatMap(t => normalizeLineKey(t).split(' ').filter(Boolean))),
    }));
    for (let i = 0; i < signatures.length; i++) {
      for (let j = i + 1; j < signatures.length; j++) {
        const a = signatures[i]; const b = signatures[j];
        const inter = [...a.vocab].filter(w => b.vocab.has(w)).length;
        const union = new Set([...a.vocab, ...b.vocab]).size || 1;
        if (Math.abs(a.avg - b.avg) < 0.6 && inter / union > 0.72 && a.vocab.size >= 6) {
          add('identical_voices', 'warning', null, `${a.speaker} and ${b.speaker} share nearly identical speaking styles.`);
        }
      }
    }
  }

  if (scenes.length) {
    const last = scenes[scenes.length - 1];
    const lastSpoken = (last.lines || []).filter(l => l && !isActionLine(l) && String(l.text ?? '').trim());
    const lastSilent = (last.lines || []).filter(l => l && (isActionLine(l) || l.silent));
    if (lastSpoken.length < 1 && lastSilent.length < 1) {
      add('abrupt_ending', 'warning', null, 'The final scene has no spoken payoff or silent visual beat.', last.id);
    } else if (lastSpoken.length === 1 && lastSilent.length === 0 && STOCK_ENDINGS.some(re => re.test(lastSpoken[0].text))) {
      add('payoff_missing', 'warning', null, 'The ending uses a stock closer instead of a payoff.', last.id);
    }
  }

  return issues;
}

export function polishScreenplay(input = {}) {
  const scenes = cloneJson(normalizeScenesInput(input.scenes, input));
  const issues = detectWritingQualityIssues({ ...input, scenes });
  const dialogueQuality = analyzeDialogueQuality({ ...input, scenes });
  const writingGuidance = buildDialogueWritingGuidance({ ...input, scenes });
  const repairs = [];
  // Polish never replaces authored dialogue with stock filler. It only records
  // targeted notes and converts visible-action dialogue into silent beats when
  // the spoken text is purely descriptive. Creative diagnostics travel with the
  // result so editorial revision can act on them.
  for (const issue of issues) {
    if (issue.code !== 'action_dialogue' || issue.line == null) continue;
    let ordinal = 0;
    for (const scene of scenes) {
      for (const line of scene.lines || []) {
        if (!line || isActionLine(line) || !String(line.text ?? '').trim()) continue;
        if (ordinal === issue.line && ACTION_DIALOGUE.some(re => re.test(line.text))) {
          const original = line.text;
          line.action = original;
          line.text = '';
          line.silent = true;
          line.kind = 'action';
          line.speaker = null;
          repairs.push({ code: issue.code, action: 'silent_action', sceneId: scene.id, line: issue.line, message: `Moved visible action out of dialogue: "${truncateAtWord(original, 40)}".` });
        }
        ordinal++;
      }
    }
  }
  const diagnosticIssues = (dialogueQuality.issues || []).map(issue => ({
    code: issue.code,
    severity: issue.severity || 'warning',
    sceneId: issue.sceneId ?? null,
    line: issue.line ?? null,
    message: issue.message,
  }));
  return {
    scenes,
    issues: [...issues, ...diagnosticIssues],
    repairs,
    authoredDialoguePreserved: true,
    dialogueQuality,
    writingGuidance,
  };
}

function buildStats(scenes, extras = {}) {
  let lines = 0; let spokenLines = 0; let silentLines = 0; let duration = 0; let chars = 0; let spokenDuration = 0; let words = 0; let cpsSum = 0; let cpsCount = 0; let maxCps = 0;
  const speakers = new Set();
  for (const scene of scenes) {
    for (const line of scene.lines || []) {
      lines++;
      const d = Number(line.duration);
      if (Number.isFinite(d) && d > 0) duration += d;
      if (isActionLine(line)) { silentLines++; continue; }
      spokenLines++;
      const text = String(line.text ?? '');
      const c = charLen(text);
      const w = wordCount(text);
      chars += c; words += w;
      const key = speakerKey(line.speaker);
      if (key) speakers.add(key);
      if (Number.isFinite(d) && d > 0) {
        spokenDuration += d;
        const cps = c / d;
        cpsSum += cps; cpsCount++;
        if (cps > maxCps) maxCps = cps;
      }
    }
  }
  const stats = {
    scenes: scenes.length, lines, spokenLines, silentLines,
    durationSeconds: round2(duration), words, chars,
    avgCps: spokenDuration > 0 ? round2(chars / spokenDuration) : 0,
    maxCps: round2(maxCps),
    avgWpm: spokenDuration > 0 ? round1((words * 60) / spokenDuration) : 0,
    avgLineSeconds: lines ? round2(duration / lines) : 0,
    speakers: [...speakers],
  };
  if (extras.targetDuration != null) { stats.targetDuration = extras.targetDuration; stats.toleranceSeconds = extras.toleranceSeconds; stats.deltaSeconds = round2(duration - extras.targetDuration); }
  return stats;
}

/**
 * Screenplay statistics for an array of scenes (or one scene / a flat line list).
 */
export function screenplayStats(scenes) {
  const normalized = normalizeScenesInput(scenes);
  return buildStats(normalized);
}

/**
 * Objective deterministic screenplay review.
 * @param {{scenes:any[], characters?:any[], targetDuration?:number, concept?:object, outline?:object}} input
 * @returns {{verdict:'accept'|'revise', issues:Array<{code:string,severity:string,sceneId:string|null,line:number|null,message:string}>, stats:object}}
 */
export function reviewScreenplay(input = {}) {
  const scenes = normalizeScenesInput(input.scenes, input);
  const characters = toCharacterList(input.characters);
  const outlineScenes = Array.isArray(input.outline?.scenes) ? input.outline.scenes : Array.isArray(input.outline) ? input.outline : [];
  const targetRaw = Number(input.targetDuration ?? input.durationSeconds ?? input.outline?.durationSeconds ?? input.concept?.format?.durationSeconds);
  const targetDuration = Number.isFinite(targetRaw) && targetRaw > 0 ? targetRaw : null;
  const tolerance = targetDuration != null ? Math.max(DURATION_TOLERANCE_SECONDS, targetDuration * DURATION_TOLERANCE_RATIO) : null;
  const issues = [];
  const add = (code, severity, line, message, sceneId = null, extra = {}) => issues.push({ code, severity, sceneId, line, message, ...extra });

  // Roster: explicit characters first, otherwise scene casts, otherwise unknown.
  const roster = new Map();
  for (const c of characters) {
    if (c.id) roster.set(speakerKey(c.id), c.name);
    roster.set(speakerKey(c.name), c.name);
  }
  if (!roster.size) {
    for (const s of scenes) for (const entry of Array.isArray(s.cast) ? s.cast : []) {
      const k = speakerKey(entry);
      if (k) roster.set(k, typeof entry === 'string' ? entry : entry.name || entry.id);
    }
  }

  if (!scenes.length) add('missing_scenes', 'error', null, 'The screenplay has no scenes.');
  const sceneById = new Map();
  for (const s of scenes) sceneById.set(s.id, s);

  if (outlineScenes.length) {
    for (const os of outlineScenes) {
      const id = os.id || os.sceneId;
      if (!id) continue;
      const found = sceneById.get(id);
      if (!found) add('missing_scene', 'error', null, `Outline scene ${id}${os.title ? ` ("${os.title}")` : ''} is missing from the screenplay.`, id);
      else if (!found.lines.length) add('missing_scene', 'error', null, `Outline scene ${id} has no lines in the screenplay.`, id);
    }
  }

  let ordinal = 0;
  const seenText = new Map();
  let spokenLines = 0;
  for (const scene of scenes) {
    if (!scene.lines.length) {
      if (!outlineScenes.some(os => (os.id || os.sceneId) === scene.id)) add('empty_scene', 'error', null, `Scene ${scene.id} has no lines.`, scene.id);
      continue;
    }
    const declaredCast = Array.isArray(scene.cast) && scene.cast.length ? new Set(scene.cast.map(speakerKey).filter(Boolean)) : null;
    const spokeInScene = new Set();
    if (declaredCast && roster.size) {
      for (const entry of scene.cast) {
        const k = speakerKey(entry);
        if (k && !roster.has(k)) add('scene_cast_unknown', 'warning', null, `Scene ${scene.id} lists "${typeof entry === 'string' ? entry : entry.name || entry.id}", who is not in the character list.`, scene.id);
      }
    }
    for (const line of scene.lines) {
      const idx = ordinal++;
      if (!line || typeof line !== 'object') { add('empty_line', 'error', idx, 'Line is not an object.', scene.id); continue; }
      const d = Number(line.duration);
      if (!Number.isFinite(d) || d < MIN_LINE_SECONDS || d > MAX_LINE_SECONDS) {
        add('duration_bounds', 'error', idx, `Line ${idx + 1} duration must be between 1 and 30 seconds (got ${line.duration}).`, scene.id);
      }
      if (line.sceneId != null && line.sceneId !== scene.id) {
        add('unknown_scene', 'error', idx, `Line ${idx + 1} references scene "${line.sceneId}" but sits in scene "${scene.id}".`, scene.id);
      }
      const text = String(line.text ?? '');
      const c = charLen(text);
      if (c > MAX_LINE_CHARS) add('line_too_long', (input.preserveAuthored === true || input.nonDestructive === true) ? 'warning' : 'error', idx, `Line ${idx + 1} has ${c} characters (max ${MAX_LINE_CHARS}).`, scene.id);
      if (isActionLine(line) || isStageDirectionText(text)) {
        const action = String(line.action ?? '').trim();
        if (!action && !text.trim()) add('empty_line', 'error', idx, `Action line ${idx + 1} has neither text nor an action description.`, scene.id);
        if (!isActionLine(line) && isStageDirectionText(text)) add('stage_direction_dialogue', 'error', idx, `Line ${idx + 1} is a camera/stage direction stored as spoken dialogue.`, scene.id);
        continue;
      }
      if (isStockDialogue(text)) add('stock_dialogue', 'warning', idx, `Line ${idx + 1} uses stock/filler-bank dialogue ("${truncateAtWord(text, 40)}").`, scene.id);
      spokenLines++;
      const speaker = speakerKey(line.speaker);
      const known = roster.size ? roster.has(speaker) : true;
      if (!known) add('unknown_speaker', 'error', idx, `Line ${idx + 1} has unknown speaker "${typeof line.speaker === 'object' ? line.speaker?.name || line.speaker?.id : line.speaker}".`, scene.id);
      if (!text.trim()) {
        add('empty_line', 'error', idx, `Spoken line ${idx + 1} has no text.`, scene.id);
        continue;
      }
      // Pacing (only meaningful when duration is valid).
      if (Number.isFinite(d) && d >= MIN_LINE_SECONDS) {
        const cps = c / d;
        const wpm = (wordCount(text) * 60) / d;
        if (cps > MAX_CPS) add('pacing', 'error', idx, `Line ${idx + 1} runs at ${round1(cps)} characters/s (max ${MAX_CPS}); needs at least ${Math.ceil(c / MAX_CPS)} s.`, scene.id, { actual: round1(cps), limit: MAX_CPS });
        if (wpm > MAX_WPM) add('pace_wpm', 'error', idx, `Line ${idx + 1} runs at ${Math.round(wpm)} words/min (max ${MAX_WPM}); slow it down or shorten it.`, scene.id, { actual: Math.round(wpm), limit: MAX_WPM });
        else if (d >= 5 && wpm < MIN_WPM) add('pace_wpm', 'error', idx, `Line ${idx + 1} drags at ${Math.round(wpm)} words/min over ${d}s (min ${MIN_WPM}); shorten the duration or add words.`, scene.id, { actual: Math.round(wpm), limit: MIN_WPM });
      }
      const key = normalizeLineKey(text);
      if (key && seenText.has(key)) add('repeat_line', 'error', idx, `Line ${idx + 1} repeats line ${seenText.get(key) + 1} ("${truncateAtWord(text, 40)}").`, scene.id);
      else if (key) seenText.set(key, idx);
      if (!known) continue;
      spokeInScene.add(speaker);
      if (declaredCast && !declaredCast.has(speaker)) {
        add('scene_cast_mismatch', 'error', idx, `Line ${idx + 1}: "${roster.get(speaker) || speaker}" speaks in scene ${scene.id} but is not in that scene's cast list.`, scene.id);
      }
    }
    if (declaredCast) {
      for (const entry of scene.cast) {
        const k = speakerKey(entry);
        if (k && roster.has(k) && !spokeInScene.has(k)) {
          add('scene_cast_unused', 'warning', null, `Scene ${scene.id} lists "${roster.get(k) || entry}" but gives them no spoken line.`, scene.id);
        }
      }
    }
    const sceneSpoken = scene.lines.filter(l => l && !isActionLine(l) && String(l.text ?? '').trim()).length;
    if (sceneSpoken > 0 && sceneSpoken < 2) add('too_few_scene_lines', 'warning', null, `Scene ${scene.id} has only ${sceneSpoken} spoken line; the payoff may be missing.`, scene.id);
  }

  if (scenes.length) {
    const last = scenes[scenes.length - 1];
    const lastSpoken = (last.lines || []).filter(l => l && !isActionLine(l) && String(l.text ?? '').trim());
    if (lastSpoken.length < 2) add('lost_payoff', 'warning', null, `The final scene has ${lastSpoken.length} spoken line${lastSpoken.length === 1 ? '' : 's'}; the payoff may have been lost.`, last.id);
  }

  const silentReview = input.allowSilentEpisode === true
    || /\b(silent(?:\s+visual)?(?:\s+comedy)?|visual comedy|physical comedy|mime|pantomime|wordless)\b/i.test(writingPolicyBlob(input, {}));
  if (!silentReview && spokenLines < 3) add('too_few_lines', 'error', null, `Only ${spokenLines} spoken line${spokenLines === 1 ? '' : 's'}; at least 3 are required.`);
  else if (!silentReview && targetDuration != null) {
    const minSpoken = Math.ceil(targetDuration / 12);
    if (spokenLines < minSpoken) add('too_few_lines', 'error', null, `Only ${spokenLines} spoken lines for a ${targetDuration}s target (expected at least ${minSpoken}).`);
  }

  const stats = buildStats(scenes, { targetDuration, toleranceSeconds: tolerance == null ? null : round2(tolerance) });
  if (targetDuration != null) {
    const delta = stats.durationSeconds - targetDuration;
    if (Math.abs(delta) > tolerance + 1e-9) {
      add('duration_mismatch', 'error', null, `Total duration is ${stats.durationSeconds}s, ${Math.abs(round1(delta))}s ${delta > 0 ? 'over' : 'under'} the ${targetDuration}s target (tolerance ±${round1(tolerance)}s).`, null, { deltaSeconds: round2(delta), targetDuration, toleranceSeconds: round2(tolerance) });
    }
    // Per-scene target drift (warnings only).
    for (const os of outlineScenes) {
      const target = Number(os.targetSeconds);
      const found = sceneById.get(os.id || os.sceneId);
      if (!found || !Number.isFinite(target) || target <= 0) continue;
      const actual = (found.lines || []).reduce((a, l) => a + (Number.isFinite(Number(l.duration)) ? Number(l.duration) : 0), 0);
      if (Math.abs(actual - target) > Math.max(4, target * 0.3) + 1e-9) {
        add('scene_duration', 'warning', null, `Scene ${found.id} runs ${round1(actual)}s against a ${target}s target.`, found.id, { actualSeconds: round2(actual), targetSeconds: target });
      }
    }
  }
  for (const issue of detectWritingQualityIssues({ scenes, characters })) issues.push(issue);
  const hasError = issues.some(i => i.severity === 'error');
  return { verdict: hasError ? 'revise' : 'accept', issues, stats };
}

function cloneJson(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }

const REPAIR_LINES = [
  'Let us take a breath and look at the {topic} again, {B}.',
  'I did not expect the {prop} to matter this much, {B}.',
  'We still have a little time before anyone checks the {place}.',
  'Tell me honestly, {B}: what happens if the {topic} fails tonight?',
  'The {place} is quiet, which usually means the {topic} is about to surprise us.',
  'You can keep the secret, {B}, but I would rather hear it from you.',
  'One step at a time, starting with whatever is inside the {prop}.',
  'If we are wrong about the {topic}, at least we will be wrong together.',
  'I came here to finish this properly, and I am not leaving yet.',
  'Nobody has to decide right now, but somebody has to say something true.',
];

const SHORT_REPAIR_LINES = ['It can wait.', 'Not tonight.', 'We should go.', 'Tell me plainly.', 'I am listening.', 'That is enough.', 'Let us try again.', 'Keep it steady.', 'Open the door.', 'We have time.', 'Say it simpler.', 'Stay close.'];

function repairLineText(template, vars, n) {
  const text = finalizeLine(fillTemplate(template, vars, mulberry32(mixSeed(hashString(template), n + 1))));
  return text;
}

function writingPolicyBlob(input = {}, context = {}) {
  return [
    input.mode, input.writingMode, input.repairMode, input.genre, input.brief,
    input.concept?.genre, input.concept?.tone, input.concept?.logline, input.concept?.premise,
    input.concept?.humor, input.concept?.humour, input.humor, input.humour,
    context.genre, context.tone, context.title,
  ].filter(Boolean).join(' ');
}

function resolveRepairPolicy(input = {}, context = {}, scenes = []) {
  const mode = String(input.mode || input.writingMode || input.repairMode || '').trim().toLowerCase();
  const blob = writingPolicyBlob(input, context);
  const silentHint = input.allowSilentEpisode === true
    || mode === 'silent'
    || /\b(silent(?:\s+visual)?(?:\s+comedy)?|visual comedy|physical comedy|mime|pantomime|wordless)\b/i.test(blob);
  const preserveModes = new Set(['canonical', 'creative', 'silent', 'preserve', 'authored']);
  const preserveAuthored = input.preserveAuthored === true
    || input.nonDestructive === true
    || preserveModes.has(mode);
  const spokenCount = scenes.reduce((n, scene) => n + (scene.lines || []).filter(l => l && !isActionLine(l) && String(l.text ?? '').trim()).length, 0);
  const actionCount = scenes.reduce((n, scene) => n + (scene.lines || []).filter(l => l && isActionLine(l)).length, 0);
  const allowSilentEpisode = silentHint || (preserveAuthored && spokenCount < 3 && (spokenCount === 0 || actionCount > 0));
  const exceptions = Array.isArray(input.stylisticExceptions) ? input.stylisticExceptions.map(x => String(x).toLowerCase()) : [];
  const allowCallbacks = input.allowCallbacks === true
    || preserveAuthored
    || exceptions.some(x => /callback|repeat/.test(x));
  const preserveUnknownSpeakers = input.preserveUnknownSpeakers === true
    || preserveAuthored
    || mode === 'canonical';
  return {
    mode,
    preserveAuthored,
    allowSilentEpisode,
    allowCallbacks,
    preserveUnknownSpeakers,
    actionMaxSeconds: (preserveAuthored || allowSilentEpisode) ? MAX_LINE_SECONDS : 4,
    padWithDialogue: !(preserveAuthored || allowSilentEpisode),
    injectMinimumSpoken: !(allowSilentEpisode || (preserveAuthored && spokenCount < 3)),
  };
}

function originalSpeakerLabel(speaker) {
  if (speaker == null) return '';
  if (typeof speaker === 'object') return String(speaker.name || speaker.id || '').trim();
  return String(speaker).trim();
}

/**
 * Deterministic, targeted screenplay repair. Never mutates the input.
 * @param {{scenes:any[], characters?:any[], targetDuration?:number, concept?:object, outline?:object, issues?:any[]}} input
 * @returns {{scenes:any[], repairs:Array<{code:string, action:string, sceneId:string|null, line:number|null, message:string}>}}
 */
export function repairScreenplay(input = {}) {
  const scenesIn = normalizeScenesInput(input.scenes, input);
  const outlineScenes = Array.isArray(input.outline?.scenes) ? input.outline.scenes : Array.isArray(input.outline) ? input.outline : [];
  const targetRaw = Number(input.targetDuration ?? input.durationSeconds ?? input.outline?.durationSeconds ?? input.concept?.format?.durationSeconds);
  const targetDuration = Number.isFinite(targetRaw) && targetRaw > 0 ? Math.round(targetRaw) : null;
  const characters = toCharacterList(input.characters);
  const repairs = [];
  const repair = (code, action, sceneId, line, message) => repairs.push({ code, action, sceneId, line, message });

  const context = creativeContext({ brief: input.brief?.raw || input.brief || input.concept?.logline || input.concept?.title || input.concept?.premise || '', concept: input.concept, characters: input.characters || characters }, {});
  const genre = normalizeGenreValue(context.genre) || 'comedy';
  const policy = resolveRepairPolicy(input, context, scenesIn);
  const bank = LINE_BANK[genre] || LINE_BANK.comedy;
  const topic = context.topics[0] || GENRE_FALLBACK_TOPICS[genre][0].replace(/^the\s+/, '');
  const allNames = characters.length ? characters.map(c => c.name) : [...new Set(scenesIn.flatMap(s => (Array.isArray(s.cast) ? s.cast : []).map(e => typeof e === 'string' ? e : e?.name).filter(Boolean)))];
  const reservedKeys = new Set();
  for (const s of scenesIn) for (const l of s.lines || []) { if (!isActionLine(l)) { const k = normalizeLineKey(l.text); if (k) reservedKeys.add(k); } }
  const seenKeys = new Set();

  // Work on a normalized deep copy; add outline scenes that are missing entirely.
  let work = cloneJson(scenesIn).map((s, i) => ({ ...s, id: s.id || `scene-${i + 1}`, index: s.index ?? i, lines: Array.isArray(s.lines) ? s.lines : [] }));
  if (!work.length && (targetDuration != null || outlineScenes.length)) {
    const base = outlineScenes.length ? outlineScenes : [{ id: 'scene-1', title: 'Scene 1', location: 'studio', lighting: 'day', cast: allNames.slice(0, 3), targetSeconds: targetDuration || 10 }];
    work = base.map((os, i) => ({ id: os.id || `scene-${i + 1}`, index: i, title: os.title || `Scene ${i + 1}`, location: LOCATION_VOCAB.includes(os.location) ? os.location : 'studio', lighting: LIGHTING_VALUES.includes(os.lighting) ? os.lighting : 'day', cast: Array.isArray(os.cast) ? os.cast.map(e => typeof e === 'string' ? e : e?.name).filter(Boolean) : [], set: os.set || '', lines: [] }));
    repair('missing_scene', 'create_scenes', null, null, `Created ${work.length} scene(s) from the outline because the screenplay had none.`);
  } else if (outlineScenes.length) {
    for (const os of outlineScenes) {
      const id = os.id || os.sceneId;
      if (!id || work.some(s => s.id === id)) continue;
      work.push({ id, index: work.length, title: os.title || id, location: LOCATION_VOCAB.includes(os.location) ? os.location : 'studio', lighting: LIGHTING_VALUES.includes(os.lighting) ? os.lighting : 'day', cast: Array.isArray(os.cast) ? os.cast.map(e => typeof e === 'string' ? e : e?.name).filter(Boolean) : [], set: os.set || '', lines: [] });
      repair('missing_scene', 'add_scene', id, null, `Added missing outline scene ${id}.`);
    }
  }

  const rosterKeys = new Set();
  for (const c of characters) { rosterKeys.add(speakerKey(c.id)); rosterKeys.add(speakerKey(c.name)); }
  const nameById = new Map();
  for (const c of characters) { nameById.set(speakerKey(c.id), c.name); nameById.set(speakerKey(c.name), c.name); }

  let globalOrdinal = 0;
  for (let si = 0; si < work.length; si++) {
    const scene = work[si];
    scene.id = scene.id || `scene-${si + 1}`;
    if (!LOCATION_VOCAB.includes(scene.location)) scene.location = LOCATION_VOCAB.includes(context.primaryLocation) ? context.primaryLocation : 'studio';
    if (!LIGHTING_VALUES.includes(scene.lighting)) scene.lighting = 'day';
    let castList = Array.isArray(scene.cast) ? scene.cast.filter(e => speakerKey(e)) : [];
    let declared = castList.length ? new Set(castList.map(speakerKey)) : null;
    const varsFor = (speaker) => {
      const idx = allNames.findIndex(n => speakerKey(n) === speakerKey(speaker));
      const other = allNames.length > 1 ? allNames[(idx + 1 + allNames.length) % allNames.length] : speaker;
      const third = allNames.length > 2 ? allNames[(idx + 2) % allNames.length] : other;
      return { A: speaker, B: other, C: third, topic, topic2: context.topics[1] || topic, place: scene.location, prop: 'clipboard', title: context.title, theme: context.theme || GENRE_THEME[genre], product: context.title, num: '3' };
    };
    const pickReplacementSpeaker = (lineIndex) => {
      if (declared && declared.size) return nameById.get([...declared][0]) || castList[0] || allNames[0] || null;
      if (allNames.length) return allNames[(si + lineIndex) % allNames.length];
      return null;
    };
    const freshText = (speaker, sceneId, salt) => {
      const vars = varsFor(speaker);
      for (let k = 0; k < 40; k++) {
        const n = salt + k;
        const pool = k % 3 === 0 ? FILLER_LINES : k % 3 === 1 ? REPAIR_LINES : bank.escalate;
        const tpl = pickOne(pool, n * 3 + si);
        let text = finalizeLine(fillTemplate(tpl, vars, mulberry32(mixSeed(n + 17, si + 5))));
        if (!text || reservedKeys.has(normalizeLineKey(text))) continue;
        if (k >= 24) text = finalizeLine(`${text.replace(/[.!?]+$/, '')}, part ${k}.`);
        if (reservedKeys.has(normalizeLineKey(text))) continue;
        reservedKeys.add(normalizeLineKey(text)); seenKeys.add(normalizeLineKey(text));
        return text;
      }
      let fallback = finalizeLine(`${vars.A} takes a breath in the ${scene.location} and keeps the ${topic} in view.`);
      let n = 2;
      while (reservedKeys.has(normalizeLineKey(fallback)) && n < 40) {
        fallback = finalizeLine(`${vars.A} takes a breath in the ${scene.location} and keeps the ${topic} in view, take ${n}.`);
        n++;
      }
      reservedKeys.add(normalizeLineKey(fallback)); seenKeys.add(normalizeLineKey(fallback));
      return fallback;
    };

    const fixedLines = [];
    const sceneSeen = new Set();
    for (let li = 0; li < scene.lines.length; li++) {
      const original = scene.lines[li];
      const line = original && typeof original === 'object' ? { ...original } : { speaker: null, text: '', duration: 2, action: '', silent: true };
      line.sceneId = scene.id;
      const lineRef = globalOrdinal;
      const recoveredSpoken = spokenTextOf(line);
      const hasSpeaker = line.speaker != null && line.speaker !== '' && line.speaker !== -1;
      const demoted = line.silent === true || line.kind === 'action' || !String(line.text ?? '').trim();
      if (hasSpeaker && recoveredSpoken && !isStageDirectionText(recoveredSpoken) && demoted) {
        line.text = recoveredSpoken;
        line.silent = false;
        line.kind = 'dialogue';
      } else if (isStageDirectionText(line.text) || (line.silent === true && String(line.text ?? '').trim())) {
        line.action = concreteAction(line.action || line.text, li + si, scene);
        line.text = '';
        line.silent = true;
        line.kind = 'action';
        line.speaker = null;
      }
      // --- action / silent normalization
      if (!(hasSpeaker && recoveredSpoken && !isStageDirectionText(recoveredSpoken))
        && (line.silent === true || line.kind === 'action' || line.speaker === null || line.speaker === undefined || line.speaker === '' || line.speaker === -1)) {
        const hasText = String(line.text ?? '').trim().length > 0;
        const action = String(line.action ?? '').trim();
        if (!hasText) {
          line.speaker = null; line.text = ''; line.silent = true; line.kind = 'action';
          line.action = concreteAction(action, li + si, scene);
          if (!action) repair('empty_line', 'add_action_text', scene.id, lineRef, `Action line ${lineRef + 1} had no description; added a neutral action beat.`);
        } else {
          // Text with no speaker: give it a speaker rather than losing dialogue.
          const sp = pickReplacementSpeaker(li);
          if (sp) {
            line.speaker = sp; line.silent = false; delete line.kind; delete line.action;
            repair('missing_speaker', 'assign_speaker', scene.id, lineRef, `Line ${lineRef + 1} had text but no speaker; assigned ${sp}.`);
          } else {
            line.silent = true; line.speaker = null; line.action = line.action || line.text; line.text = ''; line.kind = 'action';
            repair('empty_line', 'convert_to_action', scene.id, lineRef, `Line ${lineRef + 1} had text but no available speaker; converted it to an action line.`);
          }
        }
      }
      // --- spoken line checks
      if (!(line.silent === true || line.speaker == null)) {
        let speaker = nameById.get(speakerKey(line.speaker)) || nameById.get(speakerKey(line.speaker?.name)) || null;
        const rawKey = speakerKey(line.speaker);
        if (!speaker) {
          if (policy.preserveUnknownSpeakers) {
            const kept = originalSpeakerLabel(line.speaker) || rawKey;
            speaker = kept || null;
            if (kept) {
              repair('unknown_speaker', 'review_finding', scene.id, lineRef, `Line ${lineRef + 1} speaker "${kept}" is not in the cast; left unchanged for editorial review.`);
            }
          } else if (rosterKeys.size) {
            const sp = pickReplacementSpeaker(li);
            if (sp) {
              repair('unknown_speaker', 'reassign_speaker', scene.id, lineRef, `Line ${lineRef + 1} speaker "${typeof line.speaker === 'object' ? line.speaker?.name || line.speaker?.id : line.speaker}" is not in the cast; reassigned to ${sp}.`);
              speaker = sp;
            }
          } else {
            // No roster at all: take the scene cast name or keep as-is if scene cast contains it.
            const castMatch = castList.find(e => speakerKey(e) === rawKey);
            speaker = castMatch ? (typeof castMatch === 'string' ? castMatch : castMatch.name || castMatch.id) : (rawKey ? cap(rawKey) : null);
          }
        }
        if (!speaker) {
          // Convert to an action line when nobody can speak it.
          line.silent = true; line.speaker = null; line.action = concreteAction(line.action || line.text, lineRef, scene); line.text = ''; line.kind = 'action';
          delete line.emotion; delete line.gesture;
          repair('unknown_speaker', 'convert_to_action', scene.id, lineRef, `Line ${lineRef + 1} had no valid speaker; converted it to an action line.`);
        } else {
          line.speaker = speaker;
          if (!String(line.text ?? '').trim()) {
            if (String(line.action ?? '').trim() && line.silent) {
              line.silent = true; line.speaker = null; line.text = ''; line.kind = 'action';
              repair('empty_line', 'convert_to_action', scene.id, lineRef, `Line ${lineRef + 1} was an empty silent line with only an action; kept as a silent action beat.`);
            } else if (policy.preserveAuthored || policy.allowSilentEpisode) {
              line.silent = true; line.speaker = null; line.text = ''; line.kind = 'action';
              line.action = concreteAction(line.action, lineRef);
              repair('empty_line', 'convert_to_action', scene.id, lineRef, `Spoken line ${lineRef + 1} was empty; kept as a silent beat instead of canned filler.`);
            } else {
              const text = freshText(speaker, scene.id, lineRef + 100);
              line.text = text;
              repair('empty_line', 'replace_text', scene.id, lineRef, `Spoken line ${lineRef + 1} was empty; replaced with original dialogue for ${speaker}.`);
            }
          }
          // Scene cast membership.
          if (declared && !declared.has(speakerKey(speaker)) && rosterKeys.has(speakerKey(speaker))) {
            castList.push(speaker);
            scene.cast = castList;
            declared.add(speakerKey(speaker));
            repair('scene_cast_mismatch', 'add_to_scene_cast', scene.id, lineRef, `Added ${speaker} to scene ${scene.id}'s cast list because they speak there.`);
          }
        }
      }

      // --- long text: split into <=220 char chunks (sentence or word boundaries)
      const longChunks = [];
      if (!line.silent && policy.preserveAuthored) {
        const authored = String(line.text ?? '');
        if (charLen(authored) > MAX_LINE_CHARS) {
          repair('editorial_runtime_advisory', 'simplify_story', scene.id, lineRef, `Authored line ${lineRef + 1} is ${charLen(authored)} characters; keep the thought intact and revise runtime editorially instead of truncating.`);
        }
        longChunks.push(authored);
      } else if (!line.silent) {
        let remaining = String(line.text ?? '');
        let guard = 0;
        while (charLen(remaining) > 220 && guard++ < 12) {
          const arr = Array.from(remaining);
          let cut = -1;
          for (let p = Math.min(arr.length - 1, 220); p > 80; p--) {
            if (/[.!?]/.test(arr[p]) && /\s/.test(arr[p + 1] || ' ')) { cut = p + 1; break; }
          }
          if (cut < 0) {
            for (let p = 220; p > 80; p--) if (/\s/.test(arr[p])) { cut = p; break; }
          }
          if (cut < 0) cut = 220;
          longChunks.push(arr.slice(0, cut).join('').trim());
          remaining = arr.slice(cut).join('').trim();
        }
        longChunks.push(remaining.trim());
      }
      if (longChunks.length > 1) {
        repair('line_too_long', 'split_line', scene.id, lineRef, `Line ${lineRef + 1} exceeded ${MAX_LINE_CHARS} characters; split into ${longChunks.length} lines.`);
      }
      const pieces = longChunks.length ? longChunks.map((chunk, k) => ({ ...line, id: k === 0 ? line.id : undefined, text: chunk })) : [line];
      for (const piece of pieces) {
        // Repeat check.
        if (!piece.silent) {
          const key = normalizeLineKey(piece.text);
          if (key && seenKeys.has(key)) {
            const intentional = policy.allowCallbacks || piece.callback === true || piece.intentionalRepeat === true || piece.repeat_line === true;
            if (intentional) {
              // Keep the authored callback; do not rewrite it with canned filler or ", part k.".
            } else {
              const replacement = freshText(piece.speaker, scene.id, fixedLines.length + 200);
              repair('repeat_line', 'replace_duplicate', scene.id, globalOrdinal, `Line ${globalOrdinal + 1} duplicated earlier dialogue; replaced with a new line for ${piece.speaker}.`);
              piece.text = replacement;
            }
          }
          if (piece.text) { const k = normalizeLineKey(piece.text); seenKeys.add(k); reservedKeys.add(k); sceneSeen.add(k); }
        }
        // Duration bounds + pacing.
        if (piece.silent) {
          const d = Number(piece.duration);
          const actionMax = policy.actionMaxSeconds;
          if (!Number.isFinite(d) || d < 1 || d > 30) { piece.duration = clamp(Number.isFinite(d) ? Math.round(d) : 2, 1, actionMax); repair('duration_bounds', 'clamp_duration', scene.id, globalOrdinal, `Clamped action line ${globalOrdinal + 1} duration to ${piece.duration}s.`); }
          else if (d > actionMax) { piece.duration = actionMax; repair('duration_bounds', 'clamp_duration', scene.id, globalOrdinal, `Trimmed long action line ${globalOrdinal + 1} to ${actionMax}s.`); }
          else piece.duration = d;
        } else {
          const bounds = lineBounds({ spoken: true, text: piece.text });
          const paceMin = pacingMinSeconds(piece.text);
          let d = Number(piece.duration);
          const chars = charLen(piece.text);
          const words = Math.max(1, wordCount(piece.text));
          let reason = '';
          if (!Number.isFinite(d) || d < 1 || d > 30) { d = Math.max(paceMin, Math.min(bounds.min, 30)); reason = 'duration_bounds'; }
          if (chars / d > MAX_CPS) { d = Math.max(d, paceMin); reason = 'pacing'; }
          if ((words * 60) / d > MAX_WPM) { d = Math.max(d, paceMin); reason = 'pacing'; }
          if (d >= 5 && (words * 60) / d < MIN_WPM) { d = Math.min(d, Math.max(paceMin, words)); reason = reason || 'pace_wpm'; }
          d = clamp(round1(d), Math.max(1, paceMin), Math.max(paceMin, Math.min(30, Math.max(bounds.max, words))));
          if (d !== piece.duration) {
            const before = piece.duration;
            piece.duration = d;
            repair(reason || 'pacing', d > before ? 'lengthen_line' : 'shorten_line', scene.id, globalOrdinal, `Adjusted line ${globalOrdinal + 1} from ${before}s to ${d}s to satisfy readable pacing.`);
          }
        }
        if (piece.id == null) piece.id = `${scene.id}-l${fixedLines.length + 1}`;
        fixedLines.push(piece);
        globalOrdinal++;
      }
    }
    if (!fixedLines.length) {
      if (policy.allowSilentEpisode || policy.preserveAuthored) {
        fixedLines.push({ id: `${scene.id}-l1`, sceneId: scene.id, speaker: null, text: '', duration: 2, action: concreteAction('', si, scene), silent: true, kind: 'action' });
        repair('empty_scene', 'add_action_line', scene.id, null, `Scene ${scene.id} was empty; added a silent action beat instead of canned dialogue.`);
      } else {
        const sp = pickReplacementSpeaker(0) || allNames[0] || 'Narrator';
        const text = freshText(sp, scene.id, si + 300);
        const d = lineBounds({ spoken: true, text }).min;
        fixedLines.push({ id: `${scene.id}-l1`, sceneId: scene.id, speaker: sp, text, duration: d, kind: 'dialogue' });
        repair('empty_scene', 'add_line', scene.id, null, `Scene ${scene.id} was empty; added an opening line for ${sp}.`);
      }
    }
    scene.lines = fixedLines;
    // remove stale sceneId fields on lines and keep cast consistent
    scene.cast = Array.isArray(scene.cast) && scene.cast.length ? scene.cast : undefined;
  }

  // --- Guarantee the review minimum of three spoken lines before balancing durations.
  let totalSpokenNow = work.reduce((a, s) => a + s.lines.filter(l => !isActionLine(l)).length, 0);
  let addSpokenGuard = 0;
  while (policy.injectMinimumSpoken && totalSpokenNow < 3 && work.length && addSpokenGuard++ < 8) {
    const scene = work[0];
    const castNames = Array.isArray(scene.cast) ? scene.cast.map(e => nameById.get(speakerKey(e)) || (typeof e === 'string' ? e : e?.name)).filter(Boolean) : [];
    const poolNames = castNames.length ? castNames : (allNames.length ? allNames : ['Narrator']);
    const sp = poolNames[totalSpokenNow % poolNames.length];
    const other = poolNames.length > 1 ? poolNames[(totalSpokenNow + 1) % poolNames.length] : sp;
    const vars = { A: sp, B: other, C: other, topic, topic2: context.topics[1] || topic, place: scene.location, prop: 'clipboard', title: context.title, theme: GENRE_THEME[genre], product: context.title, num: '3' };
    let text = '';
    for (let k = 0; k < 60 && !text; k++) {
      const pool = k % 2 === 0 ? FILLER_LINES : [...REPAIR_LINES, ...bank.escalate];
      const cand = finalizeLine(fillTemplate(pickOne(pool, addSpokenGuard * 5 + totalSpokenNow * 3 + k), vars, mulberry32(mixSeed(k + 31, totalSpokenNow + 7))));
      if (cand && !reservedKeys.has(normalizeLineKey(cand))) text = cand;
    }
    if (!text) text = finalizeLine(`We should talk about the ${topic}, ${other}.`);
    reservedKeys.add(normalizeLineKey(text)); seenKeys.add(normalizeLineKey(text));
    const b = lineBounds({ spoken: true, text });
    scene.lines.push({ id: `${scene.id}-l${scene.lines.length + 1}`, sceneId: scene.id, speaker: sp, text, duration: clamp(4, b.min, Math.max(b.min, Math.min(b.max, 6))), kind: 'dialogue', emotion: 'neutral', gesture: 'auto', added: true });
    if (Array.isArray(scene.cast) && scene.cast.length && !scene.cast.some(e => speakerKey(e) === speakerKey(sp))) scene.cast.push(sp);
    totalSpokenNow++;
    repair('too_few_lines', 'add_dialogue_line', scene.id, null, `Added a spoken line for ${sp} to reach the minimum of three spoken lines.`);
  }

  // --- Duration balancing against per-scene targets
  const durationNow = () => work.reduce((sum, scene) => sum + scene.lines.reduce((a, l) => a + Number(l.duration || 0), 0), 0);
  const durationTolerance = targetDuration != null ? Math.max(DURATION_TOLERANCE_SECONDS, targetDuration * DURATION_TOLERANCE_RATIO) : null;
  if (targetDuration != null && work.length) {
    for (const scene of work) {
      const spokenHere = scene.lines.some(l => !isActionLine(l) && String(l.text ?? '').trim());
      if (!spokenHere || policy.allowSilentEpisode) continue;
      scene.lines = scene.lines.filter(line => !(isActionLine(line) && isGenericFillerAction(line.action)));
    }
  }
  if (targetDuration != null && work.length && (policy.padWithDialogue || Math.abs(durationNow() - targetDuration) > durationTolerance)) {
    const n = work.length;
    let sceneTargets;
    const outlineTargets = work.map(s => {
      const os = outlineScenes.find(o => (o.id || o.sceneId) === s.id);
      const t = Number(os?.targetSeconds);
      return Number.isFinite(t) && t > 0 ? t : null;
    });
    if (outlineTargets.every(t => t != null)) sceneTargets = planSplit(targetDuration, outlineTargets);
    else sceneTargets = splitSceneDurations(targetDuration, n);

    for (let si = 0; si < n; si++) {
      const scene = work[si];
      const goal = sceneTargets[si];
      const actual = () => scene.lines.reduce((a, l) => a + Number(l.duration || 0), 0);
      if (actual() < goal) {
        if (policy.preserveAuthored) {
          repair('editorial_runtime_advisory', 'enrich_scene_substance', scene.id, null, `Scene ${scene.id} is ${round1(goal - actual())}s under its ${goal}s target; enrich scene substance editorially rather than inserting canned dialogue.`);
        }
        const spokenHere = scene.lines.some(l => !isActionLine(l) && String(l.text ?? '').trim());
        if (spokenHere && !policy.allowSilentEpisode) {
          let deficit = goal - actual();
          for (const line of scene.lines) {
            if (deficit <= 0) break;
            if (isActionLine(line) || !String(line.text ?? '').trim()) continue;
            const room = Math.max(0, maxReadableSeconds(line.text) - Number(line.duration || 0));
            const take = Math.min(room, deficit);
            if (take > 0) {
              line.duration = round1(Number(line.duration || 0) + take);
              deficit -= take;
              repair('duration_pad', 'lengthen_line', scene.id, null, `Stretched a spoken line in scene ${scene.id} to reach its target without inserting filler.`);
            }
          }
          if (deficit <= 0.05 || !policy.padWithDialogue) continue;
        }
        let deficit = goal - actual();
        let guard = 0; let step = 0;
        while (deficit > 0 && guard++ < 600) {
          const wantDialogue = policy.padWithDialogue && (step % 2 === 0 || deficit < 2);
          if (wantDialogue) {
            const sceneCastNames = Array.isArray(scene.cast) ? scene.cast.map(e => nameById.get(speakerKey(e)) || (typeof e === 'string' ? e : e?.name)).filter(Boolean) : [];
            const sp = (sceneCastNames.length ? sceneCastNames[step % sceneCastNames.length] : null) || (allNames.length ? allNames[step % allNames.length] : 'Narrator');
            const vars = { A: sp, B: allNames.find(x => x !== sp) || sp, C: allNames[2] || sp, topic, topic2: context.topics[1] || topic, place: scene.location, prop: 'clipboard', title: context.title, theme: GENRE_THEME[genre], product: context.title, num: String(2 + (step % 7)) };
            const pool = step % 4 === 1 ? REPAIR_LINES : FILLER_LINES;
            let tpl = pickOne(pool, step * 5 + si * 3 + 200);
            let text = finalizeLine(fillTemplate(tpl, vars, mulberry32(mixSeed(step + 71, si + 9))));
            let bump = 0;
            while (reservedKeys.has(normalizeLineKey(text)) && bump < 20) {
              tpl = pickOne([...FILLER_LINES, ...REPAIR_LINES, ...bank.escalate], step * 7 + bump * 3 + si + 210);
              text = finalizeLine(fillTemplate(tpl, vars, mulberry32(mixSeed(step + 71 + bump, si + 9))));
              bump++;
            }
            if (reservedKeys.has(normalizeLineKey(text))) text = finalizeLine(`${text.replace(/[.!?]+$/, '')}, as we said.`);
            reservedKeys.add(normalizeLineKey(text)); seenKeys.add(normalizeLineKey(text));
            const b = lineBounds({ spoken: true, text });
            if (deficit < b.min) {
              // Too little time left for dialogue; finish with a short action beat instead.
              const d = clamp(deficit, 1, 4);
              scene.lines.push({ id: `${scene.id}-l${scene.lines.length + 1}`, sceneId: scene.id, speaker: null, text: '', duration: d, action: concreteVisualBusiness(scene, step + si), silent: true, kind: 'action', added: true });
              deficit -= d;
              repair('duration_pad', 'add_action_line', scene.id, null, `Added a ${d}s action beat to scene ${scene.id} to reach its target.`);
              step++;
              continue;
            }
            // Keep added dialogue snappy: at most 8 s per line, longer deficits get more lines.
            const hi = Math.max(b.min, Math.min(b.max, 8));
            const d = clamp(Math.min(deficit, 8), b.min, hi);
            if (d < 1) break;
            const line = { id: `${scene.id}-l${scene.lines.length + 1}`, sceneId: scene.id, speaker: sp, text, duration: d, kind: 'dialogue', emotion: 'neutral', gesture: 'auto', added: true };
            scene.lines.push(line);
            if (Array.isArray(scene.cast) && scene.cast.length && !scene.cast.some(e => speakerKey(e) === speakerKey(sp))) { scene.cast.push(sp); repair('scene_cast_mismatch', 'add_to_scene_cast', scene.id, null, `Added ${sp} to scene ${scene.id}'s cast list for padding dialogue.`); }
            deficit -= d;
            repair('duration_pad', 'add_dialogue_line', scene.id, null, `Added a ${d}s dialogue line to scene ${scene.id} to reach its target.`);
            step++;
            continue;
          }
          const d = clamp(deficit, 1, 4);
          scene.lines.push({ id: `${scene.id}-l${scene.lines.length + 1}`, sceneId: scene.id, speaker: null, text: '', duration: d, action: concreteVisualBusiness(scene, step + si), silent: true, kind: 'action', added: true });
          deficit -= d; step++;
          repair('duration_pad', 'add_action_line', scene.id, null, `Added a ${d}s action beat to scene ${scene.id} to reach its target.`);
        }
      } else if (actual() > goal) {
        const authoredSpokenLines = scene.lines.filter(l => !isActionLine(l) && !l.added);
        let fitSpoken = 0; let fitSeconds = 0;
        for (const l of authoredSpokenLines) {
          const min = pacingMinSeconds(l.text);
          if (fitSeconds + min <= goal + 0.05) { fitSeconds += min; fitSpoken++; }
        }
        const spokenFloor = Math.max(3, Math.min(authoredSpokenLines.length || 3, fitSpoken || 3));
        const spokenHere = scene.lines.some(l => !isActionLine(l) && String(l.text ?? '').trim());
        if (spokenHere && !policy.allowSilentEpisode) {
          const kept = [];
          for (const line of scene.lines) {
            if (isActionLine(line) && isGenericFillerAction(line.action)) {
              repair('duration_trim', 'drop_filler_action', scene.id, null, `Removed a generic filler action from scene ${scene.id} to meet the target duration.`);
              continue;
            }
            kept.push(line);
          }
          if (kept.length) scene.lines = kept;
        }
        // Pass 1: proportionally scale durations toward the scene target, staying inside readable bounds.
        const current = actual();
        if (current > 0) {
          const factor = goal / current;
          for (const l of scene.lines) {
            const authoredAction = isActionLine(l) && !l.added && (policy.preserveAuthored || policy.allowSilentEpisode);
            const bounds = isActionLine(l)
              ? { min: authoredAction ? Math.max(1, Number(l.duration) || 1) : 1, max: policy.actionMaxSeconds }
              : { min: pacingMinSeconds(l.text), max: lineBounds({ spoken: true, text: l.text }).max };
            const next = clamp(round1(Number(l.duration) * factor), bounds.min, Math.max(bounds.min, Math.min(30, bounds.max)));
            if (next !== Number(l.duration)) {
              repair('duration_trim', 'scale_duration', scene.id, null, `Scaled line "${truncateAtWord(l.text || l.action || 'action', 28)}" from ${l.duration}s to ${next}s to meet the scene target.`);
              l.duration = next;
            }
          }
        }
        let excess = actual() - goal;
        // Pass 2: if still over, trim remaining slack down to each line's readable minimum.
        if (excess > 0) {
          for (let li = scene.lines.length - 1; li >= 0 && excess > 0; li--) {
            const l = scene.lines[li];
            const authoredAction = isActionLine(l) && !l.added && (policy.preserveAuthored || policy.allowSilentEpisode);
            const min = isActionLine(l) ? (authoredAction ? Math.max(1, Number(l.duration) || 1) : 1) : pacingMinSeconds(l.text);
            const room = Number(l.duration) - min;
            if (room > 0) {
              const take = round1(Math.min(room, excess));
              if (take <= 0) continue;
              l.duration = round1(Number(l.duration) - take);
              excess = round1(excess - take);
              repair('duration_trim', 'shorten_line', scene.id, null, `Trimmed line "${truncateAtWord(l.text || l.action || 'action', 28)}" by ${take}s to meet the scene target.`);
            }
          }
        }
        // Pass 3: drop added/action filler first, then extra spoken lines, without gutting authored dialogue
        // down to three lines and without replacing authored text with stock SHORT_REPAIR_LINES.
        let dropGuard = 0;
        while (actual() > goal && dropGuard++ < 300) {
          let dropIdx = -1;
          for (let li = scene.lines.length - 1; li >= 0; li--) {
            const candidate = scene.lines[li];
            if (candidate.added) { dropIdx = li; break; }
            if (!policy.allowSilentEpisode && isActionLine(candidate) && (isGenericFillerAction(candidate.action) || candidate.added || !policy.preserveAuthored)) { dropIdx = li; break; }
          }
          const totalSpoken = work.reduce((a, s) => a + s.lines.filter(l => !isActionLine(l)).length, 0);
          if (dropIdx < 0) {
            if (!policy.preserveAuthored && scene.lines.length > 1 && totalSpoken > spokenFloor) dropIdx = scene.lines.length - 1;
          } else if (!isActionLine(scene.lines[dropIdx]) && totalSpoken <= spokenFloor) {
            dropIdx = -1;
          } else if (policy.preserveAuthored && !isActionLine(scene.lines[dropIdx]) && !scene.lines[dropIdx].added) {
            dropIdx = -1;
          }
          if (dropIdx < 0) break;
          const removed = scene.lines.splice(dropIdx, 1)[0];
          repair('duration_trim', 'drop_line', scene.id, null, `Removed a ${removed.duration}s ${removed.added || isActionLine(removed) ? 'padding' : 'extra'} line from scene ${scene.id} to meet the target duration.`);
        }
        if (actual() > goal + 0.05) {
          for (const l of scene.lines) {
            if (actual() <= goal + 0.05) break;
            if (isActionLine(l) || !String(l.text ?? '').trim()) continue;
            const floor = pacingMinSeconds(l.text);
            const room = Number(l.duration) - floor;
            if (room <= 0) continue;
            const take = round1(Math.min(room, actual() - goal));
            if (take <= 0) continue;
            l.duration = round1(Number(l.duration) - take);
            repair('duration_trim', 'tighten_pacing', scene.id, null, `Tightened spoken pacing in scene ${scene.id} without changing authored dialogue.`);
          }
        }
        if (policy.preserveAuthored && actual() > goal + 0.05) {
          repair('editorial_runtime_advisory', 'simplify_story', scene.id, null, `Scene ${scene.id} is still ${round1(actual() - goal)}s over its ${goal}s target after non-destructive timing; simplify the story editorially instead of deleting authored lines.`);
        }
        // Pass 4: dropping a whole line can overshoot; stretch remaining spoken lines instead of inserting filler.
        let snap = goal - actual();
        if (snap > 0) {
          for (const line of scene.lines) {
            if (snap <= 0) break;
            if (isActionLine(line) || !String(line.text ?? '').trim()) continue;
            const room = Math.max(0, maxReadableSeconds(line.text) - Number(line.duration || 0));
            const take = Math.min(room, snap);
            if (take > 0) {
              line.duration = round1(Number(line.duration || 0) + take);
              snap -= take;
              repair('duration_pad', 'lengthen_line', scene.id, null, `Stretched a spoken line in scene ${scene.id} to land on its target.`);
            }
          }
        }
      }
    }
  }

  if (targetDuration != null && work.length) {
    const tolerance = Math.max(DURATION_TOLERANCE_SECONDS, targetDuration * DURATION_TOLERANCE_RATIO);
    const totalOf = () => work.reduce((sum, scene) => sum + scene.lines.reduce((a, l) => a + Number(l.duration || 0), 0), 0);
    for (const scene of work) {
      const spokenHere = scene.lines.some(l => !isActionLine(l) && String(l.text ?? '').trim());
      if (!spokenHere || policy.allowSilentEpisode) continue;
      scene.lines = scene.lines.filter(line => {
        if (isActionLine(line) && isGenericFillerAction(line.action)) {
          repair('duration_trim', 'drop_filler_action', scene.id, null, `Removed a generic filler action from scene ${scene.id}.`);
          return false;
        }
        if (line.action) line.action = stripInternalRigIds(line.action);
        return true;
      });
    }
    let total = totalOf();
    if (total > targetDuration + tolerance) {
      for (const scene of work) {
        for (const line of scene.lines) {
          if (totalOf() <= targetDuration + tolerance) break;
          const authoredAction = isActionLine(line) && !line.added && (policy.preserveAuthored || policy.allowSilentEpisode);
          const floor = isActionLine(line) ? (authoredAction ? Math.max(1, Number(line.duration) || 1) : 1) : pacingMinSeconds(line.text);
          const room = Number(line.duration) - floor;
          if (room <= 0) continue;
          const take = round1(Math.min(room, totalOf() - targetDuration));
          if (take <= 0) continue;
          line.duration = round1(Number(line.duration) - take);
          repair('duration_trim', 'tighten_pacing', scene.id, null, `Tightened timing in scene ${scene.id} to land within duration tolerance.`);
        }
      }
    }
    total = totalOf();
    if (total > targetDuration + tolerance && !policy.allowSilentEpisode) {
      for (const scene of work) {
        if (totalOf() <= targetDuration + tolerance) break;
        scene.lines = scene.lines.filter(line => {
          if (totalOf() <= targetDuration + tolerance) return true;
          if (!isActionLine(line)) return true;
          if (!(line.added || isGenericFillerAction(line.action))) return true;
          repair('duration_trim', 'drop_action_beat', scene.id, null, `Removed a non-dialogue beat from scene ${scene.id} to land within duration tolerance.`);
          return false;
        });
      }
      for (const scene of work) {
        for (const line of scene.lines) {
          if (totalOf() <= targetDuration + tolerance) break;
          if (!isActionLine(line)) continue;
          if (policy.preserveAuthored && !line.added && !isGenericFillerAction(line.action)) continue;
          const floor = 1;
          const room = Number(line.duration) - floor;
          if (room <= 0) continue;
          const take = round1(Math.min(room, totalOf() - targetDuration));
          if (take <= 0) continue;
          line.duration = round1(Number(line.duration) - take);
          repair('duration_trim', 'tighten_pause', scene.id, null, `Tightened a pause in scene ${scene.id} to land within duration tolerance.`);
        }
      }
      for (const scene of work) {
        for (const line of scene.lines) {
          if (totalOf() <= targetDuration + tolerance) break;
          if (isActionLine(line) || !String(line.text ?? '').trim()) continue;
          const floor = pacingMinSeconds(line.text);
          const room = Number(line.duration) - floor;
          if (room <= 0) continue;
          const take = round1(Math.min(room, totalOf() - targetDuration));
          if (take <= 0) continue;
          line.duration = round1(Number(line.duration) - take);
          repair('duration_trim', 'tighten_pacing', scene.id, null, `Tightened spoken pacing in scene ${scene.id} without changing authored dialogue.`);
        }
      }
      const spokenTotal = () => work.reduce((sum, scene) => sum + scene.lines.reduce((a, line) => a + (isActionLine(line) ? 0 : Number(line.duration || 0)), 0), 0);
      if (totalOf() > targetDuration + tolerance && spokenTotal() <= targetDuration + tolerance) {
        for (const scene of work) {
          if (totalOf() <= targetDuration + tolerance) break;
          scene.lines = scene.lines.filter(line => {
            if (totalOf() <= targetDuration + tolerance) return true;
            if (!isActionLine(line)) return true;
            repair('duration_trim', 'drop_action_beat', scene.id, null, `Removed a lower-priority beat from scene ${scene.id} to land within duration tolerance.`);
            return false;
          });
        }
      }
    } else if (total < targetDuration - tolerance) {
      for (const scene of work) {
        for (const line of scene.lines) {
          if (totalOf() >= targetDuration - tolerance) break;
          if (isActionLine(line) || !String(line.text ?? '').trim()) continue;
          const room = Math.max(0, maxReadableSeconds(line.text) - Number(line.duration || 0));
          const take = Math.min(room, (targetDuration - totalOf()));
          if (take <= 0) continue;
          line.duration = round1(Number(line.duration || 0) + take);
          repair('duration_pad', 'lengthen_line', scene.id, null, `Stretched a spoken line in scene ${scene.id} to land within duration tolerance.`);
        }
      }
    }
  }

  if (policy.preserveAuthored && targetDuration != null) {
    const total = work.reduce((sum, scene) => sum + scene.lines.reduce((a, l) => a + Number(l.duration || 0), 0), 0);
    if (total + 0.05 < targetDuration) {
      repair('editorial_runtime_advisory', 'enrich_scene_substance', null, null, `Screenplay is ${round1(targetDuration - total)}s under the ${targetDuration}s target; enrich scene substance editorially instead of inserting canned filler.`);
    }
  }

  return { scenes: work, repairs };
}

// ---------------------------------------------------------------------------
// Creative context shared by concept/outline/cast/visual/scene tasks
// ---------------------------------------------------------------------------
function networkKindFor(genre) {
  if (genre === 'news') return 'news';
  if (genre === 'talk') return 'talk';
  if (genre === 'documentary' || genre === 'educational') return 'documentary';
  return 'comedy';
}

function taglineFor(genre, topic) {
  const map = {
    'sci-fi': `One ${topic}, one crew, and absolutely no manual.`,
    mystery: `Everyone has a version of the truth about the ${topic}.`,
    comedy: `It started with the ${topic}. It always does.`,
    drama: `Some conversations about the ${topic} cannot wait any longer.`,
    documentary: `A quiet place, a long memory, and the story of the ${topic}.`,
    news: `What you need to know about the ${topic}, tonight.`,
    talk: `The ${topic}, unfiltered and in good company.`,
    educational: `The ${topic}, explained one easy step at a time.`,
    commercial: `The ${topic}, made simpler for your everyday.`,
  };
  return map[genre] || map.comedy;
}

function failDefaults(genre, topic, lead, other, place) {
  const map = {
    'sci-fi': {
      conflict: `${lead} insists on following the {title} protocol, while ${other} wants to switch off the ${topic} before it locks down the ${place}.`,
      stakes: `If the ${topic} fails, the whole ${place} loses power before the rescue crew arrives.`,
      resolution: `${lead} and ${other} repair the ${topic} together, admit who changed the log, and open the doors of the ${place} to everyone.`,
      twist: `The ${topic} was not malfunctioning; someone inside the ${place} taught it a new command.`,
      hook: `A warning light blinks in the ${place}. Nobody admits to touching the console.`,
      premise: `On a remote ${place}, ${lead} and ${other} discover that the ${topic} has developed a mind of its own on the worst possible shift. Every attempt to fix it reveals another secret about why it was built, and the crew must decide whether to shut it down or listen to what it is trying to say.`,
    },
    mystery: {
      conflict: `${lead} suspects ${other} knows more about the missing ${topic}, while ${other} insists the answer is hidden somewhere in the ${place}.`,
      stakes: `If the ${topic} is not found by morning, the ${place} closes and the real culprit walks away.`,
      resolution: `${lead} lays out the clues, ${other} admits what was moved and why, and the truth about the ${topic} is finally put on the record.`,
      twist: `The ${topic} was never stolen. It was hidden by someone trying to protect the ${place}.`,
      hook: `The ${topic} is gone, the lock is untouched, and one very convenient clue is waiting in plain sight.`,
      premise: `When the ${topic} disappears from the ${place}, ${lead} is called in to ask the questions nobody else wants to ask. ${other} has the perfect alibi, a useful detail and one very obvious secret, and the trail keeps leading back to a door that was locked from the inside.`,
    },
    comedy: {
      conflict: `${lead} has a careful plan for the ${topic}; ${other} has enthusiasm, a worse idea and no intention of slowing down.`,
      stakes: `If the ${topic} is not fixed before the guests arrive, the whole ${place} becomes the punchline.`,
      resolution: `${lead} and ${other} stop blaming each other just long enough to pull off the save, and agree to call it the plan all along.`,
      twist: `The problem was never the ${topic}. It was the second ${topic} nobody knew about.`,
      hook: `A small favour involving the ${topic} goes sideways in the first thirty seconds.`,
      premise: `${lead} needs one simple favour from ${other} to sort out the ${topic}. Naturally, the favour turns into a crowd, a misunderstanding and a race across the ${place}. The harder they try to look professional, the more the day refuses to cooperate, until the only way out is to embrace the chaos.`,
    },
    drama: {
      conflict: `${lead} wants to finally talk about the ${topic}, while ${other} would rather keep the past behind a polite silence.`,
      stakes: `If they cannot be honest tonight, the ${place} and the relationship it holds may not survive the week.`,
      resolution: `${lead} and ${other} tell each other the truth about the ${topic}, forgive what can be forgiven, and agree to stay in touch with what remains.`,
      twist: `The ${topic} was never the reason they drifted apart; it was the last thing they both cared for.`,
      hook: `The ${topic} has been waiting by the door of the ${place} for a week. Tonight somebody finally moves it.`,
      premise: `${lead} returns to the ${place} after years away, carrying the unfinished business of the ${topic}. ${other} is still there, still keeping the lights on, and not at all ready to make it easy. Over one long evening, old promises surface and both have to decide what they still owe each other.`,
    },
    documentary: {
      conflict: `The official version of the ${topic} is tidy and short; the people of the ${place} remember it very differently.`,
      stakes: `If nobody records these accounts now, the story of the ${topic} leaves with the people who lived it.`,
      resolution: `${lead} lets the voices of the ${place} speak for themselves, and the film closes on the quiet work that keeps the ${topic} alive.`,
      twist: 'The smallest object in the {place}, the {prop}, holds the memory everyone else overlooked.',
      hook: `A slow morning in the ${place}, and an ordinary object that turns out to be the beginning of the story.`,
      premise: `Through patient interviews and quiet observation in the ${place}, this short documentary follows the story of the ${topic} as remembered by the people who lived it. ${lead} guides us through a place shaped by habit and memory, where the largest changes are found in the smallest details.`,
    },
    news: {
      conflict: `${lead} presses for confirmed facts, while ${other} reports what people in the ${place} are saying before anyone official will comment.`,
      stakes: `Viewers are waiting for clear answers about the ${topic}, and the next update could change the whole story.`,
      resolution: `${lead} and ${other} separate what is confirmed from what is still rumour and close the bulletin with what happens next.`,
      twist: `A new document changes the timeline of the ${topic} minutes before the end of the broadcast.`,
      hook: `Good evening: the ${topic} is moving fast, and our team is live in the ${place}.`,
      premise: `Tonight's bulletin leads with the ${topic}, and ${lead} anchors from the ${place} as ${other} gathers reaction from the people closest to the story. Every new detail raises a fresh question, and the team works to separate confirmed facts from rumour before the hour is out.`,
    },
    talk: {
      conflict: `${lead} wants the story nobody has heard before, while ${other} would rather keep the evening light and funny.`,
      stakes: `The audience came for an honest conversation about the ${topic}, and the show only works if the guest really opens up.`,
      resolution: `${lead} asks the one question that matters, ${other} answers honestly, and the show ends on a warm, genuine laugh.`,
      twist: '{other} has secretly brought along the {prop} that started the whole story of the {topic}.',
      hook: `The lights come up on the ${place}, the band plays, and the guest of the night settles in to talk about the ${topic}.`,
      premise: `Tonight on the show, ${lead} welcomes ${other} to the ${place} for a conversation about the ${topic}. What starts as easy banter turns into a surprisingly candid exchange about ambition, mistakes and the moments that changed everything.`,
    },
    educational: {
      conflict: `${lead} wants to test the idea step by step, while ${other} has a hunch that the answer is simpler than it looks.`,
      stakes: `If the explanation does not land, the {topic} stays a mystery to the audience, and the experiment has to be tried again.`,
      resolution: `${lead} and ${other} test the hunch, correct their mistake and explain the ${topic} in one clear sentence the audience can repeat at home.`,
      twist: `The experiment looks like it failed, until ${other} notices the clue hiding in the {prop}.`,
      hook: `A simple question about the ${topic}, two curious people in the ${place}, and one experiment about to surprise everyone.`,
      premise: `${lead} and ${other} set out to explain the ${topic} using nothing more than the ${place}, a little curiosity and one hands-on experiment. Along the way they make a wrong guess, spot the pattern behind it, and turn the mistake into the key idea of the lesson.`,
    },
    commercial: {
      conflict: `${lead} is sure the old way works fine, while ${other} has exactly one demonstration of the ${topic} to change their mind.`,
      stakes: `If the ${topic} does not make the day easier in the next thirty seconds, everyone goes back to doing it the hard way.`,
      resolution: `${lead} tries the ${topic}, sees the difference and asks where to get one, closing the spot on the product and the smiles of the people in the ${place}.`,
      twist: 'The {topic} comes with the {prop} included, at no extra cost.',
      hook: `An ordinary morning in the ${place}, a familiar problem, and a new idea that might fix it.`,
      premise: `${lead} is having one of those days in the ${place}, and the ${topic} is not helping. Then ${other} shows up with a much simpler option. One easy demonstration, one delighted smile, and the whole day turns around.`,
    },
  };
  const d = map[genre] || map.comedy;
  return Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.replace(/\{title\}/g, 'mission').replace(/\{topic\}/g, topic).replace(/\{place\}/g, place).replace(/\{prop\}/g, 'clipboard').replace(/\{other\}/g, other).replace(/\{lead\}/g, lead)]));
}

function creativeContext(input = {}, ctx = {}) {
  const safeInput = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const rawInput = briefInputText(safeInput, ctx);
  const structured = briefStructured(safeInput, ctx);
  const conceptIn = safeInput.concept && typeof safeInput.concept === 'object' ? safeInput.concept : {};
  const existingBrief = safeInput.brief && typeof safeInput.brief === 'object' ? safeInput.brief : null;
  const effectiveRaw = rawInput
    || readString(conceptIn.logline, conceptIn.premise, conceptIn.title, existingBrief?.raw, ctx?.brief)
    || 'An original short episode';
  const analysis = analyzeCreativeBrief(effectiveRaw, {
    structured,
    title: readString(conceptIn.title, safeInput.title) || undefined,
    castSize: safeInput.castSize ?? safeInput.count ?? undefined,
    sceneCount: safeInput.sceneCount ?? undefined,
  });
  // Pull overrides from brief.interpret-shaped input / concept output.
  const fromBrief = existingBrief && typeof existingBrief === 'object' ? existingBrief : {};
  const genre = normalizeGenreValue(safeInput.genre || conceptIn.genre || conceptIn.format?.genre || fromBrief.genre || structured.genre) || analysis.genre;
  const durationSeconds = clamp(Math.round(Number(
    safeInput.durationSeconds ?? conceptIn.format?.durationSeconds ?? fromBrief.durationSeconds ?? structured.durationSeconds ?? input.targetDuration ?? analysis.durationSeconds,
  ) || analysis.durationSeconds), MIN_DURATION_SECONDS, MAX_DURATION_SECONDS);
  const aspectRatio = detectAspect('', safeInput.aspectRatio || conceptIn.format?.aspectRatio || fromBrief.aspectRatio || analysis.aspectRatio);
  const title = truncateAtWord(readString(conceptIn.title, safeInput.title, fromBrief.title, analysis.title), 60);
  const sceneCount = clamp(Number(safeInput.sceneCount ?? conceptIn.format?.sceneCount ?? fromBrief.sceneCount ?? sceneCountForDuration(durationSeconds)) || sceneCountForDuration(durationSeconds), 1, MAX_SCENES);
  const explicitChars = toCharacterList(safeInput);
  const castSize = clamp(Number(safeInput.castSize ?? safeInput.count ?? fromBrief.castSize ?? (explicitChars.length || analysis.castSize)) || analysis.castSize, 1, MAX_CAST);
  const extractedKeywords = Array.isArray(fromBrief.keywords) ? fromBrief.keywords.slice(0, 8) : analysis.keywords.slice(0, 8);
  const topics = extractedKeywords.length ? extractedKeywords : analysis.topics.slice(0, 8);
  const topicsOverride = Array.isArray(safeInput.topics) && safeInput.topics.length ? safeInput.topics : topics;
  const theme = (Array.isArray(analysis.themes) && analysis.themes[0]) || GENRE_THEME[genre] || 'trust';
  const hash = analysis.hash;
  const rng = mulberry32(mixSeed(hash, sceneCount * 31 + durationSeconds));
  const locations = buildLocations({ ...analysis, genre, primaryLocation: conceptIn.setting?.location || analysis.primaryLocation, locations: conceptIn.locations?.length ? conceptIn.locations.map(l => l.location || l).filter(l => LOCATION_VOCAB.includes(l)) : analysis.locations, keywords: topicsOverride }, sceneCount, rng);
  if (conceptIn.primaryLocation && LOCATION_VOCAB.includes(conceptIn.primaryLocation)) locations[0] = { location: conceptIn.primaryLocation, set: locations[0]?.set || buildLocations(analysis, 1, rng)[0].set };
  const prop = (LOCATION_PROPS[locations[0].location] || LOCATION_PROPS.studio)[0][0];
  return {
    raw: effectiveRaw, hash, analysis, structured, title, genre, blend: analysis.blend, tone: conceptIn.tone || fromBrief.tone || analysis.tone,
    audience: conceptIn.audience || fromBrief.audience || analysis.audience, durationSeconds, aspectRatio,
    animation: conceptIn.format?.animation ?? fromBrief.animation ?? analysis.animation,
    animationStyle: analysis.animationStyle, editorialMode: conceptIn.format?.editorialMode || fromBrief.editorialMode || analysis.editorialMode,
    topics: topicsOverride, topic: topicsOverride[0] || 'the plan', topic2: topicsOverride[1] || topicsOverride[0] || 'the plan',
    theme, castSize, sceneCount, locations, characters: explicitChars, artDirection: conceptIn.artDirection && conceptIn.artDirection !== 'default' ? conceptIn.artDirection : analysis.artDirection,
    keywords: extractedKeywords, keywordsRaw: analysis.keywords, constraints: analysis.constraints, autonomy: analysis.autonomy, explicitNames: analysis.explicitNames,
  };
}

function topCharacters(c, count = 3) {
  return c.characters.length ? c.characters.slice(0, count) : buildCharacters(c.analysis, { count: Math.min(count, c.castSize) });
}

function buildConceptData(c) {
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const rng = mulberry32(mixSeed(c.hash, 0x6a09e667));
  const lead = chars[0]?.name || 'Alex';
  const other = chars[1]?.name || lead;
  const faceLoc = c.locations[0];
  const d = failDefaults(c.genre, `the ${c.topic}`, lead, other, c.locations[0].location);
  const placeName = c.locations[0].location;
  const logline = c.genre === 'commercial'
    ? `${lead} discovers the ${c.topic} with a little help from ${other} in this upbeat ${c.durationSeconds}-second spot set in the ${placeName}.`
    : c.genre === 'news'
      ? `${lead} anchors tonight's bulletin on the ${c.topic} from the ${placeName}, with ${other} reporting what is confirmed and what is still changing.`
      : c.genre === 'documentary'
        ? `A quiet, fictional field portrait of the ${placeName}, told through the people who remember the ${c.topic}.`
        : c.genre === 'talk'
          ? `${lead} sits down with ${other} in the ${placeName} for an honest, funny conversation about the ${c.topic}.`
          : c.genre === 'educational'
            ? `${lead} and ${other} explain the ${c.topic} in ${c.durationSeconds} seconds using one simple experiment in the ${placeName}.`
            : `When the ${c.topic} goes badly wrong in the ${placeName}, ${lead} and ${other} have until the deadline to fix it, and every shortcut costs more than the last.`;
  const premise = d.premise.replace(/^./, m => m.toUpperCase());
  const palette = GENRE_PALETTE[c.genre] || GENRE_PALETTE.comedy;
  const concept = {
    title: c.title, logline: truncateAtWord(logline, 300), premise: truncateAtWord(premise, 1200),
    genre: c.genre, blend: c.blend, tone: c.tone, audience: c.audience, themes: c.analysis.themes.slice(0, 4),
    setting: { location: faceLoc.location, name: `${cap(c.genre === 'sci-fi' ? 'orbital' : c.genre === 'news' ? 'broadcast' : c.genre === 'commercial' ? 'promo' : 'the')} ${cap(faceLoc.location)}`, set: faceLoc.set },
    locations: c.locations.slice(0, Math.max(c.sceneCount, 2)).map(l => ({ location: l.location, set: l.set })),
    conflict: truncateAtWord(d.conflict.replace(/^./, m => m.toUpperCase()), 300),
    stakes: truncateAtWord(d.stakes.replace(/^./, m => m.toUpperCase()), 300),
    resolution: truncateAtWord(d.resolution.replace(/^./, m => m.toUpperCase()), 300),
    twist: truncateAtWord(d.twist.replace(/^./, m => m.toUpperCase()), 300),
    hook: truncateAtWord(d.hook.replace(/^./, m => m.toUpperCase()), 300),
    tagline: taglineFor(c.genre, `the ${c.topic}`),
    artDirection: c.artDirection, palette: { ...palette },
    format: {
      kind: networkKindFor(c.genre), genre: c.genre, durationSeconds: c.durationSeconds, aspectRatio: c.aspectRatio,
      sceneCount: c.sceneCount, castSize: chars.length, animation: c.animation, animationStyle: c.animationStyle,
      editorialMode: c.editorialMode, lighting: c.genre === 'mystery' ? 'low-key lamplight' : c.genre === 'sci-fi' ? 'cool neon with warm practicals' : 'warm key light with soft fill',
    },
    characters: chars.map(ch => ({ id: ch.id, name: ch.name, role: ch.role, archetype: ch.archetype, personality: ch.personality, want: ch.want, flaw: ch.flaw, appearance: ch.appearance })),
    editorialNote: c.editorialMode === 'factual' ? 'Factual mode requested: all claims, names and figures need human verification before broadcast.' : 'Fictional story with original characters; no real people or organisations are depicted.',
    seed: mixSeed(c.hash, 0x3c6ef372),
  };
  return concept;
}

function sceneCastFor(genre, chars, i, n) {
  const names = chars.map(c => c.name);
  if (names.length <= 2) return names.slice();
  if (n <= 1) return names.slice(0, Math.min(3, names.length));
  if (['talk', 'news', 'documentary', 'educational'].includes(genre)) {
    const out = [names[0], names[1 + (i % (names.length - 1))]];
    if (names.length >= 4 && i === n - 1) out.push(names[2 + ((i + 1) % (names.length - 2))]);
    return [...new Set(out)];
  }
  if (i === 0) return names.slice(0, names.length >= 4 ? 3 : 2);
  if (i === n - 1) return [...new Set([names[0], names[1], names[names.length - 1]])];
  const pair = [names[i % names.length], names[(i + 1) % names.length]];
  if (names.length >= 4 && i % 2 === 1) pair.push(names[(i + 2) % names.length]);
  return [...new Set(pair)];
}

const LIGHTING_CYCLE = {
  'sci-fi': ['day', 'dusk', 'night', 'day', 'night', 'dusk', 'day', 'night'],
  mystery: ['dusk', 'night', 'dusk', 'night', 'day', 'night', 'dusk', 'night'],
  comedy: ['day', 'day', 'dusk', 'day', 'dusk', 'night', 'day', 'dusk'],
  drama: ['day', 'dusk', 'night', 'dusk', 'day', 'night', 'dusk', 'day'],
  documentary: ['day', 'day', 'dusk', 'day', 'dusk', 'day', 'dusk', 'night'],
  news: ['day', 'day', 'night', 'day', 'dusk', 'night', 'day', 'night'],
  talk: ['night', 'night', 'dusk', 'night', 'dusk', 'night', 'night', 'dusk'],
  educational: ['day', 'day', 'day', 'dusk', 'day', 'dusk', 'day', 'day'],
  commercial: ['day', 'day', 'dusk', 'day', 'night', 'day', 'dusk', 'day'],
};
function lightingFor(genre, i, seed) {
  const cycle = LIGHTING_CYCLE[genre] || LIGHTING_CYCLE.comedy;
  return cycle[(i + (seed % cycle.length)) % cycle.length];
}

function buildOutlineData(c, chars, locations) {
  const n = c.sceneCount;
  const targets = splitSceneDurations(c.durationSeconds, n);
  const rng = mulberry32(mixSeed(c.hash, 0xbb67ae85));
  const lead = chars[0]?.name || 'Alex';
  const other = chars[1]?.name || lead;
  const titles = SCENE_TITLES[c.genre] || SCENE_TITLES.comedy;
  const usedTitles = new Set();
  const scenes = [];
  for (let i = 0; i < n; i++) {
    const role = sceneRoleOf(i, n);
    const locInfo = locations[i % locations.length];
    const cast = sceneCastFor(c.genre, chars, i, n).filter(name => chars.some(ch => ch.name === name));
    const castFinal = cast.length ? cast : chars.slice(0, 2).map(ch => ch.name);
    const lighting = lightingFor(c.genre, i, c.hash);
    const targetSeconds = targets[i];
    const beats = SCENE_BEATS[role].map(b => (i === n - 1 && role === 'last' ? b : `${b} around the ${c.topic}`));
    let title;
    if (role === 'first') title = titles[Math.min(1, (c.hash + i) % 2)];
    else if (role === 'last') title = titles[titles.length - 1 - ((c.hash >>> 2) % 2)];
    else title = titles[1 + ((i + (c.hash % 3)) % Math.max(1, titles.length - 2))];
    if (usedTitles.has(title) && titles.length >= n) {
      const start = titles.indexOf(title);
      for (let k = 1; k <= titles.length; k++) {
        const cand = titles[(start + k) % titles.length];
        if (!usedTitles.has(cand)) { title = cand; break; }
      }
    }
    usedTitles.add(title);
    const purposeMap = {
      first: `Establish ${lead}, the world of the ${locInfo.location}, and the promise of the ${c.topic}.`,
      middle: `Complicate the ${c.topic} for ${lead}, force a choice, and raise what is at stake.`,
      last: `Pay off the ${c.topic}, land the theme of ${c.theme}, and leave a closing button.`,
      single: `Set up and pay off the ${c.topic} in one tight scene with a clear turn.`,
    };
    const summaryVerbs = {
      'sci-fi': ['discovers a fault in', 'argues about how to control', 'learns who reprogrammed', 'fixes', 'reveals the truth about'],
      mystery: ['questions the room about', 'finds a clue pointing to', 'uncovers a second story about', 'confronts a suspect over', 'explains what really happened to'],
      comedy: ['tries to manage', 'makes a mess of', 'realises the truth about', 'scrambles to save', 'turns into a triumph over'],
      drama: ['arrives to face', 'struggles to speak about', 'finally admits the truth about', 'reaches a turning point over', 'makes peace with'],
      documentary: ['introduces the place and', 'hears different memories of', 'follows the quiet history of', 'shows the people who kept', 'closes on what remains of'],
      news: ['opens the bulletin on', 'gathers reaction to', 'asks what is confirmed about', 'hears the latest on', 'closes the bulletin with'],
      talk: ['welcomes the guest and raises', 'digs into the story behind', 'pushes the guest on', 'hears the honest answer about', 'ends the show on'],
      educational: ['asks the big question about', 'tests a first guess about', 'spots the pattern behind', 'turns a mistake into a lesson about', 'recaps everything learned about'],
      commercial: ['introduces the problem around', 'reveals a better way with', 'demonstrates the benefit of', 'answers the last doubt about', 'closes with a clear offer for'],
    };
    const verb = pickOne(summaryVerbs[c.genre] || summaryVerbs.comedy, i + Math.floor(rng() * 3));
    scenes.push({
      id: `scene-${i + 1}`, index: i, title, location: locInfo.location, set: locInfo.set, lighting,
      cast: castFinal, targetSeconds, targetLines: Math.max(3, Math.round(targetSeconds / 4.3)),
      purpose: purposeMap[role], beats, summary: `${lead} ${verb} the ${c.topic} with ${other} at the ${locInfo.location}.`,
      props: propsForScene(locInfo.location, c.topic, i, mulberry32(mixSeed(c.hash, i + 3))).map(p => p.kind),
    });
  }
  return { scenes, totalSeconds: targets.reduce((a, b) => a + b, 0), sceneCount: n };
}

function buildVisualData(c, chars) {
  const rng = mulberry32(mixSeed(c.hash, 0xa54ff53a));
  const palette = GENRE_PALETTE[c.genre] || GENRE_PALETTE.comedy;
  const lookName = ({
    'sci-fi': 'Neon HUD space adventure', mystery: 'Lamplit noir mystery', comedy: 'Bright illustrated sitcom',
    drama: 'Warm cinematic drama', documentary: 'Observational paper-and-grain documentary', news: 'Crisp evening-news broadcast',
    talk: 'Plummy late-night talk set', educational: 'Chalk-and-primary explainer', commercial: 'Punchy pop-colour promo',
  })[c.genre];
  const lighting = ({ 'sci-fi': 'cool console glow with warm practical lights', mystery: 'single-source lamplight and long shadows', comedy: 'even bright sitcom key light', drama: 'soft window light and deep dusk shadows', documentary: 'available natural light, gentle grain', news: 'even studio key with city-night backdrop', talk: 'warm spotlights and a glowing skyline', educational: 'bright even light with clear colour', commercial: 'high-key product glow' })[c.genre];
  const era = c.genre === 'sci-fi' ? 'near-future orbital frontier' : c.genre === 'documentary' ? 'present day, lived-in' : c.genre === 'news' ? 'present-day newsroom' : 'present day, slightly stylised';
  const style = c.animation ? (c.audience === 'kids' ? 'Bright storybook cartoon with bold outlines and rounded shapes' : 'Expressive 2D cartoon with snappy poses and clean shapes') : `${lookName}, cut-out animated short`;
  const backdropStyle = c.genre === 'sci-fi' ? 'layered starfields, holographic panels and neon edge lighting' : c.genre === 'mystery' ? 'soft gradients, window-blind shadows and a single warm lamp pool' : c.genre === 'news' ? 'clean broadcast panels, ticker bands and studio monitors' : 'flat layered shapes with soft texture, clear foreground/midground/background';
  const locationLooks = [];
  for (let i = 0; i < Math.max(c.sceneCount, 2); i++) {
    const l = c.locations[i % c.locations.length];
    locationLooks.push({ location: l.location, set: l.set, lighting: lightingFor(c.genre, i, c.hash), palette: [palette.background, palette.primary, palette.accent, palette.secondary], era, description: l.set });
  }
  const characterLooks = chars.map((ch, i) => {
    const other = palette[['primary', 'accent', 'highlight'][i % 3]];
    return {
      characterId: ch.id, name: ch.name, role: ch.role,
      outfit: ch.appearance, colors: [ch.color, other, palette.ink],
      silhouette: i === 0 ? 'tall, open stance, easy to read in a wide shot' : i === 1 ? 'compact, angled shoulders, lots of hand gestures' : 'relaxed posture with one signature accessory',
      expression: ch.role.includes('skeptic') || ch.role.includes('inspector') ? 'guarded, one eyebrow raised' : 'open, quick to react',
    };
  });
  const rgb = Object.values(palette).filter(v => /^#[0-9a-f]{6}$/i.test(v));
  return {
    artDirection: c.artDirection, style, look: lookName, medium: c.animation ? '2D cartoon animation' : '2D layered cut-out animation',
    genre: c.genre, palette: { ...palette }, colors: [...new Set([palette.background, palette.primary, palette.accent, palette.secondary, palette.highlight, palette.ink])],
    lighting, era, backdropStyle, texture: c.genre === 'documentary' ? 'fine paper grain' : c.genre === 'sci-fi' ? 'subtle scanlines and glow' : 'soft flat shading with light grain',
    lineWeight: c.animation ? 'bold (3-4 px) clean outlines' : 'thin (2 px) consistent outlines',
    camera: { defaultShot: 'auto', coverage: ['wide', 'left', 'right'], movement: 'gentle push-ins on key lines, static wides for action beats', zoomRange: [1.0, 1.6] },
    locationLooks: locationLooks.slice(0, Math.max(c.sceneCount, 2)),
    characterLooks,
    paletteCount: rgb.length,
    notes: [
      `Art direction "${c.artDirection}" keeps every scene in one visual language.`,
      `Palette "${palette.name}" pairs ${palette.primary} against ${palette.background} for readable characters.`,
      'Backdrops are original procedural vector compositions; no external assets are required.',
    ],
    seed: mixSeed(c.hash, 0x510e527f),
  };
}

// ---------------------------------------------------------------------------
// scene.write / scene.revise internals
// ---------------------------------------------------------------------------
const ORDINAL_WORDS = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4, sixth: 5, seventh: 6, eighth: 7, '1st': 0, '2nd': 1, '3rd': 2, '4th': 3, '5th': 4, '6th': 5, '7th': 6, '8th': 7 };

function requestTextOf(input, ctx) {
  const src = [input, ctx].filter(Boolean);
  for (const s of src) {
    if (typeof s === 'string' && s.trim()) return s.trim();
    if (s && typeof s === 'object') {
      const t = readString(s.note, s.feedback, s.instruction, s.request, s.message, s.text, s.command, s.prompt, s.revisionNote, s.comment);
      if (t) return t;
    }
  }
  return '';
}

function resolveSceneRequest(input = {}, ctx = {}, mode = 'write') {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const outlineSource = safeInput.outline?.scenes ?? (Array.isArray(safeInput.outline) ? safeInput.outline : null) ?? safeInput.outlineScenes ?? null;
  const outlineScenes = Array.isArray(outlineSource) ? outlineSource.slice(0, MAX_SCENES) : [];
  const suppliedScenesRaw = [safeInput.scenes, safeInput.screenplay?.scenes, safeInput.existingScenes, safeInput.previousScenes,
    safeInput.creative?.screenplay?.scenes, safeInput.project?.creative?.screenplay?.scenes, ctx?.screenplay?.scenes, ctx?.existingScenes,
    ctx?.project?.creative?.screenplay?.scenes].find(a => Array.isArray(a) && a.some(s => s && typeof s === 'object' && Array.isArray(s.lines)));
  const suppliedScenes = Array.isArray(suppliedScenesRaw) ? suppliedScenesRaw : (Array.isArray(safeInput.scenes) ? safeInput.scenes : Array.isArray(safeInput.screenplay?.scenes) ? safeInput.screenplay.scenes : Array.isArray(safeInput.existingScenes) ? safeInput.existingScenes : []);
  const sceneArg = safeInput.scene && typeof safeInput.scene === 'object' ? safeInput.scene : null;
  let sceneId = readString(sceneArg?.id, sceneArg?.sceneId, safeInput.sceneId) || null;
  const indexSource = sceneArg?.index ?? safeInput.sceneIndex ?? safeInput.index ?? null;
  let index = indexSource != null && Number.isFinite(Number(indexSource)) ? clamp(Math.round(Number(indexSource)), 0, MAX_SCENES - 1) : null;
  if (index == null && sceneId) {
    const inOutline = outlineScenes.findIndex(s => (s.id || s.sceneId) === sceneId);
    const inSupplied = suppliedScenes.findIndex(s => s && s.id === sceneId);
    if (inOutline >= 0) index = inOutline;
    else if (inSupplied >= 0) index = inSupplied;
    else { const m = /(\d+)\s*$/.exec(String(sceneId)); index = m ? clamp(Number(m[1]) - 1, 0, MAX_SCENES - 1) : 0; }
  }
  if (index == null) index = 0;
  const outlineScene = sceneArg || outlineScenes.find(s => (s.id || s.sceneId) === sceneId) || outlineScenes[index] || null;
  const suppliedScene = suppliedScenes.find(s => s && s.id === sceneId) || suppliedScenes[index] || null;
  sceneId = sceneId || outlineScene?.id || outlineScene?.sceneId || suppliedScene?.id || `scene-${index + 1}`;
  const sceneCount = Math.max(1, clamp(outlineScenes.length || suppliedScenes.length || c.sceneCount, 1, MAX_SCENES));
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const nameByKey = new Map();
  for (const ch of chars) { nameByKey.set(ch.id.toLowerCase(), ch.name); nameByKey.set(ch.name.toLowerCase(), ch.name); }
  const castSource = [outlineScene?.cast, sceneArg?.cast, suppliedScene?.cast].find(a => Array.isArray(a) && a.length);
  let cast = castSource ? castSource.map(e => nameByKey.get(speakerKey(e)) || (typeof e === 'string' ? e : e?.name) || null).filter(Boolean) : [];
  if (!cast.length) cast = sceneCastFor(c.genre, chars, index, sceneCount);
  // Keep the scene cast to at most 4 speakers for readable dialogue.
  cast = [...new Set(cast)].slice(0, 4);
  const locInfo = c.locations[index % c.locations.length];
  const location = [sceneArg?.location, outlineScene?.location, suppliedScene?.location].find(l => LOCATION_VOCAB.includes(l)) || locInfo.location;
  const set = readString(sceneArg?.set, outlineScene?.set, suppliedScene?.set) || (c.locations.find(l => l.location === location)?.set) || locInfo.set;
  const lighting = [sceneArg?.lighting, outlineScene?.lighting, suppliedScene?.lighting].find(l => LIGHTING_VALUES.includes(l)) || lightingFor(c.genre, index, c.hash);
  const titles = SCENE_TITLES[c.genre] || SCENE_TITLES.comedy;
  const title = readString(sceneArg?.title, outlineScene?.title, suppliedScene?.title) || titles[(index + (c.hash % titles.length)) % titles.length];
  const lineSum = (s) => Array.isArray(s?.lines) ? s.lines.reduce((a, l) => a + (Number(l.duration) || 0), 0) : 0;
  const splitTargets = splitSceneDurations(c.durationSeconds, sceneCount);
  const explicitTarget = Number.isFinite(Number(safeInput.targetSeconds)) && Number(safeInput.targetSeconds) > 0 ? Number(safeInput.targetSeconds) : null;
  const targetSeconds = clamp(Math.round(
    explicitTarget ?? (Number.isFinite(Number(sceneArg?.targetSeconds)) && Number(sceneArg.targetSeconds) > 0 ? Number(sceneArg.targetSeconds) : null)
    ?? (Number.isFinite(Number(outlineScene?.targetSeconds)) && Number(outlineScene.targetSeconds) > 0 ? Number(outlineScene.targetSeconds) : null)
    ?? ((mode === 'revise' ? lineSum(sceneArg || suppliedScene) : 0) || null)
    ?? splitTargets[Math.min(index, splitTargets.length - 1)]
    ?? 30,
  ), 1, 480);
  const summary = readString(sceneArg?.summary, outlineScene?.summary, suppliedScene?.summary)
    || `${sceneCastFor(c.genre, chars, index, sceneCount)[0] || cast[0]} faces the ${c.topic} at the ${location}.`;
  const propFromOutline = outlineScene?.props?.[0];
  const prop = readString(safeInput.prop, typeof propFromOutline === 'object' ? propFromOutline?.kind : propFromOutline, sceneArg?.props?.[0]?.kind)
    || (LOCATION_PROPS[location] || LOCATION_PROPS.studio)[0][0];
  // Lines already used elsewhere (so new scenes never repeat them).
  const seen = new Set();
  const addSeenScene = (s) => {
    if (!s || typeof s !== 'object') return;
    if (s.id === sceneId) return;
    for (const l of Array.isArray(s.lines) ? s.lines : []) {
      if (l.silent || l.speaker == null) { const k = normalizeLineKey(l.action || l.text); if (k) seen.add(`action:${k}`); }
      else { const k = normalizeLineKey(l.text); if (k) seen.add(k); }
    }
  };
  if (mode === 'write') {
    for (const s of suppliedScenes) addSeenScene(s);
    for (const s of Array.isArray(safeInput.previousScenes) ? safeInput.previousScenes : []) addSeenScene(s);
    for (const s of Array.isArray(safeInput.existingScenes) ? safeInput.existingScenes : []) addSeenScene(s);
  } else {
    // For a revision, never treat the target scene's own old lines as duplicates.
    if (Array.isArray(safeInput.scenes)) for (const s of safeInput.scenes) addSeenScene(s);
    if (Array.isArray(safeInput.screenplay?.scenes)) for (const s of safeInput.screenplay.scenes) addSeenScene(s);
    if (Array.isArray(safeInput.otherScenes)) for (const s of safeInput.otherScenes) addSeenScene(s);
  }
  if (Array.isArray(safeInput.avoidLines)) for (const t of safeInput.avoidLines) { const k = normalizeLineKey(t); if (k) seen.add(k); }

  const note = mode === 'revise' ? requestTextOf(safeInput, ctx) : '';
  let genreForLines = normalizeGenreValue(safeInput.genreForLines) || c.genre;
  let actionEvery = 4;
  let templateOffset = 0;
  let noteSeen = 0;
  if (mode === 'revise') {
    const lower = note.toLowerCase();
    noteSeen = hashString(note);
    if (/\b(funnier|funny|joke|jokes|comedy|comedic|hilar|lighten)\b/.test(lower)) genreForLines = 'comedy';
    else if (/\b(serious|dramatic|drama|emotional|heartfelt|sad|tear)\b/.test(lower)) genreForLines = 'drama';
    else if (/\b(scary|scarier|suspense|suspenseful|mysterious|mystery|creepy|tense)\b/.test(lower)) genreForLines = 'mystery';
    else if (/\b(educational|explain|teach|lesson)\b/.test(lower)) genreForLines = 'educational';
    if (/\b(more action|less talk|more physical|more visual|more silent|less dialogue)\b/.test(lower)) actionEvery = 3;
    if (/\b(more dialogue|less action|talk more|fewer visual)\b/.test(lower)) actionEvery = 6;
    templateOffset = 3 + (noteSeen % 13);
  }
  const seedBase = Number.isFinite(Number(safeInput.seed)) ? Number(safeInput.seed) >>> 0 : mixSeed(c.hash, 0x1f83d9ab);
  const seed = mode === 'revise' ? mixSeed(seedBase, noteSeen + 0x3c6ef372) : seedBase;
  return {
    c, chars, cast, index, sceneCount, sceneId, title, location, set, lighting, targetSeconds, summary, prop,
    outlineScene, suppliedScene, seen, genre: genreForLines, baseGenre: c.genre, actionEvery, templateOffset, seed, note,
    product: readString(safeInput.concept?.tagline, c.title),
  };
}

function runSceneGeneration(req, task) {
  const gen = generateScene({
    genre: req.genre, sceneIndex: req.index, sceneCount: req.sceneCount, sceneId: req.sceneId, sceneCast: req.cast,
    castDetails: req.chars, targetSeconds: req.targetSeconds, topics: req.c.topics, topic: req.c.topic, topic2: req.c.topic2,
    prop: req.prop, location: req.location, title: req.c.title, theme: req.c.theme, product: req.product,
    seed: mixSeed(req.seed, req.index + 1), seen: req.seen, actionEvery: req.actionEvery, templateOffset: req.templateOffset, actionOffset: req.templateOffset,
  });
  const cast = gen.speakers.length ? gen.speakers : req.cast.slice(0, 1);
  const scene = {
    id: req.sceneId, index: req.index, title: req.title, location: req.location, lighting: req.lighting,
    set: req.set, cast, targetSeconds: req.targetSeconds, summary: req.summary,
    totalSeconds: gen.totalSeconds, lines: gen.lines,
  };
  return scene;
}

const REPLACEMENT_SCENE_BANKS = {
  press: {
    action: 'Cameras flash as the speaker steps up to a podium lined with microphones.',
    lines: [
      'Thank you all for coming. I will keep this press briefing brief.',
      'The official statement is simple: the story changed this morning.',
      'I can confirm one detail for the reporters, and only one.',
      'No further questions. The media office has the full statement.',
      'Please hold your questions until the press office finishes.',
      'We are here to set the record straight for the cameras.',
      'That is all. This press conference is over.',
    ],
  },
  court: {
    action: 'The courtroom falls quiet as the judge lifts the gavel.',
    lines: [
      'The court will come to order. Please be seated.',
      'Counsel, address the bench and keep to the facts.',
      'The record will show exactly what was entered today.',
      'I will hear one more witness before the recess.',
      'You may step down. The court thanks you.',
      'This hearing is adjourned until tomorrow morning.',
    ],
  },
};

function buildReplacementScene(req, kind) {
  const bank = REPLACEMENT_SCENE_BANKS[kind];
  if (!bank) return null;
  const target = clamp(Math.round(Number(req.targetSeconds) || 12), 3, 120);
  const names = (Array.isArray(req.cast) && req.cast.length ? req.cast : (req.chars || []).map(c => c.name)).filter(Boolean);
  if (!names.length) names.push('Speaker', 'Reporter');
  const spokenWanted = Math.min(bank.lines.length, Math.max(3, Math.round(target / 3.4)));
  const useAction = target >= 6 && spokenWanted >= 3;
  let chosen = bank.lines.slice(0, spokenWanted).map((text, i) => ({ speaker: names[i % names.length], text }));
  if (useAction) chosen.unshift({ silent: true, speaker: null, text: '', action: bank.action });
  const minFor = l => l.silent ? 1.5 : Math.max(1, Math.ceil((Array.from(l.text).length / 16) * 10) / 10 + 0.2);
  let mins = chosen.map(minFor);
  while (mins.reduce((a, b) => a + b, 0) > target && chosen.length > 2) {
    let idx = chosen.length - 1;
    if (chosen[idx].silent) idx -= 1;
    if (idx < 0) break;
    chosen.splice(idx, 1);
    mins = chosen.map(minFor);
  }
  const sumMin = mins.reduce((a, b) => a + b, 0);
  const remaining = Math.max(0, target - sumMin);
  const weights = chosen.map(l => l.silent ? 0.5 : Math.max(1, Array.from(l.text).length / 18));
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const lines = chosen.map((l, i) => {
    const raw = Math.min(30, mins[i] + remaining * (weights[i] / totalW));
    const duration = round1(raw);
    return l.silent
      ? { id: `${req.sceneId}-l${i + 1}`, sceneId: req.sceneId, speaker: null, text: '', silent: true, action: l.action, duration, kind: 'action' }
      : { id: `${req.sceneId}-l${i + 1}`, sceneId: req.sceneId, speaker: l.speaker, text: l.text.slice(0, 240), duration, emotion: i % 2 ? 'suspicious' : 'warm', gesture: ['present', 'point', 'nod'][i % 3], kind: 'dialogue' };
  });
  for (let i = lines.length - 1; i >= 0; i--) {
    const total = round1(lines.reduce((a, l) => a + l.duration, 0));
    const delta = round1(target - total);
    if (Math.abs(delta) < 0.05) break;
    lines[i].duration = Math.min(30, Math.max(1, round1(lines[i].duration + delta)));
  }
  return {
    id: req.sceneId, index: req.index, title: req.title, location: req.location, lighting: req.lighting,
    set: req.set, cast: [...new Set(lines.filter(l => l.speaker).map(l => l.speaker))],
    targetSeconds: target, summary: req.summary, totalSeconds: target, lines,
  };
}

function mockSceneWrite(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  // Revision rewrites arrive through the same scene.write task with an explicit
  // revision mode/instruction/previous lines; use the revision seed and note so
  // the refreshed scene is genuinely different from the original draft.
  const revisionish = safeInput.mode === 'revision' || !!safeInput.revision
    || !!(safeInput.scene && (safeInput.scene.instruction || safeInput.scene.needsWriting || Array.isArray(safeInput.scene.previousLines)))
    || !!(safeInput.instruction || safeInput.note || safeInput.feedback);
  const req = resolveSceneRequest(safeInput, ctx, revisionish ? 'revise' : 'write');
  let scene = runSceneGeneration(req, 'scene.write');
  if (revisionish) {
    const prevTexts = Array.isArray(safeInput.scene?.previousLines) ? safeInput.scene.previousLines.map(l => String(l?.text ?? '')) : [];
    const unchanged = prevTexts.length && scene.lines.length === prevTexts.length
      && scene.lines.every((l, i) => String(l.text ?? '') === prevTexts[i]);
    if (unchanged) {
      // Very short scenes have only a few fitting lines; change the beat mix so a
      // revision still produces a visibly different (and valid) pass.
      const alt = runSceneGeneration({ ...req, actionEvery: 2, templateOffset: req.templateOffset + 5, seed: mixSeed(req.seed, 0x9e3779b9) }, 'scene.write');
      const altChanged = alt.lines.length !== prevTexts.length || alt.lines.some((l, i) => String(l.text ?? '') !== prevTexts[i]);
      if (altChanged) scene = alt;
    }
  }
  if (revisionish) {
    const kindText = [
      safeInput.scene?.description, safeInput.scene?.instruction, req.note, req.set, safeInput.note, safeInput.instruction,
    ].filter(Boolean).join(' ');
    const kind = /\b(press (?:conference|briefing|room)|media briefing|news conference|presser)\b/i.test(kindText) ? 'press'
      : /\b(court\s*room|court\s*house|courthouse|tribunal|hearing room|\btrial\b)\b/i.test(kindText) ? 'court'
        : null;
    if (kind) {
      const special = buildReplacementScene(req, kind);
      if (special) scene = special;
    }
  }
  if (revisionish && req.note) scene.revision = { note: req.note.slice(0, 200) };
  return { mock: true, source: MOCK_SOURCE, task: 'scene.write', ...scene, scene: { ...scene } };
}

function mockSceneRevise(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const note = requestTextOf(safeInput, ctx);
  const lower = note.toLowerCase();
  const targets = [];
  const singleExplicit = safeInput.scene || safeInput.sceneId != null || safeInput.sceneIndex != null || safeInput.index != null;
  const supplied = Array.isArray(safeInput.scenes) ? safeInput.scenes : Array.isArray(safeInput.screenplay?.scenes) ? safeInput.screenplay.scenes : [];
  if (supplied.length && (safeInput.all === true || !singleExplicit)) {
    // Revise only the referenced scene when one is named in the note, otherwise every supplied scene.
    const ref = findSceneRef(note, supplied);
    if (ref && ref.index != null) targets.push(supplied[ref.index]);
    else for (const s of supplied) targets.push(s);
  } else if (supplied.length && singleExplicit) {
    const base = resolveSceneRequest(safeInput, ctx, 'revise');
    targets.push(supplied[base.index] || supplied[0]);
  } else targets.push(null);

  const reviseOne = (orig) => {
    const localInput = { ...safeInput, note };
    if (orig) {
      // Reuse the original scene's identity/target unless the note asks for a length change.
      localInput.scene = { ...orig };
      localInput.sceneId = orig.id;
      localInput.sceneIndex = supplied.indexOf(orig) >= 0 ? supplied.indexOf(orig) : (orig.index ?? safeInput.sceneIndex ?? 0);
      localInput.targetSeconds = undefined;
      delete localInput.targetSeconds;
    } else {
      delete localInput.targetSeconds;
      if (safeInput.scene) localInput.scene = safeInput.scene;
    }
    const req = resolveSceneRequest(localInput, ctx, 'revise');
    const before = req.suppliedScene ? { id: req.suppliedScene.id, targetSeconds: req.suppliedScene.targetSeconds ?? req.targetSeconds } : null;
    const changes = [];
    let newTarget = req.targetSeconds;
    if (/\b(short(?:er|en)?|trim|tighten|condense|cut (?:it|the scene|this)?\s*(?:down|short)?|faster|snappier|brief(?:er)?)\b/.test(lower) && !/\b(not (?:too )?short)\b/.test(lower)) {
      newTarget = Math.max(4, Math.round(req.targetSeconds * (/\b(slightly|a bit|little)\b/.test(lower) ? 0.8 : 0.6)));
      changes.push(`Shortened target from ${req.targetSeconds}s to ${newTarget}s.`);
    } else if (/\b(long(?:er)?|expand|pad|extend|more detail|slower|deeper)\b/.test(lower)) {
      newTarget = Math.min(480, Math.round(req.targetSeconds * 1.4));
      changes.push(`Extended target from ${req.targetSeconds}s to ${newTarget}s.`);
    }
    if (/\b(\d+(?:\.\d+)?)\s*(?:-|\s)?(?:second|seconds|sec|s)\b/.test(lower) && /\b(make|target|exactly|should be|runtime|length)\b/.test(lower)) {
      const m = lower.match(/\b(\d+(?:\.\d+)?)\s*(?:-|\s)?(?:second|seconds|sec|s)\b/);
      const d = Math.round(Number(m[1]));
      if (d >= 2 && d <= 480) { newTarget = d; changes.push(`Set target to ${d}s as requested.`); }
    }
    if (Number.isFinite(Number(safeInput.targetSeconds)) && Number(safeInput.targetSeconds) > 0) { newTarget = clamp(Math.round(Number(safeInput.targetSeconds)), 1, 480); changes.push(`Used explicit target ${newTarget}s.`); }
    if (req.genre !== req.baseGenre) changes.push(`Rewrote lines in a ${req.genre} tone.`);
    if (req.actionEvery !== 4) changes.push(req.actionEvery < 4 ? 'Added more silent/action beats.' : 'Added more dialogue and fewer action beats.');
    if (!changes.length) changes.push(`Rewrote dialogue with a fresh voice pass for the note: "${truncateAtWord(note || 'general polish', 80)}".`);
    const req2 = { ...req, targetSeconds: newTarget };
    const scene = runSceneGeneration(req2, 'scene.revise');
    scene.revision = { note: note || 'revise scene', changes, before, targetSecondsBefore: req.targetSeconds, targetSecondsAfter: newTarget };
    return scene;
  };

  const revised = targets.map(reviseOne);
  const first = revised[0];
  const result = {
    mock: true, source: MOCK_SOURCE, task: 'scene.revise', ...first, scene: { ...first },
    revision: { ...first.revision, scenesRevised: revised.length, changes: revised.flatMap(s => s.revision.changes) },
  };
  if (revised.length > 1) {
    result.scenes = revised;
    result.revised = revised.map(s => ({ id: s.id, targetSeconds: s.targetSeconds, lines: s.lines.length }));
    result.lines = first.lines;
  }
  return result;
}

// ---------------------------------------------------------------------------
// scene.breakdown / scene.direction
// ---------------------------------------------------------------------------
function getScenesFromInput(input, c, chars) {
  if (Array.isArray(input.scenes) && input.scenes.length) return input.scenes;
  if (Array.isArray(input.screenplay?.scenes) && input.screenplay.scenes.length) return input.screenplay.scenes;
  if (input.scene && typeof input.scene === 'object') return [input.scene];
  if (Array.isArray(input.outline?.scenes) && input.outline.scenes.length) return input.outline.scenes;
  return buildOutlineData(c, chars, c.locations).scenes;
}

function mockSceneBreakdown(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const sources = getScenesFromInput(safeInput, c, chars);
  const byKey = new Map();
  for (const ch of chars) { byKey.set(ch.id.toLowerCase(), ch); byKey.set(ch.name.toLowerCase(), ch); }
  const resources = [];
  const scenes = sources.map((s, i) => {
    const sceneId = s.id || `scene-${i + 1}`;
    const location = LOCATION_VOCAB.includes(s.location) ? s.location : c.locations[i % c.locations.length].location;
    const locInfo = c.locations.find(l => l.location === location) || c.locations[i % c.locations.length];
    const set = readString(s.set) || locInfo.set;
    const lighting = LIGHTING_VALUES.includes(s.lighting) ? s.lighting : lightingFor(c.genre, i, c.hash);
    let cast = (Array.isArray(s.cast) ? s.cast : []).map(e => byKey.get(speakerKey(e))).filter(Boolean);
    if (!cast.length) cast = chars.slice(0, Math.min(2, chars.length));
    const rng = mulberry32(mixSeed(c.hash, 0x71374491 + i * 17));
    const props = propsForScene(location, c.topic, i, rng).map((p, k) => ({
      id: `${sceneId}-prop-${k + 1}`, sceneId, kind: p.kind, label: p.label, ...(cast[k % cast.length] ? { ownerId: cast[k % cast.length].id } : {}),
    }));
    const sceneResources = [{
      kind: 'scene', sceneId, description: `Original backdrop for "${readString(s.title) || `Scene ${i + 1}`}": ${set}`,
      spec: { location, lighting, description: set, seed: mixSeed(c.hash, i + 41) },
    }];
    for (const p of props) {
      sceneResources.push({ kind: 'prop', sceneId, description: `${p.kind === 'vector' ? 'Custom vector prop' : `${cap(p.kind)} prop`}${p.label ? ` labelled "${p.label}"` : ''} for the ${location} scene`, spec: { kind: p.kind, ...(p.label ? { label: p.label } : {}), color: chars[i % chars.length]?.color || '#f0b24a' } });
    }
    resources.push(...sceneResources);
    return {
      sceneId, title: readString(s.title) || `Scene ${i + 1}`, index: i, location, lighting, set,
      cast: cast.map(ch => ({ id: ch.id, name: ch.name, role: ch.role })),
      castIds: cast.map(ch => ch.id), props, resources: sceneResources,
    };
  });
  return {
    mock: true, source: MOCK_SOURCE, task: 'scene.breakdown',
    scenes, characters: chars.map(ch => ({ id: ch.id, name: ch.name, role: ch.role, archetype: ch.archetype })),
    resources, propKinds: PROP_KINDS.slice(0, 20),
  };
}

function mockSceneDirection(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const sources = getScenesFromInput(safeInput, c, chars);
  const scene = sources[0] || {};
  const index = Number.isFinite(Number(scene.index)) ? Number(scene.index) : 0;
  const sceneId = scene.id || 'scene-1';
  const location = LOCATION_VOCAB.includes(scene.location) ? scene.location : c.locations[index % c.locations.length].location;
  const locInfo = c.locations.find(l => l.location === location) || c.locations[index % c.locations.length];
  const set = readString(scene.set) || locInfo.set;
  const lighting = LIGHTING_VALUES.includes(scene.lighting) ? scene.lighting : lightingFor(c.genre, index, c.hash);
  const palette = GENRE_PALETTE[c.genre] || GENRE_PALETTE.comedy;
  const byKey = new Map();
  for (const ch of chars) { byKey.set(ch.id.toLowerCase(), ch); byKey.set(ch.name.toLowerCase(), ch); }
  const cast = (Array.isArray(scene.cast) && scene.cast.length ? scene.cast.map(e => byKey.get(speakerKey(e)) || { id: slugify(typeof e === 'string' ? e : e?.name || 'actor'), name: typeof e === 'string' ? e : e?.name || 'Actor', role: 'performer' }) : chars.slice(0, Math.min(3, chars.length)));
  const n = cast.length || 1;
  const xsFor = { 1: [640], 2: [430, 850], 3: [330, 640, 950], 4: [250, 510, 770, 1030] }[n] || Array.from({ length: n }, (_, i) => Math.round(180 + (i * (920 / Math.max(1, n - 1)))));
  const placements = cast.map((ch, i) => ({
    actorId: ch.id, characterId: ch.id, name: ch.name, x: xsFor[i] ?? 640, y: i % 2 === 0 ? 560 : 545, scale: n > 3 ? 0.9 : 0.98, flip: i % 2 === 1,
  }));
  const lines = Array.isArray(scene.lines) ? scene.lines : [];
  const lineCount = lines.length || 8;
  const rng = mulberry32(mixSeed(c.hash, 0xb5c0fbcf + index * 31));
  const coverage = [];
  const speakerKeys = new Set(cast.map(ch => speakerKey(ch.name)));
  let spokenCount = 0;
  for (let li = 0; li < lineCount; li++) {
    const l = lines[li];
    const known = l && !isActionLine(l);
    if (!known && lines.length) continue;
    let speakerIdx = known ? cast.findIndex(ch => speakerKey(ch.name) === speakerKey(l.speaker)) : -1;
    if (known && speakerIdx < 0) speakerIdx = spokenCount % n;
    const isFirst = coverage.length === 0;
    const isLast = known && lines.length && li === lines.length - 1;
    const shot = isFirst || isLast ? 'wide' : speakerIdx % 3 === 0 ? 'left' : speakerIdx % 3 === 1 ? 'right' : 'auto';
    coverage.push({
      line: li, shot, ...(speakerIdx >= 0 ? { focus: [cast[speakerIdx].id], zoom: shot === 'wide' ? 1.0 : 1.25 } : { focus: [], zoom: 1.0 }),
      ...(known ? { speaker: cast[speakerIdx].name } : { action: true }),
    });
    if (known) spokenCount++;
    if (coverage.length >= 30) break;
  }
  const propKinds = propsForScene(location, c.topic, index, rng);
  const props = propKinds.map((p, k) => ({
    id: `${sceneId}-${p.kind}-${k + 1}`, kind: p.kind, x: clamp(180 + ((k * 317 + index * 97) % 920), 160, 1120), y: 600 + (k % 2) * 22,
    scale: 0.9, label: p.label, ...(k === 0 && cast[0] ? { ownerId: cast[0].id } : {}),
  }));
  const soundEvents = [
    { at: 0, line: 0, kind: 'ambience', label: location, description: `Quiet ${location} room tone with occasional distant movement.` },
    ...(c.genre === 'mystery' ? [{ at: 2, line: Math.min(1, Math.max(0, lineCount - 1)), kind: 'sfx', label: 'floorboard creak', description: 'A single soft creak under footsteps.' }]
      : c.genre === 'sci-fi' ? [{ at: 1, line: Math.min(1, Math.max(0, lineCount - 1)), kind: 'sfx', label: 'console chirp', description: 'A short two-note console alert.' }]
        : c.genre === 'comedy' ? [{ at: 1, line: Math.min(1, Math.max(0, lineCount - 1)), kind: 'sfx', label: 'soft thud', description: 'A gentle comic thump off-screen.' }]
          : c.genre === 'news' ? [{ at: 0, line: 0, kind: 'sfx', label: 'news sting', description: 'A brief broadcast headline sting.' }]
            : []),
    ...(c.genre === 'commercial' || c.genre === 'talk' ? [{ at: 0, line: 0, kind: 'music', label: c.genre === 'commercial' ? 'upbeat promo bed' : 'warm house band bed', description: 'Light instrumental underscore, no vocals.' }] : []),
  ];
  const performanceHints = {};
  cast.forEach((ch, i) => {
    performanceHints[ch.id] = {
      emotion: c.genre === 'mystery' ? 'suspicious' : c.genre === 'comedy' ? 'warm' : c.genre === 'sci-fi' ? 'nervous' : 'neutral',
      gesture: ['present', 'point', 'nod', 'think'][i % 4],
      notes: `${ch.name} stays readable in ${ch.role}; keep gestures small and repeatable.`,
    };
  });
  const mood = c.genre === 'mystery' ? 'tense, lamplit curiosity' : c.genre === 'comedy' ? 'bright, playful chaos' : c.genre === 'sci-fi' ? 'wonder with a ticking clock' : c.genre === 'drama' ? 'quiet, honest tension' : c.genre === 'commercial' ? 'upbeat and effortless' : `${c.tone} ${c.genre}`;
  const direction = {
    sceneId, title: readString(scene.title) || `Scene ${index + 1}`, index, location, lighting, mood,
    backdrop: { description: set, location, lighting, palette: [palette.background, palette.primary, palette.accent, palette.secondary], era: c.genre === 'sci-fi' ? 'near-future' : 'present day', seed: mixSeed(c.hash, 0xef2d1a5b + index) },
    placements, props,
    camera: {
      openingShot: 'wide', defaultShot: 'auto', style: c.genre === 'sci-fi' ? 'slow push-ins with console inserts' : c.genre === 'comedy' ? 'snappy singles and wide reactions' : c.genre === 'mystery' ? 'measured wides and tight reaction singles' : 'steady coverage with gentle push-ins',
      coverage, zoom: 1.25,
    },
    cameraHints: { perLine: coverage.map(cv => ({ line: cv.line, shot: cv.shot, focus: cv.focus })) },
    soundEvents,
    soundHints: { ambience: location, music: c.genre === 'commercial' || c.genre === 'talk' ? 'instrumental bed' : 'none by default', sfx: soundEvents.filter(e => e.kind === 'sfx').map(e => e.label) },
    performanceHints,
    notes: ['Actor positions use 1280x720 stage pixels; re-center after any set change.', 'No voice synthesis is planned; sound events are procedural only.'],
  };
  direction.placements.forEach(p => { if (!speakerKeys.has(speakerKey(p.name))) speakerKeys.add(speakerKey(p.name)); });
  return { mock: true, source: MOCK_SOURCE, task: 'scene.direction', ...direction, scene: { ...direction } };
}

// ---------------------------------------------------------------------------
// revision.plan detection
// ---------------------------------------------------------------------------
const GENRE_WORD_MAP = {
  'sci-fi': 'sci-fi', 'sci fi': 'sci-fi', 'scifi': 'sci-fi', 'science fiction': 'sci-fi', mystery: 'mystery', comedy: 'comedy', drama: 'drama',
  documentary: 'documentary', news: 'news', 'talk show': 'talk', talk: 'talk', educational: 'educational',
  horror: 'drama', romance: 'drama', 'romantic comedy': 'comedy', romcom: 'comedy', thriller: 'mystery', fantasy: 'sci-fi', western: 'drama', musical: 'comedy', noir: 'mystery',
};

const CANONICAL_SETTINGS = [
  { re: /press\s+(?:conference|briefing|room)/i, label: 'press conference', location: 'studio', set: 'A press conference room with a podium, clustered microphones, camera flashes and a wall of reporters.' },
  { re: /court\s*room|court\s*house|trial|hearing/i, label: 'courtroom', location: 'studio', set: 'A wood-panelled courtroom with a judge\'s bench, witness stand, gallery benches and a hovering hush.' },
  { re: /interrogation\s+room/i, label: 'interrogation room', location: 'apartment', set: 'A bare interrogation room with a steel table, two chairs, a one-way mirror and a swinging lamp.' },
  { re: /hospital|clinic|ward|emergency room/i, label: 'hospital', location: 'studio', set: 'A quiet hospital corridor with curtained bays, a nurses\' station and a humming vending machine.' },
  { re: /news\s*room|newsroom/i, label: 'newsroom', location: 'studio', set: 'A busy newsroom of cluttered desks, wall monitors and a ticker glowing above the assignment board.' },
  { re: /space\s*ship|starship|spaceship|bridge|space\s*station|moon\s*base|spacecraft/i, label: 'spaceship bridge', location: 'studio', set: 'A starship bridge with a curved console, drifting star charts and a captain\'s chair lit from below.' },
  { re: /wedding|gala|banquet|ball|reception|award/i, label: 'banquet hall', location: 'banquet', set: 'A banquet hall with round tables, a string trio and a three-tier cake under a spotlight.' },
  { re: /beach|shore|coast|seaside/i, label: 'beach', location: 'park', set: 'A palm-lined beach boardwalk with a striped lifeguard tower and waves folding onto the sand.' },
  { re: /garden|park|forest|woods|playground/i, label: 'park', location: 'park', set: 'A leafy park with a duck pond, a warped wooden bench and a path of cracked flagstones.' },
  { re: /library|archive|bookshop/i, label: 'library', location: 'library', set: 'A hushed library with towering shelves, brass reading lamps and a rolling ladder.' },
  { re: /class\s*room|school|lecture\s*hall/i, label: 'classroom', location: 'classroom', set: 'A sunny classroom with a green chalkboard, pinned paintings and desks carved with initials.' },
  { re: /caf[eé]|coffee\s*shop|coffeehouse/i, label: 'cafe', location: 'cafe', set: 'A sunlit coffee shop with a copper counter, mismatched mugs and a chalk-drawn specials board.' },
  { re: /restaurant|bistro|diner|eatery/i, label: 'restaurant', location: 'restaurant', set: 'A corner bistro with checked tablecloths and a chalkboard menu by the door.' },
  { re: /kitchen|galley/i, label: 'kitchen', location: 'kitchen', set: 'A steamy kitchen with hanging copper pans, a flour-dusted counter and a stockpot bubbling on the range.' },
  { re: /apartment|living\s*room|flat|bedroom|dorm/i, label: 'apartment', location: 'apartment', set: 'A cramped apartment with a sagging couch, a wall of mismatched frames and takeaway boxes on the table.' },
  { re: /street|alley|sidewalk|corner|downtown/i, label: 'street', location: 'street', set: 'A rain-slick corner with a flickering streetlamp and a shuttered newsstand.' },
  { re: /studio|soundstage|television\s*set|broadcast/i, label: 'studio', location: 'studio', set: 'A compact broadcast studio with a curved desk, two cameras and a glowing ON AIR sign.' },
];

function getKnownScenes(input) {
  for (const c of [input?.outline?.scenes, input?.scenes, input?.screenplay?.scenes, input?.project?.creative?.outline?.scenes, input?.project?.creative?.screenplay?.scenes]) {
    if (Array.isArray(c) && c.length) return c;
  }
  return [];
}
function getKnownCharacters(input) {
  for (const c of [input?.characters, input?.cast, input?.concept?.characters, input?.project?.creative?.characters]) {
    const list = toCharacterList(c);
    if (list.length) return list;
  }
  return [];
}

function findSceneRef(text, scenes) {
  const s = String(text ?? '');
  let index = null; let position = null;
  let m = s.match(/\bscene\s*(?:number\s*|#\s*)?(\d+)\b/i);
  if (m) index = Number(m[1]) - 1;
  if (index == null) {
    m = s.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|1st|2nd|3rd|4th|5th|6th|7th|8th|last|final|opening)\s+(?:scene|act)\b/i);
    if (m) {
      const o = m[1].toLowerCase();
      if (o === 'last' || o === 'final') position = 'last';
      else if (o === 'opening') index = 0;
      else index = ORDINAL_WORDS[o] ?? 0;
    }
  }
  if (index == null && position == null) {
    if (/\b(?:the\s+)?(?:ending|finale)\b/i.test(s)) position = 'last';
  }
  if (index == null && position == null) return null;
  if (position === 'last') {
    if (scenes.length) index = scenes.length - 1;
    return { index, sceneId: index != null ? (scenes[index]?.id || scenes[index]?.sceneId || `scene-${index + 1}`) : null, position: 'last' };
  }
  index = clamp(index, 0, MAX_SCENES - 1);
  return { index, sceneId: scenes[index]?.id || scenes[index]?.sceneId || `scene-${index + 1}`, position: scenes.length && index === scenes.length - 1 ? 'last' : 'index' };
}

function resolveNamedCharacter(raw, characters) {
  const name = String(raw ?? '').trim();
  if (!name) return null;
  const lower = name.toLowerCase();
  const direct = characters.find(c => c.name.toLowerCase() === lower || c.id.toLowerCase() === lower);
  if (direct) return direct;
  const rolePatterns = {
    villain: /villain|antagonist|rival|menac|scheming|wicked|bully|enemy|baddie/i,
    antagonist: /villain|antagonist|rival|menac|scheming|wicked|enemy/i,
    hero: /\blead\b|hero|protagonist|chief|anchor|host|explainer/i,
    lead: /\blead\b|hero|protagonist|chief|anchor|host|explainer/i,
    sidekick: /sidekick|best friend|companion|apprentice|intern|cadet|rookie|assistant/i,
    host: /host|anchor|narrator|explainer/i,
    guest: /guest|witness|expert|suspect/i,
    narrator: /narrator/i,
    announcer: /announcer/i,
  };
  const pat = rolePatterns[lower];
  if (pat) {
    const byRole = characters.find(c => pat.test(`${c.role} ${c.archetype || ''} ${c.personality || ''}`));
    if (byRole) return byRole;
  }
  return null;
}

function detectRevisionPlan(request, input = {}) {
  const text = String(request ?? '').trim();
  const lower = text.toLowerCase();
  const scenes = getKnownScenes(input);
  const characters = getKnownCharacters(input);
  const edits = [];
  const add = (edit) => edits.push(edit);
  const lastSceneRef = scenes.length ? { index: scenes.length - 1, sceneId: scenes[scenes.length - 1].id || `scene-${scenes.length}`, position: 'last' } : { index: null, sceneId: null, position: 'last' };
  const clauseHas = (re) => re.test(text);

  // Preserve ending (checked before rewrite-ending so "preserve ending" never triggers a rewrite).
  const preserveEnding = /\b(preserve|keep|leave|retain|don'?t (?:change|touch|alter|rewrite)|do not (?:change|touch|alter|rewrite)|without (?:changing|touching|altering|rewriting)?)\b[^.!?]*\b(ending|finale|final scene|last scene|the end)\b/i.test(text)
    || /\b(ending|finale|final scene|last scene)\b[^.!?]*\b(?:untouched|the same|as (?:it )?is|intact|preserved?|unchanged|exactly as)\b/i.test(text)
    || /\bkeep the ending\b/i.test(text);
  const rewriteEnding = !preserveEnding && (
    /\b(rewrite|rework|change|new|different|redo|replace|fix|improve|alternate|surprise|twist|happier|sadder|sad|happy|darker|better)\b[^.!?]*\b(ending|finale|final scene|last scene)\b/i.test(text)
    || /\bending\b[^.!?]*\b(should|needs to|must|has to|could|twist|surprise|change|different|happier|sadder)\b/i.test(text)
    || /\b(change|rewrite|rework|fix|new|different)\s+(?:the\s+)?end\b/i.test(text)
  );

  // 1. Funnier
  if (/\b(funnier|more funny|more humou?r|more jokes?|add (?:some |a few |more )?jokes?|punch up the jokes?|lighten (?:it|the)|more comedic|make (?:it|this|things|the [a-z]+) funnier|haha|laugh-out-loud)\b/i.test(text)) {
    add({ type: 'dialogue.tone', category: 'funnier', target: { kind: 'screenplay' }, params: { tone: 'funnier', intensity: 0.6, ...(characters.length ? { characterIds: characters.slice(0, 3).map(c => c.id) } : {}) }, description: 'Push the comedy harder: sharper jokes, quicker banter and bigger reactions.' });
  }

  // 2. Rewrite ending
  if (rewriteEnding) {
    const wantsHappy = /\bhappier\b|\bupbeat\b|\bhopeful\b/i.test(text);
    const wantsSad = /\bsadder\b|\bsad\b|\bbittersweet\b/i.test(text);
    add({ type: 'scene.rewrite', category: 'ending', target: { kind: 'ending', sceneId: lastSceneRef.sceneId, sceneIndex: lastSceneRef.index, position: 'last' }, params: { target: 'ending', sceneId: lastSceneRef.sceneId, sceneIndex: lastSceneRef.index, position: 'last', ...(wantsHappy ? { tone: 'hopeful' } : wantsSad ? { tone: 'bittersweet' } : {}), instruction: text }, description: 'Rewrite the ending with a new final beat and closing line.' });
  }

  // 3. Shorten / trim
  if (/\b(short(?:er|en)?|trim|tighten|condense|snappier|faster)\b/i.test(text)) {
    const ref = findSceneRef(text, scenes);
    const pct = text.match(/(\d+)\s*%/);
    const factor = pct ? clamp(1 - Number(pct[1]) / 100, 0.15, 0.95) : /\b(slightly|a bit|a little)\b/i.test(text) ? 0.8 : 0.6;
    if (ref) {
      add({ type: 'scene.shorten', category: 'shorten_scene', target: { kind: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position }, params: { sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position, factor, ...(pct ? { percent: Number(pct[1]) } : {}) }, description: `Shorten ${ref.sceneId} to about ${Math.round(factor * 100)}% of its current length.` });
    } else if (/\b(episode|whole|entire|everything|runtime|it|this|cut it|overall)\b/i.test(text) || !/\b(scene|act)\b/i.test(text)) {
      add({ type: 'runtime.shorten', category: 'shorten', target: { kind: 'all' }, params: { factor, ...(pct ? { percent: Number(pct[1]) } : {}) }, description: `Shorten the whole episode to about ${Math.round(factor * 100)}% of its runtime.` });
    }
  }

  // 4. Add commercial / commercial format
  const commercialFormat = /\b(make|turn|convert|rework|reimagine|do)\b[^.!?]*\b(?:into|as)\s+(?:a\s+|an\s+)?(?:commercial|advert|ad|promo)\b|\bcommercial (?:version|format|cut|style)\b|\badvert (?:version|style)\b/i.test(text);
  const addCommercial = /\b(add|insert|include|with|cue|need|put in|drop in)\b[^.!?]*\b(commercial|ad break|commercial break|advert|sponsor(?:ed)? (?:spot|segment)|promo spot)\b|\bcommercial break\b/i.test(text);
  if (addCommercial || commercialFormat) {
    let placement = 'end';
    if (/\b(at the (?:start|beginning|top|open)|before the (?:first|opening)|cold open|opening)\b/i.test(text)) placement = 'start';
    else if (/\b(middle|midway|halfway|mid-?roll|in the middle)\b/i.test(text)) placement = 'middle';
    const afterRef = text.match(/\bafter\s+(?:the\s+)?(first|second|third|fourth|fifth|sixth|last|\d+)(?:st|nd|rd|th)?\s+scene\b/i);
    if (afterRef) placement = 'after_scene';
    const secMatch = text.match(/\b(\d+)\s*(?:-|\s)?(?:second|seconds|sec|s)\b/i);
    const minMatch = text.match(/\b(\d+)\s*(?:-|\s)?(?:minute|minutes|min)\b/i);
    const durationSeconds = clamp(minMatch ? Number(minMatch[1]) * 60 : secMatch ? Number(secMatch[1]) : 15, 5, 120);
    const ref = afterRef ? findSceneRef(`scene ${ORDINAL_WORDS[afterRef[1].toLowerCase()] != null ? ORDINAL_WORDS[afterRef[1].toLowerCase()] + 1 : afterRef[1]}`, scenes) : null;
    const product = /\b(?:for|about|promoting|selling|advertising)\s+([a-z][a-z0-9 '-]{2,40})/i.exec(text)?.[1]?.trim() || null;
    if (addCommercial) {
      add({ type: 'commercial.insert', category: 'add_commercial', target: { kind: 'placement', placement, ...(ref ? { sceneId: ref.sceneId, sceneIndex: ref.index } : {}) }, params: { placement, durationSeconds, ...(ref ? { afterSceneId: ref.sceneId, afterSceneIndex: ref.index } : {}), ...(product ? { product } : {}) }, description: `Add a ${durationSeconds}-second original commercial ${placement === 'start' ? 'at the start' : placement === 'middle' ? 'in the middle' : placement === 'after_scene' && ref ? `after ${ref.sceneId}` : 'at the end'}.` });
    }
    if (commercialFormat && !addCommercial) {
      add({ type: 'format.commercial', category: 'commercial', target: { kind: 'episode' }, params: { product: product || null, tone: 'upbeat' }, description: 'Rework the episode as a short upbeat commercial.' });
    }
  }

  // 5. Remove character
  {
    const m = /\b(remove|cut|delete|drop|write out|get rid of|take out)\b([^.!?]*)/i.exec(text);
    if (m) {
      const rest = m[2];
      const hasCharWord = /\b(character|cast member|cast|performer|presenter|sidekick|villain|hero|rival|narrator|host|guest|announcer|expert)\b/i.test(rest);
      let targetChar = null;
      for (const ch of characters) if (new RegExp(`\\b${ch.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(rest)) { targetChar = ch; break; }
      if (!targetChar && hasCharWord) {
        const roleWord = ['villain', 'sidekick', 'hero', 'rival', 'narrator', 'host', 'guest', 'announcer', 'expert'].find(w => new RegExp(`\\b${w}\\b`, 'i').test(rest));
        targetChar = (roleWord && resolveNamedCharacter(roleWord, characters)) || (characters.length ? characters.filter(c => !/lead|anchor|host|explainer/i.test(c.role)).slice(-1)[0] || characters[characters.length - 1] : null);
      }
      if (targetChar || (hasCharWord && /\b(character|cast member)\b/i.test(rest))) {
        const ch = targetChar || { id: 'character', name: 'character', role: 'supporting' };
        add({ type: 'character.remove', category: 'remove_character', target: { kind: 'character', characterId: ch.id, name: ch.name }, params: { characterId: ch.id, name: ch.name, role: ch.role || 'supporting' }, description: `Remove ${ch.name} from the cast and redistribute their lines.` });
      }
    }
  }

  // 6. Add character
  {
    const m = /\b(add|introduce|include|bring in|create|write in)\b([^.!?]*)/i.exec(text);
    if (m && !/\b(add|insert|include)\b[^.!?]*\b(commercial|music|sfx|sound|lighting|light|location|background|backdrop|scene|shot|joke|jokes|effect|caption|subtitle|credits|title|ending)\b/i.test(m[0])) {
      const rest = m[2];
      const charNoun = /\b(character|cast member|sidekick|rival|villain|hero|guest|narrator|expert|kid|child|dog|cat|robot|reporter|neighbour|neighbor|coworker|friend|assistant|announcer|presenter|extra|newcomer|mentor|intern|scientist|detective)\b/i.exec(rest);
      if (charNoun) {
        const desc = truncateAtWord(rest.replace(/^\s*(?:a|an|the|new|one|another)\s+/i, '').replace(/\b(?:to the (?:cast|show|story)|into the (?:cast|show|story)|character|cast member)\b/gi, '').replace(/\s+/g, ' ').trim(), 120) || charNoun[1];
        const nameMatch = /\b(?:named|called)\s+([A-Z][a-z]{2,14})/i.exec(text) || /\b(?:named|called)\s+([A-Z][a-z]{2,14})/i.exec(text);
        const name = nameMatch ? cap(nameMatch[1].toLowerCase()) : null;
        add({ type: 'character.add', category: 'add_character', target: { kind: 'cast' }, params: { description: `${charNoun[1]}: ${desc}`, role: charNoun[1].toLowerCase(), ...(name ? { name } : {}), wants: 'to shake up the story in a way the existing cast did not expect' }, description: `Add a new ${charNoun[1].toLowerCase()}${name ? ` named ${name}` : ''}${desc ? ` (${desc})` : ''}.` });
      }
    }
  }

  // 7. Rename character / title
  {
    let m = text.match(/\brename\s+(?:the\s+)?(?:character\s+)?([A-Za-z][\w'-]*)\s+(?:to|as|into)\s+["']?([A-Za-z][\w'-]*(?:\s+[A-Z][\w'-]*){0,2})["']?/i)
      || text.match(/\bchange\s+([A-Za-z][\w'-]*)'?s?\s+name\s+(?:to|into|as)\s+["']?([A-Za-z][\w'-]*(?:\s+[A-Z][\w'-]*){0,2})["']?/i)
      || text.match(/\bcall\s+(?:the\s+)?(?:character\s+)?([A-Za-z][\w'-]*)\s+["']?([A-Z][\w'-]*(?:\s+[A-Z][\w'-]*)?)["']?\s+instead/i);
    if (m) {
      const isTitle = /\b(?:the\s+)?(?:show|episode|series|title|film|movie)\s+$/i.test(text.slice(0, m.index + 8)) && /rename\s+(?:the\s+)?(?:show|episode|series|title|film|movie)/i.test(text.slice(Math.max(0, m.index - 2), m.index + 30));
      const ch = isTitle ? null : resolveNamedCharacter(m[1], characters);
      if (ch) {
        add({ type: 'character.rename', category: 'rename', target: { kind: 'character', characterId: ch.id, name: ch.name }, params: { characterId: ch.id, from: ch.name, to: cap(m[2]) }, description: `Rename ${ch.name} to ${cap(m[2])} everywhere (cast, dialogue tags and prompts).` });
      } else if (/\b(show|episode|series|title|film|movie)\b/i.test(text)) {
        add({ type: 'title.rename', category: 'rename', target: { kind: 'title' }, params: { from: m[1], to: cap(m[2]) }, description: `Rename the title from "${m[1]}" to "${cap(m[2])}".` });
      } else {
        add({ type: 'character.rename', category: 'rename', target: { kind: 'character', name: cap(m[1]) }, params: { characterId: slugify(m[1]), from: cap(m[1]), to: cap(m[2]) }, description: `Rename ${cap(m[1])} to ${cap(m[2])}.`, unresolved: true });
      }
    }
  }

  // 8. Replace scene
  let replaceInfo = null;
  {
    const m = text.match(/\b(?:replace|swap|switch|turn|change|redo)\s+(?:out\s+)?(?:the\s+)?((?:first|second|third|fourth|fifth|sixth|seventh|eighth|last|final|opening|\d+(?:st|nd|rd|th))?\s*scene(?:\s*(?:number\s*)?\d+)?)\s*(?:with|for|into|to)\s+(?:a|an|the)?\s*([^.,;!?]+)/i)
      || text.match(/\b(?:replace|swap)\s+(?:the\s+)?((?:first|second|third|fourth|fifth|sixth|seventh|eighth|last|final|opening)?\s*scene)\s+(?:with|for)\s+([^.,;!?]+)/i);
    if (m) {
      const ref = findSceneRef(m[1], scenes) || findSceneRef(text, scenes) || { index: 1, sceneId: `scene-2`, position: 'index' };
      const phrase = m[2].trim().replace(/^(?:a|an|the)\s+/i, '');
      const canon = CANONICAL_SETTINGS.find(s => s.re.test(phrase)) || CANONICAL_SETTINGS.find(s => s.re.test(text.slice(m.index)));
      let location; let set; let label;
      if (canon) { location = canon.location; set = canon.set; label = canon.label; }
      else {
        const locs = detectLocationMentions(phrase);
        location = locs[0] || cSafeLocation(input) || 'studio';
        set = `A custom ${truncateAtWord(phrase, 60)} set built inside the ${location}.`;
        label = truncateAtWord(phrase.replace(/\b(?:scene|setting)\b/gi, '').trim(), 50) || location;
      }
      replaceInfo = { ref, phrase: `${label} ${phrase}`.toLowerCase() };
      add({ type: 'scene.replace', category: 'replace_scene', target: { kind: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position }, params: { sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position, setting: label, location, set, description: phrase, instruction: text }, description: `Replace ${ref.sceneId} with a new ${label} scene.` });
    }
  }

  // 9. Character appearance (intimidating / outfit / look)
  {
    const strengthWords = /\b(more intimidating|intimidating|scarier|menacing|tougher|meaner|more villainous|imposing|formidable|more threatening|darker|brooding|more serious looking|harder looking|like a real villain)\b/i;
    const lookWords = /\b(older|taller|younger|more stylish|more elegant|change (?:the |their |his |her )?(?:look|appearance|outfit|wardrobe|costume)|new (?:look|outfit|wardrobe|costume)|dress (?:them|him|her|[A-Z][a-z]+) (?:in|as)|give (?:them|him|her|[A-Z][a-z]+) (?:a )?(?:new )?(?:look|outfit|makeover))\b/i;
    if (strengthWords.test(text) || lookWords.test(text)) {
      // Find the character this clause is about (name or role word, nearest before the trigger).
      let targetChar = null;
      const trigger = strengthWords.test(text) ? strengthWords.exec(text) : lookWords.exec(text);
      const before = text.slice(Math.max(0, trigger.index - 90), trigger.index);
      for (const ch of characters) {
        const re = new RegExp(`\\b${ch.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (re.test(before) || re.test(text)) { targetChar = ch; break; }
      }
      if (!targetChar) {
        const roleWord = /\b(villain|antagonist|rival|hero|lead|sidekick|host|guest|narrator|announcer|expert)\b/i.exec(before) || /\b(villain|antagonist|rival|hero|lead|sidekick|host|guest|narrator|announcer|expert)\b/i.exec(text);
        if (roleWord) targetChar = resolveNamedCharacter(roleWord[1], characters);
      }
      if (!targetChar && characters.length) targetChar = characters.find(c => /villain|antagonist|rival|menac|scheming|wicked/i.test(`${c.role} ${c.archetype}`)) || characters[1] || characters[0];
      const ch = targetChar || { id: 'character', name: 'the character', role: 'supporting' };
      const traits = [];
      if (strengthWords.test(text)) traits.push('more intimidating', 'sharper silhouette', 'darker wardrobe', 'heavier brow', 'slower deliberate posture');
      if (/\bolder\b/i.test(text)) traits.push('older');
      if (/\btaller\b/i.test(text)) traits.push('taller');
      if (/\byounger\b/i.test(text)) traits.push('younger');
      if (/\b(stylish|elegant|formal|suit|dress|gown)\b/i.test(text)) traits.push('more formal wardrobe');
      if (!traits.length) traits.push('updated look');
      const category = strengthWords.test(text) ? 'character_intimidating' : 'character_appearance';
      add({ type: 'character.appearance', category, target: { kind: 'character', characterId: ch.id, name: ch.name }, params: { characterId: ch.id, name: ch.name, traits: [...new Set(traits)], keepPersonality: true }, description: strengthWords.test(text) ? `Make ${ch.name} look more intimidating (${traits.slice(1, 4).join(', ')}), keeping their personality and voice.` : `Update ${ch.name}'s appearance (${[...new Set(traits)].join(', ')}), keeping their personality and voice.` });
    }
  }

  // 10. Music / sfx
  const audioClauses = text.split(/(?<=[.!?;])\s+|\band\b/i);
  let removedMusic = false;
  if (/\b(remove|cut|drop|strip|kill|get rid of|take out|no|without|mute|delete)\b[^.!?]*\b(background music|music|soundtrack|score|bgm|musical bed)\b/i.test(text)) {
    removedMusic = true;
    add({ type: 'audio.remove_music', category: 'remove_music', target: { kind: 'episode' }, params: { buses: ['music'], keepAmbience: true, keepSfx: true }, description: 'Remove all background music cues; keep ambience and sound effects.' });
  }
  if (!removedMusic || /\b(add|more|bring back|louder|new)\b[^.!?]*\b(music|soundtrack)\b/i.test(text)) {
    const addMusic = /\b(add|more|louder|bring in|include|new|turn up|boost|with|put in|layer in)\b[^.!?]*\b(music|soundtrack|score|jingle|theme song|musical bed)\b/i.test(text) && !/\b(?:don'?t|do not|no need to|without)\s+add\b/i.test(text);
    if (addMusic && !removedMusic && !/\b(remove|cut|drop|no|without|mute|delete)\b[^.!?]*\b(music|soundtrack|score)\b/i.test(text)) {
      const stronger = /\b(more|louder|stronger|bigger|energetic|upbeat|dramatic)\b/i.test(text);
      add({ type: 'audio.add_music', category: 'add_music', target: { kind: 'episode' }, params: { intensity: stronger ? 'more' : 'normal', style: /\bupbeat|energetic\b/i.test(text) ? 'upbeat' : /\btense|suspense|dramatic\b/i.test(text) ? 'tense' : 'supportive', description: truncateAtWord(text, 120) }, description: 'Add an instrumental music bed under the scenes (no vocals).' });
    }
  }
  if (/\b(add|more|louder|bring in|include|new|turn up|boost|put in|with)\b[^.!?]*\b(sfx|sound effects?|foley|ambien(?:ce|t)|room tone|sfx cues?|sound cues?)\b/i.test(text) && !removedMusic) {
    const kinds = [];
    if (/\b(sfx|sound effects?|foley|sound cues?)\b/i.test(text)) kinds.push('sfx');
    if (/\bambien(?:ce|t)|room tone\b/i.test(text)) kinds.push('ambience');
    if (!kinds.length) kinds.push('sfx');
    add({ type: kinds.includes('ambience') && !kinds.includes('sfx') ? 'audio.add_ambience' : 'audio.add_sfx', category: kinds.includes('ambience') && !kinds.includes('sfx') ? 'add_ambience' : 'add_sfx', target: { kind: 'episode' }, params: { kinds, intensity: /\b(more|louder|stronger|heavier)\b/i.test(text) ? 'more' : 'normal', description: truncateAtWord(text, 120) }, description: `Add ${kinds.join(' and ')} cues to support the action (${/\b(more|louder|stronger)\b/i.test(text) ? 'more prominent' : 'subtle'}).` });
  }

  // 11. Location / background
  {
    const locWordPresent = /\b(location|setting|background(?!\s*(?:music|sound|score|noise))|backdrop|venue|place|scenery|surroundings)\b/i.test(text);
    const movePattern = /\b(move|set|transport|relocate)\s+(?:it|this|the\s+(?:scene|episode|story|action|show)|everything)\s+(?:to|in|at|into)\s+(?:a|an|the)?\s*[a-z]/i.test(text);
    const locChange = /\b(change|move|switch|update|replace|set|shift|swap|new)\b[^.!?]*\b(location|setting|background(?!\s*(?:music|sound|score|noise))|backdrop|venue|place|scenery|surroundings)\b/i.test(text) || movePattern;
    if (locChange && (locWordPresent || movePattern) && !/\b(background music|background sound|soundtrack)\b/i.test(text)) {
      const ref = findSceneRef(text, scenes);
      const canon = CANONICAL_SETTINGS.find(s => s.re.test(text));
      let location; let set; let label;
      if (canon) { location = canon.location; set = canon.set; label = canon.label; }
      else {
        const locs = detectLocationMentions(text);
        location = locs[0] || cSafeLocation(input) || 'studio';
        const phrase = /\b(?:to|into|at|in|for)\s+(?:a|an|the)?\s*([a-z][a-z '-]{2,40})/i.exec(text)?.[1]?.trim() || location;
        set = `A custom ${truncateAtWord(phrase, 50)} set built inside the ${location}.`;
        label = truncateAtWord(phrase.replace(/\b(?:scene|setting|please)\b/gi, '').trim(), 50) || location;
      }
      add({ type: 'scene.location', category: 'change_location', target: ref ? { kind: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position } : { kind: 'all' }, params: { location, set, description: label, ...(ref ? { sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position } : { all: true }) }, description: ref ? `Change the location of ${ref.sceneId} to a ${label}.` : `Change the location/backdrop of every scene to a ${label}.` });
    }
  }

  // 12. Lighting
  if (/\b(lighting|lights?|brighter|darker|dimmer|dim|moodier|golden hour|night\s?time|day\s?time|sunset|dusk|dawn|neon light|mood lighting|more light|less light)\b/i.test(text)) {
    let lighting = null; let label = '';
    if (/\b(night\s?time|at night|night|darker|moodier|dim|dimmer|less light|noir|moonlit)\b/i.test(text)) { lighting = 'night'; label = 'night / low-key'; }
    else if (/\b(dusk|sunset|golden hour|evening|twilight|dawn)\b/i.test(text)) { lighting = 'dusk'; label = 'dusk / golden hour'; }
    else if (/\b(day\s?time|daylight|day|brighter|morning|sunny|more light|bright)\b/i.test(text)) { lighting = 'day'; label = 'day / bright'; }
    if (lighting) {
      const ref = findSceneRef(text, scenes);
      add({ type: 'lighting.change', category: 'lighting', target: ref ? { kind: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index, position: ref.position } : { kind: 'all' }, params: { lighting, label, ...(ref ? { sceneId: ref.sceneId, sceneIndex: ref.index } : { all: true }) }, description: ref ? `Change ${ref.sceneId} lighting to ${label}.` : `Change the lighting of every scene to ${label}.` });
    }
  }

  // 13. Audience / kids
  if (/\b(kids?|children|toddlers?|preschool|family[- ]friendly|young audience|for (?:my |the )?(?:kids|children|family)|all ages|kid[- ]friendly|make it (?:for )?kids)\b/i.test(text)) {
    const audience = /\bfamily\b/i.test(text) && !/\bkids?|children|toddlers?|preschool\b/i.test(text) ? 'family' : 'kids';
    add({ type: 'audience.change', category: 'kids_audience', target: { kind: 'screenplay' }, params: { audience, simplify: true, contentGuidance: 'gentle, no violence or scary imagery, clear feelings, short sentences, upbeat ending' }, description: `Make it suitable for ${audience}: simpler language, gentle stakes and a clear, warm takeaway.` });
  }

  // 14. Genre change
  {
    const genreWords = Object.keys(GENRE_WORD_MAP).sort((a, b) => b.length - a.length).join('|');
    const gRe = new RegExp(`\\b(?:change|switch|turn|convert|rework|rewrite|pivot|make|do|remake)\\b[^.!?]*?\\b(?:into|to|as|more of)?\\s*(?:a|an)?\\s*(${genreWords})\\b`, 'i');
    const gRe2 = new RegExp(`\\b(?:genre|style)\\b[^.!?]*?\\b(?:to|into|as)\\s*(?:a|an)?\\s*(${genreWords})\\b`, 'i');
    const gm = gRe.exec(text) || gRe2.exec(text);
    if (gm) {
      const rawGenre = gm[1].toLowerCase();
      // "turn scene 3 into a courtroom drama" is a scene replacement, not a genre change for the whole episode.
      const partOfSceneReplace = replaceInfo && !/\b(genre|style|whole|entire|episode|show|series|everything)\b/i.test(text) && replaceInfo.phrase.includes(rawGenre);
      if (!partOfSceneReplace && !(rawGenre === 'commercial' && commercialFormat)) {
        const mapped = GENRE_WORD_MAP[rawGenre] || rawGenre;
        add({ type: 'genre.change', category: 'change_genre', target: { kind: 'episode' }, params: { genre: GENRES.includes(rawGenre) ? rawGenre : mapped, mappedGenre: mapped, requestedGenre: rawGenre, tone: GENRE_TONE[mapped] || 'fresh' }, description: `Change the genre to ${rawGenre === mapped ? mapped : `${rawGenre} (mapped to ${mapped})`}.` });
      }
    }
  }

  // 15. Animation-only
  if (/\b(animation[- ]only|animated only|cartoon only|only (?:the )?animation|new animation only|just animation|change (?:only )?(?:the )?animation|keep (?:the )?(?:dialogue|lines|voices?|script|audio)(?: the same| unchanged| intact)?|same (?:dialogue|lines|voices?|script),? (?:new|different) animation|re-?animate)\b/i.test(text)) {
    const keepDialogue = /\b(keep|same|unchanged|intact|only|just)\b/i.test(text) || !/\b(rewrite|new (?:lines|dialogue|script))\b/i.test(text);
    add({ type: 'animation.only', category: 'animation_only', target: { kind: 'episode' }, params: { keepDialogue, keepScript: true, alter: ['performance', 'camera', 'transitions'] }, description: 'Change only the animation: new staging, performance and camera, with dialogue and timings kept.' });
  }

  // 16. Preserve ending (and specific scenes)
  if (preserveEnding) {
    add({ type: 'preserve', category: 'preserve_ending', target: { kind: 'ending', sceneId: lastSceneRef.sceneId, sceneIndex: lastSceneRef.index, position: 'last' }, params: { target: 'ending', sceneId: lastSceneRef.sceneId, sceneIndex: lastSceneRef.index }, description: 'Keep the ending scene and final beat exactly as they are.' });
  }
  {
    const keepSceneRe = /\b(keep|leave|preserve|do not (?:touch|change|rewrite)|don'?t (?:touch|change|rewrite)|untouched|exactly as)\b[^.!?]*?\b((?:first|second|third|fourth|fifth|sixth|seventh|eighth|last|final|opening|\d+(?:st|nd|rd|th))?\s*scene(?:\s*(?:number\s*)?\d+)?)\b/gi;
    let km;
    while ((km = keepSceneRe.exec(text))) {
      const ref = findSceneRef(km[2], scenes) || findSceneRef(`scene ${km[2].trim()}`, scenes);
      if (ref && ref.index != null) {
        const already = edits.some(e => e.type === 'preserve' && e.params?.sceneId === ref.sceneId && e.params?.target === 'scene');
        if (!already) add({ type: 'preserve', category: 'preserve_scene', target: { kind: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index }, params: { target: 'scene', sceneId: ref.sceneId, sceneIndex: ref.index }, description: `Leave ${ref.sceneId} untouched.` });
      }
    }
  }

  // 17. Undo / rollback (harmless convenience)
  if (/^\s*(undo|roll ?back|revert|go back)\b/i.test(text)) {
    add({ type: 'undo', category: 'undo', target: { kind: 'project' }, params: { steps: 1 }, description: 'Roll back to the previous version.' });
  }

  // 18. General improve (explicit, or fallback when nothing else matched)
  if (/\b(improve|polish|elevate|punch up|sharpen|make (?:it|this|the [a-z]+) (?:even )?better|better (?:version|script|episode)|more engaging|more compelling|stronger|fix (?:it|the script|the dialogue|the pacing|the ending)?|general(?:ly)?|overall|clean (?:it|this) up)\b/i.test(text)) {
    const focus = /\b(pacing|dialogue|jokes?|humou?r|clarity|ending|characters?|visuals?|sound)\b/i.exec(text)?.[1]?.toLowerCase() || 'overall';
    add({ type: 'script.improve', category: 'improve', target: { kind: 'screenplay' }, params: { focus, instruction: text }, description: `Polish the screenplay: tighten pacing, sharpen dialogue and strengthen the ${focus} without changing the story's core.` });
  }
  if (!edits.length) {
    add({ type: 'script.improve', category: 'improve', target: { kind: 'screenplay' }, params: { focus: 'overall', instruction: text, fallback: true }, description: 'Apply a general polish: clearer beats, tighter dialogue and smoother pacing while keeping the story and characters intact.' });
  }

  // Summaries and derived fields.
  const categories = [...new Set(edits.map(e => e.category))];
  const affectedScenes = [];
  for (const e of edits) {
    const id = e.params?.sceneId || (e.target?.kind === 'scene' ? e.target.sceneId : null);
    if (id && !affectedScenes.includes(id)) affectedScenes.push(id);
    if ((e.category === 'ending' || e.category === 'preserve_ending') && lastSceneRef.sceneId && !affectedScenes.includes(lastSceneRef.sceneId)) affectedScenes.push(lastSceneRef.sceneId);
  }
  const preserved = edits.filter(e => e.type === 'preserve').map(e => ({ target: e.params?.target || 'ending', sceneId: e.params?.sceneId || null }));
  const requiresRebuild = [];
  const screenplayEdits = edits.filter(e => !['audio.remove_music', 'audio.add_music', 'audio.add_sfx', 'audio.add_ambience', 'undo'].includes(e.type));
  if (screenplayEdits.length) {
    requiresRebuild.push('screenplay');
    for (const id of affectedScenes) requiresRebuild.push(`scene:${id}`);
  }
  if (edits.some(e => e.type.startsWith('audio.'))) requiresRebuild.push('sound');
  if (edits.some(e => e.type === 'lighting.change' || e.type === 'scene.location')) requiresRebuild.push('backdrops');
  if (edits.some(e => e.type === 'animation.only')) requiresRebuild.push('performance', 'camera');
  if (edits.some(e => e.type === 'commercial.insert' || e.type === 'format.commercial')) requiresRebuild.push('episode');
  const descriptions = edits.map(e => e.description);
  const summary = descriptions.join(' ');
  const preserveLine = preserveEnding ? ' The ending stays exactly as it is.' : '';
  const assistantMessage = `Here is the plan: ${edits.map((e, i) => `${i + 1}) ${e.description}`).join(' ')}${preserveLine}`;

  return {
    request: text, summary, assistantMessage, preserveEnding, preserved,
    edits, categories, affectedScenes,
    requiresRebuild: [...new Set(requiresRebuild)],
    recognized: !(edits.length === 1 && edits[0].params?.fallback === true),
  };
}

function cSafeLocation(input) {
  const c = creativeContext(input || {}, {});
  return c.primaryLocation || c.locations[0]?.location || 'studio';
}

function mockRevisionPlan(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const request = requestTextOf(safeInput, ctx) || readString(safeInput.request, safeInput.message, safeInput.text, typeof input === 'string' ? input : '');
  const plan = detectRevisionPlan(request, safeInput);
  return { mock: true, source: MOCK_SOURCE, task: 'revision.plan', ...plan };
}

// ---------------------------------------------------------------------------
// assistant.reply
// ---------------------------------------------------------------------------
function buildAssistantReply(input = {}, ctx = {}) {
  const safeInput = input && typeof input === 'object' ? input : { message: String(input ?? '') };
  const message = requestTextOf(safeInput, ctx) || readString(safeInput.message, safeInput.text, safeInput.request, safeInput.prompt) || '';
  const lower = message.toLowerCase();
  const project = safeInput.project && typeof safeInput.project === 'object' ? safeInput.project : {};
  const creative = project.creative || safeInput.creative || {};
  const concept = safeInput.concept || creative.concept || null;
  const outline = safeInput.outline || creative.outline || null;
  const characters = getKnownCharacters(safeInput).length ? getKnownCharacters(safeInput) : (Array.isArray(creative.characters) ? creative.characters : []);
  const scenes = getKnownScenes({ ...safeInput, outline: outline || safeInput.outline, scenes: safeInput.scenes || creative.screenplay?.scenes });
  const title = concept?.title || project.title || safeInput.title || '';
  const suggestions = ['Make it funnier', 'Surprise me with a new ending', 'Shorten the first scene', 'Change the location to a library', 'Add some music and sound effects'];
  const reply = (text, intent, extra = {}) => ({ text, reply: text, intent, suggestions: extra.suggestions || suggestions, ...extra });

  if (!message.trim()) {
    return reply('Tell me what you want to make. For example: "A three-minute mystery in a library" or "A funny cartoon about a robot cafeteria, surprise me."', 'prompt');
  }
  if (/^(hi|hello|hey|howdy|yo|good (?:morning|afternoon|evening))\b[\s!,.?]*$/i.test(message.trim()) || (/^(hi|hello|hey)\b/i.test(lower) && wordCount(message) <= 5)) {
    return reply('Hi! I can help you shape an original short episode: pick a genre, length, cast and look, then review the scenes and revise them in plain language. What would you like to make?', 'greeting');
  }
  if (/\b(what can you do|how does (?:this|it) work|what should i (?:say|type|write)|capabilit|give me (?:some )?ideas|help me get started|how do i start)\b/i.test(lower)) {
    return reply('I can turn a short description into a concept, cast, outline, screenplay, storyboard and preview. Try: "A five-minute sci-fi comedy about a robot cafeteria on a moon base", then ask for changes like "make it funnier", "shorten scene 2", "replace the second scene with a press conference" or "make the villain more intimidating".', 'help');
  }
  // Revision plan reply.
  const plan = safeInput.plan && Array.isArray(safeInput.plan.edits) ? safeInput.plan : detectRevisionPlan(message, { ...safeInput, outline, characters, scenes });
  const looksLikeRevision = plan.recognized || /\b(make|change|rewrite|replace|shorten|remove|add|rename|funnier|faster|slower|shorter|longer|instead|preserve|keep)\b/i.test(lower);
  if (looksLikeRevision && !/\b(what is|what's|tell me about|describe|summary|summarise|summarize|synopsis)\b/i.test(lower)) {
    const list = plan.edits.map((e, i) => `${i + 1}. ${e.description}`).join(' ');
    const tail = plan.preserveEnding ? ' I will keep the ending untouched.' : '';
    return reply(`Got it. ${list}${tail}`, 'revision', { plan: { edits: plan.edits.map(e => ({ type: e.type, category: e.category, params: e.params })), categories: plan.categories, preserveEnding: plan.preserveEnding, affectedScenes: plan.affectedScenes } });
  }
  if (concept && (/\b(what is (?:it|this|the (?:story|show|episode)) about|what's (?:it|this) about|tell me about|synopsis|logline|premise|describe (?:it|the (?:story|episode)))\b/i.test(lower))) {
    const cast = characters.length ? ` The cast: ${characters.slice(0, 4).map(c => `${c.name} (${c.role || c.archetype || 'cast'})`).join(', ')}.` : '';
    const sceneLine = scenes.length ? ` It runs ${scenes.length} scene${scenes.length === 1 ? '' : 's'}.` : '';
    return reply(`${title ? `${title}: ` : ''}${concept.logline || concept.premise || 'An original short episode.'}${cast}${sceneLine}`, 'explain', { suggestions: ['Make it funnier', 'Rewrite the ending', 'Change the lighting to night'] });
  }
  if (/\b(next|what now|what's next|options|suggestions|ideas|help me (?:choose|decide))\b/i.test(lower)) {
    const state = title ? `"${title}" is ready for the next step.` : 'Once we have a direction, I can help with the next step.';
    return reply(`${state} You could ask me to make it funnier, shorten a scene, change a location or lighting, add music or sound effects, or rewrite the ending.`, 'suggest', { suggestions });
  }
  if (title || scenes.length) {
    const parts = [];
    if (title) parts.push(`The current project is "${title}"`);
    if (scenes.length) parts.push(`with ${scenes.length} scene${scenes.length === 1 ? '' : 's'}`);
    const duration = scenes.reduce((a, s) => a + (s.lines || []).reduce((x, l) => x + (Number(l.duration) || 0), 0), 0);
    if (duration > 0) parts.push(`and about ${Math.round(duration)} seconds of story so far`);
    const replyText = `${parts.join(' ')}. Tell me what to change next, or ask me to explain the story, or say "surprise me" for a fresh direction.`;
    return reply(replyText, 'status', { suggestions });
  }
  return reply(`I can work with that. I will treat "${truncateAtWord(message, 90)}" as the brief and start with a short original episode: a concept, cast, outline and screenplay. Add a genre, a length like "three-minute", or say "surprise me" and I will choose sensible defaults.`, 'brief');
}

function mockAssistantReply(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { message: String(input ?? '') };
  const built = buildAssistantReply(safeInput, ctx);
  return { mock: true, source: MOCK_SOURCE, task: 'assistant.reply', ...built };
}

// ---------------------------------------------------------------------------
// qa.review / script.review
// ---------------------------------------------------------------------------
function mockScriptReview(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const review = reviewScreenplay(safeInput);
  const errors = review.issues.filter(i => i.severity === 'error');
  const warnings = review.issues.filter(i => i.severity === 'warning');
  const notes = errors.length
    ? `${errors.length} error-level issue${errors.length === 1 ? '' : 's'} found: ${[...new Set(errors.map(i => i.code))].join(', ')}.`
    : `Objective checks pass${warnings.length ? ` with ${warnings.length} warning${warnings.length === 1 ? '' : 's'}` : ''}: pacing, repeats, speakers, cast and duration.`;
  return { mock: true, source: MOCK_SOURCE, task: 'script.review', ...review, notes };
}

function mockQaReview(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : {};
  const review = reviewScreenplay(safeInput);
  const errors = review.issues.filter(i => i.severity === 'error');
  const warnings = review.issues.filter(i => i.severity === 'warning');
  const has = code => review.issues.some(i => i.code === code || (Array.isArray(code) && code.includes(i.code)));
  const checks = [
    { id: 'script.structure', ok: !has(['missing_scenes', 'missing_scene', 'empty_scene', 'empty_line', 'too_few_lines', 'line_too_long', 'duration_bounds']), severity: 'error', message: 'Scenes, lines and line lengths are structurally valid.' },
    { id: 'script.pacing', ok: !has(['pacing', 'pace_wpm']), severity: 'error', message: 'Dialogue is within 20 characters/second and 60-210 words/minute.' },
    { id: 'script.repeats', ok: !has('repeat_line'), severity: 'error', message: 'No duplicate spoken lines.' },
    { id: 'script.cast', ok: !has(['unknown_speaker', 'scene_cast_mismatch']), severity: 'error', message: 'Every speaker is a known character listed in their scene cast.' },
    { id: 'script.duration', ok: !has('duration_mismatch'), severity: 'error', message: 'Total duration is within tolerance of the target.' },
  ];
  const episode = safeInput.episode && typeof safeInput.episode === 'object' ? safeInput.episode : null;
  if (episode) {
    const cues = Array.isArray(episode.soundCues) ? episode.soundCues : [];
    const voiceCues = cues.filter(c => c && c.kind === 'voice');
    checks.push({ id: 'episode.voice_absent', ok: voiceCues.length === 0, severity: 'error', message: voiceCues.length ? 'Voice cues are not allowed.' : 'No voice synthesis cues are present.' });
    if (Array.isArray(episode.lines)) {
      const epDur = episode.lines.reduce((a, l) => a + (Number(l.duration) || 0), 0);
      const target = Number(safeInput.targetDuration ?? review.stats.targetDuration);
      const ok = !(Number.isFinite(target) && target > 0) || Math.abs(epDur - target) <= Math.max(5, target * 0.15) + 1e-9;
      checks.push({ id: 'episode.duration', ok, severity: 'warning', message: `Episode lines total ${round2(epDur)}s${Number.isFinite(target) && target > 0 ? ` against a ${target}s target` : ''}.` });
    }
  }
  // Fold review issues into check failures so issues and checks stay consistent.
  for (const issue of review.issues) {
    if (issue.code === 'scene_cast_unused' || issue.code === 'scene_cast_unknown' || issue.code === 'scene_duration') {
      checks.push({ id: `script.${issue.code}`, ok: false, severity: 'warning', message: issue.message, sceneId: issue.sceneId });
    }
  }
  const ok = checks.every(c => c.ok || c.severity !== 'error');
  const verdict = ok ? 'accept' : 'revise';
  const failed = checks.filter(c => !c.ok);
  const summary = ok
    ? `QA passes: ${review.stats.scenes} scene(s), ${review.stats.lines} lines (${review.stats.spokenLines} spoken), ${review.stats.durationSeconds}s, ${review.stats.avgCps} chars/s average${warnings.length ? `, ${warnings.length} warning(s)` : ''}.`
    : `QA found ${errors.length} error(s) and ${warnings.length} warning(s): ${[...new Set(errors.map(i => i.code))].join(', ') || failed.map(c => c.id).join(', ')}.`;
  return { mock: true, source: MOCK_SOURCE, task: 'qa.review', ok, verdict, checks, issues: review.issues, summary, stats: review.stats, notes: summary };
}

// ---------------------------------------------------------------------------
// mockCreativeTask dispatcher
// ---------------------------------------------------------------------------
export function mockBriefTask(input, ctx) {
  const safeInput = typeof input === 'string' ? { brief: input } : (input && typeof input === 'object' ? input : {});
  const c = creativeContext(safeInput, ctx);
  const a = c.analysis;
  const locs = [...new Set(c.locations.map(l => l.location))];
  return {
    mock: true, source: MOCK_SOURCE, task: 'brief.interpret',
    raw: c.raw, title: c.title, genre: c.genre, blend: c.blend, tone: c.tone, audience: c.audience,
    durationSeconds: c.durationSeconds, aspectRatio: c.aspectRatio, animation: c.animation, animationStyle: c.animationStyle, animationOnly: a.animationOnly,
    editorialMode: c.editorialMode, constraints: c.constraints, themes: a.themes, keywords: c.keywords, topics: c.topics,
    castSize: c.castSize, sceneCount: c.sceneCount, location: c.locations[0].location, locations: locs,
    artDirection: c.artDirection, autonomy: c.autonomy, language: a.language, hasExplicitNames: a.explicitNames.length > 0,
    summary: `Original ${c.genre} ${c.durationSeconds}-second ${c.aspectRatio} short for a ${c.audience} audience, told in ${c.sceneCount} scene${c.sceneCount === 1 ? '' : 's'} with ${c.castSize} character${c.castSize === 1 ? '' : 's'}.`,
  };
}

export function mockConceptTask(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const concept = buildConceptData(c);
  return { mock: true, source: MOCK_SOURCE, task: 'concept', ...concept };
}

export function mockCastTask(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  // Do not let a generic count hint mask role-aware analysis of the brief.
  const c = creativeContext({ ...safeInput, characters: undefined, count: undefined, castSize: undefined }, ctx);
  const requested = Number(safeInput.count ?? safeInput.castSize);
  const wanted = Number.isFinite(requested) && requested > 0 ? Math.max(requested, Number(c.castSize) || 0) : (Number(c.castSize) || 0);
  const count = clamp(wanted || c.castSize, 1, MAX_CAST);
  const characters = buildCharacters(c.analysis, { count });
  return {
    mock: true, source: MOCK_SOURCE, task: 'cast', characters, count: characters.length,
    notes: [`${characters.length} original character${characters.length === 1 ? '' : 's'} with distinct names, personalities, wants, flaws, appearances and roles.`],
  };
}

export function mockVisualTask(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const visual = buildVisualData(c, chars);
  return { mock: true, source: MOCK_SOURCE, task: 'visual', ...visual };
}

export function mockOutlineTask(input, ctx) {
  const safeInput = input && typeof input === 'object' ? input : { brief: String(input ?? '') };
  const c = creativeContext(safeInput, ctx);
  const chars = c.characters.length ? c.characters : buildCharacters(c.analysis, { count: c.castSize });
  const outline = buildOutlineData(c, chars, c.locations);
  return {
    mock: true, source: MOCK_SOURCE, task: 'outline', ...outline,
    locations: [...new Set(outline.scenes.map(s => s.location))],
    cast: chars.map(ch => ch.name),
  };
}

/**
 * Deterministic mock writer for every conversational creative task.
 * Always returns a plain JSON-serialisable object labelled mock:true.
 * @param {string} task one of CREATIVE_TASKS
 * @param {any} input task input (tolerant of partial shapes; see docs/conversation-writing.md)
 * @param {object} [ctx] optional context ({brief, project, ...}); mock outputs never call a model
 */
export function mockCreativeTask(task, input, ctx = {}) {
  if (!CREATIVE_TASKS.includes(task)) throw new Error(`Unknown creative task "${task}". Expected one of: ${CREATIVE_TASKS.join(', ')}`);
  const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
  switch (task) {
    case 'brief.interpret': return mockBriefTask(input, safeCtx);
    case 'concept': return mockConceptTask(input, safeCtx);
    case 'outline': return mockOutlineTask(input, safeCtx);
    case 'cast': return mockCastTask(input, safeCtx);
    case 'visual': return mockVisualTask(input, safeCtx);
    case 'scene.write': return mockSceneWrite(input, safeCtx);
    case 'script.review': return mockScriptReview(input, safeCtx);
    case 'scene.revise': return mockSceneRevise(input, safeCtx);
    case 'scene.breakdown': return mockSceneBreakdown(input, safeCtx);
    case 'scene.direction': return mockSceneDirection(input, safeCtx);
    case 'qa.review': return mockQaReview(input, safeCtx);
    case 'revision.plan': return mockRevisionPlan(input, safeCtx);
    case 'assistant.reply': return mockAssistantReply(input, safeCtx);
    default: throw new Error(`Unknown creative task "${task}"`);
  }
}

export default mockCreativeTask;




