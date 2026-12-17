'use strict';
/* 付款 / 支持作者 / 高难度买活冒烟测试 */
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.supportCard', { timeout: 120000 });

  const menu = await page.evaluate(() => {
    const card = document.querySelector('.supportCard');
    const img = card.querySelector('img');
    const box = card.getBoundingClientRect();
    return {
      text: card.innerText,
      amount: card.innerText.includes('¥1.00'),
      mail: !!card.querySelector('a[href="mailto:davidchow2014@163.com"]'),
      qrLoaded: img.complete && img.naturalWidth > 0,
      qrSrc: img.getAttribute('src'),
      visible: box.width > 0 && box.height > 0
    };
  });
  await page.screenshot({ path: path.join(__dirname, 'shots', 'payment-menu.png') });
  await page.locator('.supportQR img').screenshot({ path: path.join(__dirname, 'shots', 'payment-support-qr.png') });
  if (menu.text.indexOf('支持作者，欢迎交流') < 0) throw new Error('menu support copy missing');

  // 普通难度：仍然免费重开本波，不出现付款弹窗。
  await page.click('.mapcard[data-map="kingsroad"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  const beforeFree = await page.evaluate(() => ({ gold: TD.Game.S().gold, wave: TD.Game.S().wave, revives: TD.Game.S().reviveCount }));
  await page.click('#btnRestart');
  await page.click('#btnRestart');
  await page.waitForTimeout(150);
  const freeRestart = await page.evaluate(() => ({
    label: document.getElementById('btnRestart').textContent,
    modalHidden: document.getElementById('payModal').style.display === 'none',
    gold: TD.Game.S().gold,
    wave: TD.Game.S().wave,
    active: TD.Game.S().waveActive,
    revives: TD.Game.S().reviveCount
  }));
  if (freeRestart.modalHidden !== true) throw new Error('normal difficulty opened pay modal');

  // 困难及以上：顶部按钮变为买活，确认后 +288。
  await page.evaluate(() => TD.Game.setTier(1));
  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  const beforeFirst = await page.evaluate(() => TD.Game.S().gold);
  await page.click('#btnRestart');
  await page.waitForSelector('#payModal', { state: 'visible', timeout: 5000 });
  const firstModal = await page.evaluate(() => ({
    text: document.getElementById('payModal').innerText,
    amount: document.getElementById('payModal').innerText.includes('¥1.00'),
    rules: document.getElementById('payModal').innerText.includes('第 11 次开始'),
    mail: document.getElementById('payModal').innerText.includes('davidchow2014@163.com'),
    qrLoaded: (() => { const q = document.querySelector('#payModal .payQR img'); return !!q && q.complete && q.naturalWidth > 0; })(),
    payLink: document.getElementById('payOpen').href,
    orderInput: !!document.getElementById('payOrder'),
    contactInput: !!document.getElementById('payContact'),
    codeInput: !!document.getElementById('payCode'),
    submitButton: !!document.getElementById('paySubmit'),
    useCodeButton: !!document.getElementById('payUseCode')
  }));
  await page.screenshot({ path: path.join(__dirname, 'shots', 'payment-modal.png') });
  await page.locator('#payModal .payQR img').screenshot({ path: path.join(__dirname, 'shots', 'payment-qr-element.png') });
  await page.fill('#payOrder', 'TEST-ORDER-0001');
  await page.fill('#payContact', 'test@example.com');
  await page.fill('#payCode', 'TF-TEST-0001');
  await page.click('#payUseCode');
  await page.waitForTimeout(200);
  const firstPaid = await page.evaluate(() => {
    const S = TD.Game.S();
    return { count: S.reviveCount, active: S.waveActive, over: S.over, gold: S.gold, modalHidden: document.getElementById('payModal').style.display === 'none' };
  });
  if (firstPaid.count !== 1 || firstPaid.active !== false) throw new Error('first paid revive failed');
  if (firstPaid.gold - beforeFirst !== 288) throw new Error('first paid reward mismatch');

  // 第 11 次开始：每次额外 +1000。
  await page.evaluate(() => { TD.Game.S().reviveCount = 10; });
  await page.click('#btnWave');
  await page.waitForFunction(() => TD.Game.S().waveActive === true, null, { timeout: 10000 });
  const beforeEleventh = await page.evaluate(() => TD.Game.S().gold);
  await page.click('#btnRestart');
  await page.waitForSelector('#payModal', { state: 'visible', timeout: 5000 });
  await page.fill('#payOrder', 'TEST-ORDER-0011');
  await page.fill('#payContact', 'test@example.com');
  await page.fill('#payCode', 'TF-TEST-0011');
  await page.click('#payUseCode');
  await page.waitForTimeout(200);
  const eleventh = await page.evaluate(() => ({ count: TD.Game.S().reviveCount, gold: TD.Game.S().gold, active: TD.Game.S().waveActive }));

  // 失败结算界面：困难及以上显示扫码买活，并能通过付款弹窗回到本波。
  await page.evaluate(() => { TD.Game.S().over = 'lose'; });
  await page.waitForSelector('#ovRetry', { timeout: 5000 });
  const overState = await page.evaluate(() => ({
    retryText: document.getElementById('ovRetry').textContent,
    overlayVisible: getComputedStyle(document.getElementById('overlay')).display !== 'none'
  }));
  await page.click('#ovRetry');
  await page.waitForSelector('#payModal', { state: 'visible', timeout: 5000 });
  await page.fill('#payOrder', 'TEST-ORDER-0012');
  await page.fill('#payContact', 'test@example.com');
  await page.fill('#payCode', 'TF-TEST-0012');
  await page.click('#payUseCode');
  await page.waitForTimeout(200);
  const overRevived = await page.evaluate(() => ({
    overlayHidden: getComputedStyle(document.getElementById('overlay')).display === 'none',
    over: TD.Game.S().over,
    active: TD.Game.S().waveActive,
    count: TD.Game.S().reviveCount
  }));

  const audit = { menu, freeRestart, firstModal, firstPaid, eleventh, overState, overRevived, errors: errs };
  console.log('payment audit', JSON.stringify(audit));
  await browser.close();

  const passed = menu.amount && menu.mail && menu.qrLoaded && menu.visible &&
    freeRestart.modalHidden && freeRestart.revives === 0 &&
    firstModal.amount && firstModal.rules && firstModal.mail && firstModal.payLink === 'https://qr.alipay.com/45t17024gmzpya3jk8rji6e' &&
    firstModal.orderInput && firstModal.contactInput && firstModal.codeInput && firstModal.submitButton && firstModal.useCodeButton &&
    firstPaid.count === 1 && firstPaid.gold - beforeFirst === 288 &&
    eleventh.count === 11 && eleventh.active === false && eleventh.gold - beforeEleventh === 1288 &&
    overState.retryText.includes('扫码买活') && overRevived.overlayHidden && overRevived.over === null && errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => { console.error('FAILED', err); process.exit(1); });
