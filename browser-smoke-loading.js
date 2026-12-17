'use strict';
/* 首屏加载流程冒烟测试：选图界面应先出现，素材完成后才允许进入战场。 */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });

  await page.route('**/assets/**', async route => {
    await new Promise(resolve => setTimeout(resolve, 2000));
    await route.continue();
  });

  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  await page.waitForSelector('.supportCard', { timeout: 120000 });
  const initial = await page.evaluate(() => ({
    support: !!document.querySelector('.supportCard'),
    mapCards: document.querySelectorAll('.mapcard').length,
    disabledStarts: Array.from(document.querySelectorAll('.mapcard .start')).every(b => b.classList.contains('off')),
    loadingText: document.body.innerText.includes('原生素材加载中')
  }));

  await page.click('.mapcard[data-map="twin"]');
  const blockedByGate = await page.evaluate(() => TD.HUD.state.started === false && document.querySelectorAll('.mapcard').length === 3);
  await page.waitForFunction(() => Array.from(document.querySelectorAll('.mapcard .start')).every(b => !b.classList.contains('off')), null, { timeout: 120000 });
  await page.click('.mapcard[data-map="twin"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  const entered = await page.evaluate(() => ({
    started: TD.HUD.state.started,
    overlayHidden: getComputedStyle(document.getElementById('overlay')).display === 'none',
    map: TD.Game.map().name
  }));

  const audit = { initial, blockedByGate, entered, errors: errs };
  console.log('loading audit', JSON.stringify(audit));
  await browser.close();

  const passed = initial.support && initial.mapCards === 3 && initial.disabledStarts && initial.loadingText &&
    blockedByGate && entered.started && entered.overlayHidden && entered.map === '双门峡谷' && errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => { console.error('FAILED', err); process.exit(1); });
