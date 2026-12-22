// One vocabulary for reducer edits, discovery and native function arguments.
import { applyOps } from "./reducer.mjs";
import { ASPECTS, findAction, findActor, findBeat } from "./schema.mjs";

const numbers = new Set("duration start at fps x y scale z rotation opacity gain trauma offsetX offsetY index".split(" "));
const flags = new Set("flip clear on keep keepId letterbox durationLocked".split(" "));
const records = new Set("parts accessories params project transitionIn acting".split(" "));
const lists = new Set("actors props beats scenes actions patch".split(" "));
function field(key, name) {
  if (key === "aspect") return { type: "string", enum: Object.keys(ASPECTS) };
  if (key === "fps") return { type: "number", enum: [24, 30, 60] };
  if (numbers.has(key)) return { type: "number" };
  if (flags.has(key)) return { type: "boolean" };
  if (records.has(key) || (key === "background" && name !== "set_stage") || (key === "clothing" && name !== "equip_clothing")) return { type: "object" };
  if (lists.has(key)) return { type: "array", items: { type: "object" } };
  if (key === "order") return { type: "array", items: { type: "string" } };
  if (key === "to" && name.startsWith("camera_")) return { type: "object", properties: { x: { type: "number" }, y: { type: "number" }, zoom: { type: "number" }, rotation: { type: "number" } } };
  if (key === "to" && name === "update_action") return { type: ["array", "object"], items: { type: "number" } };
  if (key === "to") return { type: "array", items: { type: "number" }, minItems: 2 };
  if (key === "fx" && name !== "add_fx") return { type: "array", items: { type: "string" } };
  if (["hop", "bounce"].includes(key)) return { type: ["boolean", "number"] };
  if (["ref", "voice"].includes(key)) return { type: ["string", "object"] };
  return { type: "string" };
}

export const capabilities = [];
function define(names, group, description, required = "", optional = "") {
  for (const name of names.split(" ")) {
    const keys = `${required} ${optional}`.trim().split(/ +/).filter(Boolean);
    capabilities.push({ name, group, description, native: !["patch", "replace_project", "new_project"].includes(name),
      parameters: { type: "object", additionalProperties: false, required: required ? required.split(" ") : [],
        properties: Object.fromEntries(keys.map(k => [k, field(k, name)])) } });
  }
}
define("new_project", "project", "Reset the current document.", "", "title aspect");
define("replace_project", "project", "Replace content, retaining document identity.", "project", "keepId");
define("patch", "project", "Edit document values by JSON pointer.", "patch");
define("set_title", "project", "Rename this short.", "title");
define("set_stage", "project", "Set frame aspect, frame rate or backdrop.", "", "aspect fps background letterbox");
define("letterbox", "project", "Toggle cinema bars.", "on");
define("add_audio", "project", "Place an audio reference at a time in seconds.", "ref", "start gain");
const cast = "kind source base slug parts accessories clothing flip label";
define("add_cast random_cast", "cast", "Create a reusable character before placing an actor.", "", `id ${cast}`);
define("update_cast", "cast", "Restyle a character across scenes.", "id", cast);
define("remove_cast", "cast", "Delete a cast definition.", "id");
define("attach_prop", "cast", "Equip an accessory or clear its slot.", "cast slot", "accessory clear");
define("equip_clothing", "cast", "Dress a character or clear its clothing slot.", "cast slot", "clothing clear");
define("set_voice", "cast", "Assign a voice to a cast member.", "cast voice");
define("append_scenes", "scene", "Append scene documents in order.", "scenes");
define("add_scene", "scene", "Insert a new scene at an optional index.", "", "id name index background actors props beats transitionIn");
define("update_scene", "scene", "Edit scene name, layers or incoming transition.", "id", "name background transitionIn");
define("remove_scene", "scene", "Delete a scene except the last one.", "id");
define("duplicate_scene", "scene", "Copy a scene and remap its IDs.", "id");
define("reorder_scenes", "scene", "Order scenes by ID.", "order");
define("set_background", "scene", "Set scene image or clear it. Color and gradient affect the entire stage.", "scene", "slug clear color gradient");
define("set_transition", "scene", "Set an incoming transition in seconds.", "scene transition", "duration params");
define("add_beat", "beat", "Insert a timed beat in a scene.", "scene", "id index duration actions durationLocked");
define("update_beat", "beat", "Rename or retime a beat in seconds.", "id", "name duration durationLocked");
define("remove_beat", "beat", "Delete a beat except the last one.", "id");
define("duplicate_beat", "beat", "Copy a beat and its actions.", "id");
define("split_beat", "beat", "Split a beat at a time in seconds.", "id at");
define("reorder_beats", "beat", "Order beats by ID within a scene.", "scene order");
const pose = "id x y scale z flip";
define("place_actor", "actor", "Place a cast member in stage pixels.", "scene cast", pose);
define("add_sprite", "actor", "Place a static prop in stage pixels.", "scene slug", `${pose} ref`);
define("update_actor", "actor", "Edit initial actor or prop transform.", "id", "x y scale z flip rotation opacity cast");
define("scale_actor", "actor", "Resize an actor.", "id scale");
define("set_actor_z", "actor", "Set actor stacking order.", "id z");
define("remove_actor", "actor", "Remove an actor and its actions.", "id");
define("flip_actor", "actor", "Mirror an actor horizontally.", "id", "flip");
const timing = "start duration";
define("move_actor", "actor", "Move immediately or animate within a beat.", "target", `beat to x y clip ease ${timing}`);
define("actor_motion", "action", "Animate a target using a motion clip.", "beat target", `id clip ease to hop bounce ${timing}`);
define("set_expression", "action", "Schedule a facial expression.", "beat target", `expression viseme ${timing}`);
define("add_dialogue", "action", "Schedule speech by actor ID.", "beat speaker text", `id bubble fx anchor keep acting ${timing}`);
const line = `text bubble speaker fx offsetX offsetY at acting ${timing}`;
define("set_dialogue", "action", "Edit a dialogue action by ID.", "id", line);
define("remove_dialogue", "action", "Delete a dialogue action.", "id");
define("update_action", "action", "Edit action timing in seconds or its animation parameters.", "id", `${line} ease clip to scale rotation opacity trauma move shot target params viseme`);
define("remove_action", "action", "Delete any action by ID.", "id");
define("duplicate_action", "action", "Clone an action in its beat.", "id");
define("camera_shot camera_move", "action", "Frame a shot or animate the camera.", "beat", `move shot target to ease ${timing}`);
define("camera_follow", "action", "Track an actor in a beat.", "beat target", `ease ${timing}`);
define("camera_shake", "action", "Apply camera shake with trauma intensity.", "beat", `trauma ${timing}`);
define("add_fx", "action", "Add a timed effect to a beat.", "beat fx", `params ${timing}`);
define("remove_fx", "action", "Delete an effect action.", "id");

const byName = new Map(capabilities.map(c => [c.name, c]));
export function nativeTools() {
  return capabilities.filter(c => c.native).map(({ name, description, parameters }) =>
    ({ type: "function", function: { name, description, parameters } }));
}

const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
const reserved = key => key === "prototype" || Object.hasOwn(Object.prototype, key);
function check(ok, message) { if (!ok) throw new Error(message); }
function safeData(value, depth = 0) {
  check(depth < 64, "edit too deeply nested");
  if (typeof value === "number") check(Number.isFinite(value), "non-finite number");
  if (value && typeof value === "object") {
    check(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype, "expected JSON object");
    for (const [key, item] of Object.entries(value)) {
      check(!reserved(key), "unsafe object key");
      safeData(item, depth + 1);
    }
  }
}
function matches(v, schema) {
  if (Array.isArray(schema.type)) return schema.type.some(type => matches(v, { ...schema, type }));
  if (schema.enum) return schema.enum.includes(v);
  if (schema.type === "array") return Array.isArray(v) && v.length >= (schema.minItems || 0) && v.every(i => matches(i, schema.items));
  if (schema.type === "object") return object(v) && Object.entries(schema.properties || {}).every(([k, s]) => !Object.hasOwn(v, k) || matches(v[k], s));
  return typeof v === schema.type;
}

export function toolCallToOp(call) {
  const { name, arguments: args, input } = call.function || call;
  const def = byName.get(name);
  check(def?.native, "unknown or restricted tool");
  const data = typeof args === "string" ? JSON.parse(args) : args ?? input;
  check(object(data), "expected tool arguments");
  safeData(data);
  const { properties, required } = def.parameters;
  for (const key of required) check(Object.hasOwn(data, key) && data[key] !== "", `missing ${key}`);
  for (const [k, v] of Object.entries(data)) check(Object.hasOwn(properties, k) && matches(v, properties[k]), `invalid ${k}`);
  return { op: name, ...data };
}

// Legacy ops allow aliases and optional scene defaults. Never let a misspelled
// explicit scene fall through to the reducer's first-scene convenience default.
function validate(project, op) {
  const name = op?.op || op?.type;
  const def = byName.get(name);
  check(object(op) && def, `unknown op ${name}`);
  safeData(op);
  for (const key of ["id", "target", "scene", "beat", "cast", "slot", "speaker"]) {
    if (op[key] != null) check(typeof op[key] === "string" && op[key] && !reserved(op[key]), `invalid ${key}`);
  }
  for (const [k, schema] of Object.entries(def.parameters.properties)) {
    if (op[k] != null && (numbers.has(k) || flags.has(k) || lists.has(k) || ["aspect", "order", "title", "text", "project"].includes(k))) {
      check(matches(op[k], schema), `invalid ${k}`);
    }
  }
  if (op.scene != null) check(project.scenes.some(s => s.id === op.scene), "unknown scene");
  if (op.beat != null) check(findBeat(project, op.beat), "unknown beat");
  if (name === "remove_scene") check(project.scenes.some(s => s.id === op.id), "unknown scene");
  if (["update_cast", "remove_cast", "attach_prop", "equip_clothing", "set_voice"].includes(name)) {
    const id = name.endsWith("_cast") ? op.id : op.cast;
    check(id && Object.hasOwn(project.cast, id) && object(project.cast[id]), "unknown cast");
  }
  if (name === "replace_project") check(object(op.project) && op.keepId !== false, "replacement must preserve identity");
  if (name === "set_title") check(typeof op.title === "string" && op.title.trim(), "missing title");
  if (name === "append_scenes") check(op.scenes?.length, "missing scenes");
  if (name === "add_dialogue") check(typeof op.text === "string", "missing text");
  if (["set_dialogue", "remove_dialogue", "remove_fx"].includes(name) && op.id) {
    check(findAction(project, op.id)?.action.type === (name === "remove_fx" ? "fx" : "dialogue"), "wrong action type");
  }
  const action = op.id && findAction(project, op.id);
  if (action && op.beat) check(action.beat.id === op.beat, "action outside beat");
  const scene = op.beat ? findBeat(project, op.beat).scene : action?.scene;
  for (const actor of [op.speaker, op.target]) {
    if (actor && scene) check(findActor(project, actor)?.scene === scene, "actor outside action scene");
  }
  if (name === "patch") {
    const patch = op.patch || op.ops;
    check(Array.isArray(patch) && patch.length > 0 && patch.length <= 128, "invalid patch");
    for (const p of patch) {
      check(["add", "replace", "remove"].includes(p.op) && (p.op === "remove" || Object.hasOwn(p, "value")), "invalid patch op");
      check(typeof p.path === "string" && /^\/(title|stage|scenes|cast|audio)(\/|$)/.test(p.path), "protected patch path");
      const keys = p.path.slice(1).split("/").map(s => s.replace(/~1/g, "/").replace(/~0/g, "~"));
      check(keys.length < 48 && keys.every(k => k && !reserved(k) && !Object.hasOwn(Array.prototype, k) && !Object.hasOwn(String.prototype, k) && !Object.hasOwn(Number.prototype, k) && !(/^\d+$/.test(k) && Number(k) > 10000)), "unsafe patch path");
    }
  }
}

// Compare everything *outside* the permitted subtree after each operation.
// This catches indirect effects such as set_background changing stage color.
function outside(project, scope) {
  if (scope == null || scope === "project") return null;
  check(object(scope) && Object.keys(scope).length && Object.entries(scope).every(([k,v]) => ["sceneId", "beatId"].includes(k) && typeof v === "string" && v), "invalid scope");
  const scene = scope.sceneId ? project.scenes.find(s => s.id === scope.sceneId) : findBeat(project, scope.beatId)?.scene;
  check(scene && (!scope.beatId || scene.beats.some(b => b.id === scope.beatId)), "unknown scope");
  const scenes = project.scenes.map(s => s !== scene ? s : !scope.beatId ? s.id :
    { ...s, beats: s.beats.map(b => b.id === scope.beatId ? b.id : b) });
  return JSON.stringify({ ...project, scenes, meta: { ...project.meta, revision: 0 } });
}

export function applyValidatedOps(project, ops, { scope, reducer = applyOps } = {}) {
  let current = project;
  const warnings = [], assigned = [];
  try {
    check(Array.isArray(ops) && ops.length > 0 && ops.length <= 128, "expected 1–128 ops");
    const boundary = outside(project, scope);
    for (const op of ops) {
      validate(current, op);
      const result = reducer(current, [op], { partial: false });
      check(result.ok, result.error);
      current = result.project;
      check(current.id === project.id && outside(current, scope) === boundary, "edit outside scope");
      warnings.push(...(result.warnings || []));
      assigned.push(...(result.assigned || []));
    }
    return { ok: true, project: current, applied: ops, assigned, warnings };
  } catch (e) {
    return { ok: false, project, applied: [], assigned: [], warnings: [], error: e.message, errors: [e.message] };
  }
}
