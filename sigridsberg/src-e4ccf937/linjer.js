// Murar, stängsel och grinden som jämna linjer. Paketet anger dem ruta för ruta, i trappsteg. Här dras en linje genom samma rutor,
// så att de ser raka ut som på gården. Vilka rutor som stoppar är oförändrat. Varje linje delas i bitar { duk, x, y, djup } så att man kan gå bakom.
import { Bild, T, h2, ton, stenar } from './bas.js';

export function linje(rutor) { // en punkt per pixel längs linjen
  let P = rutor.map(([x, y]) => [x * T + 8, y * T + 9]); const n = P.length;
  for (let v = 0; v < 2; v++) P = P.map((_, i) => { const k = Math.min(i, n - 1 - i, 4); let a = 0, b = 0; for (let j = i - k; j <= i + k; j++) { a += P[j][0]; b += P[j][1]; } return [a / (2 * k + 1), b / (2 * k + 1)]; });
  const ut = []; let s = 0; for (let i = 0; i < n - 1; i++) { const [x, y] = P[i], [X, Y] = P[i + 1], l = Math.hypot(X - x, Y - y); for (let t = 0; t < l; t++) ut.push([x + (X - x) * t / l, y + (Y - y) * t / l, s + t]); s += l; } ut.push([...P[n - 1], s]); return ut;
}
function dela(punkter, over) { // punkter = [x, y på marken, höjd, färg, alfa], sorterade så att det som är närmast kommer sist
  const C = new Map(); for (const p of punkter) { const k = (p[0] >> 4) + ',' + (p[1] >> 4); (C.get(k) || C.set(k, []).get(k)).push(p); }
  return [...C].map(([k, l]) => { const [a, c] = k.split(',').map(Number), b = new Bild(T, T + over); let d = 0; for (const [x, y, z, f, al] of l) { b.p(x - a * T, y - c * T + over - z, f, al); if (y > d) d = y; } return { duk: b.duk(), x: a * T, y: (c + 1) * T, djup: d + 1 }; });
}
export function murlinje(rutor, hojd) { // kallmur: runda stenar, krönet ljusare än framsidan
  const L = linje(rutor), H = Math.round(4 + hojd * 7), G = new Map(), W = 1e4, R = 6;
  for (const [x, y, s] of L) for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const X = Math.round(x) + i, Y = Math.round(y) + j, d = Math.hypot(X - x, Y - y), k = Y * W + X, g = G.get(k); if (d < R && (!g || d < g[0])) G.set(k, [d, s]); }
  const ut = [], sk = [];
  for (const k of [...G.keys()].sort((a, b) => a - b)) {
    const [d] = G.get(k), x = k % W, y = k / W | 0; if (d > R - 1.7 + h2(x >> 2, y >> 2, 61) * 1.7) continue;
    for (let z = 0; z <= H; z++) { const [f, n] = stenar(x, y - z, 61, 5.6), topp = z === H, m = n > .86 ? '#a3a084' : '#8d877e'; ut.push([x, y, z, f < .9 ? ton('#8d877e', topp ? -.42 : -.55) : ton(m, (n - .5) * .5 + (topp ? .12 : -.2 - (z < 2 ? .15 : 0)))]); }
    for (let q = 1; q < 6; q++) if (!G.has((y + (q >> 1)) * W + x + q)) sk.push([x + q, y + (q >> 1), 0, '#16281f', 72]);
  }
  const sett = new Set(); return [dela(ut, H), dela(sk.filter(p => { const k = p[1] * W + p[0]; return !sett.has(k) && sett.add(k); }), 0)];
}
export function stangsellinje(rutor) { // fårnät på stolpar
  const L = linje(rutor), ut = [], c = '#8a755c', sista = L[L.length - 1][2], steg = sista / Math.max(1, Math.round(sista / 25)); let nast = 0, fx = null;
  for (const [x, y, s] of L) {
    const X = Math.round(x), Y = Math.round(y); if (X !== fx) { fx = X; for (let z = 1; z < 13; z++) if (X % 3 === 0 || z % 3 === 1) ut.push([X, Y, z, '#b9bbb6', 190]); }
    if (s >= nast - .5) { nast += steg; for (let z = 0; z < 16; z++) { ut.push([X, Y + 1, z, ton(c, .1)], [X + 1, Y + 1, z, ton(c, -.25)]); } }
  }
  return dela(ut.sort((a, b) => a[1] - b[1]), 16);
}
export function grindlinje(rutor, oppen) { // dubbelgrinden, stängd eller med bladen uppslagna inåt
  const L = linje(rutor), A = L[0], B = L[L.length - 1], ut = [], c = '#d2c19b', dx = (B[0] - A[0]) / 2, dy = (B[1] - A[1]) / 2, l = Math.hypot(dx, dy);
  for (const [P, s] of [[A, 1], [B, -1]]) {
    const vx = oppen ? s * dx * .55 : s * dx, vy = oppen ? s * dy * .55 - l * .6 : s * dy, n = Math.ceil(Math.hypot(vx, vy)) - 1;
    for (let i = 1; i < n; i++) { const X = Math.round(P[0] + vx * i / n), Y = Math.round(P[1] + vy * i / n), sp = i % 4 < 2; for (let z = 1; z < 15; z++) { const r = z === 4 || z === 5 || z === 11 || z === 12; if (sp ? z < 14 : r) ut.push([X, Y, z, ton(c, sp ? (i % 4 ? -.12 : .06) : -.22)]); } }
    for (let z = 0; z < 18; z++) for (let i = 0; i < 3; i++) ut.push([Math.round(P[0]) + i - 1, Math.round(P[1]) + 1, z, ton('#8a755c', z > 16 ? .25 : i > 1 ? -.3 : i ? 0 : .12)]);
  }
  return dela(ut.sort((a, b) => a[1] - b[1]), 18);
}
