// 週の間に開く紙: 依頼、自分の車、人、部品、図鑑、大会、設定
import * as G from '../core/game.js';
import { BODIES, PARTS, FLAVORS, SLOTS, SLOT_NAME, SIDES, SIDE_NAME, PAINTS, compat, fit, workOf, upTo, worksUpTo } from '../data/parts.js';
import { STAFF, ABILITY, ALL_RIVALS, DRIVERS } from '../data/people.js';
import { jobWeights, gradeOf, partRate, fullness } from '../core/work.js';
import { VERSION } from '../data/version.js';
import { h, btn, face, ride, mark, stats, sheet, card } from './kit.js';

export const known = (g, key, real) => mark(g.zukan[key] ? real.level : null, g.hints[key]);
const bodyMark = (g, b, p) => known(g, G.partKey(b, p), compat(b, p)), flavorMark = (g, p, f) => known(g, G.fitKey(p, f), fit(p, f));
export const clientPaint = o => o.paint;
export const hintText = o => { const x = o.hint; if (!x) return null; const flavor = x.flavor, c = flavor ? fit(x.part, flavor) : compat(o.body, x.part); return `「${PARTS[x.part].name}${flavor ? `で${FLAVORS[flavor].name}` : 'か'}。${c.why}らしいよ」`; };

// 担当を選ぶ。いま重視する能力に印を付ける
function crewPicker(g, chosen, want, change) {
  const free = new Set(G.idle(g).map(m => m.id));
  return h('div.grid2', [...g.staff].sort((a, b) => free.has(b.id) - free.has(a.id)).map(m => h('button.pick' + (chosen.includes(m.id) ? '.on' : ''), { disabled: !free.has(m.id), on: () => change(chosen.includes(m.id) ? chosen.filter(x => x !== m.id) : [...chosen, m.id].slice(-3)) },
    h('div.who', face(m.id, 1.67), h('div', STAFF[m.id].name, h('small', free.has(m.id) ? want.map(w => h('span.s-' + w, `${ABILITY[w]}${m.stats[w]} `)) : '作業中'))))));
}
const money = n => `${n}万円`;

// 決めた後の紙に出す、取り消しの欄
const undoBox = (text, label, on) => h('div.paper', h('div', text), h('div.soft', '週を進めるまでは、何度でも変えられる。'), btn('', label, on));
const namesOf = ids => ids.map(id => STAFF[id].name).join('・');

export async function chooseJob(app) {
  // もう決めてあれば、その内容を直す。取り消したら依頼帳へ
  if (app.g.job) { const o = app.g.job; if (await (o.small ? smallJob : compose)(app, o) !== 'undo') return; }
  for (;;) {
    const id = await sheet(app, '依頼帳', (render, close) => ({ body: app.g.offers.map(o => o.small
      ? h('button.paper', { on: () => close(o.id) }, h('div.head', h('div', h('span.tag', '小さな仕事'), ` ${o.name}`, h('div.soft', `1週　${money(o.pay)}　1人でできる・材料費なし`))))
      : h('button.paper' + (o.big ? '.big' : ''), { on: () => close(o.id) }, o.big && h('div', h('span.tag.red', '特別な依頼'), h('span.soft', '　成功するまで、また来る')), h('div.head', ride(o.body, clientPaint(o), 2), h('div', h('b', BODIES[o.body].name), h('div.soft', o.who))), h('div', `「${o.wish}」`), h('div', h('span.tag', SIDE_NAME[o.want] + 'がほしい'), `　${o.weeks}週　${money(o.pay)}`), o.hint && h('div.hint', hintText(o)))) }));
    if (!id) return; const o = app.g.offers.find(x => x.id === id);
    if (o.small ? await smallJob(app, o) : await compose(app, o)) return;
  }
}
const undoJob = (app, close) => undoBox(`担当 ${namesOf(app.g.job.staff)}`, '依頼を取り消す', () => { app.set(G.cancelJob(app.g)); close('undo'); });
async function smallJob(app, o) {
  const on = !!app.g.job; let staff = on ? [...o.staff] : []; return sheet(app, o.name, (render, close) => ({ body: [on && undoJob(app, close), h('div.paper', `だれに頼む？　1週で${money(o.pay)}`), crewPicker(G.cancelJob(app.g), staff, ['speed', 'turn'], s => { staff = s.slice(-1); app.sfx('move'); render(); })],
    foot: btn('main', on ? 'この内容に変える' : 'はじめる', () => { app.set(G.startJob(G.cancelJob(app.g), { offer: o.id, staff })); close(true); }, !staff.length) }));
}
// 見込み。知らない相性は「ふつう」で計算し、わからないことを隠さず伝える
function outlook(g, o, staff, part, flavor) {
  if (!staff.length || !part || !flavor) return null;
  const sure = !!g.zukan[G.partKey(o.body, part)] && !!g.zukan[G.fitKey(part, flavor)], real = jobWeights({ body: o.body, part, flavor, lv: g.partLv[part] });
  const undo = (g.zukan[G.partKey(o.body, part)] ? 1 : compat(o.body, part).rate) * (g.zukan[G.fitKey(part, flavor)] ? 1 : fit(part, flavor).rate) * (workOf(o.body, part, flavor) && !sure ? 1.4 : 1);
  const val = Object.fromEntries(SIDES.map(s => [s, staff.reduce((n, id) => n + g.staff.find(m => m.id === id).stats[s], 0) * real[s] / undo * o.weeks]));
  const score = val[o.want] + SIDES.filter(s => s !== o.want).reduce((n, s) => n + val[s], 0) * .25; return { grade: gradeOf(score / o.need), sure, ratio: score / o.need };
}
async function compose(app, o) {
  const on = !!app.g.job; let staff = on ? [...o.staff] : [], part = on ? o.part : null, flavor = on ? o.flavor : null;
  return sheet(app, `${BODIES[o.body].name}の依頼`, (render, close) => {
    const g = G.cancelJob(app.g), b = BODIES[o.body], see = outlook(g, o, staff, part, flavor), cost = part ? G.jobCost(g, part) : 0, poke = f => () => { f(); app.sfx('move'); render(); }, poor = part && g.money < cost;
    return { body: [on && undoJob(app, close),
      h('div.paper', h('div.head', ride(o.body, clientPaint(o), 2), h('div', b.kind, h('div.soft', b.note))), o.big && h('div', `「${o.wish}」`), h('div', h('span.tag', SIDE_NAME[o.want] + 'がほしい'), `　${o.weeks}週　${money(o.pay)}`), o.hint && h('div.hint', hintText(o))),
      h('h3', '1 部品'), h('div.grid2', Object.keys(g.partLv).map(p => h('button.pick' + (part === p ? '.on' : ''), { on: poke(() => { part = p; }) }, bodyMark(g, o.body, p), PARTS[p].name, h('small', PARTS[p].note)))),
      h('h3', '2 味付け'), h('div.grid2', G.flavorsOf(g).map(f => h('button.pick' + (flavor === f ? '.on' : ''), { on: poke(() => { flavor = f; }) }, part && flavorMark(g, part, f), FLAVORS[f].name, h('small', FLAVORS[f].note)))),
      h('h3', '3 担当（3人まで）'), crewPicker(g, staff, [o.want], s => { staff = s; app.sfx('move'); render(); }),
    ], foot: [h('div', { role: 'status' }, poor ? h('span.warn', `材料費${money(cost)}が足りない`) : see ? [`見込み `, h('b.g-' + see.grade.id, see.grade.name), see.sure ? '' : '（相性しだい）', `　材料費${money(cost)}`] : '部品・味付け・担当を選ぶ'),
      btn('main', on ? 'この内容に変える' : 'この内容ではじめる', () => { app.set(G.startJob(G.cancelJob(app.g), { offer: o.id, staff, part, flavor })); close(true); }, !see || poor)] };
  });
}

export async function ownCar(app) { while (await ownSheet(app) === 'garage') await garage(app); }
// 車の乗り換え。付けた部品はそのまま移るので、相性の良い車を選ぶ遊びになる
async function garage(app) {
  await sheet(app, '車庫', render => { const g = app.g, now = G.ownStats(g), list = [...g.garage, ...G.carShop(g)]; return { body: [h('div.soft', '付けた部品は、乗り換えてもそのまま移る。買った車は車庫に残る。'), list.map(b => { const d = BODIES[b], own = g.garage.includes(b), on = g.car.body === b, s = G.ownStats({ ...g, car: { ...g.car, body: b, base: d.base } });
    return h('div.paper' + (d.rare ? '.big' : ''), h('div.head', ride(b, g.car.paint, 2.33), h('div', h('b', d.name), h('div.soft', d.note))), h('div.soft', '今の部品を付けたときの力'), stats(s, SIDE_NAME, on ? undefined : now), h('div', Object.values(g.car.slots).filter(Boolean).map(x => h('span', { style: 'display:inline-block;white-space:nowrap;margin-right:.8em' }, `${PARTS[x.part].name} `, bodyMark(g, b, x.part)))),
      on ? h('div.hint', 'いま乗っている車') : own ? btn('main', 'この車に乗る', () => { app.set(G.swapCar(app.g, b)); app.sfx('good'); render(); }) : btn('', `買って乗り換える ${money(G.CAR_COST)}`, () => { app.set(G.buyCar(app.g, b)); app.sfx('great'); render(); }, g.money < G.CAR_COST)); })] }; });
}
const SLOW = .8; // 仕上がりがここを超えたら「伸びにくい」と知らせる
async function ownSheet(app) {
  let staff = [...app.g.own?.staff ?? []], part = app.g.own?.part ?? null;
  return sheet(app, '自分のレース車', (render, close) => {
    const own = app.g.own, g = G.cancelOwn(app.g), s = G.ownStats(g), c = G.courseOf(G.nextCourse(g)), cost = part ? G.ownCost(g, part) : 0, poor = part && g.money < cost, score = Object.fromEntries(G.flavorsOf(g).map(f => [f, G.courseScore(g, f)])), top = Math.max(...Object.values(score)), bare = SLOTS.every(x => !g.car.slots[x]), main = part ? SIDES.slice(0, 3).sort((a, b) => PARTS[part].w[b] - PARTS[part].w[a]).slice(0, 1) : ['speed'], change = part && g.car.slots[PARTS[part].slot] && g.car.slots[PARTS[part].slot].part !== part;
    return { body: [
      h('div.paper', h('div.head', ride(g.car.body, g.car.paint, 2.67), h('div', h('b', BODIES[g.car.body].name), h('div.soft', `あと${G.weeksToRace(g)}週で${c.name}`), h('div.soft', c.note))), stats(s),
        h('div', '次のコースで効く割合'), weights(c), g.cup > 0 && btn('', '車を乗り換える', () => close('garage'))),
      h('h3', '味付け（いつでも変えられる）'), h('div.row', { style: 'gap:4px' }, G.flavorsOf(g).map(f => h('button.pick' + (g.car.flavor === f ? '.on' : ''), { style: 'text-align:center;padding:5px 0', on: () => { app.sfx('move'); app.set(G.setFlavor(app.g, f)); render(); } }, FLAVORS[f].name, h('small' + (!bare && score[f] === top ? '.warn' : ''), String(score[f]))))),
      h('div.soft', bare ? '部品を付けると、味付けで強さに差が出る。' : [`数字は、次の${c.name}での強さ。`, h('span.warn', '赤'), 'がいちばん強い。']),
      own && h('h3', '今週の作業'), own && undoBox(`${PARTS[own.part].name}　担当 ${namesOf(own.staff)}`, '作業を取り消す', () => { app.set(G.cancelOwn(app.g)); part = null; staff = []; app.sfx('move'); render(); }),
      h('h3', 'どの部品に手をかける？'), h('div.soft', '仕上がりが高いほど、よく効く。'),
      SLOTS.map(slot => { const now = g.car.slots[slot], full = now ? fullness(now, g.partLv[now.part]) : 0; return h('div.paper', h('div', h('span.tag', SLOT_NAME[slot]), ' ', now ? [PARTS[now.part].name, ' 仕上がり', Math.round(full * 100), '%', full >= SLOW && h('span.warn', '　伸びにくい')] : h('span.soft', 'まだ付いていない')), now && h('div.bar', h('u', { style: `width:${full * 100}%` })), full >= SLOW && h('div.hint', g.partLv[now.part] < G.MAX_LV ? '「部品」で段階を上げると、また伸びる。' : '段階も最高。ほかの場所に手をかけよう。'),
        h('div.grid2', Object.keys(g.partLv).filter(p => PARTS[p].slot === slot).map(p => h('button.pick' + (part === p ? '.on' : ''), { on: () => { part = p; app.sfx('move'); render(); } }, PARTS[p].name, h('small.ink', '車体', bodyMark(g, g.car.body, p), '　味付け', flavorMark(g, p, g.car.flavor)))))); }),
      h('h3', '担当（3人まで）'), crewPicker(g, staff, main, x => { staff = x; app.sfx('move'); render(); }),
      h('h3', '車の色'), h('div.row', Object.entries(PAINTS).map(([id, [name, color]]) => h('button.pick' + (g.car.paint === id ? '.on' : ''), { 'aria-label': name, style: `background:${color};min-height:40px`, on: () => { app.set(G.setPaint(app.g, id)); app.sfx('move'); render(); } }))),
    ], foot: [h('div', { role: 'status' }, poor ? h('span.warn', `${money(cost)}が足りない`) : part ? change ? `付け替え ${money(cost)}（前の手間は6割のこる）` : `費用 ${money(cost)}` : '部品と担当を選ぶ'), btn('main', own ? 'この内容に変える' : '今週はこの作業をする', () => { app.set(G.startOwn(G.cancelOwn(app.g), { part, staff })); close(true); }, !part || !staff.length || poor)] };
  });
}
export const weights = c => h('div', ['speed', 'turn', 'tough'].map(k => h('div', { style: 'display:grid;grid-template-columns:4em 1fr;align-items:center;gap:6px' }, h('span.s-' + k, SIDE_NAME[k]), h('div.bar', h('u', { style: `width:${c.w[k] * 100}%;background:currentColor`, className: 's-' + k })))));

const driverCard = (x, foot) => h('div.paper', h('div.head', face(x.id, 2.67), h('div', h('b', x.name), `　レベル${x.lv}`, h('div.soft', DRIVERS[x.id].note))), h('div', `度胸${x.guts}　腕${x.skill}　いたわり${x.care}`), foot);
export async function pickSpec(app, id) {
  const m = app.g.staff.find(x => x.id === id); if (!m || !G.canSpec(m)) return;
  const side = await card(app, [face(id, 4), h('h2', `${STAFF[id].name}の専門を選ぶ`), h('p', '選んだ能力が3割伸びて、\nひらめきやすくなる。\n後からは変えられない。')], { buttons: [...SIDES.map(s => [s, `${ABILITY[s]} ${m.stats[s]}→${Math.round(m.stats[s] * 1.3)}`]), [null, 'あとで決める']] });
  if (side) { app.set(G.specialize(app.g, id, side)); app.sfx('great'); }
}
export async function people(app) {
  await sheet(app, '工房の人', (render, close) => {
    const g = app.g, free = new Set(G.idle(g).map(m => m.id)), come = G.visitors(g), full = G.crew(g).length >= G.maxStaff(g);
    const guests = [come.length > 0 && h('h3', '働きたい人が来ている'), come.length > 0 && full && h('div.soft', '席がいっぱい。だれかを送り出すと迎えられる。'), come.map(id => { const d = STAFF[id], fee = G.feeOf(g, id), was = g.away[id]; return h('div.paper', h('div.head', face(id, 2.67), h('div', h('b', d.name), `　${d.job}`, h('div.soft', was ? `前にいた仲間。レベル${was.lv}` : d.note))), stats(was?.stats ?? d.stats, ABILITY), btn(full ? '' : 'main', `むかえる 支度金${money(fee)}`, async () => { if (await card(app, [face(id, 4), h('h2', `${d.name}を むかえる？`), h('p', `支度金${money(fee)}　給料は月${money(was ? G.payOf(was) : d.pay)}から`)], { buttons: [[true, 'むかえる'], [false, 'やめておく']] })) { app.set(G.hire(app.g, id)); app.sfx('great'); } render(); }, full || g.money < fee)); })],
      team = [h('h3', `仲間 ${G.crew(g).length}/${G.maxStaff(g)}人`), g.staff.map(m => { const d = STAFF[m.id], cost = G.trainCost(m); return h('div.paper', h('div.head', face(m.id, 2.67), h('div', h('b', d.name), `　${d.legend ? '' : `レベル${m.lv}`}`, h('div.soft', d.legend ? d.note : `${d.job}　月${money(G.payOf(m))}`), m.spec && h('div.hint', `専門 ${ABILITY[m.spec]}`))), stats(m.stats, ABILITY),
        G.canSpec(m) && btn('main', '専門を決める', async () => { await pickSpec(app, m.id); render(); }),
        !d.legend && (free.has(m.id) ? btn('', `研修に出す ${money(cost)}・1週`, async () => { const side = await card(app, [h('h2', `${d.name}の研修`), h('p', '何を習う？　この週は作業に出られない。')], { buttons: [...SIDES.map(s => [s, `${ABILITY[s]} ${m.stats[s]}`]), [null, 'やめておく']] }); if (side) { app.set(G.train(app.g, m.id, side)); } render(); }, g.money < cost) : g.train.some(t => t.id === m.id) ? [h('div.soft', '今週は研修'), btn('', '研修を取り消す', () => { app.set(G.cancelTrain(app.g, m.id)); app.sfx('move'); render(); })] : h('div.soft', '今週は作業中')),
        !d.legend && full && free.has(m.id) && btn('', '送り出す', async () => { if (await card(app, [face(m.id, 4), h('h2', `${d.name}を 送り出す？`), h('p', '育てた力は残る。\n支度金30万円で、また迎えられる。')], { buttons: [[false, 'やめておく'], [true, '送り出す']] })) app.set(G.sendOff(app.g, m.id)); render(); })); })];
    // 席がいっぱいのときは、仲間を先に見せる
    return { body: [...full ? [team, guests] : [guests, team],
      h('h3', 'ドライバー'), h('div.soft', '度胸は「攻める」、腕は「守る」、いたわりは「いたわる」に効く。レースに出るたびに育つ。'), driverCard(g.driver, h('div.hint', '次のレースで走る')),
      Object.values(g.drivers).map(x => driverCard(x, btn('', '交代する', () => { app.set(G.swapDriver(app.g, x.id)); app.sfx('good'); render(); }))),
      G.scouts(g).map(id => driverCard({ id, lv: 1, ...DRIVERS[id] }, btn('', `契約する ${money(DRIVERS[id].fee)}`, () => { app.set(G.signDriver(app.g, id)); app.sfx('great'); render(); }, g.money < DRIVERS[id].fee)))] };
  });
}
export async function lab(app) {
  await sheet(app, '部品の研究', render => { const g = app.g; return { body: [h('div.paper', `技術点 ${g.tech}`, h('div.soft', '依頼をこなすか、新しい相性を見つけるとたまる。段階を上げると、客の車にも自分の車にも効く。')), upTo(PARTS, g.cup).map(id => { const p = PARTS[id], lv = g.partLv[id], cost = G.techCost(g, id), top = lv >= G.MAX_LV; return h('div.paper', h('div.head.lab', h('div', h('b', p.name), h('div.soft', `${SLOT_NAME[p.slot]}　${p.note}`)), h('div', lv ? '★'.repeat(lv) + '☆'.repeat(G.MAX_LV - lv) : '未開発')), btn(lv ? '' : 'main', top ? 'これ以上は上がらない' : lv ? `段階を上げる 技術点${cost}` : `開発する 技術点${cost}`, () => { app.set(G.levelPart(app.g, id)); app.sfx('up'); render(); }, top || g.tech < cost)); })] }; });
}
export async function zukan(app) {
  let pick = null; const L = { highrev: '高回転', torque: '力持ち', turbo: '過給機', soft: 'しなやか', stiff: '固い足', wide: '太いタイヤ', light: '軽量化', brace: '補強', aero: '風の羽' };
  await sheet(app, '相性の図鑑', render => { const g = app.g, P = upTo(PARTS, g.top), W = worksUpTo(g.top), cell = (key, real, title) => h('td' + (pick?.key === key ? '.on' : ''), { on: () => { pick = { key, real, title }; app.sfx('move'); render(); } }, known(g, key, real)), headRow = h('tr', h('th.h'), P.map(p => h('th.v', h('span', L[p])))), n = Object.keys(g.zukan).length;
    return { body: [h('div', `見つけた相性 ${n}/${G.allPairs(g)}`, h('div.soft', '？は未挑戦、！は手がかりあり')), h('table', headRow, upTo(BODIES, g.top).map(b => h('tr', h('th.h', BODIES[b].name), P.map(p => cell(G.partKey(b, p), compat(b, p), `${BODIES[b].name}×${PARTS[p].name}`))))), h('table', headRow.cloneNode(true), upTo(FLAVORS, g.top).map(f => h('tr', h('th.h', FLAVORS[f].name), P.map(p => cell(G.fitKey(p, f), fit(p, f), `${PARTS[p].name}×${FLAVORS[f].name}`))))),
      h('h3', `名作 ${g.works.length}/${W.length}`), W.map(w => g.works.includes(w.id) ? h('div.paper', h('div.head', ride(w.body, 'red', 2), h('div', h('b', `「${w.name}」`), h('div.soft', `${BODIES[w.body].name}・${PARTS[w.part].name}・${FLAVORS[w.flavor].name}`)))) : h('div.paper.soft', `？？？　${BODIES[w.body].name}で作れるらしい`))],
      foot: h('div', { role: 'status' }, pick ? [h('div', pick.title), h('div', g.zukan[pick.key] ? pick.real.why : g.hints[pick.key] ? `うわさ: ${pick.real.why}` : 'まだ試していない')] : 'ますに触れると理由が出る') }; });
}
export const nameOf = id => id === 'me' ? 'ポンコツ工房' : ALL_RIVALS.find(r => r.id === id).name;
export const table = g => h('div.rank', G.standings(g).flatMap((x, i) => { const c = x.id === 'me' ? 'span.me' : 'span'; return [h(c, `${i + 1}位`), h(c, nameOf(x.id)), h(c, `${x.pt}点`)]; }));
export async function cup(app) {
  await sheet(app, G.cupOf(app.g).name, () => { const g = app.g; return { body: [h('div.paper', '3戦の合計点で、総合3位以内をめざす。', h('div.soft', '届かなくても、お金も仲間も残したまま、もう一度挑める。')), h('div.paper', table(g)), [0, 1, 2].map(i => { const c = G.courseOf(g.cup * 3 + i), r = g.results[i], month = (3 + Math.floor((g.from + i * 8 + 7) / 4)) % 12 + 1; return h('div.paper', h('div', h('span.tag', `第${i + 1}戦`), ` ${c.name}`), h('div.soft', r ? `結果 ${r.place}位` : `${month}月の終わり　${c.note}`), !r && weights(c)); })] }; });
}
export async function settings(app) {
  let msg = '', text = ''; const s = () => app.settings;
  await sheet(app, '設定', (render, close) => ({ body: [
    h('h3', '音'), h('div.row', [['all', '全部'], ['sfx', '効果音だけ'], ['off', 'なし']].map(([k, n]) => h('button.pick' + (s().sound === k ? '.on' : ''), { on: () => { app.setSettings({ sound: k }); render(); } }, n))),
    h('h3', '作業とレースの速さ'), h('div.row', [[false, 'ふつう'], [true, '速い']].map(([k, n]) => h('button.pick' + (s().fast === k ? '.on' : ''), { on: () => { app.setSettings({ fast: k }); render(); } }, n))),
    h('h3', 'セーブの控え'), h('div.soft', '続きはこの端末に自動で残る。念のためなら、控えの文字をメモに貼っておく。'),
    btn('', '控えの文字を出す', async () => { text = app.store.exportText() ?? ''; try { await navigator.clipboard.writeText(text); msg = 'コピーした。メモなどに貼って残せる。'; } catch { msg = '文字を長押しして、全部コピーする。'; } render(); }), msg && h('div', { role: 'status' }, msg), text && h('textarea', { readOnly: true, value: text }),
    h('h3', 'やり直す'), btn('', '最初から遊ぶ', async () => { if (await card(app, [h('h2', '最初からにする？'), h('p', '見つけた相性と名作だけ引き継ぐ。\nお金と仲間は最初に戻る。')], { buttons: [[false, 'やめておく'], [true, '最初から']] })) { app.set(G.again(app.g, app.seed())); close('again'); } }),
    h('div.soft', { style: 'text-align:right' }, VERSION),
  ] }));
}
