// Automatic casting for the conversational Director release.
//
// Pure/synchronous helpers that pick locally available rigs (and compatible
// wardrobe / accessory layers only with allowCustomLooks: true) from the AssetRizz assets catalog
// (`assets.catalogWithAvailability()` or any `{characters, clothing, accessories}`
// shape). No network or paid calls are made here. If no local rig is available
// the character keeps `rig: null`, which the stage renderer draws as the
// standard fallback actor.
//
// Ownership: conv-cast-art. See docs/conversation-cast-art.md.

import {normalizeRig} from './motions.mjs';
import {normalizeStage} from './stage.mjs';

const FULL_BODY_DEFAULT = true;

// ---------------------------------------------------------------------------
// Small utilities
// ---------------------------------------------------------------------------
export function slugifyCast(value, max = 32) {
  const slug = String(value ?? '').normalize('NFKD').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');
  return slug || 'character';
}
function words(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function hash32(value) {
  let h = 2166136261 >>> 0;
  const text = String(value ?? '');
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return h >>> 0;
}
function rand01(seed, ...parts) {
  return (hash32([seed ?? '', ...parts].join('|')) % 10000) / 10000;
}
// Whole-word/phrase match against normalized (space separated) text.
export function hasPhrase(normalizedText, phrase) {
  const p = words(phrase);
  if (!p) return false;
  return (' ' + normalizedText + ' ').includes(' ' + p + ' ');
}
function anyPhrase(text, list) {
  return list.some(w => hasPhrase(text, w));
}
function uniqStrings(list) {
  return [...new Set(list.filter(Boolean).map(s => String(s)))];
}
function clip(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// ---------------------------------------------------------------------------
// Appearance cues. Each cue maps plain-language descriptors (from a character
// brief, a revision like "make the villain older, more intimidating and more
// formal", or explicit `appearance` fields) to rig / wardrobe / accessory tags.
// These are generic keyword heuristics, never prompt-specific rules.
// ---------------------------------------------------------------------------
const CUES = {
  older: {
    label: 'older',
    words: ['older', 'elder', 'elderly', 'senior', 'old', 'aged', 'aging', 'veteran', 'retired', 'grandmother', 'grandfather', 'grandma', 'grandpa', 'professor', 'emeritus', 'longtime', 'dignified'],
    rigTags: ['academic', 'scholar', 'veteran', 'service', 'butler', 'retro', 'classic', 'vintage', 'sixties', '60-year-old', '63-year-old', '70-year-old', '50-year-old'],
    ageMin: 50, ageMax: null,
    clothingTags: ['cardigan', 'tailored', 'classic', 'overalls', 'apron']
  },
  young: {
    label: 'younger',
    words: ['young', 'younger', 'youth', 'teen', 'teenager', 'kid', 'child', 'rookie', 'student', 'intern', 'junior', 'fresh-faced'],
    rigTags: ['workwear', 'indie', 'student', '23-year-old', '20-year-old', '25-year-old', '30-year-old', '34-year-old'],
    ageMin: null, ageMax: 38,
    clothingTags: ['casual', 'overalls', 'denim', 'canvas', 'cargo', 'cardigan']
  },
  intimidating: {
    label: 'intimidating',
    words: ['intimidating', 'intimidate', 'menacing', 'threatening', 'villain', 'villainous', 'evil', 'sinister', 'scary', 'fearsome', 'formidable', 'stern', 'harsh', 'ruthless', 'tyrant', 'boss', 'commander', 'captain', 'enforcer', 'guard', 'brute', 'towering', 'imposing', 'authoritative', 'dominant', 'powerful', 'dangerous'],
    rigTags: ['tall', 'stocky', 'monster', 'robot', 'butler', 'athletic', 'tailored', 'service', 'deco', 'bog', 'witch', 'powerful', 'sturdy', 'solid'],
    clothingTags: ['black', 'cargo', 'apron', 'work', 'tailored']
  },
  formal: {
    label: 'formal',
    words: ['formal', 'suit', 'tuxedo', 'tux', 'elegant', 'tailored', 'blazer', 'butler', 'official', 'judge', 'lawyer', 'attorney', 'executive', 'professional', 'business', 'polished', 'dignified', 'ceremonial', 'mayor', 'senator', 'diplomat', 'anchor', 'courtroom'],
    rigTags: ['tailored', 'formal', 'butler', 'service', 'academic', 'elegant', 'deco', 'blazer', 'suit'],
    clothingTags: ['formal', 'suit', 'blazer', 'tailored', 'cardigan', 'outfit', 'dress', 'tux', 'vest', 'ceremonial']
  },
  retro: {
    label: 'retro',
    words: ['retro', 'vintage', '1970s', '1970', '70s', 'sixties', '1960s', 'classic', 'old-fashioned', 'old school', 'disco', 'period', 'historical', 'antique', 'nostalgic', 'seventies'],
    rigTags: ['retro', 'vintage', 'classic', 'deco', 'workwear', 'butler', 'service', 'tailored'],
    clothingTags: ['retro', 'vintage', 'classic', 'mustard', 'denim', 'cargo', 'cardigan', 'overalls', 'apron']
  },
  casual: {
    label: 'casual',
    words: ['casual', 'relaxed', 'laid-back', 'laidback', 'friendly', 'approachable', 'everyday', 'down-to-earth', 'neighbor', 'barista', 'roommate', 'easygoing'],
    rigTags: ['workwear', 'everyday', 'casual', 'overalls', 'indie', 'canvas'],
    clothingTags: ['casual', 'overalls', 'denim', 'cardigan', 'canvas', 'cargo']
  },
  athletic: {
    label: 'athletic',
    words: ['athletic', 'sporty', 'muscular', 'fit', 'toned', 'action', 'hero', 'adventurer', 'adventurous', 'soldier', 'fighter', 'guard', 'runner', 'dancer', 'stunt', 'strong', 'tough'],
    rigTags: ['athletic', 'tailored', 'toned', 'tall', 'stocky'],
    clothingTags: ['athletic', 'sport', 'utility', 'work', 'boots', 'apron']
  },
  academic: {
    label: 'scholarly',
    words: ['academic', 'scholar', 'scholarly', 'librarian', 'professor', 'teacher', 'bookish', 'intellectual', 'scientist', 'researcher', 'archivist', 'historian', 'writer', 'author', 'curator', 'student', 'nerd', 'geek', 'archivist', 'curator'],
    rigTags: ['academic', 'scholar', 'cardigan', '63-year-old', 'plus-size', 'industrial', 'tailored'],
    clothingTags: ['academic', 'cardigan', 'mustard', 'overalls', 'canvas']
  },
  sciFi: {
    label: 'sci-fi',
    words: ['sci-fi', 'scifi', 'science fiction', 'space', 'astronaut', 'cosmonaut', 'alien', 'robot', 'android', 'cyborg', 'futuristic', 'spaceship', 'starship', 'pilot', 'engineer', 'technician', 'hacker', 'tech', 'cyber', 'cyberpunk', 'galactic', 'interstellar', 'moon', 'mars', 'station', 'orbital'],
    rigTags: ['aviation', 'retrofuturist', 'techwear', 'cyberpunk', 'hacker', 'robot', 'alien', 'cyclops']
  },
  fantasy: {
    label: 'fantasy',
    words: ['witch', 'wizard', 'monster', 'creature', 'ogre', 'goblin', 'bog', 'swamp', 'magic', 'magical', 'fantasy', 'sorcerer', 'sorceress', 'druid', 'mystic', 'haunted', 'spooky', 'alien', 'cyclops'],
    rigTags: ['monster', 'bog', 'witch', 'cyclops', 'alien', 'wizard', 'mage', 'sorcerer', 'sorceress', 'lich', 'fantasy', 'robe', 'magic']
  },
  artistic: {
    label: 'artistic',
    words: ['artistic', 'artist', 'creative', 'bohemian', 'hipster', 'painter', 'musician', 'designer', 'fashion', 'stylish', 'eccentric', 'poet'],
    rigTags: ['workwear', 'academic', 'tailored', 'indie'],
    clothingTags: ['cardigan', 'mustard', 'canvas', 'overalls', 'denim']
  },
  service: {
    label: 'service',
    words: ['butler', 'waiter', 'waitress', 'server', 'barista', 'attendant', 'concierge', 'housekeeper', 'maid', 'chef', 'cook', 'bartender', 'waitstaff'],
    rigTags: ['butler', 'service', 'workwear', 'apron', 'barista', 'culinary'],
    clothingTags: ['apron', 'work', 'outfit', 'overalls']
  },
  traveler: {
    label: 'traveler',
    words: ['traveler', 'traveller', 'tourist', 'hiker', 'explorer', 'backpacker', 'courier', 'messenger', 'delivery', 'commuter', 'wanderer', 'nomad', 'school', 'student']
  }
};

// Color words are matched against wardrobe / accessory tags and names.
const COLOR_WORDS = ['red', 'blue', 'green', 'gold', 'golden', 'purple', 'orange', 'pink', 'yellow', 'white', 'black', 'teal', 'brown', 'silver', 'mustard', 'amber', 'denim', 'raw', 'canvas', 'wooden', 'beaded', 'brick'];
const COLOR_SYNONYMS = {golden: 'gold', raw: 'denim'};

// Accessory intent cues: only accessories that match an expressed intent are
// added, so characters are not buried under arbitrary props.
const ACCESSORY_CUES = {
  phone: {words: ['phone', 'call', 'reporter', 'journalist', 'correspondent', 'hotline', 'dispatcher', 'assistant', 'secretary', 'receptionist', 'on-camera', 'brick'], tags: ['phone', 'brick', 'retro']},
  coffee: {words: ['coffee', 'barista', 'caffeine', 'espresso', 'latte', 'exhausted', 'writer', 'morning', 'waitress', 'waiter', 'assistant', 'intern'], tags: ['coffee', 'takeaway']},
  hat: {words: ['cap', 'hat', 'baseball', 'casual', 'sporty', 'delivery', 'courier', 'teenager', 'teen', 'kid', 'skater', 'streetwear', 'backwards'], tags: ['cap', 'backwards', 'head']},
  visor: {words: ['visor', 'hud', 'sci-fi', 'scifi', 'cyber', 'hacker', 'pilot', 'astronaut', 'gamer', 'robot', 'alien', 'futuristic', 'technician', 'operator'], tags: ['visor', 'hud', 'amber', 'eyes']},
  necklace: {words: ['necklace', 'jewelry', 'jewellery', 'bohemian', 'artistic', 'fashion', 'stylish', 'festival', 'gala', 'elegant', 'bride', 'poet', 'artist'], tags: ['necklace', 'beaded', 'wooden']},
  backpack: {words: ['backpack', 'bag', 'traveler', 'traveller', 'hiker', 'student', 'school', 'courier', 'delivery', 'explorer', 'tourist', 'commuter', 'nomad', 'camping'], tags: ['backpack', 'canvas', 'back']}
};

// Words that make a character explicitly non-human. Without them, human rigs
// are preferred so a sci-fi host is not silently cast as a cyclops.
const NON_HUMAN_WORDS = ['robot', 'android', 'cyborg', 'alien', 'monster', 'witch', 'wizard', 'creature', 'ogre', 'goblin', 'mutant', 'cyclops', 'extraterrestrial', 'martian', 'skeleton', 'fantasy', 'undead', 'lich', 'fae', 'tiefling', 'beastfolk'];
const ROBOT_WORDS = ['robot', 'android', 'cyborg', 'automaton'];
const NON_HUMAN_RIG_RE = /\b(robot|android|cyborg|monster|alien|skeleton|cyclops|bog|witch|lich|ogre|goblin|mutant|creature|undead|fae|tiefling|beastfolk|halfling|dwarf|vampire|mothman)\b/;
const ALIEN_WORDS = ['alien', 'extraterrestrial', 'martian', 'cyclops'];
const MONSTER_WORDS = ['monster', 'witch', 'wizard', 'creature', 'ogre', 'goblin', 'mutant', 'bog', 'swamp', 'fantasy', 'undead', 'lich'];
const HUMAN_OCCUPATIONS = {
  barista: ['barista', 'culinary cafe', 'culinary', 'cafe'],
  chef: ['culinary', 'culinary cafe', 'pastry', 'chef'],
  waiter: ['formal', 'service', 'tailored'],
  waitress: ['formal', 'service', 'dresses'],
  detective: ['investigative', 'journalist', 'formal', 'western', 'tailored'],
  astronaut: ['aviation', 'retrofuturist', 'techwear', 'cyberpunk'],
  resident: ['workwear', 'casual', 'streetwear', 'outdoor', 'knitwear'],
  wizard: ['fantasy', 'witch', 'lich', 'fae', 'robe', 'magic'],
};

// ---------------------------------------------------------------------------
// Catalog normalization
// ---------------------------------------------------------------------------
export function normalizeCatalog(catalog) {
  if (!catalog) return {characters: [], clothing: [], accessories: [], hasAvailability: false};
  const source = Array.isArray(catalog) ? {characters: catalog} : (typeof catalog === 'object' ? catalog : {});
  const list = value => (Array.isArray(value) ? value : []);
  const hasAvailability = [...list(source.characters), ...list(source.clothing), ...list(source.accessories)]
    .some(entry => typeof entry?.available === 'boolean');
  const characters = list(source.characters).filter(c => c && typeof c.id === 'string' && c.id && c.available !== false);
  const clothing = list(source.clothing).filter(c => c && typeof c.id === 'string' && c.id && c.available !== false);
  const accessories = list(source.accessories).filter(a => a && typeof a.id === 'string' && a.id && a.available !== false);
  return {characters, clothing, accessories, hasAvailability};
}

export function catalogCharacter(catalog, id) {
  if (!catalog || !id) return null;
  const list = Array.isArray(catalog) ? catalog : (Array.isArray(catalog.characters) ? catalog.characters : []);
  return list.find(c => c?.id === id) ?? null;
}

// Collect every descriptive field of a character (without feeding our own
// generated notes/cards back into matching).
const CAST_SYNONYMS = [
  ['wizard', 'mage', 'sorcerer', 'sorceress', 'witch', 'lich', 'fantasy', 'magic'],
];

export function expandCastSynonyms(text) {
  const base = words(text);
  const extra = [];
  for (const group of CAST_SYNONYMS) {
    if (group.some(word => hasPhrase(base, word))) extra.push(...group);
  }
  return words([base, ...extra].join(' '));
}

export function castSearchText(character) {
  const c = character ?? {};
  const parts = [];
  for (const key of ['name', 'role', 'description', 'bio', 'summary', 'appearance', 'look', 'appearanceDescription', 'wardrobe', 'outfit', 'style', 'personality', 'traits', 'keywords', 'notes', 'archetype', 'era', 'vibe']) {
    const v = c[key];
    if (typeof v === 'string') parts.push(v);
    else if (Array.isArray(v)) parts.push(v.filter(x => typeof x === 'string').join(' '));
  }
  for (const key of ['tags', 'appearanceTags', 'descriptors', 'appearanceHints']) {
    if (Array.isArray(c[key])) parts.push(c[key].filter(x => typeof x === 'string').join(' '));
  }
  return expandCastSynonyms(parts.join(' '));
}

export function detectCues(character) {
  const text = ' ' + castSearchText(character) + ' ';
  const found = [];
  for (const [key, cue] of Object.entries(CUES)) {
    if (anyPhrase(text, cue.words)) found.push(key);
  }
  const colorWords = COLOR_WORDS.filter(c => hasPhrase(text, c));
  return {keys: found, colorWords: uniqStrings(colorWords.map(c => COLOR_SYNONYMS[c] ?? c))};
}

function colorWordsOf(text) {
  const t = ' ' + words(text) + ' ';
  return uniqStrings(COLOR_WORDS.filter(c => t.includes(' ' + c + ' ')).map(c => COLOR_SYNONYMS[c] ?? c));
}

function rigAge(rigChar) {
  const hay = [rigChar?.name, rigChar?.full_name, ...(Array.isArray(rigChar?.tags) ? rigChar.tags : [])].join(' ');
  const m = /(\d{1,2})[- ]year[- ]old/.exec(hay.toLowerCase());
  if (m) { const age = Number(m[1]); if (age >= 5 && age <= 110) return age; }
  return null;
}

function haystack(entry) {
  return words([entry?.id, entry?.name, entry?.full_name, entry?.slot, entry?.body_type, entry?.group, entry?.theme, ...(Array.isArray(entry?.tags) ? entry.tags : [])].join(' '));
}

function isNonHumanRig(rigChar) {
  const group = words(rigChar?.group);
  if (group && group !== 'human') return true;
  return NON_HUMAN_RIG_RE.test(haystack(rigChar));
}

function inferWantedAge(text) {
  const numbered = /(\d{2})[- ]?(?:year|yr)s?[- ]?old/.exec(text);
  if (numbered) return Number(numbered[1]);
  if (/\b(early[- ]?20s|early twenties|20[- ]something|twentysomething)\b/.test(text)) return 23;
  if (/\b(late[- ]?20s|late twenties)\b/.test(text)) return 28;
  if (/\b(30s|thirties)\b/.test(text)) return 34;
  if (/\b(40s|forties|middle[- ]aged)\b/.test(text)) return 45;
  if (/\b(50s|fifties)\b/.test(text)) return 55;
  if (/\b(60s|sixties)\b/.test(text)) return 64;
  if (/\b(70s|seventies|elderly|retired)\b/.test(text)) return 73;
  if (/\b(80s|eighties)\b/.test(text)) return 84;
  if (/\b(teen|teenager|rookie|intern|trainee|junior|young)\b/.test(text)) return 24;
  return null;
}

function occupationKeys(text) {
  return Object.keys(HUMAN_OCCUPATIONS).filter(key => hasPhrase(text, key) || (key === 'chef' && /\b(cook|pastry)\b/.test(text)) || (key === 'detective' && /\b(sleuth|investigator)\b/.test(text)));
}

// ---------------------------------------------------------------------------
// Rig selection
// ---------------------------------------------------------------------------
function scoreRig(rigChar, character, cues, seed, index) {
  const hay = haystack(rigChar);
  const age = rigAge(rigChar);
  const text = castSearchText(character);
  const group = words(rigChar.group);
  let score = 0;
  const reasons = [];
  for (const key of cues.keys) {
    const cue = CUES[key];
    let hit = 0;
    for (const tag of cue.rigTags ?? []) if (hay.includes(words(tag))) hit = 6;
    if (cue.ageMin != null && age != null) {
      if (age >= cue.ageMin) hit = Math.max(hit, 5);
      else if (age < 35) hit -= 2;
    }
    if (cue.ageMax != null && age != null && age <= cue.ageMax) hit = Math.max(hit, 4);
    if (hit !== 0) {
      score += hit;
      if (hit > 0) reasons.push(key);
    }
  }
  // Age range from free text ("63-year-old", "early 20s", trainee/barista youth).
  const wantedAge = inferWantedAge(text);
  if (wantedAge != null && age != null) {
    const diff = Math.abs(wantedAge - age);
    if (diff <= 6) { score += 8; reasons.push('age'); }
    else if (diff <= 12) score += 2;
    else if (diff >= 40) { score -= 28; reasons.push('age-mismatch'); }
    else if (diff >= 20) { score -= 16; reasons.push('age-mismatch'); }
  }
  const jobs = occupationKeys(text);
  let occupationHit = false;
  for (const job of jobs) {
    const tags = HUMAN_OCCUPATIONS[job];
    if (tags.some(tag => hay.includes(words(tag)))) { score += 18; reasons.push(job); occupationHit = true; }
  }
  // A generic age/workwear match must not outrank a real occupation theme.
  if (jobs.length && !occupationHit) score -= 6;
  if (anyPhrase(text, ['astronaut', 'cosmonaut', 'spacesuit']) && /\b(aviation|retrofuturist|techwear|cyberpunk|pilot)\b/.test(hay)) {
    score += 10; reasons.push('astronaut');
  }
  // Explicit non-human identity cues.
  if (anyPhrase(text, ROBOT_WORDS) && (group.includes('robot') || hay.includes('robot'))) { score += 8; reasons.push('robot'); }
  if (anyPhrase(text, ALIEN_WORDS) && (group.includes('alien') || hay.includes('cyclops'))) { score += 8; reasons.push('alien'); }
  if (anyPhrase(text, MONSTER_WORDS) && (group.includes('monster') || hay.includes('monster') || hay.includes('bog'))) { score += 8; reasons.push('monster'); }
  if (anyPhrase(text, ['wizard', 'mage', 'sorcerer', 'sorceress', 'witch', 'lich', 'fantasy']) && /\b(wizard|mage|sorcerer|sorceress|witch|lich|fantasy|robe|magic|fae|tiefling)\b/.test(hay)) {
    score += 16; reasons.push('fantasy');
  }
  if (anyPhrase(text, ['wizard', 'mage', 'sorcerer', 'witch']) && /\b(barista|workwear|culinary)\b/.test(hay) && !/\b(wizard|witch|lich|fantasy|robe|magic)\b/.test(hay)) {
    score -= 18;
  }
  // Keep regular people on human rigs unless a fantastical cue was expressed.
  const wantsNonHuman = anyPhrase(text, NON_HUMAN_WORDS);
  const ordinaryHuman = !wantsNonHuman && (occupationKeys(text).some(job => job !== 'wizard') || /\b(barista|chef|waiter|waitress|detective|resident|human|person|man|woman)\b/.test(text) || !text.trim());
  if (!wantsNonHuman && isNonHumanRig(rigChar)) score -= ordinaryHuman ? 60 : 40;
  else if (!wantsNonHuman && !group.includes('human') && group) score -= 14;
  if (anyPhrase(text, ALIEN_WORDS) && group.includes('human')) score -= 24;
  if (anyPhrase(text, ['astronaut', 'cosmonaut']) && isNonHumanRig(rigChar) && !anyPhrase(text, ALIEN_WORDS)) score -= 20;
  // Explicit gender hints (mild; avoid overriding stronger cues).
  const wantsWoman = /\b(woman|female|lady|she|her|hers|mother|sister|daughter|queen|actress|waitress|hostess)\b/.test(text);
  const wantsMan = /(^|\s)(man|male|gentleman|he|him|his|father|brother|son|king|actor|waiter)(\s|$)/.test(text);
  const dressRig = /\b(dress|dresses|skirt|gown)\b/.test(hay) || /dresses/.test(String(rigChar?.id ?? ''));
  if (wantsWoman && !wantsMan && (hay.includes('woman') || dressRig)) score += 6;
  if (wantsMan && !wantsWoman && (/(^|\s)man(\s|$)/.test(hay) || /\b(suit|male|man)\b/.test(hay))) score += 6;
  if (wantsMan && !wantsWoman && dressRig) score -= 18;
  if (wantsWoman && !wantsMan && /\b(man|male|suit)\b/.test(hay) && !hay.includes('woman')) score -= 8;
  // Theme body type words.
  for (const w of ['tall', 'stocky', 'petite', 'plus-size', 'plus size', 'athletic', 'average']) {
    if (text.includes(w) && (hay.includes(w) || (w === 'plus size' && hay.includes('plus size')))) { score += 3; reasons.push(w); }
  }
  // Deterministic tiny jitter for tie-breaking.
  score += rand01(seed, 'rig', character?.actorId ?? character?.id ?? character?.name, rigChar.id, index ?? 0) * 1.5;
  return {score, reasons: uniqStrings(reasons)};
}

function selectWardrobe(rigChar, character, catalog, cues, usedClothing) {
  const bodyType = words(rigChar.body_type);
  const group = words(rigChar.group);
  const candidates = catalog.clothing.filter(c => {
    if (!c.body_type) return true;
    return words(c.body_type) === bodyType;
  }).filter(c => {
    // Clothing layers are authored for human body templates. Only apply a layer
    // when the body type actually matches (non-human rigs keep their own look).
    return group.includes('human') || words(c.body_type) === bodyType;
  });
  if (!candidates.length) return {clothing: {}, notes: [], missing: []};
  const text = castSearchText(character);
  const colorWords = colorWordsOf(text);
  const themeWords = words(rigChar.theme);
  const scored = candidates.map(c => {
    const hay = haystack(c);
    let score = 0;
    const reasons = [];
    for (const key of cues.keys) {
      for (const tag of CUES[key].clothingTags ?? []) if (hay.includes(words(tag))) { score += 4; reasons.push(key); }
    }
    for (const cw of colorWords) if (hay.includes(cw)) { score += 4; reasons.push(`color:${cw}`); }
    for (const w of themeWords.split(' ')) if (w.length > 3 && hay.includes(w)) score += 2;
    score += rand01(character?.actorId ?? character?.id ?? character?.name, 'clothing', c.id) * 0.8;
    return {item: c, score, reasons: uniqStrings(reasons)};
  }).sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));

  // Prefer an outfit layer when it is competitive; otherwise compose top + bottom
  // (+ shoes). Never stack an outfit over separate top/bottom layers.
  const bySlot = slot => scored.filter(s => s.item.slot === slot);
  const bestOutfit = bySlot('outfit')[0];
  const bestTop = bySlot('top')[0];
  const bestBottom = bySlot('bottom')[0];
  const bestShoes = bySlot('shoes')[0];
  const clothing = {};
  const notes = [];
  const missing = [];
  const penalty = s => (usedClothing.has(s.item.id) ? 4 : 0);
  if (bestOutfit && (!bestTop || bestOutfit.score - penalty(bestOutfit) >= bestTop.score - penalty(bestTop) - 0.5)) {
    clothing.outfit = bestOutfit.item.id;
    notes.push(`Wardrobe: ${bestOutfit.item.name} (outfit)`);
    if (bestOutfit.reasons.length) notes.push(`Wardrobe cues: ${bestOutfit.reasons.join(', ')}`);
  } else {
    if (bestTop) { clothing.top = bestTop.item.id; notes.push(`Wardrobe: ${bestTop.item.name} (top)`); }
    if (bestBottom) { clothing.bottom = bestBottom.item.id; notes.push(`Wardrobe: ${bestBottom.item.name} (bottom)`); }
    if (bestShoes) { clothing.shoes = bestShoes.item.id; notes.push(`Wardrobe: ${bestShoes.item.name} (shoes)`); }
  }
  // Honest note when a requested colour is not present in the local wardrobe.
  for (const cw of colorWords) {
    if (clothing.outfit || clothing.top || clothing.bottom) {
      const picked = Object.values(clothing).map(id => catalog.clothing.find(c => c.id === id)).filter(Boolean);
      if (!picked.some(c => haystack(c).includes(cw))) missing.push(`colour "${cw}" is not available in local wardrobe`);
    }
  }
  return {clothing, notes: uniqStrings(notes), missing: uniqStrings(missing)};
}

function selectAccessories(rigChar, character, catalog, cues, usedAccessories) {
  const text = castSearchText(character);
  const colorWords = colorWordsOf(text);
  const wanted = [];
  for (const [key, cue] of Object.entries(ACCESSORY_CUES)) {
    if (anyPhrase(text, cue.words)) wanted.push(key);
  }
  const accessories = {};
  const notes = [];
  if (!wanted.length || !catalog.accessories.length) return {accessories, notes};
  const scored = catalog.accessories.map(a => {
    const hay = haystack(a);
    let score = 0;
    const reasons = [];
    for (const key of wanted) {
      const cue = ACCESSORY_CUES[key];
      if (cue.tags.some(t => hay.includes(t))) { score += 5; reasons.push(key); }
    }
    for (const cw of colorWords) if (hay.includes(cw)) { score += 3; reasons.push(`color:${cw}`); }
    if (usedAccessories.has(a.id)) score -= 6;
    score += rand01(character?.actorId ?? character?.id ?? character?.name, 'accessory', a.id) * 0.4;
    return {item: a, score, reasons: uniqStrings(reasons)};
  }).filter(s => s.score >= 3).sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
  const chosenSlots = new Set();
  for (const s of scored) {
    if (Object.keys(accessories).length >= 2) break;
    if (!s.item.slot || chosenSlots.has(s.item.slot)) continue;
    if (usedAccessories.has(s.item.id)) continue;
    accessories[s.item.slot] = {id: s.item.id};
    chosenSlots.add(s.item.slot);
    notes.push(`Accessory: ${s.item.name} (${s.item.slot})`);
  }
  return {accessories, notes};
}

function rigCuePhrase(cues, keys) {
  return uniqStrings(keys).join(', ');
}

/**
 * Pick one rig for a character from the locally available catalog.
 * @returns normalized rig object or null when no local rig is available.
 */
export function selectCastRig(character, catalog, opts = {}) {
  const {allowCustomLooks = false} = opts;
  const cat = normalizeCatalog(catalog);
  if (!cat.characters.length) return null;
  const usedBase = opts.usedBase instanceof Map ? opts.usedBase : new Map([...(opts.usedBase ?? [])].map(id => [id, 1]));
  const cues = detectCues(character);
  const seed = opts.seed ?? '';
  const index = opts.index ?? 0;
  const scored = cat.characters.map(rigChar => {
    const {score, reasons} = scoreRig(rigChar, character, cues, seed, index);
    const uses = usedBase.get(rigChar.id) ?? 0;
    return {rigChar, score: score - uses * 1000, reasons};
  });
  // Regular characters stay on human rigs (re-using bases for larger casts);
  // robot / alien / monster rigs are only cast when the brief asks for one.
  const textAll = castSearchText(character);
  const humanPool = scored.filter(s => !isNonHumanRig(s.rigChar));
  const pool = (humanPool.length && !anyPhrase(textAll, NON_HUMAN_WORDS)) ? humanPool : scored;
  pool.sort((a, b) => b.score - a.score || a.rigChar.id.localeCompare(b.rigChar.id));
  const best = pool[0];
  const rigChar = best.rigChar;
  const text = castSearchText(character);
  let scale;
  if (/\b(tall|towering|giant|looms?|huge|large)\b/.test(text)) scale = 1.06;
  else if (/\b(petite|small|short|tiny|little|kid|child)\b/.test(text)) scale = 0.94;
  const flip = opts.varyFlip === false ? false : rand01(seed, 'flip', character?.actorId ?? character?.id ?? character?.name) > 0.5;
  const rig = {base: rigChar.id, fullBody: FULL_BODY_DEFAULT};
  if (scale !== undefined) rig.scale = scale;
  if (flip) rig.flip = true;
  if (allowCustomLooks === true) {
    const usedClothing = opts.usedClothing instanceof Set ? opts.usedClothing : new Set(opts.usedClothing ?? []);
    const usedAccessories = opts.usedAccessories instanceof Set ? opts.usedAccessories : new Set(opts.usedAccessories ?? []);
    const {clothing} = selectWardrobe(rigChar, character, cat, cues, usedClothing);
    const {accessories} = selectAccessories(rigChar, character, cat, cues, usedAccessories);
    if (Object.keys(clothing).length) rig.clothing = clothing;
    if (Object.keys(accessories).length) rig.accessories = accessories;
  }
  let normalized;
  try { normalized = normalizeRig(rig); } catch { normalized = normalizeRig({base: rigChar.id, fullBody: FULL_BODY_DEFAULT}); }
  return normalized;
}

/**
 * Rank locally available rigs for a character so a human can audition looks.
 * Identity fields are not mutated. Scores reuse the same grounding rules as selectCastRig.
 */
export function auditionCast(character, catalog, opts = {}) {
  const cat = normalizeCatalog(catalog);
  const cues = detectCues(character);
  const seed = opts.seed ?? '';
  const limit = Math.max(1, Math.min(12, opts.limit ?? 5));
  const scored = cat.characters.map((rigChar, index) => {
    const {score, reasons} = scoreRig(rigChar, character, cues, seed, index);
    return {
      base: rigChar.id,
      name: rigChar.name ?? rigChar.id,
      group: rigChar.group ?? null,
      theme: rigChar.theme ?? null,
      bodyType: rigChar.body_type ?? null,
      score,
      reasons,
    };
  }).sort((a, b) => b.score - a.score || a.base.localeCompare(b.base));
  const textAll = castSearchText(character);
  const wantsNonHuman = anyPhrase(textAll, NON_HUMAN_WORDS);
  const pool = wantsNonHuman ? scored : scored.filter(s => {
    const rigChar = cat.characters.find(c => c.id === s.base);
    return rigChar && !isNonHumanRig(rigChar);
  });
  return (pool.length ? pool : scored).slice(0, limit);
}

export function recastCharacter(character, catalog, opts = {}) {
  const next = {...(character ?? {})};
  const rig = selectCastRig({...next, rig: null}, catalog, opts);
  next.rig = rig;
  next.appearanceNotes = [`Recast while keeping identity ${next.id ?? next.actorId ?? next.name ?? 'character'}.`];
  return next;
}

function rigToSummary(rig, catalog, character, cues, extra = {}) {
  const notes = [];
  if (!rig) {
    notes.push('No locally available rig matched; rendering with the standard stage fallback actor.');
    if (extra.reason) notes.push(extra.reason);
    return notes;
  }
  const rigChar = catalogCharacter(catalog, rig.base);
  const label = rigChar ? `${rigChar.name} [${rigChar.theme ?? rigChar.group ?? 'rig'}]` : rig.base;
  const cueText = cues?.keys?.length ? ` (matched: ${rigCuePhrase(cues, cues.keys)})` : '';
  notes.push(`Rig: ${label} — ${rig.base}${cueText}`);
  if (extra.appearanceChanged) notes.push('Appearance updated: re-cast for the new description while keeping identity, actorId and name.');
  const cat = normalizeCatalog(catalog);
  const clothing = rig.clothing ?? {};
  for (const [slot, value] of Object.entries(clothing)) {
    const id = typeof value === 'string' ? value : value?.id;
    const item = cat.clothing.find(c => c.id === id);
    notes.push(`Wardrobe: ${item ? item.name : id} (${slot})`);
  }
  if (!Object.keys(clothing).length) {
    notes.push("Wardrobe: using the rig's built-in look.");
  }
  const accessories = rig.accessories ?? {};
  for (const [slot, value] of Object.entries(accessories)) {
    const id = typeof value === 'string' ? value : value?.id;
    const item = cat.accessories.find(a => a.id === id);
    notes.push(`Accessory: ${item ? item.name : id} (${slot})`);
  }
  for (const m of extra.missing ?? []) notes.push(`Not available in the local catalog: ${m}.`);
  return uniqStrings(notes);
}

function buildCard(character, rig, catalog, appearanceNotes) {
  const rigChar = rig ? catalogCharacter(catalog, rig.base) : null;
  const clothing = rig?.clothing ? Object.entries(rig.clothing).map(([slot, v]) => {
    const id = typeof v === 'string' ? v : v?.id;
    return catalog.clothing.find(c => c.id === id)?.name ?? id;
  }) : [];
  const accessories = rig?.accessories ? Object.entries(rig.accessories).map(([slot, v]) => {
    const id = typeof v === 'string' ? v : v?.id;
    return catalog.accessories.find(a => a.id === id)?.name ?? id;
  }) : [];
  const role = character.role ? ` — ${character.role}` : '';
  const summary = rig
    ? `${character.name}${role} · ${rigChar ? rigChar.name : rig.base}${clothing.length ? ` · ${clothing.join(', ')}` : ''}${accessories.length ? ` · ${accessories.join(', ')}` : ''}`
    : `${character.name}${role} · standard fallback (no local rig)`;
  return {
    id: character.id,
    actorId: character.actorId,
    name: character.name,
    role: character.role ?? '',
    rigBase: rig?.base ?? null,
    rigName: rigChar?.name ?? null,
    rigTheme: rigChar?.theme ?? null,
    wardrobe: clothing,
    accessories,
    appearanceNotes: [...appearanceNotes],
    summary
  };
}

function appearanceSignature(character) {
  const keys = ['description', 'bio', 'summary', 'appearance', 'look', 'appearanceDescription', 'wardrobe', 'outfit', 'style', 'personality', 'keywords', 'tags', 'appearanceTags', 'descriptors', 'archetype', 'era', 'vibe', 'age', 'appearanceVersion'];
  return JSON.stringify(keys.map(k => character?.[k] ?? null));
}

function existingRigValid(rig, catalog, availabilityAware) {
  if (!rig || typeof rig !== 'object' || !rig.base) return false;
  const cat = normalizeCatalog(catalog);
  const rigChar = catalogCharacter(catalog, rig.base);
  if (!rigChar) return false;
  if (rigChar.available === false) return false;
  // When availability info exists (catalogWithAvailability), every layer must
  // still be listed as available; never keep a missing-file wardrobe layer.
  for (const value of Object.values(rig.clothing ?? {})) {
    const id = typeof value === 'string' ? value : value?.id;
    const item = (cat.clothing).find(c => c.id === id) ?? (catalog?.clothing ?? []).find(c => c.id === id);
    if (!item) return false;
    if (availabilityAware && item.available === false) return false;
  }
  for (const value of Object.values(rig.accessories ?? {})) {
    const id = typeof value === 'string' ? value : value?.id;
    const item = (cat.accessories).find(a => a.id === id) ?? (catalog?.accessories ?? []).find(a => a.id === id);
    if (!item) return false;
    if (availabilityAware && item.available === false) return false;
  }
  try { normalizeRig(rig); return true; } catch { return false; }
}

function registerRigUsage(rig, usage) {
  if (!rig) return;
  usage.usedBase.set(rig.base, (usage.usedBase.get(rig.base) ?? 0) + 1);
  for (const v of Object.values(rig.clothing ?? {})) {
    const id = typeof v === 'string' ? v : v?.id;
    if (id) usage.usedClothing.add(id);
  }
  for (const v of Object.values(rig.accessories ?? {})) {
    const id = typeof v === 'string' ? v : v?.id;
    if (id) usage.usedAccessories.add(id);
  }
}

/**
 * Resolve a cast list into characters with distinct available rigs, wardrobe
 * and accessories. Existing identity (id / actorId / name) is preserved across
 * scenes and calls; an appearance change re-casts the rig while keeping identity.
 *
 * @param {Array<object>} characters
 * @param {{catalog?: object, existingCharacters?: Array<object>, seed?: string|number, allowCustomLooks?: boolean}} [options]
 * @returns {Array<object>} characters with all original fields plus rig, appearanceNotes, card
 */
export function resolveCast(characters, {catalog, existingCharacters, seed = 'cast', allowCustomLooks = false} = {}) {
  if (!Array.isArray(characters)) return [];
  const cat = normalizeCatalog(catalog);
  const availabilityAware = cat.hasAvailability;
  const existingList = Array.isArray(existingCharacters) ? existingCharacters : [];
  const findExisting = (character, index) => {
    if (character?.id) {
      const byId = existingList.find(e => e?.id === character.id);
      if (byId) return byId;
    }
    if (character?.actorId) {
      const byActor = existingList.find(e => e?.actorId === character.actorId);
      if (byActor) return byActor;
    }
    const name = words(character?.name);
    if (name) {
      const byName = existingList.find(e => words(e?.name) === name);
      if (byName) return byName;
      const byIndex = existingList[index];
      if (byIndex && !byIndex?.name) return byIndex;
    }
    return null;
  };
  const usage = {usedBase: new Map(), usedClothing: new Set(), usedAccessories: new Set()};
  const usedIds = new Set();
  const usedActorIds = new Set();
  const out = [];
  const planned = [];

  // Pass 1: identity + preserve unchanged rigs first so they reserve their rigs.
  for (let index = 0; index < characters.length; index++) {
    const incoming = characters[index] ?? {};
    const existing = findExisting(incoming, index);
    let id = existing?.id ?? incoming.id ?? `char-${slugifyCast(incoming.actorId ?? incoming.name ?? index + 1)}`;
    if (usedIds.has(id)) {
      let n = 2; while (usedIds.has(`${id}-${n}`)) n++;
      id = `${id}-${n}`;
    }
    usedIds.add(id);
    let actorId = existing?.actorId ?? incoming.actorId ?? slugifyCast(id);
    // Keep actorId unique within the cast.
    const baseActor = actorId;
    let n = 2; while (usedActorIds.has(actorId)) actorId = `${baseActor}-${n++}`;
    usedActorIds.add(actorId);
    const name = clip(incoming.name ?? existing?.name ?? actorId.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), 80) || 'Character';
    const merged = {...existing, ...incoming, id, actorId, name};
    const sig = appearanceSignature(merged);
    const existingSig = existing ? appearanceSignature(existing) : null;
    const unchanged = Boolean(existing && existingSig === sig);
    let explicitRig = incoming.rig && typeof incoming.rig === 'object' ? incoming.rig : null;
    if (allowCustomLooks !== true) {
      // Only a saved, unchanged look can supply layers. A model may echo the
      // rig or propose replacements; keep explicit base and staging choices.
      for (const field of ['parts', 'clothing', 'accessories']) delete merged[field];
      if (explicitRig) {
        const {base, fullBody, flip, scale} = explicitRig;
        const saved = unchanged && existing.rig?.base === base && existingRigValid(existing.rig, catalog, availabilityAware)
          ? existing.rig : null;
        explicitRig = {...saved, base, fullBody: fullBody ?? saved?.fullBody, flip: flip ?? saved?.flip, scale: scale ?? saved?.scale};
      }
    }
    planned.push({index, incoming, existing, merged, id, actorId, name, sig, unchanged, explicitRig});
  }

  // Reserve rigs of unchanged/explicit valid characters first.
  const preliminary = planned.map(plan => {
    const {existing, merged, unchanged, explicitRig} = plan;
    let rig = null, preserved = false, rejectedExplicit = false, appearanceChanged = false, missing = [];
    if (explicitRig) {
      if (existingRigValid(explicitRig, catalog, availabilityAware)) { rig = normalizeRig(explicitRig); preserved = true; }
      else rejectedExplicit = true;
    } else if (existing?.rig && unchanged && existingRigValid(existing.rig, catalog, availabilityAware)) {
      rig = normalizeRig(existing.rig); preserved = true;
    } else if (existing?.rig && !unchanged) {
      appearanceChanged = true;
    }
    return {...plan, preliminaryRig: rig, preserved, rejectedExplicit, appearanceChanged};
  });
  for (const plan of preliminary) if (plan.preliminaryRig) registerRigUsage(plan.preliminaryRig, usage);

  // Pass 2: select rigs for the rest.
  for (const plan of preliminary) {
    const {index, incoming, existing, merged, unchanged, explicitRig, preliminaryRig, preserved, rejectedExplicit, appearanceChanged} = plan;
    const cues = detectCues(merged);
    let rig = preliminaryRig;
    let missing = [];
    if (!rig) {
      if (cat.characters.length) {
        // Re-check explicit rig when it was rejected/invalid or conflicted.
        const usedBaseForPick = new Map(usage.usedBase);
        // If the existing rig base is still available and the appearance changed
        // only mildly, the descriptor score decides; no special preference.
        rig = selectCastRig(merged, catalog, {
          usedBase: usedBaseForPick, usedClothing: usage.usedClothing, usedAccessories: usage.usedAccessories,
          seed, index, varyFlip: true, allowCustomLooks
        });
        if (rig) {
          registerRigUsage(rig, usage);
          // Recompute wardrobe notes for the selected rig so unavailable colour
          // requests are reported honestly.
          if (allowCustomLooks === true) {
            missing = selectWardrobe(catalogCharacter(catalog, rig.base) ?? {}, merged, cat, cues, new Set()).missing;
          }
        }
      }
      if (!rig) {
        if (rejectedExplicit) missing.push('requested rig is not available locally');
        else if (cat.characters.length) missing.push('no available rig could be assigned');
      }
    }
    const appearanceNotes = rigToSummary(rig, catalog, merged, cues, {appearanceChanged, missing});
    if (preserved && rig) {
      // Keep notes stable when the rig is preserved from an earlier resolution.
      const prevNotes = Array.isArray(existing?.appearanceNotes) ? existing.appearanceNotes : null;
      if (prevNotes?.length && existing?.rig && JSON.stringify(existing.rig) === JSON.stringify(rig)) appearanceNotes.splice(0, appearanceNotes.length, ...prevNotes);
    }
    if (rejectedExplicit) appearanceNotes.push('Requested rig was unavailable in the local catalog; a different available rig or fallback was used.');
    const character = {...merged, rig, appearanceNotes};
    character.card = buildCard(character, rig, catalog, appearanceNotes);
    out.push(character);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Library item shape (used by saveReusable / project "save to library").
// Matches server/library.mjs: type "character" data is normalized exactly like
// a stage actor.
// ---------------------------------------------------------------------------
export function characterLibraryItem(character, opts = {}) {
  const c = character ?? {};
  const rawId = opts.id ?? c.libraryId ?? c.id ?? c.actorId ?? c.name ?? 'character';
  let slug = slugifyCast(rawId, 48);
  let id = `conv-character-${slug}`;
  if (!/^[\w-][\w.-]{0,127}$/.test(id) || id.includes('..') || Object.hasOwn(Object.prototype, id)) id = `conv-character-${hash32(rawId).toString(16)}`;
  const actorId = /^[\w-][\w.-]{0,127}$/.test(String(c.actorId ?? '')) && !String(c.actorId).includes('..') ? c.actorId : slugifyCast(c.actorId ?? rawId, 48);
  let rig = null;
  if (c.rig && typeof c.rig === 'object') {
    try { rig = normalizeRig(c.rig); } catch { rig = null; }
  }
  const name = clip(c.name ?? 'Character', 48) || 'Character';
  const role = c.role ? clip(c.role, 100) : undefined;
  const actor = {id: actorId, name, rig};
  if (role) actor.role = role;
  if (c.characterId && /^[\w-][\w.-]{0,127}$/.test(c.characterId) && !c.characterId.includes('..')) actor.characterId = c.characterId;
  // Validate/normalize through the same stage validator the library uses.
  const data = normalizeStage({version: 1, actors: [actor], scenes: [{id: 'sample', name: 'Sample', location: 'studio', placements: [], props: []}]}).actors[0];
  const tags = uniqStrings(['conversational-director', 'character', c.theme ?? '', ...(Array.isArray(c.tags) ? c.tags : [])]
    .map(t => words(t).replace(/\s+/g, '-')).filter(t => t && t.length <= 40)).slice(0, 16);
  const description = clip(c.description ?? [c.role, character?.card?.summary].filter(Boolean).join('. ') ?? '', 500) || `${name} — reusable character`;
  return {
    id,
    version: opts.version ?? c.version ?? '1.0.0',
    type: 'character',
    name,
    description,
    tags,
    data,
    dependencies: [],
    provenance: {
      source: 'Studio original', generator: 'conversational-director',
      ...(opts.projectId ? {projectId: String(opts.projectId)} : {}),
      ...(rig ? {rig: rig.base} : {})
    },
    license: {name: 'Studio original', origin: 'Conversational Director', terms: 'Reuse inside this Studio'}
  };
}
