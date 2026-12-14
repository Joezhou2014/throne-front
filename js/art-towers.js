'use strict';
/* ============ 伪 3D 预渲染美术 · 防御塔（3/4 视角石塔） ============ */
TD.ART_BUILD = function (A) {
  const ball = A.ball, tube = A.tube, plate = A.plate, dome = A.dome, glow = A.glow, dot = A.dot, tone = A.tone, OUT = A.OUT;
  const STONE = '#8d877a', STONE_D = '#6f6a5f', ROOF = '#2f5fa8', GOLD = '#d9a93a', WOOD = '#7a5632', IRON = '#4a4d55';
  const TYPES = ['guard', 'cannon', 'arcane', 'frost', 'storm', 'dalaran', 'boulder', 'flame', 'energy', 'death', 'farm'];

  /* 锥台石柱：底宽 wb、顶宽 wt，底 y=yb，顶 y=yt（底边与顶边都带弧度） */
  function cyl(g, x, yb, yt, wb, wt, c, o) {
    o = o || {};
    const grd = g.createLinearGradient(x - wb, 0, x + wb, 0);
    grd.addColorStop(0, tone(c, 0.32)); grd.addColorStop(0.45, c); grd.addColorStop(1, tone(c, -0.52));
    const path = function () {
      g.beginPath();
      g.moveTo(x - wb, yb); g.quadraticCurveTo(x, yb + wb * 0.55, x + wb, yb);
      g.lineTo(x + wt, yt); g.quadraticCurveTo(x, yt + wt * 0.5, x - wt, yt);
      g.closePath();
    };
    path(); g.fillStyle = grd; g.fill();
    if (o.bricks !== false) {
      g.save(); g.clip();
      g.strokeStyle = 'rgba(0,0,0,0.24)'; g.lineWidth = 0.7;
      for (let y = yt + 5, i = 0; y < yb + wb * 0.5; y += 6, i++) {
        g.beginPath(); g.moveTo(x - wb, y); g.quadraticCurveTo(x, y + wb * 0.4, x + wb, y); g.stroke();
        for (let k = -2; k <= 2; k++) {
          const bx = x + k * wb * 0.45 + (i % 2 ? wb * 0.22 : 0);
          g.beginPath(); g.moveTo(bx, y); g.lineTo(bx, y + 6); g.stroke();
        }
      }
      g.restore();
    }
    path(); g.strokeStyle = OUT; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke();
  }
  function topFace(g, x, y, r, c) {
    g.fillStyle = tone(c, 0.22); g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, 6.2832); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 1; g.stroke();
  }
  function merlons(g, x, y, r, n, w, h, c) { // 沿前缘排一圈垛口
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i / (n - 1)), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.42;
      plate(g, [px - w / 2, py - h, px + w / 2, py - h, px + w / 2, py, px - w / 2, py], c, { hi: 0.3, lo: -0.35 });
    }
  }
  function cone(g, x, yb, r, h, c) {
    const grd = g.createLinearGradient(x - r, 0, x + r, 0);
    grd.addColorStop(0, tone(c, 0.38)); grd.addColorStop(0.5, c); grd.addColorStop(1, tone(c, -0.52));
    g.beginPath(); g.moveTo(x - r, yb); g.quadraticCurveTo(x, yb + r * 0.5, x + r, yb); g.lineTo(x, yb - h); g.closePath();
    g.fillStyle = grd; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 0.7;
    for (let i = 1; i < 3; i++) {
      const k = i / 3, rr = r * (1 - k);
      g.beginPath(); g.moveTo(x - rr, yb - h * k); g.quadraticCurveTo(x, yb - h * k + rr * 0.5, x + rr, yb - h * k); g.stroke();
    }
  }
  function slit(g, x, y, w, h, c) { plate(g, [x - w / 2, y, x + w / 2, y, x + w / 2, y - h + w / 2, x, y - h, x - w / 2, y - h + w / 2], c, { hi: -0.3, lo: -0.8 }); }
  function banner(g, x, y, w, h, c) {
    plate(g, [x, y, x + w, y, x + w, y + h * 0.75, x + w / 2, y + h, x, y + h * 0.75], c);
    plate(g, [x, y, x + w, y, x + w, y + 1.6, x, y + 1.6], GOLD, { line: false });
  }
  function trim(g, x, y, r, c) { // 塔身箍带
    g.strokeStyle = OUT; g.lineWidth = 3.2; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI); g.stroke();
    g.strokeStyle = c; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, Math.PI); g.stroke();
  }

  const PAINT = {
    guard: function (g, L) {
      cyl(g, 0, 2, -30, 16, 13, STONE);
      cyl(g, 0, -28, -34, 17, 17, STONE_D, { bricks: false });
      topFace(g, 0, -34, 17, STONE);
      merlons(g, 0, -34, 17, 7, 5.5, 6, STONE);
      slit(g, 0, -12, 4, 9, '#16130f');
      if (L >= 2) { banner(g, -15, -25, 7, 15, L === 3 ? GOLD : ROOF); banner(g, 8, -25, 7, 15, L === 3 ? GOLD : ROOF); }
      if (L >= 2) trim(g, 0, -4, 16, L === 3 ? GOLD : ROOF);
      const rh = L === 3 ? 25 : 19;
      cone(g, 0, -38, 12, rh, ROOF);
      tube(g, 0, -38 - rh, 0, -46 - rh, 1.2, '#d8d2c0');
      plate(g, [0, -46 - rh, 9, -43 - rh, 0, -40 - rh], L === 3 ? GOLD : ROOF);
      ball(g, 0, -38 - rh, 2.2, 2.2, GOLD);
    },
    cannon: function (g, L) {
      cyl(g, 0, 2, -15, 19, 17, STONE);
      cyl(g, 0, -13, -19, 19.5, 19.5, IRON, { bricks: false });
      topFace(g, 0, -19, 18.5, STONE_D);
      merlons(g, 0, -19, 18.5, 7, 6, 5, STONE_D);
      dome(g, 0, -21, 13, 12, IRON);
      if (L >= 2) trim(g, 0, -3, 19, L === 3 ? GOLD : '#8a8f98');
      if (L === 3) { tube(g, -12, -22, -15, -32, 1.6, GOLD); tube(g, 12, -22, 15, -32, 1.6, GOLD); }
      ball(g, 0, -25, 6, 5, tone(IRON, -0.25));
    },
    arcane: function (g, L) {
      cyl(g, 0, 2, -34, 13, 9, '#7a7490');
      cyl(g, 0, -32, -38, 13, 13, '#5f5a78', { bricks: false });
      topFace(g, 0, -38, 13, '#8a84a4');
      merlons(g, 0, -38, 13, 5, 5, 5, '#8a84a4');
      slit(g, -4, -10, 3, 8, '#d9a8ff'); slit(g, 4, -10, 3, 8, '#d9a8ff');
      if (L >= 2) trim(g, 0, -3, 13, L === 3 ? GOLD : '#9a6ae0');
      const rh = L === 3 ? 26 : 20;
      cone(g, 0, -41, 10.5, rh, '#5a3f9a');
      if (L >= 2) { tube(g, -9, -42, -12, -52, 1.4, GOLD); tube(g, 9, -42, 12, -52, 1.4, GOLD); }
      ball(g, 0, -41 - rh, 2.4, 2.4, GOLD);
    },
    frost: function (g, L) {
      cyl(g, 0, 2, -24, 16, 13, '#8a97a6');
      cyl(g, 0, -22, -27, 15.5, 15.5, '#6f7f92', { bricks: false });
      topFace(g, 0, -27, 15, '#a9b8c8');
      merlons(g, 0, -27, 15, 6, 5, 4.5, '#a9b8c8');
      if (L >= 2) trim(g, 0, -3, 16, L === 3 ? GOLD : '#8fe0f6');
      const k = L === 3 ? 1.18 : L === 2 ? 1.08 : 1;
      plate(g, [-12, -27, -8, -27 - 18 * k, -2, -27], '#7fd0ee');
      plate(g, [2, -27, 8, -27 - 22 * k, 13, -27], '#aee9fb');
      plate(g, [-6, -27, 0, -27 - 33 * k, 6, -27], '#e2faff');
      plate(g, [0, -27 - 33 * k, 6, -27, 0, -27], 'rgba(110,190,230,0.6)', { line: false });
      plate(g, [-12, -27, -8, -27 - 18 * k, -7, -27], 'rgba(255,255,255,0.45)', { line: false });
    },
    storm: function (g, L) {
      cyl(g, 0, 2, -26, 14, 10, '#5a5d68');
      for (let i = 0; i < 3; i++) trim(g, 0, -8 - i * 6, 12.5 - i * 1.1, '#c8873a');
      cyl(g, 0, -24, -30, 12.5, 12.5, IRON, { bricks: false });
      topFace(g, 0, -30, 12, '#6a6e78');
      tube(g, -7, -30, -11, -45, 1.8, '#c8ccd4'); tube(g, 7, -30, 11, -45, 1.8, '#c8ccd4');
      if (L >= 2) ball(g, -11, -46, 2.2, 2.2, GOLD); if (L >= 2) ball(g, 11, -46, 2.2, 2.2, GOLD);
      if (L === 3) trim(g, 0, -2, 14, GOLD);
      ball(g, 0, -33, 5, 4, tone(IRON, -0.3));
    },
    farm: function (g, L) {
      plate(g, [-19, -6, 19, -6, 19, 13, -19, 13], '#6b4a22', { hi: 0.18, lo: -0.3 });
      for (let i = 0; i < 4; i++) {
        tube(g, -16, -3 + i * 4.5, 16, -3 + i * 4.5, 1.6, '#8a6534', { cap: 'butt', line: false });
        for (let j = 0; j < 7; j++) plate(g, [-15 + j * 5, -4.5 + i * 4.5, -13 + j * 5, -8.5 + i * 4.5, -11 + j * 5, -4.5 + i * 4.5], L === 3 ? '#ffe066' : '#e8c84a', { lw: 0.6 });
      }
      plate(g, [-17, 10, -17, -8, -3, -8, -3, 10], '#9a4a2c');                               // 谷仓正面
      plate(g, [-17, -8, -10, -17, 3, -8], '#b8452c'); plate(g, [-10, -17, 3, -8, -3, -8], '#8a3220', { line: false });
      plate(g, [-12, 10, -12, 1, -8, 1, -8, 10], '#3a2412', { hi: -0.2 });
      cyl(g, 10, 6, -24, 6.5, 4.5, '#c9c0a8', { bricks: false });                             // 风车塔
      cone(g, 10, -24, 7, 10, '#8a3a2c');
      if (L >= 2) { ball(g, -2, 4, 5, 6, '#b9b3a0'); dome(g, -2, 1, 5, 6, '#8d949e'); }      // 粮仓
      if (L === 3) { tube(g, 10, -34, 10, -40, 1.2, GOLD); ball(g, 10, -41, 1.8, 1.8, GOLD); }
    }
  };

  PAINT.dalaran = function (g, L) { PAINT.guard(g, L); trim(g, 0, -12, 15, L >= 4 ? "#8f5fe8" : "#6a6d78"); };
  PAINT.boulder = function (g, L) { PAINT.cannon(g, L); ball(g, 0, -30, 10, 8, "#8a8f98"); };
  PAINT.flame = function (g, L) { PAINT.arcane(g, L); glow(g, 0, -45, 26, "rgba(255,120,50,0.8)"); };
  PAINT.energy = function (g, L) { PAINT.arcane(g, L); glow(g, 0, -50, 28, "rgba(80,240,255,0.8)"); };
  PAINT.death = function (g, L) { PAINT.frost(g, L); glow(g, 0, -45, 26, "rgba(170,80,220,0.85)"); };

  function guardImage(g, L) {
    const img = TD.ASSETS && TD.ASSETS.get('guardTower');
    if (!img) {
      PAINT.guard(g, L);
      return;
    }
    g.drawImage(img, -32, -90, 64, 96);
  }
  function iconImage(g, key, w, h) {
    const img = TD.ASSETS && TD.ASSETS.getIcon(key);
    if (!img) return false;
    g.drawImage(img, -w / 2, -h, w, h);
    return true;
  }
  function buildingImage(g, key, w, h) {
    const img = TD.ASSETS && TD.ASSETS.getBuilding(key);
    if (!img) return false;
    g.drawImage(img, -w / 2, -h + 6, w, h);
    return true;
  }

  for (const type of TYPES) for (let L = 1; L <= 5; L++) {
    (function (type, L) {
      A.regStatic('t:' + type + ':' + L, 64, 102, 32, 96, function (g) {
        if (type === 'guard' && TD.ASSETS.get('guardTower')) guardImage(g, L);
        else if (buildingImage(g, type, 64, 96)) return;
        else PAINT[type](g, L);
      });
    })(type, L);
  }
  A.regStatic('barrel', 26, 14, 7, 7, function (g) {
    tube(g, -4, 0, 14, 0, 7, '#3a3d44');
    plate(g, [13, -5, 18, -5, 18, 5, 13, 5], '#6a6e78');
  });

  /* ---------- 运行时：防御塔（含动态部件） ---------- */
  function towerAt(ctx, type, lvl, x, y, s, t, ang) {
    const k = s * (1 + 0.07 * (lvl - 1));
    const yo = 6 * k;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(x + 3 * k, y + 5 * k, 22 * k, 9 * k, 0, 0, 6.2832); ctx.fill();
    A.draw(ctx, 't:' + type + ':' + lvl, 0, x, y, false, null, k);
    if (type === 'cannon') {
      ctx.save(); ctx.translate(x, y + yo - 25 * k); ctx.rotate(ang || 0); ctx.scale(k, k);
      ctx.drawImage(A.sprites.barrel.frames[0], -7, -7, 26, 14);
      ctx.restore();
    } else if (type === 'arcane') {
      const cy = y + yo - (60 + Math.sin(t * 3) * 2.5) * k;
      glow(ctx, x, cy, 16 * k, 'rgba(190,120,255,0.8)');
      ctx.fillStyle = '#d9b3ff'; ctx.strokeStyle = '#5a2fb0'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, cy - 8 * k); ctx.lineTo(x + 5 * k, cy); ctx.lineTo(x, cy + 8 * k); ctx.lineTo(x - 5 * k, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(x, cy - 8 * k); ctx.lineTo(x + 5 * k, cy); ctx.lineTo(x, cy); ctx.closePath(); ctx.fill();
    } else if (type === 'frost') {
      glow(ctx, x, y + yo - 40 * k, 22 * k, 'rgba(150,235,255,' + (0.28 + 0.12 * Math.sin(t * 2.5)) + ')');
    } else if (type === 'storm') {
      const f = 0.6 + 0.4 * Math.sin(t * 14), oy = y + yo - 40 * k;
      glow(ctx, x, oy, 17 * k, 'rgba(255,240,130,' + (0.5 + 0.4 * f) + ')');
      ctx.fillStyle = '#fff7b8'; ctx.strokeStyle = '#d8a51c'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, oy, 5.5 * k, 0, 6.2832); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,190,0.9)'; ctx.lineWidth = 1;
      const a = t * 9;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 7 * k, oy + Math.sin(a) * 7 * k); ctx.lineTo(x + Math.cos(a + 1.2) * 13 * k, oy + Math.sin(a + 1.2) * 13 * k);
      ctx.moveTo(x + Math.cos(a + 3) * 7 * k, oy + Math.sin(a + 3) * 7 * k); ctx.lineTo(x + Math.cos(a + 4.2) * 13 * k, oy + Math.sin(a + 4.2) * 13 * k);
      ctx.stroke();
    } else if (type === 'flame') {
      const f = 0.5 + 0.5 * Math.sin(t * 10);
      glow(ctx, x, y + yo - 42 * k, (14 + 5 * f) * k, 'rgba(255,120,45,' + (0.45 + 0.25 * f).toFixed(2) + ')');
        } else if (type === 'farm') {
      ctx.save(); ctx.translate(x + 10 * k, y + yo - 21 * k); ctx.rotate(t * 1.4); ctx.scale(k, k);
      ctx.fillStyle = '#e2d4aa'; ctx.strokeStyle = OUT; ctx.lineWidth = 0.9;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath(); ctx.moveTo(0, -1.5); ctx.lineTo(17, -4.5); ctx.lineTo(17, 1.5); ctx.lineTo(0, 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#6b4a26'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, 6.2832); ctx.fill();
      ctx.restore();
    }
  }
  TD.ART.tower = function (ctx, tw, t) { towerAt(ctx, tw.type, tw.lvl, tw.x, tw.y, 1, t, tw.ang); };
  TD.ART.towerAt = towerAt;

  /* ---------- 王城（3 个受损状态） ---------- */
  function crack(g, x, y, n, seed) {
    g.strokeStyle = '#15120e'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < n; i++) { x += ((seed * (i + 3) * 37) % 9) - 4; y += 5 + ((i * 7 + seed) % 5); g.lineTo(x, y); }
    g.stroke();
  }
  function scorch(g, x, y, rx, ry) { g.fillStyle = 'rgba(12,8,6,0.42)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); }
  function castle(g, dmg) {
    if (TD.ASSETS && TD.ASSETS.getBuilding('castle')) {
      g.drawImage(TD.ASSETS.getBuilding('castle'), -80, -118, 160, 180);
      return;
    }
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(4, 46, 72, 16, 0, 0, 6.2832); g.fill();
    [-38, 38].forEach(function (x) { cyl(g, x, -8, -46, 10, 9, STONE_D); cone(g, x, -46, 11, 16, ROOF); });     // 后排塔楼
    cyl(g, 0, -6, -58, 24, 21, STONE);                                                                       // 主楼
    cyl(g, 0, -56, -62, 25, 25, STONE_D, { bricks: false });
    topFace(g, 0, -62, 25, STONE); merlons(g, 0, -62, 25, 9, 6, 6, STONE);
    cone(g, 0, -66, 21, 30, ROOF);
    tube(g, 0, -96, 0, -112, 1.4, '#d8d2c0'); plate(g, [0, -112, 16, -107, 0, -101], ROOF);
    slit(g, -9, -22, 4, 10, '#16130f'); slit(g, 9, -22, 4, 10, '#16130f'); slit(g, 0, -40, 4, 10, '#16130f');
    // 幕墙
    plate(g, [-54, 40, 54, 40, 54, -8, -54, -8], STONE, { hi: 0.25, lo: -0.45 });
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.7;
    for (let y = -1, i = 0; y < 40; y += 7, i++) {
      g.beginPath(); g.moveTo(-54, y); g.lineTo(54, y); g.stroke();
      for (let x = -48 + (i % 2 ? 7 : 0); x < 54; x += 14) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 7); g.stroke(); }
    }
    for (let i = 0; i < 10; i++) {
      if (dmg >= 1 && (i === 2 || i === 7)) continue;
      if (dmg >= 2 && (i === 4 || i === 5)) continue;
      const x = -49.5 + i * 11;
      plate(g, [x - 3.5, -15, x + 3.5, -15, x + 3.5, -8, x - 3.5, -8], STONE, { hi: 0.3, lo: -0.35 });
    }
    [-54, 54].forEach(function (x, i) {                                                                   // 前排角楼
      cyl(g, x, 46, -24, 12.5, 11, STONE);
      if (dmg >= 2 && i === 1) plate(g, [x - 11, -24, x - 7, -33, x - 2, -26, x + 3, -36, x + 8, -27, x + 11, -24], STONE_D);
      else cone(g, x, -24, 13.5, 20, ROOF);
      slit(g, x, 12, 4, 9, '#16130f');
    });
    plate(g, [-11, 40, -11, 14, 0, 6, 11, 14, 11, 40], '#5a3d1e', { hi: 0.15 });                           // 大门
    tube(g, -10, 24, 10, 24, 1.6, IRON, { cap: 'butt' }); tube(g, -10, 33, 10, 33, 1.6, IRON, { cap: 'butt' });
    if (dmg >= 1) {
      crack(g, -30, -6, 5, 3); crack(g, 26, 0, 6, 7); crack(g, -6, -52, 5, 11); crack(g, 44, 6, 4, 5);
      scorch(g, -28, 8, 12, 8); scorch(g, 6, -30, 10, 9); scorch(g, 40, 18, 9, 7);
    }
    if (dmg >= 2) {
      plate(g, [14, -8, 34, -8, 30, 8, 24, 22, 16, 16, 18, 2], '#15110d', { hi: -0.4, lo: -0.7 });          // 城墙缺口
      [[12, 42, 5], [22, 44, 6], [33, 43, 5], [27, 40, 4], [18, 39, 3.5]].forEach(function (r) { ball(g, r[0], r[1], r[2], r[2] * 0.7, '#8d877a'); });
      crack(g, -44, -4, 7, 13); crack(g, -14, -4, 6, 17); crack(g, 8, -66, 4, 9);
      scorch(g, 22, 6, 16, 14); scorch(g, -40, 20, 12, 10); scorch(g, 0, -70, 14, 10); scorch(g, 52, -10, 10, 12);
      plate(g, [-10, -78, 4, -88, 10, -74, 0, -70], '#15110d', { hi: -0.4, lo: -0.7 });                    // 屋顶破洞
    }
  }
  for (let d = 0; d < 3; d++) (function (d) { A.regStatic('castle' + d, 220, 240, 110, 160, function (g) { castle(g, d); }); })(d);
  TD.ART.castle = function (ctx, x, y, s, t, ratio) {
    A.draw(ctx, 'castle' + (ratio > 0.66 ? 0 : ratio > 0.33 ? 1 : 2), 0, x, y, false, null, s);
  };

  /* ---------- 树木 / 岩石 / 传送门 ---------- */
  for (let v = 0; v < 3; v++) (function (v) {
    A.regStatic('tree' + v, 52, 70, 26, 62, function (g) {
      const lean = (v - 1) * 2;
      tube(g, 0, 0, lean, -20, 6, '#5a3d22');
      ball(g, -9 + lean, -24, 12, 11, '#1f5226'); ball(g, 9 + lean, -26, 12, 11, '#1f5226');
      ball(g, lean, -35, 13, 12, '#2c6e30');
      ball(g, -5 + lean, -44, 9, 8, '#3f8a3c', { hi: 0.45 }); ball(g, 6 + lean, -46, 7, 6, '#3f8a3c', { hi: 0.45 });
    });
  })(v);
  for (let v = 0; v < 2; v++) (function (v) {
    A.regStatic('rock' + v, 48, 40, 24, 33, function (g) {
      const w = v ? 17 : 15, h = -18 + v * 3;
      plate(g, [-w, 2, -w * 0.7, -13, 2, h, w, -9, w * 0.9, 2], '#7b776e');
      plate(g, [-w * 0.7, -13, 2, h, 4, -4, -w * 0.5, -2], '#a29d92', { line: false });
      plate(g, [2, h, w, -9, w * 0.9, 2, 4, -4], '#5d5a52', { line: false });
      ball(g, -w * 0.9, 3, 5, 3.5, '#6b675e'); ball(g, w * 0.8, 4, 4, 3, '#5d5a52');
    });
  })(v);
  TD.ART.tree = function (ctx, x, y, s, seed) {
    const img = TD.ASSETS && TD.ASSETS.getEnvironment('tree' + (seed % 4));
    if (img) {
      const w = 64 * s;
      const h = img.naturalHeight / img.naturalWidth * w;
      ctx.drawImage(img, x - w / 2, y - h + 10 * s, w, h);
      return;
    }
    A.draw(ctx, 'tree' + (seed % 3), 0, x, y, false, null, s);
  };
  TD.ART.rock = function (ctx, x, y, s) {
    const seed = Math.abs(Math.floor(x + y)) % 4;
    const img = TD.ASSETS && TD.ASSETS.getEnvironment('rock' + seed);
    if (img) {
      const w = 48 * s;
      const h = img.naturalHeight / img.naturalWidth * w;
      ctx.drawImage(img, x - w / 2, y - h + 8 * s, w, h);
      return;
    }
    A.draw(ctx, 'rock' + (seed % 2), 0, x, y, false, null, s);
  };

  A.regStatic('portal', 68, 100, 34, 88, function (g) {
    cyl(g, -20, 4, -52, 7, 6, '#5a5560'); cyl(g, 20, 4, -52, 7, 6, '#5a5560');
    g.strokeStyle = OUT; g.lineWidth = 11; g.beginPath(); g.ellipse(0, -52, 20, 16, 0, Math.PI, 0); g.stroke();
    g.strokeStyle = '#6a6572'; g.lineWidth = 9; g.beginPath(); g.ellipse(0, -52, 20, 16, 0, Math.PI, 0); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 3; g.beginPath(); g.ellipse(-1, -53, 20, 16, 0, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
    glow(g, 0, -30, 36, 'rgba(90,255,120,0.4)');
    g.fillStyle = '#0a1a0d'; g.beginPath(); g.ellipse(0, -30, 15, 30, 0, 0, 6.2832); g.fill();
  });
  TD.ART.portal = function (ctx, x, y, t) {
    A.draw(ctx, 'portal', 0, x, y, false, null, 1);
    for (let i = 0; i < 4; i++) {
      const a = t * 2.2 + i * 1.57;
      ctx.strokeStyle = 'rgba(130,255,150,' + (0.35 + 0.15 * Math.sin(a * 2)) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y - 30, 12 - i * 2.6, 26 - i * 5.5, 0, a, a + 2.4); ctx.stroke();
    }
  };

  /* ---------- 指令卡图标 ---------- */
  TD.ART.icon = function (ctx, key, size) {
    ctx.clearRect(0, 0, size, size);
    const c = size / 2, k = size / 60;
    const img = TD.ASSETS && TD.ASSETS.getIcon(key);
    if (img) {
      ctx.drawImage(img, 2, 2, size - 4, size - 4);
      return;
    }
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, '#4a4434'); bg.addColorStop(1, '#1c1a14');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
    const v = ctx.createRadialGradient(c, c, size * 0.2, c, c, size * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, size, size);
    if (TD.TOWERS[key]) { A.draw(ctx, 't:' + key + ':1', 0, c, size * 0.9, false, null, size / 78); return; }
    if (key === 'guard2') { A.draw(ctx, 't:guard:3', 0, c, size * 0.9, false, null, size / 78); return; }
    ctx.save(); ctx.translate(c, c); ctx.scale(k, k);
    if (key === 'upgrade') {
      plate(ctx, [0, -24, 18, -2, 8, -2, 8, 22, -8, 22, -8, -2, -18, -2], GOLD, { lw: 1.6 });
      plate(ctx, [0, -24, 18, -2, 8, -2, 8, 22, 0, 22], 'rgba(255,255,255,0.25)', { line: false });
    } else if (key === 'sell') {
      ball(ctx, -7, 7, 14, 14, '#c98f1c'); ball(ctx, 8, -6, 15, 15, GOLD); ball(ctx, 8, -6, 9, 9, tone(GOLD, -0.15), { line: false });
    } else if (key === 'repair') {
      tube(ctx, -15, 17, 6, -6, 5, WOOD);
      plate(ctx, [-3, -18, 17, -10, 12, 2, -8, -6], '#b9c0c8', { lw: 1.4 });
    } else if (key === 'armor') {
      plate(ctx, [0, -23, 20, -16, 18, 6, 0, 24, -18, 6, -20, -16], '#8a96a6', { lw: 1.6 });
      plate(ctx, [0, -23, 20, -16, 18, 6, 0, 24], 'rgba(255,255,255,0.22)', { line: false });
      plate(ctx, [0, -13, 10, -9, 9, 3, 0, 14, -9, 3, -10, -9], ROOF, { lw: 1 });
    } else if (key === 'wave') {
      tube(ctx, -14, 20, -14, -22, 2.4, WOOD);
      plate(ctx, [-12, -20, 16, -13, -12, -4], '#d83a22', { lw: 1.4 });
    }
    ctx.restore();
  };
};
