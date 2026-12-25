// Integration helpers that wire Wave 1+2 creative libraries into the
// Conversational Director and Production Swarm without rewriting authored work.

import { createCharacterVoiceProfile, buildDialogueWritingGuidance, analyzeDialogueQuality } from './character-voice.mjs';
import {
  createStoryBible, createCausalOutline, selectDraftingStrategy, buildSequenceContextHandoff,
} from './story-development.mjs';
import { getGenreRecipe, resolveGenreRecipeId } from './genre-recipes.mjs';
import {
  compileScreenplayToEpisode, migrateLegacyScreenplay,
} from './canonical-screenplay.mjs';
import { planScenePerformance, evaluateRuntimeFit } from './performance-timing.mjs';
import { solveSceneBlocking } from './spatial-blocking.mjs';
import { planSceneCinematography } from './camera-director.mjs';
import { validateShotContinuity } from './coverage.mjs';
import { inspectVisual, inspectMultimodal, sha256Hex, hashRenderedFrame } from './visual-critic.mjs';
import { runVisualRepairLoop, selectInspectionFrames } from './visual-repair-loop.mjs';
import {
  normalizeVisionConfig, visionModeAllowsInspection, visionModeAllowsRepair,
} from './vision-provider.mjs';
import { isStageDirectionText } from './conv-writing.mjs';
import { normalizeCreativeControls } from './creative-controls.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const arr = v => (Array.isArray(v) ? v : []);
const text = v => (typeof v === 'string' ? v.trim() : '');

export function isSilentBrief(brief = '', structured = {}, concept = {}) {
  const blob = [
    brief, structured.genre, structured.tone, structured.humor, structured.humour,
    concept.genre, concept.tone, concept.logline, concept.premise, concept.kind,
  ].filter(Boolean).join(' ');
  const recipeId = matchGenreRecipeId(blob, structured.genre || concept.genre);
  return recipeId === 'silent_visual_comedy'
    || /\b(silent(?:\s+visual)?(?:\s+comedy)?|visual comedy|physical comedy|mime|pantomime|wordless)\b/i.test(blob);
}

export function matchGenreRecipeId(brief = '', genre = '') {
  const direct = resolveGenreRecipeId(genre) || resolveGenreRecipeId(String(genre || '').replace(/\s+/g, '_'));
  if (direct) return direct;
  const blob = `${genre} ${brief}`.toLowerCase();
  if (/\b(silent(?:\s+visual)?(?:\s+comedy)?|visual comedy|physical comedy|mime|pantomime|wordless)\b/.test(blob)) {
    return 'silent_visual_comedy';
  }
  if (/\b(mockumentary)\b/.test(blob)) return 'mockumentary';
  if (/\b(documentary|historical)\b/.test(blob)) return 'historical_documentary';
  if (/\b(news)\b/.test(blob)) return 'news_report';
  if (/\b(mystery|detective|whodunit)\b/.test(blob)) return 'mystery';
  if (/\b(sci-?fi|science fiction)\b/.test(blob)) return 'science_fiction';
  if (/\b(interview)\b/.test(blob)) return 'interview';
  if (/\b(panel|debate)\b/.test(blob)) return 'panel_discussion';
  if (/\b(late[- ]night|talk show)\b/.test(blob)) return 'late_night_talk_show';
  if (/\b(kids|children)\b/.test(blob)) return 'childrens_adventure';
  if (/\b(educat|explain)\b/.test(blob)) return 'educational_explainer';
  if (/\b(workplace)\b/.test(blob)) return 'workplace_comedy';
  if (/\b(sketch)\b/.test(blob)) return 'sketch_comedy';
  if (/\b(drama)\b/.test(blob)) return 'character_drama';
  if (/\b(comedy|sitcom|funny)\b/.test(blob)) return 'sitcom';
  return resolveGenreRecipeId(genre) || 'sitcom';
}

export function voiceProfilesFromCharacters(characters = []) {
  return arr(characters).map(character => createCharacterVoiceProfile({
    characterId: character.id || character.characterId,
    name: character.name,
    vocabularyAndRegister: character.voice || character.vocabularyAndRegister || '',
    conversationalRhythm: character.personality || '',
    wants: character.want || character.wants || '',
    flaws: character.flaw || character.flaws || '',
    humourStyle: character.humourStyle || character.humor || '',
    backgroundAndExperience: character.description || character.appearance || '',
  }));
}

// Contracts are derived. Reuse one only while the material it was derived from is
// unchanged; the first prompt runs before a concept or cast exists.
const contractKey = value => sha256Hex(JSON.stringify(value ?? null)).slice(0, 16);

export function ensureCreativeContracts(project = {}) {
  const creative = isObj(project.creative) ? project.creative : {};
  const brief = project.brief?.raw || creative.brief?.raw || '';
  const structured = project.brief?.structured || creative.brief?.structured || {};
  const characters = arr(creative.characters);
  const recipeId = matchGenreRecipeId(brief, structured.genre || creative.concept?.genre);
  const recipe = getGenreRecipe(recipeId);
  const concept = creative.concept || {};
  const keys = {
    voices: contractKey(characters.map(c => [c.id, c.name, c.role, c.personality, c.description, c.voice, c.want, c.flaw])),
    bible: contractKey([concept.title, concept.logline, concept.premise, concept.conflict, concept.stakes, concept.tone, concept.resolution, structured, recipeId, characters.map(c => [c.id, c.name, c.want, c.flaw])]),
    outline: contractKey([recipeId, arr(creative.outline?.scenes).map(s => [s.id, s.title, s.summary, s.purpose])]),
  };
  const previous = isObj(creative.contractKeys) ? creative.contractKeys : null;
  const fresh = name => previous?.[name] === keys[name];
  const voiceProfiles = fresh('voices') && arr(creative.voiceProfiles).length
    ? creative.voiceProfiles
    : voiceProfilesFromCharacters(characters);
  const storyBible = fresh('bible') && creative.storyBible?.kind === 'StoryBible'
    ? creative.storyBible
    : createStoryBible({
      title: creative.concept?.title || project.title,
      genre: recipeId,
      logline: creative.concept?.logline,
      premise: creative.concept?.premise,
      conflict: creative.concept?.conflict || structured.centralEvent,
      stakes: creative.concept?.stakes,
      tone: creative.concept?.tone || structured.tone,
      resolution: creative.concept?.resolution || structured.ending,
      characters,
    });
  const causalOutline = fresh('outline') && creative.causalOutline?.kind === 'CausalOutline'
    ? creative.causalOutline
    : (arr(creative.outline?.scenes).length
      ? createCausalOutline({
        genre: recipeId,
        scenes: arr(creative.outline.scenes).map(scene => ({
          id: scene.id,
          title: scene.title,
          purpose: scene.summary || scene.purpose,
          sceneTurn: scene.summary,
        })),
      })
      : null);
  const drafting = selectDraftingStrategy({
    sceneCount: arr(creative.outline?.scenes).length || structured.sceneCount,
    durationSeconds: structured.durationSeconds,
  });
  creative.voiceProfiles = voiceProfiles;
  creative.storyBible = storyBible;
  creative.contractKeys = keys;
  if (causalOutline) creative.causalOutline = causalOutline;
  creative.genreRecipe = recipe ? { id: recipe.id, title: recipe.title, allowsZeroSpokenDialogue: recipe.allowsZeroSpokenDialogue === true } : { id: recipeId };
  creative.draftingStrategy = drafting;
  project.creative = creative;
  return { creative, recipe, recipeId, voiceProfiles, storyBible, causalOutline, drafting };
}

export function dialoguePromptExtras(project = {}, input = {}) {
  const ensured = ensureCreativeContracts(project);
  // The scene writer already receives these in its structured input. Saying them
  // again in prose costs tokens and lets the two copies disagree.
  const inInput = { voices: arr(input.characters).length > 0, recipe: isObj(input.genreRecipe), question: Boolean(input.storyBible?.centralQuestion), scene: isObj(input.scene) };
  const guidance = buildDialogueWritingGuidance({
    ...(inInput.voices ? {} : { characters: ensured.voiceProfiles, profiles: ensured.voiceProfiles }),
    scene: inInput.scene && inInput.voices ? undefined : input.scene,
    stylisticExceptions: isSilentBrief(project.brief?.raw, project.brief?.structured, project.creative?.concept)
      ? ['silent comedy', 'physical comedy']
      : [],
  });
  const recipe = ensured.recipe;
  const recipeLines = recipe && !inInput.recipe
    ? [
      `Genre recipe: ${recipe.title || recipe.id}.`,
      recipe.dialogue?.summary || recipe.dialogue?.intent || '',
      ...(arr(recipe.dialogue?.principles).slice(0, 4)),
    ].filter(Boolean)
    : [];
  return {
    ...ensured,
    guidance,
    prompt: [guidance.prompt, recipeLines.join(' ')].filter(Boolean).join('\n'),
    centralQuestion: inInput.question ? '' : ensured.storyBible?.centralQuestion || '',
  };
}

export function precedingDialogueTurns(scenes = [], upToIndex = 0) {
  const turns = [];
  for (const scene of arr(scenes).slice(0, upToIndex)) {
    for (const line of arr(scene.lines)) {
      turns.push({
        sceneId: scene.id,
        speaker: line.speaker,
        text: line.silent ? '' : (line.text || ''),
        action: line.action || '',
        duration: line.duration,
      });
    }
  }
  return turns;
}

export function sceneWriteContext(project, { sceneIndex, outline, writtenScenes }) {
  const extras = dialoguePromptExtras(project, { scene: outline?.[sceneIndex] });
  const preceding = precedingDialogueTurns(writtenScenes, sceneIndex);
  const handoff = extras.drafting.strategy === 'hierarchical_sequence_handoff' || sceneIndex > 0
    ? buildSequenceContextHandoff({
      sequenceIndex: sceneIndex,
      storyBible: extras.storyBible,
      causalOutline: extras.causalOutline,
      precedingDialogueTurns: preceding,
    })
    : null;
  return {
    draftingStrategy: extras.drafting,
    storyBible: extras.storyBible,
    causalOutline: extras.causalOutline,
    genreRecipe: extras.recipe,
    voiceProfiles: extras.voiceProfiles,
    dialogueGuidance: extras.guidance.prompt,
    precedingDialogueTurns: preceding,
    sequenceHandoff: handoff,
    fullContextDraft: extras.drafting.strategy === 'single_head_writer_full_context',
  };
}

// Drops empty fields, which tell a writer nothing.
function compact(value) {
  if (Array.isArray(value)) { const out = value.map(compact).filter(v => v !== undefined); return out.length ? out : undefined; }
  if (isObj(value)) {
    const out = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, compact(v)]).filter(([, v]) => v !== undefined));
    return Object.keys(out).length ? out : undefined;
  }
  return value === null || value === undefined || value === '' ? undefined : value;
}

// One entry per character: who they are and how they sound. Rig ids, casting
// cards and matching notes are for the stage, not the writer.
export function writerCharacters(characters = [], voiceProfiles = []) {
  const voices = new Map(arr(voiceProfiles).map(v => [v.characterId, v]));
  return arr(characters).map(c => {
    const known = [c.name, c.role, c.description, c.personality, c.appearance].map(v => text(String(v ?? '')));
    const { characterId, name, ...profile } = voices.get(c.id) || {};
    const voice = compact(Object.fromEntries(Object.entries(profile).filter(([, v]) => typeof v !== 'string' || !known.includes(v.trim()))));
    return compact({ id: c.id, name: c.name, role: c.role, description: c.description, personality: c.personality, appearance: c.appearance, emotion: c.emotion, voice });
  });
}

/**
 * The structured input for one scene.write call. Each fact appears once: the
 * story bible, the voices (on their characters), the turns already written and
 * any protected dialogue.
 */
export function sceneWriteInput(project, context, { sceneIndex, outline, targetSeconds }) {
  const creative = project.creative || {}, concept = creative.concept || {}, bible = context.storyBible || {};
  const scene = outline[sceneIndex];
  const inBible = new Set([bible.audienceHook, bible.specificPremiseElement, bible.stakes, bible.centralQuestion, bible.endingOrDiscovery, bible.whatChanges].filter(Boolean));
  const conceptRest = Object.fromEntries(Object.entries(concept).filter(([key, v]) => ['title', 'genre', 'tone'].includes(key) || !(typeof v === 'string' && inBible.has(v))));
  const shared = new Set([bible.centralQuestion, bible.stakes].filter(Boolean));
  const storyBible = { ...bible, characterObjectives: arr(bible.characterObjectives).map(o => compact({ ...o, opposingPressure: shared.has(o.opposingPressure) ? '' : o.opposingPressure })) };
  if (storyBible.stakes === storyBible.centralQuestion) delete storyBible.stakes;
  if (storyBible.whatChanges === storyBible.endingOrDiscovery) delete storyBible.whatChanges;
  const causal = new Map(arr(context.causalOutline?.scenes).map(c => [c.sceneId, c]));
  const planned = arr(outline).map((s, i) => {
    const c = causal.get(s.id) || {}, link = text(c.causalLinkToNext), word = /^(therefore|but|because|so|meanwhile)\b/i.exec(link)?.[1];
    return compact({
      id: s.id, title: s.title, location: s.location, lighting: s.lighting,
      ...(i === sceneIndex ? { current: true } : { summary: s.summary, cast: s.cast }),
      // "therefore" or "but" is the whole of what the causal outline adds.
      leadsToNext: word && arr(outline)[i + 1]?.summary && link.includes(arr(outline)[i + 1].summary.replace(/[.!?]+$/, '')) ? word.toLowerCase() : link,
      beats: c.beats, participants: c.participants,
      sceneTurn: c.sceneTurn && c.sceneTurn !== s.summary ? c.sceneTurn : undefined,
    });
  });
  const { storyBible: _b, causalOutline: _c, precedingDialogueTurns: _t, precedingDialogueText: _x, kind: _k, sequenceIndex: _i, ...state } = context.sequenceHandoff || {};
  const { kind: _kind, ...recipe } = context.genreRecipe || {};
  return {
    brief: project.brief?.raw, structured: project.brief?.structured, concept: conceptRest,
    characters: writerCharacters(creative.characters, context.voiceProfiles),
    outline: { scenes: planned }, scene: { ...scene, index: sceneIndex }, sceneIndex, sceneCount: outline.length, targetSeconds,
    storyBible, genreRecipe: compact(recipe),
    precedingDialogueTurns: arr(context.precedingDialogueTurns).map(turn => compact(turn)),
    ...(compact(state) ? { storyState: compact(state) } : {}),
    ...(arr(creative.protected?.dialogue).length ? { protectedDialogue: creative.protected.dialogue } : {}),
  };
}

export function spokenTextOf(line = {}) {
  const direct = text(line.text) || text(line.dialogue) || text(line.say) || text(line.line);
  if (direct) return direct;
  const action = text(line.action);
  const speaker = line.speaker ?? line.character ?? line.characterId ?? line.actor;
  const hasSpeaker = speaker != null && speaker !== '' && speaker !== -1;
  if (hasSpeaker && action && !isStageDirectionText(action) && /[A-Za-z]/.test(action)) return action;
  return '';
}

export function lineIsSilent(line = {}) {
  const spoken = spokenTextOf(line);
  const speaker = line.speaker ?? line.character ?? line.characterId ?? line.actor;
  const hasSpeaker = speaker != null && speaker !== '' && speaker !== -1;
  // A valid speaker plus spoken text/dialogue is never demoted to a silent action.
  if (hasSpeaker && spoken && !isStageDirectionText(spoken)) return false;
  if (line.silent === true) return true;
  if (line.kind === 'silent_action' || line.kind === 'intentional_pause' || line.kind === 'visual_event') return true;
  if (!spoken) return true;
  // Spoken camera directions with no separate action still become silent beats.
  if (isStageDirectionText(spoken) && !text(line.action)) return true;
  return false;
}

const round1 = v => Math.round(Number(v) * 10) / 10;

export function compileAuthoredScreenplay(screenplay, actors = []) {
  const canonical = screenplay?.version
    ? screenplay
    : migrateLegacyScreenplay({
      title: screenplay?.title,
      characters: actors,
      scenes: arr(screenplay?.scenes || screenplay),
    });
  return compileScreenplayToEpisode(canonical, { actors });
}

export function presentationLinesFromCompiled(compiled, sceneIdMap = null) {
  const grouped = [];
  for (const cue of arr(compiled?.lines)) {
    const sceneId = sceneIdMap?.get(cue.sceneId) || cue.sceneId;
    const text = cue.silent ? '' : String(cue.text || '');
    const prev = grouped.at(-1);
    if (
      prev
      && prev.turnId === cue.turnId
      && prev.silent !== true
      && cue.silent !== true
      && `${prev.text} ${text}`.trim().length <= 240
    ) {
      prev.text = `${prev.text} ${text}`.trim();
      prev.duration = Math.max(1, Math.min(30, round1((Number(prev.duration) || 0) + (Number(cue.duration) || 0))));
      continue;
    }
    const line = {
      speaker: cue.unresolvedSpeaker ? -1 : cue.speaker,
      actorId: cue.unresolvedSpeaker ? null : cue.actorId,
      sceneId,
      text,
      authoredText: cue.authoredText,
      duration: Math.max(1, Math.min(30, Number(cue.duration) || 3)),
      shot: 'auto',
      silent: cue.silent === true,
      turnId: cue.turnId,
      cueId: cue.cueId,
    };
    if (cue.action) line.action = String(cue.action).slice(0, 200);
    if (cue.protected === true) line.protected = true;
    if (cue.silent) {
      line.silent = true;
      line.text = '';
      line.speaker = -1;
      line.actorId = null;
    }
    grouped.push(line);
  }
  return grouped;
}

function mapShot(shotType) {
  if (shotType === 'wide' || shotType === 'group_shot') return 'wide';
  return 'auto';
}

export function applyStoryBlockingAndCamera(stageScene, lines, { recipe = {}, approved = {}, applyCamera = true } = {}) {
  const approvedPlacements = arr(approved.placements);
  const placements = approvedPlacements.length
    ? approvedPlacements.map(p => ({ ...p }))
    : arr(stageScene.placements).map(p => ({ ...p }));
  const sourceProps = arr(stageScene.props).length ? arr(stageScene.props) : arr(approved.props);
  const solved = solveSceneBlocking({
    ...stageScene,
    placements,
    props: sourceProps,
  });
  if (approvedPlacements.length) {
    const locked = new Map(approvedPlacements.map(p => [p.actorId || p.id, p]));
    solved.placements = solved.placements.map(p => {
      const keep = locked.get(p.actorId || p.id);
      return keep ? { ...p, ...keep, locked: true } : p;
    });
  }
  const originalPlacements = new Map(arr(stageScene.placements).map(p => [p.actorId || p.id, p]));
  solved.placements = arr(solved.placements).map((placement, index) => {
    const original = originalPlacements.get(placement.actorId || placement.id) || stageScene.placements?.[index] || {};
    const next = { ...original, ...placement, actorId: original.actorId || placement.actorId || placement.id };
    // The solver can prepend a doorway key at the same instant as the exit it
    // belongs to. The stage rejects that path, which used to cost the whole build.
    if (Array.isArray(next.path) && next.path.some((key, i) => i > 0 && key.at <= next.path[i - 1].at)) {
      if (original.path) next.path = original.path; else delete next.path;
    }
    return next;
  }).filter(placement => placement.actorId);
  const originalProps = new Map(sourceProps.map((prop, index) => [prop.id || `prop-${index}`, prop]));
  solved.props = arr(solved.props).map((prop, index) => {
    const original = originalProps.get(prop.id) || sourceProps[index] || {};
    return {
      ...original,
      ...prop,
      id: original.id || prop.id,
      kind: original.kind || prop.kind,
      art: original.art || prop.art,
      label: original.label ?? prop.label,
    };
  }).filter(prop => prop.id && prop.kind);
  if (!solved.props.length && sourceProps.length) solved.props = sourceProps;
  const sceneLines = arr(lines).filter(line => line.sceneId === stageScene.id);
  const timeline = planScenePerformance({ id: stageScene.id, lines: sceneLines });
  const cameraPlan = approved.cameraPlan || planSceneCinematography(
    { ...stageScene, lines: sceneLines, placements: solved.placements, props: solved.props },
    { placements: solved.placements, props: solved.props },
    timeline,
    recipe,
  );
  const continuity = validateShotContinuity(cameraPlan, { placements: solved.placements, actors: solved.placements });
  if (applyCamera) {
    const shots = arr(cameraPlan.shots);
    sceneLines.forEach((line, index) => {
      const shot = shots.find(item => arr(item.lineIndices).includes(index)) || shots[Math.min(index, shots.length - 1)];
      if (!shot) return;
      line.shot = mapShot(shot.shotType);
      line.zoom = Number.isFinite(shot.zoom) ? shot.zoom : (line.zoom ?? 1.05);
      const validFocus = arr(shot.focus).filter(id => id != null && id !== -1 && id !== '-1' && String(id).trim());
      if (validFocus.length) line.focus = validFocus;
      else if (Array.isArray(line.focus)) line.focus = line.focus.filter(id => id != null && id !== -1 && id !== '-1');
      if (shot.camera) line.camera = shot.camera;
    });
  }
  return {
    scene: {
      ...stageScene,
      placements: solved.placements,
      props: solved.props,
      blocking: solved.blocking,
    },
    cameraPlan,
    continuity,
    timeline,
  };
}

export function authoredDialogueCorpus(scenes = []) {
  return arr(scenes).flatMap(scene => arr(scene.lines).map(line => ({
    sceneId: scene.id,
    speaker: line.speaker,
    text: line.text || '',
    action: line.action || '',
    silent: line.silent === true,
  })));
}

export function dialogueQualityReport(project = {}) {
  const extras = ensureCreativeContracts(project);
  return analyzeDialogueQuality({
    scenes: arr(project.creative?.screenplay?.scenes),
    characters: extras.voiceProfiles,
    profiles: extras.voiceProfiles,
    stylisticExceptions: isSilentBrief(project.brief?.raw, project.brief?.structured, project.creative?.concept)
      ? ['silent comedy']
      : [],
  });
}

export function runtimeFitReport(project = {}) {
  return evaluateRuntimeFit({
    scenes: arr(project.creative?.screenplay?.scenes),
    targetDuration: project.brief?.structured?.durationSeconds,
  }, { targetSeconds: project.brief?.structured?.durationSeconds, voiceEnabled: false });
}

export function protectedDialogueIntact(beforeScenes, afterScenes) {
  const before = authoredDialogueCorpus(beforeScenes).filter(line => line.text);
  const after = authoredDialogueCorpus(afterScenes);
  for (const line of before) {
    const match = after.find(item => item.sceneId === line.sceneId && item.text === line.text);
    if (!match) return false;
    if (line.speaker && match.speaker && String(line.speaker) !== String(match.speaker) && match.silent) return false;
  }
  return true;
}

export function resolveVisionConfig({ visionConfig = {}, project = {}, settings = {} } = {}) {
  const rawControls = project.creativeControls || project.creative?.creativeControls || null;
  const controls = rawControls ? normalizeCreativeControls(rawControls) : null;
  const explicit = isObj(visionConfig) ? visionConfig : {};
  const projectVision = isObj(project.vision) ? project.vision
    : isObj(project.creative?.vision) ? project.creative.vision
      : isObj(project.provider?.vision) ? project.provider.vision
        : {};
  const settingsVision = isObj(settings?.vision) ? settings.vision : {};
  const mode = explicit.mode || explicit.visionMode
    || projectVision.mode || projectVision.visionMode
    || controls?.visionMode
    || settingsVision.mode || settingsVision.visionMode
    || settings?.visionMode
    || undefined;
  return normalizeVisionConfig({
    ...settingsVision,
    ...projectVision,
    ...explicit,
    ...(mode ? { mode } : {}),
    routing: explicit.routing || projectVision.routing || controls?.roleRouting || settingsVision.routing || {},
  });
}

// Spread a small frame budget over the whole episode: every scene once (its
// midpoint, latest scenes included), then the riskiest remaining moments.
export function inspectionTimes(episode = {}, limit = 4) {
  const max = Math.max(1, Math.round(Number(limit) || 1));
  const { samples } = selectInspectionFrames(episode);
  const spread = list => (list.length <= max ? list
    : Array.from({ length: max }, (_, i) => list[Math.round(i * (list.length - 1) / Math.max(1, max - 1))]));
  const picked = spread(samples.filter(s => s.reason === 'scene_midpoint'));
  for (const reason of ['camera_extreme', 'visual_reveal', 'prop_interaction', 'important_expression', 'subtitle_overlay']) {
    for (const sample of samples.filter(s => s.reason === reason).reverse()) {
      if (picked.length >= max) break;
      if (picked.every(p => Math.abs(p.t - sample.t) > 0.5)) picked.push(sample);
    }
  }
  return picked.sort((a, b) => a.t - b.t).map(s => ({ t: s.t, sceneId: s.sceneId ?? null, reason: s.reason }));
}

export async function inspectEpisodeVisuals({
  episode, project = {}, frames = [], visionInspector = null, visionEvidence = [],
  visionConfig = {}, renderFrames = null, settings = {},
} = {}) {
  const config = resolveVisionConfig({ visionConfig, project, settings });
  if (config.mode === 'disabled' || !visionModeAllowsInspection(config.mode)) {
    const visual = inspectVisual(episode, project, { frames });
    return {
      ...visual,
      reviewKind: 'geometry-only',
      visionModelUsed: false,
      status: 'geometry_only_reviewed',
    };
  }

  let rendered = arr(frames);
  if (!rendered.length && typeof renderFrames === 'function') {
    rendered = arr(await renderFrames(episode, project));
  }

  const canInspect = rendered.length && (typeof visionInspector === 'function' || arr(visionEvidence).length);
  if (!canInspect) {
    const visual = inspectVisual(episode, project, { frames: rendered });
    return {
      ...visual,
      reviewKind: 'geometry-only',
      visionModelUsed: false,
      status: 'geometry_only_reviewed',
    };
  }

  if (visionModeAllowsRepair(config.mode) && typeof visionInspector === 'function') {
    const loop = await runVisualRepairLoop({
      episode,
      project,
      // Repairs are only provable on frames rendered from the repaired episode.
      renderFrames: typeof renderFrames === 'function' ? renderFrames : async () => rendered,
      visionInspector: rememberInspections(visionInspector),
      frames: rendered,
      visionEvidence,
      mode: config.mode === 'review_only' ? 'review_only' : 'review_and_repair',
      maxIterations: 2,
    });
    const used = loop.visionModelUsed === true;
    return {
      ...loop,
      findings: loop.unresolvedDefects,
      visionModelUsed: used,
      reviewKind: used ? (loop.reviewKind || 'vision-model') : 'geometry-only',
      status: used ? (loop.status || 'vision_model_reviewed') : 'geometry_only_reviewed',
    };
  }

  const visual = await inspectMultimodal(episode, project, {
    frames: rendered,
    visionInspector,
    visionEvidence,
  });
  return {
    ...visual,
    visionModelUsed: visual.visionModelUsed === true,
    reviewKind: visual.visionModelUsed === true ? visual.reviewKind : 'geometry-only',
    status: visual.visionModelUsed === true ? visual.status : 'geometry_only_reviewed',
  };
}

// Re-rendering after a repair leaves most frames byte-identical; pay only for new ones.
function rememberInspections(inspector) {
  const seen = new Map();
  return async (request = {}) => {
    const frames = arr(request.frames);
    const hashes = frames.map(frame => hashRenderedFrame(frame));
    const missing = frames.filter((_, i) => !hashes[i] || !seen.has(hashes[i]));
    const result = missing.length ? await inspector({ ...request, frames: missing }) : {};
    const returned = Array.isArray(result) ? result : arr(result?.evidence ?? result?.visionEvidence);
    for (const item of returned) if (item?.imageHash) seen.set(String(item.imageHash), item);
    const evidence = [...new Set(hashes)].map(hash => seen.get(hash)).filter(Boolean);
    return { ...(isObj(result) ? result : {}), evidence, visionModelUsed: evidence.length > 0 };
  };
}

export function hashFrameBytes(bytes) {
  return sha256Hex(bytes);
}

export { analyzeDialogueQuality, evaluateRuntimeFit, normalizeCreativeControls };
