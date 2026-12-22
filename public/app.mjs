import { loadCatalog } from "./core/assets.mjs";
import { renderFrame, preloadProject, resetRenderer, drawEditorOverlay } from "./core/render.mjs";
import { evaluate, projectDuration } from "./core/evaluate.mjs";
import { loadClientPlugins } from "./core/plugin-host.mjs";
import { createHistory } from "/lib/reducer.mjs";
import { repairProject } from "/lib/schema.mjs";
import { bindAuthoring } from "./core/authoring.mjs";
import { renderTimeline as renderMultiTrackTimeline, PPS } from "./core/timeline.mjs";

const $ = (id) => document.getElementById(id);
const api = async (url, opts = {}) => {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ("HTTP " + r.status));
  return j;
};

const state = {
  catalog: null,
  registry: null,
  history: null,
  project: null,
  projectId: "demo_coffee",
  session: null,
  time: 0,
  playing: false,
  lastTs: 0,
  selectedBeat: null,
  selectedActor: null,
  selectedAction: null,
  selectedScene: null,
  inspectorFocus: null,
  pickDestination: false,
  snapGuides: null,
  inlineEdit: null,
  lastFrame: null,
  overlayBox: null,
  busy: false,
  abort: null,
  transport: null,
  peer: {
    id: localStorage.getItem("shorts.peer") || Math.random().toString(36).slice(2, 10),
    name: localStorage.getItem("shorts.name") || "Guest",
    color: localStorage.getItem("shorts.color") || "#f0b429",
  },
  comments: [],
  files: [],
  contents: {},
  saved: {},
  currentFile: "SYSTEM.md",
  providers: [],
  castGroup: "",
  propKind: "props",
};
localStorage.setItem("shorts.peer", state.peer.id);

const studio = {
  $, state, api,
  toast, showError, applyLocal, draw, refresh, resizeStage, loadProjectId, createProject, quickPrompt, showTab,
  refreshInspector: () => { renderInspector(); studio.renderActorInspector?.(); },
};

function toast(msg, ms = 1800) {
  const t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.add("hidden"), ms);
}
function showError(msg) {
  const e = $("errorBar");
  if (!msg) return e.classList.add("hidden");
  e.textContent = msg; e.classList.remove("hidden");
}

function resizeStage() {
  if (!state.project) return;
  const canvas = $("stage");
  canvas.width = state.project.stage.width;
  canvas.height = state.project.stage.height;
}

function refresh() {
  renderTimeline();
  renderInspector();
  renderCast();
  studio.renderAuthoring?.();
  draw();
}

function setProject(project, { resetHistory = true, syncHistory = true } = {}) {
  const repaired = repairProject(project).project;
  state.project = repaired;
  if (resetHistory || !state.history) state.history = createHistory(repaired);
  else if (syncHistory) state.history.replace(repaired);
  if (!state.selectedScene || !repaired.scenes.some((s) => s.id === state.selectedScene)) {
    state.selectedScene = repaired.scenes[0]?.id || null;
  }
  resizeStage();
  resetRenderer();
  $("stageStatus").textContent = "Loading assets…";
  $("stageStatus").classList.remove("hidden");
  return preloadProject(repaired, state.catalog).then(() => {
    $("stageStatus").classList.add("hidden");
    refresh();
  }).catch((e) => {
    $("stageStatus").textContent = "Asset load issue: " + e.message;
  });
}

async function draw() {
  if (!state.project) return;
  const ctx = $("stage").getContext("2d");
  try {
    state.lastFrame = await renderFrame(ctx, state.project, state.time, state.catalog, { safeArea: $("safeArea").checked });
    if (!state.playing && (state.selectedActor || state.snapGuides || state.pickDestination)) {
      state.overlayBox = drawEditorOverlay(ctx, state.lastFrame, state.selectedActor, studio.overlayExtras?.() || {});
    } else state.overlayBox = null;
  } catch (e) {
    console.error(e);
    showError(String(e.message || e));
  }
  const total = projectDuration(state.project) || 1;
  $("scrub").value = String(Math.round((state.time / total) * 1000));
  $("timeLabel").textContent = state.time.toFixed(2) + "s / " + total.toFixed(2) + "s";
  const ph = $("tlPlayhead");
  if (ph) ph.style.left = 140 + state.time * PPS + "px";
}

function tick(ts) {
  if (!state.lastTs) state.lastTs = ts;
  const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
  state.lastTs = ts;
  if (state.playing && state.project) {
    state.time += dt;
    const total = projectDuration(state.project);
    if (state.time >= total) { state.time = total; state.playing = false; $("playBtn").textContent = "Play"; }
    draw();
    if (state.transport) state.transport.send({ type: "playhead", time: state.time, playing: state.playing, director: true });
  }
  requestAnimationFrame(tick);
}

function renderTimeline() {
  renderMultiTrackTimeline(studio);
}

function renderInspector() {
  const box = $("inspector");
  if (!box) return;
  if (!state.project || !state.selectedBeat) { box.textContent = "Select a beat or actor."; return; }
  let beat = null;
  for (const s of state.project.scenes) beat = beat || s.beats.find((b) => b.id === state.selectedBeat);
  if (!beat) { box.textContent = "Beat not found."; return; }
  box.innerHTML = "<div class='muted small'>Beat " + (beat.name || beat.id) + " · " + (beat.actions || []).length + " clips</div>";
}

function renderCast() {
  const box = $("castList");
  if (!box) return;
  box.innerHTML = "<div class='muted small'>On stage</div>";
  for (const [id, c] of Object.entries(state.project?.cast || {})) {
    const d = document.createElement("div");
    d.className = "asset";
    d.style.marginBottom = "8px";
    d.innerHTML = "<div class='cap'><b>" + (c.label || id) + "</b> · " + (c.base || c.slug || "") + "</div>";
    box.appendChild(d);
  }
}

let applyChain = Promise.resolve();
function enqueueApply(fn) {
  const run = applyChain.then(fn, fn);
  applyChain = run.catch(() => {});
  return run;
}

async function applyLocal(ops) {
  return enqueueApply(async () => {
    const result = state.history.apply(ops, { author: state.peer.name, label: ops.map((o) => o.op).join(", ") });
    if (!result.ok) { showError(result.error); return; }
    state.project = state.history.project;
    const saved = await api("/api/projects/" + state.projectId + "/ops", { method: "POST", body: { ops, author: state.peer.name } }).catch((e) => {
      showError(String(e.message || e));
      return null;
    });
    if (saved?.project) state.project = saved.project;
    if (ops.some((o) => o.op === "set_stage" || o.op === "add_cast" || o.op === "update_cast" || o.op === "attach_prop" || o.op === "equip_clothing")) {
      await preloadProject(state.project, state.catalog).catch(() => {});
      resetRenderer();
      await preloadProject(state.project, state.catalog).catch(() => {});
    }
    refresh();
  });
}

async function loadProjectId(id) {
  state.projectId = id;
  const project = await api("/api/projects/" + id);
  state.selectedScene = project.scenes?.[0]?.id || null;
  state.selectedBeat = project.scenes?.[0]?.beats?.[0]?.id || null;
  state.selectedActor = null;
  await setProject(project);
  state.time = 0;
  connectRoom();
  if (state.session) await api("/api/sessions/" + state.session.id, { method: "PATCH", body: { projectId: id } });
  renderCast();
  loadHistory();
}

async function createProject(template) {
  const project = await api("/api/projects", { method: "POST", body: { template, title: undefined } });
  $("demoPick").value = "demo_coffee";
  await loadProjectId(project.id);
  toast("Created " + (project.title || "new short"));
}

function connectRoom() {
  state.transport?.close();
  const tr = state.registry?.registries.transports.get("ws-relay");
  if (!tr) return;
  state.transport = tr.connect({ id: state.projectId, peer: state.peer }, {
    onMessage(msg) {
      if (msg.type === "welcome") {
        state.comments = msg.comments || [];
        renderComments();
        renderPresence(msg.presence || []);
      } else if (msg.type === "presence") renderPresence(msg.presence || []);
      else if (msg.type === "ops" && msg.project && msg.peerId !== state.peer.id) {
        if ((msg.project.meta?.revision || 0) <= (state.project?.meta?.revision || 0)) return;
        setProject(msg.project);
        toast((msg.author || "Someone") + " edited the stage");
      } else if (msg.type === "comment") { state.comments.push(msg.comment); renderComments(); }
      else if (msg.type === "comments") { state.comments = msg.comments; renderComments(); }
      else if (msg.type === "playhead" && $("followDirector").checked) {
        state.time = msg.playhead.time || 0;
        state.playing = !!msg.playhead.playing;
        draw();
      } else if (msg.type === "chat" && msg.message) {
        appendChat({ role: "assistant", content: msg.message.author + ": " + msg.message.text });
      }
    },
  });
}

function renderPresence(list) {
  const box = $("presence");
  box.innerHTML = "";
  for (const p of list) {
    const a = document.createElement("div");
    a.className = "avatar";
    a.style.background = p.color || "#f0b429";
    a.title = p.name;
    a.textContent = (p.name || "?").slice(0, 1).toUpperCase();
    box.appendChild(a);
  }
}

function renderComments() {
  const box = $("commentList");
  box.innerHTML = "";
  for (const c of state.comments) {
    const d = document.createElement("div");
    d.className = "muted";
    d.style.marginBottom = "8px";
    d.textContent = (c.resolved ? "✓ " : "") + c.author + " @ " + (c.beatId || "?") + ": " + c.text;
    box.appendChild(d);
  }
}

async function loadHistory() {
  const h = await api("/api/projects/" + state.projectId + "/history").catch(() => ({ log: [] }));
  $("historyList").innerHTML = (h.log || []).slice().reverse().map((e) => "<div>" + e.at + " · " + e.author + " · " + (e.ops || []).map((o) => o.op).join(", ") + "</div>").join("") || "No history yet.";
}

function appendChat(m, streaming) {
  const box = $("messages");
  if (box.querySelector(".empty")) box.innerHTML = "";
  const d = document.createElement("div");
  d.className = "msg " + m.role;
  const b = document.createElement("div");
  b.className = "bubble";
  b.textContent = m.content;
  d.appendChild(b);
  if (m.stage?.applied) {
    const row = document.createElement("div");
    row.className = "chipRow";
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.textContent = "Applied " + m.stage.applied + " stage edits";
    const undo = document.createElement("button");
    undo.className = "chipBtn";
    undo.textContent = "Undo";
    undo.onclick = () => $("undoBtn").click();
    row.append(chip, undo);
    d.appendChild(row);
  }
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
  return b;
}

function selectedModelReady() {
  const id = $("model").value;
  const models = state.models || [];
  const model = models.find((m) => m.id === id);
  if (!model) return { ok: false, error: "Pick a model first." };
  if (model.configured) return { ok: true };
  const provider = (state.providers || []).find((p) => p.id === model.provider);
  return { ok: false, error: "No API key configured for " + (provider?.name || model.provider) + ". Add a key in Settings, or choose a ready provider." };
}

async function sendChat(payload) {
  if (state.busy || !state.session) return;
  const ready = selectedModelReady();
  if (!ready.ok) { showError(ready.error); return; }
  state.busy = true; showError("");
  $("stop").classList.remove("hidden");
  state.abort = new AbortController();
  let text = "";
  const bubble = appendChat({ role: "assistant", content: "" }, true);
  try {
    const context = studio.liveContext ? studio.liveContext() : { selectedIds: [state.selectedBeat, state.selectedActor].filter(Boolean), playheadBeat: state.selectedBeat, playheadTime: state.time };
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: state.session.id, model: $("model").value, temperature: Number($("temp").value), projectId: state.projectId, context, ...payload }),
      signal: state.abort.signal,
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || "HTTP " + r.status); }
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    const handleEvent = (block) => {
      let ev = "message", data = "";
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) ev = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) return;
      const j = JSON.parse(data);
      if (ev === "delta") { text += j.text; bubble.textContent = text; }
      else if (ev === "stage") {
        setProject(j.project, { resetHistory: false });
        toast("Director applied " + (j.applied?.length || 0) + " edits");
      }
      else if (ev === "stage_error") showError((j.errors || []).join("\n"));
      else if (ev === "tool_result") toast("Asset search returned");
      else if (ev === "memory") toast("Memory updated");
      else if (ev === "error") showError(j.error);
    };
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf("\n\n")) >= 0) { handleEvent(buf.slice(0, idx)); buf = buf.slice(idx + 2); }
    }
  } catch (e) {
    if (e.name !== "AbortError") showError(String(e.message || e));
  }
  state.busy = false;
  $("stop").classList.add("hidden");
  try { state.session = await api("/api/sessions/" + state.session.id); } catch {}
  $("messages").innerHTML = "";
  for (const m of state.session.messages) appendChat(m);
}

function quickPrompt(text) {
  $("input").value = text;
  appendChat({ role: "user", content: text });
  $("input").value = "";
  sendChat({ message: text });
}

function showTab(tab) {
  for (const b of $("rightTabs").children) b.classList.toggle("active", b.dataset.tab === tab);
  for (const p of document.querySelectorAll(".tabpane")) p.classList.add("hidden");
  $("tab-" + tab).classList.remove("hidden");
}

async function loadModels() {
  const data = await api("/api/models");
  const models = data.models || [];
  const providers = data.providers || [];
  state.providers = providers;
  state.models = models;
  const ready = new Map(providers.map((p) => [p.id, p]));
  const sel = $("model");
  const previous = sel.value;
  sel.innerHTML = "";
  const groups = {};
  for (const m of models) (groups[m.group] ||= []).push(m);
  for (const [g, ms] of Object.entries(groups)) {
    const og = document.createElement("optgroup");
    const provider = ready.get(ms[0].provider);
    og.label = g + (provider?.configured ? " · ready" : " · no key");
    for (const m of ms) {
      const o = document.createElement("option");
      o.value = m.id;
      o.textContent = m.name + (m.temp ? "" : " (temp n/a)") + (m.configured ? "" : " · no key");
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  if (previous) sel.value = previous;
  return data;
}

function renderProviderStatus(settings) {
  const box = $("providerStatus");
  box.innerHTML = "";
  const keySel = $("providerKeyId");
  keySel.innerHTML = "";
  for (const p of settings.providers || []) {
    const row = document.createElement("div");
    row.className = "providerRow";
    const status = p.configured ? ("ready" + (p.hint ? " · " + p.hint : "")) : (p.keyRequired ? "no key" : "not configured");
    const left = document.createElement("span");
    left.textContent = p.name;
    const right = document.createElement("span");
    right.className = p.configured ? "ok" : "no";
    right.textContent = status;
    row.append(left, right);
    box.appendChild(row);
    if (p.keyRequired) {
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.name;
      keySel.appendChild(o);
    }
  }
  const list = $("customEndpointList");
  list.innerHTML = "";
  for (const ep of settings.customEndpoints || []) {
    const card = document.createElement("div");
    card.className = "endpointCard";
    const title = document.createElement("b");
    title.textContent = ep.name;
    const meta = document.createElement("div");
    meta.className = "muted small";
    meta.textContent = ep.baseUrl + " · " + (ep.models || []).join(", ") + (ep.apiKey?.configured ? " · key " + ep.apiKey.hint : "");
    card.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "row";
    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => {
      state.editingEndpoint = ep.id;
      $("epName").value = ep.name || "";
      $("epBase").value = ep.baseUrl || "";
      $("epModels").value = (ep.models || []).join(", ");
      $("epKey").value = "";
      $("epHeaders").value = "";
      $("saveEndpoint").textContent = "Save endpoint";
    };
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = async () => {
      const next = (settings.customEndpoints || []).filter((x) => x.id !== ep.id).map((x) => ({ id: x.id, name: x.name, baseUrl: x.baseUrl, models: x.models }));
      const saved = await api("/api/settings", { method: "PUT", body: { customEndpoints: next } });
      renderProviderStatus(saved);
      await loadModels();
      $("settingsMsg").textContent = "Endpoint removed.";
    };
    actions.append(edit, del);
    card.appendChild(actions);
    list.appendChild(card);
  }
}

async function openSettings() {
  const settings = await api("/api/settings");
  renderProviderStatus(settings);
  $("settingsMsg").textContent = "";
  $("settingsModal").classList.remove("hidden");
}

async function refreshWorkspace() {
  const w = await api("/api/workspace");
  state.files = w.files;
  for (const f of w.files) { state.saved[f] = w.contents[f]; state.contents[f] = w.contents[f]; }
  const tabs = $("fileTabs");
  tabs.innerHTML = "";
  for (const f of w.files) {
    const b = document.createElement("button");
    b.textContent = f.replace(".md", "");
    b.onclick = () => { state.currentFile = f; $("editor").value = state.contents[f]; };
    tabs.appendChild(b);
  }
  $("editor").value = state.contents[state.currentFile] || "";
}

$("playBtn").onclick = () => {
  state.playing = !state.playing;
  $("playBtn").textContent = state.playing ? "Pause" : "Play";
  draw();
};
$("toStart").onclick = () => { state.time = 0; draw(); };
$("scrub").oninput = () => {
  const total = projectDuration(state.project) || 1;
  state.time = (Number($("scrub").value) / 1000) * total;
  draw();
};
async function persistHistory(project) {
  return enqueueApply(async () => {
    const saved = await api("/api/projects/" + state.projectId + "/ops", {
      method: "POST",
      body: { ops: [{ op: "replace_project", project, keepId: true }], author: state.peer.name },
    }).catch((e) => { showError(String(e.message || e)); return null; });
    if (saved?.project) state.project = saved.project;
    await setProject(state.project, { resetHistory: false, syncHistory: false });
  });
}
$("undoBtn").onclick = async () => { state.project = state.history.undo(); await persistHistory(state.project); };
$("redoBtn").onclick = async () => { state.project = state.history.redo(); await persistHistory(state.project); };
$("demoPick").onchange = () => {
  localStorage.setItem("shorts.started", "1");
  $("welcome")?.classList.add("hidden");
  loadProjectId($("demoPick").value);
};
$("composer").onsubmit = (e) => {
  e.preventDefault();
  const v = $("input").value;
  if (!v.trim()) return;
  appendChat({ role: "user", content: v });
  $("input").value = "";
  sendChat({ message: v });
};
$("stop").onclick = () => state.abort?.abort();
$("regen").onclick = () => sendChat({ regenerate: true });
$("rightTabs").onclick = (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  showTab(btn.dataset.tab);
};
$("saveFile").onclick = async () => {
  await api("/api/workspace/" + state.currentFile, { method: "PUT", body: { content: $("editor").value } });
  toast("Saved " + state.currentFile);
};
$("memoryWrite").onchange = async () => { await api("/api/settings", { method: "PUT", body: { memoryWrite: $("memoryWrite").checked } }); };
$("addComment").onclick = () => {
  const text = $("commentText").value.trim();
  if (!text) return;
  state.transport?.send({ type: "comment", text, beatId: state.selectedBeat, sceneId: state.selectedScene || state.project.scenes[0].id });
  $("commentText").value = "";
};
$("shareBtn").onclick = async () => {
  const url = location.origin + "/?room=" + encodeURIComponent(state.projectId);
  await navigator.clipboard?.writeText(url);
  toast("Room URL copied");
};
$("inspectBtn").onclick = async () => {
  const p = state.session ? await api("/api/sessions/" + state.session.id + "/prompt") : await api("/api/prompt/preview");
  $("modalTitle").textContent = "Assembled prompt";
  $("promptView").classList.remove("hidden");
  $("exportBox").classList.add("hidden");
  $("promptView").textContent = p.system || "";
  $("modal").classList.remove("hidden");
};
$("exportBtn").onclick = () => {
  $("modalTitle").textContent = "Export";
  $("promptView").classList.add("hidden");
  $("exportBox").classList.remove("hidden");
  $("modal").classList.remove("hidden");
};
$("exportBox").onclick = async (e) => {
  const id = e.target.dataset.export;
  if (!id) return;
  const exp = state.registry.registries.exporters.get(id);
  if (!exp) return toast("Exporter missing");
  $("exportProgress").textContent = "Exporting…";
  try {
    const result = await exp.export(state.project, { catalog: state.catalog, progress: (p) => { $("exportProgress").textContent = Math.round(p * 100) + "%"; } });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(result.blob);
    a.download = (state.project.title || "short").replace(/\s+/g, "-") + "." + result.ext;
    a.click();
    $("exportProgress").textContent = "Done";
  } catch (err) {
    $("exportProgress").textContent = String(err.message || err);
  }
};
$("closeModal").onclick = () => $("modal").classList.add("hidden");
$("settingsBtn").onclick = () => openSettings();
$("closeSettings").onclick = () => $("settingsModal").classList.add("hidden");
$("saveProviderKey").onclick = async () => {
  const id = $("providerKeyId").value;
  const key = $("providerKeyValue").value.trim();
  if (!id || !key) return toast("Choose a provider and paste a key");
  const saved = await api("/api/settings", { method: "PUT", body: { providerKeys: { [id]: key } } });
  $("providerKeyValue").value = "";
  renderProviderStatus(saved);
  await loadModels();
  $("settingsMsg").textContent = "Saved key for " + id + ".";
};
$("resetEndpoint").onclick = () => {
  state.editingEndpoint = "";
  $("epName").value = "";
  $("epBase").value = "";
  $("epModels").value = "";
  $("epKey").value = "";
  $("epHeaders").value = "";
  $("saveEndpoint").textContent = "Add endpoint";
};
$("saveEndpoint").onclick = async () => {
  const settings = await api("/api/settings");
  let headers = {};
  const rawHeaders = $("epHeaders").value.trim();
  if (rawHeaders) {
    try { headers = JSON.parse(rawHeaders); }
    catch { return toast("Headers must be JSON"); }
  }
  const models = $("epModels").value.split(",").map((s) => s.trim()).filter(Boolean);
  const endpoint = {
    id: state.editingEndpoint || ("ep_" + Math.random().toString(36).slice(2, 8)),
    name: $("epName").value.trim() || "Custom endpoint",
    baseUrl: $("epBase").value.trim(),
    models,
    headers,
  };
  const key = $("epKey").value.trim();
  if (key) endpoint.apiKey = key;
  if (!endpoint.baseUrl || !models.length) return toast("Base URL and at least one model ID are required");
  const rest = (settings.customEndpoints || []).filter((x) => x.id !== endpoint.id).map((x) => ({ id: x.id, name: x.name, baseUrl: x.baseUrl, models: x.models }));
  const saved = await api("/api/settings", { method: "PUT", body: { customEndpoints: [...rest, endpoint] } });
  $("resetEndpoint").click();
  renderProviderStatus(saved);
  await loadModels();
  $("settingsMsg").textContent = "Endpoint saved.";
};
$("temp").oninput = () => { $("tempVal").textContent = Number($("temp").value).toFixed(2); };
$("temp").onchange = async () => { await api("/api/settings", { method: "PUT", body: { temperature: Number($("temp").value) } }); };
$("model").onchange = async () => { await api("/api/settings", { method: "PUT", body: { model: $("model").value } }); };
window.addEventListener("keydown", (e) => {
  if (e.target.matches("textarea, input, select")) return;
  if (e.code === "Space") { e.preventDefault(); $("playBtn").click(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.shiftKey) { e.preventDefault(); $("redoBtn").click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); $("undoBtn").click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); $("redoBtn").click(); return; }
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); studio.deleteSelected?.(); }
  const step = e.shiftKey ? 10 : 1;
  if (e.key === "ArrowLeft") { e.preventDefault(); studio.nudgeSelected?.(-step, 0); }
  if (e.key === "ArrowRight") { e.preventDefault(); studio.nudgeSelected?.(step, 0); }
  if (e.key === "ArrowUp") { e.preventDefault(); studio.nudgeSelected?.(0, -step); }
  if (e.key === "ArrowDown") { e.preventDefault(); studio.nudgeSelected?.(0, step); }
});

(async function init() {
  try {
    const params = new URLSearchParams(location.search);
    if (params.get("room")) state.projectId = params.get("room");
    state.registry = await loadClientPlugins();
    state.catalog = await loadCatalog();
    bindAuthoring(studio);
    await loadModels();
    const settings = await api("/api/settings");
    $("model").value = settings.model;
    $("temp").value = settings.temperature;
    $("tempVal").textContent = Number(settings.temperature).toFixed(2);
    $("memoryWrite").checked = !!settings.memoryWrite;
    const health = await api("/api/health");
    const ready = (health.providers || []).filter((p) => p.configured).map((p) => p.name);
    $("keyHint").textContent = ready.length ? "· " + ready.join(", ") + " ready" : "· no provider key (demos still play)";
    const sessions = await api("/api/sessions");
    state.session = sessions[0] ? await api("/api/sessions/" + sessions[0].id) : await api("/api/sessions", { method: "POST", body: { projectId: state.projectId } });
    $("messages").innerHTML = "<div class='empty muted'>Ask the director to rewrite a beat, search assets, or stage a new short. Built-in demos play without an API key.</div>";
    if (state.session.messages?.length) {
      $("messages").innerHTML = "";
      for (const m of state.session.messages) appendChat(m);
    }
    $("demoPick").value = state.projectId.startsWith("demo_") ? state.projectId : "demo_coffee";
    await loadProjectId(state.projectId);
    await refreshWorkspace();
    requestAnimationFrame(tick);
  } catch (e) {
    showError("Failed to load: " + e.message);
    $("stageStatus").textContent = e.message;
    console.error(e);
  }
})();
