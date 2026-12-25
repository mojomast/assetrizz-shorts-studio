// Production Swarm observatory HTTP + SSE API.
// Modular handler: server.mjs can wire this with a single call.
// Authoritative scheduling lives in store/journal/runner adapters; this module
// never invents production activity and never returns secrets or private model
// reasoning.

import { randomUUID } from "node:crypto";
import {
  applyCreativeOperation,
  applyCreativePreset,
  applyVisionRouting,
  buildObservatoryProgress,
  editCreativeResource,
  ensureCreativeState,
  inspectCreativeResource,
  listCreativePresets,
  normalizeCreativeControls,
  parseCreativeOperation,
  publicCreativeWorkspace,
  sanitizeObservatoryPayload,
  undoCreativeOperation,
} from "../creative-controls.mjs";
import { inspectVisual } from "../visual-critic.mjs";
import { resolveVisionConfig } from "../creative-runtime.mjs";
import { EDIT_ACTIONS } from "./edits.mjs";

export const SWARM_PROFILES = Object.freeze(["economy", "balanced", "fast", "quality", "custom"]);
export const SWARM_CONTROL_ACTIONS = Object.freeze([
  "pause",
  "resume",
  "cancel",
  "pause_department",
  "cancel_task",
  "retry_task",
  "regenerate_scene",
  "approve_artifact",
  "reject_artifact",
  "lock_scene",
  "lock_character",
  "intervene",
  "resume_department",
  ...EDIT_ACTIONS.filter((action) => action !== "lock_scene"),
]);

const DEFAULT_KEEPALIVE_MS = 15000;
const MAX_BODY_BYTES = 1024 * 1024;
const SENSITIVE_KEY = /^(api[_-]?key|authorization|secret|password|passwd|credential|credentials|provider[_-]?key|cookie|set-cookie|system[_-]?prompt|raw[_-]?prompt|raw[_-]?output|raw[_-]?response|raw[_-]?provider|private[_-]?reasoning|chain[_-]?of[_-]?thought|hidden[_-]?reasoning|reasoning|thinking|prompt|system)$/i;
const SECRET_VALUE = /\b(sk-[A-Za-z0-9_-]{8,}|Bearer\s+[A-Za-z0-9._\-]+|api[_-]?key\s*[:=]\s*\S+)/gi;

const PROFILE_DEFAULTS = Object.freeze({
  economy: { maxConcurrentInference: 1, maxTaskRetries: 1, maxRepairPasses: 0 },
  balanced: { maxConcurrentInference: 2, maxTaskRetries: 2, maxRepairPasses: 1 },
  fast: { maxConcurrentInference: 4, maxTaskRetries: 2, maxRepairPasses: 1 },
  quality: { maxConcurrentInference: 3, maxTaskRetries: 3, maxRepairPasses: 2 },
  custom: { maxConcurrentInference: 2, maxTaskRetries: 2, maxRepairPasses: 1 },
});

export function sanitizePublic(value, seen = new WeakMap()) {
  if (value == null) return value;
  if (typeof value === "string") return value.replace(SECRET_VALUE, "[redacted]");
  if (typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);
  if (Array.isArray(value)) {
    const out = [];
    seen.set(value, out);
    for (const item of value) out.push(sanitizePublic(item, seen));
    return out;
  }
  const out = {};
  seen.set(value, out);
  for (const [key, nested] of Object.entries(value)) {
    if (SENSITIVE_KEY.test(key)) continue;
    if (/token/i.test(key) && !/tokens?$/i.test(key) && !/tokenUsage|inputTokens|outputTokens|totalTokens/i.test(key)) {
      continue;
    }
    out[key] = sanitizePublic(nested, seen);
  }
  return out;
}

function json(res, status, body) {
  const payload = JSON.stringify(sanitizePublic(body));
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const err = new Error("request body too large");
      err.status = 413;
      throw err;
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    const err = new Error("invalid JSON body");
    err.status = 400;
    throw err;
  }
}

function nowIso() {
  return new Date().toISOString();
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function titleFromBrief(brief) {
  const text = String(brief || "").trim().replace(/\s+/g, " ");
  if (!text) return "Untitled production";
  return text.length > 72 ? text.slice(0, 69) + "…" : text;
}

function observatoryMetrics(event) {
  const metrics = event?.metrics && typeof event.metrics === "object" ? event.metrics : {};
  const nested = metrics.observatory && typeof metrics.observatory === "object" ? metrics.observatory : {};
  return sanitizeObservatoryPayload({
    ...metrics,
    ...nested,
  });
}

function publicEvent(event) {
  const clean = sanitizePublic(sanitizeObservatoryPayload(event) || {}) || {};
  const metrics = observatoryMetrics(clean);
  return {
    seq: Number(clean.seq) || 0,
    ts: clean.ts || clean.timestamp || nowIso(),
    type: String(clean.type || "task.progress"),
    productionId: clean.productionId || null,
    taskId: clean.taskId || null,
    parentTaskId: clean.parentTaskId || clean.parentTask || null,
    role: clean.role || null,
    status: clean.status || null,
    durationMs: clean.durationMs ?? clean.duration ?? null,
    summary: clean.summary || clean.publicSummary || "",
    artifactRefs: Array.isArray(clean.artifactRefs) ? clean.artifactRefs : [],
    metrics,
    traceId: clean.traceId || null,
    activeWriter: clean.activeWriter || metrics.activeWriter || null,
    activeScene: clean.activeScene || metrics.activeScene || null,
    screenplayDiff: clean.screenplayDiff || metrics.screenplayDiff || null,
    reviewFinding: clean.reviewFinding || metrics.reviewFinding || null,
    previewThumbnailUrl: clean.previewThumbnailUrl || metrics.previewThumbnailUrl || metrics.thumbnailUrl || null,
    beforeThumbnailUrl: clean.beforeThumbnailUrl || metrics.beforeThumbnailUrl || null,
    afterThumbnailUrl: clean.afterThumbnailUrl || metrics.afterThumbnailUrl || null,
    visionStatus: clean.visionStatus || metrics.visionStatus || null,
    usage: clean.usage || metrics.usage || null,
    repairDecision: clean.repairDecision || metrics.repairDecision || null,
    unresolvedProblems: Array.isArray(clean.unresolvedProblems)
      ? clean.unresolvedProblems
      : (Array.isArray(metrics.unresolvedProblems) ? metrics.unresolvedProblems : []),
  };
}

function deriveObservatoryFields(production) {
  const tasks = Array.isArray(production.tasks) ? production.tasks : [];
  const artifacts = Array.isArray(production.artifacts) ? production.artifacts : [];
  const done = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : (production.status === "completed" ? 100 : 0);
  const running = tasks.filter((t) => t.status === "running" || t.status === "assigned" || t.status === "started");
  const blockers = tasks
    .filter((t) => t.status === "failed" || t.status === "blocked")
    .map((t) => ({
      taskId: t.taskId,
      role: t.role,
      status: t.status,
      summary: t.summary || t.blocker || `${t.role || "task"} is ${t.status}`,
    }));
  const scenes = artifacts.filter((a) => /scene/i.test(a.outputType || a.type || "") || a.sceneId);
  const assets = artifacts.filter((a) => /asset|prop|character|environment|location/i.test(a.outputType || a.type || ""));
  const started = production.startedAt || production.createdAt;
  const elapsedMs = started ? Math.max(0, Date.now() - Date.parse(started)) : 0;
  const remaining = Math.max(0, tasks.length - done);
  const etaMs = production.status === "running" && done > 0
    ? Math.round((elapsedMs / done) * remaining)
    : null;
  return {
    progress,
    currentActivity: production.currentActivity
      || (running[0] ? `${running[0].role || "crew"} · ${running[0].summary || running[0].taskId}` : null)
      || (production.status === "idle" ? "Waiting for a production" : production.status),
    blockers,
    scenes,
    assets,
    elapsedMs,
    etaMs: production.status === "completed" ? 0 : etaMs,
    completedScenes: new Set(scenes.filter((s) => s.sceneId && (s.status === "approved" || s.status === "accepted" || s.previewReady)).map((s) => s.sceneId)).size,
  };
}

export function sanitizeProduction(production) {
  if (!production) return null;
  const ensured = ensureCreativeState(structuredClone(production));
  const clean = sanitizePublic(sanitizeObservatoryPayload(ensured));
  const derived = deriveObservatoryFields(clean);
  const observatory = buildObservatoryProgress(clean);
  return {
    productionId: clean.productionId || clean.id,
    projectId: clean.projectId || clean.creativeProjectId || null,
    episodeId: clean.episodeId || null,
    title: clean.title || titleFromBrief(clean.brief),
    brief: clean.brief || "",
    constraints: clean.constraints || {},
    revision: clean.revision ?? clean.authoritativeRevision ?? 1,
    plan: clean.plan || null,
    graph: clean.graph || clean.dependencyGraph || { nodes: [], edges: [] },
    tasks: Array.isArray(clean.tasks) ? clean.tasks : [],
    assignments: Array.isArray(clean.assignments) ? clean.assignments : [],
    roster: Array.isArray(clean.roster) ? clean.roster : [],
    artifacts: Array.isArray(clean.artifacts) ? clean.artifacts : [],
    approvedArtifacts: Array.isArray(clean.approvedArtifacts) ? clean.approvedArtifacts : [],
    history: Array.isArray(clean.history) ? clean.history : [],
    usage: clean.usage || clean.modelUsage || { inputTokens: 0, outputTokens: 0, costUsd: 0, requests: 0 },
    budgets: clean.budgets || {},
    findings: Array.isArray(clean.findings) ? clean.findings : [],
    status: clean.status || "idle",
    conversationId: clean.conversationId || clean.parentConversation || null,
    cancellation: clean.cancellation || { cancelled: false },
    recovery: clean.recovery || {},
    profile: clean.profile || "balanced",
    concurrency: clean.concurrency || {},
    locks: clean.locks || { scenes: [], characters: [] },
    preview: clean.preview || null,
    createdAt: clean.createdAt || null,
    updatedAt: clean.updatedAt || null,
    startedAt: clean.startedAt || null,
    completedAt: clean.completedAt || null,
    voiceEnabled: false,
    lineage: clean.lineage || null,
    assetDirector: clean.assetDirector || null,
    metrics: clean.metrics && typeof clean.metrics === "object" ? clean.metrics : {},
    modelUsage: clean.modelUsage || clean.usage || {},
    bible: clean.bible && typeof clean.bible === "object" ? {
      revision: clean.bible.revision || clean.revision || 1,
      characters: Array.isArray(clean.bible.characters) ? clean.bible.characters.map((character) => ({
        id: character.id || character.characterId || character.name,
        name: character.name,
        role: character.role,
        appearance: character.appearance,
      })) : [],
      locations: Array.isArray(clean.bible.locations) ? clean.bible.locations : [],
      visualStyle: clean.bible.visualStyle || null,
      lighting: clean.bible.lighting || null,
      vehicle: clean.bible.vehicle || null,
    } : { characters: [], locations: [] },
    episode: clean.episode && typeof clean.episode === "object" ? {
      title: clean.episode.title || clean.title || null,
      playable: clean.episode.playable === true,
      voiceEnabled: false,
    } : null,
    sceneStates: clean.scenes && !Array.isArray(clean.scenes) && typeof clean.scenes === "object" ? clean.scenes : {},
    lastRevision: clean.lastRevision && typeof clean.lastRevision === "object" ? {
      summary: clean.lastRevision.summary || "",
      undoBoundary: clean.lastRevision.undoBoundary || null,
      maxConcurrent: clean.lastRevision.maxConcurrent || 0,
      assignments: Array.isArray(clean.lastRevision.assignments) ? clean.lastRevision.assignments.length : (clean.lastRevision.assignments || 0),
    } : null,
    creativeControls: normalizeCreativeControls(clean.creativeControls || {}),
    creative: publicCreativeWorkspace({
      outline: clean.creative?.outline || {},
      characters: clean.creative?.characters || [],
      relationships: clean.creative?.relationships || [],
      screenplay: clean.creative?.screenplay || { scenes: [] },
      pacing: clean.creative?.pacing || { scenes: [] },
      blocking: clean.creative?.blocking || { scenes: [] },
      camera: clean.creative?.camera || { scenes: [] },
      visionFindings: clean.creative?.visionFindings || [],
      corrections: clean.creative?.corrections || [],
      persistedVoiceProfiles: clean.creative?.persistedVoiceProfiles || [],
      revision: clean.creative?.revision || 1,
      lastInspection: clean.creative?.lastInspection || null,
      voiceEnabled: false,
    }),
    observatory,
    activeWriter: observatory.activeWriter,
    activeScene: observatory.activeScene,
    visionStatus: observatory.visionStatus,
    unresolvedProblems: observatory.unresolvedProblems,
    ...derived,
  };
}

const cleanViews = new WeakMap();
function sanitizeView(view) {
  if (!view) return null;
  let clean = cleanViews.get(view);
  if (!clean) cleanViews.set(view, clean = sanitizeProduction(view));
  // Only the clock moves between two reads of the same revision.
  return { ...clean, ...pickClock(deriveObservatoryFields(clean)) };
}
function pickClock({ elapsedMs, etaMs }) {
  return { elapsedMs, etaMs };
}

function buildReport(production, events) {
  const snap = sanitizeProduction(production);
  const safeEvents = (events || []).map(publicEvent);
  const tasks = snap.tasks || [];
  return sanitizePublic({
    productionId: snap.productionId,
    title: snap.title,
    status: snap.status,
    profile: snap.profile,
    revision: snap.revision,
    generatedAt: nowIso(),
    summary: {
      progress: snap.progress,
      elapsedMs: snap.elapsedMs,
      completedScenes: snap.completedScenes,
      taskCount: tasks.length,
      failedTasks: tasks.filter((t) => t.status === "failed").length,
    },
    usage: snap.usage,
    budgets: snap.budgets,
    taskTimings: tasks.map((t) => ({
      taskId: t.taskId,
      role: t.role,
      status: t.status,
      startedAt: t.startedAt || null,
      completedAt: t.completedAt || null,
      durationMs: t.durationMs ?? null,
      attempts: t.attempts ?? t.attempt ?? 1,
      dependsOn: t.dependsOn || [],
    })),
    artifacts: snap.artifacts,
    findings: snap.findings,
    events: safeEvents,
  });
}

function callMaybe(target, names, ...args) {
  if (!target) return undefined;
  for (const name of names) {
    if (typeof target[name] === "function") return target[name](...args);
  }
  return undefined;
}

function wrapStore(store) {
  return {
    async list() {
      const result = await callMaybe(store, ["listProductions", "list"]);
      return Array.isArray(result) ? result : [];
    },
    async get(id) {
      return (await callMaybe(store, ["getProduction", "get"], id)) || null;
    },
    async has(id) {
      if (typeof store?.hasProduction === "function") return store.hasProduction(id);
      return Boolean(await callMaybe(store, ["getProduction", "get"], id));
    },
    // A shared read-only view when the store keeps one, so repeated reads of an
    // unchanged production are not cleaned again.
    async view(id) {
      if (typeof store?.viewProduction !== "function") return sanitizeProduction(await callMaybe(store, ["getProduction", "get"], id));
      return sanitizeView(await store.viewProduction(id));
    },
    async create(input) {
      return callMaybe(store, ["createProduction", "create"], input);
    },
    async save(production) {
      const saved = await callMaybe(store, ["saveProduction", "save", "update"], production);
      return saved || production;
    },
  };
}

function wrapJournal(journal) {
  return {
    async list(productionId, afterSeq = 0) {
      const result = await callMaybe(journal, ["listEvents", "eventsAfter", "list"], productionId, afterSeq);
      const events = Array.isArray(result) ? result : [];
      return events.filter((event) => Number(event.seq) > Number(afterSeq || 0));
    },
    async append(event) {
      return callMaybe(journal, ["appendEvent", "append"], event);
    },
    subscribe(productionId, listener) {
      const unsub = callMaybe(journal, ["subscribe"], productionId, listener);
      return typeof unsub === "function" ? unsub : () => {};
    },
  };
}

function wrapRunner(runner) {
  const hasStart = !!(runner && (runner.startProduction || runner.start));
  const hasControl = !!(runner && (runner.controlProduction || runner.control || runner.applyControl));
  return {
    start: hasStart
      ? async (production, options) => callMaybe(runner, ["startProduction", "start"], production, options)
      : null,
    control: hasControl
      ? async (productionId, command) => callMaybe(runner, ["controlProduction", "control", "applyControl"], productionId, command)
      : null,
  };
}

const DEPARTMENTS = Object.freeze({
  director: "Direction",
  showrunner: "Direction",
  head_writer: "Writing",
  script_editor: "Writing",
  casting_director: "Art & Casting",
  art_director: "Art & Casting",
  set_designer: "Art & Casting",
  prop_artist: "Art & Casting",
  blocking_director: "Animation",
  animator: "Animation",
  cinematographer: "Camera",
  graphics_designer: "Camera",
  sound_designer: "Audio",
  continuity_supervisor: "Review & Assembly",
  visual_reviewer: "Review & Assembly",
  editor: "Review & Assembly",
  technical_reviewer: "Review & Assembly",
});

function demoPlan(productionId, brief) {
  const title = titleFromBrief(brief);
  const tasks = [
    { taskId: "plan", role: "showrunner", department: "Direction", dependsOn: [], summary: "Establish episode plan" },
    { taskId: "cast", role: "casting_director", department: "Art & Casting", dependsOn: ["plan"], summary: "Resolve recurring cast" },
    { taskId: "art", role: "art_director", department: "Art & Casting", dependsOn: ["plan"], summary: "Lock visual style" },
    { taskId: "write", role: "head_writer", department: "Writing", dependsOn: ["plan"], summary: "Draft screenplay scenes" },
    { taskId: "sound-palette", role: "sound_designer", department: "Audio", dependsOn: ["plan"], summary: "Choose sound palette" },
    { taskId: "set", role: "set_designer", department: "Art & Casting", dependsOn: ["art"], summary: "Build location layouts" },
    { taskId: "props", role: "prop_artist", department: "Art & Casting", dependsOn: ["art"], summary: "Fulfill shared props" },
    { taskId: "scene-01-block", role: "blocking_director", department: "Animation", dependsOn: ["cast", "write", "set"], summary: "Block scene 1", sceneId: "scene-01" },
    { taskId: "scene-02-block", role: "blocking_director", department: "Animation", dependsOn: ["cast", "write", "set"], summary: "Block scene 2", sceneId: "scene-02" },
    { taskId: "scene-03-block", role: "blocking_director", department: "Animation", dependsOn: ["cast", "write", "set"], summary: "Block scene 3", sceneId: "scene-03" },
    { taskId: "scene-01-anim", role: "animator", department: "Animation", dependsOn: ["scene-01-block"], summary: "Animate scene 1", sceneId: "scene-01" },
    { taskId: "scene-02-anim", role: "animator", department: "Animation", dependsOn: ["scene-02-block"], summary: "Animate scene 2", sceneId: "scene-02" },
    { taskId: "scene-03-anim", role: "animator", department: "Animation", dependsOn: ["scene-03-block"], summary: "Animate scene 3", sceneId: "scene-03" },
    { taskId: "scene-01-cam", role: "cinematographer", department: "Camera", dependsOn: ["scene-01-block"], summary: "Cover scene 1", sceneId: "scene-01" },
    { taskId: "scene-02-cam", role: "cinematographer", department: "Camera", dependsOn: ["scene-02-block"], summary: "Cover scene 2", sceneId: "scene-02" },
    { taskId: "scene-03-cam", role: "cinematographer", department: "Camera", dependsOn: ["scene-03-block"], summary: "Cover scene 3", sceneId: "scene-03" },
    { taskId: "scene-01-review", role: "visual_reviewer", department: "Review & Assembly", dependsOn: ["scene-01-anim", "scene-01-cam"], summary: "Review scene 1", sceneId: "scene-01" },
    { taskId: "scene-02-review", role: "visual_reviewer", department: "Review & Assembly", dependsOn: ["scene-02-anim", "scene-02-cam"], summary: "Review scene 2", sceneId: "scene-02" },
    { taskId: "scene-03-review", role: "visual_reviewer", department: "Review & Assembly", dependsOn: ["scene-03-anim", "scene-03-cam"], summary: "Review scene 3", sceneId: "scene-03" },
    { taskId: "assemble", role: "editor", department: "Review & Assembly", dependsOn: ["scene-01-review", "scene-02-review", "scene-03-review", "sound-palette", "props"], summary: "Assemble episode" },
    { taskId: "tech", role: "technical_reviewer", department: "Review & Assembly", dependsOn: ["assemble"], summary: "Technical completeness review" },
  ].map((task) => ({
    ...task,
    productionId,
    status: task.dependsOn.length ? "waiting" : "ready",
    attempts: 0,
    allowedOutputs: ["artifact"],
    budget: { maxAttempts: 3 },
  }));
  const edges = tasks.flatMap((task) => task.dependsOn.map((from) => ({ from, to: task.taskId })));
  return {
    title,
    tasks,
    graph: {
      nodes: tasks.map((task) => ({ id: task.taskId, role: task.role, status: task.status, department: task.department })),
      edges,
    },
    roster: Object.keys(DEPARTMENTS).map((role) => ({
      role,
      department: DEPARTMENTS[role],
      status: "idle",
    })),
  };
}

export function createMemorySwarmAdapter(options = {}) {
  const stepMs = clampInt(options.stepMs, 0, 5000, 25);
  const productions = new Map();
  const events = new Map();
  const listeners = new Map();
  const runners = new Map();
  let seqByProd = new Map();

  function emit(productionId, partial) {
    const seq = (seqByProd.get(productionId) || 0) + 1;
    seqByProd.set(productionId, seq);
    const event = publicEvent({
      seq,
      ts: nowIso(),
      productionId,
      traceId: partial.traceId || `tr_${productionId}_${seq}`,
      ...partial,
    });
    const list = events.get(productionId) || [];
    list.push(event);
    events.set(productionId, list);
    for (const listener of listeners.get(productionId) || []) {
      try { listener(event); } catch { /* ignore subscriber errors */ }
    }
    return event;
  }

  function refreshGraph(production) {
    production.graph = {
      nodes: production.tasks.map((task) => ({
        id: task.taskId,
        role: task.role,
        status: task.status,
        department: task.department,
      })),
      edges: production.tasks.flatMap((task) => (task.dependsOn || []).map((from) => ({ from, to: task.taskId }))),
    };
    production.updatedAt = nowIso();
  }

  function depsSatisfied(production, task) {
    return (task.dependsOn || []).every((id) => {
      const dep = production.tasks.find((item) => item.taskId === id);
      return dep && (dep.status === "completed" || dep.status === "approved");
    });
  }

  async function sleep(ms, signal) {
    if (!ms) return;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      };
      if (signal) {
        if (signal.aborted) return onAbort();
        signal.addEventListener("abort", onAbort, { once: true });
      }
    });
  }

  async function runProduction(productionId) {
    const state = runners.get(productionId);
    if (!state) return;
    const production = productions.get(productionId);
    if (!production) return;
    production.status = "running";
    production.startedAt = production.startedAt || nowIso();
    emit(productionId, { type: "production.started", status: "running", summary: "Production started" });
    emit(productionId, { type: "plan.created", status: "ready", summary: "Dependency-aware production plan created" });

    try {
      while (!state.abort.signal.aborted) {
        while (state.paused && !state.abort.signal.aborted) {
          await sleep(20, state.abort.signal);
        }
        const live = productions.get(productionId);
        if (!live || live.status === "cancelled") break;
        for (const task of live.tasks) {
          if (task.status === "waiting" && depsSatisfied(live, task) && !live.locks.scenes.includes(task.sceneId)) {
            task.status = "ready";
            emit(productionId, { type: "task.ready", taskId: task.taskId, role: task.role, status: "ready", summary: `${task.summary} is ready` });
          }
        }
        const ready = live.tasks.filter((task) => task.status === "ready" && !state.pausedDepartments.has(task.department));
        const running = live.tasks.filter((task) => task.status === "running");
        const slots = Math.max(0, (live.concurrency.maxConcurrentInference || 1) - running.length);
        const launching = ready.slice(0, slots);
        if (!launching.length && !running.length) {
          const unfinished = live.tasks.filter((task) => !["completed", "approved", "cancelled", "failed"].includes(task.status));
          if (!unfinished.length) break;
          if (unfinished.every((task) => task.status === "waiting" || state.pausedDepartments.has(task.department))) {
            await sleep(20, state.abort.signal);
            continue;
          }
        }
        await Promise.all(launching.map((task) => executeTask(live, task, state)));
        if (!launching.length) await sleep(10, state.abort.signal);
        const latest = productions.get(productionId);
        if (latest.tasks.every((task) => ["completed", "approved", "cancelled"].includes(task.status))) break;
        if (latest.tasks.some((task) => task.status === "failed") && !latest.tasks.some((task) => ["ready", "running", "waiting"].includes(task.status))) break;
      }
      const done = productions.get(productionId);
      if (done && done.status !== "cancelled" && done.status !== "paused") {
        const failed = done.tasks.some((task) => task.status === "failed");
        done.status = failed ? "failed" : "completed";
        done.completedAt = nowIso();
        done.currentActivity = failed ? "Production stopped with failed tasks" : "Episode assembled";
        done.preview = {
          kind: "episode",
          title: done.title,
          summary: failed ? "Partial production retained" : "Playable episode preview",
        };
        refreshGraph(done);
        emit(productionId, {
          type: failed ? "production.failed" : "production.completed",
          status: done.status,
          summary: failed ? "Production finished with failures" : "Production completed",
        });
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        const live = productions.get(productionId);
        if (live) {
          live.status = "failed";
          live.currentActivity = "Production runner failed";
        }
      }
    }
  }

  async function executeTask(production, task, state) {
    if (task.status !== "ready") return;
    task.status = "running";
    task.attempts = (task.attempts || 0) + 1;
    task.startedAt = nowIso();
    production.currentActivity = `${task.role} · ${task.summary}`;
    production.assignments = production.tasks.filter((item) => item.status === "running").map((item) => ({
      taskId: item.taskId,
      role: item.role,
      status: item.status,
    }));
    const roster = production.roster.find((item) => item.role === task.role);
    if (roster) roster.status = "running";
    refreshGraph(production);
    emit(production.productionId, { type: "task.assigned", taskId: task.taskId, role: task.role, status: "assigned", summary: `${task.role} assigned` });
    emit(production.productionId, { type: "task.started", taskId: task.taskId, role: task.role, status: "running", summary: task.summary });
    production.activeWriter = task.role;
    production.activeScene = task.sceneId || production.activeScene || null;
    emit(production.productionId, {
      type: "task.progress",
      taskId: task.taskId,
      role: task.role,
      status: "running",
      summary: `${task.role} working${task.sceneId ? ` on ${task.sceneId}` : ""}`,
      metrics: {
        observatory: {
          activeWriter: task.role,
          activeScene: task.sceneId || null,
          visionStatus: production.observatory?.visionStatus || "awaiting_visual_review",
        },
      },
    });
    emit(production.productionId, {
      type: "model.requested",
      taskId: task.taskId,
      role: task.role,
      summary: "Creative model request",
      metrics: { route: "demo-local", queuedMs: 4 },
    });
    const t0 = Date.now();
    await sleep(stepMs, state.abort.signal);
    if (state.abort.signal.aborted || production.status === "cancelled") {
      task.status = "cancelled";
      return;
    }
    if (state.failTaskId && state.failTaskId === task.taskId && task.attempts < 2) {
      task.status = "failed";
      task.completedAt = nowIso();
      emit(production.productionId, { type: "model.failed", taskId: task.taskId, role: task.role, status: "failed", summary: "Specialist failed" });
      emit(production.productionId, { type: "task.failed", taskId: task.taskId, role: task.role, status: "failed", summary: `${task.summary} failed` });
      return;
    }
    const artifact = makeArtifact(production, task);
    production.artifacts.push(artifact);
    production.usage.requests += 1;
    production.usage.inputTokens += 120;
    production.usage.outputTokens += 80;
    production.observatory = buildObservatoryProgress(production);
    emit(production.productionId, {
      type: "model.completed",
      taskId: task.taskId,
      role: task.role,
      summary: "Creative model request completed",
      durationMs: Date.now() - t0,
      metrics: { route: "demo-local", inputTokens: 120, outputTokens: 80, latencyMs: Date.now() - t0 },
    });
    emit(production.productionId, {
      type: "artifact.submitted",
      taskId: task.taskId,
      role: task.role,
      summary: `${artifact.outputType} submitted`,
      artifactRefs: [artifact.artifactId],
    });
    emit(production.productionId, {
      type: "artifact.accepted",
      taskId: task.taskId,
      role: task.role,
      summary: `${artifact.outputType} accepted`,
      artifactRefs: [artifact.artifactId],
    });
    if (task.sceneId) {
      emit(production.productionId, {
        type: "scene.preview_ready",
        taskId: task.taskId,
        role: task.role,
        summary: `${task.sceneId} preview ready`,
        artifactRefs: [artifact.artifactId],
      });
    }
    task.status = "completed";
    task.completedAt = nowIso();
    task.durationMs = Date.now() - Date.parse(task.startedAt);
    if (roster) roster.status = "idle";
    production.assignments = production.tasks.filter((item) => item.status === "running").map((item) => ({
      taskId: item.taskId,
      role: item.role,
      status: item.status,
    }));
    refreshGraph(production);
    emit(production.productionId, {
      type: "task.completed",
      taskId: task.taskId,
      role: task.role,
      status: "completed",
      durationMs: task.durationMs,
      summary: `${task.summary} completed`,
      artifactRefs: [artifact.artifactId],
    });
  }

  function makeArtifact(production, task) {
    const artifactId = `art_${task.taskId}_${task.attempts || 1}`;
    const base = {
      artifactId,
      taskId: task.taskId,
      productionId: production.productionId,
      sourceRevision: production.revision,
      outputType: "artifact",
      authoringRole: task.role,
      version: task.attempts || 1,
      status: "accepted",
      validation: { ok: true },
      provenance: { role: task.role, adapter: "memory-demo" },
    };
    if (task.role === "casting_director") {
      return {
        ...base,
        outputType: "characterAppearance",
        title: "Cast package",
        characters: [
          { id: "char-a", name: "Mara", appearance: "navy coat, copper pin" },
          { id: "char-b", name: "Ivo", appearance: "olive work shirt" },
        ],
      };
    }
    if (task.role === "set_designer") {
      return { ...base, outputType: "environment", title: "Harbor office", location: "night office overlooking a quiet harbor" };
    }
    if (task.role === "head_writer") {
      production.creative = production.creative || {};
      if (production.creative.screenplay) production.creative.screenplay.revision = (production.creative.revision || 1);
      emit(production.productionId, {
        type: "plan.revised",
        taskId: task.taskId,
        role: task.role,
        summary: "Screenplay draft published",
        metrics: {
          observatory: {
            activeWriter: "head_writer",
            screenplayDiff: { revision: production.creative.revision || 1, summary: "Initial screenplay draft" },
          },
        },
      });
      return {
        ...base,
        outputType: "screenplay",
        title: "Screenplay draft",
        excerpt: `${production.title}. Mara clocks in. Ivo hides the ledger. The last joke lands on the harbor horn.`,
      };
    }
    if (task.role === "animator") {
      return { ...base, outputType: "motionTracks", sceneId: task.sceneId, title: `${task.sceneId} performance`, preview: "walk-and-turn" };
    }
    if (task.role === "cinematographer") {
      return { ...base, outputType: "cameraPlan", sceneId: task.sceneId, title: `${task.sceneId} coverage`, preview: "wide-to-close" };
    }
    if (task.role === "visual_reviewer") {
      const vision = resolveVisionConfig({
        project: production,
        visionConfig: { mode: production.creativeControls?.visionMode },
      });
      const episode = production.episode && typeof production.episode === "object" ? production.episode : {
        id: production.productionId,
        title: production.title,
        stage: { scenes: [{ id: task.sceneId || "scene", placements: [], props: [] }] },
        lines: [],
      };
      const visual = inspectVisual(episode, production, { frames: production.previewFrames || [] });
      const finding = {
        findingId: `find-${task.sceneId || "scene"}`,
        sceneId: task.sceneId,
        shotId: `${task.sceneId || "scene"}-wide`,
        status: "geometry_only_reviewed",
        summary: `${task.sceneId || "scene"} geometry reviewed; image model not used.`,
        publicReason: vision.mode === "disabled"
          ? "Vision inspection is disabled. Geometry checks completed without a vision model."
          : "Geometry and continuity checks completed. Awaiting multimodal image review.",
        evidence: {
          visionModelUsed: false,
          imageInspected: false,
          geometryReviewed: visual.ok !== false,
          multimodalVerified: false,
        },
        visionMode: vision.mode,
      };
      production.creative = production.creative || {};
      production.creative.visionFindings = [
        ...(production.creative.visionFindings || []).filter((item) => item.findingId !== finding.findingId),
        finding,
      ];
      production.observatory = buildObservatoryProgress(production);
      emit(production.productionId, {
        type: "review.finding",
        taskId: task.taskId,
        role: task.role,
        summary: finding.summary,
        metrics: {
          observatory: {
            reviewFinding: finding,
            visionStatus: "geometry_only_reviewed",
            previewThumbnailUrl: `/preview/${task.sceneId || "scene"}.png`,
            unresolvedProblems: production.observatory.unresolvedProblems,
          },
        },
      });
      return { ...base, outputType: "qualityReport", sceneId: task.sceneId, title: `${task.sceneId} review`, findings: [finding], previewReady: true, status: "approved" };
    }
    if (task.sceneId) {
      return { ...base, outputType: "scene", sceneId: task.sceneId, title: task.sceneId, previewReady: task.role === "visual_reviewer" };
    }
    if (task.role === "prop_artist") {
      return { ...base, outputType: "prop", title: "Shared ledger prop" };
    }
    return { ...base, title: task.summary };
  }

  const adapter = {
    async list() {
      return [...productions.values()].map((item) => sanitizeProduction(item));
    },
    async get(id) {
      return productions.get(id) || null;
    },
    async create(input) {
      const productionId = "prod_" + randomUUID().replace(/-/g, "").slice(0, 12);
      const profile = SWARM_PROFILES.includes(input.profile) ? input.profile : "balanced";
      const defaults = PROFILE_DEFAULTS[profile];
      const plan = demoPlan(productionId, input.brief);
      const production = {
        productionId,
        projectId: input.projectId || null,
        episodeId: input.episodeId || null,
        title: input.title || plan.title,
        brief: String(input.brief || "").trim(),
        constraints: input.constraints || {},
        revision: 1,
        plan: { title: plan.title, taskCount: plan.tasks.length },
        graph: plan.graph,
        tasks: plan.tasks,
        assignments: [],
        roster: plan.roster,
        artifacts: [],
        approvedArtifacts: [],
        history: [],
        usage: { inputTokens: 0, outputTokens: 0, costUsd: 0, requests: 0 },
        budgets: {
          maxAttempts: input.maxTaskRetries ?? defaults.maxTaskRetries,
          tokenBudget: input.tokenBudget ?? null,
          costBudgetUsd: input.costBudgetUsd ?? null,
          deadlineMs: input.deadlineMs ?? null,
        },
        findings: [],
        status: "queued",
        conversationId: input.conversationId || null,
        cancellation: { cancelled: false },
        recovery: { adapter: "memory-demo" },
        profile,
        concurrency: {
          maxConcurrentInference: clampInt(input.maxConcurrentInference, 1, 16, defaults.maxConcurrentInference),
        },
        locks: { scenes: [], characters: [] },
        preview: null,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        startedAt: null,
        completedAt: null,
        currentActivity: "Queued",
        // Intentionally present so sanitization can strip them if a caller stores secrets.
        apiKey: input.apiKey,
        systemPrompt: input.systemPrompt,
        reasoning: input.reasoning,
      };
      ensureCreativeState(production);
      if (input.creativeControls || input.preset) {
        production.creativeControls = input.preset
          ? applyCreativePreset(input.preset, input.creativeControls || {})
          : normalizeCreativeControls(input.creativeControls);
      }
      productions.set(productionId, production);
      events.set(productionId, []);
      emit(productionId, { type: "production.created", status: "queued", summary: "Production created" });
      return production;
    },
    async save(production) {
      productions.set(production.productionId, production);
      return production;
    },
    async listEvents(productionId, afterSeq = 0) {
      return (events.get(productionId) || []).filter((event) => event.seq > Number(afterSeq || 0));
    },
    async append(event) {
      return emit(event.productionId, event);
    },
    subscribe(productionId, listener) {
      const set = listeners.get(productionId) || new Set();
      set.add(listener);
      listeners.set(productionId, set);
      return () => set.delete(listener);
    },
    async start(production) {
      const abort = new AbortController();
      runners.set(production.productionId, {
        abort,
        paused: false,
        pausedDepartments: new Set(),
        failTaskId: production.constraints?.failTaskId || null,
        looping: false,
      });
      const state = runners.get(production.productionId);
      state.looping = true;
      queueMicrotask(() => runProduction(production.productionId).finally(() => { state.looping = false; }));
      return production;
    },
    async control(productionId, command) {
      const production = productions.get(productionId);
      if (!production) {
        const err = new Error("production not found");
        err.status = 404;
        throw err;
      }
      const state = runners.get(productionId) || {
        abort: new AbortController(),
        paused: false,
        pausedDepartments: new Set(),
      };
      runners.set(productionId, state);
      const action = command.action;
      if (action === "pause") {
        state.paused = true;
        production.status = "paused";
        production.currentActivity = "Production paused";
        emit(productionId, { type: "production.paused", status: "paused", summary: "Production paused" });
      } else if (action === "resume") {
        state.paused = false;
        production.status = "running";
        production.currentActivity = "Production resumed";
        emit(productionId, { type: "production.resumed", status: "running", summary: "Production resumed" });
        if (!state.looping) {
          state.looping = true;
          queueMicrotask(() => runProduction(productionId).finally(() => { state.looping = false; }));
        }
      } else if (action === "cancel") {
        state.abort.abort();
        production.status = "cancelled";
        production.cancellation = { cancelled: true, at: nowIso() };
        for (const task of production.tasks) {
          if (!["completed", "approved"].includes(task.status)) task.status = "cancelled";
        }
        emit(productionId, { type: "production.cancelled", status: "cancelled", summary: "Production cancelled" });
      } else if (action === "pause_department") {
        const department = String(command.department || "");
        if (department) state.pausedDepartments.add(department);
        emit(productionId, { type: "task.waiting", status: "waiting", summary: `Department paused: ${department}` });
      } else if (action === "cancel_task") {
        const task = production.tasks.find((item) => item.taskId === command.taskId);
        if (!task) {
          const err = new Error("task not found");
          err.status = 404;
          throw err;
        }
        task.status = "cancelled";
        emit(productionId, { type: "task.cancelled", taskId: task.taskId, role: task.role, status: "cancelled", summary: `${task.taskId} cancelled` });
      } else if (action === "retry_task") {
        const task = production.tasks.find((item) => item.taskId === command.taskId);
        if (!task) {
          const err = new Error("task not found");
          err.status = 404;
          throw err;
        }
        task.status = "ready";
        production.status = "running";
        emit(productionId, { type: "task.retrying", taskId: task.taskId, role: task.role, status: "ready", summary: `${task.taskId} queued for retry` });
        if (!state.looping) {
          state.looping = true;
          queueMicrotask(() => runProduction(productionId).finally(() => { state.looping = false; }));
        }
      } else if (action === "regenerate_scene") {
        const sceneId = String(command.sceneId || "");
        production.revision += 1;
        for (const task of production.tasks) {
          if (task.sceneId === sceneId) {
            task.status = depsSatisfied(production, task) ? "ready" : "waiting";
            emit(productionId, { type: "task.invalidated", taskId: task.taskId, role: task.role, status: task.status, summary: `${task.taskId} invalidated for regeneration` });
          }
        }
        production.artifacts = production.artifacts.filter((artifact) => artifact.sceneId !== sceneId);
        if (!state.looping) {
          state.looping = true;
          queueMicrotask(() => runProduction(productionId).finally(() => { state.looping = false; }));
        }
      } else if (action === "approve_artifact") {
        const artifact = production.artifacts.find((item) => item.artifactId === command.artifactId);
        if (artifact) {
          artifact.status = "approved";
          production.approvedArtifacts.push(artifact);
        }
      } else if (action === "reject_artifact") {
        const artifact = production.artifacts.find((item) => item.artifactId === command.artifactId);
        if (artifact) {
          artifact.status = "rejected";
          emit(productionId, { type: "artifact.rejected", taskId: artifact.taskId, summary: "Artifact rejected", artifactRefs: [artifact.artifactId] });
        }
      } else if (action === "lock_scene") {
        const sceneId = String(command.sceneId || "");
        if (sceneId && !production.locks.scenes.includes(sceneId)) production.locks.scenes.push(sceneId);
      } else if (action === "lock_character") {
        const characterId = String(command.characterId || "");
        if (characterId && !production.locks.characters.includes(characterId)) production.locks.characters.push(characterId);
      } else if (action === "intervene") {
        const instruction = String(command.instruction || command.message || "").trim();
        if (!instruction) {
          const err = new Error("instruction required");
          err.status = 400;
          throw err;
        }
        production.revision += 1;
        production.brief = `${production.brief}\n\nIntervention: ${instruction}`.trim();
        production.history.push({ at: nowIso(), revision: production.revision, instruction });
        emit(productionId, { type: "plan.revised", status: production.status, summary: "Creative brief revised from human intervention" });
      } else {
        const err = new Error("unknown control action");
        err.status = 400;
        throw err;
      }
      refreshGraph(production);
      production.updatedAt = nowIso();
      return production;
    },
  };

  return adapter;
}

export function createSwarmApiHandler(options = {}) {
  const memory = (!options.store || !options.journal) ? createMemorySwarmAdapter(options.demo || {}) : null;
  const store = wrapStore(options.store || memory);
  const journal = wrapJournal(options.journal || memory);
  const runner = wrapRunner(options.runner || memory);
  const reader = options.reader || null;
  const keepAliveMs = clampInt(options.keepAliveMs, 50, 60000, DEFAULT_KEEPALIVE_MS);

  return async function swarmApiHandler(req, res, pathname, url) {
    const path = pathname || url?.pathname || "";
    if (!path.startsWith("/api/swarm/")) return false;
    const method = (req.method || "GET").toUpperCase();
    const parsed = url instanceof URL ? url : new URL(path, "http://127.0.0.1");

    try {
      if (await handleCreativeRoutes(req, res, path, method, parsed, store, journal)) return true;

      if (path === "/api/swarm/productions" && method === "GET") {
        const productions = (await store.list()).map((item) => (options.reader ? sanitizeView(item) : sanitizeProduction(item)));
        json(res, 200, { productions });
        return true;
      }

      if (path === "/api/swarm/productions" && method === "POST") {
        const body = await readJsonBody(req);
        const brief = String(body.brief || body.creativeBrief || "").trim();
        if (!brief) {
          json(res, 400, { error: "brief required" });
          return true;
        }
        const profile = SWARM_PROFILES.includes(body.profile) ? body.profile : "balanced";
        const created = await store.create({
          ...body,
          brief,
          profile,
        });
        if (runner.start) await runner.start(created, body);
        const id = created.productionId || created.id;
        const snap = await store.view(id) || sanitizeProduction(created);
        json(res, 201, { production: snap, ...(reader ? { live: reader.live(id) } : {}) });
        return true;
      }

      let match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)$/);
      if (match && method === "GET") {
        const production = await store.view(match[1]);
        if (!production) {
          json(res, 404, { error: "production not found" });
          return true;
        }
        json(res, 200, { production });
        return true;
      }

      match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/(live|episode)$/);
      if (match && method === "GET" && reader) {
        if (!(await store.has(match[1]))) {
          json(res, 404, { error: "production not found" });
          return true;
        }
        if (match[2] === "live") {
          json(res, 200, { live: reader.live(match[1]) });
          return true;
        }
        const cut = reader.episode(match[1], parsed.searchParams.get("scene") || null);
        json(res, cut ? 200 : 404, cut || { error: "not_ready" });
        return true;
      }

      match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/events$/);
      if (match && method === "GET") {
        const productionId = match[1];
        if (!(await store.has(productionId))) {
          json(res, 404, { error: "production not found" });
          return true;
        }
        const headerCursor = req.headers["last-event-id"] || req.headers["Last-Event-ID"];
        const queryCursor = parsed.searchParams.get("cursor");
        // A native reconnect repeats the original URL, so the newer of the two wins.
        const cursor = Math.max(Number(queryCursor) || 0, Number(headerCursor) || 0);
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-store",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        });
        const writeEvent = (event) => {
          if (res.writableEnded) return;
          const safe = publicEvent(event);
          res.write(`id: ${safe.seq}\n`);
          res.write(`event: ${safe.type}\n`);
          res.write(`data: ${JSON.stringify(safe)}\n\n`);
        };
        const replay = await journal.list(productionId, cursor);
        for (const event of replay) writeEvent(event);
        const unsubscribe = journal.subscribe(productionId, (event) => {
          if (Number(event.seq) > cursor) writeEvent(event);
        });
        const ping = setInterval(() => {
          if (!res.writableEnded) res.write(": ping\n\n");
        }, keepAliveMs);
        const close = () => {
          clearInterval(ping);
          unsubscribe();
        };
        req.on("close", close);
        res.on("close", close);
        return true;
      }

      match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/control$/);
      if (match && method === "POST") {
        if (!(await store.has(match[1]))) {
          json(res, 404, { error: "production not found" });
          return true;
        }
        const body = await readJsonBody(req);
        const action = String(body.action || "").trim();
        if (!SWARM_CONTROL_ACTIONS.includes(action)) {
          json(res, 400, { error: "unknown control action", allowed: SWARM_CONTROL_ACTIONS });
          return true;
        }
        let updated = null;
        if (runner.control) {
          updated = await runner.control(match[1], body);
        } else {
          updated = applyLocalControl(await store.get(match[1]), body);
          await store.save(updated);
          await journal.append({
            productionId: match[1],
            type: action === "pause" ? "production.paused"
              : action === "resume" ? "production.resumed"
              : action === "cancel" ? "production.cancelled"
              : "task.progress",
            summary: `Control applied: ${action}`,
            status: updated.status,
          });
        }
        json(res, 200, {
          ...(reader ? { live: reader.live(match[1]), edit: updated?.edit || null } : {}),
          production: await store.view(match[1]) || sanitizeProduction(updated),
        });
        return true;
      }

      match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/report$/);
      if (match && method === "GET") {
        const production = await store.get(match[1]);
        if (!production) {
          json(res, 404, { error: "production not found" });
          return true;
        }
        const events = await journal.list(match[1], 0);
        const report = buildReport(production, events);
        const download = parsed.searchParams.get("download") === "1";
        const payload = JSON.stringify(report, null, 2);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...(download ? { "Content-Disposition": `attachment; filename="${match[1]}-report.json"` } : {}),
        });
        res.end(payload);
        return true;
      }

      json(res, 404, { error: "not found" });
      return true;
    } catch (err) {
      if (!res.headersSent) json(res, err.status || 500, { error: err.message || "swarm api error" });
      return true;
    }
  };
}

async function loadProductionOr404(store, id, res) {
  const production = await store.get(id);
  if (!production) {
    json(res, 404, { error: "production not found" });
    return null;
  }
  return ensureCreativeState(production);
}

async function persistCreative(store, journal, production, event) {
  production.observatory = buildObservatoryProgress(production);
  production.updatedAt = nowIso();
  production.voiceEnabled = false;
  await store.save(production);
  if (event) {
    await journal.append({
      productionId: production.productionId,
      ...event,
      metrics: {
        ...(event.metrics || {}),
        observatory: {
          ...(event.metrics?.observatory || {}),
          activeWriter: production.observatory.activeWriter,
          activeScene: production.observatory.activeScene,
          visionStatus: production.observatory.visionStatus,
          usage: production.observatory.usage,
          unresolvedProblems: production.observatory.unresolvedProblems,
        },
      },
    });
  }
  return production;
}

async function handleCreativeRoutes(req, res, path, method, parsed, store, journal) {
  if (path === "/api/swarm/creative-presets" && method === "GET") {
    json(res, 200, { presets: listCreativePresets(), voiceEnabled: false });
    return true;
  }
  if (path === "/api/swarm/creative-controls" && method === "GET") {
    json(res, 200, {
      controls: normalizeCreativeControls({ preset: parsed.searchParams.get("preset") || "balanced_production" }),
      presets: listCreativePresets(),
      voiceEnabled: false,
    });
    return true;
  }
  if (path === "/api/swarm/creative-operations/parse" && method === "POST") {
    const body = await readJsonBody(req);
    const operation = parseCreativeOperation(body.text || body.instruction || body.message || "", body);
    json(res, 200, { operation: sanitizePublic(operation) });
    return true;
  }

  let match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/creative-controls$/);
  if (match && (method === "GET" || method === "PUT" || method === "PATCH" || method === "POST")) {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    if (method === "GET") {
      json(res, 200, {
        productionId: production.productionId,
        controls: normalizeCreativeControls(production.creativeControls || {}),
        visionMode: production.creativeControls?.visionMode,
        roleRouting: production.creativeControls?.roleRouting,
        voiceEnabled: false,
      });
      return true;
    }
    const body = await readJsonBody(req);
    if (body.preset) production.creativeControls = applyCreativePreset(body.preset, body.controls || body);
    else if (body.visionMode || body.roleRouting) {
      production.creativeControls = applyVisionRouting(
        { ...(production.creativeControls || {}), ...(body.controls || body) },
        body,
      );
    } else {
      production.creativeControls = normalizeCreativeControls({
        ...(production.creativeControls || {}),
        ...(body.controls || body),
      });
    }
    await persistCreative(store, journal, production, {
      type: "plan.revised",
      summary: body.preset ? `Applied creative preset ${body.preset}` : "Creative controls updated",
      status: production.status,
    });
    json(res, 200, {
      production: sanitizeProduction(production),
      controls: production.creativeControls,
      voiceEnabled: false,
    });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/vision-routing$/);
  if (match && (method === "GET" || method === "PUT" || method === "PATCH" || method === "POST")) {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    if (method === "GET") {
      json(res, 200, {
        visionMode: production.creativeControls.visionMode,
        roleRouting: production.creativeControls.roleRouting,
        voiceEnabled: false,
      });
      return true;
    }
    const body = await readJsonBody(req);
    production.creativeControls = applyVisionRouting(production.creativeControls, body);
    await persistCreative(store, journal, production, {
      type: "plan.revised",
      summary: `Vision routing set to ${production.creativeControls.visionMode}`,
    });
    json(res, 200, {
      visionMode: production.creativeControls.visionMode,
      roleRouting: production.creativeControls.roleRouting,
      controls: production.creativeControls,
      voiceEnabled: false,
    });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/inspect(?:\/([A-Za-z0-9_-]+))?$/);
  if (match && method === "GET") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    const resource = match[2] || parsed.searchParams.get("resource") || "workspace";
    const payload = inspectCreativeResource(production.creative, resource, {
      turnId: parsed.searchParams.get("turnId"),
    });
    json(res, 200, {
      productionId: production.productionId,
      resource,
      data: payload,
      revision: production.creative.revision,
      voiceEnabled: false,
    });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/edit\/([A-Za-z0-9_-]+)$/);
  if (match && (method === "POST" || method === "PATCH" || method === "PUT")) {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    const body = await readJsonBody(req);
    production.creative = editCreativeResource(production.creative, match[2], body);
    production.revision = (production.revision || 1) + 1;
    await persistCreative(store, journal, production, {
      type: "plan.revised",
      summary: `Edited ${match[2]}`,
      metrics: { observatory: { screenplayDiff: { revision: production.creative.revision, summary: `Edited ${match[2]}` } } },
    });
    json(res, 200, {
      production: sanitizeProduction(production),
      resource: match[2],
      data: inspectCreativeResource(production.creative, match[2], body),
      voiceEnabled: false,
    });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/turns\/([A-Za-z0-9_-]+)\/protect$/);
  if (match && method === "POST") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    const body = await readJsonBody(req);
    production.creative = editCreativeResource(production.creative, "turns", {
      turnId: match[2],
      protected: body.protected !== false,
    });
    await persistCreative(store, journal, production, {
      type: "plan.revised",
      summary: `${body.protected === false ? "Unlocked" : "Protected"} dialogue turn ${match[2]}`,
    });
    json(res, 200, { production: sanitizeProduction(production), voiceEnabled: false });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/blocking\/([A-Za-z0-9_-]+)\/lock$/);
  if (match && method === "POST") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    const body = await readJsonBody(req);
    production.creative = editCreativeResource(production.creative, "blocking", {
      sceneId: match[2],
      locked: body.locked !== false,
    });
    await persistCreative(store, journal, production, {
      type: "plan.revised",
      summary: `${body.locked === false ? "Unlocked" : "Locked"} blocking for ${match[2]}`,
    });
    json(res, 200, { production: sanitizeProduction(production), voiceEnabled: false });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/corrections\/([A-Za-z0-9_-]+)\/(accept|reject)$/);
  if (match && method === "POST") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    production.creative = editCreativeResource(production.creative, "corrections", {
      correctionId: match[2],
      decision: match[3],
    });
    const correction = (production.creative.corrections || []).find((item) => item.correctionId === match[2]);
    await persistCreative(store, journal, production, {
      type: match[3] === "accept" ? "repair.completed" : "artifact.rejected",
      summary: `${match[3] === "accept" ? "Accepted" : "Rejected"} visual correction ${match[2]}`,
      metrics: {
        observatory: {
          repairDecision: match[3],
          beforeThumbnailUrl: correction?.beforeThumbnailUrl || null,
          afterThumbnailUrl: correction?.afterThumbnailUrl || null,
          previewThumbnailUrl: correction?.afterThumbnailUrl || correction?.beforeThumbnailUrl || null,
        },
      },
    });
    json(res, 200, { production: sanitizeProduction(production), correction, voiceEnabled: false });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/creative-operations$/);
  if (match && method === "POST") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    const body = await readJsonBody(req);
    if (body.undo === true) {
      production.creative = undoCreativeOperation(production.creative);
      production.revision = (production.revision || 1) + 1;
      await persistCreative(store, journal, production, {
        type: "plan.revised",
        summary: "Undid last creative operation",
      });
      json(res, 200, { production: sanitizeProduction(production), undone: true, voiceEnabled: false });
      return true;
    }
    const operation = body.operation?.type
      ? body.operation
      : parseCreativeOperation(body.text || body.instruction || body.message || "", body);
    if (operation.type === "unparsed") {
      json(res, 400, { error: "could not parse creative operation", operation });
      return true;
    }
    const applied = applyCreativeOperation(production.creative, operation);
    production.creative = applied.workspace;
    production.revision = (production.revision || 1) + 1;
    await persistCreative(store, journal, production, {
      type: operation.type === "inspect_vision_finding" ? "review.finding" : "plan.revised",
      summary: applied.summary,
      metrics: {
        observatory: {
          screenplayDiff: { revision: production.creative.revision, summary: applied.summary },
          reviewFinding: production.creative.lastInspection || null,
        },
      },
    });
    json(res, 200, {
      production: sanitizeProduction(production),
      operation: applied.operation,
      summary: applied.summary,
      undoable: true,
      voiceEnabled: false,
    });
    return true;
  }

  match = path.match(/^\/api\/swarm\/productions\/([A-Za-z0-9_-]+)\/observatory$/);
  if (match && method === "GET") {
    const production = await loadProductionOr404(store, match[1], res);
    if (!production) return true;
    json(res, 200, {
      productionId: production.productionId,
      observatory: buildObservatoryProgress(production),
      voiceEnabled: false,
    });
    return true;
  }

  return false;
}

function applyLocalControl(production, command) {
  const next = { ...production, updatedAt: nowIso() };
  if (command.action === "pause") next.status = "paused";
  if (command.action === "resume") next.status = "running";
  if (command.action === "cancel") {
    next.status = "cancelled";
    next.cancellation = { cancelled: true, at: nowIso() };
  }
  if (command.action === "lock_scene") {
    next.locks = next.locks || { scenes: [], characters: [] };
    if (command.sceneId && !next.locks.scenes.includes(command.sceneId)) next.locks.scenes.push(command.sceneId);
  }
  if (command.action === "lock_character") {
    next.locks = next.locks || { scenes: [], characters: [] };
    if (command.characterId && !next.locks.characters.includes(command.characterId)) next.locks.characters.push(command.characterId);
  }
  if (command.action === "intervene" && command.instruction) {
    next.revision = (next.revision || 1) + 1;
    next.brief = `${next.brief || ""}\n\nIntervention: ${command.instruction}`.trim();
  }
  return next;
}

export default createSwarmApiHandler;
