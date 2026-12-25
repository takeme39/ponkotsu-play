// レース。スタート → 指示3回 → ゴール。1区間ずつ計算し、途中でもセーブできる。
import { COURSES, CUPS } from '../data/people.js';
import { SIDE_NAME } from '../data/parts.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const LEGS = 4; // スタートの1区間と、指示つきの3区間
const perf = (stats, w) => stats.speed * w.speed + stats.turn * w.turn + stats.tough * w.tough;
const bell = rng => rng.next() + rng.next() + rng.next() - 1.5; // 標準偏差 0.5

export function startRace(rng, index, stats, driver) {
  const c = COURSES[index];
  const cars = CUPS[Math.floor(index / 3)].rivals.map(r => ({ id: r.id, ace: !!r.ace, stats: Object.fromEntries(Object.entries(r.stats).map(([k, v]) => [k, Math.round(v * r.power * c.bar * (r.ace ? c.ace : 1) * (.94 + rng.next() * .12))])), at: 0, cond: 100 }));
  cars.push({ id: 'me', stats, at: 0, cond: 100 });
  const race = { index, leg: 0, cars, driver, log: [], done: false };
  return advance(rng, race, null);
}
export const order8 = race => [...race.cars].sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1));
export const placeOf = (race, id = 'me') => order8(race).findIndex(c => c.id === id) + 1;

// 「攻める」が決まる見込み。画面にもこの値をそのまま出す
export function attackChance(race) {
  const me = race.cars.find(c => c.id === 'me');
  return clamp(.42 + race.driver.guts / 200 + (me.cond - 60) / 250, .15, .92);
}
export function order(rng, race, kind) {
  if (race.done || race.leg >= LEGS) return race;
  return advance(rng, race, kind);
}
function advance(rng, old, kind) {
  const race = structuredClone(old), w = COURSES[race.index].w, before = order8(race).map(c => c.id);
  let ok = null, trouble = false;
  const field = race.cars.reduce((n, c) => n + Math.log(perf(c.stats, w)), 0) / race.cars.length;
  for (const c of race.cars) {
    const mine = c.id === 'me';
    const tired = c.cond >= 50 ? 1 : 1 - (50 - c.cond) * .008;
    c.at += 3.6 * (Math.log(perf(c.stats, w) * tired) - field) + bell(rng) * 1.5;
    // 丈夫な車ほど傷まない。まわりとの比で決める
    const mean = race.cars.reduce((n, x) => n + x.stats.tough, 0) / race.cars.length;
    c.cond -= clamp(22 - 10 * (c.stats.tough / mean - 1), 10, 32);
    if (mine && kind === 'attack') { ok = rng.chance(attackChance(old)); c.at += ok ? 2.4 : -1.6; c.cond -= 12; }
    if (mine && kind === 'guard') { c.at += .3 + race.driver.skill / 100; }
    if (mine && kind === 'care') { c.at -= .3; c.cond += 16 + race.driver.care / 3; }
    c.cond = clamp(c.cond, 0, 100);
    if (c.cond < 18 && rng.chance(.35)) { c.at -= 2.5; if (mine) trouble = true; }
  }
  race.leg++; race.done = race.leg >= LEGS;
  const after = order8(race).map(c => c.id), pos = l => l.indexOf('me');
  const passed = before.filter(id => before.indexOf(id) < pos(before) && after.indexOf(id) > pos(after));
  const lost = before.filter(id => before.indexOf(id) > pos(before) && after.indexOf(id) < pos(after));
  race.log.push({ kind, ok, trouble, passed: old.leg ? passed : [], lost: old.leg ? lost : [], place: pos(after) + 1 });
  return race;
}
// 勝因か敗因を1行で。直前か直後の相手と比べて、いちばん差が付いた面を言う
export function reason(race) {
  const list = order8(race), i = list.findIndex(c => c.id === 'me'), me = list[i], foe = i ? list[0] : list[1], w = COURSES[race.index].w;
  if (race.log.some(l => l.trouble)) return '車が傷んで、止まりかけたのが響いた。';
  const diff = Object.keys(w).map(k => [k, (me.stats[k] - foe.stats[k]) * w[k]]).sort((a, b) => i ? a[1] - b[1] : b[1] - a[1])[0];
  if (i === 0) return diff[1] > 0 ? `${SIDE_NAME[diff[0]]}の差で勝ちきった！` : '指示がぴたりとはまった！';
  return diff[1] < 0 ? `1位とは「${SIDE_NAME[diff[0]]}」の差が大きい。` : '車は負けていない。指示しだいで勝てた。';
}
