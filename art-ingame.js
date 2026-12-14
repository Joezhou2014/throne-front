'use strict';
/* 游戏内美术检查：在王城附近摆出全部塔与怪物并截图。
   用法：node art-ingame.js */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, 'shots');
fs.mkdirSync(dir, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'));
  await page.waitForTimeout(400);
  await page.click('.mapcard[data-map="kingsroad"]');
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const G = TD.Game, S = G.S(), W = TD.World;
    S.gold = 99999;
    const types = TD.BUILD_ORDER;
    let n = 0;
    for (let y = 15; y < 21 && n < 18; y++) for (let x = 27; x < 38 && n < 18; x++) {
      if (W.get(x, y) !== W.FREE) continue;
      const tw = G.build(types[n % 6], x, y);
      if (!tw) continue;
      while (tw.lvl < (n % 3) + 1) G.upgrade(tw);
      n++;
    }
    S.waveInfo = TD.genWave(1, 1, 0);
    S.waveActive = true;            // 阻止结算，让怪物停在场上
    S.spawnQ = [{ t: 1e9, type: 'grunt', path: 0 }];
    const list = ['grunt', 'raider', 'ogre', 'bat', 'shaman', 'sapper', 'slime', 'assassin', 'knight', 'doom'];
    list.forEach((t, i) => { G.spawn(t, 0, 3500 + i * 150); });
    TD.UI.centerOn(1330, 560);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(dir, 'ingame.png') });
  // 受损状态
  await page.evaluate(() => { const S = TD.Game.S(); S.castle.hp = 250; S.castle.shake = 0.4; });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(dir, 'ingame-damaged.png') });
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
