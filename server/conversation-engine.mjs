// Conversational Director engine: durable production, chat routing, revisions,
// versions, renders and creative library/schedule actions.
// See docs/conversational-release.md (shared contract) and docs/conversational-engine.md.
import fs from 'node:fs';
import path from 'node:path';
import {
  CONVERSATION_VERSION, STAGE_IDS, STAGE_DEFS, STAGE_TITLES, CHECKPOINT_IDS, CHECKPOINT_LABELS,
  CHECKPOINT_STAGE, DEFAULT_CHECKPOINTS, DEFAULT_BUDGETS, PROJECT_MODES, CREATIVE_TASKS,
  STAGE_LOCATIONS, EPISODE_KINDS, EMOTIONS, MAX_DURATION, MIN_DURATION, MAX_SCENES, MAX_CAST, PROP_KINDS,
  normalizeProject, normalizeMode, normalizeBrief, normalizeStructured, parseBriefHints, normalizeCheckpointState,
  normalizeProvider, normalizeCheckpoints, normalizeStages, normalizeCreative, emptyCreative,
  normalizeUsage, normalizeProtected, normalizeJob, normalizeRender, normalizeVersion,
  normalizeBriefObject, normalizeBuiltinPlan, buildBuiltinPlan, detectRevisionIntentBuiltin,
  isQuestionBuiltin, genreFromText, episodeKindFor, genreTagFor, mapLocation, nowMs, makeId, slugId, str, arr, isObject,
  clone, clamp, round1, uniqueStrings, errorWith, appendActivity, addMessage, summarizeActivity,
  projectSummary, creativeSummary, formatDuration, providerStatusLabel, ENDPOINTS,
} from '../lib/conversation-contract.mjs';
import { createConversationStore } from './conversation-store.mjs';
import { editSceneCast } from '../lib/scene-cast.mjs';
import { episode as validateNetworkEpisode } from '../lib/network.mjs';
import { telemetrySummary } from '../lib/telemetry-summary.mjs';
import {
  resolveModel, providerReady, defaultModelId, publicModels, publicProviders,
  collectSecrets, redactSecrets, maxTokensForTask as providerMaxTokensForTask,
} from '../lib/providers.mjs';
import {
  extractCreativeIntent, preflightRequirements, requirementFindings,
} from '../lib/creative-intent.mjs';
import { detectWritingQualityIssues, polishScreenplay } from '../lib/conv-writing.mjs';
import { emotionPresets } from '../lib/performance.mjs';
import { decomposeRevisionPrompt } from '../lib/swarm/runner.mjs';
import { subtitles as episodeSubtitles, plan as planRender } from './render.mjs';
import { isStageDirectionText } from '../lib/conv-writing.mjs';
import { blockingForScene, resolvePropKind } from '../lib/conv-scene.mjs';
import { createPropArt } from '../lib/conv-art.mjs';
import { resolveHeroProp } from '../lib/hero-props.mjs';
import { assignDistinctLooks, spreadCastPlacements } from '../lib/cast-looks.mjs';
import { sanitizeSpeakerChyron } from '../lib/speaker-chyron.mjs';
import { clampEpisodeCamera } from '../lib/camera-safety.mjs';
import { applyAnimatedCameraZoom, wantsAnimatedZoom } from '../lib/conv-revise.mjs';
import {
  dialoguePromptExtras, sceneWriteContext, sceneWriteInput, writerCharacters, ensureCreativeContracts, lineIsSilent,
  compileAuthoredScreenplay, presentationLinesFromCompiled, applyStoryBlockingAndCamera,
  isSilentBrief, dialogueQualityReport, runtimeFitReport, inspectEpisodeVisuals, inspectionTimes,
  resolveVisionConfig, normalizeCreativeControls, protectedDialogueIntact,
} from '../lib/creative-runtime.mjs';
import { silentBeatAction, isMissingOrGenericAction } from '../lib/silent-beats.mjs';
import { applyCreativePreset } from '../lib/creative-controls.mjs';
import { runWritersRoomReview, integrateRevisions, blockingFindings, reviewersToRepeat, compareReviews } from '../lib/writers-room.mjs';
import { graphicsHintSchema, graphicsPromptGuide, planEpisodeGraphics, validateGraphicsHints } from '../lib/graphics-director.mjs';
import { applyTargetedRepairs } from '../lib/visual-repair-loop.mjs';
import { actingPresets } from '../lib/acting.mjs';
import { createLiveVisionInspector } from '../lib/vision-provider.mjs';

export const DIRECTOR_MAX_TOKENS = 32000;
const CAST_EMOTIONS = Object.freeze([...new Set([...EMOTIONS, ...Object.keys(emotionPresets)])]);

export function maxTokensForTask(task, opts) {
  // PR #9 harness callers still receive the 32k creative default. Live engine
  // calls pass model/settings so classification can use a tighter task budget
  // while complex screenplay stages stay at 32000 on reasoning models.
  if (opts && (opts.model || opts.settings || opts.requested)) {
    return providerMaxTokensForTask(task, opts);
  }
  return DIRECTOR_MAX_TOKENS;
}

// Only these tasks write lines, so only these read the dialogue guidance.
const DIALOGUE_TASKS = new Set(['scene.write', 'scene.revise']);

export function promptForDirectorTask(task, context = {}) {
  const writes = DIALOGUE_TASKS.has(task);
  const shared = 'Return only the JSON object for this task. Use the structured INPUT (JSON) supplied with this request. Do not repeat the input. Ground characters, rigs and props in the real catalog.'
    + (writes ? ' Write motivated dialogue in each character\'s voice. Honor requested visual gags and payoffs.' : '');
  const extras = [];
  if (writes && context.dialogueGuidance) extras.push(String(context.dialogueGuidance));
  if (context.genreRecipeTitle) extras.push(`Match the ${context.genreRecipeTitle} creative recipe.`);
  if (context.storyBibleQuestion) extras.push(`Keep the central question active: ${context.storyBibleQuestion}`);
  const byTask = {
    'brief.interpret': 'Task: brief.interpret. Parse the user brief into genre, tone, audience, durationSeconds, aspectRatio, artDirection, constraints and themes. Detect explicit duration. Treat "short"/"shorts" as format, not as 9:16, unless the brief also says vertical, portrait, TikTok or Reels.',
    concept: 'Task: concept. Invent an original title, logline and premise that can be staged with the available cast. Include a clear setup and a payoff.',
    cast: 'Task: cast. Create distinct characters with name, role, description, personality and appearance. Match gender and appearance cues in the description so a male character is not given a dress/skirt look.',
    visual: 'Task: visual. Choose one coherent palette, style, lighting, era and mood that fits the brief and catalog.',
    outline: 'Task: outline. Plan scenes with id, title, location, lighting, summary and cast. Scale scene count to the duration and line budget. Escalate to a payoff in the final scene. Prefer therefore/but causal links over and-then summaries.',
    'scene.write': 'Task: scene.write. Write one scene whose line durations fit targetSeconds. Let characters speak in their own rhythm, including sustained explanations when the beat needs them. Keep spoken sentences in text with a speaker and silent:false. Put camera/stage directions in action with silent:true, never in spoken text. Pay off the scene summary. Continue from precedingDialogueTurns without repeating them. Keep every protected or protectedDialogue line word for word. ' + `Direct the acting on lines that matter: emotion is one of ${CAST_EMOTIONS.join(', ')}; gesture is one of ${actingPresets.filter(p => p !== 'auto').join(', ')}; prop names the object the speaker handles. Other values are discarded.`,
    'scene.direction': 'Task: scene.direction. Stage only the supplied scene. Return sceneId, lighting, a short backdropHint, one placement per on-stage actor (actorId, x, y, scale), at most four props (kind, x, y, scale) and four soundEvents (at, kind). Keep actors separated, x 160–1120, y 480–620. ' + `Prop kind is one of ${PROP_KINDS.filter(k => k !== 'vector').join(', ')}, or "vector" with a label for anything else. Use camera.shots only where a shot tells the story (the reveal, the reaction, the payoff): line is the 0-based line index in this scene and shot is one of wide, two, medium, close, ots, reaction, insert (insert also needs prop). Uncovered lines are framed automatically. ${graphicsPromptGuide()}`,
    'revision.plan': 'Task: revision.plan. Translate the user request into operations. Character swaps/recasts must use character.replace and describe the new look so the rig can be re-resolved. Keep character.name <= 48 chars, character.role <= 60, character.description <= 300, summary <= 240, and intent <= 120. On-screen graphics (title card, breaking news banner, ticker, name strap, quote, stat, credits) use op graphics with action add, remove or update, cueType, an optional sceneId and the words to show; never rewrite a scene for them. Camera zoom requests must keep an animation operation whose instruction asks for an animated zoom.',
    'assistant.reply': 'Task: assistant.reply. Answer the user from the current episode context. Do not claim edits that were not applied.',
  };
  return `${byTask[task] || `Task: ${task}.`} ${shared}${extras.length ? ` ${extras.join(' ')}` : ''}`;
}

function verifyRevisionTookEffect({ request, planOps, before, after }) {
  const misses = [];
  const ops = arr(planOps);
  if (ops.some(o => (o?.op || o?.type) === 'character.replace')) {
    const beforeChars = arr(before?.characters);
    const afterChars = arr(after?.characters);
    for (const op of ops.filter(o => (o?.op || o?.type) === 'character.replace')) {
      const prev = beforeChars.find(c => c.id === op.characterId);
      const next = afterChars.find(c => c.id === op.characterId);
      if (!next) { misses.push(`Character ${op.characterId} is missing after the swap.`); continue; }
      const descChanged = String(next.description || next.appearance || next.name || '') !== String(prev?.description || prev?.appearance || prev?.name || '');
      const rigChanged = (next.rig?.base || null) !== (prev?.rig?.base || null);
      if (!descChanged && !rigChanged && op.character?.name && next.name === prev?.name) {
        misses.push(`Character swap for ${prev?.name || op.characterId} did not change description or rig.`);
      }
    }
  }
  if (wantsAnimatedZoom(request) || ops.some(o => wantsAnimatedZoom(o?.instruction || ''))) {
    const animated = arr(after?.episode?.lines).some(line => {
      const keys = line?.camera?.keyframes;
      return Array.isArray(keys) && keys.length >= 2 && Number(keys[keys.length - 1].zoom) > Number(keys[0].zoom);
    });
    if (!animated) misses.push('The requested camera zoom did not produce animated zoom keyframes.');
  }
  const shown = type => arr(after?.episode?.cues).filter(c => c.type === type || (type === 'title-card' && c.type === 'bumper') || type === 'all').length;
  for (const op of ops.filter(o => o?.op === 'graphics' && !o.sceneId && o.action === 'remove')) {
    if (shown(op.cueType)) misses.push(`The ${op.cueType === 'all' ? 'graphics are' : `${op.cueType} graphic is`} still in the episode.`);
  }
  return { ok: misses.length === 0, misses };
}

// ---------------------------------------------------------------------------
// Optional integration modules (owned by other agents; absent on this branch)
// ---------------------------------------------------------------------------
const optionalCache = new Map();
async function optionalImport(spec) {
  if (optionalCache.has(spec)) return optionalCache.get(spec);
  let mod = null;
  try { mod = await import(spec); } catch (error) {
    if (error?.code !== 'ERR_MODULE_NOT_FOUND' && !/Cannot find module|ERR_MODULE_NOT_FOUND|Failed to load/i.test(String(error?.message))) {
      console.warn(`[creative] optional module ${spec} failed to load: ${error.message}`);
    }
    mod = null;
  }
  optionalCache.set(spec, mod);
  return mod;
}
const REVISE = () => optionalImport('../lib/conv-revise.mjs');
const QA = () => optionalImport('../lib/conv-qa.mjs');
const WRITING = () => optionalImport('../lib/conv-writing.mjs');
const SCENE = () => optionalImport('../lib/conv-scene.mjs');
const CAST = () => optionalImport('../lib/conv-cast.mjs');
const ART = () => optionalImport('../lib/conv-art.mjs');
const RESOURCES = () => optionalImport('./conv-resources.mjs');
const LLM = () => optionalImport('./conversation-llm.mjs');

const cancelled = (message = 'Cancelled') => errorWith(499, 'cancelled', message);
const isAbortError = error => error?.code === 'cancelled' || error?.name === 'AbortError' || error?.code === 'ABORT_ERR';

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < String(text).length; i++) { h ^= String(text).charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFor(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function unwrap(value, keys) {
  if (!isObject(value)) return value;
  for (const key of keys) if (key in value && value[key] !== undefined && value[key] !== null && !(key === 'scene' && !isObject(value[key]))) return value[key];
  return value;
}
function deepEqual(a, b) {
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return a === b; }
}
function sceneTargets(totalSeconds, count) {
  const n = Math.max(1, count);
  const base = Math.max(1, round1(totalSeconds / n));
  const out = Array.from({ length: n }, () => base);
  let diff = round1(totalSeconds - base * n);
  let i = 0;
  while (Math.abs(diff) > 0.04 && i < 100) {
    const idx = diff > 0 ? (i % n) : (n - 1 - (i % n));
    if (diff > 0) { out[idx] = round1(out[idx] + 0.1); diff = round1(diff - 0.1); }
    else if (out[idx] > 1) { out[idx] = round1(out[idx] - 0.1); diff = round1(diff + 0.1); }
    i++;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Built-in deterministic mock writer (used only when conv-writing is absent or
// provider.kind === 'mock'); generic keyword heuristics, no prompt recognition.
// ---------------------------------------------------------------------------
const STOPWORDS = new Set('about after again also always another around because before being between could every first from have into just like make many more most much must never only other over same should some something than that their them then there these thing think this those through under very want what when where which while with without would your yours scene scenes second seconds short story film video clip make create direct director please write generate episode animated animation cartoon comedy comedic funny mystery drama dramatic documentary news talk show game vertical square friends friend loses lose'.split(' '));

function keyWords(text) {
  const seen = new Set();
  const out = [];
  for (const w of String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/)) {
    if (w.length < 4 || STOPWORDS.has(w) || /^\d+$/.test(w) || seen.has(w)) continue;
    seen.add(w); out.push(w);
  }
  return out;
}

const GENRE_PROFILES = {
  comedy: {
    label: 'comedy', titles: ['The Big Mix-Up', 'A Very Small Disaster', 'Wrong Day, Right Idea', 'The Last Slice'],
    locations: ['cafe', 'studio', 'kitchen', 'park', 'street', 'apartment'],
    props: ['cup', 'box', 'phone', 'cake', 'sign'],
    openers: ['Okay, nobody panic. I may have misplaced something.', 'I have a plan. It is not a good plan, but it is a plan.', 'Why is everyone staring at me like that?'],
    middles: ['That was not part of the plan. At all.', 'I told you we should have labeled the boxes.', 'You said this would be simple. You lied.', 'Hold on. I think I figured it out. Maybe.', 'This is fine. Everything is completely fine.', 'Quick question: whose idea was this again?', 'Nobody move. I have a brilliant idea.', 'We are absolutely not asking for directions.'],
    closers: ['Well, that went better than expected. Somehow.', 'I am never doing this again. Until tomorrow.', 'Let us agree to never speak of this again.', 'Next time, we follow the instructions.'],
  },
  mystery: {
    label: 'mystery', titles: ['The Missing Clue', 'A Quiet Alibi', 'The Locked Room', 'One Detail Off'],
    locations: ['library', 'restaurant', 'apartment', 'street', 'studio', 'banquet'],
    props: ['sign', 'phone', 'bench', 'box', 'lamp'],
    openers: ['The door was locked from the inside. So how did they leave?', 'Something about this room does not add up.', 'You said the key was on the table. It is not.'],
    middles: ['Look at the dust. Someone moved that chair recently.', 'Every clue points one direction, and I do not like it.', 'The witness said midnight, but the clock stopped at ten.', 'Wait. Read that note again. Slowly.', 'Nobody leaves a room this tidy by accident.', 'There is one detail we keep overlooking.', 'Check the window latch. Just trust me.', 'The timeline has a gap right here.'],
    closers: ['So the answer was right in front of us the whole time.', 'Case closed. And I want it on record that I solved it.', 'The truth was never hidden. We just did not look.', 'Let us go. I have a report to write.'],
  },
  'sci-fi': {
    label: 'sci-fi', titles: ['Signal From Tomorrow', 'The Quiet Orbit', 'System Anomaly', 'A Small Glitch in Time'],
    locations: ['studio', 'street', 'apartment', 'classroom', 'library', 'park'],
    props: ['phone', 'lamp', 'box', 'sign', 'chair'],
    openers: ['Systems online. Engines holding at eighty percent.', 'The signal is coming from inside the station.', 'Captain, you need to see this reading.'],
    middles: ['The airlock cycled twice. Nobody was on the manifest.', 'If the core overloads, we have four minutes. Maybe three.', 'I recalibrated the sensor. It is saying the same thing.', 'That transmission is dated three years from now.', 'Keep the shields steady. I will handle the nav array.', 'The machine learned something new. I do not think it likes it.', 'Run the scan again. This time watch the edges.', 'Whatever we woke up, it is listening.'],
    closers: ['Engage the thrusters. We are going home.', 'Log it. Nobody is going to believe us anyway.', 'Systems nominal. Mission complete.', 'Next stop: wherever that signal came from.'],
  },
  drama: {
    label: 'drama', titles: ['A Quiet Turning', 'What We Kept', 'The Long Way Home', 'After the Rain'],
    locations: ['apartment', 'cafe', 'park', 'restaurant', 'street', 'kitchen'],
    props: ['chair', 'cup', 'plant', 'phone', 'lamp'],
    openers: ['I did not think you would actually show up.', 'We need to talk about what happened last night.', 'You have been quiet all morning.'],
    middles: ['I know I messed up. I am trying to make it right.', 'You always decide for both of us. Did you ever ask me?', 'I kept the letter. I do not know why.', 'It is not about the money. It never was.', 'If we walk away now, we do not get to come back.', 'I am not asking you to forgive me. Just listen.', 'I have been holding onto this for a long time.', 'Tell me the truth. I can take it.'],
    closers: ['Maybe tomorrow we can start again.', 'Thank you. For staying.', 'I think we are going to be okay.', 'Let us go home.'],
  },
  documentary: {
    label: 'documentary', titles: ['Inside the Story', 'The Untold Chapter', 'A Closer Look', 'Where It Began'],
    locations: ['library', 'studio', 'street', 'park', 'classroom', 'cafe'],
    props: ['chair', 'bench', 'lamp', 'sign', 'box'],
    openers: ['Every town has a story it tells itself.', 'This is where the story begins.', 'Look closely at what is right in front of us.'],
    middles: ['Each detail reveals a little more of the whole picture.', 'The people here have adapted in unexpected ways.', 'What looks ordinary at first is anything but.', 'History leaves marks, if you know where to look.', 'One decision changed everything that followed.', 'The evidence tells a quieter story than the legend.', 'Consider how much has changed in a single generation.', 'The record is incomplete, and that matters.'],
    closers: ['And so the story continues, one day at a time.', 'What we found here changes how we see the rest.', 'The record is clear. The meaning is ours to make.', 'Tomorrow, the work begins again.'],
  },
  news: {
    label: 'news', titles: ['The Evening Brief', 'News at the Hour', 'The Latest Report', 'Developing Story'],
    locations: ['studio', 'street', 'classroom', 'cafe', 'apartment', 'library'],
    props: ['mic', 'sign', 'phone', 'chair', 'lamp'],
    openers: ['Good evening. Here is what we know right now.', 'We are following a developing story tonight.', 'Our top story comes to us from the heart of the city.'],
    middles: ['Officials say the situation is still developing.', 'We have a team on the ground gathering details.', 'Sources close to the matter describe a busy scene.', 'Residents are being asked to stay calm and stay informed.', 'We will bring you updates as soon as they are confirmed.', 'Here is what separates fact from rumor tonight.', 'We go now to our correspondent at the scene.', 'More information is expected later this hour.'],
    closers: ['We will have more on this story as it develops.', 'That is all for this bulletin. Stay informed.', 'Thank you for watching. Good night.', 'We return now to our regular programming.'],
  },
  talk: {
    label: 'talk', titles: ['The Late Conversation', 'Table for Two', 'The Guest List', 'After the Show'],
    locations: ['studio', 'cafe', 'restaurant', 'apartment', 'park', 'banquet'],
    props: ['chair', 'mic', 'cup', 'table', 'plant'],
    openers: ['Welcome back. I am so glad you could join us tonight.', 'Our first guest needs no introduction, but I will do one anyway.', 'You have had quite a year. Tell us everything.'],
    middles: ['That is a great story. Did it really happen that way?', 'I have to ask about the moment everything changed.', 'The audience is dying to know what happened next.', 'Let me push back a little on that.', 'That is honest. I appreciate that.', 'So what would you tell someone starting out today?', 'I heard the story, but I want the details.', 'Nobody has asked you that before, have they?'],
    closers: ['Thank you so much for being here tonight.', 'We are out of time, but what a conversation.', 'Give it up for our guests, everyone.', 'That is our show. See you next time.'],
  },
  game: {
    label: 'game show', titles: ['Quickfire Round', 'The Big Prize', 'Final Answer', 'Beat the Buzzer'],
    locations: ['studio', 'classroom', 'banquet', 'cafe', 'park', 'restaurant'],
    props: ['mic', 'podium', 'sign', 'chair', 'lamp'],
    openers: ['Welcome to the show, where knowledge is the only prize.', 'Our contestants are ready. Let us play.', 'Here is your first question, and take your time.'],
    middles: ['Is that your final answer? Say it like you mean it.', 'So close. Let us see what the board says.', 'The score is tightening. This round matters.', 'You can pass, or you can play. What will it be?', 'Let us go to the next challenge.', 'That answer surprised everyone in the studio.', 'Ten seconds on the clock. Stay focused.', 'The audience is on the edge of their seats.'],
    closers: ['And we have a winner. What a finish.', 'Thank you for playing. You were fantastic.', 'That is the game. Join us again next round.', 'Let us hear it for all of our contestants.'],
  },
  commercial: {
    label: 'commercial', titles: ['A Fresher Morning', 'Made for Every Day', 'The Simple Upgrade', 'Better Starts Here'],
    locations: ['kitchen', 'cafe', 'apartment', 'street', 'studio', 'restaurant'],
    props: ['cup', 'box', 'table', 'phone', 'sign'],
    openers: ['Tired of the same old morning routine?', 'Introducing the smarter way to start your day.', 'What if one small change made everything easier?'],
    middles: ['It is simple, fast, and made for real life.', 'No fuss. No mess. Just results you can see.', 'Designed for busy people who want more from their day.', 'One step. That is really all it takes.', 'Try it once and you will notice the difference.', 'Made with care, and built to last.', 'Less clutter, more of what matters.', 'Every detail is there for a reason.'],
    closers: ['Try it today and see the difference for yourself.', 'Because better days start with simpler choices.', 'Available now. Ask for it by name.', 'Your next great day starts here.'],
  },
  educational: {
    label: 'educational', titles: ['How It Works', 'Three Simple Ideas', 'The Pattern Behind It', 'A Quick Lesson'],
    locations: ['classroom', 'studio', 'library', 'cafe', 'park', 'apartment'],
    props: ['chair', 'sign', 'box', 'lamp', 'table'],
    openers: ['Have you ever wondered how this actually works?', 'Let us break this down into three simple ideas.', 'Here is a neat trick to remember it.'],
    middles: ['Think of it like a set of building blocks.', 'First we look at the cause, then the effect.', 'The key is to notice the pattern.', 'Once you see it, you cannot unsee it.', 'Let us try a quick example together.', 'That is why the order matters so much.', 'Here is the part people usually miss.', 'Try it yourself and watch what happens.'],
    closers: ['And that is how it works. Pretty neat, right?', 'Try explaining it to someone else to lock it in.', 'Remember: small steps lead to big understanding.', 'Great question. Keep exploring.'],
  },
  general: {
    label: 'story', titles: ['The Turning Point', 'A Small Beginning', 'One Fine Day', 'The Unlikely Plan'],
    locations: ['cafe', 'street', 'park', 'apartment', 'studio', 'library'],
    props: ['cup', 'chair', 'phone', 'box', 'plant'],
    openers: ['So this is where it all starts.', 'I have been thinking about what you said.', 'You made it. I was not sure you would.'],
    middles: ['Let me tell you how this really happened.', 'The plan sounded better in my head.', 'We have one shot at this. Let us take it.', 'Honestly, I did not expect that answer.', 'Everything changes if we do this together.', 'Wait. Say that again. Slowly.', 'I think we are finally onto something.', 'One step at a time. That is all it takes.'],
    closers: ['And that is how it all came together.', 'Not bad for a day like this.', 'Let us do it again sometime.', 'The rest, as they say, is history.'],
  },
};

const NAME_BANK = ['Maya', 'Leo', 'Nora', 'Theo', 'Ivy', 'Sam', 'Rosa', 'Owen', 'Jules', 'Priya', 'Marco', 'Lena', 'Kai', 'June', 'Felix', 'Zara', 'Hugo', 'Tess', 'Ari', 'Bea'];
const ROLE_CYCLE = ['lead', 'foil', 'skeptic', 'sidekick', 'mentor', 'rival', 'expert', 'rookie'];
const ROLE_DESC = {
  lead: 'drives the action and makes the big decision', foil: 'pushes back and asks the questions everyone is thinking',
  skeptic: 'doubts every plan until the evidence is in', sidekick: 'brings energy and loyalty to every scene',
  mentor: 'offers hard-won advice at exactly the wrong moment', rival: 'wants to win, and usually says so',
  expert: 'knows the facts and is not shy about sharing them', rookie: 'is new, eager and full of surprises',
};
const TRAITS = ['curious', 'stubborn', 'warm', 'witty', 'practical', 'dramatic', 'optimistic', 'cautious'];
const LOOKS = ['bright everyday clothes and a confident walk', 'a neat jacket and an expressive face', 'practical layers and quick hands', 'a bold splash of color and an easy smile'];
const SCENE_TITLES = ['The Opening', 'A Small Complication', 'The Turn', 'What Matters Most', 'The Reveal', 'Loose Ends', 'The Big Finish', 'One Last Thing', 'And So It Begins'];
const SCENE_BEATS = [
  'sets the scene and introduces the problem', 'raises the stakes and complicates the plan', 'turns the story in a new direction',
  'reveals what is really going on', 'brings the characters together for the final push', 'resolves the tension and lands the ending',
  'adds one more surprise before the close', 'ties the last knot and leaves a smile', 'opens the story in motion',
];

function profileFor(genre, text) {
  if (genre && GENRE_PROFILES[genre]) return GENRE_PROFILES[genre];
  const detected = genreFromText(text || '');
  return GENRE_PROFILES[detected] || GENRE_PROFILES.general;
}
function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
function themeWords(project) {
  const words = keyWords(project?.brief?.raw || '');
  return words.length ? words : ['friendship', 'surprise'];
}
function briefGenre(project) {
  return project?.brief?.structured?.genre && project.brief.structured.genre !== 'general'
    ? project.brief.structured.genre : genreFromText(project?.brief?.raw || '');
}

export function builtinMockTask(task, input = {}, project = null) {
  const briefStructured = project?.brief?.structured || {};
  const rawBrief = project?.brief?.raw || '';
  const genre = briefStructured.genre && briefStructured.genre !== 'general' ? briefStructured.genre : genreFromText(rawBrief);
  const profile = profileFor(genre, rawBrief);
  const seedBase = hashSeed(`${rawBrief}|${task}|${input?.sceneIndex ?? ''}|${input?.scene?.id ?? ''}|${genre}|${input?.tone ?? ''}|${input?.prompt ?? ''}|${input?.salt ?? ''}`);
  const rng = rngFor(seedBase);
  const pick = list => list[Math.floor(rng() * list.length) % list.length];
  const words = themeWords(project);
  const word = words[Math.floor(rng() * words.length) % words.length];
  const duration = briefStructured.durationSeconds || 60;

  if (task === 'brief.interpret') {
    return {
      genre: genre || 'general', tone: briefStructured.tone || 'warm', audience: briefStructured.audience || 'general',
      durationSeconds: briefStructured.durationSeconds || parseBriefHints(input?.brief || rawBrief).durationSeconds,
      aspectRatio: briefStructured.aspectRatio || '16:9', artDirection: briefStructured.artDirection || '',
      constraints: uniqueStrings([...(briefStructured.constraints || []), ...(input?.constraints || [])], 20),
      themes: uniqueStrings([...(briefStructured.themes || []), capitalize(word)], 8),
      autonomy: briefStructured.autonomy || 'high', editorialMode: 'fiction',
      logline: `A ${briefStructured.tone || 'warm'} ${profile.label} about ${word}.`,
    };
  }
  if (task === 'concept') {
    const chars = arr(input?.characters).length ? input.characters : arr(project?.creative?.characters);
    const lead = (chars[0]?.name) || pick(NAME_BANK);
    const other = (chars[1]?.name) || pick(NAME_BANK.filter(n => n !== lead));
    const title = `${pick(profile.titles)}${/\b(variation|another|different)\b/i.test(rawBrief) ? ' Again' : ''}`.slice(0, 90);
    const location = pick(profile.locations);
    const conflict = `a surprise tied to ${word} turns an ordinary day upside down`;
    const resolution = `${lead}${other && other !== lead ? ` and ${other}` : ''} turn the mix-up into a moment worth remembering`;
    return {
      title,
      logline: `A ${briefStructured.tone || 'warm'} ${profile.label} about ${word}: ${conflict}.`,
      premise: `In a lively ${location}, ${lead} expects a normal day. Instead, ${conflict}. Together with the people around them, ${lead} has to ${resolution} before time runs out.`,
      genre: genre || 'general', tone: briefStructured.tone || 'warm',
      themes: uniqueStrings([capitalize(profile.label), capitalize(word), briefStructured.audience || 'general'], 6),
      setting: location,
      conflict, resolution,
      tagline: pick([`Some days do not go to plan.`, `The best stories start with a mess.`, `One small moment changes everything.`, `It started simply enough.`]),
    };
  }
  if (task === 'cast') {
    const count = Math.round(clamp(input?.count ?? briefStructured.castCount ?? 2, 1, MAX_CAST));
    const existing = arr(input?.existingCharacters);
    if (existing.length >= count && input?.keepExisting) return { characters: existing.slice(0, count) };
    const offset = Math.floor(rng() * NAME_BANK.length);
    const characters = [];
    for (let i = 0; i < count; i++) {
      const name = existing[i]?.name || NAME_BANK[(offset + i) % NAME_BANK.length];
      const role = ROLE_CYCLE[i % ROLE_CYCLE.length];
      characters.push({
        id: `ch-${slugId(name, `char-${i + 1}`)}`,
        name, role,
        description: `${name} is the ${role} who ${ROLE_DESC[role]}.`,
        personality: `${pick(TRAITS)}, ${pick(TRAITS.filter(t => t !== 'warm'))}, and always ready to speak up`,
        appearance: pick(LOOKS),
        emotion: ['warm', 'neutral', 'triumphant', 'suspicious', 'nervous'][i % 5],
      });
    }
    // Guarantee unique ids and names.
    const names = new Set();
    for (const c of characters) {
      let n = c.name; let k = 2;
      while (names.has(n.toLowerCase())) n = `${c.name} ${k++}`;
      c.name = n; names.add(n.toLowerCase());
      c.id = `ch-${slugId(n, c.id)}`;
    }
    return { characters };
  }
  if (task === 'visual') {
    const palettes = [['#1b2a4a', '#56efdb', '#f7b267'], ['#2a1b3d', '#ff86b9', '#ffe66d'], ['#132a2b', '#74bfff', '#f4f1de'], ['#2b2118', '#eabe72', '#a8dadc']];
    const palette = pick(palettes);
    return {
      palette, style: pick(['clean flat vector', 'bold editorial illustration', 'soft storybook vector']),
      lighting: /night|dark|noir/i.test(rawBrief) ? 'night' : /dusk|sunset|evening/i.test(rawBrief) ? 'dusk' : 'day',
      era: 'present', mood: briefStructured.tone || 'warm', notes: briefStructured.artDirection || '',
    };
  }
  if (task === 'outline') {
    const count = Math.round(clamp(input?.count ?? input?.sceneCount ?? briefStructured.sceneCount ?? 3, 1, MAX_SCENES));
    const chars = arr(input?.characters).length ? input.characters : arr(project?.creative?.characters);
    if (!chars.length) throw new Error('Outline requires characters');
    const lead = chars[0];
    const locs = [...profile.locations].sort(() => rng() - 0.5);
    // Prefer a location hinted by the brief for the first scene.
    const hinted = STAGE_LOCATIONS.find(loc => LOCATION_PATTERN(loc).test(rawBrief));
    if (hinted) { const i = locs.indexOf(hinted); if (i > 0) { locs.splice(i, 1); locs.unshift(hinted); } else if (i < 0) locs.unshift(hinted); }
    const beatOffset = Math.floor(rng() * SCENE_BEATS.length);
    const scenes = [];
    for (let i = 0; i < count; i++) {
      const summary = i === 0
        ? `${lead.name} and friends ${SCENE_BEATS[beatOffset % SCENE_BEATS.length]} around ${word}.`
        : i === count - 1 && count > 1
          ? `${lead.name} ${SCENE_BEATS[(beatOffset + 5) % SCENE_BEATS.length]} in a satisfying finale.`
          : `${lead.name} and the others ${SCENE_BEATS[(beatOffset + i) % SCENE_BEATS.length]}.`;
      const cast = count === 1 || chars.length <= 2 ? chars.map(c => c.id) : [chars[0].id, chars[1 + ((i) % Math.max(1, chars.length - 1))].id].filter((v, idx, a) => v && a.indexOf(v) === idx);
      if (!cast.length) cast.push(chars[0].id);
      scenes.push({
        id: `s${i + 1}`,
        title: `${SCENE_TITLES[(beatOffset + i) % SCENE_TITLES.length]}`.slice(0, 60),
        location: locs[i % locs.length],
        lighting: /night|dark|noir/i.test(rawBrief) ? 'night' : i === count - 1 && count > 2 ? 'dusk' : 'day',
        summary: summary.slice(0, 200),
        cast,
      });
    }
    return { scenes };
  }
  if (task === 'scene.write') {
    const scene = isObject(input?.scene) ? input.scene : {};
    const chars = arr(input?.characters).length ? input.characters : arr(project?.creative?.characters);
    const sceneCast = arr(scene.cast).length ? scene.cast : chars.map(c => c.id);
    const speakers = (sceneCast.length ? sceneCast : chars.map(c => c.id)).filter(id => chars.some(c => c.id === id));
    const cast = speakers.length ? speakers : chars.slice(0, 1).map(c => c.id);
    if (!cast.length) throw new Error('Scene needs at least one character');
    let target = Number(input?.targetSeconds);
    if (!Number.isFinite(target) || target <= 0) target = Math.max(3, duration / Math.max(1, briefStructured.sceneCount || 3));
    target = clamp(target, 1, 60);
    const idx = Number.isInteger(input?.sceneIndex) ? input.sceneIndex : 0;
    const total = Math.max(1, input?.sceneCount ?? briefStructured.sceneCount ?? 3);
    const promptExtra = str(input?.prompt || '', 300);
    const sceneProfile = input?.tone && GENRE_PROFILES[input.tone] ? GENRE_PROFILES[input.tone] : profile;
    const closerBank = sceneProfile.closers;
    const middleBank = sceneProfile.middles;
    const openerBank = sceneProfile.openers;
    const silentScene = isSilentBrief(rawBrief, briefStructured, project?.creative?.concept);
    if (silentScene) {
      const beats = [
        `${chars.find(c => c.id === cast[0])?.name || 'Someone'} freezes as the ${word} shifts.`,
        `${chars.find(c => c.id === cast[cast.length - 1])?.name || 'Someone'} hides the ${word} and waits.`,
        `The ${word} rattles; both stare at it.`,
      ];
      const silentLines = [];
      let left = target;
      let n = 0;
      while (left > 0.05 && n < 8) {
        const d = clamp(round1(Math.min(left, n === 0 ? Math.min(3.2, left) : Math.min(3, left))), 1, 30);
        silentLines.push({ speaker: null, text: '', duration: d, silent: true, kind: 'silent_action', action: beats[n % beats.length] });
        left = round1(left - d);
        n++;
      }
      return {
        id: scene.id || `s${idx + 1}`, title: scene.title || `Scene ${idx + 1}`, location: scene.location, lighting: scene.lighting,
        cast, lines: silentLines,
      };
    }
    const lines = [];
    let remaining = target;
    let i = 0;
    let safety = 0;
    while ((remaining > 0.05 || lines.length === 0) && safety++ < 80) {
      let d = Math.min(remaining, [3.6, 3.2, 4.0, 3.4, 2.8][(i + seedBase) % 5]);
      if (d < 1) {
        if (lines.length) { lines[lines.length - 1].duration = round1(Math.min(30, lines[lines.length - 1].duration + d)); break; }
        d = 1;
      }
      d = clamp(round1(d), 1, 30);
      let text;
      if (promptExtra && i === 0) text = pick([...middleBank, ...closerBank]);
      else if (promptExtra) text = pick(i === lines.length ? middleBank : closerBank);
      else if (i === 0 && idx === 0) text = pick(openerBank);
      else if (remaining - d <= 0.6 && (idx === total - 1 || lines.length >= 1)) text = pick(closerBank);
      else text = pick(middleBank);
      if (promptExtra && /press|courtroom|interrogat|interview|broadcast/i.test(promptExtra) && i === 0) {
        text = `Welcome. Let us get straight to the point about ${word}.`;
      }
      lines.push({ speaker: cast[i % cast.length], text: text.slice(0, 200), duration: d });
      remaining = round1(remaining - d);
      i++;
    }
    // Trim/extend so the scene hits its target closely.
    let sum = lines.reduce((s, l) => s + l.duration, 0);
    if (sum < target - 0.05) {
      lines.push({ speaker: cast[lines.length % cast.length], text: pick(closerBank).slice(0, 200), duration: clamp(round1(target - sum), 1, 30) });
    } else if (sum > target + 0.05) {
      let excess = round1(sum - target);
      while (excess > 0.04 && lines.length > 1) {
        const last = lines[lines.length - 1];
        const take = Math.min(excess, last.duration - 1);
        if (take > 0.04) { last.duration = round1(last.duration - take); excess = round1(excess - take); }
        else { lines.pop(); excess = round1(excess); }
        if (excess > 0.04 && excess < 0.05) break;
      }
      sum = lines.reduce((s, l) => s + l.duration, 0);
      if (Math.abs(sum - target) > 0.05 && lines.length) lines[lines.length - 1].duration = clamp(round1(lines[lines.length - 1].duration + (target - sum)), 1, 30);
    }
    return {
      id: scene.id || `s${idx + 1}`, title: scene.title || SCENE_TITLES[idx % SCENE_TITLES.length],
      location: scene.location || profile.locations[idx % profile.locations.length],
      lighting: scene.lighting || 'day', cast, lines,
    };
  }
  if (task === 'scene.direction') {
    const scene = isObject(input?.scene) ? input.scene : {};
    const chars = arr(input?.characters).length ? input.characters : arr(project?.creative?.characters);
    const sceneCast = arr(scene.cast).length ? scene.cast : chars.map(c => c.id);
    const cast = sceneCast.filter(id => chars.some(c => c.id === id));
    const list = cast.length ? cast : chars.map(c => c.id);
    const placements = spreadCastPlacements(list);
    const propBank = profile.props;
    const props = [];
    if (propBank.length) {
      props.push({ id: `prop-${idxSafe(scene.id)}-desk`, kind: propBank[seedBase % propBank.length], x: 1030, y: 590, scale: 0.8, label: word.slice(0, 18).toUpperCase() });
      if (seedBase % 3 === 0) props.push({ id: `prop-${idxSafe(scene.id)}-side`, kind: propBank[(seedBase + 1) % propBank.length], x: 180, y: 600, scale: 0.7 });
    }
    return {
      sceneId: scene.id, lighting: scene.lighting || 'day',
      backdropHint: `${mapLocation(scene.location, `${scene.setting || ''} ${scene.description || ''} ${scene.summary || ''} ${scene.title || ''}`, scene.location || 'apartment')} for ${scene.title || 'scene'} (${genre})`,
      placements, props,
      soundEvents: [{ at: 0.3, kind: 'ambience', label: `${scene.location || 'room'} ambience` }, { at: 1.0, kind: 'sfx', label: 'soft accent' }],
    };
  }
  if (task === 'scene.breakdown') {
    const scenes = arr(input?.screenplay?.scenes);
    const needs = [];
    for (const sc of scenes) {
      needs.push({ kind: 'scene', sceneId: sc.id, description: `${mapLocation(sc.location, `${sc.setting || ''} ${sc.description || ''} ${sc.summary || ''} ${sc.title || ''}`, sc.location || 'apartment')} — ${sc.setting || sc.description || sc.location || sc.title || sc.id}` });
      const kinds = new Set(profile.props);
      for (const line of arr(sc.lines)) if (line.prop && kinds.has(line.prop)) needs.push({ kind: 'prop', sceneId: sc.id, description: `${line.prop} for scene ${sc.id}`, spec: { kind: line.prop } });
    }
    return { needs };
  }
  if (task === 'script.review') {
    return { verdict: 'accept', issues: [], stats: {} };
  }
  if (task === 'scene.revise') {
    return { scenes: arr(input?.scenes), repairs: [] };
  }
  if (task === 'qa.review') {
    return { verdict: 'pass', issues: [], checks: [] };
  }
  if (task === 'revision.plan') {
    return buildBuiltinPlan(input?.request || input?.text || input?.prompt || rawBrief, project || { creative: { screenplay: { scenes: arr(input?.scenes) }, characters: arr(input?.characters) } });
  }
  if (task === 'assistant.reply') {
    return { text: assistantFallbackText(input || {}, project) };
  }
  return { ok: true };
}
const LOCATION_PATTERN = loc => new RegExp(`\\b(${loc === 'cafe' ? 'caf[eé]|coffee' : loc}${loc === 'library' ? '|books|librar\\w*' : ''})\\b`, 'i');
const LOCATION_HINTS = [
  ['library', /\b(librar\w*|bookshelf|books|archive)\b/i], ['cafe', /\b(caf[eé]|coffee shop|barista|espresso)\b/i],
  ['kitchen', /\b(kitchen|bakery|bake|baking|chef|cook\w*|bread|recipe)\b/i], ['restaurant', /\b(restaurant|diner|bistro|dining|waiter|menu|press room|press conference|courtroom)\b/i],
  ['classroom', /\b(classroom|school|teacher|student|lecture|university|college)\b/i], ['park', /\b(park|garden|outdoors|bench|lawn|trees?)\b/i],
  ['apartment', /\b(apartment|flat|living room|home|house|bedroom|sofa)\b/i], ['studio', /\b(studio|set|broadcast|television|tv|stage|podcast)\b/i],
  ['banquet', /\b(banquet|hall|ballroom|party|wedding|gala|reception)\b/i], ['street', /\b(street|city|downtown|sidewalk|alley|crosswalk|town)\b/i],
];
function matchLocationHint(text) {
  for (const [loc, re] of LOCATION_HINTS) if (re.test(String(text || ''))) return loc;
  return null;
}

function idxSafe(id) { return String(id ?? 'scene').replace(/[^a-zA-Z0-9_-]/g, '') || 'scene'; }

function assistantFallbackText(input, project) {
  const question = str(input?.question || input?.text, 400);
  const title = project?.creative?.concept?.title || project?.title || 'this episode';
  const ep = project?.episode;
  if (!ep) {
    if (!project?.brief?.raw) return 'Tell me what kind of episode you want — a premise, a mood, how long it should run, and how many characters. I can take it from there.';
    return `I have your brief: “${project.brief.raw.slice(0, 140)}”. Send a new message or resume production to keep going.`;
  }
  const scenes = arr(project.creative?.screenplay?.scenes);
  const dur = ep.lines.reduce((s, l) => s + (Number(l.duration) || 0), 0);
  const names = arr(project.creative?.characters).map(c => c.name).join(', ');
  if (/what.*(next|happen)|how.*end|ending/i.test(question)) {
    const last = scenes[scenes.length - 1];
    return `“${title}” runs ${formatDuration(dur)} across ${scenes.length} scene${scenes.length === 1 ? '' : 's'} and features ${names || 'the cast'}. The final scene is “${last?.title || 'the finale'}”: ${last?.summary || 'a short closing beat.'}`;
  }
  return `“${title}” is ready: ${scenes.length} scene${scenes.length === 1 ? '' : 's'}, ${formatDuration(dur)}, starring ${names || 'the cast'}. I can explain choices, adjust specific scenes, change the tone or ending, or you can edit manually in the advanced editor.`;
}

// ---------------------------------------------------------------------------
// Built-in fallback episode builder (valid via lib/network.mjs episode())
// ---------------------------------------------------------------------------
export function builtinBuildEpisode(project) {
  const creative = normalizeCreative(project.creative);
  const characters = creative.characters;
  if (!characters.length) throw new Error('Cannot build an episode without characters');
  const scenes = arr(creative.screenplay?.scenes);
  if (!scenes.length) throw new Error('Cannot build an episode without screenplay scenes');
  const now = Date.now();
  const episodeId = project.episodeId || `ce-${String(project.id || 'project').replace(/^cp-/, '')}`;
  const names = [];
  const seenNames = new Set();
  const actorIds = [];
  const actors = characters.map((c, i) => {
    let name = str(c.name, 48) || `Actor ${i + 1}`;
    let k = 2; while (seenNames.has(name.toLowerCase())) name = `${str(c.name, 44)} ${k++}`;
    seenNames.add(name.toLowerCase());
    names.push(name);
    const actorId = `a${i + 1}`;
    actorIds.push(actorId);
    const actor = { id: actorId, name, role: str(c.role, 100) || 'cast' };
    const emo = CAST_EMOTIONS.includes(c.emotion) ? c.emotion : (CAST_EMOTIONS.includes(c.emotion?.base) ? c.emotion.base : null);
    if (emo) actor.emotion = emo;
    if (isObject(c.rig) && typeof c.rig.base === 'string') actor.rig = c.rig;
    return actor;
  });
  const roleFor = id => { const i = characters.findIndex(c => c.id === id); return i >= 0 ? actorIds[i] : actorIds[0]; };
  const W = 1280, H = 720;
  const stageScenes = [];
  const lines = [];
  let cursor = 0;
  let lineIndex = 0;
  const warnings = [];
  const sceneMeta = [];
  for (let si = 0; si < scenes.length; si++) {
    const sc = scenes[si];
    const sid = `s${si + 1}`;
    const location = mapLocation(sc.location, `${sc.setting || ''} ${sc.description || ''} ${sc.summary || ''} ${project.brief?.raw || ''}`, 'apartment');
    const lighting = ['day', 'dusk', 'night'].includes(sc.lighting) ? sc.lighting : 'day';
    const direction = isObject(creative.sceneDirections?.[sc.id]) ? creative.sceneDirections[sc.id] : {};
    let castIds = arr(sc.cast).map(id => { const c = characters.find(ch => ch.id === id || ch.name.toLowerCase() === String(id).toLowerCase()); return c?.id; }).filter(Boolean);
    castIds = [...new Set(castIds)];
    if (!castIds.length) castIds = characters.map(c => c.id);
    const lookedUp = castIds.map(roleFor);
    const actorForPlacement = value => {
      const raw = value?.actorId || value?.id;
      if (actorIds.includes(raw)) return raw;
      const mapped = roleFor(raw);
      return actorIds.includes(mapped) ? mapped : null;
    };
    const approvedRaw = arr(direction.placements).length ? arr(direction.placements) : (arr(direction.actors).length ? arr(direction.actors) : []);
    const approvedPlacements = approvedRaw.map(p => {
      const actorId = actorForPlacement(p);
      return actorId ? { ...p, actorId } : null;
    }).filter(Boolean);
    const placements = approvedPlacements.length ? approvedPlacements : spreadCastPlacements(lookedUp);
    const props = [];
    for (const [pi, p] of arr(direction.props).entries()) {
      if (!isObject(p)) continue;
      const mapped = resolvePropKind(p);
      const hero = resolveHeroProp([p.kind, p.label, p.name, p.description].filter(Boolean).join(' '));
      const kind = mapped === 'vector' || mapped === 'coffee-machine' || hero.kind === 'vector'
        ? 'vector'
        : (GENRE_PROFILE_PROP_KINDS.has(mapped) ? mapped : (hero.kind !== 'box' ? hero.kind : (mapped === 'box' ? 'box' : 'vector')));
      const prop = { id: `p${si + 1}-${pi + 1}`, kind, x: clamp(Number(p.x) || 1040, 60, W - 60), y: clamp(Number(p.y) || 590, 380, 690), scale: clamp(Number(p.scale) || 0.8, 0.2, 2) };
      if (p.label) prop.label = String(p.label).slice(0, 24);
      if (kind === 'vector') {
        try { prop.art = createPropArt(hero.art || mapped || 'generic-hero', { label: prop.label || p.name || p.kind }); }
        catch { warnings.push('Vector prop art fallback used a generic hero drawing'); prop.art = createPropArt('generic-hero', { label: prop.label || 'PROP' }); }
      }
      props.push(prop);
    }
    const draftScene = { id: sid, name: str(sc.title, 60) || STAGE_TITLES[si % STAGE_TITLES.length], location, lighting, ...(isObject(direction.backdrop) ? { backdrop: direction.backdrop } : {}), placements, props };
    const sourceLines = arr(sc.lines).filter(l => isObject(l) && (String(l.text || '').trim() || l.silent === true || l.kind === 'silent_action' || String(l.action || '').trim()));
    if (!sourceLines.length) warnings.push(`Scene ${sid} had no dialogue; skipped`);
    const compiled = compileAuthoredScreenplay({
      title: sc.title,
      characters: characters.map(c => ({ id: c.id, name: c.name })),
      scenes: [{
        id: sid,
        title: draftScene.name,
        location,
        lighting,
        cast: castIds,
        lines: sourceLines.map(line => ({
          ...line,
          speaker: line.speaker,
          text: lineIsSilent(line) ? '' : String(line.text ?? line.dialogue ?? line.say ?? ''),
          silent: lineIsSilent(line),
          action: line.action,
          duration: line.duration,
        })),
      }],
    }, characters.map(c => ({ id: c.id, name: c.name })));
    const presentation = presentationLinesFromCompiled(compiled);
    const directed = applyStoryBlockingAndCamera(draftScene, presentation, {
      recipe: creative.genreRecipe || {},
      approved: direction,
    });
    stageScenes.push(directed.scene);
    let sceneTotal = 0;
    for (const cue of presentation) {
      const duration = clamp(round1(Number(cue.duration) || 3), 1, 30);
      const speakerIndex = Number.isInteger(cue.speaker) && cue.speaker >= 0 ? cue.speaker : -1;
      const out = {
        ...cue,
        duration,
        sceneId: sid,
        speaker: cue.silent ? -1 : speakerIndex,
        actorId: cue.silent || speakerIndex < 0 ? null : (actorIds[speakerIndex] || cue.actorId),
      };
      const propIds = new Set(arr(directed.scene.props).map(p => p.id));
      const mappedFocus = arr(out.focus).map(id => {
        if (actorIds.includes(id) || propIds.has(id)) return id;
        const mapped = roleFor(id);
        return actorIds.includes(mapped) ? mapped : null;
      }).filter(Boolean);
      if (mappedFocus.length) out.focus = mappedFocus;
      else if (!out.silent && out.speaker >= 0) out.focus = [actorIds[out.speaker] || actorIds[0]];
      else delete out.focus;
      lines.push(out);
      sceneTotal = round1(sceneTotal + duration);
      cursor += duration;
      lineIndex++;
    }
    sceneMeta.push({ sceneId: sid, title: directed.scene.name, location, duration: sceneTotal, cast: lookedUp, cameraPlan: directed.cameraPlan, continuity: directed.continuity });
  }
  if (!lines.length) throw new Error('Screenplay produced no dialogue lines');
  const total = round1(lines.reduce((s, l) => s + l.duration, 0));
  const title = str(creative.concept?.title || project.title || 'Untitled episode', 120) || 'Untitled episode';
  const briefText = project.brief?.raw || '';
  const detectedGenre = creative.concept?.genre || creative.brief?.genre || genreFromText(briefText);
  let kind = EPISODE_KINDS.includes(creative.concept?.kind) ? creative.concept.kind : episodeKindFor(detectedGenre, briefText);
  if (/\b(thriller|mystery|suspense|detective|whodunit)\b/i.test(`${detectedGenre} ${briefText}`) && kind === 'comedy') kind = 'documentary';
  const genreTag = genreTagFor(detectedGenre, briefText);
  const cues = planEpisodeGraphics({
    scenes: stageScenes.map(sc => ({ scene: { id: sc.id, title: sc.name, location: sc.location, lighting: sc.lighting }, lines: lines.filter(l => l.sceneId === sc.id) })),
    cast: actors.map(a => ({ ...a, role: a.role || characters.find(c => c.name === a.name)?.role, description: characters.find(c => c.name === a.name)?.description })), genre: detectedGenre, title, tagline: creative.concept?.tagline || '', edits: arr(creative.graphics?.edits),
  }).cues;
  const raw = {
    id: episodeId, title, kind, cast: names,
    artDirection: undefined,
    stage: { version: 1, actors, scenes: stageScenes },
    cues,
    editorial: { mode: 'fiction' },
    lines,
    studio: { version: 1, genreTag, brief: str(briefText, 240) },
  };
  const episode = validateNetworkEpisode(clampEpisodeCamera(raw));
  return {
    episode,
    report: {
      actors: actors.length, scenes: stageScenes.length, props: stageScenes.reduce((s, sc) => s + sc.props.length, 0),
      backdropCount: 0, duration: total, cues: cues.length, soundCues: 0, warnings,
      sceneMeta,
    },
  };
}
const GENRE_PROFILE_PROP_KINDS = new Set(['cup', 'table', 'chair', 'sign', 'mic', 'plant', 'counter', 'box', 'bench', 'lamp', 'cake', 'dishwasher', 'fridge', 'carton', 'tray', 'bouquet', 'balloons', 'podium', 'clipboard', 'pot', 'ladle', 'bowl', 'phone', 'clock', 'map', 'notebook', 'plate', 'book', 'console', 'viewport', 'planet', 'espresso', 'pothole']);

// ---------------------------------------------------------------------------
// Built-in deterministic review / repair / QA
// ---------------------------------------------------------------------------
export function builtinScreenplayStats(scenes) {
  const list = arr(scenes);
  let lines = 0, spoken = 0, duration = 0, chars = 0;
  for (const sc of list) for (const l of arr(sc.lines)) {
    lines++; duration += Number(l.duration) || 0;
    if (!l.silent && l.text) { spoken++; chars += String(l.text).length; }
  }
  return { durationSeconds: round1(duration), lines, spokenLines: spoken, scenes: list.length, avgCps: duration > 0 ? round1(chars / duration) : 0 };
}

export function builtinReviewScreenplay({ scenes, characters, targetDuration }) {
  const list = arr(scenes);
  const stats = builtinScreenplayStats(list);
  const target = Number(targetDuration) || 60;
  const tolerance = Math.max(5, target * 0.1);
  const issues = [];
  const ids = new Set(arr(characters).map(c => c.id));
  const names = new Set(arr(characters).map(c => String(c.name || '').toLowerCase()));
  const seenTexts = new Set();
  if (!list.length) issues.push({ code: 'no_scenes', severity: 'error', message: 'Screenplay has no scenes' });
  for (const sc of list) {
    if (!arr(sc.lines).length) issues.push({ code: 'empty_scene', severity: 'error', sceneId: sc.id, message: `Scene ${sc.id} has no lines` });
    arr(sc.lines).forEach((l, li) => {
      const text = String(l.text || '').trim();
      if (!text && !l.silent) issues.push({ code: 'empty_line', severity: 'error', sceneId: sc.id, line: li, message: `Empty line in ${sc.id}` });
      if (!(Number(l.duration) >= 1 && Number(l.duration) <= 30)) issues.push({ code: 'bad_duration', severity: 'error', sceneId: sc.id, line: li, message: `Line duration out of range in ${sc.id}` });
      const sp = l.speaker;
      if (!l.silent && !(ids.has(sp) || names.has(String(sp).toLowerCase()))) issues.push({ code: 'unknown_speaker', severity: 'error', sceneId: sc.id, line: li, message: `Unknown speaker ${sp} in ${sc.id}` });
      if (text && text.length > 2000) issues.push({ code: 'text_too_long', severity: 'error', sceneId: sc.id, line: li, message: `Line too long in ${sc.id}` });
      if (text) {
        const key = text.toLowerCase();
        if (seenTexts.has(key)) issues.push({ code: 'duplicate_line', severity: 'warning', sceneId: sc.id, line: li, message: `Repeated line: ${text.slice(0, 40)}` });
        seenTexts.add(key);
        const cps = text.length / Math.max(0.1, Number(l.duration) || 1);
        if (cps > 22 && Number(l.duration) < 30) issues.push({ code: 'fast_reading', severity: 'warning', sceneId: sc.id, line: li, message: `Line reads at ${Math.round(cps)} chars/sec` });
      }
    });
  }
  if (Math.abs(stats.durationSeconds - target) > tolerance + 0.05) {
    issues.push({ code: 'duration_mismatch', severity: 'error', message: `Duration ${stats.durationSeconds}s is outside ${target}s ± ${round1(tolerance)}s` });
  }
  return { verdict: issues.some(i => i.severity === 'error') ? 'revise' : 'accept', issues, stats };
}

export function builtinRepairScreenplay({ scenes, characters, targetDuration, brief, project, allowSilentEpisode = false }) {
  const target = Number(targetDuration) || 60;
  const repairs = [];
  const chars = arr(characters);
  const ids = new Set(chars.map(c => c.id));
  const validSpeaker = sp => ids.has(sp) || chars.some(c => String(c.name).toLowerCase() === String(sp).toLowerCase());
  const silentOk = allowSilentEpisode === true || isSilentBrief(brief || project?.brief?.raw, project?.brief?.structured, project?.creative?.concept);
  const out = arr(scenes).map(sc => ({ ...sc, lines: arr(sc.lines).map(l => ({ ...l })) }));
  // Remove empties, duplicate lines, fix speakers / durations / text length.
  const seen = new Set();
  for (const sc of out) {
    const cast = arr(sc.cast).filter(id => ids.has(id));
    const fallback = cast[0] || chars[0]?.id || 'c1';
    sc.lines = sc.lines.filter(l => {
      const text = String(l.text || '').trim();
      if (!text && !l.silent) { repairs.push({ code: 'removed_empty_line', sceneId: sc.id }); return false; }
      if (text) {
        const key = text.toLowerCase();
        if (seen.has(key)) { repairs.push({ code: 'removed_duplicate_line', sceneId: sc.id }); return false; }
        seen.add(key);
      }
      return true;
    });
    if (!sc.lines.length) {
      if (silentOk) {
        sc.lines.push({ speaker: null, text: '', duration: 2, silent: true, action: silentBeatAction('', sc, 0, `A practical object on the ${sc.location || 'set'} set is nudged into clearer view.`), kind: 'silent_action' });
        repairs.push({ code: 'added_silent_beat', sceneId: sc.id });
      } else {
        sc.lines.push({ speaker: fallback, text: 'Let us take it from the top.', duration: 2 });
        repairs.push({ code: 'added_minimum_line', sceneId: sc.id });
      }
    }
    for (const l of sc.lines) {
      const spoken = String(l.text || l.dialogue || '').trim();
      const hasSpeaker = l.speaker != null && l.speaker !== '' && validSpeaker(l.speaker);
      if (hasSpeaker && spoken) {
        l.silent = false;
        l.kind = 'dialogue';
        l.text = spoken;
      } else if (l.silent === true || l.kind === 'silent_action') {
        l.silent = true;
        l.speaker = null;
        l.text = '';
        if (!String(l.action || '').trim() || /a silent beat|the room holds while someone shifts|someone shifts their weight/i.test(String(l.action))) {
          l.action = silentBeatAction('', sc, sc.lines.indexOf(l), `A practical object on the ${sc.location || 'set'} set is nudged into clearer view.`);
        }
        l.action = String(l.action || '').replace(/\brigchar_[a-z0-9_]+\b/gi, '').replace(/\s{2,}/g, ' ').trim();
      } else {
        let speaker = l.speaker;
        if (!validSpeaker(speaker)) {
          repairs.push({ code: 'unresolved_speaker', sceneId: sc.id });
        } else {
          l.speaker = speaker;
        }
      }
      const d = Number(l.duration);
      if (!Number.isFinite(d) || d < 1 || d > 30) { l.duration = clamp(round1(d || 3), 1, 30); repairs.push({ code: 'fixed_duration', sceneId: sc.id }); }
      else l.duration = round1(d);
    }
  }
  // Fit total duration within tolerance of the target.
  let total = round1(out.reduce((s, sc) => s + sc.lines.reduce((a, l) => a + l.duration, 0), 0));
  const tolerance = Math.max(5, target * 0.1);
  if (Math.abs(total - target) > tolerance) {
    const factor = target / Math.max(0.1, total);
    for (const sc of out) {
      for (const l of sc.lines) l.duration = clamp(round1(l.duration * factor), 1, 30);
    }
    total = round1(out.reduce((s, sc) => s + sc.lines.reduce((a, l) => a + l.duration, 0), 0));
    repairs.push({ code: 'rescaled_duration', from: Math.round(total / (factor || 1)), to: total, target });
    // Distribute small rounding remainder across lines.
    let diff = round1(target - total);
    const flat = out.flatMap(sc => sc.lines);
    let idx = flat.length - 1;
    let guard = 0;
    while (Math.abs(diff) > 0.04 && guard++ < flat.length * 4) {
      const l = flat[(idx + guard) % flat.length];
      if (diff > 0 && l.duration < 30) { const take = Math.min(0.1, diff); l.duration = round1(l.duration + take); diff = round1(diff - take); }
      else if (diff < 0 && l.duration > 1) { const take = Math.min(0.1, -diff); l.duration = round1(l.duration - take); diff = round1(diff + take); }
    }
  }
  return { scenes: out, repairs };
}

export function builtinRunQA(episode, project) {
  const checks = [];
  const target = project?.brief?.structured?.durationSeconds || 60;
  const tolerance = Math.max(5, target * 0.1);
  const lines = arr(episode?.lines);
  const total = round1(lines.reduce((s, l) => s + (Number(l.duration) || 0), 0));
  checks.push({ id: 'episode_valid', ok: true, severity: 'error', message: 'Episode passes network validation' });
  checks.push({ id: 'duration_target', ok: Math.abs(total - target) <= tolerance + 0.05, severity: 'error', message: `Duration ${total}s vs target ${target}s (±${round1(tolerance)}s)` });
  const texts = lines.map(l => String(l.text || '').trim()).filter(Boolean);
  const dups = texts.filter((t, i) => texts.findIndex(x => x.toLowerCase() === t.toLowerCase()) !== i);
  checks.push({ id: 'no_duplicate_lines', ok: dups.length === 0, severity: 'warning', message: dups.length ? `${dups.length} repeated line(s)` : 'No duplicate dialogue' });
  const badCps = lines.filter(l => !l.silent && l.text && l.text.length / Math.max(0.1, l.duration) > 22);
  checks.push({ id: 'reading_speed', ok: badCps.length === 0, severity: 'warning', message: badCps.length ? `${badCps.length} line(s) read faster than 22 chars/sec` : 'Reading speed is comfortable' });
  const scenes = new Set(lines.map(l => l.sceneId).filter(Boolean));
  const castCount = arr(episode?.cast).length;
  checks.push({ id: 'cast_consistency', ok: castCount > 0 && lines.every(l => Number.isInteger(l.speaker) && l.speaker >= -1 && l.speaker < castCount), severity: 'error', message: `${castCount} cast member(s) referenced consistently` });
  checks.push({ id: 'scene_consistency', ok: !episode?.stage || scenes.size === arr(episode.stage.scenes).length, severity: 'error', message: `${scenes.size} scene(s) with dialogue` });
  const voiceCues = arr(episode?.soundCues).filter(c => c.kind === 'voice' || c.type === 'voice');
  checks.push({ id: 'voice_absent', ok: voiceCues.length === 0, severity: 'error', message: voiceCues.length ? 'Voice cues are not allowed' : 'Voice synthesis disabled' });
  checks.push({ id: 'cues_in_range', ok: arr(episode?.cues).every(c => c.start >= 0 && c.start + c.duration <= Math.max(total, 15) + 0.01), severity: 'warning', message: `${arr(episode?.cues).length} graphics cue(s) timed` });
  const issues = checks.filter(c => !c.ok).map(c => ({ id: c.id, code: c.id, severity: c.severity, message: c.message }));
  return { ok: !issues.some(i => i.severity === 'error'), checks, issues, summary: { duration: total, target, lines: lines.length, scenes: scenes.size, cast: castCount } };
}

export function builtinRepairCreative(project, episode, qa) {
  const repairs = [];
  const ids = new Set(arr(qa?.issues).map(i => i.id));
  const lines = arr(episode?.lines);
  if (ids.size === 0) return { creative: clone(project.creative), repairs, remaining: [] };
  if (ids.has('reading_speed')) {
    for (const l of lines) {
      if (l.silent || !l.text) continue;
      const need = Math.ceil(l.text.length / 20);
      if (need > l.duration && need <= 30) { l.duration = need; repairs.push({ issueId: 'reading_speed', action: `Extended line to ${need}s` }); }
      else if (need > 30) { l.text = l.text.slice(0, 520); repairs.push({ issueId: 'reading_speed', action: 'Trimmed an overlong line' }); }
    }
  }
  if (ids.has('duration_target')) {
    const target = project?.brief?.structured?.durationSeconds || 60;
    let total = lines.reduce((s, l) => s + l.duration, 0);
    if (total > target * 1.1) {
      const factor = target / total;
      for (const l of lines) l.duration = clamp(round1(l.duration * factor), 1, 30);
      repairs.push({ issueId: 'duration_target', action: 'Tightened line durations toward the target' });
    } else if (total < target * 0.9) {
      let extra = Math.min(target - total, lines.length * 4);
      for (const l of lines) { if (extra <= 0) break; const add = Math.min(1, 30 - l.duration, extra); if (add > 0) { l.duration = round1(l.duration + add); extra = round1(extra - add); } }
      repairs.push({ issueId: 'duration_target', action: 'Gave lines more room toward the target' });
    }
  }
  if (ids.has('no_duplicate_lines')) {
    const seen = new Set();
    for (const l of lines) {
      const key = String(l.text || '').trim().toLowerCase();
      if (!key) continue;
      if (seen.has(key)) { l.text = `Let me put that another way.`; repairs.push({ issueId: 'no_duplicate_lines', action: 'Replaced a repeated line' }); }
      seen.add(String(l.text).trim().toLowerCase());
    }
  }
  return { creative: clone(project.creative), episode, repairs, remaining: [] };
}

// ---------------------------------------------------------------------------
// Built-in targeted revision application (fallback for lib/conv-revise.mjs)
// ---------------------------------------------------------------------------
export function builtinApplyRevision(project, plan, latestEpisode) {
  const creative = clone(normalizeCreative(project.creative));
  const protectedChars = new Set(arr(project.protected?.characters));
  const protectedScenes = new Set(arr(project.protected?.scenes));
  const changed = [], preserved = [], warnings = [];
  const affectedScenes = new Set();
  let requiresRebuild = false;
  const ops = arr(plan?.operations);
  const preserveEnding = ops.some(o => o?.type === 'ending.preserve');
  const scenes = creative.screenplay.scenes;
  const characters = creative.characters;
  const genreText = project.brief?.raw || '';
  const baseProfile = profileFor(creative.concept?.genre || briefGenre(project), genreText);
  const ensureScene = (sceneId, patch, { rewrite = false } = {}) => {
    const idx = scenes.findIndex(s => s.id === sceneId);
    if (idx < 0) { warnings.push(`Scene ${sceneId} not found`); return null; }
    const sc = scenes[idx];
    if (protectedScenes.has(sc.id)) { warnings.push(`Scene ${sc.id} is protected and was left unchanged`); preserved.push(`Scene ${sc.id} protected`); return null; }
    if (preserveEnding && idx === scenes.length - 1) { warnings.push(`Ending scene ${sc.id} preserved`); preserved.push(`Scene ${sc.id} (ending) preserved`); return null; }
    const updated = { ...sc, ...patch };
    const targetSeconds = clamp(Number(patch.targetSeconds) || arr(sc.lines).reduce((s, l) => s + l.duration, 0) || 6, 1, 60);
    const charsForScene = characters.filter(c => arr(updated.cast).includes(c.id));
    const fresh = builtinMockTask('scene.write', {
      scene: updated, characters, sceneIndex: idx, sceneCount: scenes.length, targetSeconds,
      tone: patch.tone, prompt: patch.prompt,
      salt: arr(sc.lines).map(l => String(l.text || '').slice(0, 16)).join('|') + '|' + (rewrite ? 'rewrite' : 'replace') + '|' + arr(sc.lines).length + '|' + targetSeconds,
    }, { ...project, creative: { ...creative, characters } });
    sc.lines = fresh.lines; sc.location = mapLocation(fresh.location, `${updated.summary || ''} ${genreText}`, sc.location);
    sc.lighting = ['day', 'dusk', 'night'].includes(fresh.lighting) ? fresh.lighting : (sc.lighting || 'day');
    sc.title = patch.title || sc.title;
    if (patch.summary) sc.summary = patch.summary;
    if (!sc.cast?.length) sc.cast = charsForScene.length ? charsForScene.map(c => c.id) : characters.slice(0, 1).map(c => c.id);
    for (const l of sc.lines) if (!sc.cast.includes(l.speaker)) l.speaker = sc.cast[0] || characters[0].id;
    delete creative.sceneDirections[sc.id];
    affectedScenes.add(sc.id);
    requiresRebuild = true;
    changed.push(`${rewrite ? 'Rewrote' : 'Updated'} scene ${idx + 1} (${sc.title || sc.id})`);
    return sc;
  };

  for (const op of ops) {
    if (!isObject(op)) continue;
    const type = op.type;
    if (type === 'ending.preserve') { preserved.push('Original ending preserved'); continue; }
    if (type === 'scene.rewrite' || type === 'scene.replace') {
      const idx = scenes.findIndex(s => s.id === op.sceneId);
      if (idx < 0) { warnings.push(`Scene ${op.sceneId} not found for ${type}`); continue; }
      const patch = {};
      if (type === 'scene.replace') {
        const prompt = str(op.prompt, 300) || 'a new location';
        patch.summary = str(op.summary, 200) || `A new beat: ${prompt.slice(0, 120)}`;
        const hinted = matchLocationHint(prompt);
        patch.location = mapLocation(hinted || undefined, prompt, scenes[idx].location);
        patch.title = str(op.title, 60) || SCENE_TITLES[(idx + 2) % SCENE_TITLES.length];
        if (/\bnight|dark|noir\b/i.test(prompt)) patch.lighting = 'night';
      } else if (op.prompt) {
        patch.summary = scenes[idx].summary;
      }
      if (op.tone) patch.tone = op.tone;
      if (op.prompt) patch.prompt = op.prompt;
      ensureScene(op.sceneId, patch, { rewrite: true });
    } else if (type === 'scene.shorten') {
      const idx = scenes.findIndex(s => s.id === op.sceneId);
      if (idx < 0) continue;
      const current = arr(scenes[idx].lines).reduce((s, l) => s + l.duration, 0);
      const factor = clamp(Number(op.factor) || 0.75, 0.25, 1);
      ensureScene(op.sceneId, { targetSeconds: Math.max(1, round1(current * factor)) });
    } else if (type === 'scene.remove') {
      if (scenes.length <= 1) { warnings.push('Cannot remove the only scene'); continue; }
      const idx = scenes.findIndex(s => s.id === op.sceneId);
      if (idx < 0) continue;
      if (protectedScenes.has(op.sceneId) || (preserveEnding && idx === scenes.length - 1)) { preserved.push(`Scene ${op.sceneId} protected`); continue; }
      scenes.splice(idx, 1);
      delete creative.sceneDirections[op.sceneId];
      affectedScenes.add(op.sceneId);
      requiresRebuild = true;
      changed.push(`Removed scene ${idx + 1}`);
    } else if (type === 'scene.add') {
      const last = scenes[scenes.length - 1];
      const idBase = `s${scenes.length + 1}`;
      let newId = idBase; let k = 2; while (scenes.some(s => s.id === newId)) newId = `s${scenes.length + k++}`;
      const prompt = str(op.prompt, 240) || 'a new scene beat';
      const hinted = matchLocationHint(prompt);
      const location = mapLocation(hinted || undefined, prompt, baseProfile.locations[scenes.length % baseProfile.locations.length]);
      const cast = arr(last?.cast).length ? [...last.cast] : characters.map(c => c.id);
      const scene = { id: newId, title: SCENE_TITLES[(scenes.length + 1) % SCENE_TITLES.length], location, lighting: 'day', summary: str(op.summary, 200) || `A new scene: ${prompt.slice(0, 120)}`, cast, lines: [] };
      const fresh = builtinMockTask('scene.write', { scene, characters, sceneIndex: scenes.length, sceneCount: scenes.length + 1, targetSeconds: 4, prompt }, project);
      scene.lines = fresh.lines;
      scenes.push(scene);
      affectedScenes.add(newId);
      requiresRebuild = true;
      changed.push(`Added scene: ${scene.title}`);
    } else if (type === 'character.update' || type === 'character.appearance') {
      const target = characters.find(c => c.id === op.characterId);
      if (!target) { warnings.push(`Character ${op.characterId} not found`); continue; }
      if (protectedChars.has(target.id)) { preserved.push(`${target.name} protected`); continue; }
      const patch = isObject(op.patch) ? op.patch : op;
      for (const key of ['name', 'role', 'description', 'personality', 'appearance', 'emotion']) {
        if (typeof patch[key] === 'string' && patch[key].trim()) target[key] = str(patch[key], key === 'name' ? 48 : 400);
      }
      if (patch.name && patch.name.trim()) {
        // keep scene cast / speaker ids stable; ids are unaffected by rename
        for (const sc of scenes) if (isObject(sc)) sc.cast = arr(sc.cast).map(id => id === target.id ? target.id : id);
      }
      requiresRebuild = true;
      changed.push(`Updated ${target.name}${patch.appearance ? "'s appearance" : ''}`);
    } else if (type === 'character.remove') {
      const idx = characters.findIndex(c => c.id === op.characterId);
      if (idx < 0) { warnings.push(`Character ${op.characterId} not found`); continue; }
      if (characters.length <= 1) { warnings.push('Cannot remove the only character'); continue; }
      const target = characters[idx];
      if (protectedChars.has(target.id)) { preserved.push(`${target.name} protected`); continue; }
      characters.splice(idx, 1);
      const fallback = characters[0].id;
      for (const sc of scenes) {
        const had = arr(sc.cast).includes(target.id);
        if (had) { sc.cast = arr(sc.cast).map(id => id === target.id ? fallback : id).filter((v, i, a) => v && a.indexOf(v) === i); if (!sc.cast.length) sc.cast = [fallback]; delete creative.sceneDirections[sc.id]; affectedScenes.add(sc.id); requiresRebuild = true; }
        for (const l of arr(sc.lines)) if (l.speaker === target.id) { l.speaker = sc.cast[0] || fallback; }
      }
      changed.push(`Removed ${target.name}`);
    } else if (type === 'character.add') {
      const spec = isObject(op.character) ? op.character : {};
      let base = slugId(spec.name || 'newcomer', 'newcomer');
      let id = `ch-${base}`; let k = 2; while (characters.some(c => c.id === id)) id = `ch-${base}-${k++}`;
      const role = str(spec.role, 40) || 'supporting';
      const name = str(spec.name, 48) || 'Newcomer';
      const character = { id, name, role, description: str(spec.description, 400) || `${name} joins the story as the ${role}.`, personality: str(spec.personality, 300) || 'curious and outspoken', appearance: str(spec.appearance, 300) || 'distinctive everyday clothes', emotion: CAST_EMOTIONS.includes(spec.emotion) ? spec.emotion : 'neutral' };
      characters.push(character);
      const last = scenes[scenes.length - 1];
      if (last && !arr(last.cast).includes(id)) { last.cast = [...arr(last.cast), id]; delete creative.sceneDirections[last.id]; affectedScenes.add(last.id); }
      requiresRebuild = true;
      changed.push(`Added character ${name}`);
    } else if (type === 'tone') {
      if (op.tone) { creative.brief.tone = str(op.tone, 40); creative.concept.tone = str(op.tone, 40); changed.push(`Tone: ${op.tone}`); }
    } else if (type === 'style.update') {
      creative.visual = { ...(creative.visual || {}), ...(isObject(op.visual) ? op.visual : {}) };
      const targetLocation = op.location ? mapLocation(op.location, op.hint || '', '') : null;
      const targetLighting = ['day', 'dusk', 'night'].includes(op.lighting) ? op.lighting : null;
      let touched = false;
      for (const sc of scenes) {
        if (protectedScenes.has(sc.id)) { preserved.push(`Scene ${sc.id} protected`); continue; }
        let changedScene = false;
        if (targetLocation && targetLocation !== sc.location) { sc.location = targetLocation; changedScene = true; }
        if (targetLighting && targetLighting !== sc.lighting) { sc.lighting = targetLighting; changedScene = true; }
        if (changedScene) { delete creative.sceneDirections[sc.id]; affectedScenes.add(sc.id); touched = true; }
      }
      if (op.lighting && ['day', 'dusk', 'night'].includes(op.lighting)) { creative.visual.lighting = op.lighting; }
      if (op.hint) creative.visual.notes = str(op.hint, 200);
      if (touched) { requiresRebuild = true; changed.push('Updated locations and lighting'); }
      else { changed.push('Updated visual style'); requiresRebuild = true; }
    } else if (type === 'sound.update') {
      const sound = { ...(creative.sound || {}) };
      if (op.removeAll) { sound.enabled = false; sound.music = false; sound.sfx = false; changed.push('Sound design disabled'); }
      else {
        sound.enabled = true;
        if (op.removeMusic) { sound.music = false; changed.push('Removed background music'); }
        if (op.music) { sound.music = true; sound.musicStyle = op.musicStyle || 'light'; changed.push('Added background music'); }
        if (op.sfx === 'boost') { sound.sfxGain = 1.4; changed.push('Boosted sound effects'); }
        else if (op.sfx) { sound.sfxGain = 1; changed.push('Adjusted sound effects'); }
      }
      creative.sound = sound;
      requiresRebuild = false;
    } else if (type === 'pacing') {
      const factor = clamp(Number(op.factor) || 0.8, 0.4, 1.5);
      if (factor < 1) {
        for (let i = 0; i < scenes.length; i++) {
          const sc = scenes[i];
          if (protectedScenes.has(sc.id) || (preserveEnding && i === scenes.length - 1)) { preserved.push(`Scene ${sc.id} preserved`); continue; }
          const current = arr(sc.lines).reduce((s, l) => s + l.duration, 0);
          ensureScene(sc.id, { targetSeconds: Math.max(1, round1(current * factor)) });
        }
      } else {
        for (const sc of scenes) for (const l of arr(sc.lines)) l.duration = clamp(round1(l.duration * factor), 1, 30);
        requiresRebuild = true; changed.push('Slowed the pacing');
      }
    } else if (type === 'animation') {
      creative.animation = { ...(creative.animation || {}), refreshed: true, note: str(op.prompt, 200), at: Date.now() };
      changed.push('Refreshed animation and camera work');
    } else if (type === 'genre') {
      if (op.genre) {
        creative.brief.genre = str(op.genre, 60); creative.concept.genre = str(op.genre, 60);
        if (op.tone) creative.brief.tone = str(op.tone, 40);
        requiresRebuild = true; changed.push(`Genre: ${op.genre}`);
      }
    } else if (type === 'audience') {
      if (op.audience) { creative.brief.audience = str(op.audience, 40); changed.push(`Audience: ${op.audience}`); }
    } else if (type === 'ending.rewrite') {
      if (preserveEnding) { preserved.push('Original ending preserved'); continue; }
      const last = scenes[scenes.length - 1];
      if (!last) continue;
      ensureScene(last.id, { prompt: op.prompt || 'a satisfying new ending', summary: str(op.summary, 200) || last.summary, title: last.title }, { rewrite: true });
    } else if (type === 'scene.reorder') {
      warnings.push('Scene reorder is not supported in this build');
    }
  }
  if (!changed.length && !preserved.length) warnings.push('No supported changes were found in the revision plan');
  return {
    creative, changed, preserved: [...new Set(preserved)],
    affectedScenes: [...affectedScenes], requiresRebuild, warnings,
    summary: plan?.summary || (changed.length ? changed.join('; ') : 'No changes applied'),
  };
}

// ---------------------------------------------------------------------------
// Provider fallback (used when server/conversation-llm.mjs is absent)
// ---------------------------------------------------------------------------
function modelFallbackFeatures(model) {
  const id = String(model?.id || '');
  const provider = String(model?.provider || '');
  const vision = /gpt-4o|gpt-5|gpt-6|claude|gemini|vision|omni|grok|qwen.*vl|llama.*vision/i.test(id);
  const tools = !/ollama|custom/i.test(provider);
  return { structured: true, tools, vision, contextTokens: /claude|gpt-6|gemini|grok|deepseek|qwen/i.test(id) ? 200000 : 128000, jsonMode: tools, wire: model?.api || 'cc' };
}

function fallbackCatalogFrom(catalog, settings) {
  const selected = defaultModelId(catalog, settings);
  const models = publicModels(catalog).map(m => ({
    id: m.id, name: m.name, provider: m.provider, providerName: m.providerName || m.provider,
    configured: !!m.configured, price: m.price || '', recommended: m.id === selected,
    features: modelFallbackFeatures(m),
  }));
  const selectedModel = (catalog.models || []).find(m => m.id === selected) || resolveModel(catalog, selected, settings?.model) || null;
  const configured = !!(selectedModel && providerReady(catalog, selectedModel));
  return {
    models, providers: publicProviders(catalog), default: selected, selected,
    configured, kind: configured ? 'model' : 'none', voice: 'disabled',
    mock: { kind: 'mock', label: 'Built-in demo writer (mock)', available: true },
  };
}

function createFallbackProvider(project, deps, readiness) {
  const kind = project.provider.kind;
  const isMock = kind === 'mock';
  return {
    kind, label: isMock ? 'Built-in fallback mock writer' : 'Model provider (module missing)',
    model: isMock ? 'mock:builtin-fallback' : (project.provider.model || readiness?.selected || ''),
    features: isMock ? { structured: true, tools: false, vision: false, contextTokens: 128000, jsonMode: true, wire: 'mock', fallback: true } : (readiness?.features || {}),
    async complete({ task, role, input, schema, validate, signal, repair, attempt }) {
      if (signal?.aborted) throw cancelled();
      if (!isMock) {
        const info = readiness || await deps.readiness();
        if (!info.configured) {
          throw errorWith(400, 'provider_not_configured', info.message, { retryable: false });
        }
        throw errorWith(503, 'provider_unavailable',
          'The model provider module (server/conversation-llm.mjs) is not installed in this build. Switch the project to the built-in demo writer (provider.kind "mock") or integrate the provider module.');
      }
      const value = await deps.mockComplete({ task, role, input, schema, project, repair, attempt });
      if (typeof validate === 'function') {
        try { validate(value); } catch (error) {
          throw errorWith(422, 'invalid_output', `Built-in mock output for ${task} failed validation: ${error.message}`, { retryable: false });
        }
      }
      return { value, raw: JSON.stringify(value), model: 'mock:builtin-fallback', usage: { inputTokens: 0, outputTokens: 0, costUsd: 0, estimated: true }, repaired: false, attempts: 1 };
    },
  };
}

// ---------------------------------------------------------------------------
// Value normalisers shared by production and revision
// ---------------------------------------------------------------------------
const PROP_KIND_SET = new Set(PROP_KINDS);
const ALLOWED_PROPS = new Set(PROP_KINDS.filter(k => k !== 'vector'));

function resolveCharacterId(speaker, characters) {
  if (typeof speaker === 'number' && Number.isInteger(speaker) && characters[speaker]) return characters[speaker].id;
  if (typeof speaker === 'string') {
    const s = speaker.trim();
    if (characters.some(c => c.id === s)) return s;
    const byName = characters.find(c => c.name.toLowerCase() === s.toLowerCase());
    if (byName) return byName.id;
  }
  return null;
}

function normalizeCharactersValue(value, project, count) {
  const list = unwrap(value, ['characters', 'cast']);
  const fallback = builtinMockTask('cast', { count, keepExisting: false }, project).characters;
  const src = (Array.isArray(list) ? list : []).filter(isObject);
  const out = [];
  const usedIds = new Set(); const usedNames = new Set();
  for (const raw of src) {
    if (out.length >= count) break;
    let name = str(raw.name, 44) || fallback[out.length]?.name || `Character ${out.length + 1}`;
    let k = 2; while (usedNames.has(name.toLowerCase())) name = `${str(raw.name, 38)} ${k++}`;
    let id = slugId(raw.id || name, `char-${out.length + 1}`).slice(0, 48);
    if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(id)) id = `char-${out.length + 1}`;
    let kk = 2; while (usedIds.has(id)) id = `${slugId(raw.id || name, 'char').slice(0, 40)}-${kk++}`;
    usedIds.add(id); usedNames.add(name.toLowerCase());
    out.push({
      id, name: name.slice(0, 44), role: str(raw.role, 40) || fallback[out.length]?.role || 'cast',
      description: str(raw.description, 400) || fallback[out.length]?.description || '',
      personality: str(raw.personality, 300) || fallback[out.length]?.personality || '',
      appearance: str(raw.appearance, 300) || fallback[out.length]?.appearance || '',
      emotion: CAST_EMOTIONS.includes(raw.emotion) ? raw.emotion : (fallback[out.length]?.emotion || 'neutral'),
      ...(isObject(raw.rig) ? { rig: raw.rig } : {}),
    });
  }
  for (let i = out.length; i < count; i++) {
    const fb = fallback[i] || fallback[0];
    let id = slugId(fb.id || `char-${i + 1}`, `char-${i + 1}`); let k = 2; while (usedIds.has(id)) id = `${slugId(fb.id || 'char', 'char').slice(0, 40)}-${i + 1}-${k++}`;
    let name = fb.name; let nk = 2; while (usedNames.has(name.toLowerCase())) name = `${fb.name} ${nk++}`;
    usedIds.add(id); usedNames.add(name.toLowerCase());
    out.push({ ...clone(fb), id, name: name.slice(0, 44) });
  }
  return out.slice(0, Math.max(1, Math.min(MAX_CAST, count)));
}

function normalizeOutlineValue(value, project, count) {
  const characters = project.creative.characters;
  const list = unwrap(value, ['outline', 'scenes']);
  const scenesRaw = Array.isArray(list) ? list : arr(list?.scenes);
  const fallback = builtinMockTask('outline', { count, characters }, project).scenes;
  const out = [];
  const ids = new Set();
  const rawBrief = project.brief.raw || '';
  const defaultLoc = project.creative.concept?.setting || '';
  for (let i = 0; i < count; i++) {
    const raw = isObject(scenesRaw[i]) ? scenesRaw[i] : {};
    const fb = fallback[i] || fallback[fallback.length - 1];
    let baseId = slugId(raw.id || `s${i + 1}`, `s${i + 1}`).slice(0, 40).replace(/\.+$/, '') || `s${i + 1}`;
    let id = baseId; let k = 2; while (ids.has(id)) id = `${baseId}-${k++}`;
    ids.add(id);
    const summary = str(raw.summary, 240) || str(raw.description, 240) || fb.summary;
    const location = mapLocation(raw.location, `${summary} ${defaultLoc} ${rawBrief}`, fb.location || 'studio');
    const lighting = ['day', 'dusk', 'night'].includes(raw.lighting) ? raw.lighting : (fb.lighting || 'day');
    const castRaw = arr(raw.cast).length ? raw.cast : arr(raw.characters);
    let cast = [...new Set(castRaw.map(s => resolveCharacterId(s, characters)).filter(Boolean))];
    if (!cast.length) cast = [...new Set(fb.cast.filter(cid => characters.some(c => c.id === cid)))];
    if (!cast.length) cast = characters.length <= 2 ? characters.map(c => c.id) : [characters[0].id];
    out.push({ id, title: str(raw.title, 60) || fb.title.slice(0, 60), location, lighting, summary, cast });
  }
  return out;
}

export function normalizeWrittenScene(value, outlineScene, project, targetSeconds, opts = {}) {
  const characters = project.creative.characters;
  const raw = unwrap(value, ['scene', 'screenplay']);
  const scene = isObject(raw) ? raw : {};
  const rawLines = Array.isArray(scene.lines) ? scene.lines : (Array.isArray(value?.lines) ? value.lines : []);
  let cast = arr(scene.cast).length ? arr(scene.cast) : arr(outlineScene.cast);
  cast = [...new Set(cast.map(s => resolveCharacterId(s, characters)).filter(Boolean))];
  if (!cast.length) cast = characters.slice(0, 1).map(c => c.id);
  const lines = [];
  let silentBeatIndex = 0;
  for (const line of rawLines) {
    if (!isObject(line)) continue;
    if (lines.length >= 60) break;
    const spoken = [line.text, line.dialogue, line.say, line.line]
      .map(value => (typeof value === 'string' ? value.trim() : ''))
      .find(Boolean) || '';
    const actionText = [line.action, line.description, line.direction, line.stageDirection, line.stage_direction, line.visual, line.beat]
      .map(v => (typeof v === 'string' ? v.trim() : '')).find(Boolean)?.slice(0, 200) || '';
    const recovered = spoken || (
      (line.speaker ?? line.character ?? line.characterId ?? line.actor) != null
      && actionText
      && !isStageDirectionText(actionText)
      && /[A-Za-z]/.test(actionText)
        ? actionText
        : ''
    );
    const silent = lineIsSilent({ ...line, text: recovered, action: actionText });
    if (!recovered && !silent) continue;
    const resolved = resolveCharacterId(line.speaker ?? line.character ?? line.characterId ?? line.actor, characters);
    const speaker = silent ? null : (resolved || (typeof (line.speaker ?? line.character ?? line.characterId ?? line.actor) === 'string' ? String(line.speaker ?? line.character ?? line.characterId ?? line.actor) : null));
    const out = { speaker, text: silent ? '' : recovered, duration: round1(clamp(Number(line.duration ?? line.seconds ?? 3), 1, 30)) };
    if (!silent) out.kind = 'dialogue';
    if (silent) {
      out.silent = true;
      out.kind = line.kind || 'silent_action';
      const fallbackAction = `A practical object on the ${outlineScene.location || 'set'} set is nudged into clearer view.`;
      const cleanedAction = String(actionText || recovered || fallbackAction)
        .replace(/\brigchar_[a-z0-9_]+\b/gi, '')
        .replace(/\s{2,}/g, ' ')
        .trim()
        .slice(0, 200);
      // Missing/generic silent actions recover the scene's own summary beats
      // (the payoff) instead of repeating one generic filler sentence.
      out.action = isMissingOrGenericAction(cleanedAction) || cleanedAction === fallbackAction
        ? silentBeatAction('', outlineScene, silentBeatIndex, fallbackAction)
        : cleanedAction;
      silentBeatIndex++;
    }
    if (typeof line.emotion === 'string' && CAST_EMOTIONS.includes(line.emotion)) out.emotion = line.emotion;
    if (!silent && actionText) out.action = actionText.replace(/\brigchar_[a-z0-9_]+\b/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (line.protected === true) out.protected = true;
    if (typeof line.gesture === 'string' && line.gesture.trim()) out.gesture = line.gesture.trim().slice(0, 40);
    if (typeof line.prop === 'string' && line.prop.trim()) out.prop = line.prop.trim().slice(0, 40);
    lines.push(out);
  }
  if (!lines.length) {
    const mockMode = opts.allowFixture === true || project?.provider?.kind === 'mock' || opts.fixture === true;
    if (!mockMode) {
      const err = new Error(`Scene ${outlineScene.id || 'unknown'} returned no usable lines; retry the live writer.`);
      err.code = 'empty_live_scene';
      err.retryable = true;
      throw err;
    }
    const generated = builtinMockTask('scene.write', {
      scene: { ...outlineScene, cast, location: scene.location || outlineScene.location, lighting: scene.lighting || outlineScene.lighting, title: scene.title || outlineScene.title },
      characters, sceneIndex: opts.sceneIndex ?? 0, sceneCount: opts.sceneCount ?? 1, targetSeconds, prompt: opts.prompt, tone: opts.tone,
    }, project);
    for (const l of generated.lines) lines.push({ speaker: resolveCharacterId(l.speaker, characters) || cast[0], text: String(l.text || '').trim(), duration: round1(clamp(l.duration, 1, 30)) });
  }
  return {
    id: outlineScene.id,
    title: str(scene.title, 60) || outlineScene.title || outlineScene.id,
    location: mapLocation(scene.location || outlineScene.location, `${outlineScene.summary || ''} ${project.brief.raw || ''}`, outlineScene.location || 'studio'),
    lighting: ['day', 'dusk', 'night'].includes(scene.lighting) ? scene.lighting : (outlineScene.lighting || 'day'),
    cast, summary: outlineScene.summary || '', lines,
  };
}

function safeCallSync(fn, args) {
  try { const result = fn(args); if (result && typeof result.then === 'function') return null; return result; } catch { return null; }
}

function applySteeringNote(project, note) {
  const text = str(note?.text, 2000);
  if (!text) return;
  const lower = text.toLowerCase();
  const structured = project.brief.structured;
  if (!Array.isArray(structured.constraints)) structured.constraints = [];
  if (!structured.constraints.includes(text) && structured.constraints.length < 30) structured.constraints.push(text);
  const c = project.creative;
  c.brief = isObject(c.brief) ? c.brief : {};
  if (/\b(funnier|more funny|jokes?|comedy|hilarious|punchier)\b/i.test(lower)) { structured.tone = 'playful'; if (isObject(c.concept)) c.concept.tone = 'playful'; }
  if (/\b(darker|more serious|gritty|tense|serious)\b/i.test(lower)) { structured.tone = 'serious'; if (isObject(c.concept)) c.concept.tone = 'serious'; }
  if (/\b(warm|heartfelt|wholesome)\b/i.test(lower)) { structured.tone = 'warm'; if (isObject(c.concept)) c.concept.tone = 'warm'; }
  if (/\b(remove|cut|drop|write out|no)\b[^.]*\bnarrator\b/i.test(lower) && arr(c.characters).length > 1) {
    const idx = c.characters.findIndex(ch => /narrator/i.test(`${ch.role} ${ch.name} ${ch.description}`));
    if (idx >= 0) {
      const [gone] = c.characters.splice(idx, 1);
      for (const sc of arr(c.screenplay?.scenes)) {
        sc.cast = [...new Set(arr(sc.cast).map(id => id === gone.id ? c.characters[0].id : id).filter(Boolean))];
        if (!sc.cast.length) sc.cast = [c.characters[0].id];
        for (const l of arr(sc.lines)) if (l.speaker === gone.id) l.speaker = sc.cast[0];
      }
      c.sceneDirections = {};
    }
  }
  const m = text.match(/\bmake\s+([A-Za-z][\w'-]+)\s+(?:more|less|very|really)\s+([^.,;!?]+)/i);
  if (m && isObject(c.concept)) {
    const ch = arr(c.characters).find(x => x.name.toLowerCase() === m[1].toLowerCase());
    if (ch) ch.personality = `${ch.personality || ''}${ch.personality ? ', ' : ''}${m[0]}`.slice(0, 400);
  }
  const em = text.match(/\b(?:end|ending)\s+(?:with|on|in)\s+([^.!?]+)/i);
  if (em && isObject(c.concept)) c.concept.endNote = em[1].trim().slice(0, 200);
  if (/\b(shorter|shorten|faster|less time|quicker)\b/i.test(lower) && !/\bscene\b/i.test(lower) && structured.autonomy !== 'low') {
    structured.durationSeconds = Math.max(MIN_DURATION, Math.round(structured.durationSeconds * 0.8));
  }
}

const STAGE_START_MESSAGES = {
  'brief.interpret': 'Understanding your brief…', concept: 'Developing the premise…', cast: 'Casting characters…',
  visual: 'Choosing the visual look…', outline: 'Planning scenes…', 'screenplay.write': 'Writing the screenplay…',
  'script.review': 'Reviewing the script…', breakdown: 'Breaking down scenes, props and sets…',
  'resources.resolve': 'Searching the creative library…', 'resources.create': 'Creating missing assets…',
  'scenes.direction': 'Staging the scenes…', 'scenes.construct': 'Building the animated episode…',
  graphics: 'Adding titles, graphics and transitions…', sound: 'Planning the sound design…',
  'storyboard.preview': 'Rendering the storyboard…', 'qa.review': 'Running quality checks…',
  'qa.repair': 'Repairing quality issues…', 'save.episode': 'Saving the episode to the network…',
  'render.preview': 'Rendering a short preview…', present: 'Wrapping up…',
};

// People read these messages, so internal task and stage ids become plain words.
const TASK_WORDS = { 'scene.write': 'scene writing', 'scene.revise': 'the script rewrite', 'scene.direction': 'scene staging', 'scene.breakdown': 'the scene breakdown', 'assistant.reply': 'the reply', cast: 'casting', visual: 'the visual style', concept: 'the story idea', outline: 'the outline' };
const wordsForId = id => TASK_WORDS[id] || (STAGE_TITLES[id] ? STAGE_TITLES[id].toLowerCase() : null);
export function plainMessage(message) {
  return String(message ?? '')
    .replace(/["“]([a-z]+(?:\.[a-z]+)?)["”]/g, (all, id) => wordsForId(id) || all)
    .replace(/\b[a-z]+\.[a-z]+\b(?!\.)/g, id => wordsForId(id) || id);
}

function guidanceForError(code, rawMessage, stageId) {
  const message = plainMessage(rawMessage);
  switch (code) {
    case 'provider_not_configured':
      return `No AI model is configured yet. Open Settings to pick a model and add its key, or switch this project to the built-in demo writer (mock). ${message}`.trim();
    case 'provider_unavailable':
      return `The model provider is unavailable: ${message}`;
    case 'budget_exhausted':
      return `Production paused: ${message}`;
    case 'qa_failed':
      return `Quality checks still found issues: ${message.replace(/^Quality checks still failing:\s*/i, '')}`;
    case 'script_review_failed':
      return `The script still needs work: ${message}`;
    default:
      return `Production paused at ${stageId && STAGE_TITLES[stageId] ? `“${STAGE_TITLES[stageId]}”` : 'the current step'}: ${message.replace(/[.\s]+$/, '')}. Completed work is kept — retry or resume when ready.`;
  }
}

function creativeStation() {
  return { id: 'creative-studio', name: 'Creative Studio', number: '00', logo: 'CR', accent: '#56efdb', enabled: true, start: 0, playlist: [] };
}

// ---------------------------------------------------------------------------
// Engine factory
// ---------------------------------------------------------------------------
export function createCreativeDirector(deps = {}) {
  if (!deps.dataDir) throw new Error('createCreativeDirector requires dataDir');
  const env = deps.env || process.env;
  const store = createConversationStore(deps.dataDir);
  const runs = new Map();
  const renderer = deps.renderer || null;
  const getSettings = typeof deps.getSettings === 'function' ? deps.getSettings : async () => ({});
  const getCatalog = typeof deps.getCatalog === 'function' ? deps.getCatalog : async () => ({ models: [], providers: [] });
  const swarmRuntime = deps.swarmRuntime || null;
  const getNetwork = typeof deps.getNetwork === 'function' ? deps.getNetwork : null;
  const changeNetwork = typeof deps.change === 'function' ? deps.change : null;
  const getLocks = typeof deps.getLocks === 'function' ? deps.getLocks : () => [];
  const now = () => nowMs();
  const persist = project => store.save(project);

  // ---- readiness / catalog -------------------------------------------------
  async function modelReadiness(project) {
    const settings = await getSettings();
    const catalog = await getCatalog(settings);
    const requested = str(project?.provider?.model, 160) || str(settings?.model, 160);
    const model = resolveModel(catalog, requested, settings?.model) || null;
    const configured = !!(model && providerReady(catalog, model) && model.configured !== false);
    let features = model ? modelFallbackFeatures(model) : {};
    if (model) {
      try {
        const llm = await LLM();
        if (typeof llm?.modelFeatures === 'function') {
          const provider = arr(catalog?.providers).find(p => p.id === model.provider) || null;
          const map = isObject(settings?.modelFeatures) ? settings.modelFeatures : null;
          const overrides = map ? (map[model.id] || map[model.provider] || null) : null;
          features = llm.modelFeatures(model, provider, overrides) || features;
        }
      } catch { /* keep fallback features */ }
    }
    return {
      settings, catalog, model, configured, selected: model?.id || requested || null,
      features,
      message: configured ? '' : `No AI model is configured${requested ? ` for "${requested}"` : ''}. Open Settings to choose a model and add its key, or explicitly choose the built-in demo writer (provider.kind "mock").`,
    };
  }

  async function catalogPayload() {
    const settings = await getSettings();
    const catalog = await getCatalog(settings);
    const fallback = fallbackCatalogFrom(catalog, settings);
    const llm = await LLM();
    if (typeof llm?.providerCatalogPayload === 'function') {
      try {
        const payload = await llm.providerCatalogPayload({ getSettings, getCatalog, env });
        if (isObject(payload) && Array.isArray(payload.models)) {
          return {
            ...fallback, ...payload,
            models: payload.models.map(m => ({ ...m, features: isObject(m.features) ? m.features : modelFallbackFeatures(m) })),
            providers: Array.isArray(payload.providers) ? payload.providers : fallback.providers,
            default: payload.default ?? fallback.default, selected: payload.selected ?? fallback.selected,
            configured: payload.configured ?? payload.status?.configured ?? fallback.configured,
            voice: 'disabled',
          };
        }
      } catch (error) { /* fall through to the public catalog */ }
    }
    return fallback;
  }

  function adaptWriterValue(task, value, project) {
    // lib/conv-writing.mjs returns rich creative objects; adapt them to the
    // engine's bounded stage schemas without losing the story content.
    if (!isObject(value) && !Array.isArray(value)) return value;
    if (Array.isArray(value)) return value;
    const v = clone(value);
    if (task === 'concept') {
      const c = isObject(v.concept) ? v.concept : v;
      if (isObject(c.setting)) c.setting = `${c.setting.name || c.setting.location || 'Studio'}${c.setting.set ? ` — ${c.setting.set}` : ''}`.slice(0, 120);
      if (!str(c.setting, 120)) c.setting = 'studio';
      return c;
    }
    if (task === 'visual') {
      const vis = isObject(v.visual) ? v.visual : v;
      if (isObject(vis.palette)) {
        const list = Array.isArray(vis.colors) ? vis.colors : Object.values(vis.palette);
        vis.palette = list.filter(x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)).slice(0, 6);
      }
      if (!Array.isArray(vis.palette)) vis.palette = [];
      const lightText = `${typeof vis.lighting === 'string' ? vis.lighting : ''} ${typeof vis.mood === 'string' ? vis.mood : ''} ${project?.brief?.raw || ''}`;
      vis.lighting = /night|dark|noir|midnight/i.test(lightText) ? 'night' : /dusk|sunset|evening|twilight/i.test(lightText) ? 'dusk' : 'day';
      vis.style = typeof vis.style === 'string' && vis.style.trim() ? vis.style : (vis.look || vis.artDirection || 'illustrated');
      vis.era = typeof vis.era === 'string' ? vis.era : String(vis.era || 'present');
      vis.mood = typeof vis.mood === 'string' ? vis.mood : (vis.mood?.name || vis.genre || 'warm');
      vis.notes = Array.isArray(vis.notes) ? vis.notes.join(' ').slice(0, 300) : (typeof vis.notes === 'string' ? vis.notes.slice(0, 300) : '');
      return vis;
    }
    if (task === 'scene.write' && !isObject(v.scene) && Array.isArray(v.lines)) {
      const scene = { ...v };
      return { scene };
    }
    if (task === 'assistant.reply') {
      if (typeof v === 'string') return { text: v };
      if (!v.text && v.reply) v.text = String(v.reply);
      return v;
    }
    return v;
  }

  async function mockComplete({ task, role, input, schema, project, repair, attempt }) {
    if (typeof deps.mockComplete === 'function') {
      const value = await deps.mockComplete({ task, role, input, schema, project, repair, attempt });
      return adaptWriterValue(task, value, project);
    }
    const writing = await WRITING();
    if (typeof writing?.mockCreativeTask === 'function') {
      try {
        const value = await writing.mockCreativeTask(task, input ?? {}, { project, repair, attempt, mock: true, deterministic: true });
        if (value !== undefined && value !== null) return adaptWriterValue(task, value, project);
      } catch (error) {
        if (!/unknown|unsupported|not implemented/i.test(String(error?.message))) console.warn(`[creative] mock task ${task} failed, using built-in fallback: ${error.message}`);
      }
    }
    return builtinMockTask(task, input ?? {}, project);
  }

  async function ensureProvider(project, ctx) {
    if (ctx.provider) return ctx.provider;
    const readiness = project.provider.kind === 'mock'
      ? { configured: true, selected: 'mock:builtin-demo', features: { structured: true, tools: false, vision: false, contextTokens: 128000, wire: 'mock' } }
      : await modelReadiness(project);
    if (project.provider.kind !== 'mock' && !readiness.configured) {
      throw errorWith(400, 'provider_not_configured', readiness.message, { retryable: false });
    }
    const providerDeps = { dataDir: deps.dataDir, getSettings, getCatalog, env, fetcher: deps.fetcher, mockComplete: args => mockComplete(args), allowReal: true };
    let provider = null;
    if (typeof deps.createProvider === 'function') {
      provider = await deps.createProvider(project, providerDeps);
    } else {
      const llm = await LLM();
      if (typeof llm?.createConversationProvider === 'function') {
        try { provider = await llm.createConversationProvider(project, providerDeps); }
        catch (error) {
          if (error?.code === 'provider_not_configured') throw errorWith(error.status || 400, 'provider_not_configured', String(error.message || error), { retryable: false });
          throw error;
        }
      }
    }
    if (!provider || typeof provider.complete !== 'function') {
      provider = createFallbackProvider(project, { mockComplete: args => mockComplete(args), readiness: () => modelReadiness(project) }, readiness);
    }
    ctx.provider = provider;
    return provider;
  }

  // Keep diagnostics separate from the conversation and normal activity feed.
  // The current stage's normal checkpoint persists these metadata-only rows.
  function traceFor(project, stage, input) {
    return attempt => {
      attempt.stage = stage;
      if (Number.isInteger(input?.sceneIndex)) attempt.scene = input.sceneIndex + 1;
      project.modelTrace = [...(project.modelTrace || []).slice(-79), attempt];
    };
  }

  function recordUsage(project, stageId, resp) {
    const usage = isObject(resp?.usage) ? resp.usage : {};
    const row = { inputTokens: Number(usage.inputTokens) || 0, outputTokens: Number(usage.outputTokens) || 0, costUsd: Number(usage.costUsd) || 0 };
    const requests = Number.isFinite(Number(usage.calls)) && Number(usage.calls) > 0 ? Number(usage.calls) : 1;
    const unknownCost = usage.costKnown === false;
    const estimated = usage.estimated === true || unknownCost;
    const reported = usage.reported === true && !usage.estimated;
    project.usage = normalizeUsage(project.usage);
    project.usage.calls += requests;
    project.usage.inputTokens += row.inputTokens;
    project.usage.outputTokens += row.outputTokens;
    project.usage.costUsd = Math.round((project.usage.costUsd + row.costUsd) * 1e6) / 1e6;
    if (unknownCost) project.usage.unknownCostCalls += requests;
    else if (estimated) project.usage.estimatedCalls += requests;
    else if (reported) project.usage.reportedCalls += requests;
    project.usage.costKnown = project.usage.unknownCostCalls === 0;
    if (resp?.repaired) project.usage.repairs += 1;
    project.usage.model = resp?.model || project.usage.model || project.provider.model || null;
    const bucket = isObject(project.usage.byStage[stageId]) ? project.usage.byStage[stageId] : { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, repairs: 0, unknownCostCalls: 0 };
    bucket.calls += requests; bucket.inputTokens += row.inputTokens; bucket.outputTokens += row.outputTokens;
    bucket.costUsd = Math.round((bucket.costUsd + row.costUsd) * 1e6) / 1e6;
    if (unknownCost) bucket.unknownCostCalls = (bucket.unknownCostCalls || 0) + requests;
    if (resp?.repaired) bucket.repairs = (bucket.repairs || 0) + 1;
    if (usage.attempts !== undefined || resp?.attempts !== undefined) {
      const n = Number(usage.attempts ?? resp?.attempts ?? 0) || 0;
      bucket.attempts = (bucket.attempts || 0) + n;
      project.usage.attempts += n;
    }
    project.usage.byStage[stageId] = bucket;
  }

  function assertActive(ctx) {
    if (ctx.stale || ctx.cancelRequested || ctx.signal?.aborted) throw cancelled();
  }
  function persistCtx(project, ctx) {
    assertActive(ctx);
    ctx.job.updatedAt = now();
    persist(project);
  }

  function roleForTask(task) {
    return ({ 'brief.interpret': 'planning', concept: 'planning', outline: 'planning', 'revision.plan': 'planning', assistant: 'planning', cast: 'writing', visual: 'asset', 'scene.write': 'writing', 'scene.revise': 'writing', 'scene.direction': 'scene', 'scene.breakdown': 'scene' })[task] || 'writing';
  }
  function promptForTask(task, _input, project = null) {
    // The adapter appends the structured input once as INPUT (JSON). Keep
    // instructions task-specific and never embed a second copy of the payload.
    if (!project) return promptForDirectorTask(task);
    try {
      const extras = dialoguePromptExtras(project, _input || {});
      return promptForDirectorTask(task, {
        dialogueGuidance: extras.prompt,
        genreRecipeTitle: extras.recipe?.title,
        storyBibleQuestion: extras.centralQuestion,
      });
    } catch {
      return promptForDirectorTask(task);
    }
  }
  function schemaForTask(task) {
    switch (task) {
      case 'brief.interpret': return { type: 'object', properties: { genre: { type: 'string' }, tone: { type: 'string' }, audience: { type: 'string' }, durationSeconds: { type: 'number' }, aspectRatio: { type: 'string' }, artDirection: { type: 'string' }, constraints: { type: 'array', items: { type: 'string' } }, themes: { type: 'array', items: { type: 'string' } } } };
      case 'concept': return { type: 'object', required: ['title', 'logline', 'premise'], properties: { title: { type: 'string' }, logline: { type: 'string' }, premise: { type: 'string' }, genre: { type: 'string' }, tone: { type: 'string' }, themes: { type: 'array', items: { type: 'string' } }, setting: { type: 'string' }, conflict: { type: 'string' }, resolution: { type: 'string' } } };
      case 'cast': return { type: 'object', required: ['characters'], properties: { characters: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, role: { type: 'string' }, description: { type: 'string' }, personality: { type: 'string' }, appearance: { type: 'string' }, emotion: { type: 'string' } } } } } };
      case 'visual': return { type: 'object', properties: { palette: { type: 'array', items: { type: 'string' } }, style: { type: 'string' }, lighting: { type: 'string', enum: ['day', 'dusk', 'night'] }, era: { type: 'string' }, mood: { type: 'string' }, notes: { type: 'string' } } };
      case 'outline': return { type: 'object', required: ['scenes'], properties: { scenes: { type: 'array', items: { type: 'object', required: ['id', 'title', 'location', 'summary'], properties: { id: { type: 'string' }, title: { type: 'string' }, location: { type: 'string', enum: STAGE_LOCATIONS }, lighting: { type: 'string', enum: ['day', 'dusk', 'night'] }, summary: { type: 'string' }, cast: { type: 'array', items: { type: 'string' } } } } } } };
      case 'scene.write': return { type: 'object', required: ['scene'], properties: { scene: { type: 'object', required: ['id', 'lines'], properties: { id: { type: 'string' }, title: { type: 'string' }, location: { type: 'string' }, lighting: { type: 'string' }, cast: { type: 'array', items: { type: 'string' } }, lines: { type: 'array', items: { type: 'object', required: ['duration'], properties: { speaker: { anyOf: [{ type: 'string' }, { type: 'null' }] }, text: { type: 'string', maxLength: 2000 }, duration: { type: 'number', minimum: 1, maximum: 30 }, silent: { type: 'boolean' }, action: { type: 'string' }, emotion: { type: 'string' }, gesture: { type: 'string' }, prop: { type: 'string' }, protected: { type: 'boolean' }, kind: { type: 'string' } } } } } } } };
      case 'scene.direction': return {
        type: 'object',
        properties: {
          sceneId: { type: 'string' }, lighting: { type: 'string', enum: ['day', 'dusk', 'night'] }, backdropHint: { type: 'string' },
          placements: { type: 'array', items: { type: 'object', required: ['actorId'], properties: { actorId: { type: 'string' }, characterId: { type: 'string' }, name: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, scale: { type: 'number' }, flip: { type: 'boolean' } } } },
          props: { type: 'array', items: { type: 'object', properties: { kind: { type: 'string' }, label: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, scale: { type: 'number' }, ownerId: { type: 'string' } } } },
          camera: { type: 'object', properties: { shots: { type: 'array', items: { type: 'object', required: ['line', 'shot'], properties: { line: { type: 'integer', minimum: 0 }, shot: { type: 'string' }, focus: { type: 'array', items: { type: 'string' } }, prop: { type: 'string' } } } } } },
          soundEvents: { type: 'array', items: { type: 'object', properties: { at: { type: 'number' }, line: { type: 'integer' }, kind: { type: 'string' }, label: { type: 'string' } } } },
          graphics: graphicsHintSchema(),
        },
      };
      case 'revision.plan': return {
        type: 'object', required: ['summary', 'operations'], properties: {
          intent: { type: 'string', maxLength: 120 }, summary: { type: 'string', maxLength: 240 }, reply: { type: 'string', maxLength: 400 },
          action: { type: 'string', enum: ['undo'] },
          preserve: { type: 'object', properties: { ending: { type: 'boolean' }, scenes: { type: 'array', items: { type: 'string' } }, characters: { type: 'array', items: { type: 'string' } } } },
          operations: { type: 'array', items: { type: 'object', required: ['op'], properties: {
            op: { type: 'string', enum: ['scene.replace', 'scene.rewrite', 'scene.remove', 'scene.add', 'scene.move', 'ending.rewrite', 'character.rename', 'character.remove', 'character.add', 'character.update', 'character.replace', 'tone', 'genre', 'audience', 'visual', 'sound', 'graphics', 'timing', 'animation', 'preserve', 'running_joke', 'improve', 'undo'] },
            cueType: { type: 'string' }, detail: { type: 'string' }, kicker: { type: 'string' }, style: { type: 'string' }, size: { type: 'string', description: 'bigger or smaller' }, hold: { type: 'string', description: 'longer or shorter' },
            items: { type: 'array', items: { type: 'object', properties: { label: { type: 'string' }, value: { type: 'number' } } } }, percent: { type: 'integer' }, scoreA: { type: 'integer' }, scoreB: { type: 'integer' },
            sceneId: { type: 'string' }, sceneIndex: { type: 'integer' }, characterId: { type: 'string' },
            title: { type: 'string' }, description: { type: 'string' }, location: { type: 'string' }, lighting: { type: 'string' },
            instruction: { type: 'string' }, lines: { type: 'array', items: { type: 'object' } },
            name: { type: 'string', maxLength: 48 }, role: { type: 'string', maxLength: 60 }, appearance: { type: 'string', maxLength: 300 }, personality: { type: 'string', maxLength: 300 },
            character: { type: 'object', properties: { name: { type: 'string', maxLength: 48 }, role: { type: 'string', maxLength: 60 }, description: { type: 'string', maxLength: 300 }, appearance: { type: 'string', maxLength: 300 }, personality: { type: 'string', maxLength: 300 } } }, tone: { type: 'string' }, genre: { type: 'string' }, audience: { type: 'string' },
            background: { type: 'string' }, artDirection: { type: 'string' }, era: { type: 'string' }, palette: { type: 'string' },
            target: { type: 'string' }, action: { type: 'string' }, recipe: { type: 'string' }, gain: { type: 'number' },
            factor: { type: 'number' }, lineRange: { type: 'object' }, mode: { type: 'string' }, text: { type: 'string' },
            ending: { type: 'boolean' }, scenes: { type: 'array', items: { type: 'string' } }, characters: { type: 'array', items: { type: 'string' } },
          } } },
        },
      };
      case 'assistant.reply': return { type: 'object', required: ['text'], properties: { text: { type: 'string' } } };
      default: return { type: 'object' };
    }
  }

  // Calls made outside callCreative (the writers' room) spend the same budget and
  // appear in the same usage totals. Parallel reviewers reserve their slot first.
  function meteredProvider(project, ctx, stageId, provider) {
    let inFlight = 0;
    return {
      ...provider,
      async complete(args) {
        assertActive(ctx);
        const budgets = project.provider.budgets || DEFAULT_BUDGETS;
        if ((project.usage?.calls || 0) + inFlight >= budgets.maxProviderCalls || (budgets.maxCostUsd > 0 && (project.usage?.costUsd || 0) >= budgets.maxCostUsd)) {
          throw errorWith(429, 'budget_exhausted', 'Provider budget reached during script review.', { retryable: false });
        }
        inFlight++;
        try {
          const resp = await provider.complete({ ...args, model: args.model || project.provider.model || undefined, onAttempt: traceFor(project, stageId, {}) });
          recordUsage(project, stageId, resp);
          return resp;
        } catch (error) {
          if (isObject(error?.usage)) recordUsage(project, stageId, { usage: error.usage, model: error.model || null });
          throw error;
        } finally { inFlight--; }
      },
    };
  }

  async function callCreative(project, ctx, stageId, task, input, { validate } = {}) {
    assertActive(ctx);
    const budgets = project.provider.budgets || DEFAULT_BUDGETS;
    if ((project.usage?.calls || 0) >= budgets.maxProviderCalls) {
      throw errorWith(429, 'budget_exhausted', `Provider call budget reached (${budgets.maxProviderCalls} calls). Raise the budget or switch to the built-in demo writer.`, { retryable: false });
    }
    if (budgets.maxCostUsd > 0 && (project.usage?.costUsd || 0) >= budgets.maxCostUsd) {
      throw errorWith(429, 'budget_exhausted', `Cost budget reached ($${budgets.maxCostUsd}). Raise the budget or switch to the built-in demo writer.`, { retryable: false });
    }
    const provider = await ensureProvider(project, ctx);
    assertActive(ctx);
    let resp;
    try {
      resp = await provider.complete({
        task, role: roleForTask(task),
        onAttempt: traceFor(project, stageId, input),
        system: `You are the creative team for a short animated TV episode. Task: ${task}. Return only valid JSON matching the requested shape. Be original, concise and production-ready.`,
        prompt: promptForTask(task, input, project), input, schema: schemaForTask(task), validate, signal: ctx.signal,
        maxTokens: maxTokensForTask(task, { model: project.provider.model || undefined, settings: await getSettings() }), temperature: ['revision.plan','scene.direction'].includes(task) ? 0.3 : 0.7, model: project.provider.model || undefined,
      });
    } catch (error) {
      if (isAbortError(error) || ctx.cancelRequested || ctx.signal?.aborted) throw cancelled();
      if (isObject(error?.usage)) {
        try { recordUsage(project, stageId, { usage: error.usage, model: error.model || error.usage.model || project.provider.model || null, repaired: error.repaired === true }); } catch { /* accounting best effort */ }
      }
      if (error?.code === 'provider_not_configured') throw errorWith(error.status || 400, 'provider_not_configured', String(error.message || error), { retryable: false });
      if (error?.code === 'provider_unavailable') throw errorWith(error.status || 503, 'provider_unavailable', String(error.message || error), { retryable: false });
      if (error?.code === 'budget_exhausted') throw errorWith(429, 'budget_exhausted', String(error.message || error), { retryable: false });
      if (error?.status === 400 || error?.status === 422) throw error;
      throw Object.assign(error instanceof Error ? error : new Error(String(error?.message || error)), { code: error?.code || 'provider_error', status: error?.status || 502, retryable: error?.retryable !== false });
    }
    assertActive(ctx);
    recordUsage(project, stageId, resp);
    if (budgets.maxCostUsd > 0 && project.usage.costUsd > budgets.maxCostUsd) {
      throw errorWith(429, 'budget_exhausted', `Cost budget exceeded ($${budgets.maxCostUsd}).`, { retryable: false });
    }
    return resp;
  }

  // ---- job lifecycle -------------------------------------------------------
  function activeRun(projectId) { return runs.get(projectId) || null; }

  function startJob(project, kind, options = {}, request = null) {
    if (runs.has(project.id)) throw errorWith(409, 'job_running', 'A production job is already running for this project.');
    const job = normalizeJob({
      id: makeId('job'), kind, runId: makeId('run'), status: 'running', stage: null,
      controlSeq: project.controlSeq || 0, startedAt: now(), updatedAt: now(), error: null,
      ...(request ? { request: clone(request) } : {}), ...(Object.keys(options).length ? { options: clone(options) } : {}),
    });
    project.job = job;
    if (kind !== 'chat') project.status = 'running';
    const controller = new AbortController();
    const ctx = {
      project, job, kind, options, request, controller, signal: controller.signal,
      cancelRequested: false, stale: false, checkpointWaiter: null, provider: null, promise: null,
    };
    runs.set(project.id, ctx);
    persist(project);
    ctx.promise = runJob(ctx).catch(error => console.error('[creative] job crashed:', error)).finally(() => {
      if (runs.get(project.id) === ctx) runs.delete(project.id);
    });
    return ctx;
  }

  async function runJob(ctx) {
    try {
      if (ctx.kind === 'produce' || ctx.kind === 'duplicate') await runProduceJob(ctx);
      else if (ctx.kind === 'revise') await runRevisionJob(ctx);
      else await runChatJob(ctx);
      if (!ctx.stale && project_is_current(ctx)) {
        ctx.job.updatedAt = now();
        persist(ctx.project);
      }
    } catch (error) {
      await handleJobFailure(ctx, error);
    } finally {
      if (runs.get(ctx.project.id) === ctx) runs.delete(ctx.project.id);
      // Steering that arrived before the job finished but was not consumed: start a follow-up.
      const project = ctx.project;
      if (!ctx.stale && ctx.job.status === 'completed' && project.job?.id === ctx.job.id && arr(project.steering).length && !runs.has(project.id)) {
        const notes = project.steering.splice(0);
        const text = notes.map(n => str(n.text, 1500)).filter(Boolean).join('\n');
        for (const n of notes) {
          if (n.messageId) { const m = project.messages.find(x => x.id === n.messageId); if (m) m.meta = { ...(m.meta || {}), steeringApplied: true, appliedAtStage: 'present' }; }
        }
        if (text && project.episode) {
          appendActivity(project, { type: 'progress', message: `Applying late instruction: ${text.slice(0, 160)}` });
          persist(project);
          queueMicrotask(() => {
            if (runs.has(project.id) || !store.has(project.id)) return;
            try { startJob(project, 'revise', {}, { text, selection: {} }); } catch (error) { console.warn('[creative] follow-up revision not started:', error.message); }
          });
        }
      }
    }
  }
  function project_is_current(ctx) {
    return !ctx.stale && (activeRun(ctx.project.id) === ctx || !activeRun(ctx.project.id));
  }

  async function handleJobFailure(ctx, error) {
    if (ctx.stale) return;
    const project = ctx.project; const job = ctx.job;
    if (activeRun(project.id) && activeRun(project.id) !== ctx) { ctx.stale = true; return; }
    if (ctx.cancelRequested || isAbortError(error)) {
      for (const stage of project.stages) if (stage.status === 'running') { stage.status = 'cancelled'; stage.finishedAt = now(); stage.error = 'Cancelled'; }
      job.status = 'cancelled'; job.error = null; job.updatedAt = now();
      project.status = 'cancelled'; project.lastError = null;
      appendActivity(project, { type: 'project', status: 'cancelled', message: 'Cancelled. Completed work is kept — resume to continue from where it stopped.' });
      persist(project);
      return;
    }
    const code = error?.code || 'job_failed';
    const stageId = typeof job.stage === 'string' && STAGE_IDS.includes(job.stage) ? job.stage : null;
    let message = String(error?.message || error || 'Unknown error').slice(0, 800);
    try {
      const settings = await getSettings(); const catalog = await getCatalog(settings);
      message = redactSecrets(message, collectSecrets(catalog, settings, env));
    } catch { /* best effort */ }
    job.status = 'failed'; job.error = message; job.updatedAt = now();
    project.status = 'failed';
    project.lastError = { stage: stageId || job.stage || null, message: plainMessage(message), code, at: now(), retryable: error?.retryable !== false };
    const guidance = guidanceForError(code, message, stageId);
    appendActivity(project, { type: 'error', ...(stageId ? { stage: stageId } : {}), status: 'failed', message: guidance.slice(0, 900) });
    addMessage(project, { role: 'assistant', text: guidance, meta: { kind: 'error', error: code, stage: stageId || job.stage || null } });
    persist(project);
  }

  // ---- checkpoints ---------------------------------------------------------
  function drainSteering(project, ctx, stageId) {
    if (!arr(project.steering).length) return false;
    const notes = project.steering.splice(0);
    for (const note of notes) {
      applySteeringNote(project, note);
      if (note.messageId) {
        const m = project.messages.find(x => x.id === note.messageId);
        if (m) m.meta = { ...(m.meta || {}), steeringApplied: true, appliedAtStage: stageId };
      }
      ctx.job.controlSeq = Math.max(ctx.job.controlSeq || 0, Number(note.seq) || 0);
      appendActivity(project, { type: 'progress', stage: stageId, status: 'steered', message: `Incorporated instruction: ${str(note.text, 160)}` });
    }
    return true;
  }

  async function maybeCheckpoint(project, ctx, id) {
    if (project.mode === 'quick') return;
    if (!project.checkpoints.enabled.includes(id)) return;
    if (project.checkpoints.state[id] !== 'pending') return;
    const stage = project.stages.find(s => s.id === CHECKPOINT_STAGE[id]);
    if (stage && stage.status !== 'succeeded') return;
    ctx.job.status = 'awaiting_checkpoint'; ctx.job.stage = `checkpoint:${id}`; ctx.job.updatedAt = now();
    project.status = 'awaiting_checkpoint';
    appendActivity(project, { type: 'checkpoint', stage: id, status: 'pending', message: `Checkpoint: ${CHECKPOINT_LABELS[id] || id} is ready. Approve, request changes, or skip.` });
    persist(project);
    const result = await new Promise(resolve => { ctx.checkpointWaiter = resolve; });
    ctx.checkpointWaiter = null;
    if (ctx.cancelRequested || ctx.stale) throw cancelled();
    assertActive(ctx);
    project.status = 'running'; ctx.job.status = 'running'; ctx.job.stage = stage ? stage.id : ctx.job.stage; ctx.job.updatedAt = now();
    if (result?.action === 'change' && result.feedback) drainSteering(project, ctx, `checkpoint:${id}`);
    persist(project);
  }

  function pendingCheckpoint(project) {
    return arr(project.checkpoints?.enabled).find(id => project.checkpoints.state?.[id] === 'pending' || project.checkpoints.state?.[id] === 'changes') || null;
  }

  function parseCheckpointReply(text) {
    const t = String(text || '').trim(); const lower = t.toLowerCase();
    if (/^(skip|skip it|skip this|skip checkpoint|pass|leave it)\b/.test(lower)) return { action: 'skip' };
    if (/^(looks good|looks great|looks fine|approved?|approve|go ahead|continue|proceed|yes|yep|yeah|ok|okay|sounds good|good|great|love it|ship it|perfect|nice|lgtm|do it)\b/.test(lower)) return { action: 'approve' };
    if (/^(change|change it|actually|wait|no|not quite|fix)\b/.test(lower)) return { action: 'change', feedback: t };
    return null;
  }

  async function applyCheckpoint(project, id, action, feedback = '') {
    if (!CHECKPOINT_IDS.includes(id)) throw errorWith(400, 'invalid_checkpoint', `Unknown checkpoint "${id}"`);
    if (!project.checkpoints.enabled.includes(id)) throw errorWith(409, 'checkpoint_disabled', `Checkpoint "${id}" is not enabled for this project.`);
    const state = project.checkpoints.state[id];
    if (state !== 'pending' && state !== 'changes') throw errorWith(409, 'no_pending_checkpoint', `Checkpoint "${id}" is already ${state || 'resolved'}.`);
    if (!['approve', 'change', 'skip'].includes(action)) throw errorWith(400, 'invalid_checkpoint_action', 'action must be approve, change or skip');
    const value = action === 'approve' ? 'approved' : action === 'skip' ? 'skipped' : 'changes';
    project.checkpoints.state[id] = value;
    const fb = str(feedback, 2000);
    const at = now();
    if (action === 'change' && fb) {
      project.controlSeq = (project.controlSeq || 0) + 1;
      project.steering.push({ seq: project.controlSeq, text: fb, at, checkpoint: id });
      const msg = addMessage(project, { role: 'user', text: fb, selection: {}, meta: { checkpoint: id, feedback: true } });
      appendActivity(project, { type: 'message', status: 'user', message: fb.slice(0, 400), data: { messageId: msg.id } });
    }
    appendActivity(project, { type: 'checkpoint', stage: id, status: value, message: `Checkpoint ${CHECKPOINT_LABELS[id] || id}: ${action}${action === 'approve' ? 'd' : action === 'skip' ? 'ped' : ' requested'}${fb ? ` — ${fb.slice(0, 120)}` : ''}` });
    const ctx = activeRun(project.id);
    if (ctx && ctx.job.status === 'awaiting_checkpoint' && ctx.checkpointWaiter) {
      const resolve = ctx.checkpointWaiter; ctx.checkpointWaiter = null;
      project.status = 'running'; ctx.job.status = 'running';
      if (action === 'change' && fb) addMessage(project, { role: 'assistant', text: `Got it — I will adjust: ${fb.slice(0, 200)}`, selection: {}, meta: { kind: 'checkpoint', checkpoint: id } });
      persist(project);
      resolve({ action, feedback: fb, checkpoint: id });
      return { continued: true, pending: false };
    }
    if (['awaiting_checkpoint', 'awaiting_input', 'interrupted', 'failed', 'cancelled'].includes(project.status) && project.job) {
      if (action === 'change' && fb) addMessage(project, { role: 'assistant', text: `Got it — I will adjust: ${fb.slice(0, 200)}`, selection: {}, meta: { kind: 'checkpoint', checkpoint: id } });
      const kind = ['produce', 'revise', 'duplicate'].includes(project.job.kind) ? project.job.kind : 'produce';
      const request = project.job.request || null;
      project.status = 'interrupted';
      persist(project);
      startJob(project, kind === 'duplicate' ? 'produce' : kind, { resume: true }, request);
      return { continued: true, pending: true };
    }
    persist(project);
    return { continued: false, pending: false };
  }

  // ---- network persistence -------------------------------------------------
  function getLatestEpisode(project) {
    if (!getNetwork) return null;
    const network = getNetwork();
    return arr(network?.episodes).find(e => e.id === project.episodeId) || null;
  }

  function episodeTrackValue(ep, track) {
    switch (track) {
      case 'cast': return [ep.cast, ep.rigs, ep.stage?.actors];
      case 'dialogue': return arr(ep.lines).map(l => [l.text, l.speaker, l.actorId, l.silent]);
      case 'camera': return arr(ep.lines).map(l => [l.shot, l.camera, l.focus, l.zoom]);
      case 'acting': return [ep.motions, arr(ep.lines).map(l => [l.acting, l.clips, l.performances]), ep.stage?.scenes?.map(s => s.placements)];
      case 'sound': return [arr(ep.lines).map(l => l.audio), ep.soundCues, ep.sound];
      case 'graphics': return ep.cues;
      case 'timing': return arr(ep.lines).map(l => l.duration);
      case 'set': return [ep.kind, ep.set, ep.stage?.scenes, arr(ep.lines).map(l => l.sceneId)];
      default: return ep;
    }
  }

  function restoreEpisodeTrack(candidate, latest, track) {
    const out = clone(candidate);
    const mergeLineFields = fields => {
      const latestLines = arr(latest.lines);
      out.lines = arr(out.lines).map((line, i) => {
        const src = latestLines[i];
        if (!src) return line;
        const merged = { ...line };
        for (const f of fields) { if (src[f] === undefined) delete merged[f]; else merged[f] = clone(src[f]); }
        return merged;
      });
    };
    if (track === 'cast') {
      out.cast = clone(latest.cast);
      if (latest.rigs === undefined) delete out.rigs; else out.rigs = clone(latest.rigs);
      if (out.stage && latest.stage) out.stage.actors = clone(latest.stage.actors);
    } else if (track === 'dialogue') mergeLineFields(['text', 'speaker', 'actorId', 'silent']);
    else if (track === 'camera') mergeLineFields(['shot', 'camera', 'focus', 'zoom']);
    else if (track === 'acting') {
      if (latest.motions === undefined) delete out.motions; else out.motions = clone(latest.motions);
      mergeLineFields(['acting', 'clips', 'performances']);
      if (out.stage && latest.stage) {
        const map = new Map(arr(latest.stage.scenes).map(s => [s.id, s.placements]));
        for (const sc of arr(out.stage.scenes)) if (map.has(sc.id)) sc.placements = clone(map.get(sc.id));
      }
    } else if (track === 'sound') {
      mergeLineFields(['audio']);
      if (latest.soundCues === undefined) delete out.soundCues; else out.soundCues = clone(latest.soundCues);
      if (latest.sound === undefined) delete out.sound; else out.sound = clone(latest.sound);
    } else if (track === 'graphics') {
      if (latest.cues === undefined) delete out.cues; else out.cues = clone(latest.cues);
    } else if (track === 'timing') mergeLineFields(['duration']);
    else if (track === 'set') {
      out.kind = latest.kind;
      if (latest.set === undefined) delete out.set; else out.set = latest.set;
      if (out.stage && latest.stage) out.stage.scenes = clone(latest.stage.scenes);
      mergeLineFields(['sceneId']);
    }
    return out;
  }

  async function saveEpisodeToNetwork(project, episode, { baseEpisode } = {}) {
    const episodeId = project.episodeId || episode.id || `ce-${String(project.id).replace(/^cp-/, '')}`;
    let episodeToSave = { ...clone(episode), id: episodeId };
    if (episodeToSave?.studio?.assetrizz?.provenance) {
      episodeToSave.studio = {
        ...episodeToSave.studio,
        version: 1,
        assetrizz: {
          ...episodeToSave.studio.assetrizz,
          immutable: true,
          publishedAt: episodeToSave.studio.assetrizz.publishedAt || new Date().toISOString(),
        },
      };
    }
    if (!changeNetwork || !getNetwork) {
      return {
        saved: false, episode: validateNetworkEpisode(episodeToSave), revision: project.episodeRevision,
        skippedTracks: [], warnings: ['Network save is not available in this context; episode kept locally only.'],
      };
    }
    const locks = arr(typeof getLocks === 'function' ? getLocks() : []);
    const lockedTracks = [...new Set(locks.filter(l => l && l.kind === 'episode' && l.id === episodeId && l.track).map(l => l.track))];
    const protectedTracks = arr(project.protected?.episodeTracks);
    const allLocked = [...new Set([...lockedTracks, ...protectedTracks])];
    let attempt = 0;
    for (;;) {
      const network = getNetwork();
      let latest = arr(network?.episodes).find(e => e.id === episodeId) || null;
      let candidate = clone(episodeToSave);
      const skippedTracks = [];
      for (const track of allLocked) {
        if (!latest) break;
        if (deepEqual(episodeTrackValue(latest, track), episodeTrackValue(candidate, track))) continue;
        if (track === 'all') { candidate = clone(latest); skippedTracks.push('all'); break; }
        try {
          const restored = validateNetworkEpisode({ ...restoreEpisodeTrack(candidate, latest, track), id: episodeId });
          if (deepEqual(episodeTrackValue(latest, track), episodeTrackValue(restored, track))) candidate = restored;
          else { candidate = clone(latest); skippedTracks.push(track, 'all'); break; }
          skippedTracks.push(track);
        } catch { candidate = clone(latest); skippedTracks.push(track, 'all'); break; }
      }
      const same = !!latest && deepEqual(latest, candidate);
      const warnings = skippedTracks.length ? [`Locked track(s) preserved: ${skippedTracks.join(', ')}`] : [];
      if (same) return { saved: false, episode: candidate, revision: network?.revision ?? project.episodeRevision, skippedTracks, warnings };
      try {
        const next = changeNetwork({ revision: network.revision, operations: [{ type: 'episode.save', episode: candidate }] }, ['edit', 'editorial'], 'creative-director');
        return { saved: true, episode: candidate, revision: next?.revision ?? (network.revision + 1), skippedTracks, warnings };
      } catch (error) {
        const message = String(error?.message || error);
        if (error?.status === 409 && attempt < 2 && /network changed|refresh|revision/i.test(message)) {
          attempt++;
          const nowNetwork = getNetwork();
          const nowLatest = arr(nowNetwork?.episodes).find(e => e.id === episodeId) || null;
          if (!deepEqual(nowLatest, latest) && !(baseEpisode && deepEqual(nowLatest, baseEpisode))) {
            throw errorWith(409, 'episode_conflict', 'The episode was edited in the advanced editor while this change was being saved. Reload the project and try again.');
          }
          continue;
        }
        throw error;
      }
    }
  }

  // ---- versions / undo / redo ---------------------------------------------
  function pushVersion(project, { label, episode, creative, reason }) {
    const version = normalizeVersion({
      id: makeId('v'), label: str(label, 120) || 'Version', at: now(), episode: clone(episode),
      creativeSummary: creativeSummary(creative, episode), reason: ['production', 'revision', 'manual-sync'].includes(reason) ? reason : 'revision',
      creative: clone(creative),
    });
    project.versions.push(version);
    if (project.versions.length > 40) project.versions.splice(0, project.versions.length - 40);
    project.versionIndex = project.versions.length - 1;
    project.redoStack = [];
    project.undoStack = project.versions.slice(0, -1).map(v => v.id);
    return version;
  }

  async function restoreVersion(project, targetIndex) {
    if (activeRun(project.id)) throw errorWith(409, 'job_running', 'Wait for the current job to finish before changing versions.');
    if (targetIndex < 0 || targetIndex >= project.versions.length) throw errorWith(409, 'no_version', targetIndex < 0 ? 'Nothing to undo.' : 'Nothing to redo.');
    const version = project.versions[targetIndex];
    if (!version.episode) throw errorWith(409, 'empty_version', 'That version has no episode.');
    if (!getNetwork || !changeNetwork) throw errorWith(503, 'network_unavailable', 'The network is not available to save the restored episode.');
    const network = getNetwork();
    const latest = arr(network.episodes).find(e => e.id === (project.episodeId || version.episode.id)) || null;
    if (latest && project.episode && !deepEqual(latest, project.episode)) {
      throw errorWith(409, 'stale_edits', 'The network episode has newer edits that would be overwritten. Sync or discard them in the advanced editor first.');
    }
    const episodeId = project.episodeId || version.episode.id;
    let episode;
    try { episode = validateNetworkEpisode({ ...clone(version.episode), id: episodeId }); }
    catch (error) { throw errorWith(422, 'invalid_version', `That version cannot be restored: ${error.message}`); }
    let revision = project.episodeRevision;
    let attempt = 0;
    for (;;) {
      const net = getNetwork();
      try {
        const next = changeNetwork({ revision: net.revision, operations: [{ type: 'episode.save', episode }] }, ['edit', 'editorial'], 'creative-director');
        revision = next?.revision ?? net.revision + 1;
        break;
      } catch (error) {
        if (error?.status === 409 && attempt++ < 2) continue;
        throw error;
      }
    }
    project.episode = episode; project.episodeId = episodeId; project.episodeRevision = revision;
    if (version.creative) project.creative = normalizeCreative(clone(version.creative));
    project.versionIndex = targetIndex;
    project.undoStack = project.versions.slice(0, targetIndex).map(v => v.id);
    project.redoStack = project.versions.slice(targetIndex + 1).map(v => v.id);
    project.preview = { renderId: null, status: null, url: null };
    project.status = project.status === 'completed' ? 'completed' : project.status;
    project.storyboard = { ...(project.storyboard || {}), episodeId: episodeId, revision: -1 };
    appendActivity(project, { type: 'artifact', status: 'restored', message: `Restored version: ${version.label}` });
    persist(project);
    return { project, restored: version, message: `Restored “${version.label}” and saved it to the network.` };
  }

  // ---- episode helpers for stages ------------------------------------------
  async function ensureSceneDirections(project, ctx, targetSceneIds) {
    const creative = project.creative;
    creative.sceneDirections = isObject(creative.sceneDirections) ? creative.sceneDirections : {};
    const scenes = arr(creative.screenplay?.scenes);
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      if (targetSceneIds && !targetSceneIds.has(sc.id)) continue;
      if (isObject(creative.sceneDirections[sc.id])) continue;
      assertActive(ctx);
      appendActivity(project, { type: 'progress', stage: 'scenes.direction', status: 'running', message: `Staging scene ${i + 1} of ${scenes.length}: ${sc.title || sc.id}` });
      let inner = {};
      try {
        const resp = await callCreative(project, ctx, 'scenes.direction', 'scene.direction', {
          scene: sc, sceneIndex: i, sceneCount: scenes.length, characters: creative.characters, visual: creative.visual,
          concept: creative.concept, brief: project.brief.raw, variationSeed: hashSeed(project.brief.raw || ''),
        }, {});
        const value = isObject(resp.value) ? resp.value : {};
        inner = isObject(value.direction) ? value.direction : value;
        if (inner.graphics !== undefined) {
          // Suggestions only: anything malformed or not in the script is left out.
          const checked = validateGraphicsHints(inner.graphics, { scene: sc, lines: sc.lines, cast: creative.characters, title: creative.concept?.title });
          inner = { ...inner, graphics: checked.hints, graphicsSource: 'model' };
          if (checked.rejected.length) appendActivity(project, { type: 'progress', stage: 'scenes.direction', status: 'warning', message: `Scene ${i + 1}: left out ${checked.rejected.length} suggested graphic${checked.rejected.length === 1 ? '' : 's'} (${checked.rejected[0].reason})` });
        }
      } catch (error) {
        if (isAbortError(error) || ctx.cancelRequested) throw error;
        if (!['invalid_output', 'provider_error'].includes(error?.code) && error?.retryable === false) throw error;
        const castIds = arr(sc.cast).map(id => {
          const ch = arr(creative.characters).find(c => c.id === id || String(c.name).toLowerCase() === String(id).toLowerCase());
          return ch?.actorId || ch?.id || id;
        }).filter(Boolean);
        const blocked = blockingForScene(sc, castIds.length ? castIds : arr(creative.characters).map(c => c.actorId || c.id), { sceneIndex: i, actors: arr(creative.characters).map(c => ({ id: c.actorId || c.id, name: c.name, role: c.role || '' })) });
        inner = { lighting: sc.lighting || 'day', backdropHint: sc.summary || sc.title || sc.id, placements: blocked.placements, props: blocked.props, soundEvents: [], fallback: 'blockingForScene' };
        appendActivity(project, { type: 'progress', stage: 'scenes.direction', status: 'fallback', message: `Scene ${i + 1} used deterministic blocking after invalid staging output.` });
      }
      creative.sceneDirections[sc.id] = { ...clone(inner), sceneId: sc.id };
      project.creative = creative;
      persistCtx(project, ctx);
    }
  }

  async function enrichSceneArt(working) {
    // Procedural backdrops and scene-appropriate props from lib/conv-art.mjs.
    // Injected here so every builder (module or fallback) receives the same art.
    const artMod = await ART();
    if (!artMod || (typeof artMod.backdropForScene !== 'function' && typeof artMod.suggestSceneProps !== 'function')) return;
    working.creative = isObject(working.creative) ? working.creative : {};
    working.creative.sceneDirections = isObject(working.creative.sceneDirections) ? working.creative.sceneDirections : {};
    const visual = isObject(working.creative.visual) ? working.creative.visual : {};
    for (const sc of arr(working.creative.screenplay?.scenes)) {
      if (!sc?.id) continue;
      const dir = isObject(working.creative.sceneDirections[sc.id]) ? clone(working.creative.sceneDirections[sc.id]) : {};
      const existingBackdrop = dir.backdrop;
      const hasVectorBackdrop = isObject(existingBackdrop) && Array.isArray(existingBackdrop.items);
      if (isObject(existingBackdrop) && !hasVectorBackdrop && !dir.backdropSpec) dir.backdropSpec = clone(existingBackdrop);
      const artDescription = (isObject(existingBackdrop) && typeof existingBackdrop.description === 'string' && existingBackdrop.description)
        || (isObject(dir.backdropSpec) && typeof dir.backdropSpec.description === 'string' && dir.backdropSpec.description)
        || dir.backdropHint || sc.description || sc.summary || sc.title || sc.id;
      const sceneForArt = {
        ...sc,
        title: sc.title || sc.id,
        location: mapLocation(sc.location, `${sc.setting || ''} ${sc.description || ''} ${sc.summary || ''} ${project.brief?.raw || ''}`, sc.location || 'apartment'),
        lighting: sc.lighting || 'day',
        description: artDescription,
      };
      if (!hasVectorBackdrop && typeof artMod.backdropForScene === 'function') {
        try {
          const backdrop = await artMod.backdropForScene(sceneForArt, {
            visual, seed: hashSeed(`${working.brief?.raw || ''}|${sc.id}`),
          });
          if (isObject(backdrop) && Array.isArray(backdrop.items)) dir.backdrop = backdrop;
          else if (dir.backdrop !== undefined) delete dir.backdrop;
        } catch { if (dir.backdrop !== undefined && !hasVectorBackdrop) delete dir.backdrop; /* base location renders */ }
      }
      const existingProps = Array.isArray(dir.props) ? dir.props : (Array.isArray(sc.props) ? sc.props : []);
      if (!existingProps.length && typeof artMod.suggestSceneProps === 'function') {
        try {
          const props = await artMod.suggestSceneProps(sceneForArt, visual);
          if (Array.isArray(props) && props.length) dir.props = props;
        } catch { /* scene builder adds location props */ }
      }
      working.creative.sceneDirections[sc.id] = dir;
    }
  }

  async function buildEpisodeFor(project, ctx) {
    assertActive(ctx);
    const sceneMod = await SCENE();
    let result = null;
    try { await enrichSceneArt(project); } catch { /* art enrichment is optional */ }
    if (typeof sceneMod?.buildEpisode === 'function') {
      try {
        const built = await sceneMod.buildEpisode(project, {});
        let ep = isObject(built) && isObject(built.episode) ? built.episode : (isObject(built) && Array.isArray(built.lines) ? built : null);
        if (ep && typeof sceneMod.bindEpisodeAssets === 'function') {
          try { ep = await sceneMod.bindEpisodeAssets(ep, { allowRemote: true, brief: project.brief?.raw || '', title: project.title || ep?.title || '' }); }
          catch (bindError) { console.warn(`[creative] AssetRizz scene bind failed: ${bindError.message}`); }
        }
        if (ep) result = { episode: ep, report: isObject(built?.report) ? built.report : {} };
      } catch (error) {
        if (isAbortError(error) || error?.code === 'cancelled') throw error;
        console.warn(`[creative] conv-scene buildEpisode failed, using built-in builder: ${error.message}`);
        project.decisions = isObject(project.decisions) ? project.decisions : {};
        project.decisions.builderFallback = String(error.message || error).slice(0, 300);
        appendActivity(project, { type: 'progress', stage: 'scenes.construct', status: 'warning', message: `Scene builder fallback in use: ${String(error.message || error).slice(0, 160)}` });
      }
    }
    if (!result) {
      // Optional procedural backdrops from lib/conv-art.mjs (owned by the cast/art module);
      // any failure is dropped so the built-in builder always yields a valid episode.
      try {
        const artMod = await ART();
        if (typeof artMod?.backdropForScene === 'function') {
          project.creative.sceneDirections = isObject(project.creative.sceneDirections) ? project.creative.sceneDirections : {};
          const added = [];
          for (const sc of arr(project.creative.screenplay?.scenes)) {
            const dir = isObject(project.creative.sceneDirections[sc.id]) ? project.creative.sceneDirections[sc.id] : null;
            if (dir && isObject(dir.backdrop)) continue;
            try {
              const backdrop = await artMod.backdropForScene(sc, { visual: project.creative.visual, seed: hashSeed(`${project.brief?.raw || ''}|${sc.id}`) });
              if (isObject(backdrop)) { project.creative.sceneDirections[sc.id] = { ...(dir || {}), backdrop }; added.push(sc.id); }
            } catch { /* skip this backdrop */ }
          }
          try { result = builtinBuildEpisode(project); result.report = { ...(result.report || {}), builtin: true }; }
          catch {
            for (const sid of added) { if (isObject(project.creative.sceneDirections?.[sid])) delete project.creative.sceneDirections[sid].backdrop; }
            result = builtinBuildEpisode(project); result.report = { ...(result.report || {}), builtin: true };
          }
        }
      } catch { /* conv-art unavailable */ }
      if (!result) { result = builtinBuildEpisode(project); result.report = { ...(result.report || {}), builtin: true }; }
    }
    const epId = project.episodeId || `ce-${String(project.id).replace(/^cp-/, '')}`;
    let episode;
    try { episode = validateNetworkEpisode({ ...result.episode, id: epId }); }
    catch (error) {
      if (typeof sceneMod?.buildEpisode === 'function' && result.report?.fromModule !== false && !result.report?.builtin) {
        // Module produced an invalid episode: fall back to the always-valid built-in builder.
        appendActivity(project, { type: 'progress', stage: 'scenes.construct', status: 'warning', message: 'Scene builder output failed validation; using the built-in builder.' });
        const fallback = builtinBuildEpisode(project);
        episode = validateNetworkEpisode({ ...fallback.episode, id: epId });
        result = fallback;
      } else throw error;
    }
    return { episode, report: result.report || {} };
  }

  async function applyGraphicsFor(project, episode) {
    const sceneMod = await SCENE();
    if (typeof sceneMod?.applyGraphicsAndTransitions === 'function') {
      try {
        const result = await sceneMod.applyGraphicsAndTransitions(clone(episode), project);
        if (isObject(result) && Array.isArray(result.lines)) return validateNetworkEpisode({ ...result, id: episode.id });
      } catch (error) {
        if (isAbortError(error)) throw error;
        appendActivity(project, { type: 'progress', stage: 'graphics', status: 'warning', message: `applyGraphicsAndTransitions fallback: ${String(error.message || error).slice(0, 160)}` });
      }
    }
    return episode;
  }

  async function applySoundFor(project, episode) {
    const sceneMod = await SCENE();
    for (const name of ['applySound', 'planSound']) {
      if (typeof sceneMod?.[name] !== 'function') continue;
      try {
        const result = await sceneMod[name](clone(episode), project);
        if (isObject(result) && Array.isArray(result.lines)) return validateNetworkEpisode({ ...result, id: episode.id });
        if (isObject(result) && Array.isArray(result.soundCues)) return validateNetworkEpisode({ ...episode, soundCues: result.soundCues, id: episode.id });
        if (name === 'applySound') return episode;
      } catch (error) {
        if (isAbortError(error)) throw error;
        appendActivity(project, { type: 'progress', stage: 'sound', status: 'warning', message: `Sound plan fallback: ${String(error.message || error).slice(0, 160)}` });
        return episode;
      }
    }
    return episode;
  }

  async function runQaFor(project, episode) {
    const qaMod = await QA();
    if (typeof qaMod?.runQA === 'function') {
      try {
        const result = await qaMod.runQA(clone(episode), project, {});
        if (isObject(result) && Array.isArray(result.checks)) return { ok: result.ok !== false, checks: result.checks, issues: arr(result.issues), summary: result.summary || {} };
      } catch (error) {
        if (isAbortError(error)) throw error;
        console.warn(`[creative] conv-qa runQA failed; using built-in QA: ${error.message}`);
      }
    }
    return builtinRunQA(episode, project);
  }

  async function repairQaFor(project, episode, qa) {
    const qaMod = await QA();
    if (typeof qaMod?.repairCreative === 'function') {
      try {
        const result = await qaMod.repairCreative(clone(project), clone(episode), qa);
        if (isObject(result) && isObject(result.creative)) return result;
      } catch (error) {
        if (isAbortError(error)) throw error;
        console.warn(`[creative] conv-qa repairCreative failed; using built-in repair: ${error.message}`);
      }
    }
    const episodeClone = clone(episode);
    const repaired = builtinRepairCreative(project, episodeClone, qa);
    const creative = clone(project.creative);
    if (isObject(episodeClone.stage) && isObject(creative.screenplay)) {
      const stageIds = arr(episodeClone.stage.scenes).map(s => s.id);
      stageIds.forEach((sid, i) => {
        const sc = arr(creative.screenplay.scenes)[i];
        if (!sc) return;
        const lines = arr(episodeClone.lines).filter(l => l.sceneId === sid);
        if (lines.length === arr(sc.lines).length) sc.lines = arr(sc.lines).map((l, j) => ({ ...l, duration: lines[j].duration, text: String(lines[j].text || '').slice(0, 240) }));
      });
    }
    return { creative, repairs: repaired.repairs, remaining: [] };
  }

  function buildFrameList(project) {
    const episode = project.episode;
    const frames = [];
    if (!episode) return frames;
    let t = 0;
    episode.lines.forEach((line, idx) => {
      const start = t; t = round1(t + (Number(line.duration) || 0));
      const mid = Math.round((start + (Number(line.duration) || 0) / 2) * 100) / 100;
      frames.push({
        index: idx, t: mid, start: Math.round(start * 100) / 100, end: t, sceneId: line.sceneId ?? null,
        speaker: episode.cast[line.speaker] ?? null, text: line.text ?? '',
        url: `/api/creative/projects/${project.id}/frame.png?t=${mid}`,
      });
    });
    return frames.slice(0, 120);
  }

  async function generateStoryboard(project, { force = false } = {}) {
    const episode = project.episode;
    if (!episode) throw errorWith(409, 'no_episode', 'No episode has been produced yet.');
    const current = project.storyboard || {};
    if (!force && current.file && current.episodeId === project.episodeId && current.revision === (project.episodeRevision ?? null)) {
      const existing = store.artifactPath(project.id, current.file);
      if (fs.existsSync(existing)) return project.storyboard;
    }
    if (!renderer || typeof renderer.storyboard !== 'function') {
      project.storyboard = { file: null, frames: buildFrameList(project), updatedAt: now(), episodeId: project.episodeId, revision: project.episodeRevision ?? null };
      return project.storyboard;
    }
    const png = await renderer.storyboard(episode, creativeStation(), { preset: '720p' });
    const file = store.saveArtifact(project.id, 'storyboard.png', png);
    project.storyboard = { file: path.basename(file), frames: buildFrameList(project), updatedAt: now(), episodeId: project.episodeId, revision: project.episodeRevision ?? null };
    return project.storyboard;
  }

  // ---- renders -------------------------------------------------------------
  function syncRenders(project) {
    if (!renderer || typeof renderer.list !== 'function') return false;
    let jobs;
    try { jobs = renderer.list(); } catch { return false; }
    const byId = new Map(arr(jobs).map(j => [j.id, j]));
    let changed = false;
    for (const r of arr(project.renders)) {
      if (!['queued', 'running'].includes(r.status)) continue;
      const job = byId.get(r.rendererJobId);
      if (!job) continue;
      const prev = r.status;
      if (job.status !== r.status) { r.status = job.status; changed = true; }
      if (Number.isFinite(job.progress) && job.progress !== r.progress) { r.progress = job.progress; changed = true; }
      if (r.status === 'done') {
        r.progress = 1; r.finishedAt = job.updatedAt || now();
        try { r.manifest = (renderer.manifest && renderer.manifest(r.rendererJobId)) || job.manifest || null; } catch { r.manifest = job.manifest || null; }
        r.url = `/api/creative/projects/${project.id}/media/${r.id}`;
        delete r.error;
        if (prev !== 'done') appendActivity(project, { type: 'render', status: 'done', message: `${r.kind === 'preview' ? 'Preview' : r.kind === 'export' ? 'Export' : 'Final render'} ready — ${r.options?.preset || '720p'} · ${r.options?.fps || 12} fps` });
        changed = true;
      } else if (r.status === 'failed' || r.status === 'cancelled') {
        r.finishedAt = job.updatedAt || now();
        if (job.error) r.error = String(job.error).slice(0, 300);
        if (prev !== r.status) appendActivity(project, { type: 'render', status: r.status, message: `Render ${r.status}${r.error ? `: ${r.error}` : ''}` });
        changed = true;
      }
      if (project.preview?.renderId === r.id) {
        const nextPreview = { renderId: r.id, status: r.status, url: r.status === 'done' ? r.url : null };
        if (!deepEqual(project.preview, nextPreview)) { project.preview = nextPreview; changed = true; }
      }
    }
    return changed;
  }

  function queueRender(project, body = {}, { auto = false } = {}) {
    if (!renderer || typeof renderer.submit !== 'function') throw errorWith(503, 'render_unavailable', 'The render queue is not available in this context.');
    const episode = project.episode;
    if (!episode) throw errorWith(409, 'no_episode', 'Produce an episode before rendering.');
    const total = episode.lines.reduce((s, l) => s + (Number(l.duration) || 0), 0);
    const kind = body.kind === undefined ? (auto ? 'preview' : 'final') : body.kind;
    if (!['preview', 'final', 'export'].includes(kind)) throw errorWith(400, 'invalid_render_kind', 'kind must be preview, final or export');
    if (body.preset !== undefined && !['720p', '1080p', 'vertical', 'square'].includes(body.preset)) throw errorWith(400, 'invalid_preset', 'preset must be 720p, 1080p, vertical or square');
    const preset = body.preset ?? '720p';
    if (body.fps !== undefined && ![12, 24, 25, 30].includes(Number(body.fps))) throw errorWith(400, 'invalid_fps', 'fps must be 12, 24, 25 or 30');
    const fps = body.fps === undefined ? 12 : Number(body.fps);
    const parseTime = (value) => {
      if (value === undefined || value === null || value === '') return undefined;
      const n = Number(value); if (!Number.isFinite(n)) throw errorWith(400, 'invalid_range', 'start/end must be numbers'); return n;
    };
    let start = parseTime(body.start); let end = parseTime(body.end);
    if (start === undefined) start = 0;
    if (end === undefined) {
      if (kind === 'preview') {
        const firstSceneId = episode.lines[0]?.sceneId;
        let firstDur = 0;
        for (const line of episode.lines) { if (firstSceneId === undefined || line.sceneId === firstSceneId) firstDur += Number(line.duration) || 0; else break; }
        if (!(firstDur > 0)) firstDur = total;
        end = firstDur <= 15 ? Math.min(total, firstDur) : Math.min(12, total);
      } else end = total;
    }
    end = Math.min(end, total);
    if (!(start >= 0) || !(end > start) || end - start < 0.05) throw errorWith(400, 'invalid_range', `Invalid render range: expected 0 <= start < end <= ${total}s`);
    const creativeAudio = project.creative?.creativeControls || {};
    const options = {
      preset, fps, start, end, audioDefaults: true, voiceEnabled: false,
      ...(body.soundMix !== undefined ? { soundMix: body.soundMix } : {}),
      ...(body.sfxEnabled !== undefined ? { sfxEnabled: body.sfxEnabled === true } : (creativeAudio.sfxEnabled !== undefined ? { sfxEnabled: creativeAudio.sfxEnabled !== false } : {})),
      ...(body.musicEnabled !== undefined ? { musicEnabled: body.musicEnabled === true } : (creativeAudio.musicEnabled !== undefined ? { musicEnabled: creativeAudio.musicEnabled !== false } : {})),
      ...(body.musicVolume !== undefined ? { musicVolume: Number(body.musicVolume) } : {}),
      ...(body.sfxVolume !== undefined ? { sfxVolume: Number(body.sfxVolume) } : {}),
      ...(typeof body.musicMood === 'string' ? { musicMood: body.musicMood } : {}),
      ...(typeof body.genre === 'string' ? { genre: body.genre } : {}),
      ...(body.audioControls && typeof body.audioControls === 'object' ? { audioControls: body.audioControls } : {}),
    };
    let submitted;
    try { submitted = renderer.submit(clone(episode), creativeStation(), options); }
    catch (error) { throw errorWith(400, 'invalid_render', String(error.message || error)); }
    const record = normalizeRender({
      id: makeId('rr'), rendererJobId: submitted.id, kind, status: 'queued', progress: 0, options,
      createdAt: now(), manifest: null, url: null, finishedAt: null,
    });
    project.renders.push(record);
    if (record.kind === 'preview') project.preview = { renderId: record.id, status: 'queued', url: null };
    appendActivity(project, { type: 'render', status: 'queued', message: `${auto ? 'Rendering a short preview' : `Queued ${kind === 'export' ? 'export' : kind} render`} (${preset}, ${fps} fps, ${Math.round((end - start) * 10) / 10}s)…` });
    return record;
  }

  const requirementSources = project => ({
    screenplay: project.creative.screenplay, characters: project.creative.characters, concept: project.creative.concept, visual: project.creative.visual,
  });

  // A second look must leave enough calls and money to finish the episode, and
  // never happens on an economy run.
  function mayReviewAgain(project, ctx, reviewers, roomCost) {
    const budgets = project.provider.budgets || DEFAULT_BUDGETS;
    if (ctx.options?.profile === 'economy' || ctx.options?.swarmProfile === 'economy' || budgets.maxRepairCycles === 0) return false;
    const still = arr(project.creative.screenplay?.scenes).length + 2;
    if ((project.usage?.calls || 0) + reviewers + still > budgets.maxProviderCalls) return false;
    const estimate = roomCost * Math.min(1, reviewers / 7);
    return !(budgets.maxCostUsd > 0) || (Number(project.usage?.costUsd) || 0) + estimate <= budgets.maxCostUsd * 0.7;
  }

  // ---- production pipeline -------------------------------------------------
  async function runProduceJob(ctx) {
    const { project, job } = ctx;
    const resume = !!ctx.options.resume;
    for (const s of project.stages) {
      if (['running', 'cancelled', 'awaiting_input', 'recovered'].includes(s.status)) { s.status = 'pending'; s.error = null; s.finishedAt = null; }
    }
    if (!resume || ctx.options.variation) {
      for (const id of project.checkpoints.enabled) project.checkpoints.state[id] = 'pending';
    }
    if (project.creative.screenplay && !resume) {
      // A fresh brief on a project that already had a draft: start clean, but
      // keep the cast seeds for variations/sequels so concept and outline use
      // the preserved characters rather than inventing new names.
      const seeds = arr(ctx.options?.baseCharacters);
      const hasPrior = arr(project.creative.screenplay.scenes).length
        || arr(project.creative.outline?.scenes).length
        || arr(project.creative.characters).length;
      if (hasPrior) project.creative = normalizeCreative(seeds.length ? { characters: clone(seeds) } : {});
    }
    if (!resume) project.episode = project.episode && ctx.options.variation ? null : project.episode;
    try {
      const settings = await getSettings();
      const swarmWanted = ctx.options.swarm === true || settings.conversationSwarmEnabled === true;
      if (swarmWanted && swarmRuntime && typeof swarmRuntime.startFromConversation === 'function') {
        const swarm = await swarmRuntime.startFromConversation(project.brief.raw, {
          profile: ctx.options.swarmProfile || 'balanced',
          concurrency: ctx.options.concurrency ?? settings.productionSwarmConcurrency,
          conversationId: project.id,
          projectId: project.id,
          wait: false,
        });
        project.creative.swarmProductionId = swarm?.productionId || swarm?.id || null;
        appendActivity(project, { type: 'progress', stage: 'brief.interpret', status: 'running', message: `Production Swarm started (${project.creative.swarmProductionId || 'pending'}); sequential Director path remains available.` });
      }
    } catch (error) {
      appendActivity(project, { type: 'progress', stage: 'brief.interpret', status: 'warning', message: `Production Swarm opt-in skipped: ${String(error.message || error).slice(0, 140)}` });
    }
    project.lastError = null;
    persist(project);

    const variationSeed = hashSeed(`${project.brief.raw}|variation`);

    const runStage = async (id, fn, { reuse = true } = {}) => {
      const st = project.stages.find(s => s.id === id);
      if (!st) throw new Error(`Unknown stage ${id}`);
      if (reuse && ['succeeded', 'skipped'].includes(st.status)) return false;
      assertActive(ctx);
      ctx.job.stage = id; ctx.job.updatedAt = now();
      if (drainSteering(project, ctx, id)) persist(project);
      st.status = 'running'; st.startedAt = now(); st.finishedAt = null; st.error = null; st.attempts = (st.attempts || 0) + 1;
      appendActivity(project, { type: 'stage', stage: id, status: 'running', message: STAGE_START_MESSAGES[id] || `Running ${STAGE_TITLES[id] || id}…` });
      persistCtx(project, ctx);
      try {
        await fn(st);
        assertActive(ctx);
        st.status = 'succeeded'; st.finishedAt = now(); st.error = null;
        persistCtx(project, ctx);
        return true;
      } catch (error) {
        if (isAbortError(error) || ctx.cancelRequested) { st.status = 'cancelled'; st.finishedAt = now(); st.error = 'Cancelled'; throw cancelled(); }
        st.status = 'failed'; st.finishedAt = now(); st.error = String(error?.message || error).slice(0, 600);
        throw error;
      }
    };

    const runStageWithRetries = async (id, fn, opts = {}) => {
      const st = project.stages.find(s => s.id === id);
      const maxAttempts = Math.max(1, project.provider.budgets?.maxStageAttempts || 1);
      let lastError;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        if (attempt > 0) { await new Promise(r => setTimeout(r, 80 * attempt)); assertActive(ctx); st.status = 'pending'; st.note = `Retry ${attempt + 1} of ${maxAttempts}`; }
        try { return await runStage(id, fn, { ...opts, reuse: attempt === 0 ? (opts.reuse ?? true) : false }); }
        catch (error) {
          lastError = error;
          const fatal = ['provider_not_configured', 'provider_unavailable', 'budget_exhausted', 'script_review_failed', 'qa_failed'];
          if (error?.code === 'invalid_output' && id !== 'scenes.direction') fatal.push('invalid_output');
          if (isAbortError(error) || ctx.cancelRequested || error?.retryable === false || fatal.includes(error?.code)) throw error;
          if (attempt + 1 >= maxAttempts) throw error;
          appendActivity(project, { type: 'progress', stage: id, status: 'retrying', message: `${STAGE_TITLES[id] || id} hit an error, retrying (${attempt + 2}/${maxAttempts}): ${String(error?.message || error).slice(0, 140)}` });
          persist(project);
        }
      }
      throw lastError;
    };

    // 1. brief.interpret
    await runStageWithRetries('brief.interpret', async () => {
      const hints = parseBriefHints(project.brief.raw, {});
      const resp = await callCreative(project, ctx, 'brief.interpret', 'brief.interpret', { brief: project.brief.raw, hints, mode: project.mode }, { validate: v => { if (!isObject(v)) throw new Error('Expected an object'); return true; } });
      const value = isObject(resp.value) ? resp.value : {};
      const merged = normalizeStructured({ ...hints, ...value, durationSeconds: hints.durationSeconds, sceneCount: hints.sceneCount, castCount: hints.castCount, editorialMode: 'fiction' }, project.brief.raw);
      project.brief.structured = merged;
      project.creative.brief = clone(value);
      const creativeIntent = extractCreativeIntent(project.brief.raw, { durationSeconds: merged.durationSeconds });
      project.creative.creativeIntent = creativeIntent;
      project.creative.requirementReport = preflightRequirements(creativeIntent, {});
      appendActivity(project, { type: 'artifact', stage: 'brief.interpret', status: 'done', message: `Brief: ${merged.genre} · ${merged.tone} · ${formatDuration(merged.durationSeconds)} · ${merged.sceneCount} scene${merged.sceneCount === 1 ? '' : 's'} · ${merged.castCount} character${merged.castCount === 1 ? '' : 's'}` });
    });

    // 2. concept
    await runStageWithRetries('concept', async () => {
      const resp = await callCreative(project, ctx, 'concept', 'concept', { brief: project.brief.raw, structured: project.brief.structured, mode: project.mode, variationSeed, characters: arr(project.creative.characters) }, { validate: v => { const c = unwrap(v, ['concept']); if (!isObject(c) || !(c.title || c.logline || c.premise)) throw new Error('Concept needs a title, logline or premise'); return true; } });
      const raw = unwrap(resp.value, ['concept']);
      const fallback = builtinMockTask('concept', { characters: arr(project.creative.characters) }, project);
      const c = isObject(raw) ? raw : {};
      const concept = {
        title: str(c.title, 100) || fallback.title,
        logline: str(c.logline, 300) || fallback.logline,
        premise: str(c.premise, 1200) || fallback.premise,
        genre: str(c.genre, 60) || project.brief.structured.genre,
        tone: str(c.tone, 60) || project.brief.structured.tone,
        themes: uniqueStrings(arr(c.themes).length ? c.themes : fallback.themes, 8),
        setting: str(c.setting, 120) || fallback.setting,
        conflict: str(c.conflict, 300) || fallback.conflict,
        resolution: str(c.resolution, 300) || fallback.resolution,
        tagline: str(c.tagline, 200) || fallback.tagline,
      };
      project.creative.concept = concept;
      if (!project.title || project.title === 'Untitled episode') project.title = concept.title.slice(0, 120);
      appendActivity(project, { type: 'artifact', stage: 'concept', status: 'done', message: `Premise: “${concept.title}” — ${concept.logline.slice(0, 140)}` });
    });
    await maybeCheckpoint(project, ctx, 'concept');

    // 3. cast
    await runStageWithRetries('cast', async () => {
      const count = project.brief.structured.castCount;
      const input = { brief: project.brief.raw, structured: project.brief.structured, concept: project.creative.concept, count };
      if (ctx.options.variation && arr(ctx.options.baseCharacters).length) {
        input.existingCharacters = ctx.options.baseCharacters; input.keepExisting = true;
      }
      const resp = await callCreative(project, ctx, 'cast', 'cast', input, { validate: v => { const list = Array.isArray(v) ? v : (isObject(v) ? (v.characters ?? v.cast) : null); if (!Array.isArray(list) || !list.length) throw new Error('Expected a non-empty characters array'); return true; } });
      const rawCast = unwrap(resp.value, ['characters', 'cast']);
      const castLen = Array.isArray(rawCast) ? rawCast.filter(isObject).length : 0;
      let characters = normalizeCharactersValue(resp.value, project, clamp(Math.max(count, castLen), 1, MAX_CAST));
      const baseCharacters = arr(input.existingCharacters);
      if (baseCharacters.length && (input.keepExisting || ctx.options.variation)) {
        // Sequels and variations keep the exact same cast identities, rigs and looks;
        // only their roles/fresh story situations may change.
        const freshByName = new Map(characters.map(c => [String(c.name || '').toLowerCase(), c]));
        const reused = baseCharacters.map((raw, i) => {
          const fb = freshByName.get(String(raw.name || '').toLowerCase()) || characters[i] || {};
          const out = {
            id: str(raw.id, 48) || fb.id || `char-${i + 1}`,
            name: str(raw.name, 44) || fb.name || `Character ${i + 1}`,
            role: str(raw.role, 40) || fb.role || 'cast',
            description: str(raw.description, 400) || fb.description || '',
            personality: str(raw.personality, 300) || fb.personality || '',
            appearance: str(raw.appearance, 300) || fb.appearance || '',
            emotion: CAST_EMOTIONS.includes(raw.emotion) ? raw.emotion : (CAST_EMOTIONS.includes(fb.emotion) ? fb.emotion : 'neutral'),
          };
          if (isObject(raw.rig)) out.rig = clone(raw.rig);
          else if (isObject(fb.rig)) out.rig = clone(fb.rig);
          for (const key of ['actorId', 'card', 'appearanceNotes', 'characterId']) if (raw[key] !== undefined) out[key] = clone(raw[key]);
          return out;
        }).filter(c => c.name);
        if (reused.length) characters = reused;
      }
      const castMod = await CAST();
      if (typeof castMod?.resolveCast === 'function') {
        try {
          let catalog = null;
          if (deps.assets && typeof deps.assets.catalogWithAvailability === 'function') catalog = await deps.assets.catalogWithAvailability();
          const allowCustomLooks = (await getSettings())?.allowCustomLooks === true;
          const resolved = await castMod.resolveCast(characters, { catalog, allowCustomLooks, existingCharacters: input.existingCharacters || [], seed: variationSeed });
          if (Array.isArray(resolved) && resolved.length) characters = characters.map((c, i) => ({ ...c, ...(isObject(resolved[i]) ? resolved[i] : {}) }));
          characters = assignDistinctLooks(characters, { catalog, seed: variationSeed });
        } catch (error) {
          if (isAbortError(error)) throw error;
          appendActivity(project, { type: 'progress', stage: 'cast', status: 'warning', message: `Cast rig resolution fallback: ${String(error.message || error).slice(0, 140)}` });
        }
      }
      project.creative.characters = characters;
      ensureCreativeContracts(project);
      appendActivity(project, { type: 'artifact', stage: 'cast', status: 'done', message: `Created ${characters.length} character${characters.length === 1 ? '' : 's'}: ${characters.map(c => `${c.name} (${c.role})`).join(', ')}` });
    });
    await maybeCheckpoint(project, ctx, 'characters');

    // 4. visual
    await runStageWithRetries('visual', async () => {
      const resp = await callCreative(project, ctx, 'visual', 'visual', { brief: project.brief.raw, structured: project.brief.structured, concept: project.creative.concept, artDirection: project.brief.structured.artDirection }, { validate: v => { if (!isObject(v)) throw new Error('Expected a visual style object'); return true; } });
      const raw = isObject(resp.value) ? resp.value : {};
      const fb = builtinMockTask('visual', {}, project);
      project.creative.visual = {
        palette: uniqueStrings(arr(raw.palette).length ? raw.palette : fb.palette, 6).map(s => /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#56efdb').slice(0, 4),
        style: str(raw.style, 80) || fb.style, lighting: ['day', 'dusk', 'night'].includes(raw.lighting) ? raw.lighting : fb.lighting,
        era: str(raw.era, 60) || fb.era, mood: str(raw.mood, 60) || fb.mood, notes: str(raw.notes || project.brief.structured.artDirection, 300),
      };
      if (!project.creative.visual.palette.length) project.creative.visual.palette = fb.palette;
      appendActivity(project, { type: 'artifact', stage: 'visual', status: 'done', message: `Look: ${project.creative.visual.style} · ${project.creative.visual.lighting} · ${project.creative.visual.palette.join(' ')}` });
    });
    await maybeCheckpoint(project, ctx, 'visual_direction');

    // 5. outline
    await runStageWithRetries('outline', async () => {
      const bs = project.brief.structured;
      const resp = await callCreative(project, ctx, 'outline', 'outline', { brief: project.brief.raw, structured: bs, concept: project.creative.concept, characters: project.creative.characters, count: bs.sceneCount, visual: project.creative.visual }, { validate: v => { const list = Array.isArray(v) ? v : (Array.isArray(v?.scenes) ? v.scenes : (Array.isArray(v?.outline?.scenes) ? v.outline.scenes : null)); if (!list || !list.length) throw new Error('Outline needs a non-empty scenes array'); return true; } });
      const scenes = normalizeOutlineValue(resp.value, project, bs.sceneCount);
      const rawInner = unwrap(resp.value, ['outline']);
      project.creative.outline = { ...(isObject(rawInner) ? rawInner : {}), scenes };
      ensureCreativeContracts(project);
      appendActivity(project, { type: 'artifact', stage: 'outline', status: 'done', message: `Outlined ${scenes.length} scene${scenes.length === 1 ? '' : 's'}: ${scenes.map(s => s.title).slice(0, 4).join(', ')}` });
    });

    // 6. screenplay.write (per-scene durable)
    await runStageWithRetries('screenplay.write', async () => {
      const outline = arr(project.creative.outline?.scenes);
      const bs = project.brief.structured;
      const targets = sceneTargets(bs.durationSeconds, outline.length);
      const scenes = [];
      const existing = arr(project.creative.screenplay?.scenes);
      for (let i = 0; i < outline.length; i++) {
        assertActive(ctx);
        if (drainSteering(project, ctx, 'screenplay.write')) persist(project);
        const outlineScene = outline[i];
        const prev = existing[i];
        const prevValid = prev && prev.id === outlineScene.id && arr(prev.lines).length
          && arr(prev.lines).every(l => isObject(l) && Number.isFinite(l.duration) && l.duration >= 1 && l.duration <= 30 && (l.silent === true || (typeof l.text === 'string' && l.text.length)))
          && arr(prev.lines).every(l => l.silent === true || resolveCharacterId(l.speaker, project.creative.characters));
        if (prevValid) { scenes.push(prev); continue; }
        appendActivity(project, { type: 'progress', stage: 'screenplay.write', status: 'running', message: `Writing scene ${i + 1} of ${outline.length}: ${outlineScene.title}` });
        ensureCreativeContracts(project);
        const writeContext = sceneWriteContext(project, { sceneIndex: i, outline, writtenScenes: scenes });
        const resp = await callCreative(project, ctx, 'screenplay.write', 'scene.write', {
          ...sceneWriteInput(project, writeContext, { sceneIndex: i, outline, targetSeconds: targets[i] }),
        }, { validate: v => { const sc = unwrap(v, ['scene']); const lines = Array.isArray(sc?.lines) ? sc.lines : (Array.isArray(v?.lines) ? v.lines : null); if (!lines) throw new Error(`Scene ${i + 1} output needs a lines array`); return true; } });
        const scene = normalizeWrittenScene(resp.value, outlineScene, project, targets[i], { sceneIndex: i, sceneCount: outline.length, allowFixture: project.provider?.kind === 'mock' });
        scenes.push(scene);
        project.creative.screenplay = { scenes: [...scenes] };
        persistCtx(project, ctx);
      }
      project.creative.screenplay = { scenes };
      const qualityIssues = detectWritingQualityIssues({ scenes, characters: project.creative.characters, concept: project.creative.concept });
      const polished = polishScreenplay({ scenes, characters: project.creative.characters, concept: project.creative.concept, issues: qualityIssues });
      if (Array.isArray(polished?.scenes) && polished.scenes.length) project.creative.screenplay = { scenes: polished.scenes };
      project.creative.writingQuality = { issues: qualityIssues.slice(0, 30), repairs: arr(polished?.repairs).slice(0, 20) };
      const total = scenes.reduce((s, sc) => s + arr(sc.lines).reduce((a, l) => a + l.duration, 0), 0);
      appendActivity(project, { type: 'artifact', stage: 'screenplay.write', status: 'done', message: `Wrote ${scenes.length} scene${scenes.length === 1 ? '' : 's'}, ${scenes.reduce((s, sc) => s + arr(sc.lines).length, 0)} lines, ${formatDuration(total)}` });
    });

    // 7. script.review + bounded repair loop
    await runStageWithRetries('script.review', async () => {
      const writing = await WRITING();
      const reviewFn = typeof writing?.reviewScreenplay === 'function' ? args => writing.reviewScreenplay(args) : args => builtinReviewScreenplay(args);
      const repairFn = typeof writing?.repairScreenplay === 'function' ? args => writing.repairScreenplay(args) : args => builtinRepairScreenplay(args);
      const bs = project.brief.structured;
      const silentEpisode = isSilentBrief(project.brief.raw, bs, project.creative.concept);
      const argsFor = () => ({
        scenes: project.creative.screenplay.scenes, characters: project.creative.characters, targetDuration: bs.durationSeconds,
        concept: project.creative.concept, outline: project.creative.outline, brief: project.brief.raw,
        allowSilentEpisode: silentEpisode, preserveAuthored: project.provider?.kind !== 'mock', nonDestructive: project.provider?.kind !== 'mock',
      });
      let review = safeCallSync(reviewFn, argsFor()) || builtinReviewScreenplay(argsFor());
      if (!Array.isArray(review.issues)) review.issues = [];
      const cycles = Math.max(0, project.provider.budgets?.maxRepairCycles ?? 2);
      let repairs = 0;
      while (review.verdict === 'revise' && repairs < cycles) {
        assertActive(ctx);
        const blocking = review.issues.filter(i => i.severity !== 'warning');
        if (!blocking.length) break;
        const repaired = safeCallSync(repairFn, { ...argsFor(), issues: review.issues, brief: project.brief.raw, project, allowSilentEpisode: silentEpisode, preserveAuthored: project.provider?.kind !== 'mock' }) || builtinRepairScreenplay({ ...argsFor(), issues: review.issues, brief: project.brief.raw, project, allowSilentEpisode: silentEpisode });
        if (Array.isArray(repaired?.scenes) && repaired.scenes.length) {
          const outline = arr(project.creative.outline?.scenes);
          const targets = sceneTargets(bs.durationSeconds, outline.length);
          project.creative.screenplay = { scenes: repaired.scenes.map((sc, i) => normalizeWrittenScene({ scene: sc }, outline[i] || { id: sc.id || `s${i + 1}`, title: sc.title || `Scene ${i + 1}`, location: sc.location, lighting: sc.lighting, cast: sc.cast || [], summary: sc.summary || '' }, project, targets[i] ?? 4, { sceneIndex: i, sceneCount: outline.length, allowFixture: project.provider?.kind === 'mock' })) };
        }
        repairs++;
        review = safeCallSync(reviewFn, argsFor()) || builtinReviewScreenplay(argsFor());
        if (!Array.isArray(review.issues)) review.issues = [];
        const blockerCodes = review.issues.filter(i => i.severity !== 'warning').map(i => i.code).slice(0, 3);
        appendActivity(project, { type: 'progress', stage: 'script.review', status: 'repair', message: `Script revision pass ${repairs}: ${review.verdict === 'accept' ? 'ready' : (blockerCodes.join(', ') || 'rechecking')}` });
        persistCtx(project, ctx);
      }
      const checkBrief = scenes => preflightRequirements(project.creative.creativeIntent || project.brief.raw, { ...requirementSources(project), screenplay: { scenes } });
      const briefReport = checkBrief(project.creative.screenplay.scenes);
      let askedHeadWriter = [];
      if (project.provider?.kind !== 'mock') {
        const provider = meteredProvider(project, ctx, 'script.review', await ensureProvider(project, ctx));
        const beforeScenes = clone(project.creative.screenplay.scenes);
        const spentBefore = Number(project.usage?.costUsd) || 0;
        const reviewDraft = (scenes, roles) => runWritersRoomReview({
          screenplay: { title: project.creative.concept?.title, scenes, characters: project.creative.characters },
          ...(roles ? { roles } : {}),
          bible: { brief: project.brief.raw, genre: project.creative.concept?.genre, tone: project.creative.concept?.tone, characters: project.creative.characters, targetDurationSeconds: bs.durationSeconds, protectedDialogue: arr(project.creative.protected?.dialogue) },
          provider, mode: 'live', providerMode: 'live', signal: ctx.signal,
        });
        const room = await reviewDraft(project.creative.screenplay.scenes);
        const roomCost = (Number(project.usage?.costUsd) || 0) - spentBefore;
        if (room.liveFailure || room.status === 'failed') {
          throw errorWith(502, 'writers_room_failed', room.error || 'Live writers room review failed.', { retryable: true });
        }
        // What the brief asked for is settled in the same rewrite as the room's notes.
        const missing = requirementFindings(briefReport, { scenes: project.creative.screenplay.scenes });
        askedHeadWriter = missing.map(f => f.findingId.replace(/^brief-/, ''));
        const roomNotes = blockingFindings(room.findings);
        const blocking = [...roomNotes, ...missing];
        let reReview = null;
        if (missing.length) appendActivity(project, { type: 'progress', stage: 'script.review', status: 'repair', message: `Not in the script yet, sent to the head writer: ${briefReport.requirements.filter(q => askedHeadWriter.includes(q.id)).map(q => q.text).join('; ').slice(0, 240)}` });
        if (blocking.length) {
          // The approved draft is always a valid fallback: a bad revision is dropped,
          // never allowed to end a production that already has a usable script.
          let revised = null, dropped = '';
          try {
            revised = await integrateRevisions({
              screenplay: { title: project.creative.concept?.title, scenes: project.creative.screenplay.scenes },
              findings: blocking, acceptedFindings: blocking, provider, mode: 'live', providerMode: 'live',
              bible: { protectedDialogue: arr(project.creative.protected?.dialogue) }, signal: ctx.signal,
            });
            if (revised?.verification?.ok === false) dropped = arr(revised.verification.regressions).join('; ') || 'verification failed';
          } catch (error) {
            if (isAbortError(error) || ctx.cancelRequested || error?.code === 'budget_exhausted') throw error;
            dropped = String(error?.message || error);
          }
          if (revised?.revised && Array.isArray(revised.screenplay?.scenes)) {
            const outline = arr(project.creative.outline?.scenes);
            const targets = sceneTargets(bs.durationSeconds, outline.length);
            const candidate = { scenes: revised.screenplay.scenes.map((sc, i) => normalizeWrittenScene({ scene: sc }, outline.find(o => o.id === sc.id) || sc, project, targets[i] ?? 4, { sceneIndex: i, sceneCount: outline.length })) };
            const errorsIn = scenes => arr((safeCallSync(reviewFn, { ...argsFor(), scenes }) || {}).issues).filter(i => i.severity !== 'warning' && i.code !== 'duration_mismatch').length;
            if (errorsIn(candidate.scenes) > errorsIn(project.creative.screenplay.scenes)) dropped = 'the revision introduced new script errors';
            else if (checkBrief(candidate.scenes).lost.length > briefReport.lost.length) dropped = 'the revision lost something the brief asked for';
            else project.creative.screenplay = candidate;
          }
          // One second look, by the reviewers whose notes were acted on. The
          // draft they rate better is the one that goes on.
          const roles = dropped ? [] : reviewersToRepeat(roomNotes, revised?.verification?.repaired);
          if (roles.length && mayReviewAgain(project, ctx, roles.length, roomCost)) {
            const again = await reviewDraft(project.creative.screenplay.scenes, roles);
            assertActive(ctx);
            if (again.liveFailure || again.status === 'failed') {
              appendActivity(project, { type: 'progress', stage: 'script.review', status: 'warning', message: `The second look did not finish, so the rewrite was kept unreviewed: ${String(again.error || '').slice(0, 120)}` });
            } else {
              const verdict = compareReviews(arr(room.findings).filter(f => roles.includes(f.reviewerRole)), again.findings);
              reReview = { roles, before: verdict.before, after: verdict.after, kept: verdict.keepRevision ? 'revision' : 'original', findings: arr(again.findings).slice(0, 30) };
              if (!verdict.keepRevision) { project.creative.screenplay = { scenes: beforeScenes }; dropped = 'reviewers found more serious problems in the rewrite'; }
            }
          }
          appendActivity(project, { type: 'progress', stage: 'script.review', status: dropped ? 'warning' : 'repair', message: dropped ? `Kept the original draft: ${dropped.slice(0, 160)}` : `Head writer addressed ${blocking.length} note${blocking.length === 1 ? '' : 's'}${reReview ? ` and ${reReview.roles.length} reviewer${reReview.roles.length === 1 ? '' : 's'} checked the result` : ''}` });
        }
        if (!protectedDialogueIntact(beforeScenes, project.creative.screenplay.scenes) && arr(project.creative.protected?.dialogue).length) {
          throw errorWith(422, 'protected_dialogue_regressed', 'Revision changed protected dialogue.', { retryable: false });
        }
        const postRoomReview = safeCallSync(reviewFn, argsFor()) || builtinReviewScreenplay(argsFor());
        if (Array.isArray(postRoomReview?.issues) && postRoomReview.issues.some(issue => issue.code === 'duration_mismatch')) {
          const retimed = safeCallSync(repairFn, { ...argsFor(), issues: postRoomReview.issues, brief: project.brief.raw, project, allowSilentEpisode: silentEpisode, preserveAuthored: project.provider?.kind !== 'mock' }) || builtinRepairScreenplay({ ...argsFor(), issues: postRoomReview.issues, brief: project.brief.raw, project, allowSilentEpisode: silentEpisode });
          if (Array.isArray(retimed?.scenes) && retimed.scenes.length) {
            project.creative.screenplay = { scenes: retimed.scenes };
          }
        }
        project.creative.writersRoom = { status: room.status, findings: arr(room.findings).slice(0, 30), ...(reReview ? { reReview } : {}) };
      }
      if (project.creative.creativeIntent) {
        const settled = checkBrief(project.creative.screenplay.scenes);
        project.creative.requirementReport = { ...settled, ...(askedHeadWriter.length ? { askedHeadWriter } : {}) };
        if (settled.lost.length) appendActivity(project, { type: 'progress', stage: 'script.review', status: 'warning', message: `${askedHeadWriter.length ? 'Still missing after the rewrite' : 'The script does not include'}: ${settled.requirements.filter(q => settled.lost.includes(q.id)).map(q => q.text).join('; ').slice(0, 240)}` });
      }
      const dialogueQuality = dialogueQualityReport(project);
      const runtimeFit = runtimeFitReport(project);
      project.creative.dialogueQuality = dialogueQuality;
      project.creative.runtimeFit = runtimeFit;
      review = safeCallSync(reviewFn, argsFor()) || builtinReviewScreenplay(argsFor());
      if (!Array.isArray(review.issues)) review.issues = [];
      project.creative.review = { verdict: review.verdict, issues: review.issues.slice(0, 30), stats: review.stats || builtinScreenplayStats(project.creative.screenplay.scenes), repairs, dialogueQuality, runtimeFit };
      project.creative.qa = { ...(project.creative.qa || {}), script: project.creative.review };
      const blockers = review.issues.filter(i => i.severity !== 'warning');
      if (review.verdict === 'revise' && blockers.length) {
        throw errorWith(422, 'script_review_failed', `Script review still found: ${[...new Set(blockers.map(i => i.message || i.code))].slice(0, 3).join('; ').replace(/\.$/, '')}.`, { retryable: false });
      }
      const stats = project.creative.review.stats || {};
      appendActivity(project, { type: 'artifact', stage: 'script.review', status: 'done', message: `Script review passed — ${formatDuration(stats.durationSeconds || 0)}, ${stats.lines || 0} lines${repairs ? `, ${repairs} repair pass${repairs === 1 ? '' : 'es'}` : ''}` });
    });
    await maybeCheckpoint(project, ctx, 'screenplay');

    // 8. breakdown
    await runStageWithRetries('breakdown', async () => {
      const needs = [];
      for (const sc of arr(project.creative.screenplay.scenes)) {
        const setting = mapLocation(sc.location, `${sc.setting || ''} ${sc.description || ''} ${sc.summary || ''} ${sc.title || ''} ${project.brief?.raw || ''}`, sc.location || 'apartment');
        needs.push({ kind: 'scene', sceneId: sc.id, description: `${setting} ${sc.setting || sc.description || sc.location || ''}`.trim() + ` (${sc.lighting || 'day'})`, spec: { location: setting, lighting: sc.lighting, setting: sc.setting || sc.description || setting } });
        const seen = new Set();
        const propNouns = `${arr(sc.lines).map(line => `${line.prop || ''} ${line.action || ''} ${line.text || ''}`).join(' ')} ${arr(project.creative.sceneDirections?.[sc.id]?.props).map(p => `${p.label || ''} ${p.kind || ''}`).join(' ')}`;
        for (const noun of propNouns.match(/\b(drip coffee maker|coffee maker|espresso machine|coffee machine|coffee mug|dinner plate|apple pie|toolbox|mug|cup|plate|pie|kettle)\b/gi) || []) {
          const key = noun.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          needs.push({ kind: 'prop', sceneId: sc.id, description: `${noun} for ${setting}`, spec: { kind: /mug|cup/.test(key) ? 'cup' : /plate|pie/.test(key) ? 'plate' : 'vector', label: noun } });
        }
        for (const line of arr(sc.lines)) {
          if (typeof line.prop === 'string' && PROP_KIND_SET.has(line.prop) && line.prop !== 'vector' && !seen.has(line.prop)) {
            seen.add(line.prop); needs.push({ kind: 'prop', sceneId: sc.id, description: `${line.prop} for scene ${sc.id}`, spec: { kind: line.prop } });
          }
        }
        for (const p of arr(project.creative.sceneDirections?.[sc.id]?.props)) {
          if (isObject(p) && PROP_KIND_SET.has(p.kind) && p.kind !== 'vector' && !seen.has(p.kind)) {
            seen.add(p.kind); needs.push({ kind: 'prop', sceneId: sc.id, description: `${str(p.label, 40) || p.kind} for scene ${sc.id}`, spec: { kind: p.kind } });
          }
        }
      }
      project.creative.needs = needs.slice(0, 24);
      appendActivity(project, { type: 'artifact', stage: 'breakdown', status: 'done', message: `Identified ${project.creative.needs.length} scene/prop need${project.creative.needs.length === 1 ? '' : 's'}` });
    });

    // 9. resources.resolve
    await runStageWithRetries('resources.resolve', async () => {
      const resMod = await RESOURCES();
      const needs = arr(project.creative.needs).slice(0, 24);
      if (typeof resMod?.resolveResources === 'function' && deps.library && deps.forge && needs.length) {
        let result;
        try {
          result = await resMod.resolveResources({ project: clone(project), needs, library: deps.library, forge: deps.forge, assets: deps.assets, env });
        } catch (error) {
          if (isAbortError(error)) throw error;
          result = { items: [], applied: false, created: false, reused: false, failed: [], warnings: [`Resource resolution failed (${String(error.message || error).slice(0, 120)}); using procedural fallbacks`], queries: [] };
        }
        project.creative.resources = { ...(isObject(result) ? result : {}), resolved: true };
        const items = arr(result?.items);
        const reused = Number(result?.reused) || items.filter(i => i?.reused).length;
        appendActivity(project, { type: 'artifact', stage: 'resources.resolve', status: 'done', message: items.length ? `Found/reused ${items.length} resource${items.length === 1 ? '' : 's'}${reused ? ` (${reused} reused)` : ''}` : 'No reusable resources matched; procedural art will be used' });
        for (const w of arr(result?.warnings).slice(0, 4)) appendActivity(project, { type: 'progress', stage: 'resources.resolve', status: 'warning', message: String(w).slice(0, 200) });
      } else {
        project.creative.resources = {
          items: [], applied: false, created: false, reused: false, failed: [], queries: [], resolved: true,
          warnings: [typeof resMod?.resolveResources === 'function' ? 'Resource services are unavailable in this context; using procedural fallbacks' : 'Resource resolver module unavailable; using procedural fallbacks'],
        };
        appendActivity(project, { type: 'artifact', stage: 'resources.resolve', status: 'done', message: 'Using procedural built-in art and props' });
      }
    });

    // 10. resources.create
    await runStageWithRetries('resources.create', async () => {
      const resources = isObject(project.creative.resources) ? project.creative.resources : {};
      const created = Number(resources.created) || 0; const failed = arr(resources.failed).length;
      appendActivity(project, { type: 'artifact', stage: 'resources.create', status: 'done', message: created ? `Created ${created} new asset${created === 1 ? '' : 's'}${failed ? `, ${failed} fell back to procedural` : ''}` : 'No new assets needed; ready to stage' });
    });

    // 11. scenes.direction (per scene, durable)
    await runStageWithRetries('scenes.direction', async () => {
      const ids = new Set(arr(project.creative.screenplay.scenes).map(s => s.id));
      for (const key of Object.keys(project.creative.sceneDirections || {})) if (!ids.has(key)) delete project.creative.sceneDirections[key];
      await ensureSceneDirections(project, ctx, null);
      const count = ids.size;
      appendActivity(project, { type: 'artifact', stage: 'scenes.direction', status: 'done', message: `Staged ${count} scene${count === 1 ? '' : 's'} with placements, props and sound events` });
    });

    // 12. scenes.construct
    await runStageWithRetries('scenes.construct', async () => {
      const { episode, report } = await buildEpisodeFor(project, ctx);
      project.episode = episode; project.episodeId = episode.id;
      const total = episode.lines.reduce((s, l) => s + l.duration, 0);
      appendActivity(project, { type: 'artifact', stage: 'scenes.construct', status: 'done', message: `Built episode: ${arr(episode.stage?.scenes).length || 1} scene${(arr(episode.stage?.scenes).length || 1) === 1 ? '' : 's'}, ${episode.lines.length} lines, ${formatDuration(total)} · ${episode.cast.join(', ')}` });
      for (const w of arr(report?.warnings).slice(0, 4)) appendActivity(project, { type: 'progress', stage: 'scenes.construct', status: 'warning', message: String(w).slice(0, 200) });
    });

    // 13. graphics
    await runStageWithRetries('graphics', async () => {
      if (!project.episode) throw errorWith(409, 'no_episode', 'No episode to decorate.');
      project.episode = await applyGraphicsFor(project, project.episode);
      const cues = arr(project.episode.cues);
      const planned = isObject(project.creative.graphics) ? project.creative.graphics : {};
      // Keep what the user or an author set; the count must not replace a cue list.
      project.creative.graphics = { ...planned, ...(Array.isArray(planned.cues) ? { cueCount: cues.length } : { cues: cues.length }), transitions: arr(project.episode.transitions).length };
      appendActivity(project, { type: 'artifact', stage: 'graphics', status: 'done', message: `Added ${cues.length} graphics cue${cues.length === 1 ? '' : 's'} and ${arr(project.episode.transitions).length} transition${arr(project.episode.transitions).length === 1 ? '' : 's'}` });
    });

    // 14. sound
    await runStageWithRetries('sound', async () => {
      if (!project.episode) throw errorWith(409, 'no_episode', 'No episode to sound.');
      project.episode = await applySoundFor(project, project.episode);
      const cues = arr(project.episode.soundCues);
      project.creative.sound = { ...(isObject(project.creative.sound) ? project.creative.sound : {}), cues: cues.length, voice: 'disabled' };
      appendActivity(project, { type: 'artifact', stage: 'sound', status: 'done', message: cues.length ? `Planned ${cues.length} non-speech sound cue${cues.length === 1 ? '' : 's'} (voice disabled)` : 'Episode renders silent (voice disabled)' });
    });

    // 15. storyboard.preview
    await runStageWithRetries('storyboard.preview', async () => {
      if (!project.episode) throw errorWith(409, 'no_episode', 'No episode to storyboard.');
      try { await generateStoryboard(project, { force: true }); }
      catch (error) {
        if (isAbortError(error)) throw error;
        project.storyboard = { file: null, frames: buildFrameList(project), updatedAt: now(), episodeId: project.episodeId, revision: project.episodeRevision ?? null };
        appendActivity(project, { type: 'progress', stage: 'storyboard.preview', status: 'warning', message: `Storyboard image unavailable (${String(error.message || error).slice(0, 140)}); frames are listed` });
      }
      const frames = arr(project.storyboard.frames);
      appendActivity(project, { type: 'artifact', stage: 'storyboard.preview', status: 'done', message: `Storyboard ready: ${frames.length} frame${frames.length === 1 ? '' : 's'}` });
    });
    await maybeCheckpoint(project, ctx, 'storyboard');

    // 16. qa.review + 17. qa.repair
    let qaResult = null;
    await runStageWithRetries('qa.review', async () => {
      qaResult = await runQaFor(project, project.episode);
      try {
        const settings = await getSettings();
        const visionConfig = resolveVisionConfig({
            project,
            settings,
            visionConfig: project.creative?.vision || project.vision || settings?.vision || {},
          });
        const catalog = await getCatalog(settings);
        const visionInspector = deps.visionInspector || (
          visionConfig.mode !== 'disabled'
            ? createLiveVisionInspector({
              catalog, settings, env, fetcher: deps.fetcher, sessionId: project.id, visionConfig,
            })
            : null
        );
        const visual = await inspectEpisodeVisuals({
          episode: project.episode,
          project,
          settings,
          visionConfig,
          visionInspector,
          visionEvidence: arr(project.creative?.visionEvidence),
          renderFrames: renderer && typeof renderer.frame === 'function'
            ? async (episode) => {
              const frames = [];
              // Half the budget for the first look, the rest for re-inspecting repairs.
              for (const { t, sceneId } of inspectionTimes(episode, Math.max(1, Math.floor(visionConfig.maxInspectionsPerEpisode / 2)))) {
                const png = await renderer.frame(episode, creativeStation(), t, { preset: '720p' });
                const bytes = Buffer.isBuffer(png) ? png : Buffer.from(png);
                frames.push({ bytes, image: bytes, t, sceneId });
              }
              return frames;
            }
            : null,
        });
        qaResult = {
          ...qaResult,
          visual,
          visionModelUsed: visual.visionModelUsed === true,
          reviewKind: visual.visionModelUsed === true ? visual.reviewKind : 'geometry-only',
          status: visual.visionModelUsed === true ? visual.status : 'geometry_only_reviewed',
        };
        if (visual.episode && Array.isArray(visual.appliedRepairs) && visual.appliedRepairs.length) {
          project.episode = visual.episode;
        }
        project.creative.visionFindings = [{
          findingId: 'qa-visual',
          status: visual.visionModelUsed === true ? (visual.status || 'multimodal_verified') : 'geometry_only_reviewed',
          summary: visual.visionModelUsed === true
            ? 'Multimodal visual inspection completed with verified image evidence.'
            : 'Geometry and continuity checks completed. Image model not used.',
          publicReason: visual.visionModelUsed === true
            ? 'Verified vision evidence inspected rendered frames.'
            : 'Awaiting multimodal image review.',
          evidence: {
            visionModelUsed: visual.visionModelUsed === true,
            imageInspected: visual.visionModelUsed === true,
            geometryReviewed: true,
            multimodalVerified: visual.visionModelUsed === true,
          },
        }];
        project.creative.vision = resolveVisionConfig({ project, settings });
      } catch (error) {
        if (isAbortError(error)) throw error;
        appendActivity(project, { type: 'progress', stage: 'qa.review', status: 'warning', message: `Visual review skipped: ${String(error?.message || error).slice(0, 160)}` });
      }
      // Report what the finished episode holds; nothing is changed here.
      if (project.creative.creativeIntent) {
        project.creative.requirementReport = {
          ...preflightRequirements(project.creative.creativeIntent, { ...requirementSources(project), episode: project.episode }),
          ...(project.creative.requirementReport?.askedHeadWriter ? { askedHeadWriter: project.creative.requirementReport.askedHeadWriter } : {}),
        };
      }
      project.creative.qa = { ...(project.creative.qa || {}), review: qaResult };
      const blocking = arr(qaResult.issues).filter(i => i.severity !== 'warning');
      appendActivity(project, { type: 'artifact', stage: 'qa.review', status: qaResult.ok ? 'done' : 'issues', message: qaResult.ok ? `Quality checks passed (${arr(qaResult.checks).length} check${arr(qaResult.checks).length === 1 ? '' : 's'})` : `Quality checks found: ${blocking.slice(0, 4).map(i => i.id || i.code).join(', ') || 'issues'}` });
    });
    if (!qaResult) {
      // qa.review was skipped on resume/retry of a later stage: reuse the persisted review.
      qaResult = isObject(project.creative.qa?.review) ? project.creative.qa.review : await runQaFor(project, project.episode);
    }
    const qaRepairStage = project.stages.find(s => s.id === 'qa.repair');
    const visualWarnings = arr(qaResult.issues).filter(i => /^(camera\.framing|props\.floating|overlap\.actors|visual\.asset\.missing)/.test(i.id || i.code || ''));
    if (qaResult.ok && !visualWarnings.length) {
      qaRepairStage.status = 'skipped'; qaRepairStage.note = 'No blocking QA issues';
      persist(project);
    } else {
      await runStageWithRetries('qa.repair', async () => {
        const maxCycles = Math.max(0, project.provider.budgets?.maxRepairCycles ?? 2);
        let qa = qaResult; let cycles = 0;
        const needsRepair = current => !current.ok || arr(current.issues).some(i => /^(camera\.framing|props\.floating|overlap\.actors|visual\.asset\.missing)/.test(i.id || i.code || ''));
        while (needsRepair(qa) && cycles < maxCycles) {
          assertActive(ctx);
          const repaired = await repairQaFor(project, project.episode, qa);
          if (isObject(repaired?.creative)) project.creative = normalizeCreative(repaired.creative);
          const { episode } = await buildEpisodeFor(project, ctx);
          project.episode = await applyGraphicsFor(project, await applySoundFor(project, episode));
          // The rebuild starts from the creative plan, so verified visual repairs are reapplied.
          const visualOps = arr(qaResult?.visual?.appliedRepairs);
          if (visualOps.length) project.episode = validateNetworkEpisode({ ...applyTargetedRepairs(project.episode, visualOps, project).episode, id: project.episode.id });
          cycles++;
          qa = await runQaFor(project, project.episode);
          const blocking = arr(qa.issues).filter(i => i.severity !== 'warning');
          appendActivity(project, { type: 'progress', stage: 'qa.repair', status: 'repair', message: `QA repair cycle ${cycles}: ${qa.ok ? 'issues resolved' : (blocking.map(i => i.id || i.code).slice(0, 3).join(', ') || 'rechecking')}` });
          persistCtx(project, ctx);
        }
        qaResult = { ...qa, ...(qaResult.visual ? { visual: qaResult.visual, visionModelUsed: qaResult.visionModelUsed, reviewKind: qaResult.reviewKind } : {}) };
        project.creative.qa = { ...(project.creative.qa || {}), review: qaResult, repairs: cycles };
        if (!qa.ok) throw errorWith(422, 'qa_failed', `Quality checks still failing: ${arr(qa.issues).filter(i => i.severity !== 'warning').map(i => i.message || i.id || i.code).slice(0, 5).join('; ') || 'unknown issue'}.`, { retryable: false });
        appendActivity(project, { type: 'artifact', stage: 'qa.repair', status: 'done', message: `QA repairs complete (${cycles} cycle${cycles === 1 ? '' : 's'})` });
        // The sheet was drawn before these repairs.
        try { await generateStoryboard(project, { force: true }); } catch (error) { if (isAbortError(error)) throw error; }
      });
    }

    // 18. save.episode
    await runStageWithRetries('save.episode', async () => {
      if (!project.episode) throw errorWith(409, 'no_episode', 'No episode to save.');
      const result = await saveEpisodeToNetwork(project, project.episode);
      project.episode = result.episode; project.episodeId = result.episode.id;
      if (Number.isFinite(result.revision)) project.episodeRevision = result.revision;
      for (const w of arr(result.warnings).slice(0, 4)) appendActivity(project, { type: 'progress', stage: 'save.episode', status: 'warning', message: String(w).slice(0, 200) });
      if (arr(result.skippedTracks).length) project.protectedReport = { tracks: result.skippedTracks, at: now() };
      pushVersion(project, { label: 'Original draft', episode: clone(project.episode), creative: clone(project.creative), reason: 'production' });
      project.storyboard = { ...(project.storyboard || {}), episodeId: project.episodeId, revision: project.episodeRevision ?? null };
      appendActivity(project, { type: 'artifact', stage: 'save.episode', status: 'done', message: result.saved ? `Saved episode “${project.episode.title}” to the network (revision ${project.episodeRevision})` : `Episode kept locally${arr(result.warnings).length ? ` (${String(result.warnings[0]).slice(0, 120)})` : ''}` });
    });
    await maybeCheckpoint(project, ctx, 'final');

    // 19. render.preview (queued; no blocking on the render queue)
    await runStageWithRetries('render.preview', async () => {
      if (!renderer || typeof renderer.submit !== 'function') {
        project.preview = { renderId: null, status: null, url: null };
        appendActivity(project, { type: 'progress', stage: 'render.preview', status: 'skipped', message: 'Preview rendering is not available in this context' });
        return;
      }
      try {
        const record = queueRender(project, { kind: 'preview' }, { auto: true });
        appendActivity(project, { type: 'progress', stage: 'render.preview', status: 'queued', message: `Rendering a short preview (${record.options.preset}, ${record.options.fps} fps, ${Math.round((record.options.end - record.options.start) * 10) / 10}s)…` });
      } catch (error) {
        if (isAbortError(error)) throw error;
        project.preview = { renderId: null, status: null, url: null };
        appendActivity(project, { type: 'progress', stage: 'render.preview', status: 'warning', message: `Preview render skipped: ${String(error.message || error).slice(0, 160)}` });
      }
    });

    // 20. present
    const finalizeState = () => {
      job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
      project.status = 'completed'; project.lastError = null;
    };
    const presentRan = await runStageWithRetries('present', async () => {
      const ep = project.episode;
      const total = ep.lines.reduce((s, l) => s + l.duration, 0);
      finalizeState();
      project.conversationSummary = `${project.creative.concept?.title || ep.title}: ${project.creative.concept?.logline || ''} (${formatDuration(total)}, ${ep.lines.length} lines, cast ${ep.cast.join(', ')}).`;
      addMessage(project, { role: 'assistant', text: buildProductionMessage(project, ep), meta: { kind: 'production', episodeId: ep.id, duration: total } });
      appendActivity(project, { type: 'project', status: 'completed', message: `Episode ready: “${ep.title}” · ${formatDuration(total)} · ${ep.lines.length} lines` });
      persistCtx(project, ctx);
    });
    if (!presentRan) {
      // present was already marked succeeded on an earlier run (resume/retry): still close out the job cleanly.
      finalizeState();
      persistCtx(project, ctx);
    }
  }

  function buildProductionMessage(project, ep) {
    const total = ep.lines.reduce((s, l) => s + l.duration, 0);
    const scenes = arr(project.creative.screenplay?.scenes).length || arr(ep.stage?.scenes).length;
    const previewRender = arr(project.renders).find(r => r.id === project.preview?.renderId);
    const previewLine = previewRender
      ? (previewRender.status === 'done' ? 'Your preview is ready to play.' : 'A short preview render is queued and will appear in the preview panel.')
      : 'Open the preview panel to play it.';
    const concept = project.creative.concept || {};
    const report = project.creative.requirementReport;
    const lost = arr(report?.requirements).filter(q => arr(report.lost).includes(q.id));
    const lostLine = lost.length ? `\n\nNot in the episode yet, from your brief: ${lost.map(q => q.text).join('; ')}. Tell me if you want me to work it in.` : '';
    return `“${ep.title}” is ready — ${scenes} scene${scenes === 1 ? '' : 's'}, ${ep.lines.length} lines, ${formatDuration(total)}, starring ${ep.cast.join(', ')}.\n${concept.logline || ''}\n\n${previewLine} Ask me for changes like “make it funnier”, “make it shorter”, or “change the ending”, or use Render final / Export when you are happy.${lostLine}` +
      (project.provider.kind === 'mock' ? '\n\nNote: created with the built-in demo writer (mock) — no external model was called.' : '');
  }

  // ---- revision pipeline ---------------------------------------------------
  function latestPlanList(project) {
    const chars = arr(project.creative?.characters);
    const scenes = arr(project.creative?.screenplay?.scenes);
    return {
      title: project.creative?.concept?.title || project.title || '',
      logline: project.creative?.concept?.logline || '',
      characters: chars.map(c => ({ id: c.id, name: c.name, role: c.role, personality: c.personality, appearance: c.appearance })),
      scenes: scenes.map((s, i) => ({ index: i, id: s.id, title: s.title, location: s.location, summary: s.summary, lines: arr(s.lines).length,
        durationSeconds: round1(arr(s.lines).reduce((a, l) => a + (Number(l.duration) || 0), 0)),
        preview: arr(s.lines).slice(0, 3).map(l => `${l.speaker}: ${String(l.text || '').slice(0, 70)}`).join(' | ') })),
      totalDurationSeconds: round1(scenes.reduce((a, s) => a + arr(s.lines).reduce((b, l) => b + (Number(l.duration) || 0), 0), 0)),
      sound: project.creative?.sound || {}, visual: project.creative?.visual || {},
      graphics: arr(project.episode?.cues).slice(0, 30).map(c => ({ type: c.type, start: c.start, title: c.title })),
    };
  }

  function manualLineIndex(ep) {
    const byId = new Map(); const byOrd = new Map(); const counts = new Map();
    for (const l of arr(ep?.lines)) {
      const sid = l?.sceneId || '';
      const ord = counts.get(sid) ?? 0; counts.set(sid, ord + 1);
      if (l?.id) byId.set(l.id, l);
      byOrd.set(`${sid}:${ord}`, l);
    }
    return { byId, byOrd };
  }

  // Capture only fields a human actually changed on the network so later AI
  // revisions can preserve them without freezing AI-authored changes.
  function captureManualOverlay(prior, latest) {
    const overlay = { version: 1, lines: [], motions: [], scenes: [] };
    if (!isObject(prior) || !isObject(latest)) return overlay;
    const pIdx = manualLineIndex(prior), lIdx = manualLineIndex(latest);
    const counts = new Map();
    for (const ll of arr(latest.lines)) {
      const sid = ll?.sceneId || '';
      const ord = counts.get(sid) ?? 0; counts.set(sid, ord + 1);
      const pl = (ll?.id && pIdx.byId.get(ll.id)) || pIdx.byOrd.get(`${sid}:${ord}`);
      if (!pl) continue;
      const fields = {};
      for (const field of ['text', 'speaker', 'actorId', 'clips', 'performances', 'camera', 'shot', 'focus', 'zoom', 'emotion', 'acting', 'audio']) {
        if (ll[field] !== undefined && JSON.stringify(ll[field]) !== JSON.stringify(pl[field])) fields[field] = clone(ll[field]);
      }
      if (Object.keys(fields).length) overlay.lines.push({ id: ll.id || null, sceneId: sid, ord, fields });
    }
    if (Array.isArray(latest.motions) && Array.isArray(prior.motions)) {
      const pm = new Map(arr(prior.motions).map(m => [m?.id, m]));
      for (const m of arr(latest.motions)) {
        if (m?.id && JSON.stringify(m) !== JSON.stringify(pm.get(m.id))) overlay.motions.push(clone(m));
      }
    }
    if (isObject(latest.stage) && isObject(prior.stage)) {
      const ps = new Map(arr(prior.stage.scenes).map(sc => [sc.id, sc]));
      for (const ls of arr(latest.stage.scenes)) {
        const prev = ps.get(ls.id); if (!prev) continue;
        const fields = {};
        for (const field of ['location', 'lighting', 'name', 'props', 'placements']) {
          if (ls[field] !== undefined && JSON.stringify(ls[field]) !== JSON.stringify(prev[field])) fields[field] = clone(ls[field]);
        }
        if (Object.keys(fields).length) overlay.scenes.push({ id: ls.id, fields });
      }
    }
    return overlay;
  }

  function mergeManualOverlay(existing, incoming) {
    if (!isObject(existing)) return isObject(incoming) ? incoming : { version: 1, lines: [], motions: [], scenes: [] };
    if (!isObject(incoming)) return existing;
    const out = clone(existing);
    out.lines = arr(out.lines); out.motions = arr(out.motions); out.scenes = arr(out.scenes);
    for (const entry of arr(incoming.lines)) {
      const key = e => e.id ? `id:${e.id}` : `ord:${e.sceneId}:${e.ord}`;
      let hit = out.lines.find(e => key(e) === key(entry));
      if (!hit) { hit = { ...entry, fields: { ...entry.fields } }; out.lines.push(hit); }
      else hit.fields = { ...hit.fields, ...entry.fields };
    }
    for (const m of arr(incoming.motions)) {
      const i = out.motions.findIndex(x => x.id === m.id);
      if (i >= 0) out.motions[i] = clone(m); else out.motions.push(clone(m));
    }
    for (const entry of arr(incoming.scenes)) {
      let hit = out.scenes.find(e => e.id === entry.id);
      if (!hit) { hit = { id: entry.id, fields: { ...entry.fields } }; out.scenes.push(hit); }
      else hit.fields = { ...hit.fields, ...entry.fields };
    }
    return out;
  }

  // Re-apply still-current manual fields after a rebuild; stale entries whose
  // values are no longer present on the latest episode are ignored.
  function applyManualOverlay(out, latest, overlay, planOps = []) {
    if (!isObject(overlay) || !isObject(latest) || !isObject(out)) return out;
    const ops = arr(planOps);
    const replacedScenes = new Set(ops.filter(o => ['scene.replace', 'scene.remove'].includes(o?.op)).map(o => o.sceneId).filter(Boolean));
    const targetedAnimation = ops.some(o => o?.op === 'animation');
    const targetedVisual = ops.some(o => o?.op === 'visual');
    const targetedLine = ops.some(o => typeof o?.op === 'string' && o.op.startsWith('line.'));
    const endingRewrite = ops.some(o => o?.op === 'ending.rewrite');
    const lastSceneId = arr(out.stage?.scenes).at(-1)?.id || arr(latest.stage?.scenes).at(-1)?.id;
    const deep = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const lIdx = manualLineIndex(latest), oIdx = manualLineIndex(out);
    for (const entry of arr(overlay.lines)) {
      const ll = (entry.id && lIdx.byId.get(entry.id)) || lIdx.byOrd.get(`${entry.sceneId}:${entry.ord}`);
      if (!ll) continue;
      const fields = {};
      for (const [field, value] of Object.entries(entry.fields || {})) if (deep(ll[field], value)) fields[field] = value;
      if (!Object.keys(fields).length) continue;
      const ol = (entry.id && oIdx.byId.get(entry.id)) || oIdx.byOrd.get(`${entry.sceneId}:${entry.ord}`);
      if (!ol || replacedScenes.has(ol.sceneId || entry.sceneId)) continue;
      for (const [field, value] of Object.entries(fields)) {
        if ((field === 'text' || field === 'speaker' || field === 'actorId') && (targetedLine || (endingRewrite && (ol.sceneId || entry.sceneId) === lastSceneId))) continue;
        if (targetedAnimation && ['clips', 'performances', 'emotion', 'acting'].includes(field)) continue;
        if (targetedVisual && ['camera', 'shot', 'focus', 'zoom'].includes(field)) continue;
        ol[field] = clone(value);
      }
    }
    if (!targetedAnimation && arr(overlay.motions).length) {
      const map = new Map(arr(out.motions).map(m => [m?.id, m]));
      for (const m of arr(overlay.motions)) {
        const latestMotion = arr(latest.motions).find(x => x?.id === m?.id);
        if (latestMotion && deep(latestMotion, m)) map.set(m.id, clone(m));
      }
      out.motions = [...map.values()];
    }
    if (!targetedVisual && isObject(out.stage)) {
      const lScenes = new Map(arr(latest.stage?.scenes).map(sc => [sc.id, sc]));
      for (const entry of arr(overlay.scenes)) {
        if (replacedScenes.has(entry.id)) continue;
        const ls = lScenes.get(entry.id); const os = arr(out.stage.scenes).find(sc => sc.id === entry.id);
        if (!ls || !os) continue;
        for (const [field, value] of Object.entries(entry.fields || {})) if (deep(ls[field], value)) os[field] = clone(value);
      }
    }
    return out;
  }

  function preserveManualDiffEdits(out, latest, prior, planOps = []) {
    if (!latest || !prior) return out;
    const ops = arr(planOps);
    const replacedScenes = new Set(ops.filter(o => ['scene.replace', 'scene.remove'].includes(o?.op)).map(o => o.sceneId).filter(Boolean));
    const targetedAnimation = ops.some(o => o?.op === 'animation');
    const targetedVisual = ops.some(o => o?.op === 'visual');
    const targetedLine = ops.some(o => typeof o?.op === 'string' && o.op.startsWith('line.'));
    const endingRewrite = ops.some(o => o?.op === 'ending.rewrite');
    const lastSceneId = arr(out.stage?.scenes).at(-1)?.id || arr(latest.stage?.scenes).at(-1)?.id;

    // Manually generated/edited reusable motions survive transformations unless
    // the request explicitly redoes animation.
    if (!targetedAnimation && Array.isArray(latest.motions) && Array.isArray(prior.motions)) {
      const priorM = new Map(arr(prior.motions).map(m => [m?.id, m]));
      const manual = arr(latest.motions).filter(m => m?.id && JSON.stringify(m) !== JSON.stringify(priorM.get(m.id)));
      if (manual.length) {
        const map = new Map(arr(out.motions).map(m => [m?.id, m]));
        for (const m of manual) map.set(m.id, clone(m));
        out.motions = [...map.values()];
      }
    }

    // Index lines by id and by scene-local ordinal so a rewritten scene with
    // regenerated line ids can still inherit manually changed performance fields.
    const indexLines = ep => {
      const byId = new Map(); const byOrd = new Map(); const counts = new Map();
      for (const l of arr(ep?.lines)) {
        const sid = l?.sceneId || '';
        const ord = counts.get(sid) ?? 0; counts.set(sid, ord + 1);
        if (l?.id) byId.set(l.id, l);
        byOrd.set(`${sid}:${ord}`, l);
      }
      return { byId, byOrd, counts };
    };
    const latestIdx = indexLines(latest), priorIdx = indexLines(prior), outIdx = indexLines(out);
    const perfFields = ['clips', 'performances', 'camera', 'shot', 'focus', 'zoom', 'emotion', 'acting'];
    const outCounts = new Map();
    for (const ol of arr(out.lines)) {
      const sid = ol?.sceneId || '';
      const ord = outCounts.get(sid) ?? 0; outCounts.set(sid, ord + 1);
      const ll = (ol?.id && latestIdx.byId.get(ol.id)) || latestIdx.byOrd.get(`${sid}:${ord}`);
      if (!ll) continue;
      const pl = (ll.id && priorIdx.byId.get(ll.id)) || priorIdx.byOrd.get(`${sid}:${ord}`);
      if (replacedScenes.has(sid)) continue;
      // Preserve manual dialogue/speaker edits unless the revision explicitly
      // targets line edits or this scene is the ending being rewritten.
      if (!targetedLine && !(endingRewrite && sid === lastSceneId)) {
        if (pl && ll.text !== undefined && pl.text !== undefined && ll.text !== pl.text) ol.text = ll.text;
        if (pl) {
          if (ll.actorId !== undefined && ll.actorId !== pl.actorId) ol.actorId = ll.actorId;
          if (ll.speaker !== undefined && ll.speaker !== pl.speaker) ol.speaker = ll.speaker;
        }
      }
      // Manual motion assignments, acting and camera/coverage direction survive
      // unrelated dialogue/tone revisions (targeted animation/camera requests win).
      for (const field of perfFields) {
        if (targetedAnimation && ['clips', 'performances', 'emotion', 'acting'].includes(field)) continue;
        if (targetedVisual && ['camera', 'shot', 'focus', 'zoom'].includes(field)) continue;
        if (pl && ll[field] !== undefined && JSON.stringify(ll[field]) !== JSON.stringify(pl[field])) ol[field] = clone(ll[field]);
      }
      if (pl && ll.audio !== undefined && JSON.stringify(ll.audio) !== JSON.stringify(pl.audio)) ol.audio = clone(ll.audio);
    }

    // Preserve manual staging/prop/set edits in affected scenes unless the plan
    // explicitly replaced the scene or changed visual direction.
    if (isObject(out.stage) && isObject(latest.stage) && isObject(prior.stage)) {
      const latestScenes = new Map(arr(latest.stage.scenes).map(s => [s.id, s]));
      const priorScenes = new Map(arr(prior.stage.scenes).map(s => [s.id, s]));
      out.stage.scenes = arr(out.stage.scenes).map(sc => {
        if (replacedScenes.has(sc.id) || targetedVisual) return sc;
        const ls = latestScenes.get(sc.id), ps = priorScenes.get(sc.id);
        if (!ls || !ps) return sc;
        const next = { ...sc };
        for (const field of ['location', 'lighting', 'name', 'props', 'placements']) {
          if (ls[field] !== undefined && JSON.stringify(ls[field]) !== JSON.stringify(ps[field])) next[field] = clone(ls[field]);
        }
        return next;
      });
    }
    return out;
  }

  function mergeManualEdits(rebuilt, latest, affectedScenes, { changedCharacters = new Set(), priorEpisode = null, planOps = [] } = {}) {
    if (!latest) return { episode: rebuilt, merged: false };
    try {
      const out = clone(rebuilt);
      const affected = new Set(affectedScenes || []);
      const latestLines = arr(latest.lines);
      if (isObject(out.stage) && isObject(latest.stage)) {
        // Preserve manual actor name/rig/wardrobe edits for characters the plan
        // did not explicitly target (e.g. manually rename/re-rig an actor then
        // ask the Director to improve the episode).
        const latestActors = new Map(arr(latest.stage.actors).map(a => [a.id, a]));
        out.stage.actors = arr(out.stage.actors).map(actor => {
          if (changedCharacters.has(actor.id)) return actor;
          const la = latestActors.get(actor.id);
          if (!la) return actor;
          return { ...actor, ...clone(la), id: actor.id };
        });
        out.cast = out.stage.actors.map(a => a.name);
        out.rigs = out.stage.actors.map(a => a.rig ?? null);
        const actorIdx = new Map(out.stage.actors.map((a, i) => [a.id, i]));
        for (const line of arr(out.lines)) {
          if (line.actorId && actorIdx.has(line.actorId)) line.speaker = actorIdx.get(line.actorId);
          else if (line.actorId === null) line.speaker = -1;
        }
        const rebuiltScenes = arr(out.stage.scenes);
        for (const lsc of arr(latest.stage.scenes)) {
          if (affected.has(lsc.id)) continue;
          const idx = rebuiltScenes.findIndex(s => s.id === lsc.id);
          if (idx >= 0) rebuiltScenes[idx] = clone(lsc);
        }
      }
      if (out.stage && latestLines.length && latestLines.every(l => l.sceneId) && arr(out.lines).every(l => l.sceneId)) {
        const actorIds = new Set(arr(out.stage.actors).map(a => a.id));
        const latestGroups = new Map();
        for (const l of latestLines) { if (!latestGroups.has(l.sceneId)) latestGroups.set(l.sceneId, []); latestGroups.get(l.sceneId).push(clone(l)); }
        const inserted = new Set();
        const merged = [];
        for (const l of out.lines) {
          const sid = l.sceneId;
          if (affected.has(sid) || !latestGroups.has(sid)) { merged.push(l); continue; }
          if (inserted.has(sid)) continue;
          inserted.add(sid);
          for (const ll of latestGroups.get(sid)) merged.push(ll);
        }
        if (merged.length && merged.every(l => l.actorId === null || l.actorId === undefined || actorIds.has(l.actorId))) out.lines = merged;
      }
      preserveManualDiffEdits(out, latest, priorEpisode, planOps);
      const validated = validateNetworkEpisode({ ...out, id: rebuilt.id });
      return { episode: validated, merged: true };
    } catch (error) {
      return { episode: rebuilt, merged: false, warning: `Could not preserve manual edits in unaffected scenes: ${String(error.message || error).slice(0, 160)}` };
    }
  }

  function describeRevisionItem(item) {
    if (typeof item === 'string') return item;
    if (!isObject(item)) return '';
    if (item.op || item.type) {
      const target = item.target || item.sceneId || item.characterId || '';
      const detail = item.detail || item.summary || item.description || '';
      return [item.op || item.type, target ? `(${target})` : '', detail ? `— ${detail}` : ''].filter(Boolean).join(' ').slice(0, 220);
    }
    if (item.what) return `${item.what}${item.reason ? ` (${item.reason})` : ''}`.slice(0, 160);
    if (item.code || item.message) return String(item.message || item.code).slice(0, 160);
    return JSON.stringify(item).slice(0, 160);
  }

  function completeRevisionNoop(project, job, text, meta = {}) {
    job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
    project.status = 'completed'; project.lastError = null;
    addMessage(project, { role: 'assistant', text, meta: { kind: 'chat', ...meta } });
    appendActivity(project, { type: 'message', status: 'assistant', message: text.slice(0, 300), data: meta });
    project.job = job;
    persist(project);
  }

  async function runRevisionJob(ctx) {
    const { project, job } = ctx;
    const request = ctx.request || job.request || {};
    const text = str(request.text ?? ctx.options.text ?? '', 4000);
    if (!text) throw errorWith(400, 'missing_request', 'There is no revision request to apply.');
    job.stage = 'revision.plan'; job.updatedAt = now();
    appendActivity(project, { type: 'stage', stage: 'revision.plan', status: 'running', message: `Planning revision: “${text.slice(0, 120)}”` });
    persistCtx(project, ctx);

    const latestNetwork = getLatestEpisode(project);
    const priorEpisode = project.episode ? clone(project.episode) : null;
    const latestEpisode = latestNetwork || project.episode;
    if (!latestEpisode) throw errorWith(409, 'no_episode', 'There is no episode to revise yet. Send a brief to start production.');
    // Record manual network edits as a version (and adopt them) before revising.
    let hadManualEdits = false;
    if (latestNetwork && project.episode && !deepEqual(latestNetwork, project.episode)) {
      hadManualEdits = true;
      try {
        const addedOverlay = captureManualOverlay(priorEpisode, latestNetwork);
        const existingOverlay = isObject(project.decisions?.manualOverlay) ? project.decisions.manualOverlay : null;
        project.decisions = { ...(isObject(project.decisions) ? project.decisions : {}), manualOverlay: mergeManualOverlay(existingOverlay, addedOverlay) };
      } catch { /* overlay capture is best-effort; normal merge still applies */ }
      pushVersion(project, { label: 'Manual edits', episode: clone(latestNetwork), creative: clone(project.creative), reason: 'manual-sync' });
      project.episode = clone(latestNetwork);
      appendActivity(project, { type: 'progress', message: 'Found manual edits on the network; saved them as a version before revising.' });
      persistCtx(project, ctx);
    } else if (latestNetwork && !project.episode) {
      project.episode = clone(latestNetwork);
    }

    const reviseMod = await REVISE();
    const rawSelection = isObject(request.selection) ? request.selection : (isObject(ctx.options?.selection) ? ctx.options.selection : {});
    // Normalize UI selection payloads into the strict revision-selection contract.
    // Create chips and the persistent shell drawer send arrays (and sometimes both
    // arrays + scalar keys); the revision planner accepts only its documented keys.
    const selection = {};
    if (isObject(rawSelection)) {
      for (const key of ['kind', 'id', 'characterId', 'sceneId', 'sceneIndex', 'lineRange', 'range', 'start', 'end', 'text']) {
        if (rawSelection[key] !== undefined) selection[key] = rawSelection[key];
      }
      if (selection.characterId === undefined && Array.isArray(rawSelection.characters) && rawSelection.characters.length) {
        selection.characterId = typeof rawSelection.characters[0] === 'object' ? rawSelection.characters[0]?.id : rawSelection.characters[0];
      }
      if (selection.sceneId === undefined && Array.isArray(rawSelection.scenes) && rawSelection.scenes.length) {
        selection.sceneId = typeof rawSelection.scenes[0] === 'object' ? rawSelection.scenes[0]?.id : rawSelection.scenes[0];
      }
      if (selection.characterId === undefined) delete selection.characterId;
      if (selection.sceneId === undefined) delete selection.sceneId;
    }
    const planInput = {
      text, request: text, selection,
      project: { title: project.title, brief: project.brief.structured, protected: project.protected, episodeId: project.episodeId },
      summary: latestPlanList(project), ...latestPlanList(project),
      instructions: 'Plan targeted edits to the existing episode. Use operations with an "op" field from the revision contract. Keep unaffected scenes, characters and the ending unless the request changes them. Add preserve.ending=true when asked to preserve the original ending.',
    };
    let rawPlan = null;
    let plan = null;
    let deterministic = null;
    const deterministicPlan = async (reason) => {
      if (typeof reviseMod?.planRevisionDeterministic !== 'function') return null;
      const attempt = (sel) => {
        deterministic = reviseMod.planRevisionDeterministic(text, clone(project), { selection: sel });
        if (deterministic?.revision && isObject(deterministic.plan)) {
          appendActivity(project, { type: 'progress', stage: 'revision.plan', status: 'fallback', message: `Using deterministic revision planning${reason ? ` (${String(reason).slice(0, 120)})` : ''}` });
          return reviseMod.normalizeRevisionPlan(deterministic.plan, clone(project));
        }
        return { noRevision: true, reply: deterministic?.reply || 'I can help revise the episode - tell me what you would like changed.' };
      };
      try { return attempt(selection); }
      catch {
        // A stale or renamed actor/scene from another tool must not block a valid
        // revision request; retry without the target hint, then fall back normally.
        try { return attempt(undefined); } catch { return null; }
      }
    };
    const noRevision = async (reply) => {
      job.stage = 'present'; completeRevisionNoop(project, ctx.job, reply || 'I can help revise the episode — tell me what you would like changed.', { kind: 'chat', revision: false });
      return;
    };
    if (project.provider.kind === 'mock' && typeof reviseMod?.planRevisionDeterministic === 'function') {
      const det = await deterministicPlan('');
      if (det?.noRevision) { await noRevision(det.reply); return; }
      if (det) plan = det;
    }
    if (!plan) {
      try {
        const resp = await callCreative(project, ctx, 'revision.plan', 'revision.plan', planInput, { validate: v => { const p = unwrap(v, ['plan']); if (!isObject(p) || !Array.isArray(p.operations) || !p.operations.length) throw new Error('Expected a revision plan with non-empty operations'); return true; } });
        rawPlan = unwrap(resp.value, ['plan']);
      } catch (error) {
        if (isAbortError(error) || ctx.cancelRequested) throw error;
        if (error?.code === 'provider_not_configured' || error?.code === 'provider_unavailable' || error?.code === 'budget_exhausted') throw error;
        const det = await deterministicPlan(error?.message || String(error));
        if (det?.noRevision) { await noRevision(det.reply); return; }
        if (det) plan = det;
        else rawPlan = buildBuiltinPlan(text, project);
      }
    }
    job.stage = 'revision.apply'; job.updatedAt = now();
    if (!plan) {
      if (typeof reviseMod?.normalizeRevisionPlan === 'function') {
        try { plan = reviseMod.normalizeRevisionPlan(rawPlan, clone(project)); }
        catch (error) {
          // One bounded repair attempt for model plans; deterministic fallback otherwise.
          let repaired = null;
          if (project.provider.kind === 'model') {
            try {
              const resp = await callCreative(project, ctx, 'revision.plan', 'revision.plan', { ...planInput, repair: String(error.message || error), previous: rawPlan }, { validate: v => { if (!isObject(unwrap(v, ['plan']))) throw new Error('Expected a revision plan object'); return true; } });
              repaired = unwrap(resp.value, ['plan']);
            } catch (repairError) { if (isAbortError(repairError)) throw repairError; repaired = null; }
          }
          if (repaired) {
            try { plan = reviseMod.normalizeRevisionPlan(repaired, clone(project)); }
            catch (repairNormError) {
              repaired = null;
              error = repairNormError;
            }
          }
          if (!plan) {
            const det = await deterministicPlan(error?.message || String(error));
            if (det?.noRevision) { await noRevision(det.reply); return; }
            if (det) plan = det;
            else {
              const fallback = buildBuiltinPlan(text, project);
              try { plan = reviseMod.normalizeRevisionPlan(fallback, clone(project)); } catch { throw errorWith(422, 'invalid_revision_plan', `Could not understand that revision: ${String(error.message || error).slice(0, 200)}`); }
            }
          }
        }
      } else {
        plan = normalizeBuiltinPlan(rawPlan, project);
      }
    }
    const planOps = arr(plan.operations);
    if (plan.action === 'undo' || (planOps.length && planOps.every(o => (o?.op || o?.type) === 'undo'))) {
      if (project.versionIndex <= 0) { await noRevision('There is no earlier version to restore yet.'); return; }
      const restored = await restoreVersion(project, project.versionIndex - 1);
      job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
      project.status = 'completed'; project.lastError = null; project.job = job;
      persist(project);
      return;
    }

    const projectForApply = clone(project);
    projectForApply.episode = clone(latestEpisode);
    let applied;
    if (typeof reviseMod?.applyRevisionPlan === 'function') {
      const locks = arr(typeof getLocks === 'function' ? getLocks() : []).filter(l => l && l.kind === 'episode' && l.id === project.episodeId);
      applied = await reviseMod.applyRevisionPlan(projectForApply, plan, { latestEpisode: clone(latestEpisode), locks, protected: clone(project.protected) });
    } else {
      applied = builtinApplyRevision(project, plan, latestEpisode);
    }
    if (!isObject(applied) || !isObject(applied.creative)) throw errorWith(500, 'revision_failed', 'The revision planner did not return creative state.');
    try {
      const settings = await getSettings();
      const swarmWanted = ctx.options.swarm === true || settings.conversationSwarmEnabled === true;
      const assignments = decomposeRevisionPrompt(text, { bible: { characters: project.creative.characters || [] } });
      if (swarmWanted && swarmRuntime && assignments.length >= 5 && project.creative.swarmProductionId) {
        const revision = await swarmRuntime.runCompoundRevision(project.creative.swarmProductionId, text);
        project.creative.lastSwarmRevision = {
          summary: revision.summary,
          undoBoundary: revision.undoBoundary,
          maxConcurrent: revision.maxConcurrent,
          assignments: assignments.length,
        };
        appendActivity(project, { type: 'progress', stage: 'revision.apply', status: 'running', message: `Compound revision swarm applied ${assignments.length} independent changes with one undo boundary.` });
      }
    } catch (error) {
      appendActivity(project, { type: 'progress', stage: 'revision.apply', status: 'warning', message: `Compound revision swarm skipped: ${String(error.message || error).slice(0, 140)}` });
    }
    const changed = arr(applied.changed); const preserved = arr(applied.preserved);
    let affectedScenes = new Set(arr(applied.affectedScenes).map(String));
    const warnings = [...arr(applied.warnings)];
    let requiresRebuild = applied.requiresRebuild !== false;
    let summary = str(applied.summary, 500) || str(plan.summary, 500) || 'Targeted revision';

    const working = clone(project);
    working.creative = normalizeCreative(applied.creative);
    working.episode = clone(latestEpisode);
    const manualEdits = hadManualEdits || !!(latestEpisode && project.episode && !deepEqual(latestEpisode, project.episode));

    // Appearance/personality edits should be visible: re-run casting for changed
    // characters so a new look selects a different compatible rig/wardrobe where
    // the local catalog allows, while preserving identity and story fields.
    try {
      const castMod = await CAST();
      if (typeof castMod?.resolveCast === 'function' && deps.assets && typeof deps.assets.catalogWithAvailability === 'function') {
        const beforeChars = arr(project.creative.characters);
        const byId = new Map(beforeChars.map(c => [c.id, c]));
        const list = arr(working.creative.characters);
        const changed = list.filter(c => {
          const p = byId.get(c.id);
          if (!p) return true;
          return JSON.stringify([p.name, p.role, p.appearance, p.personality, p.description, p.rig?.base]) !== JSON.stringify([c.name, c.role, c.appearance, c.personality, c.description, c.rig?.base]);
        });
        if (changed.length) {
          const catalog = await deps.assets.catalogWithAvailability();
          const inputs = changed.map(c => {
            const p = byId.get(c.id);
            const copy = clone(c);
            if (p && p.rig) delete copy.rig;
            return copy;
          });
          const allowCustomLooks = (await getSettings())?.allowCustomLooks === true;
          const resolved = await castMod.resolveCast(inputs, { catalog, allowCustomLooks, existingCharacters: beforeChars, seed: `${project.id}|${summary}|${text}` });
          if (Array.isArray(resolved)) {
            for (const r of resolved) {
              const idx = list.findIndex(c => c.id === r.id || c.name === r.name);
              if (idx < 0) continue;
              const oldRig = list[idx].rig || null;
              const oldBase = oldRig?.base || null;
              const otherBases = new Set(list.filter((_, i) => i !== idx).map(c => c.rig?.base).filter(Boolean));
              let rig = r.rig || null;
              if (rig && oldBase && (rig.base === oldBase || otherBases.has(rig.base))) {
                // Prefer a visibly different rig base only if it stays distinct from
                // the rest of the cast; otherwise keep the unique base and vary pose/scale.
                let found = null;
                if (typeof castMod.selectCastRig === 'function') {
                  try {
                    const input = inputs.find(i => i.id === r.id || i.name === r.name) || r;
                    const used = new Map([...otherBases, oldBase].filter(Boolean).map(b => [b, 1]));
                    const alt = castMod.selectCastRig({ ...input, rig: null }, catalog, {
                      allowCustomLooks, usedBase: used, usedClothing: new Set(), usedAccessories: new Set(),
                      seed: `${project.id}|alt|${text}`, index: idx, varyFlip: false,
                    });
                    if (alt && alt.base && alt.base !== oldBase && !otherBases.has(alt.base)) found = alt;
                  } catch { /* fall back below */ }
                }
                if (!found) {
                  // No free rig base: keep this character's unique base but re-select
                  // wardrobe/accessories for the new appearance and shift pose/scale.
                  let styled = oldRig;
                  try {
                    const rigChar = arr(catalog?.characters).find(c => c.id === oldBase);
                    if (rigChar && typeof castMod.selectCastRig === 'function') {
                      const input = inputs.find(i => i.id === r.id || i.name === r.name) || r;
                      const alt = castMod.selectCastRig({ ...input, rig: null }, { ...catalog, characters: [rigChar] }, {
                        allowCustomLooks, usedBase: new Map(), usedClothing: new Set(), usedAccessories: new Set(),
                        seed: `${project.id}|alt|${text}`, index: idx, varyFlip: false,
                      });
                      if (alt && alt.base === oldBase) styled = alt;
                    }
                  } catch { /* pose/scale change below still applies */ }
                  rig = {
                    ...styled, base: oldBase, flip: !styled.flip,
                    ...((styled.scale ?? 1) === (oldRig.scale ?? 1)
                      ? { scale: Number.isFinite(oldRig.scale) ? Math.min(1.25, Math.max(0.8, oldRig.scale + 0.04)) : 1.04 }
                      : {}),
                  };
                } else rig = found;
              }
              list[idx] = {
                ...list[idx], ...r,
                name: list[idx].name, role: list[idx].role, description: list[idx].description, appearance: list[idx].appearance, personality: list[idx].personality,
                rig: rig ?? list[idx].rig ?? null,
              };
            }
            working.creative.characters = list;
          }
        }
      }
    } catch { /* rig refresh is best-effort; text/acting changes still apply */ }

    // Write any scenes the planner marked as needing fresh dialogue (replacements,
    // ending rewrites, tone/improve passes). Unaffected scenes are never rewritten.
    const sceneList = arr(working.creative.screenplay?.scenes);
    const originalScenes = new Map(arr(project.creative.screenplay?.scenes).map((s, i) => [s.id, { scene: clone(s), index: i }]));
    const rewriteIds = new Set(arr(applied.needsWriting).map(String));
    if (applied.requiresModelRewrite) {
      const flagged = arr(applied.affectedScenes).map(String).filter(id => sceneList.some(s => s.id === id));
      for (const id of (flagged.length ? flagged : sceneList.map(s => s.id))) rewriteIds.add(id);
    }
    for (const sid of [...rewriteIds]) {
      const idx = sceneList.findIndex(s => s.id === sid);
      if (idx < 0) continue;
      assertActive(ctx);
      const sc = sceneList[idx];
      const prev = originalScenes.get(sid);
      const replaceOp = planOps.find(o => (o.op || o.type) === 'scene.replace' && o.sceneId === sc.id);
      if (replaceOp) {
        const newTitle = str(replaceOp.title, 60)
          || (str(replaceOp.description, 60) ? str(replaceOp.description, 60).replace(/\b\w/g, ch => ch.toUpperCase()) : '');
        if (newTitle) sc.title = newTitle.slice(0, 60);
      }
      const outlineSc = {
        id: sc.id, title: sc.title || `Scene ${idx + 1}`,
        location: STAGE_LOCATIONS.includes(sc.location) ? sc.location : 'studio',
        lighting: ['day', 'dusk', 'night'].includes(sc.lighting) ? sc.lighting : 'day',
        cast: arr(sc.cast).length ? arr(sc.cast) : (arr(prev?.scene?.cast).length ? arr(prev.scene.cast) : arr(working.creative.characters).map(c => c.id)),
        summary: sc.summary || sc.description || '',
      };
      const prevDuration = round1(arr(prev?.scene?.lines).reduce((a, l) => a + (Number(l.duration) || 0), 0));
      const target = clamp(prevDuration || sceneTargets(project.brief.structured.durationSeconds, Math.max(1, sceneList.length))[idx] || 12, 3, 60);
      const instruction = str(sc.instruction || sc.description || sc.backdropPrompt || plan.summary || text, 600);
      const promptText = `${instruction}\nOriginal request: ${text}`.slice(0, 1000);
      const toneOp = planOps.find(o => (o.op || o.type) === 'tone');
      const input = {
        brief: project.brief.raw, structured: project.brief.structured, concept: working.creative.concept,
        characters: writerCharacters(working.creative.characters), outline: working.creative.outline,
        scene: { ...outlineSc, description: sc.description || instruction, instruction, previousLines: arr(prev?.scene?.lines).map(l => ({ speaker: l.speaker, text: l.text, duration: l.duration })), mode: 'revision', preserveEnding: plan.preserve?.ending === true },
        sceneIndex: idx, sceneCount: sceneList.length, targetSeconds: target, prompt: promptText,
        tone: toneOp?.tone || working.creative.concept?.tone || project.brief.structured.tone,
        request: text, revision: { request: text, instruction: promptText, plan },
        seed: hashSeed(`${project.id}|${project.versions.length}|${sid}|${text}`),
      };
      appendActivity(project, { type: 'progress', stage: 'revision.apply', status: 'running', message: `Rewriting scene ${idx + 1} of ${sceneList.length}: ${sc.title || sc.id}` });
      persistCtx(project, ctx);
      let resp = null;
      try {
        resp = await callCreative(project, ctx, 'revision.apply', 'scene.write', input, { validate: v => { const r = unwrap(v, ['scene']); const lines = Array.isArray(r?.lines) ? r.lines : (Array.isArray(v?.lines) ? v.lines : null); if (!lines || !lines.length) throw new Error('Rewritten scene needs a non-empty lines array'); return true; } });
      } catch (error) {
        if (isAbortError(error) || ctx.cancelRequested) throw error;
        if (['provider_not_configured', 'provider_unavailable', 'budget_exhausted'].includes(error?.code)) throw error;
        warnings.push(`Scene ${idx + 1} rewrite used the deterministic fallback: ${String(error?.message || error).slice(0, 140)}`);
        resp = { value: builtinMockTask('scene.write', input, working) };
      }
      const written = normalizeWrittenScene(resp.value, outlineSc, working, target, { sceneIndex: idx, sceneCount: sceneList.length, prompt: promptText, tone: toneOp?.tone || undefined });
      sc.title = sc.title || written.title;
      sc.location = STAGE_LOCATIONS.includes(sc.location) ? sc.location : written.location;
      sc.lighting = sc.lighting || written.lighting;
      sc.cast = [...new Set([...arr(sc.cast), ...arr(written.cast)])].filter(id => arr(working.creative.characters).some(c => c.id === id));
      if (!sc.cast.length) sc.cast = written.cast;
      sc.lines = written.lines;
      delete sc.needsWriting; delete sc.instruction;
      affectedScenes.add(sc.id);
      requiresRebuild = true;
      persistCtx(project, ctx);
    }
    if (sceneList.length) working.creative.screenplay = { ...(working.creative.screenplay || {}), scenes: sceneList };
    if (rewriteIds.size) {
      requiresRebuild = true;
      summary = `${summary.replace(/[.;\s]+$/, '')}; rewrote ${rewriteIds.size} scene${rewriteIds.size === 1 ? '' : 's'}`.slice(0, 500);
    }
    if (planOps.some(o => (o.op || o.type) === 'sound' && o.action === 'remove' && /music/i.test(String(o.target || '')))) {
      summary = summary.replace(/Removed 0 music cue\(s\)/gi, 'Removed background music');
    }

    let episode = null;
    let rebuilt = false;
    // Episode-level patches that do not require scene regeneration.
    if (!requiresRebuild && typeof reviseMod?.applyToEpisode === 'function') {
      try {
        const patched = await reviseMod.applyToEpisode(clone(latestEpisode), plan, working);
        for (const w of arr(patched?.warnings)) if (planOps.some(o => o?.op === 'graphics') && !warnings.includes(w)) warnings.push(w);
        // Say what the graphics became, not only what was asked.
        const drawn = arr(patched?.changed).filter(c => c.op === 'graphics');
        if (planOps.some(o => o?.op === 'graphics')) {
          for (let i = changed.length - 1; i >= 0; i--) if (changed[i]?.op === 'graphics' && !/skipped/.test(changed[i].detail || '')) changed.splice(i, 1);
          changed.push(...drawn);
          if (drawn.length && planOps.every(o => o?.op === 'graphics')) summary = drawn.map(c => c.detail).join('; ').slice(0, 500);
        }
        episode = validateNetworkEpisode({ ...(isObject(patched) && isObject(patched.episode) ? patched.episode : patched), id: project.episodeId || latestEpisode.id });
      } catch (error) {
        if (isAbortError(error)) throw error;
        warnings.push(`Targeted episode patch failed; rebuilt instead: ${String(error.message || error).slice(0, 140)}`);
        episode = null;
      }
    }
    if (!episode && !requiresRebuild && !reviseMod?.applyToEpisode && arr(plan.operations).some(o => (o?.op || o?.type) === 'animation')) {
      // Built-in animation-only revision: change camera shots without touching dialogue.
      try {
        const shots = ['wide', 'left', 'right', 'auto'];
        const patched = clone(latestEpisode);
        patched.lines.forEach((l, i) => { l.shot = shots[(i + 1 + (l.shot === 'wide' ? 0 : 1)) % shots.length]; });
        episode = validateNetworkEpisode({ ...patched, id: project.episodeId || latestEpisode.id });
      } catch { episode = null; }
    }
    if (!episode) {
      rebuilt = true;
      for (const sid of affectedScenes) delete working.creative.sceneDirections[sid];
      const sceneIds = new Set(arr(working.creative.screenplay?.scenes).map(s => s.id));
      const needDir = new Set([...affectedScenes].filter(id => sceneIds.has(id)));
      // Remove directions for removed scenes.
      for (const key of Object.keys(working.creative.sceneDirections || {})) if (!sceneIds.has(key)) delete working.creative.sceneDirections[key];
      if (needDir.size) await ensureSceneDirections(working, ctx, needDir);
      const built = await buildEpisodeFor(working, ctx);
      episode = await applyGraphicsFor(working, await applySoundFor(working, built.episode));
      if (manualEdits) {
        const changedCharacters = new Set(arr(applied.changed)
          .filter(c => /^character\./.test(String(c.op || c.type || '')) && !/skipped/i.test(String(c.detail || '')))
          .map(c => c.target || c.characterId).filter(Boolean));
        const merged = mergeManualEdits(episode, latestEpisode, affectedScenes, { changedCharacters, priorEpisode, planOps });
        if (merged.merged) { episode = merged.episode; warnings.push('Preserved manual edits in unaffected scenes.'); }
        else if (merged.warning) warnings.push(merged.warning);
      }
      if (isObject(project.decisions?.manualOverlay)) {
        try { episode = applyManualOverlay(clone(episode), latestEpisode, project.decisions.manualOverlay, planOps); } catch { /* best effort */ }
      }
    }
    const zoomRequested = wantsAnimatedZoom(text) || planOps.some(o => wantsAnimatedZoom(o?.instruction || o?.description || ''));
    const zoomEnding = zoomRequested && /\b(ending|final|last)\b/i.test(text);
    const applyRevisionZoom = (ep) => zoomRequested
      ? applyAnimatedCameraZoom(ep, { dramatic: /\bdramatic\b/i.test(text), endingOnly: zoomEnding })
      : ep;
    if (zoomRequested) episode = applyRevisionZoom(episode);
    episode = validateNetworkEpisode({ ...episode, id: project.episodeId || episode.id || latestEpisode.id });
    // A deliberate timing change (pacing / shorten / add / remove scene) moves the target duration with the new cut.
    if (arr(plan.operations).some(o => ['pacing', 'timing', 'scene.shorten', 'scene.remove', 'scene.add'].includes(o?.op || o?.type))) {
      const newTotal = round1(episode.lines.reduce((s, l) => s + (Number(l.duration) || 0), 0));
      if (newTotal > 0) working.brief = clone(working.brief || project.brief);
      if (newTotal > 0) {
        working.brief.structured = { ...(working.brief.structured || project.brief.structured), durationSeconds: Math.round(clamp(newTotal, MIN_DURATION, MAX_DURATION)) };
      }
    }

    // QA check; one bounded repair cycle.
    let qa = await runQaFor(working, episode);
    if (!qa.ok) {
      const maxCycles = Math.max(1, working.provider.budgets?.maxRepairCycles ?? 2);
      for (let cycle = 0; cycle < maxCycles && !qa.ok; cycle++) {
        assertActive(ctx);
        const repaired = await repairQaFor(working, episode, qa);
        if (isObject(repaired?.creative)) working.creative = normalizeCreative(repaired.creative);
        const built = await buildEpisodeFor(working, ctx);
        episode = await applyGraphicsFor(working, await applySoundFor(working, built.episode));
        if (isObject(project.decisions?.manualOverlay)) {
          try { episode = applyManualOverlay(clone(episode), latestEpisode, project.decisions.manualOverlay, planOps); } catch { /* best effort */ }
        }
        episode = applyRevisionZoom(episode);
        qa = await runQaFor(working, episode);
        appendActivity(project, { type: 'progress', stage: 'qa.review', status: 'repair', message: `Revision QA pass ${cycle + 1}: ${qa.ok ? 'passed' : 'still checking'}` });
      }
    }
    if (!qa.ok) {
      throw errorWith(422, 'qa_failed', `The revised episode did not pass quality checks: ${arr(qa.issues).filter(i => i.severity !== 'warning').map(i => i.message || i.id || i.code).slice(0, 4).join('; ') || 'issues'}. The previous version is unchanged.`);
    }
    working.creative.qa = { ...(working.creative.qa || {}), review: qa, revision: true };
    working.creative.revisionPlan = { raw: plan, summary, changed, preserved, requestedAt: now() };

    // Save to network (respecting locks/protection).
    const saveResult = await saveEpisodeToNetwork(working, episode, { baseEpisode: latestEpisode });
    for (const w of arr(saveResult.warnings)) warnings.push(w);
    const savedEpisode = saveResult.episode;
    const unchanged = !saveResult.saved && !deepEqual(savedEpisode, latestEpisode) === false;
    if (!saveResult.saved && latestEpisode && deepEqual(savedEpisode, latestEpisode)) {
      // Nothing changed (e.g. all targeted tracks are locked): report clearly and keep state consistent.
      job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
      project.status = 'completed';
      project.lastError = null;
      if (arr(saveResult.skippedTracks).length) project.protectedReport = { tracks: saveResult.skippedTracks, at: now() };
      const note = arr(saveResult.skippedTracks).length
        ? `I could not apply that change because these tracks are locked/protected: ${saveResult.skippedTracks.join(', ')}. Nothing was overwritten — unlock them or ask for a different change.`
        : `That change had no visible effect on the episode, so nothing was overwritten.${warnings.length ? ` ${warnings.slice(0, 2).join(' ')}` : ''}`;
      appendActivity(project, { type: 'project', status: 'protected', message: note, data: { skippedTracks: saveResult.skippedTracks } });
      addMessage(project, { role: 'assistant', text: note, meta: { kind: 'revision', changed: [], preserved, warnings, skippedTracks: saveResult.skippedTracks } });
      persist(project);
      return;
    }

    const beforeCharacters = arr(project.creative.characters);
    project.creative = working.creative;
    project.brief = working.brief;
    project.episode = savedEpisode; project.episodeId = savedEpisode.id;
    if (Number.isFinite(saveResult.revision)) project.episodeRevision = saveResult.revision;
    if (arr(saveResult.skippedTracks).length) project.protectedReport = { tracks: saveResult.skippedTracks, at: now() };
    pushVersion(project, { label: `Revision: ${summary.slice(0, 70)}`, episode: clone(savedEpisode), creative: clone(project.creative), reason: 'revision' });
    project.storyboard = { ...(project.storyboard || {}), episodeId: project.episodeId, revision: -1 };
    project.lastError = null;
    job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
    project.status = 'completed';
    project.conversationSummary = `${project.creative.concept?.title || savedEpisode.title}: ${project.creative.concept?.logline || ''} Latest revision: ${summary}.`;
    const changedList = (changed.length ? changed.map(describeRevisionItem) : []).filter(Boolean);
    // The planner listed what it would not touch before any scene was rewritten.
    const kept = preserved.filter(item => !isObject(item) || (!rewriteIds.has(String(item.sceneId || '')) && !(rewriteIds.size && item.what === 'dialogue')));
    const sceneNumber = new Map(arr(working.creative.screenplay?.scenes).map((sc, i) => [sc.id, i + 1]));
    const preservedList = kept.map(item => (isObject(item) && /^scene:/.test(item.what || '') && sceneNumber.has(item.sceneId) ? `scene ${sceneNumber.get(item.sceneId)}` : describeRevisionItem(item))).filter(Boolean);
    const shownChanges = changedList.length ? changedList : [summary];
    appendActivity(project, { type: 'artifact', stage: 'revision.apply', status: 'done', message: `Updated episode: ${summary}`, data: { changed: shownChanges, preserved: preservedList, preservedEvidence: kept, affectedScenes: [...affectedScenes], warnings, protected: saveResult.skippedTracks } });
    const verification = verifyRevisionTookEffect({ request: text, planOps, before: { characters: beforeCharacters, episode: latestEpisode }, after: { characters: arr(working.creative.characters), episode: savedEpisode } });
    if (verification.misses.length) warnings.push(...verification.misses);
    const replyText = `Revision applied${saveResult.saved ? '' : ' locally'}: ${summary}.\nWhat changed: ${shownChanges.slice(0, 6).join('; ')}.` +
      (preservedList.length ? `\nPreserved: ${preservedList.slice(0, 5).join('; ')}.` : '') +
      (arr(saveResult.skippedTracks).length ? `\nLocked/protected tracks kept as they were: ${saveResult.skippedTracks.join(', ')}.` : '') +
      (verification.misses.length ? `\nRequested changes that did not take effect: ${verification.misses.join(' ')}` : '\nVerified: the requested changes are present in the saved episode.') +
      (warnings.length ? `\nNotes: ${warnings.slice(0, 3).join(' ')}` : '') +
      `\nA new version was saved (${project.versions.length} total); Undo restores “${project.versions[project.versionIndex - 1]?.label || 'the previous version'}”.`;
    addMessage(project, { role: 'assistant', text: replyText, meta: { kind: 'revision', changed: shownChanges, preserved: preservedList, preservedEvidence: kept, skippedTracks: saveResult.skippedTracks } });
    appendActivity(project, { type: 'project', status: 'completed', message: `Revision complete: ${summary}` });
    persist(project);
    await queuePreviewAfterChange(project);
  }

  async function queuePreviewAfterChange(project) {
    if (!project.episode || !renderer || typeof renderer.submit !== 'function') return;
    // Only auto-render preview when it is quick (short episode preview <= 15s) and budgets allow; failures are non-fatal.
    try {
      const total = project.episode.lines.reduce((s, l) => s + l.duration, 0);
      if (total > 300) return;
      const existing = arr(project.renders).filter(r => ['queued', 'running'].includes(r.status));
      if (existing.length >= 2) return;
      const record = queueRender(project, { kind: 'preview' }, { auto: true });
      appendActivity(project, { type: 'progress', stage: 'render.preview', status: 'queued', message: `Rendering an updated preview (${record.options.preset}, ${record.options.fps} fps, ${Math.round((record.options.end - record.options.start) * 10) / 10}s)…` });
      persist(project);
    } catch { /* non-fatal */ }
  }

  // ---- chat job ------------------------------------------------------------
  function answerProjectQuestion(project, text) {
    const q = String(text || '').toLowerCase();
    const ep = project.episode;
    const chars = arr(project.creative?.characters);
    const scenes = arr(project.creative?.screenplay?.scenes);
    const total = Math.round(arr(ep?.lines).reduce((s, l) => s + (Number(l.duration) || 0), 0) * 10) / 10;
    const title = project.creative?.concept?.title || ep?.title || project.title || 'this episode';
    if (/\b(ending|end|final scene|last scene)\b/.test(q) && ep) {
      const lastSceneId = ep.stage?.scenes?.at(-1)?.id;
      const last = arr(ep.lines).filter(l => l.sceneId === lastSceneId && String(l.text || '').trim()).slice(-3)
        .map(l => `${ep.cast[l.speaker] || 'Narrator'}: “${l.text}”`).join(' ');
      return `The final scene of “${title}” ends with ${last || 'a quiet final beat'}.`;
    }
    if (/\b(who|cast|characters?|starring)\b/.test(q)) {
      return `“${title}” stars ${chars.map(c => `${c.name} (${c.role || 'cast'})`).join(', ') || arr(ep?.cast).join(', ') || 'the original cast'}.`;
    }
    if (/\b(how long|duration|runtime|length)\b/.test(q)) {
      return `“${title}” runs ${total} seconds across ${scenes.length || ep?.stage?.scenes?.length || 0} scenes and ${ep?.lines?.length || 0} lines.`;
    }
    if (/\b(what changed|last version|which scenes?|version history|what'?s new)\b/.test(q)) {
      const versions = arr(project.versions);
      const latest = versions[project.versionIndex] || versions.at(-1);
      const sceneList = scenes.map((s, i) => `${i + 1}. ${s.title || s.id}`).join('; ') || arr(ep?.stage?.scenes).map((s, i) => `${i + 1}. ${s.name || s.id}`).join('; ');
      const lastScenes = Array.isArray(latest?.creativeSummary?.scenes) ? latest.creativeSummary.scenes.length : null;
      const lastChange = lastScenes !== null ? ` It has ${lastScenes} scene(s).` : '';
      return `The last version is “${latest?.label || 'Current draft'}”.${lastChange} Which scenes to look at: ${sceneList || 'no scenes yet'}.${project.creative?.concept?.logline ? ` Story: ${project.creative.concept.logline}` : ''}`;
    }
    if (/\b(what happens|plot|story|summary|about|synopsis)\b/.test(q)) {
      return `“${title}” — ${project.creative?.concept?.logline || 'an original short episode.'} Scenes: ${scenes.map((s, i) => `${i + 1}. ${s.title || s.id}`).join('; ') || 'none yet'}.`;
    }
    if (/\b(sound|music|audio|sfx)\b/.test(q)) {
      const cues = arr(ep?.soundCues);
      return `The episode has ${cues.length} non-speech sound cue(s) (${['ambience', 'music', 'sfx'].map(k => `${k}: ${cues.filter(c => c.kind === k).length}`).join(', ')}). Voice synthesis is disabled.`;
    }
    if (/\b(next|change|improve|edit|do)\b/.test(q)) {
      return 'You can ask me to make it funnier, shorten a scene, rewrite the ending, replace a scene, change a character\'s look, or adjust music and sound. Use Undo/Redo or the manual editor anytime.';
    }
    return `“${title}” is a ${total}-second episode with ${chars.length || arr(ep?.cast).length} character(s) and ${scenes.length || ep?.stage?.scenes?.length || 0} scene(s). ${project.creative?.concept?.logline || ''}`;
  }

  async function runChatJob(ctx) {
    const { project, job } = ctx;
    const request = ctx.request || job.request || {};
    const text = str(request.text ?? '', 4000);
    job.stage = 'assistant.reply'; job.updatedAt = now();
    // Pick up manual network edits before answering so the reply (and live
    // preview) reflect the latest saved episode, and keep them in a version.
    const latestNetwork = getLatestEpisode(project);
    if (latestNetwork && project.episode && !deepEqual(latestNetwork, project.episode)) {
      pushVersion(project, { label: 'Manual edits', episode: clone(latestNetwork), creative: clone(project.creative), reason: 'manual-sync' });
      project.episode = clone(latestNetwork);
      if (Number.isFinite(latestNetwork.revision)) project.episodeRevision = latestNetwork.revision;
      appendActivity(project, { type: 'progress', message: 'Found manual edits on the network; saved them as a version before answering.' });
      persistCtx(project, ctx);
    } else if (latestNetwork && !project.episode) project.episode = clone(latestNetwork);
    let reply = '';
    try {
      if (typeof deps.assistantReply === 'function') reply = await deps.assistantReply({ project, text });
      else if (project.provider.kind === 'mock') reply = answerProjectQuestion(project, text);
      else {
        const provider = await ensureProvider(project, ctx);
        const resp = await provider.complete({
          task: 'assistant.reply', role: 'assistant',
          onAttempt: traceFor(project, 'assistant.reply'),
          system: 'You are a warm, concise animation director. Answer questions about the current episode. Never claim that edits were made or that something was saved.',
          prompt: promptForDirectorTask('assistant.reply'), input: { question: text, questionText: text, text, summary: latestPlanList(project) },
          schema: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
          validate: v => { const s = typeof v === 'string' ? v : (isObject(v) ? (v.text ?? v.message ?? v.reply) : null); if (typeof s !== 'string' || !s.trim()) throw new Error('Expected reply text'); return true; },
          signal: ctx.signal, maxTokens: DIRECTOR_MAX_TOKENS,
        });
        recordUsage(project, 'assistant.reply', resp);
        const value = isObject(resp.value) ? (resp.value.text ?? resp.value.message ?? resp.value.reply) : resp.value;
        reply = str(value, 2000);
      }
    } catch (error) {
      if (isAbortError(error) || ctx.cancelRequested) throw cancelled();
      reply = assistantFallbackText({ question: text }, project);
    }
    assertActive(ctx);
    if (!reply) reply = assistantFallbackText({ question: text }, project);
    project.status = project.episode ? 'completed' : 'idle';
    job.status = 'completed'; job.error = null; job.stage = 'present'; job.updatedAt = now();
    addMessage(project, { role: 'assistant', text: reply, meta: { kind: 'chat' } });
    appendActivity(project, { type: 'message', status: 'assistant', message: reply.slice(0, 400) });
    persistCtx(project, ctx);
  }

  // ---- cancel / resume -----------------------------------------------------
  async function cancelProject(project) {
    const ctx = activeRun(project.id);
    let changed = false; const at = now();
    for (const r of arr(project.renders)) {
      if (!['queued', 'running'].includes(r.status)) continue;
      try { renderer?.cancel?.(r.rendererJobId); } catch { /* ignore */ }
      r.status = 'cancelled'; r.finishedAt = at; changed = true;
      if (project.preview?.renderId === r.id) project.preview = { renderId: r.id, status: 'cancelled', url: null };
    }
    if (ctx) {
      ctx.cancelRequested = true;
      try { ctx.controller.abort(); } catch { /* ignore */ }
      if (ctx.checkpointWaiter) { const w = ctx.checkpointWaiter; ctx.checkpointWaiter = null; try { w({ action: 'cancel' }); } catch { /* ignore */ } }
      await Promise.race([ctx.promise, new Promise(resolve => setTimeout(resolve, 1500))]);
      if (activeRun(project.id) === ctx) { ctx.stale = true; runs.delete(project.id); }
      if (project.job && project.job.id === ctx.job.id) {
        project.job.status = 'cancelled'; project.job.error = null; project.job.updatedAt = now();
      }
      for (const stage of project.stages) if (stage.status === 'running') { stage.status = 'cancelled'; stage.finishedAt = now(); stage.error = 'Cancelled'; }
      project.status = 'cancelled'; project.lastError = null;
      appendActivity(project, { type: 'project', status: 'cancelled', message: 'Cancelled. Completed work is kept — resume to continue.' });
      persist(project);
      return project;
    }
    if (changed) {
      project.status = project.status === 'completed' ? project.status : project.status;
      appendActivity(project, { type: 'render', status: 'cancelled', message: 'Cancelled active render(s)' });
      persist(project);
    }
    return project;
  }

  async function resumeProject(project, { stage, retry = false } = {}) {
    if (activeRun(project.id)) throw errorWith(409, 'job_running', 'A job is already running for this project.');
    if (!project.job) throw errorWith(409, 'nothing_to_resume', 'There is no production to resume yet.');
    if (stage !== undefined && stage !== null && stage !== '') {
      const stageId = String(stage);
      if (!STAGE_IDS.includes(stageId)) throw errorWith(400, 'invalid_stage', `Unknown stage "${stageId}"`);
      const st = project.stages.find(s => s.id === stageId);
      if (st.status === 'running') throw errorWith(409, 'stage_running', 'That stage is still running.');
      st.status = 'pending'; st.error = null; st.note = `Retry requested for ${STAGE_TITLES[stageId]}`; st.finishedAt = null;
    } else {
      if (project.status === 'completed' && !project.job.error) return { project, started: false, ctx: null };
      for (const s of project.stages) if (s.status === 'running') { s.status = 'pending'; s.error = null; s.finishedAt = null; }
    }
    for (const s of project.stages) if (!['succeeded', 'skipped'].includes(s.status)) s.attempts = 0;
    const kind = ['produce', 'revise', 'duplicate'].includes(project.job.kind) ? project.job.kind : null;
    if (!kind) throw errorWith(409, 'nothing_to_resume', 'There is nothing to resume for this job.');
    if (kind === 'revise' && !project.job.request?.text) throw errorWith(409, 'nothing_to_resume', 'The revision request is missing.');
    appendActivity(project, { type: 'project', status: 'resuming', message: stage ? `Retrying stage: ${STAGE_TITLES[stage] || stage}` : 'Resuming from the last completed stage' });
    project.status = 'running'; project.lastError = null;
    persist(project);
    const req = project.job.request || null;
    const ctx = startJob(project, kind === 'duplicate' ? 'produce' : kind, { resume: true, retryStage: stage || null, request: req }, req);
    return { project, started: true, ctx };
  }

  // ---- chat routing --------------------------------------------------------
  function classifyNoJob(project, text) {
    const lower = String(text || '').toLowerCase();
    if (/^(undo|undo that|roll ?back|revert|go back|previous version|restore( the)?( previous| last)? version)\b/.test(lower.trim())) return 'undo';
    if (/^(redo|reapply|restore that change)\b/.test(lower.trim())) return 'redo';
    if (/\b(library|reusable|save)\b/.test(lower) && /\bsave\b/.test(lower) && /\b(character|scene|asset|prop|library)\b/.test(lower)) return 'library_save';
    const hasEpisode = !!project.episode;
    if (!hasEpisode) {
      if (project.creative?.concept?.title || arr(project.stages).some(s => s.status === 'succeeded')) return 'produce_resume';
      return 'produce';
    }
    if (/\b(sequel|continuation|next episode|new episode|another episode|follow[- ]?up episode)\b/i.test(lower)) return 'sequel';
    const question = isQuestionBuiltin(text);
    if (question && !/\b(change|rewrite|replace|make|remove|add|cut|shorten|shorter|funnier|faster|slower|turn|fix|improve|redo|undo)\b/i.test(text)) return 'chat';
    const intent = detectRevisionIntentBuiltin(text);
    if (intent === 'undo') return 'undo';
    if (intent === 'redo') return 'redo';
    if (!intent && question) return 'chat';
    if (!intent && /\?$/.test(text.trim())) return 'chat';
    return 'revise';
  }

  async function librarySave(project, body = {}) {
    if (activeRun(project.id)) throw errorWith(409, 'job_running', 'Wait for the current job to finish before saving to the library.');
    if (!deps.library) throw errorWith(503, 'library_unavailable', 'The creative library is not available in this context.');
    const kind = ['character', 'scene', 'asset'].includes(body.kind) ? body.kind : 'character';
    const characters = arr(project.creative?.characters);
    const scenes = arr(project.creative?.screenplay?.scenes);
    const id = str(body.id, 80);
    let saved = null;
    const resMod = await RESOURCES();
    if (typeof resMod?.saveReusable === 'function') {
      try {
        const result = await resMod.saveReusable({
          kind, library: deps.library, scopes: ['edit'], project: clone(project), publish: false,
          character: kind === 'character' ? (characters.find(c => c.id === id || c.name.toLowerCase() === id.toLowerCase()) || characters[0]) : undefined,
          characters: kind === 'character' ? characters : undefined,
          scene: kind === 'scene' ? (scenes.find(s => s.id === id) || scenes[0]) : (id ? scenes.find(s => s.id === id) : undefined),
          asset: kind === 'asset' ? (id || 'prop') : undefined,
        });
        if (isObject(result) && result.ok && isObject(result.item)) {
          saved = { ...result.item, ...(result.reused ? { reused: true } : {}), revision: result.revision ?? result.item.revision ?? null };
        } else if (isObject(result) && result.error) {
          appendActivity(project, { type: 'progress', status: 'warning', message: `Library save helper fallback: ${String(result.error).slice(0, 140)}` });
        }
      } catch (error) {
        if (isAbortError(error)) throw error;
        appendActivity(project, { type: 'progress', status: 'warning', message: `Library save helper fallback: ${String(error.message || error).slice(0, 140)}` });
      }
    }
    if (!saved) {
      // Generic fallback: save a draft item through the checked library API.
      let item;
      if (kind === 'character') {
        const ch = characters.find(c => c.id === id || c.name.toLowerCase() === id.toLowerCase()) || characters[0];
        if (!ch) throw errorWith(409, 'nothing_to_save', 'No character is available to save yet.');
        item = { id: slugId(`char-${ch.name}`, 'character'), version: '1.0.0', type: 'character', name: ch.name, description: ch.description || '', data: { id: slugId(ch.id || ch.name, 'char'), name: ch.name } };
      } else if (kind === 'scene') {
        const sc = scenes.find(s => s.id === id) || scenes[0];
        if (!sc) throw errorWith(409, 'nothing_to_save', 'No scene is available to save yet.');
        item = { id: slugId(`scene-${project.id}-${sc.id}`, 'scene'), version: '1.0.0', type: 'scene', name: `${str(project.creative?.concept?.title, 40) || 'Scene'}: ${sc.title || sc.id}`.slice(0, 120), description: sc.summary || '', data: { id: slugId(sc.id, 'scene'), name: str(sc.title, 60) || sc.id, location: STAGE_LOCATIONS.includes(sc.location) ? sc.location : 'studio', lighting: ['day', 'dusk', 'night'].includes(sc.lighting) ? sc.lighting : 'day', placements: [], props: [] } };
      } else {
        item = { id: slugId(`asset-${project.id}-${id || 'look'}`, 'asset'), version: '1.0.0', type: 'other', name: str(id || project.creative?.visual?.style || 'Look', 80), data: { palette: arr(project.creative?.visual?.palette), style: project.creative?.visual?.style || '', mood: project.creative?.visual?.mood || '', sourceProject: project.id } };
      }
      let lastError = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const page = await deps.library(new URLSearchParams({ id: '__revision_probe__' }), null, []);
          const revision = Number(page?.revision) || 0;
          const result = await deps.library(new URLSearchParams(), { revision, action: 'save', item }, ['edit']);
          const savedItem = arr(result?.items).find(i => i.id === item.id && i.version === item.version) || null;
          saved = { ...(savedItem || { id: item.id, version: item.version, type: item.type, status: 'draft' }), status: savedItem?.status || 'draft' };
          break;
        } catch (error) { lastError = error; if (error?.status === 409) continue; break; }
      }
      if (!saved) throw errorWith(Number(lastError?.status) || 503, 'library_save_failed', `Could not save to the library: ${String(lastError?.message || lastError || 'unknown error')}`);
    }
    project.creative.library = { ...(project.creative.library || {}), lastSaved: { kind, id: slugId(body.id || saved.id || 'item', 'item'), at: now() } };
    appendActivity(project, { type: 'artifact', status: 'saved', message: `Saved ${kind} to the library: ${saved.name || saved.id} (${saved.status || 'draft'})`, data: { saved } });
    persist(project);
    return saved;
  }

  async function scheduleProject(project, body = {}) {
    if (activeRun(project.id)) throw errorWith(409, 'job_running', 'Wait for the current job to finish before scheduling.');
    if (!project.episode || !project.episodeId) throw errorWith(409, 'no_episode', 'Produce and save an episode before scheduling it.');
    const network = getNetwork ? getNetwork() : null;
    if (!network || !changeNetwork) throw errorWith(503, 'network_unavailable', 'The network is not available in this context.');
    const action = body.action === undefined ? 'add' : body.action;
    if (!['add', 'remove'].includes(action)) throw errorWith(400, 'invalid_action', 'action must be add or remove');
    const stationId = body.stationId || arr(network.stations).find(s => s.enabled)?.id;
    const station = arr(network.stations).find(s => s.id === stationId);
    if (!station) throw errorWith(404, 'station_missing', `Station "${stationId || ''}" was not found.`);
    // Ensure the episode is saved first.
    const latest = arr(network.episodes).find(e => e.id === project.episodeId);
    if (!latest) await saveEpisodeToNetwork(project, project.episode);
    let playlist = [...arr(station.playlist)];
    if (action === 'add') {
      if (!playlist.includes(project.episodeId)) {
        const slot = Number.isInteger(body.slot) ? clamp(body.slot, 0, playlist.length) : playlist.length;
        playlist.splice(slot, 0, project.episodeId);
      }
    } else playlist = playlist.filter(id => id !== project.episodeId);
    if (playlist.length > 500) throw errorWith(409, 'playlist_full', 'Station playlist is full.');
    const net = getNetwork();
    const next = changeNetwork({ revision: net.revision, operations: [{ type: 'station.save', station: { ...station, playlist } }] }, ['schedule'], 'creative-director');
    project.episodeRevision = project.episodeRevision ?? null;
    appendActivity(project, { type: 'artifact', status: action === 'add' ? 'scheduled' : 'unscheduled', message: action === 'add' ? `Scheduled on ${station.name} (${station.id})` : `Removed from ${station.name} (${station.id})` });
    persist(project);
    return { station: { id: station.id, name: station.name, playlist, scheduled: action === 'add' && playlist.includes(project.episodeId) }, revision: next?.revision ?? null };
  }

  async function createSequelProject(project, text, selection = {}) {
    const baseCharacters = arr(project.creative?.characters);
    const prev = project.creative?.concept || {};
    const prevTitle = prev.title || project.episode?.title || project.title || 'Previous episode';
    const chars = baseCharacters.map(c => `${c.name} (${c.role || 'cast'})`).join(', ');
    const lastScenes = arr(project.creative?.screenplay?.scenes).slice(-1);
    const endingLines = lastScenes.flatMap(sc => arr(sc.lines)).slice(-4).map(l => String(l.text || '').trim()).filter(Boolean).join(' / ');
    const raw = [
      `Sequel to “${prevTitle}” using the same characters and universe.`,
      text,
      `Continuity: same cast — ${chars || 'the original cast'}. Previous episode: ${str(prev.logline || prev.premise || '', 600)}`,
      endingLines ? `Where it left off: ${endingLines}` : '',
      'The new story must deal with the consequences of the previous episode while standing on its own.',
      project.brief?.raw ? `Original brief: ${project.brief.raw}` : '',
    ].filter(Boolean).join('\n').slice(0, 4000);
    const copyId = store.newId();
    const now = nowMs();
    const mode = project.mode || 'quick';
    const copy = normalizeProject({
      version: CONVERSATION_VERSION, id: copyId,
      title: `${prevTitle} — Sequel`.slice(0, 120), mode, status: 'idle', createdAt: now, updatedAt: now,
      brief: { raw, structured: normalizeStructured(undefined, raw) },
      provider: clone(project.provider), checkpoints: normalizeCheckpoints(mode), creative: { ...emptyCreative(), characters: clone(baseCharacters) },
      stages: normalizeStages(), usage: normalizeUsage(), conversationSummary: `Sequel to “${prevTitle}” with the same cast and continuity.`,
      decisions: { sequelOf: project.id, previousEpisodeId: project.episodeId || null },
    });
    store.create(copy);
    appendActivity(copy, { type: 'project', status: 'created', message: `Sequel project created from “${prevTitle}” — same characters and continuity · ${mode === 'quick' ? 'Quick Create' : mode === 'collaborative' ? 'Collaborative' : 'Full Control'} mode` });
    addMessage(copy, { role: 'system', text: `Continuing with a new episode using the same characters and universe as “${prevTitle}”.`, selection: {} });
    addMessage(copy, { role: 'user', text, selection });
    store.save(copy);
    const ctx = startJob(copy, 'produce', { variation: true, baseCharacters: clone(baseCharacters), variationOf: project.id, sequel: true, previousEpisodeId: project.episodeId || null, sourceBrief: project.brief?.raw || '' }, null);
    return { project: copy, job: ctx.job };
  }

  async function handleUserMessage(project, body = {}) {
    if (activeRun(project.id) && project.status === 'running' && false) throw errorWith(409, 'job_running', '');
    const text = str(body.text, 4000);
    if (!text) throw errorWith(400, 'invalid_message', 'Message text must be 1–4000 characters.');
    if (body.requestId !== undefined && (typeof body.requestId !== 'string' || body.requestId.length > 120)) throw errorWith(400, 'invalid_request_id', 'requestId must be a short string');
    const requestId = body.requestId ? `req:${body.requestId}` : null;
    if (requestId && isObject(project.requests[requestId])) {
      const prior = project.requests[requestId];
      const message = project.messages.find(m => m.id === prior.messageId) || null;
      return { project, job: project.job, message, turnId: prior.turnId, duplicate: true };
    }
    const selection = isObject(body.selection) ? body.selection : {};
    const at = now();
    project.controlSeq = (Number(project.controlSeq) || 0) + 1;
    const seq = project.controlSeq;
    const turnId = makeId('t');
    const message = addMessage(project, { role: 'user', text, selection, meta: { seq, turnId } });
    if (requestId) {
      project.requests[requestId] = { messageId: message.id, turnId, at };
      const keys = Object.keys(project.requests);
      if (keys.length > 200) for (const key of keys.slice(0, keys.length - 200)) delete project.requests[key];
    }
    appendActivity(project, { type: 'message', status: 'user', message: text.slice(0, 500), data: { messageId: message.id, turnId } });

    const active = activeRun(project.id);
    const pending = pendingCheckpoint(project);
    const awaiting = pending && (
      project.status === 'awaiting_checkpoint' || active?.job.status === 'awaiting_checkpoint' ||
      (project.job && ['interrupted', 'awaiting_input', 'cancelled'].includes(project.status))
    );
    if (awaiting) {
      const reply = parseCheckpointReply(text);
      if (reply) {
        if (project.job === null) project.job = message ? project.job : project.job;
        const res = await applyCheckpoint(project, pending, reply.action, reply.action === 'change' ? (reply.feedback || text) : '');
        if (!res.pending && !active) persist(project);
        return { project, job: project.job, message, turnId, checkpoint: pending, action: reply.action };
      }
      if (active) {
        // A question while paused at a checkpoint: record it as steering and answer briefly without unpausing.
        project.steering.push({ seq, text, at, selection, messageId: message.id });
        persist(project);
        return { project, job: active.job, message, turnId, steering: true };
      }
    }

    if (active) {
      // Steering: applied at the next stage/scene boundary, never restarts completed work.
      project.steering.push({ seq, text, at, selection, messageId: message.id });
      message.meta = { ...(message.meta || {}), steering: true };
      project.job.updatedAt = now();
      persist(project);
      return { project, job: active.job, message, turnId, steering: true };
    }

    const intent = classifyNoJob(project, text);
    if (intent === 'undo') {
      await restoreVersion(project, project.versionIndex - 1);
      return { project, job: project.job, message, turnId, kind: 'undo' };
    }
    if (intent === 'redo') {
      await restoreVersion(project, project.versionIndex + 1);
      return { project, job: project.job, message, turnId, kind: 'redo' };
    }
    if (intent === 'library_save') {
      let kind = 'character';
      if (/\bscene\b/i.test(text)) kind = 'scene';
      else if (/\b(asset|prop|look|style)\b/i.test(text)) kind = 'asset';
      const saved = await librarySave(project, { kind });
      addMessage(project, { role: 'assistant', text: `Saved the ${kind} to the creative library as “${saved.name || saved.id}” (${saved.status || 'draft'}).`, meta: { kind: 'library', saved } });
      appendActivity(project, { type: 'message', status: 'assistant', message: `Saved ${kind} to the library.` });
      persist(project);
      return { project, job: project.job, message, turnId, kind: 'library_save', saved };
    }
    if (intent === 'chat') {
      const ctx = startJob(project, 'chat', {}, { text, selection });
      return { project, job: ctx.job, message, turnId, kind: 'chat' };
    }
    if (intent === 'sequel') {
      const seq = await createSequelProject(project, text, selection);
      return { project: seq.project, job: seq.job, message: seq.project.messages.at(-1) || message, turnId, kind: 'sequel', sourceProjectId: project.id };
    }
    if (intent === 'produce' || intent === 'produce_resume') {
      if (intent === 'produce') {
        project.brief = normalizeBrief(text, {});
        project.creative = normalizeCreative({});
        project.episode = null; project.episodeId = null; project.episodeRevision = null;
        project.storyboard = { file: null, frames: [], updatedAt: 0 };
        project.preview = { renderId: null, status: null, url: null };
        project.stages = normalizeStages();
        if (project.job) project.job = null;
      } else {
        project.steering.push({ seq, text, at, selection, messageId: message.id });
        message.meta = { ...(message.meta || {}), steering: true };
        if (!project.brief.raw) project.brief = normalizeBrief(text, {});
      }
      persist(project);
      const ctx = startJob(project, 'produce', { resume: intent === 'produce_resume' }, null);
      return { project, job: ctx.job, message, turnId, kind: 'produce' };
    }
    // revision
    const ctx = startJob(project, 'revise', {}, { text, selection, messageId: message.id });
    return { project, job: ctx.job, message, turnId, kind: 'revise' };
  }

  // ---- project CRUD --------------------------------------------------------
  async function duplicateProject(project, body = {}) {
    if (activeRun(project.id)) throw errorWith(409, 'job_running', 'Wait for the current job to finish before duplicating.');
    const variation = !!body.variation;
    const cloneId = store.newId();
    const src = clone(project);
    const now = nowMs();
    const baseCharacters = arr(project.creative?.characters);
    const newEpisodeId = project.episodeId ? `${project.episodeId.slice(0, 70)}-${cloneId.slice(-4)}` : null;
    const copy = normalizeProject({
      ...src,
      id: cloneId, title: `${project.title || project.creative?.concept?.title || 'Episode'}${variation ? ' — variation' : ' (copy)'}`.slice(0, 120),
      status: variation ? 'idle' : (project.episode ? 'completed' : 'idle'),
      createdAt: now, updatedAt: now,
      episodeId: variation ? null : newEpisodeId,
      creative: variation ? { ...normalizeCreative({}), characters: clone(baseCharacters) } : clone(project.creative),
      episode: variation ? null : (project.episode ? { ...clone(project.episode), id: newEpisodeId } : null),
      episodeRevision: null, storyboard: { file: null, frames: [], updatedAt: 0 }, preview: { renderId: null, status: null, url: null },
      renders: [],
      versions: variation ? [] : arr(project.versions).map(v => ({ ...clone(v), id: makeId('v'), ...(v.episode ? { episode: { ...clone(v.episode), id: newEpisodeId } } : {}) })),
      versionIndex: variation ? 0 : project.versionIndex, undoStack: [], redoStack: [],
      messages: clone(project.messages), activity: [], activitySeq: 0, steering: [], requests: {}, job: null, lastError: null,
      usage: normalizeUsage(), stages: variation ? normalizeStages() : normalizeStages(project.stages),
      checkpoints: normalizeCheckpoints(project.mode, { enabled: project.checkpoints.enabled, state: variation ? {} : project.checkpoints.state }),
      brief: clone(project.brief), protected: clone(project.protected), conversationSummary: clone(project.conversationSummary),
    });
    store.create(copy);
    appendActivity(copy, { type: 'project', status: 'duplicated', message: variation ? 'Created a variation with the same characters and universe' : 'Project duplicated' });
    store.save(copy);
    if (variation) {
      const raw = `Create a fresh variation of “${project.creative?.concept?.title || project.title}” using the same characters and universe. Keep the same cast and tone, but tell a new story with a different twist. Original brief: ${project.brief.raw}`;
      copy.brief = normalizeBrief(raw, project.brief.structured);
      const ctx = startJob(copy, 'produce', { variation: true, baseCharacters: clone(baseCharacters), variationOf: project.id }, null);
      return { project: copy, job: ctx.job };
    }
    return { project: copy };
  }

  async function createProject(body = {}) {
    if (!isObject(body)) throw errorWith(400, 'invalid_body', 'Expected a JSON object.');
    const mode = body.mode === undefined ? 'quick' : normalizeMode(body.mode, null);
    if (!mode) throw errorWith(400, 'invalid_mode', 'mode must be quick, collaborative or full_control');
    if (body.provider !== undefined && !isObject(body.provider)) throw errorWith(400, 'invalid_provider', 'provider must be an object {kind, model?, budgets?}');
    const providerInput = isObject(body.provider) ? body.provider : {};
    const kind = providerInput.kind === undefined ? 'model' : providerInput.kind;
    if (!['model', 'mock'].includes(kind)) throw errorWith(400, 'invalid_provider', 'provider.kind must be "model" or "mock". Use "mock" explicitly for the built-in demo writer.');
    let model; let features = {};
    if (kind === 'mock') {
      model = str(providerInput.model, 160) || 'mock:builtin-demo';
      features = { structured: true, tools: false, vision: false, contextTokens: 128000, jsonMode: true, wire: 'mock' };
    } else {
      const readiness = await modelReadiness({ provider: { model: providerInput.model } });
      if (!readiness.configured) {
        throw errorWith(400, 'provider_not_configured', readiness.message, { guidance: { action: 'configure_model_or_choose_mock', settings: 'GET/PUT /api/settings', mockKind: 'mock' } });
      }
      model = readiness.selected; features = readiness.features;
    }
    const now = nowMs();
    const id = store.newId();
    const checkpoints = normalizeCheckpoints(mode, body.checkpoints);
    const project = normalizeProject({
      version: CONVERSATION_VERSION, id, title: str(body.title, 120), mode, status: 'idle', createdAt: now, updatedAt: now,
      brief: { raw: '', structured: normalizeStructured(undefined, '') },
      provider: { kind, model, features, budgets: providerInput.budgets },
      checkpoints, creative: emptyCreative(), stages: normalizeStages(), usage: normalizeUsage(),
    });
    if (body.preset || body.creativeControls || body.visionMode) {
      project.creative.creativeControls = body.preset
        ? applyCreativePreset(body.preset, body.creativeControls || {})
        : normalizeCreativeControls({ ...(body.creativeControls || {}), ...(body.visionMode ? { visionMode: body.visionMode } : {}) });
      project.creative.vision = { mode: project.creative.creativeControls.visionMode };
    }
    store.create(project);
    appendActivity(project, { type: 'project', status: 'created', message: `Project created — ${mode === 'quick' ? 'Quick Create' : mode === 'collaborative' ? 'Collaborative' : 'Full Control'} mode · ${providerStatusLabel(project.provider)}` });
    store.save(project);
    const briefText = str(typeof body.brief === 'string' ? body.brief : (isObject(body.brief) ? body.brief.raw : ''), 4000);
    if (briefText) await handleUserMessage(project, { text: briefText, selection: {}, requestId: body.requestId });
    return project;
  }

  function getProjectOr404(id) {
    const project = store.get(id);
    if (!project) throw errorWith(404, 'project_not_found', `Project "${id}" was not found.`);
    return project;
  }

  async function patchProject(project, body = {}) {
    if (!isObject(body)) throw errorWith(400, 'invalid_body', 'Expected a JSON object.');
    if (body.mode !== undefined) {
      if (!PROJECT_MODES.includes(body.mode)) throw errorWith(400, 'invalid_mode', 'mode must be quick, collaborative or full_control');
      const prevMode = project.mode; project.mode = body.mode;
      if (body.mode === 'quick') {
        for (const id of arr(project.checkpoints.enabled)) if (['pending', 'changes'].includes(project.checkpoints.state[id])) project.checkpoints.state[id] = 'approved';
        project.checkpoints = { enabled: [], state: {} };
        const ctx = activeRun(project.id);
        if (ctx && ctx.job.status === 'awaiting_checkpoint' && ctx.checkpointWaiter) {
          const resolve = ctx.checkpointWaiter; ctx.checkpointWaiter = null;
          ctx.job.status = 'running'; project.status = 'running';
          appendActivity(project, { type: 'checkpoint', status: 'approved', message: 'Switched to Quick Create — continuing production' });
          resolve({ action: 'approve', feedback: '', auto: true });
        }
      } else if (body.checkpoints === undefined) {
        const enabled = new Set(project.checkpoints.enabled);
        for (const id of DEFAULT_CHECKPOINTS[body.mode]) {
          enabled.add(id);
          if (!(id in project.checkpoints.state)) {
            const st = project.stages.find(s => s.id === CHECKPOINT_STAGE[id]);
            project.checkpoints.state[id] = st && st.status === 'succeeded' ? 'approved' : 'pending';
          }
        }
        project.checkpoints = { enabled: CHECKPOINT_IDS.filter(id => enabled.has(id)), state: project.checkpoints.state };
        if (prevMode !== 'quick' && body.mode === 'full_control') {
          for (const id of DEFAULT_CHECKPOINTS.full_control) if (!(id in project.checkpoints.state)) project.checkpoints.state[id] = 'pending';
        }
      }
      appendActivity(project, { type: 'project', status: 'mode', message: `Mode set to ${body.mode === 'full_control' ? 'Full Control' : body.mode === 'collaborative' ? 'Collaborative' : 'Quick Create'}` });
    }
    if (body.checkpoints !== undefined) {
      const raw = isObject(body.checkpoints) ? body.checkpoints : { enabled: body.checkpoints };
      if (!Array.isArray(raw.enabled)) throw errorWith(400, 'invalid_checkpoints', 'checkpoints.enabled must be an array of checkpoint ids');
      const bad = raw.enabled.filter(id => !CHECKPOINT_IDS.includes(id));
      if (bad.length) throw errorWith(400, 'invalid_checkpoints', `Unknown checkpoint(s): ${bad.join(', ')}`);
      const enabled = uniqueStrings(raw.enabled, CHECKPOINT_IDS.length).filter(id => CHECKPOINT_IDS.includes(id));
      const state = {};
      for (const id of enabled) {
        if (isObject(raw.state) && raw.state[id] !== undefined) state[id] = normalizeCheckpointState(id, raw.state[id]);
        else if (project.checkpoints.state?.[id] !== undefined && body.mode === undefined) state[id] = project.checkpoints.state[id];
        else {
          const st = project.stages.find(s => s.id === CHECKPOINT_STAGE[id]);
          state[id] = st && st.status === 'succeeded' ? 'approved' : 'pending';
        }
      }
      project.checkpoints = { enabled, state };
      const ctx = activeRun(project.id);
      if (ctx && ctx.job.status === 'awaiting_checkpoint' && ctx.checkpointWaiter) {
        const waitingId = ctx.job.stage?.startsWith('checkpoint:') ? ctx.job.stage.slice('checkpoint:'.length) : null;
        if (waitingId && (!project.checkpoints.enabled.includes(waitingId) || project.checkpoints.state[waitingId] !== 'pending')) {
          const resolve = ctx.checkpointWaiter; ctx.checkpointWaiter = null; ctx.job.status = 'running'; project.status = 'running';
          resolve({ action: 'approve', feedback: '', auto: true });
        }
      }
    }
    if (body.title !== undefined) {
      const title = str(body.title, 120);
      if (!title) throw errorWith(400, 'invalid_title', 'title must be 1–120 characters');
      project.title = title;
    }
    if (body.provider !== undefined) {
      if (!isObject(body.provider)) throw errorWith(400, 'invalid_provider', 'provider must be an object');
      const current = project.provider;
      const kind = body.provider.kind ?? current.kind;
      if (!['model', 'mock'].includes(kind)) throw errorWith(400, 'invalid_provider', 'provider.kind must be model or mock');
      let model = kind === 'mock' ? (str(body.provider.model, 160) || 'mock:builtin-demo') : (str(body.provider.model, 160) || (current.kind === 'model' ? current.model : ''));
      let features = isObject(body.provider.features) ? body.provider.features : undefined;
      if (kind === 'model') {
        if (body.provider.model || kind !== current.kind) {
          const readiness = await modelReadiness({ provider: { model } });
          if (!readiness.configured) throw errorWith(400, 'provider_not_configured', readiness.message);
          model = readiness.selected; features = features || readiness.features;
        } else features = features || current.features;
      }
      project.provider = normalizeProvider({
        kind, model, features,
        routing: isObject(body.provider.routing) ? body.provider.routing : current.routing,
        budgets: isObject(body.provider.budgets) ? { ...current.budgets, ...body.provider.budgets } : current.budgets,
      });
      const ctx = activeRun(project.id); if (ctx) ctx.provider = null;
      appendActivity(project, { type: 'project', status: 'provider', message: `Provider set to ${providerStatusLabel(project.provider)}` });
    }
    if (body.protected !== undefined) {
      if (!isObject(body.protected)) throw errorWith(400, 'invalid_protected', 'protected must be an object {characters, scenes, episodeTracks}');
      project.protected = normalizeProtected({ ...project.protected, ...body.protected });
      for (const key of ['characters', 'scenes', 'episodeTracks']) if (body.protected[key] !== undefined && !Array.isArray(body.protected[key])) throw errorWith(400, 'invalid_protected', `protected.${key} must be an array of ids`);
    }
    if (body.autoResume !== undefined) project.autoResume = !!body.autoResume;
    project.updatedAt = nowMs();
    persist(project);
    if (body.autoResume === true && ['interrupted', 'failed', 'cancelled'].includes(project.status) && project.job && !activeRun(project.id)) {
      try { await resumeProject(project, {}); } catch (error) { appendActivity(project, { type: 'progress', status: 'warning', message: `Auto-resume not started: ${String(error.message || error).slice(0, 140)}` }); persist(project); }
    }
    return project;
  }

  // ---- media helpers -------------------------------------------------------
  function parseRange(header, size) {
    if (typeof header !== 'string') return null;
    const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
    if (!m) return null;
    let start; let end;
    if (m[1] === '' && m[2] === '') return null;
    if (m[1] === '') { const suffix = Number(m[2]); if (!Number.isFinite(suffix) || suffix <= 0) return null; start = Math.max(0, size - suffix); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= size) return { invalid: true };
    return { start, end };
  }

  async function buildPackage(project) {
    const renders = arr(project.renders).map(r => ({ id: r.id, kind: r.kind, status: r.status, options: r.options, manifest: r.manifest, url: r.url }));
    return {
      version: CONVERSATION_VERSION,
      project: { ...projectSummary(project), title: project.title, provider: { kind: project.provider.kind, model: project.provider.model, label: providerStatusLabel(project.provider) } },
      brief: project.brief,
      concept: project.creative.concept,
      outline: project.creative.outline,
      characters: project.creative.characters,
      screenplay: project.creative.screenplay,
      visual: project.creative.visual,
      sceneDirections: project.creative.sceneDirections,
      sound: project.creative.sound,
      graphics: project.creative.graphics,
      qa: project.creative.qa,
      episode: project.episode,
      usage: project.usage,
      telemetrySummary: telemetrySummary(project),
      versions: arr(project.versions).map(v => ({ id: v.id, label: v.label, at: v.at, reason: v.reason })),
      renders,
      manifests: renders.filter(r => r.manifest).map(r => ({ renderId: r.id, kind: r.kind, ...r.manifest })),
      exportedAt: new Date().toISOString(),
    };
  }

  // ---- HTTP handler --------------------------------------------------------
  function sendJson(res, status, data) {
    const body = JSON.stringify(data);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
  }
  function methodNotAllowed(res, allow) {
    res.setHeader?.('Allow', allow.join(', '));
    sendJson(res, 405, { error: `Method not allowed. Allowed: ${allow.join(', ')}`, code: 'method_not_allowed' });
  }

  async function handler(req, res, url, body = {}) {
    const method = req.method;
    const p = url.pathname;
    const reply = (status, data) => sendJson(res, status, data);
    try {
      if (p === '/api/creative/status') {
        if (method !== 'GET') return methodNotAllowed(res, ['GET']);
        const payload = await catalogPayload();
        const selectedModel = arr(payload.models).find(m => m.id === payload.selected) || null;
        const configured = !!payload.configured;
        return reply(200, {
          ok: true, version: CONVERSATION_VERSION, voice: 'disabled',
          provider: {
            configured, selected: payload.selected || null, kind: configured ? 'model' : 'none', model: payload.selected || null,
            features: isObject(selectedModel?.features) ? selectedModel.features : {}, modelCount: arr(payload.models).length,
          },
          mock: { kind: 'mock', label: 'Built-in demo writer (mock)', available: true },
          projects: store.count(), endpoints: ENDPOINTS,
        });
      }
      if (p === '/api/creative/providers') {
        if (method !== 'GET') return methodNotAllowed(res, ['GET']);
        const payload = await catalogPayload();
        return reply(200, payload);
      }
      if (p === '/api/creative/projects') {
        if (method === 'GET') {
          const out = [];
          for (const project of store.list()) {
            if (syncRenders(project)) persist(project);
            out.push(projectSummary(project));
          }
          out.sort((a, b) => b.updatedAt - a.updatedAt);
          return reply(200, { projects: out });
        }
        if (method === 'POST') {
          const project = await createProject(isObject(body) ? body : {});
          return reply(201, project);
        }
        return methodNotAllowed(res, ['GET', 'POST']);
      }
      const match = /^\/api\/creative\/projects\/([A-Za-z0-9_-]{1,96})(?:\/(.*))?$/.exec(p);
      if (!match) return reply(404, { error: 'Unknown creative route', code: 'not_found' });
      const id = match[1];
      const rest = match[2] || '';
      if (rest === 'media' || rest.startsWith('media/')) {
        // handled below with project lookup
      }
      const project = getProjectOr404(id);

      if (rest === '') {
        if (method === 'GET') {
          if (syncRenders(project)) persist(project);
          if (url.searchParams.has('sinceActivity')) {
            const since = Number(url.searchParams.get('sinceActivity'));
            const activity = summarizeActivity(project, Number.isFinite(since) ? since : 0);
            return reply(200, { project: { ...clone(project), activity: [] }, activity, sinceActivity: Number.isFinite(since) ? since : 0 });
          }
          return reply(200, project);
        }
        if (method === 'PATCH') {
          const updated = await patchProject(project, body);
          return reply(200, updated);
        }
        if (method === 'DELETE') {
          const active = activeRun(project.id);
          if (active && url.searchParams.get('cancel') !== '1') return reply(409, { error: 'Project is running. Cancel first or delete with ?cancel=1.', code: 'job_running' });
          if (active) await cancelProject(project);
          store.delete(project.id);
          return reply(200, { ok: true, deleted: project.id });
        }
        return methodNotAllowed(res, ['GET', 'PATCH', 'DELETE']);
      }
      if (rest === 'scene-cast' && method === 'POST') {
        if (!isObject(body)) return reply(400, {error:'Expected a cast edit.'});
        const catalog = body.base !== undefined ? await deps.assets?.catalogWithAvailability?.() : null;
        // Re-read after catalog I/O. No asynchronous gap between CAS and commit.
        const current = getProjectOr404(id);
        if (activeRun(id) || !current.episode || current.status !== 'completed') return reply(409, {error:'Finish production before editing the cast.'});
        const network = getNetwork();
        const latest = network.episodes.find(e=>e.id===current.episodeId);
        if (body.episodeRevision !== current.episodeRevision || !deepEqual(latest,current.episode)) return reply(409,{error:'The episode has newer edits. Reload Create before editing the cast.'});
        const edit = editSceneCast(current,body,catalog);
        let episode;
        try { episode = validateNetworkEpisode(edit.episode); }
        catch (error) { return reply(422,{error:error.message}); }
        const locks = arr(current.protected?.episodeTracks).concat(arr(getLocks?.()).filter(l=>l.kind==='episode' && l.id===current.episodeId).map(l=>l.track));
        if (locks.some(k=>k==='all' || !deepEqual(episodeTrackValue(latest,k),episodeTrackValue(episode,k)))) return reply(409,{error:'This edit would change a locked track.'});
        const next = changeNetwork({revision:network.revision,operations:[{type:'episode.save',episode}]}, ['edit','editorial'],'creative-director');
        current.episode = episode;
        current.episodeRevision = next.revision;
        current.creative = edit.creative;
        current.preview = {renderId:null,status:null,url:null};
        current.storyboard = {...current.storyboard,revision:-1};
        current.versions.splice(current.versionIndex+1);
        pushVersion(current,{label:edit.label,episode,creative:current.creative,reason:'manual-sync'});
        appendActivity(current,{type:'artifact',status:'done',message:edit.label});
        persist(current);
        return reply(200,{project:current,actorId:edit.actorId,message:edit.label});
      }
      if (rest === 'messages/clear' && method === 'POST') {
        if (activeRun(id)) return reply(409,{error:'Wait for the Director to finish or stop the job before clearing chat.'});
        if (body?.lastMessageId !== (project.messages.at(-1)?.id ?? null)) return reply(409,{error:'New messages arrived. Reload before clearing chat.'});
        project.messages = [];
        persist(project);
        return reply(200,project);
      }
      if (rest === 'messages' && method === 'POST') {
        if (!isObject(body)) return reply(400, { error: 'Expected a JSON object', code: 'invalid_body' });
        const result = await handleUserMessage(project, body);
        return reply(202, {
          project: result.project, job: result.job, message: result.message, turnId: result.turnId,
          ...(result.steering ? { steering: true } : {}), ...(result.kind ? { kind: result.kind } : {}),
          ...(result.duplicate ? { duplicate: true } : {}),
        });
      }
      if (rest === 'cancel' && method === 'POST') {
        const updated = await cancelProject(project);
        return reply(200, updated);
      }
      if ((rest === 'resume' || rest === 'retry') && method === 'POST') {
        const result = await resumeProject(project, { stage: isObject(body) ? body.stage : undefined, retry: rest === 'retry' });
        return reply(202, result.project);
      }
      if (rest === 'checkpoint' && method === 'POST') {
        if (!isObject(body)) return reply(400, { error: 'Expected a JSON object', code: 'invalid_body' });
        const cpId = body.id;
        if (!CHECKPOINT_IDS.includes(cpId)) return reply(400, { error: 'id must be one of ' + CHECKPOINT_IDS.join(', '), code: 'invalid_checkpoint' });
        const resCp = await applyCheckpoint(project, cpId, body.action, body.feedback || '');
        return reply(200, project);
      }
      if (rest === 'undo' && method === 'POST') {
        const result = await restoreVersion(project, project.versionIndex - 1);
        return reply(200, result);
      }
      if (rest === 'redo' && method === 'POST') {
        const result = await restoreVersion(project, project.versionIndex + 1);
        return reply(200, result);
      }
      if (rest === 'versions') {
        if (method === 'GET') return reply(200, { versions: project.versions, versionIndex: project.versionIndex, undoStack: project.undoStack, redoStack: project.redoStack });
        if (method === 'POST') {
          if (activeRun(project.id)) return reply(409, { error: 'Wait for the current job to finish before saving a version.', code: 'job_running' });
          if (!project.episode) return reply(409, { error: 'There is no episode to snapshot yet.', code: 'no_episode' });
          const label = str(isObject(body) ? body.label : '', 120) || `Version ${project.versions.length + 1}`;
          const version = pushVersion(project, { label, episode: project.episode, creative: project.creative, reason: 'revision' });
          if (project.versions.length > 40) project.versions.splice(0, project.versions.length - 40);
          project.versionIndex = project.versions.length - 1;
          project.undoStack = project.versions.slice(0, -1).map(v => v.id); project.redoStack = [];
          appendActivity(project, { type: 'artifact', status: 'version', message: `Saved version: ${label}` });
          persist(project);
          return reply(201, { project, version });
        }
        return methodNotAllowed(res, ['GET', 'POST']);
      }
      if (rest === 'duplicate' && method === 'POST') {
        const result = await duplicateProject(project, isObject(body) ? body : {});
        return reply(result.job ? 202 : 201, result);
      }
      if (rest === 'render' && method === 'POST') {
        if (!isObject(body)) return reply(400, { error: 'Expected a JSON object', code: 'invalid_body' });
        if (activeRun(project.id)) return reply(409, { error: 'Wait for the current job to finish before rendering.', code: 'job_running' });
        const record = queueRender(project, body, { auto: false });
        persist(project);
        return reply(202, { project, render: record });
      }
      if (rest.startsWith('media/') && method === 'GET') {
        const renderId = decodeURIComponent(rest.slice('media/'.length));
        if (syncRenders(project)) persist(project);
        const record = arr(project.renders).find(r => r.id === renderId);
        if (!record) return reply(404, { error: 'Unknown render', code: 'render_not_found' });
        if (record.status !== 'done') return reply(404, { error: `Render is not ready (${record.status})`, code: 'render_not_ready' });
        const file = renderer?.file?.(record.rendererJobId);
        if (!file || !fs.existsSync(file)) return reply(404, { error: 'Render file is not available', code: 'render_missing' });
        const stat = fs.statSync(file);
        const range = parseRange(req.headers?.range, stat.size);
        if (range?.invalid) {
          res.writeHead(416, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Range': `bytes */${stat.size}`, 'Cache-Control': 'no-store' });
          return res.end(JSON.stringify({ error: 'Requested range not satisfiable', code: 'invalid_range' }));
        }
        const start = range ? range.start : 0; const end = range ? range.end : stat.size - 1;
        const headers = {
          'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
          'Content-Length': end - start + 1,
          'Content-Disposition': `inline; filename="${record.kind === 'preview' ? 'preview' : 'episode'}.mp4"`,
          ...(range ? { 'Content-Range': `bytes ${start}-${end}/${stat.size}` } : {}),
        };
        res.writeHead(range ? 206 : 200, headers);
        return fs.createReadStream(file, { start, end }).on('error', () => { try { res.destroy(); } catch { /* ignore */ } }).pipe(res);
      }
      if (rest === 'captions.srt' && method === 'GET') {
        if (!project.episode) return reply(404, { error: 'No episode has been produced yet.', code: 'no_episode' });
        const options = {};
        for (const key of ['start', 'end']) if (url.searchParams.has(key) && Number.isFinite(Number(url.searchParams.get(key)))) options[key] = Number(url.searchParams.get(key));
        let srt;
        try { srt = episodeSubtitles(project.episode, options); } catch (error) { return reply(400, { error: String(error.message || error), code: 'invalid_captions' }); }
        const bodyOut = srt || '';
        res.writeHead(200, { 'Content-Type': 'application/x-subrip; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="captions.srt"', 'Content-Length': Buffer.byteLength(bodyOut) });
        return res.end(bodyOut);
      }
      if (rest === 'frame.png' && method === 'GET') {
        if (!project.episode) return reply(404, { error: 'No episode has been produced yet.', code: 'no_episode' });
        if (!renderer || typeof renderer.frame !== 'function') return reply(503, { error: 'Frame rendering is not available in this context.', code: 'render_unavailable' });
        const total = project.episode.lines.reduce((s, l) => s + (Number(l.duration) || 0), 0);
        let t = url.searchParams.has('t') ? Number(url.searchParams.get('t')) : null;
        const sceneId = url.searchParams.get('sceneId');
        if ((t === null || t === undefined) && sceneId) {
          let acc = 0; let found = null;
          for (const line of project.episode.lines) { if (line.sceneId === sceneId) { found = { start: acc, end: acc + line.duration }; break; } acc += line.duration; }
          if (!found) return reply(404, { error: `Scene "${sceneId}" was not found in the saved episode.`, code: 'scene_not_found' });
          t = Math.round(((found.start + found.end) / 2) * 100) / 100;
        }
        if (t === null || !Number.isFinite(t)) return reply(400, { error: 'Query parameter t (seconds) or sceneId is required.', code: 'invalid_time' });
        if (t < 0 || t >= total) return reply(400, { error: `t must be within 0 and ${total}s`, code: 'invalid_time' });
        const preset = ['720p', '1080p', 'vertical', 'square'].includes(url.searchParams.get('preset')) ? url.searchParams.get('preset') : '720p';
        let png;
        try { png = await renderer.frame(project.episode, creativeStation(), t, { preset, start: 0, end: total }); }
        catch (error) { return reply(422, { error: `Frame could not be rendered: ${String(error.message || error).slice(0, 300)}`, code: 'frame_failed' }); }
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store', 'Content-Length': png.length });
        return res.end(png);
      }
      if (rest === 'storyboard.png' && method === 'GET') {
        if (!project.episode) return reply(404, { error: 'No episode has been produced yet.', code: 'no_episode' });
        try { await generateStoryboard(project); } catch (error) { return reply(503, { error: `Storyboard could not be rendered: ${String(error.message || error).slice(0, 300)}`, code: 'storyboard_failed' }); }
        persist(project);
        const file = project.storyboard?.file ? store.artifactPath(project.id, project.storyboard.file) : null;
        if (!file || !fs.existsSync(file)) return reply(404, { error: 'Storyboard image is not available.', code: 'storyboard_missing' });
        const stat = fs.statSync(file);
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store', 'Content-Length': stat.size });
        return fs.createReadStream(file).pipe(res);
      }
      if (rest === 'package' && method === 'GET') {
        const pack = await buildPackage(project);
        const bodyOut = JSON.stringify(pack, null, 2);
        const fileName = `${slugId(project.creative?.concept?.title || project.title || project.id, 'episode')}.package.json`;
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="${fileName}"` });
        return res.end(bodyOut);
      }
      if (rest === 'library/save' && method === 'POST') {
        if (!isObject(body)) return reply(400, { error: 'Expected a JSON object', code: 'invalid_body' });
        const saved = await librarySave(project, body);
        return reply(200, { project, saved });
      }
      if (rest === 'schedule' && method === 'POST') {
        const result = await scheduleProject(project, isObject(body) ? body : {});
        return reply(200, { project, ...result });
      }
      return reply(404, { error: 'Unknown creative route', code: 'not_found' });
    } catch (error) {
      if (res.headersSent) { try { res.end(); } catch { /* ignore */ } return; }
      const status = Number.isInteger(error?.status) ? error.status : (error?.code === 'cancelled' ? 409 : 500);
      let message = String(error?.message || error || 'Unknown error');
      try {
        const settings = await getSettings(); const catalog = await getCatalog(settings);
        message = redactSecrets(message, collectSecrets(catalog, settings, env));
      } catch { /* best effort */ }
      if (!res.headersSent) sendJson(res, status, {
        error: message, ...(error?.code ? { code: error.code } : {}), ...(isObject(error?.guidance) ? { guidance: error.guidance } : {}),
      });
    }
  }

  // Auto-resume projects that opted in and were interrupted before this process started.
  queueMicrotask(() => {
    for (const project of store.list()) {
      if (project.autoResume && ['interrupted', 'failed', 'cancelled'].includes(project.status) && project.job && !runs.has(project.id)) {
        resumeProject(project, {}).catch(error => {
          appendActivity(project, { type: 'progress', status: 'warning', message: `Auto-resume not started: ${String(error.message || error).slice(0, 140)}` });
          try { persist(project); } catch { /* ignore */ }
        });
      }
    }
  });

  // Expose a few helpers for tests / other server modules without widening the HTTP surface.
  handler.store = store;
  handler.createProject = createProject;
  handler.duplicate = duplicateProject;
  handler.getProject = id => store.get(id);
  handler.handleMessage = handleUserMessage;
  handler.cancel = cancelProject;
  handler.resume = resumeProject;
  handler.patch = patchProject;
  handler.whenIdle = async (projectId, timeoutMs = 15000) => {
    const start = Date.now();
    for (;;) {
      const ctx = activeRun(projectId);
      if (!ctx) return store.get(projectId);
      if (Date.now() - start > timeoutMs) throw new Error('Timed out waiting for creative job');
      await Promise.race([ctx.promise, new Promise(resolve => setTimeout(resolve, 40))]);
    }
  };
  handler.deps = deps;
  return handler;
}
