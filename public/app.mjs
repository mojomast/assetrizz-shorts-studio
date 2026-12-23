import { loadCatalog } from "./core/assets.mjs";
import { renderFrame, preloadProject, resetRenderer, drawEditorOverlay } from "./core/render.mjs";
import { evaluate, projectDuration } from "./core/evaluate.mjs";
import { loadClientPlugins } from "./core/plugin-host.mjs";
import { createHistory, applyOps } from "/lib/reducer.mjs";
import { repairProject } from "/lib/schema.mjs";
import { bindAuthoring } from "./core/authoring.mjs";
import { renderTimeline as renderMultiTrackTimeline, PPS } from "./core/timeline.mjs";
import { mountAssetBrowser } from "./asset-browser.mjs";

const $ = (id) => document.getElementById(id);
const api = async (url, opts = {}) => {
  const r = await fetch(url, { headers: { "Content-Type": "application/json" }, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const error = new Error(j.error || ("HTTP " + r.status));
    error.status = r.status;
    error.code = j.code;
    error.data = j;
    throw error;
  }
  return j;
};

const state = {
  catalog: null,
  registry: null,
  history: null,
  project: null,
  projectId: "demo_coffee",
  projects: [],
  lastRightTab: "cast",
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
  showDialog, hideDialog, refreshProjectList, revealInspector,
  refreshInspector: () => { renderInspector(); studio.renderActorInspector?.(); },
};

function showDialog(id) {
  const el = typeof id === "string" ? $(id) : id;
  if (!el) return;
  el.classList.remove("hidden");
  if (typeof el.showModal === "function") {
    if (!el.open) el.showModal();
  } else {
    el.setAttribute("open", "");
  }
}

function hideDialog(id) {
  const el = typeof id === "string" ? $(id) : id;
  if (!el) return;
  if (typeof el.close === "function" && el.open) {
    try { el.close(); } catch {}
  }
  el.removeAttribute("open");
  el.classList.add("hidden");
}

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

function syncProjectChrome() {
  if (!state.project) return;
  const titleEl = $("projectTitle");
  if (titleEl && document.activeElement !== titleEl) titleEl.value = state.project.title || "";
  const pick = $("projectPick");
  if (pick && [...pick.options].some((o) => o.value === state.projectId)) pick.value = state.projectId;
  const demo = $("demoPick");
  if (demo) demo.value = state.projectId.startsWith("demo_") && [...demo.options].some((o) => o.value === state.projectId) ? state.projectId : "";
  document.title = (state.project.title || "Studio") + " · AssetRizz Studio";
}

function syncProjectUrl(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set("room", id);
  else url.searchParams.delete("room");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
}

async function refreshProjectList() {
  const raw = await api("/api/projects");
  const projects = Array.isArray(raw) ? raw : (raw.projects || []);
  projects.sort((a, b) => (a.id.startsWith("demo_") ? 0 : 1) - (b.id.startsWith("demo_") ? 0 : 1)
    || String(a.title || "").localeCompare(String(b.title || "")) || String(a.id).localeCompare(String(b.id)));
  state.projects = projects;
  const sel = $("projectPick");
  if (!sel) return projects;
  sel.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.textContent = "Choose a saved project…";
  sel.appendChild(placeholder);
  for (const p of projects) {
    const o = document.createElement("option");
    o.value = p.id;
    o.textContent = (p.title || "Untitled") + " · " + p.id;
    sel.appendChild(o);
  }
  if (state.projectId && projects.some((p) => p.id === state.projectId)) sel.value = state.projectId;
  else sel.value = "";
  return projects;
}

function refresh() {
  renderTimeline();
  renderInspector();
  renderCast();
  syncProjectChrome();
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
  if (!state.selectedBeat || !repaired.scenes.some((s) => s.beats.some((b) => b.id === state.selectedBeat))) {
    state.selectedBeat = repaired.scenes.find((s) => s.id === state.selectedScene)?.beats?.[0]?.id || repaired.scenes[0]?.beats?.[0]?.id || null;
  }
  resizeStage();
  resetRenderer();
  // Reflect the freshly loaded document immediately so inspectors never show the previous project.
  renderTimeline();
  renderInspector();
  syncProjectChrome();
  studio.renderActorInspector?.();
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
  if (ph) {
    const metrics = state.timelineMetrics || { pps: PPS, labelW: 140 };
    ph.style.left = metrics.labelW + state.time * metrics.pps + "px";
  }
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
  const id = state.projectId;
  return enqueueApply(async () => {
    if (id !== state.projectId) return;
    const saved = await commitEdit(id, { ops });
    if (!saved) return;
    state.project = saved;
    state.history.replace(saved);
    if (ops.some((o) => o.op === "set_stage" || o.op === "add_cast" || o.op === "update_cast" || o.op === "attach_prop" || o.op === "equip_clothing" || o.op === "set_background" || o.op === "add_sprite")) {
      await preloadProject(state.project, state.catalog).catch(() => {});
      resetRenderer();
      await preloadProject(state.project, state.catalog).catch(() => {});
    }
    refresh();
    if (ops.some((o) => o.op === "set_title")) await refreshProjectList().catch(() => {});
  });
}

async function loadProjectId(id) {
  let project;
  try {
    project = await api("/api/projects/" + encodeURIComponent(id));
  } catch (e) {
    if (id !== "demo_coffee") {
      toast("Project “" + id + "” was not found — opened the demo", 2600);
      return loadProjectId("demo_coffee");
    }
    throw e;
  }
  state.projectId = project.id || id;
  syncProjectUrl(state.projectId);
  state.selectedScene = project.scenes?.[0]?.id || null;
  state.selectedBeat = project.scenes?.[0]?.beats?.[0]?.id || null;
  state.selectedActor = null;
  state.selectedAction = null;
  state.inspectorFocus = null;
  state.pickDestination = false;
  state.time = 0;
  state.playing = false;
  $("playBtn").textContent = "Play";
  await setProject(project);
  await refreshProjectList().catch(() => {});
  syncProjectChrome();
  connectRoom();
  if (state.session) {
    try {
      const patched = await api("/api/sessions/" + state.session.id, { method: "PATCH", body: { projectId: state.projectId } });
      if (patched?.id) state.session = { ...state.session, ...patched };
    } catch {}
  }
  renderCast();
  loadHistory();
}

async function createProject(template) {
  const project = await api("/api/projects", { method: "POST", body: { template, title: undefined } });
  await refreshProjectList().catch(() => {});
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
    a.setAttribute("role", "img");
    a.setAttribute("aria-label", p.name || "Guest");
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

function renderChat() {
  $("messages").innerHTML = "<div class='empty muted'>Ask the director to rewrite a beat, search assets, or stage a new short. Built-in demos play without an API key.</div>";
  for (const m of state.session.messages) appendChat(m);
}

function setChatBusy(busy) {
  state.busy = busy;
  $("clearChat").disabled = busy;
  $("regen").disabled = busy;
  $("composer").querySelector("button[type=submit]").disabled = busy;
}

async function clearChat() {
  if (state.busy || !state.session) return;
  if (!confirm("Clear this Director chat and draft? Your project will stay as it is. This cannot be undone.")) return;
  setChatBusy(true);
  $("input").disabled = true;
  try {
    state.session = await api("/api/sessions/" + state.session.id + "/truncate", { method: "POST", body: { keep: 0, expectedUpdated: state.session.updated } });
    $("input").value = "";
    showError("");
    renderChat();
  } catch (e) {
    showError(String(e.message || e));
  } finally {
    setChatBusy(false);
    $("input").disabled = false;
    $("input").focus();
  }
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
  setChatBusy(true); showError("");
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
  $("stop").classList.add("hidden");
  try { state.session = await api("/api/sessions/" + state.session.id); } catch {}
  setChatBusy(false);
  renderChat();
}

function quickPrompt(text) {
  if (state.busy || !state.session) return;
  appendChat({ role: "user", content: text });
  $("input").value = "";
  sendChat({ message: text });
}

const mobileQuery = window.matchMedia("(max-width: 1100px)");

function showTab(tab) {
  const tabs = [...$("rightTabs").querySelectorAll("[role=tab], button")];
  const target = tabs.find((b) => b.dataset.tab === tab);
  if (!target) return;
  state.lastRightTab = tab;
  for (const b of tabs) {
    const on = b === target;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
    b.tabIndex = on ? 0 : -1;
    const panel = $(b.getAttribute("aria-controls"));
    if (panel) {
      panel.classList.toggle("hidden", !on);
      panel.hidden = !on;
    }
  }
  if (mobileQuery.matches) {
    const rightOpen = $("rightPane")?.classList.contains("open");
    $("toggleLeft")?.setAttribute("aria-expanded", String(rightOpen && tab === "cast"));
    $("toggleRight")?.setAttribute("aria-expanded", String(rightOpen && tab !== "cast"));
  }
}

function setDrawer(side) {
  const chat = $("chatPane"), right = $("rightPane"), backdrop = $("drawerBackdrop");
  const mobile = mobileQuery.matches;
  const openChat = mobile && side === "chat";
  const openRight = mobile && side === "right";
  chat?.classList.toggle("open", openChat);
  right?.classList.toggle("open", openRight);
  $("toggleChat")?.setAttribute("aria-expanded", String(openChat));
  $("toggleRight")?.setAttribute("aria-expanded", String(openRight && state.lastRightTab !== "cast"));
  $("toggleLeft")?.setAttribute("aria-expanded", String(openRight && state.lastRightTab === "cast"));
  backdrop?.classList.toggle("hidden", !openChat && !openRight);
  document.body.classList.toggle("drawerOpen", openChat || openRight);
  const topbar = document.querySelector(".topbar"), stage = document.querySelector(".stagepane");
  if (mobile) {
    if (chat) chat.toggleAttribute("inert", !openChat);
    if (right) right.toggleAttribute("inert", !openRight);
    // While a drawer is open, keep keyboard and pointer focus inside it.
    topbar?.toggleAttribute("inert", openChat || openRight);
    stage?.toggleAttribute("inert", openChat || openRight);
  } else {
    chat?.removeAttribute("inert");
    right?.removeAttribute("inert");
    topbar?.removeAttribute("inert");
    stage?.removeAttribute("inert");
  }
}

function drawerOpen() {
  return $("chatPane")?.classList.contains("open") || $("rightPane")?.classList.contains("open");
}

function revealInspector() {
  if (!mobileQuery.matches) return;
  showTab("inspect");
  setDrawer("right");
}

$("rightTabs").addEventListener("keydown", (e) => {
  const tabs = [...$("rightTabs").querySelectorAll("[role=tab]")];
  const i = tabs.indexOf(document.activeElement);
  if (i < 0) return;
  let next = null;
  if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
  else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
  else if (e.key === "Home") next = tabs[0];
  else if (e.key === "End") next = tabs[tabs.length - 1];
  if (!next) return;
  e.preventDefault();
  showTab(next.dataset.tab);
  next.focus();
});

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
  showDialog("settingsModal");
}

async function refreshWorkspace() {
  const w = await api("/api/workspace");
  state.files = w.files;
  for (const f of w.files) { state.saved[f] = w.contents[f]; state.contents[f] = w.contents[f]; }
  const tabs = $("fileTabs");
  tabs.innerHTML = "";
  for (const f of w.files) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = f.replace(".md", "");
    b.setAttribute("aria-pressed", f === state.currentFile ? "true" : "false");
    b.onclick = () => {
      state.currentFile = f;
      $("editor").value = state.contents[f];
      for (const other of tabs.children) other.setAttribute("aria-pressed", other === b ? "true" : "false");
    };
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
// Every edit is an op batch. If another writer moved the revision, rebase the
// attempted batch onto the fresh server copy and retry instead of dropping it.
async function commitEdit(id, edit) {
  const isOps = !edit.type || edit.type === "ops";
  for (let attempt = 0; attempt < 4; attempt++) {
    const baseRevision = state.project?.meta?.revision || 0;
    try {
      const saved = await api("/api/projects/" + id + "/ops", {
        method: "POST",
        body: { ...edit, baseRevision, peerId: state.peer.id, author: state.peer.name },
      });
      if (id === state.projectId && saved.project && saved.revision >= (state.project.meta?.revision || 0)) return saved.project;
      return null;
    } catch (error) {
      const fresh = await api("/api/projects/" + id).catch(() => null);
      const conflict = error.status === 409 || error.code === "revision_conflict";
      if (conflict && isOps && id === state.projectId && fresh) {
        // Check the attempted ops still make sense on top of the newer revision.
        const probe = applyOps(fresh, edit.ops || [], { partial: false });
        if (probe.ok && attempt < 3) {
          state.project = fresh;
          state.history?.replace(fresh);
          continue;
        }
        if (fresh) await setProject(fresh, { resetHistory: false, syncHistory: true });
        showError("That edit conflicted with a newer save" + (probe.error ? " (" + probe.error + ")" : "") + ", so the latest version was loaded and your change was not applied.");
        return null;
      }
      if (fresh && id === state.projectId) await setProject(fresh, { resetHistory: false, syncHistory: true });
      showError(error.message || String(error));
      return null;
    }
  }
  showError("Could not save after repeated edit conflicts. Your last change was not applied.");
  return null;
}
async function persistHistory(type) {
  const id = state.projectId;
  return enqueueApply(async () => {
    if (id !== state.projectId) return;
    const saved = await commitEdit(id, { type });
    if (saved) {
      await setProject(saved);
      await refreshProjectList().catch(() => {});
    }
  });
}
$("undoBtn").onclick = () => persistHistory('undo');
$("redoBtn").onclick = () => persistHistory('redo');

async function openProjectFromSwitcher(id) {
  if (!id || id === state.projectId) return;
  localStorage.setItem("shorts.started", "1");
  for (const d of ["welcome", "templateModal", "modal", "settingsModal"]) hideDialog(d);
  try {
    await loadProjectId(id);
    toast("Opened " + (state.project?.title || id));
  } catch (e) {
    showError(String(e.message || e));
    await refreshProjectList().catch(() => {});
  }
}
$("projectPick").onchange = () => openProjectFromSwitcher($("projectPick").value);
$("projectTitle").addEventListener("keydown", (e) => {
  if (e.key === "Enter") { e.preventDefault(); e.target.blur(); }
});
$("projectTitle").addEventListener("change", async () => {
  if (!state.project) return;
  const next = $("projectTitle").value.trim();
  if (!next) { $("projectTitle").value = state.project.title || ""; return; }
  if (next === state.project.title) return;
  await applyLocal([{ op: "set_title", title: next }]);
  if (state.project?.title === next) toast("Renamed to " + next);
  syncProjectChrome();
});
$("demoPick").onchange = () => {
  const id = $("demoPick").value;
  if (!id) return;
  localStorage.setItem("shorts.started", "1");
  hideDialog("welcome");
  loadProjectId(id).catch((e) => showError(String(e.message || e)));
};
$("toggleChat").onclick = () => {
  const open = $("chatPane").classList.contains("open");
  setDrawer(open ? null : "chat");
  (open ? $("toggleChat") : $("input"))?.focus?.();
};
$("toggleLeft").onclick = () => {
  const already = $("rightPane").classList.contains("open") && state.lastRightTab === "cast";
  if (already) { setDrawer(null); $("toggleLeft").focus(); return; }
  showTab("cast");
  setDrawer("right");
  $("closeRight")?.focus();
};
$("toggleRight").onclick = () => {
  const already = $("rightPane").classList.contains("open") && state.lastRightTab !== "cast";
  if (already) { setDrawer(null); $("toggleRight").focus(); return; }
  showTab("inspect");
  setDrawer("right");
  $("closeRight")?.focus();
};
$("closeChat").onclick = () => { setDrawer(null); $("toggleChat")?.focus(); };
$("closeRight").onclick = () => { const id = state.lastRightTab === "cast" ? "toggleLeft" : "toggleRight"; setDrawer(null); $(id)?.focus(); };
$("drawerBackdrop").onclick = () => {
  const wasChat = $("chatPane").classList.contains("open");
  setDrawer(null);
  (wasChat ? $("toggleChat") : $("toggleLeft"))?.focus();
};
mobileQuery.addEventListener?.("change", () => setDrawer(null));
$("composer").onsubmit = (e) => {
  e.preventDefault();
  const v = $("input").value;
  if (!v.trim()) return;
  quickPrompt(v);
};
$("clearChat").onclick = clearChat;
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
  showDialog("modal");
};
$("exportBtn").onclick = () => {
  $("modalTitle").textContent = "Export";
  $("promptView").classList.add("hidden");
  $("exportBox").classList.remove("hidden");
  showDialog("modal");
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
$("closeModal").onclick = () => hideDialog("modal");
$("settingsBtn").onclick = () => openSettings();
$("closeSettings").onclick = () => hideDialog("settingsModal");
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
  if (e.defaultPrevented) return;
  if (e.key === "Escape" && drawerOpen()) {
    const wasChat = $("chatPane").classList.contains("open");
    setDrawer(null);
    (wasChat ? $("toggleChat") : $("toggleLeft"))?.focus();
    return;
  }
  if (e.target.closest?.("dialog")) return;
  if (e.target.matches("textarea, input, select")) return;
  if (e.code === "Space") {
    if (e.target.closest?.("button, a, [role=tab], [role=button]")) return;
    e.preventDefault();
    $("playBtn").click();
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.shiftKey) { e.preventDefault(); $("redoBtn").click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); $("undoBtn").click(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); $("redoBtn").click(); return; }
  if (e.target.closest?.("button, a, [role=tab], [role=button]")) return;
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); studio.deleteSelected?.(); return; }
  const step = e.shiftKey ? 10 : 1;
  if (e.key === "ArrowLeft") { e.preventDefault(); studio.nudgeSelected?.(-step, 0); }
  if (e.key === "ArrowRight") { e.preventDefault(); studio.nudgeSelected?.(step, 0); }
  if (e.key === "ArrowUp") { e.preventDefault(); studio.nudgeSelected?.(0, -step); }
  if (e.key === "ArrowDown") { e.preventDefault(); studio.nudgeSelected?.(0, step); }
});

let timelineResizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(timelineResizeTimer);
  timelineResizeTimer = setTimeout(() => {
    if (!state.project) return;
    renderMultiTrackTimeline(studio);
    draw();
  }, 60);
});

(async function init() {
  try {
    for (const d of document.querySelectorAll("dialog")) {
      d.addEventListener("close", () => d.classList.add("hidden"));
      d.addEventListener("click", (e) => { if (e.target === d && d.id !== "welcome") hideDialog(d); });
    }
    const params = new URLSearchParams(location.search);
    const wanted = params.get("room");
    state.registry = await loadClientPlugins();
    state.catalog = await loadCatalog();
    await loadModels();
    const settings = await api("/api/settings");
    state.customLooks = settings.allowCustomLooks === true;
    bindAuthoring(studio);
    $("model").value = settings.model;
    $("temp").value = settings.temperature;
    $("tempVal").textContent = Number(settings.temperature).toFixed(2);
    $("memoryWrite").checked = !!settings.memoryWrite;
    const health = await api("/api/health");
    const ready = (health.providers || []).filter((p) => p.configured).map((p) => p.name);
    $("keyHint").textContent = ready.length ? "· " + ready.join(", ") + " ready" : "· no provider key (demos still play)";
    const observatoryLink = $("observatoryLink");
    if (observatoryLink) {
      try {
        const swarm = await api("/api/swarm/productions");
        const active = (swarm.productions || []).find((item) => ["running", "paused", "queued"].includes(item.status)) || (swarm.productions || [])[0];
        observatoryLink.href = active?.productionId ? `/observatory.html?productionId=${encodeURIComponent(active.productionId)}` : "/observatory.html";
      } catch {
        observatoryLink.href = "/observatory.html";
      }
    }
    const projects = await refreshProjectList();
    if (wanted && projects.some((p) => p.id === wanted)) state.projectId = wanted;
    else {
      if (wanted) showError("Room “" + wanted + "” was not found — opened the built-in demo instead.");
      state.projectId = "demo_coffee";
    }
    const sessions = await api("/api/sessions");
    state.session = sessions[0] ? await api("/api/sessions/" + sessions[0].id) : await api("/api/sessions", { method: "POST", body: { projectId: state.projectId } });
    renderChat();
    setChatBusy(false);
    showTab("cast");
    setDrawer(null);
    await loadProjectId(state.projectId);
    await refreshWorkspace();
    const browserRoot = $("assetBrowserMount");
    if (browserRoot && !browserRoot.dataset.mounted) {
      browserRoot.dataset.mounted = "1";
      mountAssetBrowser(browserRoot, {
        onApplyBackground: ({ asset }) => {
          const slug = asset.path || asset.slug;
          applyLocal([{ op: "set_background", scene: state.selectedScene, slug }]);
        },
        onAddProp: ({ asset }) => {
          applyLocal([{ op: "add_sprite", scene: state.selectedScene, slug: asset.path || asset.slug, kind: "sprite" }]);
        },
        onReplaceProp: ({ asset }) => {
          applyLocal([{ op: "add_sprite", scene: state.selectedScene, slug: asset.path || asset.slug, kind: "sprite" }]);
        },
        onUndoBoundary: (detail) => {
          if (detail?.undo) $("undoBtn")?.click();
        },
      });
    }
    requestAnimationFrame(tick);
  } catch (e) {
    showError("Failed to load: " + e.message);
    $("stageStatus").textContent = e.message;
    console.error(e);
  }
})();
