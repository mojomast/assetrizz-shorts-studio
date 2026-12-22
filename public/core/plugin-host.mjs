import { createRegistry } from "/lib/plugin-registry.mjs";

export async function loadClientPlugins() {
  const registry = createRegistry();
  const data = await fetch("/api/plugins").then((r) => r.json());
  for (const manifest of data.plugins || []) {
    registry.remember(manifest);
    if (!manifest.client) continue;
    const mod = await import("/plugins/" + manifest.id + "/" + manifest.client);
    const register = mod.default || mod.registerPlugin;
    if (typeof register !== "function") throw new Error("plugin " + manifest.id + " has no registerPlugin");
    await register(registry.makeApi(manifest, manifest.config || {}, { side: "client" }));
  }
  await registry.emit("onBoot");
  return registry;
}
