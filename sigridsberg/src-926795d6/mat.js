// Orken och maten. Orken sjunker av tid och arbete och fylls på av mat och sömn. Tar den slut går man långsammare, men inget slutar fungera.
import { L } from './lage.js';
import { hud } from './hud.js';
import { text, rader } from './text.js';
import { ljud } from './ljud.js';
import { FISKAR, ikon } from './saker.js';
export const RATTER = {
  fiskpotatis: { namn: 'Stekt fisk med potatis', av: { fisk: 1, potatis: 2 }, ger: 60 }, fisksoppa: { namn: 'Fisksoppa', av: { fisk: 1, potatis: 1, morot: 1 }, ger: 55 },
  gryta: { namn: 'Rotfruktsgryta', av: { morot: 2, potatis: 1 }, ger: 40 }, brod: { namn: 'Rågbröd', av: { rag: 3 }, ger: 35 }, macka: { namn: 'Rågmacka med rädisor', av: { rag: 1, radisa: 2 }, ger: 30 },
  grillfisk: { namn: 'Grillad fisk', av: { fisk: 1 }, ger: 45, grill: true }, grillfat: { namn: 'Grillad fisk och rotfrukter', av: { fisk: 1, potatis: 1, morot: 1 }, ger: 70, grill: true },
};
let sagt = 0;
export function trottna(n) {
  L.ork = Math.max(0, L.ork - n); const niva = L.ork < 12 ? 2 : L.ork < 30 ? 1 : 0; if (niva > sagt && !hud.oppen()) hud.rop(niva === 2 ? 'Du är trött och går långsammare. Ät något' : 'Du börjar bli hungrig. Laga mat på vedspisen', 3600, 'ork'); sagt = niva;
}
export const fartAv = () => L.ork < 12 ? .72 : L.ork > 75 ? 1.12 : 1;
const fiskar = () => Object.keys(FISKAR).filter(k => k !== 'stovel'), forrad = k => k === 'fisk' ? fiskar().flatMap(f => [[L.fisk, f], [L.frys, f]]) : [[L.vaska, k], [L.kyl, k]];
const har = k => forrad(k).reduce((s, [o, n]) => s + (o[n] || 0), 0);
function ta(k, n) { while (n-- > 0) { const [o, f] = forrad(k).filter(([o, f]) => o[f]).sort((a, b) => b[0][b[1]] - a[0][a[1]])[0]; o[f]--; } } // tar av det man har mest av
const bild = (n, px) => { const c = ikon(n); c.className = 'i'; c.style.width = c.style.height = px + 'px'; return c; };
export function kokbok(laga, grill = false) { // laga(id) sätter i gång spisen eller grillen
  const g = document.createElement('div'); g.className = 'ratter';
  for (const id in RATTER) if (!!RATTER[id].grill === grill) {
    const r = RATTER[id], b = document.createElement('button'), t = document.createElement('div'), a = document.createElement('div'); let gar = true; a.className = 'av';
    for (const k in r.av) { const nog = har(k) >= r.av[k]; if (!nog) gar = false; a.append(bild(k === 'fisk' ? 'abborre' : k, 16), text(`${Math.min(har(k), r.av[k])}/${r.av[k]}`, 2, nog ? '#4d6b32' : '#b4412e')); }
    t.append(text(r.namn, 2), a); b.append(bild('ratt-' + id, 32), t); b.disabled = !gar; b.setAttribute('aria-label', r.namn); b.onclick = () => { hud.stang(); for (const k in r.av) ta(k, r.av[k]); laga(id); }; g.append(b);
  }
  hud.ruta([text(grill ? 'Vad ska vi grilla?' : 'Vad ska vi laga?', 2), g, ...(grill && !har('fisk') ? [rader('Fiska från bryggan först, eller hämta fisk i frysen', 2)] : [])], [['Stäng']]);
}
export function servera(id) { const r = RATTER[id]; ljud.fx('fangst'); hud.ruta([text(r.namn, 2), bild('ratt-' + id, 96)], [['Ät nu', () => at(id)], ['Ta med', () => { L.mat[id] = (L.mat[id] || 0) + 1; hud.rop('Maten ligger i väskan', 2200, 'ork'); }]]); }
export function at(id) { L.ork = Math.min(100, L.ork + RATTER[id].ger); L.min += 15; sagt = 0; ljud.fx('at'); hud.klocka(); hud.rop(L.ork > 90 ? 'Mätt och glad!' : 'Det var gott!', 2200, 'ork'); }
export function matIVaskan(g, val) { for (const id in L.mat) if (L.mat[id]) { g.append(bild('ratt-' + id, 32), text(RATTER[id].namn, 2), text(L.mat[id], 2)); val.push([Object.values(L.mat).filter(Boolean).length > 1 ? 'Ät ' + RATTER[id].namn.split(' ')[0].toLowerCase() + ({ fiskpotatis: ' fisk', grillfisk: ' fisk', grillfat: ' fisk och rotfrukter' }[id] || '') : 'Ät', () => { L.mat[id]--; at(id); }]); } }
