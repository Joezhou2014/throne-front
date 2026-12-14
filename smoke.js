'use strict';
/* 无头冒烟测试：在 Node 里用桩替代 canvas / 音效，跑通模拟核心并检验难度曲线。
   用法：node smoke.js [地图] [难度] [波数] */
const fs = require('fs'), vm = require('vm'), path = require('path');

function ctxStub() {
  const grad = { addColorStop() {} };
  return new Proxy({ createRadialGradient: () => grad, createLinearGradient: () => grad }, {
    get(t, k) { return k in t ? t[k] : () => {}; }, set() { return true; }
  });
}
const sandbox = {
  console, Math, JSON, Uint8Array, Array, Object, Number, String, Infinity,
  document: { createElement: () => ({ width: 0, height: 0, getContext: ctxStub }) }
};
vm.createContext(sandbox);
const run = (code, name) => vm.runInContext(code, sandbox, { filename: name });
run(fs.readFileSync(path.join(__dirname, 'js', 'enemy-data.js'), 'utf8'), 'enemy-data.js');
run(fs.readFileSync(path.join(__dirname, 'js', 'enemy-anim-meta.js'), 'utf8'), 'enemy-anim-meta.js');
run(fs.readFileSync(path.join(__dirname, 'js', 'data.js'), 'utf8'), 'data.js');
run(fs.readFileSync(path.join(__dirname, 'js', 'progression.js'), 'utf8'), 'progression.js');
run('TD.SPR = {}; TD.ART = { tree() {}, rock() {} }; TD.audio = { play() {}, isMuted: function () { return true; } }; TD.Weather = { effects: function () { return TD.WEATHER_EFFECTS.day; }, reset: function () {} };', 'stubs');
for (const f of ['world.js', 'sim.js']) {
  run(fs.readFileSync(path.join(__dirname, 'js', f), 'utf8'), f);
}
const TD = run('TD', 'read'), G = TD.Game, W = TD.World;

const mapKey = process.argv[2] || 'kingsroad', tierArg = +process.argv[3] || 0, maxWave = +process.argv[4] || 40;
G.reset(mapKey);
const S = G.S();
if (tierArg) S.tier = tierArg;
console.log('地图', mapKey, '路线数', W.paths.length, '路径长度', W.paths.map(p => Math.round(p.total)).join('/'), '初始难度', TD.TIERS[S.tier]);

/* 找路边的空地：离出兵口越近越优先 */
function candidates() {
  const out = [];
  for (let y = 0; y < TD.ROWS; y++) for (let x = 0; x < TD.COLS; x++) {
    if (W.get(x, y) !== W.FREE) continue;
    if (W.get(x + 1, y) !== W.PATH && W.get(x - 1, y) !== W.PATH && W.get(x, y + 1) !== W.PATH && W.get(x, y - 1) !== W.PATH) continue;
    let best = Infinity;
    W.paths.forEach(p => { const d = Math.hypot(p.pts[0].x - (x * 40 + 20), p.pts[0].y - (y * 40 + 20)); if (d < best) best = d; });
    out.push({ x, y, d: best });
  }
  return out.sort((a, b) => a.d - b.d);
}
const cand = candidates();
console.log('路边可建造格', cand.length);

const plan = ['guard', 'guard', 'frost', 'cannon', 'guard', 'arcane', 'storm', 'cannon', 'frost', 'arcane'];
let ci = 0, guardTowers = 0;
function bot() {
  // 先保证王城不塌：血量低于 60% 就修理
  if (S.castle.hp < S.castle.max * 0.6 && S.gold >= TD.CASTLE.repair.cost) G.castleRepair();
  if (S.gold > 450) G.castleGuard();
  let guard = 0;
  for (const tw of S.towers) guard++;
  // 升级已有的塔
  for (const tw of S.towers) {
    if (tw.lvl < tw.def.levels.length && S.gold >= G.upCost(tw) + 60) { G.upgrade(tw); }
  }
  // 铺新塔：有钱就买
  while (ci < cand.length) {
    const c = cand[ci], type = plan[ci % plan.length];
    if (S.gold < TD.TOWERS[type].cost) break;
    if (G.build(type, c.x, c.y)) guard++;
    ci++;
    if (guard >= 70) break;
  }
}

let t = 0, waveStartT = 0, prevActive = false;
while (!S.over && (S.wave < maxWave || S.waveActive)) {
  if (!S.waveActive) { bot(); G.callWave(); }
  const wasActive = S.waveActive;
  G.update(1 / 60); t += 1 / 60;
  if (S.castle.hp < S.castle.max * 0.6 && S.gold >= TD.CASTLE.repair.cost) G.castleRepair();
  if (S.waveActive && !prevActive) waveStartT = t;
  if (S.waveActive && t - waveStartT > 300) { console.log('第', S.wave, '波超时未结束，残留', S.creeps.length); break; }
  if (wasActive && !S.waveActive) { // 一波结束
    const info = S.waveInfo || { groups: [], hpScale: 0 };
    console.log('波', String(S.wave).padStart(2), '[' + info.groups.map(g => g[0] + '×' + g[1]).join(' ') + ']', 'hp×' + info.hpScale.toFixed(2),
      '| 用时', (t - waveStartT).toFixed(0) + 's', '| 金', S.gold, '| 王城', Math.ceil(S.castle.hp), '| 塔', S.towers.length, '被毁', S.stats.lost,
      '| 威胁', S.threat, '| 击杀', S.stats.kills);
  }
  prevActive = S.waveActive;
}
console.log('结果', S.over || '未结束', '波次', S.wave, '模拟时长', Math.round(t) + 's');

/* 接口抽查 */
G.reset('twin'); const S2 = G.S();
const tw = G.build('guard', 2, 2);
console.log('建造', !!tw, 'gold', S2.gold, '格子占用', W.get(2, 2) === W.BUILT);
console.log('升级', G.upgrade(tw), '等级', tw.lvl, '生命', tw.hp + '/' + tw.maxHp);
S2.castle.hp = 500; console.log('修理', G.castleRepair(), S2.castle.hp, '加固', G.castleArmor(), S2.castle.armor, '箭楼', G.castleGuard(), S2.castle.guard);
G.callWave(); for (let i = 0; i < 600; i++) G.update(1 / 60);
console.log('重开本波', G.restartWave(), 'wave', S2.wave, 'active', S2.waveActive, 'creeps', S2.creeps.length, 'castle', S2.castle.hp, 'gold', S2.gold);
console.log('难度', G.setTier(1), G.setTier(-1));
for (let w = 1; w <= TD.WAVES; w++) { const i = TD.genWave(w, 1, 0); if (w % 5 === 1 || w === TD.WAVES) console.log('  预览波', w, i.groups.map(g => g[0] + '×' + g[1]).join(' '), 'hp×' + i.hpScale.toFixed(2)); }
