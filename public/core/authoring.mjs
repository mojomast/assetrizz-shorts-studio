import { actorBounds, propBounds, screenToWorld, worldToScreen } from "./render.mjs";
import { stageSnapshot } from "/lib/stage-context.mjs";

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

export function bindAuthoring(studio) {
  const { $, state } = studio;
  const drag = { mode: null };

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
      name.className = "sceneName";
      name.textContent = scene.name;
      name.onclick = () => selectScene(scene.id);
      const tools = document.createElement("span");
      tools.className = "sceneTools";
      const mk = (label, title, fn) => {
        const b = document.createElement("button");
        b.textContent = label;
        b.title = title;
        b.onclick = (e) => { e.stopPropagation(); fn(); };
        return b;
      };
      tools.append(
        mk("✎", "Rename", async () => {
          const next = prompt("Scene name", scene.name);
          if (next) await studio.applyLocal([{ op: "update_scene", id: scene.id, name: next }]);
        }),
        mk("⧉", "Duplicate", async () => {
          await studio.applyLocal([{ op: "duplicate_scene", id: scene.id }]);
        }),
        mk("←", "Move left", async () => {
          if (i === 0) return;
          const order = state.project.scenes.map((s) => s.id);
          [order[i - 1], order[i]] = [order[i], order[i - 1]];
          await studio.applyLocal([{ op: "reorder_scenes", order }]);
        }),
        mk("→", "Move right", async () => {
          if (i === state.project.scenes.length - 1) return;
          const order = state.project.scenes.map((s) => s.id);
          [order[i + 1], order[i]] = [order[i], order[i + 1]];
          await studio.applyLocal([{ op: "reorder_scenes", order }]);
        }),
        mk("✕", "Delete", async () => {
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
    state.time = sceneStart(id);
    studio.refresh();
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
      img.src = "/assets/rizz/assets/characters/" + encodeURIComponent(c.id) + "/thumb.webp";
      img.alt = c.name || c.id;
      img.loading = "lazy";
      img.onerror = () => { img.removeAttribute("src"); img.alt = ""; };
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
      grid.innerHTML = "<div class='muted'>Could not load assets: " + (e.message || e) + "</div>";
      return;
    }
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
      const actor = selectedActor();
      if (!actor || !actor.cast) return studio.toast("Select a character to equip accessories");
      await studio.applyLocal([{ op: "attach_prop", cast: actor.cast, slot: r.slot, accessory: r.id }]);
      studio.toast("Equipped " + (r.name || r.id));
      return;
    }
    if (r.kind === "clothing" || CLOTH_SLOTS.includes(r.slot)) {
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

  function renderActorInspector() {
    const box = $("actorInspector");
    if (!box) return;
    const actor = selectedActor();
    if (!actor) {
      box.innerHTML = "<div class='muted'>Click a character or prop on the canvas.</div>";
      $("selToolbar")?.classList.add("hidden");
      return;
    }
    $("selToolbar")?.classList.remove("hidden");
    const isProp = !actor.cast;
    const cast = actor.cast ? state.project.cast[actor.cast] : null;
    box.innerHTML = "";
    const title = document.createElement("div");
    title.innerHTML = "<b>" + (cast?.label || actor.slug || actor.id) + "</b> · " + actor.id;
    box.appendChild(title);

    const field = (label, el) => {
      const wrap = document.createElement("label");
      wrap.textContent = label;
      wrap.appendChild(el);
      box.appendChild(wrap);
    };
    if (cast) {
      const name = document.createElement("input");
      name.id = "inspName";
      name.value = cast.label || "";
      name.onchange = () => studio.applyLocal([{ op: "update_cast", id: actor.cast, label: name.value }]);
      field("Display name", name);
    }
    const x = document.createElement("input");
    x.id = "inspX"; x.type = "number"; x.value = Math.round(actor.x);
    x.onchange = () => studio.applyLocal([{ op: "move_actor", target: actor.id, x: Number(x.value), y: actor.y }]);
    field("X", x);
    const y = document.createElement("input");
    y.id = "inspY"; y.type = "number"; y.value = Math.round(actor.y);
    y.onchange = () => studio.applyLocal([{ op: "move_actor", target: actor.id, x: actor.x, y: Number(y.value) }]);
    field("Y", y);
    const scale = document.createElement("input");
    scale.id = "inspScale"; scale.type = "range"; scale.min = "0.12"; scale.max = "1.2"; scale.step = "0.01";
    scale.value = actor.scale || 0.42;
    scale.onchange = () => studio.applyLocal([{ op: "scale_actor", id: actor.id, scale: Number(scale.value) }]);
    field("Scale", scale);
    const z = document.createElement("input");
    z.type = "number"; z.value = actor.z ?? 10;
    z.onchange = () => studio.applyLocal([{ op: "update_actor", id: actor.id, z: Number(z.value) }]);
    field("Z layer", z);

    if (!isProp) {
      const face = document.createElement("div");
      face.className = "row";
      for (const dir of ["L", "R"]) {
        const b = document.createElement("button");
        b.textContent = "Face " + dir;
        b.onclick = () => studio.applyLocal([{ op: "flip_actor", target: actor.id, flip: dir === "L" }]);
        face.appendChild(b);
      }
      box.appendChild(face);
      const clip = document.createElement("select");
      clip.id = "inspClip";
      for (const c of CLIPS) {
        const o = document.createElement("option");
        o.value = c; o.textContent = c === "apose" ? "A-Pose" : c;
        clip.appendChild(o);
      }
      clip.onchange = () => studio.applyLocal([{ op: "actor_motion", beat: activeBeat().id, target: actor.id, clip: clip.value }]);
      field("Animation", clip);
      const vis = document.createElement("select");
      for (const v of VISEMES) {
        const o = document.createElement("option");
        o.value = v; o.textContent = v;
        vis.appendChild(o);
      }
      vis.onchange = () => studio.applyLocal([{ op: "set_expression", beat: activeBeat().id, target: actor.id, viseme: vis.value }]);
      field("Expression / viseme", vis);

      const acc = document.createElement("select");
      acc.innerHTML = "<option value=''>Equip accessory…</option>";
      for (const a of (state.catalog?.accessories || []).slice(0, 80)) {
        const o = document.createElement("option");
        o.value = a.id; o.textContent = a.name + " · " + a.slot;
        acc.appendChild(o);
      }
      acc.onchange = () => {
        const item = (state.catalog.accessories || []).find((x) => x.id === acc.value);
        if (item) studio.applyLocal([{ op: "attach_prop", cast: actor.cast, slot: item.slot, accessory: item.id }]);
      };
      field("Accessories", acc);
      const cloth = document.createElement("select");
      cloth.innerHTML = "<option value=''>Equip clothing…</option>";
      for (const c of (state.catalog?.clothing || []).slice(0, 80)) {
        const o = document.createElement("option");
        o.value = c.id; o.textContent = c.name + " · " + c.slot;
        cloth.appendChild(o);
      }
      cloth.onchange = () => {
        const item = (state.catalog.clothing || []).find((x) => x.id === cloth.value);
        if (item) studio.applyLocal([{ op: "equip_clothing", cast: actor.cast, slot: item.slot, clothing: item.id }]);
      };
      field("Clothing", cloth);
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
    form.classList.remove("hidden");
    form.innerHTML = "";
    const text = document.createElement("textarea");
    text.id = "bubbleText";
    text.rows = 2;
    text.placeholder = "Dialogue line";
    const style = document.createElement("select");
    style.id = "bubbleStyle";
    for (const b of BUBBLES) {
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
      e.preventDefault();
      const screen = canvasPoint(canvas, e);
      if (state.selectedActor && hitHandle(state.overlayBox, screen)) {
        const actor = selectedActor();
        if (!actor) return;
        drag.mode = "scale";
        drag.id = actor.id;
        drag.start = screen;
        drag.origScale = actor.scale || 0.42;
        if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
        return;
      }
      const world = screenToWorld(screen, state.lastFrame.camera, state.project.stage);
      const hit = hitTest(world);
      if (hit) {
        state.selectedActor = hit.id;
        drag.mode = "move";
        drag.id = hit.id;
        drag.startWorld = world;
        drag.origX = hit.x;
        drag.origY = hit.y;
        if (e.pointerId != null) canvas.setPointerCapture?.(e.pointerId);
        studio.refreshInspector?.();
        studio.draw();
      } else {
        state.selectedActor = null;
        studio.refreshInspector?.();
        studio.draw();
      }
    };
    const onMove = (e) => {
      if (!drag.mode || !state.project) return;
      const screen = canvasPoint(canvas, e);
      const world = screenToWorld(screen, state.lastFrame.camera, state.project.stage);
      const actor = selectedActor();
      if (!actor) return;
      if (drag.mode === "move") {
        actor.x = drag.origX + (world.x - drag.startWorld.x);
        actor.y = drag.origY + (world.y - drag.startWorld.y);
      } else if (drag.mode === "scale") {
        const dy = screen.y - drag.start.y;
        actor.scale = Math.max(0.12, Math.min(1.4, drag.origScale + dy / 400));
      }
      studio.draw();
    };
    const onUp = async () => {
      if (!drag.mode) return;
      const actor = selectedActor();
      const mode = drag.mode;
      drag.mode = null;
      if (!actor) return;
      if (mode === "move") {
        const x = actor.x, y = actor.y;
        actor.x = drag.origX; actor.y = drag.origY;
        await studio.applyLocal([{ op: "move_actor", target: actor.id, x, y }]);
      } else if (mode === "scale") {
        const scale = actor.scale;
        actor.scale = drag.origScale;
        await studio.applyLocal([{ op: "scale_actor", id: actor.id, scale }]);
      }
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("pointerup", onUp);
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
    $("welcome")?.classList.toggle("hidden", !show);
  }

  async function createFromTemplate(id) {
    await studio.createProject(id);
    renderWelcome(false);
    localStorage.setItem("shorts.started", "1");
  }

  function bindChrome() {
    const openTemplates = () => {
      $("welcome")?.classList.add("hidden");
      $("templateModal").classList.remove("hidden");
    };
    $("newShortBtn").onclick = openTemplates;
    $("closeTemplates").onclick = () => $("templateModal").classList.add("hidden");
    $("welcomeNew").onclick = openTemplates;
    $("welcomeDemo").onclick = async () => {
      renderWelcome(false);
      localStorage.setItem("shorts.started", "1");
      await studio.loadProjectId("demo_coffee");
    };
    $("templateGrid").onclick = async (e) => {
      const btn = e.target.closest("[data-template]");
      if (!btn) return;
      $("templateModal").classList.add("hidden");
      await createFromTemplate(btn.dataset.template);
    };
    $("castQ").addEventListener("input", renderCastBrowser);
    $("castBody").onchange = renderCastBrowser;
    $("castPills").onclick = (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      state.castGroup = btn.dataset.group || "";
      for (const b of $("castPills").children) b.classList.toggle("active", b === btn);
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
      for (const b of $("propPills").children) b.classList.toggle("active", b === btn);
      searchProps();
    };
    $("selFlip").onclick = () => state.selectedActor && studio.applyLocal([{ op: "flip_actor", target: state.selectedActor }]);
    $("selRemove").onclick = () => state.selectedActor && studio.applyLocal([{ op: "remove_actor", id: state.selectedActor }]).then(() => { state.selectedActor = null; studio.refresh(); });
    $("selBubble").onclick = () => { const a = selectedActor(); if (a) { studio.showTab("inspect"); openBubbleForm(a); } };
    $("selWalk").onclick = () => $("addWalkBtn")?.click();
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

  bindChrome();
  bindCanvas();
  const pills = $("castPills");
  pills.innerHTML = "";
  for (const [id, label] of CHAR_GROUPS) {
    const b = document.createElement("button");
    b.dataset.group = id;
    b.textContent = label;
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
