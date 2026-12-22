export default function registerPlugin(api) {
  api.registerAssetSource({
    id: "assetrizz-static",
    kinds: ["sprite", "background", "prop", "vfx"],
    async search(query, filters = {}) {
      const u = new URL("/api/assets/sprites", location.origin);
      if (query) u.searchParams.set("q", query);
      for (const [k, v] of Object.entries(filters)) if (v) u.searchParams.set(k, v);
      const data = await fetch(u).then((r) => r.json());
      return data.results || [];
    },
    thumbnail(ref) {
      const slug = ref.slug || ref.id;
      return "/assets/rizz/assets/" + slug.replace(/\.png$/, "") + ".png";
    },
  });
}
