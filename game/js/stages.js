'use strict';
/* 追加ワールド：海の底・おばけ屋敷・氷の遊園地、夢の浮遊島のボス。
   ワールドを足すときは、このファイルのように データ → 絵 → ボスAI を書く */
(() => {
  const { rand, clamp } = TB;

  Object.assign(TB.WORLDS, {
    sea:   { name: '海の底',     icon: '🐙', boss: 'octopus', bgm: 294, sky: ['#2f6fb5', '#7fe0e0'], ground: '#d9b877', top: '#ffe9b0', gimmick: '重力が弱く、泡の柱で浮く（↓で沈む）', foes: ['jelly', 'crab', 'puffer'] },
    ghost: { name: 'おばけ屋敷', icon: '👻', boss: 'lantern', bgm: 262, sky: ['#241a47', '#6b4a8c'], ground: '#4d3a63', top: '#8d6fae', gimmick: 'おばけは消えている間は攻撃が当たらない', foes: ['wisp', 'candle', 'pumpkin'] },
    ice:   { name: '氷の遊園地', icon: '⛄', boss: 'snowking', bgm: 415, sky: ['#9fd0ff', '#f2f9ff'], ground: '#a9c9ec', top: '#ffffff', gimmick: '床がすべる', foes: ['penguin', 'snowman', 'icebat'] }
  });
  TB.WORLDS.dream.boss = 'dreamer';
  TB.WORLDS.dream.foes = ['gumdrop', 'drone', 'pepper', 'wisp', 'icebat'];

  Object.assign(TB.ENEMIES, {
    jelly:   { name: 'ふわふわクラゲ', move: 'fly',    hp: 30, dmg: 10, w: 36, h: 40, speed: 70,  weak: 'thunder', resist: 'poison' },
    crab:    { name: 'はさみガニ',     move: 'walk',   hp: 56, dmg: 12, w: 48, h: 34, speed: 95,  weak: 'thunder', resist: 'fire' },
    puffer:  { name: 'ぷんぷんフグ',   move: 'shoot',  hp: 44, dmg: 11, w: 42, h: 42, speed: 45,  weak: 'poison',  resist: 'ice' },
    wisp:    { name: 'かくれんぼおばけ', move: 'ghost', hp: 36, dmg: 11, w: 38, h: 42, speed: 85,  weak: 'wind',    resist: 'poison' },
    candle:  { name: 'ろうそく番',     move: 'shoot',  hp: 42, dmg: 12, w: 28, h: 52, speed: 50,  weak: 'ice',     resist: 'fire' },
    pumpkin: { name: 'はねカボチャ',   move: 'hop',    hp: 48, dmg: 12, w: 44, h: 38, speed: 95,  weak: 'fire',    resist: 'wind' },
    penguin: { name: 'すべりペンギン', move: 'charge', hp: 50, dmg: 13, w: 38, h: 46, speed: 100, weak: 'fire',    resist: 'ice' },
    snowman: { name: 'ゆきだる兵',     move: 'shoot',  hp: 50, dmg: 11, w: 40, h: 54, speed: 35,  weak: 'fire',    resist: 'ice' },
    icebat:  { name: 'つららコウモリ', move: 'fly',    hp: 28, dmg: 10, w: 42, h: 26, speed: 125, weak: 'thunder', resist: 'ice' }
  });

  Object.assign(TB.BOSSES, {
    octopus:  { name: '大ダコ船長',       hp: 900,  dmg: 14, w: 160, h: 150, weak: 'thunder', resist: 'ice' },
    lantern:  { name: 'ちょうちん大王',   hp: 850,  dmg: 14, w: 130, h: 160, weak: 'wind',    resist: 'poison' },
    snowking: { name: '雪だるま王',       hp: 950,  dmg: 15, w: 140, h: 170, weak: 'fire',    resist: 'ice' },
    dreamer:  { name: '夢喰いモンスター', hp: 1100, dmg: 16, w: 150, h: 140, weak: 'thunder', resist: 'wind' }
  });

  /* ---------- 敵の絵（原点は足元中央） ---------- */
  const { ell, box, poly, eyes, INK } = TB.art;
  Object.assign(TB.art.extraEnemy, {
    jelly(c, w, h, t) {
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 10, -h * .45); c.quadraticCurveTo(i * 10 + Math.sin(t * 5 + i) * 8, -h * .2, i * 10, 2); c.strokeStyle = '#d98ce8'; c.lineWidth = 4; c.stroke(); }
      ell(c, 0, -h * .65, w / 2, h * .34, '#f3b6ffdd'); eyes(c, 3, -h * .63, 7, 3);
    },
    crab(c, w, h, t) {
      for (const s of [-1, 1]) { ell(c, s * w * .55, -h * .8 + Math.sin(t * 8) * 2, 10, 9, '#ff6b4a'); box(c, s * w * .3 - 3, -10, 6, 10, 2, '#ff6b4a'); }
      ell(c, 0, -h * .42, w * .45, h * .42, '#ff7d5c'); eyes(c, 2, -h * .55, 8, 3, true);
    },
    puffer(c, w, h) {
      for (let a = 0; a < 6.28; a += .7) poly(c, [Math.cos(a - .2) * w * .45, -h / 2 + Math.sin(a - .2) * h * .45, Math.cos(a) * w * .66, -h / 2 + Math.sin(a) * h * .66, Math.cos(a + .2) * w * .45, -h / 2 + Math.sin(a + .2) * h * .45], '#f2b84b', INK, 2);
      ell(c, 0, -h / 2, w * .48, h * .48, '#ffd86b'); eyes(c, 5, -h * .58, 8, 3, true); ell(c, 8, -h * .3, 5, 4, '#e0764a');
    },
    wisp(c, w, h, t) {
      c.beginPath(); c.arc(0, -h * .6, w / 2, Math.PI, 0);
      c.lineTo(w / 2, -4); for (let i = 3; i >= -3; i--) c.lineTo(i * w / 6.5, (i % 2 ? -12 : 0) + Math.sin(t * 7 + i) * 3);
      c.closePath(); c.fillStyle = '#eef2ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      eyes(c, 3, -h * .62, 7, 3.5); ell(c, 5, -h * .4, 4, 6, INK, null);
    },
    candle(c, w, h, t) {
      box(c, -w / 2, -h * .72, w, h * .72, 6, '#fff3d6');
      poly(c, [-8, -h * .74, Math.sin(t * 12) * 3, -h - 8, 8, -h * .74], '#ff9b3d', INK, 2);
      eyes(c, 2, -h * .46, 6, 2.5, true);
    },
    pumpkin(c, w, h) {
      ell(c, 0, -h / 2, w / 2, h / 2, '#ff9b3d'); ell(c, 0, -h / 2, w * .22, h / 2, null, '#d9741f', 2);
      box(c, -4, -h - 7, 8, 11, 2, '#5c8a3a'); eyes(c, 3, -h * .6, 9, 3, true);
      poly(c, [-10, -h * .3, -4, -h * .22, 2, -h * .32, 8, -h * .2, 14, -h * .3], null, INK, 2);
    },
    penguin(c, w, h) {
      ell(c, 0, -h / 2, w / 2, h / 2, '#3d4f7a'); ell(c, 4, -h * .4, w * .32, h * .36, '#fff', null);
      eyes(c, 6, -h * .66, 7, 3, true); poly(c, [8, -h * .56, 22, -h * .5, 8, -h * .45], '#ffb02e', INK, 2);
    },
    snowman(c, w, h) {
      ell(c, 0, -h * .3, w / 2, h * .3, '#fff'); ell(c, 0, -h * .72, w * .38, h * .25, '#fff');
      box(c, -10, -h - 8, 20, 14, 3, '#d9534f'); eyes(c, 3, -h * .76, 6, 2.5, true); poly(c, [5, -h * .7, 20, -h * .66, 5, -h * .63], '#ff8a3d', INK, 2);
    },
    icebat(c, w, h, t) {
      const f = Math.sin(t * 14) * 9;
      for (const s of [-1, 1]) poly(c, [s * 8, -h * .6, s * w * .75, -h - f, s * w * .5, -h * .2], '#a8d8ff');
      ell(c, 0, -h * .5, w * .28, h * .5, '#7fb4e8'); eyes(c, 2, -h * .55, 5, 2.5, true);
    }
  });

  /* ---------- ボスの絵 ---------- */
  Object.assign(TB.art.extraBoss, {
    octopus(c, b, t) {
      const { w, h } = b, col = b.enraged ? '#e8485f' : '#ff7a8a';
      for (let i = -3; i <= 3; i++) {
        c.beginPath(); c.moveTo(i * 18, -h * .35); c.quadraticCurveTo(i * 30, -h * .2 + Math.sin(t * 4 + i) * 14, i * 30 + Math.sin(t * 3 + i) * 10, -6);
        c.strokeStyle = INK; c.lineWidth = 20; c.lineCap = 'round'; c.stroke(); c.strokeStyle = col; c.lineWidth = 14; c.stroke();
      }
      ell(c, 0, -h * .62, w * .42, h * .38, col); eyes(c, 12, -h * .62, 22, 8, true); ell(c, 14, -h * .44, 12, b.tele ? 14 : 6, '#7a1f35');
      poly(c, [-55, -h * .92, 0, -h - 34, 55, -h * .92], '#2d3558'); ell(c, 0, -h - 4, 9, 9, '#fff');
    },
    lantern(c, b, t) {
      const { w, h } = b, sw = Math.sin(t * 2.5) * 6, col = b.enraged ? '#ff5a3d' : '#ff9b3d';
      ell(c, sw, -h * .5, w * .62, h * .52, '#ffb34733', null);
      box(c, -w * .28 + sw, -h, w * .56, 22, 6, '#3b2f52'); box(c, -w * .28 + sw, -30, w * .56, 22, 6, '#3b2f52');
      ell(c, sw, -h * .52, w * .48, h * .4, col);
      for (const dy of [-.72, -.32]) { c.beginPath(); c.ellipse(sw, -h * .52, w * .46, Math.abs(dy + .52) * h, 0, 0, 6.28); c.strokeStyle = '#d96a1f'; c.lineWidth = 2; c.stroke(); }
      eyes(c, sw + 8, -h * .6, 24, 9, true); poly(c, [sw - 30, -h * .4, sw, -h * (b.tele ? .18 : .34), sw + 38, -h * .4], '#5a1f2a');
      ell(c, sw + 8, -h * .28, 9, 15, '#ff6a8a');
    },
    snowking(c, b) {
      const { w, h } = b, col = b.enraged ? '#dbe9ff' : '#fff';
      ell(c, 0, -h * .26, w * .5, h * .27, col); ell(c, 0, -h * .66, w * .36, h * .23, col);
      for (const y of [-.34, -.22]) ell(c, 6, h * y, 7, 7, '#3b2f52', null);
      box(c, -w * .3, -h * .5, w * .6, 16, 7, '#4a7bd8');
      eyes(c, 8, -h * .7, 17, 6, true); poly(c, [14, -h * .64, 56, -h * .6, 14, -h * .57], '#ff8a3d');
      poly(c, [-32, -h * .84, -38, -h - 26, -14, -h - 2, 0, -h - 32, 14, -h - 2, 38, -h - 26, 32, -h * .84], '#8fe6ff');
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * w * .3, -h * .5); c.lineTo(s * w * .66, -h * .62); c.strokeStyle = '#7a5236'; c.lineWidth = 9; c.stroke(); }
    },
    dreamer(c, b, t) {
      const { w, h } = b, col = b.enraged ? '#b05ad6' : '#e79be8';
      for (const s of [-1, 1]) poly(c, [s * w * .3, -h * .6, s * w * .72, -h * .95 + Math.sin(t * 6) * 8, s * w * .66, -h * .5, s * w * .5, -h * .56, s * w * .46, -h * .3], '#8d7fb8');
      for (let a = 0; a < 6.28; a += .42) ell(c, Math.cos(a) * w * .34, -h * .5 + Math.sin(a) * h * .36, 20, 20, col, null);
      ell(c, 0, -h * .5, w * .36, h * .38, col, null);
      ell(c, 8, -h * .6, 27, 27, '#fff'); ell(c, 12, -h * .59, 14, 15, '#4fbf8a', null); ell(c, 14, -h * .59, 7, 8, INK, null); ell(c, 18, -h * .63, 4, 4, '#fff', null);
      ell(c, 8, -h * .28, 30, b.tele ? 18 : 8, '#5a1f5c'); for (const x of [-10, 22]) poly(c, [x, -h * .31, x + 6, -h * .22, x + 12, -h * .31], '#fff', null);
      for (const s of [-1, 1]) poly(c, [s * 22, -h * .84, s * 40, -h - 14, s * 46, -h * .78], '#9fd8ff');
    }
  });

  /* ---------- 背景（1区画ぶん） ---------- */
  Object.assign(TB.art.extraBg, {
    sea(c, x, k, t, n) {
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + 30 + i * 22, 470); c.quadraticCurveTo(x + 30 + i * 22 + Math.sin(t * 1.5 + i + n) * 22, 390, x + 34 + i * 22, 320 + i * 25 + k * 20); c.strokeStyle = '#2f9c7a'; c.lineWidth = 9; c.stroke(); }
      ell(c, x + 190, 470, 60, 40 + k * 20, k ? '#e8788f' : '#8f7ad6', null);
      ell(c, x + 140, 300 - ((t * 40 + n * 90) % 300), 7, 7, null, '#ffffffaa', 2);
    },
    ghost(c, x, k) {
      if (k === 1) { box(c, x + 200, 300, 12, 170, 4, '#1c1433', null); poly(c, [x + 206, 330, x + 160, 285, x + 206, 350], '#1c1433', null); poly(c, [x + 206, 310, x + 260, 265, x + 206, 330], '#1c1433', null); }
      box(c, x + 20, 250 + k * 30, 150, 220, 6, '#2c2050', null); poly(c, [x + 10, 250 + k * 30, x + 95, 185 + k * 30, x + 180, 250 + k * 30], '#201739', null);
      for (const [dx, dy] of [[48, 35], [112, 35], [48, 100], [112, 100]]) box(c, x + dx, 250 + k * 30 + dy, 28, 34, [14, 14, 2, 2], '#ffd86b99', null);
    },
    ice(c, x, k, t) {
      if (k === 0) {
        ell(c, x + 120, 270, 105, 105, null, '#6f97cc', 8);
        for (let i = 0; i < 8; i++) { const a = t * .3 + i * .785; c.beginPath(); c.moveTo(x + 120, 270); c.lineTo(x + 120 + Math.cos(a) * 105, 270 + Math.sin(a) * 105); c.strokeStyle = '#6f97cc'; c.lineWidth = 3; c.stroke(); ell(c, x + 120 + Math.cos(a) * 105, 270 + Math.sin(a) * 105, 14, 14, i % 2 ? '#ff9cc2' : '#ffd86b', null); }
        box(c, x + 112, 270, 16, 200, 4, '#6f97cc', null);
      } else for (let i = 0; i < 3; i++) poly(c, [x + 60 + k * 30, 300 + i * 40, x + 15 + k * 30, 370 + i * 45, x + 105 + k * 30, 370 + i * 45], '#7fb8b0', null);
    }
  });

  /* ---------- ボスAI ---------- */
  const G = () => TB.game;
  const cx = b => b.x + b.w / 2;
  const shot = (...a) => TB.foes.shot(...a);
  const later = (t, fn) => G().pending.push({ t, fn });
  const around = (n, i) => i * Math.PI * 2 / n;

  Object.assign(TB.foes.BOSS_AI, {
    octopus: [
      /* すみ鉄砲（扇状） */
      b => { for (let i = -3; i <= 3; i++) { const p = G().player, a = Math.atan2(p.y - b.y - 60, p.x - cx(b)) + i * .2; shot(cx(b), b.y + 60, Math.cos(a) * 270, Math.sin(a) * 270, b.dmg * .8, { r: 11, color: '#3b2f52' }); } b.cd = 1.8; },
      /* 足元から触手 */
      b => { for (let i = 0; i < 4; i++) later(i * .35, () => G().hazards.push({ x: G().player.x + 17, warn: .7, on: .5, dmg: b.dmg, kind: 'tentacle' })); b.cd = 2.6; },
      /* ゆっくり追いかける泡 */
      b => { for (const i of [-1, 0, 1]) shot(cx(b) + i * 60, b.y, i * 90, -140, b.dmg * .8, { homing: 1.6, r: 16, color: '#bff0ff', life: 4 }); b.cd = 2.2; }
    ],
    lantern: [
      /* 鬼火 */
      b => { const n = b.enraged ? 5 : 3; for (let i = 0; i < n; i++) later(i * .3, () => shot(cx(b), b.y + 40, rand(-150, 150), -220, b.dmg * .8, { homing: 2, r: 11, color: '#8fe6ff', life: 3.6 })); b.cd = 2.2; },
      /* 消えて近くに現れる */
      b => { b.state = 'warp'; b.stateT = .9; b.faded = true; b.burst = 8; },
      /* 火の粉の雨 */
      b => { for (let i = 0; i < 9; i++) later(i * .15, () => shot(rand(40, G().room.width - 40), 40, 0, 120, b.dmg * .8, { gravity: 340, r: 10, color: '#ff9b3d' })); b.cd = 2.4; }
    ],
    snowking: [
      /* 転がる雪玉 */
      b => { for (const k of [0, 1, 2]) later(k * .45, () => shot(cx(b) + b.face * 60, TB.GROUND - 24, b.face * 320, 0, b.dmg, { r: 22, color: '#ffffff', hard: true })); b.cd = 2.2; },
      /* つらら落とし */
      b => { for (let i = 0; i < 7; i++) later(i * .2, () => shot(clamp(G().player.x + rand(-220, 220), 30, G().room.width - 30), 30, 0, 60, b.dmg * .85, { gravity: 620, r: 11, color: '#8fe6ff' })); b.cd = 2.4; },
      /* 大ジャンプ */
      b => { b.state = 'leap'; b.vy = -880; b.lvx = clamp((G().player.x - cx(b)) / 1.03, -480, 480); }
    ],
    dreamer: [
      /* 重力反転：体が浮く */
      b => { G().floatT = 2.4; TB.ui.toast('ふわっ…体が浮いていく！', 1500); for (let i = 0; i < 8; i++) shot(cx(b), b.y + 60, Math.cos(around(8, i)) * 190, Math.sin(around(8, i)) * 190, b.dmg * .75, { r: 11, color: '#e79be8' }); b.cd = 3; },
      /* 幻のように消えて現れる */
      b => { b.state = 'warp'; b.stateT = .8; b.faded = true; b.burst = 12; },
      /* 星の雨と追いかける夢玉 */
      b => { for (let i = 0; i < 8; i++) later(i * .16, () => shot(rand(40, G().room.width - 40), 30, rand(-60, 60), 140, b.dmg * .8, { gravity: 300, r: 10, color: '#ffe58a' })); shot(cx(b), b.y, 0, -160, b.dmg * .8, { homing: 2.2, r: 15, color: '#9fd8ff', life: 4 }); b.cd = 2.4; }
    ]
  });
})();
