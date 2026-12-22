// Real-browser acceptance for AssetRizz Studio usability work.
// Run from the repo root: node scripts/accept-studio.mjs
// Optional env: PLAYWRIGHT_MODULE, CHROMIUM_PATH, ASSETRIZZ_ROOT.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir, mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const moduleSpec = process.env.PLAYWRIGHT_MODULE || "C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\verify\\node_modules\\playwright-core\\index.mjs";
const chromiumPath = process.env.CHROMIUM_PATH || "C:\\Users\\kyle\\projects\\studio\\assetrizz-shorts-studio\\data\\browsers\\chromium_headless_shell-1260\\chrome-headless-shell-win64\\chrome-headless-shell.exe";
const moduleUrl = /^([A-Za-z]:[\\/]|\/|\.)/.test(moduleSpec) ? pathToFileURL(moduleSpec).href : moduleSpec;
const { chromium } = await import(moduleUrl);
const shots = join(root, "cache", "studio-ux");
await mkdir(shots, { recursive: true });

const host = "127.0.0.1";
async function freePort() {
  const probe = createServer().listen(0, host);
  await once(probe, "listening");
  const number = probe.address().port;
  probe.close();
  await once(probe, "close");
  return number;
}
const [PORT, VIEWER_PORT] = await Promise.all([freePort(), freePort()]);
const editor = `http://${host}:${PORT}`;
const workTmp = process.env.TMPDIR || join(root, "data", "tmp");
await mkdir(workTmp, { recursive: true });
const DATA_DIR = await mkdtemp(join(workTmp, "accept-studio-"));
const serverEnv = {
  ...process.env,
  DATA_DIR, PORT, VIEWER_PORT, HOSTS: host, TV_AGENT_PORT: "", ASSETRIZZ_SHA: "",
};
if (process.env.ASSETRIZZ_ROOT) serverEnv.ASSETRIZZ_ROOT = process.env.ASSETRIZZ_ROOT;
const server = spawn(process.execPath, ["server.mjs"], { cwd: root, env: serverEnv, stdio: ["ignore", "pipe", "inherit"] });
const stopped = once(server, "exit");
let browser;
const issues = [];
function issue(message) { issues.push(message); console.error("ISSUE:", message); }

let page;
try {
  let ready = false;
  server.stdout.on("data", (chunk) => { if (String(chunk).includes(`listening on ${host}:${PORT}`)) ready = true; });
  for (let i = 0; !ready && server.exitCode === null && i < 400; i++) await delay(50);
  assert(ready, "Disposable Studio server failed to start");
  await access(chromiumPath);
  browser = await chromium.launch({ executablePath: chromiumPath, args: ["--disable-dev-shm-usage", "--no-sandbox"] });
  page = await browser.newPage({ viewport: { width: 1366, height: 768 }, serviceWorkers: "block", acceptDownloads: false });
  page.setDefaultTimeout(30000);
  // The conflict-rebase step intentionally triggers one 409; those responses are counted, not flagged.
  const expectedConflict = { active: false, seen: 0 };
  page.on("pageerror", (err) => issue(err.stack || String(err)));
  // Optional upstream art/template browsing may be unavailable offline or rate
  // limited. Those external image failures are recorded, not treated as a Studio
  // usability failure; local API, page and script failures still fail the run.
  const externalAssetFailures = [];
  let externalConsoleFailures = 0;
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (expectedConflict.active && /\b409\b/.test(text)) { expectedConflict.seen++; return; }
    if (/Failed to load resource/.test(text) && externalAssetFailures.length) { externalConsoleFailures++; return; }
    issue("console: " + text);
  });
  page.on("response", (res) => {
    if (res.status() < 400) return;
    if (expectedConflict.active && res.status() === 409 && res.url().includes("/ops")) return;
    if (new URL(res.url()).pathname.startsWith("/assets/rizz/")) {
      externalAssetFailures.push(`${res.status()} ${res.url()}`);
      return;
    }
    issue(`${res.status()} ${res.url()}`);
  });
  await page.addInitScript(() => {
    window.__copied = [];
    try {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async (text) => { window.__copied.push(String(text)); } },
      });
    } catch {}
  });

  const $ = (selector) => page.locator(selector);
  const shot = (name) => page.screenshot({ path: join(shots, name + ".png") });
  const api = async (path, options = {}) => {
    const res = await page.request.fetch(editor + path, options);
    const body = await res.json().catch(() => ({}));
    return { status: res.status(), ok: res.ok(), body };
  };
  const getProject = async (id) => (await api("/api/projects/" + id)).body;
  async function waitProject(id, predicate, label = "project state", timeout = 20000) {
    const start = Date.now();
    let last;
    while (Date.now() - start < timeout) {
      last = await getProject(id);
      if (last && last.id === id && predicate(last)) return last;
      await delay(100);
    }
    throw new Error(`Timed out waiting for ${label}: ` + JSON.stringify(last).slice(0, 500));
  }
  async function setRange(selector, value) {
    await page.locator(selector).evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, value);
  }
  const scene0 = (p) => p.scenes[0];
  const dialogueActions = (p) => scene0(p).beats.flatMap((b) => b.actions || []).filter((a) => a.type === "dialogue");
  const cameraActions = (p, beatIndex) => (scene0(p).beats[beatIndex]?.actions || []).filter((a) => a.type === "camera");

  // ---------------------------------------------------------------- welcome + dialog semantics
  await page.goto(editor + "/");
  await page.waitForFunction(() => document.getElementById("welcome")?.open === true, null, { timeout: 30000 });
  const welcomeInfo = await page.locator("#welcome").evaluate((el) => ({
    tag: el.tagName, modal: el.getAttribute("aria-modal"), labelledby: el.getAttribute("aria-labelledby"),
    focusInside: el.contains(document.activeElement), title: document.getElementById(el.getAttribute("aria-labelledby"))?.textContent,
  }));
  assert.equal(welcomeInfo.tag, "DIALOG");
  assert.equal(welcomeInfo.modal, "true");
  assert.equal(welcomeInfo.labelledby, "welcomeTitle");
  assert.equal(welcomeInfo.title, "Make an animated short");
  assert.equal(welcomeInfo.focusInside, true, "welcome dialog should take focus");
  await shot("01-welcome-dialog");
  await page.waitForFunction(() => document.getElementById("projectTitle")?.value === "The Last Pastry");
  assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get("room")), "demo_coffee", "loading a project should put it in ?room=");

  // ---------------------------------------------------------------- create + rename a project
  await $("#welcomeNew").click();
  await page.waitForFunction(() => document.getElementById("templateModal")?.open === true);
  const templateInfo = await $("#templateModal").evaluate((el) => ({
    tag: el.tagName, modal: el.getAttribute("aria-modal"), labelledby: el.getAttribute("aria-labelledby"), focusInside: el.contains(document.activeElement),
  }));
  assert.equal(templateInfo.tag, "DIALOG");
  assert.equal(templateInfo.modal, "true");
  assert.equal(templateInfo.labelledby, "templateTitle");
  assert.equal(templateInfo.focusInside, true, "template dialog should take focus");
  await shot("02-template-dialog");
  await $('#templateGrid [data-template="blank"]').click();
  await page.waitForFunction(() => new URLSearchParams(location.search).get("room")?.startsWith("proj_"));
  const projectId = await page.evaluate(() => new URLSearchParams(location.search).get("room"));
  await page.waitForFunction((id) => document.getElementById("projectPick")?.value === id && document.getElementById("projectTitle")?.value === "Blank Stage", projectId);
  const title = "Harbor Rehearsal";
  await $("#projectTitle").fill(title);
  await $("#projectTitle").press("Enter");
  await waitProject(projectId, (p) => p.title === title, "renamed title");
  await page.waitForFunction(({ id, title }) => [...document.querySelectorAll("#projectPick option")].some((o) => o.value === id && o.textContent.includes(title)), { id: projectId, title });
  console.log("PASS welcome/dialog semantics, create + rename project", projectId);

  // ---------------------------------------------------------------- three characters, three beats, dialogue + acting
  const castIds = ["rigchar_001_average_workwear", "rigchar_002_athletic_tailored", "rigchar_004_petite_streetwear"];
  let expectedCast = 0;
  for (const charId of castIds) {
    await $("#castQ").fill(charId);
    await page.waitForFunction((id) => {
      const card = document.querySelector("#castGrid .charCard");
      return card && card.dataset.charId === id;
    }, charId);
    await $("#castGrid .charCard .placeBtn").first().click();
    expectedCast++;
    await waitProject(projectId, (p) => Object.keys(p.cast).length === expectedCast && scene0(p).actors.length === expectedCast, `cast ${expectedCast}`);
  }
  await page.waitForFunction(() => document.querySelectorAll("#castList .asset").length === 3);
  await $("#addBeatBtn").click();
  await waitProject(projectId, (p) => scene0(p).beats.length === 2, "second beat");
  await $("#addBeatBtn").click();
  const withBeats = await waitProject(projectId, (p) => scene0(p).beats.length === 3, "third beat");
  const actorA = scene0(withBeats).actors[0].id;
  const actorB = scene0(withBeats).actors[1].id;
  await $(".tlBeat").first().click(); // direct beat 1: dialogue and camera clips below belong to it

  await $("#timeline").getByRole("button", { name: "+ Dialogue", exact: true }).click();
  await waitProject(projectId, (p) => dialogueActions(p).length === 1, "dialogue clip");
  await $(".tlClip.dialogue").first().click();
  await page.waitForFunction(() => !!document.getElementById("inspActingAction"));
  await $("#inspDialogueText").fill("Welcome aboard, crew!");
  await $("#inspDialogueText").press("Tab");
  await waitProject(projectId, (p) => dialogueActions(p)[0]?.text === "Welcome aboard, crew!", "dialogue text");
  assert.equal(await $("#inspActingAction").isVisible(), true);
  await $("#inspActingAction").selectOption("wave");
  await waitProject(projectId, (p) => dialogueActions(p)[0]?.acting?.action === "wave", "acting action");
  await $("#inspActingReaction").selectOption("skeptical");
  const withActing = await waitProject(projectId, (p) => dialogueActions(p)[0]?.acting?.reaction === "skeptical", "acting reaction");
  assert.deepEqual(dialogueActions(withActing)[0].acting, { action: "wave", reaction: "skeptical", intensity: 1 });
  await setRange("#inspActingIntensity", "0.7");
  const withActingIntensity = await waitProject(projectId, (p) => Math.abs((dialogueActions(p)[0]?.acting?.intensity ?? 1) - 0.7) < 1e-9, "acting intensity");
  assert.deepEqual(dialogueActions(withActingIntensity)[0].acting, { action: "wave", reaction: "skeptical", intensity: 0.7 });
  await shot("03-desktop-acting-inspector");
  console.log("PASS three characters, three beats, dialogue acting presets");

  // ---------------------------------------------------------------- camera move controls on beat 1
  await $("#timeline").getByRole("button", { name: "+ Camera Move", exact: true }).click();
  await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].move === "push_in", "camera push_in");
  await page.waitForFunction(() => document.getElementById("inspCamMove")?.value === "push_in");
  await $("#inspCamFollow").selectOption(actorA);
  let proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].move === "follow" && cameraActions(p, 0)[0].target === actorA, "follow actor A");
  await page.waitForFunction((expected) => document.getElementById("inspCamMove")?.value === "follow" && document.getElementById("inspCamFollow")?.value === expected, actorA);
  // Follow is clearable.
  await $("#inspCamFollow").selectOption("");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].move === "static" && !("target" in cameraActions(p, 0)[0]), "cleared follow");
  await page.waitForFunction(() => document.getElementById("inspCamMove")?.value === "static" && document.getElementById("inspCamFollow")?.value === "");
  // Shake updates/creates a single camera action.
  await $("#inspCamMove").selectOption("shake");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].move === "shake" && Math.abs(cameraActions(p, 0)[0].trauma - 0.7) < 1e-9, "shake move");
  await setRange("#inspCamShake", "1.1");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && Math.abs(cameraActions(p, 0)[0].trauma - 1.1) < 1e-9, "shake intensity");
  assert.equal(cameraActions(proj, 0)[0].move, "shake");
  // Push in + easing + zoom stay on the same clip.
  await $("#inspCamMove").selectOption("push_in");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].move === "push_in" && cameraActions(p, 0)[0].trauma === 0, "push_in again");
  await $("#inspCamEase").selectOption("bounceOut");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && cameraActions(p, 0)[0].ease === "bounceOut", "camera easing");
  await setRange("#inspCamZoom", "1.5");
  proj = await waitProject(projectId, (p) => cameraActions(p, 0).length === 1 && Math.abs((cameraActions(p, 0)[0].to?.zoom ?? 1) - 1.5) < 1e-9, "camera zoom");
  assert.equal(cameraActions(proj, 0)[0].move, "push_in");
  console.log("PASS camera move type, follow clearing, single shake clip, easing and zoom");

  // Add a second camera action to beat 2 by choosing easing on an empty beat.
  await $(".tlBeat").nth(1).click();
  await page.waitForFunction(() => document.getElementById("inspCamStatus")?.textContent.includes("No camera clip"));
  assert.equal(await $("#inspCamMove").inputValue(), "");
  assert.equal(await $("#inspCamEase").inputValue(), "easeInOut");
  assert.match(await $("#inspCamHint").innerText(), /creates one/i);
  await $("#inspCamEase").selectOption("spring");
  proj = await waitProject(projectId, (p) => cameraActions(p, 1).length === 1 && cameraActions(p, 1)[0].move === "static" && cameraActions(p, 1)[0].ease === "spring", "beat 2 camera created by easing");
  await $("#inspCamMove").selectOption("tilt");
  proj = await waitProject(projectId, (p) => cameraActions(p, 1).length === 1 && cameraActions(p, 1)[0].move === "tilt" && cameraActions(p, 1)[0].ease === "spring", "beat 2 tilt");
  await $("#inspCamFollow").selectOption(actorB);
  proj = await waitProject(projectId, (p) => cameraActions(p, 1).length === 1 && cameraActions(p, 1)[0].move === "follow" && cameraActions(p, 1)[0].target === actorB && cameraActions(p, 1)[0].ease === "spring", "beat 2 follow");
  await shot("04-desktop-camera-inspector");
  console.log("PASS empty-beat easing creates one camera clip and keeps it single");

  // ---------------------------------------------------------------- reload reopens the room with its content
  const beforeReload = await getProject(projectId);
  assert.equal(scene0(beforeReload).beats.length, 3);
  await page.reload();
  await page.waitForFunction(({ id, title }) => document.getElementById("projectTitle")?.value === title && document.getElementById("projectPick")?.value === id && !document.getElementById("welcome")?.open, { id: projectId, title });
  await page.waitForFunction(() => document.querySelectorAll("#castList .asset").length === 3 && document.querySelectorAll(".tlBeat").length === 3);
  await $(".tlClip.dialogue").first().click();
  await page.waitForFunction(() => !!document.getElementById("inspActingAction"));
  assert.equal(await $("#inspActingAction").inputValue(), "wave");
  assert.equal(await $("#inspActingReaction").inputValue(), "skeptical");
  assert.equal(await $("#inspActingIntensity").inputValue(), "0.7");
  await $(".tlClip.camera").first().click();
  await page.waitForFunction(() => document.getElementById("inspCamMove")?.value === "push_in");
  assert.equal(await $("#inspCamEase").inputValue(), "bounceOut");
  assert.equal(await $("#inspCamZoom").inputValue(), "1.5");
  await $(".tlBeat").nth(1).click();
  await page.waitForFunction(() => document.getElementById("inspCamMove")?.value === "follow");
  assert.equal(await $("#inspCamEase").inputValue(), "spring");
  assert.equal(await $("#inspCamFollow").inputValue(), actorB);
  console.log("PASS reload reopens ?room= project with acting, camera and cast intact");

  // ---------------------------------------------------------------- project switcher: second project, switch back, deep link
  await $("#newShortBtn").click();
  await page.waitForFunction(() => document.getElementById("templateModal")?.open === true);
  await $('#templateGrid [data-template="blank"]').click();
  await page.waitForFunction((first) => {
    const room = new URLSearchParams(location.search).get("room");
    return room && room !== first && document.getElementById("projectPick")?.value === room;
  }, projectId);
  const secondId = await page.evaluate(() => new URLSearchParams(location.search).get("room"));
  assert.equal(await $("#projectTitle").inputValue(), "Blank Stage");
  await $("#projectTitle").fill("Second Unit");
  await $("#projectTitle").press("Enter");
  await waitProject(secondId, (p) => p.title === "Second Unit", "second project title");
  await page.waitForFunction(({ id }) => [...document.querySelectorAll("#projectPick option")].some((o) => o.value === id && o.textContent.includes("Second Unit")), { id: secondId });
  // Switch back through the labelled Project switcher.
  const switcherLabel = await page.evaluate(() => {
    const el = document.getElementById("projectPick");
    return el.getAttribute("aria-label") || document.querySelector(`label[for="${el.id}"]`)?.textContent || "";
  });
  assert.match(switcherLabel, /project/i);
  const switcherOptions = await page.locator("#projectPick option").evaluateAll((options) => options.map((o) => [o.value, o.textContent]));
  assert.ok(switcherOptions.some(([value, text]) => value === projectId && text.includes(title)), "switcher lists first project");
  assert.ok(switcherOptions.some(([value, text]) => value === secondId && text.includes("Second Unit")), "switcher lists second project");
  assert.ok(switcherOptions.some(([value]) => value === "demo_coffee"), "switcher lists demo projects");
  await $("#projectPick").selectOption(projectId);
  await page.waitForFunction(({ id, title }) => new URLSearchParams(location.search).get("room") === id && document.getElementById("projectTitle")?.value === title, { id: projectId, title });
  await page.waitForFunction(() => document.querySelectorAll("#castList .asset").length === 3 && document.querySelectorAll(".tlBeat").length === 3);
  // Share room URL still points at ?room=<current project>.
  await $("#shareBtn").click();
  const copied = await page.evaluate(() => window.__copied.at(-1));
  assert.equal(copied, `${editor}/?room=${encodeURIComponent(projectId)}`);
  // Deep link to the second project, then reopen the first from the switcher and reload.
  await page.goto(`${editor}/?room=${secondId}`);
  await page.waitForFunction((id) => document.getElementById("projectTitle")?.value === "Second Unit" && document.getElementById("projectPick")?.value === id, secondId);
  assert.equal(await page.locator("#castList .asset").count(), 0);
  await $("#projectPick").selectOption(projectId);
  await page.waitForFunction(({ id, title }) => new URLSearchParams(location.search).get("room") === id && document.getElementById("projectTitle")?.value === title, { id: projectId, title });
  await page.waitForFunction(() => document.querySelectorAll("#castList .asset").length === 3);
  console.log("PASS project switcher lists projects, reopens content, deep links and share URL work");

  // ---------------------------------------------------------------- concurrent-edit conflict rebases instead of discarding
  const beforeConflict = await getProject(projectId);
  const external = await api(`/api/projects/${projectId}/ops`, {
    method: "POST",
    data: { ops: [{ op: "add_scene", name: "External Scene" }], baseRevision: beforeConflict.meta.revision, author: "other-peer" },
  });
  assert.equal(external.status, 200, "external edit should commit: " + JSON.stringify(external.body).slice(0, 300));
  assert.ok(external.body.project.scenes.some((s) => s.name === "External Scene"));
  // The page still holds the previous revision: editing the title must conflict, rebase and keep both edits.
  expectedConflict.active = true;
  const rebasedTitle = title + " v2";
  await $("#projectTitle").fill(rebasedTitle);
  await $("#projectTitle").press("Enter");
  const rebased = await waitProject(projectId, (p) => p.title === rebasedTitle && p.scenes.some((s) => s.name === "External Scene"), "rebased edit");
  await delay(200);
  expectedConflict.active = false;
  // Both edits must survive. Depending on collaborator event delivery timing the page
  // may have received the peer edit before submitting (no 409), or it may have hit 409
  // and rebased; both paths are valid and are reported below.
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("errorBar")).display === "none" || document.getElementById("errorBar").classList.contains("hidden")), true, "no conflict error should remain");
  assert.equal(rebased.scenes.length, beforeConflict.scenes.length + 1);
  assert.ok(rebased.scenes.some((s) => s.name === "External Scene"));
  console.log(expectedConflict.seen >= 1
    ? "PASS edit conflict rebased onto newer revision; both edits kept (409s handled: " + expectedConflict.seen + ")"
    : "PASS peer edit synced before submit; both edits kept without a stale write");

  // ---------------------------------------------------------------- accessibility: tabs, keyboard canvas, focus-visible, icon labels
  await page.setViewportSize({ width: 1366, height: 768 });
  const tabSemantics = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('#rightTabs [role="tab"]')];
    return {
      tablist: document.getElementById("rightTabs").getAttribute("role"),
      count: tabs.length,
      selected: tabs.filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.dataset.tab),
      controls: tabs.every((t) => document.getElementById(t.getAttribute("aria-controls"))?.getAttribute("role") === "tabpanel"
        && document.getElementById(t.getAttribute("aria-controls"))?.getAttribute("aria-labelledby") === t.id),
      tabindex: tabs.map((t) => t.tabIndex),
    };
  });
  assert.equal(tabSemantics.tablist, "tablist");
  assert.equal(tabSemantics.count, 6);
  assert.deepEqual(tabSemantics.selected, ["cast"]);
  assert.equal(tabSemantics.controls, true);
  assert.equal(tabSemantics.tabindex.filter((n) => n === 0).length, 1);
  await $("#tabbtn-cast").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => document.getElementById("tabbtn-assets").getAttribute("aria-selected") === "true" && document.activeElement?.id === "tabbtn-assets");
  assert.equal(await $("#tab-assets").isVisible(), true);
  assert.equal(await $("#tab-cast").isVisible(), false);
  await page.keyboard.press("Home");
  await page.waitForFunction(() => document.getElementById("tabbtn-cast").getAttribute("aria-selected") === "true" && document.activeElement?.id === "tabbtn-cast");
  assert.equal(await $("#tab-assets").isVisible(), false);
  assert.equal(await $("#tab-cast").isVisible(), true);

  // Visible focus indicator after keyboard navigation.
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press("Tab");
  const focusRing = await page.evaluate(() => {
    const el = document.activeElement;
    const cs = getComputedStyle(el);
    return { tag: el.tagName, id: el.id, outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth) };
  });
  assert.ok(focusRing.tag !== "BODY", "Tab should focus a control");
  assert.notEqual(focusRing.outlineStyle, "none", "focus-visible outline should be styled: " + JSON.stringify(focusRing));
  assert.ok(focusRing.outlineWidth >= 2, "focus-visible outline should be at least 2px");

  // Icon controls carry labels.
  const iconLabels = await page.evaluate(() => ({
    toStart: document.getElementById("toStart").getAttribute("aria-label"),
    sceneTools: [...document.querySelectorAll("#scenesStrip .sceneTools button")].map((b) => b.getAttribute("aria-label")),
    closeTemplates: document.getElementById("closeTemplates").getAttribute("aria-label"),
    closeModal: document.getElementById("closeModal").getAttribute("aria-label"),
    closeSettings: document.getElementById("closeSettings").getAttribute("aria-label"),
    closeChat: document.getElementById("closeChat").getAttribute("aria-label"),
    closeRight: document.getElementById("closeRight").getAttribute("aria-label"),
    bgColor: document.getElementById("bgColor").getAttribute("aria-label"),
    aspect: document.getElementById("aspectPick").getAttribute("aria-label"),
  }));
  assert.ok(iconLabels.toStart && iconLabels.closeTemplates && iconLabels.closeModal && iconLabels.closeSettings && iconLabels.closeChat && iconLabels.closeRight);
  assert.ok(iconLabels.sceneTools.length >= 5 && iconLabels.sceneTools.every((v) => v && v.trim().length > 0));
  assert.ok(iconLabels.bgColor && iconLabels.aspect);

  // Keyboard selection on the canvas cycles cast/props and fills the inspector.
  await $("#stage").focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => !!document.getElementById("inspX") && !document.getElementById("selToolbar").classList.contains("hidden"));
  const firstSelected = await $("#actorInspector").innerText();
  await page.keyboard.press("Enter");
  await page.waitForFunction((prev) => document.getElementById("actorInspector")?.innerText !== prev, firstSelected);
  const secondSelected = await $("#actorInspector").innerText();
  assert.notEqual(firstSelected, secondSelected);
  await $("#stage").focus();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !!document.getElementById("inspCamStatus"));
  assert.equal(await page.evaluate(() => document.getElementById("selToolbar").classList.contains("hidden")), true);
  console.log("PASS tabs, focus-visible ring, icon labels, keyboard canvas selection");

  // Dialog-based sheets open and close natively.
  await $("#inspectBtn").click();
  await page.waitForFunction(() => document.getElementById("modal")?.open === true);
  assert.equal(await $("#modal").evaluate((el) => el.tagName + ":" + el.getAttribute("aria-modal") + ":" + el.contains(document.activeElement)), "DIALOG:true:true");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("modal")?.open && document.getElementById("modal").classList.contains("hidden"));
  await $("#settingsBtn").click();
  await page.waitForFunction(() => document.getElementById("settingsModal")?.open === true);
  assert.equal(await $("#settingsModal").evaluate((el) => el.tagName + ":" + el.getAttribute("aria-modal")), "DIALOG:true");
  await $("#closeSettings").click();
  await page.waitForFunction(() => !document.getElementById("settingsModal")?.open && document.getElementById("settingsModal").classList.contains("hidden"));
  console.log("PASS prompt and settings sheets are labelled modal dialogs");

  // ---------------------------------------------------------------- responsive viewports
  async function layoutReport() {
    return page.evaluate(() => {
      const ids = ["newShortBtn", "projectPick", "projectTitle", "demoPick", "playBtn", "undoBtn", "redoBtn", "shareBtn", "exportBtn", "settingsBtn", "inspectBtn", "model", "temp"];
      const controls = Object.fromEntries(ids.map((id) => {
        const el = document.getElementById(id);
        if (!el) return [id, { missing: true }];
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return [id, { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, visible: cs.display !== "none" && cs.visibility !== "hidden" }];
      }));
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, visibility: cs.visibility, display: cs.display };
      };
      return {
        iw: innerWidth, ih: innerHeight,
        docScrollWidth: document.documentElement.scrollWidth, bodyScrollWidth: document.body.scrollWidth,
        docClientWidth: document.documentElement.clientWidth, docScrollHeight: document.documentElement.scrollHeight,
        topbar: rect(".topbar"), studio: rect(".studio"), stage: rect("#stage"), transport: rect(".transport"), scenes: rect("#scenesStrip"), timeline: rect(".timeline"),
        chat: rect("#chatPane"), right: rect("#rightPane"),
        controls,
      };
    });
  }
  function assertInside(label, box, iw, ih) {
    assert.ok(box && box.w > 0 && box.h > 0, `${label} should have a size`);
    assert.ok(box.left >= -1 && box.right <= iw + 1, `${label} should fit horizontally: ${JSON.stringify(box)}`);
    assert.ok(box.top >= -1 && box.bottom <= ih + 1, `${label} should fit vertically: ${JSON.stringify(box)}`);
  }
  async function checkViewport(name, size, mobile) {
    await page.setViewportSize(size);
    await delay(250);
    // Reset any open drawer before measuring the base layout.
    if (mobile && await page.evaluate(() => document.body.classList.contains("drawerOpen"))) {
      await page.keyboard.press("Escape");
      await delay(250);
    }
    const report = await layoutReport();
    assert.ok(report.docScrollWidth <= report.iw, `${name}: document scrollWidth ${report.docScrollWidth} > ${report.iw}`);
    assert.ok(report.bodyScrollWidth <= report.iw, `${name}: body scrollWidth ${report.bodyScrollWidth} > ${report.iw}`);
    assert.ok(report.topbar.bottom <= report.studio.top + 1.5, `${name}: topbar (${report.topbar.bottom}) overlaps studio (${report.studio.top})`);
    assert.ok(report.studio.bottom <= report.ih + 1.5, `${name}: studio bottom ${report.studio.bottom} exceeds viewport ${report.ih}`);
    for (const [id, box] of Object.entries(report.controls)) {
      assert.ok(!box.missing && box.visible, `${name}: control ${id} should be visible`);
      assert.ok(box.w > 0 && box.h > 0, `${name}: control ${id} has zero size`);
      assert.ok(box.left >= -1 && box.right <= report.iw + 1, `${name}: control ${id} is clipped horizontally: ${JSON.stringify(box)}`);
      assert.ok(box.top >= -1 && box.bottom <= report.ih + 1, `${name}: control ${id} is outside vertical viewport: ${JSON.stringify(box)}`);
    }
    assert.ok(report.stage.w >= 80 && report.stage.h >= 45, `${name}: stage canvas collapsed to ${report.stage.w}x${report.stage.h}`);
    assertInside(`${name} stage`, report.stage, report.iw, report.ih);
    assertInside(`${name} transport`, report.transport, report.iw, report.ih);
    assertInside(`${name} scenes`, report.scenes, report.iw, report.ih);
    assertInside(`${name} timeline`, report.timeline, report.iw, report.ih);
    assert.ok(report.timeline.h >= 80, `${name}: timeline height ${report.timeline.h}`);
    await shot(`layout-${name}`);
    if (mobile) {
      const toggles = await page.evaluate(() => ["toggleChat", "toggleLeft", "toggleRight"].map((id) => {
        const el = document.getElementById(id); const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        return { id, left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, visible: cs.display !== "none" && cs.visibility !== "hidden" };
      }));
      for (const t of toggles) {
        assert.ok(t.visible && t.w > 0 && t.left >= -1 && t.right <= report.iw + 1, `${name}: toggle ${t.id} should be visible: ${JSON.stringify(t)}`);
      }
      assert.equal(report.chat.visibility, "hidden", `${name}: chat drawer should start closed`);
      assert.equal(report.right.visibility, "hidden", `${name}: right drawer should start closed`);
      // Director chat drawer
      await $("#toggleChat").click();
      await page.waitForFunction(() => getComputedStyle(document.getElementById("chatPane")).visibility === "visible");
      await delay(250);
      let drawer = await layoutReport();
      assert.ok(drawer.docScrollWidth <= drawer.iw, `${name}: chat drawer causes horizontal overflow (${drawer.docScrollWidth} > ${drawer.iw})`);
      assertInside(`${name} chat drawer`, drawer.chat, drawer.iw, drawer.ih);
      assert.equal(await $("#toggleChat").getAttribute("aria-expanded"), "true");
      assert.ok(await page.evaluate(() => document.getElementById("chatPane").contains(document.activeElement) || document.activeElement.id === "input"), `${name}: focus should move into chat drawer`);
      assert.ok(await $("#input").isVisible(), `${name}: composer visible in chat drawer`);
      await shot(`drawer-${name}-chat`);
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => getComputedStyle(document.getElementById("chatPane")).visibility === "hidden");
      await delay(200);
      assert.equal(await $("#toggleChat").getAttribute("aria-expanded"), "false");
      // Cast & Props drawer
      await $("#toggleLeft").click();
      await page.waitForFunction(() => document.getElementById("rightPane").classList.contains("open") && getComputedStyle(document.getElementById("rightPane")).visibility === "visible");
      await delay(250);
      drawer = await layoutReport();
      assert.ok(drawer.docScrollWidth <= drawer.iw, `${name}: cast drawer causes horizontal overflow`);
      assertInside(`${name} right drawer`, drawer.right, drawer.iw, drawer.ih);
      assert.equal(await $("#tab-cast").isVisible(), true);
      assert.ok(await $("#castQ").isVisible(), `${name}: cast search visible in drawer`);
      assert.ok(await $("#castGrid").isVisible(), `${name}: cast grid visible in drawer`);
      await shot(`drawer-${name}-cast`);
      await $("#closeRight").click();
      await page.waitForFunction(() => !document.getElementById("rightPane").classList.contains("open"));
      await delay(200);
      // Inspector & Director drawer opens from its toggle.
      await $("#toggleRight").click();
      await page.waitForFunction(() => document.getElementById("rightPane").classList.contains("open") && getComputedStyle(document.getElementById("rightPane")).visibility === "visible");
      await delay(250);
      drawer = await layoutReport();
      assert.ok(drawer.docScrollWidth <= drawer.iw, `${name}: inspector drawer causes horizontal overflow`);
      assert.equal(await $("#tab-inspect").isVisible(), true);
      assert.equal(await $("#toggleRight").getAttribute("aria-expanded"), "true");
      await $("#closeRight").click();
      await page.waitForFunction(() => !document.getElementById("rightPane").classList.contains("open"));
      await delay(250);
      // Selecting a timeline clip reveals the Inspector drawer with the camera controls.
      await $(".tlClip.camera").first().click();
      await page.waitForFunction(() => document.getElementById("rightPane").classList.contains("open") && getComputedStyle(document.getElementById("rightPane")).visibility === "visible");
      await page.waitForFunction(() => !!document.getElementById("inspCamMove"));
      await delay(250);
      drawer = await layoutReport();
      assert.ok(drawer.docScrollWidth <= drawer.iw, `${name}: revealed inspector causes horizontal overflow`);
      assert.ok(drawer.right.left >= -1 && drawer.right.right <= drawer.iw + 1, `${name}: revealed inspector drawer should fit horizontally`);
      const inspectorBox = await page.evaluate(() => {
        const el = document.getElementById("inspCamMove"); const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, visible: getComputedStyle(el).visibility !== "hidden" };
      });
      assert.ok(inspectorBox.visible && inspectorBox.w > 0, `${name}: camera inspector reachable in drawer`);
      assertInside(`${name} camera inspector control`, inspectorBox, report.iw, report.ih);
      await shot(`drawer-${name}-inspector`);
      await $("#closeRight").click();
      await page.waitForFunction(() => !document.getElementById("rightPane").classList.contains("open"));
      await delay(250);
      const after = await layoutReport();
      assert.equal(after.docScrollWidth <= after.iw, true, `${name}: overflow after closing drawers`);
      assert.ok(after.stage.w >= 80 && after.stage.h >= 45, `${name}: stage should still be visible after closing drawers`);
    } else {
      assert.equal(report.chat.visibility, "visible", `${name}: chat pane should be docked`);
      assert.equal(report.right.visibility, "visible", `${name}: right pane should be docked`);
      assert.ok(report.chat.w >= 250 && report.right.w >= 250, `${name}: side panes should keep usable width`);
      const togglesHidden = await page.evaluate(() => ["toggleChat", "toggleLeft", "toggleRight"].every((id) => document.getElementById(id).getClientRects().length === 0));
      assert.equal(togglesHidden, true, `${name}: mobile pane toggles should be hidden on desktop`);
    }
    console.log(`PASS layout ${name} (${size.width}x${size.height}) stage ${Math.round(report.stage.w)}x${Math.round(report.stage.h)} timeline ${Math.round(report.timeline.h)}`);
  }
  await checkViewport("1366x768", { width: 1366, height: 768 }, false);
  await checkViewport("1024x768", { width: 1024, height: 768 }, true);
  await checkViewport("390x844", { width: 390, height: 844 }, true);
  await page.setViewportSize({ width: 1366, height: 768 });
  await delay(250);

  // ---------------------------------------------------------------- final screenshots and state sanity
  await $(".tlClip.dialogue").first().click();
  await page.waitForFunction(() => !!document.getElementById("inspActingAction"));
  await shot("05-desktop-acting-inspector-final");
  // Scrub into the line so the evaluated acting poses draw on stage.
  await setRange("#scrub", "140");
  await delay(250);
  const timeLabel = await $("#timeLabel").innerText();
  assert.ok(!/^0\.00s/.test(timeLabel), "scrub should move the playhead");
  await shot("06-desktop-acting-playback");
  await setRange("#scrub", "0");
  await delay(150);
  await shot("07-desktop-selection-toolbar");
  const finalProject = await getProject(projectId);
  assert.equal(finalProject.title, title + " v2");
  assert.equal(finalProject.scenes[0].beats.length, 3);
  assert.deepEqual(dialogueActions(finalProject)[0].acting, { action: "wave", reaction: "skeptical", intensity: 0.7 });
  assert.equal(cameraActions(finalProject, 0).length, 1);
  assert.equal(cameraActions(finalProject, 0)[0].move, "push_in");
  assert.equal(cameraActions(finalProject, 0)[0].ease, "bounceOut");
  assert.ok(Math.abs(cameraActions(finalProject, 0)[0].to.zoom - 1.5) < 1e-9);
  assert.equal(cameraActions(finalProject, 1).length, 1);
  assert.equal(cameraActions(finalProject, 1)[0].move, "follow");
  assert.equal(cameraActions(finalProject, 1)[0].target, actorB);
  assert.equal(cameraActions(finalProject, 1)[0].ease, "spring");

  assert.deepEqual(issues, [], "No page errors, console errors or failed requests expected");
  if (externalAssetFailures.length) console.log(`Optional upstream asset requests unavailable (ignored): ${externalAssetFailures.length}`);
  console.log("ALL STUDIO ACCEPTANCE CHECKS PASSED");
  console.log("Screenshots:", shots);
} catch (error) {
  if (page) {
    await page.screenshot({ path: join(shots, "failure.png") }).catch(() => {});
    const diag = await page.evaluate(() => ({
      url: location.href,
      title: document.getElementById("projectTitle")?.value,
      error: document.getElementById("errorBar")?.textContent,
      status: document.getElementById("stageStatus")?.textContent,
      openDialogs: [...document.querySelectorAll("dialog[open]")].map((d) => d.id),
    })).catch((e) => ({ evalError: String(e) }));
    console.error("Page diagnostics:", diag);
  }
  console.error("Issues so far:", issues);
  throw error;
} finally {
  await browser?.close().catch(() => {});
  server.kill();
  await Promise.race([stopped, delay(3000)]);
  await rm(DATA_DIR, { recursive: true, force: true }).catch(() => {});
}
