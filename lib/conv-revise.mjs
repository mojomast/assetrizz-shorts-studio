// Conversational revision: intent classification, strict plan normalization,
// deterministic planning (offline/mock path), creative-level application and
// direct episode-level patching.
//
// Contract summary (full details in docs/conversation-revision.md):
//   detectRevisionIntent(text) -> {revision, intents, primary, constraints, ...}
//   normalizeRevisionPlan(rawPlan, project) -> normalized plan (throws on bad input)
//   planRevisionDeterministic(text, project, {selection}) -> {revision, plan, intents, reply}
//   applyRevisionPlan(project, plan, {latestEpisode, locks, protected}) ->
//       {creative, changed, preserved, affectedScenes, requiresRebuild, needsWriting,
//        warnings, summary, animationOnly, undo, preservedSpec}
//   applyToEpisode(episode, plan, project, {locks, protected}) ->
//       {episode, changed, preserved, affectedScenes, requiresRebuild, needsWriting,
//        warnings, summary}
//
// Determinism: no clocks, no randomness, no network. Creative is never mutated
// in place; callers receive a deep clone.

import { episode as validateEpisode } from './network.mjs';
import { normalizeArtDirection, artDirectionIds } from './art-direction.mjs';
import { locations } from './scenery-vocabulary.mjs';
import { getRecipe } from './sound-library.mjs';
import { recipeDuration } from './sound-library.mjs';
import { isTimelineSoundCue, timelineKindRecipe } from './sound-episode.mjs';
import { emotions } from './performance.mjs';
import { actingPresets, normalizeActing } from './acting.mjs';
import { linesHash, episodeDuration } from './conv-qa.mjs';
import { graphicsBrief } from './conv-scene.mjs';
import { applyGraphicsEdits, detectGraphicsRequest, graphicsCatalog } from './graphics-director.mjs';

export const SUPPORTED_OPS = Object.freeze([
  'scene.replace', 'scene.rewrite', 'scene.remove', 'scene.add', 'scene.move',
  'ending.rewrite', 'character.rename', 'character.remove', 'character.add',
  'character.update', 'character.replace', 'tone', 'genre', 'audience', 'visual',
  'sound', 'graphics', 'timing', 'animation', 'preserve', 'running_joke', 'improve', 'undo',
]);
export const REVISION_LIMITS = Object.freeze({
  operations: 12,
  lines: 40,
  lineText: 240,
  description: 300,
  instruction: 400,
  summary: 240,
  reply: 400,
  intent: 120,
  listedIds: 20,
  timingFactor: [0.25, 4],
  listItems: 20,
});

const TONES = ['funnier', 'dramatic', 'scarier', 'serious', 'lighter', 'wittier', 'warmer', 'darker'];
const AUDIENCES = ['kids', 'family', 'general', 'teens', 'adults'];
const GENRES = ['comedy', 'drama', 'mystery', 'sci-fi', 'horror', 'thriller', 'romance', 'documentary', 'fantasy', 'action', 'western', 'musical', 'satire', 'educational', 'news', 'talk'];
export const LIGHTING = Object.freeze(['day', 'dusk', 'night']);
export const SOUND_TARGETS = Object.freeze(['music', 'sfx', 'ambience', 'jingle', 'alarm', 'voice', 'all']);
export const SOUND_ACTIONS = Object.freeze(['remove', 'add', 'adjust']);
export const GRAPHICS_ACTIONS = Object.freeze(['add', 'remove', 'update']);
export const ANIMATION_MODES = Object.freeze(['animation_only', 'redo']);
export const SELECTION_KINDS = Object.freeze(['character', 'scene', 'line', 'range', 'time', 'text']);

export const DEFAULT_RECIPES = Object.freeze({
  music: 'music_warm_pad',
  jingle: 'commercial_jingle_sting',
  alarm: 'oven_timer_beep',
  sfx: 'impact_thud',
  ambience: 'amb_studio_room',
});

// Free-text place/backdrop words mapped onto the closed stage location vocabulary.
export const LOCATION_KEYWORDS = Object.freeze([
  [/railway station|train station|railway platform|station platform|train_station|railway_platform|\brailway\b/, 'railway'],
  [/abandoned (?:mining )?town|mining town|ghost town|mining_town|abandoned_town/, 'mining-town'],
  [/town[- ]hall|debate stage|debate_stage|council chamber|civic hall/, 'town-hall'],
  [/retro[- ]sci-?fi(?: lab)?|observatory|retro_scifi_lab|spacecraft|starship/, 'spacecraft'],
  [/court\s*room|courtroom|tribunal|hearing room/, 'studio'],
  [/press (conference|room|briefing)|newsroom|news studio|briefing room/, 'studio'],
  [/spaceship|space ship|bridge|starship|space station|lab(oratory)?|mission control/, 'studio'],
  [/tv studio|television studio|studio|sound ?stage|stage|set\b|auditorium|theatre|theater/, 'studio'],
  [/restaurant|diner|bistro|cafe|café|coffee shop|coffeehouse|bakery|bar\b|pub\b/, 'restaurant'],
  [/street|alley|sidewalk|city|downtown|rooftop|market|plaza|subway/, 'street'],
  [/park|garden|forest|woods|beach|field|meadow|countryside|farm/, 'park'],
  [/apartment|flat\b|living room|lounge|bedroom|home\b|house\b|office|headquarters/, 'apartment'],
  [/kitchen|galley|cafeteria/, 'kitchen'],
  [/banquet|ballroom|hall\b|gala|party|wedding|dance/, 'banquet'],
  [/class(room)?|school|lecture hall|university|college/, 'classroom'],
  [/library|bookstore|archive|study\b|reading room/, 'library'],
]);

export function mapLocation(text, fallback = 'studio') {
  const s = String(text ?? '').toLowerCase();
  if (!s.trim()) return fallback;
  if (locations.includes(s.trim())) return s.trim();
  for (const [re, loc] of LOCATION_KEYWORDS) if (re.test(s)) return loc;
  return fallback;
}

export function recipeForLocation(location) {
  switch (location) {
    case 'restaurant': return 'amb_restaurant';
    case 'cafe': return 'amb_restaurant';
    case 'street': return 'amb_outdoor_street';
    case 'park': return 'amb_outdoor_park';
    case 'studio': return 'amb_studio_room';
    case 'apartment': return 'amb_office';
    case 'kitchen': return 'amb_kitchen_room';
    case 'banquet': return 'amb_banquet_hall';
    case 'classroom': return 'amb_office';
    case 'library': return 'amb_office';
    default: return 'amb_studio_room';
  }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round1 = v => Math.round(v * 10) / 10;
const lower = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const escapeRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = s => lower(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 32) || 'item';
const unique = arr => [...new Set(arr)];

function creativeOf(project) { return isObj(project?.creative) ? project.creative : {}; }
function scenesOf(project) {
  const c = creativeOf(project);
  if (Array.isArray(c.screenplay?.scenes)) return c.screenplay.scenes;
  if (Array.isArray(c.outline?.scenes)) return c.outline.scenes;
  return [];
}
function charactersOf(project) {
  const c = creativeOf(project);
  return Array.isArray(c.characters) ? c.characters : [];
}

export function findCharacter(project, key) {
  const chars = charactersOf(project);
  if (key === undefined || key === null) return null;
  const k = lower(key);
  return chars.find(c => lower(c.id) === k) ?? chars.find(c => lower(c.name) === k) ?? null;
}

// Resolve a free-text character mention (name, partial name, role word, pronoun via selection).
export function detectCharacterInText(text, project, selection = null, { pronoun = false } = {}) {
  const chars = charactersOf(project);
  if (!chars.length) return null;
  const raw = String(text ?? '');
  const low = lower(raw);
  // exact / partial names first (longest name wins)
  const byName = [...chars].sort((a, b) => String(b.name ?? '').length - String(a.name ?? '').length);
  for (const c of byName) {
    const name = lower(c.name);
    if (name && name.length >= 2 && new RegExp(`(^|[^a-z0-9])${escapeRe(name)}($|[^a-z0-9])`).test(low)) return c;
  }
  for (const c of byName) {
    const tokens = String(c.name ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 3);
    if (tokens.some(t => new RegExp(`(^|[^a-z0-9])${escapeRe(t)}($|[^a-z0-9])`).test(low))) return c;
  }
  // role words present in the request
  const roleWords = [
    [/villain|antagonist|bad guy|nemesis|enemy|baddie/, /villain|antagonist|enemy|nemesis|bad ?guy|baddie|suspect|rival|mastermind|betrayer|criminal/i],
    [/hero|protagonist|main character|lead\b/, /hero|protagonist|lead/i],
    [/sidekick|best friend|companion/, /sidekick|companion|best friend/i],
    [/robot|android|bot\b|ai\b/, /robot|android|bot|\bai\b/i],
    [/narrator|host|anchor|presenter|announcer/, /narrator|host|anchor|presenter|announcer/i],
    [/scientist|doctor|professor|expert/, /scientist|doctor|professor|expert/i],
    [/captain|commander/, /captain|commander|protagonist/i],
    [/waiter|waitress|server/, /waiter|waitress|server/i],
  ];
  for (const [textRe, roleRe] of roleWords) {
    if (!textRe.test(low)) continue;
    const hit = chars.find(c => roleRe.test(String(c.role ?? '')) || roleRe.test(String(c.description ?? '')));
    if (hit) return hit;
  }
  // explicit role/label in text matching a character's role tokens
  for (const c of chars) {
    const tokens = String(c.role ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 4);
    if (tokens.some(t => new RegExp(`(^|[^a-z0-9])${escapeRe(t)}($|[^a-z0-9])`).test(low))) return c;
  }
  if (pronoun || /\b(him|her|them|this character|that character|this one|selected character|the selected one)\b/.test(low)) {
    const sel = characterFromSelection(selection, project);
    if (sel) return sel;
  }
  return null;
}

export function characterFromSelection(selection, project) {
  if (!isObj(selection)) return null;
  const key = selection.characterId ?? (selection.kind === 'character' ? selection.id : undefined) ?? selection.character;
  return key !== undefined ? findCharacter(project, key) : null;
}

export function sceneFromSelection(selection, project) {
  if (!isObj(selection)) return null;
  const scenes = scenesOf(project);
  const key = selection.sceneId ?? (selection.kind === 'scene' ? selection.id : undefined) ?? selection.scene;
  if (key === undefined || key === null) return null;
  if (Number.isInteger(key)) return scenes[key] ?? null;
  return scenes.find(s => s.id === key) ?? null;
}

export function lineRangeFromSelection(selection, project) {
  if (!isObj(selection)) return null;
  const range = isObj(selection.lineRange) ? selection.lineRange : isObj(selection.range) ? selection.range : null;
  if (!range) return null;
  let { start, end } = range;
  if (!Number.isInteger(start) || !Number.isInteger(end)) return null;
  if (start > end) [start, end] = [end, start];
  const scene = range.sceneId ?? selection.sceneId ?? (selection.kind === 'range' ? selection.sceneId : undefined);
  let sceneId = null;
  if (scene !== undefined && scene !== null) {
    const sc = Number.isInteger(scene) ? scenesOf(project)[scene] : scenesOf(project).find(s => s.id === scene);
    if (!sc) return null;
    sceneId = sc.id;
  }
  return { start: Math.max(0, start), end: Math.max(0, end), ...(sceneId ? { sceneId } : {}) };
}

// ---------------------------------------------------------------------------
// Intent classification (generic keyword heuristics, no prompt-specific rules)
// ---------------------------------------------------------------------------

const ORDINALS = [
  ['first', 0], ['1st', 0], ['one', 0],
  ['second', 1], ['2nd', 1], ['two', 1],
  ['third', 2], ['3rd', 2], ['three', 2],
  ['fourth', 3], ['4th', 3], ['four', 3],
  ['fifth', 4], ['5th', 4], ['five', 4],
  ['sixth', 5], ['6th', 5], ['six', 5],
  ['one', 0], ['two', 1], ['three', 2], ['four', 3], ['five', 4],
];

export function ordinalSceneIndex(text) {
  const low = lower(text);
  for (const [word, idx] of ORDINALS) {
    if (new RegExp(`\\b${word}\\s+(scene|act)\\b`).test(low)) return { kind: 'index', index: idx, word };
    if (new RegExp(`\\bscene\\s+(number\\s+)?${word}\\b`).test(low)) return { kind: 'index', index: idx, word };
  }
  if (/\b(last|final|closing|ending)\s+(scene|act)\b/.test(low) || /\b(finale)\b/.test(low) || /\bscene\s+(number\s+)?(last|final)\b/.test(low)) return { kind: 'last', word: 'last' };
  if (/\b(opening|first)\s+(scene|act)\b/.test(low) || /\bopening\b/.test(low)) return { kind: 'index', index: 0, word: 'opening' };
  return null;
}

function sceneIndexFromText(text, project) {
  const scenes = scenesOf(project);
  if (!scenes.length) return null;
  const ord = ordinalSceneIndex(text);
  if (ord) {
    if (ord.kind === 'last') return scenes.length - 1;
    return ord.index < scenes.length ? ord.index : null;
  }
  // explicit scene id / number ("scene-2", "scene 2")
  const low = lower(text);
  const byId = scenes.findIndex(s => new RegExp(`(^|[^a-z0-9])${escapeRe(lower(s.id))}($|[^a-z0-9])`).test(low));
  if (byId >= 0) return byId;
  const num = /\bscene\s+(\d+)\b/.exec(low);
  if (num) { const i = Number(num[1]) - 1; return i >= 0 && i < scenes.length ? i : null; }
  // mention of a scene's title or location
  let best = -1, bestLen = 0;
  scenes.forEach((s, i) => {
    const tokens = `${s.title ?? ''} ${s.location ?? ''}`.toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length >= 4 && !['scene', 'main', 'studio', 'room'].includes(t));
    for (const t of tokens) if (low.includes(t) && t.length > bestLen) { best = i; bestLen = t.length; }
  });
  return best;
}

const VISUAL_LOOKS = [
  [/noir|black and white|monochrome/, 'noir'],
  [/cartoon|animated sitcom|saturday morning/, 'cartoon'],
  [/sci-?fi|science fiction|neon|futuristic|cyberpunk|space/, 'science-fiction'],
  [/cinematic|prestige|film look|movie look/, 'cinematic-drama'],
  [/graphic novel|comic book|inked|comic/, 'graphic-novel'],
  [/minimal(ist)?|swiss|flat design/, 'minimal-vector'],
  [/retro|90s|nineties|vintage|vhs|old tv/, 'retro-1990s-tv'],
  [/stylized sitcom|prime-?time|bold/, 'stylized-sitcom'],
  [/detailed|painterly|painted|storybook/, 'detailed-illustrated'],
  [/sitcom|warm/, 'illustrated-sitcom'],
  [/documentary|observational|field report/, 'documentary'],
  [/educational|classroom|explainer/, 'educational'],
];

const GENRE_WORDS = [
  ['science fiction', 'sci-fi'], ['sci-fi', 'sci-fi'], ['scifi', 'sci-fi'], ['sci fi', 'sci-fi'],
  ['comedy', 'comedy'], ['funny', 'comedy'], ['drama', 'drama'], ['mystery', 'mystery'], ['murder mystery', 'mystery'],
  ['horror', 'horror'], ['thriller', 'thriller'], ['romance', 'romance'], ['romantic', 'romance'],
  ['documentary', 'documentary'], ['fantasy', 'fantasy'], ['action', 'action'], ['western', 'western'],
  ['musical', 'musical'], ['satire', 'satire'], ['educational', 'educational'], ['news', 'news'], ['talk show', 'talk'],
];

export function detectRevisionIntent(input) {
  // Requests about on-screen graphics are read first and taken out of the text,
  // so "make the title card noir" does not also relight the episode.
  const asked = detectGraphicsRequest(input);
  if (!asked.requests.length) return detectStoryIntent(input);
  const story = asked.rest ? detectStoryIntent(asked.rest) : { intents: [], constraints: { preserveEnding: false } };
  const intents = [...story.intents, ...asked.requests.map(r => ({ type: 'graphics', ...r }))];
  return { revision: true, primary: (story.primary && story.primary !== 'preserve_ending' ? story.primary : 'graphics'), intents, constraints: story.constraints, confidence: 0.85, text: String(input ?? '') };
}

function detectStoryIntent(text) {
  const raw = String(text ?? '');
  const low = lower(raw);
  const lowRaw = raw.replace(/\s+/g, ' ').trim();
  const intents = [];
  const add = intent => { if (!intents.some(i => JSON.stringify(i) === JSON.stringify(intent))) intents.push(intent); };
  if (!low) return { revision: false, primary: null, intents: [], constraints: { preserveEnding: false }, confidence: 0, text: raw };
  const negatedPreserve = /\b(don'?t|do not|never)\s+(preserve|keep)\b/.test(low);

  // 1. preserve constraints --------------------------------------------------
  const preserveEnding = /\b(preserve|keep|leave|retain)\b[^.!?]*\b(original\s+|current\s+|the\s+)?(ending|end|finale)\b/.test(low)
    || /\b(don'?t|do not|never)\s+(change|touch|alter|modify|rewrite)\b[^.!?]*\b(ending|end|finale)\b/.test(low)
    || /\bwithout (changing|touching|altering|rewriting)\b[^.!?]*\b(ending|end|finale)\b/.test(low);
  if (preserveEnding && !negatedPreserve) add({ type: 'preserve_ending' });

  // 2. undo / rollback --------------------------------------------------------
  if (/\b(undo|roll ?back|revert|go back|back out|restore (the )?(previous|last) version)\b/.test(low)) add({ type: 'undo' });

  // 3. animation-only / redo animation ---------------------------------------
  if (/\b(animation[- ]only|only (redo|change|fix|update) the animation|redo (the )?animation|re-?animate|new animation|fix the animation|keep (the )?dialogue|keep (the )?lines|same dialogue|re-?performance)\b/.test(low)) {
    add({ type: 'animation_only', mode: /redo|re-?animate|new animation|fix the animation/.test(low) ? 'redo' : 'animation_only' });
  }
  if (/\b(zoom[- ]?in|dramatic zoom|camera zoom|push[- ]?in|crash zoom)\b/.test(low)
    || /\bcamera movement\b[^.!?]*\bdramatic\b|\bmore dramatic\b[^.!?]*\bcamera\b/.test(low)) {
    add({ type: 'camera_zoom', dramatic: /\bdramatic|crash\b/.test(low) });
  }
  if (/\b(keep|preserve|leave)\b[^.!?]*\b(script|dialogue|lines)\b[^.!?]*\b(same|exactly|unchanged|intact)\b/.test(low)
    || /\bkeep the script exactly the same\b/.test(low)
    || /\bsame script\b/.test(low)) {
    add({ type: 'preserve_script' });
    if (!intents.some(i => i.type === 'animation_only')) add({ type: 'animation_only', mode: 'animation_only' });
  }
  if (/\b(remove|drop|cut|delete)\b[^.!?]*\bnarrator\b/.test(low)) {
    add({ type: 'remove_character', target: 'narrator' });
  }
  if (/\blast thirty seconds\b|\blast 30 seconds\b/.test(low) && /\b(funny|funnier|joke)\b/.test(low)) {
    add({ type: 'funnier', scope: 'ending' });
  }
  if (/\b(drop|drops|dropped)\b[^.!?]*\b(plate|tray|cup)\b/.test(low) || /\bhave the \w+ drop\b/.test(low)) {
    add({ type: 'physical_beat', instruction: raw.trim().slice(0, 200) });
  }
  if (/\bmove the argument outside\b/.test(low) || (/\boutside\b/.test(low) && /\b(argument|fight|scene)\b/.test(low))) {
    add({ type: 'visual', location: 'street' });
    if (/\bkeep the final scene\b/.test(low)) add({ type: 'preserve_ending' });
  }
  if (/\b(entire episode|whole episode|whole show)\b[^.!?]*\b(night|nighttime)\b|\bchange the entire episode to nighttime\b/.test(low)) {
    add({ type: 'visual', lighting: 'night' });
  }
  if (/\bthroughout\b/.test(low) && /\b(nervous|angry|confident|exhausted)\b/.test(low)) {
    const trait = (/\b(nervous|angry|confident|exhausted)\b/.exec(low) || [])[1];
    add({ type: 'character_trait', trait, category: 'personality', pronoun: false, raw: raw.trim().slice(0, 200) });
  }

  // 4. sound -------------------------------------------------------------------
  const removalVerb = /\b(remove|no|drop|cut|without|kill|mute|take out|get rid of|eliminate|strip)\b/.test(low);
  const addVerb = /\b(add|bring back|put in|include|with|need|restore|insert|use)\b/.test(low);
  const musicRemove = /\b(remove|no|drop|cut|without|kill|mute|take out|get rid of|eliminate|strip)\b[^.!?]*\b(background\s+)?(music|soundtrack|score|musical accompaniment)\b/.test(low)
    || /\b(no|without)\s+(background\s+)?music\b/.test(low);
  const musicAdd = /\b(add|bring back|put in|include|with|need|restore|insert|use)\b[^.!?]*\b(background\s+)?(music|soundtrack|score|musical accompaniment)\b/.test(low);
  if (musicRemove) add({ type: 'sound', target: 'music', action: 'remove' });
  else if (musicAdd) add({ type: 'sound', target: 'music', action: 'add' });
  if (/\bjingle\b/.test(low)) add({ type: 'sound', target: 'jingle', action: removalVerb && !addVerb ? 'remove' : addVerb || !removalVerb ? 'add' : 'remove' });
  if (/\balarm\b/.test(low)) add({ type: 'sound', target: 'alarm', action: removalVerb && !addVerb ? 'remove' : 'add' });
  if (/\b(ambien(ce|t)|room tone|background noise|atmos)\b/.test(low)) add({ type: 'sound', target: 'ambience', action: removalVerb && !addVerb ? 'remove' : 'add' });
  if (/\b(sound effects?|sfx|foley|whoosh|impact sound)\b/.test(low)) {
    const quieter = /\b(quieter|quiet|lower|softer|soften|turn down|reduce)\b/.test(low);
    const louder = /\b(louder|boost|turn up|increase)\b/.test(low);
    const action = quieter || louder ? 'adjust' : removalVerb && !addVerb ? 'remove' : 'add';
    add({ type: 'sound', target: 'sfx', action, ...(action === 'adjust' ? { gain: quieter ? 0.6 : 1.4 } : {}) });
  }
  if (!intents.some(i => i.type === 'sound')) {
    const m = /\b(quieter|quiet|lower|softer|soften|turn down|louder|boost|turn up)\b[^.!?]*\b(music|soundtrack|audio|sound|sfx|effects)\b/.exec(low);
    if (m) add({ type: 'sound', target: m[2] === 'music' || m[2] === 'soundtrack' ? 'music' : 'sfx', action: 'adjust', gain: /quieter|quiet|lower|softer|soften|turn down/.test(m[1]) ? 0.6 : 1.4 });
  }

  // 5. scene replacement / rewrite / removal ---------------------------------
  let sceneReplaced = false;
  {
    const descRe = '([^.!?,;]+?)(?=\\s+(?:and|then|but|also|while|so|make|add|remove|preserve|keep|rewrite|change)\\b|[,;.!?]|$)';
    const m1 = new RegExp(`\\breplace\\s+(?:the\\s+)?(?:(first|second|third|fourth|fifth|last|final|opening|closing|this|that|selected|\\d+(?:st|nd|rd|th)|one|two|three|four|five)\\s+)?(?:(scene|act)(?:\\s+(?:number\\s+)?)?(?:first|second|third|fourth|fifth|one|two|three|four|five|\\d+)?)?\\s*with\\s+(?:a|an|the)?\\s*${descRe}`).exec(low);
    const m2 = new RegExp(`\\b(?:change|turn|convert|swap|transform)\\s+(?:the\\s+)?(?:(first|second|third|fourth|fifth|last|final|opening|closing|this|that|selected|\\d+(?:st|nd|rd|th)|one|two|three|four|five)\\s+)?(?:scene|act)(?:\\s+(?:number\\s+)?)?(?:first|second|third|fourth|fifth|one|two|three|four|five|\\d+)?\\s+(?:in)?to\\s+(?:a|an|the)?\\s*${descRe}`).exec(low);
    const m = m1 ?? m2;
    if (m && /\b(scene|act)\b/.test(low) || (m1 && /\b(this|that|selected)\b/.test(m1[1] ?? ''))) {
      const ref = m1 ? (m1[1] ?? null) : (m2[1] ?? null);
      const desc = (m1 ? m1[3] : m2[2]).replace(/\s+scene$/, '').replace(/^scene\s+/, '').trim();
      if (desc) { add({ type: 'replace_scene', description: desc, ref: ref ?? null }); sceneReplaced = true; }
    }
  }

  // 6. rewrite ending ------------------------------------------------------------
  const rewriteEnding = /\b(rewrite|redo|change|replace|fix|improve|new|different|alter|rework|sad|happy|twist|punch(?:es|ed)? up)\b[^.!?]*\b(ending|finale|final scene|last scene|last line|last lines|closing scene)\b/.test(low)
    || /\b(happy|sad|twist|different|new|alternate|alternative)\s+ending\b/.test(low)
    || /\b(?:make|give)\b[^.!?]*\b(ending|finale)\b[^.!?]*\b(happier|sadder|funnier|scarier|twist|twisty|surprising|different|bittersweet|happy|sad|good|dramatic)\b/.test(low)
    || /\bpunch(?:es|ed)? up\b[^.!?]*\b(last line|final line|last lines)\b/.test(low);
  if (rewriteEnding && !(preserveEnding && !/\b(rewrite|change|new|different|alternate|alternative)\b/.test(low) && !negatedPreserve)) add({ type: 'rewrite_ending' });

  // 6b. scene rewrite / preserve / remove (explicit scene word, not the ending/final scene) ----
  if (/\b(rewrite|rework|revise|redo|polish|punch up)\b[^.!?]*\bscene\b/.test(low) && !rewriteEnding) {
    const ord = ordinalSceneIndex(low);
    if (!(ord && ord.kind === 'last')) add({ type: 'rewrite_scene' });
  }
  if (/\b(preserve|keep|leave|retain)\b[^.!?]*\bscene\b/.test(low) || /\b(don'?t|do not|never)\s+(change|touch|alter|modify|remove)\b[^.!?]*\bscene\b/.test(low)) {
    add({ type: 'preserve_scene' });
  }
  if (/\b(remove|delete|drop|cut|get rid of)\b[^.!?]*\bscene\b/.test(low) && !/\b(rewrite|rework|polish|improve|change|replace|turn|shorten|funnier)\b/.test(low)) {
    add({ type: 'remove_scene' });
  }

  // 7. characters ------------------------------------------------------------------
  let characterTouched = false;
  {
    const m = /\brename\s+(.+?)\s+to\s+(.+)$/.exec(lowRaw);
    if (m) { add({ type: 'rename_character', from: m[1].trim(), to: m[2].trim().replace(/[.!?]+$/, '').replace(/^["']|["']$/g, '').trim() }); characterTouched = true; }
    else {
      const m2 = /\b(?:change|call)\s+(.+?)(?:'s)?\s+name\s+to\s+(.+)$/.exec(lowRaw);
      if (m2) { add({ type: 'rename_character', from: m2[1].trim(), to: m2[2].trim().replace(/[.!?]+$/, '').replace(/^["']|["']$/g, '').trim() }); characterTouched = true; }
    }
  }
  if (!characterTouched) {
    const swapClause = raw.split(/[,;]|[.!?](?=\s|$)/)[0] || raw;
    const swap = /\b(?:swap|replace|recast|switch|change)\s+(?:the\s+)?(?:(first|second|third|fourth|fifth|last|1st|2nd|3rd|4th|5th)\s+)?(?:character|cast member|person)?\s*([A-Za-z][\w.'-]*)?\s+(?:for|with|into|as)\s+(?:a|an|the)?\s*([^,;.!?]+)/i.exec(swapClause)
      || /\b(?:swap|replace|recast|switch|change)\s+(?:the\s+)?(first|second|third|fourth|fifth|last|1st|2nd|3rd)\s+character\b(?:\s+(?:for|with|into|as)\s+(?:a|an|the)?\s*([^,;.!?]+))?/i.exec(raw);
    if (swap && !/\b(scene|act|ending|background|location)\b/.test(String(swap[0] || '').toLowerCase())) {
      const ordinal = (swap[1] || '').toLowerCase();
      const named = swap[2] && !/^(character|for|with|into|as|a|an|the)$/i.test(swap[2]) ? swap[2] : '';
      const target = named || ordinal || null;
      const description = String(swap[3] || swap[2] || named || raw).trim().replace(/^(?:a|an|the)\s+/i, '').slice(0, 200);
      add({ type: 'replace_character', target, ordinal: ordinal || null, description, name: description.split(/\s+/).slice(0, 3).join(' ') });
      characterTouched = true;
    }
  }
  if (!characterTouched && /\b(remove|delete|cut|drop|get rid of|write out)\b[^.!?]*\b(character|cast member|role)\b/.test(low)) {
    const m = /\b(?:remove|delete|cut|drop|get rid of|write out)\b[^.!?]*\b(?:character|cast member|role)\s*(?:named|called|,)?\s*([^.!?]*)/.exec(raw);
    const target = (m?.[1] ?? '').replace(/\bfrom the (show|cast|story|episode)\b.*$/i, '').trim();
    add({ type: 'remove_character', target: target || null });
    characterTouched = true;
  } else if (!characterTouched) {
    const m = /\b(remove|delete|cut|drop|get rid of|write out)\s+(?:the\s+)?([A-Za-z][\w.'-]*(?:\s+[A-Z][\w.'-]*)*)/.exec(raw);
    if (m && !intents.some(i => i.type === 'physical_beat')) {
      const target = m[2].trim();
      const tlow = lower(target);
      const reserved = /^(background|music|scene|sound|ending|finale|lighting|jingle|alarm|ambience|soundtrack|sfx|sound effects?|commercial|joke|line|part|section|last|first|second|third|plate|tray|cup|cake)\b/.test(tlow);
      if (!reserved) add({ type: 'remove_character', target });
    }
  }
  if (/\b(add|introduce|create|bring in|include)\b[^.!?]*\b(new character|character|cast member|new (guy|person|role|character|cast member))\b/.test(low)) {
    const m = /\b(?:named|called)\s+([A-Za-z][\w.'-]*(?:\s+[A-Za-z][\w.'-]*){0,2})/.exec(raw);
    const quoted = /[""]([^""]{1,48})[""]/.exec(raw);
    const name = (m?.[1] ?? quoted?.[1] ?? '').trim();
    add({ type: 'add_character', name: name || null, description: raw.trim().slice(0, 200) });
  }

  // 8. character traits / appearance / personality --------------------------------
  {
    const traitMatch = /\b(?:more|less|really|very|extra)\s+(intimidating|scary|menacing|threatening|confident|nervous|funny|funnier|serious|dramatic|sarcastic|friendly|kind|mean|cruel|mysterious|emotional|confused|excited|calm|angry|happy|sad|smart|clever|evil|sinister|charming|polite|rude|loud|quiet|energetic|arrogant|humble|brave|cowardly)\b/.exec(low);
    const lookMatch = /\b(?:make|have)\s+(.+?)\s+(look|sound|seem|appear|be)\s+(?:more\s+|less\s+|a bit\s+|slightly\s+|really\s+|very\s+)?([a-z][a-z '-]{2,40}?)(?:\s+and\s+|\s*[.!?]|$)/.exec(low);
    const outfit = /\b(?:wear|wearing|dressed in|put (?:him|her|them) in|give (?:him|her|them)|new outfit|costume|appearance|wardrobe)\b/.exec(low);
    const pronoun = /\b(him|her|them|this character|that character|selected character|the villain|the hero)\b/.test(low);
    const subject = lookMatch ? lookMatch[1].trim() : null;
    const lookIsCharacter = Boolean(lookMatch) && !/^(it|this|that|everything|things|the (show|episode|scene|story|video|film|whole thing|lighting|background|set|look|style|room|world))$/.test(subject);
    const traitAboutCameraOrRoom = /\b(camera movement|the room|lighting|the episode|the script)\b/.test(low)
      && !/\b(captain|villain|hero|character|him|her|them|narrator|waitress|waiter)\b/.test(low);
    if (!traitAboutCameraOrRoom && (traitMatch || lookIsCharacter || outfit)) {
      const trait = traitMatch?.[1] ?? (lookIsCharacter && ['look', 'seem', 'appear', 'be'].includes(lookMatch[2]) ? lookMatch[3].trim() : null)
        ?? (outfit ? (/\b(?:wear|wearing|dressed in|outfit|costume|wardrobe)\b[^.!?]*/.exec(low)?.[0] ?? 'new outfit').replace(/^(wear|wearing|dressed in|new outfit|outfit|costume|wardrobe)\s*/, '').trim() || 'new outfit' : null);
      if (trait) {
        const category = lookIsCharacter && lookMatch[2] === 'sound' ? 'personality' : (outfit && !traitMatch ? 'appearance' : (traitMatch && /\b(look|appearance|outfit|wear|dressed|scary|intimidating|menacing)\b/.test(low) ? 'appearance' : 'personality'));
        add({ type: 'character_trait', trait, category, pronoun, raw: raw.trim().slice(0, 200) });
      }
    }
  }

  // 9. tone / funnier ----------------------------------------------------------------
  if (/\b(funnier|more fun|more jokes?|more humor|more humour|more comedic|make (it|this|that) funny|comedy gold)\b/.test(low)
    || (/\bfunny\b/.test(low) && !intents.some(i => i.type === 'character_trait'))) {
    add({ type: 'funnier' });
  }
  if (!intents.some(i => i.type === 'funnier') && /\b(more (dramatic|serious|scary|suspenseful|emotional|tense)|darker|scarier|more intense)\b/.test(low)) {
    const tone = /scary|scarier/.test(low) ? 'scarier' : /serious/.test(low) ? 'serious' : /emotional|warmer/.test(low) ? 'warmer' : 'dramatic';
    add({ type: 'tone', tone });
  }

  // 10. timing / length ------------------------------------------------------------------
  {
    let factor = null, how = null;
    if (/\b(twice|two times|2x|double)\s+as\s+(fast|quick)\b|\bdouble (the )?speed\b|\bhalf (the )?(time|duration|length|runtime)\b/.test(low)) { factor = 0.5; how = 'twice as fast'; }
    else if (/\b(twice|two times|2x|double)\s+as\s+slow\b|\bhalf (the )?speed\b|\btwice as long\b/.test(low)) { factor = 2; how = 'twice as slow'; }
    else if (/\b(three times|3x|triple)\s+as\s+fast\b/.test(low)) { factor = 1 / 3; how = 'three times as fast'; }
    else if (/\b(three times|3x|triple)\s+as\s+slow\b|\bthree times as long\b/.test(low)) { factor = 3; how = 'three times as slow'; }
    else {
      const pct = /\b(\d{1,3})\s*%\s*(shorter|faster|longer|slower)\b/.exec(low);
      if (pct) { const p = Math.min(90, Number(pct[1])) / 100; factor = /short|fast/.test(pct[2]) ? 1 - p : 1 + p; how = `${pct[1]}% ${pct[2]}`; }
      else if (/\b(faster|speed (it|this|that|things)? ?up|quicker|pick up the pace|speed up)\b/.test(low) || /\bmake\b[^.!?]*\bshorter\b/.test(low)) { factor = 0.8; how = 'faster'; }
      else if (/\b(slower|slow (it|this|that|things)? ?down|slow down|take (its|your) time)\b/.test(low) || /\bmake\b[^.!?]*\blonger\b/.test(low)) { factor = 1.25; how = 'slower'; }
      else if (/\b(shorten|trim|cut down|condense|tighten|compress|crop)\b/.test(low)) { factor = 0.7; how = 'shorten'; }
      else if (/\b(lengthen|expand|stretch|extend|pad out)\b/.test(low)) { factor = 1.3; how = 'lengthen'; }
    }
    if (factor !== null) {
      const ord = ordinalSceneIndex(low);
      const section = /\b(this|that|selected)\s+(section|part|portion|bit|scene|stretch|segment)\b/.test(low) || /\bthis\b/.test(low);
      if (/\bshorten\b/.test(low) && (ord || /\bscene\b/.test(low))) add({ type: 'shorten_scene', factor, how, ref: ord, section });
      else add({ type: 'timing', factor, how, ref: ord, section });
    }
  }

  // 11. visuals: lighting / location / background / look ------------------------------
  {
    let lighting = null;
    if (/\b(night|nighttime|night-time|after dark|midnight)\b/.test(low) && /\b(set|make|light|lighting|lit|shoot|turn|at night|mood|episode|entire|whole)\b/.test(low)) lighting = 'night';
    else if (/\b(darker|make the room darker|dim the lights)\b/.test(low)) lighting = 'night';
    else if (/\b(dusk|sunset|evening|twilight|golden hour)\b/.test(low) && /\b(set|make|light|lighting|lit|shoot|turn|mood)\b/.test(low)) lighting = 'dusk';
    else if (/\b(daytime|daylight|bright daylight|set (it )?in the day|during the day)\b/.test(low) || /\b(brighter|brighten)\b/.test(low)) lighting = 'day';
    else if (/\b(night|nighttime|at night)\b/.test(low) && !/\bday\b/.test(low)) lighting = 'night';
    if (/\b(lighting|lit|light the scene|light this scene)\b/.test(low) && !lighting) {
      if (/\bnight\b/.test(low)) lighting = 'night'; else if (/\bdusk|evening|sunset\b/.test(low)) lighting = 'dusk'; else if (/\bday\b/.test(low)) lighting = 'day';
    }
    let location = null;
    const locM = /\b(?:change|move|set|switch|take|put|shoot)\b[^.!?]*\b(?:location|setting|place|scene)\b[^.!?]*\b(?:to|at|in)\s+(?:a|an|the)?\s*([a-z][a-z '-]{2,40}?)(?:\s+scene)?(?:[.!?,]|$)/.exec(low)
      ?? /\b(?:set|move|take)\s+(?:it|this|the (?:episode|show|story|scene))\s+(?:in|to|at)\s+(?:a|an|the)?\s*([a-z][a-z '-]{2,40}?)(?:[.!?,]|$)/.exec(low);
    if (locM && !/\b(?:motion|mood|style|tone|music|light|lighting)\b/.test(locM[1])) location = locM[1].trim();
    let background = null;
    const bgM = /(?:change|replace|swap|redo|update|new|different|switch)\b[^.!?]*\b(?:background|backdrop|scenery|skyline|set design)\b[^.!?]*\b(?:to|with|of|for|showing)\s+(?:a|an|the)?\s*([^.!?]+)/.exec(low)
      ?? /\b(?:background|backdrop|scenery)\s+(?:should be|to|with|is now)\s+(?:a|an|the)?\s*([^.!?]+)/.exec(low);
    if (bgM) background = bgM[1].trim().slice(0, 200);
    let artDirection = null;
    if (/\b(look|style|art direction|visual style|make it look|aesthetic|anime|noir|cartoon)\b/.test(low)) {
      for (const [re, id] of VISUAL_LOOKS) if (re.test(low)) { artDirection = id; break; }
    }
    if (lighting || location || background || artDirection) add({ type: 'visual', ...(lighting ? { lighting } : {}), ...(location ? { location } : {}), ...(background ? { background } : {}), ...(artDirection ? { artDirection } : {}) });
    else if (/\b(outdoor|outdoors|inside|indoors|rooftop|downtown|city|space|moon|underwater|forest|beach|classroom|library|restaurant|kitchen|office|courtroom)\b/.test(low) && /\b(set|move|change|replace|new|make|put|take|location|setting)\b/.test(low)) {
      const m = /\b(outdoor|outdoors|inside|indoors|rooftop|downtown|city|space|moon|underwater|forest|beach|classroom|library|restaurant|kitchen|office|courtroom)\b/.exec(low);
      add({ type: 'visual', location: m[1] });
    }
  }

  // 12. audience / genre -----------------------------------------------------------------
  if (/\b(kids?|children|family[- ]friendly|preschool|toddlers?|young audience|for (the )?family)\b/.test(low) && /\b(audience|for|make|aim|target|version|edition|friendly|kids?|children|family)\b/.test(low)) {
    add({ type: 'audience', audience: 'kids' });
  } else if (/\b(adults?|grown[- ]ups?|mature)\b[^.!?]*\b(audience|version|edition)\b/.test(low)) add({ type: 'audience', audience: 'adults' });
  else if (/\b(teens?|teenagers?)\b[^.!?]*\b(audience|version)\b/.test(low)) add({ type: 'audience', audience: 'teens' });
  {
    let genre = null;
    const g1 = /\b(?:genre|make it (?:a|an)|turn (?:it|this|that) into (?:a|an)|change (?:the )?genre to|switch (?:the )?genre to|as (?:a|an))\s+(?:a\s+|an\s+)?([a-z][a-z -]{2,20}?)(?:\s+(?:genre|movie|film|show|episode|story|series))?(?:[.!?,]|$)/.exec(low);
    const g2 = /\b(comedy|drama|mystery|sci-?fi|science fiction|horror|thriller|romance|documentary|fantasy|action|western|musical|satire|educational|news|talk show)\b/.exec(low);
    const cand = g1?.[1]?.trim() ?? null;
    if (cand) { for (const [w, g] of GENRE_WORDS) if (cand === w || cand.startsWith(w) || (w.length > 4 && cand.includes(w))) { genre = g; break; } }
    if (!genre && g2 && /\b(genre|make it|turn (it|this|that) into|change (it|the show|the episode|the story) to|switch to|more of a)\b/.test(low)) {
      for (const [w, g] of GENRE_WORDS) if (g2[1] === w) { genre = g; break; }
    }
    if (genre) add({ type: 'genre', genre });
  }

  // 13. commercial / PSA addition ---------------------------------------------------------
  if (/\b(commercial|advert(isement)?|ad spot|p\.?s\.?a\.?|public service announcement)\b/.test(low) && /\b(add|insert|include|make|do|create|with|need|plus|and a|open with|end with|finish with|close with)\b/.test(low)) {
    const kind = /p\.?s\.?a\.?|public service/.test(low) ? 'psa' : 'commercial';
    add({ type: 'add_commercial', kind, instruction: raw.trim().slice(0, 200) });
  }

  // 14. running joke ------------------------------------------------------------------------
  if (/\b(running (joke|gag)|running bit|callback|call back|recurring (joke|gag)|inside joke)\b/.test(low)) {
    const m = /\b(?:about|that|where|with)\s+(.+?)(?:[.!?]|$)/.exec(raw);
    add({ type: 'running_joke', text: (m?.[1] ?? raw).trim().slice(0, 200) });
  }

  // 15. general improve ------------------------------------------------------------------------
  if (/\b(improve|make (it|this|that|the (episode|script|show|story)) better|polish|punch up|elevate|enhance|fix (it|the script|the dialogue|the story)|sharpen|tighten (up )?the (script|writing|jokes))\b/.test(low)) {
    add({ type: 'improve', instruction: raw.trim().slice(0, 400) });
  }

  const constraints = { preserveEnding: intents.some(i => i.type === 'preserve_ending') };
  const primaryIntent = intents.find(i => i.type !== 'preserve_ending') ?? intents[0] ?? null;
  return {
    revision: intents.length > 0,
    primary: primaryIntent?.type ?? null,
    intents,
    constraints,
    confidence: intents.length ? (primaryIntent?.type === 'improve' ? 0.6 : 0.85) : 0,
    text: raw,
  };
}

// ---------------------------------------------------------------------------
// Plan normalization (strict; throws on invalid plans)
// ---------------------------------------------------------------------------

const fail = message => { throw new Error(`Revision plan: ${message}`); };

function clampText(value, max) {
  const s = String(value ?? '');
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const boundary = cut.replace(/\s+\S*$/, '').trim();
  return (boundary.length >= Math.min(12, Math.max(1, max - 8)) ? boundary : cut).trim();
}

function textField(value, name, { required = false, max = 240, clamp = true } = {}) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} is required`);
    return undefined;
  }
  if (typeof value !== 'string') fail(`${name} must be a string`);
  let s = value.trim().replace(/[ \t]+/g, ' ');
  if (!s) { if (required) fail(`${name} must not be empty`); return undefined; }
  if (s.length > max) {
    if (!clamp) fail(`${name} exceeds ${max} characters`);
    s = clampText(s, max);
    if (!s && required) fail(`${name} must not be empty`);
  }
  return s || undefined;
}

function checkKeys(obj, allowed, label) {
  // Model revision operations often echo harmless extras such as sceneIndex.
  // Drop those instead of rejecting an otherwise valid plan.
  if (/^operations\[[^\]]+\]$/.test(String(label))) {
    for (const key of Object.keys(obj)) if (!allowed.includes(key)) delete obj[key];
    return;
  }
  for (const key of Object.keys(obj)) if (!allowed.includes(key)) fail(`unknown field "${key}" in ${label}`);
}

function stripUnknown(obj, allowed) {
  if (!isObj(obj)) return obj;
  const out = { ...obj };
  for (const key of Object.keys(out)) if (!allowed.includes(key)) delete out[key];
  return out;
}

const REPLACE_ALIASES = ['name', 'newName', 'role', 'archetype', 'description', 'character', 'rig', 'appearance', 'personality', 'instruction'];

function boolField(value, name) {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') fail(`${name} must be a boolean`);
  return value;
}

function intField(value, name, { min = 0, max = 100000 } = {}) {
  if (value === undefined) return undefined;
  if (!Number.isInteger(value) || value < min || value > max) fail(`${name} must be an integer ${min}–${max}`);
  return value;
}

function numField(value, name, min, max, { required = false } = {}) {
  if (value === undefined || value === null) { if (required) fail(`${name} is required`); return undefined; }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) fail(`${name} must be a number ${min}–${max}`);
  return value;
}

function resolveSceneId(key, scenes, label) {
  if (key === undefined || key === null) fail(`${label} is required`);
  if (Number.isInteger(key)) {
    if (key < 0 || key >= scenes.length) fail(`${label} index ${key} is out of range`);
    return scenes[key].id;
  }
  if (typeof key === 'string' && scenes.some(s => s.id === key)) return key;
  fail(`${label} "${key}" does not name an existing scene`);
}

function resolveSceneRef(op, scenes, label) {
  if (op.sceneId !== undefined && op.sceneId !== null) return resolveSceneId(op.sceneId, scenes, `${label}.sceneId`);
  if (op.sceneIndex !== undefined && op.sceneIndex !== null) return resolveSceneId(op.sceneIndex, scenes, `${label}.sceneIndex`);
  fail(`${label} requires sceneId or sceneIndex`);
}

function resolveCharacterId(key, project, label) {
  if (key === undefined || key === null) fail(`${label} is required`);
  const chars = charactersOf(project);
  if (Number.isInteger(key)) {
    if (key < 0 || key >= chars.length) fail(`${label} index ${key} is out of range`);
    return chars[key].id;
  }
  if (typeof key !== 'string') fail(`${label} must be a string or integer`);
  const hit = chars.find(c => c.id === key) ?? chars.find(c => lower(c.name) === lower(key));
  if (!hit) fail(`${label} "${key}" does not match a character`);
  return hit.id;
}

function normalizeSpeaker(raw, project, label) {
  const chars = charactersOf(project);
  const key = raw.characterId ?? raw.speaker ?? raw.character;
  if (key === undefined || key === null) fail(`${label} requires speaker or characterId`);
  if (chars.length) return resolveCharacterId(key, project, `${label}.speaker`);
  if (typeof key === 'string' && key.trim() && key.length <= 48) return key.trim();
  fail(`${label}.speaker must be a non-empty name`);
}

function normalizeLine(raw, project, label) {
  if (!isObj(raw)) fail(`${label} must be an object`);
  checkKeys(raw, ['speaker', 'characterId', 'character', 'text', 'duration', 'action', 'emotion', 'silent'], label);
  const speakerKey = normalizeSpeaker(raw, project, label);
  const text = raw.silent === true && raw.text === '' ? '' : textField(raw.text, `${label}.text`, { required: !raw.silent, max: REVISION_LIMITS.lineText });
  if (raw.duration !== undefined && (typeof raw.duration !== 'number' || !Number.isFinite(raw.duration))) fail(`${label}.duration must be a number 1–30`);
  const duration = raw.duration === undefined ? undefined : clamp(round1(raw.duration), 1, 30);
  const action = textField(raw.action, `${label}.action`, { max: 80 });
  const emotion = textField(raw.emotion, `${label}.emotion`, { max: 40 });
  if (raw.silent !== undefined && typeof raw.silent !== 'boolean') fail(`${label}.silent must be a boolean`);
  const out = { characterId: speakerKey, speaker: speakerKey, text: text ?? '', ...(duration !== undefined ? { duration } : {}), ...(action ? { action } : {}), ...(emotion ? { emotion } : {}), ...(raw.silent === true ? { silent: true } : {}) };
  // Prefer the character's display name for speaker when it resolves to a known character.
  const ch = charactersOf(project).find(c => c.id === speakerKey);
  if (ch) out.speaker = ch.name;
  return out;
}

function normalizeLines(raw, project, label) {
  if (raw === undefined || raw === null) return undefined;
  if (!Array.isArray(raw)) fail(`${label} must be an array`);
  if (raw.length > REVISION_LIMITS.lines) fail(`${label} exceeds ${REVISION_LIMITS.lines} lines`);
  return raw.map((line, i) => normalizeLine(line, project, `${label}[${i}]`));
}

function normalizeIdList(raw, name, resolve, label) {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length > REVISION_LIMITS.listedIds) fail(`${label}.${name} must be an array of at most ${REVISION_LIMITS.listedIds} ids`);
  return unique(raw.map((v, i) => resolve(v, `${label}.${name}[${i}]`)));
}

function validLocation(value, label) {
  if (typeof value !== 'string') fail(`${label} must be a string`);
  if (locations.includes(value)) return value;
  const mapped = mapLocation(value, null);
  if (mapped) return mapped;
  return fail(`${label} "${value}" is not a supported location (${locations.join(', ')})`);
}

function validArtDirection(value, label) {
  if (typeof value !== 'string') fail(`${label} must be a string`);
  if (value === 'default' || artDirectionIds.includes(value)) return value;
  fail(`${label} "${value}" is not a supported art direction`);
}

function validRecipe(value, label, { optional = true } = {}) {
  if (value === undefined || value === null) { if (optional) return undefined; fail(`${label} is required`); }
  if (typeof value !== 'string' || !value.trim()) fail(`${label} must be a non-empty recipe id`);
  try { getRecipe(value); } catch { fail(`${label} "${value}" is not a known sound recipe`); }
  return value;
}

export function normalizeSelection(rawSelection, project) {
  if (rawSelection === undefined || rawSelection === null) return undefined;
  if (!isObj(rawSelection)) fail('selection must be an object');
  const allowed = ['kind', 'id', 'characterId', 'sceneId', 'sceneIndex', 'lineRange', 'range', 'start', 'end', 'text'];
  checkKeys(rawSelection, allowed, 'selection');
  const out = {};
  if (rawSelection.kind !== undefined) {
    if (!SELECTION_KINDS.includes(rawSelection.kind)) fail(`selection.kind must be one of ${SELECTION_KINDS.join(', ')}`);
    out.kind = rawSelection.kind;
  }
  if (rawSelection.characterId !== undefined) out.characterId = resolveCharacterId(rawSelection.characterId, project, 'selection.characterId');
  if (rawSelection.sceneId !== undefined) out.sceneId = resolveSceneRef({ sceneId: rawSelection.sceneId }, scenesOf(project), 'selection');
  if (rawSelection.sceneIndex !== undefined) out.sceneId = resolveSceneRef({ sceneIndex: rawSelection.sceneIndex }, scenesOf(project), 'selection');
  if (rawSelection.kind === 'character' && rawSelection.id !== undefined && out.characterId === undefined) out.characterId = resolveCharacterId(rawSelection.id, project, 'selection.id');
  if (rawSelection.kind === 'scene' && rawSelection.id !== undefined && out.sceneId === undefined) out.sceneId = resolveSceneRef({ sceneId: rawSelection.id }, scenesOf(project), 'selection');
  const range = rawSelection.lineRange ?? rawSelection.range;
  if (range !== undefined) {
    if (!isObj(range)) fail('selection.lineRange must be an object');
    checkKeys(range, ['start', 'end', 'sceneId', 'sceneIndex'], 'selection.lineRange');
    const start = intField(range.start, 'selection.lineRange.start', { min: 0, max: 499 });
    const end = intField(range.end, 'selection.lineRange.end', { min: 0, max: 499 });
    if (start === undefined || end === undefined) fail('selection.lineRange requires integer start and end');
    if (end < start) fail('selection.lineRange.end must be >= start');
    const lr = { start, end };
    if (range.sceneId !== undefined) lr.sceneId = resolveSceneRef({ sceneId: range.sceneId }, scenesOf(project), 'selection.lineRange');
    if (range.sceneIndex !== undefined) lr.sceneId = resolveSceneRef({ sceneIndex: range.sceneIndex }, scenesOf(project), 'selection.lineRange');
    out.lineRange = lr;
  }
  if (rawSelection.start !== undefined) out.start = numField(rawSelection.start, 'selection.start', 0, 15000);
  if (rawSelection.end !== undefined) out.end = numField(rawSelection.end, 'selection.end', 0, 15000);
  if (rawSelection.text !== undefined) out.text = textField(rawSelection.text, 'selection.text', { max: 240 });
  return out;
}

function normalizeCharacterFields(raw, label, { requireName = false } = {}) {
  if (!isObj(raw)) fail(`${label} must be an object`);
  const src = { ...raw };
  if (src.name === undefined && typeof src.newName === 'string') src.name = src.newName;
  if (src.role === undefined && typeof src.archetype === 'string') src.role = src.archetype;
  const known = stripUnknown(src, ['name', 'newName', 'role', 'archetype', 'description', 'personality', 'appearance', 'rig', 'emotion']);
  checkKeys(known, ['name', 'newName', 'role', 'archetype', 'description', 'personality', 'appearance', 'rig', 'emotion'], label);
  const out = {};
  out.name = textField(known.name, `${label}.name`, { required: requireName, max: 48 });
  raw = known;
  out.role = textField(raw.role, `${label}.role`, { max: 60 });
  out.description = textField(raw.description, `${label}.description`, { max: REVISION_LIMITS.description });
  out.personality = textField(raw.personality, `${label}.personality`, { max: REVISION_LIMITS.description });
  out.appearance = textField(raw.appearance, `${label}.appearance`, { max: REVISION_LIMITS.description });
  if (raw.rig !== undefined && raw.rig !== null) {
    if (typeof raw.rig !== 'string') fail(`${label}.rig must be a string or null`);
    out.rig = clampText(raw.rig.trim(), 80);
  }
  if (raw.emotion !== undefined) {
    if (!emotions.includes(raw.emotion)) fail(`${label}.emotion must be one of ${emotions.join(', ')}`);
    out.emotion = raw.emotion;
  }
  return out;
}

function normalizeOp(raw, project, index) {
  const label = `operations[${index}]`;
  if (!isObj(raw)) fail(`${label} must be an object`);
  const op = raw.op;
  if (typeof op !== 'string' || !SUPPORTED_OPS.includes(op)) fail(`${label}.op "${op}" is not supported`);
  const scenes = scenesOf(project);
  const chars = charactersOf(project);
  raw = { ...raw };
  // Models often echo extra identity fields on an operation. Map the useful
  // ones onto the contract and drop the rest instead of rejecting the plan.
  if (op === 'character.replace' || op === 'character.update' || op === 'character.add') {
    const mapped = { ...raw };
    const nested = isObj(mapped.character) ? { ...mapped.character } : {};
    if (mapped.name === undefined && typeof mapped.newName === 'string') mapped.name = mapped.newName;
    if (mapped.role === undefined && typeof mapped.archetype === 'string') mapped.role = mapped.archetype;
    for (const key of ['name', 'newName', 'role', 'archetype', 'description', 'appearance', 'personality', 'rig']) {
      if (mapped[key] !== undefined && nested[key] === undefined) nested[key] = mapped[key];
    }
    if (op === 'character.replace') {
      const existing = chars.find(c => c.id === mapped.characterId) ?? chars.find(c => lower(c.name) === lower(mapped.characterId));
      if (!nested.name && existing?.name) nested.name = existing.name;
      if (!nested.role && nested.archetype) nested.role = nested.archetype;
      if (!nested.description && (nested.role || nested.archetype || nested.name)) nested.description = nested.role || nested.archetype || nested.name;
      mapped.character = nested;
    } else if (op === 'character.add' && Object.keys(nested).length) {
      mapped.character = nested;
    }
    raw = mapped;
  }
  raw = stripUnknown(raw, [
    'op', 'sceneId', 'sceneIndex', 'title', 'description', 'location', 'lighting', 'lines', 'instruction', 'scaffold',
    'afterSceneId', 'position', 'kind', 'toIndex', 'characterId', 'name', 'newName', 'role', 'archetype', 'reassignTo',
    'character', 'appearance', 'personality', 'emotion', 'acting', 'rig', 'tone', 'genre', 'audience', 'background',
    'artDirection', 'era', 'palette', 'target', 'action', 'recipe', 'gain', 'factor', 'lineRange', 'mode', 'text',
    'ending', 'scenes', 'characters', 'cueType', 'type', 'cue', 'detail', 'kicker', 'variant', 'style', 'size', 'hold', 'icon', 'items', 'percent', 'celsius', 'scoreA', 'scoreB', 'at', 'duration',
  ]);

  switch (op) {
    case 'scene.replace':
    case 'scene.rewrite': {
      checkKeys(raw, op === 'scene.replace'
        ? ['op', 'sceneId', 'sceneIndex', 'title', 'description', 'location', 'lighting', 'lines', 'instruction', 'scaffold']
        : ['op', 'sceneId', 'sceneIndex', 'lines', 'instruction'], label);
      const sceneId = resolveSceneRef(raw, scenes, label);
      const out = { op, sceneId };
      if (op === 'scene.replace') {
        out.title = textField(raw.title, `${label}.title`, { max: 60 });
        out.description = textField(raw.description, `${label}.description`, { max: REVISION_LIMITS.description });
        if (raw.location !== undefined) out.location = validLocation(raw.location, `${label}.location`);
        if (raw.lighting !== undefined) { if (!LIGHTING.includes(raw.lighting)) fail(`${label}.lighting must be one of ${LIGHTING.join(', ')}`); out.lighting = raw.lighting; }
        out.scaffold = boolField(raw.scaffold, `${label}.scaffold`);
      }
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      const lines = normalizeLines(raw.lines, project, `${label}.lines`);
      if (lines) out.lines = lines;
      if (!out.lines && !out.instruction && !out.description) fail(`${label} requires lines, instruction or description`);
      return cleanUndefined(out);
    }
    case 'scene.remove':
      checkKeys(raw, ['op', 'sceneId', 'sceneIndex'], label);
      return { op, sceneId: resolveSceneRef(raw, scenes, label) };
    case 'scene.add': {
      checkKeys(raw, ['op', 'title', 'location', 'lighting', 'kind', 'instruction', 'description', 'lines', 'afterSceneId', 'position', 'scaffold'], label);
      const out = { op, title: textField(raw.title, `${label}.title`, { max: 60 }) ?? (raw.kind === 'psa' ? 'Public Service Announcement' : raw.kind === 'commercial' ? 'Commercial' : 'New Scene') };
      if (raw.position !== undefined) { if (!['start', 'end'].includes(raw.position)) fail(`${label}.position must be start or end`); out.position = raw.position; }
      out.location = raw.location !== undefined ? validLocation(raw.location, `${label}.location`) : 'studio';
      if (raw.lighting !== undefined) { if (!LIGHTING.includes(raw.lighting)) fail(`${label}.lighting must be one of ${LIGHTING.join(', ')}`); out.lighting = raw.lighting; }
      if (raw.kind !== undefined) { if (!['standard', 'commercial', 'psa'].includes(raw.kind)) fail(`${label}.kind must be standard, commercial or psa`); out.kind = raw.kind; }
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      out.description = textField(raw.description, `${label}.description`, { max: REVISION_LIMITS.description });
      out.scaffold = boolField(raw.scaffold, `${label}.scaffold`);
      if (raw.afterSceneId !== undefined && raw.afterSceneId !== null) out.afterSceneId = resolveSceneId(raw.afterSceneId, scenes, `${label}.afterSceneId`);
      const lines = normalizeLines(raw.lines, project, `${label}.lines`);
      if (lines) out.lines = lines;
      return cleanUndefined(out);
    }
    case 'scene.move':
      checkKeys(raw, ['op', 'sceneId', 'sceneIndex', 'toIndex'], label);
      return { op, sceneId: resolveSceneRef(raw, scenes, label), toIndex: intField(raw.toIndex, `${label}.toIndex`, { min: 0, max: Math.max(0, scenes.length - 1), }) ?? fail(`${label}.toIndex is required`) };
    case 'ending.rewrite': {
      checkKeys(raw, ['op', 'lines', 'instruction'], label);
      const out = { op };
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      const lines = normalizeLines(raw.lines, project, `${label}.lines`);
      if (lines) out.lines = lines;
      if (!out.lines && !out.instruction) fail(`${label} requires lines or instruction`);
      return out;
    }
    case 'character.rename':
      checkKeys(raw, ['op', 'characterId', 'name'], label);
      return { op, characterId: resolveCharacterId(raw.characterId, project, `${label}.characterId`), name: textField(raw.name, `${label}.name`, { required: true, max: 48 }) };
    case 'character.remove': {
      checkKeys(raw, ['op', 'characterId', 'reassignTo'], label);
      const characterId = resolveCharacterId(raw.characterId, project, `${label}.characterId`);
      const out = { op, characterId };
      if (raw.reassignTo !== undefined) {
        out.reassignTo = resolveCharacterId(raw.reassignTo, project, `${label}.reassignTo`);
        if (out.reassignTo === characterId) fail(`${label}.reassignTo must name another character`);
      }
      if (chars.length <= 1 && !out.reassignTo) fail('cannot remove the only character');
      return out;
    }
    case 'character.add': {
      checkKeys(raw, ['op', 'character', 'name', 'role', 'description', 'personality', 'appearance', 'rig'], label);
      const src = raw.character !== undefined ? { ...raw.character, ...(raw.name !== undefined ? { name: raw.name } : {}) } : raw;
      const fields = normalizeCharacterFields(src, raw.character !== undefined ? `${label}.character` : label, { requireName: true });
      return { op, character: fields };
    }
    case 'character.update': {
      checkKeys(raw, ['op', 'characterId', 'name', 'role', 'appearance', 'personality', 'description', 'emotion', 'acting', 'rig'], label);
      const characterId = resolveCharacterId(raw.characterId, project, `${label}.characterId`);
      const out = { op, characterId };
      out.name = textField(raw.name, `${label}.name`, { max: 48 });
      out.role = textField(raw.role, `${label}.role`, { max: 60 });
      out.appearance = textField(raw.appearance, `${label}.appearance`, { max: REVISION_LIMITS.description });
      out.personality = textField(raw.personality, `${label}.personality`, { max: REVISION_LIMITS.description });
      out.description = textField(raw.description, `${label}.description`, { max: REVISION_LIMITS.description });
      if (raw.emotion !== undefined) { if (!emotions.includes(raw.emotion)) fail(`${label}.emotion must be one of ${emotions.join(', ')}`); out.emotion = raw.emotion; }
      if (raw.acting !== undefined) { if (!actingPresets.includes(raw.acting) || raw.acting === 'auto') fail(`${label}.acting must be one of ${actingPresets.filter(a => a !== 'auto').join(', ')}`); out.acting = raw.acting; }
      if (raw.rig !== undefined && raw.rig !== null) { if (typeof raw.rig !== 'string') fail(`${label}.rig must be a string`); out.rig = clampText(raw.rig.trim(), 80); }
      const clean = cleanUndefined(out);
      if (Object.keys(clean).length <= 2) fail(`${label} must change at least one character field`);
      return clean;
    }
    case 'character.replace': {
      raw = stripUnknown(raw, ['op', 'characterId', 'character', ...REPLACE_ALIASES]);
      const characterId = resolveCharacterId(raw.characterId, project, `${label}.characterId`);
      const fields = normalizeCharacterFields(raw.character, `${label}.character`, { requireName: true });
      return { op, characterId, character: fields };
    }
    case 'tone': {
      checkKeys(raw, ['op', 'tone', 'sceneId', 'sceneIndex', 'instruction'], label);
      if (!TONES.includes(raw.tone)) fail(`${label}.tone must be one of ${TONES.join(', ')}`);
      const out = { op, tone: raw.tone };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      return cleanUndefined(out);
    }
    case 'genre':
      checkKeys(raw, ['op', 'genre'], label);
      if (typeof raw.genre !== 'string') fail(`${label}.genre must be a string`);
      if (!GENRES.includes(raw.genre)) fail(`${label}.genre must be one of ${GENRES.join(', ')}`);
      return { op, genre: raw.genre };
    case 'audience':
      checkKeys(raw, ['op', 'audience'], label);
      if (!AUDIENCES.includes(raw.audience)) fail(`${label}.audience must be one of ${AUDIENCES.join(', ')}`);
      return { op, audience: raw.audience };
    case 'visual': {
      checkKeys(raw, ['op', 'sceneId', 'sceneIndex', 'background', 'location', 'lighting', 'artDirection', 'era', 'palette', 'description'], label);
      const out = { op };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      out.background = textField(raw.background, `${label}.background`, { max: REVISION_LIMITS.description });
      if (raw.location !== undefined) out.location = validLocation(raw.location, `${label}.location`);
      if (raw.lighting !== undefined) { if (!LIGHTING.includes(raw.lighting)) fail(`${label}.lighting must be one of ${LIGHTING.join(', ')}`); out.lighting = raw.lighting; }
      if (raw.artDirection !== undefined) out.artDirection = validArtDirection(raw.artDirection, `${label}.artDirection`);
      out.era = textField(raw.era, `${label}.era`, { max: 60 });
      out.palette = textField(raw.palette, `${label}.palette`, { max: 120 });
      out.description = textField(raw.description, `${label}.description`, { max: REVISION_LIMITS.description });
      const clean = cleanUndefined(out);
      if (Object.keys(clean).length <= 1) fail(`${label} must change at least one visual field`);
      return clean;
    }
    case 'sound': {
      checkKeys(raw, ['op', 'target', 'action', 'recipe', 'gain', 'sceneId', 'sceneIndex', 'label', 'instruction'], label);
      if (!SOUND_TARGETS.includes(raw.target)) fail(`${label}.target must be one of ${SOUND_TARGETS.join(', ')}`);
      if (!SOUND_ACTIONS.includes(raw.action)) fail(`${label}.action must be one of ${SOUND_ACTIONS.join(', ')}`);
      if (raw.target === 'voice' && raw.action !== 'remove') fail(`${label}: voice cues cannot be added (voice synthesis is disabled)`);
      if (raw.action === 'adjust' && raw.target === 'voice') fail(`${label}: voice cues cannot be adjusted`);
      const out = { op, target: raw.target, action: raw.action };
      if (raw.recipe !== undefined) out.recipe = validRecipe(raw.recipe, `${label}.recipe`);
      else if (raw.action === 'add') {
        const fallback = { music: 'music_warm_pad', jingle: 'commercial_jingle_sting', alarm: 'oven_timer_beep', sfx: 'impact_thud', ambience: 'amb_studio_room' }[raw.target];
        if (fallback) out.recipe = fallback;
        else if (raw.target === 'all') fail(`${label}: action "add" needs a concrete target and recipe`);
      }
      if (raw.gain !== undefined) {
        if (raw.action === 'adjust') out.gain = numField(raw.gain, `${label}.gain`, 0.05, 4, { required: true });
        else if (raw.action === 'add') out.gain = undefined; // dB is derived
        else fail(`${label}.gain is only valid with action "adjust"`);
      }
      if (raw.action === 'adjust' && out.gain === undefined) fail(`${label}.gain is required for action "adjust"`);
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      out.label = textField(raw.label, `${label}.label`, { max: 80 });
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      return cleanUndefined(out);
    }
    case 'graphics': {
      const cue = isObj(raw.cue) ? raw.cue : {};
      const known = graphicsCatalog();
      const cueType = [raw.cueType, cue.type, raw.type, raw.target].find(v => typeof v === 'string' && v.trim())?.trim().toLowerCase().replace(/[\s_]+/g, '-');
      if (!cueType || (cueType !== 'all' && !known[cueType] && !['title-card', 'breaking', 'chapter', 'alert', 'quote', 'fact', 'stat', 'list', 'poll', 'leaderboard', 'versus', 'message', 'call-in', 'now-playing', 'rating', 'stinger'].includes(cueType))) fail(`${label}.cueType must be one of ${Object.keys(known).join(', ')} or all`);
      if (!GRAPHICS_ACTIONS.includes(raw.action)) fail(`${label}.action must be one of ${GRAPHICS_ACTIONS.join(', ')}`);
      if (cueType === 'all' && raw.action === 'add') fail(`${label}: name one graphic to add`);
      const out = { op, action: raw.action, cueType };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      const from = { ...cue, ...Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined)) };
      for (const [key, max] of [['title', 120], ['detail', 120], ['kicker', 24], ['variant', 40], ['style', 40], ['icon', 40]]) if (typeof from[key] === 'string' && from[key].trim()) out[key] = textField(from[key], `${label}.${key}`, { max });
      if (['bigger', 'smaller'].includes(from.size)) out.size = from.size;
      if (['longer', 'shorter'].includes(from.hold)) out.hold = from.hold;
      if (Array.isArray(from.items)) out.items = from.items.filter(i => isObj(i) && typeof i.label === 'string' && i.label.trim()).slice(0, 6).map(i => ({ label: i.label.trim().slice(0, 32), ...(Number.isFinite(i.value) ? { value: i.value } : {}), ...(typeof i.detail === 'string' && i.detail.trim() ? { detail: i.detail.trim().slice(0, 40) } : {}) }));
      for (const key of ['percent', 'celsius', 'scoreA', 'scoreB']) if (Number.isInteger(from[key])) out[key] = from[key];
      for (const key of ['at', 'duration']) if (Number.isFinite(from[key]) && from[key] >= 0) out[key] = from[key];
      if (out.items && !out.items.length) delete out.items;
      if (out.action === 'update' && !['title', 'detail', 'variant', 'style', 'size', 'hold'].some(k => out[k] !== undefined)) fail(`${label} must say what to change about the ${cueType}`);
      return cleanUndefined(out);
    }
    case 'timing': {
      checkKeys(raw, ['op', 'factor', 'sceneId', 'sceneIndex', 'lineRange', 'instruction'], label);
      const factor = numField(raw.factor, `${label}.factor`, REVISION_LIMITS.timingFactor[0], REVISION_LIMITS.timingFactor[1], { required: true });
      const out = { op, factor };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      if (raw.lineRange !== undefined) {
        if (!isObj(raw.lineRange)) fail(`${label}.lineRange must be an object`);
        checkKeys(raw.lineRange, ['start', 'end', 'sceneId', 'sceneIndex'], `${label}.lineRange`);
        const start = intField(raw.lineRange.start, `${label}.lineRange.start`, { min: 0, max: 499 });
        const end = intField(raw.lineRange.end, `${label}.lineRange.end`, { min: 0, max: 499 });
        if (start === undefined || end === undefined) fail(`${label}.lineRange requires integer start and end`);
        if (end < start) fail(`${label}.lineRange.end must be >= start`);
        out.lineRange = { start, end };
        if (raw.lineRange.sceneId !== undefined || raw.lineRange.sceneIndex !== undefined) out.lineRange.sceneId = resolveSceneRef(raw.lineRange, scenes, `${label}.lineRange`);
      }
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      return cleanUndefined(out);
    }
    case 'animation': {
      checkKeys(raw, ['op', 'mode', 'sceneId', 'sceneIndex', 'instruction'], label);
      if (!ANIMATION_MODES.includes(raw.mode)) fail(`${label}.mode must be one of ${ANIMATION_MODES.join(', ')}`);
      const out = { op, mode: raw.mode };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      out.instruction = textField(raw.instruction, `${label}.instruction`, { max: REVISION_LIMITS.instruction });
      return cleanUndefined(out);
    }
    case 'preserve': {
      checkKeys(raw, ['op', 'ending', 'scenes', 'characters'], label);
      const out = { op };
      out.ending = boolField(raw.ending, `${label}.ending`);
      if (raw.scenes !== undefined) out.scenes = normalizeIdList(raw.scenes, 'scenes', (v, l) => resolveSceneId(v, scenes, l), label);
      if (raw.characters !== undefined) out.characters = normalizeIdList(raw.characters, 'characters', (v, l) => resolveCharacterId(v, project, l), label);
      const clean = cleanUndefined(out);
      if (Object.keys(clean).length <= 1) fail(`${label} must preserve ending, scenes or characters`);
      return clean;
    }
    case 'running_joke': {
      checkKeys(raw, ['op', 'text', 'sceneId', 'sceneIndex', 'characterId'], label);
      const out = { op, text: textField(raw.text, `${label}.text`, { required: true, max: 240 }) };
      if (raw.sceneId !== undefined || raw.sceneIndex !== undefined) out.sceneId = resolveSceneRef(raw, scenes, label);
      if (raw.characterId !== undefined) out.characterId = resolveCharacterId(raw.characterId, project, `${label}.characterId`);
      return out;
    }
    case 'improve':
      checkKeys(raw, ['op', 'instruction'], label);
      return { op, instruction: textField(raw.instruction, `${label}.instruction`, { required: true, max: REVISION_LIMITS.instruction }) };
    case 'undo':
      checkKeys(raw, ['op'], label);
      return { op };
    default:
      return fail(`${label}.op "${op}" is not supported`);
  }
}

function cleanUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out;
}

export function normalizeRevisionPlan(rawPlan, project = {}) {
  if (!isObj(rawPlan)) fail('plan must be an object');
  rawPlan = stripUnknown(rawPlan, ['version', 'summary', 'intent', 'operations', 'preserve', 'selection', 'reply', 'action']);
  checkKeys(rawPlan, ['version', 'summary', 'intent', 'operations', 'preserve', 'selection', 'reply', 'action'], 'plan');
  if (rawPlan.version !== undefined && rawPlan.version !== 1) fail('version must be 1');
  if (!Array.isArray(rawPlan.operations)) fail('operations must be an array');
  if (!rawPlan.operations.length) fail('operations must contain at least one operation');
  if (rawPlan.operations.length > REVISION_LIMITS.operations) fail(`operations exceeds ${REVISION_LIMITS.operations} operations`);
  const out = {
    version: 1,
    summary: textField(rawPlan.summary, 'summary', { max: REVISION_LIMITS.summary }) ?? '',
    intent: textField(rawPlan.intent, 'intent', { max: REVISION_LIMITS.intent, clamp: true }) ?? '',
    operations: rawPlan.operations.map((op, i) => normalizeOp(op, project, i)),
  };
  if (rawPlan.preserve !== undefined) {
    if (!isObj(rawPlan.preserve)) fail('preserve must be an object');
    checkKeys(rawPlan.preserve, ['ending', 'scenes', 'characters'], 'preserve');
    const p = normalizeOp({ ...rawPlan.preserve, op: 'preserve' }, project, 'preserve');
    delete p.op;
    if (!Object.keys(p).length) fail('preserve must name ending, scenes or characters');
    out.preserve = p;
  }
  // Hoist explicit `preserve` operations into plan.preserve as well, so callers can
  // read a single merged constraint object; the operations remain for ordering.
  for (const op of out.operations) {
    if (op.op !== 'preserve') continue;
    const merged = { ...(out.preserve ?? {}) };
    if (op.ending) merged.ending = true;
    for (const key of ['scenes', 'characters']) if (op[key]) merged[key] = unique([...(merged[key] ?? []), ...op[key]]);
    out.preserve = merged;
  }
  if (rawPlan.selection !== undefined) {
    const sel = normalizeSelection(rawPlan.selection, project);
    if (sel) out.selection = sel;
  }
  if (rawPlan.reply !== undefined) out.reply = textField(rawPlan.reply, 'reply', { max: REVISION_LIMITS.reply });
  if (rawPlan.action !== undefined) {
    if (rawPlan.action !== 'undo') fail('action must be "undo" when present');
    if (!out.operations.every(o => o.op === 'undo')) fail('action "undo" requires only undo operations');
    out.action = 'undo';
  }
  return out;
}

// ---------------------------------------------------------------------------
// Deterministic planner (offline / mock path)
// ---------------------------------------------------------------------------

function traitToCharacterOp(character, intent, text) {
  const trait = lower(intent.trait);
  const op = { op: 'character.update', characterId: character.id };
  const adjective = trait.replace(/^(more|less|really|very|extra|a bit|slightly)\s+/, '').replace(/[.!?,].*$/, '').trim() || trait;
  const looks = /look|wear|wearing|outfit|costume|appearance|dress|hair|older|younger|taller|shorter|confused|tired/.test(text.toLowerCase()) || intent.category === 'appearance';
  const feels = /personality|attitude|nicer|meaner|bolder|shyer|serious|funnier|smarter|friendlier|kind|rude|polite|confident|nervous|sarcastic/.test(text.toLowerCase());
  // Keep only the clause describing this character/trait so unrelated
  // instructions in a multi-part request are not appended to the appearance.
  const fullRaw = String(intent.raw ?? trait);
  const clauses = fullRaw.split(/[,;.]|\s+and\s+(?=(?:make|have|remove|add|replace|keep|preserve|change|rewrite)\b)/i).map(s => s.trim()).filter(Boolean);
  const chosen = clauses.find(c => new RegExp(`\\b${escapeRe(trait)}\\b`, 'i').test(c)) || clauses[0] || fullRaw;
  let phrase = chosen.replace(/^(?:make|have|give|turn)\s+/i, '').trim();
  if (character.name) phrase = phrase.replace(new RegExp(`^${escapeRe(character.name)}\\s+`, 'i'), '');
  phrase = phrase.replace(/^(him|her|them|the (villain|hero|antagonist|protagonist|sidekick|character|guy|girl))\s+/i, '').trim() || trait;
  if (/^(?:more|less)\s+/i.test(trait) === false && new RegExp(`^${escapeRe(trait)}$`, 'i').test(phrase) === false) {
    if (/^(?:more|less|really|very|extra|a bit|slightly)\b/i.test(phrase)) phrase = phrase.slice(0, 80);
  }
  phrase = phrase.replace(/\s+/g, ' ').slice(0, 100);
  if (feels && !looks) {
    op.personality = character.personality ? `${character.personality}; ${phrase}`.slice(0, 300) : phrase.slice(0, 300);
  } else if (looks && !feels) {
    op.appearance = character.appearance ? `${character.appearance}; ${phrase}`.slice(0, 300) : phrase.slice(0, 300);
  } else {
    op.appearance = character.appearance ? `${character.appearance}; more ${adjective}`.slice(0, 300) : `more ${adjective}`;
    op.personality = character.personality ? `${character.personality}; more ${adjective}`.slice(0, 300) : `more ${adjective}`;
  }
  const cues = {
    intimidating: { acting: 'deadpan', emotion: 'deadpan' },
    menacing: { acting: 'deadpan', emotion: 'deadpan' },
    scary: { acting: 'deadpan', emotion: 'deadpan' },
    sinister: { acting: 'deadpan', emotion: 'deadpan' },
    confused: { acting: 'think', emotion: 'suspicious' },
    nervous: { emotion: 'nervous' },
    angry: { emotion: 'impatient' },
    happy: { emotion: 'warm' },
    sad: { emotion: 'shy' },
    confident: { emotion: 'triumphant' },
    triumphant: { emotion: 'triumphant' },
    deadpan: { acting: 'deadpan', emotion: 'deadpan' },
    suspicious: { emotion: 'suspicious' },
    shy: { emotion: 'shy' },
  };
  const cue = cues[adjective];
  if (cue) Object.assign(op, cue);
  if (!op.appearance && !op.personality && !op.acting && !op.emotion) op.personality = `more ${adjective}`;
  return op;
}

function buildPlanForOp(op, project, ctx) {
  // Returns one or more normalized-compatible ops for a detected intent.
  const { selection, text } = ctx;
  const scenes = scenesOf(project);
  const chars = charactersOf(project);
  const selChar = characterFromSelection(selection, project);
  const selScene = sceneFromSelection(selection, project);
  const selRange = lineRangeFromSelection(selection, project);
  const ord = ordinalSceneIndex(text);
  const sceneIdxFromOrd = () => {
    if (!ord || !scenes.length) return null;
    if (ord.kind === 'last') return scenes.length - 1;
    return Math.min(ord.index, scenes.length - 1);
  };
  const targetSceneIndex = () => sceneIdxFromOrd() ?? (selScene ? scenes.findIndex(s => s.id === selScene.id) : sceneIndexFromText(text, project));
  const targetScene = () => { const i = targetSceneIndex(); return i !== null && i >= 0 ? scenes[i] : null; };

  switch (op.type) {
    case 'preserve_ending': return [{ op: 'preserve', ending: true }];
    case 'preserve_script': return [];
    case 'physical_beat': {
      const scene = targetScene() ?? scenes.at(-1);
      if (!scene) return [];
      return [{ op: 'scene.rewrite', sceneId: scene.id, instruction: (op.instruction || text).slice(0, REVISION_LIMITS.instruction) }];
    }
    case 'undo': return [{ op: 'undo' }];
    case 'funnier': {
      const scene = targetScene();
      return [{ op: 'tone', tone: 'funnier', ...(scene && /\b(scene|act)\b/.test(lower(text)) ? { sceneId: scene.id } : {}), instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    }
    case 'tone': return [{ op: 'tone', tone: op.tone, instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    case 'rewrite_ending': return [{ op: 'ending.rewrite', instruction: `Rewrite the ending: ${text}`.slice(0, REVISION_LIMITS.instruction) }];
    case 'rewrite_scene': {
      const scene = targetScene();
      if (!scene) return [];
      return [{ op: 'scene.rewrite', sceneId: scene.id, instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    }
    case 'preserve_scene': {
      const scene = targetScene() ?? selScene;
      if (!scene) return [];
      return [{ op: 'preserve', scenes: [scene.id] }];
    }
    case 'remove_scene': {
      const scene = targetScene() ?? selScene;
      if (!scene) return [];
      return [{ op: 'scene.remove', sceneId: scene.id }];
    }
    case 'animation_only': return [{ op: 'animation', mode: op.mode ?? 'animation_only', ...(targetScene() && /\b(scene|act|section|this)\b/.test(text.toLowerCase()) ? { sceneId: targetScene().id } : {}), instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    case 'camera_zoom': return [{ op: 'animation', mode: 'animation_only', instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    case 'replace_character': {
      const chars = charactersOf(project);
      let ch = null;
      if (op.ordinal) {
        const map = { first: 0, '1st': 0, second: 1, '2nd': 1, third: 2, '3rd': 2, fourth: 3, fifth: 4, last: chars.length - 1 };
        const idx = map[op.ordinal];
        if (idx != null) ch = chars[idx] ?? null;
      }
      if (!ch && op.target) ch = detectCharacterInText(op.target, project, selection, { pronoun: true });
      if (!ch) ch = selChar ?? chars[0] ?? null;
      if (!ch) return [];
      const description = String(op.description || text).slice(0, REVISION_LIMITS.description);
      const appearance = description;
      const fantasy = description.match(/\b(wizard|mage|sorcerer|sorceress|witch|lich)\b/i);
      const role = fantasy ? fantasy[1].toLowerCase() : (ch.role || 'supporting');
      const archetypeOnly = /^(?:a|an|the)?\s*(?:wizard|mage|sorcerer|sorceress|witch|lich)\s*$/i.test(description.trim());
      const name = archetypeOnly ? role.replace(/^\w/, c => c.toUpperCase()) : ch.name;
      return [{ op: 'character.replace', characterId: ch.id, character: { name, role, description, appearance, personality: description } }];
    }
    case 'replace_scene': {
      let scene = null;
      if (op.ref && /\b(this|that|selected)\b/.test(op.ref)) scene = selScene ?? targetScene();
      else if (op.ref && op.ref !== 'this' && op.ref !== 'that') scene = targetScene();
      else scene = sceneIndexFromText(text, project) !== null ? targetScene() : (selScene ?? targetScene());
      if (!scene) return [];
      const description = op.description.slice(0, REVISION_LIMITS.description);
      const loc = mapLocation(description, scene.location && locations.includes(scene.location) ? scene.location : 'studio');
      return [{ op: 'scene.replace', sceneId: scene.id, description, location: loc, instruction: `Replace scene "${scene.title ?? scene.id}" with: ${description}`.slice(0, REVISION_LIMITS.instruction) }];
    }
    case 'shorten_scene': {
      const scene = targetScene() ?? selScene;
      return [{ op: 'timing', factor: op.factor, ...(scene ? { sceneId: scene.id } : {}), instruction: text.slice(0, REVISION_LIMITS.instruction) }];
    }
    case 'timing': {
      const wantsSection = Boolean(op.section) || /\b(this|that|selected)\s+(section|part|portion|bit|stretch|segment)\b/.test(text.toLowerCase());
      const scene = targetScene() ?? (wantsSection ? null : selScene);
      const out = { op: 'timing', factor: op.factor, instruction: text.slice(0, REVISION_LIMITS.instruction) };
      if (wantsSection && selRange) {
        out.lineRange = { start: selRange.start, end: selRange.end };
        const sid = selRange.sceneId ?? selScene?.id ?? scene?.id;
        if (sid) out.sceneId = sid;
      } else if (scene) out.sceneId = scene.id;
      else if (selRange) {
        out.lineRange = { start: selRange.start, end: selRange.end };
        if (selRange.sceneId) out.lineRange.sceneId = selRange.sceneId;
      }
      return [out];
    }
    case 'rename_character': {
      const ch = detectCharacterInText(op.from, project) ?? (/\b(him|her|them)\b/.test(lower(op.from)) ? selChar : null);
      if (!ch || !op.to) return [];
      return [{ op: 'character.rename', characterId: ch.id, name: op.to.slice(0, 48) }];
    }
    case 'remove_character': {
      const ch = op.target ? detectCharacterInText(op.target, project, selection, { pronoun: true }) : selChar;
      if (!ch || chars.length <= 1) return [];
      return [{ op: 'character.remove', characterId: ch.id }];
    }
    case 'add_character': {
      const name = (op.name ?? '').trim();
      if (!name) return [];
      return [{ op: 'character.add', character: { name: name.slice(0, 48), role: 'supporting', description: op.description ?? `New character: ${name}` } }];
    }
    case 'character_trait': {
      const ch = detectCharacterInText(text, project, selection, { pronoun: op.pronoun }) ?? selChar ?? (op.pronoun ? selChar : null);
      if (!ch) return [];
      return [traitToCharacterOp(ch, op, text)];
    }
    case 'visual': {
      const scene = selScene ?? (/\b(this|that|selected)\s+(scene|location|background|setting)\b/.test(text.toLowerCase()) ? selScene : null);
      const out = { op: 'visual' };
      if (op.lighting) out.lighting = op.lighting;
      if (op.location) out.location = mapLocation(op.location, 'studio');
      if (op.background) out.background = op.background;
      if (op.artDirection) out.artDirection = artDirectionIds.includes(op.artDirection) ? op.artDirection : 'default';
      if (scene && (op.lighting || op.location || op.background)) out.sceneId = scene.id;
      return [out];
    }
    case 'sound': {
      const label = op.target === 'jingle' ? 'Jingle' : op.target === 'alarm' ? 'Alarm' : op.target === 'music' ? 'Background music' : op.target === 'ambience' ? 'Ambience' : 'Sound effect';
      if (op.action === 'add') {
        if (op.target === 'voice' || op.target === 'all') return [];
        const defaults = { music: 'music_warm_pad', jingle: 'commercial_jingle_sting', alarm: 'oven_timer_beep', sfx: 'impact_thud', ambience: recipeForLocation(selScene?.location ?? scenes[0]?.location ?? 'studio') };
        return [{ op: 'sound', target: op.target, action: 'add', recipe: defaults[op.target], label }];
      }
      if (op.action === 'adjust') {
        const target = op.target === 'music' || op.target === 'ambience' || op.target === 'sfx' ? op.target : 'sfx';
        return [{ op: 'sound', target, action: 'adjust', gain: op.gain ?? 1 }];
      }
      if (op.target === 'jingle' || op.target === 'alarm') return [{ op: 'sound', target: op.target, action: 'remove', label }];
      return [{ op: 'sound', target: op.target, action: 'remove' }];
    }
    case 'graphics': {
      const own = ordinalSceneIndex(op.text) || /\bscene\s+\S/i.test(op.text) ? sceneIndexFromText(op.text, project) : /\b(this|that|selected|here)\b/i.test(op.text) && selScene ? scenes.findIndex(s => s.id === selScene.id) : null;
      // "The opening title card" names the graphic, not scene one.
      const scene = own !== null && own >= 0 && (/\bscene|act\b/i.test(op.text) || selScene) ? scenes[own] : null;
      const { type, text: _text, ...rest } = op;
      return [{ op: 'graphics', ...rest, ...(scene ? { sceneId: scene.id } : {}) }];
    }
    case 'genre': return [{ op: 'genre', genre: op.genre }];
    case 'audience': return [{ op: 'audience', audience: op.audience }];
    case 'add_commercial': {
      const out = { op: 'scene.add', kind: op.kind, title: op.kind === 'psa' ? 'Public Service Announcement' : 'Commercial', location: 'studio', instruction: `${text}`.slice(0, REVISION_LIMITS.instruction), scaffold: true };
      if (/\b(open|opening|start|begin|beginning|first|pre-?roll)\b/.test(lower(text))) out.position = 'start';
      else if (/\b(close|closing|end|finish|last|post-?credits)\b/.test(lower(text))) out.position = 'end';
      return [out];
    }
    case 'running_joke': {
      const out = { op: 'running_joke', text: op.text.slice(0, 240) };
      const scene = targetScene();
      if (scene) out.sceneId = scene.id;
      return [out];
    }
    case 'improve': return [{ op: 'improve', instruction: op.instruction.slice(0, REVISION_LIMITS.instruction) }];
    default: return [];
  }
}

function summarizePlan(ops) {
  const parts = ops.map(o => {
    switch (o.op) {
      case 'scene.replace': return `replace scene ${o.sceneId}${o.description ? ` with ${o.description}` : ''}`;
      case 'scene.rewrite': return `rewrite scene ${o.sceneId}`;
      case 'scene.remove': return `remove scene ${o.sceneId}`;
      case 'scene.add': return `add ${o.kind ?? 'new'} scene "${o.title}"`;
      case 'scene.move': return `move scene ${o.sceneId}`;
      case 'ending.rewrite': return 'rewrite the ending';
      case 'character.rename': return `rename character ${o.characterId} to ${o.name}`;
      case 'character.remove': return `remove character ${o.characterId}`;
      case 'character.add': return `add character ${o.character.name}`;
      case 'character.update': return `update character ${o.characterId} (${Object.keys(o).filter(k => !['op', 'characterId'].includes(k)).join(', ')})`;
      case 'character.replace': return `replace character ${o.characterId}`;
      case 'tone': return `make it ${o.tone}`;
      case 'genre': return `change genre to ${o.genre}`;
      case 'audience': return `target ${o.audience} audience`;
      case 'visual': return `update visuals (${Object.keys(o).filter(k => !['op', 'sceneId'].includes(k)).join(', ')})`;
      case 'sound': return `${o.action} ${o.target}`;
      case 'graphics': return `${o.action === 'update' ? 'change' : o.action} ${o.cueType === 'all' ? 'the graphics' : `${o.cueType} graphic`}${o.sceneId ? ` in ${o.sceneId}` : ''}`;
      case 'timing': return `scale timing by ${o.factor}×`;
      case 'animation': return `${o.mode === 'redo' ? 'redo' : 'update'} animation only`;
      case 'preserve': return `preserve ${[o.ending ? 'ending' : null, o.scenes ? 'scenes' : null, o.characters ? 'characters' : null].filter(Boolean).join(', ')}`;
      case 'running_joke': return `add running joke`;
      case 'improve': return 'general polish pass';
      case 'undo': return 'undo last revision';
      default: return o.op;
    }
  });
  return ('Revision: ' + parts.join('; ')).slice(0, REVISION_LIMITS.summary);
}

export function planRevisionDeterministic(text, project = {}, { selection } = {}) {
  const raw = String(text ?? '');
  const cls = detectRevisionIntent(raw);
  if (!cls.revision) {
    return { revision: false, plan: null, intents: [], reply: 'That looks like a question or comment rather than a revision request; nothing was changed.' };
  }
  const sel = selection !== undefined ? normalizeSelection(selection, project) : undefined;
  const ctx = { selection: sel, text: raw };
  let ops = [];
  for (const intent of cls.intents) {
    try {
      const produced = buildPlanForOp(intent, project, ctx);
      for (const o of produced) if (o && !ops.some(x => JSON.stringify(x) === JSON.stringify(o))) ops.push(o);
    } catch { /* an unresolvable intent is skipped honestly; reply notes it below */ }
  }
  ops = ops.slice(0, REVISION_LIMITS.operations);
  const warnings = [];
  if (!ops.length) {
    return { revision: false, plan: null, intents: cls.intents, reply: `I understood the request but could not map it to a concrete revision (no matching scene or character found). Nothing was changed.` };
  }
  const plan = {
    version: 1,
    summary: summarizePlan(ops),
    intent: cls.primary ?? '',
    operations: ops,
    ...(ops.every(o => o.op === 'undo') ? { action: 'undo' } : {}),
    ...(cls.constraints.preserveEnding ? { preserve: { ending: true } } : {}),
    ...(sel ? { selection: sel } : {}),
  };
  let normalized;
  try { normalized = normalizeRevisionPlan(plan, project); }
  catch (err) {
    return { revision: false, plan: null, intents: cls.intents, error: err.message, reply: `Could not build a valid revision plan: ${err.message}` };
  }
  return {
    revision: true,
    plan: normalized,
    intents: cls.intents,
    reply: `Planned revision: ${normalized.summary.replace(/^Revision:\s*/, '')}.`,
    ...(warnings.length ? { warnings } : {}),
  };
}

// ---------------------------------------------------------------------------
// Shared revision helpers
// ---------------------------------------------------------------------------

function protectedSets(project, opts = {}) {
  const chars = new Set([
    ...(Array.isArray(project?.protected?.characters) ? project.protected.characters : []),
    ...(Array.isArray(opts.protected?.characters) ? opts.protected.characters : []),
    ...(Array.isArray(opts.locks?.characters) ? opts.locks.characters : []),
  ]);
  const scenes = new Set([
    ...(Array.isArray(project?.protected?.scenes) ? project.protected.scenes : []),
    ...(Array.isArray(opts.protected?.scenes) ? opts.protected.scenes : []),
    ...(Array.isArray(opts.locks?.scenes) ? opts.locks.scenes : []),
  ]);
  const tracks = new Set([
    ...(Array.isArray(project?.protected?.episodeTracks) ? project.protected.episodeTracks : []),
    ...(Array.isArray(opts.protected?.episodeTracks) ? opts.protected.episodeTracks : []),
    ...(Array.isArray(opts.locks?.tracks) ? opts.locks.tracks : []),
    ...(Array.isArray(opts.locks?.episodeTracks) ? opts.locks.episodeTracks : []),
  ]);
  return { chars, scenes, tracks };
}

function trackLocked(tracks, kind) {
  if (tracks.has('all') || tracks.has(kind)) return true;
  if (kind === 'music' && (tracks.has('sound') || tracks.has('soundtrack') || tracks.has('audio'))) return true;
  if ((kind === 'sfx' || kind === 'ambience' || kind === 'jingle' || kind === 'alarm') && (tracks.has('sound') || tracks.has('audio'))) return true;
  return false;
}

function categoryOf(recipeId) {
  try { return getRecipe(recipeId).category; } catch { return null; }
}

function isMusicCue(cue) {
  if (!isObj(cue)) return false;
  if (cue.kind === 'music' || cue.bus === 'music') return true;
  if (typeof cue.recipe === 'string') return cue.recipe.startsWith('music_') || categoryOf(cue.recipe) === 'music';
  return false;
}

function cueMatches(cue, target, op) {
  if (!isObj(cue)) return false;
  const recipe = typeof cue.recipe === 'string' ? cue.recipe : '';
  const label = lower(cue.label ?? '');
  switch (target) {
    case 'music': return isMusicCue(cue);
    case 'ambience': return cue.kind === 'ambience' || cue.bus === 'ambience' || recipe.startsWith('amb_') || categoryOf(recipe) === 'ambience';
    case 'sfx': return cue.kind === 'sfx' || cue.bus === 'sfx' || (recipe && !isMusicCue(cue) && cue.kind !== 'ambience' && cue.kind !== 'ambience' && !recipe.startsWith('amb_'));
    case 'jingle': return /jingle/.test(recipe) || /jingle/.test(label) || (op.recipe && cue.recipe === op.recipe);
    case 'alarm': return recipe === DEFAULT_RECIPES.alarm || /alarm/.test(label);
    case 'voice': return cue.kind === 'voice' || cue.bus === 'dialogue';
    case 'all': return true;
    default: return false;
  }
}

function soundContainers(creative, create = false) {
  const out = [];
  const sound = isObj(creative.sound) ? creative.sound : null;
  if (sound) {
    if (Array.isArray(sound.cues)) out.push(sound.cues);
    if (Array.isArray(sound.soundCues)) out.push(sound.soundCues);
    if (Array.isArray(sound.music?.cues)) out.push(sound.music.cues);
  }
  if (Array.isArray(creative.soundCues)) out.push(creative.soundCues);
  if (create) {
    if (!isObj(creative.sound)) creative.sound = {};
    if (!out.length) { creative.sound.cues = []; out.push(creative.sound.cues); }
  }
  return out;
}

function fixGainValue(cue, gain) {
  if (!isObj(cue)) return;
  if (isTimelineSoundCue(cue) || cue.start !== undefined) {
    const g = Number.isFinite(cue.gain) ? cue.gain : 1;
    cue.gain = Math.round(clamp(g * gain, 0, 2) * 1000) / 1000;
  } else {
    const db = Number.isFinite(cue.gain) ? cue.gain : 0;
    cue.gain = Math.round(clamp(db + 20 * Math.log10(Math.max(0.01, gain)), -48, 12) * 100) / 100;
  }
}

// ---------------------------------------------------------------------------
// applyRevisionPlan (creative-level)
// ---------------------------------------------------------------------------

export function applyRevisionPlan(project = {}, planInput, opts = {}) {
  const plan = normalizeRevisionPlan(planInput, project);
  const creative = isObj(project.creative) ? structuredClone(project.creative) : {};
  if (!isObj(creative.screenplay)) creative.screenplay = { scenes: [] };
  if (!Array.isArray(creative.screenplay.scenes)) {
    creative.screenplay.scenes = Array.isArray(creative.outline?.scenes) ? structuredClone(creative.outline.scenes) : [];
  }
  const scenes = creative.screenplay.scenes;
  if (!Array.isArray(creative.characters)) creative.characters = [];
  const characters = creative.characters;
  if (!isObj(creative.brief)) creative.brief = {};
  if (!isObj(creative.brief.structured)) creative.brief.structured = {};
  if (!isObj(creative.concept)) creative.concept = {};
  if (!isObj(creative.visual)) creative.visual = {};
  if (!isObj(creative.sceneDirections)) creative.sceneDirections = {};
  if (!Array.isArray(creative.outline?.scenes)) creative.outline = { ...(creative.outline ?? {}), scenes: [] };

  const { chars: protectedChars, scenes: protectedScenes, tracks: lockedTracks } = protectedSets(project, opts);
  // Protected specs encoded in the plan itself.
  const preserveSpec = { ending: false, scenes: new Set(), characters: new Set() };
  if (plan.preserve) {
    if (plan.preserve.ending) preserveSpec.ending = true;
    for (const id of plan.preserve.scenes ?? []) preserveSpec.scenes.add(id);
    for (const id of plan.preserve.characters ?? []) preserveSpec.characters.add(id);
  }
  for (const op of plan.operations) if (op.op === 'preserve') {
    if (op.ending) preserveSpec.ending = true;
    for (const id of op.scenes ?? []) preserveSpec.scenes.add(id);
    for (const id of op.characters ?? []) preserveSpec.characters.add(id);
  }

  const changed = [];
  const warnings = [];
  const affectedScenes = new Set();
  const needsWriting = new Set();
  const preservedSpec = { ending: preserveSpec.ending, scenes: [...preserveSpec.scenes], characters: [...preserveSpec.characters] };
  let requiresRebuild = false;
  let animationOnly = false;
  let undo = false;
  let requiresModelRewrite = false;

  const beforeScenes = new Map(scenes.map(s => [s.id, { ...linesHash(s.lines) }]));
  const originalLastSceneId = scenes.length ? scenes[scenes.length - 1].id : null;
  const originalLastHash = originalLastSceneId ? beforeScenes.get(originalLastSceneId) : null;
  const beforeChars = new Map(characters.map(c => [c.id, { name: c.name, role: c.role, appearance: c.appearance, personality: c.personality, description: c.description }]));
  const touchedScenes = new Set();
  let endingTargeted = false;
  let charTouched = false;

  const skipProtectedScene = (scene, opName) => {
    if (!protectedScenes.has(scene.id) && !preserveSpec.scenes.has(scene.id)) return false;
    warnings.push(`${opName}: scene "${scene.id}" is protected or preserved; skipped`);
    changed.push({ op: opName, target: scene.id, detail: 'skipped (protected/preserved)' });
    return true;
  };
  const skipProtectedChar = (char, opName) => {
    if (!protectedChars.has(char.id) && !preserveSpec.characters.has(char.id)) return false;
    warnings.push(`${opName}: character "${char.id}" is protected or preserved; skipped`);
    changed.push({ op: opName, target: char.id, detail: 'skipped (protected/preserved)' });
    return true;
  };
  const sceneById = id => scenes.find(s => s.id === id);
  const charById = id => characters.find(c => c.id === id);
  const charName = id => charById(id)?.name ?? id;

  const toCreativeLine = (line) => {
    const speakerId = line.characterId ?? line.speaker;
    const ch = characters.find(c => c.id === speakerId) ?? characters.find(c => lower(c.name) === lower(speakerId));
    return {
      speaker: ch ? ch.name : String(line.speaker ?? speakerId),
      ...(ch ? { characterId: ch.id } : {}),
      text: line.text,
      duration: line.duration ?? 3,
      ...(line.action ? { action: line.action } : {}),
      ...(line.emotion ? { emotion: line.emotion } : {}),
      ...(line.silent ? { silent: true } : {}),
    };
  };
  const castOfLines = (lines) => unique(lines.map(l => l.speaker).filter(s => typeof s === 'string' && s));
  const nextSceneId = () => {
    let n = scenes.length + 1;
    let id = `scene-${n}`;
    while (scenes.some(s => s.id === id)) { n++; id = `scene-${n}`; }
    return id;
  };
  const renameCharacter = (char, newName, opName) => {
    const oldName = char.name;
    const oldId = char.id;
    char.name = newName;
    let scenesChanged = 0;
    for (const scene of scenes) {
      let sceneChanged = false;
      if (Array.isArray(scene.cast)) {
        const idx = scene.cast.findIndex(n => lower(n) === lower(oldName) || n === oldId);
        if (idx >= 0) { scene.cast[idx] = newName; sceneChanged = true; }
      }
      for (const line of scene.lines ?? []) {
        if (line.characterId === oldId || line.characterId === oldName) { line.speaker = newName; line.characterId = oldId; sceneChanged = true; }
        else if (typeof line.speaker === 'string' && lower(line.speaker) === lower(oldName)) { line.speaker = newName; sceneChanged = true; }
      }
      if (sceneChanged) { scenesChanged++; touchedScenes.add(scene.id); affectedScenes.add(scene.id); }
    }
    charTouched = true;
    requiresRebuild = true;
    changed.push({ op: opName, target: oldId, detail: `renamed "${oldName}" → "${newName}"${scenesChanged ? ` in ${scenesChanged} scene(s)` : ''}` });
  };

  for (const op of plan.operations) {
    switch (op.op) {
      // ---------------------------------------------------------------- scenes
      case 'scene.replace':
      case 'scene.rewrite': {
        const scene = sceneById(op.sceneId);
        if (!scene) { warnings.push(`${op.op}: scene "${op.sceneId}" no longer exists; skipped`); break; }
        if (skipProtectedScene(scene, op.op)) break;
        if (op.op === 'scene.replace') {
          if (op.title) scene.title = op.title;
          if (op.description !== undefined) scene.description = op.description;
          if (op.location) scene.location = op.location;
          if (op.lighting) scene.lighting = op.lighting;
        }
        delete creative.sceneDirections[scene.id];
        touchedScenes.add(scene.id);
        affectedScenes.add(scene.id);
        requiresRebuild = true;
        if (op.lines) {
          scene.lines = op.lines.map(toCreativeLine);
          scene.cast = castOfLines(scene.lines);
          delete scene.needsWriting; delete scene.instruction;
          needsWriting.delete(scene.id);
          changed.push({ op: op.op, target: scene.id, detail: `Scene "${scene.title ?? scene.id}" ${op.op === 'scene.replace' ? 'replaced' : 'rewritten'} with ${scene.lines.length} supplied line(s)` });
        } else {
          scene.lines = [];
          scene.cast = [];
          scene.needsWriting = true;
          scene.instruction = op.instruction ?? op.description ?? '';
          needsWriting.add(scene.id);
          changed.push({ op: op.op, target: scene.id, detail: `Scene "${scene.title ?? scene.id}" needs writing (${op.instruction ?? op.description ?? 'instruction'})` });
        }
        break;
      }
      case 'scene.remove': {
        const idx = scenes.findIndex(s => s.id === op.sceneId);
        if (idx < 0) { warnings.push(`scene.remove: scene "${op.sceneId}" not found; skipped`); break; }
        const scene = scenes[idx];
        if (skipProtectedScene(scene, 'scene.remove')) break;
        if (scenes.length <= 1) { warnings.push('scene.remove: cannot remove the only scene'); break; }
        scenes.splice(idx, 1);
        delete creative.sceneDirections[scene.id];
        needsWriting.delete(scene.id);
        touchedScenes.add(scene.id);
        affectedScenes.add(scene.id);
        requiresRebuild = true;
        changed.push({ op: 'scene.remove', target: scene.id, detail: `Removed scene "${scene.title ?? scene.id}"` });
        break;
      }
      case 'scene.add': {
        const id = nextSceneId();
        const index = op.position === 'start' ? 0 : op.afterSceneId ? scenes.findIndex(s => s.id === op.afterSceneId) + 1 : scenes.length;
        let lines = [];
        if (op.lines) lines = op.lines.map(toCreativeLine);
        else if (op.kind === 'commercial' || op.kind === 'psa') lines = commercialScaffold(op, characters);
        const scene = {
          id, title: op.title, location: op.location, ...(op.lighting ? { lighting: op.lighting } : {}),
          ...(op.kind ? { kind: op.kind } : {}), ...(op.description ? { description: op.description } : {}),
          cast: castOfLines(lines), lines,
        };
        if (!lines.length) {
          scene.needsWriting = true; scene.instruction = op.instruction ?? op.description ?? '';
          needsWriting.add(id);
        }
        scenes.splice(index < 0 ? scenes.length : index, 0, scene);
        affectedScenes.add(id);
        requiresRebuild = true;
        changed.push({ op: 'scene.add', target: id, detail: `Added ${op.kind ?? 'standard'} scene "${op.title}" with ${lines.length} line(s)${lines.length ? '' : ' (needs writing)'}` });
        break;
      }
      case 'scene.move': {
        const from = scenes.findIndex(s => s.id === op.sceneId);
        if (from < 0) { warnings.push(`scene.move: scene "${op.sceneId}" not found`); break; }
        const scene = scenes[from];
        if (skipProtectedScene(scene, 'scene.move')) break;
        const [item] = scenes.splice(from, 1);
        scenes.splice(Math.min(op.toIndex, scenes.length), 0, item);
        // Global line ordering in the episode follows scene order after rebuild.
        affectedScenes.add(scene.id);
        requiresRebuild = true;
        scenes.forEach(s => { if (s.lines?.length) touchedScenes.add(s.id); });
        changed.push({ op: 'scene.move', target: scene.id, detail: `Moved scene "${scene.title ?? scene.id}" to position ${Math.min(op.toIndex, scenes.length - 1) + 1}` });
        break;
      }
      case 'ending.rewrite': {
        const last = scenes[scenes.length - 1];
        if (!last) { warnings.push('ending.rewrite: no scenes to rewrite'); break; }
        if (preserveSpec.ending) {
          warnings.push('ending.rewrite skipped because the plan preserves the ending');
          changed.push({ op: 'ending.rewrite', target: last.id, detail: 'skipped (ending preserved)' });
          break;
        }
        if (skipProtectedScene(last, 'ending.rewrite')) break;
        endingTargeted = true;
        affectedScenes.add(last.id);
        touchedScenes.add(last.id);
        requiresRebuild = true;
        delete creative.sceneDirections[last.id];
        if (op.lines) {
          const k = op.lines.length;
          const mapped = op.lines.map(toCreativeLine);
          last.lines = last.lines.length <= k ? mapped : [...last.lines.slice(0, last.lines.length - k), ...mapped];
          last.cast = castOfLines(last.lines);
          delete last.needsWriting; delete last.instruction;
          needsWriting.delete(last.id);
          changed.push({ op: 'ending.rewrite', target: last.id, detail: `Replaced the final ${Math.min(k, mapped.length)} line(s) of "${last.title ?? last.id}"` });
        } else {
          last.needsWriting = true;
          last.instruction = op.instruction ?? 'Rewrite the ending';
          needsWriting.add(last.id);
          changed.push({ op: 'ending.rewrite', target: last.id, detail: `Ending flagged for rewriting: ${last.instruction}` });
        }
        break;
      }

      // ------------------------------------------------------------ characters
      case 'character.rename': {
        const ch = charById(op.characterId);
        if (!ch) { warnings.push(`character.rename: character "${op.characterId}" not found`); break; }
        if (skipProtectedChar(ch, 'character.rename')) break;
        renameCharacter(ch, op.name, 'character.rename');
        break;
      }
      case 'character.update': {
        const ch = charById(op.characterId);
        if (!ch) { warnings.push(`character.update: character "${op.characterId}" not found`); break; }
        if (skipProtectedChar(ch, 'character.update')) break;
        const fields = [];
        if (op.name && op.name !== ch.name) { renameCharacter(ch, op.name, 'character.update'); fields.push('name'); }
        for (const key of ['role', 'appearance', 'personality', 'description', 'emotion', 'acting', 'rig']) {
          if (op[key] !== undefined) { ch[key] = op[key]; fields.push(key); }
        }
        charTouched = true;
        requiresRebuild = true;
        for (const scene of scenes) {
          const speaks = (scene.lines ?? []).some(l => l.characterId === ch.id || lower(l.speaker) === lower(ch.name));
          if (speaks) affectedScenes.add(scene.id);
        }
        changed.push({ op: 'character.update', target: ch.id, detail: `Updated ${fields.join(', ')} for "${ch.name}"` });
        break;
      }
      case 'character.remove': {
        const ch = charById(op.characterId);
        if (!ch) { warnings.push(`character.remove: character "${op.characterId}" not found`); break; }
        if (skipProtectedChar(ch, 'character.remove')) break;
        if (characters.length <= 1 && !op.reassignTo) { warnings.push('character.remove: cannot remove the only character'); break; }
        const reassign = op.reassignTo ? charById(op.reassignTo) : null;
        const idx = characters.indexOf(ch);
        characters.splice(idx, 1);
        let dropped = 0, reassigned = 0;
        for (const scene of scenes) {
          let touched = false;
          if (Array.isArray(scene.cast)) {
            const before = scene.cast.length;
            scene.cast = scene.cast.filter(n => lower(n) !== lower(ch.name) && n !== ch.id);
            if (scene.cast.length !== before) touched = true;
          }
          const kept = [];
          for (const line of scene.lines ?? []) {
            const mine = line.characterId === ch.id || (typeof line.speaker === 'string' && lower(line.speaker) === lower(ch.name));
            if (!mine) { kept.push(line); continue; }
            touched = true;
            if (reassign) {
              line.speaker = reassign.name; line.characterId = reassign.id; kept.push(line); reassigned++;
            } else dropped++;
          }
          if (touched) {
            scene.lines = kept;
            scene.cast = castOfLines(kept);
            touchedScenes.add(scene.id); affectedScenes.add(scene.id);
            if (!kept.length) { scene.needsWriting = true; needsWriting.add(scene.id); }
          }
        }
        const dir = Object.values(creative.sceneDirections);
        for (const d of dir) {
          if (!isObj(d)) continue;
          for (const key of ['placements', 'actors']) if (Array.isArray(d[key])) d[key] = d[key].filter(p => !(p && (p.actorId === ch.id || p.characterId === ch.id)));
          if (Array.isArray(d.props)) for (const p of d.props) if (p && p.ownerId === ch.id) delete p.ownerId;
        }
        charTouched = true;
        requiresRebuild = true;
        changed.push({ op: 'character.remove', target: ch.id, detail: `Removed character "${ch.name}"${reassigned ? `; reassigned ${reassigned} line(s) to "${reassign.name}"` : ''}${dropped ? `; dropped ${dropped} line(s)` : ''}` });
        break;
      }
      case 'character.add': {
        let base = `char-${slug(op.character.name)}`;
        let id = base, n = 2;
        while (characters.some(c => c.id === id)) id = `${base}-${n++}`;
        const ch = { id, name: op.character.name, role: op.character.role ?? 'supporting', description: op.character.description ?? '', ...(op.character.personality ? { personality: op.character.personality } : {}), ...(op.character.appearance ? { appearance: op.character.appearance } : {}), ...(op.character.rig !== undefined ? { rig: op.character.rig } : {}), ...(op.character.emotion ? { emotion: op.character.emotion } : {}), addedByRevision: true };
        characters.push(ch);
        charTouched = true;
        requiresRebuild = true;
        changed.push({ op: 'character.add', target: id, detail: `Added character "${ch.name}" (${ch.role}); no dialogue written yet` });
        break;
      }
      case 'character.replace': {
        const ch = charById(op.characterId);
        if (!ch) { warnings.push(`character.replace: character "${op.characterId}" not found`); break; }
        if (skipProtectedChar(ch, 'character.replace')) break;
        const fields = [];
        if (op.character.name && op.character.name !== ch.name) { renameCharacter(ch, op.character.name, 'character.replace'); fields.push('name'); }
        for (const key of ['role', 'description', 'personality', 'appearance', 'rig', 'emotion']) {
          if (op.character[key] !== undefined) { ch[key] = op.character[key]; fields.push(key); }
        }
        delete ch.rig;
        fields.push('rig');
        charTouched = true;
        requiresRebuild = true;
        for (const scene of scenes) if ((scene.lines ?? []).some(l => l.characterId === ch.id || lower(l.speaker) === lower(ch.name))) affectedScenes.add(scene.id);
        changed.push({ op: 'character.replace', target: ch.id, detail: `Replaced description of "${ch.name}" (${fields.join(', ')}); identity id preserved` });
        break;
      }

      // ----------------------------------------------------------- style / tone
      case 'tone': {
        creative.tone = op.tone;
        creative.concept.tone = op.tone;
        creative.brief.structured.tone = op.tone;
        const targets = op.sceneId ? [op.sceneId] : scenes.map(s => s.id);
        for (const sid of targets) {
          const scene = sceneById(sid);
          if (!scene) { warnings.push(`tone: scene "${sid}" not found`); continue; }
          if (protectedScenes.has(sid) || preserveSpec.scenes.has(sid)) { warnings.push(`tone: scene "${sid}" is protected; skipped`); continue; }
          scene.tone = op.tone;
          creative.sceneDirections[sid] = { ...(isObj(creative.sceneDirections[sid]) ? creative.sceneDirections[sid] : {}), tone: op.tone, ...(op.instruction ? { toneNote: op.instruction } : {}) };
          affectedScenes.add(sid);
        }
        requiresRebuild = true;
        requiresModelRewrite = true;
        changed.push({ op: 'tone', target: op.sceneId ?? 'all', detail: `Tone set to ${op.tone} for ${targets.length} scene(s); scenes flagged for rewrites` });
        break;
      }
      case 'genre': {
        creative.genre = op.genre;
        creative.brief.structured.genre = op.genre;
        creative.concept.genre = op.genre;
        changed.push({ op: 'genre', target: 'creative', detail: `Genre set to ${op.genre}` });
        break;
      }
      case 'audience': {
        creative.audience = op.audience;
        creative.brief.structured.audience = op.audience;
        const constraints = Array.isArray(creative.brief.structured.constraints) ? creative.brief.structured.constraints : [];
        if (op.audience === 'kids') {
          for (const c of ['family-friendly', 'no graphic violence', 'no strong language']) if (!constraints.includes(c)) constraints.push(c);
        }
        creative.brief.structured.constraints = constraints;
        changed.push({ op: 'audience', target: 'creative', detail: `Audience set to ${op.audience}` });
        break;
      }
      case 'visual': {
        const targets = op.sceneId ? [op.sceneId] : scenes.map(s => s.id);
        if (op.artDirection !== undefined) { creative.visual.artDirection = op.artDirection; }
        if (op.era !== undefined) creative.visual.era = op.era;
        if (op.palette !== undefined) creative.visual.palette = op.palette;
        if (op.description !== undefined) creative.visual.description = op.description;
        if (op.background !== undefined && op.sceneId === undefined) creative.visual.background = op.background;
        if (op.lighting !== undefined && op.sceneId === undefined) creative.visual.lighting = op.lighting;
        let applied = 0;
        for (const sid of targets) {
          const scene = sceneById(sid);
          if (!scene) { warnings.push(`visual: scene "${sid}" not found`); continue; }
          if (protectedScenes.has(sid) || preserveSpec.scenes.has(sid)) { warnings.push(`visual: scene "${sid}" is protected; skipped`); continue; }
          const dir = isObj(creative.sceneDirections[sid]) ? { ...creative.sceneDirections[sid] } : {};
          let sceneChanged = false;
          if (op.location !== undefined) { if (scene.location !== op.location) sceneChanged = true; scene.location = op.location; delete dir.backdrop; delete dir.vectorArt; }
          if (op.lighting !== undefined) { if (scene.lighting !== op.lighting) sceneChanged = true; scene.lighting = op.lighting; delete dir.backdrop; }
          if (op.background !== undefined) { dir.backdropPrompt = op.background; delete dir.backdrop; delete dir.vectorArt; sceneChanged = true; }
          if (op.artDirection !== undefined) { dir.artDirection = op.artDirection; sceneChanged = true; }
          if (sceneChanged || op.sceneId === undefined) {
            creative.sceneDirections[sid] = dir;
            scene.backdropStale = true;
            affectedScenes.add(sid);
            applied++;
          }
        }
        requiresRebuild = true;
        const what = ['location', 'lighting', 'background', 'artDirection', 'era', 'palette', 'description'].filter(k => op[k] !== undefined);
        changed.push({ op: 'visual', target: op.sceneId ?? 'all', detail: `Updated ${what.join(', ')} on ${applied} scene(s)` });
        break;
      }

      // ------------------------------------------------------------------ sound
      case 'sound': {
        const trackKind = op.target === 'alarm' || op.target === 'jingle' ? 'sfx' : op.target;
        if (trackLocked(lockedTracks, trackKind) || trackLocked(lockedTracks, op.target)) {
          warnings.push(`sound: ${op.target} track is locked; skipped`);
          changed.push({ op: 'sound', target: op.target, detail: 'skipped (locked track)' });
          break;
        }
        if (op.target === 'voice' && op.action !== 'remove') { warnings.push('sound: voice synthesis is disabled; skipped'); break; }
        const containers = soundContainers(creative, op.action === 'add' || op.action === 'adjust');
        const sound = isObj(creative.sound) ? creative.sound : (creative.sound = {});
        if (op.action === 'remove') {
          let removed = 0;
          const recipeForTarget = op.target === 'jingle' ? 'commercial_jingle_sting' : op.target === 'alarm' ? 'oven_timer_beep' : null;
          for (const arr of soundContainers(creative, false)) {
            for (let i = arr.length - 1; i >= 0; i--) {
              if (cueMatches(arr[i], op.target, op)) { arr.splice(i, 1); removed++; }
            }
          }
          if (op.target === 'music') {
            if (isObj(sound.music)) sound.music.enabled = false; else sound.music = { enabled: false };
            if (sound.recipe && (String(sound.recipe).startsWith('music_') || categoryOf(sound.recipe) === 'music')) delete sound.recipe;
            sound.removeMusic = true;
          } else if (op.target === 'voice') {
            sound.voice = { enabled: false };
          } else {
            if (isObj(sound[op.target])) sound[op.target].enabled = false;
            else sound[op.target] = { enabled: false };
            if (recipeForTarget && sound.recipe === recipeForTarget) delete sound.recipe;
          }
          if (op.target === 'all') sound.enabled = false;
          requiresRebuild = true;
          changed.push({ op: 'sound', target: op.target, detail: `Removed ${removed} ${op.target} cue(s)${op.target === 'music' ? '; music disabled for future builds' : ''}` });
        } else if (op.action === 'add') {
          const recipeId = op.recipe ?? (op.target === 'ambience' ? recipeForLocation(op.sceneId ? sceneById(op.sceneId)?.location ?? 'studio' : scenes[0]?.location ?? 'studio') : DEFAULT_RECIPES[op.target] ?? 'impact_thud');
          let recipe = null;
          try { recipe = getRecipe(recipeId); } catch { warnings.push(`sound: unknown recipe "${recipeId}"; skipped`); break; }
          const kind = op.target === 'music' || op.target === 'jingle' ? 'music' : op.target === 'ambience' ? 'ambience' : 'sfx';
          let gain = op.target === 'music' || op.target === 'jingle' ? -6 : 0;
          let duration;
          try { duration = recipeDuration(recipeId, {}); } catch { duration = recipe.duration; }
          const cue = { recipe: recipe.id, at: 0, gain, label: (op.label ?? (op.target === 'music' ? 'Background music' : op.target === 'ambience' ? 'Ambience' : op.target === 'jingle' ? 'Jingle' : op.target === 'alarm' ? 'Alarm' : 'Sound effect')).slice(0, 80) };
          if (recipe.loop) { cue.loop = true; cue.duration = duration; }
          if (Array.isArray(sound.cues)) sound.cues.push(cue);
          else if (Array.isArray(sound.soundCues)) sound.soundCues.push(cue);
          else if (Array.isArray(creative.soundCues)) creative.soundCues.push(cue);
          else sound.cues = [cue];
          if (kind === 'music' && isObj(sound.music)) { sound.music.enabled = true; }
          requiresRebuild = true;
          changed.push({ op: 'sound', target: op.target, detail: `Added ${op.target} cue (${recipe.id})` });
        } else {
          let adjusted = 0;
          for (const arr of soundContainers(creative, false)) for (const cue of arr) {
            if (cueMatches(cue, op.target, op)) { fixGainValue(cue, op.gain); adjusted++; }
          }
          if (!adjusted) warnings.push(`sound: no ${op.target} cues found to adjust`);
          requiresRebuild = true;
          changed.push({ op: 'sound', target: op.target, detail: `Adjusted ${adjusted} ${op.target} cue(s) by ${op.gain}×` });
        }
        break;
      }

      // --------------------------------------------------------------- graphics
      case 'graphics': {
        if (trackLocked(lockedTracks, 'graphics')) {
          warnings.push('graphics: the graphics track is locked; skipped');
          changed.push({ op: 'graphics', target: op.cueType, detail: 'skipped (locked track)' });
          break;
        }
        if (!isObj(creative.graphics)) creative.graphics = {};
        const { op: _op, ...edit } = op;
        const g = creative.graphics;
        // Remembered so later rebuilds keep the request. The newest one wins.
        const same = e => e.cueType === edit.cueType && (e.sceneId ?? null) === (edit.sceneId ?? null);
        const settled = edit.action === 'remove' ? (Array.isArray(g.edits) ? g.edits : []).filter(e => !same(e) && !(edit.cueType === 'all' && !edit.sceneId)) : (Array.isArray(g.edits) ? g.edits : []).filter(e => !(same(e) && e.action === 'remove'));
        g.edits = [...settled, edit].slice(-40);
        changed.push({ op: 'graphics', target: op.sceneId ?? op.cueType, detail: `${op.action === 'add' ? 'Add' : op.action === 'remove' ? 'Remove' : 'Change'} ${op.cueType === 'all' ? 'the graphics' : `the ${op.cueType} graphic`}${op.sceneId ? ` in ${op.sceneId}` : ''}` });
        break;
      }

      // ----------------------------------------------------------------- timing
      case 'timing': {
        const factor = op.factor;
        const sceneIdFilter = op.sceneId ?? op.lineRange?.sceneId ?? null;
        if (sceneIdFilter && (protectedScenes.has(sceneIdFilter) || preserveSpec.scenes.has(sceneIdFilter))) {
          warnings.push(`timing: scene "${sceneIdFilter}" is protected; skipped`);
          changed.push({ op: 'timing', target: sceneIdFilter, detail: 'skipped (protected)' });
          break;
        }
        let globalIndex = 0, changedLines = 0;
        const targetScenes = sceneIdFilter ? [sceneById(sceneIdFilter)].filter(Boolean) : scenes;
        for (const scene of scenes) {
          const inTarget = targetScenes.includes(scene);
          for (let localIndex = 0; localIndex < (scene.lines ?? []).length; localIndex++, globalIndex++) {
            if (!inTarget) continue;
            if (op.lineRange) {
              const idxForRange = (op.lineRange.sceneId || op.sceneId) ? localIndex : globalIndex;
              if (idxForRange < op.lineRange.start || idxForRange > op.lineRange.end) continue;
            }
            const line = scene.lines[localIndex];
            const before = Number.isFinite(line.duration) ? line.duration : 3;
            const next = clamp(round1(before * factor), 1, 30);
            if (next !== before) { line.duration = next; changedLines++; touchedScenes.add(scene.id); affectedScenes.add(scene.id); }
          }
        }
        requiresRebuild = true;
        changed.push({ op: 'timing', target: sceneIdFilter ?? (op.lineRange ? `lines ${op.lineRange.start}-${op.lineRange.end}` : 'all'), detail: `Scaled ${changedLines} line duration(s) by ${factor}×` });
        break;
      }

      // -------------------------------------------------------------- animation
      case 'animation': {
        animationOnly = true;
        creative.animation = { mode: op.mode, only: op.mode === 'animation_only', ...(op.sceneId ? { sceneId: op.sceneId } : {}), ...(op.instruction ? { instruction: op.instruction } : {}) };
        const targets = op.sceneId ? [op.sceneId] : scenes.map(s => s.id);
        for (const sid of targets) if (sceneById(sid)) {
          if (protectedScenes.has(sid) || preserveSpec.scenes.has(sid)) continue;
          affectedScenes.add(sid);
          const dir = isObj(creative.sceneDirections[sid]) ? { ...creative.sceneDirections[sid] } : {};
          dir.reperformance = true;
          creative.sceneDirections[sid] = dir;
        }
        requiresRebuild = true;
        changed.push({ op: 'animation', target: op.sceneId ?? 'all', detail: `${op.mode === 'redo' ? 'Re-run' : 'Update'} animation/performance only; dialogue untouched` });
        break;
      }

      // ---------------------------------------------------------------- misc
      case 'preserve': {
        changed.push({ op: 'preserve', target: [op.ending ? 'ending' : null, op.scenes?.length ? `scenes:${op.scenes.join(',')}` : null, op.characters?.length ? `characters:${op.characters.join(',')}` : null].filter(Boolean).join('; '), detail: 'Preservation constraint recorded' });
        break;
      }
      case 'running_joke': {
        if (!Array.isArray(creative.runningJokes)) creative.runningJokes = [];
        const entry = { text: op.text, ...(op.sceneId ? { sceneId: op.sceneId } : {}), ...(op.characterId ? { characterId: op.characterId } : {}) };
        if (!creative.runningJokes.some(j => j.text === entry.text)) creative.runningJokes.push(entry);
        if (Array.isArray(creative.concept.runningJokes)) { if (!creative.concept.runningJokes.some(j => (typeof j === 'string' ? j : j.text) === op.text)) creative.concept.runningJokes.push(op.text); }
        else creative.concept.runningJokes = [op.text];
        if (op.sceneId) {
          const scene = sceneById(op.sceneId);
          if (scene) {
            scene.notes = [...(Array.isArray(scene.notes) ? scene.notes : []), op.text];
            affectedScenes.add(op.sceneId);
          }
        }
        changed.push({ op: 'running_joke', target: op.sceneId ?? 'creative', detail: `Added running joke: ${op.text}` });
        break;
      }
      case 'improve': {
        if (!Array.isArray(creative.directives)) creative.directives = [];
        if (!creative.directives.includes(op.instruction)) creative.directives.push(op.instruction);
        for (const s of scenes) affectedScenes.add(s.id);
        requiresRebuild = true;
        requiresModelRewrite = true;
        changed.push({ op: 'improve', target: 'all', detail: `Polish directive recorded: ${op.instruction}` });
        break;
      }
      case 'undo': {
        undo = true;
        changed.push({ op: 'undo', target: 'versions', detail: 'Undo is handled by version history' });
        break;
      }
      default:
        warnings.push(`Unsupported operation "${op.op}"`);
    }
  }

  // Keep outline.scenes mirrored to the screenplay metadata.
  creative.outline = {
    ...(isObj(creative.outline) ? creative.outline : {}),
    scenes: scenes.map(s => ({ id: s.id, title: s.title ?? s.id, location: s.location, ...(s.lighting ? { lighting: s.lighting } : {}), ...(s.kind ? { kind: s.kind } : {}), ...(s.description ? { description: s.description } : {}), cast: Array.isArray(s.cast) ? s.cast : castOfLines(s.lines ?? []), lineCount: s.lines?.length ?? 0, ...(s.needsWriting ? { needsWriting: true } : {}) })),
  };

  // Evidence of untouched material (hashes computed over the post-plan state and compared to the pre-plan snapshot).
  const preserved = [];
  scenes.forEach((scene) => {
    const before = beforeScenes.get(scene.id);
    if (!before) return;
    const after = linesHash(scene.lines);
    if (!touchedScenes.has(scene.id) && before.hash === after.hash && before.count === after.count) {
      preserved.push({ what: `scene:${scene.id}`, sceneId: scene.id, lines: after.count, hash: after.hash, reason: 'not targeted' });
      if (scene.id === originalLastSceneId && !endingTargeted && originalLastHash?.hash === after.hash) {
        preserved.push({ what: 'ending', sceneId: scene.id, lines: after.count, hash: after.hash, reason: 'ending not targeted' });
      }
    }
  });
  if (animationOnly) {
    const all = linesHash(scenes.flatMap(s => s.lines ?? []));
    preserved.push({ what: 'dialogue', lines: all.count, hash: all.hash, reason: 'animation-only revision keeps dialogue' });
  }
  for (const ch of characters) {
    const before = beforeChars.get(ch.id);
    if (!before) continue;
    if (JSON.stringify(before) === JSON.stringify({ name: ch.name, role: ch.role, appearance: ch.appearance, personality: ch.personality, description: ch.description })) {
      preserved.push({ what: `character:${ch.id}`, characterId: ch.id, reason: 'unchanged' });
    }
  }
  if (preserveSpec.ending) {
    const last = scenes[scenes.length - 1];
    if (last) preserved.push({ what: 'ending', sceneId: last.id, ...linesHash(last.lines), reason: 'preserved by plan' });
  }
  for (const sid of preserveSpec.scenes) { const s = sceneById(sid); if (s) preserved.push({ what: `scene:${sid}`, sceneId: sid, ...linesHash(s.lines), reason: 'preserved by plan' }); }
  for (const cid of preserveSpec.characters) preserved.push({ what: `character:${cid}`, characterId: cid, reason: 'preserved by plan' });

  creative.revisionPlan = plan;
  const needsWritingList = [...needsWriting];
  let summary;
  if (undo) summary = 'Undo requested: no creative changes were applied; restore the previous version.';
  else if (!changed.length) summary = 'No creative changes were applied.';
  else {
    summary = changed.filter(c => !/skipped/.test(c.detail)).map(c => c.detail).join('; ') + '.';
    if (affectedScenes.size) summary += ` Affected scenes: ${[...affectedScenes].join(', ')}.`;
    if (needsWritingList.length) summary += ` Needs writing: ${needsWritingList.join(', ')}.`;
    if (warnings.length) summary += ` Warnings: ${warnings.join('; ')}.`;
  }
  const outcomes = verifyRevisionOutcomes(project, { creative, changed, summary }, plan);
  return {
    creative, changed, preserved, affectedScenes: [...affectedScenes], requiresRebuild, needsWriting: needsWritingList,
    warnings, summary, animationOnly, undo, preservedSpec, requiresModelRewrite, outcomes,
    success: Boolean(undo || (changed.length && outcomes.ok)),
  };
}

export function verifyRevisionOutcomes(beforeProject, afterResult, planOrText) {
  const before = beforeProject?.creative || beforeProject || {};
  const after = afterResult?.creative || afterResult || {};
  const text = typeof planOrText === 'string'
    ? planOrText
    : [planOrText?.intent, planOrText?.summary, JSON.stringify(planOrText?.operations || [])].filter(Boolean).join(' ');
  const intents = typeof planOrText === 'string' ? detectRevisionIntent(planOrText).intents : (planOrText?.operations || detectRevisionIntent(text).intents);
  const checks = [];
  const beforeScenes = before.screenplay?.scenes || [];
  const afterScenes = after.screenplay?.scenes || [];
  const beforeChars = before.characters || [];
  const afterChars = after.characters || [];
  const changed = afterResult?.changed || [];

  const add = (id, ok, evidence) => checks.push({ id, ok, evidence });
  if (!changed.length && !(afterResult?.undo)) {
    add('observable-change', false, 'No observable creative change was applied.');
  } else {
    add('observable-change', true, changed.length ? `${changed.length} creative change(s) recorded.` : 'Undo requested.');
  }

  const wantsReplace = /\breplace|swap|recast\b/i.test(text) || intents.some(i => i.op === 'character.replace' || i.type === 'replace_character');
  if (wantsReplace) {
    const beforeDesc = JSON.stringify(beforeChars.map(c => [c.id, c.name, c.role, c.description, c.appearance]));
    const afterDesc = JSON.stringify(afterChars.map(c => [c.id, c.name, c.role, c.description, c.appearance]));
    add('character-replace', beforeDesc !== afterDesc, beforeDesc !== afterDesc ? 'Cast identity or description changed.' : 'Character replacement produced no cast change.');
  }
  const wantsNight = /\bnight/i.test(text) || intents.some(i => i.lighting === 'night' || i.op === 'visual');
  if (wantsNight && /\bnight|darker/i.test(text)) {
    const night = afterScenes.some(s => s.lighting === 'night') || after.visual?.lighting === 'night';
    add('lighting-night', night, night ? 'At least one scene is lit for night.' : 'Night lighting was requested but scenes are not night.');
  }
  const wantsPreserve = /\bkeep the script/i.test(text) || intents.some(i => i.type === 'preserve_script' || i.mode === 'animation_only');
  if (wantsPreserve) {
    const same = JSON.stringify(beforeScenes.map(s => (s.lines || []).map(l => l.text))) === JSON.stringify(afterScenes.map(s => (s.lines || []).map(l => l.text)));
    add('preserve-script', same, same ? 'Authored dialogue is unchanged.' : 'Dialogue changed despite a keep-the-script request.');
  }
  const ok = checks.every(c => c.ok);
  return { ok, checks, falseSuccess: !ok };
}

function commercialScaffold(op, characters) {
  const kind = op.kind === 'psa' ? 'psa' : 'commercial';
  const names = (characters ?? []).filter(c => c?.name).slice(0, 2).map(c => c.name);
  const lead = names[0] ?? 'Announcer';
  const second = names[1] ?? null;
  const topic = op.description || (kind === 'psa' ? 'an important public message' : `this message`);
  const lines = kind === 'psa'
    ? [
        { speaker: lead, text: `A quick public service announcement about ${topic}.`, duration: 3 },
        { speaker: second ?? lead, text: 'Share it with someone who needs to hear it today.', duration: 3 },
        { speaker: lead, text: 'Thank you for listening.', duration: 2 },
      ]
    : [
        { speaker: lead, text: `This break is brought to you with a quick word about ${topic}.`, duration: 3 },
        { speaker: second ?? lead, text: 'Ask for it today, and see the difference for yourself.', duration: 3 },
        { speaker: lead, text: `${String(op.title ?? (kind === 'psa' ? 'Public Service Announcement' : 'Commercial'))}.`, duration: 2 },
      ];
  return lines.map(l => ({ ...l, duration: clamp(round1(l.duration), 1, 30), scaffold: true }));
}

// ---------------------------------------------------------------------------
// applyToEpisode (direct episode-level edits)
// ---------------------------------------------------------------------------

function uniqueCueId(used, base) {
  let id = base, n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

export function applyToEpisode(episodeInput, planInput, project = {}, opts = {}) {
  const plan = normalizeRevisionPlan(planInput, project);
  const original = validateEpisode(structuredClone(episodeInput));
  let ep = structuredClone(original);
  const { chars: protectedChars, scenes: protectedScenes, tracks: lockedTracks } = protectedSets(project, opts);
  const preserveSpec = { ending: Boolean(plan.preserve?.ending), scenes: new Set(plan.preserve?.scenes ?? []), characters: new Set(plan.preserve?.characters ?? []) };
  for (const op of plan.operations) if (op.op === 'preserve') {
    if (op.ending) preserveSpec.ending = true;
    for (const id of op.scenes ?? []) preserveSpec.scenes.add(id);
    for (const id of op.characters ?? []) preserveSpec.characters.add(id);
  }
  const changed = [], warnings = [], affectedScenes = new Set(), needsWriting = new Set();
  let requiresRebuild = false, animationOnly = false;
  const beforeScenes = new Map((ep.stage?.scenes ?? []).map(s => [s.id, linesHash(ep.lines.filter(l => l.sceneId === s.id))]));
  const touchedScenes = new Set();
  const beforeDialogue = linesHash(ep.lines);
  let endingTargeted = false;

  const stage = ep.stage;
  const actors = stage?.actors ?? [];
  const sceneOf = id => stage?.scenes?.find(s => s.id === id);
  const actorForCharacter = (charId) => {
    const ch = charactersOf(project).find(c => c.id === charId);
    return actors.find(a => a.characterId === charId) ?? (ch ? actors.find(a => lower(a.name) === lower(ch.name)) : null);
  };
  const actorForLineSpeaker = (line) => {
    const chars = charactersOf(project);
    const key = line.characterId ?? line.speaker;
    const ch = chars.find(c => c.id === key) ?? chars.find(c => lower(c.name) === lower(key));
    if (ch) return actors.find(a => a.characterId === ch.id) ?? actors.find(a => lower(a.name) === lower(ch.name)) ?? null;
    return actors.find(a => lower(a.name) === lower(key)) ?? null;
  };
  const buildEpisodeLines = (rawLines, sceneId) => rawLines.map(raw => {
    const actor = actorForLineSpeaker(raw);
    if (!actor) throw new Error(`speaker "${raw.speaker ?? raw.characterId}" has no actor in the episode stage`);
    const duration = clamp(round1(Number.isFinite(raw.duration) ? raw.duration : 3), 1, 30);
    const line = { speaker: actors.indexOf(actor), actorId: actor.id, text: raw.text, duration, sceneId, shot: 'auto' };
    if (raw.silent) line.silent = true;
    const emotion = raw.emotion && emotions.includes(raw.emotion) ? raw.emotion : null;
    if (emotion) line.direction = { [actor.id]: { emotion } };
    return line;
  });
  const replaceSceneLines = (sceneId, rawLines, mode) => {
    const existingIdx = ep.lines.map((l, i) => l.sceneId === sceneId ? i : -1).filter(i => i >= 0);
    const built = buildEpisodeLines(rawLines, sceneId);
    if (mode === 'ending') {
      const k = built.length;
      const replacing = existingIdx.length >= k ? new Set(existingIdx.slice(existingIdx.length - k)) : new Set(existingIdx);
      const first = existingIdx.length >= k ? existingIdx[existingIdx.length - k] : (existingIdx[0] ?? ep.lines.length);
      const result = [];
      let inserted = false;
      ep.lines.forEach((l, i) => {
        if (replacing.has(i)) { if (!inserted) { result.push(...built); inserted = true; } return; }
        if (!inserted && i > first) { result.push(...built); inserted = true; }
        result.push(l);
      });
      if (!inserted) result.push(...built);
      ep.lines = result;
    } else {
      const first = existingIdx[0];
      const kept = ep.lines.filter(l => l.sceneId !== sceneId);
      const insertAt = first === undefined ? kept.length : Math.min(first, kept.length);
      kept.splice(insertAt, 0, ...built);
      ep.lines = kept;
    }
  };

  for (const op of plan.operations) {
    switch (op.op) {
      case 'character.rename': {
        const ch = charactersOf(project).find(c => c.id === op.characterId);
        if (protectedChars.has(op.characterId) || preserveSpec.characters.has(op.characterId)) { warnings.push(`character.rename: "${op.characterId}" is protected; skipped`); break; }
        const actor = actorForCharacter(op.characterId);
        if (!actor) { warnings.push(`character.rename: no actor for "${op.characterId}" in episode; rebuild required`); requiresRebuild = true; break; }
        const old = actor.name;
        actor.name = op.name;
        changed.push({ op: 'character.rename', target: op.characterId, detail: `Renamed actor "${old}" → "${op.name}"` });
        break;
      }
      case 'character.update':
      case 'character.replace': {
        const cid = op.op === 'character.update' ? op.characterId : op.characterId;
        if (protectedChars.has(cid) || preserveSpec.characters.has(cid)) { warnings.push(`${op.op}: "${cid}" is protected; skipped`); break; }
        const actor = actorForCharacter(cid);
        if (!actor) { warnings.push(`${op.op}: no actor for "${cid}" in episode; rebuild required`); requiresRebuild = true; break; }
        const src = op.op === 'character.replace' ? op.character : op;
        const details = [];
        if (src.name && src.name !== actor.name) { const old = actor.name; actor.name = src.name; details.push(`name ${old} → ${src.name}`); }
        if (src.role !== undefined) { actor.role = src.role; details.push('role'); }
        if (src.emotion !== undefined && emotions.includes(src.emotion)) { actor.emotion = src.emotion; details.push(`emotion ${src.emotion}`); }
        const acting = src.acting && actingPresets.includes(src.acting) ? src.acting : null;
        for (const line of ep.lines) {
          if (line.actorId !== actor.id) continue;
          if (acting) { line.acting = normalizeActing({ action: acting, reaction: 'auto', intensity: 0.8 }); details.push(`acting ${acting}`); }
          if (src.emotion && emotions.includes(src.emotion)) { line.direction = { ...(line.direction ?? {}), [actor.id]: { ...(line.direction?.[actor.id] ?? {}), emotion: src.emotion } }; }
        }
        for (const scene of stage.scenes) if ((scene.placements ?? []).some(p => p.actorId === actor.id)) affectedScenes.add(scene.id);
        changed.push({ op: op.op, target: cid, detail: `Updated ${unique(details).join(', ') || 'actor metadata'} for "${actor.name}"` });
        break;
      }
      case 'character.remove': {
        if (protectedChars.has(op.characterId) || preserveSpec.characters.has(op.characterId)) { warnings.push(`character.remove: "${op.characterId}" is protected; skipped`); break; }
        const actor = actorForCharacter(op.characterId);
        if (!actor) { warnings.push(`character.remove: no actor for "${op.characterId}" in episode`); break; }
        if (actors.length <= 1) { warnings.push('character.remove: cannot remove the only actor'); break; }
        const reassign = op.reassignTo ? actorForCharacter(op.reassignTo) : null;
        stage.actors = stage.actors.filter(a => a !== actor);
        for (const scene of stage.scenes) {
          scene.placements = (scene.placements ?? []).filter(p => p.actorId !== actor.id);
          for (const prop of scene.props ?? []) if (prop.ownerId === actor.id) delete prop.ownerId;
        }
        const kept = [];
        for (const line of ep.lines) {
          if (line.actorId !== actor.id) { kept.push(line); continue; }
          if (reassign) { line.actorId = reassign.id; kept.push(line); }
        }
        ep.lines = kept;
        if (!ep.lines.length) { warnings.push('character.remove: would leave zero lines; rebuild required'); requiresRebuild = true; }
        changed.push({ op: 'character.remove', target: op.characterId, detail: `Removed actor "${actor.name}" and their lines/placements` });
        break;
      }
      case 'character.add': {
        warnings.push('character.add: new character needs staging and dialogue from the builder; rebuild required');
        requiresRebuild = true;
        changed.push({ op: 'character.add', target: op.character.name, detail: 'deferred to rebuild' });
        break;
      }
      case 'sound': {
        const trackKind = op.target === 'alarm' || op.target === 'jingle' ? 'sfx' : op.target;
        if (trackLocked(lockedTracks, trackKind) || trackLocked(lockedTracks, op.target)) { warnings.push(`sound: ${op.target} track is locked; skipped`); break; }
        const cues = Array.isArray(ep.soundCues) ? ep.soundCues : [];
        if (op.action === 'remove') {
          const before = cues.length;
          ep.soundCues = cues.filter(c => !cueMatches(c, op.target, op));
          const removed = before - ep.soundCues.length;
          if (op.target === 'music') {
            if (ep.sound && ep.sound.recipe && String(ep.sound.recipe).startsWith('music_')) { const { recipe, ...rest } = ep.sound; ep.sound = rest; }
            changed.push({ op: 'sound', target: 'music', detail: `Removed ${removed} music sound cue(s)` });
          } else if (op.target === 'all') {
            ep.soundCues = [];
            changed.push({ op: 'sound', target: 'all', detail: 'Removed all sound cues' });
          } else changed.push({ op: 'sound', target: op.target, detail: `Removed ${removed} ${op.target} sound cue(s)` });
        } else if (op.action === 'add') {
          const recipeId = op.recipe ?? (op.target === 'ambience' ? recipeForLocation(sceneOf(op.sceneId)?.location ?? stage?.scenes?.[0]?.location ?? 'studio') : DEFAULT_RECIPES[op.target] ?? 'impact_thud');
          let recipe = null;
          try { recipe = getRecipe(recipeId); } catch { warnings.push(`sound: unknown recipe "${recipeId}"`); break; }
          if (cues.length >= 100) { warnings.push('sound: cue track is full (100 max)'); break; }
          if (ep.soundCues === undefined) ep.soundCues = [];
          let natural = recipe.duration ?? 2;
          try { natural = recipeDuration(recipeId, {}); } catch { /* default */ }
          const kind = op.target === 'music' ? 'music' : op.target === 'ambience' ? 'ambience' : 'sfx';
          const label = (op.label ?? (op.target === 'music' ? 'Background music' : op.target === 'ambience' ? 'Ambience' : op.target === 'jingle' ? 'Jingle' : op.target === 'alarm' ? 'Alarm' : 'Sound effect')).slice(0, 80);
          const used = new Set(ep.soundCues.map(c => c.id));
          const cue = { id: uniqueCueId(used, `rev-${recipe.id}`.slice(0, 40)), kind, label, start: 0, duration: Math.round(clamp(natural, 0.1, 15000) * 1000) / 1000, gain: kind === 'music' ? 0.5 : 1, recipe: recipe.id, loop: Boolean(recipe.loop) };
          ep.soundCues.push(cue);
          changed.push({ op: 'sound', target: op.target, detail: `Added ${op.target} cue ${recipe.id}` });
        } else {
          let n = 0;
          for (const cue of ep.soundCues ?? []) if (cueMatches(cue, op.target, op)) { fixGainValue(cue, op.gain); n++; }
          if (!n) warnings.push(`sound: no ${op.target} cues found to adjust`);
          changed.push({ op: 'sound', target: op.target, detail: `Adjusted ${n} ${op.target} cue(s) by ${op.gain}×` });
        }
        break;
      }
      case 'timing': {
        const sceneIdFilter = op.sceneId ?? op.lineRange?.sceneId ?? null;
        if (sceneIdFilter && (protectedScenes.has(sceneIdFilter) || preserveSpec.scenes.has(sceneIdFilter))) { warnings.push(`timing: scene "${sceneIdFilter}" is protected; skipped`); break; }
        const perScene = new Map();
        ep.lines.forEach((line, idx) => {
          if (sceneIdFilter && line.sceneId !== sceneIdFilter) return;
          if (op.lineRange) {
            const localIdx = perScene.get(line.sceneId) ?? 0;
            const idxForRange = sceneIdFilter ? localIdx : idx;
            if (idxForRange < op.lineRange.start || idxForRange > op.lineRange.end) { perScene.set(line.sceneId, localIdx + 1); return; }
            perScene.set(line.sceneId, localIdx + 1);
          }
          const before = line.duration;
          const next = clamp(round1(before * op.factor), 1, 30);
          if (next !== before) { line.duration = next; touchedScenes.add(line.sceneId); affectedScenes.add(line.sceneId); }
        });
        changed.push({ op: 'timing', target: sceneIdFilter ?? (op.lineRange ? `lines ${op.lineRange.start}-${op.lineRange.end}` : 'all'), detail: `Scaled line durations by ${op.factor}×` });
        break;
      }
      case 'visual': {
        const targets = op.sceneId ? [op.sceneId] : (stage?.scenes ?? []).map(s => s.id);
        let applied = 0;
        if (op.artDirection !== undefined) { ep.artDirection = op.artDirection; changed.push({ op: 'visual', target: 'episode', detail: `artDirection → ${op.artDirection}` }); }
        for (const sid of targets) {
          const scene = sceneOf(sid);
          if (!scene) { warnings.push(`visual: scene "${sid}" not found`); continue; }
          if (protectedScenes.has(sid) || preserveSpec.scenes.has(sid)) { warnings.push(`visual: scene "${sid}" is protected; skipped`); continue; }
          let hit = false;
          if (op.lighting !== undefined) { scene.lighting = op.lighting; hit = true; }
          if (op.location !== undefined) { scene.location = op.location; delete scene.backdrop; hit = true; }
          if (op.background !== undefined) { delete scene.backdrop; requiresRebuild = true; hit = true; }
          if (op.artDirection !== undefined) hit = true;
          if (hit) { applied++; affectedScenes.add(sid); }
        }
        changed.push({ op: 'visual', target: op.sceneId ?? 'all', detail: `Updated visuals on ${applied} scene(s)${op.background !== undefined ? '; backdrop needs regeneration' : ''}` });
        break;
      }
      case 'tone': {
        changed.push({ op: 'tone', target: op.sceneId ?? 'all', detail: `Tone ${op.tone} requires rewritten dialogue; rebuild required` });
        requiresRebuild = true;
        for (const sid of (op.sceneId ? [op.sceneId] : (stage?.scenes ?? []).map(s => s.id))) if (sceneOf(sid)) affectedScenes.add(sid);
        break;
      }
      case 'improve': {
        changed.push({ op: 'improve', target: 'all', detail: 'General polish requires rewritten dialogue; rebuild required' });
        requiresRebuild = true;
        for (const s of stage?.scenes ?? []) affectedScenes.add(s.id);
        break;
      }
      case 'animation': {
        animationOnly = true;
        requiresRebuild = true;
        for (const sid of (op.sceneId ? [op.sceneId] : (stage?.scenes ?? []).map(s => s.id))) if (sceneOf(sid)) { affectedScenes.add(sid); }
        if (wantsAnimatedZoom(op.instruction || '')) {
          const zoomed = applyAnimatedCameraZoom(ep, { dramatic: /\bdramatic|crash\b/i.test(op.instruction || '') });
          ep.lines = zoomed.lines;
        }
        changed.push({ op: 'animation', target: op.sceneId ?? 'all', detail: `${op.mode} re-performance requested; dialogue untouched` });
        break;
      }
      case 'scene.replace':
      case 'scene.rewrite': {
        const scene = sceneOf(op.sceneId);
        if (!scene) { warnings.push(`${op.op}: scene "${op.sceneId}" not found`); break; }
        if (protectedScenes.has(op.sceneId) || preserveSpec.scenes.has(op.sceneId)) { warnings.push(`${op.op}: scene "${op.sceneId}" is protected; skipped`); break; }
        if (op.lines) {
          try {
            replaceSceneLines(op.sceneId, op.lines, 'replace');
            if (op.title) scene.name = op.title.slice(0, 100);
            if (op.location) { scene.location = op.location; delete scene.backdrop; }
            if (op.lighting) scene.lighting = op.lighting;
            touchedScenes.add(op.sceneId); affectedScenes.add(op.sceneId);
            changed.push({ op: op.op, target: op.sceneId, detail: `Replaced scene lines with ${op.lines.length} supplied line(s)` });
          } catch (err) { warnings.push(`${op.op}: ${err.message}; rebuild required`); requiresRebuild = true; needsWriting.add(op.sceneId); affectedScenes.add(op.sceneId); }
        } else {
          if (op.title) scene.name = op.title.slice(0, 100);
          if (op.location) { scene.location = op.location; delete scene.backdrop; }
          if (op.lighting) scene.lighting = op.lighting;
          needsWriting.add(op.sceneId); affectedScenes.add(op.sceneId); requiresRebuild = true;
          changed.push({ op: op.op, target: op.sceneId, detail: `Scene needs writing (${op.instruction ?? op.description ?? 'instruction'})` });
        }
        break;
      }
      case 'ending.rewrite': {
        const last = stage?.scenes?.[stage.scenes.length - 1];
        if (!last) { warnings.push('ending.rewrite: no scenes'); break; }
        if (preserveSpec.ending) { warnings.push('ending.rewrite skipped because the plan preserves the ending'); changed.push({ op: 'ending.rewrite', target: last.id, detail: 'skipped (ending preserved)' }); break; }
        if (protectedScenes.has(last.id) || preserveSpec.scenes.has(last.id)) { warnings.push(`ending.rewrite: scene "${last.id}" is protected; skipped`); break; }
        endingTargeted = true;
        if (op.lines) {
          try {
            replaceSceneLines(last.id, op.lines, 'ending');
            touchedScenes.add(last.id); affectedScenes.add(last.id);
            changed.push({ op: 'ending.rewrite', target: last.id, detail: `Replaced final ${op.lines.length} line(s) of "${last.name ?? last.id}"` });
          } catch (err) { warnings.push(`ending.rewrite: ${err.message}; rebuild required`); requiresRebuild = true; needsWriting.add(last.id); affectedScenes.add(last.id); }
        } else {
          needsWriting.add(last.id); affectedScenes.add(last.id); requiresRebuild = true;
          changed.push({ op: 'ending.rewrite', target: last.id, detail: `Ending flagged for rewriting: ${op.instruction ?? 'rewrite ending'}` });
        }
        break;
      }
      case 'scene.remove':
      case 'scene.add':
      case 'scene.move': {
        if (op.sceneId) affectedScenes.add(op.sceneId);
        requiresRebuild = true;
        changed.push({ op: op.op, target: op.sceneId ?? op.title ?? 'new', detail: 'Structural change requires rebuilding the episode' });
        break;
      }
      case 'graphics': {
        if (trackLocked(lockedTracks, 'graphics')) { warnings.push('graphics: the graphics track is locked; skipped'); break; }
        let clock = 0;
        const list = (stage?.scenes ?? []).map(scene => ({ scene, lines: [], start: Infinity, end: 0 }));
        ep.lines.forEach((line, i) => {
          const row = list.find(r => r.scene.id === line.sceneId) ?? list[0];
          if (row) { row.lines.push(i); row.start = Math.min(row.start, clock); row.end = Math.max(row.end, clock + line.duration); }
          clock += line.duration;
        });
        const live = list.filter(r => r.lines.length);
        const brief = graphicsBrief(ep, live, creativeOf(project), project);
        const spans = brief.scenes.map((entry, i) => ({ id: entry.scene.id, start: live[i].start, end: live[i].end, scene: entry.scene, lines: entry.lines }));
        const { op: _op, ...edit } = op;
        const done = applyGraphicsEdits(ep.cues ?? [], [edit], { spans, cast: brief.cast, genre: brief.genre, look: brief.look, title: brief.title, tagline: brief.tagline });
        ep.cues = done.cues;
        for (const detail of done.changed) changed.push({ op: 'graphics', target: op.sceneId ?? op.cueType, detail });
        warnings.push(...done.notes);
        break;
      }
      case 'genre': changed.push({ op: 'genre', target: 'creative', detail: `Genre set to ${op.genre} (metadata only)` }); break;
      case 'audience': changed.push({ op: 'audience', target: 'creative', detail: `Audience set to ${op.audience} (metadata only)` }); break;
      case 'running_joke': changed.push({ op: 'running_joke', target: op.sceneId ?? 'creative', detail: 'Running joke recorded in creative state' }); break;
      case 'preserve': changed.push({ op: 'preserve', target: 'episode', detail: 'Preservation constraint recorded' }); break;
      case 'undo': changed.push({ op: 'undo', target: 'versions', detail: 'Undo handled by version history' }); break;
      default: warnings.push(`Unsupported operation "${op.op}"`);
    }
  }

  // Re-validate (also resyncs cast/speaker indexes from the stage).
  let finalEpisode = ep;
  try { finalEpisode = validateEpisode(structuredClone(ep)); }
  catch (err) {
    warnings.push(`Direct episode edit did not validate (${err.message}); rebuild required`);
    requiresRebuild = true;
    finalEpisode = structuredClone(original);
  }
  ep = finalEpisode;

  // Preserved evidence.
  const preserved = [];
  if (stage) {
    for (const scene of original.stage.scenes) {
      const before = beforeScenes.get(scene.id);
      const after = linesHash(ep.lines.filter(l => l.sceneId === scene.id));
      if (!touchedScenes.has(scene.id) && before && before.hash === after.hash && before.count === after.count) {
        preserved.push({ what: `scene:${scene.id}`, sceneId: scene.id, lines: after.count, hash: after.hash, reason: 'not targeted' });
        if (scene.id === original.stage.scenes[original.stage.scenes.length - 1].id && !endingTargeted) {
          preserved.push({ what: 'ending', sceneId: scene.id, lines: after.count, hash: after.hash, reason: 'ending not targeted' });
        }
      }
    }
  }
  const afterDialogue = linesHash(ep.lines);
  if (animationOnly && beforeDialogue.hash === afterDialogue.hash) preserved.push({ what: 'dialogue', lines: afterDialogue.count, hash: afterDialogue.hash, reason: 'animation-only revision keeps dialogue' });
  if (preserveSpec.ending && original.stage) {
    const lastId = original.stage.scenes[original.stage.scenes.length - 1].id;
    const h = linesHash(ep.lines.filter(l => l.sceneId === lastId));
    preserved.push({ what: 'ending', sceneId: lastId, ...h, reason: 'preserved by plan' });
  }
  const needsWritingList = [...needsWriting];
  let summary = changed.length ? changed.map(c => c.detail).join('; ') + '.' : 'No episode changes were applied.';
  if (needsWritingList.length) summary += ` Needs writing: ${needsWritingList.join(', ')}.`;
  if (warnings.length) summary += ` Warnings: ${warnings.join('; ')}.`;
  return {
    episode: ep, changed, preserved, affectedScenes: [...affectedScenes], requiresRebuild, needsWriting: needsWritingList,
    warnings, summary, animationOnly,
  };
}

export function wantsAnimatedZoom(text) {
  return /\b(zoom[- ]?in|dramatic zoom|camera zoom|push[- ]?in|crash zoom)\b/i.test(String(text ?? ''));
}

export function applyAnimatedCameraZoom(episode, { dramatic = false, endingOnly = false, sceneId = null } = {}) {
  if (!episode || !Array.isArray(episode.lines)) return episode;
  const ep = structuredClone(episode);
  const stage = ep.stage;
  const scenes = Array.isArray(stage?.scenes) ? stage.scenes : [];
  const finalSceneId = sceneId || scenes.at(-1)?.id || ep.lines.at(-1)?.sceneId || null;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  for (const line of ep.lines) {
    if (endingOnly && finalSceneId && line.sceneId && line.sceneId !== finalSceneId) continue;
    const scene = scenes.find(s => s.id === line.sceneId) ?? scenes[0];
    const actorId = line.actorId || scene?.placements?.[0]?.actorId;
    const place = scene?.placements?.find(p => p.actorId === actorId) ?? scene?.placements?.[0];
    const startZoom = 1;
    const endZoom = dramatic ? 1.65 : 1.5;
    const half = 640 / endZoom;
    const halfY = 360 / endZoom;
    const x = clamp(Number.isFinite(place?.x) ? place.x : 640, half, 1280 - half);
    const y = clamp(Number.isFinite(place?.y) ? Math.max(180, place.y - 160) : 360, halfY, 720 - halfY);
    line.camera = {
      easing: 'smooth',
      keyframes: [
        { at: 0, x: 640, y: 360, zoom: startZoom },
        { at: 1, x, y, zoom: endZoom },
      ],
    };
    line.zoom = endZoom;
    if (actorId) line.focus = [actorId];
  }
  return ep;
}
