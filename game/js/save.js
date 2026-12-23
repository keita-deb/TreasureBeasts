'use strict';
/* 恒久データ（LocalStorage） */
TB.save = (() => {
  const KEY = 'treasureBeasts.v1';
  const fresh = () => ({
    stars: 0,
    weaponLv: {},
    weapons: ['sword', 'hammer', 'gun', 'boomerang', 'spear', 'daggers'],
    treasures: [],          // 研究所で解放した分
    chars: ['mochi'],
    char: 'mochi',
    hats: ['none'],
    hat: 'none',
    auto: true,          // スマホの自動攻撃
    hpLv: 0,
    startCoin: 0,
    dream: false,
    bossKills: {},
    runs: 0,
    clears: 0
  });
  let data = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) data = Object.assign(fresh(), JSON.parse(raw));
  } catch (e) { console.warn('save load failed', e); }
  return {
    get data() { return data; },
    write() {
      try { localStorage.setItem(KEY, JSON.stringify(data)); }
      catch (e) { console.warn('save failed', e); }
    },
    reset() { data = fresh(); this.write(); },
    spend(n) {
      if (data.stars < n) return false;
      data.stars -= n; this.write(); return true;
    }
  };
})();
