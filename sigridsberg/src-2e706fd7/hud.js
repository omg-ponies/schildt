// Allt som ligger ovanpå spelet: klocka, verktyg, väska, frågor och fisket. Vanlig HTML, egna bokstäver.
import { text, rader } from './text.js';
import { ikon, GRODOR, FISKAR } from './saker.js';
import { kartikon, visaKarta } from './karta.js';
import { L, VERKTYG, klocka, tid, borjaOm } from './lage.js';
const $ = i => document.getElementById(i), NAMN = { hand: 'Handen', spade: 'Spaden', kanna: 'Vattenkannan', spo: 'Fiskespöt', yxa: 'Yxan' };
const bild = (n, k = 3) => { const c = ikon(n); c.className = 'i'; c.style.width = c.style.height = 16 * k + 'px'; return c; };
let forra = '';
export const hud = {
  start() {
    $('hud').hidden = false; $('vaskknapp').append(bild('vaska', 2)); $('vaskknapp').onclick = () => hud.vaska();
    const k = kartikon(); k.className = 'i'; k.style.width = k.style.height = '32px'; $('kartknapp').append(k); $('kartknapp').onclick = () => { $('kartknapp').blur(); hud.karta(); };
    VERKTYG.forEach((v, i) => { const b = document.createElement('button'); b.className = 'tavla'; b.onclick = e => { b.blur(); hud.valj(i, true); }; $('balk').append(b); });
    hud.balk(); hud.klocka();
  },
  valj(i, klick) {
    if (VERKTYG[i] === 'fro' && L.verktyg === i && klick) { const k = Object.keys(GRODOR); L.valtFro = k[(k.indexOf(L.valtFro) + 1) % k.length]; }
    L.verktyg = i; hud.balk(); const v = VERKTYG[i]; hud.rop(v === 'fro' ? GRODOR[L.valtFro].namn + ' (tryck igen för nästa)' : NAMN[v], 1300, 'verktyg');
  },
  balk() {
    [...$('balk').children].forEach((b, i) => {
      const v = VERKTYG[i], fro = v === 'fro'; b.classList.toggle('vald', L.verktyg === i); b.setAttribute('aria-label', fro ? 'Frön' : NAMN[v]);
      const s = text(i + 1, 1, '#a9845a'); s.classList.add('slag'); b.replaceChildren(bild(fro ? 'fro-' + L.valtFro : v, 2), s);
      if (fro) { const a = text(L.fro[L.valtFro] || 0, 2); a.classList.add('antal'); b.append(a); }
    });
  },
  klocka() { const s = L.dag + '|' + klocka(); if (s === forra) return; forra = s; $('klocka').replaceChildren(text('Dag ' + L.dag, 2), text(klocka(), 3)); },
  rop(s, ms = 2600, slag = '') {
    const r = $('rop'); if (slag) r.querySelectorAll(`[data-s="${slag}"]`).forEach(e => e.remove()); while (r.children.length > 2) r.firstChild.remove();
    const d = document.createElement('div'); d.className = 'tavla'; d.dataset.s = slag; d.append(rader(s, 2)); r.append(d); setTimeout(() => d.remove(), ms);
  },
  oppen: () => !$('ruta').hidden,
  ruta(inne, val) {
    tid.stopp = true; const d = document.createElement('div'); d.className = 'tavla'; d.append(...inne); const v = document.createElement('div'); v.className = 'val';
    for (const [s, f] of val) { const b = document.createElement('button'); b.append(text(s, 2)); b.onclick = () => { hud.stang(); f?.(); }; v.append(b); }
    d.append(v); $('ruta').replaceChildren(d); $('ruta').hidden = false; $('ruta').onclick = e => { if (e.target === $('ruta')) hud.stang(); };
  },
  stang() { $('ruta').hidden = true; tid.stopp = false; },
  var: null, // sätts av main.js: ger [scenen ute eller null, [x, y]]
  karta() { const v = hud.var?.(); if (v) visaKarta(...v); },
  vaska() {
    if (hud.oppen()) return hud.stang();
    const g = document.createElement('div'); g.className = 'rader';
    for (const k in L.vaska) if (L.vaska[k]) g.append(bild(k, 2), text(GRODOR[k].namn, 2), text(L.vaska[k], 2));
    if (L.ved) g.append(bild('ved', 2), text('Ved', 2), text(L.ved, 2));
    for (const k in L.fisk) if (L.fisk[k]) g.append(bild(k, 2), text(FISKAR[k].namn, 2), text(L.fisk[k] + (k === 'stovel' ? '' : ' (' + L.rekord[k] + ' cm)'), 2));
    const f = document.createElement('div'); f.className = 'rader'; for (const k in GRODOR) f.append(bild('fro-' + k, 2), text(GRODOR[k].namn, 2), text(L.fro[k] || 0, 2));
    hud.ruta([text('Väskan', 3), g.children.length ? g : text('Inget skördat eller fångat än', 2), text('Frön', 3), f], [['Stäng'], ['Börja om', () => hud.ruta([rader('Börja om från dag 1? Allt sparat försvinner.', 2)], [['Nej'], ['Ja', () => { borjaOm(); location.reload(); }]])]]);
  },
  tips(k, s) { if (L.tips[k]) return; L.tips[k] = 1; hud.rop(s, 5200, 'tips'); }, // sägs bara första gången
  fiske(f) {
    const e = $('fiske'); if (!f) { e.hidden = true; e.replaceChildren(); return; }
    if (e.hidden) { e.hidden = false; const l = document.createElement('div'); l.className = 'lina'; const s = document.createElement('div'); s.className = 'spann'; s.append(document.createElement('i')); const t = document.createElement('div'); t.className = 'tx'; e.replaceChildren(t, l, s); }
    e.classList.toggle('ryck', f.ryck); const t = e.querySelector('.tx'), o = f.ryck ? 'Den drar! Vänta' : 'Tryck och veva in'; if (t.dataset.o !== o) { t.dataset.o = o; t.replaceChildren(text(o, 2)); }
    const l = e.querySelector('.lina'); if (!l.firstChild) l.append(bild('stromming', 2)); l.firstChild.style.left = `calc((100% - 32px) * ${f.avst / 100})`; l.firstChild.style.transform = f.ryck ? `translateX(${Math.sin(performance.now() / 30) * 3}px)` : '';
    e.querySelector('.spann i').style.width = Math.min(100, f.spann) + '%';
  },
};
