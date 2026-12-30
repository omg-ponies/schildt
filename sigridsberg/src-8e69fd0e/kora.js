// Fyrhjulingen och åkgräsklipparen: hur de ser ut, hur de körs, och gräset man klipper.
import { T, Bild, ton, klam, h2, rgb } from './bas.js';
import { V, fri, markPa, synPa, satFordon } from './varld.js';
import { hittaVag } from './vag.js';
import { typVid } from './mark.js';
import { L } from './lage.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';

// fart i pixlar per sekund, svang i radianer per sekund, sits = [längs fordonet, höjd]
export const FORDON = {
  K01: { namn: 'Fyrhjulingen', fart: 205, acc: 190, svang: 4.2, sits: [-3, 13], lykta: 1 },
  K04: { namn: 'Åkgräsklipparen', fart: 84, acc: 120, svang: 3.4, sits: [-6, 10], lykta: .7, klipper: true },
};
const HJUL = '#1d1d22', NAV = '#9aa09c', SV = '#26272c', A = Math.abs;
// Fordonen är byggda av små klossar: u framåt, v åt sidan, z uppåt. Då stämmer de från alla håll.
const KLOSS = {
  K01(u, v, z) {
    const w = A(u) - 10.5, a = A(v), r = w * w + (z - 5.5) ** 2, G = '#4f8a58';
    if (a >= 5.4 && a < 9.8 && r <= 31) return a > 8.8 && r < 7 ? NAV : r > 19 && (z + Math.floor(u)) % 3 === 0 ? '#3c3d44' : HJUL;
    if (z >= 8 && z <= 9 && u > 12 && u < 15 && a > 1.2 && a < 4.2) return '#fbf4cc'; if (z >= 8 && z <= 9 && u < -12 && u > -15 && a > 1.8 && a < 4.4) return '#d8453a';
    if (z >= 4 && z <= 9 && A(u) < 13.5 && a < 4.6) return z < 6 ? '#3a3c42' : G; if (z >= 10 && z <= 11 && A(w) < 5.4 - (a > 7.6 ? 1.6 : 0) - (z - 10) * 1.2 && a < 9.4 - (z - 10)) return ton(G, .12);
    if (z > 10 && z < 14 && u > 4.5 && u < 12.5 - (z - 11) * 1.6 && a < 3.6 - (z - 11) * .4) return ton(G, .2);
    if ((z === 14 && u > 8 && u < 15.4 || z === 13 && u < -8.6 && u > -15.6) && a < 6.6) { const m = z === 14 ? 11.7 : -12.1, k = 3.7; return a > 5.6 || A(A(u - m) - k) < .75 || a < .6 ? '#8d9492' : null; }
    if (z > 9 && z < 14 && u > -8 && u < 3 && a < 3.6) return z === 13 ? '#44464e' : SV; if (z > 12 && z < 17 && A(u - 4.6) < 1.1 && (a < 1.2 || z === 16 && a < 8)) return a > 5.4 ? '#17171b' : '#6a6f72';
  },
  K04(u, v, z) {
    const a = A(v), O = '#cf5230', b = (u + 9) ** 2 + (z - 5) ** 2, f = (u - 10.5) ** 2 + (z - 3) ** 2;
    if (a >= 4.6 && a < 8 && b <= 28) return a > 7 && b < 7 ? '#e3d9b4' : HJUL; if (a >= 4.4 && a < 7 && f <= 11) return a > 6 && f < 3 ? '#e3d9b4' : HJUL;
    if (z >= 2 && z <= 4 && A(u - .5) < 7 && a < 10.2) return z === 4 ? '#a8412a' : '#5c5f60';
    if (z >= 7 && z <= 8 && u > 14 && u < 16.2 && a > 1 && a < 3.8) return '#f6efc4';
    if (z >= 4 && z <= 10 && u > 3 && u < 15.5 && a < (z === 10 ? 3.4 : 4.4)) return z === 10 && a < 1 ? ton(O, .2) : z < 6 ? SV : O; if (z >= 4 && z <= 8 && u > -14 && u <= 3 && a < (u < -4 ? 6 : 4.8)) return z < 5 ? SV : O;
    if (z > 8 && z < 11 && u > -11 && u < -3 && a < 4) return SV; if (z > 10 && z < 17 && u > -12.5 && u < -10.4 && a < 4) return '#34353c';
    if (z > 9 && z < 14 && A(u - 2) < .9 && a < .9) return '#4a4d50'; if (z === 14) { const r = Math.hypot(u - 1.6, v); if (r > 2 && r < 3.7) return '#17171b'; }
  },
};
const VINKLAR = 32, S = 56, CY = 34;
export function ritaFordon(id, i, over = false) { // över: bara det som sitter framför föraren, sett från oss
  const a = i / VINKLAR * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = KLOSS[id], us = FORDON[id].sits[0], b = new Bild(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let z = 17; z > 0; z--) {
    const X = x + .5 - S / 2, Y = y + .5 - CY + z, u = X * c + Y * s, v = Y * c - X * s, f = k(u, v, z); if (!f) continue;
    if (!over || (u - us) * s > 3.2) b.p(x, y, k(u, v, z + 1) ? ton(f, -.24) : f); break;
  }
  return over ? b.duk() : b.kant('#241c26').duk();
}
const bildNamn = (sc, id, a, over) => { const i = ((Math.round(a / Math.PI / 2 * VINKLAR) % VINKLAR) + VINKLAR) % VINKLAR; return sc.lagg(`ford-${id}-${i}${over ? '-o' : ''}`, () => ritaFordon(id, i, over)); };
const korbar = (x, y) => fri(x, y) && markPa(x, y) !== 9; // inte ut på bryggorna

export class Fordon {
  constructor(sc, f) {
    this.sc = sc; this.id = f.id; this.f = FORDON[f.id]; this.v = 0; this.vag = null; this.fastnat = 0; this.forsok = 0; this.sx = this.sy = 1e9; const p = L.fordon[f.id] || [f.x * T + 8, f.y * T + 8, (f.riktning_grader - 90) * Math.PI / 180]; [this.x, this.y, this.a] = p;
    this.sk = sc.add.image(0, 0, sc.lagg('fordskugga', () => { const b = new Bild(38, 22); b.oval(18.5, 10.5, 18, 10, '#16281f', 82); return b.duk(); })).setDepth(-1.1);
    this.b = sc.add.image(0, 0, bildNamn(sc, this.id, this.a)).setOrigin(.5, CY / S); this.o = sc.add.image(0, 0, bildNamn(sc, this.id, this.a, true)).setOrigin(.5, CY / S).setVisible(false); this.rita();
  }
  rita() {
    const x = Math.round(this.x), y = Math.round(this.y); this.sk.setPosition(x + 2, y + 1).setRotation(this.a); this.b.setTexture(bildNamn(this.sc, this.id, this.a)).setPosition(x, y).setDepth(this.y + 5); if (!this.kors) return;
    const g = this.sc.g, [u, z] = this.f.sits, c = Math.cos(this.a), s = Math.sin(this.a), r = A(c) > .72 ? (c > 0 ? 'hoger' : 'vanster') : s > 0 ? 'ner' : 'upp', skak = this.v > 20 && Math.sin(this.sc.time.now / 45) > .5 ? 1 : 0;
    this.o.setTexture(bildNamn(this.sc, this.id, this.a, true)).setPosition(x, y).setDepth(this.y + 5.2); g.rikt = r; g.x = this.x; g.y = this.y + 3; g.s.setFrame((r === 'ner' ? 0 : r === 'upp' ? 1 : 2) * 4).setFlipX(r === 'vanster').setPosition(Math.round(this.x + u * c), Math.round(this.y + u * s) - z + 7 - skak).setDepth(this.y + 5.1);
  }
  nara(px, py) { return A(px - this.x) < 18 && py > this.y - 22 && py < this.y + 13; }
  spara() { L.fordon[this.id] = [Math.round(this.x), Math.round(this.y), +this.a.toFixed(2)]; }
  // ---- på och av ----
  stig(tyst) {
    const g = this.sc.g; g.stanna(); g.last = true; g.ned = null; L.kor = this.id; satFordon(L.fordon, L.kor); this.kors = true; this.v = 0; this.vag = null; g.skugga.setVisible(false); g.s.setCrop(0, 0, 16, 18); this.o.setVisible(true); this.rita(); hud.kor(this.f.klipper ? this.sc.klipp.andel() : -1, () => this.sc.klivAv());
    if (tyst) return; ljud.fx('start', this.id); hud.tips('kor' + this.id, this.f.klipper ? 'Kör på gräsmattan så klipps den. Håll fingret dit du vill, eller tryck' : 'Håll fingret dit du vill köra, eller tryck på en plats');
  }
  av(tvang) { // kliv av på närmaste lediga ruta
    const g = this.sc.g; this.v = 0; this.vag = null; this.spara(); satFordon(L.fordon, null); const X = this.x / T | 0, Y = this.y / T | 0; let m = null;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (fri(X + a, Y + b)) { const d = Math.hypot((X + a) * T + 8 - this.x, (Y + b) * T + 11 - this.y) + (b < 0 ? 3 : 0); if ((!m || d < m[0]) && hittaVag((x, y) => korbar(x, y) || fri(x, y) || V.fordon.get(y * V.W + x) === this.id, X, Y, X + a, Y + b, V.W, V.H, 60)) m = [d, X + a, Y + b]; }
    if (!m && !tvang) { satFordon(L.fordon, L.kor); return false; } this.kors = false; L.kor = null; g.s.setCrop(); g.skugga.setVisible(true); this.o.setVisible(false); g.last = false; if (m) { g.x = m[1] * T + 8; g.y = m[2] * T + 11; g.vand(X, Y); } g.gang = 0; g.rita(); hud.kor(null); ljud.motor(null); ljud.fx('steg', 'gras'); return true;
  }
  // ---- körningen ----
  ledig(x, y) { const a = Math.floor((x - 5.5) / T), b = Math.floor((x + 5.5) / T), c = Math.floor((y - 5.5) / T), d = Math.floor((y + 5) / T); return korbar(a, c) && korbar(b, c) && korbar(a, d) && korbar(b, d); }
  rakt(x, y) { const n = Math.ceil(Math.hypot(x - this.x, y - this.y) / 5); for (let i = 1; i <= n; i++) if (!this.ledig(this.x + (x - this.x) * i / n, this.y + (y - this.y) * i / n)) return false; return true; }
  till(x, y, igen) { const v = hittaVag(korbar, this.x / T | 0, this.y / T | 0, x, y, V.W, V.H); if (!v || !v.length) return false; this.vag = v; this.mal = [x, y]; this.fastnat = 0; this.sx = 1e9; if (!igen) this.forsok = 0; return true; }
  uppdatera(dt) {
    const g = this.sc.g, k = g.k, F = this.f, n = g.ned; let dx = 0, dy = 0, gas = 0;
    if (!hud.oppen()) {
      dx = (k.h.isDown || k.D.isDown ? 1 : 0) - (k.v.isDown || k.A.isDown ? 1 : 0); dy = (k.n.isDown || k.S.isDown ? 1 : 0) - (k.u.isDown || k.W.isDown ? 1 : 0); if (dx || dy) { gas = 1; this.vag = null; }
      const p = this.sc.input.activePointer; if (n && p.isDown) { n.t += dt; if (n.t > .2 || Math.hypot(p.x - n.x, p.y - n.y) > 22) n.styr = true; if (n.styr) { this.vag = null; const q = p.positionToCamera(this.sc.cameras.main); dx = q.x - this.x; dy = q.y - this.y; const l = Math.hypot(dx, dy); gas = l < 14 ? 0 : klam(l / 70, .3, 1); } }
      if (this.vag) {
        for (let i = Math.min(7, this.vag.length - 1); i > 0; i--) if (this.rakt(this.vag[i][0] * T + 8, this.vag[i][1] * T + 8)) { this.vag.splice(0, i); break; }
        const [a, b] = this.vag[0]; dx = a * T + 8 - this.x; dy = b * T + 8 - this.y; const l = Math.hypot(dx, dy), sist = this.vag.length === 1; gas = sist ? klam(l / 46, .16, 1) : klam(l / 40, .4, 1);
        if (l < (sist ? 5 : 8)) { this.vag.shift(); if (sist) { this.vag = null; gas = 0; } } else if ((this.fastnat += dt) > 1.2) { const w = Math.hypot(this.x - this.sx, this.y - this.sy); this.sx = this.x; this.sy = this.y; this.fastnat = 0; if (w < 6 && (++this.forsok > 3 || !this.till(...this.mal, true))) { this.vag = null; gas = 0; } } // står den still söker den en ny väg några gånger
      }
    }
    let mal = 0; if (gas) { const d = Math.atan2(dy, dx) - this.a, w = Math.atan2(Math.sin(d), Math.cos(d)); this.a += klam(w, -F.svang * dt, F.svang * dt); this.a = Math.atan2(Math.sin(this.a), Math.cos(this.a)); mal = F.fart * gas * Math.max(.1, Math.cos(w)) ** 1.5; }
    this.v += klam(mal - this.v, -F.acc * 2.4 * dt, F.acc * dt); const vx = Math.cos(this.a) * this.v * dt, vy = Math.sin(this.a) * this.v * dt;
    if (this.v > .5) {
      if (this.ledig(this.x + vx, this.y + vy)) { this.x += vx; this.y += vy; } else {
        if (A(vx) > .05 && this.ledig(this.x + vx, this.y)) this.x += vx; else if (A(vy) > .05 && this.ledig(this.x, this.y + vy)) this.y += vy; else this.v = Math.min(this.v, 14); this.v *= 1 - 2 * dt;
        const mx = (this.x / T | 0) * T + 8 - this.x, my = (this.y / T | 0) * T + 8 - this.y, s = 46 * dt, tvars = A(vx) > A(vy); // tar den i något glider den in mot mitten av den fria rutan
        if (this.vag || !tvars) { const n = klam(mx, -s, s); if (this.ledig(this.x + n, this.y)) this.x += n; } if (this.vag || tvars) { const n = klam(my, -s, s); if (this.ledig(this.x, this.y + n)) this.y += n; }
      }
    }
    const m = markPa(this.x / T | 0, this.y / T | 0), fort = this.v / F.fart; let klippte = false;
    if (F.klipper && this.v > 4) for (const q of [-9, 0, 9]) if (this.sc.klipp.klipp((this.x - Math.sin(this.a) * q) / T | 0, (this.y + Math.cos(this.a) * q) / T | 0, this.a)) klippte = true;
    if (klippte) { this.sc.stank(this.x / T - .5 - Math.sin(this.a) * .7, this.y / T - .7 + Math.cos(this.a) * .7, 0x9ccf62); this.nyklippt = .35; const p = this.sc.klipp.andel(); hud.kor(p); if (p >= 100 && !L.tips.klart) { L.tips.klart = 1; hud.rop('Hela gräsmattan är klippt. Så fint!', 4200, 'klipp'); ljud.fx('fangst'); } }
    this.nyklippt = Math.max(0, (this.nyklippt || 0) - dt); if (!F.klipper && fort > .5 && (m === 7 || m === 8) && (this.damm = (this.damm || 0) - dt) < 0) { this.damm = .09; this.sc.stank(this.x / T - .5 - Math.cos(this.a), this.y / T - .4 - Math.sin(this.a), 0xd6c29b, 3); }
    ljud.motor(this.id, fort, this.nyklippt > 0); this.rita();
  }
}

// Gräsmattan: varje klippt ruta minns dagen och åt vilket håll man körde, så att det blir ränder.
const RAND = [rgb('#abdb78'), rgb('#90c95f')], BIT = 256;
export class Klipp {
  constructor(sc) { this.sc = sc; this.bitar = new Map(); this.dag = 0; }
  static gar(x, y) { return synPa(x, y) === 3 && fri(x, y); }
  andel() { // hur mycket av den gräsmatta som går att nå som är klippt
    if (!this.alla) { this.alla = new Set(); const f = V.objekt.foremal.find(f => f.id === 'K04'), sett = new Uint8Array(V.W * V.H), ko = [f.y * V.W + f.x]; sett[ko[0]] = 1; while (ko.length) { const i = ko.pop(), x = i % V.W, y = i / V.W | 0; if (synPa(x, y) === 3) this.alla.add(i); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * V.W + X; if (X >= 0 && Y >= 0 && X < V.W && Y < V.H && !sett[k] && korbar(X, Y)) { sett[k] = 1; ko.push(k); } } } this.n = 0; for (const k in L.klippt) if (this.alla.has(+k)) this.n++; }
    const p = this.n / this.alla.size * 100; return p > 98.5 ? 100 : Math.floor(p);
  }
  klipp(x, y, a) {
    if (!Klipp.gar(x, y)) return false; const k = y * V.W + x, r = Math.cos(a) + Math.sin(a) * 1.01 > 0 ? 0 : 1, nytt = L.klippt[k] === undefined; if (!nytt && (L.klippt[k] & 1) === r) return false; this.andel(); L.klippt[k] = L.dag * 2 + r; if (nytt && this.alla.has(k)) this.n++;
    const rort = new Set(); for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = this.ruta(x + i, y + j); if (b) rort.add(b); } for (const b of rort) b.refresh(); return nytt;
  }
  ruta(x, y) {
    const v = L.klippt[y * V.W + x]; if (v === undefined) return null; const K = `klipp-${x >> 4}-${y >> 4}`; let t = this.bitar.get(K); if (!t) { t = this.sc.textures.exists(K) ? this.sc.textures.get(K) : this.sc.textures.createCanvas(K, BIT, BIT); this.sc.add.image((x >> 4) * BIT, (y >> 4) * BIT, K).setOrigin(0).setDepth(-4); this.bitar.set(K, t); }
    const d = new ImageData(T, T), har = (a, b) => L.klippt[(y + b) * V.W + x + a] !== undefined, V0 = har(-1, 0), H0 = har(1, 0), U0 = har(0, -1), N0 = har(0, 1), c = RAND[v & 1];
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const X = x * T + i, Y = y * T + j; if (!V0 && i < h2(X >> 1, Y >> 1, 5) * 3 || !H0 && i > 15 - h2(X >> 1, Y >> 1, 6) * 3 || !U0 && j < h2(X >> 1, Y >> 1, 7) * 3 || !N0 && j > 15 - h2(X >> 1, Y >> 1, 8) * 3 || typVid(X, Y) !== 3) continue; const o = (j * T + i) * 4, q = h2(X, Y, 9), l = q > .9 ? 12 : q < .1 ? -12 : 0; d.data[o] = c[0] + l; d.data[o + 1] = c[1] + l; d.data[o + 2] = c[2] + l; d.data[o + 3] = 205; }
    t.context.putImageData(d, (x & 15) * T, (y & 15) * T); return t;
  }
  ritaAllt() { if (this.dag === L.dag) return; this.dag = L.dag; this.alla = null; for (const t of this.bitar.values()) t.context.clearRect(0, 0, BIT, BIT); for (const k in L.klippt) this.ruta(k % V.W, k / V.W | 0); for (const t of this.bitar.values()) t.refresh(); }
}
