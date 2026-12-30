// Timmervagnen: hakas på fyrhjulingen när man backar in mot draget, följer i dess spår och hakas av med ett tryck.
import { T, Bild, klam } from './bas.js';
import { V, fri, markPa, satFordon, fordonsrutor } from './varld.js';
import { L } from './lage.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';
import { bildNamn, MITT } from './kora.js';
const A = Math.abs, DRAG = 30, AXEL = 36, KROK = 17; // pixlar: mitten till dragets spets, spetsen till hjulen, fyrhjulingens mitt till kroken
export const vinkel = d => Math.atan2(Math.sin(d), Math.cos(d));
const mark = (x, y) => fri(x / T | 0, y / T | 0) && markPa(x / T | 0, y / T | 0) !== 9;

export class Vagn {
  constructor(sc, f) {
    this.sc = sc; this.id = f.id; this.f = f; [this.x, this.y, this.a] = L.fordon[f.id] || [f.x * T + 8, f.y * T + 8, (f.riktning_grader - 90) * Math.PI / 180]; this.los = false; this.mjuk = 0; this.ton = 0;
    this.sk = sc.add.image(0, 0, sc.lagg('vagnskugga', () => { const b = new Bild(60, 26); b.oval(24, 12.5, 24, 11, '#16281f', 82); b.r(46, 11, 13, 4, '#16281f', 82); return b.duk(); })).setDepth(-1.1); this.b = sc.add.image(0, 0, bildNamn(sc, f.id, this.a)).setOrigin(.5, MITT);
    this.ring = sc.add.image(0, 0, 'ring').setDepth(-.9).setVisible(false); this.raknaRutor(); this.rita();
  }
  get spets() { return [this.x + Math.cos(this.a) * DRAG, this.y + Math.sin(this.a) * DRAG]; }
  raknaRutor() { this.rutor = new Set(fordonsrutor(this.f, [this.x, this.y, this.a])); }
  spara() { L.fordon[this.id] = [Math.round(this.x), Math.round(this.y), +this.a.toFixed(2)]; }
  rita() { this.sk.setPosition(Math.round(this.x) + 2, Math.round(this.y) + 1).setRotation(this.a); this.b.setTexture(bildNamn(this.sc, this.id, this.a, false, L.lass.map(l => l[0]).join(''))).setPosition(Math.round(this.x), Math.round(this.y)).setDepth(this.y + 5 + Math.max(0, Math.sin(this.a)) * 4); }
  nara(px, py) { const X = px - this.x, Y = py + 5 - this.y, c = Math.cos(this.a), s = Math.sin(this.a), u = X * c + Y * s, v = Y * c - X * s; return u > -31 && u < 15 && A(v) < 15; }
  avstand(x, y) { const X = x - this.x, Y = y - this.y, c = Math.cos(this.a), s = Math.sin(this.a), u = X * c + Y * s, v = Y * c - X * s; return Math.hypot(u - klam(u, -27, 24), v); } // till flaket och draget
  krok(k) { return [k.x - Math.cos(k.a) * KROK, k.y - Math.sin(k.a) * KROK]; }
  // Medan man kör fyrhjulingen utan vagn: ringen visar draget, och backar man in rätt hakar den på.
  sok(k, dt) {
    const [hx, hy] = this.krok(k), [sx, sy] = this.spets, d = Math.hypot(hx - sx, hy - sy), ratt = A(vinkel(k.a - this.a)) < 1.15; if (d > 22) this.los = false; this.ton += dt;
    const syns = d < 130 && !this.los; this.ring.setVisible(syns); if (syns) this.ring.setPosition(Math.round(sx), Math.round(sy)).setScale(1.1 + Math.sin(this.ton * 5) * .18).setAlpha(.9);
    if (k.v >= 0 || this.los || d > 9) return false;
    if (!ratt) { hud.rop('Vänd fyrhjulingen, så att den backar rakt mot draget', 2600, 'vagn'); return false; }
    this.koppla(k); return true;
  }
  koppla(k, tyst) { // spåret börjar som en rak linje från hjulen till kroken
    L.slap = true; this.minne = []; this.ring.setVisible(false); this.rakt(k); if (tyst) return; this.mjuk = 1; this.fx = this.x; this.fy = this.y; this.fa = this.a; k.v = 0; k.vag = null; this.spara(); ljud.fx('koppla');
    if (L.tips.vagnpa) hud.rop('Timmervagnen är på', 1800, 'vagn'); else { L.tips.vagnpa = 1; hud.rop('Timmervagnen är på. Stanna och tryck på den för att haka av', 4800, 'vagn'); }
  }
  rakt(k) { const [hx, hy] = this.krok(k), c = Math.cos(this.a), s = Math.sin(this.a); this.spar = []; for (let i = 44; i >= 0; i -= 2) this.spar.push([hx - c * i, hy - s * i]); }
  hakaAv() { L.slap = false; this.los = true; this.mjuk = 0; this.spara(); this.raknaRutor(); const k = L.kor; satFordon(L.fordon, k === 'K01' ? ['K01', this.id] : k); ljud.fx('lossa'); hud.rop('Timmervagnen är av', 1800, 'vagn'); }
  minns(k) { const M = this.minne, m = M[M.length - 1]; if (!m || Math.hypot(k.x - m[0], k.y - m[1]) > 4 || A(vinkel(k.a - m[2])) > .12) { M.push([k.x, k.y, k.a, this.a]); if (M.length > 240) M.shift(); } }
  folj(k, dt) { // framåt: hjulen rullar där kroken redan har varit, så vagnen fastnar inte i hörn
    const [hx, hy] = this.krok(k), S = this.spar, e = S[S.length - 1]; if (Math.hypot(hx - e[0], hy - e[1]) > 1.5) S.push([hx, hy]);
    let kvar = AXEL, p = [hx, hy], i = S.length - 1; for (; i >= 0; i--) { const q = S[i], l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l >= kvar) { p = [p[0] + (q[0] - p[0]) * kvar / l, p[1] + (q[1] - p[1]) * kvar / l]; break; } kvar -= l; p = q; } if (i > 6) S.splice(0, i - 6);
    if (Math.hypot(hx - p[0], hy - p[1]) > 6) this.a = Math.atan2(hy - p[1], hx - p[0]); this.stall(hx, hy, dt); this.minns(k);
  }
  stall(hx, hy, dt) {
    this.x = hx - Math.cos(this.a) * DRAG; this.y = hy - Math.sin(this.a) * DRAG;
    if (this.mjuk > 0) { this.mjuk = Math.max(0, this.mjuk - dt * 5); const m = this.mjuk; this.b.setPosition(0, 0); const x = this.x, y = this.y; this.x += (this.fx - x) * m; this.y += (this.fy - y) * m; this.rita(); this.x = x; this.y = y; } else this.rita();
  }
  backa(k, mot, v, dt) { // bakåt: vagnen går först dit man siktar och fyrhjulingen följer efter. Sant om det gick
    const l = v * dt, w = vinkel(mot + Math.PI - this.a), a = this.a + klam(w, -1.5 * dt, 1.5 * dt) * Math.min(1, v / 30), c = Math.cos(a), s = Math.sin(a), [hx, hy] = this.krok(k), ax = hx - Math.cos(this.a) * AXEL - c * l, ay = hy - Math.sin(this.a) * AXEL - s * l, HX = ax + c * AXEL, HY = ay + s * AXEL;
    let ka = Math.atan2(k.y - HY, k.x - HX); const m = Math.max(1.2, A(vinkel(k.a - this.a)) - dt); ka = a + klam(vinkel(ka - a), -m, m); const X = HX + Math.cos(ka) * KROK, Y = HY + Math.sin(ka) * KROK, B = [HX - c * (DRAG + 27), HY - s * (DRAG + 27)];
    if (!k.ledig(X, Y) || !mark(ax, ay) || !mark(B[0] - s * 7, B[1] + c * 7) || !mark(B[0] + s * 7, B[1] - c * 7)) return false;
    this.minne = []; this.a = a; k.x = X; k.y = Y; k.a = vinkel(ka); this.stall(HX, HY, dt); this.rakt(k); return true;
  }
}
