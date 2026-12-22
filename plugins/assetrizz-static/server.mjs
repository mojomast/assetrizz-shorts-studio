export default function registerPlugin(api) {
  const assets = api.extras?.assets;
  api.registerAssetSource({
    id: "assetrizz-static",
    kinds: ["sprite", "background", "prop", "vfx"],
    async search(query, filters = {}) {
      return assets ? assets.searchSprites(query, filters) : [];
    },
  });
}
