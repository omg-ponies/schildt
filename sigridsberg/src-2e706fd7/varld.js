// Gården, precis som den står i paketet. Inget här flyttar eller hittar på något.
import { T } from './bas.js';
export const V = { W: 0, H: 0, mark: null, hinder: null, hojd: null, objekt: null, sorter: null, fordon: new Set(), dorrar: new Map() };

export function lasVarld(karta, tabell, objekt) {
  const W = V.W = karta.width, H = V.H = karta.height;
  const lager = n => { const a = new Uint8Array(W * H), d = karta.getLayer(n).data; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = Math.max(0, d[y][x].index); return a; };
  V.mark = lager('mark'); V.hinder = lager('hinder'); V.objekt = objekt; V.sorter = tabell.rutsorter;
  // höjden slätas en aning så att sluttningarna syns som mjuka skuggor
  const r = tabell.hojd_dm, h = V.hojd = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const v = r[y + j]?.[x + i]; if (v != null) { s += v; n++; } }
    h[y * W + x] = n ? s / n : 0;
  }
  // fordonen ligger inte i hinderlagret, men man går inte rakt igenom dem
  for (const f of objekt.foremal) if (f.typ === 'fordon') {
    const a = f.riktning_grader * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    for (let y = f.y - 4; y < f.y + 5; y++) for (let x = f.x - 4; x < f.x + 5; x++) {
      const u = (x - f.x) * dx + (y - f.y) * dy, v = -(x - f.x) * dy + (y - f.y) * dx;
      if (Math.abs(u) <= f.langd_m / 2 - .3 && Math.abs(v) <= f.bredd_m / 2 - .1) V.fordon.add(y * W + x);
    }
  }
  for (const b of objekt.hus) for (const d of b.dorrar) V.dorrar.set(d.ruta[1] * W + d.ruta[0], { hus: b, dorr: d });
}
// Webbversionen har inga planlösningar. Då går man inte in, och man sover vid Huvudhusets dörr.
export const harInne = h => !!h.planlosningar?.length;
export const markPa = (x, y) => x < 0 || y < 0 || x >= V.W || y >= V.H ? 0 : V.mark[y * V.W + x];
export const hinderPa = (x, y) => x < 0 || y < 0 || x >= V.W || y >= V.H ? 0 : V.hinder[y * V.W + x];
export function fri(x, y) {
  if (x < 0 || y < 0 || x >= V.W || y >= V.H) return false;
  const i = y * V.W + x, h = V.hinder[i];
  return V.sorter[V.mark[i]].gangbar && (h === 0 || V.sorter[h].gangbar) && !V.fordon.has(i);
}
export const dorrPa = (x, y) => V.dorrar.get(y * V.W + x);
export const arAker = (x, y) => { const m = markPa(x, y); return (m === 13 || m === 11) && hinderPa(x, y) === 0; };
export const arVatten = (x, y) => { const m = markPa(x, y); return (m === 1 || m === 2); };
