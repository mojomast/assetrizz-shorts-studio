// Accessible creative controls, progressive-disclosure presets, conversational
// creative operations, and public Observatory sanitization.
// Pure and deterministic: no I/O, clocks, randomness or model calls.
// Human and agent callers share the same structured, editable, undoable ops.
// Speech synthesis stays disabled (`voiceEnabled: false`).

export const CREATIVE_CONTROLS_VERSION = 1;

export const VISION_MODES = Object.freeze([
  "disabled",
  "automatic",
  "required",
  "review_only",
  "review_and_repair",
]);

export const VISION_REVIEW_STATUSES = Object.freeze([
  "multimodal_verified",
  "geometry_only_reviewed",
  "awaiting_visual_review",
]);

export const ROLE_ROUTING_KEYS = Object.freeze([
  "writing",
  "creative_review",
  "asset_selection",
  "visual_direction",
  "final_multimodal_inspection",
]);

export const WRITING_STYLES = Object.freeze([
  "plain",
  "natural",
  "witty",
  "dramatic",
  "documentary",
  "news",
  "poetic",
  "childlike",
  "silent",
]);

export const NUMERIC_CONTROL_KEYS = Object.freeze([
  "dialogueDensity",
  "conversationalNaturalism",
  "narrativeComplexity",
  "comedyIntensity",
  "subtext",
  "emotionalIntensity",
  "pacing",
  "silenceAndReactionFrequency",
  "characterConsistency",
  "cinematicMovement",
  "visualReviewDepth",
  "revisionEffort",
  "qualityVsSpeed",
  "productionBudget",
]);

export const CREATIVE_CONTROL_KEYS = Object.freeze([
  "writingStyle",
  ...NUMERIC_CONTROL_KEYS,
  "visionMode",
  "roleRouting",
  "sfxEnabled",
  "musicEnabled",
]);

export const CREATIVE_OPERATION_TYPES = Object.freeze([
  "extend_scene_conflict",
  "revise_turn_with_subtext",
  "revise_ending_twist",
  "add_comedic_reaction_hold",
  "inspect_vision_finding",
  "edit_prop_transform_and_anchor",
  "lock_dialogue_and_replan_camera",
  "persist_character_voice_profile",
]);

export const INSPECT_RESOURCES = Object.freeze([
  "outline",
  "characters",
  "relationships",
  "screenplay",
  "turns",
  "pacing",
  "blocking",
  "camera",
  "visionFindings",
  "corrections",
]);

const SECRET_KEY = /^(api[_-]?key|authorization|secret|password|passwd|credential|credentials|provider[_-]?key|cookie|set-cookie|system[_-]?prompt|raw[_-]?prompt|raw[_-]?output|raw[_-]?response|raw[_-]?provider|private[_-]?reasoning|chain[_-]?of[_-]?thought|hidden[_-]?reasoning|reasoning|thinking|prompt|system|cot|internal[_-]?monologue)$/i;
const SECRET_VALUE = /\b(sk-[A-Za-z0-9_-]{8,}|Bearer\s+[A-Za-z0-9._\-]+|api[_-]?key\s*[:=]\s*\S+)/gi;
const PRIVATE_COT_VALUE = /\b(private chain of thought|hidden reasoning|internal monologue)\b/i;

const DEFAULT_ROLE_ROUTING = Object.freeze({
  writing: null,
  creative_review: null,
  asset_selection: null,
  visual_direction: null,
  final_multimodal_inspection: null,
});

export const DEFAULT_CREATIVE_CONTROLS = Object.freeze({
  writingStyle: "natural",
  dialogueDensity: 55,
  conversationalNaturalism: 60,
  narrativeComplexity: 50,
  comedyIntensity: 45,
  subtext: 40,
  emotionalIntensity: 50,
  pacing: 50,
  silenceAndReactionFrequency: 40,
  characterConsistency: 70,
  cinematicMovement: 45,
  visualReviewDepth: 50,
  revisionEffort: 50,
  qualityVsSpeed: 50,
  productionBudget: 50,
  visionMode: "automatic",
  roleRouting: { ...DEFAULT_ROLE_ROUTING },
  preset: "balanced_production",
  voiceEnabled: false,
  sfxEnabled: true,
  musicEnabled: true,
});

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function str(value, max = 400) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function isObj(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nowStamp(revision) {
  return `rev-${revision}`;
}

function normalizeRoleRoute(value) {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const model = str(value, 120);
    return model ? { model, provider: null } : null;
  }
  if (!isObj(value)) return null;
  const model = str(value.model || value.modelId || value.id, 120) || null;
  const provider = str(value.provider || value.providerId, 80) || null;
  if (!model && !provider) return null;
  return { model, provider };
}

function normalizeRoleRouting(input) {
  const src = isObj(input) ? input : {};
  const out = { ...DEFAULT_ROLE_ROUTING };
  for (const key of ROLE_ROUTING_KEYS) {
    if (key in src) out[key] = normalizeRoleRoute(src[key]);
    else if (src[key.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase())] != null) {
      out[key] = normalizeRoleRoute(src[key.replace(/_([a-z])/g, (_, ch) => ch.toUpperCase())]);
    }
  }
  return out;
}

function pickWritingStyle(value, fallback) {
  const raw = str(value, 40).toLowerCase().replace(/\s+/g, "_");
  return WRITING_STYLES.includes(raw) ? raw : fallback;
}

function pickVisionMode(value, fallback) {
  const raw = str(value, 40).toLowerCase().replace(/[\s-]+/g, "_");
  return VISION_MODES.includes(raw) ? raw : fallback;
}

export function normalizeCreativeControls(input = {}, options = {}) {
  const src = isObj(input) ? input : {};
  const presetId = str(src.preset || options.preset, 64);
  const preset = presetId && CREATIVE_PRESETS[presetId] ? CREATIVE_PRESETS[presetId] : null;
  const base = preset ? { ...DEFAULT_CREATIVE_CONTROLS, ...preset.controls, preset: preset.id } : { ...DEFAULT_CREATIVE_CONTROLS };
  const nested = isObj(src.controls) ? src.controls : src;
  const out = {
    writingStyle: pickWritingStyle(nested.writingStyle ?? src.writingStyle, base.writingStyle),
    visionMode: pickVisionMode(nested.visionMode ?? src.visionMode, base.visionMode),
    roleRouting: normalizeRoleRouting(nested.roleRouting ?? src.roleRouting ?? base.roleRouting),
    preset: preset ? preset.id : (CREATIVE_PRESETS[str(nested.preset, 64)] ? str(nested.preset, 64) : (src.preset && CREATIVE_PRESETS[src.preset] ? src.preset : base.preset)),
    voiceEnabled: false,
    sfxEnabled: (nested.sfxEnabled ?? src.sfxEnabled ?? base.sfxEnabled) !== false,
    musicEnabled: (nested.musicEnabled ?? src.musicEnabled ?? base.musicEnabled) !== false,
  };
  for (const key of NUMERIC_CONTROL_KEYS) {
    const incoming = nested[key] ?? src[key];
    out[key] = clampInt(incoming, 0, 100, base[key]);
  }
  if (options.strict === true) {
    const unknown = Object.keys(nested).filter((key) => (
      !CREATIVE_CONTROL_KEYS.includes(key)
      && key !== "preset"
      && key !== "voiceEnabled"
      && key !== "sfxEnabled"
      && key !== "musicEnabled"
      && key !== "controls"
    ));
    if (unknown.length) {
      const err = new Error(`unknown creative control: ${unknown[0]}`);
      err.status = 400;
      throw err;
    }
    if (nested.visionMode != null && !VISION_MODES.includes(String(nested.visionMode))) {
      const err = new Error("invalid visionMode");
      err.status = 400;
      throw err;
    }
    if (nested.writingStyle != null && !WRITING_STYLES.includes(String(nested.writingStyle))) {
      const err = new Error("invalid writingStyle");
      err.status = 400;
      throw err;
    }
  }
  return out;
}

function preset(id, label, summary, controls) {
  return Object.freeze({
    id,
    label,
    summary,
    controls: Object.freeze({
      ...controls,
      roleRouting: Object.freeze({ ...DEFAULT_ROLE_ROUTING, ...(controls.roleRouting || {}) }),
      voiceEnabled: false,
      sfxEnabled: true,
      musicEnabled: true,
    }),
  });
}

export const CREATIVE_PRESETS = Object.freeze({
  quick_draft: preset("quick_draft", "Quick draft", "Fast readable first cut with light review.", {
    writingStyle: "plain",
    dialogueDensity: 45,
    conversationalNaturalism: 50,
    narrativeComplexity: 30,
    comedyIntensity: 35,
    subtext: 20,
    emotionalIntensity: 35,
    pacing: 70,
    silenceAndReactionFrequency: 20,
    characterConsistency: 55,
    cinematicMovement: 25,
    visualReviewDepth: 20,
    revisionEffort: 20,
    qualityVsSpeed: 20,
    productionBudget: 25,
    visionMode: "disabled",
  }),
  balanced_production: preset("balanced_production", "Balanced production", "Default studio mix of craft, review and turnaround.", {
    writingStyle: "natural",
    dialogueDensity: 55,
    conversationalNaturalism: 60,
    narrativeComplexity: 50,
    comedyIntensity: 45,
    subtext: 40,
    emotionalIntensity: 50,
    pacing: 50,
    silenceAndReactionFrequency: 40,
    characterConsistency: 70,
    cinematicMovement: 45,
    visualReviewDepth: 50,
    revisionEffort: 50,
    qualityVsSpeed: 50,
    productionBudget: 50,
    visionMode: "automatic",
  }),
  flagship_episode: preset("flagship_episode", "Flagship episode", "Highest craft, deeper review and more revision passes.", {
    writingStyle: "dramatic",
    dialogueDensity: 60,
    conversationalNaturalism: 75,
    narrativeComplexity: 80,
    comedyIntensity: 40,
    subtext: 70,
    emotionalIntensity: 75,
    pacing: 45,
    silenceAndReactionFrequency: 60,
    characterConsistency: 90,
    cinematicMovement: 75,
    visualReviewDepth: 90,
    revisionEffort: 85,
    qualityVsSpeed: 90,
    productionBudget: 85,
    visionMode: "review_and_repair",
  }),
  dialogue_driven_comedy: preset("dialogue_driven_comedy", "Dialogue-driven comedy", "Talk-heavy jokes with room for reactions.", {
    writingStyle: "witty",
    dialogueDensity: 85,
    conversationalNaturalism: 80,
    narrativeComplexity: 45,
    comedyIntensity: 90,
    subtext: 55,
    emotionalIntensity: 40,
    pacing: 55,
    silenceAndReactionFrequency: 70,
    characterConsistency: 75,
    cinematicMovement: 30,
    visualReviewDepth: 40,
    revisionEffort: 55,
    qualityVsSpeed: 55,
    productionBudget: 50,
    visionMode: "automatic",
  }),
  character_drama: preset("character_drama", "Character drama", "Motivation, subtext and consistent voices over spectacle.", {
    writingStyle: "dramatic",
    dialogueDensity: 70,
    conversationalNaturalism: 75,
    narrativeComplexity: 70,
    comedyIntensity: 15,
    subtext: 85,
    emotionalIntensity: 90,
    pacing: 35,
    silenceAndReactionFrequency: 65,
    characterConsistency: 95,
    cinematicMovement: 40,
    visualReviewDepth: 60,
    revisionEffort: 70,
    qualityVsSpeed: 75,
    productionBudget: 65,
    visionMode: "review_only",
  }),
  observational_documentary: preset("observational_documentary", "Observational documentary", "Watchful pacing, spare dialogue, grounded visuals.", {
    writingStyle: "documentary",
    dialogueDensity: 35,
    conversationalNaturalism: 70,
    narrativeComplexity: 40,
    comedyIntensity: 10,
    subtext: 50,
    emotionalIntensity: 45,
    pacing: 30,
    silenceAndReactionFrequency: 75,
    characterConsistency: 80,
    cinematicMovement: 35,
    visualReviewDepth: 70,
    revisionEffort: 50,
    qualityVsSpeed: 60,
    productionBudget: 55,
    visionMode: "review_only",
  }),
  news_discussion: preset("news_discussion", "News discussion", "Clear turns, brisk pacing, studio coverage.", {
    writingStyle: "news",
    dialogueDensity: 80,
    conversationalNaturalism: 55,
    narrativeComplexity: 35,
    comedyIntensity: 20,
    subtext: 25,
    emotionalIntensity: 30,
    pacing: 75,
    silenceAndReactionFrequency: 25,
    characterConsistency: 70,
    cinematicMovement: 20,
    visualReviewDepth: 35,
    revisionEffort: 35,
    qualityVsSpeed: 40,
    productionBudget: 40,
    visionMode: "automatic",
  }),
  mystery: preset("mystery", "Mystery", "Layered clues, withheld information, patient reveals.", {
    writingStyle: "dramatic",
    dialogueDensity: 60,
    conversationalNaturalism: 65,
    narrativeComplexity: 85,
    comedyIntensity: 15,
    subtext: 90,
    emotionalIntensity: 60,
    pacing: 40,
    silenceAndReactionFrequency: 55,
    characterConsistency: 85,
    cinematicMovement: 50,
    visualReviewDepth: 75,
    revisionEffort: 70,
    qualityVsSpeed: 70,
    productionBudget: 60,
    visionMode: "review_and_repair",
  }),
  childrens_programming: preset("childrens_programming", "Children's programming", "Simple language, warm clarity, gentle comedy.", {
    writingStyle: "childlike",
    dialogueDensity: 50,
    conversationalNaturalism: 70,
    narrativeComplexity: 25,
    comedyIntensity: 60,
    subtext: 10,
    emotionalIntensity: 55,
    pacing: 60,
    silenceAndReactionFrequency: 45,
    characterConsistency: 80,
    cinematicMovement: 30,
    visualReviewDepth: 40,
    revisionEffort: 40,
    qualityVsSpeed: 45,
    productionBudget: 40,
    visionMode: "automatic",
  }),
  silent_physical_comedy: preset("silent_physical_comedy", "Silent physical comedy", "Almost no dialogue; holds, reactions and body gags.", {
    writingStyle: "silent",
    dialogueDensity: 5,
    conversationalNaturalism: 40,
    narrativeComplexity: 30,
    comedyIntensity: 95,
    subtext: 35,
    emotionalIntensity: 40,
    pacing: 50,
    silenceAndReactionFrequency: 95,
    characterConsistency: 70,
    cinematicMovement: 55,
    visualReviewDepth: 65,
    revisionEffort: 50,
    qualityVsSpeed: 55,
    productionBudget: 50,
    visionMode: "required",
  }),
});

export const CREATIVE_PRESET_IDS = Object.freeze(Object.keys(CREATIVE_PRESETS));

export function listCreativePresets() {
  return CREATIVE_PRESET_IDS.map((id) => {
    const item = CREATIVE_PRESETS[id];
    return {
      id: item.id,
      label: item.label,
      summary: item.summary,
      controls: normalizeCreativeControls({ ...item.controls, preset: item.id }),
    };
  });
}

export function applyCreativePreset(presetId, overrides = {}) {
  const id = str(presetId, 64);
  if (!CREATIVE_PRESETS[id]) {
    const err = new Error("unknown creative preset");
    err.status = 400;
    throw err;
  }
  return normalizeCreativeControls({
    ...CREATIVE_PRESETS[id].controls,
    ...overrides,
    preset: id,
    roleRouting: {
      ...CREATIVE_PRESETS[id].controls.roleRouting,
      ...(isObj(overrides.roleRouting) ? overrides.roleRouting : {}),
    },
  });
}

function makeTurn(id, sceneId, speakerId, speaker, text, extra = {}) {
  return {
    turnId: id,
    sceneId,
    speakerId,
    speaker,
    text,
    protected: extra.protected === true,
    subtext: extra.subtext || "",
    holdMs: extra.holdMs || 0,
    ...extra,
  };
}

export function createDefaultCreativeWorkspace(seed = {}) {
  const title = str(seed.title || seed.brief, 120) || "Untitled episode";
  const brief = str(seed.brief, 400) || title;
  return {
    version: CREATIVE_CONTROLS_VERSION,
    title,
    brief,
    outline: {
      logline: brief,
      beats: [
        { beatId: "beat-1", title: "Open", summary: "Establish the room and the want." },
        { beatId: "beat-2", title: "Pressure", summary: "The disagreement becomes specific." },
        { beatId: "beat-3", title: "Turn", summary: "A withheld fact changes the scene." },
        { beatId: "beat-4", title: "Close", summary: "The ending lands on a choice." },
      ],
    },
    characters: [
      {
        id: "char-a",
        name: "Mara",
        motivation: "Keep the night shift quiet and the ledger unseen.",
        voiceProfile: { cadence: "clipped", vocabulary: "plain", tells: ["counts under her breath"] },
        persisted: false,
      },
      {
        id: "char-b",
        name: "Ivo",
        motivation: "Get a straight answer before the last ferry.",
        voiceProfile: { cadence: "warm", vocabulary: "plain", tells: ["repeats the last word"] },
        persisted: false,
      },
      {
        id: "char-owner",
        name: "Owner",
        motivation: "Protect the shop without confessing the missing cash.",
        voiceProfile: { cadence: "slow", vocabulary: "careful", tells: ["answers a different question"] },
        persisted: false,
      },
    ],
    relationships: [
      { from: "char-a", to: "char-b", history: "Coworkers who cover for each other until the books do not match." },
      { from: "char-owner", to: "char-a", history: "The owner hired Mara and still treats her as temporary." },
    ],
    screenplay: {
      revision: 1,
      scenes: [
        {
          sceneId: "scene-01",
          title: "Night office",
          turns: [
            makeTurn("turn-01", "scene-01", "char-a", "Mara", "You're late."),
            makeTurn("turn-02", "scene-01", "char-b", "Ivo", "The ferry ran slow."),
            makeTurn("turn-03", "scene-01", "char-owner", "Owner", "Inventory is fine. We can talk tomorrow."),
          ],
        },
        {
          sceneId: "scene-02",
          title: "The argument",
          turns: [
            makeTurn("turn-04", "scene-02", "char-a", "Mara", "If the ledger is gone, say it."),
            makeTurn("turn-05", "scene-02", "char-b", "Ivo", "I'm not the one hiding it."),
          ],
        },
        {
          sceneId: "scene-03",
          title: "Last ferry",
          turns: [
            makeTurn("turn-06", "scene-03", "char-owner", "Owner", "We'll settle this in the morning."),
            makeTurn("turn-07", "scene-03", "char-a", "Mara", "The horn means we missed it."),
          ],
        },
      ],
    },
    pacing: {
      scenes: [
        { sceneId: "scene-01", durationMs: 18000, holds: [] },
        { sceneId: "scene-02", durationMs: 22000, holds: [] },
        { sceneId: "scene-03", durationMs: 16000, holds: [] },
      ],
    },
    blocking: {
      scenes: [
        {
          sceneId: "scene-01",
          locked: false,
          actors: [
            { characterId: "char-a", mark: "desk", facing: "door" },
            { characterId: "char-b", mark: "door", facing: "desk" },
          ],
          props: [
            { propId: "mug", ownerId: "char-a", scale: 1, anchor: "desk", attachedTo: null },
          ],
        },
        {
          sceneId: "scene-02",
          locked: false,
          actors: [
            { characterId: "char-a", mark: "center", facing: "char-b" },
            { characterId: "char-b", mark: "center-right", facing: "char-a" },
          ],
          props: [
            { propId: "ledger", ownerId: "char-b", scale: 1, anchor: "hand", attachedTo: "char-b.hand" },
          ],
        },
        {
          sceneId: "scene-03",
          locked: false,
          actors: [
            { characterId: "char-owner", mark: "window", facing: "harbor" },
            { characterId: "char-a", mark: "door", facing: "owner" },
          ],
          props: [],
        },
      ],
    },
    camera: {
      scenes: [
        { sceneId: "scene-01", lockedDialogue: false, shots: [{ shotId: "s1-wide", size: "wide", move: "static" }] },
        { sceneId: "scene-02", lockedDialogue: false, shots: [{ shotId: "s2-two", size: "two-shot", move: "slow-push" }] },
        { sceneId: "scene-03", lockedDialogue: false, shots: [{ shotId: "s3-close", size: "close", move: "static" }] },
      ],
    },
    visionFindings: [
      {
        findingId: "find-01",
        sceneId: "scene-01",
        shotId: "s1-wide",
        status: "awaiting_visual_review",
        summary: "Mug scale has not been image-reviewed yet.",
        publicReason: "Waiting for a visual review pass.",
      },
    ],
    corrections: [
      {
        correctionId: "corr-01",
        findingId: "find-01",
        sceneId: "scene-01",
        status: "proposed",
        summary: "Reduce mug scale and keep it in Mara's hand.",
        beforeThumbnailUrl: "/preview/scene-01-before.png",
        afterThumbnailUrl: "/preview/scene-01-after.png",
      },
    ],
    persistedVoiceProfiles: [],
    history: [],
    revision: 1,
    voiceEnabled: false,
  };
}

export function ensureCreativeState(production = {}) {
  const next = production;
  next.creativeControls = normalizeCreativeControls(next.creativeControls || { preset: "balanced_production" });
  if (!next.creative || typeof next.creative !== "object") {
    next.creative = createDefaultCreativeWorkspace({ title: next.title, brief: next.brief });
  }
  const approved = next.bible?.approvedScreenplay || next.episode?.canonicalScreenplay || next.episode?.screenplay;
  if (approved && Array.isArray(approved.scenes) && approved.scenes.length) {
    const placeholder = JSON.stringify(next.creative.screenplay || {}).includes("The ferry ran slow.");
    if (placeholder || !next.creative.screenplay?.scenes?.length) {
      next.creative.screenplay = approved;
    }
  }
  next.creative.voiceEnabled = false;
  next.voiceEnabled = false;
  if (!next.observatory || typeof next.observatory !== "object") {
    next.observatory = buildObservatoryProgress(next);
  }
  return next;
}

function allTurns(workspace) {
  return (workspace.screenplay?.scenes || []).flatMap((scene) => scene.turns || []);
}

function findTurn(workspace, turnId) {
  for (const scene of workspace.screenplay?.scenes || []) {
    const turn = (scene.turns || []).find((item) => item.turnId === turnId);
    if (turn) return { scene, turn };
  }
  return null;
}

function findScene(list, sceneId) {
  return (list || []).find((item) => item.sceneId === sceneId) || null;
}

function snapshotWorkspace(workspace) {
  return clone(workspace);
}

function bumpRevision(workspace, summary, undo) {
  workspace.revision = (workspace.revision || 1) + 1;
  workspace.screenplay.revision = workspace.revision;
  workspace.history = Array.isArray(workspace.history) ? workspace.history : [];
  workspace.history.push({
    revision: workspace.revision,
    summary,
    undoBoundary: nowStamp(workspace.revision),
    undo,
  });
  if (workspace.history.length > 40) workspace.history.splice(0, workspace.history.length - 40);
  return workspace;
}

function extractQuoted(text) {
  const match = String(text || "").match(/[“"]([^”"]+)[”"]/);
  return match ? match[1] : "";
}

function inferPropName(text) {
  const lower = String(text || "").toLowerCase();
  if (/\bmug\b/.test(lower)) return "mug";
  if (/\bledger\b/.test(lower)) return "ledger";
  if (/\bcup\b/.test(lower)) return "mug";
  return "mug";
}

function inferScale(text) {
  const lower = String(text || "").toLowerCase();
  if (/\b(smaller|shrink|reduce)\b/.test(lower)) return 0.7;
  if (/\b(larger|bigger|grow)\b/.test(lower)) return 1.3;
  return 0.7;
}

export function parseCreativeOperation(input, context = {}) {
  const text = str(typeof input === "string" ? input : (input?.text || input?.instruction || input?.message), 800);
  if (!text) {
    const err = new Error("creative operation text required");
    err.status = 400;
    throw err;
  }
  const lower = text.toLowerCase();
  const sceneId = str(context.sceneId || input?.sceneId, 64) || null;
  const turnId = str(context.turnId || input?.turnId, 64) || null;
  const characterId = str(context.characterId || input?.characterId, 64) || null;

  const rules = [
    {
      type: "extend_scene_conflict",
      test: /\b(argue|argument|fight|conflict)\b/.test(lower) && /\b(while|longer|for a while|keep going|extend)\b/.test(lower)
        || /\blet those two actually argue\b/.test(lower),
      summary: "Extend the scene conflict so the disagreement can play out.",
      params: { sceneId: sceneId || "scene-02", extraTurns: 2 },
    },
    {
      type: "revise_turn_with_subtext",
      test: (/\b(explanation|explain|admit|admitting)\b/.test(lower) && /\b(avoid|without|subtext|really happened)\b/.test(lower))
        || /\blonger explanation\b/.test(lower),
      summary: "Give the speaker a longer turn that avoids admitting the truth.",
      params: {
        turnId: turnId || "turn-03",
        speaker: /\bowner\b/.test(lower) ? "Owner" : (context.speaker || "Owner"),
        avoidAdmission: true,
        subtext: "He knows what happened and will not say it.",
      },
    },
    {
      type: "revise_ending_twist",
      test: /\b(ending|finale|last beat|close)\b/.test(lower) && /\b(predictable|twist|surpris|unexpected|less obvious)\b/.test(lower)
        || /\bmake the ending less predictable\b/.test(lower),
      summary: "Revise the ending so the last beat is harder to predict.",
      params: { sceneId: sceneId || "scene-03" },
    },
    {
      type: "add_comedic_reaction_hold",
      test: (/\b(joke|gag|laugh)\b/.test(lower) && /\b(time|hold|notice|react|reaction|pause)\b/.test(lower))
        || /\bgive the audience time to notice\b/.test(lower),
      summary: "Keep the joke and add a reaction hold so the audience can notice it.",
      params: { sceneId: sceneId || "scene-02", holdMs: 1200 },
    },
    {
      type: "inspect_vision_finding",
      test: (/\b(visual reviewer|vision|shot)\b/.test(lower) && /\b(reject|rejected|why|finding|inspect)\b/.test(lower))
        || /\bshow me why the visual reviewer rejected\b/.test(lower),
      summary: "Inspect the public visual-review finding for the rejected shot.",
      params: { findingId: context.findingId || "find-01", sceneId: sceneId || "scene-01" },
    },
    {
      type: "edit_prop_transform_and_anchor",
      test: (/\b(mug|cup|prop|ledger)\b/.test(lower) && /\b(smaller|larger|bigger|scale|attach|hand|keep it)\b/.test(lower))
        || /\bmake the mug smaller\b/.test(lower),
      summary: "Edit the prop transform and keep it attached to the requested anchor.",
      params: {
        propId: inferPropName(text),
        scale: inferScale(text),
        attachedTo: /\bher hand\b/.test(lower) ? "char-a.hand" : (/\bhis hand\b/.test(lower) ? "char-b.hand" : "char-a.hand"),
        sceneId: sceneId || "scene-01",
      },
    },
    {
      type: "lock_dialogue_and_replan_camera",
      test: (/\b(conversation|dialogue|lines)\b/.test(lower) && /\b(camera|coverage|shots?)\b/.test(lower) && /\b(keep|lock|exact|redo)\b/.test(lower))
        || /\bkeep this exact conversation and redo the camera\b/.test(lower),
      summary: "Lock the current dialogue and replan camera coverage only.",
      params: { sceneId: sceneId || "scene-02" },
    },
    {
      type: "persist_character_voice_profile",
      test: (/\b(this version|voice|character)\b/.test(lower) && /\b(future episodes|keep using|persist|canon)\b/.test(lower))
        || /\buse this version of the character in future episodes\b/.test(lower),
      summary: "Persist this character voice profile for future episodes.",
      params: { characterId: characterId || "char-a", name: context.characterName || "Mara" },
    },
  ];

  const matched = rules.find((rule) => rule.test);
  if (!matched) {
    return {
      type: "unparsed",
      undoable: false,
      editable: true,
      actorParity: "human_and_agent",
      sourceText: text,
      summary: "No structured creative operation matched; keep the request editable.",
      params: { text, quoted: extractQuoted(text) },
    };
  }
  return {
    type: matched.type,
    undoable: true,
    editable: true,
    actorParity: "human_and_agent",
    sourceText: text,
    summary: matched.summary,
    params: { ...matched.params, ...(isObj(input?.params) ? input.params : {}) },
  };
}

function applyExtendConflict(workspace, op) {
  const sceneId = op.params.sceneId || "scene-02";
  const scene = (workspace.screenplay.scenes || []).find((item) => item.sceneId === sceneId)
    || workspace.screenplay.scenes[1]
    || workspace.screenplay.scenes[0];
  const last = scene.turns[scene.turns.length - 1];
  const n = scene.turns.length;
  scene.turns.push(
    makeTurn(`turn-${scene.sceneId}-x${n + 1}`, scene.sceneId, "char-a", "Mara", "Say it plainly. We have time."),
    makeTurn(`turn-${scene.sceneId}-x${n + 2}`, scene.sceneId, last?.speakerId === "char-a" ? "char-b" : "char-a", last?.speaker === "Mara" ? "Ivo" : "Mara", "Then stop circling it."),
  );
  const pacing = findScene(workspace.pacing.scenes, scene.sceneId);
  if (pacing) pacing.durationMs += 8000;
  return `Extended conflict in ${scene.sceneId}`;
}

function applyReviseTurnSubtext(workspace, op) {
  const found = findTurn(workspace, op.params.turnId) || findTurn(workspace, "turn-03");
  if (!found) return "No matching dialogue turn";
  if (found.turn.protected) {
    const err = new Error("dialogue turn is protected");
    err.status = 409;
    throw err;
  }
  found.turn.text = "The count is longer than it looks. Some pages were moved for safekeeping, and I would rather not open that drawer tonight.";
  found.turn.subtext = op.params.subtext || "He will not admit what really happened.";
  return `Revised ${found.turn.turnId} with withheld subtext`;
}

function applyEndingTwist(workspace) {
  const scene = workspace.screenplay.scenes[workspace.screenplay.scenes.length - 1];
  const last = scene.turns[scene.turns.length - 1];
  if (last?.protected) {
    const err = new Error("dialogue turn is protected");
    err.status = 409;
    throw err;
  }
  if (last) last.text = "The horn is early. Someone already left with the ledger.";
  const outlineBeat = workspace.outline.beats[workspace.outline.beats.length - 1];
  if (outlineBeat) outlineBeat.summary = "The close reveals the ferry already carried the missing book away.";
  return `Revised ending of ${scene.sceneId}`;
}

function applyComedyHold(workspace, op) {
  const sceneId = op.params.sceneId || "scene-02";
  const pacing = findScene(workspace.pacing.scenes, sceneId) || workspace.pacing.scenes[0];
  const hold = { holdId: `hold-${pacing.holds.length + 1}`, kind: "comedic_reaction", durationMs: op.params.holdMs || 1200 };
  pacing.holds.push(hold);
  pacing.durationMs += hold.durationMs;
  const scene = (workspace.screenplay.scenes || []).find((item) => item.sceneId === pacing.sceneId);
  const jokeTurn = scene?.turns?.[scene.turns.length - 1];
  if (jokeTurn && !jokeTurn.protected) jokeTurn.holdMs = hold.durationMs;
  return `Added comedic reaction hold on ${pacing.sceneId}`;
}

function applyInspectFinding(workspace, op) {
  const finding = (workspace.visionFindings || []).find((item) => item.findingId === op.params.findingId)
    || workspace.visionFindings[0];
  workspace.lastInspection = finding
    ? {
      findingId: finding.findingId,
      sceneId: finding.sceneId,
      shotId: finding.shotId,
      status: honestVisionStatus(finding.status),
      summary: finding.summary,
      publicReason: finding.publicReason,
    }
    : null;
  return finding ? `Inspected ${finding.findingId}` : "No vision finding to inspect";
}

function applyPropEdit(workspace, op) {
  const sceneId = op.params.sceneId || "scene-01";
  const blocking = findScene(workspace.blocking.scenes, sceneId) || workspace.blocking.scenes[0];
  if (blocking.locked) {
    const err = new Error("scene blocking is locked");
    err.status = 409;
    throw err;
  }
  let prop = (blocking.props || []).find((item) => item.propId === op.params.propId);
  if (!prop) {
    prop = { propId: op.params.propId || "mug", ownerId: "char-a", scale: 1, anchor: "desk", attachedTo: null };
    blocking.props.push(prop);
  }
  prop.scale = Number(op.params.scale) || 0.7;
  prop.attachedTo = op.params.attachedTo || "char-a.hand";
  prop.anchor = "hand";
  prop.ownerId = String(prop.attachedTo).split(".")[0] || prop.ownerId;
  return `Updated ${prop.propId} scale and anchor`;
}

function applyLockDialogueReplanCamera(workspace, op) {
  const sceneId = op.params.sceneId || "scene-02";
  const scene = (workspace.screenplay.scenes || []).find((item) => item.sceneId === sceneId) || workspace.screenplay.scenes[1];
  for (const turn of scene.turns || []) turn.protected = true;
  const camera = findScene(workspace.camera.scenes, scene.sceneId) || workspace.camera.scenes[0];
  camera.lockedDialogue = true;
  camera.shots = [
    { shotId: `${scene.sceneId}-replan-a`, size: "wide", move: "lateral" },
    { shotId: `${scene.sceneId}-replan-b`, size: "close", move: "push" },
  ];
  return `Locked dialogue and replanned camera for ${scene.sceneId}`;
}

function applyPersistVoice(workspace, op) {
  const character = (workspace.characters || []).find((item) => item.id === op.params.characterId) || workspace.characters[0];
  character.persisted = true;
  const profile = {
    characterId: character.id,
    name: character.name,
    voiceProfile: clone(character.voiceProfile),
    motivation: character.motivation,
  };
  workspace.persistedVoiceProfiles = (workspace.persistedVoiceProfiles || []).filter((item) => item.characterId !== character.id);
  workspace.persistedVoiceProfiles.push(profile);
  return `Persisted voice profile for ${character.name}`;
}

export function applyCreativeOperation(workspace, operation) {
  const op = operation?.type ? operation : parseCreativeOperation(operation);
  if (!CREATIVE_OPERATION_TYPES.includes(op.type)) {
    const err = new Error("unsupported creative operation");
    err.status = 400;
    throw err;
  }
  const next = clone(workspace);
  const undo = snapshotWorkspace(workspace);
  let summary = op.summary;
  if (op.type === "extend_scene_conflict") summary = applyExtendConflict(next, op);
  else if (op.type === "revise_turn_with_subtext") summary = applyReviseTurnSubtext(next, op);
  else if (op.type === "revise_ending_twist") summary = applyEndingTwist(next, op);
  else if (op.type === "add_comedic_reaction_hold") summary = applyComedyHold(next, op);
  else if (op.type === "inspect_vision_finding") summary = applyInspectFinding(next, op);
  else if (op.type === "edit_prop_transform_and_anchor") summary = applyPropEdit(next, op);
  else if (op.type === "lock_dialogue_and_replan_camera") summary = applyLockDialogueReplanCamera(next, op);
  else if (op.type === "persist_character_voice_profile") summary = applyPersistVoice(next, op);
  bumpRevision(next, summary, undo);
  next.voiceEnabled = false;
  return { workspace: next, operation: op, summary, undoable: true };
}

export function undoCreativeOperation(workspace) {
  const history = Array.isArray(workspace.history) ? workspace.history : [];
  const last = history[history.length - 1];
  if (!last?.undo) {
    const err = new Error("nothing to undo");
    err.status = 409;
    throw err;
  }
  const restored = clone(last.undo);
  restored.history = history.slice(0, -1);
  restored.revision = (workspace.revision || 1) + 1;
  restored.voiceEnabled = false;
  return restored;
}

export function honestVisionStatus(value, evidence = {}) {
  const raw = str(value, 64);
  if (evidence.multimodalVerified === true || evidence.visionModelUsed === true && evidence.imageInspected === true) {
    return "multimodal_verified";
  }
  if (raw === "multimodal_verified" && evidence.imageInspected !== true) {
    return evidence.geometryReviewed === true ? "geometry_only_reviewed" : "awaiting_visual_review";
  }
  if (VISION_REVIEW_STATUSES.includes(raw)) return raw;
  if (evidence.geometryReviewed === true) return "geometry_only_reviewed";
  return "awaiting_visual_review";
}

export function sanitizeObservatoryPayload(value, seen = new WeakMap()) {
  if (value == null) return value;
  if (typeof value === "string") {
    const redacted = value.replace(SECRET_VALUE, "[redacted]");
    return PRIVATE_COT_VALUE.test(redacted) ? "[redacted]" : redacted;
  }
  if (typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);
  if (Array.isArray(value)) {
    const out = [];
    seen.set(value, out);
    for (const item of value) out.push(sanitizeObservatoryPayload(item, seen));
    return out;
  }
  const out = {};
  seen.set(value, out);
  for (const [key, nested] of Object.entries(value)) {
    if (SECRET_KEY.test(key)) continue;
    if (/token/i.test(key) && !/tokens?$/i.test(key) && !/tokenUsage|inputTokens|outputTokens|totalTokens/i.test(key)) continue;
    out[key] = sanitizeObservatoryPayload(nested, seen);
  }
  return out;
}

export function buildObservatoryProgress(production = {}) {
  const creative = production.creative || createDefaultCreativeWorkspace(production);
  const usage = production.usage || production.modelUsage || { inputTokens: 0, outputTokens: 0, costUsd: 0, requests: 0 };
  const findings = (creative.visionFindings || []).map((finding) => sanitizeObservatoryPayload({
    findingId: finding.findingId,
    sceneId: finding.sceneId,
    shotId: finding.shotId,
    status: honestVisionStatus(finding.status, finding.evidence || {}),
    summary: finding.summary,
    publicReason: finding.publicReason,
  }));
  const repairs = (creative.corrections || []).map((item) => sanitizeObservatoryPayload({
    correctionId: item.correctionId,
    findingId: item.findingId,
    sceneId: item.sceneId,
    status: item.status,
    summary: item.summary,
    beforeThumbnailUrl: item.beforeThumbnailUrl || null,
    afterThumbnailUrl: item.afterThumbnailUrl || null,
  }));
  const unresolved = [
    ...findings.filter((item) => item.status !== "multimodal_verified").map((item) => ({
      kind: "vision",
      id: item.findingId,
      summary: item.summary,
      status: item.status,
    })),
    ...repairs.filter((item) => item.status === "proposed").map((item) => ({
      kind: "repair",
      id: item.correctionId,
      summary: item.summary,
      status: item.status,
    })),
  ];
  const visionStatus = findings.some((item) => item.status === "multimodal_verified")
    ? "multimodal_verified"
    : findings.some((item) => item.status === "geometry_only_reviewed")
      ? "geometry_only_reviewed"
      : "awaiting_visual_review";
  const running = (production.tasks || []).find((task) => task.status === "running" || task.status === "assigned");
  return sanitizeObservatoryPayload({
    activeWriter: production.activeWriter || running?.role || "head_writer",
    activeScene: production.activeScene || running?.sceneId || creative.screenplay?.scenes?.[0]?.sceneId || null,
    screenplayRevision: creative.screenplay?.revision || creative.revision || 1,
    screenplayDiffs: (creative.history || []).slice(-6).map((item) => ({
      revision: item.revision,
      summary: item.summary,
    })),
    reviewFindings: findings,
    previewThumbnails: (creative.screenplay?.scenes || []).map((scene) => ({
      sceneId: scene.sceneId,
      thumbnailUrl: `/preview/${scene.sceneId}.png`,
      title: scene.title,
    })),
    visualRepairs: repairs,
    visionStatus,
    usage: {
      requests: usage.requests || 0,
      inputTokens: usage.inputTokens || 0,
      outputTokens: usage.outputTokens || 0,
      costUsd: usage.costUsd || 0,
    },
    acceptedRepairs: repairs.filter((item) => item.status === "accepted"),
    rejectedRepairs: repairs.filter((item) => item.status === "rejected"),
    unresolvedProblems: unresolved,
    voiceEnabled: false,
  });
}

export function publicCreativeWorkspace(workspace) {
  return sanitizeObservatoryPayload(workspace);
}

export function inspectCreativeResource(workspace, resource, query = {}) {
  const key = str(resource, 40);
  if (!INSPECT_RESOURCES.includes(key) && key !== "workspace" && key !== "controls") {
    const err = new Error("unknown inspect resource");
    err.status = 404;
    throw err;
  }
  if (key === "outline") return publicCreativeWorkspace(workspace.outline);
  if (key === "characters") return publicCreativeWorkspace(workspace.characters);
  if (key === "relationships") return publicCreativeWorkspace(workspace.relationships);
  if (key === "screenplay") return publicCreativeWorkspace(workspace.screenplay);
  if (key === "turns") {
    const turns = allTurns(workspace);
    const turnId = str(query.turnId, 64);
    return publicCreativeWorkspace(turnId ? turns.filter((item) => item.turnId === turnId) : turns);
  }
  if (key === "pacing") return publicCreativeWorkspace(workspace.pacing);
  if (key === "blocking") return publicCreativeWorkspace(workspace.blocking);
  if (key === "camera") return publicCreativeWorkspace(workspace.camera);
  if (key === "visionFindings") {
    return publicCreativeWorkspace((workspace.visionFindings || []).map((finding) => ({
      ...finding,
      status: honestVisionStatus(finding.status, finding.evidence || {}),
    })));
  }
  if (key === "corrections") return publicCreativeWorkspace(workspace.corrections);
  return publicCreativeWorkspace(workspace);
}

export function editCreativeResource(workspace, resource, patch = {}) {
  const next = clone(workspace);
  const undo = snapshotWorkspace(workspace);
  const key = str(resource, 40);
  if (key === "outline" && isObj(patch)) {
    next.outline = { ...next.outline, ...patch, beats: Array.isArray(patch.beats) ? patch.beats : next.outline.beats };
  } else if (key === "characters") {
    const id = str(patch.id || patch.characterId, 64);
    const character = next.characters.find((item) => item.id === id);
    if (!character) {
      const err = new Error("character not found");
      err.status = 404;
      throw err;
    }
    if (patch.motivation != null) character.motivation = str(patch.motivation, 400);
    if (isObj(patch.voiceProfile)) character.voiceProfile = { ...character.voiceProfile, ...patch.voiceProfile };
    if (patch.persisted === true) character.persisted = true;
  } else if (key === "relationships" && Array.isArray(patch.relationships)) {
    next.relationships = patch.relationships;
  } else if (key === "screenplay" && isObj(patch)) {
    if (Array.isArray(patch.scenes)) next.screenplay.scenes = patch.scenes;
    if (patch.title) next.title = str(patch.title, 120);
  } else if (key === "turns") {
    const found = findTurn(next, str(patch.turnId, 64));
    if (!found) {
      const err = new Error("turn not found");
      err.status = 404;
      throw err;
    }
    if (typeof patch.protected === "boolean") found.turn.protected = patch.protected;
    if (patch.text != null) {
      if (found.turn.protected && patch.protected !== false) {
        const err = new Error("dialogue turn is protected");
        err.status = 409;
        throw err;
      }
      found.turn.text = str(patch.text, 800);
    }
    if (patch.subtext != null) found.turn.subtext = str(patch.subtext, 400);
  } else if (key === "pacing" && isObj(patch)) {
    const scene = findScene(next.pacing.scenes, str(patch.sceneId, 64));
    if (!scene) {
      const err = new Error("scene pacing not found");
      err.status = 404;
      throw err;
    }
    if (patch.durationMs != null) scene.durationMs = clampInt(patch.durationMs, 500, 600000, scene.durationMs);
    if (Array.isArray(patch.holds)) scene.holds = patch.holds;
  } else if (key === "blocking") {
    const scene = findScene(next.blocking.scenes, str(patch.sceneId, 64));
    if (!scene) {
      const err = new Error("scene blocking not found");
      err.status = 404;
      throw err;
    }
    if (typeof patch.locked === "boolean") scene.locked = patch.locked;
    if (scene.locked && (patch.actors || patch.props) && patch.locked !== false) {
      const err = new Error("scene blocking is locked");
      err.status = 409;
      throw err;
    }
    if (Array.isArray(patch.actors)) scene.actors = patch.actors;
    if (Array.isArray(patch.props)) scene.props = patch.props;
  } else if (key === "camera" && isObj(patch)) {
    const scene = findScene(next.camera.scenes, str(patch.sceneId, 64));
    if (!scene) {
      const err = new Error("camera plan not found");
      err.status = 404;
      throw err;
    }
    if (Array.isArray(patch.shots)) scene.shots = patch.shots;
    if (typeof patch.lockedDialogue === "boolean") scene.lockedDialogue = patch.lockedDialogue;
  } else if (key === "visionFindings" && isObj(patch)) {
    const finding = next.visionFindings.find((item) => item.findingId === patch.findingId);
    if (!finding) {
      const err = new Error("vision finding not found");
      err.status = 404;
      throw err;
    }
    if (patch.summary) finding.summary = str(patch.summary, 400);
    if (patch.publicReason) finding.publicReason = str(patch.publicReason, 400);
    if (patch.status) finding.status = honestVisionStatus(patch.status, patch.evidence || finding.evidence || {});
  } else if (key === "corrections" && isObj(patch)) {
    const correction = next.corrections.find((item) => item.correctionId === patch.correctionId);
    if (!correction) {
      const err = new Error("correction not found");
      err.status = 404;
      throw err;
    }
    if (patch.status === "accepted" || patch.status === "rejected" || patch.decision === "accept" || patch.decision === "reject") {
      correction.status = patch.status === "rejected" || patch.decision === "reject" ? "rejected" : "accepted";
    }
  } else {
    const err = new Error("unsupported edit");
    err.status = 400;
    throw err;
  }
  bumpRevision(next, `Edited ${key}`, undo);
  next.voiceEnabled = false;
  return next;
}

export function applyVisionRouting(controls, routing = {}) {
  const next = normalizeCreativeControls(controls);
  if (routing.visionMode != null) next.visionMode = pickVisionMode(routing.visionMode, next.visionMode);
  if (isObj(routing.roleRouting)) next.roleRouting = normalizeRoleRouting({ ...next.roleRouting, ...routing.roleRouting });
  next.voiceEnabled = false;
  return next;
}

export default {
  normalizeCreativeControls,
  CREATIVE_PRESETS,
  parseCreativeOperation,
  applyCreativeOperation,
  sanitizeObservatoryPayload,
  buildObservatoryProgress,
};
