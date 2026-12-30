// Små hjälpmedel som allt ritande bygger på.
export const T = 16;

export function h2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1440662683) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 1911520717);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function brus(x, y, s = 0) {
  const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h2(X, Y, s), b = h2(X + 1, Y, s), c = h2(X, Y + 1, s), d = h2(X + 1, Y + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const minne = new Map();
export function rgb(h) {
  if (Array.isArray(h)) return h;
  let v = minne.get(h);
  if (!v) { const n = parseInt(h.slice(1), 16); v = [n >> 16, n >> 8 & 255, n & 255]; minne.set(h, v); }
  return v;
}
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const ton = (a, k) => k < 0 ? mix(a, '#1c1430', -k) : mix(a, '#fff2c8', k);
export const klam = (v, a, b) => v < a ? a : v > b ? b : v;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const raster = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;

// En bild man målar pixel för pixel.
export class Bild {
  constructor(w, h) { this.w = w = Math.ceil(w); this.h = h = Math.ceil(h); this.d = new Uint8ClampedArray(w * h * 4); }
  p(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return;
    c = rgb(c); const i = (y * this.w + x) * 4, d = this.d;
    if (a < 255 && d[i + 3]) { const k = a / 255; d[i] += (c[0] - d[i]) * k; d[i + 1] += (c[1] - d[i + 1]) * k; d[i + 2] += (c[2] - d[i + 2]) * k; return; }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a;
  }
  a(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  r(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, typeof c === 'function' ? c(i, j) : c, a); return this; }
  oval(cx, cy, rx, ry, c, a) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v <= 1) this.p(x, y, typeof c === 'function' ? c(u, v, x, y) : c, a);
    } return this;
  }
  l(x0, y0, x1, y1, c, tj = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) this.r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), tj, tj, c);
    return this;
  }
  // rader av tecken, ett tecken per pixel
  m(x, y, rader, farg) { rader.forEach((r, j) => [...r].forEach((t, i) => farg[t] && this.p(x + i, y + j, farg[t]))); return this; }
  kant(c) { // mörk kontur runt det som är målat
    const ut = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++)
      if (!this.a(x, y) && (this.a(x - 1, y) > 200 || this.a(x + 1, y) > 200 || this.a(x, y - 1) > 200 || this.a(x, y + 1) > 200)) ut.push(x, y);
    for (let i = 0; i < ut.length; i += 2) this.p(ut[i], ut[i + 1], c);
    return this;
  }
  duk() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return c;
  }
}

// Oregelbundna stenar: ger [avstånd till fogen, stenens tal] för en punkt.
export function stenar(x, y, s, st = 5) {
  const X = Math.floor(x / st), Y = Math.floor(y / st); let a = 1e9, b = 1e9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = (X + i + .15 + h2(X + i, Y + j, s) * .7) * st, v = (Y + j + .15 + h2(X + i, Y + j, s + 1) * .7) * st, d = Math.hypot((x - u) * .82, y - v); if (d < a) { b = a; a = d; id = h2(X + i, Y + j, s + 2); } else if (d < b) b = d; }
  return [b - a, id];
}
