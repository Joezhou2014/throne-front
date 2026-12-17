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
    payUrl: 'https://qr.alipay.com/45t17024gmzpya3jk8rji6e',
    qrAsset: 'assets/payment-qr.png',
    mockMode: new URLSearchParams(window.location.search).get('mockpay') === '1'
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
    const mock = config.mockMode;
    const payActionHtml = mock
      ? '<div class="payLink mockPayLink">Mock 模式不发起真实付款</div>'
      : '<a class="payLink" id="payOpen" href="' + config.payUrl + '" target="_blank" rel="noopener">打开支付宝付款页</a>';
    return '<div class="payBox frame">'
      + (mock ? '<div class="mockBadge">MOCK 联调模式</div>' : '')
      + '<div class="payCrown">♛</div>'
      + '<h3>买活 · 回到本波</h3>'
      + '<p class="payLead">支付 ' + config.amountLabel + '，领取 +' + nextReward() + ' 黄金，防线从本波开战前继续。</p>'
      + '<div class="payQR"><img src="' + config.qrAsset + '" alt="收款二维码"></div>'
      + '<div class="payAmount">' + config.amountLabel + '</div>'
      + payActionHtml
      + '<ul class="payRules">'
      + '<li>每次买活固定赠送 <b>' + config.goldPerRevive + ' 黄金</b></li>'
      + '<li>第 <b>' + (config.bonusThreshold + 1) + ' 次开始</b>，每次额外赠送 <b>' + config.bonusGold + ' 黄金</b></li>'
      + '<li>当前已买活 <b>' + count + ' 次</b></li>'
      + '</ul>'
      + '<div class="payVerifyBox">'
      + '<label>支付宝交易号<input id="payOrder" type="text" placeholder="支付后可在支付宝账单中复制"></label>'
      + '<label>联系邮箱<input id="payContact" type="email" placeholder="用于接收买活码"></label>'
      + '<div class="btn big ghost" id="paySubmit">' + (mock ? '模拟支付成功' : '提交人工核验') + '</div>'
      + (mock ? '<p class="payMockHint" id="payMockHint">点击后自动生成测试交易号与买活码，用于联调，不发起真实付款。</p>' : '')
      + '</div>'
      + '<div class="payCodeBox">'
      + '<label>买活码<input id="payCode" type="text" placeholder="' + (mock ? '点击“模拟支付成功”后自动生成' : '作者核验后发送给你') + '"></label>'
      + '<div class="btn big" id="payUseCode">使用买活码复活</div>'
      + '</div>'
      + '<p class="payNote">' + (mock
        ? 'Mock 联调模式仅验证买活流程：自动生成测试数据，不核验真实支付，也不会发送邮件。'
        : '静态网页无法自动查询支付宝订单。请先付款，再提交交易号；作者人工核验后会回复买活码。') + '</p>'
      + '<a class="payMail" href="mailto:' + config.email + '">反馈邮箱：' + config.email + '</a>'
      + '</div>';
  }

  function bindModal() {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal) close();
      else if (e.target.id === 'payClose') close();
      else if (e.target.id === 'paySubmit') submitVerification();
      else if (e.target.id === 'payUseCode') useReviveCode();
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

  function submitVerification() {
    if (config.mockMode) {
      const stamp = Date.now().toString(36).toUpperCase();
      const nonce = Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
      const order = 'MOCK-ORDER-' + stamp + '-' + nonce;
      const code = 'MOCK-CODE-' + stamp + '-' + nonce;
      const contact = 'mock@throne-front.local';
      document.getElementById('payOrder').value = order;
      document.getElementById('payContact').value = contact;
      document.getElementById('payCode').value = code;
      document.getElementById('payMockHint').textContent = 'Mock 支付成功：测试数据已生成，可直接使用买活码复活。';
      return true;
    }
    const order = document.getElementById('payOrder').value.trim();
    const contact = document.getElementById('payContact').value.trim();
    if (!order || !contact) { alert('请填写支付宝交易号和联系邮箱'); return false; }
    const subject = encodeURIComponent('王座前线买活核验');
    const body = encodeURIComponent('支付宝交易号：' + order + '\n联系邮箱：' + contact + '\n买活码：待作者核验后回复');
    window.location.href = 'mailto:' + config.email + '?subject=' + subject + '&body=' + body;
    return true;
  }

  function useReviveCode() {
    const code = document.getElementById('payCode').value.trim();
    if (code.length < 4) { alert('请输入作者回复的买活码'); return null; }
    const result = TD.Game.paidRestartWave();
    if (!result) return null;
    const callback = reviveCallback;
    close();
    if (callback) callback(result);
    return result;
  }

  function init() { ensureModal(); }
  init();
  return { config: config, supportCard: supportCard, openRevive: openRevive, close: close, submitVerification: submitVerification, useReviveCode: useReviveCode };
})();
