export default function registerPlugin(api) {
  const assets = api.extras?.assets;
  api.registerAssetSource({
    id: "assetrizz-rigs",
    kinds: ["character", "accessory", "clothing"],
    async search(query, filters = {}) {
      if (!assets) return [];
      if (filters.kind === "accessory") return assets.searchAccessories(query, filters);
      if (filters.kind === "clothing") return assets.searchClothing(query, filters);
      const results = await assets.searchCharacters(query, filters);
      const q = String(query || "").toLowerCase();
      const ordinary = /\b(barista|chef|waiter|waitress|detective|resident|human)\b/.test(q) && !/\b(robot|alien|monster|wizard|witch)\b/.test(q);
      return results
        .map(item => {
          let score = item.score ?? 0;
          const hay = [item.id, item.name, item.group, item.theme, ...(item.tags || [])].join(" ").toLowerCase();
          if (ordinary && item.group && item.group !== "human") score -= 40;
          if (/\b(wizard|mage|witch)\b/.test(q) && /\b(fantasy|witch|lich|fae|robe)\b/.test(hay)) score += 12;
          if (/\b(astronaut|space)\b/.test(q) && /\b(aviation|retrofuturist|techwear|cyberpunk)\b/.test(hay)) score += 10;
          if (/\bearly 20s|trainee|intern\b/.test(q) && /\b(8[0-9]|7[0-9])-year-old\b/.test(hay)) score -= 20;
          return { ...item, score };
        })
        .sort((a, b) => b.score - a.score);
    },
  });
}
