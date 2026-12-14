'use strict';
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });

  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  const initial = await page.evaluate(() => ({
    startButtonHidden: getComputedStyle(document.getElementById('ovBtn')).display === 'none',
    loadingShown: /正在加载/.test(document.getElementById('ovBody').textContent)
  }));

  await page.waitForSelector('.mapcard[data-map="twin"] .start', { timeout: 120000 });
  const menu = await page.evaluate(() => ({
    mapCards: document.querySelectorAll('.mapcard').length,
    startLabels: document.querySelectorAll('.mapcard .start').length,
    startButtonHidden: getComputedStyle(document.getElementById('ovBtn')).display === 'none'
  }));

  await page.click('.mapcard[data-map="twin"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  const entered = await page.evaluate(() => ({
    started: TD.HUD.state.started,
    overlayHidden: getComputedStyle(document.getElementById('overlay')).display === 'none',
    map: TD.Game.map().name,
    wave: TD.Game.S().wave
  }));

  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  const battle = await page.evaluate(() => {
    const S = TD.Game.S();
    return { wave: S.wave, active: S.waveActive, creeps: S.creeps.length, spawnQueue: S.spawnQ.length };
  });

  const audit = { initial, menu, entered, battle, errors: errs };
  console.log('start audit', JSON.stringify(audit));
  await browser.close();
  const passed = initial.startButtonHidden && !initial.loadingShown && menu.mapCards === 3 &&
    menu.startLabels === 3 && menu.startButtonHidden && entered.started && entered.overlayHidden &&
    entered.map === '双门峡谷' && battle.active && battle.wave === 1 && battle.creeps > 0 &&
    errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => {
  console.error(err);
  process.exit(1);
});
