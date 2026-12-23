import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createAssetService } from './assets.mjs';
import { prepareCast } from '../public/core/tv-rigs.mjs';
import { resolveAssetRoots, PINNED_ASSETRIZZ_COMMIT } from '../lib/assetrizz/availability.mjs';
import { resolveRigRoot } from '../lib/rig-catalog.mjs';

export function rigPath(rel){
  return typeof rel==='string'&&!rel.includes('..')&&/^assets\/(characters|clothing|accessories|shared)\/[a-zA-Z0-9_.\-/]+\.(webp|png|jpg|jpeg|json)$/.test(rel);
}

export async function prepareRenderCast(episode){
  if(!episode.rigs?.some(Boolean)) return;
  const {createCanvas,loadImage}=await import('@napi-rs/canvas');
  const roots=resolveAssetRoots();
  const assets=createAssetService({
    cacheDir:roots.cacheDir||join(process.env.DATA_DIR||'data','asset-cache'),
    pinSha:process.env.ASSETRIZZ_SHA||PINNED_ASSETRIZZ_COMMIT,
    root:resolveRigRoot()||roots.characterRigRoot,
    staticRoot:roots.staticRoot,
  });
  const files=new Map();
  async function bytes(rel){
    if(!rigPath(rel))throw Error('Invalid rig resource');
    if(!files.has(rel))files.set(rel,assets.fetchCached(rel).then(({file})=>readFile(file)));
    return files.get(rel);
  }
  const io={createCanvas,
    async loadJson(rel){try{return JSON.parse(await bytes(rel))}catch{return null}},
    async loadImage(rel){try{return await loadImage(await bytes(rel))}catch{return null}},
    catalog:episode.rigs.some(s=>s?.accessories||s?.clothing)?await assets.loadCatalog():null
  };
  const {errors}=await prepareCast(episode,io);
  if(errors.length)throw Error('AssetRizz preflight: '+errors.join('; '));
}
