'use strict';
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });

  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('.mapcard[data-map="twin"]', { timeout: 120000 });
  await page.click('.mapcard[data-map="twin"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  await page.waitForTimeout(200);

  const audit = await page.evaluate(() => {
    const failures = [];
    const check = (name, ok, detail) => {
      if (!ok) failures.push({ name, detail });
      return ok;
    };
    const expected = {
      dalaran: { unlockWave: 8, unlockCost: 180, cost: 300 },
      boulder: { unlockWave: 12, unlockCost: 240, cost: 360 },
      flame: { unlockWave: 16, unlockCost: 300, cost: 430 },
      energy: { unlockWave: 20, unlockCost: 380, cost: 520 },
      death: { unlockWave: 24, unlockCost: 450, cost: 650 }
    };
    const keys = Object.keys(expected);
    const meta = keys.map(key => {
      const d = TD.TOWERS[key];
      const e = expected[key];
      if (!d) {
        failures.push({ name: 'definition:' + key, detail: 'missing' });
        return { key, missing: true };
      }
      check('order:' + key, TD.BUILD_ORDER.includes(key), TD.BUILD_ORDER);
      check('levels:' + key, d.levels.length === 5, d.levels.length);
      check('startLevel:' + key, d.startLevel === 3, d.startLevel);
      check('unlockWave:' + key, d.unlock && d.unlock.wave === e.unlockWave, d.unlock && d.unlock.wave);
      check('unlockCost:' + key, d.unlock && d.unlock.cost === e.unlockCost, d.unlock && d.unlock.cost);
      check('cost:' + key, d.cost === e.cost, d.cost);
      check('projectile:' + key, d.proj === key, d.proj);
      return {
        key, startLevel: d.startLevel, levels: d.levels.length,
        unlockWave: d.unlock && d.unlock.wave, unlockCost: d.unlock && d.unlock.cost,
        buildCost: d.cost, projectile: d.proj
      };
    });

    function imageInfo(img) {
      if (!img || !img.complete || !img.naturalWidth) return { ok: false, w: 0, h: 0, alpha: 0, colors: 0 };
      const cv = document.createElement('canvas');
      cv.width = 80; cv.height = 96;
      const g = cv.getContext('2d');
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let alpha = 0;
      const colors = new Set();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 16) continue;
        alpha++;
        colors.add((d[i] >> 4) + ':' + (d[i + 1] >> 4) + ':' + (d[i + 2] >> 4));
      }
      return { ok: alpha >= 200 && colors.size >= 8, w: img.naturalWidth, h: img.naturalHeight, alpha, colors: colors.size };
    }

    const assets = keys.map(key => {
      const icon = imageInfo(TD.ASSETS.getIcon(key));
      const building = imageInfo(TD.ASSETS.getBuilding(key));
      check('icon:' + key, icon.ok, icon);
      check('model:' + key, building.ok, building);
      const launchReady = TD.audio.ready(key);
      const hitReady = TD.audio.ready(key + 'Hit');
      check('sfx-launch:' + key, launchReady, launchReady);
      check('sfx-hit:' + key, hitReady, hitReady);
      return { key, icon, building, launchReady, hitReady };
    });

    const S = TD.Game.S();
    S.wave = 24;
    S.waveActive = false;
    S.inBreak = false;
    S.spawnQ = [];
    S.creeps = [];
    S.shots = [];
    S.fx = [];
    S.gold = 100000;
    const free = [];
    for (let y = 1; y < TD.ROWS && free.length < 8; y++) {
      for (let x = 1; x < TD.COLS && free.length < 8; x++) {
        if (TD.Game.canBuild(x, y)) free.push({ x, y });
      }
    }
    check('freeTiles', free.length >= 8, free.length);

    const built = keys.map((key, i) => {
      const p = free[i];
      const before = TD.Game.buildCost(key);
      const expectedFirstCost = expected[key].cost + expected[key].unlockCost;
      check('firstCost:' + key, before === expectedFirstCost, { before, expectedFirstCost });
      const tw = TD.Game.build(key, p.x, p.y);
      check('build:' + key, !!tw, 'build failed');
      if (!tw) return { key, built: false };
      check('builtLevel:' + key, tw.lvl === 3, tw.lvl);
      const after = TD.Game.buildCost(key);
      check('repeatCost:' + key, after === expected[key].cost, { after, expected: expected[key].cost });
      const up1 = TD.Game.upgrade(tw);
      const up2 = TD.Game.upgrade(tw);
      check('upgrade:' + key, up1 && up2 && tw.lvl === 5, { up1, up2, lvl: tw.lvl });
      return { key, built: true, firstCost: before, repeatCost: after, lvl: tw.lvl };
    });

    const baseSkillKeys = ['arcane', 'frost', 'storm'];
    baseSkillKeys.forEach((key, i) => {
      const p = free[keys.length + i];
      const tw = TD.Game.build(key, p.x, p.y);
      check('skillBuild:' + key, !!tw, 'build failed');
      if (!tw) return;
      tw.lvl = 5;
      tw.maxHp = TD.towerHp(tw.def, 5);
      tw.hp = tw.maxHp;
    });

    const behaviorAudit = (function () {
      const normal = TD.genWave(10, 1, 0);
      const highA = TD.genWave(10, 5, 0);
      const highB = TD.genWave(10, 5, 0);
      const normalTags = normal.groups.filter(g => g[2]).length;
      const highTags = highA.groups.filter(g => g[2]).length;
      const deterministic = JSON.stringify(highA.groups) === JSON.stringify(highB.groups);
      check('normalNoBehaviorTags', normalTags === 0, normal.groups);
      check('highTierBehaviorTags', highTags > 0, highA.groups);
      check('behaviorDeterministic', deterministic, { a: highA.groups, b: highB.groups });
      return { normalTags, highTags, deterministic };
    })();

    ['ogrelord', 'infernal', 'doomguard'].forEach(key => {
      check('heavyArmor:' + key, TD.CREEPS[key].armor === 'heavy', TD.CREEPS[key].armor);
    });

    const allTowers = S.towers.slice();
    const priorityTests = [
      { key: 'dalaran', targetType: 'assassin', targetBehavior: 'rush', otherType: 'grunt', label: 'rush' },
      { key: 'boulder', targetType: 'ogrelord', targetBehavior: '', otherType: 'grunt', label: 'heavy' },
      { key: 'energy', targetType: 'infernal', targetBehavior: '', otherType: 'grunt', label: 'boss' }
    ].map(spec => {
      const tw = allTowers.find(t => t.type === spec.key);
      S.towers = [tw]; S.creeps = []; S.shots = []; S.fx = [];
      TD.Game.spawn(spec.otherType, 0, 0);
      const other = S.creeps[0];
      TD.Game.spawn(spec.targetType, 0, 0, spec.targetBehavior);
      const target = S.creeps[1];
      [other, target].forEach(c => {
        c.x = tw.x + 20; c.y = tw.y; c.siege = true; c.atkCd = 999;
        c.hp = c.maxHp = 1000000; c.burnT = 0; c.burnDmg = 0; c.curseT = 0; c.curseF = 0;
      });
      other.prog = 900; target.prog = 100; tw.cd = 999; tw.target = null;
      TD.Game.update(0.01);
      const selected = tw.target === target;
      check('priority:' + spec.label, selected, { actual: tw.target && tw.target.type, expected: target.type });
      return { key: spec.key, label: spec.label, selected: tw.target && tw.target.type, expected: target.type };
    });

    TD.Weather.setMode('day', true, true);
    const energyTw = allTowers.find(t => t.type === 'energy');
    function energyShotDamage(type) {
      S.towers = [energyTw]; S.creeps = []; S.shots = []; S.fx = [];
      TD.Game.spawn(type, 0, 0);
      const c = S.creeps[0];
      c.x = energyTw.x + 20; c.y = energyTw.y; c.siege = true; c.atkCd = 999; c.hp = c.maxHp = 1000000;
      energyTw.cd = 0; energyTw.target = null;
      TD.Game.update(0.01);
      for (let i = 0; i < 200 && c.hp === c.maxHp; i++) TD.Game.update(0.01);
      const dmg = c.maxHp - c.hp;
      check('energyShotDamage:' + type, dmg > 0, dmg);
      return dmg;
    }
    const normalDamage = energyShotDamage('grunt');
    const bossDamage = energyShotDamage('infernal');
    const energyDmg = energyTw.def.levels[energyTw.lvl - 1].dmg;
    const normalBase = TD.calcDamage('magic', TD.CREEPS.grunt.armor, energyDmg);
    const bossBase = TD.calcDamage('magic', TD.CREEPS.infernal.armor, energyDmg);
    const normalRatio = normalDamage / normalBase;
    const bossRatio = bossDamage / bossBase;
    const energyAudit = { normalDamage, bossDamage, normalBase, bossBase, normalRatio, bossRatio };
    check('energyNormalRatio', Math.abs(normalRatio - 1) < 0.000001, { normalDamage, normalBase, normalRatio });
    check('energyBossRatio', Math.abs(bossRatio - 1.5) < 0.000001, { bossDamage, bossBase, bossRatio });
    const skillKeys = ['arcane', 'frost', 'storm', 'boulder', 'flame', 'energy', 'death'];
    const skillAudit = skillKeys.map(key => {
      const tw = allTowers.find(t => t.type === key);
      check('skillTower:' + key, !!tw, 'missing tower');
      if (!tw) return { key, ok: false };
      const skill = tw.def.levels[4].skill;
      check('skillDef:' + key, !!skill, skill);
      if (!skill) return { key, ok: false };
      S.towers = [tw]; S.creeps = []; S.shots = []; S.fx = [];
      TD.Game.spawn('grunt', 0, 0);
      const c = S.creeps[0];
      c.x = tw.x + 20; c.y = tw.y; c.siege = true; c.atkCd = 999; c.hp = c.maxHp = 1000000000;
      tw.cd = 999; tw.skillCd = 0;
      TD.Game.update(0.02);
      const ok = S.fx.some(f => f.k === 'effect' && f.img === 'effect:' + skill.effect);
      check('skillTrigger:' + key, ok, S.fx.map(f => f.k));
      return { key, effect: skill.effect, ok };
    });

    S.towers = allTowers; S.creeps = []; S.shots = []; S.fx = [];
    const effectKinds = { dalaran: 'hit', boulder: 'boom', flame: 'boom', energy: 'hit', death: 'ring' };
    const combat = built.filter(t => t.built).map(item => {
      const tw = S.towers.find(t => t.type === item.key);
      S.creeps = []; S.shots = []; S.fx = [];
      TD.Game.spawn('grunt', 0, 0);
      const c = S.creeps[0];
      c.x = tw.x + 18; c.y = tw.y;
      c.siege = true; c.atkCd = 999; c.hp = c.maxHp = 1000000;
      tw.cd = 0;
      TD.Game.update(0.02);
      const fired = S.shots.some(s => s.kind === item.key);
      check('shot:' + item.key, fired, S.shots.map(s => s.kind));
      let impacted = false;
      for (let i = 0; i < 180 && !impacted; i++) {
        TD.Game.update(0.03);
        impacted = S.fx.some(f => f.k === effectKinds[item.key]);
      }
      check('impact:' + item.key, impacted, S.fx.map(f => f.k));
      if (item.key === 'flame') check('flameBurn', c.burnT > 0 && c.burnDmg > 0, { burnT: c.burnT, burnDmg: c.burnDmg });
      if (item.key === 'death') check('deathCurse', c.curseT > 0 && c.curseF > 0, { curseT: c.curseT, curseF: c.curseF });
      return { key: item.key, fired, impacted, projectile: item.key, burnT: item.key === 'flame' ? c.burnT : 0, curseT: item.key === 'death' ? c.curseT : 0 };
    });

    TD.Weather.reset(0, 1);
    const lowTierSequence = [0, 3, 6, 9, 12].map(w => TD.Weather.modeForWave(w, 1));
    TD.Weather.reset(1, 1);
    const seededSequence = [0, 3, 6, 9, 12].map(w => TD.Weather.modeForWave(w, 1));
    check('weatherRandomAcrossSeeds', lowTierSequence.join(',') !== seededSequence.join(','), { lowTierSequence, seededSequence });
    const lowWeights = TD.Weather.weightsForTier(1);
    const highWeights = TD.Weather.weightsForTier(5);
    check('weatherWeightsDayMost', lowWeights.day > lowWeights.sunset && lowWeights.sunset > lowWeights.rain && lowWeights.rain > lowWeights.snow, lowWeights);
    check('weatherSpecialIncreasesWithTier', highWeights.rain + highWeights.snow > lowWeights.rain + lowWeights.snow, { lowWeights, highWeights });
    check('weatherSnowStillRarer', highWeights.snow < highWeights.rain, highWeights);
    const sampleWaves = Array.from({ length: 40 }, (_, i) => i * 3);
    const lowSpecial = sampleWaves.filter(w => ['rain', 'snow'].includes(TD.Weather.modeForWave(w, 1))).length;
    const highSpecial = sampleWaves.filter(w => ['rain', 'snow'].includes(TD.Weather.modeForWave(w, 5))).length;
    check('weatherHighTierMoreSpecial', highSpecial > lowSpecial, { lowSpecial, highSpecial });
    const effectTable = {
      day: { range: 1, damage: 1, rate: 1, speed: 1 },
      sunset: { range: 0.85, damage: 1, rate: 1, speed: 1.15 },
      rain: { range: 1, damage: 1, rate: 1, speed: 0.95 },
      snow: { range: 1, damage: 1, rate: 1.15, speed: 0.82 }
    };
    Object.keys(effectTable).forEach(mode => {
      const actual = TD.WEATHER_EFFECTS[mode];
      Object.keys(effectTable[mode]).forEach(field => {
        check('effect:' + mode + ':' + field, Math.abs(actual[field] - effectTable[mode][field]) < 1e-9,
          { actual: actual[field], expected: effectTable[mode][field] });
      });
    });
    check('rainCannonNerf', TD.WEATHER_EFFECTS.rain.typeDamage.cannon === 0.85, TD.WEATHER_EFFECTS.rain.typeDamage);
    check('rainStormBuff', TD.WEATHER_EFFECTS.rain.typeDamage.storm === 1.20, TD.WEATHER_EFFECTS.rain.typeDamage);
    check('snowFrostBuff', TD.WEATHER_EFFECTS.snow.typeDamage.frost === 1.15, TD.WEATHER_EFFECTS.snow.typeDamage);

    S.towers = [];
    const speedTests = ['day', 'sunset', 'rain', 'snow'].map(mode => {
      TD.Weather.setMode(mode, true, true);
      S.creeps = []; S.shots = []; S.fx = [];
      TD.Game.spawn('grunt', 0, 0);
      const c = S.creeps[0];
      c.siege = false; c.slowT = 0; c.slowF = 0; c.hp = c.maxHp = 1000000;
      const before = c.prog;
      TD.Game.update(1);
      const wx = TD.Weather.effects();
      const expectedDelta = c.def.speed * c.speedMul * wx.speed;
      const delta = c.prog - before;
      check('simWeather:' + mode, Math.abs(delta - expectedDelta) < 0.000001, { delta, expectedDelta });
      return { mode, delta, expectedDelta, weatherMode: TD.Weather.state.mode };
    });
    TD.Weather.release();

    return { failures, meta, assets, built, behaviorAudit, priorityTests, energyAudit, skillAudit, combat, lowTierSequence, seededSequence, lowWeights, highWeights, lowSpecial, highSpecial, speedTests };
  });

  await page.keyboard.press('7');
  await page.waitForTimeout(150);
  const uiAudit = await page.evaluate(() => {
    const failures = [];
    const text = document.getElementById('infoText').textContent;
    if (TD.UI.ui.build !== 'dalaran') failures.push({ name: 'buildSelection', detail: TD.UI.ui.build });
    if (!/72/.test(text) || /55/.test(text)) failures.push({ name: 'buildPreviewLevel', detail: text });
    return { build: TD.UI.ui.build, text, failures };
  });
  audit.failures = audit.failures.concat(uiAudit.failures);

  await page.keyboard.press('Escape');
  await page.evaluate(() => TD.Weather.setMode('sunset', true, true));
  await page.waitForTimeout(250);
  const weatherAudit = await page.evaluate(() => {
    const failures = [];
    const text = document.getElementById('infoText').textContent;
    if (!text.includes('塔射程 -15%')) failures.push({ name: 'weatherRangeText', detail: text });
    if (!text.includes('敌速 +15%')) failures.push({ name: 'weatherSpeedText', detail: text });
    return { mode: TD.Weather.state.mode, text, failures };
  });
  audit.failures = audit.failures.concat(weatherAudit.failures);
  audit.weatherUI = weatherAudit;
  await page.evaluate(() => TD.Weather.release());

  if (errors.length) audit.failures = audit.failures.concat(errors.map(e => ({ name: 'browser', detail: e })));
  console.log('stage45 audit', JSON.stringify(audit));
  await browser.close();
  if (audit.failures.length) process.exitCode = 1;
})().catch(err => {
  console.error(err);
  process.exit(1);
});
