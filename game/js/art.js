'use strict';
/* すべてコード描画のオリジナル仮素材 */
TB.art = (() => {
  const INK = '#43305c';

  function ell(c, x, y, rx, ry, fill, stroke = INK, lw = 3) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function box(c, x, y, w, h, r, fill, stroke = INK, lw = 3) {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  }
  function poly(c, pts, fill, stroke = INK, lw = 3) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
  }
  /* 追加ワールド（stages.js）の絵を登録する場所 */
  const extraEnemy = {}, extraBoss = {}, extraBg = {};

  function eyes(c, x, y, gap, r, angry) {
    for (const s of [-1, 1]) {
      ell(c, x + s * gap, y, r, r * 1.25, INK, null);
      ell(c, x + s * gap + r * .3, y - r * .4, r * .35, r * .35, '#fff', null);
      if (angry) {
        c.beginPath(); c.lineWidth = 3; c.strokeStyle = INK;
        c.moveTo(x + s * (gap + r * 1.6), y - r * 2.4); c.lineTo(x + s * (gap - r), y - r * 1.4); c.stroke();
      }
    }
  }

  function hat(c, id, top) {
    if (id === 'crown') poly(c, [-13, top + 4, -15, top - 14, -6, top - 5, 0, top - 18, 6, top - 5, 15, top - 14, 13, top + 4], '#ffd43d');
    if (id === 'straw') { ell(c, 0, top + 4, 27, 7, '#f2cd78'); box(c, -13, top - 12, 26, 16, 8, '#f2cd78'); box(c, -13, top - 2, 26, 5, 1, '#e2574c', null); }
    if (id === 'wizard') { poly(c, [-18, top + 5, 2, top - 30, 18, top + 5], '#7a63d6'); ell(c, 2, top - 30, 4, 4, '#ffe58a'); }
    if (id === 'ribbon') { poly(c, [0, top, -18, top - 12, -18, top + 8], '#ff6fa6'); poly(c, [0, top, 18, top - 12, 18, top + 8], '#ff6fa6'); ell(c, 0, top, 5, 5, '#ff9cc2'); }
  }

  /* 主人公と仲間。(x,y) は足元中央 */
  function hero(c, x, y, id, o = {}) {
    const ch = TB.CHARACTERS[id];
    const t = o.t || 0, face = o.face || 1, sc = o.scale || 1;
    const sq = o.squash || (o.moving ? Math.sin(t * 16) * .06 : Math.sin(t * 3) * .025);
    c.save();
    c.translate(x, y);
    c.scale(face * sc * (1 + sq), sc * (1 - sq));
    const step = o.moving ? Math.sin(t * 16) * 6 : 0;
    if (id !== 'puru') {
      ell(c, -10 + step, -4, 8, 5, ch.color);
      ell(c, 10 - step, -4, 8, 5, ch.color);
    }
    if (id === 'neko') {
      poly(c, [-20, -36, -20, -58, -4, -46], ch.color);
      poly(c, [20, -36, 20, -58, 4, -46], ch.color);
      c.beginPath(); c.moveTo(-18, -14); c.quadraticCurveTo(-40, -16, -32, -38 + step);
      c.strokeStyle = INK; c.lineWidth = 9; c.lineCap = 'round'; c.stroke();
      c.strokeStyle = ch.color; c.lineWidth = 4; c.stroke();
    }
    if (id === 'mochi') { ell(c, -14, -43, 8, 9, ch.color); ell(c, 14, -43, 8, 9, ch.color); }
    if (id === 'bolt') {
      c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -60); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      ell(c, 0, -62, 5, 5, '#ff9f2e');
      box(c, -22, -48, 44, 44, 13, ch.color);
      box(c, -16, -40, 34, 22, 8, '#2d3558', null);
      ell(c, -5, -29, 4, 5, '#6ff0ff', null); ell(c, 10, -29, 4, 5, '#6ff0ff', null);
    } else if (id === 'puru') {
      c.beginPath();
      c.moveTo(-27, 0); c.bezierCurveTo(-30, -30, -14, -48, 0, -48);
      c.bezierCurveTo(14, -48, 30, -30, 27, 0); c.closePath();
      c.fillStyle = ch.color; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      ell(c, -12, -34, 5, 8, '#ffffff99', null);
      eyes(c, 6, -22, 8, 3.5);
    } else {
      ell(c, 0, -25, 24, 23, ch.color);
      eyes(c, 6, -29, 8, 3.5, o.angry);
      ell(c, -8, -20, 4, 3, '#ff9bb0', null); ell(c, 19, -20, 3, 3, '#ff9bb0', null);
      c.beginPath(); c.arc(6, -22, 3.5, .15, Math.PI - .15); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
    }
    if (id === 'mochi' || id === 'neko') {
      box(c, -20, -14, 40, 8, 4, ch.scarf, INK, 2);
      poly(c, [-18, -12, -36, -16 + step, -32, -2 + step], ch.scarf, INK, 2);
    }
    hat(c, o.hat, id === 'puru' ? -47 : -47);
    c.restore();
  }

  /* 敵。(x,y) は足元中央、w,h は当たり判定サイズ */
  function enemy(c, e, t) {
    const { w, h } = e, id = e.kind;
    const x = e.x + w / 2, y = e.y + h;
    const bob = Math.sin(t * 6 + e.seed);
    c.save();
    c.translate(x, y);
    c.scale(e.face || 1, 1);
    if (e.elite) { ell(c, 0, -h / 2, w * .75, h * .7, '#ff4f6d33', '#ff4f6d', 2); }
    if (id === 'gumdrop') {
      c.beginPath(); c.moveTo(-w / 2, 0); c.bezierCurveTo(-w / 2, -h * 1.3, w / 2, -h * 1.3, w / 2, 0); c.closePath();
      c.fillStyle = '#ff7fb5'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      ell(c, -w * .2, -h * .68, 4, 6, '#ffffffaa', null);
      eyes(c, 5, -h * .45, 7, 3, true);
    } else if (id === 'candybee') {
      ell(c, -8, -h - 2 + bob * 4, 9, 13, '#ffffffcc');
      ell(c, 8, -h - 2 - bob * 4, 9, 13, '#ffffffcc');
      ell(c, 0, -h / 2, w / 2, h / 2, '#ffd14f');
      box(c, -6, -h + 2, 6, h - 4, 2, '#f0564a', null);
      eyes(c, 9, -h * .55, 4, 2.5, true);
    } else if (id === 'cupcake') {
      poly(c, [-w * .4, 0, -w / 2, -h * .48, w / 2, -h * .48, w * .4, 0], '#d79a62');
      ell(c, 0, -h * .62, w / 2, h * .24, '#fff1f6'); ell(c, 0, -h * .82, w * .32, h * .18, '#ff9cc2');
      ell(c, 0, -h, 6, 6, '#f0564a');
      eyes(c, 4, -h * .34, 8, 3, true);
    } else if (id === 'donut') {
      c.save(); c.translate(0, -h / 2); c.rotate((e.roll || 0));
      ell(c, 0, 0, w / 2, h / 2, '#e8ad6a'); ell(c, 0, 0, w * .38, h * .38, '#ff8fbb', null);
      ell(c, 0, 0, w * .13, h * .13, '#fff6e8');
      for (let i = 0; i < 6; i++) box(c, Math.cos(i) * 12 - 2, Math.sin(i) * 12 - 1, 6, 3, 1, ['#fff', '#6fd3ff', '#ffe58a'][i % 3], null);
      c.restore();
      eyes(c, 0, -h * .72, 9, 3, true);
    } else if (id === 'windup') {
      box(c, -w / 2, -h * .62, w, h * .55, 6, '#e2574c');
      box(c, -w * .4, -h, w * .8, h * .4, 8, '#ffe0bd');
      box(c, -w * .42, -h - 7, w * .84, 10, 3, '#3d5ba9');
      eyes(c, 4, -h * .8, 6, 2.5, true);
      c.save(); c.translate(-w / 2 - 6, -h * .4); c.rotate(t * 4); box(c, -9, -3, 18, 6, 3, '#ffd45e'); c.restore();
      box(c, -w * .35, -8, 10, 8, 2, INK, null); box(c, w * .1, -8, 10, 8, 2, INK, null);
    } else if (id === 'drone') {
      box(c, -w * .5, -h - 6 + bob, w, 4, 2, '#9fb0d8', null);
      box(c, -2, -h - 4, 4, 8, 1, INK, null);
      ell(c, 0, -h / 2, w / 2, h / 2, '#8fd0c8');
      ell(c, 7, -h / 2, 7, 7, '#fff'); ell(c, 9, -h / 2, 3, 3, '#e2574c', null);
    } else if (id === 'jackbox') {
      box(c, -w / 2, -h * .55, w, h * .55, 5, '#7a63d6');
      poly(c, [-4, -h * .4, 4, -h * .28, -4, -h * .16, -12, -h * .28], '#ffd45e', null);
      c.beginPath(); c.moveTo(0, -h * .55); for (let i = 1; i <= 4; i++) c.lineTo(i % 2 ? 7 : -7, -h * .55 - i * 4);
      c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      ell(c, 0, -h * .92 + bob * 2, 14, 13, '#fff');
      eyes(c, 2, -h * .94 + bob * 2, 5, 2.5, true); ell(c, 2, -h * .84 + bob * 2, 4, 3, '#f0564a', null);
    } else if (id === 'topspin') {
      poly(c, [-w / 2, -h * .65, 0, -h, w / 2, -h * .65, 0, 0], '#5fa8ff');
      box(c, -w / 2, -h * .7, w, 10, 5, '#ffd45e');
      box(c, -3 + Math.sin(t * 20) * 3, -h - 10, 6, 11, 2, '#f0564a');
      eyes(c, 2, -h * .45, 7, 3, true);
    } else if (id === 'egg') {
      ell(c, 0, -h / 2, w / 2, h / 2, '#fffaf0');
      poly(c, [-w / 2, -h * .42, -8, -h * .3, 0, -h * .45, 8, -h * .3, w / 2, -h * .42], null, INK, 2);
      eyes(c, 4, -h * .62, 7, 3, true);
    } else if (id === 'pepper') {
      c.beginPath(); c.moveTo(-w / 2, -h * .7); c.quadraticCurveTo(-w * .7, -5, w * .3, 0);
      c.quadraticCurveTo(w * .1, -h * .3, w / 2, -h * .7); c.quadraticCurveTo(0, -h, -w / 2, -h * .7);
      c.fillStyle = '#f0453a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      box(c, -4, -h - 6, 8, 12, 3, '#5cb85c');
      eyes(c, 1, -h * .6, 6, 2.5, true);
    } else if (id === 'toast') {
      box(c, -w / 2, -h, w, h, [18, 18, 6, 6], '#d8904f');
      box(c, -w * .37, -h * .85, w * .74, h * .75, [13, 13, 4, 4], '#ffe6b8', null);
      eyes(c, 4, -h * .52, 8, 3, true);
    } else if (id === 'spoon') {
      box(c, -4, -h * .65, 8, h * .65, 4, '#cfd8e6');
      ell(c, 0, -h * .75, w / 2, h * .26, '#e6edf7');
      eyes(c, 3, -h * .76, 5, 2.5, true);
    } else if (extraEnemy[id]) extraEnemy[id](c, w, h, t);
    c.restore();
  }

  function boss(c, b, t) {
    const { w, h } = b, x = b.x + w / 2, y = b.y + h;
    c.save();
    c.translate(x, y);
    c.scale(b.face, 1);
    const sc = b.enraged ? 1.08 : 1;
    c.scale(sc, sc);
    if (b.kind === 'gummy') {
      const s = Math.sin(t * 4) * .04 + (b.tele ? .1 : 0);
      c.scale(1 + s, 1 - s);
      const col = b.enraged ? '#ff4d8d' : '#ff7fb5';
      ell(c, -w * .28, -h * .9, 22, 22, col); ell(c, w * .28, -h * .9, 22, 22, col);
      ell(c, 0, -h * .45, w * .5, h * .47, col);
      ell(c, -w * .46, -h * .38, 20, 34, col); ell(c, w * .46, -h * .38, 20, 34, col);
      ell(c, -w * .22, -h * .68, 11, 17, '#ffffff77', null);
      eyes(c, 12, -h * .6, 24, 8, true);
      ell(c, 12, -h * .38, 20, b.tele ? 18 : 8, '#8a1f4d');
      poly(c, [-34, -h * .93, -40, -h - 30, -16, -h - 6, 0, -h - 36, 16, -h - 6, 40, -h - 30, 34, -h * .93], '#ffd43d');
    } else if (b.kind === 'robot') {
      const col = b.enraged ? '#d9605a' : '#8d9bc4';
      box(c, -w * .34, -40, 30, 40, 6, '#5b678f'); box(c, w * .1, -40, 30, 40, 6, '#5b678f');
      box(c, -w * .42, -h * .66, w * .84, h * .46, 16, col);
      ell(c, 0, -h * .43, 17, 17, b.tele ? '#ff5a5a' : '#6ff0ff');
      box(c, -w * .28, -h * .98, w * .56, h * .3, 12, '#cdd6ee');
      box(c, -w * .2, -h * .92, w * .42, h * .18, 8, '#2d3558', null);
      eyes2(c, 8, -h * .83, 14, b.tele ? '#ff5a5a' : '#6ff0ff');
      const sw = Math.sin(t * 3) * 8;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * w * .4, -h * .58); c.quadraticCurveTo(s * w * .72, -h * .5, s * w * .56, -h * .28 + sw * s);
        c.strokeStyle = INK; c.lineWidth = 20; c.stroke(); c.strokeStyle = '#5b678f'; c.lineWidth = 13; c.stroke();
        ell(c, s * w * .56, -h * .24 + sw * s, 20, 20, col);
      }
      box(c, -3, -h - 16, 6, 16, 2, INK, null); ell(c, 0, -h - 18, 8, 8, '#ff9f2e');
    } else if (extraBoss[b.kind]) {
      extraBoss[b.kind](c, b, t);
    } else {
      const col = b.enraged ? '#8a3b34' : '#55546b';
      box(c, -w * .9, -h * .56, w * .5, 22, 10, '#c98a52');
      ell(c, 0, -h * .5, w * .5, h * .5, col);
      ell(c, 0, -h * .5, w * .38, h * .38, b.enraged ? '#5c241f' : '#3b3a4d', null);
      eyes2(c, 8, -h * .6, 24, '#ffb02e', true);
      ell(c, 8, -h * .34, 24, b.tele ? 17 : 9, '#ff7a3d');
      box(c, -26, -h - 30, 52, 30, 14, '#fff'); box(c, -20, -h - 6, 40, 14, 3, '#fff');
      box(c, w * .46, -h * .9, 9, 70, 4, '#c98a52'); box(c, w * .38, -h * 1.12, 34, 36, 7, '#9aa3b5');
    }
    c.restore();
  }
  function eyes2(c, x, y, gap, col, angry) {
    for (const s of [-1, 1]) {
      poly(c, [x + s * gap - 9, y - (angry ? s * 6 : 0), x + s * gap + 9, y + (angry ? s * 6 : 0), x + s * gap, y + 11], col, null);
    }
  }

  /* 背景（視差2層） */
  function background(c, world, cam, t) {
    const W = TB.W, H = TB.H, wd = TB.WORLDS[world];
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, wd.sky[0]); g.addColorStop(1, wd.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const rep = (par, span, fn) => {
      const off = -((cam * par) % span);
      for (let i = -1, x = off - span; x < W + span; i++, x += span) fn(x, Math.floor((cam * par) / span) + i);
    };
    rep(.1, 330, x => { for (const [dx, dy, r] of [[0, 0, 34], [32, -12, 42], [70, 2, 30]]) ell(c, x + dx + 60, 90 + dy, r, r * .7, '#ffffff99', null); });
    c.globalAlpha = .7;
    rep(.3, 290, (x, n) => {
      const k = Math.abs(n) % 3;
      if (world === 'candy') {
        if (k === 0) { box(c, x + 66, 270, 10, 200, 4, '#fff', null); ell(c, x + 71, 250, 54, 54, '#ff9cc2', null); c.beginPath(); for (let a = 0; a < 15; a += .3) c.lineTo(x + 71 + Math.cos(a) * a * 3.4, 250 + Math.sin(a) * a * 3.4); c.strokeStyle = '#fff'; c.lineWidth = 7; c.stroke(); }
        else if (k === 1) { box(c, x + 20, 350, 150, 120, 14, '#ffd9a8', null); box(c, x + 45, 290, 100, 65, 14, '#fff0f6', null); ell(c, x + 95, 278, 15, 15, '#f0564a', null); }
        else { ell(c, x + 90, 480, 130, 150, '#f7b6d2', null); }
      } else if (world === 'toy') {
        box(c, x + 30, 260 + k * 40, 90, 220, 6, '#5d6bb0', null);
        c.save(); c.translate(x + 190, 250 + k * 50); c.rotate(t * (k - 1 || .5));
        ell(c, 0, 0, 36, 36, '#6e7cc4', null);
        for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); box(c, -8, -50, 16, 20, 3, '#6e7cc4', null); }
        ell(c, 0, 0, 13, 13, wd.sky[1], null); c.restore();
      } else if (world === 'kitchen') {
        if (k === 0) { box(c, x + 30, 300, 120, 170, 14, '#e8a86e', null); box(c, x + 20, 286, 140, 24, 10, '#f5c792', null); }
        else if (k === 1) { ell(c, x + 100, 260, 75, 75, '#c9805a', null); box(c, x + 160, 250, 110, 20, 9, '#c9805a', null); }
        else { ell(c, x + 90, 360, 55, 40, '#fff', null); ell(c, x + 96, 356, 20, 18, '#ffd14f', null); }
      } else if (extraBg[world]) {
        extraBg[world](c, x, k, t, n);
      } else {
        const fy = 230 + k * 70 + Math.sin(t + n) * 8;
        poly(c, [x + 30, fy, x + 180, fy, x + 130, fy + 60, x + 100, fy + 40, x + 70, fy + 75], '#7e6bbd', null);
        ell(c, x + 105, fy, 76, 14, '#a9e4cc', null); ell(c, x + 90, fy - 34, 30, 30, '#ffc4e6', null);
      }
    });
    c.globalAlpha = 1;
    if (world === 'dream') for (let i = 0; i < 40; i++) ell(c, (i * 197 - cam * .05 % W + W) % W, (i * 83) % 260, 2, 2, '#fff', null);
  }

  return { ell, box, poly, eyes, hero, enemy, boss, background, INK, extraEnemy, extraBoss, extraBg };
})();
