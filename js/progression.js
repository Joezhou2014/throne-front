'use strict';
/* ============ 深度优化：难度、动态经济、行为、解锁与高级塔 ============ */
TD.TIER_STATS = { 1: { hp: 1.00, atk: 1.00, speed: 1.00, reward: 1.00, special: 0.00, count: 1.00 }, 2: { hp: 1.22, atk: 1.18, speed: 1.04, reward: 1.08, special: 0.14, count: 1.08 }, 3: { hp: 2.20, atk: 1.60, speed: 1.12, reward: 1.35, special: 0.45, count: 1.45 }, 4: { hp: 2.60, atk: 1.90, speed: 1.18, reward: 1.55, special: 0.58, count: 1.58 }, 5: { hp: 3.55, atk: 2.40, speed: 1.28, reward: 1.75, special: 0.78, count: 1.90 } };
TD.UNIT_BEHAVIORS = {
  assassin: 'rush', wolfrider: 'rush', direwolf: 'rush',
  felguard: 'towerbuster', ogrelord: 'towerbuster', infernal: 'towerbuster',
  shaman: 'caster', revenant: 'caster',
  sapper: 'suicider', doomguard: 'crusher'
};
TD.BEHAVIOR_LABELS = {
  rush: '突袭', towerbuster: '拆塔', caster: '施法', suicider: '自爆', crusher: '重击'
};
TD.farmCost = function (count) {
  return Math.ceil(80 * Math.pow(1.28, count) / 5) * 5;
};
TD.castleRepairCost = function (count) {
  return Math.round(60 * Math.pow(1.35, count));
};
TD.castleRepairAmount = function (wave, tier) { const efficiency = tier === 5 ? 0.35 : tier === 4 ? 0.40 : tier === 3 ? 0.45 : tier === 2 ? 0.90 : 1; return Math.round((180 + wave * 8) * efficiency); };
TD.castleRepairCooldown = function (count, tier) { const pressure = tier === 5 ? 3 : tier === 4 ? 2 : tier === 3 ? 1 : 0; return 5 + pressure + Math.min(10, count * 0.5); };
TD.WEATHER_EFFECTS = {
  day: { range: 1, damage: 1, rate: 1, speed: 1, slow: 1, chain: 1 },
  sunset: { range: 0.85, damage: 1, rate: 1, speed: 1.15, slow: 1, chain: 1 },
  rain: { range: 1, damage: 1, rate: 1, speed: 0.95, slow: 1, chain: 1.20, typeDamage: { cannon: 0.85, storm: 1.20 } },
  snow: { range: 1, damage: 1, rate: 1.15, speed: 0.82, slow: 1.15, chain: 1, typeDamage: { frost: 1.15 }, typeRate: { guard: 1.15, cannon: 1.15 } },
  hurricane: { range: 1, damage: 1, rate: 1, speed: 1, slow: 1, chain: 1, typeRate: { guard: 1.20, cannon: 1.20, boulder: 1.20, dalaran: 1.20 } }
};

TD.TOWERS.guard.levels = [
  { dmg: 12, rate: 0.75, range: 150 },
  { dmg: 22, rate: 0.65, range: 165, up: 60 },
  { dmg: 40, rate: 0.55, range: 182, up: 110 },
  { dmg: 62, rate: 0.50, range: 192, up: 180 },
  { dmg: 90, rate: 0.45, range: 200, up: 290 }
];
TD.TOWERS.cannon.levels = [
  { dmg: 36, rate: 2.2, range: 170, splash: 55 },
  { dmg: 68, rate: 2.0, range: 185, splash: 65, up: 90 },
  { dmg: 125, rate: 1.8, range: 200, splash: 80, up: 160 },
  { dmg: 190, rate: 1.75, range: 205, splash: 90, up: 270 },
  { dmg: 275, rate: 1.7, range: 210, splash: 100, up: 430 }
];
TD.TOWERS.arcane.levels = [
  { dmg: 30, rate: 1.3, range: 185 },
  { dmg: 56, rate: 1.2, range: 205, up: 110 },
  { dmg: 100, rate: 1.05, range: 215, up: 190 },
  { dmg: 150, rate: 0.95, range: 220, up: 300 },
  { dmg: 220, rate: 0.85, range: 225, up: 470 }
];
TD.TOWERS.frost.levels = [
  { dmg: 8, rate: 1.0, range: 150, slow: 0.35, slowDur: 2.0, splash: 45 },
  { dmg: 15, rate: 0.9, range: 165, slow: 0.45, slowDur: 2.4, splash: 55, up: 85 },
  { dmg: 26, rate: 0.8, range: 172, slow: 0.55, slowDur: 2.8, splash: 65, up: 150 },
  { dmg: 38, rate: 0.75, range: 175, slow: 0.58, slowDur: 3.0, splash: 72, up: 240 },
  { dmg: 54, rate: 0.7, range: 175, slow: 0.60, slowDur: 3.2, splash: 80, up: 380 }
];
TD.TOWERS.storm.levels = [
  { dmg: 50, rate: 1.8, range: 200, chain: 3 },
  { dmg: 92, rate: 1.65, range: 210, chain: 4, up: 150 },
  { dmg: 165, rate: 2.0, range: 185, chain: 5, up: 260 },
  { dmg: 230, rate: 2.1, range: 188, chain: 5, up: 400 },
  { dmg: 320, rate: 2.2, range: 190, chain: 5, up: 620 }
];
TD.ADVANCED_TOWERS = {
  dalaran: {
    name: '达拉安守卫塔', tag: '穿刺 · 单体 · 克制突袭', hotkey: '7', cost: 300, key: 'dalaran', hp: 420, startLevel: 3,
    unlock: { wave: 8, cost: 180 },
    desc: '达拉安的精锐守卫塔，单体伤害极高，尤其擅长斩杀直奔王城的突袭单位。',
    levels: [
      { dmg: 55, rate: 0.9, range: 180 },
      { dmg: 60, rate: 0.85, range: 185 },
      { dmg: 72, rate: 0.8, range: 190 },
      { dmg: 108, rate: 0.7, range: 200, up: 320 },
      { dmg: 160, rate: 0.62, range: 210, up: 520 }
    ],
    dmgType: 'pierce', proj: 'dalaran', air: true
  },
  boulder: {
    name: '巨石塔', tag: '攻城 · 溅射 · 克制重甲', hotkey: '8', cost: 360, key: 'boulder', hp: 520, startLevel: 3,
    unlock: { wave: 12, cost: 240 },
    desc: '投掷巨型岩块，对重甲单位造成毁灭性溅射伤害。',
    levels: [
      { dmg: 115, rate: 2.8, range: 170, splash: 55 },
      { dmg: 122, rate: 2.7, range: 175, splash: 58 },
      { dmg: 135, rate: 2.6, range: 175, splash: 62 },
      { dmg: 215, rate: 2.4, range: 185, splash: 72, up: 380 },
      { dmg: 330, rate: 2.2, range: 195, splash: 82, up: 620 }
    ],
    dmgType: 'siege', proj: 'boulder', air: false
  },
  flame: {
    name: '烈焰塔', tag: '魔法 · 燃烧 · 克制密集', hotkey: '9', cost: 430, key: 'flame', hp: 380, startLevel: 3,
    unlock: { wave: 16, cost: 300 },
    desc: '喷吐持续燃烧的烈焰，对密集小怪与轻甲单位效果极佳。',
    levels: [
      { dmg: 38, rate: 0.6, range: 155, burn: 7, burnDur: 3 },
      { dmg: 40, rate: 0.58, range: 160, burn: 8, burnDur: 3 },
      { dmg: 45, rate: 0.55, range: 160, burn: 9, burnDur: 3 },
      { dmg: 70, rate: 0.5, range: 170, burn: 13, burnDur: 3, up: 400 },
      { dmg: 105, rate: 0.45, range: 180, burn: 18, burnDur: 3, up: 640 }
    ],
    dmgType: 'magic', proj: 'flame', air: true
  },
  energy: {
    name: '能量塔', tag: '魔法 · 光束 · 克制首领', hotkey: '0', cost: 520, key: 'energy', hp: 360, startLevel: 3,
    unlock: { wave: 20, cost: 380 },
    desc: '聚焦高能光束，对首领与高生命目标造成额外伤害。',
    levels: [
      { dmg: 78, rate: 0.5, range: 195 },
      { dmg: 82, rate: 0.48, range: 200 },
      { dmg: 90, rate: 0.45, range: 205 },
      { dmg: 135, rate: 0.4, range: 210, up: 480 },
      { dmg: 200, rate: 0.35, range: 215, up: 760 }
    ],
    dmgType: 'magic', proj: 'energy', air: true
  },
  death: {
    name: '死亡塔', tag: '魔法 · 诅咒 · 削弱', hotkey: 'Q', cost: 650, key: 'death', hp: 340, startLevel: 3,
    unlock: { wave: 24, cost: 450 },
    desc: '释放诅咒，削弱敌人的护甲与攻击，为王城争取喘息。',
    levels: [
      { dmg: 48, rate: 1.0, range: 175, curse: 0.12, curseDur: 3 },
      { dmg: 52, rate: 0.95, range: 180, curse: 0.14, curseDur: 3 },
      { dmg: 58, rate: 0.9, range: 180, curse: 0.16, curseDur: 3 },
      { dmg: 82, rate: 0.85, range: 190, curse: 0.20, curseDur: 3.5, up: 520 },
      { dmg: 115, rate: 0.8, range: 200, curse: 0.25, curseDur: 4, up: 820 }
    ],
    dmgType: 'magic', proj: 'death', air: true
  }
};
Object.keys(TD.ADVANCED_TOWERS).forEach(function (key) { TD.TOWERS[key] = TD.ADVANCED_TOWERS[key]; });
TD.BUILD_ORDER = ['guard', 'cannon', 'arcane', 'frost', 'storm', 'dalaran', 'boulder', 'flame', 'energy', 'death', 'farm'];
TD.TOWER_ORDER = TD.BUILD_ORDER.slice(0, -1);

TD.TOWER_SKILLS = {
  arcane: {
    4: { id: 'manaBurn', name: '法力燃烧', interval: 7, radius: 65, targets: 3, dmg: 24, hpRatio: 0.045, cap: 90, effect: 'mana-burn', sound: 'skillManaBurn' },
    5: { id: 'manaBurn', name: '法力灼烧', interval: 6, radius: 75, targets: 4, dmg: 34, hpRatio: 0.060, cap: 120, effect: 'mana-burn', sound: 'skillManaBurn' }
  },
  frost: {
    4: { id: 'frostNova', name: '霜冻新星', interval: 6, radius: 78, dmg: 20, freeze: 1.1, effect: 'frost-nova', sound: 'skillFrostNova' },
    5: { id: 'frostNova', name: '极寒新星', interval: 5, radius: 92, dmg: 30, freeze: 1.6, effect: 'frost-nova', sound: 'skillFrostNova' }
  },
  storm: {
    4: { id: 'forkedLightning', name: '连锁闪电', interval: 6, targets: 5, dmg: 150, effect: 'forked-lightning', sound: 'skillLightningBolt' },
    5: { id: 'forkedLightning', name: '狂暴闪电', interval: 5, targets: 6, dmg: 210, effect: 'forked-lightning', sound: 'skillLightningBolt' }
  },
  boulder: {
    4: { id: 'shockwave', name: '震荡波', interval: 8, radius: 85, dmg: 160, stun: 1.0, center: 'tower', effect: 'shockwave', sound: 'skillShockwave' },
    5: { id: 'shockwave', name: '大地裂震', interval: 7, radius: 100, dmg: 230, stun: 1.5, center: 'tower', effect: 'shockwave', sound: 'skillShockwave' }
  },
  flame: {
    4: { id: 'flameStrike', name: '烈焰风暴', interval: 7, radius: 68, dmg: 72, burn: 13, burnDur: 3, effect: 'flame-strike', sound: 'skillFlameStrike' },
    5: { id: 'flameStrike', name: '焚天火柱', interval: 6, radius: 82, dmg: 105, burn: 18, burnDur: 4, effect: 'flame-strike', sound: 'skillFlameStrike' }
  },
  energy: {
    4: { id: 'overload', name: '过载聚焦', interval: 6, dmg: 130, bossBonus: 1.8, effect: 'lightning-bolt', sound: 'skillOverload' },
    5: { id: 'overload', name: '湮灭光束', interval: 5, dmg: 190, bossBonus: 2.2, effect: 'lightning-bolt', sound: 'skillOverload' }
  },
  death: {
    4: { id: 'deathCloud', name: '死亡之云', interval: 8, radius: 75, dmg: 45, curse: 0.20, curseDur: 3.5, effect: 'death-coil', sound: 'skillDeathCoil' },
    5: { id: 'deathCloud', name: '凋零领域', interval: 7, radius: 90, dmg: 60, curse: 0.25, curseDur: 4, effect: 'death-coil', sound: 'skillDeathCoil' }
  }
};
Object.keys(TD.TOWER_SKILLS).forEach(function (key) {
  const tower = TD.TOWERS[key];
  Object.keys(TD.TOWER_SKILLS[key]).forEach(function (lvl) {
    tower.levels[lvl - 1].skill = TD.TOWER_SKILLS[key][lvl];
  });
});

TD.lanePressure = function (lanes, tier, wave) {
  lanes = lanes || 1; let lane = 1;
  if (lanes >= 3) lane = tier >= 3 ? 1.45 : (tier === 2 ? 1.12 : 1.08);
  else if (lanes === 2) lane = tier >= 4 ? 1.18 : (tier >= 3 ? 1.08 : 1.06);
  // 单路噩梦/深渊/炼狱：各自渐进加压，深渊始终介于噩梦与炼狱之间。
  else if (tier === 3) lane = 1.04 + Math.min(0.14, Math.max(0, wave - 1) * 0.0035);
  else if (tier === 4) lane = 1.06 + Math.min(0.14, Math.max(0, wave - 1) * 0.0035);
  else if (tier === 5) lane = 1.10 + Math.min(0.22, Math.max(0, wave - 1) * 0.0055);
  let late = 1;
  // 单路高难度已包含专属渐进曲线，不再叠加后期倍率。
  if (wave >= 20 && tier >= 4 && !(lanes === 1 && tier >= 3)) late = 1 + Math.min(0.25, (wave - 20) * 0.0125);
  return lane * late;
};
TD.castleGuardDamage = function (base, tier) { const mul = tier === 5 ? 0.20 : tier === 4 ? 0.25 : tier === 3 ? 0.30 : tier === 2 ? 0.90 : 1; return Math.max(1, Math.round(base * mul)); };
TD.spawnGap = function (tier, lanes) { let gap = TD.SPAWN_GAP; if (tier >= 3) gap -= 0.06 * (tier - 2); if (lanes >= 3) gap -= 0.08; else if (lanes === 2) gap -= 0.04; return Math.max(0.38, gap); };
TD.progressionBehavior = function (type, tier, seed) {
  const base = TD.UNIT_BEHAVIORS[type] || '';
  if (!base) return '';
  const stats = TD.TIER_STATS[tier] || TD.TIER_STATS[1];
  const special = stats.special || 0;
  if (special <= 0) return '';
  const text = type + ':' + tier + ':' + (seed || 0);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return ((hash % 10000) / 10000) < special ? base : '';
};

TD.baseGenWave = TD.genWave;
TD.genWave = function (w, tier, threat, lanes) {
  const wave = TD.baseGenWave(w, tier, threat, lanes || 1);
  const stats = TD.TIER_STATS[tier] || TD.TIER_STATS[1];
  const oldTierHp = 1 + 0.2 * (tier - 1);
  wave.hpScale = wave.hpScale * (stats.hp / oldTierHp);
  wave.reward = stats.reward + 0.06 * (threat || 0) + (tier >= 3 && w > 1 && (w - 1) % 5 === 0 ? (tier === 5 ? 0.08 : tier === 4 ? 0.05 : 0.03) : 0);
  wave.groups = wave.groups.map(function (g) {
    const behavior = TD.progressionBehavior(g[0], tier, w * 31 + (lanes || 1) * 7);
    return [g[0], g[1], behavior];
  });
  const wantedTags = tier === 5 ? 4 : tier === 4 ? 3 : tier === 3 ? 2 : 0;
  let taggedGroups = wave.groups.filter(function (g) { return g[2]; }).length;
  for (const g of wave.groups) {
    if (taggedGroups >= wantedTags) break;
    if (!g[2]) { g[2] = TD.UNIT_BEHAVIORS[g[0]] || 'rush'; taggedGroups++; }
  }
  return wave;
};

TD.MAP_SEED = { kingsroad: 0, twin: 1, siege: 2 };
