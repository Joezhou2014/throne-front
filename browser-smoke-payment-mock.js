'use strict';
/* Mock 买活流程冒烟测试：仅验证联调流程，不发起真实支付。 */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  const url = 'file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/') + '?mockpay=1';
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.supportCard', { timeout: 120000 });

  if (!(await page.evaluate(() => TD.Pay.config.mockMode === true))) throw new Error('mock mode not enabled');

  await page.click('.mapcard[data-map="kingsroad"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  await page.evaluate(() => TD.Game.setTier(1));
  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  const beforeFirst = await page.evaluate(() => ({ gold: TD.Game.S().gold, count: TD.Game.S().reviveCount }));
  await page.click('#btnRestart');
  await page.waitForSelector('#payModal', { state: 'visible', timeout: 5000 });

  const modal = await page.evaluate(() => ({
    mockBadge: !!document.querySelector('#payModal .mockBadge'),
    submitText: document.getElementById('paySubmit').textContent.trim(),
    hint: document.getElementById('payMockHint').textContent,
    hasRealPayLink: !!document.getElementById('payOpen'),
    emptyOrder: document.getElementById('payOrder').value === '',
    emptyContact: document.getElementById('payContact').value === '',
    emptyCode: document.getElementById('payCode').value === ''
  }));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'payment-modal-mock.png') });

  await page.click('#paySubmit');
  await page.waitForTimeout(150);
  const generated = await page.evaluate(() => ({
    order: document.getElementById('payOrder').value,
    contact: document.getElementById('payContact').value,
    code: document.getElementById('payCode').value,
    hint: document.getElementById('payMockHint').textContent,
    href: window.location.href
  }));
  await page.click('#payUseCode');
  await page.waitForTimeout(200);
  const firstPaid = await page.evaluate(() => ({
    count: TD.Game.S().reviveCount,
    gold: TD.Game.S().gold,
    active: TD.Game.S().waveActive,
    modalHidden: document.getElementById('payModal').style.display === 'none'
  }));

  // 第 11 次：验证 Mock 下额外赠金同样生效。
  await page.evaluate(() => { TD.Game.S().reviveCount = 10; });
  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  const beforeEleventh = await page.evaluate(() => TD.Game.S().gold);
  await page.click('#btnRestart');
  await page.waitForSelector('#payModal', { state: 'visible', timeout: 5000 });
  await page.click('#paySubmit');
  await page.click('#payUseCode');
  await page.waitForTimeout(200);
  const eleventh = await page.evaluate(() => ({ count: TD.Game.S().reviveCount, gold: TD.Game.S().gold, active: TD.Game.S().waveActive }));

  const audit = { modal, generated, firstPaid, eleventh, errors: errs };
  console.log('payment mock audit', JSON.stringify(audit));
  await browser.close();

  const passed = modal.mockBadge && modal.submitText === '模拟支付成功' && modal.hint.includes('不发起真实付款') &&
    !modal.hasRealPayLink && modal.emptyOrder && modal.emptyContact && modal.emptyCode &&
    generated.order.startsWith('MOCK-ORDER-') && generated.contact === 'mock@throne-front.local' &&
    generated.code.startsWith('MOCK-CODE-') && generated.code.length >= 8 &&
    generated.hint.includes('Mock 支付成功') && !generated.href.startsWith('mailto:') &&
    firstPaid.count === beforeFirst.count + 1 && firstPaid.gold - beforeFirst.gold === 288 &&
    firstPaid.active === false && firstPaid.modalHidden === true &&
    eleventh.count === 11 && eleventh.gold - beforeEleventh === 1288 && eleventh.active === false &&
    errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => { console.error('FAILED', err); process.exit(1); });
