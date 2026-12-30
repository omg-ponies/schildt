// Fast inredning efter planlösningarnas lista, och fria möbler [slag, x, y, bredd, höjd] i halvmetersrutor.
import { T, Bild, h2, brus, ton } from './bas.js';
export const MOBLER = {
  B01_E: [['matta', 11, 4, 5, 3], ['soffa', 12, 1, 4, 1], ['bord', 13, 4, 2, 2], ['stol', 17, 7], ['bokhylla', 2, 1, 2, 1], ['fatolj', 1, 4], ['matta', 3, 3, 3, 2], ['bord', 2, 11, 2, 3], ['stol', 1, 12], ['stol', 4, 12], ['kyl', 5, 16], ['toa', 17, 12], ['handfat', 17, 15], ['krukvaxt', 9, 18], ['krukvaxt', 14, 18]],
  B01_O: [['sang', 2, 6, 2, 3], ['byra', 4, 5, 2, 1], ['matta', 4, 8, 3, 3], ['bord', 14, 5, 3, 1], ['stol', 15, 6], ['bokhylla', 9, 5, 2, 1], ['sang2', 16, 7, 2, 3], ['kista', 2, 1, 2, 1], ['kista', 14, 1, 2, 1], ['kista', 3, 16, 2, 1]],
  B02_E: [['sang2', 1, 2, 2, 3], ['matta', 4, 3, 3, 2], ['fatolj', 9, 1], ['bord', 6, 1, 2, 1], ['bord', 2, 11, 2, 2], ['stol', 1, 12], ['stol', 4, 11], ['kista', 12, 1, 2, 1]],
  B03_E: [['soffa', 2, 1, 3, 1], ['matta', 2, 3, 4, 2], ['bord', 3, 3, 2, 1], ['bokhylla', 7, 1, 2, 1], ['bord', 12, 3, 1, 2], ['stol', 11, 3], ['kista', 14, 10]],
  B03_O: [['sang2', 1, 2, 2, 3], ['byra', 5, 1, 2, 1], ['matta', 4, 4, 3, 2], ['sang2', 13, 4, 2, 3], ['kista', 11, 1, 2, 1]],
  B04_E: [['hyvelbank', 1, 7, 1, 3], ['hyvelbank', 2, 1, 4, 1], ['tunna', 9, 1], ['trave', 1, 12, 9, 1]],
  B06_K: [['ho', 2, 1, 4, 1], ['ho', 8, 1, 4, 1], ['bas', 6, 2, 1, 4], ['bas', 10, 8, 3, 1], ['ho', 12, 11, 1, 3], ['balja', 9, 14], ['ho', 1, 13, 1, 2]],
  B06_E: [['ho', 1, 1, 5, 1], ['ho', 1, 2, 3, 2], ['ho', 1, 12, 3, 3], ['ho', 9, 1, 4, 1], ['ho', 11, 2, 2, 2], ['tunna', 8, 15], ['tunna', 9, 15], ['kista', 5, 15, 2, 1]],
  B07_E: [['dass', 3, 1, 4, 1], ['ved', 10, 1, 1, 3], ['balja', 10, 4]],
  B08_E: [['nat', 1, 1, 4, 1], ['frys', 6, 1, 2, 1], ['tunna', 8, 1], ['tunna', 8, 6], ['nat', 3, 6, 3, 1], ['kista', 6, 6, 2, 1]],
  B09_E: [['lave', 1, 1, 5, 2], ['ugn', 7, 2], ['balja', 7, 4], ['balja', 1, 6]],
};
const TRA = '#a8703f';
export const ELDSTAD = { rund: 'kakelugnen', kakelugn: 'kakelugnen', spis: 'vedspisen', ugn: 'bastuugnen' };
function lada(b, w, h, topp, front, dj = 9) { b.r(0, b.h - h - dj, w, h, topp); b.r(0, b.h - dj, w, dj, front); b.r(0, b.h - dj, w, 1, '#2a1a18', 90); }
export function ritaTrave(w, antal) { // vedtraven i vedboden, så hög som det finns ved
  const W = w * T, b = new Bild(W, 46), n = Math.min(antal, 126); b.r(0, 43, W, 3, '#5a4433'); for (const x of [0, W - 3]) b.r(x, 4, 3, 42, i => ton('#7d5b3c', i > 1 ? -.25 : 0)); b.r(0, 14, W, 1, ton('#7d5b3c', -.4));
  const per = Math.floor((W - 8) / 6.5); for (let k = 0; k < n; k++) { const r = Math.floor(k / per), x = 6.5 + (k % per) * 6.5 + (r & 1) * 2, y = 40 - r * 5.6; b.oval(x, y, 3, 2.8, (u, v) => { const d = u * u + v * v; return d > .6 ? '#6b4a33' : d < .1 ? '#a5794c' : ton('#dcb680', (h2(k, 3, 8) - .5) * .25); }); }
  return b.duk();
}
export function ritaMobel(s, w, h) {
  const W = w * T, H = h * T, b = new Bild(W, H + 14), y0 = b.h, P = (c, k = 4) => (i, j) => ton(c, j % k === k - 1 ? -.16 : (h2(i >> 3, j >> 2, 2) - .5) * .1);
  if (s === 'matta') { const m = new Bild(W, H); m.r(0, 1, W, H - 2, (i, j) => { const k = Math.min(i, W - 1 - i, j, H - 3 - j); return k === 1 ? '#e9d9a8' : k === 3 ? '#e2a13f' : (i + j) % 8 < 1 || (i - j + 64) % 8 < 1 ? '#b14a3a' : '#983c34'; }); for (let i = 1; i < H - 1; i += 2) { m.p(0, i, '#e9d9a8'); m.p(W - 1, i, '#e9d9a8'); } return m.duk(); }
  if (s === 'sang' || s === 'sang2') { const c = s === 'sang' ? '#4d6f9e' : '#7d9a62'; b.r(0, 6, W, 12, P('#8a5a34')); b.r(1, 14, W - 2, H - 4, '#efe7d6'); b.r(4, 16, W - 8, 9, (i, j) => ton('#fbf7ec', j > 6 ? -.12 : 0)); b.r(1, 27, W - 2, H - 20, (i, j) => (i >> 2) + (j >> 2) & 1 ? ton(c, .14) : c); b.r(1, 27, W - 2, 3, '#fbf7ec'); b.r(0, y0 - 6, W, 6, P('#8a5a34')); return b.kant('#3a2430').duk(); }
  if (s === 'bord') { b.r(1, y0 - 8, 3, 8, ton(TRA, -.3)); b.r(W - 4, y0 - 8, 3, 8, ton(TRA, -.3)); b.r(0, y0 - H - 6, W, H - 1, P(TRA)); b.r(0, y0 - 8, W, 2, ton(TRA, -.28)); b.r(W / 2 - 3, y0 - H / 2 - 9, 6, 4, '#e9e4d6'); b.r(W / 2 - 1, y0 - H / 2 - 12, 2, 4, '#d8583f'); return b.kant('#3a2430').duk(); }
  if (s === 'stol') { b.r(3, y0 - 18, 10, 9, P(ton(TRA, -.08), 3)); b.r(3, y0 - 10, 10, 5, ton(TRA, .12)); b.r(3, y0 - 5, 2, 5, ton(TRA, -.3)); b.r(11, y0 - 5, 2, 5, ton(TRA, -.3)); return b.kant('#3a2430').duk(); }
  if (s === 'soffa' || s === 'fatolj') { const c = s === 'soffa' ? '#5c7f78' : '#b9643f'; b.r(1, y0 - 22, W - 2, 12, c); b.r(3, y0 - 12, W - 6, 8, (i, j) => ton(c, i % 15 === 14 ? -.25 : .16)); b.r(0, y0 - 16, 4, 14, ton(c, -.12)); b.r(W - 4, y0 - 16, 4, 14, ton(c, -.12)); b.r(2, y0 - 4, W - 4, 3, ton(c, -.3)); return b.kant('#3a2430').duk(); }
  if (s === 'bokhylla') { const B = new Bild(W, 34); B.r(0, 0, W, 34, '#7d5231'); for (let r = 0; r < 3; r++) B.r(2, 3 + r * 10, W - 4, 8, (i, j) => j < h2(i / 3 | 0, r, 4) * 3 ? '#3c2619' : ['#b1493a', '#4b6f94', '#d7b04a', '#6d8c57', '#e6dcc2', '#7a4d6b'][h2(i / 3 | 0, r, 7) * 6 | 0]); return B.duk(); }
  if (s === 'byra') { lada(b, W, 9, P('#c9a06a'), (i, j) => i % 16 === 15 ? '#6d4a2b' : j === 4 && i % 16 === 7 ? '#e3b93c' : '#b0834f', 14); return b.kant('#3a2430').duk(); }
  if (s === 'kista') { lada(b, W, 7, P('#6f8391', 3), (i, j) => i === 3 || i === W - 4 ? '#3b3f45' : j === 3 && Math.abs(i - W / 2) < 2 ? '#e3b93c' : '#587080', 8); return b.kant('#2a2430').duk(); }
  if (s === 'toa') { b.r(3, y0 - 19, 10, 8, '#eef0ec'); b.oval(8, y0 - 7, 5, 5, '#f7f8f4'); b.oval(8, y0 - 8, 3, 3, '#b5cdd3'); return b.kant('#6c7a80').duk(); }
  if (s === 'handfat') { b.r(2, y0 - 14, 12, 8, '#f3f4f0'); b.oval(8, y0 - 10, 4, 2.5, '#b5cdd3'); b.r(7, y0 - 17, 2, 4, '#9aa3a8'); b.r(6, y0 - 6, 4, 6, '#dfe2de'); return b.kant('#6c7a80').duk(); }
  if (s === 'krukvaxt') { b.r(5, y0 - 8, 6, 8, (i) => ton('#b9643f', i > 3 ? -.2 : 0)); b.oval(8, y0 - 13, 6, 6, (u, v, x, y) => h2(x >> 1, y >> 1, 5) > .85 ? '#e0563f' : v > .2 ? '#3b6b30' : '#5a9440'); return b.duk(); }
  if (s === 'hyvelbank') { lada(b, W, H - 3, P('#b98a58'), (i, j) => i < 3 || i > W - 4 ? '#7d5231' : j > 7 ? null : '#94683d', 10); b.r(3, y0 - H - 4, 6, 3, '#6b4a2f'); b.r(W - 8, y0 - H + 1, 5, 2, '#aeb6ba'); return b.kant('#3a2430').duk(); }
  if (s === 'tunna') { b.oval(8, y0 - 14, 6, 3, '#6d4a2b'); b.r(2, y0 - 13, 12, 12, (i, j) => j === 2 || j === 9 ? '#5f656a' : ton('#a06f42', i % 3 === 2 ? -.2 : 0)); return b.kant('#3a2430').duk(); }
  if (s === 'ved') { for (let j = 0; j < H + 6; j += 5) for (let i = 0; i < W; i += 5) b.oval(i + 2 + (j / 5 & 1), y0 - 3 - j, 2.4, 2.4, (u, v) => u * u + v * v > .5 ? '#6b4a33' : u * u + v * v < .08 ? '#a5794c' : '#d9b27c'); return b.duk(); }
  if (s === 'ho') { b.r(0, y0 - H - 8, W, H + 8, (i, j) => { const e = Math.min(i, W - 1 - i) + (j < 5 ? j : 5); if (e < h2(i, j, 4) * 5) return null; return ton('#d9b955', (h2((i + j) >> 1, (i - j + 99) >> 2, 6) - .5) * .42 - (j > H - 2 ? .14 : 0)); }); return b.duk(); }
  if (s === 'bas') { for (let i = 0; i < W; i += 14) b.r(i, y0 - 20, 3, 20, '#7d5b3c'); if (h > 1) { b.r(6, y0 - H - 8, 4, H + 6, P('#8d6a47')); return b.kant('#3a2430').duk(); } b.r(0, y0 - 17, W, 3, '#9a744d'); b.r(0, y0 - 9, W, 3, '#9a744d'); return b.kant('#3a2430').duk(); }
  if (s === 'balja') { b.oval(8, y0 - 8, 7, 4, '#8b979d'); b.oval(8, y0 - 8, 5.5, 2.8, '#6fa3b5'); b.r(1, y0 - 7, 14, 6, i => ton('#9aa6ab', i > 9 ? -.2 : 0)); b.oval(8, y0 - 8, 5.5, 2.6, '#6fa3b5'); return b.kant('#3b4348').duk(); }
  if (s === 'dass') { lada(b, W, 10, P('#c39a68'), P('#a87d4e', 5), 12); for (let i = 0; i < w; i += 2) { b.oval(i * T + 15, y0 - 17, 6, 4, '#8f683e'); b.oval(i * T + 15, y0 - 17, 4.5, 3, i ? '#1f171a' : '#1f171a'); } return b.kant('#3a2430').duk(); }
  if (s === 'nat') { b.r(0, y0 - 18, W, 17, (i, j) => (i + j) % 5 === 0 || (i - j + 60) % 5 === 0 ? '#c9c3a9' : h2(i, j, 3) > .97 ? '#d8583f' : (j > 14 - Math.sin(i / 7) * 2 ? null : '#5f6a5f')); for (let i = 4; i < W; i += 11) b.oval(i, y0 - 4, 2.4, 2.4, '#d98a3f'); return b.duk(); }
  if (s === 'lave') { b.r(0, y0 - H - 8, W, 14, P('#d3a873', 5)); b.r(0, y0 - H + 6, W, 8, '#7e5a35'); b.r(0, y0 - H + 12, W, 12, P('#c99c66', 5)); b.r(0, y0 - 8, W, 8, (i) => i % 16 < 3 ? '#8a6238' : '#5d412a'); return b.duk(); }
  if (s === 'kyl') { const B = new Bild(16, 34); B.r(1, 0, 14, 33, (i, j) => j < 5 ? '#fbfcfa' : i > 11 ? '#d3dadb' : '#eef1ef'); B.r(1, 5, 14, 1, '#c3cccd'); B.r(1, 15, 14, 1, '#a9b4b6'); B.r(3, 9, 1, 4, '#8b979b'); B.r(3, 18, 1, 6, '#8b979b'); return B.kant('#5b6a70').duk(); }
  if (s === 'frys') { lada(b, W, 9, (i, j) => j === 0 ? '#ffffff' : '#f3f6f5', (i, j) => j === 1 ? '#b5c0c2' : i > W - 4 ? '#cdd6d7' : '#e4e9e8', 13); b.r(W / 2 - 3, b.h - 12, 6, 1, '#7f8c90'); b.r(W - 6, b.h - 4, 2, 2, '#5fae6a'); return b.kant('#5b6a70').duk(); }
  if (s === 'ugn' || s === 'ugn-eld') { b.r(5, 0, 5, 10, '#33343a'); b.r(1, 10, 14, 6, (i, j) => h2(i >> 1, j >> 1, 5) > .5 ? '#7c7a78' : '#5c5a5a'); b.r(1, 16, 14, 13, '#2b2c31'); b.r(3, 19, 10, 7, '#17171b'); if (s === 'ugn-eld') b.r(4, 20, 8, 5, (i, j) => (i + j) % 3 ? '#e8762f' : '#ffd05c'); else b.r(4, 21, 8, 1, '#3d3e45'); return b.duk(); }
  b.r(0, y0 - 16, W, 16, TRA); return b.duk();
}
// Fast inredning: varje ruta blir ett litet block, formen väljs efter namnet i planlösningen.
function fast(slag, v, fram, eld) {
  const HOG = { rund: 34, kakelugn: 34, skorsten: 34, skap: 32, spis: 20, bank: 20, hylla: 28 }[slag], b = new Bild(T, HOG), t = HOG - 12;
  if (!fram && slag !== 'rund' && slag !== 'skorsten') { // bakom en likadan ruta: bara ovansidan
    const c = { kakelugn: '#dfe6dc', spis: '#cbc5b7', bank: '#b98a58', skap: '#b4c1b8', hylla: '#8d6238' }[slag]; return b.r(0, 0, T, HOG, (i, j) => ton(c, (slag === 'bank' || slag === 'hylla' ? (i % 5 === 4 ? -.14 : 0) : (brus(i / 4, j / 4, v) - .5) * .12))).duk();
  }
  if (slag === 'rund' || slag === 'kakelugn') b.r(0, 0, T, HOG, (i, j) => { const r = slag === 'rund', k = r && (i < 1 || i > 14); if (k) return null; const f = (i % 5 === 0 || j % 6 === 0); return ton(r ? '#e8ece6' : '#dfe6dc', (f ? -.13 : 0) - (r ? Math.abs(i - 7) * .025 : 0) + (j < 2 ? .1 : 0)); }).r(4, HOG - 13, 8, 7, (i, j) => i === 0 || j === 0 || i === 7 || j === 6 ? '#c99a35' : eld ? ((i + j) % 3 ? '#e8762f' : '#ffd05c') : '#8d6a24');
  if (slag === 'skorsten') b.r(0, 0, T, HOG, (i, j) => ton('#d9d4c6', (brus(i / 4 + v, j / 4, 2) - .5) * .14 - (j > t ? .1 : 0)));
  if (slag === 'spis') { b.r(0, 0, T, 9, (i, j) => j === 0 ? '#55565c' : '#2c2d32'); b.oval(8, 4, 4, 2.5, '#44464d'); b.r(0, 9, T, 11, (i, j) => ton('#b9b3a6', i % 8 === 0 || j % 5 === 0 ? -.2 : 0)); b.r(4, 11, 8, 6, (i, j) => j === 0 || i === 0 || i === 7 ? '#24252a' : !eld ? (j === 3 ? '#3f4047' : '#17171b') : (i + j) % 3 ? '#d9662c' : '#f7c052'); }
  if (slag === 'bank') { b.r(0, 0, T, 8, (i, j) => ton('#b98a58', j % 4 === 3 ? -.12 : 0)); b.r(0, 8, T, 12, (i, j) => i % 8 === 0 || j === 0 ? '#b9beb4' : i % 8 === 6 && j === 4 ? '#8a7a4a' : '#e6e6da'); }
  if (slag === 'skap') b.r(0, 0, T, HOG, (i, j) => j < 8 ? ton('#a9b7ad', .1) : i % 8 === 0 || j === 8 || j === 20 ? '#7d8d84' : i % 8 === 6 && (j === 15 || j === 25) ? '#c99a35' : '#a9b7ad');
  if (slag === 'hylla') b.r(0, 0, T, HOG, (i, j) => j % 9 < 2 ? '#8d6238' : h2(i / 3 | 0, (j / 9 | 0) + v, 5) > .45 ? ['#6f8391', '#b1493a', '#8d7355', '#5f6a4f'][h2(i / 3 | 0, j / 9 | 0, 9 + v) * 4 | 0] : '#3c2a20');
  return b.duk();
}
// Ger tillbaka eldstäderna: { slag: { rutor, bilder } }, så att de kan tändas.
export function fastBild(sc, s, v, f, eld) { const n = `fast-${s}-${v}-${f}-${!!eld}`; if (!sc.textures.exists(n)) sc.textures.addCanvas(n, fast(s, v, f, eld)); return n; }
export function ritaFast(sc, p) {
  const eldar = {};
  const slag = new Map(); const sort = n => /rund/i.test(n) && /kakelugn/i.test(n) ? 'rund' : /^kakelugn/i.test(n) ? 'kakelugn' : /skorsten/i.test(n) ? 'skorsten' : /spis/i.test(n) ? 'spis' : /högskåp/i.test(n) ? 'skap' : /hyllställning/i.test(n) ? 'hylla' : 'bank';
  for (const q of p.inredning) if (q.star_pa_golvet) for (const [x, y] of q.rutor) { const k = y * 100 + x, s = sort(q.namn); if (!slag.has(k) || slag.get(k) === 'skorsten') slag.set(k, s); }
  const vid = (x, y) => { const k = p.rutor[y]?.[x]; return k !== 7 && k !== 8 ? null : slag.get(y * 100 + x) || (k === 8 ? 'spis' : 'bank'); };
  for (let y = 0; y < p.hojd; y++) for (let x = 0; x < p.bredd; x++) { const s = vid(x, y); if (!s) continue; const v = (x + y) % 3, f = vid(x, y + 1) !== s, b = sc.add.image(x * T, (y + 1) * T, fastBild(sc, s, v, f)).setOrigin(0, 1).setDepth((y + 1) * T - 3); if (ELDSTAD[s]) { const e = eldar[s] ||= { rutor: [], bilder: [] }; e.rutor.push([x, y]); if (f) e.bilder.push([b, v, x, y]); } }
  return eldar;
}
