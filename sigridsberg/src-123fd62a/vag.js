// Hittar vägen mellan två rutor (A*), utan att skära hörn.
export function hittaVag(fri, x0, y0, x1, y1, W, H, max = 45000) {
  if (!fri(x1, y1)) return null; if (x0 === x1 && y0 === y1) return [];
  const N = W * H, g = new Float32Array(N).fill(1e9), fran = new Int32Array(N).fill(-1), klar = new Uint8Array(N), hog = [];
  const lagg = (i, f) => { let k = hog.length; hog.push([f, i]); while (k) { const p = k - 1 >> 1; if (hog[p][0] <= f) break;[hog[p], hog[k]] = [hog[k], hog[p]]; k = p; } };
  const ta = () => { const r = hog[0], s = hog.pop(); if (hog.length) { hog[0] = s; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= hog.length) break; if (c + 1 < hog.length && hog[c + 1][0] < hog[c][0]) c++; if (hog[c][0] >= hog[k][0]) break;[hog[c], hog[k]] = [hog[k], hog[c]]; k = c; } } return r; };
  const uppsk = (x, y) => { const a = Math.abs(x - x1), b = Math.abs(y - y1); return Math.max(a, b) + .414 * Math.min(a, b); };
  const s = y0 * W + x0, m = y1 * W + x1; g[s] = 0; lagg(s, uppsk(x0, y0)); let n = 0;
  while (hog.length && n++ < max) {
    const i = ta()[1]; if (klar[i]) continue; klar[i] = 1; if (i === m) { const v = []; for (let k = m; k !== s; k = fran[k]) v.push([k % W, k / W | 0]); return v.reverse(); }
    const x = i % W, y = i / W | 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) {
      const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= W || Y >= H || !fri(X, Y) || a && b && (!fri(x, Y) || !fri(X, y))) continue;
      const k = Y * W + X, c = g[i] + (a && b ? 1.414 : 1); if (c < g[k]) { g[k] = c; fran[k] = i; lagg(k, c + uppsk(X, Y)); }
    }
  } return null;
}
