'use strict';
/* ============ 战斗模拟：波次 / 怪物 / 塔 / 弹道 / 王城 / 经济 ============ */
TD.Game = (function () {
  const T = TD.TILE, A = TD.audio, C = TD.CASTLE;
  let S = null, W = TD.World, MAP = null;
  function deathDur(type) {
    const def = TD.CREEPS[type] || {};
    const meta = TD.WC3_ANIM_META && TD.WC3_ANIM_META[def.assetKey || type];
    const death = meta && meta.animations.find(function (item) { return item.state === 'death'; });
    return death ? Math.max(0.35, Math.min(3.2, death.duration)) : (def.deathDur || 0.8);
  }

  function reset(mapKey) {
    MAP = TD.MAPS[mapKey] || TD.MAPS.kingsroad;
    W.init(MAP);
    const seed = TD.MAP_SEED ? (TD.MAP_SEED[mapKey] || 0) : 0;
    if (TD.Weather && TD.Weather.reset) TD.Weather.reset(seed, MAP.tier);
    S = {
      mapKey: mapKey, time: 0, gold: TD.START_GOLD,
      castle: { hp: C.maxHp, max: C.maxHp, armor: 0, guard: 0, guardCd: 0, repairCd: 0, repairCount: 0, shake: 0, flash: 0 },
      tier: MAP.tier, threat: 0, farmBuild: 0, unlocked: {}, weatherSeed: seed, reviveCount: 0,
      wave: 0, waveActive: false, waveInfo: null, spawnQ: [], spawnClock: 0, spawnIdx: 0,
      inBreak: false, breakT: 0,
      ws: { kills: 0, fracSum: 0, reached: 0, castleDmg: 0 },
      creeps: [], towers: [], shots: [], fx: [], over: null,
      msg: "点击右下角指令卡选择建筑，在道路两侧布防", msgT: 0,
      stats: { kills: 0, built: 0, earned: 0, castleDmg: 0, lost: 0 },
      snapshot: null
    };
  }

  function say(str) { S.msg = str; S.msgT = 6; }
  function fx(k, o) { o.k = k; o.t = 0; if (!o.life) o.life = k === 'hit' ? 0.25 : k === 'boom' ? 0.45 : k === 'text' ? 0.8 : 0.5; S.fx.push(o); return o; }
  function reward() { return S.waveInfo ? S.waveInfo.reward : 1; }
  function attackSfx(c) { return 'attack:' + (c.type === 'mslime' ? 'slime' : c.type); }
  const HURRICANE_PHYSICAL = { guard: true, cannon: true, boulder: true, dalaran: true };
  function hurricaneActive() { return !!(TD.Weather && TD.Weather.state && TD.Weather.state.mode === 'hurricane'); }
  function applyHurricaneCreeps(dt) {
    const active = hurricaneActive();
    const dps = Math.min(24, 6 + 0.35 * Math.max(1, S.wave));
    for (const c of S.creeps) {
      if (c.dead) continue;
      c.galeSlowF = active && c.def.flying ? 0.35 : (active && !c.def.flying && c.def.armor === 'light' ? 0.20 : 0);
      c.galeDps = active && c.def.flying ? dps : 0;
      if (c.galeDps > 0) {
        c.hp -= c.galeDps * dt;
        c.flash = Math.max(c.flash, 0.04);
        if (c.hp <= 0) kill(c, null);
      }
    }
  }
  function igniteNearbyBuilding(source) {
    let best = null, bd = 2 * T + 20;
    for (const tw of S.towers) {
      if (tw === source) continue;
      const d = Math.hypot(tw.x - source.x, tw.y - source.y);
      if (d < bd) { bd = d; best = tw; }
    }
    if (!best || best.galeBurnT > 0) return;
    best.galeBurnT = 3;
    best.galeBurnDps = 5 + 1.5 * source.lvl;
    fx('text', { x: best.x, y: best.y - 42, str: '引燃!', col: '#ff8a3a' });
    fx('ring', { x: best.x, y: best.y, r: 38, col: 'rgba(255,120,40,0.9)', life: 0.45 });
  }

  /* ---------- 路径插值 ---------- */
  function pathPos(pi, prog) {
    const path = W.paths[pi], segs = path.segs, p = path.pts;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (prog <= s.start + s.len) {
        const k = (prog - s.start) / s.len;
        return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k, dx: (s.b.x - s.a.x) / s.len, dy: (s.b.y - s.a.y) / s.len };
      }
    }
    const l = p[p.length - 1];
    return { x: l.x, y: l.y, dx: 0, dy: 1 };
  }

  /* ---------- 波次 ---------- */
  function previewWave() {
    return S.wave >= TD.WAVES ? null : TD.genWave(S.wave + 1, S.tier, S.threat);
  }

  function saveSnapshot() {
    S.snapshot = {
      gold: S.gold, tier: S.tier, threat: S.threat, wave: S.wave,
      farmBuild: S.farmBuild, unlocked: JSON.parse(JSON.stringify(S.unlocked || {})), weatherSeed: S.weatherSeed || 0,
      castle: { hp: S.castle.hp, armor: S.castle.armor, guard: S.castle.guard, repairCount: S.castle.repairCount },
      stats: JSON.parse(JSON.stringify(S.stats)),
      towers: S.towers.map(function (tw) {
        return { type: tw.type, lvl: tw.lvl, tx: tw.tx, ty: tw.ty, invested: tw.invested, kills: tw.kills, dmgDone: tw.dmgDone };
      })
    };
  }

  function startWave() {
    if (S.over || S.waveActive || S.wave >= TD.WAVES) return false;
    saveSnapshot();
    S.wave++;
    const info = S.waveInfo = TD.genWave(S.wave, S.tier, S.threat, W.paths.length);
    const spawnGap = TD.spawnGap(S.tier, W.paths.length);
    let clock = 0;
    S.spawnQ = [];
    let groundSeekerIndex = 0;
    for (const g of info.groups) {
      const behavior = g[2] || "";
      for (let i = 0; i < g[1]; i++) {
        const unitIndex = groundSeekerIndex++;
        S.spawnQ.push({ t: clock + i * spawnGap, type: g[0], path: S.spawnIdx++ % W.paths.length, behavior: behavior, buildingSeeker: isBuildingSeeker(g[0], behavior, unitIndex, false, S.tier, S.wave) });
      }
      clock += g[1] * spawnGap + TD.GROUP_GAP;
    }
    if (TD.buildAirRaids) {
      const raids = TD.buildAirRaids(S.wave, S.tier, S.weatherSeed, W.paths.length);
      for (const raid of raids) {
        for (let i = 0; i < raid.count; i++) S.spawnQ.push({ t: raid.t + i * 0.45, type: raid.type, path: raid.path, behavior: '', buildingSeeker: i === 0, air: true });
      }
      S.spawnQ.sort(function (a, b) { return a.t - b.t; });
    }
    capBuildingSeekers();
    S.spawnClock = 0; S.waveActive = true; S.inBreak = false;
    S.ws = { kills: 0, fracSum: 0, reached: 0, castleDmg: 0 };
    A.play("horn");
    const boss = info.groups.find(function (g) { return TD.CREEPS[g[0]].boss; });
    say(boss ? "<b>第 " + S.wave + " 波：" + TD.CREEPS[boss[0]].name + "降临！</b>" : "第 " + S.wave + " 波来袭（" + W.paths.length + " 路出兵）");
    return true;
  }

  function earlyBonus() { return S.inBreak ? Math.ceil(S.breakT) * 2 : 0; }

  function callWave() {
    if (S.over || S.waveActive) return 0;
    const bonus = earlyBonus();
    if (bonus > 0) {
      S.gold += bonus; S.stats.earned += bonus;
      fx('text', { x: W.thCenter.x, y: W.thCenter.y - 90, str: '+' + bonus + ' 提前开战', col: '#ffd45e' });
    }
    startWave();
    return bonus;
  }

  /* 重开当前波次：回到本波开战前的状态 */
  function restartWave() {
    const sn = S.snapshot;
    if (!sn || S.over === "win") return false;
    for (const tw of S.towers) W.set(tw.tx, tw.ty, W.FREE);
    S.towers = sn.towers.map(function (t) {
      const def = TD.TOWERS[t.type], max = TD.towerHp(def, t.lvl);
      W.set(t.tx, t.ty, W.BUILT);
      return { type: t.type, def: def, lvl: t.lvl, tx: t.tx, ty: t.ty, x: t.tx * T + T / 2, y: t.ty * T + T / 2, cd: 0.4, skillCd: 0, ang: -Math.PI / 2, invested: t.invested, kills: t.kills, dmgDone: t.dmgDone, hp: max, maxHp: max, flash: 0, target: null };
    });
    S.gold = sn.gold; S.tier = sn.tier; S.threat = sn.threat; S.wave = sn.wave;
    S.farmBuild = sn.farmBuild || 0; S.unlocked = sn.unlocked || {}; S.weatherSeed = sn.weatherSeed || 0;
    S.castle.hp = sn.castle.hp; S.castle.armor = sn.castle.armor; S.castle.guard = sn.castle.guard; S.castle.repairCount = sn.castle.repairCount || 0;
    S.stats = JSON.parse(JSON.stringify(sn.stats));
    S.creeps = []; S.shots = []; S.fx = []; S.spawnQ = [];
    S.waveActive = false; S.inBreak = false; S.waveInfo = null; S.breakT = 0; S.spawnClock = 0; S.spawnIdx = 0;
    S.over = null;
    if (TD.Weather && TD.Weather.reset) TD.Weather.reset(S.weatherSeed, S.tier);
    say("回到第 " + (S.wave + 1) + " 波开战前");
    return true;
  }

  /* 困难及以上：扫码买活，回到本波开战前并赠送黄金 */
  function paidRestartWave() {
    if (S.tier < 2 || S.over === 'win') return null;
    const count = (S.reviveCount || 0) + 1;
    if (!restartWave()) return null;
    const baseGold = 288, bonusGold = count > 10 ? 1000 : 0, total = baseGold + bonusGold;
    S.reviveCount = count;
    S.gold += total;
    S.stats.earned += total;
    say('买活成功：获得 <b>' + total + '</b> 黄金，回到第 ' + (S.wave + 1) + ' 波开战前');
    return { count: count, goldAwarded: total, baseGold: baseGold, bonusGold: bonusGold, gold: S.gold };
  }

  function endWave() {
    const rw = reward();
    const bonus = Math.round((30 + S.wave * 6) * rw);
    let farmIncome = 0;
    for (const tw of S.towers) {
      if (tw.type === 'farm') farmIncome += Math.round(tw.def.levels[tw.lvl - 1].income * rw);
    }
    S.gold += bonus + farmIncome;
    S.stats.earned += bonus + farmIncome;
    if (S.ws.castleDmg === 0) S.threat = Math.min(TD.THREAT_MAX, S.threat + 1);
    else if (S.ws.castleDmg > C.maxHp * 0.25 && S.tier <= 2) S.threat = Math.max(0, S.threat - 1);
    S.waveActive = false;
    S.inBreak = true;
    S.breakT = TD.WAVE_BREAK;
    if (S.wave >= TD.WAVES) {
      S.over = 'win';
      A.play('win');
      say('胜利！王城守住了');
    } else {
      A.play('coin');
      say('第 ' + S.wave + ' 波防守成功，获得 ' + (bonus + farmIncome) + ' 黄金');
    }
  }

  function setTier(delta) {
    const t = Math.max(1, Math.min(TD.TIER_MAX, S.tier + delta));
    if (t === S.tier) return S.tier;
    S.tier = t;
    say('难度调整为 <b>' + TD.TIERS[t] + '</b>：后续波次的敌人更强、特殊兵种更多、赏金更高');
    return S.tier;
  }

  /* ---------- 怪物 ---------- */
  function spawn(type, pi, prog, behavior) {
    const d = TD.CREEPS[type], sc = S.waveInfo ? S.waveInfo.hpScale : 1;
    const stats = TD.TIER_STATS[S.tier] || TD.TIER_STATS[1];
    const hp = Math.max(1, Math.round(d.hp * sc * stats.hp));
    const ptotal = W.paths[pi].total;
    const beh = behavior || "";
    S.creeps.push({
      type: type, def: d, hp: hp, maxHp: hp, path: pi, ptotal: ptotal, prog: prog || 0,
      x: 0, y: 0, dx: 1, dy: 0, slowT: 0, slowF: 0, flash: 0, seed: Math.random() * 10,
      healT: 1 + Math.random() * 1.5, lane: (Math.random() - 0.5) * 16, dead: false,
      deathT: 0, deathDur: deathDur(type), behavior: beh, goal: "castle",
      speedMul: stats.speed * (beh === "rush" ? 1.15 : 1), atkMul: stats.atk,
      bashCd: 1 + Math.random(), stunT: 0, lunge: 0, siege: false, atkCd: 0.8, dodgeT: 0,
      burnT: 0, burnDmg: 0, curseT: 0, curseF: 0, galeSlowF: 0, galeDps: 0, castT: 1 + Math.random()
    });
    place(S.creeps[S.creeps.length - 1]);
  }

  function spawnAir(type, pi) {
    const d = TD.CREEPS[type], stats = TD.TIER_STATS[S.tier] || TD.TIER_STATS[1];
    const sc = TD.airRaidHpScale ? TD.airRaidHpScale(S.wave, S.tier) : 1;
    const hp = Math.max(1, Math.round(d.hp * sc * stats.hp));
    const start = W.portals[pi] || W.paths[pi].pts[0], target = W.thCenter;
    const dx = target.x - start.x, dy = target.y - start.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    S.creeps.push({
      type: type, def: d, hp: hp, maxHp: hp, path: pi, ptotal: 1, prog: 0,
      x: start.x, y: start.y, dx: dx / dist, dy: dy / dist, slowT: 0, slowF: 0,
      flash: 0, seed: Math.random() * 10, healT: 2, lane: 0, dead: false,
      deathT: 0, deathDur: deathDur(type), behavior: '', goal: 'castle',
      speedMul: stats.speed, atkMul: stats.atk, bashCd: 2, stunT: 0, lunge: 0,
      siege: false, atkCd: 0.4, dodgeT: 0, burnT: 0, burnDmg: 0,
      curseT: 0, curseF: 0, galeSlowF: 0, galeDps: 0, castT: 2, air: true, airDist: dist
    });
  }

  function place(c) {
    const p = pathPos(c.path, c.prog);
    c.dx = p.dx; c.dy = p.dy;
    c.x = p.x - p.dy * c.lane; c.y = p.y + p.dx * c.lane;
  }

  function kill(c, tw) {
    if (c.dead) return;
    c.dead = true;
    c.deathT = 0;
    const b = Math.round(c.def.bounty * reward());
    S.gold += b; S.stats.kills++; S.stats.earned += b;
    S.ws.kills++; S.ws.fracSum += c.prog / c.ptotal;
    if (tw) tw.kills++;
    fx('text', { x: c.x, y: c.y - c.def.r - 14, str: '+' + b, col: '#ffd45e' });
    fx('hit', { x: c.x, y: c.y - (c.def.flying ? 18 : 0), r: c.def.r * 1.6, col: '#ffe9a8' });
    A.play('death:' + (c.type === 'mslime' ? 'slime' : c.type));
    A.play('coin');
    if (c.def.split) { // 分裂
      for (let i = 0; i < c.def.split; i++) { spawn("mslime", c.path, Math.max(0, c.prog - 10 + i * 14)); S.creeps[S.creeps.length - 1].goal = c.goal; }
      fx('ring', { x: c.x, y: c.y, r: 26, col: 'rgba(130,255,140,0.9)', life: 0.4 });
    }
  }

  function hurt(c, raw, dmgType, tw) {
    if (c.dead) return 0;
    if (c.def.dodge && dmgType !== 'magic' && Math.random() < c.def.dodge) { // 闪避
      if (c.dodgeT <= 0) { fx('text', { x: c.x, y: c.y - 26, str: '闪避', col: '#b9c4ff' }); c.dodgeT = 0.5; }
      return 0;
    }
    const dmg = TD.calcDamage(dmgType, c.def.armor, raw);
    c.hp -= dmg; c.flash = 0.12;
    if (tw) tw.dmgDone += Math.min(dmg, c.hp + dmg);
    if (c.hp <= 0) kill(c, tw);
    return dmg;
  }

  function applySlow(c, slow, dur) {
    const k = c.def.boss ? 0.4 : 1;
    if (c.slowT <= 0 || slow * k > c.slowF) c.slowF = slow * k;
    c.slowT = Math.max(c.slowT, dur);
  }

  /* ---------- 王城 ---------- */
  function hitCastle(c, mult) {
    const cs = S.castle, tc = W.thCenter;
    const curse = 1 - (c.curseF || 0);
    const behaviorMul = c.behavior === "crusher" ? 1.5 : (c.behavior === "suicider" ? 2.1 : 1);
    const dmg = Math.max(1, Math.round(c.def.dmg * (c.atkMul || 1) * (1 + 0.06 * (S.wave - 1)) * C.armor.mul[cs.armor] * curse * behaviorMul * (mult || 1)));
    cs.hp = Math.max(0, cs.hp - dmg); cs.shake = 0.45; cs.flash = 0.16;
    S.ws.castleDmg += dmg; S.stats.castleDmg += dmg;
    c.lunge = 0.25;
    hurt(c, Math.round(c.maxHp * (c.def.boss ? 0.015 : 0.03)) + 3, "magic", null);
    fx("text", { x: tc.x - 20 + (Math.random() - 0.5) * 50, y: tc.y - 40, str: "-" + dmg, col: "#ff5a4a" });
    fx("debris", { x: tc.x - 56 + (Math.random() - 0.5) * 30, y: tc.y - 20 + (Math.random() - 0.5) * 50, n: 3 + Math.min(5, Math.round(dmg / 40)), life: 0.9 });
    A.play(attackSfx(c));
    if (cs.hp <= 0 && !S.over) { S.over = "lose"; A.play("lose"); say("<b>王城陷落……</b>"); }
  }

  function castleRepairCost() {
    return TD.castleRepairCost(S.castle.repairCount || 0);
  }
  function castleRepair() {
    const cs = S.castle;
    const cost = castleRepairCost();
    const amount = TD.castleRepairAmount(S.wave, S.tier);
    if (S.over || cs.repairCd > 0 || cs.hp >= cs.max || S.gold < cost) return false;
    S.gold -= cost;
    cs.hp = Math.min(cs.max, cs.hp + amount);
    cs.repairCount = (cs.repairCount || 0) + 1;
    cs.repairCd = TD.castleRepairCooldown(cs.repairCount, S.tier);
    fx("ring", { x: W.thCenter.x, y: W.thCenter.y, r: 90, col: "rgba(140,255,140,0.95)", life: 0.6 });
    fx("text", { x: W.thCenter.x, y: W.thCenter.y - 100, str: "+" + amount, col: "#9dff7a" });
    A.play("upgrade");
    return true;
  }

  function castleArmor() {
    const cs = S.castle;
    if (S.over || cs.armor >= C.armor.cost.length || S.gold < C.armor.cost[cs.armor]) return false;
    S.gold -= C.armor.cost[cs.armor]; cs.armor++;
    fx('ring', { x: W.thCenter.x, y: W.thCenter.y, r: 100, col: 'rgba(255,225,120,0.95)', life: 0.6 });
    A.play('upgrade');
    return true;
  }
  function castleGuard() {
    const cs = S.castle;
    if (S.over || cs.guard >= C.guard.cost.length || S.gold < C.guard.cost[cs.guard]) return false;
    S.gold -= C.guard.cost[cs.guard]; cs.guard++;
    fx('ring', { x: W.thCenter.x, y: W.thCenter.y, r: C.guard.range, col: 'rgba(180,220,255,0.8)', life: 0.6 });
    A.play('upgrade');
    return true;
  }

  /* ---------- 建造 / 升级 / 出售 / 修理 ---------- */
  function canBuild(tx, ty) { return W.get(tx, ty) === W.FREE; }
  function buildReason(type, tx, ty) {
    if (!TD.TOWERS[type]) return '未知建筑';
    if (!W.inside(tx, ty)) return '在地图边缘外';
    const v = W.get(tx, ty);
    if (v === W.PATH) return '在出兵道路或行军路线上';
    if (v === W.DECO) return '被树木 / 岩石占用';
    if (v === W.BUILT) return '被王城或已有防御塔占用';
    if (!isUnlocked(type)) return '该建筑尚未解锁';
    if (S.gold < buildCost(type)) return '黄金不足';
    return null;
  }
  function isUnlocked(type) {
    const d = TD.TOWERS[type];
    if (!d || !d.unlock) return true;
    return !!(S.unlocked && S.unlocked[type]) || S.wave >= d.unlock.wave;
  }
  function buildCost(type) {
    const d = TD.TOWERS[type];
    if (!d) return 0;
    if (type === "farm") return TD.farmCost(S.farmBuild || 0);
    let cost = d.cost;
    if (d.unlock && !(S.unlocked && S.unlocked[type]) && S.wave >= d.unlock.wave) cost += d.unlock.cost;
    return cost;
  }

  function makeTower(type, lvl, tx, ty, invested, kills, dmgDone) {
    const def = TD.TOWERS[type], max = TD.towerHp(def, lvl);
    return { type: type, def: def, lvl: lvl, tx: tx, ty: ty, x: tx * T + T / 2, y: ty * T + T / 2, cd: 0.4, ang: -Math.PI / 2,
      invested: invested, kills: kills || 0, dmgDone: dmgDone || 0, hp: max, maxHp: max, flash: 0, target: null,
      galeAimCd: 0, galeAimLock: 0, galeBurnT: 0, galeBurnDps: 0 };
  }
  function build(type, tx, ty) {
    const def = TD.TOWERS[type];
    if (!def || S.over || !isUnlocked(type) || !canBuild(tx, ty)) return null;
    const cost = buildCost(type);
    if (S.gold < cost) return null;
    S.gold -= cost;
    if (def.unlock && !(S.unlocked && S.unlocked[type])) S.unlocked[type] = true;
    if (type === "farm") S.farmBuild = (S.farmBuild || 0) + 1;
    W.set(tx, ty, W.BUILT);
    const tw = makeTower(type, def.startLevel || 1, tx, ty, cost);
    S.towers.push(tw); S.stats.built++;
    fx("ring", { x: tw.x, y: tw.y, r: 34, col: "rgba(255,220,120,0.9)", life: 0.35 });
    A.play("build");
    return tw;
  }

  function upCost(tw) { const nx = tw.def.levels[tw.lvl]; return nx ? (nx.up || 0) : 0; }
  function upgrade(tw) {
    if (S.over || tw.lvl >= tw.def.levels.length) return false;
    const cost = upCost(tw);
    if (S.gold < cost) return false;
    S.gold -= cost; tw.invested += cost; tw.lvl++;
    const max = TD.towerHp(tw.def, tw.lvl);
    tw.hp = Math.min(max, tw.hp + (max - tw.maxHp)); tw.maxHp = max;
    const nextLv = tw.def.levels[tw.lvl - 1];
    tw.skillCd = nextLv && nextLv.skill ? nextLv.skill.interval : 0;
    fx('ring', { x: tw.x, y: tw.y, r: 40, col: 'rgba(255,235,120,1)', life: 0.45 });
    fx('text', { x: tw.x, y: tw.y - 36, str: '升级!', col: '#9dff7a' });
    A.play('upgrade');
    return true;
  }
  function sellValue(tw) { return Math.floor(tw.invested * TD.SELL_RATE); }
  function sell(tw) {
    const i = S.towers.indexOf(tw);
    if (i < 0 || S.over) return 0;
    const v = sellValue(tw);
    S.towers.splice(i, 1);
    W.set(tw.tx, tw.ty, W.FREE);
    S.gold += v;
    fx("text", { x: tw.x, y: tw.y - 20, str: "+" + v, col: "#ffd45e" });
    A.play("sell");
    return v;
  }

  function repairCost(tw) { return Math.ceil((tw.maxHp - tw.hp) * TD.REPAIR_RATE); }
  function repairTower(tw) {
    const cost = repairCost(tw);
    if (S.over || cost <= 0 || S.gold < cost) return false;
    S.gold -= cost; tw.hp = tw.maxHp;
    fx('ring', { x: tw.x, y: tw.y, r: 34, col: 'rgba(140,255,140,0.95)', life: 0.4 });
    A.play('build');
    return true;
  }
  function towerAt(tx, ty) {
    for (const tw of S.towers) if (tw.tx === tx && tw.ty === ty) return tw;
    return null;
  }
  function hitTower(tw, dmg, attacker) {
    if (attacker && attacker.curseF) dmg *= 1 - attacker.curseF;
    tw.hp -= Math.max(1, Math.round(dmg)); tw.flash = 0.16;
    fx('hit', { x: tw.x, y: tw.y - 10, r: 12, col: '#ffb27a' });
    if (tw.hp <= 0) {
      const i = S.towers.indexOf(tw);
      if (i >= 0) S.towers.splice(i, 1);
      W.set(tw.tx, tw.ty, W.FREE);
      S.stats.lost++;
      fx('debris', { x: tw.x, y: tw.y - 6, n: 8, life: 0.9 });
      fx('text', { x: tw.x, y: tw.y - 30, str: tw.def.name + '被摧毁', col: '#ff6a55' });
      A.play('cannonHit');
      say('<b>' + tw.def.name + '被敌人摧毁！</b>');
    }
  }
  function nearestTower(x, y, range) {
    let best = null, bd = range;
    for (const tw of S.towers) {
      const d = Math.hypot(tw.x - x, tw.y - y);
      if (d < bd) { bd = d; best = tw; }
    }
    return best;
  }
  function buildingReach(c) {
    if (c.def.flying) return 2;
    return c.def.attackType === "normal" ? 1 : 2;
  }
  function nearestBuilding(x, y, reachTiles, preferFarm) {
    const max = reachTiles * T + 8;
    let best = null, bestScore = Infinity;
    for (const tw of S.towers) {
      const d = Math.hypot(tw.x - x, tw.y - y);
      if (d > max) continue;
      const score = preferFarm && tw.type === "farm" ? d * 0.65 : d;
      if (score < bestScore) { bestScore = score; best = tw; }
    }
    return best;
  }
  function isBuildingSeeker(type, behavior, index, air, tier, wave) {
    if (air) return index === 0;
    if (type === "sapper") return true;
    if (behavior === "towerbuster") return index === 0;
    if (wave < TD.BASH_WAVE || tier < 2) return false;
    const every = tier >= 5 ? 10 : tier >= 3 ? 12 : 16;
    return index % every === (wave * 3 + tier) % every;
  }

  function capBuildingSeekers() {
    const cap = Math.floor(S.spawnQ.length * 0.12);
    let count = S.spawnQ.filter(function (q) { return q.buildingSeeker; }).length;
    if (count <= cap) return;
    for (let i = S.spawnQ.length - 1; i >= 0 && count > cap; i--) {
      if (!S.spawnQ[i].buildingSeeker) continue;
      S.spawnQ[i].buildingSeeker = false; count--;
    }
  }

  /* ---------- 怪物移动 / 拆塔 / 围攻王城 ---------- */
  function updateCreeps(dt) {
    const wx = TD.Weather.effects ? TD.Weather.effects() : { speed: 1, damage: 1 };
    const tc = W.thCenter;
    for (const c of S.creeps) {
      if (c.dead) { if (c.flash > 0) c.flash -= dt; c.deathT += dt; continue; }
      if (c.burnT > 0) {
        c.burnT -= dt; c.hp -= c.burnDmg * dt; c.flash = Math.max(c.flash, 0.05);
        if (c.hp <= 0) { kill(c, null); continue; }
      }
      if (c.curseT > 0) { c.curseT -= dt; if (c.curseT <= 0) c.curseF = 0; }
      if (c.slowT > 0) { c.slowT -= dt; if (c.slowT <= 0) c.slowF = 0; }
      if (c.flash > 0) c.flash -= dt;
      if (c.lunge > 0) c.lunge -= dt;
      if (c.dodgeT > 0) c.dodgeT -= dt;

      if (c.siege) {
        c.atkCd -= dt;
        if (c.atkCd <= 0) { c.atkCd = c.def.atkRate || 1.3; hitCastle(c); }
        continue;
      }
      if (c.stunT > 0) { c.stunT -= dt; continue; }

      if (c.air && !c.siege) {
        if (c.goal === "building") {
          const tw = nearestBuilding(c.x, c.y, buildingReach(c), true);
          if (tw) {
            const d = Math.hypot(tw.x - c.x, tw.y - c.y);
            if (d <= buildingReach(c) * T + 8) {
              c.atkCd -= dt;
              if (c.atkCd <= 0) { c.atkCd = c.def.atkRate || 1.2; hitTower(tw, Math.max(1, Math.round((c.def.bash || 18) * c.atkMul * (1 + 0.08 * (S.wave - 1)) * (TD.Weather.effects ? TD.Weather.effects().damage : 1))), c); A.play(attackSfx(c)); }
              continue;
            }
          }
        }
        const ax = tc.x - c.x, ay = tc.y - c.y, ad = Math.max(1, Math.hypot(ax, ay));
        c.dx = ax / ad; c.dy = ay / ad;
        const step = c.def.speed * c.speedMul * wx.speed * (1 - c.slowF) * (1 - c.galeSlowF) * dt;
        if (ad <= step + 34) {
          c.x = tc.x; c.y = tc.y; c.prog = 1; c.siege = true;
          c.atkCd = 0.2; S.ws.reached++;
          if (S.ws.reached === 1) say('<b>飞行敌军直扑王城！</b>');
        } else {
          c.x += c.dx * step; c.y += c.dy * step;
          c.prog = Math.min(1, 1 - Math.max(0, ad - step) / c.airDist);
        }
        continue;
      }

      if (c.goal === "building" && c.behavior === "towerbuster") {
        const tw = nearestBuilding(c.x, c.y, buildingReach(c), c.def.flying);
        if (tw) {
          const d = Math.hypot(tw.x - c.x, tw.y - c.y);
          if (d <= buildingReach(c) * T + 8) {
            c.atkCd -= dt;
            if (c.atkCd <= 0) {
              c.atkCd = 1.45; c.lunge = 0.28;
              hitTower(tw, Math.max(1, Math.round((c.def.bash || 18) * c.atkMul * (1 + 0.08 * (S.wave - 1)) * wx.damage)), c);
              A.play(attackSfx(c));
            }
            continue;
          }
        }
      }
      if (c.goal === "building" && c.behavior === "suicider") {
        const tw = nearestBuilding(c.x, c.y, buildingReach(c), c.def.flying);
        const dc = Math.hypot(tc.x - c.x, tc.y - c.y);
        if (tw) {
          hitTower(tw, Math.max(1, Math.round((c.def.bash || 35) * c.atkMul * 2.2 * (1 + 0.06 * (S.wave - 1)))), c);
          fx("boom", { x: c.x, y: c.y, r: 42 });
          kill(c, null); continue;
        }
        if (dc < 88) { hitCastle(c, 2.1); fx("boom", { x: c.x, y: c.y, r: 48 }); kill(c, null); continue; }
      }
      if (c.behavior === "caster") {
        const dc = Math.hypot(tc.x - c.x, tc.y - c.y);
        if (dc < 168) {
          c.castT -= dt;
          if (c.castT <= 0) {
            c.castT = 2.8;
            const curse = 1 - (c.curseF || 0);
            const dmg = Math.max(1, Math.round(24 * c.atkMul * (1 + 0.05 * (S.wave - 1)) * C.armor.mul[S.castle.armor] * curse));
            S.castle.hp = Math.max(0, S.castle.hp - dmg);
            S.ws.castleDmg += dmg; S.stats.castleDmg += dmg; S.castle.flash = 0.14;
            fx("ring", { x: c.x, y: c.y - 10, r: 34, col: "rgba(180,90,255,0.9)", life: 0.45 });
            fx("text", { x: tc.x - 18, y: tc.y - 42, str: "-" + dmg, col: "#c58cff" });
            A.play(attackSfx(c));
            if (S.castle.hp <= 0 && !S.over) { S.over = "lose"; A.play("lose"); say("<b>王城陷落……</b>"); }
          }
          continue;
        }
      }

      c.bashCd -= dt;
      if (c.goal === "building" && c.bashCd <= 0) {
        c.bashCd = 1.2;
        if (c.def.bash && (c.def.siege || S.wave >= TD.BASH_WAVE)) {
          const tw = nearestBuilding(c.x, c.y, buildingReach(c), c.def.flying);
          if (tw && (c.def.siege || Math.random() < TD.BASH_CHANCE)) {
            c.stunT = 0.7; c.lunge = 0.3;
            hitTower(tw, Math.round(c.def.bash * c.atkMul * (1 + 0.08 * (S.wave - 1)) * wx.damage), c);
            c.bashCd = c.def.siege ? 1.6 : 2.5 + Math.random() * 2;
            A.play(attackSfx(c));
            continue;
          }
        }
      }

      c.prog += c.def.speed * c.speedMul * wx.speed * (1 - c.slowF) * (1 - c.galeSlowF) * dt;
      place(c);

      if (c.def.heal) {
        c.healT -= dt;
        if (c.healT <= 0) {
          c.healT = 2.6;
          let any = false;
          for (const o of S.creeps) {
            if (o.dead || o.hp >= o.maxHp) continue;
            if (Math.hypot(o.x - c.x, o.y - c.y) <= 95) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.07); any = true; }
          }
          if (any) fx("ring", { x: c.x, y: c.y, r: 95, col: "rgba(120,255,140,0.9)", life: 0.5 });
        }
      }

      if (c.prog >= c.ptotal) {
        c.siege = true; S.ws.reached++;
        const e = W.paths[c.path].pts[W.paths[c.path].pts.length - 1], a = c.seed * 2.4;
        c.x = e.x + Math.cos(a) * 14 - 4; c.y = e.y + Math.sin(a) * 24; c.dx = 1; c.dy = 0;
        c.slowT = 0; c.slowF = 0;
        if (S.ws.reached === 1) say("<b>敌人攻到王城下了！点击王城可修理与加固</b>");
      }
    }
  }

  /* ---------- 防御塔 ---------- */
  function acquire(tw, lv) {
    const wx = TD.Weather.effects ? TD.Weather.effects() : { range: 1 };
    const range = lv.range * (wx.range || 1);
    let best = null, bestScore = -Infinity;
    for (const c of S.creeps) {
      if (c.dead || (c.def.flying && !tw.def.air)) continue;
      const d = Math.hypot(c.x - tw.x, c.y - tw.y);
      if (d > range) continue;
      let score = c.air ? 1000 + c.prog * 1000 : c.prog;
      if (tw.type === "dalaran" && c.behavior === "rush") score += 10000;
      if (tw.type === "boulder" && c.def.armor === "heavy") score += 5000;
      if (tw.type === "flame") score += (1 - c.hp / c.maxHp) * 1000;
      if (tw.type === "energy" && c.def.boss) score += 10000;
      if (tw.type === "death" && c.behavior) score += 2500;
      if (score > bestScore) { best = c; bestScore = score; }
    }
    return best;
  }

  function hitY(c) { return c.y - (c.def.flying ? 18 : 6); }

  function fire(tw, lv, target) {
    const wx = TD.Weather.effects ? TD.Weather.effects() : { damage: 1, rate: 1, chain: 1 };
    const typeDmg = (wx.typeDamage && wx.typeDamage[tw.type]) || wx.damage || 1;
    const typeRate = (wx.typeRate && wx.typeRate[tw.type]) || wx.rate || 1;
    const surge = hurricaneActive() && tw.type === 'storm' && Math.random() < 0.25;
    const galeFan = hurricaneActive() && tw.type === 'flame' && Math.random() < 0.25;
    const ox = tw.x, oy = tw.y - 22;
    if (galeFan) fx('ring', { x: ox, y: oy - 18, r: 50, col: 'rgba(255,140,50,0.75)', life: 0.32 });
    tw.cd = lv.rate * typeRate;
    if (tw.def.proj === "chain") {
      const hit = [target], falloff = [1, 0.7, 0.45, 0.3];
      let cur = target;
      hurt(cur, lv.dmg * typeDmg * (wx.chain || 1) * (surge ? 1.25 : 1), tw.def.dmgType, tw);
      for (let i = 1; i < lv.chain; i++) {
        let next = null, bd = surge ? 150 : 120;
        for (const c of S.creeps) {
          if (c.dead || hit.indexOf(c) >= 0) continue;
          const d = Math.hypot(c.x - cur.x, c.y - cur.y);
          if (d < bd) { bd = d; next = c; }
        }
        if (!next) break;
        hit.push(next); cur = next;
        hurt(cur, lv.dmg * typeDmg * (wx.chain || 1) * (surge ? 1.25 : 1) * falloff[Math.min(i, 3)], tw.def.dmgType, tw);
      }
      const pts = [{ x: ox, y: oy }];
      for (const c of hit) pts.push({ x: c.x, y: hitY(c) });
      fx("chain", { pts: pts, life: 0.16 });
      A.play("chain");
      return;
    }
    const speed = { arrow: 560, dalaran: 620, shell: 340, boulder: 300, bolt: 430, frost: 380, flame: 330, energy: 720, death: 430 }[tw.def.proj] || 420;
    S.shots.push({
      kind: tw.def.proj, x: ox, y: oy, target: target, tx: target.x, ty: hitY(target),
      speed: speed, dmg: lv.dmg * typeDmg, dmgType: tw.def.dmgType, splash: lv.splash || 0,
      slow: (lv.slow || 0) * (wx.slow || 1), slowDur: lv.slowDur || 0,
      burn: lv.burn || 0, burnDur: lv.burnDur || 0, curse: lv.curse || 0, curseDur: lv.curseDur || 0,
      tw: tw, rot: tw.ang, galeFan: galeFan
    });
    A.play(tw.def.proj === "shell" ? "shell" : tw.def.proj);
  }

  function castTowerSkill(tw, lv, target) {
    const sk = lv.skill;
    const wx = TD.Weather.effects ? TD.Weather.effects() : { damage: 1 };
    const surge = hurricaneActive() && tw.type === 'storm' && Math.random() < 0.25;
    const cx = sk.center === 'tower' ? tw.x : target.x;
    const cy = sk.center === 'tower' ? tw.y : target.y;
    const size = Math.max(96, (sk.radius || 55) * 1.85);
    fx('effect', { x: cx, y: cy, img: 'effect:' + sk.effect, life: 0.68, size: size });
    A.play(sk.sound || 'upgrade');
    if (sk.id === 'manaBurn') {
      const list = S.creeps.filter(function (o) { return !o.dead && Math.hypot(o.x - cx, o.y - cy) <= sk.radius; }).slice(0, sk.targets || 3);
      for (const o of list) {
        const bonus = Math.min(sk.cap || 90, o.maxHp * (sk.hpRatio || 0));
        hurt(o, (sk.dmg + bonus) * (wx.damage || 1), tw.def.dmgType, tw);
      }
    } else if (sk.id === 'frostNova') {
      for (const o of S.creeps) {
        if (o.dead || Math.hypot(o.x - cx, o.y - cy) > sk.radius) continue;
        hurt(o, sk.dmg * (wx.damage || 1), tw.def.dmgType, tw);
        applySlow(o, 1, sk.freeze || 1);
      }
    } else if (sk.id === 'forkedLightning') {
      const hit = [target], falloff = [1, 0.75, 0.55, 0.4, 0.3, 0.25];
      let cur = target;
      hurt(cur, sk.dmg * (wx.damage || 1) * (surge ? 1.25 : 1), tw.def.dmgType, tw);
      for (let i = 1; i < sk.targets; i++) {
        let next = null, bd = surge ? 150 : 120;
        for (const o of S.creeps) {
          if (o.dead || hit.indexOf(o) >= 0) continue;
          const d = Math.hypot(o.x - cur.x, o.y - cur.y);
          if (d < bd) { bd = d; next = o; }
        }
        if (!next) break;
        hit.push(next); cur = next;
        hurt(cur, sk.dmg * (wx.damage || 1) * (surge ? 1.25 : 1) * falloff[Math.min(i, 5)], tw.def.dmgType, tw);
      }
      const pts = [{ x: tw.x, y: tw.y - 22 }];
      for (const o of hit) pts.push({ x: o.x, y: hitY(o) });
      fx('chain', { pts: pts, life: 0.18 });
    } else if (sk.id === 'shockwave') {
      for (const o of S.creeps) {
        if (o.dead || Math.hypot(o.x - cx, o.y - cy) > sk.radius) continue;
        hurt(o, sk.dmg * (wx.damage || 1), tw.def.dmgType, tw);
        o.stunT = Math.max(o.stunT || 0, (sk.stun || 1) * (o.def.boss ? 0.4 : 1));
      }
    } else if (sk.id === 'flameStrike') {
      for (const o of S.creeps) {
        if (o.dead || Math.hypot(o.x - cx, o.y - cy) > sk.radius) continue;
        hurt(o, sk.dmg * (wx.damage || 1), tw.def.dmgType, tw);
        if (sk.burn) { o.burnT = sk.burnDur; o.burnDmg = sk.burn; }
      }
    } else if (sk.id === 'overload') {
      const bonus = target.def.boss ? (sk.bossBonus || 1) : 1;
      hurt(target, sk.dmg * bonus * (wx.damage || 1), tw.def.dmgType, tw);
    } else if (sk.id === 'deathCloud') {
      for (const o of S.creeps) {
        if (o.dead || Math.hypot(o.x - cx, o.y - cy) > sk.radius) continue;
        hurt(o, sk.dmg * (wx.damage || 1), tw.def.dmgType, tw);
        if (sk.curse) { o.curseT = sk.curseDur; o.curseF = Math.max(o.curseF || 0, sk.curse); }
      }
    }
  }

  function updateTowers(dt) {
    for (const tw of S.towers) {
      if (tw.flash > 0) tw.flash -= dt;
      if (tw.galeBurnT > 0) {
        tw.galeBurnT -= dt;
        tw.hp = Math.max(1, tw.hp - tw.galeBurnDps * dt);
        tw.flash = Math.max(tw.flash, 0.08);
      }
      if (!tw.def.proj) continue;
      const lv = tw.def.levels[tw.lvl - 1];
      if (tw.cd > 0) tw.cd -= dt;
      let target = null;
      const disturbed = hurricaneActive() && HURRICANE_PHYSICAL[tw.type];
      if (disturbed) {
        tw.galeAimCd -= dt;
        if (tw.galeAimCd <= 0) {
          tw.galeAimCd = 3.5;
          if (Math.random() < 0.18) {
            tw.galeAimLock = 0.8;
            fx('text', { x: tw.x, y: tw.y - 48, str: '丢失目标', col: '#ff9a4a' });
          }
        }
        if (tw.galeAimLock > 0) { tw.galeAimLock -= dt; target = null; }
        else target = acquire(tw, lv);
      } else {
        tw.galeAimLock = 0;
        target = acquire(tw, lv);
      }
      tw.target = target;
      if (lv.skill) {
        if (tw.skillCd === undefined) tw.skillCd = lv.skill.interval;
        if (tw.skillCd > 0) tw.skillCd -= dt;
        if (target && tw.skillCd <= 0) { castTowerSkill(tw, lv, target); tw.skillCd = lv.skill.interval; }
      }
      if (target) {
        tw.ang = Math.atan2(target.y - tw.y, target.x - tw.x);
        if (tw.cd <= 0) fire(tw, lv, target);
      }
    }
  }

  function impact(s) {
    const c = s.target;
    if (s.kind === "shell" || s.kind === "boulder") {
      fx("boom", { x: s.x, y: s.y, r: s.splash });
      A.play(s.kind === "boulder" ? "boulderHit" : "cannonHit");
      for (const o of S.creeps) {
        if (o.dead || o.def.flying) continue;
        if (o === c || Math.hypot(o.x - s.x, o.y - s.y) <= s.splash) hurt(o, o === c ? s.dmg : s.dmg * 0.6, s.dmgType, s.tw);
      }
    } else if (s.kind === "frost") {
      fx("ring", { x: s.x, y: s.y, r: s.splash, col: "rgba(150,235,255,0.95)", life: 0.4 });
      A.play("frostHit");
      for (const o of S.creeps) {
        if (o.dead) continue;
        if (o === c || Math.hypot(o.x - s.x, o.y - s.y) <= s.splash) {
          hurt(o, o === c ? s.dmg : s.dmg * 0.5, s.dmgType, s.tw);
          applySlow(o, s.slow, s.slowDur);
        }
      }
    } else if (s.kind === "dalaran") {
      if (c && !c.dead) hurt(c, s.dmg, s.dmgType, s.tw);
      fx("hit", { x: s.x, y: s.y, r: 11, col: "#f7e6a8" });
      A.play("dalaranHit");
    } else if (s.kind === "flame") {
      const fan = !!s.galeFan;
      const radius = fan ? 115 : Math.max(32, s.splash || 32);
      fx("boom", { x: s.x, y: s.y, r: radius, life: fan ? 0.58 : 0.45, col: fan ? "#ff9a26" : "#ff7a1a" });
      A.play("flameHit");
      for (const o of S.creeps) {
        if (o.dead) continue;
        if (o === c || Math.hypot(o.x - s.x, o.y - s.y) <= radius) {
          hurt(o, o === c ? s.dmg : s.dmg * 0.55, s.dmgType, s.tw);
          if (s.burn) { o.burnT = s.burnDur; o.burnDmg = s.burn; }
        }
      }
      if (fan && Math.random() < 0.20) igniteNearbyBuilding(s.tw);
    } else if (s.kind === "energy") {
      const bonus = c && c.def.boss ? 1.5 : 1;
      if (c && !c.dead) hurt(c, s.dmg * bonus, s.dmgType, s.tw);
      fx("hit", { x: s.x, y: s.y, r: 12, col: "#8ff6ff" });
      A.play("energyHit");
    } else if (s.kind === "death") {
      if (c && !c.dead) {
        hurt(c, s.dmg, s.dmgType, s.tw);
        if (s.curse) { c.curseT = s.curseDur; c.curseF = Math.max(c.curseF || 0, s.curse); }
      }
      fx("ring", { x: s.x, y: s.y, r: 26, col: "rgba(170,80,220,0.9)", life: 0.35 });
      A.play("deathHit");
    } else {
      if (c && !c.dead) hurt(c, s.dmg, s.dmgType, s.tw);
      fx("hit", { x: s.x, y: s.y, r: 9, col: s.kind === "bolt" ? "#d9b3ff" : "#fff2c0" });
      if (s.kind === "arrow") A.play("guardHit");
    }
  }

  function updateShots(dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i], c = s.target;
      if (c && !c.dead) { s.tx = c.x; s.ty = hitY(c); }
      const dx = s.tx - s.x, dy = s.ty - s.y, d = Math.hypot(dx, dy), step = s.speed * dt;
      if (d <= step + 6) { s.x = s.tx; s.y = s.ty; impact(s); S.shots.splice(i, 1); continue; }
      s.x += dx / d * step; s.y += dy / d * step; s.rot = Math.atan2(dy, dx);
      if (s.kind === 'shell' && Math.random() < 0.5) fx('smoke', { x: s.x, y: s.y, life: 0.35 });
    }
  }

  /* ---------- 主更新 ---------- */
  function update(dt) {
    S.time += dt;
    if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) S.msg = ''; }
    for (let i = S.fx.length - 1; i >= 0; i--) {
      const f = S.fx[i]; f.t += dt;
      if (f.t >= f.life) S.fx.splice(i, 1);
    }
    if (S.over) return;

    const cs = S.castle, tc = W.thCenter;
    if (cs.shake > 0) cs.shake -= dt;
    if (cs.flash > 0) cs.flash -= dt;
    if (cs.repairCd > 0) cs.repairCd -= dt;
    { // 王城守军：0 级也有基础箭矢，升级后更强（否则漏到城下的残兵会无限拖延波次）
      cs.guardCd -= dt;
      if (cs.guardCd <= 0) {
        let best = null, bd = C.guard.range;
        for (const c of S.creeps) {
          if (c.dead) continue;
          const d = Math.hypot(c.x - tc.x, c.y - tc.y);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) {
          cs.guardCd = C.guard.rate;
          S.shots.push({ kind: 'arrow', x: tc.x - 34, y: tc.y - 62, target: best, tx: best.x, ty: hitY(best), speed: 640,
            dmg: TD.castleGuardDamage(C.guard.dmg[cs.guard], S.tier), dmgType: 'pierce', splash: 0, slow: 0, slowDur: 0, tw: null, rot: 0 });
          A.play('arrow');
        }
      }
    }

    if (S.waveActive) {
      S.spawnClock += dt;
      while (S.spawnQ.length && S.spawnQ[0].t <= S.spawnClock) {
        const q = S.spawnQ.shift();
        if (q.air) spawnAir(q.type, q.path);
        else spawn(q.type, q.path, 0, q.behavior);
        const c = S.creeps[S.creeps.length - 1]; c.goal = q.buildingSeeker ? 'building' : 'castle';
      }
    } else if (S.inBreak) {
      S.breakT -= dt;
      if (S.breakT <= 0) startWave();
    }

    applyHurricaneCreeps(dt);
    updateCreeps(dt);
    updateTowers(dt);
    updateShots(dt);

    for (let i = S.creeps.length - 1; i >= 0; i--) {
      const c = S.creeps[i];
      if (c.dead && c.deathT >= c.deathDur) S.creeps.splice(i, 1);
    }
    if (S.waveActive && !S.spawnQ.length && !S.creeps.length && !S.over) endWave();
  }

  return {
    reset, update, startWave, callWave, earlyBonus, previewWave, restartWave, paidRestartWave, setTier,
    canBuild, buildReason, isUnlocked, buildCost, build, upgrade, sell, upCost, sellValue, repairCost, repairTower, towerAt,
    castleRepair, castleRepairCost, castleArmor, castleGuard, spawn, spawnAir,
    map: function () { return MAP; },
    S: function () { return S; }
  };
})();
