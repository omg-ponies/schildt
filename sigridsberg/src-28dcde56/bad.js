// Badet: från bryggan eller stranden hoppar man i, simmar runt och går upp igen. Badkläderna har man på sig från bastun eller när man hoppar i.
import { T } from './bas.js';
import { V, fri, arVatten, markPa } from './varld.js';
import { L } from './lage.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';
const SIDOR = [[0, 1], [1, 0], [-1, 0], [0, -1]], BADAR = 240; // minuter man har badkläderna på sig
export const badkladd = () => L.bad > L.min;
export const taPaBadklader = () => { L.bad = L.min + BADAR; };
const vattnet = (x, y) => x > 0 && y > 1 && x < V.W - 1 && arVatten(x, y);
export class Bad {
  constructor(sc) { this.sc = sc; this.i = false; this.hopp = null; this.ring = [0, 1].map(() => sc.add.image(0, 0, 'ring').setDepth(-2).setVisible(false)); }
  kladsel() { this.sc.g.drakt(this.i ? 'gubbe-sim' : badkladd() ? 'gubbe-bad' : 'gubbe'); }
  kanter(x, y, n) { const r = []; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (fri(x + a, y + b)) for (const [c, d] of SIDOR) if (vattnet(x + a + c, y + b + d)) r.push([Math.hypot(a, b) + (d < 0 ? 0 : .1), x + a, y + b, x + a + c, y + b + d]); return r.sort((p, q) => p[0] - q[0]); }
  // Sant om trycket på vattnet blev ett bad. Utan badkläder gäller det bara från bryggan, så att man inte råkar hoppa i.
  vill(x, y) {
    const g = this.sc.g; if (!vattnet(x, y)) return false; if (!badkladd() && !(markPa(g.tx, g.ty) === 9 && Math.hypot(x - g.tx, y - g.ty) < 5)) return false;
    for (const [, a, b, c, d] of this.kanter(x, y, 12).slice(0, 14)) if (g.gaTill(a, b, () => this.hoppa(c, d))) { g.snabb = true; return true; } return false;
  }
  hoppa(x, y) { // i från kanten till vattenrutan (x, y), och gärna en ruta längre ut
    const g = this.sc.g, dx = x - g.tx, dy = y - g.ty; g.stanna(); g.vand(x, y); g.last = true; this.land = [g.tx, g.ty]; taPaBadklader(); g.drakt('gubbe-bad'); if (vattnet(x + dx, y + dy)) { x += dx; y += dy; }
    this.hopp = { t: 0, x: g.x, y: g.y, X: x * T + 8, Y: y * T + 11, h: 15, tid: .55, sen: () => { this.i = true; g.w.fri = vattnet; g.last = false; this.kladsel(); g.skugga.setVisible(false); ljud.fx('plums'); this.sc.stank(x, y, 0xe6f3f3, 16); if (L.varm > L.min) { L.varm = 0; L.ork = Math.min(100, L.ork + 20); hud.rop('Från bastun rakt i sjön. Härligt!', 3200, 'bad'); } else hud.tips('bad', 'Simma dit du vill. Tryck på land så går du upp'); } };
  }
  upp(x, y, sen) { const g = this.sc.g; g.stanna(); g.vand(x, y); g.last = true; this.hopp = { t: 0, x: g.x, y: g.y, X: x * T + 8, Y: y * T + 11, h: 7, tid: .35, sen: () => { ljud.fx('plask'); this.sc.stank(g.tx, g.ty, 0xe6f3f3); this.i = true; this.sluta(); sen?.(); } }; this.i = false; this.kladsel(); this.visaRingar(false); }
  sluta() { const g = this.sc.g; if (this.i || this.hopp) { this.i = false; this.hopp = null; g.last = false; g.skugga.setVisible(true); } g.w.fri = fri; this.visaRingar(false); this.kladsel(); }
  visaRingar(v) { for (const r of this.ring) r.setVisible(v); }
  tryck(px, py) { // i vattnet: simma dit, eller till närmaste kant och upp
    const g = this.sc.g, x = Math.floor(px / T), y = Math.floor(py / T); if (this.hopp) return; if (vattnet(x, y)) { if (g.gaTill(x, y)) this.sc.mark(x, y); return; }
    for (const [, a, b, c, d] of this.kanter(x, y, 14).slice(0, 20)) if (g.gaTill(c, d, () => this.upp(a, b, () => this.sc.tryck(px, py)))) return; hud.rop('Där går det inte att komma upp', 1800, 'bad');
  }
  steg(x, y) { if (this.i && !this.hopp && fri(x, y)) { this.upp(x, y); return true; } return false; } // simmar med tangenterna mot land
  uppdatera(dt) {
    const g = this.sc.g, h = this.hopp; if (h) { h.t = Math.min(1, h.t + dt / h.tid); g.x = h.x + (h.X - h.x) * h.t; g.y = h.y + (h.Y - h.y) * h.t; g.lyft = Math.sin(h.t * Math.PI) * h.h; g.rita(); if (h.t >= 1) { g.lyft = 0; this.hopp = null; h.sen(); g.rita(); } }
    if (this.i) { this.visaRingar(true); const t = this.sc.time.now / 1000; this.ring.forEach((r, i) => { const u = (t * .7 + i / 2) % 1; r.setPosition(Math.round(g.x), Math.round(g.y) - 6).setScale(1 + u * 1.5).setAlpha(.6 * (1 - u)); }); if ((this.tag = (this.tag || 0) - dt) < 0 && g.gang) { this.tag = .55; ljud.fx('simtag'); } }
    else if (!h && !this.sc.kor && L.bad && !badkladd()) { L.bad = 0; this.kladsel(); hud.rop('Du klär på dig igen', 1800, 'bad'); }
  }
}
