// Targeted tests for server/conversation-llm.mjs.
// No real provider/paid APIs are called: every model call goes to an in-process
// fake HTTP server on 127.0.0.1 (or an injected fetcher). No real env keys needed.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import {
  createConversationProvider,
  extractJson,
  modelFeatures,
  parsePrice,
  estimateCostUsd,
  providerCatalogPayload,
} from "../server/conversation-llm.mjs";
import { buildCatalog } from "../lib/providers.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function startFakeServer(handler) {
  const requests = [];
  const server = http.createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    let json = null;
    try {
      json = JSON.parse(body);
    } catch {
      json = null;
    }
    const record = { method: req.method, url: req.url, headers: req.headers, body: json, raw: body };
    requests.push(record);
    try {
      await handler(record, res, requests);
    } catch (error) {
      if (!res.headersSent) res.writeHead(500, { "Content-Type": "application/json" });
      try {
        res.end(JSON.stringify({ error: { message: "fake handler error" } }));
      } catch {}
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}/v1`,
    port,
    requests,
    close: () =>
      new Promise((resolve) => {
        try {
          server.closeAllConnections?.();
        } catch {}
        server.close(() => resolve());
      }),
  };
}

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(obj));
}

function ccText(text, usage) {
  return {
    id: "fake",
    choices: [{ index: 0, message: { role: "assistant", content: text }, finish_reason: "stop" }],
    ...(usage ? { usage } : {}),
  };
}

function ccTool(name, args, usage) {
  return {
    id: "fake",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: null,
          tool_calls: [{ id: "call_1", type: "function", function: { name, arguments: typeof args === "string" ? args : JSON.stringify(args) } }],
        },
        finish_reason: "tool_calls",
      },
    ],
    ...(usage ? { usage } : {}),
  };
}

function fakeCatalog(base, overrides = {}) {
  const providerId = overrides.provider || "fakecc";
  const api = overrides.api || "cc";
  const modelId = overrides.modelId || "fake-model";
  const model = {
    id: `${providerId}:${modelId}`,
    modelId,
    name: overrides.name || "Fake Model",
    provider: providerId,
    providerName: "Fake Provider",
    api,
    base,
    price: overrides.price ?? "$0.15 in / $0.60 out per 1M",
    temp: true,
    configured: true,
    ...(overrides.model || {}),
  };
  const extraModels = overrides.extraModels || [];
  return {
    providers: [
      {
        id: providerId,
        name: "Fake Provider",
        wire: api,
        configured: true,
        keyRequired: true,
        keyHint: "...1234",
        keySource: "settings",
        baseUrl: base,
        ...(overrides.providerInfo || {}),
      },
      ...(overrides.extraProviders || []),
    ],
    models: [model, ...extraModels],
    customEndpoints: [],
    pluginProviders: [{ id: providerId, name: "Fake Provider", wire: api, envKeys: [], extraHeaders: {} }],
  };
}

function makeProvider({ project, catalog, settings = {}, env = {}, mockComplete, fetcher, maxRepairAttempts, allowReal, getSettings, getCatalog }) {
  return createConversationProvider(project, {
    env,
    getSettings: getSettings || (() => settings),
    getCatalog: getCatalog || (() => catalog),
    fetcher: fetcher || ((url, init) => fetch(url, init)),
    mockComplete,
    ...(maxRepairAttempts !== undefined ? { maxRepairAttempts } : {}),
    ...(allowReal !== undefined ? { allowReal } : {}),
  });
}

const TITLE_SCHEMA = {
  type: "object",
  properties: { title: { type: "string", minLength: 1 } },
  required: ["title"],
  additionalProperties: false,
};

// ---------------------------------------------------------------------------
// Catalog / features / secret redaction
// ---------------------------------------------------------------------------
test("providerCatalogPayload exposes public models, features, defaults and no secrets", async () => {
  const SECRETS = ["sk-cat-SECRET-1234", "ant-cat-SECRET-5555", "lab-cat-SECRET-9999", "hdr-cat-SECRET-7777"];
  const env = { ANTHROPIC_API_KEY: SECRETS[1] };
  const settings = {
    model: "openai:gpt-6-luna",
    providerKeys: { openai: SECRETS[0] },
    customEndpoints: [
      {
        id: "lab",
        name: "Lab gateway",
        baseUrl: "http://127.0.0.1:9/v1",
        models: ["lab-a"],
        apiKey: SECRETS[2],
        headers: { "X-Token": SECRETS[3] },
      },
    ],
  };
  const catalog = buildCatalog({ env, settings });
  const payload = await providerCatalogPayload({ getSettings: () => settings, getCatalog: () => catalog, env });

  assert.equal(payload.voice, "disabled");
  assert.equal(payload.selected, "openai:gpt-6-luna");
  assert.equal(payload.default, "openai:gpt-6-luna");
  assert.equal(payload.configured, true);
  assert.equal(payload.status.voice, "disabled");
  assert.equal(payload.status.selected, "openai:gpt-6-luna");

  const blob = JSON.stringify(payload);
  for (const secret of SECRETS) assert.equal(blob.includes(secret), false, "secret leaked into catalog payload");
  assert.equal(blob.includes("providerKeys"), false);

  const openai = payload.providers.find((p) => p.id === "openai");
  assert.equal(openai.hint, "...1234");
  assert.equal(openai.configured, true);

  const luna = payload.models.find((m) => m.id === "openai:gpt-6-luna");
  assert.equal(luna.configured, true);
  assert.equal(luna.recommended, true);
  assert.equal(luna.features.tools, true);
  assert.equal(luna.features.structured, true);
  assert.equal(luna.features.vision, true);
  assert.equal(luna.features.contextTokens, 128000);
  assert.equal(luna.features.wire, "cc");

  const claude = payload.models.find((m) => m.id === "anthropic:claude-sonnet-5-6");
  assert.equal(claude.configured, true);
  assert.equal(claude.features.wire, "msg");
  assert.equal(claude.features.tools, true);

  const custom = payload.models.find((m) => m.id === "custom-lab:lab-a");
  assert.equal(custom.configured, true);
  assert.equal(custom.features.tools, false);
  assert.equal(custom.features.structured, false);

  // Unconfigured catalog: nothing ready, a free model is recommended, default is still public.
  const emptySettings = {};
  const emptyCatalog = buildCatalog({ env: {}, settings: emptySettings });
  const empty = await providerCatalogPayload({ getSettings: () => emptySettings, getCatalog: () => emptyCatalog, env: {} });
  assert.equal(empty.configured, false);
  assert.equal(empty.status.configured, false);
  assert.equal(empty.models.some((m) => m.configured), false);
  const rec = empty.models.filter((m) => m.recommended);
  assert.equal(rec.length, 1);
  assert.equal(rec[0].free, true);
  assert.equal(JSON.stringify(empty).includes("sk-"), false);
});

test("modelFeatures heuristics are pure and support overrides", () => {
  const cc = { id: "openai:gpt-6-luna", modelId: "gpt-6-luna", provider: "openai", api: "cc" };
  assert.deepEqual(modelFeatures(cc, { id: "openai", wire: "cc" }), {
    structured: true,
    tools: true,
    vision: true,
    contextTokens: 128000,
    jsonMode: true,
    wire: "cc",
  });

  const msg = { id: "anthropic:claude-sonnet-5-6", modelId: "claude-sonnet-5-6", provider: "anthropic", api: "msg" };
  const mf = modelFeatures(msg, { id: "anthropic", wire: "msg" });
  assert.equal(mf.tools, true);
  assert.equal(mf.structured, true);
  assert.equal(mf.jsonMode, false);
  assert.equal(mf.vision, true);
  assert.equal(mf.contextTokens, 200000);

  const resp = { id: "opencode-go:gpt-6-luna", modelId: "gpt-6-luna", provider: "opencode-go", api: "resp", price: "$0.10 in / $0.50 out per 1M" };
  const rf = modelFeatures(resp, { id: "opencode-go", wire: "mixed" });
  assert.equal(rf.structured, true);
  assert.equal(rf.tools, false);
  assert.equal(rf.wire, "resp");
  assert.equal(rf.contextTokens, 128000);

  const free = { id: "opencode-go:subq-savant-1.4-free", modelId: "subq-savant-1.4-free", provider: "opencode-go", api: "resp", price: "$0 · 4M context" };
  assert.equal(modelFeatures(free, null).contextTokens, 4000000);

  const ollama = { id: "ollama:llava3.2", modelId: "llava3.2", provider: "ollama", api: "cc" };
  const of = modelFeatures(ollama, { id: "ollama", wire: "cc", local: true });
  assert.equal(of.tools, false);
  assert.equal(of.structured, false);
  assert.equal(of.vision, true);
  assert.equal(of.contextTokens, 8192);

  const custom = { id: "custom-lab:lab-a", modelId: "lab-a", provider: "custom-lab", api: "cc", custom: true };
  const cf = modelFeatures(custom, { id: "custom-lab", wire: "cc", custom: true });
  assert.equal(cf.tools, false);
  assert.equal(cf.structured, false);
  assert.equal(cf.jsonMode, false);

  // Overrides: provider.features < model.features < explicit argument.
  assert.equal(modelFeatures(custom, { id: "custom-lab", wire: "cc", custom: true, features: { tools: true } }).tools, true);
  assert.equal(modelFeatures({ ...custom, features: { structured: true } }, { id: "custom-lab", features: { structured: false } }).structured, true);
  const overridden = modelFeatures(cc, { id: "openai" }, { tools: false, vision: false, contextTokens: 4096 });
  assert.equal(overridden.tools, false);
  assert.equal(overridden.vision, false);
  assert.equal(overridden.contextTokens, 4096);

  // Non-OpenAI provider names still resolve the wire.
  assert.equal(modelFeatures({ id: "xai:grok-4.7", provider: "xai", api: "cc" }, { id: "xai", wire: "cc" }).vision, true);
});

test("parsePrice / estimateCostUsd / extractJson helpers", () => {
  assert.deepEqual(parsePrice("$0.15 in / $0.60 out per 1M"), { inputPerM: 0.15, outputPerM: 0.6, known: true });
  assert.deepEqual(parsePrice("$0 · contributor (may train on data)"), { inputPerM: 0, outputPerM: 0, known: true });
  assert.equal(parsePrice(""), null);
  assert.equal(parsePrice("free tier").known, false);
  assert.equal(estimateCostUsd({ price: "" }, 100, 100), null);
  assert.equal(estimateCostUsd({ price: "$0.15 in / $0.60 out per 1M" }, 1000, 2000), (1000 * 0.15 + 2000 * 0.6) / 1e6);

  assert.deepEqual(extractJson('```json\n{"a":1}\n```').value, { a: 1 });
  assert.deepEqual(extractJson('Here you go: {"a":{"b":"}"}} thanks').value, { a: { b: "}" } });
  assert.deepEqual(extractJson('[{"a":1}]').value, [{ a: 1 }]);
  assert.equal(extractJson("no json here").ok, false);
  assert.equal(extractJson('{"unterminated": [').ok, false);
});

// ---------------------------------------------------------------------------
// Mock provider
// ---------------------------------------------------------------------------
test("mock provider delegates, validates, labels itself and never touches the network", async () => {
  const calls = [];
  let networkCalls = 0;
  const project = { id: "cp-mock", provider: { kind: "mock" } };
  const mockComplete = async (args) => {
    calls.push(args);
    if (args.task === "flaky" && !args.repair) return { nope: true };
    if (args.task === "garbage") return { title: "" };
    return { title: "Mock title", echo: args.input?.x ?? null, task: args.task };
  };
  const provider = makeProvider({
    project,
    mockComplete,
    fetcher: () => {
      networkCalls++;
      throw new Error("network must not be called for mock provider");
    },
  });

  assert.equal(provider.kind, "mock");
  assert.match(provider.label, /mock/i);
  assert.match(provider.label, /no network|no AI model/i);
  assert.equal(provider.model, "mock");

  const seenValidate = [];
  const schema = {
    type: "object",
    properties: { title: { type: "string", minLength: 1 }, echo: { type: ["number", "null"] }, task: { type: "string" } },
    required: ["title"],
  };
  const result = await provider.complete({
    task: "concept",
    role: "planning",
    input: { x: 7 },
    schema,
    validate: (value) => {
      seenValidate.push(value);
      if (typeof value.title !== "string" || !value.title.trim()) throw new Error("title is required");
    },
  });
  assert.equal(result.value.title, "Mock title");
  assert.equal(result.value.echo, 7);
  assert.equal(result.model, "mock");
  assert.equal(result.mock, true);
  assert.equal(result.attempts, 1);
  assert.equal(result.repaired, false);
  assert.deepEqual({ ...result.usage, calls: 1 }, { inputTokens: 0, outputTokens: 0, costUsd: 0, costKnown: true, estimated: false, reported: false, calls: 1 });
  assert.equal(seenValidate.length, 1);
  assert.equal(calls[0].project.id, "cp-mock");
  assert.equal(calls[0].repair, false);
  assert.equal(calls[0].attempt, 1);
  assert.equal(networkCalls, 0);

  // First response fails schema -> exactly one repair call with repair:true.
  const flaky = await provider.complete({ task: "flaky", schema: { type: "object", required: ["title"] } });
  assert.equal(flaky.value.title, "Mock title");
  assert.equal(flaky.attempts, 2);
  assert.equal(flaky.repaired, true);
  const flakyCalls = calls.filter((c) => c.task === "flaky");
  assert.equal(flakyCalls.length, 2);
  assert.equal(flakyCalls[0].repair, false);
  assert.equal(flakyCalls[1].repair, true);

  // validate() throwing is reported as invalid_output after the bounded repair.
  await assert.rejects(
    provider.complete({ task: "garbage", schema: TITLE_SCHEMA, validate: (v) => { throw new Error("title is too short for the concept"); } }),
    (error) => {
      assert.equal(error.code, "invalid_output");
      assert.equal(error.retryable, true);
      assert.equal(error.attempts, 2);
      assert.match(error.message, /title is too short|title must not be shorter|minLength/i);
      assert.equal(error.usage.costUsd, 0);
      return true;
    },
  );

  // Pre-aborted signal never invokes the mock writer.
  const controller = new AbortController();
  controller.abort();
  const before = calls.length;
  await assert.rejects(provider.complete({ task: "concept", signal: controller.signal }), (error) => {
    assert.equal(error.code, "aborted");
    assert.equal(error.retryable, false);
    return true;
  });
  assert.equal(calls.length, before);

  // Missing mockComplete is a typed provider_error, not a silent model call.
  const broken = createConversationProvider(project, { fetcher: () => { networkCalls++; } });
  await assert.rejects(broken.complete({ task: "concept" }), (error) => error.code === "provider_error" && error.retryable === false);
  assert.equal(networkCalls, 0);
});

// ---------------------------------------------------------------------------
// Native structured output (cc tools, msg tools, resp json_schema)
// ---------------------------------------------------------------------------
test('diagnostics distinguish truncated tool output from a successful repair without copying conversation data', async t => {
  let n=0;
  const server=await startFakeServer((req,res)=>{
    const body=ccTool('emit_concept',n++ ? {title:'Private output'} : '{"title":"Private partial', {prompt_tokens:123,completion_tokens:44});
    if(n===1) body.choices[0].finish_reason='length';
    sendJson(res,200,body);
  });
  t.after(()=>server.close());
  const provider=makeProvider({project:{id:'cp-trace',provider:{kind:'model',model:'fakecc:fake-model'}},catalog:fakeCatalog(server.url),settings:{}});
  const rows=[];
  await provider.complete({task:'concept',prompt:'Private prompt',schema:TITLE_SCHEMA,maxTokens:32000,onAttempt:row=>rows.push(row)});
  assert.equal(rows.length,2);
  assert.equal(rows[0].maxTokens,32000);
  assert.equal(rows[0].finish,'length');
  assert.equal(rows[0].parseError,'Unterminated string');
  assert.equal(rows[0].retry,'repair');
  assert.equal(rows[1].status,'accepted');
  assert.equal(rows[1].outputTokens,44);
  assert.doesNotMatch(JSON.stringify(rows),/Private|Bearer|http:\/\//);
});

test("OpenAI-compatible tool call returns structured value with native flag and cost accounting", async (t) => {
  const server = await startFakeServer((req, res) => {
    const fnName = req.body.tools?.[0]?.function?.name || "emit_concept";
    assert.equal(req.headers.authorization, "Bearer test-key-1234");
    sendJson(res, 200, ccTool(fnName, { title: "Moon Librarian" }, { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 }));
  });
  t.after(() => server.close());

  const catalog = fakeCatalog(server.url, { providerInfo: {} });
  const settings = { providerKeys: { fakecc: "test-key-1234" }, temperature: 0.4 };
  const project = { id: "cp-cc", provider: { kind: "model", model: "fakecc:fake-model" } };
  const provider = makeProvider({ project, catalog, settings });

  const result = await provider.complete({
    task: "concept",
    role: "planning",
    system: "You write tight animated shorts.",
    prompt: "Invent a concept about a librarian on the moon.",
    input: { genre: "sci-fi" },
    schema: TITLE_SCHEMA,
    validate: (value) => {
      assert.equal(value.title, "Moon Librarian");
    },
    maxTokens: 900,
    temperature: 0.3,
  });

  assert.equal(server.requests.length, 1);
  const body = server.requests[0].body;
  assert.equal(server.requests[0].url, "/v1/chat/completions");
  assert.equal(body.model, "fake-model");
  assert.equal(body.stream, false);
  assert.equal(body.max_tokens, 900);
  assert.equal(body.temperature, 0.3);
  assert.equal(body.tools.length, 1);
  assert.equal(body.tools[0].type, "function");
  assert.equal(body.tools[0].function.name, "emit_concept");
  assert.deepEqual(body.tools[0].function.parameters, TITLE_SCHEMA);
  assert.deepEqual(body.tool_choice, { type: "function", function: { name: "emit_concept" } });
  assert.equal(body.response_format, undefined);
  assert.equal(body.messages[0].role, "system");
  assert.match(body.messages[0].content, /emit_concept/);
  assert.match(body.messages[0].content, /You write tight animated shorts\./);
  assert.equal(body.messages[1].role, "user");
  assert.match(body.messages[1].content, /librarian on the moon/);
  assert.match(body.messages[1].content, /"genre": "sci-fi"/);

  assert.deepEqual(result.value, { title: "Moon Librarian" });
  assert.equal(result.native, true);
  assert.equal(result.model, "fakecc:fake-model");
  assert.equal(result.wire, "cc");
  assert.equal(result.attempts, 1);
  assert.equal(result.repaired, false);
  assert.equal(result.raw, JSON.stringify({ title: "Moon Librarian" }));
  assert.equal(result.usage.inputTokens, 1000);
  assert.equal(result.usage.outputTokens, 500);
  assert.ok(Math.abs(result.usage.costUsd - 0.00045) < 1e-12);
  assert.equal(result.usage.costKnown, true);
  assert.equal(result.usage.estimated, false);
  assert.equal(result.usage.reported, true);
});

test("Anthropic messages wire uses tool use, x-api-key + version headers and usage", async (t) => {
  const server = await startFakeServer((req, res) => {
    assert.equal(req.url, "/v1/messages");
    assert.equal(req.headers["x-api-key"], "ant-test-key-5678");
    assert.equal(req.headers["anthropic-version"], "2023-06-01");
    assert.equal(req.body.stream, false);
    assert.equal(req.body.model, "claude-sonnet-5-6");
    assert.match(req.body.system, /emit_concept/);
    assert.equal(req.body.tools[0].name, "emit_concept");
    assert.equal(req.body.tools[0].input_schema.type, "object");
    assert.deepEqual(req.body.tool_choice, { type: "tool", name: "emit_concept" });
    sendJson(res, 200, {
      id: "msg_fake",
      type: "message",
      role: "assistant",
      content: [
        { type: "text", text: "ignored prose" },
        { type: "tool_use", id: "tu_1", name: "emit_concept", input: { title: "Anthropic title" } },
      ],
      stop_reason: "tool_use",
      usage: { input_tokens: 300, output_tokens: 120 },
    });
  });
  t.after(() => server.close());

  const catalog = fakeCatalog(server.url, {
    provider: "anthropic",
    api: "msg",
    modelId: "claude-sonnet-5-6",
    name: "Claude Sonnet 5.6",
    price: "$0.10 in / $0.50 out per 1M",
  });
  const env = { ANTHROPIC_API_KEY: "ant-test-key-5678" };
  const project = { id: "cp-msg", provider: { kind: "model", model: "anthropic:claude-sonnet-5-6" } };
  const provider = makeProvider({ project, catalog, env: { ...env }, settings: {} });
  // authForModel reads the built-in Anthropic env key from deps.env.
  assert.equal(provider.features.tools, true);
  assert.equal(provider.features.wire, "msg");

  const result = await provider.complete({ task: "concept", prompt: "Invent a concept.", schema: TITLE_SCHEMA });
  assert.deepEqual(result.value, { title: "Anthropic title" });
  assert.equal(result.native, true);
  assert.equal(result.wire, "msg");
  assert.equal(result.usage.inputTokens, 300);
  assert.equal(result.usage.outputTokens, 120);
  assert.ok(Math.abs(result.usage.costUsd - (300 * 0.1 + 120 * 0.5) / 1e6) < 1e-12);
});

test("Responses wire uses text.format json_schema and parses output_text", async (t) => {
  const server = await startFakeServer((req, res) => {
    assert.equal(req.url, "/v1/responses");
    assert.equal(req.headers.authorization, "Bearer sk-resp-test-abcd");
    assert.equal(req.body.model, "gpt-6-luna");
    assert.equal(req.body.store, false);
    assert.equal(req.body.tools, undefined);
    assert.ok(req.body.instructions.length > 20);
    assert.equal(req.body.text.format.type, "json_schema");
    assert.equal(req.body.text.format.name, "emit_concept");
    assert.equal(req.body.text.format.schema.type, "object");
    assert.equal(req.body.input[0].role, "user");
    sendJson(res, 200, {
      id: "resp_fake",
      status: "completed",
      output_text: JSON.stringify({ title: "Responses title" }),
      output: [
        { type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify({ title: "Responses title" }) }] },
      ],
      usage: { input_tokens: 80, output_tokens: 20 },
    });
  });
  t.after(() => server.close());

  const catalog = fakeCatalog(server.url, {
    provider: "openai",
    api: "resp",
    modelId: "gpt-6-luna",
    name: "GPT-6 Luna",
    price: "$0.10 in / $0.50 out per 1M",
  });
  const env = { OPENAI_API_KEY: "sk-resp-test-abcd" };
  const project = { id: "cp-resp", provider: { kind: "model", model: "openai:gpt-6-luna" } };
  const provider = makeProvider({ project, catalog, env, settings: {} });

  const result = await provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA });
  assert.deepEqual(result.value, { title: "Responses title" });
  assert.equal(result.native, false);
  assert.equal(result.wire, "resp");
  assert.equal(result.attempts, 1);
  assert.equal(result.usage.inputTokens, 80);
  assert.equal(result.usage.outputTokens, 20);
  assert.ok(Math.abs(result.usage.costUsd - (80 * 0.1 + 20 * 0.5) / 1e6) < 1e-12);
});

// ---------------------------------------------------------------------------
// JSON fallback + bounded repair
// ---------------------------------------------------------------------------
test("custom endpoint without tools: fenced/prose JSON accepted, invalid output repaired once", async (t) => {
  const replies = [];
  const server = await startFakeServer((req, res) => {
    const next = replies.shift() || ccText("no json");
    if (typeof next === "function") return next(req, res);
    sendJson(res, 200, ccText(next, { prompt_tokens: 50, completion_tokens: 20 }));
  });
  t.after(() => server.close());

  const settings = {
    customEndpoints: [
      { id: "lab", name: "Lab gateway", baseUrl: server.url, models: ["lab-model"], apiKey: "lab-secret-key-9876", headers: {} },
    ],
  };
  const catalog = buildCatalog({ env: {}, settings });
  const project = { id: "cp-json", provider: { kind: "model", model: "custom-lab:lab-model" } };
  const provider = makeProvider({ project, catalog, settings, env: {} });
  assert.equal(provider.kind, "model");
  assert.equal(provider.features.tools, false);
  assert.equal(provider.features.structured, false);

  // 1) Prose + fenced JSON on the first try, no repair.
  replies.push('Sure! Here is the concept:\n```json\n{"title": "Fenced Title"}\n```\nEnjoy.');
  const fenced = await provider.complete({ task: "concept", prompt: "Invent a concept.", schema: TITLE_SCHEMA });
  assert.deepEqual(fenced.value, { title: "Fenced Title" });
  assert.equal(fenced.attempts, 1);
  assert.equal(fenced.repaired, false);
  assert.equal(fenced.native, false);
  const firstReq = server.requests[0];
  assert.equal(firstReq.headers.authorization, "Bearer lab-secret-key-9876");
  assert.equal(firstReq.body.model, "lab-model");
  assert.equal(firstReq.body.tools, undefined);
  assert.equal(firstReq.body.tool_choice, undefined);
  assert.equal(firstReq.body.response_format, undefined, "unknown custom gateway must not receive response_format");
  assert.match(firstReq.body.messages[0].content, /JSON/);
  assert.match(firstReq.body.messages[0].content, /"title"/, "JSON schema is embedded in the prompt");
  assert.equal(fenced.usage.costKnown, false, "custom endpoint has no catalog price");
  assert.equal(fenced.usage.costUsd, 0);
  assert.equal(fenced.usage.estimated, true);

  // 2) Invalid text then prose-wrapped JSON on the repair call.
  replies.push("Sorry, I could not do that.", 'Here you go: {"title": "Repaired Title"} Hope that helps!');
  const repaired = await provider.complete({ task: "concept", prompt: "Invent a concept.", schema: TITLE_SCHEMA });
  assert.deepEqual(repaired.value, { title: "Repaired Title" });
  assert.equal(repaired.attempts, 2);
  assert.equal(repaired.repaired, true);
  assert.equal(server.requests.length, 3);
  const repairReq = server.requests[2];
  assert.match(repairReq.body.messages[1].content, /rejected/i);
  assert.match(repairReq.body.messages[1].content, /not valid JSON|not usable/i);
  assert.match(repairReq.body.messages[1].content, /Sorry, I could not do that/);
  assert.equal(repaired.usage.calls, 2);
  assert.equal(repaired.usage.inputTokens, 100);
  assert.equal(repaired.usage.outputTokens, 40);

  // 3) validate() failure is fed back into the bounded repair call.
  let validateCalls = 0;
  replies.push(
    (req, res) => sendJson(res, 200, ccText(JSON.stringify({ title: "bad" }), { prompt_tokens: 10, completion_tokens: 5 })),
    (req, res) => sendJson(res, 200, ccText(JSON.stringify({ title: "A meaningful title" }), { prompt_tokens: 10, completion_tokens: 5 })),
  );
  const validated = await provider.complete({
    task: "concept",
    prompt: "Invent a concept.",
    schema: TITLE_SCHEMA,
    validate: (value) => {
      validateCalls++;
      if (value.title === "bad") throw new Error("title must be meaningful to the brief");
    },
  });
  assert.deepEqual(validated.value, { title: "A meaningful title" });
  assert.equal(validated.attempts, 2);
  assert.equal(validated.repaired, true);
  assert.equal(validateCalls, 2);
  const validateRepair = server.requests[server.requests.length - 1];
  assert.match(validateRepair.body.messages[1].content, /title must be meaningful to the brief/);
  assert.match(validateRepair.body.messages[1].content, /"bad"/);
});

test('scene direction retries unterminated tool JSON from scratch and rejects length-limited partials', async t => {
  const scene = {sceneId:'s2', lighting:'night', placements:[{actorId:'a', x:340, y:560}]};
  const replies = [ccTool('emit_scene_direction', '{"backdropHint":"unfinished-description' + 'x'.repeat(5410)),
    ccTool('emit_scene_direction',scene), ccTool('emit_scene_direction',{}), ccTool('emit_scene_direction',{})];
  replies[2].choices[0].finish_reason = replies[3].choices[0].finish_reason = 'length';
  const server = await startFakeServer((req,res) => sendJson(res,200,replies.shift()));
  t.after(() => server.close());
  const provider = makeProvider({project:{id:'cp-stage',provider:{kind:'model',model:'fakecc:fake-model'}},catalog:fakeCatalog(server.url),settings:{}});
  const request = {task:'scene.direction',role:'scene',input:{scene:{id:'s2'}},schema:{type:'object',properties:{sceneId:{type:'string'}}}};
  const result = await provider.complete(request);
  assert.deepEqual(result.value,scene);
  assert.equal(result.usage.calls,2);
  const retry = server.requests[1].body.messages[1].content;
  assert.match(retry,/Start over/);
  assert.match(retry,/s2/);
  assert.doesNotMatch(retry,/unfinished-description/);
  await assert.rejects(provider.complete(request), error => error.code === 'invalid_output' && error.attempts === 2 && /output limit/.test(error.message));
  assert.equal(server.requests.length,4);
});

test("malformed model output fails with typed invalid_output after bounded attempts", async (t) => {
  const server = await startFakeServer((req, res) => {
    if (req.body.tools) {
      sendJson(res, 200, ccTool("emit_concept", "{not-json", { prompt_tokens: 12, completion_tokens: 3 }));
    } else {
      sendJson(res, 200, ccText("I cannot comply with that request.", { prompt_tokens: 12, completion_tokens: 3 }));
    }
  });
  t.after(() => server.close());

  // Tool mode: malformed tool arguments -> one repair -> typed failure.
  const catalog = fakeCatalog(server.url);
  const project = { id: "cp-bad", provider: { kind: "model", model: "fakecc:fake-model" } };
  const provider = makeProvider({ project, catalog, settings: {} });
  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "invalid_output");
    assert.equal(error.retryable, true);
    assert.equal(error.status, 422);
    assert.equal(error.attempts, 2);
    assert.equal(error.usage.calls, 2);
    assert.equal(error.usage.inputTokens, 24);
    assert.equal(error.usage.outputTokens, 6);
    assert.match(error.problems.join(" "), /Tool arguments were not valid JSON/);
    assert.equal(typeof error.preview, "string");
    return true;
  });
  assert.equal(server.requests.length, 2);

  // JSON fallback: non-JSON prose twice -> typed failure with parse problem.
  const settings = { customEndpoints: [{ id: "lab", name: "Lab", baseUrl: server.url, models: ["lab-model"], headers: {} }] };
  const jsonCatalog = buildCatalog({ env: {}, settings });
  const jsonProject = { id: "cp-bad2", provider: { kind: "model", model: "custom-lab:lab-model" } };
  const jsonProvider = makeProvider({ project: jsonProject, catalog: jsonCatalog, settings, env: {} });
  const before = server.requests.length;
  await assert.rejects(jsonProvider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "invalid_output");
    assert.equal(error.retryable, true);
    assert.equal(error.attempts, 2);
    assert.match(error.problems.join(" "), /not valid JSON/);
    assert.match(error.message, /did not return valid output/);
    return true;
  });
  assert.equal(server.requests.length - before, 2);
});

test("schema validation failures (missing required field / wrong type) are repaired or rejected", async (t) => {
  let reply = { nope: true };
  const server = await startFakeServer((req, res) => {
    sendJson(res, 200, ccTool("emit_concept", reply, { prompt_tokens: 15, completion_tokens: 5 }));
  });
  t.after(() => server.close());

  const catalog = fakeCatalog(server.url);
  const project = { id: "cp-schema", provider: { kind: "model", model: "fakecc:fake-model" } };
  const provider = makeProvider({ project, catalog, settings: {} });

  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "invalid_output");
    assert.equal(error.attempts, 2);
    assert.equal(error.usage.calls, 2);
    assert.match(error.problems.join(" "), /\$\.title is required/);
    assert.match(error.problems.join(" "), /\$\.nope is not allowed/);
    return true;
  });

  // Repair prompt for a native tool failure names the schema problems and prior arguments.
  const repairReq = server.requests[server.requests.length - 1];
  assert.match(repairReq.body.messages[1].content, /\$\.title is required/);
  assert.match(repairReq.body.messages[1].content, /"nope":true/);
  assert.match(repairReq.body.messages[1].content, /Call the function again/);

  // Wrong type is rejected by the lightweight schema check without calling validate().
  reply = { title: 42 };
  let validateCalls = 0;
  await assert.rejects(
    provider.complete({
      task: "concept",
      prompt: "Invent.",
      schema: TITLE_SCHEMA,
      validate: () => {
        validateCalls++;
      },
    }),
    (error) => {
      assert.equal(error.code, "invalid_output");
      assert.match(error.problems.join(" "), /\$\.title must be of type string/);
      return true;
    },
  );
  assert.equal(validateCalls, 0, "validate() only runs when the basic schema checks pass");
});

test("native tools rejected by gateway falls back to JSON prompt within the bounded retry", async (t) => {
  const server = await startFakeServer((req, res) => {
    if (req.body.tools) {
      sendJson(res, 400, { error: { message: "tools are not supported by this model" } });
    } else {
      sendJson(res, 200, ccText(JSON.stringify({ title: "Fallback Title" }), { prompt_tokens: 40, completion_tokens: 10 }));
    }
  });
  t.after(() => server.close());

  const catalog = fakeCatalog(server.url);
  const project = { id: "cp-fb", provider: { kind: "model", model: "fakecc:fake-model" } };
  const provider = makeProvider({ project, catalog, settings: {} });
  assert.equal(provider.features.tools, true);

  const result = await provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA });
  assert.deepEqual(result.value, { title: "Fallback Title" });
  assert.equal(result.attempts, 2);
  assert.equal(result.repaired, true);
  assert.equal(result.native, false);
  assert.equal(server.requests.length, 2);
  assert.ok(server.requests[0].body.tools);
  assert.equal(server.requests[1].body.tools, undefined);
  assert.equal(server.requests[1].body.response_format?.type, "json_object");
  assert.equal(result.usage.calls, 1, "the tool-rejected call produced no usage; only the completed call is counted");
  assert.equal(result.usage.inputTokens, 40);
});

// ---------------------------------------------------------------------------
// Errors, config, routing, abort, usage
// ---------------------------------------------------------------------------
test("unconfigured provider/model throws typed provider_not_configured and never falls back to mock", async () => {
  let fetchCalls = 0;
  let mockCalls = 0;
  const env = {};
  const settings = {};
  const catalog = buildCatalog({ env, settings });
  const project = { id: "cp-nokey", provider: { kind: "model", model: "openai:gpt-6-luna" } };
  const provider = makeProvider({
    project,
    catalog,
    env,
    settings,
    mockComplete: async () => {
      mockCalls++;
      return { title: "should not be used" };
    },
    fetcher: () => {
      fetchCalls++;
      throw new Error("must not call network");
    },
  });

  await assert.rejects(provider.complete({ task: "concept", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_not_configured");
    assert.equal(error.retryable, false);
    assert.equal(error.status, 503);
    assert.match(error.message, /No API key configured for OpenAI/);
    assert.match(error.message, /Settings/);
    return true;
  });
  assert.equal(fetchCalls, 0);
  assert.equal(mockCalls, 0);

  // Unknown model id.
  const unknown = makeProvider({
    project: { id: "cp-unknown", provider: { kind: "model", model: "doesnotexist:model-x" } },
    catalog,
    env,
    settings,
    fetcher: () => {
      fetchCalls++;
      throw new Error("must not call network");
    },
  });
  await assert.rejects(unknown.complete({ task: "concept", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_not_configured");
    assert.equal(error.retryable, false);
    assert.match(error.message, /not available/i);
    return true;
  });

  // allowReal:false disables real providers even when a key exists.
  const configuredCatalog = fakeCatalog("http://127.0.0.1:9/v1");
  const disabled = makeProvider({
    project: { id: "cp-disabled", provider: { kind: "model", model: "fakecc:fake-model" } },
    catalog: configuredCatalog,
    settings: { providerKeys: { fakecc: "fake-key-1234" } },
    allowReal: false,
    fetcher: () => {
      fetchCalls++;
      throw new Error("must not call network");
    },
  });
  await assert.rejects(disabled.complete({ task: "concept", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_not_configured");
    assert.equal(error.retryable, false);
    return true;
  });
  assert.equal(fetchCalls, 0);
  assert.equal(mockCalls, 0);

  // No project.provider.model at all still resolves settings/default, never mock.
  const defaulted = makeProvider({
    project: { id: "cp-default", provider: { kind: "model" } },
    catalog,
    env,
    settings: { model: "openai:gpt-6-luna" },
    fetcher: () => {
      fetchCalls++;
      throw new Error("must not call network");
    },
  });
  await assert.rejects(defaulted.complete({ task: "concept", schema: TITLE_SCHEMA }), (error) => error.code === "provider_not_configured");
  assert.equal(fetchCalls, 0);
});

test("role routing and explicit model override select the right catalog model", async (t) => {
  const server = await startFakeServer((req, res) => {
    sendJson(res, 200, ccTool("emit_concept", { title: "by " + req.body.model }, { prompt_tokens: 20, completion_tokens: 5 }));
  });
  t.after(() => server.close());

  const shared = { base: server.url, provider: "router", api: "cc", providerName: "Router", configured: true, temp: true, price: "$0.10 in / $0.50 out per 1M" };
  const catalog = {
    providers: [{ id: "router", name: "Router", wire: "cc", configured: true, keyRequired: true, keyHint: "...0000" }],
    models: [
      { ...shared, id: "router:model-a", modelId: "model-a", name: "Model A" },
      { ...shared, id: "router:model-b", modelId: "model-b", name: "Model B" },
    ],
    customEndpoints: [],
    pluginProviders: [{ id: "router", name: "Router", wire: "cc", envKeys: [], extraHeaders: {} }],
  };
  const project = {
    id: "cp-route",
    provider: {
      kind: "model",
      model: "router:model-a",
      routing: { writing: "router:model-b", scene: { model: "router:model-a" } },
    },
  };
  const provider = makeProvider({ project, catalog, settings: { model: "router:model-a", providerKeys: { router: "router-key-0000" } } });

  const writing = await provider.complete({ task: "scene.write", role: "writing", prompt: "Write.", schema: TITLE_SCHEMA });
  assert.equal(writing.value.title, "by model-b");
  assert.equal(writing.model, "router:model-b");

  const scene = await provider.complete({ task: "scene.direction", role: "scene", prompt: "Block.", schema: TITLE_SCHEMA });
  assert.equal(scene.value.title, "by model-a");
  assert.equal(scene.model, "router:model-a");

  const explicit = await provider.complete({ task: "concept", role: "review", model: "router:model-b", prompt: "Review.", schema: TITLE_SCHEMA });
  assert.equal(explicit.value.title, "by model-b");

  const defaultRole = await provider.complete({ task: "concept", role: "planning", prompt: "Plan.", schema: TITLE_SCHEMA });
  assert.equal(defaultRole.value.title, "by model-a");

  // role routing beats an explicit model argument for that role.
  const routed = await provider.complete({ task: "scene.write", role: "writing", model: "router:model-a", prompt: "Write.", schema: TITLE_SCHEMA });
  assert.equal(routed.value.title, "by model-b");

  assert.equal(server.requests.length, 5);
  const described = await provider.describe();
  assert.equal(described.model, "router:model-a");
});

test("in-flight and pre-aborted signals produce typed aborted errors and stop calls", async (t) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const server = await startFakeServer(async (req, res) => {
    await gate;
    try {
      sendJson(res, 200, ccTool("emit_concept", { title: "late" }));
    } catch {}
  });
  t.after(async () => {
    release();
    await server.close();
  });

  const catalog = fakeCatalog(server.url);
  const project = { id: "cp-abort", provider: { kind: "model", model: "fakecc:fake-model" } };
  const provider = makeProvider({ project, catalog, settings: {} });

  // Pre-aborted: no request at all.
  const pre = new AbortController();
  pre.abort();
  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA, signal: pre.signal }), (error) => {
    assert.equal(error.code, "aborted");
    assert.equal(error.retryable, false);
    return true;
  });
  assert.equal(server.requests.length, 0);

  // Abort while the HTTP request is in flight.
  const controller = new AbortController();
  const pending = provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA, signal: controller.signal });
  const started = Date.now();
  while (server.requests.length === 0 && Date.now() - started < 2000) await sleep(5);
  assert.equal(server.requests.length, 1, "request should reach the fake server");
  controller.abort();
  await assert.rejects(pending, (error) => {
    assert.equal(error.code, "aborted");
    assert.equal(error.retryable, false);
    assert.equal(error.name, "ConversationProviderError");
    return true;
  });
  await sleep(30);
  assert.equal(server.requests.length, 1, "aborted call must not retry");
  release();
});

test("provider HTTP errors are redacted, classified retryable/non-retryable and retried at most once", async (t) => {
  let mode = "401";
  const server = await startFakeServer((req, res) => {
    if (mode === "401") {
      sendJson(res, 401, { error: { message: "Incorrect API key provided: sk-redact-SECRET-4321 (header Authorization: Bearer sk-redact-SECRET-4321)" } });
    } else if (mode === "500") {
      sendJson(res, 500, { error: { message: "upstream exploded while using sk-redact-SECRET-4321" } });
    } else if (mode === "429") {
      sendJson(res, 429, { error: { message: "slow down" } });
    } else if (mode === "429-retry") {
      sendJson(res, 429, { error: { message: "slow down" } });
    } else if (mode === "ok-after-500") {
      if (server.requests.filter((r) => r.mode !== "x").length === 0) sendJson(res, 500, { error: { message: "transient" } });
    }
  });
  t.after(() => server.close());

  const env = { OPENAI_API_KEY: "sk-redact-SECRET-4321" };
  const settings = {};
  const catalog = buildCatalog({ env, settings });
  // Point the built-in OpenAI entry at the local fake server so no real host is contacted.
  const model = catalog.models.find((m) => m.id === "openai:gpt-6-luna");
  model.base = server.url;
  const project = { id: "cp-err", provider: { kind: "model", model: "openai:gpt-6-luna" } };
  const provider = makeProvider({ project, catalog, env, settings });

  // 401: non-retryable, secret redacted.
  const before401 = server.requests.length;
  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_error");
    assert.equal(error.retryable, false);
    assert.equal(error.status, 401);
    assert.equal(error.providerStatus, 401);
    assert.match(error.message, /Authentication failed for OpenAI/);
    assert.equal(error.message.includes("sk-redact-SECRET-4321"), false);
    assert.match(error.message, /\[redacted\]/);
    return true;
  });
  assert.equal(server.requests.length - before401, 1, "401 must not be retried");

  // 500: retryable, retried once (bounded), still redacted.
  mode = "500";
  const before500 = server.requests.length;
  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_error");
    assert.equal(error.retryable, true);
    assert.equal(error.status, 500);
    assert.equal(error.attempts, 2);
    assert.equal(error.message.includes("sk-redact-SECRET-4321"), false);
    assert.match(error.message, /\[redacted\]/);
    return true;
  });
  assert.equal(server.requests.length - before500, 2, "500 retried exactly once");

  // 429 is retryable too.
  mode = "429";
  const before429 = server.requests.length;
  await assert.rejects(provider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_error");
    assert.equal(error.retryable, true);
    assert.equal(error.status, 429);
    assert.match(error.message, /Rate limited/);
    return true;
  });
  assert.equal(server.requests.length - before429, 2);

  // Payment/forbidden style failures are not retried.
  mode = "401";

  // Network failure: typed retryable provider_error, redacted, bounded.
  let attempts = 0;
  const offline = makeProvider({
    project: { id: "cp-net", provider: { kind: "model", model: "fakecc:fake-model" } },
    catalog: fakeCatalog("http://127.0.0.1:9/v1"),
    settings: { providerKeys: { fakecc: "net-secret-key-9999" } },
    env: {},
    fetcher: async () => {
      attempts++;
      throw new Error("connect ECONNREFUSED with net-secret-key-9999");
    },
  });
  await assert.rejects(offline.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA }), (error) => {
    assert.equal(error.code, "provider_error");
    assert.equal(error.retryable, true);
    assert.equal(error.status, 502);
    assert.equal(error.attempts, 2);
    assert.equal(error.message.includes("net-secret-key-9999"), false);
    assert.match(error.message, /\[redacted\]/);
    return true;
  });
  assert.equal(attempts, 2);

  // Missing usage in the provider response -> estimated tokens/cost, marked estimated.
  const estServer = await startFakeServer((req, res) => sendJson(res, 200, ccText(JSON.stringify({ title: "Estimated" }))));
  t.after(() => estServer.close());
  const estCatalog = fakeCatalog(estServer.url);
  const estProvider = makeProvider({
    project: { id: "cp-est", provider: { kind: "model", model: "fakecc:fake-model" } },
    catalog: estCatalog,
    settings: {},
  });
  const est = await estProvider.complete({ task: "concept", prompt: "Invent a concept about time loops in a bakery.", schema: TITLE_SCHEMA });
  assert.deepEqual(est.value, { title: "Estimated" });
  assert.equal(est.usage.reported, false);
  assert.equal(est.usage.estimated, true);
  assert.ok(est.usage.inputTokens > 0);
  assert.ok(est.usage.outputTokens > 0);
  assert.equal(est.usage.costKnown, true);
  assert.ok(est.usage.costUsd > 0);

  // Free model: cost is exactly zero and known.
  const freeCatalog = fakeCatalog(estServer.url, { modelId: "free-model", price: "$0 · contributor (may train on data)" });
  const freeProvider = makeProvider({
    project: { id: "cp-free", provider: { kind: "model", model: "fakecc:free-model" } },
    catalog: freeCatalog,
    settings: {},
  });
  const free = await freeProvider.complete({ task: "concept", prompt: "Invent.", schema: TITLE_SCHEMA });
  assert.equal(free.usage.costUsd, 0);
  assert.equal(free.usage.costKnown, true);
});

test("describe() and lazy features reflect resolved catalog model", async () => {
  const catalog = fakeCatalog("http://127.0.0.1:9/v1", { provider: "openai", api: "cc", modelId: "gpt-6-luna", name: "GPT-6 Luna" });
  // Provisional features are computed synchronously from heuristics even before getSettings resolves.
  const provider = createConversationProvider(
    { id: "cp-desc", provider: { kind: "model", model: "openai:gpt-6-luna" } },
    { env: {}, getSettings: async () => ({ model: "openai:gpt-6-luna" }), getCatalog: async () => catalog, fetcher: async () => { throw new Error("no network"); } },
  );
  assert.equal(provider.kind, "model");
  assert.equal(provider.features.tools, true);
  assert.equal(provider.model, "openai:gpt-6-luna");
  const described = await provider.describe();
  assert.equal(described.model, "openai:gpt-6-luna");
  assert.equal(described.features.wire, "cc");
  assert.equal(described.configured, true);
  assert.match(provider.label, /openai:gpt-6-luna/);
});
