#!/usr/bin/env node
// AssetRizz Shorts Studio — modular collaborative 2D shorts playground.
// Zero-dependency Node ESM server with a provider-agnostic LLM layer.
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRegistry } from "./lib/plugin-registry.mjs";
import { makeTagFilter, DEFAULT_TAGS } from "./lib/tag-filter.mjs";
import { applyOps, applyOp } from "./lib/reducer.mjs";
import { repairProject, validateProject } from "./lib/schema.mjs";
import { projectSummary } from "./lib/summary.mjs";
import { stageSnapshot } from "./lib/stage-context.mjs";
import { buildTemplate, listTemplates } from "./lib/templates.mjs";
import { createAssetService } from "./server/assets.mjs";
import { createAssetRizzApi } from "./server/assetrizz-api.mjs";
import { PINNED_ASSETRIZZ_COMMIT, resolveAssetRoots } from "./lib/assetrizz/availability.mjs";
import { loadServerPlugins, matchRoute } from "./server/plugins.mjs";
import { createRoomHub } from "./server/rooms.mjs";
import { handleUpgrade } from "./server/ws.mjs";
import { createNetwork } from './server/network.mjs';
import { createSeries } from './server/series.mjs';
import { capabilities, nativeTools } from './lib/capabilities.mjs';
import {
  applySettingsPatch,
  buildCatalog,
  collectSecrets,
  defaultModelId,
  missingKeyMessage,
  normalizeTemperature,
  providerReady,
  publicModels,
  publicProviders,
  publicSettings,
  redactSecrets,
  resolveModel,
} from "./lib/providers.mjs";
import { discoverOllamaModels, streamModel } from "./server/llm.mjs";
import { createSwarmRuntime } from "./server/swarm-runtime.mjs";
import { detectAudioCapabilities } from "./lib/assetrizz-audio.mjs";
import { buildTheaterManifest, loadAdsManifest, resolveTheaterFile, theaterFileCandidates } from "./lib/rizztv-catalog.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

function loadEnv(file) {
  try {
    for (const line of fs.readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {}
}
loadEnv(path.join(ROOT, ".env"));

const PORT = Number(process.env.PORT || 8795);
const HOSTS = (process.env.HOSTS || "127.0.0.1").split(",").map((s) => s.trim()).filter(Boolean);
const DATA = process.env.DATA_DIR || path.join(ROOT, "data");
const WS = path.join(DATA, "workspace");
const PRESETS = path.join(DATA, "presets");
const SESSIONS = path.join(DATA, "sessions");
const PROJECTS = path.join(DATA, "projects");
const CACHE = path.join(DATA, "asset-cache");
const SETTINGS_FILE = path.join(DATA, "settings.json");
const PUBLIC = path.join(ROOT, "public");
const PLUGINS = path.join(ROOT, "plugins");
const LIB = path.join(ROOT, "lib");
const PIN_SHA = process.env.ASSETRIZZ_SHA || PINNED_ASSETRIZZ_COMMIT;

const FILES = ["SYSTEM.md", "SOUL.md", "MEMORY.md", "USER.md", "NOTES.md"];
const DEFAULTS = {
  "SYSTEM.md": "# Director\n\nYou are the director of AssetRizz Shorts Studio. You stage 2D animated shorts on a canvas using tagged blocks. Speak briefly to the user, then drive the stage.\n\nRules:\n- Prefer surgical `<stage_action>` edits so manual work survives.\n- Use `<stage_script mode=\"replace\">` only when asked to write a whole short.\n- Search assets with `<stage_query>` before inventing slugs.\n- Address every entity by stable id.\n- Read the live stage snapshot: cast ids, names, positions, active scene/beat, and the selected object.\n- Keep dialogue short, visual, and timed to beats.\n",
  "SOUL.md": "# Soul\n\nYou are a warm, precise animation director. You care about timing, staging, and readable silhouettes. You never dump raw JSON into chat prose.\n",
  "MEMORY.md": "# Memory\n\n(No memories yet.)\n",
  "USER.md": "# About the user\n\nThe user is directing animated shorts in this playground.\n",
  "NOTES.md": "# Extra context\n\n(Optional scratch context.)\n",
};
const DEFAULT_SETTINGS = {
  include: { "SYSTEM.md": true, "SOUL.md": true, "MEMORY.md": true, "USER.md": false, "NOTES.md": false },
  memoryWrite: true,
  memoryWriteMode: "both",
  model: "opencode-go:deepseek-v4.1-flash",
  temperature: 0.7,
  maxTokens: 32000,
  allowCustomLooks: false,
  productionSwarmEnabled: true,
  conversationSwarmEnabled: false,
  productionSwarmConcurrency: 3,
  productionSwarmLive: false,
  voiceEnabled: false,
  providerKeys: {},
  providerBaseUrls: {},
  customEndpoints: [],
};

async function writeJson(file, obj) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp-" + crypto.randomBytes(4).toString("hex");
  await fsp.writeFile(tmp, JSON.stringify(obj, null, 2));
  try {
    // Windows can reject a rename while a reader, indexer or antivirus briefly
    // holds the destination open. Retry transient sharing violations so a
    // concurrent read never turns a valid save into a 500.
    for (let attempt = 0; ; attempt++) {
      try { await fsp.rename(tmp, file); return; }
      catch (error) {
        if (!["EPERM", "EBUSY", "EACCES"].includes(error.code) || attempt >= 6) throw error;
        await new Promise(resolve => setTimeout(resolve, 10 * 2 ** attempt));
      }
    }
  } finally {
    await fsp.unlink(tmp).catch(() => {});
  }
}
async function readJson(file, fallback) {
  try { return JSON.parse(await fsp.readFile(file, "utf8")); } catch { return fallback; }
}
async function getSettings() {
  const s = await readJson(SETTINGS_FILE, {});
  const merged = {
    ...DEFAULT_SETTINGS,
    ...s,
    include: { ...DEFAULT_SETTINGS.include, ...(s.include || {}) },
    providerKeys: { ...(s.providerKeys || {}) },
    providerBaseUrls: { ...(s.providerBaseUrls || {}) },
    customEndpoints: Array.isArray(s.customEndpoints) ? s.customEndpoints : [],
  };
  merged.temperature = normalizeTemperature(merged.temperature);
  return merged;
}

let ollamaProbe = { at: 0, base: "", models: [] };
async function currentCatalog(settings) {
  const s = settings || await getSettings();
  const ollamaBase = s.providerBaseUrls?.ollama || process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434/v1";
  if (ollamaProbe.base !== ollamaBase || Date.now() - ollamaProbe.at > 15000) {
    ollamaProbe = { at: Date.now(), base: ollamaBase, models: await discoverOllamaModels(ollamaBase) };
  }
  return buildCatalog({
    env: process.env,
    settings: s,
    pluginProviders: [...registry.registries.providers.values()],
    ollamaModels: ollamaProbe.models,
  });
}

function anyProviderReady(catalog) {
  return (catalog.providers || []).some((p) => p.configured);
}
async function readWorkspace() {
  const out = {};
  for (const f of FILES) { try { out[f] = await fsp.readFile(path.join(WS, f), "utf8"); } catch { out[f] = ""; } }
  return out;
}

const MEMORY_WRITE_INSTRUCTIONS = [
  "## Updating your memory",
  "You have a persistent memory file (MEMORY.md). If something is worth remembering (story bible, recurring cast), you may update it.",
  "Put one block at the very END of your reply:",
  "",
  '<memory_update mode="append">',
  "- a new fact to remember",
  "</memory_update>",
  "",
  'Use mode="replace" to rewrite the whole memory file. The block is hidden from chat.',
].join("\n");

const STAGE_PROTOCOL = [
  "## Stage protocol",
  "You drive the canvas with hidden tagged blocks. Chat prose stays human. Blocks are applied live.",
  "",
  '<stage_script mode="replace">  …full project JSON…  </stage_script>',
  '<stage_script mode="append">  …{ "scenes": [ … ] }…  </stage_script>',
  '<stage_action>{"op":"set_dialogue","id":"d2","text":"Wait!"}</stage_action>',
  '<stage_query>{"op":"search_assets","q":"forest night","category":"backgrounds"}</stage_query>',
  '<scene_patch>[{"op":"replace","path":"/title","value":"New title"}]</scene_patch>',
  "",
  "Multiple <stage_action> blocks in one reply apply in order, atomically, as one undo step.",
  "If validation fails you will receive a stage_error and one repair turn.",
].join("\n");

const assetRoots = resolveAssetRoots({ cacheDir: process.env.ASSETRIZZ_CACHE_DIR || path.join(DATA, "assetrizz-cache") });
const assets = createAssetService({
  cacheDir: CACHE,
  pinSha: PIN_SHA,
  root: assetRoots.characterRigRoot || process.env.ASSETRIZZ_ROOT,
  staticRoot: assetRoots.staticRoot,
});

const registry = createRegistry();

async function ensureData() {
  for (const d of [DATA, WS, PRESETS, SESSIONS, PROJECTS, CACHE, path.join(DATA, "defaults")]) await fsp.mkdir(d, { recursive: true });
  for (const f of FILES) {
    const p = path.join(WS, f);
    if (!fs.existsSync(p)) await fsp.writeFile(p, DEFAULTS[f]);
    const dp = path.join(DATA, "defaults", f);
    if (!fs.existsSync(dp)) await fsp.writeFile(dp, DEFAULTS[f]);
  }
  if (!fs.existsSync(SETTINGS_FILE)) await writeJson(SETTINGS_FILE, DEFAULT_SETTINGS);
}

const safeId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id);
const newId = () => Date.now().toString(36) + crypto.randomBytes(3).toString("hex");

async function loadSession(id) { return safeId(id) ? readJson(path.join(SESSIONS, id + ".json"), null) : null; }
async function saveSession(s) { s.updated = new Date().toISOString(); await writeJson(path.join(SESSIONS, s.id + ".json"), s); }
// Keep the lock through the final stream save, even if the browser disconnects.
const sessionWriters = new Set();
async function withSessionWrite(id, res, write) {
  if (sessionWriters.has(id)) return send(res, 409, { error: "Director chat is busy. Try again when it finishes." });
  sessionWriters.add(id);
  try {
    const sess = await loadSession(id);
    if (!sess) return send(res, 404, { error: "no such session" });
    return await write(sess);
  } finally {
    sessionWriters.delete(id);
  }
}
async function listSessions() {
  const out = [];
  for (const f of await fsp.readdir(SESSIONS)) {
    if (!f.endsWith(".json")) continue;
    const s = await readJson(path.join(SESSIONS, f), null);
    if (s) out.push({ id: s.id, title: s.title, updated: s.updated, created: s.created, count: (s.messages || []).length, model: s.model, projectId: s.projectId });
  }
  return out.sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
}

function projectDir(id) { return path.join(PROJECTS, id); }
async function loadProject(id) {
  if (!safeId(id)) return null;
  const file = path.join(projectDir(id), "project.json");
  const raw = await readJson(file, null);
  if (!raw) return null;
  return repairProject(raw).project;
}
async function saveProject(id, project, meta = {}) {
  const dir = projectDir(id);
  await fsp.mkdir(path.join(dir, "revisions"), { recursive: true });
  const prev = await readJson(path.join(dir, "project.json"), null);
  if (prev) await writeJson(path.join(dir, "revisions", String(prev.meta?.revision || 0) + ".json"), prev);
  await writeJson(path.join(dir, "project.json"), project);
  const logFile = path.join(dir, "oplog.json");
  const log = await readJson(logFile, []);
  log.push({ at: new Date().toISOString(), author: meta.author || "system", ops: meta.ops || [], revision: project.meta?.revision });
  await writeJson(logFile, log.slice(-400));
}
async function listProjects() {
  const out = [];
  if (!fs.existsSync(PROJECTS)) return out;
  for (const id of await fsp.readdir(PROJECTS)) {
    const p = await loadProject(id);
    if (p) out.push({ id: p.id, title: p.title, aspect: p.stage?.aspect, revision: p.meta?.revision });
  }
  return out;
}

async function ensureDemoProjects() {
  const demos = [
    { id: "demo_coffee", file: path.join(PUBLIC, "demos", "coffee-heist.json") },
    { id: "demo_lantern", file: path.join(PUBLIC, "demos", "last-lantern.json") },
  ];
  for (const d of demos) {
    const dest = path.join(projectDir(d.id), "project.json");
    if (fs.existsSync(dest) || !fs.existsSync(d.file)) continue;
    const raw = JSON.parse(await fsp.readFile(d.file, "utf8"));
    const { project } = repairProject(raw);
    project.id = d.id;
    await fsp.mkdir(projectDir(d.id), { recursive: true });
    await writeJson(dest, project);
  }
}

const rooms = createRoomHub({
  loadProject,
  saveProject,
  applyOps: (project, ops, opts) => applyOps(project, ops, opts),
});

async function assembleSystem(extra = {}) {
  const s = await getSettings();
  const ws = await readWorkspace();
  const parts = [];
  const used = [];
  for (const f of FILES) {
    if (!s.include[f]) continue;
    const body = (ws[f] || "").trim();
    if (!body) continue;
    used.push(f);
    if (f === "SYSTEM.md") parts.push(body);
    else parts.push("## " + f.replace(/\.md$/, "") + " (" + f + ")\n\n" + body);
  }
  parts.push(STAGE_PROTOCOL);
  parts.push(registry.compileActionPrompt());
  const snapshot = extra.project ? (extra.context?.snapshot || stageSnapshot(extra.project, extra.context || {})) : null;
  if (extra.project) parts.push("## Current project\n" + projectSummary(extra.project, { ...(extra.context || {}), snapshot }));
  if (snapshot) parts.push("## Live stage snapshot\n```json\n" + JSON.stringify(snapshot, null, 2) + "\n```");
  const sections = parts;
  await registry.emit("onPromptBuild", sections, { ...extra, snapshot });
  if (s.memoryWrite) sections.push(MEMORY_WRITE_INSTRUCTIONS);
  return { system: sections.join("\n\n"), used, settings: s };
}

let memLock = Promise.resolve();
async function applyMemory(update) {
  const run = memLock.then(async () => {
    const p = path.join(WS, "MEMORY.md");
    const before = await fsp.readFile(p, "utf8").catch(() => "");
    let after;
    if (update.mode === "replace") after = update.content + "\n";
    else {
      const base = before.replace(/\n*\(No memories yet\.\)\n*/, "\n").replace(/\s+$/, "");
      after = (base ? base + "\n" : "") + update.content + "\n";
    }
    await fsp.writeFile(p + ".bak", before);
    await fsp.writeFile(p, after);
    return after;
  });
  memLock = run.catch(() => {});
  return run;
}

function parseJsonBody(text) {
  const s = String(text || "").trim();
  if (!s) return null;
  try { return JSON.parse(s); } catch {
    const m = s.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (m) { try { return JSON.parse(m[0]); } catch {} }
    throw new Error("block is not valid JSON");
  }
}

async function runQuery(query, project) {
  const op = query?.op || query?.type;
  if (op === "search_assets" || op === "search_characters") {
    const results = op === "search_characters"
      ? await assets.searchCharacters(query.q || query.query || "", query)
      : await assets.searchAssets(query.q || query.query || "", query);
    return { op, results: results.slice(0, 20).map((r) => ({ id: r.id, slug: r.slug, name: r.name, category: r.category, group: r.group, kind: r.kind, path: r.path, thumb: r.thumb })) };
  }
  if (op === "get_project_summary") return { op, summary: projectSummary(project) };
  if (op === "get_beat") {
    for (const scene of project.scenes || []) {
      const beat = scene.beats.find((b) => b.id === query.beat || b.id === query.id);
      if (beat) return { op, scene: scene.id, beat };
    }
    return { op, error: "beat not found" };
  }
  return { op, error: "unknown query", valid: ["search_assets", "search_characters", "get_project_summary", "get_beat"] };
}

async function applyAgentBlocks(projectId, blocks, author, baseRevision) {
  let project = await loadProject(projectId);
  if (!project) throw new Error("no project");
  if ((project.meta?.revision || 0) !== baseRevision) return {project,applied:[],queries:[],errors:['Project changed while directing. Start a new turn.'],conflict:true};
  const applied = [];
  const queries = [];
  const errors = [];
  const assigned = [];
  const ops = [];
  for (const block of blocks) {
    await registry.emit("onAgentBlock", block);
    try {
      if (block.tag === "memory_update") continue;
      if (block.tag === "stage_query") {
        queries.push(await runQuery(parseJsonBody(block.body), project));
        continue;
      }
      if (block.tag === "stage_script") {
        const payload = parseJsonBody(block.body);
        const mode = (block.attrs.mode || "replace").toLowerCase();
        if (mode === "append") ops.push({ op: "append_scenes", scenes: payload.scenes || payload });
        else ops.push({ op: "replace_project", project: payload });
        continue;
      }
      if (block.tag === "scene_patch") {
        ops.push({ op: "patch", patch: parseJsonBody(block.body) });
        continue;
      }
      if (block.tag === "stage_action") {
        const payload = parseJsonBody(block.body);
        const list = Array.isArray(payload) ? payload : [payload];
        for (const item of list) {
          const name = item.op || item.name;
          if (!registry.registries.agentActions.has(name) && !["replace_project", "append_scenes", "patch"].includes(name)) {
            errors.push("unknown action " + name + "; valid: " + [...registry.registries.agentActions.keys()].join(", "));
            continue;
          }
          const def = registry.registries.agentActions.get(name);
          if (def?.apply) {
            const next = await def.apply(project, item, { applyOp, assets });
            if (next) project = repairProject(next).project;
            if (item._assigned) assigned.push(item._assigned);
            applied.push(item);
          } else ops.push(item);
        }
      }
    } catch (e) {
      errors.push(block.tag + ": " + (e.message || e));
    }
  }
  if (ops.length) {
    const result = applyOps(project, ops);
    if (!result.ok) {
      const beatIds = (project.scenes || []).flatMap((s) => (s.beats || []).map((b) => b.id));
      const lineIds = (project.scenes || []).flatMap((s) => (s.beats || []).flatMap((b) => (b.actions || []).filter((a) => a.type === "dialogue").map((a) => a.id)));
      for (const err of (result.errors || [result.error])) {
        let detail = String(err);
        if (/beat/i.test(detail) && beatIds.length) detail += `; valid beat IDs: ${beatIds.join(", ")}`;
        if (/line|dialogue/i.test(detail) && lineIds.length) detail += `; valid line IDs: ${lineIds.join(", ")}`;
        errors.push(detail);
      }
    } else {
      project = result.project;
      applied.push(...result.applied);
      assigned.push(...(result.assigned || []));
    }
  }
  if (applied.length && !errors.length) {
    const check = validateProject(project);
    if (!check.ok) errors.push(...check.errors);
    else {
      const result=await rooms.commit(projectId,{author,baseRevision,ops:[{op:'replace_project',project,keepId:true}]});
      if(!result.ok) return {project:result.project,applied:[],queries,errors:result.errors,conflict:result.status===409};
      project=result.project;
    }
  }
  if(errors.length) return {project:await loadProject(projectId),applied:[],queries,errors,assigned:[]};
  return { project, applied, queries, errors, assigned };
}

function send(res, code, obj, headers = {}) {
  const body = typeof obj === "string" ? obj : JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": typeof obj === "string" ? "text/plain; charset=utf-8" : "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers });
  res.end(body);
}
async function readBody(req, limit = 8 * 1024 * 1024) {
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > limit) throw new Error("body too large"); chunks.push(c); }
  const s = Buffer.concat(chunks).toString("utf8");
  if (!s) return {};
  const ct = req.headers["content-type"] || "";
  if (ct.includes("application/json") || s.startsWith("{") || s.startsWith("[")) return JSON.parse(s);
  return { raw: s };
}
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
  ".webp": "image/webp", ".json": "application/json; charset=utf-8", ".jsonl": "application/x-ndjson; charset=utf-8",
  ".woff": "font/woff", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".map": "application/json", ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8",
};

function serveFile(res, file, cache = "no-cache") {
  const stat = fs.statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile()) return false;
  // Validators let "no-cache" revalidate with a 304 instead of resending every module on each page.
  const etag = `W/"${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}"`;
  const headers = { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", "Cache-Control": cache, ETag: etag };
  if (res.req?.headers["if-none-match"] === etag) {
    res.writeHead(304, headers);
    res.end();
    return true;
  }
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
  return true;
}
const handleAssetRizz = createAssetRizzApi({ send, readBody, serveFile });

function serveRizztv(req, res, p) {
  if (p === "/movies/manifest.json") {
    const body = JSON.stringify(buildTheaterManifest());
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : body);
    return true;
  }
  if (p === "/ads/manifest.json") {
    const manifest = buildTheaterManifest().ads || loadAdsManifest();
    const body = JSON.stringify(manifest);
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : body);
    return true;
  }
  if (p === "/api/rizztv/catalog") {
    const body = JSON.stringify(buildTheaterManifest());
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : body);
    return true;
  }
  const rels = theaterFileCandidates(p);
  if (!rels.length) return false;
  const file = resolveTheaterFile(rels[0]);
  if (!file) {
    // Published artwork is optional. Let the studio AssetRizz routes try next.
    if (p.startsWith("/assets/")) return false;
    send(res, 404, { error: "RizzTV media is not installed", path: p, hint: "Run npm run fetch:rizztv-media or set RIZZTV_MEDIA_DIR" });
    return true;
  }
  return serveFile(res, file, "public, max-age=60");
}

function sameOrigin(req) {
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
async function handle(req, res, viewer = false) {
  const u = new URL(req.url, "http://localhost");
  const p = u.pathname;
  const method = req.method;
  if (!sameOrigin(req)) return send(res,403,{error:'Cross-origin access denied'});
  if (/^\/api\/(tv|recipes|voice|universe|audience|factory|autopilot|hls|ops|showrunner|director|sound|creative)(\/|$)/.test(p)) return tv(req,res,u,viewer);
  if (viewer) {
    if ((method === 'GET' || method === 'HEAD') && p.startsWith('/assets/') && serveRizztv(req, res, p)) return;
    if(method==='GET' && p.startsWith('/assets/rizz/'))return tv(req,res,u,true);
    if (method === 'GET' && p.startsWith('/api/assetrizz/file')) {
      const handled = await handleAssetRizz(req, res, u);
      if (handled) return;
    }
    if ((method === 'GET' || method === 'HEAD') && serveRizztv(req, res, p)) return;
    if (method === 'GET' && (p === '/rizztv.html' || p === '/rizztv') && serveFile(res, path.join(PUBLIC, 'rizztv.html'))) return;
    if (method === 'GET' && viewerFiles.has(p) && serveFile(res,viewerFiles.get(p))) return;
    if (method === 'GET' && (p.startsWith('/rizztv/') || p.startsWith('/core/') || p.startsWith('/lib/') || p.startsWith('/public/core/'))) {
      const file = p.startsWith('/lib/')
        ? path.join(ROOT, p.slice(1))
        : p.startsWith('/public/')
          ? path.join(PUBLIC, p.slice('/public/'.length))
          : path.join(PUBLIC, p.slice(1));
      if (file.startsWith(p.startsWith('/lib/') ? LIB : PUBLIC) && serveFile(res, file)) return;
    }
    if (method === 'GET' && (p.startsWith('/lib/assetrizz/') || p.startsWith('/core/assetrizz-'))) {
      const file = p.startsWith('/lib/') ? path.join(ROOT, p.slice(1)) : path.join(PUBLIC, p.slice(1));
      if (serveFile(res, file)) return;
    }
    return send(res,404,{error:'Viewer only'});
  }
  if (req.headers.authorization?.startsWith('Bearer ') && process.env.TV_AGENT_TOKEN && req.headers.authorization === `Bearer ${process.env.TV_AGENT_TOKEN}`) return send(res,403,{error:'TV only'});

  if (/^\/api\/series(\/|$)/.test(p)) return series(req,res,u);
  const pluginHit = matchRoute(registry.routes, method, p);
  if (method === 'GET' && p === '/api/capabilities') return send(res,200,{capabilities,tools:nativeTools()});
  if (method === 'GET' && p === '/api/audio/capabilities') {
    const audio = detectAudioCapabilities();
    return send(res, 200, {
      ...audio,
      voiceEnabled: false,
      defaults: {
        sfxEnabled: Boolean(audio.sfxAvailable || audio.ffmpegAvailable),
        musicEnabled: Boolean(audio.fluidsynthAvailable && audio.soundfontPath),
        musicVolume: 0.35,
        sfxVolume: 0.75,
        voiceEnabled: false,
      },
    });
  }
  if (pluginHit) return pluginHit.route.handler(req, res, { send, readBody, assets, registry });
  if (p.startsWith("/api/swarm/")) {
    const handled = await swarmRuntime.handle(req, res, p, u);
    if (handled) return;
  }
  if (p.startsWith("/api/assetrizz/")) {
    const handled = await handleAssetRizz(req, res, u);
    if (handled) return;
  }

  if (p === "/api/health") {
    let stats = null;
    try { stats = await assets.stats(); } catch (e) { stats = { error: String(e.message || e) }; }
    const catalog = await currentCatalog();
    return send(res, 200, {
      ok: true,
      keyConfigured: anyProviderReady(catalog),
      port: PORT,
      models: catalog.models.length,
      plugins: registry.plugins.length,
      productionSwarmEnabled: (await getSettings()).productionSwarmEnabled !== false,
      voiceEnabled: false,
      providers: publicProviders(catalog),
      assets: stats,
    });
  }
  if (p === "/api/models" && method === "GET") {
    const s = await getSettings();
    const catalog = await currentCatalog(s);
    return send(res, 200, {
      models: publicModels(catalog),
      providers: publicProviders(catalog),
      default: defaultModelId(catalog, s),
    });
  }
  if (p === "/api/plugins" && method === "GET") {
    const enabled = await readJson(path.join(ROOT, "plugins.enabled.json"), { plugins: [] });
    const manifests = [];
    for (const id of enabled.plugins || []) {
      const man = await readJson(path.join(PLUGINS, id, "plugin.json"), null);
      if (man) manifests.push({ ...man, config: enabled.config?.[id] || {} });
    }
    return send(res, 200, { plugins: manifests, registry: registry.snapshot() });
  }
  if (p === "/api/settings") {
    if (method === "GET") {
      const s = await getSettings();
      const catalog = await currentCatalog(s);
      return send(res, 200, publicSettings(s, catalog));
    }
    if (method === "PUT") {
      const b = await readBody(req);
      const current = await getSettings();
      const s = applySettingsPatch(current, b);
      if (b.include && typeof b.include === "object") for (const f of FILES) if (typeof b.include[f] === "boolean") s.include[f] = b.include[f];
      const catalog = await currentCatalog(s);
      if (b.model) {
        const resolved = resolveModel(catalog, b.model, s.model);
        if (resolved) s.model = resolved.id;
      } else {
        s.model = defaultModelId(catalog, s);
      }
      s.temperature = normalizeTemperature(s.temperature);
      await writeJson(SETTINGS_FILE, s);
      return send(res, 200, publicSettings(s, catalog));
    }
  }
  if (p === "/api/workspace" && method === "GET") {
    const ws = await readWorkspace();
    const stat = {};
    for (const f of FILES) { try { stat[f] = (await fsp.stat(path.join(WS, f))).mtime.toISOString(); } catch {} }
    return send(res, 200, { files: FILES, contents: ws, mtimes: stat });
  }
  let m;
  if ((m = p.match(/^\/api\/workspace\/([A-Za-z]+\.md)$/))) {
    const f = m[1];
    if (!FILES.includes(f)) return send(res, 404, { error: "unknown file" });
    if (method === "GET") return send(res, 200, { name: f, content: await fsp.readFile(path.join(WS, f), "utf8").catch(() => "") });
    if (method === "PUT") {
      const b = await readBody(req);
      if (typeof b.content !== "string") return send(res, 400, { error: "content must be a string" });
      await fsp.writeFile(path.join(WS, f), b.content);
      return send(res, 200, { name: f, content: b.content, saved: new Date().toISOString() });
    }
  }
  if ((m = p.match(/^\/api\/workspace\/([A-Za-z]+\.md)\/reset$/)) && method === "POST") {
    const f = m[1];
    if (!FILES.includes(f)) return send(res, 404, { error: "unknown file" });
    const def = await fsp.readFile(path.join(DATA, "defaults", f), "utf8").catch(() => DEFAULTS[f]);
    await fsp.writeFile(path.join(WS, f), def);
    return send(res, 200, { name: f, content: def });
  }

  if (p === "/api/presets" && method === "GET") {
    const out = [];
    for (const f of await fsp.readdir(PRESETS)) {
      if (!f.endsWith(".json")) continue;
      const pr = await readJson(path.join(PRESETS, f), null);
      if (pr) out.push({ id: pr.id, name: pr.name, created: pr.created });
    }
    return send(res, 200, out.sort((a, b) => String(b.created).localeCompare(String(a.created))));
  }
  if (p === "/api/presets" && method === "POST") {
    const b = await readBody(req);
    const name = String(b.name || "").trim().slice(0, 80) || "Preset " + new Date().toLocaleString();
    const id = newId();
    const s = await getSettings();
    await writeJson(path.join(PRESETS, id + ".json"), { id, name, created: new Date().toISOString(), contents: await readWorkspace(), include: s.include, memoryWrite: s.memoryWrite });
    return send(res, 200, { id, name });
  }
  if ((m = p.match(/^\/api\/presets\/([A-Za-z0-9_-]+)(\/load)?$/))) {
    const file = path.join(PRESETS, m[1] + ".json");
    const pr = await readJson(file, null);
    if (!pr) return send(res, 404, { error: "no such preset" });
    if (m[2] && method === "POST") {
      const s = await getSettings();
      const undoId = newId();
      await writeJson(path.join(PRESETS, undoId + ".json"), { id: undoId, name: "Auto-backup before loading \"" + pr.name + "\"", created: new Date().toISOString(), contents: await readWorkspace(), include: s.include, memoryWrite: s.memoryWrite, auto: true });
      for (const f of FILES) if (typeof pr.contents?.[f] === "string") await fsp.writeFile(path.join(WS, f), pr.contents[f]);
      if (pr.include) s.include = { ...s.include, ...pr.include };
      if (typeof pr.memoryWrite === "boolean") s.memoryWrite = pr.memoryWrite;
      await writeJson(SETTINGS_FILE, s);
      return send(res, 200, { ok: true, undoId });
    }
    if (!m[2] && method === "DELETE") { await fsp.unlink(file); return send(res, 200, { ok: true }); }
  }

  if (p === "/api/sessions" && method === "GET") return send(res, 200, await listSessions());
  if (p === "/api/sessions" && method === "POST") {
    const b = await readBody(req);
    const s = await getSettings();
    const catalog = await currentCatalog(s);
    const chosen = resolveModel(catalog, b.model, s.model);
    const sess = { id: newId(), title: String(b.title || "New chat").slice(0, 120), created: new Date().toISOString(), model: chosen?.id || defaultModelId(catalog, s), projectId: b.projectId || "demo_coffee", messages: [] };
    await saveSession(sess);
    return send(res, 200, sess);
  }
  if ((m = p.match(/^\/api\/sessions\/([A-Za-z0-9_-]+)$/))) {
    if (method === "GET") {
      const sess = await loadSession(m[1]);
      return sess ? send(res, 200, sess) : send(res, 404, { error: "no such session" });
    }
    const b = method === "PATCH" ? await readBody(req) : null;
    if (method === "PATCH" || method === "DELETE") return withSessionWrite(m[1], res, async (sess) => {
      if (method === "DELETE") { await fsp.unlink(path.join(SESSIONS, sess.id + ".json")); return send(res, 200, { ok: true }); }
      const before = { title: sess.title, model: sess.model, projectId: sess.projectId };
      if (typeof b.title === "string") sess.title = b.title.slice(0, 120);
      if (b.model) {
        const catalog = await currentCatalog();
        const chosen = resolveModel(catalog, b.model, sess.model);
        if (chosen) sess.model = chosen.id;
      }
      if (b.projectId && safeId(b.projectId)) sess.projectId = b.projectId;
      if (sess.title !== before.title || sess.model !== before.model || sess.projectId !== before.projectId) await saveSession(sess);
      return send(res, 200, sess);
    });
  }
  if ((m = p.match(/^\/api\/sessions\/([A-Za-z0-9_-]+)\/truncate$/)) && method === "POST") {
    const b = await readBody(req);
    return withSessionWrite(m[1], res, async (sess) => {
      const keep = Number(b.keep ?? sess.messages.length);
      if (b.expectedUpdated !== undefined && sess.updated !== b.expectedUpdated) return send(res, 409, {error:'This chat has newer messages. Reload before clearing it.'});
      if (!Number.isSafeInteger(keep) || keep < 0) return send(res, 400, { error: "Invalid message count" });
      if (!keep || keep < sess.messages.length) delete sess.lastPrompt;
      if (!keep) sess.title = "New chat";
      sess.messages = sess.messages.slice(0, keep);
      await saveSession(sess);
      return send(res, 200, sess);
    });
  }
  if ((m = p.match(/^\/api\/sessions\/([A-Za-z0-9_-]+)\/prompt$/)) && method === "GET") {
    const sess = await loadSession(m[1]);
    if (!sess) return send(res, 404, { error: "no such session" });
    const project = sess.projectId ? await loadProject(sess.projectId) : null;
    const a = await assembleSystem({ project, context: project ? { snapshot: stageSnapshot(project) } : {} });
    return send(res, 200, { system: a.system, used: a.used, messages: sess.messages.map(({ role, content }) => ({ role, content })), lastPrompt: sess.lastPrompt || null });
  }
  if (p === "/api/prompt/preview" && method === "GET") {
    const a = await assembleSystem();
    return send(res, 200, { system: a.system, used: a.used });
  }

  // assets
  if (p === "/api/assets/catalog" && method === "GET") {
    return send(res, 200, await assets.catalogWithAvailability());
  }
  if (p === "/api/assets/characters" && method === "GET") {
    const q = u.searchParams.get("q") || "";
    const filters = Object.fromEntries(u.searchParams.entries());
    if (q || filters.group || filters.body_type || filters.theme || filters.limit) return send(res, 200, { results: await assets.searchCharacters(q, filters) });
    const cat = await assets.loadCatalog();
    return send(res, 200, { stats: cat.stats, animations: cat.animations, characters: cat.characters, accessories: cat.accessories, clothing: cat.clothing });
  }
  if (p === "/api/assets/sprites" && method === "GET") {
    const q = u.searchParams.get("q") || "";
    const filters = Object.fromEntries(u.searchParams.entries());
    const results = await assets.searchSprites(q, { ...filters, limit: Number(filters.limit) || 60 });
    const man = await assets.loadManifest();
    const status = await assets.manifestStatus();
    return send(res, 200, { count: man.length, results, reason: status.reason, catalogInstalled: status.installed });
  }
  if (p === "/api/assets/search" && method === "GET") {
    const filters = Object.fromEntries(u.searchParams.entries());
    return send(res, 200, { results: await assets.searchAssets(filters.q || "", filters) });
  }
  if ((method === "GET" || method === "HEAD") && p.startsWith("/assets/") && serveRizztv(req, res, p)) return;
  if (p.startsWith("/assets/rizz/") && method === "GET") {
    const rel = assets.safeRel(decodeURIComponent(p.slice("/assets/rizz/".length)));
    if (!rel) return send(res, 400, { error: "bad path" });
    try {
      const hit = await assets.fetchCached(rel);
      return serveFile(res, hit.file, "public, max-age=86400") || send(res, 404, { error: "missing" });
    } catch (e) {
      // A local library intentionally disables the remote fallback: a file that
      // is not in the snapshot is simply missing (404), not a bad gateway.
      return send(res, assets.hasRoot ? 404 : 502, { error: String(e.message || e) });
    }
  }

  // projects
  if (p === "/api/templates" && method === "GET") return send(res, 200, { templates: listTemplates() });
  if (p === "/api/projects" && method === "GET") return send(res, 200, await listProjects());
  if (p === "/api/projects" && method === "POST") {
    const b = await readBody(req);
    const id = safeId(b.id) ? b.id : "proj_" + newId();
    let project;
    if (b.demo && fs.existsSync(path.join(PUBLIC, "demos", b.demo + ".json"))) {
      project = repairProject(JSON.parse(await fsp.readFile(path.join(PUBLIC, "demos", b.demo + ".json"), "utf8"))).project;
    } else if (b.project) project = repairProject(b.project).project;
    else if (b.template) project = buildTemplate(b.template, { id, title: b.title, aspect: b.aspect });
    else project = repairProject({ title: b.title || "Untitled short", stage: { aspect: b.aspect || "16:9" } }).project;
    project.id = id;
    await saveProject(id, project, { author: "user", ops: [{ op: "create", template: b.template || null }] });
    return send(res, 200, project);
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)$/))) {
    const project = await loadProject(m[1]);
    if (!project) return send(res, 404, { error: "no such project" });
    if (method === "GET") return send(res, 200, project);
    if (method === "PUT") {
      const b = await readBody(req);
      const next = repairProject(b.project || b).project;
      next.id = m[1];
      const result=await rooms.commit(m[1],{author:b.author||'user',baseRevision:b.baseRevision??project.meta.revision,ops:[{op:'replace_project',project:next,keepId:true}]});
      return send(res,result.status||200,result.ok?result.project:result);
    }
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)\/ops$/)) && method === "POST") {
    const b = await readBody(req);
    const result = await rooms.commit(m[1], {...b,ops:b.ops||[b.op].filter(Boolean)});
    return send(res, result.status||200, result);
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)\/history$/)) && method === "GET") {
    const log = await readJson(path.join(projectDir(m[1]), "oplog.json"), []);
    return send(res, 200, { log });
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)\/remix$/)) && method === "POST") {
    const project = await loadProject(m[1]);
    if (!project) return send(res, 404, { error: "no such project" });
    const id = "proj_" + newId();
    const copy = structuredClone(project);
    copy.id = id;
    copy.title = (project.title || "Short") + " (remix)";
    copy.meta.revision = 1;
    await saveProject(id, copy, { author: "user", ops: [{ op: "remix", from: m[1] }] });
    return send(res, 200, copy);
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)\/upload$/)) && method === "POST") {
    const project = await loadProject(m[1]);
    if (!project) return send(res, 404, { error: "no such project" });
    const b = await readBody(req, 16 * 1024 * 1024);
    if (!b.name || !b.data) return send(res, 400, { error: "name and data (base64) required" });
    const dir = path.join(projectDir(m[1]), "uploads");
    await fsp.mkdir(dir, { recursive: true });
    const safe = String(b.name).replace(/[^\w.-]+/g, "_").slice(0, 80);
    await fsp.writeFile(path.join(dir, safe), Buffer.from(b.data, "base64"));
    return send(res, 200, { url: "/api/projects/" + m[1] + "/uploads/" + safe, name: safe });
  }
  if ((m = p.match(/^\/api\/projects\/([A-Za-z0-9_-]+)\/uploads\/([A-Za-z0-9._-]+)$/)) && method === "GET") {
    return serveFile(res, path.join(projectDir(m[1]), "uploads", m[2]), "public, max-age=3600") || send(res, 404, { error: "not found" });
  }

  // collaboration: SSE + POST fallback
  if ((m = p.match(/^\/api\/rooms\/([A-Za-z0-9_-]+)\/events$/)) && method === "GET") {
    const roomId = m[1];
    if (!(await loadProject(roomId))) return send(res, 404, { error: "no such room" });
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    const peer = {
      id: u.searchParams.get("peer") || newId(),
      name: u.searchParams.get("name") || "Guest",
      color: u.searchParams.get("color") || "#f0b429",
      send(payload) { if (!res.writableEnded) res.write("data: " + payload + "\n\n"); },
    };
    await rooms.join(roomId, peer);
    const ping = setInterval(() => { if (!res.writableEnded) res.write(": ping\n\n"); }, 15000);
    req.on("close", () => { clearInterval(ping); rooms.leave(roomId, peer.id); });
    return;
  }
  if ((m = p.match(/^\/api\/rooms\/([A-Za-z0-9_-]+)\/message$/)) && method === "POST") {
    const roomId = m[1];
    const b = await readBody(req);
    const room = rooms.get(roomId);
    const peer = room.peers.get(b.peerId) || { id: b.peerId || newId(), name: b.name || "Guest", color: b.color || "#6aa9ff", send() {} };
    if (!room.peers.has(peer.id)) room.peers.set(peer.id, peer);
    await rooms.handle(roomId, peer, b);
    return send(res, 200, { ok: true });
  }
  if ((m = p.match(/^\/api\/rooms\/([A-Za-z0-9_-]+)$/)) && method === "GET") {
    const room = rooms.get(m[1]);
    return send(res, 200, { id: m[1], presence: rooms.presence(room), comments: room.comments, playhead: room.playhead, director: room.director });
  }

  // chat
  if (p === "/api/chat" && method === "POST") {
    const b = await readBody(req);
    return withSessionWrite(b.sessionId, res, (sess) => streamChat(sess, b));
  }
  async function streamChat(sess, b) {
    const settings = await getSettings();
    const catalog = await currentCatalog(settings);
    const requested = typeof b.model === "string" ? b.model.trim() : "";
    const model = (requested ? resolveModel(catalog, requested, "") : null)
      || (sess.model ? resolveModel(catalog, sess.model, "") : null)
      || resolveModel(catalog, settings.model || defaultModelId(catalog, settings), "");
    if (!model) return send(res, 400, { error: "unknown model" });
    const temperature = normalizeTemperature(typeof b.temperature === "number" ? b.temperature : settings.temperature);
    if (b.projectId && safeId(b.projectId)) sess.projectId = b.projectId;
    if (b.regenerate) {
      while (sess.messages.length && sess.messages[sess.messages.length - 1].role === "assistant") sess.messages.pop();
    } else if (!b.continuation) {
      if (typeof b.message !== "string" || !b.message.trim()) return send(res, 400, { error: "empty message" });
      sess.messages.push({ role: "user", content: b.message, ts: new Date().toISOString() });
      if ((sess.title === "New chat" || !sess.title) && sess.messages.filter((x) => x.role === "user").length === 1) sess.title = b.message.trim().replace(/\s+/g, " ").slice(0, 60);
    }
    sess.model = model.id;
    await saveSession(sess);

    const projectId = sess.projectId || b.projectId;
    let project = projectId ? await loadProject(projectId) : null;
    const context = { ...(b.context || {}) };
    if (project && !context.snapshot) context.snapshot = stageSnapshot(project, context);
    const a = await assembleSystem({ project, context });
    const history = sess.messages.filter((x) => x.role === "user" || x.role === "assistant").map(({ role, content }) => ({ role, content }));
    if (context.snapshot && history.length) {
      const last = history[history.length - 1];
      if (last.role === "user") {
        history[history.length - 1] = {
          role: "user",
          content: last.content + "\n\n[Live stage snapshot]\n" + JSON.stringify(context.snapshot),
        };
      }
    }
    sess.lastPrompt = { at: new Date().toISOString(), model: model.id, system: a.system, used: a.used, messages: history, temperature: model.temp ? temperature : null };

    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
    const ev = (type, data) => { if (!res.writableEnded) res.write("event: " + type + "\ndata: " + JSON.stringify(data) + "\n\n"); };
    ev("start", { model: model.id, title: sess.title, messages: sess.messages });
    const ac = new AbortController();
    req.on("close", () => ac.abort());
    const t0 = Date.now();

    const runTurn = async (messages, loop) => {
      let full = "";
      const liveBlocks = [];
      const filter = makeTagFilter([...registry.tags], (t) => { if (t) { full += t; ev("delta", { text: t }); } }, (block) => {
        liveBlocks.push(block);
        ev("block", { tag: block.tag, attrs: block.attrs });
      });
      if (!providerReady(catalog, model)) throw new Error(missingKeyMessage(catalog, model));
      const meta = await streamModel({
        catalog, model, system: a.system, messages,
        opts: { temperature, maxTokens: settings.maxTokens, sessionId: sess.id },
        settings, env: process.env,
        onDelta: (t) => filter.push(t),
        signal: ac.signal,
      });
      const blocks = filter.finish();
      let memory = null;
      for (const block of blocks) {
        if (block.tag === "memory_update" && a.settings.memoryWrite) {
          const mode = (block.attrs.mode || "append").toLowerCase() === "replace" ? "replace" : "append";
          const after = await applyMemory({ mode, content: block.body });
          memory = { mode, content: block.body, memoryAfter: after };
          ev("memory", memory);
        }
      }
      let stage = null;
      if (projectId && blocks.some((x) => x.tag !== "memory_update")) {
        stage = await applyAgentBlocks(projectId, blocks, "agent:" + model.id, project?.meta?.revision||0);
        if (stage.errors.length) ev("stage_error", { errors: stage.errors });
        if (stage.applied.length) {
          ev("stage", { project: stage.project, applied: stage.applied, assigned: stage.assigned || [], revision: stage.project.meta.revision });
          project = stage.project;
        }
        if (stage.queries.length || (stage.assigned && stage.assigned.length)) {
          ev("tool_result", { results: stage.queries, assigned: stage.assigned || [] });
        }
      }
      return { full, blocks, memory, meta, stage };
    };

    try {
      let messages = history;
      let loops = 0;
      let last = await runTurn(messages, loops);
      let unresolved = [...(last.stage?.errors || [])];
      let conflict = !!last.stage?.conflict;
      while (!conflict && ((last.stage?.queries.length) || unresolved.length) && loops < 3 && !ac.signal.aborted) {
        loops++;
        const assignedNote = last.stage?.assigned?.length ? "\nNewly created IDs: " + JSON.stringify(last.stage.assigned) : "";
        const note = unresolved.length
          ? "Stage validation failed. Repair with new <stage_action> blocks only:\n" + unresolved.join("\n") + assignedNote
          : "Tool results:\n" + JSON.stringify({ results: last.stage.queries, assigned: last.stage.assigned || [] }, null, 2) + "\nContinue directing. Use ids from these results, including any newly created beat IDs.";
        messages = [...messages, { role: "assistant", content: last.full || "(stage blocks)" }, { role: "user", content: note }];
        ev("delta", { text: "" });
        const next = await runTurn(messages, loops);
        if (next.stage?.errors?.length) unresolved = [...next.stage.errors];
        else if (next.stage?.applied?.length) unresolved = [];
        conflict = !!next.stage?.conflict;
        last = { ...next, full: (last.full + "\n" + next.full).trim(), memory: next.memory || last.memory, stage: next.stage ? { ...next.stage, errors: unresolved } : { applied: [], queries: [], errors: unresolved, assigned: [] } };
        if (!next.stage?.queries.length && !unresolved.length) break;
      }
      if (!last.full.trim() && !last.blocks.length) throw new Error("The model returned an empty reply" + (last.meta.finish ? " (finish: " + last.meta.finish + ")" : ""));
      sess.messages.push({ role: "assistant", content: last.full, model: model.id, ts: new Date().toISOString(), ms: Date.now() - t0, usage: last.meta.usage || undefined, memory: last.memory ? { mode: last.memory.mode, content: last.memory.content } : undefined, stage: last.stage ? { applied: last.stage.applied.length, errors: unresolved } : undefined });
      await saveSession(sess);
      ev("done", { message: sess.messages[sess.messages.length - 1], usage: last.meta.usage, finish: last.meta.finish, ms: Date.now() - t0, errors: unresolved });
    } catch (e) {
      if (ac.signal.aborted) {
        await saveSession(sess);
      } else {
        await saveSession(sess);
        const secrets = collectSecrets(catalog, settings, process.env);
        ev("error", { error: redactSecrets(String(e.message || e), secrets) });
      }
    }
    return res.end();
  }

  // Netflix-style RizzTV theater catalog, chapters, ads and optional media.
  if ((method === "GET" || method === "HEAD") && serveRizztv(req, res, p)) return;

  // static: lib, plugins, public
  if ((method === "GET" || method === "HEAD") && (p === "/favicon.ico" || p === "/favicon.svg")) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#121826"/><circle cx="16" cy="16" r="8" fill="#f0b429"/></svg>`;
    res.writeHead(200, { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=86400" });
    return res.end(method === "HEAD" ? undefined : svg);
  }
  if (method === "GET") {
    // Browser-served /lib modules (bridge/network) import public core helpers
    // through ../public/core/..., which resolves here from /lib/*.mjs.
    if (p.startsWith("/public/core/")) {
      const name = p.slice("/public/core/".length);
      if (/^[A-Za-z0-9_-]+\.mjs$/.test(name)) return serveFile(res, path.join(PUBLIC, "core", name));
    }
    if (p.startsWith("/docs/") && /^\/docs\/[A-Za-z0-9._-]+\.md$/.test(p)) {
      const docs = path.join(ROOT, "docs");
      const file = path.join(docs, p.slice("/docs/".length));
      if (file.startsWith(docs) && serveFile(res, file)) return;
    }
    if (p.startsWith("/public/")) {
      const file = path.join(PUBLIC, path.normalize(p.slice(8)).replace(/^(\.\.[/\\])+/, ""));
      if (file.startsWith(PUBLIC) && serveFile(res, file)) return;
    }
    if (p.startsWith("/lib/")) {
      const file = path.join(LIB, path.normalize(p.slice(5)).replace(/^(\.\.[/\\])+/, ""));
      if (file.startsWith(LIB) && serveFile(res, file)) return;
    }
    if (p.startsWith("/plugins/")) {
      const file = path.join(PLUGINS, path.normalize(p.slice(9)).replace(/^(\.\.[/\\])+/, ""));
      if (file.startsWith(PLUGINS) && serveFile(res, file)) return;
    }
    if (p.startsWith("/public/")) {
      const file = path.join(PUBLIC, path.normalize(p.slice(8)).replace(/^(\.\.[/\\])+/, ""));
      if (file.startsWith(PUBLIC) && serveFile(res, file)) return;
    }
    if (p.startsWith("/docs/") && /^\/docs\/[A-Za-z0-9._-]+\.md$/.test(p)) {
      const file = path.join(ROOT, "docs", p.slice(6));
      if (file.startsWith(path.join(ROOT, "docs")) && serveFile(res, file)) return;
    }
    let fp = p === "/" ? "/index.html" : p;
    fp = path.normalize(fp).replace(/^(\.\.[/\\])+/, "");
    const file = path.join(PUBLIC, fp);
    if (file.startsWith(PUBLIC) && serveFile(res, file)) return;
  }
  send(res, 404, { error: "not found" });
}

await ensureData();
const swarmRuntime = createSwarmRuntime({
  dataDir: DATA,
  getSettings,
  getCatalog: currentCatalog,
  env: process.env,
});
// Swarm saves are batched, so write the last batch before the process goes.
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, () => { try { swarmRuntime.close(); } finally { process.kill(process.pid, signal); } });
}
const tv=createNetwork(DATA,{send,readBody,assets,serveFile,settings:{getSettings,getCatalog:currentCatalog,swarmRuntime}});
const series=createSeries(DATA,{send,readBody,writeJson});
const viewerFiles=new Map(['watch.html','watch.css','watch.mjs','audience.mjs','core/tv-frame.mjs','core/tv-art.mjs'].map(f=>['/'+f,path.join(PUBLIC,f)]));
viewerFiles.set('/',path.join(PUBLIC,'watch.html'));
viewerFiles.set('/lib/schedule.mjs',path.join(LIB,'schedule.mjs'));
viewerFiles.set('/lib/branching.mjs',path.join(LIB,'branching.mjs'));
for(const module of ['motions','visemes','stage','scenery-vocabulary','performance','vector-art'])viewerFiles.set(`/lib/${module}.mjs`,path.join(LIB,module+'.mjs'));
for(const module of ['rig','assets','rig-animation','tv-rigs','tv-stage','scenery','assetrizz-renderer','assetrizz-images'])viewerFiles.set(`/core/${module}.mjs`,path.join(PUBLIC,'core',module+'.mjs'));
for(const module of ['backgrounds','parallax','props'])viewerFiles.set(`/lib/assetrizz/${module}.mjs`,path.join(LIB,'assetrizz',module+'.mjs'));
for(const f of fs.readdirSync(path.join(PUBLIC,'core/overlays')).filter(f=>f.endsWith('.mjs')))viewerFiles.set('/core/overlays/'+f,path.join(PUBLIC,'core/overlays',f));
viewerFiles.set('/core/tv-sets.mjs',path.join(PUBLIC,'core/tv-sets.mjs'));
for(const module of ['editorial','graphics','camera','acting']) viewerFiles.set(`/lib/${module}.mjs`,path.join(LIB,module+'.mjs'));
for(const module of ['sound-library','sound-cues','sound-episode']) viewerFiles.set(`/lib/${module}.mjs`,path.join(LIB,module+'.mjs'));
for(const module of ['core/tv-audio.mjs','core/tv-cues.mjs','core/tv-camera.mjs','guide.mjs','guide.css']) viewerFiles.set('/'+module,path.join(PUBLIC,module));
if (process.env.VIEWER_PORT) {
  http.createServer((req,res)=>handle(req,res,true).catch(()=>res.destroy())).listen(Number(process.env.VIEWER_PORT),'127.0.0.1');
}
if(process.env.TV_AGENT_PORT && process.env.TV_AGENT_TOKEN) {
  http.createServer((req,res)=>{
    if(req.headers.authorization!==`Bearer ${process.env.TV_AGENT_TOKEN}` || !sameOrigin(req)) return send(res,401,{error:'Bearer token required'});
    const url=new URL(req.url,'http://localhost');
    tv(req,res,url).catch(()=>res.destroy());
  }).listen(Number(process.env.TV_AGENT_PORT),'127.0.0.1');
}
await loadServerPlugins({
  root: ROOT,
  registry,
  enabledFile: path.join(ROOT, "plugins.enabled.json"),
  extras: { assets, applyOp, applyOps, loadProject, saveProject },
});
await ensureDemoProjects();

for (const host of HOSTS) {
  const server = http.createServer((req, res) => handle(req, res).catch((e) => {
    const msg = String(e.message || e);
    if (!res.headersSent) send(res, 500, { error: msg });
    else res.end();
  }));
  server.on("upgrade", (req, socket, head) => {
    if(!sameOrigin(req)) return socket.destroy();
    const u = new URL(req.url, "http://localhost");
    const m = u.pathname.match(/^\/api\/rooms\/([A-Za-z0-9_-]+)\/ws$/);
    if (!m) { socket.destroy(); return; }
    handleUpgrade(req, socket, head, async (conn) => {
      const peer = {
        id: u.searchParams.get("peer") || newId(),
        name: u.searchParams.get("name") || "Guest",
        color: u.searchParams.get("color") || "#f0b429",
        send: (payload) => conn.send(payload),
      };
      conn.onmessage = async (text) => {
        try { await rooms.handle(m[1], peer, JSON.parse(text)); } catch (e) { conn.send({ type: "error", error: String(e.message || e) }); }
      };
      await rooms.join(m[1], peer);
      conn.socket.on("close", () => rooms.leave(m[1], peer.id));
    });
  });
  server.listen(PORT, host, () => console.log("assetrizz-shorts listening on " + host + ":" + PORT));
  server.on("error", (e) => { console.error("listen failed on " + host + ":" + PORT + ": " + e.message); if (host.startsWith("127.")) process.exit(1); });
}
