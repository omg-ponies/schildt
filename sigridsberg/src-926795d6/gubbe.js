// Den man styr: tangenter, tryck för att gå dit, håll för att gå mot fingret.
import { T } from './bas.js';
import { hittaVag } from './vag.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';
const RIKT = { ner: [0, 1], upp: [0, -1], hoger: [1, 0], vanster: [-1, 0] };

export class Gubbe {
  // w: { fri(x, y), W, H, fart, vidSteg(x, y, dx, dy) -> true om något hände, tryck(px, py), agera() }
  constructor(sc, x, y, w, rikt = 'ner') {
    this.sc = sc; this.w = w; this.x = x * T + 8; this.y = y * T + 11; this.rikt = rikt; this.vag = null; this.sen = null; this.gang = 0; this.last = false; this.snabb = false; this.lyft = 0; this.pose = null; // pose = [bildruta, djup] när man sitter
    this.skugga = sc.add.image(0, 0, 'skugga').setDepth(-1); this.s = sc.add.sprite(0, 0, 'gubbe', 0).setOrigin(.5, 1);
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.k = sc.input.keyboard.addKeys({ u: K.UP, n: K.DOWN, v: K.LEFT, h: K.RIGHT, W: K.W, A: K.A, S: K.S, D: K.D, m: K.SPACE, e: K.E, shift: K.SHIFT }, true);
    sc.input.keyboard.on('keydown', e => {
      if (e.repeat && !/^Arrow|^[wasd]$/i.test(e.key)) return;
      if (e.key === 'Escape' && hud.oppen()) return hud.stang(); if (e.key === 'i') return hud.vaska(); if (e.key === 'm') return hud.karta(); if (hud.oppen()) return;
      if (/^[1-6]$/.test(e.key) && !w.kor?.()) hud.valj(+e.key - 1, true); if (e.key === ' ' || e.key === 'e' || e.key === 'Enter') { this.stanna(); w.agera(); }
    });
    sc.input.on('pointerdown', p => { this.ned = { t: 0, x: p.x, y: p.y, styr: false }; const q = p.positionToCamera(sc.cameras.main); this.ned.jobb = !hud.oppen() && !this.last && !!w.borja?.(q.x, q.y); });
    sc.input.on('pointerup', p => { const n = this.ned; this.ned = null; if (!n || n.styr || n.jobb || hud.oppen()) return; const q = p.positionToCamera(sc.cameras.main); w.tryck(q.x, q.y); });
    this.rita();
  }
  get tx() { return Math.floor(this.x / T); } get ty() { return Math.floor((this.y - 2) / T); }
  get fram() { const [a, b] = RIKT[this.rikt]; return [this.tx + a, this.ty + b]; }
  stanna() { this.vag = null; this.sen = null; }
  vand(x, y) { const a = x - this.tx, b = y - this.ty; if (!a && !b) return; this.rikt = Math.abs(a) > Math.abs(b) ? (a > 0 ? 'hoger' : 'vanster') : (b > 0 ? 'ner' : 'upp'); this.rita(); }
  gaTill(x, y, sen) { const v = hittaVag(this.w.fri, this.tx, this.ty, x, y, this.w.W, this.w.H); if (!v) return false; this.vag = v; this.sen = sen || null; this.snabb = false; if (!v.length) { this.vag = null; this.sen = null; sen?.(); } return true; }
  gaBredvid(x, y, sen) { // närmaste fria ruta intill
    let b = null; for (const [a, c] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const X = x + a, Y = y + c; if (!this.w.fri(X, Y)) continue; const d = Math.hypot(X - this.tx, Y - this.ty); if (!b || d < b[0]) b = [d, X, Y]; }
    return b ? this.gaTill(b[1], b[2], () => { this.vand(x, y); sen(); }) : false;
  }
  ledig(x, y) { const f = this.w.fri, a = Math.floor((x - 4.5) / T), b = Math.floor((x + 4.5) / T), c = Math.floor((y - 5) / T), d = Math.floor((y - .5) / T); return f(a, c) && f(b, c) && f(a, d) && f(b, d); }
  uppdatera(dt) {
    let vx = 0, vy = 0; const k = this.k, fart = this.w.fart; let tangent = false;
    if (!this.last && !hud.oppen()) {
      vx = (k.h.isDown || k.D.isDown ? 1 : 0) - (k.v.isDown || k.A.isDown ? 1 : 0); vy = (k.n.isDown || k.S.isDown ? 1 : 0) - (k.u.isDown || k.W.isDown ? 1 : 0); tangent = !!(vx || vy); if (tangent) this.stanna();
      const p = this.sc.input.activePointer, n = this.ned;
      if (tangent) this.w.avbryt?.(); if (n?.jobb) { if (p.isDown) { const q = p.positionToCamera(this.sc.cameras.main); this.w.dra(q.x, q.y); } }
      else if (n && p.isDown) { n.t += dt; if (n.t > .24 || Math.hypot(p.x - n.x, p.y - n.y) > 26) n.styr = true; if (n.styr) { this.stanna(); const q = p.positionToCamera(this.sc.cameras.main), a = q.x - this.x, b = q.y - this.y + 6, l = Math.hypot(a, b); if (l > 9) { vx = a / l; vy = b / l; tangent = true; } } }
      if (this.vag) {
        let rest = fart * dt * (this.snabb ? 1.8 : 1); while (this.vag && rest > 0) { const [a, b] = this.vag[0], X = a * T + 8, Y = b * T + 11, d = Math.hypot(X - this.x, Y - this.y); if (d <= rest) { this.x = X; this.y = Y; rest -= d; this.vag.shift(); if (!this.vag.length) { const s = this.sen; this.vag = null; this.sen = null; this.gang = 0; s?.(); } } else { this.sikta(X - this.x, Y - this.y); this.x += (X - this.x) / d * rest; this.y += (Y - this.y) / d * rest; rest = 0; this.gang += dt; } }
        this.rita(); return;
      }
    }
    if (vx || vy) {
      const l = Math.hypot(vx, vy); vx = vx / l * fart * dt; vy = vy / l * fart * dt; this.sikta(vx, vy); this.gang += dt; let ror = false;
      const [ax, ay] = this.fram; if (this.w.vidSteg?.(ax, ay, this)) return;
      if (vx && this.ledig(this.x + vx, this.y)) { this.x += vx; ror = true; } if (vy && this.ledig(this.x, this.y + vy)) { this.y += vy; ror = true; }
      if (!ror) { // glid in mot mitten av en öppning
        const X = this.tx + Math.sign(vx), Y = this.ty + Math.sign(vy), s = fart * dt * .8;
        if (Math.abs(vx) > Math.abs(vy) && this.w.fri(X, this.ty)) { const m = this.ty * T + 11 - this.y; this.y += Math.sign(m) * Math.min(s, Math.abs(m)); } else if (Math.abs(vy) >= Math.abs(vx) && this.w.fri(this.tx, Y)) { const m = this.tx * T + 8 - this.x; this.x += Math.sign(m) * Math.min(s, Math.abs(m)); }
      }
    } else this.gang = 0;
    this.rita();
  }
  drakt(n) { this.s.setTexture(n); this.rita(); }
  sikta(a, b) { if (Math.abs(a) > Math.abs(b) * 1.05) this.rikt = a > 0 ? 'hoger' : 'vanster'; else if (Math.abs(b) > .001) this.rikt = b > 0 ? 'ner' : 'upp'; }
  rita() {
    const r = this.rikt, d = r === 'ner' ? 0 : r === 'upp' ? 1 : 2, i = this.gang ? (Math.floor(this.gang * 8) % 4 + 1) % 4 : 0; if (i !== this.bi && (this.bi = i) & 1) ljud.fx('steg', this.w.yta?.(this.tx, this.ty));
    this.s.setFrame(this.pose ? this.pose[0] : d * 4 + i).setFlipX(r === 'vanster').setPosition(Math.round(this.x), Math.round(this.y - this.lyft) + 1).setDepth(this.pose ? this.pose[1] : this.y); this.skugga.setPosition(Math.round(this.x), Math.round(this.y));
  }
}
