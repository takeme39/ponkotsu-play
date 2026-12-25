// レースの画面。出走前 → 指示3回 → ゴール。
import * as G from '../core/game.js';
import { attackChance, placeOf } from '../core/race.js';
import { SIDE_NAME } from '../data/parts.js';
import { h, btn, card, stats, face, ride, calm } from './kit.js';
import { weights, nameOf } from './flows.js';
const TALK = { attack: ['攻めた！決まった！', '攻めたが、ふくらんだ！'], guard: '手がたく走った', care: '車をいたわった' };
export async function runRace(app) {
  if (!app.g.race) {
    const c = G.courseOf(G.nextCourse(app.g)), n = G.nextCourse(app.g) % 3 + 1;
    app.shopScene(); await card(app, [h('div.soft', `${G.cupOf(app.g).name} 第${n}戦`), h('h2', c.name), h('p', c.note), h('div.paper', weights(c)), h('div.head', face(app.g.driver.id, 3), ride(app.g.car.body, app.g.car.paint, 2.67)), stats(G.ownStats(app.g)), c.warn && h('p.warn', c.warn)], { ok: '出走する' });
    const before = null; app.set(G.enterRace(app.g)); await show(app, before);
  } else still(app);
  while (!app.g.race.done) {
    const r = app.g.race, me = r.cars.find(c => c.id === 'me'), chance = Math.round(attackChance(r) * 100);
    const kind = await new Promise(done => { calm(); app.deck(status(r, me), h('div.row', order('攻める', `成功${chance}%`, 'main', () => done('attack')), order('守る', '確実に', '', () => done('guard')), order('いたわる', '車を回復', '', () => done('care')))); });
    const old = r; app.sfx('ok'); app.set(G.orderRace(app.g, kind)); await show(app, old);
  }
  const place = placeOf(app.g.race); app.shout(`${place}位でゴール！`); app.sfx(place <= 3 ? 'great' : 'good');
  await new Promise(done => { calm(); app.deck(status(app.g.race, app.g.race.cars.find(c => c.id === 'me')), btn('main', '結果を見る', done)); });
  app.shout(''); app.set(G.leaveRace(app.g));
}
const order = (name, sub, cls, on) => { const b = btn(cls, name, on); b.append(h('small', { style: 'display:block' }, sub)); return b; };
const status = (r, me) => h('div', { role: 'status' }, h('div', { style: 'display:flex;justify-content:space-between' }, h('b', `いま${placeOf(r)}位`), h('span', r.done ? 'ゴール' : `指示 ${r.leg}/3`)), h('div', { style: 'display:grid;grid-template-columns:auto 1fr;gap:8px;align-items:center' }, me.cond < 50 ? h('span.warn', '車の調子 わるい') : '車の調子', h('div.bar', h('u', { style: `width:${me.cond}%;background:${me.cond < 50 ? 'var(--red)' : 'var(--green)'}` }))));
const scene = (app, r, old) => ({ kind: 'race', course: G.courseOf(r.index).id, run: 0, k: 1, me: app.g.car, cars: r.cars.map(c => ({ id: c.id, ace: c.ace, from: old?.cars.find(o => o.id === c.id).at ?? 0, to: c.at })) });
const still = app => app.view.set(scene(app, app.g.race, app.g.race));
async function show(app, old) {
  const r = app.g.race, e = r.log.at(-1), s = scene(app, r, old), kept = app.view.get(); if (kept?.kind === 'race') s.run = kept.run; app.view.set(s);
  app.deck(h('button.btn', { on: () => app.view.skip() }, old ? '触れると早送り' : 'スタート！'));
  app.shout(!old ? 'スタート！' : e.kind === 'attack' ? TALK.attack[e.ok ? 0 : 1] : TALK[e.kind]); if (e.kind === 'attack') app.sfx(e.ok ? 'attack' : 'miss');
  await app.view.leg(s, app.settings.fast ? 1100 : 2600);
  const line = e.trouble ? '車が悲鳴をあげている！' : e.passed.length ? `${nameOf(e.passed.at(-1))}を抜いた！` : e.lost.length ? `${nameOf(e.lost[0])}に抜かれた！` : old ? '順位は変わらない' : `${e.place}位でとび出した！`; app.shout(line); if (e.passed.length) app.sfx('good');
  if (!r.done) await app.wait(app.settings.fast ? 350 : 750);
}
