// Det man gör inne: lägga undan i kylen, frysen och vedboden, och elda.
import { hud } from './hud.js';
import { text, rader } from './text.js';
import { L, brinner, VED_ELD, VED_FAMN, ELD_TID } from './lage.js';
import { ljud } from './ljud.js';
import { GRODOR, FISKAR, ikon } from './saker.js';

const summa = o => Object.values(o).reduce((a, b) => a + b, 0);
const bild = n => { const c = ikon(n); c.className = 'i'; c.style.width = c.style.height = '32px'; return c; };
function lista(o, namn, tomt) {
  const k = Object.keys(o).filter(k => o[k]); if (!k.length) return text(tomt, 2);
  const g = document.createElement('div'); g.className = 'rader'; for (const n of k) g.append(bild(n), text(namn[n].namn, 2), text(o[n], 2)); return g;
}
function flytta(fran, till, slag) { for (const k of slag) if (fran[k]) { till[k] = (till[k] || 0) + fran[k]; fran[k] = 0; } }

function skap(titel, slag, vaska, inne, namn, sak) {
  const har = {}; for (const k of slag) har[k] = vaska[k] || 0; const n = summa(har);
  const val = n ? [[`Lägg in ${n}`, () => { ljud.fx('kyl'); flytta(vaska, inne, slag); skap(titel, slag, vaska, inne, namn, sak); }], ['Stäng']] : [['Stäng']];
  hud.ruta([text(titel, 3), lista(inne, namn, 'Tomt'), ...(n || summa(inne) ? [] : [rader(sak, 2)])], val);
}
export const oppnaKyl = () => ljud.fx('kyl') || skap('Kylskåpet', Object.keys(GRODOR), L.vaska, L.kyl, GRODOR, 'Här lägger du det du skördar');
export const oppnaFrys = () => ljud.fx('kyl') || skap('Frysen', Object.keys(FISKAR).filter(k => k !== 'stovel'), L.fisk, L.frys, FISKAR, 'Här lägger du fisken du fångar');

export function oppnaVedbod(rita) {
  const val = [], ta = Math.min(VED_FAMN - L.ved, L.vedbod); const klar = () => { ljud.fx('ved'); rita(); oppnaVedbod(rita); };
  if (L.ved) val.push([`Lägg in ${L.ved}`, () => { L.vedbod += L.ved; L.ved = 0; klar(); }]); if (ta > 0) val.push([`Ta ${ta}`, () => { L.vedbod -= ta; L.ved += ta; klar(); }]); val.push(['Stäng']);
  const g = document.createElement('div'); g.className = 'rader'; g.append(bild('ved'), text('I vedboden', 2), text(L.vedbod, 2), bild('ved'), text('I famnen', 2), text(L.ved, 2)); hud.ruta([text('Vedboden', 3), g], val);
}
export function elda(nyckel, namn) { // sant om det började brinna
  if (brinner(nyckel)) { hud.rop(`Det brinner fint i ${namn}`, 2000, 'eld'); return false; }
  if (L.ved < VED_ELD) { hud.rop(`Det behövs ${VED_ELD} vedträn. Hämta i vedboden eller hugg i skogen`, 3200, 'eld'); return false; }
  ljud.fx('tand'); L.ved -= VED_ELD; L.eld[nyckel] = L.min + ELD_TID; hud.rop(`Det tar sig i ${namn}`, 2200, 'eld'); return true;
}
