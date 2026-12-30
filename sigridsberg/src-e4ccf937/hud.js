// Allt som ligger ovanpå spelet: klocka, verktyg, väska, frågor och fisket. Vanlig HTML, egna bokstäver.
import { Bild } from './bas.js';
import { text, rader } from './text.js';
import { ikon, GRODOR, FISKAR } from './saker.js';
import { kartikon, visaKarta } from './karta.js';
import { L, VERKTYG, klocka, tid } from './lage.js';
import { ljud } from './ljud.js';
import { matIVaskan } from './mat.js';
const $ = i => document.getElementById(i), NAMN = { hand: 'Handen', spade: 'Spaden', kanna: 'Vattenkannan', spo: 'Fiskespöt', yxa: 'Yxan' };
const bild = (n, k = 3) => { const c = ikon(n); c.className = 'i'; c.style.width = c.style.height = 16 * k + 'px'; return c; };
const hogtalare = pa => { const b = new Bild(16, 16), k = '#5a3822'; b.r(2, 6, 3, 5, k); for (let i = 0; i < 4; i++) b.r(5 + i, 5 - i, 1, 7 + i * 2, k); if (pa) { b.m(10, 3, ['..x..', 'x..x.', '.x..x', '.x..x', '.x..x', '.x..x', '.x..x', '.x..x', 'x..x.', '..x..'], { x: '#2f7f9c' }); } else { b.l(10, 6, 14, 10, '#c23b30'); b.l(14, 6, 10, 10, '#c23b30'); } return b.duk(); };
let forra = '';
export const hud = {
  start() {
    $('hud').hidden = false; $('vaskknapp').append(bild('vaska', 2)); $('vaskknapp').onclick = () => hud.vaska();
    const k = kartikon(); k.className = 'i'; k.style.width = k.style.height = '32px'; $('kartknapp').append(k); $('kartknapp').onclick = () => { $('kartknapp').blur(); hud.karta(); };
    const h = $('ljudknapp'), rita = () => { const b = hogtalare(ljud.pa); b.className = 'i'; b.style.width = b.style.height = '32px'; h.replaceChildren(b); h.setAttribute('aria-label', ljud.pa ? 'Stäng av ljudet' : 'Sätt på ljudet'); }; rita(); h.onclick = () => { h.blur(); hud.rop(ljud.vaxla() ? 'Ljudet är på' : 'Ljudet är av', 1400, 'ljud'); rita(); }; ljud.borja();
    VERKTYG.forEach((v, i) => { const b = document.createElement('button'); b.className = 'tavla'; b.onclick = e => { b.blur(); hud.valj(i, true); }; $('balk').append(b); });
    hud.balk(); hud.klocka();
  },
  valj(i, klick) {
    if (VERKTYG[i] === 'fro' && L.verktyg === i && klick) { const k = Object.keys(GRODOR); L.valtFro = k[(k.indexOf(L.valtFro) + 1) % k.length]; }
    ljud.fx('klick'); L.verktyg = i; hud.balk(); const v = VERKTYG[i]; hud.rop(v === 'fro' ? GRODOR[L.valtFro].namn + ' (tryck igen för nästa)' : NAMN[v], 1300, 'verktyg');
  },
  balk() {
    [...$('balk').children].forEach((b, i) => {
      const v = VERKTYG[i], fro = v === 'fro'; b.classList.toggle('vald', L.verktyg === i); b.setAttribute('aria-label', fro ? 'Frön' : NAMN[v]);
      const s = text(i + 1, 1, '#a9845a'); s.classList.add('slag'); b.replaceChildren(bild(fro ? 'fro-' + L.valtFro : v, 2), s);
      if (fro) { const a = text(L.fro[L.valtFro] || 0, 2); a.classList.add('antal'); b.append(a); }
    });
  },
  klocka() {
    const o = Math.round(L.ork / 4) * 4, s = L.dag + '|' + klocka() + o; if (s === forra) return; forra = s; const m = document.createElement('div'), i = document.createElement('i'); m.className = 'ork'; m.setAttribute('role', 'img'); m.setAttribute('aria-label', `Ork ${o} av 100`);
    i.style.width = Math.max(4, o) + '%'; i.style.background = o < 12 ? '#c23b30' : o < 30 ? '#e0913a' : '#6f9a45'; m.append(i); $('klocka').replaceChildren(text('Dag ' + L.dag, 2), text(klocka(), 3), m);
  },
  rop(s, ms = 2600, slag = '') {
    const r = $('rop'); if (slag) r.querySelectorAll(`[data-s="${slag}"]`).forEach(e => e.remove()); while (r.children.length > 2) r.firstChild.remove();
    const d = document.createElement('div'); d.className = 'tavla'; d.dataset.s = slag; d.append(rader(s, 2)); r.append(d); setTimeout(() => d.remove(), ms);
  },
  oppen: () => !$('ruta').hidden,
  ruta(inne, val) { if (hud.fast) return;
    tid.stopp = true; const d = document.createElement('div'); d.className = 'tavla'; d.append(...inne); const v = document.createElement('div'); v.className = 'val';
    for (const [s, f] of val) { const b = document.createElement('button'); b.append(text(s, 2)); b.onclick = () => { ljud.fx('klick'); hud.stang(); f?.(); }; v.append(b); }
    d.append(v); $('ruta').replaceChildren(d); $('ruta').hidden = false; $('ruta').onclick = e => { if (e.target === $('ruta')) hud.stang(); };
  },
  stang() { if (hud.fast) return; $('ruta').hidden = true; tid.stopp = false; },
  var: null, // sätts av main.js: ger [scenen ute eller null, [x, y]]
  karta() { const v = hud.var?.(); if (v) visaKarta(...v); },
  vaska() {
    if (hud.oppen()) return hud.stang();
    const g = document.createElement('div'); g.className = 'rader';
    for (const k in L.vaska) if (L.vaska[k]) g.append(bild(k, 2), text(GRODOR[k].namn, 2), text(L.vaska[k], 2));
    if (L.ved) g.append(bild('ved', 2), text('Ved', 2), text(L.ved, 2));
    for (const k in L.fisk) if (L.fisk[k]) g.append(bild(k, 2), text(FISKAR[k].namn, 2), text(L.fisk[k] + (k === 'stovel' ? '' : ' (' + L.rekord[k] + ' cm)'), 2));
    const val = []; matIVaskan(g, val); const f = document.createElement('div'); f.className = 'rader'; for (const k in GRODOR) f.append(bild('fro-' + k, 2), text(GRODOR[k].namn, 2), text(L.fro[k] || 0, 2));
    hud.ruta([text('Väskan', 3), g.children.length ? g : text('Inget skördat eller fångat än', 2), text('Frön', 3), f], [...val, ['Stäng']]);
  },
  // Medan man kör byts verktygen mot en knapp för att kliva av. andel = klippt gräs i procent, -1 = klipper inte, null = har klivit av.
  kor(andel, av) {
    const e = $('korning'); if (andel === null) { e.hidden = true; $('balk').hidden = false; return; } if (av) { $('balk').hidden = true; e.hidden = false; const b = document.createElement('button'), t = document.createElement('div'); b.className = t.className = 'tavla'; b.append(text('Kliv av', 3)); b.onclick = () => { b.blur(); av(); }; e.replaceChildren(t, b); e.dataset.o = ''; }
    if (e.dataset.o === String(andel)) return; e.dataset.o = andel; const t = e.firstChild; t.hidden = andel < 0; if (andel >= 0) t.replaceChildren(text(`Klippt ${andel} %`, 2)); },
  tips(k, s) { if (L.tips[k]) return; L.tips[k] = 1; hud.rop(s, 5200, 'tips'); }, // sägs bara första gången
  fiske(f) {
    const e = $('fiske'); if (!f) { e.hidden = true; e.replaceChildren(); return; }
    if (e.hidden) { e.hidden = false; const l = document.createElement('div'); l.className = 'lina'; const s = document.createElement('div'); s.className = 'spann'; s.append(document.createElement('i')); const t = document.createElement('div'); t.className = 'tx'; e.replaceChildren(t, l, s); }
    e.classList.toggle('ryck', f.ryck); const t = e.querySelector('.tx'), o = f.ryck ? 'Den drar! Vänta' : 'Tryck och veva in'; if (t.dataset.o !== o) { t.dataset.o = o; t.replaceChildren(text(o, 2)); }
    const l = e.querySelector('.lina'); if (!l.firstChild) l.append(bild('stromming', 2)); l.firstChild.style.left = `calc((100% - 32px) * ${f.avst / 100})`; l.firstChild.style.transform = f.ryck ? `translateX(${Math.sin(performance.now() / 30) * 3}px)` : '';
    e.querySelector('.spann i').style.width = Math.min(100, f.spann) + '%';
  },
};
