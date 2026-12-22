import { actorBounds, propBounds, screenToWorld, worldToScreen } from "./render.mjs";
import { stageSnapshot } from "/lib/stage-context.mjs";
import { actingPresets, normalizeActing } from "/lib/acting.mjs";
import { evaluate } from "./evaluate.mjs";
import { hasMods } from "../manual-looks.mjs";

const CHAR_GROUPS = [
  ["", "All"],
  ["human", "Humans"],
  ["robot", "Robots"],
  ["monster", "Monsters"],
  ["alien", "Aliens"],
  ["fantasy", "Fantasy & Beastfolk"],
];
const BODY_TYPES = ["", "average", "athletic", "petite", "slim", "tall", "broad", "stocky", "plus-size"];
const CLIPS = ["idle", "walk", "wave", "speaking", "typing", "apose"];
const VISEMES = ["neutral", "talk_a", "talk_e", "talk_o", "talk_u", "talk_m", "talk_f", "blink"];
const BUBBLES = ["speech", "thought", "shout", "whisper", "narration", "jrpg", "neon"];
const EASES = ["linear", "easeInOut", "easeOut", "spring", "bounceOut", "easeInOutCubic"];
const CAMERA_MOVES = [
  { value: "static", label: "Static (hold)" },
  { value: "push_in", label: "Push in" },
  { value: "zoom", label: "Zoom" },
  { value: "pan", label: "Pan" },
  { value: "dolly", label: "Dolly" },
  { value: "follow", label: "Follow character" },
  { value: "shake", label: "Shake" },
  { value: "tilt", label: "Tilt" },
  { value: "dutch", label: "Dutch angle" },
];
function actingLabel(id) {
  return String(id || "auto").replace(/(^|_)([a-z])/g, (_, sep, ch) => (sep ? " " : "") + ch.toUpperCase());
}
const ACC_SLOTS = ["head_top", "eyes", "neck_acc", "back", "left_hand_prop", "right_hand_prop"];
const CLOTH_SLOTS = ["outfit", "top", "bottom", "shoes"];
const DIRECTOR_CHIPS = [
  "Write a 4-beat script with my cast",
  "Animate a walk & conversation",
  "Add cinematic camera & transitions",
  "Add a surprise twist scene",
  "Auto-place a funny duo and make a short",
];

function shortLabel(char) {
  const raw = String(char.name || char.id || "Cast").replace(/\s+/g, " ").trim();
  return raw.split("(")[0].trim().slice(0, 28) || char.id;
}

function canvasPoint(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * (canvas.width / rect.width),
    y: (ev.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function hitHandle(overlay, pt) {
  if (!overlay) return false;
  const hs = overlay.handle || 14;
  const corners = [
    [overlay.x, overlay.y],
    [overlay.x + overlay.w, overlay.y],
    [overlay.x, overlay.y + overlay.h],
    [overlay.x + overlay.w, overlay.y + overlay.h],
  ];
  return corners.some(([x, y]) => Math.abs(pt.x - x) <= hs && Math.abs(pt.y - y) <= hs);
}

function hitRotate(overlay, pt) {
  if (!overlay?.rotate) return false;
  return Math.hypot(pt.x - overlay.rotate.x, pt.y - overlay.rotate.y) <= 12;
}

function snapPoint(x, y, stage) {
  const guides = [];
  const thresh = 14;
  const xs = [stage.width / 2, stage.width / 3, (stage.width * 2) / 3];
  const ys = [stage.height / 2, stage.height * 0.9, stage.height / 3, (stage.height * 2) / 3];
  for (const gx of xs) if (Math.abs(x - gx) < thresh) { x = gx; guides.push({ axis: "x", value: gx }); }
  for (const gy of ys) if (Math.abs(y - gy) < thresh) { y = gy; guides.push({ axis: "y", value: gy }); }
  return { x, y, guides };
}

export function bindAuthoring(studio) {
  const { $, state } = studio;
  const drag = { mode: null };

  function hitBubble(screen) {
    const bubbles = state.lastFrame?.bubbles || [];
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const L = b.layout;
      if (screen.x >= L.x && screen.x <= L.x + L.w && screen.y >= L.y && screen.y <= L.y + L.h) return b;
    }
    return null;
  }

  function findAction(id) {
    if (!id || !state.project) return null;
    for (const scene of state.project.scenes) {
      for (const beat of scene.beats) {
        const action = (beat.actions || []).find((a) => a.id === id);
        if (action) return { scene, beat, action };
      }
    }
    return null;
  }

  function activeScene() {
    if (!state.project) return null;
    return state.project.scenes.find((s) => s.id === state.selectedScene) || state.project.scenes[0];
  }

  function activeBeat() {
    const scene = activeScene();
    if (!scene) return null;
    return scene.beats.find((b) => b.id === state.selectedBeat) || scene.beats[0];
  }

  function sceneStart(sceneId) {
    let t = 0;
    for (const scene of state.project.scenes) {
      if (scene.id === sceneId) return t;
      for (const beat of scene.beats) t += beat.duration;
    }
    return 0;
  }

  studio.activeScene = activeScene;
  studio.activeBeat = activeBeat;
  studio.liveContext = () => {
    const scene = activeScene();
    const beat = activeBeat();
    return {
      selectedIds: [state.selectedBeat, state.selectedActor].filter(Boolean),
      selectedActor: state.selectedActor,
      selectedBeat: state.selectedBeat,
      playheadBeat: beat?.id || state.selectedBeat,
      playheadTime: state.time,
      sceneId: scene?.id,
      snapshot: state.project ? stageSnapshot(state.project, {
        selectedActor: state.selectedActor,
        selectedBeat: beat?.id,
        playheadBeat: beat?.id,
        playheadTime: state.time,
        sceneId: scene?.id,
        selectedIds: [state.selectedBeat, state.selectedActor].filter(Boolean),
      }) : null,
    };
  };

  function renderScenes() {
    const strip = $("scenesStrip");
    if (!strip || !state.project) return;
    strip.innerHTML = "";
    const add = document.createElement("button");
    add.id = "newSceneBtn";
    add.textContent = "+ New Scene";
    add.onclick = async () => {
      await studio.applyLocal([{ op: "add_scene", name: "Scene " + (state.project.scenes.length + 1) }]);
      const scene = state.project.scenes[state.project.scenes.length - 1];
      selectScene(scene.id);
    };
    strip.appendChild(add);
    const beatBtn = document.createElement("button");
    beatBtn.id = "addBeatBtn";
    beatBtn.textContent = "+ Add Beat";
    beatBtn.onclick = async () => {
      const scene = activeScene();
      await studio.applyLocal([{ op: "add_beat", scene: scene.id, duration: 2.5 }]);
      const beat = activeScene().beats[activeScene().beats.length - 1];
      state.selectedBeat = beat.id;
      studio.refresh();
    };
    strip.appendChild(beatBtn);

    for (const [i, scene] of state.project.scenes.entries()) {
      const chip = document.createElement("div");
      chip.className = "sceneChip" + (scene.id === (state.selectedScene || state.project.scenes[0].id) ? " active" : "");
      chip.dataset.sceneId = scene.id;
      chip.draggable = true;
      const name = document.createElement("button");
      name.type = "button";
      name.className = "sceneName";
      name.textContent = scene.name;
      name.setAttribute("aria-label", "Open scene " + scene.name);
      name.onclick = () => selectScene(scene.id);
      const tools = document.createElement("span");
      tools.className = "sceneTools";
      const mk = (label, title, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = label;
        b.title = title;
        b.setAttribute("aria-label", title + " · " + scene.name);
        b.onclick = (e) => { e.stopPropagation(); fn(); };
        return b;
      };
      tools.append(
        mk("✎", "Rename scene", async () => {
          const next = prompt("Scene name", scene.name);
          if (next) await studio.applyLocal([{ op: "update_scene", id: scene.id, name: next }]);
        }),
        mk("⧉", "Duplicate scene", async () => {
          await studio.applyLocal([{ op: "duplicate_scene", id: scene.id }]);
        }),
        mk("←", "Move scene left", async () => {
          if (i === 0) return;
          const order = state.project.scenes.map((s) => s.id);
          [order[i - 1], order[i]] = [order[i], order[i - 1]];
          await studio.applyLocal([{ op: "reorder_scenes", order }]);
        }),
        mk("→", "Move scene right", async () => {
          if (i === state.project.scenes.length - 1) return;
          const order = state.project.scenes.map((s) => s.id);
          [order[i + 1], order[i]] = [order[i], order[i + 1]];
          await studio.applyLocal([{ op: "reorder_scenes", order }]);
        }),
        mk("✕", "Delete scene", async () => {
          if (state.project.scenes.length <= 1) return studio.toast("Keep at least one scene");
          await studio.applyLocal([{ op: "remove_scene", id: scene.id }]);
          selectScene(state.project.scenes[0].id);
        }),
      );
      chip.append(name, tools);
      chip.ondragstart = (e) => e.dataTransfer.setData("text/scene-id", scene.id);
      chip.ondragover = (e) => e.preventDefault();
      chip.ondrop = async (e) => {
        e.preventDefault();
        const from = e.dataTransfer.getData("text/scene-id");
        if (!from || from === scene.id) return;
        const order = state.project.scenes.map((s) => s.id).filter((id) => id !== from);
        order.splice(order.indexOf(scene.id), 0, from);
        await studio.applyLocal([{ op: "reorder_scenes", order }]);
      };
      strip.appendChild(chip);
    }

    const aspect = document.createElement("select");
    aspect.id = "aspectPick";
    aspect.setAttribute("aria-label", "Stage aspect ratio");
    for (const a of ["16:9", "9:16", "1:1"]) {
      const o = document.createElement("option");
      o.value = a; o.textContent = a;
      if (state.project.stage.aspect === a) o.selected = true;
      aspect.appendChild(o);
    }
    aspect.onchange = async () => {
      await studio.applyLocal([{ op: "set_stage", aspect: aspect.value }]);
      studio.resizeStage();
    };
    strip.appendChild(aspect);

    const color = document.createElement("input");
    color.type = "color";
    color.id = "bgColor";
    color.title = "Background color";
    color.setAttribute("aria-label", "Stage background color");
    const bg = state.project.stage.background || "#121826";
    color.value = /^#[0-9a-fA-F]{6}$/.test(bg) ? bg : "#121826";
    color.onchange = () => studio.applyLocal([{ op: "set_background", scene: activeScene().id, color: color.value, clear: true }]);
    strip.appendChild(color);

    const grad = document.createElement("button");
    grad.textContent = "Gradient";
    grad.onclick = () => studio.applyLocal([{ op: "set_background", scene: activeScene().id, gradient: "linear:#1b2838,#0b0b12", clear: true }]);
    strip.appendChild(grad);
  }

  function selectScene(id) {
    state.selectedScene = id;
    const scene = activeScene();
    state.selectedBeat = scene?.beats[0]?.id || null;
    state.selectedActor = null;
    state.selectedAction = null;
    state.pickDestination = false;
    state.time = sceneStart(id);
    studio.refresh();
  }

  function avatarFallback(c) {
    const label = shortLabel(c) || c.id;
    const letter = (label.replace(/[^a-z0-9]/gi, "")[0] || "?").toUpperCase();
    const hue = [...String(c.id || "")].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 360, 17);
    const safe = label.slice(0, 16).replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 36% 30%)"/><stop offset="1" stop-color="hsl(${(hue + 42) % 360} 34% 15%)"/></linearGradient></defs><rect width="160" height="120" fill="url(#g)"/><circle cx="80" cy="47" r="24" fill="rgba(255,255,255,.14)"/><text x="80" y="58" text-anchor="middle" font-family="system-ui,sans-serif" font-size="28" font-weight="700" fill="#f3f7ff">${letter}</text><text x="80" y="101" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="rgba(243,247,255,.78)">${safe}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function renderCastBrowser() {
    const grid = $("castGrid");
    if (!grid) return;
    const q = ($("castQ")?.value || "").toLowerCase().trim();
    const group = state.castGroup || "";
    const body = $("castBody")?.value || "";
    const chars = (state.catalog?.characters || []).filter((c) => {
      if (!c.id.startsWith("rigchar_")) return false;
      if (group && c.group !== group) return false;
      if (body && c.body_type !== body) return false;
      if (!q) return true;
      const hay = [c.id, c.name, c.full_name, c.group, c.body_type, c.theme, ...(c.tags || [])].join(" ").toLowerCase();
      return q.split(/[^a-z0-9]+/).filter(Boolean).every((t) => hay.includes(t));
    }).slice(0, 80);
    grid.innerHTML = "";
    $("castCount").textContent = chars.length + " shown · " + (state.catalog?.characters?.length || 0) + " characters";
    for (const c of chars) {
      const card = document.createElement("div");
      card.className = "asset charCard";
      card.draggable = true;
      card.dataset.charId = c.id;
      const img = document.createElement("img");
      // Local snapshots usually ship rig parts without per-character thumbnails:
      // draw a deterministic placeholder instead of requesting missing files.
      const thumb = c.thumb === null ? null : c.thumb ? "/assets/rizz/" + c.thumb : "/assets/rizz/assets/characters/" + encodeURIComponent(c.id) + "/thumb.webp";
      if (thumb) { img.src = thumb; img.loading = "lazy"; }
      else img.src = avatarFallback(c);
      img.alt = c.name || c.id;
      img.onerror = () => { img.onerror = null; img.loading = "eager"; img.src = avatarFallback(c); };
      const cap = document.createElement("div");
      cap.className = "cap";
      cap.textContent = shortLabel(c);
      const place = document.createElement("button");
      place.className = "placeBtn";
      place.textContent = "Place on Stage";
      card.append(img, cap, place);
      card.onclick = () => placeCharacter(c);
      card.ondragstart = (e) => {
        e.dataTransfer.setData("application/x-shorts-asset", JSON.stringify({ kind: "character", id: c.id, name: c.name }));
        e.dataTransfer.effectAllowed = "copy";
      };
      grid.appendChild(card);
    }
  }

  async function placeCharacter(char, x, y) {
    const scene = activeScene();
    const castId = "cast_" + Math.random().toString(36).slice(2, 7);
    const actorId = "a_" + castId;
    const px = x ?? state.project.stage.width * (0.32 + (scene.actors.length % 3) * 0.18);
    const py = y ?? state.project.stage.height * 0.9;
    await studio.applyLocal([
      { op: "add_cast", id: castId, kind: "rig", base: char.id, label: shortLabel(char) },
      { op: "place_actor", id: actorId, scene: scene.id, cast: castId, x: px, y: py, scale: state.project.stage.aspect === "9:16" ? 0.52 : 0.42 },
    ]);
    const actor = activeScene().actors[activeScene().actors.length - 1];
    state.selectedActor = actor.id;
    studio.toast("Placed " + shortLabel(char));
    studio.refresh();
  }

  async function placeSprite(item, x, y, asBackdrop = false) {
    const scene = activeScene();
    const slug = item.slug || item.id;
    if (asBackdrop || item.category === "backgrounds") {
      await studio.applyLocal([{ op: "set_background", scene: scene.id, slug }]);
      studio.toast("Set backdrop");
      return;
    }
    await studio.applyLocal([{
      op: "add_sprite", id: "p_" + Math.random().toString(36).slice(2, 7), scene: scene.id, slug,
      x: x ?? state.project.stage.width * 0.5,
      y: y ?? state.project.stage.height * 0.78,
      scale: 0.55,
    }]);
    studio.toast("Placed " + slug);
  }

  function syncLooks() {
    $("customLooks").checked = $("inspectLooks").checked = state.customLooks;
    $("propQ").placeholder = state.customLooks ? "Search all assets…" : "Search props and backdrops…";
    for (const btn of $("propPills").children) {
      if (["accessories", "clothing"].includes(btn.dataset.kind)) {
        btn.hidden = !state.customLooks;
        if (btn.hidden && state.propKind === btn.dataset.kind) $("propPills").firstElementChild.click();
      }
    }
  }
  $("customLooks").onchange = $("inspectLooks").onchange = event => {
    state.customLooks = event.target.checked;
    syncLooks();
    renderActorInspector();
  };
  syncLooks();

  async function searchProps() {
    const grid = $("propGrid");
    if (!grid) return;
    const q = $("propQ").value.trim();
    const kind = state.propKind || "props";
    grid.innerHTML = "<div class='muted'>Searching…</div>";
    let results = [];
    try {
      if (kind === "accessories") {
        const data = await studio.api("/api/assets/search?kind=accessories&q=" + encodeURIComponent(q) + "&limit=60");
        results = data.results || [];
      } else if (kind === "clothing") {
        const data = await studio.api("/api/assets/search?kind=clothing&q=" + encodeURIComponent(q) + "&limit=60");
        results = data.results || [];
      } else {
        const category = kind === "backdrops" ? "backgrounds" : "props";
        const data = await studio.api("/api/assets/sprites?q=" + encodeURIComponent(q) + "&category=" + category + "&limit=60");
        results = data.results || [];
      }
    } catch (e) {
      if (kind !== state.propKind) return;
      grid.innerHTML = "<div class='muted'>Could not load assets: " + (e.message || e) + "</div>";
      return;
    }
    if (kind !== state.propKind) return;
    grid.innerHTML = "";
    for (const r of results) {
      const card = document.createElement("div");
      card.className = "asset propCard";
      card.draggable = true;
      const img = document.createElement("img");
      if (r.path) img.src = "/assets/rizz/" + r.path;
      else if (r.slug) img.src = "/assets/rizz/assets/" + r.slug.replace(/\.png$/, "") + ".png";
      img.alt = r.name || r.slug || r.id;
      img.loading = "lazy";
      img.onerror = () => { img.removeAttribute("src"); };
      const cap = document.createElement("div");
      cap.className = "cap";
      cap.textContent = r.name || r.slug || r.id;
      card.append(img, cap);
      card.onclick = () => useProp(r);
      card.ondragstart = (e) => {
        e.dataTransfer.setData("application/x-shorts-asset", JSON.stringify({
          kind: r.kind || kind, id: r.id, slug: r.slug, name: r.name, slot: r.slot, path: r.path, category: r.category,
        }));
      };
      grid.appendChild(card);
    }
  }

  async function useProp(r) {
    if (r.kind === "accessory" || r.slot && ACC_SLOTS.includes(r.slot)) {
      if (!state.customLooks) return;
      const actor = selectedActor();
      if (!actor || !actor.cast) return studio.toast("Select a character to equip accessories");
      await studio.applyLocal([{ op: "attach_prop", cast: actor.cast, slot: r.slot, accessory: r.id }]);
      studio.toast("Equipped " + (r.name || r.id));
      return;
    }
    if (r.kind === "clothing" || CLOTH_SLOTS.includes(r.slot)) {
      if (!state.customLooks) return;
      const actor = selectedActor();
      if (!actor || !actor.cast) return studio.toast("Select a character to equip clothing");
      await studio.applyLocal([{ op: "equip_clothing", cast: actor.cast, slot: r.slot, clothing: r.id }]);
      studio.toast("Equipped " + (r.name || r.id));
      return;
    }
    await placeSprite(r, null, null, state.propKind === "backdrops");
  }

  function selectedActor() {
    if (!state.project || !state.selectedActor) return null;
    for (const scene of state.project.scenes) {
      const actor = (scene.actors || []).find((a) => a.id === state.selectedActor);
      if (actor) return actor;
      const prop = (scene.props || []).find((p) => p.id === state.selectedActor);
      if (prop) return prop;
    }
    return null;
  }

  function selectedDialogue() {
    if (!state.selectedActor && !state.selectedAction) return null;
    const id = state.selectedAction || state.selectedActor;
    const hit = findAction(id);
    return hit?.action?.type === "dialogue" ? hit : null;
  }

  function selectedActionHit() {
    if (state.selectedAction) return findAction(state.selectedAction);
    return selectedDialogue();
  }

  function registryIds(kind, fallback) {
    const map = state.registry?.registries?.[kind];
    if (map?.size) return [...map.keys()];
    return fallback;
  }

  function field(box, label, el) {
    const wrap = document.createElement("label");
    wrap.textContent = label;
    wrap.appendChild(el);
    box.appendChild(wrap);
    return el;
  }

  function numberInput(value, onchange, extra = {}) {
    const el = document.createElement("input");
    el.type = extra.type || "number";
    if (extra.step) el.step = extra.step;
    if (extra.min != null) el.min = extra.min;
    if (extra.max != null) el.max = extra.max;
    el.value = value;
    el.onchange = () => onchange(el);
    return el;
  }

  function selectInput(options, value, onchange) {
    const el = document.createElement("select");
    for (const opt of options) {
      const o = document.createElement("option");
      if (typeof opt === "string") { o.value = opt; o.textContent = opt; }
      else { o.value = opt.value; o.textContent = opt.label; }
      el.appendChild(o);
    }
    if (value != null) el.value = value;
    el.onchange = () => onchange(el.value);
    return el;
  }

  function currentMotion(targetId) {
    const beat = activeBeat();
    if (!beat) return null;
    return (beat.actions || []).find((a) => a.type === "motion" && a.target === targetId) || null;
  }

  function currentCamera() {
    const beat = activeBeat();
    if (!beat) return null;
    return (beat.actions || []).find((a) => a.type === "camera") || null;
  }

  function renderActingControls(box, line) {
    let acting;
    try { acting = normalizeActing(line.acting || {}); } catch { acting = { action: "auto", reaction: "auto", intensity: 1 }; }
    const section = document.createElement("fieldset");
    section.className = "inspSection";
    section.id = "inspActing";
    const legend = document.createElement("legend");
    legend.textContent = "Acting";
    section.appendChild(legend);
    const save = (patch) => {
      const next = { ...acting, ...patch };
      const cleared = next.action === "auto" && next.reaction === "auto" && next.intensity === 1;
      acting = next;
      studio.applyLocal([{ op: "set_dialogue", id: line.id, acting: cleared ? null : next }]);
    };
    const options = actingPresets.map((id) => ({ value: id, label: actingLabel(id) }));
    const actionSel = selectInput(options, acting.action, (v) => save({ action: v }));
    actionSel.id = "inspActingAction";
    field(section, "Speaker action", actionSel);
    const reactionSel = selectInput(options, acting.reaction, (v) => save({ reaction: v }));
    reactionSel.id = "inspActingReaction";
    field(section, "Listener reaction", reactionSel);
    const intensity = numberInput(acting.intensity, (el) => save({ intensity: Math.max(0, Math.min(1, Number(el.value))) }), { type: "range", min: "0", max: "1", step: "0.05" });
    intensity.id = "inspActingIntensity";
    const out = document.createElement("span");
    out.className = "muted small";
    out.id = "inspActingIntensityVal";
    out.textContent = Number(acting.intensity).toFixed(2);
    intensity.addEventListener("input", () => { out.textContent = Number(intensity.value).toFixed(2); });
    const wrap = field(section, "Intensity", intensity);
    wrap.appendChild(out);
    const hint = document.createElement("p");
    hint.className = "inspHint";
    hint.textContent = "Presets animate the speaker and the other cast as listeners during this line. Auto leaves a role unchanged.";
    section.appendChild(hint);
    box.appendChild(section);
  }

  function renderDialogueInspector(box, hit) {
    const line = hit.action;
    const title = document.createElement("div");
    title.innerHTML = "<b>Speech bubble</b> · " + line.id;
    box.appendChild(title);
    const ta = document.createElement("textarea");
    ta.id = "inspDialogueText";
    ta.rows = 3;
    ta.value = line.text || "";
    ta.onchange = () => studio.applyLocal([{ op: "set_dialogue", id: line.id, text: ta.value }]);
    field(box, "Text", ta);
    const marks = document.createElement("div");
    marks.className = "row wrap chipRow";
    const wrapSel = (tokenOpen, tokenClose) => {
      const start = ta.selectionStart ?? ta.value.length;
      const end = ta.selectionEnd ?? ta.value.length;
      const inner = ta.value.slice(start, end) || "text";
      ta.value = ta.value.slice(0, start) + tokenOpen + inner + tokenClose + ta.value.slice(end);
      studio.applyLocal([{ op: "set_dialogue", id: line.id, text: ta.value }]);
    };
    for (const [label, open, close] of [
      ["{wave}", "{wave}", "{/wave}"],
      ["{shake}", "{shake}", "{/shake}"],
      ["{bold}", "**", "**"],
      ["{color}", "{color=#f0b429}", "{/color}"],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chipBtn";
      b.textContent = label;
      b.onclick = () => wrapSel(open, close);
      marks.appendChild(b);
    }
    box.appendChild(marks);
    field(box, "Bubble style", selectInput(registryIds("bubbleStyles", BUBBLES), line.bubble || "speech", (v) => {
      studio.applyLocal([{ op: "set_dialogue", id: line.id, bubble: v }]);
    }));
    const speakers = [];
    for (const scene of state.project.scenes) {
      for (const actor of scene.actors || []) {
        const cast = state.project.cast[actor.cast];
        speakers.push({ value: actor.id, label: (cast?.label || actor.id) + " · " + actor.id });
      }
    }
    field(box, "Speaker", selectInput(speakers, line.speaker, (v) => {
      studio.applyLocal([{ op: "set_dialogue", id: line.id, speaker: v }]);
    }));
    renderActingControls(box, line);
    field(box, "Offset X", numberInput(line.offsetX || 0, (el) => studio.applyLocal([{ op: "set_dialogue", id: line.id, offsetX: Number(el.value) }])));
    field(box, "Offset Y", numberInput(line.offsetY || 0, (el) => studio.applyLocal([{ op: "set_dialogue", id: line.id, offsetY: Number(el.value) }])));
    field(box, "Start", numberInput(line.start || 0, (el) => studio.applyLocal([{ op: "update_action", id: line.id, start: Number(el.value) }]), { step: "0.05" }));
    field(box, "Duration", numberInput(line.duration || 1, (el) => studio.applyLocal([{ op: "update_action", id: line.id, duration: Number(el.value) }]), { step: "0.05" }));
    field(box, "Text animation", selectInput(
      [{ value: "typewriter", label: "Typewriter" }, { value: "instant", label: "Instant" }],
      (line.fx || []).includes("typewriter") ? "typewriter" : "instant",
      (v) => studio.applyLocal([{ op: "set_dialogue", id: line.id, fx: v === "typewriter" ? ["typewriter"] : [] }]),
    ));
    const remove = document.createElement("button");
    remove.textContent = "Delete bubble";
    remove.onclick = async () => {
      await studio.applyLocal([{ op: "remove_action", id: line.id }]);
      state.selectedActor = null;
      state.selectedAction = null;
      studio.refresh();
    };
    box.appendChild(remove);
  }

  function renderPropInspector(box, prop) {
    const title = document.createElement("div");
    title.innerHTML = "<b>Prop</b> · " + (prop.slug || prop.id);
    box.appendChild(title);
    field(box, "X", numberInput(Math.round(prop.x), (el) => studio.applyLocal([{ op: "update_actor", id: prop.id, x: Number(el.value) }])));
    field(box, "Y", numberInput(Math.round(prop.y), (el) => studio.applyLocal([{ op: "update_actor", id: prop.id, y: Number(el.value) }])));
    field(box, "Scale", numberInput(prop.scale || 1, (el) => studio.applyLocal([{ op: "scale_actor", id: prop.id, scale: Number(el.value) }]), { type: "range", min: "0.08", max: "2.4", step: "0.01" }));
    field(box, "Rotation", numberInput(prop.rotation || 0, (el) => studio.applyLocal([{ op: "update_actor", id: prop.id, rotation: Number(el.value) }]), { step: "0.01" }));
    field(box, "Opacity", numberInput(prop.opacity ?? 1, (el) => studio.applyLocal([{ op: "update_actor", id: prop.id, opacity: Number(el.value) }]), { type: "range", min: "0", max: "1", step: "0.01" }));
    field(box, "Z-order", numberInput(prop.z ?? 5, (el) => studio.applyLocal([{ op: "update_actor", id: prop.id, z: Number(el.value) }])));
    const motion = currentMotion(prop.id);
    field(box, "Motion start", numberInput(motion?.start || 0, async (el) => {
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, start: Number(el.value) }]);
    }, { step: "0.05" }));
    field(box, "Motion duration", numberInput(motion?.duration || activeBeat()?.duration || 1, async (el) => {
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, duration: Number(el.value) }]);
    }, { step: "0.05" }));
    field(box, "Easing", selectInput(EASES, motion?.ease || "easeInOut", async (v) => {
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, ease: v }]);
      else await studio.applyLocal([{ op: "actor_motion", beat: activeBeat().id, target: prop.id, clip: "idle", ease: v, to: [prop.x, prop.y] }]);
    }));
    const move = document.createElement("button");
    move.textContent = "Add prop motion";
    move.onclick = () => studio.applyLocal([{
      op: "actor_motion", beat: activeBeat().id, target: prop.id, clip: "idle",
      to: [prop.x + 80, prop.y], ease: "easeInOut", duration: 1,
    }]);
    box.appendChild(move);
  }

  function beatStart(scene, beat) {
    let t = sceneStart(scene.id);
    for (const b of scene.beats) {
      if (b.id === beat.id) break;
      t += b.duration;
    }
    return t;
  }

  function renderCameraInspector(box) {
    const beat = activeBeat();
    const scene = activeScene();
    if (!beat || !scene) {
      box.innerHTML = "<div class='muted'>Select a beat, character, prop, or bubble.</div>";
      return;
    }
    const cam = currentCamera();
    // Entering camera state is evaluated from the loaded document, never a stale frame.
    let baseline = { x: state.project.stage.width / 2, y: state.project.stage.height / 2, zoom: 1, rotation: 0 };
    try {
      const frame = evaluate(state.project, beatStart(scene, beat));
      if (frame?.camera) baseline = frame.camera;
    } catch {}
    const to = { ...baseline, ...(cam?.to || {}) };
    const camX = to.x ?? baseline.x;
    const camY = to.y ?? baseline.y;
    const zoom = to.zoom ?? 1;
    const tilt = to.rotation ?? 0;
    const ease = cam?.ease || "easeInOut";
    const baseTo = { x: camX, y: camY, zoom, rotation: tilt };
    const title = document.createElement("div");
    title.innerHTML = "<b>Beat / Camera</b> · " + (beat.name || beat.id);
    box.appendChild(title);
    const status = document.createElement("div");
    status.id = "inspCamStatus";
    status.className = "muted small";
    status.textContent = cam ? ("Camera clip " + cam.id + " · " + cam.move) : "No camera clip in this beat yet";
    box.appendChild(status);
    const patchCam = async (patch) => {
      if (cam) {
        await studio.applyLocal([{ op: "update_action", id: cam.id, to: { ...baseTo, ...(cam.to || {}), ...patch }, ease: cam.ease || "easeInOut" }]);
      } else {
        await studio.applyLocal([{ op: "camera_move", beat: beat.id, move: "static", ease, to: { ...baseTo, ...patch } }]);
      }
    };
    const setMove = async (v) => {
      if (!v) return;
      if (v === "follow") {
        const target = (cam?.move === "follow" && cam.target) || (scene.actors || [])[0]?.id || "";
        if (!target) { studio.toast("Place a character in this scene before using Follow"); studio.refreshInspector(); return; }
        if (cam) await studio.applyLocal([{ op: "update_action", id: cam.id, move: "follow", target }]);
        else await studio.applyLocal([{ op: "camera_follow", beat: beat.id, target, to: baseTo, ease }]);
      } else if (v === "shake") {
        if (cam) await studio.applyLocal([{ op: "update_action", id: cam.id, move: "shake", trauma: cam.trauma ?? 0.7 }]);
        else await studio.applyLocal([{ op: "camera_shake", beat: beat.id, trauma: 0.7 }]);
      } else if (cam) {
        const patch = { move: v };
        if (cam.target) patch.target = null;
        if (cam.trauma) patch.trauma = 0;
        await studio.applyLocal([{ op: "update_action", id: cam.id, ...patch }]);
      } else {
        await studio.applyLocal([{ op: "camera_move", beat: beat.id, move: v, to: baseTo, ease }]);
      }
    };
    const moveOptions = CAMERA_MOVES.slice();
    if (!cam) moveOptions.unshift({ value: "", label: "Add camera move…" });
    else if (!moveOptions.some((m) => m.value === cam.move)) moveOptions.push({ value: cam.move, label: actingLabel(cam.move) });
    const moveSel = selectInput(moveOptions, cam?.move || "", (v) => setMove(v));
    moveSel.id = "inspCamMove";
    field(box, "Camera move", moveSel);
    const hint = document.createElement("p");
    hint.id = "inspCamHint";
    hint.className = "inspHint" + (cam ? "" : " warn");
    hint.textContent = cam
      ? "Editing a camera control updates this single clip; shake intensity stays on it too."
      : "No camera clip in this beat yet. Choosing a move or editing a camera control creates one.";
    box.appendChild(hint);

    const camXEl = numberInput(Math.round(camX), (el) => patchCam({ x: Number(el.value) }));
    camXEl.id = "inspCamX";
    field(box, "Camera X", camXEl);
    const camYEl = numberInput(Math.round(camY), (el) => patchCam({ y: Number(el.value) }));
    camYEl.id = "inspCamY";
    field(box, "Camera Y", camYEl);
    const zoomEl = numberInput(zoom, (el) => patchCam({ zoom: Number(el.value) }), { type: "range", min: "0.6", max: "2.6", step: "0.01" });
    zoomEl.id = "inspCamZoom";
    field(box, "Zoom", zoomEl);
    const tiltEl = numberInput(tilt, (el) => patchCam({ rotation: Number(el.value) }), { step: "0.01" });
    tiltEl.id = "inspCamTilt";
    field(box, "Tilt", tiltEl);

    const followOpts = [{ value: "", label: "None" }];
    for (const actor of scene.actors || []) {
      const cast = state.project.cast[actor.cast];
      followOpts.push({ value: actor.id, label: cast?.label || actor.id });
    }
    const followSel = selectInput(followOpts, cam?.move === "follow" ? (cam.target || "") : "", async (v) => {
      if (!v) {
        if (cam && (cam.move === "follow" || cam.target)) {
          await studio.applyLocal([{ op: "update_action", id: cam.id, move: "static", target: null }]);
        }
        return;
      }
      if (cam) await studio.applyLocal([{ op: "update_action", id: cam.id, move: "follow", target: v }]);
      else await studio.applyLocal([{ op: "camera_follow", beat: beat.id, target: v, to: baseTo, ease }]);
    });
    followSel.id = "inspCamFollow";
    field(box, "Follow character", followSel);

    const shake = numberInput(cam?.trauma ?? (cam?.move === "shake" ? 0.7 : 0), async (el) => {
      const trauma = Math.max(0, Math.min(1.4, Number(el.value)));
      if (cam) {
        const patch = { trauma };
        if (trauma > 0 && cam.move !== "shake") patch.move = "shake";
        else if (trauma === 0 && cam.move === "shake") patch.move = "static";
        await studio.applyLocal([{ op: "update_action", id: cam.id, ...patch }]);
      } else if (trauma > 0) {
        await studio.applyLocal([{ op: "camera_shake", beat: beat.id, trauma }]);
      }
    }, { type: "range", min: "0", max: "1.4", step: "0.05" });
    shake.id = "inspCamShake";
    const shakeOut = document.createElement("span");
    shakeOut.className = "muted small";
    shakeOut.id = "inspCamShakeVal";
    shakeOut.textContent = Number(cam?.trauma ?? 0).toFixed(2);
    shake.addEventListener("input", () => { shakeOut.textContent = Number(shake.value).toFixed(2); });
    const shakeWrap = field(box, "Shake intensity", shake);
    shakeWrap.appendChild(shakeOut);

    const easeSel = selectInput(EASES, ease, async (v) => {
      if (cam) await studio.applyLocal([{ op: "update_action", id: cam.id, ease: v }]);
      else await studio.applyLocal([{ op: "camera_move", beat: beat.id, move: "static", ease: v, to: baseTo }]);
    });
    easeSel.id = "inspCamEase";
    field(box, "Easing", easeSel);

    field(box, "Beat duration", numberInput(beat.duration, (el) => studio.applyLocal([{ op: "update_beat", id: beat.id, duration: Number(el.value), durationLocked: true }]), { step: "0.1" }));
    const transitions = registryIds("transitions", ["cut", "fade", "fade_from_black", "fade_from_white", "wipe", "iris", "crossfade", "whip"]);
    field(box, "Transition", selectInput(transitions, scene.transitionIn?.type || "cut", (v) => {
      studio.applyLocal([{ op: "set_transition", scene: scene.id, transition: v, duration: scene.transitionIn?.duration || 0.6 }]);
    }));
    field(box, "Transition duration", numberInput(scene.transitionIn?.duration || 0.6, (el) => {
      studio.applyLocal([{ op: "set_transition", scene: scene.id, transition: scene.transitionIn?.type || "cut", duration: Number(el.value) }]);
    }, { step: "0.05" }));
  }

  function renderActorInspector() {
    const box = $("actorInspector");
    if (!box) return;
    $("selToolbar")?.classList.toggle("hidden", !state.selectedActor && !state.pickDestination);
    const dialogue = selectedDialogue();
    if (dialogue && (state.selectedActor === dialogue.action.id || state.selectedAction === dialogue.action.id)) {
      box.innerHTML = "";
      renderDialogueInspector(box, dialogue);
      return;
    }
    const actionHit = selectedActionHit();
    if (actionHit && actionHit.action.type === "camera") {
      box.innerHTML = "";
      renderCameraInspector(box);
      return;
    }
    const actor = selectedActor();
    if (!actor) {
      box.innerHTML = "";
      renderCameraInspector(box);
      $("selToolbar")?.classList.add("hidden");
      return;
    }
    $("selToolbar")?.classList.remove("hidden");
    const isProp = !actor.cast;
    if (isProp) {
      box.innerHTML = "";
      renderPropInspector(box, actor);
      return;
    }
    const cast = actor.cast ? state.project.cast[actor.cast] : null;
    box.innerHTML = "";
    const title = document.createElement("div");
    title.innerHTML = "<b>" + (cast?.label || actor.slug || actor.id) + "</b> · " + actor.id;
    box.appendChild(title);

    if (cast) {
      const name = document.createElement("input");
      name.id = "inspName";
      name.value = cast.label || "";
      name.onchange = () => studio.applyLocal([{ op: "update_cast", id: actor.cast, label: name.value }]);
      field(box, "Display name", name);
    }
    const x = numberInput(Math.round(actor.x), (el) => studio.applyLocal([{ op: "move_actor", target: actor.id, x: Number(el.value), y: actor.y }]));
    x.id = "inspX";
    field(box, "X", x);
    const y = numberInput(Math.round(actor.y), (el) => studio.applyLocal([{ op: "move_actor", target: actor.id, x: actor.x, y: Number(el.value) }]));
    y.id = "inspY";
    field(box, "Y", y);
    const scale = numberInput(actor.scale || 0.42, (el) => studio.applyLocal([{ op: "scale_actor", id: actor.id, scale: Number(el.value) }]), { type: "range", min: "0.12", max: "1.2", step: "0.01" });
    scale.id = "inspScale";
    field(box, "Scale", scale);
    const face = document.createElement("div");
    face.className = "row";
    for (const dir of ["L", "R"]) {
      const b = document.createElement("button");
      b.textContent = "Face " + dir;
      b.onclick = () => studio.applyLocal([{ op: "flip_actor", target: actor.id, flip: dir === "L" }]);
      face.appendChild(b);
    }
    box.appendChild(face);
    field(box, "Z-order", numberInput(actor.z ?? 10, (el) => studio.applyLocal([{ op: "update_actor", id: actor.id, z: Number(el.value) }])));
    const clip = selectInput(CLIPS.map((c) => ({ value: c, label: c === "apose" ? "A-Pose" : c })), currentMotion(actor.id)?.clip || "idle", (v) => {
      const motion = currentMotion(actor.id);
      if (motion) studio.applyLocal([{ op: "update_action", id: motion.id, clip: v }]);
      else studio.applyLocal([{ op: "actor_motion", beat: activeBeat().id, target: actor.id, clip: v }]);
    });
    clip.id = "inspClip";
    field(box, "Animation clip", clip);
    const viseme = selectInput(VISEMES, "neutral", (v) => {
      studio.applyLocal([{ op: "set_expression", beat: activeBeat().id, target: actor.id, viseme: v }]);
    });
    viseme.id = "inspViseme";
    field(box, "Mouth shape (viseme)", viseme);
    const actingTip = document.createElement("p");
    actingTip.className = "inspHint";
    actingTip.textContent = "Mouth shapes set the viseme. Select a speech bubble clip on the timeline to direct Acting presets: speaker action, listener reaction and intensity.";
    box.appendChild(actingTip);
    const motion = currentMotion(actor.id);
    const toX = numberInput(motion?.to?.[0] ?? actor.x, async (el) => {
      const toY = motion?.to?.[1] ?? actor.y;
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, to: [Number(el.value), toY] }]);
      else await studio.applyLocal([{ op: "move_actor", target: actor.id, beat: activeBeat().id, to: [Number(el.value), toY], clip: "walk" }]);
    });
    toX.id = "inspToX";
    field(box, "Motion target X", toX);
    const toY = numberInput(motion?.to?.[1] ?? actor.y, async (el) => {
      const tx = motion?.to?.[0] ?? actor.x;
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, to: [tx, Number(el.value)] }]);
      else await studio.applyLocal([{ op: "move_actor", target: actor.id, beat: activeBeat().id, to: [tx, Number(el.value)], clip: "walk" }]);
    });
    toY.id = "inspToY";
    field(box, "Motion target Y", toY);
    const ease = selectInput(EASES, motion?.ease || "easeInOut", async (v) => {
      if (motion) await studio.applyLocal([{ op: "update_action", id: motion.id, ease: v }]);
      else await studio.applyLocal([{ op: "actor_motion", beat: activeBeat().id, target: actor.id, clip: "walk", ease: v, to: [actor.x, actor.y] }]);
    });
    ease.id = "inspEase";
    field(box, "Easing", ease);
    const pick = document.createElement("button");
    pick.id = "pickDestBtn";
    pick.textContent = state.pickDestination ? "Click the stage…" : "Pick Destination on Canvas";
    pick.onclick = () => {
      state.pickDestination = true;
      studio.toast("Click the stage to set the walk destination");
      studio.draw();
    };
    box.appendChild(pick);

    if (hasMods(cast)) {
      const clear = document.createElement("button");
      clear.textContent = "Clear mods across scenes";
      clear.onclick = () => {
        const ops = [];
        for (const slot of Object.keys(cast.accessories || {})) ops.push({ op: "attach_prop", cast: actor.cast, slot, clear: true });
        for (const slot of Object.keys(cast.clothing || {})) ops.push({ op: "equip_clothing", cast: actor.cast, slot, clear: true });
        // update_cast merges slots, so explicitly reset each override to inherit the base.
        const parts = Object.fromEntries(Object.keys(cast.parts || {}).map(slot => [slot, null]));
        if (Object.keys(parts).length) ops.push({ op: "update_cast", id: actor.cast, parts });
        return studio.applyLocal(ops);
      };
      box.appendChild(clear);
    }
    if (state.customLooks && cast) {
      for (const [group, kind, id] of [["Accessories", "accessory", "inspAccessory"], ["Clothing", "clothing", "inspClothing"]]) {
        const items = (state.catalog?.[group.toLowerCase()] || []).slice(0, 80);
        const options = items.map(item => ({ value: item.id, label: item.name + " · " + item.slot }));
        options.unshift({ value: "", label: `Equip ${kind}…` });
        const select = selectInput(options, "", value => {
          const item = items.find(x => x.id === value);
          if (item) return useProp({ ...item, kind });
        });
        select.id = id;
        field(box, group, select);
      }
    }

    const actions = document.createElement("div");
    actions.className = "row wrap";
    const walk = document.createElement("button");
    walk.id = "addWalkBtn";
    walk.textContent = "Move / Walk To";
    walk.onclick = async () => {
      const destX = Math.min(state.project.stage.width - 80, actor.x + 280);
      await studio.applyLocal([{ op: "move_actor", target: actor.id, beat: activeBeat().id, to: [destX, actor.y], clip: "walk" }]);
    };
    const bubble = document.createElement("button");
    bubble.id = "addBubbleBtn";
    bubble.textContent = "Add Speech Bubble";
    bubble.onclick = () => openBubbleForm(actor);
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.onclick = async () => {
      await studio.applyLocal([{ op: "remove_actor", id: actor.id }]);
      state.selectedActor = null;
      studio.refresh();
    };
    actions.append(walk, bubble, remove);
    box.appendChild(actions);
    const form = document.createElement("div");
    form.id = "bubbleForm";
    form.className = "hidden";
    box.appendChild(form);
  }

  function openBubbleForm(actor) {
    const form = $("bubbleForm");
    if (!form) return;
    form.classList.remove("hidden");
    form.innerHTML = "";
    const text = document.createElement("textarea");
    text.id = "bubbleText";
    text.rows = 2;
    text.placeholder = "Dialogue line";
    const style = document.createElement("select");
    style.id = "bubbleStyle";
    for (const b of registryIds("bubbleStyles", BUBBLES)) {
      const o = document.createElement("option");
      o.value = b; o.textContent = b;
      style.appendChild(o);
    }
    const add = document.createElement("button");
    add.id = "confirmBubble";
    add.className = "primary";
    add.textContent = "Add to beat";
    add.onclick = async () => {
      const line = text.value.trim() || "Hello!";
      await studio.applyLocal([{
        op: "add_dialogue", beat: activeBeat().id, speaker: actor.id, text: line, bubble: style.value,
      }]);
      studio.toast("Added dialogue");
    };
    form.append(text, style, add);
  }

  function hitTest(world) {
    const frame = state.lastFrame;
    if (!frame) return null;
    const drawables = [
      ...(frame.props || []).map((p) => ({ item: p, bounds: propBounds(p), z: p.z ?? 5 })),
      ...(frame.actors || []).map((a) => ({ item: a, bounds: actorBounds(a), z: a.z ?? 10 })),
    ].sort((a, b) => b.z - a.z);
    for (const d of drawables) {
      const b = d.bounds;
      if (world.x >= b.x && world.x <= b.x + b.w && world.y >= b.y && world.y <= b.y + b.h) return d.item;
    }
    return null;
  }

  function liveDialogue(id) {
    const hit = findAction(id);
    return hit?.action || null;
  }

  function positionInlineEditor(bubble) {
    const editor = $("inlineBubbleEditor");
    const canvas = $("stage");
    if (!editor || !canvas || !bubble) return;
    const rect = canvas.getBoundingClientRect();
    const wrap = canvas.parentElement.getBoundingClientRect();
    const sx = rect.width / canvas.width;
    const sy = rect.height / canvas.height;
    editor.style.left = (rect.left - wrap.left + bubble.layout.x * sx) + "px";
    editor.style.top = (rect.top - wrap.top + bubble.layout.y * sy) + "px";
    editor.style.width = Math.max(120, bubble.layout.w * sx) + "px";
    editor.style.height = Math.max(48, bubble.layout.h * sy) + "px";
  }

  function openInlineEditor(bubble) {
    const editor = $("inlineBubbleEditor");
    if (!editor) return;
    state.inlineEdit = bubble.id;
    editor.classList.remove("hidden");
    editor.value = bubble.text || "";
    positionInlineEditor(bubble);
    editor.focus();
    editor.select();
  }

  async function commitInlineEditor(save) {
    const editor = $("inlineBubbleEditor");
    if (!editor || editor.classList.contains("hidden")) return;
    const id = state.inlineEdit;
    const text = editor.value;
    editor.classList.add("hidden");
    state.inlineEdit = null;
    if (save && id) await studio.applyLocal([{ op: "set_dialogue", id, text }]);
    else studio.draw();
  }

  function bindCanvas() {
    const canvas = $("stage");
    const wrap = canvas.parentElement;
    wrap.addEventListener("dragover", (e) => { e.preventDefault(); });
    wrap.addEventListener("drop", async (e) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/x-shorts-asset");
      if (!raw || !state.lastFrame) return;
      const asset = JSON.parse(raw);
      const screen = canvasPoint(canvas, e);
      const world = screenToWorld(screen, state.lastFrame.camera, state.project.stage);
      if (asset.kind === "character") {
        const char = (state.catalog.characters || []).find((c) => c.id === asset.id) || asset;
        await placeCharacter(char, world.x, world.y);
      } else {
        await placeSprite(asset, world.x, world.y, asset.category === "backgrounds" || state.propKind === "backdrops");
      }
    });

    const onDown = (e) => {
      if (state.playing || !state.lastFrame) return;
      if (e.target === $("inlineBubbleEditor")) return;
      if (state.inlineEdit) { commitInlineEditor(true); return; }
      e.preventDefault();
      const screen = canvasPoint(canvas, e);
      const world = screenToWorld(screen, state.lastFrame.camera, state.project.stage);

      if (state.pickDestination && state.selectedActor) {
        const actor = selectedActor();
        if (actor) {
          const motion = currentMotion(actor.id);
          const ops = motion
            ? [{ op: "update_action", id: motion.id, to: [world.x, world.y] }]
            : [{ op: "move_actor", target: actor.id, beat: activeBeat().id, to: [world.x, world.y], clip: "walk" }];
          state.pickDestination = false;
          studio.applyLocal(ops);
        }
        return;
      }

      if (state.selectedActor && hitRotate(state.overlayBox, screen)) {
        const prop = selectedActor();
        if (prop && !prop.cast) {
          drag.mode = "rotate";
          drag.id = prop.id;
          drag.origRot = prop.rotation || 0;
          drag.cx = state.overlayBox.x + state.overlayBox.w / 2;
          drag.cy = state.overlayBox.y + state.overlayBox.h / 2;
          if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
          return;
        }
      }
      if (state.selectedActor && hitHandle(state.overlayBox, screen)) {
        const item = selectedActor();
        if (!item) return;
        drag.mode = "scale";
        drag.id = item.id;
        drag.start = screen;
        drag.origScale = item.scale || (item.cast ? 0.42 : 1);
        if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
        return;
      }

      const bubble = hitBubble(screen);
      if (bubble) {
        state.selectedActor = bubble.id;
        state.selectedAction = bubble.id;
        drag.mode = "bubble";
        drag.id = bubble.id;
        drag.start = screen;
        const line = liveDialogue(bubble.id);
        drag.origOX = line?.offsetX || 0;
        drag.origOY = line?.offsetY || 0;
        if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
        studio.showTab("inspect");
        studio.revealInspector?.();
        studio.refreshInspector?.();
        studio.draw();
        return;
      }

      const hit = hitTest(world);
      if (hit) {
        state.selectedActor = hit.id;
        state.selectedAction = currentMotion(hit.id)?.id || null;
        drag.mode = "move";
        drag.id = hit.id;
        drag.startWorld = world;
        drag.origX = hit.x;
        drag.origY = hit.y;
        if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
        studio.showTab("inspect");
        studio.revealInspector?.();
        studio.refreshInspector?.();
        studio.draw();
      } else {
        state.selectedActor = null;
        state.selectedAction = null;
        state.inspectorFocus = "beat";
        studio.showTab("inspect");
        studio.revealInspector?.();
        studio.refreshInspector?.();
        studio.draw();
      }
    };
    const onMove = (e) => {
      if (!drag.mode || !state.project) return;
      const screen = canvasPoint(canvas, e);
      const world = screenToWorld(screen, state.lastFrame.camera, state.project.stage);
      if (drag.mode === "bubble") {
        const line = liveDialogue(drag.id);
        if (!line) return;
        line.offsetX = drag.origOX + (screen.x - drag.start.x);
        line.offsetY = drag.origOY + (screen.y - drag.start.y);
        studio.draw();
        return;
      }
      const actor = selectedActor();
      if (!actor) return;
      if (drag.mode === "move") {
        const snapped = snapPoint(drag.origX + (world.x - drag.startWorld.x), drag.origY + (world.y - drag.startWorld.y), state.project.stage);
        actor.x = snapped.x;
        actor.y = snapped.y;
        state.snapGuides = snapped.guides;
      } else if (drag.mode === "scale") {
        const dy = screen.y - drag.start.y;
        const max = actor.cast ? 1.4 : 2.6;
        actor.scale = Math.max(0.08, Math.min(max, drag.origScale + dy / 400));
      } else if (drag.mode === "rotate") {
        actor.rotation = Math.atan2(screen.y - drag.cy, screen.x - drag.cx) + Math.PI / 2;
      }
      studio.draw();
    };
    const onUp = async () => {
      if (!drag.mode) return;
      const mode = drag.mode;
      const id = drag.id;
      drag.mode = null;
      state.snapGuides = null;
      if (mode === "bubble") {
        const line = liveDialogue(id);
        if (!line) return;
        const ox = line.offsetX || 0, oy = line.offsetY || 0;
        line.offsetX = drag.origOX; line.offsetY = drag.origOY;
        if (ox !== drag.origOX || oy !== drag.origOY) {
          await studio.applyLocal([{ op: "set_dialogue", id, offsetX: ox, offsetY: oy }]);
        } else studio.draw();
        return;
      }
      const actor = selectedActor();
      if (!actor) return;
      if (mode === "move") {
        const x = actor.x, y = actor.y;
        actor.x = drag.origX; actor.y = drag.origY;
        if (x !== drag.origX || y !== drag.origY) await studio.applyLocal([{ op: "move_actor", target: actor.id, x, y }]);
        else studio.draw();
      } else if (mode === "scale") {
        const scale = actor.scale;
        actor.scale = drag.origScale;
        await studio.applyLocal([{ op: "scale_actor", id: actor.id, scale }]);
      } else if (mode === "rotate") {
        const rotation = actor.rotation || 0;
        actor.rotation = drag.origRot;
        await studio.applyLocal([{ op: "update_actor", id: actor.id, rotation }]);
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("dblclick", (e) => {
      if (state.playing || !state.lastFrame) return;
      const screen = canvasPoint(canvas, e);
      const bubble = hitBubble(screen);
      if (!bubble) return;
      e.preventDefault();
      state.selectedActor = bubble.id;
      state.selectedAction = bubble.id;
      openInlineEditor(bubble);
      studio.refreshInspector?.();
    });
    // Pointer-free selection: Enter/Space cycles cast and props, Escape clears.
    canvas.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        state.selectedActor = null;
        state.selectedAction = null;
        state.pickDestination = false;
        studio.refresh();
        return;
      }
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      if (state.playing || !state.project) return;
      const scene = activeScene();
      const items = [...(scene?.actors || []), ...(scene?.props || [])];
      if (!items.length) { studio.toast("No characters or props on stage yet"); return; }
      const index = items.findIndex((a) => a.id === state.selectedActor);
      const next = items[(index + 1) % items.length];
      state.selectedActor = next.id;
      state.selectedAction = currentMotion(next.id)?.id || null;
      state.pickDestination = false;
      state.inspectorFocus = "actor";
      studio.showTab("inspect");
      studio.revealInspector?.();
      studio.refresh();
      studio.toast("Selected " + (state.project.cast[next.cast]?.label || next.slug || next.id));
    });
    const editor = $("inlineBubbleEditor");
    if (editor) {
      editor.addEventListener("keydown", (e) => {
        if (e.key === "Escape") { e.preventDefault(); commitInlineEditor(false); }
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); commitInlineEditor(true); }
      });
      editor.addEventListener("blur", () => commitInlineEditor(true));
    }
  }

  function renderDirectorChrome() {
    const chips = $("directorChips");
    if (chips && !chips.dataset.ready) {
      chips.dataset.ready = "1";
      for (const text of DIRECTOR_CHIPS) {
        const b = document.createElement("button");
        b.className = "promptChip";
        b.type = "button";
        b.textContent = text;
        b.onclick = () => studio.quickPrompt(text);
        chips.appendChild(b);
      }
    }
    const ctxBox = $("stageContext");
    if (ctxBox && state.project) {
      const snap = studio.liveContext().snapshot;
      ctxBox.textContent = snap.activeScene?.name + " · " + (snap.cast.length) + " cast · beat " + (snap.activeBeat?.id || "?")
        + (snap.selected ? " · selected " + (snap.selected.name || snap.selected.id) : "");
    }
  }

  function renderWelcome(show) {
    if (show) studio.showDialog?.("welcome");
    else studio.hideDialog?.("welcome");
  }

  async function createFromTemplate(id) {
    await studio.createProject(id);
    renderWelcome(false);
    localStorage.setItem("shorts.started", "1");
  }

  function bindChrome() {
    const openTemplates = () => {
      renderWelcome(false);
      studio.showDialog?.("templateModal");
    };
    $("newShortBtn").onclick = openTemplates;
    $("closeTemplates").onclick = () => studio.hideDialog?.("templateModal");
    $("welcomeNew").onclick = openTemplates;
    $("welcomeDemo").onclick = async () => {
      renderWelcome(false);
      localStorage.setItem("shorts.started", "1");
      await studio.loadProjectId("demo_coffee");
    };
    $("welcomeOpen") && ($("welcomeOpen").onclick = () => {
      renderWelcome(false);
      localStorage.setItem("shorts.started", "1");
      $("projectPick")?.focus();
      studio.toast("Pick a saved project from the Project menu");
    });
    $("templateGrid").onclick = async (e) => {
      const btn = e.target.closest("[data-template]");
      if (!btn) return;
      studio.hideDialog?.("templateModal");
      await createFromTemplate(btn.dataset.template);
    };
    $("castQ").addEventListener("input", renderCastBrowser);
    $("castBody").onchange = renderCastBrowser;
    $("castPills").onclick = (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.castGroup = btn.dataset.group || "";
      for (const b of $("castPills").children) {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      }
      renderCastBrowser();
    };
    $("randomCast").onclick = () => {
      const chars = (state.catalog.characters || []).filter((c) => c.id.startsWith("rigchar_") && (!state.castGroup || c.group === state.castGroup));
      const pick = chars[Math.floor(Math.random() * chars.length)];
      if (pick) placeCharacter(pick);
    };
    $("propSearch").onclick = searchProps;
    $("propQ").addEventListener("keydown", (e) => { if (e.key === "Enter") searchProps(); });
    $("propPills").onclick = (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.propKind = btn.dataset.kind;
      for (const b of $("propPills").children) {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      }
      searchProps();
    };
    $("selFlip").onclick = () => state.selectedActor && studio.applyLocal([{ op: "flip_actor", target: state.selectedActor }]);
    $("selRemove").onclick = () => studio.deleteSelected?.();
    $("selBubble").onclick = () => { const a = selectedActor(); if (a) { studio.showTab("inspect"); studio.revealInspector?.(); openBubbleForm(a); } };
    $("selWalk").onclick = () => $("addWalkBtn")?.click();
    $("selPickDest") && ($("selPickDest").onclick = () => {
      if (!selectedActor()?.cast) return studio.toast("Select a character first");
      state.pickDestination = true;
      studio.toast("Click the stage to set the walk destination");
    });
  }

  studio.renderAuthoring = () => {
    if (!state.selectedScene && state.project) state.selectedScene = state.project.scenes[0].id;
    if (!state.selectedBeat && state.project) state.selectedBeat = activeScene()?.beats[0]?.id || null;
    renderScenes();
    renderCastBrowser();
    renderActorInspector();
    renderDirectorChrome();
    studio.renderCastList?.();
  };
  studio.renderActorInspector = renderActorInspector;
  studio.selectScene = selectScene;
  studio.placeCharacter = placeCharacter;
  studio.selectClip = (action, info) => {
    state.selectedAction = action.id;
    state.selectedBeat = info.beat.id;
    state.selectedScene = info.scene.id;
    if (action.type === "dialogue") state.selectedActor = action.id;
    else if (action.target) state.selectedActor = action.target;
    else if (action.speaker) state.selectedActor = action.speaker;
    else {
      state.selectedActor = null;
      state.inspectorFocus = action.type;
    }
    studio.showTab("inspect");
    studio.revealInspector?.();
    studio.refresh();
  };
  studio.addClip = async (kind) => {
    const beat = activeBeat();
    const scene = activeScene();
    if (!beat || !scene) return;
    const actor = selectedActor();
    const speaker = actor?.cast ? actor.id : scene.actors?.[0]?.id;
    if (kind === "motion") {
      const target = actor?.id || speaker;
      if (!target) return studio.toast("Place a character or prop first");
      await studio.applyLocal([{ op: "actor_motion", beat: beat.id, target, clip: actor?.cast ? "walk" : "idle", to: actor ? [actor.x + 120, actor.y] : undefined, duration: 1.2, ease: "easeInOut" }]);
    } else if (kind === "dialogue") {
      if (!speaker) return studio.toast("Place a character first");
      await studio.applyLocal([{ op: "add_dialogue", beat: beat.id, speaker, text: "New line", bubble: "speech" }]);
    } else if (kind === "camera") {
      const existing = currentCamera();
      if (existing) {
        state.selectedAction = existing.id;
        state.selectedActor = null;
        studio.showTab("inspect");
        studio.revealInspector?.();
        studio.toast("This beat already has one camera clip — edit it in the inspector");
        studio.refresh();
        return;
      }
      await studio.applyLocal([{ op: "camera_move", beat: beat.id, move: "push_in", to: { x: state.project.stage.width / 2, y: state.project.stage.height / 2, zoom: 1.25 } }]);
      const created = currentCamera();
      if (created) { state.selectedAction = created.id; state.selectedActor = null; }
      studio.showTab("inspect");
      studio.revealInspector?.();
      studio.refresh();
    } else if (kind === "transition") {
      await studio.applyLocal([{ op: "set_transition", scene: scene.id, transition: "fade", duration: 0.6 }]);
    } else if (kind === "fx") {
      await studio.applyLocal([{ op: "add_fx", beat: beat.id, fx: "vignette", params: { strength: 0.35 } }]);
    }
  };
  studio.duplicateSelectedClip = async () => {
    if (!state.selectedAction) return studio.toast("Select a clip first");
    await studio.applyLocal([{ op: "duplicate_action", id: state.selectedAction }]);
  };
  studio.deleteSelectedClip = async () => {
    if (!state.selectedAction) return studio.toast("Select a clip first");
    await studio.applyLocal([{ op: "remove_action", id: state.selectedAction }]);
    state.selectedAction = null;
    studio.refresh();
  };
  studio.deleteSelected = async () => {
    if (state.selectedAction && findAction(state.selectedAction)?.action.type === "dialogue") {
      await studio.applyLocal([{ op: "remove_action", id: state.selectedAction }]);
      state.selectedActor = null;
      state.selectedAction = null;
      studio.refresh();
      return;
    }
    if (state.selectedActor && selectedActor()) {
      await studio.applyLocal([{ op: "remove_actor", id: state.selectedActor }]);
      state.selectedActor = null;
      studio.refresh();
      return;
    }
    if (state.selectedAction) await studio.deleteSelectedClip();
  };
  studio.nudgeSelected = async (dx, dy) => {
    const dialogue = selectedDialogue();
    if (dialogue && state.selectedActor === dialogue.action.id) {
      await studio.applyLocal([{
        op: "set_dialogue", id: dialogue.action.id,
        offsetX: (dialogue.action.offsetX || 0) + dx,
        offsetY: (dialogue.action.offsetY || 0) + dy,
      }]);
      return;
    }
    const actor = selectedActor();
    if (!actor) return;
    await studio.applyLocal([{ op: "move_actor", target: actor.id, x: actor.x + dx, y: actor.y + dy }]);
  };
  studio.overlayExtras = () => {
    const extras = { guides: state.snapGuides || null, motionPath: null };
    if (state.playing) return extras;
    const actor = selectedActor();
    const motion = actor ? currentMotion(actor.id) : null;
    if (actor && motion?.to) extras.motionPath = { from: { x: actor.x, y: actor.y }, to: { x: motion.to[0], y: motion.to[1] } };
    if (state.pickDestination && actor) extras.motionPath = extras.motionPath || { from: { x: actor.x, y: actor.y }, to: { x: actor.x, y: actor.y } };
    return extras;
  };

  bindChrome();
  bindCanvas();
  const pills = $("castPills");
  pills.innerHTML = "";
  for (const [id, label] of CHAR_GROUPS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.group = id;
    b.textContent = label;
    b.setAttribute("aria-pressed", id ? "false" : "true");
    if (!id) b.classList.add("active");
    pills.appendChild(b);
  }
  const body = $("castBody");
  body.innerHTML = "";
  for (const t of BODY_TYPES) {
    const o = document.createElement("option");
    o.value = t; o.textContent = t || "All body types";
    body.appendChild(o);
  }
  const started = localStorage.getItem("shorts.started");
  const params = new URLSearchParams(location.search);
  renderWelcome(!started && !params.get("room"));
  searchProps();
}
