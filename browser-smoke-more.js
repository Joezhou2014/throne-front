'use strict';
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });

  await page.goto('file:///' + path.join(__dirname, 'index.html').replace(/\\/g, '/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.mapcard[data-map="twin"] .start', { timeout: 120000 });
  await page.click('.mapcard[data-map="twin"] .start');
  await page.waitForFunction(() => TD.HUD.state.started === true, null, { timeout: 10000 });
  await page.waitForTimeout(200);

  const audit = await page.evaluate(async () => {
    const G = TD.Game, S = G.S(), W = TD.World, U = TD.UI, UI = U.ui, HUD = TD.HUD;
    const failures = [];
    const check = (name, ok, detail) => {
      if (!ok) failures.push({ name, detail });
      return ok;
    };
    const firstTile = pred => {
      for (let y = 0; y < TD.ROWS; y++) for (let x = 0; x < TD.COLS; x++) if (pred(x, y)) return { x, y };
      return null;
    };
    const free = () => firstTile((x, y) => W.inside(x, y) && W.get(x, y) === W.FREE);

    // 1. First-level upgrade now charges from the next level entry.
    S.wave = 0; S.unlocked = {}; S.gold = 10000;
    let spot = free();
    const guard1 = G.build('guard', spot.x, spot.y);
    check('guardBuild', !!guard1, { spot, gold: S.gold });
    const guardCost = G.upCost(guard1);
    check('guardUpCost', guardCost === TD.TOWERS.guard.levels[1].up, { actual: guardCost, expected: TD.TOWERS.guard.levels[1].up });
    S.gold = guardCost - 1;
    check('guardUpgradeDeniedWhenPoor', G.upgrade(guard1) === false && guard1.lvl === 1 && S.gold === guardCost - 1, { cost: guardCost, gold: S.gold, lvl: guard1.lvl });
    S.gold = guardCost;
    check('guardUpgradeCharges', G.upgrade(guard1) === true && guard1.lvl === 2 && S.gold === 0, { cost: guardCost, gold: S.gold, lvl: guard1.lvl });

    // A second guard is used later for same-type multi-select and batch repair.
    S.gold = 10000;
    spot = free();
    const guard2 = G.build('guard', spot.x, spot.y);
    check('secondGuardBuild', !!guard2, spot);

    // 2. Advanced towers also use the next-level cost and charge correctly.
    S.wave = 20; S.unlocked = {}; S.gold = 10000;
    spot = free();
    const boulder = G.build('boulder', spot.x, spot.y);
    check('boulderBuildAtStartLevel', !!boulder && boulder.lvl === TD.TOWERS.boulder.startLevel, { spot, lvl: boulder && boulder.lvl });
    const boulderCost = G.upCost(boulder);
    check('boulderNextLevelCost', boulderCost === TD.TOWERS.boulder.levels[boulder.lvl].up, { actual: boulderCost, expected: TD.TOWERS.boulder.levels[boulder.lvl].up });
    S.gold = boulderCost - 1;
    check('boulderUpgradeDeniedWhenPoor', G.upgrade(boulder) === false && boulder.lvl === TD.TOWERS.boulder.startLevel, { cost: boulderCost, gold: S.gold });
    S.gold = boulderCost;
    check('boulderUpgradeCharges', G.upgrade(boulder) === true && S.gold === 0, { cost: boulderCost, gold: S.gold, lvl: boulder.lvl });

    // 3. Build rejection reasons are explicit for the common invalid cases.
    const pathTile = firstTile((x, y) => W.get(x, y) === W.PATH);
    const decoTile = firstTile((x, y) => W.get(x, y) === W.DECO);
    const builtTile = firstTile((x, y) => W.get(x, y) === W.BUILT);
    S.wave = 0; S.unlocked = {}; S.gold = 10000;
    check('pathReason', G.buildReason('guard', pathTile.x, pathTile.y) === '在出兵道路或行军路线上', { tile: pathTile, reason: G.buildReason('guard', pathTile.x, pathTile.y) });
    check('decoReason', G.buildReason('guard', decoTile.x, decoTile.y) === '被树木 / 岩石占用', { tile: decoTile, reason: G.buildReason('guard', decoTile.x, decoTile.y) });
    check('builtReason', G.buildReason('guard', builtTile.x, builtTile.y) === '被王城或已有防御塔占用', { tile: builtTile, reason: G.buildReason('guard', builtTile.x, builtTile.y) });
    spot = free();
    check('lockedReason', G.buildReason('death', spot.x, spot.y) === '该建筑尚未解锁', { reason: G.buildReason('death', spot.x, spot.y) });
    S.gold = 0;
    spot = free();
    check('poorReason', G.buildReason('guard', spot.x, spot.y) === '黄金不足', { reason: G.buildReason('guard', spot.x, spot.y) });
    S.gold = 10000;

    // 4. Double-click selects every same-type tower.
    const cv = document.getElementById('game');
    U.centerOn(guard1.x, guard1.y);
    const rect = cv.getBoundingClientRect();
    const sx = rect.left + (guard1.x - U.cam.x) * U.cam.zoom;
    const sy = rect.top + (guard1.y - U.cam.y) * U.cam.zoom;
    cv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, button: 0, clientX: sx, clientY: sy }));
    const guardCount = S.towers.filter(t => t.type === 'guard').length;
    check('doubleClickMulti', UI.sel === guard1 && UI.multi.length === guardCount, { selected: UI.sel === guard1, count: UI.multi.length, expected: guardCount });

    // 5. R repairs selected damaged towers from cheap to expensive, stopping when gold runs out.
    guard1.hp = guard1.maxHp - 10;
    guard2.hp = guard2.maxHp - 50;
    const c1 = G.repairCost(guard1), c2 = G.repairCost(guard2);
    const cheap = c1 <= c2 ? guard1 : guard2, expensive = c1 <= c2 ? guard2 : guard1;
    UI.sel = guard1; UI.multi = [guard1, guard2];
    S.gold = Math.min(c1, c2);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true, cancelable: true }));
    check('batchRepairCheapFirst', cheap.hp === cheap.maxHp && expensive.hp < expensive.maxHp && S.gold === 0, {
      c1, c2, cheapHp: cheap.hp, cheapMax: cheap.maxHp, expensiveHp: expensive.hp, expensiveMax: expensive.maxHp, gold: S.gold
    });

    // 6. A max-level tower keeps the sell slot in the same position and MAX does not sell.
    S.gold = 10000; spot = free();
    const maxTower = G.build('guard', spot.x, spot.y);
    maxTower.lvl = maxTower.def.levels.length;
    maxTower.maxHp = TD.towerHp(maxTower.def, maxTower.lvl);
    maxTower.hp = maxTower.maxHp;
    UI.sel = maxTower; UI.multi = [maxTower];
    HUD.refresh(0.2);
    const slots = Array.from(document.querySelectorAll('#cmd .slot:not(.empty)'));
    const upSlot = slots[0], sellSlot = slots[1];
    check('maxSlotDisabled', upSlot.classList.contains('disabled') && upSlot.textContent.includes('MAX'), { text: upSlot.textContent, cls: upSlot.className });
    check('sellSlotPosition', !!sellSlot && sellSlot.textContent.includes(String(G.sellValue(maxTower))), { sell: sellSlot && sellSlot.textContent });
    const beforeSellValue = G.sellValue(maxTower), beforeGold = S.gold;
    upSlot.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    check('maxClickDoesNotSell', S.towers.indexOf(maxTower) >= 0 && S.gold === beforeGold && G.sellValue(maxTower) === beforeSellValue, {
      exists: S.towers.indexOf(maxTower) >= 0, gold: S.gold, beforeGold
    });

    // 7. Mouse at the canvas edge pans the battlefield.
    U.centerOn(TD.WORLD_W / 2, TD.WORLD_H / 2);
    const before = { x: U.cam.x, y: U.cam.y };
    cv.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, clientX: rect.left + 5, clientY: rect.top + 200 }));
    HUD.panKeys(0.1);
    check('edgePanLeft', U.cam.x < before.x, { before: before.x, after: U.cam.x });
    cv.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, cancelable: true, clientX: rect.left + 500, clientY: rect.top + 200 }));

    // 8. Boss waves are announced one or two waves in advance.
    S.wave = 2; S.threat = 1; S.waveActive = false; S.over = null;
    HUD.refresh(0.2);
    const previewText = document.getElementById('wavePreview').textContent;
    check('bossPreview', previewText.includes('2 波后首领') && previewText.includes(TD.CREEPS.ogrelord.name), previewText);

    // 9. Retry-this-wave restores the pre-wave state and clears terminal failure state.
    S.wave = 0; S.waveActive = false; S.over = null; S.gold = 10000; S.unlocked = {};
    G.callWave();
    S.over = 'lose'; S.breakT = 3; S.spawnClock = 2; S.spawnIdx = 7;
    const retry = G.restartWave();
    check('restartWave', retry === true && S.over === null && S.waveActive === false && S.creeps.length === 0 && S.spawnQ.length === 0 && S.breakT === 0 && S.spawnClock === 0 && S.spawnIdx === 0, {
      retry, over: S.over, active: S.waveActive, creeps: S.creeps.length, queue: S.spawnQ.length, breakT: S.breakT, clock: S.spawnClock, idx: S.spawnIdx
    });

    return {
      failures,
      upgrade: { guardCost, boulderStartLevel: TD.TOWERS.boulder.startLevel, boulderCost },
      multiSelect: { selected: UI.multi.length, guardCount },
      repair: { cheapCost: Math.min(c1, c2), expensiveCost: Math.max(c1, c2), remainingDamage: expensive.maxHp - expensive.hp },
      maxUi: { disabled: upSlot.classList.contains('disabled'), text: upSlot.textContent, sellText: sellSlot.textContent },
      edgePan: { before: before.x, after: U.cam.x },
      retry: { ok: retry, wave: S.wave, over: S.over, active: S.waveActive }
    };
  });

  await browser.close();
  console.log('more fixes audit ' + JSON.stringify(audit));
  if (errors.length || audit.failures.length) {
    console.error('FAILURES ' + JSON.stringify({ errors, failures: audit.failures }));
    process.exit(1);
  }
})().catch(e => { console.error(e); process.exit(1); });
