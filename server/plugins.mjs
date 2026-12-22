import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRegistry, topoSort } from "../lib/plugin-registry.mjs";

export async function loadServerPlugins({ root, registry, enabledFile, extras }) {
  const dir = path.join(root, "plugins");
  const enabled = JSON.parse(await fsp.readFile(enabledFile, "utf8"));
  const order = enabled.plugins || [];
  const manifests = [];
  for (const id of order) {
    const manPath = path.join(dir, id, "plugin.json");
    if (!fs.existsSync(manPath)) {
      console.warn("plugin missing:", id);
      continue;
    }
    const manifest = JSON.parse(await fsp.readFile(manPath, "utf8"));
    manifests.push(manifest);
  }
  const sorted = topoSort(manifests);
  for (const manifest of sorted) {
    const cfg = enabled.config?.[manifest.id] || {};
    registry.remember(manifest);
    if (!manifest.server) continue;
    const modUrl = pathToFileURL(path.join(dir, manifest.id, manifest.server)).href;
    const mod = await import(modUrl);
    const register = mod.default || mod.registerPlugin;
    if (typeof register !== "function") throw new Error("plugin " + manifest.id + " has no registerPlugin");
    await register(registry.makeApi(manifest, cfg, { side: "server", log: extras?.log || console.log, ...extras }));
  }
  await registry.emit("onBoot");
  return sorted;
}

export function matchRoute(routes, method, pathname) {
  for (const r of routes) {
    if (r.method !== method) continue;
    if (r.path === pathname) return { route: r, params: {} };
    if (r.path.endsWith("/*") && pathname.startsWith(r.path.slice(0, -1))) return { route: r, params: {} };
  }
  return null;
}
