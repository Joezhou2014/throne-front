'use strict';
/* ============ 伪 3D 预渲染美术 · 核心：调色、立体图元、图集、运行时绘制 ============ */
TD.ART = (function () {
  const SS = 3;                 // 预渲染超采样倍数
  const OUT = '#0d0c0a';        // 统一描边色
  const sprites = {};

  /* ---------- 调色 ---------- */
  function tone(c, k) {         // k>0 提亮，k<0 压暗；返回 #rrggbb，可继续参与调色
    const n = parseInt(c.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = function (v) { return Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))); };
    return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
  }
  function shade(c, k) { return tone(c, k); }

  /* ---------- 立体图元（光从左上来） ---------- */
  // 球 / 椭球：径向渐变 + 描边
  function ball(g, x, y, rx, ry, c, o) {
    o = o || {};
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot);
    const m = Math.max(rx, ry);
    const grd = g.createRadialGradient(-rx * 0.38, -ry * 0.42, m * 0.08, 0, 0, m * 1.08);
    grd.addColorStop(0, shade(c, o.hi === undefined ? 0.5 : o.hi));
    grd.addColorStop(0.5, c);
    grd.addColorStop(1, shade(c, o.lo === undefined ? -0.55 : o.lo));
    g.fillStyle = grd; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.2832); g.fill();
    if (o.line !== false) { g.strokeStyle = o.line || OUT; g.lineWidth = o.lw || 0.9; g.stroke(); }
    g.restore();
  }
  // 圆柱（粗线 + 朝光侧高光）
  function tube(g, x1, y1, x2, y2, w, c, o) {
    o = o || {};
    g.lineCap = o.cap || 'round';
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if (nx + ny > 0) { nx = -nx; ny = -ny; }            // 法线朝向左上（受光侧）
    if (o.line !== false) { g.strokeStyle = OUT; g.lineWidth = w + (o.lw || 1.6); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    g.strokeStyle = shade(c, -0.42); g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = c; g.lineWidth = w * 0.62;
    g.beginPath(); g.moveTo(x1 + nx * w * 0.1, y1 + ny * w * 0.1); g.lineTo(x2 + nx * w * 0.1, y2 + ny * w * 0.1); g.stroke();
    g.strokeStyle = shade(c, 0.38); g.lineWidth = w * 0.26;
    g.beginPath(); g.moveTo(x1 + nx * w * 0.24, y1 + ny * w * 0.24); g.lineTo(x2 + nx * w * 0.24, y2 + ny * w * 0.24); g.stroke();
  }
  // 板片（多边形）：线性渐变 + 描边
  function plate(g, pts, c, o) {
    o = o || {};
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
    const grd = g.createLinearGradient(x0, y0, x1, y1);
    grd.addColorStop(0, shade(c, o.hi === undefined ? 0.42 : o.hi));
    grd.addColorStop(0.5, c);
    grd.addColorStop(1, shade(c, o.lo === undefined ? -0.5 : o.lo));
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillStyle = grd; g.fill();
    if (o.line !== false) { g.strokeStyle = o.line || OUT; g.lineWidth = o.lw || 0.9; g.lineJoin = 'round'; g.stroke(); }
  }
  // 半球（头盔、穹顶）
  function dome(g, x, y, rx, ry, c, o) {
    o = o || {};
    const grd = g.createRadialGradient(x - rx * 0.4, y - ry * 0.5, rx * 0.1, x, y, rx * 1.15);
    grd.addColorStop(0, shade(c, o.hi === undefined ? 0.55 : o.hi)); grd.addColorStop(0.55, c); grd.addColorStop(1, shade(c, -0.55));
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, Math.PI, 0); g.closePath();
    g.fillStyle = grd; g.fill();
    if (o.line !== false) { g.strokeStyle = OUT; g.lineWidth = o.lw || 0.9; g.stroke(); }
  }
  function glow(g, x, y, r, color) {
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, color); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  }
  function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }

  /* ---------- 图集 ---------- */
  function outline(c) {          // 给整张精灵加一圈深色外轮廓
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
    const g = o.getContext('2d');
    const sil = document.createElement('canvas'); sil.width = c.width; sil.height = c.height;
    const sg = sil.getContext('2d');
    sg.drawImage(c, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = OUT; sg.fillRect(0, 0, sil.width, sil.height);
    const r = SS * 0.85;
    for (let a = 0; a < 8; a++) g.drawImage(sil, Math.cos(a * 0.7854) * r, Math.sin(a * 0.7854) * r);
    g.drawImage(c, 0, 0);
    return o;
  }
  function tint(c, color, alpha) {
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
    const g = o.getContext('2d');
    g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha;
    g.fillStyle = color; g.fillRect(0, 0, o.width, o.height);
    return o;
  }
  // 注册精灵：paint(g, i) 在逻辑坐标系里画第 i 帧，(ax, ay) 是脚底锚点
  function reg(name, w, h, ax, ay, frames, paint) {
    const list = [];
    for (let i = 0; i < frames; i++) {
      const c = document.createElement('canvas'); c.width = Math.ceil(w * SS); c.height = Math.ceil(h * SS);
      const g = c.getContext('2d'); g.scale(SS, SS); g.translate(ax, ay);   // 画师以脚底锚点为原点作画
      paint(g, i);
      list.push(outline(c));
    }
    sprites[name] = { w: w, h: h, ax: ax, ay: ay, frames: list, flash: list.map(function (f) { return tint(f, '#ffffff', 0.78); }),
      slow: list.map(function (f) { return tint(f, '#6fd0ff', 0.5); }) };
  }
  function regStatic(name, w, h, ax, ay, paint) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * SS); c.height = Math.ceil(h * SS);
    const g = c.getContext('2d'); g.scale(SS, SS); g.translate(ax, ay);
    paint(g);
    sprites[name] = { w: w, h: h, ax: ax, ay: ay, frames: [outline(c)], flash: [], slow: [] };
  }
  function frame(s, i, kind) { return (kind ? s[kind] : s.frames)[i % s.frames.length]; }

  function put(ctx, c, x, y, w, h, flip) {
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(c, -w, -h, w * 2, h * 2);
    ctx.restore();
  }
  function draw(ctx, name, i, x, y, flip, kind, scale) {
    const s = sprites[name];
    if (!s) return;
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1); if (scale) ctx.scale(scale, scale);
    ctx.drawImage(frame(s, i, kind), -s.ax, -s.ay, s.w, s.h);
    ctx.restore();
  }

  /* ---------- 运行时：怪物 ---------- */
  function creep(ctx, c, t, lunge) {
    const s = sprites[c.type];
    const d = c.def, lift = d.flying ? 16 + Math.sin(t * 6 + c.seed) * 2 : 0;
    const deathP = c.dead ? Math.max(0, Math.min(1, c.deathT / (c.deathDur || 0.75))) : 0;
    const animKey = c.type === 'mslime' ? 'slime' : c.type;
    const walkAnim = sprites[animKey + ':walk'];
    const attackAnim = sprites[animKey + ':attack'];
    const deathAnim = sprites[animKey + ':death'];
    if (!s && !walkAnim && !deathAnim) return;
    ctx.save();
    ctx.globalAlpha = 1 - deathP * (deathAnim ? 0.35 : 0.9);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + d.r * 0.55, d.r * (1 - deathP * 0.25), d.r * 0.45, 0, 0, 6.2832); ctx.fill();
    ctx.restore();
    const flip = c.dx < -0.05, x = c.x + (lunge || 0), y = c.y - lift;
    const k = (d.boss ? 1 : 1.2) * (1 - deathP * 0.08); // 略微放大，让小兵在 40px 网格上更醒目

    if (c.dead && deathAnim) {
      const f = Math.min(7, Math.floor(deathP * 8));
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (deathP - 0.72) / 0.28);
      draw(ctx, animKey + ':death', f, x, y, flip, null, k);
      ctx.restore();
      return;
    }

    if (walkAnim) {
      const attacking = attackAnim && (c.stunT > 0 || c.siege);
      const animName = attacking ? animKey + ':attack' : animKey + ':walk';
      const anim = sprites[animName];
      const f = Math.floor((t * (attacking ? 8 : d.flying ? 8 : 6.5) + c.seed * 3) * (c.slowT > 0 ? 0.55 : 1)) % anim.frames.length;
      draw(ctx, animName, f, x, y, flip, null, k);
      if (c.slowT > 0) draw(ctx, animName, f, x, y, flip, 'slow', k);
      if (c.flash > 0) {
        ctx.globalAlpha = Math.min(1, c.flash * 7);
        draw(ctx, animName, f, x, y, flip, 'flash', k);
        ctx.globalAlpha = 1;
      }
      return;
    }

    const f = Math.floor((t * (d.flying ? 9 : 7.5) + c.seed * 3) * (c.slowT > 0 ? 0.5 : 1)) % s.frames.length;
    if (c.dead) {
      const fall = lift * deathP + deathP * 5;
      const rot = deathP * 1.22 * (flip ? -1 : 1);
      ctx.save();
      ctx.globalAlpha = 1 - deathP;
      ctx.translate(x, y + fall);
      ctx.rotate(rot);
      ctx.scale(1, 1 - deathP * 0.12);
      draw(ctx, c.type, f, 0, 0, flip, null, k);
      ctx.restore();
      return;
    }
    draw(ctx, c.type, f, x, y, flip, null, k);
    if (c.slowT > 0) draw(ctx, c.type, f, x, y, flip, 'slow', k);
    if (c.flash > 0) { ctx.globalAlpha = Math.min(1, c.flash * 7); draw(ctx, c.type, f, x, y, flip, 'flash', k); ctx.globalAlpha = 1; }
  }

  function init() {
    if (TD.ART_CREEP) TD.ART_CREEP(API);
    if (TD.ART_BUILD) TD.ART_BUILD(API);
  }

  const API = { SS, OUT, tone, shade, ball, tube, plate, dome, glow, dot, reg, regStatic, sprites, draw, put, creep, init };
  return API;
})();
