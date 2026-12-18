'use strict';
/* ============ 相机与战场渲染 ============ */
TD.UI = (function () {
  const T = TD.TILE, COLS = TD.COLS, ROWS = TD.ROWS, SP = TD.SPR;
  const cv = document.getElementById('game'), ctx = cv.getContext('2d');
  const cam = { x: 0, y: 0, zoom: 1 };
  const view = { w: 0, h: 0, dpr: 1 };
  const ui = { build: null, sel: null, multi: [], hover: { tx: -1, ty: -1, wx: 0, wy: 0, inside: false } };
  const ZMIN = 0.7, ZMAX = 1.8;

  function clampCam() {
    const vw = view.w / cam.zoom, vh = view.h / cam.zoom;
    cam.x = vw >= TD.WORLD_W ? (TD.WORLD_W - vw) / 2 : Math.max(0, Math.min(TD.WORLD_W - vw, cam.x));
    cam.y = vh >= TD.WORLD_H ? (TD.WORLD_H - vh) / 2 : Math.max(0, Math.min(TD.WORLD_H - vh, cam.y));
  }

  function resize() {
    const st = document.getElementById('stage');
    view.dpr = Math.min(window.devicePixelRatio || 1, 2);
    view.w = st.clientWidth; view.h = st.clientHeight;
    cv.width = Math.round(view.w * view.dpr); cv.height = Math.round(view.h * view.dpr);
    clampCam();
  }

  function centerOn(wx, wy) { cam.x = wx - view.w / cam.zoom / 2; cam.y = wy - view.h / cam.zoom / 2; clampCam(); }
  function pan(dx, dy) { cam.x += dx; cam.y += dy; clampCam(); }
  function zoomAt(sx, sy, factor) {
    const wx = cam.x + sx / cam.zoom, wy = cam.y + sy / cam.zoom;
    cam.zoom = Math.max(ZMIN, Math.min(ZMAX, cam.zoom * factor));
    cam.x = wx - sx / cam.zoom; cam.y = wy - sy / cam.zoom; clampCam();
  }
  function toWorld(sx, sy) { return { x: cam.x + sx / cam.zoom, y: cam.y + sy / cam.zoom }; }
  function setHover(sx, sy, inside) {
    const w = toWorld(sx, sy);
    ui.hover.wx = w.x; ui.hover.wy = w.y; ui.hover.inside = inside;
    ui.hover.tx = Math.floor(w.x / T); ui.hover.ty = Math.floor(w.y / T);
  }

  /* ---------- 辅助绘制 ---------- */
  function rangeRing(x, y, r, col) {
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832);
    ctx.fillStyle = 'rgba(255,255,255,0.045)'; ctx.fill();
    ctx.strokeStyle = col || 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]);
  }
  function selRing(x, y, rx, ry) {
    ctx.strokeStyle = '#7dff6a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(x, y + (ry ? 0 : 8), rx || 24, ry || 15, 0, 0, 6.2832); ctx.stroke();
  }
  function buildGrid() {
    const z = cam.zoom, W = TD.World;
    const x0 = Math.max(0, Math.floor(cam.x / T)), x1 = Math.min(COLS - 1, Math.floor((cam.x + view.w / z) / T));
    const y0 = Math.max(0, Math.floor(cam.y / T)), y1 = Math.min(ROWS - 1, Math.floor((cam.y + view.h / z) / T));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const v = W.get(x, y);
      if (v === W.FREE) { ctx.fillStyle = 'rgba(120,255,120,0.08)'; ctx.fillRect(x * T, y * T, T, T); }
      else if (v === W.DECO || v === W.BUILT) { ctx.fillStyle = 'rgba(255,70,50,0.13)'; ctx.fillRect(x * T, y * T, T, T); }
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
      ctx.strokeRect(x * T + 0.5, y * T + 0.5, T - 1, T - 1);
    }
  }

  function drawBurn(c, t) {
    if (!c || c.burnT <= 0 || c.dead) return;
    const f = 0.5 + 0.5 * Math.sin(t * 12 + (c.seed || 0));
    SP.glow(ctx, c.x, c.y - (c.def.flying ? 20 : 8), 13 + 4 * f, 'rgba(255,120,40,' + (0.55 + 0.25 * f).toFixed(2) + ')');
  }
  function drawShot(s) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    if (s.kind === 'arrow') {
      const img = TD.ASSETS && TD.ASSETS.arrowSprite;
      if (img) {
        ctx.drawImage(img, -17, -6, 34, 12);
      } else {
        ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(7, 0); ctx.stroke();
        ctx.fillStyle = '#dfe5ea'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#e8e2cf'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-12, -3); ctx.moveTo(-9, 0); ctx.lineTo(-12, 3); ctx.stroke();
      }
    } else if (s.kind === 'dalaran') {
      SP.glow(ctx, 0, 0, 14, 'rgba(247,230,168,0.75)');
      ctx.fillStyle = '#f7e6a8';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(2, -4); ctx.lineTo(-11, 0); ctx.lineTo(2, 4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff8dc'; ctx.lineWidth = 1.2; ctx.stroke();
    } else if (s.kind === 'shell') {
      ctx.fillStyle = '#1c1c1e'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#8a8f98'; ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.8, 0, 6.2832); ctx.fill();
    } else if (s.kind === 'boulder') {
      const bImg = TD.ASSETS && TD.ASSETS.get('projectile:boulder');
      if (bImg) {
        ctx.drawImage(bImg, -14, -14, 28, 28);
      } else {
        ctx.fillStyle = '#5f4d3c'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#87755f'; ctx.beginPath(); ctx.arc(-2.2, -2.4, 3, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = '#3a2d23'; ctx.lineWidth = 1.2; ctx.stroke();
      }
    } else if (s.kind === 'flame') {
      const flick = performance.now() / 1000;
      for (let i = 3; i >= 1; i--) {
        SP.glow(ctx, -i * 7, Math.sin(flick * 18 + i) * 1.4, 15 - i * 3.2, 'rgba(255,' + (90 + i * 35) + ',30,0.' + (8 - i) + ')');
      }
      SP.glow(ctx, 0, 0, 20, 'rgba(255,120,40,0.95)');
      SP.glow(ctx, 0, 0, 11, 'rgba(255,220,90,0.95)');
      ctx.fillStyle = '#fff1a0';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 5.5, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ff6a12';
      ctx.beginPath(); ctx.ellipse(-4, 0, 7, 3.5, 0, 0, 6.2832); ctx.fill();
        } else if (s.kind === 'energy') {
      SP.glow(ctx, 0, 0, 22, 'rgba(80,240,255,0.9)');
      ctx.strokeStyle = '#8ff6ff'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    } else if (s.kind === 'death') {
      SP.glow(ctx, 0, 0, 18, 'rgba(170,80,220,0.9)');
      ctx.fillStyle = '#d3a2ff';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 6.2832); ctx.fill();
    } else {
      const c = s.kind === 'bolt' ? 'rgba(200,130,255,' : 'rgba(140,235,255,';
      SP.glow(ctx, 0, 0, 13, c + '0.85)');
      ctx.fillStyle = s.kind === 'bolt' ? '#f1dcff' : '#eafcff';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  function drawFx(f) {
    const k = f.t / f.life;
    if (f.k === 'hit') {
      ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.5 + k), 0, 6.2832); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047, r0 = f.r * (0.4 + k), r1 = r0 + f.r * 0.6;
        ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); ctx.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.k === 'boom') {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = f.col || '#ffb02e'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.35 + 0.65 * k), 0, 6.2832); ctx.fill();
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.fillStyle = '#fff4c0'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.45 * (1 - k), 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#7a2a12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.4 + 0.7 * k), 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === 'ring') {
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.35 + 0.65 * k), 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (f.k === 'smoke') {
      ctx.globalAlpha = (1 - k) * 0.55; ctx.fillStyle = '#5a5650';
      ctx.beginPath(); ctx.arc(f.x, f.y - (f.vy || 0) * f.t, 3 + k * 6, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
    } else if (f.k === 'fire') {
      const y = f.y - (f.vy || 0) * f.t;
      ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = '#ff7a1a';
      ctx.beginPath(); ctx.arc(f.x + Math.sin(f.t * 20) * 2, y, 6 * (1 - k * 0.5), 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#ffe46a';
      ctx.beginPath(); ctx.arc(f.x + Math.sin(f.t * 20) * 2, y + 1, 3 * (1 - k * 0.6), 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (f.k === 'debris') { // 飞溅的砖石
      for (let i = 0; i < f.n; i++) {
        const a = (i * 2.399 + f.x * 0.37) % 6.2832, v = 40 + (i * 37) % 60, w = 5 + (i % 3);
        const x = f.x + Math.cos(a) * v * f.t, y = f.y + Math.sin(a) * v * f.t * 0.5 - 110 * f.t + 260 * f.t * f.t;
        ctx.globalAlpha = 1 - k * k;
        ctx.fillStyle = i % 2 ? '#8a857a' : '#6b665c'; ctx.fillRect(x - w / 2, y - 2, w, 4);
        ctx.strokeStyle = '#1a1815'; ctx.lineWidth = 1; ctx.strokeRect(x - w / 2, y - 2, w, 4);
      }
      ctx.globalAlpha = 1;
    } else if (f.k === 'chain') {
      ctx.globalAlpha = 1 - k * 0.6;
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? '#ffffff' : '#ffe45e'; ctx.lineWidth = pass ? 1.5 : 4;
        ctx.beginPath();
        for (let i = 0; i < f.pts.length - 1; i++) {
          const a = f.pts[i], b = f.pts[i + 1];
          ctx.moveTo(a.x, a.y);
          const n = 5;
          for (let j = 1; j < n; j++) {
            const q = j / n;
            ctx.lineTo(a.x + (b.x - a.x) * q + (Math.random() - 0.5) * 14, a.y + (b.y - a.y) * q + (Math.random() - 0.5) * 14);
          }
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (f.k === 'effect') {
      const img = TD.ASSETS.get(f.img);
      if (img) {
        const w = (f.size || 120) * (0.65 + 0.35 * k);
        ctx.globalAlpha = Math.max(0, 1 - k * 0.85);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(img, f.x - w / 2, f.y - w / 2, w, w);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
    } else if (f.k === 'text') {
      ctx.globalAlpha = 1 - k * k;
      ctx.font = 'bold 14px Georgia, "Microsoft YaHei", serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(f.str, f.x, f.y - k * 26);
      ctx.fillStyle = f.col; ctx.fillText(f.str, f.x, f.y - k * 26);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 主渲染 ---------- */
  function render() {
    const S = TD.Game.S(), t = performance.now() / 1000, W = TD.World;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.fillStyle = '#060806'; ctx.fillRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);

    ctx.drawImage(W.terrain(), 0, 0);
    for (const pp of W.portals) TD.ART.portal(ctx, pp.x, pp.y, t);
    const th = W.thCenter, cs = S.castle, ratio = cs.hp / cs.max;
    const shx = cs.shake > 0 ? Math.sin(t * 70) * cs.shake * 9 : 0, shy = cs.shake > 0 ? Math.cos(t * 53) * cs.shake * 5 : 0;
    TD.ART.castle(ctx, th.x + shx, th.y + shy, 1, t, ratio);
    if (cs.flash > 0) {
      ctx.globalAlpha = Math.min(0.5, cs.flash * 3); ctx.fillStyle = '#ff3a1a';
      ctx.beginPath(); ctx.ellipse(th.x, th.y, 62, 52, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
    }
    if (ui.sel === 'castle') selRing(th.x, th.y - 6, 74, 60);
    if (ui.build) buildGrid();

    // 射程圈
    if (ui.sel === 'castle') { if (cs.guard > 0) rangeRing(th.x, th.y, TD.CASTLE.guard.range, 'rgba(180,220,255,0.6)'); }
    else if (ui.sel) {
      const lv = ui.sel.def.levels[ui.sel.lvl - 1], wx = TD.Weather.effects ? TD.Weather.effects() : { range: 1 };
      if (lv.range) rangeRing(ui.sel.x, ui.sel.y, lv.range * (wx.range || 1));
    }
    if (ui.build && ui.hover.inside && TD.TOWERS[ui.build].levels[(TD.TOWERS[ui.build].startLevel || 1) - 1].range) {
      const wx = TD.Weather.effects ? TD.Weather.effects() : { range: 1 };
      rangeRing(ui.hover.tx * T + T / 2, ui.hover.ty * T + T / 2, TD.TOWERS[ui.build].levels[(TD.TOWERS[ui.build].startLevel || 1) - 1].range * (wx.range || 1), 'rgba(160,255,140,0.6)');
    }

    const ground = [], air = [];
    for (const c of S.creeps) (c.def.flying ? air : ground).push(c);
    for (const tw of S.towers) ground.push(tw);            // 塔与地面单位一起按 y 排序，保证前后遮挡正确
    ground.sort((a, b) => a.y - b.y);
    const lunge = function (c) { return c.lunge > 0 ? Math.sin(c.lunge / 0.3 * Math.PI) * 7 : 0; };
    for (const o of ground) {
      if (o.tx !== undefined) {
        TD.ART.tower(ctx, o, t);
        if (o.galeBurnT > 0) {
          const f = 0.55 + 0.45 * Math.sin(t * 14 + (o.tx + o.ty));
          SP.glow(ctx, o.x, o.y - 8, 24 + 8 * f, 'rgba(255,120,40,' + (0.55 + 0.25 * f).toFixed(2) + ')');
        }
        if (o.flash > 0) {
          ctx.globalAlpha = Math.min(0.6, o.flash * 4); ctx.fillStyle = '#ff5a2a';
          ctx.beginPath(); ctx.ellipse(o.x, o.y - 8, 20, 22, 0, 0, 6.2832); ctx.fill(); ctx.globalAlpha = 1;
        }
      } else TD.ART.creep(ctx, o, t, lunge(o));
      drawBurn(o, t);
    }
    if (ui.sel && ui.sel !== 'castle') {
      const selList = ui.multi && ui.multi.length ? ui.multi : [ui.sel];
      for (const sw of selList) selRing(sw.x, sw.y);
    }
    for (const s of S.shots) drawShot(s);
    for (const c of air) { TD.ART.creep(ctx, c, t, 0); drawBurn(c, t); }

    // 建造预览
    if (ui.build && ui.hover.inside) {
      const hx = ui.hover.tx * T, hy = ui.hover.ty * T;
      const ok = TD.Game.isUnlocked(ui.build) && TD.Game.canBuild(ui.hover.tx, ui.hover.ty) && S.gold >= TD.Game.buildCost(ui.build);
      ctx.fillStyle = ok ? 'rgba(90,255,90,0.28)' : 'rgba(255,60,40,0.35)';
      ctx.fillRect(hx, hy, T, T);
      ctx.globalAlpha = 0.65;
      TD.ART.towerAt(ctx, ui.build, TD.TOWERS[ui.build].startLevel || 1, hx + T / 2, hy + T / 2, 1, t, 0);
      ctx.globalAlpha = 1;
    }

    // 王城受损后冒烟着火
    if (ratio < 0.6 && Math.random() < (0.6 - ratio) * 0.9) {
      const a = Math.random() * 6.2832, rr = Math.random() * 42;
      S.fx.push({ k: Math.random() < 0.5 ? 'fire' : 'smoke', x: th.x + Math.cos(a) * rr, y: th.y - 18 + Math.sin(a) * rr * 0.6, t: 0, life: 0.9 + Math.random() * 0.6, vy: -26 - Math.random() * 30 });
    }
    for (const f of S.fx) drawFx(f);

    // 血条
    for (const c of S.creeps) {
      if (c.hp < c.maxHp || c.def.boss) {
        const w = c.def.boss ? 46 : 24, lift = c.def.flying ? 34 : 0;
        SP.bar(ctx, c.x, c.y - c.def.r * 1.9 - lift - 6, w, c.def.boss ? 5 : 3.5, c.hp / c.maxHp);
      }
    }
    for (const tw of S.towers) if (tw.hp < tw.maxHp) SP.bar(ctx, tw.x, tw.y - 46, 30, 3.5, tw.hp / tw.maxHp);

    // 王城血条
    const bw = 124, bx = th.x - bw / 2, by = th.y - 128;
    ctx.fillStyle = '#000'; ctx.fillRect(bx - 2, by - 2, bw + 4, 12);
    ctx.fillStyle = '#3a1512'; ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = ratio > 0.5 ? '#4fd13a' : ratio > 0.25 ? '#e8c02a' : '#e23a22';
    ctx.fillRect(bx, by, bw * Math.max(0, ratio), 8);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(bx, by, bw * Math.max(0, ratio), 3);
    ctx.fillStyle = '#000';
    for (let i = 1; i < 10; i++) ctx.fillRect(bx + bw * i / 10, by, 1, 8);
    ctx.font = 'bold 12px Georgia, "Microsoft YaHei", serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
    const label = '王城 ' + Math.ceil(cs.hp) + ' / ' + cs.max;
    ctx.strokeText(label, th.x, by - 5); ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, th.x, by - 5);
    ctx.restore();
    TD.Weather.render(ctx, t, view);
  }

  return { cam, view, ui, resize, clampCam, centerOn, pan, zoomAt, toWorld, setHover, render };
})();

