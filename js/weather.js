'use strict';
/* ============ WC3 官方天气层：云、日光、雨、雪、闪电 ============ */
TD.Weather = (function () {
  const MODES = ['day', 'sunset', 'rain', 'snow', 'hurricane'];
  const state = {
    mode: 'day',
    target: 'day',
    manual: false,
    locked: false,
    seed: 0,
    tier: 1,
    drawCount: 0,
    flash: 0,
    nextFlash: 0,
    weights: { day: 1, sunset: 0, rain: 0, snow: 0 }
  };

  const rainDrops = [];
  const snowFlakes = [];
  const loops = {
    rain: null,
    wind: null
  };

  function weightsForTier(tier) {
    const t = Math.max(1, Math.min(TD.TIER_MAX || 5, tier || state.tier || 1));
    if (t === 4) return { day: 35, sunset: 21, rain: 23, snow: 18, hurricane: 3 };
    if (t === 5) return { day: 27, sunset: 20, rain: 27, snow: 22, hurricane: 4 };
    const n = t - 1;
    return { day: 58 - 7 * n, sunset: 25 - n, rain: 11 + 4 * n, snow: 6 + 4 * n, hurricane: 0 };
  }
  function modeForWave(wave, tier) {
    const block = Math.floor(Math.max(0, wave) / 3);
    const t = Math.max(1, Math.min(TD.TIER_MAX || 5, tier || state.tier || 1));
    const seed = (7919 * (state.seed + 1) + 104729 * block + 7919 * t) >>> 0;
    const rng = tdRng(seed);
    const weights = weightsForTier(t);
    let total = 0;
    MODES.forEach(function (m) { total += weights[m]; });
    let r = rng() * total;
    for (const m of MODES) {
      r -= weights[m];
      if (r < 0) return m;
    }
    return MODES[MODES.length - 1];
  }

  function ensureLoop(name) {
    if (loops[name]) return loops[name];
    const src = name === 'rain' ? 'assets/sfx/weather-rainLoop.wav' : 'assets/sfx/weather-windLoop.wav';
    const a = new Audio(src);
    a.loop = true;
    a.preload = 'auto';
    a.volume = 0;
    loops[name] = a;
    return a;
  }

  function loadLoop(name) {
    return new Promise(function (resolve) {
      const a = ensureLoop(name);
      let done = false;
      const finish = function () { if (!done) { done = true; resolve(); } };
      a.addEventListener('canplaythrough', finish, { once: true });
      a.addEventListener('error', finish, { once: true });
      setTimeout(finish, 5000);
    });
  }

  function setLoop(name, volume) {
    const a = ensureLoop(name);
    const muted = TD.audio && TD.audio.isMuted && TD.audio.isMuted();
    const target = muted ? 0 : volume;
    a.volume = target;
    if (target > 0.01) {
      const p = a.play();
      if (p && p.catch) p.catch(function () {});
    } else if (!a.paused) {
      a.pause();
    }
  }

  function setMode(mode, immediate, locked) {
    if (MODES.indexOf(mode) < 0) return;
    state.target = mode;
    state.manual = !!locked;
    state.locked = !!locked;
    if (immediate) {
      MODES.forEach(function (m) { state.weights[m] = m === mode ? 1 : 0; });
      state.mode = mode;
    }
  }

  function release() {
    state.manual = false;
    state.locked = false;
  }

  function seedParticles() {
    rainDrops.length = 0;
    snowFlakes.length = 0;
    for (let i = 0; i < 170; i++) {
      rainDrops.push({
        x: Math.random() * 1600,
        y: Math.random() * 1000,
        speed: 780 + Math.random() * 360,
        alpha: 0.24 + Math.random() * 0.32,
        scale: 0.65 + Math.random() * 0.55
      });
    }
    for (let i = 0; i < 120; i++) {
      snowFlakes.push({
        x: Math.random() * 1600,
        y: Math.random() * 1000,
        speed: 42 + Math.random() * 68,
        phase: Math.random() * 6.2832,
        alpha: 0.34 + Math.random() * 0.38,
        scale: 0.55 + Math.random() * 0.75,
        spin: (Math.random() - 0.5) * 1.6
      });
    }
  }

  function effects() {
    return TD.WEATHER_EFFECTS[state.mode] || TD.WEATHER_EFFECTS.day;
  }

  function update(dt, now, wave, tier) {
    if (tier) state.tier = tier;
    if (!state.locked) state.target = modeForWave(wave, state.tier);

    MODES.forEach(function (m) {
      const target = m === state.target ? 1 : 0;
      const w = state.weights[m] + (target - state.weights[m]) * Math.min(1, dt / 1.25);
      state.weights[m] = Math.max(0, Math.min(1, w));
    });
    state.mode = state.target;

    const w = state.weights;
    const rainBoost = 1 + w.hurricane * 0.45;
    const windX = w.rain * 0.24 + w.hurricane * 0.72;
    const stormStrength = Math.max(w.rain, w.hurricane);
    const stormyMode = state.mode === 'rain' || state.mode === 'hurricane';
    const stormActive = stormyMode && w.snow < 0.15;
    if (stormActive && (w.rain > 0.02 || w.hurricane > 0.02)) {
      for (const p of rainDrops) {
        p.y += p.speed * rainBoost * dt;
        p.x += p.speed * windX * dt;
        if (p.y > 1050) { p.y -= 1080; p.x = Math.random() * 1600; }
      }
    }
    if (w.snow > 0.02) {
      for (const p of snowFlakes) {
        p.y += p.speed * dt;
        p.phase += dt * 1.1;
        p.x += Math.sin(p.phase) * 18 * dt;
        if (p.y > 1050) { p.y -= 1080; p.x = Math.random() * 1600; }
      }
    }

    const audioTime = now || performance.now() / 1000;
    if (stormActive && stormStrength > 0.25 && audioTime >= state.nextFlash) {
      state.flash = 1;
      state.nextFlash = audioTime + (state.mode === 'hurricane' ? 2.2 + Math.random() * 2.8 : 5 + Math.random() * 8);
      TD.audio.play('weatherLightning');
      setTimeout(function () { TD.audio.play('weatherThunder'); }, 260);
    }
    if (state.flash > 0 && !stormActive) state.flash = 0;
    else if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 1.8);

    setLoop('rain', stormActive ? (w.rain + w.hurricane) * 0.18 : 0);
    setLoop('wind', Math.max(w.day * 0.025, w.sunset * 0.075, w.snow * 0.13, stormActive ? Math.max(w.rain * 0.055, w.hurricane * 0.22) : 0));
  }

  function render(ctx, t, view) {
    const w = state.weights;
    const clouds = TD.ASSETS && TD.ASSETS.getWeather('clouds');
    const sunray = TD.ASSETS && TD.ASSETS.getWeather('sunray');
    const rain = TD.ASSETS && TD.ASSETS.getWeather('rain');
    const snow = TD.ASSETS && TD.ASSETS.getWeather('snow');
    const lightning = TD.ASSETS && TD.ASSETS.getWeather('lightning');
    const vw = view.w, vh = view.h;
    const stormStrength = Math.max(w.rain, w.hurricane);
    const stormyMode = state.mode === 'rain' || state.mode === 'hurricane';
    const stormActive = stormyMode && w.snow < 0.15;

    ctx.save();

    /* 天气只覆盖战场地形，禁止云/雨/雪漂到缩放后的黑色画布边缘 */
    const cam = TD.UI && TD.UI.cam;
    if (cam) {
      const zoom = cam.zoom || 1;
      const mapX = -cam.x * zoom;
      const mapY = -cam.y * zoom;
      const mapW = TD.WORLD_W * zoom;
      const mapH = TD.WORLD_H * zoom;
      const clipX = Math.max(0, mapX);
      const clipY = Math.max(0, mapY);
      const clipW = Math.min(vw, mapX + mapW) - clipX;
      const clipH = Math.min(vh, mapY + mapH) - clipY;
      if (clipW <= 0 || clipH <= 0) {
        ctx.restore();
        state.drawCount++;
        return;
      }
      ctx.beginPath();
      ctx.rect(clipX, clipY, clipW, clipH);
      ctx.clip();
    }

    ctx.globalCompositeOperation = 'source-over';

    const cloudStrength = w.rain + w.hurricane;
    if (clouds && stormActive && cloudStrength > 0.02) {
      const cw = clouds.width || 256, ch = clouds.height || 256;
      const cloudSpeed = 14 + w.hurricane * 46;
      const ox = (t * cloudSpeed) % cw, oy = (t * (4 + w.hurricane * 16)) % ch;
      ctx.globalAlpha = Math.min(0.78, w.rain * 0.34 + w.hurricane * 0.58);
      for (let y = -ch; y < vh + ch; y += ch) {
        for (let x = -cw; x < vw + cw; x += cw) {
          ctx.drawImage(clouds, x - ox, y - oy, cw, ch);
        }
      }
    }

    if (sunray && (w.day > 0.02 || w.sunset > 0.02)) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = w.day * 0.16 + w.sunset * 0.28;
      ctx.save();
      ctx.translate(vw * 0.78, vh * 0.12);
      ctx.rotate(t * 0.05);
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate(i * 0.42);
        ctx.drawImage(sunray, -46, -46, 92, 92);
        ctx.restore();
      }
      ctx.restore();
    }

    if (w.sunset > 0.02) {
      const g = ctx.createLinearGradient(0, 0, vw * 0.3, vh);
      g.addColorStop(0, 'rgba(255,132,48,' + (w.sunset * 0.18) + ')');
      g.addColorStop(0.55, 'rgba(255,184,84,' + (w.sunset * 0.08) + ')');
      g.addColorStop(1, 'rgba(72,32,20,' + (w.sunset * 0.24) + ')');
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, vw, vh);
    }

    const rainStrength = Math.max(w.rain, w.hurricane);
    if (rain && stormActive && rainStrength > 0.02) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(28,42,62,' + Math.min(0.45, rainStrength * (0.28 + w.hurricane * 0.14)) + ')';
      ctx.fillRect(0, 0, vw, vh);
      if (w.hurricane > 0.05) {
        ctx.globalAlpha = 0.10 * w.hurricane;
        ctx.strokeStyle = 'rgba(190,215,240,0.85)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 16; i++) {
          const y = ((i * 137 + t * 920) % (vh + 140)) - 70;
          const x = ((i * 311 + t * 1700) % (vw + 280)) - 140;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 82, y + 20);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      for (const p of rainDrops) {
        ctx.globalAlpha = p.alpha * rainStrength;
        ctx.save();
        ctx.translate((p.x % (vw + 80)) - 40, (p.y % (vh + 80)) - 40);
        ctx.rotate(0.23 + w.hurricane * 0.38);
        ctx.drawImage(rain, -10 * p.scale, -5 * p.scale, 20 * p.scale, 10 * p.scale);
        ctx.restore();
      }
    }

    if (snow && w.snow > 0.02) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(190,214,238,' + (w.snow * 0.18) + ')';
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalAlpha = 1;
      for (const p of snowFlakes) {
        ctx.globalAlpha = p.alpha * w.snow;
        const x = (p.x % (vw + 40)) - 20;
        const y = (p.y % (vh + 40)) - 20;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase * p.spin);
        ctx.drawImage(snow, -7 * p.scale, -7 * p.scale, 14 * p.scale, 14 * p.scale);
        ctx.restore();
      }
    }

    if (lightning && state.flash > 0.01 && stormStrength > 0.1 && stormActive) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = state.flash * 0.72;
      const lw = 150 + state.flash * 110;
      const x = vw * 0.58 - lw / 2;
      ctx.drawImage(lightning, x, 0, lw, vh);
      ctx.fillStyle = 'rgba(160,188,255,' + (state.flash * 0.10) + ')';
      ctx.fillRect(0, 0, vw, vh);
    }

    ctx.globalAlpha = 1;
    ctx.restore();
    state.drawCount++;
  }

  seedParticles();

  return {
    state: state,
    modeForWave: modeForWave,
    weightsForTier: weightsForTier,
    effects: effects,
    setMode: setMode,
    release: release,
    load: function () { return Promise.all([loadLoop('rain'), loadLoop('wind')]); },
    ready: function (name) { const a = loops[name]; return !!a && a.readyState >= 2; },
    update: update,
    render: render,
    reset: function (seed, tier) {
      state.seed = seed || 0;
      state.tier = tier || 1;
      state.manual = false;
      state.locked = false;
      state.target = modeForWave(0, state.tier);
      state.mode = state.target;
      state.flash = 0;
      state.nextFlash = 0;
      MODES.forEach(function (m) { state.weights[m] = m === state.target ? 1 : 0; });
      seedParticles();
      setLoop('rain', 0);
      setLoop('wind', 0);
    }
  };
})();
