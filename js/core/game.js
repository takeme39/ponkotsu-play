// 週の進行。状態は書き換えず、写しを作って返す。画面にも時計にも触れない。
import { makeRng } from './rng.js';
import { PAINTS, BODIES, PARTS, FLAVORS, SLOTS, SIDES, WORKS, compat, fit, workOf } from '../data/parts.js';
import { STAFF, DRIVER, CLIENTS, WISH, SMALL, POINTS, PRIZE, COURSES, RIVALS } from '../data/people.js';
import { toil, addPops, jobWeights, jobScore, gradeOf, carStats, partRate, zero } from './work.js';
import { startRace, order, order8, placeOf, reason } from './race.js';

export const WEEKS = 24, RACE_EVERY = 8, MAX_STAFF = 4, RENT = 20, MAX_LV = 5;
export const raceIndex = g => Math.min(2, Math.floor(g.week / RACE_EVERY));
export const weeksToRace = g => RACE_EVERY - g.week % RACE_EVERY;
export const dateOf = g => { const w = g.phase === 'race' || g.phase === 'end' ? g.week - 1 : g.week; return { month: 4 + Math.floor(w / 4), week: w % 4 + 1 }; };
export const partKey = (body, part) => `b:${body}:${part}`, fitKey = (part, flavor) => `f:${part}:${flavor}`;
export const ALL_PAIRS = Object.keys(BODIES).length * Object.keys(PARTS).length + Object.keys(PARTS).length * Object.keys(FLAVORS).length;

const person = (id, extra) => ({ id, lv: 1, exp: 0, stats: { ...STAFF[id].stats }, ...extra });
// 乱数の続きを状態に戻しながら、写しの上で変更する
function edit(g, change) { const n = structuredClone(g), rng = makeRng(n.rng); const r = change(n, rng); n.rng = rng.state(); return r === false ? g : n; }

export function newGame(seed, { zukan = {}, works = [], loop = 1 } = {}) {
  const g = {
    rng: seed >>> 0, week: 0, phase: 'hire', loop, money: 120, fame: 0, tech: 0,
    staff: [person('haru')], met: [], driver: { ...DRIVER, lv: 1 },
    car: { body: 'yamaneko', paint: 'red', flavor: 'hill', base: { ...BODIES.yamaneko.base }, slots: { engine: null, leg: null, frame: null } },
    partLv: Object.fromEntries(Object.entries(PARTS).filter(([, p]) => !p.tech).map(([id]) => [id, 1])),
    zukan: { ...zukan }, hints: {}, works: [...works], offers: [], job: null, own: null, train: [], recent: [],
    points: Object.fromEntries([...RIVALS.map(r => [r.id, 0]), ['me', 0]]), results: [], race: null, news: [], count: { jobs: 0, great: 0 },
  };
  return edit(g, (n, rng) => { n.offers = makeOffers(n, rng); });
}

// ---- 依頼 ----
export const tierOf = g => g.fame >= 62 ? 4 : g.fame >= 36 ? 3 : g.fame >= 14 ? 2 : 1;
const NEED = [0, 52, 105, 185, 300], PAY = [0, 42, 50, 60, 72]; // 1週あたり
function makeOffer(g, rng, not = []) {
  const top = tierOf(g), tier = top > 1 && rng.chance(.35) ? top - 1 : top, weeks = rng.chance(.35) ? 2 : 1;
  const body = rng.pick(Object.keys(BODIES).filter(b => !not.includes(b))), want = rng.pick(SIDES);
  const need = Math.round(NEED[tier] * weeks * (.85 + rng.next() * .3)), pay = Math.round(PAY[tier] * (weeks === 2 ? 1.8 : 1) * (.9 + rng.next() * .2));
  const offer = { id: rng.int(1, 1e9), body, want, weeks, need, pay, tier, who: rng.pick(CLIENTS), wish: rng.pick(WISH[want]), paint: rng.pick(Object.keys(PAINTS).filter(p => p !== g.car.paint)), hint: null, stay: 2 };
  // 手がかり: まだ試していない組のうち、とても合う物かまるで合わない物を1つ教える
  if (rng.chance(.6)) {
    const pool = Object.keys(g.partLv).map(p => ['b', p, compat(body, p)]).concat(Object.keys(g.partLv).filter(p => PARTS[p].w[want] > 1).flatMap(p => Object.keys(FLAVORS).map(f => ['f', p, fit(p, f), f])))
      .filter(([k, p, c, f]) => (c.level === 3 || c.level === 0) && !g.zukan[k === 'b' ? partKey(body, p) : fitKey(p, f)]);
    if (pool.length) { const [k, part, , flavor] = rng.pick(pool); offer.hint = k === 'b' ? { key: partKey(body, part), part } : { key: fitKey(part, flavor), part, flavor }; }
  }
  return offer;
}
const smallOffer = rng => ({ id: rng.int(1, 1e9), small: true, name: rng.pick(SMALL), weeks: 1, pay: rng.int(16, 22), who: rng.pick(CLIENTS), stay: 1 });
function makeOffers(g, rng) {
  const keep = g.offers.filter(o => !o.small && o.stay > 0).slice(0, 1), list = [...keep];
  while (list.length < 2) list.push(makeOffer(g, rng, list.map(o => o.body)));
  for (const o of list) if (o.hint) g.hints[o.hint.key] = true;
  return [...list, smallOffer(rng)];
}

// ---- 人 ----
export const busy = g => new Set([...(g.job?.staff ?? []), ...(g.own?.staff ?? []), ...g.train.map(t => t.id)]);
export const idle = g => { const b = busy(g); return g.staff.filter(m => !b.has(m.id)); };
const free = (g, ids) => ids.length > 0 && new Set(ids).size === ids.length && ids.every(id => idle(g).some(m => m.id === id));
export const payOf = m => STAFF[m.id].pay + 3 * (m.lv - 1);
export const crew = g => g.staff.filter(m => !STAFF[m.id].legend);
// 最初に選ぶ3人と、評判を聞いて来る人
export const visitors = g => Object.keys(STAFF).filter(id => id !== 'haru' && !STAFF[id].legend && !g.staff.some(m => m.id === id) && (g.phase === 'hire' ? STAFF[id].fame === undefined : g.fame >= (STAFF[id].fame ?? 8)));
export const feeOf = (g, id) => g.phase === 'hire' ? 0 : STAFF[id].fee || 40;
export function hire(g, id) {
  if (!visitors(g).includes(id) || g.money < feeOf(g, id) || crew(g).length >= MAX_STAFF) return g;
  return edit(g, n => { n.money -= feeOf(g, id); n.staff.push(person(id)); n.met.push(id); if (n.phase === 'hire') n.phase = 'week'; });
}
export const trainCost = m => 20 + 12 * m.lv;
export function train(g, id, side) {
  const m = g.staff.find(x => x.id === id);
  if (g.phase !== 'week' || !m || STAFF[id].legend || !free(g, [id]) || g.money < trainCost(m)) return g;
  return edit(g, n => { n.money -= trainCost(m); n.train.push({ id, side }); });
}
// 取り消し（研修・依頼・自分の車）は、週を進める前だけ。費用もそのまま返す
export function cancelTrain(g, id) {
  if (g.phase !== 'week' || !g.train.some(t => t.id === id)) return g;
  return edit(g, n => { n.money += trainCost(g.staff.find(m => m.id === id)); n.train = n.train.filter(t => t.id !== id); });
}
const need = lv => 16 + 8 * lv;
function learn(n, m, exp, rng) {
  const d = STAFF[m.id]; if (d.legend) return;
  m.exp += exp;
  while (m.lv < 10 && m.exp >= need(m.lv)) {
    m.exp -= need(m.lv); m.lv++; const up = {};
    for (const s of SIDES) { up[s] = Math.max(1, Math.round((rng.next() * 2 + 1 + (s === d.good ? 2 : 0)) * d.grow)); m.stats[s] += up[s]; }
    n.news.push({ k: 'level', id: m.id, lv: m.lv, up });
  }
}

// ---- 客の車 ----
export function jobCost(g, part) { return Math.round(PARTS[part].cost * .5); }
export function startJob(g, { offer, staff, part, flavor }) {
  const o = g.offers.find(x => x.id === offer);
  if (g.phase !== 'week' || g.job || !o || !free(g, staff)) return g;
  if (!o.small && (!g.partLv[part] || !FLAVORS[flavor] || g.money < jobCost(g, part))) return g;
  return edit(g, n => {
    if (!o.small) n.money -= jobCost(g, part);
    n.offers = n.offers.filter(x => x.id !== offer);
    n.job = { ...o, at: g.offers.indexOf(o), staff: [...staff], part: o.small ? null : part, flavor: o.small ? null : flavor, left: o.weeks, val: zero() };
  });
}
export const jobFresh = g => g.phase === 'week' && !!g.job && g.job.left === g.job.weeks;
export function cancelJob(g) {
  if (!jobFresh(g)) return g;
  return edit(g, n => {
    const { staff, part, flavor, left, val, at = n.job.small ? n.offers.length : 0, ...o } = n.job;
    if (!o.small) n.money += jobCost(g, part);
    n.offers.splice(at, 0, o); n.job = null;
  });
}
function settleJob(n) {
  const j = n.job; n.job = null; n.count.jobs++;
  if (j.small) { n.money += j.pay; n.fame += 1; n.news.push({ k: 'small', name: j.name, pay: j.pay }); return; }
  const ratio = jobScore(j.val, j.want) / j.need, grade = gradeOf(ratio), combo = `${j.body}|${j.part}|${j.flavor}`;
  // 同じ組み合わせを続けると、客が驚かなくなる
  const stale = n.recent.includes(combo); n.recent = [combo, ...n.recent].slice(0, 5);
  const found = discover(n, j.body, j.part, j.flavor), pay = Math.round(j.pay * grade.pay), fame = stale ? Math.floor(grade.fame / 2) : grade.fame, tech = grade.tech + found.pairs.length + (found.work ? 5 : 0);
  n.money += pay; n.fame += fame; n.tech += tech; if (grade.id === 'great') n.count.great++;
  n.news.push({ k: 'job', body: j.body, paint: j.paint, part: j.part, flavor: j.flavor, want: j.want, who: j.who, val: j.val, ratio, grade: grade.id, pay, fame, tech, stale, found: found.pairs });
  if (found.work) n.news.push({ k: 'work', id: found.work });
}
function discover(n, body, part, flavor) {
  const pairs = [partKey(body, part), fitKey(part, flavor)].filter(k => !n.zukan[k]);
  for (const k of pairs) n.zukan[k] = true;
  const w = workOf(body, part, flavor), work = w && !n.works.includes(w.id) ? w.id : null; if (work) n.works.push(work);
  return { pairs, work };
}

// ---- 自分の車 ----
export const ownStats = g => carStats(g.car, g.partLv);
export const ownCost = (g, part) => g.car.slots[PARTS[part].slot]?.part === part ? 10 : PARTS[part].cost;
export function startOwn(g, { part, staff }) {
  if (g.phase !== 'week' || g.own || !g.partLv[part] || !free(g, staff) || g.money < ownCost(g, part)) return g;
  return edit(g, n => { n.money -= ownCost(g, part); n.own = { part, staff: [...staff] }; });
}
export function cancelOwn(g) { return g.phase === 'week' && g.own ? edit(g, n => { n.money += ownCost(g, g.own.part); n.own = null; }) : g; }
export function setFlavor(g, flavor) { return g.phase === 'week' && FLAVORS[flavor] && g.car.flavor !== flavor ? edit(g, n => { n.car.flavor = flavor; }) : g; }
export function setPaint(g, paint) { return edit(g, n => { n.car.paint = paint; }); }
function settleOwn(n, pops) {
  const { part } = n.own, slot = PARTS[part].slot, old = n.car.slots[slot]; n.own = null;
  // 部品を替えても、それまでの手間の6割は生きる
  const pts = old ? old.part === part ? old.pts : Object.fromEntries(SIDES.map(s => [s, Math.round(old.pts[s] * .6)])) : zero(), before = ownStats(n);
  n.car.slots[slot] = { part, pts: addPops(pts, pops) };
  const found = discover(n, n.car.body, part, n.car.flavor);
  n.tech += found.pairs.length;
  n.news.push({ k: 'own', part, before, after: ownStats(n), found: found.pairs });
  if (found.work) n.news.push({ k: 'work', id: found.work });
}
export const ownWeights = (g, part) => Object.fromEntries(SIDES.map(s => [s, PARTS[part].w[s] * .5]));

// ---- 部品の研究 ----
export const techCost = (g, part) => g.partLv[part] ? 6 + 5 * g.partLv[part] : PARTS[part].tech;
export function levelPart(g, part) {
  if (g.phase !== 'week' || !PARTS[part] || (g.partLv[part] ?? 0) >= MAX_LV || g.tech < techCost(g, part)) return g;
  return edit(g, n => { n.tech -= techCost(g, part); n.partLv[part] = (n.partLv[part] ?? 0) + 1; });
}

// ---- 1週すすめる ----
export function endWeek(g) {
  if (g.phase !== 'week') return g;
  return edit(g, (n, rng) => {
    const who = ids => ids.map(id => n.staff.find(m => m.id === id)), show = { k: 'toil', job: [], own: [], train: n.train.map(t => t.id), jobStaff: n.job?.staff ?? [], ownStaff: n.own?.staff ?? [], jobBody: n.job?.body ?? null, jobPaint: n.job?.paint ?? null, small: !!n.job?.small };
    n.news.push(show);
    if (n.job) {
      const j = n.job, w = j.small ? {} : jobWeights({ ...j, lv: n.partLv[j.part] }); show.job = toil(rng, who(j.staff), w); if (!j.small) j.val = addPops(j.val, show.job);
      j.staff.forEach(id => learn(n, n.staff.find(m => m.id === id), j.small ? 6 : 10, rng));
      if (--j.left <= 0) settleJob(n);
    }
    if (n.own) { const ids = n.own.staff; show.own = toil(rng, who(ids), ownWeights(n, n.own.part)); settleOwn(n, show.own); ids.forEach(id => learn(n, n.staff.find(m => m.id === id), 10, rng)); }
    for (const t of n.train) { const m = n.staff.find(x => x.id === t.id), up = Math.round((3 + rng.next() * 2) * STAFF[t.id].grow); m.stats[t.side] += up; n.news.push({ k: 'train', id: t.id, side: t.side, up }); learn(n, m, 8, rng); }
    n.train = []; n.week++;
    n.offers.forEach(o => o.stay--); n.offers = makeOffers(n, rng);
    if (n.week % 4 === 0) {
      const cost = RENT + crew(n).reduce((s, m) => s + payOf(m), 0), lack = Math.max(0, cost - n.money);
      n.money = Math.max(0, n.money - cost); if (lack) n.fame = Math.max(0, n.fame - 2);
      n.news.push({ k: 'month', cost, lack });
    }
    const known = n.met; for (const id of visitors(n)) if (!known.includes(id) && crew(n).length < MAX_STAFF) { n.met.push(id); n.news.push({ k: 'visitor', id }); }
    if (n.week === 17) { n.staff.push(person('tetsu', { until: 18 })); n.news.push({ k: 'legend', id: 'tetsu' }); }
    const gone = n.staff.filter(m => m.until && n.week >= m.until && !busy(n).has(m.id)); for (const m of gone) { n.staff = n.staff.filter(x => x !== m); n.news.push({ k: 'bye', id: m.id }); }
    if (n.week % RACE_EVERY === 0) n.phase = 'race';
  });
}
export const ack = g => g.news.length ? edit(g, n => { n.news.shift(); }) : g;

// ---- レース ----
const raceNo = g => g.week / RACE_EVERY - 1;
export const nextCourse = g => g.phase === 'race' ? raceNo(g) : raceIndex(g);
export function enterRace(g) { return g.phase === 'race' && !g.race ? edit(g, (n, rng) => { n.race = startRace(rng, raceNo(n), ownStats(n), n.driver); }) : g; }
export function orderRace(g, kind) { return g.race && !g.race.done ? edit(g, (n, rng) => { n.race = order(rng, n.race, kind); }) : g; }
export function leaveRace(g) {
  if (!g.race?.done) return g;
  return edit(g, (n, rng) => {
    const list = order8(n.race), place = placeOf(n.race), prize = PRIZE[place - 1] + Math.round(n.race.cars.find(c => c.id === 'me').stats.taste / 8), fame = [12, 8, 6, 4, 3, 2, 1, 1][place - 1];
    list.forEach((c, i) => { n.points[c.id] += POINTS[i]; });
    n.results.push({ index: n.race.index, place }); n.money += prize; n.fame += fame; n.tech += 4;
    const up = { guts: rng.int(2, 5), skill: rng.int(2, 5), care: rng.int(2, 5) }; n.driver.lv++; for (const k in up) n.driver[k] += up[k];
    n.news.push({ k: 'raced', place, prize, fame, up, why: reason(n.race), index: n.race.index });
    n.race = null; n.phase = n.week >= WEEKS ? 'end' : 'week';
  });
}
export const standings = g => Object.entries(g.points).sort((a, b) => b[1] - a[1] || (a[0] === 'me' ? -1 : b[0] === 'me' ? 1 : 0)).map(([id, pt]) => ({ id, pt }));
export const finalPlace = g => standings(g).findIndex(x => x.id === 'me') + 1;
export const again = (g, seed) => newGame(seed, { zukan: g.zukan, works: g.works, loop: g.loop + 1 });
export const courseOf = i => COURSES[i];
export { WORKS, partRate };
