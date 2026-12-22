import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(new URL("../server.mjs", import.meta.url)));
const OPENAI_SECRET = "sk-openai-TESTSECRET-9f3a";
const CUSTOM_SECRET = "custom-TESTSECRET-42bb";

function waitFor(child, ms = 8000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("server start timeout")), ms);
    const onData = (buf) => {
      if (String(buf).includes("listening on")) {
        clearTimeout(timer);
        child.stdout.off("data", onData);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error("server exited " + code));
    });
  });
}

async function getJson(port, pathname, opts) {
  const res = await fetch("http://127.0.0.1:" + port + pathname, opts);
  const text = await res.text();
  return { status: res.status, text, json: JSON.parse(text) };
}

test("API responses never echo plaintext provider keys", async () => {
  const dataDir = await mkdtemp(path.join(tmpdir(), "shorts-mask-"));
  const port = 18000 + Math.floor(Math.random() * 1000);
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      HOSTS: "127.0.0.1",
      DATA_DIR: dataDir,
      OPENAI_API_KEY: OPENAI_SECRET,
      CUSTOM_OPENAI_BASE_URL: "https://llm.example/v1",
      CUSTOM_OPENAI_API_KEY: CUSTOM_SECRET,
      CUSTOM_OPENAI_MODEL: "lab-model",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (buf) => { stderr += buf; });
  try {
    await waitFor(child);
    for (const pathname of ["/api/health", "/api/models", "/api/settings"]) {
      const hit = await getJson(port, pathname);
      assert.equal(hit.status, 200, pathname);
      assert.equal(hit.text.includes(OPENAI_SECRET), false, pathname + " leaked OpenAI key");
      assert.equal(hit.text.includes(CUSTOM_SECRET), false, pathname + " leaked custom key");
    }
    const settings = await getJson(port, "/api/settings");
    const openai = settings.json.providers.find((p) => p.id === "openai");
    assert.equal(openai.configured, true);
    assert.equal(openai.hint, "...9f3a");
    assert.equal(settings.json.providerKeys, undefined);

    const saved = await getJson(port, "/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        providerKeys: { anthropic: "anthropic-TESTSECRET-55cc" },
        customEndpoints: [{
          id: "lab",
          name: "Lab",
          baseUrl: "http://127.0.0.1:9/v1",
          models: ["lab-model"],
          apiKey: "lab-TESTSECRET-77dd",
          headers: { "X-Api-Key": "header-TESTSECRET-88ee" },
        }],
      }),
    });
    assert.equal(saved.status, 200);
    assert.equal(saved.text.includes("anthropic-TESTSECRET-55cc"), false);
    assert.equal(saved.text.includes("lab-TESTSECRET-77dd"), false);
    assert.equal(saved.text.includes("header-TESTSECRET-88ee"), false);
    assert.equal(saved.json.providers.find((p) => p.id === "anthropic").hint, "...55cc");
    assert.ok(saved.json.models === undefined);
    const models = await getJson(port, "/api/models");
    assert.equal(models.text.includes("lab-TESTSECRET-77dd"), false);
    assert.ok(models.json.models.some((m) => m.id === "custom-lab:lab-model"));
    assert.ok(models.json.models.some((m) => m.provider === "opencode-go"));
    assert.equal(models.json.models.filter((m) => m.provider === "opencode-go").length, 16);
    assert.equal(stderr.includes(OPENAI_SECRET), false);
  } finally {
    child.kill("SIGTERM");
    await rm(dataDir, { recursive: true, force: true });
  }
});
