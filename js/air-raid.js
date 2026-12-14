'use strict';
/* ============ 高难度空袭：直线飞行，不进入普通地面波次池 ============ */
TD.WC3_ENEMY_ORDER.push('airHarpy', 'airGargoyle', 'airBat');
TD.WC3_ENEMIES.airHarpy = {
  name: '鹰身女妖袭击者', sourceId: 'nhar', sourceName: 'harpyscout',
  attackSfx: 'abilities/weapons/arrow/arrowattack1.wav', deathSfx: 'units/creeps/harpy/harpydeath.wav',
  hp: 46, speed: 84, armor: 'flying', bounty: 3, r: 13, dmg: 7, color: '#9a7ba2',
  assetKey: 'harpy', render: true, flying: true, airOnly: true, atkRate: 0.8, deathDur: 0.8
};
TD.WC3_ENEMIES.airGargoyle = {
  name: '石像鬼哨卫', sourceId: 'ugar', sourceName: 'gargoyle',
  attackSfx: 'sound/units/combat/woodmediumbashflesh1.wav', deathSfx: 'units/undead/gargoyle/gargoyledeath1.wav',
  hp: 165, speed: 58, armor: 'flying', bounty: 6, r: 16, dmg: 15, color: '#7b6a8c',
  assetKey: 'gargoyle', render: true, flying: true, airOnly: true, atkRate: 1.5, deathDur: 0.8
};
TD.WC3_ENEMIES.airBat = {
  name: '巨魔蝙蝠骑士', sourceId: 'otbr', sourceName: 'trollbatrider',
  attackSfx: 'abilities/weapons/batriderspell/batridermissile1.wav', deathSfx: 'units/creeps/bat/batdeath.wav',
  hp: 500, speed: 36, armor: 'flying', bounty: 14, r: 21, dmg: 32, color: '#8b5c3d',
  assetKey: 'bat', render: true, flying: true, airOnly: true, atkRate: 2.4, deathDur: 0.8
};
TD.AIR_RAID = {
  tiers: {
    3: { unlock: 8, chance: 0.18, ramp: 0.20, cap: 0.35, count: [2, 3] },
    4: { unlock: 7, chance: 0.24, ramp: 0.24, cap: 0.48, count: [2, 4] },
    5: { unlock: 6, chance: 0.30, ramp: 0.30, cap: 0.60, count: [3, 5] }
  }
};
TD.airRaidHash = function (text) {
  let hash = 0x811c9dc5;
  text = String(text);
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
};
TD.airRaidHpScale = function (wave, tier) {
  const k = tier === 5 ? 1.18 : (tier === 4 ? 1.09 : 1);
  return Math.max(1, 0.82 + 0.056 * (wave - 1)) * k;
};
TD.buildAirRaids = function (wave, tier, seed, lanes) {
  const cfg = TD.AIR_RAID.tiers[tier];
  lanes = Math.max(1, lanes || 1);
  if (!cfg || wave < cfg.unlock) return [];
  const progress = Math.min(1, (wave - cfg.unlock) / Math.max(1, TD.WAVES - cfg.unlock));
  const chance = Math.min(cfg.cap, cfg.chance + progress * cfg.ramp);
  const key = TD.airRaidHash('air:' + wave + ':' + tier + ':' + (seed || 0) + ':' + lanes);
  if ((key % 10000) / 10000 >= chance) return [];
  const pool = ['airHarpy'];
  if (wave >= cfg.unlock + 3) pool.push('airGargoyle');
  if (wave >= cfg.unlock + 8) pool.push('airBat');
  const type = pool[(key >>> 16) % pool.length];
  const n = cfg.count[0] + ((key >>> 8) % (cfg.count[1] - cfg.count[0] + 1));
  const path = (key >>> 4) % lanes;
  const t = 2.5 + ((key >>> 12) % 11);
  return [{ t: t, type: type, path: path, count: n }];
};
