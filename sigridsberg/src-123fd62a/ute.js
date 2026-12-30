// Gården ute.
import { T, Bild, h2, klam } from './bas.js';
import { V, harInne, fri, markPa, hinderPa, dorrPa, arAker, arVatten } from './varld.js';
import { malaBit, BIT, PX } from './mark.js';
import { malaTrad, malaSnar, tradmatt } from './trad.js';
import * as S from './saker.js';
import { ritaHus } from './hus.js';
import { L, VERKTYG, tid, tick, ljus, steg, plats } from './lage.js';
import { hud } from './hud.js';
import { text } from './text.js';
import { Gubbe } from './gubbe.js';
import { zooma, somna } from './gemensamt.js';
const { GRODOR, FISKAR } = S, NATT = 1e6, LYSER = new Set(['B01', 'B02', 'B03']);
const MOT = { ner: 'upp', upp: 'ner', hoger: 'vanster', vanster: 'hoger' };

export class Ute extends Phaser.Scene {
  constructor() { super('ute'); }
  lagg(nyckel, gor) { if (!this.textures.exists(nyckel)) this.textures.addCanvas(nyckel, gor()); return nyckel; }
  still(x, y, nyckel, djup, ox = .5, oy = 1, hog = false) { // sak som står still: göms när den är långt borta
    const b = this.add.image(Math.round(x), Math.round(y), nyckel).setOrigin(ox, oy).setDepth(djup ?? y).setVisible(false), k = (y >> 8) * 100 + (x >> 8);
    (this.rutnat.get(k) || this.rutnat.set(k, []).get(k)).push(b); if (hog) b.hog = true; return b;
  }
  create(data) {
    this.rutnat = new Map(); this.bitar = new Map(); this.ko = []; this.tanda = new Set(); this.akrar = new Map(); this.fisk = null;
    this.husen(); this.traden(); this.sakerna();
    this.glitter = Array.from({ length: 26 }, () => this.add.image(0, 0, this.lagg('glitter', () => new Bild(7, 1).r(0, 0, 7, 1, '#d8eef0', 150).r(2, 0, 3, 1, '#ffffff').duk())).setDepth(-3).setAlpha(0));
    this.natt = this.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setDepth(NATT).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.lykta = this.add.image(0, 0, 'glod').setDepth(NATT + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setScale(1.6).setAlpha(0);
    this.lina = this.add.graphics().setDepth(NATT - 1); this.flot = this.add.image(0, 0, this.lagg('flote', () => new Bild(5, 6).r(1, 0, 3, 3, '#d8452f').r(1, 3, 3, 2, '#f5f0e2').duk())).setVisible(false).setDepth(NATT - 1);
    const s = V.objekt.start; this.g = new Gubbe(this, s.x, s.y, { fri, W: V.W, H: V.H, fart: 88, vidSteg: (x, y, g) => this.vidDorr(x, y, g), tryck: (x, y) => this.tryck(x, y), agera: () => this.agera() }, 'upp');
    const c = this.cameras.main; c.setBounds(0, 0, V.W * T, V.H * T + 90).setRoundPixels(true); zooma(this); c.startFollow(this.g.s, true, .16, .16, 0, 12);
    this.events.on('wake', (_, d) => this.kom(d)); this.kom(data);
  }
  kom(d) {
    plats.hamta = () => ({ ute: { ruta: [this.g.tx, this.g.ty], rikt: this.g.rikt } });
    if (d?.ruta) { this.g.x = d.ruta[0] * T + 8; this.g.y = d.ruta[1] * T + 11; this.g.rikt = d.rikt || 'ner'; }
    this.g.stanna(); this.g.last = false; this.g.ned = null; this.g.rita(); this.slutaFiska(); this.ritaAkrar(); zooma(this); const c = this.cameras.main; c.centerOn(this.g.x, this.g.y); c.fadeIn(260, 26, 36, 41); this.bytGrannar(true); this.malaKo(99);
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
      for (const d of h.dorrar) { // en trampsten utanför dörrar på gavlar och baksidor, som annars inte syns från söder
        if (d.vetter === 'ner') continue; const [x, y] = d.utanfor, sid = d.vetter !== 'upp'; this.still(x * T + 8, y * T + (sid ? 9 : 11), this.lagg('troskel' + sid, () => sid ? S.stenbumling(11, 14, '#b3aca0', 3) : S.stenbumling(17, 8, '#b3aca0', 4)), -1.2, .5, .5);
        if (sid) this.still(x * T + (d.vetter === 'hoger' ? 1 : 15), y * T + 14, this.lagg('dorrblad' + h.id, () => new Bild(3, 24).r(0, 0, 3, 24, (i, j) => i === 1 ? h.farger.dorr : '#3b2a25').duk()), y * T + 4, .5, 1);
      }
    }
  }
  traden() {
    for (const t of V.objekt.trad) {
      const m = tradmatt(t), n = `trad-${t.art}-${m.b}-${m.h}-${m.v}`; this.lagg(n, () => malaTrad(t.art, m.b, m.h, m.v));
      const x = t.x * T + 8, y = t.y * T + 14; this.still(x, y + 2, n, y, .5, 1, m.h > 20); const s = 'skugga-' + m.b; this.lagg(s, () => S.skugga(m.b, Math.round(m.b * .42))); this.still(x + 3, y - 1, s, -1.4, .5, .5);
    }
    // småväxt i skogsmarken, aldrig på öppen mark
    for (let v = 0; v < 4; v++) this.lagg('snar' + v, () => malaSnar(v));
    for (let y = 1; y < V.H; y++) for (let x = 0; x < V.W; x++) if (markPa(x, y) === 5 && !hinderPa(x, y) && markPa(x, y - 1) === 5 && !dorrPa(x, y - 1) && h2(x, y, 77) < .085) { const r = h2(x, y, 78); this.still(x * T + 8 + (h2(x, y, 79) - .5) * 8, y * T + 14, 'snar' + (r < .4 ? 0 : r < .7 ? 1 : r < .9 ? 2 : 3)); }
  }
  sakerna() {
    const F = V.objekt.foremal, hojd = new Map(); this.namn = new Map();
    for (const f of F) for (const [x, y] of f.rutor || [[f.x, f.y]]) { this.namn.set(y * V.W + x, f.namn); hojd.set(y * V.W + x, f.hojd_m); }
    for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) {
      const h = hinderPa(x, y), i = y * V.W + x, X = x * T, Y = (y + 1) * T; if (h < 21 || h > 23) continue; const lik = (a, b) => hinderPa(a, b) === h, sida = !lik(x - 1, y) && !lik(x + 1, y) && (lik(x, y - 1) || lik(x, y + 1));
      if (h === 21) { const u = Math.round(4 + (hojd.get(i) || .6) * 8), v = (x * 3 + y * 5) % 4; this.still(X, Y, this.lagg(`mur-${u}-${sida}-${v}`, () => S.mur(v, u, sida)), Y, 0); }
      else if (h === 22) this.still(X, Y, this.lagg('stangsel' + sida, () => S.stangsel(sida)), Y, 0); else this.still(X, Y, this.lagg('grind', S.grind), Y - 9, 0);
    }
    for (const f of F) {
      const x = f.x * T + 8, y = f.y * T + 14; let b;
      if (f.typ === 'flaggstang') { this.lagg('flagga0', () => S.flaggstang(0)); this.lagg('flagga1', () => S.flaggstang(1)); this.lagg('flagga2', () => S.flaggstang(2)); this.flagga = this.still(x - 7, y + 3, 'flagga0', y, 0); }
      if (f.typ === 'elstolpe') this.still(x, y + 1, this.lagg('elstolpe', S.elstolpe), y); if (f.typ === 'gravd_brunn') this.still(x, y + 4, this.lagg('brunn', S.brunn), y);
      if (f.typ === 'natstolpe') { const t = !f.namn.includes('utan'); this.still(x, y + 1, this.lagg('nat' + t, () => S.natstolpe(t)), y); }
      if (f.typ === 'sten') { const st = f.namn.startsWith('stort') ? [20, 18] : f.namn.startsWith('vitt') ? [16, 14] : [12, 9]; this.still(x, y + 2, this.lagg('sten' + f.id, () => S.stenbumling(...st, f.namn.startsWith('vitt') ? '#d9d5ca' : '#938d84', f.x)), y); }
      if (f.typ === 'fordon') {
        b = this.still(x, y, this.lagg('ford-' + f.namn, () => S.fordon(f.namn)), y, .5, .5); if (f.namn === 'Svart elbil') b.setOrigin(.5, .78).setDepth(y); else if (f.namn === 'Timmervagn') b.setAngle(f.riktning_grader - 180).setDepth(y + 14); else if (f.namn === 'Fyrhjuling') b.setAngle(f.riktning_grader).setDepth(y + 2); else b.setOrigin(.5, .75);
        for (const k of V.fordon) if (Math.hypot(k % V.W - f.x, (k / V.W | 0) - f.y) < 4) this.namn.set(k, f.namn);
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
    const r = L.akrar[k], x = k % V.W, y = k / V.W | 0; let a = this.akrar.get(k); if (!a) this.akrar.set(k, a = { j: this.add.image(x * T, y * T, 'jord0').setOrigin(0).setDepth(-2) });
    a.j.setTexture('jord' + (r.v ? 1 : 0)); if (r.g) { const n = `groda-${r.g}-${steg(r)}`; if (!a.g) a.g = this.add.image(x * T, y * T + 15, n).setOrigin(0, 1).setDepth(y * T + 12); a.g.setTexture(n); } else if (a.g) { a.g.destroy(); a.g = null; }
  }
  // ---- att göra saker ----
  vidDorr(x, y, g) {
    const d = dorrPa(x, y); if (!d || d.dorr.utanfor[0] !== g.tx || d.dorr.utanfor[1] !== g.ty || g.rikt !== MOT[d.dorr.vetter]) return false;
    const mx = g.x - g.tx * T, my = g.y - g.ty * T; if ({ upp: my > 7, ner: my < 13, vanster: mx > 7, hoger: mx < 9 }[g.rikt]) return false; this.gaIn(d); return true;
  }
  gaLangt(x, y) { this.slutaFiska(); if (this.g.gaTill(x, y)) { this.g.snabb = true; this.mark(x, y); } } // från kartan, i rask takt
  stangt(h) { // utan planlösningar: namnet på huset, och vid Huvudhuset kan man sova
    const nu = this.time.now; this.g.stanna(); if (nu < (this.knackat || 0)) return; this.knackat = nu + 1500;
    if (h.id !== 'B01') return hud.rop(h.namn, 1900, 'hus');
    hud.ruta([text('Huvudhuset', 3), text('Sova till i morgon?', 2)], [['Ja', () => { this.g.last = true; somna(this); }], ['Inte än']]);
  }
  gaIn({ hus, dorr }) {
    if (this.g.last) return; if (!harInne(hus)) { this.g.vand(...dorr.ruta); return this.stangt(hus); } this.g.last = true; this.g.vand(...dorr.ruta); this.slutaFiska(); const c = this.cameras.main; c.fadeOut(170, 26, 36, 41);
    c.once('camerafadeoutcomplete', () => { this.scene.sleep(); this.scene.run('inne', { hus: hus.id, vaning: dorr.vaning, dorr: dorr.id }); });
  }
  tryck(px, py) {
    if (this.fisk) return this.fiskeTryck(); const x = Math.floor(px / T), y = Math.floor(py / T), g = this.g, v = VERKTYG[L.verktyg];
    const b = this.hus.filter(b => b.visible && b.hus.dorrar.length && py < b.depth + 1 && py > b.y - b.height + 6 && px > b.x + 6 && px < b.x + b.width - 6).sort((a, c) => c.depth - a.depth)[0];
    if (b) { const d = b.hus.dorrar.map(d => [Math.hypot(d.ruta[0] * T + 8 - px, d.ruta[1] * T + 4 - py) + (d.vetter === 'ner' ? 0 : 14), d]).sort((a, c) => a[0] - c[0])[0][1]; if (g.gaTill(...d.utanfor, () => this.gaIn({ hus: b.hus, dorr: d }))) return this.mark(...d.utanfor); }
    const r = L.akrar[y * V.W + x], nara = Math.max(Math.abs(x - g.tx), Math.abs(y - g.ty)) <= 1;
    if (r?.g && steg(r) === 3 || arAker(x, y) && (v === 'spade' && !r || v === 'fro' && r && !r.g || v === 'kanna' && r && !r.v)) { if (nara) { g.stanna(); g.vand(x, y); this.gor(x, y); } else g.gaBredvid(x, y, () => this.gor(x, y)); return; }
    if (v === 'spo' && arVatten(x, y)) { if (this.kast(x, y)) return; const p = this.brygga(x, y); if (p) { this.mark(p[0], p[1]); return g.gaTill(p[0], p[1], () => { if (!this.kast(x, y)) this.kast(p[0], p[1] - 1); }); } }
    const n = this.namn.get(y * V.W + x); if (n && !fri(x, y)) { if (nara) return hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn'); return g.gaBredvid(x, y, () => hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn')); }
    let m = null; if (fri(x, y)) m = [x, y]; else for (let d = 1; d < 4 && !m; d++) for (let a = -d; a <= d; a++) for (let c = -d; c <= d; c++) if (fri(x + a, y + c) && (!m || Math.hypot(a, c) < Math.hypot(m[0] - x, m[1] - y))) m = [x + a, y + c];
    if (m && g.gaTill(...m)) this.mark(...m);
  }
  mark(x, y) { this.ring?.destroy(); const r = this.ring = this.add.image(x * T + 8, y * T + 9, 'ring').setDepth(-.5); this.tweens.add({ targets: r, scale: .5, alpha: 0, duration: 480, onComplete: () => r.destroy() }); }
  agera() {
    if (this.g.last) return; if (this.fisk) return this.fiskeTryck(); const g = this.g, [x, y] = g.fram, d = dorrPa(x, y); if (d && d.dorr.utanfor[0] === g.tx && d.dorr.utanfor[1] === g.ty) return this.gaIn(d);
    if (VERKTYG[L.verktyg] === 'spo') { const dx = x - g.tx, dy = y - g.ty; for (let i = 3; i > 0; i--) if (arVatten(g.tx + dx * i, g.ty + dy * i) && this.kast(g.tx + dx * i, g.ty + dy * i)) return; return hud.rop(markPa(g.tx, g.ty) === 9 ? 'Vänd dig mot vattnet' : 'Fiska gör man från bryggan', 2200, 'spo'); }
    const n = this.namn.get(y * V.W + x); if (n && !fri(x, y)) return hud.rop(n[0].toUpperCase() + n.slice(1), 2200, 'namn'); const h = L.akrar[g.ty * V.W + g.tx]; if (!arAker(x, y) && h) return this.gor(g.tx, g.ty); this.gor(x, y);
  }
  gor(x, y) {
    const k = y * V.W + x, v = VERKTYG[L.verktyg]; let r = L.akrar[k];
    if (r?.g && steg(r) === 3) { const s = r.g, n = 1 + (Math.random() < .35), f = 1 + (Math.random() < .6); L.vaska[s] = (L.vaska[s] || 0) + n; L.fro[s] = (L.fro[s] || 0) + f; r.g = null; r.d = 0; this.ritaRuta(k); hud.balk(); this.upp(x, y, s); return hud.rop(`+${n} ${GRODOR[s].namn}`, 1500, 'skord'); }
    if (v === 'hand') { if (r?.g) hud.rop(`${GRODOR[r.g].namn}: ${GRODOR[r.g].dagar - r.d} dagar kvar${r.v ? '' : ', torr'}`, 2000, 'hand'); return; }
    if (!arAker(x, y)) { if (fri(x, y) || hinderPa(x, y) !== 0) hud.rop('Här går det inte att odla. De gamla åkrarna är gulare än ängen', 2600, 'aker'); return; }
    this.verk(x, y, v);
    if (v === 'spade') { if (!r) { L.akrar[k] = { g: null, d: 0, v: 0 }; this.stank(x, y, 0x6b4a2f); this.ritaRuta(k); } }
    else if (!r) hud.rop('Gräv först med spaden', 1700, 'aker');
    else if (v === 'fro') { if (r.g) return; if (!L.fro[L.valtFro]) return hud.rop('Slut på frön', 1700, 'aker'); L.fro[L.valtFro]--; r.g = L.valtFro; r.d = 0; this.ritaRuta(k); hud.balk(); }
    else if (v === 'kanna') { r.v = 1; this.stank(x, y, 0x9fd0e0); this.ritaRuta(k); }
  }
  verk(x, y, v) { const n = v === 'fro' ? 'ik-fro-' + L.valtFro : 'ik-' + v, b = this.add.image(x * T + 8, y * T - 2, n).setDepth(NATT - 2).setAngle(-25); this.tweens.add({ targets: b, angle: 20, y: y * T + 5, duration: 150, yoyo: true, onComplete: () => b.destroy() }); }
  stank(x, y, c) { for (let i = 0; i < 7; i++) { const p = this.add.rectangle(x * T + 8, y * T + 8, 2, 2, c).setDepth(y * T + 15); this.tweens.add({ targets: p, x: p.x + (Math.random() - .5) * 22, y: { from: p.y, to: p.y + 5 - Math.random() * 14 }, alpha: 0, duration: 380, onComplete: () => p.destroy() }); } }
  upp(x, y, n) { const b = this.add.image(x * T + 8, y * T + 2, 'ik-' + n).setDepth(NATT - 2); this.tweens.add({ targets: b, y: b.y - 24, alpha: { from: 1, to: 0 }, ease: 'Quad.easeIn', duration: 900, onComplete: () => b.destroy() }); }
  // ---- fisket ----
  brygga(x, y) { let b = null; for (let j = y - 14; j < y + 15; j++) for (let i = x - 30; i < x + 31; i++) if (markPa(i, j) === 9 && fri(i, j) && [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, c]) => arVatten(i + a, j + c))) { const d = Math.hypot(i - x, j - y); if (!b || d < b[2]) b = [i, j, d]; } return b; }
  kast(x, y) {
    const g = this.g; if (markPa(g.tx, g.ty) !== 9 || !arVatten(x, y)) return false; const d = Math.hypot(x - g.tx, y - g.ty); if (d > 5.5) return false;
    g.stanna(); g.vand(x, y); g.last = true; this.fisk = { l: 'vantar', t: 1.6 + Math.random() * 5, x: x * T + 8, y: y * T + 8 }; this.flot.setVisible(true).setPosition(g.x, g.y - 18); this.tweens.add({ targets: this.flot, x: this.fisk.x, y: this.fisk.y, duration: 340, ease: 'Quad.easeOut', onComplete: () => this.stank(x, y, 0xe6f3f3) }); return true;
  }
  slutaFiska() { if (this.fisk) { this.fisk = null; this.g.last = false; } this.flot.setVisible(false); this.lina.clear(); hud.fiske(null); }
  fiskeTryck() {
    const f = this.fisk; if (f.l === 'vantar') return this.slutaFiska();
    if (f.l === 'nappar') { const s = Object.entries(FISKAR).reduce((a, [, q]) => a + q.vikt, 0); let r = Math.random() * s, n; for (n in FISKAR) if ((r -= FISKAR[n].vikt) < 0) break; const q = FISKAR[n], u = Math.random() ** 1.7; Object.assign(f, { l: 'drar', n, cm: Math.round(q.cm[0] + (q.cm[1] - q.cm[0]) * u), kraft: q.kraft * (.85 + u * .5), avst: 78, spann: 0, ryck: false, t: .9 }); return hud.fiske(f); }
    if (f.ryck) { f.spann += 30; if (f.spann >= 100) { this.slutaFiska(); hud.rop('Linan gick av', 2200, 'fisk'); } } else f.avst -= 11 / f.kraft;
    if (this.fisk && f.avst <= 0) { const q = FISKAR[f.n], a = L.fangst[f.n]; L.fangst[f.n] = { n: (a?.n || 0) + 1, cm: Math.max(a?.cm || 0, f.cm) }; this.upp(this.g.tx, this.g.ty - 1, f.n); hud.rop(f.n === 'stovel' ? q.namn : `${q.namn}, ${f.cm} cm${a && f.cm > a.cm ? '. Din största!' : ''}`, 2600, 'fisk'); this.slutaFiska(); }
  }
  fiska(dt) {
    const f = this.fisk, g = this.g; f.t -= dt;
    if (f.l === 'vantar') { this.flot.y += Math.sin(this.time.now / 260) * .04; if (f.t < 0) { f.l = 'nappar'; f.t = 1.15; this.stank(f.x / T | 0, f.y / T | 0, 0xe6f3f3); hud.rop('Napp! Tryck!', 1100, 'fisk'); } }
    else if (f.l === 'nappar') { this.flot.setPosition(f.x, f.y + 3 + Math.sin(this.time.now / 45) * 2); if (f.t < 0) { this.slutaFiska(); return hud.rop('Den smet', 1700, 'fisk'); } }
    else { if (f.t < 0) { f.ryck = !f.ryck; f.t = f.ryck ? .45 + Math.random() * .7 * f.kraft : .8 + Math.random() * .9; } f.spann = Math.max(0, f.spann - dt * 9); if (f.ryck) f.avst = Math.min(100, f.avst + dt * 7 * f.kraft); const u = f.avst / 100; this.flot.setPosition(g.x + (f.x - g.x) * (.25 + .75 * u) + (f.ryck ? Math.sin(this.time.now / 30) * 2 : 0), g.y + (f.y - g.y) * (.25 + .75 * u)); hud.fiske(f); }
    const s = { ner: [4, -14], upp: [5, -24], hoger: [12, -24], vanster: [-12, -24] }[g.rikt], a = g.x + s[0], b = g.y + s[1]; this.lina.clear().lineStyle(1.4, 0x6a4530).lineBetween(g.x + s[0] * .3, g.y - 8, a, b).lineStyle(.7, 0xf4f4ee, .85).lineBetween(a, b, this.flot.x, this.flot.y - 2);
  }
  update(_, ms) {
    const dt = Math.min(.05, ms / 1000), g = this.g; if (tick(dt) && !g.last) { g.last = true; return somna(this, true); }
    g.uppdatera(dt); if (this.fisk) this.fiska(dt); hud.klocka();
    const ruta = (g.x >> 6) * 1000 + (g.y >> 6); if (ruta !== this.sist) { this.sist = ruta; this.bytGrannar(); } this.malaKo(1);
    const v = this.cameras.main.worldView, l = ljus(); this.natt.setPosition(v.x - 40, v.y - 40).setSize(v.width + 80, v.height + 80).setFillStyle(l.hex); this.lykta.setPosition(g.x, g.y - 8).setAlpha(l.morker * .34); for (const [f, a] of this.fonster) f.setAlpha(l.morker * a);
    const tidn = this.time.now; if (this.flagga) this.flagga.setTexture('flagga' + (Math.floor(tidn / 260) % 3));
    for (const b of this.glitter) { b.liv = (b.liv ?? Math.random()) - dt * .55; if (b.liv < 0) { b.liv = 1; const x = v.x + Math.random() * v.width | 0, y = v.y + Math.random() * v.height | 0; b.ok = arVatten(x >> 4, y >> 4) && arVatten((x >> 4) - 1, y >> 4) && arVatten((x >> 4) + 1, y >> 4); b.setPosition(x, y); } b.setAlpha(b.ok ? Math.sin(b.liv * Math.PI) * .55 : 0); }
    // det som skymmer gubben blir genomskinligt
    for (const k of this.tanda) for (const b of this.rutnat.get(k) || []) if (b.hog) { const w = b.displayWidth, x = b.x - w * b.originX, over = b.depth > g.y && g.x > x + 4 && g.x < x + w - 4 && g.y - 4 > b.y - b.height && g.y - 20 < b.y; const m = over ? .42 : 1; if (b.alpha !== m) b.setAlpha(Math.abs(b.alpha - m) < .06 ? m : b.alpha + (m - b.alpha) * Math.min(1, dt * 11)); }
  }
}
