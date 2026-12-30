// Gården, precis som den står i paketet. Inget här flyttar eller hittar på något.
import { T } from './bas.js';
export const V = { W: 0, H: 0, mark: null, syn: null, hinder: null, hojd: null, objekt: null, sorter: null, fordon: new Map(), dorrar: new Map() };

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
  for (const b of objekt.hus) for (const d of b.dorrar) V.dorrar.set(d.ruta[1] * W + d.ruta[0], { hus: b, dorr: d });
  V.syn = utanFlackar(W, H); satFordon({});
}
// Enstaka skogsrutor mitt i gräset är brus i underlaget. De ritas som gräset runt om, men V.mark ändras inte.
function utanFlackar(W, H) {
  const s = V.mark.slice(), sett = new Uint8Array(W * H), GRAS = [3, 4, 10, 12, 13];
  for (let i = 0; i < W * H; i++) if (V.mark[i] === 5 && !sett[i]) {
    const flack = [i], runt = {}; sett[i] = 1;
    for (let k = 0; k < flack.length; k++) { const x = flack[k] % W, y = flack[k] / W | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; if (V.mark[j] === 5) { if (!sett[j]) { sett[j] = 1; flack.push(j); } } else runt[V.mark[j]] = (runt[V.mark[j]] || 0) + 1; } }
    const m = +Object.keys(runt).sort((a, b) => runt[b] - runt[a])[0]; if (flack.length <= 6 && GRAS.includes(m)) for (const j of flack) s[j] = m;
  }
  return s;
}
// Fordonen ligger inte i hinderlagret, men man går inte rakt igenom dem. lagen = [x, y, vinkel] i pixlar för dem som har flyttats, utom = det man själv kör.
// Rutan utanför en dörr räknas aldrig som upptagen, så att man alltid kommer ut.
export function fordonsrutor(f, p) {
  const ut = [], fx = p ? p[0] / T - .5 : f.x, fy = p ? p[1] / T - .5 : f.y, a = p ? p[2] : (f.riktning_grader - 90) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), X = Math.round(fx), Y = Math.round(fy);
  for (let y = Y - 4; y < Y + 5; y++) for (let x = X - 4; x < X + 5; x++) {
    const u = (x - fx) * dx + (y - fy) * dy, v = (y - fy) * dx - (x - fx) * dy;
    if (x === X && y === Y || Math.abs(u) <= f.langd_m / 2 - .3 && Math.abs(v) <= f.bredd_m / 2 - .1) ut.push(y * V.W + x);
  } return ut;
}
export function satFordon(lagen, utom) { // utom: ett id eller flera
  const W = V.W, dorr = new Set(V.objekt.hus.flatMap(h => h.dorrar.map(d => d.utanfor[1] * W + d.utanfor[0]))); V.fordon.clear();
  const bort = [].concat(utom); for (const f of V.objekt.foremal) if (f.typ === 'fordon' && !bort.includes(f.id)) for (const k of fordonsrutor(f, lagen[f.id])) if (!dorr.has(k)) V.fordon.set(k, f.id);
}
// Webbversionen har inga planlösningar. Då går man inte in, och man sover vid Huvudhusets dörr.
export const harInne = h => !!h.planlosningar?.length;
export const markPa = (x, y) => x < 0 || y < 0 || x >= V.W || y >= V.H ? 0 : V.mark[y * V.W + x];
export const synPa = (x, y) => x < 0 || y < 0 || x >= V.W || y >= V.H ? 0 : V.syn[y * V.W + x]; // marken som den ritas
export const hinderPa = (x, y) => x < 0 || y < 0 || x >= V.W || y >= V.H ? 0 : V.hinder[y * V.W + x];
export function fri(x, y) {
  if (x < 0 || y < 0 || x >= V.W || y >= V.H) return false;
  const i = y * V.W + x, h = V.hinder[i];
  return V.sorter[V.mark[i]].gangbar && (h === 0 || V.sorter[h].gangbar) && !V.fordon.has(i) && i !== V.grill;
}
export const dorrPa = (x, y) => V.dorrar.get(y * V.W + x);
export const arAker = (x, y) => { const m = markPa(x, y); return (m === 13 || m === 11) && hinderPa(x, y) === 0; };
export const arVatten = (x, y) => { const m = markPa(x, y); return (m === 1 || m === 2); };
