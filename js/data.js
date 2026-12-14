'use strict';
/* ============ 全局命名空间与静态数据 ============ */
var TD = globalThis.TD || {};

TD.TILE = 40;
TD.COLS = 44;
TD.ROWS = 30;
TD.WORLD_W = TD.COLS * TD.TILE;
TD.WORLD_H = TD.ROWS * TD.TILE;

/* ---------- 地图：每张图有多条路线，终点都是王城 ---------- */
TD.MAPS = {
  kingsroad: {
    name: '王城大道', diff: '普通', tier: 1,
    desc: '唯一的进攻大道。适合熟悉各类防御塔的搭配。',
    th: { tx: 39, ty: 12, w: 3, h: 3 },
    paths: [
      [[-2, 5], [12, 5], [12, 13], [5, 13], [5, 21], [18, 21], [18, 8], [27, 8],
        [27, 24], [36, 24], [36, 5], [41, 5], [41, 11], [38, 11], [38, 13]]
    ]
  },
  twin: {
    name: '双门峡谷', diff: '困难', tier: 2,
    desc: '西侧与北侧各有一个出兵口，两路在王城前合流。',
    th: { tx: 39, ty: 12, w: 3, h: 3 },
    paths: [
      [[-2, 4], [14, 4], [14, 11], [6, 11], [6, 20], [20, 20], [20, 13], [30, 13], [38, 13]],
      [[26, -2], [26, 5], [33, 5], [33, 17], [30, 17], [30, 13], [38, 13]]
    ]
  },
  siege: {
    name: '三面围城', diff: '噩梦', tier: 3,
    desc: '西、北、南三个方向同时出兵，特殊兵种出现得更早。',
    th: { tx: 39, ty: 12, w: 3, h: 3 },
    paths: [
      [[-2, 3], [10, 3], [10, 10], [4, 10], [4, 18], [16, 18], [16, 8], [28, 8], [28, 13], [38, 13]],
      [[24, -2], [24, 3], [34, 3], [34, 8], [28, 8], [28, 13], [38, 13]],
      [[20, 31], [20, 25], [30, 25], [30, 20], [36, 20], [36, 13], [38, 13]]
    ]
  }
};
TD.MAP_ORDER = ['kingsroad', 'twin', 'siege'];

/* 难度档位：可随时升降，影响生命倍率、特殊兵种出现时间与赏金 */
TD.TIERS = ['', '普通', '困难', '噩梦', '深渊', '炼狱'];
TD.TIER_MAX = 5;
TD.BASH_WAVE = 6;      // 从这一波起，普通小兵也会偶尔拆塔
TD.BASH_CHANCE = 0.22; // 每次判定拆塔的概率

/* ---------- 伤害类型 × 护甲类型 克制表 ---------- */
TD.DMG_TABLE = {
  pierce: { light: 1.0, medium: 0.75, heavy: 0.5, flying: 1.5 },
  siege:  { light: 0.5, medium: 0.75, heavy: 1.5, flying: 0 },
  magic:  { light: 1.5, medium: 1.0, heavy: 0.75, flying: 1.0 }
};

/* ---------- 防御塔（hp 为 1 级生命值，每级 +50%） ---------- */
TD.TOWERS = {
  guard: {
    name: '箭塔', tag: '穿刺 · 单体', hotkey: '1', cost: 70, key: 'guard', hp: 240,
    desc: '廉价可靠的岗哨。射速快，对空对地均可，但难以击穿重甲。',
    levels: [
      { dmg: 12, rate: 0.75, range: 150 },
      { dmg: 22, rate: 0.65, range: 165, up: 60 },
      { dmg: 40, rate: 0.55, range: 182, up: 110 }
    ],
    dmgType: 'pierce', proj: 'arrow', air: true
  },
  cannon: {
    name: '炮塔', tag: '攻城 · 溅射', hotkey: '2', cost: 120, key: 'cannon', hp: 360,
    desc: '发射爆裂炮弹，重甲克星并造成范围伤害。无法攻击飞行单位。',
    levels: [
      { dmg: 36, rate: 2.2, range: 170, splash: 55 },
      { dmg: 68, rate: 2.0, range: 185, splash: 65, up: 90 },
      { dmg: 125, rate: 1.8, range: 200, splash: 80, up: 160 }
    ],
    dmgType: 'siege', proj: 'shell', air: false
  },
  arcane: {
    name: '奥术塔', tag: '魔法 · 远程', hotkey: '3', cost: 150, key: 'arcane', hp: 280,
    desc: '引导奥术飞弹，射程远、无视护甲，对轻甲与飞行单位有额外伤害。',
    levels: [
      { dmg: 30, rate: 1.3, range: 185 },
      { dmg: 56, rate: 1.2, range: 205, up: 110 },
      { dmg: 100, rate: 1.05, range: 225, up: 190 }
    ],
    dmgType: 'magic', proj: 'bolt', air: true
  },
  frost: {
    name: '冰霜塔', tag: '魔法 · 减速', hotkey: '4', cost: 110, key: 'frost', hp: 280,
    desc: '寒冰冲击使目标及其周围敌人移动迟缓，是炮塔与箭塔的最佳搭档。',
    levels: [
      { dmg: 8, rate: 1.0, range: 150, slow: 0.35, slowDur: 2.0, splash: 45 },
      { dmg: 15, rate: 0.9, range: 165, slow: 0.45, slowDur: 2.4, splash: 55, up: 85 },
      { dmg: 26, rate: 0.8, range: 180, slow: 0.55, slowDur: 2.8, splash: 65, up: 150 }
    ],
    dmgType: 'magic', proj: 'frost', air: true
  },
  storm: {
    name: '雷暴塔', tag: '魔法 · 连锁', hotkey: '5', cost: 220, key: 'storm', hp: 320,
    desc: '释放跳跃的闪电链，在多个敌人之间弹射，清理集群的终极武器。',
    levels: [
      { dmg: 50, rate: 1.8, range: 200, chain: 3 },
      { dmg: 92, rate: 1.65, range: 215, chain: 4, up: 150 },
      { dmg: 165, rate: 1.5, range: 235, chain: 5, up: 260 }
    ],
    dmgType: 'magic', proj: 'chain', air: true
  },
  farm: {
    name: '农场', tag: '经济', hotkey: '6', cost: 80, key: 'farm', hp: 200,
    desc: '每波结束时为你提供额外黄金。越早建造收益越高。',
    levels: [{ income: 22 }, { income: 48, up: 70 }, { income: 90, up: 130 }],
    dmgType: null, proj: null, air: false
  }
};
TD.BUILD_ORDER = ['guard', 'cannon', 'arcane', 'frost', 'storm', 'farm'];
TD.SELL_RATE = 0.7;
TD.REPAIR_RATE = 0.25; // 修理塔：每点生命 0.25 黄金

/* ---------- 怪物 ---------- */
TD.CREEPS = TD.WC3_ENEMIES;

/* ---------- 王城 ---------- */
TD.CASTLE = {
  maxHp: 1200,
  repair: { cost: 60, hp: 300, cd: 5, name: '紧急修理', desc: '立即修复 300 点城防（5 秒冷却）' },
  armor:  { name: '加固城墙', cost: [160, 320, 560], mul: [1, 0.85, 0.7, 0.58], desc: '每次受到的伤害减少 15%' },
  guard:  { name: '城防箭楼', cost: [200, 380, 620], dmg: [20, 40, 70, 115], range: 250, rate: 0.9, desc: '王城守军自动射击射程内的敌人（0 级已有基础守军）' }
};

/* ---------- 经济 ---------- */
TD.START_GOLD = 260;
TD.WAVE_BREAK = 30;
TD.SPAWN_GAP = 0.75;
TD.GROUP_GAP = 3.0;
TD.WAVES = 40;
TD.THREAT_MAX = 10;

/* ---------- 路径（像素坐标 + 累计长度） ---------- */
TD.buildPath = function (tiles) {
  const pts = tiles.map(function (p) { return { x: p[0] * TD.TILE + TD.TILE / 2, y: p[1] * TD.TILE + TD.TILE / 2 }; });
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a: a, b: b, len: len, start: total });
    total += len;
  }
  return { pts: pts, segs: segs, total: total };
};

function tdRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- 波次生成（确定性：同一波 + 难度 + 威胁 = 同一波敌人） ----------
   阶梯式增长：生命倍率随波次二次上升；难度档位与威胁等级越高，
   特殊兵种出现得越早、占比越大，赏金也越高。 */
TD.genWave = function (w, tier, threat, lanes) {
  const n = w - 1;
  // 40 波曲线：前 20 波接近旧版压力，后 20 波靠解锁兵种和首领延续成长。
  const total = 520 * Math.pow(1.17, n) * (1 + 0.2 * (tier - 1)) * (1 + 0.1 * threat);
  // 本波数量：线性增长
  const stats = TD.TIER_STATS[tier] || TD.TIER_STATS[1]; const pressure = TD.lanePressure ? TD.lanePressure(lanes || 1, tier, w) : 1; let count = Math.max(1, Math.round((8 + 1.15 * n + 1.5 * (tier - 1) + threat) * (stats.count || 1) * pressure));
  const rnd = tdRng(w * 7919 + tier * 131 + threat * 17);
  const groups = [];
  let base = 0;

  // 难度和威胁会提前解锁后期兵种，但不跳过首领阶段。
  const pool = TD.WC3_WAVE_ORDER.map(function (key) {
    const d = TD.CREEPS[key];
    const unlock = Math.max(1, d.unlock - (tier - 1) * 2 - Math.floor(threat / 4));
    return [key, d.weight, unlock, d];
  }).filter(function (item) {
    return !item[3].boss && item[1] > 0 && w >= item[2];
  });
  if (!pool.length) pool.push(['kobold', 1, 1, TD.CREEPS.kobold]);

  if (w % 5 === 0) {
    const bossKey = w < 25 ? 'ogrelord' : (w < 40 ? 'infernal' : 'doomguard');
    const bossCount = Math.min(3, 1 + Math.floor((w - 5) / 15));
    groups.push([bossKey, bossCount]);
    base += TD.CREEPS[bossKey].hp * bossCount;
    count = Math.max(1, count - bossCount * 3);
  }

  const slots = Math.max(1, Math.min(4, 1 + Math.floor(w / 10)));
  const used = [], weights = [];
  let wsum = 0;
  for (let i = 0; i < slots; i++) {
    const cand = pool.filter(function (p) { return used.indexOf(p[0]) < 0; });
    if (!cand.length) break;
    let sum = 0;
    for (const c of cand) sum += c[1];
    let r = rnd() * sum, pick = cand[0][0];
    for (const c of cand) { r -= c[1]; if (r <= 0) { pick = c[0]; break; } }
    const wt = 0.5 + rnd();
    used.push(pick); weights.push(wt); wsum += wt;
  }
  for (let i = 0; i < slots; i++) {
    if (used[i] === undefined) break;
    const d = TD.CREEPS[used[i]];
    const cnt = Math.max(1, Math.min(Math.round(count * d.cap), Math.round(count * weights[i] / wsum)));
    groups.push([used[i], cnt]);
    base += d.hp * cnt;
  }
  // 兵种上限挤掉的名额用最早解锁的小兵补齐，保证每波数量不缩水。
  let sum = 0;
  for (const grp of groups) if (!TD.CREEPS[grp[0]].boss) sum += grp[1];
  if (sum < count) {
    const fillKey = pool[0][0];
    const fill = groups.find(function (grp) { return grp[0] === fillKey; });
    if (fill) fill[1] += count - sum; else groups.push([fillKey, count - sum]);
    base += TD.CREEPS[fillKey].hp * (count - sum);
  }
  return { groups: groups, hpScale: total / base, reward: 1 + 0.1 * (tier - 1) + 0.06 * threat, lanePressure: pressure };
};

/* 伤害计算 */
TD.calcDamage = function (dmgType, armor, dmg) {
  const m = TD.DMG_TABLE[dmgType] ? TD.DMG_TABLE[dmgType][armor] : 1;
  return m === undefined ? dmg : dmg * m;
};
TD.towerHp = function (def, lvl) { return Math.round(def.hp * (1 + 0.5 * (lvl - 1))); };
