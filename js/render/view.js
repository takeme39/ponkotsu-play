// 工房とレースの絵。1ドットが端末の画素ちょうど何個かになる大きさで描く。
import { carImage, personImage, number } from './pixels.js';
import { ALL_RIVALS as RIVALS } from '../data/people.js';
export const SIDE_COLOR = { speed: '#f06048', turn: '#58a8f0', tough: '#68c060', taste: '#f8c840' };
export function computeLayout(w, h, dpr) { const scale = Math.max(1, Math.floor(w * dpr / 160)); return { scale, lw: Math.ceil(w * dpr / scale), lh: Math.ceil(h * dpr / scale) }; }
const SEASON = [['#f8c8d0', '#e890a8'], ['#a8dcf0', '#58a868'], ['#98b8d0', '#4c8c74'], ['#f0c898', '#c87840'], ['#b8c8dc', '#e8f0f4'], ['#d8d8e8', '#a8b888']]; // 春 / 初夏 / 夏 / 秋 / 冬 / 冬の終わり
const ease = t => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t;

export function createView(canvas, frame) {
  const g = canvas.getContext('2d'); let L = { lw: 180, lh: 140 }, scene = null, last = 0, raf = 0;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const put = (img, x, y, flip) => { x = Math.round(x); y = Math.round(y); if (!flip) return g.drawImage(img, x, y); g.save(); g.translate(x + img.width, y); g.scale(-1, 1); g.drawImage(img, 0, 0); g.restore(); };
  function resize() { const dpr = devicePixelRatio || 1; L = computeLayout(frame.clientWidth, frame.clientHeight, dpr); if (canvas.width !== L.lw || canvas.height !== L.lh) { canvas.width = L.lw; canvas.height = L.lh; } canvas.style.width = L.lw * L.scale / dpr + 'px'; canvas.style.height = L.lh * L.scale / dpr + 'px'; }

  // ---- 工房。横から見た断面。下が作業場、上が事務所 ----
  function spots() { const floor = L.lh - 9, up = Math.max(36, floor - Math.max(62, Math.min(84, Math.round(L.lh * .5)))); return { floor, up, own: Math.round(L.lw * .27), job: Math.round(L.lw * .75) }; }
  const STAND = { own: [-32, 17, 31, -8], job: [-32, 17, -46, -8] };
  function people(s, t) { // 誰がどこに立つか
    const P = spots(), out = []; const crowd = (ids, side) => ids.forEach((id, i) => out.push({ id, x: P[side] + STAND[side][i % 4], y: P.floor - 18, work: true, flip: [0, 1, side === 'own' ? 1 : 0, 0][i % 4] === 1, front: i === 3 }));
    crowd(s.ownStaff, 'own'); crowd(s.jobStaff, 'job'); const rest = s.staff.filter(id => !s.ownStaff.includes(id) && !s.jobStaff.includes(id));
    rest.forEach((id, i) => out.push({ id, x: Math.round(42 + i * Math.min(26, (L.lw - 84) / Math.max(1, rest.length - 1))), y: P.up - 18, work: s.train?.includes(id) })); return out;
  }
  function drawShop(s, t) {
    const { floor, up, own, job } = spots(), sky = SEASON[s.season ?? 0];
    const roof = Math.max(3, up - 58), y0 = roof + 7; box(0, 0, L.lw, L.lh, sky[0]);
    if (roof > 24) { for (let i = 0; i < 3; i++) { const x = (i * 71 + t / 260 + 30) % (L.lw + 40) - 30, y = 10 + i * 13 % Math.max(12, roof - 30); box(x, y, 24, 4, '#fff8f0'); box(x + 5, y - 3, 13, 3, '#fff8f0'); } for (let x = -4, i = 0; x < L.lw; x += 27, i++) { const h = 12 + i * 11 % 19; box(x, roof + 10 - h, 25, h + 90, sky[1]); for (let w = 0; w < 3; w++) box(x + 4 + w * 7, roof + 14 - h, 3, 3, sky[0]); } }
    else box(0, 14, L.lw, 60, sky[1]);
    box(6, roof + 3, L.lw - 12, L.lh, '#5c4038'); box(3, roof, L.lw - 6, 5, '#a84830'); box(3, roof + 5, L.lw - 6, 1, '#6c2820'); box(12, roof - 9, 7, 9, '#8c4838'); // 屋根と煙突
    box(9, y0, L.lw - 18, up - y0, '#f0dcb0'); box(9, up + 4, L.lw - 18, floor - up - 4, '#dcc090'); // 上と下の部屋
    for (let y = up + 12; y < floor; y += 9) box(9, y, L.lw - 18, 1, '#cca878');
    box(6, up, L.lw - 12, 4, '#8c6448'); box(6, up + 3, L.lw - 12, 1, '#5c4038'); box(0, floor, L.lw, 9, '#988878'); box(0, floor, L.lw, 1, '#605448');
    // 事務所: 机、棚、窓、とろふぃ
    box(14, up - 11, 22, 2, '#8c5c3c'); box(16, up - 9, 2, 9, '#6c4430'); box(32, up - 9, 2, 9, '#6c4430'); box(20, up - 18, 9, 7, '#48505c'); box(21, up - 17, 7, 4, '#88d0b8');
    if (up > 34) { box(L.lw - 44, up - 26, 18, 13, '#fff8e8'); box(L.lw - 43, up - 25, 16, 11, sky[0]); box(L.lw - 36, up - 25, 1, 11, '#fff8e8'); }
    if (up > 48) { const m = Math.round(L.lw / 2), y = up - 46; box(m - 26, y, 52, 13, '#a84830'); box(m - 25, y + 1, 50, 11, '#c85c40'); for (const [dx, w] of [[-20, 6], [-11, 8], [0, 5], [8, 7], [17, 4]]) { box(m + dx, y + 4, w, 1, '#fff0c8'); box(m + dx, y + 8, w, 1, '#fff0c8'); box(m + dx + w / 2, y + 4, 1, 5, '#fff0c8'); } box(m - 24, y0, 1, y - y0, '#6c4430'); box(m + 23, y0, 1, y - y0, '#6c4430'); }
    if (up > 40) { box(15, up - 32, 12, 9, '#fff8e8'); box(17, up - 30, 8, 1, '#b0a890'); box(17, up - 28, 6, 1, '#b0a890'); box(17, up - 26, 8, 1, '#d8402c'); }
    box(L.lw - 24, up - 14, 13, 2, '#8c5c3c'); box(L.lw - 24, up - 2, 13, 2, '#8c5c3c'); box(L.lw - 24, up - 14, 1, 14, '#6c4430'); box(L.lw - 12, up - 14, 1, 14, '#6c4430');
    for (let i = 0; i < Math.min(6, s.cups ?? 0); i++) { const x = L.lw - 22 + i % 3 * 4, y = up - 19 + Math.floor(i / 3) * 12; box(x, y, 3, 3, '#f8c840'); box(x + 1, y + 3, 1, 2, '#c08820'); }
    // 作業場: 工具板とはしご、仕切り
    const wall = Math.round(L.lw / 2); box(wall - 14, up + 12, 28, 15, '#b08860'); for (let i = 0; i < 5; i++) { box(wall - 11 + i * 5, up + 14, 1, 8 + i % 2 * 2, '#6c6870'); box(wall - 12 + i * 5, up + 14, 3, 2, '#d8d4c8'); }
    box(wall - 8, floor - 12, 7, 12, '#c04830'); box(wall - 8, floor - 8, 7, 1, '#802820'); box(wall + 1, floor - 9, 8, 9, '#3868a0'); box(wall + 1, floor - 6, 8, 1, '#204870');
    const folks = people(s, t), lift = (cx, car, shake) => {
      box(cx - 21, floor - 2, 42, 2, '#706860'); if (!car) return; box(cx - 14, floor - 11, 3, 9, '#887c70'); box(cx + 11, floor - 11, 3, 9, '#887c70'); box(cx - 18, floor - 12, 36, 2, '#f0b020');
      put(car, cx - car.width / 2 + shake, floor - 12 - car.height);
    };
    for (const p of folks.filter(p => p.front)) person(p, s, t);
    const jolt = side => s.jolt?.[side] > 0 ? (Math.floor(t / 40) % 2 ? 1 : -1) : 0;
    lift(own, carImage(s.car.body, s.car.paint), jolt('own')); lift(job, s.jobBody ? carImage(s.jobBody, s.jobPaint ?? 'white') : null, jolt('job'));
    for (const p of folks.filter(p => !p.front)) person(p, s, t);
    for (const p of s.pops ?? []) {
      const k = Math.min(1, (t - p.t0) / 620); if (t < p.t0 || k >= 1) continue; const e = ease(k), x = mix(p.x, p.tx, k * k), y = mix(p.y, p.ty, k) - Math.sin(k * Math.PI) * (p.crit ? 34 : 20);
      number(g, p.n, x, Math.max(3, y), SIDE_COLOR[p.side], p.crit ? p.big ? 3 : 2 : 1); if (p.crit) for (let i = 0; i < 6; i++) { const a = i * 1.05 + k * 3; box(x + Math.cos(a) * (8 + e * 10), y + 5 + Math.sin(a) * (6 + e * 8), 1, 1, '#fff8c0'); }
    }
    if (s.season === 3 || s.season === 4) for (let i = 0; i < 14; i++) { const y = (t / (s.season === 4 ? 90 : 60) + i * 37) % (roof + 8), x = (i * 53 + Math.sin(t / 700 + i) * 6 + t / 200) % L.lw; if (y < roof - 1) box(x, y, s.season === 4 ? 1 : 2, 1, s.season === 4 ? '#ffffff' : i % 2 ? '#d85830' : '#e8a030'); }
    if (s.season === 4) { box(3, roof - 1, L.lw - 6, 2, '#ffffff'); for (let x = 8; x < L.lw - 8; x += 19) box(x, roof + 1, 7, 1, '#ffffff'); }
    if (s.flash > t) { g.globalAlpha = Math.min(.7, (s.flash - t) / 260); box(0, 0, L.lw, L.lh, '#fffbe0'); g.globalAlpha = 1; }
  }
  function person(p, s, t) {
    const busy = p.work && s.busy, hop = s.hop?.[p.id] > t ? Math.abs(Math.sin((s.hop[p.id] - t) / 45)) * 4 : 0, still = s.freeze ? 0 : Math.floor((t + p.x * 37) / 640) % 2;
    put(personImage(p.id, busy ? Math.floor((t + p.x * 31) / 190) % 2 : 0), p.x, p.y - hop + (busy ? 0 : still), p.flip);
    if (p.id === 'tetsu') for (let i = 0; i < 4; i++) { const q = (t / 900 + i / 4) % 1; box(p.x + 1 + i * 4 + Math.sin(t / 200 + i) * 1.5, p.y + 14 - q * 20, 1, 2, i % 2 ? '#f8c840' : '#fff8c0'); }
  }

  // ---- レース ----
  const THEME = { river: ['#a8dcf0', '#78b858', '#589848'], shrine: ['#c8e4d0', '#4c8c54', '#34683c'], harbor: ['#88c8e8', '#4890c0', '#3070a0'], maple: ['#f8dcb0', '#c86030', '#8c4830'], birch: ['#b8d8ec', '#88b068', '#6888a8'], circuit: ['#90c0f0', '#58a050', '#50586c'] };
  function drawRace(s, t) {
    const [sky, land, dark] = THEME[s.course], top = Math.round(L.lh * .36), run = s.run; box(0, 0, L.lw, L.lh, sky);
    const wrap = (gap, speed) => { const o = run * speed % gap; const l = []; for (let x = -o; x < L.lw + gap; x += gap) l.push(x); return l; };
    if (s.course === 'river') { box(0, top - 15, L.lw, 8, '#58a0d8'); for (const x of wrap(30, .2)) box(x, top - 12, 12, 1, '#c8ecf8'); for (const x of wrap(64, .12)) { box(x, top - 26, 34, 3, '#a89888'); box(x + 4, top - 23, 3, 9, '#887868'); box(x + 26, top - 23, 3, 9, '#887868'); } box(0, top - 7, L.lw, 7, land); }
    if (s.course === 'shrine') { for (const x of wrap(26, .25)) { box(x, top - 26 - x * 0, 20, 26, dark); box(x + 3, top - 31, 14, 6, land); } for (const x of wrap(118, .4)) { box(x, top - 25, 30, 3, '#d84830'); box(x + 3, top - 19, 24, 2, '#d84830'); box(x + 5, top - 22, 3, 22, '#c03820'); box(x + 22, top - 22, 3, 22, '#c03820'); } box(0, top - 3, L.lw, 3, land); }
    if (s.course === 'harbor') { box(0, top - 14, L.lw, 14, land); for (const x of wrap(24, .3)) box(x, top - 9, 9, 1, '#b8e4f4'); for (const x of wrap(96, .15)) { box(x, top - 34, 3, 24, '#d86838'); box(x - 4, top - 34, 30, 2, '#d86838'); box(x + 20, top - 32, 1, 10, '#605448'); } for (const x of wrap(52, .5)) { box(x, top - 8, 16, 8, '#c04838'); box(x + 17, top - 8, 14, 8, '#e0a838'); } }
    if (s.course === 'maple') { for (const x of wrap(110, .08)) for (let i = 0; i < 6; i++) box(x + i * 8, top - 14 - i * 4, 96 - i * 16, 5, '#a87058'); for (const x of wrap(22, .3)) { box(x + 8, top - 12, 2, 12, '#5c3828'); box(x + 2, top - 22, 14, 9, x * 7 % 2 > 1 ? '#e08030' : land); box(x + 5, top - 26, 8, 4, '#f0a838'); } box(0, top - 3, L.lw, 3, dark); }
    if (s.course === 'birch') { for (const x of wrap(120, .06)) { for (let i = 0; i < 7; i++) box(x + i * 7, top - 13 - i * 4, 100 - i * 14, 4, i > 4 ? '#ffffff' : dark); } box(0, top - 10, L.lw, 10, land); for (const x of wrap(34, .35)) { box(x + 4, top - 27, 3, 27, '#f8f8f0'); box(x + 4, top - 20, 2, 1, '#484048'); box(x + 5, top - 12, 2, 1, '#484048'); box(x, top - 32, 11, 9, '#a8c858'); } }
    if (s.course === 'circuit') { for (const x of wrap(150, .3)) { box(x, top - 30, 92, 3, '#d8402c'); box(x + 2, top - 27, 88, 20, dark); for (let i = 0; i < 40; i++) box(x + 5 + i % 14 * 6, top - 25 + Math.floor(i / 14) * 6 + (Math.floor(t / 260 + i * 3) % 3 ? 0 : 1), 3, 3, ['#f0c090', '#f8e060', '#f0ece0', '#f08038'][i % 4]); box(x + 110, top - 34, 2, 34, '#d8d4c8'); box(x + 112, top - 34, 14, 4, '#f0ece0'); for (let i = 0; i < 4; i++) box(x + 112 + i * 4, top - 34 + i % 2 * 2, 2, 2, '#241c28'); } box(0, top - 7, L.lw, 7, land); }
    box(0, top, L.lw, L.lh - top, '#706c78'); box(0, top, L.lw, 2, '#f0ece0'); for (const x of wrap(16, 1)) { box(x, top, 8, 2, '#d8402c'); box(x, L.lh - 3, 8, 3, '#d8402c'); box(x + 8, L.lh - 3, 8, 3, '#f0ece0'); }
    for (const x of wrap(40, 1)) for (const f of [.36, .68]) box(x, mix(top, L.lh, f), 14, 1, '#a8a4b0');
    const k = s.k ?? 1, room = L.lh - top - 22, lanes = s.cars.map((c, i) => ({ c, y: top + 1 + room * ((i * 3 % 8) / 7) })), mean = s.cars.reduce((n, c) => n + mix(c.from, c.to, k), 0) / s.cars.length, wide = Math.max(4, ...s.cars.map(c => Math.abs(mix(c.from, c.to, k) - mean)));
    let mark; for (const { c, y } of lanes.sort((a, b) => a.y - b.y)) {
      const r = RIVALS.find(r => r.id === c.id), img = r ? carImage(r.body, r.color) : carImage(s.me.body, s.me.paint), x = L.lw / 2 - img.width / 2 + (mix(c.from, c.to, k) - mean) / wide * (L.lw / 2 - 22), bump = s.moving ? Math.floor((t + y * 50) / 90) % 2 : 0;
      box(x + 3, y + img.height - 1, img.width - 6, 2, '#58545f'); put(img, x, y - bump); if (s.moving) { box(x - 6 - t / 20 % 5, y + 10, 4, 1, '#d8d4c8'); box(x - 9 - t / 14 % 6, y + 13, 5, 1, '#d8d4c8'); }
      if (!r) mark = () => { const m = Math.floor(t / 300) % 2; box(x + img.width / 2 - 3, y - 8 - m, 7, 2, '#241c28'); box(x + img.width / 2 - 2, y - 7 - m, 5, 2, '#f8e060'); box(x + img.width / 2 - 1, y - 5 - m, 3, 1, '#f8e060'); box(x + img.width / 2, y - 4 - m, 1, 1, '#f8e060'); };
      if (c.ace && Math.floor(t / 120) % 3) { box(x + 4, y - 2, 1, 2, '#b088f0'); box(x + 16, y - 3, 1, 2, '#b088f0'); box(x + 26, y - 1, 1, 2, '#b088f0'); }
    }
    mark?.();
  }
  let shown = 0;
  function tick(t) { raf = requestAnimationFrame(tick); if (!scene || document.hidden) return; const dt = Math.min(50, t - last); last = t; if (scene.kind === 'race') { if (scene.moving) scene.run += dt * .16; scene.step?.(t); drawRace(scene, t); } else { scene.step?.(t); if (scene.jolt) for (const k in scene.jolt) scene.jolt[k] -= dt; drawShop(scene, t); } shown++; }
  raf = requestAnimationFrame(tick);
  return {
    resize, set(s) { scene = s; frame.dataset.kind = s.kind; }, get: () => scene, frames: () => shown,
    // 働く場面。点を順に飛ばす。hit(pop) は車に届いたとき。skip() で最後まで飛ばす
    toil(s, news, hit, ms = 5200) {
      return new Promise(done => {
        const P = spots(), folks = people(s), t0 = performance.now() + 250, all = [...news.job.map(p => ({ ...p, to: 'job' })), ...news.own.map(p => ({ ...p, to: 'own' }))];
        // 人ごとの点を混ぜて、ばらけて飛ぶようにする。強い人の点は最後に回す
        const turn = p => p.n > 150 ? 2 : p.crit ? 1 : 0, list = all.map((p, i) => ({ p, i: i * 5 % Math.max(1, all.length) + (all.length % 5 ? 0 : i / 99) })).sort((a, b) => turn(a.p) - turn(b.p) || a.i - b.i).map(x => x.p), gap = Math.min(330, ms / Math.max(1, list.length));
        s.busy = true; s.hop = {}; s.jolt = { own: 0, job: 0 };
        s.pops = list.map((p, i) => { const m = folks.find(f => f.id === p.id) ?? { x: 20, y: 40 }; return { ...p, big: p.n > 150, t0: t0 + i * gap, x: m.x + 8, y: m.y - 4, tx: P[p.to], ty: P.floor - 24, sent: false, hit: false }; });
        let fast = false; const finish = () => { s.step = null; s.busy = false; s.pops = []; s.skip = null; done(); };
        const land = p => { p.hit = true; hit(p, fast); }; s.skip = () => { fast = true; for (const p of s.pops) if (!p.hit) land(p); finish(); };
        s.step = t => { for (const p of s.pops) { if (!p.sent && t >= p.t0) { p.sent = true; s.hop[p.id] = t + 300; } if (!p.hit && t >= p.t0 + 620) { land(p); s.jolt[p.to] = p.crit ? 260 : 90; if (p.crit) s.flash = t + (p.big ? 300 : 120); } } if (t > (s.pops.at(-1)?.t0 ?? t0) + 1100) finish(); };
      });
    },
    // レースの1区間。順位の入れ替わりを見せる
    leg(s, ms = 2600) { return new Promise(done => { const t0 = performance.now(); s.moving = true; s.k = 0; const end = () => { s.k = 1; s.step = null; s.skip = null; s.moving = false; done(); }; s.skip = end; s.step = t => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); s.k = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; if (k >= 1) end(); }; }); },
    skip() { scene?.skip?.(); }, busy: () => !!scene?.skip,
  };
}
