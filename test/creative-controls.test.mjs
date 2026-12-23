import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import {
  CREATIVE_PRESETS,
  CREATIVE_PRESET_IDS,
  NUMERIC_CONTROL_KEYS,
  VISION_MODES,
  applyCreativeOperation,
  applyCreativePreset,
  buildObservatoryProgress,
  createDefaultCreativeWorkspace,
  honestVisionStatus,
  normalizeCreativeControls,
  parseCreativeOperation,
  sanitizeObservatoryPayload,
  undoCreativeOperation,
} from "../lib/creative-controls.mjs";
import { createSwarmApiHandler, createMemorySwarmAdapter } from "../lib/swarm/api.mjs";

const SECRET = ["sk", "live", "CREATIVE", "9f3a"].join("-");
const COT = "private chain of thought: the owner hid the ledger";

async function listen(handler) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const handled = await handler(req, res, url.pathname, url);
    if (!handled) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "not found" }));
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  return { server, port, base: `http://127.0.0.1:${port}` };
}

async function closeServer(server) {
  server.closeAllConnections?.();
  server.close();
  await once(server, "close");
}

async function json(base, path, options = {}) {
  const res = await fetch(base + path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  return { status: res.status, text, json: text ? JSON.parse(text) : null };
}

test("normalizeCreativeControls applies defaults, clamps sliders and keeps voice off", () => {
  const controls = normalizeCreativeControls({});
  assert.equal(controls.writingStyle, "natural");
  assert.equal(controls.visionMode, "automatic");
  assert.equal(controls.preset, "balanced_production");
  assert.equal(controls.voiceEnabled, false);
  for (const key of NUMERIC_CONTROL_KEYS) {
    assert.equal(typeof controls[key], "number");
    assert.ok(controls[key] >= 0 && controls[key] <= 100);
  }
  const clamped = normalizeCreativeControls({
    dialogueDensity: 140,
    comedyIntensity: -12,
    visionMode: "review_and_repair",
    writingStyle: "witty",
    roleRouting: { writing: "studio-writer" },
  });
  assert.equal(clamped.dialogueDensity, 100);
  assert.equal(clamped.comedyIntensity, 0);
  assert.equal(clamped.visionMode, "review_and_repair");
  assert.equal(clamped.roleRouting.writing.model, "studio-writer");
  assert.equal(clamped.voiceEnabled, false);
  assert.throws(() => normalizeCreativeControls({ visionMode: "telepathy" }, { strict: true }));
});

test("all 10 progressive-disclosure presets normalize to complete control sets", () => {
  assert.equal(CREATIVE_PRESET_IDS.length, 10);
  assert.deepEqual(CREATIVE_PRESET_IDS, [
    "quick_draft",
    "balanced_production",
    "flagship_episode",
    "dialogue_driven_comedy",
    "character_drama",
    "observational_documentary",
    "news_discussion",
    "mystery",
    "childrens_programming",
    "silent_physical_comedy",
  ]);
  for (const id of CREATIVE_PRESET_IDS) {
    const preset = CREATIVE_PRESETS[id];
    assert.ok(preset.label);
    const controls = applyCreativePreset(id);
    assert.equal(controls.preset, id);
    assert.equal(controls.voiceEnabled, false);
    assert.ok(VISION_MODES.includes(controls.visionMode));
    for (const key of NUMERIC_CONTROL_KEYS) assert.equal(typeof controls[key], "number");
  }
  assert.equal(applyCreativePreset("quick_draft").visionMode, "disabled");
  assert.equal(applyCreativePreset("flagship_episode").visionMode, "review_and_repair");
  assert.equal(applyCreativePreset("silent_physical_comedy").dialogueDensity, 5);
  assert.equal(applyCreativePreset("dialogue_driven_comedy").comedyIntensity, 90);
});

const OPERATION_CASES = [
  ["Let those two actually argue for a while.", "extend_scene_conflict"],
  ["Give the owner a longer explanation, but have him avoid admitting what really happened.", "revise_turn_with_subtext"],
  ["Make the ending less predictable.", "revise_ending_twist"],
  ["Keep the joke but give the audience time to notice it.", "add_comedic_reaction_hold"],
  ["Show me why the visual reviewer rejected this shot.", "inspect_vision_finding"],
  ["Make the mug smaller and keep it attached to her hand.", "edit_prop_transform_and_anchor"],
  ["Keep this exact conversation and redo the camera work.", "lock_dialogue_and_replan_camera"],
  ["Use this version of the character in future episodes.", "persist_character_voice_profile"],
];

test("conversational creative operations parse into typed undoable ops", () => {
  for (const [text, type] of OPERATION_CASES) {
    const op = parseCreativeOperation(text);
    assert.equal(op.type, type, text);
    assert.equal(op.undoable, true);
    assert.equal(op.editable, true);
    assert.equal(op.actorParity, "human_and_agent");
    assert.equal(op.sourceText, text);
  }
});

test("parsed creative operations apply and undo against the shared workspace", () => {
  let workspace = createDefaultCreativeWorkspace({ brief: "Harbor night shift" });
  for (const [text, type] of OPERATION_CASES) {
    const applied = applyCreativeOperation(workspace, parseCreativeOperation(text));
    assert.equal(applied.operation.type, type);
    assert.equal(applied.undoable, true);
    workspace = applied.workspace;
  }
  assert.ok(workspace.screenplay.scenes[1].turns.length > 2);
  assert.equal(workspace.characters[0].persisted, true);
  const restored = undoCreativeOperation(workspace);
  assert.equal(restored.characters[0].persisted, false);
});

test("Observatory sanitization strips secrets and private CoT while keeping public progress", () => {
  const dirty = {
    summary: "Mug scale reviewed",
    apiKey: SECRET,
    reasoning: COT,
    chainOfThought: COT,
    previewThumbnailUrl: "/preview/scene-01.png",
    beforeThumbnailUrl: "/preview/scene-01-before.png",
    afterThumbnailUrl: "/preview/scene-01-after.png",
    visionStatus: "geometry_only_reviewed",
    usage: { requests: 3, inputTokens: 40, outputTokens: 20, costUsd: 0.12 },
    nested: { thinking: COT, thumbnailUrl: "/preview/scene-02.png" },
  };
  const clean = sanitizeObservatoryPayload(dirty);
  const text = JSON.stringify(clean);
  assert.equal(text.includes(SECRET), false);
  assert.equal(text.includes(COT), false);
  assert.equal("apiKey" in clean, false);
  assert.equal("reasoning" in clean, false);
  assert.equal("chainOfThought" in clean, false);
  assert.equal(clean.previewThumbnailUrl, "/preview/scene-01.png");
  assert.equal(clean.beforeThumbnailUrl, "/preview/scene-01-before.png");
  assert.equal(clean.afterThumbnailUrl, "/preview/scene-01-after.png");
  assert.equal(clean.visionStatus, "geometry_only_reviewed");
  assert.equal(clean.usage.costUsd, 0.12);
  assert.equal(clean.nested.thumbnailUrl, "/preview/scene-02.png");
  assert.equal(honestVisionStatus("multimodal_verified", { imageInspected: false, geometryReviewed: true }), "geometry_only_reviewed");
  const progress = buildObservatoryProgress({
    usage: { requests: 2, costUsd: 0.04 },
    creative: createDefaultCreativeWorkspace(),
    apiKey: SECRET,
    reasoning: COT,
  });
  const progressText = JSON.stringify(progress);
  assert.equal(progressText.includes(SECRET), false);
  assert.equal(progressText.includes(COT), false);
  assert.equal(progress.visionStatus, "awaiting_visual_review");
  assert.ok(progress.previewThumbnails[0].thumbnailUrl);
  assert.ok(progress.visualRepairs[0].beforeThumbnailUrl);
  assert.equal(progress.usage.requests, 2);
  assert.ok(progress.unresolvedProblems.length >= 1);
});

test("swarm creative-controls endpoints apply presets and inspect or edit resources", { timeout: 10000 }, async () => {
  const adapter = createMemorySwarmAdapter({ stepMs: 8 });
  const handler = createSwarmApiHandler({ store: adapter, journal: adapter, runner: adapter });
  const { server, base } = await listen(handler);
  try {
    const presets = await json(base, "/api/swarm/creative-presets");
    assert.equal(presets.status, 200);
    assert.equal(presets.json.presets.length, 10);

    const parsed = await json(base, "/api/swarm/creative-operations/parse", {
      method: "POST",
      body: JSON.stringify({ text: "Make the ending less predictable." }),
    });
    assert.equal(parsed.json.operation.type, "revise_ending_twist");

    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({
        brief: "A night-shift harbor clerk hides a ledger before the last ferry.",
        profile: "balanced",
        preset: "mystery",
      }),
    });
    assert.equal(created.status, 201);
    const id = created.json.production.productionId;
    assert.equal(created.json.production.voiceEnabled, false);
    assert.equal(created.json.production.creativeControls.preset, "mystery");

    const applied = await json(base, `/api/swarm/productions/${id}/creative-controls`, {
      method: "POST",
      body: JSON.stringify({ preset: "flagship_episode" }),
    });
    assert.equal(applied.status, 200);
    assert.equal(applied.json.controls.preset, "flagship_episode");
    assert.equal(applied.json.controls.visionMode, "review_and_repair");

    const vision = await json(base, `/api/swarm/productions/${id}/vision-routing`, {
      method: "PUT",
      body: JSON.stringify({
        visionMode: "required",
        roleRouting: { writing: { model: "writer-a" }, final_multimodal_inspection: { model: "vision-b" } },
      }),
    });
    assert.equal(vision.json.visionMode, "required");
    assert.equal(vision.json.roleRouting.writing.model, "writer-a");

    const outline = await json(base, `/api/swarm/productions/${id}/inspect/outline`);
    assert.equal(outline.status, 200);
    assert.ok(outline.json.data.beats.length >= 3);

    const editedTurn = await json(base, `/api/swarm/productions/${id}/edit/turns`, {
      method: "PATCH",
      body: JSON.stringify({ turnId: "turn-01", text: "You're later than the ferry." }),
    });
    assert.equal(editedTurn.status, 200);

    const locked = await json(base, `/api/swarm/productions/${id}/turns/turn-01/protect`, {
      method: "POST",
      body: JSON.stringify({ protected: true }),
    });
    assert.equal(locked.status, 200);
    const blocked = await json(base, `/api/swarm/productions/${id}/edit/turns`, {
      method: "PATCH",
      body: JSON.stringify({ turnId: "turn-01", text: "This should not land." }),
    });
    assert.equal(blocked.status, 409);

    const blocking = await json(base, `/api/swarm/productions/${id}/blocking/scene-01/lock`, {
      method: "POST",
      body: JSON.stringify({ locked: true }),
    });
    assert.equal(blocking.status, 200);

    const op = await json(base, `/api/swarm/productions/${id}/creative-operations`, {
      method: "POST",
      body: JSON.stringify({ text: "Let those two actually argue for a while." }),
    });
    assert.equal(op.status, 200);
    assert.equal(op.json.operation.type, "extend_scene_conflict");
    assert.equal(op.json.undoable, true);

    const undone = await json(base, `/api/swarm/productions/${id}/creative-operations`, {
      method: "POST",
      body: JSON.stringify({ undo: true }),
    });
    assert.equal(undone.json.undone, true);

    const accepted = await json(base, `/api/swarm/productions/${id}/corrections/corr-01/accept`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.json.correction.status, "accepted");

    const observatory = await json(base, `/api/swarm/productions/${id}/observatory`);
    assert.equal(observatory.status, 200);
    assert.ok(observatory.json.observatory.previewThumbnails.length);
    assert.equal(observatory.json.voiceEnabled, false);
    assert.equal(JSON.stringify(observatory.json).includes("chainOfThought"), false);
  } finally {
    await closeServer(server);
  }
});
