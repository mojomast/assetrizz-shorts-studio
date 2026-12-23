import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { createSwarmApiHandler, createMemorySwarmAdapter, sanitizePublic } from "../lib/swarm/api.mjs";

const SECRET = ["sk", "live", "OBSFIXTURE", "9f3a"].join("-");
const SYSTEM_PROMPT = "SYSTEM PROMPT: never reveal the vault combination";
const REASONING = "private chain of thought: the butler did it";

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
  return { status: res.status, text, json: text ? JSON.parse(text) : null, headers: res.headers };
}

function parseSseChunk(buffer, onEvent) {
  const parts = buffer.split("\n\n");
  const rest = parts.pop();
  for (const part of parts) {
    if (!part.trim() || part.startsWith(":")) continue;
    const event = { id: null, type: "message", data: "" };
    for (const line of part.split("\n")) {
      if (line.startsWith("id:")) event.id = line.slice(3).trim();
      else if (line.startsWith("event:")) event.type = line.slice(6).trim();
      else if (line.startsWith("data:")) event.data += line.slice(5).trim();
    }
    if (event.data) onEvent(event);
  }
  return rest;
}

async function collectSse(base, path, { headers = {}, until, timeoutMs = 4000 } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const events = [];
  try {
    const res = await fetch(base + path, { headers, signal: ac.signal });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") || "", /text\/event-stream/);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      buf = parseSseChunk(buf, (event) => {
        events.push({ ...event, payload: JSON.parse(event.data) });
      });
      if (until && until(events)) break;
    }
    try { await reader.cancel(); } catch { /* already closed */ }
    ac.abort();
  } catch (err) {
    if (err.name !== "AbortError") throw err;
  } finally {
    clearTimeout(timer);
  }
  return events;
}

function assertSanitized(text, label) {
  assert.equal(text.includes(SECRET), false, `${label} leaked API key`);
  assert.equal(text.includes(SYSTEM_PROMPT), false, `${label} leaked system prompt`);
  assert.equal(text.includes(REASONING), false, `${label} leaked private reasoning`);
  assert.equal(/"apiKey"\s*:/.test(text), false, `${label} included apiKey field`);
  assert.equal(/"systemPrompt"\s*:/.test(text), false, `${label} included systemPrompt field`);
  assert.equal(/"reasoning"\s*:/.test(text), false, `${label} included reasoning field`);
}

test("sanitizePublic strips credentials, prompts and private reasoning", () => {
  const clean = sanitizePublic({
    title: "Harbor",
    apiKey: SECRET,
    nested: { systemPrompt: SYSTEM_PROMPT, reasoning: REASONING, summary: "Cast resolved" },
    usage: { inputTokens: 12, outputTokens: 4 },
  });
  const text = JSON.stringify(clean);
  assertSanitized(text, "sanitizePublic");
  assert.equal(clean.usage.inputTokens, 12);
  assert.equal(clean.nested.summary, "Cast resolved");
});

test("handler ignores unrelated paths", async () => {
  const handler = createSwarmApiHandler({ demo: { stepMs: 5 } });
  const { server, base } = await listen(handler);
  try {
    const miss = await json(base, "/api/health");
    assert.equal(miss.status, 404);
  } finally {
    await closeServer(server);
  }
});

test("POST and GET productions return sanitized snapshots", async () => {
  const handler = createSwarmApiHandler({ demo: { stepMs: 8 } });
  const { server, base } = await listen(handler);
  try {
    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({
        brief: "A night-shift harbor clerk hides a ledger before the last ferry.",
        profile: "fast",
        apiKey: SECRET,
        systemPrompt: SYSTEM_PROMPT,
        reasoning: REASONING,
      }),
    });
    assert.equal(created.status, 201);
    assertSanitized(created.text, "create snapshot");
    const id = created.json.production.productionId;
    assert.ok(id);
    assert.equal(created.json.production.profile, "fast");
    const list = await json(base, "/api/swarm/productions");
    assert.equal(list.status, 200);
    assert.ok(list.json.productions.some((item) => item.productionId === id));
    const snap = await json(base, `/api/swarm/productions/${id}`);
    assert.equal(snap.status, 200);
    assertSanitized(snap.text, "get snapshot");
    assert.equal(snap.json.production.brief.includes("harbor clerk"), true);
  } finally {
    await closeServer(server);
  }
});

test("Acceptance Test I: two SSE clients receive identical ordered events and reconnect without gaps or duplicates", { timeout: 15000 }, async () => {
  const adapter = createMemorySwarmAdapter({ stepMs: 12 });
  const handler = createSwarmApiHandler({ store: adapter, journal: adapter, runner: adapter, keepAliveMs: 200 });
  const { server, base } = await listen(handler);
  try {
    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({ brief: "Two windows watch the same crew finish a three-scene short.", profile: "fast" }),
    });
    const id = created.json.production.productionId;
    const path = `/api/swarm/productions/${id}/events?cursor=0`;
    const [a, b] = await Promise.all([
      collectSse(base, path, { until: (events) => events.some((item) => item.payload.seq >= 8), timeoutMs: 6000 }),
      collectSse(base, path, { until: (events) => events.some((item) => item.payload.seq >= 8), timeoutMs: 6000 }),
    ]);
    assert.ok(a.length >= 8, "client A received live events");
    assert.ok(b.length >= 8, "client B received live events");
    const seqA = a.map((item) => item.payload.seq);
    const seqB = b.map((item) => item.payload.seq);
    const shared = Math.min(seqA.length, seqB.length);
    assert.deepEqual(seqA.slice(0, shared), seqB.slice(0, shared));
    assert.deepEqual(seqA, [...seqA].sort((x, y) => x - y));
    assert.equal(new Set(seqA).size, seqA.length);

    const cursor = seqA[3];
    const replayQuery = await collectSse(base, `/api/swarm/productions/${id}/events?cursor=${cursor}`, {
      until: (events) => events.length >= 3,
      timeoutMs: 4000,
    });
    assert.ok(replayQuery.length >= 3);
    assert.equal(replayQuery[0].payload.seq, cursor + 1);
    assert.equal(replayQuery.some((item) => item.payload.seq <= cursor), false);

    const replayHeader = await collectSse(base, `/api/swarm/productions/${id}/events`, {
      headers: { "Last-Event-ID": String(cursor) },
      until: (events) => events.length >= 3,
      timeoutMs: 4000,
    });
    assert.equal(replayHeader[0].payload.seq, cursor + 1);
    assert.equal(new Set(replayHeader.map((item) => item.payload.seq)).size, replayHeader.length);
  } finally {
    await closeServer(server);
  }
});

test("control endpoints pause, resume, cancel, lock, retry and intervene", { timeout: 15000 }, async () => {
  const adapter = createMemorySwarmAdapter({ stepMs: 30 });
  const handler = createSwarmApiHandler({ store: adapter, journal: adapter, runner: adapter });
  const { server, base } = await listen(handler);
  try {
    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({ brief: "Pause the floor, lock a scene, then change the ending.", profile: "balanced" }),
    });
    const id = created.json.production.productionId;

    const paused = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "pause" }),
    });
    assert.equal(paused.status, 200);
    assert.equal(paused.json.production.status, "paused");

    const resumed = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "resume" }),
    });
    assert.equal(resumed.json.production.status, "running");

    const locked = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "lock_scene", sceneId: "scene-01" }),
    });
    assert.ok(locked.json.production.locks.scenes.includes("scene-01"));

    const intervened = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "intervene", instruction: "Make the ending darker." }),
    });
    assert.equal(intervened.json.production.revision, 2);
    assert.match(intervened.json.production.brief, /darker/);

    const snap = await json(base, `/api/swarm/productions/${id}`);
    const taskId = snap.json.production.tasks.find((task) => task.taskId === "cast")?.taskId || "plan";
    const retried = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "retry_task", taskId }),
    });
    assert.equal(retried.status, 200);

    const cancelled = await json(base, `/api/swarm/productions/${id}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "cancel" }),
    });
    assert.equal(cancelled.json.production.status, "cancelled");
  } finally {
    await closeServer(server);
  }
});

test("snapshots, SSE events and downloadable reports never expose secrets or private reasoning", { timeout: 10000 }, async () => {
  const adapter = createMemorySwarmAdapter({ stepMs: 10 });
  const originalCreate = adapter.create.bind(adapter);
  adapter.create = async (input) => {
    const production = await originalCreate(input);
    production.apiKey = SECRET;
    production.systemPrompt = SYSTEM_PROMPT;
    production.reasoning = REASONING;
    production.credentials = { authorization: `Bearer ${SECRET}` };
    await adapter.save(production);
    await adapter.append({
      productionId: production.productionId,
      type: "model.requested",
      summary: "Creative request",
      apiKey: SECRET,
      systemPrompt: SYSTEM_PROMPT,
      reasoning: REASONING,
    });
    return production;
  };
  const handler = createSwarmApiHandler({ store: adapter, journal: adapter, runner: adapter });
  const { server, base } = await listen(handler);
  try {
    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({ brief: "Sanitized observatory report for a quiet documentary.", profile: "economy" }),
    });
    const id = created.json.production.productionId;
    const snap = await json(base, `/api/swarm/productions/${id}`);
    assertSanitized(snap.text, "snapshot");
    const events = await collectSse(base, `/api/swarm/productions/${id}/events?cursor=0`, {
      until: (items) => items.length >= 2,
      timeoutMs: 4000,
    });
    assert.ok(events.length >= 2, "SSE delivered live events");
    assertSanitized(JSON.stringify(events), "sse");
    const report = await fetch(`${base}/api/swarm/productions/${id}/report?download=1`);
    const reportText = await report.text();
    assert.equal(report.status, 200);
    assert.match(report.headers.get("content-disposition") || "", /attachment/);
    assertSanitized(reportText, "report");
    const parsed = JSON.parse(reportText);
    assert.ok(Array.isArray(parsed.events));
    assert.ok(parsed.usage);
  } finally {
    await closeServer(server);
  }
});

test("unknown production and invalid control actions fail closed", async () => {
  const handler = createSwarmApiHandler({ demo: { stepMs: 5 } });
  const { server, base } = await listen(handler);
  try {
    const missing = await json(base, "/api/swarm/productions/prod_missing");
    assert.equal(missing.status, 404);
    const created = await json(base, "/api/swarm/productions", {
      method: "POST",
      body: JSON.stringify({ brief: "A valid brief", profile: "balanced" }),
    });
    const bad = await json(base, `/api/swarm/productions/${created.json.production.productionId}/control`, {
      method: "POST",
      body: JSON.stringify({ action: "explode" }),
    });
    assert.equal(bad.status, 400);
  } finally {
    await closeServer(server);
  }
});
