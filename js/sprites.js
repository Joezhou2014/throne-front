'use strict';
/* ============ 程序化美术：塔 / 怪物 / 建筑 / 图标 ============ */
TD.SPR = (function () {
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  function circ(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.5; ctx.stroke(); }
  }
  function shadow(ctx, x, y, rx, ry) { ell(ctx, x, y, rx, ry, 'rgba(0,0,0,0.33)'); }
  function glow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  const OUT = '#1a1815';

  /* ---------------- 防御塔 ---------------- */
  function tower(ctx, type, lvl, x, y, s, t, ang) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (type === 'farm') { farm(ctx, lvl, t); ctx.restore(); return; }
    shadow(ctx, 0, 15, 18, 6);
    // 石质基座
    rr(ctx, -18, -7, 36, 20, 3); ctx.fillStyle = '#34322d'; ctx.fill();
    rr(ctx, -18, -9, 36, 19, 3); ctx.fillStyle = lvl === 3 ? '#9a9484' : lvl === 2 ? '#857f72' : '#716c62'; ctx.fill();
    ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; rr(ctx, -18, -9, 36, 21, 3); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-17, 1); ctx.lineTo(17, 1); ctx.moveTo(-17, 8); ctx.lineTo(17, 8);
    ctx.moveTo(-6, -8); ctx.lineTo(-6, 1); ctx.moveTo(6, 1); ctx.lineTo(6, 8); ctx.stroke();
    if (lvl >= 2) { // 蓝色镶边
      ctx.strokeStyle = lvl === 3 ? '#ffd24a' : '#5aa0e0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(16, -8); ctx.stroke();
    }
    if (lvl === 3) { // 金色角饰
      ctx.fillStyle = '#ffd24a';
      [[-17, -9], [14, -9]].forEach(p => { ctx.fillRect(p[0], p[1], 3, 3); });
    }

    if (type === 'guard') {
      rr(ctx, -11, -28, 22, 22, 2); ctx.fillStyle = '#8b867a'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#6f6a60';
      for (let i = 0; i < 3; i++) ctx.fillRect(-12 + i * 8.5, -32, 6, 6);
      ctx.strokeStyle = OUT; ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) ctx.strokeRect(-12 + i * 8.5, -32, 6, 6);
      // 弓手
      circ(ctx, 0, -22, 4, '#d7b98a', OUT, 1.2);
      ctx.save(); ctx.translate(0, -21); ctx.rotate(ang || 0);
      ctx.strokeStyle = '#6b431c'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(3, 0, 8, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = '#e8e2cf'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(3 + Math.cos(-1.15) * 8, Math.sin(-1.15) * 8);
      ctx.lineTo(3 + Math.cos(1.15) * 8, Math.sin(1.15) * 8); ctx.stroke();
      ctx.restore();
    } else if (type === 'cannon') {
      circ(ctx, 0, -14, 12.5, '#565a61', OUT, 1.6);
      circ(ctx, 0, -14, 8, '#3c3f45');
      ctx.save(); ctx.translate(0, -14); ctx.rotate(ang || 0);
      rr(ctx, -3, -4.5, 22, 9, 3); ctx.fillStyle = '#2b2d31'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.4; ctx.stroke();
      rr(ctx, 15, -5.5, 5, 11, 2); ctx.fillStyle = lvl === 3 ? '#ffd24a' : '#6a6e76'; ctx.fill(); ctx.stroke();
      ctx.restore();
      circ(ctx, 0, -14, 3, '#8a8f98', OUT, 1);
    } else if (type === 'arcane') {
      poly(ctx, [-9, -8, 0, -33, 9, -8], '#5a5578', OUT, 1.5);
      poly(ctx, [-9, -8, 0, -33, 0, -8], '#6f6a94');
      const cy = -40 + Math.sin(t * 3) * 2;
      glow(ctx, 0, cy, 15, 'rgba(190,120,255,0.75)');
      poly(ctx, [0, cy - 9, 6, cy, 0, cy + 9, -6, cy], '#d9b3ff', '#7a3fd0', 1.2);
      poly(ctx, [0, cy - 9, 6, cy, 0, cy], 'rgba(255,255,255,0.55)');
    } else if (type === 'frost') {
      poly(ctx, [-12, -8, -7, -26, -2, -8], '#7fd6f2', OUT, 1.3);
      poly(ctx, [2, -8, 8, -30, 13, -8], '#a8ecff', OUT, 1.3);
      poly(ctx, [-5, -8, 0, -38, 5, -8], '#d8f8ff', OUT, 1.3);
      poly(ctx, [0, -38, 5, -8, 0, -8], 'rgba(90,170,220,0.55)');
      glow(ctx, 0, -22, 18, 'rgba(140,230,255,0.35)');
    } else if (type === 'storm') {
      rr(ctx, -6, -30, 12, 22, 2); ctx.fillStyle = '#3a3d48'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = '#c8a23a'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-6, -26 + i * 6); ctx.lineTo(6, -23 + i * 6); ctx.stroke(); }
      const f = 0.6 + 0.4 * Math.sin(t * 14);
      glow(ctx, 0, -35, 16, 'rgba(255,240,130,' + (0.55 + 0.35 * f) + ')');
      circ(ctx, 0, -35, 5.5, '#fff7b8', '#d8a51c', 1.2);
      ctx.strokeStyle = 'rgba(255,250,190,0.9)'; ctx.lineWidth = 1;
      const a = t * 9;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, -35 + Math.sin(a) * 7); ctx.lineTo(Math.cos(a + 1.2) * 12, -35 + Math.sin(a + 1.2) * 12);
      ctx.moveTo(Math.cos(a + 3) * 7, -35 + Math.sin(a + 3) * 7); ctx.lineTo(Math.cos(a + 4.2) * 12, -35 + Math.sin(a + 4.2) * 12); ctx.stroke();
    }
    ctx.restore();
  }

  function farm(ctx, lvl, t) {
    rr(ctx, -18, -18, 36, 36, 3); ctx.fillStyle = '#5a3d1e'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = '#7a5a2c'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-15, -13 + i * 8); ctx.lineTo(15, -13 + i * 8); ctx.stroke(); }
    ctx.fillStyle = lvl === 3 ? '#ffe066' : lvl === 2 ? '#f2cf52' : '#d9b23c';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      const sway = Math.sin(t * 2 + i + j) * 0.8;
      ctx.fillRect(-14 + j * 6.5 + sway, -16 + i * 8, 3, 4);
    }
    // 谷仓
    rr(ctx, -2, -8, 16, 12, 1); ctx.fillStyle = '#8a4a2c'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.stroke();
    poly(ctx, [-4, -8, 6, -17, 16, -8], '#b23c26', OUT, 1.2);
    ctx.fillStyle = '#3a2412'; ctx.fillRect(4, -3, 5, 7);
  }

  /* ---------------- 怪物 ---------------- */
  function creep(ctx, c, t) {
    const d = c.def, r = d.r;
    ctx.save(); ctx.translate(c.x, c.y);
    shadow(ctx, 0, r * 0.6, r * 0.95, r * 0.42);
    const lift = d.flying ? 18 + Math.sin(t * 6 + c.seed) * 2 : 0;
    ctx.translate(0, -lift);
    const fx = c.dx < -0.1 ? -1 : 1;
    ctx.scale(fx, 1);
    const bob = d.flying ? 0 : Math.sin(t * 11 + c.seed) * 1.3;
    ctx.translate(0, bob);

    if (d.flying) { // 翅膀
      const flap = Math.sin(t * 18 + c.seed) * 7;
      poly(ctx, [-2, -2, -r - 9, -8 + flap, -r - 4, 5 + flap], '#5c3f72', OUT, 1.2);
      poly(ctx, [2, -2, r + 9, -8 + flap, r + 4, 5 + flap], '#5c3f72', OUT, 1.2);
      ell(ctx, 0, 0, r * 0.75, r * 0.6, d.color, OUT, 1.4);
      circ(ctx, r * 0.55, -r * 0.35, r * 0.42, '#a67cc0', OUT, 1.2);
      circ(ctx, r * 0.75, -r * 0.45, 1.3, '#ff4a2a');
      ctx.restore(); return;
    }
    if (d.boss) { // 末日守卫：恶魔双翼 + 烈焰
      glow(ctx, 0, 0, r * 2.2, 'rgba(255,110,40,0.35)');
      poly(ctx, [-4, -8, -r - 16, -22, -r - 6, 6], '#5a1a12', OUT, 1.4);
      poly(ctx, [4, -8, r + 16, -22, r + 6, 6], '#5a1a12', OUT, 1.4);
    }
    ell(ctx, 0, 0, r * 0.95, r * 0.8, d.color, OUT, 1.6);       // 躯干
    ell(ctx, -r * 0.1, r * 0.15, r * 0.6, r * 0.45, 'rgba(0,0,0,0.18)');
    // 头部
    const hx = r * 0.35, hy = -r * 0.75;
    const skin = { grunt: '#8fc060', shaman: '#8fc060', ogre: '#e0c08a', raider: '#8fc060', knight: '#3a3a55', doom: '#d0482c' }[c.type];
    circ(ctx, hx, hy, r * 0.48, skin, OUT, 1.3);
    if (c.type === 'raider') { // 座狼
      ell(ctx, -r * 0.3, r * 0.35, r * 1.25, r * 0.55, '#6f6a66', OUT, 1.3);
      circ(ctx, r * 0.95, r * 0.1, r * 0.42, '#8a8480', OUT, 1.2);
      poly(ctx, [r * 0.9, -r * 0.25, r * 1.05, -r * 0.7, r * 1.25, -r * 0.2], '#6f6a66', OUT, 1);
    }
    if (c.type === 'grunt' || c.type === 'shaman') { // 獠牙
      ctx.fillStyle = '#f4eccd'; ctx.fillRect(hx + r * 0.25, hy + r * 0.12, 2, 3);
    }
    if (c.type === 'grunt') { // 战斧
      ctx.strokeStyle = '#5a3a1c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.4); ctx.lineTo(r * 1.5, -r * 0.6); ctx.stroke();
      poly(ctx, [r * 1.3, -r * 0.9, r * 1.9, -r * 0.8, r * 1.6, -r * 0.2], '#c9ced6', OUT, 1);
    }
    if (c.type === 'shaman') { // 法杖 + 光球
      ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r * 0.8, r * 0.5); ctx.lineTo(r * 1.3, -r * 1.4); ctx.stroke();
      glow(ctx, r * 1.3, -r * 1.5, 9, 'rgba(120,220,255,0.9)');
      circ(ctx, r * 1.3, -r * 1.5, 2.5, '#e8fbff');
    }
    if (c.type === 'ogre') { // 巨棒
      ctx.strokeStyle = '#4a3018'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(r * 0.7, r * 0.5); ctx.lineTo(r * 1.6, -r * 0.7); ctx.stroke();
      circ(ctx, r * 1.65, -r * 0.8, 5, '#6b4a26', OUT, 1.2);
    }
    if (c.type === 'knight') { // 角盔 + 符文剑
      poly(ctx, [hx - r * 0.3, hy - r * 0.3, hx - r * 0.55, hy - r * 0.95, hx - r * 0.05, hy - r * 0.45], '#2a2a3c', OUT, 1);
      poly(ctx, [hx + r * 0.3, hy - r * 0.3, hx + r * 0.55, hy - r * 0.95, hx + r * 0.05, hy - r * 0.45], '#2a2a3c', OUT, 1);
      circ(ctx, hx + r * 0.18, hy - r * 0.05, 1.4, '#6fd6ff');
      ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(r * 0.8, r * 0.3); ctx.lineTo(r * 1.7, -r * 0.9); ctx.stroke();
    }
    if (d.boss) { // 巨角 + 烈焰剑
      poly(ctx, [hx - r * 0.3, hy - r * 0.25, hx - r * 0.75, hy - r * 0.95, hx - r * 0.05, hy - r * 0.45], '#2a1510', OUT, 1.2);
      poly(ctx, [hx + r * 0.3, hy - r * 0.25, hx + r * 0.75, hy - r * 0.95, hx + r * 0.05, hy - r * 0.45], '#2a1510', OUT, 1.2);
      ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(r * 0.8, r * 0.5); ctx.lineTo(r * 1.8, -r * 1.1); ctx.stroke();
    }
    if (c.slowT > 0) ell(ctx, 0, -r * 0.2, r * 1.25, r * 1.25, 'rgba(120,220,255,0.32)', 'rgba(190,240,255,0.8)', 1);
    if (c.flash > 0) ell(ctx, 0, -r * 0.2, r * 1.1, r * 1.1, 'rgba(255,255,255,' + Math.min(0.7, c.flash * 4) + ')');
    ctx.restore();
  }

  function bar(ctx, x, y, w, h, ratio, col) {
    ctx.fillStyle = '#000'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#3a1512'; ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = col || (ratio > 0.5 ? '#5fd13a' : ratio > 0.25 ? '#e8c02a' : '#e23a22');
    ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), h);
  }

  /* ---------------- 王城 / 传送门 / 装饰 ---------------- */
  function townHall(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    shadow(ctx, 0, 50, 62, 14);
    rr(ctx, -58, -40, 116, 92, 4); ctx.fillStyle = '#5c5850'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7a756b'; rr(ctx, -50, -34, 100, 78, 3); ctx.fill();
    // 城墙垛口
    ctx.fillStyle = '#5c5850';
    for (let i = 0; i < 9; i++) { ctx.fillRect(-58 + i * 13.4, -48, 8, 10); }
    // 主楼
    rr(ctx, -26, -30, 52, 62, 3); ctx.fillStyle = '#8f8a7e'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.6; ctx.stroke();
    poly(ctx, [-32, -30, 0, -62, 32, -30], '#2f6fc0', OUT, 1.8);
    poly(ctx, [-32, -30, 0, -62, 0, -30], '#4a8fdc');
    // 四角塔楼
    [[-50, -34], [50, -34], [-50, 34], [50, 34]].forEach(p => {
      circ(ctx, p[0], p[1], 11, '#9a9588', OUT, 1.6);
      poly(ctx, [p[0] - 12, p[1] - 3, p[0], p[1] - 24, p[0] + 12, p[1] - 3], '#2f6fc0', OUT, 1.4);
    });
    // 大门
    rr(ctx, -10, 12, 20, 20, 6); ctx.fillStyle = '#4a3018'; ctx.fill(); ctx.strokeStyle = OUT; ctx.stroke();
    // 旗帜
    ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, -84); ctx.stroke();
    const wv = Math.sin(t * 4) * 3;
    poly(ctx, [0, -84, 22, -79 + wv, 0, -73], '#2f6fc0', OUT, 1.2);
    ctx.restore();
  }

  function portal(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y);
    glow(ctx, 0, 0, 60, 'rgba(90,255,120,0.35)');
    ell(ctx, 0, 0, 20, 34, '#0c1f10', '#3c8f48', 3);
    for (let i = 0; i < 4; i++) {
      const a = t * 2.2 + i * 1.57;
      ctx.strokeStyle = 'rgba(130,255,150,' + (0.35 + 0.15 * Math.sin(a * 2)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 16 - i * 3.5, 30 - i * 6, 0, a, a + 2.4); ctx.stroke();
    }
    ctx.restore();
  }

  function tree(ctx, x, y, s, seed) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    shadow(ctx, 2, 12, 13, 5);
    ctx.fillStyle = '#4a3218'; ctx.fillRect(-3, 2, 6, 10);
    const g = ['#1f5a24', '#2a6e2c', '#37823a'];
    for (let i = 0; i < 3; i++) circ(ctx, (i - 1) * 6, -4 - ((seed + i) % 3) * 3, 9 - i, g[i], 'rgba(10,30,12,0.9)', 1.2);
    ctx.restore();
  }

  function rock(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    shadow(ctx, 1, 9, 13, 5);
    poly(ctx, [-13, 8, -9, -7, 2, -11, 13, -3, 12, 8], '#77736b', OUT, 1.4);
    poly(ctx, [-9, -7, 2, -11, 4, 0, -6, 2], '#99958c');
    ctx.restore();
  }

  /* ---------------- 指令卡图标 ---------------- */
  function icon(ctx, key, size) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2, k = size / 60;
    ctx.save();
    if (TD.TOWERS[key]) { tower(ctx, key, 1, c, c + 10 * k, 1.15 * k, 0, 0); ctx.restore(); return; }
    if (key === 'upgrade') {
      poly(ctx, [c, 8 * k, c + 18 * k, 30 * k, c + 8 * k, 30 * k, c + 8 * k, 50 * k, c - 8 * k, 50 * k, c - 8 * k, 30 * k, c - 18 * k, 30 * k], '#ffd24a', OUT, 2);
      poly(ctx, [c, 8 * k, c + 18 * k, 30 * k, c + 8 * k, 30 * k, c + 8 * k, 50 * k, c, 50 * k], 'rgba(255,255,255,0.35)');
    } else if (key === 'sell') {
      circ(ctx, c - 7 * k, c + 5 * k, 15 * k, '#e0a41c', OUT, 2); circ(ctx, c - 7 * k, c + 5 * k, 9 * k, null, '#8a5f0c', 1.5);
      circ(ctx, c + 9 * k, c - 7 * k, 15 * k, '#ffd45e', OUT, 2); circ(ctx, c + 9 * k, c - 7 * k, 9 * k, null, '#a87a14', 1.5);
    } else if (key === 'wave') {
      ctx.fillStyle = '#7a2a1a'; ctx.fillRect(14 * k, 12 * k, 4 * k, 40 * k);
      poly(ctx, [18 * k, 14 * k, 48 * k, 22 * k, 18 * k, 32 * k], '#d83a22', OUT, 2);
      poly(ctx, [18 * k, 14 * k, 34 * k, 18 * k, 18 * k, 24 * k], '#ff7a4a');
    } else if (key === 'repair') {
      ctx.strokeStyle = '#6b431c'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(15 * k, 47 * k); ctx.lineTo(37 * k, 23 * k); ctx.stroke();
      poly(ctx, [29 * k, 11 * k, 50 * k, 21 * k, 44 * k, 32 * k, 23 * k, 20 * k], '#b9c0c8', OUT, 2);
    } else if (key === 'armor') {
      poly(ctx, [c, 7 * k, 48 * k, 14 * k, 46 * k, 34 * k, c, 54 * k, 14 * k, 34 * k, 12 * k, 14 * k], '#8a96a6', OUT, 2);
      poly(ctx, [c, 7 * k, 48 * k, 14 * k, 46 * k, 34 * k, c, 54 * k], 'rgba(255,255,255,0.25)');
      poly(ctx, [c, 17 * k, 37 * k, 21 * k, 36 * k, 32 * k, c, 45 * k, 24 * k, 32 * k, 23 * k, 21 * k], '#2f6fc0', OUT, 1.5);
    } else if (key === 'guard2') {
      tower(ctx, 'guard', 3, c, c + 12 * k, 1.1 * k, 0, -1.5708);
    }
    ctx.restore();
  }

  return { tower, creep, bar, townHall, portal, tree, rock, icon, rr, ell, circ, poly, glow };
})();
