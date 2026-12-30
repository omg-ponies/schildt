// Träden: art, höjd och krona kommer ur objekt.json, formen målas här.
import { Bild, h2, brus, rgb, ton, klam } from './bas.js';

const PAL = {
  gran: ['#1f3d33', '#2b5240', '#3a684a', '#517f55'], tall: ['#2c4a35', '#3c6241', '#52794a', '#6d9256'],
  lov: ['#345c2c', '#4a7a35', '#65973f', '#86b34f'], asp: ['#42682f', '#5c863b', '#7aa54a', '#9cc25e'], bjork: ['#4b7434', '#669141', '#86ae50', '#a9ca68'],
  ronn: ['#3d6430', '#527f39', '#6d9c46', '#8db856'], frukt: ['#3f7030', '#558b3a', '#72a848', '#95c45d'], buske: ['#3b6233', '#4f7d3c', '#699847', '#88b157'],
  syren: ['#4b5f3a', '#6b5c8c', '#9478b8', '#c2a5da'], en: ['#28463d', '#36594a', '#4a7058', '#64896a'],
};
const bark = { gran: '#5d4636', tall: '#a8633c', lov: '#5f4a38', bjork: '#e8e4d8', frukt: '#6a5140', dott: '#8c857b' };

function krona(b, klot, pal, s, prick) {
  pal = pal.map(rgb); const M = Array(b.w * b.h);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    let z = -1, L = 0; const w = (brus(x / 3.2, y / 3.2, s) - .5) * .62;
    for (const [cx, cy, rx, ry, o = 0] of klot) {
      const u = (x - cx) / rx, v = (y - cy) / ry, d = u * u + v * v + w; if (d >= 1) continue;
      const q = Math.sqrt(1 - Math.max(0, d)) + o; if (q > z) { z = q; L = -u * .42 - v * .62 + (q - o) * .42; }
    }
    if (z < 0) continue;
    const t = klam(Math.floor((L + (brus(x / 2.1, y / 1.7, s + 7) - .5) * .85) * 2.7 + 1.45), 0, 3); M[y * b.w + x] = 1;
    b.p(x, y, pal[t]);
  }
  const mork = ton(pal[0], -.35);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (M[y * b.w + x]) {
    if (!M[(y + 1) * b.w + x] || !M[y * b.w + x + 1] || !M[y * b.w + x - 1]) b.p(x, y, !M[(y + 1) * b.w + x] ? mork : pal[0]);
    else if (prick && h2(x >> 1, y >> 1, s + 3) > .955) b.p(x, y, prick);
  }
}
function stam(b, cx, y0, y1, w, c, bj) {
  for (let y = y0; y < y1; y++) { const e = y > y1 - 4 ? 1 : 0; for (let x = -w / 2 - e; x < w / 2 + e; x++) { const u = (x + w / 2) / w; b.p(cx + x, y, bj && h2(Math.floor(x / 3), y >> 1, 5) > .82 ? '#4a4641' : ton(c, u > .66 ? -.28 : u < .3 ? .12 : 0)); } }
}

// Storleken är meter, men nedtonad så att en 26-metersgran inte täcker hela skärmen.
export function tradmatt(t) {
  const h = t.hojd_m ?? 6, k = t.krona_m ?? 3;
  if (t.art === 'buske' || t.art === 'syren') return { b: klam(Math.round(k * 9 / 8) * 8, 24, 48), h: klam(Math.round((10 + h * 5) / 8) * 8, 24, 40), v: Math.floor(h2(t.x, t.y, 1) * 3) };
  return { b: klam(Math.round((14 + k * 5.6) / 8) * 8, 24, 80), h: klam(Math.round((18 + h * 4.1) / 8) * 8, 32, 128), v: Math.floor(h2(t.x, t.y, 1) * 3) };
}
export function malaTrad(art, W, H, v) {
  const b = new Bild(W + 4, H + 2), cx = (W + 4) / 2, s = v * 31 + art.length * 7, bas = H;
  if (art === 'gran') {
    stam(b, cx, bas - 10, bas, 5, bark.gran); const n = Math.max(3, Math.round(H / 16)), klot = [];
    for (let i = 0; i < n; i++) { const k = i / (n - 1); klot.push([cx + (h2(i, s) - .5) * 2, 7 + k * (H - 22), 5 + k * (W / 2 - 5), 7 + k * 5, k * .5]); }
    krona(b, klot, PAL.gran, s); for (let i = 0; i < 6; i++) b.p(cx, i, PAL.gran[1]);
  } else if (art === 'tall') {
    stam(b, cx, H * .3 | 0, bas, W > 48 ? 6 : 4, bark.tall); b.l(cx, H * .5, cx + W * .2, H * .4, ton(bark.tall, -.2)); const y = H * .26, r = W / 2;
    krona(b, [[cx, y - 4, r * .66, y * .78, .2], [cx - r * .5, y + 5, r * .5, y * .5], [cx + r * .5, y + 2, r * .5, y * .55], [cx + (v - 1) * 6, y + 14, r * .5, y * .4, .1]], PAL.tall, s);
  } else if (art === 'dott_trad') {
    stam(b, cx, H * .35 | 0, bas, 4, bark.dott); const g = (x, y, a, l, d) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; b.l(x, y, X, Y, ton(bark.dott, -.12), d > 2 ? 2 : 1); if (d > 0) { g(X, Y, a - .5 - h2(d, s) * .3, l * .66, d - 1); g(X, Y, a + .45 + h2(d, s + 1) * .3, l * .62, d - 1); } };
    g(cx, H * .45, 0, H * .17, 3); g(cx, H * .6, .9, H * .14, 1); g(cx, H * .55, -.9, H * .14, 1);
  } else if (art === 'en') {
    krona(b, [[cx, H * .3, W * .24, H * .3, .2], [cx, H * .62, W * .34, H * .34]], PAL.en, s);
  } else if (art === 'buske' || art === 'syren') {
    krona(b, [[cx, H * .45, W * .34, H * .42, .2], [cx - W * .24, H * .66, W * .26, H * .32], [cx + W * .24, H * .64, W * .26, H * .33]], PAL[art], s, art === 'syren' ? '#e6d4f2' : null);
  } else {
    const p = { bjork: PAL.bjork, frukttrad: PAL.frukt, asp: PAL.asp, ronn: PAL.ronn }[art] || PAL.lov, bj = art === 'bjork' || art === 'asp';
    const frukt = art === 'frukttrad', y = H * (frukt ? .42 : .4), r = W / 2;
    stam(b, cx, y | 0, bas, W > 56 ? 7 : bj ? 4 : 5, bj ? bark.bjork : frukt ? bark.frukt : bark.lov, bj);
    if (art === 'bjork') krona(b, [[cx, H * .24, r * .6, H * .24, .25], [cx - r * .42, H * .46, r * .52, H * .24], [cx + r * .42, H * .44, r * .52, H * .26, .05], [cx, H * .52, r * .6, H * .22, .1]], p, s);
    else krona(b, [[cx, y - H * .12, r * .7, H * .27, .25], [cx - r * .48, y + H * .04, r * .5, H * .24], [cx + r * .48, y + H * .02, r * .5, H * .25, .05], [cx, y + H * .12, r * .66, H * .22, .15]], p, s, frukt ? '#d8482f' : art === 'ronn' ? '#e2662f' : null);
  }
  return b.duk();
}
export function malaSnar(v) { // lågt i skogsmarken: ormbunke, blåbärsris, liten gran
  const b = new Bild(18, 18);
  if (v < 2) { const c = v ? ['#4c7a3a', '#6c9a48'] : ['#3f6b38', '#5b8b44']; for (let i = -3; i <= 3; i++) for (let k = 0; k < 9; k++) { const x = 9 + i * k * .33, y = 16 - k * (1.25 - Math.abs(i) * .22) + k * k * .05 * Math.abs(i) * .3; b.p(x, y, c[k > 4 ? 1 : 0]); if (k % 2) b.p(x + 1, y, c[1]); } }
  else if (v === 2) krona(b, [[9, 12, 7, 5]], PAL.buske.map(c => ton(c, -.18)), 5, '#4b5fae');
  else { krona(b, [[9, 4, 2.5, 4, .1], [9, 9, 5, 4.5, .2], [9, 13, 7, 4, .3]], PAL.gran, v); }
  return b.duk();
}
