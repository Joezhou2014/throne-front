'use strict';
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await page.goto('file://' + path.join(__dirname, 'index.html').replace(/\\\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.mapcard[data-map="siege"]', { timeout: 120000 });

  const audit = await page.evaluate(() => {
    const failures = [];
    const check = (name, ok, data) => { if (!ok) failures.push({ name, data }); };
    TD.Game.reset('siege');
    while (TD.Game.S().tier < 5) TD.Game.setTier(1);
    const S = TD.Game.S();
    S.wave = 20; S.spawnQ = []; S.creeps = []; S.towers = []; S.shots = []; S.fx = []; S.gold = 100000;
    TD.Game.startWave();
    const total = S.spawnQ.length;
    const seekers = S.spawnQ.filter(q => q.buildingSeeker).length;
    check('seekerRatio', seekers / total <= 0.13, { seekers, total });
    const q = S.spawnQ.find(x => x.buildingSeeker);
    check('hasSeeker', !!q, q);
    if (q) {
      S.spawnQ = [q];
      S.spawnClock = q.t;
      TD.Game.update(0.01);
      const c = S.creeps[S.creeps.length - 1];
      check('seekerGoal', c.goal === 'building', c.goal);
    }

    function freeSpots() {
      const spots = [];
      for (let y = 0; y < TD.ROWS; y++) for (let x = 0; x < TD.COLS; x++) {
        if (TD.World.get(x, y) === TD.World.FREE) spots.push([x, y]);
      }
      if (spots.length < 2) throw new Error('no free spots');
      const a = spots[0];
      const b = spots.find(s => Math.abs(s[0] - a[0]) + Math.abs(s[1] - a[1]) >= 5) || spots[1];
      return [a, b];
    }
    const [farmSpot, towerSpot] = freeSpots();
    const farm = TD.Game.build('farm', farmSpot[0], farmSpot[1]);
    const tower = TD.Game.build('guard', towerSpot[0], towerSpot[1]);
    check('buildings', !!farm && !!tower, { farm, tower });

    function clearState() { S.spawnQ = []; S.creeps = []; S.shots = []; S.fx = []; }
    function placeAndAttack(kind, type, behavior, dx, targetBuilding) {
      clearState();
      if (kind === 'air') TD.Game.spawnAir(type, 0); else TD.Game.spawn(type, 0, 0, behavior);
      const c = S.creeps[0];
      c.goal = 'building';
      c.x = targetBuilding.x + dx;
      c.y = targetBuilding.y;
      c.prog = 0.2; c.siege = false; c.atkCd = 0;
      const before = targetBuilding.hp;
      TD.Game.update(0.02);
      return { before, after: targetBuilding.hp, moved: c.x !== targetBuilding.x + dx };
    }

    const meleeNear = placeAndAttack('ground', 'sapper', 'suicider', TD.TILE, farm);
    check('meleeAttacksAdjacent', meleeNear.after < meleeNear.before, meleeNear);
    const meleeFar = placeAndAttack('ground', 'sapper', 'suicider', TD.TILE * 3, farm);
    check('meleeSkipsFar', meleeFar.after === meleeFar.before, meleeFar);
    const rangedNear = placeAndAttack('ground', 'felguard', 'towerbuster', TD.TILE * 2, farm);
    check('rangedAttacksTwoTiles', rangedNear.after < rangedNear.before, rangedNear);
    const rangedFar = placeAndAttack('ground', 'felguard', 'towerbuster', TD.TILE * 3, farm);
    check('rangedSkipsFar', rangedFar.after === rangedFar.before, rangedFar);
    const airNear = placeAndAttack('air', 'airHarpy', '', TD.TILE * 2, farm);
    check('airAttacksTwoTiles', airNear.after < airNear.before, airNear);
    const airFar = placeAndAttack('air', 'airHarpy', '', TD.TILE * 3, farm);
    check('airSkipsFar', airFar.after === airFar.before, airFar);

    return { failures, total, seekers, ratio: seekers / total };
  });

  console.log('building attack audit', JSON.stringify(audit));
  console.log('errors', JSON.stringify(errs));
  await browser.close();
  if (audit.failures.length || errs.length) process.exitCode = 1;
})().catch(err => {
  console.error(err);
  process.exit(1);
});
