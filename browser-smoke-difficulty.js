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

  const audit = await page.evaluate(() => {
    const keys = [1, 2, 3, 4, 5];
    const stats = keys.map(k => TD.TIER_STATS[k]);
    const monotonic = field => stats.every((s, i) => i === 0 || s[field] > stats[i - 1][field]);

    const waves = keys.map(tier => {
      const wave = TD.genWave(10, tier, 0);
      const effectiveHp = wave.groups.reduce((sum, g) => sum + TD.CREEPS[g[0]].hp * g[1], 0) * wave.hpScale;
      return { tier, effectiveHp, reward: wave.reward, groupsHaveTag: wave.groups.every(g => g.length >= 3) };
    });

    TD.Game.reset('twin');
    TD.Game.setTier(5);
    const S = TD.Game.S();
    S.wave = 4;
    TD.Game.startWave();
    S.spawnQ = [];
    S.creeps = [];
    TD.Game.spawn('ogrelord', 0, 0, 'towerbuster');
    const boss = S.creeps[0];
    const expectedSpeed = TD.TIER_STATS[5].speed;

    boss.prog = boss.ptotal - 1;
    boss.hp = boss.maxHp = 100000;
    for (let i = 0; i < 100 && !boss.siege; i++) TD.Game.update(0.01);
    boss.atkCd = 0;
    const castleBefore = S.castle.hp;
    const damageBefore = S.ws.castleDmg;
    const timeBefore = S.time;
    TD.Game.update(0.01);
    const timeAfter = S.time;
    const expectedCastleDamage = Math.round(boss.def.dmg * TD.TIER_STATS[5].atk * (1 + 0.06 * (S.wave - 1)));
    const actualCastleDamage = S.ws.castleDmg - damageBefore;

    S.spawnQ = [];
    S.creeps = [];
    TD.Game.spawn('wolfrider', 0, 0, 'rush');
    const rushSpeed = S.creeps[0].speedMul;

    const highWave = TD.genWave(5, 5, 3);
    return {
      stats,
      hpIncreasing: monotonic('hp'),
      atkIncreasing: monotonic('atk'),
      speedIncreasing: monotonic('speed'),
      rewardIncreasing: monotonic('reward'),
      specialIncreasing: monotonic('special'),
      waves,
      effectiveHpIncreasing: waves.every((w, i) => i === 0 || w.effectiveHp > waves[i - 1].effectiveHp),
      rewardByWaveIncreasing: waves.every((w, i) => i === 0 || w.reward > waves[i - 1].reward),
      allGroupsHaveTagSlot: waves.every(w => w.groupsHaveTag),
      highTierBehaviorTags: highWave.groups.filter(g => g[2]).length,
      bossBehavior: boss.behavior,
      bossSpeedMul: boss.speedMul,
      expectedSpeed,
      speedMatches: Math.abs(boss.speedMul - expectedSpeed) < 0.0001,
      rushSpeed,
      rushMatches: Math.abs(rushSpeed - TD.TIER_STATS[5].speed * 1.15) < 0.0001,
      castleBefore,
      castleAfter: S.castle.hp,
      bossSiege: boss.siege,
      bossDead: boss.dead,
      game_over: S.over,
      waveActive: S.waveActive,
      creepCount: S.creeps.length,
      timeBefore,
      timeAfter,
      bossAtkCd: boss.atkCd,
      bossHp: boss.hp,
      actualCastleDamage,
      expectedCastleDamage,
      castleDamageMatches: actualCastleDamage === expectedCastleDamage
    };
  });

  console.log('difficulty audit', JSON.stringify(audit));
  console.log('errors', JSON.stringify(errs));
  await browser.close();
  const passed = audit.hpIncreasing && audit.atkIncreasing && audit.speedIncreasing && audit.rewardIncreasing &&
    audit.specialIncreasing && audit.effectiveHpIncreasing && audit.rewardByWaveIncreasing &&
    audit.allGroupsHaveTagSlot && audit.highTierBehaviorTags > 0 && audit.speedMatches &&
    audit.rushMatches && audit.castleDamageMatches && errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => {
  console.error(err);
  process.exit(1);
});
