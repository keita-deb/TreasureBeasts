'use strict';
/* プレイヤー操作・武器・属性・お宝効果 */
TB.combat = (() => {
  const { clamp, rand, overlap } = TB;
  const A = () => TB.art;
  let G = null;

  const has = id => G.run.treasures.includes(id);
  const syn = id => G.run.synergies.includes(id);
  const rectOf = e => ({ x: e.x, y: e.y, w: e.w, h: e.h });
  const center = e => ({ x: e.x + e.w / 2, y: e.y + e.h / 2 });
  const alive = () => G.enemies.filter(e => e.hp > 0 && !e.spawnT && !e.faded);
  const sizeMul = () => has('giant') ? 1.45 : 1;

  function nearest(x, y, range, skip) {
    let best = null, bd = range * range;
    for (const e of alive()) {
      if (skip && skip.has(e)) continue;
      const c = center(e), d = (c.x - x) ** 2 + (c.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  /* ---------- 演出 ---------- */
  function burst(x, y, color, n = 8, sp = 220) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28), v = rand(sp * .3, sp);
      G.fx.push({ type: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: rand(2, 6), color, t: rand(.25, .5), max: .5 });
    }
  }
  function text(x, y, s, color = '#fff', size = 15) {
    G.fx.push({ type: 'text', x, y, s, color, size, t: .7, max: .7, vy: -60, vx: rand(-20, 20) });
  }
  function ring(x, y, r, color, t = .28) { G.fx.push({ type: 'ring', x, y, r, color, t, max: t, vx: 0, vy: 0 }); }

  /* ---------- 属性とダメージ ---------- */
  function elemsFor(slot) {
    const s = new Set();
    const own = slot === 'main' ? G.run.mainElem : G.run.subElem;
    if (own) s.add(own);
    if (has('fire')) s.add('fire');
    if (has('ice')) s.add('ice');
    if (has('thunder')) s.add('thunder');
    if (has('wind')) s.add('wind');
    if (has('venom')) s.add('poison');
    const ch = G.run.char;
    if (ch === 'puru' && slot === 'sub') s.add('poison');
    if (ch === 'bolt' && G.run[slot] === 'gun') s.add('thunder');
    return [...s];
  }

  function hit(e, base, o = {}) {
    if (e.hp <= 0 || e.spawnT) return;
    const elems = o.elems || [], p = G.player;
    const status = G.run.char === 'puru' ? 1.6 : 1;
    let dmg = base, label = '', color = '#fff';
    if (elems.includes(TB.CHARACTERS[G.run.char].favElement)) dmg *= 1.25;
    if (elems.includes(e.weak)) { dmg *= 1.5; label = '弱点!'; color = '#ffe14d'; }
    else if (elems.includes(e.resist)) { dmg *= .65; color = '#b9b9cc'; }
    if (has('dice') && Math.random() < .25) { dmg *= 3; label = 'クリティカル!'; color = '#ff9b3d'; }
    if (p.boostT > 0) dmg *= 1.6;
    if (o.explosion && e.status.freeze > 0 && syn('shatter')) {
      dmg *= 3; label = '氷砕!'; color = '#8fe6ff'; e.status.freeze = 0;
      const c = center(e);
      for (let i = 0; i < 6; i++) shard(c.x, c.y, i * 1.047, base * .6, ['ice'], e);
    }
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    e.flash = .09;
    const c = center(e);
    if (!o.dot) {
      text(c.x + rand(-12, 12), e.y - 4, (label ? label + ' ' : '') + dmg, color, label ? 17 : 14);
      burst(c.x, c.y, elems.length ? TB.ELEMENTS[elems[elems.length - 1]].color : '#fff', 5, 180);
      TB.audio.play('hit');
    }
    if (o.knock && !e.isBoss) {
      const k = o.knock * (elems.includes('wind') ? 2 : 1);
      e.kvx = (o.dir || 1) * k; e.vy = Math.min(e.vy, -k * .45); e.stun = .16;
    }
    if (elems.includes('fire')) { e.status.burn = 3 * status; e.status.burnDps = Math.max(e.status.burnDps, base * .35 * status); }
    if (elems.includes('ice')) {
      e.status.slow = 2.5 * status;
      if (++e.status.chill >= 3 && !(e.status.freeze > 0)) {
        e.status.chill = 0; e.status.freeze = (e.isBoss ? .5 : 1.6) * status; text(c.x, e.y - 22, '凍結', '#8fe6ff');
      }
    }
    if (elems.includes('poison')) { e.status.poison = Math.min(6, e.status.poison + 1); e.status.poisonT = 4 * status; }

    if (o.direct) {
      if (elems.includes('thunder')) chain(e, dmg * .55);
      if (has('explode') && (e.boomCd || 0) <= 0) { e.boomCd = .3; explode(c.x, c.y, 58, base * .7, elems); }
      if (has('vampire')) heal(dmg * .04);
      if (syn('blood') && ++G.run.bloodCount >= 5) { G.run.bloodCount = 0; heal(3); text(p.x + 17, p.y - 10, '血の舞 +3', '#ff7fa0'); }
      if (o.melee && has('split')) {
        const n = syn('meteor') ? 4 : 2;
        for (let i = 0; i < n; i++) shard(c.x, c.y, -Math.PI / 2 + rand(-1.3, 1.3), base * .45, elems, e);
      }
      if (o.melee) G.hitstop = Math.max(G.hitstop, base > 30 ? .07 : .03);
    }
    if (e.hp <= 0) kill(e, elems);
  }

  function kill(e, elems) {
    if (e.dead) return;
    e.dead = true; e.hp = 0;
    const c = center(e);
    burst(c.x, c.y, '#fff', e.isBoss ? 60 : 14, e.isBoss ? 460 : 260);
    ring(c.x, c.y, e.isBoss ? 180 : 46, '#ffffff', e.isBoss ? .7 : .25);
    const coins = e.isBoss ? 40 : e.elite ? 10 : TB.irand(2, 4);
    TB.run.gainCoins(coins);
    G.run.kills++;
    if (syn('plague') && e.status.burn > 0 && e.status.poison > 0) explode(c.x, c.y, 95, e.maxHp * .35, ['fire', 'poison']);
    if (e.isBoss) { G.shake = .6; TB.audio.play('boom'); G.foeShots.length = 0; for (const m of alive()) kill(m, []); }
  }

  function chain(from, dmg) {
    const skip = new Set([from]);
    let cur = center(from);
    const n = syn('web') ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const t = nearest(cur.x, cur.y, 190 * sizeMul(), skip);
      if (!t) break;
      skip.add(t);
      const c = center(t);
      G.fx.push({ type: 'bolt', x: cur.x, y: cur.y, x2: c.x, y2: c.y, t: .15, max: .15, vx: 0, vy: 0 });
      hit(t, dmg, { elems: ['thunder'] });
      cur = c;
    }
  }

  /* direct=true は爆弾・魔法など武器そのものの爆発（お宝の命中効果が乗る） */
  function explode(x, y, r, dmg, elems, direct = false) {
    r *= sizeMul();
    if (syn('inferno')) { r *= 1.35; G.zones.push({ kind: 'flame', x, y: Math.min(y + 30, TB.GROUND), r: r * .7, t: 1.8, tick: 0, dmg: dmg * .25 }); }
    if (syn('nova')) { r *= 1.3; dmg *= 1.35; }
    ring(x, y, r, syn('inferno') ? '#ff6a2a' : '#ffb347');
    burst(x, y, '#ffcf5c', 10, r * 3);
    TB.audio.play('boom');
    G.shake = Math.max(G.shake, .1);
    for (const e of alive()) {
      const nx = clamp(x, e.x, e.x + e.w), ny = clamp(y, e.y, e.y + e.h);
      if ((nx - x) ** 2 + (ny - y) ** 2 <= r * r) hit(e, dmg, { elems, explosion: true, direct });
    }
  }

  /* ---------- 弾 ---------- */
  function addShot(o) {
    const s = Object.assign({ r: 7, life: 1.3, pierce: 0, homing: has('homing') || syn('meteor'), hit: new Set(), kind: 'bullet', t: 0, gravity: 0, direct: true }, o);
    s.r *= sizeMul();
    G.shots.push(s);
    return s;
  }
  function shard(x, y, ang, dmg, elems, skip) {
    const s = addShot({ x, y, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380, dmg, elems, r: 5, life: .8, kind: 'shard', direct: false });
    if (skip) s.hit.add(skip);
  }

  /* 分裂・追尾などを反映して弾を撃つ */
  function fire(x, y, face, opt) {
    let angles = [0];
    if (has('split')) angles = syn('meteor') ? [-.36, -.18, 0, .18, .36] : [-.2, 0, .2];
    for (const a of angles) {
      addShot(Object.assign({}, opt, { x, y, vx: Math.cos(a) * opt.speed * face, vy: Math.sin(a) * opt.speed, dmg: opt.dmg * (angles.length > 1 ? .65 : 1), hit: new Set() }));
    }
  }

  function weaponDmg(slot) {
    const id = G.run[slot], w = TB.WEAPONS[id];
    const lv = (TB.save.data.weaponLv[id] || 0) + (G.run[slot + 'Lv'] || 0);
    let d = w.dmg * 1.1 * (1 + .14 * lv);
    if (TB.CHARACTERS[G.run.char].favWeapon === id) d *= 1.25;
    return d;
  }
  function speedMul() { return (has('wind') ? 1.3 : 1) * (G.player.driveT > 0 ? 2 : 1); }

  /* ---------- メイン武器 ---------- */
  function mainAttack() {
    const p = G.player, id = G.run.main, w = TB.WEAPONS[id];
    const elems = elemsFor('main');
    let cd = w.cd / speedMul();
    if (elems.includes('wind') && !has('wind')) cd *= .85;
    p.mainCd = cd;
    p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0;
    p.comboT = cd + .35;
    const finisher = (id === 'sword' && p.combo === 2);
    const face = p.face;
    const swing = () => {
      const range = w.range * sizeMul() * (finisher ? 1.25 : 1), hh = w.height * sizeMul();
      const px = p.x + p.w / 2, py = p.y + p.h / 2;
      const area = { x: face > 0 ? px - 8 : px - range + 8, y: py - hh / 2 - 6, w: range, h: hh };
      const dmg = weaponDmg('main') * (finisher ? 1.7 : 1);
      for (const e of alive()) if (overlap(area, rectOf(e))) hit(e, dmg, { elems, knock: w.knock * (finisher ? 1.6 : 1), dir: face, direct: true, melee: true });
      for (let i = G.foeShots.length - 1; i >= 0; i--) {
        const s = G.foeShots[i];
        if (!s.hard && overlap(area, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })) { burst(s.x, s.y, '#fff', 4); G.foeShots.splice(i, 1); }
      }
      const col = elems.length ? TB.ELEMENTS[elems[elems.length - 1]].color : '#ffffff';
      G.fx.push({ type: 'swing', weapon: id, face, range, hh, color: col, t: .14, max: .14, x: px, y: py, vx: 0, vy: 0, follow: true, up: p.combo === 1 });
      if (id === 'hammer') {
        ring(px + face * range * .7, p.y + p.h, range * .9, col);
        G.shake = Math.max(G.shake, .15); TB.audio.play('boom');
      }
      if (has('echo')) {
        fire(px + face * 24, py, face, { dmg: dmg * .5, speed: 500, elems, r: 14, kind: 'wave', life: .65, pierce: syn('chase') ? 4 : 1, homing: syn('chase') || has('homing') });
      }
    };
    if (id === 'hammer') G.pending.push({ t: .15 / speedMul(), fn: swing });
    else swing();
    if (id === 'spear') p.kvx = face * 120;
    TB.audio.play('swing');
  }

  /* ---------- サブ武器 ---------- */
  function subAttack() {
    const p = G.player, id = G.run.sub, w = TB.WEAPONS[id];
    const elems = elemsFor('sub');
    p.subCd = w.cd / speedMul();
    const once = () => {
      const px = p.x + p.w / 2, py = p.y + p.h / 2, face = p.face, dmg = weaponDmg('sub');
      if (id === 'gun') {
        fire(px + face * 22, py, face, { dmg, speed: w.speed, elems, homing: has('homing') || syn('meteor') || G.run.char === 'bolt' });
        TB.audio.play('shoot');
      } else if (id === 'boomerang') {
        fire(px + face * 22, py, face, { dmg, speed: w.speed, elems, r: 13, kind: 'boomerang', life: 1.4, pierce: 99, homing: false, seek: has('homing') });
        TB.audio.play('swing');
      } else if (id === 'magic') {
        const n = has('split') ? (syn('meteor') ? 4 : 3) : 1;
        const used = new Set();
        for (let i = 0; i < n; i++) {
          const t = nearest(px + face * 200, py, 420, used);
          if (t) used.add(t);
          const tx = t ? center(t).x : px + face * (170 + i * 90);
          const ty = t ? center(t).y : py;
          G.zones.push({ kind: 'magic', x: tx, y: ty, target: t, homing: has('homing'), r: w.radius * sizeMul(), t: .38, dmg: dmg * (n > 1 ? .7 : 1), elems });
        }
        TB.audio.play('shoot');
      } else {
        const n = has('split') ? 3 : 1;
        for (let i = 0; i < n; i++) {
          G.zones.push({ kind: 'bomb', x: px + (i ? (i === 1 ? -70 : 70) : 0), y: py, vy: -120, t: .9 + i * .08, r: w.radius * sizeMul(),dmg: dmg * (n > 1 ? .7 : 1), elems });
        }
        TB.audio.play('swing');
      }
    };
    once();
    if (has('mirror')) G.pending.push({ t: .14, fn: once });
  }

  /* ---------- 特殊能力 ---------- */
  function useSkill() {
    const p = G.player, id = G.run.ability, ab = TB.ABILITIES[id];
    p.skillCd = ab.cd;
    const px = p.x + p.w / 2, py = p.y + p.h / 2;
    const base = 26 * (1 + G.run.world * .35);
    text(px, p.y - 18, ab.name, '#ffe58a', 18);
    TB.audio.play('get');
    if (id === 'shield') p.inv = Math.max(p.inv, 4), p.bubbleT = 4;
    if (id === 'slow') G.slowT = 5;
    if (id === 'drive') p.driveT = 6;
    if (id === 'turret') p.turretT = 8;
    if (id === 'meteor') {
      alive().slice(0, 10).forEach((e, i) => G.zones.push({ kind: 'star', x: center(e).x, y: center(e).y, target: e, r: 62, t: .35 + i * .09, dmg: base * 2, elems: elemsFor('sub') }));
    }
    if (id === 'spin') {
      p.inv = Math.max(p.inv, .5);
      ring(px, py, 150 * sizeMul(), '#ffffff', .35);
      for (const e of alive()) { const c = center(e); if (Math.hypot(c.x - px, c.y - py) < 150 * sizeMul() + e.w / 2) hit(e, base * 2, { elems: elemsFor('main'), knock: 420, dir: Math.sign(c.x - px) || 1, direct: true }); }
      G.foeShots = G.foeShots.filter(s => Math.hypot(s.x - px, s.y - py) > 170);
    }
    if (id === 'clone') {
      p.inv = Math.max(p.inv, .8);
      for (let i = 0; i < 6; i++) G.pending.push({
        t: i * .09, fn: () => {
          for (const e of alive()) {
            const c = center(e);
            if (Math.hypot(c.x - p.x, c.y - p.y) < 240) {
              G.fx.push({ type: 'slash', x: c.x, y: c.y, a: rand(0, 3.14), t: .15, max: .15, vx: 0, vy: 0 });
              hit(e, base * .5, { elems: elemsFor('main'), direct: i % 3 === 0 });
            }
          }
        }
      });
    }
    if (id === 'tide') for (const d of [-1, 1]) addShot({ x: px, y: TB.GROUND - 30, vx: 420 * d, vy: 0, dmg: base * 1.6, elems: ['poison'], r: 30, kind: 'tide', life: 1.2, pierce: 99, homing: false });
  }

  /* ---------- HP ---------- */
  function heal(n) {
    const p = G.player;
    p.hp = Math.min(p.maxHp, p.hp + n);
  }
  function hurt(dmg, fromX) {
    const p = G.player;
    if (p.inv > 0 || p.hp <= 0) return;
    if (p.shield > 0) { p.shield--; p.inv = .8; text(p.x + 17, p.y - 10, 'ガード!', '#8fe6ff'); ring(p.x + 17, p.y + 23, 46, '#8fe6ff'); return; }
    p.hp -= Math.round(dmg);
    p.inv = 1.0;
    p.kvx = (p.x + p.w / 2 < fromX ? -1 : 1) * 260;
    p.vy = -260;
    G.shake = .22; G.hurtT = .25; G.hitstop = .08;
    text(p.x + 17, p.y - 8, '-' + Math.round(dmg), '#ff5a6e', 19);
    TB.audio.play('hurt');
    if (p.hp <= 0) { p.hp = 0; TB.run.fail(); }
  }

  /* ---------- 足場 ---------- */
  function physics(o, dt, gravity, drop) {
    const prevBottom = o.y + o.h;
    o.vy += gravity * dt;
    o.y += o.vy * dt;
    let ground = null;
    if (o.y + o.h >= TB.GROUND) { o.y = TB.GROUND - o.h; o.vy = 0; ground = { type: 'solid' }; }
    else if (o.vy >= 0 && !drop) {
      for (const pl of G.room.platforms) {
        if (o.x + o.w > pl.x && o.x < pl.x + pl.w && prevBottom <= pl.y + 6 && o.y + o.h >= pl.y) {
          o.y = pl.y - o.h; o.vy = 0; ground = pl; break;
        }
      }
    }
    return ground;
  }

  /* ---------- プレイヤー更新 ---------- */
  function updatePlayer(dt) {
    const p = G.player, inp = TB.input, ch = TB.CHARACTERS[G.run.char];
    for (const k of ['inv', 'mainCd', 'subCd', 'skillCd', 'comboT', 'boostT', 'dashCd', 'driveT', 'bubbleT', 'dropT']) if (p[k] > 0) p[k] -= dt;
    const dir = (inp.held.right ? 1 : 0) - (inp.held.left ? 1 : 0);
    if (dir && p.dashT <= 0) p.face = dir;
    const gravity = G.floatT > 0 ? -420 : G.run.worldId === 'dream' || G.run.worldId === 'sea' ? 1150 : 1750;

    if (inp.pressed.dash && p.dashCd <= 0) {
      p.dashT = .18; p.dashCd = ch.dashCd; p.inv = Math.max(p.inv, .3);
      if (dir) p.face = dir;
      TB.audio.play('dash');
      if (G.run.char === 'neko') p.boostT = 1.5;
      if (has('cloak')) for (let i = 0; i < 2; i++) G.pending.push({ t: i * .08, fn: () => G.zones.push({ kind: 'bomb', x: p.x + p.w / 2, y: p.y + p.h / 2, vy: 0, t: .55, r: 70, dmg: 20 * (1 + G.run.world * .3), elems: elemsFor('sub') }) });
    }
    if (p.dashT > 0) {
      p.dashT -= dt; p.vx = p.face * 720; p.vy = 0;
      G.fx.push({ type: 'ghost', x: p.x + p.w / 2, y: p.y + p.h, face: p.face, t: .2, max: .2, vx: 0, vy: 0 });
    } else p.vx = dir * ch.speed * (has('wind') ? 1.08 : 1);

    /* 氷の床はすぐに止まれない */
    if (G.run.worldId === 'ice' && p.dashT <= 0 && p.onGround) p.vx = p.svx = (p.svx || 0) + (p.vx - (p.svx || 0)) * Math.min(1, dt * 3.5);
    else p.svx = p.vx;

    const jumps = ch.jumps + (has('spring') ? 1 : 0);
    if (inp.pressed.jump) {
      if (p.onGround && inp.held.down && p.y + p.h < TB.GROUND - 2) p.dropT = .2;
      else if (p.onGround || p.jumpsLeft > 0) {
        if (!p.onGround) { p.jumpsLeft--; ring(p.x + 17, p.y + p.h, 24, '#fff'); }
        else p.jumpsLeft = jumps - 1;
        p.vy = -660; p.onGround = false; p.squash = -.18; TB.audio.play('jump');
      }
    }
    if (!inp.held.jump && p.vy < -260 && !p.bounced) p.vy = -260;

    const belt = p.ground && p.ground.type === 'belt' ? p.ground.dir * 90 : 0;
    p.x = clamp(p.x + (p.vx + p.kvx + belt) * dt, 0, G.room.width - p.w);
    p.kvx *= Math.pow(.002, dt);
    const was = p.onGround, fallV = p.vy;
    p.ground = physics(p, dt, p.dashT > 0 ? 0 : gravity, p.dropT > 0);
    p.onGround = !!p.ground;
    if (G.floatT > 0) { p.vy = Math.max(p.vy, -230); p.y = Math.max(p.y, 90); }
    if (p.onGround) {
      p.jumpsLeft = jumps - 1; p.bounced = false;
      if (!was && fallV > 300) {
        p.squash = .2;
        if (has('spring')) explode(p.x + p.w / 2, p.y + p.h, 70, 18 * (1 + G.run.world * .3), elemsFor('main'));
      }
      if (p.ground.type === 'bounce') { p.vy = -930; p.onGround = false; p.bounced = true; p.squash = -.3; TB.audio.play('jump'); }
    }
    p.squash *= Math.pow(.001, dt);

    if ((inp.held.main || inp.pressed.main) && p.mainCd <= 0 && p.dashT <= 0) mainAttack();
    if ((inp.held.sub || inp.pressed.sub) && p.subCd <= 0 && p.dashT <= 0) subAttack();
    if (inp.pressed.skill && p.skillCd <= 0) useSkill();

    if (p.turretT > 0) {
      p.turretT -= dt; p.turretCd = (p.turretCd || 0) - dt;
      const t = nearest(p.x, p.y, 520);
      if (t && p.turretCd <= 0) {
        p.turretCd = .28;
        const c = center(t), a = Math.atan2(c.y - (p.y - 30), c.x - p.x);
        addShot({ x: p.x, y: p.y - 30, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, dmg: 9 * (1 + G.run.world * .35), elems: elemsFor('sub') });
      }
    }
    if (has('orbit')) {
      for (let i = 0; i < 3; i++) {
        const a = G.time * 3.2 + i * 2.094, r = 62 * sizeMul();
        const ox = p.x + p.w / 2 + Math.cos(a) * r, oy = p.y + p.h / 2 + Math.sin(a) * r;
        for (const e of alive()) if ((e.orbCd || 0) <= 0 && overlap({ x: ox - 9, y: oy - 9, w: 18, h: 18 }, rectOf(e))) {
          e.orbCd = .45; hit(e, 10 * (1 + G.run.world * .35), { elems: elemsFor('sub'), direct: true });
        }
      }
    }
  }

  /* ---------- 弾・設置物・状態異常の更新 ---------- */
  function updateShots(dt) {
    const p = G.player;
    for (const s of G.shots) {
      s.t += dt; s.life -= dt;
      if (s.kind === 'boomerang') {
        const dirBack = Math.sign(p.x + p.w / 2 - s.x) || 1;
        s.vx += dirBack * 1100 * dt;
        s.vx = clamp(s.vx, -620, 620);
        s.vy += (p.y + p.h / 2 - s.y) * 8 * dt; s.vy *= .94;
        if (s.seek) { const t = nearest(s.x, s.y, 140, s.hit); if (t) s.vy += Math.sign(center(t).y - s.y) * 900 * dt; }
        if (!s.back && s.t > .5) { s.back = true; s.hit.clear(); }
        if (s.back && Math.hypot(p.x + p.w / 2 - s.x, p.y + p.h / 2 - s.y) < 30) s.life = 0;
      } else if (s.homing) {
        const t = nearest(s.x, s.y, 320, s.hit);
        if (t) {
          const c = center(t), sp = Math.hypot(s.vx, s.vy), want = Math.atan2(c.y - s.y, c.x - s.x);
          let cur = Math.atan2(s.vy, s.vx), d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          cur += clamp(d, -7 * dt, 7 * dt);
          s.vx = Math.cos(cur) * sp; s.vy = Math.sin(cur) * sp;
        }
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
      for (const e of alive()) {
        if (s.hit.has(e) || !overlap(box, rectOf(e))) continue;
        s.hit.add(e);
        hit(e, s.dmg, { elems: s.elems, knock: 90, dir: Math.sign(s.vx) || 1, direct: s.direct });
        if (s.pierce-- <= 0) { s.life = 0; break; }
      }
      if (s.y > TB.GROUND + 10 && s.kind !== 'tide' && s.kind !== 'boomerang') s.life = 0;
    }
    G.shots = G.shots.filter(s => s.life > 0);

    for (const z of G.zones) {
      z.t -= dt;
      if (z.kind === 'bomb') { z.vy += 900 * dt; z.y = Math.min(TB.GROUND - 12, z.y + z.vy * dt); }
      if (z.target && z.target.hp > 0 && (z.homing || z.kind === 'star')) { const c = center(z.target); z.x = c.x; z.y = c.y; }
      if (z.kind === 'flame') {
        z.tick -= dt;
        if (z.tick <= 0) { z.tick = .4; for (const e of alive()) if (Math.abs(center(e).x - z.x) < z.r && e.y + e.h > z.y - 60) hit(e, z.dmg, { elems: ['fire'], dot: true }); }
      } else if (z.t <= 0) explode(z.x, z.y, z.r / sizeMul(), z.dmg, z.elems, true);
    }
    G.zones = G.zones.filter(z => z.t > 0);

    for (const q of G.pending) { q.t -= dt; if (q.t <= 0) { q.done = true; q.fn(); } }
    G.pending = G.pending.filter(q => !q.done);
  }

  function updateStatus(e, dt) {
    const s = e.status;
    for (const k of ['boomCd', 'orbCd', 'flash', 'stun']) if (e[k] > 0) e[k] -= dt;
    if (s.slow > 0) s.slow -= dt; else s.chill = 0;
    if (s.freeze > 0) s.freeze -= dt;
    let dps = 0;
    if (s.burn > 0) { s.burn -= dt; dps += s.burnDps; } else s.burnDps = 0;
    if (s.poisonT > 0) { s.poisonT -= dt; dps += s.poison * 3.2 * (G.run.char === 'puru' ? 1.6 : 1); } else s.poison = 0;
    if (dps) {
      e.dotAcc = (e.dotAcc || 0) + dps * dt;
      e.dotT = (e.dotT || 0) + dt;
      if (e.dotT >= .5 && e.dotAcc >= 1) {
        const col = s.burn > 0 ? 'fire' : 'poison';
        text(e.x + e.w / 2 + rand(-8, 8), e.y + 6, Math.round(e.dotAcc), TB.ELEMENTS[col].color, 12);
        hit(e, e.dotAcc, { dot: true });
        e.dotAcc = 0; e.dotT = 0;
      }
    }
  }

  function updateFx(dt) {
    for (const f of G.fx) {
      f.t -= dt;
      f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt;
      if (f.type === 'dot') f.vy += 500 * dt;
      if (f.follow) { f.x = G.player.x + G.player.w / 2; f.y = G.player.y + G.player.h / 2; }
    }
    G.fx = G.fx.filter(f => f.t > 0);
  }

  /* ---------- 描画 ---------- */
  function drawPlayer(c) {
    const p = G.player, art = A();
    const x = p.x + p.w / 2, y = p.y + p.h;
    if (!(p.inv > 0 && p.bubbleT <= 0 && p.dashT <= 0 && Math.floor(G.time * 16) % 2)) {
      art.hero(c, x, y, G.run.char, { t: G.time, face: p.face, hat: TB.save.data.hat, moving: Math.abs(p.vx) > 5 && p.onGround, squash: p.squash });
    }
    if (p.shield > 0) art.ell(c, x, y - 26, 34, 34, null, '#8fe6ffaa', 2);
    if (p.bubbleT > 0) art.ell(c, x, y - 26, 40, 40, '#8fe6ff55', '#fff', 3);
    if (p.boostT > 0) art.ell(c, x, y - 2, 30, 6, null, '#6fe3b0', 3);
    if (p.turretT > 0) { art.ell(c, x - 30, y - 68 + Math.sin(G.time * 6) * 3, 13, 9, '#8fd0c8'); art.ell(c, x - 26, y - 68, 3, 3, '#f0564a', null); }
    if (has('orbit')) for (let i = 0; i < 3; i++) {
      const a = G.time * 3.2 + i * 2.094, r = 62 * sizeMul();
      art.ell(c, x + Math.cos(a) * r, y - p.h / 2 + Math.sin(a) * r, 9, 9, '#b7bdff', '#fff', 2);
    }
  }

  function drawShots(c) {
    const art = A();
    for (const z of G.zones) {
      if (z.kind === 'bomb') { art.ell(c, z.x, z.y, 12, 12, Math.floor(z.t * 12) % 2 ? '#ff6a6a' : '#43305c', '#fff', 2); }
      else if (z.kind === 'magic' || z.kind === 'star') {
        const col = z.elems.length ? TB.ELEMENTS[z.elems[z.elems.length - 1]].color : '#ffe58a';
        const k = Math.max(0, 1 - z.t);
        art.ell(c, z.x, z.y, z.r * k, z.r * k, null, col, 3);
        if (z.kind === 'star') art.ell(c, z.x + z.t * 200, z.y - z.t * 500, 10, 10, '#ffe58a', '#fff', 2);
      } else {
        for (let i = -2; i <= 2; i++) {
          const h = 18 + Math.sin(G.time * 18 + i) * 8;
          art.poly(c, [z.x + i * z.r * .35 - 8, z.y, z.x + i * z.r * .35, z.y - h, z.x + i * z.r * .35 + 8, z.y], '#ff7a3dcc', null);
        }
      }
    }
    for (const s of G.shots) {
      const col = s.elems.length ? TB.ELEMENTS[s.elems[s.elems.length - 1]].color : '#ffe58a';
      if (s.kind === 'boomerang') {
        c.save(); c.translate(s.x, s.y); c.rotate(s.t * 18);
        art.poly(c, [-s.r, -s.r, 2, -2, s.r, -s.r, 2, 6], col); c.restore();
      } else if (s.kind === 'wave') {
        c.beginPath(); c.arc(s.x, s.y, s.r * 1.6, -1.1, 1.1);
        if (s.vx < 0) { c.beginPath(); c.arc(s.x, s.y, s.r * 1.6, Math.PI - 1.1, Math.PI + 1.1); }
        c.strokeStyle = col; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      } else if (s.kind === 'tide') {
        art.ell(c, s.x, s.y, s.r, s.r * 1.3, '#b06fe8aa', '#fff', 2);
      } else art.ell(c, s.x, s.y, s.r, s.r, col, '#fff', 2);
    }
  }

  function drawFx(c) {
    const art = A();
    for (const f of G.fx) {
      const k = f.t / f.max;
      c.globalAlpha = Math.min(1, k * 1.6);
      if (f.type === 'dot') art.ell(c, f.x, f.y, f.r * k + 1, f.r * k + 1, f.color, null);
      else if (f.type === 'text') {
        c.font = `bold ${f.size}px sans-serif`; c.textAlign = 'center';
        c.lineWidth = 4; c.strokeStyle = art.INK; c.strokeText(f.s, f.x, f.y); c.fillStyle = f.color; c.fillText(f.s, f.x, f.y);
      } else if (f.type === 'ring') art.ell(c, f.x, f.y, f.r * (1.1 - k * .6), f.r * (1.1 - k * .6), null, f.color, 7 * k + 1);
      else if (f.type === 'bolt') {
        c.beginPath(); c.moveTo(f.x, f.y);
        for (let i = 1; i < 5; i++) c.lineTo(f.x + (f.x2 - f.x) * i / 5 + rand(-12, 12), f.y + (f.y2 - f.y) * i / 5 + rand(-12, 12));
        c.lineTo(f.x2, f.y2); c.strokeStyle = '#ffd93d'; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      } else if (f.type === 'slash') {
        c.beginPath(); c.moveTo(f.x - Math.cos(f.a) * 34, f.y - Math.sin(f.a) * 34); c.lineTo(f.x + Math.cos(f.a) * 34, f.y + Math.sin(f.a) * 34);
        c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
      } else if (f.type === 'ghost') { c.globalAlpha = k * .35; art.ell(c, f.x, f.y - 24, 24, 22, '#fff', null); }
      else if (f.type === 'swing') {
        c.save(); c.translate(f.x, f.y); c.scale(f.face, f.up ? -1 : 1);
        if (f.weapon === 'spear') { art.poly(c, [0, -5, f.range - 18, -5, f.range, 0, f.range - 18, 5, 0, 5], f.color, '#fff', 2); }
        else {
          c.beginPath(); c.arc(0, 0, f.range * .92, -1.25, 1.25 * (1.6 - k)); c.strokeStyle = f.color; c.lineWidth = f.weapon === 'daggers' ? 8 : 18 * k + 4; c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
          if (f.weapon === 'hammer') art.box(c, f.range * .55, -8, 42, 36, 8, '#c9a27a');
        }
        c.restore();
      }
      c.globalAlpha = 1;
    }
  }

  return {
    bind(g) { G = g; },
    has, syn, hit, hurt, heal, explode, burst, text, ring, physics,
    updatePlayer, updateShots, updateStatus, updateFx, drawPlayer, drawShots, drawFx
  };
})();
