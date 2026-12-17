'use strict';
/* ============ 启动 / 主循环 / 选图与结算界面 ============ */
TD.App = (function () {
  const $ = function (id) { return document.getElementById(id); };
  const ov = $('overlay'), ovTitle = $('ovTitle'), ovSub = $('ovSub'), ovBody = $('ovBody'), ovBtn = $('ovBtn');
  const STEP = 1 / 60;
  let last = 0, acc = 0, curMap = 'kingsroad', overShown = false, started = false, assetsReady = false;

  function showMenu() {
    started = false; overShown = false;
    TD.HUD.state.started = false;
    TD.HUD.reset();
    TD.Game.reset(curMap);
    TD.UI.resize();
    TD.UI.centerOn(TD.WORLD_W / 2, TD.WORLD_H / 2);
    ovTitle.textContent = '王座前线';
    ovSub.textContent = '王 城 防 线 · 选 择 战 场';
    ovBtn.style.display = 'none';
    let h = TD.Pay.supportCard() + (assetsReady ? '' : '<div class="stat">原生素材加载中，请稍候…</div>') + '<div class="maps">';
    for (const k of TD.MAP_ORDER) {
      const m = TD.MAPS[k], cls = m.tier === 1 ? 'easy' : m.tier === 2 ? 'hard' : 'hell';
      h += '<div class="mapcard" data-map="' + k + '"><h3>' + m.name + '</h3><div class="d ' + cls + '">' + m.diff + ' · 初始难度 ' + TD.TIERS[m.tier] +
        '</div><p>' + m.desc + '</p><div class="sp">出兵口 ×' + m.paths.length + '</div><div class="btn big start' + (assetsReady ? '' : ' off') + '">' + (assetsReady ? '进入战场' : '素材加载中') + '</div></div>';
    }
    h += '</div><div class="stat">难度可在游戏中<b>随时升降</b>；敌人被过快消灭时<b>威胁等级</b>会自动提高并追加赏金。<br>' +
      '<b>1-0 / Q</b> 建造 · <b>U</b> 升级 · <b>X</b> 出售 · <b>R</b> 修理 · <b>C</b> 选中王城 · <b>空格</b> 开战 · <b>WASD</b> 平移 · <b>滚轮</b> 缩放</div>';
    ovBody.innerHTML = h;
    ov.style.display = 'flex';
    ovBody.querySelectorAll('.mapcard .start').forEach(function (el) {
      el.addEventListener('click', function () { start(el.closest('.mapcard').dataset.map); });
    });
  }

  function start(mapKey) {
    if (!assetsReady) return;
    curMap = mapKey;
    TD.audio.unlock();
    TD.Game.reset(mapKey);
    TD.Weather.reset(TD.MAP_SEED ? (TD.MAP_SEED[mapKey] || 0) : 0);
    TD.HUD.reset();
    TD.HUD.state.started = true;
    started = true; overShown = false; acc = 0;
    TD.UI.resize();
    const p = TD.World.portals[0];
    TD.UI.centerOn(Math.min(TD.WORLD_W / 2, p.x + 460), p.y + 160);
    ov.style.display = 'none';
    TD.HUD.playMusic();
    TD.audio.play('horn');
  }

  function showOver() {
    overShown = true;
    const S = TD.Game.S(), win = S.over === 'win';
    ovTitle.textContent = win ? '胜 利' : '王城陷落';
    ovSub.textContent = win ? '兽 人 军 团 已 被 击 退' : '防 线 在 第 ' + S.wave + ' 波 失 守';
    ovBtn.style.display = 'none';
    const paidRevive = !win && S.tier >= TD.Pay.config.minTier;
    ovBody.innerHTML = '<div class="stat">击杀 <b>' + S.stats.kills + '</b> · 建造 <b>' + S.stats.built + '</b> · 被毁 <b>' + S.stats.lost +
      '</b> · 累计收入 <b>' + S.stats.earned + '</b><br>难度 <b>' + TD.TIERS[S.tier] + '</b> · 威胁 <b>' + S.threat + '</b> · 王城剩余 <b>' + Math.ceil(S.castle.hp) + '</b></div>' +
      '<div class="ovBtns">' + (win ? '' : '<div class="btn big" id="ovRetry">' + (paidRevive ? '扫码买活 ¥1' : '重 开 本 波') + '</div>') +
      '<div class="btn big" id="ovAgain">重新开始本图</div><div class="btn big" id="ovMenu">返 回 选 图</div></div>';
    ov.style.display = 'flex';
    const retry = $('ovRetry');
    if (retry) retry.addEventListener('click', function () {
      if (paidRevive) {
        TD.Pay.openRevive(function () { overShown = false; ov.style.display = 'none'; });
        return;
      }
      if (TD.Game.restartWave()) { overShown = false; ov.style.display = 'none'; }
    });
    $('ovAgain').addEventListener('click', function () { start(curMap); });
    $('ovMenu').addEventListener('click', showMenu);
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const S = TD.Game.S();
    if (started) {
      TD.HUD.panKeys(dt);
      if (!TD.HUD.state.paused) {
        acc += dt * TD.HUD.state.speed;
        let n = 0;
        while (acc >= STEP && n < 12) { TD.Game.update(STEP); acc -= STEP; n++; }
        if (n >= 12) acc = 0;
      }
      if (S.over && !overShown) showOver();
      TD.Weather.update(dt, performance.now() / 1000, S.wave, S.tier);
    }
    TD.UI.render();
    TD.HUD.refresh(dt);
    requestAnimationFrame(frame);
  }

  TD.HUD.init();
  TD.HUD.state.onQuit = showMenu;
  ovBtn.style.display = 'none';
  ovBody.innerHTML = '';
  TD.ART.init();
  showMenu();
  last = performance.now();
  requestAnimationFrame(frame);
  TD.ASSETS.loadCritical().then(function () {
    TD.ART.init();
    assetsReady = true;
    if (!started) showMenu();
    TD.ASSETS.loadRemaining().then(function () {
      TD.ART.init();
    }).catch(function (e) {
      console.warn('Deferred animation assets failed.', e);
    });
    return TD.audio.load();
  }).then(function () {
    return TD.Weather.load();
  }).catch(function (e) {
    console.warn('Background assets failed; fallback art remains active.', e);
  });

  return { start, showMenu };
})();


