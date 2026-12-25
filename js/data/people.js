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
  kaede: { name: 'カエデ', job: '元レース整備士', stats: { speed: 26, turn: 44, tough: 24, taste: 18 }, grow: 1.1, good: 'turn', pay: 30, fee: 200, fame: 66, cup: 1, note: '1秒を削るのが生きがい' },
  nana: { name: 'ナナ', job: 'デザイナー', stats: { speed: 18, turn: 24, tough: 18, taste: 48 }, grow: 1.4, good: 'taste', pay: 28, fee: 190, fame: 78, cup: 1, note: '線を1本引くのに3日かける' },
  raita: { name: 'ライタ', job: '過給の鬼', stats: { speed: 52, turn: 20, tough: 24, taste: 14 }, grow: 1, good: 'speed', pay: 34, fee: 240, fame: 92, cup: 1, note: '声も音もいちばん大きい' },
  daigo: { name: 'ダイゴ', job: '元船大工', stats: { speed: 20, turn: 26, tough: 54, taste: 24 }, grow: 1, good: 'tough', pay: 34, fee: 240, fame: 108, cup: 1, note: '荒波で鍛えた骨組みの勘' },
  tetsu: { name: 'テツ', job: '通りすがりの老人', stats: { speed: 96, turn: 58, tough: 62, taste: 60 }, grow: 0, good: 'speed', pay: 0, legend: true, note: 'ただ者ではない' },
};
export const DRIVERS = {
  sora: { name: 'ソラ', guts: 34, skill: 36, care: 34, note: '何でもこなす。のびざかり' },
  kakeru: { name: 'カケル', guts: 76, skill: 44, care: 26, fee: 140, cup: 1, note: '攻めだしたら止まらない' },
  mio: { name: 'ミオ', guts: 42, skill: 78, care: 74, fee: 140, cup: 1, note: '車の声が聞こえるらしい' },
};
export const DRIVER = { id: 'sora', name: 'ソラ', guts: 34, skill: 36, care: 34 };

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
export const RIVALS_KEN = [
  { id: 'gaku', name: '工業高校自動車部', power: .56, stats: { speed: 1.05, turn: 1, tough: .95 }, color: 'white', body: 'yamaneko' },
  { id: 'mikan', name: 'みかん山レース部', power: .64, stats: { speed: .9, turn: 1.05, tough: 1.1 }, color: 'orange', body: 'komadori' },
  { id: 'onsen', name: '温泉レーシング', power: .72, stats: { speed: .95, turn: .9, tough: 1.2 }, color: 'pink', body: 'hakobune' },
  { id: 'kita', name: '北風モーター', power: .8, stats: { speed: 1, turn: .95, tough: 1.1 }, color: 'blue', body: 'kumagera' },
  { id: 'tsuba', name: 'つばめ峠の会', power: .88, stats: { speed: .95, turn: 1.2, tough: .8 }, color: 'yellow', body: 'tsubame' },
  { id: 'kuro', name: 'クロガネ技研', power: .98, stats: { speed: 1.05, turn: 1.05, tough: .95 }, color: 'black', body: 'kazakiri' },
  { id: 'ginga', name: '銀河ワークス', power: 1.08, stats: { speed: 1.05, turn: 1, tough: 1 }, color: 'silver', body: 'kazakiri', ace: true },
];
export const ALL_RIVALS = [...RIVALS, ...RIVALS_KEN];
// 大会。1つの大会は3戦。コースは COURSES に3つずつ並ぶ
export const CUPS = [
  { name: '商店街杯', rivals: RIVALS, rent: 20, prize: 1, fame: 1, crew: 4 },
  { name: '県選手権', rivals: RIVALS_KEN, rent: 60, prize: 2.2, fame: 1.6, crew: 5 },
];
export const COURSES = [
  { id: 'river', name: '河川敷コース', note: '直線が長い', w: { speed: .55, turn: .25, tough: .2 }, bar: 104, ace: 1.1 },
  { id: 'shrine', name: '神社うらコース', note: '曲がり道だらけ', w: { speed: .2, turn: .6, tough: .2 }, bar: 195, ace: 1.75, warn: 'クロガネ技研が、とんでもない車を\n持ちこんだらしい……' },
  { id: 'harbor', name: '港いっ周コース', note: '長くて荒れた道', w: { speed: .35, turn: .25, tough: .4 }, bar: 248, ace: 1.4 },
  { id: 'maple', name: 'もみじ峠', note: '上って下って曲がり続ける', w: { speed: .25, turn: .5, tough: .25 }, bar: 335, ace: 1.15 },
  { id: 'birch', name: 'しらかば高原', note: '石だらけの荒れた道', w: { speed: .2, turn: .3, tough: .5 }, bar: 378, ace: 1.8, warn: '優勝候補の銀河ワークスが\n本気を出してきた。\n「前座は、もう終わりだ」' },
  { id: 'circuit', name: '県営サーキット', note: '長い直線と速い曲がり', w: { speed: .5, turn: .3, tough: .2 }, bar: 432, ace: 1.4, warn: '満員の観客が待っている。\nここで勝った工房が、県の代表だ。' },
];
export const POINTS = [10, 7, 5, 4, 3, 2, 1, 0];
export const PRIZE = [90, 60, 40, 25, 15, 10, 5, 5];

// 県選手権の間に、順に来る特別な依頼。しくじっても、また頼みに来る
export const BIGS = [
  { id: 'ryokan', who: '山の旅館のおかみ', body: 'hakobune', want: 'tough', need: 520, pay: 210, at: 2, paint: 'white', wish: '送りむかえの車が、坂のたびに止まるんです。お客さまを待たせたくないの。', thanks: 'お礼に、みんなを温泉へ招待します！', gift: '全員が、温泉でぐんと元気になった（経験+40）' },
  { id: 'eiga', who: '映画の監督', body: 'oyakata', want: 'taste', need: 760, pay: 290, at: 8, paint: 'navy', wish: '主役はこの車だ。画面に映った瞬間、客が息をのむように仕上げてくれ。', thanks: '最高の絵が撮れた。工房の名前も画面に出すぞ！', gift: '映画が当たって、工房の名が広まった（評判+30・技術点+20）' },
  { id: 'maboroshi', who: '倉庫の持ち主', body: 'ginyanma', want: 'speed', need: 1000, pay: 120, at: 13, paint: 'silver', wish: 'じいさんの倉庫から、銀色の車が出てきた。もう一度だけ、走らせてやってくれないか。', thanks: 'この車は、あんたが乗ってくれ。じいさんも喜ぶ。', gift: '幻の車「ギンヤンマ」をゆずり受けた！' },
];
export const CLIENTS = ['八百屋のおやじ', '小学校の先生', '花屋の店主', '新聞配達の若者', '町のお医者', '釣り好きの会長', '引っこした学生', '写真館の主人', 'パン屋の夫婦', '商店街の会長'];
export const WISH = {
  speed: ['もっと速くしてほしい。', '坂で置いていかれたくない。', '友だちの車に勝ちたい。'],
  turn: ['曲がるのがこわくない車に。', '細い道をすいすい走りたい。', 'ハンドルを切るのが楽しい車に。'],
  tough: ['とにかく長く乗りたい。', 'もう道で止まりたくない。', '荷物を積んでもへこたれない車に。'],
  taste: ['見た目も乗り味も、いい感じに。', 'みんなが振り返る車にしたい。', '乗るたびうれしくなる車に。'],
};
export const SMALL = ['洗車とみがき', 'タイヤ交換', 'オイル交換', '電球の交換', '車検の下見'];
