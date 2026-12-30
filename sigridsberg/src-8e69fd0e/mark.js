// Marken målas i bitar om 16 x 16 rutor, först när kameran närmar sig dem.
import { T, h2, brus, rgb, mix, ton, klam, raster } from './bas.js';
import { V, synPa as markPa } from './varld.js';
export const BIT = 16, PX = BIT * T;
const HARD = new Set([9, 11]);

const F = {}; for (const [k, v] of Object.entries({
  djup: '#2c6181', djup2: '#33698a', djup3: '#28587a', grund: '#4c8ea6', grund2: '#5b9cb0', skum: '#cfe6df', botten: '#6f9c93',
  gras: '#7db24d', gras2: '#8abd55', gras3: '#6da345', ang: '#97b652', ang2: '#abc565', ang3: '#829f45', skog: '#5b7a40', skog2: '#66874a', skog3: '#4c6838', barr: '#7a7043',
  berg: '#a59f96', berg2: '#b7b2a8', berg3: '#8b857e', spricka: '#6f6a66', lav: '#b8b67a', grus: '#c6ae85', grus2: '#d6c29b', grus3: '#aa9169', stig: '#b89c6a', stig2: '#c8ae7e', stig3: '#9c8154',
  bra: '#b8b2a5', bra2: '#c6c1b5', bra3: '#948d80', bra4: '#6b655a', fru: '#8cc060', fru2: '#9bcc6c', fru3: '#78ac50', jord: '#7b5939', jord2: '#8d6a46', jord3: '#64472d',
  park: '#a9ad68', park2: '#b9b87a', park3: '#a08f5f', aker: '#b5b857', aker2: '#c6c76a', aker3: '#9fa349', vit: '#f6f1e0', gul: '#f2cf4a', lila: '#a583c4', bla: '#5a78c0', rosa: '#eaa6b8',
})) F[k] = rgb(v);

function farg(t, X, Y, upp, ner) {
  const n = h2(X, Y, 3), m = brus(X / 23, Y / 23, 5), f = brus(X / 5, Y / 5, 6), r = raster(X, Y);
  // små tuvor och blommor: en plats per 9 x 8 pixlar
  const cx = Math.floor(X / 9), cy = Math.floor(Y / 8), k = h2(cx, cy, 11), ox = X - cx * 9 - 1 - Math.floor(h2(cx, cy, 12) * 5), oy = Y - cy * 8 - 1 - Math.floor(h2(cx, cy, 13) * 4);
  const tuva = (ox === 0 && oy >= 0 && oy <= 2) || (ox === 2 && oy >= 0 && oy <= 2) || (ox === 1 && oy >= 1 && oy <= 3);
  const blomma = (c, mitt) => ox === 1 && oy === 1 ? mitt : (Math.abs(ox - 1) + Math.abs(oy - 1) === 1 ? c : null);
  switch (t) {
    case 1: { const v = brus(X / 13, Y / 2.6, 21); return v > .8 ? F.djup2 : v < .16 ? F.djup3 : m > .5 + r * .2 ? F.djup : mix(F.djup, F.djup3, .4); }
    case 2: {
      if (upp !== 1 && upp !== 2 && upp !== 9 || ner !== 1 && ner !== 2) return n > .35 ? F.skum : F.grund2;
      const v = brus(X / 10, Y / 2.4, 22); return v > .8 ? F.skum : v > .66 ? F.grund2 : f > .72 ? F.botten : F.grund;
    }
    case 3: if (k < .16 && tuva) return F.gras3; if (k > .985) { const b = blomma(F.vit, F.gul); if (b) return b; } return m + (r - .5) * .22 > .56 ? F.gras2 : f > .76 ? F.gras3 : F.gras;
    case 4: if (k < .62 && tuva) return k < .3 ? F.ang3 : F.ang2; if (k > .9) { const b = blomma(k > .97 ? F.lila : k > .94 ? F.vit : F.gul, F.gul); if (b) return b; } return m + (r - .5) * .3 > .54 ? F.ang2 : f > .7 ? F.ang3 : F.ang;
    case 5: if (k < .3 && tuva) return k < .12 ? F.skog3 : F.skog2; if (k > .986 && ox >= 0 && ox < 2 && oy >= 0 && oy < 2) return F.bla; return m + (r - .5) * .3 > .62 ? F.skog2 : brus(X / 31, Y / 27, 31) + (r - .5) * .25 > .7 ? F.barr : f > .68 ? F.skog3 : F.skog;
    case 6: { const s = Math.abs(brus(X / 17, Y / 11, 33) - .5); if (s < .017) return F.spricka; if (upp !== 6) return F.berg2; if (ner !== 6) return F.berg3; return brus(X / 7, Y / 7, 35) > .77 ? F.lav : m + (r - .5) * .25 > .55 ? F.berg2 : n > .93 ? F.berg3 : F.berg; }
    case 7: return upp !== 7 ? F.grus3 : n > .93 ? F.grus3 : n < .08 ? F.grus2 : m + (r - .5) * .2 > .6 ? F.grus2 : F.grus;
    case 8: return upp !== 8 ? F.stig3 : n > .94 ? F.stig3 : f > .66 ? F.stig2 : F.stig;
    case 9: { if (ner === 1 || ner === 2) return F.bra4; const p = X % 5; if (p === 0) return F.bra3; const pl = h2(Math.floor(X / 5), Math.floor(Y / 41), 41); if (Y % 20 === 3 && p === 2) return F.bra4; return pl > .66 ? F.bra2 : pl < .2 ? mix(F.bra, F.bra3, .3) : n > .95 ? F.bra3 : F.bra; }
    case 10: if (k < .2 && tuva) return F.fru3; if (k > .93) { const b = blomma(k > .97 ? F.rosa : F.vit, F.gul); if (b) return b; } return m + (r - .5) * .25 > .54 ? F.fru2 : F.fru;
    case 11: { const rad = Y % 8; return rad < 2 ? F.jord3 : rad === 4 ? F.jord2 : n > .9 ? F.jord3 : F.jord; }
    case 12: if (k < .2 && tuva) return F.gras3; return f > .72 ? F.park3 : m + (r - .5) * .3 > .55 ? F.park2 : F.park;
    case 13: { if (k < .5 && tuva) return k < .25 ? F.aker3 : F.aker2; if (k > .985) { const b = blomma(F.bla, F.vit); if (b) return b; } const v = brus(X / 40, Y / 5, 44); return v + (r - .5) * .3 > .62 ? F.aker2 : v < .3 ? F.aker3 : F.aker; }
  }
  return F.skog;
}

export function typVid(X, Y) { // vilken sorts mark en pixel visar, med samma ojämna kanter som i malaBit
  const o = markPa(klam(X >> 4, 0, V.W - 1), klam(Y >> 4, 0, V.H - 1)); if (HARD.has(o)) return o;
  const j = markPa(klam((X + (brus(X / 6, Y / 6, 1) - .5) * 13) >> 4, 0, V.W - 1), klam((Y + (brus(X / 6, Y / 6, 2) - .5) * 13) >> 4, 0, V.H - 1)); return HARD.has(j) ? o : j;
}
export function malaBit(bx, by) {
  const N = PX + 2, X0 = bx * PX, Y0 = by * PX, typ = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = X0 + x, Y = Y0 + y - 1, o = markPa(klam(X >> 4, 0, V.W - 1), klam(Y >> 4, 0, V.H - 1));
    let t = o;
    if (!HARD.has(o)) {
      const jx = X + (brus(X / 6, Y / 6, 1) - .5) * 13, jy = Y + (brus(X / 6, Y / 6, 2) - .5) * 13;
      const j = markPa(klam(jx >> 4, 0, V.W - 1), klam(jy >> 4, 0, V.H - 1));
      if (!HARD.has(j)) t = j;
    }
    typ[y * N + x] = t;
  }
  const d = new Uint8ClampedArray(PX * PX * 4), H = V.hojd, W = V.W;
  const lut = (x, y) => { x = klam(x, 1, W - 2); y = klam(y, 1, V.H - 2); return H[(y + 1) * W + x + 1] - H[(y - 1) * W + x - 1]; };
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const X = X0 + x, Y = Y0 + y, i = (y + 1) * N + x, t = typ[i];
    let c = farg(t, X, Y, typ[i - N], typ[i + N]);
    if (t < 3) { // bryggans framkant och skuggan på vattnet
      const a = X >> 4, b = Y >> 4, j = Y & 15; if (j < 10 && markPa(a, b - 1) === 9) c = j < 5 ? (j === 4 ? F.bra4 : ton(F.bra3, X % 23 === 0 ? -.35 : -.12)) : ton(c, -.4); else if ((X & 15) < 5 && markPa(a - 1, b) === 9) c = ton(c, -.35);
    }
    if (t > 2 && t !== 9) {
      const fx = (X - 8) / T, fy = (Y - 8) / T, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy;
      const s = (lut(ix, iy) * (1 - u) + lut(ix + 1, iy) * u) * (1 - v) + (lut(ix, iy + 1) * (1 - u) + lut(ix + 1, iy + 1) * u) * v;
      const st = Math.floor(klam(s / 6, -3, 3) + raster(X, Y));
      if (st) c = ton(c, st * .045);
    }
    const o = (y * PX + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }
  return new ImageData(d, PX, PX);
}
