// 車体・部品・味付けと、その相性。相性は車体の特徴から決め、理由を必ず言葉で返す。
// 仕上がりの4つの面: speed 速さ / turn 曲がり / tough 丈夫さ / taste 味
export const SIDES = ['speed', 'turn', 'tough', 'taste'];
export const SIDE_NAME = { speed: '速さ', turn: '曲がり', tough: '丈夫さ', taste: '味' };

// weight 重さ / rigid 骨組みの強さ / room エンジンの置き場の広さ（どれも1〜5）
// cup はその大会から出てくる物（なければ最初から）。rare は依頼に出てこない車
export const BODIES = {
  komadori: { name: 'コマドリ', kind: '小さな大衆車', weight: 1, rigid: 2, room: 1, note: 'とても軽い。骨組みは弱め。', base: { speed: 14, turn: 22, tough: 12, taste: 18 } },
  yamaneko: { name: 'ヤマネコ', kind: '2ドアの山道好き', weight: 2, rigid: 3, room: 3, note: '軽めで、骨組みもほどほど。', base: { speed: 18, turn: 20, tough: 16, taste: 16 } },
  kazakiri: { name: 'カザキリ', kind: '回転型エンジンのスポーツ車', weight: 2, rigid: 4, room: 4, note: '回すほど元気。骨組みも強い。', base: { speed: 24, turn: 20, tough: 12, taste: 18 } },
  oyakata: { name: 'オヤカタ', kind: '大きな高級車', weight: 5, rigid: 4, room: 5, note: 'とても重い。中は広くて豪華。', base: { speed: 16, turn: 10, tough: 24, taste: 24 } },
  hakobune: { name: 'ハコブネ', kind: '働き者の箱型', weight: 4, rigid: 1, room: 3, note: '重め。骨組みはよれよれ。', base: { speed: 12, turn: 10, tough: 22, taste: 14 } },
  tsubame: { name: 'ツバメ', kind: '屋根のない2人乗り', weight: 1, rigid: 1, room: 3, cup: 1, note: '軽いが、屋根がなくて骨組みが弱い。', base: { speed: 24, turn: 32, tough: 14, taste: 34 } },
  kumagera: { name: 'クマゲラ', kind: '四輪で走る山の車', weight: 4, rigid: 4, room: 3, cup: 1, note: '重いが骨組みは強い。悪い道が得意。', base: { speed: 22, turn: 22, tough: 44, taste: 20 } },
  ginyanma: { name: 'ギンヤンマ', kind: '幻の銀色の車', weight: 3, rigid: 3, room: 4, cup: 1, rare: true, note: '広い置き場に、素直な骨組み。', base: { speed: 42, turn: 38, tough: 34, taste: 46 } },
};
export const SLOTS = ['engine', 'leg', 'frame'];
export const SLOT_NAME = { engine: 'エンジン', leg: '足まわり', frame: '車体' };
export const PARTS = {
  highrev: { name: '高回転エンジン', slot: 'engine', cost: 20, note: '回して速い', w: { speed: 1.6, turn: .9, tough: .6, taste: 1 } },
  torque: { name: '力持ちエンジン', slot: 'engine', cost: 20, note: '下から力が出る', w: { speed: 1.3, turn: .8, tough: 1.2, taste: 1.1 } },
  turbo: { name: '過給機', slot: 'engine', cost: 35, tech: 12, note: 'どかんと速い', w: { speed: 1.9, turn: .8, tough: .5, taste: .9 } },
  soft: { name: 'しなやかな足', slot: 'leg', cost: 20, note: '乗り心地がいい', w: { speed: .8, turn: 1.4, tough: 1.1, taste: 1.3 } },
  stiff: { name: '固い足', slot: 'leg', cost: 25, tech: 8, note: 'きびきび曲がる', w: { speed: 1, turn: 1.8, tough: .8, taste: .8 } },
  wide: { name: '太いタイヤ', slot: 'leg', cost: 45, tech: 14, cup: 1, note: 'しっかり食いつく', w: { speed: 1.1, turn: 1.6, tough: 1.4, taste: .8 } },
  light: { name: '軽量化', slot: 'frame', cost: 25, tech: 8, note: '身軽にする', w: { speed: 1.3, turn: 1.4, tough: .6, taste: .8 } },
  brace: { name: '補強', slot: 'frame', cost: 20, note: '骨組みを強くする', w: { speed: .8, turn: 1.2, tough: 1.8, taste: .8 } },
  aero: { name: '風の羽', slot: 'frame', cost: 45, tech: 14, cup: 1, note: '風で車を押さえる', w: { speed: 1.6, turn: 1.4, tough: .8, taste: .9 } },
};
export const FLAVORS = {
  city: { name: '街乗り', note: '毎日楽しい', w: { speed: .8, turn: .9, tough: 1.1, taste: 1.5 } },
  hill: { name: '山道', note: 'よく曲がる', w: { speed: 1, turn: 1.5, tough: 1, taste: 1 } },
  endure: { name: '耐久', note: '長く走れる', w: { speed: .9, turn: 1, tough: 1.6, taste: .9 } },
  sprint: { name: '短距離', note: '一気に速い', w: { speed: 1.7, turn: .7, tough: .5, taste: .9 } },
  cool: { name: '渋め', cup: 1, note: '静かに目を引く', w: { speed: .9, turn: 1, tough: .9, taste: 1.8 } },
};

export const MARK = ['×', '△', '○', '◎'];
export const RATE = [.6, .9, 1.15, 1.5];

// 車体×部品。上から順に、当てはまった理由を使う
const RULES = {
  highrev: b => b.room === 4 ? [3, '回すのが得意な車体'] : b.weight === 1 ? [3, '軽い車には高回転がよく効く'] : b.weight <= 3 ? [2, '軽めなので気持ちよく回る'] : b.weight === 4 ? [1, '重めの車には力が足りない'] : [0, '重すぎて、回しても進まない'],
  torque: b => b.weight >= 4 ? [3, '重い車は下からの力で動く'] : b.room === 1 ? [0, '大きすぎて置き場に入らない'] : b.room === 4 ? [1, '回したい車体の良さが消える'] : [2, '普段の道で力強い'],
  turbo: b => b.room === 1 ? [0, '置き場がなく、熱がこもる'] : b.rigid === 1 ? [0, '力に骨組みが負ける'] : b.room === 4 ? [3, '広い置き場で、熱がこもらない'] : b.weight === 5 ? [1, '豪華な静けさが台なし'] : [2, '力を受け止められる'],
  soft: b => b.weight === 1 ? [3, '軽い車は、しなやかな足で粘る'] : b.weight === 5 ? [3, '重い車がゆったり走る'] : b.rigid === 4 ? [1, '強い骨組みを生かせない'] : [2, '素直に走る'],
  stiff: b => b.rigid === 1 ? [0, '弱い骨組みがきしむ'] : b.weight === 5 ? [1, '重い車がごつごつ揺れる'] : b.rigid === 2 ? [1, '骨組みが少し負けている'] : b.rigid === 3 ? [3, '骨組みと足のつり合いが良い'] : [2, '強い骨組みが足を支える'],
  wide: b => b.rigid === 1 ? [0, '食いつく力に骨組みが負ける'] : b.weight === 1 ? [1, '軽い車には大げさすぎる'] : b.weight === 4 ? [3, '重い車をがっちり支える'] : b.room === 4 ? [3, '大きな力を逃がさない'] : [2, '踏んばりがきく'],
  light: b => b.weight === 5 ? [0, '豪華さまで捨ててしまう'] : b.weight === 1 ? [1, 'もう削る所がない'] : b.rigid === 1 ? [1, '骨組みがさらに弱る'] : b.rigid === 3 ? [3, '削った分だけ身軽になる'] : [2, 'もとの良さが際立つ'],
  brace: b => b.rigid === 1 ? [3, 'よれよれの骨組みがしゃんとする'] : b.rigid === 2 ? [3, '弱い骨組みによく効く'] : b.rigid === 3 ? [2, 'しっかり感が増す'] : [1, '骨組みはもう十分に強い'],
  aero: b => b.weight >= 4 && b.rigid === 1 ? [0, '箱型では風を切れない'] : b.rigid === 1 ? [1, '屋根がなく、風が乱れる'] : b.weight === 5 ? [1, '豪華さに羽は似合わない'] : b.weight === 1 ? [3, '軽い車を地面に押さえる'] : b.room === 4 ? [3, '速い車ほど風が味方になる'] : [2, '高い速さで落ち着く'],
};
// 部品×味付け
const FIT = {
  highrev: { city: [1, '街では回しきれない'], hill: [2, '登りで回して楽しい'], endure: [0, '回し続けると壊れる'], sprint: [3, '短い距離で全開にできる'], cool: [2, '回る音まで絵になる'] },
  torque: { city: [3, '街でゆったり走れる'], hill: [2, '登りをぐいぐい進む'], endure: [2, '無理をせず長持ち'], sprint: [1, '伸びが足りない'], cool: [3, '低い音がよく似合う'] },
  turbo: { city: [0, '街では力を持てあます'], hill: [1, '曲がる途中で力が出すぎる'], endure: [1, '熱がたまっていく'], sprint: [3, '直線で一気に伸びる'], cool: [1, '音が派手すぎる'] },
  soft: { city: [3, '段差もふんわり'], hill: [2, '荒れた道でも粘る'], endure: [3, '長く乗っても疲れない'], sprint: [0, '踏むと車がふらつく'], cool: [2, 'ゆったり流す姿がいい'] },
  stiff: { city: [0, '街では腰が痛い'], hill: [3, '曲がり道で狙いどおり'], endure: [1, '長いと人が疲れる'], sprint: [2, '踏んでもふらつかない'], cool: [1, '見た目はいいが疲れる'] },
  wide: { city: [1, '街では音が大きい'], hill: [3, '曲がり道で食いついて離れない'], endure: [2, 'すべらず安心'], sprint: [2, '出だしで空回りしない'], cool: [3, '低く構えた姿が決まる'] },
  light: { city: [1, '街ではうるさい'], hill: [2, '曲がり道でひらひら動く'], endure: [2, '部品にやさしい'], sprint: [3, '軽さがそのまま速さになる'], cool: [0, '中ががらんとして安っぽい'] },
  brace: { city: [1, '街では少し大げさ'], hill: [2, '曲がるときに踏ん張る'], endure: [3, '長く走ってもゆるまない'], sprint: [1, '重さが少しじゃま'], cool: [2, '見えない所に手をかける'] },
  aero: { city: [0, '街では羽がじゃま'], hill: [1, 'ゆっくりの曲がり道では効かない'], endure: [3, '長い直線でも落ち着く'], sprint: [3, '速さが乗るほど安定する'], cool: [1, '羽が目立ちすぎる'] },
};
const out = ([level, why]) => ({ level, why, mark: MARK[level], rate: RATE[level] });
export const compat = (body, part) => out(RULES[part](BODIES[body]));
export const fit = (part, flavor) => out(FIT[part][flavor]);

export const WORKS = [
  { id: 'dangan', name: '小さな弾丸', body: 'komadori', part: 'highrev', flavor: 'sprint' },
  { id: 'otsukai', name: 'おつかい名人', body: 'komadori', part: 'soft', flavor: 'city' },
  { id: 'yamanushi', name: '山のぬし', body: 'yamaneko', part: 'stiff', flavor: 'hill' },
  { id: 'hayate', name: '真夏のはやて', body: 'kazakiri', part: 'turbo', flavor: 'sprint' },
  { id: 'ousetsu', name: '走る応接間', body: 'oyakata', part: 'torque', flavor: 'city' },
  { id: 'hokori', name: '働き者のほこり', body: 'hakobune', part: 'brace', flavor: 'endure' },
  { id: 'shiokaze', name: '潮風さんぽ', body: 'tsubame', part: 'soft', flavor: 'city' },
  { id: 'kotori', name: '峠の小鳥', body: 'tsubame', part: 'highrev', flavor: 'hill' },
  { id: 'yamakoe', name: '山こえ谷こえ', body: 'kumagera', part: 'wide', flavor: 'endure' },
  { id: 'youjin', name: '無口な用心棒', body: 'kumagera', part: 'torque', flavor: 'cool' },
  { id: 'yaiba', name: '風のやいば', body: 'kazakiri', part: 'aero', flavor: 'sprint' },
  { id: 'hatoba', name: '夜の波止場', body: 'oyakata', part: 'soft', flavor: 'cool' },
  { id: 'ginnoshirabe', name: '銀のしらべ', body: 'ginyanma', part: 'highrev', flavor: 'cool' },
];
// その大会までに出てくる物だけを並べる
export const upTo = (set, cup) => Object.keys(set).filter(id => (set[id].cup ?? 0) <= cup);
export const worksUpTo = cup => WORKS.filter(w => [BODIES[w.body], PARTS[w.part], FLAVORS[w.flavor]].every(x => (x.cup ?? 0) <= cup));
export const workOf = (body, part, flavor) => WORKS.find(w => w.body === body && w.part === part && w.flavor === flavor);
export const PAINTS = { red: ['赤', '#d8402c', '#8c1f1c'], blue: ['青', '#3a78d0', '#1f3f80'], yellow: ['黄', '#f0b828', '#a86c14'], green: ['緑', '#3c9c58', '#1c5838'], white: ['白', '#f0ece0', '#a8a498'], navy: ['紺', '#3c4470', '#1c2040'] };
export const RIVAL_PAINTS = { ...PAINTS, orange: ['橙', '#f08038', '#a84c18'], black: ['黒', '#4c4458', '#2c2634'], silver: ['銀', '#c4ccd8', '#808898'], pink: ['桃', '#f098a8', '#b05870'] };
