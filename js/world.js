'use strict';
/* ============ 地图：网格、多条路径、装饰、地形预渲染 ============ */
TD.World = (function () {
  const T = TD.TILE, COLS = TD.COLS, ROWS = TD.ROWS;
  const FREE = 0, PATH = 1, DECO = 2, BUILT = 3;
  const grid = new Uint8Array(COLS * ROWS);
  const deco = [];
  const state = { map: null, th: null, paths: [], portals: [], thCenter: { x: 0, y: 0 } };
  let terrain = null;
  const mini = { scale: 0, offX: 0, offY: 0, img: null };

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const idx = (tx, ty) => ty * COLS + tx;
  const inside = (tx, ty) => tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS;

  function init(map) {
    state.map = map;
    state.th = map.th;
    state.paths = map.paths.map(TD.buildPath);
    state.thCenter = { x: (map.th.tx + map.th.w / 2) * T, y: (map.th.ty + map.th.h / 2) * T };
    state.portals = state.paths.map(function (p) {
      const a = p.pts[0];
      return { x: Math.max(22, Math.min(TD.WORLD_W - 22, a.x)), y: Math.max(22, Math.min(TD.WORLD_H - 22, a.y)) };
    });
    grid.fill(FREE); deco.length = 0;

    for (const path of state.paths) {
      for (const s of path.segs) {
        const x1 = Math.floor(s.a.x / T), y1 = Math.floor(s.a.y / T);
        const x2 = Math.floor(s.b.x / T), y2 = Math.floor(s.b.y / T);
        const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
        let x = x1, y = y1;
        while (true) {
          if (inside(x, y)) grid[idx(x, y)] = PATH;
          if (x === x2 && y === y2) break;
          if (x !== x2) x += dx; else y += dy;
        }
      }
    }
    const th = map.th;
    for (let y = th.ty; y < th.ty + th.h; y++)
      for (let x = th.tx; x < th.tx + th.w; x++) grid[idx(x, y)] = BUILT;

    // 森林与岩石（种子固定，保证同一张图布局一致）
    const r = rng(20240607 + map.paths.length * 977);
    let tries = 0, clusters = 0;
    while (clusters < 26 && tries++ < 800) {
      const cx = 1 + Math.floor(r() * (COLS - 2)), cy = 1 + Math.floor(r() * (ROWS - 2));
      if (grid[idx(cx, cy)] !== FREE) continue;
      const isRock = r() < 0.22, n = 2 + Math.floor(r() * 5);
      let x = cx, y = cy;
      for (let i = 0; i < n; i++) {
        if (inside(x, y) && grid[idx(x, y)] === FREE) {
          grid[idx(x, y)] = DECO;
          deco.push({ kind: isRock ? 'rock' : 'tree', x: x * T + T / 2 + (r() - 0.5) * 8, y: y * T + T / 2 + (r() - 0.5) * 8, seed: Math.floor(r() * 1000), s: 0.9 + r() * 0.35 });
        }
        const d = Math.floor(r() * 4);
        x += [1, -1, 0, 0][d]; y += [0, 0, 1, -1][d];
      }
      clusters++;
    }
    render(r);
  }

  function render(r) {
    terrain = document.createElement('canvas');
    terrain.width = TD.WORLD_W; terrain.height = TD.WORLD_H;
    const g = terrain.getContext('2d');
    // 官方实心地面贴图：只使用完全无透明孔的材质
    const opaquePattern = (key, sx, sy) => {
      const img = TD.ASSETS && TD.ASSETS.getTerrain(key);
      if (!img) return null;
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      const cg = c.getContext('2d');
      cg.drawImage(img, 0, 0);
      const p = g.createPattern(c, 'repeat');
      if (p && typeof DOMMatrix === 'function' && p.setTransform) {
        p.setTransform(new DOMMatrix([sx, 0, 0, sy, 0, 0]));
      }
      return p;
    };
    const ground = opaquePattern('grass', 0.5, 0.5);
    const road = opaquePattern('dirt', 0.5, 0.5);
    const plaza = opaquePattern('plaza', 0.5, 0.5);

    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.fillStyle = ground || '#4a3a28';
    g.fillRect(0, 0, terrain.width, terrain.height);

    const roads = () => {
      for (const path of state.paths) {
        g.beginPath(); g.moveTo(path.pts[0].x, path.pts[0].y);
        for (let i = 1; i < path.pts.length; i++) g.lineTo(path.pts[i].x, path.pts[i].y);
        g.stroke();
      }
    };
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (road) {
      g.strokeStyle = road;
      g.lineWidth = T * 1.25;
      roads();
      g.strokeStyle = 'rgba(24,18,12,0.28)';
      g.lineWidth = 2;
      roads();
    }

    // 王城广场
    const c = state.thCenter;
    if (plaza) {
      g.save();
      g.fillStyle = plaza;
      g.beginPath(); g.ellipse(c.x, c.y, T * 2.6, T * 2.4, 0, 0, 6.283); g.fill();
      g.restore();
      g.strokeStyle = 'rgba(34,28,18,0.45)'; g.lineWidth = 3;
      g.beginPath(); g.ellipse(c.x, c.y, T * 2.6, T * 2.4, 0, 0, 6.283); g.stroke();
    } else {
      g.fillStyle = '#7a6340'; g.beginPath(); g.ellipse(c.x, c.y, T * 2.5, T * 2.3, 0, 0, 6.283); g.fill();
      g.strokeStyle = '#2c2214'; g.lineWidth = 2; g.stroke();
    }

    // 装饰
    deco.sort((a, b) => a.y - b.y);
    for (const d of deco) (d.kind === 'tree' ? TD.ART.tree : TD.ART.rock)(g, d.x, d.y, d.s, d.seed);

    // 轻微暗角，让画面焦点集中
    const v = g.createRadialGradient(terrain.width / 2, terrain.height / 2, terrain.height * 0.35, terrain.width / 2, terrain.height / 2, terrain.width * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = v; g.fillRect(0, 0, terrain.width, terrain.height);

    // 小地图底图
    const m = document.createElement('canvas'); m.width = 178; m.height = 178;
    const mg = m.getContext('2d');
    mini.scale = 178 / TD.WORLD_W;
    mini.offX = 0; mini.offY = (178 - TD.WORLD_H * mini.scale) / 2;
    mg.fillStyle = '#0b1409'; mg.fillRect(0, 0, 178, 178);
    mg.drawImage(terrain, mini.offX, mini.offY, TD.WORLD_W * mini.scale, TD.WORLD_H * mini.scale);
    mini.img = m;
  }

  return {
    FREE, PATH, DECO, BUILT, deco, mini, state,
    init,
    inside,
    get(tx, ty) { return inside(tx, ty) ? grid[idx(tx, ty)] : -1; },
    set(tx, ty, v) { if (inside(tx, ty)) grid[idx(tx, ty)] = v; },
    terrain() { return terrain; },
    get paths() { return state.paths; },
    get portals() { return state.portals; },
    get th() { return state.th; },
    get thCenter() { return state.thCenter; }
  };
})();
