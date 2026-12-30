// Stockar: ett fällt träd blir en stock på marken. Man bär den till timmervagnen, kör lasset till Snickarboden och hugger det till ved där.
// L.stockar = [[x, y, håll, bark, vedträn]] i pixlar, L.lass = [[bark, vedträn]] på vagnen.
import { T, Bild, h2, ton, brus } from './bas.js';
import { V, fri } from './varld.js';
import { L, VED_FAMN } from './lage.js';
import { hud } from './hud.js';
import { text, rader } from './text.js';
import { ljud } from './ljud.js';
import { trottna } from './mat.js';
export const FULLT = 6, BARK = { t: '#9a5f3e', g: '#6f5545', b: '#e4e0d4' };
export const barkPa = art => art === 'bjork' || art === 'asp' ? 'b' : art === 'gran' || art === 'en' ? 'g' : 't';
export const barkfarg = (k, a, b) => k === 'b' ? (h2(a >> 1, b, 5) > .84 ? '#3f3a38' : ton(BARK.b, b > 1 ? -.16 : 0)) : ton(BARK[k], (brus(a / 3, b * 1.7, 4) - .5) * .5);
const langd = n => 22 + n * 3;
function malaStock(k, n) { const l = langd(n), b = new Bild(l + 4, 12); b.r(4, 2, l - 3, 8, (i, j) => j > 6 && (i === 0 || i > l - 5) ? null : barkfarg(k, i, j - 2)); b.r(4, 8, l - 3, 1, '#1c1430', 60); b.oval(4.5, 5.5, 2.6, 3.8, (u, v) => { const d = u * u + v * v; return d > .68 ? '#a5794c' : d < .12 ? '#a5794c' : '#e2bd86'; }); return b.kant('#2c1d1c').duk(); }

export class Stockar {
  constructor(sc) { this.sc = sc; this.bilder = new Map(); this.bar = null; this.kap = null; }
  rita() { for (const b of this.bilder.values()) b.destroy(); this.bilder.clear(); for (const s of L.stockar) this.satt(s); }
  satt(s) { const [x, y, hall, k, n] = s, b = this.sc.add.image(Math.round(x), Math.round(y), this.sc.lagg(`stock-${k}-${n}`, () => malaStock(k, n))).setFlipX(hall < 0).setDepth(y - 3); this.bilder.set(s, b); return b; }
  fall(q, hall, n) { // stocken blir liggande där trädet föll, men aldrig så att man inte når den
    const g = this.sc.g, y = q.t.y * T + 11; let x = q.x + hall * (14 + langd(n) / 2); if (!fri(x / T | 0, y / T | 0)) x = q.x + hall * 12; const s = fri(x / T | 0, y / T | 0) || this.intill(x, y).length ? [x, y] : [g.x, g.y - 2];
    const r = [Math.round(s[0]), Math.round(s[1]), hall, barkPa(q.t.art), n]; L.stockar.push(r); this.satt(r);
  }
  vid(px, py) { let m = null; for (const [s, b] of this.bilder) if (!this.bar || this.bar.s !== s) if (Math.abs(px - s[0]) < langd(s[4]) / 2 + 5 && Math.abs(py - s[1]) < 11 && (!m || b.depth > this.bilder.get(m).depth)) m = s; return m; }
  intill(x, y) { const X = x / T | 0, Y = y / T | 0, r = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (fri(X + a, Y + b)) r.push([Math.hypot((X + a) * T + 8 - x, (Y + b) * T + 8 - y) + (b === 1 && !a ? -9 : 0), X + a, Y + b]); return r.sort((p, q) => p[0] - q[0]); }
  gaFram(s, sen) { for (const [, x, y] of this.intill(s[0], s[1]).slice(0, 9)) if (this.sc.g.gaTill(x, y, () => { this.sc.g.vand(s[0] / T | 0, s[1] / T | 0); sen(); })) return true; hud.rop('Dit når du inte', 1600, 'yxa'); return false; }
  tryck(s, yxa) { return yxa ? this.huggUpp(s) : this.lyft(s); }
  // ---- bära och lasta ----
  lyft(s) {
    if (this.bar) return hud.rop('Du bär redan en stock', 1800, 'yxa');
    this.gaFram(s, () => {
      if (!L.stockar.includes(s)) return; const b = this.bilder.get(s); this.bar = { s, b }; ljud.fx('lyft'); trottna(.5); const w = this.sc.vagn;
      if (Math.hypot(w.x - s[0], w.y - s[1]) > 420) return hud.rop(L.tips.bar ? 'Timmervagnen står långt bort' : 'Timmervagnen står långt bort. Bär stocken dit, eller tryck på dig själv för att lägga ner den', L.tips.bar ? 2000 : 4600, 'yxa', L.tips.bar = 1);
      if (L.lass.length >= FULLT) { this.slapp(); return hud.rop('Vagnen är full. Kör lasset till Snickarboden', 2800, 'yxa'); } this.sc.tillVagn(() => this.lasta());
    });
  }
  slapp() { if (!this.bar) return; const { s, b } = this.bar, g = this.sc.g; s[0] = Math.round(g.x); s[1] = Math.round(g.y - 1); b.setPosition(s[0], s[1]).setDepth(s[1] - 3); this.bar = null; ljud.fx('lagg'); }
  lasta() {
    if (!this.bar) return; if (L.lass.length >= FULLT) { this.slapp(); return hud.rop('Vagnen är full. Kör lasset till Snickarboden', 2800, 'yxa'); }
    const { s, b } = this.bar; this.bar = null; L.stockar.splice(L.stockar.indexOf(s), 1); this.bilder.delete(s); b.destroy(); L.lass.push([s[3], s[4]]); this.sc.vagn.rita(); ljud.fx('lagg');
    hud.rop(L.lass.length === FULLT ? 'Fullt lass! Kör det till Snickarboden' : `${L.lass.length} av ${FULLT} stockar på vagnen`, 2200, 'yxa'); hud.tips('lass', 'Kör lasset till Snickarboden, så hugger du det till ved där');
  }
  // ---- hugga upp ----
  huggUpp(s) { // där stocken ligger: veden får man bära själv
    if (this.bar) this.slapp(); if (L.ved >= VED_FAMN) return hud.rop('Du orkar inte bära mer ved. Lägg den i vedboden, eller lasta stocken på timmervagnen', 3800, 'yxa');
    this.gaFram(s, () => { if (L.stockar.includes(s)) this.borja({ s, x: s[0], y: s[1] }); });
  }
  vidBoden() { const h = V.objekt.hus.find(h => h.id === 'B04'), w = this.sc.vagn, X = w.x / T, Y = w.y / T; return Math.hypot(Math.max(h.x - X, 0, X - h.x - h.w), Math.max(h.y - Y, 0, Y - h.y - h.h)) < 6; }
  vagnmeny() {
    const w = this.sc.vagn, n = L.lass.length, bod = this.vidBoden(), val = []; if (bod) val.push(['Hugg till ved', () => this.sc.tillVagn(() => this.borja({ x: w.x, y: w.y }))]); if (L.slap) val.push(['Haka av', () => this.sc.tillVagn(() => w.hakaAv())]);
    hud.ruta([text('Timmervagnen', 3), text(n === 1 ? '1 stock på lasset' : `${n} stockar på lasset`, 2), ...(bod ? [] : [rader('Kör lasset till Snickarboden, så hugger du det till ved där', 2)])], [...val, ['Stäng']]);
  }
  borja(k) { this.sc.g.stanna(); this.sc.g.last = true; this.sc.g.vand(k.x / T | 0, k.y / T | 0); this.kap = { ...k, slag: 0, t: 0 }; }
  sluta() { if (this.kap) { this.kap = null; this.sc.g.last = false; this.sc.yxan.setVisible(false); } }
  uppdatera(dt) {
    const g = this.sc.g; if (this.bar) { const { s, b } = this.bar; s[0] = Math.round(g.x); s[1] = Math.round(g.y); b.setPosition(s[0], s[1] - 24 - (g.bi & 1)).setDepth(g.y + 1); }
    const k = this.kap; if (!k) return; k.t += dt; this.sc.svinga(k.t / .44); if (k.t < .44) return; k.t = 0; k.slag++; ljud.fx('hugg'); this.sc.stank(k.x / T | 0, k.y / T | 0, 0xe0bd88); if (k.slag < 3) return; k.slag = 0; ljud.fx('ved'); trottna(1);
    if (k.s) { L.ved += k.s[4]; hud.rop(`+${k.s[4]} ved`, 1600, 'yxa'); L.stockar.splice(L.stockar.indexOf(k.s), 1); this.bilder.get(k.s).destroy(); this.bilder.delete(k.s); hud.tips('ved', 'Lägg veden i vedboden i Snickarboden, eller elda i en kakelugn'); this.sc.upp(k.x / T | 0, k.y / T | 0, 'ved'); return this.sluta(); }
    const [, n] = L.lass.pop(); L.vedbod += n; this.sc.vagn.rita(); this.sc.upp(k.x / T | 0, k.y / T | 0, 'ved'); hud.rop(`+${n} i vedboden`, 1500, 'yxa'); if (!L.lass.length) { this.sluta(); hud.rop(`Klart! ${L.vedbod} vedträn i vedboden`, 3000, 'yxa'); }
  }
}
