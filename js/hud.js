'use strict';
/* ============ HUD：输入 / 指令卡 / 提示 ============ */
TD.HUD = (function () {
  const $ = function (id) { return document.getElementById(id); };
  const U = TD.UI, G = TD.Game, ui = U.ui, SP = TD.SPR, A = TD.audio, C = TD.CASTLE;
  const cv = $('game'), miniCv = $('mini'), mctx = miniCv.getContext('2d');
  const pcv = $('portrait'), pctx = pcv.getContext('2d');
  const state = { started: false, paused: false, speed: 1, onQuit: null, music: true };
  const bgm = $('bgm');

  /* ---------- 背景音乐 ---------- */
  function playMusic() {           // 浏览器要求先有用户手势才能出声，所以首次播放放在点击选图之后
    if (!bgm || !state.music || !bgm.paused) return;
    bgm.volume = 0.55;
    const p = bgm.play();
    if (p && p.catch) p.catch(function () {});
  }
  function toggleMusic() {
    state.music = !state.music;
    $('btnMusic').textContent = state.music ? '音乐 开' : '音乐 关';
    if (state.music) playMusic(); else bgm.pause();
  }
  const keys = {};
  const edgePan = { x: 0, y: 0 };
  const EDGE_PX = 32;
  let cmdKey = '', infoKey = '', prevKey = '', tAcc = 1, armed = null, armedT = 0, armedReset = null;
  const cache = {};

  function set(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } }
  function setHTML(id, v) { if (cache[id] !== v) { cache[id] = v; $(id).innerHTML = v; } }
  function deny() { A.play('error'); }
  function selTower() { return ui.sel && ui.sel !== 'castle' ? ui.sel : null; }
  function selectedTowers() { if (ui.sel === 'castle') return []; return ui.multi && ui.multi.length ? ui.multi : ui.sel ? [ui.sel] : []; }
  function damagedSelectedTowers() { return selectedTowers().filter(function(tw){return tw.hp < tw.maxHp;}).sort(function(a,b){return G.repairCost(a)-G.repairCost(b);}); }
  function selectedRepairTotal() { return damagedSelectedTowers().reduce(function(sum,tw){return sum+G.repairCost(tw);},0); }

  /* ---------- 动作 ---------- */
  const ACT = {
    build: function (a) { setBuild(a); },
    upgrade: function () { const tw = selTower(); if (!tw || !G.upgrade(tw)) deny(); },
    sell: function () { const tw = selTower(); if (!tw) return; G.sell(tw); ui.sel = null; ui.multi = []; },
    repair: function () { const list = damagedSelectedTowers(); let repaired = 0; for (const tw of list) { if (!G.repairTower(tw)) break; repaired++; } if (!repaired) deny(); },
    cRepair: function () { if (!G.castleRepair()) deny(); },
    cArmor: function () { if (!G.castleArmor()) deny(); },
    cGuard: function () { if (!G.castleGuard()) deny(); }
  };
  function act(name, arg) { if (ACT[name]) ACT[name](arg); }

  function setBuild(type) {
    if (!state.started || G.S().over) return;
    ui.build = (ui.build === type) ? null : type;
    ui.sel = null;
    ui.multi = [];
    A.play('click');
  }
  function cancel() { if (ui.build) ui.build = null; else { ui.sel = null; ui.multi = []; } }

  /* ---------- 文字 ---------- */
  function statLine(def, lv) {
    if (!def.proj) return '每波结束 <b>+' + lv.income + '</b> 黄金';
    let s = '伤害 <b>' + lv.dmg + '</b> · 攻速 <b>' + (1 / lv.rate).toFixed(1) + '</b>/秒 · 射程 <b>' + lv.range + '</b>';
    if (lv.splash) s += ' · 溅射 <b>' + lv.splash + '</b>';
    if (lv.slow) s += ' · 减速 <b>' + Math.round(lv.slow * 100) + '%</b>';
    if (lv.chain) s += ' · 连锁 <b>' + lv.chain + '</b>';
    if (lv.burn) s += ' · 燃烧 <b>' + lv.burn + '</b>';
    if (lv.curse) s += ' · 诅咒 <b>' + Math.round(lv.curse * 100) + '%</b>';
    if (lv.skill) s += ' · 技能 <b>' + lv.skill.name + '</b>';
    s += def.air ? ' · 对空' : ' · <span class="bad">不可对空</span>';
    return s;
  }
  function tipFor(s) {
    const cs = G.S().castle;
    if (s.act === 'build') {
      const d = TD.TOWERS[s.arg];
      return '<h5>' + d.name + ' <span class="k">[' + d.hotkey + ']</span></h5><div class="k">' + d.tag + ' · ' + G.buildCost(s.arg) + ' 黄金</div><div>' + d.desc + '</div><div style="margin-top:4px">' + statLine(d, d.levels[(d.startLevel || 1) - 1]) + '</div>';
    }
    const tw = selTower();
    if (s.act === 'upgrade' && tw) {
      if (tw.lvl >= tw.def.levels.length) return '<h5>最高等级 <span class="k">[MAX]</span></h5><div class="k">该防御塔已达最高等级</div><div>继续强化请选择其他塔，或提升王城防御。</div>';
      const nx = tw.def.levels[tw.lvl];
      return '<h5>升级到 ' + (tw.lvl + 1) + ' 级 <span class="k">[U]</span></h5><div class="k">' + nx.up + ' 黄金</div><div>' + statLine(tw.def, nx) + '</div><div style="margin-top:4px">生命上限提升至 ' + TD.towerHp(tw.def, tw.lvl + 1) + '</div>';
    }
    if (s.act === 'sell' && tw) return '<h5>出售 <span class="k">[X]</span></h5>返还 <b>' + G.sellValue(tw) + '</b> 黄金（已投入的 70%）';
    if (s.act === 'repair') {
      const damaged = damagedSelectedTowers();
      if (!damaged.length) return '';
      if (damaged.length === 1) return '<h5>修理 <span class="k">[R]</span></h5>花费 <b>' + G.repairCost(damaged[0]) + '</b> 黄金修复全部生命<div class="k">防御塔在每波结束时也会自动修复</div>';
      return '<h5>批量修理 <span class="k">[R]</span></h5>已选 <b>' + damaged.length + '</b> 座受损同类塔 · 合计 <b>' + selectedRepairTotal() + '</b> 黄金<div class="k">金币不足时，将按修理费用从低到高依次修复</div>';
    }
    if (s.act === 'cRepair') return '<h5>' + C.repair.name + ' <span class="k">[R]</span></h5><div class="k">' + G.castleRepairCost() + ' 黄金 · 修复 ' + TD.castleRepairAmount(S.wave, S.tier) + ' · 冷却 ' + TD.castleRepairCooldown(S.castle.repairCount || 0, S.tier).toFixed(1) + ' 秒</div><div>递增修理：每次费用 ×1.35</div><div class="bad">\u5669\u68a6\uff1a\u4fee\u7406\u6548\u7387\u4e0b\u964d\u3001\u51b7\u5374\u66f4\u957f\uff0c\u738b\u57ce\u5b88\u519b\u4ec5\u5155\u5e95</div>' + (cs.repairCd > 0 ? '<div class="bad">冷却中 ' + cs.repairCd.toFixed(1) + ' 秒</div>' : '');
    if (s.act === 'cArmor') return '<h5>' + C.armor.name + ' <span class="k">[T]</span></h5><div class="k">' + s.cost + ' 黄金 · 等级 ' + cs.armor + ' → ' + (cs.armor + 1) + '</div><div>' + C.armor.desc + '</div><div style="margin-top:4px">当前承伤 <b>' + Math.round(C.armor.mul[cs.armor] * 100) + '%</b> → <b>' + Math.round(C.armor.mul[cs.armor + 1] * 100) + '%</b></div>';
    if (s.act === 'cGuard') return '<h5>' + C.guard.name + ' <span class="k">[G]</span></h5><div class="k">' + s.cost + ' 黄金 · 等级 ' + cs.guard + ' → ' + (cs.guard + 1) + '</div><div>' + C.guard.desc + '</div><div style="margin-top:4px">箭矢伤害 <b>' + C.guard.dmg[cs.guard] + '</b> → <b>' + C.guard.dmg[cs.guard + 1] + '</b></div>';
    return '';
  }

  /* ---------- 指令卡 ---------- */
  function cmdSlots() {
    const cs = G.S().castle, out = [];
    if (ui.sel === 'castle') {
      out.push({ act: 'cRepair', icon: 'repair', hk: 'R', cost: G.castleRepairCost() });
      if (cs.armor < C.armor.cost.length) out.push({ act: 'cArmor', icon: 'armor', hk: 'T', cost: C.armor.cost[cs.armor] });
      if (cs.guard < C.guard.cost.length) out.push({ act: 'cGuard', icon: 'guard2', hk: 'G', cost: C.guard.cost[cs.guard] });
    } else if (ui.sel) {
      const tw = ui.sel;
      const max = tw.lvl >= tw.def.levels.length;
      out.push({ act: 'upgrade', icon: 'upgrade', hk: 'U', cost: max ? 'MAX' : G.upCost(tw), disabled: max });
      out.push({ act: 'sell', icon: 'sell', hk: 'X', cost: G.sellValue(tw) });
      const damaged = damagedSelectedTowers();
      if (damaged.length) out.push({ act: 'repair', icon: 'repair', hk: 'R', cost: selectedRepairTotal() });
    } else {
      for (const t of TD.BUILD_ORDER) out.push({ act: 'build', arg: t, icon: t, hk: TD.TOWERS[t].hotkey, cost: G.buildCost(t) });
    }
    return out;
  }
  function cmdSig() {
    const S = G.S();
    const cs = S.castle;
    if (ui.sel === 'castle') return 'c|' + cs.armor + '|' + cs.guard + '|' + cs.repairCount;
    if (ui.sel) return 't|' + ui.sel.tx + ',' + ui.sel.ty + '|' + ui.sel.lvl + '|' + selectedRepairTotal() + '|' + (ui.multi ? ui.multi.length : 1);
    return 'b|' + (ui.build || '') + '|' + S.wave + '|' + (S.farmBuild || 0);
  }
  function rebuildCmd() {
    const cmd = $('cmd'), slots = cmdSlots();
    cmd.innerHTML = '';
    for (let i = 0; i < 12; i++) {
      const d = document.createElement('div'), s = slots[i];
      if (!s) { d.className = 'slot empty'; cmd.appendChild(d); continue; }
      d.className = 'slot' + (s.act === 'build' && ui.build === s.arg ? ' active' : '') + (s.disabled ? ' disabled' : '');
      const c = document.createElement('canvas'); c.width = 52; c.height = 52;
      TD.ART.icon(c.getContext('2d'), s.icon, 52);
      const hk = document.createElement('span'); hk.className = 'hk'; hk.textContent = s.hk;
      const cost = document.createElement('span'); cost.className = 'cost'; cost.textContent = s.cost;
      d.appendChild(c); d.appendChild(hk); d.appendChild(cost);
      d.dataset.cost = s.cost;
      if (!s.disabled) d.addEventListener('click', function () { act(s.act, s.arg); });
      d.addEventListener('mouseenter', function () { showTip(tipFor(s), d); });
      d.addEventListener('mouseleave', hideTip);
      cmd.appendChild(d);
    }
  }
  function afford() {
    const gold = G.S().gold;
    for (const d of $('cmd').children) { const cost = Number(d.dataset.cost); if (!isNaN(cost)) d.classList.toggle('nomoney', cost > gold); }
  }
  function showTip(html, el) {
    const t = $('tip');
    if (!html) { hideTip(); return; }
    t.innerHTML = html; t.style.display = 'block';
    const r = el.getBoundingClientRect();
    t.style.left = Math.max(4, Math.min(window.innerWidth - 280, r.left - 40)) + 'px';
    t.style.top = Math.max(4, r.top - t.offsetHeight - 8) + 'px';
  }
  function hideTip() { $('tip').style.display = 'none'; }

  /* ---------- 鼠标 / 键盘 ---------- */
  function leftClick(shift) {
    const S = G.S();
    if (!state.started || S.over) return;
    const tx = ui.hover.tx, ty = ui.hover.ty;
    if (ui.build) {
      const existing = G.towerAt(tx, ty);
      if (existing) {
        ui.sel = existing;
        ui.multi = [existing];
        ui.build = null;
        A.play('click');
        return;
      }
      const reason = G.buildReason(ui.build, tx, ty);
      if (reason) { deny(); S.msg = '无法建造：' + reason + '（右键取消）'; S.msgT = 3; return; }
      const tw = G.build(ui.build, tx, ty);
      if (tw && !shift) ui.build = null;
      else { deny(); S.msg = '此处无法建造：需要空草地且黄金充足（右键取消）'; S.msgT = 3; }
      return;
    }
    const tw = G.towerAt(tx, ty);
    if (tw) { ui.sel = tw; ui.multi = [tw]; }
    else {
      const th = TD.World.th;
      ui.sel = (tx >= th.tx - 1 && tx < th.tx + th.w && ty >= th.ty - 1 && ty < th.ty + th.h) ? 'castle' : null;
      ui.multi = [];
    }
    A.play('click');
  }

  function miniJump(e) {
    const r = miniCv.getBoundingClientRect(), m = TD.World.mini;
    const x = (e.clientX - r.left) * (178 / r.width), y = (e.clientY - r.top) * (178 / r.height);
    U.centerOn((x - m.offX) / m.scale, (y - m.offY) / m.scale);
  }

  function wave() {
    const S = G.S();
    if (!state.started || S.over) return;
    if (S.waveActive) { deny(); return; }
    A.unlock();
    G.callWave();
  }
  function togglePause() {
    state.paused = !state.paused;
    $('btnPause').innerHTML = state.paused ? '继续 <b>[P]</b>' : '暂停 <b>[P]</b>';
    $('btnPause').classList.toggle('off', state.paused);
  }
  function toggleSpeed() {
    state.speed = state.speed % 3 + 1;
    $('btnSpeed').innerHTML = '速度 x' + state.speed + ' <b>[F]</b>';
  }
  function updateRestartButton() {
    const S = G.S(), paid = S.tier >= TD.Pay.config.minTier;
    if (armed === 'btnRestart') return;
    $('btnRestart').textContent = paid ? '买活 ¥1' : '重开本波';
    $('btnRestart').title = paid ? '支付 ¥1 买活，回到本波开战前并获得黄金' : '回到当前这一波开战前的状态';
  }
  function disarm() { if (armedReset) armedReset(); armed = null; armedReset = null; }
  function armBtn(id, fn) { // 二次确认
    if (armed === id) { disarm(); fn(); return; }
    disarm();
    const el = $(id), old = el.textContent;
    armed = id; armedT = performance.now() + 2500;
    el.textContent = '再点一次确认'; el.classList.add('armed');
    armedReset = function () { el.textContent = old; el.classList.remove('armed'); };
  }

  function onKey(e) {
    const k = (e.key || '').toLowerCase();
    if (!state.started) return;
    keys[k] = true;
    if (e.repeat) return;
    if (k === ' ') { e.preventDefault(); wave(); }
    else if (k === 'escape') cancel();
    else if (k === 'p') togglePause();
    else if (k === 'f') toggleSpeed();
    else if ((k >= '1' && k <= '9') || k === '0' || k === 'q') {
      const hk = k === 'q' ? 'Q' : k.toUpperCase();
      const type = TD.BUILD_ORDER.find(function (t) { return TD.TOWERS[t].hotkey === hk; });
      if (type) setBuild(type);
    }
    else if (k === 'u') act('upgrade');
    else if (k === 'x') act('sell');
    else if (k === 'r') act(ui.sel === 'castle' ? 'cRepair' : 'repair');
    else if (k === 't') act('cArmor');
    else if (k === 'g') act('cGuard');
    else if (k === 'c') { ui.sel = 'castle'; ui.build = null; ui.multi = []; }
  }

  function updateEdgePan(p) {
    edgePan.x = p.x < EDGE_PX ? -1 : p.x > U.view.w - EDGE_PX ? 1 : 0;
    edgePan.y = p.y < EDGE_PX ? -1 : p.y > U.view.h - EDGE_PX ? 1 : 0;
  }
  function panKeys(dt) {
    let dx = 0, dy = 0;
    if (keys.arrowleft || keys.a) dx -= 1;
    if (keys.arrowright || keys.d) dx += 1;
    if (keys.arrowup || keys.w) dy -= 1;
    if (keys.arrowdown || keys.s) dy += 1;
    dx += edgePan.x;
    dy += edgePan.y;
    const len = Math.hypot(dx, dy);
    if (len > 0) { const sp = 620 / U.cam.zoom * dt; U.pan(dx / len * sp, dy / len * sp); }
  }

  function init() {
    const pos = function (e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('mousemove', function (e) { const p = pos(e); U.setHover(p.x, p.y, true); updateEdgePan(p); });
    cv.addEventListener('mouseleave', function () { ui.hover.inside = false; edgePan.x = edgePan.y = 0; });
    cv.addEventListener('mousedown', function (e) { const p = pos(e); U.setHover(p.x, p.y, true); if (e.button === 0) leftClick(e.shiftKey); });
    cv.addEventListener('dblclick', function (e) {
      if (e.button !== 0 || !state.started || G.S().over) return;
      const p = pos(e); U.setHover(p.x, p.y, true);
      const tw = G.towerAt(ui.hover.tx, ui.hover.ty);
      if (!tw) return;
      ui.build = null; ui.sel = tw; ui.multi = G.S().towers.filter(function(t) { return t.type === tw.type; });
      A.play('click');
    });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); cancel(); });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); const p = pos(e); U.zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', function (e) { keys[(e.key || '').toLowerCase()] = false; });
    window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; edgePan.x = edgePan.y = 0; });
    window.addEventListener('resize', U.resize);

    let miniDrag = false;
    miniCv.addEventListener('mousedown', function (e) { miniDrag = true; miniJump(e); e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (miniDrag) miniJump(e); });
    window.addEventListener('mouseup', function () { miniDrag = false; });
    miniCv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    $('btnWave').addEventListener('click', wave);
    $('btnPause').addEventListener('click', togglePause);
    $('btnSpeed').addEventListener('click', toggleSpeed);
    $('btnMute').addEventListener('click', function () { $('btnMute').textContent = A.toggleMute() ? '音效 关' : '音效 开'; });
    $('btnMusic').addEventListener('click', toggleMusic);
    $('tierUp').addEventListener('click', function () { G.setTier(1); A.play('click'); });
    $('tierDown').addEventListener('click', function () { G.setTier(-1); A.play('click'); });
    $('btnRestart').addEventListener('click', function () {
      if (G.S().tier >= TD.Pay.config.minTier) {
        TD.Pay.openRevive(function () {
          ui.sel = null; ui.multi = []; ui.build = null;
          if (state.paused) togglePause();
        });
        return;
      }
      armBtn('btnRestart', function () {
        if (G.restartWave()) { ui.sel = null; ui.build = null; if (state.paused) togglePause(); }
        else deny();
      });
    });
    $('btnQuit').addEventListener('click', function () {
      armBtn('btnQuit', function () { if (state.onQuit) state.onQuit(); });
    });
  }

  /* ---------- 信息面板 ---------- */
  function towerStats(def, lv, nx) {
    const f = function (v) { return v ? ' → <span>' + v + '</span>' : ''; };
    if (!def.proj) return '每波收入 <span>' + lv.income + '</span>' + f(nx && nx.income) + ' 黄金';
    let s = '伤害 <span>' + lv.dmg + '</span>' + f(nx && nx.dmg) + ' · 攻速 <span>' + (1 / lv.rate).toFixed(1) + '</span>' + f(nx && (1 / nx.rate).toFixed(1)) + ' · 射程 <span>' + lv.range + '</span>' + f(nx && nx.range);
    if (lv.splash) s += '<br>溅射 <span>' + lv.splash + '</span>' + f(nx && nx.splash);
    if (lv.slow) s += ' · 减速 <span>' + Math.round(lv.slow * 100) + '%</span>' + f(nx && Math.round(nx.slow * 100) + '%');
    if (lv.chain) s += ' · 连锁 <span>' + lv.chain + '</span>' + f(nx && nx.chain);
    if (lv.burn) s += '<br>燃烧 <span>' + lv.burn + '</span>' + f(nx && nx.burn) + ' / 秒';
    if (lv.curse) s += '<br>诅咒降攻 <span>' + Math.round(lv.curse * 100) + '%</span>' + f(nx && Math.round(nx.curse * 100) + '%');
    if (lv.skill) s += '<br>技能 <span>' + lv.skill.name + '</span>' + f(nx && nx.skill && nx.skill.name) + ' · ' + lv.skill.interval + '秒';
    return s;
  }
  function weatherModifiers(mode) {
    const e = TD.WEATHER_EFFECTS[mode] || TD.WEATHER_EFFECTS.day;
    const pct = v => (v >= 1 ? '+' : '') + Math.round((v - 1) * 100) + '%';
    if (mode === 'hurricane') return '飞行减速受损 · 轻型减速 · 物理塔受扰 · 雷暴增能 · 烈焰失控';
    const out = [];
    if (e.range !== 1) out.push('塔射程 ' + pct(e.range));
    if (e.damage !== 1) out.push('塔伤害 ' + pct(e.damage));
    if (e.rate !== 1) out.push('塔攻速 ' + pct(1 / e.rate));
    if (e.speed !== 1) out.push('敌速 ' + pct(e.speed));
    if (e.slow !== 1) out.push('寒冰减速 ' + pct(e.slow));
    if (e.chain !== 1) out.push('雷暴连锁 ' + pct(e.chain));
    if (e.typeDamage) Object.keys(e.typeDamage).forEach(k => out.push((TD.TOWERS[k] ? TD.TOWERS[k].name : k) + '伤害 ' + pct(e.typeDamage[k])));
    if (e.typeRate) Object.keys(e.typeRate).forEach(k => out.push((TD.TOWERS[k] ? TD.TOWERS[k].name : k) + '攻速 ' + pct(1 / e.typeRate[k])));
    return out.length ? out.join(' · ') : '无修正';
  }
  function infoHTML() {
    const S = G.S(), cs = S.castle;
    if (ui.sel === 'castle') {
      return '<h3>王城 <span class="sub">人类王国的最后屏障</span></h3>' +
        '<div class="stats">城防 <span>' + Math.ceil(cs.hp) + ' / ' + cs.max + '</span> · 城墙加固 <span>' + cs.armor + ' / 3</span>（承伤 ' + Math.round(C.armor.mul[cs.armor] * 100) + '%）</div>' +
        '<div class="stats">城防箭楼 <span>' + cs.guard + ' / 3</span>' + (cs.guard ? '（箭矢伤害 ' + C.guard.dmg[cs.guard] + '）' : '（未建造）') + '</div>' +
        '<p>敌人抵达城下后会持续攻击王城。指令卡可修理、加固城墙、建造城防箭楼。</p>';
    }
    const tw = selTower();
    if (tw) {
      const d = tw.def, lv = d.levels[tw.lvl - 1], nx = d.levels[tw.lvl];
      const multiCount = ui.multi && ui.multi.length > 1 ? ' · 已选 ' + ui.multi.length + ' 座' : '';
      return '<h3>' + d.name + ' <span class="sub">等级 ' + tw.lvl + ' / ' + d.levels.length + ' · ' + d.tag + multiCount + '</span></h3>' +
        '<div class="stats">' + towerStats(d, lv, nx) + '</div>' +
        '<div class="stats">生命 <span>' + Math.ceil(tw.hp) + ' / ' + tw.maxHp + '</span> · 击杀 <span>' + tw.kills + '</span> · 累计伤害 <span>' + Math.round(tw.dmgDone) + '</span></div>' +
        '<p>' + (nx ? '升级后属性以绿色显示。' : '已达最高等级。') + ' 每波结束自动修复。</p>';
    }
    if (ui.build) {
      const d = TD.TOWERS[ui.build];
      return '<h3>' + d.name + ' <span class="sub">' + d.tag + ' · 花费 ' + G.buildCost(ui.build) + '</span></h3>' + (d.unlock && !G.isUnlocked(ui.build) ? '<p class="bad">第 ' + d.unlock.wave + ' 波解锁</p>' : '') + '<div class="stats">' + towerStats(d, d.levels[(d.startLevel || 1) - 1]) + '</div><p>' + d.desc + '</p><p style="color:#9dff7a">左键放置（可连续放置）· 右键或 Esc 取消</p>';
    }
    const weather = TD.Weather.state.mode;
    const weatherName = ({day:'白天',sunset:'日落',rain:'雨天',snow:'雪天',hurricane:'飓风暴雨'}[weather] || weather);
    return '<h3>战场 <span class="sub">' + G.map().name + ' · 难度 ' + TD.TIERS[S.tier] + ' · 威胁 ' + S.threat + ' · 天气 ' + weatherName + ' · ' + weatherModifiers(weather) + '</span></h3>' +
      '<p>· 按 <b class="gold">1-0 / Q</b> 或点击指令卡选择建筑，左键在草地上放置</p>' +
      '<p>· 点击防御塔：<b class="gold">升级 [U]</b> / <b class="gold">出售 [X]</b> / <b class="gold">修理 [R]</b> · <b class="gold">双击</b>扩选同类塔</p>' +
      '<p>· 点击王城（或按 <b class="gold">C</b>）：修理、加固城墙、城防箭楼</p>' +
      '<p>· <b class="gold">WASD / 方向键 / 鼠标贴边</b> 平移 · 滚轮缩放 · 小地图跳转 · <b class="gold">空格</b> 提前开战</p>' +
      '<p>击杀 <span class="gold">' + S.stats.kills + '</span> · 建造 <span class="gold">' + S.stats.built + '</span> · 被毁 <span class="gold">' + S.stats.lost + '</span> · 累计收入 <span class="gold">' + S.stats.earned + '</span></p>';
  }
  function infoSig() {
    const S = G.S(), tw = selTower();
    if (ui.sel === 'castle') return 'c|' + Math.ceil(S.castle.hp) + '|' + S.castle.armor + '|' + S.castle.guard;
    if (tw) return 't|' + tw.tx + ',' + tw.ty + tw.lvl + '|' + Math.ceil(tw.hp) + '|' + tw.kills + '|' + Math.round(tw.dmgDone) + '|' + (ui.multi ? ui.multi.length : 1);
    if (ui.build) return 'b|' + ui.build;
    return 'n|' + S.tier + '|' + S.threat + '|' + S.stats.kills + '|' + S.stats.built + '|' + S.stats.lost + '|' + TD.Weather.state.mode;
  }
  function drawPortrait() {
    const t = performance.now() / 1000, S = G.S();
    pctx.clearRect(0, 0, 112, 112);
    if (ui.sel === 'castle') TD.ART.castle(pctx, 56, 76, 0.62, t, S.castle.hp / S.castle.max);
    else if (ui.sel) TD.ART.towerAt(pctx, ui.sel.type, ui.sel.lvl, 56, 90, 1.7, t, -1.5708);
    else if (ui.build) TD.ART.towerAt(pctx, ui.build, TD.TOWERS[ui.build].startLevel || 1, 56, 90, 1.7, t, 0);
    else TD.ART.castle(pctx, 56, 76, 0.62, t, 1);
  }

  /* ---------- 波次预告 ---------- */
  function renderPreview() {
    const S = G.S(), info = G.previewWave(), key = S.wave + '|' + S.tier + '|' + S.threat;
    if (key !== prevKey) {
      prevKey = key;
      let h = '';
      const n = S.wave + 1;
      const ahead = n % 5 === 0 ? 0 : 5 - n % 5;
      if (ahead <= 2) {
        const bossWave = n + ahead;
        const bossKey = bossWave < 25 ? 'ogrelord' : bossWave < 40 ? 'infernal' : 'doomguard';
        const d = TD.CREEPS[bossKey];
        const label = ahead === 0 ? '本波首领' : ahead + ' 波后首领';
        h += '<div class="row" style="color:#ff8a5a"><i class="dot" style="background:' + d.color + '"></i>' + label + '：' + d.name + '</div>';
      }
      if (!info) h = '<div class="row">全部波次已结束</div>';
      else {
        h += '<div class="row" style="color:#a89a6c">生命 ×' + info.hpScale.toFixed(2) + ' · 赏金 ×' + info.reward.toFixed(2) + '</div>';
        for (const g of info.groups) {
          const d = TD.CREEPS[g[0]];
          h += '<div class="row"><i class="dot" style="background:' + d.color + '"></i>' + d.name + ' ×' + g[1] + ' <span style="color:#a89a6c">' + Math.round(d.hp * info.hpScale) +
            (d.desc ? ' · ' + d.desc : '') + (d.flying ? ' · 飞行' : '') + (d.boss ? ' · 首领' : '') + (g[2] ? ' · ' + (TD.BEHAVIOR_LABELS[g[2]] || g[2]) : '') + '</span></div>';
        }
        if (TD.buildAirRaids) {
          const raid = TD.buildAirRaids(S.wave + 1, S.tier, S.weatherSeed, TD.World.paths.length)[0];
          if (raid) {
            const d = TD.CREEPS[raid.type];
            h += '<div class="row" style="color:#ff8a5a"><i class="dot" style="background:' + d.color + '"></i>空袭预警：' + d.name + ' ×' + raid.count + ' · 直线突袭王城</div>';
          }
        }
      }
      setHTML('wavePreview', h);
    }
    set('sideTitle', '下一波：第 ' + (S.wave + 1) + ' 波');
    set('sideTimer', S.inBreak && !S.waveActive ? Math.ceil(S.breakT) + ' 秒' : '');
  }

  /* ---------- 小地图 ---------- */
  function drawMini() {
    const S = G.S(), m = TD.World.mini, sc = m.scale, ox = m.offX, oy = m.offY;
    mctx.fillStyle = '#0b1409'; mctx.fillRect(0, 0, 178, 178);
    mctx.drawImage(m.img, 0, 0);
    const tc = TD.World.thCenter;
    mctx.fillStyle = '#4aa0ff'; mctx.fillRect(ox + tc.x * sc - 3, oy + tc.y * sc - 3, 6, 6);
    for (const tw of S.towers) {
      mctx.fillStyle = tw.type === 'farm' ? '#e8d24a' : '#ffe9a0';
      mctx.fillRect(ox + tw.x * sc - 1.5, oy + tw.y * sc - 1.5, 3, 3);
    }
    for (const c of S.creeps) {
      const s = c.def.boss ? 4 : 2;
      mctx.fillStyle = c.def.boss ? '#ff2a2a' : '#ff6a4a';
      mctx.fillRect(ox + c.x * sc - s / 2, oy + c.y * sc - s / 2, s, s);
    }
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 1;
    mctx.strokeRect(ox + U.cam.x * sc + 0.5, oy + U.cam.y * sc + 0.5, U.view.w / U.cam.zoom * sc, U.view.h / U.cam.zoom * sc);
  }

  /* ---------- 每帧刷新 ---------- */
  function refresh(dt) {
    const S = G.S();
    if (armed && performance.now() > armedT) disarm();
    if (ui.multi) ui.multi = ui.multi.filter(function(tw) { return S.towers.indexOf(tw) >= 0; });
    if (ui.sel && ui.sel !== 'castle') {
      if (S.towers.indexOf(ui.sel) < 0) ui.sel = ui.multi[0] || null;
      else if (ui.multi.indexOf(ui.sel) < 0) ui.multi = [ui.sel];
    }
    if (!ui.sel || ui.sel === 'castle') ui.multi = [];
    const sig = cmdSig();
    if (sig !== cmdKey) { cmdKey = sig; rebuildCmd(); hideTip(); }
    afford();
    tAcc += dt;
    if (tAcc < 0.1) return;
    tAcc = 0;

    set('gold', S.gold);
    set('wave', S.wave + ' / ' + TD.WAVES);
    set('lives', Math.ceil(S.castle.hp));
    $('lives').style.color = S.castle.hp / S.castle.max < 0.3 ? '#ff5a4a' : '';
    set('foes', S.creeps.length + S.spawnQ.length);
    setHTML('msg', S.msg || (S.waveActive ? '第 ' + S.wave + ' 波进攻中' : '布防阶段'));
    set('tierName', TD.TIERS[S.tier]);
    set('threat', S.threat + ' / ' + TD.THREAT_MAX);
    updateRestartButton();

    const can = !S.over && !S.waveActive && S.wave < TD.WAVES, bonus = G.earlyBonus();
    setHTML('btnWave', S.waveActive ? '战斗进行中…' : S.wave >= TD.WAVES ? '战役结束' :
      (bonus > 0 ? '提前开战 (+' + bonus + ') <b>[空格]</b>' : '开始第 ' + (S.wave + 1) + ' 波 <b>[空格]</b>'));
    $('btnWave').classList.toggle('off', !can);

    renderPreview();
    const isig = infoSig();
    if (isig !== infoKey) { infoKey = isig; setHTML('infoText', infoHTML()); }
    drawPortrait();
    drawMini();
  }

  function reset() {
    disarm(); hideTip();
    cmdKey = infoKey = prevKey = ''; tAcc = 1;
    ui.build = null; ui.sel = null; ui.multi = [];
    state.paused = false; state.speed = 1;
    $('btnPause').innerHTML = '暂停 <b>[P]</b>'; $('btnPause').classList.remove('off');
    $('btnSpeed').innerHTML = '速度 x1 <b>[F]</b>';
  }

  return { state, init, panKeys, refresh, reset, cancel, wave, playMusic };
})();


