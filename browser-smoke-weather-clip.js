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
  await page.evaluate(() => { TD.UI.cam.zoom = 0.7; TD.UI.clampCam(); });
  const modes = ["day", "sunset", "rain", "snow", "hurricane"];
  const results = [];
  for (const mode of modes) {
    await page.evaluate(mode => TD.Weather.setMode(mode, true, true), mode);
    await page.waitForTimeout(350);
    const sample = await page.evaluate(mode => {
      const cv = document.getElementById("game");
      const ctx = cv.getContext("2d");
      const dpr = TD.UI.view.dpr;
      const zoom = TD.UI.cam.zoom;
      const mapX = -TD.UI.cam.x * zoom;
      const read = (x, y) => {
        const d = ctx.getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data;
        return [d[0], d[1], d[2], d[3]];
      };
      const y = TD.UI.view.h / 2;
      return { mode, zoom, mapX, left: read(3, y), map: read(mapX + 30, y), right: read(TD.UI.view.w - 3, y) };
    }, mode);
    results.push(sample);
  }
  await page.evaluate(() => TD.Weather.setMode("hurricane", true, true));
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(__dirname, "shots", "weather-hurricane-clipped.png"), fullPage: true });
  const background = [6, 8, 6, 255];
  for (const r of results) {
    if (JSON.stringify(r.left) !== JSON.stringify(background) || JSON.stringify(r.right) !== JSON.stringify(background)) {
      throw new Error("weather leaked outside map: " + JSON.stringify(r));
    }
  }
  console.log(JSON.stringify({ results, errors: errs }));
  await browser.close();
  if (errs.length) throw new Error(errs.join("|"));
})().catch(err => { console.error("FAILED", err); process.exit(1); });
