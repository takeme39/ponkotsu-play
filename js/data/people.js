// 人・客・ライバル・コース。名前はすべて架空。
// 社員の能力は、仕上がりの4つの面にそのまま対応する
export const ABILITY = { speed: 'エンジン', turn: '足まわり', tough: '車体', taste: 'センス' };
export const STAFF = {
  haru: { name: 'ハル', job: '見習い', stats: { speed: 8, turn: 9, tough: 8, taste: 9 }, grow: 1.6, good: null, pay: 8, note: 'のびざかり。覚えが早い' },
  gen: { name: 'ゲン', job: 'エンジン職人', stats: { speed: 20, turn: 8, tough: 11, taste: 6 }, grow: .9, good: 'speed', pay: 14, fee: 0, note: '頑固だが腕は確か' },
  minato: { name: 'ミナト', job: '足まわり担当', stats: { speed: 9, turn: 19, tough: 10, taste: 8 }, grow: 1.1, good: 'turn', pay: 13, fee: 0, note: '曲がる車が大好き' },
  tsubaki: { name: 'ツバキ', job: '塗装担当', stats: { speed: 7, turn: 9, tough: 9, taste: 20 }, grow: 1.2, good: 'taste', pay: 12, fee: 0, note: '色の話が止まらない' },
  rocco: { name: 'ロッコ', job: '板金担当', stats: { speed: 12, turn: 12, tough: 25, taste: 10 }, grow: 1, good: 'tough', pay: 18, fee: 70, fame: 14, note: '力持ちで、よく食べる' },
  shizu: { name: 'シズ', job: '元設計者', stats: { speed: 24, turn: 20, tough: 14, taste: 14 }, grow: 1.2, good: 'speed', pay: 24, fee: 150, fame: 34, note: '図面を見るだけで音がわかる' },
  tetsu: { name: 'テツ', job: '通りすがりの老人', stats: { speed: 96, turn: 58, tough: 62, taste: 60 }, grow: 0, good: 'speed', pay: 0, legend: true, note: 'ただ者ではない' },
};
export const DRIVER = { name: 'ソラ', guts: 34, skill: 36, care: 34 };

// power はコースの目安（bar）に対する強さ、stats は得意不得意の偏り
export const RIVALS = [
  { id: 'uo', name: '魚屋レーシング', power: .42, stats: { speed: 1.1, turn: .85, tough: 1.05 }, color: 'blue', body: 'hakobune' },
  { id: 'yu', name: '銭湯モータース', power: .52, stats: { speed: .9, turn: 1.1, tough: 1 }, color: 'white', body: 'komadori' },
  { id: 'cafe', name: '喫茶ブーケ', power: .62, stats: { speed: 1, turn: 1.15, tough: .85 }, color: 'yellow', body: 'yamaneko' },
  { id: 'ban', name: '青空板金', power: .72, stats: { speed: .95, turn: .9, tough: 1.15 }, color: 'green', body: 'oyakata' },
  { id: 'hon', name: '古本屋スピード', power: .84, stats: { speed: 1.15, turn: 1, tough: .85 }, color: 'navy', body: 'kazakiri' },
  { id: 'eki', name: '駅前オート', power: .96, stats: { speed: 1.05, turn: 1, tough: .95 }, color: 'orange', body: 'yamaneko' },
  { id: 'kuro', name: 'クロガネ技研', power: 1.08, stats: { speed: 1.05, turn: 1.05, tough: .95 }, color: 'black', body: 'kazakiri', ace: true },
];
export const COURSES = [
  { id: 'river', name: '河川敷コース', note: '直線が長い', w: { speed: .55, turn: .25, tough: .2 }, bar: 104, ace: 1.1 },
  { id: 'shrine', name: '神社うらコース', note: '曲がり道だらけ', w: { speed: .2, turn: .6, tough: .2 }, bar: 195, ace: 1.75 },
  { id: 'harbor', name: '港いっ周コース', note: '長くて荒れた道', w: { speed: .35, turn: .25, tough: .4 }, bar: 248, ace: 1.4 },
];
export const POINTS = [10, 7, 5, 4, 3, 2, 1, 0];
export const PRIZE = [90, 60, 40, 25, 15, 10, 5, 5];

export const CLIENTS = ['八百屋のおやじ', '小学校の先生', '花屋の店主', '新聞配達の若者', '町のお医者', '釣り好きの会長', '引っこした学生', '写真館の主人', 'パン屋の夫婦', '商店街の会長'];
export const WISH = {
  speed: ['もっと速くしてほしい。', '坂で置いていかれたくない。', '友だちの車に勝ちたい。'],
  turn: ['曲がるのがこわくない車に。', '細い道をすいすい走りたい。', 'ハンドルを切るのが楽しい車に。'],
  tough: ['とにかく長く乗りたい。', 'もう道で止まりたくない。', '荷物を積んでもへこたれない車に。'],
  taste: ['見た目も乗り味も、いい感じに。', 'みんなが振り返る車にしたい。', '乗るたびうれしくなる車に。'],
};
export const SMALL = ['洗車とみがき', 'タイヤ交換', 'オイル交換', '電球の交換', '車検の下見'];
