'use strict';
/* ============ WC3 原始音效 + WebAudio 合成音兜底 ============ */
TD.audio = (function () {
  let ctx = null, master = null, muted = false;
  const last = {};
  const pools = {}, cursors = {};

  const FILES = {
    arrow: 'assets/sfx/guard-launch.wav',
    guardHit: 'assets/sfx/guard-hit.wav',
    shell: 'assets/sfx/cannon-launch.wav',
    cannon: 'assets/sfx/cannon-launch.wav',
    cannonHit: 'assets/sfx/cannon-hit.wav',
    frost: 'assets/sfx/frost-launch.wav',
    frostHit: 'assets/sfx/frost-hit.wav',
    arcane: 'assets/sfx/arcane.wav',
    chain: 'assets/sfx/chain.wav',
    dalaran: 'assets/sfx/dalaran-launch.wav', dalaranHit: 'assets/sfx/dalaran-hit.wav',
    boulder: 'assets/sfx/boulder-launch.wav', boulderHit: 'assets/sfx/boulder-hit.wav',
    flame: 'assets/sfx/flame-launch.wav', flameHit: 'assets/sfx/flame-hit.wav',
    energy: 'assets/sfx/energy-launch.wav', energyHit: 'assets/sfx/energy-hit.wav',
    death: 'assets/sfx/death-launch.wav', deathHit: 'assets/sfx/death-hit.wav',
    weatherThunder: 'assets/sfx/weather-thunder.wav',
    weatherLightning: 'assets/sfx/weather-lightning.wav',
    skillFrostNova: 'assets/sfx/skill-frost-nova.wav',
    skillFlameStrike: 'assets/sfx/skill-flame-strike.wav',
    skillShockwave: 'assets/sfx/skill-shockwave.wav',
    skillDeathCoil: 'assets/sfx/skill-death-coil.wav',
    skillManaBurn: 'assets/sfx/skill-mana-burn.wav',
    skillLightningBolt: 'assets/sfx/skill-lightning-bolt.wav',
    skillOverload: 'assets/sfx/skill-overload.wav'
  };
  TD.WC3_ENEMY_ORDER.forEach(function (key) {
    const assetKey = TD.WC3_ENEMIES[key].assetKey || key;
    FILES['attack:' + key] = 'assets/sfx/attack-' + assetKey + '.wav';
    FILES['death:' + key] = 'assets/sfx/death-' + assetKey + '.wav';
  });
  const VOLUME = {
    arrow: 0.55, guardHit: 0.45, shell: 0.62, cannon: 0.62, cannonHit: 0.58,
    frost: 0.58, frostHit: 0.5, arcane: 0.48, chain: 0.55,
    dalaran: 0.52, dalaranHit: 0.44, boulder: 0.6, boulderHit: 0.56,
    flame: 0.5, flameHit: 0.44, energy: 0.46, energyHit: 0.42, death: 0.5, deathHit: 0.44,
    weatherThunder: 0.42, weatherLightning: 0.38
  };
  Object.keys(FILES).forEach(function (name) {
    if (name.indexOf('attack:') === 0) VOLUME[name] = 0.4;
  });

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  }

  function preloadOne(name) {
    const src = FILES[name];
    if (!src) return Promise.resolve();
    return new Promise(function (resolve) {
      let done = false;
      function finish() {
        if (done) return;
        done = true;
        resolve();
      }
      pools[name] = [];
      for (let i = 0; i < 3; i++) {
        const a = new Audio(src);
        a.preload = 'auto';
        a.volume = VOLUME[name] || 0.5;
        a.addEventListener('canplaythrough', finish, { once: true });
        a.addEventListener('error', finish, { once: true });
        pools[name].push(a);
        a.load();
      }
      setTimeout(finish, 5000);
    });
  }

  function playFile(name) {
    const pool = pools[name];
    if (!pool || pool.length === 0 || pool.some(function (a) { return a.error; })) return false;
    const i = cursors[name] || 0;
    cursors[name] = (i + 1) % pool.length;
    const a = pool[i];
    try {
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, cutoff, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff || 800;
    const g = ctx.createGain(); g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const SFX = {
    dalaran: function () { tone(620, 0.12, 'triangle', 0.2, 940); },
    dalaranHit: function () { tone(820, 0.08, 'triangle', 0.15, 520); },
    boulder: function () { noise(0.3, 0.45, 500); tone(90, 0.2, 'sine', 0.35, 42); },
    boulderHit: function () { noise(0.34, 0.45, 650); },
    flame: function () { noise(0.24, 0.3, 1800); tone(320, 0.2, 'sawtooth', 0.16, 130); },
    flameHit: function () { noise(0.2, 0.28, 1500); },
    energy: function () { tone(880, 0.16, 'sine', 0.18, 1420); },
    energyHit: function () { tone(1200, 0.1, 'sine', 0.14, 800); },
    death: function () { tone(220, 0.2, 'sawtooth', 0.18, 90); },
    deathHit: function () { tone(160, 0.14, 'sawtooth', 0.15, 70); },
    arrow: function () { noise(0.08, 0.24, 2600); tone(210, 0.09, 'sawtooth', 0.13, 520); tone(760, 0.06, 'triangle', 0.10, 380); },
    shell: function () { noise(0.32, 0.5, 420); tone(110, 0.22, 'sine', 0.4, 45); },
    cannon: function () { noise(0.32, 0.5, 420); tone(110, 0.22, 'sine', 0.4, 45); },
    arcane: function () { tone(520, 0.16, 'sine', 0.22, 1040); },
    frost: function () { tone(1500, 0.14, 'sine', 0.16, 700); },
    chain: function () { noise(0.16, 0.3, 3200); tone(1900, 0.09, 'sawtooth', 0.12, 300); },
    build: function () { noise(0.12, 0.35, 900); tone(180, 0.12, 'square', 0.2, 120); },
    upgrade: function () { tone(440, 0.1, 'triangle', 0.25); tone(660, 0.1, 'triangle', 0.25, null, 0.09); tone(880, 0.18, 'triangle', 0.25, null, 0.18); },
    sell: function () { tone(1200, 0.07, 'square', 0.15); tone(1600, 0.1, 'square', 0.15, null, 0.07); },
    coin: function () { tone(1500, 0.05, 'square', 0.08); },
    horn: function () { tone(147, 0.55, 'sawtooth', 0.3); tone(220, 0.75, 'sawtooth', 0.3, null, 0.5); },
    leak: function () { tone(220, 0.3, 'sawtooth', 0.3, 90); },
    bash: function () { noise(0.14, 0.45, 520); tone(92, 0.12, 'sine', 0.38, 48); },
    error: function () { tone(140, 0.14, 'square', 0.18); },
    win: function () { [392, 494, 587, 784].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.3, null, i * 0.16); }); },
    lose: function () { [330, 262, 196, 131].forEach(function (f, i) { tone(f, 0.45, 'sawtooth', 0.28, null, i * 0.22); }); },
    click: function () { tone(700, 0.04, 'square', 0.1); }
  };
  const GAP = {
    arrow: 0.06, shell: 0.09, cannon: 0.09, arcane: 0.07, frost: 0.08, chain: 0.08,
    dalaran: 0.07, dalaranHit: 0.05, boulder: 0.1, boulderHit: 0.09,
    flame: 0.08, flameHit: 0.07, energy: 0.07, energyHit: 0.05, death: 0.09, deathHit: 0.07,
    guardHit: 0.05, cannonHit: 0.08, frostHit: 0.08, coin: 0.08, leak: 0.2,
    skillFrostNova: 0.45, skillFlameStrike: 0.5, skillShockwave: 0.5, skillDeathCoil: 0.45,
    skillManaBurn: 0.4, skillLightningBolt: 0.4, skillOverload: 0.4
  };
  Object.keys(FILES).forEach(function (name) {
    if (name.indexOf('attack:') === 0) GAP[name] = 0.12;
  });

  return {
    load: function () { return Promise.all(Object.keys(FILES).map(preloadOne)); },
    play: function (name) {
      if (muted) return;
      const now = ensure() ? ctx.currentTime : performance.now() / 1000;
      const gap = GAP[name] || 0.035;
      if (last[name] !== undefined && now - last[name] < gap) return;
      last[name] = now;
      if (playFile(name)) return;
      if (!SFX[name] || !ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      try { SFX[name](); } catch (e) { /* 忽略音频异常 */ }
    },
    ready: function (name) {
      const pool = pools[name];
      return !!(pool && pool.length > 0 && pool.some(function (a) { return !a.error && a.readyState >= 2; }));
    },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    unlock: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
  };
})();
