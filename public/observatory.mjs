const VIEW_KEY = "rizztv.observatory.view";
const COMPACT_KEY = "rizztv.observatory.compact";
const DEPARTMENTS = [
  "Direction",
  "Writing",
  "Art & Casting",
  "Animation",
  "Camera",
  "Audio",
  "Review & Assembly",
];

const $ = (id) => document.getElementById(id);

const state = {
  view: localStorage.getItem(VIEW_KEY) || "simple",
  compact: localStorage.getItem(COMPACT_KEY) === "1",
  productions: [],
  production: null,
  events: [],
  cursor: 0,
  source: null,
  apiReady: false,
  selected: null,
  playback: { active: false, index: 0, timer: null },
};

function fmtMs(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function setBanner(text) {
  $("obsBanner").textContent = text;
}

function setPill(status) {
  const pill = $("obsLivePill");
  const tone = status === "running" ? "accent"
    : status === "completed" ? "success"
    : status === "failed" || status === "cancelled" ? "error"
    : status === "paused" ? "warning"
    : "neutral";
  pill.dataset.tone = tone;
  pill.textContent = status ? status[0].toUpperCase() + status.slice(1) : "Idle";
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

function prettyRole(role) {
  return String(role || "").replace(/_/g, " ");
}

function applyView(view, { user = false } = {}) {
  const next = ["simple", "crew", "technical"].includes(view) ? view : "simple";
  if (user && next !== state.view && $("obsInspect")) $("obsInspect").hidden = true;
  state.view = next;
  localStorage.setItem(VIEW_KEY, state.view);
  for (const btn of $("obsViewSwitch").querySelectorAll("[data-view]")) {
    btn.setAttribute("aria-selected", btn.dataset.view === state.view ? "true" : "false");
  }
  for (const panel of document.querySelectorAll("[data-view-panel]")) {
    panel.hidden = panel.dataset.viewPanel !== state.view;
  }
}

function applyCompact(compact) {
  state.compact = !!compact;
  localStorage.setItem(COMPACT_KEY, state.compact ? "1" : "0");
  document.querySelector(".rz-obs").classList.toggle("is-compact", state.compact);
  $("obsCompactBtn").setAttribute("aria-pressed", state.compact ? "true" : "false");
  $("obsCompactBtn").textContent = state.compact ? "Expand floor" : "Collapse floor";
}

function closeEvents() {
  if (state.source) {
    state.source.close();
    state.source = null;
  }
}

function connectEvents(productionId) {
  closeEvents();
  if (!productionId) return;
  const url = `/api/swarm/productions/${encodeURIComponent(productionId)}/events?cursor=${state.cursor}`;
  const source = new EventSource(url);
  state.source = source;
  source.onmessage = (ev) => ingestEvent(ev);
  source.addEventListener("error", () => {
    setBanner("Live event stream interrupted. Reconnecting from the durable cursor.");
  });
  const types = [
    "production.created", "production.started", "production.paused", "production.resumed",
    "production.cancelled", "production.completed", "production.failed", "plan.created", "plan.revised",
    "task.created", "task.ready", "task.assigned", "task.started", "task.progress", "task.waiting",
    "task.completed", "task.failed", "task.retrying", "task.cancelled", "task.invalidated",
    "model.requested", "model.completed", "model.failed", "asset.requested", "asset.discovered",
    "asset.generated", "asset.validated", "asset.published", "artifact.submitted", "artifact.accepted",
    "artifact.rejected", "scene.preview_ready", "scene.approved", "review.started", "review.finding",
    "review.completed", "repair.started", "repair.completed", "render.started", "render.progress",
    "render.completed", "plan.revised", "review.finding", "repair.completed",
  ];
  for (const type of types) source.addEventListener(type, ingestEvent);
}

function ingestEvent(ev) {
  let payload;
  try { payload = JSON.parse(ev.data); } catch { return; }
  const seq = Number(payload.seq || ev.lastEventId || 0);
  if (seq && state.events.some((item) => item.seq === seq)) return;
  if (seq) state.cursor = Math.max(state.cursor, seq);
  state.events.push(payload);
  state.events.sort((a, b) => a.seq - b.seq);
  if (!state.playback.active) refreshSnapshot().catch(() => {});
  render();
}

async function refreshList() {
  const data = await api("/api/swarm/productions");
  state.productions = data.productions || [];
  const pick = $("obsProductionPick");
  const current = state.production?.productionId || pick.value;
  pick.replaceChildren();
  const idle = document.createElement("option");
  idle.value = "";
  idle.textContent = state.productions.length ? "Select a production" : "No productions yet";
  pick.append(idle);
  for (const item of state.productions) {
    const opt = document.createElement("option");
    opt.value = item.productionId;
    opt.textContent = `${item.title || item.productionId} · ${item.status}`;
    pick.append(opt);
  }
  if (current && state.productions.some((item) => item.productionId === current)) pick.value = current;
}

async function refreshSnapshot() {
  const id = $("obsProductionPick").value || state.production?.productionId;
  if (!id) {
    state.production = null;
    return;
  }
  const data = await api(`/api/swarm/productions/${encodeURIComponent(id)}`);
  state.production = data.production;
  const option = [...$("obsProductionPick").options].find((item) => item.value === id);
  if (option && state.production) option.textContent = `${state.production.title || id} · ${state.production.status}`;
}

function visibleEvents() {
  if (!state.playback.active) return state.events;
  return state.events.slice(0, state.playback.index);
}

function renderEmpty() {
  $("obsEpisodeTitle").textContent = "No episode";
  $("obsActivity").textContent = "The floor is idle.";
  $("obsSceneCount").textContent = "0";
  $("obsAssetCount").textContent = "0";
  $("obsStatusText").textContent = "idle";
  $("obsProgress").setAttribute("aria-valuenow", "0");
  $("obsProgress").querySelector("span").style.width = "0%";
  $("obsProgressLabel").textContent = "0%";
  $("obsElapsed").textContent = "Elapsed 0:00";
  $("obsEta").textContent = "ETA —";
  $("obsStageEmpty").hidden = false;
  $("obsStageLive").hidden = true;
  $("obsPreviewMeta").textContent = "Waiting for the first useful frame";
  for (const id of ["obsSceneStrip", "obsStoryboard", "obsAssetStrip", "obsDepartments", "obsGantt", "obsCrewPreviews", "obsPreviewThumbs", "obsRepairPairs"]) {
    if ($(id)) $(id).replaceChildren();
  }
  if ($("obsActiveWriter")) $("obsActiveWriter").textContent = "Waiting for a writer assignment";
  if ($("obsActiveScene")) $("obsActiveScene").textContent = "No scene is active yet";
  if ($("obsVisionBadge")) {
    $("obsVisionBadge").dataset.status = "awaiting_visual_review";
    $("obsVisionBadge").textContent = "Awaiting visual review";
  }
  if ($("obsScreenplayDiffs")) $("obsScreenplayDiffs").replaceChildren(emptyItem("No screenplay revisions published yet"));
  if ($("obsReviewFindings")) $("obsReviewFindings").replaceChildren(emptyItem("No grounded review findings yet"));
  if ($("obsUsageCost")) $("obsUsageCost").textContent = "Requests 0 · Cost $0.00";
  if ($("obsUnresolved")) $("obsUnresolved").replaceChildren(emptyItem("None"));
  $("obsBlockers").replaceChildren(emptyItem("None"));
  $("obsDag").replaceChildren();
  $("obsTechIds").replaceChildren();
  $("obsTechUsage").replaceChildren();
  $("obsEventTable").querySelector("tbody").replaceChildren();
  $("obsTaskTable").querySelector("tbody").replaceChildren();
  $("obsTaskPick").replaceChildren();
  setControlsEnabled(false);
  setPill("idle");
}

function emptyItem(text) {
  const li = document.createElement("li");
  li.className = "rz-muted";
  li.textContent = text;
  return li;
}

function setControlsEnabled(on) {
  const status = state.production?.status;
  $("obsPauseBtn").disabled = !on || status !== "running";
  $("obsResumeBtn").disabled = !on || status !== "paused";
  $("obsCancelBtn").disabled = !on || ["completed", "cancelled"].includes(status);
  $("obsCancelTaskBtn").disabled = !on;
  $("obsRetryTaskBtn").disabled = !on;
  $("obsLockSceneBtn").disabled = !on;
  $("obsRegenSceneBtn").disabled = !on;
  $("obsLockCharBtn").disabled = !on;
  $("obsInterveneBtn").disabled = !on;
  $("obsPlayBtn").disabled = !state.events.length;
  $("obsPlayPauseBtn").disabled = !state.playback.active;
  $("obsPlayhead").disabled = !state.events.length;
  $("obsPlayhead").max = String(Math.max(0, state.events.length));
}

function thumb(title, subtitle, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "rz-obs-thumb";
  const strong = document.createElement("strong");
  strong.textContent = title;
  const span = document.createElement("span");
  span.className = "rz-muted";
  span.textContent = subtitle || "";
  btn.append(strong, span);
  if (onClick) btn.addEventListener("click", onClick);
  return btn;
}

function renderPreview(prod) {
  const preview = prod.preview
    || (prod.artifacts || []).find((item) => item.previewReady || item.outputType === "scene" || item.outputType === "cameraPlan")
    || null;
  if (!preview) {
    $("obsStageEmpty").hidden = false;
    $("obsStageLive").hidden = true;
    $("obsPreviewMeta").textContent = "Waiting for the first useful frame";
    return;
  }
  $("obsStageEmpty").hidden = true;
  $("obsStageLive").hidden = false;
  $("obsStageKicker").textContent = preview.outputType || preview.kind || "Preview";
  $("obsStageTitle").textContent = preview.title || prod.title;
  $("obsStageBody").textContent = preview.summary || preview.excerpt || preview.location || preview.preview || "Published production preview";
  $("obsPreviewMeta").textContent = preview.sceneId ? `Scene ${preview.sceneId}` : (prod.status || "live");
}

function renderSimple(prod) {
  $("obsEpisodeTitle").textContent = prod.title || "Untitled production";
  $("obsActivity").textContent = prettyRole(prod.currentActivity || "Waiting for crew activity");
  $("obsSceneCount").textContent = String(prod.completedScenes || 0);
  $("obsAssetCount").textContent = String((prod.assets || []).length);
  $("obsStatusText").textContent = prod.status || "idle";
  const progress = Number(prod.progress) || 0;
  $("obsProgress").setAttribute("aria-valuenow", String(progress));
  $("obsProgress").querySelector("span").style.width = `${progress}%`;
  $("obsProgressLabel").textContent = `${progress}%`;
  $("obsElapsed").textContent = `Elapsed ${fmtMs(prod.elapsedMs)}`;
  $("obsEta").textContent = prod.etaMs == null ? "ETA —" : `ETA ${fmtMs(prod.etaMs)}`;

  const scenes = (prod.artifacts || []).filter((item) => item.sceneId || item.outputType === "scene");
  $("obsSceneStrip").replaceChildren(...(scenes.length
    ? scenes.map((item) => thumb(item.sceneId || item.title, item.status || "published", () => inspectArtifact(item)))
    : [mutedSpan("No completed scenes yet")]));
  const boards = (prod.artifacts || []).filter((item) => /camera|storyboard|scene/i.test(item.outputType || ""));
  $("obsStoryboard").replaceChildren(...(boards.length
    ? boards.map((item) => thumb(item.title || item.sceneId, item.preview || item.outputType, () => inspectArtifact(item)))
    : [mutedSpan("Storyboard appears as scenes publish")]));
  $("obsAssetStrip").replaceChildren(...((prod.assets || []).length
    ? prod.assets.map((item) => thumb(item.title || item.artifactId, item.outputType, () => inspectArtifact(item)))
    : [mutedSpan("No new assets yet")]));
  $("obsBlockers").replaceChildren(...((prod.blockers || []).length
    ? prod.blockers.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.summary;
      return li;
    })
    : [emptyItem("None")]));
  renderCreativeProgress(prod);
}

function visionLabel(status) {
  if (status === "multimodal_verified") return "Multimodal verified";
  if (status === "geometry_only_reviewed") return "Geometry-only reviewed";
  return "Awaiting visual review";
}

function renderCreativeProgress(prod) {
  const obs = prod.observatory || {};
  if ($("obsActiveWriter")) $("obsActiveWriter").textContent = prettyRole(obs.activeWriter || prod.activeWriter || "Waiting for a writer assignment");
  if ($("obsActiveScene")) $("obsActiveScene").textContent = obs.activeScene || prod.activeScene || "No scene is active yet";
  const vision = obs.visionStatus || prod.visionStatus || "awaiting_visual_review";
  if ($("obsVisionBadge")) {
    $("obsVisionBadge").dataset.status = vision;
    $("obsVisionBadge").textContent = visionLabel(vision);
  }
  const diffs = obs.screenplayDiffs || [];
  if ($("obsScreenplayDiffs")) {
    $("obsScreenplayDiffs").replaceChildren(...(diffs.length
      ? diffs.map((item) => {
        const li = document.createElement("li");
        li.textContent = `r${item.revision}: ${item.summary}`;
        return li;
      })
      : [emptyItem("No screenplay revisions published yet")]));
  }
  const findings = obs.reviewFindings || prod.findings || [];
  if ($("obsReviewFindings")) {
    $("obsReviewFindings").replaceChildren(...(findings.length
      ? findings.map((item) => {
        const li = document.createElement("li");
        li.textContent = `${item.summary || item.findingId} · ${visionLabel(item.status)}`;
        return li;
      })
      : [emptyItem("No grounded review findings yet")]));
  }
  const thumbs = obs.previewThumbnails || [];
  if ($("obsPreviewThumbs")) {
    $("obsPreviewThumbs").replaceChildren(...(thumbs.length
      ? thumbs.map((item) => thumb(item.title || item.sceneId, item.thumbnailUrl || "preview", () => inspectArtifact({
        title: item.title || item.sceneId,
        excerpt: item.thumbnailUrl,
        sceneId: item.sceneId,
        previewReady: true,
      })))
      : [mutedSpan("Preview thumbnails appear as scenes publish")]));
  }
  const repairs = obs.visualRepairs || [];
  if ($("obsRepairPairs")) {
    $("obsRepairPairs").replaceChildren(...(repairs.length
      ? repairs.map((item) => {
        const card = document.createElement("article");
        card.className = "rz-obs-repair";
        card.dataset.status = item.status || "proposed";
        const title = document.createElement("strong");
        title.textContent = item.summary || item.correctionId;
        const pair = document.createElement("p");
        pair.className = "rz-muted";
        pair.textContent = `Before ${item.beforeThumbnailUrl || "—"} · After ${item.afterThumbnailUrl || "—"}`;
        const badge = document.createElement("span");
        badge.className = "rz-obs-repair-badge";
        badge.textContent = item.status || "proposed";
        card.append(title, pair, badge);
        if (item.status === "proposed" && prod.productionId) {
          const accept = document.createElement("button");
          accept.type = "button";
          accept.className = "rz-btn rz-btn-secondary";
          accept.textContent = "Accept repair";
          accept.addEventListener("click", () => decideRepair(prod.productionId, item.correctionId, "accept"));
          const reject = document.createElement("button");
          reject.type = "button";
          reject.className = "rz-btn rz-btn-ghost";
          reject.textContent = "Reject repair";
          reject.addEventListener("click", () => decideRepair(prod.productionId, item.correctionId, "reject"));
          card.append(accept, reject);
        }
        return card;
      })
      : [mutedSpan("Before/after repair pairs appear after a proposed correction.")]));
  }
  const usage = obs.usage || prod.usage || {};
  if ($("obsUsageCost")) {
    $("obsUsageCost").textContent = `Requests ${usage.requests || 0} · Cost $${Number(usage.costUsd || 0).toFixed(2)}`;
  }
  const unresolved = obs.unresolvedProblems || prod.unresolvedProblems || [];
  if ($("obsUnresolved")) {
    $("obsUnresolved").replaceChildren(...(unresolved.length
      ? unresolved.map((item) => {
        const li = document.createElement("li");
        li.textContent = item.summary || item.id;
        return li;
      })
      : [emptyItem("None")]));
  }
}

async function decideRepair(productionId, correctionId, decision) {
  await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/corrections/${encodeURIComponent(correctionId)}/${decision}`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  await refreshSnapshot();
  render();
}

function mutedSpan(text) {
  const span = document.createElement("span");
  span.className = "rz-muted";
  span.textContent = text;
  return span;
}

function departmentFor(task) {
  return task.department || "Direction";
}

function renderCrew(prod) {
  const tasks = prod.tasks || [];
  $("obsDepartments").replaceChildren(...DEPARTMENTS.map((name) => {
    const dept = document.createElement("section");
    dept.className = "rz-obs-dept";
    const heading = document.createElement("h4");
    heading.textContent = name;
    dept.append(heading);
    const members = tasks.filter((task) => departmentFor(task) === name);
    if (!members.length) dept.append(mutedSpan("No assignments"));
    for (const task of members) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "rz-obs-agent";
      card.dataset.status = task.status;
      const strong = document.createElement("strong");
      strong.textContent = labelRole(task.role);
      const meta = document.createElement("span");
      meta.className = "rz-muted";
      meta.textContent = `${task.status} · ${task.summary || task.taskId}`;
      card.append(strong, meta);
      card.addEventListener("click", () => inspectTask(task, prod));
      dept.append(card);
    }
    return dept;
  }));
  renderDag(prod);
  renderGantt(prod);
  const previews = (prod.artifacts || []).slice(-8);
  $("obsCrewPreviews").replaceChildren(...(previews.length
    ? previews.map((item) => thumb(item.title || item.artifactId, item.outputType, () => inspectArtifact(item)))
    : [mutedSpan("Previews appear as artifacts are accepted")]));
}

function labelRole(role) {
  return String(role || "specialist").replace(/_/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function renderDag(prod) {
  const svg = $("obsDag");
  const nodes = prod.graph?.nodes || (prod.tasks || []).map((task) => ({ id: task.taskId, status: task.status, role: task.role }));
  const edges = prod.graph?.edges || [];
  svg.replaceChildren();
  if (!nodes.length) return;
  const cols = 4;
  const width = 640;
  const height = Math.max(220, Math.ceil(nodes.length / cols) * 70 + 20);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const pos = new Map();
  nodes.forEach((node, index) => {
    const x = 30 + (index % cols) * 150;
    const y = 24 + Math.floor(index / cols) * 70;
    pos.set(node.id, { x, y });
  });
  for (const edge of edges) {
    const a = pos.get(edge.from);
    const b = pos.get(edge.to);
    if (!a || !b) continue;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", a.x + 50);
    line.setAttribute("y1", a.y + 12);
    line.setAttribute("x2", b.x);
    line.setAttribute("y2", b.y + 12);
    line.setAttribute("stroke", "#4a5462");
    svg.append(line);
  }
  for (const node of nodes) {
    const p = pos.get(node.id);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", p.x);
    rect.setAttribute("y", p.y);
    rect.setAttribute("width", "120");
    rect.setAttribute("height", "28");
    rect.setAttribute("rx", "6");
    rect.setAttribute("fill", node.status === "running" ? "#2c2517" : node.status === "completed" ? "#142e25" : node.status === "failed" ? "#341b1d" : "#20252d");
    rect.setAttribute("stroke", "#4a5462");
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", p.x + 8);
    text.setAttribute("y", p.y + 18);
    text.setAttribute("fill", "#eef2f6");
    text.setAttribute("font-size", "10");
    text.textContent = node.id;
    g.append(rect, text);
    svg.append(g);
  }
}

function renderGantt(prod) {
  const tasks = prod.tasks || [];
  const starts = tasks.map((task) => Date.parse(task.startedAt || prod.startedAt || prod.createdAt || Date.now())).filter(Number.isFinite);
  const ends = tasks.map((task) => Date.parse(task.completedAt || Date.now())).filter(Number.isFinite);
  const min = Math.min(...starts, Date.now());
  const max = Math.max(...ends, min + 1);
  const span = Math.max(1, max - min);
  $("obsGantt").replaceChildren(...tasks.map((task) => {
    const row = document.createElement("div");
    row.className = "rz-obs-gantt-row";
    const label = document.createElement("span");
    label.className = "rz-mono";
    label.textContent = task.taskId;
    const track = document.createElement("div");
    track.className = "rz-obs-gantt-track";
    const bar = document.createElement("div");
    bar.className = "rz-obs-gantt-bar";
    bar.dataset.status = task.status;
    const started = Number.isFinite(Date.parse(task.startedAt || ""));
    if (!started && task.status !== "running") {
      bar.style.left = "0%";
      bar.style.width = "0%";
    } else {
      const start = Date.parse(task.startedAt || "") || min;
      const end = Date.parse(task.completedAt || "") || (task.status === "running" ? Date.now() : start + 1);
      bar.style.left = `${((start - min) / span) * 100}%`;
      bar.style.width = `${Math.max(4, ((Math.max(end, start + 1) - start) / span) * 100)}%`;
    }
    track.append(bar);
    row.append(label, track);
    return row;
  }));
}

function kv(dl, rows) {
  dl.replaceChildren(...rows.map(([key, value]) => {
    const wrap = document.createElement("div");
    const dt = document.createElement("dt");
    dt.textContent = key;
    const dd = document.createElement("dd");
    dd.textContent = value == null || value === "" ? "—" : String(value);
    wrap.append(dt, dd);
    return wrap;
  }));
}

function renderTechnical(prod) {
  kv($("obsTechIds"), [
    ["Production ID", prod.productionId],
    ["Project ID", prod.projectId],
    ["Episode ID", prod.episodeId],
    ["Revision", prod.revision],
    ["Profile", prod.profile],
    ["Conversation", prod.conversationId],
    ["Trace", visibleEvents().at(-1)?.traceId],
  ]);
  const metrics = prod.assetDirector?.metrics || {};
  kv($("obsTechUsage"), [
    ["Requests", prod.usage?.requests],
    ["Input tokens", prod.usage?.inputTokens],
    ["Output tokens", prod.usage?.outputTokens],
    ["Cost USD", prod.usage?.costUsd],
    ["Concurrency", prod.concurrency?.maxConcurrentInference],
    ["Locks", `scenes ${(prod.locks?.scenes || []).join(", ") || "none"}`],
    ["Lineage", prod.lineage?.ok === true ? "verified" : (prod.lineage?.ok === false ? "failed" : "pending")],
    ["AssetRizz hits", metrics.assetrizzHits],
    ["Library hits", metrics.creativeLibraryHits],
    ["Compositions", metrics.compositions],
    ["Generated SVGs", metrics.generatedSvgs],
    ["Dedup avoided", metrics.duplicatesAvoided],
    ["Cross-scene reuse", metrics.crossSceneReuses],
    ["Cache hit rate", metrics.cacheHitRate],
    ["Missing locally", metrics.missingLocalFiles],
    ["Catalog unavailable", metrics.unavailableCatalogs],
  ]);
  $("obsReportBtn").href = `/api/swarm/productions/${encodeURIComponent(prod.productionId)}/report?download=1`;
  const filter = $("obsEventFilter").value.trim().toLowerCase();
  const rows = visibleEvents().filter((event) => {
    if (!filter) return true;
    return JSON.stringify(event).toLowerCase().includes(filter);
  });
  $("obsEventTable").querySelector("tbody").replaceChildren(...rows.map((event) => {
    const tr = document.createElement("tr");
    for (const value of [event.seq, event.type, event.taskId, event.role, event.status, event.summary, event.traceId]) {
      const td = document.createElement("td");
      td.textContent = value == null ? "" : String(value);
      tr.append(td);
    }
    return tr;
  }));
  $("obsTaskTable").querySelector("tbody").replaceChildren(...(prod.tasks || []).map((task) => {
    const tr = document.createElement("tr");
    for (const value of [task.taskId, (task.dependsOn || []).join(", "), task.role, task.status, task.attempts, prod.revision, task.durationMs]) {
      const td = document.createElement("td");
      td.textContent = value == null ? "" : String(value);
      tr.append(td);
    }
    return tr;
  }));
}

function fillTaskPick(prod) {
  const pick = $("obsTaskPick");
  const current = pick.value;
  pick.replaceChildren();
  for (const task of prod.tasks || []) {
    const opt = document.createElement("option");
    opt.value = task.taskId;
    opt.textContent = `${task.taskId} · ${task.status}`;
    pick.append(opt);
  }
  if ([...pick.options].some((opt) => opt.value === current)) pick.value = current;
}

function inspectTask(task, prod) {
  const artifacts = (prod.artifacts || []).filter((item) => item.taskId === task.taskId || item.authoringRole === task.role);
  const body = $("obsInspectBody");
  body.replaceChildren();
  const summary = document.createElement("p");
  summary.textContent = `${labelRole(task.role)} · ${task.status} · ${task.summary || task.taskId}`;
  body.append(summary);
  if (task.role === "casting_director") {
    const cast = artifacts.find((item) => item.characters);
    for (const person of cast?.characters || []) {
      const p = document.createElement("p");
      p.textContent = `${person.name}: ${person.appearance}`;
      body.append(p);
    }
  } else if (task.role === "set_designer") {
    const set = artifacts.find((item) => item.location);
    const p = document.createElement("p");
    p.textContent = set ? `${set.title}: ${set.location}` : "Location package has not been published yet.";
    body.append(p);
  } else if (task.role === "animator") {
    const motion = artifacts.find((item) => item.outputType === "motionTracks");
    const p = document.createElement("p");
    p.textContent = motion ? `Motion preview: ${motion.preview || motion.title}` : "No motion preview published yet.";
    body.append(p);
  } else if (task.role === "cinematographer") {
    const cam = artifacts.find((item) => item.outputType === "cameraPlan");
    const p = document.createElement("p");
    p.textContent = cam ? `Storyboard: ${cam.preview || cam.title}` : "Coverage has not been published yet.";
    body.append(p);
  } else if (task.role === "head_writer") {
    const script = artifacts.find((item) => item.excerpt);
    const p = document.createElement("p");
    p.textContent = script?.excerpt || "No screenplay excerpt published yet.";
    body.append(p);
  } else if (/reviewer/.test(task.role)) {
    const report = artifacts.find((item) => item.findings);
    const p = document.createElement("p");
    p.textContent = report ? `Findings: ${(report.findings || []).length}` : "No review findings published yet.";
    body.append(p);
  }
  $("obsInspectTitle").textContent = labelRole(task.role);
  $("obsInspect").hidden = false;
}

function inspectArtifact(artifact) {
  $("obsInspectTitle").textContent = artifact.title || artifact.artifactId;
  const body = $("obsInspectBody");
  body.replaceChildren();
  const p = document.createElement("p");
  p.textContent = artifact.excerpt || artifact.location || artifact.preview || artifact.outputType || "Published artifact";
  body.append(p);
  $("obsInspect").hidden = false;
  if (artifact.sceneId || artifact.previewReady) {
    $("obsStageEmpty").hidden = true;
    $("obsStageLive").hidden = false;
    $("obsStageKicker").textContent = artifact.outputType || "Scene preview";
    $("obsStageTitle").textContent = artifact.title || artifact.sceneId;
    $("obsStageBody").textContent = p.textContent;
  }
}

function render() {
  applyView(state.view);
  applyCompact(state.compact);
  const prod = state.production;
  if (!prod) {
    renderEmpty();
    if (!state.apiReady) setBanner("Observatory API is not connected yet. The floor stays idle until live production events are available.");
    else setBanner("No production is active. Start one from a brief, or wait for the Director to dispatch the crew.");
    return;
  }
  setPill(prod.status);
  setBanner(`${prod.title} · ${prettyRole(prod.currentActivity || prod.status)}`);
  renderPreview(prod);
  renderSimple(prod);
  renderCrew(prod);
  renderTechnical(prod);
  fillTaskPick(prod);
  setControlsEnabled(true);
  $("obsPlayheadLabel").textContent = `${state.playback.active ? state.playback.index : state.events.length} / ${state.events.length}`;
}

async function selectProduction(id) {
  state.events = [];
  state.cursor = 0;
  state.playback.active = false;
  if (!id) {
    state.production = null;
    closeEvents();
    render();
    return;
  }
  await refreshSnapshot();
  connectEvents(id);
  render();
}

async function sendControl(payload) {
  if (!state.production) return;
  await api(`/api/swarm/productions/${encodeURIComponent(state.production.productionId)}/control`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  await refreshSnapshot();
  render();
}

function startPlayback() {
  if (!state.events.length) return;
  state.playback.active = true;
  state.playback.index = 0;
  $("obsPlayhead").value = "0";
  clearInterval(state.playback.timer);
  state.playback.timer = setInterval(() => {
    state.playback.index = Math.min(state.events.length, state.playback.index + 1);
    $("obsPlayhead").value = String(state.playback.index);
    if (state.playback.index >= state.events.length) {
      clearInterval(state.playback.timer);
      state.playback.active = false;
    }
    render();
  }, 350);
  render();
}

async function boot() {
  applyView(state.view);
  applyCompact(state.compact);
  $("obsViewSwitch").addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-view]");
    if (btn) applyView(btn.dataset.view, { user: true });
  });
  $("obsCompactBtn").addEventListener("click", () => applyCompact(!state.compact));
  $("obsInspectClose").addEventListener("click", () => { $("obsInspect").hidden = true; });
  $("obsEventFilter").addEventListener("input", () => render());
  $("obsProductionPick").addEventListener("change", () => selectProduction($("obsProductionPick").value));
  $("obsStartBtn").addEventListener("click", async () => {
    const brief = $("obsBriefInput").value.trim();
    if (!brief) {
      setBanner("Enter a creative brief before starting a production.");
      return;
    }
    try {
      const data = await api("/api/swarm/productions", {
        method: "POST",
        body: JSON.stringify({ brief, profile: $("obsProfilePick").value }),
      });
      await refreshList();
      $("obsProductionPick").value = data.production.productionId;
      await selectProduction(data.production.productionId);
    } catch (err) {
      setBanner(err.message);
    }
  });
  $("obsPauseBtn").addEventListener("click", () => sendControl({ action: "pause" }));
  $("obsResumeBtn").addEventListener("click", () => sendControl({ action: "resume" }));
  $("obsCancelBtn").addEventListener("click", () => sendControl({ action: "cancel" }));
  $("obsCancelTaskBtn").addEventListener("click", () => sendControl({ action: "cancel_task", taskId: $("obsTaskPick").value }));
  $("obsRetryTaskBtn").addEventListener("click", () => sendControl({ action: "retry_task", taskId: $("obsTaskPick").value }));
  $("obsLockSceneBtn").addEventListener("click", () => sendControl({ action: "lock_scene", sceneId: $("obsSceneInput").value.trim() }));
  $("obsRegenSceneBtn").addEventListener("click", () => sendControl({ action: "regenerate_scene", sceneId: $("obsSceneInput").value.trim() }));
  $("obsLockCharBtn").addEventListener("click", () => sendControl({ action: "lock_character", characterId: $("obsCharacterInput").value.trim() }));
  $("obsInterveneForm").addEventListener("submit", (ev) => {
    ev.preventDefault();
    sendControl({ action: "intervene", instruction: $("obsInterveneInput").value.trim() });
  });
  $("obsPlayBtn").addEventListener("click", startPlayback);
  $("obsPlayPauseBtn").addEventListener("click", () => {
    clearInterval(state.playback.timer);
    state.playback.active = false;
    render();
  });
  $("obsPlayhead").addEventListener("input", () => {
    state.playback.active = true;
    state.playback.index = Number($("obsPlayhead").value) || 0;
    render();
  });

  try {
    await refreshList();
    state.apiReady = true;
    const requested = new URLSearchParams(location.search).get("productionId");
    const firstActive = (requested && state.productions.find((item) => item.productionId === requested))
      || state.productions.find((item) => ["running", "paused", "queued"].includes(item.status))
      || state.productions[0];
    if (firstActive) {
      $("obsProductionPick").value = firstActive.productionId;
      await selectProduction(firstActive.productionId);
    } else {
      render();
    }
  } catch {
    state.apiReady = false;
    render();
  }
}

boot();
