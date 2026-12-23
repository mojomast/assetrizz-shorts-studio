// Headless AssetRizz image preload for @napi-rs/canvas export.
import { retrieveRuntimeFile } from './runtime.mjs';
import { collectEpisodeAssetPaths, setAssetImage } from '../../public/core/assetrizz-images.mjs';

export async function preloadEpisodeAssetsHeadless(episode, options = {}) {
  const { loadImage } = await import('@napi-rs/canvas');
  const paths = collectEpisodeAssetPaths(episode);
  for (const rel of paths) {
    try {
      const hit = await retrieveRuntimeFile(rel, options);
      const image = await loadImage(hit.file);
      setAssetImage(rel, image);
    } catch {
      setAssetImage(rel, null);
    }
  }
  return paths;
}
