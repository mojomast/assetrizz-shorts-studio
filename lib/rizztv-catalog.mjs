// Build and resolve the RizzTV theater catalog from repo content plus optional media.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FEATURED, FILMS, HOLIDAY, ORDER, ORIGINALS, SERIES } from "../public/rizztv/catalog.mjs";

const ROOT = path.dirname(fileURLToPath(new URL("../package.json", import.meta.url)));

export function rizztvPaths(options = {}) {
  const root = options.root || ROOT;
  return {
    root,
    content: options.contentDir || path.join(root, "content", "rizztv"),
    media: options.mediaDir || process.env.RIZZTV_MEDIA_DIR || path.join(root, "data", "rizztv-media"),
    publicDir: path.join(root, "public"),
  };
}

function readJson(file, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function exists(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

export function resolveTheaterFile(rel, options = {}) {
  const paths = rizztvPaths(options);
  const clean = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
  if (!clean || clean.includes("..")) return null;
  const candidates = [
    path.join(paths.media, clean),
    path.join(paths.content, clean),
    path.join(paths.publicDir, clean),
  ];
  for (const file of candidates) {
    if (file.startsWith(paths.media) || file.startsWith(paths.content) || file.startsWith(paths.publicDir)) {
      if (exists(file)) return file;
    }
  }
  return null;
}

function mediaFlags(movie, options) {
  const chapters = (movie.chapters || []).map((chapter) => {
    const audio = chapter.audio ? !!resolveTheaterFile(chapter.audio, options) : false;
    const data = chapter.data ? !!resolveTheaterFile(chapter.data, options) : movie.type === "commercials";
    return { ...chapter, audioAvailable: audio, dataAvailable: data };
  });
  return {
    ...movie,
    chapters,
    coverAvailable: movie.cover ? !!resolveTheaterFile(movie.cover, options) : false,
    backdropAvailable: movie.backdrop ? !!resolveTheaterFile(movie.backdrop, options) : false,
    castSheetAvailable: movie.castSheet ? !!resolveTheaterFile(movie.castSheet, options) : false,
    playable: chapters.every((chapter) => chapter.dataAvailable) && (movie.type === "commercials" || chapters.some((chapter) => chapter.audioAvailable) || true),
  };
}

export function loadSourceManifest(options = {}) {
  const paths = rizztvPaths(options);
  const manifest = readJson(path.join(paths.content, "movies", "manifest.json"));
  if (!manifest?.movies) throw new Error("RizzTV catalog source is missing content/rizztv/movies/manifest.json");
  return manifest;
}

export function loadAdsManifest(options = {}) {
  const paths = rizztvPaths(options);
  return readJson(path.join(paths.content, "ads", "manifest.json"), { ads: [] });
}

export function buildTheaterManifest(options = {}) {
  const source = loadSourceManifest(options);
  const ads = loadAdsManifest(options);
  const movies = source.movies.map((movie) => mediaFlags(movie, options));
  const adsWithMedia = (ads.ads || []).map((ad) => ({
    ...ad,
    audioAvailable: ad.audio ? !!resolveTheaterFile(ad.audio, options) : false,
  }));
  return {
    title: source.title || "RizzTV",
    engine: source.engine || "RizzTV tv-stage Canvas2D (live)",
    movies,
    browse: { featured: FEATURED, holiday: HOLIDAY, films: FILMS, series: SERIES, originals: ORIGINALS, order: ORDER },
    media: {
      moviesWithAudio: movies.filter((movie) => movie.chapters.some((chapter) => chapter.audioAvailable)).length,
      adsWithAudio: adsWithMedia.filter((ad) => ad.audioAvailable).length,
      optionalMediaDir: rizztvPaths(options).media,
    },
    ads: { ...ads, ads: adsWithMedia },
  };
}

export function theaterFileCandidates(urlPath) {
  const clean = decodeURIComponent(String(urlPath || "")).replace(/^\/+/, "");
  if (clean === "movies/manifest.json" || clean === "ads/manifest.json") return [clean];
  if (/^(movies|ads|assets)\//.test(clean) || clean === "api/tv/catalog.json") return [clean];
  return [];
}
