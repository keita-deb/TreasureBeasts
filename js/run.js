'use strict';
/* 1回の冒険の進行：部屋生成・分岐・報酬・ボス・終了 */
TB.run = (() => {
  const { rand, irand, pick, sample, shuffle } = TB;
  let G = null;
  const ui = () => TB.ui;
  const save = () => TB.save.data;

  const treasurePool = () => Object.keys(TB.TREASURES).filter(id => !TB.TREASURES[id].locked || save().treasures.includes(id));
  const weaponPool = slot => Object.keys(TB.WEAPONS).filter(id => TB.WEAPONS[id].slot === slot && save().weapons.includes(id));
  const worldList = () => ['candy', 'toy', 'kitchen'];
  const totalWorlds = () => 3 + (save().dream ? 1 : 0);

  function newRun() {
    const ch = TB.CHARACTERS[save().char];
    const maxHp = ch.hp + save().hpLv * 10;
    G.run = {
      char: save().char, main: ch.main, sub: ch.sub, mainLv: 0, subLv: 0, mainElem: null, subElem: null,
      ability: ch.ability, treasures: [], synergies: [], coins: save().startCoin * 20, stars: 0,
      kills: 0, world: 0, worldId: 'candy', depth: 0, done: [], bloodCount: 0, time: 0
    };
    G.player = { x: 80, y: TB.GROUND - 46, w: 34, h: 46, vx: 0, vy: 0, kvx: 0, face: 1, hp: maxHp, maxHp, inv: 0, dashT: 0, dashCd: 0, mainCd: 0, subCd: 0, skillCd: 0, combo: 0, comboT: 0, boostT: 0, driveT: 0, bubbleT: 0, dropT: 0, turretT: 0, shield: 0, jumpsLeft: 0, onGround: true, squash: 0 };
    save().runs++;
    TB.save.write();
    clearField();
    G.room = null;
  }

  function clearField() {
    Object.assign(G, { enemies: [], shots: [], foeShots: [], zones: [], fx: [], pending: [], lasers: [], hazards: [], cam: 0, hitstop: 0, shake: 0, slowT: 0, hurtT: 0 });
  }

  function chooseWorld() {
    const left = worldList().filter(w => !G.run.done.includes(w));
    if (!left.length && save().dream && !G.run.done.includes('dream')) left.push('dream');
    if (!left.length) return finish(true);
    G.state = 'menu';
    ui().worldSelect(left, id => {
      G.run.worldId = id; G.run.depth = 0; G.run.world = G.run.done.length;
      TB.audio.bgm(TB.WORLDS[id].bgm);
      if (G.run.world === 0 && !G.run.treasures.length) {
        offerTreasures('最初のお宝をえらぼう', 'ビルドの方向性を決める1つです', () => startRoom('battle'));
      } else startRoom('battle');
    });
  }

  /* ---------- 部屋 ---------- */
  function buildRoom(type) {
    const wid = G.run.worldId;
    const boss = type === 'boss';
    const width = boss ? TB.W : 2900;
    const platforms = [];
    const belts = [];
    if (boss) {
      platforms.push({ x: 90, y: 345, w: 150 }, { x: 720, y: 345, w: 150 });
    } else {
      for (let x = 360; x < width - 400; x += irand(250, 340)) {
        const high = Math.random() < .35;
        platforms.push({ x, y: high ? 260 : irand(350, 380), w: irand(130, 210) });
        if (high) platforms.push({ x: x - 90, y: 370, w: 100 });
      }
      if (wid === 'candy') for (const x of [620, 1500]) platforms.push({ x: x + irand(-80, 80), y: TB.GROUND - 16, w: 76, type: 'bounce' });
      if (wid === 'toy') for (const x of [480, 1050, 1650]) belts.push({ x, w: 260, dir: pick([-1, 1]) });
      if (wid === 'toy') platforms.forEach((p, i) => { if (i % 2) { p.type = 'belt'; p.dir = pick([-1, 1]); } });
      if (wid === 'dream') platforms.forEach((p, i) => { p.type = 'float'; p.baseX = p.x; p.phase = i; });
    }
    for (const p of platforms) p.type = p.type || 'solid';

    const foes = TB.WORLDS[wid].foes;
    const waves = [];
    if (type === 'battle' || type === 'elite') {
      const finale = wid === 'dream' && type === 'elite' && G.run.depth === 3;
      const n = finale ? 5 : type === 'elite' ? 3 : 4;
      for (let i = 0; i < n; i++) {
        const count = 2 + Math.min(2, G.run.world) + (i > 0 ? 1 : 0) - (G.run.world === 0 && G.run.depth === 0 ? 1 : 0);
        const list = [];
        for (let k = 0; k < count; k++) list.push({ kind: pick(foes) });
        if (type === 'elite') { list.length = Math.max(2, list.length - 1); list.push({ kind: pick(foes), elite: true }); }
        waves.push({ at: finale ? 0 : i * 640, x: finale ? 600 : 520 + i * 640, list, done: false });
      }
    }
    return { type, width, platforms, belts, waves, cleared: false, clearT: 0, sequential: wid === 'dream' && type === 'elite' && G.run.depth === 3, hazardT: 3 };
  }

  function startRoom(type) {
    clearField();
    G.room = buildRoom(type);
    const p = G.player;
    Object.assign(p, { x: 80, y: TB.GROUND - p.h, vx: 0, vy: 0, kvx: 0, face: 1, inv: .8, dashT: 0, mainCd: 0, subCd: 0, turretT: 0, driveT: 0, bubbleT: 0, boostT: 0 });
    p.shield = G.run.char === 'mochi' ? 1 : 0;
    if (G.run.treasures.includes('cake')) TB.combat.heal(8);
    if (type === 'boss') G.enemies.push(TB.foes.makeBoss(TB.WORLDS[G.run.worldId].boss));
    G.state = 'play';
    ui().close();
  }

  function spawnWave(w) {
    w.done = true;
    w.list.forEach((f, i) => G.enemies.push(TB.foes.make(f.kind, w.x + i * 90 + rand(-30, 30), f.elite)));
  }

  function updateRoom(dt) {
    const r = G.room, p = G.player;
    G.run.time += dt;
    for (const pl of r.platforms) if (pl.type === 'float') {
      const nx = pl.baseX + Math.sin(G.time * .9 + pl.phase) * 60;
      if (p.ground === pl) p.x += nx - pl.x;
      pl.x = nx;
    }
    if (p.onGround && p.y + p.h >= TB.GROUND) for (const b of r.belts) if (p.x + p.w / 2 > b.x && p.x + p.w / 2 < b.x + b.w) p.x = TB.clamp(p.x + b.dir * 90 * dt, 0, r.width - p.w);
    if (G.run.worldId === 'kitchen' && !r.cleared && r.type !== 'boss') {
      r.hazardT -= dt;
      if (r.hazardT <= 0) { r.hazardT = rand(2.2, 3.6); G.hazards.push({ x: TB.clamp(p.x + rand(-160, 240), 200, r.width - 100), warn: .9, on: 1, dmg: 9 * (1 + G.run.world * .2) }); }
    }
    for (const w of r.waves) {
      if (w.done) continue;
      if (r.sequential) { if (!G.enemies.length) spawnWave(w); break; }
      if (p.x + 420 > w.x) spawnWave(w);
    }
    if (!r.cleared && !G.enemies.length && r.waves.every(w => w.done) && p.hp > 0) {
      r.cleared = true; r.clearT = 0;
      G.foeShots = []; G.lasers = []; G.hazards = []; G.pending = [];
      G.run.stars += r.type === 'boss' ? 15 : r.type === 'elite' ? 6 : 3;
      TB.audio.play('get');
      if (r.type !== 'boss') ui().toast('クリア！ 右端の扉へ →');
    }
    if (r.cleared) {
      r.clearT += dt;
      if (r.type === 'boss' && r.clearT > 1.6) bossDown();
      else if (r.type !== 'boss' && p.x + p.w > r.width - 90 && p.y + p.h > TB.GROUND - 90) roomDone();
    }
  }

  function roomDone() {
    const type = G.room.type;
    G.state = 'menu';
    if (type === 'elite') {
      gainCoins(25);
      offerMixed('強敵撃破！ 豪華な報酬', [treasureCard(), treasureCard(), weaponCard(2)], next);
    } else offerTreasures('お宝をみつけた！', '1つ選んで装備します', next);
  }

  /* 次の行き先 */
  function next() {
    G.run.depth++;
    G.state = 'menu';
    if (G.run.worldId === 'dream') {
      if (G.run.depth > 3) { G.run.done.push('dream'); return chooseWorld(); }
      if (G.run.depth === 3) return ui().route([{ type: 'elite', label: '大連戦（最終）' }], () => startRoom('elite'));
    } else if (G.run.depth > 3) return chooseWorld();
    else if (G.run.depth === 3) return ui().route([{ type: 'boss' }, { type: 'shop', label: '直前の屋台' }], go);
    const types = shuffle(['battle', 'elite', 'chest', 'shop', 'event']).slice(0, 3);
    if (!types.some(t => t === 'battle' || t === 'elite')) types[0] = 'battle';
    ui().route(types.map(type => ({ type })), go);
  }

  function go(type) {
    if (type === 'battle' || type === 'elite' || type === 'boss') return startRoom(type);
    if (type === 'chest') {
      gainCoins(irand(10, 20));
      return offerTreasures('宝箱をあけた！', 'お宝を1つ選びます', next);
    }
    const toBoss = G.run.depth === 3;
    const leave = toBoss ? () => startRoom('boss') : next;
    if (type === 'shop') return ui().shop(shopStock(), leave);
    return ui().event(pick(EVENTS), leave);
  }

  /* ---------- 報酬 ---------- */
  function treasureCard(exclude = []) {
    const pool = treasurePool().filter(id => !G.run.treasures.includes(id) && !exclude.includes(id));
    if (!pool.length) return { kind: 'heal', amount: 40 };
    /* シナジーが狙えるお宝は少し出やすい */
    const bias = pool.filter(id => TB.SYNERGIES.some(s => s.need.includes(id) && s.need.some(n => n !== id && G.run.treasures.includes(n))));
    return { kind: 'treasure', id: bias.length && Math.random() < .45 ? pick(bias) : pick(pool) };
  }
  function weaponCard(lv = 1) {
    const slot = pick(['main', 'sub']);
    const id = pick(weaponPool(slot));
    const lucky = G.run.treasures.includes('clover');
    const elem = Math.random() < (lucky ? .9 : .65) ? pick(Object.keys(TB.ELEMENTS)) : null;
    return { kind: 'weapon', slot, id, elem, lv: Math.min(4, G.run.world + lv + (lucky && Math.random() < .5 ? 1 : 0)) };
  }
  function abilityCard() {
    return { kind: 'ability', id: pick(Object.keys(TB.ABILITIES).filter(a => a !== G.run.ability)) };
  }

  function offerTreasures(title, sub, done) {
    G.state = 'menu';
    const n = G.run.treasures.includes('clover') ? 4 : 3;
    const cards = [], used = [];
    for (let i = 0; i < n; i++) { const c = treasureCard(used); if (c.id) used.push(c.id); cards.push(c); }
    ui().reward(title, sub, cards, c => take(c, done), () => { gainCoins(15); done(); });
  }
  function offerMixed(title, cards, done) {
    G.state = 'menu';
    if (cards[1] && cards[0].id && cards[0].id === cards[1].id) cards[1] = treasureCard([cards[0].id]);
    ui().reward(title, '1つ選びます', cards, c => take(c, done), () => { gainCoins(15); done(); });
  }

  function take(card, done, cancel) {
    const r = G.run;
    if (card.kind === 'heal') TB.combat.heal(card.amount);
    else if (card.kind === 'ability') { r.ability = card.id; G.player.skillCd = 0; }
    else if (card.kind === 'weapon') { r[card.slot] = card.id; r[card.slot + 'Lv'] = card.lv; r[card.slot + 'Elem'] = card.elem; }
    else {
      if (r.treasures.length >= 10) {
        return ui().replace(card.id, idx => { if (idx >= 0) { r.treasures.splice(idx, 1); addTreasure(card.id); } else if (cancel) cancel(); done(); });
      }
      addTreasure(card.id);
    }
    TB.audio.play('get');
    done();
  }

  function addTreasure(id) {
    const r = G.run, p = G.player;
    r.treasures.push(id);
    const hadCake = p.cake;
    p.cake = r.treasures.includes('cake');
    if (p.cake && !hadCake) { p.maxHp += 40; p.hp += 40; }
    if (!p.cake && hadCake) { p.maxHp -= 40; p.hp = Math.min(p.hp, p.maxHp); }
    const now = TB.SYNERGIES.filter(s => s.need.every(n => r.treasures.includes(n)));
    for (const s of now) if (!r.synergies.includes(s.id)) ui().toast(`✨シナジー発動「${s.name}」：${s.desc}`, 3600);
    r.synergies = now.map(s => s.id);
    TB.audio.play('get');
  }

  function bossDown() {
    const wid = G.run.worldId;
    G.state = 'menu';
    save().bossKills[TB.WORLDS[wid].boss] = (save().bossKills[TB.WORLDS[wid].boss] || 0) + 1;
    TB.save.write();
    G.run.done.push(wid);
    TB.combat.heal(G.player.maxHp * .5);
    const lv = weaponCard(2);
    offerMixed(`${TB.BOSSES[TB.WORLDS[wid].boss].name} を倒した！（HP回復）`, [lv, treasureCard(), abilityCard()], chooseWorld);
  }

  /* ---------- ショップ・イベント ---------- */
  function shopStock() {
    const t = treasureCard(), t2 = treasureCard([t.id]);
    return [
      { card: t, price: 45 }, { card: t2, price: 45 },
      { card: weaponCard(1), price: 40 },
      { card: { kind: 'heal', amount: 45 }, price: 25 }
    ];
  }

  const EVENTS = [
    { title: '怪しい自販機', icon: '🤖', text: '「オカネ イラナイ。ゲンキ ヲ クレ」',
      options: [
        { label: 'HPを25わたしてお宝をもらう', ok: () => G.player.hp > 25, run: done => { G.player.hp -= 25; offerTreasures('ガコン！', '自販機から何か出てきた', done); } },
        { label: '立ち去る', run: done => done() }
      ] },
    { title: 'しゃべる泉', icon: '⛲', text: '「浸かる？ 飲む？」',
      options: [
        { label: '浸かる（HPを50%回復）', run: done => { TB.combat.heal(G.player.maxHp * .5); done(); } },
        { label: '飲む（最大HP+15）', run: done => { G.player.maxHp += 15; G.player.hp += 15; done(); } }
      ] },
    { title: '鍛冶の妖精', icon: '🧚', text: '「どっちを叩いてあげようか？」',
      options: [
        { label: 'メイン武器を+1強化', run: done => { G.run.mainLv++; TB.audio.play('get'); done(); } },
        { label: 'サブ武器を+1強化', run: done => { G.run.subLv++; TB.audio.play('get'); done(); } }
      ] },
    { title: '空から降ってきた箱', icon: '📦', text: 'ガタガタ震えている。開ける？',
      options: [
        { label: '開ける（60%でコイン80 / 40%で爆発しHP-20）', run: done => { if (Math.random() < .6) { gainCoins(80); ui().toast('コインがざくざく！'); } else { G.player.hp = Math.max(1, G.player.hp - 20); ui().toast('どかん！ HP-20'); } done(); } },
        { label: 'そっとしておく', run: done => done() }
      ] }
  ];

  function gainCoins(n) {
    if (G.run.treasures.includes('clover')) n = Math.round(n * 1.4);
    G.run.coins += n;
  }

  /* ---------- 終了 ---------- */
  function fail() {
    G.state = 'dying'; G.dyingT = 1.2;
    TB.audio.bgm(null); TB.audio.play('die');
  }
  function finish(win) {
    G.state = 'menu';
    G.paused = false;
    const earned = G.run.stars + Math.floor(G.run.coins * (win ? .2 : .1)) + (win ? 40 : 0);
    save().stars += earned;
    if (win) save().clears++;
    TB.save.write();
    TB.audio.bgm(null);
    ui().result(win, earned);
  }

  return {
    bind(g) { G = g; },
    start() { newRun(); chooseWorld(); },
    updateRoom, startRoom, take, gainCoins, fail, finish, totalWorlds, addTreasure, newRun
  };
})();
