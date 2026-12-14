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
    waitUntil: 'domcontentloaded', timeout: 60000
  });
  await page.waitForSelector('.mapcard[data-map="siege"]', { timeout: 120000 });

  const audit = await page.evaluate(() => {
    const airKeys = ['airHarpy', 'airGargoyle', 'airBat'];
    const groundPoolClean = TD.WC3_WAVE_ORDER.every(key => !TD.CREEPS[key].airOnly);
    const lowTiersClean = [1, 2].every(tier => {
      for (let w = 1; w <= TD.WAVES; w++) if (TD.buildAirRaids(w, tier, 2, 3).length) return false;
      return true;
    });
    const eligibleCounts = [3, 4, 5].map(tier => {
      let n = 0;
      for (let w = 1; w <= TD.WAVES; w++) if (TD.buildAirRaids(w, tier, TD.MAP_SEED.siege, 3).length) n++;
      return n;
    });
    const deterministic = JSON.stringify(TD.buildAirRaids(20, 5, TD.MAP_SEED.siege, 3)) ===
      JSON.stringify(TD.buildAirRaids(20, 5, TD.MAP_SEED.siege, 3));

    let raid = null;
    for (let w = 1; w <= TD.WAVES && !raid; w++) {
      const item = TD.buildAirRaids(w, 5, TD.MAP_SEED.siege, 3)[0];
      if (item) raid = Object.assign({ wave: w, tier: 5 }, item);
    }
    if (!raid) throw new Error('no inferno air raid sample');

    TD.Game.reset('siege');
    while (TD.Game.S().tier < raid.tier) TD.Game.setTier(1);
    const S = TD.Game.S();
    S.wave = raid.wave - 1;
    S.spawnQ = []; S.creeps = []; S.towers = []; S.shots = []; S.fx = [];
    TD.Game.startWave();
    const airQueue = S.spawnQ.filter(q => q.air);
    const queueHasAir = airQueue.length > 0;
    const queuedAirCount = airQueue.length;
    const queuedAirType = (airQueue[0] || {}).type;
    const groundQueueClean = S.spawnQ.filter(q => !q.air).every(q => !TD.CREEPS[q.type].airOnly);

    S.spawnQ = []; S.creeps = []; S.towers = []; S.shots = []; S.fx = [];
    TD.Game.spawnAir('airHarpy', 0);
    const flyer = S.creeps[0];
    const portal = TD.World.portals[0];
    const target = TD.World.thCenter;
    const before = { x: flyer.x, y: flyer.y, dist: Math.hypot(target.x - flyer.x, target.y - flyer.y), prog: flyer.prog };
    TD.Game.update(0.1);
    const after = { x: flyer.x, y: flyer.y, dist: Math.hypot(target.x - flyer.x, target.y - flyer.y), prog: flyer.prog, siege: flyer.siege };
    const startsAtPortal = Math.hypot(before.x - portal.x, before.y - portal.y) < 0.01;
    const movesTowardCastle = after.dist < before.dist;
    const progressIncreases = after.prog > before.prog;

    function freeTile() {
      for (let y = 0; y < 46; y++) for (let x = 0; x < 58; x++) {
        if (TD.World.get(x, y) === TD.World.FREE) return [x, y];
      }
      throw new Error('no free tile');
    }
    function towerTargetTest(type) {
      S.spawnQ = []; S.creeps = []; S.towers = []; S.shots = []; S.fx = [];
      S.gold = 100000;
      const spot = freeTile();
      const tw = TD.Game.build(type, spot[0], spot[1]);
      TD.Game.spawnAir('airHarpy', 0);
      const air = S.creeps[0];
      air.x = tw.x + 35; air.y = tw.y; air.prog = 0.2; air.siege = false;
      TD.Game.update(0.12);
      return tw.target === air;
    }
    const guardTargetsAir = towerTargetTest('guard');
    const cannonSkipsAir = !towerTargetTest('cannon');

    function siegeAudit(type) {
      S.spawnQ = []; S.creeps = []; S.towers = []; S.shots = []; S.fx = [];
      TD.Game.spawnAir(type, 0);
      const c = S.creeps[0];
      c.hp = c.maxHp = 10000000; c.siege = true; c.atkCd = 0;
      const beforeDmg = S.ws.castleDmg;
      TD.Game.update(0.01);
      return { rate: c.def.atkRate, nextCd: c.atkCd, damage: S.ws.castleDmg - beforeDmg, dead: c.dead };
    }
    const light = siegeAudit('airHarpy');
    const heavy = siegeAudit('airBat');

    const airAssets = airKeys.map(key => ({
      key,
      unit: !!TD.ASSETS.getUnit(key),
      anim: !!TD.ASSETS.getAnim(key)
    }));

    return {
      airKeys, groundPoolClean, lowTiersClean, eligibleCounts, deterministic, raid,
      airAssets, airAssetsLoaded: airAssets.every(a => a.unit && a.anim),
      queueHasAir, queuedAirCount, queuedAirType, groundQueueClean,
      startsAtPortal, movesTowardCastle, progressIncreases, airFlag: flyer.air, flyingFlag: flyer.def.flying,
      guardTargetsAir, cannonSkipsAir,
      light, heavy,
      lightFaster: light.rate < heavy.rate,
      heavyHitsHarder: heavy.damage > light.damage,
      bothSurviveOneHit: !light.dead && !heavy.dead
    };
  });

  console.log('air raid audit', JSON.stringify(audit));
  console.log('errors', JSON.stringify(errs));
  await browser.close();
  const passed = audit.groundPoolClean && audit.lowTiersClean && audit.eligibleCounts.every(n => n > 0) &&
    audit.deterministic && audit.queueHasAir && audit.queuedAirCount === audit.raid.count && audit.groundQueueClean && audit.startsAtPortal &&
    audit.movesTowardCastle && audit.progressIncreases && audit.airFlag && audit.flyingFlag &&
    audit.guardTargetsAir && audit.cannonSkipsAir && audit.lightFaster && audit.heavyHitsHarder &&
    audit.airAssetsLoaded && audit.bothSurviveOneHit && errs.length === 0;
  if (!passed) process.exitCode = 1;
})().catch(err => {
  console.error(err);
  process.exit(1);
});
