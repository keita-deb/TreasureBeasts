'use strict';
/* HTMLの画面（タイトル・拠点・報酬など）と、canvasのHUD */
TB.ui = (() => {
  let G = null, root = null, keys = [];
  const save = () => TB.save.data;

  /* html内の data-a="n" を handlers[n] に結びつける。数字キーでも選べる */
  function show(html, handlers, cls = '') {
    root.innerHTML = `<div class="screen ${cls}">${html}</div>`;
    keys = handlers;
    root.querySelectorAll('[data-a]').forEach(el => el.addEventListener('click', () => {
      TB.audio.unlock(); TB.audio.play('coin');
      handlers[+el.dataset.a]();
    }));
  }
  function close() { root.innerHTML = ''; keys = []; }

  function toast(msg, ms = 2000) {
    const d = document.createElement('div');
    d.textContent = msg;
    document.getElementById('toast').appendChild(d);
    setTimeout(() => d.remove(), ms);
  }

  const btn = (i, label, cls = '', disabled = false) => `<button data-a="${i}" class="${cls}" ${disabled ? 'disabled' : ''}>${label}</button>`;
  const controls = '<kbd>A</kbd><kbd>D</kbd>/<kbd>←</kbd><kbd>→</kbd> 移動　<kbd>Space</kbd>/<kbd>↑</kbd> ジャンプ　<kbd>J</kbd> メイン攻撃　<kbd>K</kbd> サブ攻撃　<kbd>Shift</kbd> 回避　<kbd>L</kbd> 特殊能力　<kbd>Esc</kbd> メニュー　<kbd>S</kbd>/<kbd>↓</kbd>+ジャンプ 足場から降りる';

  function cardInfo(c) {
    if (c.kind === 'heal') return { icon: '🍓', color: '#ffd0d8', name: 'げんきの実', tag: '回復', desc: `HPを${c.amount}回復する` };
    if (c.kind === 'ability') { const a = TB.ABILITIES[c.id]; return { icon: a.icon, color: '#d8ecff', name: a.name, tag: '特殊能力（L）', desc: `${a.desc}<br>再使用 ${a.cd}秒<br>いま：${TB.ABILITIES[G.run.ability].name}` }; }
    if (c.kind === 'weapon') {
      const w = TB.WEAPONS[c.id], el = c.elem && TB.ELEMENTS[c.elem];
      return { icon: w.icon, color: el ? el.color : '#e6e6f2', name: `${el ? el.name + 'の' : ''}${w.name} +${c.lv}`, tag: c.slot === 'main' ? 'メイン武器（J）' : 'サブ武器（K）',
        desc: `${w.desc}<br>威力 ${w.dmg}　間隔 ${w.cd}秒${el ? `<br>${el.name}：${el.desc}` : ''}<br>いま：${TB.WEAPONS[G.run[c.slot]].name} +${G.run[c.slot + 'Lv']}` };
    }
    const t = TB.TREASURES[c.id];
    const syn = TB.SYNERGIES.filter(s => s.need.includes(c.id)).map(s => {
      const other = s.need.find(n => n !== c.id);
      return G.run && G.run.treasures.includes(other) ? `✨発動：${s.name}` : `${TB.TREASURES[other].icon}と「${s.name}」`;
    }).join('<br>');
    return { icon: t.icon, color: t.color, name: t.name, tag: 'お宝', desc: t.desc, syn };
  }
  function cardHtml(i, c, extra = '', disabled = false) {
    const d = cardInfo(c);
    return `<button class="card" data-a="${i}" ${disabled ? 'disabled' : ''}>
      <span class="icon" style="background:${d.color}">${d.icon}</span><b>${d.name}</b><span class="tag">${d.tag}</span>
      <span class="desc">${d.desc}</span>${d.syn ? `<span class="syn">${d.syn}</span>` : ''}<span class="key">${extra || `[${i + 1}]`}</span></button>`;
  }
  const owned = () => G.run.treasures.map(id => `<span title="${TB.TREASURES[id].name}">${TB.TREASURES[id].icon}</span>`).join(' ') || '-';

  /* ---------- タイトル ---------- */
  function title() {
    G.state = 'title';
    TB.audio.bgm(null);
    show(`<div class="row">${btn(0, 'はじめる', 'primary')}${btn(1, 'あそびかた')}</div>`, [hub, help], 'title');
  }
  function help() {
    show(`<h2>あそびかた</h2><div class="panel" style="max-width:760px">${controls}<br><br>
      ・敵を全滅させると扉がひらきます。お宝を集めてシナジーを狙いましょう。<br>
      ・敵の頭上の「!」は攻撃の予告。<b>Shift</b>の回避中は無敵です。<br>
      ・属性の相性が合うと「弱点!」でダメージ1.5倍。<br>
      ・倒れても「星くず」は持ち帰れます。拠点で恒久的に強くなれます。<br>
      ・スマホは横向きで、画面のボタンで操作します。「攻撃：自動／手動」で切り替えられます。</div>${btn(0, 'もどる')}`, [title]);
  }

  /* ---------- 拠点 ---------- */
  function hub() {
    G.state = 'hub';
    TB.audio.bgm(null);
    const d = save(), ch = TB.CHARACTERS[d.char];
    show(`<h1>🏕️ ぼうけんの拠点</h1><span class="wallet">⭐ 星くず ${d.stars}</span>
      <div class="sub">いまの仲間：<b>${ch.name}</b>（${ch.type}）　冒険 ${d.runs}回 / 制覇 ${d.clears}回</div>
      <div class="row">${btn(0, '🔨 鍛冶屋')}${btn(1, '🔬 お宝研究所')}${btn(2, '🏠 仲間の家')}${btn(3, '🛍️ ショップ')}${btn(4, '📜 冒険者ギルド')}</div>
      ${btn(5, '🗺️ 冒険に出る', 'primary')}
      <div class="row">${btn(6, TB.audio.muted ? '🔇 音OFF' : '🔊 音ON', 'small')}${btn(7, 'タイトルへ', 'small')}${btn(8, 'セーブデータ消去', 'small')}</div>`,
      [smith, lab, friends, shopHats, guild, () => TB.run.start(), () => { TB.audio.toggle(); hub(); }, title, confirmReset]);
  }
  function confirmReset() {
    show(`<h2>セーブデータを消しますか？</h2><div class="sub">強化・解放・星くずがすべて最初に戻ります。</div>
      <div class="row">${btn(0, 'やめる', 'primary')}${btn(1, '消去する')}</div>`, [hub, () => { TB.save.reset(); hub(); }]);
  }

  /* 共通の一覧画面。rows: {icon,name,desc,label,disabled,act} */
  function listScreen(titleText, note, rows, again) {
    const acts = rows.map(r => () => { r.act(); again(); });
    acts.push(hub);
    show(`<h2>${titleText}</h2><span class="wallet">⭐ ${save().stars}</span><div class="sub">${note}</div>
      <div class="list">${rows.map((r, i) => `<div class="item"><span class="ico">${r.icon}</span><span class="txt"><b>${r.name}</b>${r.desc}</span>${btn(i, r.label, 'small', r.disabled)}</div>`).join('')}</div>
      ${btn(rows.length, '拠点にもどる')}`, acts);
  }
  const buy = (cost, fn) => () => { if (TB.save.spend(cost)) { fn(); TB.save.write(); TB.audio.play('get'); } };

  function smith() {
    const d = save();
    listScreen('🔨 鍛冶屋', '武器の恒久強化（1段階で威力+14%）と解放', Object.entries(TB.WEAPONS).map(([id, w]) => {
      const open = d.weapons.includes(id), lv = d.weaponLv[id] || 0;
      const cost = open ? 20 + lv * 20 : 50;
      return {
        icon: w.icon, name: `${w.name} ${open ? 'Lv' + lv : '（未解放）'}`, desc: w.desc,
        label: open && lv >= 5 ? '最大' : `${open ? '強化' : '解放'} ⭐${cost}`, disabled: d.stars < cost || lv >= 5,
        act: buy(cost, () => { if (open) d.weaponLv[id] = lv + 1; else d.weapons.push(id); })
      };
    }), smith);
  }
  function lab() {
    const d = save();
    const rows = Object.entries(TB.TREASURES).filter(([, t]) => t.locked).map(([id, t]) => {
      const open = d.treasures.includes(id);
      return { icon: t.icon, name: t.name, desc: t.desc, label: open ? '解放済' : `解放 ⭐${t.locked}`, disabled: open || d.stars < t.locked, act: buy(t.locked, () => d.treasures.push(id)) };
    });
    const note = '解放すると冒険中に出現します。<br>シナジー：' + TB.SYNERGIES.map(s => `${s.need.map(n => TB.TREASURES[n].icon).join('+')} ${s.name}`).join('　');
    listScreen('🔬 お宝研究所', note, rows, lab);
  }
  function friends() {
    const d = save();
    listScreen('🏠 仲間の家', '仲間を解放・交代します', Object.entries(TB.CHARACTERS).map(([id, c]) => {
      const open = d.chars.includes(id), on = d.char === id;
      return {
        icon: { mochi: '🍡', neko: '🐱', bolt: '🤖', puru: '🫧' }[id], name: `${c.name}（${c.type}）`,
        desc: `HP ${c.hp}　速さ ${c.speed}　能力：${TB.ABILITIES[c.ability].name}<br>得意：${TB.WEAPONS[c.favWeapon].name}・${TB.ELEMENTS[c.favElement].name}<br>${c.trait}`,
        label: on ? '選択中' : open ? '交代する' : `解放 ⭐${c.cost}`, disabled: on || (!open && d.stars < c.cost),
        act: open ? () => { d.char = id; TB.save.write(); } : buy(c.cost, () => { d.chars.push(id); d.char = id; })
      };
    }), friends);
  }
  function shopHats() {
    const d = save();
    listScreen('🛍️ ぼうしショップ', '見た目だけが変わります', Object.entries(TB.HATS).map(([id, h]) => {
      const open = d.hats.includes(id), on = d.hat === id;
      return { icon: h.icon, name: h.name, desc: '', label: on ? 'かぶり中' : open ? 'かぶる' : `購入 ⭐${h.cost}`, disabled: on || (!open && d.stars < h.cost),
        act: open ? () => { d.hat = id; TB.save.write(); } : buy(h.cost, () => { d.hats.push(id); d.hat = id; }) };
    }), shopHats);
  }
  function guild() {
    const d = save();
    const hpCost = 25 + d.hpLv * 20, coinCost = 30 + d.startCoin * 30;
    const kills = Object.entries(TB.BOSSES).map(([id, b]) => `${b.name} ×${d.bossKills[id] || 0}`).join('　');
    listScreen('📜 冒険者ギルド', `討伐記録：${kills}`, [
      { icon: '🏝️', name: '夢の浮遊島', desc: '3ワールドの後に挑める追加ステージ（ボス：夢喰いモンスター）', label: d.dream ? '解放済' : '解放 ⭐120', disabled: d.dream || d.stars < 120, act: buy(120, () => { d.dream = true; }) },
      { icon: '❤️', name: `体力の修行 Lv${d.hpLv}`, desc: '最大HPが永久に+10', label: d.hpLv >= 6 ? '最大' : `修行 ⭐${hpCost}`, disabled: d.hpLv >= 6 || d.stars < hpCost, act: buy(hpCost, () => d.hpLv++) },
      { icon: '👛', name: `おこづかい Lv${d.startCoin}`, desc: '冒険開始時のコイン+20', label: d.startCoin >= 3 ? '最大' : `支援 ⭐${coinCost}`, disabled: d.startCoin >= 3 || d.stars < coinCost, act: buy(coinCost, () => d.startCoin++) }
    ], guild);
  }

  /* ---------- 冒険中の画面 ---------- */
  function worldSelect(list, done) {
    const acts = list.map(id => () => done(id));
    show(`<h2>どのワールドへ行く？</h2><div class="sub">${G.run.done.length + 1} / ${TB.run.totalWorlds()} ワールド目　※後に回すほど敵が強くなります</div>
      <div class="row" style="max-width:620px">${list.map((id, i) => {
        const w = TB.WORLDS[id], b = w.boss && TB.BOSSES[w.boss];
        return `<button class="card compact" data-a="${i}"><span class="icon" style="background:linear-gradient(${w.sky[0]},${w.sky[1]})">${w.icon || { candy: '🍭', toy: '🧸', kitchen: '🍳', dream: '🏝️' }[id]}</span>
          <b>${w.name}</b><span class="desc">${b ? `ボス：${b.name}<br>弱点：${TB.ELEMENTS[b.weak].name}　耐性：${TB.ELEMENTS[b.resist].name}` : '最後は大連戦'}<br>${w.gimmick}</span><span class="key">[${i + 1}]</span></button>`;
      }).join('')}</div>`, acts);
  }

  function route(options, done) {
    const acts = options.map(o => () => done(o.type));
    show(`<h2>次はどっちへ？</h2><div class="sub">${TB.WORLDS[G.run.worldId].name}　${G.run.depth + 1}部屋目　HP ${Math.ceil(G.player.hp)}/${G.player.maxHp}　🪙 ${G.run.coins}<br>お宝：${owned()}</div>
      <div class="row">${options.map((o, i) => {
        const r = TB.ROOM_TYPES[o.type];
        return `<button class="card compact" data-a="${i}"><span class="icon" style="background:#f3e8ff">${r.icon}</span><b>${o.label || r.name}</b><span class="desc">${r.desc}</span><span class="key">[${i + 1}]</span></button>`;
      }).join('')}</div>`, acts);
  }

  function reward(titleText, sub, cards, pickFn, skip) {
    const acts = cards.map(c => () => pickFn(c));
    acts.push(skip);
    show(`<h2>${titleText}</h2><div class="sub">${sub}　／　お宝 ${G.run.treasures.length}/10：${owned()}</div>
      <div class="row">${cards.map((c, i) => cardHtml(i, c)).join('')}</div>${btn(cards.length, '受け取らずコイン+15', 'small')}`, acts);
  }

  function replace(newId, done) {
    const list = G.run.treasures;
    const acts = list.map((_, i) => () => done(i));
    acts.push(() => done(-1));
    show(`<h2>お宝がいっぱい（10/10）</h2><div class="sub">${TB.TREASURES[newId].icon} ${TB.TREASURES[newId].name} と入れかえるお宝を選んでください</div>
      <div class="row" style="max-width:900px">${list.map((id, i) => btn(i, `${TB.TREASURES[id].icon} ${TB.TREASURES[id].name}`)).join('')}</div>${btn(list.length, '入れかえない')}`, acts);
  }

  function shop(stock, leave) {
    const acts = stock.map(s => () => {
      if (G.run.coins < s.price || s.sold) return;
      G.run.coins -= s.price; s.sold = true;
      /* お宝の入れかえをやめた場合は返金する */
      TB.run.take(s.card, () => shop(stock, leave), () => { G.run.coins += s.price; s.sold = false; });
    });
    acts.push(leave);
    show(`<h2>🏪 たびの屋台</h2><div class="sub">所持 🪙 ${G.run.coins}　HP ${Math.ceil(G.player.hp)}/${G.player.maxHp}　お宝：${owned()}</div>
      <div class="row">${stock.map((s, i) => cardHtml(i, s.card, s.sold ? '売り切れ' : `🪙 ${s.price}`, s.sold || G.run.coins < s.price)).join('')}</div>${btn(stock.length, '店を出る →', 'primary')}`, acts);
  }

  function event(ev, leave) {
    const acts = ev.options.map(o => () => o.run(leave));
    show(`<div style="font-size:56px">${ev.icon}</div><h2>${ev.title}</h2><div class="sub">${ev.text}</div>
      <div class="row">${ev.options.map((o, i) => btn(i, o.label, '', o.ok && !o.ok())).join('')}</div>`, acts);
  }

  function result(win, earned) {
    const r = G.run;
    const min = Math.floor(r.time / 60), sec = String(Math.floor(r.time % 60)).padStart(2, '0');
    show(`<h1>${win ? '🎉 冒険大成功！' : '💫 ぼうけん失敗…'}</h1>
      <div class="panel" style="text-align:center">戦闘時間 ${min}:${sec}　倒した敵 ${r.kills}　突破ワールド ${r.done.length}<br>お宝：${owned()}<br>
      シナジー：${r.synergies.map(id => TB.SYNERGIES.find(s => s.id === id).name).join('・') || '-'}<br><b>持ち帰った星くず ⭐ +${earned}</b></div>
      ${btn(0, '拠点へ帰る', 'primary')}`, [hub]);
  }

  function pause() {
    G.state = 'menu';
    const r = G.run;
    show(`<h2>ポーズ</h2><div class="panel" style="max-width:860px">
      メイン：${TB.WEAPONS[r.main].icon}${TB.WEAPONS[r.main].name} +${r.mainLv}${r.mainElem ? `（${TB.ELEMENTS[r.mainElem].name}）` : ''}　サブ：${TB.WEAPONS[r.sub].icon}${TB.WEAPONS[r.sub].name} +${r.subLv}${r.subElem ? `（${TB.ELEMENTS[r.subElem].name}）` : ''}　能力：${TB.ABILITIES[r.ability].name}<br>
      ${r.treasures.map(id => `${TB.TREASURES[id].icon} <b>${TB.TREASURES[id].name}</b>：${TB.TREASURES[id].desc}`).join('<br>') || 'お宝はまだありません'}
      ${r.synergies.length ? '<br>✨ ' + r.synergies.map(id => TB.SYNERGIES.find(s => s.id === id).name).join(' / ') : ''}</div>
      <div class="sub">${controls}</div>
      <div class="row">${btn(0, 'つづける', 'primary')}${btn(1, TB.audio.muted ? '🔇 音OFF' : '🔊 音ON')}${btn(2, '冒険をあきらめる')}</div>`,
      [resume, () => { TB.audio.toggle(); pause(); }, () => TB.run.finish(false)]);
    G.paused = true;
  }
  /* flush しないと、同じ Esc 入力で直後にまたポーズしてしまう */
  function resume() { G.paused = false; G.state = 'play'; TB.input.flush(); close(); }

  /* ---------- HUD ---------- */
  function drawHUD(c) {
    const art = TB.art, p = G.player, r = G.run;
    const label = (s, x, y, size = 13, color = '#fff', align = 'left') => {
      c.font = `bold ${size}px "Hiragino Maru Gothic ProN", sans-serif`; c.textAlign = align;
      c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = art.INK; c.strokeText(s, x, y); c.fillStyle = color; c.fillText(s, x, y);
    };
    art.ell(c, 36, 36, 25, 25, '#fff1da');
    art.hero(c, 36, 55, r.char, { scale: .68, hat: 'none' });
    art.box(c, 68, 16, 230, 20, 10, '#43305c', '#fff', 2);
    if (p.hp > 0) art.box(c, 70, 18, 226 * p.hp / p.maxHp, 16, 8, p.hp < p.maxHp * .3 ? '#ff4d5e' : '#ff7fae', null);
    label(`HP ${Math.ceil(p.hp)} / ${p.maxHp}`, 183, 31, 12, '#fff', 'center');
    label(`🪙 ${r.coins}　⭐ ${r.stars}`, 70, 56);

    const slot = (x, icon, key, cd, max, elem) => {
      art.box(c, x, 64, 46, 46, 12, elem ? TB.ELEMENTS[elem].color : '#fff', art.INK, 2);
      c.font = '24px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(icon, x + 23, 95);
      if (cd > 0) { c.fillStyle = '#43305c99'; c.fillRect(x + 3, 67, 40, 40 * Math.min(1, cd / max)); }
      label(key, x + 42, 112, 11, '#ffe58a', 'right');
    };
    slot(12, TB.WEAPONS[r.main].icon, 'J', p.mainCd, TB.WEAPONS[r.main].cd, r.mainElem);
    slot(64, TB.WEAPONS[r.sub].icon, 'K', p.subCd, TB.WEAPONS[r.sub].cd, r.subElem);
    slot(116, TB.ABILITIES[r.ability].icon, 'L', p.skillCd, TB.ABILITIES[r.ability].cd);
    slot(168, '💨', 'Shift', p.dashCd, TB.CHARACTERS[r.char].dashCd);

    for (let i = 0; i < 10; i++) {
      /* スマホは左下がボタンになるので、お宝は上に並べる */
      const x = 12 + i * 32, y = TB.touch.on ? 118 : TB.H - 40, id = r.treasures[i];
      art.box(c, x, y, 28, 28, 8, id ? TB.TREASURES[id].color : '#ffffff55', art.INK, 2);
      if (id) { c.font = '17px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(TB.TREASURES[id].icon, x + 14, y + 21); }
    }
    r.synergies.forEach((id, i) => label('✨' + TB.SYNERGIES.find(s => s.id === id).name, 12 + (i % 4) * 130, TB.touch.on ? 162 + Math.floor(i / 4) * 18 : TB.H - 48 - Math.floor(i / 4) * 18, 12, '#ffe58a'));

    const room = G.room;
    label(`${TB.WORLDS[r.worldId].name}　${r.world + 1}-${r.depth + 1}${room.type === 'elite' ? '　強敵' : ''}`, TB.W - 14, 28, 15, '#fff', 'right');
    if (room.waves.length) label(`敵の波 ${room.waves.filter(w => w.done).length}/${room.waves.length}`, TB.W - 14, 48, 12, '#fff', 'right');

    const b = G.enemies.find(e => e.isBoss);
    if (b) {
      art.box(c, 330, 46, 420, 18, 9, '#43305c', '#fff', 2);
      art.box(c, 332, 48, 416 * Math.max(0, b.hp) / b.maxHp, 14, 7, b.enraged ? '#ff4d5e' : '#ffb02e', null);
      label(`👑 ${b.name}　弱点:${TB.ELEMENTS[b.weak].name} 耐性:${TB.ELEMENTS[b.resist].name}`, 540, 36, 14, '#fff', 'center');
    }
  }

  return {
    bind(g) {
      G = g; root = document.getElementById('ui');
      window.addEventListener('keydown', e => {
        const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
        if (m && !e.repeat) { const el = root.querySelector(`[data-a="${+m[1] - 1}"]`); if (el && !el.disabled) el.click(); }
        if (e.code === 'Escape' && G.paused && !e.repeat) resume();
      });
    },
    show, close, toast, title, hub, worldSelect, route, reward, replace, shop, event, result, pause, drawHUD
  };
})();
