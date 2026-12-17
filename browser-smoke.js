'use strict';
/* 浏览器冒烟测试：加载页面、选图、建造、开战、选中王城，收集报错并截图。
   用法：node browser-smoke.js [地图] */
const { chromium } = require('playwright');
const os = require('os'), path = require('path');
const map = process.argv[2] || 'twin';
const dir = path.join(__dirname, 'shots');
require('fs').mkdirSync(dir, { recursive: true });

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '')));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(dir, '1-menu.png') });

  await page.click('.mapcard[data-map="' + map + '"] .start');
  await page.waitForTimeout(400);
  const box = await page.locator('#game').boundingBox();
  const click = async (fx, fy) => { await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy); await page.waitForTimeout(90); };

  for (const p of [[0.32, 0.34], [0.36, 0.4], [0.4, 0.34]]) {
    await page.keyboard.press('1');
    await click(p[0], p[1]);
  }
  await click(0.32, 0.34);
  await page.keyboard.press('u');
  const towerSel = await page.evaluate(() => {
    const sel = TD.UI.ui.sel;
    return { selected: !!sel && sel !== 'castle', type: sel && sel.type, lvl: sel && sel.lvl };
  });
  console.log('tower select', JSON.stringify(towerSel));
  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  await page.keyboard.press('f'); await page.keyboard.press('f'); // x3
  await page.waitForTimeout(9000);
  await page.screenshot({ path: path.join(dir, '2-wave.png') });
  await page.evaluate(() => TD.Weather.setMode('rain', true, true));
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(dir, '2b-rain.png') });
  await page.evaluate(() => TD.Weather.setMode('snow', true, true));
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(dir, '2c-snow.png') });

  await page.keyboard.press('c');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(dir, '3-castle.png') });
  const st1 = await page.evaluate(() => { const S = TD.Game.S(); return { gold: S.gold, wave: S.wave, towers: S.towers.length, creeps: S.creeps.length, castle: S.castle.hp, tier: S.tier, threat: S.threat, cmd: document.getElementById('cmd').children.length, sel: String(TD.UI.ui.sel) }; });
  console.log('state', JSON.stringify(st1));
  const wc3 = await page.evaluate(() => ({
    waveUnits: TD.WC3_WAVE_ORDER.length,
    totalUnits: TD.WC3_ENEMY_ORDER.length,
    waves: TD.WAVES,
    unitGrunt: !!TD.ASSETS.getUnit('grunt'),
    unitDoom: !!TD.ASSETS.getUnit('doomguard'),
    animGrunt: !!TD.ASSETS.getAnim('grunt'),
    animDoom: !!TD.ASSETS.getAnim('doomguard'),
    gruntDeathFrames: (TD.ART.sprites['grunt:death'] || {}).frames ? TD.ART.sprites['grunt:death'].frames.length : 0,
    doomWalkFrames: (TD.ART.sprites['doomguard:walk'] || {}).frames ? TD.ART.sprites['doomguard:walk'].frames.length : 0,
    guardLaunch: TD.audio.ready('arrow'),
    cannonHit: TD.audio.ready('cannonHit'),
    frostHit: TD.audio.ready('frostHit'),
    deathGrunt: TD.audio.ready('death:grunt'),
    deathDoom: TD.audio.ready('death:doomguard'),
    attackGrunt: TD.audio.ready('attack:grunt'),
    attackDoom: TD.audio.ready('attack:doomguard'),
    allUnits: TD.WC3_ENEMY_ORDER.every(k => !!TD.ASSETS.getUnit(k) && !!TD.ASSETS.getAnim(k)),
    allAnimFrames: TD.WC3_ENEMY_ORDER.every(k => ['walk','attack','death'].every(s => ((TD.ART.sprites[k + ':' + s] || {}).frames || []).length === 8)),
    allAttackSfx: TD.WC3_ENEMY_ORDER.every(k => TD.audio.ready('attack:' + k)),
    allDeathSfx: TD.WC3_ENEMY_ORDER.every(k => TD.audio.ready('death:' + k)),
    allTerrainAssets: ['grass', 'dirt', 'plaza', 'treeskin', 'rockskin'].every(k => !!TD.ASSETS.getTerrain(k)),
    allEnvironmentAssets: ['tree0', 'tree1', 'tree2', 'tree3', 'rock0', 'rock1', 'rock2', 'rock3'].every(k => !!TD.ASSETS.getEnvironment(k)),
    terrainCanvas: !!TD.World.terrain(),
    terrainSize: TD.World.terrain() ? [TD.World.terrain().width, TD.World.terrain().height] : [0, 0],
    terrainOpaque: (() => {
      const c = TD.World.terrain();
      if (!c) return false;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let min = 255;
      for (let i = 3; i < d.length; i += 4) min = Math.min(min, d[i]);
      return min === 255;
    })(),
    allWeatherAssets: ['clouds', 'rain', 'snow', 'lightning', 'sunray'].every(k => !!TD.ASSETS.getWeather(k)),
    weatherMode: TD.Weather.state.mode,
    weatherWeights: TD.Weather.state.weights,
    weatherDrawCount: TD.Weather.state.drawCount,
    weatherThunder: TD.audio.ready('weatherThunder'),
    weatherLightning: TD.audio.ready('weatherLightning'),
    weatherRainLoop: TD.Weather.ready('rain'),
    weatherWindLoop: TD.Weather.ready('wind')
  }));
  console.log('wc3 assets', JSON.stringify(wc3));
  const visibleCreep = await page.evaluate(() => {
    const c = TD.Game.S().creeps.find(x => !x.dead);
    if (!c) return null;
    const draw = t => {
      const cv = document.createElement('canvas');
      cv.width = 160; cv.height = 160;
      const g = cv.getContext('2d');
      g.translate(80 - c.x, 120 - c.y);
      TD.ART.creep(g, c, t);
      const d = g.getImageData(0, 0, 160, 160).data;
      let alpha = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 8) alpha++;
      return { alpha, data: d };
    };
    const a = draw(0), b = draw(0.25);
    let delta = 0;
    for (let i = 0; i < a.data.length; i += 4) {
      if (a.data[i + 3] > 8 || b.data[i + 3] > 8) delta++;
    }
    return { type: c.type, alpha: a.alpha, animDelta: delta };
  });
  console.log('visible creep', JSON.stringify(visibleCreep));
  const cards = await page.evaluate(() => {
    const inspect = key => {
      const d = TD.WC3_ENEMIES[key];
      const assetKey = d.assetKey || key;
      const img = TD.ASSETS.getUnit(key);
      if (!img) return { key, alpha: 0, colors: 0 };
      const c = document.createElement('canvas');
      c.width = 80; c.height = 90;
      const g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const data = g.getImageData(0, 0, c.width, c.height).data;
      let alpha = 0;
      const colors = new Set();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 16) continue;
        alpha++;
        colors.add((data[i] >> 4) + ':' + (data[i + 1] >> 4) + ':' + (data[i + 2] >> 4));
      }
      return { key, assetKey, alpha, colors: colors.size };
    };
    return TD.WC3_ENEMY_ORDER.map(inspect);
  });
  const badCards = cards.filter(c => c.alpha < 300 || c.colors < 12);
  console.log('unit cards', JSON.stringify({ total: cards.length, bad: badCards }));
  const forcedDeath = await page.evaluate(() => {
    const S = TD.Game.S();
    const c = S.creeps.find(x => !x.dead);
    if (!c) return null;
    const cx = Math.floor(c.x / TD.TILE), cy = Math.floor(c.y / TD.TILE);
    let tower = null;
    for (let r = 1; r <= 3 && !tower; r++) {
      for (let dy = -r; dy <= r && !tower; dy++) for (let dx = -r; dx <= r && !tower; dx++) {
        tower = TD.Game.build('guard', cx + dx, cy + dy);
      }
    }
    if (!tower) return { built: false };
    c.hp = 1;
    for (let i = 0; i < 180 && !c.dead; i++) TD.Game.update(1 / 60);
    if (c.dead) for (let i = 0; i < 12; i++) TD.Game.update(1 / 60);
    return { built: true, dead: c.dead, type: c.type, t: +c.deathT.toFixed(2), dur: c.deathDur,
      deathSfx: TD.audio.ready('death:' + (c.type === 'mslime' ? 'slime' : c.type)) };
  });
  console.log('forced death', JSON.stringify(forcedDeath));
  const deaths = await page.evaluate(() => TD.Game.S().creeps
    .filter(c => c.dead)
    .map(c => ({ type: c.type, t: +c.deathT.toFixed(2), dur: c.deathDur })));
  console.log('death state', JSON.stringify(deaths));

  // 背景音乐：点击选图后应开始播放，静音按钮可暂停 / 恢复
  const bgmState = () => page.evaluate(() => { const a = document.getElementById('bgm'); return { paused: a.paused, t: +a.currentTime.toFixed(2), dur: Math.round(a.duration), loop: a.loop, vol: a.volume, src: a.currentSrc.split('/').pop(), label: document.getElementById('btnMusic').textContent }; });
  console.log('bgm playing', JSON.stringify(await bgmState()));
  await page.click('#btnMusic'); await page.waitForTimeout(300);
  console.log('bgm muted  ', JSON.stringify(await bgmState()));
  await page.click('#btnMusic'); await page.waitForTimeout(600);
  console.log('bgm resumed', JSON.stringify(await bgmState()));

  // 重开本波（普通难度下测试，避免高难度买活弹窗遮挡）
  await page.evaluate(() => { while (TD.Game.S().tier > 1) TD.Game.setTier(-1); });
  await page.click('#btnRestart'); await page.waitForTimeout(100); await page.click('#btnRestart'); await page.waitForTimeout(300);
  const st2 = await page.evaluate(() => { const S = TD.Game.S(); return { gold: S.gold, wave: S.wave, active: S.waveActive, creeps: S.creeps.length, castle: S.castle.hp, towers: S.towers.length }; });
  console.log('after restart', JSON.stringify(st2));

  // 难度调整 + 退出重选（两次点击）
  await page.click('#tierUp'); await page.waitForTimeout(100);
  await page.click('#btnQuit'); await page.waitForTimeout(100); await page.click('#btnQuit'); await page.waitForTimeout(400);
  const menu = await page.evaluate(() => document.getElementById('overlay').style.display + '|' + document.querySelectorAll('.mapcard').length);
  console.log('menu', menu, 'tier', await page.evaluate(() => TD.Game.S().tier));
  await page.screenshot({ path: path.join(dir, '4-menu-again.png') });

  console.log(errs.length ? errs.join('\n') : 'no errors');
  await browser.close();
  console.log('shots in', dir);
})().catch(e => { console.error('FAILED', e); process.exit(1); });
