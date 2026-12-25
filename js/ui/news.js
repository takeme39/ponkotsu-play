// 週の終わりの知らせ。1つずつ見せて、見終えたら消す。
import * as G from '../core/game.js';
import { BODIES, PARTS, FLAVORS, SIDES, SIDE_NAME, WORKS, compat, fit } from '../data/parts.js';
import { STAFF, ABILITY, BIGS } from '../data/people.js';
import { GRADES } from '../core/work.js';
import { $, h, face, ride, mark, stats, card } from './kit.js';
import { table, pickSpec } from './flows.js';
const pairLine = key => { const [k, a, b] = key.split(':'), c = k === 'b' ? compat(a, b) : fit(a, b); return h('div', mark(c.level), ` ${k === 'b' ? `${BODIES[a].name}×${PARTS[b].name}` : `${PARTS[a].name}×${FLAVORS[b].name}`}`, h('div.soft', c.why)); };
const founds = list => list.length ? h('div.paper', h('div.hint', '新しい相性を見つけた！'), list.map(pairLine)) : null;

async function toil(app, n) {
  if (!n.job.length && !n.own.length) return;
  const g = app.g, sums = { own: {}, job: {} }, cells = {}, gauge = $('gauge'), panel = (side, name) => h('div', { style: n[side].length ? '' : 'visibility:hidden' }, name, h('div', SIDES.map(s => cells[side + s] = h('b.s-' + s, '0'))));
  gauge.replaceChildren(panel('own', '自分の車'), panel('job', 'お客の車')); gauge.hidden = false;
  const scene = { ...app.shop(), staff: [...new Set([...g.staff.map(m => m.id), ...n.ownStaff, ...n.jobStaff])], ownStaff: n.ownStaff, jobStaff: n.jobStaff, train: n.train, jobBody: n.small ? 'komadori' : n.jobBody, jobPaint: n.jobPaint ?? 'white' }; app.view.set(scene);
  app.deck(h('button.btn', { on: () => app.view.skip() }, '触れると早送り'));
  await app.view.toil(scene, n, (p, fast) => { sums[p.to][p.side] = (sums[p.to][p.side] ?? 0) + p.n; cells[p.to + p.side].textContent = sums[p.to][p.side]; if (!fast) { app.sfx(p.big ? 'boom' : p.crit ? 'crit' : 'pop'); if (p.crit) app.shout(STAFF[p.id].legend ? `${STAFF[p.id].name}の神わざ！` : `${STAFF[p.id].name}ひらめいた！`, 700); } }, app.settings.fast ? 2200 : 5200);
  await app.wait(350); gauge.hidden = true;
}
const SHOW = {
  toil,
  async job(app, n) {
    const grade = GRADES.find(x => x.id === n.grade), why = [compat(n.body, n.part), fit(n.part, n.flavor)], bad = [...why].sort((a, b) => a.level - b.level)[0], good = [...why].sort((a, b) => b.level - a.level)[0]; app.sfx(n.grade === 'great' ? 'great' : n.grade === 'poor' ? 'poor' : 'good');
    await card(app, [h('div.soft', `${n.who}の${BODIES[n.body].name}`), ride(n.body, n.paint, 3.33), h('div.stamp.g-' + n.grade, grade.name), h('p', n.grade === 'great' || n.grade === 'good' ? `決め手は「${good.why}」` : bad.level <= 1 ? `足を引っぱったのは「${bad.why}」` : `${SIDE_NAME[n.want]}の点が足りなかった`), stats(n.val), founds(n.found), h('p', `${n.pay}万円　評判+${n.fame}　技術点+${n.tech}`), n.stale && h('div.soft', '同じ組み合わせが続いて、評判は半分')], { gold: n.grade === 'great' });
  },
  small: (app, n) => { app.sfx('good'); return card(app, [h('h2', `${n.name}が終わった`), h('p', `${n.pay}万円　評判+1`)]); },
  own: (app, n) => { app.sfx('good'); return card(app, [ride(app.g.car.body, app.g.car.paint, 3.33), h('div.soft', '自分の車'), h('h2', PARTS[n.part].name), h('p', n.master ? '老人の手が入った。\n部品が、限界の先まで目を覚ました！' : '作業が終わって、力が上がった'), stats(n.after, SIDE_NAME, n.before), founds(n.found)], { gold: !!n.master }); },
  spec: (app, n) => pickSpec(app, n.id),
  gift(app, n) {
    const b = BIGS.find(x => x.id === n.id); if (!n.ok) return card(app, [h('div.soft', b.who), ride(b.body, b.paint, 3.33), h('p', '「うーん、もう一息なんだ。\nまた頼みに来るよ」'), h('div.soft', '2週後に、もう一度来る')]);
    app.sfx('great'); return card(app, [h('div', '特別な依頼を やりとげた！'), ride(b.body, b.paint, 4), h('div.soft', b.who), h('p', `「${b.thanks}」`), h('p.hint', b.gift), n.id === 'maboroshi' && h('div.soft', '「自分の車」の「車を乗り換える」から乗れる')], { gold: true });
  },
  work: (app, n) => { const w = WORKS.find(x => x.id === n.id); app.sfx('great'); return card(app, [h('div', '名作が生まれた！'), ride(w.body, 'red', 5), h('div.stamp.g-great', w.name), h('p', `${BODIES[w.body].name}・${PARTS[w.part].name}・${FLAVORS[w.flavor].name}\nこの組み合わせは、いつも点が大きく伸びる。`)], { gold: true }); },
  train: (app, n) => { app.sfx('good'); return card(app, [face(n.id, 4), h('h2', `${STAFF[n.id].name}が研修から戻った`), h('p', `${ABILITY[n.side]} +${n.up}`)]); },
  level: (app, n) => { app.sfx('up'); return card(app, [face(n.id, 4), h('h2', `${STAFF[n.id].name}がレベル${n.lv}に！`), h('p', SIDES.map(s => `${ABILITY[s]}+${n.up[s]}`).join('　'))]); },
  month: (app, n) => card(app, [h('h2', '月末の支払い'), h('p', `家賃と給料で${n.cost}万円`), n.lack ? h('p.warn', `${n.lack}万円は商店街が立て替えてくれた。\n評判が少し下がった。`) : null]),
  visitor: (app, n) => { app.sfx('good'); return card(app, [face(n.id, 5), h('h2', `${STAFF[n.id].name}（${STAFF[n.id].job}）`), h('p', `「うわさを聞いて来た。\nここで働かせてほしい」`), h('div.soft', '「人」のページで迎えられる')]); },
  legend: async (app, n) => {
    const m = app.g.staff.find(x => x.id === n.id);
    if (n.back) {
      app.sfx('boom'); await card(app, [ride('ginyanma', 'silver', 4), h('p', '銀色の車のエンジンが、\n何十年ぶりかに目を覚ました。'), h('p', 'その音を聞きつけて、\n工房の戸が開いた――')]);
      app.sfx('boom'); await card(app, [face(n.id, 6), h('p', '「……その音、忘れるものか。\nそいつは、わしが組んだ車だ」')]);
      app.sfx('great'); await card(app, [face(n.id, 6), h('div.stamp.g-great', `${STAFF[n.id].name} 本気`), stats(m.stats, ABILITY), h('p', '2週のあいだ、担当に選べる！\n自分の車に手を入れてもらうと、\nその部品の限界が上がる。')], { gold: true }); return;
    }
    app.sfx('boom'); await card(app, [face(n.id, 6), h('p', '見なれない老人が、\nだまって車を見ている。'), h('p', '「……いい車だ。\n1週だけ、手を貸そう」')]);
    app.sfx('great'); await card(app, [face(n.id, 6), h('div.stamp.g-great', STAFF[n.id].name), stats(m?.stats ?? STAFF[n.id].stats, ABILITY), h('p', '今週だけ、担当に選べる！')], { gold: true });
  },
  bye: (app, n) => card(app, [face(n.id, 5), h('p', `${STAFF[n.id].name}は、工具をきれいに拭いて\nふらりと帰っていった。`), h('p', app.g.cup ? '「県で勝ってこい。\nそうしたら、わしの仲間の話をしてやる」' : '「続きは、もっと大きな舞台でな」')]),
  async raced(app, n) {
    app.sfx(n.place <= 3 ? 'great' : 'poor'); const c = G.courseOf(n.index);
    await card(app, [h('div.soft', c.name), h('div.stamp.' + (n.place <= 3 ? 'g-great' : 'g-poor'), `${n.place}位`), h('p', n.why), h('p', `賞金${n.prize}万円　評判+${n.fame}　技術点+4`), h('div.soft', `${n.who ?? 'ソラ'}: 度胸+${n.up.guts}　腕+${n.up.skill}　いたわり+${n.up.care}`)], { gold: n.place === 1 });
    await card(app, [h('h2', '総合順位'), table(app.g)]);
  },
};
export async function showNews(app) { while (app.g.news.length) { const n = app.g.news[0]; await SHOW[n.k](app, n); app.set(G.ack(app.g)); } }
