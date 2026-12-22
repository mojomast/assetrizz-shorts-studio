// Shared plugin registry used by the Node host and (via the same shape) the browser host.
// Plugins call registerPlugin(api); the API exposes registries, never core internals.

export const HOOKS = [
  "onBoot", "onProjectLoad", "onBeforeOp", "onAfterOp", "onEvaluate",
  "onBeforeRenderFrame", "onAfterRenderFrame", "onPromptBuild", "onAgentBlock",
  "onExportStart", "onExportProgress", "onExportEnd", "onRoomJoin",
];

export function createRegistry() {
  const registries = {
    assetSources: new Map(),
    bubbleStyles: new Map(),
    textAnimators: new Map(),
    transitions: new Map(),
    cameraMoves: new Map(),
    screenFX: new Map(),
    motions: new Map(),
    agentActions: new Map(),
    exporters: new Map(),
    panels: new Map(),
    transports: new Map(),
    providers: new Map(),
  };
  const routes = [];
  const hooks = new Map(HOOKS.map((h) => [h, []]));
  const tags = new Set(["stage_script", "stage_action", "scene_patch", "stage_query", "memory_update"]);
  const plugins = [];

  function put(map, id, value, kind) {
    if (!id) throw new Error(kind + " requires an id");
    map.set(id, value);
  }

  function makeApi(manifest, config, extras = {}) {
    const api = {
      manifest,
      config: config || {},
      side: extras.side || "server",
      extras,
      registerAssetSource(def) { put(registries.assetSources, def.id, def, "asset source"); },
      registerBubbleStyle(def) { put(registries.bubbleStyles, def.id, def, "bubble style"); },
      registerTextAnimator(def) { put(registries.textAnimators, def.id, def, "text animator"); },
      registerTransition(def) { put(registries.transitions, def.id, def, "transition"); },
      registerCameraMove(def) { put(registries.cameraMoves, def.id, def, "camera move"); },
      registerScreenFX(def) { put(registries.screenFX, def.id, def, "screen FX"); },
      registerMotion(def) { put(registries.motions, def.id, def, "motion"); },
      registerAgentAction(def) {
        if (!def?.name) throw new Error("agent action requires a name");
        registries.agentActions.set(def.name, def);
      },
      registerExporter(def) { put(registries.exporters, def.id, def, "exporter"); },
      registerPanel(def) { put(registries.panels, def.id, def, "panel"); },
      registerTransport(def) { put(registries.transports, def.id, def, "transport"); },
      registerProvider(def) { put(registries.providers, def.id, def, "provider"); },
      registerRoute(method, path, handler) {
        routes.push({ method: String(method || "GET").toUpperCase(), path, handler, plugin: manifest.id });
      },
      registerTag(name) { if (name) tags.add(String(name)); },
      on(hook, fn) {
        if (!hooks.has(hook)) hooks.set(hook, []);
        hooks.get(hook).push({ plugin: manifest.id, fn });
      },
      log(...args) { extras.log?.("[plugin " + manifest.id + "]", ...args); },
    };
    return api;
  }

  async function emit(hook, ...args) {
    const list = hooks.get(hook) || [];
    let current = args[0];
    for (const h of list) {
      const result = await h.fn(...args);
      if (hook === "onBeforeOp" && result === false) return false;
      if (hook === "onBeforeOp" && result && typeof result === "object") {
        args[0] = result;
        current = result;
      }
    }
    return hook === "onBeforeOp" ? current : undefined;
  }

  function snapshot() {
    const ids = (m) => [...m.keys()];
    return {
      plugins: plugins.map((p) => p.manifest),
      assetSources: ids(registries.assetSources),
      bubbleStyles: ids(registries.bubbleStyles),
      textAnimators: ids(registries.textAnimators),
      transitions: ids(registries.transitions),
      cameraMoves: ids(registries.cameraMoves),
      screenFX: ids(registries.screenFX),
      motions: ids(registries.motions),
      agentActions: [...registries.agentActions.values()].map((a) => ({
        name: a.name, description: a.description, schema: a.schema || {}, examples: a.examples || [],
      })),
      exporters: ids(registries.exporters),
      panels: ids(registries.panels),
      transports: ids(registries.transports),
      providers: ids(registries.providers),
      tags: [...tags],
    };
  }

  function compileActionPrompt() {
    const lines = ["## Stage actions", "Emit one JSON object per <stage_action> block. Address entities by stable id.", ""];
    for (const a of registries.agentActions.values()) {
      lines.push("### " + a.name);
      if (a.description) lines.push(a.description);
      if (a.schema) lines.push("Schema: " + JSON.stringify(a.schema));
      if (a.examples?.length) lines.push("Examples: " + a.examples.map((e) => JSON.stringify(e)).join(" | "));
      if (a.promptSnippet) lines.push(a.promptSnippet);
      lines.push("");
    }
    const catalog = (label, map) => {
      if (!map.size) return;
      lines.push("## " + label);
      lines.push([...map.keys()].join(", "));
      lines.push("");
    };
    catalog("Bubble styles", registries.bubbleStyles);
    catalog("Text animators", registries.textAnimators);
    catalog("Transitions", registries.transitions);
    catalog("Camera moves", registries.cameraMoves);
    catalog("Screen FX", registries.screenFX);
    catalog("Motions", registries.motions);
    return lines.join("\n");
  }

  return {
    registries, routes, hooks, tags, plugins,
    makeApi, emit, snapshot, compileActionPrompt,
    remember(manifest) { plugins.push({ manifest }); },
  };
}

export function topoSort(manifests) {
  const byId = new Map(manifests.map((m) => [m.id, m]));
  const seen = new Set();
  const temp = new Set();
  const out = [];
  function visit(id) {
    if (seen.has(id)) return;
    if (temp.has(id)) throw new Error("plugin dependency cycle at " + id);
    const m = byId.get(id);
    if (!m) throw new Error("missing plugin dependency: " + id);
    temp.add(id);
    for (const d of m.depends || []) visit(d);
    temp.delete(id);
    seen.add(id);
    out.push(m);
  }
  for (const m of manifests) visit(m.id);
  return out;
}
