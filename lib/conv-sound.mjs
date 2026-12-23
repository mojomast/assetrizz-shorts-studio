// Procedural, non-speech sound planning for conversational Director episodes.
// Pure: planSound(episode, project) returns timeline lanes in the
// episode.soundCues schema ({id, kind, label, start, duration, gain, recipe,
// loop?, fadeIn?, fadeOut?, params?, pan?, priority?}); applySound(episode,
// project) returns a cloned episode carrying those lanes. Voice synthesis is
// never planned: every cue is a verified lib/sound-library.mjs recipe on the
// ambience / music / sfx buses.
import { getRecipe, recipeDuration, resolveRecipeParams, catalog } from './sound-library.mjs';
import { normalizeSoundCues } from './tv-timeline.mjs';
import { validateEpisodeSoundCues } from './sound-episode.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
const RECIPES = new Set(catalog().map(r => r.id));

export function hasRecipe(id) { return typeof id === 'string' && RECIPES.has(id); }

// ---- keyword -> recipe mapping ---------------------------------------------

// Location ambience (scene.location vocabulary from lib/scenery-vocabulary.mjs).
export const AMBIENCE_BY_LOCATION = Object.freeze({
  restaurant: 'amb_restaurant', cafe: 'amb_restaurant', library: 'amb_studio_room',
  studio: 'amb_studio_room', apartment: 'amb_studio_room', classroom: 'amb_studio_room',
  kitchen: 'amb_kitchen_room', banquet: 'amb_banquet_hall', park: 'amb_outdoor_park',
  street: 'amb_outdoor_street',
});

// Ambience keyword selection for authored hints / selectRecipe(text).
export const AMBIENCE_RULES = [
  [/awkward silence|crickets|dead air|total silence|no (?:sound|ambience)/i, null],
  [/restaurant|diner|bistro|brasserie|eatery|supper club|busy cafe|cafe crowd|dining room|dining hall/i, 'amb_restaurant'],
  [/banquet|reception hall|gala|ballroom|wedding hall|party hall/i, 'amb_banquet_hall'],
  [/space|spaceship|starship|ship(?:'s)? (?:hum|bridge|engine)|orbit|lunar|moon base|mars|galaxy|cosmos|nebula|sci-?fi|alien|planet|asteroid|star ?ship|warp core|spacecraft/i, 'station_offair_hum'],
  [/newsroom|news desk|press room|broadcast/i, 'amb_newsroom'],
  [/office|newsroom|bureau|bullpen/i, 'amb_office'],
  [/kitchen|galley|diner kitchen|bakery/i, 'amb_kitchen_room'],
  [/abandoned|ghost town|mining town|derelict|empty main street|what remains/i, 'wind_breeze'],
  [/train station|railway|railroad|platform|locomotive|boxcar/i, 'amb_outdoor_street'],
  [/park|garden|forest|meadow|woods/i, 'amb_outdoor_park'],
  [/street|city|alley|sidewalk|downtown|crosswalk|town square/i, 'amb_outdoor_street'],
  [/arena|stadium|crowd|auditorium|game ?show floor|studio audience|town hall|debate stage|live audience/i, 'amb_arena_crowd'],
  [/library|reading room|archive|bookshop|bookstore|study|museum/i, 'amb_studio_room'],
  [/studio|theatre|theater|stage|classroom|school|lab|laboratory|apartment|living room|office|bridge|cockpit/i, 'amb_studio_room'],
];

// Ordered non-speech event rules. `tags` gate dialogue-only scanning (the
// DIALOGUE_TAGS subset) so casual mentions of "door" in conversation do not
// carpet the timeline with sounds; action/prop/sound hints use the full list.
export const EVENT_RULES = [
  { tag: 'awkward silence', pattern: /\b(awkward silence|crickets|dead air|silent beat|uncomfortable silence|stares? in silence|nobody speaks|no one speaks)\b/i, recipe: null, kind: 'silence', gain: 0 },
  { tag: 'plate drop', pattern: /\b((?:drops?|dropped|dropping) (?:the |a |her |his )?(?:plate|dish|platter)|plate (?:falls|drops|shatters|crashes)|wedding cake (?:falls|drops|topples|crashes)|cake (?:falls|drops|topples|smashes))\b/i, recipe: 'kitchen_crash', kind: 'sfx', gain: 0.84, dialogue: true },
  { tag: 'dishwasher steam', pattern: /\b(dishwasher (?:steam|hiss|bursts?|vents?)|steam (?:from|out of) (?:the )?dishwasher|dishwasher.*steam)\b/i, recipe: 'dishwasher_steam', kind: 'sfx', gain: 0.7, dialogue: true },
  { tag: 'dishwasher', pattern: /\b(dishwasher|dish washer)(?:\s+(?:clunks?|hum|runs?|running|starts?|broken|breaks?|down))?\b/i, recipe: 'dishwasher_hum', kind: 'sfx', gain: 0.48, dialogue: false },
  { tag: 'clock chime', pattern: /\b(clock (?:chimes?|strikes?|rings?)|chimes? (?:the hour|eleven|midnight)|strikes? (?:eleven|midnight|the hour))\b/i, recipe: 'gameshow_correct', kind: 'sfx', gain: 0.68, dialogue: true },
  { tag: 'clock tick', pattern: /\b(clock (?:ticks?|ticking)|ticking clock|the clock reaches|11:47|eleven forty[- ]seven)\b/i, recipe: 'gameshow_timer', kind: 'sfx', gain: 0.55, dialogue: true },
  { tag: 'train', pattern: /\b(train (?:arrives?|rumbles?|passes|horn)|locomotive|railway rumble|platform announcement)\b/i, recipe: 'whoosh_slow', kind: 'sfx', gain: 0.58, dialogue: true },
  { tag: 'door slam', pattern: /\b(slams? (?:the |a )?door|door slams?|slam(?:s|med)? (?:shut|the door)|door.*slam)\b/i, recipe: 'door_slam', kind: 'sfx', gain: 0.85, dialogue: true },
  { tag: 'knock', pattern: /\b(knocks?|knocking|rap(?:s|ping)? (?:on|at) the door)\b/i, recipe: 'door_knock', kind: 'sfx', gain: 0.75, dialogue: true },
  { tag: 'door locked', pattern: /\b(locked|jiggle|rattl(?:e|es|ing) (?:the )?(?:handle|door|lock)|stuck door)\b/i, recipe: 'door_locked_rattle', kind: 'sfx', gain: 0.7 },
  { tag: 'door close', pattern: /\b(closes? (?:the |a )?door|door closes?|shuts? (?:the |a )?door)\b/i, recipe: 'door_close', kind: 'sfx', gain: 0.65, dialogue: true },
  { tag: 'door', pattern: /\b(door(?:way)?|opens? (?:the )?door|enters?|entrance|steps? (?:in|inside|through)|walks? in)\b/i, recipe: 'door_open_creak', kind: 'sfx', gain: 0.65, dialogue: false },
  { tag: 'alarm', pattern: /\b(alarm|klaxon|siren|red alert|warnings?|breach|intruder|evacuate|lockdown|time'?s up)\b/i, recipe: 'gameshow_time_up', kind: 'sfx', gain: 0.75, dialogue: true },
  { tag: 'beeps', pattern: /\b(beeps?|beeping|blips?|chirps?|console|scanner|transmission|signal|ping(?:s|ing)?|terminal|keypad|button)\b/i, recipe: 'oven_timer_beep', kind: 'sfx', gain: 0.6, dialogue: true },
  { tag: 'countdown', pattern: /\b(countdown|count(?:ing)? down|self-destruct|ten seconds|timer)\b/i, recipe: 'gameshow_timer', kind: 'sfx', gain: 0.65, dialogue: true },
  { tag: 'buzzer', pattern: /\b(buzz(?:er|es|ing)?|wrong answer|rejected|denied|access denied)\b/i, recipe: 'gameshow_buzzer', kind: 'sfx', gain: 0.65, dialogue: true },
  { tag: 'phone mobile', pattern: /\b(mobile|cell ?phone|smartphone|text(?:s|ed|ing)?|vibrat(?:e|es|ing)|buzz(?:es|ing)? in (?:my|his|her) pocket)\b/i, recipe: 'phone_mobile_buzz', kind: 'sfx', gain: 0.7, dialogue: true },
  { tag: 'phone', pattern: /\b(phone (?:rings?|ringing|is ringing)|rings?|telephone|phone call|answers? the phone|calls? (?:the|a) )\b/i, recipe: 'phone_ring_classic', kind: 'sfx', gain: 0.72, dialogue: true },
  { tag: 'phone hangup', pattern: /\b(hangs? up|hangs? up the phone|call ends|dial tone)\b/i, recipe: 'phone_hangup', kind: 'sfx', gain: 0.6, dialogue: true },
  { tag: 'thunder', pattern: /\b(thunder(?:s|ing|claps?)?|lightning strikes?)\b/i, recipe: 'thunder_roll', kind: 'sfx', gain: 0.78, dialogue: true },
  { tag: 'applause', pattern: /\b(applause|applaud(?:s|ing)?|clap(?:s|ping)?|standing ovation|clapping)\b/i, recipe: 'crowd_applause_small', kind: 'sfx', gain: 0.7, dialogue: true },
  { tag: 'cheer', pattern: /\b(cheer(?:s|ing)?|hooray|whoop(?:s|ing)?|crowd (?:goes wild|erupts))\b/i, recipe: 'crowd_cheer', kind: 'sfx', gain: 0.68, dialogue: true },
  { tag: 'gasp', pattern: /\b(gasp(?:s|ing)?|audience (?:gasps|groans)|crowd gasps)\b/i, recipe: 'crowd_gasp', kind: 'sfx', gain: 0.62, dialogue: true },
  { tag: 'groan', pattern: /\b(groan(?:s|ing)?|crowd groans)\b/i, recipe: 'crowd_groan', kind: 'sfx', gain: 0.6, dialogue: true },
  { tag: 'glass break', pattern: /\b(shatter(?:s|ed|ing)?|glass breaks?|smash(?:es|ed)? (?:the )?glass|breaks? (?:a |the )?glass)\b/i, recipe: 'impact_glass_break', kind: 'sfx', gain: 0.85, dialogue: true },
  { tag: 'crash', pattern: /\b(crash(?:es|ed|ing)?|tumbles?|collapses?|topples?|knocks? over|avalanche of)\b/i, recipe: 'impact_crash', kind: 'sfx', gain: 0.82, dialogue: true },
  { tag: 'kitchen crash', pattern: /\b(pots? (?:clatter|bang|crash)|kitchen (?:crash|chaos)|pans? (?:clatter|clang)|dishes? (?:clatter|smash))\b/i, recipe: 'kitchen_crash', kind: 'sfx', gain: 0.82 },
  { tag: 'pot clatter', pattern: /\b(clatter(?:s|ing)?|bangs? (?:the |a )?(?:pot|pan)|ladle|stockpot)\b/i, recipe: 'pot_clatter', kind: 'sfx', gain: 0.72 },
  { tag: 'explosion', pattern: /\b(explosion|explodes?|blast|boom|detonat(?:e|es|ion))\b/i, recipe: 'impact_boom', kind: 'sfx', gain: 0.9, dialogue: true },
  { tag: 'punch', pattern: /\b(punch(?:es|ed)?|thwack|whack(?:s|ed)?|slap(?:s|ped)?)\b/i, recipe: 'impact_punch', kind: 'sfx', gain: 0.78, dialogue: true },
  { tag: 'metal clang', pattern: /\b(clang(?:s|ing)?|metal (?:rings|hits|clatters)|bangs? (?:on|against) (?:the )?metal)\b/i, recipe: 'impact_metal_clang', kind: 'sfx', gain: 0.75 },
  { tag: 'book drop', pattern: /\b(drops? (?:the |a |a heavy )?book|book (?:falls|drops|thuds)|tome (?:falls|drops))\b/i, recipe: 'book_drop', kind: 'sfx', gain: 0.75, dialogue: true },
  { tag: 'tray drop', pattern: /\b(drops? (?:the |a )?tray|tray (?:falls|drops|clatters)|trays? crash)\b/i, recipe: 'tray_drop', kind: 'sfx', gain: 0.78, dialogue: true },
  { tag: 'drop', pattern: /\b(drops? (?:the |a |an |it|his |her |them |everything |something)|dropped|thud|thumps?|falls? (?:down|over|flat|to the (?:floor|ground))|lands? (?:on|with a thud))\b/i, recipe: 'impact_thud', kind: 'sfx', gain: 0.75, dialogue: false },
  { tag: 'cork', pattern: /\b(cork (?:pops?|pops off)|pops? (?:the |a )?(?:cork|champagne|bottle)|champagne)\b/i, recipe: 'cork_pop', kind: 'sfx', gain: 0.7 },
  { tag: 'glass clink', pattern: /\b(clink(?:s|ing)?|glasses? (?:clink|touch|raise)|toast(?:s|ing)?|cheers!)\b/i, recipe: 'glass_clink', kind: 'sfx', gain: 0.62, dialogue: true },
  { tag: 'cup', pattern: /\b(sets? (?:the |a |her |his )?(?:cup|mug|coffee|tea) down|cup (?:clinks|clatters|rattles)|mug (?:clinks|clatters))\b/i, recipe: 'cup_set_down', kind: 'sfx', gain: 0.6, dialogue: true },
  { tag: 'plate', pattern: /\b(plate(?:s)? (?:clink|clatter|stack)|stack(?:s|ing)? (?:the )?plates)\b/i, recipe: 'plate_clink', kind: 'sfx', gain: 0.6 },
  { tag: 'carton', pattern: /\b(carton|parcel|package|delivery box|crate)\b/i, recipe: 'carton_thump', kind: 'sfx', gain: 0.6 },
  { tag: 'drawer', pattern: /\b(drawer(?:s)?|filing cabinet|rifl(?:e|es|ing) (?:the |through) (?:files|papers|drawer))\b/i, recipe: 'drawer_open', kind: 'sfx', gain: 0.62, dialogue: true },
  { tag: 'drawer close', pattern: /\b(shuts? (?:the )?drawer|closes? (?:the )?drawer|drawer (?:shuts|closes|slams))\b/i, recipe: 'drawer_close', kind: 'sfx', gain: 0.62, dialogue: true },
  { tag: 'paper', pattern: /\b(paper(?:s)? (?:rustl|shuffl)|rustl(?:e|es|ing) (?:the |a |some )?(?:paper|pages?|map)|unfolds? (?:the |a )?(?:map|letter|paper)|turns? (?:the )?page|flips? through)\b/i, recipe: 'paper_rustle', kind: 'sfx', gain: 0.62, dialogue: true },
  { tag: 'paper tear', pattern: /\b(tears? (?:up|the |a )?(?:paper|letter|page|note)|rips? (?:up|the |a )?(?:paper|letter|page))\b/i, recipe: 'paper_tear', kind: 'sfx', gain: 0.65, dialogue: true },
  { tag: 'typing', pattern: /\b(types? (?:on|at|away)|typing|keyboard (?:clacks?|clatters?)|enters? (?:the )?data)\b/i, recipe: 'keyboard_typing', kind: 'sfx', gain: 0.55, dialogue: true },
  { tag: 'chair', pattern: /\b(chair (?:scrapes?|squeaks?|slides?)|scrapes? (?:back )?(?:the |a |her |his )?chair|stands? up|sits? down|takes? a seat)\b/i, recipe: 'chair_scrape', kind: 'sfx', gain: 0.58, dialogue: true },
  { tag: 'switch', pattern: /\b(flicks? (?:the |a )?(?:light|switch)|turns? (?:the )?lights? (?:on|off)|light switch|lights? (?:flicker|go out|snap on))\b/i, recipe: 'light_switch', kind: 'sfx', gain: 0.55 },
  { tag: 'camera', pattern: /\b(camera (?:clicks?|shutter|flashes?)|takes? (?:a )?(?:photo|picture|snapshot)|snaps? (?:a )?photo)\b/i, recipe: 'camera_click', kind: 'sfx', gain: 0.62 },
  { tag: 'kettle', pattern: /\b(kettle (?:whistles?|screams?)|tea kettle)\b/i, recipe: 'kettle_whistle', kind: 'sfx', gain: 0.6 },
  { tag: 'microwave', pattern: /\b(microwave (?:dings?|beeps?)|oven timer|timer dings?)\b/i, recipe: 'oven_timer_beep', kind: 'sfx', gain: 0.6 },
  { tag: 'fridge', pattern: /\b(fridge (?:groans?|hum|door)|refrigerator (?:groans?|opens?|closes?))\b/i, recipe: 'fridge_groan', kind: 'sfx', gain: 0.58 },
  { tag: 'pour', pattern: /\b(pours? (?:a |the |some )?(?:water|coffee|tea|drink|soup)|pouring)\b/i, recipe: 'pouring_water', kind: 'sfx', gain: 0.6, dialogue: true },
  { tag: 'footsteps', pattern: /\b(footsteps?|paces?|pac(?:e|es|ing)|walks? (?:in|out|over|toward|towards|away|across|down|up|to the|into)|stomps?|marches?|approaches?|rushes? (?:in|out|over))\b/i, recipe: 'footsteps_walk', kind: 'sfx', gain: 0.62, dialogue: false },
  { tag: 'footstep single', pattern: /\b(a step|one step|single step|steps? forward|steps? back|takes? a step)\b/i, recipe: null, kind: 'footstep', gain: 0.55 },
  { tag: 'sigh', pattern: /\b(sighs?|exhales?|breathes? (?:in|out) deeply|gasps? for air)\b/i, recipe: null, kind: 'none', gain: 0 },
];

const DIALOGUE_TAGS = new Set(EVENT_RULES.filter(r => r.dialogue && r.recipe).map(r => r.tag));
const RULES_BY_TAG = new Map(EVENT_RULES.map(r => [r.tag, r]));
const FOOTSTEP_BY_LOCATION = {
  apartment: 'footstep_wood', studio: 'footstep_metal', kitchen: 'footstep_tile', restaurant: 'footstep_tile',
  cafe: 'footstep_tile', library: 'footstep_carpet', classroom: 'footstep_wood', banquet: 'footstep_carpet',
  park: 'footstep_grass', street: 'footstep_concrete',
};

export const JINGLE_RULES = [
  [/retro|synth|arcade|80s|eighties|1990s|vintage|chiptune/i, 'commercial_jingle_sting'],
  [/fanfare|brass|triumph|win|victory/i, 'music_fanfare_short'],
  [/rock|guitar|theme/i, 'music_rock_1994_theme'],
  [/ident|station|logo/i, 'station_ident'],
  [/jingle|sting|bumper|intro/i, 'commercial_jingle_sting'],
];

export const MUSIC_BEDS = Object.freeze({
  mystery: { recipe: 'music_mystery_pizzicato', gain: 0.4 },
  suspense: { recipe: 'music_suspense_pulse', gain: 0.28 },
  space: { recipe: 'music_suspense_pulse', gain: 0.24 },
  news: { recipe: 'music_news_bed', gain: 0.3 },
  warm: { recipe: 'music_warm_pad', gain: 0.32 },
  jazz: { recipe: 'music_jazz_sting', gain: 0.35, sting: true },
  comedy: { recipe: 'music_comedy_punctuation', gain: 0.5, sting: true },
});

// Keyword → recipe selection for a phrase or sound hint. Returns null for
// deliberate silence ("awkward silence", "silence", "crickets") or unknowns.
export function selectRecipe(text, { kind } = {}) {
  const s = String(text ?? '').trim();
  if (!s) return null;
  if (/^(?:none|off|silence|silent|mute|no sound|nothing)$/i.test(s)) return null;
  // Exact recipe id (accepting spaces/hyphens for underscores, e.g. "rain light").
  const idGuess = s.toLowerCase().replace(/[\s-]+/g, '_');
  if (hasRecipe(idGuess)) {
    const recipe = getRecipe(idGuess);
    const naturalKind = ['ambience', 'weather'].includes(recipe.category) ? 'ambience' : recipe.category === 'music' ? 'music' : 'sfx';
    const k = kind ?? naturalKind;
    return { recipe: idGuess, kind: k, gain: k === 'ambience' ? (recipe.loop ? 0.5 : 0.65) : k === 'music' ? 0.4 : 0.75, ...(recipe.loop ? { loop: true } : {}), tag: 'explicit' };
  }
  if (kind === 'ambience' || kind === 'music') {
    if (kind === 'ambience') {
      const rule = AMBIENCE_RULES.find(([pattern]) => pattern.test(s));
      if (rule) return rule[1] ? { recipe: rule[1], kind: 'ambience', gain: 0.5, loop: true } : null;
      return null;
    }
  }
  // Kickoff / jingle phrases first so "retro synth jingle" never reads as music-only.
  if (/jingle|synth|retro|fanfare|ident/i.test(s)) {
    const jingle = JINGLE_RULES.find(([pattern]) => pattern.test(s));
    if (jingle && hasRecipe(jingle[1])) {
      const recipe = getRecipe(jingle[1]);
      return { recipe: jingle[1], kind: recipe.category === 'music' ? 'music' : 'sfx', gain: 0.85, tag: 'jingle' };
    }
  }
  if (/restaurant|diner|bistro|cafe crowd/i.test(s) && (kind === undefined || kind === 'ambience')) {
    return { recipe: 'amb_restaurant', kind: 'ambience', gain: 0.5, loop: true, tag: 'ambience' };
  }
  if (/\b(space|spaceship|starship|ship hum|orbit|cosmos|galaxy|nebula|sci-?fi)\b/i.test(s) && (kind === undefined || kind === 'ambience')) {
    return { recipe: 'station_offair_hum', kind: 'ambience', gain: 0.38, loop: true, tag: 'space hum' };
  }
  for (const rule of EVENT_RULES) {
    if (!rule.pattern.test(s)) continue;
    if (rule.recipe === null) {
      if (rule.kind === 'silence') return null;
      const step = rule.tag === 'footstep single' ? 'footstep_wood' : null;
      if (step) return { recipe: step, kind: 'sfx', gain: rule.gain, tag: rule.tag };
      continue;
    }
    const recipe = getRecipe(rule.recipe);
    return { recipe: rule.recipe, kind: 'sfx', gain: rule.gain, tag: rule.tag, label: rule.tag, ...(recipe.loop ? { loop: true } : {}) };
  }
  return null;
}

// ---- project.creative + episode readers ------------------------------------

function readSoundSettings(creative = {}) {
  const raw = creative.sound && typeof creative.sound === 'object' && !Array.isArray(creative.sound) ? creative.sound : {};
  const sound = { ...raw };
  if (typeof creative.sound === 'string') sound.music = creative.sound;
  return sound;
}

function isOff(value) {
  return value === false || (typeof value === 'string' && /^(off|none|no|silent|mute|disabled)$/i.test(value.trim()));
}

function isOn(value) {
  return value === true || (typeof value === 'string' && /^(on|yes|true|auto|bed|default)$/i.test(value.trim()));
}

function speedOf(entity = {}) {
  return [entity.title, entity.name, entity.location, entity.setting, entity.description, entity.mood, entity.genre, entity.tone, entity.lighting, entity.ambience, entity.summary]
    .filter(v => typeof v === 'string').join(' ');
}

function genreMood(project, episode) {
  const creative = project?.creative ?? {};
  const brief = creative.brief?.structured ?? project?.brief?.structured ?? {};
  const text = [brief.genre, brief.tone, brief.themes?.join?.(' '), project?.brief?.raw, creative.concept?.genre, creative.concept?.tone,
    creative.concept?.title, creative.concept?.logline, creative.outline?.title, creative.outline?.mood, creative.visual?.genre,
    creative.visual?.mood, episode?.title, episode?.kind].filter(Boolean).join(' ');
  return {
    text,
    space: /\b(space|spaceship|starship|orbit|lunar|moon|mars|galaxy|cosmos|nebula|sci-?fi|science[- ]fiction|alien|planet|asteroid|warp|spacecraft|crew|star ?ship|interstellar)\b/i.test(text),
    mystery: /\b(mystery|detective|sleuth|whodunit|noir|suspense|thriller|crime|clue|missing|secret|investigat|suspect)\b/i.test(text),
    comedy: /\b(comedy|sitcom|funny|parody|farce|spoof|slapstick|rom-?com)\b/i.test(text),
    news: /\b(news|bulletin|broadcast|press|journalis|anchor)\b/i.test(text),
    drama: /\b(drama|romance|romantic|heartfelt|emotional|tragedy|family)\b/i.test(text),
    jazz: /\b(talk show|late night|jazz|cabaret|variety)\b/i.test(text),
    documentary: /\b(documentary|docu|interview|historical|mining town|abandoned)\b/i.test(text),
    debate: /\b(debate|town hall|panel|moderator|audience reactions?)\b/i.test(text),
  };
}

// ---- filters / helper cues --------------------------------------------------

function fitCue(cue, total) {
  let start = clamp(Number.isFinite(cue.start) ? cue.start : 0, 0, Math.max(0, total - 0.1));
  const natural = cue.recipe ? naturalOf(cue.recipe, cue.params) : 1;
  let duration = Number.isFinite(cue.duration) ? cue.duration : (cue.loop ? Math.max(0.1, total - start) : natural);
  duration = clamp(duration, 0.1, 300);
  if (start + duration > total) duration = total - start;
  if (duration < 0.1) return null;
  let fadeIn = Number.isFinite(cue.fadeIn) ? clamp(cue.fadeIn, 0, 30) : 0;
  let fadeOut = Number.isFinite(cue.fadeOut) ? clamp(cue.fadeOut, 0, 30) : 0;
  if (fadeIn + fadeOut > duration) {
    const k = duration / (fadeIn + fadeOut);
    fadeIn = Math.floor(fadeIn * k * 1000) / 1000;
    fadeOut = Math.floor(fadeOut * k * 1000) / 1000;
  }
  // Independent rounding of duration vs fades can still overflow by 1 ms.
  if (fadeIn + fadeOut > duration) {
    fadeOut = Math.max(0, Math.floor((duration - fadeIn) * 1000) / 1000);
  }
  if (fadeIn + fadeOut > duration) {
    fadeIn = Math.max(0, Math.floor(duration * 500) / 1000);
    fadeOut = Math.max(0, Math.floor(duration * 500) / 1000);
  }
  const out = {
    kind: cue.kind, label: String(cue.label || cue.recipe).slice(0, 80).trim() || cue.recipe,
    start: round(start), duration: round(duration), gain: round(clamp(cue.gain ?? 0.7, 0, 2)),
    recipe: cue.recipe,
  };
  if (cue.loop) out.loop = true;
  if (fadeIn > 0) out.fadeIn = round(fadeIn);
  if (fadeOut > 0) out.fadeOut = round(fadeOut);
  if (Number.isFinite(cue.pan)) out.pan = round(clamp(cue.pan, -1, 1));
  if (cue.params && typeof cue.params === 'object') {
    try { out.params = resolveRecipeParams(cue.recipe, cue.params); } catch { /* drop invalid params */ }
  }
  if (Number.isInteger(cue.priority)) out.priority = clamp(cue.priority, 0, 10);
  return out;
}

function naturalOf(recipe, params) {
  try { return recipeDuration(getRecipe(recipe), params ? resolveRecipeParams(recipe, params) : {}); } catch { return 1; }
}

function levelMultiplier(sound, keys, kind) {
  let mult = 1;
  const list = Array.isArray(sound.louder) ? sound.louder : typeof sound.louder === 'string' ? [sound.louder] : [];
  const lowerKeys = keys.filter(Boolean).map(k => String(k).toLowerCase());
  if (list.some(entry => lowerKeys.includes(String(entry).toLowerCase()))) mult *= 1.5;
  if (sound.levels && typeof sound.levels === 'object') {
    for (const [key, value] of Object.entries(sound.levels)) {
      if (!lowerKeys.includes(String(key).toLowerCase()) || !Number.isFinite(value)) continue;
      mult *= value > 0 && value <= 2 ? value : 1;
    }
  }
  if (kind === 'sfx' && Number.isFinite(sound.sfxGain)) mult *= sound.sfxGain;
  if (kind === 'music' && Number.isFinite(sound.musicGain)) mult *= sound.musicGain;
  if (kind === 'ambience' && Number.isFinite(sound.ambienceGain)) mult *= sound.ambienceGain;
  if (Number.isFinite(sound.gain)) mult *= sound.gain;
  if (Number.isFinite(sound.master)) mult *= sound.master;
  return mult;
}

function inWindows(time, windows, pad = 0) {
  return windows.some(w => time >= w.start - pad && time < w.end + pad);
}

// ---- planSound ---------------------------------------------------------------

// Builds the timeline-lane sound plan without touching the episode.
// Returns {cues, summary, warnings, notes}.
export function planSound(episode, project = {}, options = {}) {
  const warnings = [], notes = [];
  const ep = episode ?? {};
  const lines = Array.isArray(ep.lines) ? ep.lines : [];
  const creative = project?.creative ?? {};
  const sound = { ...readSoundSettings(creative), ...(options.sound && typeof options.sound === 'object' ? options.sound : {}) };
  const starts = [];
  let total = 0;
  for (const line of lines) { starts.push(total); total += Number.isFinite(line?.duration) ? line.duration : 0; }
  total = round(total);
  const summary = { total, ambience: 0, music: 0, sfx: 0, cues: 0, disabled: false, silenceWindows: 0 };
  if (!lines.length || total <= 0.1) { warnings.push('No lines to score.'); return { cues: [], summary, warnings, notes }; }
  if (sound.enabled === false || options.enabled === false) {
    summary.disabled = true; notes.push('Sound disabled by project.creative.sound.enabled=false.');
    return { cues: [], summary, warnings, notes };
  }

  const scenes = Array.isArray(ep.stage?.scenes) && ep.stage.scenes.length ? ep.stage.scenes : [{ id: lines[0]?.sceneId ?? 'scene-1', name: 'Scene', location: 'studio' }];
  const sceneDirections = creative.sceneDirections && typeof creative.sceneDirections === 'object' ? creative.sceneDirections : {};
  const sceneById = new Map(scenes.map(s => [s.id, s]));
  const hints = new Map(); // global line index -> screenplay hint
  {
    const script = Array.isArray(creative.screenplay?.scenes) ? creative.screenplay.scenes : [];
    const ordinal = new Map();
    lines.forEach((line, index) => {
      const sid = line.sceneId ?? scenes[0].id;
      const n = ordinal.get(sid) ?? 0; ordinal.set(sid, n + 1);
      const scene = script.find(s => String(s?.id ?? '') === String(sid));
      const src = scene?.lines?.[n];
      if (src && typeof src === 'object') hints.set(index, src);
    });
  }
  // Scene windows in program time.
  const windows = scenes.map((scene, si) => ({ scene, si, start: Infinity, end: -Infinity, lines: [] }));
  const sceneWin = new Map(windows.map(w => [w.scene.id, w]));
  lines.forEach((line, index) => {
    const w = sceneWin.get(line.sceneId ?? scenes[0].id) ?? windows[0];
    w.start = Math.min(w.start, starts[index]); w.end = Math.max(w.end, starts[index] + line.duration); w.lines.push(index);
  });
  for (const w of windows) if (!Number.isFinite(w.start)) { w.start = w.end = 0; }

  const mood = genreMood(project, ep);

  // -------- silence windows (awkward silence => no cue; ambience ducks out) --------
  const silenceWindows = [];
  const addSilence = (index) => {
    const line = lines[index]; if (!line) return;
    const start = starts[index], end = start + line.duration;
    if (!silenceWindows.some(w => w.start === start && w.end === end)) silenceWindows.push({ start, end, line: index });
  };
  lines.forEach((line, index) => {
    const hint = hints.get(index) ?? {};
    const text = [line.text, hint.action, hint.sound, hint.sfx, hint.effect].filter(v => typeof v === 'string').join(' ');
    if (/\b(awkward silence|crickets|dead air|uncomfortable silence|stares? in silence|nobody speaks|no one speaks|beat of silence)\b/i.test(text)) addSilence(index);
  });
  for (const [sid, dir] of Object.entries(sceneDirections)) {
    if (!Array.isArray(dir?.soundEvents)) continue;
    const w = sceneWin.get(sid); if (!w) continue;
    for (const entry of dir.soundEvents) {
      const label = typeof entry === 'string' ? entry : String(entry?.type ?? entry?.description ?? entry?.recipe ?? '');
      if (!/\b(awkward silence|crickets|dead air|uncomfortable silence|no ambience|cut (?:the )?ambience)\b/i.test(label)) continue;
      const li = entry && typeof entry === 'object' && Number.isInteger(entry.line) ? (w.lines[entry.line] ?? null) : null;
      if (li !== null) addSilence(li);
      else {
        const at = clamp(w.start + (Number.isFinite(entry?.at) ? entry.at : 0), w.start, total);
        const end = clamp(at + (Number.isFinite(entry?.duration) ? entry.duration : Math.min(2.5, w.end - at)), at, total);
        if (end - at >= 0.5) silenceWindows.push({ start: at, end, line: null });
      }
    }
  }
  silenceWindows.sort((a, b) => a.start - b.start);
  summary.silenceWindows = silenceWindows.length;

  const resolveAmbienceHint = (value) => {
    if (value === undefined || value === null) return undefined;
    if (value === false) return null;
    if (typeof value === 'object') {
      if (value.enabled === false) return null;
      if (hasRecipe(value.recipe)) return { recipe: value.recipe, gain: value.gain, loop: getRecipe(value.recipe).loop === true };
      value = value.type ?? value.mood ?? value.description ?? '';
    }
    const selected = selectRecipe(value, { kind: 'ambience' });
    if (!selected || !hasRecipe(selected.recipe)) return null;
    return { recipe: selected.recipe, gain: typeof value === 'string' && /space|ship|hum/i.test(value) ? 0.38 : selected.gain, loop: getRecipe(selected.recipe).loop === true };
  };

  // -------- ambience per scene (merged across cuts; cut around silence) --------
  const ambienceOff = isOff(sound.ambience) || sound.ambience === false;
  const ambienceCues = [];
  if (!ambienceOff) {
    for (const w of windows) {
      if (w.end - w.start < 0.3) continue;
      const dir = sceneDirections[w.scene.id] ?? {};
      let choice = resolveAmbienceHint(dir.ambience ?? dir.sound?.ambience);
      if (choice === undefined) {
        const loc = String(w.scene.location ?? '').toLowerCase();
        const sceneText = `${speedOf(w.scene)} ${speedOf(hints.get(w.lines[0]) ?? {})}`;
        const spaceScene = mood.space && /space|ship|bridge|cockpit|station|orbit|deck|galley|lunar|mars|console|cockpit|sci-?fi/i.test(sceneText + ' ' + loc);
        if (spaceScene) choice = { recipe: 'station_offair_hum', gain: 0.38, loop: true };
        else if (w.scene.backdrop && mood.space && loc === 'studio') choice = { recipe: 'station_offair_hum', gain: 0.38, loop: true };
        else if (AMBIENCE_BY_LOCATION[loc]) {
          const recipe = AMBIENCE_BY_LOCATION[loc];
          choice = { recipe, gain: recipe === 'amb_studio_room' ? 0.42 : 0.55, loop: true };
        } else {
          const rule = AMBIENCE_RULES.find(([pattern, r]) => r && pattern.test(sceneText));
          if (rule && hasRecipe(rule[1])) choice = { recipe: rule[1], gain: 0.5, loop: true };
        }
        // Outdoor weather hints from the scene itself.
        if (choice && loc === 'street' && /\brain|storm|downpour\b/i.test(sceneText)) choice = { recipe: 'rain_light', gain: 0.42, loop: true };
      }
      if (!choice) {
        if (dir.ambience === false || dir.ambience === 'none' || dir.silence === true) notes.push(`Scene ${w.scene.id}: ambience muted by scene direction.`);
        continue;
      }
      const recipe = getRecipe(choice.recipe);
      const baseGain = (choice.gain ?? 0.5) * levelMultiplier(sound, ['ambience', recipe.id, recipe.category], 'ambience');
      const labelBase = choice.recipe === 'station_offair_hum' ? 'Ship hum' : choice.recipe === 'amb_restaurant' ? 'Restaurant ambience' : `${w.scene.name ?? w.scene.location ?? 'Scene'} ambience`;
      // Split the scene span around silence windows.
      let segments = [{ start: w.start, end: w.end }];
      for (const sil of silenceWindows) {
        const next = [];
        for (const seg of segments) {
          if (sil.end <= seg.start || sil.start >= seg.end) { next.push(seg); continue; }
          if (sil.start - seg.start >= 0.5) next.push({ start: seg.start, end: sil.start });
          if (seg.end - sil.end >= 0.5) next.push({ start: sil.end, end: seg.end });
        }
        segments = next;
      }
      for (const seg of segments) {
        if (seg.end - seg.start < 0.3) continue;
        const last = ambienceCues.at(-1);
        const isLoop = recipe.loop === true;
        if (last && last.recipe === choice.recipe && isLoop && last.loop && Math.abs((last.start + last.duration) - seg.start) < 0.02) {
          // Merge contiguous same-recipe ambience across a scene cut.
          last.duration = round(last.duration + (seg.end - seg.start));
          continue;
        }
        const len = seg.end - seg.start;
        const fade = Math.min(isLoop ? 0.5 : 0.15, len * 0.25);
        ambienceCues.push({
          kind: 'ambience', label: labelBase, start: seg.start, duration: isLoop ? len : Math.min(naturalOf(choice.recipe), len),
          gain: clamp(baseGain, 0, 2), recipe: choice.recipe, ...(isLoop ? { loop: true } : {}), fadeIn: fade, fadeOut: fade, priority: 3,
        });
      }
    }
  } else notes.push('Ambience disabled by project.creative.sound.');

  // -------- music bed / stings ----------------
  const musicSetting = sound.music ?? sound.musicMood ?? sound.musicTrack;
  const musicDisabled = sound.removeMusic === true || isOff(musicSetting)
    || (musicSetting && typeof musicSetting === 'object' && musicSetting.enabled === false)
    || (sound.music && typeof sound.music === 'object' && sound.music.enabled === false);
  let bed = null; // {recipe, gain, sting?}
  let musicForced = false;
  const pickMoodBed = () => {
    if (mood.mystery) return MUSIC_BEDS.mystery;
    if (mood.space) return MUSIC_BEDS.space;
    if (mood.news) return MUSIC_BEDS.news;
    if (mood.jazz) return MUSIC_BEDS.jazz;
    if (mood.documentary) return MUSIC_BEDS.warm;
    if (mood.debate) return MUSIC_BEDS.jazz;
    if (mood.drama) return MUSIC_BEDS.warm;
    if (mood.comedy) return { recipe: 'music_comedy_punctuation', gain: 0.5, sting: true };
    return null;
  };
  if (isOff(musicSetting)) { notes.push('Music disabled by project.creative.sound.'); }
  else if (musicSetting && typeof musicSetting === 'object') {
    if (musicSetting.enabled === false) notes.push('Music disabled by project.creative.sound.music.enabled=false.');
    else if (hasRecipe(musicSetting.recipe)) {
      const r = getRecipe(musicSetting.recipe);
      bed = { recipe: r.id, gain: Number.isFinite(musicSetting.gain) ? musicSetting.gain : 0.4, sting: r.loop !== true };
      musicForced = true;
    } else if (typeof musicSetting.mood === 'string' || typeof musicSetting.type === 'string') {
      const key = String(musicSetting.mood ?? musicSetting.type).toLowerCase();
      bed = Object.entries(MUSIC_BEDS).find(([k]) => key.includes(k))?.[1] ?? pickMoodBed();
      musicForced = !!bed;
    } else if (musicSetting.enabled === true) { bed = pickMoodBed() ?? MUSIC_BEDS.warm; musicForced = true; }
  } else if (typeof musicSetting === 'string') {
    if (hasRecipe(musicSetting)) {
      const r = getRecipe(musicSetting);
      bed = { recipe: r.id, gain: 0.42, sting: r.loop !== true };
      musicForced = true;
    } else if (isOn(musicSetting)) { bed = pickMoodBed() ?? MUSIC_BEDS.warm; musicForced = true; }
    else {
      const key = musicSetting.toLowerCase();
      const preset = Object.entries(MUSIC_BEDS).find(([k]) => key.includes(k))?.[1];
      const jingle = /jingle|sting|synth|retro|fanfare/.test(key) ? JINGLE_RULES.find(([p]) => p.test(key)) : null;
      if (jingle && hasRecipe(jingle[1])) { bed = { recipe: jingle[1], gain: 0.8, sting: true }; musicForced = true; }
      else if (preset) { bed = preset; musicForced = true; }
    }
  } else if (musicSetting === true) { bed = pickMoodBed() ?? MUSIC_BEDS.warm; musicForced = true; }
  else {
    // Auto: mood-driven, but keep comedy/neutral stages sparse.
    bed = pickMoodBed();
  }
  const musicCues = [];
  let musicRecipesUsed = new Set();
  if (bed && hasRecipe(bed.recipe)) {
    const recipeObj = getRecipe(bed.recipe);
    const gain = clamp((bed.gain ?? 0.4) * levelMultiplier(sound, ['music', recipeObj.id, recipeObj.category], 'music'), 0, 2);
    const sting = bed.sting === true || recipeObj.loop !== true;
    if (!sting) {
      // One looped bed (ducked by the mixer under speech), dropped out during
      // awkward-silence beats for a clean comedic hole.
      const label = `${bed.recipe === 'music_mystery_pizzicato' ? 'Mystery' : bed.recipe === 'music_suspense_pulse' ? 'Suspense' : bed.recipe === 'music_news_bed' ? 'News' : 'Music'} bed`;
      let segments = [{ start: 0, end: total }];
      for (const sil of silenceWindows) {
        const next = [];
        for (const seg of segments) {
          if (sil.end <= seg.start || sil.start >= seg.end) { next.push(seg); continue; }
          if (sil.start - seg.start >= 0.4) next.push({ start: seg.start, end: sil.start });
          if (seg.end - sil.end >= 0.4) next.push({ start: sil.end, end: seg.end });
        }
        segments = next;
      }
      for (const seg of segments) {
        const len = seg.end - seg.start;
        if (len < 0.4) continue;
        musicCues.push({ kind: 'music', label, start: seg.start, duration: len, gain, recipe: bed.recipe, loop: true,
          fadeIn: Math.min(0.6, len * 0.2), fadeOut: Math.min(0.8, len * 0.2), priority: 2 });
      }
      musicRecipesUsed.add(bed.recipe);
    } else if (bed.recipe === 'music_comedy_punctuation') {
      // A single punctuation sting after the strongest comedic beat.
      let at = null;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i], hint = hints.get(i) ?? {};
        const action = hint.gesture ?? hint.acting?.action ?? line.acting?.action;
        if (action === 'laugh' || /!|haha|joke|hilarious|seriously\?|really\?/i.test(line.text ?? '')) { at = starts[i] + line.duration; break; }
      }
      if (at === null) at = Math.max(0, total * 0.5);
      at = Math.min(at - 0.15, total - 0.2);
      if (at >= 0.2) {
        musicCues.push({ kind: 'music', label: 'Comedy punctuation', start: Math.max(0.2, at), duration: Math.min(recipeDuration(recipeObj, {}), total - Math.max(0.2, at)), gain, recipe: bed.recipe, priority: 2 });
        musicRecipesUsed.add(bed.recipe);
      }
    } else if (total >= 1.2) {
      // One-shot music sting: play at a motivated moment (mystery reveal / closing beat).
      const at = musicForced && /jingle|sting/i.test(String(musicSetting ?? '')) ? 0.15 : Math.max(0, total - naturalOf(bed.recipe) - 0.4);
      musicCues.push({ kind: 'music', label: 'Music sting', start: at, duration: naturalOf(bed.recipe), gain, recipe: bed.recipe, priority: 3 });
      musicRecipesUsed.add(bed.recipe);
    }
  }

  // -------- opening / closing idents & requested jingle --------
  const identOff = isOff(sound.ident) || sound.ident === false || sound.identities === false;
  const identGain = (base) => clamp(base * levelMultiplier(sound, ['ident', 'stinger'], 'sfx'), 0, 2);
  const sfxCues = [];
  const addSfx = (cue) => { const fitted = fitCue(cue, total); if (fitted) sfxCues.push(fitted); return fitted; };
  const openerMap = { comedy: 'station_comedy_bumper', news: 'station_news_stinger', game: 'station_game_show_stinger', talk: 'station_ident', documentary: 'station_ident' };
  const preferredOpener = hasRecipe(sound.opener) ? sound.opener : (mood.mystery && !['news', 'documentary'].includes(ep.kind) ? 'music_suspense_stab' : openerMap[ep.kind] ?? 'station_ident');
  const openRecipe = musicDisabled && String(preferredOpener).startsWith('music_') ? 'station_ident' : preferredOpener;
  let openingUsedRecipe = null;
  if (!identOff && total >= 3) {
    const nat = naturalOf(openRecipe);
    const cue = addSfx({ kind: String(openRecipe).startsWith('music_') ? 'music' : 'sfx', label: 'Opening sting', start: 0, duration: Math.min(nat, total), gain: identGain(0.55), recipe: openRecipe, priority: 5,
      fadeOut: total < nat ? 0.3 : 0, ...(openRecipe === 'music_suspense_stab' ? { bus: 'music' } : {}) });
    if (cue) openingUsedRecipe = openRecipe;
  }
  // Jingle: explicit request (addJingle / jingle / synth jingle) overrides the generic opener.
  const jingleRequest = sound.addJingle ?? sound.jingle ?? sound.jingleRecipe ?? (/\b(add|with|play|include)\b[^.]{0,30}\bjingle\b|\bretro[- ]synth jingle\b|\bsynth jingle\b/i.test(String(project?.brief?.raw ?? '')));
  let jingleCue = null;
  if (jingleRequest && !isOff(jingleRequest)) {
    let jingleRecipe = null;
    if (typeof jingleRequest === 'string' && hasRecipe(jingleRequest)) jingleRecipe = jingleRequest;
    else {
      const phrase = typeof jingleRequest === 'string' ? jingleRequest : String(sound.jingleMood ?? project?.brief?.raw ?? 'jingle');
      const rule = JINGLE_RULES.find(([pattern]) => pattern.test(phrase)) ?? JINGLE_RULES.at(-1);
      jingleRecipe = rule[1];
    }
    if (hasRecipe(jingleRecipe)) {
      const nat = naturalOf(jingleRecipe);
      const at = Math.min(total - 0.2, Math.max(0.05, openingUsedRecipe ? nat * 0.9 : 0.1));
      if (total - at >= 0.5) {
        jingleCue = addSfx({ kind: 'sfx', label: /retro|synth/i.test(String(jingleRequest)) ? 'Retro synth jingle' : 'Jingle',
          start: at, duration: Math.min(nat, total - at), gain: clamp(0.88 * levelMultiplier(sound, ['jingle', jingleRecipe], 'sfx'), 0, 2), recipe: jingleRecipe, priority: 7 });
      }
    }
  }
  if (!identOff && total >= 6) {
    const signoff = 'station_signoff';
    const nat = naturalOf(signoff);
    let at = Math.max(0, total - Math.min(nat, Math.max(2.4, total * 0.32)));
    // Never let the closing ident play into an awkward-silence beat; slide it
    // to the end of the silence window (trimmed to fit) or skip if no room.
    const sil = silenceWindows.find(w => at >= w.start - 0.02 && at < w.end);
    if (sil) at = sil.end;
    if (total - at >= 0.6) {
      addSfx({ kind: 'sfx', label: 'Closing sign-off', start: at, duration: Math.min(nat, total - at), gain: identGain(0.5), recipe: signoff, priority: 5, fadeOut: 0.4, bus: 'music' });
    }
  }

  // -------- transition whooshes ----------------
  if (sound.whooshes !== false && windows.length > 1 && total >= 8) {
    const authored = new Map((Array.isArray(ep.transitions) ? ep.transitions : []).map(t => [t.sceneId, t]));
    windows.slice(1).forEach((w, i) => {
      const dir = sceneDirections[w.scene.id] ?? {};
      const hint = authored.get(w.scene.id) ?? dir.transition ?? {};
      const type = typeof hint === 'string' ? hint : hint?.type;
      if (!type || type === 'cut') return;
      if (w.start < 0.8 || inWindows(w.start, silenceWindows, 0.2)) return;
      const recipe = /whip/.test(type) ? 'whoosh_fast' : 'whoosh_slow';
      const at = Math.max(0.1, w.start - 0.25);
      addSfx({ kind: 'sfx', label: `Scene transition (${type})`, start: at, duration: Math.min(naturalOf(recipe), total - at), gain: clamp(0.36 * levelMultiplier(sound, ['whoosh', 'transition', recipe], 'sfx'), 0, 2), recipe, priority: 2, bus: 'sfx' });
    });
  }

  // -------- event collection (explicit + hints + keyword derivation) --------
  const events = []; // {start, rule info}
  const suppressed = [];
  let derivedCount = 0;
  const derivedLimit = Math.min(40, Math.max(24, Math.round(total / 6)));
  const recipeCooldown = {
    footsteps_walk: 3.2, footstep_wood: 0.7, footstep_tile: 0.7, footstep_carpet: 0.7,
    footstep_concrete: 0.7, footstep_grass: 0.7, footstep_metal: 0.7,
    crowd_laugh: 4.5, crowd_applause_small: 5, crowd_cheer: 5, crowd_gasp: 3.5,
    door_open_creak: 2.4, door_close: 2.2, kitchen_crash: 3, dishwasher_hum: 8,
    gameshow_timer: 3.5, gameshow_correct: 4, music_comedy_punctuation: 6,
  };
  const recipeCap = {
    footsteps_walk: 8, crowd_laugh: 3, crowd_applause_small: 2, kitchen_crash: 3,
    dishwasher_hum: 2, gameshow_timer: 4, door_open_creak: 4,
  };
  const globalSfxLevel = (rule) => levelMultiplier(sound, [rule.tag, rule.label, rule.recipe, rule.kind], 'sfx');

  // (a) Explicit cues from creative.sound.cues / sound.events.
  const explicitList = [...(Array.isArray(sound.cues) ? sound.cues : []), ...(Array.isArray(sound.events) ? sound.events : [])];
  for (const entry of explicitList) {
    if (!entry) continue;
    if (typeof entry === 'string') {
      const sel = selectRecipe(entry);
      if (sel) events.push({ start: 0.2, recipe: sel.recipe, kind: sel.kind, label: entry.slice(0, 60), gain: sel.gain, loop: sel.loop, explicit: true, priority: 7 });
      continue;
    }
    if (typeof entry !== 'object') continue;
    const phrase = [entry.recipe, entry.type, entry.sound, entry.description, entry.label].find(v => typeof v === 'string') ?? '';
    let recipe = hasRecipe(entry.recipe) ? entry.recipe : null;
    let kind = ['sfx', 'music', 'ambience'].includes(entry.kind) ? entry.kind : null;
    let rule = null;
    if (!recipe) {
      const sel = selectRecipe(phrase, kind ? { kind } : undefined);
      if (sel) { recipe = sel.recipe; kind = kind ?? sel.kind; rule = sel; }
    }
    if (!recipe && !/silence|quiet|none|off/i.test(phrase)) { if (phrase) warnings.push(`Unrecognized sound hint "${phrase.slice(0, 40)}" skipped.`); continue; }
    if (!recipe) continue; // deliberate silence already captured by silence windows
    const r = getRecipe(recipe);
    kind = kind ?? (r.category === 'ambience' ? 'ambience' : 'sfx');
    let start;
    if (Number.isInteger(entry.line) && entry.line >= 0 && entry.line < lines.length) start = starts[entry.line] + (Number.isFinite(entry.offset) ? entry.offset : 0);
    else start = Number.isFinite(entry.at) ? entry.at : 0.2;
    const baseGain = Number.isFinite(entry.gain) ? clamp(entry.gain, 0, 2) : (rule?.gain ?? (kind === 'ambience' ? 0.5 : 0.75)) * globalSfxLevel(rule ?? { tag: entry.tag, recipe });
    events.push({ start, recipe, kind, label: entry.label ?? rule?.label ?? entry.tag ?? recipe, gain: clamp(baseGain, 0, 2),
      loop: entry.loop === true || (kind === 'ambience' ? r.loop === true : false), duration: Number.isFinite(entry.duration) ? entry.duration : undefined,
      fadeIn: Number.isFinite(entry.fadeIn) ? entry.fadeIn : undefined, fadeOut: Number.isFinite(entry.fadeOut) ? entry.fadeOut : undefined,
      pan: entry.pan, params: entry.params, priority: 7, explicit: true, force: entry.force === true });
  }

  // (b) Scene-direction soundEvents: strings or {type|recipe, at|line/offset, gain, duration, loop, label}.
  const fireRule = (rule, start, scene, lineIndex, origin, overrides = {}) => {
    if (!rule || !rule.recipe) return false;
    let recipe = rule.recipe;
    if (rule.kind === 'footstep') recipe = FOOTSTEP_BY_LOCATION[scene?.location] ?? 'footstep_wood';
    if (!hasRecipe(recipe)) return false;
    const r = getRecipe(recipe);
    const kind = rule.kind === 'footstep' ? 'sfx' : (['ambience', 'weather'].includes(r.category) ? 'ambience' : 'sfx');
    const force = overrides.force === true;
    if (!force && inWindows(start, silenceWindows, 0.05)) { suppressed.push({ reason: 'awkward silence', tag: rule.tag, at: round(start) }); return false; }
    const gain = clamp((overrides.gain ?? rule.gain ?? 0.7) * globalSfxLevel({ ...rule, recipe }), 0, 2);
    events.push({ start: Math.max(0, start), recipe, kind, label: overrides.label ?? (rule.label ?? rule.tag ?? recipe), gain, loop: overrides.loop ?? (r.loop === true),
      duration: Number.isFinite(overrides.duration) ? overrides.duration : undefined, fadeIn: overrides.fadeIn, fadeOut: overrides.fadeOut, pan: overrides.pan, params: overrides.params,
      priority: overrides.priority ?? 4, explicit: origin === 'sceneDirection', derived: origin === 'derived', lineIndex, tag: rule.tag });
    return true;
  };
  for (const [sid, dir] of Object.entries(sceneDirections)) {
    const w = sceneWin.get(sid); if (!w || !Array.isArray(dir?.soundEvents)) continue;
    for (const entry of dir.soundEvents) {
      if (entry == null) continue;
      const text = typeof entry === 'string' ? entry : String(entry.type ?? entry.description ?? entry.sound ?? entry.recipe ?? '');
      if (/\b(awkward silence|crickets|dead air|uncomfortable silence|no ambience|cut (?:the )?ambience)\b/i.test(text)) continue; // handled as silence
      let rule = null, recipe = null;
      if (typeof entry === 'object' && hasRecipe(entry.recipe)) {
        recipe = entry.recipe;
        rule = RULES_BY_TAG.get(entry.tag) ?? [...RULES_BY_TAG.values()].find(r => r.recipe === recipe) ?? { tag: entry.tag ?? recipe, recipe, gain: getRecipe(recipe).category === 'ambience' ? 0.5 : 0.75 };
      } else {
        const sel = selectRecipe(text);
        if (sel) {
          recipe = sel.recipe;
          rule = { tag: sel.tag ?? recipe, label: sel.tag === 'explicit' ? text : (sel.label ?? sel.tag ?? recipe), recipe, gain: sel.gain, kind: sel.kind === 'ambience' ? 'ambience' : 'sfx' };
        }
      }
      if (!recipe || !hasRecipe(recipe)) { if (text) warnings.push(`Scene ${sid}: unrecognized sound event "${text.slice(0, 40)}" skipped.`); continue; }
      let start;
      if (entry && typeof entry === 'object' && Number.isInteger(entry.line) && w.lines[entry.line] !== undefined) start = starts[w.lines[entry.line]] + (Number.isFinite(entry.offset) ? entry.offset : 0);
      else if (entry && typeof entry === 'object' && Number.isFinite(entry.at)) start = w.start + entry.at;
      else start = w.start + 0.2;
      const r = getRecipe(recipe);
      const kindOverride = entry && typeof entry === 'object' && ['sfx', 'music', 'ambience'].includes(entry.kind) ? entry.kind : null;
      const kind = kindOverride ?? (['ambience', 'weather'].includes(r.category) ? 'ambience' : r.category === 'music' ? 'music' : 'sfx');
      if (kind === 'ambience') rule = { ...rule, kind: 'ambience' };
      let gainOverride = entry && typeof entry === 'object' && Number.isFinite(entry.gain) ? clamp(entry.gain, 0, 2) : undefined;
      // loudness keywords inside the hint itself: "louder alarm", "loud door slam"
      if (entry && typeof entry === 'object' && /\b(louder|loud|blast(?:ing)?)\b/i.test(String(entry.type ?? entry.description ?? '')) && gainOverride === undefined) gainOverride = clamp((rule.gain ?? 0.75) * 1.5, 0, 2);
      events.push({
        start: Math.max(0, start), recipe, kind, label: (entry && typeof entry === 'object' && entry.label) ?? rule.label ?? rule.tag ?? recipe,
        gain: clamp((gainOverride ?? (rule.gain ?? 0.7)) * globalSfxLevel({ ...rule, recipe }), 0, 2),
        loop: (entry && typeof entry === 'object' && entry.loop === true) || (kind === 'ambience' && r.loop === true),
        duration: entry && typeof entry === 'object' && Number.isFinite(entry.duration) ? entry.duration : (kind === 'ambience' ? Math.max(1, w.end - Math.max(w.start, start)) : undefined),
        fadeIn: entry && typeof entry === 'object' && Number.isFinite(entry.fadeIn) ? entry.fadeIn : (kind === 'ambience' ? 0.3 : undefined),
        fadeOut: entry && typeof entry === 'object' && Number.isFinite(entry.fadeOut) ? entry.fadeOut : (kind === 'ambience' ? 0.4 : undefined),
        pan: entry && typeof entry === 'object' && Number.isFinite(entry.pan) ? entry.pan : undefined,
        priority: kind === 'ambience' ? 3 : (kind === 'music' ? 4 : 6), explicit: true, force: entry && typeof entry === 'object' && entry.force === true, tag: rule.tag,
      });
    }
  }

  // (c) Scripted line hints: action, prop, sound/sfx fields + strong dialogue triggers.
  lines.forEach((line, index) => {
    const hint = hints.get(index) ?? {};
    const scene = sceneById.get(line.sceneId ?? scenes[0].id);
    const lineStart = starts[index], lineEnd = lineStart + line.duration;
    if (inWindows(lineStart + 0.1, silenceWindows)) return;
    // Explicit per-line sound hint.
    const soundHint = [hint.sound, hint.sfx, hint.effect, hint.soundEffect].filter(v => typeof v === 'string' && v.trim());    if (soundHint.length) {
      const sel = selectRecipe(soundHint[0]);
      if (sel && sel.recipe) {
        events.push({ start: lineStart + 0.15, recipe: sel.recipe, kind: sel.kind, label: hint.soundLabel ?? (sel.tag === 'explicit' ? sel.recipe : sel.label ?? sel.tag ?? sel.recipe),
          gain: clamp(sel.gain * globalSfxLevel(sel), 0, 2), priority: 6, explicit: false, derived: true, lineIndex: index, tag: sel.tag,
          loop: sel.kind === 'ambience' && getRecipe(sel.recipe).loop === true });
        return;
      }
      if (sel === null && soundHint[0]) { suppressed.push({ reason: 'silent hint', at: round(lineStart) }); return; }
    }
    if (line.silent && !String(hint.action ?? '').trim() && !String(line.text ?? '').trim()) return;
    // Action / prop text: full rule set.
    const actionText = [hint.action, line.silent ? line.text : '', hint.prop, hint.gesture, hint.motion].filter(v => typeof v === 'string').join(' ');
    let fired = false;
    if (actionText.trim()) {
      const firedFamilies = new Set();
      let firedCount = 0;
      for (const rule of EVENT_RULES) {
        if (rule.kind === 'silence' || rule.kind === 'none') continue;
        if (!rule.recipe && rule.kind !== 'footstep') continue;
        if (!rule.pattern.test(actionText)) continue;
        const family = rule.tag.split(' ')[0];
        if (firedFamilies.has(family)) continue;
        // The first effect lands early in the line; a second, distinct effect
        // (e.g. a door plus a phone) lands about a second later when it fits.
        const at = lineStart + Math.min(0.25, line.duration * 0.15) + firedCount * 1.05;
        if (firedCount > 0 && at + 0.3 > lineEnd) break;
        if (fireRule(rule, at, scene, index, 'derived')) { firedFamilies.add(family); firedCount++; }
        else if (suppressed.at(-1)?.at === round(at)) return;
        if (firedCount >= 2) break;
      }
      if (firedCount > 0) return;
    }
    // Dialogue triggers: only strong, unambiguous sound words.
    const spoken = String(line.text ?? '');
    if (!spoken || line.silent) return;
    for (const rule of EVENT_RULES) {
      if (!DIALOGUE_TAGS.has(rule.tag) || !rule.pattern.test(spoken)) continue;
      const at = lineStart + Math.min(0.3, line.duration * 0.2);
      if (fireRule(rule, at, scene, index, 'derived', { gain: (rule.gain ?? 0.7) * 0.9 })) break;
      if (suppressed.at(-1)?.at === round(at)) return;
    }
  });

  // De-duplicate and thin derived events so the scene never turns into clutter.
  events.sort((a, b) => a.start - b.start || (b.priority ?? 0) - (a.priority ?? 0));
  const keptEvents = [];
  for (const ev of events) {
    if (!hasRecipe(ev.recipe)) continue;
    if (!ev.force && inWindows(ev.start, silenceWindows, 0.02)) { suppressed.push({ reason: 'awkward silence', recipe: ev.recipe, at: round(ev.start) }); continue; }
    if (ev.start >= total - 0.05) continue;
    const key = ev.tag ?? ev.recipe;
    const same = keptEvents.find(k => (k.recipe === ev.recipe || k.tag === key) && Math.abs(k.start - ev.start) < 1.2);
    if (same) continue;
    const cooldown = recipeCooldown[ev.recipe] ?? 1.4;
    const recent = keptEvents.find(k => k.recipe === ev.recipe && Math.abs(k.start - ev.start) < cooldown);
    if (recent && !ev.explicit) { suppressed.push({ reason: 'recipe cooldown', recipe: ev.recipe, at: round(ev.start) }); continue; }
    const cap = recipeCap[ev.recipe];
    if (cap && keptEvents.filter(k => k.recipe === ev.recipe).length >= cap && !ev.explicit) {
      suppressed.push({ reason: 'recipe cap', recipe: ev.recipe, at: round(ev.start) }); continue;
    }
    if (ev.derived && !ev.explicit) {
      if (derivedCount >= derivedLimit) { suppressed.push({ reason: 'derived cue limit', recipe: ev.recipe, at: round(ev.start) }); continue; }
      const tooClose = keptEvents.some(k => k.derived && k.lineIndex !== ev.lineIndex && Math.abs(k.start - ev.start) < 1.1);
      if (tooClose) { suppressed.push({ reason: 'cue spacing', recipe: ev.recipe, at: round(ev.start) }); continue; }
      derivedCount++;
    }
    keptEvents.push(ev);
  }
  // Final mix of lanes: ambience (already loop-split) + music + sfx events.
  for (const ev of keptEvents) {
    if (ev.kind === 'ambience' && ambienceCues.some(a => a.recipe === ev.recipe && Math.abs(a.start - ev.start) < 0.4)) continue;
    let duration = ev.duration;
    const natural = naturalOf(ev.recipe, ev.params);
    let end = ev.start + (Number.isFinite(duration) ? duration : (ev.loop ? 0 : natural));
    // One-shots that would ring across the start of an awkward-silence beat are
    // cut hard at the silence window so the hole stays truly quiet.
    const hit = silenceWindows.find(w => w.start > ev.start + 0.02 && w.start < end - 0.05);
    if (hit && !ev.loop) {
      const trimmed = round(hit.start - ev.start);
      if (trimmed < 0.15) { suppressed.push({ reason: 'awkward silence', recipe: ev.recipe, at: round(ev.start) }); continue; }
      duration = trimmed;
    }
    if (ev.loop && !Number.isFinite(duration) && ev.kind !== 'ambience' && ev.kind !== 'music') {
      duration = Math.min(8, Math.max(natural, 2), Math.max(0.1, total - ev.start));
    }
    const naturalSpan = Number.isFinite(duration) ? duration : natural;
    const fadeIn = ev.fadeIn ?? (ev.loop ? 0.35 : (naturalSpan >= 0.25 ? 0.02 : 0));
    const fadeOut = ev.fadeOut ?? (ev.loop ? 0.45 : (naturalSpan >= 0.3 ? 0.05 : 0));
    addSfx({
      kind: ev.kind, label: ev.label ?? ev.recipe, start: ev.start, duration, gain: ev.gain, recipe: ev.recipe,
      loop: ev.loop, fadeIn, fadeOut, pan: ev.pan, params: ev.params, priority: ev.priority ?? 4,
    });
  }
  // Compose and sort. Looping lanes are split into <=300 s chunks so a 5-minute
  // episode (or any >300 s cut) stays within the sound schema/mixer limit.
  const splitLongLoops = cues => {
    const out = [];
    for (const cue of cues) {
      if (!cue || !(cue.loop === true) || !Number.isFinite(cue.duration) || cue.duration <= 300) { if (cue) out.push(cue); continue; }
      let start = cue.start;
      let remaining = cue.duration;
      let first = true;
      while (remaining > 0.05) {
        const d = Math.min(300, remaining);
        const last = remaining - d <= 0.05;
        out.push({
          ...cue, start: round(start), duration: round(d),
          fadeIn: first ? (cue.fadeIn ?? 0) : 0,
          fadeOut: last ? (cue.fadeOut ?? 0) : 0,
        });
        start += d; remaining -= d; first = false;
      }
    }
    return out;
  };
  const all = splitLongLoops([...ambienceCues, ...musicCues, ...sfxCues].filter(Boolean).map(cue => fitCue(cue, total)).filter(Boolean));
  const kindOrder = { ambience: 0, music: 1, sfx: 2 };
  all.sort((a, b) => a.start - b.start || kindOrder[a.kind] - kindOrder[b.kind] || (b.priority ?? 0) - (a.priority ?? 0));
  // Enforce the 100-lane limit by dropping the lowest-priority derived cues.
  if (all.length > 100) {
    const indexed = all.map((cue, i) => ({ cue, i }));
    indexed.sort((a, b) => (b.cue.priority ?? 4) - (a.cue.priority ?? 4) || a.i - b.i);
    const keep = new Set(indexed.slice(0, 100).map(x => x.i));
    all.forEach((cue, i) => { if (!keep.has(i)) warnings.push(`Dropped low-priority cue ${cue.label} to stay within 100 lanes.`); });
    all.splice(0, all.length, ...all.filter((_, i) => keep.has(i)));
  }
  const counters = { ambience: 0, music: 0, sfx: 0 };
  const cues = all.map(cue => {
    counters[cue.kind] = (counters[cue.kind] ?? 0) + 1;
    const { priority, ...rest } = cue;
    const idPrefix = cue.kind === 'ambience' ? 'amb' : cue.kind === 'music' ? 'mus' : 'sfx';
    return { id: `${idPrefix}-${counters[cue.kind]}`, ...rest, ...(Number.isInteger(priority) ? { priority } : {}) };
  });
  // Re-check the lane schema so callers can trust the result.
  const checked = normalizeSoundCues(cues);
  validateEpisodeSoundCues(checked, { lineCount: lines.length });
  summary.ambience = checked.filter(c => c.kind === 'ambience').length;
  summary.music = checked.filter(c => c.kind === 'music').length;
  summary.sfx = checked.filter(c => c.kind === 'sfx').length;
  summary.cues = checked.length;
  summary.musicMode = musicCues.length ? (musicCues[0].loop ? 'bed' : 'sting') : 'none';
  summary.jingle = jingleCue?.recipe ?? null;
  summary.suppressed = suppressed.slice(0, 12).map(s => ({ ...s }));
  summary.voice = 'disabled';
  summary.derivedLimit = derivedLimit;
  notes.push(...summarize(checked));
  return { cues: checked, summary, warnings, notes };
}

function summarize(cues) {
  return cues.map(c => `${c.start.toFixed(1)}s ${c.kind} ${c.label} (${c.recipe}, ${c.duration.toFixed(1)}s, gain ${c.gain})`);
}

// Returns a cloned episode carrying the planned timeline-lane soundCues. Never
// mutates the input and never changes dialogue or the picture edit.
export function applySound(episode, project = {}, options = {}) {
  const plan = planSound(episode, project, options);
  const out = structuredClone(episode);
  out.soundCues = plan.cues;
  return out;
}

// Convenience for callers that want both the patched episode and the plan.
export function applySoundWithPlan(episode, project = {}, options = {}) {
  const plan = planSound(episode, project, options);
  const out = structuredClone(episode);
  out.soundCues = plan.cues;
  return { episode: out, plan };
}
