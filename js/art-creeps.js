'use strict';
/* ============ 伪 3D 预渲染美术 · 怪物 ============ */
TD.ART_CREEP = function (A) {
  const ball = A.ball, tube = A.tube, plate = A.plate, dome = A.dome, glow = A.glow, dot = A.dot, tone = A.tone;

  function regUnit(type, key, w, h, ax, ay, frames, paint) {
    const img = TD.ASSETS && TD.ASSETS.getUnit(key);
    if (img) {
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      const k = Math.min(w / iw, h / ih);
      const dw = Math.max(1, iw * k), dh = Math.max(1, ih * k);
      A.reg(type, dw, dh, dw / 2, dh - Math.max(2, dh * 0.06), frames, function (g) {
        g.drawImage(img, -dw / 2, -dh, dw, dh);
      });
    } else {
      A.reg(type, w, h, ax, ay, frames, paint);
    }
  }

  function regUnitAnim(type, key, w, h) {
    const img = TD.ASSETS && TD.ASSETS.getAnim(key);
    if (!img) return;
    const cw = (img.naturalWidth || img.width) / 8;
    const ch = (img.naturalHeight || img.height) / 3;
    const rows = { walk: 0, attack: 1, death: 2 };
    Object.keys(rows).forEach(function (state) {
      const row = rows[state];
      A.reg(type + ':' + state, w, h, w / 2, h * 0.94, 8, function (g, i) {
        g.drawImage(img, i * cw, row * ch, cw, ch, -w / 2, -h, w, h);
      });
    });
  }

  /* ---------- 武器 ---------- */
  function weapon(g, kind, x, y, s) {
    if (kind === 'axe') {
      tube(g, x - 2, y + 5, x + 8 * s, y - 13 * s, 2, '#6b4a26');
      plate(g, [x + 6 * s, y - 15 * s, x + 15 * s, y - 18 * s, x + 18 * s, y - 9 * s, x + 9 * s, y - 8 * s], '#aeb8c4');
    } else if (kind === 'club') {
      tube(g, x - 2, y + 4, x + 9 * s, y - 14 * s, 4.5, '#6b4a26');
      ball(g, x + 10 * s, y - 16 * s, 6, 6.5, '#5a3d1e');
      dot(g, x + 13 * s, y - 20 * s, 1.3, '#d8d2c0'); dot(g, x + 15 * s, y - 13 * s, 1.3, '#d8d2c0');
    } else if (kind === 'staff') {
      tube(g, x, y + 9, x + 5 * s, y - 20 * s, 1.8, '#7a5630');
      glow(g, x + 5 * s, y - 23 * s, 10, 'rgba(120,225,255,0.95)');
      ball(g, x + 5 * s, y - 23 * s, 3, 3, '#dff8ff');
    } else if (kind === 'sword') {
      glow(g, x + 8 * s, y - 9 * s, 12, 'rgba(110,200,255,0.5)');
      plate(g, [x + 1, y + 1, x + 13 * s, y - 19 * s, x + 15 * s, y - 18 * s, x + 3.5, y + 2], '#a8dcff', { hi: 0.75 });
      tube(g, x - 3, y - 1, x + 5, y + 3, 2, '#c8a23a');
    } else if (kind === 'flame') {
      glow(g, x + 10 * s, y - 12 * s, 18, 'rgba(255,140,40,0.6)');
      plate(g, [x + 1, y + 1, x + 15 * s, y - 24 * s, x + 18 * s, y - 22 * s, x + 4, y + 2], '#ffb02e', { hi: 0.65 });
      tube(g, x - 3, y - 1, x + 5, y + 3, 2.4, '#3a2a22');
    } else if (kind === 'dagger') {
      plate(g, [x + 1, y + 1, x + 9, y - 7, x + 10.5, y - 5, x + 3, y + 2], '#c8d0da');
    }
  }

  /* ---------- 头部 ---------- */
  function head(g, o, x, y, r) {
    const k = o.head;
    if (k === 'orc' || k === 'goblin') {
      if (k === 'goblin') {
        plate(g, [x - r * 0.6, y - r * 0.2, x - r * 2.1, y - r * 1.0, x - r * 0.7, y + r * 0.4], o.skin);
        plate(g, [x + r * 0.5, y - r * 0.3, x + r * 2.0, y - r * 1.1, x + r * 0.8, y + r * 0.3], o.skin);
      }
      ball(g, x, y, r, r, o.skin);
      ball(g, x + r * 0.3, y + r * 0.5, r * 0.72, r * 0.5, o.skin, { hi: 0.25 });
      plate(g, [x + r * 0.62, y + r * 0.3, x + r * 0.98, y - r * 0.12, x + r * 0.92, y + r * 0.62], '#f3ecd2');
      dot(g, x + r * 0.42, y - r * 0.18, r * 0.17, o.eye || '#ffd23a');
    } else if (k === 'knight') {
      ball(g, x, y, r, r * 1.05, '#3d4150');
      plate(g, [x - r * 0.2, y - r * 0.15, x + r * 0.95, y - r * 0.1, x + r * 0.9, y + r * 0.25, x - r * 0.2, y + r * 0.2], '#101118');
      dot(g, x + r * 0.5, y + r * 0.05, r * 0.17, '#7fe0ff');
      tube(g, x - r * 0.5, y - r * 0.7, x - r * 1.3, y - r * 1.7, r * 0.38, '#d8d2c0');
      tube(g, x + r * 0.4, y - r * 0.75, x + r * 1.2, y - r * 1.75, r * 0.38, '#d8d2c0');
    } else if (k === 'demon') {
      ball(g, x, y, r, r * 1.05, o.skin);
      ball(g, x + r * 0.3, y + r * 0.55, r * 0.75, r * 0.5, o.skin, { hi: 0.2 });
      tube(g, x - r * 0.5, y - r * 0.6, x - r * 1.5, y - r * 1.9, r * 0.45, '#2a1a14');
      tube(g, x + r * 0.4, y - r * 0.7, x + r * 1.3, y - r * 2.0, r * 0.45, '#2a1a14');
      dot(g, x + r * 0.45, y - r * 0.15, r * 0.2, '#fff07a');
      plate(g, [x + r * 0.6, y + r * 0.35, x + r * 0.95, y - r * 0.05, x + r * 0.9, y + r * 0.65], '#f3ecd2');
    } else if (k === 'hood') {
      ball(g, x, y, r * 1.12, r * 1.12, o.cloth);
      ball(g, x + r * 0.3, y + r * 0.1, r * 0.68, r * 0.74, '#16161f');
      dot(g, x + r * 0.55, y, r * 0.17, '#c58cff');
    } else if (k === 'ogre') {
      ball(g, x, y, r, r, o.skin);
      ball(g, x + r * 0.3, y + r * 0.5, r * 0.7, r * 0.5, o.skin, { hi: 0.25 });
      dot(g, x + r * 0.42, y - r * 0.15, r * 0.15, '#3a2a1a');
      plate(g, [x + r * 0.62, y + r * 0.3, x + r * 0.9, y + r * 0.05, x + r * 0.9, y + r * 0.6], '#f3ecd2');
    }
    if (o.helm) {
      dome(g, x, y - r * 0.15, r * 1.1, r, o.helm);
      tube(g, x - r * 0.7, y - r * 0.7, x - r * 1.5, y - r * 1.5, r * 0.34, '#e6dfc8');
      tube(g, x + r * 0.7, y - r * 0.7, x + r * 1.5, y - r * 1.5, r * 0.34, '#e6dfc8');
    }
  }

  /* ---------- 人形骨架（面朝右，4 帧步行） ---------- */
  function humanoid(g, o, f) {
    const ph = f / 4 * 6.2832, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 1.1;
    const H = o.h, bw = o.bw, hy = -H * 0.37 - bob, sy = -H * 0.66 - bob;
    const lw = o.legW || 5.4, aw = o.armW || 4.8, st = o.stride || 4.5, lx = o.legX || 3.4;
    const legC = o.leg || o.cloth || o.skin, boot = o.boot || '#3a2c20';
    const hx0 = o.hx === undefined ? bw * 0.3 : o.hx, hy0 = sy - H * 0.17;
    if (o.back) o.back(g, sy, hy, sw);
    tube(g, -lx, hy, -lx - sw * st, -2.4, lw, tone(legC, -0.3));                         // 后腿
    ball(g, -lx - sw * st + 1.2, -1.8, lw * 0.82, lw * 0.5, tone(boot, -0.25));
    tube(g, -bw * 0.6, sy + 2, -bw - sw * 2.5, sy + H * 0.25, aw, tone(o.skin, -0.28));  // 后臂
    if (o.cape) plate(g, [-bw * 0.9, sy - 2, -bw * 0.2, sy - 2, -bw * 1.5 - sw * 2, hy + 8, -bw * 2.1 - sw * 2, hy + 4], o.cape);
    ball(g, 0, (hy + sy) / 2 - 1, bw, (hy - sy) / 2 + 3.5, o.armor || o.skin, { rot: 0.08 }); // 躯干
    if (o.belly) ball(g, bw * 0.25, hy - 3, bw * 0.85, bw * 0.75, o.belly);
    if (o.cloth) plate(g, [-bw * 0.85, hy - 3, bw * 0.85, hy - 3, bw * 0.6, hy + 8, -bw * 0.6, hy + 8], o.cloth);
    if (o.belt) tube(g, -bw * 0.8, hy - 3, bw * 0.8, hy - 3, 2.6, o.belt, { cap: 'butt' });
    tube(g, lx, hy, lx + sw * st, -2.4, lw, legC);                                      // 前腿
    ball(g, lx + sw * st + 1.2, -1.8, lw * 0.82, lw * 0.5, boot);
    head(g, o, hx0, hy0, o.hr || H * 0.16);
    if (o.extra) o.extra(g, hx0, hy0, sy, hy);
    const hx = bw * 0.78 + sw * 2.5, handY = sy + H * 0.25;
    tube(g, bw * 0.55, sy + 2, hx, handY, aw, o.skin);                                  // 前臂
    weapon(g, o.weapon, hx, handY, o.ws || 1);
    if (o.pauldron) {
      ball(g, -bw * 0.6, sy + 1, bw * 0.55, bw * 0.5, o.pauldron);
      ball(g, bw * 0.62, sy + 1, bw * 0.62, bw * 0.56, o.pauldron);
      plate(g, [bw * 0.5, sy - bw * 0.4, bw * 0.78, sy - bw * 1.05, bw * 0.88, sy - bw * 0.3], '#e6dfc8');
    }
  }

  const ORC = '#6f9a3c';
  regUnit('grunt', 'grunt', 46, 52, 23, 48, 4, function (g, f) {
    humanoid(g, { h: 40, bw: 9.5, skin: ORC, armor: '#7a5a34', cloth: '#5a3a22', pauldron: '#8d949e', helm: '#6f7782', head: 'orc', eye: '#ff3a1a', weapon: 'axe', belt: '#3a2a1a' }, f);
  });
  regUnit('ogre', 'ogre', 62, 66, 30, 62, 4, function (g, f) {
    humanoid(g, { h: 56, bw: 15, skin: '#c9a574', belly: '#d8b888', cloth: '#6a4a2a', belt: '#3a2a1a', head: 'ogre', hr: 7.5, weapon: 'club', legW: 7, armW: 6, stride: 4 }, f);
  });
  regUnit('shaman', 'shaman', 48, 58, 23, 54, 4, function (g, f) {
    humanoid(g, { h: 42, bw: 9, skin: ORC, armor: '#2f5f9a', cloth: '#274a7a', leg: '#274a7a', head: 'orc', eye: '#7fe0ff', weapon: 'staff', hr: 6.6,
      extra: function (g, x, y) { // 羽冠
        plate(g, [x - 5, y - 3, x - 9, y - 15, x - 3, y - 9], '#c0392b');
        plate(g, [x - 2, y - 5, x - 2, y - 18, x + 2, y - 8], '#e8e2cf');
        plate(g, [x + 1, y - 5, x + 7, y - 15, x + 4, y - 6], '#c0392b');
      } }, f);
  });
  regUnit('sapper', 'sapper', 50, 52, 24, 48, 4, function (g, f) {
    humanoid(g, { h: 34, bw: 8, skin: '#8aa83a', armor: '#7a5a34', cloth: '#4a3a22', head: 'goblin', eye: '#ffe04a', hr: 6.2, weapon: 'none',
      back: function (g, sy) { // 背上的炸药桶
        tube(g, -9, sy - 3, -9, sy + 12, 9, '#8a5a2c');
        tube(g, -14, sy + 1, -4, sy + 1, 1.6, '#3a3d44', { cap: 'butt' });
        tube(g, -14, sy + 8, -4, sy + 8, 1.6, '#3a3d44', { cap: 'butt' });
        tube(g, -9, sy - 3, -11, sy - 9, 1.2, '#d8d2c0');
        glow(g, -11, sy - 10, 6, 'rgba(255,170,50,0.95)'); dot(g, -11, sy - 10, 1.4, '#fff3a0');
      },
      extra: function (g, x, y) { // 护目镜
        tube(g, x - 1, y - 2, x + 6, y - 2, 2.2, '#3a3d44', { cap: 'butt' });
        dot(g, x + 4, y - 2, 1.6, '#9fe8ff');
      } }, f);
  });
  regUnit('assassin', 'assassin', 48, 54, 23, 50, 4, function (g, f) {
    humanoid(g, { h: 40, bw: 8, skin: '#3a3a52', armor: '#2c2c40', cloth: '#1e1e2c', leg: '#1e1e2c', cape: '#26263c', head: 'hood', weapon: 'dagger' }, f);
  });
  regUnit('knight', 'knight', 56, 62, 27, 58, 4, function (g, f) {
    humanoid(g, { h: 48, bw: 10.5, skin: '#3d4150', armor: '#4d5268', cloth: '#2a2c3c', leg: '#34384a', cape: '#3a2a5a', pauldron: '#5a6078', head: 'knight', weapon: 'sword', legW: 5, armW: 4.4, belt: '#c8a23a' }, f);
  });
  regUnit('doom', 'doom', 116, 108, 54, 100, 4, function (g, f) {
    humanoid(g, { h: 84, bw: 20, skin: '#b23c26', armor: '#8a2a1c', cloth: '#3a1a14', leg: '#7a2418', pauldron: '#4a2a22', head: 'demon', hr: 12, weapon: 'flame', ws: 1.7,
      legW: 8, armW: 7.5, stride: 6, belt: '#1a1210',
      back: function (g, sy, hy, sw) { // 恶魔双翼
        const fl = sw * 4;
        plate(g, [-6, sy - 4, -46, sy - 30 + fl, -50, sy - 6 + fl, -36, sy + 4 + fl, -28, hy + 6, -14, hy - 2], '#5a1a12');
        plate(g, [-6, sy - 4, -46, sy - 30 + fl, -34, sy - 8 + fl, -16, sy + 2], '#7a2a1c', { line: false });
      } }, f);
  });

  /* ---------- 狼骑兵 ---------- */
  regUnit('raider', 'raider', 64, 58, 30, 54, 4, function (g, f) {
    const ph = f / 4 * 6.2832, sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 1.2, fur = '#6a625c';
    tube(g, -17, -15, -25, -11 + sw * 2, 3, tone(fur, -0.2));                           // 尾
    tube(g, -11, -13, -13 - sw * 4, -1.6, 3.6, tone(fur, -0.3));
    tube(g, 10, -13, 12 - sw * 4, -1.6, 3.6, tone(fur, -0.3));
    ball(g, 0, -14 - bob, 18, 8.5, fur);
    tube(g, -8, -12, -9 + sw * 4, -1.6, 3.8, fur);
    tube(g, 7, -12, 8 + sw * 4, -1.6, 3.8, fur);
    ball(g, 18, -20 - bob, 7.5, 6.5, fur);
    plate(g, [19, -23 - bob, 29, -19 - bob, 20, -15 - bob], tone(fur, 0.18));
    plate(g, [13, -24 - bob, 15, -32 - bob, 19, -25 - bob], tone(fur, -0.15));
    dot(g, 21.5, -22 - bob, 1.2, '#ffb02e');
    g.save(); g.translate(-2, -20 - bob);                                                 // 骑手
    ball(g, 0, -8, 6.5, 8, '#7a5a34');
    tube(g, 3, -12, 11, -6, 3.2, ORC);
    tube(g, -1, -2, 24, -22, 1.8, '#6b4a26');                                            // 长矛
    plate(g, [22, -23, 30, -28, 26, -19], '#c8d0da');
    head(g, { head: 'orc', skin: ORC, helm: '#6f7782', eye: '#ff3a1a' }, 2.5, -18, 5.2);
    g.restore();
  });

  /* ---------- 石像鬼（2 帧振翅） ---------- */
  regUnit('bat', 'bat', 68, 52, 34, 40, 2, function (g, f) {
    const up = f === 0 ? -1 : 1, stone = '#7b6a8c';
    for (const s of [-1, 1]) {
      plate(g, [s * 4, -11, s * 30, -24 + up * 9, s * 32, -6 + up * 5, s * 22, -4 + up * 3, s * 15, 1, s * 5, -2], tone(stone, s < 0 ? -0.08 : -0.32));
      tube(g, s * 4, -11, s * 30, -24 + up * 9, 1.6, tone(stone, 0.2));
    }
    tube(g, 0, -8, -3, 5, 2.2, tone(stone, -0.2));
    ball(g, 0, -12, 8, 9.5, stone);
    tube(g, -3, -4, -4, 4, 2.6, tone(stone, -0.25)); tube(g, 3, -4, 4, 4, 2.6, stone);
    ball(g, 3, -24, 5.5, 5.5, stone);
    tube(g, 0, -28, -4, -36, 1.8, '#3a3040'); tube(g, 5, -28, 9, -36, 1.8, '#3a3040');
    dot(g, 5.5, -25, 1.4, '#ff5a2a');
  });

  /* ---------- 软泥怪（2 帧蠕动） ---------- */
  function slime(sz) {
    return function (g, f) {
      const sq = f === 1 ? 0.84 : 1, w = 16 * sz * (2 - sq), h = 13 * sz * sq;
      ball(g, 0, -h + 1, w, h, '#4fb85a', { hi: 0.62, lo: -0.5 });
      ball(g, -w * 0.3, -h * 1.45, w * 0.42, h * 0.3, '#c4ffc9', { line: false, hi: 0.85 });
      ball(g, w * 0.15, -h * 0.8, w * 0.4, h * 0.45, '#2f7a3a', { line: false });
      dot(g, w * 0.48, -h * 1.0, 2.1 * sz, '#10200f'); dot(g, w * 0.12, -h * 1.06, 2.1 * sz, '#10200f');
    };
  }
  regUnit('slime', 'slime', 50, 46, 25, 42, 2, slime(1.15));
  regUnit('mslime', 'slime', 32, 30, 16, 27, 2, slime(0.7));

  /* WC3 MDX 预渲染：走 / 攻击 / 死亡三行各 8 帧，全部来自源数据清单 */
  TD.WC3_ENEMY_ORDER.forEach(function (key) {
    const d = TD.WC3_ENEMIES[key];
    const assetKey = d.assetKey || key;
    const size = Math.max(40, Math.min(120, d.r * 3.1 + (d.boss ? 18 : 6))) * (key === 'harpy' ? 1.3 : 1);
    regUnitAnim(key, assetKey, size, size);
  });
};

