// Vädret: skurar vissa dagar och dimma vissa morgnar. Det räknas fram ur dagens nummer, så inget behöver sparas.
import { Bild, h2, klam } from './bas.js';
import { arVatten } from './varld.js';
import { L } from './lage.js';
import { hud } from './hud.js';
const klocka = (m, a, b, k) => klam(Math.min((m - a) / k, (b - m) / k), 0, 1); // stiger från 0 till 1 vid a, sjunker till 0 vid b
export function dagens(dag) { // { regn: [från, till] i minuter, dimma: när den har lättat }. Första dagen är alltid klar, andra dagen regnar det och tredje är det dimma
  const u = h2(dag, 3, 91), regn = dag === 2 ? 660 : dag !== 1 && dag !== 3 && u < .32 ? 500 + h2(dag, 4, 91) * 640 : 0;
  return { regn: regn ? [regn, regn + 140 + h2(dag, 5, 91) * 150] : null, dimma: dag === 3 || dag > 3 && h2(dag, 6, 91) < .16 ? 490 + h2(dag, 7, 91) * 100 : 0 };
}
export function vader(min = L.min, dag = L.dag) { const d = dagens(dag), r = d.regn; return { regn: r ? klocka(min, r[0], r[1], 18) : 0, moln: r ? klocka(min, r[0] - 40, r[1] + 40, 40) : 0, dimma: d.dimma ? klam((d.dimma - min) / 80, 0, 1) : 0 }; }
// Regnet vattnar allt som är uppgrävt. Sant om något ändrades. Regn som kommer när man sover räknas i nyDag.
export function regna() { if (vader().regn < .4) return false; let nytt = false; for (const k in L.akrar) if (!L.akrar[k].v) { L.akrar[k].v = 1; nytt = true; } return nytt; }
export const regnarSen = () => { const r = dagens(L.dag).regn; return !!r && r[1] > L.min; };

const N = 128;
function strimmor(antal, langd, s) { const b = new Bild(N, N); for (let i = 0; i < antal; i++) { const x = h2(i, 1, s) * N | 0, y = h2(i, 2, s) * N | 0, l = langd + h2(i, 3, s) * 4 | 0; for (let j = 0; j < l; j++) b.p((x - (j >> 2) + N) % N, (y + j) % N, '#dcebf2', 60 + 110 * j / l); } return b.duk(); }
function slojor() { // mjuka dimstråk i fyra steg, sömlösa åt båda håll
  const M = 256, b = new Bild(M, M), br = (x, y, n, s) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const q = (i, j) => h2((X + i) % n, (Y + j) % n, s), a = q(0, 0), c = q(1, 0), d = q(0, 1), e = q(1, 1); return a + (c - a) * u + (d - a) * v + (a - c - d + e) * u * v; };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const v = br(x / 64, y / 32, 8, 31) * .6 + br(x / 32, y / 16, 16, 32) * .4, k = klam(Math.floor((v - .3) * 9 + ((x + y) & 1) * .5), 0, 4); b.p(x, y, '#e6ebec', 70 + k * 34); } return b.duk();
}
export class Vader {
  constructor(sc, djup) {
    this.sc = sc; const yta = (n, d) => sc.add.tileSprite(0, 0, 64, 64, n).setOrigin(0).setDepth(djup + d).setVisible(false);
    sc.lagg('regn1', () => strimmor(46, 9, 5)); sc.lagg('regn2', () => strimmor(60, 5, 6)); sc.lagg('dimma', slojor); sc.lagg('droppe0', () => new Bild(5, 3).m(0, 0, ['.....', '..x..', '.xxx.'], { x: '#e3f0f4' }).duk()); sc.lagg('droppe1', () => new Bild(5, 3).m(0, 0, ['x...x', '.....', '.x.x.'], { x: '#e3f0f4' }).duk()); sc.lagg('droppring', () => new Bild(9, 5).m(0, 0, ['..xxxxx..', 'x.......x', 'x.......x', '..xxxxx..'], { x: '#d8eef0' }).duk());
    this.ytor = [yta('regn2', -3), yta('regn1', -2)]; this.dimman = yta('dimma', -1); this.stank = Array.from({ length: 34 }, () => sc.add.image(0, 0, 'droppe0').setVisible(false)); this.t = 0;
  }
  uppdatera(dt, v) {
    const w = vader(), t = this.t = (this.t + dt) % 3600, ligg = b => { const W = Math.ceil(v.width) + 80, H = Math.ceil(v.height) + 80; if (b.width !== W || b.height !== H) b.setSize(W, H); b.setPosition(v.x - 40, v.y - 40); };
    this.ytor.forEach((b, i) => { b.setVisible(w.regn > .02); if (!b.visible) return; ligg(b); b.setAlpha(w.regn * (i ? .75 : .5)); const f = i ? 430 : 310; b.setTilePosition(Math.round(v.x + t * f * .24) % N, Math.round(v.y - t * f) % N); });
    this.dimman.setVisible(w.dimma > .01); if (this.dimman.visible) { ligg(this.dimman); this.dimman.setAlpha(w.dimma * .62).setTilePosition(Math.round(v.x * 1.06 + t * 5) % 256, Math.round(v.y * 1.06) % 256); }
    const n = w.regn * this.stank.length; this.stank.forEach((b, i) => { // små stänk på marken och ringar på vattnet
      if (i >= n) return b.setVisible(false); b.liv = (b.liv ?? Math.random()) - dt * 3.4; if (b.liv < 0) { b.liv = 1; const x = v.x + Math.random() * v.width | 0, y = v.y + Math.random() * v.height | 0; b.vatten = arVatten(x >> 4, y >> 4); b.setPosition(x, y).setDepth(b.vatten ? -2.5 : -.8).setVisible(true); } b.setTexture(b.vatten ? 'droppring' : b.liv > .5 ? 'droppe0' : 'droppe1').setAlpha(Math.min(1, b.liv * 1.6) * .8).setScale(b.vatten ? 1.2 - b.liv * .8 : 1);
    });
    if (w.regn > .3) hud.tips('regn', 'Det regnar. Regnet vattnar odlingen, och fisken nappar bättre');
  }
}
