import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { FEATURED, HOLIDAY, ORIGINALS, filterMovies, isReel, nextAdFromDeck, parseHash, shouldInsertMidroll, theaterRoot } from "../public/rizztv/catalog.mjs";
import { buildTheaterManifest, loadAdsManifest, loadSourceManifest, resolveTheaterFile } from "../lib/rizztv-catalog.mjs";
import { sanitizeSpeakerChyron } from "../lib/speaker-chyron.mjs";
import { position } from "../lib/stage.mjs";

test("theater catalog source lists the live RizzTV titles, originals and commercials reel", () => {
  const manifest = loadSourceManifest();
  const ids = manifest.movies.map((movie) => movie.id);
  assert.equal(manifest.movies.length, 23);
  for (const id of ["star-wars", "willy-wonka-tarantino", "the-room", "die-hard", "sub-standard", "human-in-the-loop", "rizztv-commercials"]) {
    assert.ok(ids.includes(id), id);
  }
  const reel = manifest.movies.find((movie) => movie.id === "rizztv-commercials");
  assert.equal(reel.type, "commercials");
  assert.equal(reel.noMidrollAds, true);
  assert.equal(reel.chapters.length, 26);
  assert.ok(FEATURED.includes("willy-wonka-tarantino"));
  assert.ok(HOLIDAY.includes("die-hard"));
  assert.ok(ORIGINALS.includes("carry-on"));
});

test("built theater manifest wires chapter JSON, ads and optional media flags", () => {
  const built = buildTheaterManifest();
  assert.equal(built.movies.length, 23);
  const starWars = built.movies.find((movie) => movie.id === "star-wars");
  assert.equal(starWars.chapters.length, 16);
  assert.ok(resolveTheaterFile(starWars.chapters[0].data));
  assert.ok(resolveTheaterFile(starWars.cover));
  const ads = loadAdsManifest();
  assert.equal(ads.ads.length, 26);
  assert.equal(built.ads.ads.length, 26);
  assert.ok(built.browse.films.includes("pulp-fiction"));
});

test("browse filters, hash routes and commercials reel skip mid-roll ads", () => {
  const movies = loadSourceManifest().movies;
  assert.equal(filterMovies(movies, { filter: "holiday" }).every((movie) => HOLIDAY.includes(movie.id) || (movie.genres || []).includes("Holiday")), true);
  assert.ok(filterMovies(movies, { query: "wonka" }).some((movie) => movie.id === "willy-wonka-tarantino"));
  const route = parseHash("#star-wars/ch03", movies);
  assert.equal(route.movie.id, "star-wars");
  assert.equal(route.index, 2);
  const legacy = parseHash("#ch02", movies);
  assert.equal(legacy.movie.id, "star-wars");
  const reel = movies.find((movie) => movie.id === "rizztv-commercials");
  assert.equal(isReel(reel), true);
  assert.equal(shouldInsertMidroll({ adsEnabled: true, movie: reel, ads: [{ id: "hallucinex" }], chapterIndex: 1, chapterCount: 26 }), false);
  assert.equal(shouldInsertMidroll({ adsEnabled: true, movie: movies[0], ads: [{ id: "hallucinex" }], chapterIndex: 1, chapterCount: 16 }), true);
  assert.equal(shouldInsertMidroll({ adsEnabled: false, movie: movies[0], ads: [{ id: "hallucinex" }], chapterIndex: 1, chapterCount: 16 }), false);
});

test("ad deck avoids an immediate repeat and stays within the catalog", () => {
  const ids = loadAdsManifest().ads.map((ad) => ad.id);
  let deck = [];
  let last = null;
  const seen = new Set();
  for (let i = 0; i < ids.length; i++) {
    const next = nextAdFromDeck({ ids, deck, last, random: () => 0.3 });
    assert.ok(ids.includes(next.id));
    if (last) assert.notEqual(next.id, last);
    seen.add(next.id);
    deck = next.deck;
    last = next.last;
  }
  assert.equal(seen.size, ids.length);
});

test("theater player source keeps Netflix browse, ad-break and preview wiring", () => {
  const html = readFileSync(new URL("../public/rizztv.html", import.meta.url), "utf8");
  const player = readFileSync(new URL("../public/rizztv/player.mjs", import.meta.url), "utf8");
  const css = readFileSync(new URL("../public/rizztv/player.css", import.meta.url), "utf8");
  assert.match(html, /id="billboard"/);
  assert.match(html, /Skip Ad/);
  assert.match(html, /Ads: On/);
  assert.match(html, /id="chapters"/);
  assert.match(player, /maybeDirectAd/);
  assert.match(player, /\?ad=/);
  assert.match(player, /rizztv\.ads/);
  assert.match(player, /back10Btn/);
  assert.match(player, /captions: false/);
  assert.match(css, /\.ad-pill\{[^}]*right:3\.2vw/);
  assert.doesNotMatch(css, /\.ad-pill\{[^}]*left:3\.2vw/);
  assert.equal(theaterRoot("https://example.test/rizztv/player.mjs").pathname, "/");
});

test("theater engine patches keep compact mastheads, caption toggles and chyron cleanup", () => {
  const frame = readFileSync(new URL("../public/core/tv-frame.mjs", import.meta.url), "utf8");
  assert.match(frame, /studio\?\.masthead === "compact"/);
  assert.match(frame, /options\?\.captions !== false/);
  const stage = readFileSync(new URL("../public/core/tv-stage.mjs", import.meta.url), "utf8");
  const player = readFileSync(new URL("../public/rizztv/player.mjs", import.meta.url), "utf8");
  assert.match(stage, /episode\.studio\?\.autoFlip/);
  assert.match(player, /autoFlip: episode\.studio\?\.autoFlip !== false/);
  assert.match(player, /masthead: episode\.studio\?\.masthead \|\| "compact"/);
  assert.equal(sanitizeSpeakerChyron("Luke", "Luke"), "Luke");
  const moved = position({ x: 0, y: 0, path: [{ at: 0, x: 0, y: 0 }, { at: 2, x: 40, y: 0 }] }, 1);
  assert.equal(moved.x, 20);
});

test("optional media resolver prefers a local bundle without requiring it", () => {
  assert.equal(resolveTheaterFile("movies/star-wars/chapters/ch01.json")?.endsWith("ch01.json"), true);
  assert.equal(resolveTheaterFile("../secret"), null);
  if (!existsSync(new URL("../data/rizztv-media/movies/star-wars/audio/ch01.m4a", import.meta.url))) {
    assert.equal(resolveTheaterFile("movies/star-wars/audio/ch01.m4a"), null);
  }
});

test("GitHub Pages build nests the studio engine and rewrites theater imports", async () => {
  const { mkdtempSync, readFileSync, rmSync, existsSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  const out = mkdtempSync(join(tmpdir(), "rizztv-pages-"));
  try {
    const built = spawnSync(process.execPath, ["scripts/build-rizztv-pages.mjs", out], { encoding: "utf8" });
    assert.equal(built.status, 0, built.stderr || built.stdout);
    assert.equal(existsSync(join(out, "index.html")), true);
    assert.equal(existsSync(join(out, "engine", "public", "core", "tv-frame.mjs")), true);
    assert.equal(existsSync(join(out, "engine", "lib", "commercials", "kit.mjs")), true);
    assert.equal(existsSync(join(out, "movies", "star-wars", "chapters", "ch01.json")), true);
    assert.equal(existsSync(join(out, "movies", "star-wars", "cover.webp")), true);
    const player = readFileSync(join(out, "rizztv", "player.mjs"), "utf8");
    const ads = readFileSync(join(out, "rizztv", "ads-entry.mjs"), "utf8");
    const frame = readFileSync(join(out, "engine", "public", "core", "tv-frame.mjs"), "utf8");
    assert.match(player, /from '\.\.\/engine\/public\/core\/tv-frame\.mjs'/);
    assert.match(ads, /from '\.\.\/engine\/lib\/commercials\/kit\.mjs'/);
    assert.match(ads, /from '\.\.\/engine\/public\/core\/tv-rigs\.mjs'/);
    assert.match(frame, /from '\.\.\/\.\.\/lib\/editorial\.mjs'/);
    const manifest = JSON.parse(readFileSync(join(out, "movies", "manifest.json"), "utf8"));
    assert.equal(manifest.movies.length, 23);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
