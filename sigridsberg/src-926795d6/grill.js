// Grillen på högra bryggan (trädäcket med räcket). Att den står där har ägaren berättat; den finns inte i paketet, så rutan är vald för att inte vara i vägen.
import { T, Bild, ton } from './bas.js';
import { V } from './varld.js';
import { L, brinner, ljus } from './lage.js';
import { hud } from './hud.js';
import { ljud } from './ljud.js';
import { kokbok, servera } from './mat.js';
export const GRILL = [96, 24], GLOD_TID = 180;
function malaGrill(glod) { // en svart klotgrill på tre ben. Locket hänger på sidan när det glöder
  const b = new Bild(26, 28), S = '#2c2e34'; b.l(7, 17, 4, 26, '#7d858b', 1); b.l(17, 17, 20, 26, '#7d858b', 1); b.r(12, 18, 1, 9, '#5f666c'); b.r(6, 22, 13, 1, '#7d858b'); b.oval(20, 25, 2, 2, '#1c1d22'); b.p(20, 25, '#8b9196');
  b.oval(12, 13, 8, 5, (u, v) => v < 0 ? null : ton(S, -u * .15 - v * .1)); b.r(4, 11, 17, 2, i => ton(S, i < 4 ? .22 : .06));
  if (glod) { b.oval(12, 11, 7.6, 3, (u, v, x, y) => (x + y) % 3 ? '#e8662a' : '#ffc24d'); for (let x = 6; x < 20; x += 2) b.r(x, 9, 1, 5, '#4a4d54'); b.r(4, 11, 1, 1, S); b.oval(23, 16, 2, 5, (u, v) => ton(S, v < -.2 ? .25 : 0)); }
  else { b.oval(12, 10, 8, 6.4, (u, v) => v > .15 ? null : ton(S, -u * .22 - v * .3)); b.r(10, 2, 5, 2, '#a5793f'); b.r(8, 6, 2, 1, '#8b9196'); } return b.kant('#17181c').duk();
}
export class Grill {
  constructor(sc) {
    this.sc = sc; const [x, y] = GRILL; V.grill = y * V.W + x; this.x = x * T + 8; this.y = y * T + 14; this.steker = null; this.pa = null; sc.lagg('grill', () => malaGrill(false)); sc.lagg('grill-glod', () => malaGrill(true));
    sc.still(this.x + 1, this.y - 1, sc.lagg('skugga-18', () => new Bild(20, 7).oval(9.5, 3, 9.5, 3, '#1c1430', 80).duk()), -1, .5, .5); this.b = sc.still(this.x, this.y + 2, 'grill', this.y); this.fisken = sc.add.image(this.x, this.y - 17, 'ik-abborre').setDepth(this.y + 1).setVisible(false);
    this.sken = sc.add.image(this.x, this.y - 14, 'glod').setDepth(1e6 + 1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff8a30).setAlpha(0);
  }
  vid(px, py) { return Math.abs(px - this.x) < 13 && py > this.y - 28 && py < this.y + 5; }
  ga() { return this.sc.g.gaBredvid(...GRILL, () => { this.sc.g.vand(...GRILL); this.anvand(); }); }
  anvand() {
    if (this.steker) return; const oppna = () => { if (!hud.oppen()) kokbok(id => this.grilla(id), true); }; if (brinner('grill')) return oppna();
    const g = this.sc.g; ljud.fx('tand'); L.eld.grill = L.min + GLOD_TID; hud.rop('Du tänder grillen', 1800, 'ork'); g.stanna(); g.last = true; this.vantar = { t: .9, sen: () => { g.last = false; oppna(); } };
  }
  grilla(id) { const g = this.sc.g; g.stanna(); g.last = true; this.steker = { id, t: 0, ljud: 0 }; L.eld.grill = Math.max(L.eld.grill || 0, L.min + 60); L.min += 15; this.fisken.setVisible(true); }
  sluta() { if (this.steker || this.vantar) this.sc.g.last = false; this.steker = this.vantar = null; this.fisken.setVisible(false); }
  uppdatera(dt) {
    const pa = brinner('grill'); if (pa !== this.pa) { this.pa = pa; this.b.setTexture(pa ? 'grill-glod' : 'grill'); } this.sken.setAlpha(pa ? .16 + ljus().morker * .4 + Math.sin(this.sc.time.now / 90) * .03 : 0);
    if (this.vantar && (this.vantar.t -= dt) < 0) { const s = this.vantar.sen; this.vantar = null; s(); }
    const s = this.steker; if (!s) return; s.t += dt; if ((s.ljud -= dt) < 0) { s.ljud = .42; ljud.fx('stek'); } this.fisken.setFlipX(s.t > 1.5).setY(this.y - 17 - (s.t > 1.35 && s.t < 1.65 ? Math.sin((s.t - 1.35) / .3 * Math.PI) * 9 : 0)); // vänder den en gång
    if (s.t > 3) { this.sluta(); servera(s.id); }
  }
}
