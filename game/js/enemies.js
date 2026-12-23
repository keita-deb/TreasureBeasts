'use strict';
/* 敵・ボス・敵弾のAI */
TB.foes = (() => {
  const { rand, clamp, overlap } = TB;
  let G = null;

  const newStatus = () => ({ burn: 0, burnDps: 0, slow: 0, chill: 0, freeze: 0, poison: 0, poisonT: 0 });

  function scale() {
    const step = G.run.world * 3 + G.run.depth;
    /* 1ワールド目は初動が弱いので、敵の硬さと痛さを抑える */
    const first = G.run.world === 0;
    return { hp: (first ? 1.35 : 1.5) * (1 + step * .2 + G.run.world * .25), dmg: first ? .8 : .85 * (1 + G.run.world * .18) };
  }

  function make(kind, x, elite) {
    const d = TB.ENEMIES[kind], s = scale(), k = elite ? 1.3 : 1;
    const w = d.w * k, h = d.h * k;
    const hp = Math.round(d.hp * s.hp * (elite ? 3 : 1));
    return {
      kind, x: clamp(x, 0, G.room.width - w), y: d.move === 'fly' || d.move === 'ghost' ? rand(230, 340) : TB.GROUND - h, w, h,
      vx: 0, vy: 0, kvx: 0, hp, maxHp: hp, dmg: d.dmg * s.dmg * (elite ? 1.25 : 1), elite: !!elite,
      move: d.move, speed: d.speed * (elite ? 1.1 : 1), weak: d.weak, resist: d.resist,
      status: newStatus(), stun: 0, flash: 0, seed: rand(0, 9), face: -1, cd: rand(.8, 2), state: 'idle', stateT: 0, spawnT: .6
    };
  }

  function makeBoss(kind) {
    const d = TB.BOSSES[kind];
    const mul = G.run.world === 0 ? 1.65 : 1.8 * (1 + G.run.world * .9);
    const hp = Math.round(d.hp * mul);
    return {
      kind, isBoss: true, x: 680, y: TB.GROUND - d.h, w: d.w, h: d.h, vx: 0, vy: 0, kvx: 0, hp, maxHp: hp,
      dmg: d.dmg * (G.run.world === 0 ? .8 : .85 * (1 + G.run.world * .18)), weak: d.weak, resist: d.resist, name: d.name,
      status: newStatus(), stun: 0, flash: 0, seed: 0, face: -1, cd: 1.6, state: 'idle', stateT: 0, spawnT: 1.2, pattern: -1
    };
  }

  function shot(x, y, vx, vy, dmg, o = {}) {
    G.foeShots.push(Object.assign({ x, y, vx, vy, dmg, r: 9, life: 4, color: '#ff6a8a', gravity: 0 }, o));
  }
  function aim(e, speed, spread = 0) {
    const p = G.player, x = e.x + e.w / 2, y = e.y + e.h * .4;
    const a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x) + spread;
    return [x, y, Math.cos(a) * speed, Math.sin(a) * speed];
  }

  function updateEnemy(e, dt) {
    const p = G.player;
    const dx = p.x + p.w / 2 - (e.x + e.w / 2), dist = Math.abs(dx);
    const toward = Math.sign(dx) || 1;
    e.cd -= dt;
    if (e.stun <= 0) e.face = e.state === 'charge' ? e.face : toward;
    let vx = 0;
    const active = dist < 620 || e.hp < e.maxHp;
    if (active && e.stun <= 0) {
      if (e.move === 'walk') {
        vx = toward * e.speed;
        if (dist < 80 && e.cd <= 0) { e.cd = 1.8; e.state = 'lunge'; e.stateT = .5; }
        if (e.state === 'lunge') { e.stateT -= dt; vx = e.stateT > .25 ? 0 : toward * e.speed * 3.2; if (e.stateT <= 0) e.state = 'idle'; }
      } else if (e.move === 'hop') {
        if (e.onGround && e.cd <= 0) { e.cd = rand(.8, 1.5); e.vy = -rand(480, 640); e.hopV = toward * e.speed * 1.5; }
        if (!e.onGround) vx = e.hopV || 0;
      } else if (e.move === 'fly') {
        const ty = e.state === 'dive' ? p.y + 6 : p.y - 110 + Math.sin(G.time * 3 + e.seed) * 30;
        e.y += clamp(ty - e.y, -1, 1) * (e.state === 'dive' ? 250 : 90) * dt;
        vx = toward * (dist > 40 ? e.speed : 0);
        if (e.cd <= 0 && dist < 260) { e.cd = rand(2.2, 3.4); e.state = 'dive'; e.stateT = .8; }
        if (e.state === 'dive') { e.stateT -= dt; if (e.stateT <= 0) e.state = 'idle'; }
      } else if (e.move === 'shoot') {
        vx = dist < 170 ? -toward * e.speed : dist > 360 ? toward * e.speed : 0;
        if (e.cd <= .5 && e.cd > 0) e.tele = true;
        if (e.cd <= 0 && dist < 560) {
          e.cd = rand(1.9, 2.8); e.tele = false;
          for (const sp of e.elite ? [-.22, 0, .22] : [0]) shot(...aim(e, 250, sp), e.dmg * .85);
        }
      } else if (e.move === 'ghost') {
        /* 2.4秒見える → 1.2秒消える。消えている間は当たらないし当てられない */
        e.faded = (G.time + e.seed) % 3.6 > 2.4;
        vx = toward * (dist > 20 ? e.speed : 0);
        e.y += clamp(p.y + p.h - e.h - e.y, -1, 1) * 80 * dt;
      } else if (e.move === 'charge') {
        if (e.state === 'idle') {
          vx = toward * e.speed * .6;
          if (e.cd <= 0 && dist < 330) { e.state = 'wind'; e.stateT = .6; e.tele = true; }
        } else if (e.state === 'wind') {
          e.stateT -= dt;
          if (e.stateT <= 0) { e.state = 'charge'; e.stateT = .75; e.face = toward; e.tele = false; }
        } else {
          e.stateT -= dt; vx = e.face * e.speed * 4; e.roll = (e.roll || 0) + e.face * dt * 14;
          if (e.stateT <= 0) { e.state = 'idle'; e.cd = rand(1.4, 2.4); }
        }
      }
    }
    e.x = clamp(e.x + (vx + e.kvx) * dt, 0, G.room.width - e.w);
    e.kvx *= Math.pow(.003, dt);
    if (e.move !== 'fly' && e.move !== 'ghost') e.onGround = !!TB.combat.physics(e, dt, 1600);
    else if (e.vy < 0) { e.y += e.vy * dt; e.vy += 900 * dt; } else e.vy = 0;
  }

  /* ---------- ボス ---------- */
  const BOSS_AI = {
    gummy: [
      /* 大ジャンプ → 着地で衝撃波 */
      (b) => { b.state = 'leap'; b.vy = -900; b.lvx = clamp((G.player.x - (b.x + b.w / 2)) / 1.05, -480, 480); },
      /* グミ玉ばらまき */
      (b) => { for (let i = -3; i <= 3; i++) shot(b.x + b.w / 2, b.y + 30, i * 95 + rand(-20, 20), -430 - rand(0, 80), b.dmg * .8, { gravity: 700, r: 12, color: '#ff5fa2' }); b.cd = 1.5; },
      /* 分裂して子グミを呼ぶ */
      (b) => {
        if (G.enemies.length < 4) for (const d of [-110, 110]) G.enemies.push(make('gumdrop', b.x + b.w / 2 + d));
        b.cd = 1.4;
      }
    ],
    robot: [
      /* 追尾ミサイル */
      (b) => { const n = b.enraged ? 6 : 4; for (let i = 0; i < n; i++) G.pending.push({ t: i * .18, fn: () => shot(b.x + b.w / 2, b.y + 20, rand(-120, 120), -280, b.dmg * .8, { homing: 2.2, r: 10, color: '#ffb02e', life: 3.6 }) }); b.cd = 2.4; },
      /* レーザー（予告 → 発射）。低い位置はジャンプ、高い位置は地上で回避 */
      (b) => { const low = Math.random() < .5; G.lasers.push({ y: low ? TB.GROUND - 22 : TB.GROUND - 112, warn: .85, on: .45, dmg: b.dmg * 1.1 }); b.cd = 2.0; },
      /* 突進 */
      (b) => { b.state = 'wind'; b.stateT = .7; b.tele = true; }
    ],
    pan: [
      /* 叩きつけ＋炎の床 */
      (b) => { b.state = 'leap'; b.vy = -780; b.lvx = clamp((G.player.x - (b.x + b.w / 2)) / .9, -520, 520); b.fireFloor = true; },
      /* 食材投げ */
      (b) => { for (let i = 0; i < 6; i++) G.pending.push({ t: i * .14, fn: () => { const x = b.x + b.w / 2, tx = G.player.x + rand(-90, 90); shot(x, b.y + 30, (tx - x) / 1.05, -520, b.dmg * .8, { gravity: 1000, r: 13, color: i % 2 ? '#ffd14f' : '#ff7a5c' }); } }); b.cd = 2.2; },
      /* フライ返しの衝撃波 */
      (b) => { for (const k of [0, 1, 2]) G.pending.push({ t: k * .3, fn: () => shot(b.x + b.w / 2 + b.face * 60, TB.GROUND - 22, b.face * 390, 0, b.dmg, { r: 20, color: '#c8d0e0', hard: true }) }); b.cd = 2.0; }
    ]
  };

  function updateBoss(b, dt) {
    const p = G.player;
    const dx = p.x + p.w / 2 - (b.x + b.w / 2);
    if (!b.enraged && b.hp < b.maxHp * .5) {
      b.enraged = true; G.shake = .4;
      TB.combat.text(b.x + b.w / 2, b.y - 20, '怒り状態!', '#ff5a5a', 24);
    }
    b.cd -= dt * (b.enraged ? 1.4 : 1);
    if (b.state === 'idle') {
      b.face = Math.sign(dx) || 1;
      const vx = Math.abs(dx) > 190 ? b.face * 60 : 0;
      b.x = clamp(b.x + vx * dt, 0, G.room.width - b.w);
      b.tele = b.cd < .45;
      if (b.cd <= 0) {
        b.tele = false;
        const list = BOSS_AI[b.kind];
        b.pattern = (b.pattern + 1 + (Math.random() < .3 ? 1 : 0)) % list.length;
        b.cd = 1.7;
        list[b.pattern](b);
      }
    } else if (b.state === 'wind') {
      b.stateT -= dt;
      if (b.stateT <= 0) { b.state = 'charge'; b.stateT = .9; b.face = Math.sign(dx) || 1; b.tele = false; }
    } else if (b.state === 'charge') {
      b.stateT -= dt;
      b.x = clamp(b.x + b.face * 620 * dt, 0, G.room.width - b.w);
      if (b.stateT <= 0) { b.state = 'idle'; b.cd = 1.2; }
    } else if (b.state === 'leap') {
      b.x = clamp(b.x + b.lvx * dt, 0, G.room.width - b.w);
    } else if (b.state === 'warp') {
      b.stateT -= dt;
      if (b.stateT <= 0) {
        /* プレイヤーの反対側に現れて、弾を全方向に出す */
        b.x = clamp(p.x + (p.x > G.room.width / 2 ? -260 : 200), 0, G.room.width - b.w);
        b.state = 'idle'; b.faded = false; b.cd = 1.4;
        for (let i = 0; i < b.burst; i++) { const a = i * Math.PI * 2 / b.burst; shot(b.x + b.w / 2, b.y + b.h / 2, Math.cos(a) * 210, Math.sin(a) * 210, b.dmg * .75, { r: 10, color: '#c9a8ff' }); }
      }
    }
    const wasAir = b.y + b.h < TB.GROUND - 2;
    b.vy += 1700 * dt; b.y += b.vy * dt;
    if (b.y + b.h >= TB.GROUND) {
      b.y = TB.GROUND - b.h; b.vy = 0;
      if (b.state === 'leap' && wasAir) {
        b.state = 'idle'; b.cd = 1.1; G.shake = .35; TB.audio.play('boom');
        for (const d of [-1, 1]) shot(b.x + b.w / 2 + d * b.w * .4, TB.GROUND - 16, d * 330, 0, b.dmg * .85, { r: 15, color: '#fff', hard: true, life: 2 });
        if (b.fireFloor) { b.fireFloor = false; for (let i = -2; i <= 2; i++) G.hazards.push({ x: b.x + b.w / 2 + i * 70, warn: .5, on: 1.6, dmg: b.dmg * .7 }); }
      }
    }
  }

  function update(dt) {
    const p = G.player;
    const slow = G.slowT > 0 ? .35 : 1;
    for (const e of G.enemies) {
      if (e.spawnT > 0) { e.spawnT -= dt; if (e.spawnT <= 0) e.spawnT = 0; continue; }
      TB.combat.updateStatus(e, dt);
      if (e.hp <= 0) continue;
      if (e.status.freeze > 0) continue;
      const k = slow * (e.status.slow > 0 ? .6 : 1);
      (e.isBoss ? updateBoss : updateEnemy)(e, dt * k);
      const pad = e.isBoss ? 18 : 6;
      if (e.stun <= 0 && !e.faded && overlap({ x: e.x + pad, y: e.y + pad, w: e.w - pad * 2, h: e.h - pad }, p)) TB.combat.hurt(e.dmg, e.x + e.w / 2);
    }
    G.enemies = G.enemies.filter(e => e.hp > 0);

    for (const s of G.foeShots) {
      const k = dt * slow;
      s.life -= k;
      if (s.homing && s.life > 1.6) {
        const want = Math.atan2(p.y + p.h / 2 - s.y, p.x + p.w / 2 - s.x), sp = 250;
        const cur = Math.atan2(s.vy, s.vx), d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        const a = cur + clamp(d, -s.homing * k, s.homing * k);
        s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
      }
      s.vy += s.gravity * k; s.x += s.vx * k; s.y += s.vy * k;
      if (s.y > TB.GROUND + 4) s.life = 0;
      const r = s.r * .7;
      if (s.life > 0 && p.dashT <= 0 && overlap({ x: s.x - r, y: s.y - r, w: r * 2, h: r * 2 }, p)) { TB.combat.hurt(s.dmg, s.x - s.vx); s.life = 0; }
    }
    G.foeShots = G.foeShots.filter(s => s.life > 0);

    for (const l of G.lasers) {
      if (l.warn > 0) { l.warn -= dt * slow; if (l.warn <= 0) TB.audio.play('boom'); }
      else { l.on -= dt * slow; if (p.y < l.y + 8 && p.y + p.h > l.y - 8) TB.combat.hurt(l.dmg, p.x + 100); }
    }
    G.lasers = G.lasers.filter(l => l.on > 0);
    for (const h of G.hazards) {
      if (h.warn > 0) h.warn -= dt;
      else { h.on -= dt; if (Math.abs(p.x + p.w / 2 - h.x) < 34 && p.y + p.h > TB.GROUND - 46) TB.combat.hurt(h.dmg, h.x); }
    }
    G.hazards = G.hazards.filter(h => h.on > 0);
  }

  function draw(c) {
    const art = TB.art;
    for (const h of G.hazards) {
      if (h.warn > 0) art.box(c, h.x - 32, TB.GROUND - 6, 64, 6, 3, '#ff7a3d88', null);
      else if (h.kind === 'tentacle') { art.box(c, h.x - 16, TB.GROUND - 82, 32, 86, 16, '#ff7a8a'); for (let i = 0; i < 3; i++) art.ell(c, h.x, TB.GROUND - 64 + i * 22, 6, 5, '#ffd0d8', null); }
      else for (let i = -2; i <= 2; i++) {
        const hh = 34 + Math.sin(G.time * 20 + i * 2) * 10 - Math.abs(i) * 7;
        art.poly(c, [h.x + i * 13 - 9, TB.GROUND, h.x + i * 13, TB.GROUND - hh, h.x + i * 13 + 9, TB.GROUND], i % 2 ? '#ffd14f' : '#ff7a3d', null);
      }
    }
    for (const e of G.enemies) {
      if (e.spawnT > 0) { const k = Math.max(0, 1 - e.spawnT); art.ell(c, e.x + e.w / 2, e.y + e.h / 2, e.w * k, e.h * k, '#ffffff88', '#fff', 3); continue; }
      c.globalAlpha = e.faded ? .22 : 1;
      if (e.isBoss) art.boss(c, e, G.time); else art.enemy(c, e, e.status.freeze > 0 ? 0 : G.time);
      c.globalAlpha = 1;
      if (e.flash > 0) { c.globalAlpha = .55; art.ell(c, e.x + e.w / 2, e.y + e.h / 2, e.w * .48, e.h * .48, '#fff', null); c.globalAlpha = 1; }
      if (e.status.freeze > 0) art.box(c, e.x - 5, e.y - 5, e.w + 10, e.h + 8, 10, '#bfefff77', '#e9fbff', 3);
      if (e.tele) { c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff3d55'; c.fillText('!', e.x + e.w / 2, e.y - 14); }
      if (!e.isBoss && e.hp < e.maxHp) {
        art.box(c, e.x, e.y - 11, e.w, 6, 3, '#43305c', null);
        art.box(c, e.x, e.y - 11, e.w * e.hp / e.maxHp, 6, 3, e.elite ? '#ff4f6d' : '#8be36b', null);
      }
      const icons = (e.status.burn > 0 ? '🔥' : '') + (e.status.poison > 0 ? '☠️' : '') + (e.status.slow > 0 ? '❄️' : '');
      if (icons) { c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText(icons, e.x + e.w / 2, e.y - 15); }
    }
    for (const l of G.lasers) {
      if (l.warn > 0) art.box(c, G.cam, l.y - 2, TB.W, 4, 2, Math.floor(l.warn * 14) % 2 ? '#ff3d55' : '#ff3d5555', null);
      else { art.box(c, G.cam, l.y - 11, TB.W, 22, 6, '#ff3d55cc', null); art.box(c, G.cam, l.y - 4, TB.W, 8, 4, '#fff', null); }
    }
    for (const s of G.foeShots) art.ell(c, s.x, s.y, s.r, s.r, s.color, art.INK, 3);
  }

  return { bind(g) { G = g; }, make, makeBoss, update, draw, shot, BOSS_AI };
})();
