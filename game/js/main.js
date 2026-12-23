'use strict';
/* 起動・メインループ・描画の組み立て */
(() => {
  const canvas = document.getElementById('game');
  const c = canvas.getContext('2d');
  const wrap = document.getElementById('wrap');
  const G = TB.game = { state: 'title', paused: false, time: 0, run: null, room: null, player: null, enemies: [], fx: [], cam: 0, hitstop: 0, shake: 0, slowT: 0 };

  function resize() {
    const s = Math.min(window.innerWidth / TB.W, window.innerHeight / TB.H) * (TB.touch.on ? 1 : .98);
    wrap.style.transform = `scale(${s})`;
    const dpr = Math.min(2, (window.devicePixelRatio || 1) * Math.max(1, s));
    canvas.width = TB.W * dpr; canvas.height = TB.H * dpr;
    canvas.style.width = TB.W + 'px'; canvas.style.height = TB.H + 'px';
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function update(dt) {
    G.time += dt;
    TB.touch.update();
    if (G.state === 'play') {
      if (TB.input.pressed.menu) { TB.input.flush(); TB.ui.pause(); return; }
      if (G.hitstop > 0) { G.hitstop -= dt; return; }
      if (G.slowT > 0) G.slowT -= dt;
      if (G.floatT > 0) G.floatT -= dt;
      TB.combat.updatePlayer(dt);
      TB.combat.updateShots(dt);
      TB.foes.update(dt);
      if (G.state === 'play') TB.run.updateRoom(dt);
      TB.combat.updateFx(dt);
    } else if (G.state === 'dying') {
      G.dyingT -= dt;
      TB.combat.updateFx(dt);
      if (G.dyingT <= 0) TB.run.finish(false);
    }
    if (G.shake > 0) G.shake -= dt;
    if (G.hurtT > 0) G.hurtT -= dt;
    if (G.player && G.room) {
      const want = TB.clamp(G.player.x - TB.W * .38 + G.player.face * 60, 0, G.room.width - TB.W);
      G.cam += (want - G.cam) * Math.min(1, dt * 8);
    }
    TB.input.flush();
  }

  function drawRoom() {
    const art = TB.art, room = G.room, wd = TB.WORLDS[G.run.worldId];
    art.background(c, G.run.worldId, G.cam, G.time);
    c.save();
    const sh = G.shake > 0 ? G.shake * 22 : 0;
    /* スマホは指とボタンに隠れないよう、地面を上にずらして描く */
    const lift = TB.touch.on ? 80 : 0;
    c.translate(-Math.round(G.cam) + TB.rand(-sh, sh), TB.rand(-sh, sh) - lift);
    art.box(c, -20, TB.GROUND, room.width + 40, 90 + lift, 0, wd.ground, null);
    art.box(c, -20, TB.GROUND, room.width + 40, 14, 6, wd.top, null);
    for (let x = 30; x < room.width; x += 90) art.ell(c, x, TB.GROUND + 40 + (x % 180) / 9, 9, 7, '#ffffff44', null);
    for (const b of room.belts) {
      art.box(c, b.x, TB.GROUND, b.w, 16, 6, '#43305c', null);
      for (let x = (G.time * 90 * b.dir % 40 + 40) % 40; x < b.w - 12; x += 40) art.poly(c, [b.x + x + (b.dir > 0 ? 0 : 10), TB.GROUND + 3, b.x + x + (b.dir > 0 ? 10 : 0), TB.GROUND + 8, b.x + x + (b.dir > 0 ? 0 : 10), TB.GROUND + 13], '#ffd45e', null);
    }
    for (const b of room.bubbles) for (let i = 0; i < 9; i++) {
      const y = TB.GROUND - ((G.time * 130 + i * 34) % 300);
      art.ell(c, b.x + 14 + (i * 29) % (b.w - 24), y, 5 + i % 3 * 3, 5 + i % 3 * 3, '#ffffff33', '#ffffffcc', 2);
    }
    for (const p of room.platforms) {
      if (p.type === 'bounce') { art.box(c, p.x, p.y, p.w, 18, 9, '#ff5fa2'); art.ell(c, p.x + p.w * .25, p.y + 6, 7, 3, '#ffffffaa', null); continue; }
      art.box(c, p.x, p.y, p.w, 20, 10, p.type === 'belt' ? '#43305c' : wd.ground);
      art.box(c, p.x + 3, p.y + 2, p.w - 6, 7, 4, wd.top, null);
      if (p.type === 'belt') for (let x = (G.time * 90 * p.dir % 30 + 30) % 30; x < p.w - 10; x += 30) art.ell(c, p.x + x + 5, p.y + 14, 3, 3, '#ffd45e', null);
    }
    if (room.type !== 'boss') {
      const dx = room.width - 80;
      art.box(c, dx, TB.GROUND - 100, 64, 100, [32, 32, 0, 0], room.cleared ? '#ffe58a' : '#8a7aa8');
      art.ell(c, dx + 48, TB.GROUND - 46, 5, 5, art.INK, null);
      if (room.cleared) { c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillStyle = art.INK; c.fillText('➡', dx + 32, TB.GROUND - 112 + Math.sin(G.time * 6) * 4); }
    }
    TB.foes.draw(c);
    if (G.state !== 'dying') TB.combat.drawPlayer(c);
    TB.combat.drawShots(c);
    TB.combat.drawFx(c);
    c.restore();
    if (G.slowT > 0) { c.fillStyle = '#6f7bff22'; c.fillRect(0, 0, TB.W, TB.H); }
    if (G.hurtT > 0) { c.fillStyle = `rgba(255,60,90,${G.hurtT})`; c.fillRect(0, 0, TB.W, TB.H); }
    TB.ui.drawHUD(c);
  }

  function drawTitle() {
    const art = TB.art, t = G.time;
    art.background(c, G.state === 'hub' ? 'candy' : 'dream', t * 40, t);
    art.box(c, 0, TB.GROUND, TB.W, 80, 0, '#8d79c9', null);
    art.box(c, 0, TB.GROUND, TB.W, 14, 6, '#bff0d4', null);
    c.textAlign = 'center'; c.lineJoin = 'round';
    [['TREASURE', 130, '#ffd45e'], ['BEASTS', 214, '#ff8fbb']].forEach(([s, y, col]) => {
      c.font = '900 86px "Arial Rounded MT Bold", sans-serif';
      c.lineWidth = 20; c.strokeStyle = art.INK; c.strokeText(s, TB.W / 2, y);
      c.lineWidth = 9; c.strokeStyle = '#fff'; c.strokeText(s, TB.W / 2, y);
      c.fillStyle = col; c.fillText(s, TB.W / 2, y);
    });
    c.font = 'bold 22px "Hiragino Maru Gothic ProN", sans-serif';
    c.lineWidth = 6; c.strokeStyle = art.INK; c.strokeText('かわいいだけじゃ、生き残れない。', TB.W / 2, 262); c.fillStyle = '#fff'; c.fillText('かわいいだけじゃ、生き残れない。', TB.W / 2, 262);
    ['mochi', 'neko', 'bolt', 'puru'].forEach((id, i) => art.hero(c, 280 + i * 135, 420 + Math.abs(Math.sin(t * 3 + i)) * -14, id, { scale: 1.5, t, hat: id === TB.save.data.char ? TB.save.data.hat : 'none' }));
  }

  function draw() {
    c.clearRect(0, 0, TB.W, TB.H);
    if (G.room && G.run && G.state !== 'title' && G.state !== 'hub') drawRoom();
    else drawTitle();
  }

  TB.run.bind(G); TB.combat.bind(G); TB.foes.bind(G); TB.ui.bind(G); TB.touch.bind(G);
  window.addEventListener('resize', resize);
  resize();
  TB.ui.title();

  const STEP = 1 / 60;
  let last = performance.now(), acc = 0;
  function frame(now) {
    acc += Math.min(.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  /* 動作確認用：指定フレーム数だけ進める */
  TB.step = (n = 1) => { for (let i = 0; i < n; i++) update(STEP); draw(); };
})();
