// 作業の点と、仕上がりの計算。
import { PARTS, FLAVORS, SIDES, compat, fit, workOf } from '../data/parts.js';
import { STAFF } from '../data/people.js';

export const partRate = lv => 1 + .15 * (lv - 1);
export const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const zero = () => ({ speed: 0, turn: 0, tough: 0, taste: 0 });

// 1週ぶんの作業。人ごとに4つの面へ点を出す。crit は「ひらめき」
export function toil(rng, people, w = {}) {
  const pops = [];
  for (const m of people) {
    const d = STAFF[m.id];
    for (const side of SIDES) {
      const crit = rng.chance(d.legend ? .5 : (side === d.good ? .18 : .07) + (m.spec === side ? .15 : 0));
      const n = Math.max(1, Math.round(m.stats[side] * (.8 + rng.next() * .4) * (w[side] ?? 1) * (crit ? d.legend ? 3 : 2.2 : 1)));
      pops.push({ id: m.id, side, n, crit });
    }
  }
  return pops;
}
export const addPops = (val, pops) => { const v = { ...val }; for (const p of pops) v[p.side] += p.n; return v; };

// 客の車: 部品と味付けの重みに、相性と名作を掛ける
export function jobWeights({ body, part, flavor, lv }) {
  const masterpiece = !!workOf(body, part, flavor);
  const rate = compat(body, part).rate * fit(part, flavor).rate * partRate(lv) * (masterpiece ? 1.4 : 1);
  return Object.fromEntries(SIDES.map(s => [s, PARTS[part].w[s] * FLAVORS[flavor].w[s] * rate]));
}
// 望みの面が中心。ほかの面も少し効く
export const jobScore = (val, want) => val[want] + (sum(val) - val[want]) * .25;
export const GRADES = [
  { id: 'great', name: '大成功', at: 1.5, pay: 1.5, fame: 5, tech: 4 },
  { id: 'good', name: '成功', at: 1, pay: 1.1, fame: 3, tech: 3 },
  { id: 'fair', name: 'まずまず', at: .65, pay: .8, fame: 1, tech: 2 },
  { id: 'poor', name: 'いまいち', at: 0, pay: .5, fame: 0, tech: 2 },
];
export const gradeOf = ratio => GRADES.find(g => ratio >= g.at);

// 自分の車: 部品ごとにためた点に、車体との相性と味付けとの相性を掛けて足す。
// 1つの部品に点を注ぎ続けても頭打ちになる。限界は部品の段階で上がる
// over は、伝説の人が手を入れた部品だけに付く上乗せ
export const slotCap = (lv, over = 0) => 30 + 22 * lv + over;
export const effect = (pts, lv, over) => { const cap = slotCap(lv, over); return cap * (1 - Math.exp(-pts / cap)); };
// 部品の仕上がり具合（0〜1）。画面の目盛りに使う
export const fullness = (slot, lv) => 1 - Math.exp(-Math.max(...Object.values(slot.pts)) / slotCap(lv, slot.over));
export function carStats(car, partLv) {
  const out = { ...car.base };
  for (const s of Object.values(car.slots)) {
    if (!s) continue;
    const lv = partLv[s.part] ?? 1, rate = compat(car.body, s.part).rate * fit(s.part, car.flavor).rate * (workOf(car.body, s.part, car.flavor) ? 1.25 : 1);
    for (const k of SIDES) out[k] += effect(s.pts[k], lv, s.over) * FLAVORS[car.flavor].w[k] * rate;
  }
  return Object.fromEntries(SIDES.map(k => [k, Math.round(out[k])]));
}
