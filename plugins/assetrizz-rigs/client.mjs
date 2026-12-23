export default function registerPlugin(api) {
  api.registerAssetSource({
    id: "assetrizz-rigs",
    kinds: ["character", "accessory", "clothing"],
    async search(query, filters = {}) {
      const u = new URL("/api/assets/characters", location.origin);
      const expanded = String(query || "")
        .replace(/\b(wizard|mage|sorcerer)\b/gi, "wizard mage fantasy robe")
        .replace(/\b(astronaut|cosmonaut)\b/gi, "astronaut aviation retrofuturist techwear")
        .replace(/\b(barista|chef|waiter)\b/gi, "$& culinary cafe");
      if (expanded) u.searchParams.set("q", expanded);
      for (const [k, v] of Object.entries(filters)) if (v) u.searchParams.set(k, v);
      const data = await fetch(u).then((r) => r.json());
      return data.results || data.characters || [];
    },
    thumbnail(ref) {
      const id = ref.base || ref.id;
      return "/assets/rizz/assets/characters/" + encodeURIComponent(id) + "/thumb.webp";
    },
  });
}
