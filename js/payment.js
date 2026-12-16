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
    qrAsset: 'assets/payment-qr.png'
  };
  let modal = null, reviveCallback = null;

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
      + '<p class="payLead">支付 ' + config.amountLabel + '，领取 +' + nextReward() + ' 黄金，防线从本波开战前继续。</p>'
      + '<div class="payQR"><img src="' + config.qrAsset + '" alt="收款二维码"></div>'
      + '<div class="payAmount">' + config.amountLabel + '</div>'
      + '<ul class="payRules">'
      + '<li>每次买活固定赠送 <b>' + config.goldPerRevive + ' 黄金</b></li>'
      + '<li>第 <b>' + (config.bonusThreshold + 1) + ' 次开始</b>，每次额外赠送 <b>' + config.bonusGold + ' 黄金</b></li>'
      + '<li>当前已买活 <b>' + count + ' 次</b></li>'
      + '</ul>'
      + '<div class="payBtns">'
      + '<div class="btn big" id="payConfirm">已完成支付，领取买活</div>'
      + '<div class="btn big ghost" id="payClose">暂不买活</div>'
      + '</div>'
      + '<p class="payNote">静态网页无法自动验证支付，请在支付宝完成支付后再点击领取。</p>'
      + '<a class="payMail" href="mailto:' + config.email + '">反馈邮箱：' + config.email + '</a>'
      + '</div>';
  }

  function bindModal() {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
      else if (e.target.id === 'payClose') close();
      else if (e.target.id === 'payConfirm') confirmPaidRevive();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.style.display === 'flex') close();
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
    return true;
  }

  function close() {
    if (modal) modal.style.display = 'none';
    reviveCallback = null;
  }

  function confirmPaidRevive() {
    const result = TD.Game.paidRestartWave();
    if (!result) return null;
    const callback = reviveCallback;
    close();
    if (callback) callback(result);
    return result;
  }

  function init() { ensureModal(); }
  init();
  return { config: config, supportCard: supportCard, openRevive: openRevive, close: close, confirmPaidRevive: confirmPaidRevive };
})();
