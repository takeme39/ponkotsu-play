// 画面の部品。要素作り、重ねる紙、知らせの札、連打の誤操作よけ。
import { picture, personImage, carImage } from '../render/pixels.js';
import { SIDES, SIDE_NAME, MARK } from '../data/parts.js';
import { score } from './wrap.js';
export const $ = id => document.getElementById(id);
// かっこで始まる短い語は、Safari がかっこの直後で切るので、切れないひとまとまりにする
const whole = t => { if (!/^[「『（]/.test(t) || t.length > 14 || t.length < 2) return t; const s = document.createElement('span'); s.style.whiteSpace = 'nowrap'; s.textContent = t; return s; };
// 文を、言葉の切れ目でだけ折り返せるようにする（CSS の keep-all と組で使う）
function phrase(text) { const out = [], c = [...text]; let now = c[0] ?? ''; for (let i = 1; i < c.length; i++) { if (score(c[i - 1], c[i])) { out.push(whole(now), document.createElement('wbr')); now = ''; } now += c[i]; } return [...out, out.length ? whole(now) : now]; }
export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) k === 'on' ? e.onclick = v : k === 'style' ? e.style.cssText = v : k in e ? e[k] = v : e.setAttribute(k, v);
  e.append(...kids.flat(9).filter(x => x != null && x !== false).flatMap(x => typeof x === 'string' ? phrase(x) : [x])); return e;
}
export const btn = (cls, label, on, disabled = false) => h('button.btn' + (cls ? '.' + cls : ''), { on, disabled }, label);
export const face = (id, k = 2) => picture(personImage(id), k), ride = (body, paint, k = 2) => picture(carImage(body, paint), k);
export const mark = (level, hinted) => level == null ? h(hinted ? 'span.m.mh' : 'span.m.mq', hinted ? '！' : '？') : h('span.m.m' + level, MARK[level]);
export const stats = (s, names = SIDE_NAME, from) => h('div.stats' + (from || names !== SIDE_NAME ? '.wide' : ''), SIDES.filter(k => k in s).map(k => h('span.s-' + k, `${names[k]} ${from ? `${from[k]}→` : ''}${s[k]}`)));

// 連打で、切り替わったばかりのボタンを押さないための間。指が止まるまで受け付けない。
// ただし、ずっとたたき続ける人が進めなくならないよう、長くても LIMIT で解く
const CALM = 320, LIMIT = 700; let last = -1e9, until = 0, from = 0;
export function calm() { const now = performance.now(); if (now - last < CALM) { from = now; until = last + CALM; } }
window.addEventListener('pointerdown', () => { const now = performance.now(); last = now; if (now < until) until = Math.min(now + CALM, from + LIMIT); }, true);
window.addEventListener('click', e => { if (e.isTrusted && performance.now() < until && !e.target.closest('textarea')) { e.stopPropagation(); e.preventDefault(); } }, true);

// 重ねる紙。draw() を呼び直すと、見ていた位置のまま描き直す
export function sheet(app, title, draw, { back = 'もどる' } = {}) {
  return new Promise(done => {
    const s = $('sheet'), fresh = s.hidden || s.dataset.title !== title; s.dataset.title = title;
    const close = v => { s.hidden = true; s.replaceChildren(); s.dataset.title = ''; calm(); app.sfx('move'); done(v); };
    const render = () => { const top = s.querySelector('.body')?.scrollTop ?? 0, { body, foot } = draw(render, close); s.replaceChildren(h('header', h('h2', title), btn('dark', back, () => close(null))), h('div.body', body), foot ? h('footer', foot) : ''); if (!first) s.querySelector('.body').scrollTop = top; first = false; };
    let first = fresh; s.hidden = false; calm(); render();
  });
}
// 知らせの札。ボタンの id を返す。札が続く間は連打で送れる。選ぶ札と、画面が変わった直後だけ間をあける
let closed = -1e9;
export function card(app, kids, { ok = 'つぎへ', gold = false, buttons } = {}) {
  return new Promise(done => {
    const c = $('card'), chain = !buttons && performance.now() - closed < 200, end = v => { closed = performance.now(); c.hidden = true; c.replaceChildren(); app.sfx('ok'); done(v); };
    c.className = gold ? 'gold' : ''; c.hidden = false; if (!chain) calm();
    c.replaceChildren(h('div', kids, (buttons ?? [[true, ok]]).map(([v, label], i) => btn(i ? '' : 'main', label, () => end(v)))));
  });
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
