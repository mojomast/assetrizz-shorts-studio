export default function registerPlugin(api) {
  const assets = api.extras?.assets;
  api.registerAssetSource({
    id: "assetrizz-rigs",
    kinds: ["character", "accessory", "clothing"],
    async search(query, filters = {}) {
      if (!assets) return [];
      if (filters.kind === "accessory") return assets.searchAccessories(query, filters);
      if (filters.kind === "clothing") return assets.searchClothing(query, filters);
      return assets.searchCharacters(query, filters);
    },
  });
}
