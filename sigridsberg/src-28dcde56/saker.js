// Allt smått: murar, stängsel, stolpar, fordon, gubben, grödor, fiskar och ikoner.
import { Bild, T, h2, brus, ton, mix } from './bas.js';

const GRA = '#8d877e';
export function flaggstang(f) { // 15 m i verkligheten, här nedkortad; vimpeln vajar i två lägen
  const b = new Bild(48, 118); b.r(6, 4, 2, 112, (i) => i ? '#b9b9b4' : '#f0efe8'); b.oval(7, 3, 2, 2, '#e3b93c'); b.r(3, 113, 8, 4, '#77736c');
  for (let i = 0; i < 36; i++) { const y = 9 + Math.round(Math.sin(i / 6 + f * 1.8) * 1.6), h = Math.max(1, Math.round(7 * (1 - i / 38))); b.r(8 + i, y, 1, h, '#2f62a6'); b.r(8 + i, y + (h >> 1), 1, Math.max(1, h / 3 | 0), '#efc53a'); } return b.duk();
}
export function elstolpe() { const b = new Bild(22, 84); b.r(9, 2, 4, 80, i => ton('#6b513c', i > 2 ? -.25 : i < 1 ? .15 : 0)); b.r(2, 8, 18, 3, '#5a4433'); for (const x of [3, 10, 17]) b.r(x, 5, 2, 3, '#dfe4e2'); return b.duk(); }
export function brunn() { const b = new Bild(24, 24); b.oval(12, 14, 11, 9, (u, v, x, y) => (x + (y >> 2) * 3) % 6 === 0 || y % 4 === 3 ? '#5e5a55' : ton(GRA, -v * .12)); b.oval(12, 10, 10, 7, (u, v, x) => x % 5 === 4 ? '#6f5238' : '#94704b'); b.r(11, 7, 3, 2, '#3b3733'); return b.duk(); }
export function natstolpe(t) { const b = new Bild(20, 34), c = '#8f8271'; b.r(9, 3, 3, 30, i => ton(c, i > 1 ? -.25 : 0)); if (t) { b.r(1, 4, 18, 3, c); b.r(1, 6, 18, 1, ton(c, -.3)); } return b.duk(); }
export function stubbe() { const b = new Bild(18, 14); b.r(4, 5, 10, 8, i => ton('#6b4e38', i > 6 ? -.25 : i < 2 ? .12 : 0)); b.r(2, 11, 3, 2, '#5d4431'); b.r(13, 11, 3, 2, '#4d3828'); b.oval(8.5, 5, 5, 3, (u, v) => { const d = u * u + v * v; return d > .75 ? '#8a6240' : d > .4 && d < .52 ? '#c39b66' : '#e0bd88'; }); return b.duk(); }
export function rok() { const b = new Bild(12, 12); b.oval(5.5, 5.5, 5.5, 5.5, (u, v, x, y) => brus(x / 3, y / 3, 4) + (1 - u * u - v * v) * .5 > .5 ? '#eceae6' : null, 150); return b.duk(); }
export function ram() { const b = new Bild(16, 16), c = '#fff6d0'; for (const [x, y] of [[0, 0], [12, 0], [0, 15], [12, 15]]) b.r(x, y, 4, 1, c); for (const [x, y] of [[0, 0], [15, 0], [0, 12], [15, 12]]) b.r(x, y, 1, 4, c); return b.duk(); }
export function stenbumling(w, h, c, v) { const b = new Bild(w, h); b.oval(w / 2 - .5, h / 2 - .5, w / 2 - 1, h / 2 - 1, (u, q, x, y) => { const l = -u * .4 - q * .7 + (brus(x / 3, y / 3, v) - .5) * .7; return ton(c, l > .35 ? .28 : l > -.1 ? 0 : l > -.45 ? -.2 : -.38); }); return b.kant('#4b4742').duk(); }

export function elbil() {
  const b = new Bild(80, 36), c = '#23262c'; b.r(5, 15, 70, 14, (i, j) => ton(c, j < 2 ? .22 : j > 11 ? -.4 : .04)); b.r(3, 18, 2, 9, c); b.r(75, 17, 2, 10, c);
  for (let j = 0; j < 12; j++) b.r(21 - j, 4 + j, 38 + j * 1.6, 1, ton(c, j < 2 ? .28 : 0)); for (let j = 0; j < 8; j++) { b.r(20 - j, 7 + j, 18 + j * .5, 1, '#5f7f90'); b.r(41, 7 + j, 17 + j * 1.2, 1, '#54727f'); } b.r(38, 6, 2, 10, c);
  b.r(3, 19, 4, 2, '#f3f1df'); b.r(73, 18, 3, 3, '#c23b30'); for (const x of [18, 61]) { b.oval(x, 29, 6, 6, '#14141a'); b.oval(x, 29, 3, 3, '#9aa0a4'); } b.r(34, 18, 4, 1, '#6b7078'); return b.duk();
}

// ---- gubben: gul hatt, randig tröja, blå byxor. 16 x 24, tre riktningar, fyra steg ----
export function gubbe(drakt = '') { // drakt: '' vanliga kläder, 'bad' badkläder, 'sim' det som syns ovanför vattnet. Bildruta 12 är sittande
  const b = new Bild(16 * 4, 24 * 4), K = '#3a2430', HY = '#eec09a', HS = '#d79c78', HA = '#f0bf3a', HM = '#c98f28', TV = '#f1ede0', TB = '#3d5f8f', BY = '#4a6a9c', BM = '#36507c', ST = '#6a4530', HR = '#7b4a2c', naken = !!drakt, BX = '#d1493c', BV = '#a8342e';
  const steg = [0, 1, 0, 2];
  for (let d = 0; d < 4; d++) for (let i = 0; i < (d === 3 ? 1 : 4); i++) {
    const X = i * 16, Y = d * 24, sitter = d === 3, s = steg[i], g = sitter ? 3 : s ? -1 : 0, q = new Bild(16, 24); if (sitter) d = 0;
    if (sitter) { const l = naken ? HY : BY, m = naken ? HS : BM; q.r(3, 19, 5, 2, naken ? BX : ton(l, .12)); q.r(8, 19, 5, 2, naken ? BV : l); q.r(3, 21, 3, 1, l); q.r(10, 21, 3, 1, m); q.r(3, 22, 3, 1, naken ? HY : ST); q.r(10, 22, 3, 1, naken ? HS : ST); }
    else if (naken) {
      if (d === 2) { const f = s === 1 ? 2 : s === 2 ? -2 : 0; q.r(6 - f, 18, 3, 5, HS); q.r(6 + f, 18, 3, 5, HY); q.r(6 + f, 22, 4, 1, HY); } else { const v = s === 1 ? 1 : 0, h = s === 2 ? 1 : 0; q.r(5, 18, 2, 5 - v, HY); q.r(9, 18, 2, 5 - h, HS); }
    }
    // ben
    else if (d === 2) { const f = s === 1 ? 2 : s === 2 ? -2 : 0; q.r(6 - f, 17, 4, 4, BM); q.r(6 - f, 21, 4, 2, ton(ST, -.2)); q.r(6 + f, 17, 4, 4, BY); q.r(6 + f, 21, 5, 2, ST); }
    else { const v = s === 1 ? 1 : 0, h = s === 2 ? 1 : 0; q.r(5, 17, 3, 4 - v, BY); q.r(5, 21 - v, 3, 2, ST); q.r(8, 17, 3, 4 - h, BM); q.r(8, 21 - h, 3, 2, ST); }
    // kropp
    const y = 11 + g; q.r(4, y, 8, 7, (a, j) => naken ? (j > 4 ? (a > 4 ? BV : BX) : j === 4 || a === 7 ? HS : HY) : j % 2 ? TB : TV);
    if (naken) { if (!sitter) q.r(5, 17, 6, 2, (a) => a > 2 ? BV : BX); if (d === 2) { const f = s === 1 ? -2 : s === 2 ? 2 : 0; q.r(7 + f, y + 1, 2, 5, HS); } else { q.r(3, y + 1, 1, 5, HY); q.r(12, y + 1, 1, 5, HS); if (d === 1) q.r(7, y + 1, 1, 3, HS); } }
    else if (d === 2) { q.r(6, y + 3, 5, 4, BY); q.r(7, y, 2, 3, BM); const f = s === 1 ? -2 : s === 2 ? 2 : 0; q.r(7 + f, y + 1, 2, 4, TB); q.r(7 + f, y + 5, 2, 2, HY); }
    else { q.r(5, y + 3, 6, 4, BY); if (d === 0) { q.r(5, y, 1, 3, BM); q.r(10, y, 1, 3, BM); q.r(7, y + 4, 2, 2, BM); } else { q.r(6, y, 1, 3, BM); q.r(9, y, 1, 3, BM); } const u = s === 1 ? 1 : 0, w = s === 2 ? 1 : 0; q.r(3, y + 1, 1, 4 + u, TB); q.r(3, y + 5 + u, 1, 1, HY); q.r(12, y + 1, 1, 4 + w, TB); q.r(12, y + 5 + w, 1, 1, HY); }
    // huvud och hatt
    const z = 4 + g; q.r(4, z, 8, 7, d === 1 ? HR : HY);
    if (d === 0) { q.r(4, z, 1, 5, HR); q.r(11, z, 1, 5, HR); q.r(6, z + 3, 1, 2, K); q.r(9, z + 3, 1, 2, K); q.r(5, z + 5, 1, 1, '#e59a80'); q.r(10, z + 5, 1, 1, '#e59a80'); q.r(7, z + 6, 2, 1, HS); }
    if (d === 1) q.r(5, z + 6, 6, 1, HS);
    if (d === 2) { q.r(4, z, 3, 6, HR); q.r(10, z + 3, 1, 2, K); q.r(12, z + 4, 1, 1, HS); }
    if (naken) { q.r(5, z - 1, 6, 1, HR); q.r(4, z, 8, d === 1 ? 5 : 2, HR); if (d === 2) q.r(10, z + 1, 2, 1, HY); }
    else { q.r(5, z - 3, 6, 3, HA); q.r(5, z - 1, 6, 1, HM); if (d === 2) q.r(3, z, 11, 2, HA); else q.r(2, z, 12, d ? 3 : 2, HA); q.r(d === 2 ? 3 : 2, z + (d === 1 ? 2 : 1), d === 2 ? 11 : 12, 1, HM); }
    if (drakt === 'sim') { for (let n = 0; n < 16 * 24; n++) if (n >= 16 * 15) q.d[n * 4 + 3] = 0; }
    q.kant(K); if (drakt === 'sim') { q.r(1, 15, 14, 1, '#d8eef0'); q.r(3 - (i & 1), 16, 10 + (i & 1) * 2, 1, '#8fc3d4'); }
    if (sitter) d = 3; for (let yy = 0; yy < 24; yy++) for (let xx = 0; xx < 16; xx++) { const k = (yy * 16 + xx) * 4; if (q.d[k + 3]) b.p(X + xx, Y + yy, [q.d[k], q.d[k + 1], q.d[k + 2]]); }
  }
  return b.duk();
}
export function skugga(w, h) { const b = new Bild(w, h); b.oval(w / 2 - .5, h / 2 - .5, w / 2, h / 2, '#1c2a24', 80); return b.duk(); }

// ---- odling ----
export const GRODOR = {
  radisa: { namn: 'Rädisor', en: 'rädisa', dagar: 2, c: '#d5405a' }, morot: { namn: 'Morötter', en: 'morot', dagar: 3, c: '#ea8432' },
  potatis: { namn: 'Potatis', en: 'potatis', dagar: 4, c: '#c89b5c' }, rag: { namn: 'Råg', en: 'råg', dagar: 5, c: '#d9b650' },
};
export function jord(vat) { const b = new Bild(T, T), c = vat ? '#54392a' : '#845f3e'; b.r(0, 0, T, T, (i, j) => { if ((i < 1 || i > 14) && (j < 1 || j > 14)) return null; const r = j % 5; return ton(c, (r === 0 ? -.3 : r === 2 ? .12 : 0) + (h2(i, j, 5) - .5) * .12); }); return b.duk(); }
export function groda(s, steg) { // steg 0..3, 3 = mogen
  const b = new Bild(T, 24), G = ['#4f8a3a', '#74ad4b', '#3b6b30'], y0 = 21;
  if (steg === 0) { for (const [x, y] of [[4, 0], [9, -3], [12, 1], [6, -5]]) { b.p(x, y0 - 3 + y, s === 'rag' ? '#d9c07c' : G[1]); b.p(x + 1, y0 - 3 + y, G[0]); } return b.duk(); }
  if (s === 'rag') { const H = [0, 6, 13, 17][steg]; for (const x of [2, 5, 8, 11, 14]) { const c = steg === 3 ? '#cda84a' : G[x % 2]; const l = x % 3 - 1; for (let k = 0; k < H; k++) b.p(x + (k > H * .6 ? l * .7 : 0), y0 - k, c); if (steg > 1) for (let k = 0; k < 5; k++) b.r(x + l * .7 - 1 + (k & 1), y0 - H - 3 + k, 2, 1, steg === 3 ? '#ecca68' : '#9cbf5c'); } return b.duk(); }
  const H = steg === 1 ? 5 : steg === 2 ? 9 : s === 'potatis' ? 12 : 10;
  if (s === 'potatis') { b.oval(8, y0 - H / 2, 3 + steg, H / 2, (u, v, x, y) => h2(x >> 1, y >> 1, 3) > .6 ? G[1] : v > .4 ? G[2] : G[0]); if (steg === 3) { for (const [x, y] of [[5, 11], [10, 9], [8, 13]]) { b.r(x, y, 2, 2, '#f1ecf5'); b.p(x, y, '#e9c84a'); } b.oval(4, 21, 2, 1.5, '#c89b5c'); b.oval(11, 21, 2.4, 1.6, '#d6ab6b'); } return b.duk(); }
  for (let i = -2; i <= 2; i++) for (let k = 0; k < H; k++) { const x = 8 + i * k * (s === 'morot' ? .28 : .36), y = y0 - 2 - k + (Math.abs(i) * k * .14); b.p(x, y, G[(k + i + 9) % 2]); if (s === 'morot' ? k % 2 && k > 2 : k > H * .45) b.r(x - 1, y, 3, 1, G[i % 2 ? 1 : 0]); }
  if (steg === 3) { b.oval(8, y0 - 1, 3, 2, GRODOR[s].c); b.p(7, y0 - 2, '#fff1da'); } return b.duk();
}

// ---- ikoner 16 x 16 ----
export function ikon(n) {
  const b = new Bild(16, 16), SK = '#9b6a3e', ST = '#aeb6ba', K = '#4a2c22';
  if (n === 'hand') b.m(3, 2, ['...aa.....', '..a.aa.a..', '.aa.aa.aa.', '.aa.aa.aa.', '.aa.aa.aa.', '.aaaaaaaaa', 'aaaaaaaaaa', '.aaaaaaaaa', '.aaaaaaaa.', '..aaaaaa..', '..aaaaaa..'], { a: '#eec09a' });
  else if (n === 'spade') { b.l(12, 2, 6, 8, SK, 2); b.r(11, 1, 4, 2, SK); b.m(1, 7, ['..ss....', '.ssss...', 'sssssss.', 'ssssss..', '.sssss..', '..sss...', '..s.....'], { s: ST }); }
  else if (n === 'kanna') { b.r(5, 6, 8, 8, (i, j) => ton('#5f93a8', i < 2 ? .25 : i > 5 ? -.2 : 0)); b.l(5, 11, 1, 6, '#5f93a8', 1); b.l(5, 10, 1, 5, '#7fb0c2', 1); b.r(0, 4, 3, 2, '#7fb0c2'); b.r(6, 2, 6, 1, '#3f7084'); b.r(12, 3, 1, 3, '#3f7084'); b.r(5, 3, 1, 3, '#3f7084'); }
  else if (n === 'spo') { b.l(2, 14, 13, 2, SK, 1); b.l(3, 14, 8, 8, ton(SK, -.3), 1); b.l(13, 2, 13, 11, '#e9e9e2', 1); b.r(12, 11, 3, 3, '#d8452f'); b.r(12, 11, 3, 1, '#f5f0e2'); b.oval(6, 11, 1.6, 1.6, '#5b5f63'); }
  else if (n === 'yxa') { b.l(4, 14, 10, 4, SK, 2); b.m(7, 1, ['..sss..', '.sssss.', 'sssssss', 'ssss.ss', '.ss...s'], { s: ST }); b.r(7, 3, 1, 2, '#e4eaec'); }
  else if (n === 'ved') { for (const [x, y] of [[4, 11], [11, 11], [7.5, 6]]) b.oval(x, y, 3.4, 3.2, (u, v) => u * u + v * v > .62 ? '#6b4a33' : u * u + v * v < .1 ? '#a5794c' : '#dcb680'); }
  else if (n === 'vaska') { b.r(3, 6, 11, 8, (i, j) => ton('#a8703f', j < 3 ? .12 : i > 8 ? -.18 : 0)); b.r(3, 9, 11, 1, '#6d4426'); b.r(7, 8, 3, 3, '#e3b93c'); b.r(6, 3, 5, 1, '#6d4426'); b.r(5, 4, 1, 2, '#6d4426'); b.r(11, 4, 1, 2, '#6d4426'); }
  else if (n.startsWith('fro-')) { const c = GRODOR[n.slice(4)].c; b.r(3, 2, 10, 13, (i, j) => j < 3 ? '#e5d6ae' : ton('#f3ead0', i > 7 ? -.1 : 0)); b.r(3, 5, 10, 1, c); b.oval(8, 10, 2.6, 2.8, c); b.r(7, 6, 1, 2, '#4f8a3a'); b.r(9, 6, 1, 2, '#74ad4b'); }
  else if (n === 'radisa') { b.oval(8, 9, 3.6, 3.6, (u, v) => ton('#d5405a', -u * .2 - v * .2)); b.r(8, 13, 1, 2, '#f1dfe0'); b.l(8, 6, 5, 2, '#4f8a3a', 1); b.l(8, 6, 11, 2, '#74ad4b', 1); b.l(8, 6, 8, 1, '#4f8a3a', 1); }
  else if (n === 'morot') { for (let k = 0; k < 9; k++) b.r(10 - k, 5 + k, Math.max(1, 5 - k * .5), 1, (i) => ton('#ea8432', i < 1 ? .2 : k % 3 === 2 ? -.15 : 0)); b.l(12, 5, 14, 1, '#4f8a3a', 1); b.l(11, 5, 10, 1, '#74ad4b', 1); b.l(12, 5, 12, 0, '#4f8a3a', 1); }
  else if (n === 'potatis') { b.oval(8, 9, 5.5, 4.2, (u, v) => ton('#c89b5c', -u * .2 - v * .25)); b.p(6, 8, '#8d6738'); b.p(10, 10, '#8d6738'); b.p(9, 7, '#8d6738'); }
  else if (n === 'rag') { for (const x of [5, 8, 11]) { b.l(x, 6, 8, 15, '#cda84a', 1); for (let k = 0; k < 6; k++) b.r(x - 1 + (k & 1), 1 + k, 2, 1, '#ecca68'); } b.r(6, 10, 5, 2, '#a5432f'); }
  else if (n.startsWith('ratt-grill')) { b.oval(8, 10, 7.5, 4.6, '#f4f1e6'); b.oval(8, 9.6, 5.8, 3.3, '#ddd8c8'); b.oval(7, 8.5, 5, 2.2, (u, v) => ton('#c08a45', -v * .3)); b.m(11, 6, ['..x', '.xx', 'xx.', '.xx', '..x'], { x: '#a86a2c' }); for (const x of [4, 7, 10]) b.l(x, 7, x - 1, 10, '#5b3520', 1); b.p(3, 8, '#1c1d22'); if (n === 'ratt-grillfat') { b.oval(5, 12, 1.6, 1.2, '#e6cc74'); b.r(8, 12, 4, 1, '#ea8432'); b.p(12, 12, '#4f8a3a'); } else b.r(6, 12, 2, 1, '#f0e04a'); }
  else if (n.startsWith('ratt-')) {
    const r = n.slice(5), fat = (c = '#f4f1e6') => { b.oval(8, 10, 7, 4.6, c); b.oval(8, 9.6, 5.2, 3.2, ton(c, -.1)); };
    if (r === 'fiskpotatis') { fat(); b.oval(7, 8, 4, 1.8, (u, v) => ton('#c98a3f', -v * .3)); b.m(10, 6, ['.x', 'xx', 'xx', '.x'], { x: '#a86a2c' }); b.oval(5, 11, 1.6, 1.3, '#efd98a'); b.oval(8, 12, 1.6, 1.3, '#e6cc74'); b.oval(11, 11, 1.4, 1.2, '#efd98a'); b.p(6, 11, '#4f8a3a'); b.p(9, 12, '#4f8a3a'); }
    else if (r === 'fisksoppa' || r === 'gryta') { const f = r === 'gryta'; b.r(2, 7, 12, 6, (i, j) => ton(f ? '#b8482f' : '#4b6f94', j > 3 ? -.2 : i > 9 ? -.12 : 0)); b.oval(8, 7, 6, 2.6, f ? '#a8632f' : '#f0dfb4'); for (const [x, y, c] of [[5, 7, '#ea8432'], [8, 6, f ? '#efd98a' : '#e9a07c'], [10, 7, f ? '#ea8432' : '#efd98a'], [7, 8, '#4f8a3a']]) b.r(x, y, 2, 1, c); b.r(5, 13, 6, 1, f ? '#7e2f22' : '#33506e'); b.r(5, 1, 1, 3, '#ffffff', 150); b.r(9, 0, 1, 3, '#ffffff', 150); }
    else if (r === 'brod') { b.oval(8, 9, 6.6, 4.4, (u, v) => ton('#9a6232', -v * .3 - u * .1)); for (const x of [4, 7, 10]) b.l(x, 7, x + 2, 5, '#e2bd86', 1); b.r(3, 13, 10, 1, '#6b4123'); }
    else { fat(); b.r(3, 7, 10, 5, (i, j) => j === 0 ? '#c99a5e' : '#8a5a30'); b.r(4, 7, 8, 2, '#f3e3a0'); for (const x of [4, 7, 10]) { b.oval(x + .5, 7, 1.3, 1.1, '#f7ecec'); b.p(x + 1, 6, '#d5405a'); b.p(x, 8, '#d5405a'); } }
  }
  else if (n === 'stovel') { b.r(5, 2, 5, 9, i => ton('#4d6b52', i > 3 ? -.2 : 0)); b.r(5, 10, 9, 4, '#4d6b52'); b.r(5, 13, 9, 1, '#2c3a30'); b.r(5, 2, 5, 1, '#6e8e72'); }
  else if (FISKAR[n]) { const f = FISKAR[n], L = f.lang, y = 8; b.oval(7, y, L, f.hog, (u, v, x) => v > .35 ? f.buk : f.rand && (x % 3 === 0) && v < .3 ? f.rand : f.c); b.m(Math.round(6 + L), y - 3, ['..f', '.ff', 'fff', 'fff', 'fff', '.ff', '..f'], { f: f.fena }); b.r(6, y - f.hog - 1, 4, 1, f.fena); b.r(6, y + f.hog, 3, 1, f.fena); b.p(Math.round(8 - L), y - 1, K); }
  return n === 'hand' || n === 'spo' ? b.kant(K).duk() : b.kant(K).duk();
}
export const FISKAR = {
  abborre: { namn: 'Abborre', vikt: 30, cm: [14, 42], kraft: 1, lang: 5, hog: 3, c: '#6f8b4a', buk: '#e6dba8', fena: '#d8582f', rand: '#3f5a35' },
  stromming: { namn: 'Strömming', vikt: 28, cm: [12, 22], kraft: .7, lang: 5, hog: 2, c: '#5f86a4', buk: '#e4ecee', fena: '#4b6a84' },
  gos: { namn: 'Gös', vikt: 12, cm: [35, 78], kraft: 1.4, lang: 6, hog: 2.4, c: '#7e8a5e', buk: '#ebe6cc', fena: '#5d6845', rand: '#5b663f' },
  gadda: { namn: 'Gädda', vikt: 10, cm: [45, 110], kraft: 1.7, lang: 6, hog: 2, c: '#5b7a46', buk: '#dfe0b4', fena: '#a8602f', rand: '#8fa660' },
  flundra: { namn: 'Flundra', vikt: 11, cm: [16, 38], kraft: .9, lang: 5, hog: 4, c: '#8a7452', buk: '#a68d66', fena: '#6d5a3e' },
  sik: { namn: 'Sik', vikt: 6, cm: [28, 55], kraft: 1.2, lang: 6, hog: 2.6, c: '#8fa3ad', buk: '#f0f3f1', fena: '#5f737e' },
  stovel: { namn: 'En gammal stövel', vikt: 3, cm: [28, 28], kraft: .4 },
};
