// Kartan över hela gården. Tryck på ett hus eller en plats, så går gubben dit.
import { Bild, h2 } from './bas.js';
import { V, fri, synPa as markPa, hinderPa } from './varld.js';
import { text } from './text.js';
import { hud } from './hud.js';
import { T } from './bas.js';
import { L } from './lage.js';
import { ritaFordon } from './kora.js';

const SIDA = { B01: 'v', B05: 'v', B07: 'v', B09: 'v' }; // namnen som får plats bäst till vänster om huset
const TRAD = { gran: '#2f5138', tall: '#3d6040' };
let bild = null;

export const kartikon = () => new Bild(16, 16).r(1, 2, 14, 12, '#5a3822').r(2, 3, 12, 10, (i, j) => (i === 4 || i === 8) ? '#b99a63' : j < 3 ? '#5b9cb0' : '#8abd55')
  .r(4, 7, 3, 2, '#b4472f').r(10, 9, 2, 2, '#b4472f').l(8, 12, 9, 6, '#f1dfb6').duk();

function mala() { // två pixlar per meter
  const b = new Bild(V.W * 2, V.H * 2);
  for (let y = 0; y < V.H * 2; y++) for (let x = 0; x < V.W * 2; x++) {
    const a = x >> 1, c = y >> 1, h = hinderPa(a, c), s = V.sorter[h === 21 || h === 22 || h === 23 ? h : markPa(a, c)];
    b.p(x, y, s.farg); if (h2(x, y, 51) > .8) b.p(x, y, '#1c2a20', 18);
  }
  for (const t of V.objekt.trad) b.oval(t.x * 2 + 1, t.y * 2, 2.2, 2.2, TRAD[t.art] || '#4e7a38');
  for (const h of V.objekt.hus) {
    for (let y = -1; y <= h.h * 2; y++) for (let x = -1; x <= h.w * 2; x++) {
      const inne = (i, j) => i >= 0 && j >= 0 && i < h.w * 2 && j < h.h * 2 && [20, 27].includes(hinderPa(h.x + (i >> 1), h.y + (j >> 1)));
      if (inne(x, y)) b.p(h.x * 2 + x, h.y * 2 + y, h.farger.tak); else if (inne(x - 1, y) || inne(x + 1, y) || inne(x, y - 1) || inne(x, y + 1)) b.p(h.x * 2 + x, h.y * 2 + y, '#3a1c18');
    }
  }
  return b.duk();
}
const mitt = h => [h.x + h.w / 2, h.y + h.h / 2];

export function visaKarta(ute, har) { // har = [x, y] där man är, ute = scenen, eller null när man är inne
  if (hud.oppen()) return hud.stang();
  const s = Math.max(.8, Math.min((innerWidth - 56) / V.W, (innerHeight - 150) / V.H, 4)), k = document.createElement('div'); k.className = 'kartan'; k.style.width = V.W * s + 'px'; k.style.height = V.H * s + 'px';
  bild ||= mala(); bild.setAttribute('role', 'img'); bild.setAttribute('aria-label', 'Karta över gården'); k.append(bild);
  const ga = (x, y) => { hud.stang(); if (!ute) return hud.rop('Gå ut först', 1800, 'karta'); ute.gaLangt(x, y); };
  for (const h of V.objekt.hus) {
    const b = document.createElement('button'), v = SIDA[h.id] === 'v', [, y] = mitt(h); b.append(text(h.namn, s > 1.4 ? 2 : 1, '#fff6d8')); b.style.top = y * s + 'px'; b.style[v ? 'right' : 'left'] = (v ? V.W - h.x + 1 : h.x + h.w + 1) * s + 'px';
    b.onclick = e => { e.stopPropagation(); const d = h.dorrar[0]?.utanfor || [h.x + 1, h.y + h.h]; ga(...d); }; k.append(b);
  }
  for (const f of V.objekt.foremal) if (['K01', 'K02', 'K04'].includes(f.id) && L.kor !== f.id) { const l = L.fordon[f.id], c = ritaFordon(f.id, 2); c.className = 'i ford'; if (f.id === 'K02') { c.style.width = c.style.height = '39px'; c.style.margin = '-24px -19px'; } c.style.left = (l ? l[0] / T : f.x + .5) * s + 'px'; c.style.top = (l ? l[1] / T : f.y + .5) * s + 'px'; k.append(c); }
  const p = document.createElement('i'); p.style.left = (har[0] + .5) * s + 'px'; p.style.top = (har[1] + .5) * s + 'px'; k.append(p);
  k.onclick = e => {
    const r = k.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / s), y = Math.floor((e.clientY - r.top) / s);
    const h = V.objekt.hus.find(h => x >= h.x - 1 && x <= h.x + h.w && y >= h.y - 1 && y <= h.y + h.h); if (h) return ga(...(h.dorrar[0]?.utanfor || [h.x + 1, h.y + h.h]));
    let m = null; for (let c = -6; c <= 6; c++) for (let a = -6; a <= 6; a++) if (fri(x + a, y + c) && (!m || Math.hypot(a, c) < m[2])) m = [x + a, y + c, Math.hypot(a, c)]; if (m) ga(m[0], m[1]);
  };
  hud.ruta([k], [['Stäng']]);
}
