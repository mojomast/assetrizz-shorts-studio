import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  buildRequest,
  capabilityRecordForModel,
  encodeContentForWire,
  encodeImageContentBlock,
} from "../lib/providers.mjs";
import { encodeMessagesForWire, requestBodyHasImage } from "../server/llm.mjs";
import { createConversationProvider, modelCapability, modelFeatures } from "../server/conversation-llm.mjs";
import {
  VisionCapabilityCache,
  VisionReviewCache,
  contactSheetDescriptor,
  createVisionReviewEvidence,
  cropRequestDescriptor,
  enforceVisionMode,
  hashImageBytes,
  normalizeVisionConfig,
  probeVisionCapability,
  resizedPreviewDescriptor,
  resolveModelForRole,
  resolveVisionReviewStatus,
  tinyProbeImageBlock,
  tinyProbePngBytes,
  verifyVisionEvidence,
} from "../lib/vision-provider.mjs";

const PNG = tinyProbePngBytes();
const PNG_B64 = PNG.toString("base64");
const IMAGE_BLOCK = {
  type: "image",
  mediaType: "image/png",
  base64: PNG_B64,
  detail: "low",
  label: "probe",
};

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

test("ImageContentBlock encodes for cc, resp, and msg wires", () => {
  const cc = encodeImageContentBlock(IMAGE_BLOCK, "cc");
  assert.deepEqual(cc, {
    type: "image_url",
    image_url: { url: "data:image/png;base64," + PNG_B64, detail: "low" },
  });

  const resp = encodeImageContentBlock(IMAGE_BLOCK, "resp");
  assert.deepEqual(resp, {
    type: "input_image",
    image_url: "data:image/png;base64," + PNG_B64,
    detail: "low",
  });

  const msg = encodeImageContentBlock(IMAGE_BLOCK, "msg");
  assert.deepEqual(msg, {
    type: "image",
    source: { type: "base64", media_type: "image/png", data: PNG_B64 },
  });

  const mixed = [{ type: "text", text: "Inspect this frame." }, IMAGE_BLOCK];
  assert.equal(encodeContentForWire("cc", mixed)[1].type, "image_url");
  assert.equal(encodeContentForWire("resp", mixed)[0].type, "input_text");
  assert.equal(encodeContentForWire("resp", mixed)[1].type, "input_image");
  assert.equal(encodeContentForWire("msg", mixed)[1].source.media_type, "image/png");
});

test("text-only buildRequest payloads stay backward compatible", () => {
  const ccModel = { modelId: "gpt-6-luna", api: "cc", base: "https://api.openai.com/v1", temp: false };
  const cc = buildRequest(ccModel, "sys", [{ role: "user", content: "hi" }], { maxTokens: 32 }, { apiKey: "k" });
  assert.equal(cc.body.messages[1].content, "hi");
  assert.equal(typeof cc.body.messages[1].content, "string");

  const respModel = { modelId: "gpt-6-luna", api: "resp", base: "https://opencode.ai/inference/go/openai/v1", temp: false };
  const resp = buildRequest(respModel, "sys", [{ role: "user", content: "hi" }], { maxTokens: 32 }, { apiKey: "k" });
  assert.equal(resp.body.input[0].content, "hi");

  const msgModel = { modelId: "claude-haiku-5-5", api: "msg", base: "https://api.anthropic.com/v1", provider: "anthropic", temp: true };
  const msg = buildRequest(msgModel, "sys", [{ role: "user", content: "hi" }], { maxTokens: 32 }, { apiKey: "k" });
  assert.equal(msg.body.messages[0].content, "hi");
});

test("buildRequest and stream helper encode image-bearing messages on all three wires", () => {
  const content = [{ type: "text", text: "look" }, IMAGE_BLOCK];
  const cc = buildRequest(
    { modelId: "m", api: "cc", base: "https://example.test/v1", temp: true },
    "",
    [{ role: "user", content }],
    { maxTokens: 16 },
    {},
  );
  assert.equal(cc.body.messages[0].content[1].type, "image_url");
  assert.equal(requestBodyHasImage(cc.body, "cc"), true);

  const resp = buildRequest(
    { modelId: "m", api: "resp", base: "https://example.test/v1", temp: true },
    "",
    [{ role: "user", content }],
    { maxTokens: 16 },
    {},
  );
  assert.equal(resp.body.input[0].content[1].type, "input_image");
  assert.equal(requestBodyHasImage(resp.body, "resp"), true);

  const msg = buildRequest(
    { modelId: "m", api: "msg", base: "https://example.test/v1", temp: true },
    "",
    [{ role: "user", content }],
    { maxTokens: 16 },
    {},
  );
  assert.equal(msg.body.messages[0].content[1].type, "image");
  assert.equal(msg.body.messages[0].content[1].source.type, "base64");
  assert.equal(requestBodyHasImage(msg.body, "msg"), true);

  const encoded = encodeMessagesForWire("cc", [{ role: "user", content: "plain" }]);
  assert.equal(encoded[0].content, "plain");
});

test("capability records stay unverified and never trust provider or model names", () => {
  const openai = capabilityRecordForModel(
    { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc" },
    { id: "openai", wire: "cc" },
  );
  assert.equal(openai.visionStatus, "unverified");
  assert.equal(openai.structuredOutputMode, "json_object");

  const goCc = capabilityRecordForModel(
    { id: "opencode-go:deepseek-v4.1-flash", modelId: "deepseek-v4.1-flash", provider: "opencode-go", api: "cc" },
    { id: "opencode-go", wire: "mixed" },
  );
  const goResp = capabilityRecordForModel(
    { id: "opencode-go:gpt-6-luna", modelId: "gpt-6-luna", provider: "opencode-go", api: "resp" },
    { id: "opencode-go", wire: "mixed" },
  );
  const goMsg = capabilityRecordForModel(
    { id: "opencode-go:claude-haiku-5-5", modelId: "claude-haiku-5-5", provider: "opencode-go", api: "msg" },
    { id: "opencode-go", wire: "mixed" },
  );
  assert.equal(goCc.visionStatus, "unverified");
  assert.equal(goResp.visionStatus, "unverified");
  assert.equal(goMsg.visionStatus, "unverified");
  assert.equal(goResp.structuredOutputMode, "json_schema");
  assert.equal(goMsg.structuredOutputMode, "json_schema");

  const features = modelFeatures(
    { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc" },
    { id: "openai", wire: "cc" },
  );
  assert.equal(typeof features.vision, "boolean");
  const cap = modelCapability(
    { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc" },
    { id: "openai", wire: "cc" },
  );
  assert.equal(cap.visionStatus, "unverified");
});

test("capability probe caches verified results, rejects unsupported models, and never uses names", async () => {
  const cache = new VisionCapabilityCache({ ttlMs: 60_000 });
  let calls = 0;
  const image = tinyProbeImageBlock();
  const fetcher = async (_url, init) => {
    calls += 1;
    const body = JSON.parse(init.body);
    assert.equal(requestBodyHasImage(body, "cc"), true);
    assert.match(JSON.stringify(body), /data:image\/png;base64,/);
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ topLeft: "red", bottomRight: "green" }) } }],
      }),
    };
  };

  const model = { id: "lab:plain-text-looking-name", modelId: "plain-text-looking-name", provider: "lab", api: "cc", base: "http://127.0.0.1:9/v1" };
  const first = await probeVisionCapability({ model, provider: { id: "lab" }, wire: "cc", fetcher, cache });
  assert.equal(first.visionStatus, "verified");
  assert.equal(first.cached, false);
  const second = await probeVisionCapability({ model, provider: { id: "lab" }, wire: "cc", fetcher, cache });
  assert.equal(second.cached, true);
  assert.equal(calls, 1);

  cache.invalidate("lab", model.id, "cc");
  const third = await probeVisionCapability({ model, provider: { id: "lab" }, wire: "cc", fetcher, cache });
  assert.equal(third.cached, false);
  assert.equal(calls, 2);

  const unsupported = await probeVisionCapability({
    model: { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc", base: "http://127.0.0.1:9/v1" },
    provider: { id: "openai" },
    wire: "cc",
    cache: new VisionCapabilityCache(),
    fetcher: async () => ({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: { message: "image_url is unsupported for this model" } }),
    }),
  });
  assert.equal(unsupported.visionStatus, "unsupported");
  assert.equal(unsupported.accepted, false);

  const namedOnly = capabilityRecordForModel(
    { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc" },
    { id: "openai" },
  );
  assert.equal(namedOnly.visionStatus, "unverified");
  assert.equal(image.mediaType, "image/png");
  assert.equal(PNG.readUInt32BE(16), 16);
  assert.equal(PNG.readUInt32BE(20), 16);
});

test("probe cache TTL expires and a name-only candidate stays unverified", async () => {
  let now = 1_000;
  const cache = new VisionCapabilityCache({ ttlMs: 50, now: () => now });
  const model = { id: "xai:grok-4.7", modelId: "grok-4.7", provider: "xai", api: "cc", base: "http://127.0.0.1:9/v1" };
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ choices: [{ message: { content: "{\"topLeft\":\"red\",\"bottomRight\":\"green\"}" } }] }),
    };
  };
  await probeVisionCapability({ model, provider: { id: "xai" }, wire: "cc", fetcher, cache });
  now = 1_020;
  const hit = await probeVisionCapability({ model, provider: { id: "xai" }, wire: "cc", fetcher, cache });
  assert.equal(hit.cached, true);
  now = 1_080;
  const miss = await probeVisionCapability({ model, provider: { id: "xai" }, wire: "cc", fetcher, cache });
  assert.equal(miss.cached, false);
  assert.equal(calls, 2);
});

test("VisionReviewEvidence requires SHA-256 image hash and structured findings", () => {
  const evidence = createVisionReviewEvidence({
    productionId: "prod-1",
    sceneId: "scene-1",
    revision: 3,
    frameTimestamp: 1.25,
    imageBytesRaw: PNG,
    model: "lab:vision",
    provider: "lab",
    wire: "cc",
    reviewPurpose: "final_multimodal_inspection",
    structuredFindings: [{ kind: "crop", summary: "caption sits inside the safe area", severity: "info" }],
    latencyMs: 42,
    usage: { inputTokens: 10, outputTokens: 8, costUsd: 0.0001 },
    proposedChanges: [],
    appliedChanges: [],
    verificationResult: { ok: true },
    requestHadImage: true,
    structuredResponse: true,
  });

  assert.equal(evidence.imageHash, sha256(PNG));
  assert.equal(evidence.imageBytes, PNG.length);
  assert.equal(verifyVisionEvidence(evidence, { imageBytes: PNG }).ok, true);

  assert.equal(verifyVisionEvidence({ verified: true }).ok, false);
  assert.equal(verifyVisionEvidence(true).ok, false);
  assert.equal(verifyVisionEvidence({
    ...evidence,
    imageHash: "not-a-hash",
  }).ok, false);
  assert.equal(verifyVisionEvidence({
    ...evidence,
    imageHash: "a".repeat(64),
  }, { imageBytes: PNG }).ok, false);
  assert.equal(verifyVisionEvidence({
    ...evidence,
    structuredFindings: true,
    structuredResponse: false,
  }).ok, false);
  assert.equal(verifyVisionEvidence({
    ...evidence,
    requestHadImage: false,
  }).ok, false);
  assert.equal(verifyVisionEvidence({
    ...evidence,
    model: "",
  }).ok, false);
});

test("honest fallback never reports multimodal_verified without valid evidence", () => {
  const evidence = createVisionReviewEvidence({
    productionId: "prod-1",
    sceneId: "scene-1",
    revision: 1,
    frameTimestamp: 0,
    imageBytesRaw: PNG,
    model: "lab:vision",
    provider: "lab",
    wire: "msg",
    reviewPurpose: "creative_review",
    structuredFindings: [{ kind: "ok", summary: "staging is readable" }],
    requestHadImage: true,
    structuredResponse: true,
    verificationResult: { ok: true },
  });
  assert.equal(resolveVisionReviewStatus({ mode: "automatic", evidence, imageBytes: PNG }), "multimodal_verified");
  assert.equal(resolveVisionReviewStatus({ mode: "automatic", evidence: { verified: true }, geometryReviewed: true }), "geometry_only_reviewed");
  assert.equal(resolveVisionReviewStatus({ mode: "automatic", geometryReviewed: false }), "awaiting_visual_review");
  assert.equal(resolveVisionReviewStatus({ mode: "required", geometryReviewed: true }), "vision_required_unavailable");
  assert.equal(resolveVisionReviewStatus({ mode: "disabled", geometryReviewed: true }), "geometry_only_reviewed");
});

test("per-role routing preserves the text provider for writing", () => {
  const config = {
    model: "opencode-go:deepseek-v4.1-flash",
    textModel: "opencode-go:deepseek-v4.1-flash",
    visionModel: "openai:gpt-6-luna",
    routing: {
      writing: "opencode-go:deepseek-v4.1-flash",
      creative_review: "anthropic:claude-sonnet-5-6",
      asset_selection: { model: "gemini:gemini-helium" },
    },
  };
  assert.equal(resolveModelForRole("writing", config), "opencode-go:deepseek-v4.1-flash");
  assert.equal(resolveModelForRole("creative_review", config), "anthropic:claude-sonnet-5-6");
  assert.equal(resolveModelForRole("asset_selection", config), "gemini:gemini-helium");
  assert.equal(resolveModelForRole("visual_direction", config), "openai:gpt-6-luna");
  assert.equal(resolveModelForRole("final_multimodal_inspection", config), "openai:gpt-6-luna");
  assert.equal(resolveModelForRole("writing", { model: "opencode-go:deepseek-v4.1-flash" }), "opencode-go:deepseek-v4.1-flash");
});

test("Studio vision modes enforce disabled, automatic, required, review_only, and review_and_repair", () => {
  assert.equal(normalizeVisionConfig({}).mode, "automatic");
  assert.equal(normalizeVisionConfig({ mode: "disabled" }).mode, "disabled");
  assert.equal(normalizeVisionConfig({ vision: { mode: "required", maxInspectionsPerEpisode: 2, timeoutMs: 1500, maxBudgetUsd: 0.25, fallbackPolicy: "fail" } }).maxInspectionsPerEpisode, 2);

  assert.equal(enforceVisionMode({ mode: "disabled" }).allowed, false);
  assert.equal(enforceVisionMode({ mode: "automatic" }).allowed, true);
  assert.equal(enforceVisionMode({ mode: "automatic" }).repair, true);
  assert.equal(enforceVisionMode({ mode: "required" }).allowed, true);
  assert.equal(enforceVisionMode({ mode: "review_only" }).repair, false);
  assert.equal(enforceVisionMode({ mode: "review_and_repair" }).repair, true);
  assert.equal(enforceVisionMode({ mode: "automatic", maxInspectionsPerEpisode: 1 }, { inspectionsUsed: 1 }).allowed, false);
  assert.equal(enforceVisionMode({ mode: "automatic", maxBudgetUsd: 0.1 }, { spentUsd: 0.2 }).reason, "cost_budget");
});

test("VisionReviewCache hits on content address and invalidates on revision change", () => {
  const cache = new VisionReviewCache();
  const parts = {
    imageHash: sha256(PNG),
    reviewPurpose: "visual_direction",
    contextHash: "ctx-1",
    model: "lab:vision",
    reviewVersion: "v1",
    sceneId: "scene-2",
    revision: 4,
    assetRevision: 1,
  };
  cache.set(parts, { sceneId: "scene-2", revision: 4, assetRevision: 1, status: "cached" });
  assert.equal(cache.get(parts).status, "cached");
  cache.invalidate({ sceneId: "scene-2", revision: 5 });
  assert.equal(cache.get(parts), null);

  cache.set(parts, { sceneId: "scene-2", revision: 4, assetRevision: 1, status: "cached" });
  cache.invalidate({ sceneId: "scene-2", assetRevision: 2 });
  assert.equal(cache.get(parts), null);
});

test("evidence records redact secrets and chain-of-thought", () => {
  const secret = "sk-live-SECRET-vision-9999";
  const evidence = createVisionReviewEvidence({
    productionId: "prod-1",
    sceneId: "scene-1",
    revision: 1,
    imageBytesRaw: PNG,
    model: "lab:vision",
    provider: "lab",
    wire: "cc",
    reviewPurpose: "creative_review",
    structuredFindings: [{ kind: "note", summary: "token " + secret + " must not leak" }],
    requestHadImage: true,
    structuredResponse: true,
    verificationResult: { ok: true, reasoning: "private chain of thought", apiKey: secret },
    proposedChanges: [{ apiKey: secret, thinking: "hidden plan" }],
  }, { secrets: [secret] });

  const blob = JSON.stringify(evidence);
  assert.equal(blob.includes(secret), false);
  assert.equal(evidence.verificationResult.reasoning, "[redacted]");
  assert.equal(evidence.verificationResult.apiKey, "[redacted]");
  assert.equal(evidence.proposedChanges[0].thinking, "[redacted]");
  assert.match(evidence.structuredFindings[0].summary, /\[redacted\]/);
});

test("contact-sheet, preview, and crop descriptors stay metadata-only", () => {
  const sheet = contactSheetDescriptor({
    frames: [{ sceneId: "s1", timestamp: 0, imageHash: sha256(PNG) }, { sceneId: "s1", timestamp: 1 }],
    columns: 2,
  });
  assert.equal(sheet.kind, "contact_sheet");
  assert.equal(sheet.columns, 2);
  assert.equal(sheet.frames.length, 2);

  const preview = resizedPreviewDescriptor({ imageHash: sha256(PNG), sourceWidth: 1280, sourceHeight: 720, maxEdge: 320 });
  assert.equal(preview.kind, "resized_preview");
  assert.equal(preview.width, 320);
  assert.equal(preview.height, 180);

  const crop = cropRequestDescriptor({ imageHash: sha256(PNG), x: 10, y: 12, width: 40, height: 18, reason: "text", label: "caption" });
  assert.equal(crop.kind, "full_resolution_crop");
  assert.equal(crop.reason, "text");
  assert.equal(crop.detail, "high");
});

test("conversation provider sends image blocks on the cc wire and keeps text-only calls unchanged", async () => {
  const requests = [];
  const fetcher = async (_url, init) => {
    const body = JSON.parse(init.body);
    requests.push(body);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{
          message: {
            tool_calls: [{ function: { name: "emit_concept", arguments: JSON.stringify({ title: "Seen" }) } }],
          },
          finish_reason: "tool_calls",
        }],
        usage: { prompt_tokens: 8, completion_tokens: 4 },
      }),
    };
  };
  const catalog = {
    providers: [{ id: "fakecc", name: "Fake", wire: "cc", configured: true, keyRequired: true }],
    models: [{
      id: "fakecc:fake-model",
      modelId: "fake-model",
      name: "Fake",
      provider: "fakecc",
      providerName: "Fake",
      api: "cc",
      base: "http://127.0.0.1:9/v1",
      price: "$0.15 in / $0.60 out per 1M",
      temp: true,
      configured: true,
    }],
    customEndpoints: [],
    pluginProviders: [{ id: "fakecc", name: "Fake", wire: "cc", envKeys: [], extraHeaders: {} }],
  };
  const provider = createConversationProvider(
    { id: "cp-vision", provider: { kind: "model", model: "fakecc:fake-model" } },
    {
      getSettings: () => ({ providerKeys: { fakecc: "test-key-1234" } }),
      getCatalog: () => catalog,
      fetcher,
    },
  );

  const textOnly = await provider.complete({
    task: "concept",
    prompt: "Invent.",
    schema: { type: "object", properties: { title: { type: "string" } }, required: ["title"] },
  });
  assert.equal(textOnly.value.title, "Seen");
  assert.equal(typeof requests[0].messages[1].content, "string");

  const withImage = await provider.complete({
    task: "concept",
    prompt: "Inspect.",
    images: [IMAGE_BLOCK],
    schema: { type: "object", properties: { title: { type: "string" } }, required: ["title"] },
  });
  assert.equal(withImage.value.title, "Seen");
  assert.equal(Array.isArray(requests[1].messages[1].content), true);
  assert.equal(requests[1].messages[1].content[1].type, "image_url");
  assert.equal(requestBodyHasImage(requests[1], "cc"), true);
});

test("hashImageBytes matches node crypto SHA-256", () => {
  assert.equal(hashImageBytes(PNG), sha256(PNG));
  assert.equal(hashImageBytes({ base64: PNG_B64 }), sha256(PNG));
});
