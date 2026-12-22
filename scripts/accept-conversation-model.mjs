#!/usr/bin/env node
// End-to-end acceptance for the conversational Director MODEL path.
//
// What this proves (without any paid/external model call):
//   - A real `server.mjs` child process (temp DATA_DIR, clean env with NO provider
//     secrets) is configured through the real `PUT /api/settings` API to use a
//     LOCAL fake OpenAI-compatible endpoint on 127.0.0.1 (ephemeral port).
//   - A conversational project with provider.kind="model" and the resolved catalog
//     model id runs the full production pipeline through `server/conversation-llm.mjs`
//     against that fake HTTP endpoint (custom endpoint => JSON-content fallback).
//   - A built-in `openai:*` provider pointed at the same fake endpoint exercises the
//     native tools/tool_calls path (cc wire), malformed-output repair, a persistent
//     500 failure with completed stages preserved + resume, and a 400 tool-rejection
//     fallback to prompt JSON.
//   - Revision ("make it funnier") and an assistant question reply also go through
//     the model adapter and are accounted in project.usage.
//
// IMPORTANT: the "model" here is a local fake HTTP server. It is NOT real inference.
// All payloads are synthesized deterministically by the fake server. The script
// records every outgoing request and asserts the child environment has no provider
// secrets. No real API is contacted; no soak ports/data are touched.
//
// Run: node scripts/accept-conversation-model.mjs
import { createServer } from 'node:http';
import { createServer as createNetServer } from 'node:net';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { episode as validateEpisode } from '../lib/network.mjs';
import { createConversationProvider } from '../server/conversation-llm.mjs';
import { buildCatalog } from '../lib/providers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EVIDENCE_DIR = path.join(ROOT, 'docs', 'evidence', 'conversation-model-e2e');
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Deliberately fake secrets used only against the local fake endpoint.
const FAKE_CUSTOM_KEY = 'sk-local-fake-secret-1234567890';
const FAKE_CUSTOM_HEADER = 'local-header-secret-9876543210';
const FAKE_OPENAI_KEY = 'sk-local-openai-fake-0987654321';
const SECRETS = [FAKE_CUSTOM_KEY, FAKE_CUSTOM_HEADER, FAKE_OPENAI_KEY];

const FAKE_TITLE = 'The Local Fake Signal';
const FAKE_MARKER = 'LOCAL_FAKE_MODEL';
const CUSTOM_ENDPOINT_ID = 'lab';
const CUSTOM_MODEL = `custom-${CUSTOM_ENDPOINT_ID}:fake-creative`;
const OPENAI_MODEL = 'openai:gpt-6-luna';
const ALL_TASKS = ['brief.interpret', 'concept', 'cast', 'visual', 'outline', 'scene.write', 'scene.direction', 'revision.plan', 'assistant.reply'];

// Do not use the live soak ports (18960/18961) or the default dev port.
const FORBIDDEN_PORTS = new Set([8795, 18960, 18961]);

function log(msg) { console.log(`[accept-conversation-model] ${msg}`); }

function assertNoSecrets(value, where, extra = []) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  for (const secret of [...SECRETS, ...extra]) {
    assert.equal(text.includes(secret), false, `secret leaked in ${where}`);
  }
}

async function freePort() {
  const probe = createNetServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  assert.equal(FORBIDDEN_PORTS.has(port), false, `ephemeral port ${port} collides with a forbidden port`);
  return port;
}

async function waitFor(fn, { timeout = 30000, interval = 60, label = 'condition' } = {}) {
  const start = Date.now();
  let lastError = null;
  while (Date.now() - start < timeout) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) { lastError = error; }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label} (${timeout}ms)${lastError ? `: ${lastError.message}` : ''}`);
}

// ---------------------------------------------------------------------------
// Fake OpenAI-compatible endpoint (LOCAL ONLY — NOT real inference)
// ---------------------------------------------------------------------------
function scanBalanced(text, start) {
  const open = text[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0; let inStr = false; let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return '';
}

function extractInput(userText) {
  const marker = 'INPUT (JSON):';
  const idx = userText.indexOf(marker);
  if (idx < 0) return null;
  let start = idx + marker.length;
  while (start < userText.length && /\s/.test(userText[start])) start++;
  if (userText[start] !== '{' && userText[start] !== '[') return null;
  const slice = scanBalanced(userText, start);
  if (!slice) return null;
  try { return JSON.parse(slice); } catch { return null; }
}

function detectTask(body) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const user = messages.filter(m => m.role === 'user').map(m => String(m.content || '')).join('\n');
  const toolName = body.tools?.[0]?.function?.name || '';
  const promptMatch = user.match(/Task:\s*([a-z][a-z0-9_.]+)\./);
  if (promptMatch && ALL_TASKS.includes(promptMatch[1])) return promptMatch[1];
  const input = extractInput(user);
  if (input && (input.question !== undefined || input.questionText !== undefined)) return 'assistant.reply';
  if (toolName.startsWith('emit_')) {
    const fromTool = toolName.slice('emit_'.length).replace(/_/g, '.');
    if (ALL_TASKS.includes(fromTool)) return fromTool;
  }
  if (input && Array.isArray(input.scenes) === false && input.scene && input.targetSeconds !== undefined) return 'scene.write';
  return promptMatch?.[1] || 'unknown';
}

const NAMES = ['Mara Quill', 'Theo Vale', 'Ivy Cross', 'Owen Reed', 'Nia Park', 'Silas Flint', 'Rosa Vane', 'Eli Moss'];
const ROLES = ['host', 'skeptic', 'producer', 'caller', 'engineer', 'rival', 'intern', 'guest'];
const LOCATIONS = ['studio', 'street', 'restaurant', 'cafe', 'park', 'apartment', 'kitchen', 'classroom', 'library', 'banquet'];
const SCENE_TITLES = ['The Signal Arrives', 'A Voice in the Static', 'Static in the Studio', 'The Long Wave', 'Crossed Frequencies', 'Dead Air', 'The Last Broadcast', 'Tuning Out'];
const clampInt = (v, lo, hi, d) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function splitDuration(target) {
  const t = Math.max(2, Number(target) || 6);
  const d1 = Math.min(30, Math.max(1, Math.round((t / 2) * 10) / 10));
  const d2 = Math.min(30, Math.max(1, Math.round((t - d1) * 10) / 10));
  return [d1, d2];
}

// Synthesize a schema-valid, deterministic response for a task/input.
// This is the fake "model" — not real inference.
function buildValue(task, input) {
  const inp = input && typeof input === 'object' ? input : {};
  const structured = inp.structured || {};
  switch (task) {
    case 'brief.interpret': {
      return {
        genre: 'mystery', tone: 'witty', audience: 'general',
        durationSeconds: Number(structured.durationSeconds) || 10,
        aspectRatio: '16:9', artDirection: 'bold flat vector with neon radio dials',
        constraints: [], themes: ['curiosity', 'friendship'],
      };
    }
    case 'concept': {
      return {
        title: FAKE_TITLE,
        logline: `${FAKE_MARKER}: A night-shift radio host chases a strange signal through the city.`,
        premise: `${FAKE_MARKER}: During one long night on a local station, a host and a skeptic follow a broadcast that seems to be calling them by name.`,
        genre: 'mystery', tone: 'witty', themes: ['curiosity', 'friendship'],
        setting: 'A late-night radio studio and the city outside', conflict: 'The signal predicts callers before they ring in.',
        resolution: 'They trace the signal to a rooftop relay and make peace with the mystery.', tagline: 'Stay tuned. Stay curious.',
      };
    }
    case 'cast': {
      const count = clampInt(inp.count, 1, 8, 2);
      return {
        characters: Array.from({ length: count }, (_, i) => ({
          id: `ch${i + 1}`, name: NAMES[i], role: ROLES[i],
          description: `${FAKE_MARKER}: a ${ROLES[i]} pulled into the night-shift signal.`,
          personality: i === 0 ? 'curious, quick-witted, warm' : 'dry, skeptical, secretly kind',
          appearance: 'studio casual, bold silhouette, strong readable colors',
        })),
      };
    }
    case 'visual': {
      return {
        palette: ['#0f172a', '#f59e0b', '#38bdf8', '#f8fafc'],
        style: 'flat vector noir', lighting: 'night', era: 'present', mood: 'playful suspense',
        notes: `${FAKE_MARKER}: teal shadows with amber radio glow`,
      };
    }
    case 'outline': {
      const count = clampInt(inp.count ?? structured.sceneCount, 1, 8, 2);
      const chars = Array.isArray(inp.characters) ? inp.characters : [];
      const ids = chars.map(c => c.id).filter(Boolean);
      const castIds = ids.length ? ids : ['ch1'];
      return {
        scenes: Array.from({ length: count }, (_, i) => ({
          id: `s${i + 1}`, title: SCENE_TITLES[i % SCENE_TITLES.length],
          location: LOCATIONS[i % LOCATIONS.length], lighting: i === 0 ? 'night' : 'dusk',
          summary: `${FAKE_MARKER}: scene ${i + 1} follows the signal a little further.`, cast: castIds,
        })),
      };
    }
    case 'scene.write': {
      const scene = inp.scene || {};
      const chars = Array.isArray(inp.characters) ? inp.characters : [];
      const known = new Set(chars.flatMap(c => [c.id, c.name].filter(Boolean)));
      let castIds = (Array.isArray(scene.cast) ? scene.cast : []).filter(id => known.has(id));
      if (!castIds.length) castIds = chars.map(c => c.id).filter(Boolean);
      if (!castIds.length) castIds = ['ch1'];
      const [d1, d2] = splitDuration(inp.targetSeconds);
      const revision = scene.mode === 'revision' || !!inp.revision || /funnier|funnier|punch/i.test(String(inp.request || inp.prompt || ''));
      const first = castIds[0];
      const second = castIds[1] || castIds[0];
      return {
        scene: {
          id: scene.id || 's1', title: scene.title || SCENE_TITLES[0], location: scene.location, lighting: scene.lighting,
          cast: castIds,
          lines: [
            { speaker: first, text: revision ? 'Fake local signal, now with extra jokes.' : 'Fake local signal, take one.', duration: d1 },
            { speaker: second, text: revision ? 'It is getting closer and sillier.' : 'It is getting closer now.', duration: d2 },
          ],
        },
      };
    }
    case 'scene.direction': {
      const scene = inp.scene || {};
      return {
        sceneId: scene.id, lighting: scene.lighting || 'night',
        backdropHint: 'A stylized late-night radio studio with glowing dials and a city skyline window',
        mood: 'playful suspense', props: [], soundEvents: [],
      };
    }
    case 'revision.plan': {
      const text = String(inp.text || inp.request || inp.message || '');
      if (/funnier|funny|joke/i.test(text)) {
        return {
          version: 1, summary: 'Made the tone funnier and rewrote the dialogue for a punchier read.', intent: 'funnier',
          operations: [{ op: 'tone', tone: 'funnier', instruction: `Make it funnier: ${text}`.slice(0, 400) }],
        };
      }
      if (/press conference|replace/i.test(text)) {
        return {
          version: 1, summary: 'Replaced a scene with a press conference.', intent: 'revision',
          operations: [{ op: 'scene.replace', sceneIndex: 1, title: 'Press Conference', description: 'A press conference in the studio', instruction: text.slice(0, 300) }],
        };
      }
      return {
        version: 1, summary: 'Applied a light polish pass.', intent: 'improve',
        operations: [{ op: 'improve', instruction: text.slice(0, 300) || 'polish' }],
      };
    }
    case 'assistant.reply': {
      return {
        text: `Local fake director here: "${FAKE_TITLE}" follows a night-shift radio host who hears a signal that knows too much. This answer came from the local fake model endpoint (not real inference).`,
      };
    }
    default:
      return {};
  }
}

function createFakeProvider() {
  const state = {
    requests: [],
    faults: {
      malformedOnce: null, // { task, remaining }
      fail: null,          // { task, status, message }
      rejectTools: false,
      omitUsageOn: null,   // task name
    },
  };
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const n = state.requests.length + 1;
      const raw = Buffer.concat(chunks).toString('utf8');
      let body = null;
      try { body = JSON.parse(raw || '{}'); } catch { /* handled below */ }
      const send = (status, payload) => {
        const text = JSON.stringify(payload);
        res.writeHead(status, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(text), Connection: 'close' });
        res.end(text);
      };
      if (!body) { state.requests.push({ n, at: Date.now(), badJson: true }); return send(400, { error: { message: 'invalid JSON body' } }); }
      const messages = Array.isArray(body.messages) ? body.messages : [];
      const systemText = String(messages.find(m => m.role === 'system')?.content || '');
      const userText = messages.filter(m => m.role === 'user').map(m => String(m.content || '')).join('\n');
      const input = extractInput(userText);
      const task = detectTask(body);
      const toolMode = Array.isArray(body.tools) && body.tools.length > 0 && !!body.tool_choice;
      const toolName = body.tools?.[0]?.function?.name || null;
      const record = {
        n, at: Date.now(), method: req.method, path: req.url, model: body.model || null, stream: body.stream,
        auth: req.headers.authorization || '', fakeHeader: String(req.headers['x-fake-auth'] || ''),
        task, input, maxTokens: body.max_tokens ?? body.max_output_tokens,
        toolMode, toolName, jsonMode: !!body.response_format,
        hasTaskInPrompt: new RegExp(`Task:\\s*${task.replace(/\./g, '\\.')}`).test(userText),
        hasInputJson: !!input,
        hasSchemaInSystem: /JSON schema|call the function "emit_/.test(systemText),
        schemaRootObject: body.tools?.[0]?.function?.parameters?.type === 'object' || /"type":"object"/.test(systemText),
        repairHint: /previous response was rejected/i.test(userText),
        systemChars: systemText.length, userChars: userText.length,
        status: null, responseMode: null,
      };
      state.requests.push(record);

      if (req.method !== 'POST' || !/\/v1\/chat\/completions$/.test(String(req.url))) {
        record.status = 404; record.responseMode = 'bad-route';
        return send(404, { error: { message: 'not found' } });
      }

      if (state.faults.rejectTools && toolMode) {
        record.status = 400; record.responseMode = 'reject-tools-400';
        return send(400, { error: { message: 'tools are not supported by this endpoint (fake local test)' } });
      }
      if (state.faults.fail && state.faults.fail.task === task) {
        record.status = state.faults.fail.status || 500; record.responseMode = 'injected-failure';
        return send(record.status, { error: { message: state.faults.fail.message || 'fake local failure' } });
      }

      const usageFor = (outText) => {
        if (state.faults.omitUsageOn === task) return undefined;
        const prompt_tokens = Math.max(1, Math.ceil((record.systemChars + record.userChars) / 4));
        const completion_tokens = Math.max(1, Math.ceil(String(outText).length / 4));
        return { prompt_tokens, completion_tokens, total_tokens: prompt_tokens + completion_tokens };
      };

      const malformed = state.faults.malformedOnce && state.faults.malformedOnce.task === task && state.faults.malformedOnce.remaining > 0;
      if (malformed) {
        state.faults.malformedOnce.remaining -= 1;
        record.status = 200;
        if (toolMode) {
          record.responseMode = 'malformed-tool-args';
          const badArgs = '{"title": "Broken malformed output", "logline":';
          const usage = usageFor(badArgs);
          return send(200, {
            id: `chatcmpl-fake-${n}`, object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: body.model,
            choices: [{ index: 0, message: { role: 'assistant', content: null, tool_calls: [{ id: `call_fake_${n}`, type: 'function', function: { name: toolName, arguments: badArgs } }] }, finish_reason: 'tool_calls' }],
            ...(usage ? { usage } : {}),
          });
        }
        record.responseMode = 'malformed-json-content';
        const badText = '{"title": "Broken malformed output", "logline":';
        const usage = usageFor(badText);
        return send(200, {
          id: `chatcmpl-fake-${n}`, object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: body.model,
          choices: [{ index: 0, message: { role: 'assistant', content: badText }, finish_reason: 'stop' }],
          ...(usage ? { usage } : {}),
        });
      }

      const value = buildValue(task, input);
      const outText = JSON.stringify(value);
      const usage = usageFor(outText);
      record.status = 200;
      if (toolMode) {
        record.responseMode = 'tool_calls';
        return send(200, {
          id: `chatcmpl-fake-${n}`, object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: body.model,
          choices: [{ index: 0, message: { role: 'assistant', content: null, tool_calls: [{ id: `call_fake_${n}`, type: 'function', function: { name: toolName, arguments: outText } }] }, finish_reason: 'tool_calls' }],
          ...(usage ? { usage } : {}),
        });
      }
      record.responseMode = 'json-content';
      return send(200, {
        id: `chatcmpl-fake-${n}`, object: 'chat.completion', created: Math.floor(Date.now() / 1000), model: body.model,
        choices: [{ index: 0, message: { role: 'assistant', content: outText }, finish_reason: 'stop' }],
        ...(usage ? { usage } : {}),
      });
    });
  });
  return {
    state,
    async start() {
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const { port } = server.address();
      assert.equal(FORBIDDEN_PORTS.has(port), false);
      return { port, baseUrl: `http://127.0.0.1:${port}/v1` };
    },
    async close() {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(() => resolve()));
    },
    since(index) { return state.requests.slice(index); },
    clearFaults() { state.faults.malformedOnce = null; state.faults.fail = null; state.faults.rejectTools = false; state.faults.omitUsageOn = null; },
  };
}

// ---------------------------------------------------------------------------
// Real app child process harness
// ---------------------------------------------------------------------------
async function startApp(tempRoot) {
  const dataDir = path.join(tempRoot, 'data');
  mkdirSync(dataDir, { recursive: true });
  const [port, viewerPort] = [await freePort(), await freePort()];
  const env = {
    PATH: process.env.PATH, PATHEXT: process.env.PATHEXT,
    SystemRoot: process.env.SystemRoot, SystemDrive: process.env.SystemDrive, ComSpec: process.env.ComSpec,
    TEMP: tempRoot, TMP: tempRoot, TMPDIR: tempRoot,
    USERPROFILE: process.env.USERPROFILE, HOME: process.env.HOME || process.env.USERPROFILE,
    APPDATA: process.env.APPDATA, LOCALAPPDATA: process.env.LOCALAPPDATA,
    DATA_DIR: dataDir, HOSTS: '127.0.0.1', PORT: String(port), VIEWER_PORT: String(viewerPort),
    NODE_ENV: 'test',
  };
  // Hard guarantee: no provider secrets / provider env config reach the child.
  for (const key of Object.keys(env)) {
    assert.equal(/^(OPENAI|ANTHROPIC|OPENROUTER|GEMINI|XAI|OPENCODE|CUSTOM_OPENAI|OLLAMA|TV_SHOWRUNNER)/i.test(key), false, `child env must not carry ${key}`);
  }
  let child = null;
  let stdout = ''; let stderr = '';
  child = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', c => { stdout = (stdout + c).slice(-20000); });
  child.stderr.on('data', c => { stderr = (stderr + c).slice(-20000); });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server did not start in time. stderr: ${stderr.slice(-600)}`)), 20000);
    const onData = c => {
      if (String(c).includes(`listening on 127.0.0.1:${port}`)) { clearTimeout(timer); resolve(); }
    };
    child.stdout.on('data', onData);
    child.once('exit', code => { clearTimeout(timer); reject(new Error(`server exited early (${code}): ${stderr.slice(-800)}`)); });
  });
  async function request(pathname, { method = 'GET', body, host = port, expect, raw = false } = {}) {
    const res = await fetch(`http://127.0.0.1:${host}${pathname}`, {
      method,
      headers: { Connection: 'close', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { /* non JSON */ }
    if (expect !== undefined && res.status !== expect) {
      assert.fail(`${method} ${pathname}: expected ${expect}, got ${res.status}: ${text.slice(0, 500)}`);
    }
    return raw ? { status: res.status, headers: res.headers, text, json } : (json ?? text);
  }
  return {
    dataDir, port, viewerPort, request, env,
    get stdout() { return stdout; },
    get stderr() { return stderr; },
    async stop() {
      if (!child || child.exitCode !== null) return;
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    },
  };
}

async function getProject(app, id) {
  return app.request(`/api/creative/projects/${id}`, { expect: 200 });
}

async function waitProject(app, id, predicate, label, timeout = 30000) {
  return waitFor(async () => {
    const p = await getProject(app, id);
    return predicate(p) ? p : null;
  }, { timeout, label });
}

async function waitJobDone(app, id, jobId, label, timeout = 30000) {
  return waitProject(app, id, p => (p.job?.id === jobId || p.job?.id === undefined) && ['completed', 'failed', 'cancelled'].includes(p.job?.status || p.status) && (p.job?.status !== 'running'), label, timeout);
}

function summarizeRequests(requests) {
  const byTask = {};
  const byMode = {};
  for (const r of requests) {
    const t = r.task || 'unknown';
    byTask[t] = byTask[t] || { requests: 0, statuses: {}, modes: {}, toolMode: 0 };
    byTask[t].requests++;
    byTask[t].statuses[r.status] = (byTask[t].statuses[r.status] || 0) + 1;
    byTask[t].modes[r.responseMode] = (byTask[t].modes[r.responseMode] || 0) + 1;
    if (r.toolMode) byTask[t].toolMode++;
    const m = r.toolMode ? 'tools/tool_calls' : (r.jsonMode ? 'json_content+response_format' : 'json_content_fallback');
    byMode[m] = (byMode[m] || 0) + 1;
  }
  return { total: requests.length, byTask, byMode };
}

// ---------------------------------------------------------------------------
// Main acceptance flow
// ---------------------------------------------------------------------------
async function main() {
  const startedAt = Date.now();
  const tempRoot = mkdtempSync(path.join(tmpdir(), 'conv-model-e2e-'));
  const fake = createFakeProvider();
  const evidence = { startedAt: new Date().toISOString(), note: 'LOCAL fake OpenAI-compatible endpoint — NOT real inference', checks: {} };
  let app = null;
  let stage = 'init';
  try {
    const fakeInfo = await fake.start();
    log(`fake OpenAI-compatible endpoint on ${fakeInfo.baseUrl} (local only, not real inference)`);
    app = await startApp(tempRoot);
    log(`real app on 127.0.0.1:${app.port} (viewer ${app.viewerPort}), DATA_DIR=${app.dataDir}, clean env (${Object.keys(app.env).length} vars, no provider secrets)`);
    evidence.app = { port: app.port, viewerPort: app.viewerPort, dataDirKind: 'temp', envKeys: Object.keys(app.env).sort() };
    evidence.fake = { baseUrl: fakeInfo.baseUrl, fakeEndpointOnly: true, realInference: false };

    // ---- 1. Configure custom endpoint through real PUT /api/settings ----
    stage = 'settings-custom-endpoint';
    const put = await app.request('/api/settings', {
      method: 'PUT', expect: 200,
      body: {
        model: CUSTOM_MODEL,
        maxTokens: 32000,
        customEndpoints: [{
          id: CUSTOM_ENDPOINT_ID, name: 'Local fake endpoint (NOT real inference)',
          baseUrl: fakeInfo.baseUrl, models: ['fake-creative'],
          apiKey: FAKE_CUSTOM_KEY, headers: { 'X-Fake-Auth': FAKE_CUSTOM_HEADER },
        }],
      },
    });
    assert.equal(put.model, CUSTOM_MODEL);
    assert.equal(put.customEndpoints.length, 1);
    assert.equal(put.customEndpoints[0].apiKey.configured, true);
    assert.equal(put.customEndpoints[0].apiKey.hint, '...7890');
    assert.equal(put.customEndpoints[0].headers['X-Fake-Auth'].hint, '...3210');
    assertNoSecrets(put, 'PUT /api/settings response');
    const getSettings = await app.request('/api/settings', { expect: 200 });
    assertNoSecrets(getSettings, 'GET /api/settings');
    assert.equal(getSettings.model, CUSTOM_MODEL);

    const providers = await app.request('/api/creative/providers', { expect: 200 });
    assertNoSecrets(providers, 'GET /api/creative/providers');
    const customModel = providers.models.find(m => m.id === CUSTOM_MODEL);
    assert.ok(customModel, 'custom model appears in /api/creative/providers');
    assert.equal(customModel.provider, `custom-${CUSTOM_ENDPOINT_ID}`);
    assert.equal(customModel.configured, true);
    assert.equal(customModel.custom, true);
    assert.equal(customModel.features.tools, false, 'custom endpoints default to safe prompt-JSON fallback');
    assert.equal(customModel.features.structured, false);
    assert.equal(customModel.features.wire, 'cc');
    assert.equal(customModel.recommended, true);
    assert.equal(providers.selected, CUSTOM_MODEL);
    const customProvider = providers.providers.find(p => p.id === `custom-${CUSTOM_ENDPOINT_ID}`);
    assert.ok(customProvider && customProvider.configured && customProvider.hint === '...7890');
    assert.equal(providers.providers.filter(p => p.id === 'openai' || p.id === 'anthropic' || p.id === 'openrouter' || p.id === 'opencode-go').every(p => !p.configured), true, 'no built-in provider should be configured from the clean env');

    const models = await app.request('/api/models', { expect: 200 });
    assertNoSecrets(models, 'GET /api/models');
    const modelEntry = models.models.find(m => m.id === CUSTOM_MODEL);
    assert.ok(modelEntry && modelEntry.configured && modelEntry.modelId === 'fake-creative');
    assert.equal(models.default, CUSTOM_MODEL);
    const status = await app.request('/api/creative/status', { expect: 200 });
    assertNoSecrets(status, 'GET /api/creative/status');
    assert.equal(status.provider.configured, true);
    assert.equal(status.provider.model, CUSTOM_MODEL);
    assert.equal(status.voice, 'disabled');
    evidence.checks.settings = {
      model: put.model, endpointId: `custom-${CUSTOM_ENDPOINT_ID}`, baseUrl: fakeInfo.baseUrl,
      providersSelected: providers.selected,
      customModelFeatures: customModel.features,
      builtInProvidersConfigured: providers.providers.filter(p => p.configured).map(p => p.id),
      settingsMasked: { apiKey: put.customEndpoints[0].apiKey, header: put.customEndpoints[0].headers['X-Fake-Auth'] },
    };
    log(`settings configured: ${CUSTOM_MODEL} -> ${fakeInfo.baseUrl} (tools=${customModel.features.tools}, structured=${customModel.features.structured})`);

    // ---- 2. Main production through the custom (JSON fallback) model path ----
    stage = 'custom-project-produce';
    const reqStart1 = fake.state.requests.length;
    const brief1 = 'A 10-second mystery with two scenes and two characters in a late-night radio studio.';
    const created = await app.request('/api/creative/projects', {
      method: 'POST', expect: 201,
      body: { mode: 'quick', provider: { kind: 'model', model: CUSTOM_MODEL }, brief: brief1 },
    });
    const id1 = created.id;
    assert.equal(created.provider.kind, 'model');
    assert.equal(created.provider.model, CUSTOM_MODEL);
    assert.equal(created.status, 'running');
    let p1 = await waitProject(app, id1, p => ['completed', 'failed', 'cancelled'].includes(p.status), 'custom-endpoint production');
    assert.equal(p1.status, 'completed', `production failed: ${JSON.stringify(p1.lastError)}`);
    assert.equal(p1.provider.kind, 'model');
    assert.equal(p1.provider.model, CUSTOM_MODEL);
    assert.equal(p1.stages.every(s => ['succeeded', 'skipped'].includes(s.status)), true);
    assert.doesNotThrow(() => validateEpisode(p1.episode));
    assert.equal(p1.episode.id, p1.episodeId);
    assert.equal(p1.episode.title, FAKE_TITLE);
    assert.equal(p1.creative.concept.title, FAKE_TITLE);
    assert.match(p1.creative.concept.logline, /LOCAL_FAKE_MODEL/);
    const lineTexts1 = p1.episode.lines.map(l => l.text).join(' | ');
    assert.match(lineTexts1, /Fake local signal/);
    assert.ok(p1.creative.characters.some(c => c.name === 'Mara Quill'));
    assert.equal(p1.creative.screenplay.scenes.length, 2);
    assert.equal(p1.episode.cast.length, 2);
    // Usage: real calls counted, tokens > 0, unknown-price custom endpoint cost 0.
    assert.ok(p1.usage.calls > 0, 'usage.calls > 0');
    assert.ok(p1.usage.inputTokens > 0, 'usage.inputTokens > 0');
    assert.ok(p1.usage.outputTokens > 0, 'usage.outputTokens > 0');
    assert.equal(p1.usage.costUsd, 0);
    assert.equal(p1.usage.model, CUSTOM_MODEL);
    // project.usage.byStage is keyed by STAGE id (screenplay.write / scenes.direction)
    for (const [stageId, expectedCalls] of [['brief.interpret', 1], ['concept', 1], ['cast', 1], ['visual', 1], ['outline', 1], ['screenplay.write', 2], ['scenes.direction', 2]]) {
      assert.equal(p1.usage.byStage[stageId]?.calls, expectedCalls, `byStage.${stageId}`);
    }
    const reqs1 = fake.since(reqStart1);
    assert.equal(reqs1.every(r => r.path === '/v1/chat/completions' && r.model === 'fake-creative'), true);
    assert.equal(reqs1.every(r => r.toolMode === false), true, 'custom endpoint uses JSON-content fallback (no tools)');
    assert.equal(reqs1.every(r => r.status === 200 && r.responseMode === 'json-content'), true);
    assert.equal(reqs1.every(r => r.auth === `Bearer ${FAKE_CUSTOM_KEY}`), true, 'configured endpoint key sent as Bearer to local endpoint');
    assert.equal(reqs1.every(r => r.fakeHeader === FAKE_CUSTOM_HEADER), true, 'configured custom header sent');
    assert.equal(reqs1.every(r => r.hasTaskInPrompt && r.hasInputJson && r.hasSchemaInSystem && r.schemaRootObject), true, 'prompt includes task name, input JSON and schema');
    const tasks1 = reqs1.map(r => r.task);
    for (const t of ['brief.interpret', 'concept', 'cast', 'visual', 'outline', 'scene.write', 'scene.direction']) {
      assert.ok(tasks1.includes(t), `fake server saw task ${t}`);
    }
    assert.equal(tasks1.filter(t => t === 'scene.write').length, 2);
    assert.equal(tasks1.filter(t => t === 'scene.direction').length, 2);
    for (const r of reqs1.filter(r => r.task === 'scene.direction')) {
      assert.equal(r.maxTokens, 32000, 'scene staging must use the saved server output limit');
    }
    assertNoSecrets(p1, 'GET project (custom path)');
    assertNoSecrets(JSON.stringify(p1), 'project JSON raw');
    const totalDur1 = p1.episode.lines.reduce((s, l) => s + l.duration, 0);
    evidence.checks.customPath = {
      projectId: id1, provider: p1.provider, brief: brief1,
      status: p1.status, episodeId: p1.episodeId, episodeTitle: p1.episode.title,
      scenes: p1.creative.screenplay.scenes.length, cast: p1.episode.cast,
      lines: p1.episode.lines.map(l => ({ text: l.text, duration: l.duration })),
      durationSeconds: totalDur1,
      usage: p1.usage,
      modelRequests: summarizeRequests(reqs1),
      sampleRequest: { path: reqs1[0].path, model: reqs1[0].model, toolMode: reqs1[0].toolMode, jsonMode: reqs1[0].jsonMode, hasTaskInPrompt: reqs1[0].hasTaskInPrompt, hasInputJson: reqs1[0].hasInputJson, hasSchemaInSystem: reqs1[0].hasSchemaInSystem },
      lineTexts: lineTexts1.slice(0, 400),
    };
    log(`custom-endpoint project completed: ${p1.episodeId}, ${totalDur1}s, ${p1.episode.lines.length} lines, usage calls=${p1.usage.calls} in=${p1.usage.inputTokens} out=${p1.usage.outputTokens} cost=$${p1.usage.costUsd}`);

    // ---- 3. Revision through the model path ("make it funnier") ----
    stage = 'custom-project-revision';
    const reqStartRev = fake.state.requests.length;
    const beforeLines1 = JSON.stringify(p1.episode.lines.map(l => l.text));
    const beforeVersions = p1.versions.length;
    const revPost = await app.request(`/api/creative/projects/${id1}/messages`, { method: 'POST', expect: 202, body: { text: 'make it funnier' } });
    assert.equal(revPost.job.kind, 'revise');
    p1 = await waitProject(app, id1, p => p.job?.id === revPost.job.id ? ['completed', 'failed'].includes(p.job.status) : false, 'revision job', 30000);
    assert.equal(p1.job.status, 'completed', `revision failed: ${JSON.stringify(p1.job.error)}`);
    assert.equal(p1.versions.length, beforeVersions + 1, 'revision saved a new version');
    assert.doesNotThrow(() => validateEpisode(p1.episode));
    const afterLines1 = JSON.stringify(p1.episode.lines.map(l => l.text));
    assert.notEqual(afterLines1, beforeLines1, 'revision changed episode dialogue');
    assert.match(p1.episode.lines.map(l => l.text).join(' | '), /extra jokes/);
    assert.match(p1.creative.revisionPlan.summary, /funnier/i);
    const metaTail = p1.messages.slice(-1)[0];
    assert.equal(metaTail.role, 'assistant');
    assert.equal(metaTail.meta.kind, 'revision');
    assert.equal(p1.creative.revisionPlan.raw.version, 1);
    assert.equal(p1.creative.revisionPlan.raw.operations[0].op, 'tone');
    const reqsRev = fake.since(reqStartRev);
    const revTasks = summarizeRequests(reqsRev);
    assert.ok(revTasks.byTask['revision.plan']?.requests >= 1, 'fake server saw revision.plan');
    assert.equal(revTasks.byTask['scene.write']?.requests, 2, 'revision rewrote both scenes through model');
    assert.equal(reqsRev.filter(r => r.task === 'scene.write').every(r => r.input?.scene?.mode === 'revision'), true);
    assert.ok(reqsRev.every(r => r.toolMode === false && r.status === 200), 'revision used custom JSON fallback path');
    assert.ok(p1.usage.byStage['revision.plan']?.calls === 1);
    assert.ok(p1.usage.byStage['revision.apply']?.calls === 2);
    assert.equal(p1.usage.byStage['screenplay.write'].calls, 2, 'revision scene rewrites recorded under revision.apply, not screenplay.write');
    assertNoSecrets(p1, 'project after revision');
    evidence.checks.revision = {
      projectId: id1, request: 'make it funnier', status: p1.status,
      versionsBefore: beforeVersions, versionsAfter: p1.versions.length,
      newVersionLabel: p1.versions[p1.versions.length - 1].label,
      lineTextsBefore: beforeLines1, lineTextsAfter: afterLines1,
      assistantReply: metaTail.text.slice(0, 500),
      revisionPlan: p1.creative.revisionPlan.raw,
      usageByStage: p1.usage.byStage,
      modelRequests: revTasks,
    };
    log(`revision completed: ${p1.versions.length} versions, assistant: "${metaTail.text.split('\n')[0].slice(0, 120)}"`);

    // ---- 4. Assistant question reply through the model path ----
    stage = 'custom-project-chat';
    const reqStartChat = fake.state.requests.length;
    const usageCallsBeforeChat = p1.usage.calls;
    const chatPost = await app.request(`/api/creative/projects/${id1}/messages`, { method: 'POST', expect: 202, body: { text: 'What is the story about?' } });
    assert.equal(chatPost.job.kind, 'chat');
    p1 = await waitProject(app, id1, p => p.job?.id === chatPost.job.id ? ['completed', 'failed'].includes(p.job.status) : false, 'chat job', 30000);
    assert.equal(p1.job.status, 'completed');
    const chatMsg = p1.messages[p1.messages.length - 1];
    assert.equal(chatMsg.role, 'assistant');
    assert.equal(chatMsg.meta.kind, 'chat');
    assert.match(chatMsg.text, /Local fake director here/);
    const reqsChat = fake.since(reqStartChat);
    assert.equal(reqsChat.length >= 1, true, 'assistant.reply went to the fake model');
    assert.equal(reqsChat.some(r => r.task === 'assistant.reply' && r.status === 200 && !r.toolMode), true);
    assert.equal(p1.usage.byStage['assistant.reply']?.calls, 1);
    assert.equal(p1.usage.calls, usageCallsBeforeChat + 1);
    assertNoSecrets(p1, 'project after chat');
    evidence.checks.assistantReply = {
      projectId: id1, question: 'What is the story about?', reply: chatMsg.text,
      usageByStage: p1.usage.byStage['assistant.reply'], modelRequests: summarizeRequests(reqsChat),
    };
    log(`assistant question reply via model: "${chatMsg.text.slice(0, 100)}…"`);

    // ---- 5. Built-in openai provider -> fake endpoint: tools/tool_calls path + malformed repair ----
    stage = 'tools-mode-settings';
    const put2 = await app.request('/api/settings', {
      method: 'PUT', expect: 200,
      body: { model: OPENAI_MODEL, providerBaseUrls: { openai: fakeInfo.baseUrl }, providerKeys: { openai: FAKE_OPENAI_KEY } },
    });
    assert.equal(put2.model, OPENAI_MODEL);
    assert.equal(put2.providerKeys?.openai?.hint || put2.providers?.find(p => p.id === 'openai')?.hint, '...4321');
    assertNoSecrets(put2, 'PUT /api/settings (openai override)');
    const providers2 = await app.request('/api/creative/providers', { expect: 200 });
    assertNoSecrets(providers2, 'providers after openai override');
    const openaiModel = providers2.models.find(m => m.id === OPENAI_MODEL);
    assert.ok(openaiModel && openaiModel.configured);
    assert.equal(openaiModel.features.wire, 'cc');
    assert.equal(openaiModel.features.tools, true);
    assert.equal(openaiModel.features.structured, true);
    assert.equal(openaiModel.features.jsonMode, true);
    assert.equal(providers2.selected, OPENAI_MODEL);

    stage = 'tools-mode-produce-with-repair';
    fake.clearFaults();
    fake.state.faults.malformedOnce = { task: 'concept', remaining: 1 };
    const reqStart2 = fake.state.requests.length;
    const created2 = await app.request('/api/creative/projects', {
      method: 'POST', expect: 201,
      body: { mode: 'quick', provider: { kind: 'model', model: OPENAI_MODEL }, brief: 'An 8-second comedy with one scene and one character in a cafe.' },
    });
    const id2 = created2.id;
    assert.equal(created2.provider.model, OPENAI_MODEL);
    let p2 = await waitProject(app, id2, p => ['completed', 'failed', 'cancelled'].includes(p.status), 'tools-mode production (with repair)');
    assert.equal(p2.status, 'completed', `tools production failed: ${JSON.stringify(p2.lastError)}`);
    assert.doesNotThrow(() => validateEpisode(p2.episode));
    assert.equal(p2.episode.title, FAKE_TITLE);
    const reqs2 = fake.since(reqStart2);
    assert.equal(reqs2.every(r => r.toolMode === true && r.path === '/v1/chat/completions'), true, 'every request in tool mode supplies tools + tool_choice');
    assert.equal(reqs2.every(r => r.jsonMode === false), true, 'tool mode does not also send response_format');
    assert.equal(reqs2.every(r => /^emit_/.test(r.toolName || '')), true);
    assert.equal(reqs2.every(r => r.auth === `Bearer ${FAKE_OPENAI_KEY}`), true);
    assert.equal(reqs2.every(r => r.fakeHeader === ''), true, 'custom headers are not sent to the openai provider');
    assert.equal(reqs2.every(r => r.hasTaskInPrompt && r.hasInputJson && r.hasSchemaInSystem), true);
    const conceptReqs = reqs2.filter(r => r.task === 'concept');
    assert.equal(conceptReqs.length, 2, 'concept was attempted twice (malformed + repair)');
    assert.equal(conceptReqs[0].responseMode, 'malformed-tool-args');
    assert.equal(conceptReqs[1].repairHint, true, 'repair call includes the previous-response rejection hint');
    assert.equal(conceptReqs[1].responseMode, 'tool_calls');
    const nativeCalls = reqs2.filter(r => r.responseMode === 'tool_calls').length;
    assert.equal(nativeCalls, reqs2.length - 1, 'all but the malformed call returned native tool_calls');
    assert.equal(p2.usage.byStage.concept.calls, 2, 'engine counts actual model requests (malformed call + repair)');
    assert.equal(p2.usage.byStage.concept.repairs, 1, 'engine records adapter repair metadata');
    assert.equal(p2.usage.repairs, 1);
    assert.equal(p2.usage.attempts, reqs2.length, 'engine attempts match HTTP requests');
    assert.equal(p2.usage.calls, reqs2.length, 'engine calls match HTTP requests');
    assert.equal(p2.modelTrace.length,reqs2.length);
    assert.ok(p2.modelTrace.some(row=>row.retry==='repair'));
    assert.ok(p2.modelTrace.some(row=>row.task==='scene.direction' && row.scene===1 && row.status==='accepted'));
    assert.ok(p2.usage.inputTokens > 0 && p2.usage.outputTokens > 0);
    assert.equal(p2.usage.costUsd, 0);
    assert.equal(p2.usage.costKnown, false, 'unpriced model marks cost unknown rather than silently known');
    assertNoSecrets(p2, 'tools-mode project');
    evidence.checks.toolsMode = {
      projectId: id2, provider: p2.provider, episodeId: p2.episodeId, status: p2.status,
      usage: p2.usage, modelRequests: summarizeRequests(reqs2),
      conceptAttempts: conceptReqs.map(r => ({ n: r.n, responseMode: r.responseMode, repairHint: r.repairHint, toolName: r.toolName, status: r.status })),
      nativeToolCalls: nativeCalls,
      toolSchemasRootObject: reqs2.every(r => r.schemaRootObject),
    };
    log(`tools-mode project completed with repair: ${reqs2.length} HTTP requests, ${nativeCalls} native tool_calls, usage calls=${p2.usage.calls} in=${p2.usage.inputTokens} out=${p2.usage.outputTokens}`);

    // ---- 5b. Adapter-level accounting probe (repaired/attempts/costKnown/estimated + unreachable) ----
    stage = 'adapter-accounting-probe';
    fake.clearFaults();
    fake.state.faults.malformedOnce = { task: 'concept', remaining: 1 };
    const probeSettings = {
      customEndpoints: [{ id: CUSTOM_ENDPOINT_ID, name: 'Local fake endpoint (NOT real inference)', baseUrl: fakeInfo.baseUrl, models: ['fake-creative'], apiKey: FAKE_CUSTOM_KEY, headers: {} }],
      providerKeys: {}, providerBaseUrls: {},
    };
    const probeProject = { id: 'probe', provider: { kind: 'model', model: CUSTOM_MODEL } };
    const probeProvider = createConversationProvider(probeProject, {
      env: app.env,
      getSettings: async () => probeSettings,
      getCatalog: async s => buildCatalog({ env: app.env, settings: s }),
    });
    const probeResp = await probeProvider.complete({
      task: 'concept', role: 'planning',
      system: 'probe', prompt: 'Task: concept. Return JSON.',
      input: { brief: 'probe brief', structured: { durationSeconds: 8, sceneCount: 1, castCount: 1 }, mode: 'quick' },
      schema: { type: 'object', required: ['title', 'logline', 'premise'], properties: { title: { type: 'string' }, logline: { type: 'string' }, premise: { type: 'string' } } },
      validate: v => { if (!v.title || !v.logline || !v.premise) throw new Error('missing fields'); return true; },
    });
    assert.equal(probeResp.value.title, FAKE_TITLE);
    assert.equal(probeResp.repaired, true);
    assert.equal(probeResp.attempts, 2);
    assert.equal(probeResp.usage.calls, 2);
    assert.equal(probeResp.usage.costKnown, false);
    assert.equal(probeResp.usage.estimated, true);
    assert.equal(probeResp.usage.costUsd, 0);
    assert.ok(probeResp.usage.inputTokens > 0 && probeResp.usage.outputTokens > 0);
    assert.equal(probeResp.native, false);
    assertNoSecrets(probeResp, 'adapter probe response');
    // Unreachable endpoint: local closed port, connection refused (no external traffic).
    const deadPort = await freePort();
    const deadProvider = createConversationProvider(probeProject, {
      env: app.env,
      getSettings: async () => ({ customEndpoints: [{ id: CUSTOM_ENDPOINT_ID, name: 'Dead local', baseUrl: `http://127.0.0.1:${deadPort}/v1`, models: ['fake-creative'], apiKey: '', headers: {} }] }),
      getCatalog: async s => buildCatalog({ env: app.env, settings: s }),
    });
    let deadError = null;
    try {
      await deadProvider.complete({ task: 'concept', input: { brief: 'x' }, schema: { type: 'object' }, prompt: 'Task: concept.' });
    } catch (error) { deadError = error; }
    assert.ok(deadError, 'unreachable local endpoint should throw');
    assert.equal(deadError.code, 'provider_error');
    assert.equal(deadError.retryable, true);
    assert.equal(deadError.attempts, 2, 'one bounded retry on connection failure');
    assert.match(deadError.message, /Could not reach/i);
    evidence.checks.adapterProbe = {
      repair: { repaired: probeResp.repaired, attempts: probeResp.attempts, native: probeResp.native, usage: probeResp.usage },
      unreachable: { code: deadError.code, retryable: deadError.retryable, attempts: deadError.attempts, message: deadError.message, port: deadPort },
      note: 'Script-level probe of server/conversation-llm.mjs (same fake HTTP endpoint) for accounting fields the engine does not persist.',
    };
    log(`adapter probe: repaired=${probeResp.repaired} attempts=${probeResp.attempts} usage.calls=${probeResp.usage.calls} costKnown=${probeResp.usage.costKnown} estimated=${probeResp.usage.estimated}; unreachable -> ${deadError.code} retryable=${deadError.retryable} attempts=${deadError.attempts}`);

    // ---- 6. Persistent 500 failure -> actionable error, stages preserved, redaction, resume ----
    stage = 'fault-500';
    fake.clearFaults();
    const leakedMessage = `Fake Local provider failure (test). Leaked key=${FAKE_CUSTOM_KEY} header=${FAKE_CUSTOM_HEADER}`;
    fake.state.faults.fail = { task: 'visual', status: 500, message: leakedMessage };
    const reqStart3 = fake.state.requests.length;
    const created3 = await app.request('/api/creative/projects', {
      method: 'POST', expect: 201,
      body: { mode: 'quick', provider: { kind: 'model', model: OPENAI_MODEL }, brief: 'An 8-second comedy with one scene and one character in a cafe.' },
    });
    const id3 = created3.id;
    let p3 = await waitProject(app, id3, p => ['completed', 'failed', 'cancelled'].includes(p.status), '500-fault production');
    assert.equal(p3.status, 'failed');
    assert.ok(p3.lastError, 'lastError recorded');
    assert.equal(p3.lastError.stage, 'visual');
    assert.equal(p3.modelTrace.at(-1).http,500);
    assert.equal(p3.modelTrace.at(-1).stage,'visual');
    assert.equal(p3.lastError.code, 'provider_error');
    assert.equal(p3.lastError.retryable, true);
    assert.match(p3.lastError.message, /temporarily unavailable \(HTTP 500\)/);
    assert.match(p3.lastError.message, /\[redacted\]/, 'provider-echoed secrets are redacted in lastError');
    assertNoSecrets(p3, 'failed project JSON');
    const stageStatus3 = Object.fromEntries(p3.stages.map(s => [s.id, s.status]));
    assert.equal(stageStatus3['brief.interpret'], 'succeeded');
    assert.equal(stageStatus3.concept, 'succeeded');
    assert.equal(stageStatus3.cast, 'succeeded');
    assert.equal(stageStatus3.visual, 'failed');
    assert.equal(stageStatus3.outline, 'pending');
    const errorActivity = p3.activity.filter(a => a.type === 'error');
    assert.ok(errorActivity.length >= 1);
    assert.match(errorActivity[errorActivity.length - 1].message, /Completed work is kept|retry|resume/i);
    const errorMessage = p3.messages[p3.messages.length - 1];
    assert.equal(errorMessage.meta?.kind, 'error');
    assertNoSecrets(p3.messages, 'failure messages');
    const failedLastError = p3.lastError;
    const failedErrorMessage = errorActivity[errorActivity.length - 1].message;
    const reqs3Fail = fake.since(reqStart3);
    const visualReqs = reqs3Fail.filter(r => r.task === 'visual');
    assert.equal(visualReqs.length, 4, '2 adapter attempts x 2 stage attempts (default budgets) hit visual');
    assert.equal(visualReqs.every(r => r.status === 500 && r.responseMode === 'injected-failure'), true);

    // Resume with the fault cleared: only visual onwards should be called.
    fake.clearFaults();
    const reqStartResume = fake.state.requests.length;
    const resumed = await app.request(`/api/creative/projects/${id3}/resume`, { method: 'POST', expect: 202 });
    assert.equal(resumed.status, 'running');
    p3 = await waitProject(app, id3, p => ['completed', 'failed', 'cancelled'].includes(p.status) && p.status !== 'running', 'resume after 500');
    assert.equal(p3.status, 'completed', `resume failed: ${JSON.stringify(p3.lastError)}`);
    assert.equal(p3.lastError, null);
    assert.doesNotThrow(() => validateEpisode(p3.episode));
    assert.equal(p3.stages.every(s => ['succeeded', 'skipped'].includes(s.status)), true);
    const reqs3Resume = fake.since(reqStartResume);
    assert.equal(reqs3Resume.some(r => r.task === 'visual' && r.status === 200), true, 'resume retried the failed visual stage');
    for (const t of ['brief.interpret', 'concept', 'cast']) {
      assert.equal(reqs3Resume.some(r => r.task === t), false, `resume did not re-call completed stage ${t}`);
    }
    assertNoSecrets(p3, 'project after resume');
    evidence.checks.faultAndResume = {
      projectId: id3, provider: OPENAI_MODEL,
      failedState: {
        status: 'failed', lastError: failedLastError, errorCode: failedLastError.code,
        stageStatuses: stageStatus3, visualHttpRequests: visualReqs.length,
        errorActivity: failedErrorMessage,
        redactionObserved: /\[redacted\]/.test(failedLastError.message),
      },
      resumedState: {
        status: p3.status, stageStatuses: Object.fromEntries(p3.stages.map(s => [s.id, s.status])),
        resumeRequests: summarizeRequests(reqs3Resume), reCalledCompletedStages: reqs3Resume.filter(r => ['brief.interpret', 'concept', 'cast'].includes(r.task)).map(r => r.task),
      },
      failureRequests: summarizeRequests(reqs3Fail),
    };
    log(`fault/repair app path: 500 failed at visual (${visualReqs.length} HTTP requests, stages preserved, secrets [redacted]); resume completed with ${reqs3Resume.length} requests`);

    // ---- 7. Tool-rejection 400 -> bounded prompt-JSON fallback ----
    stage = 'tool-rejection-fallback';
    fake.clearFaults();
    fake.state.faults.rejectTools = true;
    const reqStart4 = fake.state.requests.length;
    const created4 = await app.request('/api/creative/projects', {
      method: 'POST', expect: 201,
      body: { mode: 'quick', provider: { kind: 'model', model: OPENAI_MODEL }, brief: 'An 8-second comedy with one scene and one character in a cafe.' },
    });
    const id4 = created4.id;
    let p4 = await waitProject(app, id4, p => ['completed', 'failed', 'cancelled'].includes(p.status), 'tool-rejection fallback production');
    assert.equal(p4.status, 'completed', `tool-rejection fallback failed: ${JSON.stringify(p4.lastError)}`);
    assert.doesNotThrow(() => validateEpisode(p4.episode));
    const reqs4 = fake.since(reqStart4);
    const rejected = reqs4.filter(r => r.status === 400 && r.responseMode === 'reject-tools-400' && r.toolMode);
    const fallbackOk = reqs4.filter(r => r.status === 200 && r.toolMode === false && r.responseMode === 'json-content');
    assert.ok(rejected.length > 0, 'fake server rejected native tools with HTTP 400');
    assert.ok(fallbackOk.length > 0, 'adapter fell back to JSON-content prompt mode');
    assert.ok(p4.modelTrace.some(row=>row.http===400 && row.retry==='use JSON instead'));
    assert.equal(rejected.length, fallbackOk.length, 'one rejected tool attempt followed by one JSON fallback per task');
    assert.equal(p4.usage.calls, fallbackOk.length, 'engine usage counts completed complete() calls, not rejected HTTP attempts');
    assert.equal(p4.usage.byStage.concept.calls, 1);
    assert.ok(p4.usage.inputTokens > 0 && p4.usage.outputTokens > 0);
    assertNoSecrets(p4, 'tool-rejection project');
    evidence.checks.toolRejectionFallback = {
      projectId: id4, status: p4.status, episodeTitle: p4.episode.title,
      usage: p4.usage, modelRequests: summarizeRequests(reqs4),
      rejectedToolRequests: rejected.length, jsonFallbackRequests: fallbackOk.length,
      fallbackRequestsCarryResponseFormat: fallbackOk.some(r => r.jsonMode),
    };
    log(`tool rejection fallback: ${rejected.length} HTTP 400 rejections, ${fallbackOk.length} JSON-content fallbacks, project completed`);

    // ---- 8. Preview render (bonus; short auto previews queued by the engine) ----
    stage = 'preview-render';
    try {
      const preview = await waitFor(async () => {
        const p = await getProject(app, id1);
        return ['done', 'failed', 'cancelled'].includes(p.preview?.status) ? p : null;
      }, { timeout: 20000, interval: 200, label: 'first project preview render' });
      const render = preview.renders.find(r => r.id === preview.preview.renderId);
      evidence.checks.preview = {
        status: preview.preview.status, url: preview.preview.url, kind: render?.kind,
        options: render?.options, error: render?.error || null, renders: preview.renders.map(r => ({ id: r.id, kind: r.kind, status: r.status, options: r.options, error: r.error || null })),
        note: 'Auto preview rendered by the engine while the project used the fake model path.',
      };
      log(`preview render ${preview.preview.status}: ${preview.preview.url || '(no url)'} (${JSON.stringify(render?.options)})`);
    } catch (error) {
      let state = null;
      try { const p = await getProject(app, id1); state = { preview: p.preview, renders: (p.renders || []).map(r => ({ id: r.id, kind: r.kind, status: r.status, progress: r.progress, error: r.error || null })) }; } catch { /* ignore */ }
      evidence.checks.preview = { status: 'not-finished-within-20s', note: error.message, state };
      log(`preview render not finished within 20s (non-fatal): ${error.message} state=${JSON.stringify(state)}`);
    }

    // Best-effort: let the render queue drain so the child process exits cleanly.
    try {
      await waitFor(async () => {
        const list = await app.request('/api/creative/projects', { expect: 200 });
        let active = 0;
        for (const item of list.projects) {
          const p = await getProject(app, item.id);
          active += (p.renders || []).filter(r => ['queued', 'running'].includes(r.status)).length;
        }
        return active === 0;
      }, { timeout: 15000, interval: 200, label: 'render queue drain' });
    } catch { /* non-fatal */ }

    // ---- 9. Global invariants ----
    stage = 'global-invariants';
    evidence.checks.allTasksObserved = [...new Set(fake.state.requests.map(r => r.task))].sort();
    for (const t of ALL_TASKS) {
      assert.ok(fake.state.requests.some(r => r.task === t && r.status === 200), `fake server observed a successful ${t} request`);
    }
    // Every request went to our local fake server path; no bad routes / unknown tasks.
    assert.equal(fake.state.requests.every(r => r.path === '/v1/chat/completions'), true, 'all fake-server requests hit /v1/chat/completions');
    assert.equal(fake.state.requests.every(r => r.model === 'fake-creative' || r.model === 'gpt-6-luna'), true, 'only configured model ids were sent');
    assert.equal(fake.state.requests.some(r => r.task === 'unknown'), false, 'every request had a recognizable task');
    // No secret in server logs or HTTP responses checked above.
    const logText = `${app.stdout}\n${app.stderr}`;
    assertNoSecrets(logText, 'child process stdout/stderr');
    evidence.checks.secrets = { leaked: false, checked: ['PUT /api/settings', 'GET /api/settings', 'GET /api/creative/providers', 'GET /api/models', 'GET /api/creative/status', 'project JSON before/after revision/chat/resume', 'failure lastError + messages', 'child stdout/stderr'] };
    evidence.checks.requests = summarizeRequests(fake.state.requests);
    evidence.checks.requestCount = fake.state.requests.length;
    evidence.checks.allRequestsLocal = fake.state.requests.every(r => r.path === '/v1/chat/completions');
    evidence.checks.envClean = { providerSecretVarsPresent: false, envKeys: Object.keys(app.env).sort() };
    evidence.checks.overallUsage = {
      p1: p1.usage, p2: p2.usage, p3: p3.usage, p4: p4.usage,
      fakeHttpRequests: fake.state.requests.length,
      note: 'project.usage.calls counts complete() calls per stage; repair/rejected HTTP attempts are in fake server request counts (engine does not persist resp.attempts/usage.calls).',
    };

    // ---- 10. Known production gaps probe (documented, not fixed here) ----
    stage = 'known-gaps-probe';
    try {
      const before = await app.request('/api/creative/providers', { expect: 200 });
      const beforeTools = before.models.find(m => m.id === CUSTOM_MODEL)?.features?.tools;
      const putGap = await app.request('/api/settings', {
        method: 'PUT', expect: 200,
        body: { model: CUSTOM_MODEL, modelFeatures: { [CUSTOM_MODEL]: { tools: true, structured: true } } },
      });
      const after = await app.request('/api/creative/providers', { expect: 200 });
      const afterTools = after.models.find(m => m.id === CUSTOM_MODEL)?.features?.tools;
      evidence.checks.modelFeaturesOverrideViaApi = {
        beforeTools, afterTools,
        persistedInPutResponse: Object.prototype.hasOwnProperty.call(putGap, 'modelFeatures'),
        finding: afterTools === beforeTools
          ? 'PUT /api/settings drops modelFeatures overrides (applySettingsPatch has no handler), so a custom endpoint cannot opt into tool mode through the settings API/UI even though docs describe settings.json modelFeatures.'
          : 'modelFeatures override applied via PUT /api/settings.',
      };
    } catch (error) {
      evidence.checks.modelFeaturesOverrideViaApi = { error: error.message };
    }
    evidence.checks.engineUsagePersistence = {
      finding: 'Project JSON persists usage.calls/inputTokens/outputTokens/costUsd/byStage only; provider costKnown/estimated/reported and resp.attempts/resp.repaired/resp.usage.calls are not persisted (recordUsage drops them).',
      observed: { p1Usage: p1.usage, p2ConceptCalls: p2.usage.byStage.concept.calls, p2ConceptHttpAttempts: conceptReqs.length },
    };

    evidence.ok = true;
    evidence.durationMs = Date.now() - startedAt;
    mkdirSync(EVIDENCE_DIR, { recursive: true });
    writeFileSync(path.join(EVIDENCE_DIR, 'evidence.json'), JSON.stringify(evidence, null, 2));
    log(`PASS in ${(evidence.durationMs / 1000).toFixed(1)}s — total fake HTTP requests: ${fake.state.requests.length}; tasks: ${evidence.checks.allTasksObserved.join(', ')}`);
    log(`evidence written to docs/evidence/conversation-model-e2e/evidence.json`);
  } catch (error) {
    evidence.ok = false;
    evidence.failedStage = stage;
    evidence.error = String(error?.stack || error);
    if (app) { evidence.serverLogTail = `${app.stdout.slice(-2000)}\n${app.stderr.slice(-2000)}`; }
    try {
      mkdirSync(EVIDENCE_DIR, { recursive: true });
      writeFileSync(path.join(EVIDENCE_DIR, 'evidence.json'), JSON.stringify(evidence, null, 2));
    } catch { /* ignore */ }
    console.error(`[accept-conversation-model] FAILED at ${stage}: ${error?.message || error}`);
    throw error;
  } finally {
    try { if (app) await app.stop(); } catch { /* ignore */ }
    try { await fake.close(); } catch { /* ignore */ }
    await sleep(150);
    try { rmSync(tempRoot, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 }); } catch { /* ignore */ }
  }
}

main().catch(error => {
  console.error(error?.stack || error);
  process.exitCode = 1;
});
