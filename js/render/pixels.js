// ドット絵を小さな画布に焼いて使い回す。数字も自前のドットで描く（画布の文字はにじむため）
import { CARS, PEOPLE, LOOKS, carLook } from '../data/sprites.js';
import { RIVAL_PAINTS as PAINTS } from '../data/parts.js';
const cache = new Map();
function bake(key, rows, look) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length; const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ' ') { g.fillStyle = look[ch] ?? '#f0f'; g.fillRect(x, y, 1, 1); } }));
  cache.set(key, c); return c;
}
export const carImage = (body, paint) => bake(`c:${body}:${paint}`, CARS[body], carLook(PAINTS[paint]));
export const personImage = (id, frame = 0) => bake(`p:${id}:${frame}`, PEOPLE[id][frame], LOOKS[id]);
const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
export function number(g, n, x, y, color, size = 1) {
  const s = String(n), w = s.length * 4 - 1; x = Math.round(x - w * size / 2); y = Math.round(y);
  for (const pass of [0, 1]) [...s].forEach((d, i) => [...DIGIT[d]].forEach((b, k) => {
    if (b === '0') return; const px = x + (i * 4 + k % 3) * size, py = y + Math.floor(k / 3) * size;
    g.fillStyle = pass ? color : '#241c28'; pass ? g.fillRect(px, py, size, size) : g.fillRect(px - 1, py - 1, size + 2, size + 2);
  }));
}
// DOM の中に置く絵（一覧や知らせで使う）
export function picture(img, scale) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); c.className = 'dot'; c.style.width = img.width * scale + 'px'; c.style.height = img.height * scale + 'px'; return c; }
