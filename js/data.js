'use strict';
/* ゲームの定義データ。バランス調整はまずこのファイルを触る */

TB.ELEMENTS = {
  fire:    { name: '炎', color: '#ff7a3d', desc: '継続ダメージ' },
  ice:     { name: '氷', color: '#6fd3ff', desc: '減速・凍結' },
  thunder: { name: '雷', color: '#ffd93d', desc: '周囲に連鎖' },
  wind:    { name: '風', color: '#6fe3b0', desc: '大きくノックバック・攻撃が速い' },
  poison:  { name: '毒', color: '#b06fe8', desc: '重なる継続ダメージ' }
};

TB.WEAPONS = {
  /* main */
  sword:   { slot: 'main', name: 'もちもち剣', icon: '🗡️', dmg: 15, cd: .30, range: 66, height: 62, knock: 190, desc: '3段目が強い近距離コンボ' },
  hammer:  { slot: 'main', name: 'どすんハンマー', icon: '🔨', dmg: 40, cd: .72, range: 74, height: 80, knock: 420, desc: '遅いが高威力。地面に衝撃波' },
  spear:   { slot: 'main', name: 'ながい槍', icon: '🔱', dmg: 19, cd: .42, range: 128, height: 30, knock: 250, desc: '長いリーチ。少し踏み込む' },
  daggers: { slot: 'main', name: 'ちくちく双剣', icon: '⚔️', dmg: 8, cd: .14, range: 50, height: 50, knock: 70, desc: '超高速の連続攻撃' },
  /* sub */
  gun:       { slot: 'sub', name: 'ポップガン', icon: '🔫', dmg: 11, cd: .34, speed: 640, desc: '遠くまで届く射撃' },
  boomerang: { slot: 'sub', name: 'くるりブーメラン', icon: '🪃', dmg: 14, cd: .85, speed: 520, desc: '往復して2回当たる貫通攻撃' },
  magic:     { slot: 'sub', name: 'ほしの杖', icon: '🪄', dmg: 26, cd: 1.15, radius: 80, desc: '前方の敵を狙う範囲魔法' },
  bomb:      { slot: 'sub', name: 'ぽんぽん爆弾', icon: '💣', dmg: 48, cd: 1.3, radius: 105, desc: '置いて少し後に大爆発' }
};

/* お宝。tags はシナジー判定と出現演出に使う */
TB.TREASURES = {
  split:   { name: '分裂の宝石', icon: '💎', color: '#b8e8ff', desc: '弾が3つに分裂する。近接は命中時に破片を2つ飛ばす' },
  explode: { name: '爆発の歯車', icon: '⚙️', color: '#ffd1a1', desc: '攻撃が当たった場所で爆発が起きる' },
  thunder: { name: '雷のしずく', icon: '⚡', color: '#fff0a1', desc: '雷属性を付与。攻撃が周囲の敵へ連鎖する' },
  vampire: { name: '吸血コイン', icon: '🪙', color: '#ffb3c1', desc: '与えたダメージの4%だけHPが回復する' },
  homing:  { name: '追尾の羽根', icon: '🪶', color: '#d9f7c5', desc: '弾や破片が敵を追いかける' },
  fire:    { name: '炎の心臓', icon: '❤️‍🔥', color: '#ffc0a8', desc: 'すべての攻撃に炎属性を付与する' },
  giant:   { name: '巨人のボタン', icon: '🔘', color: '#e8d4ff', desc: '攻撃範囲と弾の大きさが1.45倍' },
  wind:    { name: '風の羽根', icon: '🍃', color: '#c9f5e0', desc: '攻撃速度+30%。風属性を付与' },
  ice:     { name: '氷の結晶', icon: '❄️', color: '#d0f3ff', desc: '氷属性を付与。敵を凍らせる' },
  clover:  { name: '幸運のクローバー', icon: '🍀', color: '#cdf5b8', desc: 'レアな報酬が出やすくなり、コインも増える' },
  venom:   { name: 'どくどくキノコ', icon: '🍄', color: '#e6c9ff', desc: '毒属性を付与。重ねるほど痛い' },
  echo:    { name: 'やまびこ貝', icon: '🐚', color: '#ffd9ec', desc: '近接攻撃を振るたび斬撃波が飛ぶ' },
  orbit:   { name: '月のビー玉', icon: '🔮', color: '#d4d8ff', desc: '玉が体の周りを回り、触れた敵を攻撃する' },
  spring:  { name: 'ばねの靴', icon: '👟', color: '#ffe3b0', desc: '2段ジャンプ。着地で衝撃波', locked: 40 },
  cloak:   { name: 'かげのマント', icon: '🧣', color: '#c9c4e0', desc: '回避した跡に爆弾がこぼれる', locked: 60 },
  dice:    { name: 'きまぐれサイコロ', icon: '🎲', color: '#ffffff', desc: '25%の確率で3倍ダメージ', locked: 50 },
  cake:    { name: 'まんぷくケーキ', icon: '🍰', color: '#ffe0e8', desc: '最大HP+40。部屋に入るたびHP8回復', locked: 30 },
  mirror:  { name: 'ふたご鏡', icon: '🪞', color: '#d8f0f0', desc: 'サブ武器が2回発動する', locked: 70 }
};

/* シナジー：need を全部持つと発動。効果本体は combat.js が id を見て処理する */
TB.SYNERGIES = [
  { id: 'inferno', need: ['fire', 'explode'],    name: '業火爆発',   desc: '爆発が大きくなり、炎が燃え広がる' },
  { id: 'web',     need: ['thunder', 'split'],   name: '雷網',       desc: '雷の連鎖数が2倍以上に' },
  { id: 'meteor',  need: ['homing', 'split'],    name: '流星群',     desc: '分裂数が増え、全弾が追尾する' },
  { id: 'shatter', need: ['ice', 'explode'],     name: '氷砕',       desc: '凍った敵が爆発で砕け、周囲を巻き込む' },
  { id: 'blood',   need: ['vampire', 'wind'],    name: '血の舞',     desc: '5回当てるごとにHPが回復' },
  { id: 'plague',  need: ['fire', 'venom'],      name: '毒爆ぜ',     desc: '燃えた毒の敵は倒れると爆散する' },
  { id: 'nova',    need: ['giant', 'explode'],   name: '超新星',     desc: '爆発の威力と範囲がさらに上昇' },
  { id: 'chase',   need: ['echo', 'homing'],     name: '追いすがる斬撃', desc: '斬撃波が敵を追尾し、貫通する' }
];

TB.ABILITIES = {
  shield:  { name: 'まもりの泡',     icon: '🛡️', cd: 12, desc: '4秒間ダメージを無効化する' },
  slow:    { name: 'のんびり時計',   icon: '⏳', cd: 16, desc: '敵と敵弾を5秒間スローにする' },
  meteor:  { name: 'ほしふらし',     icon: '☄️', cd: 14, desc: '画面内の敵に星を降らせる' },
  spin:    { name: 'ぐるぐる回転斬り', icon: '🌀', cd: 8, desc: '周囲をなぎ払い、敵弾を消す' },
  turret:  { name: 'おともドローン', icon: '🛸', cd: 18, desc: '8秒間いっしょに射撃する' },
  clone:   { name: '影分身ラッシュ', icon: '🐾', cd: 10, desc: '周囲の敵を一瞬で何度も切る' },
  drive:   { name: 'オーバードライブ', icon: '🔋', cd: 16, desc: '6秒間、攻撃速度が2倍' },
  tide:    { name: 'どくどく大波',   icon: '🌊', cd: 11, desc: '前後に毒の波を放つ' }
};

TB.CHARACTERS = {
  mochi: { name: 'モチ', type: 'バランス型', color: '#fff1da', scarf: '#f0564a', hp: 110, speed: 250, jumps: 1, dashCd: .65,
    main: 'sword', sub: 'gun', ability: 'shield', favWeapon: 'sword', favElement: 'fire', cost: 0,
    trait: '部屋に入るたび、1回だけ攻撃を防ぐシールドが張られる' },
  neko:  { name: 'ミケ', type: 'スピード・回避型', color: '#ffffff', scarf: '#3d7be0', hp: 85, speed: 310, jumps: 2, dashCd: .42,
    main: 'daggers', sub: 'boomerang', ability: 'clone', favWeapon: 'daggers', favElement: 'wind', cost: 80,
    trait: '2段ジャンプ。回避の直後1.5秒は攻撃力+60%' },
  bolt:  { name: 'ボルト', type: '射撃・雷型', color: '#e9eef7', scarf: '#ff9f2e', hp: 95, speed: 235, jumps: 1, dashCd: .7,
    main: 'spear', sub: 'gun', ability: 'drive', favWeapon: 'gun', favElement: 'thunder', cost: 140,
    trait: '射撃が自動で追尾し、雷を帯びる' },
  puru:  { name: 'ぷるる', type: '属性・状態異常型', color: '#c9a8ff', scarf: '#8a5ad6', hp: 125, speed: 225, jumps: 1, dashCd: .75,
    main: 'hammer', sub: 'magic', ability: 'tide', favWeapon: 'magic', favElement: 'poison', cost: 180,
    trait: '状態異常の威力と時間が1.6倍。サブ攻撃に毒が乗る' }
};

TB.HATS = {
  none:   { name: 'なにもなし', icon: '✨', cost: 0 },
  crown:  { name: 'ちび王冠', icon: '👑', cost: 60 },
  straw:  { name: '麦わらぼうし', icon: '👒', cost: 30 },
  wizard: { name: 'まほうの帽子', icon: '🎩', cost: 45 },
  ribbon: { name: 'おおきなリボン', icon: '🎀', cost: 25 }
};

TB.WORLDS = {
  candy:   { name: 'お菓子の森',   boss: 'gummy',  bgm: 392, sky: ['#ffc6e0', '#bfeaff'], ground: '#f7a8c8', top: '#fff0f6',
             gimmick: 'グミの床は大きく跳ねる', foes: ['gumdrop', 'candybee', 'cupcake', 'donut'] },
  toy:     { name: 'おもちゃ工場', boss: 'robot',  bgm: 330, sky: ['#8fb4ff', '#d9ccff'], ground: '#7b86c9', top: '#ffd45e',
             gimmick: 'ベルトコンベアで流される', foes: ['windup', 'drone', 'jackbox', 'topspin'] },
  kitchen: { name: '巨大キッチン', boss: 'pan',    bgm: 349, sky: ['#ffe2b3', '#ffc9a8'], ground: '#b9825a', top: '#fff0d8',
             gimmick: 'コンロの火がときどき噴き出す', foes: ['egg', 'pepper', 'toast', 'spoon'] },
  dream:   { name: '夢の浮遊島',   boss: null,     bgm: 440, sky: ['#5b4ba8', '#ffc4e6'], ground: '#8d79c9', top: '#bff0d4',
             gimmick: '重力が弱く、足場がただよう', foes: ['gumdrop', 'drone', 'pepper', 'candybee', 'topspin'], locked: true }
};

/* move: walk / hop / fly / shoot / charge */
TB.ENEMIES = {
  gumdrop:  { name: 'はねグミ',       move: 'hop',    hp: 34, dmg: 10, w: 40, h: 36, speed: 90,  weak: 'fire',    resist: 'poison' },
  candybee: { name: 'あめ玉バチ',     move: 'fly',    hp: 24, dmg: 9,  w: 34, h: 30, speed: 110, weak: 'wind',    resist: 'ice' },
  cupcake:  { name: 'おこりカップケーキ', move: 'shoot', hp: 46, dmg: 11, w: 42, h: 46, speed: 40, weak: 'poison', resist: 'fire' },
  donut:    { name: 'ころがりドーナツ', move: 'charge', hp: 52, dmg: 14, w: 46, h: 46, speed: 90, weak: 'ice',    resist: 'wind' },
  windup:   { name: 'ゼンマイ兵',     move: 'walk',   hp: 48, dmg: 12, w: 36, h: 48, speed: 85,  weak: 'thunder', resist: 'poison' },
  drone:    { name: 'プロペラくん',   move: 'fly',    hp: 30, dmg: 10, w: 40, h: 28, speed: 120, weak: 'thunder', resist: 'fire' },
  jackbox:  { name: 'びっくり箱',     move: 'shoot',  hp: 54, dmg: 12, w: 44, h: 44, speed: 0,   weak: 'fire',    resist: 'wind' },
  topspin:  { name: 'あばれゴマ',     move: 'charge', hp: 50, dmg: 13, w: 42, h: 40, speed: 110, weak: 'wind',    resist: 'ice' },
  egg:      { name: 'ぴょんぴょん卵', move: 'hop',    hp: 36, dmg: 11, w: 34, h: 42, speed: 100, weak: 'fire',    resist: 'ice' },
  pepper:   { name: 'とうがらし精',   move: 'shoot',  hp: 40, dmg: 12, w: 30, h: 50, speed: 60,  weak: 'ice',     resist: 'fire' },
  toast:    { name: 'とつげき食パン', move: 'charge', hp: 60, dmg: 14, w: 42, h: 48, speed: 100, weak: 'poison',  resist: 'thunder' },
  spoon:    { name: 'スプーン番兵',   move: 'walk',   hp: 56, dmg: 13, w: 32, h: 62, speed: 75,  weak: 'thunder', resist: 'wind' }
};

TB.BOSSES = {
  gummy: { name: 'グミの王様',     hp: 850,  dmg: 14, w: 150, h: 150, weak: 'fire',    resist: 'ice' },
  robot: { name: '暴走ロボット',   hp: 950,  dmg: 15, w: 140, h: 170, weak: 'thunder', resist: 'poison' },
  pan:   { name: '怒れるフライパン', hp: 900, dmg: 16, w: 140, h: 140, weak: 'ice',    resist: 'fire' }
};

TB.ROOM_TYPES = {
  battle: { name: '通常戦闘', icon: '⚔️', desc: '敵を全滅させてお宝を選ぶ' },
  elite:  { name: '強敵戦闘', icon: '💀', desc: '手ごわい敵。レア報酬と多くのコイン' },
  chest:  { name: '宝箱エリア', icon: '🎁', desc: '戦わずにお宝をひとつ' },
  shop:   { name: 'ショップ',   icon: '🏪', desc: '武器・お宝・回復を購入' },
  event:  { name: 'イベント',   icon: '❓', desc: '何が起きるかわからない' },
  boss:   { name: 'ボス',       icon: '👑', desc: 'このワールドの主' }
};
