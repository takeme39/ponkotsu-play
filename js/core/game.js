// 週の進行。状態は書き換えず、写しを作って返す。画面にも時計にも触れない。
import { makeRng } from './rng.js';
import { PAINTS, BODIES, PARTS, FLAVORS, SLOTS, SIDES, WORKS, compat, fit, workOf, upTo } from '../data/parts.js';
import { STAFF, DRIVER, DRIVERS, CLIENTS, WISH, SMALL, BIGS, POINTS, PRIZE, COURSES, CUPS } from '../data/people.js';
import { toil, addPops, jobWeights, jobScore, gradeOf, carStats, partRate, zero } from './work.js';
import { startRace, order, order8, placeOf, reason } from './race.js';

export const WEEKS = 24, RACE_EVERY = 8, MAX_LV = 5, SPEC_LV = 5;
// 大会ごとに WEEKS 週。from は、いまの大会が始まった週
export const cupOf = g => CUPS[g.cup], since = g => g.week - g.from, maxStaff = g => cupOf(g).crew;
export const raceIndex = g => g.cup * 3 + Math.min(2, Math.floor(since(g) / RACE_EVERY));
export const weeksToRace = g => RACE_EVERY - since(g) % RACE_EVERY;
export const dateOf = g => { const w = ['race', 'cup', 'end'].includes(g.phase) ? g.week - 1 : g.week; return { year: 1 + Math.floor(w / 48), month: (3 + Math.floor(w / 4)) % 12 + 1, week: w % 4 + 1, season: Math.floor(w % 48 / 8) }; };
export const partKey = (body, part) => `b:${body}:${part}`, fitKey = (part, flavor) => `f:${part}:${flavor}`;
export const flavorsOf = g => upTo(FLAVORS, g.cup);
export const allPairs = g => { const p = upTo(PARTS, g.top).length; return p * (upTo(BODIES, g.top).length + upTo(FLAVORS, g.top).length); };

const person = (id, extra) => ({ id, lv: 1, exp: 0, stats: { ...STAFF[id].stats }, ...extra });
// 乱数の続きを状態に戻しながら、写しの上で変更する
function edit(g, change) { const n = structuredClone(g), rng = makeRng(n.rng); const r = change(n, rng); n.rng = rng.state(); return r === false ? g : n; }

const noPoints = cup => Object.fromEntries([...CUPS[cup].rivals.map(r => [r.id, 0]), ['me', 0]]);
export function newGame(seed, { zukan = {}, works = [], loop = 1, top = 0 } = {}) {
  const g = {
    rng: seed >>> 0, week: 0, phase: 'hire', loop, cup: 0, top, from: 0, season: 1, trophies: 0, clear: false, money: 120, fame: 0, tech: 0,
    staff: [person('haru')], met: [], driver: { ...DRIVER, lv: 1 }, drivers: {}, garage: ['yamaneko'], away: {}, big: { done: 0, wait: 0 },
    car: { body: 'yamaneko', paint: 'red', flavor: 'hill', base: { ...BODIES.yamaneko.base }, slots: { engine: null, leg: null, frame: null } },
    partLv: Object.fromEntries(Object.entries(PARTS).filter(([, p]) => !p.tech).map(([id]) => [id, 1])),
    zukan: { ...zukan }, hints: {}, works: [...works], offers: [], job: null, own: null, train: [], recent: [],
    points: noPoints(0), results: [], race: null, news: [], count: { jobs: 0, great: 0 },
  };
  return edit(g, (n, rng) => { n.offers = makeOffers(n, rng); });
}

// ---- 依頼 ----
export const tierOf = g => g.cup && g.fame >= 150 ? 6 : g.cup && g.fame >= 90 ? 5 : g.fame >= 62 ? 4 : g.fame >= 36 ? 3 : g.fame >= 14 ? 2 : 1;
const NEED = [0, 52, 105, 185, 300, 460, 680], PAY = [0, 42, 50, 60, 72, 92, 116]; // 1週あたり
function makeOffer(g, rng, not = []) {
  const top = tierOf(g), tier = top > 1 && rng.chance(.35) ? top - 1 : top, weeks = rng.chance(.35) ? 2 : 1;
  const body = rng.pick(upTo(BODIES, g.cup).filter(b => !BODIES[b].rare && !not.includes(b))), want = rng.pick(SIDES);
  const need = Math.round(NEED[tier] * weeks * (.85 + rng.next() * .3)), pay = Math.round(PAY[tier] * (weeks === 2 ? 1.8 : 1) * (.9 + rng.next() * .2));
  const offer = { id: rng.int(1, 1e9), body, want, weeks, need, pay, tier, who: rng.pick(CLIENTS), wish: rng.pick(WISH[want]), paint: rng.pick(Object.keys(PAINTS).filter(p => p !== g.car.paint)), hint: null, stay: 2 };
  // 手がかり: まだ試していない組のうち、とても合う物かまるで合わない物を1つ教える
  if (rng.chance(.6)) {
    const pool = Object.keys(g.partLv).map(p => ['b', p, compat(body, p)]).concat(Object.keys(g.partLv).filter(p => PARTS[p].w[want] > 1).flatMap(p => flavorsOf(g).map(f => ['f', p, fit(p, f), f])))
      .filter(([k, p, c, f]) => (c.level === 3 || c.level === 0) && !g.zukan[k === 'b' ? partKey(body, p) : fitKey(p, f)]);
    if (pool.length) { const [k, part, , flavor] = rng.pick(pool); offer.hint = k === 'b' ? { key: partKey(body, part), part } : { key: fitKey(part, flavor), part, flavor }; }
  }
  return offer;
}
const smallOffer = rng => ({ id: rng.int(1, 1e9), small: true, name: rng.pick(SMALL), weeks: 1, pay: rng.int(16, 22), who: rng.pick(CLIENTS), stay: 1 });
function makeOffers(g, rng) {
  const big = nextBig(g), keep = g.offers.filter(o => !o.small && !o.big && o.stay > 0).slice(0, 1), list = [...keep];
  while (list.length < 2) list.push(makeOffer(g, rng, list.map(o => o.body)));
  for (const o of list) if (o.hint) g.hints[o.hint.key] = true;
  return [...big ? [big] : [], ...list, smallOffer(rng)];
}
// 特別な依頼。受けるまで残り、しくじっても2週後にまた来る
export const bigOf = g => BIGS[g.big.done];
function nextBig(g) {
  const b = bigOf(g); if (!g.cup || !b || g.job?.big || g.week < g.big.wait) return null;
  return { id: -1 - g.big.done, big: b.id, body: b.body, want: b.want, weeks: 2, need: b.need, pay: b.pay, tier: 4, who: b.who, wish: b.wish, paint: b.paint, hint: null, stay: 99 };
}

// ---- 人 ----
export const busy = g => new Set([...(g.job?.staff ?? []), ...(g.own?.staff ?? []), ...g.train.map(t => t.id)]);
export const idle = g => { const b = busy(g); return g.staff.filter(m => !b.has(m.id)); };
const free = (g, ids) => ids.length > 0 && new Set(ids).size === ids.length && ids.every(id => idle(g).some(m => m.id === id));
export const payOf = m => STAFF[m.id].pay + 3 * (m.lv - 1);
export const crew = g => g.staff.filter(m => !STAFF[m.id].legend);
// 最初に選ぶ3人と、評判を聞いて来る人
export const visitors = g => Object.keys(STAFF).filter(id => !STAFF[id].legend && !g.staff.some(m => m.id === id) && (g.away[id] || id !== 'haru' && (STAFF[id].cup ?? 0) <= g.cup && (g.phase === 'hire' ? STAFF[id].fame === undefined : g.fame >= (STAFF[id].fame ?? 8))));
export const feeOf = (g, id) => g.phase === 'hire' ? 0 : g.away[id] ? 30 : STAFF[id].fee || 40;
export function hire(g, id) {
  if (!visitors(g).includes(id) || g.money < feeOf(g, id) || crew(g).length >= maxStaff(g)) return g;
  return edit(g, n => { n.money -= feeOf(g, id); n.staff.push(n.away[id] ?? person(id)); delete n.away[id]; n.met.push(id); if (n.phase === 'hire') n.phase = 'week'; });
}
// 送り出す。育った分は覚えていて、また迎えられる
export function sendOff(g, id) {
  if (g.phase !== 'week' || STAFF[id].legend || crew(g).length < 2 || !free(g, [id])) return g;
  return edit(g, n => { n.away[id] = n.staff.find(m => m.id === id); n.staff = n.staff.filter(m => m.id !== id); });
}
// レベル5で、専門を1つ選ぶ。その能力が3割伸びて、ひらめきやすくなる
export const canSpec = m => !STAFF[m.id].legend && m.lv >= SPEC_LV && !m.spec;
export function specialize(g, id, side) {
  const m = g.staff.find(x => x.id === id); if (!m || !canSpec(m) || !SIDES.includes(side)) return g;
  return edit(g, n => { const x = n.staff.find(y => y.id === id); x.spec = side; x.stats[side] = Math.round(x.stats[side] * 1.3); });
}
// ドライバー。契約した人は控えに残り、いつでも交代できる
export const scouts = g => Object.keys(DRIVERS).filter(id => id !== g.driver.id && !g.drivers[id] && (DRIVERS[id].cup ?? 0) <= g.cup);
export function signDriver(g, id) {
  if (g.phase !== 'week' || !scouts(g).includes(id) || g.money < DRIVERS[id].fee) return g; const { name, guts, skill, care, fee } = DRIVERS[id];
  return edit(g, n => { n.money -= fee; n.drivers[n.driver.id] = n.driver; n.driver = { id, name, guts, skill, care, lv: 1 }; });
}
export function swapDriver(g, id) { return g.phase === 'week' && g.drivers[id] ? edit(g, n => { n.drivers[n.driver.id] = n.driver; n.driver = n.drivers[id]; delete n.drivers[id]; }) : g; }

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
    n.news.push({ k: 'level', id: m.id, lv: m.lv, up }); if (m.lv === SPEC_LV && !m.spec) n.news.push({ k: 'spec', id: m.id });
  }
}

// ---- 客の車 ----
export function jobCost(g, part) { return Math.round(PARTS[part].cost * .5); }
export function startJob(g, { offer, staff, part, flavor }) {
  const o = g.offers.find(x => x.id === offer);
  if (g.phase !== 'week' || g.job || !o || !free(g, staff)) return g;
  if (!o.small && (!g.partLv[part] || !flavorsOf(g).includes(flavor) || g.money < jobCost(g, part))) return g;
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
function settleJob(n, rng) {
  const j = n.job; n.job = null; n.count.jobs++;
  if (j.small) { n.money += j.pay; n.fame += 1; n.news.push({ k: 'small', name: j.name, pay: j.pay }); return; }
  const ratio = jobScore(j.val, j.want) / j.need, grade = gradeOf(ratio), combo = `${j.body}|${j.part}|${j.flavor}`;
  // 同じ組み合わせを続けると、客が驚かなくなる
  const stale = n.recent.includes(combo); n.recent = [combo, ...n.recent].slice(0, 5);
  const found = discover(n, j.body, j.part, j.flavor), pay = Math.round(j.pay * grade.pay), fame = stale ? Math.floor(grade.fame / 2) : grade.fame, tech = grade.tech + found.pairs.length + (found.work ? 5 : 0);
  n.money += pay; n.fame += fame; n.tech += tech; if (grade.id === 'great') n.count.great++;
  n.news.push({ k: 'job', body: j.body, paint: j.paint, part: j.part, flavor: j.flavor, want: j.want, who: j.who, val: j.val, ratio, grade: grade.id, pay, fame, tech, stale, found: found.pairs });
  if (found.work) n.news.push({ k: 'work', id: found.work });
  if (j.big) settleBig(n, rng, ratio >= 1);
}
function settleBig(n, rng, ok) {
  const b = bigOf(n); if (!ok) { n.big.wait = n.week + 2; n.news.push({ k: 'gift', id: b.id, ok }); return; }
  n.big.done++; n.big.wait = Math.max(n.week + 3, n.from + (bigOf(n)?.at ?? 0)); n.news.push({ k: 'gift', id: b.id, ok });
  if (b.id === 'ryokan') for (const m of n.staff) learn(n, m, 40, rng);
  if (b.id === 'eiga') { n.fame += 30; n.tech += 20; }
  if (b.id === 'maboroshi') { n.garage.push('ginyanma'); n.staff.push(person('tetsu', { until: n.week + 3, stats: Object.fromEntries(SIDES.map(s => [s, Math.round(STAFF.tetsu.stats[s] * 2.4)])) })); n.news.push({ k: 'legend', id: 'tetsu', back: true }); }
}
function discover(n, body, part, flavor) {
  const pairs = [partKey(body, part), fitKey(part, flavor)].filter(k => !n.zukan[k]);
  for (const k of pairs) n.zukan[k] = true;
  const w = workOf(body, part, flavor), work = w && !n.works.includes(w.id) ? w.id : null; if (work) n.works.push(work);
  return { pairs, work };
}

// ---- 自分の車 ----
export const ownStats = g => carStats(g.car, g.partLv);
// 味付けを替えたとき、次のコースでどれだけ強いか。力に、コースで効く割合を掛けて足す
export function courseScore(g, flavor = g.car.flavor) { const w = courseOf(nextCourse(g)).w, s = ownStats({ ...g, car: { ...g.car, flavor } }); return Math.round(s.speed * w.speed + s.turn * w.turn + s.tough * w.tough); }
export const ownCost = (g, part) => g.car.slots[PARTS[part].slot]?.part === part ? 10 : PARTS[part].cost;
export function startOwn(g, { part, staff }) {
  if (g.phase !== 'week' || g.own || !g.partLv[part] || !free(g, staff) || g.money < ownCost(g, part)) return g;
  return edit(g, n => { n.money -= ownCost(g, part); n.own = { part, staff: [...staff] }; });
}
export function cancelOwn(g) { return g.phase === 'week' && g.own ? edit(g, n => { n.money += ownCost(g, g.own.part); n.own = null; }) : g; }
// 乗り換え。付けた部品はそのまま移る。一度買った車は車庫に残り、いつでも戻せる
export const CAR_COST = 100;
export const carShop = g => g.cup ? upTo(BODIES, g.cup).filter(b => !BODIES[b].rare && !g.garage.includes(b)) : [];
export function buyCar(g, body) { return g.phase === 'week' && carShop(g).includes(body) && g.money >= CAR_COST ? edit(g, n => { n.money -= CAR_COST; n.garage.push(body); ride(n, body); }) : g; }
export function swapCar(g, body) { return g.phase === 'week' && g.garage.includes(body) && g.car.body !== body ? edit(g, n => ride(n, body)) : g; }
function ride(n, body) { n.car.body = body; n.car.base = { ...BODIES[body].base }; }
export function setFlavor(g, flavor) { return g.phase === 'week' && flavorsOf(g).includes(flavor) && g.car.flavor !== flavor ? edit(g, n => { n.car.flavor = flavor; }) : g; }
export function setPaint(g, paint) { return edit(g, n => { n.car.paint = paint; }); }
const OVER = 60;
function settleOwn(n, pops) {
  const { part, staff } = n.own, slot = PARTS[part].slot, old = n.car.slots[slot], master = n.cup > 0 && staff.some(id => STAFF[id].legend), over = master || old?.part === part && old.over ? OVER : 0; n.own = null;
  // 部品を替えても、それまでの手間の6割は生きる
  const pts = old ? old.part === part ? old.pts : Object.fromEntries(SIDES.map(s => [s, Math.round(old.pts[s] * .6)])) : zero(), before = ownStats(n);
  n.car.slots[slot] = { part, pts: addPops(pts, pops), ...over && { over } };
  const found = discover(n, n.car.body, part, n.car.flavor);
  n.tech += found.pairs.length;
  n.news.push({ k: 'own', part, before, after: ownStats(n), found: found.pairs, master });
  if (found.work) n.news.push({ k: 'work', id: found.work });
}
export const ownWeights = (g, part) => Object.fromEntries(SIDES.map(s => [s, PARTS[part].w[s] * .5]));

// ---- 部品の研究 ----
export const techCost = (g, part) => g.partLv[part] ? 6 + 5 * g.partLv[part] : PARTS[part].tech;
export function levelPart(g, part) {
  if (g.phase !== 'week' || !PARTS[part] || (PARTS[part].cup ?? 0) > g.cup || (g.partLv[part] ?? 0) >= MAX_LV || g.tech < techCost(g, part)) return g;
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
      if (--j.left <= 0) settleJob(n, rng);
    }
    if (n.own) { const ids = n.own.staff; show.own = toil(rng, who(ids), ownWeights(n, n.own.part)); settleOwn(n, show.own); ids.forEach(id => learn(n, n.staff.find(m => m.id === id), 10, rng)); }
    for (const t of n.train) { const m = n.staff.find(x => x.id === t.id), up = Math.round((3 + rng.next() * 2) * STAFF[t.id].grow); m.stats[t.side] += up; n.news.push({ k: 'train', id: t.id, side: t.side, up }); learn(n, m, 8, rng); }
    n.train = []; n.week++;
    n.offers.forEach(o => o.stay--); n.offers = makeOffers(n, rng);
    if (n.week % 4 === 0) {
      const cost = cupOf(n).rent + crew(n).reduce((s, m) => s + payOf(m), 0), lack = Math.max(0, cost - n.money);
      n.money = Math.max(0, n.money - cost); if (lack) n.fame = Math.max(0, n.fame - 2);
      n.news.push({ k: 'month', cost, lack });
    }
    const known = n.met; for (const id of visitors(n)) if (!known.includes(id) && (n.cup || crew(n).length < maxStaff(n))) { n.met.push(id); n.news.push({ k: 'visitor', id }); }
    if (n.cup === 0 && since(n) === 17 && !n.met.includes('tetsu')) { n.met.push('tetsu'); n.staff.push(person('tetsu', { until: 18 })); n.news.push({ k: 'legend', id: 'tetsu' }); }
    const gone = n.staff.filter(m => m.until && n.week >= m.until && !busy(n).has(m.id)); for (const m of gone) { n.staff = n.staff.filter(x => x !== m); n.news.push({ k: 'bye', id: m.id }); }
    if (since(n) % RACE_EVERY === 0) n.phase = 'race';
  });
}
export const ack = g => g.news.length ? edit(g, n => { n.news.shift(); }) : g;

// ---- レース ----
const raceNo = g => g.cup * 3 + since(g) / RACE_EVERY - 1;
export const nextCourse = g => g.phase === 'race' ? raceNo(g) : raceIndex(g);
export function enterRace(g) { return g.phase === 'race' && !g.race ? edit(g, (n, rng) => { n.race = startRace(rng, raceNo(n), ownStats(n), n.driver); }) : g; }
export function orderRace(g, kind) { return g.race && !g.race.done ? edit(g, (n, rng) => { n.race = order(rng, n.race, kind); }) : g; }
export function leaveRace(g) {
  if (!g.race?.done) return g;
  return edit(g, (n, rng) => {
    const list = order8(n.race), place = placeOf(n.race), prize = Math.round(PRIZE[place - 1] * cupOf(n).prize) + Math.round(n.race.cars.find(c => c.id === 'me').stats.taste / 8), fame = Math.round([12, 8, 6, 4, 3, 2, 1, 1][place - 1] * cupOf(n).fame);
    list.forEach((c, i) => { n.points[c.id] += POINTS[i]; });
    n.results.push({ index: n.race.index, place }); n.money += prize; n.fame += fame; n.tech += 4;
    const up = { guts: rng.int(2, 5), skill: rng.int(2, 5), care: rng.int(2, 5) }; n.driver.lv++; for (const k in up) n.driver[k] += up[k];
    if (place <= 3) n.trophies++; n.news.push({ k: 'raced', who: n.driver.name, place, prize, fame, up, why: reason(n.race), index: n.race.index });
    n.race = null; n.phase = since(n) >= WEEKS ? 'cup' : 'week';
  });
}
export const standings = g => Object.entries(g.points).sort((a, b) => b[1] - a[1] || (a[0] === 'me' ? -1 : b[0] === 'me' ? 1 : 0)).map(([id, pt]) => ({ id, pt }));
export const finalPlace = g => standings(g).findIndex(x => x.id === 'me') + 1;
// 大会の終わり。3位以内なら次の大会へ、届かなければ同じ大会をもう一度。お金も人も減らない
export const passed = g => finalPlace(g) <= 3;
export function nextSeason(g) {
  if (g.phase !== 'cup' && g.phase !== 'end') return g;
  return edit(g, (n, rng) => {
    const up = g.phase === 'cup' && passed(g); if (up && !CUPS[g.cup + 1]) { n.phase = 'end'; n.clear = true; return; }
    if (up) { n.cup++; n.season = 1; n.big.wait = n.week + BIGS[0].at; } else n.season++;
    n.top = Math.max(n.top, n.cup); n.from = n.week; n.results = []; n.points = noPoints(n.cup); n.phase = 'week';
  });
}
export const again = (g, seed) => newGame(seed, { zukan: g.zukan, works: g.works, loop: g.loop + 1, top: g.top });
export const courseOf = i => COURSES[i];
export { WORKS, partRate };
