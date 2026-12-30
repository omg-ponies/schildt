// Inne i husen. Väggar, dörrar, fönster, trappor och fast inredning kommer ur paket/inne. Möblerna är påhittade.
import { T, Bild, h2, brus, ton, rgb } from './bas.js';
import { V } from './varld.js';
import { L, brinner, tid, tick, ljus, plats } from './lage.js';
import { hud } from './hud.js';
import { Gubbe } from './gubbe.js';
import { zooma, somna } from './gemensamt.js';
import { MOBLER, ELDSTAD, PA_VAGG, PA_BANK, LAMPOR, matta, ritaMobel, ritaFast, ritaTrave, fastBild } from './mobler.js';
import { ljud } from './ljud.js';
import { oppnaKyl, oppnaFrys, oppnaVedbod, elda } from './forrad.js';
import { kokbok, servera, fartAv } from './mat.js';
import { badkladd, taPaBadklader } from './bad.js';
import { vader, regna } from './vader.js';

const STIL = { // [golv, vägg, list]
  B01: ['#b98a55', '#d9d3bd', '#8fa3a0'], B02: ['#a87c4c', '#c9d2c0', '#8a9a86'], B03: ['#b48755', '#dccfb4', '#a5805a'], B04: ['#8d7355', '#a98460', '#7b5b3e'], B06: ['#8a7152', '#8f6f50', '#6b4f36'],
  B06K: ['#807a70', '#b9b4a8', '#8b867b'], B07: ['#9a7c58', '#b0906a', '#83643f'], B08: ['#9b8465', '#a88b68', '#7d6243'], B09: ['#b88a58', '#c69a66', '#966c3e'],
};
// Trappans fot och topp: varifrån man kan kliva på, och var man kommer fram.
const TRAPPA = {
  B01E: { till: 'O', pa: () => true, fram: [10, 13], rikt: 'vanster' }, B01O: { till: 'E', pa: () => true, fram: [10, 13], rikt: 'vanster' },
  B03E: { till: 'O', pa: (x, y) => x === 9 && y === 9, fram: [3, 7], rikt: 'upp' }, B03O: { till: 'E', pa: (x, y) => x === 3 && y === 8, fram: [10, 9], rikt: 'hoger' },
};
export class Inne extends Phaser.Scene {
  constructor() { super('inne'); }
  create(d) {
    this.d = d; const n = d.hus + '_' + d.vaning, p = this.p = this.cache.json.get('inne-' + n), h = this.h = V.objekt.hus.find(h => h.id === d.hus), stil = STIL[d.hus + d.vaning] || STIL[d.hus];
    this.mobler = (MOBLER[n] || []).map(([slag, x, y, w = 1, hh = 1]) => ({ slag, x, y, w, h: hh })); const tagen = new Set(); for (const m of this.mobler) if (!matta(m.slag) && !PA_VAGG.has(m.slag) && !PA_BANK.has(m.slag)) for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) tagen.add(y * p.bredd + x);
    this.kod = (x, y) => p.rutor[y]?.[x] ?? 0; this.stangt = (x, y) => d.hus === 'B02' && p.rumsnummer[y]?.[x] === 4; const tr = this.tr = TRAPPA[d.hus + d.vaning];
    const fri = (x, y) => { const k = this.kod(x, y); return (k === 1 || k === 3 || k === 9 || k === 4 || k === 6 && !!tr?.pa(x, y)) && !tagen.has(y * p.bredd + x) && !this.stangt(x, y); };
    const gron = 'rum-' + n; if (!this.textures.exists(gron)) this.textures.addCanvas(gron, this.mala(stil)); this.add.image(0, -T, gron).setOrigin(0).setDepth(-5);
    const fasta = ritaFast(this, p); for (const m of this.mobler) { const k = `mob-${m.slag}-${m.w}-${m.h}`; if (!this.textures.exists(k)) this.textures.addCanvas(k, ritaMobel(m.slag, m.w, m.h)); const vagg = PA_VAGG.has(m.slag), bank = PA_BANK.has(m.slag); m.b = this.add.image(m.x * T, (m.y + m.h) * T - (vagg ? 5 : bank ? 11 : 0), k).setOrigin(0, 1).setDepth(matta(m.slag) ? -3 : vagg ? -4 : (m.y + m.h) * T - (bank ? 2 : 3)); }
    this.lampor = this.mobler.filter(m => LAMPOR[m.slag]).map(m => { const [a, u, st] = LAMPOR[m.slag]; return this.add.image(m.x * T + a, (m.y + 1) * T - u, 'glod').setDepth(1e6 + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb45a).setScale(st).setAlpha(0); });
    this.sakerna(fasta);
    let x, y, rikt; if (d.ruta) [[x, y], rikt] = [d.ruta, d.rikt]; else { const r = p.dorrar.find(q => q.id === d.dorr).rutor, m = r[r.length >> 1], s = [[0, -1, 'upp'], [0, 1, 'ner'], [1, 0, 'hoger'], [-1, 0, 'vanster']].find(([a, b]) => [1, 3].includes(this.kod(m[0] + a, m[1] + b))); x = m[0] + s[0]; y = m[1] + s[1]; rikt = s[2]; }
    this.g = new Gubbe(this, x, y, { fri, W: p.bredd, H: p.hojd, fart: 76, tryck: (a, b) => this.tryck(a, b), agera: () => this.agera(), yta: () => 'tra' }, rikt); this.fri = fri; plats.hamta = () => ({ inne: { hus: d.hus, vaning: d.vaning, ruta: this.bad ? [this.bad.x >> 4, this.bad.y - 2 >> 4] : [this.g.tx, this.g.ty], rikt: this.g.rikt } }); if (d.hus !== 'B09') L.bad = 0; this.g.drakt(badkladd() ? 'gubbe-bad' : 'gubbe'); this.start = [x, y]; this.pa = this.kod(x, y);
    this.natt = this.add.rectangle(-600, -600, 2400, 2400, 0xffffff).setOrigin(0).setDepth(1e6).setBlendMode(Phaser.BlendModes.MULTIPLY);
    zooma(this); this.omstorlek(); this.cameras.main.setBackgroundColor('#1b1a22').setRoundPixels(true).fadeIn(220, 26, 36, 41);
    if (d.dorr) hud.rop(h.namn + ({ B06K: ', stallet', B06E: ', logen' }[d.hus + d.vaning] || ''), 1900, 'hus');
  }
  // Det man kan använda: { rutor, gor }. Eldstäderna har också bilder som byts när det brinner.
  sakerna(fasta) {
    this.saker = []; this.eldar = []; this.anga = []; this.bad = null; this.kok = null; const rutor = m => { const r = []; for (let y = m.y; y < m.y + m.h; y++) for (let x = m.x; x < m.x + m.w; x++) r.push([x, y]); return r; };
    const eld = (slag, rutor, mitt, byt) => { const e = { nyckel: `${this.d.hus}-${this.d.vaning}-${slag}`, byt, pa: null, sken: this.add.image(...mitt, 'glod').setDepth(1e6 + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a40).setAlpha(0), f: rutor[0][0] }; this.eldar.push(e); this.saker.push({ rutor, gor: () => { if (slag === 'spis' && brinner(e.nyckel)) return kokbok(id => this.laga(id, mitt)); if (elda(e.nyckel, ELDSTAD[slag]) && slag === 'spis') hud.tips('spis', 'Tryck på spisen igen när den är varm, så lagar du mat'); } }); };
    for (const s in fasta) { const { rutor, bilder } = fasta[s], n = bilder.length; eld(s, rutor, [bilder.reduce((a, q) => a + q[2] * T + 8, 0) / n, (bilder[0][3] + 1) * T - 7], pa => { for (const [b, v] of bilder) b.setTexture(fastBild(this, s, v, true, pa)); }); }
    for (const m of this.mobler) {
      if (m.slag === 'ugn') { const n = 'mob-ugn-eld'; if (!this.textures.exists(n)) this.textures.addCanvas(n, ritaMobel('ugn-eld', 1, 1)); const slackt = m.b.texture.key; eld('ugn', rutor(m), [m.x * T + 8, (m.y + 1) * T - 7], pa => m.b.setTexture(pa ? n : slackt)); }
      if (m.slag === 'kyl') this.saker.push({ rutor: rutor(m), gor: oppnaKyl }); if (m.slag === 'frys') this.saker.push({ rutor: rutor(m), gor: oppnaFrys });
      if (m.slag === 'trave') { const rita = () => { const n = 'trave-' + Math.min(126, L.vedbod); if (!this.textures.exists(n)) this.textures.addCanvas(n, ritaTrave(m.w, L.vedbod)); m.b.setTexture(n); }; rita(); this.saker.push({ rutor: rutor(m), gor: () => oppnaVedbod(rita) }); }
      if (m.slag === 'lave') this.saker.push({ rutor: rutor(m), gor: () => this.bada(m) });
    }
  }
  sakVid(x, y) { const i = (a, b) => this.saker.find(s => s.rutor.some(r => r[0] === a && r[1] === b)); return i(x, y) || (this.fri(x, y) ? null : i(x, y + 1)); }
  gaTillSak(s, x, y) { // närmaste fria ruta intill saken
    const g = this.g, r = []; for (const [a, b] of s.rutor) for (const [c, e] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (this.fri(a + c, b + e)) r.push([Math.hypot(a + c - x, b + e - y) + Math.hypot(a + c - g.tx, b + e - g.ty) * .5, a + c, b + e, a, b]);
    for (const [, X, Y, a, b] of r.sort((p, q) => p[0] - q[0])) if (g.gaTill(X, Y, () => { g.vand(a, b); s.gor(); })) return true; return false;
  }
  // Bastun: badkläder på, upp på laven, och en skopa vatten varje gång man trycker.
  bada(m) {
    if (!brinner('B09-E-ugn')) return hud.rop('Bastun är kall. Elda i ugnen först', 2400, 'bad'); const g = this.g; g.stanna(); g.last = true; taPaBadklader(); this.bad = { t: 0, x: g.x, y: g.y, n: 0, puff: 0 }; g.x = (m.x + m.w / 2) * T; g.y = (m.y + 1) * T + 3; g.rikt = 'ner'; g.gang = 0; g.pose = [12, (m.y + m.h) * T + 2]; g.skugga.setVisible(false); g.drakt('gubbe-bad'); this.skopa();
  }
  skopa() { const b = this.bad; if (b.n > 4 || b.t < b.n * 1.1 - 1) return; b.n++; b.till = b.t + 5; b.puff = 3; ljud.fx('loyly'); hud.rop(b.n === 1 ? 'Du kastar på en skopa vatten' : ['En skopa till', 'Nu är det varmt', 'Riktigt varmt!', 'Sista skopan'][b.n - 2], 2000, 'bad'); if (b.n === 1) hud.tips('skopa', 'Tryck för mer ånga'); }
  badar(dt) {
    const b = this.bad; b.t += dt; b.puff -= dt; L.min += dt * 7; // en stund i bastun går fort
    if (b.puff > 0) this.puffa(dt, 7.5 * T, 2.6 * T, 30, 100); if (b.t > b.till) { const g = this.g; g.x = b.x; g.y = b.y; g.last = false; g.pose = null; g.skugga.setVisible(true); g.rita(); this.bad = null; L.varm = L.min + 150; hud.rop('Varm och skön. Spring ner till sjön och hoppa i!', 3800, 'bad'); }
  }
  puffa(dt, x, y, ut, ner = 0) { if ((this.puffT = (this.puffT || 0) - dt) > 0) return; this.puffT = .11; const p = this.add.image(x + (Math.random() - .5) * 10, y, 'rok').setDepth(9e5); Object.assign(p, { liv: 0, sx: p.x, sy: y, f: Math.random(), ut, ner }); this.anga.push(p); }
  // Spisen: maten står på ett par sekunder, sedan får man äta den eller ta med den.
  laga(id, [x, y]) { const g = this.g; g.stanna(); g.last = true; this.kok = { id, t: 0, x, y: y - 22, ljud: 0 }; L.min += 25; }
  kokar(dt) { const k = this.kok; k.t += dt; this.puffa(dt, k.x, k.y, 6); if ((k.ljud -= dt) < 0) { k.ljud = .42; ljud.fx('stek'); } if (k.t > 2.4) { this.kok = null; this.g.last = false; servera(k.id); } }
  brinna(dt) {
    const mork = Math.min(1, ljus().morker * 1.4); this.lampor.forEach((l, i) => l.setAlpha(mork * (.5 + Math.sin(this.time.now / 300 + i * 2) * .025)));
    const nu = this.time.now; for (const e of this.eldar) { const pa = brinner(e.nyckel); if (pa !== e.pa) { e.pa = pa; e.byt(pa); } e.sken.setAlpha(pa ? .5 + Math.sin(nu / 90 + e.f) * .06 + Math.sin(nu / 37) * .04 : 0).setScale(1.5 + Math.sin(nu / 130 + e.f) * .06); }
    this.anga = this.anga.filter(p => { p.liv += dt / 2.6; if (p.liv >= 1) { p.destroy(); return false; } p.setPosition(Math.round(p.sx - p.liv * (p.ut + p.f * p.ut * 2.3)), Math.round(p.sy - Math.sin(p.liv * 2.4) * 26 + p.f * 14 * (p.ner ? 1 : .3))).setScale(p.ner ? 1 + p.liv * 2.4 : .6 + p.liv).setAlpha(.55 * (1 - p.liv)); return true; });
  }
  omstorlek() { const c = this.cameras.main, w = this.p.bredd * T, h = this.p.hojd * T, vw = c.width / c.zoom, vh = c.height / c.zoom; c.stopFollow(); const mx = Math.max(0, (vw - w) / 2) + 24, my = Math.max(0, (vh - h) / 2) + 40; c.setBounds(-mx, -my, w + 2 * mx, h + 2 * my + 70 / c.zoom); c.centerOn(this.g.x, this.g.y); c.startFollow(this.g.s, true, .2, .2, 0, 12); }
  mala([golv, vagg, list]) {
    const p = this.p, b = new Bild(p.bredd * T, (p.hojd + 1) * T), topp = '#4b3a33', K = (x, y) => this.kod(x, y), rum = k => k === 1 || k === 3 || k === 4 || k === 6 || k === 7 || k === 8 || k === 9, sten = this.d.hus + this.d.vaning === 'B06K';
    const wc = this.d.hus === 'B01' && this.d.vaning === 'E', kakel = (x, y) => wc && p.rumsnummer[y][x] === 5;
    for (let y = 0; y < p.hojd; y++) for (let x = 0; x < p.bredd; x++) {
      const k = K(x, y), X = x * T, Y = (y + 1) * T; if (!k) continue;
      if (this.stangt(x, y)) { b.r(X, Y, T, T, '#2a2226'); continue; }
      if (k === 2 || k === 5) {
        b.r(X, Y, T, T, (i, j) => ton(topp, (h2(i + X, j + Y, 4) - .5) * .05)); const oppen = rum(K(x, y + 1)) && !this.stangt(x, y + 1);
        if (oppen) { b.r(X, Y - 6, T, 22, (i, j) => j > 18 ? ton(list, j === 19 ? .15 : -.12) : j < 2 ? ton(vagg, -.28) : ton(vagg, (sten || !/B0[123]/.test(this.d.hus) ? ((X + i) % 5 === 4 && !sten ? -.18 : (brus((X + i) / 5, j / 4, 6) - .5) * .16) : ((X + i) % 8 === 0 && j % 5 < 3 ? -.07 : 0))));
          if (k === 5) { b.r(X, Y - 2, T, 14, '#f0ece0'); b.r(X + (K(x - 1, y) === 5 ? 0 : 2), Y, T - (K(x - 1, y) === 5 ? 0 : 2) - (K(x + 1, y) === 5 ? 0 : 2), 10, (i, j) => i + j < 6 ? '#d6ebf0' : '#a4cbd8'); b.r(X, Y + 4, T, 1, '#f0ece0'); b.r(X + 7, Y, 2, 10, '#f0ece0'); if (/B0[123]/.test(this.d.hus)) { const G = { B01: '#b1493a', B02: '#6d8c57', B03: '#4b6f94' }[this.d.hus], tyg = (i, j) => i % 3 === 2 ? ton(G, -.18) : j % 4 === 1 ? '#f3ecd8' : G; b.r(X, Y - 3, T, 3, tyg); if (K(x - 1, y) !== 5) b.r(X - 1, Y - 3, 5, 16, tyg); if (K(x + 1, y) !== 5) b.r(X + 12, Y - 3, 5, 16, tyg); } } }
        else if (k === 5) { const st = rum(K(x - 1, y)) || rum(K(x + 1, y)); if (st) b.r(X + 5, Y, 6, T, (i, j) => i === 0 || i === 5 ? '#f0ece0' : '#a4cbd8'); else b.r(X, Y + 4, T, 7, (i, j) => j === 0 || j === 6 ? '#f0ece0' : '#a4cbd8'); }
        if (rum(K(x + 1, y))) b.r(X + 15, Y, 1, T, ton(topp, -.4)); if (rum(K(x - 1, y))) b.r(X, Y, 1, T, ton(topp, -.4)); if (rum(K(x, y - 1))) b.r(X, Y, T, 2, ton(topp, .18));
        continue;
      }
      const g = k === 9 ? ton(golv, -.3) : golv;
      b.r(X, Y, T, T, (i, j) => { if (kakel(x, y)) return (X + i) % 8 === 0 || (Y + j) % 8 === 0 ? '#a9b6b8' : '#d5dddb'; if (sten) return ton(g, ((X + i + ((Y + j) >> 3 & 1) * 5) % 11 === 0 || (Y + j) % 8 === 0 ? -.25 : (h2((X + i) / 11 | 0, (Y + j) >> 3, 3) - .5) * .16)); const r = (Y + j) >> 2, s = (X + i + Math.floor(h2(r, 1, 8) * 40)) % 44; return ton(g, (Y + j) % 4 === 3 ? -.2 : s === 0 ? -.28 : (h2(r, (X + i + Math.floor(h2(r, 1, 8) * 40)) / 44 | 0, 3) - .5) * .2); });
      if ([2, 5].includes(K(x, y - 1))) b.r(X, Y, T, 3, '#20161a', 60);
      if (k === 4) { b.r(X, Y, T, T, (i, j) => ton('#c7b893', (i + j) % 3 === 0 ? -.12 : 0)); }
      if (k === 6) { const lod = K(x, y - 1) === 6 || K(x, y + 1) === 6; const vag = this.d.hus === 'B03'; b.r(X, Y, T, T, (i, j) => { const u = vag ? i : j, m = u % 4; return ton('#9a6a3d', m === 3 ? -.45 : m === 0 ? .25 : 0); }); if (!(K(x - 1, y) === 6)) b.r(X, Y, 1, T, '#5b3b22'); if (!(K(x + 1, y) === 6)) b.r(X + 15, Y, 1, T, '#5b3b22'); if (this.d.vaning === 'O') b.r(X, Y, T, T, '#1d1420', 60 + (vag ? x * 12 : y * 5)); }
    }
    for (let y = 1; y < p.hojd; y++) for (let x = 0; x < p.bredd; x++) if (K(x, y - 1) === 5 && rum(K(x, y))) for (let j = 0; j < 26; j++) for (let i = 0; i < T; i++) if (rum(K((x * T + i + (j >> 1)) >> 4, y + (j >> 4)))) b.p(x * T + i + (j >> 1), (y + 1) * T + j + 2, '#fff0b8', 40); // solen genom fönstret
    return b.duk();
  }
  ut(id) { if (this.g.last) return; this.g.last = true; const d = this.h.dorrar.find(q => q.id === id), c = this.cameras.main; c.fadeOut(170, 26, 36, 41); c.once('camerafadeoutcomplete', () => { ljud.fx('dorr'); this.scene.stop(); this.scene.run('ute', { ruta: d.utanfor, rikt: d.vetter }); }); }
  byt() { if (this.g.last) return; this.g.last = true; const c = this.cameras.main; c.fadeOut(200, 26, 36, 41); c.once('camerafadeoutcomplete', () => this.scene.restart({ hus: this.d.hus, vaning: this.tr.till, ruta: this.tr.fram, rikt: this.tr.rikt })); }
  sov() { this.g.stanna(); hud.ruta([hud_text('Sova till i morgon?')], [['Ja', () => { this.g.last = true; somna(this); }], ['Inte än']]); }
  sangVid(x, y) { return this.mobler.find(m => m.slag === 'sang' && this.d.hus === 'B01' && x >= m.x && x < m.x + m.w && y >= m.y - 1 && y < m.y + m.h); }
  tryck(px, py) {
    if (this.bad) return this.skopa(); if (this.kok) return;
    const g = this.g, x = Math.floor(px / T), y = Math.floor(py / T), s = this.sangVid(x, y); if (s) { const v = [s.x + s.w, s.y + 1]; return g.gaTill(...v, () => { g.vand(s.x, s.y + 1); this.sov(); }); }
    const sak = this.sakVid(x, y); if (sak) return this.gaTillSak(sak, x, y);
    let m = null; if (this.fri(x, y)) m = [x, y]; else for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (this.fri(x + a, y + c) && (!m || Math.hypot(a, c) < Math.hypot(m[0] - x, m[1] - y))) m = [x + a, y + c]; if (m) g.gaTill(...m);
  }
  agera() { if (this.bad) return this.skopa(); const [x, y] = this.g.fram; if (this.g.last) return; if (this.sangVid(x, y)) return this.sov(); this.sakVid(x, y)?.gor(); }
  update(_, ms) {
    const dt = Math.min(.05, ms / 1000), g = this.g; if (tick(dt) && !g.last) { g.last = true; return somna(this, true); } g.w.fart = 76 * fartAv(); g.uppdatera(dt); this.brinna(dt); if (this.bad) this.badar(dt); if (this.kok) this.kokar(dt); hud.klocka(); regna(); ljud.varld({ ute: false, regn: vader().regn, morker: ljus().morker, eld: this.eldar.reduce((a, e) => e.pa ? Math.max(a, .35 + .65 * Math.max(0, 1 - Math.hypot(e.sken.x - g.x, e.sken.y - g.y) / 170)) : a, 0) });
    const k = this.kod(g.tx, g.ty); if (k !== this.pa) { this.pa = k; if (k === 4) { const d = this.p.dorrar.find(d => d.slag === 'ytterdorr' && d.rutor.some(r => r[0] === g.tx && r[1] === g.ty)); if (d) this.ut(d.id); } else if (k === 6 && this.tr) this.byt(); }
    const l = ljus(), c = q => Math.round(255 - (255 - q) * .45); this.natt.setFillStyle(c(l.r) << 16 | c(l.g) << 8 | c(l.b));
  }
}
import { text as t0 } from './text.js';
const hud_text = s => t0(s, 2);
