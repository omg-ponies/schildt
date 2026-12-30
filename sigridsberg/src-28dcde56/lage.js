// Spelets läge: dag, klocka, väska, åkrar och var man står. Sparas hela tiden i webbläsaren (localStorage).
import { GRODOR } from './saker.js';
import { vader, regnarSen } from './vader.js';
const NYCKEL = 'sigridsberg-spel-2', FORRA = 'sigridsberg-spel-1', FLIK = 'sigridsberg-flik', JAG = Math.random().toString(36).slice(2); // flikar med det gamla spelet skriver under FORRA och kommer inte åt NYCKEL
export const VERKTYG = ['hand', 'spade', 'fro', 'kanna', 'spo', 'yxa'];
export const VED_FAMN = 15, VED_ELD = 3, ELD_TID = 300; // vedträn man orkar bära, vedträn per brasa, minuter den brinner
export const GRAS_VAXER = 7; // dagar tills klippt gräs har vuxit upp igen
export const VAXER = { planta: 3, klar: 8 }; // dagar tills ett fällt träd syns igen, och tills det är stort
const nytt = () => ({ dag: 1, min: 6 * 60 + 30, fro: { radisa: 15, morot: 15, potatis: 10, rag: 20 }, valtFro: 'radisa', vaska: {}, kyl: {}, fisk: {}, frys: {}, rekord: {}, ved: 0, vedbod: 12, eld: {}, falt: {}, tips: {}, akrar: {}, verktyg: 0, fordon: {}, kor: null, slap: false, klippt: {}, stockar: [], lass: [], bad: 0, varm: 0, ork: 80, mat: {} });
export const L = nytt();
export const tid = { stopp: false };
// Bara fliken som öppnades sist får spara. De andra stannar, annars skriver en gammal flik över det man har gjort sedan dess.
export const flik = { last: false, stanna: null };
const minFlik = () => { const f = localStorage.getItem(FLIK); if (f && f !== JAG && !flik.last) { flik.last = true; flik.stanna?.(); } return !flik.last; };
addEventListener('storage', e => { if (e.key === FLIK) try { minFlik(); } catch { } });
export function ladda() { try { localStorage.setItem(FLIK, JAG); } catch { } try { const s = JSON.parse(localStorage.getItem(NYCKEL) || localStorage.getItem(FORRA)); if (s?.dag) { Object.assign(L, nytt(), s); for (const k in L.fangst) { L.fisk[k] = L.fangst[k].n; L.rekord[k] = L.fangst[k].cm; } delete L.fangst; return true; } } catch { } return false; }
// hamta: scenen man är i säger var man står.
export const plats = { hamta: null };
export function spara() { if (plats.hamta) L.plats = plats.hamta(); try { if (!minFlik()) return false; localStorage.setItem(NYCKEL, JSON.stringify(L)); return true; } catch { return false; } }
export const TAKT = 1.45; // spelminuter per sekund: en dag är ungefär 13 minuter
export function tick(dt) { if (!tid.stopp) { L.min += dt * TAKT; L.ork = Math.max(0, L.ork - dt * TAKT * .04); } return L.min >= 26 * 60; }
export const klocka = () => { const m = Math.floor(L.min / 10) * 10 % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
export function nyDag() {
  if (regnarSen()) for (const k in L.akrar) L.akrar[k].v = 1; // det regnade medan man sov
  L.dag++; L.min = 6 * 60; L.eld = {}; L.kor = null; L.bad = L.varm = 0; L.ork = Math.max(65, L.ork);
  for (const k in L.klippt) if (L.dag - (L.klippt[k] >> 1) >= GRAS_VAXER) delete L.klippt[k];
  for (const k in L.falt) if (L.dag - L.falt[k] >= VAXER.klar) delete L.falt[k];
  for (const k in L.akrar) { const r = L.akrar[k]; if (r.g && r.v && r.d < GRODOR[r.g].dagar) r.d++; r.v = 0; }
}
export const brinner = k => (L.eld[k] || 0) > L.min;
export const steg = r => { const n = GRODOR[r.g].dagar; return r.d >= n ? 3 : Math.min(2, Math.floor(r.d / n * 3)); };

// färgen som läggs över världen, efter klockan
const LJUS = [[0, 52, 62, 128], [270, 60, 72, 138], [330, 150, 130, 160], [390, 255, 214, 178], [480, 255, 250, 236], [600, 255, 255, 255], [1050, 255, 255, 255], [1170, 255, 240, 214], [1260, 250, 190, 160], [1320, 160, 116, 150], [1400, 86, 88, 150], [1500, 52, 62, 128], [1700, 52, 62, 128]];
export function ljus() {
  const m = L.min; let i = 1; while (i < LJUS.length - 1 && LJUS[i][0] < m) i++;
  const a = LJUS[i - 1], b = LJUS[i], t = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))), w = vader(), f = k => Math.round((a[k] + (b[k] - a[k]) * t) * (1 - w.moln * [0, .3, .23, .13][k])); // molnen gör dagen gråare
  return { r: f(1), g: f(2), b: f(3), hex: f(1) << 16 | f(2) << 8 | f(3), morker: Math.max(w.moln * .3, Math.min(1, (175 - (f(1) + f(2) + f(3)) / 3) / 85)) };
}
