// Real-browser acceptance for the UX/accessibility fixes in studio/ux-fixes.
// Run from the repo root (optionally with TMPDIR/ASSETRIZZ_ROOT/PLAYWRIGHT_MODULE/CHROMIUM_PATH):
//   node scripts/accept-ux-fixes.mjs
// Screenshots and a JSON summary are written to gitignored cache/ux-fixes/.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { loadPlaywright } from "./playwright-module.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const moduleSpec = process.env.PLAYWRIGHT_MODULE || "C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\verify\\node_modules\\playwright-core\\index.mjs";
const chromiumPath = process.env.CHROMIUM_PATH || "C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\browsers\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe";
const { chromium } = await loadPlaywright(moduleSpec);
const shots = join(root, "cache", "ux-fixes");
await mkdir(shots, { recursive: true });

const host = "127.0.0.1";
async function freePort() {
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const port = probe.address().port;
  probe.close();
  await once(probe, "close");
  return port;
}
const [PORT, VIEWER_PORT] = await Promise.all([freePort(), freePort()]);
const editor = `http://${host}:${PORT}`;
const workTmp = process.env.TMPDIR || join(root, "data", "tmp");
await mkdir(workTmp, { recursive: true });
const DATA_DIR = await mkdtemp(join(workTmp, "accept-ux-fixes-"));
const serverEnv = {
  ...process.env, DATA_DIR, PORT: String(PORT), VIEWER_PORT: String(VIEWER_PORT),
  HOSTS: host, TV_AGENT_PORT: "", ASSETRIZZ_SHA: "",
};
if (!serverEnv.ASSETRIZZ_ROOT) {
  const fallback = resolve(root, "..", "..", "assetrizz-shorts-studio", "data", "real-rigs");
  try { await access(join(fallback, "data", "catalog.json")); serverEnv.ASSETRIZZ_ROOT = fallback; } catch {}
}
const server = spawn(process.execPath, ["server.mjs"], { cwd: root, env: serverEnv, stdio: ["ignore", "pipe", "inherit"] });
const stopped = once(server, "exit");
process.on("exit", () => server.kill());

const summary = { base: editor, widths: [390, 1024, 1366], checks: {}, audits: {}, screenshots: [] };
const issues = [];
function issue(message) { issues.push(message); console.error("ISSUE:", message); }

let browser;
async function newPage(viewport, errors = [], failed = [], requests = []) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on("pageerror", (error) => errors.push("pageerror: " + String(error.stack || error)));
  page.on("console", (msg) => { if (msg.type() === "error") errors.push("console: " + msg.text()); });
  page.on("response", (res) => { if (res.status() >= 400) failed.push(`${res.status()} ${res.url()}`); });
  page.on("request", (req) => requests.push(req.url()));
  return { context, page, errors, failed, requests };
}
async function audit(page) {
  return page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const controls = [...document.querySelectorAll("input, select, textarea")].filter(vis);
    const unlabeled = controls.filter((el) => {
      if (el.type === "hidden") return false;
      if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.getAttribute("title") || el.getAttribute("placeholder")) return false;
      if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false;
      if (el.closest("label")) return false;
      return true;
    }).map((el) => `${el.tagName.toLowerCase()}#${el.id || ""}[${el.type || ""}]`);
    const clickables = [...document.querySelectorAll('button, a[href], [role="button"], summary, [tabindex], [role="tab"]')].filter(vis);
    const unnamed = clickables.filter((el) => !(el.getAttribute("aria-label") || el.getAttribute("title") || (el.innerText || "").trim() || el.querySelector("img[alt]:not([alt=\"\"])"))).map((el) => `${el.tagName.toLowerCase()}#${el.id || ""}.${String(el.className || "").split(" ")[0]}`);
    const imgs = [...document.images];
    const noalt = imgs.filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src"));
    const overflowers = [...document.querySelectorAll("body *")].filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      return r.right > innerWidth + 2 && r.width > 8 && !["SCRIPT", "STYLE"].includes(el.tagName);
    }).slice(0, 12).map((el) => `${el.tagName.toLowerCase()}#${el.id || ""}.${String(el.className || "").split(" ").slice(0, 2).join(".")}:right=${Math.round(el.getBoundingClientRect().right)}`);
    const small = clickables.filter((el) => {
      const r = el.getBoundingClientRect();
      return (r.width < 24 || r.height < 24) && el.tagName !== "A";
    }).map((el) => `${el.tagName.toLowerCase()}#${el.id || ""}.${String(el.className || "").split(" ")[0]}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`);
    return {
      sw: document.documentElement.scrollWidth, iw: innerWidth, gap: Math.max(0, document.documentElement.scrollWidth - innerWidth),
      imgs: imgs.length, broken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
      noalt, unlabeled, unnamed, small, overflowers,
      imgsBroken: imgs.filter((i) => !i.complete || i.naturalWidth === 0).length,
    };
  });
}
function checkAudit(label, report, errors, failed, opts = {}) {
  summary.audits[label] = { ...report, errors: errors.length, failed: failed.length };
  assert.equal(report.gap, 0, `${label}: page overflows horizontally by ${report.gap}px`);
  assert.deepEqual(report.overflowers, [], `${label}: overflowers`);
  assert.deepEqual(report.unnamed, [], `${label}: unnamed clickables`);
  assert.deepEqual(report.unlabeled, [], `${label}: unlabeled controls`);
  assert.deepEqual(report.noalt, [], `${label}: images missing alt`);
  assert.deepEqual(report.small, [], `${label}: small targets`);
  assert.deepEqual(errors, [], `${label}: console/page errors`);
  assert.deepEqual(failed, [], `${label}: failed requests`);
  if (opts.imgs === "loaded") {
    assert.ok(report.imgs > 0, `${label}: expected image cards`);
    assert.equal(report.broken, 0, `${label}: broken images ${report.broken}/${report.imgs}`);
  }
}
async function shot(page, name, opts = {}) {
  const path = join(shots, name + ".png");
  await page.screenshot({ path, ...opts });
  summary.screenshots.push(name + ".png");
}

try {
  let ready = false;
  server.stdout.on("data", (chunk) => { if (String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 400; i++) await delay(50);
  assert(ready, "Disposable Studio server failed to start");
  await access(chromiumPath);
  browser = await chromium.launch({ executablePath: chromiumPath, args: ["--disable-dev-shm-usage", "--no-sandbox"] });
  const sizes = [{ width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1366, height: 768 }];

  // ---------------------------------------------------------------- 1. Studio demo artwork + layout
  for (const [room, title] of [["demo_coffee", "The Last Pastry"], ["demo_lantern", "Night Shift Lantern"]]) {
    for (const size of sizes) {
      const errors = [], failed = [], requests = [];
      const { context, page } = await newPage(size, errors, failed, requests);
      await page.goto(`${editor}/?room=${room}`, { waitUntil: "load" });
      await page.waitForFunction((value) => document.getElementById("projectTitle")?.value === value, title);
      await page.waitForFunction(() => document.getElementById("stageStatus")?.classList.contains("hidden"));
      await page.waitForFunction(() => document.querySelectorAll("#castGrid .charCard img").length > 0);
      await page.evaluate(() => document.fonts.ready);
      await delay(250);
      const report = await audit(page);
      checkAudit(`studio-${room}-${size.width}`, report, errors, failed, { imgs: "loaded" });
      assert.ok(requests.some((url) => /\/assets\/rizz\/assets\/characters\/[^/]+\/rig\.json$/.test(url)), `${room}: rig loaded`);
      assert.ok(requests.some((url) => /\/assets\/rizz\/assets\/shared\/animations\/walk\.json$/.test(url)), `${room}: animation clip loaded`);
      const tl = await page.evaluate(() => {
        const box = document.getElementById("timeline").getBoundingClientRect();
        const ruler = document.querySelector(".tlRuler").getBoundingClientRect();
        return { boxRight: box.right, rulerRight: ruler.right, boxW: document.getElementById("timeline").clientWidth, scrollW: document.getElementById("timeline").scrollWidth };
      });
      assert.ok(tl.rulerRight <= tl.boxRight + 1 && tl.scrollW <= tl.boxW + 1, `${room}@${size.width}: timeline contained ${JSON.stringify(tl)}`);
      await shot(page, `studio-${room}-${size.width}`, { fullPage: false });
      summary.checks[`studio-${room}-${size.width}`] = { imgs: report.imgs, broken: report.broken, timeline: tl };
      await context.close();
    }
  }
  console.log("PASS Studio demo artwork, zero 404s, images loaded and timelines contained at 390/1024/1366");

  // ---------------------------------------------------------------- 2. Episode timeline page
  for (const size of sizes) {
    const errors = [], failed = [];
    const { context, page } = await newPage(size, errors, failed);
    await page.goto(editor + "/timeline.html", { waitUntil: "load" });
    await page.locator("#status").filter({ hasText: "Ready" }).waitFor();
    await page.locator("#board button").first().waitFor();
    await delay(250);
    const report = await audit(page);
    checkAudit(`timeline-${size.width}`, report, errors, failed);
    assert.equal(await page.locator("#zoom").inputValue(), "0", "timeline starts fitted");
    const fitted = await page.evaluate(() => {
      const scroll = document.getElementById("scroll");
      const board = document.getElementById("board");
      const s = scroll.getBoundingClientRect();
      return { boardW: board.getBoundingClientRect().width, scrollW: scroll.clientWidth, ticks: [...document.querySelectorAll("#ruler span")].map((el) => el.getBoundingClientRect().right), scrollRight: s.right };
    });
    assert.ok(fitted.boardW <= fitted.scrollW + 1, `timeline fit width ${JSON.stringify(fitted)}`);
    assert.ok(fitted.ticks.every((right) => right <= fitted.scrollRight + 1), `timeline ticks contained: ${JSON.stringify(fitted)}`);
    // Zooming in intentionally scrolls inside #scroll; the page itself must stay contained.
    await page.locator("#zoom").evaluate((el) => { el.value = "100"; el.dispatchEvent(new Event("input", { bubbles: true })); });
    const zoomed = await page.evaluate(() => ({ inner: document.getElementById("scroll").scrollWidth, client: document.getElementById("scroll").clientWidth, doc: document.documentElement.scrollWidth, iw: innerWidth }));
    assert.ok(zoomed.inner > zoomed.client, "zooming in scrolls the track viewport");
    assert.ok(zoomed.doc <= zoomed.iw, "zooming stays contained inside timeline viewport");
    await page.locator("#fit").click();
    const refit = await page.evaluate(() => ({ boardW: document.getElementById("board").getBoundingClientRect().width, scrollW: document.getElementById("scroll").clientWidth }));
    assert.ok(refit.boardW <= refit.scrollW + 1, "Fit restores a contained board");
    await shot(page, `timeline-${size.width}`, { fullPage: true });
    summary.checks[`timeline-${size.width}`] = { fitted, zoomed, refit };
    await context.close();
  }
  console.log("PASS Episode timeline fitted, contained and intentionally scrollable only when zoomed");

  // ---------------------------------------------------------------- 3. Producer links, acting, sound, render
  {
    const errors = [], failed = [], requests = [];
    const { context, page } = await newPage({ width: 1366, height: 768 }, errors, failed, requests);
    await page.goto(editor + "/produce.html", { waitUntil: "load" });
    await page.locator("#lines article").first().waitFor();
    await page.locator("#status").filter({ hasText: "Saved" }).waitFor();
    const episodeId = await page.locator("#episode").inputValue();
    const renderLink = page.getByRole("link", { name: "Render MP4", exact: true });
    const soundLink = page.getByRole("link", { name: "Sound & audio", exact: true });
    assert.equal(await renderLink.isVisible(), true, "Render MP4 link visible");
    assert.equal(await soundLink.isVisible(), true, "Sound & audio link visible");
    assert.equal(await renderLink.getAttribute("href"), `/control.html?episodeId=${episodeId}#output`);
    assert.equal(await soundLink.getAttribute("href"), `/control.html?episodeId=${episodeId}#sound`);
    assert.match(await page.locator("#workflowNote").innerText(), /voice generation stays off/i);
    const interactiveLabels = await page.evaluate(() => [...document.querySelectorAll("button, a, select, input, textarea, [role=button]")].map((el) => [el.getAttribute("aria-label"), el.textContent, el.value].filter(Boolean).join(" ")));
    assert.ok(!interactiveLabels.some((label) => /\bvoice\b|\bspeech\b|\btts\b/i.test(label)), "no voice controls exposed");
    assert.ok(!requests.some((url) => /\/api\/voice\//.test(url)), "Producer never calls voice APIs");

    const expected = ["auto", "present", "point", "wave", "nod", "skeptical", "surprised", "laugh", "think", "concerned", "cheer", "deadpan"];
    const card = page.locator("#lines article").first();
    await card.locator("summary").click();
    const speaker = page.getByLabel("Speaker action for line 1", { exact: true });
    const listener = page.getByLabel("Listener action for line 1", { exact: true });
    assert.deepEqual(await speaker.locator("option").evaluateAll((opts) => opts.map((o) => o.value)), expected);
    assert.deepEqual(await listener.locator("option").evaluateAll((opts) => opts.map((o) => o.value)), expected);
    await speaker.selectOption("deadpan");
    await listener.selectOption("skeptical");
    await page.locator("#save").click();
    await page.locator("#status").filter({ hasText: /^Saved$/ }).waitFor();
    const network = await (await page.request.get(editor + "/api/tv")).json();
    let savedEpisode = network.episodes.find((ep) => ep.id === episodeId);
    assert.deepEqual(savedEpisode.lines[0].acting && { action: savedEpisode.lines[0].acting.action, reaction: savedEpisode.lines[0].acting.reaction }, { action: "deadpan", reaction: "skeptical" });
    await page.reload({ waitUntil: "load" });
    await page.locator("#lines article").first().waitFor();
    await page.locator("#status").filter({ hasText: "Saved" }).waitFor();
    await page.locator("#lines article").first().locator("summary").click();
    assert.equal(await page.getByLabel("Speaker action for line 1", { exact: true }).inputValue(), "deadpan");
    assert.equal(await page.getByLabel("Listener action for line 1", { exact: true }).inputValue(), "skeptical");
    for (const size of sizes) {
      await page.setViewportSize(size);
      await delay(150);
      const report = await audit(page);
      checkAudit(`produce-${size.width}`, report, errors, failed);
      await shot(page, `produce-${size.width}`, { fullPage: true });
      summary.checks[`produce-${size.width}`] = { controls: true, acting: "deadpan/skeptical" };
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await context.close();

    // Render and sound links really open the matching Control room sections.
    for (const [name, hash, panel] of [["Render MP4", "#output", "output"], ["Sound & audio", "#sound", "sound"]]) {
      const navErrors = [], navFailed = [], navRequests = [];
      const nav = await newPage({ width: 1366, height: 768 }, navErrors, navFailed, navRequests);
      await nav.page.goto(editor + "/produce.html", { waitUntil: "load" });
      await nav.page.getByRole("link", { name, exact: true }).click();
      await nav.page.waitForURL((url) => url.pathname === "/control.html" && url.hash === hash);
      await nav.page.locator(`#${panel}`).waitFor({ state: "visible" });
      assert.equal(await nav.page.getByRole("tab", { name: panel === "output" ? "Playout & export" : "Sound", exact: true }).getAttribute("aria-selected"), "true");
      if (panel === "sound") assert.equal(await nav.page.locator('#sound [name="source"]').inputValue(), "disabled");
      assert.deepEqual(navErrors, [], `producer ${name} destination errors`);
      assert.deepEqual(navFailed, [], `producer ${name} destination failures`);
      await nav.context.close();
    }
  }
  console.log("PASS Producer render/sound links, sound note (voice off), full acting presets, save/reload");

  // ---------------------------------------------------------------- 4. Control room tabs
  const tabDefs = [
    ["Playout & export", "output"], ["Schedules", "programming"], ["Local HLS", "hls"], ["Seasons", "season"],
    ["Camera", "camera"], ["Graphics", "cues"], ["Editorial", "editorial"], ["Automation", "factory"],
    ["Autopilot", "autopilot"], ["Audience", "moderator"], ["Continuity", "universe"], ["Sound", "sound"],
    ["Versions", "versions"], ["Presets", "presets"], ["Shorts bridge", "bridge"],
  ];
  for (const size of sizes) {
    const errors = [], failed = [];
    const { context, page } = await newPage(size, errors, failed);
    await page.goto(editor + "/control.html", { waitUntil: "load" });
    await page.locator("#status").filter({ hasText: /Revision/ }).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('nav [role="tab"]').length === 15);
    await delay(200);
    const report = await audit(page);
    checkAudit(`control-${size.width}`, report, errors, failed);
    assert.equal(await page.locator('nav[role="tablist"]').getAttribute("aria-label"), "Control room sections");
    const tabs = await page.locator('nav [role="tab"]').evaluateAll((els) => els.map((el) => ({ id: el.id, name: el.textContent.trim(), controls: el.getAttribute("aria-controls"), selected: el.getAttribute("aria-selected"), tabIndex: el.tabIndex })));
    assert.deepEqual(tabs.map((tab) => tab.name), tabDefs.map(([name]) => name));
    for (const [name, panel] of tabDefs) {
      const tab = page.getByRole("tab", { name, exact: true });
      assert.equal(await tab.count(), 1, `tab ${name} present`);
      assert.equal(await tab.getAttribute("aria-controls"), panel, `tab ${name} controls ${panel}`);
      const sec = page.locator(`#${panel}`);
      assert.equal(await sec.getAttribute("role"), "tabpanel", `panel ${panel} role`);
      assert.equal(await sec.getAttribute("aria-labelledby"), await tab.getAttribute("id"), `panel ${panel} labelledby`);
    }
    assert.equal(tabs.filter((tab) => tab.selected === "true").length, 1);
    assert.equal(tabs.filter((tab) => tab.tabIndex === 0).length, 1);
    if (size.width === 1366) {
      for (const [name, panel] of tabDefs) {
        await page.getByRole("tab", { name, exact: true }).click();
        await page.locator(`#${panel}`).waitFor({ state: "visible" });
        assert.equal(await page.getByRole("tab", { name, exact: true }).getAttribute("aria-selected"), "true");
        assert.equal(await page.locator(`#${panel}`).getAttribute("hidden"), null);
        const content = await page.locator(`#${panel}`).innerText();
        assert.ok(content.trim().length > 20, `panel ${panel} has content`);
        if (name === "Shorts bridge") {
          assert.match(content, /Studio/);
          assert.ok(await page.locator("#bridge select").count() > 0, "Shorts bridge module loaded");
        }
        if (name === "Sound") assert.equal(await page.locator('#sound [name="source"]').inputValue(), "disabled");
      }
      // Keyboard tab activation and roving tabindex.
      await page.getByRole("tab", { name: "Playout & export", exact: true }).focus();
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Schedules" && location.hash === "#programming");
      assert.equal(await page.locator("#programming").isVisible(), true);
      assert.equal(await page.getByRole("tab", { name: "Schedules", exact: true }).getAttribute("aria-selected"), "true");
      await page.keyboard.press("End");
      await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Shorts bridge" && location.hash === "#bridge");
      assert.equal(await page.locator("#bridge").isVisible(), true);
      await page.keyboard.press("Home");
      await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Playout & export" && location.hash === "#output");
      assert.equal(await page.locator("#output").isVisible(), true);
      await page.keyboard.press("ArrowRight");
      await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Schedules");
      await page.keyboard.press("ArrowLeft");
      await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Playout & export");
      // Accessible name on the frame link (inside Export settings).
      const exportSettings = page.locator("#output details").first().locator("summary");
      await exportSettings.click();
      const frame = page.getByRole("link", { name: "Inspect start frame", exact: true });
      assert.equal(await frame.isVisible(), true);
      assert.equal(await frame.getAttribute("aria-label"), "Inspect start frame");
      assert.match(await frame.getAttribute("href"), /^\/api\/tv\/frame\.png\?/);
      const withFrame = await audit(page);
      assert.deepEqual(withFrame.unnamed, []);
      assert.deepEqual(withFrame.unlabeled, []);
      await exportSettings.click();
      await page.getByRole("tab", { name: "Playout & export", exact: true }).click();
      await page.locator("#output").waitFor({ state: "visible" });
    }
    await shot(page, `control-${size.width}`, { fullPage: true });
    summary.checks[`control-${size.width}`] = { tabs: tabs.length, selected: tabs.find((tab) => tab.selected === "true")?.name };
    await context.close();
  }
  console.log("PASS Control room 15 tab semantics, keyboard activation, frame link label and no 404s");

  // ---------------------------------------------------------------- 5. Watch guide/channels/search
  for (const size of sizes) {
    const errors = [], failed = [];
    const { context, page } = await newPage(size, errors, failed);
    await page.goto(editor + "/watch.html", { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelectorAll("#channels .tune").length >= 8);
    await page.waitForFunction(() => document.getElementById("title")?.textContent.trim().length > 0);
    await delay(600);
    const report = await audit(page);
    checkAudit(`watch-${size.width}`, report, errors, failed);
    assert.equal(await page.locator('#channels [role="listitem"]').count(), 10, "10 channel rows");
    assert.equal(await page.locator("#channels .tune").count(), 10, "10 channel buttons");
    const channelNames = await page.locator("#channels .tune").evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
    assert.ok(channelNames.every((name) => /^Watch channel \d+ .+ live: .+/.test(name)), "channel buttons have explicit accessible names");
    const lineup = await page.locator("#channels").innerText();
    for (const station of ["Harbor One", "Signal News", "Field Notes", "Punchline", "Playhouse", "Day School"]) assert.match(lineup, new RegExp(station), `channel guide lists ${station}`);
    assert.equal(await page.locator("#channels .tune[aria-current=true]").count(), 1, "one current channel");
    assert.equal(await page.locator("#search").getAttribute("aria-label"), "Search channels and shows");
    // Search filter
    await page.locator("#search").fill("soup");
    await delay(200);
    const searchRows = await page.locator("#channels .row:not([hidden])").evaluateAll((rows) => rows.map((row) => row.innerText));
    assert.ok(searchRows.length > 0 && searchRows.length < 10, "search narrows channel list");
    assert.ok(searchRows.every((text) => /soup/i.test(text)), "search results mention soup");
    await page.locator("#search").fill("zzzz-no-such");
    await delay(200);
    assert.equal(await page.locator("#channels .row:not([hidden])").count(), 0);
    assert.match(await page.locator("#empty").innerText(), /No matching channels/);
    await page.locator("#search").fill("");
    await delay(200);
    assert.equal(await page.locator("#channels .row:not([hidden])").count(), 10);
    // Program schedule guide
    await page.locator("#gridGuide summary").click();
    await page.locator("#gridGuide details[open]").waitFor();
    await page.locator("#gridGuide button.eg-channel").first().waitFor();
    await page.locator("#gridGuide .eg-cell").first().waitFor();
    assert.equal(await page.locator("#gridGuide button.eg-channel").count(), 10);
    assert.ok(await page.locator("#gridGuide .eg-cell").count() >= 10, "guide renders program cells");
    const nowButton = page.getByRole("button", { name: "Jump to now", exact: true });
    assert.equal(await nowButton.isVisible(), true);
    const rangeBefore = await page.locator("#gridGuide .eg-range").innerText();
    await page.locator("#gridGuide .eg-forward").click();
    await delay(150);
    const rangeLater = await page.locator("#gridGuide .eg-range").innerText();
    assert.notEqual(rangeLater, rangeBefore, "Later moves the guide window");
    await nowButton.click();
    await delay(150);
    assert.notEqual(await page.locator("#gridGuide .eg-range").innerText(), rangeLater, "Now returns to the live window");
    if (size.width === 1366) {
      await page.locator("#gridGuide").scrollIntoViewIfNeeded();
      await shot(page, "watch-guide-1366");
      await page.locator("#gridGuide .eg-cell").first().click();
      await page.locator("#gridGuide dialog[open]").waitFor();
      assert.ok((await page.locator("#eg-title").innerText()).trim().length > 0, "program details title");
      assert.equal(await page.getByRole("button", { name: "Watch channel live", exact: true }).isVisible(), true);
      await page.locator("#gridGuide .eg-close").click();
      await page.waitForFunction(() => !document.querySelector("#gridGuide dialog")?.open);
      // Sound + channel switching
      const audio = page.locator("#audioToggle");
      assert.equal(await audio.innerText(), "Sound off");
      await audio.click();
      assert.equal(await audio.innerText(), "Sound on");
      assert.equal(await audio.getAttribute("aria-pressed"), "true");
      await audio.click();
      assert.equal(await audio.innerText(), "Sound off");
      const firstTitle = await page.locator("#title").innerText();
      await page.locator("#next").click();
      await page.waitForFunction((prev) => document.getElementById("title")?.textContent !== prev, firstTitle);
      const nextTitle = await page.locator("#title").innerText();
      assert.notEqual(nextTitle, firstTitle);
      await page.locator("#prev").click();
      await page.waitForFunction((prev) => document.getElementById("title")?.textContent === prev, firstTitle);
    }
    await page.locator("#gridGuide summary").click();
    await page.evaluate(() => scrollTo(0, 0));
    await shot(page, `watch-${size.width}`, { fullPage: true });
    summary.checks[`watch-${size.width}`] = { channels: 10, searchSoup: searchRows.length, guideCells: await page.locator("#gridGuide .eg-cell").count() };
    await context.close();
  }
  console.log("PASS Watch channels, search, program guide, dialog, sound toggle and channel switching");

  // ---------------------------------------------------------------- 6. Library search, show more, scoped inspector
  {
    const errors = [], failed = [];
    const { context, page } = await newPage({ width: 1366, height: 768 }, errors, failed);
    await page.goto(editor + "/library.html", { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelectorAll("#cards article").length === 24);
    // Load all library versions for per-item version counts.
    const all = [];
    let offset = 0, total = Infinity, revision = null;
    while (all.length < total) {
      const res = await page.request.get(`${editor}/api/tv/library?status=all&limit=100&offset=${offset}`);
      assert.equal(res.ok(), true);
      const body = await res.json();
      revision ??= body.revision;
      total = body.total;
      all.push(...body.items);
      offset += body.items.length;
      if (!body.items.length) break;
    }
    const versionsById = new Map();
    for (const item of all) versionsById.set(item.id, (versionsById.get(item.id) || 0) + 1);
    assert.match(await page.locator("#notice").innerText(), /^24 of \d+ versions/);
    await page.locator("#more").click();
    await page.waitForFunction(() => document.querySelectorAll("#cards article").length === 48);
    assert.match(await page.locator("#notice").innerText(), /^48 of \d+ versions/);
    await page.locator("#search").fill("dishwasher");
    await page.locator("#notice").filter({ hasText: /3 of 3 versions/ }).waitFor();
    assert.equal(await page.locator("#cards article").count(), 3);
    const first = page.locator("#cards article").first();
    const itemId = await first.getAttribute("data-item-id");
    const version = await first.getAttribute("data-version");
    const name = await first.locator("strong").innerText();
    await first.locator(".card").click();
    await page.locator("#sheet[open]").waitFor();
    assert.equal(await page.locator("#heading").innerText(), name);
    const panelText = await page.locator("#panel").innerText();
    assert.ok(panelText.includes(`${itemId}@${version}`), "inspector shows selected item pin");
    assert.ok(!/wedding-planner|technician|Rating Soup/i.test(panelText), "inspector only shows selected item/versions");
    const versionSelect = page.locator("#panel select").first();
    assert.equal(await versionSelect.getAttribute("aria-label"), `Version for ${name}`);
    assert.equal(await versionSelect.locator("option").count(), versionsById.get(itemId) || 1);
    assert.equal(await page.getByRole("button", { name: "Apply to episode", exact: true }).isVisible(), true);
    const sheetAudit = await audit(page);
    assert.deepEqual(sheetAudit.unlabeled, [], "inspector controls labelled");
    assert.deepEqual(sheetAudit.unnamed, [], "inspector clickables named");
    await shot(page, "library-inspector-1366");
    await page.locator("#close").click();
    await page.waitForFunction(() => !document.getElementById("sheet")?.open);
    await page.locator("#search").fill("zzzz-no-such");
    await page.locator("#notice").filter({ hasText: /No matches/ }).waitFor();
    assert.equal(await page.locator("#cards article").count(), 0);
    await page.locator("#search").fill("fist bump");
    await page.locator("#notice").filter({ hasText: /1 of 1 versions/ }).waitFor();
    assert.equal(await page.locator("#cards article").count(), 1);
    const fist = page.locator("#cards article").first();
    const fistId = await fist.getAttribute("data-item-id");
    await fist.locator(".card").click();
    await page.locator("#sheet[open]").waitFor();
    assert.notEqual(fistId, itemId);
    assert.ok(!(await page.locator("#panel").innerText()).includes(`${itemId}@${version}`), "new selection replaces inspector content");
    await page.locator("#close").click();
    await page.locator("#search").fill("");
    await page.waitForFunction(() => document.querySelectorAll("#cards article").length === 24);
    assert.match(await page.locator("#notice").innerText(), /^24 of \d+ versions/);
    for (const size of sizes) {
      await page.setViewportSize(size);
      await delay(200);
      const report = await audit(page);
      checkAudit(`library-${size.width}`, report, errors, failed);
      await shot(page, `library-${size.width}`, { fullPage: true });
      summary.checks[`library-${size.width}`] = { cards: 24, selected: `${itemId}@${version}`, versions: versionsById.get(itemId) || 1 };
    }
    await context.close();
  }
  console.log("PASS Library show-more, search, scoped inspector selection and labelled controls");

  // ---------------------------------------------------------------- 7. Stage smoke
  for (const size of sizes) {
    const errors = [], failed = [];
    const { context, page } = await newPage(size, errors, failed);
    await page.goto(editor + "/stage.html", { waitUntil: "load" });
    await page.locator("#lines button").first().waitFor();
    await page.waitForFunction(() => document.querySelectorAll("#episode option").length > 0);
    await delay(800);
    const report = await audit(page);
    checkAudit(`stage-${size.width}`, report, errors, failed);
    await shot(page, `stage-${size.width}`, { fullPage: true });
    await context.close();
  }
  console.log("PASS Stage smoke at 390/1024/1366");

  assert.deepEqual(issues, [], "No unexpected issues");
  await writeFile(join(shots, "accept-results.json"), JSON.stringify(summary, null, 2));
  console.log("ALL UX-FIX ACCEPTANCE CHECKS PASSED");
  console.log("Screenshots:", shots);
} catch (error) {
  console.error("FAILED:", error.message);
  console.error("Issues so far:", issues);
  await writeFile(join(shots, "accept-results.json"), JSON.stringify({ ...summary, failure: String(error.stack || error) }, null, 2)).catch(() => {});
  throw error;
} finally {
  await browser?.close().catch(() => {});
  server.kill();
  await Promise.race([stopped, delay(3000)]);
  await rm(DATA_DIR, { recursive: true, force: true }).catch(() => {});
}
