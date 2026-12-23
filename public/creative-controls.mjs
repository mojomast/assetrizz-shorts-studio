// Shared Creative Controls & Vision Settings drawer for Studio and Observatory.
// Talks to the swarm creative-controls API. Voice stays disabled.

const PRESET_KEY = "rizztv.creative.preset";
const CONTROLS_KEY = "rizztv.creative.controls";

const SLIDERS = [
  ["dialogueDensity", "Dialogue density"],
  ["conversationalNaturalism", "Conversational naturalism"],
  ["narrativeComplexity", "Narrative complexity"],
  ["comedyIntensity", "Comedy intensity"],
  ["subtext", "Subtext"],
  ["emotionalIntensity", "Emotional intensity"],
  ["pacing", "Pacing"],
  ["silenceAndReactionFrequency", "Silence and reaction"],
  ["characterConsistency", "Character consistency"],
  ["cinematicMovement", "Cinematic movement"],
  ["visualReviewDepth", "Visual review depth"],
  ["revisionEffort", "Revision effort"],
  ["qualityVsSpeed", "Quality vs speed"],
  ["productionBudget", "Production budget"],
];

const ROLE_LABELS = {
  writing: "Writing",
  creative_review: "Creative review",
  asset_selection: "Asset selection",
  visual_direction: "Visual direction",
  final_multimodal_inspection: "Final multimodal inspection",
};

const $ = (id) => document.getElementById(id);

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
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function currentProductionId() {
  const fromQuery = new URLSearchParams(location.search).get("productionId");
  if (fromQuery) return fromQuery;
  const pick = $("obsProductionPick");
  return pick?.value || "";
}

function setStatus(text) {
  const el = $("ccStatus");
  if (el) el.textContent = text;
}

function fillPresetOptions(presets) {
  const pick = $("ccPresetPick");
  if (!pick) return;
  pick.replaceChildren();
  for (const preset of presets) {
    const opt = document.createElement("option");
    opt.value = preset.id;
    opt.textContent = preset.label;
    pick.append(opt);
  }
}

function renderControls(controls) {
  if (!controls) return;
  if ($("ccPresetPick") && controls.preset) $("ccPresetPick").value = controls.preset;
  if ($("ccWritingStyle")) $("ccWritingStyle").value = controls.writingStyle || "natural";
  if ($("ccVisionMode")) $("ccVisionMode").value = controls.visionMode || "automatic";
  if ($("ccSfxToggle")) $("ccSfxToggle").checked = controls.sfxEnabled !== false;
  if ($("ccMusicToggle")) $("ccMusicToggle").checked = controls.musicEnabled !== false;
  const exportSfx = document.getElementById("sfxToggle");
  const exportMusic = document.getElementById("musicToggle");
  if (exportSfx) exportSfx.checked = controls.sfxEnabled !== false;
  if (exportMusic) exportMusic.checked = controls.musicEnabled !== false;
  for (const [key] of SLIDERS) {
    const input = $(`cc-${key}`);
    const label = $(`cc-${key}-val`);
    if (input) input.value = String(controls[key] ?? 50);
    if (label) label.textContent = String(controls[key] ?? 50);
  }
  for (const role of Object.keys(ROLE_LABELS)) {
    const input = $(`cc-route-${role}`);
    if (!input) continue;
    const route = controls.roleRouting?.[role];
    input.value = route?.model || "";
  }
}

function readControlsFromForm() {
  const controls = {
    preset: $("ccPresetPick")?.value || "balanced_production",
    writingStyle: $("ccWritingStyle")?.value || "natural",
    visionMode: $("ccVisionMode")?.value || "automatic",
    roleRouting: {},
    voiceEnabled: false,
    sfxEnabled: $("ccSfxToggle") ? $("ccSfxToggle").checked : true,
    musicEnabled: $("ccMusicToggle") ? $("ccMusicToggle").checked : true,
  };
  for (const [key] of SLIDERS) controls[key] = Number($(`cc-${key}`)?.value || 50);
  for (const role of Object.keys(ROLE_LABELS)) {
    const model = $(`cc-route-${role}`)?.value.trim();
    controls.roleRouting[role] = model ? { model } : null;
  }
  return controls;
}

function persistLocal(controls) {
  try {
    localStorage.setItem(PRESET_KEY, controls.preset || "balanced_production");
    localStorage.setItem(CONTROLS_KEY, JSON.stringify(controls));
  } catch { /* private mode */ }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(CONTROLS_KEY);
    return raw ? JSON.parse(raw) : { preset: localStorage.getItem(PRESET_KEY) || "balanced_production" };
  } catch {
    return { preset: "balanced_production" };
  }
}

function openDrawer(open) {
  const drawer = $("ccDrawer");
  const backdrop = $("ccBackdrop");
  const launch = $("ccLaunchBtn");
  if (!drawer) return;
  drawer.hidden = !open;
  if (backdrop) backdrop.hidden = !open;
  if (launch) launch.setAttribute("aria-expanded", open ? "true" : "false");
}

async function loadPresetsAndControls() {
  const data = await api("/api/swarm/creative-presets");
  fillPresetOptions(data.presets || []);
  const productionId = currentProductionId();
  if (productionId) {
    try {
      const live = await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/creative-controls`);
      renderControls(live.controls);
      setStatus("Loaded controls from the active production. Voice stays off.");
      return;
    } catch { /* fall through to local defaults */ }
  }
  const local = loadLocal();
  const defaults = await api(`/api/swarm/creative-controls?preset=${encodeURIComponent(local.preset || "balanced_production")}`);
  renderControls({ ...defaults.controls, ...local, roleRouting: local.roleRouting || defaults.controls.roleRouting });
  setStatus("Studio defaults ready. Apply a preset or open advanced sliders. Voice stays off.");
}

async function applyPreset() {
  const preset = $("ccPresetPick")?.value || "balanced_production";
  const productionId = currentProductionId();
  if (productionId) {
    const data = await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/creative-controls`, {
      method: "POST",
      body: JSON.stringify({ preset }),
    });
    renderControls(data.controls);
    persistLocal(data.controls);
    setStatus(`Applied ${preset} to the live production.`);
    return;
  }
  const data = await api(`/api/swarm/creative-controls?preset=${encodeURIComponent(preset)}`);
  renderControls(data.controls);
  persistLocal(data.controls);
  setStatus(`Preset ${preset} saved for the next production.`);
}

async function saveControls() {
  const controls = readControlsFromForm();
  persistLocal(controls);
  const productionId = currentProductionId();
  if (productionId) {
    const data = await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/creative-controls`, {
      method: "PUT",
      body: JSON.stringify({ controls, visionMode: controls.visionMode, roleRouting: controls.roleRouting }),
    });
    renderControls(data.controls);
    setStatus("Creative controls and vision routing saved.");
    return;
  }
  setStatus("Creative controls saved locally until a production is active.");
}

async function sendCreativeRequest() {
  const text = $("ccOperationInput")?.value.trim();
  if (!text) {
    setStatus("Describe a creative change first.");
    return;
  }
  const productionId = currentProductionId();
  if (!productionId) {
    const parsed = await api("/api/swarm/creative-operations/parse", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    setStatus(`Parsed ${parsed.operation?.type || "request"} · start a production to apply it.`);
    return;
  }
  const data = await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/creative-operations`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
  setStatus(data.summary || "Creative operation applied. Undo remains available.");
}

async function undoCreativeRequest() {
  const productionId = currentProductionId();
  if (!productionId) {
    setStatus("Undo needs an active production.");
    return;
  }
  await api(`/api/swarm/productions/${encodeURIComponent(productionId)}/creative-operations`, {
    method: "POST",
    body: JSON.stringify({ undo: true }),
  });
  setStatus("Last creative operation undone.");
}

function bind() {
  $("ccLaunchBtn")?.addEventListener("click", async () => {
    openDrawer($("ccDrawer")?.hidden !== false);
    try { await loadPresetsAndControls(); } catch (err) { setStatus(err.message); }
  });
  $("ccCloseBtn")?.addEventListener("click", () => openDrawer(false));
  $("ccBackdrop")?.addEventListener("click", () => openDrawer(false));
  $("ccApplyPresetBtn")?.addEventListener("click", () => applyPreset().catch((err) => setStatus(err.message)));
  $("ccSaveBtn")?.addEventListener("click", () => saveControls().catch((err) => setStatus(err.message)));
  $("ccApplyOpBtn")?.addEventListener("click", () => sendCreativeRequest().catch((err) => setStatus(err.message)));
  $("ccUndoOpBtn")?.addEventListener("click", () => undoCreativeRequest().catch((err) => setStatus(err.message)));
  $("ccPresetPick")?.addEventListener("change", () => applyPreset().catch((err) => setStatus(err.message)));
  for (const [key] of SLIDERS) {
    $(`cc-${key}`)?.addEventListener("input", () => {
      const label = $(`cc-${key}-val`);
      if (label) label.textContent = $(`cc-${key}`).value;
    });
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
else bind();

export { loadPresetsAndControls, readControlsFromForm };
