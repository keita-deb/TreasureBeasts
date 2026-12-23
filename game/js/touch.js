'use strict';
/* スマホ用の画面ボタンと自動攻撃。PCでは何も表示しない */
TB.touch = (() => {
  const on = matchMedia('(pointer: coarse)').matches || /[?&]touch=1/.test(location.search);
  if (!on) return { on, update() {}, bind() {} };

  let G = null, layer = null, autoBtn = null;
  const pointers = new Map();   // pointerId -> {x,y}
  let active = new Set();

  const BUTTONS = [
    ['left', '◀'], ['right', '▶'], ['down', '▼'],
    ['jump', 'ジャンプ'], ['main', '攻撃'], ['sub', 'サブ'], ['dash', '回避'], ['skill', '能力'],
    ['menu', 'Ⅱ']
  ];

  /* 指の下にあるボタンをまとめて判定する（指をすべらせて左右を切り替えられる） */
  function sync() {
    const now = new Set();
    for (const p of pointers.values()) {
      const el = document.elementFromPoint(p.x, p.y);
      if (el && el.dataset.k) now.add(el.dataset.k);
    }
    for (const k of now) if (!active.has(k)) { TB.input.held[k] = true; TB.input.pressed[k] = true; }
    for (const k of active) if (!now.has(k)) TB.input.held[k] = false;
    active = now;
    layer.querySelectorAll('[data-k]').forEach(el => el.classList.toggle('press', now.has(el.dataset.k)));
  }
  function release() { if (pointers.size || active.size) { pointers.clear(); sync(); } }

  function label() { autoBtn.textContent = TB.save.data.auto ? '攻撃：自動' : '攻撃：手動'; }

  function bind(g) {
    G = g;
    document.body.classList.add('touch');
    layer = document.createElement('div');
    layer.id = 'touch';
    layer.innerHTML = BUTTONS.map(([k, t]) => `<div class="tb tb-${k}" data-k="${k}">${t}</div>`).join('') + '<button class="tb-auto"></button>';
    document.body.appendChild(layer);
    autoBtn = layer.querySelector('.tb-auto');
    label();
    autoBtn.addEventListener('click', () => { TB.save.data.auto = !TB.save.data.auto; TB.save.write(); label(); });

    const rotate = document.createElement('div');
    rotate.id = 'rotate';
    rotate.textContent = '📱↻ 画面を横向きにしてください';
    document.body.appendChild(rotate);

    layer.addEventListener('pointerdown', e => {
      TB.audio.unlock();
      if (!e.target.dataset.k) return;
      e.preventDefault();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      sync();
    });
    window.addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); sync(); } });
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => { if (pointers.delete(e.pointerId)) sync(); });
    window.addEventListener('pointerdown', () => TB.audio.unlock());
    window.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* 自動攻撃：射程に敵がいれば攻撃する。移動していないときは敵の方を向く */
  function autoAttack() {
    const p = G.player, px = p.x + p.w / 2, py = p.y + p.h / 2;
    let best = null, bd = 1e9;
    for (const e of G.enemies) {
      if (e.hp <= 0 || e.spawnT || e.faded) continue;
      const d = Math.hypot(e.x + e.w / 2 - px, e.y + e.h / 2 - py);
      if (d < bd) { bd = d; best = e; }
    }
    const held = TB.input.held;
    let main = false, sub = false;
    if (best) {
      const dx = best.x + best.w / 2 - px, side = Math.sign(dx) || 1;
      const gapX = Math.abs(dx) - best.w / 2;
      const gapY = Math.abs(best.y + best.h / 2 - py) - best.h / 2;
      const facing = held.left || held.right ? p.face === side : true;
      const w = TB.WEAPONS[G.run.main], size = G.run.treasures.includes('giant') ? 1.45 : 1;
      main = facing && gapX < w.range * size && gapY < w.height * size / 2;
      const s = G.run.sub;
      if (s === 'magic') sub = Math.abs(dx) < 420;
      else if (s === 'bomb') sub = gapX < 110 && gapY < 90;
      else sub = facing && gapX < 440 && gapY < 60;
      if ((main || sub) && !held.left && !held.right) p.face = side;
    }
    if (main) TB.input.pressed.main = true;
    if (sub) TB.input.pressed.sub = true;
  }

  function update() {
    const playing = G.state === 'play';
    layer.classList.toggle('show', playing);
    if (!playing) { release(); return; }
    if (window.innerHeight > window.innerWidth) { release(); TB.ui.pause(); return; }
    if (TB.save.data.auto) autoAttack();
  }

  return { on, bind, update };
})();
