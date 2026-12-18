"use strict";
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const browser = await chromium.launch({ args: ["--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on("pageerror", e => errs.push("PAGEERROR " + e.message));
  page.on("console", m => { if (m.type() === "error") errs.push("CONSOLE " + m.text()); });
  await page.goto("file:///" + path.join(__dirname, "index.html").replace(/\\\\/g, "/"), { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForSelector(".supportCard", { timeout: 120000 });
  await page.click(".mapcard[data-map=\"kingsroad\"] .start");
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 20000 });
  await page.evaluate(() => TD.Game.setTier(1));
  await page.click("#btnWave");
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 20000 });
  await page.click("#btnRestart");
  await page.waitForSelector("#payModal", { state: "visible", timeout: 5000 });
  const before = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount }));
  const modal = await page.evaluate(() => ({
    text: document.getElementById("payModal").innerText,
    delay: TD.Pay.config.payDelayMs, countdown: TD.Pay.config.countdownMs,
    timerText: document.getElementById("payCountdown").textContent,
    waiting: document.getElementById("payDone").classList.contains("waiting"),
    ariaDisabled: document.getElementById("payDone").getAttribute("aria-disabled") === "true",
    qrLoaded: document.querySelector("#payModal .payQR img").complete && document.querySelector("#payModal .payQR img").naturalWidth > 0,
    legacy: !!(document.getElementById("payOrder") || document.getElementById("payContact") || document.getElementById("payCode"))
  }));
  if (modal.delay !== 8000 || modal.countdown !== 30000) throw new Error("timing config");
  if (!/^(30|[12][0-9]|[1-9])s$/.test(modal.timerText)) throw new Error("countdown");
  if (!modal.waiting || !modal.ariaDisabled || !modal.qrLoaded || modal.legacy) throw new Error("initial state");
  if (/Mock|mock|交易号|人工核验|买活码/.test(modal.text)) throw new Error("legacy copy");
  await page.screenshot({ path: path.join(__dirname, "shots", "payment-modal-simple.png"), fullPage: true });
  await page.click("#payDone", { force: true });
  await page.waitForTimeout(150);
  const rejected = await page.evaluate(() => ({ count: TD.Game.S().reviveCount, hidden: document.getElementById("payModal").style.display === "none" }));
  if (rejected.count !== before.count || rejected.hidden) throw new Error("early accept");
  await page.waitForFunction(() => document.getElementById("payDone").classList.contains("ready"), null, { timeout: 10000 });
  await page.click("#payDone", { force: true });
  await page.waitForTimeout(250);
  const first = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount, active: TD.Game.S().waveActive, hidden: document.getElementById("payModal").style.display === "none" }));
  if (first.count !== 1 || first.gold - before.gold !== 288 || first.active !== false || first.hidden !== true) throw new Error("first revive");
  await page.evaluate(() => { TD.Game.S().reviveCount = 10; TD.Pay.config.payDelayMs = 100; });
  await page.click("#btnWave");
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 20000 });
  const before11 = await page.evaluate(() => TD.Game.S().gold);
  await page.click("#btnRestart");
  await page.waitForSelector("#payModal", { state: "visible", timeout: 5000 });
  await page.waitForFunction(() => document.getElementById("payDone").classList.contains("ready"), null, { timeout: 3000 });
  await page.click("#payDone", { force: true });
  await page.waitForTimeout(250);
  const revived11 = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount, active: TD.Game.S().waveActive }));
  if (revived11.count !== 11 || revived11.gold - before11 !== 1288 || revived11.active !== false) throw new Error("bonus revive");
  await page.click("#btnWave");
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 20000 });
  await page.click("#btnRestart");
  await page.waitForSelector("#payModal", { state: "visible", timeout: 5000 });
  const beforeExit = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount }));
  await page.click("#payExit");
  await page.waitForTimeout(100);
  const exited = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount, hidden: document.getElementById("payModal").style.display === "none" }));
  if (!exited.hidden || exited.count !== beforeExit.count || exited.gold !== beforeExit.gold) throw new Error("exit");
  console.log(JSON.stringify({ modal, before, first, revived11, exited, errors: errs }));
  await browser.close();
  if (errs.length) throw new Error(errs.join("|"));
})().catch(err => { console.error("FAILED", err); process.exit(1); });
