'use strict';
/* ============ 支持作者 / 高难度买活付款界面 ============ */
TD.Pay = (function () {
  const config = {
    amount: 1,
    amountLabel: '¥1.00',
    goldPerRevive: 288,
    bonusThreshold: 10,
    bonusGold: 1000,
    minTier: 2,
    email: 'davidchow2014@163.com',
    qrAsset: 'assets/payment-qr.png',
    payDelayMs: 8000,
    countdownMs: 30000
  };

  let modal = null, reviveCallback = null;
  let tickTimer = null, payReady = false, payReadyAt = 0, countdownEndsAt = 0;

  function supportCard() {
    return '<section class="supportCard"><div class="supportText">'
      + '<div class="supportKicker">SUPPORT THE AUTHOR</div>'
      + '<h3>支持作者，欢迎交流</h3>'
      + '<p>如果这条防线让你多守了一夜，欢迎请作者喝一杯热茶，也欢迎来聊战术与想法。</p>'
      + '<div class="supportMeta"><span>金额</span><b>' + config.amountLabel + '</b><span>买活赠金</span><b>+' + config.goldPerRevive + '</b></div>'
      + '<a href="mailto:' + config.email + '">' + config.email + '</a>'
      + '</div><div class="supportQR"><img src="' + config.qrAsset + '" alt="收款二维码"></div></section>';
  }

  function nextReward() {
    const S = TD.Game.S(), next = (S.reviveCount || 0) + 1;
    return config.goldPerRevive + (next > config.bonusThreshold ? config.bonusGold : 0);
  }

  function modalHtml() {
    const S = TD.Game.S(), count = S.reviveCount || 0;
    return '<div class="payBox frame">'
      + '<div class="payCrown">♛</div>'
      + '<h3>买活 · 回到本波</h3>'
      + '<div class="payCountdownWrap" title="买活倒计时"><span class="payCountdownLabel">倒计时</span><b class="payCountdown" id="payCountdown">30s</b></div>'
      + '<p class="payLead">扫码支付 ' + config.amountLabel + '，领取 +' + nextReward() + ' 黄金，防线从本波开战前继续。</p>'
      + '<div class="payQR"><img src="' + config.qrAsset + '" alt="收款二维码"></div>'
      + '<div class="payAmount">' + config.amountLabel + '</div>'
      + '<ul class="payRules">'
      + '<li>每次买活固定赠送 <b>' + config.goldPerRevive + ' 黄金</b></li>'
      + '<li>第 <b>' + (config.bonusThreshold + 1) + ' 次开始</b>，每次额外赠送 <b>' + config.bonusGold + ' 黄金</b></li>'
      + '<li>当前已买活 <b>' + count + ' 次</b></li>'
      + '</ul>'
      + '<div class="payActions">'
      + '<div class="btn big payDone waiting" id="payDone" role="button" aria-disabled="true">支付完成</div>'
      + '<div class="btn big ghost payExit" id="payExit" role="button">退 出</div>'
      + '</div>'
      + '<p class="payNote">请使用支付宝扫码支付；倒计时结束后将关闭买活窗口。</p>'
      + '<a class="payMail" href="mailto:' + config.email + '">反馈邮箱：' + config.email + '</a>'
      + '</div>';
  }

  function setDoneState(ready) {
    const done = document.getElementById('payDone');
    if (!done) return;
    payReady = ready;
    done.classList.toggle('waiting', !ready);
    done.classList.toggle('ready', ready);
    done.setAttribute('aria-disabled', ready ? 'false' : 'true');
  }

  function tickPayModal() {
    const now = Date.now();
    const countdown = document.getElementById('payCountdown');
    if (countdown) {
      const remain = Math.max(0, countdownEndsAt - now);
      countdown.textContent = Math.ceil(remain / 1000) + 's';
      countdown.classList.toggle('danger', remain <= 10000);
    }
    if (!payReady && now >= payReadyAt) setDoneState(true);
    if (now >= countdownEndsAt) {
      close();
      return;
    }
  }

  function bindModal() {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
      else if (e.target.id === 'payExit') close();
      else if (e.target.id === 'payDone') confirmPaid();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.style.display === 'flex') close();
    });
  }

  function ensureModal() {
    if (modal) return;
    modal = document.createElement('div');
    modal.id = 'payModal';
    modal.className = 'payModal';
    modal.style.display = 'none';
    document.body.appendChild(modal);
    bindModal();
  }

  function openRevive(callback) {
    if (TD.Game.S().tier < config.minTier) return false;
    ensureModal();
    reviveCallback = callback || null;
    modal.innerHTML = modalHtml();
    modal.style.display = 'flex';
    payReady = false;
    payReadyAt = Date.now() + config.payDelayMs;
    countdownEndsAt = Date.now() + config.countdownMs;
    setDoneState(false);
    clearInterval(tickTimer);
    tickTimer = setInterval(tickPayModal, 100);
    tickPayModal();
    return true;
  }

  function clearTimer() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function close() {
    clearTimer();
    payReady = false;
    if (modal) modal.style.display = 'none';
    reviveCallback = null;
  }

  function confirmPaid() {
    if (!payReady) return null;
    const result = TD.Game.paidRestartWave();
    if (!result) return null;
    const callback = reviveCallback;
    close();
    if (callback) callback(result);
    return result;
  }

  function init() { ensureModal(); }
  init();
  return { config: config, supportCard: supportCard, openRevive: openRevive, close: close, confirmPaid: confirmPaid };
})();
