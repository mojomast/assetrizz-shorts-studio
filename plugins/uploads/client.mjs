export default function registerPlugin(api) {
  api.registerAssetSource({
    id: "uploads",
    kinds: ["image", "audio"],
    async search() { return []; },
    resolve(ref) { return ref.url; },
  });
}
