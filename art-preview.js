'use strict';
/* 美术预览：把所有预渲染精灵排成一张图并截图，方便目检。
   用法：node art-preview.js */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const dir = path.join(__dirname, 'shots');
fs.mkdirSync(dir, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'));
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const A = TD.ART, names = Object.keys(A.sprites);
    const cv = document.createElement('canvas');
    cv.width = 1500; cv.height = 1000;
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#3d6a30';
    document.body.appendChild(cv);
    const g = cv.getContext('2d');
    g.fillStyle = '#3d6a30'; g.fillRect(0, 0, cv.width, cv.height);
    let x = 20, y = 20, rowH = 0;
    g.font = '12px sans-serif'; g.textAlign = 'center';
    for (const n of names) {
      const s = A.sprites[n];
      const sc = s.w > 90 ? 1 : 2;
      for (let i = 0; i < Math.min(s.frames.length, 4); i++) {
        const w = s.w * sc, h = s.h * sc;
        if (x + w + 10 > cv.width) { x = 20; y += rowH + 26; rowH = 0; }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + w / 2, y + h - 6, w * 0.3, 5, 0, 0, 6.2832); g.fill();
        g.drawImage(s.frames[i], x, y, w, h);
        if (i === 0) { g.fillStyle = '#fff'; g.fillText(n, x + w / 2, y + h + 14); }
        x += w + 8; rowH = Math.max(rowH, h);
      }
      x += 12;
    }
    return { count: names.length, names, h: y + rowH };
  });
  console.log(JSON.stringify(info));
  await page.screenshot({ path: path.join(dir, 'art.png') });
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await browser.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
