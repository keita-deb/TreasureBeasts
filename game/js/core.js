'use strict';
/* 共通ユーティリティ・入力・サウンド */
const TB = window.TB = {};

TB.W = 960; TB.H = 540; TB.GROUND = 470;

TB.rand = (a, b) => a + Math.random() * (b - a);
TB.irand = (a, b) => Math.floor(TB.rand(a, b + 1));
TB.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
TB.pick = arr => arr[Math.floor(Math.random() * arr.length)];
TB.shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
TB.sample = (arr, n) => TB.shuffle(arr).slice(0, n);
/* 矩形は {x,y,w,h}（x,y は左上） */
TB.overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/* ---------- 入力 ---------- */
TB.input = (() => {
  const map = {
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyJ: 'main', KeyK: 'sub', ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyL: 'skill', Escape: 'menu', KeyS: 'down', ArrowDown: 'down'
  };
  const held = {}, pressed = {};
  window.addEventListener('keydown', e => {
    const k = map[e.code];
    if (!k) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!held[k]) pressed[k] = true;
    held[k] = true;
    TB.audio.unlock();
  });
  window.addEventListener('keyup', e => { const k = map[e.code]; if (k) held[k] = false; });
  window.addEventListener('blur', () => { for (const k in held) held[k] = false; });
  return {
    held, pressed,
    flush() { for (const k in pressed) delete pressed[k]; }
  };
})();

/* ---------- サウンド（WebAudioで合成。音声ファイル不要） ---------- */
TB.audio = (() => {
  let ctx = null, master = null, bgmTimer = null, step = 0, muted = false;
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(freq, dur, type = 'square', vol = 0.12, slide = 0, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur);
  }
  const sfx = {
    jump: () => tone(330, .14, 'sine', .15, 260),
    swing: () => tone(520, .07, 'triangle', .09, -300),
    shoot: () => tone(760, .08, 'square', .05, -420),
    hit: () => tone(190, .08, 'square', .09, -110),
    boom: () => { tone(110, .25, 'sawtooth', .14, -70); tone(70, .3, 'square', .08, -30); },
    hurt: () => tone(240, .22, 'sawtooth', .16, -180),
    dash: () => tone(280, .1, 'sine', .1, 420),
    coin: () => { tone(988, .06, 'square', .05); tone(1319, .12, 'square', .05, 0, .06); },
    get: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .16, 'triangle', .14, 0, i * .07)),
    die: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .3, 'triangle', .16, 0, i * .18))
  };
  /* 簡単なループBGM。ワールドごとに調が変わる */
  function bgm(root) {
    clearInterval(bgmTimer);
    bgmTimer = null;
    if (!root) return;
    const scale = [0, 4, 7, 9, 12, 9, 7, 4, 2, 5, 9, 12, 7, 11, 14, 11];
    step = 0;
    bgmTimer = setInterval(() => {
      const n = scale[step % scale.length];
      tone(root * Math.pow(2, n / 12), .18, 'triangle', .035);
      if (step % 4 === 0) tone(root / 2 * Math.pow(2, scale[step % 16] / 12), .35, 'sine', .06);
      step++;
    }, 210);
  }
  return {
    unlock, bgm,
    play(n) { if (sfx[n]) sfx[n](); },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : .5; return muted; },
    get muted() { return muted; }
  };
})();
