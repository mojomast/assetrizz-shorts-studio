import test from "node:test";
import assert from "node:assert/strict";
import {
  OPENCODE_MODELS,
  applySettingsPatch,
  authForModel,
  buildCatalog,
  buildRequest,
  defaultModelId,
  maskSecret,
  publicModels,
  publicSettings,
  resolveModel,
  resolveTemperature,
} from "../lib/providers.mjs";

const SECRET = "sk-openai-TESTSECRET-9f3a";
const CUSTOM_SECRET = "custom-TESTSECRET-42bb";

test("OpenCode Go keeps all 16 models and temp:false guards", () => {
  assert.equal(OPENCODE_MODELS.length, 16);
  const catalog = buildCatalog({ env: { OPENCODE_GO_API_KEY: "go-secret-key" } });
  const go = catalog.models.filter((m) => m.provider === "opencode-go");
  assert.equal(go.length, 16);
  const luna = resolveModel(catalog, "gpt-6-luna");
  assert.equal(luna.api, "resp");
  assert.equal(luna.temp, false);
  const haiku = resolveModel(catalog, "opencode-go:claude-haiku-5-5");
  assert.equal(haiku.api, "msg");
  assert.equal(haiku.temp, false);
  const flash = resolveModel(catalog, "deepseek-v4.1-flash");
  assert.equal(flash.id, "opencode-go:deepseek-v4.1-flash");
  assert.equal(flash.temp, true);
});

test("provider resolution prefers settings keys, then env, and namespaces model ids", () => {
  const catalog = buildCatalog({
    env: { OPENAI_API_KEY: SECRET, XAI_API_KEY: "xai-secret-key" },
    settings: { providerKeys: { openai: "sk-settings-override-1111" } },
  });
  const openai = catalog.providers.find((p) => p.id === "openai");
  assert.equal(openai.configured, true);
  assert.equal(openai.keySource, "settings");
  assert.equal(openai.keyHint, "...1111");
  const grok = resolveModel(catalog, "xai:grok-4.7");
  assert.equal(grok.provider, "xai");
  assert.equal(grok.base, "https://api.x.ai/v1");
  const gemini = catalog.providers.find((p) => p.id === "gemini");
  assert.equal(gemini.configured, false);
  assert.equal(defaultModelId(catalog, { model: "openai:gpt-6-luna" }), "openai:gpt-6-luna");
});

test("custom OpenAI-compatible endpoints come from env and settings", () => {
  const catalog = buildCatalog({
    env: {
      CUSTOM_OPENAI_BASE_URL: "https://llm.example/v1",
      CUSTOM_OPENAI_API_KEY: CUSTOM_SECRET,
      CUSTOM_OPENAI_MODELS: "director-a,director-b",
    },
    settings: {
      customEndpoints: [{
        id: "lab",
        name: "Lab gateway",
        baseUrl: "http://127.0.0.1:8080/v1",
        models: ["lab-model"],
        apiKey: "lab-TESTSECRET-9999",
        headers: { "X-Title": "shorts-header-secret" },
      }],
    },
  });
  const envModel = resolveModel(catalog, "custom-env:director-b");
  assert.equal(envModel.base, "https://llm.example/v1");
  const lab = resolveModel(catalog, "custom-lab:lab-model");
  assert.equal(lab.custom, true);
  const req = buildRequest(lab, "sys", [{ role: "user", content: "hi" }], { temperature: 0.7, maxTokens: 128 }, authForModel(catalog, lab, {
    customEndpoints: catalog.customEndpoints,
  }, {}));
  assert.equal(req.url, "http://127.0.0.1:8080/v1/chat/completions");
  assert.equal(req.headers.Authorization, "Bearer lab-TESTSECRET-9999");
  assert.equal(req.headers["X-Title"], "shorts-header-secret");
  assert.equal(req.body.model, "lab-model");
});

test("plugin providers join the catalog", () => {
  const catalog = buildCatalog({
    env: { ACME_API_KEY: "acme-secret-key" },
    pluginProviders: [{
      id: "acme",
      name: "Acme",
      wire: "cc",
      keyEnv: "ACME_API_KEY",
      defaultBaseUrl: "https://llm.acme.example/v1",
      models: [{ id: "acme-director", name: "Acme Director", temp: true }],
    }],
  });
  const model = resolveModel(catalog, "acme:acme-director");
  assert.equal(model.providerName, "Acme");
  assert.equal(model.configured, true);
});

test("temp:false models omit temperature and the default is 0.7, never 0", () => {
  const catalog = buildCatalog({ env: { OPENAI_API_KEY: SECRET, ANTHROPIC_API_KEY: "anthropic-secret" } });
  const locked = resolveModel(catalog, "openai:gpt-6-luna");
  const open = resolveModel(catalog, "anthropic:claude-sonnet-5-6");
  assert.equal(resolveTemperature(locked, 0.2), undefined);
  assert.equal(resolveTemperature(open, undefined), 0.7);
  assert.notEqual(resolveTemperature(open, undefined), 0);
  const lockedReq = buildRequest(locked, "", [{ role: "user", content: "hi" }], { temperature: 0.9 }, { apiKey: SECRET });
  assert.equal("temperature" in lockedReq.body, false);
  const openReq = buildRequest(open, "sys", [{ role: "user", content: "hi" }], {}, { apiKey: "anthropic-secret" });
  assert.equal(openReq.body.temperature, 0.7);
  assert.equal(openReq.headers["anthropic-version"], "2023-06-01");
  assert.equal(openReq.headers["x-api-key"], "anthropic-secret");
  assert.equal(openReq.url, "https://api.anthropic.com/v1/messages");
});

test("public settings and model lists never include plaintext keys", () => {
  const settings = applySettingsPatch({ temperature: 0.7, providerKeys: {}, customEndpoints: [] }, {
    providerKeys: { openai: SECRET },
    customEndpoints: [{
      id: "lab",
      name: "Lab",
      baseUrl: "https://llm.example/v1",
      models: ["lab-model"],
      apiKey: CUSTOM_SECRET,
      headers: { Authorization: "Bearer header-secret-value" },
    }],
  });
  const catalog = buildCatalog({ env: {}, settings });
  const pub = publicSettings(settings, catalog);
  const models = publicModels(catalog);
  const blob = JSON.stringify({ pub, models });
  assert.equal(blob.includes(SECRET), false);
  assert.equal(blob.includes(CUSTOM_SECRET), false);
  assert.equal(blob.includes("header-secret-value"), false);
  assert.equal(pub.providers.find((p) => p.id === "openai").hint, "...9f3a");
  assert.equal(maskSecret(SECRET).hint, "...9f3a");
  assert.equal(pub.customEndpoints[0].apiKey.configured, true);
  assert.equal(JSON.stringify(pub).includes("providerKeys"), false);
});
