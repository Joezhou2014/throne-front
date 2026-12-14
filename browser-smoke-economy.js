'use strict';
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.mapcard[data-map="twin"]', { timeout: 120000 });
  await page.click('.mapcard[data-map=' + JSON.stringify('twin') + ']');
  await page.waitForTimeout(300);
  const audit = await page.evaluate(() => {
    TD.Game.reset('twin');
    const S = TD.Game.S();
    S.gold = 10000;
    const costs = [];
    const farms = [];
    for (let y = 0; y < TD.ROWS && farms.length < 3; y++) {
      for (let x = 0; x < TD.COLS && farms.length < 3; x++) {
        if (!TD.Game.canBuild(x, y)) continue;
        costs.push(TD.Game.buildCost('farm'));
        farms.push(TD.Game.build('farm', x, y));
      }
    }
    TD.Game.startWave();
    S.spawnQ = [];
    S.creeps = [];
    const before = S.gold;
    TD.Game.update(0.01);
    const total = S.gold - before;
    const rw = S.waveInfo ? S.waveInfo.reward : 1;
    const bonus = Math.round((30 + S.wave * 6) * rw);
    const farmIncome = farms.reduce((sum, tw) => sum + Math.round(tw.def.levels[tw.lvl - 1].income * rw), 0);
    S.castle.hp = 100;
    S.castle.repairCd = 0;
    const repair1 = TD.Game.castleRepairCost();
    TD.Game.castleRepair();
    S.castle.repairCd = 0;
    const repair2 = TD.Game.castleRepairCost();
    TD.Game.castleRepair();
    return {
      farmCount: farms.length,
      farmCosts: costs,
      farmCostsIncreasing: costs.length === 3 && costs[0] < costs[1] && costs[1] < costs[2],
      waveIncome: total,
      expectedIncome: bonus + farmIncome,
      incomeMatches: total === bonus + farmIncome,
      repairCosts: [repair1, repair2],
      repairCostsIncreasing: repair1 < repair2,
      repairCount: S.castle.repairCount
    };
  });
  console.log('economy audit', JSON.stringify(audit));
  console.log('errors', JSON.stringify(errs));
  await browser.close();
  if (!audit.farmCostsIncreasing || !audit.incomeMatches || !audit.repairCostsIncreasing || audit.repairCount !== 2 || errs.length) process.exitCode = 1;
})();
