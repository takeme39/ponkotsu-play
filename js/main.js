import * as G from './core/game.js';
import { VERSION } from './data/version.js';
import { STAFF, ABILITY } from './data/people.js';
import { BODIES, PARTS, FLAVORS } from './data/parts.js';
import { createStore, localPlace } from './save/store.js';
import { importText } from './save/codec.js';
import { createAudio } from './audio/synth.js';
import { createView } from './render/view.js';
import { $, h, btn, face, ride, stats, card, calm, sleep } from './ui/kit.js';
import { chooseJob, ownCar, people, lab, zukan, cup, settings, clientPaint, table } from './ui/flows.js';
import { showNews } from './ui/news.js';
import { runRace } from './ui/race.js';

const audio = createAudio(), view = createView($('view'), $('screen'));
const store = createStore({ local: localPlace({ getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) }) });
let shoutId = 0;
const app = {
  g: null, settings: { sound: 'all', fast: false, seen: {} }, store, view, sfx: n => audio.sfx(n), seed: () => (Date.now() ^ Math.random() * 2 ** 32) >>> 0,
  set(g) { if (g === app.g) return; app.g = g; store.save({ game: g, settings: app.settings }); hud(); },
  setSettings(x) { app.settings = { ...app.settings, ...x }; audio.mode(app.settings.sound); store.save({ game: app.g, settings: app.settings }); },
  deck(...kids) { $('deck').replaceChildren(...kids); view.resize(); },
  shout(text, ms) { const id = ++shoutId; $('shout').textContent = text; $('shout').hidden = !text; if (ms) setTimeout(() => { if (id === shoutId) $('shout').hidden = true; }, ms); },
  wait: sleep,
  shop() { const g = app.g; return { kind: 'shop', season: G.dateOf(g).season, cups: g.trophies, staff: g.staff.map(m => m.id), ownStaff: g.own?.staff ?? [], jobStaff: g.job?.staff ?? [], train: g.train.map(t => t.id), car: g.car, jobBody: g.job ? g.job.body ?? 'komadori' : null, jobPaint: g.job && !g.job.small ? clientPaint(g.job) : 'white' }; },
  shopScene() { app.shout(''); view.set(app.shop()); },
};
function hud() {
  const g = app.g, d = G.dateOf(g), c = G.courseOf(G.nextCourse(g));
  $('hud').replaceChildren(h('div', h('b', `${d.month}月 第${d.week}週`), h('em', `${g.money}万円`), h('span', `評判${g.fame}`), h('span', `技術${g.tech}`)),
    h('div', g.phase === 'end' || g.phase === 'cup' ? h('span', `${G.cupOf(g).name} 終了`) : g.phase === 'race' ? h('span', `レース当日 ${c.name}`) : h('span', `あと${G.weeksToRace(g)}週で${c.name}`), h('span', g.results.length ? `総合${G.finalPlace(g)}位` : G.cupOf(g).name)));
}
// 初めてのときだけ出す、師匠の書き置き
async function tip(id, text) { if (app.settings.seen[id]) return; await card(app, [h('div.soft', '師匠の書き置き'), h('p', { style: 'text-align:left' }, text)], { ok: 'わかった' }); app.setSettings({ seen: { ...app.settings.seen, [id]: true } }); }

async function hirePhase() {
  app.shopScene(); app.deck(h('div', { style: 'text-align:center' }, '仲間を1人えらぼう'));
  await tip('start', '工房はお前にまかせた。\n客の車を直して稼ぎ、自分の車で商店街杯の3位以内に入ってみろ。\nまず、見習いのハルと働く仲間を1人えらべ。');
  const id = await card(app, [h('h2', '最初の仲間をえらぶ'), G.visitors(app.g).map(id => h('div.paper', h('div.head', face(id, 2.67), h('div', h('b', STAFF[id].name), `　${STAFF[id].job}`, h('div.soft', STAFF[id].note))), stats(STAFF[id].stats, ABILITY)))], { buttons: G.visitors(app.g).map(id => [id, STAFF[id].name]) });
  app.set(G.hire(app.g, id)); app.sfx('great');
}
const bay = (title, on, body) => h('button.btn.bay' + (body ? '' : '.empty'), { on }, h('span', title), body ?? h('b', '＋ 仕事を決める'));
const names = ids => ids.map(id => STAFF[id].name).join('・');
async function weekPhase() {
  app.shopScene(); const g = app.g, idle = G.idle(g);
  await tip('week', '左が自分のレース車、右がお客の車だ。\n下の2つの枠で、だれに何をさせるか決めろ。同じ人は両方には出せん。\n決めたら「1週すすめる」だ。\n部品には車との相性がある。車の特徴を読めば、だいたい当たる。');
  if (g.tech >= 8) await tip('tech', '技術点がたまったな。\n「部品」で新しい部品を作るか、今ある部品の段階を上げろ。\n自分の車は、1つの部品ばかり磨いても頭打ちになるぞ。');
  if (G.visitors(g).length && G.crew(g).length < G.maxStaff(g) && g.money >= 45 && g.week > 1) await tip('hire', '人手が増えると、客の車と自分の車を同時に進められる。\n「人」から仲間をむかえられるぞ。給料も増えるがな。');
  if (g.cup) await tip('ken', 'ここからは県選手権だ。相手の格が違う。\n仲間は5人まで。もっと腕の立つ者も来る。\n「自分の車」から、車を乗り換えられる。\n「人」でドライバーとも契約できる。\n新しい部品は「部品」で開発しろ。');
  if (g.offers.some(o => o.big)) await tip('big', '赤い札の「特別な依頼」が来たな。\nやりとげれば、金では買えない物が手に入る。\nしくじってもまた来る。腕をみがいて挑め。');
  const act = await new Promise(done => { calm(); app.deck(
    h('div.two', bay('自分の車', () => done('own'), g.own && [h('b', PARTS[g.own.part].name), h('i', names(g.own.staff))]), bay('お客の車', () => done('job'), g.job && [h('b', g.job.small ? g.job.name : BODIES[g.job.body].name), h('i', g.job.small ? names(g.job.staff) : `あと${g.job.left}週　${names(g.job.staff)}`)])),
    h('div.row', ...[['people', '人'], ['lab', '部品'], ['zukan', '図鑑'], ['cup', '大会'], ['settings', '設定']].map(([id, n]) => btn('', n, () => done(id)))),
    h('button.btn.main', { on: () => done('go') }, '1週すすめる', idle.length ? h('small', `${names(idle.map(m => m.id))}が手待ち`) : '')); });
  app.sfx('ok');
  if (act === 'go') { app.set(G.endWeek(app.g)); return; }
  if (act === 'job' && g.job && !G.jobFresh(g)) return card(app, [h('h2', g.job.small ? g.job.name : `${BODIES[g.job.body].name}の作業中`), h('p', g.job.small ? names(g.job.staff) : `${PARTS[g.job.part].name}・${FLAVORS[g.job.flavor].name}\n担当 ${names(g.job.staff)}\nあと${g.job.left}週`)], { ok: 'とじる' });
  await { own: ownCar, job: chooseJob, people, lab, zukan, cup, settings }[act](app);
}
const summary = g => h('p', `直した車 ${g.count.jobs}台　大成功 ${g.count.great}回\n見つけた相性 ${Object.keys(g.zukan).length}/${G.allPairs(g)}　名作 ${g.works.length}`);
async function cupPhase() {
  app.shopScene(); const g = app.g, p = G.finalPlace(g), win = G.passed(g), cup = G.cupOf(g).name; app.sfx(win ? 'great' : 'poor'); app.deck(h('div', { style: 'text-align:center' }, `${cup} 終了`));
  await card(app, [h('div.soft', `${cup} 総合`), h('div.stamp.' + (win ? 'g-great' : 'g-poor'), `${p}位`), h('p', p === 1 ? '優勝だ！工房じゅうが沸いている！' : win ? '表彰台だ！次の舞台への切符をつかんだ！' : '3位には届かなかった。'), table(g), summary(g)], { gold: win });
  if (!win) await card(app, [h('h2', 'もう一度、挑戦だ'), h('p', 'お金も、仲間も、車も、図鑑も\nそのまま残っている。\n次のシーズンで取り返そう。')], { ok: '次のシーズンへ' });
  else if (g.cup === 0) { app.sfx('boom'); await card(app, [h('div.soft', '次の舞台'), h('div.stamp.g-great', '県選手権'), h('p', '県じゅうの工房が集まる大会だ。\n新しい車、部品、味付け、仲間、\nそしてドライバーが待っている。')], { gold: true, ok: 'いざ、県へ！' }); }
  app.set(G.nextSeason(app.g));
}
async function endPhase() {
  app.shopScene(); const g = app.g; app.deck(h('div', { style: 'text-align:center' }, '県の代表工房')); app.sfx('great');
  await card(app, [ride(g.car.body, g.car.paint, 5), h('div.stamp.g-great', '県代表！'), h('p', 'つぶれかけだった工房が、\n県を代表する工房になった。'), summary(g)], { gold: true });
  await card(app, [face('tetsu', 5), h('p', 'その夜、だれもいない工房で、\n古い写真が1枚見つかった。\n若い職人が4人、\n銀色の車を囲んで笑っている。'), h('div.soft', '地方選手権につづく')]);
  const go = await card(app, [h('h2', '今回はここまで'), h('p', '遊んでくれてありがとう。\nこのまま県選手権をもう1シーズン\n続けることも、最初から\n遊び直すこともできます。')], { buttons: [['stay', '県選手権をもう1シーズン'], ['again', '最初から遊ぶ']] });
  if (go === 'stay') { app.set(G.nextSeason(app.g)); return; }
  if (await card(app, [h('h2', '最初からにする？'), h('p', '見つけた相性と名作だけ引き継ぐ。\nお金と仲間は最初に戻る。')], { buttons: [[false, 'やめておく'], [true, '最初から']] })) app.set(G.again(app.g, app.seed()));
}
async function run() {
  for (;;) {
    audio.music(app.g.phase === 'race' && !app.g.news.length ? 'race' : 'shop');
    if (app.g.news.length) { app.shopScene(); await showNews(app); }
    else await { hire: hirePhase, week: weekPhase, race: async () => { await tip('race', 'いよいよレースだ。\n途中で3回、ドライバーに指示を出せる。\n攻めれば抜けるが、失敗もするし車も傷む。\n調子が半分を切ると遅くなる。見きわめろ。'); await runRace(app); }, cup: cupPhase, end: endPhase }[app.g.phase]();
  }
}

// ---- 起動 ----
$('ver').textContent = VERSION;
for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, () => audio.unlock(), { capture: true });
$('screen').addEventListener('click', () => view.skip());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.body, #card > div, textarea')) e.preventDefault(); }, { passive: false });
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => { if (!e.target.closest?.('textarea')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.pause(); store.flush(); } else audio.resume(); });
window.addEventListener('pagehide', () => store.flush());
function layout() {
  const dpr = devicePixelRatio || 1, w = $('game').clientWidth, big = Math.max(1, Math.round(w / 17.5 * dpr / 16)), r = document.documentElement.style;
  r.setProperty('--fs', big * 16 / dpr + 'px'); r.setProperty('--fs-s', Math.max(1, big - 1, Math.ceil(13 * dpr / 16)) * 16 / dpr + 'px'); view.resize();
}
new ResizeObserver(layout).observe($('game')); new ResizeObserver(() => view.resize()).observe($('screen')); layout();

async function start(data) {
  if (data?.settings) app.settings = { ...app.settings, ...data.settings }; audio.mode(app.settings.sound);
  app.g = data?.game ?? null; if (!app.g) app.set(G.newGame(app.seed())); hud(); $('cover').hidden = true; calm(); run();
}
function paste() {
  const area = h('textarea', { placeholder: '控えの文字を貼る', 'aria-label': '控えの文字' }), msg = h('p');
  $('coverText').textContent = '控えの文字を貼ってください'; $('coverBody').replaceChildren(area, msg, btn('main', 'この文字から続ける', () => { const r = importText(area.value); if (!r.ok) { msg.textContent = r.reason === 'newer' ? '新しい版の控えです。' : 'この文字では戻せません。'; return; } store.save(r.data); store.flush().finally(() => location.reload()); }), btn('', 'もどる', () => location.reload()));
}
(async () => {
  await document.fonts.load('16px DotGothic16', '工房').catch(() => {}); const r = await store.load();
  if (r.kind === 'newer') { $('coverText').textContent = '新しい版のセーブがあります。\n一度閉じて、開き直してください。'; return; }
  const g = r.data?.game, d = g && G.dateOf(g); $('coverText').textContent = g ? `${g.loop > 1 ? `${g.loop}周目　` : ''}${G.cupOf(g).name}　${d.month}月 第${d.week}週` : r.broken ? 'セーブが読めませんでした。\n控えがあれば戻せます。' : 'つぶれかけの工房で、\n商店街いちばんを目指す';
  $('coverBody').replaceChildren(btn('main', g ? 'つづきから' : 'はじめる', () => start(r.data)), btn('', '控えから続ける', paste));
})();
