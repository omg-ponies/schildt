// Gården ute.
import { T, Bild, h2, klam, ton, brus } from './bas.js';
import { V, harInne, fri, markPa, synPa, hinderPa, dorrPa, arAker, arVatten } from './varld.js';
import { malaBit, BIT, PX } from './mark.js';
import { malaTrad, malaSnar, tradmatt } from './trad.js';
import * as S from './saker.js';
import { ritaHus } from './hus.js';
import { L, VERKTYG, VED_FAMN, VAXER, tid, tick, ljus, steg, plats, brinner } from './lage.js';
import { hud } from './hud.js';
import { text } from './text.js';
import { Gubbe } from './gubbe.js';
import { zooma, somna } from './gemensamt.js';
import { ljud } from './ljud.js';
import { murlinje, stangsellinje, grindlinje } from './linjer.js';
import { Fordon, Klipp, FORDON } from './kora.js';
import { Vagn } from './vagn.js';
import { Stockar } from './stock.js';
import { Bad } from './bad.js';
import { trottna, fartAv } from './mat.js';
import { Vader, vader, regna } from './vader.js';
import { Grill, GRILL } from './grill.js';
const { GRODOR, FISKAR } = S, NATT = 1e6, SKORSTEN = [['B01', 61, -50], ['B02', 40, 15], ['B03', 97, -58], ['B09', 25, -47]], LYSER = new Set(['B01', 'B02', 'B03']);
const MOT = { ner: 'upp', upp: 'ner', hoger: 'vanster', vanster: 'hoger' };

export class Ute extends Phaser.Scene {
  constructor() { super('ute'); }
  lagg(nyckel, gor) { if (!this.textures.exists(nyckel)) this.textures.addCanvas(nyckel, gor()); return nyckel; }
  still(x, y, nyckel, djup, ox = .5, oy = 1, hog = false) { // sak som står still: göms när den är långt borta
    const b = this.add.image(Math.round(x), Math.round(y), nyckel).setOrigin(ox, oy).setDepth(djup ?? y).setVisible(false), k = (y >> 8) * 100 + (x >> 8);
    (this.rutnat.get(k) || this.rutnat.set(k, []).get(k)).push(b); if (hog) b.hog = true; return b;
  }
  create(data) {
    this.rutnat = new Map(); this.bitar = new Map(); this.ko = []; this.tanda = new Set(); this.akrar = new Map(); this.fisk = null; this.kon = []; this.vila = 0; this.hugger = null; this.fordon = {}; this.kor = null; this.grindnara = undefined; this.klipp = new Klipp(this); this.hor = { t: 0, vatten: 0, skog: 0 };
    this.husen(); this.traden(); this.sakerna();
    this.glitter = Array.from({ length: 26 }, () => this.add.image(0, 0, this.lagg('glitter', () => new Bild(7, 1).r(0, 0, 7, 1, '#d8eef0', 150).r(2, 0, 3, 1, '#ffffff').duk())).setDepth(-3).setAlpha(0));
    this.natt = this.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setDepth(NATT).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lykta = this.add.image(0, 0, 'glod').setDepth(NATT + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setScale(1.6).setAlpha(0);
    this.lina = this.add.graphics().setDepth(NATT - 1); this.flot = this.add.image(0, 0, this.lagg('flote', () => new Bild(5, 6).r(1, 0, 3, 3, '#d8452f').r(1, 3, 3, 2, '#f5f0e2').duk())).setVisible(false).setDepth(NATT - 1);
    const s = V.objekt.start; this.g = new Gubbe(this, s.x, s.y, { fri, W: V.W, H: V.H, fart: 88, vidSteg: (x, y, g) => this.bad.steg(x, y) || !this.bad.i && this.vidDorr(x, y, g), tryck: (x, y) => this.tryck(x, y), agera: () => this.agera(), borja: (x, y) => this.borja(x, y), dra: (x, y) => this.dra(x, y), avbryt: () => this.avbryt(), kor: () => !!this.kor, yta: (x, y) => { if (this.bad?.i) return 'vatten'; const m = markPa(x, y); return m === 7 || m === 8 || m === 6 ? 'grus' : m === 9 ? 'tra' : 'gras'; } }, 'upp');
    this.stock = new Stockar(this); this.bad = new Bad(this); this.grill = new Grill(this); this.vadret = new Vader(this, NATT);
    this.stralen = this.add.image(0, 0, 'glod').setDepth(NATT + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe6a8).setAlpha(0);
    this.yxan = this.add.image(0, 0, 'ik-yxa').setOrigin(.3, .85).setDepth(NATT - 2).setVisible(false); this.roken = Array.from({ length: 28 }, () => this.add.image(0, 0, 'rok').setDepth(NATT - 3).setVisible(false));
    const c = this.cameras.main; c.setBounds(0, 0, V.W * T, V.H * T + 90).setRoundPixels(true); zooma(this); c.startFollow(this.g.s, true, .16, .16, 0, 12);
    this.events.on('wake', (_, d) => this.kom(d)); this.kom(data);
  }
  kom(d) {
    plats.hamta = () => (this.kor?.spara(), { ute: { ruta: this.bad.i || this.bad.hopp ? this.bad.land : [this.g.tx, this.g.ty], rikt: this.g.rikt } });
    if (d?.ruta) { this.g.x = d.ruta[0] * T + 8; this.g.y = d.ruta[1] * T + 11; this.g.rikt = d.rikt || 'ner'; }
    this.stock.sluta(); this.stock.bar = null; this.stock.rita(); this.bad.sluta(); this.grill.sluta(); this.g.stanna(); this.g.last = false; this.g.ned = null; this.g.rita(); this.slutaFiska(); this.avbryt(); this.slutaHugga(); this.ritaAkrar(); this.klipp.ritaAllt(); for (const i of this.trad.keys()) this.ritaTrad(i); zooma(this); const c = this.cameras.main; c.centerOn(this.g.x, this.g.y); c.fadeIn(260, 26, 36, 41); this.bytGrannar(true); this.malaKo(99);
    if (L.kor && this.fordon[L.kor]) { this.kor = this.fordon[L.kor]; this.kor.stig(true); }
    this.input.keyboard.resetKeys();
  }
  // ---- det som står på gården ----
  husen() {
    this.hus = [];
    for (const h of V.objekt.hus) {
      const skN = 'husskugga-' + h.id; this.lagg(skN, () => { const b = new Bild(h.w * T + 40, h.h * T + 6); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w - Math.max(0, 26 - y); x++) b.p(x, y, '#16281f', 72); return b.duk(); });
      const [bx, by, bw, bh] = h.id === 'B01' ? [h.x, h.y, 9, 7] : h.id === 'B02' ? [h.x, h.y, 5, 7] : [h.x, h.y, h.w, h.h]; this.still(bx * T, by * T, skN, -1.5, 0, 0).setDisplaySize(bw * T + 30, bh * T + 5);
      ritaHus(h).forEach((d, i) => {
        const b = this.still(d.x, d.y, this.lagg('hus-' + h.id + i, () => d.duk), d.djup, 0, 1, true); b.hus = h; this.hus.push(b);
        const ox = d.x, oy = d.y - d.h; for (const [x, y, w, hh] of LYSER.has(h.id) ? d.ljus : []) {
          const f = this.add.rectangle(ox + x, oy + y, w, hh, 0xffc766).setOrigin(0).setDepth(NATT + 1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0), g = this.add.image(ox + x + w / 2, oy + y + hh, 'glod').setDepth(NATT + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa040).setAlpha(0);
          (this.fonster ||= []).push([f, .85], [g, .4]);
        }
      });
      if (h.id === 'B08') this.still(h.x * T - 14, h.y * T + 4, this.lagg('altan', () => new Bild(18, h.h * T).r(0, 0, 18, h.h * T, (i, j) => j > h.h * T - 4 ? (j > h.h * T - 2 ? '#4f4a43' : '#7d766b') : i % 4 === 3 ? '#8d867b' : ton('#b8b2a5', (h2(i >> 2, j / 37 | 0, 5) - .5) * .22 + (i > 13 ? -.18 : 0))).duk()), -1.3, 0, 0); // trädäcket längs gaveln, efter B08_vanster
      if (h.id === 'B05') this.still(h.x * T, h.y * T, this.lagg('golv', () => new Bild(h.w * T, h.h * T + 3).r(0, 0, h.w * T, h.h * T + 3, (i, j) => { const n = h.h * T + 3 - j; return n < 4 && h2(i >> 1, n, 8) > n / 4 ? null : ton('#a08c68', -.52 + Math.max(0, 14 - n) * .024 + (brus(i / 6, j / 4, 9) - .5) * .2); }).duk()), -1.3, 0, 0); // jordgolvet i skuggan under carporten
      for (const d of h.dorrar) { // en trampsten utanför dörrar på gavlar och baksidor, som annars inte syns från söder
        if (d.vetter === 'ner') continue; const [x, y] = d.utanfor, sid = d.vetter !== 'upp'; if (h.id !== 'B08') this.still(x * T + 8, y * T + (sid ? 9 : 11), this.lagg('troskel' + sid, () => sid ? S.stenbumling(11, 14, '#b3aca0', 3) : S.stenbumling(17, 8, '#b3aca0', 4)), -1.2, .5, .5);
        if (sid) this.still(x * T + (d.vetter === 'hoger' ? 1 : 15), y * T + 14, this.lagg('dorrblad' + h.id, () => new Bild(3, 24).r(0, 0, 3, 24, (i, j) => i === 1 ? h.farger.dorr : '#3b2a25').duk()), y * T + 4, .5, 1);
      }
    }
  }
  traden() {
    this.trad = new Map();
    for (const t of V.objekt.trad) {
      const m = tradmatt(t), n = `trad-${t.art}-${m.b}-${m.h}-${m.v}`; this.lagg(n, () => malaTrad(t.art, m.b, m.h, m.v));
      const x = t.x * T + 8, y = t.y * T + 14, b = this.still(x, y + 2, n, y, .5, 1, m.h > 20); const s = 'skugga-' + m.b; this.lagg(s, () => S.skugga(m.b, Math.round(m.b * .42))); const sk = this.still(x + 3, y - 1, s, -1.4, .5, .5); this.trad.set(t.y * V.W + t.x, { t, b, sk, n, x, skydd: t.kalla !== 'laser' || markPa(t.x, t.y) !== 5 });
    }
    // småväxt i skogsmarken, aldrig på öppen mark
    for (let v = 0; v < 4; v++) this.lagg('snar' + v, () => malaSnar(v));
    for (let y = 1; y < V.H; y++) for (let x = 0; x < V.W; x++) if (synPa(x, y) === 5 && !hinderPa(x, y) && markPa(x, y - 1) === 5 && !dorrPa(x, y - 1) && h2(x, y, 77) < .085) { const r = h2(x, y, 78); this.still(x * T + 8 + (h2(x, y, 79) - .5) * 8, y * T + 14, 'snar' + (r < .4 ? 0 : r < .7 ? 1 : r < .9 ? 2 : 3)); }
  }
  sakerna() {
    const F = V.objekt.foremal; this.namn = new Map(); this.grinden = [[], []];
    for (const f of F) {
      for (const [x, y] of f.rutor || [[f.x, f.y]]) this.namn.set(y * V.W + x, f.namn); if (!['mur', 'stangsel', 'grind'].includes(f.typ)) continue;
      const satt = (l, n, djup) => l.map((d, i) => this.still(d.x, d.y, this.lagg(`${f.id}-${n}-${i}`, () => d.duk), djup ?? d.djup, 0));
      if (f.typ === 'mur') { const [m, sk] = murlinje(f.rutor, f.hojd_m || .6); satt(m, 'm'); satt(sk, 's', -1.5); }
      else if (f.typ === 'stangsel') satt(stangsellinje(f.rutor), 'n'); else { this.grinden = [satt(grindlinje(f.rutor, false), 'g'), satt(grindlinje(f.rutor, true), 'o')]; this.grindmitt = [f.x * T + 32, f.y * T + 16]; }
    }
    for (const f of F) {
      const x = f.x * T + 8, y = f.y * T + 14; let b;
      if (f.typ === 'flaggstang') { this.lagg('flagga0', () => S.flaggstang(0)); this.lagg('flagga1', () => S.flaggstang(1)); this.lagg('flagga2', () => S.flaggstang(2)); this.flagga = this.still(x - 7, y + 3, 'flagga0', y, 0); }
      if (f.typ === 'elstolpe') this.still(x, y + 1, this.lagg('elstolpe', S.elstolpe), y); if (f.typ === 'gravd_brunn') this.still(x, y + 4, this.lagg('brunn', S.brunn), y);
      if (f.typ === 'natstolpe') { const t = !f.namn.includes('utan'); this.still(x, y + 1, this.lagg('nat' + t, () => S.natstolpe(t)), y); }
      if (f.typ === 'sten') { const st = f.namn.startsWith('stort') ? [20, 18] : f.namn.startsWith('vitt') ? [16, 14] : [12, 9]; this.still(x, y + 2, this.lagg('sten' + f.id, () => S.stenbumling(...st, f.namn.startsWith('vitt') ? '#d9d5ca' : '#938d84', f.x)), y); }
      if (FORDON[f.id]) this.fordon[f.id] = new Fordon(this, f); else if (f.id === 'K02') this.vagn = new Vagn(this, f);
      else if (f.typ === 'fordon') {
        b = this.still(x, y, this.lagg('ford-' + f.namn, () => S.elbil()), y, .5, .5); b.setOrigin(.5, .78).setDepth(y);
        for (const [k, id] of V.fordon) if (id === f.id) this.namn.set(k, f.namn);
      }
    }
    const pol = this.lagg('polare', () => new Bild(4, 14).r(0, 0, 4, 14, i => i > 2 ? '#7a6e60' : i ? '#b0a594' : '#cfc5b4').r(0, 0, 4, 2, '#ded5c4').duk()); // pålarna på bryggan, efter B10_snett
    for (const [x, y] of [[78, 18], [81, 18], [83, 18], [86, 18], [81, 22], [86, 22]]) this.still(x * T, y * T + (y === 18 ? 4 : 0), pol, y * T + 1);
    this.racket();
  }
  racket() { // räcket på trädäckets vänstra sida, efter B10_snett
    const n = 6, P = i => [90 * T + 1 - i * 5.4, 22 * T + 12 + i * 10.6];
    for (let i = 0; i < n; i++) {
      const [x, y] = P(i), [x2, y2] = P(i + 1), sista = i === n - 1, k = this.lagg('racke' + (sista ? 1 : 0), () => { const b = new Bild(10, 28); if (!sista) { b.l(7, 2, 7 + x2 - x, 2 + y2 - y, '#c9c3b6', 2); b.l(7, 8, 7 + x2 - x, 8 + y2 - y, '#918a7d'); } return b.r(7, 0, 2, 15, (a, c) => a ? '#8b8477' : '#cbc5b8').duk(); });
      this.still(x - 7, y - 14, k, y, 0, 0);
    }
  }
  // ---- marken och det som syns ----
  bytGrannar(allt) {
    const v = this.cameras.main.worldView, c = this.cameras.main, cw = c.width / c.zoom, ch = c.height / c.zoom, X = klam(this.g.x - cw / 2, 0, V.W * T - cw), Y = klam(this.g.y - 12 - ch / 2, 0, V.H * T + 90 - ch);
    const x0 = X >> 8, x1 = (X + cw) >> 8, y0 = Y >> 8, y1 = (Y + ch) >> 8; this.ko = [];
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (x >= 0 && y >= 0 && x * BIT < V.W && y * BIT < V.H && !this.bitar.has(y * 100 + x)) this.ko.push([x < x0 || x > x1 || y < y0 || y > y1 ? 1 : 0, x, y]);
    this.ko.sort((a, b) => a[0] - b[0]);
    const nu = new Set(); for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) nu.add(y * 100 + x);
    for (const k of this.tanda) if (!nu.has(k)) for (const b of this.rutnat.get(k) || []) b.setVisible(false); for (const k of nu) if (!this.tanda.has(k)) for (const b of this.rutnat.get(k) || []) b.setVisible(true); this.tanda = nu;
    if (this.bitar.size > 70) for (const [k, b] of this.bitar) if (!nu.has(k)) { b.destroy(); this.textures.remove('bit' + k); this.bitar.delete(k); if (this.bitar.size < 50) break; }
  }
  malaKo(n) {
    while (n-- > 0 && this.ko.length) { const [vikt, x, y] = this.ko[0]; if (n < 90 && vikt && this.ko.length && n > 20) break; this.ko.shift(); const k = y * 100 + x, t = this.textures.createCanvas('bit' + k, PX, PX); t.context.putImageData(malaBit(x, y), 0, 0); t.refresh(); this.bitar.set(k, this.add.image(x * PX, y * PX, 'bit' + k).setOrigin(0).setDepth(-5)); }
  }
  ritaAkrar() {
    for (const [k, r] of this.akrar) if (!L.akrar[k]) { r.j.destroy(); r.g?.destroy(); this.akrar.delete(k); }
    for (const k in L.akrar) this.ritaRuta(k);
  }
  ritaRuta(k) {
    k = +k; const r = L.akrar[k], x = k % V.W, y = k / V.W | 0; let a = this.akrar.get(k); if (!a) this.akrar.set(k, a = { j: this.add.image(x * T, y * T, 'jord0').setOrigin(0).setDepth(-2) });
    a.j.setTexture('jord' + (r.v ? 1 : 0)); if (r.g) { const n = `groda-${r.g}-${steg(r)}`; if (!a.g) a.g = this.add.image(x * T, y * T + 15, n).setOrigin(0, 1).setDepth(y * T + 12); a.g.setTexture(n); } else if (a.g) { a.g.destroy(); a.g = null; }
  }
  // ---- fordonen ----
  gaTillFordon(f) { // gå fram till det och kliv på
    const g = this.g, r = []; for (const [k, id] of V.fordon) if (id === f.id) for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = k % V.W + a, y = (k / V.W | 0) + b; if (fri(x, y)) r.push([Math.hypot(x - g.tx, y - g.ty), x, y]); }
    for (const [, x, y] of r.sort((a, b) => a[0] - b[0])) if (g.gaTill(x, y, () => this.klivPa(f))) return true; return false;
  }
  klivPa(f) { this.stock.slapp(); this.slutaFiska(); this.avbryt(); this.kor = f; f.stig(); }
  klivAv(tvang) { if (this.kor && this.kor.av(tvang)) this.kor = null; else if (this.kor) hud.rop('Här finns ingen plats att kliva av', 1800, 'kor'); }
  tillVagn(sen) { // gå fram till vagnen
    const w = this.vagn, g = this.g, r = []; for (const [i, id] of V.fordon) if (id === 'K02') for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const x = i % V.W + a, y = (i / V.W | 0) + b; if (fri(x, y)) r.push([Math.hypot(x - g.tx, y - g.ty), x, y]); }
    for (const [, x, y] of r.sort((a, b) => a[0] - b[0])) if (g.gaTill(x, y, () => { g.vand(w.x / T | 0, w.y / T | 0); sen(); })) return true; hud.rop('Vagnen går inte att nå härifrån', 2000, 'vagn'); return false;
  }
  vagnTryck() { // ett tryck på vagnen när den står still hakar av den. Till fots lastar man, eller ser vad man kan göra med lasset
    const w = this.vagn, k = this.kor; if (k) { if (k.drar && Math.abs(k.v) > 8) { k.vag = null; return hud.rop('Stanna först, så går vagnen att haka av', 2000, 'vagn'); } if (k.drar) return w.hakaAv(); return hud.rop(k.id === 'K01' ? 'Backa in fyrhjulingen mot draget så hakar vagnen på' : 'Timmervagnen passar bara på fyrhjulingen', 3000, 'vagn'); }
    if (this.stock.bar) return this.tillVagn(() => this.stock.lasta()); if (L.lass.length) return this.stock.vagnmeny(); if (L.slap) return this.tillVagn(() => w.hakaAv()); hud.rop('Timmervagn. Den går att dra med fyrhjulingen och lasta med stockar', 3000, 'vagn');
  }
  korTryck(px, py) { const s = this.stock.vid(px, py); if (s && Math.abs(this.kor.v) < 30 && Math.hypot(s[0] - this.kor.x, s[1] - this.kor.y) < 110) { this.klivAv(); if (!this.kor) return this.stock.lyft(s); }
    if (this.vagn.nara(px, py) && !(this.kor.nara(px, py) && !this.kor.drar)) return this.vagnTryck(); if (this.kor.nara(px, py)) return this.klivAv(); this.korTill(Math.floor(px / T), Math.floor(py / T)); }
  korTill(x, y) { let m = null; for (let d = 0; d < 6 && !m; d++) for (let a = -d; a <= d; a++) for (let c = -d; c <= d; c++) if (Math.max(Math.abs(a), Math.abs(c)) === d && fri(x + a, y + c) && markPa(x + a, y + c) !== 9 && (!m || Math.hypot(a, c) < Math.hypot(m[0] - x, m[1] - y))) m = [x + a, y + c]; if (m && this.kor.till(...m)) this.mark(...m); else hud.rop('Dit går det inte att köra', 1700, 'kor'); }
  lyssna(dt, morker) { // hur nära vattnet och skogen man är
    const h = this.hor, g = this.g; if ((h.t -= dt) < 0) { h.t = .5; let v = 99, s = 0; for (let y = -26; y <= 26; y += 2) for (let x = -26; x <= 26; x += 2) { const m = markPa(g.tx + x, g.ty + y), d = Math.hypot(x, y); if ((m === 1 || m === 2) && g.tx + x >= 0 && g.ty + y >= 0 && d < v) v = d; if (m === 5 && d < 12) s++; } h.vatten = klam(1 - v / 26, 0, 1); h.skog = klam(s / 70, 0, 1); this.kannIgen(); }
    ljud.varld({ ute: true, vatten: h.vatten, skog: h.skog, morker, motor: !!this.kor, regn: vader().regn, eld: brinner('grill') ? klam(1 - Math.hypot(g.x - this.grill.x, g.y - this.grill.y) / 120, 0, 1) * .5 : 0 }); if (regna()) this.ritaAkrar();
  }
  kannIgen() { // första gången man kommer fram: husets namn, eller vad man kan göra här. En sak i taget
    const g = this.g, nu = this.time.now; if (hud.oppen() || this.fisk || this.hugger || nu < (this.tipsNast || 0)) return; const sag = (k, s, ms) => { if (L.tips[k]) return false; L.tips[k] = 1; this.tipsNast = nu + ms + 600; hud.rop(s, ms, 'tips'); return true; };
    for (const h of V.objekt.hus) if (Math.hypot(Math.max(h.x - g.tx, 0, g.tx - h.x - h.w + 1), Math.max(h.y - g.ty, 0, g.ty - h.y - h.h + 1)) < 4.5 && sag('hus-' + h.id, h.namn, 2600)) return; if (this.kor) { if (this.kor.id === 'K01' && !L.slap && Math.hypot(this.vagn.x - this.kor.x, this.vagn.y - this.kor.y) < 150) sag('vagn', matchMedia('(pointer: coarse)').matches ? 'Backa in mot timmervagnens drag så hakar den på. Håll fingret nära bakom fyrhjulingen för att backa' : 'Backa in mot timmervagnens drag så hakar den på. Håll musen nära bakom fyrhjulingen, eller Shift och pilen bakåt', 6500); return; }
    if (L.stockar.length && !this.stock.bar && L.stockar.some(s => Math.hypot(s[0] - g.x, s[1] - g.y) < 60) && sag('stock', 'Tryck på stocken med handen och bär den till timmervagnen, eller hugg upp den med yxan', 6000)) return;
    const nara = id => { const f = this.fordon[id]; return f && Math.hypot(f.x - g.x, f.y - g.y) < 78; }; if (nara('K01') && sag('fyrhjuling', 'Tryck på fyrhjulingen så får du köra', 4600) || nara('K04') && sag('klippare', 'Tryck på åkgräsklipparen och klipp gräsmattan', 4600)) return;
    if (Math.hypot(g.x - this.grill.x, g.y - this.grill.y) < 66 && sag('grill', 'Tryck på grillen så kan du grilla fisken du fångat', 4600)) return;
    if (markPa(g.tx, g.ty) === 9) sag('brygga', 'Ta fiskespöet och tryck på vattnet, eller hoppa i med handen vald', 5200); else if (arAker(g.tx, g.ty) && !Object.keys(L.akrar).length) sag('aker', 'Här går det att odla. Gräv med spaden, så och vattna', 5200);
  }
  // ---- att göra saker ----
  // Odla: tryck på en ruta eller dra över flera, så arbetar gubben sig igenom dem i tur och ordning.
  jobb(x, y) {
    const r = L.akrar[y * V.W + x], v = VERKTYG[L.verktyg]; if (r?.g && steg(r) === 3) return 'skorda'; if (!arAker(x, y)) return null;
    return v === 'spade' ? (!r ? 'grav' : r.g ? null : 'igen') : v === 'fro' ? (r && !r.g ? 'sa' : null) : v === 'kanna' ? (r && !r.v ? 'vattna' : null) : null;
  }
  borja(px, py) { if (this.fisk || this.hugger || this.stock.bar || this.stock.kap || this.bad.i || this.bad.hopp) return false; const x = Math.floor(px / T), y = Math.floor(py / T), j = this.jobb(x, y); this.avbryt(); if (!j) return false; this.g.stanna(); this.slag = j; this.drag = [px, py]; this.koa(x, y); return true; }
  dra(px, py) { const [a, b] = this.drag, n = Math.ceil(Math.hypot(px - a, py - b) / 7); for (let i = 1; i <= n; i++) this.koa(Math.floor((a + (px - a) * i / n) / T), Math.floor((b + (py - b) * i / n) / T)); this.drag = [px, py]; } // snabba drag hoppar inte över rutor
  koa(x, y) { if (this.jobb(x, y) !== this.slag || this.kon.length > 60 || this.kon.some(k => k.x === x && k.y === y)) return; this.kon.push({ x, y, slag: this.slag, ram: this.add.image(x * T, y * T, 'ram').setOrigin(0).setDepth(-1) }); }
  avbryt() { for (const k of this.kon) k.ram.destroy(); this.kon = []; }
  arbeta(dt) {
    this.vila -= dt; const g = this.g, k = this.kon[0]; if (!k || g.last || g.vag || this.vila > 0) return; const klar = () => { k.ram.destroy(); this.kon.shift(); };
    if (this.jobb(k.x, k.y) !== k.slag) return klar();
    if (Math.max(Math.abs(k.x - g.tx), Math.abs(k.y - g.ty)) <= 1) { g.vand(k.x, k.y); this.gor(k.x, k.y); klar(); this.vila = .17; } else if (g.gaBredvid(k.x, k.y, () => { })) g.snabb = true; else klar();
  }
  // Hugga: skogens träd går att fälla och växer upp igen. Gårdens egna träd står kvar.
  tradVid(px, py) { let b = null; for (const q of this.trad.values()) { const i = q.b; if (!i.visible || Math.abs(px - q.x) > Math.max(9, i.width * .36) || py > i.y + 5 || py < i.y - i.height) continue; if (!b || i.depth > b.b.depth) b = q; } return b; }
  hugg(q) {
    const i = q.t.y * V.W + q.t.x; if (L.falt[i]) return hud.rop('Här växer ett nytt träd', 2000, 'yxa'); if (q.skydd) return hud.rop('Det trädet hör till gården. Hugg i skogen', 2600, 'yxa');
    this.stock.slapp();
    this.g.gaBredvid(q.t.x, q.t.y, () => { this.g.last = true; this.hugger = { q, i, n: q.t.hojd_m > 14 ? 5 : 4, slag: 0, t: 0, fall: 0, hall: this.g.x > q.x + 4 ? -1 : this.g.x < q.x - 4 ? 1 : h2(q.t.x, q.t.y, 9) > .5 ? 1 : -1 }; });
  }
  slutaHugga() { if (this.hugger) { this.hugger.q.b.setAngle(0).setX(Math.round(this.hugger.q.x)); this.hugger = null; this.g.last = false; } this.yxan.setVisible(false); }
  svinga(t) { // yxan i ett hugg, t från 0 till 1
    const g = this.g, u = Math.min(1, t), s = { ner: [5, -6, 1], upp: [6, -14, 1], hoger: [9, -9, 1], vanster: [-9, -9, -1] }[g.rikt], v = u < .55 ? -70 * Math.sin(u / .55 * Math.PI / 2) : -70 + 130 * ((u - .55) / .45) ** 2;
    this.yxan.setVisible(true).setPosition(g.x + s[0], g.y + s[1]).setFlipX(s[2] < 0).setOrigin(s[2] < 0 ? .7 : .3, .85).setAngle(v * s[2]);
  }
  huggs(dt) {
    const h = this.hugger, { q } = h, g = this.g; h.t += dt;
    if (h.slag < h.n) { // ett hugg: upp, ner, träff
      this.svinga(h.t / .46); q.b.setX(Math.round(q.x) + (h.slag && h.t < .16 ? Math.round(Math.sin(h.t * 90) * 1.6) : 0));
      if (h.t >= .46) { h.t = 0; h.slag++; this.stank(q.t.x, q.t.y, 0xe0bd88); ljud.fx('hugg'); if (h.slag === h.n) { this.yxan.setVisible(false); ljud.fx('knak'); } } return;
    }
    const u = Math.min(1, h.t / .95); q.b.setX(Math.round(q.x)).setAngle(h.hall * 86 * u * u * u); if (u < 1) return; // det faller
    ljud.fx('duns');
    for (let k = 1; k < 5; k++) this.stank(q.t.x + Math.round(h.hall * k * q.b.height / 70), q.t.y, k % 2 ? 0x4a7a35 : 0x65973f);
    const n = klam(Math.round((q.t.hojd_m || 8) / 4), 2, 6); L.falt[h.i] = L.dag; this.slutaHugga(); this.ritaTrad(h.i); this.stock.fall(q, h.hall, n); trottna(2.5);
  }
  ritaTrad(i) { // stort träd, stubbe eller planta
    const q = this.trad.get(i), d = L.falt[i], lage = d == null ? 2 : L.dag - d >= VAXER.planta ? 1 : 0; if (q.lage === lage || q.lage === undefined && lage === 2) return; q.lage = lage;
    const m = tradmatt(q.t), b = Math.max(24, m.b * .5 | 0), h = Math.max(28, m.h * .42 | 0); q.b.setTexture(lage === 2 ? q.n : lage ? this.lagg(`planta-${q.t.art}-${b}-${h}`, () => malaTrad(q.t.art, b, h, m.v)) : 'stubbe').setAngle(0).setAlpha(1); q.sk.setAlpha(lage === 2 ? 1 : .5).setScale(lage === 2 ? 1 : .45);
  }
  roka(dt) { // rök ur skorstenen där det brinner
    const v = this.cameras.main.worldView; this.rokT = (this.rokT || 0) - dt;
    if (this.rokT < 0) { this.rokT = .34; const rok = (X, Y) => { if (X < v.x - 60 || X > v.right + 60 || Y < v.y - 20 || Y > v.bottom + 90) return; const p = this.roken.find(p => !p.visible); if (p) { p.liv = 0; p.sx = X; p.sy = Y; p.f = Math.random(); p.setVisible(true); } }; if (brinner('grill')) rok(this.grill.x, this.grill.y - 18); for (const [id, x, y] of SKORSTEN) { if (!Object.keys(L.eld).some(k => k.startsWith(id) && brinner(k))) continue; const h = V.objekt.hus.find(h => h.id === id); rok(h.x * T + x, h.y * T + y); } }
    for (const p of this.roken) if (p.visible) { p.liv += dt / 3; if (p.liv >= 1) { p.setVisible(false); continue; } p.setPosition(Math.round(p.sx + p.liv * (16 + p.f * 14) + Math.sin(p.liv * 7 + p.f * 6) * 3), Math.round(p.sy - p.liv * 52)).setScale(.5 + p.liv * 1.5).setAlpha(.8 * (1 - p.liv) * Math.min(1, p.liv * 8)); }
  }
  vidDorr(x, y, g) {
    const d = dorrPa(x, y); if (!d || d.dorr.utanfor[0] !== g.tx || d.dorr.utanfor[1] !== g.ty || g.rikt !== MOT[d.dorr.vetter]) return false;
    const mx = g.x - g.tx * T, my = g.y - g.ty * T; if ({ upp: my > 7, ner: my < 13, vanster: mx > 7, hoger: mx < 9 }[g.rikt]) return false; this.gaIn(d); return true;
  }
  gaLangt(x, y) { if (this.kor) return this.korTill(x, y); if (this.bad.i) return this.bad.tryck(x * T + 8, y * T + 8); this.slutaFiska(); if (this.g.gaTill(x, y)) { this.g.snabb = true; this.mark(x, y); } } // från kartan, i rask takt
  stangt(h) { // utan planlösningar: namnet på huset, och vid Huvudhuset kan man sova
    const nu = this.time.now; this.g.stanna(); if (nu < (this.knackat || 0)) return; this.knackat = nu + 1500;
    if (h.id !== 'B01') return hud.rop(h.namn, 1900, 'hus');
    hud.ruta([text('Huvudhuset', 3), text('Sova till i morgon?', 2)], [['Ja', () => { this.g.last = true; somna(this); }], ['Inte än']]);
  }
  gaIn({ hus, dorr }) {
    if (this.g.last) return; if (!harInne(hus)) { this.g.vand(...dorr.ruta); return this.stangt(hus); } this.g.last = true; this.g.vand(...dorr.ruta); this.stock.slapp(); this.slutaFiska(); const c = this.cameras.main; c.fadeOut(170, 26, 36, 41);
    ljud.fx('dorr'); c.once('camerafadeoutcomplete', () => { this.scene.sleep(); this.scene.run('inne', { hus: hus.id, vaning: dorr.vaning, dorr: dorr.id }); });
  }
  tryck(px, py) {
    if (this.kor) return this.korTryck(px, py); if (this.bad.i || this.bad.hopp) return this.bad.tryck(px, py); if (this.stock.kap) return this.stock.sluta(); if (this.stock.bar && Math.abs(px - this.g.x) < 10 && py > this.g.y - 30 && py < this.g.y + 4) return this.stock.slapp(); if (!this.fisk && !this.hugger && this.vagn.nara(px, py)) return this.vagnTryck(); if (!this.fisk && !this.hugger && this.grill.vid(px, py)) { this.stock.slapp(); if (this.grill.ga()) return; } if (this.fisk) return this.fiskeTryck(); if (this.hugger) return; for (const k in this.fordon) if (this.fordon[k].nara(px, py) && this.gaTillFordon(this.fordon[k])) return; const x = Math.floor(px / T), y = Math.floor(py / T), g = this.g, v = VERKTYG[L.verktyg], st = !this.stock.bar && this.stock.vid(px, py); if (st) return this.stock.tryck(st, v === 'yxa'); if (v !== 'spo' && !this.stock.bar && this.bad.vill(x, y)) return this.mark(x, y); if (v === 'yxa') { const q = this.tradVid(px, py); if (q) return this.hugg(q); }
    const b = this.hus.filter(b => b.visible && b.hus.dorrar.length && py < b.depth + 1 && py > b.y - b.height + 6 && px > b.x + 6 && px < b.x + b.width - 6).sort((a, c) => c.depth - a.depth)[0];
    if (b) { const d = b.hus.dorrar.map(d => [Math.hypot(d.ruta[0] * T + 8 - px, d.ruta[1] * T + 4 - py) + (d.vetter === 'ner' ? 0 : 14), d]).sort((a, c) => a[0] - c[0])[0][1]; if (g.gaTill(...d.utanfor, () => this.gaIn({ hus: b.hus, dorr: d }))) return this.mark(...d.utanfor); }
    const r = L.akrar[y * V.W + x], nara = Math.max(Math.abs(x - g.tx), Math.abs(y - g.ty)) <= 1; if (v === 'hand' && r?.g && nara) { g.stanna(); g.vand(x, y); return this.gor(x, y); }
    if (v === 'spo' && arVatten(x, y)) { if (this.kast(x, y)) return; const p = this.brygga(x, y); if (p) { this.mark(p[0], p[1]); return g.gaTill(p[0], p[1], () => { if (!this.kast(x, y)) this.kast(p[0], p[1] - 1); }); } }
    const n = this.namn.get(y * V.W + x); if (n && !fri(x, y)) { if (nara) return hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn'); return g.gaBredvid(x, y, () => hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn')); }
    let m = null; if (fri(x, y)) m = [x, y]; else for (let d = 1; d < 4 && !m; d++) for (let a = -d; a <= d; a++) for (let c = -d; c <= d; c++) if (fri(x + a, y + c) && (!m || Math.hypot(a, c) < Math.hypot(m[0] - x, m[1] - y))) m = [x + a, y + c];
    if (m && g.gaTill(...m)) this.mark(...m);
  }
  mark(x, y) { this.ring?.destroy(); const r = this.ring = this.add.image(x * T + 8, y * T + 9, 'ring').setDepth(-.5); this.tweens.add({ targets: r, scale: .5, alpha: 0, duration: 480, onComplete: () => r.destroy() }); }
  agera() {
    if (this.kor) return this.klivAv(); if (this.bad.i || this.bad.hopp) return; if (this.stock.kap) return this.stock.sluta(); if (this.fisk) return this.fiskeTryck(); if (this.g.last) return; const g = this.g, [x, y] = g.fram, d = dorrPa(x, y), fid = V.fordon.get(y * V.W + x), fo = this.fordon[fid]; if (fid === 'K02') return this.vagnTryck(); if (x === GRILL[0] && y === GRILL[1]) { this.stock.slapp(); return this.grill.anvand(); } if (this.stock.bar) return this.stock.slapp(); const st = this.stock.vid(x * T + 8, y * T + 8) || this.stock.vid(g.x, g.y - 4); if (st) return this.stock.tryck(st, VERKTYG[L.verktyg] === 'yxa'); if (fo) return this.klivPa(fo); if (d && d.dorr.utanfor[0] === g.tx && d.dorr.utanfor[1] === g.ty) return this.gaIn(d);
    if (VERKTYG[L.verktyg] === 'spo') { const dx = x - g.tx, dy = y - g.ty; for (let i = 3; i > 0; i--) if (arVatten(g.tx + dx * i, g.ty + dy * i) && this.kast(g.tx + dx * i, g.ty + dy * i)) return; return hud.rop(markPa(g.tx, g.ty) === 9 ? 'Vänd dig mot vattnet' : 'Fiska gör man från bryggan', 2200, 'spo'); }
    if (VERKTYG[L.verktyg] === 'yxa') { const q = this.trad.get(y * V.W + x); return q ? this.hugg(q) : hud.rop('Ställ dig intill ett träd', 1800, 'yxa'); }
    if (VERKTYG[L.verktyg] === 'hand' && arVatten(x, y) && this.bad.vill(x, y)) return; const n = this.namn.get(y * V.W + x); if (n && !fri(x, y)) return hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn'); const h = L.akrar[g.ty * V.W + g.tx]; if (!arAker(x, y) && h) return this.gor(g.tx, g.ty); this.gor(x, y);
  }
  gor(x, y) {
    const k = y * V.W + x, v = VERKTYG[L.verktyg]; let r = L.akrar[k];
    if (r?.g && steg(r) === 3) { const s = r.g, n = 1 + (Math.random() < .35), f = 1 + (Math.random() < .6); L.vaska[s] = (L.vaska[s] || 0) + n; L.fro[s] = (L.fro[s] || 0) + f; r.g = null; r.d = 0; ljud.fx('skord'); this.ritaRuta(k); hud.balk(); this.upp(x, y, s); this.upp(x, y, 'fro-' + s, 11, 260); hud.rop(`+${n} ${n > 1 ? GRODOR[s].namn.toLowerCase() : GRODOR[s].en} och ${f} ${f > 1 ? 'nya frön' : 'nytt frö'}`, 2200, 'skord'); return hud.tips('skord', 'Kylskåpet står i Huvudhusets kök'); }
    if (v === 'yxa') return; if (v === 'hand') { if (r?.g) hud.rop(`${GRODOR[r.g].namn}: ${GRODOR[r.g].dagar - r.d} dagar kvar${r.v ? '' : ', torr'}`, 2000, 'hand'); return; }
    if (!arAker(x, y)) { if (fri(x, y) || hinderPa(x, y) !== 0) hud.rop('Här går det inte att odla. De gamla åkrarna är gulare än ängen', 2600, 'aker'); return; }
    this.verk(x, y, v); trottna(v === 'spade' ? .8 : .3);
    if (v === 'spade' && !r?.g) ljud.fx('grav'); if (v === 'spade') { if (!r) { L.akrar[k] = { g: null, d: 0, v: 0 }; this.stank(x, y, 0x6b4a2f); this.ritaRuta(k); } else if (!r.g) { delete L.akrar[k]; this.stank(x, y, 0xb3b95a); this.ritaAkrar(); } }
    else if (!r) hud.rop('Gräv först med spaden', 1700, 'aker');
    else if (v === 'fro') { if (r.g) return; if (!L.fro[L.valtFro]) return hud.rop('Slut på frön', 1700, 'aker'); L.fro[L.valtFro]--; ljud.fx('sa'); r.g = L.valtFro; r.d = 0; this.ritaRuta(k); hud.balk(); }
    else if (v === 'kanna') { r.v = 1; ljud.fx('vattna'); this.stank(x, y, 0x9fd0e0); this.ritaRuta(k); }
  }
  verk(x, y, v) { const n = v === 'fro' ? 'ik-fro-' + L.valtFro : 'ik-' + v, b = this.add.image(x * T + 8, y * T - 2, n).setDepth(NATT - 2).setAngle(-25); this.tweens.add({ targets: b, angle: 20, y: y * T + 5, duration: 150, yoyo: true, onComplete: () => b.destroy() }); }
  stank(x, y, c, n = 7) { for (let i = 0; i < n; i++) { const p = this.add.rectangle(x * T + 8, y * T + 8, 2, 2, c).setDepth(y * T + 15); this.tweens.add({ targets: p, x: p.x + (Math.random() - .5) * 22, y: { from: p.y, to: p.y + 5 - Math.random() * 14 }, alpha: 0, duration: 380, onComplete: () => p.destroy() }); } }
  upp(x, y, n, dx = 0, sen = 0) { const b = this.add.image(x * T + 8 + dx, y * T + 2, 'ik-' + n).setDepth(NATT - 2); if (sen) b.setAlpha(0); this.tweens.add({ targets: b, y: b.y - 24, alpha: { from: 1, to: 0 }, ease: 'Quad.easeIn', delay: sen, duration: 900, onComplete: () => b.destroy() }); }
  // ---- fisket ----
  brygga(x, y) { let b = null; for (let j = y - 14; j < y + 15; j++) for (let i = x - 30; i < x + 31; i++) if (markPa(i, j) === 9 && fri(i, j) && [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, c]) => arVatten(i + a, j + c))) { const d = Math.hypot(i - x, j - y); if (!b || d < b[2]) b = [i, j, d]; } return b; }
  kast(x, y) {
    const g = this.g; if (markPa(g.tx, g.ty) !== 9 || !arVatten(x, y)) return false; const d = Math.hypot(x - g.tx, y - g.ty); if (d > 5.5) return false;
    g.stanna(); g.vand(x, y); g.last = true; this.fisk = { l: 'vantar', t: (1.6 + Math.random() * 5) * (1 - vader().regn * .45), x: x * T + 8, y: y * T + 8 }; ljud.fx('kast'); this.flot.setVisible(true).setPosition(g.x, g.y - 18); this.tweens.add({ targets: this.flot, x: this.fisk.x, y: this.fisk.y, duration: 340, ease: 'Quad.easeOut', onComplete: () => { ljud.fx('plask'); this.stank(x, y, 0xe6f3f3); } }); return true;
  }
  slutaFiska() { if (this.fisk) { this.fisk = null; this.g.last = false; } this.flot.setVisible(false); this.lina.clear(); hud.fiske(null); }
  fiskeTryck() {
    const f = this.fisk; if (f.l === 'vantar') return this.slutaFiska();
    if (f.l === 'nappar') { const s = Object.entries(FISKAR).reduce((a, [, q]) => a + q.vikt, 0); let r = Math.random() * s, n; for (n in FISKAR) if ((r -= FISKAR[n].vikt) < 0) break; const q = FISKAR[n], u = Math.random() ** 1.7; Object.assign(f, { l: 'drar', n, cm: Math.round(q.cm[0] + (q.cm[1] - q.cm[0]) * u), kraft: q.kraft * (.85 + u * .5), avst: 78, spann: 0, ryck: false, t: .9 }); return hud.fiske(f); }
    if (f.ryck) { f.spann += 30; if (f.spann >= 100) { this.slutaFiska(); ljud.fx('brast'); hud.rop('Linan gick av', 2200, 'fisk'); } } else { f.avst -= 11 / f.kraft; ljud.fx('veva'); }
    if (this.fisk && f.avst <= 0) { const q = FISKAR[f.n], a = L.rekord[f.n]; ljud.fx('plask'); ljud.fx('fangst'); L.fisk[f.n] = (L.fisk[f.n] || 0) + 1; L.rekord[f.n] = Math.max(a || 0, f.cm); this.upp(this.g.tx, this.g.ty - 1, f.n); hud.rop(f.n === 'stovel' ? q.namn : `${q.namn}, ${f.cm} cm${a && f.cm > a ? '. Din största!' : ''}`, 2600, 'fisk'); if (f.n !== 'stovel') hud.tips('fisk', 'Frysen står i Stora sjöboden'); this.slutaFiska(); }
  }
  fiska(dt) {
    const f = this.fisk, g = this.g; f.t -= dt;
    if (f.l === 'vantar') { this.flot.y += Math.sin(this.time.now / 260) * .04; if (f.t < 0) { f.l = 'nappar'; f.t = 1.15; ljud.fx('napp'); this.stank(f.x / T | 0, f.y / T | 0, 0xe6f3f3); hud.rop('Napp! Tryck!', 1100, 'fisk'); } }
    else if (f.l === 'nappar') { this.flot.setPosition(f.x, f.y + 3 + Math.sin(this.time.now / 45) * 2); if (f.t < 0) { this.slutaFiska(); return hud.rop('Den smet', 1700, 'fisk'); } }
    else { if (f.t < 0) { f.ryck = !f.ryck; f.t = f.ryck ? .45 + Math.random() * .7 * f.kraft : .8 + Math.random() * .9; } f.spann = Math.max(0, f.spann - dt * 9); if (f.ryck) f.avst = Math.min(100, f.avst + dt * 7 * f.kraft); const u = f.avst / 100; this.flot.setPosition(g.x + (f.x - g.x) * (.25 + .75 * u) + (f.ryck ? Math.sin(this.time.now / 30) * 2 : 0), g.y + (f.y - g.y) * (.25 + .75 * u)); hud.fiske(f); }
    const s = { ner: [4, -14], upp: [5, -24], hoger: [12, -24], vanster: [-12, -24] }[g.rikt], a = g.x + s[0], b = g.y + s[1]; this.lina.clear().lineStyle(1.4, 0x6a4530).lineBetween(g.x + s[0] * .3, g.y - 8, a, b).lineStyle(.7, 0xf4f4ee, .85).lineBetween(a, b, this.flot.x, this.flot.y - 2);
  }
  update(_, ms) {
    const dt = Math.min(.05, ms / 1000), g = this.g; if (tick(dt) && (!g.last || this.kor)) { this.klivAv(true); g.last = true; return somna(this, true); }
    g.w.fart = 88 * fartAv() * (this.bad.i ? .5 : this.stock.bar ? .62 : 1); trottna(0); this.arbeta(dt); this.bad.uppdatera(dt); if (this.hugger) this.huggs(dt); this.roka(dt); if (this.kor) this.kor.uppdatera(dt); else g.uppdatera(dt); this.stock.uppdatera(dt); this.grill.uppdatera(dt); if (this.fisk) this.fiska(dt); hud.klocka();
    const ruta = (g.x >> 6) * 1000 + (g.y >> 6); if (ruta !== this.sist) { this.sist = ruta; this.bytGrannar(); } this.malaKo(1);
    const v = this.cameras.main.worldView, l = ljus(); this.natt.setPosition(v.x - 40, v.y - 40).setSize(v.width + 80, v.height + 80).setFillStyle(l.hex); this.vadret.uppdatera(dt, v); this.lyssna(dt, l.morker); this.lykta.setPosition(g.x, g.y - 8).setAlpha(l.morker * .34); const ko = this.kor; this.stralen.setAlpha(ko ? l.morker * .5 * ko.f.lykta : 0); if (ko) this.stralen.setPosition(ko.x + Math.cos(ko.a) * 58, ko.y + Math.sin(ko.a) * 58 - 4).setRotation(ko.a).setScale(2, 1.5); for (const [f, a] of this.fonster) f.setAlpha(l.morker * a);
    const tidn = this.time.now; if (this.flagga) this.flagga.setTexture('flagga' + (Math.floor(tidn / 260) % 3));
    for (const b of this.glitter) { b.liv = (b.liv ?? Math.random()) - dt * .55; if (b.liv < 0) { b.liv = 1; const x = v.x + Math.random() * v.width | 0, y = v.y + Math.random() * v.height | 0; b.ok = arVatten(x >> 4, y >> 4) && arVatten((x >> 4) - 1, y >> 4) && arVatten((x >> 4) + 1, y >> 4); b.setPosition(x, y); } b.setAlpha(b.ok ? Math.sin(b.liv * Math.PI) * .55 : 0); }
    if (this.grindmitt) { const nara = Math.hypot(g.x - this.grindmitt[0], g.y - this.grindmitt[1]) < 46; if (nara !== this.grindnara) { if (this.grindnara !== undefined) ljud.fx('grind'); this.grindnara = nara; this.grinden.forEach((l, i) => l.forEach(b => b.setAlpha(+(nara === !!i)))); } }
    // det som skymmer gubben blir genomskinligt
    for (const k of this.tanda) for (const b of this.rutnat.get(k) || []) if (b.hog) { const w = b.displayWidth, x = b.x - w * b.originX, over = b.depth > g.y && g.x > x + 4 && g.x < x + w - 4 && g.y - 4 > b.y - b.height && g.y - 20 < b.y; const m = over ? .42 : 1; if (b.alpha !== m) b.setAlpha(Math.abs(b.alpha - m) < .06 ? m : b.alpha + (m - b.alpha) * Math.min(1, dt * 11)); }
  }
}
