#!/usr/bin/env node
// Browser acceptance for the Netflix-style RizzTV theater.
// BASE=http://127.0.0.1:8795 node scripts/accept-rizztv-theater.mjs
import assert from "node:assert/strict";
import { loadPlaywright } from "./playwright-module.mjs";

const BASE = process.env.BASE || "http://127.0.0.1:8795";
const { chromium } = await loadPlaywright();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.CHROME_PATH || "/usr/bin/google-chrome",
  args: ["--autoplay-policy=no-user-gesture-required"],
});

async function open(viewport) {
  const page = await browser.newPage({ viewport, serviceWorkers: "block" });
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(`${BASE}/rizztv.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "1");
  return { page, errors };
}

try {
  const desktop = await open({ width: 1366, height: 768 });
  const { page } = desktop;
  assert.equal(await page.locator("#billboard").isVisible(), true);
  assert.match(await page.locator("#bbTitle").innerText(), /\S/);
  assert.ok(await page.locator("#rows .row").count() > 0);
  await page.fill("#nfSearch", "wonka");
  await page.waitForTimeout(200);
  assert.equal(await page.locator("#nfEmpty").isHidden(), true);
  await page.click('.nf-pill[data-filter="holiday"]');
  await page.click('.nf-pill[data-filter="home"]');
  await page.fill("#nfSearch", "");
  await page.locator("#bbPlay").click();
  await page.waitForFunction(() => document.body.dataset.view === "theater");
  assert.equal(await page.locator("#theater").isVisible(), true);
  await page.click("#listBtn");
  assert.equal(await page.locator("#chapters").evaluate((el) => el.classList.contains("open")), true);
  const head = await page.locator("#chaptersHead").innerText();
  assert.match(head, /Chapters|Episodes|Commercials/);
  await page.click("#drawerClose");
  await page.click("#adsBtn");
  assert.equal(await page.locator("#adsBtnLabel").innerText(), "Ads: Off");
  await page.click("#adsBtn");
  assert.equal(await page.locator("#adsBtnLabel").innerText(), "Ads: On");
  await page.goto(`${BASE}/rizztv.html?ad=hallucinex`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.documentElement.dataset.ready === "1");
  await page.waitForSelector("#adPill:not([hidden])", { timeout: 20000 });
  const pill = await page.locator("#adPill").boundingBox();
  const stage = await page.locator("#stageWrap").boundingBox();
  assert.ok(pill && stage, "ad pill and stage are visible");
  assert.ok(pill.x > stage.x + stage.width / 2, "AD pill sits on the right, away from the commercial chip");
  assert.equal(await page.locator("#skipAdBtn").isVisible(), true);
  await page.click("#skipAdBtn");
  await page.waitForSelector("#adPill", { state: "hidden" });
  assert.deepEqual(desktop.errors, []);

  const mobile = await open({ width: 390, height: 844 });
  assert.equal(await mobile.page.locator("#billboard").isVisible(), true);
  assert.equal(await mobile.page.locator("a.nf-logo").isVisible(), true);
  await mobile.page.locator("#bbPlay").click();
  await mobile.page.waitForFunction(() => document.body.dataset.view === "theater");
  await mobile.page.click("#listBtn");
  assert.equal(await mobile.page.locator("#chapters").evaluate((el) => el.classList.contains("open")), true);
  assert.deepEqual(mobile.errors, []);
  console.log("RizzTV theater browser acceptance passed");
} finally {
  await browser.close();
}
